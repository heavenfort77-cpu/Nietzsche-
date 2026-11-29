"""The true ending's figures (session 57 batch 3; owner 29 Nov 23:31: "Dazai Osamu: おめでとう, Friedrich Nietzsche: Glückwunsch!, Albert Camus:
Félicitations !, Søren Kierkegaard: Tillykke!, Zhuangzi: 恭喜 - use /cocolito"). One sample each for approval, NOT in the game (rule 4): the
game keeps the silhouette cards of batch 2 until the owner says yes.
New art in the saved style from its own values and generator: build.py's primitives, toon emission ramps (palette.py), light and bands,
unchanged (byte-identical to the owner's style package). They stand in his warm light, so the stage ramps carry them; one accent each at most.
Distinct characters in one style, not recolours: each has his own outline, clothes, hair and eyes (lead's reading of each man in his docstring,
drawn from common knowledge of how he is pictured; no photograph used). All five clap, hands meeting in front of the chest (the ending's pose).
Outputs (to OUT, default renders/s57_true/): <fig>_front.png, <fig>_three_quarter.png (1024, 80-unit frame), <fig>.glb (uncompressed),
clown_front.png (the approved clown, same frame), lineup_front.png (clown and the five, same scale), lineup_play.png (box-reduced so the
clown is CONFIG play_h px, his height in the true ending on a 1280x720 desk screen), lineup_play_x4.png (4x nearest).
Prints FIG / CLOWN / PLAY / RATIO lines read by web/step0/art/s57_true_samples_ci.cjs. Run: python3 -I philosophers.py [OUT]"""
import math, os, sys
import numpy as np
import bpy
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import build
from build import ell, cone, cyl, torus, capsule, arc, on_surface
from palette import RAMPS, FLATS

def flat(h): return build.flat(h)

CONFIG = dict(
    # the clown's height in the true ending, desk 1280x720, px: trueCam [0, 2.1, 7.4], aim (0, trueLookH 1.15, 0.5), trueFov 40
    # (night1.html CONFIG); measured on probe run 165's picture s57-true-thanks-desk.jpg: about 250 px
    play_h=250,
    # close views: frame (units) and px per unit (80 x 12.8 = 1024 px)
    frame=80, ppu=12.8,
    # lineup: px per unit, width (units), x of each figure (units), in the ending's order left to right on screen
    lineup_ppu=8, lineup_w=258,
    xs=dict(zhuangzi=-108, camus=-72, nietzsche=-36, clown=0, dazai=36, kierkegaard=74),
    # height over the clown's 59.7 units (1.79 m): a man of ordinary height in this style, hat or bun included
    h_range=(0.85, 1.2),
    # the ending's black backdrop under the play-size lineup
    bg=(0, 0, 0),
    # owner 30 Nov 00:06 ("Dazai and Kierkegaard are dark against the ending's black ... solve these before yes"): a warm rim from his light on
    # every figure's outline (the game's ramp shader rims the clown from behind; the clown here is untouched). Rim colour (OCHRE's light tone,
    # in the palette), where it starts on the Layer Weight facing value (0 faces the camera, 1 grazes), its blend
    rim_col='#D7B06A', rim_from=0.62, rim_blend=0.5,
    # the outline share at 3:1 on the backdrop each figure must reach: the approved clown's own, run 169
    edge_min=65.7,
)

