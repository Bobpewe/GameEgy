// Rendu : matériaux cel-shading, contours à l'encre, post-traitement, caméra, lumières.
import * as THREE from 'three';
import { EffectComposer, RenderPass, ShaderPass, UnrealBloomPass } from 'three/addons';
import { damp, rand, clamp } from './core.js';

export const G = { quality: 2, time: 0 };

const ramp = new THREE.DataTexture(new Uint8Array([96, 96, 150, 205, 240, 255]), 6, 1, THREE.RedFormat);
ramp.minFilter = ramp.magFilter = THREE.NearestFilter; ramp.needsUpdate = true;

export function toon(opts = {}) {
  const rim = opts.rim ?? 0.55, rimColor = new THREE.Color(opts.rimColor ?? 0x9fd8ff);
  const m = new THREE.MeshToonMaterial({ vertexColors: opts.vertexColors ?? true, gradientMap: ramp, color: opts.color ?? 0xffffff, map: opts.map ?? null, transparent: !!opts.transparent, opacity: opts.opacity ?? 1, side: opts.side ?? THREE.FrontSide });
  m.userData.rim = { value: rim }; m.userData.rimColor = { value: rimColor }; m.userData.dissolve = { value: 0 };
  m.onBeforeCompile = s => {
    s.uniforms.uRim = m.userData.rim; s.uniforms.uRimColor = m.userData.rimColor; s.uniforms.uDis = m.userData.dissolve;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <project_vertex>', '#include <project_vertex>\nvWp=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform float uRim;uniform vec3 uRimColor;uniform float uDis;varying vec3 vWp;
      float h31(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
      float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}`)
      .replace('#include <opaque_fragment>', `float rf=1.-clamp(dot(normalize(vViewPosition),normal),0.,1.);
      outgoingLight+=uRimColor*uRim*smoothstep(.62,.72,rf)*(.35+.65*max(0.,normal.y));
      if(uDis>0.){float dn=n3(vWp*5.);if(dn<uDis)discard;outgoingLight+=vec3(2.6,1.5,.5)*(1.-smoothstep(uDis,uDis+.09,dn));}
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'toonrim';
  return m;
}
export const glowMat = (opts = {}) => { const m = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, ...opts }); return m; };

export function outlineMat(color = 0x0b0610, width = 2.4) {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide, uniforms: { c: { value: new THREE.Color(color) }, w: { value: width }, res: gfxRes },
    vertexShader: `attribute vec3 onormal;uniform float w;uniform vec2 res;void main(){vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);vec4 q=projectionMatrix*modelViewMatrix*vec4(position+onormal*.05,1.);vec2 d=(q.xy/q.w-p.xy/p.w)*res;float l=length(d);if(l>.0001)p.xy+=d/l*w*(res.y/900.)*2./res*p.w;gl_Position=p;}`,
    fragmentShader: `uniform vec3 c;void main(){gl_FragColor=vec4(c,1.);}`,
  });
}
const gfxRes = { value: new THREE.Vector2(1600, 900) };
export const INK = outlineMat();
export const INK_GOLD = outlineMat(0xffc040, 3.4);
export const INK_RED = outlineMat(0xff3a22, 3);

// Final : étalonnage, vignette, aberration quand on est touché, grain.
const FinalShader = {
  uniforms: { tDiffuse: { value: null }, uT: { value: 0 }, uHurt: { value: 0 }, uTint: { value: new THREE.Color(1, 1, 1) }, uShadow: { value: new THREE.Color(.06, .03, .12) }, uFade: { value: 0 }, uSat: { value: 1.12 }, uWave: { value: 0 }, uVig: { value: 1 } },
  vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: `uniform sampler2D tDiffuse;uniform float uT,uHurt,uFade,uSat,uWave,uVig;uniform vec3 uTint,uShadow;varying vec2 v;
  vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
  void main(){vec2 c=v-.5;float r=dot(c,c);vec2 u=v+c*sin(length(c)*34.-uT*9.)*.012*uWave;float a=(.0008+uHurt*.012)*(r*4.);
  vec3 col=vec3(texture2D(tDiffuse,u+c*a).r,texture2D(tDiffuse,u).g,texture2D(tDiffuse,u-c*a).b);
  col*=uTint;col=aces(col*.86);
  float l=dot(col,vec3(.3,.59,.11));col=mix(vec3(l),col,uSat);
  col=mix(col+uShadow*(1.-l)*.55,col,smoothstep(0.,.6,l));
  float vig=smoothstep(.62,.12,r);col*=mix(1.,mix(.28,1.,vig),uVig);
  col=mix(col,vec3(.75,.02,.05),uHurt*(1.-vig)*.75);
  col=pow(col,vec3(1./2.2));
  col+=(fract(sin(dot(v*vec2(913.,717.)+uT,vec2(12.98,78.23)))*43758.5)-.5)*.022;
  col*=1.-uFade;gl_FragColor=vec4(col,1.);}`,
};

