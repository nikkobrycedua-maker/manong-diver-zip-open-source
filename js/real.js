// The real size of every animal and the real way it swims.
import { clamp, lerp, smooth, TAU, lite } from './geo.js';

// metres, what is measured, how it moves, and how big the model has to be drawn to measure exactly that. Sizes of normal adults; most are from Wikipedia and FishBase.
const REAL = {
  auriga: [0.19, 'long', 'row', 0.1935], copperband: [0.17, 'long', 'row', 0.178], emperor: [0.33, 'long', 'row', 0.3402], regal: [0.2, 'long', 'row', 0.2083], bullethead: [0.27, 'long', 'labri', 0.2755], bluebarred: [0.42, 'long', 'labri', 0.4221], powderblue: [0.19, 'long', 'row', 0.1929], yellowtang: [0.16, 'long', 'row', 0.1636], chromis: [0.075, 'long', 'row', 0.0746], sergeant: [0.15, 'long', 'row', 0.1508], humbug: [0.065, 'long', 'row', 0.0663], anthias: [0.09, 'long', 'row', 0.0896], fusilier: [0.27, 'long', 'carang', 0.2647], goatfish: [0.26, 'long', 'row', 0.2574], moonwrasse: [0.19, 'long', 'labri', 0.1827], picasso: [0.2, 'long', 'balist', 0.2051],
  needlefish: [.6, 'long', 'carang', .492], salp: [.05, 'long', 'chain', .6], mahimahi: [1.2, 'long', 'carang', 1.13], clownfish: [0.09, 'long', 'row', 0.0909], krill: [.04, 'long', 'shrimp', .037],
  moonjelly: [.38, 'wide', 'jelly', .373], bluetang: [0.22, 'long', 'row', 0.224], barracuda: [1.3, 'long', 'cruise', 1.19], giantclam: [1.1, 'wide', 'still', 1.45], greenturtle: [1.1, 'shell', 'turtle', 1.5],
  bluering: [.15, 'long', 'crawl', .19], lionsmane: [1.5, 'wide', 'jelly', 2.24], cuttlefish: [.5, 'long', 'ripple', .595], mooridol: [0.19, 'long', 'row', 0.2043], lionfish: [.36, 'long', 'hover', .35],
  hammerhead: [3, 'long', 'shark', 2.73], mantisshrimp: [.16, 'long', 'shrimp', .148], stripedbass: [1, 'long', 'cruise', .943], bullshark: [2.6, 'long', 'shark', 2.41], horseshoe: [.5, 'long', 'legs', .526],
  seahorse: [.02, 'tall', 'still', .0206], wrasse: [1.5, 'long', 'row', 1.46], bluecrab: [.22, 'wide', 'crab', .239], trevally: [.6, 'long', 'carang', .583], dugong: [2.8, 'long', 'dugong', 2.72],
  whitetip: [1.6, 'long', 'shark', 1.48], gardeneel: [.4, 'long', 'sway', .33], moray: [2.4, 'long', 'eel', 2.38], spotdolphin: [2.2, 'long', 'dolphin', 2.14], whaleshark: [10, 'long', 'bigshark', 9.17],
  anchovy: [.15, 'long', 'carang', .142], dolphin: [2.3, 'long', 'dolphin', 2.23], greathammer: [4.5, 'long', 'shark', 4.09], humpback: [14, 'long', 'whale', 13.6], yellowfin: [1.8, 'long', 'tuna', 1.75],
  plumose: [.3, 'tall', 'sway', .484], mackerel: [.35, 'long', 'carang', .33], mako: [2.9, 'long', 'lamnid', 2.79], bluewhale: [25, 'long', 'whale', 24.3], manta: [3.4, 'wide', 'manta', 1.94],
  dogfish: [.95, 'long', 'shark', .88], bottlenose: [3, 'long', 'dolphin', 2.91], orca: [7, 'long', 'dolphin', 6.8], thresher: [3, 'long', 'thresher', 2.04], cod: [1, 'long', 'cruise', .971],
  bowhead: [16, 'long', 'whale', 15.5], greatwhite: [4.6, 'long', 'lamnid', 4.38], mola: [1.8, 'long', 'mola', 2.34], flounder: [.5, 'long', 'flat', .538], murre: [.44, 'long', 'murre', .436],
  redsnapper: [.65, 'long', 'cruise', .613], nautilus: [.2, 'tall', 'nautilus', .244], coelacanth: [1.7, 'long', 'coel', 1.65], oarfish: [7, 'long', 'oar', 7], bluefin: [2.4, 'long', 'tuna', 2.33],
  blueshark: [3, 'long', 'shark', 2.78], furseal: [1.8, 'long', 'furseal', 1.71], firefly: [.075, 'long', 'squid', .0773], spidercrab: [3.7, 'wide', 'crab', 3.49], lanternshark: [.19, 'long', 'shark', .176],
  hatchetfish: [.08, 'long', 'carang', .0734], redking: [1.6, 'wide', 'crab', 1.62], humboldt: [1.8, 'long', 'squid', 1.78], strawberry: [.22, 'long', 'squid', .259],
  flowerbasket: [.25, 'tall', 'still', .263], penguin: [1.15, 'long', 'penguin', 1.12], lanternfish: [.1, 'long', 'carang', .0943], seaangel: [.04, 'long', 'angel', .0408],
  oceanmanta: [5.5, 'wide', 'manta', 2.89], bristlemouth: [.06, 'long', 'cruise', .055], barreleye: [.15, 'long', 'hover', .142], pilotwhale: [5.5, 'long', 'dolphin', 5.34],
  lancetfish: [1.8, 'long', 'cruise', 1.65], giantpacific: [4, 'wide', 'crawl', 3.4], viperfish: [.27, 'long', 'cruise', .214], giantsiph: [40, 'long', 'chain', 39], gossamer: [.08, 'long', 'worm', .0792],
  giantsquid: [11, 'long', 'squid', 10.8], phronima: [.04, 'long', 'shrimp', .0388], spermwhale: [15, 'long', 'whale', 14.4], vampire: [.3, 'long', 'vampire', .37], cockatoo: [.45, 'long', 'squid', .549],
  cookiecutter: [.48, 'long', 'shark', .466], goblin: [3.6, 'long', 'lazy', 2.75], fangtooth: [.16, 'long', 'cruise', .147], snipeeel: [1.4, 'long', 'ribbon', 1.3], leatherback: [2, 'long', 'turtle', 2.13],
  sevenarm: [3.3, 'tall', 'web', 4.02], atolla: [.15, 'wide', 'jelly', .163], gulper: [.8, 'long', 'whip', .784], narwhal: [4.5, 'long', 'whale', 4.4], cystisoma: [.1, 'long', 'shrimp', .0962],
  frilled: [1.7, 'long', 'eel', 1.68], bloodbelly: [.14, 'tall', 'comb', .179], loosejaw: [.22, 'long', 'cruise', .204], colossal: [4.2, 'long', 'squid', 4.29], greenland: [4.4, 'long', 'lazy', 4.07],
  basketstar: [.7, 'wide', 'still', .761], bubblegum: [3, 'tall', 'sway', 3.16], angler: [.15, 'long', 'hover', .15], isopod: [.33, 'long', 'legs', .351], phantom: [10, 'tall', 'jelly', 10.6],
  pocketshark: [.3, 'long', 'shark', .278], swallower: [.2, 'long', 'cruise', .183], psychedelic: [.03, 'wide', 'jelly', .0405], yeti: [.15, 'long', 'crab', .176], ostracod: [.03, 'long', 'shrimp', .0312],
  whipgulper: [1.6, 'long', 'whip', 1.57], elephantseal: [5, 'long', 'elephant', 4.55], scalyfoot: [.045, 'long', 'still', .1], pompeii: [.11, 'long', 'sway', .19], tubeworm: [2, 'tall', 'sway', 1.8],
  brittlestar: [.28, 'across', 'crust', .28], reefstar: [.31, 'across', 'crust', .31], spiderfish: [.25, 'long', 'stand', .27], squatlobster: [.07, 'long', 'crust', .075], megamouth: [5.2, 'long', 'graze', 5.2],
  hagfish: [.55, 'long', 'eel', .529], blobfish: [.65, 'long', 'hover', .607], combdeep: [.12, 'tall', 'comb', .1], squidworm: [.09, 'long', 'worm', .1], osedax: [.05, 'long', 'sway', .25],
  cuviers: [6, 'long', 'whale', 5.83], rabbitfish: [1.2, 'long', 'wings', 1.09], pearlocto: [.35, 'long', 'crawl', .473], firebreather: [.15, 'long', 'shrimp', .139], harpsponge: [.37, 'tall', 'still', .627],
  grenadier: [.8, 'long', 'tad', .727], greenbomber: [.03, 'long', 'worm', .0316], dogfishdeep: [1, 'long', 'shark', .926], seaspider: [.5, 'wide', 'legs', .515], bigelowray: [.5, 'long', 'skate', .397],
  hermit: [.08, 'long', 'crab', .11], faceless: [.46, 'long', 'tad', .418], tripod: [.37, 'long', 'still', .319], corallimorph: [.25, 'wide', 'sway', .266], rattail: [.8, 'long', 'tad', .727],
  bigfin: [6.4, 'tall', 'bigfin', 3.6], bigprawn: [.28, 'long', 'crust', .275], umbellula: [2, 'tall', 'sway', 2.02], deepclam: [.16, 'long', 'still', .55], seaquirt: [.2, 'tall', 'sway', .227],
  owlfish: [.16, 'long', 'cruise', .151], kermadec: [.23, 'long', 'tad', .217], dumbo: [.25, 'tall', 'dumbo', .368], headless: [.23, 'long', 'cape', .271], supergiant: [.3, 'long', 'crust', .3],
  mariana: [.24, 'long', 'tad', .226], hadalshrimp: [.2, 'long', 'crust', .197], dulcibella: [.04, 'long', 'crust', .04], plasticus: [.05, 'long', 'crust', .05], hadalchiton: [.008, 'long', 'still', .008], benthiccomb: [.15, 'tall', 'comb', .227], deepcomb: [.1, 'tall', 'comb', .122, 'Not measured. Shown about 10 cm tall'], octacnemid: [.2, 'tall', 'sway', .227],
  deepestfish: [.2, 'long', 'tad', .189], abyssobrotula: [.17, 'long', 'tad', .16], princaxelia: [.06, 'long', 'crust', .06], seapig: [.11, 'long', 'legs', .108], pectis: [.05, 'wide', 'jelly', .0581],
  trenchcucumber: [.1, 'long', 'legs', .1], hirondellea: [.045, 'long', 'crust', .045],
};

