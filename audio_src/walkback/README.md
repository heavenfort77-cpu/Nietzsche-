# Walk-back whispers (owner 1 Dec 2026 00:52)

Owner: "use on walk back as whisper meld together only one to be distinct as if a crowd is speak but one voice is heard. change pitch and tone of each clip."

- `clips/`: the owner's six recordings as uploaded (his own; names lost their non-Latin letters on upload: `_`, `__`, `___`).
- `whisper_bed.py`: builds the 24 s loop (`python3 whisper_bed.py out.wav`, needs ffmpeg with rubberband). Seeded: the same file every run.
  Five clips x 9 copies = 45 crowd voices, each with its own pitch (-7 to +6 semitones, never 0), formant, EQ peak, pan and level (-17 to -25 dB);
  one voice stays clear, centred, 1.5 semitones lower, at 3.5, 11.5 and 19 s.
- Owner 1 Dec 05:26 on the first sample: "audio not have worthless on 3 time in a row and at lower decibel than music". Lead's reading, built as v2:
  the one voice says a different word at each moment (`DISTINCT_SEQ`: worthless, baka, serugi; the two others are the lead's pick), and the whispers play under the music.
- `mix_sample.py bed.wav out.m4a`: the walk back's track at the game's music level (0.55) plus the bed `UNDER_DB` (6) below it; prints the levels and exits 1 if the whispers are not lower.
  Measured 1 Dec: music as played -31.6 LUFS (first 24 s, its quietest part), whispers -37.6 LUFS, the clear voice at most -35.6 (loudest 3 s); game volume for the bed 0.234. Control with the whispers 3 dB over: FAIL.
- `walkback_whispers_sample.m4a`: the v2 bed alone (replaces the first sample, which was never approved). `walkback_with_music_sample.m4a`: v2 with the music, sent to the owner 1 Dec 05:30, waiting for his yes. Not in the game.
