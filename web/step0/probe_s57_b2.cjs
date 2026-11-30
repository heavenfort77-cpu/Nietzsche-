// Session 57 batch 2 probe. Runs on CI (tools/probe_ci.sh), software GL: logic, DOM and pictures (no timings).
// Owner 29 Nov 22:48 (session 57): "must read as quit job" and "make it small and as true ending where Dazai, Nietzsche other philosopher join to
// clap like evangelion where they will offer congratulations in their language".
// A  the end card of a lost last night: the sentence names the job; a small "Quit the job." button (small type, 44 px tall); none before night 7.
// B  the true ending from it: black, his light, the bow and "I quit.", paint off; the five figures step in one by one in N1.trueSay order, each
//    with his own word and name, one set of words on screen at a time; they clap (both hand frames seen); "Thank you."; black, words gone;
//    then Start again from night 1 gives a night 1 with the clown back in the walk scene.
// Pictures (base64 jpeg between BEGIN FILE and END FILE): desk 1280 x 720 with the second figure speaking and at the thanks; phone portrait 390 x 844 at the thanks.
// Session 58: the figures are 3D (N1.trueGlbOn); a figure's hands read as card frames: apart (key 1) = 0.5, together (key 0) = 0.
// MUT=noquit sets loopExitOn false; MUT=allsay keeps every figure's words up. Ends with RESULT s57 b2 n of m pass.
const path = require('path'), http = require('http'), fs = require('fs');
const pw = require(path.join(__dirname, '..', 'node_modules', 'playwright-core'));
const ROOT = __dirname, PAGE = 'night1.html';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.wasm': 'application/wasm', '.ktx2': 'image/ktx2' };
const MUTS = {
  noquit: [['  loopExitOn: true,', '  loopExitOn: false,']],
  allsay: [["  if (E.said) endObj.trueFig[E.said - 1].lab.classList.add('hidden');\n", '']],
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
const readyNight = ([k, c0]) => { const N = window.__night; return !!(N && N.S.ready && N.NS.night === k && N.NS.scene === 'title' && (c0 < 0 || (window.__nightCount || 0) > c0)); };
async function until(pg, fn, arg, ms) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { try { if (await pg.evaluate(fn, arg)) return true; } catch (e) { /* navigating */ } await sleep(150); }
  return false;
}
const loseNight = () => { const N = window.__night; N.NS.result = 'lose'; N.NS.mwKept = 1; N.endCard(); };
const quitInfo = () => {
  const q = document.getElementById('quitJob'), c = document.getElementById('card_end');
  if (!q) return { has: false, text: c ? c.innerText : '' };
  const st = getComputedStyle(q), r = q.getBoundingClientRect();
  return { has: true, label: q.innerText, font: parseFloat(st.fontSize), h: Math.round(r.height), text: c.innerText };
};
// one sample of the ending: step, prompt, paint, figures in the light, the words on screen, the hand frames
const sample = () => {
  const N = window.__night, E = N.NS.end || {}, O = N.endObj, c = N.chars.clown;
  const labs = (O.trueFig || []).map((F) => (F.lab.classList.contains('hidden') ? '' : F.lab.innerText.replace(/\s+/g, ' ')));
  return { scene: N.NS.scene, mode: N.S.mode, step: E.step, tru: !!E.tru, said: E.said || 0, prompt: document.getElementById('prompt').textContent,
    paint: +c.face.material.uniforms.uPaintAmt.value.toFixed(3), shown: labs.filter(Boolean), vis: (O.trueFig || []).filter((F) => F.m.visible).length,
    frames: (O.trueFig || []).slice(0, E.said || 0).map((F) => (F.t ? F.t.offset.y : F.apart >= 0.99 ? 0.5 : F.apart <= 0.01 ? 0 : -1)), black: document.getElementById('fade').classList.contains('black'), restart: !!document.getElementById('again1') };
};
async function open(b, hash, vp) {
  const ctx = await b.newContext({ viewport: vp || { width: 1280, height: 720 } });
  const pg = await ctx.newPage(), errs = [];
  pg.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
  await pg.goto(`http://127.0.0.1:${srv.address().port}/${PAGE}${hash}`); if (hash) await pg.reload();
  await pg.waitForFunction(() => window.__night && window.__night.S.ready, null, { timeout: 240000 });
  // past the title as a player is (the end card only ever follows the night): Start, then the curtain gone
  await pg.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.innerText === 'Start' && x.offsetParent); if (b) b.click(); });
  await pg.waitForFunction(() => document.getElementById('curtain').classList.contains('hidden'), null, { timeout: 60000 });
  return { ctx, pg, errs };
}
async function shot(pg, name) { const jpg = await pg.screenshot({ type: 'jpeg', quality: 80 }); shots.push([name, jpg.toString('base64')]); }
// the whole true ending, sampled until the Start again card; returns the samples' summary
async function playTrue(pg, tag) {
  await pg.evaluate(() => document.getElementById('quitJob').click());
  const seen = { steps: [], prompts: [], order: [], maxShown: 0, frames: new Set(), paintAtFirst: null, last: null };
  const t0 = Date.now();
  let shot2 = false, shotT = false;
  while (Date.now() - t0 < 420000) {
    const s = await pg.evaluate(sample).catch(() => null);
    if (!s) { await sleep(150); continue; }
    seen.last = s;
    if (seen.steps[seen.steps.length - 1] !== s.step) seen.steps.push(s.step);
    if (s.prompt && seen.prompts[seen.prompts.length - 1] !== s.prompt) seen.prompts.push(s.prompt);
    for (const w of s.shown) if (seen.order[seen.order.length - 1] !== w) seen.order.push(w);
    seen.maxShown = Math.max(seen.maxShown, s.shown.length);
    for (const y of s.frames) seen.frames.add(y);
    if (s.said === 1 && seen.paintAtFirst === null) seen.paintAtFirst = s.paint;
    if (tag === 'desk' && s.said === 2 && !shot2) { shot2 = true; await shot(pg, 's57-true-speaking-1280.jpg'); }
    if (s.step === 'tthank' && !shotT) { shotT = true; await shot(pg, `s57-true-thanks-${tag}.jpg`); }
    if (s.restart) break;
    await sleep(150);
  }
  seen.frames = [...seen.frames];
  return seen;
}
(async () => {
  await new Promise((r) => srv.listen(0, r));
  const b = await pw.chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  require('./probe_nav.cjs')(b);
  const errs = [];
  const L = [];
  for (const [tag, vp] of [['desk', { width: 1280, height: 720 }], ['phone', { width: 390, height: 844 }]]) {
    const { ctx, pg, errs: e } = await open(b, '#n=7&m=2&s=3&b=&t=&lo=0&sp=', vp);
    try {
      if (!L.length) L.push(...(await pg.evaluate(() => window.__night.N1.trueSay.map((r) => r[1] + ' ' + r[0]))));
      await pg.evaluate(loseNight);
      const q = await pg.evaluate(quitInfo);
      report(/find the strength to quit the job, or silently go on\./.test(q.text), `${tag}: the sentence names the job`, { text: q.text.slice(0, 200) });
      report(q.has && q.label === 'Quit the job.' && q.font <= 14 && q.h >= 44, `${tag}: a small "Quit the job." under the buttons (type 14 px at most, 44 px tall)`, q);
      if (!q.has) throw new Error('no Quit the job.');
      const s = await playTrue(pg, tag);
      const want = ['tblack', 'tbow', 'tsay', 'tthank', 'done'];
      report(want.every((k) => s.steps.includes(k)) && s.steps.indexOf('tbow') < s.steps.indexOf('tsay'), `${tag}: black, the light and the bow, the figures, the thanks, black`, s.steps);
      report(s.prompts.join('|') === 'I quit.|Thank you.' && s.paintAtFirst === 0, `${tag}: "I quit.", his paint off before the first figure, then "Thank you."`, { prompts: s.prompts, paintAtFirst: s.paintAtFirst });
      report(JSON.stringify(s.order) === JSON.stringify(L), `${tag}: each figure says congratulations in his own language, in order`, { seen: s.order, want: L });
      report(s.maxShown === 1, `${tag}: one figure's words on screen at a time`, { maxShown: s.maxShown });
      report(s.frames.includes(0) && s.frames.includes(0.5), `${tag}: they clap (hands apart and together)`, s.frames);
      const l = s.last || {};
      report(l.restart && l.black && l.shown.length === 0 && l.vis === 5, `${tag}: black, the words gone, Start again from night 1 offered`, l);
      const c0 = await pg.evaluate(() => window.__night && (window.__nightCount || 0));
      await pg.evaluate(() => document.getElementById('again1').click());
      const ok = (await until(pg, readyNight, [1, c0], 300000)) || (await until(pg, readyNight, [1, -1], 60000));
      const back = await pg.evaluate(() => { const N = window.__night; return { n: N.NS.night, f: N.RUN.f, inEnd: N.chars.clown.root.parent === N.endScene, mode: N.S.mode }; });
      report(ok && back.n === 1 && !back.f && !back.inEnd && back.mode !== 'end', `${tag}: Start again gives night 1, the clown out of the ending`, back);
    } catch (x) { report(false, `${tag} run`, String(x).slice(0, 200)); }
    errs.push(...e); await ctx.close();
  }
  {
    const { ctx, pg, errs: e } = await open(b, '#n=3&m=1&s=3&b=&t=&lo=0&sp=');
    await pg.evaluate(loseNight);
    const q = await pg.evaluate(quitInfo);
    report(!q.has, 'lost night 3: no Quit the job.', q);
    errs.push(...e); await ctx.close();
  }
  report(errs.length === 0, 'no page errors', errs.slice(0, 3));
  for (const [name, b64] of shots) { console.log(`BEGIN FILE ${name} ${b64.length}`); console.log(b64.replace(/(.{1000})/g, '$1\n')); console.log('END FILE'); }
  console.log(`RESULT s57 b2 ${pass} of ${all} pass${MUT ? ' (MUT=' + MUT + ')' : ''}`);
  await b.close(); srv.close();
  process.exit(pass === all ? 0 : 1);
})().catch((x) => { console.log('FAIL probe error | ' + String(x && x.stack || x).slice(0, 400)); process.exit(1); });
