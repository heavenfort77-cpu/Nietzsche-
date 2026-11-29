"""The true ending's five figures for the game (session 58; owner 30 Nov 00:22: "yes" to the round-5 samples of philosophers.py).
The approved samples go into the game unchanged: the same build functions (philosophers.py, build.py, palette.py, untouched) make the same
primitives; this script only joins each figure into one mesh (one draw per material) and adds one shape key, "apart": the hands apart, the
arms of clap_arms turned out about the shoulder and the elbow. The sample's pose (palms meeting) is the base, so the approved figure is the
clap's closed frame; the page claps by the key's weight (N1.trueClap). No rig: the only motion in the ending is the clap.
Triangles are the sample's (43k to 71k; rule 36's 10-15k only with the owner's OK, requirement 4).
Outputs to OUT (default renders/s58_game/): true_<fig>.glb (uncompressed; the CI entry compresses them). Prints GAME lines read by
web/step0/art/s58_true_glb_ci.cjs. Run: python3 -I philosophers_game.py [OUT]"""
import math, os, sys
import bpy
from mathutils import Matrix, Vector
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import philosophers as P
import build

CONFIG = dict(
    # the clap's open frame: each forearm (elbow, forearm, sleeve, cuff, hand, fingers) turned out about the elbow, degrees about the vertical
    apart_fore=32.0,
    # and the whole arm below the shoulder (upper arm, elbow and all of the forearm) turned out about the shoulder, degrees
    apart_upper=8.0,
    # parts made outside clap_arms that hang from an arm and move with it (Kierkegaard's cane and knob, hung on his left forearm near the
    # elbow): (figure, x, y) of the part's centre in style units -> the left arm's upper group
    hung=[('kierkegaard', 9.2, -6.0)],
)

# ---------------------------------------------------------------- which part of clap_arms is which (recorded while it builds)
REC = []
def _rec(fn):
    def w(*a, **k):
        before = set(bpy.data.objects)
        r = fn(*a, **k)
        REC.append((fn.__name__, a[1], sorted(set(bpy.data.objects) - before, key=lambda o: o.name)))
        return r
    return w

_clap = P.clap_arms
def clap_arms(*a, **k):
    names = ('ell', 'cone', 'torus', 'capsule')
    keep = {n: getattr(P, n) for n in names}
    for n in names: setattr(P, n, _rec(keep[n]))
    try: _clap(*a, **k)
    finally:
        for n in names: setattr(P, n, keep[n])
P.clap_arms = clap_arms

def arm_groups():
    """From the recorded calls: per side s (+1 his left, -x is his right), its shoulder pivot, elbow pivot, upper group and forearm group.
    clap_arms makes per side, in order: shoulder (ell), upper arm (cone), elbow (ell), forearm (cone), [sleeve (ell)], [cuff (torus)],
    hand (ell); then the fingers (capsule) on the meeting line, kept with the left hand."""
    G = {s: dict(pivot_u=None, pivot_f=None, upper=[], fore=[]) for s in (-1, 1)}
    seen = {-1: 0, 1: 0}
    for name, loc, objs in REC:
        if name == 'capsule':
            G[1]['fore'] += objs; continue
        s = 1 if loc[0] > 0 else -1
        i = seen[s]; seen[s] += 1
        if i == 0: continue                                  # the shoulder stays where it is
        if i == 1: G[s]['pivot_u'] = Vector(loc); G[s]['upper'] += objs
        elif i == 2: G[s]['upper'] += objs
        else:
            if i == 3: G[s]['pivot_f'] = Vector(loc)
            G[s]['fore'] += objs
    for s in (-1, 1): assert G[s]['pivot_u'] is not None and G[s]['pivot_f'] is not None, 'clap_arms order changed'
    return G

def rot_about(p, deg):
    return Matrix.Translation(p) @ Matrix.Rotation(math.radians(deg), 4, 'Z') @ Matrix.Translation(-p)

def tris(objs):
    n = 0
    for o in objs:
        o.data.calc_loop_triangles(); n += len(o.data.loop_triangles)
    return n

def make(name, out):
    P.fresh(); REC.clear()
    root = P.build_into(name, 0)
    bpy.context.view_layer.update()
    meshes = [o for o in bpy.data.objects if o.type == 'MESH']
    t0 = tris(meshes)
    G = arm_groups()
    for fig, x, y in CONFIG['hung']:
        if fig != name: continue
        G[1]['upper'] += [o for o in meshes if abs(o.location.x - x) < 0.01 and abs(o.location.y - y) < 0.01]
    # the open frame: forearm turned at the elbow, then the whole arm at the shoulder (his left +, his right mirrored)
    M = {}
    for s in (-1, 1):
        mu = rot_about(G[s]['pivot_u'], s * CONFIG['apart_upper'])
        mf = mu @ rot_about(G[s]['pivot_f'], s * CONFIG['apart_fore'])
        for o in G[s]['upper']: M[o] = mu
        for o in G[s]['fore']: M[o] = mf
    lo = Vector((1e9, 1e9, 1e9)); hi = -lo
    moved = 0
    for o in meshes:
        mw = o.matrix_world.copy()
        o.parent = None
        o.data.transform(mw); o.matrix_world = Matrix.Identity(4)
        for v in o.data.vertices: lo = Vector(map(min, lo, v.co)); hi = Vector(map(max, hi, v.co))
        o.shape_key_add(name='Basis', from_mix=False)
        k = o.shape_key_add(name='apart', from_mix=False)
        if o in M:
            for d in k.data: d.co = M[o] @ d.co
            moved += len(k.data)
    bpy.data.objects.remove(root)
    a = meshes[0]
    for o in bpy.data.objects: o.select_set(o in meshes)
    bpy.context.view_layer.objects.active = a
    with bpy.context.temp_override(active_object=a, object=a, selected_objects=meshes, selected_editable_objects=meshes):
        bpy.ops.object.join()
    a.name = a.data.name = 'true_' + name
    t1 = tris([a])
    mats = sorted({m.name for m in a.data.materials})
    keys = [k.name for k in a.data.shape_keys.key_blocks]
    path = os.path.join(out, f'true_{name}.glb')
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_morph=True, export_morph_normal=True,
                              export_animations=False, export_yup=True)
    print(f'GAME {name} tris {t0} joined {t1} verts {len(a.data.vertices)} moved {moved} mats {len(mats)} keys {",".join(keys)} '
          f'h {hi.z - lo.z:.2f} units arms {len(G[-1]["upper"]) + len(G[-1]["fore"])}+{len(G[1]["upper"]) + len(G[1]["fore"])} parts '
          f'names {"|".join(mats)}')

def main(out):
    os.makedirs(out, exist_ok=True)
    for name in P.FIGS: make(name, out)
    print('EXPORTED all')

if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, 'renders', 's58_game'))