def toon(name):
    """build.toon's four-band ramp (same light, bands and colours) with the warm rim mixed over it at the outline; built here, build.py unchanged."""
    key = name + '_RIM'
    if key in build._mats: return build._mats[key]
    base = build.toon(name).node_tree
    m = bpy.data.materials.new(key); m.use_nodes = True
    nt = m.node_tree; nt.nodes.clear()
    geo = nt.nodes.new('ShaderNodeNewGeometry'); vec = nt.nodes.new('ShaderNodeCombineXYZ')
    L = build.Vector(build.CONFIG['light']).normalized()
    vec.inputs[0].default_value, vec.inputs[1].default_value, vec.inputs[2].default_value = L
    dot = nt.nodes.new('ShaderNodeVectorMath'); dot.operation = 'DOT_PRODUCT'
    nt.links.new(geo.outputs['Normal'], dot.inputs[0]); nt.links.new(vec.outputs[0], dot.inputs[1])
    mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = -1; mr.inputs['From Max'].default_value = 1
    nt.links.new(dot.outputs['Value'], mr.inputs['Value'])
    cr = nt.nodes.new('ShaderNodeValToRGB'); cr.color_ramp.interpolation = 'CONSTANT'
    src = [n for n in base.nodes if n.type == 'VALTORGB'][0].color_ramp.elements
    els = cr.color_ramp.elements
    while len(els) < len(src): els.new(0.5)
    for el, se in zip(els, src): el.position = se.position; el.color = tuple(se.color)
    nt.links.new(mr.outputs['Result'], cr.inputs['Fac'])
    lw = nt.nodes.new('ShaderNodeLayerWeight'); lw.inputs['Blend'].default_value = CONFIG['rim_blend']
    st = nt.nodes.new('ShaderNodeMath'); st.operation = 'GREATER_THAN'; st.inputs[1].default_value = CONFIG['rim_from']
    nt.links.new(lw.outputs['Facing'], st.inputs[0])
    mix = nt.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'
    nt.links.new(st.outputs['Value'], mix.inputs['Factor']); nt.links.new(cr.outputs['Color'], mix.inputs[6])
    mix.inputs[7].default_value = build.hex_lin(CONFIG['rim_col'])
    em = nt.nodes.new('ShaderNodeEmission'); nt.links.new(mix.outputs[2], em.inputs['Color'])
    out = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(em.outputs[0], out.inputs['Surface'])
    build._mats[key] = m
    return m

def line(mat, pts, r):
    """A solid drawn line through points (mouths, closed eyes, a thin moustache): capsules end to end, not a row of dots."""
    for p, q in zip(pts, pts[1:]): capsule(mat, p, q, r)

# ---------------------------------------------------------------- shared parts
def clap_arms(coat, cuff, hand='SKIN', sleeve=None):
    """Both arms bent, hands meeting in front of the chest (a clap). coat: the sleeve ramp; cuff: the shirt cuff ramp or None;
    sleeve: a wide hanging sleeve ramp (kimono, robe) or None."""
    for s in (-1, 1):
        ell(toon(coat), (s * 8.0, 0, 34.4), (3.0, 3.0, 2.8))                                   # shoulder
        cone(toon(coat), (s * 8.6, 0, 34.0), (s * 7.4, -4.4, 27.4), 2.3, 2.1)                  # upper arm down and forward
        ell(toon(coat), (s * 7.4, -4.4, 27.4), (2.1, 2.1, 2.1))                                # elbow
        cone(toon(coat), (s * 7.4, -4.4, 27.4), (s * 2.6, -8.6, 30.2), 2.1, 1.8)               # forearm up to the middle
        if sleeve:
            ell(toon(sleeve), (s * 5.8, -5.4, 25.4), (3.2, 2.6, 5.0), rot=(0, s * 18, 0))      # the wide sleeve hangs under the forearm
        if cuff:
            torus(toon(cuff), (s * 2.9, -8.4, 30.0), 1.7, 0.6).rotation_euler = (0, math.radians(s * 70), 0)
        ell(toon(hand), (s * 1.3, -9.4, 30.8), (1.6, 1.6, 2.3), rot=(0, 0, s * 12))           # palms meeting
    for k in range(3):                                                                         # fingers along the meeting line
        capsule(toon(hand), (0.2, -10.4, 32.4 - k * 1.1), (0.2, -10.8, 33.6 - k * 1.1), 0.45)

