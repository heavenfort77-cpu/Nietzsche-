"""The OpenGame export (owner 3 Dec 22:13): the game as plain static files, as every CI smoke serves it, not the single-file pack.
OpenGame's packaging check fails the single file (bare-import: its import map is written at run time, so 'three' has no local path on disk).
Here the page keeps its own static import map ("three": "./lib/build/three.module.js") and every file it loads sits beside it.
The file set is the one tools/bundle_single.py packs (its DIRS, MODS, laugh.js, cue_model.html), so nothing is added or left out.
night1.html becomes index.html: a night change reloads the same address (runNext), never night1.html by name.

Usage: python3 tools/opengame_folder.py OUT_DIR   (needs web/step0/cube25d/setup.sh first for lib/ and assets/)
"""
import json, os, re, shutil, sys

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'web', 'step0')
OUT = sys.argv[1]
MANIFEST = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'release', 'opengame', 'opengame.json')
# the same lists as tools/bundle_single.py
DIRS = ['assets', 'cube25d', 'walk/plates', 'music', 'icons']
SKIP = ('.py', '.sh', '.cjs', '.blend')
LIBS = ['lib/build/three.module.js', 'lib/build/three.core.js', 'lib/examples/jsm/loaders/GLTFLoader.js', 'lib/examples/jsm/utils/BufferGeometryUtils.js',
        'lib/examples/jsm/utils/SkeletonUtils.js', 'lib/examples/jsm/loaders/KTX2Loader.js', 'lib/examples/jsm/utils/WorkerPool.js',
        'lib/examples/jsm/libs/ktx-parse.module.js', 'lib/examples/jsm/libs/zstddec.module.js', 'lib/examples/jsm/libs/meshopt_decoder.module.js',
        'lib/examples/jsm/math/ColorSpaces.js']
PAGES = {'night1.html': 'index.html', 'cue_model.html': 'cue_model.html', 'laugh.js': 'laugh.js'}

# session 69: the pictures' folder (icons) had been added to the pack and not here; a folder in one list only now stops the build
pack = re.search(r'^DIRS = (\[.*\])$', open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'bundle_single.py'), encoding='utf-8').read(), re.M)
if not pack or eval(pack[1]) != DIRS:
    raise SystemExit('DIRS differ from tools/bundle_single.py')
if os.path.exists(OUT):
    shutil.rmtree(OUT)
os.makedirs(OUT)
rels = []
for src, dst in PAGES.items():
    rels.append((src, dst))
rels += [(p, p) for p in LIBS]
for d in DIRS:
    for dp, _, fs in os.walk(os.path.join(ROOT, d)):
        for f in sorted(fs):
            if not f.endswith(SKIP):
                r = os.path.relpath(os.path.join(dp, f), ROOT).replace(os.sep, '/')
                rels.append((r, r))
for src, dst in rels:
    os.makedirs(os.path.dirname(os.path.join(OUT, dst)) or OUT, exist_ok=True)
    shutil.copyfile(os.path.join(ROOT, src), os.path.join(OUT, dst))
shutil.copyfile(MANIFEST, os.path.join(OUT, 'opengame.json'))

# every module a lib file imports by a relative path must be in the folder (the bundle's MODS were its closure)
for p in LIBS:
    s = open(os.path.join(OUT, p), encoding='utf-8').read()
    for m in re.findall(r"from '(\.{1,2}/[^']+)'", s):
        t = os.path.normpath(os.path.join(os.path.dirname(os.path.join(OUT, p)), m))
        if not os.path.exists(t):
            raise SystemExit(f'{p} imports {m}, not in the folder')
# no path may leave the folder or start at the site root (OpenGame packaging rules)
bad = []
for dp, _, fs in os.walk(OUT):
    for f in fs:
        if f.endswith(('.html', '.js', '.json', '.css')) and not f.endswith('.module.js') and 'lib' not in dp:
            s = open(os.path.join(dp, f), encoding='utf-8', errors='replace').read()
            bad += [(f, m) for m in re.findall(r'''(?:src|href)\s*=\s*["'](?:/[^/]|\.\./)[^"']*|fetch\(\s*["'](?:/[^/]|\.\./)[^"']*|["']\.\./[^"']+["']''', s)]
if bad:
    raise SystemExit(f'path leaves the folder: {bad[:5]}')
n = sum(len(fs) for _, _, fs in os.walk(OUT))
size = sum(os.path.getsize(os.path.join(dp, f)) for dp, _, fs in os.walk(OUT) for f in fs)
print(json.dumps({'out': OUT, 'files': n, 'bytes': size}))
