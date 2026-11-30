# Whisper crowd for the walk back (owner 1 Dec 00:52): five clips become a murmuring crowd, each copy with its own pitch, tone (formant and EQ),
# pan, level and time; one voice is heard clearly at three moments, a different word each time. Seeded, so the same file comes out every run.
import random, subprocess, sys, json
import os
U = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'clips') + '/'
CLIPS = {'serugi': 'serugi.m4a', 'a1': '_.m4a', 'a3': '___.m4a', 'a2': '__.m4a', 'worthless': 'worthless.m4a', 'baka': 'baka.m4a'}
# the one voice's words in order, one per moment (owner 1 Dec 05:26: not "worthless" three times in a row); lead's pick of the two others
DISTINCT_SEQ = ['worthless', 'baka', 'serugi']
# the clip kept out of the crowd (as in the first sample, so the crowd bed is the same file)
DISTINCT = 'worthless'
LEN = 24.0                 # seconds, about the walk back (about 27 s computed); loops
COPIES = 9                 # crowd copies per crowd clip
CROWD_DB = (-17, -25)      # crowd copy level range, dB
CROWD_SEMI = [-7, -5, -4, -3, 2, 3, 4, 6]   # pitch shifts for the crowd, semitones (never 0: no copy sounds like the real voice)
DISTINCT_AT = [3.5, 11.5, 19.0]             # seconds
DISTINCT_SEMI = -1.5       # the one voice: a little lower than the recording
OUT = sys.argv[1] if len(sys.argv) > 1 else 'walkback_whispers_sample.wav'
rnd = random.Random(62)
names = list(CLIPS); inputs = []
chains = []; labels = []; plan = []
def chain(n, k, semi, db, pan, at, tone, distinct):
    lab = f'v{n}{k}'
    # each copy is its own input (an input stream feeds one chain only)
    i = len(inputs) // 2; inputs.extend(['-i', U + CLIPS[n]])
    r = 2 ** (semi / 12)
    # pitch with formants moved too (a different throat per copy), then tone: whisper band, one EQ peak per copy, breath hiss from a gentle crush
    f = (f'[{i}:a]aformat=channel_layouts=mono,rubberband=pitch={r:.4f}:formant=shifted,asetpts=N/SR/TB,'
         f'highpass=f={tone["hp"]},lowpass=f={tone["lp"]},equalizer=f={tone["eq"]}:t=q:w=1.2:g={tone["g"]},'
         + ('' if distinct else 'acrusher=bits=10:mix=0.25:samples=1,') +
         f'volume={db}dB,adelay={int(at*1000)}:all=1,pan=stereo|c0={(1-pan)/2:.3f}*c0|c1={(1+pan)/2:.3f}*c0[{lab}]')
    chains.append(f); labels.append(f'[{lab}]')
    plan.append(dict(clip=n, copy=k, semitones=semi, dB=db, pan=round(pan, 2), at=round(at, 2), **tone))
# start times spread evenly over the loop (one slot each, jittered, slots shuffled between clips), so the murmur has no silent holes
crowd = [n for n in names if n != DISTINCT]
slots = [(j + rnd.random()) * (LEN - 1.5) / (len(crowd) * COPIES) for j in range(len(crowd) * COPIES)]
rnd.shuffle(slots)
for ci, n in enumerate(crowd):
    for k in range(COPIES):
        semi = rnd.choice(CROWD_SEMI); db = round(rnd.uniform(*CROWD_DB), 1); pan = rnd.uniform(-0.9, 0.9); at = slots.pop()
        tone = dict(hp=rnd.choice([350, 450, 600]), lp=rnd.choice([3200, 4200, 5200]), eq=rnd.choice([900, 1600, 2600, 3400]), g=rnd.choice([-6, -3, 3, 5]))
        chain(n, k, semi, db, pan, at, tone, False)
assert len(DISTINCT_SEQ) == len(DISTINCT_AT) and all(DISTINCT_SEQ[i] != DISTINCT_SEQ[i + 1] for i in range(len(DISTINCT_SEQ) - 1))
for k, at in enumerate(DISTINCT_AT):
    chain(DISTINCT_SEQ[k], f'd{k}', DISTINCT_SEMI, -6, 0.0, at, dict(hp=180, lp=7000, eq=2500, g=3), True)
mix = (';'.join(chains) + ';' + ''.join(labels) + f'amix=inputs={len(labels)}:normalize=0:duration=longest,'
       # the crowd in a room behind him, the one voice close: one short echo on the whole, then the loop's length and a level for the game
       'aecho=0.6:0.5:60|110:0.25|0.15,asetpts=N/SR/TB,apad,atrim=0:' + f'{LEN},afade=t=in:d=0.4,afade=t=out:st={LEN-0.6}:d=0.6,'
       'loudnorm=I=-24:TP=-3:LRA=11[out]')
cmd = ['ffmpeg', '-y', '-hide_banner', '-loglevel', 'error'] + inputs + ['-filter_complex', mix, '-map', '[out]', '-ar', '48000', '-ac', '2', OUT]
subprocess.run(cmd, check=True)
json.dump(plan, open(OUT.rsplit('.', 1)[0] + '_plan.json', 'w'), indent=1)
print(OUT, len(plan), 'voices')
