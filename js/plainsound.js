// The simple version of every sound, worked out live with Web Audio. You only hear it when the sound files could not be loaded (see sound.js).
import { CALLS, voice } from './voices.js';
import { SONGS } from './songs.js';
let ac, out, fx, noiseB, N = {}, muted = false, nextBreath = 0, zone = -1, under = false;
// Every sound goes through one of four mixers, so that you can set how loud each kind is: fx (what you and your gear do), music, ambient and animals
const bus = {}, vol = { master: 1, music: 1, sfx: 1, ambient: 1, animals: 1 }, KINDS = ['music', 'sfx', 'ambient', 'animals'], loud = () => (muted ? 0 : 0.8 * vol.master);
export function volumes(v) { for (const k in vol) if (v[k] !== undefined) vol[k] = Math.max(0, v[k] / 100) ** 1.6; if (!ac) return; const t = ac.currentTime; out.gain.setTargetAtTime(loud(), t, 0.05); for (const k of KINDS) bus[k].gain.setTargetAtTime(vol[k], t, 0.05); } // in percent. The ear hears loudness in steps, so half way is a good deal softer than half
const G = (v, to = fx) => { const g = ac.createGain(); g.gain.value = v; g.connect(to); return g; };
const F = (type, f, q, to) => { const n = ac.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; n.connect(to); return n; };
const loop = (to, rate = 1) => { const s = ac.createBufferSource(); s.buffer = noiseB; s.loop = true; s.playbackRate.value = rate; s.connect(to); s.start(0, Math.random() * 3); return s; };
const env = (g, t, a, peak, d) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); };

