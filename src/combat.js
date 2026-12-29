// Règles de combat : dégâts, statuts divins, projectiles, zones, butin.
import * as THREE from 'three';
import { G, Build, S, INK, addShake, flash } from './gfx.js';
import { W, SAVE, later } from './state.js';
import { FX, burst, num, ring, bolt, zone, tele, boom, slash, dust, spark } from './fx.js';
import { GODS, has, bv, slotOf } from './boons.js';
import { rand, dist, angleTo, angDiff, turn, chance, clamp, pick, TAU } from './core.js';
import { sfx } from './audio.js';
import { rumble } from './input.js';
import { toon } from './gfx.js';

export const inCone = (o, t, ang, r, arc, pad = 0) => { const d = dist(o, t); return d < r + pad && (d < pad + .5 || Math.abs(angDiff(ang, angleTo(o, t))) < arc / 2 + Math.atan2(pad, d)); };
export const inRect = (o, t, ang, len, w, pad = 0) => { const dx = t.x - o.x, dz = t.z - o.z, f = dx * Math.sin(ang) + dz * Math.cos(ang), s = Math.abs(dx * Math.cos(ang) - dz * Math.sin(ang)); return f > -pad && f < len + pad && s < w / 2 + pad; };
export const alive = () => W.enemies.filter(e => e.hp > 0 && !e.hidden && e.born <= 0);
export const nearest = (p, max = 99, not) => { let b = null, bd = max; for (const e of alive()) if (e !== not && !(not instanceof Set && not.has(e))) { const d = dist(p, e) - e.r; if (d < bd) { bd = d; b = e; } } return b; };
export const stop = t => { W.stop = Math.max(W.stop, t); };

