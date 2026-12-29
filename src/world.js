// Salles : forme, murs peints, portes-pylônes, décor, pièges, collisions, champ de guidage.
import * as THREE from 'three';
import { G, Build, S, toon, GLOW, INK, dispose } from './gfx.js';
import { rand, rng, clamp, TAU, el } from './core.js';
import { ICON, path2D } from './icons.js';
import { spark, burst } from './fx.js';

export const N = 46, H = N / 2; // grille 1 m
export const BIOMES = [
  { name: 'Les Sables de Rosétaou', floor: 0xc79a62, floor2: 0xa97a48, wall: 0xa8693c, trim: 0x1c8f9a, cliff: 0x6a3e2a, bg: 0x0d0718, hemi: [0x7a86e0, 0x5a2c18, 1.25], sun: [0xffd49a, 2.5], light: 0xff9a3c, p0: 0x120a24, p1: 0x3a2038, p2: 0x7a4a3a, plane: 0, tint: [1.03, 1, .96], motes: 0xffd890, shadow: [.05, .03, .16], rock: 0x7a4a30 },
  { name: 'Le Lac de Feu', floor: 0x6f6a96, floor2: 0x544a7a, wall: 0x5c3558, trim: 0xd94a1e, cliff: 0x3a1c34, bg: 0x140614, hemi: [0x9a88d0, 0x8a3010, 1.25], sun: [0xffd0a8, 2.2], light: 0xff7a2c, p0: 0x2a0508, p1: 0x9a2406, p2: 0xf08018, plane: 1, tint: [1.02, .99, .98], motes: 0xff7a30, shadow: [.07, .01, .12], rock: 0x463050 },
  { name: 'L’Abîme de Noun', floor: 0x2f6a72, floor2: 0x24505f, wall: 0x2a3a6a, trim: 0xd85aa0, cliff: 0x16244a, bg: 0x04041a, hemi: [0x5a90ff, 0x3a1060, 1.35], sun: [0xc0dcff, 1.9], light: 0x4adfff, p0: 0x040424, p1: 0x28106a, p2: 0xd850b0, plane: 2, tint: [.96, 1, 1.07], motes: 0x80e8ff, shadow: [.02, .02, .18], rock: 0x24306a },
  { name: 'La Salle des Deux Vérités', floor: 0x3a4f96, floor2: 0x2c3c7a, wall: 0x27367a, trim: 0xf2b233, cliff: 0x18204e, bg: 0x060618, hemi: [0x90a8ff, 0x50301a, 1.35], sun: [0xffdca8, 2.2], light: 0xff9440, p0: 0x04102a, p1: 0x0e3a5a, p2: 0x6ad0e0, plane: 2, tint: [1.01, 1, 1.02], motes: 0xffe0a0, shadow: [.03, .03, .16], rock: 0x2c3c7a },
];

