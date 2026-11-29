"""The talking scale (session 54, owner 29 Nov 12:40 item 5: the scale act's partner; one sample at play size for approval, rule 4).
Original prop in the approved Clown and the Mirror style: the same primitives, toon emission ramps (palette.py), light and bands as build.py.
A fairground weighing machine: crimson iron column with gold bands, a brass dial for a face (sad heavy-lidded eyes, the needle for a nose),
an open speaking mouth under the dial (it reads out the verdict), a steel plate he steps on. Taller than the clown, so it looks down on him.
Outputs (to OUT, default renders/): scale_front.png, scale_three_quarter.png (1024, 16 px per unit), lineup_front.png (clown beside it,
same scale), lineup_play.png (the lineup reduced so the clown is PLAY_H px tall, about his height in the ring on a 1280x720 desk screen),
lineup_play_x4.png (the same, 4x nearest), scale.blend, scale.glb. Run: python3 -I scale_prop.py [OUT]"""
import math, os, sys
import bpy
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import build
from build import toon, flat, ell, cone, cyl, torus

CONFIG = dict(
    # the clown's height on screen in the ring, desk 1280x720, px (session 54 run 124 picture: about 50)
    play_h=50,
    # render: px per unit for the close views; frame (units) for the close views and the lineup
    ppu=16, frame=72, lineup_w=120,
    # the lineup: clown at x, scale at x (units)
    clown_x=-26, scale_x=22,
    # dial centre height, radius (units); how far the needle points (degrees from up, toward his right: the verdict)
    dial_z=50.0, dial_r=12.5, needle_deg=58,
)

def talking_scale():
    C = CONFIG; dz, dr = C['dial_z'], C['dial_r']
    # base and the plate he steps on
    cyl(toon('HAT'), (0, -1.0, 1.6), 13.0, 3.2, scale=(1, 0.8, 1))
    cyl(toon('SILVER'), (0, -2.4, 3.5), 10.6, 0.7, scale=(1, 0.72, 1))
    torus(toon('GOLD'), (0, -1.0, 3.2), 13.0, 0.7, scale=(1, 0.8, 1))
    # column: crimson iron, gold bands
    cone(toon('CRIMSON'), (0, 5.0, 3.0), (0, 5.0, 37.0), 4.6, 3.3)
    for z, r in ((9.0, 4.4), (22.0, 3.95), (35.5, 3.45)):
        torus(toon('GOLD'), (0, 5.0, z), r, 0.75)
    # the mouth plate at the column's top and the open mouth (it speaks the verdict)
    cyl(toon('GOLD'), (0, 3.2, 34.6), 5.4, 2.4, scale=(1, 1, 0.62), rot=(90, 0, 0))
    ell(flat('#1E1714'), (0, 1.85, 34.4), (3.3, 0.5, 1.6))
    ell(toon('RED'), (0, 1.75, 33.6), (1.7, 0.4, 0.7))
    torus(toon('CRIMSON'), (0, 2.0, 34.5), 3.6, 0.55, scale=(1, 0.5, 0.55)).rotation_euler = (math.radians(90), 0, 0)   # lips, facing front
    # dial: brass rim and back, the face
    cyl(toon('GOLD'), (0, 5.0, dz), dr, 5.0, rot=(90, 0, 0))
    torus(toon('GOLD'), (0, 2.4, dz), dr - 0.6, 1.1, scale=(1, 1, 0.6)).rotation_euler = (math.radians(90), 0, 0)   # rim round the face
    cyl(toon('WARM_WHITE'), (0, 2.25, dz), dr - 1.6, 0.6, rot=(90, 0, 0))
    yf = 1.85
    # ticks round the top of the face, every 20 degrees from -100 to 100
    for k in range(11):
        a = math.radians(-100 + 20 * k); rr = dr - 2.9
        ell(flat('#3D332D'), (rr * math.sin(a), yf, dz + rr * math.cos(a)), (0.35, 0.2, 0.9 if k % 5 == 0 else 0.55), rot=(0, -math.degrees(a), 0))
    # sad eyes with heavy lids, low on the face (the whiteface's looks, not the clown's)
    for s in (-1, 1):
        ex, ez = s * 3.6, dz - 2.4
        ell(flat('#1E1714'), (ex, yf - 0.05, ez), (1.1, 0.3, 1.2))
        ell(toon('GOLD'), (ex, yf - 0.35, ez + 0.75), (1.9, 0.5, 0.95), rot=(0, s * 14, 0))
        ell(flat('#F4F4F2'), (ex - s * 0.35, yf - 0.4, ez - 0.35), (0.35, 0.2, 0.35))
    # the needle is its nose: from the hub up to the verdict, crimson, with a gold hub
    a = math.radians(C['needle_deg']); L = dr - 3.0
    cone(toon('CRIMSON'), (0, yf - 0.6, dz), (L * math.sin(a), yf - 0.6, dz + L * math.cos(a)), 0.9, 0.15)
    ell(toon('GOLD'), (0, yf - 0.9, dz), (1.3, 0.9, 1.3))
    # finial: a gold lamp on top
    cone(toon('GOLD'), (0, 5.0, dz + dr - 0.5), (0, 5.0, dz + dr + 2.5), 2.6, 1.2)
    ell(toon('GOLD'), (0, 5.0, dz + dr + 3.8), (1.9, 1.9, 1.9))

