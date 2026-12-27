"""Everything that is printed inside the submarine, on one picture: dials, signs, labels, papers and the fronts of the equipment. labels.json says where each one is."""
import sys; sys.path[:0] = ["./blend"]
import numpy as np, json, math
from PIL import Image, ImageDraw, ImageFont, ImageFilter
W = 2048; D = '/usr/share/fonts/truetype/liberation/'; F = lambda s, k='SansNarrow-Bold': ImageFont.truetype({'SansNarrow-Bold': '/usr/share/fonts/truetype/crosextra/Carlito-Bold.ttf', 'SansNarrow-Regular': '/usr/share/fonts/truetype/crosextra/Carlito-Regular.ttf'}.get(k, D + f'Liberation{k}.ttf'), int(s)); R = np.random.default_rng(4); items = []; SPOT = {}; NOW = ['', 1, 1] # SPOT: where knobs, switches and breakers sit on the fronts
def spot(k, x, y): q = SPOT.setdefault(NOW[0], []); e = [k, round(x / NOW[1], 4), round(1 - y / NOW[2], 4)]; e in q or q.append(e)
def item(n, w, h):
    def d(f): items.append((n, w, h, f)); return f
    return d
def mid(d, x, y, s, f, c, a='mm'): d.text((x, y), s, font=f, fill=c, anchor=a)
def dial(n, top, unit, lo, hi, step, red=None, green=None, face='#efece1', ink='#161616', at=.55):
    @item(n, 232, 232)
    def f(d, w, h):
        c = w / 2; r = w * .5; d.rectangle((0, 0, w, h), fill=face); A = lambda v: math.radians(135 + 270 * (v - lo) / (hi - lo)); P = lambda v, q: (c + math.cos(A(v)) * r * q, c + math.sin(A(v)) * r * q)
        for z, col in ((red, '#c9281c'), (green, '#3a8a4a')):
            if z: d.arc((c - r * .86, c - r * .86, c + r * .86, c + r * .86), math.degrees(A(z[0])), math.degrees(A(z[1])), fill=col, width=9)
        n_ = int(round((hi - lo) / step))
        for i in range(n_ * 5 + 1): v = lo + step * i / 5; d.line([P(v, .88), P(v, .74 if i % 5 == 0 else .81)], fill=ink, width=4 if i % 5 == 0 else 2)
        for i in range(n_ + 1): v = lo + step * i; x, y = P(v, .58); mid(d, x, y, f'{v:g}', F(24), ink)
        mid(d, c, c + r * .36, top, F(15), ink); mid(d, c, c + r * .62, unit, F(20), ink); v = lo + (hi - lo) * at; q = A(v); u, t = (math.cos(q), math.sin(q)), (-math.sin(q), math.cos(q)); d.polygon([(c + u[0] * r * .74, c + u[1] * r * .74), (c + t[0] * 6 - u[0] * 24, c + t[1] * 6 - u[1] * 24), (c - t[0] * 6 - u[0] * 24, c - t[1] * 6 - u[1] * 24)], fill='#b3201a' if face != '#111417' else '#e8a13a'); d.ellipse((c - 11, c - 11, c + 11, c + 11), fill='#222')
dial('d_bar', 'PRESSURE', 'bar', 0, 250, 50, red=(200, 250), at=.62); dial('d_o2', 'O2', '%', 15, 27, 3, red=(24, 27), green=(20, 22), at=.5); dial('d_co2', 'CO2', '%', 0, 2, .5, red=(1.5, 2), at=.2); dial('d_temp', 'WATER', '°C', -5, 35, 10, at=.35); dial('d_volt', 'BATTERY', 'V', 0, 60, 10, green=(44, 54), at=.80, face='#111417', ink='#e8e4d8'); dial('d_amp', 'MAIN BUS', 'A', 0, 200, 50, red=(170, 200), at=.3, face='#111417', ink='#e8e4d8'); dial('d_trim', 'TRIM', 'deg', -30, 30, 10, at=.5, face='#111417', ink='#e8e4d8'); dial('d_hyd', 'HYDRAULIC', 'bar', 0, 200, 50, green=(120, 160), at=.70)
@item('clock', 232, 232)
def _(d, w, h):
    c = w / 2; d.rectangle((0, 0, w, h), fill='#f3f0e6'); [d.line([(c + math.cos(a) * c * .86, c + math.sin(a) * c * .86), (c + math.cos(a) * c * (.72 if i % 5 == 0 else .80), c + math.sin(a) * c * (.72 if i % 5 == 0 else .80))], fill='#161616', width=6 if i % 5 == 0 else 2) for i in range(60) for a in [math.radians(i * 6)]]
    for i in range(1, 13): a = math.radians(i * 30 - 90); mid(d, c + math.cos(a) * c * .56, c + math.sin(a) * c * .56, str(i), F(30), '#161616')
    for a, l, q in ((305, .42, 10), (56, .66, 7), (180, .70, 3)): a = math.radians(a - 90); d.line([(c, c), (c + math.cos(a) * c * l, c + math.sin(a) * c * l)], fill='#161616' if q > 3 else '#b3201a', width=q)
