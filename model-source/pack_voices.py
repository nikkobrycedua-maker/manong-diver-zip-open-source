"""Puts the voices of the explorers on the radio, packs them into one file for each submarine and writes js/talktimes.js.

    python3 pack_voices.py FOLDER_WITH_THE_VOICES FOLDER_OF_THE_GAME

Every line is its own clip from ElevenLabs. This script makes it sound like an old or a newer underwater radio: a narrow band, everything about
equally loud, a little distortion, static before and after each transmission, and now and then a crackle between two words. The words themselves stay
clean. Needs numpy, scipy and ffmpeg. The single clips are not part of the game's source: their licence only allows them as a part of
something bigger (see CREDITS.md).
"""
import json, os, subprocess, sys, zlib
import numpy as np
from scipy.signal import butter, sosfiltfilt, sosfilt

SR = 22050
RAW, GAME = sys.argv[1:3]
MARK = 0.2
# band: in Hz. drive: distortion. hiss: static under the voice, against the voice in dB. wow: how much the tape-like pitch moves, in ms. room: echo of the small steel ball. crackle: chance for one between two words
SETS = {
    'trieste': dict(letter='t', url='sounds/radio-trieste.mp3', open='open-old', band=(330, 3000), drive=1.4, hiss=-34, wow=0.3, room=0.07, crackle=0.3, head=0.34, tail=0.36, seed=1960),
    'challenger': dict(letter='c', url='sounds/radio-challenger.mp3', open='open-new', band=(280, 3700), drive=0.8, hiss=-40, wow=0.0, room=0.04, crackle=0.12, head=0.22, tail=0.26, seed=2012),
}


def read(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).astype(np.float64)


db = lambda v: 10 ** (v / 20)
rms = lambda a: np.sqrt(np.mean(a ** 2) + 1e-12)
band = lambda a, lo, hi, n=3: sosfiltfilt(butter(n, [lo, hi], 'band', fs=SR, output='sos'), a)


def envelope(a, up, down):  # how loud it is, quick up and slow down
    k, m = np.exp(-1 / (up * SR)), np.exp(-1 / (down * SR)); e = np.empty_like(a); y = 0.0
    for i, v in enumerate(np.abs(a)):
        y = v + (y - v) * (k if v > y else m); e[i] = y
    return e


def squeeze(a, ratio=2.4, over=-28):  # radio compression: soft words come up, loud ones go down
    a = a / rms(a[np.abs(a) > np.max(np.abs(a)) * 0.03]) * db(-18); e = 20 * np.log10(envelope(a, 0.004, 0.12) + 1e-6)
    return a * db(np.where(e > over, (over - e) * (1 - 1 / ratio), 0))


def static(n, rnd, lo, hi):  # a piece of the static, never the same piece
    s = STATIC; at = rnd.integers(0, len(s) - 1); out = np.resize(np.roll(s, -at), n); return band(out, lo, hi, 2) / rms(band(s, lo, hi, 2))


def crackle(n, rnd):  # a handful of short pops
    a = np.zeros(n); t = np.arange(n)
    for _ in range(rnd.integers(4, 12)):
        i = rnd.integers(0, max(1, n - 60)); a[i:] += rnd.uniform(-1, 1) * np.exp(-(t[i:] - i) / rnd.uniform(4, 26)) * np.sin((t[i:] - i) * rnd.uniform(0.3, 0.9))
    return a / (np.max(np.abs(a)) + 1e-9)


def ramp(n, up, down):  # fades in and out
    e = np.ones(n); u, d = int(up * SR), int(down * SR); e[:u] = np.linspace(0, 1, u); e[n - d:] = np.minimum(e[n - d:], np.linspace(1, 0, d)); return e


