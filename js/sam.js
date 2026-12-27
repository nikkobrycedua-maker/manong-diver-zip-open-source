// Unsinkable Sam in the game: where he waits, how the sonar finds him, how he is rescued, and that he stays with you from then on.
// He belongs to the small submarine only. Once he is on board he is on board: there is never a second Sam, and he stays until the game starts over.
import { T, U, lerp, clamp, smooth, lite } from './geo.js';
import { Wreckage, RAFT } from './raft.js';

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
export const RANGE = 620, REACH = 14; // how far the sonar hears the planks, and from how far away you can start the rescue
const a = V(), b = V(), d = V();

export class Sam {
  // o: what he needs from the game. P: you. cam. sub(): the submarine you came with. cab(), crew(). out(), into(): through the hatch. say, hint, hears. white: the white sheet over the picture. sound(name, options, place). found(), saved(): for the logbook
  constructor(o) { this.o = o; this.sea = new Wreckage(o.scene); this.state = 'sea'; this.ready = false; this.failed = false; this.near = 1e9; this.echo = null; this.stage = 0; this.k = 0; this.t = 0; this.w = 0; this.phase = ''; this.met = false; this.fresh = 0; }
  // built piece by piece while the game loads. rest(): lets the picture move on in between
  load(rest = () => Promise.resolve()) {
    return (this.loading ||= (async () => {
      const [{ Cat, ID, OFF }, { Alive }, { Castaway }, { Home }, { Rescue }] = await Promise.all([import('./cat.js'), import('./catalive.js'), import('./castaway.js'), import('./samhome.js'), import('./rescue.js')]); this.ID = ID; void OFF; await rest();
      for (const k of this.sea.make()) { void k; await rest(); } this.inside = { value: 0 }; this.cat = new Cat({ lite, px: U.px, air: (s) => { this.o.air(s); this.o.room(s, this.inside); } }); await rest();
      this.a = new Alive(this.cat, 'raft'); this.box = new T.Group(); this.box.add(this.cat.root); this.a.onstep = (k, v) => this.sound(v > 0.5 ? 'run' : 'step', { v: 0.05 + 0.10 * clamp(v) }); this.cw = new Castaway(this.a, this.sea, (n, x) => this.heard(n, x)); this.home = new Home(this); this.shade(); this.film = new Rescue(this); await rest(); this.toRaft(); this.ready = true; await rest(); return this;
    })().catch((e) => { this.failed = true; console.info('Without Sam:', e?.stack || e); }));
  }
  shade() { // a soft shadow right under him, where the sun's own shadow is too coarse
    const x = document.createElement('canvas'); x.width = x.height = 64; const g = x.getContext('2d'), r = g.createRadialGradient(32, 32, 2, 32, 32, 31); r.addColorStop(0, 'rgba(0,0,0,.75)'); r.addColorStop(0.5, 'rgba(0,0,0,.36)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64);
    const m = new T.MeshBasicMaterial({ map: new T.CanvasTexture(x), transparent: true, depthWrite: false, fog: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 }), P = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2); this.dark = [0, 1, 2, 3, 4, 5].map((i) => { const o = new T.Mesh(P, i ? m : (this.darkM = m.clone())); o.renderOrder = 1; this.box.add(o); return o; }); this.darkP = m;
  }
  shadows() { const { a: A, cat } = this, w = cat.wp, up = clamp(A.hop * 3); this.dark[0].visible = !this.held; const s = Math.sin(A.yaw), k = Math.cos(A.yaw), put = (o, x, y, z, sx, sz, yaw) => { o.position.set(A.at.x + x * k + z * s, 0.0035, A.at.z - x * s + z * k); o.scale.set(sx, 1, sz); o.rotation.y = yaw; }; const H = w[this.ID.hips], C = w[this.ID.chest]; put(this.dark[0], (H.x + C.x) / 2, 0, (H.z + C.z) / 2, 0.21, 0.36 + 0.3 * Math.abs(C.z - H.z), A.yaw + Math.atan2(C.x - H.x, C.z - H.z)); this.darkM.opacity = 0.9 * smooth(0.30, 0.06, Math.min(H.y, C.y)) * (1 - 0.7 * up); ['wristL', 'wristR', 'btoeL', 'btoeR'].forEach((n, i) => { const o = this.dark[i + 1], p = w[this.ID[n]]; o.visible = !this.held && p.y + A.hop < 0.09; if (o.visible) { put(o, p.x, 0, p.z + 0.01, 0.075, 0.085, A.yaw); } }); this.dark[5].visible = false; }

