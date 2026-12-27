// The heavy metal diving suit (models/suit.glb, made after the design sheet by the scripts in model-source/suit): stiff armour on one skeleton of 38 bones, black cloth and hoses that bend.
// It moves by rules, not by recorded clips: standing, walking, going over into the dive, swimming, each with or without the flashlight in the right claw.
// The dive follows seven pictures. Legs reach for the place where js/wade.js put the boots, arms reach for a place in front of him, and heavy arms and legs swing on a little.
import { T, Build, clamp, lerp, smooth, wet, mat, U } from './geo.js';
import { reader } from './models.js';
import { line } from './frames.js';
import { screenMat } from './sub.js';

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), Qt = () => new T.Quaternion(), D = Math.PI / 180, X = V(1), Y = V(0, 1), damp = (k, dt) => 1 - Math.exp(-k * dt), ease = (k) => { k = clamp(k); return k * k * (3 - 2 * k); };
export const EYES = V(0, 1.66, 0.05), BUILD = { L1: 0.400, L2: 0.395, A: 0.150, B: 0.170, up: 0.715, ahead: 0.05, x: 0.112 }; // where his eyes are, from the middle of the soles; thigh, shin, ankle over the ground, ankle to toes
const ARM = [0.290, 0.280]; // upper arm and forearm

/* ---------- the pictures ---------- */
// From standing to swimming, in degrees. lean: how far his hips go over, bow: how far his back bends on from there, th: thigh (above 0 in front), kn: knee, ft: toes down, a: arm (0 hangs, 90 in front, 180 stretched over his head), out: arm away from the body, e: elbow
const DIVE = line([
  [0.00, 3, 3, 3, 7, 2, 5, 15, 18], //        he stands
  [0.16, 11, 12, 24, 30, 6, 36, 15, 26], //   his knees give, his chest goes forward
  [0.34, 29, 27, 50, 60, 10, 84, 13, 22], //  he bends down deep, his arms reach out
  [0.52, 53, 15, 12, 58, 34, 116, 12, 20], // his legs leave the ground and come up behind him
  [0.68, 61, 6, 7, 40, 40, 130, 11, 21],
  [0.84, 69, 1, 1, 26, 44, 142, 10, 19],
  [1.00, 74, -7, -5, 12, 46, 150, 9, 17]]); // flat, his arms stretched forward
const RISE = line([[0, 3, 3, 3, 7, 2, 5, 15, 18], [0.35, 30, 3, 12, 34, 20, 44, 18, 40], [0.7, 55, 0, 4, 30, 36, 104, 14, 34], [1, 74, -7, -5, 12, 46, 150, 9, 17]]); // and back: his legs sink under him

/* ---------- the surfaces ---------- */
const flameU = { uT: U.time }, flameG = new T.CylinderGeometry(1, 0.12, 1, 14, 5, true).translate(0, -0.5, 0);
const flameM = () => new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: { ...flameU, uK: { value: 0 } },
  vertexShader: 'varying vec2 q; varying float f; void main(){ q = vec2(uv.x, 1. - uv.y); vec4 m = modelViewMatrix * vec4(position, 1.); vec3 n = normalize(normalMatrix * normal); f = abs(dot(n, normalize(-m.xyz))); gl_Position = projectionMatrix * m; }',
  fragmentShader: 'varying vec2 q; varying float f; uniform float uT, uK; void main(){ float w = .72 + .28 * sin(q.y * 21. - uT * 34. + sin(q.x * 12.57) * 1.7), a = pow(1. - q.y, 1.7) * smoothstep(0., .75, f) * w * uK; gl_FragColor = vec4(mix(vec3(.05, .30, 1.), vec3(.45, .80, 1.), pow(1. - q.y, 3.)) * a * 1.5, 1.); }' });

