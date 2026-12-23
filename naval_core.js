/* C2 HELL — simulación naval: buques y submarinos propios con órdenes, convoy en marcha, submarinos y corsarios enemigos.
 * Sin DOM ni canvas: trabaja sobre la partida G (G.units, G.assets, G.air) y guarda su estado en G.sea. La usan game.js y los tests (Node).
 * Unidades de mundo: ancho 1000. Posiciones de misión: [x, dy], con dy medido desde el centro del mapa (el alto depende de la pantalla).
 * Profundidad (depth): 0 superficie · 1 cota periscópica · 2 inmersión profunda. */
'use strict';
(function (root) {
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, dst = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

/* Clases propias. range/sensor/radar/mspeed usan la escala original (game.js aplica DS); el bloque sea va ya en unidades de mundo.
 * sea: hp casco · spd velocidad (en inmersión, sub) · gun {r, dmg, rel} · dc cargas (nº) y pk · sonar alcance activo · torp {n, r, dmg} */
const AA = (drone, cruise) => ({ drone, decoy: drone, cruise, ballistic: 0, arm: 0 });
const CLASSES = {
  esc: { id: 'esc', short: 'ESC', cost: 110, range: 120, reload: 1.3, ammo: 30, mspeed: 420, mcost: 4, sensor: 150, radar: 260, restock: 40, unlock: 1e9, naval: true, pk: AA(.3, .22),
    sea: { hp: 70, spd: 8, gun: { r: 70, dmg: 6, rel: 2.4 }, dc: 10, pk: .4, sonar: 95 } },
  dd: { id: 'dd', short: 'DD', cost: 200, range: 190, reload: 1.1, ammo: 40, mspeed: 480, mcost: 8, sensor: 165, radar: 290, restock: 70, unlock: 1e9, naval: true, pk: AA(.42, .34),
    sea: { hp: 100, spd: 13, gun: { r: 100, dmg: 9, rel: 2 }, dc: 8, pk: .45, sonar: 100, torp: { n: 4, r: 80, dmg: 80 } } },
  ca: { id: 'ca', short: 'CA', cost: 340, range: 240, reload: 1, ammo: 50, mspeed: 520, mcost: 10, sensor: 190, radar: 340, restock: 90, unlock: 1e9, naval: true, pk: AA(.48, .42),
    sea: { hp: 210, spd: 12, gun: { r: 150, dmg: 15, rel: 2.6 }, dc: 0, pk: 0, sonar: 0 } },
  bb: { id: 'bb', short: 'BB', cost: 700, range: 260, reload: .9, ammo: 70, mspeed: 520, mcost: 12, sensor: 210, radar: 380, restock: 120, unlock: 1e9, naval: true, pk: AA(.5, .45),
    sea: { hp: 460, spd: 10, gun: { r: 205, dmg: 34, rel: 4 }, dc: 0, pk: 0, sonar: 0 } },
  sub: { id: 'sub', short: 'SUB', cost: 260, range: 0, reload: 1, ammo: 0, mspeed: 0, mcost: 0, sensor: 150, radar: 0, restock: 0, unlock: 1e9, naval: true, pk: {},
    sea: { hp: 90, spd: 9, sub: 5, dc: 0, pk: 0, sonar: 120, torp: { n: 8, r: 130, dmg: 95 } } }
};
const FOES = {
  uboat: { hp: 100, spd: 8.5, sub: 4.2, torp: 8, fireR: 66, dmg: 58, bounty: 70, tag: 'SUB' },
  raider: { hp: 520, spd: 8, gun: { r: 190, dmg: 17, rel: 2.8 }, aa: .14, bounty: 250, tag: 'RDR' },
  escort: { hp: 110, spd: 11, gun: { r: 85, dmg: 8, rel: 2.4 }, asw: 62, aa: .05, bounty: 80, tag: 'ESC' }
};
const TORP_V = 24, ZONE = 230;   // velocidad del torpedo · radio de despliegue alrededor del convoy en preparación

/* ---- creación ---- */
function create(G, ms, o) {   // o: { W, H, land(x,y), rnd, cb: { log(key, p, cls), fx(x, y, kind), sunk(ent, foe), aim } , radarMul, pkMod, armor }
  const s = ms.sea, cy = o.H / 2;
  const N = G.sea = { s, W: o.W, H: o.H, cy, o, t: 0, T: s.T, foes: [], torps: [], tracers: [], datums: [], left: 0, sunk: 0, lost: [], roster: [], dead: 0, got: {}, escaped: false, scatter: false, id: 1, detT: 0,
    pend: s.foes.map(f => ({ k: f[0], name: f[1], x: f[2], y: cy + f[3], t: f[4], o: f[5] || {} })).sort((a, b) => a.t - b.t), total: s.foes.length, c: null };
  if (s.conv) {
    const P = s.conv.path.map(p => [p[0], cy + p[1]]); let len = 0; for (let i = 1; i < P.length; i++) len += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
    N.c = { x: P[0][0], y: P[0][1], path: P.slice(1), spd: len / s.T, vx: 0, vy: 0 };
    s.conv.ships.forEach((sh, i) => {   // columnas de 3; el portaaviones va en el centro
      const n = s.conv.ships.length, cols = 3, rows = Math.ceil(n / cols), carrier = sh[1] === 'airbase', off = sh[2] || [(i % cols - 1) * 46, (Math.floor(i / cols) - (rows - 1) / 2) * 44];
      G.assets.push({ id: 's' + i, sea: true, type: sh[1] || 'merchant', name: sh[0], owner: null, hp: 100, maxhp: 100, emit: true, rdown: 0, w: carrier ? .2 : .1, tw: carrier ? .16 : .1, radar: carrier ? 130 : 0, off, x: N.c.x + off[0], y: N.c.y + off[1], hdg: 0, vx: 0, vy: 0 });
    });
  }
  return N;
}
function mkShip(G, D, x, y, name) {
  const N = G.sea, S = D.sea, u = { id: ++G.id, def: D, sea: true, x, y, hp: S.hp, maxhp: S.hp, hdg: -Math.PI / 2, v: 0, vx: 0, vy: 0, order: 'hold', path: [], foe: null, off: null, add: false, roe: 'free', emit: true, sonar: 'act', chase: true,
    dc: S.dc, dcMax: S.dc, torp: S.torp ? S.torp.n : 0, cdG: 1, cdD: 0, cdT: 1, depth: 0, dWant: 0, dT: 0, batt: 100, name, tw: D.id === 'sub' ? 0 : .06 };
  if (S.sub) u.sonar = 'pas';
  if (N.c) { u.order = 'escort'; u.off = [x - N.c.x, y - N.c.y]; }
  N.roster.push(u); return u;
}
const isSub = u => !!u.def.sea.sub;
const alive = u => u.hp > 0;

/* ---- órdenes del jugador ---- */
function inZone(N, u, x, y) { const c = N.c || u.z0 || (u.z0 = { x: u.x, y: u.y }); return Math.hypot(x - c.x, y - c.y) <= (N.c ? ZONE : 90); }
function move(N, u, x, y, prep) {   // devuelve null si se acepta o la clave del motivo de rechazo
  x = clamp(x, 14, N.W - 14); y = clamp(y, 14, N.H - 14);
  if (N.o.land(x, y)) return 'nv.noLand';
  if (prep) { if (!inZone(N, u, x, y)) return 'nv.noZone'; u.x = x; u.y = y; if (u.off) u.off = [x - N.c.x, y - N.c.y]; return null; }
  if (u.add && u.order === 'path') u.path.push([x, y]); else { u.order = 'path'; u.path = [[x, y]]; }
  u.foe = null; return null;
}
function attack(u, f) { u.order = 'attack'; u.foe = f; u.path = []; u.auto = false; }
function rejoin(N, u) { u.foe = null; u.path = []; if (N.c && !N.scatter) { u.order = 'escort'; u.off = u.off || [0, -110]; } else u.order = 'hold'; }
function stop(u) { u.order = 'hold'; u.path = []; u.foe = null; }
function setDepth(u, d) { if (!isSub(u) || (d > 0 && u.batt <= 5)) return false; u.dWant = d; return true; }
function scatter(N, G) {   // dispersar el convoy: cada mercante huye por su cuenta; ya no hay formación que escoltar
  if (!N.c || N.scatter) return false;
  N.scatter = true; const r = nearest(N.c, N.foes.filter(f => f.D.gun)), away = r ? Math.atan2(N.c.y - r.y, N.c.x - r.x) : Math.atan2(N.c.vy, N.c.vx);
  const L = G.assets.filter(a => a.sea); L.forEach((a, i) => { const an = away + (i / Math.max(1, L.length - 1) - .5) * 2.2; a.run = [Math.cos(an), Math.sin(an)]; });
  for (const u of G.units) if (u.sea && u.order === 'escort') u.order = 'hold';
  return true;
}

/* ---- ayudas ---- */
function nearest(p, list, max) { let b = null, bd = max || 1e9; for (const q of list) { const d = dst(p, q); if (d < bd) { bd = d; b = q; } } return b; }
function steer(N, e, tx, ty, spd, dt) {   // rumbo con giro limitado y desvío ante la costa; true al llegar
  const d = Math.hypot(tx - e.x, ty - e.y); if (d < Math.max(3, spd * dt)) { e.v = 0; e.vx = e.vy = 0; return true; }
  let want = Math.atan2(ty - e.y, tx - e.x);
  e.avT = (e.avT || 0) - dt;
  if (e.avT <= 0) {
    e.avT = .3; e.av = 0; const look = Math.min(18, d);
    if (N.o.land(e.x + Math.cos(want) * look, e.y + Math.sin(want) * look)) {
      const side = e.side || 1; e.av = null;
      for (const k of [.5, -.5, 1, -1, 1.5, -1.5, 2.1, -2.1]) if (!N.o.land(e.x + Math.cos(want + k * side) * 18, e.y + Math.sin(want + k * side) * 18)) { e.av = k * side; e.side = k * side > 0 ? 1 : -1; break; }
    }
  }
  if (e.av === null) { e.v = 0; e.vx = e.vy = 0; return false; }
  want += e.av || 0;
  let dh = want - e.hdg; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); e.hdg += clamp(dh, -1.5 * dt, 1.5 * dt);
  const sp = spd * (Math.abs(dh) > 1.2 ? .55 : 1); e.v = sp; e.vx = Math.cos(e.hdg) * sp; e.vy = Math.sin(e.hdg) * sp;
  const nx = clamp(e.x + e.vx * dt, e.foe0 ? -40 : 8, N.W + (e.foe0 ? 40 : -8)), ny = clamp(e.y + e.vy * dt, e.foe0 ? -40 : 8, N.H + (e.foe0 ? 40 : -8));
  if (N.o.land(nx, ny) && !N.o.land(e.x, e.y)) { e.v = 0; e.vx = e.vy = 0; e.avT = 0; e.hdg += .8 * dt; return false; }
  e.x = nx; e.y = ny; return false;
}
const lead = (p, t, v) => { const k = Math.min(30, dst(p, t) / Math.max(1, v)); return [t.x + (t.vx || 0) * k, t.y + (t.vy || 0) * k]; };
const wx = G => { const w = G.lv && G.lv.weather; return w === 'fog' ? .55 : w === 'night' ? .65 : w === 'storm' ? .75 : 1; };
const seaMul = G => G.lv && G.lv.weather === 'storm' ? .8 : 1;   // la mar gruesa ensordece el sonar
const hasRadar = (N, u) => !!u.def.radar && !!N.s.radar;
/* Alcance al que una unidad propia ve la superficie (y los aviones): con radar encendido, el del radar; si no, los serviolas. */
function look(N, G, u) {
  if (u.depth === 2) return 0; if (u.depth === 1) return 62 * wx(G);
  return hasRadar(N, u) && u.emit ? u.def.radar * N.o.radarMul() : u.def.sensor * wx(G);
}
function sonarR(N, G, u) { const r = u.def.sea.sonar; return r ? r * (u.sonar === 'act' ? 1 : .62) * N.o.radarMul() * seaMul(G) : 0; }

/* ---- daños ---- */
function hurtFoe(N, G, f, dmg, by) {
  if (f.dead) return; f.hp -= dmg;
  if (f.hp <= f.maxhp * (G.goal && G.goal.t === 'cripple' ? .6 : 0)) N.got[f.name] = 1;
  if (f.hp <= 0) {
    f.dead = true; f.hp = 0; N.sunk++; if (f.k === 'uboat') N.dead++; G.credits += f.D.bounty; G.stats.shipsSunk = (G.stats.shipsSunk || 0) + 1; N.o.cb.sunk(f, true, by);
  } else if (f.k === 'uboat' && f.hp <= 40 && f.depth > 0) { f.forced = true; f.depth = 0; N.o.cb.log('nv.forced', { n: label(f) }, 'good'); }
}
function hurtOwn(N, G, e, dmg, by) {   // e: buque propio o mercante
  if (e.hp <= 0) return; dmg *= N.o.armor(); e.hp = Math.max(0, e.hp - dmg);
  if (e.hp > 0) { N.o.cb.hit(e, dmg, by); return; }
  N.lost.push(e.name); if (e.def) { const i = G.units.indexOf(e); if (i >= 0) G.units.splice(i, 1); G.stats.shipsLost = (G.stats.shipsLost || 0) + 1; }
  N.o.cb.sunk(e, false, by);
}
const label = f => (f.idT || 0) >= 3 || f.dead ? f.name : f.k === 'uboat' ? 'SUB?' : '???';

/* ---- torpedos ---- */
function shoot(N, from, t, own, dmg, n, r) {
  const [ax, ay] = (() => { let x = t.x, y = t.y; for (let i = 0; i < 3; i++) { const k = Math.hypot(x - from.x, y - from.y) / TORP_V; x = t.x + (t.vx || 0) * k; y = t.y + (t.vy || 0) * k; } return [x, y]; })();
  const base = Math.atan2(ay - from.y, ax - from.x), err = (N.o.rnd() - .5) * .1;
  for (let i = 0; i < n; i++) { const an = base + err + (i - (n - 1) / 2) * .09; N.torps.push({ x: from.x, y: from.y, vx: Math.cos(an) * TORP_V, vy: Math.sin(an) * TORP_V, own, dmg, life: r * 1.45 / TORP_V, deep: !!(t.depth > 0) }); }
}
function stepTorps(N, G, dt) {
  for (let i = N.torps.length - 1; i >= 0; i--) {
    const p = N.torps[i]; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
    const L = p.own ? N.foes.filter(f => p.deep ? f.depth === 1 || f.depth === 2 : !f.depth) : G.assets.filter(a => a.sea && a.hp > 0).concat(G.units.filter(u => u.sea && u.depth === 0));
    const h = nearest(p, L, 8);
    if (h) {
      N.torps.splice(i, 1);
      if (N.o.rnd() < .1) { N.o.cb.log('nv.dud', {}, ''); continue; }   // torpedo defectuoso
      N.o.cb.fx(h.x, h.y, 'torp');
      if (p.own) { if (h.k !== 'uboat') h.spdK = Math.max(.35, (h.spdK || 1) * .62); hurtFoe(N, G, h, p.dmg * (.8 + N.o.rnd() * .4), 'torp'); if (!h.dead) N.o.cb.log('nv.torpHit', { n: label(h) }, 'good'); }
      else hurtOwn(N, G, h, p.dmg * (.8 + N.o.rnd() * .4), 'torp');
    } else if (p.life <= 0 || N.o.land(p.x, p.y)) N.torps.splice(i, 1);
  }
}
function gunfire(N, G, from, t, g, own) {
  const d = dst(from, t), hit = N.o.rnd() < clamp(.78 - .42 * d / g.r, .2, .8) * (own ? N.o.pkMod(1) : 1);
  N.tracers.push({ x: from.x, y: from.y, tx: t.x + (hit ? 0 : (N.o.rnd() - .5) * 26), ty: t.y + (hit ? 0 : (N.o.rnd() - .5) * 26), t: 0, own });
  const k = g.dmg * (from.dmgK || 1) * (.7 + N.o.rnd() * .6);
  if (hit) { if (own) hurtFoe(N, G, t, k, 'gun'); else hurtOwn(N, G, t, k, 'gun'); }
  if (!own && !t.def && !N.scatter) { const b = nearest(t, G.assets.filter(a => a.sea && a !== t && a.hp > 0), 60); if (b) hurtOwn(N, G, b, k * .8, 'gun'); }   // en formación cerrada, los piques largos caen sobre el barco de al lado: por eso se dispersa el convoy
}

/* ---- buques propios ---- */
function stepOwn(N, G, u, dt) {
  const S = u.def.sea, rf = N.foes; u.cdG -= dt; u.cdD -= dt; u.cdT -= dt;
  if (S.sub) {
    if (u.dWant !== u.depth) { u.dT += dt; if (u.dT >= 3) { u.dT = 0; u.depth += u.dWant > u.depth ? 1 : -1; } } else u.dT = 0;
    if (u.depth > 0) { u.batt = Math.max(0, u.batt - (u.v > .5 ? .55 : .2) * dt); if (u.batt <= 0 && u.dWant > 0) { u.dWant = 0; N.o.cb.log('nv.battOut', { n: u.name }, 'bad'); } } else u.batt = Math.min(100, u.batt + 2.2 * dt);
  }
  const spd = (S.sub && u.depth ? S.sub : S.spd) * (u.spdK || 1) * (u.hp < u.maxhp * .35 ? .6 : 1) * (G.lv && G.lv.weather === 'storm' ? .88 : 1);
  // persecución automática: un escolta en formación sale tras un contacto submarino próximo y vuelve a su puesto
  if (u.order === 'escort' && u.chase && S.dc && u.dc > 0 && u.roe === 'free') {
    const f = nearest(u, rf.filter(q => q.k === 'uboat' && q.tracked && G.units.filter(o => o !== u && o.foe === q).length < 2), 95);
    if (f) { u.order = 'attack'; u.foe = f; u.auto = true; }
  }
  if (u.order === 'escort') { const tx = N.c.x + u.off[0], ty = N.c.y + u.off[1], d = Math.hypot(tx - u.x, ty - u.y); if (d < 4) { u.x += (tx - u.x) * Math.min(1, dt); u.y += (ty - u.y) * Math.min(1, dt); u.vx = N.c.vx; u.vy = N.c.vy; u.v = N.c.spd; u.hdg = Math.atan2(N.c.vy, N.c.vx); u.x += N.c.vx * dt; u.y += N.c.vy * dt; } else steer(N, u, tx + N.c.vx * 2, ty + N.c.vy * 2, spd, dt); }
  else if (u.order === 'path') { if (steer(N, u, u.path[0][0], u.path[0][1], spd, dt)) { u.path.shift(); if (!u.path.length) stop(u); } }
  else if (u.order === 'attack') {
    const f = u.foe; let done = !f || f.dead || f.gone;
    if (!done && !f.tracked && (N.t - (f.lk ? f.lk.t : 0) > 14 || Math.hypot(f.lk.x - u.x, f.lk.y - u.y) < 5)) done = true;
    if (!done && u.auto && N.c && Math.hypot(u.x - N.c.x - u.off[0], u.y - N.c.y - u.off[1]) > 170) done = true;
    if (done) rejoin(N, u);
    else {
      const p = f.tracked ? lead(u, f, spd) : [f.lk.x, f.lk.y], d = dst(u, f), keep = f.k === 'uboat' && !S.sub ? 0 : S.sub ? S.torp.r * .8 : S.torp && u.torp > 0 ? S.torp.r * .7 : S.gun ? S.gun.r * .72 : 0;
      if (d > keep || !f.tracked) steer(N, u, p[0], p[1], spd, dt); else { const an = Math.atan2(f.y - u.y, f.x - u.x) + 1.7; steer(N, u, u.x + Math.cos(an) * 40, u.y + Math.sin(an) * 40, spd * .7, dt); }   // a distancia de tiro: rumbo paralelo
    }
  } else { u.v = 0; u.vx = u.vy = 0; }
  if (u.roe !== 'free') return;
  const pick = (test, r) => u.foe && u.foe.tracked && !u.foe.dead && test(u.foe) && dst(u, u.foe) <= r ? u.foe : nearest(u, rf.filter(f => f.tracked && test(f)), r);
  if (S.gun && u.cdG <= 0) { const f = pick(q => !q.depth, S.gun.r); if (f) { u.cdG = S.gun.rel; gunfire(N, G, u, f, S.gun, true); } }
  if (S.dc && u.dc > 0 && u.cdD <= 0) {
    const hh = !!N.s.hedgehog, f = pick(q => q.depth > 0, hh ? 38 : 22);
    if (f) {
      u.dc--; u.cdD = 6; G.stats.dcs = (G.stats.dcs || 0) + 1; N.o.cb.fx(f.x, f.y, 'dc');
      const hit = N.o.rnd() < N.o.pkMod(Math.min(.9, S.pk * (N.s.dcMul || 1) * (hh ? 1.25 : 1) * (f.alert ? 1 : 1.35)));
      if (!hh) f.lostT = 2.5;   // la explosión y el punto ciego del ASDIC hacen perder el contacto
      f.scare = 9; f.alert = true;
      if (hit) { N.o.cb.log('nv.dcHit', { u: u.name, n: label(f) }, 'good'); hurtFoe(N, G, f, 42 + N.o.rnd() * 45, u.name); } else N.o.cb.log('nv.dcMiss', { u: u.name }, '');
      if (u.dc === 0) N.o.cb.log('nv.dcOut', { u: u.name }, 'bad');
    }
  }
  if (S.torp && u.torp > 0 && u.cdT <= 0 && u.depth < 2) {
    const f = S.sub ? (u.order === 'attack' ? (u.foe && u.foe.tracked && !u.foe.dead && dst(u, u.foe) <= S.torp.r ? u.foe : null) : pick(q => q.k !== 'escort', S.torp.r) || pick(() => true, 45)) : pick(q => q.k === 'raider', S.torp.r);   // un submarino no malgasta torpedos en escoltas si tiene un blanco asignado
    if (f) { const n = Math.min(2, u.torp); u.torp -= n; u.cdT = S.sub ? 13 : 9; shoot(N, u, f, true, S.torp.dmg, n, S.torp.r); u.loud = 6; N.o.cb.log('nv.torpOwn', { u: u.name, n: label(f) }, 'warn'); }
  }
  u.loud = Math.max(0, (u.loud || 0) - dt);
}

/* ---- enemigos ---- */
function spawn(N, p) {
  const D = FOES[p.k], o = p.o, f = { id: N.id++, foe0: true, k: p.k, D, name: p.name, x: p.x, y: p.y, hdg: Math.PI / 2, hp: o.hp || D.hp, maxhp: o.hp || D.hp, spd: o.spd || D.spd, spdK: 1, dmgK: o.dmgK || 1, vx: 0, vy: 0, v: 0, depth: o.depth || 0, ai: o.ai || 'hunt', path: (o.path || []).map(q => [q[0], N.cy + q[1]]), torp: o.torp != null ? o.torp : D.torp || 0,
    guard: o.guard || null, off: o.off || [0, 0], batt: 100, cdT: 3, cdG: 2, scare: 0, scareCd: 0, lostT: 0, idT: 0, tracked: false, lk: null };
  N.foes.push(f);
  if (N.s.hfdf && p.k === 'uboat') { const a = N.o.rnd() * 6.28; N.datums.push({ x: clamp(p.x + Math.cos(a) * 45, 40, N.W - 40), y: clamp(p.y + Math.sin(a) * 45, 40, N.H - 40), r: 85, t: 0 }); N.o.cb.log('nv.hfdf', {}, 'warn'); }
  return f;
}
const outside = (N, f) => f.x < -20 || f.x > N.W + 20 || f.y < -20 || f.y > N.H + 20;
function exitPt(N, f) { const e = [[f.x, -60, f.y], [f.x, N.H + 60, N.H - f.y], [-60, f.y, f.x], [N.W + 60, f.y, N.W - f.x]].filter(q => !N.o.land(clamp(q[0], 0, N.W), clamp(q[1], 0, N.H))).sort((a, b) => a[2] - b[2])[0]; return e || [f.x, -60]; }
function stepUboat(N, G, f, dt) {
  const ships = G.units.filter(u => u.sea && !isSub(u)), war = nearest(f, ships), dw = war ? dst(f, war) : 1e9;
  f.cdT -= dt; f.scare -= dt; f.scareCd -= dt; f.lostT -= dt;
  // el ASDIC activo se oye desde lejos: el submarino se sumerge a fondo y se aparta un rato (disuade, pero lo pone en guardia)
  if (f.depth > 0 && f.scareCd <= 0) for (const u of ships) if (u.sonar === 'act' && u.def.sea.sonar && dst(u, f) < u.def.sea.sonar * .8) { f.scare = 6; f.scareCd = 26; f.alert = true; break; }
  const air = G.air.some(a => (a.state === 'out') && dst(a, f) < 70), radar = N.s.esm && ships.some(u => u.emit && dst(u, f) < u.def.radar * .8);
  if (!f.forced) {
    if (f.depth === 0) { if (dw < 72 || air || radar) f.dive = (f.dive || 0) + dt; else f.dive = 0; if (f.dive > 2.6) { f.depth = 1; f.dive = 0; } }
    else { if (f.scare > 0) f.depth = 2; else if (f.depth === 2) f.depth = 1; if ((f.batt <= 0 || (dw > 130 && !air && !radar && f.ai !== 'dived')) && f.scare <= 0) f.depth = 0; }
  }
  f.batt = clamp(f.batt + (f.depth ? (f.ai === 'dived' ? 0 : -.5) : 3) * dt, 0, 100);
  const spd = (f.depth ? f.D.sub : f.spd) * (f.forced ? .5 : 1);
  if (f.ai === 'transit' || f.ai === 'dived') {   // en tránsito hacia su base: no busca pelea
    if (f.path.length) { if (steer(N, f, f.path[0][0], f.path[0][1], spd, dt)) f.path.shift(); } else { f.gone = true; N.escaped = true; }
    return;
  }
  if (f.torp <= 0 || f.forced) { const e = exitPt(N, f); steer(N, f, e[0], e[1], spd, dt); if (outside(N, f)) { f.gone = true; N.left++; } return; }
  if (f.scare > 0 && war) { const an = Math.atan2(f.y - war.y, f.x - war.x) + (f.id % 2 ? .7 : -.7); steer(N, f, clamp(f.x + Math.cos(an) * 60, 10, N.W - 10), clamp(f.y + Math.sin(an) * 60, 10, N.H - 10), spd, dt); return; }
  const pre = G.assets.filter(a => a.sea && a.hp > 0), big = pre.filter(a => a.type === 'airbase' && dst(a, f) < 150), t = nearest(f, big.length ? big : pre.length ? pre : ships);
  if (!t) return;
  const d = dst(f, t);
  if (d < f.D.fireR && f.cdT <= 0 && f.depth < 2) { const n = Math.min(2, f.torp); f.torp -= n; f.cdT = 24; shoot(N, f, t, false, f.D.dmg, n, f.D.fireR); f.scare = 9; f.scareCd = 16; if (f.tracked) N.o.cb.log('nv.torpIn', { n: t.name }, 'bad'); return; }
  const p = lead(f, t, spd); if (d > f.D.fireR * .8) steer(N, f, p[0], p[1], spd, dt); else steer(N, f, t.x + (t.vx || 0) * 20, t.y + (t.vy || 0) * 20, spd * .6, dt);
}
function heardSub(N, f, r) { return u => { const d = dst(u, f); return u.depth === 0 ? d < 140 * (u.loud > 0 ? 1.3 : 1) : d < (r || 0) * (u.v < .5 && !(u.loud > 0) ? .5 : u.sonar === 'act' ? 1.7 : u.loud > 0 ? 1.4 : 1) * (u.depth === 2 ? .8 : 1); }; }
function stepShip(N, G, f, dt) {   // corsarios y escoltas de superficie
  f.cdG -= dt; f.cdD = (f.cdD || 0) - dt; const spd = f.spd * f.spdK * (f.hp < f.maxhp * .3 ? .7 : 1), g = f.D.gun;
  const subs = G.units.filter(u => u.sea && isSub(u)), ships = G.units.filter(u => u.sea && !isSub(u)), pre = G.assets.filter(a => a.sea && a.hp > 0), seen = subs.filter(heardSub(N, f, f.D.asw));
  if (f.D.asw && seen.length) { const s = nearest(f, seen); f.hunt = { u: s, x: s.x, y: s.y, t: 12 }; }
  if (f.hunt) { f.hunt.t -= dt; if (f.hunt.t <= 0 || f.hunt.u.hp <= 0) f.hunt = null; }
  if (f.hunt) {
    steer(N, f, f.hunt.x, f.hunt.y, spd, dt); const u = f.hunt.u;
    if (u.depth > 0 && f.cdD <= 0 && dst(f, u) < 20) { f.cdD = 7; N.o.cb.fx(u.x, u.y, 'dc'); if (N.o.rnd() < (u.depth === 2 ? .3 : .5)) hurtOwn(N, G, u, 22 + N.o.rnd() * 22, 'dc'); else N.o.cb.log('nv.dcNear', { n: u.name }, 'warn'); }
  } else if (f.guard) { const q = N.foes.find(z => z.name === f.guard && !z.dead && !z.gone); if (q) { steer(N, f, q.x + f.off[0] + q.vx * 3, q.y + f.off[1] + q.vy * 3, spd, dt); } else { const e = exitPt(N, f); steer(N, f, e[0], e[1], spd, dt); if (outside(N, f)) { f.gone = true; N.left++; } } }
  else if (f.path.length) { if (steer(N, f, f.path[0][0], f.path[0][1], spd, dt)) { f.path.shift(); if (!f.path.length) { f.gone = true; N.escaped = true; } } }
  else if (f.ai === 'hunt') {
    if (f.hp < f.maxhp * .25) { const e = exitPt(N, f); steer(N, f, e[0], e[1], spd, dt); if (outside(N, f)) { f.gone = true; N.left++; } }
    else { const t = nearest(f, pre.length ? pre : ships); if (t) { if (dst(f, t) > g.r * .6) steer(N, f, t.x, t.y, spd, dt); else { const an = Math.atan2(t.y - f.y, t.x - f.x) + 1.5; steer(N, f, f.x + Math.cos(an) * 40, f.y + Math.sin(an) * 40, spd * .7, dt); } } }
  }
  if (f.cdG <= 0) {   // prefiere los buques de guerra que se le echan encima; luego, los mercantes
    const t = nearest(f, ships, g.r * .85) || nearest(f, pre, g.r) || nearest(f, subs.filter(u => u.depth === 0), Math.min(g.r, 120));
    if (t) { f.cdG = g.rel; f.gunT = N.t; gunfire(N, G, f, t, g, false); }
  }
}

/* ---- detección ---- */
function detect(N, G, dt) {
  const own = G.units.filter(u => u.sea), k = wx(G);
  for (const f of N.foes) {
    const big = f.k === 'raider' ? 1.25 : 1; let tr = f.gunT != null && N.t - f.gunT < 5 && own.some(u => dst(u, f) < 230);   // los fogonazos delatan
    if (!tr) for (const u of own) {
      const d = dst(u, f);
      if (f.depth === 0 && d <= look(N, G, u) * big) { tr = true; break; }
      if (f.depth === 1 && u.depth < 2 && d <= 20) { tr = true; break; }
      if (f.depth > 0 ? f.lostT <= 0 && d <= sonarR(N, G, u) * (f.depth === 2 && u.sonar !== 'act' ? .8 : 1) : isSub(u) && d <= sonarR(N, G, u) * 1.5 * big) { tr = true; break; }
    }
    if (!tr && f.depth < 2) for (const a of G.air) if (a.state === 'out' || a.state === 'rtb') { if (dst(a, f) <= (f.depth ? 28 : Math.max(60, a.def.radar * .8) * Math.max(k, .7) * big)) { tr = true; break; } }
    if (tr) { if (!f.seen) { f.seen = true; N.o.cb.contact(f); } f.idT += dt; f.lk = { x: f.x, y: f.y, t: N.t }; } else if (f.tracked) f.idT = Math.min(f.idT, 3);
    f.tracked = tr;
  }
}

/* ---- aviones propios contra buques: devuelve 'hit' | 'miss' | 'lost' ---- */
const airCan = (D, f) => !!D.asv && !f.dead && !f.gone && f.depth < 2;
const airPk = (N, D, f) => clamp(N.o.pkMod(D.asv * (f.depth === 1 ? .5 : f.k === 'uboat' ? 1 : .75)), 0, .95);
function airStrike(N, G, a, f) {
  const D = a.def; N.o.cb.fx(f.x, f.y, 'dc');
  const hit = N.o.rnd() < airPk(N, D, f);
  if (hit) { if (f.k !== 'uboat') f.spdK = Math.max(.35, f.spdK * (N.o.rnd() < .5 ? .5 : .8)); hurtFoe(N, G, f, D.asvDmg * (.75 + N.o.rnd() * .5), a.label); }
  f.scare = 12; f.alert = true; if (f.k === 'uboat' && !f.dead && !f.forced) f.depth = 1;
  return N.o.rnd() < (f.D.aa || .03) ? 'lost' : hit ? 'hit' : 'miss';
}

/* ---- paso ---- */
function step(G, dt) {
  const N = G.sea; if (!N) return; N.t += dt;
  while (N.pend.length && N.t >= N.pend[0].t) spawn(N, N.pend.shift());
  if (N.c) {
    const c = N.c;
    if (c.path.length) { const p = c.path[0], d = Math.hypot(p[0] - c.x, p[1] - c.y); if (d <= c.spd * dt) { c.x = p[0]; c.y = p[1]; c.path.shift(); } else { c.vx = (p[0] - c.x) / d * c.spd; c.vy = (p[1] - c.y) / d * c.spd; c.x += c.vx * dt; c.y += c.vy * dt; } } else c.vx = c.vy = 0;
    for (const a of G.assets) if (a.sea && a.hp > 0) {
      if (a.run) { const v = 5.5, nx = a.x + a.run[0] * v * dt, ny = a.y + a.run[1] * v * dt; a.vx = a.run[0] * v; a.vy = a.run[1] * v; if (nx < 24 || nx > N.W - 24) { a.run[0] = 0; a.vx = 0; } else if (ny < 24 || ny > N.H - 24) { a.run[1] = 0; a.vy = 0; } else if (!N.o.land(nx, ny)) { a.x = nx; a.y = ny; } a.hdg = Math.atan2(a.run[1], a.run[0]); }
      else { a.x = c.x + a.off[0]; a.y = c.y + a.off[1]; a.vx = c.vx; a.vy = c.vy; if (c.vx || c.vy) a.hdg = Math.atan2(c.vy, c.vx); }
    }
  }
  detect(N, G, dt);
  for (const u of G.units.slice()) if (u.sea && alive(u)) stepOwn(N, G, u, dt);
  for (const f of N.foes.slice()) if (!f.dead && !f.gone) { if (f.k === 'uboat') stepUboat(N, G, f, dt); else stepShip(N, G, f, dt); }
  stepTorps(N, G, dt);
  N.foes = N.foes.filter(f => !f.dead && !f.gone);
  for (const L of [N.tracers, N.datums]) for (let i = L.length - 1; i >= 0; i--) { L[i].t += dt; if (L[i].t > (L === N.tracers ? .35 : 26)) L.splice(i, 1); }
}

/* ---- objetivos: goal = { t: 'convoy', n } mercantes a salvo · { t: 'subs', n } submarinos hundidos · { t: 'sink' | 'cripple', x } buque concreto (cripple: casco <= 60 %) ---- */
const afloat = G => G.assets.filter(a => a.sea && a.hp > 0 && a.type === 'merchant').length;
function progress(G) {
  const N = G.sea, g = G.goal; if (!g) return 1;
  if (g.t === 'convoy') return afloat(G) >= g.n ? 1 : 0;
  if (g.t === 'subs') return clamp(N.dead / g.n, 0, 1);
  const f = N.foes.find(q => q.name === g.x); if (N.got[g.x]) return 1;
  if (g.t === 'cripple' && f) return clamp((f.maxhp - f.hp) / (f.maxhp * .4), 0, 1);
  return f ? clamp((f.maxhp - f.hp) / f.maxhp, 0, .99) : 0;
}
function integrity(G) {   // con convoy, su estado; sin él, el de la flota inicial y los refuerzos
  const N = G.sea, sh = G.assets.filter(a => a.sea), L = sh.some(a => a.type === 'merchant') ? sh : sh.concat(N.roster); let s = 0, w = 0;
  for (const a of L) { const k = a.def ? a.def.sea.hp / 200 : a.w; s += a.hp / a.maxhp * k; w += k; }
  return w ? s / w * 100 : 100;
}
function verdict(G, airDone) {   // null = sigue · { win } · { win: false, why }
  const N = G.sea, g = G.goal, ok = progress(G) >= 1, conv = !!N.c;
  if (conv && g && g.t === 'convoy' && !ok) return { win: false, why: 'convoy' };
  if (conv && g && g.t === 'subs' && afloat(G) * 2 < G.assets.filter(a => a.type === 'merchant').length) return { win: false, why: 'convoy' };   // cazar submarinos no vale a costa de perder medio convoy
  if (conv && G.assets.some(a => a.type === 'merchant') ? integrity(G) < 25 : !N.roster.some(alive)) return { win: false, why: N.roster.some(alive) ? 'convoy' : 'fleet' };
  if (g && (g.t === 'sink' || g.t === 'cripple')) { if (ok) return { win: true }; if (N.escaped) return { win: false, why: 'escaped' }; }
  const clear = !N.foes.length && !N.pend.length && !N.torps.length && airDone;
  if (N.t >= N.T || (clear && N.t > 5)) return ok ? { win: true } : { win: false, why: g ? g.t : 'convoy' };
  return null;
}

root.C2_NAVAL = { CLASSES, FOES, ZONE, create, mkShip, step, move, attack, rejoin, stop, setDepth, scatter, look, sonarR, hasRadar, isSub, label, hurtOwn, hurtFoe, airCan, airPk, airStrike, progress, integrity, verdict, afloat, inZone, nearest };
if (typeof module !== 'undefined' && module.exports) module.exports = root.C2_NAVAL;
})(typeof window !== 'undefined' ? window : globalThis);
