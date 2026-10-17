"""Edit ten multi-theater gameplay Shorts using real, clean game recordings."""
import concurrent.futures
import hashlib
import json
import pathlib
import subprocess
import zipfile

ROOT = pathlib.Path(__file__).resolve().parents[1]
OLD = ROOT / 'social/gameplay-videos'
OUT = ROOT / 'social/global-gameplay-videos'
RAW = OUT / 'sources/raw'
TEXT = OUT / 'text'
TEXT.mkdir(exist_ok=True)
REGIONS = {
 'italy': ('02-saturation', 'ITALY', 'italia'),
 'australia': ('01-take-command', 'NORTHERN AUSTRALIA', 'australia'),
 'iberia': ('03-missile-defense', 'IBERIA', 'iberia'),
 'baltic': ('04-baltic-front', 'BALTIC', 'baltico'),
 'red-sea': ('05-red-sea', 'RED SEA', 'marrojo'),
 'taiwan': ('06-taiwan-strait', 'TAIWAN STRAIT', 'taiwan'),
 'balkans': ('07-balkan-skies', 'BALKANS', 'balcanes'),
 'hungnam': ('08-hungnam-evacuation', 'HUNGNAM · 1950', 'korea'),
 'korea': ('09-korean-war', 'KOREA · 1950–1953', 'korea'),
}
EDITS = [
 ('italy-australia-taiwan', ['italy','australia','taiwan'], ['Build the defense.','Direct the interceptors.','Control the air picture.'], 'Three skies. One commander.', 'Tres cielos. Un comandante.'),
 ('baltic-red-sea-balkans', ['baltic','red-sea','balkans'], ['From the Baltic coast...','...to the Red Sea...','...and the Balkan front.'], 'Take command across three theaters.', 'Toma el mando en tres teatros.'),
 ('taiwan-iberia-italy', ['taiwan','iberia','italy'], ['Read the incoming contacts.','Coordinate the response.','Keep your defenses ready.'], 'Different approaches. The same pressure.', 'Rutas distintas. La misma presión.'),
 ('baltic-korea-australia', ['baltic','korea','australia'], ['A modern tactical picture.','A historical campaign.','A new approach to defend.'], 'Modern theaters meet the Korean War campaign.', 'Teatros modernos y campaña de la Guerra de Corea.'),
 ('red-sea-italy-hungnam', ['red-sea','italy','hungnam'], ['Watch the coastal approaches.','Defend across the Mediterranean.','Protect the evacuation.'], 'Three coasts. Three tactical situations.', 'Tres costas. Tres situaciones tácticas.'),
 ('taiwan-balkans-red-sea', ['taiwan','balkans','red-sea'], ['Multiple contacts inbound.','Scramble the fighters.','Hold the defensive line.'], 'From the Pacific to Europe and the Red Sea.', 'Del Pacífico a Europa y al mar Rojo.'),
 ('italy-baltic-taiwan', ['italy','baltic','taiwan'], ['Across the Mediterranean...','...into Baltic airspace...','...and on to the Pacific.'], 'One command console. Three frontlines.', 'Una consola de mando. Tres frentes.'),
 ('hungnam-red-sea-italy', ['hungnam','red-sea','italy'], ['Hungnam evacuation, 1950.','A modern fictional theater.','A different defense to plan.'], 'From historical Hungnam to modern fictional theaters.', 'De Hungnam histórico a teatros modernos ficticios.'),
 ('korea-australia-balkans', ['korea','australia','balkans'], ['Historical aircraft in action.','Modern fighters airborne.','Adapt your command decisions.'], 'Different eras. Different skies.', 'Épocas distintas. Cielos distintos.'),
 ('australia-taiwan-baltic', ['australia','taiwan','baltic'], ['Defend northern Australia.','Cross the Taiwan Strait.','Take command in the Baltic.'], 'Your next theater is waiting.', 'Tu próximo teatro te espera.'),
]
TITLES = [
 'TAKE COMMAND', 'SATURATION', 'MISSILE DEFENSE', 'ACROSS THE FRONTLINES',
 'COASTAL SHIELD', 'UNDER PRESSURE', 'THREE FRONTS', 'HOLD THE HARBOR',
 'THEN AND NOW', 'DEFEND THE SKY',
]

def probe(file):
 return json.loads(subprocess.check_output(['ffprobe','-v','error','-show_entries',
   'format=duration,size:stream=codec_type,codec_name,width,height,r_frame_rate','-of','json',str(file)],text=True))

def stream_hash(file, selector):
 return subprocess.check_output(['ffmpeg','-hide_banner','-loglevel','error','-i',str(file),
   '-map',selector,'-c','copy','-f','hash','-hash','sha256','pipe:1'],text=True).strip()

