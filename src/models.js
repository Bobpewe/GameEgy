// Personnages procéduraux : articulations, têtes de dieux, créatures, armes.
import * as THREE from 'three';
import { Build, S, toon, INK, GLOW } from './gfx.js';
import { damp, clamp, TAU } from './core.js';

const PI = Math.PI;
// Les géométries des monstres sont construites une seule fois par espèce, puis partagées.
const geoCache = new Map(); let KEY = null;
export const withKey = (k, f) => { KEY = k; try { return f(); } finally { KEY = null; } };
export class Rig {
  constructor(mat = toon()) { this.root = new THREE.Group(); this.body = new THREE.Group(); this.root.add(this.body); this.j = { body: this.body }; this.cur = {}; this.mat = mat; mat.userData.own = true; this.ink = INK; this.phase = Math.random() * TAU; this.key = KEY; }
  joint(name, parent, x, y, z, fn) {
    const g = new THREE.Group(); g.position.set(x, y, z); this.j[parent].add(g); this.j[name] = g; this.cur[name] = [0, 0, 0];
    if (!fn) return g; const k = this.key && this.key + '/' + name, hit = k && geoCache.get(k); if (hit) { for (const h of hit) { const m = new THREE.Mesh(h.g, h.t === 'body' ? this.mat : h.t === 'ink' ? this.ink : GLOW); if (h.t === 'body') m.castShadow = m.receiveShadow = true; else m.userData[h.t] = true; g.add(m); } return g; }
    const b = new Build(); fn(b); const o = b.build(this.mat, { outline: this.ink }); if (k) geoCache.set(k, o.children.map(m => { m.geometry.userData.keep = true; return { g: m.geometry, t: m.userData.ink ? 'ink' : m.userData.glow ? 'glow' : 'body' }; })); g.add(o); return g;
  }
  pose(p, k, dt) {
    for (const n in this.cur) { const c = this.cur[n], t = p[n] || ZERO, g = this.j[n]; for (let i = 0; i < 3; i++) c[i] = damp(c[i], t[i], k, dt); g.rotation.set(c[0], c[1], c[2]); }
    this.body.position.y = damp(this.body.position.y, p.y || 0, k, dt); this.body.position.z = damp(this.body.position.z, p.z || 0, k, dt);
    this.body.rotation.x = damp(this.body.rotation.x, p.lean || 0, k, dt);
    if (p.spin !== undefined) this.body.rotation.y = p.spin; else this.body.rotation.y = 0;
  }
  setInk(m) { this.root.traverse(o => { if (o.userData.ink) o.material = m; }); }
  flash(v, col = 0xffffff) { this.mat.emissive.set(col).multiplyScalar(v); }
  dissolve(v) { this.mat.userData.dissolve.value = v; if (v > .02) this.root.traverse(o => { if (o.userData.ink || o.userData.glow) o.visible = false; }); }
}
const ZERO = [0, 0, 0];