/* How real animals swim. A backbone bends like a wave that runs from head to tail.
   amp: how far the tail tip goes to each side, in body lengths (almost every fish: a tenth). wave: how strong the bend is along the body, as a + b s + c s² + d s⁴, from the nose (0) to the tail (1).
   k: how many bends fit in the body (2π is one whole wave). go: how far one tail beat takes it, in body lengths. hz: beats a second for those that do not depend on speed.
   fin: side fins as [how wide they swing, 0 rowing or 1 wings, beats for each tail beat, how much the tip trails]. burst: swims a few beats, then glides. bend: how much the body curves into a turn. */
const STIFF = [0.08, -0.25, 0.17, 1], HALF = [0.2, -0.8, 1.6, 0], MOST = [0.3, -0.9, 1.6, 0], WHOLE = [0.3, 0.1, 0.6, 0], WHIP = [0.12, -0.35, 1.23, 0], SHARK = [0.25, -0.5, 1.25, 0], FLUKE = [0.2, -0.75, 1.55, 0];
export const STYLES = {
  tuna: { amp: 0.085, wave: STIFF, k: 5.6, go: 0.62, fin: [0.08, 0, 0.25, 2], bend: 0.45 }, // only the tail moves, the body stays stiff
  lamnid: { amp: 0.09, wave: STIFF, k: 5.2, go: 0.6, fin: [0.03, 0, 0.2, 1], bend: 0.5 }, // great white and mako swim like tuna
  carang: { amp: 0.1, wave: HALF, k: 6.6, go: 0.62, fin: [0.22, 0, 0.5, 5], burst: 0.35 },
  cruise: { amp: 0.1, wave: MOST, k: 7, go: 0.6, fin: [0.3, 0, 0.5, 6], burst: 0.5 },
  shark: { amp: 0.11, wave: SHARK, k: 7.4, go: 0.6, fin: [0.04, 0, 0.3, 1], bend: 1.1 }, // slow sweeps of the whole back half
  thresher: { amp: 0.1, wave: [0.12, -0.35, 1.23, 0], k: 6.6, go: 0.5, fin: [0.04, 0, 0.3, 1] },
  bigshark: { amp: 0.085, wave: SHARK, k: 6.4, go: 0.6, fin: [0.03, 0, 0.3, 1], bend: 0.8 },
  lazy: { amp: 0.09, wave: SHARK, k: 7.6, go: 0.55, fin: [0.04, 0, 0.3, 1] },
  eel: { amp: 0.09, wave: WHOLE, k: 9.6, go: 0.5, bend: 1.5 }, // the whole body is one long wave
  ribbon: { amp: 0.045, wave: [0.5, 0.2, 0.3, 0], k: 15, go: 0.32, bend: 1.5 },
  whip: { amp: 0.1, wave: [0.06, -0.1, 1.04, 0], k: 10.5, go: 0.4, bend: 1.4 },
  tad: { amp: 0.1, wave: WHIP, k: 9, go: 0.42, fin: [0.35, 0, 0.6, 5], bend: 1.2 }, // a thick head and a tail that waves behind it
  oar: { amp: 0.012, wave: [0.6, 0, 0.4, 0], k: 30, hz: 0.7 }, // holds its body straight, only the long back fin ripples
  row: { amp: 0.035, wave: MOST, k: 6, go: 0.55, fin: [0.75, 0, 1, 7], burst: 0.3 }, // rows with its side fins, the tail only helps
  labri: { amp: 0.022, wave: MOST, k: 6, go: 0.62, fin: [1.05, 0, 1, 7], burst: 0.35 }, // wrasses and parrotfish fly with their side fins and keep the tail for a sprint
  balist: { amp: 0.014, wave: MOST, k: 6, hz: 1.1, fin: [0.4, 0, 1, 7] }, // a triggerfish ripples its top and bottom fins
  hover: { amp: 0.02, wave: MOST, k: 6, hz: 0.7, fin: [0.5, 0, 1, 7] }, // hangs still and fans its side fins
  coel: { amp: 0.03, wave: [0.05, -0.2, 1.15, 0], k: 5, hz: 0.22, fin: [0.55, 0, 1, 4] }, // slowly sculls its thick fins in turn
  wings: { amp: 0.05, wave: WHIP, k: 7, hz: 0.5, fin: [0.6, 1, 1, 6] }, // a chimaera flaps its big side fins like wings
  flat: { amp: 0.045, wave: [0.35, 0.2, 0.45, 0], k: 8.5, hz: 0.9 },
  mola: { mode: 8, amp: 0.62, k: 3, hz: 0.32, fin: [0.3, 0, 1, 5] }, // no tail: the tall fins on its back and belly sweep to the same side together
  whale: { amp: 0.085, wave: FLUKE, k: 4, go: 0.7, fin: [0.06, 1, 0.31, 1], bend: 0.7 }, // up and down, never side to side
  dolphin: { amp: 0.1, wave: FLUKE, k: 4.4, go: 0.75, fin: [0.05, 1, 0.31, 1], bend: 0.8 },
  dugong: { amp: 0.09, wave: FLUKE, k: 4, go: 0.6, fin: [0.12, 1, 0.31, 1] },
  furseal: { amp: 0.02, wave: FLUKE, k: 4, hz: 0.62, fin: [0.72, 1, 1, 3], burst: 0.4 }, // strokes with its long front flippers, then glides
  elephant: { mode: 1, amp: 0.085, wave: [0.06, -0.3, 1.24, 0], k: 6, go: 0.6, fin: [0.04, 1, 0.3, 1] }, // true seals sweep the back flippers from side to side
  penguin: { amp: 0.006, wave: FLUKE, k: 3, hz: 1.15, fin: [0.62, 1, 1, 3.2] }, // flies under water: power on both strokes
  murre: { amp: 0.006, wave: FLUKE, k: 3, hz: 2.2, fin: [0.7, 1, 1, 3.5], burst: 0.35 },
  turtle: { amp: 0.004, wave: FLUKE, k: 2, hz: 0.36, fin: [0.7, 1, 1, 2.6] }, // one slow wing beat every three seconds
  manta: { amp: 0.17, wave: [1.3, 0, 0, 0], k: 2.6, go: 1.15 }, // big slow flaps, the tips come last
  skate: { amp: 0.055, wave: [8, 0, 0, 0], k: 0.8, hz: 0.8 }, // a ripple runs along the edge of the disc
  angel: { amp: 0.3, wave: [1, 0, 0, 0], k: 1.6, hz: 1.3 },
  jelly: { amp: 0.15, k: 6, pulse: 1 }, // squeezes fast, opens slowly
  comb: { amp: 0.02, k: 4, hz: 0.12 }, // does not pump: rows of tiny hairs carry it
  web: { amp: 0.1, k: 3, hz: 0.28, fin: [0.3, 1, 1, 2] },
  dumbo: { amp: 0.05, k: 3, hz: 0.45, fin: [0.6, 1, 1, 3] }, // flaps the two fins on its head
  squid: { amp: 0.03, wave: [1, 0, 1, 0], k: 5, pulse: 1.5 }, // a ripple along the fins, and a squeeze that shoots water out
  ripple: { amp: 0.022, wave: [1.6, 0, 0.35, 0], k: 5, hz: 0.9 }, // a cuttlefish moves with the soft edge around its body
  vampire: { amp: 0.03, wave: [1.6, 0, 0.6, 0], k: 5, hz: 0.5, fin: [0.6, 1, 1, 3] },
  bigfin: { amp: 0.02, wave: [1.4, 0, 0, 0], k: 5, hz: 0.35 },
  graze: { amp: 0.1, wave: SHARK, k: 5.6, hz: 0, fin: [0.05, 0, 1, 1], bend: 0.8 }, // slow, with a soft body, see megamouth.js
  stand: { amp: 0.05, wave: HALF, k: 6.6, hz: 0 }, // stands on its fins, and lifts off now and then, see stand.js
  crust: { hz: 1 }, // legs and paddles with joints, see hadal.js
  shrimp: { amp: 0.012, wave: [0.05, 0, 0.95, 0], k: 6, hz: 1.4 },
  worm: { amp: 0.035, wave: [0.25, 0.75, 0, 0], k: 8, hz: 1.1 }, cape: { amp: 0.05, wave: [0.05, 0, 0.95, 0], k: 3, hz: 0.25 }, chain: { amp: 0.03, wave: [0.25, 0.75, 0, 0], k: 6, hz: 0.09 },
  crab: { amp: 0.03, wave: [1, 0, 0, 0], k: 5, step: 0.3 }, legs: { amp: 0.014, wave: [0, 0, 0, 0], k: 7, step: 0.12 }, crawl: { amp: 0.02, wave: [0, 7, 0, 0], k: 1.5, hz: 0.16 }, // walking: crabs go sideways, an octopus lets its arms creep
  nautilus: { hz: 0.5 }, sway: {}, still: {},
};
const NONE = {};
export const styleOf = (a) => STYLES[a.style] || NONE;