// ---------------------------------------------------------------- textures peintes
const texCache = {};
const canvasTex = (w, h, f, rep = true) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
function floorTex(b) {
  return texCache['f' + b] ||= canvasTex(1024, 1024, (x, w) => {
    const r = rng(7 + b); x.fillStyle = '#fff'; x.fillRect(0, 0, w, w); const u = w / 8;
    const slab = (i, j, a, c) => { const l = 205 + r() * 50; x.fillStyle = `rgb(${l},${l - 4},${l - 8})`; x.fillRect(i * u, j * u, a * u, c * u); x.strokeStyle = 'rgba(20,8,24,.62)'; x.lineWidth = 7; x.strokeRect(i * u, j * u, a * u, c * u); x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 3; x.beginPath(); x.moveTo(i * u + 7, (j + c) * u - 8); x.lineTo(i * u + 7, j * u + 7); x.lineTo((i + a) * u - 8, j * u + 7); x.stroke(); };
    const used = {}; for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { if (used[i + ',' + j]) continue; let a = r() < .4 && i < 7 && !used[i + 1 + ',' + j] ? 2 : 1, c = r() < .4 && j < 7 ? 2 : 1; for (let p = 0; p < a; p++) for (let q = 0; q < c; q++) used[i + p + ',' + (j + q)] = 1; slab(i, j, a, c); }
    x.lineCap = 'round'; for (let k = 0; k < 22; k++) { let px = r() * w, py = r() * w, a = r() * 6.3; x.strokeStyle = 'rgba(20,8,24,.5)'; x.lineWidth = 2 + r() * 3; x.beginPath(); x.moveTo(px, py); for (let i = 0; i < 6; i++) { a += (r() - .5) * 1.6; px += Math.cos(a) * 26; py += Math.sin(a) * 26; x.lineTo(px, py); } x.stroke(); }
    const ic = Object.keys(ICON).filter(n => ['eye', 'ankh', 'scarab', 'sun', 'feather', 'lotus', 'wing'].includes(n)); for (let k = 0; k < 5; k++) { x.save(); x.translate((Math.floor(r() * 7) + .5) * u, (Math.floor(r() * 7) + .5) * u); x.scale(4, 4); x.fillStyle = 'rgba(40,14,40,.32)'; x.fill(path2D(ic[k % ic.length])); x.restore(); }
    for (let k = 0; k < 500; k++) { x.fillStyle = `rgba(30,10,30,${r() * .1})`; x.beginPath(); x.arc(r() * w, r() * w, 2 + r() * 14, 0, 7); x.fill(); }
  });
}
const hex = c => '#' + new THREE.Color(c).getHexString();
function wallTex(b) {
  const B = BIOMES[b];
  return texCache['w' + b] ||= canvasTex(1024, 1024, (x, w) => {
    const r = rng(31 + b), base = hex(B.wall), ink = 'rgba(18,6,24,.85)'; x.fillStyle = base; x.fillRect(0, 0, w, w); for (let k = 0; k < 260; k++) { x.fillStyle = `rgba(${r() < .5 ? '255,220,170' : '10,0,20'},${r() * .07})`; x.fillRect(r() * w, r() * w, 20 + r() * 120, 6 + r() * 40); }
    const gold = '#eeb040', trim = hex(B.trim), band = (y, h) => { x.fillStyle = ink; x.fillRect(0, y - 6, w, h + 12); const c = [gold, trim, '#f4e6c8', trim]; for (let i = 0; i < 64; i++) { x.fillStyle = c[i % 4]; x.fillRect(i * 16, y, 12, h); } };
    band(40, 34); band(930, 30); x.fillStyle = trim; x.fillRect(0, 975, w, 49); x.fillStyle = ink; x.fillRect(0, 966, w, 8);
    const ks = ['ankh', 'eye', 'feather', 'scarab', 'water', 'lotus', 'sun', 'wing', 'knot', 'staff', 'jaw', 'vase', 'boat'];
    const g = (n, px, py, s, col) => { x.save(); x.translate(px, py); x.scale(s / 24, s / 24); const p = path2D(n); x.lineWidth = 1.6; x.strokeStyle = ink; x.stroke(p); x.fillStyle = col; x.fill(p); x.restore(); };
    for (let c = 0; c < 4; c++) { const X = c * 256; if (c % 2 === 0) { for (const sx of [14, 128]) { x.strokeStyle = 'rgba(18,6,24,.55)'; x.lineWidth = 5; x.strokeRect(X + sx, 110, 104, 780); for (let k = 0; k < 8; k++) g(ks[Math.floor(r() * ks.length)], X + sx + 14, 122 + k * 96, 76, r() < .5 ? gold : r() < .5 ? trim : '#f4e6c8'); } } else figure(x, X + 128, 890, gold, trim, ink, r); }
    for (let k = 0; k < 9; k++) { let px = r() * w, py = r() * 200, a = 1.4; x.strokeStyle = 'rgba(12,2,18,.6)'; x.lineWidth = 4; x.beginPath(); x.moveTo(px, py); for (let i = 0; i < 9; i++) { a += (r() - .5) * 1.4; px += Math.cos(a) * 40; py += Math.sin(a) * 40; x.lineTo(px, py); } x.stroke(); }
  });
}
function figure(x, X, Y, gold, trim, ink, r) { // dieu de profil, style fresque
  x.save(); x.translate(X, Y); if (r() < .5) x.scale(-1, 1); x.lineWidth = 7; x.strokeStyle = ink; x.lineJoin = 'round';
  const P = (pts, c) => { x.beginPath(); pts.forEach((p, i) => (i ? x.lineTo(...p) : x.moveTo(...p))); x.closePath(); x.fillStyle = c; x.fill(); x.stroke(); }, sk = '#6a2f24';
  P([[-50, 0], [-30, -180], [0, -180], [-14, -14], [18, 0]], sk); P([[14, 0], [6, -180], [36, -180], [40, -14], [76, 0]], sk); P([[-50, -170], [-30, -350], [34, -350], [66, -170]], '#f4e6c8'); P([[-34, -340], [-76, -540], [80, -540], [38, -340]], sk); P([[-80, -500], [-60, -550], [64, -550], [84, -500], [0, -468]], gold);
  P([[70, -530], [120, -420], [170, -470], [184, -452], [120, -380], [56, -480]], sk); P([[-70, -530], [-104, -400], [-60, -290], [-40, -300], [-76, -400], [-44, -500]], sk);
  P([[-46, -548], [-56, -650], [-10, -690], [30, -680], [96, -636], [30, -616], [30, -548]], trim); P([[-30, -680], [-34, -770], [-6, -690]], trim); x.fillStyle = gold; x.beginPath(); x.arc(6, -724, 34, 0, 7); x.fill(); x.stroke(); x.fillStyle = '#fff'; x.beginPath(); x.arc(14, -650, 7, 0, 7); x.fill(); x.fillStyle = gold; x.fillRect(166, -760, 12, 740); x.restore();
}
export function iconSprite(name, color, size = 1.5) {
  const k = 'i' + name + color, t = texCache[k] ||= canvasTex(256, 256, x => { const c = '#' + new THREE.Color(color).getHexString(); const g = x.createRadialGradient(128, 128, 30, 128, 128, 126); g.addColorStop(0, c + 'cc'); g.addColorStop(.62, c + '55'); g.addColorStop(1, c + '00'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); x.fillStyle = '#120818'; x.beginPath(); x.arc(128, 128, 80, 0, 7); x.fill(); x.lineWidth = 9; x.strokeStyle = c; x.stroke(); x.translate(76, 76); x.scale(4.33, 4.33); x.fillStyle = '#fff8e6'; x.fill(path2D(name)); }, false);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false })); s.material.color.setScalar(1.25); s.scale.setScalar(size); s.renderOrder = 9; return s;
}

