"""Mirror World figures (session 56 batch 3; owner 29 Nov 19:09: "the Sergeant, Weigher, Neighbour and Double in the approved style for your
yes or no, then the swap. use /cocolito ... do not veer off the style."). One sample each for approval, NOT in the game (rule 4).
New art in the saved style from its own values and generator: build.py's primitives, toon emission ramps (palette.py), light and bands,
unchanged; the Mirror ramps (M_PALE, M_MID, M_DARK) carry every figure, as on the Performer and the Clinger; one accent each at most.
Original designs (lead's reading in each docstring); heights set from N1.<figure>.h over the clown's 1.79 m (night1.html N1 config).
Outputs (to OUT, default renders/s56_mirror/): <fig>_front.png, <fig>_three_quarter.png (1024, 80-unit frame), <fig>.glb (uncompressed),
clown_front.png (the approved clown, same frame, for the colour count), lineup_front.png (clown and the four, same scale),
lineup_play.png (box-reduced so the clown is CONFIG play_h px, his height in the Mirror World arena on a 1280x720 desk screen),
lineup_play_x4.png (4x nearest). Prints FIG / CLOWN / PLAY lines read by web/step0/art/s56_mirror_samples_ci.cjs.
Run: python3 -I mirror_figures.py [OUT]"""
import math, os, sys
import bpy
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import build
from build import ell, cone, cyl, torus, capsule, arc, on_surface
from palette import RAMPS, FLATS

def toon(n): return build.toon(n)
def flat(h): return build.flat(h)

CONFIG = dict(
    # the clown's height in the Mirror World arena, desk 1280x720, px: camera N1.mwCamPos [0, 5.6, 12.6] (night1.html 1117), aim at him
    # (mwLookH 0.9), fov 2 atan(mwFrame 2.4 / distance) clamped 24..50 (mwCamera, night1.html 6942); clown 1.79 m at the arena centre
    play_h=211,
    # close views: frame (units) and px per unit (80 x 12.8 = 1024 px)
    frame=80, ppu=12.8,
    # lineup: px per unit, width (units), x of each figure (units); the Double stands beside him
    lineup_ppu=8, lineup_w=216,
    xs=dict(clown=-88, double=-52, sergeant=-12, weigher=36, neighbour=86),
    # height targets over the clown (59.7 units = 1.79 m, N1.clownUnits): N1.sergeant.h 2.1, weigher.h 1.4, neighbour.h 1.85, double.h 1.75
    target=dict(sergeant=2.1 / 1.79, weigher=1.4 / 1.79, neighbour=1.85 / 1.79, double=1.75 / 1.79),
    # Mirror World backdrop under the play-size lineup (GDD style line: Mirror backdrop #11272B)
    bg=(0x11, 0x27, 0x2B),
)

def front_y(parts, x, z, push=0.0):
    """Frontmost (-y) surface over several ellipsoids (centre, radii) at (x, z)."""
    ys = [on_surface(c, r, x, z, push) for c, r in parts if 1 - ((x - c[0]) / r[0]) ** 2 - ((z - c[2]) / r[2]) ** 2 > 0]
    return min(ys) if ys else 0.0

