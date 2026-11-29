# The Clown and the Mirror: art style package

Status: nothing here is marked approved. The reference study measured dimmed phone screenshots, so its absolute colours are unreliable (hue and proportions hold). Original image files would let the colour half be re-run with the same scripts.

## Folders
1_study/            Reference study (Sad-Clown-Reference-Study.md), pose sheet, palettes, measure.json, and the measuring scripts (crops, measure, pose_sheet, grid tests).
2_pixel_sprites/    2D pixel route: sprites.py (engine + 4 characters), check.py (quality gates), v2 sample zip, rendered outputs (out/), older versions of the script.
3_blender_3d/       3D route: build.py (procedural models), palette.py (colour ramps), render3d.py (PBR stills, turntables, GLB export), convert.py (3D to pixel conversion with gates).
  renders3d/          Final 3D stills (front, three-quarter, side, back), turntable GIFs, .glb and .blend for clown, whiteface, performer, clinger.
  pixel_renders/, pixel_conversions/   Earlier toon-shaded and 3D-to-pixel attempts (superseded by the true 3D route).
4_viewer/           three.js cast viewer (cast-viewer.html) with models as .glb and base64 .txt.
5_research/         Report on how clowns portray negative emotion, plus the four research notes files.
6_references/       Your 12 reference screenshots and the crops used for measuring.

## Style in brief
- Two worlds, one cast. Stage is warm (ochre hue about 75, low chroma, footlight). Mirror World is cold (teal-blue hue about 220, low chroma): bg #11272B, mid #234249 / #44666E, light #9DB5BB, deep #071315.
- Stage spot #FBD190 and wood #DA9F69 (revised values; the first proposals were about twice as saturated as any reference).
- Painted white face reads colourless against warm skin; red mouth and nose near hue 40.
- Performing vs suffering is posture: wide planted stance, hands out, gaze at the audience, versus feet together, hands clasped low, gaze away. Costume does not change.
- Blouse about 3 heads wide on every figure, hem at 57 to 66% of height, ankles visible.
- Cast: clown (stage), whiteface partner (stage), the Performer (Mirror), the Clinger (Mirror, scaled 1.35 and lifted). Distinct characters, not recolours.
- Palette ramps (light, base, shadow, deep) are in 3_blender_3d/palette.py.

## Rebuilding
Blender models: pip install bpy, then `python3 -I render3d.py clown --turntable` from 3_blender_3d/ (names: clown, whiteface, performer, clinger).
Pixel sprites: `python3 -I sprites.py` then `check.py` from 2_pixel_sprites/.
Viewer: open 4_viewer/index.html; it loads three.js 0.160.0 from a CDN, so it needs a network connection.