  /* ---------- where he is ---------- */
  move(parent, x, y, z) { if (this.box.parent !== parent) parent.add(this.box); this.box.position.set(x, y, z); this.box.quaternion.identity(); }
  toRaft() { this.film?.stop(); this.o.purr(0, this.sea.p); this.state = 'sea'; this.inside.value = 0; this.phase = ''; this.held = false; this.sea.body.load.m = 4.6; this.move(this.sea.raft, 0, RAFT.top, 0); this.a.free3 = null; this.a.purrTo = 0; this.a.rub = this.a.quiver = 0; this.a.breath.deep = 1.2; this.a.snap('raft', 0.02, 0, Math.PI / 2); this.cat.u.uSoak.value = 1; this.cat.band.visible = this.cat.tag.visible = false; this.cw.stop = false; this.cw.start('idle'); this.echo = null; this.stage = 0; }
  reset() { this.w = 0; this.o.white.style.opacity = 0; if (this.ready) { this.home.clear(); this.toRaft(); } this.met = false; this.echo = null; this.stage = 0; } // the game starts over
  get aboard() { return this.state === 'cabin'; }
  get busy() { return this.state === 'rescue'; } // for these few seconds he leads you
  get top() { return this.ready && this.on && this.state !== 'cabin' && this.near < 75 ? 0.34 : (this.o.lid?.() ?? -2.5); } // how high the submarine can come up: near the planks its window rises out of the water

  /* ---------- the sonar ---------- */
  // every sonar pulse asks: is there an echo? Far away it is weak and its place is rough. Every new pulse makes it better
  ping() {
    if (!this.ready || !this.on || this.state !== 'sea') return false; const P = this.o.P.pos, r = this.sea.p, far = Math.hypot(P.x - r.x, P.z - r.z); if (far > RANGE) { this.lose(); return false; }
    const k = clamp(1 - far / RANGE), off = 62 * (1 - k) ** 1.6 * smooth(20, 120, far), w = Math.random() * 6.283, was = this.echo, n = (was?.n || 0) + 1, m = 1 / Math.min(4, n), tx = r.x + Math.cos(w) * off, tz = r.z + Math.sin(w) * off; this.echo = { x: was ? lerp(was.x, tx, m) : tx, z: was ? lerp(was.z, tz, m) : tz, n, k, t: this.t }; if (far < 60) { this.echo.x = r.x; this.echo.z = r.z; }
    const stage = far < 95 ? 3 : far < 250 ? 2 : 1, news = stage > this.stage; if (news) { this.stage = stage; this.o.contact(stage, far); } this.o.sound('echo', { v: 0.10 + 0.25 * k }, this.sea.p); return news;
  }
  lose() { if (this.echo) { this.echo = null; this.stage = 0; this.o.contact(0, 0); } }
  get contact() { const e = this.echo; return e && { x: e.x, y: -0.2, z: e.z, sure: true, k: e.k }; }

