"""Pictures for the Mirror World's three tricks (session 68; owner 10 Dec 10:03: "the slap , fall and pie use picture instead of word in mirror world").
Original art in the approved style: build.py's toon ramps (palette.py) and light, plus a dark outline so each reads on a small button.
slap: an open hand swung flat, with impact marks. pie: a cream pie in a crimped tin. fall: the clown going over backward, shoes in the air.
Session 69: dash, a sprint with the wind behind him (a sample: not in the game until the owner says yes).
Outputs to OUT: slap.webp, pie.webp, fall.webp, dash.webp (CONFIG px square, transparent), sheet.png (each at button size and 4x on the button's colours).
Run: python3 -I mirror_icons.py OUT"""
import math, os, sys
import bpy
from mathutils import Vector
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import build
from build import toon, flat, cone, ell, cyl, capsule, torus
from rope_prop import shoot

CONFIG = dict(
    # picture size px; render scale; frame, units across; outline px at render size and its colour
    px=112, up=4, frame=40, line=13, ink='#1E1714',
    # for the sheet: the pad's colour, the picture's size on the pad px
    pad='#44666E', pad_px=48,
)

def root():
    r = bpy.data.objects.new('root', None); bpy.context.scene.collection.objects.link(r); build.ROOT = r
    return r

def marks(pts, r=1.0):
    for a, b in pts: cone(toon('GOLD'), (a[0], 2, a[1]), (b[0], 2, b[1]), r, r * 0.35)

def slap():
    S = toon('SKIN')
    # palm to the front, fingers up and a little to the left: a flat open hand
    ell(S, (1.5, 0, -2.5), (6.2, 3.0, 6.6))
    for x0, x1, z1, r in ((-3.0, -6.6, 11.0, 1.75), (0.2, -1.6, 14.0, 1.85), (3.4, 3.4, 13.2, 1.8), (6.0, 7.8, 10.2, 1.6)):
        capsule(S, (x0, 0, 1.5), (x1, 0, z1), r)
    capsule(S, (-2.4, -0.5, -4.5), (-9.8, -1.0, 0.2), 2.0)
    # his sleeve: cuff and ruffle
    cone(toon('WARM_WHITE'), (2.2, 0, -8.0), (3.4, 0, -15.0), 4.6, 6.2)
    for k in range(5): ell(toon('PAINT'), (-2.6 + 2.3 * k, -2.4, -8.6 + 0.3 * abs(k - 2)), (1.7, 1.7, 1.5))
    h = build.ROOT; h.rotation_euler = (0, math.radians(-48), 0); h.scale = (0.94,) * 3; h.location = (2.4, 0, -0.6)
    # it lands on the left: the impact off the fingers
    root()
    marks([((-13.6, 9.8), (-17.2, 12.2)), ((-14.6, 4.2), (-18.0, 4.0)), ((-13.2, -2.0), (-16.8, -4.0)), ((-8.6, 13.8), (-10.6, 17.6))], 1.1)

def pie():
    r = build.ROOT
    cone(toon('OCHRE'), (0, 0, -5.0), (0, 0, 0), 9.0, 13.2)
    for k in range(20):
        a = 2 * math.pi * k / 20; ell(toon('GOLD'), (13.4 * math.cos(a), 13.4 * math.sin(a), 0.4), (2.1, 2.1, 1.1))
    ell(toon('PAINT'), (0, 0, 0.8), (12.0, 12.0, 3.6))
    for k in range(9):
        a = 2 * math.pi * k / 9; ell(toon('PAINT'), (8.8 * math.cos(a), 8.8 * math.sin(a), 3.2), (3.2, 3.2, 2.6))
    for k in range(5):
        a = 2 * math.pi * k / 5 + 0.3; ell(toon('PAINT'), (4.2 * math.cos(a), 4.2 * math.sin(a), 5.4), (3.2, 3.2, 2.8))
    ell(toon('PAINT'), (0, 0, 8.0), (3.0, 3.0, 2.6)); ell(toon('RED'), (0, 0, 11.4), (2.5, 2.5, 2.5))
    r.rotation_euler = (math.radians(32), math.radians(-14), 0); r.location.z = -2.5; r.scale = (1.16,) * 3

