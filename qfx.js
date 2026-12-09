// ===== three.quarks textured particle layer (MIT, github.com/Alchemist0823/three.quarks) =====
import * as THREE from 'three';
import * as Q from 'three.quarks';
const { ParticleSystem, ConstantValue, IntervalValue, ConstantColor, Gradient, ColorOverLife, SizeOverLife, PiecewiseBezier, Bezier, RotationOverLife, ApplyForce, OrbitOverLife, RenderMode, SphereEmitter, ConeEmitter, CircleEmitter, PointEmitter, Vector3: V3, Vector4: V4 } = Q;
const V = '?v=12';
let BR = null, scene = null, ground = () => 0;
const TL = new THREE.TextureLoader(), TEX = {}, MAT = {};
const tex = n => TEX[n] || (TEX[n] = TL.load('fx_' + n + '.webp' + V));
function mat(n, add = true) { const k = n + add; return MAT[k] || (MAT[k] = new THREE.MeshBasicMaterial({ map: tex(n), blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, transparent: true, depthWrite: false, side: THREE.DoubleSide })); }
const A = (pts) => new Gradient([[new V3(1, 1, 1), 0], [new V3(1, 1, 1), 1]], pts);
const FADE = A([[0, 0], [1, .12], [1, .55], [0, 1]]), FADE2 = A([[1, 0], [1, .5], [0, 1]]), PUFF = A([[0, 0], [.32, .2], [0, 1]]);
const SHRINK = new PiecewiseBezier([[new Bezier(1, .9, .5, 0), 0]]), GROW = new PiecewiseBezier([[new Bezier(.3, .7, .95, 1), 0]]), POP = new PiecewiseBezier([[new Bezier(.2, 1, 1, .6), 0]]);
const burst = n => [{ time: 0, count: new ConstantValue(n), cycle: 1, interval: .01, probability: 1 }];
const T = {
  flame: () => ({ duration: .3, startLife: new IntervalValue(.45, .85), startSpeed: new IntervalValue(1.5, 4.5), startSize: new IntervalValue(.7, 1.6), shape: new SphereEmitter({ radius: .3 }), material: mat('flame_02'), emissionBursts: burst(28), beh: [new ColorOverLife(FADE), new SizeOverLife(GROW), new RotationOverLife(new IntervalValue(-2, 2)), new ApplyForce(new V3(0, 1, 0), new ConstantValue(3))], max: 120 }),
  spark: () => ({ duration: .2, startLife: new IntervalValue(.35, .8), startSpeed: new IntervalValue(5, 10), startSize: new IntervalValue(.07, .16), shape: new SphereEmitter({ radius: .15 }), material: mat('spark_04'), renderMode: RenderMode.StretchedBillBoard, speedFactor: .09, emissionBursts: burst(36), beh: [new ColorOverLife(FADE2), new ApplyForce(new V3(0, -1, 0), new ConstantValue(11))], max: 140 }),
  smoke: () => ({ duration: .3, startLife: new IntervalValue(1.1, 1.7), startSpeed: new IntervalValue(.4, 1.3), startSize: new IntervalValue(1.2, 2.2), shape: new SphereEmitter({ radius: .5 }), material: mat('smoke_04', false), emissionBursts: burst(9), beh: [new ColorOverLife(PUFF), new SizeOverLife(GROW), new RotationOverLife(new IntervalValue(-.6, .6)), new ApplyForce(new V3(0, 1, 0), new ConstantValue(1.4))], max: 40 }),
  star: () => ({ duration: .2, startLife: new IntervalValue(.5, 1), startSpeed: new IntervalValue(3, 7), startSize: new IntervalValue(.3, .7), shape: new SphereEmitter({ radius: .2 }), material: mat('star_06'), emissionBursts: burst(26), beh: [new ColorOverLife(FADE2), new SizeOverLife(SHRINK), new RotationOverLife(new IntervalValue(-4, 4)), new ApplyForce(new V3(0, -1, 0), new ConstantValue(3))], max: 120 }),
  rise: () => ({ duration: 1, startLife: new IntervalValue(.8, 1.4), startSpeed: new IntervalValue(1.2, 2.6), startSize: new IntervalValue(.25, .5), shape: new CircleEmitter({ radius: 1.4, thickness: .7 }), rot: -Math.PI / 2, material: mat('star_08'), emissionOverTime: new ConstantValue(46), beh: [new ColorOverLife(FADE), new SizeOverLife(SHRINK), new RotationOverLife(new IntervalValue(-2, 2))], max: 120 }),
  swirl: () => ({ duration: 2.6, startLife: new IntervalValue(.8, 1.3), startSpeed: new IntervalValue(-2.5, -1.2), startSize: new IntervalValue(.5, 1), shape: new CircleEmitter({ radius: 3, thickness: .4 }), rot: -Math.PI / 2, material: mat('twirl_02'), emissionOverTime: new ConstantValue(40), beh: [new ColorOverLife(FADE), new SizeOverLife(SHRINK), new OrbitOverLife(new ConstantValue(4), new V3(0, 0, 1)), new RotationOverLife(new ConstantValue(-5))], max: 160 }),
  flare: () => ({ duration: .1, startLife: new ConstantValue(.32), startSpeed: new ConstantValue(0), startSize: new ConstantValue(3), shape: new PointEmitter(), material: mat('flare_01'), emissionBursts: burst(1), beh: [new ColorOverLife(FADE2), new SizeOverLife(POP)], max: 4 }),
  embers: () => ({ duration: 4, startLife: new IntervalValue(.6, 1.1), startSpeed: new IntervalValue(1.5, 3.5), startSize: new IntervalValue(.4, .9), shape: new CircleEmitter({ radius: 2, thickness: 1 }), rot: -Math.PI / 2, material: mat('flame_02'), emissionOverTime: new ConstantValue(34), beh: [new ColorOverLife(FADE), new SizeOverLife(SHRINK), new RotationOverLife(new IntervalValue(-2, 2))], max: 160 }),
  hit: () => ({ duration: .1, startLife: new IntervalValue(.18, .35), startSpeed: new IntervalValue(3, 6), startSize: new IntervalValue(.06, .12), shape: new SphereEmitter({ radius: .05 }), material: mat('spark_04'), renderMode: RenderMode.StretchedBillBoard, speedFactor: .07, emissionBursts: burst(9), beh: [new ColorOverLife(FADE2)], max: 30 }),
  hitstar: () => ({ duration: .1, startLife: new ConstantValue(.22), startSpeed: new ConstantValue(0), startSize: new IntervalValue(.8, 1.1), shape: new PointEmitter(), material: mat('star_04'), emissionBursts: burst(1), beh: [new ColorOverLife(FADE2), new SizeOverLife(POP), new RotationOverLife(new ConstantValue(6))], max: 3 }),
};
const POOL = {}, SIZE = { hit: 10, hitstar: 10, flare: 6, spark: 6, star: 6, flame: 4, smoke: 4, rise: 4, swirl: 2, embers: 3 };
function make(k) {
  const o = T[k](), p = new ParticleSystem({ duration: o.duration, looping: false, worldSpace: true, maxParticle: o.max, startLife: o.startLife, startSpeed: o.startSpeed, startSize: o.startSize, startRotation: new IntervalValue(0, 6.28), startColor: new ConstantColor(new V4(1, 1, 1, 1)), shape: o.shape, material: o.material, renderMode: o.renderMode ?? RenderMode.BillBoard, speedFactor: o.speedFactor, emissionOverTime: o.emissionOverTime || new ConstantValue(0), emissionBursts: o.emissionBursts || [] });
  o.beh.forEach(b => p.addBehavior(b)); p.emitter.userData.rot = o.rot || 0; p.emitter.rotation.x = o.rot || 0; scene.add(p.emitter); BR.addSystem(p); p.pause(); return p;
}
function get(k) { const pool = POOL[k] || (POOL[k] = { i: 0, list: [] }); const n = SIZE[k] || 4; if (pool.list.length < n) { const p = make(k); pool.list.push(p); return p; } const p = pool.list[pool.i]; pool.i = (pool.i + 1) % n; return p; }
const _c = new THREE.Color();
// x,y logic coords; o: { col, s (scale), h (height above ground), dur }
export function qfx(k, x, y, o = {}) {
  if (!BR || !T[k]) return;
  try {
    const p = get(k); _c.set(o.col ?? 0xffffff); const b = o.bright ?? 1.6;
    p.startColor = new ConstantColor(new V4(_c.r * b, _c.g * b, _c.b * b, 1));
    if (o.dur) p.duration = o.dur;
    p.emitter.position.set(2 * x, ground(x, y) + (o.h ?? .4), 2 * y); p.emitter.scale.setScalar(o.s || 1); p.emitter.updateMatrixWorld(true);
    p.restart(); p.play();
  } catch (e) { console.warn('qfx', k, e); }
}
export function qInit(s, groundFn) { scene = s; if (groundFn) ground = groundFn; BR = new Q.BatchedRenderer(); BR.renderOrder = 9; scene.add(BR); }
export function qGround(fn) { ground = fn; }
export function qUpdate(dt) { if (BR) BR.update(Math.min(dt, .05)); }
export const qReady = () => !!BR;
