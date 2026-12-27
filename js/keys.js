// The keys you can use right now, at the left side of the screen. The list changes with what you are doing, a key lights up while you press it, and H hides the list.
import { name } from './settings.js'; import { onSize } from './frame.js';

const LOOK = ['mouse', 'Look around'], WASD = 'KeyW KeyA KeyS KeyD', FAST = ['ShiftLeft', 'Faster'], VIEW = ['KeyV', 'Change the view', 1], LOG = ['KeyL', 'Logbook', 1], MAP = ['KeyM', 'Map', 1], BACK = ['KeyB', 'Back to the boat', 1], INFO = ['KeyI', 'About the animal', 1], SOUND = ['KeyN', 'Sound on or off', 1], SETS = ['KeyO', 'Settings', 1], ZOOM = ['KeyZ', 'Hold to look closer'], LIGHT = ['KeyF', 'Flashlight'], HELMET = ['KeyF', 'Helmet lights'], RISE = ['Space KeyC', 'Up and down'];
// what you do: a title, and lines of keys and words. The lines with a 1 are the first to go when there is little room
const LISTS = {
  boat: ['On the boat', LOOK, [WASD, 'Walk'], ['ShiftLeft', 'Walk faster'], ['KeyE', 'Pick up, or jump in'], VIEW, LOG, MAP, SOUND, SETS],
  swim: ['Swimming', ['mouse', 'Look and steer'], [WASD, 'Swim'], RISE, FAST, LIGHT, ZOOM, ['KeyE', 'Use'], INFO, VIEW, LOG, MAP, BACK, SETS],
  walk: ['On the sea floor', LOOK, [WASD, 'Walk'], ['Space', 'Swim again'], FAST, LIGHT, ZOOM, INFO, VIEW, LOG, MAP, BACK, SETS],
  sub: ['Driving', ['mouse', 'Steer'], [WASD, 'Drive'], RISE, FAST, ['Digit2', 'Sonar pulse'], ['KeyR', 'Sonar range'], ['Digit4', 'Swim out'], ['Digit5', 'Stand up'], ['KeyF', 'Lights'], ZOOM, INFO, VIEW, LOG, MAP, BACK, SETS],
  cabin: ['In the cabin', LOOK, [WASD, 'Walk'], ['KeyE', 'Use'], ['Digit4', 'Swim out'], ['Digit5', 'Drive'], LOG, MAP, BACK, SETS],
  radio: ['On the radio', ['mouse', 'Choose what to say'], ['ArrowUp ArrowDown', 'Next answer'], ['Enter', 'Say it'], ['Escape', 'End the talk'], [WASD, 'Move']],
  screen: ['At the screen', ['ArrowLeft ArrowRight', 'Next animal'], ['Enter', 'Open its page'], ['KeyQ', 'Step back']],
}, HAND = { // the same on a phone or tablet
  boat: ['On the boat', ['drag', 'Look around'], ['stick', 'Walk'], ['Tap', 'Pick up what you see']],
  swim: ['Swimming', ['drag', 'Look and steer'], ['stick', 'Swim'], ['Up Down', 'Rise and sink'], ['Fast', 'Go faster'], ['Zoom', 'Hold to look closer']],
  walk: ['On the sea floor', ['drag', 'Look around'], ['stick', 'Walk'], ['Up', 'Swim again'], ['Zoom', 'Hold to look closer']],
  sub: ['Driving', ['drag', 'Steer'], ['stick', 'Forward, back, sideways'], ['Up Down', 'Rise and sink'], ['Fast', 'Go faster'], ['Zoom', 'Hold to look closer']],
  cabin: ['In the cabin', ['drag', 'Look around'], ['stick', 'Walk']], screen: ['At the screen', ['Tap', 'Pick an animal']],
};

for (const L of [LISTS, HAND]) for (const [to, from] of [['suit', 'swim'], ['suitwalk', 'walk']]) L[to] = L[from].map((q) => (q === LIGHT ? HELMET : q)); // the deep-diving suit has its lights on the helmet

for (const L of [LISTS, HAND]) L.bigsub = L.sub.flatMap((q) => (q[0] === 'Digit5' ? [q, ['Digit6', 'Take a rock sample'], ['Digit7', 'Drone bay']] : [q])); // the big submarine can do more

