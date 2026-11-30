// Session 58 batch 1 probe. Runs on CI (tools/probe_ci.sh), software GL: logic, counts and pictures (no timings).
// Owner 30 Nov 00:22: "yes" to the five round-5 figures (art/3_blender_3d/samples/s57_true/); the swap into the true ending (N1.trueGlbOn).
// Per screen (desk 1280 x 720, phone landscape 844 x 390, phone portrait 390 x 844), from the end card of a lost night 7, "Quit the job.":
// A  the five are the 3D figures (true_<id>.glb, one mesh per material), no card; every material through the page's ramps (no magenta), the
//    _RIM ones with the warm rim on and the others without;
// B  feet on the floor (lowest point within 2 cm of y 0) and each height over the clown's inside the approved range 0.85..1.2;
// C  they clap: each figure's key "apart" seen at 1 (hands apart) and at 0 (the approved pose, palms meeting) while in the light;
// D  at the thanks: all five drawn, draw calls under 150 and triangles under 500,000 (rule 32), and at least the five figures' triangles;
// A2 (run 174: glTF Transform's dedup had merged the emission-only materials) each figure's meshes have distinct ramps;
// E  on desk every figure's middle inside the frame; on the phones the count in frame is printed (INFO, the camera is the owner's call).
// Pictures (base64 jpeg between BEGIN FILE and END FILE) at the thanks on each screen. MUT=cards sets trueGlbOn false (A must fail);
// MUT=norim turns the rim off (A must fail); MUT=beamback is pictures only (session 58's option); F (session 59) the beam drawn behind
// them at the thanks, MUT=beamfront serves trueBeamBack false (F must fail). Ends with RESULT s58 b1 n of m pass.
const path = require('path'), http = require('http'), fs = require('fs');
const pw = require(path.join(__dirname, '..', 'node_modules', 'playwright-core'));
const ROOT = __dirname, PAGE = 'night1.html';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.wasm': 'application/wasm', '.ktx2': 'image/ktx2' };
const MUTS = {
  cards: [['  trueGlbOn: true,', '  trueGlbOn: false,']],
  // session 59: the beam over them again (F must fail)
  beamfront: [['  trueBeamBack: true,', '  trueBeamBack: false,']],
  norim: [['uRimOn: { value: rim ? 1 : 0 }', 'uRimOn: { value: 0 }']],
  // pictures only (an option for the owner, not a gate): the beam drawn first, behind the figures and the clown
  beamback: [['endObj.cone.position.y = 4.5;', 'endObj.cone.position.y = 4.5; endObj.cone.renderOrder = -1; cone.transparent = false;']],
};
const MUT = process.env.MUT || '';
if (MUT && !MUTS[MUT]) { console.log('FAIL unknown MUT ' + MUT); process.exit(1); }
const srv = http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split('?')[0]), f = path.join(ROOT, u);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
  if (MUT && u === '/' + PAGE) {
    let s = fs.readFileSync(f, 'utf8');
    for (const [a, b] of MUTS[MUT]) { if (s.split(a).length !== 2) { console.log('FAIL mutation anchor not found once: ' + a.slice(0, 60)); process.exit(1); } s = s.replace(a, b); }
    r.writeHead(200, { 'Content-Type': 'text/html' }); r.end(s); return;
  }
  r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f));
});
let pass = 0, all = 0;
const shots = [];
const report = (ok, name, info) => { all++; if (ok) pass++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name} | ${JSON.stringify(info).slice(0, 700)}`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const loseNight = () => { const N = window.__night; N.NS.result = 'lose'; N.NS.mwKept = 1; N.endCard(); };
// what the figures are made of (once, before they step in)
const make = () => {
  const N = window.__night, O = N.endObj, figs = O.trueFig || [];
  return figs.map((F) => {
    const ms = F.meshes || [];
    const mats = ms.map((m) => { const u = m.material.uniforms || {}, c = u.uC0 && u.uC0.value; return { name: m.material.name || '', rim: u.uRimOn ? u.uRimOn.value : -1, magenta: !!c && c.r === 1 && c.g === 0 && c.b === 1, morph: !!(m.morphTargetInfluences && m.morphTargetInfluences.length === 1) }; });
    return { card: !!F.t, meshes: ms.length, mats };
  });
};
// one sample: step, each figure's key and visibility; at the thanks also the render counts, the floor, heights and frame
const sample = () => {
  const N = window.__night, E = N.NS.end || {}, O = N.endObj, figs = O.trueFig || [];
  const s = { step: E.step, said: E.said || 0, apart: figs.map((F) => (F.m.visible ? F.apart : null)), restart: !!document.getElementById('again1') };
  if (E.step === 'tthank' && !window.__s58) {
    const R = window.__walkTest.renderer, cam = N.mwCam;
    const box = (o) => { const b = { lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9] }; o.updateMatrixWorld(true); o.traverse((m) => { if (!m.isMesh) return; m.geometry.computeBoundingBox(); const g = m.geometry.boundingBox, e = m.matrixWorld.elements; for (const x of [g.min.x, g.max.x]) for (const y of [g.min.y, g.max.y]) for (const z of [g.min.z, g.max.z]) { const w = [e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]]; for (let k = 0; k < 3; k++) { b.lo[k] = Math.min(b.lo[k], w[k]); b.hi[k] = Math.max(b.hi[k], w[k]); } } }); return b; };
    const cH = N.NS.clownH;
    const pe = cam.projectionMatrix.elements, ve = cam.matrixWorldInverse.elements;
    const ndc = (p) => { const v = [0, 1, 2].map((r) => ve[r] * p[0] + ve[4 + r] * p[1] + ve[8 + r] * p[2] + ve[12 + r]); const x = pe[0] * v[0] + pe[8] * v[2], y = pe[5] * v[1] + pe[9] * v[2], w = -v[2]; return [x / w, y / w]; };
    let tris = 0;
    const figInfo = figs.map((F) => { let t = 0; for (const m of F.meshes || []) t += m.geometry.index.count / 3; tris += t; const b = box(F.m), mid = [(b.lo[0] + b.hi[0]) / 2, (b.lo[1] + b.hi[1]) / 2, (b.lo[2] + b.hi[2]) / 2], n = ndc(mid); return { vis: F.m.visible, low: +b.lo[1].toFixed(3), ratio: +((b.hi[1] - b.lo[1]) / cH).toFixed(3), tris: t, inFrame: Math.abs(n[0]) <= 1 && Math.abs(n[1]) <= 1, ndc: n.map((v) => +v.toFixed(2)) }; });
    const u = (figs[0] && figs[0].meshes && figs[0].meshes[0].material.uniforms) || {};
    window.__s58 = { tone: { gloom: u.uGloomAmt ? u.uGloomAmt.value : -1, grade: u.uGradeAmt ? u.uGradeAmt.value : -1, paper: u.uPaper ? u.uPaper.value : -1 }, calls: R.info.render.calls, triangles: R.info.render.triangles, figTris: tris, figs: figInfo, beam: { order: O.cone.renderOrder, transparent: O.cone.material.transparent, want: !!N.N1.trueBeamBack } };
  }
  s.thanks = window.__s58 || null;
  return s;
};
async function open(b, hash, vp) {
  const ctx = await b.newContext({ viewport: vp });
  const pg = await ctx.newPage(), errs = [];
  pg.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
  await pg.goto(`http://127.0.0.1:${srv.address().port}/${PAGE}${hash}`); if (hash) await pg.reload();
  await pg.waitForFunction(() => window.__night && window.__night.S.ready, null, { timeout: 240000 });
  await pg.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.innerText === 'Start' && x.offsetParent); if (b) b.click(); });
  await pg.waitForFunction(() => document.getElementById('curtain').classList.contains('hidden'), null, { timeout: 60000 });
  return { ctx, pg, errs };
}
(async () => {
  await new Promise((r) => srv.listen(0, r));
  const b = await pw.chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  require('./probe_nav.cjs')(b);
  const errs = [];
  for (const [tag, vp] of [['desk', { width: 1280, height: 720 }], ['land', { width: 844, height: 390 }], ['phone', { width: 390, height: 844 }]]) {
    const { ctx, pg, errs: e } = await open(b, '#n=7&m=2&s=3&b=&t=&lo=0&sp=', vp);
    try {
      await pg.evaluate(loseNight);
      const mk = await pg.evaluate(make);
      const mats = mk.flatMap((f) => f.mats);
      report(mk.length === 5 && mk.every((f) => !f.card && f.meshes > 0 && f.mats.every((m) => m.morph)), `${tag}: the five are the 3D figures with the clap key, no card`, mk.map((f) => ({ card: f.card, meshes: f.meshes })));
      report(mk.every((f) => f.mats.length > 0 && new Set(f.mats.map((m) => m.name)).size === f.mats.length), `${tag}: each figure draws each of its parts with its own ramp (one material per mesh, none merged)`, mk.map((f) => f.mats.map((m) => m.name).join('|')));
      report(mats.length > 0 && mats.every((m) => !m.magenta && m.rim === (m.name.endsWith('_RIM') ? 1 : 0)), `${tag}: every material through the page's ramps, the rim on exactly the _RIM ones`,
        { n: mats.length, bad: mats.filter((m) => m.magenta || m.rim !== (m.name.endsWith('_RIM') ? 1 : 0)).slice(0, 4) });
      await pg.evaluate(() => document.getElementById('quitJob').click());
      const seen = [0, 1, 2, 3, 4].map(() => ({ lo: false, hi: false }));
      let th = null, t0 = Date.now(), shotT = false, steps = [];
      while (Date.now() - t0 < 420000) {
        const s = await pg.evaluate(sample).catch(() => null);
        if (!s) { await sleep(150); continue; }
        if (steps[steps.length - 1] !== s.step) steps.push(s.step);
        if (s.step === 'tsay' || s.step === 'tthank') s.apart.forEach((a, i) => { if (a === null) return; if (a <= 0.01) seen[i].lo = true; if (a >= 0.99) seen[i].hi = true; });
        if (s.thanks && !th) th = s.thanks;
        if (s.step === 'tthank' && !shotT) { shotT = true; shots.push([`s58-true-thanks-${tag}${MUT ? '-' + MUT : ''}.jpg`, (await pg.screenshot({ type: 'jpeg', quality: 82 })).toString('base64')]); }
        if (s.restart) break;
        await sleep(150);
      }
      report(seen.every((x) => x.lo && x.hi), `${tag}: they clap (each figure's key seen at 1, hands apart, and 0, palms meeting)`, seen);
      if (!th) throw new Error('no thanks step seen: ' + steps.join(','));
      report(th.figs.every((f) => f.vis && Math.abs(f.low) <= 0.02 && f.ratio >= 0.85 && f.ratio <= 1.2), `${tag}: all five in the light, feet on the floor, heights over the clown's inside 0.85..1.2`, th.figs.map((f) => [f.low, f.ratio]));
      report(th.calls > 0 && th.calls < 150 && th.triangles < 500000 && th.triangles >= th.figTris, `${tag}: at the thanks draw calls under 150, triangles under 500,000 and at least the figures' own`, { calls: th.calls, triangles: th.triangles, figures: th.figTris });
      report(th.tone.gloom === 0 && th.tone.grade === 0 && th.tone.paper === 0, `${tag}: the figures in their own ramp colours (gloom, grade and paper 0 at the thanks)`, th.tone);
      // session 59 (owner 30 Nov, "B: beam behind"): F the warm beam drawn first, behind everyone (opaque list, renderOrder -1)
      report(th.beam.want && th.beam.order === -1 && th.beam.transparent === false, `${tag}: F at the thanks the warm beam is drawn first, behind the five and him`, th.beam);
      const inF = th.figs.filter((f) => f.inFrame).length;
      if (tag === 'desk') report(inF === 5, 'desk: every figure in the frame at the thanks', th.figs.map((f) => f.ndc));
      else console.log(`INFO ${tag}: ${inF} of 5 figures in the frame at the thanks | ${JSON.stringify(th.figs.map((f) => f.ndc))}`);
    } catch (x) { report(false, `${tag} run`, String(x).slice(0, 200)); }
    errs.push(...e); await ctx.close();
  }
  report(errs.length === 0, 'no page errors', errs.slice(0, 3));
  for (const [name, b64] of shots) { console.log(`BEGIN FILE ${name} ${Buffer.from(b64, 'base64').length}`); console.log(b64.replace(/(.{1000})/g, '$1\n')); console.log('END FILE'); }
  console.log(`RESULT s58 b1 ${pass} of ${all} pass${MUT ? ' (MUT=' + MUT + ')' : ''}`);
  await b.close(); srv.close();
  process.exit(pass === all ? 0 : 1);
})().catch((x) => { console.log('FAIL probe error | ' + String(x && x.stack || x).slice(0, 400)); process.exit(1); });
