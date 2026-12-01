# Where night 1's time goes (session 64, 1 Dec 2026)

For panel P1, "too slow". A real player, relayed by the owner on 1 Dec at 00:20: "It still feels to slow to me". On 1 Dec at 00:37 the owner added: "the player felt gameplay too slow".

Build: main 78dc9b6 (the pie in his face and the cream included).

## How the numbers were measured

- **Recorder.** `smoke_night1.cjs` with `PACE=1`, probe run 263. It is read-only: once a frame it notes the scene and what is happening (a card up or held, a scripted animation, the act's phase, or free control). It counts game time the way the game does: dt clamped to 0.05 s, and only while the loop runs.
- **Screens.** Phone 390x844 with the live fall act; landscape and desktop agree within 0.2 s for every part the phone shares.
- **Walks.** The smoke teleports him along the corridor, so the walk times are the smoke's own figures, computed from the code: walk out 16.0 m at 1.20 m/s, and the walk back at 0.78 of his walk tempo.
- **Mirror World.** The time comes from the fairness bots, probe run 257, night 1, 8 seeds each.
- **What is left out.** Reading time: the player's own time on cards, bubbles and pages. Those stops are counted instead of timed. The logo and title were not timed.
- **A failed attempt.** Walking the corridor with the stick instead of teleports (probe run 264) got stuck at the whiteface. It is not used here.

## Night 1, a brisk player (seconds of game time)

| # | Part | s | The player | Source |
|---|---|---|---|---|
| 1 | Paint at the mirror | 1.9 | one press ends it | run 263 (the smoke pressed after 1.5 s) |
| 2 | Dazai card | reading | one press | |
| 3 | False bravado | 2.1 | nothing | run 263 |
| 4 | Act board on the wall | 0.6 | picks the act, reads its note, Perform | run 263, reading excluded |
| 5 | Corridor walk to the ring | 13.4 | holds forward (16.0 m at 1.20 m/s) | run 263, computed |
| 6 | Crew moments in the corridor | 4.7 | one press each (pies 0.9, rope fall 1.9, trip for the child 1.9) | run 263 |
| 7 | His thought after the child | reading | the walk waits until it is read | |
| 8 | The whiteface stops him | up to 3.5, plus 2 bubbles | Next, Keep walking | CONFIG `wfWalkMax`; the smoke skips it, not measured |
| 9 | Act: walk-on to the spot | 2.3 | nothing | run 263 |
| 10 | Act: the three falls | 13.6 | 3 timed presses (pools settle 2.5, drum rolls 3.2, falls and their results 7.9) | run 263 |
| 11 | Act: beat after, bow, the pie button | 4.9 | one optional press (hold 1.5, bow 1.4, pie offer 2.0) | run 263 |
| 12 | Crowd card | reading | Walk back | |
| 13 | Walk back | 16.4 | holds forward, slumped (tempo 0.78) | run 263, computed |
| 14 | Room to the mirror | 3.9 | turn, Sit, the entry | run 263 |
| 15 | Mirror World intro pages (night 1 only) | reading | 5 pages, 5 presses | `N1.mwPageList` |
| 16 | Mirror World | 19.4-22.1 | runs, gags, the door | run 257 (average bot 19.4-20.0, skilled 22.1) |
| 17 | Nietzsche card | 2.5 held | then reading | run 263, wall time, `nietzscheHoldMs` |
| 18 | Small win at the mirror | 2.2 | one press | run 263 |
| 19 | Shop | 5.0 | buys or leaves (the reflection performs each buy) | run 263 (the smoke bought 2) |
| 20 | End card | reading | Next night | |

## Totals

Without reading, logo or title: about 97 s.

| Kind | s | Share | Parts |
|---|---|---|---|
| Walking with nothing else to do | 29.8 | 31% | 5, 13 |
| Watching, no input | about 41 | 42% | 1, 3, 6, 8, 9, 10 between presses, 11, 14, 17, 18, 19 |
| Playing (Mirror World) | about 20 | 21% | 16 |
| Act presses | 3 presses in 20.8 s | | 9-11 |

- **Reading stops:** 14. Dazai card, act note, his thought, 2 whiteface bubbles, crowd card, 5 Mirror World pages, Nietzsche card, small win, end card. The shop is not counted.
- **Longest stretches without a choice:** the walk back (16.4 s), the corridor walk (13.4 s, broken by 3 crew buttons and the whiteface), and the act (20.8 s, with 3 timed presses).

## What this does not show

- The player's reading time.
- A real player's walking: wrong turns and stops.
- Real phones.
- Nights 2-7. Their Mirror World is longer: run 257, skilled bot, seed 0, nights 2-6: 26.6, 26.7, 31.6, 44.7, 49.4 s.
