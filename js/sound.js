// Everything you hear, except the music. The sound effects were made with ElevenLabs (see CREDITS.md) and come as four files, each with many short sounds one after the other. sounds.js knows where every one of them begins.
// The music is played live by the browser. When the files can't be loaded, plainsound.js takes over with a simple version of every sound.
import { PACKS, MARK } from './sounds.js';
import { SONGS } from './songs.js';
import * as plain from './plainsound.js';
import { load } from './load.js';

let ac, out, seaIn = null, muted = false, under = false, zone = -1, nextBreath = 0, lost = false, lastUi = 0, lastFound = 0; const N = {}, bank = {}, last = {};
export const played = [], heard = []; // for the tests: the last sounds, and the last calls of dolphins and whales
// Every sound goes through one of five mixers, so that you can set how loud each kind is: sfx (what you and your gear do, and the buttons), music, ambient, animals, and voice (the radio, see airwaves.js)
const bus = {}, vol = { master: 1, music: 1, sfx: 1, ambient: 1, animals: 1, voice: 1 }, KINDS = ['music', 'sfx', 'ambient', 'animals', 'voice'], loud = () => (muted ? 0 : 0.8 * vol.master), clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), any = (a, b) => a + Math.random() * (b - a);
const or = (mine, simple) => (...a) => (lost ? simple(...a) : mine(...a)); // the simple sound takes over when there are no files

/* ---------- the files ---------- */
const URLS = Object.keys(PACKS); for (const u of URLS) load.bring(u, PACKS[u].mb); let opening = null;
const Off = window.OfflineAudioContext || window.webkitOfflineAudioContext, read = (data) => new Promise((ok, no) => { new Off(1, 1, 44100).decodeAudioData(data, ok, no)?.catch?.(no); });
// cuts one file into its sounds. A short tick at the beginning shows how much silence this browser puts in front of an MP3
function cut(b, clips) {
  const sr = b.sampleRate, first = b.getChannelData(0); let i = 0; while (i < sr && Math.abs(first[i]) < 0.25) i++; const shift = i < sr ? i / sr - MARK : 0;
  for (const [name, L, round] of clips) bank[name] = L.map(([at, long]) => { const from = Math.max(0, Math.round((at + shift) * sr)), n = Math.min(b.length - from, Math.round((long + (round ? 0.4 : 0)) * sr)), c = new AudioBuffer({ length: n, numberOfChannels: b.numberOfChannels, sampleRate: sr }); for (let k = 0; k < b.numberOfChannels; k++) c.copyToChannel(b.getChannelData(k).subarray(from, from + n), k); if (round) c.round = long; return c; });
}
function unpack() { // once: reads all sounds, behind the loading screen. They are all there, or the simple ones are used
  return opening ||= Promise.all(URLS.map((u) => load.take(u).then(read).then((b) => cut(b, PACKS[u].clips)))).then(() => { if (ac) background(); }).catch((e) => { console.info('Playing the simple sounds:', e?.message || e); lost = true; if (ac) { ac.close?.(); ac = null; plain.start(); } });
}
export async function tune(rest, stop) { await unpack(); if (lost) await plain.tune(rest, stop); }

