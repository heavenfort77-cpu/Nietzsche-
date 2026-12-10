"""The rope (session 67; owner 10 Dec 08:24, to "Does the prop make the Mirror World better to play?": "yes and interesting"): the fall act's prop on
the Mirror World's floor. One sample at play size for approval, NOT in the game (rule 4); the swap and the other four props come after his yes.
Original prop in the approved Clown and the Mirror style: build.py's toon emission ramps (palette.py), light and bands, unchanged.
A coil of thick circus rope, three strands laid together, dropped in a loose heap; one end runs out over the floor, bound in crimson and frayed.
It lies flat on purpose: no knot and no raised loop (it must not read as anything but a thing to trip over).
Outputs (to OUT, default renders/s67_rope/; the sent ones are in samples/s67_rope/): rope_close.png, play.png (the clown CONFIG play_h px, his height in the arena on a 1280x720 desk
screen, seen from the Mirror camera's pitch: the box-and-shape rope left, the new rope right, each in its floor ring), play_x3.png (3x nearest),
rope.blend, rope.glb. Prints ROPE lines. Run: python3 -I rope_prop.py [OUT]"""
import math, os, sys
import bpy
from mathutils import Vector
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import build
from build import toon, flat, cone, ell, torus

CONFIG = dict(
    # style units per metre (the clown 59.7 units = 1.79 m)
    upm=33.35,
    # the clown's height on screen in the Mirror arena, desk 1280x720, px (mirror_figures.py play_h)
    play_h=211,
    # the Mirror camera looks down this much, degrees: atan((5.6 - 0.9) / 12.6) from night1.html mwCamPos, mwLookH
    pitch=20.5,
    # the prop's floor ring: N1.prop.r 0.55 m and 0.07 m wide, N1.propRing colour at 0.55 over the Mirror backdrop #11272B
    ring_m=0.55, ring_w=0.07, ring_col='#8C8557', bg='#11272B',
    # coil: per turn (radius, height), units; sides of the heap bulge by wob
    turns=[(11.0, 2.05), (10.0, 2.2), (11.0, 4.5), (9.6, 5.2), (10.4, 7.3)], wob=0.7,
    # the loose end: degrees it runs on round the heap, units it opens outward
    tail_deg=62, tail_out=4.2,
    # rope: distance of each strand from the rope's middle, strand radius, units a full twist takes
    lay=1.0, strand=1.05, pitch_u=8.5,
    # strand ramps; path steps per twist; sides of a strand
    ramps=('OCHRE', 'OCHRE', 'GOLD'), steps=8, sides=6,
)

def smooth(t): return t * t * (3 - 2 * t)

def path():
    """The rope's middle line: the loose end out on the floor, then round and up the heap."""
    C = CONFIG; pts = []
    T = C['turns']; n = len(T) - 1
    for i in range(n * 72 + 1):
        k = i / 72; j = min(int(k), n - 1); t = smooth(k - j)
        r = T[j][0] + (T[j + 1][0] - T[j][0]) * t; z = T[j][1] + (T[j + 1][1] - T[j][1]) * t
        a = math.radians(-70) + 2 * math.pi * k
        r += C['wob'] * math.sin(2.0 * a + 1.7 * k); z += 0.35 * math.sin(3.0 * a + k) * min(1, k)
        pts.append(Vector((r * math.cos(a), r * math.sin(a), z)))
    # the loose end: the first turn carried on backward, opening outward, so it stays inside the floor ring (what trips him is what he sees)
    tail = []
    for i in range(1, 46):
        t = i / 45; a = math.radians(-70 - C['tail_deg'] * t); r = T[0][0] + C['tail_out'] * smooth(t) + C['wob'] * math.sin(2.0 * a) * (1 - t)
        tail.append(Vector((r * math.cos(a), r * math.sin(a), 2.05)))
    return list(reversed(tail)) + pts

def resample(pts, step):
    out = [pts[0]]; acc = 0.0
    for a, b in zip(pts, pts[1:]):
        L = (b - a).length
        while acc + L >= step:
            a = a + (b - a) * ((step - acc) / L); L = (b - a).length; acc = 0.0; out.append(a.copy())
            if L < 1e-9: break
        acc += L
    return out

def tube(mat, pts, r, sides):
    """A smooth tube along pts, its sides carried along without twisting, closed with a fan at each end."""
    verts, faces = [], []
    n = Vector((0, 0, 1))
    for i, p in enumerate(pts):
        d = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
        n = (n - d * n.dot(d)).normalized(); b = d.cross(n)
        for k in range(sides):
            a = 2 * math.pi * k / sides; verts.append(p + n * (r * math.cos(a)) + b * (r * math.sin(a)))
    for i in range(len(pts) - 1):
        for k in range(sides):
            q = (k + 1) % sides; faces.append((i * sides + k, i * sides + q, (i + 1) * sides + q, (i + 1) * sides + k))
    e = (len(pts) - 1) * sides
    faces += [tuple(range(sides - 1, -1, -1)), tuple(range(e, e + sides))]
    me = bpy.data.meshes.new('tube'); me.from_pydata(verts, [], faces); me.update()
    o = bpy.data.objects.new('tube', me); bpy.context.scene.collection.objects.link(o)
    return build._finish(o, mat)

