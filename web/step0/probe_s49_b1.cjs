// Session 49 batch 1 probe (owner 29 Nov 05:50 items 1 and 2). Runs on CI (tools/probe_ci.sh), software GL, logic only.
// Item 1 "complete till the 7th night": the build has 7 nights; each night 1-7 loads from the run hash as itself, only night 7 is the last
//   (its label, the Performer's fight); each night has its own Dazai line, Nietzsche line, thought after the child and whiteface lines;
//   the crew's polite night-3 lines hold on later nights; the fall act's windows never get wider night to night; the Light never starts wider than its cap.
// Item 2 "from second night till last night the strongman talks about the mask": night 1 keeps his luck line (the horn removed 1 Dec); nights 2-7 each a different line about
//   the mask or the act. LABEL=1: on nights 2 and 7, desk and phone portrait, walked up to him in the wings, the line shows whole, wrapped, inside the picture.
// NIGHTS=1,2,... limits the nights (default all 7). Ends with RESULT s49 b1 n of m pass.
const path = require('path'), http = require('http'), fs = require('fs');
const pw = require(path.join(__dirname, '..', 'node_modules', 'playwright-core'));
const ROOT = __dirname, PAGE = 'night1.html', LABEL = process.env.LABEL === '1';
const NIGHTS = (process.env.NIGHTS || '1,2,3,4,5,6,7').split(',').map(Number);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.wasm': 'application/wasm' };
const srv = http.createServer((q, r) => {
  const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f));
});
let pass = 0, all = 0;
const report = (ok, name, info) => { all++; if (ok) pass++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name} | ${JSON.stringify(info)}`); };
const hashOf = (n) => (n === 1 ? '' : `#n=${n}&m=${n}&s=10&b=&t=&lo=${n - 1}`);
async function open(b, hash, vp) {
  const ctx = await b.newContext({ viewport: vp || { width: 1280, height: 720 }, hasTouch: !!(vp && vp.width < 500), isMobile: !!(vp && vp.width < 500) });
  const pg = await ctx.newPage(), errs = [];
  pg.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
  await pg.goto(`http://127.0.0.1:${srv.address().port}/${PAGE}${hash}`); if (hash) await pg.reload();
  await pg.waitForFunction(() => window.__night && window.__night.S.ready, null, { timeout: 180000 });
  return { ctx, pg, errs };
}
// as probe_s48_b2.cjs: title, paint, the act board, the fall, out into the walk
async function toCorridor(pg) {
  const click = async (re) => { await pg.waitForFunction((s) => [...document.querySelectorAll('button')].some((b) => new RegExp(s).test(b.innerText) && b.offsetParent), re.source, { timeout: 120000 }); await pg.evaluate((s) => [...document.querySelectorAll('button')].find((b) => new RegExp(s).test(b.innerText) && b.offsetParent).click(), re.source); };
  for (let i = 0; i < 60 && (await pg.evaluate(() => window.__night.NS.scene)) !== 'paint'; i++) { await pg.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.innerText === 'Start' && x.offsetParent); if (b) b.click(); }); await pg.waitForTimeout(2000); }
  for (let i = 0; i < 150 && !(await pg.evaluate(() => [...document.querySelectorAll('button')].some((b) => /act board/.test(b.innerText) && b.offsetParent))); i++) { await pg.keyboard.press('Space'); await pg.waitForTimeout(800); }
  await click(/act board/);
  for (let i = 0; i < 40 && (await pg.evaluate(() => window.__night.NS.scene)) !== 'boardwall'; i++) { await pg.keyboard.down('KeyW'); await pg.waitForTimeout(400); await pg.keyboard.up('KeyW'); }
  await click(/^(The fall)$/);
  await click(/^(Perform it|Do it)$/);
  await pg.waitForFunction(() => window.__night.NS.scene === 'walk' && window.__night.S.running, null, { timeout: 120000 });
  await pg.waitForFunction(() => !window.__night.S.room && window.__night.S.y > 1, null, { timeout: 120000 });
  await pg.waitForTimeout(1000);
}
(async () => {
  await new Promise((r) => srv.listen(0, r));
  const b = await pw.chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  require('./probe_nav.cjs')(b);
  const errs = [], per = {};
  for (const n of NIGHTS) {
    const { ctx, pg, errs: e } = await open(b, hashOf(n));
    try {
      const r = await pg.evaluate(() => {
        const N = window.__night, NS = N.NS, N1 = N.N1, crew = (id) => N.crew.find((m) => m.cd.id === id);
        const fall = N1.fallNights[Math.min(NS.night, N1.fallNights.length) - 1];
        NS.lightOuts = 7;
        return {
          nights: N1.nights, night: NS.night, label: document.getElementById('nightLabel').textContent, last: N.lastNightFight ? N.lastNightFight() : NS.night === N1.nights && N1.performerFight,
          dazai: N.quoteFor('dazai')[0], nietzsche: N.quoteFor('nietzsche')[0], thought: N1.belongNights[NS.night - 1] || N1.belongText,
          wf: N1.wfNights[Math.min(NS.night, N1.wfNights.length) - 1].join(' '), strong: crew('strongman').lineText, rigger: crew('rigger').lineText,
          fall, falls: N1.fallNights.length, light: +N.lightStartR().toFixed(3), cap: N1.lightCap, perf: !!N.chars.performer,
          board: N.boardActs().map((a) => a.id + (a.tryout ? '*' : '')).join(','),
        };
      });
      per[n] = r;
      report(r.nights === 7 && r.night === n, `night ${n}: loads as night ${n} of 7`, { nights: r.nights, night: r.night });
      report((n === 7) === / \(the last\)/.test(r.label) && (n === 7) === !!r.last && (n === 7) === r.perf, `night ${n}: ${n === 7 ? 'is' : 'is not'} the last night (label, the Performer)`, { label: r.label, last: r.last, perf: r.perf });
      report(r.light <= r.cap + 1e-6, `night ${n}: the Light starts no wider than its cap after 7 put-outs`, { r: r.light, cap: r.cap });
      if (n === 1) report(r.strong === 'Strongman: For luck!', 'night 1: the strongman says "For luck!" (the horn removed, owner 1 Dec 00:45)', r.strong);
      else report(/mask|act/i.test(r.strong) && r.strong.length > 30, `night ${n}: the strongman talks about the mask`, r.strong);
      if (n >= 3) report(r.rigger === 'Rigger: Rope is down. You know what to do.', `night ${n}: the crew's polite night-3 lines hold`, r.rigger);
      if (n === 5) report(/trade\*/.test(r.board), 'night 5: tit-for-tat is the tryout', r.board);
    } catch (x) { report(false, `night ${n}: run`, String(x).slice(0, 200)); }
    errs.push(...e); await ctx.close();
  }
  const ns = NIGHTS.filter((n) => per[n]);
  if (ns.length === 7) {
    for (const k of ['dazai', 'nietzsche', 'thought', 'wf']) report(new Set(ns.map((n) => per[n][k])).size === 7, `nights 1-7: seven different ${k} lines`, ns.map((n) => per[n][k]));
    report(new Set(ns.filter((n) => n >= 2).map((n) => per[n].strong)).size === 6, 'nights 2-7: six different strongman lines', ns.filter((n) => n >= 2).map((n) => per[n].strong));
    const F = ns.map((n) => per[n].fall), ok = F.every((f, i) => !i || (f.pool <= F[i - 1].pool && f.perfect <= F[i - 1].perfect && f.good <= F[i - 1].good && f.roll <= F[i - 1].roll));
    report(per[7].falls === 7 && ok && F[6].perfect >= 0.08 && F[6].roll >= 1.0, 'nights 1-7: the fall act never gets easier night to night, night 7 within the floor', F);
    report(per[7].dazai === 'He was a good child, like a god.' && /saint/.test(per[7].nietzsche), 'night 7: the last night\'s Dazai and Nietzsche lines', [per[7].dazai, per[7].nietzsche]);
  }
  if (LABEL) {
    for (const [n, vp] of [[2, { width: 1280, height: 720 }], [2, { width: 390, height: 844 }], [7, { width: 390, height: 844 }], [7, { width: 1280, height: 720 }]]) {
      const { ctx, pg, errs: e } = await open(b, hashOf(n), vp);
      try {
        await toCorridor(pg);
        const r = await pg.evaluate(() => new Promise((res) => {
          const N = window.__night, S = N.S;
          for (const m of N.crew) if (m.cd.id !== 'strongman') m.done = true;
          N.NS.verbs.fall = true; S.x = 0.3; S.y = 12.0;
          setTimeout(() => {
            const m = N.crew.find((q) => q.cd.id === 'strongman'), lab = m.lab, q = lab.getBoundingClientRect(), c = document.getElementById('gl').getBoundingClientRect();
            res({ text: lab.textContent, want: m.lineText, shown: !lab.classList.contains('hidden') && q.width > 0, wrap: lab.classList.contains('wrap'), rows: Math.round(q.height / 18),
              inside: q.left >= c.left - 1 && q.right <= c.right + 1 && q.top >= c.top - 1 && q.bottom <= c.bottom + 1, box: [Math.round(q.left - c.left), Math.round(q.top - c.top), Math.round(q.width), Math.round(q.height)], pic: [Math.round(c.width), Math.round(c.height)] });
          }, 1500);
        }));
        report(r.shown && r.text === r.want && r.wrap && r.inside, `night ${n} ${vp.width}x${vp.height}: the strongman's mask line shows whole, wrapped, inside the picture`, r);
      } catch (x) { report(false, `label night ${n} ${vp.width}: run`, String(x).slice(0, 200)); }
      errs.push(...e); await ctx.close();
    }
  }
  report(errs.length === 0, 'no page errors', errs.slice(0, 3));
  console.log(`RESULT s49 b1 ${pass} of ${all} pass`);
  await b.close(); srv.close();
  process.exit(pass === all ? 0 : 1);
})().catch((x) => { console.log('FAIL probe error | ' + String(x && x.stack || x).slice(0, 400)); process.exit(1); });
