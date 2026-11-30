"""The four Mirror World figures for the game (session 59; owner 30 Nov 08:16: "yes and the swap is the next batch", to the s56 samples).
The approved samples go into the game unchanged: mirror_figures.py, build.py and palette.py (untouched) make the same primitives; this
script only joins each figure into one mesh (one draw per material) and puts the two parts the game moves on their own pivot nodes:
  - the Weigher's needle (its one CRIMSON part) on node "needle" at the pupil, tilted with the dial, so the page turns it about the dial's
    facing (rotation.y); its geometry is turned to the page's zero (straight down the face), the sample's rest angle printed as a_rest;
  - the Neighbour's hammer arm (upper arm, elbow, forearm, handle, head, fist) on node "arm" at the shoulder, so the page raises it
    (rotation.x), as the box figure's arm group.
The Double keeps the sample's mirror (node "fig" at scale x -1; three.js flips the winding for a negative scale).
Triangles are the samples' (35k to 75k; rule 36's 10-15k only with the owner's OK, requirement 4).
Outputs to OUT (default renders/s59_game/): mw_<fig>.glb (uncompressed; the CI entry compresses them). Prints GAME lines read by
web/step0/art/s59_mirror_glb_ci.cjs. Run: python3 -I mirror_figures_game.py [OUT]"""
import math, os, sys
import bpy
from mathutils import Matrix, Vector
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import mirror_figures as M

CONFIG = dict(
    # the Neighbour's hammer arm: (call, first point in style units) of each part neighbour() makes for it, his left side (screen right)
    arm_calls=[('cone', (8.4, 0, 41.2)), ('ell', (10.4, 0.6, 32.0)), ('cone', (10.4, 0.6, 32.0)), ('cone', (10.9, -0.2, 25.0)),
               ('cyl', (11.2, -0.6, 8.6)), ('ell', (10.9, 0.0, 23.0))],
    # its pivot, the shoulder end of the upper arm (style units)
    arm_pivot=(8.4, 0.0, 41.2),
    # the Weigher's dial tilt toward him, degrees (mirror_figures.weigher TH)
    dial_tilt=50.0,
    # the parts of the needle: the one call with this ramp in weigher()
    needle_ramp='CRIMSON',
)

# ---------------------------------------------------------------- which parts each call made (recorded while it builds)
REC = []
def _rec(fn):
    def w(*a, **k):
        before = set(bpy.data.objects)
        r = fn(*a, **k)
        mat = a[0].name if a and hasattr(a[0], 'name') else ''
        REC.append((fn.__name__, tuple(a[1]) if len(a) > 1 and not isinstance(a[1], list) else None, mat,
                    sorted(set(bpy.data.objects) - before, key=lambda o: o.name), a))
        return r
    return w
for _n in ('ell', 'cone', 'cyl', 'torus', 'capsule', 'arc'):
    setattr(M, _n, _rec(getattr(M, _n)))

def tris(objs):
    n = 0
    for o in objs:
        o.data.calc_loop_triangles(); n += len(o.data.loop_triangles)
    return n

def close(p, q, eps=1e-4): return all(abs(a - b) < eps for a, b in zip(p, q))

def join(objs, name):
    a = objs[0]
    for o in bpy.data.objects: o.select_set(o in objs)
    bpy.context.view_layer.objects.active = a
    if len(objs) > 1:
        with bpy.context.temp_override(active_object=a, object=a, selected_objects=objs, selected_editable_objects=objs):
            bpy.ops.object.join()
    a.name = a.data.name = name
    return a

def bbox(objs):
    lo = Vector((1e9, 1e9, 1e9)); hi = -lo
    for o in objs:
        mw = o.matrix_world
        for v in o.data.vertices:
            p = mw @ v.co; lo = Vector(map(min, lo, p)); hi = Vector(map(max, hi, p))
    return lo, hi

def empty(name, parent=None):
    e = bpy.data.objects.new(name, None); bpy.context.scene.collection.objects.link(e)
    if parent: e.parent = parent
    return e