def face(HC, HR, eye, eye_z, brow, brow_z, brow_tilt, hi=True, lids=None):
    """Two eyes (size eye), their highlights, and two brows (size brow, tilt degrees, + = inner end up) on the head HC/HR."""
    for s in (-1, 1):
        x = s * 2.9
        ell(flat('#1E1714'), (x, on_surface(HC, HR, x, eye_z, 0.25), eye_z), eye)
        if hi: ell(flat('#F4F4F2'), (x - s * 0.35, on_surface(HC, HR, x, eye_z + 0.5, 0.45), eye_z + 0.5), (0.4, 0.3, 0.4))
        if lids: ell(toon(lids), (x, on_surface(HC, HR, x, eye_z + 0.9, 0.5), eye_z + 0.9), (1.6, 0.6, 0.8), rot=(0, s * 12, 0))
        bx = s * 3.2
        ell(flat('#1E1714'), (bx, on_surface(HC, HR, bx, brow_z, 0.25), brow_z), brow, rot=(0, s * brow_tilt, 0))

def head(HC, HR, skin='SKIN'):
    ell(toon(skin), HC, HR)
    for s in (-1, 1): ell(toon(skin), (HC[0] + s * HR[0], HC[1] + 0.2, HC[2] - 0.6), (1.1, 1.5, 1.9))     # ears
    cyl(toon(skin), (HC[0], HC[1], HC[2] - HR[2] - 0.4), 2.6, 3.4)                                           # neck

def legs(trouser, shoe, top=19.5):
    for s in (-1, 1):
        ell(toon(shoe), (s * 3.4, -1.8, 1.3), (2.3, 3.9, 1.4), rot=(0, 0, s * 14))
        cone(toon(trouser), (s * 3.3, 0, 2.2), (s * 3.7, 0, top), 2.3, 2.8)

def front(c, r, x, z, push=0.3): return on_surface(c, r, x, z, push)

# ---------------------------------------------------------------- the five
def nietzsche():
    """Friedrich Nietzsche: the great drooping moustache that hides his mouth, hair swept straight back off a high forehead, deep-set eyes
    under heavy level brows. A dark frock coat buttoned high, white collar, dark tie. Accent: none (the moustache is the mark)."""
    legs('HAT_BAND', 'BLACK')
    ell(toon('HAT_BAND'), (0, 0, 20.5), (7.6, 5.2, 3.4))
    cone(toon('HAT_BAND'), (0, 0, 12.0), (0, 0, 36.6), 8.6, 7.2); bpy.context.active_object.scale = (1, 0.72, 1)   # frock coat
    BC, BR = (0, 0, 28.6), (7.8, 5.6, 9.0)
    ell(toon('HAT_BAND'), BC, BR)
    ell(toon('WARM_WHITE'), (0, front(BC, BR, 0, 34.0, 0.1), 34.0), (2.4, 0.6, 3.0))                         # shirt front
    ell(flat('#1E1714'), (0, front(BC, BR, 0, 33.6, 0.5), 33.6), (0.8, 0.4, 2.2))                             # tie
    for z in (30.2, 27.0, 23.8): ell(toon('HAT'), (0, front(BC, BR, 0, z, 0.35), z), (0.7, 0.4, 0.7))        # buttons
    torus(toon('WARM_WHITE'), (0, 0, 37.6), 3.0, 0.8)                                                         # collar
    clap_arms('HAT_BAND', None)
    HC, HR = (0, 0, 45.4), (7.4, 7.0, 8.0)
    head(HC, HR)
    ell(toon('HAT'), (0, 2.8, 49.4), (7.4, 5.6, 5.6))                                                         # hair swept back
    for s in (-1, 1): ell(toon('HAT'), (s * 6.4, 2.4, 46.8), (1.9, 3.8, 3.6))
    face(HC, HR, (0.85, 0.4, 0.9), 46.2, (2.5, 0.9, 0.75), 47.6, -6, lids='SKIN_LID')
    ell(toon('SKIN'), (0, front(HC, HR, 0, 44.2, 0.6), 44.2), (1.3, 1.2, 1.6))                               # nose
    pts = [(x, front(HC, HR, x, 42.4 - 0.12 * x * x, 0.55), 42.4 - 0.12 * x * x) for x in (-4.6, -3.4, -2.2, -1.0, 0.0, 1.0, 2.2, 3.4, 4.6)]
    arc(toon('HAT'), pts, (1.55, 1.0, 1.45))                                                                 # the moustache, over the mouth
    for s in (-1, 1): ell(toon('HAT'), (s * 5.0, front(HC, HR, s * 5.0, 39.2, 0.4), 39.2), (1.0, 0.8, 1.6))   # its drooping ends

