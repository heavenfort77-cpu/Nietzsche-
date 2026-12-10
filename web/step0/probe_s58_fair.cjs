// Session 58 batch 3 (owner 30 Nov 07:28: "balance the speed /game-fairness-testing in mirror world, i want him to barely make not out for game
// over every turn"). The bot sweep of probe_s52_toll.cjs on every night (NIGHTS=1,2,.. picks some), several seeds, with the fairness skill's
// tables: per run where the Laughs went by cause (the toll, his own gags and drops, the gnaw, each figure kind), every hit (1 Laugh or more in one
// step) with its warning (s since that figure's tell began; -1 = no tell seen), and the end (out, lost, the Performer on the last night).
// Bots (changed from probe_s52_toll.cjs after run 184 showed them stuck or spending without end): one drop per tell, a slap only at a figure in the way and at most one a second, a sidestep when blocked 1.2 s, a drop to shake the Shame off after `shake` s; good reacts
// in 0.15 s, mid in 0.4 s (the skill's comfortable reaction), poor in 0.7 s with a slack stick and a wide wander.
// Bots are the lead's model, not measured players (headless only: no human has played these numbers). The route's random picks are seeded.
// TUNE=<name> serves the page with a preset of CONFIG lines swapped (PRESETS below), to compare numbers in one CI round.
// GATE=1 adds the balance gate: on every night the good bot gets out (the Performer on the last night) on all seeds but one at most, with
// LEFT_MIN..LEFT_MAX % of the Laughs he brought left (median over seeds). The mid and poor bots do not use the figures' tricks (the hints) and are
// printed, not gated. A hit is counted from 0.9 Laughs in one step, so with small mwHitNights the late nights' hit counts read low.
// Ends with RESULT s58 fair n of m pass, then TABLE, ROOM (session 60: per room his Laughs on entry, seconds, toll, slaps and at whom, drops, Laughs taken, sidesteps) and FAIR lines.
// Bots (changed from probe_s52_toll.cjs after run 184 showed them stuck or spending without end): one drop per tell, a slap only at a figure in the way and at most one a second, a sidestep when blocked 1.2 s, a drop to shake the Shame off after `shake` s; good reacts
// in 0.15 s, mid in 0.4 s (the skill's comfortable reaction), poor in 0.7 s with a slack stick and a wide wander.
// Bots are the lead's model, not measured players (headless only: no human has played these numbers). The route's random picks are seeded.
// TUNE=<name> serves the page with a preset of CONFIG lines swapped (PRESETS below), to compare numbers in one CI round.
// GATE=1 adds the balance gates (after tuning): on every night the mid player gets out (the Performer on the last night) on every seed with
// LEFT_MIN..LEFT_MAX % of the Laughs he brought (median over seeds), the good player gets out on every seed, and no hit comes with a warning
// under 0.4 s. Ends with RESULT s58 fair n of m pass, then TABLE and FAIR lines.
const path = require('path'), http = require('http'), fs = require('fs');
const pw = require(path.join(__dirname, '..', 'node_modules', 'playwright-core'));
const ROOT = __dirname, PAGE = 'night1.html';
const PRESETS = {
  // session 60 (F73): the house's Stare off the door (its spot was 0.81 m from the door, inside its own 1.05 m stand-off): hsA the least move along the
  // wall, hsB beyond the door
  hsA: [['stare: [0.6, -1.0], shame: [3.8, 0.6], sergeant: [-2.0, -0.6]', 'stare: [-0.35, -1.0], shame: [3.8, 0.6], sergeant: [-2.0, -0.6]']],
  hsB: [['stare: [0.6, -1.0], shame: [3.8, 0.6], sergeant: [-2.0, -0.6]', 'stare: [3.4, -1.0], shame: [3.8, 0.6], sergeant: [-2.0, -0.6]']],
  // session 68: the act's prop left out of the Mirror (a control for session 66 batch 3)
  noprop: [['prop: { on: true, r: 0.55', 'prop: { on: false, r: 0.55']],
  // session 69: each half of session 66's keyboard controls (F77) left out: the kept early press, and the fast turn on keys (nokeep+oldturn+noprop = main 6413c22)
  nokeep: [['pressKeep: 0.2,', 'pressKeep: 0,']],
  oldturn: [['  if (NS.touch) return turnToward(cur, want, CONFIG.turnRate, dt);', '  return turnToward(cur, want, CONFIG.turnRate, dt);']],
  // session 60: the toy theatre's Neighbour starts 1.8 m from the door (was 0.9 m), a control for the night 5 blockage
  thn: [['neighbour: [3.0, -1.0] }, doorX: 2.9, doorW: 0.5 },', 'neighbour: [1.2, 0.6] }, doorX: 2.9, doorW: 0.5 },']],
  // the three 0.4 s tells at 0.6 s (the Performer's floor, N1.perfAttacks)
  tell6: [["speed: 1.2, keep: 2.5, tell: 0.4, strikeR", "speed: 1.2, keep: 2.5, tell: 0.6, strikeR"], ["turn: 35, cone: 22, tell: 0.4, judge", "turn: 35, cone: 22, tell: 0.6, judge"], ["speed: 1.3, grab: 0.87, tell: 0.4, slow", "speed: 1.3, grab: 0.87, tell: 0.6, slow"]],
  // tell6 and the toll at one share on every night
  m1: [["speed: 1.2, keep: 2.5, tell: 0.4, strikeR", "speed: 1.2, keep: 2.5, tell: 0.6, strikeR"], ["turn: 35, cone: 22, tell: 0.4, judge", "turn: 35, cone: 22, tell: 0.6, judge"], ["speed: 1.3, grab: 0.87, tell: 0.4, slow", "speed: 1.3, grab: 0.87, tell: 0.6, slow"], ["mwTollShare: [0.5, 0.55, 0.6, 0.65, 0.7, 0.75, 0.8]", "mwTollShare: [0.45, 0.45, 0.45, 0.45, 0.45, 0.45, 0.45]"]],
};
// the three together (tools/probe_ci.sh's entries may not hold a +)
PRESETS.asmain = [...PRESETS.nokeep, ...PRESETS.oldturn, ...PRESETS.noprop];
// MEASURE=1: the bot never runs dry (Laughs topped up, counted), so each run crosses the whole route and the tables give its full cost
const MEASURE = process.env.MEASURE === '1';
// TOLL=<7 numbers> and HIT=<7 numbers> (e.g. TOLL=0.5/0.5/0.5/0.4/0.3/0.3/0.3) serve the page with mwTollShare / mwHitNights replaced (to measure a set before it goes into the game)
// (numbers joined by / , since tools/probe_ci.sh splits its entries on commas)
const TOLL = (process.env.TOLL || '').split('/').join(', '), HIT = (process.env.HIT || '').split('/').join(', ');
const TUNE = process.env.TUNE || '', GATE = process.env.GATE === '1', SEEDS = Number(process.env.SEEDS || 3);
// owner's panel 30 Nov (session 60, target T2, 9 of 13): a skilled player keeps LEFT_MIN-LEFT_MAX % on every night and gets out on all seeds but
// one; an average player gets out on at least MID_OUT of 4 seeds on nights MID_FROM and later (was 1-40 % and the skilled player only)
// owner 30 Nov 14:43 and 14:46 (session 61): the losses come down until the average player gets out about 2 of 4; the skilled player then keeps up to
// 24 % (night 7, probe run 226), so the upper bound is 25 (was 20), changed on purpose with the game's numbers; the lower bound and the out counts stay
const LEFT_MIN = 10, LEFT_MAX = 25, MID_OUT = 2, MID_FROM = 3;
// several presets together: TUNE=a+b
if (TUNE.split('+').filter(Boolean).some((k) => !PRESETS[k])) { console.log('FAIL unknown TUNE ' + TUNE); process.exit(1); }
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.wasm': 'application/wasm' };
const srv = http.createServer((q, r) => {
  const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
  if ((TOLL || HIT || TUNE) && path.basename(f) === PAGE) {
    let t = fs.readFileSync(f, 'utf8');
    for (const [x, y] of TUNE.split('+').filter(Boolean).flatMap((k) => PRESETS[k])) { if (t.split(x).length !== 2) { console.log('FAIL tune anchor not found once: ' + x.slice(0, 70)); process.exit(1); } t = t.replace(x, y); }
    for (const [k, v] of [['mwTollShare', TOLL], ['mwHitNights', HIT]]) {
      if (!v) continue;
      const re = new RegExp('\\b' + k + ': \\[[0-9., ]+\\]');
      if ((t.match(new RegExp(re.source, 'g')) || []).length !== 1) { console.log('FAIL anchor not found once: ' + k); process.exit(1); }
      t = t.replace(re, `${k}: [${v}]`);
    }
    r.writeHead(200, { 'Content-Type': 'text/html' }); r.end(t); return;
  }
  r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f));
});
let pass = 0, all = 0;
const report = (ok, name, info) => { all++; if (ok) pass++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name} | ${JSON.stringify(info)}`); };
const ROOMS = ['photo', 'void', 'parade', 'tilt', 'house', 'theatre'], ACTS = ['fall', 'sweep', 'scale', 'drill', 'trade', 'trade', 'trade'], TRIED = ['sweep', 'scale', 'drill', 'trade'];
const WANT = (process.env.NIGHTS || '1,2,3,4,5,6,7').split(',').map(Number);
const NIGHTS = WANT.map((n) => ({ n, act: ACTS[n - 1], hash: n === 1 ? '' : `#n=${n}&m=2&s=0&b=&t=${TRIED.slice(0, Math.min(n - 1, 4)).join('.')}&lo=0&sp=${ROOMS.slice(0, n - 1).join('.')}` }));
// session 62 (panel design/PANEL-s61-no-laughs-mirror-30nov.md, the seats' conditions on "empty hands"): EMPTY=1 runs four bots instead of three:
// mid (lands the act, as above), empty and emptyG (enter with 0 Laughs; the average and the skilled bot's steering), throw (every beat of the act
// missed: he brings only the trip's Laughs). With GATE=1 it reports: on night 1 an empty-handed bot reaches the door on some seeds but not all;
// over the nights run, the bot that throws the act gets out (with Laughs, or with empty hands) less often than the one that lands it.
// A run that ends at the door with empty hands ends 'bare' (out, no paint off); the TABLE line gives the figure whose touch ended a lost night.
const EMPTY = process.env.EMPTY === '1';
// session 64 (owner 1 Dec 09:05, panel s63 A4 + P8): PIEFACE=1 = every bot that landed a fall pressed the pie into its face at the bow and brings
// N1.hurtPie more Laughs (the bots throw no pies in the Mirror, so the pie it spent changes nothing else); without it, no bot presses
const PIEFACE = process.env.PIEFACE === '1';
// session 69: on night 1 (one route only) the skilled bots get a wander of 6 degrees in botRun's call, or every seed is the same run (a start offset of 0.25 m did not part them: probe run 291)
const BOTS = EMPTY ? {
  mid: { shake: 1.0, stick: 0.8, avoid: 1.2, late: 0.4, wander: 25, slap: 0.9, dodge: 1.8, grades: ['perfect', 'good', 'good'] },
  empty: { shake: 1.0, stick: 0.8, avoid: 1.2, late: 0.4, wander: 25, slap: 0.9, dodge: 1.8, grades: ['miss', 'miss', 'miss'], bring: 0 },
  emptyG: { shake: 0.3, stick: 1.0, avoid: 2.0, late: 0.15, wander: 0, slap: 1.1, dodge: 1.8, grades: ['miss', 'miss', 'miss'], bring: 0 },
  throw: { shake: 1.0, stick: 0.8, avoid: 1.2, late: 0.4, wander: 25, slap: 0.9, dodge: 1.8, grades: ['miss', 'miss', 'miss'] },
} : {
  good: { shake: 0.3, stick: 1.0, avoid: 2.0, late: 0.15, wander: 0, slap: 1.1, dodge: 1.8, grades: ['perfect', 'perfect', 'perfect'] },
  mid: { shake: 1.0, stick: 0.8, avoid: 1.2, late: 0.4, wander: 25, slap: 0.9, dodge: 1.8, grades: ['perfect', 'good', 'good'] },
  poor: { shake: 2.5, stick: 0.6, avoid: 0, late: 0.7, wander: 50, slap: 0, dodge: 1.2, grades: ['good', 'good', 'miss'] },
};
async function open(b, hash) {
  const ctx = await b.newContext({ viewport: { width: 480, height: 270 } });
  const pg = await ctx.newPage(), errs = [];
  pg.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
  await pg.goto(`http://127.0.0.1:${srv.address().port}/${PAGE}${hash}`); if (hash) await pg.reload();
  await pg.waitForFunction(() => window.__night && window.__night.S.ready, null, { timeout: 180000 });
  await pg.waitForSelector('#logo.hidden', { state: 'attached', timeout: 30000 });
  return { ctx, pg, errs };
}
// one bot run in the page: enter the Mirror on the game's own route with the act's Laughs, step game time, steer, log each door
async function botRun(arg) {
  const { act, bot, seed, measure, pieFace } = arg;
  const N = window.__night, NS = N.NS, N1 = N.N1, S = N.S, R = window.__walkTest.renderer;
  if (!R.__noDraw) { R.__noDraw = true; R.render = () => {}; }
  let rs = seed; const rnd = () => { rs = (rs * 1103515245 + 12345) & 0x7fffffff; return rs / 0x7fffffff; };
  Math.random = rnd;
  NS.act = act;
  const g = { perfect: 0, good: 0, miss: 0 }; for (const k of bot.grades) g[k]++;
  const actLaughs = N.fallPay('perfect') * g.perfect + N.fallPay('good') * g.good, brought = bot.bring !== undefined ? bot.bring : actLaughs + N1.hurtTrip + (pieFace && g.perfect + g.good > 0 ? N1.hurtPie : 0);
  NS.actInfo = { scene: 'results', perfects: g.perfect, goods: g.good, misses: g.miss, actLaughs, mask: 1 };
  NS.hurt = { falls: 0, total: 0, rows: [], best: '', bestN: 0 }; NS.routeOrder = null; NS.laughs = brought; NS.mwPaged = 2;
  N.enterMW();
  S.running = false; if (S.raf) { cancelAnimationFrame(S.raf); S.raf = 0; }
  const M = NS.mw, route = M.route.map((r) => r.style), doors = [];
  const target = () => {
    if (M.space === 'corridor') return [0, N1.mwCorDoor - 0.3];
    const P = N.boxRoom(M.space);
    if (P) return [P.at[0] + M.vs * P.doorX, P.at[1] - P.half[1] + 0.1];
    if (M.space === 'void') { const V = N1.voidRoom, d = M.smile ? M.smile.spots[M.smile.i] : (M.vs === -1 ? [-V.doorAlt[0], V.doorAlt[1]] : V.door); return [V.at[0] + d[0], V.at[1] + d[1]]; }
    return [NS.escDoorX, NS.escDoorZ];
  };
  let t = 0, leg = M.leg, wand = 0, wandT = 0, seenAt = {}, tellAt = {}, slaps = 0, drops = 0, hits0 = M.laughs, end = '';
  // session 60: where the Laughs and the time go room by room (ROOM lines), to read where a bot gets stuck before any number moves
  const per = [];
  const room = () => per[leg] || (per[leg] = { room: M.space, in: +M.laughs.toFixed(1), t: 0, toll: 0, gags: 0, drops: 0, rest: 0, slaps: 0, dropN: 0, hits: 0, side: 0, slapped: {} });
  let topped = 0, clingT = 0, stuckT = 0, sideT = 0, side = 1, px = 0, pz = 0;
  // session 60 (run 214: the bot stood 1.0 m from a Stare that never moves, on the door's wall, for 24 s): a point to walk to first, round a figure in the way
  let wp = null, wpT = 0;
  let slapAt = -9;
  // session 61 (probe run 224 trace, night 7 mid seed 0: 66 s on one spot in the scale room between a Stare at 1.0 m, a Neighbour at 1.2 m and a Weigher at
  // 1.1 m, slaps 0): bot.slap (0.9 m mid, 1.1 m good) is under the stand-offs the game holds him at (mwApart 0.85-1.15 m, F53), so a bot could not gag most
  // kinds, and boxed in it stood until dry. Now, with no headway twice running, it gags the figure in its way: aimed at that figure as the mouse aims
  // (the touch aim takes the nearest), at most one a second; a figure whose gag did not land (the Stare from the front, the Sergeant on the beat) is
  // left alone for 5 s. The distance rule above stays: a wider one makes the bots gag every figure they pass (probe run 225: night 1 skilled kept 0 %)
  let stuckN = 0;
  const noUse = {};
  const dropFor = {};
  const spent = { toll: 0, gags: 0, drops: 0, rest: 0 }, cause = {}, hits = [], lastTell = {}, kept = {};
  const key = (type) => window.dispatchEvent(new KeyboardEvent(type, { code: 'Space', key: ' ', bubbles: true }));
  const dt = 0.05;
  while (t < 300) {
    if (measure && !M.over && M.laughs < 15) { M.laughs += 40; topped += 40; }
    if (M.over) { end = M.over === 'win' ? 'out' : M.over === 'lose' ? 'lost' : String(M.over); break; }
    if (M.perfMet) { end = 'performer'; break; }
    if (M.leg !== leg) { doors.push({ from: route[leg], laughs: +M.laughs.toFixed(1), t: +t.toFixed(1) }); leg = M.leg; }
    // a cut between spaces runs on the page's wall-clock fade (fadeThen): wait for it in real time, no game time passes
    if (M.cutting) { N.input.tx = 0; N.input.ty = 0; await new Promise((r) => setTimeout(r, 40)); continue; }
    let ix = 0, iy = 0, dodgeNow = false;
    if (!M.cutting && !(M.reveal > 0)) {
      const [tx, tz] = target();
      if (wp && ((wpT -= dt) <= 0 || Math.hypot(wp[0] - M.x, wp[1] - M.z) < 0.3)) wp = null;
      const dx = (wp ? wp[0] : tx) - M.x, dz = (wp ? wp[1] : tz) - M.z, d = Math.hypot(dx, dz) || 1;
      let vx = dx / d, vz = dz / d;
      if ((wandT -= dt) <= 0) { wand = (rnd() * 2 - 1) * bot.wander * Math.PI / 180; wandT = 1.5 + rnd() * 1.5; }
      const c = Math.cos(wand), s = Math.sin(wand); [vx, vz] = [vx * c - vz * s, vx * s + vz * c];
      for (const f of N.foes) {
        if (!f.alive) continue;
        const fx = M.x - f.x, fz = M.z - f.z, fd = Math.hypot(fx, fz);
        // a figure is seen only after the bot's reaction time
        const k = f.kind + N.foes.indexOf(f); if (fd < bot.avoid) { seenAt[k] = seenAt[k] === undefined ? t : seenAt[k]; } else delete seenAt[k];
        if (bot.avoid > 0 && fd < bot.avoid && t - seenAt[k] >= bot.late) { const w = (bot.avoid - fd) / bot.avoid * 1.6; vx += fx / fd * w; vz += fz / fd * w; }
        // slap one standing in the way to the door (ahead of him, within reach)
        if (bot.slap > 0 && fd < bot.slap && ((f.x - M.x) * dx + (f.z - M.z) * dz) / (fd * d) > 0.5 && M.cd <= 0 && t - slapAt >= 1 && M.laughs > N1.slap.cost + 1) { const l0 = M.laughs; slapAt = t; N.gag('slap'); if (M.laughs < l0) { slaps++; spent.gags += l0 - M.laughs; const q = room(); q.slaps++; q.gags += l0 - M.laughs; q.slapped[f.kind] = (q.slapped[f.kind] || 0) + 1; } }
        // drop (dodge) when a figure near him shows its tell, after the bot's reaction time
        if (f.tell >= 0) { tellAt[k] = tellAt[k] === undefined ? t : tellAt[k]; lastTell[f.kind] = { start: tellAt[k], end: t }; } else delete tellAt[k];
        if (bot.dodge > 0 && f.tell >= 0 && fd < bot.dodge && t - tellAt[k] >= bot.late && !M.fall && M.laughs > N1.fall.cost + 1 && dropFor[k] !== tellAt[k]) { dodgeNow = true; dropFor[k] = tellAt[k]; }
        // a Shame that clings is shaken off by a drop (its hint says so), after the bot's shake time
        if (f.kind === 'shame' && f.cling) { clingT += dt; if (clingT >= bot.shake && !M.fall && M.laughs > N1.fall.cost) { dodgeNow = true; clingT = 0; } }
      }
      // no headway for 1.2 s (a figure in the way): step round it to one side for 1 s, as a player would
      if (Math.hypot(M.x - px, M.z - pz) > 0.5) { px = M.x; pz = M.z; stuckT = 0; stuckN = 0; } else stuckT += dt;
      if (stuckT > 1.2 && sideT <= 0 && !wp) {
        room().side++; stuckT = 0; stuckN++;
        // the figure in his way: walk round it, outside its stand-off, on a side that is inside the room and nearer the door; no such side: a step aside as before
        let blk = null, bd = 1e9;
        for (const f of N.foes) { if (!f.alive) continue; const fd = Math.hypot(f.x - M.x, f.z - M.z); if (fd < bd && fd < (N1.mwApart[f.kind] || 1) + 0.6) { bd = fd; blk = f; } }
        const P = N.boxRoom(M.space), tl = Math.hypot(tx - M.x, tz - M.z) || 1, ux = (tx - M.x) / tl, uz = (tz - M.z) / tl;
        if (stuckN >= 2 && bot.slap > 0 && M.cd <= 0 && t - slapAt >= 1 && M.laughs > N1.slap.cost + 1) {
          let g = null, gb = -9;
          for (const f of N.foes) {
            if (!f.alive || f.kind === 'light' || f.escT > 0) continue;
            const fx = f.x - M.x, fz = f.z - M.z, fd = Math.hypot(fx, fz) || 1;
            if (fd > N1.slap.reach - 0.2 || (noUse[f.kind + N.foes.indexOf(f)] || -9) > t) continue;
            const al = (fx * ux + fz * uz) / fd;
            if (al > gb) { gb = al; g = f; }
          }
          if (g) {
            const l0 = M.laughs;
            N.mwCam.updateMatrixWorld(true); N.mwTmp.v2.set(g.x, 0, g.z).project(N.mwCam);
            slapAt = t; N.gag('slap', { x: N.mwTmp.v2.x, y: N.mwTmp.v2.y });
            if (M.laughs < l0) { slaps++; spent.gags += l0 - M.laughs; const q = room(); q.slaps++; q.gags += l0 - M.laughs; q.slapped[g.kind] = (q.slapped[g.kind] || 0) + 1; }
            if (g.escT > 0) stuckN = 0; else noUse[g.kind + N.foes.indexOf(g)] = t + 5;
          }
        }
        if (blk) {
          const R = (N1.mwApart[blk.kind] || 1) + 0.5;
          let best = null;
          for (const sd of [1, -1]) {
            const c = [blk.x - uz * R * sd, blk.z + ux * R * sd];
            if (P && (Math.abs(c[0] - P.at[0]) > P.half[0] - 0.35 || Math.abs(c[1] - P.at[1]) > P.half[1] - 0.35)) continue;
            const far = Math.hypot(tx - c[0], tz - c[1]);
            if (!best || far < best[2]) best = [c[0], c[1], far];
          }
          if (best) { wp = [best[0], best[1]]; wpT = 3; }
        }
        if (!wp) { sideT = 1.0; side = rnd() < 0.5 ? -1 : 1; }
      }
      if (sideT > 0) { sideT -= dt; const ox = vx; vx = -vz * side * 0.9 + vx * 0.3; vz = ox * side * 0.9 + vz * 0.3; }
      const vl = Math.hypot(vx, vz) || 1;
      ix = vx / vl * bot.stick; iy = -vz / vl * bot.stick;
    }
    N.input.tx = ix; N.input.ty = iy;
    if (dodgeNow) { const l0 = M.laughs; key('keydown'); key('keyup'); if (M.laughs < l0) { drops++; spent.drops += l0 - M.laughs; const q = room(); q.dropN++; q.drops += l0 - M.laughs; } }
    const l1 = M.laughs, toll = !M.cutting && !M.perfMet ? (M.tollRate || 0) * dt : 0;
    const q = room();
    // session 69: a press the game kept (N1.pressKeep) is paid for inside the step: his own spending, not a figure's hit
    const wantK = M.wantT > 0 ? M.wantK : '', down0 = M.downT > 0;
    N.stepFrame(dt); t += dt; q.t += dt;
    let keptPay = 0;
    if (wantK && M.wantT === 0 && !(M.downT > 0 && !down0)) {
      const c = N1[wantK].cost;
      if (l1 - M.laughs >= c - 1e-6) { keptPay = c; kept[wantK] = (kept[wantK] || 0) + 1; if (wantK === 'fall') { drops++; spent.drops += c; q.dropN++; q.drops += c; } else { slaps++; spent.gags += c; q.slaps++; q.gags += c; } }
    }
    // session 60, TRACE=<room>: once a second in that room, where he is, the way to the door and how far each figure stands from the door and from him
    if (arg.trace && M.space === arg.trace && Math.floor(t) !== Math.floor(t - dt)) {
      const [tx, tz] = target();
      (q.trace = q.trace || []).push({ t: +t.toFixed(0), me: [+M.x.toFixed(1), +M.z.toFixed(1)], toDoor: +Math.hypot(tx - M.x, tz - M.z).toFixed(1), laughs: +M.laughs.toFixed(0),
        foes: N.foes.filter((f) => f.alive).map((f) => `${f.kind} door ${Math.hypot(f.x - tx, f.z - tz).toFixed(1)} me ${Math.hypot(f.x - M.x, f.z - M.z).toFixed(1)}`) });
    }
    const lost = l1 - M.laughs - keptPay;
    if (lost > 0) {
      const a = Math.min(lost, toll), rest = lost - a; spent.toll += a; spent.rest += rest; q.toll += a; q.rest += rest;
      if (rest > 1e-6) {
        let who = 'none', bd = 1e9;
        for (const f of N.foes) { if (!f.alive) continue; const fd = Math.hypot(f.x - M.x, f.z - M.z); if (fd < bd) { bd = fd; who = f.kind; } }
        const big = rest >= 0.9;
        if (!big && M.gnawLvl === 2) who = 'gnaw';
        if (big) { let w = -1, wk = who; for (const k in lastTell) { const L = lastTell[k]; if (t - L.end <= 0.35 && (w < 0 || k === who)) { w = +(t - L.start).toFixed(2); wk = k; } } who = wk; hits.push({ kind: who, n: +rest.toFixed(1), warn: w, room: M.space }); q.hits++; }
        cause[who] = (cause[who] || 0) + rest;
      }
    }
  }
  N.input.tx = 0; N.input.ty = 0;
  if (!end) end = 'timeout';
  for (const k in spent) spent[k] = +spent[k].toFixed(1);
  for (const k in cause) cause[k] = +cause[k].toFixed(1);
  for (const q of per) if (q) for (const k of ['t', 'toll', 'gags', 'drops', 'rest']) q[k] = +q[k].toFixed(1);
  return { by: (NS.mw && NS.mw.by) || '', per: per.filter(Boolean), topped, cost: +(brought + topped - ((NS.mw && NS.mw.laughs) || 0)).toFixed(1), cause, hits, brought, route, doors, end, kept, left: +((NS.mw && NS.mw.laughs) || 0).toFixed(1), t: +t.toFixed(1), slaps, drops, spent, start: hits0 };
}
(async () => {
  await new Promise((r) => srv.listen(0, r));
  const b = await pw.chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  require('./probe_nav.cjs')(b);
  const rows = [], errsAll = [];
  for (const nt of NIGHTS) {
    for (const [name, bot] of Object.entries(BOTS)) {
      for (let sd = 0; sd < SEEDS; sd++) {
        const { ctx, pg, errs } = await open(b, nt.hash);
        try {
          const night = await pg.evaluate(() => window.__night.NS.night);
          const r = await pg.evaluate(botRun, { act: nt.act, bot: nt.n === 1 && bot.wander === 0 ? { ...bot, wander: 6 } : bot, seed: nt.n * 31 + name.length + sd * 977, measure: MEASURE, trace: process.env.TRACE || '', pieFace: PIEFACE });
          r.night = night; r.bot = name; r.seed = sd; rows.push(r);
          report(night === nt.n && r.end !== 'timeout', `night ${nt.n} ${name} seed ${sd}: on night ${nt.n}, the route ends inside 300 s of game time (${r.end} at ${r.t} s)`, { night, end: r.end });
        } catch (e) { report(false, `night ${nt.n} ${name} seed ${sd}: probe crashed`, String(e).slice(0, 300)); }
        errsAll.push(...errs);
        await ctx.close();
      }
    }
  }
  report(!errsAll.length, 'no page errors', errsAll.slice(0, 3));
  const pct = (r) => (r.end === 'lost' || !r.brought ? 0 : Math.round(100 * r.left / r.brought)), okEnd = (r) => r.end === 'out' || r.end === 'performer';
  const outAny = (r) => okEnd(r) || r.end === 'bare';
  const med = (a) => { const s = a.slice().sort((x, y) => x - y); return s.length ? s[(s.length - 1) >> 1] : 0; };
  const fair = [];
  for (const nt of NIGHTS) for (const name of Object.keys(BOTS)) {
    const rs = rows.filter((r) => r.night === nt.n && r.bot === name); if (!rs.length) continue;
    const hits = rs.flatMap((r) => r.hits), fast = hits.filter((h) => h.warn < 0.4).length;
    fair.push({ night: nt.n, bot: name, out: rs.filter(okEnd).length, bare: rs.filter((r) => r.end === 'bare').length, of: rs.length, left: rs.map(pct), med: med(rs.map(pct)), hits: hits.length, fast });
  }
  if (GATE && EMPTY) {
    const e1 = rows.filter((r) => r.night === 1 && (r.bot === 'empty' || r.bot === 'emptyG'));
    if (e1.length) report(e1.some(outAny) && !e1.every(outAny), 'night 1: with empty hands the door is reached on some seeds, not on all', { out: e1.filter(outAny).length, of: e1.length });
    const th = rows.filter((r) => r.bot === 'throw'), md = rows.filter((r) => r.bot === 'mid');
    report(th.filter(outAny).length < md.filter(outAny).length, 'the bot that throws the act gets out less often than the one that lands it (the nights run, summed)', { throwOut: th.filter(outAny).length, landOut: md.filter(outAny).length, of: md.length,
      perNight: NIGHTS.map((nt) => `${nt.n}: ${th.filter((r) => r.night === nt.n && outAny(r)).length} v ${md.filter((r) => r.night === nt.n && outAny(r)).length}`) });
  }
  if (GATE && !EMPTY) for (const nt of NIGHTS) {
    const g = fair.find((f) => f.night === nt.n && f.bot === 'good');
    report(!!g && g.out >= g.of - 1 && g.med >= LEFT_MIN && g.med <= LEFT_MAX, `night ${nt.n}: the good player gets out on all seeds but one at most, with ${LEFT_MIN}-${LEFT_MAX}% of his Laughs left (median)`, g);
    const m = fair.find((f) => f.night === nt.n && f.bot === 'mid');
    if (nt.n >= MID_FROM) report(!!m && m.out * 4 >= MID_OUT * m.of, `night ${nt.n}: the average player gets out on at least ${MID_OUT} of 4 seeds`, m);
  }
  console.log(`RESULT s58 fair${EMPTY ? ' empty' : ''} ${pass} of ${all} pass${TUNE ? ' (TUNE=' + TUNE + ')' : ''}${TOLL ? ' TOLL=' + TOLL : ''}${HIT ? ' HIT=' + HIT : ''}`);
  console.log('SUMMARY good kept % ' + NIGHTS.map((nt) => { const g = fair.find((f) => f.night === nt.n && f.bot === 'good'); return g ? `${g.med}(${g.out}/${g.of})` : '-'; }).join(' ') + ' | mid out ' + NIGHTS.map((nt) => { const g = fair.find((f) => f.night === nt.n && f.bot === 'mid'); return g ? `${g.out}/${g.of}` : '-'; }).join(' ') + ' | poor out ' + NIGHTS.map((nt) => { const g = fair.find((f) => f.night === nt.n && f.bot === 'poor'); return g ? `${g.out}/${g.of}` : '-'; }).join(' '));
  for (const r of rows) console.log(`TABLE night ${r.night} ${r.bot} seed ${r.seed}: brought ${r.brought}, end ${r.end}${r.by ? ' by ' + r.by : ''} with ${r.left} at ${r.t}s (${pct(r)}% left), whole cost ${r.cost} (${r.brought ? Math.round(100 * r.cost / r.brought) : 0}% of brought, topped ${r.topped}), rooms passed ${r.doors.length} of ${r.route.length}, slaps ${r.slaps}, drops ${r.drops} (kept presses ${JSON.stringify(r.kept)}), toll ${r.spent.toll}, own ${+(r.spent.gags + r.spent.drops).toFixed(1)}, by cause ${JSON.stringify(r.cause)}, hits ${r.hits.map((h) => `${h.kind}:${h.n}@${h.warn}s`).join(' ') || '-'}, route ${r.route.join('.')}`);
  for (const r of rows) console.log(`ROOM night ${r.night} ${r.bot} seed ${r.seed} (${r.end}, ${r.left} left): ` + r.per.map((q, i) => `${i + 1} ${q.room} in ${q.in} ${q.t}s toll ${q.toll} slaps ${q.slaps}=${q.gags}${q.slaps ? ' at ' + Object.entries(q.slapped).map(([k, n]) => k + ' ' + n).join(' ') : ''} drops ${q.dropN}=${q.drops} taken ${q.rest} (hits ${q.hits}) sidesteps ${q.side}`).join(' | '));
  for (const r of rows) for (const q of r.per) if (q.trace) console.log(`TRACE night ${r.night} ${r.bot} seed ${r.seed} (${r.end}) ${q.room}: ` + q.trace.map((x) => `${x.t}s me ${x.me} to door ${x.toDoor} L${x.laughs} [${x.foes.join('; ')}]`).join(' | '));
  for (const f of fair) console.log(`FAIR night ${f.night} ${f.bot}: out ${f.out} of ${f.of}, out with empty hands ${f.bare}, left % ${f.left.join(' ')} (median ${f.med}), hits ${f.hits}, under 0.4 s warning ${f.fast}`);
  await b.close(); srv.close(); process.exit(pass === all ? 0 : 1);
})();