export function initGfx(canvas) {
  const r = G.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
  r.outputColorSpace = THREE.LinearSRGBColorSpace; // la passe finale applique le gamma
  r.info.autoReset = false;
  G.scene = new THREE.Scene();
  G.scene.background = new THREE.Color(0x05030a);
  G.scene.fog = new THREE.Fog(0x05030a, 40, 75);
  G.camera = new THREE.PerspectiveCamera(27, 16 / 9, 5, 160);
  G.camPos = new THREE.Vector3(); G.camZoom = 1; G.zoomTarget = 1; G.shake = 0; G.kick = new THREE.Vector3();
  G.hemi = new THREE.HemisphereLight(0x8899ff, 0x402010, 1.1); G.scene.add(G.hemi);
  G.sun = new THREE.DirectionalLight(0xffe0b0, 2.2);
  G.sun.castShadow = true; G.sun.shadow.mapSize.set(2048, 2048); G.sun.shadow.bias = -0.0006; G.sun.shadow.normalBias = 0.03;
  Object.assign(G.sun.shadow.camera, { left: -21, right: 21, top: 21, bottom: -21, near: 1, far: 80 });
  G.scene.add(G.sun, G.sun.target);
  // Réserve fixe de lumières : en changer le nombre recompilerait les shaders.
  G.lights = []; for (let i = 0; i < 5; i++) { const l = new THREE.PointLight(0xffa040, 0, 13, 1.6); G.scene.add(l); G.lights.push(l); }
  G.flashes = []; for (let i = 0; i < 2; i++) { const l = new THREE.PointLight(0xffffff, 0, 12, 1.5); l.userData.t = 0; G.scene.add(l); G.flashes.push(l); }
  G.heroLight = new THREE.PointLight(0x8fe8ff, 5, 9, 1.4); G.scene.add(G.heroLight);
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
  G.composer = new EffectComposer(r, rt);
  G.composer.addPass(new RenderPass(G.scene, G.camera));
  G.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.55, 0.5, 0.92); G.composer.addPass(G.bloom);
  G.final = new ShaderPass(FinalShader); G.composer.addPass(G.final);
  G.hurt = 0; G.wave = 0;
  addEventListener('resize', resize); resize();
}
export function setQuality(q) { G.quality = q; G.bloom.enabled = q > 0; G.sun.shadow.mapSize.setScalar(q > 1 ? 2048 : 1024); if (G.sun.shadow.map) { G.sun.shadow.map.dispose(); G.sun.shadow.map = null; } resize(); }
export function resize() {
  const w = innerWidth || 1280, h = innerHeight || 720, pr = Math.min(devicePixelRatio || 1, [0.7, 1, 1.75][G.quality]);
  G.renderer.setPixelRatio(pr); G.renderer.setSize(w, h, false); G.composer.setPixelRatio(pr); G.composer.setSize(w, h);
  G.camera.aspect = w / h; G.camera.updateProjectionMatrix(); gfxRes.value.set(w * pr, h * pr); G.w = w; G.h = h;
}

