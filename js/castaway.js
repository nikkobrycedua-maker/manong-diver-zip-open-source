// Sam alone on the planks: wet, cold and scared. He plays the five rows of the sheet "scared and freezing", but never like a film: a wave that really comes over the edge makes him duck,
// and planks that really tilt make him dig his claws in. In between he trembles, calls for help, and huddles up when he is worn out.
import { T, clamp, smooth, rng } from './geo.js';

const V = () => new T.Vector3(), m = V(), w = V(), d = V(), e = V(), R = rng(27);

export class Castaway {
  constructor(alive, sea, hear = () => {}) { this.a = alive; this.sea = sea; this.hear = hear; this.wait = 0; this.now = ''; this.last = ''; this.see = null; this.near = 1e9; this.stop = false; this.calm = 0; this.rocked = 0; this.drop = 0; this.puffs = []; this.t = 0; this.cried = 0; sea.onsplash = (big, x, z) => this.wet(big, x, z); this.start('idle'); }
  start(name, ...o) { this.last = this.now; this.now = name; this.run = this[name](...o); this.wait = 0; }
  puff(k = 1, after = 0) { this.puffs.push([this.t + after, k]); } // his breath, white in the cold wind
  cry1(len, big) { this.a.meow(len, big); this.hear(big > 0.9 ? 'cry' : 'mew', len); this.puff(1, len * 0.3); if (big > 0.9) this.puff(1.2, len * 0.55); this.cried = this.t; }

  // row 1: he trembles, looks out over the sea, and his head sinks now and then
  *idle() { const { a } = this; a.pose('raft', 0.7); a.curious = 0.8; yield 1.1 + R(); a.pose('sag', 0.45); yield 0.7; a.pose('raft', 0.4); this.puff(1, 0.2); yield 0.9 + R() * 0.6; a.blink(0.55); yield 1.0; this.puff(0.8); yield 0.9 + R(); a.blink(0.7); if (R() < 0.3) this.hear('shiver'); yield 0.8 + R() * 0.8; }
  // row 2: water comes over the edge. Down with his head, eyes shut; up again; and once more
  *flinch(big) { const { a } = this; a.curious = 0; a.pose('duck', 0.17); this.hear('gasp'); yield 0.75; a.pose('raft', 0.42); yield 0.55 + R() * 0.3; if (big > 0.95 || R() < 0.45) { a.pose('duck', 0.2); yield 0.7; a.pose('raft', 0.3); yield 0.2; a.shake(); this.hear('shake'); yield 1.15; } a.pose('alarm', 0.25); if (R() < 0.6) { yield 0.25; this.cry1(0.42, 0.6); } a.curious = 1.5; yield 1.5; a.curious = 0.8; }
  // row 3: he lifts his head and calls, as loud as he can, and then it sinks again
  *cry() { const { a } = this; a.pose('raft', 0.4); yield 0.35; a.pose('cry', 0.42); yield 0.5; this.cry1(0.95, 1.2); yield 1.15; if (R() < 0.65) { this.cry1(0.75 + R() * 0.3, 1.1); yield 1.0; } a.pose('raft', 0.6); yield 0.8; a.pose('sag', 0.7); yield 0.9; a.pose('raft', 0.6); yield 0.4; }
  // row 4: the planks tilt. Legs wide, claws in the wood; he half stands up to find a better hold, and sits down again
  *brace() { const { a } = this; a.curious = 0.5; a.pose('brace', 0.3); yield 0.9; if (R() < 0.5) { this.cry1(0.5, 0.75); yield 0.6; } if (R() < 0.6) { a.pose('shift', 0.5); yield 0.85; a.pose('brace', 0.4); yield 0.6; } a.pose('raft', 0.6); yield 0.9; a.pose('huddle', 0.8); yield 0.2; a.pose(R() < 0.5 ? 'raft' : 'huddle', 0.9); yield 1.0; }
  // row 5: worn out. He rolls up with his tail around him, and only looks up for a moment
  *huddle() { const { a } = this; a.curious = 0.1; a.pose('huddle', 1.1); yield 2.0 + R(); this.puff(0.7); yield 1.0; this.hear('shiver'); yield 0.8 + R(); if (R() < 0.75) { a.pose('sag', 0.6); this.puff(1, 0.35); yield 1.1; if (R() < 0.5) { a.pose('raft', 0.6); a.blink(1.0); yield 1.2; } a.pose('huddle', 0.8); yield 2.0 + R() * 1.5; } a.pose('raft', 0.9); yield 0.4; }

