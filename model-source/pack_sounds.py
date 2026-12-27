"""Turns the sounds from ElevenLabs into the four files of the game and writes js/sounds.js.

    python3 pack_sounds.py FOLDER_WITH_THE_MP3_FILES FOLDER_OF_THE_GAME [cat]

With the name of a file at the end (effects, animals, background, cat) it makes only that one, and leaves the others as they are.

It takes away the silence, cuts files with several steps or calls apart, brings everything to a similar loudness, makes the background sounds
repeat without a gap, and puts them one after the other. Needs numpy, scipy and ffmpeg. The single files are not part of the game's source:
their licence only allows them as a part of something bigger (see CREDITS.md).
"""
import json, os, re, subprocess, sys
import numpy as np
from scipy.signal import butter, sosfiltfilt, fftconvolve

SR = 44100
RAW, GAME = sys.argv[1:3]
ONLY = sys.argv[3:]

# name: (file of the game, what to do). many: at most this many pieces, gap: silence between two pieces, low / high: filter in Hz,
# loud: how loud the loudest moment is, long: at most this many seconds, soft: how far under the loudest moment a sound still counts, less: the same for a whole piece, even: 0.5 halves the difference between loud and soft moments
E, A, B, C = 'effects', 'animals', 'background', 'cat'
S = {
    'ui-click': (E, dict(high=4500, loud=-17, long=0.3)), 'ui-switch': (E, dict(high=4500, loud=-18, long=0.3)), 'ui-start': (E, dict(loud=-16)),
    'found-small': (E, dict(loud=-15)), 'found-big': (E, dict(loud=-15)), 'gear-check': (E, dict(loud=-15, high=11000, soft=22)),
    'splash-big': (E, dict(loud=-12)), 'splash-small': (E, dict(loud=-15)),
    'breath-in': (E, dict(src=['breath-in-3', 'breath-in-4'], loud=-19, pre=0.06, soft=26)), 'breath-out': (E, dict(src=['breath-out', 'breath-out-2'], loud=-17, pre=0.05, soft=32, even=0.5)), 'helmet-in': (E, dict(loud=-20, pre=0.08, soft=16)), 'helmet-out': (E, dict(loud=-20, pre=0.08, soft=14)),
    'steps-wood': (E, dict(many=8, gap=0.16, loud=-15, long=0.45, soft=20)), 'steps-metal': (E, dict(many=8, gap=0.16, loud=-16, long=0.6, soft=20)), 'steps-sand': (E, dict(many=8, gap=0.16, loud=-15, long=0.6, soft=30, less=22)),
    'thump-soft': (E, dict(loud=-15, soft=16)), 'thump-wood': (E, dict(loud=-15)), 'thump-metal': (E, dict(loud=-15)),
    'sonar-ping': (E, dict(loud=-13)), 'hull-creak': (E, dict(many=4, gap=0.35, loud=-15, soft=26)), 'hatch': (E, dict(loud=-14)),
    'laptop-open': (E, dict(loud=-17)), 'laptop-close': (E, dict(loud=-17, soft=14)),
    'tern': (A, dict(src=['tern', 'tern-2'], many=5, gap=0.22, low=300, loud=-14, soft=22)), 'booby': (A, dict(src=['booby-2'], many=5, gap=0.22, low=120, loud=-14, soft=22)),
    'dolphin-whistle': (A, dict(src=['dolphin-whistle', 'dolphin-whistle-2'], many=5, gap=0.2, low=900, loud=-15, soft=22)), 'dolphin-click': (A, dict(low=1400, loud=-15)), 'dolphin-squeak': (A, dict(many=5, gap=0.25, low=500, loud=-15, soft=22)), 'dolphin-chatter': (A, dict(low=500, loud=-15)),
    'orca-call': (A, dict(many=5, gap=0.25, low=200, loud=-14, soft=22)), 'orca-click': (A, dict(low=300, loud=-15)), 'pilotwhale': (A, dict(many=4, gap=0.3, low=300, loud=-15, soft=22)), 'narwhal': (A, dict(low=150, loud=-15)),
    'spermwhale': (A, dict(many=3, gap=0.3, low=80, loud=-14, long=0.8, soft=24)), 'cuviers': (A, dict(many=2, gap=0.3, low=600, loud=-16, long=0.8, soft=16)), 'humpback': (A, dict(src=['humpback', 'humpback-2'], low=50, loud=-15)), 'bowhead': (A, dict(low=70, loud=-15)), 'bluewhale': (A, dict(low=18, loud=-13)),
    # the submarine's hatch and Unsinkable Sam
    'hatch-wheel': (C, dict(src=['wheel'], loud=-20, long=1.6)), 'hatch-shut': (C, dict(src=['shut'], loud=-13)),
    'cat-fear': (C, dict(src=['fear'], many=4, gap=0.3, low=180, loud=-14, soft=26, less=20)), 'cat-mew': (C, dict(src=['mew'], many=5, gap=0.25, low=180, loud=-15, soft=26, less=18)), 'cat-meow': (C, dict(src=['meow'], many=5, gap=0.25, low=150, loud=-15, soft=26, less=18)),
    'cat-trill': (C, dict(src=['trill'], many=5, gap=0.2, low=150, loud=-16, soft=26, less=18)), 'cat-yawn': (C, dict(src=['yawn'], low=120, loud=-18, long=2.5)), 'cat-shiver': (C, dict(src=['shiver'], many=4, gap=0.18, low=250, high=7000, loud=-19, soft=9, long=1.2, less=9)),
    'cat-shake': (C, dict(src=['shake'], many=2, gap=0.3, loud=-16, long=1.6)), 'cat-eat': (C, dict(src=['eat'], split=3, low=120, loud=-19)), 'cat-step': (C, dict(src=['step'], many=8, gap=0.12, loud=-20, long=0.3, soft=18)), 'cat-ball': (C, dict(src=['ball'], many=4, gap=0.3, loud=-17, long=1.2)), 'cat-fur': (C, dict(src=['fur'], many=4, gap=0.25, loud=-20, long=0.8)),
    'cat-purr': (C, dict(src=['purr'], loud=-18, loop=True, steady=True, low=48, clear=2.2)), 'loop-raft': (C, dict(src=['raft'], loud=-20, loop=True)), 'loop-wreck': (C, dict(src=['wreck'], loud=-20, loop=True)),
    'loop-sea': (B, dict(loud=-20)), 'loop-underwater': (B, dict(loud=-20)), 'loop-deep': (B, dict(loud=-19)), 'loop-submarine': (B, dict(loud=-19)), 'loop-suit': (B, dict(loud=-20)),
}
BITS = {E: '96k', A: '96k', B: '128k', C: '96k'}


