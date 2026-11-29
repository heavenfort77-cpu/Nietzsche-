"""The Clown and the Mirror: four original 64 px sample characters, front view.
Each character is data (materials + shapes + face stamps); the engine paints
flat regions, shades them from one top-left light, outlines the silhouette with
each material's darkest tone, then applies fold lines and face pixels.
Run: python3 -I sprites.py  -> out/<name>_1x.png, _3x.png, _8x.png, lineup.png"""
import os
import numpy as np
from PIL import Image, ImageDraw

CONFIG = dict(
    frame=64,
    light=(-1, -1),        # light comes from the top-left
    shadow_band=2,         # px of shadow on the side away from the light
    light_band=2,          # px from the lit edge that get the highlight tone
    outline=True,
    scales=(1, 3, 8),
    lineup_bg='#1E1418',
)
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out')

def hx(h):
    h = h.lstrip('#'); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))

# ---------------------------------------------------------------- engine
def render(ch):
    F = CONFIG['frame']
    mats = ch['mats']                     # name -> [light, base, shadow, deep]
    names = list(mats)
    idmap = Image.new('L', (F, F), 0)
    d = ImageDraw.Draw(idmap)
    for kind, mat, geo in ch['shapes']:
        mid = names.index(mat) + 1
        if kind == 'poly': d.polygon(geo, fill=mid)
        elif kind == 'ellipse': d.ellipse(geo, fill=mid)
        elif kind == 'rect': d.rectangle(geo, fill=mid)
        elif kind == 'line': d.line(geo, fill=mid, width=1)
        elif kind == 'px':
            for p in geo: idmap.putpixel(p, mid)
    ids = np.asarray(idmap).copy()
    tone = np.full(ids.shape, 1)         # 0 light, 1 base, 2 shadow, 3 deep
    lx, ly = CONFIG['light']
    def shifted(m, dx, dy):
        out = np.zeros_like(m)
        H, W = m.shape
        ys, xs = slice(max(dy, 0), H + min(dy, 0)), slice(max(dx, 0), W + min(dx, 0))
        yd, xd = slice(max(-dy, 0), H + min(-dy, 0)), slice(max(-dx, 0), W + min(-dx, 0))
        out[yd, xd] = m[ys, xs]
        return out
    for i in range(1, len(names) + 1):
        M = ids == i
        if not M.any(): continue
        away = np.zeros_like(M); lit = np.zeros_like(M)
        for k in range(1, CONFIG['shadow_band'] + 1):
            away |= M & ~shifted(M, -lx * k, -ly * k)
        for k in range(1, CONFIG['light_band'] + 1):
            lit |= M & ~shifted(M, lx * k, ly * k)
        tone[lit & ~away & M] = 0
        tone[away] = 2
    if CONFIG['outline']:
        filled = ids > 0
        edge = filled & ~(shifted(filled, 1, 0) & shifted(filled, -1, 0) & shifted(filled, 0, 1) & shifted(filled, 0, -1))
        tone[edge] = 3
    # explicit tone overrides: fold lines, seams (only where the material matches)
    for mat, t, pts in ch.get('tones', []):
        mid = names.index(mat) + 1
        for (x, y) in pts:
            if ids[y, x] == mid: tone[y, x] = t
    rgba = np.zeros((F, F, 4), np.uint8)
    for i, n in enumerate(names, 1):
        for t in range(4):
            sel = (ids == i) & (tone == t)
            rgba[sel] = (*hx(mats[n][t]), 255)
    # face and detail stamps: exact colours, drawn last
    for col, pts in ch.get('stamps', []):
        for (x, y) in pts: rgba[y, x] = (*hx(col), 255)
    return Image.fromarray(rgba, 'RGBA')

def mirror_pts(pts, F=64):
    return pts + [(F - 1 - x, y) for (x, y) in pts]

def row(x0, x1, y): return [(x, y) for x in range(x0, x1 + 1)]
def col(x, y0, y1): return [(x, y) for y in range(y0, y1 + 1)]
def line_pts(a, b):
    (x0, y0), (x1, y1) = a, b
    n = max(abs(x1 - x0), abs(y1 - y0))
    return [(round(x0 + (x1 - x0) * t / n), round(y0 + (y1 - y0) * t / n)) for t in range(n + 1)]

