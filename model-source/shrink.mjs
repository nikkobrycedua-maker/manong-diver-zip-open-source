import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { dedup, prune, quantize, weld, textureCompress } from '@gltf-transform/functions'; import sharp from 'sharp';
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS), d = await io.read('/home/user/blend/web_raw.glb');
await d.transform(dedup(), weld(), prune());
const big = /^(deck|canvas)/, mid = /^(white|teal|bamboo|dark|tank_yellow|pipe_yellow)/;
for (const [re, c, o] of [[big, 1536, 768], [mid, 768, 512], [/^(?!deck|canvas|white|teal|bamboo|dark|tank_yellow|pipe_yellow)/, 512, 256]]) for (const [slots, sz, q] of [[/baseColor/, c, 78], [/normal|metallic/, o, 74]])
  for (const t of d.getRoot().listTextures()) { const n = t.getName() || t.getURI(); if (!re.test(n) || !(slots.test('baseColor') ? /_c$/.test(n) : /_[nr]$/.test(n))) continue; const im = sharp(t.getImage()); const { width } = await im.metadata(); t.setImage(new Uint8Array(await im.resize({ width: Math.min(width, sz) }).webp({ quality: q, alphaQuality: 80 }).toBuffer())).setMimeType('image/webp'); }
d.createExtension((await import('@gltf-transform/extensions')).EXTTextureWebP).setRequired(true);
await d.transform(quantize({ quantizePosition: 14, quantizeNormal: 8, quantizeTexcoord: 14 }), prune()); await io.write('/home/user/blend/boat_web.glb', d);
let b = 0; for (const t of d.getRoot().listTextures()) b += t.getImage().byteLength; console.log('textures', d.getRoot().listTextures().length, (b / 1e6).toFixed(2), 'MB', d.getRoot().listTextures().slice(0, 4).map((t) => t.getName()));
