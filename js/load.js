// The loading screen. It is up before anything else, brings in the big files a few at a time, and shows the main menu as soon as the boat and the diver are there (preload.js does the rest of the work, and goes on behind the menu).
// One slow or missing file never stops it: a file that goes quiet is tried once more and then left out, and the game has a simple version of everything. After a while there is a button to go on.
const $ = (s) => document.querySelector(s), small = matchMedia('(pointer: coarse)').matches, now = () => performance.now();
const kept = (() => { try { return JSON.parse(localStorage.getItem('manong-diver-1') || '{}') || {}; } catch { return {}; } })(), look = kept.look || {}, hers = look.diver === 'gail', big = look.sub === 'levi' && !!kept.talks?.trieste?.begun, iron = look.gear === 'ads04' && !!kept.ads04; // what was picked in Customize
const FILES = [ // the most needed ones first: name, megabytes, megabytes of the smaller version for phones
  ['boat', 7.6], ['reef', 2.8], hers ? ['gail', 4.1, 1.4] : ['diver', 3.5, 1.2], hers ? ['ads', 2.0, 1.0] : ['suit', 1.6, 0.9], ...(iron ? [['old', 4.0, 2.1]] : []), ...(big ? [['levi', 2.7, 1.8], ['levi-rooms', 3.9, 3.6]] : [['sub', 2.1, 1.4], ['cabin', 3.1, 2.3]]), ['jeepney', 6.7, 4.5], ['gabr', 7.2, 4.3], ['titanic', 6.4, 4.2], ['titanic-stern', 4.4, 2.8], ['johnston', 3.5, 3.2], ['trieste', 6.9, 5.4], ['crew', 10.2, 5.5], ['dcv', 6.6, 4.6], ['cameron', 5.6, 3.4],
], MENU = 3, SIDE = { code: 2.6, pictures: small ? 9 : 11 }, AT_ONCE = 5, QUIET = 15e3; // MENU: so many of them have to be there for the menu, the others follow behind it. SIDE: what the browser brings in by itself
const files = new Map(), all = [], line = []; let busy = 0; // files: brought in but not used yet, by address. all: how far each one is

/* ---------- bringing in files ---------- */
async function once(f) {
  const stop = new AbortController(); let timer; const alive = () => { clearTimeout(timer); timer = setTimeout(() => stop.abort(), QUIET); }; alive(); f.got = 0;
  try {
    const r = await fetch(f.url, { signal: stop.signal, priority: 'low' }); if (!r.ok) throw Object.assign(new Error(`${f.url} ${r.status}`), { gone: true }); if (!r.body?.getReader) return await r.arrayBuffer();
    const parts = [], from = r.body.getReader(); for (;;) { const { done, value } = await from.read(); if (done) break; parts.push(value); f.got += value.length; alive(); tell(); } const whole = new Uint8Array(f.got); let at = 0; for (const p of parts) { whole.set(p, at); at += p.length; } return whole.buffer;
  } finally { clearTimeout(timer); }
}
async function get(f) { try { return await once(f); } catch (e) { if (e.gone) throw e; return once(f); } }
function next() {
  while (busy < AT_ONCE && line.length) { const { f, ok, no } = line.shift(); busy++; get(f).then(ok, (e) => { f.lost = !e.gone; no(e); }).finally(() => { f.done = true; busy--; tell(); next(); }); }
}
function bring(url, mb = 0, menu = false) { const f = { url, mb, menu, got: 0 }, p = new Promise((ok, no) => line.push({ f, ok, no })); p.catch(() => {}); all.push(f); files.set(url, p); next(); return p; }
// hands over a file and lets go of it, so that it is not kept in memory twice. A file that is needed now goes first
function take(url) { const p = files.get(url) || bring(url), i = line.findIndex((o) => o.f.url === url); if (i > 0) line.unshift(...line.splice(i, 1)); files.delete(url); return p; }