def line(name, m, o):
    rnd = np.random.default_rng(zlib.crc32(name.encode()) + o['seed']); a = read(os.path.join(RAW, m['who'], name + '.mp3')); lo, hi = o['band']
    words = [[t, x, y] for t, x, y in m['words'] if not t.startswith('[')]; loud = np.where(np.convolve(np.abs(a), np.ones(220) / 220, 'same') > np.max(np.abs(a)) * 0.012)[0]
    begin, end = max(0, loud[0] - int(0.04 * SR)), min(len(a), loud[-1] + int(0.08 * SR)); a = a[begin:end]
    if o['room']:  # the voice bounces around in a small steel ball
        n = int(0.09 * SR); ir = rnd.standard_normal(n) * np.exp(-np.arange(n) / (0.018 * SR)); ir /= np.sqrt(np.sum(ir ** 2)); a = a + o['room'] * np.convolve(a, ir)[:len(a)]
    if o['wow']:
        t = np.arange(len(a)) / SR; a = np.interp(np.arange(len(a)) + o['wow'] / 1000 * SR * (np.sin(t * 4.1 + rnd.uniform(0, 6)) + 0.12 * np.sin(t * 38)), np.arange(len(a)), a)
    a = squeeze(band(a, lo, hi)); a /= np.percentile(np.abs(a), 99.7); d = o['drive']; a = np.tanh(d * (a + 0.12 * a * a)) / np.tanh(d); a = band(a, lo, hi); a *= db(-15) / rms(a[np.abs(a) > 0.02])
    head, tail = int(o['head'] * SR), int(o['tail'] * SR); n = head + len(a) + tail; x = np.zeros(n); x[head:head + len(a)] = a; far = name.endswith('Lost')
    hiss = np.full(n, db(-15 + o['hiss'] + (9 if far else 0))); loudest = db(-15 - (11 if o['letter'] == 't' else 15))  # static is loud until the voice begins, soft under it, and comes up again at the end
    fall = int(0.09 * SR); hiss[:head - fall] = loudest; hiss[head - fall:head] = np.linspace(loudest, hiss[head], fall); hiss[head + len(a):] = np.minimum(loudest * 1.25, np.linspace(hiss[head], loudest * 6, tail))
    x += static(n, rnd, 260, hi + 500) * hiss * ramp(n, 0.006, 0.004); pop = int(0.05 * SR); x[:pop] += crackle(pop, rnd) * 0.22; x[n - pop:] += crackle(pop, rnd) * 0.26
    for i in range(1, len(words)):  # interference, only where nobody is speaking
        f, u = words[i - 1][2] - begin / SR, words[i][1] - begin / SR
        if u - f > 0.17 and rnd.random() < o['crackle'] * (3 if far else 1):
            i0 = head + int((f + 0.03) * SR); k = int(min(u - f - 0.05, rnd.uniform(0.08, 0.2)) * SR); x[i0:i0 + k] += (static(k, rnd, 300, hi) * db(-27) + crackle(k, rnd) * 0.16) * ramp(k, 0.004, 0.012)
    top = np.max(np.abs(x)); x = np.where(np.abs(x) > 0.62, np.sign(x) * (0.62 + 0.24 * np.tanh((np.abs(x) - 0.62) / 0.24)), x)
    return x, [round(max(0, w[1] - begin / SR) + o['head'], 2) for w in words], round(o['head'], 2), round((head + len(a)) / SR, 2), [w[0] for w in words], top


