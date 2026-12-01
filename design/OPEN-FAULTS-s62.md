# Open faults and gaps found in session 62 (1 Dec 2026), not yet fixed

None of these is in `FAULTS.md` yet: an entry there needs a probe with its FAIL line first (owner requirement 5). Each line says where it was seen and how sure it is. Code reads are from main 3e1cbe6 and were not run unless a run is named.

## Faults: the game does not do what its own words or design say

1. **The child's FALL prompt can be missed.** Player screenshot (owner 1 Dec 00:39): at the ring door beside her, goal "Walk into the light.", no prompt. Code: she has no line, her prompt shows only within 1.5 m (`verbDist`), the goal never points to her, and the corridor ends at `endY` untripped. Lost: "...on purpose.", his thought, 15 Laughs. Code read; no probe yet.
2. **The pie caption is untrue three ways.** Player: "It says I'm taking the pie, but I don't have a pie in my hands." Caption "Pie in hand: one free pie throw in the Mirror." He gets 3 pies (`N1.pies` 3), each throw costs 3 Laughs (`N1.pie.cost`), and nothing is drawn in his hand. Code read. Panel agreed the fix (C2 + K1).
3. **The shop's "Pocket a pie" says "One free Pie throw in the Mirror."** It costs 10 glass, and the throw it gives still costs 3 Laughs. Same class as 2; found in the sweep read for 2.
4. **The walk-back figure in the session-62 panel brief was wrong** (lead's error, not the game's): the brief said 1.2 m/s, 13 s, no input; that is the walk out (run 230). The walk back is played by the player at about 0.59 m/s, about 27 s (computed). P1 of the panel is on hold until it is put again.

## Design gaps: the game does what was designed, and players are lost by it

5. **The fall's right press has no sound.** Player: "The music hit for the fall doesn't line up with the timing for the button." Press = crash minus 0.74 s; the only cue is the button lighting; the band leader's stick rises after the right moment (from 1.1 s of a 1.6 s roll; press at 0.86 s). Panel agreed F2 + N1 (12 of 13).
6. **The horn has no later use.** Player: "I'm not sure what the props are for." Panel split (remove 6, keep with a caption 5, pays +5 Laughs 2): your call.
7. **"Too slow."** Player, owner 1 Dec 00:37: "the player felt gameplay too slow". Measured (`design/PACE-night1-s64.md`) and put to panel s64: W8 agreed 13 of 13 (the walk back 16.4 s -> about 8.2 s), built in session 64 batch 3.
8. **Night 1 thrown-act tie.** Probe run 230 FAIR line: a bot that throws the act gets out 8 of 8 on night 1, same as one that lands it; losing the act costs nothing at the door that night. Bots, not players.

## Failing or intermittent checks, cause not named

9. **Real-GPU gate:** full run 190 (7bb6de2) `gpu` 15 FAIL lines, all `frame p95 <= 16.7 ms` (16.8-25.8 ms), worst: retina act 25.8, retina n7 ring with the Performer 25.1, 1080p walk wings 23.1. Run 184 had 6. Not proven whether session 62 added to it.
10. **Landscape night-1 smoke, three different lines that fail now and then:** run 230 `act (live): the fall act plays ... "grades":["late","late"]` (1 in 8 runs on the batch, 0 in 6 on main, runs 231-232); run 234 and run 212 `walk: crew on no pixel of a shot are not drawn ... wings: child is seen (1 px) but hidden`; the session-61 line in HANDOFF. No trace taken.
11. **Night-1 smoke, desktop pass, on the shipped file:** run 235 `act screen: one line` FAIL on the smoke's `?cuepath=1` page (the old cue page, not what ships). The smoke's desktop path checks a page the player never gets.

## To check, not yet a fault

12. **Keys against the controls chart** (probe run 240, 21 of 21 pass): J slaps and K throws a pie; the chart gives J to quests and K to sit. Enter is not on the chart.
13. **The camera's shot name** ("Ring door" in the player's screenshot) shows top left in play; is it meant for players?
14. **A Mirror World picture made by a test jump** kept the board's goal line and a closed curtain (run 235). Test path only (`enterMW` called from the board); real play not shown to do it.