# ---------------------------------------------------------------- the Sergeant
def sergeant():
    """The Sergeant (soldier drill; attacks to a beat, like the whiteface's calls): the whiteface's barking grown into a drill master.
    Rigid attention: heels together, toes out, barrel chest thrust forward, one arm pinned to the seam, the other gripping the pace
    stick upright. A tall shako with a white plume. The whiteface's colourless painted face, but the brows driven down, a moustache
    and a mouth wide open on the shout. Accent: crimson (sash, cuffs, trouser stripes, shako band, stick knob) - the whiteface's colour."""
    for s in (-1, 1):
        ell(toon('M_DARK'), (s * 3.4, -2.4, 1.6), (2.6, 5.0, 1.8), rot=(0, 0, s * 22))            # boots, heels together, toes out
        cone(toon('M_DARK'), (s * 3.4, 0, 2.0), (s * 3.4, 0, 10.0), 2.9, 2.7)                     # boot shafts
        cone(toon('M_MID'), (s * 3.4, 0, 9.5), (s * 3.9, 0, 24.0), 2.7, 3.5)                      # trousers
        capsule(toon('CRIMSON'), (s * 6.1, -0.2, 10.6), (s * 7.3, -0.2, 22.8), 0.45)               # stripe on the outer seam
    ell(toon('M_MID'), (0, 0, 24.5), (8.2, 5.6, 3.6))                                              # hips
    CH = [((0, -0.6, 34.0), (10.4, 7.0, 10.2)), ((0, -2.6, 36.5), (8.4, 5.6, 6.4))]
    for c, r in CH: ell(toon('M_MID'), c, r)                                                       # barrel chest, thrust forward
    torus(toon('M_PALE'), (0, -0.6, 27.0), 7.8, 0.9, scale=(1, 0.68, 1))                          # belt
    ell(toon('M_PALE'), (0, front_y(CH, 0, 27.0, 0.6), 27.0), (1.7, 0.6, 1.3))                     # buckle
    for x in (-3.4, 3.4):
        for z in (30.6, 33.6, 36.6, 39.6):
            ell(toon('M_PALE'), (x, front_y(CH, x, z, 0.1), z), (0.65, 0.5, 0.65))                # two rows of buttons
    for k in range(13):                                                                            # sash: his left shoulder to his right hip
        t = k / 12; x, z = 7.4 - 14.6 * t, 41.6 - 13.4 * t
        ell(toon('CRIMSON'), (x, front_y(CH, x, z, 0.35), z), (1.45, 0.7, 1.45))
    for s in (-1, 1):
        ell(toon('M_MID'), (s * 8.6, 0, 41.4), (3.6, 3.6, 3.2))                                    # shoulders
        ell(toon('M_PALE'), (s * 9.2, 0, 43.0), (3.6, 3.2, 1.5))                                   # epaulettes
        for k in range(5):
            x = s * (6.8 + k * 1.15)
            ell(toon('M_PALE'), (x, -2.0, 40.9), (0.5, 0.5, 1.3))                                   # fringe (one ellipsoid each: triangles)
    cyl(toon('M_DARK'), (0, 0, 45.0), 4.4, 3.2)                                                    # high collar
    # his right arm pinned to the seam (screen left), white glove, crimson cuff
    cone(toon('M_MID'), (-10.2, 0, 41.5), (-11.4, 0, 27.5), 2.7, 2.4)
    torus(toon('CRIMSON'), (-11.4, 0, 28.4), 2.35, 0.7)
    ell(toon('PAINT'), (-11.5, 0, 25.6), (2.2, 2.0, 2.4))
    # his left hand grips the pace stick, upright, resting on the floor in front of his side (the stick is what thrusts)
    cone(toon('M_MID'), (10.2, 0, 41.5), (12.2, -1.0, 32.5), 2.7, 2.5)
    ell(toon('M_MID'), (12.2, -1.0, 32.5), (2.5, 2.5, 2.5))
    cone(toon('M_MID'), (12.2, -1.0, 32.5), (11.6, -5.4, 29.6), 2.5, 2.3)
    cyl(toon('M_DARK'), (11.5, -6.8, 26.5), 0.75, 51.0)                                            # the stick, floor to 52
    ell(toon('CRIMSON'), (11.5, -6.8, 52.6), (1.4, 1.4, 1.4))                                      # its knob
    torus(toon('CRIMSON'), (11.6, -5.4, 29.6), 2.3, 0.7).rotation_euler = (math.radians(-56), 0, 0)              # cuff, square to the forearm
    ell(toon('PAINT'), (11.5, -6.6, 29.4), (2.3, 2.2, 2.4))                                        # glove round the stick
    # head: the whiteface's colourless paint, a square jaw pushed forward
    HC, HR = (0, -0.6, 52.0), (6.6, 6.2, 7.0)
    JC, JR = (0, -1.8, 47.8), (5.4, 4.8, 3.0)
    ell(toon('PAINT'), HC, HR); ell(toon('PAINT'), JC, JR)
    for s in (-1, 1):
        ell(toon('PAINT'), (s * 6.6, 0, 51.6), (1.0, 1.4, 1.8))                                    # ears
        x = s * 2.6
        ell(flat('#071315'), (x, on_surface(HC, HR, x, 52.5, 0.25), 52.5), (1.3, 0.4, 0.7))       # narrowed eyes
        bx, bz = s * 2.8, 54.2                                                                     # brow, inner end driven down
        ell(flat('#11272B'), (bx, on_surface(HC, HR, bx, bz, 0.3), bz), (2.5, 0.9, 0.75), rot=(0, -s * 25, 0))
        mx = s * 2.1
        ell(toon('M_DARK'), (mx, front_y([(HC, HR), (JC, JR)], mx, 49.0, 0.5), 49.0), (2.5, 1.0, 1.0), rot=(0, -s * 15, 0))   # moustache
    ell(toon('PAINT'), (0, on_surface(HC, HR, 0, 50.6, 0.7), 50.6), (0.9, 0.9, 1.1))               # nose
    ell(flat('#071315'), (0, on_surface(JC, JR, 0, 46.9, 0.2), 46.9), (1.9, 0.4, 1.4))             # the shout
    ell(flat('#6A1D29'), (0, on_surface(JC, JR, 0, 46.4, 0.45), 46.4), (1.1, 0.4, 0.6))            # tongue
    # shako, peak, badge, crimson band, white plume
    cone(toon('M_DARK'), (0, 0.4, 56.4), (0, 0.6, 64.4), 5.6, 6.4)
    torus(toon('CRIMSON'), (0, 0.4, 57.3), 5.75, 0.6)
    ell(toon('M_DARK'), (0, -5.2, 56.6), (5.0, 3.2, 0.6), rot=(12, 0, 0))
    ell(toon('M_PALE'), (0, -5.8, 60.6), (1.6, 0.5, 2.0))
    ell(toon('PAINT'), (0, 0.6, 65.4), (1.4, 1.4, 1.4))
    cone(toon('PAINT'), (0, 0.6, 65.4), (0, 1.6, 70.2), 1.5, 0.3)