def dazai():
    """Dazai Osamu: a dark kimono with wide sleeves, the white under-collar showing in a V, a dark obi, white tabi and wooden geta. Black
    hair parted to one side, a fringe falling over his brow; long low eyes under brows that climb to the centre (the sad look), a small smile
    for the congratulation. Accent: the white collar."""
    for s in (-1, 1):
        ell(toon('HAT'), (s * 3.0, -1.2, 0.9), (2.1, 3.7, 0.9))                                                # geta
        ell(toon('WARM_WHITE'), (s * 3.0, -1.4, 2.5), (1.7, 3.0, 1.4))                                         # tabi
    cone(toon('BLACK'), (0, 0, 3.0), (0, 0, 36.8), 7.4, 7.8); bpy.context.active_object.scale = (1, 0.74, 1)   # kimono
    BC, BR = (0, 0, 28.6), (8.0, 5.8, 9.2)
    ell(toon('BLACK'), BC, BR)
    torus(toon('HAT_BAND'), (0, 0, 22.2), 7.6, 1.4, scale=(1, 0.74, 1))                                       # obi
    for s in (-1, 1):                                                                                         # the white collar's V, one band a side
        pts = [(s * (3.4 - 3.0 * k / 6), 37.4 - 8.4 * k / 6) for k in range(7)]
        for (x0, z0), (x1, z1) in zip(pts, pts[1:]):
            capsule(toon('WARM_WHITE'), (x0, front(BC, BR, x0, z0, 0.2), z0), (x1, front(BC, BR, x1, z1, 0.2), z1), 0.7)
    clap_arms('BLACK', None, sleeve='BLACK')
    HC, HR = (0, 0, 45.4), (7.2, 6.8, 7.9)
    head(HC, HR)
    ell(toon('BLACK'), (0, 1.2, 49.0), (7.7, 6.6, 5.8))                                                       # hair
    for s in (-1, 1): ell(toon('BLACK'), (s * 6.6, 1.0, 46.4), (1.8, 3.6, 3.8))
    for k, x in enumerate((-4.6, -3.0, -1.4, 0.2, 1.8)):                                                      # fringe swept to his left
        z = 50.4 - k * 0.5
        ell(build.toon('BLACK'), (x, front(HC, HR, x, z, -0.3), z), (2.0, 1.1, 2.2), rot=(0, -20, 0))     # no rim inside the hair (round 4: gold specks)
    face(HC, HR, (1.25, 0.4, 0.7), 45.6, (2.2, 0.8, 0.55), 47.9, 18, lids='SKIN_LID')
    line(flat('#7A2E26'), [(x, front(HC, HR, x, z, 0.2), z) for x, z in ((-1.6, 41.6), (-0.6, 41.3), (0.6, 41.3), (1.6, 41.6))], 0.32)

