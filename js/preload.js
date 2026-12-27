// Shows the menu as soon as it can, and gets the rest of the game ready behind it: first what you see from the boat, then the sea with its animals, then the wrecks and history scenes far below.
// Every surface is compiled and sent to the graphics card in short turns, a few in each picture, so that nothing has to be made while you dive and the menu never stands still.
import { T } from './geo.js';
import { load } from './load.js';
import { planktonSample } from './megamouth.js';

// short turns, so that the page stays awake in between. This also keeps going when the page is in another tab
const road = new MessageChannel(), turns = []; road.port1.onmessage = () => turns.shift()?.(); let since = 0;
const turn = () => new Promise((r) => { turns.push(r); road.port2.postMessage(0); }), wait = (ms) => new Promise((r) => setTimeout(r, ms));
const rest = async (long = 24) => { if (performance.now() - since > long) { await turn(); since = performance.now(); } };
// the same, while you can already see and use the game: one short turn in each picture. budget() says how many milliseconds of it
let budget = () => 12; const picture = () => (document.hidden ? turn() : new Promise((r) => { const n = setTimeout(r, 400); requestAnimationFrame(() => { clearTimeout(n); r(); }); }));
const gently = async () => { if (performance.now() - since > budget()) { await picture(); since = performance.now(); } };
const mark = (s) => performance.mark?.(`ready: ${s}`), stop = () => load.stopped, lit = (o) => { let n = false; o.traverse((q) => { n ||= q.isLight; }); return n; }, drawn = (o) => (o.isMesh || o.isPoints || o.isLine || o.isSprite) && o.material;

T.DefaultLoadingManager.onProgress = (url, n, sum) => load.got('pictures', n / Math.max(sum, 40));

// how many surfaces are compiled already. The graphics driver does this on the side
async function compiled(R, tell) { for (let t = 0; t < 1500 && !stop(); t++) { const L = R.info.programs, n = L.filter((p) => p.isReady()).length; tell(n / L.length); if (n === L.length) return; await wait(30); } }
async function done(R) { const g = R.getContext(), s = g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE, 0); g.flush(); for (let i = 0; i < 400 && !stop(); i++) { const r = g.clientWaitSync(s, 0, 0); if (r !== g.TIMEOUT_EXPIRED) break; await wait(20); } g.deleteSync(s); }

/* ---------- compiling ---------- */
const DEEP = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }), BACK = { [T.FrontSide]: T.BackSide, [T.BackSide]: T.FrontSide, [T.DoubleSide]: T.DoubleSide }, box = (list) => ({ traverse(f) { list.forEach(f); }, traverseVisible() {} });
// asks for the surfaces of these things, and for the simple ones that throw their shadows. The graphics driver makes them all at the same time, as long as nobody waits for one of them
function ask(R, scene, cam, target, list) {
  R.setRenderTarget(target); try { R.compile(box(list), cam, scene); } catch (e) { console.info('Not ready to be compiled yet:', e?.message || e); } finally { R.setRenderTarget(null); }
  const dark = list.filter((o) => o.isMesh && (o.castShadow || o.isSkinnedMesh)), fog = scene.fog; if (!dark.length) return; scene.fog = null; R.setRenderTarget(pot());
  for (const o of dark) { const was = o.material; for (const m of [was].flat()) { if (!m.visible) continue; const d = o.customDepthMaterial || DEEP, side = m.shadowSide ?? BACK[m.side]; if (d === DEEP && m.alphaTest > 0 && (m.map || m.alphaMap)) continue; d.side = side; d.alphaMap = m.alphaMap; d.map = m.map; d.alphaTest = m.alphaTest; o.material = d; try { R.compile(box([o]), cam, scene); } catch { /* it is made when it is needed */ } } o.material = was; }
  DEEP.map = DEEP.alphaMap = null; DEEP.alphaTest = 0; R.setRenderTarget(null); scene.fog = fog;
}
let dish = null; const pot = () => (dish ||= new T.WebGLRenderTarget(16, 16, { type: T.HalfFloatType })), asked = new WeakSet(), sent = new WeakSet();
const things = (root, all) => { const L = []; (function go(o, on) { on &&= o.visible; if (!on && !all) return; if (drawn(o) && o.geometry && !asked.has(o)) L.push(o); for (const c of o.children) go(c, on); })(root, true); return L; };

