"""The other Mirror props (session 68; owner 10 Dec 08:24 "yes and interesting" to the prop, 09:10 "The rope: yes"): the broom (sweep), the pace stick
(drill) and the bowler (trade) on the Mirror World's floor. Samples APPROVED (owner 10 Dec 09:32: "yes"); in the game through props_game.py.
Original props in the approved Clown and the Mirror style: build.py's toon emission ramps (palette.py), light and bands, unchanged.
All three lie inside the 0.55 m floor ring: what trips him is what he sees.
Broom: crimson handle with gold bands (the colour of the one he sweeps with), straw head worn down on one side, crimson stitching.
Pace stick: a drill sergeant's, two wooden legs on a brass hinge, fallen open like dividers.
Bowler: his hat as the act leaves it, brim down and tipped, one side of the crown knocked in, a crimson band so it shows on the dark floor.
Outputs (to OUT, default renders/s68_props/; the sent ones are in samples/s68_props/): <prop>.glb, <prop>.blend, <prop>_close.png, and sheet.png: per prop the
clown at CONFIG play_h px, the box-and-shape prop left, the new one right, each in its floor ring (2x nearest), its close view below.
Prints PROP lines. Run: python3 -I mirror_props.py [OUT]"""
import math, os, sys
import bpy
from mathutils import Matrix, Vector
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import build, rope_prop
from build import toon, cone, ell, cyl
from rope_prop import tube, ring, build_into, shoot

CONFIG = dict(
    # style units per metre; the floor ring's radius in units (0.55 m)
    upm=33.35, ring_u=18.34,
    # the clown's height on screen in the Mirror arena, px; the Mirror camera's pitch, degrees; the Mirror backdrop (as rope_prop.py)
    play_h=211, pitch=20.5, bg='#11272B',
    # broom: handle radius, its two ends along x; bristles per layer, layers, half spread of the head (degrees), head length from the collar
    br_r=1.2, br_x=(-16.6, 2.6), br_n=11, br_layers=3, br_spread=27, br_len=12.8,
    # pace stick: hinge x, leg length, half opening (degrees), leg radius at the hinge and at the tip
    ps_x=-15.6, ps_len=32.0, ps_open=12.5, ps_r=(1.45, 1.05),
    # bowler: size against the clown's own (the prototype's is 1.15); how far it tips (degrees); the dent's plane, units from the crown's middle (less = deeper)
    bw_k=1.3, bw_roll=9, bw_dent=4.0,
)

def mesh(name, verts, faces, mat):
    me = bpy.data.meshes.new(name); me.from_pydata(verts, [], faces); me.update()
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    return build._finish(o, mat)

def rings_to_mesh(name, rows, mat):
    """Quads between rows of points; every row is a closed loop of the same length."""
    n = len(rows[0]); v = [p for r in rows for p in r]
    f = [(i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k) for i in range(len(rows) - 1) for k in range(n)]
    return mesh(name, v, f, mat)

def bend(a, b, sag, n=7):
    return [a.lerp(b, i / (n - 1)) + Vector((0, 0, sag * math.sin(math.pi * i / (n - 1)))) for i in range(n)]