def sign(n, w, h, bg, ink, big, small=(), band=None, bs=None, ss=None):
    @item(n, w, h)
    def f(d, w, h):
        d.rectangle((0, 0, w, h), fill=bg); y0 = 0
        if band: y0 = h * .34; d.rectangle((0, 0, w, y0), fill=band[1]); mid(d, w / 2, y0 / 2, band[0], F(y0 * .72), band[2])
        else: d.rectangle((5, 5, w - 6, h - 6), outline=ink, width=3)
        L = [(big, bs or h * .30)] if big else []; L += [(s, ss or h * .14) for s in small]; T = sum(s * 1.18 for _, s in L); y = y0 + (h - y0 - T) / 2
        for s, z in L:
            q = z
            while d.textlength(s, font=F(q)) > w - 30: q -= 1
            mid(d, w / 2, y + z * .59, s, F(q), ink); y += z * 1.18
sign('s_hatch', 420, 250, '#f1eee4', '#1b1b1b', 'HATCH', ('OPEN ONLY ABOVE 200 M', 'CHECK PRESSURE FIRST'), ('CAUTION', '#e9b51c', '#1b1b1b'), 54, 30); sign('s_volt', 300, 210, '#f1eee4', '#1b1b1b', 'HIGH VOLTAGE', ('48 V DC',), ('DANGER', '#c3271d', '#ffffff'), 42, 28); sign('s_hot', 220, 120, '#e9b51c', '#1b1b1b', 'HOT', ('SURFACE',), bs=46, ss=26); sign('s_fire', 220, 260, '#c3271d', '#ffffff', 'FIRE', ('EXTINGUISHER', 'PULL PIN', 'AIM LOW', 'SQUEEZE'), bs=64, ss=26); sign('s_aid', 300, 110, '#1f7a46', '#ffffff', 'FIRST AID', bs=58); sign('s_mask', 340, 150, '#1f7a46', '#ffffff', 'EMERGENCY AIR', ('6 MASKS',), bs=50, ss=34); sign('s_mach', 460, 110, '#22303a', '#f1eee4', 'MACHINE ROOM', bs=60); sign('s_shut', 300, 96, '#f1eee4', '#1b1b1b', 'KEEP DOOR SHUT', bs=40); sign('s_head', 300, 70, '#e9b51c', '#1b1b1b', 'MIND YOUR HEAD', bs=38); sign('s_name', 520, 150, '#20282d', '#d9cfae', 'MANONG DIVER', ('CREW 3   ·   MAX DEPTH 11 000 M',), bs=66, ss=32)
for n, t, bg, ink in (('p_o2', 'O2', '#2d6ea8', '#fff'), ('p_air', 'AIR', '#e8e6de', '#1b1b1b'), ('p_water', 'FRESH WATER', '#2f7d50', '#fff'), ('p_hyd', 'HYDRAULIC', '#b5631f', '#fff'), ('p_bal', 'BALLAST', '#23566b', '#fff'), ('p_vent', 'VENT', '#e8e6de', '#1b1b1b')):
    @item(n, 260, 58)
    def f(d, w, h, t=t, bg=bg, ink=ink): d.rectangle((0, 0, w, h), fill=bg); mid(d, w * .42, h / 2, t, F(40 if len(t) < 9 else 34), ink); d.polygon([(w - 44, 10), (w - 14, h / 2), (w - 44, h - 10)], fill=ink)
