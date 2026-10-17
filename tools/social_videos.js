// Create ten vertical C2 HELL social clips from the English store screenshots.
// Usage: node tools/social_videos.js
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const out = path.join(root, 'social', 'videos');
const textDir = path.join(out, 'text');
fs.mkdirSync(textDir, { recursive: true });

const clips = [
  { shot: 'en_1_menu.png', file: '01-defend-the-sky.mp4', title: 'DEFEND THE SKY', sub: 'A tactical air defense command sim', feature: 'RADARS  •  MISSILES  •  FIGHTERS', detail: 'Hold the line as the waves close in.', end: 'START WITH THE FREE CAMPAIGN', caption: 'Start with the free campaign.' },
  { shot: 'en_4_operation.png', file: '02-every-wave-is-a-decision.mp4', title: 'EVERY WAVE IS A DECISION', sub: 'Radar on or off? Missile or gun?', feature: 'YOUR COMMAND. YOUR CALL.', detail: 'Spend carefully. Protect the base.', end: 'TAKE COMMAND', caption: 'What would you do?' },
  { shot: 'en_4_operation.png', file: '03-read-the-radar.mp4', title: 'READ THE RADAR', sub: 'Friendly. Hostile. Unknown.', feature: 'TRACK  •  IDENTIFY  •  ENGAGE', detail: 'Learn to read the tactical picture.', end: 'CAN YOU SPOT THE THREAT?', caption: 'Could you spot the threat?' },
  { shot: 'en_3_briefing.png', file: '04-plan-then-act.mp4', title: 'PLAN FIRST', sub: 'Place defenses. Assign aircraft.', feature: 'PREPARATION  →  OPERATION', detail: 'Then run the mission in real time.', end: 'PLAN. THEN ENGAGE.', caption: 'Good planning is half the win.' },
  { shot: 'en_6_archive.png', file: '05-a-campaign-in-history.mp4', title: 'THE KOREAN WAR CAMPAIGN', sub: '1950–1953  •  24 missions', feature: 'HISTORICAL AIRCRAFT & BRIEFINGS', detail: 'Play through real episodes of the war.', end: 'EXPLORE THE CAMPAIGN', caption: 'Explore 24 missions in the Korean War campaign.' },
  { shot: 'en_4_operation.png', file: '06-protect-hungnam.mp4', title: 'PROTECT HUNGNAM', sub: 'December 1950. The evacuation begins.', feature: 'HOLD THE HARBOR', detail: 'Protect the port until the last ship.', end: 'DEFEND THE EVACUATION', caption: 'Could you hold the line?' },
  { shot: 'en_5_debrief.png', file: '07-a-new-objective-every-time.mp4', title: 'A NEW OBJECTIVE EVERY TIME', sub: 'Evacuate. Destroy. Intercept. Hold.', feature: 'ADAPT YOUR PLAN', detail: 'Survival is only part of the mission.', end: 'TAKE ON THE NEXT MISSION', caption: 'Which objective would test you most?' },
  { shot: 'en_4_operation.png', file: '08-bring-your-pilots-home.mp4', title: 'YOUR PILOTS HAVE NAMES', sub: 'Callsigns. Kill marks. Decorations.', feature: 'EVERY SORTIE COUNTS', detail: 'Bring your squadron home.', end: 'LEAD YOUR SQUADRON', caption: 'Which callsign would you choose?' },
  { shot: 'en_5_debrief.png', file: '09-the-mission-report.mp4', title: 'THE MISSION REPORT', sub: 'Stars. Kills. Your top pilot.', feature: 'SHARE YOUR DEBRIEF', detail: 'Then challenge a friend to beat it.', end: 'SHARE YOUR MISSION REPORT', caption: 'Send your best report to a friend.' },
  { shot: 'en_2_campaign.png', file: '10-wanted-playtesters.mp4', title: 'WANTED: PLAYTESTERS', sub: 'Try a few missions and tell us what needs work.', feature: 'HELP SHAPE C2 HELL', detail: 'Follow for playtest updates.', end: 'FOLLOW FOR PLAYTEST UPDATES', caption: 'We’re looking for players to help tune the campaign. Follow for updates.' },
];

function run(args) {
  const r = spawnSync('ffmpeg', args, { cwd: root, stdio: 'inherit', windowsHide: true });
  if (r.error) throw r.error;
  if (r.status !== 0) throw new Error(`ffmpeg exited with ${r.status}`);
}
function writeText(name, value) {
  const p = path.join(textDir, name);
  fs.writeFileSync(p, value, 'utf8');
  return p.replace(/\\/g, '/').replace(/^([A-Za-z]):/, '$1\\:');
}

const font = 'C\\:/Windows/Fonts/arial.ttf';
const audio = path.join(out, 'command-pulse.wav');
run(['-y', '-f', 'lavfi', '-i', "aevalsrc=exprs='0.10*sin(2*PI*55*t)*(0.68+0.32*sin(2*PI*0.16*t))+0.045*sin(2*PI*110*t)*(0.55+0.45*sin(2*PI*0.42*t))+0.026*sin(2*PI*164.81*t)*(0.55+0.45*sin(2*PI*0.12*t))+if(lt(mod(t,2),0.10),0.012*sin(2*PI*880*t),0)':s=48000:d=15", '-af', 'afade=t=in:d=1.2,afade=t=out:st=13.8:d=1.2,alimiter=limit=0.8', '-c:a', 'pcm_s16le', audio]);

