const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { chromium } = require('playwright');
const { serve } = require('../tests/lib');
const outDir = path.resolve(__dirname, '../feature-demos');
fs.mkdirSync(outDir, { recursive: true });
function convert(from, to) {
  const result = spawnSync('ffmpeg', ['-hide_banner','-loglevel','error','-y','-i',from,'-vf','scale=900:1600:force_original_aspect_ratio=decrease,pad=900:1600:(ow-iw)/2:(ow-iw)/2,fps=30,format=yuv420p','-c:v','libx264','-preset','fast','-crf','20','-movflags','+faststart',to], { stdio:'inherit' });
  if (result.status !== 0) throw new Error('ffmpeg failed');
}
function caption(page, text) { return page.evaluate(value => { const old=document.getElementById('demo-caption'); if(old) old.remove(); const e=document.createElement('div'); e.id='demo-caption'; e.textContent=value; e.style.cssText='position:fixed;z-index:99999;top:10px;left:10px;right:10px;padding:12px 14px;background:#000;color:#fff500;border:2px solid #fff500;border-radius:8px;font:700 15px/1.3 system-ui,sans-serif;text-align:center;pointer-events:none'; document.body.append(e); },text); }
(async()=>{
 const server=await serve(); const browser=await chromium.launch({channel:'msedge',args:['--disable-background-timer-throttling','--autoplay-policy=no-user-gesture-required']});
 const ctx=await browser.newContext({viewport:{width:450,height:800},deviceScaleFactor:1,hasTouch:true,recordVideo:{dir:outDir,size:{width:450,height:800}}}); const page=await ctx.newPage();
 page.on('pageerror',e=>console.error('PAGEERROR',e.message)); await page.goto(server.url+'index.html?lang=en&unlock&nointro'); await page.waitForFunction(()=>window.__C2&&__C2.SET);
 await page.evaluate(()=>{ const A=__C2; A.SET.tutDone=true; A.showSettings(); document.querySelector('[data-a=access]').click(); });
 await page.waitForSelector('[data-a=vision-preset]'); await caption(page,'CONFIGURE: contrast, screen detail, choices, targeting and resupply'); await page.waitForTimeout(3000);
 await page.click('[data-a=vision-preset]'); await page.waitForTimeout(2800);
 await page.click('#overlay [data-a=back]'); await page.waitForTimeout(800);
 await page.evaluate(()=>{
  const A=__C2, overlay=document.getElementById('overlay'); overlay.classList.add('hidden');
  A.newGame(3); A.SET.choiceMode='essential'; A.SET.targetAssist='extra'; A.SET.autoResupply='low'; A.applyA11y(); A.UI.tab='def'; A.buildDock();
  const G=A.G, anchor=G.assets.find(a=>a.type==='capital')||G.assets[0], D=A.SAM.gun;
  let placed=false; for(let radius=50; radius<=180&&!placed; radius+=20) for(let angle=0;angle<6.28&&!placed;angle+=.35){const x=anchor.x+Math.cos(angle)*radius,y=anchor.y+Math.sin(angle)*radius;if(A.validPlace(x,y,D))placed=A.placeUnit(D,x,y);}
  A.startOps(0); G.speed=0;
  if(G.units[0]){G.units[0].ammo=Math.max(1,Math.floor(G.units[0].max*.2));G.credits=500;A.autoResupplyTick();A.select({kind:'unit',ref:G.units[0]});}
 });
 await caption(page,'ESSENTIAL CHOICES: three clear defense options, with a visible “Show all choices” button'); await page.waitForTimeout(3000);
 await page.locator('#cards .choice-toggle').click(); await page.waitForTimeout(1800);
 await caption(page,'EXTRA TARGET HELP: contact selection accepts a wider touch area');
 const pickProof=await page.evaluate(()=>{ const A=__C2,G=A.G; A.SET.choiceMode='essential'; A.buildDock(); const t={alive:true,tracked:true,kind:'drone',x:200,y:600,vx:0,vy:1,spd:A.THREAT.drone.spd,age:0,ph:0,hist:[],seen:true,lost:false,id:999,idT:3,D:A.THREAT.drone,target:G.assets[0],_surv:1}; G.threats.push(t); let picked=null; for(let x=100;x<920&&!picked;x+=70) for(let y=130;y<1250&&!picked;y+=70){t.x=x;t.y=y; const r=A.pickEntity(x*A.view.s+A.view.ox+55,y*A.view.s+A.view.oy); if(r&&r.ref===t)picked=r;} if(picked)A.select(picked); return {kind:picked&&picked.kind,selected:!!picked}; }); console.log('Target acquisition in video:',JSON.stringify(pickProof));
 await page.waitForTimeout(2800);
 const proof=await page.evaluate(()=>({contrast:document.documentElement.dataset.contrast,density:document.documentElement.dataset.infoDensity,mode:__C2.SET.choiceMode,assist:__C2.SET.targetAssist,resupply:__C2.SET.autoResupply,ammo:__C2.G.units[0]&&__C2.G.units[0].ammo})); console.log('Recorded low-vision demo proof:',JSON.stringify(proof));
 const video=page.video(); await ctx.close(); const webm=path.join(outDir,'low-vision-mode.webm'); fs.renameSync(await video.path(),webm); convert(webm,path.join(outDir,'low-vision-mode.mp4')); fs.unlinkSync(webm); await browser.close(); server.close();
})().catch(e=>{console.error(e);process.exitCode=1;});
