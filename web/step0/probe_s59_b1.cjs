// Session 59 batch 1 probe. Runs on CI (tools/probe_ci.sh), software GL: logic, counts and pictures (no timings).
// Owner 30 Nov 08:16: "yes and the swap is the next batch" to the four Mirror World samples (art/3_blender_3d/samples/s56_mirror/); the swap
// (N1.mwGlbOn). Night 7, fixed route, per screen (desk 1280 x 720, phone portrait 390 x 844), in each figure's own room (parade: the
// Sergeant, tilt: the Weigher, house: the Neighbour, theatre: the Double):
// A  the figure is the 3D one (node "fig" from mw_<id>.glb, no box-and-shape or card parts), with the approved sample's triangles
//    (art/3_blender_3d/samples/s56_mirror/<id>.glb: 67,084 / 35,032 / 54,456 / 75,464); every material through the page's ramps (no magenta);
// B  feet on the floor (lowest point within 2 cm of the root) and its height within 4% of N1.<kind>.h (the sample was built to it);
// C  its middle in the camera's frame and the frame under 500 draw calls and 500,000 triangles (rule 32);
// D  the Weigher's needle (node "needle") reads his Laughs: at 0 Laughs at -weigherDial, at full weight at +weigherDial, and only it turns;
// E  the Neighbour's hammer arm (node "arm") rises on its tell (rotation.x under -1 in its tell phase) and the arm carries the hammer;
// F  the Double keeps the sample's mirror (world determinant of node "fig" below 0);
// G  the void's pencil outlines: one hull per mesh of the four (NS.castHulls); no page error.
// Pictures (base64 jpeg between BEGIN FILE and END FILE) of each room on each screen. MUT=boxes serves mwGlbOn false (A, D, F must fail).
// Ends with RESULT s59 b1 n of m pass.
const path = require('path'), http = require('http'), fs = require('fs');
const pw = require(path.join(__dirname, '..', 'node_modules', 'playwright-core'));
const ROOT = __dirname, PAGE = 'night1.html', MUT = process.env.MUT || '';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.wasm': 'application/wasm', '.ktx2': 'image/ktx2' };
const SUB = { boxes: [['  mwGlbOn: true,', '  mwGlbOn: false,']] };
if (MUT && !SUB[MUT]) { console.log('FAIL unknown MUT ' + MUT); process.exit(1); }
const srv = http.createServer((q, r) => {
  const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' });
  if (SUB[MUT] && path.basename(f) === PAGE) { let t = fs.readFileSync(f, 'utf8'); for (const [a, b] of SUB[MUT]) { if (t.split(a).length !== 2) { console.log('FAIL mutation anchor not found once: ' + a); process.exit(1); } t = t.replace(a, b); } r.end(t); return; }
  r.end(fs.readFileSync(f));
});
let pass = 0, all = 0;
const report = (ok, name, info) => { all++; if (ok) pass++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name} | ${JSON.stringify(info).slice(0, 700)}`); };
const shots = [];
const ROOMS = [['parade', 'sergeant', 67084], ['tilt', 'weigher', 35032], ['house', 'neighbour', 54456], ['theatre', 'double', 75464]];
const ORDER = ['photo', 'void', 'parade', 'tilt', 'house', 'theatre'];
async function open(b, vp) {
  const ctx = await b.newContext({ viewport: vp });
  const pg = await ctx.newPage(), errs = [];
  pg.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
  await pg.goto(`http://127.0.0.1:${srv.address().port}/${PAGE}#n=7&m=1&s=0&sp=${ORDER.join('.')}`); await pg.reload();
  await pg.waitForFunction(() => window.__night && window.__night.S.ready, null, { timeout: 240000 });
  await pg.waitForSelector('#logo.hidden', { state: 'attached', timeout: 60000 });
  return { ctx, pg, errs };
}
// into tonight's Mirror World with the fixed route, then into the room named; the other figures there put down, toll and gnaw off (probe_s51_b3's route)
const into = ([order, style, kind]) => {
  const N = window.__night, NS = N.NS, N1 = N.N1;
  for (const id of ['curtain', 'logo', 'fog']) { const e = document.getElementById(id); if (e) e.classList.add('hidden'); }
  NS.act = 'fall'; NS.actInfo = { scene: 'results', perfects: 1, goods: 2, misses: 1, actLaughs: 40, mask: 1 }; NS.hurt = { falls: 1, total: 0, rows: [], best: '', bestN: 0 };
  NS.routeOrder = order; NS.laughs = 60; N.enterMW();
  const M = NS.mw; M.tollRate = 0; N1.gnaw.on = false; M.laughs = 60;
  const leg = M.route.findIndex((l) => l.style === style);
  if (leg > 0) { N.mwLeaveLeg(); M.leg = leg; M.tips.length = 0; M.tip = ''; M.tipT = 0; N.mwEnterLeg(M); }
  for (const f of N.foes) if (f.kind !== kind) f.alive = false;
  for (let i = 0; i < 30; i++) N.stepFrame(1 / 60);
  return { space: M.space, kinds: N.foes.filter((f) => f.alive).map((f) => f.kind) };
};
// what the figure is made of, where it stands, and the frame's counts (after two drawn frames)
const look = (kind) => new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(() => {
  const N = window.__night, NS = N.NS, N1 = N.N1, R = window.__walkTest.renderer, cam = N.mwCam, f = N.foes.find((q) => q.kind === kind);
  if (!f) return res(null);
  const root = f.root; root.updateMatrixWorld(true);
  let tris = 0, meshes = 0, cards = 0, magenta = 0, badName = [];
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  root.traverse((m) => {
    if (m.name && m.name.startsWith('card:')) cards++;
    if (!m.isMesh || NS.castHulls.includes(m)) return;
    meshes++; tris += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3;
    const u = m.material.uniforms || {}, c = u.uC0 && u.uC0.value, nm = String(m.material.name || '');
    if (c && c.r === 1 && c.g === 0 && c.b === 1) magenta++;
    if (!(N1.ramps[nm] || /^flat#[0-9A-F]{6}$/i.test(nm))) badName.push(nm);
    m.geometry.computeBoundingBox(); const g = m.geometry.boundingBox, e = m.matrixWorld.elements;
    for (const x of [g.min.x, g.max.x]) for (const y of [g.min.y, g.max.y]) for (const z of [g.min.z, g.max.z]) {
      const w = [e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]];
      for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], w[k]); hi[k] = Math.max(hi[k], w[k]); }
    }
  });
  const mid = [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2], v = mid.slice();
  const pe = cam.projectionMatrix.elements, ve = cam.matrixWorldInverse.elements;
  const vv = [0, 1, 2].map((r) => ve[r] * v[0] + ve[4 + r] * v[1] + ve[8 + r] * v[2] + ve[12 + r]), w = -vv[2];
  const ndc = [(pe[0] * vv[0] + pe[8] * vv[2]) / w, (pe[5] * vv[1] + pe[9] * vv[2]) / w];
  const fig = root.getObjectByName('fig');
  res({ space: NS.mw.space, fig: !!fig, det: fig ? +fig.matrixWorld.determinant().toFixed(6) : null, cards, meshes, tris, magenta, badName: badName.slice(0, 6),
    low: +(lo[1] - root.position.y).toFixed(3), h: +(hi[1] - lo[1]).toFixed(3), want: N1[kind].h, ndc: ndc.map((q) => +q.toFixed(2)), inFrame: w > 0 && Math.abs(ndc[0]) <= 1 && Math.abs(ndc[1]) <= 1,
    calls: R.info.render.calls, triangles: R.info.render.triangles, needle: !!root.getObjectByName('needle'), arm: !!root.getObjectByName('arm') });
})));
const shot = async (pg, name) => { shots.push([name, (await pg.screenshot({ type: 'jpeg', quality: 80, timeout: 150000 })).toString('base64')]); };
(async () => {
  await new Promise((r) => srv.listen(0, r));
  const b = await pw.chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  require('./probe_nav.cjs')(b);
  for (const [tag, vp] of [['desk', { width: 1280, height: 720 }], ['portrait', { width: 390, height: 844 }]]) {
    const { ctx, pg, errs } = await open(b, vp);
    if (tag === 'desk') {
      const g = await pg.evaluate(() => { const N = window.__night, NS = N.NS; let n = 0; for (const k of ['sergeant', 'weigher', 'neighbour', 'double']) N.cast[k].traverse((o) => { if (o.isMesh && !NS.castHulls.includes(o)) n++; }); return { hulls: NS.castHulls.length, meshes: n }; });
      report(g.hulls === g.meshes && g.meshes > 0, `${tag}: G the void's pencil outline has one hull per mesh of the four`, g);
    }
    for (const [style, kind, want] of ROOMS) {
      const e = await pg.evaluate(into, [ORDER, style, kind]);
      const L = await pg.evaluate(look, kind);
      if (!L) { report(false, `${tag} ${style}: the ${kind} is in its room`, e); continue; }
      report(L.space === style && L.fig && L.cards === 0 && L.tris === want && L.magenta === 0 && !L.badName.length,
        `${tag} ${style}: A the ${kind} is the 3D figure with the approved triangles, every part through the ramps`, { space: L.space, fig: L.fig, cards: L.cards, meshes: L.meshes, tris: L.tris, want, magenta: L.magenta, badName: L.badName });
      report(Math.abs(L.low) <= 0.02 && Math.abs(L.h / L.want - 1) <= 0.04, `${tag} ${style}: B feet on the floor, height within 4% of N1.${kind}.h`, { low: L.low, h: L.h, want: L.want });
      report(L.inFrame && L.calls < 500 && L.triangles < 500000, `${tag} ${style}: C in the frame, under 500 draw calls and 500,000 triangles`, { ndc: L.ndc, calls: L.calls, triangles: L.triangles });
      if (kind === 'weigher') {
        const d = await pg.evaluate(() => {
          const N = window.__night, M = N.NS.mw, f = N.foes.find((q) => q.kind === 'weigher'), n = f.needle, c = f.cfg, out = { sw: N.N1.weigherDial };
          if (!n) return out;
          const rx = n.rotation.x;
          M.x = f.x + 3; M.z = f.z + 3;
          M.laughs = 0; for (let i = 0; i < 3; i++) N.stepFrame(1 / 60); out.at0 = +n.rotation.y.toFixed(3);
          M.laughs = c.ref * c.heavy * 2; for (let i = 0; i < 3; i++) N.stepFrame(1 / 60); out.atFull = +n.rotation.y.toFixed(3);
          out.tiltKept = Math.abs(n.rotation.x - rx) < 1e-6 && Math.abs(rx) > 0.1; out.rx = +rx.toFixed(3);
          let parts = 0; n.traverse((o) => { if (o.isMesh) parts++; }); out.parts = parts;
          M.laughs = 60;
          return out;
        });
        report(d.at0 !== undefined && Math.abs(d.at0 + d.sw) < 0.01 && Math.abs(d.atFull - d.sw) < 0.01 && d.tiltKept && d.parts >= 1,
          `${tag} tilt: D the needle reads his Laughs across the dial's ticks (only the needle turns, the dial's tilt kept)`, d);
      }
      if (kind === 'neighbour') {
        const a = await pg.evaluate(() => {
          const N = window.__night, M = N.NS.mw, f = N.foes.find((q) => q.kind === 'neighbour'), out = { min: 0, ring: false };
          if (!f.arm) return { none: true };
          let hammer = 0; f.arm.traverse((o) => { if (o.isMesh && o.material.name === 'SILVER') hammer++; }); out.hammer = hammer;
          // run 192: the tell's last step raises the arm to -2.7 and turns the phase to the swing in the same step, so the tell phase is read on
          // every step the arm is up, not only at its lowest
          f.ph = 0; f.phT = 0;
          for (let i = 0; i < 120; i++) { M.x = f.x + 0.9; M.z = f.z + 0.4; N.stepFrame(1 / 60); if (f.arm.rotation.x < out.min) out.min = +f.arm.rotation.x.toFixed(2); if (f.ph === 1 && f.arm.rotation.x < -1) out.ring = true; }
          return out;
        });
        report(!a.none && a.min < -1 && a.ring && a.hammer >= 1, `${tag} house: E the hammer arm rises on its tell, in its tell phase, and carries the hammer`, a);
      }
      if (kind === 'double') report(L.det !== null && L.det < 0, `${tag} theatre: F the Double keeps the sample's mirror`, { det: L.det });
      await pg.evaluate(() => { const N = window.__night; for (let i = 0; i < 2; i++) N.stepFrame(1 / 60); });
      await shot(pg, `s59-${style}-${kind}-${tag}.jpg`);
    }
    report(!errs.length, `${tag}: G no page error`, errs.slice(0, 4));
    await ctx.close();
  }
  for (const [n, d] of shots) { console.log(`BEGIN FILE ${n} ${Buffer.from(d, 'base64').length}`); console.log(d.replace(/(.{1000})/g, '$1\n')); console.log('END FILE'); }
  console.log(`RESULT s59 b1 ${pass} of ${all} pass`);
  await b.close(); srv.close();
  process.exit(pass === all ? 0 : 1);
})().catch((e) => { console.log('FAIL probe crashed ' + String(e && e.stack || e).slice(0, 600)); process.exit(1); });
