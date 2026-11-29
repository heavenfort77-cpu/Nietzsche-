"""The Clown and the Mirror: procedural 3D characters in Blender (bpy 5.2.3, headless).
1 Blender unit = 1 target pixel at 64 px. Toon emission materials (normal . fixed light,
4 constant bands from the character's palette ramps), orthographic camera, four views by
rotating the root: front 0, left -90, back 180, right 90. Renders 256x256 (4 px per unit).
Run: python3 -I build.py <character>  -> renders/<character>_<view>.png, <character>.blend, .glb"""
import math, os, sys
import bpy
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from palette import RAMPS

CONFIG = dict(
    res=256, ortho=64, cam=(0, -100, 30),
    light=(-0.55, -0.55, 0.63),             # toward the light: top-left, in front
    bands=(0.0, 0.48, 0.66, 0.86),          # deep, shadow, base, light
    views=dict(front=0, left=-90, back=180, right=90),
    segs=32, rings=16,
)

def srgb_to_lin(c):
    c = c / 255
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

def hex_lin(h):
    h = h.lstrip('#')
    return tuple(srgb_to_lin(int(h[i:i + 2], 16)) for i in (0, 2, 4)) + (1.0,)

# ---------------------------------------------------------------- scene
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.samples = 1
    sc.cycles.max_bounces = 0
    sc.cycles.use_denoising = False
    sc.render.filter_size = 0.01
    sc.render.film_transparent = True
    sc.render.resolution_x = sc.render.resolution_y = CONFIG['res']
    sc.view_settings.view_transform = 'Standard'
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA'
    cam = bpy.data.cameras.new('cam'); cam.type = 'ORTHO'; cam.ortho_scale = CONFIG['ortho']
    co = bpy.data.objects.new('cam', cam); sc.collection.objects.link(co)
    co.location = CONFIG['cam']; co.rotation_euler = (math.radians(90), 0, 0)
    sc.camera = co
    root = bpy.data.objects.new('root', None); sc.collection.objects.link(root)
    return root

_mats = {}
def toon(ramp_name):
    if ramp_name in _mats: return _mats[ramp_name]
    light, base, shadow, deep = RAMPS[ramp_name]
    m = bpy.data.materials.new(ramp_name); m.use_nodes = True
    nt = m.node_tree; nt.nodes.clear()
    geo = nt.nodes.new('ShaderNodeNewGeometry')
    vec = nt.nodes.new('ShaderNodeCombineXYZ')
    L = Vector(CONFIG['light']).normalized()
    vec.inputs[0].default_value, vec.inputs[1].default_value, vec.inputs[2].default_value = L
    dot = nt.nodes.new('ShaderNodeVectorMath'); dot.operation = 'DOT_PRODUCT'
    nt.links.new(geo.outputs['Normal'], dot.inputs[0]); nt.links.new(vec.outputs[0], dot.inputs[1])
    mr = nt.nodes.new('ShaderNodeMapRange')
    mr.inputs['From Min'].default_value = -1; mr.inputs['From Max'].default_value = 1
    nt.links.new(dot.outputs['Value'], mr.inputs['Value'])
    cr = nt.nodes.new('ShaderNodeValToRGB'); cr.color_ramp.interpolation = 'CONSTANT'
    els = cr.color_ramp.elements
    while len(els) < 4: els.new(0.5)
    for el, pos, col in zip(els, CONFIG['bands'], (deep, shadow, base, light)):
        el.position = pos; el.color = hex_lin(col)
    nt.links.new(mr.outputs['Result'], cr.inputs['Fac'])
    em = nt.nodes.new('ShaderNodeEmission'); nt.links.new(cr.outputs['Color'], em.inputs['Color'])
    out = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(em.outputs[0], out.inputs['Surface'])
    _mats[ramp_name] = m
    return m

def flat(hexcol):
    """Unshaded single colour (eyes, mouth): the same colour from every angle."""
    key = 'flat' + hexcol
    if key in _mats: return _mats[key]
    m = bpy.data.materials.new(key); m.use_nodes = True
    nt = m.node_tree; nt.nodes.clear()
    em = nt.nodes.new('ShaderNodeEmission'); em.inputs['Color'].default_value = hex_lin(hexcol)
    out = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(em.outputs[0], out.inputs['Surface'])
    _mats[key] = m
    return m

