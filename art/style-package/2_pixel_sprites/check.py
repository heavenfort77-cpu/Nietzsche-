"""Pass/fail gates for each 1x sprite. Limits from the user's rules:
no semi-transparent pixels, isolated pixels <= 18%, colours <= 32,
feet on one row (all characters share the ground row), one connected piece,
nothing on the frame edge. Prints PASS/FAIL per gate and the values."""
import numpy as np
from PIL import Image
from scipy import ndimage

NAMES = ['clown', 'whiteface', 'performer', 'clinger']
LIMITS = dict(max_colours=32, max_isolated_pct=18.0, ground_row=62)

def check(name):
    a = np.asarray(Image.open(f'out/{name}_1x.png').convert('RGBA'))
    alpha = a[..., 3]
    solid = alpha == 255
    res = {}
    res['alpha only 0/255'] = bool(np.isin(alpha, [0, 255]).all())
    cols = {tuple(p) for p in a[solid][:, :3]}
    res['colours'] = len(cols)
    ys, xs = np.nonzero(solid)
    res['height px'] = int(ys.max() - ys.min() + 1)
    res['top row'] = int(ys.min()); res['bottom row'] = int(ys.max())
    res['centre x'] = round(float((xs.min() + xs.max()) / 2), 1)
    # isolated: a pixel whose 8 neighbours all differ in colour from it (inside the sprite)
    rgb = a[..., :3].astype(int); iso = 0; tot = 0
    for y, x in zip(ys, xs):
        tot += 1; same = False
        for dy in (-1, 0, 1):
            for dx in (-1, 0, 1):
                if dy == dx == 0: continue
                yy, xx = y + dy, x + dx
                if 0 <= yy < 64 and 0 <= xx < 64 and solid[yy, xx] and (rgb[yy, xx] == rgb[y, x]).all():
                    same = True
        iso += not same
    res['isolated %'] = round(100 * iso / tot, 1)
    lab, n = ndimage.label(solid, structure=np.ones((3, 3)))
    res['pieces'] = int(n)
    res['touches edge'] = bool(solid[0].any() or solid[-1].any() or solid[:, 0].any() or solid[:, -1].any())
    gates = {
        'alpha': res['alpha only 0/255'],
        'colours': res['colours'] <= LIMITS['max_colours'],
        'isolated': res['isolated %'] <= LIMITS['max_isolated_pct'],
        'feet on ground row': res['bottom row'] == LIMITS['ground_row'],
        'one piece': res['pieces'] == 1,
        'clear of edge': not res['touches edge'],
    }
    return res, gates

if __name__ == '__main__':
    for n in NAMES:
        res, gates = check(n)
        fails = [g for g, ok in gates.items() if not ok]
        print(f"{n:10s} {'PASS' if not fails else 'FAIL ' + ', '.join(fails)} | {res}")

def lum(c):
    c = np.asarray(c, float) / 255
    c = np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
    return 0.2126 * c[..., 0] + 0.7152 * c[..., 1] + 0.0722 * c[..., 2]

def edge_contrast(name, bg):
    """Share of silhouette-edge pixels where the edge pixel OR the pixel just inside it
    reaches 3:1 against the background (the 'rim or ink' rule)."""
    a = np.asarray(Image.open(f'out/{name}_1x.png').convert('RGBA')).astype(int)
    solid = a[..., 3] == 255; lb = lum(bg); ok = tot = 0
    for y, x in zip(*np.nonzero(solid)):
        nb = [(y + dy, x + dx) for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0))]
        if all(0 <= yy < 64 and 0 <= xx < 64 and solid[yy, xx] for yy, xx in nb): continue
        tot += 1
        cands = [a[y, x, :3]] + [a[yy, xx, :3] for yy, xx in nb if 0 <= yy < 64 and 0 <= xx < 64 and solid[yy, xx]]
        best = max((max(lum(c), lb) + .05) / (min(lum(c), lb) + .05) for c in cands)
        ok += best >= 3
    return round(100 * ok / tot, 1)

if __name__ == '__main__':
    for n in NAMES:
        print(f"{n:10s} edge >=3:1  stage bg {edge_contrast(n, (30, 20, 24))}%  Mirror bg {edge_contrast(n, (17, 39, 43))}%")