for (const [L, up, U] of [[LISTS, 'Space KeyC', 'KeyF'], [HAND, 'Up Down', '']]) { // the old heavy suit: it walks, and its ballast lifts it or lets it sink
  L.heavywalk = L.walk.map((q) => (q === LIGHT ? ['KeyF', 'Lamp'] : q[0] === 'Space' ? ['Space', 'Blow out ballast, rise'] : q[0] === 'Up' ? ['Up', 'Blow out ballast, rise'] : q)); L.heavy = ['In the water', ...L.heavywalk.slice(1).filter((q) => !['Space', 'Up'].includes(q[0])).map((q) => (q[0] === WASD || q[0] === 'stick' ? [q[0], 'Push a little'] : q))]; L.heavy.splice(3, 0, [up, 'Rise and sink']);
}

export class Keys {
  constructor(box, card, check, { touch, on, change }) { this.box = box; this.card = card; this.check = check; this.touch = touch; this.on = on; this.change = change; this.now = ''; this.caps = []; this.box.addEventListener('click', (e) => { if (e.target.closest('button')) { e.target.closest('button').blur(); this.flip(); } }); this.draw(); const ro = new ResizeObserver(() => this.fit()); ro.observe(card); ro.observe(document.getElementById('items')); onSize(() => this.fit()); }
  flip(on = !this.on) { if (on === this.on) return; this.on = on; this.draw(); this.change(on); }
  // what: one of the lists above, or '' for none
  show(what) { if (what === this.now) return; this.now = what; this.draw(); }
  draw() {
    const L = (this.touch ? HAND : LISTS)[this.now], make = (tag, text, cls) => { const n = document.createElement(tag); if (text) n.textContent = text; if (cls) n.className = cls; return n; }; this.box.hidden = !L; this.caps = []; if (!L) return;
    const b = make('button'); b.type = 'button'; b.setAttribute('aria-expanded', this.on); if (!this.touch) b.append(make('kbd', name('KeyH')), ' '); b.append(this.on ? 'Hide' : this.touch ? 'Help' : 'Keys'); b.setAttribute('aria-label', this.on ? 'Hide the keys' : 'Show the keys'); this.box.classList.toggle('off', !this.on); if (!this.on) { this.box.replaceChildren(b); return; }
    const top = make('header'); top.append(make('h2', L[0]), b); const dl = make('dl'); for (const [codes, text, less] of L.slice(1)) { const row = make('div', '', less ? 'less' : ''), dt = make('dt'); for (const c of codes.split(' ')) { const k = make('kbd', name(c)); this.caps.push([c, k]); dt.append(k); } row.append(dt, make('dd', text)); dl.append(row); } this.box.replaceChildren(top, dl); this.fit();
  }
  // Under water the list hangs above the card of an animal. While the card is there, only the lines that fit stay
  fit() {
    const rows = [...this.box.querySelectorAll('dl > div')], card = this.card, under = !this.touch && document.body.dataset.mode === 'dive', hud = this.box.parentNode, high = hud.clientHeight, H = hud.getBoundingClientRect(), bar = document.getElementById('items').getBoundingClientRect(), meets = !this.touch && bar.width > 0 && bar.left - H.left < this.box.offsetLeft + this.box.offsetWidth + 8, ledge = meets ? bar.top - H.top : high, floor = under && card.classList.contains('on') ? card.offsetTop : under ? ledge : high; this.box.classList.remove('gone'); for (const r of rows) r.hidden = false; if (!rows.length || this.box.hidden) return; if (!this.touch && !under && card.classList.contains('on')) { this.box.classList.add('gone'); return; } this.box.style.bottom = meets && !under ? `${high - ledge + 10}px` : ''; // in a narrow window the items at the bottom come this far
    const list = this.check, roof = !this.touch && document.body.dataset.mode === 'boat' && list.offsetParent ? list.offsetTop + list.offsetHeight + 10 : 8, tall = () => this.box.offsetTop + this.box.offsetHeight > floor - 8 || (!under && this.box.offsetTop < roof), last = [...rows.filter((r) => r.className).reverse(), ...rows.filter((r) => !r.className).reverse()]; while (last.length && tall()) last.shift().hidden = true; if (last.length < 3 && rows.length > 2) this.box.classList.add('gone');
  }
  // held: which keys are down now
  light(held) { if (this.on) for (const [c, k] of this.caps) { const d = !!(held[c] || (c === 'ShiftLeft' && held.ShiftRight)); if (d !== k.down) { k.down = d; k.classList.toggle('on', d); } } }
}
