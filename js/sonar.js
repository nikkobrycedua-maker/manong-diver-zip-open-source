// The sonar: it follows one of the wrecks or people from the logbook, and says which way, how far and how deep.
const nf = new Intl.NumberFormat('en'), dist = (d) => `${nf.format(d < 100 ? Math.round(d) : Math.round(d / 10) * 10)} m`, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export class Sonar {
  // list: [{ id, name, at(p, d) }], where at gives { x, y, z, sure } or null, and open() says if you know about it yet. sure: false while it only knows how deep to go
  constructor(list, changed) { this.list = list; this.id = null; this.changed = changed; this.out = { x: 0, y: 0, z: 0, flat: 0, far: 0, up: 0, sure: false, name: '', id: '' }; }
  has(id) { return this.all.some((q) => q.id === id); }
  get all() { return this.list.filter((q) => !q.open || q.open()); } // what you have still to discover is not in it
  follow(id) { this.id = id && this.has(id) ? id : null; this.changed?.(this.id); }
  next() { const l = this.all, i = l.findIndex((q) => q.id === this.id); this.follow(l[i + 1]?.id || null); return this.id; } // the next one, and after the last one nothing
  // where it is now, seen from p: x, y, z in metres from you, flat (along the bottom), far (straight), up
  read(p) {
    const q = this.id && this.list.find((v) => v.id === this.id), w = q && q.at(p); if (!w) return null; const o = this.out; o.id = q.id; o.name = q.name; o.sure = w.sure; o.x = w.sure ? w.x - p.x : 0; o.z = w.sure ? w.z - p.z : 0; o.y = o.up = w.y - p.y; o.flat = Math.hypot(o.x, o.z); o.far = Math.hypot(o.flat, o.up); return o;
  }
  height(o) { return Math.abs(o.up) < 8 ? 'at your depth' : `${dist(Math.abs(o.up))} ${o.up > 0 ? 'above' : 'below'} you`; }
  side(o, yaw) { const a = wrap(Math.atan2(o.x, -o.z) + yaw); return o.flat < 12 ? '' : Math.abs(a) < 0.4 ? 'ahead' : Math.abs(a) > 2.4 ? 'behind you' : a > 0 ? 'to the right' : 'to the left'; } // yaw: the way you look
  line(o) { return o.sure ? `Sonar: ${o.name} ${o.flat < 12 ? '' : `${dist(o.flat)} away, `}${this.height(o)}` : `Sonar: ${o.name}, ${this.height(o)}`; }
  say(o, yaw) { const s = this.side(o, yaw); return `Sonar: ${o.name}, ${s ? `${dist(o.flat)} ${s}, ` : ''}${this.height(o)}`; }
}