def read(name, ch):
    p = os.path.join(RAW, name + '.mp3')
    if not os.path.exists(p):
        return None
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-f', 'f32le', '-ac', str(ch), '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, ch).T.astype(np.float64)


def band(a, low=None, high=None):
    if low:
        a = sosfiltfilt(butter(2, low, 'high', fs=SR, output='sos'), a)
    if high:
        a = sosfiltfilt(butter(1, high, 'low', fs=SR, output='sos'), a)
    return a


def ear(a):  # roughly what the ear hears: little of the very low and of the very high
    return sosfiltfilt(butter(1, [180, 9000], 'band', fs=SR, output='sos'), a)


def level(a, win):  # how loud it is over time, in dB
    n = max(1, int(win * SR)); c = np.cumsum(np.concatenate([[0], a ** 2]))
    return 10 * np.log10(np.maximum((c[n:] - c[:-n]) / n, 1e-12))


def fit(a, loud, win=0.05, top=0.86):  # to the same loudness, with soft shoulders where a short peak would be too high
    k = 10 ** ((loud - np.max(level(ear(a), min(win, a.shape[-1] / SR * 0.5)))) / 20); k = min(k, 2.2 * top / np.max(np.abs(a)))
    x = a * k; over = np.abs(x) > 0.6; x[over] = np.sign(x[over]) * (0.6 + (top - 0.6) * np.tanh((np.abs(x[over]) - 0.6) / (top - 0.6)))
    return x