/* ---------- the mixers ---------- */
const G = (v, to = bus.sfx) => { const g = ac.createGain(); g.gain.value = v; g.connect(to); return g; }, F = (type, f, q, to) => { const n = ac.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; n.connect(to); return n; };
export function volumes(v) { plain.volumes(v); for (const k in vol) if (v[k] !== undefined) vol[k] = Math.max(0, v[k] / 100) ** 1.6; if (!ac) return; const t = ac.currentTime; out.gain.setTargetAtTime(loud(), t, 0.05); for (const k of KINDS) bus[k].gain.setTargetAtTime(vol[k] * soft(k), t, 0.05); } // in percent. The ear hears loudness in steps, so half way is a good deal softer than half
let dim = 1; const soft = (k) => (k === 'voice' ? 1 : dim);
export function duck(v) { if (v === dim) return; dim = v; if (ac) for (const k of KINDS) bus[k].gain.setTargetAtTime(vol[k] * soft(k), ac.currentTime, v < 1 ? 0.12 : 0.5); } // everything else gets softer while somebody speaks on the radio
export const wires = () => (ac && !lost ? { ac, bus } : null); // for airwaves.js
export function mute(v) { muted = v; plain.mute(v); if (ac) out.gain.setTargetAtTime(loud(), ac.currentTime, v ? 0.1 : 0.02); }
export const isMuted = () => muted;
export const levels = () => (lost ? plain.levels() : ac ? { all: +out.gain.value.toFixed(2), ...Object.fromEntries(KINDS.map((k) => [k, +bus[k].gain.value.toFixed(2)])) } : null); // how loud each kind is right now, for the tests
export const state = () => ({ lost, ready: Object.keys(bank).length, loops: Object.fromEntries(['sea', 'water', 'deep', 'sub', 'suit'].map((k) => [k, N[k] ? +N[k].gain.value.toFixed(3) : null])) }); // for the tests

export function start() {
  if (lost) { plain.start(); return; } unpack(); if (ac) { if (ac.state !== 'running') ac.resume?.(); return; }
  try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
  ac.resume?.(); out = ac.createGain(); out.gain.value = loud(); for (const k of KINDS) { bus[k] = ac.createGain(); bus[k].gain.value = vol[k] * soft(k); bus[k].connect(out); } const comp = ac.createDynamicsCompressor(); out.connect(comp); comp.connect(ac.destination);
  N.birds = G(0.0001, bus.animals); N.pad = G(0.0001, bus.music); const lp = F('lowpass', 420, 0.6, N.pad); N.osc = [0, 1, 2, 3].map((i) => { const o = ac.createOscillator(), g = G(i ? 0.16 : 0.26, lp); o.type = i % 2 ? 'triangle' : 'sine'; o.detune.value = (i - 1.5) * 5; o.connect(g); o.start(); return o; }); // the music
  if (bank['loop-sea']) background();
}
function background() { // the sounds that go on and on: they all run from the start, and scene() says which ones you hear
  if (N.sea) return; for (const [k, name, to] of [['sea', 'loop-sea', bus.ambient], ['water', 'loop-underwater', bus.ambient], ['deep', 'loop-deep', bus.ambient], ['sub', 'loop-submarine', bus.sfx], ['suit', 'loop-suit', bus.sfx]]) { const b = bank[name][0], s = ac.createBufferSource(); N[k] = G(0.0001, to); s.buffer = b; s.loop = true; s.loopStart = 0.2; s.loopEnd = 0.2 + b.round; s.connect(N[k]); s.start(0, 0.2 + Math.random() * b.round); N[`${k}Run`] = s; }
}

/* ---------- playing one sound ---------- */
function choose(name) { const L = bank[name]; if (!L) return null; let i = Math.floor(Math.random() * L.length); if (L.length > 1 && i === last[name]) i = (i + 1) % L.length; last[name] = i; return L[i]; } // never the same one twice in a row
// v: how loud, rate: faster is higher, at: seconds from now, long: stop after this many seconds. Gives back how long it takes
function play(name, { v = 1, rate = 1, to = bus.sfx, at = 0, long = 0, fade = 0 } = {}) {
  if (!ac) return 0; const b = choose(name); if (!b) return 0; const t = ac.currentTime + at, s = ac.createBufferSource(), g = G(v, to), d = b.duration / rate; s.buffer = b; s.playbackRate.value = rate; s.connect(g); if (fade) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + fade); }
  s.start(t); if (long && long < d) { g.gain.setTargetAtTime(0.0001, t + long - 0.25, 0.08); s.stop(t + long + 0.15); } s.onended = () => { s.disconnect(); g.disconnect(); }; played.push([name, +v.toFixed(3), +rate.toFixed(2)]); if (played.length > 80) played.shift(); return long || d;
}

