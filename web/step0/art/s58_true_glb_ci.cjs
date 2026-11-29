// Session 58 batch 1: builds the true ending's five figures for the game on a GitHub runner (OWNER-REQUIREMENTS 10), through the probe
// workflow (the route of s57_true_samples_ci.cjs). Runs art/3_blender_3d/philosophers_game.py (Blender bpy 5.3.0): each approved round-5
// sample joined into one mesh with the shape key "apart" (the clap's open frame), then compresses each GLB (glTF Transform 4.1.1:
// prune (no dedup: run 174), meshopt with one quantization volume, the cast route of clown.yml) and gates: the script ran; per figure the triangles equal the
// approved sample GLB's (art/3_blender_3d/samples/s57_true/<fig>.glb, nothing decimated: requirement 4) before and after compression; every
// primitive carries one morph target, and only the arms move (some vertices, not all); every material is a ramp the page knows (N1.ramps),
// that ramp with _RIM, or flat#hex; the compressed file uses meshopt and is at most 800 KB (clown_v2/check_size.py's cast limit).
// Prints each compressed GLB as base64 between "BEGIN FILE <name>" and "END FILE". Ends with RESULT s58 true glb n of m pass.
const { execSync } = require('child_process'), fs = require('fs'), path = require('path');
const REPO = path.resolve(__dirname, '..', '..', '..'), OUT = '/tmp/s58_game', WEB = path.join(OUT, 'web');
const sh = (c) => execSync(c, { stdio: ['ignore', 'pipe', 'inherit'], maxBuffer: 1 << 28 }).toString();
let pass = 0, all = 0;
const report = (ok, name, info) => { all++; if (ok) pass++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name} | ${JSON.stringify(info).slice(0, 600)}`); };
const FIGS = ['dazai', 'nietzsche', 'camus', 'kierkegaard', 'zhuangzi'], MAX_KB = 800;
// the GLB's JSON chunk
const gltf = (p) => { const b = fs.readFileSync(p), n = b.readUInt32LE(12); return JSON.parse(b.slice(20, 20 + n).toString('utf8')); };
const triCount = (j) => j.meshes.reduce((t, m) => t + m.primitives.reduce((u, q) => u + j.accessors[q.indices].count / 3, 0), 0);
// the ramps the page knows, read from night1.html's CONFIG (ramps: { NAME: [...], ... })
const page = fs.readFileSync(path.join(REPO, 'web', 'step0', 'night1.html'), 'utf8');
const rampBlock = page.slice(page.indexOf('  ramps: {'), page.indexOf('\n  },', page.indexOf('  ramps: {')));
const RAMPS = new Set([...rampBlock.matchAll(/([A-Z_]+): \['#/g)].map((m) => m[1]));
sh('python3 -m pip install -q bpy==5.3.0 numpy pillow');
fs.mkdirSync(WEB, { recursive: true });
const log = sh(`python3 -I ${path.join(REPO, 'art', '3_blender_3d', 'philosophers_game.py')} ${OUT}`);
const lines = log.split('\n').filter((l) => /^(GAME|EXPORTED)/.test(l));
for (const l of lines) console.log(l);
report(lines.includes('EXPORTED all'), 'the script ran to the end', '');
const GT = 'npx -y @gltf-transform/cli@4.1.1';
for (const f of FIGS) {
  const raw = path.join(OUT, `true_${f}.glb`), web = path.join(WEB, `true_${f}.glb`);
  if (!fs.existsSync(raw)) { report(false, `${f}: exported`, raw); continue; }
  const g = (lines.find((l) => l.startsWith(`GAME ${f} `)) || '').match(/tris (\d+) joined (\d+) verts (\d+) moved (\d+)/);
  const sample = triCount(gltf(path.join(REPO, 'art', '3_blender_3d', 'samples', 's57_true', `${f}.glb`)));
  const jr = gltf(raw), tr = triCount(jr);
  report(!!g && +g[1] === sample && +g[2] === sample && tr === sample, `${f}: triangles are the approved sample's (nothing decimated)`, { sample, built: g && +g[1], joined: g && +g[2], glb: tr });
  report(!!g && +g[4] > 0 && +g[4] < +g[3], `${f}: the clap moves the arms only (some vertices, not all)`, g ? { moved: +g[4], verts: +g[3] } : 'missing');
  const prims = jr.meshes.flatMap((m) => m.primitives);
  report(prims.length > 0 && prims.every((q) => q.targets && q.targets.length === 1 && q.targets[0].POSITION !== undefined && q.targets[0].NORMAL !== undefined),
    `${f}: every primitive has the one morph target "apart" (positions and normals)`, { prims: prims.length, names: jr.meshes.map((m) => m.extras && m.extras.targetNames) });
  const names = (jr.materials || []).map((m) => m.name), bad = names.filter((n) => !(RAMPS.has(n) || (n.endsWith('_RIM') && RAMPS.has(n.slice(0, -4))) || /^flat#[0-9A-F]{6}$/i.test(n)));
  report(names.length > 0 && bad.length === 0, `${f}: every material is a page ramp, a ramp with _RIM, or flat#hex`, { names, bad });
  try {
    sh(`${GT} prune ${raw} /tmp/c2.glb > /dev/null && ${GT} meshopt /tmp/c2.glb ${web} --quantization-volume scene > /dev/null`);
  } catch (x) { report(false, `${f}: compressed`, String(x).slice(0, 300)); continue; }
  // run 174: dedup merged the emission-only materials (Blender exports them alike), so primitives lost their ramps; no dedup, and each
  // primitive's material name must be the raw file's
  const pm = (j) => j.meshes.flatMap((m) => m.primitives.map((q) => j.materials[q.material].name)).sort().join('|');
  const jw0 = gltf(web);
  report(pm(jw0) === pm(jr) && new Set(jw0.materials.map((m) => m.name)).size === jw0.materials.length, `${f}: compressed file keeps each part's own material`, { raw: pm(jr), web: pm(jw0) });
  const jw = gltf(web), kb = fs.statSync(web).size / 1024, pw = jw.meshes.flatMap((m) => m.primitives);
  report((jw.extensionsUsed || []).includes('EXT_meshopt_compression') && triCount(jw) === sample && pw.every((q) => q.targets && q.targets.length === 1) && kb <= MAX_KB,
    `${f}: compressed with meshopt, triangles and morph target kept, at most ${MAX_KB} KB`, { kb: +kb.toFixed(1), raw_kb: +(fs.statSync(raw).size / 1024).toFixed(1), tris: triCount(jw), ext: jw.extensionsUsed });
  const b = fs.readFileSync(web);
  console.log(`BEGIN FILE true_${f}.glb ${b.length}`); console.log(b.toString('base64').replace(/(.{1000})/g, '$1\n')); console.log('END FILE');
}
console.log(`RESULT s58 true glb ${pass} of ${all} pass`);
process.exit(pass === all ? 0 : 1);
