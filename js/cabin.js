// Life inside the submarine: walking around, the pilot's seat, the two grips, and the animal monitor.
// Places are measured from the submarine: x to the pilot's left, y up, z to the front, in metres.
import { T, lerp, clamp, smooth, noise } from './geo.js';
import { DRIVE } from './drive.js';
import { SITS } from './sit.js';
import { STICKS, LEAN, SEATS } from './sub.js';
import { monitor, monitorMat } from './monitor.js';
import { glide } from './gait.js';
import * as snd from './sound.js';

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), damp = (k, dt) => 1 - Math.exp(-k * dt), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), ease = (t) => { t = clamp(t); return t * t * (3 - 2 * t); }, Y = V(0, 1, 0);
export const FLOOR = -0.98; const EYE = 1.6433, BACK = 0.179, HIPS = -0.06, SEAT = { x: 0, z: SEATS.wait + HIPS, yaw: 0 }, R = 0.22, SAT = 72, DOWN = 96; // HIPS: how far behind the middle of the seat his hips are. In the recording: SAT, he touches the seat; DOWN, he sits
export const CHAIR = [-0.36, 0.36, 0, 0]; // the seat, which moves on its rails
// things you can't walk through: from x to x, from z to z
export const SOLID = [CHAIR, [-1.5, -0.6, -0.78, 1], [0.6, 1.5, -0.78, 1], [-0.7, 0.7, 0.08, 1], [-2, -0.93, -1.80, -0.98], [-2, -1.0, -2.92, -1.80], [-2, -0.84, -5.4, -4.14], [0.90, 2, -1.84, -0.98], [0.90, 2, -3.22, -1.94], [0.95, 2, -5.4, -4.16], [-0.2, 0.2, -4.10, -3.97]];
// How he sits at the controls. The recording gives the small movements of a real driver; around them he sits upright in the middle of the seat, so that his tank goes into the open back,
// and both feet are side by side on the rests. BACKS: how far each part leans, in radians, plus is forward. FEET: where the ankles are, in metres from his hips and the floor, how far the toes are up and out
const BACKS = { hipsQ: -0.28, spine1Q: -0.22, spine2Q: -0.13, chestQ: -0.03, neckQ: 0, headQ: -0.05 }, FEET = { x: 0.165, y: 0.07, z: 0.56, up: 0.26, out: 0.10 };
const SEATED = ((K) => {
  const m = new T.Quaternion(), d = new T.Quaternion(), o = new T.Quaternion(), X1 = new T.Vector3(1, 0, 0), C = { ...K, yaw: K.yaw.map(() => 0), look: K.look.map(() => 0) }, my = K.hips.reduce((s, v) => s + v[1], 0) / K.n;
  for (const k in BACKS) { m.set(0, 0, 0, 0); for (const v of K[k]) { m.x += v[0]; m.y += v[1]; m.z += v[2]; m.w += v[3]; } m.normalize().invert(); o.setFromAxisAngle(X1, BACKS[k]); C[k] = K[k].map((v) => d.fromArray(v).normalize().premultiply(m).premultiply(o).toArray()); }
  C.hips = K.hips.map((v) => [v[0], v[1] - my + SITS.hips[96][1], v[2]]); for (const n of ['L', 'R']) { const g = n === 'L' ? 1 : -1, p = [g * FEET.x, 0, FEET.z], r = [0, 0, 0, 1]; C[n] = { ...K[n], toe: K[n].toe.map(() => 0), knee: K[n].knee.map(() => [g * 0.10, 1, 0.05]), foot: K[n].foot.map(() => p), footQ: K[n].footQ.map(() => r) }; }
  return C;
})(DRIVE);
// rest: 1, his feet are on the rests; 0, he holds them a little higher, while the seat slides
const feetOn = (rest, k) => { const up = FEET.up + 0.05 * (1 - rest), a = new T.Quaternion(), e = new T.Euler(0, 0, 0, 'YXZ'); for (const n of ['L', 'R']) { const g = n === 'L' ? 1 : -1, p = SEATED[n].foot[0]; p[0] = g * FEET.x / k; p[1] = (FEET.y + 0.055 * (1 - rest)) / k; p[2] = (FEET.z - 0.05 * (1 - rest)) / k; a.setFromEuler(e.set(-up, g * FEET.out, 0)).toArray(SEATED[n].footQ[0]); } };
const chair = (z) => { SEAT.z = z + HIPS; CHAIR[2] = z - 0.40; CHAIR[3] = z + 0.30; }; chair(SEATS.wait);
export const SCREEN = V(-1.235, 0.40, -2.36), LADDER = V(0, 0, -4.02), FOOT = V(0, 0, -3.70), HOME = V(0, 0, -3.70); // FOOT: where he stands at the foot of the ladder. HOME: where he comes in with Sam in his arms
// how far he can walk in here, and the doorways between rooms, if there are any. exit, room and air: fleet.js has its own for the big submarine
export const HULL = { wide: () => 1.08, back: -4.92, front: -0.12, doors: [], exit: null, room: null, air: null };