# ---------------------------------------------------------------- the Weigher
def weigher():
    """The Weigher (talking scale; grows heavier the more Laughs he holds; rises and drops to crush): not the stage's talking scale
    (a tall crimson column with a speaking dial) but what it becomes in the Mirror: a squat cast-iron weight on four claw feet, too
    heavy to lift, long arms dragging two weighing pans, a coin slot for a mouth turned down, and on top a dial tilted up toward him that
    is one heavy-lidded eye, its needle growing from the pupil (the needle swings with the Laughs he holds; the room is seen from above).
    Accent: the crimson needle only."""
    for x, y in ((-9.0, -6.0), (9.0, -6.0), (-9.0, 6.0), (9.0, 6.0)):
        ell(toon('M_DARK'), (x, y, 1.6), (3.0, 3.6, 1.6))                                          # claw feet
    cone(toon('M_DARK'), (0, 0, 2.0), (0, 0, 25.0), 14.0, 10.2, yscale=0.85)                        # the iron weight
    torus(toon('M_MID'), (0, 0, 5.0), 13.5, 1.0, scale=(1, 0.85, 1))
    torus(toon('M_MID'), (0, 0, 12.0), 12.4, 0.8, scale=(1, 0.85, 1))
    torus(toon('M_MID'), (0, 0, 25.0), 10.2, 1.4, scale=(1, 0.85, 1))
    cyl(toon('M_MID'), (0, 0, 25.6), 10.0, 1.2, scale=(1, 0.85, 1))
    def body_front(x, z, push):
        r = 14.0 - (z - 2.0) / 23.0 * 3.8
        return -0.85 * math.sqrt(max(r * r - x * x, 0.1)) - push
    ell(toon('M_MID'), (0, body_front(0, 18.0, -0.1), 18.0), (5.0, 0.7, 2.0))                      # the slot's plate
    arc(flat('#040C0E'), [(x, body_front(x, 18.0 - 0.07 * x * x, 0.45), 18.0 - 0.07 * x * x)      # coin slot, a mouth turned down
                          for x in (-3.0, -1.5, 0.0, 1.5, 3.0)], (0.95, 0.4, 0.5))
    for s in (-1, 1):
        ell(toon('M_DARK'), (s * 10.8, 0, 22.5), (3.4, 3.4, 3.4))                                  # shoulders
        cone(toon('M_DARK'), (s * 12.0, 0, 21.0), (s * 16.6, -3.0, 8.0), 2.4, 1.8)                 # long arms, dragging
        ell(toon('M_DARK'), (s * 16.6, -3.0, 8.0), (1.9, 1.9, 1.9))
        cone(toon('M_DARK'), (s * 16.6, -3.0, 8.0), (s * 17.0, -3.4, 4.6), 1.0, 1.0)
        ell(toon('M_PALE'), (s * 17.0, -3.4, 4.0), (4.8, 4.8, 1.1))                                 # weighing pans for hands
        ell(toon('M_MID'), (s * 17.0, -3.4, 4.75), (3.6, 3.6, 0.5))
    cone(toon('M_DARK'), (0, 0, 26.0), (0, 1.0, 36.0), 4.0, 3.0)                                   # neck
    # the dial, tilted up toward him by TH degrees: n its facing, e1 across, e2 up the face
    TH = 50.0; t = math.radians(TH)
    D = (0.0, 1.0, 37.2); n = (0.0, -math.sin(t), math.cos(t)); e2 = (0.0, math.cos(t), math.sin(t))
    P = lambda a, b, c: (D[0] + a, D[1] + b * e2[1] + c * n[1], D[2] + b * e2[2] + c * n[2])   # a along e1 (x), b along e2, c along n
    R = (TH, 0, 0)
    cyl(toon('M_DARK'), D, 9.6, 3.6, rot=R)
    torus(toon('M_PALE'), P(0, 0, 1.8), 8.8, 0.9).rotation_euler = (t, 0, 0)
    cyl(toon('PAINT'), P(0, 0, 1.85), 8.0, 0.4, rot=R)
    for k in range(9):                                                                             # ticks round the lower half
        a = math.radians(100 + 20 * k); rr = 6.5
        ell(flat('#11272B'), P(rr * math.sin(a), rr * math.cos(a), 2.15), (0.6 if k % 4 == 0 else 0.42,) * 2 + (0.2,), rot=R)
    ell(toon('M_MID'), P(0, 0, 2.15), (3.3, 3.3, 0.25), rot=R)                                     # iris
    ell(flat('#071315'), P(0, 0, 2.4), (1.9, 1.9, 0.25), rot=R)                                    # pupil
    ell(flat('#F4F4F2'), P(-0.8, 0.8, 2.6), (0.5, 0.5, 0.2), rot=R)                                # glint
    a = math.radians(128)
    cone(toon('CRIMSON'), P(0, 0, 2.6), P(6.2 * math.sin(a), 6.2 * math.cos(a), 2.6), 0.7, 0.15)   # the needle, from the pupil
    ell(toon('M_DARK'), P(0, 5.6, 2.2), (8.4, 4.0, 0.7), rot=R)                                    # heavy lid over the top of the eye
    ell(toon('M_PALE'), P(0, 10.4, 0.0), (1.5, 1.5, 1.5))                                          # finial