def camus():
    """Albert Camus: the pale trench coat, belted, its collar turned up; slicked-back black hair with a side part; a cigarette at the corner
    of a lopsided half smile; eyes a little narrowed. Accent: the cigarette's ember."""
    legs('HAT_BAND', 'BLACK', top=12.0)
    cone(toon('OCHRE'), (0, 0, 9.0), (0, 0, 36.6), 9.0, 7.4); bpy.context.active_object.scale = (1, 0.74, 1)  # trench coat
    BC, BR = (0, 0, 28.6), (8.0, 5.8, 9.2)
    ell(toon('OCHRE'), BC, BR)
    torus(toon('OCHRE'), (0, 0, 23.4), 7.9, 1.1, scale=(1, 0.74, 1))                                         # belt
    ell(toon('HAT_BAND'), (0, front(BC, BR, 0, 23.4, 0.9), 23.4), (1.5, 0.5, 1.2))                           # buckle
    for z in (32.6, 29.0, 25.6):
        for x in (-2.8, 2.8): ell(toon('HAT_BAND'), (x, front(BC, BR, x, z, 0.3), z), (0.6, 0.4, 0.6))       # double-breasted
    ell(toon('WARM_WHITE'), (0, front(BC, BR, 0, 35.4, 0.15), 35.4), (2.0, 0.6, 2.4))                        # shirt
    ell(flat('#1E1714'), (0, front(BC, BR, 0, 35.0, 0.5), 35.0), (0.7, 0.4, 1.8))                            # tie
    for s in (-1, 1): ell(toon('OCHRE'), (s * 4.2, 0.4, 38.8), (2.6, 3.4, 3.6), rot=(0, s * -16, 0))         # collar turned up
    clap_arms('OCHRE', None)
    HC, HR = (0, 0, 45.6), (7.2, 6.8, 7.9)
    head(HC, HR)
    ell(toon('BLACK'), (0, 2.2, 50.0), (7.5, 6.2, 4.8))                                                       # hair slicked back
    for s in (-1, 1): ell(toon('BLACK'), (s * 6.4, 1.8, 47.4), (1.6, 3.4, 3.0))
    ell(build.toon('BLACK'), (-2.4, front(HC, HR, -2.4, 51.6, -0.4), 51.6), (3.8, 1.2, 1.4), rot=(0, 10, 0))  # the side part's wave (no rim inside the hair)
    face(HC, HR, (1.0, 0.4, 0.75), 46.0, (2.4, 0.8, 0.6), 48.0, -4)
    line(flat('#7A2E26'), [(x, front(HC, HR, x, z, 0.2), z) for x, z in ((-2.2, 41.9), (-1.0, 41.8), (0.2, 41.9), (1.4, 42.3))], 0.32)
    m = (1.9, front(HC, HR, 1.9, 42.2, 0.1), 42.2)
    capsule(toon('WARM_WHITE'), m, (5.0, m[1] - 2.6, 41.4), 0.42)                                             # the cigarette
    ell(toon('RED'), (5.2, m[1] - 2.8, 41.35), (0.5, 0.5, 0.5))                                               # its ember

def kierkegaard():
    """Søren Kierkegaard: tall and stooped, the head carried forward; a black tailcoat (the tails behind), a high white cravat, a tall black
    top hat over a shock of brown hair; a walking cane hooked on his arm; round, curious eyes under raised brows and a knowing smile.
    Accent: the cane's silver knob."""
    legs('BLACK', 'BLACK', top=20.5)
    ell(toon('BLACK'), (0, 0, 21.0), (7.2, 5.0, 3.6))
    BC, BR = (0, -0.6, 28.8), (7.6, 5.4, 9.4)
    ell(toon('BLACK'), BC, BR)                                                                                # tailcoat body
    for s in (-1, 1): ell(toon('BLACK'), (s * 2.6, 3.8, 15.4), (2.6, 1.3, 7.4), rot=(-8, 0, 0))              # the tails
    ell(toon('WARM_WHITE'), (0, front(BC, BR, 0, 36.0, 0.1), 36.0), (1.5, 0.6, 1.8))                         # shirt front, a narrow V above the hands
    torus(toon('PAINT'), (0, -0.8, 38.0), 3.2, 1.2)                                                           # high cravat
    ell(toon('PAINT'), (0, -3.8, 38.0), (1.3, 0.7, 1.0))                                                      # its knot, at the throat
    clap_arms('BLACK', None)
    cyl(toon('HAT'), (9.2, -6.0, 15.4), 0.55, 24.0)                                                           # the cane, hung from his left forearm
    ell(toon('SILVER'), (9.2, -6.0, 27.8), (1.0, 1.0, 1.0))                                                   # its knob
    HC, HR = (0, -1.4, 45.0), (7.2, 6.8, 7.9)                                                                 # head carried forward
    head(HC, HR)
    for s in (-1, 1):
        for k, z in enumerate((48.6, 46.2)):
            ell(toon('HAT'), (s * (6.9 + k * 0.5), -0.6, z), (2.4, 3.0, 2.6))                                 # the shock of hair at the sides
    face(HC, HR, (1.05, 0.4, 1.25), 45.8, (2.0, 0.8, 0.55), 49.0, 22)
    line(flat('#7A2E26'), [(x, front(HC, HR, x, z, 0.2), z) for x, z in ((-1.8, 41.7), (-0.6, 41.2), (0.6, 41.2), (1.8, 41.7), (2.6, 42.3))], 0.32)
    cyl(toon('BLACK'), (0, -1.2, 52.4), 8.4, 0.9)                                                             # top hat: brim
    cyl(toon('BLACK'), (0, -1.2, 58.2), 5.6, 11.4)                                                            # crown
    cyl(toon('HAT_BAND'), (0, -1.2, 53.8), 5.7, 1.6)                                                          # band

