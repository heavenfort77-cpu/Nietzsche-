"""Props for the game (session 67; owner 10 Dec 09:10: "The rope: yes", "The detailed scale art from 29 Nov: use it in the ring.";
session 68, owner 09:32 "yes" to the broom, pace stick and bowler). The approved samples unchanged: rope_prop.py, scale_prop.py and mirror_props.py build the same parts; this only joins each into one mesh (one draw per material), drops the
texture coordinates (no material uses them) and puts the scale's needle on its own node "needle" at the hub, pointing straight up, so the page turns it.
Outputs to OUT: mw_rope.glb, mw_scale.glb, mw_broom.glb, mw_pace.glb, mw_paceshut.glb (the stick folded, in his hand), mw_bowler.glb (compress: gltf-transform 4.1.1 prune, then meshopt --quantization-volume scene, into art/cast2/v2/web/).
Prints GAME lines. Run: python3 -I props_game.py OUT"""
import math, os, sys
import bpy
from mathutils import Matrix, Vector
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import build, rope_prop, scale_prop, mirror_props

def tris(objs):
    n = 0
    for o in objs: o.data.calc_loop_triangles(); n += len(o.data.loop_triangles)
    return n

def bounds(objs):
    co = [o.matrix_world @ v.co for o in objs for v in o.data.vertices]
    return [f(c[k] for c in co) for f in (min, max) for k in range(3)]

def join(objs, name):
    for o in bpy.data.objects: o.select_set(o in objs)
    bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1: bpy.ops.object.join()
    o = objs[0]; o.name = o.data.name = name
    return o

def make(name, fn, out):
    build.reset(); build._mats.clear()
    root = bpy.data.objects.new('r', None); bpy.context.scene.collection.objects.link(root); build.ROOT = root; fn(); bpy.context.view_layer.update()
    ms = [o for o in bpy.data.objects if o.type == 'MESH']; t0, b0 = tris(ms), bounds(ms)
    for o in ms:
        w = o.matrix_world.copy(); o.parent = None
        if o.data.users > 1: o.data = o.data.copy()
        o.data.transform(w); o.matrix_world = Matrix.Identity(4)
        while o.data.uv_layers: o.data.uv_layers.remove(o.data.uv_layers[0])
    bpy.data.objects.remove(root)
    keep, part = ms, []
    if name == 'scale':
        C = scale_prop.CONFIG; piv = Vector((0, 1.25, C['dial_z'])); a = math.radians(C['needle_deg'])
        tip = piv + Vector((math.sin(a), 0, math.cos(a))) * (C['dial_r'] - 3.0)
        # the needle: the one crimson part that reaches its tip
        part = [o for o in ms if o.data.materials[0].name == 'CRIMSON' and min((v.co - tip).length for v in o.data.vertices) < 0.3]
        assert len(part) == 1, f'needle: {len(part)} parts'
        keep = [o for o in ms if o not in part]
    body = join(keep, 'mw_' + name); sel = [body]
    if part:
        n = part[0]; n.name = n.data.name = 'needle_mesh'
        e = bpy.data.objects.new('needle', None); bpy.context.scene.collection.objects.link(e); e.location = piv
        n.data.transform(Matrix.Rotation(-a, 4, 'Y') @ Matrix.Translation(-piv)); n.parent = e; sel += [e, n]
    bpy.context.view_layer.update()
    for o in bpy.data.objects: o.select_set(o in sel)
    t1 = tris([o for o in sel if o.type == 'MESH']); b1 = bounds([body])
    bpy.ops.export_scene.gltf(filepath=os.path.join(out, f'mw_{name}.glb'), export_format='GLB', use_selection=True, export_animations=False, export_yup=True)
    print(f"GAME {name} tris {t0} -> {t1} drift {max(abs(x - y) for x, y in zip(b0, b1)):.4f} mats {sorted(m.name for m in body.data.materials)} {'PASS' if t0 == t1 else 'FAIL'}")

if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True)
    make('rope', rope_prop.rope, out); make('scale', scale_prop.talking_scale, out)
    make('broom', mirror_props.broom, out); make('pace', mirror_props.pace_stick, out); make('paceshut', lambda: mirror_props.pace_stick(True), out); make('bowler', mirror_props.bowler, out)