  /* ---------- the rescue ---------- */
  // what the E key would do now, or nothing
  offer(rig, deep) { if (!this.ready || !this.on || this.state !== 'sea' || this.phase || deep > 5.5) return null; const far = rig === 'sub' ? REACH : 5.5; return this.near < far ? ['RESCUE SAM', () => this.start(rig)] : null; }
  // the whole rescue is one movement, seen from outside: js/rescue.js
  start(rig) { if (rig === 'sub') { if (!this.o.out()) return; } this.state = 'rescue'; this.phase = 'rescue'; this.k = 0; this.w = 0; this.far = 1; this.o.light(false); this.film.start(rig); }
  guide(dt) { this.film.guide(dt); this.o.white.style.opacity = this.w ** 1.4; }
  watch(o) { this.cat.root.updateWorldMatrix(true, false); return o.copy(this.cat.wp[this.ID.head]).applyMatrix4(this.cat.root.matrixWorld); }
  head(o) { return this.watch(o); }
  // everything is white: now both of you are inside
  arrive() { const { a: A, cat } = this; this.held = false; this.k = 0; this.a.free3 = null; this.o.into(); this.state = 'cabin'; this.inside.value = 1; this.cat.band.visible = this.cat.tag.visible = true; this.home.arrive(this.o.sub()); A.shiver = 0.35; void cat; this.o.saved(); }

  /* ---------- sounds ---------- */
  sound(n, x = {}) { this.o.sound(n, x, this.watch(d)); }
  heard(n, x) { const v = clamp(1.15 - this.near / 60, 0, 1); if (v <= 0) return; const s = { cry: ['fear', { v: 0.95 }], mew: ['mew', { v: 0.55 }], gasp: null, shake: ['shake', { v: 0.5 }], shiver: ['shiver', { v: 0.8 }], wave: ['wave', { v: 0.35 * (x || 1) }] }[n]; if (s) this.sound(s[0], { ...s[1], v: s[1].v * v }); if (n === 'cry' && this.near < 45) this.o.hears('A frightened cat meows'); }

  /* ---------- every moment ---------- */
  // on: you are in the level of the small submarine. eye: where the camera is
  update(dt, t, on, eye, under) {
    this.t += dt; this.on = on && !this.failed; if (!this.ready) return; const P = this.o.P.pos; this.near = Math.hypot(P.x - this.sea.p.x, P.z - this.sea.p.z); if (this.fed) this.fed = false; else this.sea.update(dt, t, this.on, P); { const s = this.on && this.near < 280 && this.sea.ship; this.o.wreck(s && this.near < 40 ? (this.hearA ||= V()).copy(this.sea.p) : null, s ? (this.hearB ||= V()).copy(s.position).setY(3) : null, t); } const hide = !this.on; if (hide && this.state === 'rescue') { this.w = 0; this.o.white.style.opacity = 0; this.toRaft(); }
    if (this.state === 'cabin') { this.cat.root.visible = true; if (this.w > 0) { this.k += dt; this.w = 1 - smooth(0.55, 2.4, this.k); this.o.white.style.opacity = this.w ** 1.2; } this.home.update(dt, t, eye); return; }
    if (this.echo && (!this.on || this.t - this.echo.t > 26)) this.lose(); { const far = eye.distanceTo(this.sea.p); this.cat.root.visible = this.on && far < 110; this.cat.tune(far); } if (!this.on || this.near > 120) return;
    if (this.state !== 'rescue') { this.cw.near = this.near; if (this.near < 40) { this.box.updateWorldMatrix(true, false); this.box.worldToLocal(b.copy(P)); b.y = clamp(b.y, -0.3, 1.2); (this.eyeP ||= V()).copy(b); this.cw.see = this.eyeP; } else this.cw.see = null; this.cw.step(dt, t); if (!this.met && !under && this.near < 42) { this.met = true; this.o.found(); } }
    this.shadows();
  }
  // the submarine must not run over the planks
  block(p, sub) { if (!this.ready || !this.on || p.y < -7 || this.near > 9) return; const r = this.sea.p, R = sub ? this.o.wide?.() ?? 4.2 : 0.80, dx = p.x - r.x, dz = p.z - r.z, l = Math.hypot(dx, dz) || 1; if (l < R) { const k = (R - l) / l; p.x += dx * k; p.z += dz * k; } }
}