def zhuangzi():
    """Zhuangzi: a wide grey robe crossed at the chest (dark edging), a sash, great sleeves; black hair in a topknot held by a gold pin; a long
    thin grey beard and drooping moustache; eyes shut in two smiling crescents (the dreamer at ease). A gold butterfly on his shoulder: the
    butterfly dream. Accent: gold (the pin and the butterfly)."""
    for s in (-1, 1): ell(toon('BLACK'), (s * 3.2, -2.2, 1.1), (2.2, 3.6, 1.2), rot=(0, 0, s * 10))           # cloth shoes
    cone(toon('SILVER'), (0, 0, 1.6), (0, 0, 36.8), 10.4, 7.6); bpy.context.active_object.scale = (1, 0.78, 1)   # the robe
    BC, BR = (0, 0, 28.6), (8.0, 6.0, 9.2)
    ell(toon('SILVER'), BC, BR)
    torus(toon('HAT_BAND'), (0, 0, 22.0), 8.2, 1.2, scale=(1, 0.78, 1))                                       # sash
    pts = [(4.2 - 7.0 * k / 8, 37.6 - 12.4 * k / 8) for k in range(9)]                                         # crossed collar: his right over left
    for (x0, z0), (x1, z1) in zip(pts, pts[1:]):                                                              # one band, not beads
        capsule(toon('BLACK'), (x0, front(BC, BR, x0, z0, 0.2), z0), (x1, front(BC, BR, x1, z1, 0.2), z1), 0.75)
    clap_arms('SILVER', None, sleeve='SILVER')
    HC, HR = (0, 0, 45.4), (7.2, 6.8, 7.9)
    head(HC, HR)
    ell(toon('BLACK'), (0, 1.2, 49.4), (7.4, 6.4, 4.8))                                                       # hair, combed up
    ell(toon('BLACK'), (0, 0.8, 55.0), (2.6, 2.6, 2.6))                                                       # topknot
    capsule(toon('GOLD'), (-4.0, 0.8, 55.0), (4.0, 0.8, 55.0), 0.4)                                           # its pin
    for s in (-1, 1):                                                                                         # eyes shut, smiling crescents
        line(flat('#1E1714'), [(s * xx, front(HC, HR, s * xx, zz, 0.25), zz) for xx, zz in ((1.8, 45.6), (2.6, 46.2), (3.4, 46.3), (4.2, 45.8))], 0.3)
        ell(toon('PAINT_DIM'), (s * 3.2, front(HC, HR, s * 3.2, 48.6, 0.25), 48.6), (2.2, 0.7, 0.6), rot=(0, s * 10, 0))   # grey brows
        line(toon('PAINT_DIM'), [(s * xx, front(HC, HR, s * xx, zz, 0.4), zz) for xx, zz in ((0.8, 42.8), (2.0, 42.2), (2.9, 40.8), (3.3, 39.2))], 0.42)
    cone(toon('PAINT_DIM'), (0, front(HC, HR, 0, 39.4, 0.2), 39.4), (0, -7.4, 30.6), 1.7, 0.35)              # long thin beard
    for s in (-1, 1): ell(toon('GOLD'), (8.6 + s * 1.2, -1.6, 41.2), (1.5, 0.3, 1.1), rot=(0, s * 30, 0))     # the butterfly's wings
    ell(toon('BLACK'), (8.6, -1.6, 41.0), (0.3, 0.3, 0.9))                                                    # its body