@item('hazard', 512, 40)
def _(d, w, h): d.rectangle((0, 0, w, h), fill='#e2ae1a'); [d.polygon([(x, 0), (x + 32, 0), (x + 32 - 40, h), (x - 40, h)], fill='#1a1a1a') for x in range(0, w + 64, 64)]
SW = ['BALLAST 1', 'BALLAST 2', 'BALLAST 3', 'BALLAST 4', 'TRIM FWD', 'TRIM AFT', 'LIGHT L', 'LIGHT R', 'LIGHT TOP', 'CABIN', 'SONAR', 'RADIO', 'PUMP 1', 'PUMP 2', 'HEATER', 'SCRUBBER', 'FAN', 'GYRO']
for i, t in enumerate(SW):
    @item(f'w{i}', 100, 26)
    def f(d, w, h, t=t): d.rectangle((0, 0, w, h), fill='#17191b'); mid(d, w / 2, h / 2, t, F(20), '#e8e4d8')
def front(n, w, h, bg, ink, f0): items.append((n, w, h, lambda d, w, h: (d.rectangle((0, 0, w, h), fill=bg), f0(d, w, h, ink))))
def grp(d, x, y, w, h, t, ink, n, kind):
    d.rectangle((x, y + 8, x + w, y + h), outline=ink, width=2); b = d.textlength(t, font=F(17)); d.rectangle((x + 10, y, x + 18 + b, y + 16), fill=d.im.getpixel((int(x + w / 2), int(y + h / 2)))); mid(d, x + 14, y + 8, t, F(17), ink, 'lm')
    for i in range(n):
        cx = x + w * (i + .5) / n
        if kind == 'lab': spot('s', cx, y + h / 2 - 2); mid(d, cx, y + h - 13, R.choice(['ON', 'CH A', 'CH B', 'GAIN', 'SET', 'REF', 'LO', 'HI', 'AUTO', 'TEST', 'MUTE']), F(15), ink)
        else: spot('k', cx, y + h / 2 + 6); d.arc((cx - 22, y + h / 2 - 16, cx + 22, y + h / 2 + 28), 140, 400, fill=ink, width=2); [d.line([(cx + math.cos(a) * 25, y + h / 2 + 6 + math.sin(a) * 25), (cx + math.cos(a) * 30, y + h / 2 + 6 + math.sin(a) * 30)], fill=ink, width=2) for a in np.radians(np.linspace(140, 400, 9))]; mid(d, cx, y + h - 9, str(R.choice(['LEVEL', 'GAIN', 'RANGE', 'TUNE'])), F(14), ink)