# ---------------------------------------------------------------- the props
def broom():
    C = CONFIG; r = C['br_r']; x0, x1 = C['br_x']; z = 2.75
    a, b = Vector((x0, 0, r + 0.1)), Vector((x1, 0, z))
    cone(toon('CRIMSON'), a, b, r, r)
    at = lambda t: a.lerp(b, t)
    ell(toon('GOLD'), a, (1.2, 1.55, 1.55))
    for t in (0.09, 0.5, 0.93): cone(toon('GOLD'), at(t - 0.022), at(t + 0.022), r + 0.32, r + 0.32)
    # the collar: wound twine from the handle to the head
    c0, c1 = Vector((x1 - 0.8, 0, z)), Vector((x1 + 3.0, 0, z))
    cone(toon('CRIMSON'), c0, c1, r + 0.4, 2.5)
    tw = [Vector((c0.x + 3.8 * i / 90, (r + 0.65 + 1.0 * i / 90) * math.cos(i * 0.5), z + (r + 0.65 + 0.75 * i / 90) * math.sin(i * 0.5))) for i in range(91)]
    tube(toon('CRIMSON'), tw, 0.42, 6)
    # the head: layers of straw fanned flat; one side worn short
    rnd = lambda i: (math.sin(i * 12.9898) * 43758.5453) % 1.0
    for ly in range(C['br_layers']):
        zt = (0.95, 2.2, 3.35)[ly]; n = C['br_n'] - (ly == 2) * 2; sp = C['br_spread'] * (1.0, 1.0, 0.8)[ly]
        for i in range(n):
            u = -1 + 2 * (i + 0.5 * (ly % 2) * 0.6) / (n - 1); u = max(-1, min(1, u)); k = ly * 20 + i
            ang = math.radians(sp * u + (rnd(k) - 0.5) * 3)
            L = C['br_len'] * (1.0 - 0.26 * (0.5 + 0.5 * u) ** 1.6) * (0.95 + 0.08 * rnd(k + 7))
            s = Vector((c1.x - 1.2, 1.9 * u, z + (zt - 2.1) * 0.45 - 0.3)); e = s + Vector((math.cos(ang) * L, math.sin(ang) * L, 0)); e.z = zt
            m = toon('GOLD' if (i + ly) % 3 == 0 else 'OCHRE')
            tube(m, bend(s, e, 0.25), 0.82, 6)
    # stitching: two rows of crimson thread across the straw, over the top and under
    for d in (3.4, 6.6):
        half = 1.9 + d * math.tan(math.radians(C['br_spread'])) + 0.5; x = c1.x - 1.2 + d; row = []
        top = 1.9 + 2.1 * (d / C['br_len']) + 0.9
        for i in range(49):
            t = 2 * math.pi * i / 48; row.append(Vector((x - 0.9 * (math.cos(t) ** 2) * (d / 6), half * math.cos(t), 2.1 + (top - 2.1 + 0.95) * math.sin(t) * (1 if math.sin(t) > 0 else 0.5))))
        tube(toon('CRIMSON'), row, 0.45, 6)

def pace_stick(shut=False):
    """shut: the same stick with its legs folded together, as he carries it in the drill act (no stay, the legs side by side)."""
    C = CONFIG; hx, L = C['ps_x'], C['ps_len']; r0, r1 = C['ps_r']; z = 1.7
    for s in (-1, 1):
        a = 0.0 if shut else math.radians(C['ps_open'] * s); d = Vector((math.cos(a), math.sin(a), 0)); h = Vector((hx, 0, z)) + Vector((0, (1.35 if shut else 1.0) * s, 0))
        p = lambda t: h + d * (L * t) - Vector((0, 0, 0.45 * t))
        cone(toon('SHOE'), p(0.0), p(0.93), r0, r1)
        # brass: the cheek at the hinge, two bands, the shod tip
        cone(toon('GOLD'), p(0.0), p(0.12), r0 + 0.45, r0 + 0.3)
        for t in (0.36, 0.66): cone(toon('GOLD'), p(t - 0.016), p(t + 0.016), r0 + 0.25, r0 + 0.25)
        cone(toon('GOLD'), p(0.86), p(0.99), r1 + 0.32, 0.5); ell(toon('GOLD'), p(0.86), (r1 + 0.32,) * 3)
    # the hinge: a brass drum standing on the floor, its pin, the round head he holds
    cyl(toon('GOLD'), (hx, 0, 1.75), 2.5, 3.3)
    ell(toon('GOLD'), (hx, 0, 3.4), (2.1, 2.1, 0.7)); ell(toon('SHOE'), (hx, 0, 3.95), (0.95, 0.95, 0.5))
    cone(toon('GOLD'), (hx, 0, 1.7), (hx - 1.6, 0, 1.7), 1.2, 0.9); ell(toon('GOLD'), (hx - 1.3, 0, 1.75), (1.2, 1.55, 1.55))
    if shut: return
    # the brass stay that holds the legs apart
    t = 0.5; w = 1.0 + L * t * math.sin(math.radians(C['ps_open'])); x = hx + L * t * math.cos(math.radians(C['ps_open']))
    cone(toon('GOLD'), (x, -w, z - 0.2), (x, w, z - 0.2), 0.55, 0.55)