# ---------------------------------------------------------------- primitives (all parented to root)
ROOT = None
def _finish(o, mat):
    o.data.materials.append(mat)
    for p in o.data.polygons: p.use_smooth = True
    o.parent = ROOT
    return o

def ell(mat, loc, scale, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=CONFIG['segs'], ring_count=CONFIG['rings'], radius=1, location=loc)
    o = bpy.context.active_object; o.scale = scale
    o.rotation_euler = tuple(math.radians(a) for a in rot)
    return _finish(o, mat)

def cone(mat, p1, p2, r1, r2, yscale=1.0):
    p1, p2 = Vector(p1), Vector(p2); d = p2 - p1
    bpy.ops.mesh.primitive_cone_add(vertices=CONFIG['segs'], radius1=r1, radius2=r2, depth=d.length, location=(p1 + p2) / 2)
    o = bpy.context.active_object
    o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(d)
    if yscale != 1.0:
        bpy.context.view_layer.update()
        o.scale = (1, yscale, 1) if abs(d.normalized().z) > 0.9 else (1, 1, 1)
    return _finish(o, mat)

def cyl(mat, loc, r, depth, scale=(1, 1, 1), rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cylinder_add(vertices=CONFIG['segs'], radius=r, depth=depth, location=loc)
    o = bpy.context.active_object; o.scale = scale
    o.rotation_euler = tuple(math.radians(a) for a in rot)
    return _finish(o, mat)

def torus(mat, loc, R, r, scale=(1, 1, 1)):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=CONFIG['segs'], minor_segments=12, location=loc)
    o = bpy.context.active_object; o.scale = scale
    return _finish(o, mat)

def on_surface(c, r, x, z, push=0.0):
    """y of the front (-y) surface of an ellipsoid centred c with radii r, at (x, z)."""
    t = 1 - ((x - c[0]) / r[0]) ** 2 - ((z - c[2]) / r[2]) ** 2
    return c[1] - r[1] * math.sqrt(max(t, 0.0)) - push