  wet(big, x, z) { if (this.stop) return; this.side = [x, z]; if ((this.now !== 'flinch' && this.now !== 'cry') || this.t - (this.hit || -9) > 1.6) { this.hit = this.t; this.start('flinch', big); } this.hear('wave', big); }
  // see: the one who comes to help, as a point on the raft, or null
  step(dt, t) {
    const { a, sea } = this; this.t += dt; const [sx, sz] = sea.tilt, lean = Math.hypot(sx, sz), quick = Math.abs(lean - (this.lean ?? lean)) / Math.max(dt, 1e-3); this.lean = lean; this.rocked = Math.max(0, this.rocked - dt);
    { const c = Math.cos(a.yaw), s = Math.sin(a.yaw), gx = sx * c - sz * s, gz = sx * s + sz * c; a.force = [clamp(-gx * 4.5, -1, 1), clamp(-gz * 4.5, -1, 1)]; } // he leans against the slope
    if (!this.stop) {
      if (lean > 0.105 && this.rocked <= 0 && !['flinch', 'brace', 'cry'].includes(this.now)) { this.rocked = 9 + R() * 5; this.start('brace'); } void quick;
      this.wait -= dt; let guard = 0; while (this.wait <= 0 && guard++ < 4) { const n = this.run.next(); if (n.done) this.next(); else this.wait += n.value; }
      const look = this.see && !['huddle', 'flinch'].includes(this.now); a.look(look ? this.see : null, this.now === 'cry' ? 1 : 0.85); a.shiver = this.now === 'brace' ? 0.9 : this.now === 'cry' ? 1.0 : 1.25; const claw = a.cat.u.uClaw; claw.value += ((this.now === 'brace' || this.now === 'flinch' ? 1 : 0.35) - claw.value) * (1 - Math.exp(-dt * 8));
      a.breath.rate = 0.75; a.breath.deep = 1.25; a.tail.amp = this.now === 'huddle' ? 1.5 : 5; a.tail.rate = 0.6;
    }
    a.step(dt); this.water(dt);
  }
  next() { // what now? He calls more often when he sees somebody
    const some = this.near < 45, L = some ? [['cry', 0.52], ['idle', 0.4], ['huddle', 0.08]] : [['cry', 0.26], ['idle', 0.42], ['huddle', 0.32]]; let pick = 'idle'; for (let i = 0; i < 6; i++) { let r = R(); for (const [n, k] of L) { r -= k; if (r <= 0) { pick = n; break; } } if (pick !== this.now) break; } this.start(pick);
  }
  // the water that runs off him, the drops when he shakes himself, and his breath
  water(dt) {
    const { a, sea } = this; a.cat.root.updateWorldMatrix(true, false); for (const p of this.puffs) if (this.t >= p[0]) { p[2] = 1; a.mouth(m, w); sea.breath(m, w, p[1]); } this.puffs = this.puffs.filter((p) => !p[2]);
    this.drop -= dt; if (this.drop < 0) { this.drop = 0.12 + R() * 0.3; const k = [9, 12, 17, 3][Math.floor(R() * 4)] % a.cat.wp.length; d.copy(a.cat.wp[k]).add(e.set((R() - 0.5) * 0.06, -0.035, (R() - 0.5) * 0.06)).applyMatrix4(a.cat.root.matrixWorld); sea.drip(d, e.set(0, 0, 0)); }
    if (a.shakeT > 0.1 && a.shakeT < 1.05) for (let i = Math.ceil(170 * dt); i > 0; i--) { const k = 1 + Math.floor(R() * (a.shakeT < 0.4 ? 7 : 14)) % a.cat.wp.length, s = R() * 6.283, f = 0.6 + 1.3 * R(); d.copy(a.cat.wp[k]).applyMatrix4(a.cat.root.matrixWorld); sea.drip(d, e.set(Math.cos(s) * f, 0.5 + 1.3 * R(), Math.sin(s) * f)); }
  }
}
void smooth;