# ---------------------------------------------------------------- the Neighbour
def neighbour():
    """The Neighbour (tit-for-tat; breaks something of yours each time you hit it; hammer swing): the nice man next door. Slippers,
    pressed slacks, a buttoned cardigan over shirt and tie, combed hair; one hand up in a friendly wave, the other holding a hammer down
    at his side. His glasses catch the light, so his eyes never show; only the polite smile. Real skin, not paint: the pale Mirror
    ramp. No warm accent (the hammer head is the silver ramp)."""
    for s in (-1, 1):
        ell(toon('M_DARK'), (s * 3.2, -2.2, 1.4), (2.5, 4.4, 1.5), rot=(0, 0, s * 8))              # slippers
        cone(toon('M_DARK'), (s * 3.3, 0, 2.4), (s * 3.4, 0, 24.0), 2.5, 2.9)                      # pressed slacks
    BC, BR = (0, -1.4, 27.5), (8.6, 6.8, 6.6)
    ell(toon('M_MID'), BC, BR)                                                                     # soft middle
    cone(toon('M_MID'), (0, 0, 22.5), (0, 0, 43.0), 9.4, 8.0, yscale=0.74)                         # cardigan
    def card_front(x, z, push):
        r = 9.4 - (z - 22.5) / 20.5 * 1.4
        y = -0.74 * math.sqrt(max(r * r - x * x, 0.1))
        t = 1 - ((x - BC[0]) / BR[0]) ** 2 - ((z - BC[2]) / BR[2]) ** 2
        if t > 0: y = min(y, BC[1] - BR[1] * math.sqrt(t))
        return y - push
    ell(toon('PAINT'), (0, card_front(0, 39.0, 0.05), 39.0), (2.4, 0.5, 4.2))                      # shirt in the cardigan's V
    ell(toon('M_DARK'), (0, card_front(0, 38.0, 0.45), 38.0), (0.9, 0.4, 2.8))                     # tie
    for s in (-1, 1):
        ell(toon('PAINT'), (s * 1.7, card_front(s * 1.7, 42.4, 0.3), 42.4), (1.6, 0.6, 1.0), rot=(0, s * 30, 0))   # shirt collar points
        for z in (25.0, 28.0, 31.0, 34.0):
            ell(toon('M_PALE'), (s * 2.8, card_front(s * 2.8, z, 0.1), z), (0.55, 0.45, 0.55))    # buttons down both edges
        ell(toon('M_MID'), (s * 7.4, 0, 41.6), (3.3, 3.3, 3.0))                                    # narrow sloped shoulders
    torus(toon('M_MID'), (0, 0, 43.4), 4.3, 1.1, scale=(1, 0.85, 1))                               # cardigan collar
    cyl(toon('M_PALE'), (0, 0, 45.4), 2.6, 3.4)                                                    # neck
    # the wave (screen left): elbow down, hand up and open
    cone(toon('M_MID'), (-8.4, 0, 41.2), (-12.6, -1.0, 33.6), 2.4, 2.2)
    ell(toon('M_MID'), (-12.6, -1.0, 33.6), (2.2, 2.2, 2.2))
    cone(toon('M_MID'), (-12.6, -1.0, 33.6), (-13.6, -3.4, 42.6), 2.2, 2.0)
    ell(toon('M_PALE'), (-13.8, -3.8, 44.8), (1.9, 1.1, 2.4))
    for k, dx in enumerate((-1.2, -0.4, 0.4, 1.2)):
        capsule(toon('M_PALE'), (-13.8 + dx, -3.9, 46.2), (-13.8 + dx * 1.25, -3.9, 48.2 - abs(dx) * 0.5), 0.42)
    capsule(toon('M_PALE'), (-12.2, -3.9, 44.4), (-11.0, -3.9, 45.8), 0.45)                        # thumb
    # the other hand holds the hammer down at his side (screen right)
    cone(toon('M_MID'), (8.4, 0, 41.2), (10.4, 0.6, 32.0), 2.4, 2.2)
    ell(toon('M_MID'), (10.4, 0.6, 32.0), (2.2, 2.2, 2.2))
    cone(toon('M_MID'), (10.4, 0.6, 32.0), (10.8, 0.2, 24.6), 2.2, 2.0)
    cone(toon('M_PALE'), (10.9, -0.2, 25.0), (11.2, -0.6, 9.6), 0.6, 0.6)                          # handle
    cyl(toon('SILVER'), (11.2, -0.6, 8.6), 1.7, 6.4, rot=(0, 90, 0))                               # hammer head
    ell(toon('M_PALE'), (10.9, 0.0, 23.0), (1.9, 1.9, 2.2))                                        # fist round the handle
    # head: real skin (pale), combed hair, glasses that catch the light, a polite smile
    HC, HR = (0, -0.4, 53.8), (6.4, 6.0, 7.0)
    ell(toon('M_PALE'), HC, HR)
    ell(toon('M_DARK'), (0, 1.0, 56.8), (6.8, 6.2, 4.8))                                           # hair
    ell(toon('M_DARK'), (-1.2, on_surface(HC, HR, -1.2, 58.8, -1.2), 58.8), (5.4, 3.0, 1.8), rot=(0, -10, 0))   # combed over
    for s in (-1, 1):
        ell(toon('M_PALE'), (s * 6.4, 0, 53.4), (1.0, 1.4, 1.8))                                   # ears
        x, z = s * 2.6, 54.0; y = on_surface(HC, HR, x, z, 0.5)
        ell(flat('#F4F4F2'), (x, y, z), (1.9, 0.4, 1.6))                                           # lenses: white glare, no eyes
        torus(toon('M_DARK'), (x, y + 0.1, z), 2.0, 0.35, scale=(1, 0.85, 1)).rotation_euler = (math.radians(90), 0, 0)
        capsule(toon('M_DARK'), (s * 4.5, y + 1.0, z + 0.2), (s * 6.3, 0.2, z + 0.4), 0.3)          # temple arms
    capsule(toon('M_DARK'), (-0.7, on_surface(HC, HR, 0, 54.4, 0.6), 54.4), (0.7, on_surface(HC, HR, 0, 54.4, 0.6), 54.4), 0.3)
    ell(toon('M_PALE'), (0, on_surface(HC, HR, 0, 52.0, 0.8), 52.0), (1.0, 1.0, 1.3))              # nose
    arc(flat('#071315'), [(x, on_surface(HC, HR, x, 49.75 + 0.13 * x * x, 0.2), 49.75 + 0.13 * x * x)  # the polite smile, one line
                          for x in (-2.0, -1.35, -0.7, 0.0, 0.7, 1.35, 2.0)], (0.62, 0.35, 0.42))