const lines = [
  '# C2 HELL — Short video upload pack',
  '',
  'Ten 15-second vertical clips (1080 × 1920, MP4/H.264 + AAC) for Instagram Reels, TikTok, and YouTube Shorts. The clips use English game footage and captions below are provided in English and Spanish. Add the game link to your post or bio before publishing.',
  '',
  'Suggested hashtags: #C2HELL #indiegame #gamedev #mobilegame #towerdefense #wargame #strategygame #airdefense',
  '',
];
clips.forEach((c, i) => {
  lines.push(`## ${String(i + 1).padStart(2, '0')} · ${c.file}`, '', `**EN:** ${c.caption} #C2HELL #indiegame #strategygame`, `**ES:** ${[
    'Defiende el cielo con radares, misiles y cazas. Empieza con la campaña gratuita.',
    '¿Radar encendido o apagado? ¿Misil o cañón? ¿Qué harías tú?',
    'Amigo. Hostil. Desconocido. ¿Sabrías leer el radar?',
    'Coloca defensas, asigna aviones y pon la operación en marcha.',
    '24 misiones de la Guerra de Corea, con aeronaves y briefings históricos.',
    'Diciembre de 1950. Protege el puerto de Hungnam hasta el último barco.',
    'Evacuar. Destruir. Interceptar. Mantener. ¿Qué objetivo te pondría a prueba?',
    'Indicativos, derribos y condecoraciones. Lleva a tu escuadrón de vuelta.',
    'Comparte tu parte de misión y reta a tus amigos a superarlo.',
    'Buscamos jugadores para probar la campaña. Síguenos para enterarte.',
  ][i]} #C2HELL #juegoindie #estrategia`, '');
});
fs.writeFileSync(path.join(out, 'captions.md'), `${lines.join('\n')}\n`, 'utf8');

clips.forEach((c, i) => {
  const title = writeText(`title-${i + 1}.txt`, c.title);
  const sub = writeText(`sub-${i + 1}.txt`, c.sub);
  const feature = writeText(`feature-${i + 1}.txt`, c.feature);
  const detail = writeText(`detail-${i + 1}.txt`, c.detail);
  const end = writeText(`end-${i + 1}.txt`, c.end);
  const shot = path.join(root, 'store', 'shots', c.shot);
  const video = path.join(out, c.file);
  const filters = [
    'zoompan=z=min(zoom+0.00012\\,1.045):x=iw/2-(iw/zoom/2)+sin(on/120)*12:y=ih/2-(ih/zoom/2):d=450:s=1080x1920:fps=30',
    'drawbox=x=0:y=110:w=1080:h=340:color=0x06111bcc:t=fill',
    `drawtext=fontfile='${font}':textfile='${title}':expansion=none:fontcolor=0x56e5e3:fontsize=58:x=(w-text_w)/2:y=155:shadowcolor=black@0.8:shadowx=2:shadowy=3:enable='between(t,0,5)'`,
    `drawtext=fontfile='${font}':textfile='${sub}':expansion=none:fontcolor=white:fontsize=36:x=(w-text_w)/2:y=245:shadowcolor=black@0.8:shadowx=2:shadowy=3:enable='between(t,0,5)'`,
    "drawbox=x=0:y=1370:w=1080:h=550:color=0x06111be8:t=fill:enable='gte(t,4.5)'",
    `drawtext=fontfile='${font}':textfile='${feature}':expansion=none:fontcolor=0xffbb46:fontsize=44:x=(w-text_w)/2:y=1450:shadowcolor=black@0.8:shadowx=2:shadowy=3:enable='between(t,4.5,10.5)'`,
    `drawtext=fontfile='${font}':textfile='${detail}':expansion=none:fontcolor=white:fontsize=34:x=(w-text_w)/2:y=1535:shadowcolor=black@0.8:shadowx=2:shadowy=3:enable='between(t,4.5,10.5)'`,
    "drawbox=x=0:y=1370:w=1080:h=550:color=0x06111bf2:t=fill:enable='gte(t,10)'",
    'drawtext=fontfile=' + `'${font}'` + ":text='C2 HELL':fontcolor=0x56e5e3:fontsize=86:x=(w-text_w)/2:y=1450:shadowcolor=black@0.8:shadowx=2:shadowy=3:enable='gte(t,10)'",
    `drawtext=fontfile='${font}':textfile='${end}':expansion=none:fontcolor=white:fontsize=36:x=(w-text_w)/2:y=1590:shadowcolor=black@0.8:shadowx=2:shadowy=3:enable='gte(t,10)'`,
    'drawtext=fontfile=' + `'${font}'` + `:text='${String(i + 1).padStart(2, '0')} / 10':fontcolor=0x9bb2c1:fontsize=26:x=w-text_w-54:y=1835:enable='gte(t,0)'`,
    'format=yuv420p',
  ].join(',');
  console.log(`Rendering ${i + 1}/10: ${c.file}`);
  run(['-y', '-loop', '1', '-framerate', '30', '-i', shot, '-i', audio, '-filter_complex', `[0:v]${filters}[v]`, '-map', '[v]', '-map', '1:a', '-t', '15', '-r', '30', '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', video]);
});
console.log(`Created ${clips.length} videos in ${out}`);
