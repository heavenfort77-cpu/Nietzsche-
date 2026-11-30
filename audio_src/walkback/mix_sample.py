# Walk-back sample as the game would play it (owner 1 Dec 05:26: the whispers at a lower decibel than the music):
# the walk back's track at the game's music level plus the whisper bed UNDER_DB below it. Prints the measured levels and fails if the whispers are not lower.
import subprocess, re, sys, os
D = os.path.dirname(os.path.abspath(__file__))
# the walk back's track (night1.html CONFIG musicScene.back) and its level there (CONFIG musicVol; back has no musicSoft share)
MUSIC = os.path.join(D, '../../web/step0/music/the_weight_of_remaining.mp3')
MUSIC_VOL = 0.55
# seconds of the track under the walk back (it starts here on night 1: its quietest part, so the worst case)
LEN = 24.0
# how far the whole whisper bed sits under the music, LU
UNDER_DB = 6.0
BED = sys.argv[1]; OUT = sys.argv[2]
def loud(args):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats'] + args + ['-f', 'null', '-'], capture_output=True, text=True).stderr
    s = [float(x) for x in re.findall(r'S:\s*(-?[\d.]+)', r)][30:]
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', r)[-1]), max(s)
mi, ms = loud(['-t', str(LEN), '-i', MUSIC, '-af', f'volume={MUSIC_VOL},ebur128'])
bi, bs = loud(['-i', BED, '-af', 'ebur128'])
g = (mi - UNDER_DB) - bi
vol = 10 ** (g / 20)
subprocess.run(['ffmpeg', '-y', '-hide_banner', '-loglevel', 'error', '-t', str(LEN), '-i', MUSIC, '-i', BED, '-filter_complex',
                f'[0:a]volume={MUSIC_VOL},afade=t=in:d=1.5[m];[1:a]volume={vol:.4f}[w];[m][w]amix=inputs=2:normalize=0,afade=t=out:st={LEN-0.6}:d=0.6[o]',
                '-map', '[o]', '-ar', '48000', '-ac', '2', '-b:a', '160k', OUT], check=True)
wi, ws = loud(['-i', BED, '-af', f'volume={vol:.4f},ebur128'])
print(f'music as played: {mi:.1f} LUFS (loudest 3 s {ms:.1f})')
print(f'whispers as played: {wi:.1f} LUFS (loudest 3 s, the clear voice, {ws:.1f}); game volume {vol:.3f} ({g:.1f} dB)')
ok = wi < mi and ws < mi
print('PASS' if ok else 'FAIL', 'whispers and their clear voice are lower than the music')
sys.exit(0 if ok else 1)