def f1(d, w, h, k): mid(d, 14, 20, 'SONAR PROCESSOR  SP-40', F(22), k, 'lm'); grp(d, 250, 34, 200, h - 44, 'RANGE', k, 3, 'dial'); grp(d, 466, 34, w - 480, h - 44, 'CHANNEL', k, 5, 'lab')
def f2(d, w, h, k): mid(d, 14, 20, 'LIFE SUPPORT', F(24), k, 'lm'); grp(d, 14, 34, 220, h - 44, 'O2 FLOW', k, 2, 'dial'); grp(d, 250, 34, 190, h - 44, 'SCRUBBER', k, 4, 'lab'); grp(d, 456, 34, w - 470, h - 44, 'ALARM', k, 5, 'lab')
def f3(d, w, h, k): mid(d, 14, 18, 'POWER DISTRIBUTION  48 V', F(22), k, 'lm'); [(spot('b', 14 + (i + .5) * (w - 28) / 12, (34 + h - 26) / 2), d.rectangle((14 + i * (w - 28) / 12 + 3, 34, 14 + (i + 1) * (w - 28) / 12 - 3, h - 26), outline=k, width=2), mid(d, 14 + (i + .5) * (w - 28) / 12, h - 13, str(R.choice([5, 10, 16, 25])) + ' A', F(15), k)) for i in range(12)]
def f4(d, w, h, k): mid(d, 14, 20, 'UNDERWATER TELEPHONE', F(22), k, 'lm'); [d.line([(20 + i * 12, 40), (20 + i * 12, h - 14)], fill='#0c0d0e', width=5) for i in range(18)]; grp(d, 256, 34, 200, h - 44, 'VOLUME', k, 3, 'dial'); grp(d, 470, 34, w - 484, h - 44, 'CALL', k, 4, 'lab')
def f5(d, w, h, k): mid(d, 14, 16, 'DATA RECORDER', F(20), k, 'lm'); [(spot('j', 40 + i * (w - 60) / 16, 46), mid(d, 40 + i * (w - 60) / 16, h - 14, str(i + 1), F(14), k)) for i in range(16)]
def f6(d, w, h, k): mid(d, 14, 20, 'THRUSTER CONTROL', F(22), k, 'lm'); [grp(d, 14 + i * (w - 20) / 5, 34, (w - 20) / 5 - 12, h - 44, t, k, 1, 'dial') for i, t in enumerate(('PORT', 'STBD', 'LIFT', 'TRIM', 'MAIN'))]
for i, (f, bg, k, h) in enumerate(((f1, '#1d2124', '#d9d5c8', 150), (f2, '#2a2e33', '#dfe3e6', 150), (f3, '#23282d', '#e4dfd0', 130), (f4, '#23282b', '#d9d5c8', 150), (f5, '#2a2e33', '#dfe3e6', 84), (f6, '#23282d', '#ece7d8', 150))): front(f'f{i}', 700, h, bg, k, f)
@item('check', 330, 440)
def _(d, w, h):
    d.rectangle((0, 0, w, h), fill='#efeadb'); mid(d, w / 2, 32, 'DIVE CHECKLIST', F(34), '#1c2a36'); d.line([(24, 58), (w - 24, 58)], fill='#1c2a36', width=3)
    for i, t in enumerate(('Hatch shut and dogged', 'Oxygen 200 bar', 'Scrubber running', 'Batteries 48 V', 'Ballast tanks', 'Lights', 'Sonar', 'Radio check with boat', 'Drop weights free', 'Sam on board')):
        y = 84 + i * 34; d.rectangle((26, y - 10, 46, y + 10), outline='#1c2a36', width=2); d.text((58, y), t, font=F(24, 'SansNarrow-Regular'), fill='#1c2a36', anchor='lm')
        if i != 7: d.line([(28, y), (35, y + 9), (52, y - 14)], fill='#1f4fa8', width=4)
@item('chart', 760, 520)
def _(d, w, h):
    from scipy import ndimage as nd
    z = nd.gaussian_filter(R.standard_normal((h, w)), 70); z = (z - z.min()) / (z.max() - z.min()); y, x = np.mgrid[0:h, 0:w]; z = z * .6 + .5 * x / w; a = np.zeros((h, w, 3)); a[:] = (.93, .91, .82); a = np.where((z > .30)[..., None], np.array([.78, .87, .90]), a); a = np.where((z > .5)[..., None], np.array([.66, .80, .87]), a); a = np.where((z > .72)[..., None], np.array([.55, .72, .82]), a); q = (z * 22) % 1; a = np.where((np.minimum(q, 1 - q) < .035)[..., None] & (z > .3)[..., None], a * .62, a); a = np.where((np.abs(z - .30) < .004)[..., None], .15, a); d._image.paste(Image.fromarray((a * 255).astype(np.uint8)), (0, 0))
    for _ in range(90):
        i, j = int(R.uniform(20, w - 20)), int(R.uniform(20, h - 20))
        if z[j, i] > .34: mid(d, i, j, str(int((z[j, i] - .3) * 5200)), F(14, 'SansNarrow-Regular'), '#33424c')
    for i in range(0, w, 95): d.line([(i, 0), (i, h)], fill='#8aa0aa', width=1)
    for j in range(0, h, 104): d.line([(0, j), (w, j)], fill='#8aa0aa', width=1)
    c = (610, 400); [d.ellipse((c[0] - r, c[1] - r, c[0] + r, c[1] + r), outline='#a4418a', width=2) for r in (62, 50)]; [d.line([(c[0] + math.cos(t) * 62, c[1] + math.sin(t) * 62), (c[0] + math.cos(t) * (50 if i % 3 else 40), c[1] + math.sin(t) * (50 if i % 3 else 40))], fill='#a4418a', width=2) for i, t in enumerate(np.linspace(0, 2 * np.pi, 36, endpoint=False))]; mid(d, c[0], c[1] - 26, 'N', F(24), '#a4418a'); d.rectangle((24, 22, 300, 92), fill='#efeadb', outline='#33424c', width=2); mid(d, 162, 46, 'SOUNDINGS IN METRES', F(24), '#33424c'); mid(d, 162, 73, 'Sheet 7', F(20, 'SansNarrow-Regular'), '#33424c'); d.line([(120, 420), (230, 330), (330, 300), (470, 210)], fill='#b3201a', width=3); [d.ellipse((x - 6, y - 6, x + 6, y + 6), outline='#b3201a', width=3) for x, y in ((120, 420), (230, 330), (330, 300), (470, 210))]; d.rectangle((0, 0, w - 1, h - 1), outline='#33424c', width=6)
