// Session 50 batch 1 probe (owner 29 Nov 06:48: "brand-new room styles (the GDD's house front and toy theatre)"). Runs on CI (tools/probe_ci.sh),
// software GL, desktop 1280x720, logic only; game time only (stepFrame at 1/60 s inside one evaluate per step).
// Routes: no house or theatre before night 3 (N1.mwFrom); from night 3, with the four old rooms seen, both are on every route, the house led by the
//   Neighbour and the theatre by the Double; tit-for-tat earns the Neighbour.
// The house: a gag landing on the Neighbour breaks the next piece, which falls to the path and lies there; the Neighbour's swing has a tell of at least
//   0.4 s and costs its strike when he stays, nothing when he steps away; once knocked over it answers.
// The theatre: the Double stands where he stood a beat (delay) ago, mirrored across the stage's middle; it copies a gag a beat late at the spot he
//   stood (costs when he stays, nothing when he steps away), copies nothing while knocked over, and is never the guard; the flats move on its beat.
// Prints a play-size picture of each room (the canvas, 1280x720) as base64 between BEGIN FILE and END FILE.
// MUT=from serves N1.mwFrom from night 1 (the night 1-2 steps must FAIL); MUT=notit without the house break (the break steps must FAIL);
// MUT=nocopy without the Double's copy (the copy steps must FAIL). Ends with RESULT s50 b1 n of m pass.
const path = require('path'), http = require('http'), fs = require('fs');
const pw = require(path.join(__dirname, '..', 'node_modules', 'playwright-core'));
const ROOT = __dirname, PAGE = 'night1.html', MUT = process.env.MUT || '';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.wasm': 'application/wasm' };
const SUB = {
  from: ['  mwFrom: { house: 3, theatre: 3 },', '  mwFrom: { house: 1, theatre: 1 },'],
  notit: ["if (NS.mw.space === 'house') houseBreak(); }", '}'],
  nocopy: ['f.copyT = f.cfg.delay; f.cpX = M.x;', 'f.cpX = M.x;'],
};
const srv = http.createServer((q, r) => {
  const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' });
  if (SUB[MUT] && path.basename(f) === PAGE) { const t = fs.readFileSync(f, 'utf8'), [a, b] = SUB[MUT]; if (t.split(a).length !== 2) throw new Error('mutation anchor not found once'); r.end(t.replace(a, b)); return; }
  r.end(fs.readFileSync(f));
});
let pass = 0, all = 0;
const report = (ok, name, info) => { all++; if (ok) pass++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name} | ${JSON.stringify(info)}`); };
async function open(b, hash) {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 720 } });
  const pg = await ctx.newPage(), errs = [];
  pg.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
  await pg.goto(`http://127.0.0.1:${srv.address().port}/${PAGE}${hash}`); if (hash) await pg.reload();
  await pg.waitForFunction(() => window.__night && window.__night.S.ready, null, { timeout: 180000 });
  await pg.waitForSelector('#logo.hidden', { state: 'attached', timeout: 30000 });
  return { ctx, pg, errs };
}
// the game's own picture: one frame drawn, then the canvas read in the same task (the title curtain covers the page in this probe)
const GRAB = () => { const N = window.__night; N.stepFrame(1 / 60); return document.getElementById('gl').toDataURL('image/jpeg', 0.85).split(',')[1]; };
const routes = (c) => {
  const N = window.__night, NS = N.NS, out = [];
  NS.act = c.act; NS.actInfo = { scene: 'results', perfects: c.p, goods: 2, misses: c.m, actLaughs: 40, mask: 1 };
  NS.hurt = { falls: c.falls, total: 0, rows: [], best: '', bestN: 0 }; NS.routeOrder = null;
  for (let i = 0; i < 20; i++) out.push(N.mwBuildRoute().map((l) => ({ s: l.style, g: l.group })));
  return { routes: out, night: NS.night };
};
// into the route's space `leg` of a route fixed to house then theatre (tit-for-tat earned), the other figures put down; toll and gnaw off for the measurements
const into = (leg) => {
  const N = window.__night, NS = N.NS, N1 = N.N1;
  NS.act = 'trade'; NS.actInfo = { scene: 'results', perfects: 0, goods: 2, misses: 0, actLaughs: 40, mask: 1 }; NS.hurt = { falls: 0, total: 0, rows: [], best: '', bestN: 0 };
  NS.routeOrder = ['house', 'theatre']; N.enterMW();
  const M = NS.mw; M.tollRate = 0; N1.gnaw.on = false; M.laughs = 300; M.cutting = false;
  M.bag && (M.bag.length = 0); for (const f of N.foes) f.alive = false; M.tips.length = 0;
  N.mwLeaveLeg(); M.leg = leg; N.mwEnterLeg(M); M.t = 0;
  N.input.tx = 0; N.input.ty = 0; N.input.kx = 0; N.input.ky = 0;
  return { space: M.space, group: M.group, kinds: N.foes.filter((f) => f.alive).map((f) => f.kind), route: M.route.map((l) => l.style) };
};
(async () => {
  await new Promise((r) => srv.listen(0, r));
  const b = await pw.chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  require('./probe_nav.cjs')(b);
  const OLD = 'photo.void.parade.tilt';
  for (const [n, sp] of [[1, ''], [2, 'photo']]) {
    const { ctx, pg, errs } = await open(b, n === 1 ? '' : `#n=${n}&m=1&s=0&sp=${sp}`);
    for (const c of [{ act: 'fall', falls: 1, p: 1, m: 1 }, { act: 'trade', falls: 0, p: 0, m: 0 }]) {
      const r = await pg.evaluate(routes, c);
      const bad = r.routes.filter((rt) => rt.some((l) => l.s === 'house' || l.s === 'theatre'));
      report(r.night === n && !bad.length, `night ${n}, act ${c.act}: no house front and no toy theatre before night 3`, bad.slice(0, 1).map((x) => x.map((l) => l.s)));
    }
    report(!errs.length, `night ${n}: no page errors`, errs.slice(0, 3));
    await ctx.close();
  }
  {
    const { ctx, pg, errs } = await open(b, `#n=3&m=1&s=0&sp=${OLD}`);
    for (const c of [{ act: 'fall', falls: 1, p: 1, m: 1 }, { act: 'scale', falls: 0, p: 1, m: 0 }]) {
      const r = await pg.evaluate(routes, c);
      const miss = r.routes.filter((rt) => !rt.some((l) => l.s === 'house') || !rt.some((l) => l.s === 'theatre'));
      report(r.night === 3 && !miss.length, `night 3 (old rooms seen), act ${c.act}: the house front and the toy theatre on every route`, miss.slice(0, 1).map((x) => x.map((l) => l.s)));
      const badG = [];
      for (const rt of r.routes) for (const l of rt) if ((l.s === 'house' && l.g[0] !== 'neighbour') || (l.s === 'theatre' && l.g[0] !== 'double') || ((l.s === 'house' || l.s === 'theatre') && new Set(l.g).size < 2)) badG.push(l);
      report(!badG.length, `night 3, act ${c.act}: the house led by the Neighbour, the theatre by the Double, two types each`, badG.slice(0, 2));
    }
    const ros = await pg.evaluate(() => { const N = window.__night, NS = N.NS; NS.act = 'trade'; NS.actInfo = { scene: 'results', perfects: 0, goods: 2, misses: 0, actLaughs: 40, mask: 1 }; NS.hurt = { falls: 0, total: 0, rows: [], best: '', bestN: 0 }; NS.routeOrder = null; return N.mwBuildRoute().map((l) => l.style); });
    report(ros.indexOf('house') > 0, 'night 3, tit-for-tat: the house front is on the route', ros);

    // ----- the house -----
    const h0 = await pg.evaluate(into, 1);
    report(h0.space === 'house' && h0.kinds.indexOf('neighbour') >= 0 && h0.kinds.length >= 2, 'the house: entered with the Neighbour and a partner', h0);
    const br = await pg.evaluate(() => {
      const N = window.__night, NS = N.NS, M = NS.mw, f = N.foes.find((q) => q.kind === 'neighbour');
      for (const q of N.foes) if (q !== f) q.alive = false;
      const p = NS.housePieces[0], y0 = p.m.position.y;
      f.x = M.x + 1.0; f.z = M.z; N.hitFoe(f, 1, M.x, M.z);
      const broke = NS.houseBroken, ans = f.answer;
      for (let i = 0; i < 40; i++) N.stepFrame(1 / 60);
      const out = { broke, ans, y0: +y0.toFixed(2), y1: +p.m.position.y.toFixed(3), lyingX: +p.m.rotation.x.toFixed(2), falling: NS.houseFalling, tip: M.tips.concat(M.tip).join(' / ') };
      for (let k = 0; k < 3; k++) { f.escT = 0; f.root.rotation.x = 0; f.x = M.x + 1.0; f.z = M.z; N.hitFoe(f, 1, M.x, M.z); }
      for (let i = 0; i < 40; i++) N.stepFrame(1 / 60);
      out.broke4 = NS.houseBroken; out.down4 = NS.housePieces.slice(0, 4).every((q) => q.m.position.y < 0.05);
      return out;
    });
    report(br.broke === 1 && br.y1 < 0.05 && br.y0 > 3 && Math.abs(br.lyingX + 1.57) < 0.02 && br.falling === 0 && br.tip.indexOf('breaks a piece of your house') >= 0, 'the house: a gag on the Neighbour breaks a pane; it falls to the path and lies there; the tip says why', br);
    report(br.broke4 === 4 && br.down4, 'the house: four gags, four pieces down', { broke4: br.broke4, down4: br.down4 });
    report(br.ans === true, 'the house: knocked over, the Neighbour answers (faster to its next swing)', { answer: br.ans });
    const sw = await pg.evaluate(() => {
      const N = window.__night, NS = N.NS, M = NS.mw, f = N.foes.find((q) => q.kind === 'neighbour'), out = {};
      for (const stay of [true, false]) {
        f.escT = 0; f.root.rotation.x = 0; f.ph = 0; f.answer = false; f.x = M.x + 1.0; f.z = M.z; M.fall = null;
        const l0 = M.laughs; let tell = -1, t = 0, hitAt = -1;
        for (let i = 0; i < 90; i++) {
          N.stepFrame(1 / 60); t += 1 / 60;
          if (tell < 0 && f.ph === 1) tell = t;
          if (!stay && tell >= 0 && t - tell > 0.25 && t - tell < 0.27) { M.x -= 1.6; }
          if (hitAt < 0 && l0 - M.laughs > 1) hitAt = t;
        }
        out[stay ? 'stay' : 'step'] = { drop: +(l0 - M.laughs).toFixed(2), tellSecs: hitAt > 0 ? +(hitAt - tell).toFixed(3) : null, ring: true };
      }
      return out;
    });
    // session 58 batch 3: a figure's hit is taken at tonight's share (N1.mwHitNights), read from the page
    const K1 = await pg.evaluate(() => { const N = window.__night, a = N.N1.mwHitNights; return a[Math.min(N.NS.night, a.length) - 1]; });
    report(sw.stay.drop >= 7.5 * K1 && sw.stay.tellSecs >= 0.4, 'the house: staying in the swing costs its strike, after a tell of at least 0.4 s', sw.stay);
    report(sw.step.drop < 0.5, 'the house: stepping away during the tell costs nothing', sw.step);
    await pg.evaluate(() => { const N = window.__night, M = N.NS.mw, f = N.foes.find((q) => q.kind === 'neighbour'), P = N.boxRoom('house'); f.ph = 0; f.x = P.at[0] + 0.8; f.z = P.at[1] - 0.4; M.x = P.at[0] - 1.6; M.z = P.at[1] + 0.6; M.tips.length = 0; N.stepFrame(1 / 60); });
    const shotH = await pg.evaluate(GRAB);

    // ----- the theatre -----
    const t0 = await pg.evaluate(into, 2);
    const g0 = await pg.evaluate(() => {
      const N = window.__night, NS = N.NS, M = NS.mw, P = N.boxRoom('theatre'), f = N.foes.find((q) => q.kind === 'double');
      for (let i = 0; i < 2; i++) N.stepFrame(1 / 60);
      return { dx: f ? +(f.x - P.at[0]).toFixed(2) : null, want: -(M.x - P.at[0]), vs: M.vs, beat0: N.theatreU.uBeat.value };
    });
    report(t0.space === 'theatre' && t0.kinds.indexOf('double') >= 0 && t0.kinds.length >= 2, 'the theatre: entered with the Double and a partner', t0);
    report(g0.dx !== null && Math.abs(g0.dx - g0.want) < 0.2, 'the theatre: the Double starts at his place mirrored (never moved to guard the door)', g0);
    const mir = await pg.evaluate(() => {
      const N = window.__night, NS = N.NS, M = NS.mw, P = N.boxRoom('theatre'), f = N.foes.find((q) => q.kind === 'double');
      for (const q of N.foes) if (q !== f) q.alive = false;
      const at = (x, z, secs) => { for (let i = 0; i < Math.round(secs * 60); i++) { M.x = P.at[0] + x; M.z = P.at[1] + z; N.stepFrame(1 / 60); } return [+(f.x - P.at[0]).toFixed(2), +(f.z - P.at[1]).toFixed(2)]; };
      const b0 = N.theatreU.uBeat.value;
      const a = at(-2.0, 0.5, 2.0), b = at(-1.0, -0.5, 0.3), c = at(-1.0, -0.5, 1.5);
      return { settled: a, beatLate: b, caught: c, beats: +(N.theatreU.uBeat.value - b0).toFixed(2) };
    });
    report(Math.abs(mir.settled[0] - 2.0) < 0.1 && Math.abs(mir.settled[1] - 0.5) < 0.1 && Math.abs(mir.caught[0] - 1.0) < 0.1 && Math.abs(mir.caught[1] + 0.5) < 0.1, 'the theatre: the Double stands where he stood, mirrored across the stage', mir);
    report(mir.beatLate[0] > 1.4, 'the theatre: it is a beat late (0.3 s after his step it has not followed)', mir.beatLate);
    report(mir.beats > 5, 'the theatre: the flats move on its beat while it is up', { beats: mir.beats });
    const cp = await pg.evaluate(() => {
      const N = window.__night, NS = N.NS, M = NS.mw, P = N.boxRoom('theatre'), f = N.foes.find((q) => q.kind === 'double'), out = {};
      for (const stay of [true, false]) {
        f.escT = 0; f.root.rotation.x = 0; f.copyT = 0; M.cd = 0; M.fall = null; M.x = P.at[0] - 2.5; M.z = P.at[1] + 1.0; f.histFill = true;
        N.stepFrame(1 / 60);
        N.gag('slap');
        const l0 = M.laughs, queued = +f.copyT.toFixed(2);
        for (let i = 0; i < 50; i++) { if (!stay && i === 15) M.x += 1.8; N.stepFrame(1 / 60); }
        out[stay ? 'stay' : 'step'] = { queued, drop: +(l0 - M.laughs).toFixed(2) };
      }
      f.escT = 0; f.copyT = 0; M.cd = 0; N.hitFoe(f, 1, M.x, M.z); M.cd = 0; N.gag('slap'); out.knocked = { escT: +f.escT.toFixed(2), copyT: f.copyT };
      return out;
    });
    const K2 = await pg.evaluate(() => { const N = window.__night, a = N.N1.mwHitNights; return a[Math.min(N.NS.night, a.length) - 1]; });
    report(cp.stay.queued >= 0.4 && cp.stay.drop >= 5.5 * K2, 'the theatre: it copies his gag a beat late where he stood: staying there costs its strike', cp.stay);
    report(cp.step.queued >= 0.4 && cp.step.drop < 0.5, 'the theatre: stepping away from the copy costs nothing', cp.step);
    report(cp.knocked.escT > 0 && cp.knocked.copyT === 0, 'the theatre: knocked over, it copies nothing', cp.knocked);
    await pg.evaluate(() => { const N = window.__night, M = N.NS.mw, P = N.boxRoom('theatre'), f = N.foes.find((q) => q.kind === 'double'); f.escT = 0; f.root.rotation.x = 0; f.copyT = 0; M.tips.length = 0; for (let i = 0; i < 80; i++) { M.x = P.at[0] - 1.6; M.z = P.at[1] + 0.8; N.stepFrame(1 / 60); } });
    const shotT = await pg.evaluate(GRAB);
    report(!errs.length, 'night 3: no page errors', errs.slice(0, 3));
    for (const [name, b64] of [['s50-house-front.jpg', shotH], ['s50-toy-theatre.jpg', shotT]]) { console.log(`BEGIN FILE ${name} ${b64.length}`); console.log(b64.replace(/(.{1000})/g, '$1\n')); console.log('END FILE'); }
    await ctx.close();
  }
  console.log(`RESULT s50 b1 ${pass} of ${all} pass`);
  await b.close(); srv.close(); process.exit(pass === all ? 0 : 1);
})().catch((x) => { console.log('FAIL probe error | ' + String(x && x.stack || x).slice(0, 400)); process.exit(1); });
