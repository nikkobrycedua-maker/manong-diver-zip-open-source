// The bar of items at the bottom: one key for each thing you carry. The flashlight is always number 1.
import { name as key } from './settings.js';
import { T, Build } from './geo.js';
import { torchModel } from './diver.js';

// which things each kind of gear puts in the bar, in key order
const BAR = { scuba: ['lamp', 'mask', 'tank', 'fins'], suit: ['light', 'dome', 'claws', 'air', 'thrusters'], old: ['globe', 'port', 'pincer', 'twin', 'lead'], sub: ['flood', 'sonar', 'battery', 'seal', 'cabin', 'arms', 'bay'] }, ONLY = ['cabin', 'arms', 'bay']; // ONLY: not every submarine has these
export const isLight = (id) => ['lamp', 'light', 'flood', 'globe'].includes(id);
const NAME = { lamp: 'Flashlight', light: 'Lights', globe: 'Lamp', port: 'Portholes', pincer: 'Pincers', twin: 'Oxygen', lead: 'Ballast', flood: 'Lights', mask: 'Mask', tank: 'Tank', fins: 'Fins', dome: 'Helmet', claws: 'Claws', air: 'Air', thrusters: 'Thrusters', sonar: 'Sonar', battery: 'Battery', seal: 'Hatch', cabin: 'Stand up', arms: 'Arms', bay: 'Drone bay' };

// the flashlight on the bench is the same one he holds under water
export function torchItem() { const b = new Build(); torchModel(b); const m = b.done({ skin: 5 }), g = new T.Group(); m.rotation.set(0, 0, Math.PI / 2); m.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); g.add(m); return g; }

// one of the two lamps at the sides of the helmet of the deep-diving suit, for the picture in the bar
export function helmetLamp() {
  const b = new Build(), dark = new T.Color(0x23282c), steel = new T.Color(0x767e84), m = (z, r = [Math.PI / 2, 0, 0]) => new T.Matrix4().compose(new T.Vector3(0, 0, z), new T.Quaternion().setFromEuler(new T.Euler(...r)), new T.Vector3(1, 1, 1)), c = (r1, r2, h, z, col, o = {}) => b.add(new T.CylinderGeometry(r1, r2, h, 36), col, { m: m(z), ...o });
  c(0.031, 0.024, 0.030, -0.030, steel); c(0.031, 0.031, 0.040, 0.004, steel); c(0.0365, 0.0365, 0.009, 0.004, dark); c(0.037, 0.034, 0.022, 0.036, steel); c(0.029, 0.029, 0.006, 0.0465, new T.Color(0xeaf6ff), { glow: 1.5 }); b.add(new T.TorusGeometry(0.0325, 0.0045, 10, 40), dark, { m: m(0.047, [0, 0, 0]) }); b.add(new T.BoxGeometry(0.030, 0.050, 0.052), dark, { m: m(-0.004, [0, 0, 0]).premultiply(new T.Matrix4().makeTranslation(-0.040, 0, 0)) }); b.add(new T.CylinderGeometry(0.044, 0.044, 0.014, 40), steel, { m: m(-0.004, [0, 0, Math.PI / 2]).premultiply(new T.Matrix4().makeTranslation(-0.060, 0, 0)) });
  const g = new T.Group(); g.add(b.done()); return g;
}