export function start() {
  if (ac) { ac.resume?.(); return; }
  try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
  ac.resume?.(); out = ac.createGain(); out.gain.value = loud(); for (const k of KINDS) { bus[k] = ac.createGain(); bus[k].gain.value = vol[k]; bus[k].connect(out); } fx = bus.sfx; const comp = ac.createDynamicsCompressor(); out.connect(comp); comp.connect(ac.destination);
  noiseB = ac.createBuffer(1, ac.sampleRate * 4, ac.sampleRate); const d = noiseB.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; b = b * 0.97 + w * 0.03; d[i] = w * 0.35 + b * 3; }
  N.birds = G(0.0001, bus.animals); N.above = G(0.0001, bus.ambient); const w1 = G(0.1, N.above); loop(F('lowpass', 900, 0.3, w1), 0.7); const lfo = ac.createOscillator(), lg = G(0.06, w1.gain); lfo.frequency.value = 0.13; lfo.connect(lg); lfo.start();
  N.under = G(0.0001, bus.ambient); loop(F('lowpass', 170, 0.8, N.under), 0.6);
  N.pad = G(0.0001, bus.music); const lp = F('lowpass', 420, 0.6, N.pad); N.osc = [0, 1, 2, 3].map((i) => { const o = ac.createOscillator(), g = G(i ? 0.16 : 0.26, lp); o.type = i % 2 ? 'triangle' : 'sine'; o.detune.value = (i - 1.5) * 5; o.connect(g); o.start(); return o; });
  N.hum = G(0.0001); const hl = F('lowpass', 240, 2, N.hum); N.motor = [58, 87.4, 116.5].map((f) => { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.connect(G(0.2, hl)); o.start(); return o; });
}
export function mute(v) { muted = v; if (ac) out.gain.setTargetAtTime(loud(), ac.currentTime, 0.1); }
export const isMuted = () => muted;
export const levels = () => (ac ? { all: +out.gain.value.toFixed(2), ...Object.fromEntries(KINDS.map((k) => [k, +bus[k].gain.value.toFixed(2)])) } : null); // how loud each kind is right now, for the tests
const CH = [[130.8, 196, 293.7, 392], [110, 164.8, 246.9, 329.6], [87.3, 130.8, 207.7, 261.6], [65.4, 98, 155.6, 196], [51.9, 77.8, 116.5, 185]];
export function scene({ isUnder, zoneIndex, rig, speed = 0 }) {
  if (!ac) return; const t = ac.currentTime; under = isUnder;
  for (const n of [N.above, N.birds]) n.gain.setTargetAtTime(isUnder ? 0.0001 : 1, t, 0.25); N.under.gain.setTargetAtTime(isUnder ? 0.5 : 0.0001, t, 0.3); N.pad.gain.setTargetAtTime(isUnder ? 0.13 : 0.0001, t, 2);
  N.hum.gain.setTargetAtTime(isUnder && rig !== 'scuba' ? (rig === 'sub' ? 0.05 : 0.025) + speed * 0.05 : 0.0001, t, 0.4); N.motor.forEach((o, i) => o.frequency.setTargetAtTime([58, 87.4, 116.5][i] * (1 + speed * 0.7), t, 0.5));
  if (zoneIndex !== zone) { zone = zoneIndex; N.osc.forEach((o, i) => o.frequency.setTargetAtTime(CH[zone][i], t, 3)); }
}
export function breathe(t, onExhale, slow = 1, closed = false) { // regulator in, bubbles out
  if (t < nextBreath) return; nextBreath = t + 4.4 * slow; if (ac) { const c = ac.currentTime, g = G(0.0001), f = F('bandpass', 700, 1.6, g), s = loop(f, 1.2); env(g, c, 0.5, 0.11, 0.8); f.frequency.linearRampToValueAtTime(1500, c + 1.1); s.stop(c + 1.5); if (closed) { const g2 = G(0.0001), s2 = loop(F('lowpass', 520, 0.8, g2), 0.8); env(g2, c + 1.9, 0.4, 0.12, 1.3); s2.stop(c + 4); } else for (let i = 0; i < 16; i++) blip(c + 1.9 + i * 0.075 + Math.random() * 0.08, 170 + Math.random() * 420, 0.045); } setTimeout(onExhale, 1900);
}
function blip(t, f, v) { const o = ac.createOscillator(), g = G(0.0001); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 2.1, t + 0.09); env(g, t, 0.01, v, 0.09); o.connect(g); o.start(t); o.stop(t + 0.14); }
function gong(t, f, v = 0.2) { [[1, 1, 1.7], [2.02, 0.5, 1.1], [2.98, 0.28, 0.7], [4.4, 0.14, 0.35]].forEach(([m, a, d]) => { const o = ac.createOscillator(), g = G(0.0001); o.frequency.value = f * m; env(g, t, 0.006, v * a, d); o.connect(g); o.start(t); o.stop(t + d + 0.1); }); }
export function found(big) { if (!ac) return; const t = ac.currentTime, n = big ? [261.6, 311.1, 392, 466.2, 523.3] : [392, 466.2, 587.3]; n.forEach((f, i) => gong(t + i * 0.13, f, 0.13)); }
export function tick(i = 0) { if (ac) gong(ac.currentTime, [293.7, 349.2, 392, 466.2, 523.3][i % 5], 0.12); }
export function splash() { if (!ac) return; const t = ac.currentTime, g = G(0.0001), f = F('lowpass', 2600, 0.5, g), s = loop(f, 1); env(g, t, 0.03, 0.9, 1.3); f.frequency.exponentialRampToValueAtTime(260, t + 1.2); s.stop(t + 1.6); for (let i = 0; i < 40; i++) blip(t + 0.15 + Math.random() * 1.5, 140 + Math.random() * 600, 0.05); }
export function ping() { if (!ac) return; const t = ac.currentTime, o = ac.createOscillator(), g = G(0.0001); o.frequency.value = 1320; env(g, t, 0.01, 0.05, 1.2); o.connect(g); o.start(t); o.stop(t + 1.4); }
export function creak() { if (!ac) return; const t = ac.currentTime, o = ac.createOscillator(), g = G(0.0001, F('bandpass', 320, 5, fx)); o.type = 'sawtooth'; o.frequency.setValueAtTime(48 + Math.random() * 30, t); o.frequency.linearRampToValueAtTime(34, t + 1.1); env(g, t, 0.3, 0.3, 0.9); o.connect(g); o.start(t); o.stop(t + 1.4); }
export function step(v = 1.4, run = 0) { if (!ac) return; const t = ac.currentTime + 0.001 * Math.random(), k = Math.min(1.5, 0.45 + 0.4 * v) * (0.9 + 0.2 * Math.random()), g = G(0.0001), s = loop(F('lowpass', 240 + 60 * Math.random() + 130 * run, 1, g), 0.8); env(g, t, 0.005, 0.16 * k, 0.09); s.stop(t + 0.15); }
export function thump(v = 0.5, kind = 'soft') { if (!ac) return; const wood = kind === 'wood'; const t = ac.currentTime, o = ac.createOscillator(), g = G(0.0001, F('lowpass', wood ? 900 : 320, 1, fx)); o.type = wood ? 'triangle' : 'sine'; o.frequency.setValueAtTime(wood ? 210 : 88, t); o.frequency.exponentialRampToValueAtTime(wood ? 90 : 36, t + 0.12); env(g, t, 0.004, 0.08 + 0.4 * Math.min(1, v), wood ? 0.1 : 0.28); o.connect(g); o.start(t); o.stop(t + 0.5); }
export function click() { if (!ac) return; const t = ac.currentTime, g = G(0.0001), n = loop(F('bandpass', 2400, 3, g), 1.5); env(g, t, 0.002, 0.25, 0.03); n.stop(t + 0.06); }
export function lid(open) { // the laptop: a click of the latch, the hinge, and two notes when it starts
  if (!ac) return; const t = ac.currentTime, tap = (at, f, v) => { const g = G(0.0001), n = loop(F('bandpass', f, 2.2, g), 1.4); env(g, at, 0.003, v, 0.06); n.stop(at + 0.12); }, g = G(0.0001), s = loop(F('bandpass', open ? 420 : 520, 1.2, g), 0.8); env(g, t + (open ? 0.18 : 0), 0.16, 0.05, 0.4); s.stop(t + 0.9);
  if (open) { tap(t + 0.14, 1700, 0.3); gong(t + 0.72, 523.3, 0.05); gong(t + 0.84, 784, 0.05); } else { tap(t + 0.36, 900, 0.42); tap(t + 0.4, 2300, 0.2); }
}