def fall():
    W, O = toon('WARM_WHITE'), toon('OCHRE')
    # going over backward: the seat low in the middle, the head down left, both shoes flung up right
    ell(W, (-2.2, 0, -5.6), (6.6, 5.4, 5.4), rot=(0, 40, 0)); ell(O, (2.6, 0, -8.0), (5.4, 4.8, 4.4))
    for y, kx, kz, fx, fz in ((-2.4, 9.0, -2.2, 12.6, 7.0), (2.4, 10.8, -6.6, 17.0, 0.4)):
        capsule(O, (4.0, y, -7.4), (kx, y, kz), 3.0); capsule(O, (kx, y, kz), (fx - 0.6, y, fz - 2.0), 2.7)
        ell(toon('SHOE'), (fx + 1.0, y, fz + 1.6), (2.7, 2.5, 5.0), rot=(0, 28, 0))
    # arms thrown out
    for y, ex, ez in ((-4.6, -1.2, 6.2), (4.6, -14.0, -11.2)):
        capsule(W, (-5.0, y * 0.8, -2.4), (ex, y, ez), 2.2); ell(toon('SKIN'), (ex + (1.2 if ez > 0 else -1.2), y, ez + (2.4 if ez > 0 else -1.6)), (2.1, 2.1, 2.3))
    # ruff, head, nose, hair, the startled face
    for k in range(7): ell(toon('PAINT'), (-5.6 - 0.75 * k, -4.2, 0.6 - 0.95 * k + 1.2), (1.8, 1.9, 1.8))
    ell(toon('SKIN'), (-10.4, -1.4, 1.2), (5.6, 5.2, 5.6)); ell(toon('RUST_HAIR'), (-14.6, 0.4, -0.6), (3.0, 4.2, 3.8)); ell(toon('RUST_HAIR'), (-8.2, 0.6, 5.2), (3.2, 4.0, 2.6))
    ell(toon('NOSE'), (-8.0, -6.8, 1.4), (1.7, 1.6, 1.7))
    for x, z in ((-10.4, 3.2), (-6.6, 3.8)): ell(toon('PAINT'), (x, -6.0, z), (1.35, 0.6, 1.6)); ell(flat('#1E1714'), (x + 0.2, -6.8, z), (0.6, 0.4, 0.75))
    ell(flat('#45201C'), (-9.2, -6.3, -1.9), (1.6, 0.8, 1.2))
    # his bowler, off
    h = (-15.4, 0, 10.4)
    cyl(toon('HAT'), h, 5.4, 0.9, rot=(0, -38, 0)); ell(toon('HAT'), (h[0] - 1.6, 0, h[2] + 1.8), (3.6, 3.4, 2.9), rot=(0, -38, 0))
    # the floor and the thump
    marks([((-4.0, -15.2), (-9.0, -16.8)), ((3.0, -15.4), (3.0, -18.8)), ((10.0, -14.6), (15.0, -16.4))], 1.1)
    build.ROOT.scale = (0.86,) * 3; build.ROOT.location = (0.6, 0, 1.0)

