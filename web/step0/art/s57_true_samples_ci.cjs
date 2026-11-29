// Session 57 batch 3: renders the five true-ending figure samples (Dazai, Nietzsche, Camus, Kierkegaard, Zhuangzi) on a GitHub runner
// (OWNER-REQUIREMENTS 10: no renders on the session box) through the probe workflow, the route of s56_mirror_samples_ci.cjs (session 56).
// Runs art/3_blender_3d/philosophers.py (Blender bpy 5.3.0, Python 3.13 from the workflow) and gates: every output rendered; each
// figure's height over the clown's inside CONFIG h_range (0.85..1.2, a man of ordinary height in this style); the clown at play size is
// CONFIG play_h (250) px; triangles each, no more than the approved clown's; colours only from palette.py's ramps (off-palette pixels at
// most 0.1%) and no more palette colours than the clown uses; no figure crosses its lineup slot. Prints every output file as base64 between
// "BEGIN FILE <name>" and "END FILE"; session 58: each outline at 3:1 on the ending's black (CONTRAST lines). Usage: node step0/art/s57_true_samples_ci.cjs. Ends with RESULT s57 true samples n of m pass.
const { execSync } = require('child_process'), fs = require('fs'), path = require('path');
const REPO = path.resolve(__dirname, '..', '..', '..'), OUT = '/tmp/s57_true';
const sh = (c) => execSync(c, { stdio: ['ignore', 'pipe', 'inherit'], maxBuffer: 1 << 28 }).toString();
let pass = 0, all = 0;
const report = (ok, name, info) => { all++; if (ok) pass++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name} | ${JSON.stringify(info)}`); };
const FIGS = ['dazai', 'nietzsche', 'camus', 'kierkegaard', 'zhuangzi'], PLAY_H = 250;
sh('python3 -m pip install -q bpy==5.3.0 numpy pillow');
const log = sh(`python3 -I ${path.join(REPO, 'art', '3_blender_3d', 'philosophers.py')} ${OUT}`);
const lines = log.split('\n').filter((l) => /^(FIG|CLOWN|PLAY|RATIO|TOUCH|RENDERED|CONTRAST)/.test(l));
for (const l of lines) console.log(l);
report(lines.some((l) => l === 'RENDERED all'), 'the script ran to the end', '');
const clown = (lines.find((l) => /^CLOWN /.test(l)) || '').match(/tris (\d+) colours (\d+) palette_colours (\d+) offpal (\d+) of (\d+)/);
const play = (lines.find((l) => /^PLAY clown/.test(l)) || '').match(/^PLAY clown (\d+) px/);
report(!!play && Math.abs(+play[1] - PLAY_H) <= 1, `play size: the clown is ${PLAY_H} px tall (the true ending, 1280x720 desk)`, play ? play[0] : 'missing');
for (const f of FIGS) {
  const r = (lines.find((l) => l.startsWith(`RATIO ${f} `)) || '').match(/RATIO \w+ ([\d.]+) range ([\d.]+)\.\.([\d.]+)/);
  report(!!r && +r[1] >= +r[2] && +r[1] <= +r[3], `${f}: height over the clown inside the range`, r ? r[0] : 'missing');
  const m = (lines.find((l) => l.startsWith(`FIG ${f} `)) || '').match(/tris (\d+) colours (\d+) palette_colours (\d+) offpal (\d+) of (\d+)/);
  report(!!m && !!clown && +m[1] <= +clown[1], `${f}: triangles no more than the approved clown's`, m && clown ? `${m[1]} vs clown ${clown[1]}` : 'missing');
  report(!!m && !!clown && +m[4] <= 0.001 * +m[5] && +m[3] <= +clown[3], `${f}: colours from the palette ramps only, no more than the clown's`,
    m && clown ? `palette colours ${m[3]} (raw ${m[2]}, off-palette px ${m[4]} of ${m[5]}) vs clown ${clown[3]} (raw ${clown[2]})` : 'missing');
}
// owner 30 Nov 00:06 ("dark against the ending's black ... solve these before yes"): each figure's outline at 3:1 on the black, at least the
// approved clown's share (65.7%, run 169, philosophers.py CONFIG edge_min)
for (const f of FIGS) {
  const c = (lines.find((l) => l.startsWith(`CONTRAST ${f} `)) || '').match(/edge ([\d.]+)% all ([\d.]+)%/);
  report(!!c && +c[1] >= 65.7, `${f}: outline reads on the ending's black (at least the clown's 65.7% at 3:1)`, c ? c[0] : 'missing');
}
report(!lines.some((l) => /^TOUCH/.test(l)), 'no figure crosses its lineup slot', lines.filter((l) => /^TOUCH/.test(l)));
const files = ['clown_front.png', 'lineup_front.png', 'lineup_play.png', 'lineup_play_x4.png'];
for (const f of FIGS) files.push(`${f}_front.png`, `${f}_three_quarter.png`, `${f}.glb`);
for (const f of files) {
  const p = path.join(OUT, f), ok = fs.existsSync(p) && fs.statSync(p).size > 0;
  report(ok, `output ${f}`, ok ? fs.statSync(p).size : 0);
  if (!ok) continue;
  const b = fs.readFileSync(p);
  console.log(`BEGIN FILE ${f} ${b.length}`); console.log(b.toString('base64').replace(/(.{1000})/g, '$1\n')); console.log('END FILE');
}
console.log(`RESULT s57 true samples ${pass} of ${all} pass`);
process.exit(pass === all ? 0 : 1);
