// Session 60 (owner 21 Nov: the fuzz check on all devices; 30 Nov 10:30: do it now). Random input on the played page (night1.html), one device
// profile per run, with invariants that must hold at every check. Correctness only (software GL on a Linux runner): no timings are judged.
// PROFILE=phone|land|tablet|laptop|desktop|ultrawide (default phone), SEED=<n> (default 1, printed), STEPS=<n> (default 300),
// MUT=<name> serves the page with one rule broken on purpose; the matching invariant must then FAIL (a monitor that cannot fail proves nothing).
// Events: keys down and up, mouse or multi-touch pointers, taps on any visible button, resize, orientation, window blur, hidden tab,
// graphics context lost and restored. Invariants:
//   I1 no page error                         I2 the loop is scheduled whenever the game says it runs
//   I3 cameras, input and sizes are finite   I4 nothing is held after blur, a hidden tab or every key and finger released
//   I5 canvas = its box x pixel ratio, the box follows the window, pixel ratio <= 1.25
//   I6 no text is written again unchanged    I7 after context lost and restored the game runs again
//   I8 no "undefined", "NaN" or "null" on screen
// Ends with RESULT fuzz <profile> seed <n> n of m pass. Waits are on conditions (a frame drawn, a flag set) with a large real-time cap.
const path = require('path'), http = require('http'), fs = require('fs');
const pw = require(path.join(__dirname, '..', 'node_modules', 'playwright-core'));
const ROOT = __dirname, PAGE = 'night1.html';
const PROFILES = {
  phone: { vp: [390, 844], touch: true, dsf: 3 },
  land: { vp: [844, 390], touch: true, dsf: 3 },
  tablet: { vp: [820, 1180], touch: true, dsf: 2 },
  laptop: { vp: [1366, 768], touch: false, dsf: 1 },
  desktop: { vp: [1920, 1080], touch: false, dsf: 1 },
  ultrawide: { vp: [2560, 1080], touch: false, dsf: 1 },
};
// code run before the page's hooks are published (monitor mutations: the page itself is unchanged apart from this line)
const AT_BOOT = 'window.__night = {';
const MUTS = {
  // I5: the pixel ratio cap raised
  dpr: [['  dprSteps: [1.25, 1],', '  dprSteps: [2, 1],']],
  // I5: the canvas no longer matches its box
  size: [['renderer.setSize(w, h, false);', 'renderer.setSize(w + 7, h, false);']],
  // I4: blur no longer lets the keys go
  blurkeys: [["window.addEventListener('blur', releaseHeld);", "window.addEventListener('blur', () => {});"]],
  // I4: a hidden tab no longer lets go
  hidekeys: [['if (document.hidden) { releaseHeld(); musicHold(true); }', 'if (document.hidden) { musicHold(true); }']],
  // I2: the frame no longer asks for the next one
  loop: [['  tierWatch(ms, dt);\n  S.raf = requestAnimationFrame(frame);', '  tierWatch(ms, dt);']],
  // I7: a restored context no longer starts the loop
  ctx: [['S.lost = false; startLoop(); });', 'S.lost = false; });']],
  // I3: time steps that are not numbers
  nan: [['const dt = Math.min(0.05, ms / 1000);', 'const dt = NaN;']],
  // I1: an error thrown in the page
  err: [[AT_BOOT, "setTimeout(() => { throw new Error('fuzz mutation'); }, 1500); " + AT_BOOT]],
  // I8: a missing value printed
  text: [[AT_BOOT, "setTimeout(() => { document.body.insertAdjacentText('beforeend', 'Laughs ' + N1.noSuchKey); }, 1500); " + AT_BOOT]],
  // I6: a label written again with the same words
  hud: [[AT_BOOT, "setInterval(() => { const b = [...document.querySelectorAll('button')].find((x) => !x.children.length && x.textContent); if (b) b.textContent = b.textContent; }, 300); " + AT_BOOT]],
};
const PROFILE = process.env.PROFILE || 'phone', SEED = Number(process.env.SEED || 1), STEPS = Number(process.env.STEPS || 300), MUT = process.env.MUT || '';
if (!PROFILES[PROFILE]) { console.log('FAIL unknown PROFILE ' + PROFILE); process.exit(1); }
if (MUT && !MUTS[MUT]) { console.log('FAIL unknown MUT ' + MUT); process.exit(1); }
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.wasm': 'application/wasm' };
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
let rs = SEED * 2654435761 % 2147483647 || 1;
const rnd = () => { rs = (rs * 48271) % 2147483647; return rs / 2147483647; };
const pick = (a) => a[Math.floor(rnd() * a.length)];
const KEYS = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'Enter', 'ShiftLeft', 'KeyE', 'KeyF', 'KeyQ', 'Escape', 'Digit1', 'Digit2', 'Digit3', 'Tab'];
// violations by invariant: name -> { n, first }
const bad = {};
const note = (inv, what) => { if (!bad[inv]) bad[inv] = { n: 0, first: what }; bad[inv].n++; };
// set up the monitor in the page: hidden-tab switch, unchanged-text watcher
const install = () => {
  const Z = window.__fz = { hidden: false, rew: [] };
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => Z.hidden });
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => (Z.hidden ? 'hidden' : 'visible') });
  const txt = (list) => { let s = ''; for (const n of list) { if (n.nodeType !== 3) return null; s += n.nodeValue; } return s; };
  new MutationObserver((ms) => {
    for (const m of ms) {
      const t = m.target, who = (t.id || (t.parentElement && t.parentElement.id) || t.className || t.nodeName) + '';
      if (m.type === 'characterData' && m.oldValue === t.nodeValue && t.nodeValue) Z.rew.push(who + ': ' + t.nodeValue.slice(0, 40));
      if (m.type === 'childList' && m.addedNodes.length && m.removedNodes.length) {
        const a = txt(m.addedNodes), b = txt(m.removedNodes);
        if (a !== null && a === b && a) Z.rew.push(who + ': ' + a.slice(0, 40));
      }
    }
  }).observe(document.body, { subtree: true, childList: true, characterData: true, characterDataOldValue: true });
};
// one reading of every invariant the page can answer; released = the fuzz holds no key and no finger, or blur / hidden just happened
const read = (released) => {
  const N = window.__night, W = window.__walkTest, S = N.S, NS = N.NS, I = N.input, R = W.renderer, c = R.domElement, out = [];
  const fin = (name, v) => { if (typeof v !== 'number' || !isFinite(v)) out.push(['I3', name + ' = ' + v]); };
  for (const [name, cam] of [['camera', W.camera], ['mwCam', N.mwCam], ['roomCam', W.roomCam]]) for (const k of ['x', 'y', 'z']) fin(name + '.' + k, cam.position[k]);
  const cl = N.chars && N.chars.clown && N.chars.clown.root;
  if (cl) for (const k of ['x', 'y', 'z']) { fin('clown.' + k, cl.position[k]); fin('clown.rot.' + k, cl.rotation[k]); }
  for (const k of ['kx', 'ky', 'tx', 'ty']) fin('input.' + k, I[k]);
  fin('S.w', S.w); fin('S.h', S.h);
  if (typeof NS.laughs === 'number') fin('NS.laughs', NS.laughs);
  if (NS.mw) for (const k of ['x', 'z', 'laughs']) fin('mw.' + k, NS.mw[k]);
  if (S.running && !S.lost && !document.hidden && !NS.paused && !S.raf) out.push(['I2', 'running with no frame asked for | mode ' + S.mode + ', scene ' + NS.scene]);
  if (released && (I.kx || I.ky || I.tx || I.ty || I.touchId !== -1)) out.push(['I4', `still held: kx ${I.kx} ky ${I.ky} tx ${I.tx} ty ${I.ty} touchId ${I.touchId} (${released})`]);
  const pr = R.getPixelRatio();
  if (pr > 1.25 + 1e-6) out.push(['I5', 'pixel ratio ' + pr]);
  if (c.width !== Math.floor(S.w * pr) || c.height !== Math.floor(S.h * pr)) out.push(['I5', `canvas ${c.width}x${c.height}, box ${S.w}x${S.h} x ${pr}`]);
  if (c.style.width !== S.w + 'px' || c.style.height !== S.h + 'px') out.push(['I5', `style ${c.style.width} x ${c.style.height}, box ${S.w}x${S.h}`]);
  const t = document.body.innerText || '', m = t.match(/.{0,24}\b(undefined|NaN|null)\b.{0,24}/);
  if (m) out.push(['I8', m[0].replace(/\s+/g, ' ')]);
  for (const r of window.__fz.rew.splice(0)) out.push(['I6', r]);
  return out;
};
// the box the window calls for (the page's own rule: fit())
const boxFits = () => {
  const N = window.__night, A = window.__walkTest.CONFIG.aspect, vw = window.innerWidth, vh = window.innerHeight;
  const w = Math.floor(Math.min(vw, vh * A));
  return N.S.w === w && N.S.h === Math.floor(w / A);
};
(async () => {
  await new Promise((r) => srv.listen(0, r));
  const P = PROFILES[PROFILE];
  const b = await pw.chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  require('./probe_nav.cjs')(b);
  const ctx = await b.newContext({ viewport: { width: P.vp[0], height: P.vp[1] }, deviceScaleFactor: P.dsf, hasTouch: P.touch, isMobile: P.touch });
  const pg = await ctx.newPage(), cdp = await ctx.newCDPSession(pg);
  pg.on('pageerror', (e) => note('I1', String(e).slice(0, 200)));
  console.log(`fuzz ${PROFILE} ${P.vp[0]}x${P.vp[1]} touch ${P.touch} seed ${SEED} steps ${STEPS}${MUT ? ' MUT=' + MUT : ''}`);
  let vw = P.vp[0], vh = P.vp[1], crashed = '';
  const held = new Set(), fingers = new Map();
  let mouseDown = false, lost = false, hidden = false, checks = 0;
  const check = async (released) => {
    checks++;
    const v = await pg.evaluate(read, released || '');
    for (const [inv, what] of v) note(inv, what);
  };
  const frameDrawn = () => pg.evaluate(() => new Promise((ok) => { let n = 0; const f = () => { if (++n >= 2) ok(); else requestAnimationFrame(f); }; requestAnimationFrame(f); }));
  const touch = async (type) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' || type === 'touchCancel' ? [] : [...fingers].map(([id, p]) => ({ x: p[0], y: p[1], id })) });
  const letGo = async () => {
    for (const k of held) await pg.keyboard.up(k);
    held.clear();
    if (fingers.size) { fingers.clear(); await touch('touchEnd'); }
    if (mouseDown) { await pg.mouse.up(); mouseDown = false; }
  };
  const show = async () => { hidden = false; await pg.evaluate(() => { window.__fz.hidden = false; document.dispatchEvent(new Event('visibilitychange')); }); };
  const restore = async () => {
    lost = false;
    await pg.evaluate(() => window.__fz.ext.restoreContext());
    const ok = await pg.waitForFunction(() => !window.__night.S.lost, null, { timeout: 60000 }).then(() => true, () => false);
    if (!ok) note('I7', 'S.lost still set 60 s after the context was restored');
    await frameDrawn();
    const st = await pg.evaluate(() => { const N = window.__night, S = N.S; return { run: S.running, raf: !!S.raf, paused: !!N.NS.paused }; });
    if (st.run && !st.paused && !st.raf && !hidden) note('I7', 'no frame asked for after the context was restored');
  };
  const acts = [
    [30, async () => { const k = pick(KEYS); if (held.has(k)) { await pg.keyboard.up(k); held.delete(k); } else { await pg.keyboard.down(k); held.add(k); } }],
    [30, async () => {
      const x = Math.floor(rnd() * vw), y = Math.floor(rnd() * vh);
      if (P.touch) {
        const r = rnd();
        if (!fingers.size || (r < 0.3 && fingers.size < 3)) { fingers.set(fingers.size, [x, y]); await touch('touchStart'); }
        else if (r < 0.7) { fingers.set(pick([...fingers.keys()]), [x, y]); await touch('touchMove'); }
        else { fingers.clear(); await touch(rnd() < 0.2 ? 'touchCancel' : 'touchEnd'); }
      } else {
        const r = rnd();
        await pg.mouse.move(x, y);
        if (r < 0.3 && !mouseDown) { await pg.mouse.down(); mouseDown = true; } else if (r < 0.6 && mouseDown) { await pg.mouse.up(); mouseDown = false; } else if (r > 0.9) await pg.mouse.wheel(0, 120);
      }
    }],
    [14, async () => {
      // a tap on any button a player can see
      const at = await pg.evaluate((r) => { const bs = [...document.querySelectorAll('button')].filter((x) => x.offsetParent && !x.disabled); if (!bs.length) return null; const q = bs[Math.floor(r * bs.length)].getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2]; }, rnd());
      if (!at || at[0] < 0 || at[1] < 0 || at[0] > vw || at[1] > vh) return;
      if (P.touch) { await letGo(); await pg.touchscreen.tap(at[0], at[1]); } else await pg.mouse.click(at[0], at[1]);
    }],
    [7, async () => {
      vw = Math.max(280, Math.round(P.vp[0] * (0.6 + rnd() * 0.6))); vh = Math.max(240, Math.round(P.vp[1] * (0.6 + rnd() * 0.6)));
      await pg.setViewportSize({ width: vw, height: vh });
      const ok = await pg.waitForFunction(boxFits, null, { timeout: 60000 }).then(() => true, () => false);
      if (!ok) note('I5', `the box did not follow the window ${vw}x${vh}`);
    }],
    [3, async () => {
      if (!P.touch) return;
      [vw, vh] = [vh, vw];
      await pg.setViewportSize({ width: vw, height: vh });
      const ok = await pg.waitForFunction(boxFits, null, { timeout: 60000 }).then(() => true, () => false);
      if (!ok) note('I5', `the box did not follow the turn to ${vw}x${vh}`);
    }],
    [5, async () => { await pg.evaluate(() => window.dispatchEvent(new Event('blur'))); await check('after blur'); await letGo(); }],
    [5, async () => {
      if (hidden) { await show(); return; }
      hidden = true;
      await pg.evaluate(() => { window.__fz.hidden = true; document.dispatchEvent(new Event('visibilitychange')); });
      await check('tab hidden'); await letGo();
    }],
    [3, async () => {
      if (lost) { await restore(); return; }
      lost = true;
      await pg.evaluate(() => { const Z = window.__fz; Z.ext = Z.ext || window.__walkTest.renderer.getContext().getExtension('WEBGL_lose_context'); Z.ext.loseContext(); });
      await pg.waitForFunction(() => window.__night.S.lost, null, { timeout: 60000 }).catch(() => note('I7', 'S.lost not set 60 s after the context was lost'));
    }],
    [3, async () => { if (!hidden && !lost) await frameDrawn(); }],
  ];
  const total = acts.reduce((s, a) => s + a[0], 0);
  try {
    await pg.goto(`http://127.0.0.1:${srv.address().port}/${PAGE}`);
    await pg.waitForFunction(() => window.__night && window.__night.S.ready, null, { timeout: 240000 });
    await pg.evaluate(install);
    await check('');
    for (let i = 0; i < STEPS; i++) {
      let r = rnd() * total, k = 0;
      while (r >= acts[k][0]) { r -= acts[k][0]; k++; }
      await acts[k][1]();
      if (i % 10 === 9) await check(!held.size && !fingers.size && !mouseDown ? 'nothing held' : '');
    }
    // closing sequence, the same in every run, so each rule is tested at least once whatever the seed chose
    if (hidden) await show();
    if (lost) await restore();
    await letGo();
    await check('everything let go');
    await pg.keyboard.down('ArrowRight'); await pg.keyboard.down('KeyW');
    await pg.evaluate(() => window.dispatchEvent(new Event('blur')));
    await check('keys down, then blur');
    await pg.keyboard.up('ArrowRight'); await pg.keyboard.up('KeyW');
    await pg.keyboard.down('ArrowLeft');
    await pg.evaluate(() => { window.__fz.hidden = true; document.dispatchEvent(new Event('visibilitychange')); });
    await check('key down, then tab hidden');
    await pg.keyboard.up('ArrowLeft');
    await show();
    await check('tab shown again, nothing held');
    await pg.setViewportSize({ width: P.vp[0], height: P.vp[1] });
    if (!(await pg.waitForFunction(boxFits, null, { timeout: 60000 }).then(() => true, () => false))) note('I5', 'the box did not follow the window back to the profile size');
    await acts[7][1]();
    await restore();
    await frameDrawn();
    await check('at the end, nothing held');
  } catch (e) { crashed = String(e).slice(0, 300); }
  const NAMES = { I1: 'no page error', I2: 'the loop is asked for whenever the game runs', I3: 'cameras, input and sizes finite', I4: 'nothing held after blur, a hidden tab or release', I5: 'canvas = box x pixel ratio, box follows the window, pixel ratio <= 1.25', I6: 'no text written again unchanged', I7: 'runs again after context lost and restored', I8: 'no undefined, NaN or null on screen' };
  let pass = 0, all = 0;
  const report = (ok, name, info) => { all++; if (ok) pass++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name} | ${JSON.stringify(info).slice(0, 500)}`); };
  report(!crashed, `${PROFILE}: the run reached its end (${STEPS} steps, ${checks} checks)`, crashed || 'ok');
  for (const k of Object.keys(NAMES)) report(!bad[k], `${PROFILE} ${k}: ${NAMES[k]}`, bad[k] || 'held');
  console.log(`RESULT fuzz ${PROFILE} seed ${SEED} ${pass} of ${all} pass${MUT ? ' (MUT=' + MUT + ')' : ''}`);
  await b.close(); srv.close(); process.exit(pass === all ? 0 : 1);
})();
