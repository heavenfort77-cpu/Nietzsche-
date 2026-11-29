# Sad clown references: study

For: The Clown and the Mirror (stage + Mirror World, 64 px clown sprite).
Date: 2026-11-10. Status: measurement study only. No samples drawn, nothing approved.

## Read this first: what the numbers can and cannot say

- **Source images are phone screenshots, not original files.** All 12 were captured from a browser that dimmed the images: the brightest pixel in every artwork is 164–192 out of 255, while the browser's own white text in the same screenshots reaches 255. A white Pierrot costume measures as mid-grey.
- **Absolute hex values below are therefore too dark and too grey** (roughly 65–75% of the true brightness and chroma, estimated, not measured). Do not copy them into a palette.
- **What survives the dimming:** hue angles, which images are warmer or cooler than others, which are more or less saturated than others, and all body measurements (proportions do not depend on colour).
- **Fix:** attach the original files (the Met's download button, or Wikipedia's "original file"), not screenshots, and the colour half of this study can be re-run with the same scripts. The workspace cannot download them itself (the museum and Wikimedia image servers are blocked here).
- `Style-Library.md` is not in this Project, so the nearest-neighbour check against existing styles was not done.

## References

| # | Work | Rights | Used for |
|---|---|---|---|
| 01 | Watteau, *Pierrot (Gilles)*, c. 1718–19, Louvre | Public domain | Posture, costume proportions |
| 02 | Watteau, *The Italian Comedians*, 1719–20 | Public domain | Stage group, warm palette |
| 03 | Nadar & A. Tournachon, *Pierrot in pain*, c. 1854–55, Met | Public domain | Off-stage posture |
| 04 | Nadar & A. Tournachon, *Pierrot Running*, 1854–55, Met | Public domain | Gag motion pose |
| 05 | Cindy Sherman, *Untitled #413* | © Cindy Sherman. Measure only | Painted face vs real face |
| 06 | Nadar & A. Tournachon, *Pierrot Laughing*, 1855, Met | Public domain | On-stage posture |
| 07 | Seurat, *The Circus*, 1890–91, Orsay | Public domain | Stage palette |
| 08 | Daumier, *Les Saltimbanques*, c. 1866–67, V&A | Artwork public domain; V&A file for non-commercial use | Clown vs distant crowd |
| 09 | Degas, *Café-Concert at Les Ambassadeurs*, 1876–77, Lyon | Public domain | Footlight (detail only; caption covered the rest) |
| 10 | Pelez, *Grimaces et misère*, 1888, Petit Palais | Public domain | Cast lineup |
| 11 | Picasso, *The Old Guitarist*, Art Institute of Chicago | © Picasso estate. Measure only | Mirror World palette |
| 12 | *Dropsy* (2015) screenshot, PC Gamer | © developer. Technique only | Pixel clown in a game |

All references are technique only. No art from them is copied.

## Measured: posture and costume (reliable)

Measured on 01, 03 and 06 (sheet: `pose_sheet.png`). Each line is read by eye to about ±1.2% of body height.

| | Watteau, standing apart | Nadar, laughing (on stage) | Nadar, in pain (off stage) |
|---|---|---|---|
| Body height in heads | 9.5 (low viewpoint stretches the legs) | 7.8 | 8.1 |
| Hands, % down from crown | 54 (hanging, sleeves to the knuckles) | 26 (one arm out, pointing) | 35 (clasped at the stomach) |
| Blouse hem, % down | 57 | 66 | 63 |
| Blouse width, in heads | 3.3 | 3.2 | 3.0 |
| Stance width, in heads | 2.2, toes turned out | 3.1, wide and planted | 1.4, feet together |
| Head and gaze | Upright, straight at the viewer, no expression | Tilted, winking, open grin | Turned aside, eyes averted, mouth slightly open |

**Rule from this (same actor, same costume in 03 and 06):** performing and suffering differ by stance width (about 3 heads vs 1.4), hand height (out at the chest vs clasped low), and gaze (at the audience vs away). The costume does not change. This gives two posture sets for one sprite: a wide, open stage stance and a narrow, closed off-stage stance.

**Costume rule:** the blouse is about 3 heads wide on every figure, so it is never fitted to the body. The hem sits at 57–66% of height, and Watteau's trousers end at about 88%, leaving ankles visible.

## Measured: colour, relative only

Dimmed screenshots (see top). Hue h is in degrees on the LCh wheel; C is chroma (saturation).

