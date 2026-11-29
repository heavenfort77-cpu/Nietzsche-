"""Recover a pixel-art grid: for each scale and phase, rebuild the image from the
median colour of each block and count pixels that differ by more than TOL.
Fewest mismatches = best grid. Works on fractional scales too (blocks by rounding)."""
import numpy as np, sys
from PIL import Image
TOL = 24
a = np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(int)
H, W, _ = a.shape
def score(s, px, py):
    xs = np.floor((np.arange(W) - px) / s).astype(int); ys = np.floor((np.arange(H) - py) / s).astype(int)
    xs -= xs.min(); ys -= ys.min()
    key = ys[:, None] * (xs.max() + 1) + xs[None, :]
    flat = a.reshape(-1, 3); k = key.ravel()
    order = np.argsort(k, kind='stable'); ks = k[order]
    bounds = np.r_[0, np.nonzero(np.diff(ks))[0] + 1, len(ks)]
    rec = np.empty_like(flat)
    for i in range(len(bounds) - 1):
        idx = order[bounds[i]:bounds[i + 1]]
        rec[idx] = np.median(flat[idx], axis=0)
    return (np.abs(rec - flat).max(1) > TOL).mean()
res = []
for s in np.arange(2.0, 9.01, 0.25):
    best = min((score(s, px, py), px, py) for px in np.arange(0, s, max(s / 4, .5)) for py in np.arange(0, s, max(s / 4, .5)))
    res.append((best[0], s, best[1], best[2]))
for r in sorted(res, key=lambda r: r[1]): print('mismatch %.3f  scale %.2f  phase %.2f,%.2f' % r)
print('mismatch at scale 1 (identity) = 0 by definition; compare neighbours of the best scale above')
