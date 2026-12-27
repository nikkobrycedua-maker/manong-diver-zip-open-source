// What is on the screen of the laptop: the map, every animal you have met, and the history pages.
import { Atlas } from './atlas.js';
import { PLACES } from './terrain.js'; import { onSize } from './frame.js';
import { openAnimal, setPhoto, photoOf, range } from './about.js';
import { historyCards, openPast, HISTORY } from './history.js';

const nf = new Intl.NumberFormat('en'), $ = (id) => document.getElementById(id), make = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; };
const TABS = { map: 'Map', animals: 'Ani', history: 'His' };

export class Logbook {
  // o: { lap, ANIMALS, ZONES, found, past, seen, sonar, P, touch, spots, trail, sub, mark, setMark, replay, portrait, best, depth, sing, opened, closed }
  constructor(o) {
    this.o = o; this.box = $('log'); this.scr = $('scr'); this.tab = 'animals'; this.sheet = null; this.stale = true; this.shown = 0; this.zones = []; this.clock = 0; this.from = null;
    this.atlas = new Atlas({ canvas: $('mapView'), side: $('mapSide'), P: o.P, touch: o.touch, seen: o.seen, met: o.found, spots: o.spots, trail: o.trail, sub: o.sub, mark: o.mark, setMark: o.setMark, animal: (id) => o.ANIMALS.find((a) => a.id === id), openAnimal: (a) => this.animal(a), sing: () => o.sing('click') });
    for (const t in TABS) { const b = $(`t${TABS[t]}`); b.onclick = () => { o.sing('click'); this.go(t); }; b.onkeydown = (e) => { const L = Object.keys(TABS), d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (!d) return; e.preventDefault(); const n = L[(L.indexOf(t) + d + L.length) % L.length]; this.go(n); $(`t${TABS[n]}`).focus(); }; }
    $('logX').onclick = () => this.shut(); $('infoX').onclick = $('pastX').onclick = () => { o.sing('click'); this.back(); }; $('zIn').onclick = () => this.atlas.zoom(1.7); $('zOut').onclick = () => this.atlas.zoom(1 / 1.7); $('zMe').onclick = () => this.atlas.me();
    for (const [id, k] of [['lLife', 'life'], ['lPath', 'path']]) $(id).onclick = () => { const v = (this.atlas.show[k] = !this.atlas.show[k]); $(id).setAttribute('aria-pressed', v); o.sing('click'); };
    this.box.addEventListener('cancel', (e) => { e.preventDefault(); if (this.sheet && !this.from) this.back(); else this.shut(); }); this.box.addEventListener('close', () => this.gone()); this.box.addEventListener('pointerdown', (e) => { if (e.target === this.box) this.shut(); });
    $('find').addEventListener('input', () => this.filter()); this.eyes = new IntersectionObserver((L) => { for (const e of L) if (e.isIntersecting) { this.eyes.unobserve(e.target); e.target.load?.(); } }, { root: $('aniList'), rootMargin: '300px' }); onSize(() => { if (this.open) o.lap.layout(); });
  }
  get open() { return this.box.open; }
  show(tab = this.tab, page = null) { // page: open straight at this animal
    if (!this.open) { document.exitPointerLock?.(); this.scr.classList.remove('up'); this.o.lap.show(); this.box.showModal(); this.o.lap.layout(); this.o.sing('open'); this.o.opened?.(); this.atlas.follow = true; } this.count(); this.from = null; this.go(tab); if (page) { this.animal(page); this.from = page; } if (this.o.lap.k >= 1) this.scr.classList.add('up'); else this.scr.focus({ preventScroll: true });
  }
  shut() { if (this.open) this.box.close(); }
  gone() { if (this.open) return; this.back(true); this.o.lap.hide(); this.o.sing('shut'); this.o.closed?.(); }
  key(code) { // keys of the game that also work here
    if (/^(input|textarea)$/i.test(document.activeElement?.tagName)) return; if (code === 'KeyL') this.shut(); else if (code === 'KeyM') { if (this.tab === 'map' && !this.sheet) this.shut(); else this.go('map'); } else if (code === 'KeyI' && this.sheet) { if (this.from) this.shut(); else this.back(); }
  }
  go(tab) {
    this.back(true); this.from = null; this.tab = tab; for (const t in TABS) { const on = t === tab, b = $(`t${TABS[t]}`); b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; $(`p${TABS[t]}`).hidden = !on; }
    if (tab === 'animals') this.animals(); if (tab === 'history') this.history(); if (tab === 'map') this.atlas.start();
  }
  count() { const { found, ANIMALS, seen, past, P } = this.o; $('nAni').textContent = `${found.size} of ${ANIMALS.length}`; $('nMap').textContent = `${seen.size} of ${PLACES.length} places`; $('nHis').textContent = `${past.size} of ${HISTORY.length}`; $('nowB').textContent = `${nf.format(this.o.best())} m`; }
  /* ---------- animals ---------- */
  animals() {
    const { ANIMALS, ZONES, found } = this.o; if (!this.stale && this.shown === found.size) return; this.stale = false; this.shown = found.size; this.eyes.disconnect(); const out = [], jump = []; this.zones = [];
    ZONES.forEach((z, i) => {
      const L = ANIMALS.filter((a) => a.d >= z.d && a.d < (ZONES[i + 1]?.d ?? 1e9)).sort((a, b) => found.has(b.id) - found.has(a.id) || a.d - b.d); if (!L.length) return; const s = make('section'), h = make('h3', '', z.name), g = make('div', 'cards'), n = L.filter((a) => found.has(a.id)).length; h.append(make('span', '', `from ${nf.format(z.d)} m, ${n} of ${L.length} met`)); s.append(h, g);
      for (const a of L) {
        if (!found.has(a.id)) { const c = make('div', 'an no'); c.append(make('span', 'ph', '?'), make('b', '', 'Not met yet'), make('span', '', `Look around ${nf.format(a.d)} m`)); c.words = ''; g.append(c); continue; }
        const c = make('button', 'an'), ph = make('span', 'ph'); c.type = 'button'; c.append(ph, make('b', '', a.name), make('span', '', range(a))); c.words = `${a.name} ${a.sci}`.toLowerCase(); c.onclick = () => { this.o.sing('click'); this.back0 = c; this.animal(a); }; c.load = () => { const cv = () => { const q = make('canvas'); q.width = 480; q.height = 184; ph.replaceChildren(q); this.o.portrait(a, q); }; if (!photoOf(a)) { cv(); return; } const i = make('img'); i.alt = ''; ph.append(i); setPhoto(i, a, cv); i.alt = ''; }; this.eyes.observe(c); g.append(c);
      } out.push(s); const b = make('button', '', z.name); b.type = 'button'; b.append(make('span', '', `${n}/${L.length}`)); b.onclick = () => { this.o.sing('click'); $('find').value = ''; this.filter(); $('aniList').scrollTo({ top: s.offsetTop - $('aniList').offsetTop, behavior: this.o.lap.still ? 'auto' : 'smooth' }); }; jump.push(b); this.zones.push([s, b]);
    }); $('aniList').replaceChildren(...out, make('p', 'end', 'In the game, very small animals are drawn larger than life so that you can see them.')); $('zones').replaceChildren(...jump); this.filter();
  }
  filter() { const q = $('find').value.trim().toLowerCase(); let any = false; for (const [s] of this.zones) { let n = 0; for (const c of s.lastChild.children) { const on = !q || (c.words && c.words.includes(q)); c.hidden = !on; n += on; } s.hidden = !n; any ||= n > 0; } let e = $('nobody'); if (!any && q) { e ||= $('aniList').appendChild(Object.assign(make('p', 'end'), { id: 'nobody' })); e.textContent = `You have not met an animal called “${$('find').value.trim()}” yet.`; e.hidden = false; } else if (e) e.hidden = true; }
  animal(a) { this.leave(); openAnimal($('info'), a, (cv) => this.o.portrait(a, cv)); const s = this.o.spots[a.id], b = $('infoMap'); b.hidden = !s; b.onclick = () => { this.o.sing('click'); this.go('map'); this.atlas.choose({ kind: 'life', id: a.id, x: s[0], z: s[1], d: s[2] }); this.atlas.go(s[0], s[1], 1.6); }; this.page($('info')); }
  /* ---------- history ---------- */
  book(talk) { return { met: this.o.past, sonar: this.o.sonar, replay: this.o.replay, rescued: this.o.rescued?.(), talk }; } // talk: straight to the radio talk on the page
  history() { const [, g] = historyCards(this.book(), (h, talk) => { this.o.sing('click'); this.leave(); openPast($('past'), h, this.book(talk)); this.page($('past')); }); const at = $('hisList').scrollTop; $('hisList').replaceChildren(make('p', 'lead', 'Wrecks and people you can find on the way down. The sonar can lead you to them.'), g); $('hisList').scrollTop = at; }
  /* ---------- pages on top ---------- */
  leave() { this.o.replay?.stop(); if (this.sheet) this.sheet.hidden = true; this.sheet = null; this.was = document.activeElement; this.wasAt = [...$('hisList').querySelectorAll('button')].indexOf(this.was); }
  page(n) { this.sheet = n; n.hidden = false; $(`p${TABS[this.tab]}`).inert = true; n.querySelector('header button').focus({ preventScroll: true }); }
  back(quiet) { this.o.replay?.stop(); const n = this.sheet; if (!n) return; n.hidden = true; this.sheet = null; this.from = null; $(`p${TABS[this.tab]}`).inert = false; if (n.id === 'past' && this.open) this.history(); if (quiet) return; if (this.was?.isConnected) this.was.focus({ preventScroll: true }); else if (n.id === 'past') $('hisList').querySelectorAll('button')[this.wasAt]?.focus({ preventScroll: true }); }
  tick(dt) {
    const l = this.o.lap; if (!this.open) return; if (l.k > 0.93) this.scr.classList.add('up'); if ((this.clock -= dt) <= 0) { this.clock = 0.25; const d = this.o.depth(); $('nowD').textContent = d === null ? 'On the boat' : `${nf.format(Math.max(0, Math.round(d)))} m`; this.count(); }
    if (this.tab === 'map' && !this.sheet) this.atlas.tick(dt); this.o.replay?.tick(dt);
  }
}