/* ---------- the background: sea and wind, water, the deep, the motors, the music ---------- */
const CH = [[130.8, 196, 293.7, 392], [110, 164.8, 246.9, 329.6], [87.3, 130.8, 207.7, 261.6], [65.4, 98, 155.6, 196], [51.9, 77.8, 116.5, 185]];
export const scene = or(({ isUnder, zoneIndex, rig, speed = 0 }) => {
  if (!ac) return; const t = ac.currentTime, go = (n, v, s) => n?.gain.setTargetAtTime(Math.max(0.0001, v), t, s), down = clamp(zoneIndex / 2), hull = rig === 'scuba' ? 1 : 0.55; under = isUnder;
  go(N.sea, isUnder ? 0 : 0.5, 0.25); go(N.birds, isUnder ? 0 : 1, 0.25); go(N.water, isUnder ? 0.42 * (1 - 0.75 * down) * hull : 0, 0.4); go(N.deep, isUnder ? 0.5 * down * hull : 0, 1.2); go(N.pad, isUnder ? 0.13 : 0, 2);
  for (const k of ['sub', 'suit']) { const on = isUnder && rig === k; go(N[k], on ? (k === 'sub' ? 0.13 + speed * 0.2 : 0.07 + speed * 0.12) : 0, 0.4); if (on) N[`${k}Run`]?.playbackRate.setTargetAtTime(0.85 + speed * 0.4, t, 0.5); }
  if (zoneIndex !== zone && CH[zoneIndex]) { zone = zoneIndex; N.osc.forEach((o, i) => o.frequency.setTargetAtTime(CH[zone][i], t, 3)); }
}, plain.scene);

/* ---------- buttons and notices ---------- */
const ui = (name, v) => { const t = performance.now(); if (t - lastUi < 70) return; lastUi = t; play(name, { v }); }; // one press, one sound, also when two parts of the game ask for it
export const click = or(() => ui('ui-click', 0.5), plain.click), flip = or(() => ui('ui-switch', 0.5), plain.click), dive = or(() => ui('ui-start', 0.6), plain.click);
export const found = or((big) => { const t = performance.now(); if (t - lastFound < 700) return; lastFound = t; play(big ? 'found-big' : 'found-small', { v: big ? 0.6 : 0.5 }); }, plain.found); // something new: an animal, a place, a wreck, a person
export const tick = or(() => { play('gear-check', { v: 0.6, rate: any(0.94, 1.06) }); }, plain.tick);

/* ---------- you and your gear ---------- */
export const splash = or(() => { play('splash-big', { v: 0.85 }); }, plain.splash), ping = or((v = 0.18) => { play('sonar-ping', { v }); }, plain.ping), creak = or(() => { play('hull-creak', { v: any(0.4, 0.6), rate: any(0.88, 1.05) }); }, plain.creak);
export const breathe = or((t, onExhale, slow = 1, closed = false) => { // in through the regulator, and bubbles out. closed: inside the helmet of the suit, where the bubbles are missing
  if (t < nextBreath) return; nextBreath = t + 4.4 * slow; if (closed) { play('helmet-in', { v: 0.25, rate: any(0.95, 1.04) }); play('helmet-out', { v: 0.24, rate: any(0.94, 1.03), at: 2.1 }); } else { play('breath-in', { v: 0.25, rate: any(0.95, 1.05) }); play('breath-out', { v: 0.32, rate: any(0.94, 1.06), at: 1.85 }); } setTimeout(onExhale, 1900);
}, plain.breathe);
export const step = or((v = 1.4, run = 0, floor = 'wood') => { play(`steps-${floor}`, { v: clamp((0.3 + 0.25 * v) * any(0.85, 1.1) * (1 + 0.25 * run), 0, 0.9) * (floor === 'sand' ? 0.8 : 0.55), rate: any(0.94, 1.07) }); }, plain.step); // floor: wood, metal, sand
export const thump = or((v = 0.5, kind = 'soft') => { play(`thump-${kind}`, { v: 0.2 + 0.7 * clamp(v), rate: any(0.92, 1.06) }); }, plain.thump); // kind: soft, wood, metal
export const kick = or(() => { play('splash-small', { v: 0.45, rate: 0.55, to: F('lowpass', 900, 0.5, bus.sfx) }); }, () => plain.tick(2)); // one strong kick with the fins, or a push of the thrusters
export const hatch = or(() => { play('hatch', { v: 0.6 }); }, () => { plain.thump(0.55); }), hatchShut = or(() => { play('hatch-shut', { v: 0.7 }); }, () => { plain.thump(0.7); }), wheel = or(() => { play('hatch-wheel', { v: 0.5 }); }, () => plain.tick(1)), slide = or(() => {}, () => {}); // the hatch of the submarine, its lock wheel, and the pilot's seat on its rails
export const lid = or((open) => { play(open ? 'laptop-open' : 'laptop-close', { v: 0.6 }); }, plain.lid);