// ---------------------------------------------------------------- dégâts infligés
export function hurt(e, amount, o = {}) { // o: src slot, dir, kb, crit, status
  if (e.hp <= 0 || e.hidden || e.born > 0 || e.invul) return 0; const h = W.hero, s = h.s; let d = amount, crit = false; const direct = !!o.src;
  d *= s.dmg; const slot = direct ? slotOf(o.src) : null, god = slot?.god; let kb = o.kb ?? 0, cc = s.crit + (o.crit || 0);
  if (direct) {
    if (god === 'sobek' && (o.src === 'atk' || o.src === 'spe')) { d *= 1 + slot.val / 100; kb = kb * 1.7 + 6; } if (god === 'isis' && (o.src === 'atk' || o.src === 'spe')) d *= 1 + slot.val / 100; if (god === 'horus' && (o.src === 'atk' || o.src === 'spe')) cc += slot.val / 100;
    if (h.wing > 0 && (o.src === 'atk' || o.src === 'spe')) { d *= 1 + h.wingV / 100; h.wing = 0; e.st.mark = 5; burst(e.x, 1, e.z, 0xffd23a, 10, { speed: 6 }); }
    if (e.st.mark > 0) { cc += .3; e.st.mark = 0; } if (h.ham.includes('w4') && e.hp > e.maxHp * .8) d *= 1.8;
  } else if (o.canCrit) cc = o.canCrit; else cc = 0;
  if (cc > 0 && Math.random() < cc) { crit = true; d *= s.critMul; }
  if (h.hp < h.maxHp * .4 && has('sek_rage')) d *= 1 + bv('sek_rage') / 100; if (e.hp < e.maxHp * .35 && has('sob_machoire')) d *= 1 + bv('sob_machoire') / 100; if (e.st.weak > 0 && has('duo_delta')) d *= 1 + bv('duo_delta') / 100; if (e.boss && W.run?.amulet === 'ammout') d *= 1.2;
  if (e.guard && o.dir !== undefined && Math.abs(angDiff(e.a, o.dir + Math.PI)) < 1.1) { d *= .25; sfx('block'); burst(e.x + Math.sin(e.a) * .8, 1.2, e.z + Math.cos(e.a) * .8, 0xffe0a0, 6, { speed: 5 }); }
  d = Math.max(1, Math.round(d)); e.hp -= d; e.hitT = .12; e.seenHit = 1; h.dealt = (h.dealt || 0) + d; if (W.run) W.run.dmg += d;
  num(e.x, e.rig.h + (e.fly || 0) + .5, e.z, d, crit ? 'crit' : o.cls || (direct ? '' : 'st'));
  if (o.src !== 'ult') h.ult = Math.min(100, h.ult + d * .085 * s.ultRate * (e.boss ? .6 : 1));
  if (direct) {
    burst(e.x, 1.1, e.z, crit ? [0xffffff, 0xffd23a] : [0xffffff, e.color || 0xffb080], crit ? 14 : 7, { ang: o.dir, spread: .7, speed: 9, up: 4, size: .26, life: .32 }); sfx(crit ? 'crit' : 'hit'); stop(crit ? .06 : o.heavy ? .07 : .028); if (o.heavy || crit) addShake(.22);
    if (crit && has('duo_re')) addBurn(e, bv('duo_re')); if (god) applyGod(god, slot, e, o);
  }
  if (e.hp <= 0) { kill(e, o); return d; }
  if (!e.boss) { if (e.armor > 0) { e.armor -= d; if (e.armor <= 0) { e.armor = 0; e.rig.setInk(INK); burst(e.x, 1.2, e.z, [0xffc040, 0xfff0c0], 22, { speed: 9 }); sfx('vase'); e.stun(.7); ring(e.x, e.z, 2, 0xffc040); } } else { if (kb) push(e, o.dir ?? angleTo(h, e), kb / (e.mass || 1)); if (direct && (o.stun || (e.stunImm <= 0 && !e.acting))) e.stun(o.stun || .24); } }
  return d;
}
function push(e, dir, v) { e.kx = Math.sin(dir) * v; e.kz = Math.cos(dir) * v; e.kt = .3; e.kv = v; }
export function wallHit(e) { // appelé par le mouvement quand un ennemi projeté percute un mur
  if (e.kv < 8 || e.boss) return; e.kv = 0; const d = 14 + bv('sob_crue'); burst(e.x, .8, e.z, [0x3ae08a, 0xffffff], 14, { speed: 7 }); dust(e.x, e.z, 6); sfx('slam'); addShake(.25); hurt(e, d, { cls: 'st' }); if (has('duo_maree')) glyph(e, bv('duo_maree')); e.stun?.(.5);
}
export function addBurn(e, v) { v *= 1 + bv('sek_chair') / 100; e.st.burn = (e.st.burn || 0) + v; }
export function chain(from, v, n = 3, hit = new Set()) { // éclair qui rebondit
  n += has('seth_chaine') ? 2 : 0; v *= 1 + bv('seth_chaine') / 100; let p = from, y = 1.2; const step = (p, k) => { if (k <= 0) return; const e = nearest(p, 6.5, hit); if (!e) return; hit.add(e); bolt(p.x, y, p.z, e.x, 1.1, e.z, 0xb46aff); sfx('zap'); burst(e.x, 1.1, e.z, 0xc9a0ff, 5, { speed: 5 }); hurt(e, v, { cls: 'zap', canCrit: has('duo_paix') ? bv('duo_paix') / 100 : 0 }); later(.07, () => step(e, k - 1)); }; step(p, n);
}
export function glyph(e, v, at) { if (e && e.st.glyph) return; const p = e || at, m = tele('circle', { x: p.x, z: p.z, r: 2.1, dur: .95, color: 0x4fc8ff }); if (e) e.st.glyph = v; sfx('glyph'); const go = { t: .95, up: () => { if (e && e.hp > 0) { p.x = e.x; p.z = e.z; } m.place(p.x, p.z); } }; W.zones.push({ x: p.x, z: p.z, r: 0, life: .95, tick: () => {}, upd: go.up, end: () => { if (e) e.st.glyph = 0; ring(p.x, p.z, 2.3, 0x6fd8ff); burst(p.x, .5, p.z, [0x6fd8ff, 0xffffff], 18, { speed: 7, up: 7 }); flash(p.x, p.z, 0x6fd8ff, 25); for (const q of alive()) if (dist(q, p) < 2.1 + q.r) hurt(q, v, { cls: 'st' }); if (has('duo_heures')) chain({ x: p.x, z: p.z }, bv('duo_heures'), 2); } }); }
function applyGod(g, s, e, o) { const v = s.val * (o.proc ?? 1); if (o.src !== 'atk' && o.src !== 'spe') return; if (g === 'sekhmet') { addBurn(e, v); burst(e.x, 1, e.z, [0xff5a1c, 0xffc040], 5, { speed: 3, up: 6, grav: -2, shape: 0, size: .4 }); } if (g === 'seth') chain(e, v, 3, new Set([e])); if (g === 'isis') e.st.weak = 4; if (g === 'thot') glyph(e, v); if (g === 'horus' && o.src) e.st.mark = 4; }

