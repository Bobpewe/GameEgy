// Effets : particules, balayages, télégraphes, éclairs, nappes, chiffres de dégâts.
import * as THREE from 'three';
import { G, project, addShake, flash } from './gfx.js';
import { rand, TAU, clamp, el } from './core.js';

class Particles {
  constructor(n, additive) {
    this.n = n; this.i = 0; this.d = new Float32Array(n * 12); // vx vy vz life max size grav drag grow r0
    const g = this.g = new THREE.BufferGeometry(); this.p = new Float32Array(n * 3); this.c = new Float32Array(n * 4); this.s = new Float32Array(n * 2);
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('col', new THREE.BufferAttribute(this.c, 4)); g.setAttribute('sz', new THREE.BufferAttribute(this.s, 2));
    this.m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: { h: { value: 900 } },
      vertexShader: 'attribute vec4 col;attribute vec2 sz;varying vec4 c;varying float sh;uniform float h;void main(){c=col;sh=sz.y;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=sz.x*h*2.1/-p.z;}',
      fragmentShader: `varying vec4 c;varying float sh;void main(){vec2 u=gl_PointCoord*2.-1.;float a;if(sh<.5){a=1.-smoothstep(.1,1.,length(u));}else if(sh<1.5){a=1.-smoothstep(.55,.75,abs(u.x)+abs(u.y));}else{a=1.-smoothstep(.75,.9,length(u));}if(a<.01)discard;gl_FragColor=vec4(c.rgb*${additive ? '1.5' : '1.'},c.a*a);}` }));
    this.m.frustumCulled = false; this.m.renderOrder = additive ? 6 : 5;
  }
  emit(x, y, z, vx, vy, vz, life, size, col, o) {
    const i = this.i; this.i = (i + 1) % this.n; const j = i * 12, d = this.d; _c.set(col);
    this.p[i * 3] = x; this.p[i * 3 + 1] = y; this.p[i * 3 + 2] = z; d[j] = vx; d[j + 1] = vy; d[j + 2] = vz; d[j + 3] = d[j + 4] = life; d[j + 5] = size; d[j + 6] = o.grav || 0; d[j + 7] = o.drag || 0; d[j + 8] = o.grow || 0; d[j + 9] = o.a ?? 1;
    this.c[i * 4] = _c.r; this.c[i * 4 + 1] = _c.g; this.c[i * 4 + 2] = _c.b; this.s[i * 2 + 1] = o.shape || 0;
  }
  update(dt) {
    const { d, p, c, s, n } = this;
    for (let i = 0; i < n; i++) { const j = i * 12; if (d[j + 3] <= 0) { if (s[i * 2]) { s[i * 2] = 0; c[i * 4 + 3] = 0; } continue; } d[j + 3] -= dt; const k = Math.max(0, d[j + 3] / d[j + 4]), f = Math.exp(-d[j + 7] * dt); d[j] *= f; d[j + 1] = d[j + 1] * f - d[j + 6] * dt; d[j + 2] *= f; p[i * 3] += d[j] * dt; p[i * 3 + 1] += d[j + 1] * dt; p[i * 3 + 2] += d[j + 2] * dt; if (p[i * 3 + 1] < .04 && d[j + 6] > 0) { p[i * 3 + 1] = .04; d[j + 1] *= -.35; } const g = d[j + 8]; s[i * 2] = d[j + 5] * (g ? 1 + (1 - k) * g : k ** .6); c[i * 4 + 3] = d[j + 9] * Math.min(1, k * 2.2); }
    this.m.material.uniforms.h.value = G.h * G.renderer.getPixelRatio(); for (const a of ['position', 'col', 'sz']) this.g.attributes[a].needsUpdate = true;
  }
}
const _c = new THREE.Color();
export const FX = { list: [], headless: false };
export function initFx() {
  FX.add = new Particles(2200, true); FX.norm = new Particles(900, false); FX.group = new THREE.Group(); FX.group.add(FX.add.m, FX.norm.m); G.scene.add(FX.group); FX.nums = document.getElementById('nums');
}
export function burst(x, y, z, col, n = 10, o = {}) {
  const sp = o.speed ?? 6, sys = o.dark ? FX.norm : FX.add;
  for (let i = 0; i < n; i++) { const a = o.ang !== undefined ? o.ang + rand(-1, 1) * (o.spread ?? .6) : rand(TAU), v = sp * rand(.35, 1), up = rand(o.up0 ?? 0, o.up ?? 5); sys.emit(x + rand(-.15, .15) * (o.r ?? 1), y + rand(-.1, .1), z + rand(-.15, .15) * (o.r ?? 1), Math.sin(a) * v, up, Math.cos(a) * v, rand(.5, 1) * (o.life ?? .5), rand(.6, 1) * (o.size ?? .22), Array.isArray(col) ? col[i % col.length] : col, { grav: o.grav ?? 10, drag: o.drag ?? 2.5, shape: o.shape ?? 1, grow: o.grow, a: o.a }); }
}
export const dust = (x, z, n = 6, col = 0xc8a878, sp = 2) => burst(x, .15, z, col, n, { speed: sp, up: 1, grav: -.4, drag: 3, size: .5, shape: 0, dark: true, grow: 1.4, life: .6, a: .32 });
export const spark = (x, y, z, col, o = {}) => (o.dark ? FX.norm : FX.add).emit(x, y, z, o.vx || 0, o.vy || 0, o.vz || 0, o.life || .5, o.size || .2, col, o);