/* ---------- animals ---------- */
// the sea birds. v: where the bird is, seen from your eyes (x right, y up, z behind you)
function far(v, near) { const d = Math.max(1, v.length()), g = G(Math.min(1, (near / d) ** 1.15), N.birds), p = ac.createStereoPanner ? ac.createStereoPanner() : null; let to = g; if (p) { p.pan.value = clamp((v.x / d) * 0.95, -0.85, 0.85); p.connect(g); to = p; } return F('lowpass', Math.max(1500, (v.z > 0 ? 6500 : 14000) * Math.exp(-d / 70)), 0.4, to); }
export const bird = or((kind, v) => { if (!ac || muted || under) return; const to = far(v, 11), n = 1 + Math.floor(Math.random() * 2.2), rate = any(0.94, 1.07); let at = 0.02; for (let i = 0; i < n; i++) at += play(kind, { v: 0.42 * any(0.7, 1.05), rate: rate * any(0.985, 1.015), to, at }) + any(0.1, 0.4); }, plain.bird);
export const plop = or((v) => { if (ac && !under) play('splash-small', { v: 0.7, to: far(v, 9), rate: any(0.95, 1.1) }); }, plain.plop); // a bird that dives
// Dolphins and whales, heard under water and through the wall of the submarine. v: where the animal is, seen from your eyes. The sea carries sound far, so there is a long soft echo
const PITCH = { spotdolphin: 1.1, dolphin: 1.03, bottlenose: 0.9 }, nameOf = (id, kind) => (PITCH[id] ? `dolphin-${kind}` : bank[`${id}-${kind}`] ? `${id}-${kind}` : id), smoothOff = (d, end) => { const u = clamp((end - d) / (end * 0.3)); return u * u * (3 - 2 * u); };
const ROWS = { spermwhale: [4, 8, 0.5, 0.95], cuviers: [2, 4, 0.7, 0.9] }; // these click in an even row: from, to so many times, from, to so many seconds apart
export const sea = or((id, kind, v, inside = 0) => {
  if (!ac || muted || !under || !SONGS[id]) return 0; const S = SONGS[id], d = Math.max(0.5, v.length()), name = nameOf(id, kind); if (d > S.far || !bank[name]) return 0;
  if (!seaIn) { seaIn = G(1, bus.animals); const n = Math.floor(ac.sampleRate * 2.6), ir = ac.createBuffer(2, n, ac.sampleRate); for (let c = 0; c < 2; c++) { const q = ir.getChannelData(c); let y = 0; for (let i = 0; i < n; i++) { const u = i / n, k = 0.5 * (1 - u) + 0.04; y += ((Math.random() * 2 - 1) - y) * k; q[i] = y * Math.exp(-u * 5.2) * Math.min(1, i / 600); } } const cv = ac.createConvolver(); cv.buffer = ir; seaIn.echo = G(0.35, cv); cv.connect(bus.animals); }
  const v0 = 2 * S.loud * Math.min(1, S.near / d) ** 0.9 * smoothOff(d, S.far) * (inside ? 0.7 : 1), f = ac.createBiquadFilter(), p = ac.createStereoPanner ? ac.createStereoPanner() : null; f.type = 'lowpass'; f.Q.value = 0.4; f.frequency.value = Math.max(900, (inside ? 5200 : 16000) * Math.exp(-d / (S.far * 0.55))); f.connect(seaIn); f.connect(seaIn.echo); if (p) { p.pan.value = clamp((v.x / d) * 0.85, -0.8, 0.8); p.connect(f); }
  heard.push([id, kind, Math.round(d), +v0.toFixed(3)]); if (heard.length > 40) heard.shift(); const row = ROWS[id], n = row ? Math.round(any(row[0], row[1])) : 1, gap = row ? any(row[2], row[3]) : 0, rate = (PITCH[id] || 1) * any(0.97, 1.03); let long = 0; for (let i = 0; i < n; i++) long = i * gap + play(name, { v: v0 * (i ? any(0.85, 1) : 1), rate, to: p || f, at: 0.03 + i * gap * any(0.985, 1.015) }); return long;
}, plain.sea);
/* ---------- Sam, the ship's cat ---------- */
// what he asks for: [recording, how loud, how fast, longest]. The next one in the row is used when a recording is not there
const CAT = { fear: [['cat-fear', 1]], mew: [['cat-mew', 0.9], ['cat-fear', 0.6, 1.08]], meow: [['cat-meow', 0.9], ['cat-fear', 0.55, 1.16, 0.75]], trill: [['cat-trill', 0.8], ['cat-meow', 0.55, 1.28, 0.4], ['cat-fear', 0.4, 1.5, 0.42]], yawn: [['cat-yawn', 0.8], ['cat-shiver', 0.7, 0.8]], shiver: [['cat-shiver', 1]], shake: [['cat-shake', 0.9], ['steps-sand', 0.3, 1.9]], eat: [['cat-eat', 0.8], ['steps-sand', 0.16, 2.4]],
  step: [['cat-step', 0.5], ['steps-sand', 0.8, 1.7]], run: [['cat-step', 0.8, 1.12], ['steps-sand', 0.4, 1.6]], fur: [['cat-fur', 0.8], ['steps-sand', 0.35, 0.7]], ball: [['cat-ball', 0.8], ['thump-soft', 0.3, 2.1]], wave: [['splash-small', 0.9, 0.9]], drip: [['splash-small', 0.35, 1.7]], echo: [['sonar-ping', 0.10, 0.82]] };