// ---------------------------------------------------------------- têtes
const eye = (b, x, y, z, c = 0xffffff, p = 2, r = .035) => { b.glow(S.sph(r, 6, 5), c, p, x, y, z); b.glow(S.sph(r, 6, 5), c, p, -x, y, z); };
const wig = (b, c1, c2, len = .34) => { b.add(S.sph(.235, 14, 10), c1, 0, .26, -.03, 0, 0, 0, 1, 1.02, 1); for (const s of [-1, 1]) { b.add(S.box(.13, len, .16), c1, s * .2, .12, .02, 0, 0, s * .1); for (let i = 0; i < 3; i++) b.add(S.box(.14, .03, .17), c2, s * (.2 + i * .006), .22 - i * .1, .02, 0, 0, s * .1); } b.add(S.box(.34, len, .1), c1, 0, .12, -.18, .15); };
const ears = (b, c, h, x, y, z = 0, tilt = .12, inner) => { for (const s of [-1, 1]) { b.add(S.cone(.085, h, 5), c, s * x, y + h / 2, z, -.05, 0, -s * tilt, 1, 1, .6); if (inner) b.add(S.cone(.045, h * .75, 4), inner, s * x, y + h * .42, z + .035, -.05, 0, -s * tilt, 1, 1, .5); } };
const disc = (b, y, r = .17, c = 0xffa030, z = 0) => { b.glow(S.cyl(r, r, .05, 20), c, 1.8, 0, y, z, PI / 2); b.add(S.tor(r, .022, 6, 20), 0xffcf5a, 0, y, z); };
const GOLD = 0xf2b233, DGOLD = 0xb87418;
export const HEADS = {
  hero(b) { // Kebhout : visage humain, coiffe de chacal, mèches d'eau
    b.add(S.cap(.075, .1), 0x8a5a3c, 0, .04, 0); b.add(S.sph(.19, 14, 12), 0x9a6644, 0, .25, .02, 0, 0, 0, .95, 1.08, 1);
    b.add(S.sph(.222, 14, 10), 0x16142e, 0, .285, -.03, 0, 0, 0, 1, 1.02, 1); for (const s of [-1, 1]) { b.add(S.box(.1, .36, .12), 0x16142e, s * .19, .1, .03, 0, 0, s * .12); b.add(S.box(.11, .05, .13), GOLD, s * .21, -.04, .03, 0, 0, s * .12); b.add(S.box(.08, .018, .02), 0x0a0710, s * .085, .27, .2); }
    b.add(S.box(.3, .4, .09), 0x16142e, 0, .08, -.17, .12); b.add(S.tor(.215, .022, 6, 18), GOLD, 0, .34, -.01, PI / 2 + .12);
    ears(b, 0x16142e, .36, .13, .42, -.03, .16, 0x2de0e0); eye(b, .085, .245, .19, 0x7ff4ff, 2.2, .026); b.glow(S.ico(.035), 0x4ff0ff, 2.4, 0, .37, .2);
  },
  jackal(b, c = 0x1a1730) { b.add(S.cap(.09, .12), c, 0, .06, 0); wig(b, 0x1b2a63, GOLD); b.add(S.sph(.18, 12, 10), c, 0, .27, .06); b.add(S.cone(.12, .42, 8), c, 0, .22, .3, PI / 2 + .08, 0, 0, 1, 1, .8); b.add(S.sph(.035, 6, 5), 0x050308, 0, .22, .5); ears(b, c, .4, .12, .4, 0, .08, 0xb87418); eye(b, .1, .3, .2, 0xffd060, 2.4); },
  falcon(b, c = 0xc78a4a, c2 = 0xfff0d0) { b.add(S.cap(.1, .12), c, 0, .06, 0); wig(b, 0x174a7a, GOLD); b.add(S.sph(.2, 12, 10), c, 0, .28, .05); b.add(S.sph(.13, 10, 8), c2, 0, .23, .14); b.add(S.cone(.07, .2, 6), 0x2a2020, 0, .24, .3, PI / 2 + .5); eye(b, .12, .31, .18, 0xffc020, 2.4, .04); for (const s of [-1, 1]) b.add(S.box(.02, .14, .05), 0x1a1020, s * .14, .2, .18, 0, 0, s * .2); },
  ibis(b) { wig(b, 0x1c5a6a, GOLD); b.add(S.cap(.07, .1), 0x20202c, 0, .06, 0); b.add(S.sph(.16, 12, 10), 0xf4efe2, 0, .28, .05); for (let i = 0; i < 6; i++) b.add(S.sph(.05 - i * .005, 6, 5), 0x20202c, 0, .27 - i * i * .009, .2 + i * .075); eye(b, .1, .31, .15, 0x9fe8ff, 2.2); },
  croc(b, c = 0x3f7d4e) { b.add(S.cap(.13, .14), c, 0, .06, 0); b.add(S.box(.32, .2, .3), c, 0, .26, .05); b.add(S.box(.24, .1, .46), c, 0, .28, .36); b.add(S.box(.22, .06, .42), 0x9ec07a, 0, .18, .34, .08); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) b.add(S.cone(.018, .06, 4), 0xfff4d8, s * .105, .22, .2 + i * .08, PI); eye(b, .12, .38, .16, 0xffe040, 2.4, .04); for (let i = 0; i < 3; i++) b.add(S.cone(.05, .1, 4), 0x2c5a38, 0, .4, .02 - i * .1); },
  lion(b, c = 0xd9924a) { for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; b.add(S.cone(.09, .24, 5), 0x9c3a1e, Math.cos(a) * .22, .27 + Math.sin(a) * .22, -.02, 0, 0, a - PI / 2); } b.add(S.sph(.2, 12, 10), c, 0, .27, .04); b.add(S.box(.16, .12, .14), 0xf0c890, 0, .2, .2); b.add(S.box(.07, .04, .04), 0x40201a, 0, .25, .28); eye(b, .09, .32, .19, 0xff5a20, 2.4); },
  seth(b, c = 0x6a2430) { wig(b, 0x8a1a20, GOLD); b.add(S.cap(.09, .12), c, 0, .06, 0); b.add(S.sph(.17, 12, 10), c, 0, .28, .05); b.add(S.cap(.075, .3), c, 0, .2, .28, PI / 2 + .5); for (const s of [-1, 1]) b.add(S.box(.08, .38, .04), c, s * .12, .6, -.02, 0, 0, -s * .08); eye(b, .1, .32, .18, 0xff3050, 2.6); },
  mummy(b, c = 0xcdbb94) { b.add(S.cap(.08, .1), c, 0, .04, 0); b.add(S.sph(.2, 10, 8), c, 0, .25, .02, 0, 0, 0, .92, 1.1, .95); for (let i = 0; i < 4; i++) b.add(S.tor(.185, .022, 5, 12), 0xa48f66, 0, .13 + i * .09, .02, PI / 2 + (i % 2 ? .3 : -.25), 0, 0, i === 0 || i === 3 ? .8 : 1); b.add(S.box(.26, .06, .05), 0x1a0f10, 0, .27, .18); eye(b, .07, .27, .2, 0x7dff9a, 2.4, .03); },
  human(b, skin = 0x8a5638, w1 = 0x14142a, w2 = GOLD) { b.add(S.cap(.08, .1), skin, 0, .04, 0); wig(b, w1, w2); b.add(S.sph(.185, 12, 10), skin, 0, .25, .05, 0, 0, 0, .95, 1.1, 1); for (const s of [-1, 1]) b.add(S.box(.09, .025, .02), 0x0a0710, s * .08, .28, .225); },
  bes(b) { b.add(S.sph(.27, 12, 10), 0xb8683e, 0, .24, .04, 0, 0, 0, 1.1, 1, 1); for (let i = 0; i < 11; i++) { const a = PI * .95 + i / 10 * PI * 1.1; b.add(S.cone(.08, .26, 5), 0x7a2f1a, Math.cos(a) * .25, .2 + Math.sin(a) * .22, .06, .2, 0, a - PI / 2); } b.add(S.sph(.06, 8, 6), 0xd98058, 0, .23, .3); b.add(S.box(.16, .04, .04), 0xfff4e0, 0, .1, .29); for (let i = -2; i < 3; i++) b.add(S.cone(.06, .4, 5), [0x2db0c0, 0xe04a3a, 0xf2b233][(i + 2) % 3], i * .09, .62, -.02, 0, 0, -i * .16); eye(b, .1, .32, .25, 0xfff0c0, 1.6, .04); },
  osiris(b) { b.add(S.sph(.18, 12, 10), 0x4a9a62, 0, .25, .04, 0, 0, 0, .95, 1.1, 1); b.add(S.lathe([[.19, 0], [.2, .1], [.17, .35], [.09, .55], [.1, .62], [0, .66]]), 0xf4efe2, 0, .32, 0); for (const s of [-1, 1]) b.add(S.sph(.1, 8, 8), 0xd9a441, s * .2, .55, 0, 0, 0, s * .2, .4, 2.4, 1); b.add(S.cone(.04, .24, 5), 0x1b2a63, 0, .02, .2, PI); eye(b, .07, .28, .2, 0x9fffb0, 1.6, .025); },
  ptah(b) { b.add(S.sph(.185, 12, 10), 0x6a8f4e, 0, .25, .04, 0, 0, 0, .95, 1.1, 1); b.add(S.sph(.2, 12, 10), 0x2355a8, 0, .3, -.01); b.add(S.box(.05, .22, .05), 0x1a1a2a, 0, .02, .18); eye(b, .07, .27, .21, 0xffffff, 1.3, .025); },
  baboon(b, c = 0x8a5a3a) { for (const s of [-1, 1]) b.add(S.sph(.2, 8, 8), 0xc9a878, s * .15, .22, -.02, 0, 0, 0, .9, 1.2, .8); b.add(S.sph(.19, 10, 8), c, 0, .27, .04); b.add(S.box(.17, .16, .28), 0xd0605a, 0, .18, .22); eye(b, .08, .3, .2, 0xffa020, 2.6); },
  ram(b, c = 0x3c2a4a) { b.add(S.cap(.1, .12), c, 0, .06, 0); b.add(S.sph(.18, 10, 8), c, 0, .27, .04); b.add(S.box(.16, .16, .3), c, 0, .2, .2, .3); for (const s of [-1, 1]) { b.add(S.tor(.16, .05, 6, 12, 4.4), 0xd8c090, s * .22, .26, 0, 0, PI / 2, 0); } eye(b, .1, .3, .18, 0xff4060, 2.6); },
};