const addFx = (obj, life, up, end) => { obj.userData.fx = 1; FX.group.add(obj); const f = { obj, t: 0, life, up, end, dead: false }; FX.list.push(f); return f; };
export function updateFx(dt) {
  FX.add.update(dt); FX.norm.update(dt);
  for (let i = FX.list.length - 1; i >= 0; i--) { const f = FX.list[i]; f.t += dt; if (f.dead || f.t >= f.life) { FX.list.splice(i, 1); f.obj.removeFromParent(); f.obj.material?.dispose(); if (!f.obj.geometry?.userData.keep) f.obj.geometry?.dispose(); f.end?.(); continue; } f.up?.(clamp(f.t / f.life), f, dt); }
  for (const n of nums) if (n.t > 0) { n.t -= dt; n.y += n.vy * dt; n.vy *= Math.exp(-3 * dt); const p = project(n.x, n.y, n.z), k = clamp(n.t / .3); if (n.t <= 0) { n.e.style.opacity = 0; } else { n.e.style.transform = `translate(${p.x | 0}px,${p.y | 0}px) translate(-50%,-50%) scale(${(1 + Math.max(0, n.t - n.m + .12) * 5).toFixed(2)})`; n.e.style.opacity = k; } }
}
export function clearFx() { for (const f of FX.list) { f.obj.removeFromParent(); f.obj.material?.dispose(); } FX.list.length = 0; for (const n of nums) { n.t = 0; n.e.style.opacity = 0; } }

const nums = []; let ni = 0;
export function num(x, y, z, txt, cls = '') {
  if (!FX.nums || FX.headless) return; if (nums.length < 36) { const e = el('div', 'num'); FX.nums.append(e); nums.push({ e, t: 0 }); } const n = nums[ni = (ni + 1) % nums.length];
  Object.assign(n, { x: x + rand(-.4, .4), y, z: z + rand(-.4, .4), t: .75, m: .75, vy: 4.5 }); n.e.className = 'num ' + cls; n.e.textContent = txt;
}

// --- plans au sol
const QUAD = new THREE.PlaneGeometry(1, 1); QUAD.rotateX(-Math.PI / 2); QUAD.userData.keep = true;
const vs = 'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const shMat = (fs, u, add) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, side: THREE.DoubleSide, uniforms: u, vertexShader: vs, fragmentShader: 'varying vec2 v;uniform float t;uniform vec3 c;' + fs, polygonOffset: true, polygonOffsetFactor: -2 });
const NOISE = 'float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.2)))*43758.5);}float n(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}';

