// Session 63 batch 1 probe (owner 1 Dec 00:45; panel design/PANEL-s62-player-comment-4-points-1dec.md P4 F2 + N1, P2 horn "remove"), phone 390x844, software GL.
// A. The fall's note on the board says "Tap on the tick. He lands on the crash."
// B. The horn is gone: no "honk" or "horn" in the page's source; by the strongman no button, his bubble says "For luck!".
// C. Fall 1 in the light (test-side placement), pressed on the first lit frame: the drum sources are logged as the page schedules them
//    (AudioBufferSourceNode start and stop, wrapped before the page loads): the roll stops and the rim click starts at the crash minus 0.74 s
//    (night 1: 0.86 s into the roll), the crash 0.74 s after the click; the press still lands perfect or good; the click's energy sits in 1-4 kHz.
// D. Every night's tick lies inside its roll (night 7: 0.26 s in).
// PAGE=<file> serves another copy. Ends with RESULT s63 b1 n of m pass.
const path = require('path'), http = require('http'), fs = require('fs');
const pw = require(path.join(__dirname, '..', 'node_modules', 'playwright-core'));
const ROOT = __dirname, PAGE = process.env.PAGE || 'night1.html';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.wasm': 'application/wasm' };
const srv = http.createServer((q, r) => {
  const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f));
});
let pass = 0, all = 0;
const report = (ok, name, info) => { all++; if (ok) pass++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name} | ${JSON.stringify(info)}`); };
const NOTE = 'Tap on the tick. He lands on the crash.';
let noteSeen = '';
async function toCorridor(pg) {
  await pg.waitForFunction(() => !!window.__night, null, { timeout: 180000 });
  const click = async (re) => { await pg.waitForFunction((s) => [...document.querySelectorAll('button')].some((b) => new RegExp(s).test(b.innerText) && b.offsetParent), re.source, { timeout: 120000 }); await pg.evaluate((s) => [...document.querySelectorAll('button')].find((b) => new RegExp(s).test(b.innerText) && b.offsetParent).click(), re.source); };
  for (let i = 0; i < 60 && (await pg.evaluate(() => window.__night.NS.scene)) !== 'paint'; i++) { await pg.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.innerText === 'Start' && x.offsetParent); if (b) b.click(); }); await pg.waitForTimeout(2000); }
  for (let i = 0; i < 150 && !(await pg.evaluate(() => [...document.querySelectorAll('button')].some((b) => /act board/.test(b.innerText) && b.offsetParent))); i++) { await pg.keyboard.press('Space'); await pg.waitForTimeout(800); }
  await click(/act board/);
  for (let i = 0; i < 40 && (await pg.evaluate(() => window.__night.NS.scene)) !== 'boardwall'; i++) { await pg.keyboard.down('KeyW'); await pg.waitForTimeout(400); await pg.keyboard.up('KeyW'); }
  await click(/^The fall$/);
  await pg.waitForFunction(() => [...document.querySelectorAll('button')].some((b) => /^(Perform it|Do it)$/.test(b.innerText) && b.offsetParent), null, { timeout: 120000 });
  // the note is behind the card's More button
  await pg.evaluate(() => { const b = [...document.querySelectorAll('button, summary')].find((x) => /^More$/.test(x.innerText.trim()) && x.offsetParent); if (b) b.click(); });
  await pg.waitForFunction((t) => document.body.innerText.includes(t), NOTE, { timeout: 20000 }).catch(() => {});
  noteSeen = await pg.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => /^(Perform it|Do it)$/.test(x.innerText) && x.offsetParent); let c = b; while (c.parentElement && c.parentElement !== document.body && !c.querySelector('p')) c = c.parentElement; return c.innerText; });
  await click(/^(Perform it|Do it)$/);
  await pg.waitForFunction(() => window.__night.NS.scene === 'walk' && window.__night.S.running, null, { timeout: 120000 });
}
(async () => {
  await new Promise((r) => srv.listen(0, r));
  const b = await pw.chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  require('./probe_nav.cjs')(b);
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  const pg = await ctx.newPage(), cdp = await ctx.newCDPSession(pg);
  const errs = []; pg.on('pageerror', (e) => errs.push(String(e)));
  // every buffer source the page starts or stops, as scheduled on the audio clock
  await pg.addInitScript(() => {
    const log = window.__srcLog = [], P = AudioBufferSourceNode.prototype, st = P.start, sp = P.stop;
    P.start = function (when, offset) { this.__e = { len: this.buffer ? this.buffer.length : 0, when: when || 0, offset: offset || 0, stop: null }; log.push(this.__e); return st.apply(this, arguments); };
    P.stop = function (when) { if (this.__e) this.__e.stop = when === undefined ? -1 : when; return sp.apply(this, arguments); };
  });
  await pg.goto(`http://127.0.0.1:${srv.address().port}/${PAGE}`);
  await toCorridor(pg);
  // A
  report(noteSeen.includes(NOTE), `the fall's note on the board (under More) says "${NOTE}"`, noteSeen.slice(0, 260));
  // B
  const src = fs.readFileSync(path.join(ROOT, PAGE), 'utf8');
  const words = (src.match(/[^\n]*(honk|\bhorn\b)[^\n]*/gi) || []).filter((l) => !/^\s*\/\//.test(l)).map((l) => l.trim().slice(0, 90));
  report(words.length === 0, 'no "honk" or "horn" in the page outside comments', words.slice(0, 3));
  await pg.waitForFunction(() => { const N = window.__night, m = N.crew.find((q) => q.cd.id === 'strongman'); for (const q of N.crew) if (q.cd.id !== 'strongman') q.done = true; N.NS.verbs.fall = true; N.NS.wfStopped = 1; N.NS.wfHold = 0; N.S.x = 0.5; N.S.y = 12.2; return !m.lab.classList.contains('hidden') && m.lab.textContent.length > 0; }, null, { timeout: 90000, polling: 250 }).catch(() => {});
  const sm = await pg.evaluate(() => { const N = window.__night, S = N.S, m = N.crew.find((q) => q.cd.id === 'strongman'), v = document.getElementById('verb'); return { verb: m.cd.verb || '', btn: v.offsetParent ? v.textContent : '', label: m.lab.textContent, shown: !m.lab.classList.contains('hidden'), verbs: Object.keys(N.NS.verbs).join(','), jokes: Object.keys(N.NS.jokes).join(','),
    why: { scene: N.NS.scene, wfHold: N.NS.wfHold, back: !!S.back, running: !!S.running, ended: !!S.ended, at: [+S.x.toFixed(2), +S.y.toFixed(2)], anim: N.NS.anim ? N.NS.anim.kind : '', line: m.lineText, d: +Math.hypot(S.x - m.x, S.y - m.y).toFixed(2), crew: N.crew.map((q) => `${q.cd.id}:${q.cd.verb || '-'}:${q.done ? 1 : 0}:${q.lab.textContent.length}`).join(' ') } }; });
  report(!sm.verb && !/honk|horn/i.test(sm.btn) && !/honk/.test(sm.verbs), 'by the strongman: no horn button', sm);
  report(sm.shown && sm.label === 'Strongman: For luck!', 'the strongman\'s bubble says "For luck!"', { label: sm.label, shown: sm.shown, why: sm.why });
  // C
  await pg.evaluate(() => { const N = window.__night; N.NS.verbs.trip = true; N.S.x = -1.25; N.S.y = N.S.data.endY - 1; });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 195, y: 600, id: 1 }] });
  for (let i = 1; i <= 8; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 195, y: 600 - i * 12, id: 1 }] });
  await pg.waitForFunction(() => window.__night.S.mode === 'act', null, { timeout: 240000 }).catch(() => {});
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await pg.waitForFunction(() => { const A = window.__night.NS.A; return A && A.F && A.phase === 'fall' && A.F.stage === 'settle'; }, null, { timeout: 180000 }).catch(() => {});
  const live = await pg.evaluate(() => { const A = window.__night.NS.A; return !!(A && A.F && A.phase === 'fall'); });
  report(live, 'live fall act reached', { live, state: await pg.evaluate(() => { const N = window.__night, S = N.S; return { scene: N.NS.scene, mode: S.mode, at: [+S.x.toFixed(2), +S.y.toFixed(2)], endY: S.data && S.data.endY, wfHold: N.NS.wfHold, belong: N.NS.belong, trip: N.NS.verbs.trip }; }) });
  if (live) {
    const r = await pg.evaluate(() => new Promise((res) => {
      const N = window.__night, A = N.NS.A, F = A.F, btn = document.getElementById('fallBtn'), O = N.actObj, n0 = window.__srcLog.length;
      A.x = F.px; A.z = F.pz;
      let pressed = false;
      const f = () => {
        if (!pressed && btn.classList.contains('lit')) { pressed = true; btn.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); }
        if (F.stage === 'result') {
          const log = window.__srcLog.slice(n0), by = (buf) => (buf ? log.filter((e) => e.len === buf.length) : []);
          // the click's energy by band: a plain DFT of the rim buffer at 50 Hz steps
          let band = 0, total = 0;
          if (O.rim) { const d = O.rim.getChannelData(0), sr = O.rim.sampleRate; for (let hz = 50; hz < 20000; hz += 50) { let re = 0, im = 0; const w = 2 * Math.PI * hz / sr; for (let i = 0; i < d.length; i++) { re += d[i] * Math.cos(w * i); im += d[i] * Math.sin(w * i); } const p = re * re + im * im; total += p; if (hz >= 1000 && hz <= 4000) band += p; } }
          return res({ audio: F.audio, R: F.N.roll, land: N.N1.fallLand, tickAt: F.tickAt === undefined ? null : F.tickAt, rollAt: F.rollAt, roll: by(O.fallRoll), rim: by(O.rim), crash: by(O.crash), grade: F.grades[0], share: total ? band / total : 0,
            nights: N.N1.fallNights.map((n) => +(n.roll - N.N1.fallLand).toFixed(3)), tickOn: N.N1.fallTick === true });
        }
        requestAnimationFrame(f);
      };
      f();
    }));
    const near = (a, b) => typeof a === 'number' && typeof b === 'number' && Math.abs(a - b) < 0.002;
    const roll = r.roll[r.roll.length - 1] || {}, rim = r.rim[r.rim.length - 1] || {}, crash = r.crash.filter((e) => e.when > (roll.when || 0))[0] || {}, want = +(r.R - r.land).toFixed(3);
    report(r.audio, 'the probe ran on the audio clock', { audio: r.audio });
    report(r.tickOn && near(r.tickAt, want), `the tick is ${want} s into the roll (crash minus ${r.land} s)`, { tickAt: r.tickAt, tickOn: r.tickOn });
    report(r.rim.length === 1 && near(rim.when - roll.when, want), 'one rim click is scheduled at the tick', { clicks: r.rim.length, after: rim.when === undefined ? null : +(rim.when - roll.when).toFixed(3) });
    report(near(roll.stop, rim.when), 'the drum roll stops at the click', { stop: roll.stop, click: rim.when });
    report(near(crash.when - rim.when, r.land), `the crash comes ${r.land} s after the click`, { after: crash.when === undefined ? null : +(crash.when - rim.when).toFixed(3) });
    report(r.grade === 'perfect' || r.grade === 'good', 'a press on the lit button still lands on the crash (perfect or good)', { grade: r.grade });
    report(r.share >= 0.8, 'the click has at least 80% of its energy in 1-4 kHz', { share: +r.share.toFixed(3) });
    // D
    report(r.nights.length === 7 && r.nights.every((t) => t > 0) && near(r.nights[0], 0.86) && near(r.nights[6], 0.26), 'every night\'s tick lies inside its roll (night 1 0.86 s, night 7 0.26 s)', r.nights);
  }
  report(!errs.length, 'no page errors', errs.slice(0, 2));
  console.log(`RESULT s63 b1 ${pass} of ${all} pass`);
  await b.close(); srv.close(); process.exit(pass === all ? 0 : 1);
})();