def signs(o):  # the sounds around a talk: opening the line, closing it, and the button of your own microphone
    rnd = np.random.default_rng(o['seed']); lo, hi = o['band']; raw = read(os.path.join(RAW, 'radio', o['open'] + '.mp3')); cut = lambda a, b: raw[int(a * SR):int(b * SR)].copy(); S = lambda sec: static(int(sec * SR), rnd, 260, hi + 500)
    if o['letter'] == 't':  # two soft beeps of an old set, and a long crackling line
        beep = cut(0.07, 0.215); beep *= ramp(len(beep), 0.004, 0.02) * 0.34 / np.max(np.abs(beep)); gap = np.zeros(int(0.11 * SR)); crack = cut(0.93, 1.62); crack = band(crack, 260, 3300, 2); crack *= ramp(len(crack), 0.02, 0.06) * 0.42 / np.max(np.abs(crack)); s = S(0.95); s *= np.linspace(0.05, 0.028, len(s)) * ramp(len(s), 0.05, 0.12); s[:len(crack)] += crack; go = np.concatenate([beep, gap, beep, gap * 0, s])
    else:  # a clean electronic double beep, and a short piece of static
        go = cut(0.615, 1.68); go *= ramp(len(go), 0.004, 0.03) * 0.3 / np.max(np.abs(go)); s = S(0.5); go = np.concatenate([go, s * 0.032 * ramp(len(s), 0.02, 0.15)])
    end = S(0.55); n = len(end); end *= 0.085 * np.exp(-np.arange(n) / (0.2 * SR)) * ramp(n, 0.004, 0.05); k = int(0.05 * SR); end[:k] += crackle(k, rnd) * 0.3; q = int(0.09 * SR); t = np.arange(q) / SR; end[int(0.06 * SR):int(0.06 * SR) + q] += np.sin(t * 2 * np.pi * (620 if o['letter'] == 't' else 880)) * 0.12 * ramp(q, 0.006, 0.03)
    send = S(0.16); send *= 0.05 * ramp(len(send), 0.003, 0.08); k = int(0.03 * SR); send[:k] += crackle(k, rnd) * 0.3
    return {'open': go, 'close': end, 'send': send}


STATIC = read(os.path.join(RAW, 'radio', 'static.mp3')); STATIC = STATIC[int(0.6 * SR):int(5.4 * SR)]; STATIC = sosfilt(butter(4, 200, 'high', fs=SR, output='sos'), STATIC)
made = json.load(open(os.path.join(RAW, 'made.json'))); shown = json.loads(subprocess.run(['node', '--input-type=module', '-e', f"import {{ LINES, words }} from '{os.path.abspath(GAME)}/js/talks.js'; console.log(JSON.stringify(Object.fromEntries(Object.keys(LINES).map((k) => [k, words(k)]))))"], capture_output=True, check=True, text=True).stdout)
rows = []
for key, o in SETS.items():
    out, at, table = [np.zeros(int(0.5 * SR))], 0.5, []; i = int(MARK * SR); out[0][i:i + 12] = 0.7 * np.array([1, 1, 1, 1, 1, 1, -1, -1, -1, -1, -1, -1])
    def add(x, *more):
        global at
        table.append([round(at, 4), round(len(x) / SR, 3), *more]); out.append(x); pad = np.zeros(int(0.12 * SR)); out.append(pad); at += (len(x) + len(pad)) / SR
    names = []
    for name, x in signs(o).items():
        add(x); names.append(name)
    for name in shown:
        if name[0] != o['letter']: continue
        x, words, first, last, said, top = line(name, made[name], o); add(x, last, words); names.append(name)
        if said != shown[name].split(' '): print('!', name, 'the words on the screen are not the words of the voice', said, shown[name].split(' '))
        if top > 1.15: print(name, 'was loud', round(top, 2))
    a = np.concatenate(out); path = os.path.join(GAME, o['url'])
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-i', '-', '-c:a', 'libmp3lame', '-b:a', '40k', '-map_metadata', '-1', path], input=a.astype(np.float32).tobytes(), check=True)
    mb = os.path.getsize(path) / 1048576; rows.append((key, o['url'], mb, list(zip(names, table)))); print(key, len(names), 'clips', round(len(a) / SR), 's', round(mb, 2), 'MB', 'peak', round(np.max(np.abs(a)), 2))
with open(os.path.join(GAME, 'js/talktimes.js'), 'w') as f:
    f.write("// Where every radio line begins in the two voice files, how long it is with its static, when the voice itself is done, and when each word begins, in seconds. Written by model-source/pack_voices.py, so change it there.\n// open, close and send are the sounds around a talk: the line opens, the line closes, and you press the button of your microphone.\nexport const VOICES = {\n")
    for key, url, mb, L in rows:
        f.write(f"  {key}: {{ url: '{url}', mb: {mb:.2f}, clips: {{\n")
        for name, r in L: f.write(f"    {name}: {json.dumps(r)},\n")
        f.write('  } },\n')
    f.write('};\n')