def make(name, out):
    M.fresh(); REC.clear()
    root = M.build_into(name, 0)
    mirror = root.scale.x < 0
    bpy.context.view_layer.update()
    meshes = [o for o in bpy.data.objects if o.type == 'MESH']
    t0 = tris(meshes)
    # bake each part in the figure's own frame (the root's mirror is kept apart, on node "fig")
    rinv = root.matrix_world.inverted()
    for o in meshes:
        L = rinv @ o.matrix_world
        o.parent = None; o.data.transform(L); o.matrix_world = Matrix.Identity(4)
    bpy.data.objects.remove(root)
    lo0, hi0 = bbox(meshes)
    moving, pivot, prot, rest, note = [], None, Matrix.Identity(4), 0.0, ''
    if name == 'neighbour':
        for call, p in CONFIG['arm_calls']:
            hit = [r for r in REC if r[0] == call and r[1] is not None and close(r[1], p) and not any(o in moving for o in r[3])]
            assert hit, f'arm part {call} {p} not found (neighbour() changed)'
            moving += hit[0][3]
        pivot = Vector(CONFIG['arm_pivot'])
        note = f'arm parts {len(moving)}'
    if name == 'weigher':
        hit = [r for r in REC if r[2] == CONFIG['needle_ramp']]
        assert len(hit) == 1 and hit[0][0] == 'cone', f'needle: {len(hit)} {CONFIG["needle_ramp"]} calls (weigher() changed)'
        p1, p2 = Vector(hit[0][4][1]), Vector(hit[0][4][2])
        moving += hit[0][3]
        t = math.radians(CONFIG['dial_tilt'])
        pivot, prot = p1, Matrix.Rotation(t, 4, 'X')
        # the needle's rest direction in the pivot's frame (x across the dial, y up its face); the page's zero is straight down the face (-y)
        d = prot.inverted() @ (p2 - p1)
        rest = math.atan2(d.x, -d.y)
        note = f'a_rest {rest:.4f} rad normal_off {abs(d.z):.4f}'
    body = join([o for o in meshes if o not in moving], 'mw_' + name)
    fig = empty('fig'); fig.scale = (-1 if mirror else 1, 1, 1)
    body.parent = fig
    part = None
    if moving:
        part = join(moving, ('needle' if name == 'weigher' else 'arm') + '_mesh')
        pv = empty('needle' if name == 'weigher' else 'arm', fig)
        pv.matrix_basis = Matrix.Translation(pivot) @ prot
        # the part's vertices in the pivot's frame, turned to the page's zero (the needle turns about the pivot's z, Blender; y in three)
        part.data.transform(Matrix.Rotation(-rest, 4, 'Z') @ pv.matrix_basis.inverted())
        part.parent = pv; part.matrix_basis = Matrix.Identity(4)
    bpy.context.view_layer.update()
    # proof the swap moved nothing: put the needle back at its rest angle and compare the figure's bounds with the sample's
    if name == 'weigher':
        pv = part.parent; pv.matrix_basis = pv.matrix_basis @ Matrix.Rotation(rest, 4, 'Z'); bpy.context.view_layer.update()
    # the sample's bounds were taken in the figure's own (unmirrored) frame, so compare with "fig" at scale 1
    fig.scale = (1, 1, 1); bpy.context.view_layer.update()
    lo1, hi1 = bbox([o for o in (body, part) if o])
    fig.scale = (-1 if mirror else 1, 1, 1)
    if name == 'weigher':
        pv = part.parent; pv.matrix_basis = pv.matrix_basis @ Matrix.Rotation(-rest, 4, 'Z')
    bpy.context.view_layer.update()
    drift = max(max(abs(a - b) for a, b in zip(lo0, lo1)), max(abs(a - b) for a, b in zip(hi0, hi1)))
    objs = [fig, body] + ([part.parent, part] if part else [])
    t1 = tris([o for o in (body, part) if o])
    mats = sorted({m.name for o in (body, part) if o for m in o.data.materials})
    for o in bpy.data.objects: o.select_set(o in objs)
    path = os.path.join(out, f'mw_{name}.glb')
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_animations=False, export_yup=True)
    print(f'GAME {name} tris {t0} joined {t1} moving {tris([part]) if part else 0} mirror {int(mirror)} drift {drift:.4f} '
          f'h {hi0.z - lo0.z:.2f} units mats {len(mats)} {note} names {"|".join(mats)}')

def main(out):
    os.makedirs(out, exist_ok=True)
    for name in M.FIGS: make(name, out)
    print('EXPORTED all')

if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, 'renders', 's59_game'))