// ---------------------------------------------------------------- armes (le long de +z)
export const WEAPONS = {
  khepesh(b) { b.add(S.cyl(.03, .035, .34, 8), 0x5a2a1a, 0, 0, .05, PI / 2); b.add(S.box(.05, .1, .05), GOLD, 0, 0, .23); b.add(S.ext([[0, 0], [.08, .3], [.02, .52], [.12, .8], [.36, 1.02], [.62, 1.05], [.46, .92], [.28, .76], [.2, .54], [.2, .28], [.1, 0]], .045), 0xe8d9a8, 0, -.06, .24, PI / 2, 0, -PI / 2 + PI, 1); b.glow(S.box(.02, .06, .5), 0x4ff0ff, 1.8, 0, -.12, .52); },
  bow(b) { for (const s of [-1, 1]) { b.add(S.cap(.035, .42, 6), 0x7a3a1e, 0, s * .28, .1, -s * .45); b.add(S.cap(.028, .34, 6), 0xf2b233, 0, s * .62, -.02, -s * .1); b.add(S.cone(.05, .16, 5), GOLD, 0, s * .84, .02, s > 0 ? .5 : PI - .5); } b.add(S.cyl(.05, .05, .2, 8), 0x1b2a63, 0, 0, .18); b.glow(S.cyl(.008, .008, 1.5, 4), 0x9ff4ff, 1.8, 0, 0, -.06); },
  was(b) { b.add(S.cyl(.035, .035, 2.1, 8), 0x2b1a4a, 0, 0, .35, PI / 2); for (const z of [-.3, .2, .9]) b.add(S.cyl(.05, .05, .08, 8), GOLD, 0, 0, z, PI / 2); b.add(S.box(.07, .28, .1), GOLD, 0, -.1, 1.42, .3); b.add(S.cone(.06, .3, 5), GOLD, 0, .1, 1.5, .5); b.add(S.cone(.05, .24, 5), GOLD, 0, -.02, -.8, -.6); b.glow(S.ico(.09), 0xb070ff, 2.6, 0, .02, 1.36); },
  claws(b) { b.add(S.box(.16, .1, .16), GOLD, 0, 0, .02); for (let i = -1; i < 2; i++) b.add(S.ext([[0, 0], [.05, .3], [.16, .58], [.04, .4], [-.05, .02]], .025), 0xf4e6c0, i * .06, 0, .06, PI / 2, 0, 0); b.glow(S.ico(.05), 0x50ffb0, 2.4, 0, .07, .02); },
  dagger(b, c = 0xd8d0c0) { b.add(S.cyl(.03, .03, .2, 6), 0x3a1a10, 0, 0, 0, PI / 2); b.add(S.cone(.075, .62, 4), c, 0, 0, .42, PI / 2, 0, 0, 1, 1, .4); },
  mace(b) { b.add(S.cyl(.04, .05, 1.2, 8), 0x4a2a1a, 0, 0, .35, PI / 2); b.add(S.sph(.2, 10, 8), 0xb8b0a0, 0, 0, .98); b.add(S.tor(.2, .03, 6, 12), GOLD, 0, 0, .98); },
  halberd(b) { b.add(S.cyl(.045, .045, 2.4, 8), 0x3a2030, 0, 0, .4, PI / 2); b.add(S.ext([[0, -.35], [.35, -.5], [.5, 0], [.35, .5], [0, .35]], .05), 0xd8c8a0, 0, 0, 1.3, 0, PI / 2, PI, 1); b.glow(S.ico(.07), 0xff4060, 2.4, 0, 0, 1.3); },
  hammer(b) { b.add(S.cyl(.06, .06, 1.7, 8), 0x3a2030, 0, 0, .4, PI / 2); b.add(S.box(.4, .75, .4), 0x3b3a5a, 0, 0, 1.25); b.add(S.box(.44, .12, .44), GOLD, 0, .28, 1.25); b.add(S.box(.44, .12, .44), GOLD, 0, -.28, 1.25); b.glow(S.box(.2, .2, .42), 0xff8020, 2.4, 0, 0, 1.25, 0, 0, .78); },
};