// a place in the picture. p: where it is, seen from your eyes; near: how far away it is still as loud as it can be. Gives back how loud it is there and how far to the side
const spot = (p, near) => { const d = Math.max(0.3, p.length()); return [Math.min(1, near / d), clamp((p.x / d) * 0.8, -0.75, 0.75)]; };
export const cat = or((name, { v = 1, rate = 1 } = {}, p) => { if (!ac || muted) return 0; const o = CAT[name]?.find((q) => bank[q[0]]); if (!o) return 0; const [k, side] = name === 'echo' ? [1, 0] : spot(p, name === 'fear' || name === 'mew' ? 7 : 1.4); if (k * v < 0.02) return 0; let to = bus[name === 'echo' ? 'sfx' : 'animals']; if (ac.createStereoPanner) { const n = ac.createStereoPanner(); n.pan.value = side; n.connect(to); to = n; } return play(o[0], { v: o[1] * v * k, rate: (o[2] || 1) * rate * (o[0] === 'cat-meow' ? any(0.9, 1.13) : any(0.97, 1.03)), long: o[3] || 0, to }); }, () => 0);
// a sound that goes on as long as v is above 0, at the place p
function hum(id, b, v, p, near, to) { const t = ac.currentTime; let h = N[id]; if (!h) { if (v < 0.01) return; h = N[id] = G(0.0001, to); if (ac.createStereoPanner) { h.pan2 = ac.createStereoPanner(); h.pan2.connect(h); } const s = ac.createBufferSource(); s.buffer = b; s.loop = true; if (b.round) { s.loopStart = 0.2; s.loopEnd = 0.2 + b.round; } s.connect(h.pan2 || h); s.start(0, b.round ? 0.2 : 0); } const [k, side] = spot(p, near); h.gain.setTargetAtTime(Math.max(0.0001, v * k), t, 0.18); h.pan2?.pan.setTargetAtTime(side, t, 0.1); }
export const purr = or((v, p) => { if (ac) hum('purr', bank['cat-purr']?.[0] || purring(), 0.7 * v, p, 0.8, bus.animals); }, () => {});
// the burning ship and the planks: water that slaps against wood, far fire, and now and then the metal groans. Both are places seen from your eyes; null: too far away
let groan = 0; export const wreck = or((raft, ship, t) => { if (!ac || muted) return; if (bank['loop-raft']) hum('raftHum', bank['loop-raft'][0], raft && !under ? 0.5 : 0, raft || FAR, 3, bus.ambient); if (bank['loop-wreck']) hum('wreckHum', bank['loop-wreck'][0], ship ? (under ? 0.2 : 0.55) : 0, ship || FAR, 45, bus.ambient); if (ship && t > groan) { if (groan) { const [k, side] = spot(ship, 45); let to = bus.ambient; if (ac.createStereoPanner) { const n = ac.createStereoPanner(); n.pan.value = side; n.connect(to); to = n; } play('hull-creak', { v: 0.5 * k, rate: any(0.5, 0.66), to: F('lowpass', 1100, 0.5, to) }); } groan = t + any(7, 16); } }, () => {}); const FAR = { x: 0, length: () => 1e4 };
// his purring, if there is no recording: about 25 soft beats a second, a little faster and louder when he breathes in
let purrB = null; function purring() {
  if (purrB) return purrB; const sr = 22050, C = 2.65, n = Math.round(sr * C * 3), b = ac.createBuffer(1, n, sr), o = b.getChannelData(0), tones = [[92, 1, 46], [171, 0.7, 60], [318, 0.42, 85], [560, 0.22, 120]];
  for (let c = 0; c < 3; c++) for (const [from, long, f0, loud] of [[0.02, 1.28, 23.5, 0.72], [1.42, 1.08, 26.5, 1]]) for (let t = 0; t < long;) { const u = t / long, e = Math.min(1, u * 5) * Math.min(1, (1 - u) * 4) * loud * any(0.75, 1.1), at = Math.round((c * C + from + t) * sr), ph = Math.random() * 0.4; let y = 0; for (let i = 0; i < sr * 0.055 && at + i < n; i++) { const s = i / sr; let v = 0; for (const [f, a, d] of tones) v += a * Math.sin(6.2832 * f * s + ph) * Math.exp(-s * d); y += ((Math.random() * 2 - 1) - y) * 0.16; o[at + i] += e * (v * 0.22 + y * 0.5 * Math.exp(-s * 70)) * Math.min(1, s * 400); } t += any(0.94, 1.06) / (f0 * (0.94 + 0.1 * Math.sin(u * 3.1))); }
  let m = 0; for (const x of o) m = Math.max(m, Math.abs(x)); for (let i = 0; i < n; i++) o[i] *= 0.6 / m; return (purrB = b);
}
export const ready = (id) => { if (lost) plain.ready(id); };

// the test in the settings: one sound of each kind, one after the other. say(kind) tells which one you hear
export const test = or(async (say) => {
  start(); if (!ac) return; await unpack(); if (lost) { await plain.test(say); return; } const rest = (s) => new Promise((r) => setTimeout(r, s * 1000));
  say('sfx'); ping(); await rest(0.9); splash(); await rest(1.9);
  say('music'); { const t = ac.currentTime + 0.03, g = G(0.0001, F('lowpass', 900, 0.5, bus.music)); g.gain.setTargetAtTime(0.2, t, 0.25); g.gain.setTargetAtTime(0.0001, t + 1.5, 0.3); for (const f of [130.8, 196, 293.7, 392]) { const o = ac.createOscillator(); o.type = 'triangle'; o.frequency.value = f; o.connect(G(0.3, g)); o.start(t); o.stop(t + 3); } } await rest(2.3);
  say('ambient'); play('loop-sea', { v: 0.9, to: bus.ambient, long: 2.4, fade: 0.4 }); await rest(2.4);
  say('animals'); await rest(Math.min(2.6, play('dolphin-whistle', { v: 0.5, to: bus.animals }) + 0.4));
}, (say) => plain.test(say));
