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
BLACK      = ['#3A3540', '#24212A', '#17151B', '#0B0A0D']

DARK_EYE, EYE_HI, BROW = '#1E1714', '#F4F4F2', '#3A2A22'

# ---------------------------------------------------------------- 1. the clown (auguste), off-stage stance
def clown():
    mats = dict(hat=HAT, hair=RUST_HAIR, skin=SKIN, paint=PAINT, ruff=PAINT, blouse=WARM_WHITE,
                hands=SKIN, trousers=OCHRE, sock=SOCK, shoe=SHOE, nose=RED, pom=RED)
    shapes = [
        ('ellipse', 'hair', (21, 9, 42, 16)),                       # side tufts behind head
        ('ellipse', 'skin', (24, 8, 39, 23)),                       # head, centre x 31.5
        ('rect', 'skin', (23, 15, 40, 17)),                         # ears
        ('poly', 'trousers', [(19, 41), (44, 41), (44, 56), (19, 56)]),
        ('poly', 'blouse', [(22, 24), (41, 24), (48, 41), (15, 41)]),   # 34 px at hem
        ('poly', 'blouse', [(15, 41), (17, 43), (20, 41), (23, 43), (26, 41), (29, 43), (31, 41), (32, 41), (34, 43), (37, 41), (40, 43), (43, 41), (46, 43), (48, 41)]),
        ('poly', 'ruff', [(21, 22), (42, 22), (44, 25), (40, 27), (36, 25), (31, 27), (32, 27), (27, 25), (23, 27), (19, 25)]),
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
        (PAINT[0], mirror_pts([(x, y) for x in range(26, 30) for y in range(13, 18)])),   # paint round eyes
        (PAINT[1], mirror_pts(row(26, 31, 18) + row(26, 31, 19) + row(26, 31, 20) + row(27, 31, 21) + row(28, 31, 22))),
        (SKIN[2], mirror_pts([(27, 14), (28, 14)])),               # heavy lids (top row of eye)
        (DARK_EYE, mirror_pts([(27, 15), (28, 15), (27, 16)])),    # pupils low: tired, looking down
        (EYE_HI, [(28, 16), (36, 16)]),                            # wet highlight, lower outer
        (PAINT[1], [(35, 16)]),
        (BROW, mirror_pts([(26, 13), (27, 13), (28, 12), (29, 12)])),   # inner ends 1 px higher
        (RED[3], mirror_pts([(27, 18), (28, 19)])),                # painted smile outline, corners up
        (RED[1], mirror_pts(row(28, 31, 20))),
        (RED[2], mirror_pts([(29, 21), (30, 21), (31, 21)])),
        (DARK_EYE, mirror_pts([(30, 20), (31, 20)])),              # real mouth: small, flat
        (RED[0], [(31, 16), (30, 17)]), (RED[1], [(32, 16), (31, 17), (32, 17), (30, 18), (31, 18), (32, 18), (33, 17)]),
        (RED[2], [(33, 18), (32, 19)]), (RED[1], [(31, 19)]),       # nose ball
        (SKIN[3], [(29, 33), (34, 33)]), (SKIN[2], [(31, 34), (32, 34)]),   # finger split
    ]
    return dict(name='clown', mats=mats, shapes=shapes, tones=tones, stamps=stamps)