// ---------------------------------------------------------------- humanoïde
export function humanoid(o) {
  const r = new Rig(toon({ rimColor: o.rim ?? 0x9fd8ff, rim: o.rimPow ?? .5 })), k = o.bulk || 1, sk = o.skin, cl = o.cloth, gd = o.gold ?? GOLD, tr = o.trim ?? 0x1f9aa8, fem = o.fem;
  r.joint('hips', 'body', 0, .95, 0, b => { b.add(S.cap(.15, .12), sk, 0, 0, 0, 0, 0, PI / 2, k); b.add(S.lathe([[.17, .12], [.23, 0], [.27, -.26], [.25, -.27]], 12), cl, 0, 0, 0, 0, 0, 0, k, 1, k * .85); b.add(S.cyl(.19, .2, .08, 14), gd, 0, .1, 0, 0, 0, 0, k, 1, k * .85); if (!o.noPanel) { b.add(S.box(.13, .42, .03), tr, 0, -.14, .2 * k, -.08); b.add(S.box(.15, .04, .04), gd, 0, -.35, .22 * k, -.08); } });
  r.joint('torso', 'hips', 0, .1, 0, b => {
    b.add(S.lathe(fem ? [[.15, 0], [.135, .12], [.185, .32], [.19, .42], [.08, .52]] : [[.16, 0], [.17, .12], [.24, .34], [.23, .45], [.08, .54]], 12), sk, 0, 0, 0, 0, 0, 0, k, 1, k * .72);
    if (o.top) b.add(S.lathe([[.155, .02], [.145, .12], [.2, .3], [.195, .38], [.19, .39]], 12), o.top, 0, 0, 0, 0, 0, 0, k * 1.02, 1, k * .76);
    if (!o.noCollar) { b.add(S.lathe([[.1, .54], [.19, .49], [.27, .4], [.26, .385]], 14), gd, 0, 0, 0, 0, 0, 0, k, 1, k * .8); b.add(S.lathe([[.16, .515], [.225, .455], [.22, .44]], 14), tr, 0, .006, 0, 0, 0, 0, k * 1.01, 1.01, k * .82); }
    if (o.wraps) for (let i = 0; i < 4; i++) b.add(S.tor(.19, .025, 5, 14), o.wraps, 0, .06 + i * .11, 0, PI / 2 + (i % 2 ? .22 : -.2), 0, 0, k, k * .74, 1);
    if (o.gem) b.glow(S.ico(.05), o.gem, 2.2, 0, .36, .17 * k);
  });
  r.joint('head', 'torso', 0, .54, 0, b => { const h = HEADS[o.head]; h(b, ...(o.headArgs || [])); if (o.crown) o.crown(b); });
  if (o.headScale) r.j.head.scale.setScalar(o.headScale);
  for (const [n, s] of [['L', 1], ['R', -1]]) {
    r.joint('a' + n, 'torso', s * .27 * k, .42, 0, b => { b.add(S.sph(.085, 8, 7), sk, 0, 0, 0, 0, 0, 0, k); b.add(S.cap(.062, .2, 8), sk, 0, -.15, 0, 0, 0, 0, k, 1, k); if (!o.wraps) b.add(S.cyl(.078, .074, .07, 10), gd, 0, -.14, 0, 0, 0, 0, k, 1, k); if (o.pads) b.add(S.dome(.16, 10, 5), gd, s * .02, .0, 0, 0, 0, -s * .4, k, k * .9, k); });
    r.joint('f' + n, 'a' + n, 0, -.3, 0, b => { b.add(S.cap(.055, .2, 8), sk, 0, -.13, 0, 0, 0, 0, k, 1, k); if (!o.wraps) b.add(S.cyl(.072, .06, .14, 10), gd, 0, -.17, 0, 0, 0, 0, k, 1, k); else for (let i = 0; i < 2; i++) b.add(S.tor(.055, .016, 5, 8), o.wraps, 0, -.08 - i * .1, 0, PI / 2 + .3, 0, 0, k); b.add(S.sph(.07, 8, 6), sk, 0, -.3, 0, 0, 0, 0, k); });
    r.joint('h' + n, 'f' + n, 0, -.3, 0, o['weapon' + n] ? b => (typeof o['weapon' + n] === 'string' ? WEAPONS[o['weapon' + n]](b) : o['weapon' + n](b)) : null);
    r.joint('l' + n, 'hips', s * .115 * k, -.04, 0, b => b.add(S.cap(.085, .28, 8), sk, 0, -.2, 0, 0, 0, 0, k, 1, k));
    r.joint('s' + n, 'l' + n, 0, -.42, 0, b => { b.add(S.cap(.065, .28, 8), sk, 0, -.19, 0, 0, 0, 0, k, 1, k); if (!o.wraps) b.add(S.cyl(.082, .07, .16, 10), gd, 0, -.3, 0, 0, 0, 0, k, 1, k); b.add(S.box(.12, .08, .24), o.shoe ?? sk, 0, -.44, .05, 0, 0, 0, k, 1, k); });
  }
  if (o.cape) { let p = 'torso'; const w = o.capeW || .42; for (let i = 0; i < 3; i++) { r.joint('c' + i, p, 0, i ? -.34 : .44, i ? 0 : -.13 * k, b => { b.add(S.box(w * k * (1 + i * .14), .36, .03), i === 2 && o.cape2 ? o.cape2 : o.cape, 0, -.17, 0); if (i === 2) b.add(S.box(w * k * 1.3, .05, .04), gd, 0, -.34, 0); }); p = 'c' + i; } }
  r.root.scale.setScalar(o.scale || 1); r.h = 1.95 * (o.scale || 1);
  return r;
}
// Poses de locomotion, mélangeables avec une action.
export function locomotion(r, speed, dt, o = {}) {
  r.phase += dt * (3.2 + speed * (o.stride ?? 1.35)); const m = clamp(speed / 5), s = Math.sin(r.phase), c = Math.cos(r.phase), i = Math.sin(r.phase * .7) * (1 - m);
  const p = {
    hips: [.05 * m, s * .16 * m, 0], torso: [.16 * m + i * .025, -s * .24 * m, 0], head: [-.12 * m - i * .02, s * .1 * m, 0],
    lL: [-s * .95 * m - .05, 0, .05], lR: [s * .95 * m + .05, 0, -.05], sL: [(.25 + .75 * Math.max(0, c)) * m + .06, 0, 0], sR: [(.25 + .75 * Math.max(0, -c)) * m + .06, 0, 0],
    aL: [s * .75 * m + .05, 0, .2 + i * .02], aR: [-s * .6 * m - .1, 0, -.22 - i * .02], fL: [-.45 - .5 * m, 0, 0], fR: [-.55 - .35 * m, 0, 0], hR: [.35, 0, 0], hL: [.35, 0, 0],
    c0: [.12 + .75 * m + .06 * Math.sin(r.phase * 1.3), 0, 0], c1: [.05 + .1 * m + .14 * Math.sin(r.phase * 1.3 - 1) * (m + .25), 0, 0], c2: [.05 + .2 * Math.sin(r.phase * 1.3 - 2) * (m + .25), 0, 0],
    y: Math.abs(c) * .07 * m - .01, lean: .06 * m,
  };
  return p;
}
// Postures d'action (bras droit = main d'arme).
export const POSE = {
  windR: { torso: [.05, -.9, 0], aR: [-.4, 0, -1.6], fR: [-.5, 0, 0], hR: [1.2, 0, 0], aL: [-.7, 0, .5], fL: [-.9, 0, 0] },
  cutR: { torso: [.22, 1.0, 0], aR: [-1.3, .0, .3], fR: [-.1, 0, 0], hR: [1.45, 0, 0], aL: [.6, 0, .6], fL: [-.5, 0, 0] },
  windL: { torso: [.05, .9, 0], aR: [-1.4, 0, .75], fR: [-.8, 0, 0], hR: [1.3, 0, 0], aL: [.5, 0, .5], fL: [-.4, 0, 0] },
  cutL: { torso: [.2, -1.0, 0], aR: [-1.0, 0, -1.3], fR: [-.05, 0, 0], hR: [1.5, 0, 0], aL: [-.8, 0, .4], fL: [-.7, 0, 0] },
  windUp: { torso: [-.3, -.2, 0], aR: [-3.0, 0, -.2], fR: [-.5, 0, 0], hR: [.6, 0, 0], aL: [-2.6, 0, .2], fL: [-.6, 0, 0], y: .12 },
  slam: { torso: [.75, .1, 0], aR: [-1.05, 0, .1], fR: [-.05, 0, 0], hR: [1.4, 0, 0], aL: [-1.0, 0, -.1], fL: [-.1, 0, 0], y: -.22, lL: [-.9, 0, 0], sL: [.9, 0, 0], lR: [.4, 0, 0], sR: [.4, 0, 0] },
  thrustW: { torso: [.1, -.7, 0], aR: [.6, 0, -.3], fR: [-1.7, 0, 0], hR: [1.5, 0, 0], aL: [-1.2, 0, .2], fL: [-.4, 0, 0] },
  thrust: { torso: [.35, .6, 0], aR: [-1.5, 0, .1], fR: [0, 0, 0], hR: [1.57, 0, 0], aL: [.7, 0, .5], fL: [-.4, 0, 0], lL: [-.8, 0, 0], sL: [.6, 0, 0], lR: [.7, 0, 0] },
  aim: { torso: [0, -1.1, 0], head: [0, 1.0, 0], aL: [-1.5, 0, 1.05], fL: [0, 0, 0], hL: [1.57, 0, 0], aR: [-1.4, 0, -.9], fR: [-1.9, 0, 0] },
  loose: { torso: [-.05, -1.25, 0], head: [0, 1.1, 0], aL: [-1.5, 0, 1.15], fL: [0, 0, 0], hL: [1.57, 0, 0], aR: [-.9, 0, -1.6], fR: [-.8, 0, 0] },
  cast: { torso: [-.1, .3, 0], aL: [-2.0, 0, .3], fL: [-.2, 0, 0], aR: [.4, 0, -.5], fR: [-.5, 0, 0] },
  raise: { torso: [-.25, 0, 0], head: [-.35, 0, 0], aL: [-2.7, 0, .5], fL: [-.2, 0, 0], aR: [-2.7, 0, -.5], fR: [-.2, 0, 0], y: .1 },
  dash: { torso: [.75, 0, 0], head: [-.5, 0, 0], aL: [1.1, 0, .35], aR: [1.1, 0, -.35], fL: [-.2, 0, 0], fR: [-.2, 0, 0], lL: [-1.1, 0, 0], sL: [1.2, 0, 0], lR: [.8, 0, 0], sR: [.5, 0, 0], c0: [1.3, 0, 0], y: -.18, lean: .2 },
  hurt: { torso: [-.4, .3, 0], head: [-.4, 0, 0], aL: [-.6, 0, .9], aR: [-.6, 0, -.9], fL: [-.5, 0, 0], fR: [-.5, 0, 0] },
  mummy: { aL: [-1.35, 0, .05], aR: [-1.2, 0, -.05], fL: [-.15, 0, 0], fR: [-.2, 0, 0], torso: [.12, 0, .06], head: [.1, 0, .15] },
  kneel: { torso: [.45, 0, 0], head: [.35, 0, 0], lL: [-1.5, 0, 0], sL: [1.6, 0, 0], lR: [.1, 0, 0], sR: [1.6, 0, 0], y: -.45, aL: [-.5, 0, .1], aR: [-.5, 0, -.1] },
  dead: { torso: [.3, 0, 0], y: -.6, lean: 1.4, aL: [-2, 0, .5], aR: [-2, 0, -.5] },
  crossed: { aL: [-.75, 0, -.35], fL: [-1.9, 0, 0], aR: [-.75, 0, .35], fR: [-1.9, 0, 0], hR: [-.4, 0, 0], hL: [-.4, 0, 0] },
  staff: { aR: [-.9, 0, -.35], fR: [-.65, 0, 0], hR: [.0, 0, 0], aL: [0, 0, .15], fL: [-.2, 0, 0] },
};
export const mix = (a, b) => ({ ...a, ...b });