profiles = {}
for key,(stem,label,expected) in REGIONS.items():
 session = json.loads((RAW/(stem+'.json')).read_text(encoding='utf-8'))
 assert not session['errors'], (key,session['errors'])
 assert session['theater'] == expected, (key,session['theater'])
 assert any(s['fired']>0 and s['sorties']>0 for s in session['snapshots']), key
 file = RAW/(stem+'.webm')
 duration = float(probe(file)['format']['duration'])
 anchor = max(0,duration-38.08)
 endings = [s['wall_seconds'] for s in session['snapshots'] if s['over']]
 safe_end = min(34.6, min(endings)-2.5 if endings else 34.6)
 assert safe_end >= 16.5, (key,safe_end)
 profiles[key] = {'stem':stem,'label':label,'file':str(file),'anchor':anchor,
                  'safe_end':safe_end,'theater':expected,'level':session['level'],
                  'weather':session['weather'],'session':session}

music = json.loads((OLD/'music_tracks.json').read_text(encoding='utf-8'))
assert len(music)==10 and len({m['source_sha256'] for m in music})==10
jobs = []
appearances = {key:0 for key in REGIONS}
for index, (slug,keys,subtitles,en,es) in enumerate(EDITS):
 scenes = []
 for key, subtitle in zip(keys,subtitles):
  p=profiles[key]
  fraction=[.05,.70,.35,.95,.15,.55][appearances[key]%6]
  appearances[key]+=1
  start=7.5+fraction*max(0,p['safe_end']-9-7.5)
  scenes.append({'region':key,'label':p['label'],'theater':p['theater'],
                 'source':p['file'],'level':p['level'],'weather':p['weather'],
                 'source_start':round(start,3),'input_seek':round(p['anchor']+start,3),
                 'duration':9,'subtitle':subtitle})
 jobs.append({'file':f'{index+1:02d}-{slug}.mp4','title':TITLES[index],'scenes':scenes,'en':en,'es':es,
              'music':dict(music[index]),'original_audio':str(OLD/music[index]['video'])})
 jobs[-1]['music'].pop('video_stream_preserved',None)
 jobs[-1]['music']['audio_stream_preserved']=True

def text_file(name,text):
 file=TEXT/name
 file.write_text(text,encoding='utf-8')
 return file.as_posix().replace(':',r'\:')

def render(job):
 opening=job['scenes'][0]
 opening_seek=round(opening['input_seek']-1.5,3)
 job['opening']={'source':opening['source'],'input_seek':opening_seek,'duration':1.5,
                 'region':opening['region']}
 outro=profiles['australia']
 args=['ffmpeg','-hide_banner','-loglevel','error','-y',
       '-ss',str(opening_seek),'-t','1.5','-i',opening['source']]
 for scene in job['scenes']:
  args+=['-ss',str(scene['input_seek']),'-t','9','-i',scene['source']]
 args+=['-ss',str(outro['anchor']+35.4),'-t','2.6','-i',outro['file'],
        '-i',job['original_audio']]
 filters=['[0:v]trim=duration=1.5,setpts=PTS-STARTPTS,scale=1080:1920:flags=lanczos,setsar=1[v0]']
 for i,scene in enumerate(job['scenes'],1):
  filters.append(f'[{i}:v]trim=duration=9,setpts=PTS-STARTPTS,scale=1080:1920:flags=lanczos,setsar=1[v{i}]')
 filters.append('[4:v]trim=duration=2.6,setpts=PTS-STARTPTS,tpad=stop_mode=clone:stop_duration=0.9,scale=1080:1920:flags=lanczos,setsar=1[v4]')
 heading=text_file(f'{pathlib.Path(job["file"]).stem}-title.txt',job['title'])
 width=min(900,round(len(job['title'])*22+56))
 filters.append('[v0][v1][v2][v3][v4]concat=n=5:v=1:a=0,fps=30,'
   f"drawbox=x=(iw-{width})/2:y=1390:w={width}:h=76:color=0x06090dE8:t=fill:enable='between(t,0,28.5)',"
   f"drawbox=x=(iw-{width})/2:y=1390:w={width}:h=76:color=0xad8531:t=2:enable='between(t,0,28.5)',"
   f"drawtext=fontfile='C\\:/Windows/Fonts/consolab.ttf':textfile='{heading}':expansion=none:"
   "fontcolor=0xedb742:fontsize=40:x=(w-text_w)/2:y=1409:shadowcolor=black:shadowx=1:shadowy=2:enable='between(t,0,28.5)',format=yuv420p[v]")
 track=job['music']
 credit=track['credit']+' Track: '+track['source_page']+' License: '+track['license_url']
 destination=OUT/job['file']
 args+=['-filter_complex', ';'.join(filters),'-map','[v]','-map','5:a:0','-t','32',
        '-c:v','libx264','-threads','4','-preset','fast','-crf','18','-c:a','copy',
        '-map_metadata','5','-metadata','title=C2 HELL | '+job['title'],
        '-metadata','comment='+credit+' Edited music excerpt with fades and level adjustment.',
        '-movflags','+faststart',str(destination)]
 print('RENDER',job['file'],flush=True)
 subprocess.run(args,check=True)
 data=probe(destination)
 video=next(s for s in data['streams'] if s['codec_type']=='video')
 audio=next(s for s in data['streams'] if s['codec_type']=='audio')
 assert (video['width'],video['height'],video['r_frame_rate'])==(1080,1920,'30/1')
 assert video['codec_name']=='h264' and audio['codec_name']=='aac'
 assert abs(float(data['format']['duration'])-32)<.1
 assert stream_hash(destination,'0:a:0')==stream_hash(job['original_audio'],'0:a:0')
 track['video']=job['file']
 job['duration']=32
 job['resolution']='1080x1920'
 job['audio_preserved']=True
 print('DONE',job['file'],flush=True)
 return job

