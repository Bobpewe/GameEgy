// Clavier + souris + manette, réunis en actions.
import { G, groundAt } from './gfx.js';
export const I = { mx: 0, mz: 0, ax: 0, az: 0, aim: false, pad: false, nx: 0, ny: 0, held: {}, press: {}, nintendo: false, ui: [] };
const KEYS = { KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', Space: 'dash', ShiftLeft: 'dash', KeyJ: 'atk', KeyK: 'spe', KeyQ: 'heka', KeyL: 'heka', KeyR: 'ult', KeyE: 'use', KeyF: 'use', Enter: 'use', Tab: 'sheet', KeyC: 'sheet', Escape: 'pause', KeyP: 'pause' };
const PAD = { 0: 'dash', 1: 'heka', 2: 'atk', 3: 'spe', 4: 'ult', 7: 'ult', 5: 'use', 6: 'heka', 8: 'sheet', 9: 'pause' };
const keys = new Set(); let prev = {}, uiPrev = {}, azerty = true; const layout = {};
navigator.keyboard?.getLayoutMap?.().then(m => { for (const c of ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE', 'KeyR']) if (m.get(c)) layout[c] = m.get(c).toUpperCase(); }).catch(() => {});
export function initInput(cv) {
  addEventListener('keydown', e => { if (e.target.tagName === 'INPUT' && e.target.type !== 'range') return; if (KEYS[e.code]) { if (['Tab', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault(); if (e.repeat) return; if (e.key.length === 1) layout[e.code] = e.key.toUpperCase(); I.pad = false; keys.add(e.code); I.press[KEYS[e.code]] = true; const u = { up: 'up', down: 'down', left: 'left', right: 'right', use: 'ok', dash: e.code === 'Space' ? 'ok' : null, pause: 'back', sheet: 'sheet' }[KEYS[e.code]]; if (u) I.ui.push(u); } });
  addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => { keys.clear(); });
  addEventListener('pointermove', e => { if (e.movementX || e.movementY) I.pad = false; I.nx = e.clientX / innerWidth * 2 - 1; I.ny = -(e.clientY / innerHeight * 2 - 1); });
  cv.addEventListener('pointerdown', e => { I.pad = false; I.nx = e.clientX / innerWidth * 2 - 1; I.ny = -(e.clientY / innerHeight * 2 - 1); const a = e.button === 2 ? 'spe' : e.button === 0 ? 'atk' : 'heka'; keys.add('M' + e.button); I.press[a] = true; if (e.button === 1) e.preventDefault(); });
  addEventListener('pointerup', e => keys.delete('M' + e.button)); addEventListener('contextmenu', e => e.preventDefault());
}
const has = a => { for (const k of keys) if (KEYS[k] === a) return true; return false; };
export function pollInput(hero) {
  const h = {}; let x = (has('right') ? 1 : 0) - (has('left') ? 1 : 0), y = (has('up') ? 1 : 0) - (has('down') ? 1 : 0); for (const a of ['dash', 'atk', 'spe', 'heka', 'ult', 'use']) h[a] = has(a); if (keys.has('M0')) h.atk = true; if (keys.has('M2')) h.spe = true;
  let rx = 0, ry = 0, gp = null; try { gp = [...(navigator.getGamepads?.() || [])].find(p => p && p.connected && p.buttons.length > 9); } catch { /* refusé */ }
  if (gp) {
    const dz = v => (Math.abs(v) < .22 ? 0 : v), lx = dz(gp.axes[0]), ly = dz(gp.axes[1]); rx = dz(gp.axes[2] || 0); ry = dz(gp.axes[3] || 0); const b = gp.buttons.map(b => b.pressed || b.value > .5), dx = (b[15] ? 1 : 0) - (b[14] ? 1 : 0), dy = (b[12] ? 1 : 0) - (b[13] ? 1 : 0);
    if (lx || ly || rx || ry || b.some(Boolean)) { I.pad = true; I.nintendo = /nintendo|pro controller|057e|joy-con/i.test(gp.id); } if (I.pad) { x = lx || dx; y = -ly || dy; }
    for (const k in PAD) if (b[k]) { h[PAD[k]] = true; if (!prev[k]) I.press[PAD[k]] = true; } const u = { up: y > .55, down: y < -.55, left: x < -.55, right: x > .55, ok: b[0], back: b[1], sheet: b[8], start: b[9] }; if (I.pad) for (const k in u) if (u[k] && !uiPrev[k]) I.ui.push(k === 'start' ? 'back' : k); uiPrev = u; prev = b; I.gp = gp;
  }
  const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } const s = Math.SQRT1_2; I.mx = (x - y) * s; I.mz = (-x - y) * s; I.held = h; // axes écran → monde isométrique
  if (I.pad) { I.aim = !!(rx || ry); if (I.aim) { I.ax = (rx + ry) * s; I.az = (-rx + ry) * s; } } else if (hero) { const g = groundAt(I.nx, I.ny); I.ax = g.x - hero.x; I.az = g.z - hero.z; I.aim = true; I.gx = g.x; I.gz = g.z; }
}
export const take = a => { const p = I.press[a]; I.press[a] = false; return p; };
export const clearPress = () => { I.press = {}; };
export function rumble(s, ms) { if (!I.pad) return; try { I.gp?.vibrationActuator?.playEffect('dual-rumble', { duration: ms, strongMagnitude: s, weakMagnitude: s * .7 }); } catch { /* sans vibration */ } }
const K = c => layout[c] || { KeyW: 'Z', KeyA: 'Q', KeyQ: 'A' }[c] || c.slice(3);
export function label(a) { if (I.pad) { const n = I.nintendo; return { dash: n ? 'B' : 'A', heka: n ? 'A' : 'B', atk: n ? 'Y' : 'X', spe: n ? 'X' : 'Y', ult: n ? 'L' : 'LB', use: n ? 'R' : 'RB', sheet: n ? '−' : 'Select', pause: n ? '+' : 'Start', move: 'Stick G', ok: n ? 'B' : 'A' }[a]; } return { dash: 'Espace', heka: K('KeyQ'), atk: 'Clic G', spe: 'Clic D', ult: K('KeyR'), use: K('KeyE'), sheet: 'Tab', pause: 'Échap', move: K('KeyW') + K('KeyA') + K('KeyS') + K('KeyD'), ok: 'Entrée' }[a]; }
