// The radio between you and the people in the two old submarines. It runs a talk: who speaks, what you can answer, and what is remembered. What they say is in talks.js, and the sound of it in airwaves.js.
// There is one radio, so there is one talk at a time and one voice at a time. A line that has begun is never cut off by another line: everything waits in one row.
import { LINES, TALKS, WHO, words, answer, other } from './talks.js';

export const STATE = { NEW: 'NOT_DISCOVERED', FAR: 'OUT_OF_RANGE', NEAR: 'IN_INTERACTION_RANGE', LINK: 'RADIO_CONNECTING', SPEAK: 'CHARACTER_SPEAKING', WAIT: 'WAITING_FOR_PLAYER_RESPONSE', YOU: 'PLAYING_PLAYER_RESPONSE', END: 'CONVERSATION_ENDED' };
const RANGE = 16, EDGE = 25, LOST = 44; // in meters from the window: here you can call, here you are told to come closer, and here the line breaks
const make = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; }, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const reading = (s) => clamp(0.9 + s.length * 0.058, 1.6, 12); // how long a line stays when there is no voice to wait for

export class Radio {
  // o: el, voice (airwaves.js), saved() what is remembered of a talk, store(), touch, calm() no moving parts, free() the mouse is needed, done() and it is not needed any more
  constructor(o) {
    Object.assign(this, o); this.state = STATE.FAR; this.row = []; this.now = null; this.talk = null; this.meeting = null; this.hush = 99; this.list = []; this.cur = 0; this.menu = ''; this.waited = 0; this.next = null; this.log = [];
    const e = this.el, $ = (s) => e.querySelector(s); this.face = $('.face'); this.head = $('h2'); this.role = $('em'); this.sign = $('.sign'); this.bars = [...e.querySelectorAll('.wave i')]; this.say = $('.say'); this.ask = $('.ask');
    $('.bye').onclick = (x) => { x.stopPropagation(); this.end('button'); }; this.ask.addEventListener('pointermove', (x) => { const b = x.target.closest('button'); if (b) this.mark(+b.dataset.i); }); this.ask.addEventListener('focusin', (x) => { const b = x.target.closest('button'); if (b) this.mark(+b.dataset.i); }); this.ask.addEventListener('click', (x) => { const b = x.target.closest('button'); if (b) { x.stopPropagation(); this.choose(+b.dataset.i); } });
  }
  get on() { return !!this.talk; } // a talk is going on
  get who() { return this.now?.who || null; } // who is speaking at this moment
  get busy() { return !!this.now || this.row.length > 0; }
  set(s) { if (s === this.state) return; this.state = s; this.log.push(s); if (this.log.length > 60) this.log.shift(); this.el.dataset.state = s; this.sign.textContent = { [STATE.LINK]: 'Connecting', [STATE.SPEAK]: 'Receiving', [STATE.WAIT]: 'Your turn', [STATE.YOU]: 'Sending', [STATE.END]: 'Off the air' }[s] || 'Radio'; }

