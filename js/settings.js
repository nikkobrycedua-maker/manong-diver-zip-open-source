// What the player chose in the settings, kept on this computer. The menu itself is in options.js, and main.js does what they ask for.
const KEY = 'manong-diver-settings-1', touch = matchMedia('(pointer: coarse)').matches;
export const DEFAULTS = {
  // graphics and display
  win: 'windowed', size: 'page', res: 'auto', fps: 0, level: 'high', auto: true, shadow: 'high', texture: 'high', aa: 4, bright: 100, shake: true, blur: false, fx: true,
  // sound, in percent
  master: 100, music: 100, sfx: 100, ambient: 100, animals: 100, voice: 100, mute: false,
  // playing
  drag: 100, mouse: 100, subs: false, hints: true, guide: true, autosave: true, marks: true, autolamp: true,
  // keys: the game's own key, and the one you chose instead
  invert: false, keys: {},
  // easier to see, hear and stand
  subSize: 'medium', subBack: true, colour: 'off', calm: false, still: false, contrast: false,
};
// The four levels of quality also set these three, which you can then change by themselves
export const LEVELS = { low: { shadow: 'low', texture: 'low', aa: 0 }, medium: { shadow: 'medium', texture: 'medium', aa: 2 }, high: { shadow: 'high', texture: 'high', aa: 4 }, ultra: { shadow: 'ultra', texture: 'ultra', aa: 8 } };
export const set = { ...DEFAULTS, keys: {} }; export const place = {}; // place: where the small window lies on the page
const copy = (o) => ({ ...o, keys: { ...o.keys } }), OK = { win: ['full', 'borderless', 'windowed'], level: Object.keys(LEVELS), shadow: ['off', 'low', 'medium', 'high', 'ultra'], texture: Object.keys(LEVELS), aa: [0, 2, 4, 8], fps: [0, 30, 60, 120], subSize: ['small', 'medium', 'large'], colour: ['off', 'protan', 'deutan', 'tritan'] };
// takes over only what makes sense, so an old or damaged file can never break the game
export function take(from) { for (const k in DEFAULTS) { const v = from?.[k]; if (k === 'keys') { set.keys = {}; for (const [a, b] of Object.entries(v || {})) if (ACTIONS.some((q) => q[0] === a) && typeof b === 'string') set.keys[a] = b; continue; } if (typeof v !== typeof DEFAULTS[k] || (OK[k] && !OK[k].includes(v)) || (typeof v === 'number' && !(v >= 0 && v <= 300))) set[k] = DEFAULTS[k]; else set[k] = v; } turnKeys(); }
export const values = () => copy(set), defaults = () => copy(DEFAULTS);
export const keep = () => { try { localStorage.setItem(KEY, JSON.stringify({ ...set, place })); return true; } catch { return false; } }; // storage can be off
export const forget = () => { try { localStorage.removeItem(KEY); } catch { /* storage is off */ } };