export function kill(e, o = {}) {
  e.hp = 0; e.dead = 0; e.co = null; SAVE.kills++; if (W.run) W.run.kills++; const h = W.hero; sfx('kill'); burst(e.x, 1, e.z, [e.color || 0xffb060, 0xffffff], 22, { speed: 9, up: 8, size: .34, life: .7 }); dust(e.x, e.z, 8, 0x3a2838, 3); stop(e.boss ? .25 : .045); if (e.elite) addShake(.35);
  if (o.dir !== undefined) { e.kx = Math.sin(o.dir) * 7; e.kz = Math.cos(o.dir) * 7; e.kt = .3; e.kv = 0; } if (chance(bv('sek_sang') / 100)) heal(5); if (e.st.burn > 0 && has('duo_larmes')) { heal(2); for (const q of alive()) if (dist(q, e) < 3.5) addBurn(q, bv('duo_larmes')); ring(e.x, e.z, 3.5, 0xff6a30); }
  if (!e.summoned && W.run) { drop('gold', e.x, e.z, e.elite ? 7 : chance(.5) ? 2 : 1); if (chance(.045)) drop('datte', e.x, e.z, 1); } e.onDeath?.();
}
export function statuses(e, dt) {
  const s = e.st; if (s.weak > 0) { s.weak -= dt; if (chance(dt * 6)) spark(e.x + rand(-.4, .4), rand(.5, 1.8), e.z + rand(-.4, .4), 0xff7ab8, { vy: 1, size: .22, shape: 0 }); } if (s.mark > 0) { s.mark -= dt; if (chance(dt * 8)) spark(e.x, e.rig.h + .4, e.z, 0xffd23a, { vy: .5, size: .3 }); }
  if (s.burn > 0) { e.bt = (e.bt || 0) - dt; if (chance(dt * 22)) spark(e.x + rand(-.4, .4), rand(.3, 1.5), e.z + rand(-.4, .4), pick([0xff4a1c, 0xffa030]), { vy: 2.6, size: .42, shape: 0, life: .4 }); if (e.bt <= 0) { e.bt = .4; const d = Math.max(4, s.burn * .2); s.burn -= d; if (s.burn < 1) s.burn = 0; hurt(e, d, { cls: 'fire' }); } } if (s.slow > 0) s.slow -= dt;
}
// ---------------------------------------------------------------- dégâts subis
export function hitHero(d, from, o = {}) {
  const h = W.hero; if (!h || h.hp <= 0 || W.cine || h.iframe > 0 || h.god > 0 || W.won) return false; d *= W.diff || 1; if (from?.st?.weak > 0) d *= .7; if (from?.boss && W.run?.amulet === 'ammout') d *= .85; d *= h.s.taken; if (SAVE.opt.god) d *= .4; d = Math.max(1, Math.round(d));
  if (h.shield > 0) { h.shield--; h.iframe = .6; ring(h.x, h.z, 2.4, 0xff9ad0); burst(h.x, 1, h.z, 0xffb0dc, 16); sfx('block'); num(h.x, 2.6, h.z, 'Paré', 'heal'); return false; }
  h.hp -= d; h.iframe = .75; h.hurtT = .25; G.hurt = Math.min(1, .45 + d / 50); addShake(.5); stop(.08); sfx('hurt'); rumble(.8, 160); num(h.x, 2.6, h.z, '-' + d, 'bad'); burst(h.x, 1, h.z, [0xff3040, 0xffffff], 12, { speed: 7 }); h.ult = Math.min(100, h.ult + d * .5); if (W.run) { W.run.taken += d; W.run.lastFoe = from?.name || o.name || 'la Douât'; }
  if (from && from.x !== undefined) { const a = angleTo(from, h); h.kx = Math.sin(a) * (o.kb ?? 5); h.kz = Math.cos(a) * (o.kb ?? 5); if (has('seth_retour') && from.hp > 0) later(.05, () => { bolt(from.x, 9, from.z, from.x, .5, from.z, 0xc080ff, .2); hurt(from, bv('seth_retour'), { cls: 'zap' }); }); }
  if (h.hp <= 0) { h.hp = 0; W.onHeroDown?.(); } return true;
}
export function heal(v, quiet) { const h = W.hero; v = Math.min(h.maxHp - h.hp, v); if (v <= 0) return; h.hp += v; if (!quiet) { num(h.x, 2.6, h.z, '+' + Math.round(v * 10) / 10, 'heal'); burst(h.x, .6, h.z, [0x7affb0, 0xffffff], 10, { speed: 2, up: 4, grav: -2 }); sfx('heal'); } }