  /* ---------- meeting them ---------- */
  // m: { id, near, told, leaving, angle } the submarine that is here now, or null. free: nothing else is open, and you are under water
  update(dt, m, free) {
    dt = Math.min(dt, 0.25); if (m?.id !== this.meeting?.id) { if (this.talk) this.end('lost'); this.meeting = m ? { id: m.id, t: 0, near: 0, turned: 0, angle: null, stay: 0, said: new Set(), talked: false, asked: [], inside: false } : null; if (m) this.voice.ready(m.id); }
    if (m && free) this.voice.ready(m.id); const M = this.meeting; this.run(dt); if (!this.busy) this.hush += dt; this.wave(); if (!this.now) this.voice.rest();
    if (!M) { if (!this.on) this.set(STATE.FAR); return; }
    if (!m.told) { M.inside = false; this.set(STATE.NEW); return; } M.dist = m.near; M.inside = m.near < (M.inside ? EDGE : RANGE) && !m.leaving; M.near = M.inside ? M.near + dt : 0; if (M.inside) M.been = true;
    if (this.talk) {
      if (m.near > LOST || m.leaving) { this.end('lost'); return; } if (m.near > EDGE && this.state === STATE.WAIT && !M.warned) { M.warned = true; this.aside(this.talk.T.lost); } if (m.near < RANGE) M.warned = false;
      if (this.state === STATE.WAIT && free && (this.waited += dt) > 30 && !M.said.has('quiet')) { M.said.add('quiet'); this.aside(this.talk.T.quiet); } return;
    }
    if (this.state === STATE.END && this.hush < 1.2) return; if (!this.busy) this.set(M.inside ? STATE.NEAR : STATE.FAR);
    // they speak to you by themselves only now and then: when you come, when you swim around, when you stay, and when you go
    const T = TALKS[M.id], a = m.angle; if (M.inside && M.angle !== null) M.turned += Math.abs(wrap(a - M.angle)); M.angle = M.inside ? a : null; if (!free || this.busy) return; const once = (k, line) => { if (M.said.has(k)) return; M.said.add(k); this.transmit(line); };
    if (M.inside && M.near > 3 && !M.said.has('call') && !M.talked) once('call', T.call); else if (M.been && !M.said.has('leave') && this.hush > 2 && m.near < 90 && (m.leaving || m.near > EDGE + 3)) once('leave', T.leave); else if (M.inside && M.turned > 3.6 && this.hush > 14) once('around', T.around); else if (M.inside && M.near > 40 && M.talked && this.hush > 40) once('stay', T.stay);
  }
  get offer() { return !!this.meeting?.inside && !this.talk; } // you can call them now
  forget() { this.voice.stop(0.1); this.row.length = 0; this.now = null; this.talk = null; this.meeting = null; this.hide(); this.set(STATE.FAR); } // back on the boat

  /* ---------- one row of things to do ---------- */
  run(dt) {
    let n = this.now; if (n) { n.t += dt; if (n.line) { const at = this.voice.time(n.line); n.at = at === null ? n.t : at; this.light(n); if (at === null ? n.t < n.long : !this.voice.over(n.line)) return; } else if (n.t < n.long) return; this.now = null; n.done?.(); if (this.now) return; }
    n = this.row.shift(); if (!n) return; this.now = n; n.t = 0; if (n.line) this.speak(n); else if (n.you) this.send(n); else if (n.link) { this.set(STATE.LINK); this.voice.fx(this.talk?.id || this.meeting?.id, 'open'); this.write('', true); } else if (n.act) { this.now = null; n.act(); }
  }
  speak(n) {
    n.who = LINES[n.line][0]; const text = words(n.line), v = this.voice.say(n.line); n.long = v ? v.long : reading(text); n.words = v?.words || null; if (!n.aside) this.set(STATE.SPEAK); this.person(n.who); this.write(text); this.show(!this.talk);
    const done = n.done; n.done = () => { this.hush = 0; this.hear(n.line); done?.(); };
  }
  send(n) { n.long = clamp(0.5 + n.you.length * 0.028, 1, 2.2); this.set(STATE.YOU); this.voice.fx(this.talk.id, 'send'); this.list = []; this.draw(); this.write(n.you, true, 'you'); }
  hear(line) { const id = WHO[LINES[line][0]].of, S = this.saved(id); if (!S.heard.includes(line)) { S.heard.push(line); this.store(); } }
  // a line outside a talk: a voice on the radio, in a small panel
  transmit(line) { this.row.push({ line, aside: true, done: () => { this.row.push({ long: 0.7, quiet: true, done: () => { if (!this.talk && !this.busy) this.hide(); } }); } }); }
  // a remark while it is your turn. Your answers stay on the screen, and one you pick now is sent right after it
  aside(line) { this.waited = 0; this.row.push({ line, done: () => this.turn() }); }