def rope():
    C = CONFIG; mid = resample(path(), C['pitch_u'] / C['steps'])
    up = Vector((0, 0, 1)); strands = [[], [], []]
    for i, p in enumerate(mid):
        d = (mid[min(i + 1, len(mid) - 1)] - mid[max(i - 1, 0)]).normalized()
        s = d.cross(up).normalized(); u = s.cross(d)
        for k in range(3):
            a = 2 * math.pi * (i / C['steps'] + k / 3)
            strands[k].append(p + s * (C['lay'] * math.cos(a)) + u * (C['lay'] * math.sin(a)))
    for k in range(3): tube(toon(C['ramps'][k]), strands[k], C['strand'], C['sides'])
    R = C['lay'] + C['strand']
    for end, nxt in ((mid[0], mid[1]), (mid[-1], mid[-2])):
        d = (end - nxt).normalized()
        s = d.cross(up).normalized(); w = s.cross(d)
        # crimson twine wound round the end
        wind = [end - d * (3.2 - 3.0 * i / 60) + s * ((R + 0.15) * math.cos(i * 0.42)) + w * ((R + 0.15) * math.sin(i * 0.42)) for i in range(61)]
        cone(toon('CRIMSON'), end - d * 3.3, end - d * 0.1, R, R); tube(toon('CRIMSON'), wind, 0.5, 6)
        # only the loose end frays (the one on top would stick into the heap)
        if end is not mid[0]: ell(toon('OCHRE'), end - d * 0.1, (R * 0.9,) * 3); continue
        for k in range(8):
            a = 2 * math.pi * k / 8; off = s * math.cos(a) + w * math.sin(a); out_ = 1.0 + 0.5 * (k % 2)
            tip = end + d * (2.4 + 0.5 * (k % 3)) + off * out_; tip.z = max(tip.z, 0.4)
            cone(toon(C['ramps'][k % 3]), end + off * 0.9 - d * 0.5, tip, 0.85, 0.25)

def box_rope():
    """The prototype's rope as in night1.html buildProp: three plain rings (0.3 / 0.26 / 0.29 m, tube 0.06 m)."""
    m = CONFIG['upm']
    for R, x, y, z in ((0.3, 0, 0.06, 0), (0.26, 0.02, 0.14, -0.02), (0.29, -0.02, 0.22, 0)):
        torus(toon('OCHRE'), (x * m, z * m, y * m), R * m, 0.06 * m)

def ring():
    C = CONFIG; m = C['upm']; a, b = (C['ring_m'] - C['ring_w']) * m, C['ring_m'] * m; v, f = [], []
    for k in range(64):
        t = 2 * math.pi * k / 64; v += [(a * math.cos(t), a * math.sin(t), 0.8), (b * math.cos(t), b * math.sin(t), 0.8)]
    for k in range(64):
        q = (k + 1) % 64; f.append((2 * k, 2 * k + 1, 2 * q + 1, 2 * q))
    me = bpy.data.meshes.new('ring'); me.from_pydata(v, [], f)
    o = bpy.data.objects.new('ring', me); bpy.context.scene.collection.objects.link(o); build._finish(o, flat(C['ring_col']))

def build_into(fns, x, pitch=0.0):
    root = bpy.data.objects.new('root', None); bpy.context.scene.collection.objects.link(root); build.ROOT = root
    for fn in fns: fn()
    root.location.x = x; root.rotation_euler = (math.radians(pitch), 0, 0)
    return root

def shoot(path_, w, h, ppu, z):
    sc = bpy.context.scene; sc.render.resolution_x, sc.render.resolution_y = int(w * ppu), int(h * ppu)
    sc.camera.data.ortho_scale = max(w, h); sc.camera.location.z = z; sc.render.filepath = path_; bpy.ops.render.render(write_still=True)

def main(out):
    from PIL import Image
    os.makedirs(out, exist_ok=True); C = CONFIG
    build.reset(); root = build_into([rope], 0)
    ms = [o for o in bpy.data.objects if o.type == 'MESH']; tris = 0
    for o in ms: o.data.calc_loop_triangles(); tris += len(o.data.loop_triangles)
    bpy.context.view_layer.update()
    co = [o.matrix_world @ v.co for o in ms for v in o.data.vertices]
    size = [(max(c[k] for c in co) - min(c[k] for c in co)) / C['upm'] for k in range(3)]
    far = max(math.hypot(c.x, c.y) for c in co) / C['upm']
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(out, 'rope.blend'))
    bpy.ops.export_scene.gltf(filepath=os.path.join(out, 'rope.glb'), export_format='GLB')
    print(f"ROPE tris {tris} size m {[round(s, 2) for s in size]} farthest {far:.2f} m materials {sorted({o.data.materials[0].name for o in ms})}")
    root.rotation_euler = (math.radians(C['pitch']), 0, 0)
    shoot(os.path.join(out, 'rope_close.png'), 52, 36, 20, 2)
    root.location.x = 34; build.ROOT = root; ring()
    build_into([box_rope, ring], -34, C['pitch']); build_into([build.clown], 0, C['pitch'])
    shoot(os.path.join(out, 'raw.png'), 124, 76, 12, 25)
    im = Image.open(os.path.join(out, 'raw.png')).convert('RGBA'); al = im.split()[3]
    col = al.crop((int(62 * 12 - 12 * 14), 0, int(62 * 12 + 12 * 14), im.height)).getbbox(); k = C['play_h'] / (col[3] - col[1])
    bg = Image.new('RGBA', im.size, tuple(int(C['bg'][i:i + 2], 16) for i in (1, 3, 5)) + (255,)); bg.alpha_composite(im)
    small = bg.resize((round(im.width * k), round(im.height * k)), Image.BOX).convert('RGB')
    small.save(os.path.join(out, 'play.png')); small.resize((small.width * 3, small.height * 3), Image.NEAREST).save(os.path.join(out, 'play_x3.png'))
    print(f'PLAY clown {round((col[3] - col[1]) * k)} px, picture {small.size}')

if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, 'renders', 's67_rope'))