export const makeHero = weapon => humanoid({ scale: 1.13, headScale: 1.1, skin: 0x9a6644, cloth: 0xf6efdc, top: 0xf6efdc, fem: true, head: 'hero', trim: 0x18a7b5, cape: 0x138a9c, cape2: 0x3fd8dc, capeW: .34, gem: 0x4ff0ff, rim: 0x7ff0ff, rimPow: .7, weaponR: weapon === 'bow' ? null : weapon, weaponL: weapon === 'bow' || weapon === 'claws' ? weapon : null });
export const NPCS = {
  anubis: () => humanoid({ skin: 0x1f1b38, cloth: 0xf0e6cc, trim: 0x2a4bb0, head: 'jackal', scale: 1.42, pads: 1, cape: 0x1b2a63, weaponR: WEAPONS.was, rim: 0x80a0ff }),
  thot: () => humanoid({ skin: 0x8a5a3e, cloth: 0xf0ead8, trim: 0x1c7a8a, head: 'ibis', scale: 1.25, cape: 0x1c5a6a, crown: b => { b.add(S.tor(.16, .03, 6, 14, PI), 0xe8e8ff, 0, .55, 0, 0, 0, PI); b.glow(S.cyl(.12, .12, .04, 16), 0xcfe8ff, 1.8, 0, .6, 0, PI / 2); } }),
  ptah: () => humanoid({ skin: 0x6a8f4e, cloth: 0xf4efe2, top: 0xf4efe2, trim: 0x2355a8, head: 'ptah', scale: 1.25, bulk: 1.12, weaponR: 'hammer' }),
  bes: () => humanoid({ skin: 0xb8683e, cloth: 0xd9a441, trim: 0xe04a3a, head: 'bes', scale: .92, bulk: 1.5, headScale: 1.25 }),
  passeur: () => humanoid({ skin: 0x5a4a6a, cloth: 0x2a2440, top: 0x2a2440, trim: 0x6a5aa0, head: 'ram', scale: 1.15, cape: 0x1a1430, weaponR: b => { b.add(S.cyl(.04, .04, 2.8, 8), 0x6a4a2a, 0, 0, .3, PI / 2); b.add(S.box(.3, .04, .5), 0x6a4a2a, 0, 0, -1.2); } }),
};

