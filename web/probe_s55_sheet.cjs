// Session 55 probe (F43, run 165: rigger and performer `FAIL pose sheets ... extent 0.481 of 0.480`): builds one cast figure the way the cast
// job does and runs the sheet-fit gate with SHEET_DIAG=1, which prints the worst side, top and bottom value after each fit step.
// Runs on a GitHub runner through the probe workflow (OWNER-REQUIREMENTS 10). Usage: node probe_s55_sheet.cjs <char> [SHEET_FIT=0 via env]
const { execSync } = require('child_process'), path = require('path');
const CHAR = process.argv[2] || 'rigger', DIR = path.resolve(__dirname, '..', 'clown_v2'), O = 'out_' + CHAR;
const sh = (c) => execSync(c, { cwd: DIR, env: { ...process.env, CHAR, APPROVED: path.resolve(__dirname, '..', 'art', '3_blender_3d') }, stdio: ['ignore', 'pipe', 'inherit'], maxBuffer: 1 << 28 }).toString();
try { execSync('sudo apt-get install -y -qq libxrender1 libxxf86vm1 libxfixes3 libxi6 libxkbcommon0 libsm6 libgl1 libegl1 > /dev/null 2>&1'); } catch (e) { /* the walk renders ran without them */ }
sh('python3 -m pip install -q bpy==5.3.0 numpy pillow');
for (const s of ['s2_build.py', 's2_shell.py', 's3_rig.py']) sh(`python3 -I ${s} ${O} > /dev/null`);
const out = sh(`SHEET_DIAG=1 python3 -I s3_check.py ${O} --sheet --fit-only`);
console.log(out.split('\n').filter((l) => /^(SHEET_DIAG|PASS pose sheets|FAIL pose sheets)/.test(l)).map((l) => CHAR + ' ' + l).join('\n'));
console.log(/^FAIL/m.test(out) ? `RESULT ${CHAR} sheet fit FAIL` : `RESULT ${CHAR} sheet fit PASS`);