def smooth(a, k):  # brings up the soft moments
    n = int(0.06 * SR); w = np.hanning(n); e = np.sqrt(np.convolve(ear(a) ** 2, w / w.sum(), 'same') + 1e-9); return a * (np.maximum(e, e.max() * 0.004) / e.max()) ** (k - 1)


def steady(a, win=2.4):  # evens out a loop that slowly gets louder and softer, and leaves the quick changes (a breath, a beat) as they are
    n = int(win * SR); w = np.hanning(n); p = np.pad(ear(a) ** 2, n, 'reflect'); e = 10 * np.log10(np.maximum(fftconvolve(p, w / w.sum(), 'same')[n:-n], 1e-10)); return a * 10 ** (np.clip(np.median(e) - e, -14, 14) * 0.85 / 20)


def body(a, o):  # clear: brings out the part above 220 Hz, because small speakers cannot play the very low part
    a = band(a, o.get('low', 30)); a = steady(a) if o.get('steady') else a; return a + o['clear'] * band(a, 220) if o.get('clear') else a


def pieces(a, many=1, gap=0.2, soft=34, pre=0.006, long=99, less=13):
    n = 441; m = len(a) // n; d = 10 * np.log10(np.maximum((ear(a)[:m * n].reshape(m, n) ** 2).mean(1), 1e-12)); on = d > d.max() - soft
    runs, i = [], 0
    while i < m:
        if on[i]:
            j = i
            while j < m and on[j:j + max(1, int(gap * 100))].any():
                j += 1
            runs.append((i, j)); i = j
        i += 1
    if many == 1:
        runs = [(runs[0][0], runs[-1][1])]
    else:  # leaves out crumbs, and pieces that are much softer than the best one
        runs = [r for r in runs if (r[1] - r[0]) >= 4 and d[r[0]:r[1]].max() > d.max() - less][:many]
    out = []
    for i, j in runs:
        s = max(0, i * n - int(pre * SR)); e = min(len(a), j * n + int(0.12 * SR), s + int(long * SR)); c = a[s:e].copy()
        f, g = min(len(c), int(max(0.002, pre * 0.8) * SR)), min(len(c) // 2, int(min(0.25, max(0.03, len(c) / SR * 0.22)) * SR))
        c[:f] *= np.linspace(0, 1, f) ** 0.5; c[-g:] *= np.cos(np.linspace(0, np.pi / 2, g)) ** 2; out.append(c)
    return out


def split(a, n):  # cuts a long sound into n parts, at a quiet moment near each border
    d = level(ear(a), 0.03); at = [0]
    for i in range(1, n):
        c = len(a) * i // n; w = int(0.35 * SR); at.append(c - w + int(np.argmin(d[c - w:c + w])))
    return [a[i:j] for i, j in zip(at, at[1:] + [len(a)])]


def around(a, x=1.2):  # makes a sound that goes on without end: its last part fades into its first part, where the two fit best
    a = a[:, int(0.08 * SR):-int(0.1 * SR)]; L = a.shape[1]; n = int(x * SR); m = a.mean(0); head = m[:n]; best = (-9, L - n)
    for p in range(L - n - int(0.4 * SR), L - n, 3):
        q = m[p:p + n:7]; h = head[::7]; r = float(np.dot(h, q) / (np.linalg.norm(h) * np.linalg.norm(q) + 1e-9))
        if r > best[0]:
            best = (r, p)
    r, p = best; r = max(0, r); u = np.linspace(0, 1, n); up, dn = u, 1 - u; k = 1 / np.sqrt(up ** 2 + dn ** 2 + 2 * r * up * dn); o = a[:, :p].copy(); o[:, :n] = (a[:, :n] * up + a[:, p:p + n] * dn) * k
    return o, best[0]


mark = np.sin(np.arange(int(0.004 * SR)) / SR * 2 * np.pi * 1500) * 0.8
MARK = 0.2 + int(np.argmax(np.abs(mark) >= 0.25)) / SR
packs, missing = {}, []
for pack in (E, A, B, C):
    if ONLY and pack not in ONLY:
        continue
    ch = 2 if pack == B else 1; track = [np.zeros((ch, int(0.2 * SR))), np.tile(mark, (ch, 1)), np.zeros((ch, int(0.3 * SR)))]; at = sum(t.shape[1] for t in track); clips = []

    def put(c):
        global at
        track.append(c); s = at; at += c.shape[1]; quiet = np.zeros((c.shape[0], int(0.18 * SR))); track.append(quiet); at += quiet.shape[1]
        return round(s / SR, 4)

    for name, (where, o) in S.items():
        if where != pack:
            continue
        L = []
        for src in o.get('src', [name]):
            a = read(src, ch)
            if a is None:
                missing.append(src); continue
            if pack == B or o.get('loop'):
                r, same = around(np.stack([body(q, o) for q in a])); k = 10 ** ((o['loud'] - np.median(level(ear(r.mean(0)), 0.4))) / 20); r = r * min(k, 0.8 / np.max(np.abs(r))); pad = int(0.2 * SR); n = r.shape[1]
                L.append([put(np.concatenate([r[:, -pad:], r, r[:, :pad]], 1)), round(n / SR, 5)]); print(f'{name:17s} loop {n / SR:5.2f} s, ends fit {same:.2f}'); continue
            a = band(a[0], o.get('low', 25), o.get('high')); a = smooth(a, o['even']) if 'even' in o else a; P = [p for q in split(a, o.get('split', 1)) for p in pieces(q, **{k: v for k, v in o.items() if k not in ('low', 'high', 'loud', 'src', 'even', 'split')})]
            for c in P:
                L.append([put(fit(c, o['loud'])[None]), round(len(c) / SR, 4)])
            print(f'{src:17s} {len(P)} x', ' '.join(f'{len(c) / SR:.2f}' for c in P))
        if L:
            clips.append([name, L, *([1] if pack == B or o.get('loop') else [])])
    whole = np.concatenate(track, 1); path = os.path.join(GAME, 'sounds', pack + '.mp3'); os.makedirs(os.path.dirname(path), exist_ok=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ac', str(ch), '-ar', str(SR), '-i', '-', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', BITS[pack], path], input=whole.T.astype(np.float32).tobytes(), check=True)
    mb = os.path.getsize(path) / 1048576; packs[f'sounds/{pack}.mp3'] = dict(mb=round(mb, 2), clips=clips); print(f'== {pack}: {whole.shape[1] / SR:.1f} s, {mb:.2f} MB')
if ONLY:  # the other files stay as they are
    was = open(os.path.join(GAME, 'js', 'sounds.js')).read(); old = {}
    for u, mb, body in re.findall(r"  '([^']+)': \{ mb: ([\d.]+), clips: \[\n(.*?)\n  \] \}", was, re.S):
        old[u] = dict(mb=float(mb), clips=json.loads('[' + body + ']'))
    old.update(packs); packs = old
rows = ',\n'.join(f"  '{u}': {{ mb: {p['mb']}, clips: [\n" + ',\n'.join('    ' + json.dumps(c) for c in p['clips']) + '\n  ] }' for u, p in packs.items())
open(os.path.join(GAME, 'js', 'sounds.js'), 'w').write(f"""// Where every sound begins in the sound files, and how long it is, in seconds. Written by model-source/pack_sounds.py, so change it there.
// A name with more than one entry has several versions, and the game never plays the same one twice in a row. The 1 at the end: this sound goes on without a gap.
export const MARK = {MARK:.5f}; // each file starts with a short tick at this moment
export const PACKS = {{
{rows},
}};
""")
print('missing:', ' '.join(missing) or 'nothing')