  /* ---------- the talk ---------- */
  connect() {
    if (!this.offer) return false; const M = this.meeting, T = TALKS[M.id], S = this.saved(M.id); this.talk = { id: M.id, T, S, count: 0 }; this.menu = ''; this.waited = 0; this.next = null; this.last = null; this.list = []; this.free?.(); this.row = this.row.filter((n) => n.line); /* what is being said now may finish first */ M.said.add('call');
    this.row.push({ link: true, long: this.voice.long(M.id, 'open') || 1.4 }); const say = (L) => { for (const line of L) this.row.push({ line }); };
    if (!S.begun) { const left = T.first.filter((l) => !S.heard.includes(l)); if (left.length < T.first.length) say([T.still]); say(left.length ? left : T.first.slice(-1)); } else say(M.talked ? [T.still] : T.back);
    this.row.push({ act: () => { S.begun = true; this.store(); this.turn(); } }); if (!M.talked) { S.times++; this.store(); } M.talked = true; if (!this.now) { this.set(STATE.LINK); this.person(T.who[0]); this.write('', true); } this.draw(); this.show(false); return true;
  }
  choices() { // what you can say now
    const { T, S } = this.talk, has = (q) => S.asked.includes(q.id), bye = { bye: true, say: 'Goodbye.' }, most = this.touch ? 4 : 5; if (this.menu === 'again') return [...T.topics.filter(has).map((q) => ({ q, say: q.say, old: true })), { back: true, say: 'Something else' }, bye];
    if (!S.asked.length) return [...T.topics.filter((q) => q.start).map((q) => ({ q, say: q.say })), bye]; // the first question is theirs
    const rank = (q) => (q.after && q.after === this.last ? 0 : q.main ? 1 : q.after ? 2 : 3), L = T.topics.filter((q) => !has(q) && (!q.after || S.asked.includes(q.after))).map((q, i) => [rank(q) * 100 + i, q]).sort((x, y) => x[0] - y[0]).map(([, q]) => ({ q, say: q.say })).slice(0, most); if (L.length < most || S.all) L.push({ again: true, say: 'Can you tell me something again?' }); return [...L, bye];
  }
  turn() { // it is your turn
    if (!this.talk) return; if (this.next !== null) { const c = this.next; this.next = null; this.take(c); return; } this.set(STATE.WAIT); this.now = null; this.waited = 0; const was = this.list.map((c) => c.say).join(); this.list = this.choices(); if (this.list.map((c) => c.say).join() !== was) { this.cur = 0; this.draw(); }
  }
  mark(i) { if (!this.list.length) return; this.cur = (i + this.list.length) % this.list.length; [...this.ask.children].forEach((b, k) => { b.firstChild.classList.toggle('cur', k === this.cur); }); }
  choose(i = this.cur) { const c = this.list[i]; if (!this.talk || !c) return; this.mark(i); if (this.state === STATE.WAIT && !this.busy) this.take(c); else this.next = c; }
  take(c) {
    const { T, S } = this.talk; this.waited = 0; if (c.again || c.back) { this.menu = c.again ? 'again' : ''; this.cur = 0; this.list = []; this.turn(); return; }
    this.list = []; this.draw(); /* one press, one question */ this.row.push({ you: c.say }); if (c.bye) { for (const line of T.bye) this.row.push({ line }); this.row.push({ act: () => this.end('bye') }); return; }
    const q = c.q, L = answer(q, S.asked.filter((k) => k !== q.id)), by = LINES[L[0]][0], old = S.asked.includes(q.id); if (old && T.once[by]) this.row.push({ line: T.once[by] }); for (const line of L) this.row.push({ line }); this.row.push({ act: () => this.answered(q, by, old) });
  }
  answered(q, by, old) { // sometimes they add something of their own, which depends on what you asked and whom you met
    const { T, S, id } = this.talk, M = this.meeting; if (!old) { S.asked.push(q.id); this.talk.count++; } this.last = q.id; if (this.menu === 'again' && old) this.menu = 'again'; else this.menu = ''; const n = this.talk.count, extra = [];
    if (!old) { if (!S.all && T.topics.every((k) => S.asked.includes(k.id))) { S.all = true; extra.push(T.all); } else if (!S.met && this.saved(other(id)).begun) { S.met = true; extra.push(T.met); } else if (n === 2 || n === 4) { const line = T.more[by].find((l) => !M.said.has(l)); if (line) { M.said.add(line); extra.push(line); } } } this.store();
    for (const line of extra) this.row.push({ line }); this.row.push({ act: () => this.turn() });
  }
  end(how) { // 'bye' after their goodbye, 'key' or 'button' when you hang up, 'lost' when you are too far away
    if (!this.talk) return; const id = this.talk.id; if (this.now?.line) this.voice.stop(0.35); this.row.length = 0; this.now = null; this.talk = null; this.next = null; this.list = []; this.menu = ''; this.hush = 0; this.how = how; this.voice.fx(id, 'close'); this.set(STATE.END); this.draw(); if (how === 'lost') { this.write('Signal lost', true); this.row.push({ long: 1.6, quiet: true, done: () => this.hide() }); } else this.hide(); this.done?.();
  }
  // a key while a talk is going on. Gives back true when the key was for the radio
  key(code) {
    if (!this.talk) return false; if (code === 'Escape') { this.end('key'); return true; } const d = /^(?:Digit|Numpad)([1-9])$/.exec(code); if (d) { if (this.list[d[1] - 1]) this.choose(d[1] - 1); return true; }
    if (code === 'ArrowUp' || code === 'ArrowDown') { this.mark(this.cur + (code === 'ArrowUp' ? -1 : 1)); this.ask.children[this.cur]?.scrollIntoView({ block: 'nearest' }); return true; } if (code === 'Enter' || code === 'NumpadEnter') { if (this.ask.contains(document.activeElement) || this.el.contains(document.activeElement)) return true; this.choose(); return true; } return code === 'KeyE';
  }