// K0: what is different in Gail's suit (js/marauder.js) and in the old heavy suit (js/heavy.js), and the head of whoever looks out of the helmet
export async function loadSuit(url, K0 = {}) {
  const Z = K0.scale || 1, E0 = K0.eyes ? V(...K0.eyes) : EYES, DIVE9 = K0.dive ? line(K0.dive) : DIVE, RISE9 = K0.rise ? line(K0.rise) : RISE, LENS = K0.lens || [0.186, 1.712, 0.09], [UP1, FORE] = K0.arm || ARM, LEG = K0.leg || BUILD, OLD = !!K0.old;
  const g = await reader().loadAsync(url), rest = g.scene.userData.rest || g.parser.json.scenes[0].extras.rest, src = {}; g.scene.updateMatrixWorld(true); g.scene.traverse((o) => { if (o.isSkinnedMesh) src[o.name.replace('m_', '')] = o; });
  const std = (o) => wet(new T.MeshStandardMaterial({ vertexColors: true, ...o })), metal = src.metal.material; for (const k of ['map', 'normalMap', 'roughnessMap']) if (metal[k]) metal[k].anisotropy = 8;
  if (K0.tile) for (const m of new Set(Object.values(src).flatMap((o) => [o.material.map, o.material.normalMap, o.material.roughnessMap, o.material.metalnessMap]))) if (m) m.repeat.set(K0.tile, K0.tile); // its corners say where they are in a picture of ten tiles
  metal.vertexColors = true; metal.metalness = 0.86; metal.roughness = 1; metal.envMapIntensity = 1.25; wet(metal);
  const M = { metal, helmet: metal, cloth: std({ roughness: 0.86 }), black: std({ roughness: 0.56, metalness: 0.08 }), rim: std({ roughness: 0.5 }), inside: std(K0.old ? { roughness: 0.72, metalness: 0.1, envMapIntensity: 0.5 } : { roughness: 0.45, metalness: 0.35 }), visor: wet(new T.MeshPhysicalMaterial({ color: 0x04070b, roughness: 0.05, metalness: 0.25, envMapIntensity: 1.9, clearcoat: 1, clearcoatRoughness: 0.03 })), screen: screenMat[1], panel: screenMat[0] };
  if (K0.thrusters) { // painted armour, bare gold and steel, and a clear glass
    const bare = metal.clone(), [m0, e0, m1, e1] = K0.shine || [0.45, 1.0, 0.72, 1.4]; metal.metalness = m0; metal.envMapIntensity = e0; bare.metalness = m1; bare.envMapIntensity = e1; wet(bare); Object.assign(M, { bare, hbare: bare, hud: new T.MeshBasicMaterial({ color: 0x46c8f0 }), glass: Object.assign(wet(new T.MeshPhysicalMaterial({ color: 0x9fd4ea, transparent: true, opacity: 0.12, roughness: 0.04, metalness: 0, envMapIntensity: 2.0, depthWrite: false })), { name: 'glass' }) });
  }
  for (const m of screenMat.slice(0, 2)) { m.map.center.set(0.5, 0.5); m.map.rotation = Math.PI; } // he reads the screens on his arms from his side
  const OP = K0.open || 1, JUMP = K0.jump ? line(K0.jump) : null, J9 = [], HEAD = OLD ? ['helmet', 'rim', 'hbare', 'glass'] : ['helmet', 'rim', 'visor', 'lamp', 'hbare', 'glass', 'hud'], OWN = ['inside', 'panel'];

  let rims = null; // the edge of the helmet, with and without the small microphone in front of her mouth
  const face4 = OLD ? K0.faces() : null; // the pictures on its gauges
  return (mine = K0.head) => {
    const G = new T.Group(), skel = src.metal.skeleton, B = {}, R0 = {}, bones = skel.bones.map((b) => { const n = new T.Bone(); n.name = b.name; B[b.name] = n; R0[b.name] = V(...rest[b.name]); return n; }); skel.bones.forEach((b, i) => { const p = b.parent?.isBone ? b.parent.name : null; bones[i].position.copy(R0[b.name]); if (p) { B[p].add(bones[i]); bones[i].position.sub(R0[p]); } else G.add(bones[i]); });
    const sk = new T.Skeleton(bones, bones.map((b) => new T.Matrix4().makeTranslation(R0[b.name].x, R0[b.name].y, R0[b.name].z).invert())), part = {}, lampM = new T.MeshBasicMaterial({ color: 0x30363c }), glowM = new T.MeshBasicMaterial({ color: 0x0b1a26 }), at = new T.Matrix4();
    for (const [k, o] of Object.entries(src)) { const m = (part[k] = new T.SkinnedMesh(o.geometry, k === 'lamp' ? lampM : k === 'glow' ? glowM : M[k])); m.name = 'suit ' + k; { const b = o.skeleton.bones[0]; m.bind(sk, at.makeTranslation(...rest[b.name]).multiply(o.skeleton.boneInverses[0])); } /* each part of the file is packed in a box of its own: this unpacks it */ m.frustumCulled = false; m.castShadow = !['screen', 'panel', 'inside', 'lamp', 'glow', 'rim', 'visor', 'glass', 'hud'].includes(k); m.receiveShadow = m.castShadow; if (k === 'glass') m.renderOrder = 3; G.add(m); } G.scale.setScalar(Z);
    const her = mine ? bust(mine, B, R0, E0, Z, OLD) : null; // her own head, inside the helmet
    if (her && !OLD) rims ||= [part.rim.geometry, noMic(part.rim)];
    const collar = new T.Mesh(new T.CircleGeometry(K0.collar || 0.122, 28), new T.MeshStandardMaterial({ color: 0x0a0b0d, roughness: 0.95 })); collar.rotation.x = -1.47; collar.position.set(0, 0.022, 0.012); collar.visible = false; const lining = OLD ? K0.lining(B.head) : null; B.neck.add(collar); // black cloth under his chin, for when he looks down
    // the glow behind the thrusters, and a small one behind each boot
    const jets = (K0.thrusters ? K0.thrusters.flatMap(([n, d]) => [1, -1].map((g) => [n + (g > 0 ? 'L' : 'R'), g * d[0], d[1], d[2], K0.flame[0], K0.flame[1], K0.flame[2]])) : [['thrusterL', 0, -0.122, 0, 0.036, 0.42], ['thrusterR', 0, -0.122, 0, 0.036, 0.42], ['footL', 0, -0.150, -0.055, 0.020, 0.26], ['footR', 0, -0.150, -0.055, 0.020, 0.26]]).map(([b, x, y, z, r, l, far], i) => { const m = new T.Mesh(flameG, flameM()); m.position.set(x, y, z); if (far) { m.position.normalize(); m.quaternion.setFromUnitVectors(V(0, -1, 0), m.position); m.position.multiplyScalar(far); } m.scale.set(r, l, r); m.visible = false; m.renderOrder = 4; m.frustumCulled = false; B[b].add(m); return { m, u: m.material.uniforms.uK, l, foot: !K0.thrusters && i > 1 }; });

    const gauges = OLD ? K0.gauges(G, B, R0, face4, g.parser.json.scenes[0].extras.dials) : null;

    /* ---------- what he is doing ---------- */
    const st = { u: 0, f: 0, bow: 1, lean: 0, tip: 0, kick: 0, jet: 0, go: 0, walk: 0, light: 0, show: 0, on: false, t: 0, dz: 0, roll: 0, twist: 0, breath: 0, back: 0, w: 0, side: 0, sideV: 0, vx: 0, vy: 0, snap: [9, 9], open: [0.2, 0.2], hold: [false, false], seen: false };
    const sw = { L: { x: 0, vx: 0, z: 0, vz: 0 }, R: { x: 0, vx: 0, z: 0, vz: 0 } }, lg = { L: { x: 0, vx: 0, z: 0, vz: 0 }, R: { x: 0, vx: 0, z: 0, vz: 0 } }, LR = [['L', 1], ['R', -1]], K = [], K2 = [];
    const was = V(), loc = V(), acc = V(), q0 = Qt(), q1 = Qt(), q2 = Qt(), q3 = Qt(), QA = Qt(), QB = Qt(), eu = new T.Euler(), M4 = new T.Matrix4(), d1 = V(), d2 = V(), n1 = V(), n2 = V(), ex = V(), a1 = V(), a2 = V(), tgt = V(), aim = V(), off = V(), beam = V(0, 0, 1), lens = V(), front3 = V(), NA = Qt(), NB = Qt();
    const Wh = Qt(), Ws = Qt(), Wc = Qt(), Pp = V(), Pc = V(), sho = { L: V(), R: V() }, held = { L: V(0.23, 0.9, 0.2), R: V(-0.23, 0.9, 0.2) }, last = { L: [Qt(), Qt(), Qt()], R: [Qt(), Qt(), Qt()] };
    const spring = (o, k, ax, az, dt, kk, c) => { o.vx += (ax - kk * o.x - c * o.vx) * dt; o.vz += (az - kk * o.z - c * o.vz) * dt; o.x = clamp(o.x + o.vx * dt, -k, k); o.z = clamp(o.z + o.vz * dt, -k, k); };
    const face = (out, d, f) => { a1.copy(d).negate(); a2.copy(f).addScaledVector(a1, -f.dot(a1)).normalize(); ex.crossVectors(a1, a2); return out.setFromRotationMatrix(M4.makeBasis(ex, a1, a2)); }; // a limb that hangs along -y and has its front at z: turned so that it points along d with its front toward f

    const work9 = (t) => { const c = (t * 0.115) % 1; return smooth(0.02, 0.10, c) * (1 - smooth(0.22, 0.32, c)); }, idle9 = (t) => smooth(-0.25, 0.35, Math.sin(t * 0.33 + 0.6)), push9 = (x) => { const i = Math.floor(x), f = x - i; return i + ease(f * 2.1); }, cog = OLD ? (x) => push9(x / 0.8) * 0.8 : (x) => x; // the joints of the old suit: they turn, stop, and turn on
    // what comes before the pose: how far he has gone over, his kick, and the thrusters. Gives back how far the whole suit leans forward
    function think(dt, o) {
      const { vel, yaw = 0, pitch = 0, go = 0, jet = 0, first = false, walk = false, fig = null, swim = true } = o, sp = vel ? vel.length() : 0, cp = Math.cos(pitch), ahead = vel ? -(vel.x * Math.sin(yaw) * cp + vel.z * Math.cos(yaw) * cp) + vel.y * Math.sin(pitch) : 0;
      const want = swim && !walk && !fig && ahead > (st.on ? 0.55 : 0.95) ? 1 : 0; st.on = !!want; if (want && st.u < 0.06) st.bow = 1; if (!want && st.u > 0.94) st.bow = 0; const rate = want ? 1 / (1.55 + 0.35 * (1 - clamp(ahead / 3))) : -1 / (walk ? 1.0 : 1.9); st.u = clamp(st.u + rate * dt); st.f = ease(st.u) * 0.55 + st.u * 0.45;
      if (JUMP && fig) JUMP(fig.q, J9); st.jet = JUMP && fig ? Math.max(jet, J9[3] * fig.w) : jet; st.go = lerp(st.go, go, damp(2.2, dt)); const along = sp > 0.4 ? Math.asin(clamp(vel.y / sp, -1, 1)) * clamp(sp / 1.8) : 0; st.tip = lerp(st.tip, clamp(along, -1.15, 0.85) * st.f, damp(1.9, dt)); st.kick += dt * lerp(0.42, lerp(0.72, 0.5, jet), clamp(st.go)) * (0.35 + 0.65 * st.f);
      DIVE9(st.f, K); RISE9(st.f, K2); for (let i = 0; i < 8; i++) K[i] = lerp(K2[i], K[i], st.bow); st.walk = lerp(st.walk, walk ? clamp(sp / 0.55) : 0, damp(3.2, dt));
      st.lean = K[0] * D * (first ? 0.42 : 1) - st.tip * (first ? 0.3 : 1) + st.walk * (OLD ? (first ? 0.03 : 0.085) : first ? 0.05 : 0.17 - 0.09 * smooth(0.3, 1, st.light)); return st.lean;
    }
    // shoulder and elbow turn so that his wrist comes to a point. pole: where the elbow points
    function reach(s, to, px, py, pz) {
      const A = sho[s]; d1.subVectors(to, A); const L = clamp(d1.length(), 0.16, (UP1 + FORE) * 0.985); d1.normalize(); const a = (UP1 * UP1 - FORE * FORE + L * L) / (2 * L), h = Math.sqrt(Math.max(0, UP1 * UP1 - a * a)); n1.set(px, py, pz); n1.addScaledVector(d1, -n1.dot(d1)).normalize(); n2.copy(d1).multiplyScalar(a).addScaledVector(n1, h); d2.copy(d1).multiplyScalar(L).sub(n2).normalize(); d1.copy(n2).normalize(); n1.negate(); face(QA, d1, n1); face(QB, d2, n1);
    }
    // on the sea floor: hip, knee and ankle bend so that the boot is where js/wade.js put it
    function plant(s, g, w, S, y0) {
      const f = S.foot[g], tp = f.tip || 0, bk = tp > 0 ? LEG.toe || 0.17 : LEG.heel || -0.11, sf = bk * (1 - Math.cos(tp)) + LEG.A * Math.sin(tp), yaw = clamp(Math.atan2(Math.sin(f.yaw - S.yaw), Math.cos(f.yaw - S.yaw)), -0.8, 0.8); G.worldToLocal(tgt.set(f.x + Math.sin(f.yaw) * sf * Z, y0 + (f.y || 0) + (LEG.A * Math.cos(tp) + bk * Math.sin(tp)) * Z, f.z + Math.cos(f.yaw) * sf * Z)); /* the ankle, when the boot rolls over its toes or its heel */ n1.copy(R0['thigh' + s]).sub(R0.hips).applyQuaternion(Wh).add(Pp); tgt.sub(n1); const L = clamp(tgt.length(), 0.32, LEG.L1 + LEG.L2 - 0.003); d1.copy(tgt).normalize(); const a = (LEG.L1 ** 2 - LEG.L2 ** 2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, LEG.L1 ** 2 - a * a));
      n1.set(Math.sin(yaw * 0.7) + g * 0.10, 0, Math.cos(yaw * 0.7)); n1.addScaledVector(d1, -n1.dot(d1)).normalize(); n2.copy(d1).multiplyScalar(a).addScaledVector(n1, h); d2.copy(d1).multiplyScalar(L).sub(n2).normalize(); d1.copy(n2).normalize(); face(QA, d1, n1); face(QB, d2, n1);
      const T1 = B['thigh' + s], T2 = B['shin' + s], T3 = B['foot' + s]; T1.quaternion.slerp(q1.copy(Wh).invert().multiply(QA), w); T2.quaternion.slerp(q1.copy(QA).invert().multiply(QB), w); q2.copy((G.parent || G).quaternion).invert().multiply(q3.setFromEuler(eu.set(tp, f.yaw, 0, 'YXZ'))); T3.quaternion.slerp(q1.copy(QB).invert().multiply(q2), w);
    }
    G.rotation.order = 'YXZ';
    // o: { stand, first, vel, turn, look, wide, lamps, walk (js/wade.js), fig (a picture of js/frames.js), yaw }
    function pose(dt, t, o = {}) {
      const { stand = 0, first = false, vel = null, turn = 0, look = 0, wide = 1, lamps = false, walk = null, fig = null, side: aside = 0, by = null } = o; dt = Math.min(dt, 0.05); st.t = t; const S = walk?.S || null; st.w = S ? ease(walk.w) : Math.max(0, st.w - dt / 0.75); const w = S ? st.w : ease(st.w), /* his legs keep a little of the last step when he pushes off */ W = st.walk * w, f = stand ? 0 : st.f, swim = smooth(0.5, 1, f), idle = 1 - stand, live = 1 - clamp(W + swim), still = (1 - swim) * (1 - W);
      if (stand) { DIVE9(0, K); st.lean = 0; } for (const k of HEAD) if (part[k]) part[k].visible = !first; for (const k of OWN) if (part[k]) part[k].visible = first; collar.visible = first || !!(o.empty && (her || OLD)); if (lining) lining.visible = !first; if (rims) part.rim.geometry = rims[o.empty ? 1 : 0]; st.snap[0] += dt; st.snap[1] += dt;
      if (vel) { loc.copy(vel).applyQuaternion(q0.copy((G.parent || G).quaternion).invert()); acc.subVectors(loc, was).divideScalar(Math.max(dt, 1e-3)).clampLength(0, 7); was.copy(loc); } else { loc.set(0, 0, 0); acc.set(0, 0, 0); was.set(0, 0, 0); }
      // how far one boot is in front of the other drives hips, chest and arms while he walks
      let dz = 0, side = 0; if (S) { const a = S.foot[1], b = S.foot[-1], sy = Math.sin(S.yaw), cy = Math.cos(S.yaw); dz = clamp(((a.x - b.x) * sy + (a.z - b.z) * cy) / 0.62, -1.15, 1.15); side = S.side || 0; } st.dz = lerp(st.dz, dz * W, damp(7, dt)); st.roll = lerp(st.roll, side * W, damp(4, dt)); const air = Math.sin(t * 1.55), sway = Math.sin(t * 0.83 + 1), beat = Math.sin(st.kick * Math.PI * 2);
      /* hips, back and head */
      const bow = K[1] * D * (first ? 0.3 : 1), hipY = 0.10 * st.dz + 0.05 * beat * swim, hipR = -0.045 * st.roll + 0.05 * beat * swim * (first ? 0.3 : 1) + 0.018 * sway * live; Wh.setFromEuler(eu.set(0.03 * W, hipY, hipR, 'YXZ')); q1.setFromEuler(eu.set(bow * 0.45 + 0.010 * air + 0.03 * W, -hipY * 0.9, -hipR * 0.8, 'YXZ')); q2.setFromEuler(eu.set(bow * 0.55 + 0.016 * air * (1 - 0.5 * swim) + clamp(-acc.z * 0.006, -0.05, 0.05), -hipY * 0.9 - 0.10 * st.dz + clamp(turn * 0.05, -0.12, 0.12), -hipR * 0.4, 'YXZ'));
      Ws.copy(Wh).multiply(q1); Wc.copy(Ws).multiply(q2); B.hips.quaternion.copy(Wh); B.spine.quaternion.copy(q1); B.chest.quaternion.copy(q2);
      // his eyes stay in their place: everything else hangs from there
      Pp.copy(R0.hips); off.subVectors(R0.spine, R0.hips).applyQuaternion(Wh); Pc.copy(Pp).add(off); off.subVectors(R0.chest, R0.spine).applyQuaternion(Ws); Pc.add(off); off.subVectors(E0, R0.chest).applyQuaternion(Wc).add(Pc).sub(E0).negate(); off.x += 0.03 * st.roll * (first ? 0 : 1); if (first) { const k = smooth(0.1, 0.75, -look); off.y -= 0.11 * k; off.z -= 0.07 * k; } /* he bends his head over the edge of the collar */ B.root.position.copy(off); Pp.add(off); Pc.add(off); st.back = Pp.z * Math.cos(st.lean) - (Pp.y - EYES.y) * -Math.sin(st.lean) - EYES.z * 0;
      const up = clamp(-(st.lean + bow + 0.03 * W) * (first ? 0 : 1) + clamp(look, -0.7, 0.7) * lerp(0.55, 0.8, swim) , -(K0.neck || 1.10), 0.62), glance = live * idle * (0.10 * Math.sin(t * 0.37) * smooth(0.2, 0.9, Math.sin(t * 0.21) ** 2) + 0.02 * Math.sin(t * 0.9)); q1.setFromEuler(eu.set(up * 0.34, clamp(turn * 0.10, -0.22, 0.22) + glance * 0.4, 0, 'YXZ')); B.neck.quaternion.copy(q1); B.head.quaternion.setFromEuler(eu.set(up * 0.66 - 0.012 * air, clamp(turn * 0.16, -0.32, 0.32) + glance, 0, 'YXZ'));
      if (OLD) { // it turns in its ring, with a jerk at the start and at the end, and tips only a little
        const look9 = stand ? (o.empty ? 0 : 0.13 * cog(1.15 * Math.sin(t * 0.33)) * idle9(t)) : aside + live * 0.16 * cog(1.4 * Math.sin(t * 0.29) * smooth(0.1, 0.8, Math.sin(t * 0.17))); st.sideV += ((look9 - st.side) * 46 - st.sideV * 12) * dt; st.side += st.sideV * dt; const tip9 = up * 0.8 + 0.008 * air + 0.012 * Math.sin(t * 19) * clamp(Math.abs(st.sideV) * 0.5, 0, 0.5); B.neck.quaternion.identity(); B.head.quaternion.setFromEuler(eu.set(tip9, st.side, 0, 'YXZ'));
        if (first) { const vx = -look - (o.lean || 0), e9 = damp(17, dt); if (!st.seen) { st.vx = vx; st.vy = aside; } st.vx = lerp(st.vx, vx, e9); st.vy = lerp(st.vy, aside, e9); B.view.position.copy(E0).sub(B.root.position); B.view.quaternion.setFromEuler(eu.set(vx + clamp(st.vx - vx, -0.03, 0.03), aside + clamp(st.vy - aside, -0.04, 0.04), 0, 'YXZ')); } // the frame round the glass comes a moment after his eyes
      }
      if (her) her.turn(dt, t, !first && !o.empty, /* empty: nobody is in it, as long as it stands on the boat */ clamp(-(st.lean + bow) + clamp(look, -0.7, 0.7) * 0.7 - up, -0.55, 0.35), clamp(turn * 0.12, -0.3, 0.3) + glance * 1.6);
      /* the two lamps at the sides of his helmet. His claws stay free */
      st.light = clamp(st.light + (lamps && (!stand || o.show) ? dt : -dt) / 0.2); if (OLD) { lampM.color.setRGB(lerp(0.16, 4.6, st.light), lerp(0.13, 3.7, st.light), lerp(0.09, 2.3, st.light)); gauges.set(dt, t, o.deep || 0, o.used || 0); } else lampM.color.setRGB(lerp(0.05, 2.6, st.light), lerp(0.065, 3.5, st.light), lerp(0.08, 4.6, st.light));
      for (const [s, g] of LR) {
        const i = g > 0 ? 0 : 1, j = sw[s], l = lg[s], ph = g * 0.9, A = B['uarm' + s], F = B['fore' + s], H = B['hand' + s], C = B['shoulder' + s]; for (let k = 0; k < 2; k++) { spring(j, 0.42, -acc.z * 0.55 - g * turn * 1.1, -acc.x * 0.6 - turn * 0.8, dt / 2, 15, 4.4); spring(l, 0.42, acc.z * 0.6 + acc.y * 0.2, -acc.x * 0.55 - turn * 1.3, dt / 2, 9, 3.2); }
        const sn = st.snap[i], grab = smooth(0, 0.35, sn) * (1 - smooth(0.95, 1.7, sn)), front = -g * st.dz; /* the arm goes with the other leg */ C.quaternion.setFromEuler(eu.set(0, 0, g * (0.012 * air * idle + 0.10 * smooth(100, 150, K[5]) + 0.02 * front), 'XYZ')); q2.copy(Wc).multiply(C.quaternion); sho[s].subVectors(R0['uarm' + s], R0['shoulder' + s]).applyQuaternion(q2).add(off.subVectors(R0['shoulder' + s], R0.chest).applyQuaternion(Wc)).add(Pc);
        /* where the arm would be without anything to do */
        const jp = JUMP && fig ? fig.w * smooth(1, 1.3, fig.q) : 0, s9 = K0.reach ? Math.sin(st.kick * 2.6 + (g > 0 ? 0 : Math.PI)) * K0.reach * swim : 0, a = (lerp(K[5], OLD ? 7 + 13 * cog(front) : 9 + 27 * front, W) + s9 + swim * (5 * Math.sin(st.kick * Math.PI * 2 + ph)) + live * idle * (1.6 * Math.sin(t * 0.8 + ph) + 2)) * D + j.x * idle * (1 - 0.6 * swim), out = (lerp(K[6], OLD ? 26 : 13, W) + 1.5 * Math.sin(t * 0.6 + ph) * idle) * D + g * j.z * idle * 0.7, el0 = Math.max(0.12, (lerp(K[7], OLD ? 27 + 9 * cog(front) : 30 + 20 * Math.max(0, front) + 6 * front, W) + (OLD ? work9(t + g * 3.1) * 16 : 0) - s9 * 0.45 + swim * 5 * Math.sin(st.kick * Math.PI * 2 + ph + 1) + idle * 3 * Math.sin(t * 0.9 + ph)) * D + j.x * 0.35), el = jp ? lerp(el0, J9[2] * D, jp) : el0;
        const aa = jp ? lerp(a, J9[0] * D, jp) : a, oo = jp ? lerp(out, J9[1] * D, jp) : out, ca = Math.cos(aa), sa = Math.sin(aa), co = Math.cos(oo), so = Math.sin(oo); d1.set(g * so, -co * ca, co * sa); n1.set(-g * 0.16, sa, ca).normalize(); d2.copy(d1).multiplyScalar(Math.cos(el)).addScaledVector(n1, Math.sin(el)).normalize(); d1.applyQuaternion(Wc); d2.applyQuaternion(Wc); n1.applyQuaternion(Wc); front3.copy(n1); face(QA, d1, n1); n2.copy(n1).multiplyScalar(Math.cos(el)).addScaledVector(d1, -Math.sin(el)); face(QB, d2, n2);
        aim.copy(d2); let wr = 0;
        if (first || grab > 0.01) {
          // a place in front of him, measured the way he looks: x to his left, y up, z forward
          const x = st.lean, cx = Math.cos(x), sx = Math.sin(x), into = (v) => { const y = v.y * cx + v.z * sx; v.z = v.z * cx - v.y * sx; v.y = y; return v; }; n1.copy(d1).multiplyScalar(UP1).addScaledVector(d2, FORE).add(sho[s]); let k = 0;
          if (first) { const nar = clamp(wide / 1.25, 0.55, 1), lk = clamp(look * 0.62, -0.6, 0.35), c = Math.cos(lk), q = Math.sin(lk); tgt.set(g * ((OLD ? 0.335 : 0.265) * nar + 0.008 * Math.sin(t * 0.7 + ph)) + j.z * 0.10, (OLD ? -0.300 : -0.235) + 0.008 * Math.sin(t * 0.9 + ph) + 0.03 * front * W + grab * 0.05 + 0.02 * swim, (OLD ? 0.40 : 0.36) + 0.05 * swim + 0.07 * front * W + j.x * 0.12 + grab * 0.12); const y = tgt.y * c + tgt.z * q; tgt.z = tgt.z * c - tgt.y * q; tgt.y = y; aim.set(-g * 0.34 * nar, 0.18, 1).normalize(); { const yy = aim.y * c + aim.z * q; aim.z = aim.z * c - aim.y * q; aim.y = yy; } into(tgt).add(E0); into(aim); k = 1; }
          else { tgt.set(g * 0.02, lerp(-0.18, -0.02, f), 0.50); aim.set(-g * 0.15, 0, 1).normalize(); into(tgt).add(sho[s]); into(aim); k = grab; }
          n1.lerp(tgt, k); held[s].lerp(n1, first && !st.seen ? 1 : damp(first ? 11 : 13, dt)); tgt.copy(held[s]); q3.copy(Wc); off.set(g * 0.75, -0.72, -0.12).applyQuaternion(q3); const e = first ? 1 : smooth(0, 0.7, grab); off.multiplyScalar(e).addScaledVector(front3, e - 1); NA.copy(QA); NB.copy(QB); reach(s, tgt, off.x, off.y, off.z); if (e < 1) { QA.slerp(NA, 1 - e); QB.slerp(NB, 1 - e); } /* his arm comes from where it was */ wr = k;
        } else held[s].copy(d1).multiplyScalar(UP1).addScaledVector(d2, FORE).add(sho[s]);
        A.quaternion.copy(q1.copy(q2).invert().multiply(QA)); F.quaternion.copy(q1.copy(QA).invert().multiply(QB)); B['pad' + s].quaternion.copy(q1.identity()).slerp(A.quaternion, 0.52);
        // the hand: along the forearm, or toward what he points at, but no further than the joint allows
        if (wr > 0.001) { d2.set(0, -1, 0).applyQuaternion(QB); q3.setFromUnitVectors(d2, aim.normalize()); const an = 2 * Math.acos(clamp(Math.abs(q3.w))), m = Math.min(1, 1.05 / Math.max(an, 1e-4)); q1.identity().slerp(q3, m * wr).multiply(QB); H.quaternion.slerp(q3.copy(QB).invert().multiply(q1), first && !st.seen ? 1 : damp(14, dt)); } else { q1.setFromEuler(eu.set((-6 - 10 * swim + 5 * Math.sin(t * 0.7 + ph)) * D, g * -0.25 * swim, 0, 'XYZ')); H.quaternion.slerp(q1, damp(7, dt)); }
        /* the claws: open wide, shut with a snap, or closed round something */
        const grip = st.hold[i] ? 0.06 : -1, wantO = grip >= 0 ? grip : grab > 0.01 ? (sn < 0.5 ? 0.62 : 0.0) : 0.20 + 0.045 * Math.sin(t * 0.7 + ph) + 0.10 * swim + (OLD && !o.empty ? 0.42 * work9(t + g * 3.1 - 0.6) * (0.5 + 0.5 * Math.cos(t * 3.4)) : 0); const was9 = st.open[i]; st.open[i] = lerp(was9, wantO, damp(grab > 0.01 && sn > 0.5 ? 26 : OLD ? 5 : 7, dt)); const op = st.open[i]; for (let c = 1; c < 4; c++) { const z = c < 3 ? g : -g, lag = 1 + (c - 2) * 0.05; B[`claw${c}${s}`].rotation.z = z * op * 0.62 * lag * OP; B[`tip${c}${s}`].rotation.z = z * op * 0.52 * OP; }
        /* legs */
        const T1 = B['thigh' + s], T2 = B['shin' + s], T3 = B['foot' + s], b2 = Math.sin(st.kick * Math.PI * 2 + (g > 0 ? 0 : Math.PI)), b3 = Math.sin(st.kick * Math.PI * 2 + (g > 0 ? 0 : Math.PI) - 1.25), amp = swim * lerp(1, 0.24, st.jet * st.jet) * lerp(0.45, 1, clamp(st.go)), hang = live * idle * (1 - w); let th = K[2] * D * (first ? 0.6 : 1) + amp * 17 * D * b2 - l.x * idle * 0.7 + hang * (9 + 3 * Math.sin(t * 0.75 + ph)) * D, kn = K[3] * D * (first ? 0.8 : 1) + amp * (17 + 25 * b3) * D - swim * 9 * D * smooth(0.5, 1, st.jet) + hang * (14 + 4 * Math.sin(t * 0.75 + ph - 0.8)) * D + Math.abs(l.x) * 0.4 * idle, ft = K[4] * D * (1 - 0.72 * swim * smooth(0.5, 1, st.jet)) + amp * 8 * D * b3 + hang * 14 * D, ou = g * (0.075 + 0.02 * swim + 0.03 * hang) + l.z * idle * 0.6;
        if (stand) { th = 0.02; kn = 0.05 + (OLD ? 0.012 * air : 0); ft = 0.03 - 0.0; ou = g * 0.10; } T1.quaternion.setFromEuler(eu.set(-th, 0, ou, 'ZXY')); T2.quaternion.setFromEuler(eu.set(Math.max(0.02, kn), 0, 0, 'XYZ')); T3.quaternion.setFromEuler(eu.set(stand ? -kn + th : ft, 0, stand ? -ou : 0, 'XYZ'));
        if (fig) { const P9 = g > 0 ? fig.L : fig.R, ln = fig.hip[0], q = fig.w; q1.setFromEuler(eu.set(-P9.th - ln, 0, P9.out, 'ZXY')); T1.quaternion.slerp(q1, q); q1.setFromEuler(eu.set(P9.th - P9.sh, 0, 0, 'XYZ')); T2.quaternion.slerp(q1, q); q1.setFromEuler(eu.set(P9.ft + P9.sh, 0, 0, 'XYZ')); T3.quaternion.slerp(q1, q); } // the big step off the boat
        if (S && w > 0.002) { plant(s, g, w, S, walk.y); last[s][0].copy(T1.quaternion); last[s][1].copy(T2.quaternion); last[s][2].copy(T3.quaternion); } else if (w > 0.002) { T1.quaternion.slerp(last[s][0], w); T2.quaternion.slerp(last[s][1], w); T3.quaternion.slerp(last[s][2], w); }
        B['knee' + s].quaternion.copy(q1.identity()).slerp(T2.quaternion, 0.5); if (K0.thrusters) for (const [n] of K0.thrusters) B[n + s].rotation.x = lerp(B[n + s].rotation.x, K0.tilt(f, st.go * (vel ? 1 : 0)) + st.tip * -0.15, damp(4, dt)); else B['thruster' + s].rotation.x = lerp(B['thruster' + s].rotation.x, clamp(0.95 * st.go * (1 - f) * (vel && loc.z > 0.2 ? 1 : 0) * (first ? 0.6 : 1) + st.tip * -0.15, -0.2, 1), damp(4, dt));
      }
      /* thrusters */
      const J = stand ? 0 : st.jet, fl = 0.93 + 0.07 * Math.sin(t * 31); glowM.color.setRGB(lerp(0.012, 0.75, J) * fl, lerp(0.045, 2.1, J) * fl, lerp(0.085, 5.2, J) * fl); for (const q of jets) { const k = q.foot ? smooth(0.55, 1, J) * smooth(0.4, 0.9, f) : J; q.m.visible = k > 0.015; if (q.m.visible) { q.u.value = k * fl; q.m.scale.y = q.l * (0.25 + 0.75 * k) * (0.94 + 0.06 * Math.sin(t * 43 + q.l * 90)); } }
      st.seen = first; beam.set(0, 0, 1).applyQuaternion(H9(q1)); /* where his helmet points */ return st;
    }
    const H9 = (q) => { q.copy((G.parent || G).quaternion); for (const n of ['root', 'hips', 'spine', 'chest', 'neck', 'head']) q.multiply(B[n].quaternion); return q; };
    pose(0.016, 0, { stand: 1, empty: true });
    const pick = (s) => (s === 0 ? [0, 1] : [s > 0 ? 0 : 1]);
    return { G, B, part, st, eyes: E0.clone().multiplyScalar(Z), her, think, pose, beam, jets, lens: OLD ? (g, z = 0.09) => B.chest.localToWorld(lens.set(LENS[0], LENS[1], z + LENS[2]).sub(R0.chest)) : (g, z = 0.09) => B.head.localToWorld(lens.set(g * LENS[0], LENS[1], z + LENS[2] - 0.09).sub(R0.head)), // where the light of his helmet starts. g: 1 the left lamp, -1 the right one, 0 between them
      // the claws, for everything he takes hold of. s: 1 left, -1 right, 0 both
      grab(s = 0) { for (const i of pick(s)) st.snap[i] = 0; }, close(s = 0) { for (const i of pick(s)) st.hold[i] = true; }, release(s = 0) { for (const i of pick(s)) st.hold[i] = false; },
      get state() { const lit = st.light > 0.5 ? 'WithFlashlight' : ''; return Math.min(st.snap[0], st.snap[1]) < 1.7 || st.hold[0] || st.hold[1] ? 'ClawInteraction' : st.walk > 0.15 ? 'Walking' + lit : st.on && st.u < 1 ? 'Diving' : st.u > 0.5 ? (st.jet > 0.7 ? 'ThrusterActive' : 'Swimming' + lit) : 'Idle'; } };
  };
}
// puts the detailed suit in the place of the simple one
export function wear(group, one) { for (const c of [...group.children]) group.remove(c); group.add(one.G); Object.assign(group.userData, { suit: one, real: true }); }

