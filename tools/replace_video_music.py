"""Replace each Short's audio with a distinct existing CC BY 4.0 recording."""
import concurrent.futures
import hashlib
import html
import json
import pathlib
import re
import shutil
import subprocess
import urllib.request
import numpy as np

ROOT = pathlib.Path(__file__).resolve().parents[1]
OUT = ROOT / 'social' / 'gameplay-videos'
SOURCE = OUT / 'music' / 'source'
SOURCE.mkdir(parents=True, exist_ok=True)
LICENSE = 'https://creativecommons.org/licenses/by/4.0/'
TRACKS = [
 ('01-take-command', 'Titan', 'titan'),
 ('02-saturation', 'Goliath', 'goliath'),
 ('03-missile-defense', 'Terminus', 'terminus'),
 ('04-baltic-front', 'Pathfinder', 'pathfinder'),
 ('05-red-sea', 'Machina', 'machina'),
 ('06-taiwan-strait', 'Helios', 'helios'),
 ('07-balkan-skies', 'The Climb', 'the-climb'),
 ('08-hungnam-evacuation', 'Signal to Noise', 'signal-to-noise'),
 ('09-korean-war', 'Legionnaire (Original)', 'legionnaire'),
 ('10-under-pressure', 'Juggernaut', 'juggernaut'),
]

def fetch(url):
    agent = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36'
    return subprocess.check_output(['curl.exe','--fail','--silent','--show-error',
                                   '--location','--max-time','60','--user-agent',agent,url])

def download(item):
    stem, title, slug = item
    page = f'https://www.scottbuckley.com.au/library/{slug}/'
    evidence = SOURCE / f'{slug}-license.html'
    if not evidence.exists():
        evidence.write_bytes(fetch(page))
    markup = evidence.read_text(encoding='utf-8')
    assert 'creativecommons.org/licenses/by/4.0' in markup, f'License not verified: {title}'
    links = re.findall(r'href=[\"\']([^\"\']+\.mp3(?:\?[^\"\']*)?)[\"\']', markup, re.I)
    assert links, f'No official download for {title}'
    url = html.unescape(links[0])
    if url.startswith('//'):
        url = 'https:' + url
    if url.startswith('http://'):
        url = 'https://' + url[7:]
    file = SOURCE / f'{slug}.mp3'
    if not file.exists():
        file.write_bytes(fetch(url))
    probe = json.loads(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries',
                      'format=duration:stream=codec_type', '-of', 'json', str(file)], text=True))
    assert float(probe['format']['duration']) > 40, title
    print('SOURCED', title, file.stat().st_size, flush=True)
    return {'video': stem + '.mp4', 'title': title, 'artist': 'Scott Buckley',
            'license': 'CC BY 4.0', 'license_url': LICENSE, 'source_page': page,
            'download_url': url, 'source_sha256': hashlib.sha256(file.read_bytes()).hexdigest(),
            'source_duration': float(probe['format']['duration']), 'file': str(file)}

def excerpt_start(file):
    # Analyze the existing recording only. Select one continuous 32-second window
    # with energy building near the first gameplay-operation transition.
    decoded = subprocess.check_output(['ffmpeg', '-hide_banner', '-loglevel', 'error',
               '-i', str(file), '-vn', '-ac', '1', '-ar', '2000', '-f', 'f32le', 'pipe:1'])
    samples = np.frombuffer(decoded, dtype='<f4')
    block = 1000
    count = len(samples) // block
    rms = np.sqrt(np.mean(samples[:count*block].reshape(count, block)**2, axis=1) + 1e-12)
    candidates = []
    overall = np.quantile(rms, .65)
    for start in range(30, count - 66):
        before = float(np.mean(rms[start:start+14]))
        action = float(np.mean(rms[start+14:start+58]))
        end = float(np.mean(rms[start+58:start+64]))
        if before < overall*.35 or action < overall*.70:
            continue
        rise = np.clip((action-before)/max(overall, .001), -.5, 1.2)
        strength = min(action/max(overall, .001), 1.8)
        score = strength + .7*rise + .2*min(end/max(overall,.001),1.5)
        candidates.append((score, start*.5))
    return max(candidates)[1] if candidates else min(30, max(0, len(samples)/2000-33))

def video_hash(file):
    return subprocess.check_output(['ffmpeg','-hide_banner','-loglevel','error','-i',str(file),
               '-map','0:v:0','-c','copy','-f','hash','-hash','sha256','pipe:1'], text=True).strip()

