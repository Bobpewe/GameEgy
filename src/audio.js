// Son 100 % synthétisé : musique modale (hijaz) à couches + effets.
import { rand, clamp } from './core.js';
let ac, master, musicBus, sfxBus, noise, verb; const vol = { music: .6, sfx: .8 };
export const A = { mode: 'calm', biome: 0, ready: false };
export function initAudio() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
  const C = window.AudioContext || window.webkitAudioContext; if (!C) return; ac = new C();
  const comp = ac.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 5; comp.connect(ac.destination);
  master = ac.createGain(); master.gain.value = .9; master.connect(comp);
  musicBus = ac.createGain(); sfxBus = ac.createGain(); musicBus.connect(master); sfxBus.connect(master);
  noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const ir = ac.createBuffer(2, ac.sampleRate * 2.4, ac.sampleRate); for (let c = 0; c < 2; c++) { const q = ir.getChannelData(c); for (let i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * (1 - i / q.length) ** 3; }
  verb = ac.createConvolver(); verb.buffer = ir; const vg = ac.createGain(); vg.gain.value = .32; verb.connect(vg); vg.connect(musicBus);
  setVol(vol.music, vol.sfx); A.ready = true; A.ac = ac; A.out = comp; next = ac.currentTime + .1; setInterval(tick, 60);
  document.addEventListener('visibilitychange', () => (document.hidden ? ac.suspend() : ac.resume()));
}
export function setVol(m, s) { vol.music = m; vol.sfx = s; if (!ac) return; musicBus.gain.setTargetAtTime(m * 2, ac.currentTime, .1); sfxBus.gain.setTargetAtTime(s, ac.currentTime, .05); }

// --- instruments
const env = (g, t, a, p, d) => { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(p, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); };
const plucks = new Map();
function pluckBuf(m) { // Karplus-Strong : une corde d'oud
  if (plucks.has(m)) return plucks.get(m); const sr = ac.sampleRate, f = 440 * 2 ** ((m - 69) / 12), N = Math.round(sr / f), len = sr * 1.6 | 0, b = ac.createBuffer(1, len, sr), d = b.getChannelData(0), ring = new Float32Array(N); let lp = 0;
  for (let i = 0; i < N; i++) { lp = lp * .45 + (Math.random() * 2 - 1) * .55; ring[i] = lp; } for (let i = 0; i < len; i++) { const j = i % N, k = (j + 1) % N; d[i] = ring[j]; ring[j] = (ring[j] * .52 + ring[k] * .48) * .9965; }
  for (let i = 0; i < len; i++) d[i] *= Math.min(1, (len - i) / 4000); plucks.set(m, b); return b;
}
function pluck(t, m, v, pan = 0) { const s = ac.createBufferSource(); s.buffer = pluckBuf(m); const g = ac.createGain(); g.gain.value = v; const p = ac.createStereoPanner(); p.pan.value = pan; s.connect(g); g.connect(p); p.connect(musicBus); p.connect(verb); s.start(t); }
function ney(t, m, d, v) { const f = 440 * 2 ** ((m - 69) / 12), o = ac.createOscillator(), o2 = ac.createOscillator(), g = ac.createGain(), l = ac.createOscillator(), lg = ac.createGain(); o.type = 'triangle'; o2.type = 'sine'; o.frequency.setValueAtTime(f * .97, t); o.frequency.exponentialRampToValueAtTime(f, t + .09); o2.frequency.value = f * 2.003; l.frequency.value = 5.2; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * .012, t + d * .7); l.connect(lg); lg.connect(o.frequency); const g2 = ac.createGain(); g2.gain.value = .15; o.connect(g); o2.connect(g2); g2.connect(g); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .08); g.gain.setValueAtTime(v * .8, t + d * .75); g.gain.linearRampToValueAtTime(0, t + d); const n = nz(t, d, f * 2, 3, v * .22, null); n.connect(verb); g.connect(musicBus); g.connect(verb); for (const x of [o, o2, l]) { x.start(t); x.stop(t + d + .05); } }
function nz(t, d, f, q, v, out, type = 'bandpass', f2) { const s = ac.createBufferSource(); s.buffer = noise; s.loop = true; const b = ac.createBiquadFilter(); b.type = type; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + d); b.Q.value = q; const g = ac.createGain(); env(g, t, .004, v, d); s.connect(b); b.connect(g); if (out) g.connect(out); s.start(t, Math.random()); s.stop(t + d + .1); return g; }
function dum(t, v, out = musicBus) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(52, t + .13); env(g, t, .002, v, .34); o.connect(g); g.connect(out); o.start(t); o.stop(t + .5); nz(t, .03, 900, 1, v * .3, out); }
function tek(t, v, f = 2600) { nz(t, .06, f, 2.5, v, musicBus); const o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.value = 460; env(g, t, .001, v * .35, .05); o.connect(g); g.connect(musicBus); o.start(t); o.stop(t + .1); }
function bass(t, m, d, v) { const o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(); o.type = 'sawtooth'; o.frequency.value = 440 * 2 ** ((m - 69) / 12); f.type = 'lowpass'; f.frequency.setValueAtTime(700, t); f.frequency.exponentialRampToValueAtTime(160, t + d); env(g, t, .008, v, d); o.connect(f); f.connect(g); g.connect(musicBus); o.start(t); o.stop(t + d + .1); }
function drone(t, m, d, v) { for (const det of [-5, 6]) { const o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(); o.type = 'sawtooth'; o.detune.value = det; o.frequency.value = 440 * 2 ** ((m - 69) / 12); f.type = 'lowpass'; f.frequency.setValueAtTime(180, t); f.frequency.linearRampToValueAtTime(420, t + d / 2); f.frequency.linearRampToValueAtTime(180, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + d * .3); g.gain.linearRampToValueAtTime(0, t + d * 1.05); o.connect(f); f.connect(g); g.connect(musicBus); g.connect(verb); o.start(t); o.stop(t + d * 1.1); } }

