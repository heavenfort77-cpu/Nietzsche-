"""Fine scale search around a coarse minimum, then rebuild the native image
(median colour per block) and save it. Usage: grid_fine.py img lo hi out.png"""
import numpy as np, sys
from PIL import Image
TOL = 24
a = np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(int); H, W, _ = a.shape
def blocks(s, px, py):
    xs = np.floor((np.arange(W) - px) / s).astype(int); ys = np.floor((np.arange(H) - py) / s).astype(int)
    return xs - xs.min(), ys - ys.min()
def rebuild(s, px, py):
    xs, ys = blocks(s, px, py); nx, ny = xs.max() + 1, ys.max() + 1
    key = (ys[:, None] * nx + xs[None, :]).ravel(); flat = a.reshape(-1, 3)
    order = np.argsort(key, kind='stable'); ks = key[order]
    b = np.r_[0, np.nonzero(np.diff(ks))[0] + 1, len(ks)]
    small = np.zeros((ny * nx, 3), int)
    for i in range(len(b) - 1):
        small[ks[b[i]]] = np.median(flat[order[b[i]:b[i + 1]]], axis=0)
    small = small.reshape(ny, nx, 3)
    return (np.abs(small[ys][:, xs] - a).max(2) > TOL).mean(), small
lo, hi = float(sys.argv[2]), float(sys.argv[3])
best = min((rebuild(s, px, py)[0], s, px, py)
           for s in np.arange(lo, hi + 1e-9, 0.02)
           for px in np.arange(0, s, 0.5) for py in np.arange(0, s, 0.5))
m, small = rebuild(*best[1:])
print('best mismatch %.4f scale %.2f phase %.1f,%.1f native %dx%d' % (best[0], best[1], best[2], best[3], small.shape[1], small.shape[0]))
Image.fromarray(small.astype(np.uint8)).save(sys.argv[4])