// The pictures of all things, taken from the 3D models themselves (test/gearpics.mjs). Drawing them again on every start would only cost time. Gail and the Leviathan-V have some things of their own
const SHEET = ['lamp', 'mask', 'tank', 'fins', 'light', 'dome', 'claws', 'air', 'thrusters', 'flood', 'sonar', 'battery', 'seal', 'cabin', 'globe', 'port', 'pincer', 'twin', 'lead', 'mask-gail', 'tank-gail', 'fins-gail', 'cabin-levi', 'arms-levi', 'bay-levi'];
const S = new T.Scene(), C = new T.PerspectiveCamera(24, 1, 0.01, 40), N = 128; let RT = null;
S.add(new T.HemisphereLight(0xffffff, 0x9fb6c2, 4.6)); { const l = new T.DirectionalLight(0xffffff, 5.5); l.position.set(-2, 4, 5); S.add(l); }
function picture(R, U, obj, cv) { // a small picture of the real 3D thing
  RT ||= new T.WebGLRenderTarget(N, N, { samples: 4 }); RT.texture.colorSpace = T.SRGBColorSpace; const g = new T.Group(); g.add(obj); obj.position.set(0, 0, 0); g.rotation.set(0.42, -0.6, 0); S.add(g); g.updateMatrixWorld(true); const b = new T.Box3().setFromObject(g), c = b.getCenter(new T.Vector3()), r = b.getSize(new T.Vector3()).length() / 2; C.position.set(c.x, c.y, c.z + r * 3.55); C.lookAt(c);
  const ca = U.caustic.value, col = R.getClearColor(new T.Color()), al = R.getClearAlpha(); U.caustic.value = 0; R.setClearColor(0x000000, 0); R.setRenderTarget(RT); R.clear(); R.render(S, C); const buf = new Uint8Array(N * N * 4); R.readRenderTargetPixels(RT, 0, 0, N, N, buf); R.setRenderTarget(null); R.setClearColor(col, al); U.caustic.value = ca; S.remove(g);
  cv.width = cv.height = N; const x = cv.getContext('2d'), im = x.createImageData(N, N); for (let y = 0; y < N; y++) im.data.set(buf.subarray((N - 1 - y) * N * 4, (N - y) * N * 4), y * N * 4); x.putImageData(im, 0, 0);
}

export class Items {
  constructor(box, use) { this.box = box; this.use = use; this.look = () => ['', '']; this.sheet = new Image(); this.sheet.src = 'pictures/items.webp'; this.sheet.decode().catch(() => { this.sheet = null; }); this.list = []; this.note = document.createElement('p'); this.note.id = 'itemNote'; this.note.setAttribute('aria-live', 'polite'); box.before(this.note); }
  // R and U draw the pictures, piece(id) gives a fresh 3D model of a thing
  fill(rig, R, U, piece) {
    this.rig = rig; this.list = BAR[rig].filter((id) => !ONLY.includes(id) || piece(id)).map((id, i) => {
      const b = document.createElement('button'), k = document.createElement('kbd'), cv = document.createElement('canvas'), s = document.createElement('span'); k.dataset.key = `Digit${i + 1}`; k.textContent = key(k.dataset.key); s.textContent = NAME[id]; b.append(k, cv, s); b.onclick = () => { b.blur(); this.press(i); };
      const at = Math.max(...['', ...this.look()].map((w) => SHEET.indexOf(w ? `${id}-${w}` : id))), live = () => { try { picture(R, U, piece(id), cv); } catch (e) { console.info('No picture for', id, e.message); } }, im = this.sheet; cv.width = cv.height = N;
      if (im && at >= 0) im.decode().then(() => cv.getContext('2d').drawImage(im, at * N, 0, N, N, 0, 0, N, N)).catch(live); else live(); return { id, b, has: id === 'light' || id === 'globe' || ONLY.includes(id) };
    }); this.box.replaceChildren(...this.list.map((q) => q.b)); this.box.classList.toggle('many', this.list.length > 5); this.draw();
  }
  label(id, text) { const s = this.list.find((q) => q.id === id)?.b.querySelector('span'); if (s) s.textContent = text; }
  take(id) { const q = this.list.find((q) => q.id === id); if (!q || q.has) return; q.has = true; q.b.classList.add('new'); setTimeout(() => q.b.classList.remove('new'), 700); this.draw(); }
  all() { for (const q of this.list) q.has = true; this.draw(); }
  has(id) { return !!this.list.find((q) => q.id === id)?.has; }
  light(on) { this.lit = on; this.draw(); }
  draw() { for (const q of this.list) { q.b.setAttribute('aria-disabled', !q.has); const on = q.has && isLight(q.id) && !!this.lit; q.b.classList.toggle('on', on); q.b.setAttribute('aria-label', q.has ? `${NAME[q.id]}${isLight(q.id) ? (on ? ', on' : ', off') : ''}` : `${NAME[q.id]}, not picked up yet`); } }
  press(i) { const q = this.list[i]; if (!q) return; if (!q.has) { this.say(`Pick up the ${NAME[q.id].toLowerCase()} first`); return; } q.b.classList.add('tap'); setTimeout(() => q.b.classList.remove('tap'), 160); this.use(q.id); }
  say(s) { this.note.textContent = s; this.note.classList.add('on'); clearTimeout(this.gone); this.gone = setTimeout(() => this.note.classList.remove('on'), 2600); }
}