// the sea birds. v: where the bird is, seen from your eyes (x right, y up, z behind you)
let cries = null; function far(v, near) { const d = Math.max(1, v.length()), g = G(Math.min(1, (near / d) ** 1.15), N.birds), p = ac.createStereoPanner ? ac.createStereoPanner() : null; let to = g; if (p) { p.pan.value = Math.max(-0.85, Math.min(0.85, (v.x / d) * 0.95)); p.connect(g); to = p; } return F('lowpass', Math.max(1500, (v.z > 0 ? 6500 : 10500) * Math.exp(-d / 70)), 0.4, to); }
export function bird(kind, v) {
  if (!ac || muted || under) return; cries ||= Object.fromEntries(Object.entries(CALLS).map(([k, L]) => [k, L.map((c, i) => { const m = made.get(k + i), sr = m ? RATE : ac.sampleRate, a = m || voice(c, sr), b = ac.createBuffer(1, a.length, sr); b.getChannelData(0).set(a); return b; })])); const L = cries[kind]; if (!L) return;
  const to = far(v, 11), t = ac.currentTime + 0.02, b = L[Math.floor(Math.random() ** 1.3 * L.length)], pitch = 0.92 + Math.random() * 0.16, n = 1 + Math.floor(Math.random() * 2.6); let at = t;
  for (let i = 0; i < n; i++) { const s = ac.createBufferSource(), g = G((kind === 'tern' ? 0.2 : 0.16) * (0.75 + Math.random() * 0.4), to); s.buffer = b; s.playbackRate.value = pitch * (0.985 + Math.random() * 0.03); s.connect(g); s.start(at); at += b.duration + 0.05 + Math.random() * 0.22; }
}
// Dolphins and whales, heard under water and through the wall of the submarine. v: where the animal is, seen from your eyes. The sea carries sound far, so there is a long soft echo
const RATE = 48000, made = new Map(); export async function tune(rest, stop) { for (const id in SONGS) for (const kind in SONGS[id].calls) { if (stop()) return; made.set(id + kind, SONGS[id].calls[kind](SONGS[id].sr || RATE)); await rest(); } for (const k in CALLS) for (let i = 0; i < CALLS[k].length; i++) { made.set(k + i, voice(CALLS[k][i], RATE)); await rest(); } } // all animal calls, worked out behind the loading screen
let seaIn = null; const songs = new Map(); export const heard = []; // heard: the last calls that were played
function calls(id, kind) { const k = id + kind; let L = songs.get(k); if (!L) { const S = SONGS[id], m = made.get(k), sr = S.sr || (m ? RATE : ac.sampleRate), make = S.calls[kind] || S.calls.call || S.calls.whistle; L = (m || make(sr)).map((a) => { let top = 0; for (const x of a) top = Math.max(top, Math.abs(x)); const b = ac.createBuffer(1, a.length, sr), d = b.getChannelData(0); for (let i = 0; i < a.length; i++) d[i] = a[i] / (top || 1); return b; }); songs.set(k, L); } return L; }
export function ready(id) { if (ac && SONGS[id]) for (const kind in SONGS[id].calls) if (!songs.has(id + kind)) { calls(id, kind); return; } } // makes one group of calls ahead of time, so that nothing stops when you hear the first one
export function sea(id, kind, v, inside = 0) {
  if (!ac || muted || !under || !SONGS[id]) return 0; const S = SONGS[id], d = Math.max(0.5, v.length()); if (d > S.far) return 0;
  if (!seaIn) { seaIn = G(1, bus.animals); const n = Math.floor(ac.sampleRate * 2.6), ir = ac.createBuffer(2, n, ac.sampleRate); for (let c = 0; c < 2; c++) { const q = ir.getChannelData(c); let y = 0; for (let i = 0; i < n; i++) { const u = i / n, k = 0.5 * (1 - u) + 0.04; y += ((Math.random() * 2 - 1) - y) * k; q[i] = y * Math.exp(-u * 5.2) * Math.min(1, i / 600); } } const cv = ac.createConvolver(); cv.buffer = ir; seaIn.echo = G(0.55, cv); cv.connect(bus.animals); }
  const t = ac.currentTime + 0.03, L = calls(id, kind), b = L[Math.floor(Math.random() * L.length)], loud = S.loud * Math.min(1, S.near / d) ** 0.9 * smoothOff(d, S.far) * (inside ? 0.7 : 1), f = F('lowpass', Math.max(900, (inside ? 5200 : 15000) * Math.exp(-d / (S.far * 0.55))), 0.4, G(1)), s = ac.createBufferSource(), g = ac.createGain(), p = ac.createStereoPanner ? ac.createStereoPanner() : null; f.disconnect(); f.connect(seaIn); f.connect(seaIn.echo);
  g.gain.value = loud; if (p) { p.pan.value = Math.max(-0.8, Math.min(0.8, (v.x / d) * 0.85)); g.connect(p); p.connect(f); } else g.connect(f); s.buffer = b; s.playbackRate.value = 0.96 + Math.random() * 0.08; s.connect(g); s.start(t); heard.push([id, kind, Math.round(d), +loud.toFixed(3)]); if (heard.length > 40) heard.shift(); return b.duration;
}
const smoothOff = (d, far) => { const u = Math.max(0, Math.min(1, (far - d) / (far * 0.3))); return u * u * (3 - 2 * u); };
export function plop(v) { if (!ac || under) return; const t = ac.currentTime, to = far(v, 9), g = G(0.0001, to), f = F('lowpass', 3400, 0.5, g), s = loop(f, 1.2); env(g, t, 0.012, 0.5, 0.5); f.frequency.exponentialRampToValueAtTime(500, t + 0.5); s.stop(t + 0.7); }