| Reference | Mean hue | Chroma p50 / p90 | Warm / cool share of coloured pixels |
|---|---|---|---|
| Watteau, *Comedians* (stage) | 75 (ochre) | 11.9 / 27.3 | warm only |
| Seurat, *Circus* (stage) | 74 (ochre) | 13.6 / 28.7 | 42% warm, 1% cool |
| Pelez (stage) | 65 (ochre-orange) | 9.8 / 25.3 | warm only |
| Picasso, *Old Guitarist* (Mirror) | 220 (teal-blue) | 9.8 / 13.0 | cool only |
| Sherman, background | 261 (blue) | 21.2 / 34.8 | mostly cool |
| Daumier | none (0.1% coloured) | n/a | grey wash: value only |

Main palette clusters (dimmed hexes, for ordering only) are in `palettes.png` and `measure.json`.

**Sherman face, relative:** the white paint measures neutral (chroma 0.4–2.8, no hue), the skin and prosthetic measure warm (h 60–66, C 22–23), and the red mouth and nose measure h 42. Painted white is colourless against warm skin. That gap is what separates the paint from the real face, and it survives at low resolution.

## Checked against the report's proposed palette

These proposals came from the research report, written from museum descriptions only.

- **Mirror World: hue does not match.** The proposed ramp (#1B2433, #2E3F57, #4A6280, #9FB3C8) sits at h 260–274, a violet-leaning blue. *The Old Guitarist* measures h 220, a teal-blue, about 45° away. Its chroma tops out near 13 (perhaps about 19 before dimming), against 11–20 proposed. The proposed values are close to Sherman's backdrop, not to the Blue Period.
- **Stage: proposed colours are much stronger than any reference.** Spot #FFD27A (C 50) and wood #E89A4A (C 57) carry about twice the chroma of the most saturated 10% of Watteau, Seurat or Pelez. That is still true after allowing for the dimming (about 36–41). Their hue is close to the references (67–84 vs 65–75).
- **Mouth red #C9604A, h 39:** matches the hue of Sherman's painted red (h 42).

**Revised proposals.** These are untested and keep the reference hues; they need confirming on the original files before use.

| Role | Was | Revised | Basis |
|---|---|---|---|
| Mirror base | #1B2433 | #11272B | h 220, C 9 |
| Mirror mid | #2E3F57 | #234249 | h 220, C 12 |
| Mirror mid 2 | #4A6280 | #44666E | h 220, C 13 |
| Mirror key | #9FB3C8 | #9DB5BB | h 220, C 9 |
| Mirror contour | #0E1119 | #071315 | h 220, C 4 |
| Costume in Mirror | #B8C4CF | #B9C6C9 | h 220, C 5 |
| Stage spot | #FFD27A | #FBD190 | h 80, C 38 |
| Stage wood | #E89A4A | #DA9F69 | h 67, C 40 |

Keeping the original strong stage colours is a valid game choice, but it is a choice, not something the references show.

## Not measured (described)

- **Daumier:** the clown is a mid-tone, not a highlight. The crowd is a small grey band far away, and the wife sits with her head in her hand. Isolation comes from distance and scale, not from colour.
- **Degas:** only a detail was visible (the caption covered the rest). It does not support a claim about footlights.
- **Pelez:** the white clown stands slightly forward of a lineup of tired performers against a red backdrop. A usable model for a cast lineup.

## Dropsy: pixel grid not recovered

The grid test (`grid_test.py`, then `grid_fine.py`) found only a weak minimum at 3.74 screenshot pixels per block, giving a 252×142 rebuild. The rebuild is blurred: edges step in pairs, and colours bleed. The screenshot passed through PC Gamer's resize and the phone's display, so it has no clean integer grid. Native sprite size, colour count and outline width are **not measured**. To measure them, it needs an original screenshot from the game, at native size or an exact multiple of it. What can be seen: a round white head, a red painted mouth across the lower face, a striped shirt with suspenders, yellow boots, and a dark plum outline.

## Draft sprite rules from this study

These are proposals until a sample is approved:

1. Two posture sets. Stage: stance about 3 heads wide, one hand out at chest height, head up with a slight tilt, eyes on the audience. Off stage and in the Mirror: feet together, hands clasped low, head turned aside, eyes averted.
2. Costume always about 3 heads wide at the blouse, hem at about 60–65% of height, trousers short enough to show the ankles.
3. Face paint is colourless white, never cream. Skin and anything real stays warm. The mouth is fixed red at about h 40.
4. Mirror palette at h about 220 with low chroma; stage palette at h 65–80, less saturated than first proposed.

## Next

- Attach the original image files to re-run the colour section (scripts unchanged).
- When this study's palette and posture rules are approved, the clown sprite style can be written as a proper style entry in your art styles Project.

## Files

- `Sad-Clown-Reference-Study.md` (this file)
- `pose_sheet.png`: the three figures at the same height with measured lines
- `palettes.png`: 8-colour clusters per reference (dimmed values)
- `clown-study-scripts.zip`: `crops.py`, `measure.py`, `pose_sheet.py`, `grid_test.py`, `grid_fine.py`, `measure.json`
