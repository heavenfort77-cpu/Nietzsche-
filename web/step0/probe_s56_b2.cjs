// Session 56 batch 2 probe (owner 29 Nov 16:43: "all night should be the same not to rebuild everything", "why loading slow for the 2nd night it is
// existing art that should not require rebuild"). Runs on CI (tools/probe_ci.sh), software GL: logic, DOM and counts; times are relative only.
// One page plays night 1 to night 7 through the end card's own buttons (Go on, Try the last night again, Start again from night 1):
//  1 no navigation: no second load event, window.__bootId and a probe mark unchanged; each night equals a fresh page opened on that night's hash
//    (night, run, board, crew lines, quotes, route, state values, scene graph, visible DOM), at the title and after Start
//  2 Start again from night 1 equals a fresh night 1; 3 Try the last night again equals the night-7 entry state
//  4 graphics context lost and restored between nights 3 and 4; 5 a run stored in sessionStorage by the last build still loads
//  6 memory flat: geometries, textures and programs equal at each night start from night 3 on (night 7 adds the Performer once)
//  8 tab hidden during the change from night 4 to 5; 9 TIME night<k>-><k+1> ms from the button press to the next night's first frame
// MUT=off serves the page with N1.nightInPage false (the reload route). Ends with RESULT s56 b2 n of m pass.
const path = require('path'), http = require('http'), fs = require('fs');
const pw = require(path.join(__dirname, '..', 'node_modules', 'playwright-core'));
const ROOT = __dirname, PAGE = 'night1.html';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.wasm': 'application/wasm', '.ktx2': 'image/ktx2' };
const MUTS = { off: [['  nightInPage: true,', '  nightInPage: false,']] };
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
const report = (ok, name, info) => { all++; if (ok) pass++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name} | ${JSON.stringify(info).slice(0, 900)}`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// polls a game condition in the page; a page that is navigating is polled again (the reload route of the old build)
async function until(pg, fn, arg, ms) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { try { if (await pg.evaluate(fn, arg)) return true; } catch (e) { /* navigating */ } await sleep(150); }
  return false;
}
// ready on night k (and in scene, if given); after a press (window.__probeStale set) only a night begun since then counts (window.__nightCount)
const readyNight = ([k, scene, c0]) => { const N = window.__night; return !!(N && N.S.ready && N.NS.night === k && (!scene || N.NS.scene === scene) && (!window.__probeStale || (window.__nightCount || 0) > c0)); };
// the night's fingerprint: everything a fresh page of that hash decides
const fp = () => {
  const N = window.__night, W = window.__walkTest, NS = N.NS, S = N.S, R = W.renderer;
  // not compared: frame timing, the measured pixel-ratio tier and size (S); the device's touch flag, and the audio context and music elements, which
  // a page makes on its first Start tap and a night in the page keeps (after Start the music state is compared)
  const SKIP_S = ['lastT', 'raf', 'dprI', 'slowT', 'w', 'h'], SKIP_NS = ['touch', 'audio', 'music'];
  const prim = (o, skip) => {
    const r = {};
    for (const k of Object.keys(o).sort()) {
      if (skip.includes(k)) continue;
      const v = o[k];
      if (v === null || ['number', 'string', 'boolean', 'undefined'].includes(typeof v)) r[k] = typeof v === 'number' ? +v.toFixed(4) : v;
      else if (Array.isArray(v)) r[k] = v.every((x) => x === null || typeof x !== 'object') ? JSON.stringify(v) : 'array' + v.length;
      else if (typeof v === 'object') r[k] = v.constructor ? v.constructor.name : 'obj';
    }
    return r;
  };
  const scn = {};
  for (const [name, s] of Object.entries({ walk: W.scene, room: W.roomScene, mw: N.mwScene, act: N.actScene, end: N.endScene, press: N.pressScene })) {
    if (!s) continue;
    // one line per object (a set: the order children were added in is not compared), with its path of names, place, turn, scale and visibility
    const lines = [];
    const walk = (o, at) => { const p = o.position, q = o.quaternion, k = at + '/' + o.type + ':' + (o.name || ''); lines.push(k + ' ' + [p.x, p.y, p.z, q.x, q.y, q.z, q.w, o.scale.x].map((v) => v.toFixed(3)).join(',') + (o.visible ? '' : ' hidden') + (o.isInstancedMesh ? ' n' + o.count : '')); for (const c of o.children) walk(c, k); };
    walk(s, '');
    scn[name] = lines.sort().join('\n');
  }
  const dom = [];
  for (const e of document.body.querySelectorAll('*')) {
    if (e.tagName === 'SCRIPT' || e.tagName === 'CANVAS') continue;
    if (e.checkVisibility && !e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    const own = [...e.childNodes].filter((c) => c.nodeType === 3).map((c) => c.data.trim()).join(' ').slice(0, 60);
    dom.push((e.id ? '#' + e.id : e.tagName.toLowerCase()) + '.' + [...e.classList].sort().join('.') + (own ? ' "' + own + '"' : '') + (e.disabled ? ' disabled' : ''));
  }
  let route;
  const rnd = Math.random; let seed = 7;
  Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  try { const keep = NS.routeStyles; route = JSON.stringify(N.mwBuildRoute()); NS.routeStyles = keep; } catch (e) { route = 'error ' + String(e.message || e).slice(0, 80); }
  Math.random = rnd;
  const wf = N.N1.wfNights[Math.min(NS.night, N.N1.wfNights.length) - 1];
  return {
    night: N.N1.night, run: JSON.stringify(N.RUN && { n: N.RUN.n, m: N.RUN.m, s: N.RUN.s, b: N.RUN.b, t: N.RUN.t, lo: N.RUN.lo, sp: N.RUN.sp }),
    board: NS.acts.map((a) => a.id + (a.tryout ? '*' : '') + ':' + a.own).join(','), tryId: NS.tryId,
    notes: [...document.querySelectorAll('#boardActs button')].map((b) => b.className + ':' + b.textContent).join(','),
    lines: N.crew.map((m) => m.cd.id + ':' + m.lineText + '|' + m.doneText + '|' + m.afterText).join(';'),
    quotes: N.quoteFor('dazai') + ' / ' + N.quoteFor('nietzsche'), wf: wf ? wf.join('/') : '', lag: NS.hallH ? NS.hallH.lag : null,
    route, title: document.title, label: document.getElementById('nightLabel').textContent,
    performer: NS.night === N.N1.nights ? !!N.chars.performer : 'n/a',
    S: prim(S, SKIP_S), NS: prim(NS, SKIP_NS), scenes: scn, dom: dom.join('\n'),
  };
};
const mem = () => { const R = window.__walkTest.renderer; return { geo: R.info.memory.geometries, tex: R.info.memory.textures, prog: R.info.programs.length }; };
// the differences between two fingerprints (first few per field)
function diff(a, b) {
  const out = [];
  const cmp = (k, x, y) => {
    if (x && typeof x === 'object') { for (const j of new Set([...Object.keys(x), ...Object.keys(y || {})])) cmp(k + '.' + j, x[j], (y || {})[j]); return; }
    if (k === 'dom' || k.startsWith('scenes.')) { const X = new Set(String(x).split('\n')), Y = new Set(String(y).split('\n')); for (const l of X) if (!Y.has(l)) out.push(k + ' only in-page: ' + l.slice(-160)); for (const l of Y) if (!X.has(l)) out.push(k + ' only fresh: ' + l.slice(-160)); return; }
    if (x !== y) out.push(`${k}: in-page ${JSON.stringify(x)} fresh ${JSON.stringify(y)}`);
  };
  for (const k of Object.keys(a)) cmp(k, a[k], b[k]);
  return out;
}
async function press(pg, sel) { await pg.waitForSelector(sel, { timeout: 60000 }); await pg.click(sel, { noWaitAfter: true }).catch(() => pg.evaluate((s) => document.querySelector(s).click(), sel).catch(() => {})); }
async function startNight(pg) {
  await press(pg, '#start');
  // the paint scene running and the curtain gone (it hides itself after it opened)
  return until(pg, () => window.__night.NS.scene === 'paint' && window.__night.S.running && document.getElementById('curtain').classList.contains('hidden'), null, 60000);
}
// night 1 played through the corridor: paint, the Dazai line, the walk, the board, the fall chosen (as probe_s56_b1)
async function playToCorridor(pg) {
  const click = async (re) => { await pg.waitForFunction((s) => [...document.querySelectorAll('button')].some((b) => new RegExp(s).test(b.innerText) && b.offsetParent), re.source, { timeout: 120000 }); await pg.evaluate((s) => [...document.querySelectorAll('button')].find((b) => new RegExp(s).test(b.innerText) && b.offsetParent).click(), re.source); };
  for (let i = 0; i < 150 && !(await pg.evaluate(() => [...document.querySelectorAll('button')].some((b) => /act board/.test(b.innerText) && b.offsetParent))); i++) { await pg.keyboard.press('Space'); await sleep(800); }
  await click(/act board/);
  for (let i = 0; i < 40 && (await pg.evaluate(() => window.__night.NS.scene)) !== 'boardwall'; i++) { await pg.keyboard.down('KeyW'); await sleep(400); await pg.keyboard.up('KeyW'); }
  await click(/^(The fall)$/);
  await click(/^(Perform it|Do it)$/);
  return until(pg, () => window.__night.NS.scene === 'walk' && window.__night.S.running && window.__night.S.y > 1, null, 120000);
}
(async () => {
  await new Promise((r) => srv.listen(0, r));
  const b = await pw.chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  require('./probe_nav.cjs')(b);
  const base = `http://127.0.0.1:${srv.address().port}/${PAGE}`;
  const ctx = await b.newContext({ viewport: { width: 1280, height: 720 } });
  const pg = await ctx.newPage(), errs = [];
  let loads = 0;
  pg.on('load', () => { loads++; });
  pg.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
  pg.on('console', (m) => { if (m.type() === 'error' && !/favicon|404|AudioContext/.test(m.text())) errs.push('console: ' + m.text().slice(0, 160)); });
  await pg.goto(base);
  await until(pg, readyNight, [1, 'title'], 240000);
  await pg.evaluate(() => { window.__probeMark = 'kept'; });
  const boot0 = await pg.evaluate(() => window.__bootId || null);
  const inPage = {}, mems = {}, times = {};
  // the button press to the next night's first frame (ready, drawn at the title); what the change freed, and buffers it could not put back
  const change = async (sel, k, label, page) => {
    const P = page || pg;
    const c0 = await P.evaluate(() => { window.__probeStale = true; return window.__nightCount || 0; });
    const t0 = Date.now();
    await press(P, sel);
    const ok = await until(P, readyNight, [k, '', c0], 300000);
    times[label] = Date.now() - t0;
    console.log(`TIME ${label} ms ${times[label]}`);
    await until(P, readyNight, [k, 'title', c0], 60000);
    const fd = await P.evaluate(() => ({ freed: window.__nightFreed, dirty: window.__nightDirty })).catch(() => ({}));
    if (fd.dirty !== undefined) { console.log(`    ${label}: freed ${fd.freed}, buffers not put back ${JSON.stringify(fd.dirty)}`); report(!fd.dirty.length, `${label}: every buffer the night rewrote is put back`, fd.dirty.slice(0, 8)); }
    return ok;
  };
  const kept = async () => pg.evaluate(() => ({ mark: window.__probeMark || null, boot: window.__bootId || null })).catch(() => ({ mark: null, boot: null }));
  inPage[1] = { fp: await pg.evaluate(fp), hash: '' };
  mems[1] = await pg.evaluate(mem);
  // night 1: played to the corridor walk, then the end card
  const s1 = await startNight(pg);
  const c1 = s1 && await playToCorridor(pg).catch(() => false);
  report(!!c1, 'night 1 played through the board to the corridor walk', { started: s1 });
  await pg.evaluate(() => window.__night.endCard());
  for (let k = 1; k < 7; k++) {
    const ok = await change('#nextNight', k + 1, `night${k}->${k + 1}`);
    const kp = await kept();
    report(ok && kp.mark === 'kept' && kp.boot === boot0 && loads === 1, `Go on to night ${k + 1}: the same page (no load, boot id and mark kept)`, { ok, loads, mark: kp.mark, boot: kp.boot === boot0 });
    if (!ok) break;
    const n = k + 1;
    inPage[n] = { fp: await pg.evaluate(fp), hash: await pg.evaluate(() => location.hash) };
    mems[n] = await pg.evaluate(mem);
    console.log(`    night ${n} start: memory ${JSON.stringify(mems[n])} hash ${inPage[n].hash}`);
    // after Start: the night plays (the loop runs, frames drawn)
    const f0 = await pg.evaluate(() => window.__walkTest.renderer.info.render.frame);
    const st = await startNight(pg);
    const ran = st && await until(pg, (f) => window.__walkTest.renderer.info.render.frame > f + 20, f0, 60000);
    inPage[n].after = await pg.evaluate(() => { const N = window.__night; return { scene: N.NS.scene, running: N.S.running, music: N.NS.music ? N.NS.music.key + ':' + N.NS.music.trail.join(' ') : null, curtain: document.getElementById('curtain').className, prompt: document.getElementById('prompt').textContent }; });
    report(!!ran, `night ${n}: Start plays (loop runs, frames drawn)`, { st, ran, after: inPage[n].after });
    // night 2: into the Mirror World for a while (route, figures, constructs) before the end card
    if (n === 2) {
      await pg.evaluate(() => { const N = window.__night, NS = N.NS; NS.act = 'fall'; NS.actInfo = { scene: 'results', perfects: 1, goods: 2, misses: 1, actLaughs: 40, mask: 1 }; NS.hurt = { falls: 1, total: 0, rows: [], best: '', bestN: 0 }; N.enterMW(); });
      const mw = await until(pg, () => window.__night.NS.mw && window.__night.NS.mw.t > 1.5, null, 60000);
      report(!!mw, 'night 2: the Mirror World entered and played 1.5 s of game time before the end card', { mw });
    }
    await pg.evaluate(() => window.__night.endCard());
  }
  // 3: Try the last night again
  const okR = await change('#retryNight', 7, 'retry7');
  const kpR = await kept();
  report(okR && kpR.mark === 'kept' && loads === 1, 'Try the last night again: the same page', { okR, loads, mark: kpR.mark });
  const retry = { fp: await pg.evaluate(fp) }, memR = await pg.evaluate(mem);
  const dR = diff(retry.fp, inPage[7] ? inPage[7].fp : {});
  report(okR && !dR.length, 'Try the last night again equals the night-7 entry state', dR.slice(0, 12));
  await startNight(pg);
  await pg.evaluate(() => window.__night.endCard());
  // 2: Start again from night 1
  const okS = await change('#again1', 1, 'restart');
  const kpS = await kept();
  report(okS && kpS.mark === 'kept' && loads === 1, 'Start again from night 1: the same page', { okS, loads, mark: kpS.mark });
  const restart = { fp: await pg.evaluate(fp), hash: await pg.evaluate(() => location.hash) }, memS = await pg.evaluate(mem);
  const stored = await pg.evaluate(() => { try { return sessionStorage.getItem('clownMirrorRun'); } catch (e) { return 'error'; } });
  report(!restart.hash && !stored, 'Start again clears the run (no hash, nothing stored)', { hash: restart.hash, stored });
  // 6: memory flat
  const m = (k) => JSON.stringify(mems[k]);
  const flat = [3, 4, 5, 6].every((k) => mems[k] && m(k) === m(2));
  report(flat, 'memory flat: geometries, textures, programs equal at each night start, nights 2-6', mems);
  report(!!mems[7] && JSON.stringify(memR) === m(7) && JSON.stringify(memS) === m(7), 'memory flat: night 7 again and night 1 again equal night 7 (the Performer loaded once)', { n7: mems[7], retry: memR, restart: memS });
  // 1: each night equals a fresh page of its hash, at the title
  const fresh = await ctx.newPage();
  fresh.on('pageerror', (e) => errs.push('fresh: ' + String(e).slice(0, 200)));
  const freshFp = async (hash, k) => {
    await fresh.goto('about:blank');
    await fresh.goto(base + hash); if (hash) await fresh.reload();
    return (await until(fresh, readyNight, [k, 'title'], 240000)) ? fresh.evaluate(fp) : null;
  };
  // 4 and 8 in a second page (a context restore re-uploads lazily, so its counts are not those of the memory run): night 3 opened fresh and played,
  // the context lost and restored at its end card, Go on; then the tab hidden during the change from night 4 to 5
  {
    const p2 = await ctx.newPage();
    p2.on('pageerror', (e) => errs.push('p2: ' + String(e).slice(0, 200)));
    await p2.goto(base + '#n=3&m=1&s=4&b=&t=sweep&lo=0&sp=photo'); await p2.reload();
    await until(p2, readyNight, [3, 'title'], 240000);
    await startNight(p2);
    await p2.evaluate(() => window.__night.endCard());
    const lr = await p2.evaluate(async () => { const gl = window.__walkTest.renderer.getContext(), x = gl.getExtension('WEBGL_lose_context'); if (!x) return 'no extension'; x.loseContext(); await new Promise((r) => setTimeout(r, 300)); const lost = window.__night.S.lost; x.restoreContext(); await new Promise((r) => setTimeout(r, 500)); return { lost, after: window.__night.S.lost }; });
    const ok4 = await change('#nextNight', 4, 'ctx night3->4', p2);
    const h4 = await p2.evaluate(() => location.hash), f4 = await p2.evaluate(fp);
    const fr0 = await p2.evaluate(() => window.__walkTest.renderer.info.render.frame);
    const ran4 = (await startNight(p2)) && await until(p2, (f) => window.__walkTest.renderer.info.render.frame > f + 20, fr0, 60000);
    const g4 = await freshFp(h4, 4), d4 = g4 ? diff(f4, g4) : ['no fresh page'];
    report(ok4 && lr && lr.lost === true && lr.after === false && ran4 && !d4.length, 'graphics context lost and restored at night 3 end card: night 4 begins in the page, equals a fresh page of its hash and plays', { lr, ok4, ran4, d: d4.slice(0, 8) });
    await p2.evaluate(() => window.__night.endCard());
    await p2.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
    const ok5 = await change('#nextNight', 5, 'hidden night4->5', p2);
    const hid = await p2.evaluate(() => ({ raf: window.__night.S.raf, running: window.__night.S.running }));
    await p2.evaluate(() => { delete document.hidden; delete document.visibilityState; document.dispatchEvent(new Event('visibilitychange')); });
    const h5 = await p2.evaluate(() => location.hash), f5 = await p2.evaluate(fp);
    const fr1 = await p2.evaluate(() => window.__walkTest.renderer.info.render.frame);
    const ran5 = (await startNight(p2)) && await until(p2, (f) => window.__walkTest.renderer.info.render.frame > f + 20, fr1, 60000);
    const g5 = await freshFp(h5, 5), d5 = g5 ? diff(f5, g5) : ['no fresh page'];
    report(ok5 && !hid.raf && !hid.running && ran5 && !d5.length, 'tab hidden during the change from night 4 to 5: no loop while hidden, night 5 equals a fresh page of its hash and plays when shown', { ok5, hid, ran5, d: d5.slice(0, 8) });
    await p2.close();
  }
  for (let k = 1; k <= 7; k++) {
    if (!inPage[k]) { report(false, `night ${k} equals a fresh page of its hash`, 'night not reached'); continue; }
    const f0 = await freshFp(inPage[k].hash, k), ok = !!f0, f = f0 || {};
    const d = diff(inPage[k].fp, f);
    report(ok && !d.length, `night ${k} (in the same page) equals a fresh page of its hash ${inPage[k].hash || '(none)'}: night, run, board, lines, quotes, route, state, scene, DOM`, d.slice(0, 12));
    if (k === 1) {
      const d1 = diff(restart.fp, f);
      report(ok && !d1.length, 'Start again from night 1 equals a fresh night 1', d1.slice(0, 12));
    }
    if (k === 2 || k === 7) {
      await startNight(fresh);
      const a = await fresh.evaluate(() => { const N = window.__night; return { scene: N.NS.scene, running: N.S.running, music: N.NS.music ? N.NS.music.key + ':' + N.NS.music.trail.join(' ') : null, curtain: document.getElementById('curtain').className, prompt: document.getElementById('prompt').textContent }; });
      const da = diff(inPage[k].after || {}, a);
      report(!da.length, `night ${k} after Start equals a fresh page after Start`, da.slice(0, 8));
    }
  }
  await fresh.close();
  // 5: a run stored in sessionStorage by the last build (the hash dropped) still loads
  {
    const c2 = await b.newContext({ viewport: { width: 1280, height: 720 } });
    await c2.addInitScript(() => { try { if (!sessionStorage.getItem('clownMirrorRun')) sessionStorage.setItem('clownMirrorRun', 'n=3&m=2&s=5&b=sweep&t=sweep.scale&lo=1&sp=photo'); } catch (e) { /* no storage */ } });
    const p2 = await c2.newPage();
    p2.on('pageerror', (e) => errs.push('stored: ' + String(e).slice(0, 200)));
    await p2.goto(base);
    const ok = await until(p2, readyNight, [3, ''], 240000);
    const r = await p2.evaluate(() => { const N = window.__night.NS; return { night: N.night, mask: N.mask, shards: N.shards, bought: N.bought.join('.'), lo: N.lightOuts }; }).catch(() => null);
    report(ok && r && r.mask === 2 && r.shards === 5 && r.bought === 'sweep' && r.lo === 1, 'a run stored by the last build (sessionStorage, no hash) loads night 3 with its Mask, shards, bought acts and Light', r);
    await c2.close();
  }
  report(errs.length === 0, 'no page errors', errs.slice(0, 6));
  console.log(`RESULT s56 b2 ${pass} of ${all} pass`);
  await b.close(); srv.close();
  process.exit(pass === all ? 0 : 1);
})().catch((x) => { console.log('FAIL probe error | ' + String(x && x.stack || x).slice(0, 400)); process.exit(1); });