// the test in the settings: one sound of each kind, one after the other. say(kind) tells which one you hear
export async function test(say) {
  start(); if (!ac) return; const rest = (s) => new Promise((r) => setTimeout(r, s * 1000)), t = () => ac.currentTime + 0.03;
  say('sfx'); ping(); splash(); await rest(1.9);
  say('music'); { const g = G(0.0001, F('lowpass', 900, 0.5, bus.music)), a = t(); g.gain.setTargetAtTime(0.2, a, 0.25); g.gain.setTargetAtTime(0.0001, a + 1.5, 0.3); for (const f of [130.8, 196, 293.7, 392]) { const o = ac.createOscillator(); o.type = 'triangle'; o.frequency.value = f; o.connect(G(0.3, g)); o.start(a); o.stop(a + 3); } } await rest(2.3);
  say('ambient'); { const a = t(), g = G(0.0001, bus.ambient), f = F('lowpass', 500, 0.4, g), s = loop(f, 0.8); g.gain.linearRampToValueAtTime(0.7, a + 1); f.frequency.linearRampToValueAtTime(1500, a + 1); g.gain.linearRampToValueAtTime(0.0001, a + 2.2); f.frequency.linearRampToValueAtTime(300, a + 2.2); s.stop(a + 2.4); } await rest(2.3);
  say('animals'); { const id = Object.keys(SONGS).find((k) => /dolphin/i.test(k)) || Object.keys(SONGS)[0], b = calls(id, Object.keys(SONGS[id].calls)[0])[0], s = ac.createBufferSource(); s.buffer = b; s.connect(G(0.5, bus.animals)); s.start(t()); await rest(Math.min(2.5, b.duration + 0.4)); }
}
