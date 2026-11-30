// Session 61 batch 1 (F74): a gag must never leave a figure lying on the way out. Night1.html on the last night (every space is on its route),
// software GL, game time only, the loop stopped and stepped by hand.
// Found in the fairness sweep (probe run 221 traces): the Double lay 0.3 m from the parade ground's door through 11 gags, a Stare 0.3 m from the toy
// theatre's door for 144 s: the knock (escPush 1.2 m straight back from him) had put them on the door, where their stand-off (mwApart) keeps him out.
// For every space with a door (photographs, parade ground, scale room, house, toy theatre, the white, the ring), both layouts, every figure kind with a
// stand-off (not the Performer: the door behind him is his), three knocks by the game's own hitFoe from where he stands:
//   front  the figure 0.8 m in front of the door spot, he behind it (the knock goes at the door)
//   corner the figure 0.3 m along the wall from the door spot on the corner side, he on the other side (the knock goes into the corner); in a round
//          space he is on the side farther into it, clear of the way out (run 223: in the white he stood in the doorway and the leg ended mid-knock)
//   short  the figure 1.9 m in front of the door spot, he behind it (the knock would stop 0.7 m from the spot)
// After 0.5 s of game time each must hold: the gag landed (held), the figure is at least mwApart + escDoorClear (0.25 if the page has none) from the door
// spot, inside the space, no nearer him than it stood; "short" also moved it at least 0.2 m.
// The door spot is checked against the game: standing on it with no figure about changes the leg's state (he leaves, or the photograph is taken).
// Class sweep, from CONFIG: the Stare (the one kind that never walks) starts at least its stand-off from the door spot in every space and layout, on
// its own spot or on the far-middle spot a follower gets (mwStartAt); the door's guard (escGuard) stands farther from the spot than any stand-off.
// MUT=noclear serves the page with escDoorClear -9 (the knock lands as before F74): the knock lines must FAIL.
// Ends with RESULT s61 b1 n of m pass.
const path = require('path'), http = require('http'), fs = require('fs');
const pw = require(path.join(__dirname, '..', 'node_modules', 'playwright-core'));
const ROOT = __dirname, PAGE = 'night1.html';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.wasm': 'application/wasm' };
const srv = http.createServer((q, r) => {
  const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' });
  if (process.env.MUT === 'noclear' && path.basename(f) === PAGE) {
    const h = fs.readFileSync(f, 'utf8'), a = 'escDoorClear: 0.25,';
    if (h.split(a).length !== 2) { console.log('FAIL mutation anchor not found once: ' + a); process.exit(1); }
    r.end(h.replace(a, 'escDoorClear: -9,')); return;
  }
  r.end(fs.readFileSync(f));
});
let pass = 0, all = 0;
const report = (ok, name, info) => { all++; if (ok) pass++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name} | ${JSON.stringify(info)}`); };

const RUN = () => {
  const N = window.__night, NS = N.NS, S = N.S, N1 = N.N1;
  const KINDS = ['whisper', 'stare', 'shame', 'sergeant', 'weigher', 'neighbour', 'double'], CLEAR = N1.escDoorClear > 0 ? N1.escDoorClear : 0.25;
  const r2 = (v) => +v.toFixed(2), out = { knocks: [], spots: [], starts: [], guard: null, clear: N1.escDoorClear === undefined ? 'none' : N1.escDoorClear };
  NS.act = 'sweep'; NS.actInfo = { scene: 'results', perfects: 1, goods: 3, misses: 0, actLaughs: 40, mask: 2 };
  NS.hurt = { falls: 0, total: 0, rows: [], best: '', bestN: 0 };
  N.enterMW();
  S.running = false; if (S.raf) { cancelAnimationFrame(S.raf); S.raf = 0; }
  const M = NS.mw;
  out.route = M.route.map((l) => l.style);
  const empty = () => { for (const f of N.foes) { f.alive = false; f.root.visible = false; } N.foes.length = 0; };
  const enter = (style, v) => {
    const leg = M.route.findIndex((l) => l.style === style); if (leg < 0) return false;
    M.laughs = 900; M.over = ''; M.fall = null; M.cutting = false; M.bag.length = 0; M.brk = null;
    for (const f of N.foes) f.alive = false;
    M.tip = ''; M.tipT = 0; M.tips.length = 0;
    N.mwLeaveLeg(); M.leg = leg; M.route[leg].v = v; N.mwEnterLeg(M); M.t = 0;
    if (M.smile) { M.smile.i = M.smile.spots.length - 1; M.smile.gapT = 0; }
    empty(); return true;
  };
  // the spot he must reach to leave (the middle of the door, 0.3 m into the space), the space's middle, the direction along the wall, and "inside"
  const geo = () => {
    const P = N.boxRoom(M.space);
    if (P) return { D: [P.at[0] + M.vs * P.doorX, P.at[1] - P.half[1] + 0.3], mid: [P.at[0], P.at[1]], t: [1, 0], inside: (x, z) => Math.abs(x - P.at[0]) <= P.half[0] - 0.3 + 0.01 && z >= P.at[1] - P.half[1] + 0.3 - 0.01 && z <= P.at[1] + P.half[1] + 0.01 };
    let D, mid, R;
    if (M.space === 'void') { const V = N1.voidRoom, s = M.vs === -1 ? -1 : 1, d = M.smile ? M.smile.spots[M.smile.spots.length - 1] : s === -1 ? V.doorAlt : V.door; D = [V.at[0] + (M.smile ? 1 : s) * d[0], V.at[1] + d[1] + 0.3]; mid = [V.at[0], V.at[1]]; R = V.r; }
    else { D = [NS.escDoorX, NS.escDoorZ + 0.3]; mid = [0, 0]; R = N1.mwRadius; }
    const o = Math.hypot(D[0] - mid[0], D[1] - mid[1]) || 1;
    return { D, mid, t: [-(D[1] - mid[1]) / o, (D[0] - mid[0]) / o], inside: (x, z) => Math.hypot(x - mid[0], z - mid[1]) <= R + 0.01 };
  };
  const SPACES = ['photo', 'parade', 'tilt', 'house', 'theatre', 'void', 'ring'];
  for (const style of SPACES) for (const v of style === 'ring' ? [0] : [0, 1]) {
    for (const kase of ['front', 'corner', 'short']) {
      const row = { space: style, v, kase, bad: [], worst: 99 };
      for (const kind of KINDS) {
        try {
          if (!enter(style, v)) { row.bad.push({ kind, error: 'space not on the route' }); continue; }
          const G = geo(), r = N1.mwApart[kind], K = r + CLEAR;
          const ul = Math.hypot(G.mid[0] - G.D[0], G.mid[1] - G.D[1]) || 1, u = [(G.mid[0] - G.D[0]) / ul, (G.mid[1] - G.D[1]) / ul];
          let fx, fz, hx, hz;
          if (kase === 'corner') {
            const c = N.boxRoom(M.space) ? ((G.D[0] - G.mid[0]) * G.t[0] + (G.D[1] - G.mid[1]) * G.t[1] >= 0 ? 1 : -1) : G.t[1] > 0 ? -1 : 1;
            fx = G.D[0] + c * G.t[0] * 0.3 - G.t[1] * 0.05; fz = G.D[1] + c * G.t[1] * 0.3 + G.t[0] * 0.05;
            hx = fx - c * G.t[0] * (r + 0.05); hz = fz - c * G.t[1] * (r + 0.05);
          } else {
            const a = kase === 'front' ? 0.8 : 1.9;
            fx = G.D[0] + u[0] * a; fz = G.D[1] + u[1] * a; hx = G.D[0] + u[0] * (a + r + 0.05); hz = G.D[1] + u[1] * (a + r + 0.05);
          }
          N.addFoe(kind);
          const f = N.foes[N.foes.length - 1];
          f.x = fx; f.z = fz; f.alive = true; f.cling = false; f.escT = 0; M.x = hx; M.z = hz; M.cd = 0;
          // the Stare takes a gag only from its side, the Sergeant only between its drum beats
          if (kind === 'stare') f.yaw = Math.atan2(hx - fx, hz - fz) + Math.PI / 2;
          if (kind === 'sergeant') f.beatT = f.cfg.beat / 2;
          const d0 = Math.hypot(fx - hx, fz - hz);
          N.hitFoe(f, 1, hx, hz);
          const held = f.escT > 0;
          for (let i = 0; i < 30; i++) { M.laughs = 900; M.over = ''; N.stepFrame(1 / 60); }
          const dDoor = Math.hypot(f.x - G.D[0], f.z - G.D[1]), dHim = Math.hypot(f.x - hx, f.z - hz), moved = Math.hypot(f.x - fx, f.z - fz);
          row.worst = Math.min(row.worst, r2(dDoor - r));
          const why = !held ? 'the gag did not land' : dDoor < K - 0.02 ? 'on the door' : !G.inside(f.x, f.z) ? 'outside the space' : dHim < d0 - 0.02 ? 'knocked towards him' : kase === 'short' && moved < 0.2 ? 'not knocked back' : '';
          if (why) row.bad.push({ kind, why, fromDoor: r2(dDoor), standOff: r, need: r2(K), fromHim: r2(dHim), was: r2(d0), moved: r2(moved), at: [r2(f.x), r2(f.z)], door: G.D.map(r2) });
        } catch (e) { row.bad.push({ kind, error: String(e && e.stack || e).slice(0, 200) }); }
      }
      out.knocks.push(row);
    }
    // the Stare's start in this space and layout (its own spot, else a follower's far-middle spot), from CONFIG as mwStartAt places it
    if (enter(style, v)) {
      const G = geo(), P = N.boxRoom(M.space) || (M.space === 'void' ? N1.voidRoom : null), spots = P ? (M.smile ? N1.voidSmileFoes : P.foes) : null, r = spots && spots.stare;
      let sx, sz;
      if (r) { sx = P.at[0] + (M.vs || 1) * r[0]; sz = P.at[1] + r[1]; } else if (P) { sx = P.at[0]; sz = P.at[1] - (P.half ? P.half[1] * 0.6 : P.r * 0.6); } else { sx = N1.stare.at[0]; sz = N1.stare.at[1]; }
      out.starts.push({ space: style, v, own: !!r, fromDoor: r2(Math.hypot(sx - G.D[0], sz - G.D[1])), standOff: N1.mwApart.stare });
    }
  }
  // the door spot against the game: he stands on it, no figure about, one step
  for (const style of SPACES) for (const v of style === 'ring' ? [0] : [0, 1]) {
    const row = { space: style, v };
    try {
      if (!enter(style, v)) { row.error = 'space not on the route'; out.spots.push(row); continue; }
      const G = geo(), snap = () => JSON.stringify([M.leg, !!M.cutting, M.over || '', !!M.shot, M.reveal > 0, !!M.escUp, NS.scene, M.space]);
      M.x = G.D[0]; M.z = G.D[1] + 1.2; N.stepFrame(1 / 60);
      const away = snap();
      M.x = G.D[0]; M.z = G.D[1]; N.stepFrame(1 / 60);
      row.away = away; row.on = snap(); row.leaves = row.on !== away;
    } catch (e) { row.error = String(e && e.stack || e).slice(0, 200); }
    out.spots.push(row);
  }
  out.guard = { escGuard: N1.escGuard, least: r2(N1.escGuard - 0.3), widest: Math.max(...KINDS.map((k) => N1.mwApart[k])) };
  return out;
};
(async () => {
  await new Promise((r) => srv.listen(0, r));
  const b = await pw.chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  require('./probe_nav.cjs')(b);
  const errs = [];
  // the last night (the run hash of probe_s47_mwtouch.cjs): its route holds every space
  const LAST = '#n=7&m=6&s=60&b=&t=sweep.scale.drill&lo=1';
  const pg = await b.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  pg.on('pageerror', (e) => errs.push(String(e)));
  await pg.goto(`http://127.0.0.1:${srv.address().port}/${PAGE}${LAST}`); await pg.reload();
  await pg.waitForFunction(() => window.__night && window.__night.S.ready, null, { timeout: 300000 });
  const o = await pg.evaluate(RUN);
  console.log(`INFO route ${o.route.join('.')}, escDoorClear ${o.clear}`);
  for (const k of o.knocks) report(k.bad.length === 0, `${k.space} layout ${k.v}, ${k.kase}: no knocked figure lies on the way out (7 kinds)`, { nearestBeyondStandOff: k.worst, bad: k.bad.slice(0, 1), badCount: k.bad.length });
  for (const s of o.spots) report(!s.error && s.leaves, `${s.space} layout ${s.v}: standing on the door spot leaves the space`, s);
  for (const s of o.starts) report(s.fromDoor >= s.standOff, `${s.space} layout ${s.v}: the Stare starts outside its stand-off of the door spot`, s);
  report(o.guard.least >= o.guard.widest, 'the door guard stands farther from the door spot than any stand-off', o.guard);
  report(errs.length === 0, 'no page errors', errs.slice(0, 2));
  console.log(`RESULT s61 b1 ${pass} of ${all} pass${process.env.MUT ? ' (MUT=' + process.env.MUT + ')' : ''}`);
  await b.close(); srv.close(); process.exit(pass === all ? 0 : 1);
})().catch((e) => { console.log('FAIL probe error | ' + String(e && e.stack || e).slice(0, 400)); process.exit(1); });