/* ---------- the keys ---------- */
export const ACTIONS = [
  ['KeyW', 'Forward', 'Moving'], ['KeyS', 'Back', 'Moving'], ['KeyA', 'Left', 'Moving'], ['KeyD', 'Right', 'Moving'], ['Space', 'Up', 'Moving'], ['KeyC', 'Down', 'Moving'], ['ShiftLeft', 'Faster', 'Moving'],
  ['KeyE', 'Use, pick up, get in', 'Doing'], ['KeyF', 'Flashlight', 'Doing'], ['KeyZ', 'Look closer', 'Doing'], ['KeyR', 'Sonar range of the submarine', 'Doing'], ['Digit1', 'Item 1', 'Doing'], ['Digit2', 'Item 2', 'Doing'], ['Digit3', 'Item 3', 'Doing'], ['Digit4', 'Item 4, swim out of the submarine', 'Doing'], ['Digit5', 'Item 5, stand up or drive', 'Doing'], ['Digit6', 'Item 6, robot arms of the Leviathan-V', 'Doing'], ['Digit7', 'Item 7, drone bay of the Leviathan-V', 'Doing'], ['KeyB', 'Back to the boat', 'Doing'],
  ['KeyV', 'First or third person', 'Screen'], ['KeyL', 'Logbook', 'Screen'], ['KeyM', 'Map', 'Screen'], ['KeyI', 'About the animal', 'Screen'], ['KeyN', 'Sound on or off', 'Screen'], ['KeyH', 'Show or hide the keys', 'Screen'], ['KeyO', 'Settings', 'Screen'],
];
const NAMES = { Space: 'Space', ShiftLeft: 'Shift', ShiftRight: 'Right Shift', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Escape: 'Esc', Backquote: '`', Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']', Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/', Backslash: '\\', Backspace: 'Bksp', CapsLock: 'Caps', PageUp: 'PgUp', PageDown: 'PgDn', NumpadAdd: 'Num +', NumpadSubtract: 'Num -', NumpadMultiply: 'Num *', NumpadDivide: 'Num /', NumpadDecimal: 'Num .', mouse: 'Mouse', drag: 'Drag', stick: 'Stick' };
export const keyName = (code) => NAMES[code] || code.replace(/^(Key|Digit)/, '').replace(/^Numpad/, 'Num ');
export const bound = (code, keys = set.keys) => keys[code] || code; // the key that does what this key did at the start
export const name = (code) => keyName(bound(code)); // and what is printed on it
let back = {}; function turnKeys() { back = {}; for (const [a] of ACTIONS) back[bound(a)] = a; }
// the key that was pressed, as the game knows it. A key that gave its work to another one does nothing
export const real = (code) => back[code] || (ACTIONS.some((q) => q[0] === code) ? '' : code);
// Some keys are never free: the browser or the system uses them, and Ctrl with another key can close the page
export const free = (code) => !/^(Escape|Enter|Tab|F\d+|Control|Alt|Meta|OS|Context|Print|Browser|Media|Audio|Launch|$)/.test(code);
// gives an action a new key. When another action has that key already, the two change places
export function rebind(keys, action, code) { const old = bound(action, keys), other = ACTIONS.find((q) => q[0] !== action && bound(q[0], keys) === code); const put = (a, c) => { if (c === a) delete keys[a]; else keys[a] = c; }; put(action, code); if (other) put(other[0], old); return other?.[1] || ''; }

// Colors that are hard to tell apart get their difference moved into colors that are easy to see (Machado 2009 for how the eye sees them, and the usual way of putting the lost part back)
const SIM = { protan: [0.152286, 1.052583, -0.204868, 0.114503, 0.786281, 0.099216, -0.003882, -0.048116, 1.051998], deutan: [0.367322, 0.860646, -0.227968, 0.280085, 0.672501, 0.047413, -0.01182, 0.04294, 0.968881], tritan: [1.255528, -0.076749, -0.178779, -0.078411, 0.930809, 0.147602, 0.004733, 0.691367, 0.3039] }, PUT = { protan: [0, 0, 0, 0.7, 1, 0, 0.7, 0, 1], deutan: [0, 0, 0, 0.7, 1, 0, 0.7, 0, 1], tritan: [1, 0, 0.7, 0, 1, 0.7, 0, 0, 0] };
export function colourHelp(kind) { const S = SIM[kind], P = PUT[kind]; if (!S) return null; const I = [1, 0, 0, 0, 1, 0, 0, 0, 1], D = I.map((v, i) => v - S[i]); return I.map((v, i) => { const r = Math.floor(i / 3), c = i % 3; return +(v + P[r * 3] * D[c] + P[r * 3 + 1] * D[3 + c] + P[r * 3 + 2] * D[6 + c]).toFixed(5); }); } // nine numbers, row by row

if (touch) { DEFAULTS.aa = 0; }
try { const o = JSON.parse(localStorage.getItem(KEY) || 'null'); take(o || DEFAULTS); const p = o?.place; if (p && [p.x, p.y, p.w, p.h].every(Number.isFinite)) Object.assign(place, { x: p.x, y: p.y, w: p.w, h: p.h }); } catch { take(DEFAULTS); }
