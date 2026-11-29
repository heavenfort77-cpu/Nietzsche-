"""Measure palette, value and colour temperature of each reference crop.
Inputs: crops.py (CROPS) + refs/*.jpg. Output: out/measure.json, out/palettes.png.
All values come from phone screenshots (JPEG, display-resampled): approximate."""
import json, sys
import numpy as np
from PIL import Image, ImageDraw
from sklearn.cluster import KMeans
from skimage.color import rgb2lab, lab2lch
sys.path.insert(0, '/home/claude/clown-study')
from crops import CROPS

CONFIG = dict(k=8, seed=7, sample=40000, chroma_min=12)

def hexs(c): return '#%02X%02X%02X' % tuple(int(round(v)) for v in c)

def rel_lum(rgb):
    c = rgb / 255.0
    c = np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
    return 0.2126 * c[..., 0] + 0.7152 * c[..., 1] + 0.0722 * c[..., 2]

def measure(img):
    a = np.asarray(img).reshape(-1, 3).astype(float)
    rng = np.random.default_rng(CONFIG['seed'])
    s = a[rng.choice(len(a), min(CONFIG['sample'], len(a)), replace=False)]
    lab = rgb2lab((s / 255.0).reshape(-1, 1, 3)).reshape(-1, 3)
    lch = lab2lch(lab.reshape(-1, 1, 3)).reshape(-1, 3)
    L, C, H = lch[:, 0], lch[:, 1], np.degrees(lch[:, 2])
    chromatic = C > CONFIG['chroma_min']
    warm = chromatic & ((H < 100) | (H > 330))
    cool = chromatic & (H > 150) & (H < 300)
    km = KMeans(CONFIG['k'], n_init=4, random_state=CONFIG['seed']).fit(s)
    counts = np.bincount(km.labels_, minlength=CONFIG['k'])
    order = np.argsort(-counts)
    pal = [(hexs(km.cluster_centers_[i]), round(100 * counts[i] / len(s), 1),
            round(float(rgb2lab((km.cluster_centers_[i] / 255).reshape(1, 1, 3))[0, 0, 0]), 1))
           for i in order]
    lum = rel_lum(s)
    p5, p95 = np.percentile(lum, 5), np.percentile(lum, 95)
    return dict(
        size=img.size,
        L_p5=round(float(np.percentile(L, 5)), 1), L_p50=round(float(np.percentile(L, 50)), 1),
        L_p95=round(float(np.percentile(L, 95)), 1),
        contrast_p95_p5=round(float((p95 + .05) / (p5 + .05)), 2),
        chroma_median=round(float(np.median(C)), 1),
        pct_chromatic=round(100 * chromatic.mean(), 1),
        pct_warm=round(100 * warm.mean(), 1), pct_cool=round(100 * cool.mean(), 1),
        palette=pal)

res = {}
for k, (f, b) in CROPS.items():
    res[k] = measure(Image.open('refs/' + f).convert('RGB').crop(b))
json.dump(res, open('out/measure.json', 'w'), indent=1)

# swatch sheet
rows = len(res); sw = 60
sheet = Image.new('RGB', (230 + 8 * sw, rows * sw), (40, 40, 40))
d = ImageDraw.Draw(sheet)
for r, (k, m) in enumerate(res.items()):
    d.text((6, r * sw + 22), k, fill=(230, 230, 230))
    for i, (h, pct, l) in enumerate(m['palette']):
        x = 230 + i * sw
        d.rectangle([x, r * sw, x + sw - 2, r * sw + sw - 2], fill=h)
        d.text((x + 3, r * sw + 44), f'{pct}%', fill=(255, 255, 255) if l < 55 else (0, 0, 0))
sheet.save('out/palettes.png')
for k, m in res.items():
    print(k, {x: m[x] for x in m if x != 'palette'})
    print('   ', ' '.join(f'{h}({p}%,L{l})' for h, p, l in m['palette']))