export const CAM_DIR = new THREE.Vector3(1, 1.42, 1).normalize();
export function snapCam(x, z) { G.camPos.set(x, 0, z); }
export function addShake(s) { G.shake = Math.min(1.2, Math.max(G.shake, s)); }
export function flash(x, z, color, power = 40, y = 1.5) {
  const l = G.flashes.reduce((a, b) => (a.userData.t < b.userData.t ? a : b));
  l.position.set(x, y, z); l.color.set(color); l.userData.t = 1; l.userData.p = power;
}
export function updateCam(dt, tx, tz, shakeScale = 1) {
  G.camPos.x = damp(G.camPos.x, tx, 6, dt); G.camPos.z = damp(G.camPos.z, tz, 6, dt);
  G.camZoom = damp(G.camZoom, G.zoomTarget, 3, dt);
  const aspectFix = clamp(1.7 / G.camera.aspect, 1, 1.7), d = 30.5 * G.camZoom * Math.sqrt(aspectFix);
  G.shake = Math.max(0, G.shake - dt * 2.6); const s = G.shake * G.shake * 0.7 * shakeScale;
  const ox = rand(-s, s), oz = rand(-s, s);
  G.camera.position.set(G.camPos.x + CAM_DIR.x * d + ox, CAM_DIR.y * d + rand(-s, s), G.camPos.z + CAM_DIR.z * d + oz);
  G.camera.lookAt(G.camPos.x + ox, 0.8, G.camPos.z + oz);
  G.sun.target.position.set(G.camPos.x, 0, G.camPos.z);
  G.sun.position.set(G.camPos.x - 5, 25, G.camPos.z + 13);
  for (const l of G.flashes) { l.userData.t = Math.max(0, l.userData.t - dt * 4); l.intensity = l.userData.t ** 2 * (l.userData.p || 0); }
  G.hurt = Math.max(0, G.hurt - dt * 1.8); G.wave = Math.max(0, G.wave - dt * 1.5);
}
const _v = new THREE.Vector3();
export function project(x, y, z) { _v.set(x, y, z).project(G.camera); return { x: (_v.x * .5 + .5) * G.w, y: (-_v.y * .5 + .5) * G.h, vis: _v.z < 1 }; }
const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.8), hit = new THREE.Vector3();
export function groundAt(nx, ny) { ray.setFromCamera({ x: nx, y: ny }, G.camera); return ray.ray.intersectPlane(plane, hit) || hit; }

export function render(dt) {
  G.time += dt; const u = G.final.uniforms; u.uT.value = G.time % 100; u.uHurt.value = G.hurt; u.uWave.value = G.wave;
  G.renderer.info.reset(); G.composer.render(dt);
}

