"""Validate, preview and package the ten rendered gameplay Shorts."""
import json
import pathlib
import subprocess
import zipfile

root = pathlib.Path(__file__).resolve().parents[1]
out = root / 'social' / 'gameplay-videos'
videos = sorted(out.glob('[0-9][0-9]-*.mp4'))
if len(videos) != 10:
    raise RuntimeError(f'Expected 10 clips, found {len(videos)}')
manifest = []
music_path = out / 'music_tracks.json'
music = {t['video']: t for t in json.loads(music_path.read_text(encoding='utf-8'))} if music_path.exists() else {}
if music:
    assert len(music) == 10 and len({t['source_sha256'] for t in music.values()}) == 10
for video in videos:
    data = json.loads(subprocess.check_output([
        'ffprobe', '-v', 'error', '-show_entries',
        'stream=codec_type,codec_name,width,height,r_frame_rate:format=duration,size',
        '-of', 'json', str(video)], text=True))
    visual = next(s for s in data['streams'] if s['codec_type'] == 'video')
    audio = next(s for s in data['streams'] if s['codec_type'] == 'audio')
    assert (visual['width'], visual['height']) == (1080, 1920), video.name
    assert visual['codec_name'] == 'h264' and audio['codec_name'] == 'aac', video.name
    assert visual['r_frame_rate'] == '30/1', video.name
    assert abs(float(data['format']['duration']) - 32) < .1, video.name
    session = json.loads((out / 'raw' / (video.stem + '.json')).read_text(encoding='utf-8'))
    assert not session['errors'], (video.name, session['errors'])
    action = next(s for s in session['snapshots'] if s['tag'] == 'final')
    assert action['sorties'] > 0 and action['fired'] > 0 and action['t'] > 10, video.name
    manifest.append({'file': video.name, 'duration': float(data['format']['duration']),
                     'resolution': '1080x1920', 'fps': 30, 'video_codec': 'H.264',
                     'audio_codec': 'AAC', 'level': session['level'],
                     'weather': session['weather'], 'native_replay': session.get('replayed', False),
                     'session_action': action})
    if video.name in music:
        manifest[-1]['music'] = music[video.name]

# Contact sheet from actual exported video frames.
args = ['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y']
for video in videos:
    args += ['-ss', '10', '-i', str(video)]
filters = []
for i, video in enumerate(videos):
    label = video.stem.replace('-', ' ').upper()
    filters.append(f"[{i}:v]scale=216:384,drawbox=x=0:y=0:w=iw:h=25:color=black@0.9:t=fill,"
                   f"drawtext=fontfile='C\\:/Windows/Fonts/consolab.ttf':text='{label}':"
                   f"fontsize=10:fontcolor=white:x=(w-text_w)/2:y=7[t{i}]")
layout = '|'.join(f'{i%5*216}_{i//5*384}' for i in range(10))
filters.append(''.join(f'[t{i}]' for i in range(10)) + f'xstack=inputs=10:layout={layout}[grid]')
subprocess.run(args + ['-filter_complex', ';'.join(filters), '-map', '[grid]', '-frames:v', '1',
                       str(out / 'preview.jpg')], check=True)
(out / 'manifest.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding='utf-8')
archive = out / 'C2-HELL-10-GAMEPLAY-SHORTS.zip'
with zipfile.ZipFile(archive, 'w', zipfile.ZIP_DEFLATED, compresslevel=3) as package:
    attachments = [out / 'captions.md', out / 'preview.jpg', out / 'manifest.json']
    if music:
        attachments += [out / 'music_credits.md', music_path]
    for item in [*videos, *attachments]:
        package.write(item, item.name)
print(f'Validated and packaged {len(videos)} gameplay clips: {archive}')
print(f'Archive size: {archive.stat().st_size / 1024**2:.1f} MB')