// Gives an animal its real length, and its model the right way of moving.
export function fit(a) {
  const [m, word, style, scale, guess] = REAL[a.id], old = a.show || a.L; a.L = m; a.guess = guess; a.word = word; a.style = style; a.show = scale; if (style === 'crab') a.side = 1; const make = a.b, S = styleOf(a);
  // small animals keep closer together, and there are more of them
  const k = clamp((scale / old) ** 0.6, 0.35, 1); if (a.rf) { if (lite) a.n = Math.max(1, Math.round(a.n * 0.6)); } else if (a.hd) { if (lite && a.n > 4) a.n = Math.round(a.n * 0.55); } else if (a.n > 1 && scale < 0.12) a.n = Math.max(a.n, Math.min(120, Math.round(a.n * 2.2))); if (a.spread) a.spread = Math.max(a.spread * k, scale * 0.8 * Math.sqrt(a.n || 1));
  a.b = () => { const o = make(); o.traverse((q) => { const u = q.material?.userData?.u || q.material?.uniforms; if (!u?.uM || !u.uM.value) return; if (S.mode) u.uM.value = S.mode; if (S.amp !== undefined) u.uA.value = S.amp; if (S.k) u.uK.value = S.k; if (S.wave) u.uEv.value.set(...S.wave); if (S.fin) u.uFn.value.set(...S.fin); u.uF.value = TAU * beatOf(a, S, scale, 0.6 * Math.sqrt(scale)); }); return o; };
  return a;
}
// beats a second at a given speed. A pulse or a hovering beat slows down with size, the way it does in nature.
export function beatOf(a, S, L, v) {
  if (S.go) return clamp(v / (S.go * L), 0.22 * Math.min(1.4, L ** -0.7), Math.min(5.5, 2.6 * L ** -0.55));
  if (S.pulse) return S.pulse * clamp(0.34 * (L / 0.4) ** -0.5, 0.1, 1.5);
  if (S.step) return v / (S.step * L);
  return S.hz ?? 0.2;
}