// ---------------------------------------------------------------- créatures
const legs = (r, n, side, z, len, c, w = .05) => { // patte à deux segments
  const s = side, a = n; r.joint(a, 'body', s * .28, .42, z, b => b.add(S.cap(w, len, 6), c, s * len * .5, .08, 0, 0, 0, s * (-PI / 2 + .35))); r.joint(a + 'b', a, s * len * 1.0, .2, 0, b => b.add(S.cone(w * 1.1, len * 1.5, 5), c, s * .1, -len * .62, 0, PI, 0, s * -.2));
};
export function scorpion(c = 0x8a4a22, c2 = 0xd98a3a, gl = 0xffb030) {
  const r = new Rig(toon({ rimColor: 0xffc080 })); r.h = 1.2;
  r.joint('torso', 'body', 0, .45, 0, b => { b.add(S.sph(.36, 12, 8), c, 0, 0, 0, 0, 0, 0, 1, .6, 1.35); for (let i = 0; i < 4; i++) b.add(S.tor(.3 - Math.abs(i - 1.5) * .04, .05, 6, 12, PI), c2, 0, .02, -.32 + i * .2); eye(b, .1, .14, .42, gl, 2.6, .05); });
  for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) legs(r, 'p' + (s > 0 ? 'L' : 'R') + i, s, .22 - i * .26, .34, c); const n = s > 0 ? 'kL' : 'kR'; r.joint(n, 'torso', s * .26, 0, .36, b => { b.add(S.cap(.07, .28, 6), c, s * .12, 0, .16, PI / 2, 0, -s * .6); b.add(S.sph(.16, 8, 6), c2, s * .24, 0, .44, 0, 0, 0, 1, .7, 1.3); b.add(S.cone(.07, .34, 5), c2, s * .33, 0, .68, PI / 2); b.add(S.cone(.055, .28, 5), c2, s * .16, 0, .66, PI / 2); }); }
  let p = 'torso', y = .08, z = -.42; for (let i = 0; i < 5; i++) { r.joint('t' + i, p, 0, y, z, b => { b.add(S.sph(.15 - i * .014, 8, 6), i % 2 ? c2 : c, 0, .1, 0, 0, 0, 0, 1, 1.15, 1); if (i === 4) { b.add(S.sph(.13, 8, 6), c, 0, .22, .04); b.add(S.cone(.07, .32, 6), 0x2a1010, 0, .22, .22, PI / 2 + .3); b.glow(S.sph(.06, 6, 5), gl, 2.8, 0, .19, .37); } }); p = 't' + i; y = .22; z = 0; }
  r.anim = (sp, dt, act) => { r.phase += dt * (3 + sp * 3); const P = {}, m = clamp(sp / 3); for (const s of ['L', 'R']) for (let i = 0; i < 3; i++) P['p' + s + i] = [0, Math.sin(r.phase + i * 2.1 + (s === 'L' ? 0 : PI)) * .45 * m, Math.cos(r.phase + i * 2.1 + (s === 'L' ? 0 : PI)) * .18 * m]; const w = act === 'wind' ? -.05 : act === 'hit' ? .95 : .42; for (let i = 0; i < 5; i++) P['t' + i] = [w + (i === 0 ? -.55 : 0) + Math.sin(r.phase * .5 + i * .6) * .04, 0, 0]; P.kL = [0, act === 'wind' ? .5 : Math.sin(r.phase * .6) * .12, 0]; P.kR = [0, -P.kL[1], 0]; r.pose(P, act === 'hit' ? 26 : 12, dt); };
  return r;
}
export function scarab(c = 0x1c6a7a, gl = 0x40ffd0) {
  const r = new Rig(toon({ rimColor: 0x80ffe0, rim: .9 })); r.h = .7;
  r.joint('torso', 'body', 0, .3, 0, b => { b.add(S.sph(.3, 12, 8), c, 0, 0, -.05, 0, 0, 0, 1, .7, 1.25); b.add(S.box(.02, .08, .6), 0x0a1a20, 0, .18, -.1); b.add(S.sph(.18, 8, 6), 0x123a4a, 0, 0, .32, 0, 0, 0, 1.2, .8, .8); b.add(S.cone(.04, .24, 5), GOLD, .1, .02, .52, PI / 2, 0, -.3); b.add(S.cone(.04, .24, 5), GOLD, -.1, .02, .52, PI / 2, 0, .3); eye(b, .12, .08, .42, gl, 2.6, .035); });
  for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) legs(r, 'p' + (s > 0 ? 'L' : 'R') + i, s * .8, .2 - i * .2, .18, 0x0e2a34, .03); r.joint(s > 0 ? 'wL' : 'wR', 'torso', s * .1, .2, .05, b => b.glow(S.sph(.25, 8, 5), 0x60ffe0, .8, s * .16, 0, -.22, 0, s * -.4, 0, .6, .05, 1.4)); }
  r.anim = (sp, dt, act) => { r.phase += dt * (6 + sp * 5); const P = {}; for (const s of ['L', 'R']) for (let i = 0; i < 3; i++) P['p' + s + i] = [0, Math.sin(r.phase + i * 2 + (s === 'L' ? 0 : PI)) * .5, 0]; const f = act === 'fly' ? Math.sin(r.phase * 4) * .7 + .5 : -.1; P.wL = [0, 0, f]; P.wR = [0, 0, -f]; P.y = act === 'fly' ? .6 : 0; P.torso = [act === 'wind' ? -.4 : 0, 0, 0]; r.pose(P, 20, dt); };
  return r;
}
export function cobra(c = 0x9a7a2a, c2 = 0xf0d890, gl = 0x80ff40, scale = 1) {
  const r = new Rig(toon({ rimColor: 0xd0ff90 })); r.h = 1.7 * scale; r.root.scale.setScalar(scale);
  r.joint('coil', 'body', 0, 0, 0, b => { b.add(S.tor(.42, .15, 8, 20), c, 0, .15, 0, PI / 2); b.add(S.tor(.26, .14, 8, 16), c, 0, .36, 0, PI / 2 + .1); b.add(S.cone(.12, .5, 6), c, .5, .12, -.3, PI / 2, 0, 1.2); });
  let p = 'body', y = .42; for (let i = 0; i < 3; i++) { r.joint('n' + i, p, 0, y, i ? 0 : -.05, b => { b.add(S.cap(.15 - i * .01, .26, 8), c, 0, .15, 0); b.add(S.box(.16, .3, .06), c2, 0, .15, .12); }); p = 'n' + i; y = .32; }
  r.joint('head', 'n2', 0, .3, 0, b => { b.add(S.sph(.34, 12, 8), c, 0, .02, -.04, 0, 0, 0, 1, 1.25, .28); b.add(S.sph(.24, 10, 8), c2, 0, .02, .02, 0, 0, 0, 1, 1.25, .22); for (const s of [-1, 1]) b.add(S.sph(.06, 6, 5), 0x3a1a10, s * .16, .1, .07, 0, 0, 0, 1, 1.4, .4); b.add(S.sph(.16, 10, 8), c, 0, .34, .1, 0, 0, 0, 1, .75, 1.5); eye(b, .1, .39, .2, gl, 2.8, .04); for (const s of [-1, 1]) b.add(S.cone(.02, .12, 4), 0xffffff, s * .06, .24, .28, PI); });
  r.anim = (sp, dt, act) => { r.phase += dt * (2.2 + sp); const s = Math.sin(r.phase), P = { n0: [act === 'wind' ? -.5 : act === 'hit' ? .55 : -.25, 0, s * .12], n1: [act === 'wind' ? -.25 : act === 'hit' ? .5 : .12, 0, s * -.16], n2: [.2, 0, s * -.1], head: [act === 'wind' ? .4 : -.05, s * .15, 0], coil: [0, r.phase * (sp > .3 ? 1 : 0), 0] }; r.pose(P, act === 'hit' ? 26 : 10, dt); };
  return r;
}
export function baBird(c = 0x3b4f9a, gl = 0x9fc0ff) { // l'âme-Ba : oiseau à tête humaine
  const r = new Rig(toon({ rimColor: 0xa0c0ff, rim: .9 })); r.h = 1.9;
  r.joint('torso', 'body', 0, 1.25, 0, b => { b.add(S.sph(.26, 10, 8), c, 0, 0, 0, .5, 0, 0, 1, .9, 1.4); b.add(S.box(.3, .03, .5), 0x24306a, 0, -.02, -.5, -.2); b.add(S.box(.26, .035, .12), GOLD, 0, 0, -.72, -.2); for (const s of [-1, 1]) b.add(S.cone(.03, .24, 4), GOLD, s * .1, -.3, .05, PI); });
  r.joint('head', 'torso', 0, .16, .26, b => { HEADS.human(b, 0x9fb0d8, 0x14142a, GOLD); eye(b, .08, .25, .24, gl, 2.6, .03); });
  for (const s of [-1, 1]) r.joint(s > 0 ? 'wL' : 'wR', 'torso', s * .16, .08, 0, b => { for (let i = 0; i < 5; i++) b.add(S.box(.2, .03, .5 - i * .04), [0x5a78d0, 0x3b4f9a, 0x5a78d0, 0x24306a, GOLD][i], s * (.14 + i * .17), i * .02, -.06 - i * .05, 0, s * i * .1, 0); });
  r.anim = (sp, dt, act) => { r.phase += dt * (act === 'wind' ? 14 : 6); const f = Math.sin(r.phase); r.pose({ wL: [0, 0, f * .6 + .1], wR: [0, 0, -f * .6 - .1], torso: [act === 'wind' ? -.3 : .1, 0, 0], y: f * .1 }, 16, dt); };
  return r;
}
export function isfetEye(c = 0x4a1a5a, gl = 0xff40a0) {
  const r = new Rig(toon({ rimColor: 0xff80ff, rim: .8 })); r.h = 2.1;
  r.joint('orb', 'body', 0, 1.35, 0, b => { b.add(S.sph(.46, 16, 12), 0xf0e0e8, 0, 0, 0); b.add(S.sph(.49, 16, 10), c, 0, .04, -.08); b.glow(S.sph(.22, 12, 8), gl, 1.7, 0, 0, .31, 0, 0, 0, 1, 1, .6); b.add(S.sph(.1, 8, 8), 0x080010, 0, 0, .43, 0, 0, 0, .6, 1.4, .5); for (const s of [-1, 1]) b.add(S.ext([[0, 0], [.4, .06], [.62, .22], [.4, -.04], [0, -.1]], .06), GOLD, s * .34, .12, .22, 0, s > 0 ? -.5 : PI + .5, 0); b.add(S.ext([[0, 0], [.08, -.36], [-.1, -.5], [-.04, -.3], [-.1, 0]], .05), GOLD, .12, -.4, .2); });
  for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; r.joint('q' + i, 'orb', Math.cos(a) * .3, -.3, Math.sin(a) * .3 - .1, b => { b.add(S.cap(.06, .3, 6), c, 0, -.2, 0); b.add(S.cone(.055, .4, 5), 0x2a0a3a, 0, -.55, 0, PI); }); }
  r.anim = (sp, dt, act) => { r.phase += dt * 3; const P = { orb: [act === 'wind' ? -.12 : 0, 0, Math.sin(r.phase * .6) * .1], y: Math.sin(r.phase) * .12 }; for (let i = 0; i < 5; i++) P['q' + i] = [Math.sin(r.phase * 1.4 + i) * .4, 0, Math.cos(r.phase * 1.2 + i) * .4]; r.pose(P, 10, dt); };
  return r;
}
export function larva(c = 0x5a1f4a, c2 = 0xc04a6a, gl = 0xff4a4a, scale = 1) { // progéniture d'Apophis
  const r = new Rig(toon({ rimColor: 0xff80a0, rim: .8 })); r.h = 2 * scale; r.root.scale.setScalar(scale);
  let p = 'body', y = -.2; for (let i = 0; i < 4; i++) { r.joint('n' + i, p, 0, y, 0, b => { b.add(S.cyl(.24 - i * .025, .28 - i * .025, .5, 10), i % 2 ? c2 : c, 0, .22, 0); b.add(S.cone(.08, .24, 4), 0x20081a, 0, .28, -.26 + i * .02, -.9); }); p = 'n' + i; y = .44; }
  r.joint('head', 'n3', 0, .44, 0, b => { b.add(S.box(.36, .2, .56), c, 0, .1, .18); b.add(S.box(.3, .1, .5), c2, 0, -.05, .18, .25); eye(b, .16, .2, .3, gl, 3, .05); for (const s of [-1, 1]) { b.add(S.cone(.03, .2, 4), 0xfff0e0, s * .12, -.02, .42, PI); b.add(S.cone(.06, .34, 5), 0x20081a, s * .16, .24, -.06, -.8); } });
  r.anim = (sp, dt, act) => { r.phase += dt * 3; const s = Math.sin(r.phase); const w = act === 'wind' ? -.35 : act === 'hit' ? .5 : -.06; r.pose({ n0: [w * .6, 0, s * .1], n1: [w, 0, -s * .14], n2: [act === 'hit' ? .4 : .25, 0, s * .1], n3: [act === 'wind' ? .4 : .3, 0, 0], head: [act === 'hit' ? -.6 : .1, 0, 0], y: act === 'under' ? -2.6 : 0 }, act === 'hit' ? 24 : 9, dt); };
  return r;
}
export function ammout(scale = 2) { // crocodile, lion, hippopotame
  const r = new Rig(toon({ rimColor: 0xffd090 })); r.root.scale.setScalar(scale); r.h = 1.7 * scale; const L = 0xd49a4a, H = 0x7a6a8a, C = 0x4a8a50;
  r.joint('torso', 'body', 0, .85, 0, b => { b.add(S.sph(.46, 12, 10), L, 0, .02, .28, 0, 0, 0, 1, .95, 1.1); b.add(S.sph(.52, 12, 10), H, 0, -.04, -.4, 0, 0, 0, 1.05, .95, 1.15); b.add(S.sph(.12, 6, 5), H, 0, .0, -1.02); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; b.add(S.cone(.14, .46, 5), i % 2 ? 0x8a2f1a : 0xb0481e, Math.cos(a) * .4, .1 + Math.sin(a) * .4, .52, .5, 0, a - PI / 2); } b.add(S.tor(.44, .06, 6, 18), GOLD, 0, .08, .68); });
  r.joint('head', 'torso', 0, .14, .72, b => { b.add(S.box(.5, .36, .46), C, 0, .08, .12); b.add(S.box(.38, .16, .8), C, 0, .12, .66); for (let i = 0; i < 4; i++) b.add(S.cone(.06, .13, 4), 0x2f6038, 0, .3, .12 - i * .14); for (const s of [-1, 1]) { b.add(S.sph(.09, 8, 6), C, s * .17, .28, .3); b.glow(S.sph(.055, 6, 5), 0xffd030, 2.4, s * .2, .3, .36); b.add(S.sph(.05, 6, 5), C, s * .1, .22, 1.02); for (let i = 0; i < 6; i++) b.add(S.cone(.03, .12, 4), 0xfff4d8, s * .17, .0, .38 + i * .12, PI); } b.add(S.box(.44, .1, .1), GOLD, 0, .28, -.08); });
  r.joint('jaw', 'head', 0, .0, .22, b => { b.add(S.box(.36, .1, .76), 0x9ec07a, 0, -.06, .42); b.add(S.box(.24, .03, .6), 0xd05a6a, 0, .0, .4); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) b.add(S.cone(.025, .1, 4), 0xfff4d8, s * .15, .02, .22 + i * .12); });
  for (const [n, x, z, c] of [['lL', .32, .42, L], ['lR', -.32, .42, L], ['bL', .36, -.5, H], ['bR', -.36, -.5, H]]) { r.joint(n, 'body', x, .72, z, b => { b.add(S.cap(.16, .3, 8), c, 0, -.2, 0); b.add(S.cap(.13, .16, 8), c, 0, -.48, .02); b.add(S.box(.28, .12, .34), c, 0, -.64, .06); for (let i = -1; i < 2; i++) b.add(S.cone(.035, .12, 4), 0xfff0d0, i * .09, -.64, .26, PI / 2); }); }
  r.joint('tail', 'torso', 0, .1, -.95, b => { b.add(S.cap(.05, .5, 6), H, 0, -.2, -.16, .7); b.add(S.sph(.1, 6, 5), 0x8a2f1a, 0, -.45, -.36); });
  r.anim = (sp, dt, act) => {
    r.phase += dt * (2 + sp * 1.5); const m = clamp(sp / 4), s = Math.sin(r.phase), c = Math.cos(r.phase);
    const P = { lL: [s * .7 * m, 0, 0], bR: [s * .7 * m, 0, 0], lR: [-s * .7 * m, 0, 0], bL: [-s * .7 * m, 0, 0], torso: [c * .04, 0, s * .04 * m], head: [Math.sin(r.phase * .5) * .06, Math.sin(r.phase * .31) * .15 * (1 - m), 0], jaw: [.12 + Math.sin(r.phase * .5) * .05, 0, 0], tail: [0, Math.sin(r.phase * 1.2) * .7, 0], y: Math.abs(c) * .06 * m };
    if (act === 'wind') Object.assign(P, { torso: [-.22, 0, 0], head: [-.3, 0, 0], jaw: [.9, 0, 0], z: -.25 }); if (act === 'bite') Object.assign(P, { torso: [.2, 0, 0], head: [.15, 0, 0], jaw: [0, 0, 0], z: .5 });
    if (act === 'crouch') Object.assign(P, { y: -.25, head: [.25, 0, 0], lL: [-.6, 0, 0], lR: [-.6, 0, 0], bL: [.5, 0, 0], bR: [.5, 0, 0] }); if (act === 'air') Object.assign(P, { lL: [-1.2, 0, 0], lR: [-1.2, 0, 0], bL: [1, 0, 0], bR: [1, 0, 0], jaw: [.6, 0, 0] });
    if (act === 'charge') Object.assign(P, { head: [.35, 0, 0], jaw: [.5, 0, 0] }); if (act === 'stun') Object.assign(P, { head: [.4, Math.sin(r.phase * 4) * .4, .2], jaw: [.5, 0, 0], y: -.12 }); if (act === 'roar') Object.assign(P, { torso: [-.3, 0, 0], head: [-.5, 0, 0], jaw: [1, 0, 0] });
    if (act === 'sit') Object.assign(P, { torso: [-.42, 0, 0], y: -.12, bL: [-1, 0, 0], bR: [-1, 0, 0], head: [.35 + Math.sin(r.phase * .5) * .05, Math.sin(r.phase * .3) * .3, 0], jaw: [.2 + .1 * Math.sin(r.phase * 3), 0, 0], tail: [0, Math.sin(r.phase * 3) * .9, 0] });
    r.pose(P, act === 'bite' ? 26 : 10, dt);
  };
  return r;
}
// Apophis : tête + anneaux placés à chaque image le long d'une courbe.
export function apophis() {
  const r = new Rig(toon({ rimColor: 0xff70c0, rim: 1 })); r.h = 3.4; r.root.scale.setScalar(1.45); const c = 0x74308a, c2 = 0xe0507a, bl = 0x140618;
  r.joint('head', 'body', 0, 0, 0, b => {
    b.add(S.box(1.5, .7, 1.7), c, 0, .1, .1); b.add(S.box(1.1, .42, 1.5), c, 0, .12, 1.3); b.add(S.box(1.2, .1, 1.4), c2, 0, .38, .9); for (const s of [-1, 1]) { b.add(S.box(.3, .2, 1.1), bl, s * .55, .46, .5, .15, 0, 0); b.glow(S.sph(.2, 10, 8), 0xffc030, 2.8, s * .66, .26, .78, 0, 0, 0, .6, 1, 1.4); b.add(S.box(.06, .3, .06), 0x100008, s * .77, .26, .84); b.add(S.cone(.13, .75, 5), 0xfff0dc, s * .4, -.35, 1.75, PI); for (let i = 0; i < 4; i++) b.add(S.cone(.06, .24, 4), 0xfff0dc, s * .48, -.18, .7 + i * .25, PI); for (let i = 0; i < 3; i++) b.add(S.cone(.16, 1.1 - i * .2, 5), bl, s * (.5 + i * .16), .42 - i * .2, -.9, -1.3, 0, s * (.2 + i * .2)); }
    b.add(S.cyl(.34, .34, .08, 20), 0x2a0a10, 0, .7, -.1, .3); b.glow(S.tor(.36, .06, 8, 24), 0xff3030, 2.6, 0, .74, -.1, PI / 2 + .3);
  });
  r.joint('jaw', 'head', 0, -.25, .1, b => { b.add(S.box(1.15, .22, 2.2), c2, 0, -.08, 1.0); b.add(S.box(.7, .06, 1.7), 0xe05a70, 0, .05, 1.0); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) b.add(S.cone(.06, .28, 4), 0xfff0dc, s * .46, .12, .8 + i * .28); });
  const segs = []; for (let i = 0; i < 16; i++) { const b = new Build(), w = i < 3 ? .62 + i * .1 : .9; b.add(S.cyl(w, w, .75, 14), i % 2 ? c : 0x5a2272, 0, 0, 0, PI / 2); b.add(S.box(w * 1.2, .16, .74), c2, 0, -w * .9, 0); b.add(S.cone(.2, .7, 4), bl, 0, w + .12, 0, -.7); if (i % 3 === 0) b.glow(S.tor(w + .02, .035, 6, 18), 0xff4060, 1.6, 0, 0, 0); const g = b.build(r.mat, { outline: r.ink }); segs.push(g); }
  r.segs = segs; return r;
}