def bowler():
    C = CONFIG; k = C["bw_k"]; n = 96
    # the hat upright round z, brim at z = 0: (radius, z) of the outside, bottom to top
    prof = [(6.45, 0.35), (6.5, 1.2), (6.5, 2.4), (6.45, 3.6), (6.2, 4.9), (5.6, 6.1), (4.6, 7.0), (3.2, 7.6), (1.6, 7.9), (0.02, 8.0)]
    fine = []
    for (r0, z0), (r1, z1) in zip(prof, prof[1:]):
        for j in range(4): fine.append((r0 + (r1 - r0) * j / 4, z0 + (z1 - z0) * j / 4))
    fine.append(prof[-1])
    roll = math.radians(C['bw_roll']); dn = Vector((0.72, -0.35, 0.6)).normalized()
    def put(p, out=True):
        # the dent: the part of the crown beyond a slanted plane is pushed through to the other side of it, as a dented ball goes
        h = (p - Vector((0, 0, 2))).dot(dn) - C['bw_dent']
        return (p - dn * (1.85 * h) if h > 0 and p.z > 2.6 else p) * k
    def loop(r, z, f=lambda t: (0, 0)):
        row = []
        for i in range(n):
            t = 2 * math.pi * i / n; dr, dz = f(t); row.append(put(Vector(((r + dr) * math.cos(t), (r + dr) * math.sin(t) * 0.93, z + dz))))
        return row
    objs = [rings_to_mesh('crown', [loop(r, z) for r, z in fine], toon('HAT'))]
    # the band round the crown
    objs.append(rings_to_mesh('band', [loop(6.5, 0.5), loop(6.95, 0.7), loop(6.95, 2.3), loop(6.5, 2.5)], toon('CRIMSON')))
    # the brim: thick, rolled up at the sides, one edge knocked down
    curl = lambda g: (lambda t: (0, g * (1.5 * abs(math.sin(t)) ** 2 - 0.5 * max(0, math.cos(t - 0.5)) ** 3)))
    br = [(6.2, 0.45, 0), (7.6, 0.5, 0.15), (9.0, 0.75, 0.6), (9.6, 1.0, 0.95), (9.75, 0.6, 1.0), (9.55, 0.2, 0.95), (8.9, -0.1, 0.6), (7.6, -0.4, 0.15), (6.2, -0.35, 0)]
    objs.append(rings_to_mesh('brim', [loop(r, z, curl(g)) for r, z, g in br], toon('HAT')))
    M = Matrix.Rotation(roll, 4, 'Y')
    for o in objs: o.data.transform(M)
    lo = min(v.co.z for o in objs for v in o.data.vertices)
    xs = [v.co.x for o in objs for v in o.data.vertices]; mid = (min(xs) + max(xs)) / 2
    for o in objs: o.data.transform(Matrix.Translation((-mid, 0, -lo)))

# ---------------------------------------------------------------- the prototype's shapes, as night1.html buildProp
def slab(mat, loc, size):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc); o = bpy.context.active_object; o.scale = size
    build._finish(o, mat)
    for p in o.data.polygons: p.use_smooth = False

def box_broom():
    m = CONFIG['upm']; w = toon('WARM_WHITE')
    cone(w, ((-0.3 - 0.375) * m, 0, 0.08 * m), ((-0.3 + 0.875) * m, 0, 0.08 * m), 0.035 * m, 0.035 * m); slab(w, (0.6 * m, 0, 0.08 * m), (0.2 * m, 0.12 * m, 0.5 * m))

def box_pace():
    m = CONFIG['upm']; slab(toon('GOLD'), (0, 0, 0.04 * m), (1.1 * m, 0.06 * m, 0.06 * m)); slab(toon('GOLD'), (0.5 * m, 0, 0.05 * m), (0.1 * m,) * 3)

