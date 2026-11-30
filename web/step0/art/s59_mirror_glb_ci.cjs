// Session 59 batch 1: builds the four Mirror World figures for the game on a GitHub runner (OWNER-REQUIREMENTS 10), through the probe
// workflow (the route of s58_true_glb_ci.cjs). Runs art/3_blender_3d/mirror_figures_game.py (Blender bpy 5.3.0): each approved s56 sample
// joined into one mesh, the Weigher's needle and the Neighbour's hammer arm on their own pivot nodes, then compresses each GLB (glTF
// Transform 4.1.1: prune (no dedup: run 174), meshopt with one quantization volume) and gates: the script ran; per figure the triangles
// equal the approved sample GLB's (art/3_blender_3d/samples/s56_mirror/<fig>.glb, nothing decimated: requirement 4) before and after
// compression; the figure's bounds are the sample's (drift at most 0.01 style units, the needle put back at its rest angle); every material
// is a ramp the page knows (N1.ramps) or flat#hex; the Weigher has node "needle" and the Neighbour node "arm", each with a mesh under it,
// and the others neither; only the Double carries the mirror; the compressed file uses meshopt, keeps each part's own material and is at
// most 800 KB (clown_v2/check_size.py's cast limit). Prints each compressed GLB as base64 between "BEGIN FILE <name>" and "END FILE".
// Ends with RESULT s59 mirror glb n of m pass.
const { execSync } = require('child_process'), fs = require('fs'), path = require('path');
const REPO = path.resolve(__dirname, '..', '..', '..'), OUT = '/tmp/s59_game', WEB = path.join(OUT, 'web');
const sh = (c) => execSync(c, { stdio: ['ignore', 'pipe', 'inherit'], maxBuffer: 1 << 28 }).toString();
let pass = 0, all = 0;
const report = (ok, name, info) => { all++; if (ok) pass++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name} | ${JSON.stringify(info).slice(0, 600)}`); };
const FIGS = ['sergeant', 'weigher', 'neighbour', 'double'], MAX_KB = 800, PIVOT = { weigher: 'needle', neighbour: 'arm' };
// the GLB's JSON chunk
const gltf = (p) => { const b = fs.readFileSync(p), n = b.readUInt32LE(12); return JSON.parse(b.slice(20, 20 + n).toString('utf8')); };
const triCount = (j) => j.meshes.reduce((t, m) => t + m.primitives.reduce((u, q) => u + j.accessors[q.indices].count / 3, 0), 0);
// the ramps the page knows, read from night1.html's CONFIG (ramps: { NAME: [...], ... })
const page = fs.readFileSync(path.join(REPO, 'web', 'step0', 'night1.html'), 'utf8');
const rampBlock = page.slice(page.indexOf('  ramps: {'), page.indexOf('\n  },', page.indexOf('  ramps: {')));
const RAMPS = new Set([...rampBlock.matchAll(/([A-Z_]+): \['#/g)].map((m) => m[1]));
// a node by name, whether a mesh sits under it, and the mirror on node "fig"
const node = (j, name) => (j.nodes || []).find((n) => n.name === name);
const meshUnder = (j, n) => !!n && (n.mesh !== undefined || (n.children || []).some((c) => meshUnder(j, j.nodes[c])));
sh('python3 -m pip install -q bpy==5.3.0 numpy pillow');
fs.mkdirSync(WEB, { recursive: true });
const log = sh(`python3 -I ${path.join(REPO, 'art', '3_blender_3d', 'mirror_figures_game.py')} ${OUT}`);
const lines = log.split('\n').filter((l) => /^(GAME|EXPORTED)/.test(l));
for (const l of lines) console.log(l);
report(lines.includes('EXPORTED all'), 'the script ran to the end', '');
const GT = 'npx -y @gltf-transform/cli@4.1.1';
for (const f of FIGS) {
  const raw = path.join(OUT, `mw_${f}.glb`), web = path.join(WEB, `mw_${f}.glb`);
  if (!fs.existsSync(raw)) { report(false, `${f}: exported`, raw); continue; }
  const gl = lines.find((l) => l.startsWith(`GAME ${f} `)) || '';
  const g = gl.match(/tris (\d+) joined (\d+) moving (\d+) mirror (\d) drift ([\d.]+)/);
  const sample = triCount(gltf(path.join(REPO, 'art', '3_blender_3d', 'samples', 's56_mirror', `${f}.glb`)));
  const jr = gltf(raw), tr = triCount(jr);
  report(!!g && +g[1] === sample && +g[2] === sample && tr === sample, `${f}: triangles are the approved sample's (nothing decimated)`, { sample, built: g && +g[1], joined: g && +g[2], glb: tr });
  report(!!g && +g[5] <= 0.01, `${f}: the figure's bounds are the sample's (nothing moved by the join or the pivots)`, g ? { drift: +g[5] } : 'missing');
  const names = (jr.materials || []).map((m) => m.name), bad = names.filter((n) => !(RAMPS.has(n) || /^flat#[0-9A-F]{6}$/i.test(n)));
  report(names.length > 0 && bad.length === 0, `${f}: every material is a page ramp or flat#hex`, { names, bad });
  const pv = PIVOT[f], others = Object.values(PIVOT).filter((n) => n !== pv);
  report((!pv || (meshUnder(jr, node(jr, pv)) && +g[3] > 0)) && others.every((n) => !node(jr, n)), pv ? `${f}: node "${pv}" with its part under it` : `${f}: no moving-part node`,
    { pv, moving: g && +g[3], note: gl.replace(/^.*mats \d+ /, '').replace(/ names .*$/, '') });
  const fig = node(jr, 'fig'), sx = fig && fig.scale ? fig.scale[0] : 1;
  report(!!fig && (f === 'double' ? sx === -1 && +g[4] === 1 : sx === 1 && +g[4] === 0), `${f}: mirror ${f === 'double' ? 'kept (node fig at scale x -1)' : 'none'}`, { sx, mirror: g && +g[4] });
  try {
    sh(`${GT} prune ${raw} /tmp/c2.glb > /dev/null && ${GT} meshopt /tmp/c2.glb ${web} --quantization-volume scene > /dev/null`);
  } catch (x) { report(false, `${f}: compressed`, String(x).slice(0, 300)); continue; }
  const pm = (j) => j.meshes.flatMap((m) => m.primitives.map((q) => j.materials[q.material].name)).sort().join('|');
  const jw = gltf(web), kb = fs.statSync(web).size / 1024;
  report(pm(jw) === pm(jr) && new Set(jw.materials.map((m) => m.name)).size === jw.materials.length, `${f}: compressed file keeps each part's own material`, { raw: pm(jr), web: pm(jw) });
  const fw = node(jw, 'fig'), pvw = pv ? node(jw, pv) : null;
  // the pivot keeps its place and turn (the dequantising transform goes on the mesh node under it, not on the pivot)
  const same = (a, b) => JSON.stringify((a || []).map((v) => +v.toFixed(4))) === JSON.stringify((b || []).map((v) => +v.toFixed(4)));
  report(!pv || (pvw && meshUnder(jw, pvw) && same(pvw.translation, node(jr, pv).translation) && same(pvw.rotation, node(jr, pv).rotation)),
    `${f}: compressed file keeps the pivot node's place and turn`, pv ? { raw: [node(jr, pv).translation, node(jr, pv).rotation], web: pvw && [pvw.translation, pvw.rotation] } : 'none');
  report((jw.extensionsUsed || []).includes('EXT_meshopt_compression') && triCount(jw) === sample && !!fw && (fw.scale ? fw.scale[0] : 1) === sx && kb <= MAX_KB,
    `${f}: compressed with meshopt, triangles and mirror kept, at most ${MAX_KB} KB`, { kb: +kb.toFixed(1), raw_kb: +(fs.statSync(raw).size / 1024).toFixed(1), tris: triCount(jw), ext: jw.extensionsUsed });
  const b = fs.readFileSync(web);
  console.log(`BEGIN FILE mw_${f}.glb ${b.length}`); console.log(b.toString('base64').replace(/(.{1000})/g, '$1\n')); console.log('END FILE');
}
console.log(`RESULT s59 mirror glb ${pass} of ${all} pass`);
process.exit(pass === all ? 0 : 1);