# ---------------------------------------------------------------- 2. the whiteface partner, upright, hand on hip
def whiteface():
    mats = dict(hat=PAINT, paint=PAINT, ruff=GOLD, tunic=CRIMSON, trim=GOLD, glove=PAINT,
                breeches=CRIMSON, stocking=PAINT, slipper=BLACK, pom=GOLD)
    shapes = [
        ('poly', 'hat', [(31, 1), (32, 1), (38, 14), (25, 14)]),          # tall cone
        ('ellipse', 'paint', (25, 12, 38, 27)),                          # head, centre 31.5
        ('rect', 'paint', (24, 18, 39, 20)),
        ('poly', 'ruff', [(23, 26), (40, 26), (42, 28), (21, 28)]),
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
        (GOLD[1], [(28, 9), (35, 9), (31, 11), (32, 11)]),               # sequins on the cone
        (BLACK[1], mirror_pts([(26, 17), (27, 16), (28, 15), (29, 15), (30, 16)])),   # high arched brows
        (DARK_EYE, mirror_pts([(27, 19), (28, 19), (27, 20), (28, 20), (27, 21)])),    # 2x3 eyes, level
        (EYE_HI, [(28, 19), (36, 19)]),
        (PAINT[2], [(35, 19)]),
        (CRIMSON[1], [(30, 24), (31, 24), (32, 24), (33, 24)]),          # small neat mouth
        (CRIMSON[0], [(31, 23), (32, 23)]),
        (BLACK[1], [(35, 22)]),                                          # beauty mark
        (PAINT[2], [(31, 21), (32, 22)]),                                # nose shade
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
        ('poly', 'blouse', [(22, 25), (4, 29), (4, 35), (22, 33)]),   # arms flung wide, chest height
        ('poly', 'blouse', [(41, 25), (59, 29), (59, 35), (41, 33)]),
        ('ellipse', 'hands', (1, 27, 5, 31)), ('ellipse', 'hands', (58, 27, 62, 31)),
        ('poly', 'ruff', [(21, 22), (42, 22), (44, 25), (40, 27), (36, 25), (31, 27), (32, 27), (27, 25), (23, 27), (19, 25)]),
        ('rect', 'sock', (14, 57, 19, 58)), ('rect', 'sock', (44, 57, 49, 58)),
        ('poly', 'shoe', [(20, 58), (20, 62), (7, 62), (7, 60), (10, 58)]),
        ('poly', 'shoe', [(43, 58), (43, 62), (56, 62), (56, 60), (53, 58)]),
        ('poly', 'hat', [(22, 9), (41, 9), (41, 10), (22, 10)]),
        ('poly', 'hat', [(26, 4), (37, 4), (38, 9), (25, 9)]),
        ('ellipse', 'pom', (30, 27, 33, 29)), ('ellipse', 'pom', (30, 32, 33, 34)), ('ellipse', 'pom', (30, 37, 33, 39)),
    ]
    tones = [('blouse', 2, line_pts((22, 29), (8, 32)) + line_pts((41, 29), (55, 32))),
             ('hat', 3, row(26, 37, 8))]
    stamps = [
        (BLACK[1], mirror_pts([(26, 12), (27, 11), (28, 11), (29, 12)])),   # brows high and arched
        (M_PALE[0], mirror_pts([(27, 13), (28, 13)])),                   # wide-open eyes
        (DARK_EYE, mirror_pts([(27, 14), (28, 15)])), (M_PALE[0], [(28, 14), (27, 15), (35, 14), (36, 15)]),
        (M_PALE[0], mirror_pts([(27, 16), (28, 16)])),
        (RED[3], mirror_pts([(25, 17), (26, 18), (27, 19)])),             # grin corners reach the cheeks
        (RED[1], mirror_pts(row(27, 31, 20) + [(26, 19), (28, 19)])),
        (PAINT[0], mirror_pts(row(28, 31, 19))),                         # teeth
        (RED[2], mirror_pts(row(28, 31, 21))), (RED[3], mirror_pts(row(29, 31, 22))),
        (RED[1], [(30, 16), (31, 16), (32, 16), (33, 16), (31, 15), (32, 15)]), (RED[0], [(31, 15)]),
    ]
    return dict(name='performer', mats=mats, shapes=shapes, tones=tones, stamps=stamps)

# ---------------------------------------------------------------- 4. Clinger (self-loathing): a hunched mound that grips the floor
def clinger():
    mats = dict(body=M_MID, belly=M_PALE, arm=M_MID, claw=M_DARK, smear=PAINT)
    shapes = [
        ('poly', 'body', [(18, 62), (16, 50), (19, 40), (24, 33), (31, 30), (32, 30), (39, 33), (44, 40), (47, 50), (45, 62)]),
        ('ellipse', 'belly', (24, 44, 39, 61)),
        ('poly', 'arm', [(19, 40), (14, 44), (9, 54), (8, 60), (11, 60), (13, 52), (19, 47)]),   # long arms gripping
        ('poly', 'arm', [(44, 40), (49, 44), (54, 54), (55, 60), (52, 60), (50, 52), (44, 47)]),
        ('poly', 'claw', [(6, 60), (13, 60), (13, 62), (6, 62)]), ('poly', 'claw', [(50, 60), (57, 60), (57, 62), (50, 62)]),
        ('poly', 'smear', [(23, 36), (30, 34), (33, 35), (40, 37), (38, 40), (25, 40)]),   # greasepaint smear over the face
        ('ellipse', 'body', (26, 26, 37, 33)),                                        # lump of a head, hunched low
    ]
    tones = [('belly', 2, row(27, 36, 55)), ('claw', 0, [(7, 61), (9, 61), (11, 61), (52, 61), (54, 61), (56, 61)])]
    stamps = [
        (M_DARK[3], mirror_pts([(27, 37), (28, 38), (29, 38)])),   # eyes slant down and out
        (M_PALE[0], [(28, 37), (35, 37)]),
        (M_DARK[3], mirror_pts([(29, 43), (30, 42), (31, 42)])),  # mouth curves down
        (M_DARK[2], mirror_pts([(28, 44)])),
        (M_PALE[1], [(20, 61), (21, 62), (42, 61), (41, 62)]),     # drips at the base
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
