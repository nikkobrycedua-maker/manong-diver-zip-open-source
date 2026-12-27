"""What every surface inside the submarine is made of: the tiling picture, its colour (linear), how much metal, and how rough it is compared with the picture."""
M = dict(
    lining=('lining', (.115, .124, .138), 0, .95), sage=('paint', (.052, .057, .066), 0, .85), rib=('paint', (.235, .245, .26), 0, .85), white=('paint', (.46, .475, .49), 0, .8), door=('paint', (.12, .13, .145), 0, .75),
    red=('paint', (.42, .030, .018), 0, .7), yellow=('paint', (.80, .36, .012), 0, .70), orange=('paint', (.58, .15, .025), 0, .6), blue=('paint', (.035, .105, .22), 0, .7), green=('paint', (.05, .22, .09), 0, .7),
    steel=('steel', (.92, .93, .94), 1, 1.0), dsteel=('steel', (.36, .37, .39), 1, 1.15), chrome=('steel', (1.25, 1.26, 1.28), 1, .55), brass=('steel', (1.15, .80, .36), 1, .9), copper=('steel', (1.05, .52, .30), 1, .9),
    tread=('tread', (.46, .48, .51), .75, 1.0), stud=('rubber', (1.1, 1.12, 1.16), 0, 1.0), leather=('leather', (.040, .042, .047), 0, .9), tan=('leather', (.125, .130, .140), 0, .95), black=('plastic', (.026, .027, .030), 0, .95), grey=('plastic', (.085, .090, .098), 0, 1.0), grip=('plastic', (.030, .030, .032), 0, 1.2),
    web=('weave', (.055, .057, .062), 0, 1.0), labels=('labels', (1, 1, 1), 0, 1.0))
GLOW = dict(glow_white=(.86, .95, 1.), glow_green=(.15, 1, .40), glow_red=(1, .12, .05), glow_yellow=(1, .62, .10), glow_cyan=(.12, .72, 1.), glow_core=(.04, .42, 1.))
BUMP = dict(lining=.16, sage=.8, rib=.8, white=.7, door=.7, stud=1., leather=.8, tan=.8) # how strong the small bumps are
if __name__ == '__main__': import json; json.dump(dict(mats=M, glow=GLOW, bump=BUMP), open('./cab5/mats.json', 'w'))