// door: the way out. door.no() says why he can't go out now, or ''; door.out() puts him in the water; door.way() is 'in' or 'out' while the picture is white
export function cabinLife({ h, sub, cam, P, say, touch, openPage, scene, door = null }) {
  const U = h.userData, D = sub.userData, a = V(), b = V(), c = V(), q = new T.Quaternion(), q2 = new T.Quaternion(), e = new T.Euler(0, 0, 0, 'YXZ'); void scene; void say;
  const sitK = U.legK / SITS.leg;
  const push = { v: { x: 0, z: 0 }, a: { x: 0, z: 0 } }; const S = { mode: 'drive', t: 0, f: 0, x: 0, z: 0, yaw: 0, vy: 0, look: 0, pitch: -0.12, vx: 0, vz: 0, k: 0, wD: 1, way: [], after: null, bow: 0, wT: 0, eye: V(), grab: 1, hint: 0, sw: [0, 0], slide: 1, busy: 0, stick: { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 } };
  const hand = () => ({ p: V(), f: V(), n: V(), pole: V(), aim: null, w: 0, curl: 0.4, wrist: false }), H = { L: hand(), R: hand() }, inv = new T.Matrix4(), feel = { L: 0, R: 0 };
  const place = (v, o) => o.copy(v).applyMatrix4(sub.matrixWorld), turned = (x, y, z, o) => o.set(x, y, z).normalize().applyQuaternion(sub.quaternion);
  const seatAt = () => { const z = lerp(SEATS.wait, SEATS.drive, ease(S.slide)); chair(z); if (D.seat) D.seat.position.z = z; };

  /* ---------- the hands on the two grips ---------- */
  const yInv = new T.Matrix4(), tp = V(), TOP = V(0, 0.236, 0.006), LOW = V(0, 0.085, 0), ab = V();
  const rod = (p) => { tp.copy(p).applyMatrix4(inv); ab.subVectors(LOW, TOP); const u = clamp(b.subVectors(tp, TOP).dot(ab) / ab.lengthSq()); return tp.distanceTo(b.copy(TOP).addScaledVector(ab, u)) - 0.0185; }, near = { L: (p) => { inv.copy(invs.L); return rod(p); }, R: (p) => { inv.copy(invs.R); return rod(p); } }, invs = { L: new T.Matrix4(), R: new T.Matrix4() };
  function hold(dt, w, reach) { // each hand closes around its own grip and goes where the grip goes
    for (const s of ['L', 'R']) {
      const o = D.sticks[s === 'L' ? 0 : 1], g = s === 'L' ? 1 : -1, r = H[s]; o.updateWorldMatrix(true, false); invs[s].copy(yInv.copy(o.matrixWorld).invert()).multiply(U.H.matrixWorld); o.getWorldQuaternion(q); r.p.set(0, 0.162, -0.004).applyMatrix4(o.matrixWorld); (r.aim ||= V()).copy(TOP).sub(LOW).normalize().applyQuaternion(q); r.n.set(-g * 0.80, 0, 0.60).normalize().applyQuaternion(q); r.wrist = true; r.w = w; r.curl = 0.8; r.spread = 0; turned(g * 0.55, -1, -0.30, r.pole);
      feel[s] = w > 0.9 ? feel[s] + dt : 0; r.touch = w > 0.9 ? near[s] : null; r.close = feel[s] < 1.1; r.lock = !r.close; r.since = feel[s]; reach[s] = r;
    }
  }

  const nearS = () => S.x < 0.35 && Math.abs(S.z - SCREEN.z) < 1.0, nearL = () => (HULL.exit ? HULL.exit(S) : Math.abs(S.z - FOOT.z) < 0.62 && Math.abs(S.x) < 0.62), nearP = () => S.z > -2.75 && Math.hypot(S.x, S.z - SEATS.wait) < 1.2;
  const facing = (x, z) => Math.sin(S.look) * (x - S.x) + Math.cos(S.look) * (z - S.z) > 0.25 * Math.hypot(x - S.x, z - S.z);
  // what E would do now
  function offer() {
    if (S.mode === 'screen') return ['Step back', leave]; if (S.mode !== 'walk' || S.way.length) return null;
    const best = []; if (nearS() && facing(SCREEN.x, SCREEN.z)) best.push([Math.hypot(SCREEN.x + 0.6 - S.x, S.z - SCREEN.z), 'Look at your animals', watch]); if (nearP() && (facing(0, SEATS.wait) || S.z > SEATS.wait - 0.2)) best.push([0.8, 'Sit down and drive', () => sit()]); if (door && nearL() && (facing(0, LADDER.z) || S.pitch > 0.35)) best.push([0.75, 'Go outside', goOut]);
    { const o = me.cat?.offer(S); if (o) best.push([o[0], o[1], o[2]]); } best.sort((p, r) => p[0] - r[0]); return best[0] ? best[0].slice(1) : null;
  }
  const walkTo = (list, after) => { S.way = list; S.after = after; S.stuck = 0; };
  // he goes out from wherever he is in here
  function goOut() { const no = door?.no(); if (no) { say(no); return false; } if (S.mode === 'screen') leave(); if (S.mode === 'cat') me.cat.stop(); door.out(); return true; }
  // around the seat, on the side where he is. to: 1 to the front, -1 to the back
  function around(to) { const g = S.x < -0.05 ? -1 : 1, z0 = SEATS.wait - 0.62, z1 = SEATS.wait + 0.52, L = []; if (to > 0 ? S.z < z1 - 0.1 : S.z > z0 + 0.1) { const A = V(g * 0.63, 0, z0), B = V(g * 0.63, 0, z1); if (to > 0) { if (S.z < z0) L.push(A); L.push(B); } else { if (S.z > z1 - 0.15) L.push(B); L.push(A); } } return L; }
  // the doorways between where he is and the seat, one after the other
  const doors = (z) => HULL.doors.filter((w) => w > S.z && w < z).sort((p, r) => p - r).flatMap((w) => [V(0, 0, w - 0.40), V(0, 0, w + 0.40)]);
  function watch() { const v = Math.tan((cam.fov * Math.PI) / 360), d = clamp(Math.max(0.36 / v, 0.60 / (v * cam.aspect)), 0.60, 1.45); walkTo([V(SCREEN.x + d, 0, SCREEN.z)], () => { S.mode = 'screen'; monitor.use(true); if (!touch) document.exitPointerLock?.(); }); }
  function leave() { S.mode = 'walk'; monitor.use(false); }

  /* ---------- getting up and sitting down ---------- */
  // the seat slides back on its rails, and then your recording runs backwards: he leans forward and stands up
  function rise() { if (S.mode !== 'drive') return; S.mode = 'back'; S.t = 0; S.look = 0; S.pitch = P.pitch; snd.click(); snd.slide?.(); }
  // from where he stands to the place in front of the seat, and then the recording takes over
  function settle(f0, via) { const [bx, bz] = body(), w = { f0, y0: S.yaw, y1: at1(SITS.yaw, f0) }; w.pts = [V(bx, 0, bz), ...via, V(SEAT.x + at3(SITS.hips, f0, 0) * sitK, 0, SEAT.z + CLEAR + at3(SITS.hips, f0, 2) * sitK)]; let d = 0; for (let i = 1; i < w.pts.length; i++) d += w.pts[i].distanceTo(w.pts[i - 1]); w.T = Math.max(0.45, d / 0.95); S.seat = w; S.mode = 'turn'; S.t = 0; }
  // the way to the seat goes around the furniture
  function sit(now) {
    if (now) { Object.assign(S, { mode: 'drive', t: 0, seat: null, wT: 0, wD: 1, yaw: 0, k: 0, way: [], after: null, grab: 1, slide: 1, bow: 0 }); seatAt(); monitor.use(false); return; } if (S.mode === 'screen') leave(); if (S.mode !== 'walk') return;
    const g = S.x < -0.05 ? -1 : 1; walkTo([...doors(-1), ...around(1)], null); const go = () => settle(33, Math.abs(S.x) > 0.3 ? [V(g * 0.34, 0, SEAT.z + 0.52)] : []); if (S.way.length) S.after = go; else go();
  }
  // he has just come in and stands in the cabin. Nobody drives yet
  function enter(at = FOOT) { if (at === true) at = HOME; S.slide = 0; seatAt(); Object.assign(S, { mode: 'walk', t: 0, f: 0, k: 1, seat: null, way: [], after: null, stuck: 0, wD: 0, wT: 0, grab: 0, x: at.x, z: at.z, yaw: 0, look: 0, pitch: -0.1, vx: 0, vz: 0, vy: 0, bow: 0, hint: 9, came: true }); S.eye.set(at.x, FLOOR + EYE, at.z); monitor.use(false); }
  function body() { return [S.x - Math.sin(S.yaw) * BACK, S.z - Math.cos(S.yaw) * BACK]; }
  function keep() { for (const [x0, x1, z0, z1] of SOLID) { const cx = clamp(S.x, x0, x1), cz = clamp(S.z, z0, z1), dx = S.x - cx, dz = S.z - cz, d = Math.hypot(dx, dz); if (d >= R) continue; if (d > 1e-4) { S.x = cx + (dx / d) * R; S.z = cz + (dz / d) * R; } else { const s = [[S.x - x0 + R, 'x', x0 - R], [x1 + R - S.x, 'x', x1 + R], [S.z - z0 + R, 'z', z0 - R], [z1 + R - S.z, 'z', z1 + R]].sort((p, r) => p[0] - r[0])[0]; S[s[1]] = s[2]; } } S.z = clamp(S.z, HULL.back, HULL.front); const w = HULL.wide(S.z); S.x = clamp(S.x, -w, w); }
  const SPRING = (k, to, dt, w = 90, d = 15) => { S.stick['v' + k] += ((to - S.stick[k]) * w - S.stick['v' + k] * d) * dt; S.stick[k] += S.stick['v' + k] * dt; };

  const me = {
    S, monitor, offer, rise, sit, enter, goOut, get out() { return S.mode !== 'drive'; }, get free() { return S.mode === 'walk' || S.mode === 'screen'; }, get mode() { return S.mode; },
    // what he is doing, in one word
    get state() { const m = S.mode, w = door?.way(); if (w) return w === 'in' ? 'EnteringSubmarine' : 'ExitingSubmarine'; if (m === 'drive') return S.stick.y > 0.25 ? 'Accelerating' : S.stick.x > 0.2 ? 'SteeringLeft' : S.stick.x < -0.2 ? 'SteeringRight' : S.busy > 0.2 ? 'Driving' : 'SeatedIdle'; return m === 'turn' || m === 'sit' || m === 'forward' ? 'SittingDown' : m === 'back' || m === 'up' ? 'StandingUp' : Math.hypot(S.vx, S.vz) > 0.15 ? 'Walking' : 'Standing'; },
    cat: null, // Sam, when he lives here (samhome.js)
    toggle() { if (S.mode === 'cat') me.cat.stop(); if (S.mode === 'drive') rise(); else if (S.mode === 'walk' || S.mode === 'screen') sit(); },
    act() { const o = offer(); if (o) { o[1](); snd.click(); return true; } return S.mode !== 'drive'; },
    turn(dx, dy, k) { if (S.mode === 'screen') return; if (S.mode === 'cat') { me.cat.stroke(dx * k, dy * k); return; } S.look -= dx * k; S.pitch = clamp(S.pitch - dy * k, -1.35, 1.2); },
    key(code) { // keys while he looks at the monitor
      if (S.mode === 'cat') return me.cat.key(code); if (S.mode !== 'screen') return false; if (['ArrowRight', 'ArrowDown', 'KeyD', 'KeyS'].includes(code)) monitor.move(1); else if (['ArrowLeft', 'ArrowUp', 'KeyA', 'KeyW'].includes(code)) monitor.move(-1); else if (code === 'Enter' && monitor.now) openPage(monitor.now); else if (['KeyQ', 'Space', 'KeyX'].includes(code)) leave(); else return false; snd.click(); return true;
    },
    tap(x, y) { // a click on the monitor
      if (S.mode !== 'screen') return false; const ray = me.ray ||= new T.Raycaster(); ray.setFromCamera(b.set(x, y, 0), cam); const list = me.panes ||= (() => { const l = []; sub.traverse((o) => { if (o.isMesh && o.material === monitorMat) l.push(o); }); return l; })(); const g = ray.intersectObjects(list, false)[0]; if (!g?.uv) { leave(); return true; } const w = monitor.hit(g.uv.x, g.uv.y); if (w === 'open' && monitor.now) openPage(monitor.now); if (w) snd.click(); return true;
    },
    // f and r: how he wants to walk; steer: how the submarine is steered (left is plus), gas: forward or back, vert: up or down, all from -1 to 1
    tick(dt, { f = 0, r = 0, run = false, steer = 0, gas = 0, vert = 0 }) {
      dt = Math.min(dt, 0.05); S.t += dt; S.hint -= dt; const out = S.mode !== 'drive'; S.k = out ? Math.min(1, S.k + dt / 0.3) : Math.max(0, S.k - dt / 0.35); { const e = cam.matrixWorld.elements; monitor.tick(dt, Math.max(0, -P.pos.y), S.k > 0 || e[8] * Math.sin(P.yaw) + e[10] * Math.cos(P.yaw) < 0.35); } /* the second part: he looks over his shoulder */
      // the grips lean with what he asks of the submarine: the right one is the throttle, the left one steers and goes up and down
      if (D.sticks) { const n = 2, h2 = dt / n; for (let i = 0; i < n; i++) { SPRING('x', out ? 0 : clamp(steer, -1, 1), h2); SPRING('y', out ? 0 : clamp(gas, -1, 1), h2); SPRING('z', out ? 0 : clamp(vert, -1, 1), h2); } const k = S.stick; D.sticks[0].rotation.set(LEAN[0] - 0.17 * k.z, 0.22 * k.x, LEAN[1] - 0.24 * k.x); D.sticks[1].rotation.set(LEAN[0] + 0.25 * k.y, 0.10 * k.x, -LEAN[1] - 0.10 * k.x); S.busy = lerp(S.busy, out ? 0 : clamp(Math.abs(steer) + Math.abs(gas) + Math.abs(vert)), damp(3, dt)); }
      if (S.mode === 'back') { S.slide = Math.max(0, S.slide - dt / 0.95); seatAt(); S.wD = 1; S.pitch = lerp(S.pitch, -0.25, damp(3, dt)); if (S.slide <= 0) { S.mode = 'up'; S.t = 0; S.f = DOWN; } return; }
      if (S.mode === 'up') { S.f = Math.max(46, S.f - dt * 31); S.wT = smooth(0, 0.25, S.t); S.wD = 1 - S.wT; trail(S.f, smooth(46, 60, S.f), 1 - smooth(46, 60, S.f)); S.pitch = lerp(S.pitch, S.f > 62 ? -0.35 : -0.12, damp(3, dt)); if (S.f <= 46) { S.mode = 'walk'; S.wD = 0; S.vx = S.vz = 0; S.hint = 5; S.came = false; } return; }
      if (S.mode === 'turn') { // the last steps: in front of the seat, until it is right behind him
        const w = S.seat, T = w.T, u = clamp(S.t / T), n = w.pts.length - 1, x = ease(u) * n, i = Math.min(n - 1, Math.floor(x)), f2 = x - i, A = w.pts[Math.max(0, i - 1)], B = w.pts[i], C2 = w.pts[i + 1], D2 = w.pts[Math.min(n, i + 2)], cr = (p, q3, r3, s3) => 0.5 * (2 * q3 + (r3 - p) * f2 + (2 * p - 5 * q3 + 4 * r3 - s3) * f2 * f2 + (3 * q3 - p - 3 * r3 + s3) * f2 * f2 * f2);
        S.yaw = wrap(w.y0 + wrap(w.y1 - w.y0) * smooth(0.1, 0.9, u)); S.x = cr(A.x, B.x, C2.x, D2.x) + Math.sin(S.yaw) * BACK; S.z = cr(A.z, B.z, C2.z, D2.z) + Math.cos(S.yaw) * BACK; S.look += wrap(0.12 - S.look) * damp(3.4, dt); S.pitch = lerp(S.pitch, -0.3, damp(4, dt)); if (u >= 1) { S.mode = 'sit'; S.t = 0; S.f = w.f0; S.wD = S.wT = 0; } return; }
      if (S.mode === 'sit') { // your recording: a look over the shoulder, and down into the seat
        const p0 = S.f; S.f += dt * 31; S.wT = smooth(0, 0.32, S.t); trail(S.f, 1, 1 - S.wT); const g = at1(SITS.look, S.f) - at1(SITS.look, p0); S.look += g * 0.42 + wrap(0 - S.look) * damp(S.f > 55 ? 4 : 0.3, dt); S.pitch = lerp(S.pitch, S.f < 60 ? -0.5 : P.pitch, damp(3.2, dt)); S.wD = smooth(SAT + 2, DOWN, S.f); if (S.f >= DOWN) { S.mode = 'forward'; S.t = 0; S.wD = 1; snd.slide?.(); } return; }
      if (S.mode === 'forward') { S.slide = Math.min(1, S.slide + dt / 1.05); seatAt(); S.wD = 1; S.wT = Math.max(0, S.wT - dt / 0.3); S.yaw = 0; S.look += wrap(0 - S.look) * damp(5, dt); S.pitch = lerp(S.pitch, P.pitch, damp(4, dt)); if (S.slide >= 1) { S.mode = 'drive'; S.came = false; S.wT = 0; S.t = 0; S.yaw = 0; S.seat = null; } return; } // the seat brings him to the controls
      if (S.mode === 'drive') { S.yaw = 0; S.look = 0; S.wD = 1; return; }
      S.wT = Math.max(0, S.wT - dt / 0.35); let wx = 0, wz = 0, free = false; const s = Math.sin(S.look), k = Math.cos(S.look);
      if (S.way.length) { const g = S.way[0], dx = g.x - S.x, dz = g.z - S.z, d = Math.hypot(dx, dz), v = S.way.length > 1 ? 1.45 : Math.min(1.45, d * 4.5 + 0.12); wx = (dx / (d || 1)) * v; wz = (dz / (d || 1)) * v; S.stuck = (S.stuck || 0) + dt; if (d > 0.3 && S.way.length > 1) { S.look += wrap(Math.atan2(dx, dz) - S.look) * damp(3.5, dt); S.pitch = lerp(S.pitch, -0.15, damp(3, dt)); } else if (S.after && S.mode === 'walk' && g.x < -0.2 && Math.abs(g.z - SCREEN.z) < 0.1) S.look += wrap(-Math.PI / 2 - S.look) * damp(5, dt); if (d < (S.way.length > 1 ? 0.16 : 0.05) || S.stuck > 4.5) { S.way.shift(); S.stuck = 0; if (!S.way.length) { const go2 = S.after; S.after = null; go2?.(); } } }
      else if (S.mode === 'screen') { S.look += wrap(-Math.PI / 2 - S.look) * damp(6, dt); S.pitch = lerp(S.pitch, Math.atan2(SCREEN.y - S.eye.y, Math.abs(SCREEN.x - S.eye.x)), damp(6, dt)); }
      else if (S.mode !== 'cat') { const l = Math.max(1, Math.hypot(f, r)), v = run ? 1.8 : 1.3; free = true; wx = ((s * f - k * r) / l) * v; wz = ((k * f + s * r) / l) * v; }
      { if (free) { push.v.x = S.vx; push.v.z = S.vz; glide(push.v, push.a, wx, wz, dt); S.vx = push.v.x; S.vz = push.v.z; } else { const e2 = damp(wx || wz ? 8 : 11, dt); S.vx = lerp(S.vx, wx, e2); S.vz = lerp(S.vz, wz, e2); push.a.x = push.a.z = 0; } const x0 = S.x, z0 = S.z; S.x += S.vx * dt; S.z += S.vz * dt; keep(); if (dt > 0) { const rx = (S.x - x0) / dt, rz = (S.z - z0) / dt; if (Math.abs(rx) < Math.abs(S.vx)) S.vx = rx; if (Math.abs(rz) < Math.abs(S.vz)) S.vz = rz; } }
      { // he turns his head first, and his feet only when he has to
        const mv = Math.hypot(S.vx, S.vz), head = Math.atan2(S.vx, S.vz); let want = S.look; if (mv > 0.25 && S.third) want = head; else if (mv > 0.25) { const d = wrap(head - want); want += Math.abs(d) > 2 ? wrap(d + Math.PI) * 0.35 : clamp(d, -0.75, 0.75) * 0.7; } else { const d = wrap(want - S.yaw), free = S.mode === 'screen' ? 0.06 : 0.6; want = Math.abs(d) > free ? want - Math.sign(d) * free * 0.4 : S.yaw; } S.vy = lerp(S.vy, clamp(wrap(want - S.yaw) * 9, -6, 6), damp(16, dt)); S.yaw = wrap(S.yaw + S.vy * dt); }
    },
    // puts his body where it belongs; third: seen from behind or from outside; acc: how the submarine speeds up; steer: how it turns
    place(dt, t, { third = false, acc = null, steer = 0 } = {}) {
      S.third = third && S.mode !== 'drive' ? t || 0.001 : 0; sub.updateMatrixWorld(true); const reach = {}, m = S.mode, seated = m === 'drive' || m === 'back' || m === 'forward', [x, z] = seated ? [SEAT.x, SEAT.z] : body(), yaw = seated ? 0 : S.yaw; if (!S.eye.lengthSq()) S.eye.set(x, FLOOR + EYE, z);
      h.visible = true; const s = Math.sin(yaw), k = Math.cos(yaw); h.rotation.set(-Math.PI / 2, yaw, 0); h.position.set(x + s * 0.1293, FLOOR + EYE, z + k * 0.1293).applyMatrix4(sub.matrixWorld); h.quaternion.premultiply(sub.quaternion); h.updateMatrixWorld(true);
      const w = m === 'drive' ? 1 : m === 'forward' ? smooth(0.62, 0.98, S.slide) : m === 'back' ? smooth(0.80, 0.99, S.slide) : 0; S.grab = lerp(S.grab, w, damp(m === 'back' ? 14 : 9, dt)); if (S.grab > 0.01 && D.sticks) hold(dt, S.grab > 0.985 ? 1 : ease(S.grab), reach); else feel.L = feel.R = 0; const low = me.cat && !seated ? me.cat.hands(reach, dt, sub) : 0, cu = seated ? null : me.cat?.cu, out = !!cu?.outside; // low: how far he crouches down to the cat. cu: the cuddle, seen from outside
      if (acc) { S.sw[0] = lerp(S.sw[0], clamp(acc.f * -0.012, -0.11, 0.11) + (seated ? 0.014 * (noise(t * 0.21, 5) - 0.5) : 0), damp(4, dt)); S.sw[1] = lerp(S.sw[1], clamp(steer * 0.10 + acc.s * 0.006, -0.12, 0.12) + (seated ? 0.030 * (noise(t * 0.16, 9) - 0.5) : 0), damp(4, dt)); }
      const calm = seated ? 1 - S.busy : 0, rec = []; if (S.wT > 0.002 && m !== 'drive') rec.push({ K: SITS, f: S.f, w: S.wT, x: SEAT.x, z: SEAT.z, yaw: 0 }); if (S.wD > 0.002) { feetOn(m === 'drive' ? 1 : smooth(0.80, 1, S.slide), sitK); rec.push({ K: SEATED, f: (t * 6) % (SEATED.n - 1), w: S.wD, x: SEAT.x, z: SEAT.z, yaw: 0 }); }
      U.parts.wrist.visible = false; // no diving gear in here: the mask, the tank and its vest, the hoses, the fins, the belt with its bags and the wrist computers come off when he gets in, and he has them on again when he goes out
      U.pose(dt, t, { stand: 1, deck: { x, z, yaw }, ground: 0.016, first: !third && !out, torch: false, mask: false, tank: false, fins: false, belt: false, up: seated ? S.k > 0 ? S.pitch : P.pitch * 0.8 - 0.05 * calm * noise(t * 0.13, 3) : S.pitch, side: seated ? clamp(steer * 0.35 + calm * 0.5 * (noise(t * 0.11, 1) - 0.5), -0.5, 0.5) : clamp(wrap(S.look - yaw), -1.2, 1.2), reach, bend: S.bow + 0.30 * low, crouch: 1.25 * low, rec: rec.length ? rec : null, sway: S.sw, ...cu?.pose() }); cu?.after();
      const y = U.eye; a.set(x + s * 0.1293 + k * y.x + s * y.z, FLOOR + EYE + y.y, z + k * 0.1293 - s * y.x + k * y.z); if (m === 'walk' || m === 'screen' || m === 'cat') a.add(b.set(s * 0.05, 0, k * 0.05)); if (S.k === 0 || S.eye.distanceTo(a) > 1) S.eye.copy(a); else S.eye.lerp(a, damp(m === 'walk' ? 18 : 13, dt)); if (m === 'walk') { S.eye.x = a.x; S.eye.z = a.z; } if (seated) S.eye.z = a.z;
    },
    // the camera inside the cabin; k is 0 at the controls and 1 when he is up
    camera() {
      if (S.k <= 0) return; const k = ease(S.k); q.copy(sub.quaternion).multiply(q2.setFromEuler(e.set(0, S.look + Math.PI, 0))).multiply(q2.setFromEuler(e.set(S.third ? clamp(S.pitch, -0.6, 0.7) : S.pitch, 0, 0))); a.copy(S.eye);
      if (S.third) follow();
      place(a, a); cam.position.lerp(a, k); cam.quaternion.slerp(q, k); me.cat?.cu.view(cam);
    },
    dispose() {}, refit() { me.panes = null; }, clear: (v) => room(v), // is there nothing at this place? For the camera
  };
  // the view from behind him in here. Where he walks by himself it finds the longest free way back: straight behind him, higher, or over one shoulder. At the seat it stands still in a good place and follows him with its eyes
  const LIFTS = [0.18, 0.42, 0.62], SIDES = [0, 0.34, -0.34, 0.75, -0.75], WAYS = LIFTS.length * SIDES.length, fq = new T.Quaternion(), fm = new T.Matrix4(), fp = V(), fl = V(), shot3 = { lift: 0.18, side: 0, i: 0, n: -9 };
  function follow() {
    const f = S.third - (shot3.at ?? 0), dt = clamp(f, 0, 0.1); shot3.at = S.third; if (f > 0.5 || f < 0) S.film = undefined; // some time has gone by: start afresh
    b.set(0, 0, 1).applyEuler(e.set(clamp(S.pitch, -0.45, 0.5), S.look + Math.PI, 0)); c.copy(S.eye); c.y -= 0.05; const sx = Math.cos(S.look), sz = -Math.sin(S.look); let best = -1, L = 0.4;
    for (let n = 0; n < WAYS; n++) { const h1 = LIFTS[Math.floor(n / 5)], w1 = SIDES[n % 5]; let l = 0; for (let i = 0.3; i <= 1.7; i += 0.1) { const u = i / 1.6; a.copy(c).addScaledVector(b, i); a.x += sx * w1 * u; a.z += sz * w1 * u; a.y += h1 * u; if (air(a)) l = i; else if (!room(a, true)) break; } const v = l - n * 0.03 + (n === shot3.i ? 0.15 : 0); if (v > best) { best = v; L = Math.max(0.4, l - 0.1); shot3.n = n; } }
    shot3.i = shot3.n; const s = damp(4, dt); shot3.lift = lerp(shot3.lift, LIFTS[Math.floor(shot3.i / 5)], s); shot3.side = lerp(shot3.side, SIDES[shot3.i % 5], s); S.boom = S.boom ? lerp(S.boom, L, damp(L < S.boom ? 9 : 3, dt)) : L; const u = S.boom / 1.6; a.copy(c).addScaledVector(b, S.boom); a.x += sx * shot3.side * u; a.z += sz * shot3.side * u; a.y += shot3.lift * u;
    const m = S.mode, film = m === 'turn' || m === 'sit' || m === 'forward' || m === 'back' || m === 'up' ? 1 : 0; S.film = S.film === undefined ? film : lerp(S.film, film, damp(film ? 5 : 3, dt)); if (S.film < 0.004) return;
    if (film) { fp.set(0.66, 0.66, -1.72); fl.set(S.eye.x * 0.6, 0.12, lerp(S.eye.z, 0.25, 0.4)); }
    fq.setFromRotationMatrix(fm.lookAt(fp, fl, Y)).premultiply(sub.quaternion); const w = ease(S.film); a.lerp(fp, w); q.slerp(fq, w);
  }
  const air = (v) => HULL.air ? HULL.air(v) && room(v) : v.y < 0.88 && room(v) && !(v.z < -3.70 && v.z > -4.30 && Math.abs(v.x) < 0.36);
  const room = (v, pass = false) => { if (HULL.room) return HULL.room(v, pass, SEAT.z - HIPS); if (v.y > 1.0 && v.y < 2.0 && Math.hypot(v.x, v.z + 3.76) < 0.27) return true; if (!pass && v.z < -3.88 && v.z > -4.14 && Math.abs(v.x) < 0.30) return false; /* the ladder. pass: it may be between him and the camera, and so may the seat */ if (v.y < FLOOR + 0.2 || v.z < -5.02 || Math.hypot(v.x / 1.36, v.y / 1.30) > 1) return false; if (v.z > -0.6) return Math.hypot(v.x / 1.25, v.y / 1.2, (v.z + 0.6) / 1.7) < 1 && !(v.y < -0.25 && (Math.abs(v.x) > 0.55 || v.z > 0.05)) && !(v.z > 0.25 && v.y < 0.1); if (v.x < -0.84) return v.z < -2.98 && v.z > -4.08; if (v.x > 0.84) return (v.z < -3.28 && v.z > -4.10) || (v.y > 0.45 && v.z < -1.9 && v.z > -4.1); return pass || Math.hypot(v.x, v.z - (SEAT.z - HIPS)) > 0.42 || v.y > 0.72; };
  const at1 = (a, f) => { const x = clamp(f, 0, a.length - 1), i = Math.floor(x); return lerp(a[i], a[Math.min(i + 1, a.length - 1)], x - i); }, at3 = (a, f, k) => { const x = clamp(f, 0, a.length - 1), i = Math.floor(x); return lerp(a[i][k], a[Math.min(i + 1, a.length - 1)][k], x - i); };
  const CLEAR = 0.14; // while he turns, his fins need this much room in front of the foot of the seat
  function trail(f, w, free = 0) { S.yaw = at1(SITS.yaw, f) * w; S.x = SEAT.x + at3(SITS.hips, f, 0) * sitK + Math.sin(S.yaw) * BACK; S.z = SEAT.z + CLEAR * free + at3(SITS.hips, f, 2) * sitK + Math.cos(S.yaw) * BACK; }
  return me;
}