# ---------------------------------------------------------------- the Double
DOUBLE_RAMPS = dict(SKIN='M_PALE', SKIN_LID='M_PALE', WARM_WHITE='M_PALE', PAINT='PAINT', OCHRE='M_MID', HAT='M_DARK', SHOE='M_DARK',
                    RUST_HAIR='M_MID', RUST_DARK='M_DARK', RED='M_PALE')
DOUBLE_FLATS = {'#F4F4F2': '#F4F4F2', '#1E1714': '#071315', '#3D332D': '#11272B', '#E88A72': '#6E8D94', '#7A2E26': '#071315'}

def double():
    """The Double (mirror routine; copies his moves a beat behind): him, thrown back. Lead's default: his own approved model, built by
    build.clown() unchanged, through the Mirror ramps (DOUBLE_RAMPS, DOUBLE_FLATS) and mirrored left to right; no warm colour left on
    him, not even the nose. A recolour of the clown on purpose (the figure IS him); distinct from the Performer (arms flung up, white
    face, red grin) by his own closed off-stage pose and frown."""
    t0, f0 = build.toon, build.flat
    build.toon = lambda n: t0(DOUBLE_RAMPS.get(n, n)); build.flat = lambda h: f0(DOUBLE_FLATS.get(h, h))
    try: build.clown()
    finally: build.toon, build.flat = t0, f0