# ---------------------------------------------------------------- palette
# Stage (warm) and Mirror (cold, h ~220, low chroma) ramps: light, base, shadow, deep
WARM_WHITE = ['#F2EBDD', '#DCD1BC', '#B3A68C', '#5A4A3A']   # stage blouse, faded cream
PAINT      = ['#F4F4F2', '#E2E3E3', '#B9BCBF', '#4B4D52']   # face paint: colourless white
SKIN       = ['#EDBB98', '#D49A78', '#A86E54', '#4A2A24']
RED        = ['#E88A72', '#C9604A', '#933C30', '#45201C']
OCHRE      = ['#D7B06A', '#B68C45', '#86642E', '#3E2D18']
HAT        = ['#7A6A5E', '#5A4C43', '#3D332D', '#1E1714']
SHOE       = ['#A0583A', '#7E3F28', '#58291A', '#24110B']
RUST_HAIR  = ['#D9764A', '#B5532F', '#82361E', '#3A170C']
SOCK       = ['#5E6B4A', '#46523A', '#323B29', '#171C12']
M_PALE     = ['#C9D5D7', '#9DB5BB', '#6E8D94', '#11272B']   # Mirror pale (costume)
M_MID      = ['#5E8088', '#44666E', '#234249', '#071315']
M_DARK     = ['#2E4A50', '#1C353B', '#11272B', '#040C0E']
CRIMSON    = ['#C24A52', '#962E3A', '#6A1D29', '#2C0C12']
GOLD       = ['#F0D27A', '#CFAA4E', '#9A7A30', '#4A3712']
SILVER     = ['#E6E8EC', '#C3C7CF', '#9298A3', '#40444C']
BLACK      = ['#3A3540', '#24212A', '#17151B', '#0B0A0D']

DARK_EYE, EYE_HI, BROW = '#1E1714', '#F4F4F2', '#3D332D'   # shared with HAT and PAINT ramps

