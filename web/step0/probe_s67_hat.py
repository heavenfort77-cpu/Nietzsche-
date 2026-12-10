"""Session 67: does the act's hat cut take his bowler off? The body texture's colours above the cut line (vertices of the body over N1.hatCutU style
units, the clown's approved GLB), tested as the toon shader tests them: in linear light, since the page loads the map as sRGB and the GPU decodes it.
Usage: python3 web/step0/probe_s67_hat.py [night1.html]   (needs web/step0/cube25d/setup.sh first). Ends with RESULT s67 hat n of m pass."""
import io, json, os, re, struct, sys
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__))
page = open(sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, 'night1.html'), encoding='utf-8').read()
lim = float(re.search(r'uHatCut\.w > 0\.5 && vBind\.y > uHatCut\.x\) \{.*?< ([0-9.]+)\) discard', page, re.S).group(1))
cutU = float(re.search(r'hatCutU: ([0-9.]+)', page).group(1)); units = float(re.search(r'clownUnits: ([0-9.]+)', page).group(1))
b = open(os.path.join(HERE, 'assets', 'clown_v2.glb'), 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); bin_ = b[20 + n + 8:]
CT = {5126: ('f4', 4), 5123: ('u2', 2), 5125: ('u4', 4), 5121: ('u1', 1)}; NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}
def acc(i):
    a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; t, s = CT[a['componentType']]; c = NC[a['type']]; st = v.get('byteStride', s * c); o = v.get('byteOffset', 0) + a.get('byteOffset', 0)
    return np.array([np.frombuffer(bin_, t, c, o + k * st) for k in range(a['count'])]).reshape(a['count'], c)
P = [(m, p) for m in j['meshes'] for p in m['primitives'] if j['materials'][p['material']]['name'] != 'face'][0][1]
pos, uv, idx = acc(P['attributes']['POSITION']), acc(P['attributes']['TEXCOORD_0']), acc(P['indices']).reshape(-1, 3)
img = j['images'][j['textures'][j['materials'][P['material']]['pbrMetallicRoughness']['baseColorTexture']['index']]['source']]; v = j['bufferViews'][img['bufferView']]
tex = np.asarray(Image.open(io.BytesIO(bin_[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']])).convert('RGB')) / 255.0
y = pos[:, 1]; cut = cutU * (y.max() - y.min()) / units; tri = idx[(y[idx] > cut).all(1)]
u = uv[tri].mean(1); h, w = tex.shape[:2]; srgb = tex[np.clip((u[:, 1] * h).astype(int), 0, h - 1), np.clip((u[:, 0] * w).astype(int), 0, w - 1)]
c = np.where(srgb <= 0.04045, srgb / 12.92, ((srgb + 0.055) / 1.055) ** 2.4)
sat = lambda q: (q.max(1) - q.min(1)) / np.maximum(q.max(1), 1e-3)
# the bowler's own colours are the dull ones (under 0.38 as the file stores them); the rest up there is hair and skin
hat = sat(srgb) < 0.38; gone = sat(c) < lim; ok = 0
for good, name, info in ((hat.sum() > 20 and gone[hat].mean() > 0.97, 'the bowler above the brim line is taken off', f'{gone[hat].mean():.0%} of {hat.sum()} hat faces'),
                         ((not (~hat).any()) or gone[~hat].mean() < 0.03, 'his hair and skin stay', f'{0 if not (~hat).any() else gone[~hat].mean():.0%} of {(~hat).sum()} faces taken off')):
    ok += bool(good); print('PASS' if good else 'FAIL', name, '|', info, '| limit', lim)
print(f'RESULT s67 hat {ok} of 2 pass'); sys.exit(ok != 2)