def replace(track):
    stem = pathlib.Path(track['video']).stem
    current = OUT / track['video']
    backup_dir = OUT / 'raw' / 'original-game-audio'
    backup_dir.mkdir(exist_ok=True)
    original = backup_dir / current.name
    if not original.exists():
        shutil.copy2(current, original)
    excerpt = excerpt_start(track['file'])
    track['excerpt_start_seconds'] = excerpt
    track['excerpt_duration_seconds'] = 32
    track['changes'] = 'One continuous excerpt; level normalization; short entry and exit fades. Original game audio replaced.'
    track['credit'] = f"'{track['title']}' by Scott Buckley - released under CC-BY 4.0. www.scottbuckley.com.au"
    # Two-pass loudness normalization keeps the ten independently mastered tracks balanced.
    base = ['ffmpeg','-hide_banner','-loglevel','info','-ss',str(excerpt),'-t','32','-i',track['file']]
    analysis = subprocess.run(base + ['-af','loudnorm=I=-16:TP=-1.5:LRA=9:print_format=json',
                             '-f','null','-'], capture_output=True, text=True, check=True)
    measured = json.loads(re.findall(r'\{[^{}]+"input_i"[^{}]+\}', analysis.stderr, re.S)[-1])
    norm = ('loudnorm=I=-16:TP=-1.5:LRA=9:'
            f"measured_I={measured['input_i']}:measured_TP={measured['input_tp']}:"
            f"measured_LRA={measured['input_lra']}:measured_thresh={measured['input_thresh']}:"
            f"offset={measured['target_offset']}:linear=true")
    temporary = OUT / 'raw' / (stem+'-cc-music.mp4')
    comment = track['credit'] + ' Source: '+track['source_page']+' License: '+LICENSE+' Edited excerpt with fades and level adjustment.'
    subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-i',str(current),
                    '-ss',str(excerpt),'-i',track['file'],'-map','0:v:0','-map','1:a:0',
                    '-t','32','-c:v','copy','-af',norm+',afade=t=in:d=0.5,afade=t=out:st=30:d=2',
                    '-c:a','aac','-b:a','192k','-ar','48000','-metadata','comment='+comment,
                    '-movflags','+faststart',str(temporary)], check=True)
    assert video_hash(current) == video_hash(temporary), f'Video stream changed: {stem}'
    temporary.replace(current)
    track['video_stream_preserved'] = True
    print('UPDATED', current.name, 'with', track['title'], '@', excerpt, flush=True)
    return track

def main():
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
        tracks = list(pool.map(download, TRACKS))
    with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:
        tracks = list(pool.map(replace, tracks))
    # Preserve provenance and exact attribution alongside the final videos.
    for track in tracks:
        track.pop('file')
    (OUT/'music_tracks.json').write_text(json.dumps(tracks, ensure_ascii=False, indent=2), encoding='utf-8')
    credits = ['# Music credits for the ten C2 HELL videos', '',
               'Keep the matching artist credit, track link and license link in each uploaded video description/caption, including YouTube. Each video uses a distinct existing recording by Scott Buckley under CC BY 4.0.', '',
               'The recordings retain their CC BY 4.0 license. Credit does not imply artist endorsement. Edits: one 32-second excerpt per recording, volume normalization and entry/exit fades.', '',
               'Creator licensing information: https://www.scottbuckley.com.au/library/licensing/',
               'Creator YouTube credit/claim guidance: https://www.scottbuckley.com.au/library/copyright-claims-release/', '']
    for track in tracks:
        credits += ['## '+track['video'], '', track['credit'],
                    'Track: '+track['source_page'], 'License: '+LICENSE,
                    f"Excerpt: {track['excerpt_start_seconds']:.1f}–{track['excerpt_start_seconds']+32:.1f} seconds. Edited with fades and level adjustment.", '']
    (OUT/'music_credits.md').write_text('\n'.join(credits), encoding='utf-8')
    captions = OUT/'captions.md'
    original_captions = OUT/'raw'/'captions-before-cc-music.md'
    if not original_captions.exists():
        shutil.copy2(captions, original_captions)
    text = original_captions.read_text(encoding='utf-8').replace('native game music and effects', 'a different existing CC BY 4.0 cinematic track for each video')
    sections = re.split(r'(?=^## \d\d-)', text, flags=re.M)
    amended = [sections[0]+'Include the music credit below each caption when posting.\n\n']
    for section in sections[1:]:
        match = next(t for t in tracks if section.startswith('## '+t['video']))
        credit = match['credit']+' Track: '+match['source_page']+' License: '+LICENSE+' Edited excerpt with fades and volume adjustment.'
        lines = []
        for line in section.splitlines():
            lines.append(line)
            if line.startswith(('**EN:**','**ES:**')):
                lines.append(credit)
        amended.append('\n'.join(lines)+'\n\n')
    captions.write_text(''.join(amended), encoding='utf-8')
    print('Finished: ten distinct licensed music tracks and posting credits.', flush=True)

if __name__ == '__main__':
    main()