/* ---------- how far it is ---------- */
const JOBS = { files: [50, 0, ''], scenes: [10, 0, ''], light: [40, 0, ''] }, side = { code: 0, pictures: 0 }; let k = 0, moved = now(), quiet = 0, went = 0, begun = false, over = false, broke = false, skip; const skipped = new Promise((r) => { skip = r; }); let stopped = false;
function tell() {
  if (over) return; let got = 0, sum = 0; for (const f of all) if (f.menu) { sum += f.mb; got += f.done ? f.mb : Math.min(f.mb * 0.99, f.got / 1048576); } for (const n in SIDE) { sum += SIDE[n]; got += SIDE[n] * side[n]; }
  JOBS.files[1] = got / sum; JOBS.files[2] = got < sum * 0.97 ? `Loading the game, ${Math.round(got)} of ${Math.round(sum)} MB` : 'Putting the boat in the water'; let s = 0, w = 0; for (const j of Object.values(JOBS)) { s += j[0] * j[1]; w += j[0]; } if (s / w > k + 1e-4) { k = s / w; quiet = 0; paint(); }
}
const job = (name, part, text) => { const j = JOBS[name]; j[1] = Math.max(j[1], Math.min(1, part)); if (text) j[2] = text; tell(); }, got = (name, part) => { if (!(name in side)) return; side[name] = Math.max(side[name], Math.min(1, part)); tell(); };

/* ---------- the screen: you come up from the deepest place in the sea, and the boat is waiting at the top ---------- */
const box = $('#load'), DEEP = [[0, 10935], [0.2, 6000], [0.4, 4000], [0.6, 1000], [0.8, 200], [1, 0]], nf = new Intl.NumberFormat('en'); let shown = 0;
const deep = (x) => { for (let i = 1; i < DEEP.length; i++) if (x <= DEEP[i][0]) { const [a, m] = DEEP[i - 1], [b, n] = DEEP[i]; return m + ((n - m) * (x - a)) / (b - a); } return 0; };
function paint() {
  if (!box) return; const p = Math.floor(k * 100); box.style.setProperty('--k', k.toFixed(4)); $('#load .meter').setAttribute('aria-valuenow', p); $('#load .pct').textContent = `${p}%`; const j = Object.values(JOBS).find((q) => q[1] < 1 && q[2]); $('#loadSay').textContent = broke ? 'The game could not start' : j ? j[2] : k < 0.5 ? 'Loading the game' : 'Almost there';
}
const go = $('#load .go'), offer = (text, note, fn) => { if (!go.hidden && go.firstElementChild.textContent === text) return; go.hidden = false; go.firstElementChild.textContent = text; go.lastElementChild.textContent = note; go.firstElementChild.onclick = fn; };
const leave = () => { if (!stopped) { stopped = true; skip(); } }, again = () => { broke = true; paint(); offer('Try again', 'Check your internet connection if this keeps happening.', () => location.reload()); };
let clock = 0, last = now(); function tick() { // time in which the browser itself was busy does not count as waiting
  const t = now(), dt = Math.min(400, t - last); last = t; quiet += dt; went += dt; shown += (k - shown) * 0.35; $('#load .tag b').textContent = nf.format(Math.round(deep(shown)));
  if (begun) { if (went > 25e3 || quiet > 9e3) offer('Go to the menu now', 'The rest keeps loading while you play.', leave); if (quiet > 45e3) leave(); } else if (quiet > 30e3) again();
}
addEventListener('error', (e) => { if (!over && !begun && (e.target?.tagName === 'SCRIPT' || e.error)) again(); }, true);

// the game itself has started, and can show its menu whenever we want
const begin = () => { begun = true; got('code', 1); };
function open() { // away with the loading screen
  if (over) return; k = 1; tell(); paint(); over = true; clearInterval(clock); $('#title').inert = false; document.body.classList.remove('loading'); $('#lost').hidden = !all.some((f) => f.lost); setTimeout(() => box?.remove(), 1200);
}
const off = location.hash === '#test'; // tests that need no loading screen: everything is brought in when it is needed
if (off) { over = true; document.body.classList.remove('loading'); $('#title').inert = false; box?.remove(); } else { $('#title').inert = true; FILES.forEach(([n, mb, lite], i) => bring(`models/${n}${small && lite ? '-lite' : ''}.glb`, small && lite ? lite : mb, i < MENU)); clock = setInterval(tick, 120); paint(); }
export const load = { take, bring, job, got, begin, open, off, skipped, get stopped() { return stopped; }, get over() { return over; } };