  /* ---------- the panel ---------- */
  show(small) { this.el.classList.toggle('mini', small); this.el.hidden = false; document.body.classList.toggle('radio', !small); }
  hide() { this.el.hidden = true; document.body.classList.remove('radio'); }
  person(id) { const w = WHO[id]; if (this.shown === id) return; this.shown = id; this.head.textContent = w.name; this.role.textContent = w.role; this.face.style.backgroundPosition = `${w.face * 50}% 0`; this.face.setAttribute('aria-label', w.name); }
  write(text, now, cls = '') { this.say.className = `say ${cls}`; this.lit = 0; this.say.replaceChildren(...(text ? text.split(' ').flatMap((w, i) => [i ? ' ' : '', make('span', now ? 'on' : '', w)]).filter((x) => x !== '') : [])); this.spans = [...this.say.children]; if (!text) this.say.textContent = this.state === STATE.LINK ? 'Opening the channel' : ''; }
  light(n) { const S = this.spans, w = n.words; let i = this.lit; while (i < S.length && (w ? (w[i] ?? 0) <= n.at + 0.04 : (i / S.length) * n.long * 0.92 <= n.at)) S[i++].className = 'on'; this.lit = i; } // the words come up as they are spoken
  draw() { this.ask.replaceChildren(...this.list.map((c, i) => { const li = make('li'), b = make('button', c.bye ? 'end' : c.again || c.back ? 'more' : ''); b.type = 'button'; b.dataset.i = i; if (!this.touch && i < 9) b.append(make('kbd', '', String(i + 1))); b.append(make('span', '', c.say)); if (i === this.cur) b.classList.add('cur'); li.append(b); return li; })); this.ask.hidden = !this.list.length; this.ask.scrollTop = 0; }
  wave() { if (this.el.hidden) return; const l = this.now?.line ? this.voice.level() : 0, still = this.calm(); if (still) { if (this.flat !== !!l) { this.flat = !!l; this.bars.forEach((b, i) => { b.style.transform = `scaleY(${l ? [0.4, 0.8, 0.55, 1, 0.6, 0.85, 0.35][i % 7] : 0.12})`; }); } return; } const t = performance.now() / 1000; this.bars.forEach((b, i) => { b.style.transform = `scaleY(${(0.12 + clamp(l * 1.5, 0, 0.88) * (0.45 + 0.55 * Math.abs(Math.sin(t * (7 + i * 1.7) + i * 1.9)))).toFixed(3)})`; }); }
}
