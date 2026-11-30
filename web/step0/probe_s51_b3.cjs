// Session 51 batch 3 probe (owner 29 Nov 09:32 "do the rest" of design/PANEL-mirror-rooms-29nov.md): R1 the Performer's line, H1 the hall's reflections,
// P1 the photographs' faces, D2 the parade's ranks, T1 the Double in his outline, O1 his hat and ruff at the house, S1 the dial's Laughs.
// Runs on CI (tools/probe_ci.sh), software GL, desktop 1280x720, game time only. Prints play-size pictures (page) between BEGIN FILE and END FILE.
// MUT=off serves every switch off and the old Performer line (each change's step must FAIL). Ends with RESULT s51 b3 n of m pass.
const path = require('path'), http = require('http'), fs = require('fs');
const pw = require(path.join(__dirname, '..', 'node_modules', 'playwright-core'));
const ROOT = __dirname, PAGE = 'night1.html', MUT = process.env.MUT || '';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.wasm': 'application/wasm' };
const SUB = { off: [
  ["  perfTip: 'The Performer. It does every act you bought. It cannot be beaten or outrun.',", "  perfTip: 'The Performer. It does every act you bought. Dodge its tell, then strike.',"],
  ['  doubleHim: true,', '  doubleHim: false,'], ['  mwGlbOn: true,', '  mwGlbOn: false,'], ['  hallRefl: true,', '  hallRefl: false,'], ['  photoFaces: true,', '  photoFaces: false,'],
  ['  paradeRanks: true,', '  paradeRanks: false,'], ['  houseHisHat: true,', '  houseHisHat: false,'], ['  tiltDialNum: true,', '  tiltDialNum: false,']] };