// ---------------------------------------------------------------- projectiles
const protos = {}; const pmat = toon(); const proto = (k, f) => { if (!protos[k]) { const b = new Build(); f(b); protos[k] = b.build(pmat, { shadow: false, glowInk: INK }); protos[k].traverse(o => { if (o.geometry) o.geometry.userData.keep = true; }); } return protos[k].clone(); };
const SHOT = {
  arrow: b => { b.add(S.cyl(.025, .025, .9, 5), 0xf2d9a0, 0, 0, 0, Math.PI / 2); b.glow(S.cone(.09, .34, 5), 0x7ff4ff, 2.6, 0, 0, .55, Math.PI / 2); b.add(S.box(.2, .02, .2), 0x1b2a63, 0, 0, -.4); }, orb: b => { b.glow(S.sph(.26, 10, 8), 0xff4a40, 1.7); b.glow(S.sph(.14, 8, 6), 0xfff0c0, 2, 0, .16, 0); }, venom: b => { b.glow(S.sph(.24, 10, 8), 0x80e830, 1.5); b.glow(S.sph(.13, 8, 6), 0xf0ffc0, 2, 0, .15, 0); }, soul: b => { b.glow(S.sph(.23, 10, 8), 0x6a9aff, 1.7); b.glow(S.cone(.18, .6, 7), 0x4060e0, 1.3, 0, 0, -.32, -Math.PI / 2); }, chaos: b => { b.glow(S.ico(.29), 0xff40c0, 1.7); b.glow(S.ico(.15), 0xffd8f4, 2, 0, .16, 0); },
  wave: b => { b.glow(S.tor(.8, .09, 6, 16, Math.PI), 0x5ff0ff, 2, 0, 0, 0, Math.PI / 2); }, falcon: b => { b.glow(S.cone(.14, .6, 5), 0xffd23a, 2, 0, 0, 0, Math.PI / 2); for (const s of [-1, 1]) b.glow(S.box(.5, .03, .2), 0xffe890, 1.6, s * .28, 0, -.05, 0, s * .5, s * .3); }, feather: b => b.glow(S.cone(.1, .7, 4), 0xffe070, 2, 0, 0, 0, Math.PI / 2, 0, 0, 1, 1, .4), vase: b => { b.add(S.lathe([[.1, 0], [.24, .2], [.24, .4], [.12, .55], [.16, .62]], 10), 0xf4efe2, 0, -.3, 0); b.add(S.dome(.15), 0x16142e, 0, .3, 0); b.glow(S.tor(.24, .03, 5, 12), 0x4ff0ff, 2, 0, 0, 0, Math.PI / 2); }, chisel: b => { b.add(S.box(.24, .16, 1), 0x3b3a5a, 0, 0, 0); b.glow(S.cone(.16, .5, 4), 0xff9a30, 2.4, 0, 0, .7, Math.PI / 2); },
};
export function shot(kind, x, z, ang, speed, o = {}) { const m = proto(kind, SHOT[kind]); m.position.set(x, o.y ?? 1, z); m.rotation.y = ang; if (o.scale) m.scale.setScalar(o.scale); G.scene.add(m); const s = { kind, x, z, a: ang, v: speed, r: o.r ?? .3, dmg: o.dmg ?? 10, life: o.life ?? 3, m, foe: o.foe ?? true, hit: new Set(), ...o }; W.shots.push(s); return s; }
export function killShot(s, fx = true) { s.dead = true; s.m.removeFromParent(); if (fx) burst(s.x, 1, s.z, s.foe ? 0xff6080 : 0x7ff4ff, 5, { speed: 4 }); }
export function updateShots(dt) {
  const h = W.hero, R = W.room; for (const s of W.shots) {
    if (s.dead) continue; s.life -= dt; if (s.life <= 0) { s.onEnd?.(s); killShot(s, false); continue; } let sdt = dt; if (s.foe) for (const z of W.zones) if (z.freeze && dist(z, s) < z.r) sdt *= .15;
    if (s.home) { const t = s.foe ? h : nearest(s, 14, s.hit); if (t) s.a = turn(s.a, angleTo(s, t), s.home * sdt); } if (s.acc) s.v += s.acc * sdt; s.x += Math.sin(s.a) * s.v * sdt; s.z += Math.cos(s.a) * s.v * sdt; s.m.position.x = s.x; s.m.position.z = s.z; s.m.rotation.y = s.a; if (s.kind === 'chaos') s.m.rotation.x += dt * 5; if (chance(dt * 26) && !FX.headless) spark(s.x, s.m.position.y, s.z, s.foe ? { venom: 0x9aff40, soul: 0x80b0ff, chaos: 0xff40c0 }[s.kind] || 0xff6040 : s.kind === 'falcon' || s.kind === 'feather' ? 0xffd23a : 0x5ff0ff, { size: .2, life: .28, shape: 0 });
    if (!s.ghost && (!R.inside(s.x, s.z) ? !s.over : R.solids.some(o => dist(o, s) < o.r))) { if (s.foe || !hitVase(s, s.r)) { killShot(s); s.onEnd?.(s); continue; } }
    if (s.foe) { if (dist(s, h) < s.r + .42 && hitHero(s.dmg, s.owner || s, { kb: 3, name: s.owner?.name })) { killShot(s); } }
    else { hitVase(s, s.r); for (const e of alive()) if (!s.hit.has(e) && dist(s, e) < s.r + e.r) { s.hit.add(e); hurt(e, s.dmg, { src: s.src, dir: s.a, kb: s.kb ?? 4, crit: s.crit, proc: s.proc, cls: s.cls, stun: s.stun }); s.onHit?.(e); if (!s.pierce) { killShot(s); break; } } }
  } W.shots = W.shots.filter(s => !s.dead);
}
export const clearShots = foe => { for (const s of W.shots) if (!foe || s.foe) killShot(s, !!foe); W.shots = W.shots.filter(s => !s.dead); };
export function hitVase(p, r) { let any = false; const R = W.room; for (const v of R.vases) if (!v.dead && dist(v, p) < v.r + r) { v.dead = any = true; v.g.removeFromParent(); burst(v.x, .5, v.z, [v.c, 0xe0a83c], 14, { speed: 5, up: 6, dark: true, size: .3, a: 1 }); sfx('vase'); if (chance(.55)) drop('gold', v.x, v.z, pick([1, 1, 2, 3])); else if (chance(.07)) drop('datte', v.x, v.z, 1); } if (any) R.vases = R.vases.filter(v => !v.dead); return any; }