def dash():
    W, O = toon('WARM_WHITE'), toon('OCHRE')
    # flat out to the right, upright but leaning hard into it, on one foot: nothing of the fall's tumble (no bump marks, hat on, face set)
    ell(W, (1.4, 0, 0.2), (5.6, 4.8, 7.0), rot=(0, 34, 0)); ell(O, (-2.4, 0, -4.8), (4.9, 4.4, 4.2))
    # front leg reaching, back leg kicked out behind
    capsule(O, (-1.4, -2.2, -5.6), (6.4, -2.4, -8.4), 2.8); capsule(O, (6.4, -2.4, -8.4), (8.2, -2.4, -13.6), 2.5); ell(toon('SHOE'), (10.6, -2.4, -15.4), (5.0, 2.5, 2.4), rot=(0, -10, 0))
    capsule(O, (-3.6, 2.2, -5.8), (-8.0, 2.2, -10.6), 2.8); capsule(O, (-8.0, 2.2, -10.6), (-13.6, 2.2, -9.0), 2.5); ell(toon('SHOE'), (-16.0, 2.2, -8.0), (2.5, 2.4, 4.8), rot=(0, -14, 0))
    # elbows bent, as a sprinter's
    capsule(W, (3.4, -4.4, 2.4), (-2.6, -5.6, -1.2), 2.1); capsule(W, (-2.6, -5.6, -1.2), (-6.6, -5.6, 3.0), 1.9); ell(toon('SKIN'), (-7.6, -5.6, 4.4), (2.1, 2.0, 2.1))
    capsule(W, (4.6, 4.4, 2.6), (10.6, 4.6, -1.6), 2.1); capsule(W, (10.6, 4.6, -1.6), (14.2, 4.6, 3.0), 1.9); ell(toon('SKIN'), (14.8, 4.6, 4.4), (2.1, 2.0, 2.1))
    # ruff, head, nose, hair, the face set
    for k in range(6): ell(toon('PAINT'), (2.8 + 1.1 * k, -3.8, 6.9 - 0.75 * k), (1.8, 1.9, 1.8))
    ell(toon('SKIN'), (8.0, -1.0, 11.0), (5.4, 5.0, 5.4)); ell(toon('RUST_HAIR'), (3.2, 0.2, 11.0), (2.8, 4.0, 3.6))
    ell(toon('NOSE'), (12.8, -4.0, 10.4), (1.8, 1.7, 1.8))
    for x, z in ((8.2, 12.2), (11.6, 12.4)): ell(toon('PAINT'), (x, -5.4, z), (1.3, 0.6, 1.5)); ell(flat('#1E1714'), (x + 0.5, -6.1, z), (0.6, 0.4, 0.75))
    capsule(flat('#45201C'), (8.8, -5.6, 8.0), (11.4, -5.4, 8.4), 0.5)
    # his bowler, pushed back by the wind
    h = (6.2, 0, 15.6)
    cyl(toon('HAT'), h, 5.2, 0.9, rot=(0, -20, 0)); ell(toon('HAT'), (h[0] - 0.7, 0, h[2] + 1.6), (3.6, 3.4, 2.8), rot=(0, -20, 0))
    # the wind of it, straight back
    marks([((-5.4, 13.6), (-16.4, 13.6)), ((-10.6, 7.6), (-19.4, 7.6)), ((-9.6, 0.4), (-19.4, 0.4))], 1.15)
    build.ROOT.scale = (0.9,) * 3; build.ROOT.location = (0.8, 0, 0)

def icon(fn, name, out):
    from PIL import Image, ImageFilter
    import numpy as np
    C = CONFIG; build.reset(); build._mats.clear(); root(); fn()
    raw = os.path.join(out, 'raw.png'); shoot(raw, C['frame'], C['frame'], C['px'] * C['up'] / C['frame'], 0)
    im = Image.open(raw).convert('RGBA'); os.remove(raw); al = im.split()[3].point(lambda v: 255 if v > 127 else 0)
    edge = al.filter(ImageFilter.MaxFilter(C['line']))
    b = al.getbbox()
    if b[0] < 8 or b[1] < 8 or b[2] > im.width - 8 or b[3] > im.height - 8: print('FAIL', name, 'touches the frame', b)
    ink = Image.new('RGBA', im.size, C['ink']); base = Image.new('RGBA', im.size, (0, 0, 0, 0)); base.paste(ink, (0, 0), edge); base.alpha_composite(im)
    small = base.resize((C['px'], C['px']), Image.LANCZOS); p = os.path.join(out, name + '.webp'); small.save(p, quality=88, method=6)
    print('ICON', name, os.path.getsize(p), 'bytes'); return small

def main(out):
    from PIL import Image
    os.makedirs(out, exist_ok=True); C = CONFIG
    ims = [icon(f, n, out) for f, n in ((slap, 'slap'), (pie, 'pie'), (fall, 'fall'), (dash, 'dash'))]
    sheet = Image.new('RGB', (len(ims) * 300, 400), C['pad'])
    for i, im in enumerate(ims):
        big = im.resize((288, 288), Image.LANCZOS); sheet.paste(big, (6 + 300 * i, 4), big)
        s = im.resize((C['pad_px'],) * 2, Image.LANCZOS); sheet.paste(s, (126 + 300 * i, 320), s)
    sheet.save(os.path.join(out, 'sheet.png'))

if __name__ == '__main__':
    main(sys.argv[1])
