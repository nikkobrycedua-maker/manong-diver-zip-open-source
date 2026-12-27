// The radio talks in the logbook: everything you asked and everything they said, to read and to hear again. Only what you have heard yourself is here. The clips are the same ones as in the talk.
import { LINES, TALKS, WHO, words, answer } from './talks.js';

const make = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; };
const parts = (q) => [...new Set([...answer(q, []), ...answer(q, ['bottom'])])]; // every answer to a question, whatever you asked before

export class Replay {
  // o: voice (airwaves.js), saved(id), live() you are talking on the radio right now
  constructor(o) { Object.assign(this, o); this.row = []; this.now = null; this.on = null; this.box = null; }
  // what you have heard, in the order of the talk: [what you said, the lines after it]
  heard(id) {
    const S = this.saved(id), T = TALKS[id], has = (l) => S.heard.includes(l), used = new Set(), out = [], add = (say, L) => { const l = L.filter((k) => has(k) && !used.has(k)); l.forEach((k) => used.add(k)); if (l.length) out.push([say, l]); };
    add('', [T.call, ...T.first]); for (const k of S.asked) { const q = T.topics.find((x) => x.id === k); if (q) add(q.say, parts(q)); } add('Goodbye.', T.bye); add('', S.heard.filter((k) => !used.has(k) && LINES[k])); return out;
  }
  has(id) { return !!TALKS[id] && this.saved(id).heard.length > 0; }
  section(id) { // the part of the page of this expedition
    const T = TALKS[id]; this.stop(); this.box = null; if (!T) return null; const S = this.saved(id), L = this.heard(id), box = make('section', 'talks'), n = S.asked.length, all = T.topics.length, names = T.who.map((w) => WHO[w].name).join(' and '); box.append(make('h3', '', 'Radio conversations'));
    if (!L.length) { box.append(make('p', '', `You have not talked with ${names} yet. Come close to the ${T.name} and call them on the radio.`.replace('call them', T.who.length > 1 ? 'call them' : 'call him'))); return box; }
    box.append(make('p', '', n < all ? `You asked ${n} of ${all} questions. What you hear in a talk is kept here.` : `You asked all ${all} questions.`)); const top = make('div', 'row'), go = make('button', 'all', 'Play all'); go.type = 'button'; go.onclick = () => (this.on === go ? this.stop() : this.play(id, L, go)); top.append(go); box.append(top); const ol = make('ol');
    L.forEach((g) => { const [say, lines] = g, li = make('li'), b = make('button', 'play'), d = make('div'); b.type = 'button'; b.setAttribute('aria-label', `Play: ${say || words(lines[0])}`); b.onclick = () => (this.on === b ? this.stop() : this.play(id, [g], b)); if (say) { const p = make('p', 'you', say); p.prepend(make('b', '', 'You'), ' '); p.dataset.you = say; d.append(p); } for (const k of lines) { const p = make('p', '', words(k)); p.dataset.line = k; p.prepend(make('b', '', WHO[LINES[k][0]].name), ' '); d.append(p); } li.append(b, d); ol.append(li); });
    box.append(ol, make('p', 'also', 'These talks are fictional, and the voices are AI-made.')); this.box = box; return box;
  }
  async play(id, L, b) {
    this.stop(); if (this.live()) { this.say(b, 'You are on the radio right now'); return; } this.on = b; b.classList.add('on'); if (b.className.includes('all')) b.textContent = 'Stop'; const job = (this.job = {}); await this.voice.ready(id); if (this.job !== job) return;
    for (const [say, lines] of L) { if (say) this.row.push({ you: say, long: 0.8 + say.length * 0.03, id }); for (const line of lines) this.row.push({ line }); } this.row.push({ end: true, long: 0.2 });
  }
  say(b, text) { const old = b.parentNode.querySelector('.news') || make('span', 'news'); old.textContent = text; b.after(old); setTimeout(() => old.remove(), 2600); }
  mark(q) { if (!this.box) return; for (const p of this.box.querySelectorAll('.now')) p.classList.remove('now'); if (!q) return; const p = [...this.box.querySelectorAll('p')].find((x) => (q.line ? x.dataset.line === q.line : x.dataset.you === q.you)); if (p) { p.classList.add('now'); if (this.row.length > 2) p.scrollIntoView({ block: 'nearest' }); } }
  stop() { this.job = null; if (this.now?.line) this.voice.stop(0.2); this.row.length = 0; this.now = null; this.mark(null); if (this.on) { this.on.classList.remove('on'); if (this.on.className.includes('all')) this.on.textContent = 'Play all'; this.on = null; } }
  tick(dt) { // one line after the other, never two at once
    if (!this.on) return; const n = this.now; if (n) { n.t += dt; if (n.line && this.voice.time(n.line) !== null ? !this.voice.over(n.line) : n.t < n.long) return; this.now = null; if (n.end) { this.stop(); return; } } const q = this.row.shift(); if (!q) return; this.now = q; q.t = 0; if (q.line) q.long = this.voice.say(q.line)?.long || 1.5 + words(q.line).length * 0.055; else if (q.you) this.voice.fx(q.id, 'send'); this.mark(q);
  }
}