def build_into(fn, x):
    root = bpy.data.objects.new('root_' + fn.__name__, None); bpy.context.scene.collection.objects.link(root)
    build.ROOT = root; fn(); root.location.x = x
    return root

def shoot(path, w_units, h_units, ppu, z_mid):
    sc = bpy.context.scene
    sc.render.resolution_x, sc.render.resolution_y = int(w_units * ppu), int(h_units * ppu)
    cam = sc.camera; cam.data.ortho_scale = max(w_units, h_units); cam.location.z = z_mid
    sc.render.filepath = path; bpy.ops.render.render(write_still=True)

def main(out):
    os.makedirs(out, exist_ok=True)
    C = CONFIG; F = C['frame']
    build.reset()
    sroot = build_into(talking_scale, 0)
    for view, yaw in (('front', 0), ('three_quarter', -35)):
        sroot.rotation_euler = (0, 0, math.radians(yaw))
        shoot(os.path.join(out, f'scale_{view}.png'), F, F, C['ppu'], F / 2 - 1)
    sroot.rotation_euler = (0, 0, 0)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(out, 'scale.blend'))
    bpy.ops.export_scene.gltf(filepath=os.path.join(out, 'scale.glb'), export_format='GLB')
    sroot.location.x = C['scale_x']
    build_into(build.clown, C['clown_x'])
    shoot(os.path.join(out, 'lineup_front.png'), C['lineup_w'], F, 8, F / 2 - 1)
    from PIL import Image
    im = Image.open(os.path.join(out, 'lineup_front.png')).convert('RGBA')
    a = im.split()[3].point(lambda v: 255 if v > 0 else 0)
    # the clown's pixel height in the lineup (left half), then reduce so it is play_h
    left = a.crop((0, 0, im.width // 2, im.height)).getbbox(); right = a.crop((im.width // 2, 0, im.width, im.height)).getbbox()
    ch, sh_ = left[3] - left[1], right[3] - right[1]
    k = C['play_h'] / ch
    bg = Image.new('RGBA', im.size, (0x1E, 0x14, 0x18, 255)); bg.alpha_composite(im)
    small = bg.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.BOX).convert('RGB')
    small.save(os.path.join(out, 'lineup_play.png'))
    small.resize((small.width * 4, small.height * 4), Image.NEAREST).save(os.path.join(out, 'lineup_play_x4.png'))
    print(f'RENDERED clown {ch} px, scale {sh_} px in the lineup; ratio {sh_ / ch:.3f}; play size clown {round(ch * k)} px, scale {round(sh_ * k)} px')

if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, 'renders'))
