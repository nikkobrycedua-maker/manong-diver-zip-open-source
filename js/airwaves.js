// Plays the voices on the radio: one at a time, never two. The clips were made once with ElevenLabs and got their radio sound from model-source/pack_voices.py. talktimes.js knows where every line begins, and when each of its words is spoken.
// Without sound (the files are missing, or the browser has no sound) the same times are used, so a talk works in the same way with only the words on the screen.
import { VOICES } from './talktimes.js';
import { MARK } from './sounds.js';
import { load } from './load.js';
import { wires, duck } from './sound.js';

const bytes = {}, groupOf = {}; let held = null, wanted = null, now = null, ear = null, samples; // held: the voices of one submarine, ready to play. The other ones wait as a small file
for (const g in VOICES) { load.bring(VOICES[g].url, VOICES[g].mb); for (const k in VOICES[g].clips) if (VOICES[g].clips[k].length > 2) groupOf[k] = g; }
const Off = window.OfflineAudioContext || window.webkitOfflineAudioContext, read = (data) => new Promise((ok, no) => { new Off(1, 1, 22050).decodeAudioData(data, ok, no)?.catch?.(no); });
export const said = []; // for the tests: every line and sound, with the moment it began and ended

// gets the voices of one submarine ready. Asked again and again, it does the work once
function ready(g) {
  if (wanted?.g === g) return wanted.p; const job = { g }; wanted = job; held = null;
  job.p = (bytes[g] ||= load.take(VOICES[g].url)).then((d) => read(d.slice(0))).then((b) => { const a = b.getChannelData(0), sr = b.sampleRate; let i = 0; while (i < sr && Math.abs(a[i]) < 0.25) i++; if (wanted === job) held = { g, b, shift: i < sr ? i / sr - MARK : 0 }; return true; }).catch((e) => { console.info('The radio has no sound:', e?.message || e); return false; }); return job.p;
}
const clip = (g, k) => VOICES[g]?.clips[k], playing = () => now && now.s && wires()?.ac.state === 'running';
function play(g, k, v) {
  const w = wires(), c = clip(g, k), o = { k, g, long: c?.[1] || 0, at: performance.now() }; said.push(o); if (said.length > 200) said.shift(); if (!w || !c || held?.g !== g) return o; const { ac, bus } = w;
  if (!ear) { ear = ac.createAnalyser(); ear.fftSize = 512; samples = new Float32Array(512); ear.connect(bus.voice); } const s = ac.createBufferSource(), n = ac.createGain(); n.gain.value = v; n.connect(ear); s.buffer = held.b; s.connect(n); o.s = s; o.g0 = n; o.t0 = ac.currentTime + 0.02; s.start(o.t0, Math.max(0, c[0] + held.shift), c[1]); s.onended = () => { o.ended = performance.now(); o.over = true; s.disconnect(); n.disconnect(); }; return o;
}
const hush = (o, fade) => { if (!o?.s || o.over) return; const { ac } = wires() || {}; if (!ac) return; const t = ac.currentTime; o.g0.gain.setTargetAtTime(0.0001, t, Math.max(0.01, fade / 3)); try { o.s.stop(t + fade + 0.05); } catch { /* it had not begun */ } };

export const voice = {
  ready, has: (k) => k in groupOf,
  // starts a line. Gives back how long it takes and when each word is spoken. What was still playing stops
  say(k) { const g = groupOf[k]; if (!g) return null; voice.stop(0.06); ready(g); now = play(g, k, 0.8); duck(0.4); const c = clip(g, k); return { long: c[1], voice: c[2], words: c[3] }; },
  time: (k) => (playing() && now.k === k ? Math.max(0, wires().ac.currentTime - now.t0) : null), // how far the line is, in seconds, or null when you can't hear it
  over: (k) => !now || now.k !== k || !!now.over || wires().ac.currentTime - now.t0 > now.long + 0.3,
  stop(fade = 0.3) { hush(now, fade); now = null; duck(1); },
  rest() { if (now && (!now.s || now.over)) { now = null; duck(1); } }, // nobody is speaking any more: the sea gets its own loudness back
  fx(g, k) { if (VOICES[g]) { ready(g); play(g, k, 0.65); } }, long: (g, k) => clip(g, k)?.[1] || 0,
  level() { if (!ear || !playing()) return 0; ear.getFloatTimeDomainData(samples); let q = 0; for (const x of samples) q += x * x; return Math.min(1, Math.sqrt(q / samples.length) * 4.2); }, // how loud the voice is right now, 0 to 1
  get state() { return { ready: held?.g || null, now: now?.k || null, sound: !!playing() }; },
};
