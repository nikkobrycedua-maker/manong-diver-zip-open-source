// In and out of the submarine without any climbing: the picture fades to white, he is on the other side, and it clears again.
import { clamp } from './geo.js';

const TO = 0.42, STAY = 0.08, BACK = 0.85, ease = (k) => { k = clamp(k); return k * k * (3 - 2 * k); }; // seconds: until it is all white, how long it stays so, and until it is clear

export class Boarding {
  // white: the white sheet over the picture
  constructor(white) { this.white = white; this.way = ''; this.t = 0; this.go = null; }
  get on() { return !!this.go; } // he is on his way: the keys wait until he has arrived
  // way: 'in' or 'out'. go() puts him on the other side, at the moment when nothing can be seen
  // hold: says whether the other side still has to be made ready. It stays white as long as that
  start(way, go, hold = null) { if (this.on) return; this.way = way; this.go = go; this.hold = hold; this.t = 0; }
  stop() { if (!this.way) return; this.way = ''; this.go = this.hold = null; this.show(0); }
  show(k) { this.white.style.opacity = k; }
  tick(dt) {
    if (!this.way) return; this.t += dt;
    if (this.go) { this.show(ease(this.t / TO)); if (this.t >= TO + STAY) { const go = this.go; this.go = null; this.t = 0; go(); } return; }
    if (this.hold) { if (this.hold()) { this.t = 0; this.show(1); return; } this.hold = null; } this.show(1 - ease((this.t - STAY) / BACK)); if (this.t >= STAY + BACK) this.stop();
  }
}