// ---------------------------------------------------------------- géométrie
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _n3 = new THREE.Matrix3(), _c = new THREE.Color();
const cache = new Map();
const cached = (k, f) => { if (!cache.has(k)) cache.set(k, prep(f())); return cache.get(k); };
function prep(g) {
  if (g.index) g = g.toNonIndexed();
  const p = g.attributes.position.array, n = g.attributes.normal.array, map = new Map(), on = new Float32Array(n.length);
  const key = i => Math.round(p[i] * 500) + ',' + Math.round(p[i + 1] * 500) + ',' + Math.round(p[i + 2] * 500);
  for (let i = 0; i < p.length; i += 3) { const k = key(i); let a = map.get(k); if (!a) map.set(k, a = [0, 0, 0]); a[0] += n[i]; a[1] += n[i + 1]; a[2] += n[i + 2]; }
  for (let i = 0; i < p.length; i += 3) { const a = map.get(key(i)), l = Math.hypot(...a) || 1; on[i] = a[0] / l; on[i + 1] = a[1] / l; on[i + 2] = a[2] / l; }
  return { p, n, on };
}
export const S = {
  box: (w = 1, h = 1, d = 1) => cached(`b${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d)),
  cyl: (a = .5, b = .5, h = 1, s = 12, open = false) => cached(`c${a},${b},${h},${s},${open}`, () => new THREE.CylinderGeometry(a, b, h, s, 1, open)),
  cone: (r = .5, h = 1, s = 10) => cached(`k${r},${h},${s}`, () => new THREE.ConeGeometry(r, h, s)),
  sph: (r = .5, a = 14, b = 10) => cached(`s${r},${a},${b}`, () => new THREE.SphereGeometry(r, a, b)),
  dome: (r = .5, a = 14, b = 6) => cached(`d${r},${a}`, () => new THREE.SphereGeometry(r, a, b, 0, Math.PI * 2, 0, Math.PI / 2)),
  cap: (r = .2, h = .5, s = 10) => cached(`p${r},${h},${s}`, () => new THREE.CapsuleGeometry(r, h, 4, s)),
  tor: (r = .5, t = .1, a = 8, b = 20, arc = Math.PI * 2) => cached(`t${r},${t},${a},${b},${arc}`, () => new THREE.TorusGeometry(r, t, a, b, arc)),
  ico: (r = .5, d = 0) => cached(`i${r},${d}`, () => new THREE.IcosahedronGeometry(r, d)),
  lathe: (pts, s = 14) => cached('l' + pts.join() + s, () => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), s)),
  ext: (pts, d = .1, bev = 0) => cached('e' + pts.join() + d + bev, () => { const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1]))); const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: bev > 0, bevelSize: bev, bevelThickness: bev, bevelSegments: 1 }); g.translate(0, 0, -d / 2); return g; }),
};
// Assemble des primitives colorées en deux maillages : matière et lueur.
export class Build {
  constructor() { this.a = { p: [], n: [], o: [], c: [] }; this.g = { p: [], n: [], o: [], c: [] }; }
  add(geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx, glow = 0) {
    const t = glow ? this.g : this.a;
    _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz)); _n3.getNormalMatrix(_m);
    _c.set(color); const k = glow || 1, e = _m.elements, f = _n3.elements, { p, n, on } = geo, flip = sx * sy * sz < 0;
    for (let i0 = 0; i0 < p.length; i0 += 3) {
      let i = i0; if (flip) { const r = (i0 / 3) % 3; i = r === 1 ? i0 + 3 : r === 2 ? i0 - 3 : i0; }
      const X = p[i], Y = p[i + 1], Z = p[i + 2];
      t.p.push(e[0] * X + e[4] * Y + e[8] * Z + e[12], e[1] * X + e[5] * Y + e[9] * Z + e[13], e[2] * X + e[6] * Y + e[10] * Z + e[14]);
      for (const [src, dst] of [[n, t.n], [on, t.o]]) { const a = src[i], b = src[i + 1], c = src[i + 2]; let u = f[0] * a + f[3] * b + f[6] * c, v = f[1] * a + f[4] * b + f[7] * c, w = f[2] * a + f[5] * b + f[8] * c; const l = Math.hypot(u, v, w) || 1; dst.push(u / l, v / l, w / l); }
      t.c.push(_c.r * k, _c.g * k, _c.b * k);
    }
    return this;
  }
  glow(geo, color, pow, ...r) { while (r.length < 9) r.push(r.length < 6 ? 0 : r.length === 6 ? 1 : r[6]); return this.add(geo, color, ...r, pow); }
  static geo(t) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(t.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(t.n, 3)); g.setAttribute('onormal', new THREE.Float32BufferAttribute(t.o, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(t.c, 3)); return g; }
  build(mat, { outline = INK, shadow = true, receive = true, glowMat: gm, glowInk } = {}) {
    const grp = new THREE.Group();
    if (this.a.p.length) { const geo = Build.geo(this.a), m = new THREE.Mesh(geo, mat); m.castShadow = shadow; m.receiveShadow = receive; grp.add(m); if (outline) { const o = new THREE.Mesh(geo, outline); o.userData.ink = true; grp.add(o); } }
    if (this.g.p.length) { const m = new THREE.Mesh(Build.geo(this.g), gm || GLOW); m.userData.glow = true; grp.add(m); if (glowInk) { const o = new THREE.Mesh(m.geometry, glowInk); o.userData.ink = true; grp.add(o); } }
    return grp;
  }
}
export const GLOW = glowMat();
export function dispose(obj) { obj.traverse(o => { if (o.geometry && !o.geometry.userData.keep) o.geometry.dispose(); if (o.material && o.material.userData?.own) o.material.dispose(); }); obj.removeFromParent(); }