// What one animal's body does right now: [where in the beat, how strong, how far it curves into a turn, how far it curves up]
export class Stroke {
  constructor(a, ph) { this.S = styleOf(a); this.a = a; this.ph = ph; this.w = [ph, 1, 0, 0]; this.x = null; this.v = 0; this.on = 1; this.left = 1 + ph; this.f = 0; this.yaw = 0; this.up = 0; }
  // at: where it is, f: where it looks, L: its length, usual: the speed it likes
  go(at, f, L, usual, dt) {
    const S = this.S, w = this.w; if (!this.x) { this.x = at.clone(); this.d = f.clone(); this.v = usual; }
    const h = Math.max(dt, 1e-3), v = Math.min(this.x.distanceTo(at) / h, usual * 4), q = 1 - Math.exp(-dt * 3); this.v += (v - this.v) * q; const turn = (this.d.z * f.x - this.d.x * f.z) / h, lift = (f.y - this.d.y) / h; this.x.copy(at); this.d.copy(f);
    // a few beats, then a glide with a straight body
    if (S.burst && (this.left -= dt) < 0) { this.on = this.on > 0.5 ? 0 : 1; const n = 0.6 + 0.8 * Math.abs(Math.sin(this.ph * 7 + at.x + at.z)); this.left = this.on ? n * 2.2 : n * 1.7 * S.burst; }
    const speed = this.v, F = beatOf(this.a, S, L, speed) * (S.burst ? lerp(0.3, 1.15, this.on) : 1), hard = S.step ? smooth(0.02, 0.2, speed / L) : S.go ? lerp(0.55, 1, clamp(speed / Math.max(usual, 0.01))) * (S.burst ? lerp(0.25, 1.05, this.on) : 1) : S.burst ? lerp(0.35, 1, this.on) : 1;
    this.f += (F - this.f) * (1 - Math.exp(-dt * 5)); w[0] = (w[0] + TAU * this.f * dt) % (TAU * 400); w[1] += (hard - w[1]) * (1 - Math.exp(-dt * 4));
    const c = S.bend ?? 1, slow = Math.max(speed, L * 0.25); this.yaw += (clamp((turn * L * c) / slow, -0.95, 0.95) - this.yaw) * q; this.up += (clamp((lift * L * c) / slow, -0.7, 0.7) - this.up) * q; w[2] = this.yaw; w[3] = this.up; return w;
  }
}

// words for the page about an animal
const cm = (m) => (m < 1 ? `${+(m * 100).toFixed(1)} cm` : `${+m.toFixed(1)} m`), YOU = 1.8;
export const sizeOf = (a) => a.guess || (a.word === 'shell' ? `Shell about ${cm(a.L)} long` : `About ${cm(a.L)} ${a.word}`);
export const compare = (a) => { const m = a.L, [w, n] = m < 0.035 ? ['your thumbnail', 0.015] : m < 0.12 ? ['your finger', 0.08] : m < 0.35 ? ['your hand', 0.19] : m < 0.9 ? ['your arm', 0.7] : ['you', YOU], r = m / n; return r > 1.6 ? `${r > 4 ? Math.round(r) : +r.toFixed(1)} times as ${a.word === 'tall' ? 'tall' : 'long'} as ${w}` : r < 0.7 ? `about half as long as ${w}` : `about as ${a.word === 'tall' ? 'tall' : 'long'} as ${w}`; };