// --- séquenceur
const HIJAZ = [0, 1, 4, 5, 7, 8, 10], deg = (r, d) => r + HIJAZ[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7);
const ROOTS = [50, 48, 45, 50], BPM = { calm: 78, combat: 122, boss: 140, title: 66 };
const RH = { maqsum: 'D.TT..D.T...'.padEnd(16, '.'), saidi: 'D.T.D.D.T...T.T.', malfuf: 'D..T..T.D..T..T.' };
let next = 0, step = 0, bar = 0, motif = [], riff = [];
const newMotif = () => { let d = pickN([0, 2, 4, 7]), out = []; for (let i = 0; i < 16; i += pickN([1, 2, 2, 3, 4])) { out.push([i, d]); d += pickN([-2, -1, -1, 1, 1, 2]); d = clamp(d, -2, 10); } return out; };
const pickN = a => a[Math.random() * a.length | 0];
function tick() {
  if (ac.state !== 'running') return; if (next < ac.currentTime - .5) next = ac.currentTime + .05;
  while (next < ac.currentTime + .22) { const m = A.mode, s16 = 60 / BPM[m] / 4; play(m, step, next, s16); next += s16; if (++step === 16) { step = 0; bar++; if (bar % 4 === 0) motif = newMotif(); if (bar % 8 === 0) riff = newMotif(); } }
}
function play(m, s, t, d) {
  const r = ROOTS[A.biome] || 50; if (!motif.length) { motif = newMotif(); riff = newMotif(); }
  if (s === 0 && bar % 2 === 0) drone(t, r - 12, d * 32, m === 'boss' ? .05 : .04);
  if (m === 'calm' || m === 'title') {
    if (bar % 4 < 3) for (const [i, g] of motif) if (i === s && Math.random() < .72) pluck(t, deg(r, g), .3, rand(-.4, .4)); if (s % 8 === 0 && Math.random() < .7) pluck(t, r - 12 + (s ? 7 : 0), .34, -.2);
    if (bar % 4 === 3 && s === 0) ney(t, deg(r + 12, pickN([0, 2, 4])), d * 6, .05); if (bar % 4 === 3 && s === 6) ney(t, deg(r + 12, pickN([1, 3])), d * 8, .045);
    if (m === 'calm' && bar % 2 && (s === 0 || s === 10)) dum(t, .16); return;
  }
  const c = m === 'boss' ? RH.malfuf : A.biome === 1 ? RH.saidi : RH.maqsum, h = c[s]; if (h === 'D') dum(t, .5); if (h === 'T') tek(t, .26); if (s % 2 && Math.random() < .5) tek(t, .07, 4200); if (s === 4 || s === 12) nz(t, .09, 6200, 1, .1, musicBus, 'highpass');
  if (m === 'boss' && s % 4 === 0) dum(t, .3);
  const root = bar % 8 >= 6 ? 1 : bar % 8 >= 4 ? 3 : 0; if ([0, 3, 6, 8, 11, 14].includes(s)) bass(t, deg(r - 12, root) - (s === 14 ? 0 : 12) + (s === 11 ? 12 : 0), d * 2.4, .17);
  for (const [i, g] of riff) if (i === s) pluck(t, deg(r + (m === 'boss' ? 12 : 0), g + root), .32, .25); if (bar % 4 > 1) for (const [i, g] of motif) if (i === s && i % 2 === 0) pluck(t, deg(r + 12, g), .2, -.35);
  if (bar % 8 > 3 && s % 8 === 0) ney(t, deg(r + 12, motif[(bar + s) % motif.length][1]), d * 7, m === 'boss' ? .06 : .045);
}
export const setMusic = (mode, biome = A.biome) => { A.mode = mode; A.biome = biome; };