FIGS = dict(dazai=dazai, nietzsche=nietzsche, camus=camus, kierkegaard=kierkegaard, zhuangzi=zhuangzi)

# ---------------------------------------------------------------- render (the route of mirror_figures.py, session 56)
def build_into(name, x):
    fn = build.clown if name == 'clown' else FIGS[name]
    root = bpy.data.objects.new('root_' + name, None); bpy.context.scene.collection.objects.link(root)
    build.ROOT = root; fn(); root.location.x = x
    return root

def shoot(path, w_units, h_units, ppu, z_mid):
    sc = bpy.context.scene
    sc.render.resolution_x, sc.render.resolution_y = int(round(w_units * ppu)), int(round(h_units * ppu))
    cam = sc.camera; cam.data.ortho_scale = max(w_units, h_units); cam.location.z = z_mid
    sc.render.filepath = path; bpy.ops.render.render(write_still=True)

def fresh():
    build.reset(); build._mats.clear()
    bpy.context.scene.render.dither_intensity = 0.0                       # exact ramp colours in the PNGs (for the palette check)

def tris():
    n = 0
    for o in bpy.context.scene.objects:
        if o.type == 'MESH':
            o.data.calc_loop_triangles(); n += len(o.data.loop_triangles)
    return n

PAL = sorted({h.upper() for r in RAMPS.values() for h in r} | {h.upper() for h in FLATS})
PAL_RGB = [tuple(int(h[i:i + 2], 16) for i in (1, 3, 5)) for h in PAL]

def colours(path):
    """Distinct colours of the opaque pixels; how many sit off every palette colour by more than 3 per channel."""
    from PIL import Image
    im = Image.open(path).convert('RGBA'); px = [p[:3] for p in im.getdata() if p[3] == 255]
    cs = {}
    for p in px: cs[p] = cs.get(p, 0) + 1
    off = sum(c for p, c in cs.items() if min(max(abs(p[0] - q[0]), abs(p[1] - q[1]), abs(p[2] - q[2])) for q in PAL_RGB) > 3)
    near = {min(range(len(PAL_RGB)), key=lambda i: sum((p[j] - PAL_RGB[i][j]) ** 2 for j in range(3))) for p in cs}
    return len(cs), len(near), off, len(px)

def views(out, names):
    C = CONFIG; F = C['frame']
    from PIL import Image
    for name in names:
        fresh()
        r = build_into(name, 0)
        n = tris()
        for view, yaw in (('front', 0), ('three_quarter', -35)):
            if name == 'clown' and view != 'front': continue
            r.rotation_euler = (0, 0, math.radians(yaw))
            shoot(os.path.join(out, f'{name}_{view}.png'), F, F, C['ppu'], F / 2 - 1)
        r.rotation_euler = (0, 0, 0)
        if name != 'clown':
            bpy.ops.export_scene.gltf(filepath=os.path.join(out, f'{name}.glb'), export_format='GLB')
        dc, dn, off, npx = colours(os.path.join(out, f'{name}_front.png'))
        a = Image.open(os.path.join(out, f'{name}_front.png')).split()[3].getbbox()
        tag = 'CLOWN' if name == 'clown' else 'FIG ' + name
        print(f'{tag} tris {n} colours {dc} palette_colours {dn} offpal {off} of {npx} px native_h {a[3] - a[1]} px at {C["ppu"]} px/unit')