// ---------------------------------------------------------------- zones persistantes (heka, feu…)
export function addZone(o) { const f = o.color !== undefined ? zone(o.x, o.z, o.r, o.color, o.life, { col2: o.color2, op: o.op }) : null; const z = { every: .5, tt: 0, ...o, f }; W.zones.push(z); return z; }
export function updateZones(dt) { for (const z of W.zones) { z.life -= dt; z.upd?.(dt); z.tt -= dt; if (z.tt <= 0) { z.tt += z.every || .5; z.tick?.(z); } if (z.life <= 0) { z.gone = true; if (z.f) z.f.dead = true; z.end?.(z); } } W.zones = W.zones.filter(z => !z.gone); }
export const foeFire = (x, z, r, life, dmg, owner) => addZone({ x, z, r, life, color: 0xff4a10, color2: 0xffd060, every: .15, tick: q => { if (dist(q, W.hero) < r + .2) hitHero(dmg, owner, { kb: 1, name: owner?.name }); } });

// ---------------------------------------------------------------- butin
export function drop(kind, x, z, n) { for (let i = 0; i < n; i++) { const m = proto(kind, kind === 'gold' ? b => { b.add(S.cyl(.17, .17, .06, 12), 0xffc23a, 0, 0, 0, Math.PI / 2); b.glow(S.box(.1, .1, .08), 0xffe080, 1.5); } : b => { b.add(S.sph(.2, 8, 6), 0x9a3a1a, 0, 0, 0, 0, 0, 0, 1, 1.4, 1); b.glow(S.sph(.1, 6, 5), 0x80ffa0, 2, 0, .1, .14); b.add(S.box(.05, .16, .05), 0x3a8a3a, 0, .32, 0); }); G.scene.add(m); const a = rand(TAU), v = rand(2, 5); W.pickups.push({ kind, x, z, y: .6, vx: Math.sin(a) * v, vz: Math.cos(a) * v, vy: 5, t: 0, m }); } }
export function updatePickups(dt) { const h = W.hero; for (const p of W.pickups) { p.t += dt; const d = dist(p, h); if (p.t > .5 && (d < 3.2 || W.cleared) && !(p.kind === 'datte' && h.hp >= h.maxHp)) { const k = Math.min(1, dt * (6 + p.t * 3)); p.x += (h.x - p.x) * k; p.z += (h.z - p.z) * k; } else { p.x += p.vx * dt; p.z += p.vz * dt; p.vx *= 1 - 3 * dt; p.vz *= 1 - 3 * dt; W.room.collide(p, .2); } p.vy -= 18 * dt; p.y = Math.max(.35, p.y + p.vy * dt); if (p.y === .35) p.vy *= -.4; p.m.position.set(p.x, p.y + Math.sin(p.t * 4) * .06, p.z); p.m.rotation.y = p.t * 3.5; if (d < .8 && p.t > .3) { if (p.kind === 'datte' && h.hp >= h.maxHp && !W.cleared) continue; p.gone = true; p.m.removeFromParent(); if (p.kind === 'gold') { W.run.gold += 3; sfx('coin'); } else heal(12); } } W.pickups = W.pickups.filter(p => !p.gone); }
export function clearWorld() { for (const e of W.enemies) { e.rig.root.removeFromParent(); e.cleanup?.(); } clearShots(); for (const p of W.pickups) p.m.removeFromParent(); for (const z of W.zones) if (z.f) z.f.dead = true; W.enemies = []; W.zones = []; W.pickups = []; W.timers = []; W.interacts = []; }
export { G, boom, slash };