with concurrent.futures.ThreadPoolExecutor(max_workers=2) as pool:
 completed=list(pool.map(render,jobs))

captions=['# C2 HELL — global gameplay Shorts','','Each 32-second video has one fixed main title and shows three different regions. Region names are listed below. Modern campaigns depict fictional conflicts; Korea footage comes from the historical campaign. One distinct existing CC BY 4.0 music recording per video. Retain its credit when posting.','']
credits=['# Required music credits','','Use the matching credit, source link and license link in each post description/caption. These existing recordings are by Scott Buckley. Music edits are 32-second excerpts with volume adjustment and fades.','']
for job in completed:
 track=job['music']
 description=' → '.join(s['label'] for s in job['scenes'])
 credit=track['credit']+' Track: '+track['source_page']+' License: '+track['license_url']+' Edited excerpt with fades and volume adjustment.'
 captions+=['## '+job['file'],'','**Title:** C2 HELL | '+job['title'],'','**Regions:** '+description,'',
  '**EN:** '+job['en']+' '+description+'. C2 HELL — tactical air defense command. #C2HELL #indiegame #strategygame',credit,'',
  '**ES:** '+job['es']+' '+description+'. #C2HELL #juegoindie #estrategia',credit,'']
 credits+=['## '+job['file'],'',credit,'']
(OUT/'captions.md').write_text('\n'.join(captions),encoding='utf-8')
(OUT/'music_credits.md').write_text('\n'.join(credits),encoding='utf-8')
(OUT/'music_tracks.json').write_text(json.dumps([j['music'] for j in completed],ensure_ascii=False,indent=2),encoding='utf-8')
(OUT/'manifest.json').write_text(json.dumps(completed,ensure_ascii=False,indent=2),encoding='utf-8')

# Three frames per clip make the geographic variety visible in the preview.
preview_args=['ffmpeg','-hide_banner','-loglevel','error','-y']
preview_filters=[]
for i,job in enumerate(completed):
 preview_args+=['-i',str(OUT/job['file'])]
 preview_filters.append(f"[{i}:v]select='eq(n,180)+eq(n,450)+eq(n,720)',scale=180:320,tile=3x1[p{i}]")
layout='|'.join(f'{i%2*540}_{i//2*320}' for i in range(10))
preview_filters.append(''.join(f'[p{i}]' for i in range(10))+f'xstack=inputs=10:layout={layout}[grid]')
subprocess.run(preview_args+['-filter_complex',';'.join(preview_filters),'-map','[grid]',
                           '-frames:v','1',str(OUT/'preview.jpg')],check=True)
subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-i',str(OUT/completed[0]['file']),
 '-vf',"select='eq(n,120)+eq(n,390)+eq(n,660)',scale=360:640,tile=3x1",'-frames:v','1',
 str(OUT/'first-video-preview.jpg')],check=True)
archive=OUT/'C2-HELL-10-GLOBAL-GAMEPLAY-SHORTS.zip'
with zipfile.ZipFile(archive,'w',zipfile.ZIP_DEFLATED,compresslevel=3) as package:
 for file in [*[OUT/j['file'] for j in completed],OUT/'captions.md',OUT/'music_credits.md',
              OUT/'music_tracks.json',OUT/'manifest.json',OUT/'preview.jpg']:
  package.write(file,file.name)
print('PACK READY',archive,flush=True)
print('Eight theaters; three regions per clip; 9 seconds of Iberia in 320 total seconds.',flush=True)