def lineup(out, names):
    import numpy as np
    from PIL import Image
    C = CONFIG; F = C['frame']
    fresh()
    for name in names: build_into(name, C['xs'][name])
    shoot(os.path.join(out, 'lineup_front.png'), C['lineup_w'], F, C['lineup_ppu'], F / 2 - 1)
    im = Image.open(os.path.join(out, 'lineup_front.png')).convert('RGBA')
    alpha = im.split()[3].point(lambda v: 255 if v > 0 else 0)
    xs = sorted(C['xs'].items(), key=lambda kv: kv[1]); W = im.width; ppu = C['lineup_ppu']
    def slot(name):
        i = [k for k, _ in xs].index(name)
        lo = -C['lineup_w'] / 2 if i == 0 else (xs[i - 1][1] + xs[i][1]) / 2
        hi = C['lineup_w'] / 2 if i == len(xs) - 1 else (xs[i][1] + xs[i + 1][1]) / 2
        return int((lo + C['lineup_w'] / 2) * ppu), int((hi + C['lineup_w'] / 2) * ppu)
    bb = {}
    for name in names:
        x0, x1 = slot(name); b = alpha.crop((x0, 0, x1, im.height)).getbbox()
        bb[name] = (x0 + b[0], b[1], x0 + b[2], b[3])
        if b[0] == 0 or x0 + b[2] == x1: print(f'TOUCH {name} slot edge')
    ch = bb['clown'][3] - bb['clown'][1]
    k = C['play_h'] / ch
    bg = Image.new('RGBA', im.size, C['bg'] + (255,)); bg.alpha_composite(im)
    size = (max(1, round(W * k)), max(1, round(im.height * k)))
    small = bg.resize(size, Image.BOX).convert('RGB'); small_a = alpha.resize(size, Image.BOX)
    small.save(os.path.join(out, 'lineup_play.png'))
    small.resize((small.width * 4, small.height * 4), Image.NEAREST).save(os.path.join(out, 'lineup_play_x4.png'))
    S = np.asarray(small).astype(np.int32); A = np.asarray(small_a)
    contrast(np.asarray(im.resize(size, Image.BOX).convert('RGB')).astype(np.float64), A, bb, k, names)
    for name in names:
        x0, y0, x1, y1 = bb[name]
        X0, Y0, X1, Y1 = int(x0 * k), int(y0 * k), int(math.ceil(x1 * k)), int(math.ceil(y1 * k))
        m = A[Y0:Y1, X0:X1] >= 128
        rows = np.where(m.any(axis=1))[0]; ph = int(rows[-1] - rows[0] + 1) if len(rows) else 0
        if name == 'clown': print(f'PLAY clown {ph} px (play_h {C["play_h"]}); lineup {ch} px')
        else: print(f'RATIO {name} {(y1 - y0) / ch:.3f} range {C["h_range"][0]}..{C["h_range"][1]} height {(y1 - y0) / ppu:.1f} units; play {ph} px')

def lum(rgb):
    """WCAG relative luminance of an sRGB array (..., 3) in 0..255."""
    c = rgb / 255.0
    c = np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
    return c[..., 0] * 0.2126 + c[..., 1] * 0.7152 + c[..., 2] * 0.0722

def contrast(fig, A, bb, k, names):
    """Owner 30 Nov 00:06 ("Dazai and Kierkegaard are dark against the ending's black ... solve these"): at play size on CONFIG bg, the share of
    each figure's outline pixels (opaque, touching the clear) and of all its pixels at 3:1 or more against the backdrop (cocolito: ink >= 3:1)."""
    Lb = lum(np.array(CONFIG['bg'], dtype=np.float64))
    for name in names:
        x0, y0, x1, y1 = bb[name]
        X0, Y0, X1, Y1 = int(x0 * k), int(y0 * k), int(math.ceil(x1 * k)), int(math.ceil(y1 * k))
        m = A[Y0:Y1, X0:X1] >= 200
        pad = np.pad(m, 1, constant_values=False)
        edge = m & ~(pad[:-2, 1:-1] & pad[2:, 1:-1] & pad[1:-1, :-2] & pad[1:-1, 2:])
        L = lum(fig[Y0:Y1, X0:X1]); cr = (np.maximum(L, Lb) + 0.05) / (np.minimum(L, Lb) + 0.05)
        print(f'CONTRAST {name} edge {100.0 * (cr[edge] >= 3).mean():.1f}% all {100.0 * (cr[m] >= 3).mean():.1f}% at 3:1 on bg')

def main(out):
    os.makedirs(out, exist_ok=True)
    names = ['clown'] + list(FIGS)
    views(out, names)
    lineup(out, names)
    print('RENDERED all')

if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, 'renders', 's57_true'))