# ---------------------------------------------------------------- 1. the clown (auguste), off-stage stance
def clown():
    mats = dict(hat=HAT, hair=RUST_HAIR, skin=SKIN, paint=PAINT, ruff=PAINT, blouse=WARM_WHITE,
                hands=SKIN, trousers=OCHRE, sock=HAT, shoe=SHOE, nose=RED, pom=RED)
    shapes = [
        ('ellipse', 'hair', (21, 9, 42, 16)),                       # side tufts behind head
        ('ellipse', 'skin', (24, 8, 39, 23)),                       # head, centre x 31.5
        ('rect', 'skin', (23, 15, 40, 17)),                         # ears
        ('poly', 'trousers', [(19, 41), (44, 41), (44, 56), (19, 56)]),
        ('poly', 'blouse', [(22, 24), (41, 24), (48, 41), (15, 41)]),   # 34 px at hem
        ('poly', 'blouse', [(15, 41), (17, 43), (20, 41), (23, 43), (26, 41), (29, 43), (31, 41), (32, 41), (34, 43), (37, 41), (40, 43), (43, 41), (46, 43), (48, 41)]),
        ('poly', 'ruff', [(23, 22), (40, 22), (42, 24), (39, 26), (35, 24), (32, 26), (31, 26), (28, 24), (24, 26), (21, 24)]),
        ('ellipse', 'hands', (28, 32, 35, 36)),                    # clasped hands, low
        ('rect', 'sock', (23, 57, 28, 58)), ('rect', 'sock', (35, 57, 40, 58)),
        ('poly', 'shoe', [(29, 58), (29, 62), (16, 62), (16, 60), (19, 58)]),   # toes turned out
        ('poly', 'shoe', [(34, 58), (34, 62), (47, 62), (47, 60), (44, 58)]),
        ('poly', 'hat', [(22, 9), (41, 9), (41, 10), (22, 10)]),    # brim
        ('poly', 'hat', [(26, 4), (37, 4), (38, 9), (25, 9)]),      # crumpled crown
        ('ellipse', 'pom', (30, 27, 33, 29)), ('ellipse', 'pom', (30, 38, 33, 40)),
    ]
    folds = []
    folds += line_pts((22, 27), (28, 34)) + line_pts((41, 27), (35, 34))    # arms inside sleeves
    folds += line_pts((26, 36), (21, 40)) + line_pts((37, 36), (42, 40))
    tones = [('blouse', 2, folds), ('trousers', 2, col(31, 46, 56) + col(32, 46, 56)),
             ('trousers', 0, col(24, 44, 54)), ('hat', 3, row(26, 37, 8))]
    # face: sad eyes, inner brows raised, painted smile over a flat real mouth
    stamps = [
        (PAINT[0], mirror_pts([(x, y) for x in range(26, 30) for y in range(13, 18) if (x, y) not in ((26, 13), (29, 13), (26, 17))])),   # paint round eyes
        (PAINT[1], mirror_pts(row(26, 31, 18) + row(26, 31, 19) + row(26, 31, 20) + row(27, 31, 21) + row(28, 31, 22))),
        (SKIN[2], mirror_pts([(27, 14), (28, 14)])),               # heavy lids (top row of eye)
        (DARK_EYE, mirror_pts([(27, 15), (28, 15), (27, 16)])),    # pupils low: tired, looking down
        (EYE_HI, [(28, 16), (36, 16)]),                            # wet highlight, lower outer
        (PAINT[1], [(35, 16)]),
        (BROW, mirror_pts([(26, 13), (27, 13), (28, 12), (29, 11)])),   # inner ends 2 px higher
        (RED[3], mirror_pts([(27, 18), (28, 19)])),                # painted smile outline, corners up
        (RED[1], mirror_pts(row(28, 31, 20))),
        (RED[2], mirror_pts([(29, 21), (30, 21), (31, 21)])),
        (RED[3], [(31, 20), (32, 20)]),                            # real mouth: 2 px, flat, inside the painted smile
        (RED[1], [(31, 16), (32, 16), (30, 17), (31, 17), (32, 17), (33, 17), (30, 18), (31, 18), (32, 18), (33, 18)]),
        (RED[0], [(31, 17)]), (RED[2], [(33, 18), (32, 18), (33, 17)]), (PAINT[1], [(31, 19), (32, 19)]),   # nose ball
        (SKIN[3], [(29, 33), (34, 33)]), (SKIN[2], [(31, 34), (32, 34)]),   # finger split
    ]
    return dict(name='clown', mats=mats, shapes=shapes, tones=tones, stamps=stamps)