def box_bowler():
    k = 1.15; cyl(toon('HAT'), (0, 0, 1.3), 9.4 * k, k)
    ell(toon('HAT'), (0, 0, 1.3 + 1.32 * k), (6.1 * k, 5.6 * k, 1.82 * k), rot=(0, 18, 0))

PROPS = [('broom', broom, box_broom), ('pace_stick', pace_stick, box_pace), ('bowler', bowler, box_bowler)]

def one(name, fn, box, out):
    from PIL import Image
    C = CONFIG
    build.reset(); build._mats.clear(); root = build_into([fn], 0); bpy.context.view_layer.update()
    ms = [o for o in bpy.data.objects if o.type == 'MESH']; tris = 0
    for o in ms: o.data.calc_loop_triangles(); tris += len(o.data.loop_triangles)
    co = [o.matrix_world @ v.co for o in ms for v in o.data.vertices]
    size = [round((max(c[k] for c in co) - min(c[k] for c in co)) / C['upm'], 2) for k in range(3)]
    far = max(math.hypot(c.x, c.y) for c in co) / C['upm']; low = min(c.z for c in co) / C['upm']
    mats = sorted({o.data.materials[0].name for o in ms}); ok = far <= 0.55 and tris <= 15000 and low > -0.02
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(out, name + '.blend'))
    bpy.ops.export_scene.gltf(filepath=os.path.join(out, name + '.glb'), export_format='GLB')
    print(f"PROP {name} tris {tris} size m {size} farthest {far:.2f} m lowest {low:.3f} m draws {len(mats)} {mats} {'PASS' if ok else 'FAIL'}")
    root.rotation_euler = (math.radians(C['pitch']), 0, math.radians(-25)); root.rotation_mode = 'XYZ'
    # turned on the floor first, then tipped to the camera
    root.rotation_euler = (Matrix.Rotation(math.radians(C['pitch']), 4, 'X') @ Matrix.Rotation(math.radians(-25), 4, 'Z')).to_euler()
    shoot(os.path.join(out, name + '_close.png'), 44, 22, 24, 3)
    root.location.x = 34; build.ROOT = root; ring()
    build_into([box, ring], -34, C['pitch']); build_into([build.clown], 0, C['pitch'])
    raw = os.path.join(out, 'raw.png'); shoot(raw, 124, 76, 12, 25)
    im = Image.open(raw).convert('RGBA'); al = im.split()[3]
    col = al.crop((int(62 * 12 - 12 * 8), 0, int(62 * 12 + 12 * 8), im.height)).getbbox(); k = C['play_h'] / (col[3] - col[1])
    ink = tuple(int(C['bg'][i:i + 2], 16) for i in (1, 3, 5)) + (255,)
    bg = Image.new('RGBA', im.size, ink); bg.alpha_composite(im)
    small = bg.resize((round(im.width * k), round(im.height * k)), Image.BOX).convert('RGB'); os.remove(raw)
    c = Image.open(os.path.join(out, name + '_close.png')).convert('RGBA'); cb = Image.new('RGBA', c.size, ink); cb.alpha_composite(c)
    cb.convert('RGB').save(os.path.join(out, name + '_close.png'))
    return small, cb.convert('RGB')

def main(out):
    from PIL import Image
    os.makedirs(out, exist_ok=True); rows = []
    for p in PROPS:
        small, close = one(*p, out); play = small.resize((small.width * 2, small.height * 2), Image.NEAREST)
        rows += [play, close.resize((play.width, round(close.height * play.width / close.width)), Image.LANCZOS)]
    sheet = Image.new('RGB', (rows[0].width, sum(r.height for r in rows) + 8 * (len(rows) - 1)), '#000000'); y = 0
    for r in rows: sheet.paste(r, (0, y)); y += r.height + 8
    sheet.save(os.path.join(out, 'sheet.png')); print('SHEET', sheet.size)

if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, 'renders', 's68_props'))
