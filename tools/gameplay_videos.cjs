// Actual game-session capture. No gameplay state or combat outcomes are fabricated.
// node tools/gameplay_videos.cjs [clip-number]
// Apply final licensed soundtracks after capture: python tools/replace_video_music.py
// Then validate and rebuild the deliverable: python tools/package_gameplay_videos.py
const fs = require('node:fs');
const path = require('node:path');
const { spawn, spawnSync } = require('node:child_process');
const { chromium } = require('playwright');
const { serve } = require('../tests/lib');
const out = process.env.C2_VIDEO_OUT ? path.resolve(process.env.C2_VIDEO_OUT) : path.resolve(__dirname, '../social/gameplay-videos');
fs.mkdirSync(path.join(out, 'raw'), { recursive: true });
const clips = [
 {n:3,file:'01-take-command',name:'Take command',stages:[['01 · PREPARE','Place defenses. Cover the approach.'],['02 · OPERATE','Scramble fighters. Protect the bases.'],['03 · ADAPT','Control your radar emissions.'],['04 · HOLD','Every contact is a decision.']],es:'Coloca defensas, lanza cazas y protege tus bases. Tú das las órdenes.'},
 {n:7,file:'02-saturation',name:'Saturation',stages:[['01 · BUILD THE LAYER','Missiles and guns. Overlapping coverage.'],['02 · INTERCEPT','The next wave is already inbound.'],['03 · GO DARK','Switch emitters. Manage exposure.'],['04 · SURVIVE','Keep the defensive line intact.']],es:'Oleadas, misiles y decisiones en tiempo real. ¿Cuánto aguantarías?'},
 {n:10,file:'03-missile-defense',name:'Missile defense',stages:[['01 · DEPLOY','Build your air defense network.'],['02 · ENGAGE','Cruise missiles. Drones. Ballistics.'],['03 · CONTROL','Watch your radar. Watch your ammo.'],['04 · DEFEND','The sky does not wait.']],es:'Drones, misiles de crucero y balísticos. Defiende el cielo.'},
 {n:13,file:'04-baltic-front',name:'Baltic front',stages:[['01 · BALTIC FRONT','Real geography. Fictional conflict.'],['02 · OPERATE','Put the plan into motion.'],['03 · EMISSION CONTROL','A radar is a sensor—and a target.'],['04 · HOLD THE LINE','Protect the assets under pressure.']],es:'Frente del Báltico: geografía real, conflicto ficticio. Controla el espacio aéreo.'},
 {n:17,file:'05-red-sea',name:'Red Sea',stages:[['01 · RED SEA','A new theater. A new tactical picture.'],['02 · SCRAMBLE','Fighters airborne. Threats inbound.'],['03 · MANAGE','Your emitters need attention.'],['04 · PROTECT','Keep the critical assets standing.']],es:'Mar Rojo. Despliega tu defensa y dirige las interceptaciones.'},
 {n:21,file:'06-taiwan-strait',name:'Taiwan Strait',stages:[['01 · TAIWAN STRAIT','Defend the approaches.'],['02 · INTERCEPT','Multiple threats. Limited resources.'],['03 · ADAPT','The tactical picture keeps changing.'],['04 · COMMAND','One more wave. One more decision.']],es:'Estrecho de Taiwán. Amenazas múltiples y recursos limitados.'},
 {n:25,file:'07-balkan-skies',name:'Balkan skies',stages:[['01 · BALKAN SKIES','Build a defense that can react.'],['02 · ENGAGE','Direct fighters across the theater.'],['03 · RADAR CONTROL','Choose when to emit.'],['04 · KEEP WATCH','Every base counts.']],es:'Cielos de los Balcanes. Cobertura, interceptores y control de radares.'},
 {n:12,hist:true,file:'08-hungnam-evacuation',name:'Hungnam evacuation',stages:[['01 · HUNGNAM · 1950','Prepare the harbor defenses.'],['02 · PROTECT','Keep the evacuation moving.'],['03 · CONTROL','Historical aircraft. A different fight.'],['04 · HOLD','Defend the port until the last ship.']],es:'Hungnam, 1950. Protege el puerto durante la evacuación.'},
 {n:18,hist:true,file:'09-korean-war',name:'Korean War campaign',stages:[['01 · KOREA · 1950–1953','24 missions. Period aircraft and briefings.'],['02 · SCRAMBLE','Bring your squadron into the fight.'],['03 · ADAPT','The mission sets the objective.'],['04 · BRING THEM HOME','Every sortie counts.']],es:'Campaña de Corea: 24 misiones, aviones de época y objetivos propios.'},
 {n:28,file:'10-under-pressure',name:'Under pressure',stages:[['01 · TAKE COMMAND','Plan the defense before the first wave.'],['02 · OPERATE','The plan meets the attack.'],['03 · REACT','Control radar emissions in real time.'],['04 · DEFEND THE SKY','Your next mission is waiting.']],es:'El plan se encuentra con el ataque. ¿Te haces cargo del mando?'}
];
clips[0].speed=2;
clips[4].speed=2;
clips[5].speed=2;
clips[9].speed=2;
for(const i of [5,9])clips[i].replay=true;
if(process.env.C2_CAPTURE_VARIETY){clips[1].n=8;for(const c of clips)c.speed=2;}
if(process.env.C2_CAPTURE_CLEAN)for(const c of clips)c.clean=true;
const chosen = process.argv[2] ? process.argv[2].split(',').map(n=>clips[Number(n)-1]) : clips;
if(chosen.some(c=>!c)) throw new Error('Choose clip 1–10');
function ffmpeg(args){return new Promise((resolve,reject)=>{const r=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y',...args],{stdio:'inherit',windowsHide:true});r.on('error',reject);r.on('exit',code=>code===0?resolve():reject(new Error('ffmpeg failed '+code)));});}

async function record(browser,base,c){
 console.log('CAPTURE',c.file);
 const ctx=await browser.newContext({viewport:{width:720,height:1280},deviceScaleFactor:1,hasTouch:true,recordVideo:{dir:path.join(out,'raw'),size:{width:720,height:1280}}});
 const p=await ctx.newPage(); const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(base+'index.html?lang=en&unlock&nointro'); await p.waitForFunction(()=>window.__C2);
 await p.evaluate(({n,hist})=>{const A=window.__C2;A.SET.tutDone=true;A.SET.voice=false;A.SET.ap=false;A.SET.music=true;A.newGame(n,hist?{mode:'hist',camp:'korea',m:n}:undefined);A.SND.init();},c);
 await p.waitForFunction(()=>window.__C2.SND.smp&&(window.__C2.SND.smp.ready||window.__C2.SND.smp.failed));
 const capture=await p.evaluate(async(c)=>{
  const A=window.__C2, G=A.G; const wait=ms=>new Promise(r=>setTimeout(r,ms));
  document.querySelector('#hint').classList.add('hidden');
  const style=document.createElement('style');style.textContent=`
   #promo-brand{position:fixed;inset:0;z-index:10000;background:#06090d;display:flex;align-items:center;justify-content:center;flex-direction:column;font-family:Consolas,'Courier New',monospace;color:#d8e8f2;transition:opacity .28s}
   #promo-brand .logo{font-size:72px;font-weight:700;letter-spacing:5px;line-height:1.1}#promo-brand .logo span{color:#ff5057}#promo-brand .tag{margin-top:25px;font-size:15px;letter-spacing:3px;color:#829eaf;text-align:center}#promo-brand .cta{margin-top:38px;color:#35cc8a;font-size:19px;letter-spacing:4px;font-weight:700}
   #promo-caption{position:fixed;left:40px;right:80px;z-index:9999;text-align:center;pointer-events:none;font-family:Consolas,'Courier New',monospace;transition:opacity .2s}
   #promo-caption b{display:inline-block;padding:10px 16px 9px;border:1px solid #ad8531;border-radius:5px;box-shadow:0 0 0 3px #06090d88;background:#06090de8;color:#edb742;font-size:25px;letter-spacing:2px;text-shadow:0 1px 2px #000}
   #promo-caption p{font-size:17px;font-weight:700;line-height:1.4;letter-spacing:.5px;color:#dbe5e8;margin:12px 0 0;text-shadow:0 2px 4px #000,0 0 10px #000}
   .promo-tap{position:fixed;z-index:9900;border:2px solid #51e4c3;border-radius:50%;width:28px;height:28px;pointer-events:none;animation:promo-tap .5s ease-out forwards}@keyframes promo-tap{from{transform:translate(-50%,-50%) scale(.5);opacity:1}to{transform:translate(-50%,-50%) scale(2);opacity:0}}
  `;if(c.clean)style.textContent+=' #promo-caption{display:none!important}';document.head.append(style);
  const brand=document.createElement('div');brand.id='promo-brand';brand.innerHTML='<div class="logo">C2<span>HELL</span></div><div class="tag">AIR DEFENSE · COMMAND & CONTROL</div><div class="cta"></div>';document.body.append(brand);
  const cap=document.createElement('div');cap.id='promo-caption';cap.style.opacity=0;cap.innerHTML='<b></b><p></p>';document.body.append(cap);
  function caption(i){const r=document.querySelector('#mapwrap').getBoundingClientRect();cap.style.top=(r.bottom-100)+'px';cap.querySelector('b').textContent=c.stages[i][0];cap.querySelector('p').textContent=c.stages[i][1];cap.style.opacity=1;}
  function tab(id){A.UI.tab=id;A.buildDock();document.querySelectorAll('.tab').forEach(e=>e.classList.toggle('on',e.dataset.tab===id));}
  function tap(x,y){const r=document.querySelector('#c').getBoundingClientRect(),q=document.createElement('div');q.className='promo-tap';q.style.left=(r.left+x*A.view.s+A.view.ox)+'px';q.style.top=(r.top+y*A.view.s+A.view.oy)+'px';document.body.append(q);setTimeout(()=>q.remove(),600);}
  const sink=A.SND.ac.createMediaStreamDestination();A.SND.sbus.connect(sink);A.SND.mbus.connect(sink);
  const recorder=new MediaRecorder(sink.stream,{mimeType:'audio/webm;codecs=opus',audioBitsPerSecond:192000}),chunks=[];recorder.ondataavailable=e=>chunks.push(e.data);recorder.start(1000);
  const started=performance.now(),snapshots=[];let replayed=false;
  const snapshot=tag=>snapshots.push({tag,wall_seconds:(performance.now()-started)/1000,replay:!!G.rp,t:G.t,credits:G.credits,units:G.units.length,threats:G.threats.filter(t=>t.alive).length,air:G.air.filter(a=>a.state==='out').length,kills:G.stats.kills,sorties:G.stats.sorties,fired:G.stats.fired,over:G.over});
  const monitor=setInterval(()=>{snapshot('tick');if(G.over&&performance.now()-started<35000){const replayButton=document.querySelector('[data-a=replay]');if(c.replay&&!replayed&&replayButton){replayButton.click();replayed=true;}cap.querySelector('b').textContent=G.rp?'04 · REPLAY':'04 · DEBRIEF';cap.querySelector('p').textContent=G.rp?'Review the engagement. Refine the plan.':G.victory?'Mission complete. Review your report.':'Review the report. Refine the plan.';}},2000);
  await wait(1500);brand.style.opacity=0;caption(0);await wait(300);brand.style.display='none';
  const assets=G.assets.slice().sort((a,b)=>Math.min(...G.sites.map(s=>Math.hypot(a.x-s.x,a.y-s.y)))-Math.min(...G.sites.map(s=>Math.hypot(b.x-s.x,b.y-s.y))));
  const plan=['mrad','shorad','gun','mrad','bmd','radar','shorad','gun'];let deployed=0;
  for(const id of plan){const D=A.SAM[id];if(!D||D.cost>G.credits)continue;const target=assets[deployed%assets.length];let pos;for(const r of [40,65,95,130]){for(let j=0;j<16;j++){const ang=j*Math.PI/8, x=target.x+Math.cos(ang)*r,y=target.y+Math.sin(ang)*r;if(A.validPlace(x,y,D)){pos=[x,y];break;}}if(pos)break;}if(pos&&A.placeUnit(D,...pos)){tap(...pos);deployed++;await wait(450);}}
  await wait(Math.max(0,7000-(performance.now()-started)));caption(1);A.startOps(c.speed||4);tab('air');
  const center={x:assets.reduce((a,b)=>a+b.x,0)/assets.length,y:assets.reduce((a,b)=>a+b.y,0)/assets.length};
  const launch=()=>{if(G.over)return;const a=G.air.find(a=>a.state==='hangar'&&a.home.hp>0);if(!a)return;const threats=G.threats.filter(t=>t.alive&&t.tracked);let m;if(a.def.strike&&performance.now()-started>25000){const site=G.sites.find(s=>s.alive&&!s.sanct);m=site?{kind:'strike',site}:A.missionStation('cap',center.x,center.y);}else if(a.def.pk&&threats.length)m={kind:'int',target:threats[0]};else m=A.missionStation(a.def.radar&&!a.def.ammo?'aew':'cap',center.x+(a.id%3-1)*80,center.y);A.launchMission(a,m);A.refreshDock();};
  const launchTimer=setInterval(launch,950);launch();
  await wait(Math.max(0,17000-(performance.now()-started)));caption(2);tab('rad');
  const emitter=G.units.find(u=>u.def.radar||u.def.sensor);if(emitter&&!G.over)A.toggleEmit(emitter);await wait(2100);if(emitter&&!G.over)A.toggleEmit(emitter);
  await wait(Math.max(0,25000-(performance.now()-started)));caption(3);tab('def');if(!G.over)A.restockAll();
  await wait(Math.max(0,35000-(performance.now()-started)));snapshot('final');clearInterval(launchTimer);cap.style.opacity=0;brand.querySelector('.tag').textContent='Defend the sky.';brand.querySelector('.cta').textContent='TAKE COMMAND';brand.style.display='flex';brand.style.opacity=1;
  await wait(Math.max(0,38000-(performance.now()-started)));clearInterval(monitor);
  const ended=new Promise(r=>recorder.onstop=r);recorder.stop();await ended;
  const bytes=new Uint8Array(await new Blob(chunks).arrayBuffer());let binary='';for(let k=0;k<bytes.length;k+=8192)binary+=String.fromCharCode(...bytes.subarray(k,k+8192));
  return {audio:btoa(binary),snapshots,replayed,seconds:(performance.now()-started)/1000,level:G.lv.name,weather:G.lv.weather,theater:A.MAP.T.id||A.MAP.T.name};
 },c);
 fs.writeFileSync(path.join(out,'raw',c.file+'-audio.webm'),Buffer.from(capture.audio,'base64'));delete capture.audio;
 const video=p.video();await ctx.close();const raw=await video.path();const rawPath=path.join(out,'raw',c.file+'.webm');fs.renameSync(raw,rawPath);
 fs.writeFileSync(path.join(out,'raw',c.file+'.json'),JSON.stringify({...capture,errors},null,2));
 if(process.env.C2_CAPTURE_SOURCE_ONLY){console.log('SOURCE READY',c.file,capture.theater,'errors',errors.length);return;}
 const probe=JSON.parse(spawnSync('ffprobe',['-v','error','-show_entries','format=duration','-of','json',rawPath],{encoding:'utf8'}).stdout);const trim=Math.max(0,Number(probe.format.duration)-38.08);
 const cuts=[[0,12],[15,24],[27,38]],filter=[];cuts.forEach(([s,e],i)=>{filter.push(`[0:v]trim=start=${s}:end=${e},setpts=PTS-STARTPTS[v${i}]`);filter.push(`[1:a]atrim=start=${s}:end=${e},asetpts=PTS-STARTPTS[a${i}]`);});filter.push('[v0][v1][v2]concat=n=3:v=1:a=0,scale=1080:1920:flags=lanczos,fps=30,format=yuv420p[v]');filter.push('[a0][a1][a2]concat=n=3:v=0:a=1,loudnorm=I=-18:TP=-1.5:LRA=9,afade=t=in:d=0.25,afade=t=out:st=31:d=1[a]');
 await ffmpeg(['-ss',trim.toFixed(3),'-i',rawPath,'-i',path.join(out,'raw',c.file+'-audio.webm'),'-filter_complex',filter.join(';'),'-map','[v]','-map','[a]','-t','32','-c:v','libx264','-threads','4','-preset','fast','-crf','18','-c:a','aac','-b:a','192k','-movflags','+faststart',path.join(out,c.file+'.mp4')]);
 console.log('DONE',c.file,JSON.stringify(capture.snapshots.at(-1)),'errors',errors.length);
}
(async()=>{const srv=await serve();const browser=await chromium.launch({channel:'msedge',args:['--autoplay-policy=no-user-gesture-required','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']});try{for(let i=0;i<chosen.length;i+=3)await Promise.all(chosen.slice(i,i+3).map(c=>record(browser,srv.url,c)));}finally{await browser.close();srv.close();}
 const md=['# C2 HELL — gameplay short videos','','Reference: https://www.youtube.com/shorts/53Nk_KkGW1g','','Ten 32-second portrait MP4 files. Real game sessions at the built-in 2×/4× speeds, with two editorial jump cuts per clip. White/red brand cards, amber numbered chapter labels, monospaced subtitles, native game music and effects. English overlays; English and Spanish post captions below. Add your actual game/store URL to the post or bio.','',''];clips.forEach(c=>md.push('## '+c.file+'.mp4','', '**YouTube title:** C2 HELL | '+c.name,'','**EN:** '+c.stages.map(s=>s[1]).slice(0,2).join(' ')+' C2 HELL — tactical air defense command. #C2HELL #indiegame #strategygame','','**ES:** '+c.es+' #C2HELL #juegoindie #estrategia',''));fs.writeFileSync(path.join(out,'captions.md'),md.join('\n'));console.log('PACK READY',out);
})().catch(e=>{console.error(e);process.exitCode=1;});
