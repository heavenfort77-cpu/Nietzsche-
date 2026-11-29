"""Render (256 px, 4 px per unit) -> 64 px sprite. Snap every pixel to the palette,
4x4 blocks (opaque when >= 9 of 16 pixels are), most common colour per block, then a
selective outline: silhouette pixels take the deep tone of their own ramp.
Gates: alpha 0/255, colours <= 32, isolated <= 18%, one piece, feet on one row.
Run: python3 -I convert.py <name>  -> sprites/<name>_<view>_1x.png, sheets"""
import os, sys
import numpy as np
from PIL import Image
from scipy import ndimage
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from palette import RAMPS, FLATS
VIEWS = ['front', 'left', 'back', 'right']
CONFIG = dict(block=4, min_opaque=9, max_colours=32, max_isolated=18.0, flat_outline='#1E1714')
RIM = dict(clinger='#C9D5D7')   # pale rim on the lit (top/left) edge for dark Mirror figures

def hx(h): h = h.lstrip('#'); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))
PAL = []; DEEP = {}
for ramp in RAMPS.values():
    for c in ramp: PAL.append(hx(c)); DEEP.setdefault(hx(c), hx(ramp[3]))
for c in FLATS: PAL.append(hx(c)); DEEP.setdefault(hx(c), hx(CONFIG['flat_outline']))
PAL = np.array(sorted(set(PAL)))

def convert(path, rim=None):
    a = np.asarray(Image.open(path).convert('RGBA')).astype(int)
    H, W = a.shape[:2]; B = CONFIG['block']
    rgb = a[..., :3].reshape(-1, 3)
    idx = np.argmin(((rgb[:, None, :] - PAL[None]) ** 2).sum(2), 1).reshape(H, W)
    op = a[..., 3] > 127
    out = np.zeros((H // B, W // B, 4), np.uint8)
    for by in range(H // B):
        for bx in range(W // B):
            m = op[by * B:(by + 1) * B, bx * B:(bx + 1) * B]
            if m.sum() < CONFIG['min_opaque']: continue
            ids = idx[by * B:(by + 1) * B, bx * B:(bx + 1) * B][m]
            out[by, bx] = (*PAL[np.bincount(ids).argmax()], 255)
    solid = out[..., 3] == 255
    pad = np.pad(solid, 1)
    edge = solid & ~(pad[:-2, 1:-1] & pad[2:, 1:-1] & pad[1:-1, :-2] & pad[1:-1, 2:])
    for y, x in zip(*np.nonzero(edge)):
        out[y, x, :3] = DEEP.get(tuple(int(v) for v in out[y, x, :3]), hx(CONFIG['flat_outline']))
    if rim:
        lit = edge & (~pad[:-2, 1:-1] | ~pad[1:-1, :-2])
        out[lit, :3] = hx(rim)
    return Image.fromarray(out, 'RGBA')

def gates(im):
    a = np.asarray(im); solid = a[..., 3] == 255; rgb = a[..., :3].astype(int)
    ys, xs = np.nonzero(solid)
    cols = len({tuple(p) for p in rgb[solid]})
    iso = tot = 0
    for y, x in zip(ys, xs):
        tot += 1
        same = any(0 <= y + dy < 64 and 0 <= x + dx < 64 and solid[y + dy, x + dx] and (rgb[y + dy, x + dx] == rgb[y, x]).all()
                   for dy in (-1, 0, 1) for dx in (-1, 0, 1) if dy or dx)
        iso += not same
    pieces = ndimage.label(solid, structure=np.ones((3, 3)))[1]
    r = dict(height=int(ys.max() - ys.min() + 1), top=int(ys.min()), bottom=int(ys.max()), colours=cols,
             isolated=round(100 * iso / tot, 1), pieces=int(pieces), alpha_ok=bool(np.isin(a[..., 3], [0, 255]).all()))
    fails = [k for k, ok in [('colours', cols <= CONFIG['max_colours']), ('isolated', r['isolated'] <= CONFIG['max_isolated']),
                             ('one piece', pieces == 1), ('alpha', r['alpha_ok']),
                             ('clear of frame edge', not (solid[0].any() or solid[:, 0].any() or solid[:, -1].any()))] if not ok]
    return r, fails

def main(name):
    out = os.path.join(HERE, 'sprites'); os.makedirs(out, exist_ok=True)
    sprites = []; bottoms = set()
    for v in VIEWS:
        im = convert(os.path.join(HERE, 'renders', f'{name}_{v}.png'), RIM.get(name)); sprites.append(im)
        for s in (1, 3, 8): im.resize((64 * s, 64 * s), Image.NEAREST).save(f'{out}/{name}_{v}_{s}x.png')
        r, fails = gates(im); bottoms.add(r['bottom'])
        print(f"{name:10s} {v:6s} {'PASS' if not fails else 'FAIL ' + ', '.join(fails)} {r}")
    print(f"{name:10s} feet on one row across views: {'PASS' if len(bottoms) == 1 else 'FAIL ' + str(bottoms)}")
    for s, bg in ((1, (30, 20, 24, 255)), (3, (30, 20, 24, 255)), (3, (17, 39, 43, 255))):
        sh = Image.new('RGBA', (4 * 64 * s, 64 * s), bg)
        for i, im in enumerate(sprites): sh.alpha_composite(im.resize((64 * s, 64 * s), Image.NEAREST), (i * 64 * s, 0))
        sh.save(f"{out}/{name}_views_{s}x{'_mirror' if bg[0] == 17 else ''}.png")

if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else 'clown')