# ---------------------------------------------------------------- 2. the whiteface partner, upright, hand on hip
def whiteface():
    mats = dict(hat=SILVER, band=GOLD, paint=PAINT, ruff=PAINT, tunic=CRIMSON, trim=GOLD, glove=PAINT,
                breeches=CRIMSON, stocking=PAINT, slipper=BLACK, pom=GOLD)
    shapes = [
        ('ellipse', 'paint', (24, 11, 39, 27)),                          # head, centre 31.5
        ('rect', 'paint', (23, 18, 40, 20)),
        ('poly', 'hat', [(31, 1), (32, 1), (37, 12), (26, 12)]),          # tall cone
        ('rect', 'band', (26, 12, 37, 13)),
        ('poly', 'ruff', [(21, 26), (42, 26), (43, 28), (39, 29), (35, 28), (31, 29), (32, 29), (28, 28), (24, 29), (20, 28)]),
        ('poly', 'tunic', [(23, 28), (40, 28), (41, 31), (39, 44), (24, 44), (22, 31)]),   # fitted
        ('poly', 'tunic', [(19, 28), (23, 28), (22, 33), (19, 33)]),     # shoulder puffs
        ('poly', 'tunic', [(40, 28), (44, 28), (44, 33), (41, 33)]),
        ('rect', 'tunic', (19, 33, 21, 41)),                             # left arm straight down
        ('rect', 'glove', (19, 42, 21, 44)),
        ('poly', 'tunic', [(42, 33), (45, 33), (47, 37), (44, 40), (40, 40), (42, 37)]),   # right arm akimbo
        ('rect', 'glove', (38, 38, 40, 40)),
        ('poly', 'breeches', [(24, 44), (39, 44), (40, 52), (33, 52), (32, 47), (31, 47), (30, 52), (23, 52)]),
        ('rect', 'stocking', (25, 53, 29, 59)), ('rect', 'stocking', (34, 53, 38, 59)),
        ('poly', 'slipper', [(29, 59), (29, 62), (21, 62), (21, 61), (24, 59)]),
        ('poly', 'slipper', [(34, 59), (34, 62), (42, 62), (42, 61), (39, 59)]),
        ('rect', 'trim', (23, 43, 40, 44)),
        ('ellipse', 'pom', (30, 3, 33, 6)), ('ellipse', 'pom', (30, 31, 33, 34)), ('ellipse', 'pom', (30, 37, 33, 40)),
    ]
    tones = [('tunic', 2, col(31, 29, 42)), ('breeches', 2, col(31, 45, 46)),
             ('hat', 1, [(28, 9), (35, 9), (31, 11), (32, 11), (29, 5), (34, 5)])]
    stamps = [
        (GOLD[0], [(30, 6), (33, 8), (29, 10), (34, 10), (31, 3)]),      # sequins on the cone
        (BLACK[1], mirror_pts([(26, 17), (26, 16), (27, 15), (28, 15), (29, 16)])),   # high arched brows
        (DARK_EYE, mirror_pts([(27, 18), (28, 18), (27, 19), (28, 19), (27, 20), (28, 20)])),    # 2x3 eyes, level gaze
        (EYE_HI, [(28, 18), (36, 18)]),
        (CRIMSON[1], [(30, 24), (31, 24), (32, 24), (33, 24), (31, 23), (32, 23)]),   # small neat mouth
        (CRIMSON[2], [(31, 25), (32, 25)]),
        (BLACK[1], [(36, 22)]),                                          # beauty mark
        (PAINT[2], [(32, 21), (32, 22)]),                                # nose shade
    ]
    return dict(name='whiteface', mats=mats, shapes=shapes, tones=tones, stamps=stamps)

# ---------------------------------------------------------------- 3. the Performer: same costume, Mirror colours, open stage stance
def performer():
    mats = dict(hat=M_DARK, paint=PAINT, ruff=M_PALE, blouse=M_PALE, hands=M_PALE,
                trousers=M_MID, sock=M_DARK, shoe=M_DARK, pom=M_MID, hair=M_DARK)
    shapes = [
        ('ellipse', 'hair', (21, 9, 42, 16)),
        ('ellipse', 'paint', (24, 8, 39, 23)), ('rect', 'paint', (23, 15, 40, 17)),
        ('poly', 'trousers', [(20, 41), (43, 41), (51, 57), (40, 57), (32, 46), (31, 46), (23, 57), (12, 57)]),   # legs wide apart
        ('poly', 'blouse', [(22, 24), (41, 24), (47, 41), (16, 41)]),
        ('poly', 'blouse', [(23, 25), (10, 15), (5, 19), (21, 34)]),   # arms flung up and out: ta-da
        ('poly', 'blouse', [(40, 25), (53, 15), (58, 19), (42, 34)]),
        ('ellipse', 'hands', (3, 12, 8, 17)), ('ellipse', 'hands', (55, 12, 60, 17)),
        ('poly', 'ruff', [(21, 22), (42, 22), (44, 25), (40, 27), (36, 25), (31, 27), (32, 27), (27, 25), (23, 27), (19, 25)]),
        ('rect', 'sock', (14, 57, 19, 58)), ('rect', 'sock', (44, 57, 49, 58)),
        ('poly', 'shoe', [(20, 58), (20, 62), (7, 62), (7, 60), (10, 58)]),
        ('poly', 'shoe', [(43, 58), (43, 62), (56, 62), (56, 60), (53, 58)]),
        ('poly', 'hat', [(22, 9), (41, 9), (41, 10), (22, 10)]),
        ('poly', 'hat', [(26, 4), (37, 4), (38, 9), (25, 9)]),
        ('ellipse', 'pom', (30, 27, 33, 29)), ('ellipse', 'pom', (30, 32, 33, 34)), ('ellipse', 'pom', (30, 37, 33, 39)),
    ]
    tones = [('blouse', 2, line_pts((21, 30), (9, 20)) + line_pts((42, 30), (54, 20))),
             ('hat', 3, row(26, 37, 8))]
    stamps = [
        (BLACK[1], mirror_pts([(25, 12), (26, 11), (27, 11), (28, 11), (29, 12)])),   # brows high and arched
        (M_PALE[0], mirror_pts([(26, 13), (27, 13), (28, 13), (29, 13), (26, 14), (29, 14), (26, 15), (29, 15), (27, 16), (28, 16)])),   # wide-open eyes
        (DARK_EYE, mirror_pts([(27, 14), (28, 14), (27, 15), (28, 15)])), (EYE_HI, [(28, 14), (36, 14)]),
        (RED[3], mirror_pts([(25, 17), (26, 18), (27, 19)])),             # grin corners reach the cheeks
        (RED[1], mirror_pts(row(27, 31, 20) + [(26, 19), (28, 19)])),
        (PAINT[0], mirror_pts(row(28, 31, 19))),                         # teeth
        (RED[2], mirror_pts(row(28, 31, 21))), (RED[3], mirror_pts(row(29, 31, 22))),
        (RED[1], [(30, 16), (31, 16), (32, 16), (33, 16), (31, 15), (32, 15)]), (RED[0], [(31, 15)]),
    ]
    return dict(name='performer', mats=mats, shapes=shapes, tones=tones, stamps=stamps)