// Balayage d'arme : croissant lumineux.
const slashFS = NOISE + `uniform float arc,dir,inn;void main(){float r=length(v),a=atan(v.x,v.y)*dir;float k=(a+arc*.5)/arc;if(r>1.||r<inn*.6||k<0.||k>1.)discard;
 float head=t*1.7;float tail=max(0.,t*1.9-.75);float m=smoothstep(tail,tail+.45,k)*(1.-smoothstep(head-.03,head,k));float rr=(r-inn)/(1.-inn);float th=mix(.15,1.,sin(k*3.14));float e=smoothstep(1.-th,1.-th*.35,rr)*(1.-smoothstep(.94,1.,rr));
 float st=n(vec2(r*26.,k*4.))*.5+.6;float w=smoothstep(.72,.97,rr);vec3 col=mix(c*1.5,vec3(2.2),w*w);gl_FragColor=vec4(col*st,m*e*(1.-t*t));}`;
export function slash(x, z, ang, o = {}) {
  const r = o.r ?? 2.4, m = shMat(slashFS, { t: { value: 0 }, c: { value: new THREE.Color(o.color ?? 0x7ff4ff) }, arc: { value: o.arc ?? 2.4 }, dir: { value: o.dir ?? 1 }, inn: { value: o.inn ?? .35 } }, true), q = new THREE.Mesh(QUAD, m);
  q.scale.set(r * 2, 1, r * 2); q.position.set(x, o.y ?? .95, z); q.rotation.set(0, ang + Math.PI, 0); q.renderOrder = 7; if (o.tilt) q.rotateZ(o.tilt); if (o.vert) { q.rotation.set(0, ang + Math.PI / 2, 0); q.rotateX(0); q.rotateZ(-Math.PI / 2); }
  return addFx(q, o.life ?? .24, k => { m.uniforms.t.value = k; });
}
// Télégraphe : cercle, cône ou couloir qui se remplit avant l'impact.
const teleFS = `uniform float kind,arc,asp;void main(){float d,f;if(kind<.5){d=length(v);f=d;if(d>1.)discard;}else if(kind<1.5){d=length(v);float a=abs(atan(v.x,v.y));if(d>1.||a>arc*.5)discard;f=d;d=max(d,1.-(arc*.5-a)*d*.9);}else{f=v.y*.5+.5;vec2 e=1.-abs(v);d=1.-min(e.x*asp,e.y);}
 float edge=smoothstep(.93,.97,d);float fill=step(f,t);float a=.16+fill*.26+edge*.85+smoothstep(.06,.0,abs(f-t))*.5;gl_FragColor=vec4(mix(c,vec3(1.,.95,.8),edge*.35+smoothstep(.05,.0,abs(f-t))*.4),a*min(1.,t*8.+.35));}`;
