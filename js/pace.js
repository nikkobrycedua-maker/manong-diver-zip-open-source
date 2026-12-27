// Keeps the game smooth on every computer. While the game loads it draws a few pictures and times them, and it starts at the quality this computer can keep up with.
// While you play it watches how long the pictures take. When they take too long it goes one or more steps down within a second. Nothing here compiles a surface again, so a step down never stops the game itself.
const KEY = 'manong-diver-pace-1';

// What helps when the graphics card is too slow. q: how sharp the picture is, aa: smooth edges, air: the light in the water is worked out for one dot out of this many, plants: how many of them, detail: how close the fine versions of corals and animals start,
// mirror: the waves mirror the reef from below, sea: the sea mirrors the boat, lazy: how rarely animals that are far away move, turn: in how many pictures the shadows are drawn once
export const TOP = { q: 1, aa: 16, air: 2, plants: 1, detail: 1, mirror: true, sea: true, lazy: 1, turn: 2 };
export const CARD = [
  // when the world is drawn small there are few dots, so smooth edges cost little there and help a lot
  {}, { q: 0.92, plants: 0.8, mirror: false }, { q: 0.85, aa: 2, air: 3, plants: 0.65, detail: 0.85, mirror: false }, { q: 0.76, aa: 2, air: 3, plants: 0.5, detail: 0.7, mirror: false, sea: false, turn: 4 },
  { q: 0.66, aa: 2, air: 4, plants: 0.4, detail: 0.58, mirror: false, sea: false, turn: 4 }, { q: 0.58, aa: 4, air: 4, plants: 0.35, detail: 0.48, mirror: false, sea: false, turn: 6 }, { q: 0.5, aa: 4, air: 5, plants: 0.3, detail: 0.4, mirror: false, sea: false, turn: 8 },
];
// What helps when the processor is too slow: fewer things to draw and to move
export const MIND = [{}, { lazy: 1.6, mirror: false, detail: 0.8, plants: 0.65 }, { lazy: 2.4, turn: 4, mirror: false, sea: false, detail: 0.65, plants: 0.45 }, { lazy: 3.4, turn: 6, mirror: false, sea: false, detail: 0.5, plants: 0.3 }];

const middle = (L) => { const a = [...L].sort((x, y) => x - y), n = a.length >> 2, b = a.slice(n, a.length - n); return b.reduce((s, v) => s + v, 0) / b.length; }; // the usual time, without the few that are much longer or shorter

export class Pace {
  constructor(change) { this.change = change; this.on = true; this.card = this.mind = 0; this.tried = {}; this.clear(); try { this.last = JSON.parse(localStorage.getItem(KEY)); } catch { /* storage is off */ } addEventListener('visibilitychange', () => this.clear()); }
  // everything as it should be now
  get now() { const o = { ...TOP }; for (const s of [CARD[this.card], MIND[this.mind]]) for (const k in s) o[k] = typeof s[k] === 'boolean' ? o[k] && s[k] : k === 'air' || k === 'lazy' || k === 'turn' ? Math.max(o[k], s[k]) : Math.min(o[k], s[k]); return o; }
  clear(wait = 12) { this.all = []; this.own = []; this.sum = 0; this.wait = wait; this.past = 0; } // wait: so many pictures don't count after something changed, or a second and a bit of them
  forget() { this.card = this.mind = 0; this.tried = {}; this.good = 0; this.clear(); }
  wipe() { this.forget(); this.last = null; try { localStorage.removeItem(KEY); } catch { /* storage is off */ } }
  keep(level) { this.level = level; try { localStorage.setItem(KEY, JSON.stringify({ card: this.card, mind: this.mind, level })); } catch { /* storage is off */ } }
  go(card, mind) { card = Math.max(0, Math.min(CARD.length - 1, card)); mind = Math.max(0, Math.min(MIND.length - 1, mind)); if (card === this.card && mind === this.mind) return false; this.card = card; this.mind = mind; this.change(); this.keep(this.level); this.clear(); return true; }
  // raw: milliseconds since the last picture. own: how much of that the game's own sums took. goal: how long a picture may take
  frame(raw, own, goal) {
    if (!this.on || document.hidden) return; if (this.wait > 0 && this.past < 1200) { this.wait--; this.past += raw; return; }
    this.all.push(raw); this.own.push(own); this.sum += raw; if (this.sum < 700 || this.all.length < 4 || (this.all.length < 9 && this.sum < 1800)) return; // one long picture says nothing, nine of them do
    const t = middle(this.all), w = middle(this.own); this.all = []; this.own = []; this.sum = 0; this.seen = [t, w];
    if (t > goal) { // too slow. Which of the two is it waiting for?
      this.good = 0; if (this.up) { this.tried[this.up] = 1; this.up = null; } const n = t > goal * 3.2 ? 3 : t > goal * 1.8 ? 2 : 1, busy = w > goal * 0.75 && w > t * 0.62, max = CARD.length - 1, top = MIND.length - 1;
      if (busy && this.mind < top) this.go(this.card, this.mind + (n > 1 ? 2 : 1)); else if (this.card < max) this.go(this.card + n, this.mind); else this.go(this.card, this.mind + 1); return;
    }
    // smooth for a good while: try one step up again. If that turns out to be too much, it is not tried a second time
    if (t < goal * 0.88 && this.card + this.mind > 0) { this.good = (this.good || 0) + 1; const quick = t < goal * 0.6; if (this.good > (quick ? 12 : 40)) { this.good = 0; this.up = null; const a = this.mind ? [this.card, this.mind - 1] : [this.card - 1, 0], k = a.join(); if (!this.tried[k]) { this.go(...a); this.up = k; } } }
  }
  // Behind the loading screen: shoot() draws one picture, waits until the graphics card has really finished it, and says how long that took
  async test(shoot, rest, level) {
    this.level = level; if (!this.on) return; const L = this.last?.level === level ? this.last : null, t0 = performance.now(); let card = 0; shoot();
    while (card < CARD.length - 1) { this.card = card; this.change(); shoot(); let t = shoot(); await rest(0); t = Math.min(t, shoot()); await rest(0); this.shot = t; if (t < 14) break; card += t > 42 ? 3 : t > 24 ? 2 : 1; if (performance.now() - t0 > 4000) { card = Math.max(card, 4); break; } }
    this.go(Math.max(card, (L?.card || 0) - 1), Math.max(0, (L?.mind || 0) - 1)); this.clear(30);
  }
}

// Is this a graphics card with room for the largest pictures? Computers without a card of their own share the memory with everything else, and then too many large pictures make the whole computer stop for a moment
export function roomy(gl) { const e = gl.getExtension('WEBGL_debug_renderer_info'), s = String((e && gl.getParameter(e.UNMASKED_RENDERER_WEBGL)) || ''); return /RTX|GTX (9[678]|1\d)|Quadro (P|T|RTX)|RX ?\d{3}|Radeon Pro|Arc|Apple M/i.test(s); }
