// Session 49 batch 3 probe (owner 29 Nov 05:50 items 4, 5 and 6). Runs on CI (tools/probe_ci.sh), software GL, desktop 1280x720, logic only; game time only.
// Item 5 "the speed of enemies chasing seem too slow": measured over half a second of game time, the Whisper, the Shame and the Light's spot chase at least
//   their new base speed on night 1 (1.5, 1.44 and 1.21 times the old), faster on night 7, and never faster than N1.mwChaseCap of his own Mirror speed.
// Item 6 "the amount of laugh earn should barely get the player out of Mirror world": the Mirror drinks his Laughs as he goes: over 5 s of play it drinks
//   Laughs brought x tonight's share / the route's par time; nothing in a cut; nothing once the Performer is met; the line says so on entry.
// Item 4 "when out of Mirror, does it state that new act can earn more laugh?": a bought act pays more per Perfect and Good than the fall; the card after the
//   Mirror and the shop's act notes say so.
// MUT=off serves the page with N1.mwToll false: the toll steps must FAIL. Ends with RESULT s49 b3 n of m pass.
const path = require('path'), http = require('http'), fs = require('fs');
const pw = require(path.join(__dirname, '..', 'node_modules', 'playwright-core'));
const ROOT = __dirname, PAGE = 'night1.html', MUT = process.env.MUT || '';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.wasm': 'application/wasm' };
const srv = http.createServer((q, r) => {
  const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' });
  if (MUT === 'off' && path.basename(f) === 'night1.html') { const t = fs.readFileSync(f, 'utf8'), k = '  mwToll: true,'; if (t.split(k).length !== 2) throw new Error('switch not found once'); r.end(t.replace(k, '  mwToll: false,')); return; }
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
// into the Mirror World on the game's own route, act laughs as given; the night-1 pages skipped
const into = (laughs) => {
  const N = window.__night, NS = N.NS;
  NS.act = 'fall'; NS.actInfo = { scene: 'results', perfects: 1, goods: 2, misses: 0, actLaughs: laughs, mask: 1 };
  NS.hurt = { falls: 0, total: 0, rows: [], best: '', bestN: 0 }; NS.routeOrder = null; NS.laughs = laughs; NS.mwPaged = 2;
  N.enterMW();
  const M = NS.mw;
  return { rate: M.tollRate || 0, par: M.par || 0, laughs: M.laughs, tips: M.tips.slice(), legs: M.route.length, share: (N.N1.mwTollShare || [])[Math.min(NS.night, 7) - 1], slack: N.N1.mwParSlack };
};
// game time passes in frames of 1/60 s with no figure up and no input
const run = (secs) => { const N = window.__night, M = N.NS.mw; for (const f of N.foes) f.alive = false; N.input.tx = 0; N.input.ty = 0; const l0 = M.laughs; for (let i = 0; i < Math.round(secs * 60); i++) N.stepFrame(1 / 60); return { drop: +(l0 - M.laughs).toFixed(3), over: M.over }; };
// one chaser's speed: it starts 6 m from him (5 m for the Light's spot), half a second of frames, the distance it covered / 0.5
const speed = (kind) => {
  const N = window.__night, NS = N.NS, M = NS.mw;
  // in the ring (the route's last space), where every figure can be
  if (M.space !== 'ring') { for (const f of N.foes) f.alive = false; M.cutting = false; N.mwLeaveLeg(); M.leg = M.route.length - 1; N.mwEnterLeg(M); }
  for (const f of N.foes) f.alive = false;
  M.x = 0; M.z = 3; M.laughs = 900; M.still = 0;
  let f = N.foes.find((q) => q.kind === kind);
  if (!f) { N.addFoe(kind); f = N.foes[N.foes.length - 1]; }
  f.alive = true; f.tell = -1; f.stun = 0; f.cling = false; f.reach = 0; f.escT = 0; f.speedMul = 1;
  if (kind === 'light') { f.dark = false; f.spotX = 0; f.spotZ = -2; f.inPrev = false; f.tellT = 0; f.loseT = 0; f.stunT = 0; f.chaseT = 0; f.r = 1.25; }
  else { f.x = 0; f.z = -3; }
  const p0 = kind === 'light' ? [f.spotX, f.spotZ] : [f.x, f.z];
  for (let i = 0; i < 30; i++) { M.x = 0; M.z = 3; N.input.tx = 0.0001; N.stepFrame(1 / 60); }
  const p1 = kind === 'light' ? [f.spotX, f.spotZ] : [f.x, f.z];
  return { v: +(Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) / 0.5).toFixed(3), want: +N.chaseV(kind === 'light' ? f.cfg.follow : f.cfg.speed).toFixed(3), cap: +M.chaseCap.toFixed(3), base: kind === 'light' ? f.cfg.follow : f.cfg.speed };
};
const OLD = { whisper: 0.8, shame: 0.9, light: 1.2 };
(async () => {
  await new Promise((r) => srv.listen(0, r));
  const b = await pw.chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  const errs = [], v = {};
  for (const n of [1, 7]) {
    const { ctx, pg, errs: e } = await open(b, n === 1 ? '' : `#n=${n}&m=2&s=0&b=&t=sweep.scale.drill&lo=0&sp=photo.void.parade.tilt`);
    try {
      // ---- item 6: the toll
      const t = await pg.evaluate(into, 60);
      const r5 = await pg.evaluate(run, 5);
      const want = t.laughs * t.share / t.par * 5;
      report(t.rate > 0 && Math.abs(r5.drop - want) < 0.02 * want + 0.05 && !r5.over, `night ${n}: the Mirror drinks Laughs as he goes (5 s: ${r5.drop} of ${t.laughs}, want ${want.toFixed(2)})`, { t, r5 });
      report(t.tips.indexOf('The Mirror drinks your Laughs. Every second costs.') >= 0, `night ${n}: the line on entry says the Mirror drinks Laughs`, t.tips);
      report(t.rate > 0 && t.laughs * t.share / t.slack < t.laughs, `night ${n}: model: a straight run with no stops pays ${(100 * t.share / t.slack).toFixed(0)}% of what he brought, a par run ${(100 * t.share).toFixed(0)}% (route ${t.legs} spaces, par ${t.par.toFixed(1)} s)`, { share: t.share, slack: t.slack, par: t.par });
      const cut = await pg.evaluate(() => { const M = window.__night.NS.mw; M.cutting = true; const l0 = M.laughs; for (let i = 0; i < 60; i++) window.__night.stepFrame(1 / 60); const d = l0 - M.laughs; M.cutting = false; return +d.toFixed(3); });
      report(cut === 0, `night ${n}: nothing drunk during a cut`, { drop: cut });
      if (n === 7) {
        const pm = await pg.evaluate(() => { const M = window.__night.NS.mw; M.perfMet = true; const l0 = M.laughs; for (let i = 0; i < 60; i++) window.__night.stepFrame(1 / 60); const d = l0 - M.laughs; M.perfMet = false; return +d.toFixed(3); });
        report(pm === 0, 'night 7: nothing drunk once the Performer is met', { drop: pm });
      }
      // ---- item 5: chase speeds
      for (const k of ['whisper', 'shame', 'light']) {
        const s = await pg.evaluate(speed, k);
        v[n + k] = s.v;
        const lo = n === 1 ? s.base : Math.min(s.base * 1.29, s.cap);
        report(s.v >= 0.93 * lo && s.v <= s.cap * 1.02 && s.v >= OLD[k] * 1.15, `night ${n}: the ${k} chases at ${s.v} m/s (old ${OLD[k]}, cap ${s.cap})`, s);
      }
    } catch (x) { report(false, `night ${n}: run`, String(x).slice(0, 300)); }
    errs.push(...e); await ctx.close();
  }
  for (const k of ['whisper', 'shame', 'light']) report(v['7' + k] > v['1' + k], `the ${k} is faster on night 7 than on night 1`, [v['1' + k], v['7' + k]]);
  // ---- item 4: acts pay more, and the words say so
  {
    const { ctx, pg, errs: e } = await open(b, '#n=2&m=1&s=30&b=&t=sweep&lo=0');
    try {
      const p = await pg.evaluate(() => { const N = window.__night, NS = N.NS, out = {}; for (const a of ['fall', 'sweep', 'scale', 'drill', 'trade']) { NS.act = a; out[a] = [N.fallPay('perfect'), N.fallPay('good')]; } return out; });
      report(['sweep', 'scale', 'drill', 'trade'].every((a) => p[a][0] > p.fall[0] && p[a][1] > p.fall[1]), 'every act he can buy pays more per Perfect and Good than the fall', p);
      const notes = await pg.evaluate(() => window.__night.N1.shop.filter((s) => s.act).map((s) => [s.id, s.note, s.later || '']));
      report(notes.every((x) => /more Laughs than the fall/.test(x[1]) && /more Laughs than the fall/.test(x[2])), "the shop's act notes say the act earns more Laughs", notes);
      const card = await pg.evaluate(() => { const N = window.__night, out = {}; for (const r of ['win', 'lose']) { N.NS.result = r; try { N.smallWinCard(); out[r] = [...document.querySelectorAll('.card')].filter((c) => c.offsetParent).map((c) => c.innerText).join(' | '); } catch (x) { out[r] = 'ERR ' + String(x).slice(0, 120); } } return out; });
      report(/new act from the mirror earns more Laughs/.test(card.win) && /new act from the mirror earns more Laughs/.test(card.lose), 'out of the Mirror (got out or not), the card says a new act earns more Laughs', card);
    } catch (x) { report(false, 'acts: run', String(x).slice(0, 300)); }
    errs.push(...e); await ctx.close();
  }
  report(errs.length === 0, 'no page errors', errs.slice(0, 3));
  console.log(`RESULT s49 b3 ${pass} of ${all} pass`);
  await b.close(); srv.close(); process.exit(pass === all ? 0 : 1);
})().catch((x) => { console.log('FAIL probe error | ' + String(x && x.stack || x).slice(0, 400)); process.exit(1); });