// --- effets
const tone = (f, f2, d, v, type = 'sine', del = 0) => { const t = ac.currentTime + del, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + d); env(g, t, .004, v, d); o.connect(g); g.connect(sfxBus); o.start(t); o.stop(t + d + .1); };
const hiss = (f, f2, d, v, q = 1, type = 'bandpass', del = 0) => nz(ac.currentTime + del, d, f, q, v, sfxBus, type, f2);
const FX = {
  swing: () => hiss(rand(900, 1300), 3200, .13, .22, 1.2), heavy: () => { hiss(300, 1400, .25, .35, .9); tone(120, 60, .2, .2); }, hit: () => { hiss(1800, 300, .09, .4, .7); tone(rand(170, 220), 70, .11, .34, 'triangle'); }, crit: () => { hiss(3000, 500, .14, .45, .6); tone(880, 300, .16, .2, 'square'); tone(150, 50, .2, .4); },
  kill: () => { hiss(700, 120, .4, .4, .6); tone(240, 40, .35, .35, 'sawtooth'); }, hurt: () => { tone(320, 90, .25, .4, 'sawtooth'); hiss(500, 150, .2, .4); }, dash: () => hiss(500, 2600, .2, .3, .8), bow: () => { tone(420, 180, .1, .25, 'triangle'); hiss(2600, 5000, .1, .2); }, charge: () => tone(300, 900, .35, .06, 'triangle'),
  cast: () => { tone(500, 1200, .25, .16); hiss(1500, 400, .4, .2, 2); }, splash: () => { hiss(900, 200, .45, .4, .8); tone(300, 90, .3, .2); }, zap: () => { hiss(5000, 900, .12, .3, .5, 'highpass'); tone(1400, 120, .12, .12, 'square'); }, fire: () => hiss(400, 1100, .35, .26, .7), boom: () => { tone(110, 30, .6, .6); hiss(500, 60, .6, .55, .5, 'lowpass'); }, slam: () => { tone(90, 32, .4, .6); hiss(300, 80, .3, .4, .6, 'lowpass'); }, glyph: () => { tone(660, 990, .3, .12, 'triangle'); tone(990, 1480, .3, .08, 'triangle', .06); },
  heal: () => [523, 659, 784].forEach((f, i) => tone(f, f * 1.01, .35, .12, 'sine', i * .07)), coin: () => { tone(1500, 1500, .06, .1, 'square'); tone(2000, 2000, .14, .08, 'square', .05); }, ankh: () => [587, 740, 880, 1175].forEach((f, i) => tone(f, f, .5, .1, 'triangle', i * .06)), pick: () => [294, 370, 440, 587, 740].forEach((f, i) => tone(f, f, .7, .12, 'triangle', i * .05)), door: () => { tone(60, 45, 1.2, .4, 'sawtooth'); hiss(200, 90, 1.2, .3, .6, 'lowpass'); }, ui: () => tone(620, 700, .05, .08, 'triangle'), ok: () => { tone(440, 440, .08, .12, 'triangle'); tone(660, 660, .16, .12, 'triangle', .06); }, no: () => tone(180, 130, .2, .18, 'square'), vase: () => { hiss(3500, 900, .16, .35, .7); tone(700, 300, .06, .1, 'square'); }, roar: () => { tone(130, 55, 1.1, .5, 'sawtooth'); tone(97, 40, 1.2, .4, 'square'); hiss(500, 140, 1.1, .4, .7); }, ult: () => { tone(80, 640, .5, .3, 'sawtooth'); hiss(200, 4000, .5, .35, .8); tone(110, 30, .9, .5, 'sine', .45); }, blip: () => tone(rand(260, 330), 240, .035, .035, 'triangle'), warn: () => tone(520, 420, .14, .1, 'square'), gong: () => { for (const [f, v] of [[98, .4], [147, .2], [233, .12], [311, .07]]) tone(f, f * .985, 2.6, v); hiss(900, 200, 1.4, .1); }, block: () => { tone(900, 700, .1, .2, 'square'); hiss(4000, 2000, .08, .2); },
};
const last = {};
export function sfx(n) { if (!A.ready || ac.state !== 'running' || A.mute) return; const t = ac.currentTime; if (last[n] && t - last[n] < .035) return; last[n] = t; FX[n]?.(); }
