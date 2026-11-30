// Session 58 batch 2 probe (owner 30 Nov 07:28, phone screenshots: "what the fuck is with the colour of the 5 and stage hand?", "mirror(dash) don't
// work"). Runs on CI (tools/probe_ci.sh), software GL: logic and state, no timings. Faults F64-F66 (FAULTS.md).
// F64 the true ending reached the way play reaches it (a lost Mirror on night 7, the mirror shop, the end card, "Quit the job."): at the thanks
//     the figures' shader has gloom, grade and paper 0 (probe_s58_b1 jumped past the shop, where the gloom is set to 1). Same for the old ending.
// F65 every mesh in the game's scenes and cast whose material samples a texture by uv (a uMap or map uniform) has a uv attribute, every LOD level
//     included (the crew's far bodies had none: one texel's colour over the whole body past N1.lodFar), and each far body uses the near body's bones
//     (the tool had clamped the joint indices to 0 and 1: the far body stood unposed while the face followed the clip, the rigger's hair off his head).
// F66 the shop's "Dash (Mirror)": with it bought, the Mirror has a dash (Shift, and a DASH pad on touch) that carries him N1.dash.dist; not bought,
//     no pad and Shift does nothing. Also the pad the owner may have meant: the Drop pad moves him N1.fall.dist.
// MUT=nogloom, MUT=nodash put each fault back (must fail). Ends with RESULT s58 b2 n of m pass.
const path = require('path'), http = require('http'), fs = require('fs');
const pw = require(path.join(__dirname, '..', 'node_modules', 'playwright-core'));
const ROOT = __dirname, PAGE = 'night1.html';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.wasm': 'application/wasm', '.ktx2': 'image/ktx2' };
const MUTS = {
  nogloom: [['  // F64: the endings set their own gloom\n  setGloom(0);\n  const c = chars.clown, E = NS.end = { t: 0, step: \'tblack\'', '  const c = chars.clown, E = NS.end = { t: 0, step: \'tblack\'']],
  nodash: [["    if (bound('dash', e.code)) { dash(); return true; }\n", '']],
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
const report = (ok, name, info) => { all++; if (ok) pass++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name} | ${JSON.stringify(info).slice(0, 700)}`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function open(b, hash, vp, touch) {
  const ctx = await b.newContext({ viewport: vp, hasTouch: !!touch, isMobile: !!touch });
  const pg = await ctx.newPage(), errs = [];
  pg.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
  await pg.goto(`http://127.0.0.1:${srv.address().port}/${PAGE}${hash}`); if (hash) await pg.reload();
  await pg.waitForFunction(() => window.__night && window.__night.S.ready, null, { timeout: 240000 });
  await pg.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.innerText === 'Start' && x.offsetParent); if (b) b.click(); });
  await pg.waitForFunction(() => document.getElementById('curtain').classList.contains('hidden'), null, { timeout: 60000 });
  return { ctx, pg, errs };
}
// enter the Mirror with the act's Laughs, the way the bot sweep does (probe_s52_toll.cjs)
const enter = (laughs) => {
  const N = window.__night, NS = N.NS;
  NS.act = 'fall'; NS.actInfo = { scene: 'results', perfects: 3, goods: 0, misses: 0, actLaughs: laughs, mask: 1 };
  NS.hurt = { falls: 0, total: 0, rows: [], best: '', bestN: 0 }; NS.routeOrder = null; NS.laughs = laughs; NS.mwPaged = 2;
  N.enterMW();
};
// the cards between a lost Mirror and the end card, pressed as a player would; returns the ids pressed
async function toEndCard(pg, last) {
  const pressed = [], t0 = Date.now();
  while (Date.now() - t0 < 120000) {
    const id = await pg.evaluate((want) => {
      for (const k of [want, 'smallGo', 'endNight', 'nOut', 'goOut']) { const b = document.getElementById(k); if (b && b.offsetParent && !b.disabled) { b.click(); return k; } }
      const c = window.__night.NS.card, b = c && c.querySelector('button:not([disabled])');
      if (b && b.offsetParent && !['again1', 'retryNight', 'nextNight'].includes(b.id)) { b.click(); return b.id || b.textContent.slice(0, 20); }
      return '';
    }, last);
    if (id) pressed.push(id);
    if (id === last) return pressed;
    await sleep(250);
  }
  return pressed;
}
const tone = () => { const N = window.__night, E = N.NS.end || {}, F = (N.endObj.trueFig || [])[0], u = F && F.meshes ? F.meshes[0].material.uniforms : null; return { step: E.step, gloomS: N.S.gloom, gloom: u ? u.uGloomAmt.value : -1, grade: u ? u.uGradeAmt.value : -1, paper: u ? u.uPaper.value : -1, restart: !!document.getElementById('again1') }; };
(async () => {
  await new Promise((r) => srv.listen(0, r));
  const b = await pw.chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  require('./probe_nav.cjs')(b);
  const errs = [];
  // ---------- F64: the endings by the real path
  for (const [tag, btn] of [['true ending', 'quitJob'], ['old ending', 'retryNight']]) {
    if (tag === 'old ending') continue;
    const { ctx, pg, errs: e } = await open(b, '#n=7&m=2&s=3&b=&t=&lo=0&sp=', { width: 1280, height: 720 });
    try {
      await pg.evaluate(enter, 40);
      await pg.evaluate(() => window.__night.endMW('lose'));
      const pressed = await toEndCard(pg, btn);
      const atCard = await pg.evaluate(() => window.__night.S.gloom);
      let seen = null, t0 = Date.now();
      while (Date.now() - t0 < 300000) { const s = await pg.evaluate(tone); if (s.step === 'tthank') { seen = s; break; } if (s.restart) break; await sleep(200); }
      report(pressed[pressed.length - 1] === btn, `F64 ${tag}: reached through the cards a lost night 7 shows`, { pressed, gloomAtCard: atCard });
      report(!!seen && seen.gloom === 0 && seen.grade === 0 && seen.paper === 0, `F64 ${tag}: at the thanks the figures' shader has gloom, grade and paper 0`, seen);
      if (seen) { const j = (await pg.screenshot({ type: 'jpeg', quality: 82 })).toString('base64'); console.log(`BEGIN FILE s58-b2-true-realpath${MUT ? '-' + MUT : ''}.jpg ${Buffer.from(j, 'base64').length}`); console.log(j.replace(/(.{1000})/g, '$1\n')); console.log('END FILE'); }
    } catch (x) { report(false, `F64 ${tag} run`, String(x).slice(0, 200)); }
    errs.push(...e); await ctx.close();
  }
  // ---------- F65: uv on everything that samples a texture by uv
  {
    const { ctx, pg, errs: e } = await open(b, '#n=2&m=1&s=0&b=&t=&lo=0&sp=', { width: 1280, height: 720 });
    try {
      const r = await pg.evaluate(() => {
        const N = window.__night, bad = [], seen = new Set(); let n = 0, lods = 0;
        const visit = (o, where) => o.traverse((m) => {
          if (m.isLOD) lods++;
          if (!m.isMesh && !m.isPoints) return; if (seen.has(m)) return; seen.add(m); n++;
          const mats = Array.isArray(m.material) ? m.material : [m.material];
          for (const mat of mats) { const u = mat.uniforms || {}, tex = (u.uMap && u.uMap.value) || (u.map && u.map.value) || mat.map; if (tex && !m.geometry.attributes.uv) bad.push(`${where}: ${m.name || m.type} tris ${m.geometry.index ? m.geometry.index.count / 3 : 0}`); }
        });
        for (const [k, s] of Object.entries(N.scenes)) visit(s, 'scene ' + k);
        for (const [k, o] of Object.entries(N.cast)) visit(o, 'cast ' + k);
        for (const [k, c] of Object.entries(N.chars)) if (c && c.root) visit(c.root, 'char ' + k);
        // each far body is bound to the same bones as its near body (the highest joint index used is the same)
        const jmax = (m) => { const a = m.geometry.attributes.skinIndex.array; let x = 0; for (let i = 0; i < a.length; i++) if (a[i] > x) x = a[i]; return x; }, joints = {};
        for (const [k, o] of Object.entries(N.cast)) o.traverse((m) => { if (!m.isLOD) return; const sk = [[], []]; m.levels.forEach((L, i) => L.object.traverse((q) => { if (q.isSkinnedMesh && q.geometry.index.count > 3000) sk[i].push(q); })); joints[k] = [jmax(sk[0][0]), jmax(sk[1][0])]; });
        return { n, lods, bad, joints };
      });
      report(Object.keys(r.joints).length >= 5 && Object.values(r.joints).every(([a, b]) => a === b && a > 10), 'F65: each far body is bound to the same bones as its near body', r.joints);
      report(r.n > 50 && r.lods >= 5 && r.bad.length === 0, 'F65: every textured mesh in the scenes and cast has a uv attribute, each LOD level included', { meshes: r.n, lods: r.lods, bad: r.bad.slice(0, 8), badN: r.bad.length });
      // pictures (owner 07:33 "rigger hair is also lost"): the five crew in a row, the far bodies forced, then the near ones, same camera
      for (const lvl of ['far', 'near']) {
        const url = await pg.evaluate((lvl) => {
          const N = window.__night, R = window.__walkTest.renderer, ids = N.N1.crew.map((c) => c.id).filter((id) => N.cast[id]);
          N.S.running = false;
          const sc = window.__row || (window.__row = new N.scenes.walk.constructor()), cam = window.__rowCam || (window.__rowCam = N.mwCam.clone());
          ids.forEach((id, i) => { const o = N.cast[id]; sc.add(o); o.visible = true; o.position.set((i - (ids.length - 1) / 2) * 1.5, 0, 0); o.rotation.set(0, 0, 0); o.traverse((m) => { m.visible = true; if (m.isLOD) { m.autoUpdate = true; m.levels[1].distance = lvl === 'far' ? 0 : 1e9; } m.updateMatrix(); }); });
          cam.fov = 32; cam.aspect = R.domElement.width / R.domElement.height; cam.updateProjectionMatrix(); cam.position.set(0, 1.0, 7.5); cam.up.set(0, 1, 0); cam.lookAt(0, 0.95, 0); cam.updateMatrixWorld();
          sc.updateMatrixWorld(true);
          R.setRenderTarget(null); R.setClearColor(0x2a2422, 1); R.clear(); R.render(sc, cam);
          return R.domElement.toDataURL('image/jpeg', 0.85);
        }, lvl);
        const j = url.split(',')[1]; console.log(`BEGIN FILE s58-b2-crew-${lvl}.jpg ${Buffer.from(j, 'base64').length}`); console.log(j.replace(/(.{1000})/g, '$1\n')); console.log('END FILE');
      }
    } catch (x) { report(false, 'F65 run', String(x).slice(0, 200)); }
    errs.push(...e); await ctx.close();
  }
  // ---------- F66: the dash he bought, and the Drop pad
  for (const [tag, hash, touch, vp] of [['keys, dash bought', '#n=3&m=2&s=0&b=dash&t=sweep&lo=0&sp=', false, { width: 1280, height: 720 }], ['touch, dash bought', '#n=3&m=2&s=0&b=dash&t=sweep&lo=0&sp=', true, { width: 844, height: 390 }], ['keys, not bought', '#n=3&m=2&s=0&b=&t=sweep&lo=0&sp=', false, { width: 1280, height: 720 }]]) {
    const { ctx, pg, errs: e } = await open(b, hash, vp, touch);
    try {
      if (touch) await pg.evaluate(() => { window.__night.NS.touch = true; });
      await pg.evaluate(enter, 60);
      await pg.waitForFunction(() => { const M = window.__night.NS.mw; return M && !M.cutting && window.__night.S.mode === 'mw'; }, null, { timeout: 60000 });
      const own = !tag.includes('not');
      const go = async (how) => {
        const p0 = await pg.evaluate(() => { const M = window.__night.NS.mw; window.__night.input.kx = 0; window.__night.input.ky = 0; window.__home = window.__home || [M.x, M.z, M.yaw]; [M.x, M.z, M.yaw] = window.__home; M.fall = null; M.dash = null; M.dashCd = 0; return [M.x, M.z, M.laughs]; });
        if (how === 'Shift') { await pg.keyboard.down('ShiftLeft'); await pg.keyboard.up('ShiftLeft'); }
        else await pg.evaluate((id) => { const el = document.getElementById(id); if (el && el.offsetParent) el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); }, how);
        await pg.waitForFunction((t) => { const M = window.__night.NS.mw; window.__t0 = window.__t0 ?? M.t; if (M.t - window.__t0 >= t) { window.__t0 = undefined; return true; } return false; }, 0.8, { timeout: 120000 });
        return pg.evaluate((p) => { const M = window.__night.NS.mw; return { moved: +Math.hypot(M.x - p[0], M.z - p[1]).toFixed(2), cost: +(p[2] - M.laughs).toFixed(1) }; }, p0);
      };
      const cfg = await pg.evaluate(() => ({ dash: window.__night.N1.dash || null, fall: window.__night.N1.fall, pad: (() => { const p = document.getElementById('padDash'); return !!p && !!p.offsetParent; })() }));
      if (touch) {
        report(cfg.pad, `F66 ${tag}: a DASH pad shows`, cfg.pad);
        const d = await go('padDash'); report(!!cfg.dash && d.moved >= cfg.dash.dist * 0.85, `F66 ${tag}: the DASH pad carries him the dash's length`, { d, want: cfg.dash && cfg.dash.dist });
        const f = await go('padFall'); report(f.moved >= cfg.fall.dist * 0.85 && f.moved < (cfg.dash ? cfg.dash.dist * 0.85 : 99), `F66 ${tag}: the Drop pad moves him the drop's length`, { f, want: cfg.fall.dist });
      } else if (own) {
        const d = await go('Shift'); report(!!cfg.dash && d.moved >= cfg.dash.dist * 0.85, `F66 ${tag}: Shift carries him the dash's length`, { d, want: cfg.dash && cfg.dash.dist });
        const d2 = await pg.evaluate(() => { const M = window.__night.NS.mw; [M.x, M.z, M.yaw] = window.__home; window.dispatchEvent(new KeyboardEvent('keydown', { code: 'ShiftLeft', bubbles: true })); window.dispatchEvent(new KeyboardEvent('keyup', { code: 'ShiftLeft', bubbles: true })); return { again: !!M.dash, cd: M.dashCd }; });
        report(!d2.again || d2.cd > 0, `F66 ${tag}: the dash has its wait before the next`, d2);
      } else {
        const d = await go('Shift'); report(d.moved < 0.3 && !cfg.pad, `F66 ${tag}: no dash and no pad`, { d, pad: cfg.pad });
      }
    } catch (x) { report(false, `F66 ${tag} run`, String(x).slice(0, 200)); }
    errs.push(...e); await ctx.close();
  }
  report(errs.length === 0, 'no page errors', errs.slice(0, 3));
  console.log(`RESULT s58 b2 ${pass} of ${all} pass${MUT ? ' (MUT=' + MUT + ')' : ''}`);
  await b.close(); srv.close();
  process.exit(pass === all ? 0 : 1);
})().catch((x) => { console.log('FAIL probe error | ' + String(x && x.stack || x).slice(0, 400)); process.exit(1); });