// ---------------------------------------------------------------- formes
const rect = (m, x0, z0, x1, z1) => { for (let i = x0; i < x1; i++) for (let j = z0; j < z1; j++) if (i > 1 && j > 1 && i < N - 2 && j < N - 2) m[i + j * N] = 1; };
const cut = (m, x0, z0, x1, z1) => { for (let i = x0; i < x1; i++) for (let j = z0; j < z1; j++) m[i + j * N] = 0; };
const disk = (m, cx, cz, r) => { for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) if (Math.hypot(i + .5 - cx, j + .5 - cz) < r) m[i + j * N] = 1; };
const SHAPES = {
  large: m => rect(m, 12, 11, 34, 33), long: m => { rect(m, 8, 14, 38, 30); rect(m, 17, 11, 29, 33); }, haute: m => { rect(m, 14, 8, 30, 38); rect(m, 11, 17, 33, 29); },
  croix: m => { rect(m, 17, 9, 30, 37); rect(m, 9, 17, 37, 30); }, angle: m => { rect(m, 9, 10, 25, 36); rect(m, 9, 10, 37, 25); rect(m, 22, 22, 31, 31); },
  puits: m => { rect(m, 10, 10, 36, 36); cut(m, 20, 20, 26, 26); }, double: m => { rect(m, 8, 10, 23, 26); rect(m, 21, 18, 37, 35); rect(m, 17, 16, 28, 28); }, octo: m => { rect(m, 10, 15, 36, 31); rect(m, 15, 10, 31, 36); rect(m, 12, 12, 34, 34); },
  boss: m => { rect(m, 9, 9, 37, 37); cut(m, 9, 34, 12, 37); cut(m, 34, 34, 37, 37); cut(m, 34, 9, 37, 12); }, serpent: m => disk(m, 23, 23, 12.5), barque: m => { rect(m, 14, 18, 32, 28); rect(m, 11, 20, 35, 26); },
  hub: m => { rect(m, 9, 11, 37, 33); rect(m, 14, 33, 32, 37); }, seuil: m => rect(m, 14, 14, 32, 32),
};
export const ROOM_SHAPES = ['large', 'long', 'haute', 'croix', 'angle', 'puits', 'double', 'octo'];

const PLANE_FS = `varying vec3 w;uniform float t;uniform vec3 a,b,d;uniform int k;
float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.2)))*43758.5);}float n(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return n(p)*.55+n(p*2.1+3.)*.28+n(p*4.3+9.)*.17;}
void main(){vec2 p=w.xz;vec3 c;if(k==0){float f=fb(p*.09+vec2(t*.04,t*.02)+fb(p*.05));c=mix(a,b,smoothstep(.3,.7,f));c=mix(c,d,smoothstep(.62,.85,f)*.5);}
else if(k==1){vec2 q=p*.16+vec2(t*.05,-t*.03);float f=fb(q+fb(q*1.7+t*.05)*1.4);float cr=abs(f-.5);c=mix(d*1.5,b*1.1,smoothstep(0.,.045,cr));c=mix(c,a,smoothstep(.04,.13,cr));}
else{vec2 q=p*.07;float f=fb(q+vec2(fb(q*1.6+t*.03),fb(q*1.3-t*.025))*1.7);c=mix(a,b,smoothstep(.35,.62,f));c=mix(c,d,smoothstep(.6,.8,f)*.45);vec2 s=p*1.1;vec2 i=floor(s);float r=h(i);float st=step(.965,r)*smoothstep(.35,.0,length(fract(s)-.5));c+=st*(.6+.6*sin(t*2.+r*90.))*vec3(1.2,1.4,1.8);}
gl_FragColor=vec4(c,1.);}`;

export class Room {
  constructor(o) { // {biome, shape, seed, doors:[{icon,color,...}], props, hazards}
    this.o = o; this.b = o.wood ? { ...BIOMES[o.biome], floor: 0xb87a48, floor2: 0x8f5a34, rock: 0x7a4a2a, cliff: 0x5a3420 } : BIOMES[o.biome]; this.g = new THREE.Group(); G.scene.add(this.g); this.r = rng(o.seed ?? (Math.random() * 1e9)); this.solids = []; this.vases = []; this.torches = []; this.traps = []; this.doors = []; this.anim = []; this.t = 0;
    const m = this.m = new Uint8Array(N * N); SHAPES[o.shape](m); this.block = new Uint8Array(N * N); this.flow = new Int16Array(N * N);
    this.cells = []; for (let i = 0; i < N * N; i++) if (m[i]) this.cells.push(i);
    this.tm = toon({ rim: .12, rimColor: this.b.light }); this.tm.userData.own = true; this.base = new Build(); this.deco = new Build();
    this.floor(); this.walls(); this.spawn = this.frontCell(); if (o.props !== 0) this.props(o.props ?? 7); if (o.vases) this.addVases(o.vases); if (o.hazards) this.hazards(o.hazards); this.outer();
    this.g.add(this.deco.build(this.tm)); this.plane(); this.blocks(); this.applyLight();
  }
  is(i, j) { return i >= 0 && j >= 0 && i < N && j < N && this.m[i + j * N] === 1; }
  inside(x, z, pad = 0) { if (!pad) return this.is(Math.floor(x + H), Math.floor(z + H)); return this.inside(x + pad, z) && this.inside(x - pad, z) && this.inside(x, z + pad) && this.inside(x, z - pad); }
  free(x, z, r) { return this.inside(x, z, r) && !this.solids.some(s => Math.hypot(s.x - x, s.z - z) < s.r + r); }
  randomPoint(pad = 1.2, from, minD = 0, maxD = 99) { for (let k = 0; k < 120; k++) { const c = this.cells[Math.random() * this.cells.length | 0], x = c % N - H + rand(), z = Math.floor(c / N) - H + rand(); if (!this.free(x, z, pad)) continue; if (from) { const d = Math.hypot(from.x - x, from.z - z); if (d < minD || d > maxD) continue; } return { x, z }; } return { ...(this.free(0, 0, .6) ? { x: 0, z: 0 } : this.spawn) }; }
  frontCell() { let best = null, bs = -1e9; for (const c of this.cells) { const x = c % N - H + .5, z = Math.floor(c / N) - H + .5; if (!this.inside(x, z, 1.6)) continue; const s = x + z - Math.abs(x - z) * .55; if (s > bs) { bs = s; best = { x, z }; } } return best; }

