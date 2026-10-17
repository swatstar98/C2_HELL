import hashlib, io, json, pathlib, subprocess
from PIL import Image, ImageDraw
out=pathlib.Path('social/global-gameplay-videos')
jobs=json.loads((out/'manifest.json').read_text(encoding='utf-8'))
assert all('opening' in job for job in jobs), 'Render not finished'
canvas=Image.new('RGB',(1200,900),'#080b0f')
draw=ImageDraw.Draw(canvas)
hashes=[]
for i,job in enumerate(jobs):
    frame=subprocess.check_output(['ffmpeg','-hide_banner','-loglevel','error','-ss','0.5','-i',str(out/job['file']),'-frames:v','1','-f','image2pipe','-vcodec','png','pipe:1'])
    image=Image.open(io.BytesIO(frame)).convert('RGB')
    # Compare gameplay only; the title badge is below this crop.
    hashes.append(hashlib.sha256(image.crop((0,100,1080,1300)).tobytes()).hexdigest())
    image.thumbnail((240,426))
    x=(i%5)*240; y=(i//5)*450
    canvas.paste(image,(x,y+24))
    draw.text((x+8,y+6),f'{i+1:02d} {job["opening"]["region"].upper()}',fill='white')
assert len(set(hashes))==10, 'Duplicate opening gameplay frames'
canvas.save(out/'openings-preview.jpg',quality=92)
print('10 distinct opening gameplay frames, excluding title overlays.')
print(out/'openings-preview.jpg')