export function tele(kind, o) {
  const m = shMat(teleFS, { t: { value: 0 }, c: { value: new THREE.Color(o.color ?? 0xff2a1a) }, kind: { value: { circle: 0, cone: 1, rect: 2 }[kind] }, arc: { value: o.arc ?? 1 }, asp: { value: kind === 'rect' ? o.w / o.len : 1 } }), q = new THREE.Mesh(QUAD, m);
  const place = (x, z, ang = 0) => { if (kind === 'rect') { q.scale.set(o.w, 1, o.len); q.position.set(x + Math.sin(ang) * o.len / 2, .05, z + Math.cos(ang) * o.len / 2); } else { q.scale.set(o.r * 2, 1, o.r * 2); q.position.set(x, .05, z); } q.rotation.y = ang + Math.PI; };
  place(o.x, o.z, o.ang); q.renderOrder = 2; const f = addFx(q, o.dur, k => { m.uniforms.t.value = k; }); f.place = place; return f;
}
export function ring(x, z, r, col, o = {}) {
  const m = shMat('uniform float w;void main(){float d=length(v);float a=smoothstep(t-w,t,d)*(1.-smoothstep(t,t+.03,d));if(d>1.)discard;gl_FragColor=vec4(c*1.6,a*(1.-t));}', { t: { value: 0 }, c: { value: new THREE.Color(col) }, w: { value: o.w ?? .35 } }, true), q = new THREE.Mesh(QUAD, m); q.scale.set(r * 2.1, 1, r * 2.1); q.position.set(x, o.y ?? .12, z); q.renderOrder = 4; return addFx(q, o.life ?? .4, k => { m.uniforms.t.value = 1 - (1 - k) ** 2.2; });
}
export function zone(x, z, r, col, life, o = {}) {
  const m = shMat(NOISE + `uniform float op;uniform vec3 c2;void main(){float d=length(v);float a=atan(v.y,v.x);float s=n(vec2(d*5.-t*1.6,a*2.+t*.6+d*3.))*.6+n(v*6.+t)*.5;float e=smoothstep(1.,.86,d+s*.1);float ed=smoothstep(.72,.95,d+s*.1);gl_FragColor=vec4(mix(c,c2,ed*.8+s*.35),e*(.32+s*.35+ed*.45)*op);}`, { t: { value: rand(10) }, c: { value: new THREE.Color(col) }, c2: { value: new THREE.Color(o.col2 ?? 0xffffff) }, op: { value: 0 } }), q = new THREE.Mesh(QUAD, m); q.scale.set(r * 2, 1, r * 2); q.position.set(x, .045, z); q.renderOrder = 1;
  return addFx(q, life, (k, f, dt) => { m.uniforms.t.value += dt; m.uniforms.op.value = Math.min(1, f.t * 6, (life - f.t) * 3) * (o.op ?? 1); });
}
export function bolt(ax, ay, az, bx, by, bz, col = 0xb9a0ff, w = .11, life = .2) {
  const n = 9, pts = []; for (let i = 0; i <= n; i++) { const k = i / n, j = i && i < n ? .38 : 0; pts.push([ax + (bx - ax) * k + rand(-j, j), ay + (by - ay) * k + rand(-j, j), az + (bz - az) * k + rand(-j, j)]); }
  const p = []; for (let i = 0; i < n; i++) { const [a, b] = [pts[i], pts[i + 1]], wa = w * (1 - i / n * .5), q = [[a, -1], [a, 1], [b, 1], [a, -1], [b, 1], [b, -1]]; for (const [v, s] of q) p.push(v[0] + s * wa * .7, v[1], v[2] - s * wa * .7); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(2.6), transparent: true, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }), q = new THREE.Mesh(g, m); q.renderOrder = 8; q.frustumCulled = false; return addFx(q, life, k => { m.opacity = 1 - k; });
}
export function beam(o) { // rayon continu au sol (longueur, largeur, couleur)
  const m = shMat(NOISE + 'void main(){float s=n(vec2(v.x*3.,v.y*9.-t*14.));float a=1.-abs(v.x);float core=smoothstep(.45,.8,a+s*.12);gl_FragColor=vec4(mix(c*1.1,vec3(1.35),core*.75),smoothstep(0.,.5,a)*(.35+s*.4)+core*.45);}', { t: { value: 0 }, c: { value: new THREE.Color(o.color) } }, true), q = new THREE.Mesh(QUAD, m); q.renderOrder = 7; const f = addFx(q, o.dur, (k, f, dt) => { m.uniforms.t.value += dt; }); f.place = (x, z, ang, len, w) => { q.scale.set(w, 1, len); q.position.set(x + Math.sin(ang) * len / 2, o.y ?? .9, z + Math.cos(ang) * len / 2); q.rotation.y = ang + Math.PI; }; return f;
}
export function boom(x, z, r, col, col2 = 0xffffff, o = {}) { ring(x, z, r, col, { life: .45 }); burst(x, .6, z, [col, col2], o.n ?? 26, { speed: r * 3.4, up: 7, size: .32, life: .6 }); dust(x, z, 7, o.dust ?? 0x3a2a40, r * 1.5); flash(x, z, col, o.power ?? 45); addShake(o.shake ?? .4); }
export function afterimage(rig, col) { // silhouette d'esquive
  const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(1.1), transparent: true, opacity: .42, depthWrite: false, blending: THREE.AdditiveBlending }); rig.root.updateWorldMatrix(true, true);
  rig.root.traverse(o => { if (o.isMesh && !o.userData.ink && !o.userData.glow) { const c = new THREE.Mesh(o.geometry, m); c.matrixAutoUpdate = false; c.matrix.copy(o.matrixWorld); g.add(c); } }); g.renderOrder = 3; g.material = m; addFx(g, .3, k => { m.opacity = .42 * (1 - k); });
}