# ---------------------------------------------------------------- 4. Clinger (self-loathing): a hunched mound that grips the floor
def clinger():
    mats = dict(body=M_MID, head=M_MID, arm=M_PALE, claw=M_DARK, smear=PAINT)
    shapes = [
        ('poly', 'body', [(17, 62), (15, 52), (18, 42), (24, 35), (31, 32), (32, 32), (39, 35), (45, 42), (48, 52), (46, 62)]),
        ('ellipse', 'head', (23, 21, 40, 38)),                              # big head, hunched low
        ('poly', 'smear', [(25, 27), (33, 25), (39, 27), (38, 31), (26, 32)]),   # the clown's paint, smeared
        ('poly', 'arm', [(15, 45), (19, 42), (40, 50), (45, 50), (45, 54), (38, 54), (16, 48)]),   # lower arm hugs across
        ('poly', 'arm', [(48, 41), (44, 39), (22, 45), (18, 45), (18, 48), (25, 49), (48, 44)]),   # upper arm hugs the other way
        ('poly', 'claw', [(45, 50), (48, 50), (48, 54), (45, 54)]), ('poly', 'claw', [(15, 45), (18, 45), (18, 48), (15, 48)]),
    ]
    tones = [('body', 2, row(20, 43, 61))]
    stamps = [
        (M_DARK[3], [(29, 28), (28, 29), (27, 29), (34, 28), (35, 29), (36, 29)]),   # eyes slope down and out
        (M_PALE[0], [(28, 28), (35, 28)]),
        (M_DARK[3], [(29, 35), (30, 34), (31, 34), (32, 34), (33, 34), (34, 35)]),   # mouth curves down
        (M_DARK[3], [(46, 51), (46, 53), (16, 46)]),                                 # claw splits
        (M_PALE[1], [(20, 62), (43, 62)]),                                           # drips at the base
    ]
    return dict(name='clinger', mats=mats, shapes=shapes, tones=tones, stamps=stamps)

CHARACTERS = [clown, whiteface, performer, clinger]

def main():
    os.makedirs(OUT, exist_ok=True)
    imgs = []
    for fn in CHARACTERS:
        ch = fn(); im = render(ch); imgs.append((ch['name'], im))
        for s in CONFIG['scales']:
            im.resize((64 * s, 64 * s), Image.NEAREST).save(f"{OUT}/{ch['name']}_{s}x.png")
    bg = hx(CONFIG['lineup_bg'])
    for s in (1, 3):
        sheet = Image.new('RGBA', (len(imgs) * 64 * s, 64 * s), (*bg, 255))
        for i, (_, im) in enumerate(imgs):
            sheet.alpha_composite(im.resize((64 * s, 64 * s), Image.NEAREST), (i * 64 * s, 0))
        sheet.save(f'{OUT}/lineup_{s}x.png')

if __name__ == '__main__':
    main()