// The head of the person who wears it, taken from her own body (js/human.js): face, eyes and hair, on two joints inside the helmet. Her plait is drawn in to one point at her neck, where the collar hides it
function noMic(m) { // the same corners, without the triangles of the microphone: it would hang in the air of an empty helmet
  const g = m.geometry, p = g.attributes.position, I = g.index, at = V(), mic = new Uint8Array(p.count), keep = []; for (let i = 0; i < p.count; i++) { at.fromBufferAttribute(p, i).applyMatrix4(m.bindMatrix); mic[i] = at.x > -0.100 && at.x < -0.015 && at.y > 1.630 && at.y < 1.710 && at.z > 0 && at.z < 0.122 ? 1 : 0; }
  for (let i = 0; i < I.count; i += 3) { const a = I.getX(i), b = I.getX(i + 1), c = I.getX(i + 2); if (!(mic[a] && mic[b] && mic[c])) keep.push(a, b, c); }
  const e = new T.BufferGeometry(); for (const [k, a] of Object.entries(g.attributes)) e.setAttribute(k, a); e.setIndex(keep); return e;
}
function bust(H, B, R0, eyes, Z) {
  const { M, rest, bones, eye0, lids = [], kit } = H, neck = new T.Bone(), head = new T.Bone(), pin = new T.Bone(), P = new T.Matrix4().makeTranslation(eyes.x, eyes.y, eyes.z).multiply(new T.Matrix4().makeScale(1 / Z, 1 / Z, 1 / Z)).multiply(new T.Matrix4().makeTranslation(-eye0.x, -eye0.y, -eye0.z)), at = rest.head.clone().applyMatrix4(P);
  B.head.add(neck); neck.add(head); head.add(pin); head.position.copy(at).sub(R0.head); pin.scale.setScalar(0); pin.position.set(0, -0.05, -0.04); const inv = new T.Matrix4().makeTranslation(-at.x, -at.y, -at.z), back = new T.Matrix4().makeTranslation(-R0.head.x, -R0.head.y, -R0.head.z), all = [];
  for (const k of ['head', 'eyes', 'hair']) { const o = M[k]; if (!o) continue; const S = o.skeleton, b0 = S.bones[0], U = P.clone().multiply(new T.Matrix4().makeTranslation(rest[b0.name].x, rest[b0.name].y, rest[b0.name].z)).multiply(S.boneInverses[0]); // from the packed corners of her model to a place in the suit
    const m = new T.SkinnedMesh(o.geometry, o.material), list = S.bones.map((b) => (/^br\d/.test(b.name) ? pin : b.name === 'head' || rest[b.name].y > rest.head.y ? head : neck)); m.bind(new T.Skeleton(list, list.map((b) => (b === neck ? back : inv).clone().multiply(U))), new T.Matrix4()); m.frustumCulled = false; m.castShadow = false; m.receiveShadow = true; B.root.parent.add(m); all.push(m); }
  const shut = lids.map((l) => { const g = new T.Group(), c = l.clone(); g.scale.setScalar(1 / Z); head.add(g); c.visible = true; g.add(c); all.push(g); return c; });
  return { all, head, turn(dt, t, seen, nod, side) { for (const o of all) o.visible = seen; if (!seen) return; const b = t % 4.3, c = (t + 1.7) % 11.9, k = Math.max(smooth(0, 0.07, b) * (1 - smooth(0.10, 0.24, b)), smooth(0, 0.07, c) * (1 - smooth(0.10, 0.22, c))); for (const l of shut) l.rotation.x = -0.80 + 1.10 * k; const e = damp(5, dt); head.rotation.x = lerp(head.rotation.x, nod * 0.85, e); head.rotation.y = lerp(head.rotation.y, side, e); } };
}