const srv = http.createServer((q, r) => {
  const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' });
  if (SUB[MUT] && path.basename(f) === PAGE) { let t = fs.readFileSync(f, 'utf8'); for (const [a, b] of SUB[MUT]) { if (t.split(a).length !== 2) throw new Error('mutation anchor not found once: ' + a); t = t.replace(a, b); } r.end(t); return; }
  r.end(fs.readFileSync(f));
});
let pass = 0, all = 0;
const report = (ok, name, info) => { all++; if (ok) pass++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name} | ${JSON.stringify(info)}`); };
const shots = [];
async function open(b, hash) {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 720 } });
  const pg = await ctx.newPage(), errs = [];
  pg.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
  await pg.goto(`http://127.0.0.1:${srv.address().port}/${PAGE}${hash}`); if (hash) await pg.reload();
  await pg.waitForFunction(() => window.__night && window.__night.S.ready, null, { timeout: 180000 });
  await pg.waitForSelector('#logo.hidden', { state: 'attached', timeout: 30000 });
  return { ctx, pg, errs };
}
// into tonight's Mirror World with a fixed route; then into the space named (figures put down unless keep), toll and gnaw off
const into = ([order, style, keep]) => {
  const N = window.__night, NS = N.NS, N1 = N.N1;
  for (const id of ['curtain', 'logo', 'fog']) { const e = document.getElementById(id); if (e) e.classList.add('hidden'); }
  NS.act = 'fall'; NS.actInfo = { scene: 'results', perfects: 1, goods: 2, misses: 1, actLaughs: 40, mask: 1 }; NS.hurt = { falls: 1, total: 0, rows: [], best: '', bestN: 0 };
  NS.routeOrder = order; NS.laughs = 60; N.enterMW();
  const M = NS.mw; M.tollRate = 0; N1.gnaw.on = false; M.laughs = 60;
  const leg = M.route.findIndex((l) => l.style === style);
  if (leg > 0) { N.mwLeaveLeg(); M.leg = leg; M.tips.length = 0; M.tip = ''; M.tipT = 0; N.mwEnterLeg(M); }
  if (!keep) for (const f of N.foes) if (f.kind !== 'double' && f.kind !== 'neighbour') f.alive = false;
  for (let i = 0; i < 30; i++) N.stepFrame(1 / 60);
  return { space: M.space };
};
const shot = async (pg, name) => { shots.push([name, (await pg.screenshot({ type: 'jpeg', quality: 80, timeout: 150000 })).toString('base64')]); };
(async () => {
  await new Promise((r) => srv.listen(0, r));
  const b = await pw.chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  require('./probe_nav.cjs')(b);
  // ----- night 1: the hall's reflections, his own look -----
  {
    const { ctx, pg, errs } = await open(b, '');
    await pg.evaluate(into, [null, 'corridor', false]);
    // session 55 (owner 29 Nov 16:43 "hall reflection should be same as him not 2 stupid paper cut out"; game changed on purpose, rule 18): each side's
    // reflection is a copy of his own model, mirrored about that side's glass, drawn only inside the panes (stencil), a beat behind him
    const h = await pg.evaluate(() => {
      const N = window.__night, NS = N.NS, M = NS.mw, R = NS.hallRefl, c = N.chars.clown;
      if (!R) return { none: true };
      const gl = document.getElementById('gl').getContext('webgl2');
      const out = { shown: R.map((r) => r.g.visible), stencil: !!(gl && gl.getContextAttributes().stencil), cards: 0, own: 0, masked: 0, meshes: 0 };
      for (const r of R) r.g.traverse((o) => { if (o.name && o.name.startsWith('card:')) out.cards++; if (o.isMesh) { out.meshes++; if (o.geometry === c.body.geometry || o.geometry === c.face.geometry) out.own++; if (o.material.stencilWrite && o.material.stencilFunc === 514) out.masked++; } });
      const z0 = M.z;
      for (let i = 0; i < 60; i++) { M.z -= 1.6 / 60; M.moving = true; N.stepFrame(1 / 60); }
      const w = new (c.root.position.constructor)(); R[1].dst[0].getWorldPosition(w);
      out.him = [+M.x.toFixed(3), +M.z.toFixed(3)]; out.refl = +R[0].dst[0].position.z.toFixed(3); out.lag = NS.hallH.lag; out.want = +(M.z + 1.6 * NS.hallH.lag).toFixed(3); out.moved = +(z0 - M.z).toFixed(2);
      out.mirrorX = +w.x.toFixed(3); out.wantX = +(2 * (N.N1.mwCorX + 0.26) - c.root.position.x).toFixed(3);
      return out;
    });
    report(!h.none && h.shown.every(Boolean) && h.cards === 0 && h.own === 4 && h.masked === h.meshes && h.stencil, 'night 1, the hall: his own model in the glass on each side, drawn only inside the panes', h);
    report(!h.none && Math.abs(h.refl - h.want) < 0.06 && Math.abs(h.mirrorX - h.wantX) < 0.2, 'night 1, the hall: the reflection is mirrored in the glass, a beat behind him (where he was the night\'s lag ago)', h);
    await shot(pg, 's51-hall-night1.jpg');
    // session 55: a true mirror shows him in the near panes only once he is down the hall (the fixed camera is behind the hall's start): two more pictures
    for (const [m, nm] of [[4, 's55-hall-mid.jpg'], [4, 's55-hall-far.jpg']]) {
      await pg.evaluate((m) => { const N = window.__night, M = N.NS.mw; for (let i = 0; i < m * 60 / 1.6; i++) { M.z -= 1.6 / 60; M.moving = true; N.stepFrame(1 / 60); } M.moving = false; for (let i = 0; i < 40; i++) N.stepFrame(1 / 60); }, m);
      await shot(pg, nm);
    }
    const hid = await pg.evaluate(() => { const N = window.__night, M = N.NS.mw; N.mwLeaveLeg(); M.leg = M.route.length - 1; N.mwEnterLeg(M); return N.NS.hallRefl ? N.NS.hallRefl.map((r) => r.g.visible) : null; });
    report(hid && hid.every((v) => !v), 'night 1: the reflections are not drawn outside the hall', { hid });
    report(!errs.length, 'night 1: no page errors', errs.slice(0, 3));
    await ctx.close();
  }
  // ----- night 7: the hall in the Performer's look, the rooms, the Performer's line -----
  {
    const { ctx, pg, errs } = await open(b, '#n=7&m=1&s=0&sp=photo.void.parade.tilt.house.theatre');
    const ORDER = ['photo', 'void', 'parade', 'tilt', 'house', 'theatre'];
    await pg.evaluate(into, [ORDER, 'corridor', false]);
    const h7 = await pg.evaluate(() => { const N = window.__night, R = N.NS.hallRefl, c = N.chars.clown; if (!R) return { none: true }; let own = 0; R[0].g.traverse((o) => { if (o.isMesh && o.geometry === c.body.geometry) own++; }); return { own, lag: N.NS.hallH.lag, want: N.N1.hallLag[6] }; });
    report(!h7.none && h7.own === 1 && h7.lag === h7.want, 'night 7, the hall: the reflection is still him, the night\'s lag later', h7);
    await pg.evaluate(() => { const N = window.__night, M = N.NS.mw; for (let i = 0; i < 40; i++) { M.z -= 1.6 / 60; M.moving = true; N.stepFrame(1 / 60); } });
    await shot(pg, 's51-hall-night7.jpg');
    // P1
    await pg.evaluate(into, [ORDER, 'photo', false]);
    const p1 = await pg.evaluate(() => { const m = window.__night.NS.photoFaces; return m ? { w: m.material.map.image.width, h: m.material.map.image.height, onScene: !!m.parent } : null; });
    report(p1 && p1.w === 768 && p1.onScene, 'the photographs: the three prints show his face (one canvas, three quads)', p1);
    await shot(pg, 's51-photographs.jpg');
    // D2
    await pg.evaluate(into, [ORDER, 'parade', true]);
    const d2 = await pg.evaluate(() => { const out = []; window.__night.scenes.mw.traverse((o) => { if (o.isInstancedMesh && o.material.customProgramCacheKey && /^paradeFlat/.test(o.material.customProgramCacheKey())) out.push({ key: o.material.customProgramCacheKey(), map: !!o.material.map, alphaTest: o.material.alphaTest, rep: o.material.map ? o.material.map.repeat.x : 0 }); }); return out; });
    report(d2.length === 3 && d2[0].map && d2[0].alphaTest === 0.5 && d2[1].map && d2[1].rep === 3 && !d2[2].map, 'the parade ground: the two near layers are ranks of soldiers (one to a flat, three behind), cut out, not blended', d2);
    for (let i = 0; i < 2; i++) await pg.evaluate(() => { const N = window.__night; for (let k = 0; k < 60; k++) N.stepFrame(1 / 60); });
    await shot(pg, 's51-parade.jpg');
    // S1
    await pg.evaluate(into, [ORDER, 'tilt', false]);
    const s1 = await pg.evaluate(() => {
      const N = window.__night, NS = N.NS, M = NS.mw, T = NS.tiltDial;
      if (!T) return null;
      M.laughs = 37; N.stepFrame(1 / 60); const v0 = T.tex.version, n0 = T.n;
      M.laughs = 37.3; N.stepFrame(1 / 60); const v1 = T.tex.version;
      M.laughs = 12; N.stepFrame(1 / 60); const v2 = T.tex.version;
      return { n0, same: v1 - v0, changed: v2 - v1, n2: T.n };
    });
    report(s1 && s1.n0 === 37 && s1.same === 0 && s1.changed === 1 && s1.n2 === 12, 'the scale room: the dial shows the Laughs he holds, redrawn only when the number changes', s1);
    await pg.evaluate(() => { const N = window.__night, M = N.NS.mw; M.laughs = 48; for (let k = 0; k < 30; k++) N.stepFrame(1 / 60); });
    await shot(pg, 's51-scale-dial.jpg');
    // O1
    await pg.evaluate(into, [ORDER, 'house', true]);
    const o1 = await pg.evaluate(() => {
      const N = window.__night, NS = N.NS, h = NS.houseHat; if (!h) return null;
      let p = h.parent, under = false; while (p) { if (p === NS.houseDoor) under = true; p = p.parent; }
      const a = new (NS.houseDoor.position.constructor)(), c = new (NS.houseDoor.position.constructor)(); h.getWorldPosition(a); NS.houseDoor.getWorldPosition(c);
      return { under, dist: +a.distanceTo(c).toFixed(2) };
    });
    report(o1 && o1.under && o1.dist < 1.2, 'the house: his bowler and ruff hang by its door (and move with it)', o1);
    await shot(pg, 's51-house-hat.jpg');
    // T1
    await pg.evaluate(into, [ORDER, 'theatre', true]);
    // session 59 (owner 30 Nov 08:16, "yes" to the s56 samples; game changed on purpose, rule 18): with N1.mwGlbOn the Double is the approved 3D
    // figure (his own model in the Mirror ramps, mirrored; probe_s59_b1 checks it), so T1's card applies only with mwGlbOn off
    const t1 = await pg.evaluate(() => { const N = window.__night, d = N.cast.double, p = [], m = new Set(); d.traverse((c) => { if (c.name && c.name.startsWith('card:')) p.push(c.name.slice(5)); if (c.isMesh) m.add(c.material.name); }); return { glb: !!N.N1.mwGlbOn, fig: !!d.getObjectByName('fig'), p, m: [...m] }; });
    report(t1.glb ? t1.fig && !t1.p.length && t1.m.includes('M_PALE') && t1.m.includes('M_DARK') : t1.p.indexOf('RUST_HAIR') >= 0 && t1.p.indexOf('WARM_WHITE') >= 0 && t1.p.indexOf('HAT') >= 0 && t1.p.indexOf('CANVAS') >= 0,
      'the toy theatre: the Double is him (mwGlbOn: the 3D figure in the Mirror ramps; off: cut in his outline and paint, bare card behind)', t1);
    await pg.evaluate(() => { const N = window.__night; for (let k = 0; k < 60; k++) N.stepFrame(1 / 60); });
    await shot(pg, 's51-theatre-double.jpg');
    // R1: the line, and on screen when he meets the Performer
    const r1 = await pg.evaluate(() => { const t = window.__night.N1.perfTip; return { t, strike: /strike|hit|dodge/i.test(t), still: /stand still|stop/i.test(t) }; });
    report(!r1.strike && !r1.still, 'the ring, last night: the Performer\'s line orders no strike and does not say stand still', r1);
    await pg.evaluate(into, [ORDER, 'ring', true]);
    await pg.evaluate(() => { const N = window.__night, NS = N.NS, M = NS.mw; M.x = NS.escDoorX; M.z = NS.escDoorZ + 0.3; N.stepFrame(1 / 60); });
    let met = false;
    for (let k = 0; k < 40 && !met; k++) { met = await pg.evaluate(() => { const N = window.__night, M = N.NS.mw; for (let i = 0; i < 15; i++) N.stepFrame(1 / 60); return !M.cutting && N.foes.some((f) => f.kind === 'performer'); }); if (!met) await pg.waitForTimeout(250); }
    const seen = await pg.evaluate(() => { const N = window.__night, M = N.NS.mw; for (let i = 0; i < 60; i++) N.stepFrame(1 / 60); return [M.tip].concat(M.tips).join(' / ') + ' | ' + document.getElementById('mwTip').innerText; });
    report(met && seen.indexOf(await pg.evaluate(() => window.__night.N1.perfTip)) >= 0, 'the ring, last night: meeting the Performer shows that line', { met, seen });
    await shot(pg, 's51-performer-line.jpg');
    report(!errs.length, 'night 7: no page errors', errs.slice(0, 3));
    await ctx.close();
  }
  for (const [name, b64] of shots) { console.log(`BEGIN FILE ${name} ${b64.length}`); console.log(b64.replace(/(.{1000})/g, '$1\n')); console.log('END FILE'); }
  console.log(`RESULT s51 b3 ${pass} of ${all} pass`);
  await b.close(); srv.close();
  process.exit(pass === all ? 0 : 1);
})().catch((e) => { console.log('FAIL probe crashed | ' + String(e && e.stack || e).slice(0, 400)); process.exit(1); });
