// Session 54 batch 3: renders the talking-scale sample on a GitHub runner (OWNER-REQUIREMENTS 10: no renders on the session box) through the
// probe workflow. Runs art/3_blender_3d/scale_prop.py (Blender bpy 5.3.0, Python 3.13 from the workflow), checks the outputs exist and the
// scale stands taller than the clown in the lineup, and prints every output file as base64 between "BEGIN FILE <name>" and "END FILE".
// Usage: node step0/art/scale_sample_ci.cjs. Ends with RESULT scale sample n of m pass.
const { execSync } = require('child_process'), fs = require('fs'), path = require('path');
const REPO = path.resolve(__dirname, '..', '..', '..'), OUT = '/tmp/scale_out';
const sh = (c) => execSync(c, { stdio: ['ignore', 'pipe', 'inherit'], maxBuffer: 1 << 28 }).toString();
let pass = 0, all = 0;
const report = (ok, name, info) => { all++; if (ok) pass++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name} | ${JSON.stringify(info)}`); };
sh('python3 -m pip install -q bpy==5.3.0 numpy pillow');
const log = sh(`python3 -I ${path.join(REPO, 'art', '3_blender_3d', 'scale_prop.py')} ${OUT}`);
const line = log.split('\n').find((l) => /^RENDERED/.test(l)) || '';
console.log(line);
const m = line.match(/clown (\d+) px, scale (\d+) px.*play size clown (\d+) px, scale (\d+) px/);
report(!!m && +m[2] > +m[1], 'the scale stands taller than the clown in the lineup', line);
report(!!m && Math.abs(+m[3] - 50) <= 1, 'play size: the clown is about 50 px tall', line);
const files = ['scale_front.png', 'scale_three_quarter.png', 'lineup_front.png', 'lineup_play.png', 'lineup_play_x4.png', 'scale.glb'];
for (const f of files) {
  const p = path.join(OUT, f), ok = fs.existsSync(p) && fs.statSync(p).size > 0;
  report(ok, `output ${f}`, ok ? fs.statSync(p).size : 0);
  if (!ok) continue;
  const b = fs.readFileSync(p);
  console.log(`BEGIN FILE ${f} ${b.length}`); console.log(b.toString('base64').replace(/(.{1000})/g, '$1\n')); console.log('END FILE');
}
console.log(`RESULT scale sample ${pass} of ${all} pass`);
process.exit(pass === all ? 0 : 1);