# ---------------------------------------------------------------- characters
def clown():
    """Auguste clown, off-stage: feet together, hands clasped low, shoulders dropped,
    faded painted smile over a real frown, heavy lids, brows climbing to the centre."""
    # feet, socks, trousers
    for s in (-1, 1):
        ell(toon('SHOE'), (s * 5.4, -2.0, 1.6), (3.0, 5.4, 1.8), rot=(0, 0, s * 18))
        cyl(toon('HAT'), (s * 4.3, 0, 4.0), 2.1, 3.0)
        cyl(toon('OCHRE'), (s * 4.8, 0, 13.0), 5.0, 17.0, scale=(1, 0.9, 1))
    ell(toon('OCHRE'), (0, 0, 20.5), (10.6, 7.2, 4.0))
    # smock: wide at the hem, narrow at dropped shoulders
    cone(toon('WARM_WHITE'), (0, 0, 21.5), (0, 0, 38.0), 15.5, 7.6)
    blouse = bpy.context.active_object; blouse.scale = (1, 0.72, 1)
    for i in range(14):                                    # scalloped hem
        a = 2 * math.pi * i / 14
        ell(toon('WARM_WHITE'), (15.0 * math.cos(a), 15.0 * 0.72 * math.sin(a), 21.8), (2.4, 2.0, 1.4))
    # sleeves to clasped hands
    for s in (-1, 1):
        cone(toon('WARM_WHITE'), (s * 8.2, 0.6, 36.4), (s * 2.6, -8.4, 29.6), 3.6, 4.3)
        ell(toon('SKIN'), (s * 1.2, -9.7, 29.0), (2.3, 2.0, 2.1))
    for z in (34.5, 25.0):                                  # pompoms
        r = 7.6 + (38.0 - z) / 16.5 * 7.9
        ell(toon('RED'), (0, -r * 0.72 - 0.3, z), (1.5, 1.0, 1.5))
    # pleated ruff: alternating light and shadowed puffs around the neck
    torus(toon('PAINT'), (0, 0, 38.6), 6.6, 1.6, scale=(1, 0.85, 1))
    for i in range(16):
        a = 2 * math.pi * i / 16
        ell(toon('PAINT' if i % 2 else 'PAINT_DIM'), (7.2 * math.cos(a), 7.2 * 0.85 * math.sin(a), 38.8), (1.7, 1.7, 2.0))
    # head
    HC, HR = (0, 0, 46.0), (8.0, 7.4, 8.0)
    ell(toon('SKIN'), HC, HR)
    for s in (-1, 1):
        ell(toon('SKIN'), (s * 8.0, 0.2, 45.5), (1.2, 1.6, 2.0))                       # ears
        ell(toon('RUST_HAIR'), (s * 7.4, 1.2, 48.6), (2.7, 4.6, 3.3))                  # side tufts
        for k, ang in enumerate(range(-30, 60, 28)):                                   # tuft streaks
            a = math.radians(ang)
            ell(toon('RUST_HAIR' if k % 2 else 'RUST_DARK'), (s * (7.9 + math.sin(a)), 1.2 + 3.6 * math.cos(a), 48.3 + 1.6 * math.sin(a)), (1.1, 1.6, 2.4))
    # face (on the -y surface)
    for s in (-1, 1):
        x = s * 3.1
        ell(flat('#F4F4F2'), (x, on_surface(HC, HR, x, 45.0, -0.15), 45.0), (2.0, 0.6, 1.5))        # paint under the eye
        ell(flat('#1E1714'), (x, on_surface(HC, HR, x, 46.2, 0.25), 46.2), (0.95, 0.4, 1.35))       # eye
        ell(toon('SKIN_LID'), (x, on_surface(HC, HR, x, 47.3, 0.2), 47.3), (1.25, 0.5, 0.55))       # heavy lid
        ell(flat('#F4F4F2'), (x - s * 0.35, on_surface(HC, HR, x, 46.6, 0.45), 46.5), (0.5, 0.3, 0.5))  # highlight
        # brow: inner end higher
        x0, z0, x1, z1 = s * 1.3, 49.3, s * 5.3, 47.9
        for t in (0.0, 0.33, 0.66, 1.0):
            bx, bz = x0 + (x1 - x0) * t, z0 + (z1 - z0) * t
            ell(flat('#3D332D'), (bx, on_surface(HC, HR, bx, bz, 0.2), bz), (0.75, 0.4, 0.55))
        ell(flat('#E88A72'), (s * 3.4, on_surface(HC, HR, s * 3.4, 42.0, 0.15), 42.0), (0.65, 0.35, 0.6))   # faded smile corner
    ell(toon('NOSE'), (0, on_surface(HC, HR, 0, 44.0, 0.9), 44.0), (1.8, 1.7, 1.7))                   # red nose
    ell(flat('#F4F4F2'), (0, on_surface(HC, HR, 0, 42.6, -0.1), 42.6), (3.2, 0.6, 0.9))               # worn muzzle paint
    for x, z in ((-2.3, 40.5), (-1.2, 41.2), (0, 41.4), (1.2, 41.2), (2.3, 40.5)):                   # real mouth: frown
        ell(flat('#45201C'), (x, on_surface(HC, HR, x, z, 0.2), z), (0.7, 0.4, 0.55))
    # crumpled bowler
    cyl(toon('HAT'), (0, 0, 52.6), 9.4, 1.0, rot=(4, 0, 0))
    ell(toon('HAT'), (0, 0.4, 55.0), (6.1, 5.6, 3.3))
    cyl(toon('HAT_BAND'), (0, 0.3, 53.4), 6.3, 1.0)

CHARS = dict(clown=clown)

def main(name):
    global ROOT
    ROOT = reset()
    CHARS[name]()
    out = os.path.join(HERE, 'renders'); os.makedirs(out, exist_ok=True)
    sc = bpy.context.scene
    for view, yaw in CONFIG['views'].items():
        ROOT.rotation_euler = (0, 0, math.radians(yaw))
        sc.render.filepath = os.path.join(out, f'{name}_{view}.png')
        bpy.ops.render.render(write_still=True)
    ROOT.rotation_euler = (0, 0, 0)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(out, f'{name}.blend'))
    try:
        bpy.ops.export_scene.gltf(filepath=os.path.join(out, f'{name}.glb'), export_format='GLB')
    except Exception as e:
        print('GLB export failed:', e)

if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else 'clown')