FIGS = dict(sergeant=sergeant, weigher=weigher, neighbour=neighbour, double=double)
MIRROR = dict(double=True)

# ---------------------------------------------------------------- render and measure
def build_into(name, x):
    fn = build.clown if name == 'clown' else FIGS[name]
    root = bpy.data.objects.new('root_' + name, None); bpy.context.scene.collection.objects.link(root)
    build.ROOT = root; fn(); root.location.x = x
    if MIRROR.get(name): root.scale.x = -1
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

def main(out):
    os.makedirs(out, exist_ok=True)
    C = CONFIG; F = C['frame']
    from PIL import Image
    names = ['clown'] + list(FIGS)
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
    # the lineup: the approved clown and the four, same scale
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
        bb[name] = (x0 + b[0], b[1], x0 + b[2], b[3]);
        if b[0] == 0 or x0 + b[2] == x1: print(f'TOUCH {name} slot edge')
    ch = bb['clown'][3] - bb['clown'][1]
    k = C['play_h'] / ch
    bg = Image.new('RGBA', im.size, C['bg'] + (255,)); bg.alpha_composite(im)
    size = (max(1, round(W * k)), max(1, round(im.height * k)))
    small = bg.resize(size, Image.BOX).convert('RGB'); small_a = alpha.resize(size, Image.BOX)
    small.save(os.path.join(out, 'lineup_play.png'))
    small.resize((small.width * 4, small.height * 4), Image.NEAREST).save(os.path.join(out, 'lineup_play_x4.png'))
    import numpy as np
    S = np.asarray(small).astype(np.int32); A = np.asarray(small_a)
    play_clown = None
    for name in names:
        x0, y0, x1, y1 = bb[name]
        X0, Y0, X1, Y1 = int(x0 * k), int(y0 * k), int(math.ceil(x1 * k)), int(math.ceil(y1 * k))
        sub = S[Y0:Y1, X0:X1]; m = A[Y0:Y1, X0:X1] >= 128
        rows = np.where(m.any(axis=1))[0]; ph = int(rows[-1] - rows[0] + 1) if len(rows) else 0
        key = sub[..., 0] * 65536 + sub[..., 1] * 256 + sub[..., 2]
        pad = np.pad(key, 1, constant_values=-1)
        iso = np.ones_like(m)
        for dy in (-1, 0, 1):
            for dx in (-1, 0, 1):
                if dy == 0 and dx == 0: continue
                iso &= pad[1 + dy:1 + dy + key.shape[0], 1 + dx:1 + dx + key.shape[1]] != key
        iso_pct = 100.0 * (iso & m).sum() / max(1, m.sum())
        ncol = len(np.unique(key[m]))
        h_units = (y1 - y0) / ppu
        ratio = (y1 - y0) / ch
        if name == 'clown':
            play_clown = ph
            print(f'PLAY clown {ph} px (play_h {C["play_h"]}); lineup {ch} px; isolated {iso_pct:.1f}% colours {ncol} at play size')
        else:
            print(f'RATIO {name} {ratio:.3f} target {C["target"][name]:.3f} height {h_units:.1f} units; play {ph} px isolated {iso_pct:.1f}% colours {ncol} at play size')
    print('RENDERED all')

if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, 'renders', 's56_mirror'))