// Draws these things once, a few at a time, on a picture of 16 by 16 dots: after that all shapes and pictures are on the graphics card.
const LAYER = 9, SLOTS = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap', 'alphaMap', 'bumpMap'];
async function rehearse(R, scene, things, tell = () => {}) {
  const eye = new T.PerspectiveCamera(60, 1, 0.1, 10), pairs = new Set(), lights = []; eye.layers.set(LAYER); scene.traverse((o) => { if (o.isLight) lights.push(o); });
  const list = things.filter((o) => { const k = `${o.geometry.id} ${[o.material].flat().map((m) => m.id)}`; if (o.isInstancedMesh || o.isSkinnedMesh) return true; if (pairs.has(k)) return false; pairs.add(k); return true; });
  const weight = (o) => { let n = 0; for (const a of [...Object.values(o.geometry.attributes), o.geometry.index]) if (a && !sent.has(a)) { sent.add(a); n += a.array?.byteLength || 0; } for (const m of [o.material].flat()) for (const s of SLOTS) { const t = m[s]; if (t?.image && !sent.has(t.source)) { sent.add(t.source); n += (t.image.width * t.image.height * 5.3) | 0; } } return n; };
  for (let i = 0; i < list.length;) {
    const slow = budget() > 40 ? 4 : 1; // where a picture takes long anyway, more is done in each of them
    const now = [], shapes = new Map(), up = new Set(); let n = 0; while (i < list.length && n < 1.5e6 * slow && now.length < 8 * slow) { const o = list[i++]; if (!alive(o, scene) || (o.isInstancedMesh && !o.instanceMatrix.count)) continue; n += weight(o); now.push([o, o.visible, o.frustumCulled, o.count, o.layers.mask]); }
    if (!now.length) continue;
    for (const [o] of now) { const g = o.geometry; if (!shapes.has(g)) { shapes.set(g, [g.drawRange.start, g.drawRange.count]); g.setDrawRange(0, 3); } o.layers.enable(LAYER); o.visible = true; o.frustumCulled = false; if (o.isInstancedMesh) o.count = 1; for (let p = o.parent; p; p = p.parent) if (!p.visible) { p.visible = true; up.add(p); } }
    const masks = lights.map((l) => l.layers.mask), shade = R.shadowMap.needsUpdate, move = scene.matrixWorldAutoUpdate; for (const l of lights) l.layers.enable(LAYER); R.shadowMap.needsUpdate = false; scene.matrixWorldAutoUpdate = false; R.setRenderTarget(pot());
    try { R.render(scene, eye); } catch (e) { console.info('Not ready to be drawn yet:', e?.message || e); }
    R.setRenderTarget(null); scene.matrixWorldAutoUpdate = move; R.shadowMap.needsUpdate = shade; lights.forEach((l, j) => { l.layers.mask = masks[j]; });
    for (const [o, v, f, c, m] of now) { o.layers.mask = m; o.visible = v; o.frustumCulled = f; if (o.isInstancedMesh) o.count = c; } for (const [g, [a, b]] of shapes) g.setDrawRange(a, b); for (const p of up) p.visible = false;
    tell(i / list.length); await gently();
  }
}
const alive = (o, scene) => { for (let p = o; p; p = p.parent) if (p === scene) return true; return false; };

/* ---------- the menu ---------- */
// g: R, scene, cam, glow. menu: what has to be there for the menu. pose() puts everything in its place, shoot(rest) draws the first pictures
export async function showMenu(g) {
  const { R, scene, cam, glow } = g, target = () => (glow.off ? null : (glow.size(), glow.main)); let n = 0; since = performance.now(); for (const p of g.menu) Promise.resolve(p).catch(() => {}).then(() => load.job('scenes', ++n / g.menu.length, 'Putting the boat in the water'));
  await Promise.allSettled(g.menu); if (stop()) return; load.got('pictures', 1); mark('boat'); load.job('light', 0.02, 'Getting light and water ready'); g.pose(); scene.updateMatrixWorld(true); const L = things(scene);
  for (let i = 0; i < L.length; i += 6) { if (stop()) return; const some = L.slice(i, i + 6); some.forEach((o) => asked.add(o)); ask(R, scene, cam, target(), some); load.job('light', 0.02 + (0.18 * i) / L.length); await rest(); }
  mark('asked'); await compiled(R, (k) => load.job('light', 0.2 + 0.6 * k)); if (stop()) return; mark('compiled'); await g.shoot(rest, (k) => load.job('light', 0.8 + 0.2 * k)); await done(R); mark('menu');
}

/* ---------- everything else, while you look at the menu and walk over the boat ---------- */
export const behind = { k: 0, sea: false, done: false, said: '' }; // k: how far it is. sea: you can jump in without anything still being made
// first: what the game brings in by itself at the start. near: [function] for what you can meet right under the boat, far: for what lies deeper. gear() gives a group with all gear. sounds(rest, stop). budget() milliseconds of each picture. turnedOff() true: stop
export async function getReady(g) {
  const { R, scene, cam, glow, life } = g, target = () => (glow.off ? null : glow.main), no = () => false; budget = g.budget; since = performance.now(); const far = g.far.length, tell = (k) => { behind.k = Math.max(behind.k, k); };
  const make = async (say) => { // whatever is new in the scene
    scene.updateMatrixWorld(true); const L = things(scene, true); for (let i = 0; i < L.length; i += 3) { const some = L.slice(i, i + 3); some.forEach((o) => asked.add(o)); ask(R, scene, cam, target(), some); say((0.3 * i) / L.length); await gently(); }
    for (let t = 0; t < 4000; t++) { const P = R.info.programs, n = P.filter((p) => p.isReady()).length; say(0.3 + (0.4 * n) / P.length); if (n === P.length) break; await new Promise((r) => setTimeout(r, 50)); } since = performance.now(); await rehearse(R, scene, L, (k) => say(0.7 + 0.3 * k));
  }, bring = async (list) => { for (const f of list) { try { await f(); } catch (e) { console.info('Left out:', e?.message || e); } await gently(); } };
  await Promise.allSettled(g.first); tell(0.05); await life.stock(gently, no, (i, all) => tell(0.05 + (0.2 * i) / all)); mark('animals'); await bring(g.near); await g.sounds(gently, no); tell(0.3);
  const stage = life.samples(); stage.add(g.gear()); planktonSample(stage).position.y = 4000; stage.visible = false; scene.add(stage); try { await make((k) => tell(0.3 + 0.35 * k)); } finally { scene.remove(stage); life.strike(stage); } behind.sea = true; mark('sea');
  for (let i = 0; i < far; i++) { await bring([g.far[i]]); await make((k) => tell(0.65 + (0.35 * (i + k)) / far)); }
  dish?.dispose(); dish = null; behind.k = 1; behind.done = true; mark('all');
}
