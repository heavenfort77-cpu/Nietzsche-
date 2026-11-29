# Panel brief (session 56): end of game when the last night cannot be cleared

Game: The Clown and the Mirror, a 7-night jam game. A sad clown performs slapstick acts in a circus ring for Laughs, then spends Laughs in the Mirror World fighting his insecurities, every night. On the last night the Mirror World ends in a ring where the Performer (himself, his double) waits.

## Build facts given to the seats

Read by grep from `web/step0/night1.html` in the working tree at 19:16 on 29 Nov (7247 lines; last commit d53f73e plus uncommitted changes by the session's writer; the file was being edited while this was read, so line numbers may move). Code read, not a run.

- Nights: `nights: 7` (line 886). `lastNightFight()` (line 5657) is true on night 7 only.
- Last night's Mirror World: 9 spaces ending in the ring (GDD, session 49); the Mirror drinks 0.8 of the Laughs he brought over a par run.
- The ring on the last night (CONFIG `lastNoExit: true`, `escNear: [6, 4.5, 3]`, `escStand: 2.5`, `escCap: 3`, lines 1428-1429): its door leads back into the same ring with the Performer nearer each time (`escRing` line 6627, `escReturn` line 6635). The ending starts when he stands still 2.5 s while it gnaws, or after the third return anyway: the Performer walks up (`escWalkUp` line 6650) and its touch starts it (`escApproach` line 6657 calls `endingStart`, line 5789).
- What "clear" means today: reach the ring with Laughs above 0, then stand (or survive three returns). While he stands with the Performer met, Laughs at 0 do not end the night (`mwDrain` line 6432: `if (escStands(M)) escWalkUp(M); else endMW('lose')`).
- What "cannot clear" means today: Laughs reach 0 while he is moving, anywhere on the route or in the ring (`mwDrain` line 6432 calls `endMW('lose')`, line 7055).
- After a lost night 7: he keeps half his glass (`endMW`); the Nietzsche card (`nietzscheCard` line 7078); the small-win card, loss version: "They got you this time. / No paint comes off. / You keep half your glass." and the button "Stand up" (`smallWinCard` line 7099, CONFIG `loseWhy`, `loseText`); the shop (`toShop` line 7092); "End the night" (line 7211) opens `endCard` (line 7214): "End of night 7", "Mirror: lost, woke at the mirror", and two buttons (line 7230): "Try the last night again" and "Start again from night 1".
- "Try the last night again" (`runRetry` lines 2679-2682) reloads the page with the unchanged run hash: night 7 from its start (corridor, act, Mirror) with exactly what the run carried in. The glass kept from the loss and anything bought in the shop after it are not carried (the hash is not rewritten; code read). There is no count of tries, no cap, no other ending, and nothing on screen says it is a loop.
- "Start again from night 1" (`runRestart` line 2683) clears the run.
- After either ending on a clear: 2.5 s of black and silence, then only "Start again from night 1" (GDD, Final night). The menu's Quit is never locked (GDD, 24 Nov).
- Not checked: whether every run that reaches night 7 can clear it (no bot sweep over carried-in runs exists for this); the stranger's night 7 pictures (Laughs topped up) show him at the ring with 1 Laugh.

Options listed for the seats (not limited to): the endless loop stays as it is; a capped number of retries then a different ending (e.g. a "Ningen Shikkaku" ending: he keeps the mask, disqualified as human); the loop as the ending itself, named on screen; retry from night 1.

## Question
When the player cannot clear the Mirror World on the last night, what is the end of the game? Options include (not limited to): A the endless loop stays as built; B the loop is the ending, named on screen; C a capped number of retries of night 7, then a third ending with no choice (e.g. 'he kept the mask'); D a loss sends him back to night 1; E one loss on the last night is itself the ending; F a loss starts the same ending and choice as a clear.
