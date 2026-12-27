// dpack.mjs IN OUT mesh=ratio,error ...   makes a skinned model lighter, each piece by its own measure
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { simplifyPrimitive, weldPrimitive } from '@gltf-transform/functions'; import { MeshoptSimplifier } from 'meshoptimizer';
await MeshoptSimplifier.ready; const io = new NodeIO().registerExtensions(ALL_EXTENSIONS), [, , from, to, ...rest] = process.argv, d = await io.read(from), how = Object.fromEntries(rest.map((r) => { const [k, v] = r.split('='); return [k, v.split(',').map(Number)]; }));
const tri = (m) => m.listPrimitives().reduce((a, p) => a + p.getIndices().getCount() / 3, 0); let sum = 0;
for (const m of d.getRoot().listMeshes()) { const a = tri(m), h = how[m.getName().replace('m_', '')]; if (h) for (const p of m.listPrimitives()) { weldPrimitive(p); simplifyPrimitive(p, { simplifier: MeshoptSimplifier, ratio: h[0], error: h[1], lockBorder: !!h[2] }); } const b = tri(m); sum += b; console.log(m.getName(), a, '>', b); }
await io.write(to, d); console.log('all', sum);
