// Session 49 batch 2 probe (owner 29 Nov 05:50 item 3: "create more room variants for the Mirror, as spoken after every night, number of room
// increase and all to end at the ring/arena"). Runs on CI (tools/probe_ci.sh), software GL, desktop 1280x720, logic only; game time only.
// The route is built the game's own way (mwBuildRoute, NS.routeOrder null) 20 times for two act results on nights 1-7:
//   one more space each night (N1.mwSpaces, 3 on night 1 to 9 on night 7), the mirror hall first, the ring last and only last, never the same room
//   twice in a row, each middle room led by its own insecurity with two different types; a room's layouts alternate within a route, and a room seen on
//   an earlier night starts on its mirrored layout.
// Night 7: every space of a real route is entered: on a mirrored layout his start, the figures' starts and the door are on the other side (the void's
//   door at doorAlt), and walking into the door starts the cut to the next space.
// MUT=novar serves the page with N1.mwVariants false (the layout steps must FAIL); MUT=norep with N1.mwRepeat false (the night 5-7 lengths must FAIL).
// Ends with RESULT s49 b2 n of m pass.
const path = require('path'), http = require('http'), fs = require('fs');
const pw = require(path.join(__dirname, '..', 'node_modules', 'playwright-core'));
const ROOT = __dirname, PAGE = 'night1.html', MUT = process.env.MUT || '';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.wasm': 'application/wasm' };
const SW = { novar: 'mwVariants', norep: 'mwRepeat' };
const srv = http.createServer((q, r) => {
  const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' });
  if (SW[MUT] && path.basename(f) === 'night1.html') { const t = fs.readFileSync(f, 'utf8'), k = `  ${SW[MUT]}: true,`; if (t.split(k).length !== 2) throw new Error('switch not found once'); r.end(t.replace(k, `  ${SW[MUT]}: false,`)); return; }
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
const CASES = [
  { name: 'fall with a Perfect and a miss', act: 'fall', falls: 1, p: 1, m: 1 },
  { name: 'the scale', act: 'scale', falls: 0, p: 1, m: 0 },
];
const build = (c) => {
  const N = window.__night, NS = N.NS, out = [];
  NS.act = c.act; NS.actInfo = { scene: 'results', perfects: c.p, goods: 2, misses: c.m, actLaughs: 40, mask: 1 };
  NS.hurt = { falls: c.falls, total: 0, rows: [], best: '', bestN: 0 }; NS.routeOrder = null;
  for (let i = 0; i < 20; i++) out.push(N.mwBuildRoute().map((l) => ({ s: l.style, g: l.group, v: l.v })));
  const own = {}; for (const k in N.N1.mwStyleOf) own[N.N1.mwStyleOf[k]] = k;
  return { routes: out, max: N.N1.mwSpaces[Math.min(NS.night, N.N1.mwSpaces.length) - 1], night: NS.night, seen: (N.RUN.sp || []).slice(), own };
};
const SEEN = { 1: [], 2: ['photo'], 3: ['photo', 'void', 'parade'], 4: ['photo', 'void', 'parade', 'tilt'], 5: ['photo', 'void', 'parade', 'tilt'], 6: ['photo', 'void', 'parade', 'tilt'], 7: ['photo', 'void', 'parade', 'tilt'] };
(async () => {
  await new Promise((r) => srv.listen(0, r));
  const b = await pw.chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  require('./probe_nav.cjs')(b);
  const maxes = {};
  for (let n = 1; n <= 7; n++) {
    const { ctx, pg, errs } = await open(b, n === 1 ? '' : `#n=${n}&m=1&s=0&sp=${SEEN[n].join('.')}`);
    for (const c of CASES) {
      const r = await pg.evaluate(build, c);
      maxes[n] = r.max;
      const lens = [...new Set(r.routes.map((x) => x.length))];
      report(r.night === n && (n === 1 ? lens.every((l) => l <= r.max) : lens.length === 1 && lens[0] === r.max), `night ${n}, ${c.name}: every route has ${n === 1 ? 'at most ' : ''}${r.max} spaces`, { lens, sample: r.routes[0].map((l) => l.s + (l.v ? "'" : '')) });
      const bad = r.routes.filter((rt) => rt[0].s !== 'corridor' || rt[rt.length - 1].s !== 'ring' || rt.slice(0, -1).some((l) => l.s === 'ring') || rt.some((l, i) => i && l.s === rt[i - 1].s));
      report(!bad.length, `night ${n}, ${c.name}: the hall first, the ring last and only last, never one room twice in a row`, bad.slice(0, 2).map((x) => x.map((l) => l.s)));
      const badV = [];
      for (const rt of r.routes) {
        const last = {};
        for (const l of rt) {
          if (l.s === 'corridor' || l.s === 'ring') continue;
          const want = l.s in last ? 1 - last[l.s] : (r.seen.indexOf(l.s) >= 0 ? 1 : 0);
          if (l.v !== want) badV.push(rt.map((q) => q.s + ':' + q.v).join(' '));
          last[l.s] = l.v;
        }
      }
      report(!badV.length, `night ${n}, ${c.name}: a room's layouts alternate, a room seen before starts mirrored`, badV.slice(0, 2));
      const badG = [];
      for (const rt of r.routes) for (const l of rt) { const g = l.g || []; if (new Set(g).size < 2 || new Set(g).size !== g.length || (l.s !== 'corridor' && l.s !== 'ring' && g[0] !== r.own[l.s])) badG.push(l); }
      report(!badG.length, `night ${n}, ${c.name}: each space two different types, each middle room led by its own insecurity`, badG.slice(0, 3));
    }
    if (n === 7) {
      const rt = await pg.evaluate(() => { const N = window.__night, NS = N.NS; NS.act = 'fall'; NS.actInfo = { scene: 'results', perfects: 0, goods: 2, misses: 0, actLaughs: 40, mask: 1 }; NS.hurt = { falls: 1, total: 0, rows: [], best: '', bestN: 0 }; NS.routeOrder = null; N.enterMW(); NS.mw.laughs = 900; return NS.mw.route.map((l) => ({ s: l.style, v: l.v || 0 })); });
      report(rt.length === 9 && rt.some((l) => l.v === 1) && rt.some((l) => l.s !== 'corridor' && l.s !== 'ring' && !l.v), 'night 7: a real route of 9 spaces with both layouts', rt.map((l) => l.s + (l.v ? "'" : '')));
      for (let i = 1; i < rt.length - 1; i++) {
        // the last space's cut (fadeThen, real time) is over before this one is set up
        await pg.waitForTimeout(900);
        const r = await pg.evaluate((leg) => {
          const N = window.__night, NS = N.NS, N1 = N.N1, M = NS.mw, v3 = new (N.chars.clown.root.position.constructor)();
          M.bag && (M.bag.length = 0); M.brk = null; for (const f of N.foes) f.alive = false; M.tips.length = 0; M.cutting = false;
          N.mwLeaveLeg(); M.leg = leg; N.mwEnterLeg(M); M.t = 0;
          const st = M.space, P = N.boxRoom(st), V = N1.voidRoom, s = M.route[leg].v === 1 ? -1 : 1, out = { st, v: M.route[leg].v || 0, vs: M.vs };
          if (P) {
            out.start = +(M.x - P.at[0]).toFixed(3); out.wantStart = s * P.start[0];
            const door = N.roomDoor(st);
            door.updateMatrixWorld(true); door.getWorldPosition(v3); out.door = +(v3.x - P.at[0]).toFixed(3); out.wantDoor = s * P.doorX;
            const guard = (M.group || []).find((k) => k !== 'light' && (N1.escNoGuard || []).indexOf(k) < 0);
            out.figs = N.foes.filter((f) => f.alive && f.kind !== guard && P.foes[f.kind]).map((f) => [f.kind, +(f.x - P.at[0]).toFixed(3), s * P.foes[f.kind][0]]);
            M.x = P.at[0] + s * P.doorX; M.z = P.at[1] - P.half[1] + 0.32;
          } else {
            // session 51 batch 2 (owner 29 Nov 09:32, N1.voidSmile): he starts at the smile's corner on his layout's side, the door at the first spot along it, the way
            // on at the far corner (rule 18: the game changed on purpose); without the smile, session 49's start and doors
            const A = N1.voidSmileArc, u = -1 + 2 / (A ? A.spots : 1);
            const d = N1.voidSmile ? [A.x * u, A.zEnd + (A.zMid - A.zEnd) * (1 - u * u)] : s === -1 ? V.doorAlt : V.door;
            out.start = +(M.x - V.at[0]).toFixed(3); out.wantStart = N1.voidSmile ? -s * A.x : s * V.start[0];
            NS.voidDoorG.updateMatrixWorld(true); NS.voidDoorG.getWorldPosition(v3); out.door = [+(v3.x - V.at[0]).toFixed(3), +(v3.z - V.at[1]).toFixed(3)]; out.wantDoor = [s * d[0], d[1]];
            out.figs = [];
            const e = N1.voidSmile ? [s * A.x, A.zEnd] : [s * d[0], d[1]];
            if (M.smile) { M.smile.i = M.smile.spots.length - 1; M.smile.gapT = 0; }
            M.x = V.at[0] + e[0]; M.z = V.at[1] + e[1] + 0.3;
          }
          for (const f of N.foes) f.alive = false;
          // session 51 batch 2: the void's way on first shows the smile for a beat (N1.voidSmileShow), then cuts; session 53 batch 2: the photograph
          // room's door first takes his picture and holds a beat (N1.photoLeaveShow), then cuts (rule 18, the game changed on purpose)
          const beat = M.smile ? N1.voidSmileShow.secs : M.space === 'photo' && N1.photoLeave ? N1.photoLeaveShow.secs : 0;
          const steps = beat ? 3 + Math.ceil(beat * 60) + 3 : 3;
          for (let k = 0; k < steps; k++) N.stepFrame(1 / 60);
          out.cut = M.cutting;
          return out;
        }, i);
        const near = (a, b) => (Array.isArray(a) ? a.every((x, j) => Math.abs(x - b[j]) < 0.01) : Math.abs(a - b) < 0.01);
        report(r.st === rt[i].s && r.vs === (rt[i].v ? -1 : 1) && near(r.start, r.wantStart) && near(r.door, r.wantDoor) && r.figs.every((q) => Math.abs(q[1] - q[2]) < 0.01) && r.cut,
          `night 7, space ${i + 1} of ${rt.length} (${rt[i].s}, layout ${rt[i].v}): start, figures and door on its layout's side; the door leads on`, r);
      }
    }
    report(!errs.length, `night ${n}: no page errors`, errs.slice(0, 3));
    await ctx.close();
  }
  const m = [1, 2, 3, 4, 5, 6, 7].map((n) => maxes[n]);
  report(m.every((x, i) => !i || x === m[i - 1] + 1) && m[0] === 3 && m[6] === 9, 'nights 1-7: one more space each night, 3 to 9', m);
  console.log(`RESULT s49 b2 ${pass} of ${all} pass`);
  await b.close(); srv.close(); process.exit(pass === all ? 0 : 1);
})().catch((x) => { console.log('FAIL probe error | ' + String(x && x.stack || x).slice(0, 400)); process.exit(1); });