for n, bg, L in (('n1', '#f2dd73', ('Feed the', 'crew first!')), ('n2', '#f0a9b4', ('Dolphins at', '12 m, 07:30')), ('n3', '#a9d6e8', ('Sam likes', 'tuna best')), ('n4', '#f2dd73', ('Check seal', 'no. 3'))):
    @item(n, 170, 170)
    def f(d, w, h, bg=bg, L=L): d.rectangle((0, 0, w, h), fill=bg); [d.text((w / 2, 62 + i * 44), t, font=F(31, 'Serif-Italic'), fill='#20303c', anchor='mm') for i, t in enumerate(L)]
for n, t, bg, ink in (('t_core', 'BATTERY CORE', '#17191b', '#8fdcf2'), ('t_store', 'STORAGE', '#17191b', '#e8e4d8'), ('t_life', 'LIFE SUPPORT', '#17191b', '#e8e4d8'), ('t_ctrl', 'CONTROL PANEL', '#17191b', '#e8e4d8'), ('t_thr', 'THRUSTER CONTROL', '#17191b', '#e8e4d8'), ('t_01', 'MODEL 01', '#e2a21a', '#17191b'), ('t_sam', 'SAM', '#22384a', '#ead9b0'), ('b1', 'FISHES OF THE DEEP', '#7b2a22', '#ead9b0'), ('b2', 'SUBMARINE MANUAL', '#22384a', '#ead9b0'), ('b3', 'KNOTS AND ROPES', '#54613a', '#ead9b0'), ('b4', 'LOG  2026', '#1c1c1c', '#d8c48a')): sign(n, 280, 64, bg, ink, t, bs=36)
@item('white', 32, 32)
def _(d, w, h): d.rectangle((0, 0, w, h), fill='#e8e4d8')
if __name__ == '__main__':
    im = Image.new('RGB', (W, W), '#808080'); x = y = 4; row = 0; J = {}
    for n, w, h, f in sorted(items, key=lambda q: (-q[2], -q[1])):
        if x + w + 4 > W: x = 4; y += row + 6; row = 0
        assert y + h < W, n; NOW[:] = [n, w, h]; t = Image.new('RGB', (w, h)); f(ImageDraw.Draw(t), w, h); im.paste(t.resize((w + 4, h + 4)), (x - 2, y - 2)); im.paste(t, (x, y)); J[n] = [x / W, 1 - (y + h) / W, (x + w) / W, 1 - y / W, w / h]; x += w + 6; row = max(row, h)
    a = np.asarray(im, np.float32) / 255; from tex import fbm, S; k = fbm(W, 300, 300, 5); k2 = S(1.3, 2.8, fbm(W, 60, 60, 9)); a = a * (1 + .025 * k - .10 * k2)[..., None]; Image.fromarray((a.clip(0, 1) * 255).astype(np.uint8)).save('./cab5/tex/labels_c.jpg', quality=88); J['spots'] = SPOT; json.dump(J, open('./cab5/labels.json', 'w')); print('used', round((y + row) / W, 2), len(J))