  floor() {
    const P = [], U = [], C = [], Nn = [], c1 = new THREE.Color(this.b.floor), c2 = new THREE.Color(this.b.floor2), ck = new THREE.Color(this.b.cliff), blk = new THREE.Color(this.b.bg), q = (a, b, c, d, n, cols, uv) => { for (const k of [0, 1, 2, 0, 2, 3]) { P.push(...[a, b, c, d][k]); Nn.push(...n); C.push(cols[k].r, cols[k].g, cols[k].b); U.push(...uv[k]); } };
    const nz = (x, z) => .5 + .5 * Math.sin(x * .55 + Math.sin(z * .4) * 1.7) * Math.cos(z * .47 + 1), col = (x, z) => c1.clone().lerp(c2, nz(x, z));
    for (const c of this.cells) {
      const i = c % N, j = Math.floor(c / N), x = i - H, z = j - H, uv = [[x, z + 1], [x + 1, z + 1], [x + 1, z], [x, z]].map(p => [p[0] / 8, p[1] / 8]);
      q([x, 0, z + 1], [x + 1, 0, z + 1], [x + 1, 0, z], [x, 0, z], [0, 1, 0], [col(x, z + 1), col(x + 1, z + 1), col(x + 1, z), col(x, z)], uv);
      const D = -5.5, cu = [ck, ck, blk, blk]; if (!this.is(i + 1, j)) q([x + 1, 0, z + 1], [x + 1, 0, z], [x + 1, D, z], [x + 1, D, z + 1], [1, 0, 0], cu, [[z / 6, 0], [(z + 1) / 6, 0], [(z + 1) / 6, .9], [z / 6, .9]].reverse());
      if (!this.is(i, j + 1)) q([x, 0, z + 1], [x + 1, 0, z + 1], [x + 1, D, z + 1], [x, D, z + 1], [0, 0, 1], [blk, blk, ck, ck].reverse(), [[x / 6, .9], [(x + 1) / 6, .9], [(x + 1) / 6, 0], [x / 6, 0]]);
      // margelle
      const t = this.b.trim, gd = 0xe0a83c; if (!this.is(i + 1, j)) { this.base.add(S.box(.34, .3, 1), this.b.rock, x + 1, .02, z + .5); if ((i + j) % 2) this.base.add(S.box(.2, .12, .5), j % 4 < 2 ? gd : t, x + 1, .17, z + .5); } if (!this.is(i, j + 1)) { this.base.add(S.box(1, .3, .34), this.b.rock, x + .5, .02, z + 1); if ((i + j) % 2) this.base.add(S.box(.5, .12, .2), i % 4 < 2 ? gd : t, x + .5, .17, z + 1); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    const mt = toon({ map: floorTex(this.o.biome), rim: 0, side: THREE.DoubleSide }); mt.userData.own = true; const f = new THREE.Mesh(g, mt); f.receiveShadow = true; this.g.add(f);
  }
  hides(i, j) { for (let k = 1; k < 8; k++) if (this.is(i - k, j - k) || this.is(i - k - 1, j - k) || this.is(i - k, j - k - 1)) return true; return false; }
  walls() {
    const runs = [], h = this.o.wallH ?? 4.6; this.slots = [];
    for (let i = 0; i < N; i++) { let s = -1; for (let j = 0; j <= N; j++) { const e = j < N && this.is(i, j) && !this.is(i - 1, j), tall = e && !this.hides(i, j); if (e && !tall) this.base.add(S.box(.3, .34, 1), this.b.rock, i - H, .08, j - H + .5); if (tall && s < 0) s = j; if (!tall && s >= 0) { runs.push({ ax: 'x', at: i - H, a: s - H, b: j - H }); s = -1; } } }
    for (let j = 0; j < N; j++) { let s = -1; for (let i = 0; i <= N; i++) { const e = i < N && this.is(i, j) && !this.is(i, j - 1), tall = e && !this.hides(i, j); if (e && !tall) this.base.add(S.box(1, .34, .3), this.b.rock, i - H + .5, .08, j - H); if (tall && s < 0) s = i; if (!tall && s >= 0) { runs.push({ ax: 'z', at: j - H, a: s - H, b: i - H }); s = -1; } } }
    const P = [], U = [], Nn = [], C = [], b = this.base, B = this.b, gd = 0xe0a83c; if (this.o.noWall) { this.g.add(b.build(this.tm)); return; }
    for (const w of runs) {
      const L = w.b - w.a, X = w.ax === 'x', pt = (u, y) => (X ? [w.at + .01, y, u] : [u, y, w.at + .01]), u0 = this.r() < .5 ? 0 : .5, quad = X ? [pt(w.b, 0), pt(w.a, 0), pt(w.a, h), pt(w.b, h)] : [pt(w.a, 0), pt(w.b, 0), pt(w.b, h), pt(w.a, h)], uu = L / (h * 1.02), uv = [[u0, 0], [u0 + uu, 0], [u0 + uu, 1], [u0, 1]];
      for (const k of [0, 1, 2, 0, 2, 3]) { P.push(...quad[k]); U.push(...uv[k]); Nn.push(...(X ? [1, 0, 0] : [0, 0, 1])); C.push(1, 1, 1); }
      const put = (geo, c, u, y, d = 0, r = 0) => (X ? b.add(geo, c, w.at + d, y, u, 0, Math.PI / 2, r) : b.add(geo, c, u, y, w.at + d, 0, 0, r)); const mid = (w.a + w.b) / 2;
      put(S.box(L + .5, .5, .9), B.rock, mid, h + .2, -.32); put(S.box(L + .6, .16, 1.05), gd, mid, h + .5, -.3); put(S.box(L, h, .4), B.rock, mid, h / 2, -.24); put(S.box(L, .28, .22), B.rock, mid, .14, .1);
      const n = Math.max(1, Math.floor(L / 5)); for (let k = 0; k <= n; k++) { const u = w.a + L * k / n; put(S.box(.7, h + .3, .5), B.rock, u, h / 2, .04); put(S.box(.8, .3, .62), gd, u, h - .3, .06); put(S.box(.5, h * .72, .08), B.trim, u, h * .44, .31); if (k < n && L > 6 && n > 1 && k % 2 === 0) { const uu = u + .75; put(S.cone(.22, .5, 8), gd, uu, 2.3, .4, Math.PI); this.torches.push(X ? { x: w.at + .45, y: 2.7, z: uu } : { x: uu, y: 2.7, z: w.at + .45 }); } }
      for (let u = w.a + 3; u <= w.b - 3; u += 1) this.slots.push(X ? { x: w.at, z: u, ax: 'x', L } : { x: u, z: w.at, ax: 'z', L });
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    const mt = toon({ map: wallTex(this.o.biome), rim: 0 }); mt.userData.own = true; const f = new THREE.Mesh(g, mt); f.receiveShadow = true; this.g.add(f); this.g.add(b.build(this.tm));
  }
  pickSlots(n) { // portes bien réparties sur les murs du fond
    const mid = s => -Math.abs(s.ax === 'x' ? s.z : s.x) - (this.o.doorAx && this.o.doorAx !== s.ax ? 99 : 0), out = []; let c = this.slots.slice().sort((a, b) => mid(b) - mid(a) + (this.r() - .5) * 3);
    for (const s of c) { if (out.length >= n) break; if (out.every(o => Math.hypot(o.x - s.x, o.z - s.z) > 5.4)) out.push(s); } if (out.length < n) for (const s of this.slots) { if (out.length >= n) break; if (out.every(o => Math.hypot(o.x - s.x, o.z - s.z) > 4)) out.push(s); } return out;
  }
  setDoors(list) {
    const slots = this.pickSlots(list.length); this.doors = list.slice(0, slots.length).map((d, k) => {
      const s = slots[k], g = new THREE.Group(), b = new Build(), B = this.b, gd = 0xf0b43c; g.position.set(s.x, 0, s.z); g.rotation.y = s.ax === 'x' ? Math.PI / 2 : 0;
      for (const q of [-1, 1]) { b.add(S.box(.85, 3.7, 1.1), B.rock, q * 1.5, 1.85, .2, 0, 0, q * .05); b.add(S.box(.5, 3.1, .1), B.trim, q * 1.48, 1.7, .78, 0, 0, q * .05); for (let i = 0; i < 4; i++) b.add(S.box(.36, .12, .12), gd, q * 1.48, .7 + i * .7, .82); b.add(S.cone(.13, .9, 4), gd, q * 1.75, 4.3, .2); }
      b.add(S.box(4.1, .55, 1.3), B.rock, 0, 3.75, .2); b.add(S.box(4.4, .2, 1.45), gd, 0, 4.1, .2); b.add(S.box(2.9, .35, .2), B.trim, 0, 3.7, .84); for (const q of [-1, 1]) b.add(S.ext([[0, 0], [.4, .16], [1.1, .2], [1.2, .02], [.8, -.12], [0, -.16]], .1), gd, q * .14, 3.72, .96, 0, q < 0 ? Math.PI : 0, 0); b.glow(S.sph(.17, 10, 8), 0xff5a20, 2.2, 0, 3.72, 1);
      g.add(b.build(this.tm)); const pm = new THREE.ShaderMaterial({ transparent: true, uniforms: { t: { value: 0 }, o: { value: 0 }, c: { value: new THREE.Color(d.color) } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 v;uniform float t,o;uniform vec3 c;void main(){vec2 p=v-.5;float r=length(p*vec2(1.,1.35));float s=sin(atan(p.y,p.x)*4.+r*22.-t*3.);vec3 k=mix(vec3(.02,.0,.05),c*(1.1+s*.45),smoothstep(.75,.0,r)*o);gl_FragColor=vec4(k,1.);}' }); pm.userData.own = true; const p = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 3.5), pm); p.position.set(0, 1.75, .24); g.add(p);
      const ic = iconSprite(d.icon, d.color, 1.6); ic.position.set(0, 2.25, 1.5); ic.visible = false; g.add(ic); this.g.add(g); const nx = s.ax === 'x' ? 1 : 0, nzv = s.ax === 'x' ? 0 : 1; this.torches = this.torches.filter(t => Math.hypot(t.x - s.x, t.z - s.z) > 2.4);
      this.solids = this.solids.filter(o => { if (Math.hypot(o.x - s.x - nx * 2, o.z - s.z - nzv * 2) > 2.6 || !o.obj) return true; o.obj.removeFromParent(); return false; }); return { ...d, x: s.x + nx * 1.2, z: s.z + nzv * 1.2, g, pm, ic, open: 0 };
    }); this.blocks(); return this.doors;
  }
  openDoors() { this.unlocked = true; for (const d of this.doors) { d.ic.visible = true; } }

  solid(x, z, r, fn, light) { const b = new Build(); fn(b); const o = b.build(this.tm); o.position.set(x, 0, z); this.g.add(o); const s = { x, z, r, obj: o }; this.solids.push(s); return s; }
  props(n) {
    const B = this.b, gd = 0xe0a83c, r = this.r, bio = this.o.biome; const kinds = {
      col: (x, z) => { const h = 1.2 + r() * 1.9; this.solid(x, z, .75, b => { b.add(S.cyl(.85, .95, .3, 10), B.rock, 0, .15, 0); b.add(S.cyl(.55, .65, h, 12), B.wall, 0, .3 + h / 2, 0); b.add(S.cyl(.6, .6, .14, 12), B.trim, 0, .55, 0); b.add(S.cyl(.59, .59, .1, 12), gd, 0, .75, 0); if (h > 2.4) { b.add(S.cyl(.95, .55, .55, 10), B.trim, 0, h + .5, 0); b.add(S.box(1.4, .25, 1.4), B.rock, 0, h + .9, 0); } else { b.add(S.ico(.42), B.wall, .15, h + .25, .1, 1, 2, 0); b.add(S.ico(.3), B.rock, .9, .2, .5, 1, 0, 1); } }); },
      obel: (x, z) => this.solid(x, z, .7, b => { b.add(S.box(1.3, .35, 1.3), B.rock, 0, .17, 0, 0, .4); b.add(S.cyl(.34, .55, 2.5, 4), B.wall, 0, 1.55, 0, 0, .4); b.add(S.cone(.36, .5, 4), gd, 0, 3.05, 0, 0, .4); for (let i = 0; i < 3; i++) b.glow(S.box(.2, .2, .74 - i * .1), B.light, 1.1, 0, .9 + i * .6, 0, 0, .4 + Math.PI / 4); }),
      cat: (x, z) => this.solid(x, z, .8, b => { const c = bio === 1 ? 0x2a1428 : 0x2a2440; b.add(S.box(1.2, .6, 1.3), B.rock, 0, .3, 0); b.add(S.box(1.25, .1, 1.35), gd, 0, .55, 0); b.add(S.cap(.34, .55), c, 0, 1.15, -.08, .16); b.add(S.sph(.3, 10, 8), c, 0, 1.9, .14); for (const s of [-1, 1]) { b.add(S.cone(.11, .34, 4), c, s * .17, 2.24, .1); b.add(S.cap(.1, .6), c, s * .16, .95, .34); b.glow(S.sph(.05, 6, 4), 0x60ffb0, 2, s * .12, 1.95, .4); } b.add(S.tor(.27, .06, 6, 14), gd, 0, 1.6, .06, Math.PI / 2); }),
      sarc: (x, z) => { const a = r() * 3; this.solid(x, z, 1.05, b => { b.add(S.box(1.2, .55, 2.2), B.rock, 0, .28, 0, 0, a); b.add(S.cap(.42, 1.1), gd, 0, .7, 0, Math.PI / 2, 0, a, 1, 1, .6); b.add(S.box(1.24, .1, 2.24), B.trim, 0, .5, 0, 0, a); }); },
      braz: (x, z) => { this.solid(x, z, .55, b => { b.add(S.cyl(.2, .42, 1, 8), B.rock, 0, .5, 0); b.add(S.cyl(.62, .3, .35, 10), gd, 0, 1.1, 0); b.glow(S.cyl(.5, .5, .06, 10), B.light, 2.2, 0, 1.26, 0); }); this.torches.push({ x, y: 1.4, z, big: 1 }); },
      crys: (x, z) => this.solid(x, z, .8, b => { for (let i = 0; i < 5; i++) { const a = i * 1.3, h = 1 + r() * 1.4; b.add(S.cone(.32, h, 5), [0x4a5ac0, 0xa04ab0, 0x3a9ab0][i % 3], Math.cos(a) * .4, h / 2 - .1, Math.sin(a) * .4, Math.sin(a) * .35, 0, -Math.cos(a) * .35); } b.glow(S.ico(.2), 0x80f0ff, 1.8, 0, .7, .45); }),
      head: (x, z) => this.solid(x, z, 1.15, b => { const a = .8 + r() * .5; b.add(S.sph(.95, 12, 10), B.rock, 0, .75, 0, -.4, a, .2); b.add(S.box(1.9, 1.3, .8), B.wall, -.2, .6, -.4, -.3, a, .2); b.add(S.box(1.9, .16, .84), gd, -.2, .8, -.4, -.3, a, .2); }),
    };
    const sets = [['col', 'cat', 'sarc', 'braz', 'obel', 'head'], ['col', 'braz', 'obel', 'cat', 'braz'], ['crys', 'col', 'crys', 'obel', 'braz', 'head'], ['col']][bio]; let put = 0;
    for (let t = 0; t < 200 && put < n; t++) { const c = this.cells[Math.floor(r() * this.cells.length)], x = c % N - H + .5, z = Math.floor(c / N) - H + .5; if (!this.inside(x, z, 2.6) || Math.hypot(x - this.spawn.x, z - this.spawn.z) < 4 || this.solids.some(s => Math.hypot(s.x - x, s.z - z) < 4.6)) continue; kinds[sets[put % sets.length]](x, z); put++; }
  }
  addVases(n) { const mat = this.tm, r = this.r; for (let k = 0; k < n; k++) { let p; for (let t = 0; t < 40; t++) { const c = this.cells[Math.floor(r() * this.cells.length)], x = c % N - H + .5, z = Math.floor(c / N) - H + .5; if (this.free(x, z, .7) && !this.inside(x, z, 2) && Math.hypot(x - this.spawn.x, z - this.spawn.z) > 2.5) { p = { x, z }; break; } } if (!p) continue; const b = new Build(), c = [0xb8623a, 0x2a7a8a, 0xd8c090][k % 3], s = .8 + r() * .4; b.add(S.lathe([[.14, 0], [.36, .3], [.38, .55], [.18, .85], [.16, .95], [.24, 1.05]], 12), c, 0, 0, 0, 0, 0, 0, s); b.add(S.tor(.36, .04, 6, 14), 0xe0a83c, 0, .45 * s, 0, Math.PI / 2, 0, 0, s); const g = b.build(mat); g.position.set(p.x, 0, p.z); this.g.add(g); this.vases.push({ ...p, r: .4, g, c }); } }
  hazards(n) { for (let k = 0; k < n; k++) { const p = this.randomPoint(1.8, this.spawn, 4.5); if (this.traps.some(t => Math.hypot(t.x - p.x, t.z - p.z) < 4)) continue; const b = new Build(), bio = this.o.biome, r = bio === 0 ? 1.25 : bio === 1 ? 1.5 : 1.7; let sp; if (bio === 0) { b.add(S.box(2.4, .1, 2.4), 0x4a2a24, 0, .0, 0); b.add(S.box(2.1, .1, 2.1), 0x6a4a38, 0, .02, 0); const q = new Build(); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) q.add(S.cone(.13, 1, 5), 0xe8d8b8, i * .66, .5, j * .66); sp = q.build(this.tm); sp.position.y = -1.1; } else if (bio === 1) { for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; b.add(S.ico(.3), 0x2a1020, Math.cos(a) * .85, .08, Math.sin(a) * .85, i, i, 0); } b.glow(S.cyl(.75, .75, .06, 16), 0xff6a18, 2, 0, .04, 0); } else { for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; b.add(S.cone(.14, .7, 4), 0x3a1a5a, Math.cos(a) * .9, .3, Math.sin(a) * .9, -Math.sin(a) * .5, 0, Math.cos(a) * .5); } b.glow(S.cyl(.6, .6, .06, 16), 0xff40c0, 1.8, 0, .04, 0); } const g = b.build(this.tm); if (sp) g.add(sp); g.position.set(p.x, 0, p.z); this.g.add(g); this.traps.push({ ...p, r, bio, sp, st: 0, t: rand(2, 5) }); } }
  outer() { // colonnes et colosses qui montent de l'abîme
    const r = this.r, B = this.b, b = new Build(); for (let k = 0; k < 16; k++) { const a = -0.95 + r() * 3.4, d = 21 + r() * 9, x = Math.sin(a) * d, z = Math.cos(a) * d; if (this.inside(x, z) || this.hides2(x, z)) continue; const h = 2 + r() * 5; b.add(S.cyl(.9, 1.1, h + 6, 8), B.cliff, x, -6 + h / 2 - 2, z); b.add(S.box(2.4, .6, 2.4), B.rock, x, h - 5 + .3, z); }
    this.g.add(b.build(this.tm, { shadow: false }));
  }
  hides2(x, z) { for (let k = 0; k < 7; k++) if (this.inside(x - k, z - k, 0) || this.inside(x - k - 1, z - k + 1) || this.inside(x - k + 1, z - k - 1)) return true; return false; }
  plane() { const B = this.b, c = v => ({ value: new THREE.Color(v) }), m = this.pm = new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, a: c(B.p0), b: c(B.p1), d: c(B.p2), k: { value: B.plane } }, vertexShader: 'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}', fragmentShader: PLANE_FS }); m.userData.own = true; const g = new THREE.PlaneGeometry(150, 150); g.rotateX(-Math.PI / 2); const p = new THREE.Mesh(g, m); p.position.y = -7; this.g.add(p); }
  applyLight() { const B = this.b; G.hemi.color.set(B.hemi[0]); G.hemi.groundColor.set(B.hemi[1]); G.hemi.intensity = B.hemi[2]; G.sun.color.set(B.sun[0]); G.sun.intensity = B.sun[1]; G.scene.background.set(B.bg); G.scene.fog.color.set(B.bg); G.final.uniforms.uTint.value.setRGB(...B.tint); G.final.uniforms.uShadow.value.setRGB(...B.shadow); }
  blocks() { this.block.fill(0); for (const c of this.cells) { const x = c % N - H + .5, z = Math.floor(c / N) - H + .5; if (this.solids.some(s => Math.hypot(s.x - x, s.z - z) < s.r + .25)) this.block[c] = 1; } this.ft = 0; }
  // champ de distance vers le joueur, partagé par tous les ennemis
  updateFlow(tx, tz) { const f = this.flow; f.fill(9999); const s = Math.floor(tx + H) + Math.floor(tz + H) * N; if (!this.m[s]) return; f[s] = 0; const q = [s]; for (let k = 0; k < q.length; k++) { const c = q[k], d = f[c] + 1; for (const n of [c + 1, c - 1, c + N, c - N]) if (this.m[n] && !this.block[n] && f[n] > d) { f[n] = d; q.push(n); } } }
  flowDir(x, z) { const i = Math.floor(x + H), j = Math.floor(z + H); let b = 1e9, bx = 0, bz = 0; for (let a = -1; a < 2; a++) for (let c = -1; c < 2; c++) { if (!this.is(i + a, j + c)) continue; if (a && c && (!this.is(i + a, j) || !this.is(i, j + c) || this.block[i + a + j * N] || this.block[i + (j + c) * N])) continue; const v = this.flow[i + a + (j + c) * N] + (a && c ? .4 : 0); if (v < b) { b = v; bx = i + a - H + .5 - x; bz = j + c - H + .5 - z; } } const l = Math.hypot(bx, bz) || 1; return { x: bx / l, z: bz / l }; }
  los(a, b) { const d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(d / .5); for (let k = 1; k < n; k++) { const x = a.x + (b.x - a.x) * k / n, z = a.z + (b.z - a.z) * k / n; if (!this.inside(x, z)) return false; for (const s of this.solids) if (Math.hypot(s.x - x, s.z - z) < s.r + .2) return false; } return true; }
  collide(e, r) { let hit = false; for (const s of this.solids) { const dx = e.x - s.x, dz = e.z - s.z, d = Math.hypot(dx, dz), m = s.r + r; if (d < m) { const k = d || .01; e.x = s.x + dx / k * m; e.z = s.z + dz / k * m; hit = true; } }
    for (let pass = 0; pass < 2; pass++) { const i0 = Math.floor(e.x + H), j0 = Math.floor(e.z + H); if (!this.is(i0, j0)) { let bd = 1e9, bx = 0, bz = 0; for (const c of this.cells) { const x = c % N - H + .5, z = Math.floor(c / N) - H + .5, d = (x - e.x) ** 2 + (z - e.z) ** 2; if (d < bd) { bd = d; bx = x; bz = z; } } e.x = bx; e.z = bz; hit = true; continue; }
      const R = Math.ceil(r); for (let i = i0 - R; i <= i0 + R; i++) for (let j = j0 - R; j <= j0 + R; j++) { if (this.is(i, j)) continue; const cx = clamp(e.x, i - H, i - H + 1), cz = clamp(e.z, j - H, j - H + 1), dx = e.x - cx, dz = e.z - cz, d = Math.hypot(dx, dz); if (d < r && d > 1e-5) { e.x = cx + dx / d * r; e.z = cz + dz / d * r; hit = true; } } } return hit; }
  update(dt, hero) {
    this.t += dt; this.pm.uniforms.t.value = this.t; for (const d of this.doors) { if (this.unlocked) d.open = Math.min(1, d.open + dt * 1.6); d.pm.uniforms.t.value = this.t; d.pm.uniforms.o.value = d.open; d.ic.position.y = 2.25 + Math.sin(this.t * 2.2 + d.x) * .12; d.ic.scale.setScalar(1.7 * d.open * (d.hot ? 1.25 : 1)); }
    for (const f of this.anim) f(dt, this.t); this.mt = (this.mt || 0) + dt; const c = G.camPos, B = this.b;
    if (this.mt > .045) { this.mt = 0; for (const t of this.torches) { if (Math.abs(t.x - c.x) + Math.abs(t.z - c.z) > 26) continue; spark(t.x + rand(-.1, .1), t.y, t.z + rand(-.1, .1), Math.random() < .5 ? B.light : 0xffe090, { vy: rand(1, 2), vx: rand(-.2, .2), vz: rand(-.2, .2), life: rand(.3, .6), size: t.big ? .5 : .36, shape: 0 }); }
      spark(c.x + rand(-14, 14), rand(-1, 4), c.z + rand(-14, 14), B.motes, { vx: rand(-.4, .4), vy: B.plane === 1 ? rand(.6, 1.6) : rand(-.15, .3), vz: rand(-.4, .4), life: rand(2, 4), size: rand(.05, .11), shape: 0, a: .7 }); }
    // lumières ponctuelles : les plus proches de la caméra
    const near = this.torches.map(t => ({ t, d: Math.hypot(t.x - c.x, t.z - c.z) })).sort((a, b) => a.d - b.d); G.lights.forEach((l, i) => { const n = near[i]; if (!n) { l.intensity = 0; return; } l.position.set(n.t.x + .7, n.t.y + .9, n.t.z + .7); l.color.set(B.light); l.intensity = clamp((22 - n.d) / 6) * (9 + Math.sin(this.t * 11 + i * 9) * 1.2 + Math.sin(this.t * 23 + i)); });
  }
  destroy() { dispose(this.g); }
}
