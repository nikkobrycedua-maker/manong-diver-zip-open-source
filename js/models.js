// Loads the detailed boat and gear (models/boat.glb, made in Blender by the scripts in the project).
// The simple ones built in code stay on screen until this arrives, and stay for good if it can't load.
import { T, wet } from './geo.js';
import { GLTFLoader } from './vendor/GLTFLoader.js';
import { load } from './load.js';

export const limit = { max: 8192 }; // the largest side a picture of a model may have. main.js makes it smaller for computers without a big graphics card
// a picture out of a model, made smaller first when it is over the limit. The page does this on the side, so nothing waits for it
const decode = async (blob) => { const how = { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }, a = await createImageBitmap(blob, how), k = limit.max / Math.max(a.width, a.height); if (k >= 1) return a; const b = await createImageBitmap(a, { ...how, resizeWidth: Math.round(a.width * k), resizeHeight: Math.round(a.height * k), resizeQuality: 'high' }); a.close(); return b; };
// Performance: once a picture is on the graphics card, the copy in the memory of the computer is not needed any more. Together they are hundreds of megabytes
export function freePictures(R, list) {
  const by = new Map(); for (const p of list) if (typeof ImageBitmap !== 'undefined' && p.image instanceof ImageBitmap) { const L = by.get(p.source) || []; L.push(p); by.set(p.source, L); } let mb = 0;
  for (const [s, L] of by) { if (!L.every((p) => { const q = R.properties.get(p); return q.__webglTexture && q.__version === p.version; })) continue; const im = s.data, { width, height } = im; mb += (width * height * 4) / 1048576; s.data = { width, height, complete: true }; im.close(); } return Math.round(mb);
}

export function reader() { // reads .glb files, everywhere in the game
  const L = new GLTFLoader(); L.register((parser) => ({ // reads the pictures straight from the file, so the page never has to fetch a blob: address
    name: 'EXT_texture_webp',
    async loadTexture(i) {
      const d = parser.json.textures[i], img = parser.json.images[d.extensions?.EXT_texture_webp?.source ?? d.source]; parser.pics ||= {};
      const key = img.bufferView, pic = await (parser.pics[key] ||= parser.getDependency('bufferView', key).then((b) => decode(new Blob([b], { type: img.mimeType }))).then((bmp) => new T.Source(bmp)));
      const t = new T.Texture(); t.source = pic; /* a picture that is used twice is sent to the graphics card once */ t.flipY = false; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; t.needsUpdate = true; parser.associations.set(t, { textures: i }); return t;
    },
  }));
  L.loadAsync = (url) => load.take(url).then((b) => L.parseAsync(b, '')); // the loading screen brings in the files
  return L;
}

export async function loadModels(url) {
  const g = await reader().loadAsync(url), out = { gear: {} };
  for (const o of [...g.scene.children]) {
    o.traverse((m) => { if (!m.isMesh) return; m.castShadow = m.receiveShadow = true; m.material.envMapIntensity = /steel|chrome|brass/.test(m.material.name) ? 2.6 : 1; if (m.material.name === 'glass') { m.material.transparent = true; m.material.depthWrite = false; m.castShadow = false; } if (m.material.name === 'name') { m.material.transparent = true; m.castShadow = false; m.material.polygonOffset = true; m.material.polygonOffsetFactor = -2; } });
    if (o.name.startsWith('gear_')) { o.position.set(0, 0, 0); out.gear[o.name.slice(5)] = o; } else out.boat = o;
  }
  const mats = {}; for (const o of [out.boat, ...Object.values(out.gear)]) o?.traverse((m) => { if (m.isMesh) mats[m.material.name] = m.material; });
  for (const m of Object.values(mats)) if (m.isMeshStandardMaterial && !/^(glass|glow)/.test(m.name)) wet(m); out.mats = mats; return out;
}

// soft light from the sky and sea, for metal, glass and paint to reflect
export function skyLight(R, sky) {
  const s = new T.Scene(), a = new T.Mesh(sky.geometry, sky.material), sea = new T.Mesh(new T.CircleGeometry(880, 40).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0x3f8196 })); sea.position.y = -14; s.add(a, sea);
  const p = new T.PMREMGenerator(R), t = p.fromScene(s, 0.02, 0.1, 2000).texture; p.dispose(); return t;
}
