// Session 63 batch 2 probe and sample pictures (owner 1 Dec 07:16 "do pie"; panel P3 C2 + K1): the pie on his right hand, a SAMPLE behind N1.pieInHand
// (off in the build; this probe opens the page with ?pie). Phone 390x844 and desktop 1280x720, software GL (pictures and counts, no timing).
// Per screen: he takes the pies from the props girl (the real button), then in the corridor and standing in the ring's light the pie is measured:
// drawn pixels (the frame with the pie against the same frame without it, dt 0, noise between two equal frames left out), its box on the screen,
// level (its up axis against the world's), its distance from his hand bone, its world scale. Then the Mirror World begins: the pie is hidden.
// The corridor picture is taken at the open spot of the wings shot where most of the pie shows (a grid of test-side placements; beside the props girl
// she stands in front of his hand). Two sizes are measured and pictured, 1 and 1.5 (MEASURE lines: the owner picks; no pass or fail on the ring's pixels).
// Without ?pie nothing is built. Pictures leave in the log between BEGIN FILE and END FILE (base64 jpeg). Ends with RESULT s63 pie n of m pass.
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
const shots = [];
async function toCorridor(pg) {
  await pg.waitForFunction(() => !!window.__night, null, { timeout: 180000 });
  const click = async (re) => { await pg.waitForFunction((s) => [...document.querySelectorAll('button')].some((b) => new RegExp(s).test(b.innerText) && b.offsetParent), re.source, { timeout: 120000 }); await pg.evaluate((s) => [...document.querySelectorAll('button')].find((b) => new RegExp(s).test(b.innerText) && b.offsetParent).click(), re.source); };
  for (let i = 0; i < 60 && (await pg.evaluate(() => window.__night.NS.scene)) !== 'paint'; i++) { await pg.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.innerText === 'Start' && x.offsetParent); if (b) b.click(); }); await pg.waitForTimeout(2000); }
  for (let i = 0; i < 150 && !(await pg.evaluate(() => [...document.querySelectorAll('button')].some((b) => /act board/.test(b.innerText) && b.offsetParent))); i++) { await pg.keyboard.press('Space'); await pg.waitForTimeout(800); }
  await click(/act board/);
  for (let i = 0; i < 40 && (await pg.evaluate(() => window.__night.NS.scene)) !== 'boardwall'; i++) { await pg.keyboard.down('KeyW'); await pg.waitForTimeout(400); await pg.keyboard.up('KeyW'); }
  await click(/^The fall$/);
  await click(/^(Perform it|Do it)$/);
  await pg.waitForFunction(() => window.__night.NS.scene === 'walk' && window.__night.S.running, null, { timeout: 120000 });
}
// the pie as drawn in the current frame (see the header)
const measure = (pg) => pg.evaluate(() => {
  const N = window.__night, H = N.pieHand, c = document.getElementById('gl'), gl = c.getContext('webgl2') || c.getContext('webgl');
  if (!H.root || !gl) return { built: !!H.root, gl: !!gl };
  const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, r = c.getBoundingClientRect(), k = r.width / w;
  const grab = () => { N.stepFrame(0); const d = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, d); return d; };
  const was = H.root.visible, a = grab(); H.root.visible = false; const b = grab(); H.root.visible = was; const a2 = grab();
  // the clown himself, the same way (is he in the picture, and where)
  const cr = N.chars.clown.root, cv = cr.visible; cr.visible = false; const d = grab(); cr.visible = cv; grab();
  let cn = 0, cx0 = w, cx1 = -1, cy0 = h, cy1 = -1;
  // why a shown pie may change no pixel: its pixels with the depth test off (anything in front of it), and with his body not drawn (his body in front of it)
  const cnt = (p, q) => { let k = 0; for (let i = 0; i < p.length; i += 4) if (far(p, q, i) > 24) k++; return k; };
  const mats = H.root.children.map((o) => o.material); for (const m of mats) m.depthTest = false;
  const nd1 = grab(); H.root.visible = false; const nd0 = grab(); H.root.visible = was; for (const m of mats) m.depthTest = true;
  const sk = []; cr.traverse((o) => { if (o.isSkinnedMesh && o.visible) sk.push(o); }); for (const o of sk) o.visible = false;
  const nb1 = grab(); H.root.visible = false; const nb0 = grab(); H.root.visible = was; for (const o of sk) o.visible = true; grab();
  const far = (p, q, i) => Math.max(Math.abs(p[i] - q[i]), Math.abs(p[i + 1] - q[i + 1]), Math.abs(p[i + 2] - q[i + 2]));
  let n = 0, noise = 0, x0 = w, x1 = -1, y0 = h, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; if (far(a, a2, i) > 24) { noise++; continue; } if (far(a, d, i) > 24) { cn++; if (x < cx0) cx0 = x; if (x > cx1) cx1 = x; if (y < cy0) cy0 = y; if (y > cy1) cy1 = y; } if (far(a, b, i) > 24) { n++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
  const e = H.root.matrixWorld.elements, sc = Math.hypot(e[0], e[1], e[2]), up = e[5] / Math.hypot(e[4], e[5], e[6]), hb = H.bone.matrixWorld.elements;
  return { built: true, shown: H.on && H.root.visible, mode: N.S.mode, px: n, noise, buf: [w, h], scene: N.NS.scene, shot: N.S.shot, room: !!N.S.room, noDepthPx: cnt(nd1, nd0), noBodyPx: cnt(nb1, nb0), yaw: +(cr.rotation.y * 180 / Math.PI).toFixed(0), clown: { px: cn, box: cn ? [cx0, h - 1 - cy1, cx1 - cx0 + 1, cy1 - cy0 + 1] : null, at: [+N.S.x.toFixed(2), +N.S.y.toFixed(2)], inScene: !!cr.parent, pieLayers: H.root.children[0].layers.mask, bodyLayers: N.chars.clown.body.layers.mask, y: +H.root.matrixWorld.elements[13].toFixed(2) },
    box: n ? [Math.round(r.left + x0 * k), Math.round(r.top + (h - 1 - y1) * k), Math.round((x1 - x0 + 1) * k), Math.round((y1 - y0 + 1) * k)] : null, pic: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)],
    w: +H.w.toFixed(2), rig: H.rig, handY: +hb[13].toFixed(2), shoulderY: H.ua ? +H.ua.matrixWorld.elements[13].toFixed(2) : null,
    up: +up.toFixed(4), scale: +sc.toFixed(3), fromHand: +Math.hypot(e[12] - hb[12], e[13] - hb[13], e[14] - hb[14]).toFixed(3) };
});
async function picture(pg, name, m, vp) {
  shots.push([name + '.jpg', (await pg.screenshot({ type: 'jpeg', quality: 88, timeout: 150000 })).toString('base64')]);
  if (!m.box) return;
  const s = Math.max(96, m.box[2] * 3, m.box[3] * 3), cx = m.box[0] + m.box[2] / 2, cy = m.box[1] + m.box[3] / 2;
  const x = Math.max(0, Math.min(vp.width - s, cx - s / 2)), y = Math.max(0, Math.min(vp.height - s, cy - s / 2));
  shots.push([name + '_close.jpg', (await pg.screenshot({ type: 'jpeg', quality: 92, timeout: 150000, clip: { x, y, width: Math.min(s, vp.width), height: Math.min(s, vp.height) } })).toString('base64')]);
}
const judge = (tag, m, size, hard) => {
  console.log(`MEASURE ${tag} size ${size}: pie ${m.px} px, box ${m.box ? m.box[2] + 'x' + m.box[3] : 'none'}; with nothing in front ${m.noDepthPx} px; clown ${m.clown.px} px, ${m.clown.box ? m.clown.box[2] + 'x' + m.clown.box[3] : 'none'}; picture ${m.buf[0]}x${m.buf[1]}; shot ${m.shot}, at ${m.clown.at}`);
  report(m.built && m.shown, `${tag} size ${size}: the pie is shown`, { built: m.built, shown: m.shown, mode: m.mode });
  if (hard) report(m.px >= 30, `${tag} size ${size}: the pie is drawn (at least 30 pixels of the picture change with it)`, { px: m.px, box: m.box, noise: m.noise });
  if (hard) report(!!m.box && m.box[0] >= m.pic[0] && m.box[1] >= m.pic[1] && m.box[0] + m.box[2] <= m.pic[0] + m.pic[2] && m.box[1] + m.box[3] <= m.pic[1] + m.pic[3], `${tag} size ${size}: it is inside the picture`, { box: m.box, pic: m.pic });
  report(m.up >= 0.999 && Math.abs(m.scale - size) <= 0.02 * size && m.fromHand <= 0.2, `${tag} size ${size}: level, the set size, on his hand (within 0.2 m of the hand bone)`, { up: m.up, scale: m.scale, fromHand: m.fromHand });
  if (hard) report(m.rig && m.w >= 0.99 && m.handY >= m.shoulderY - 0.05, `${tag}: carried raised, his hand at shoulder height or above (owner 1 Dec 08:09)`, { rig: m.rig, w: m.w, handY: m.handY, shoulderY: m.shoulderY });
};
const SIZES = [1, 1.5];
const setSize = (pg, k) => pg.evaluate((k) => { const H = window.__night.pieHand; H.root.scale.setScalar(H.s * k); }, k);
// the wings spot where most of the pie shows: a grid of placements, each scored by the pie's drawn pixels (two frames, pie on and off)
const bestSpot = (pg) => pg.evaluate(() => {
  const N = window.__night, H = N.pieHand, S = N.S, c = document.getElementById('gl'), gl = c.getContext('webgl2') || c.getContext('webgl'), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
  const grab = () => { N.stepFrame(0); const d = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, d); return d; };
  N.NS.verbs.fall = true; N.NS.wfStopped = 1; N.NS.wfHold = 0;
  let best = null; const tried = [];
  for (const y of [9.6, 10.2, 10.8]) for (const x of [-1.2, -0.4, 0.4, 1.2, 2.0]) {
    S.x = x; S.y = y; N.stepFrame(0); N.stepFrame(0);
    if (S.shot !== 'wings' || Math.abs(S.x - x) > 0.05 || Math.abs(S.y - y) > 0.05) { tried.push([x, y, S.shot, -1]); continue; }
    const a = grab(); H.root.visible = false; const b = grab(); H.root.visible = true;
    let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2])) > 24) n++;
    tried.push([x, y, S.shot, n]); if (!best || n > best[2]) best = [x, y, n];
  }
  if (best) { S.x = best[0]; S.y = best[1]; N.stepFrame(0); N.stepFrame(0); }
  return { best, tried };
});
(async () => {
  await new Promise((r) => srv.listen(0, r));
  const b = await pw.chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  require('./probe_nav.cjs')(b);
  const url = (q) => `http://127.0.0.1:${srv.address().port}/${PAGE}${q}`;
  const errs = [];
  for (const [tag, vp, mobile] of [['phone', { width: 390, height: 844 }, true], ['desktop', { width: 1280, height: 720 }, false]]) {
    const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile });
    const pg = await ctx.newPage(); pg.on('pageerror', (e) => errs.push(tag + ': ' + String(e)));
    try {
      await pg.goto(url('?pie'));
      await toCorridor(pg);
      const before = await pg.evaluate(() => { const H = window.__night.pieHand; return { built: !!H.root, visible: !!(H.root && H.root.visible) }; });
      report(before.built && !before.visible, `${tag}: built at load, hidden before he takes the pies`, before);
      // the real button by the props girl (held there until it shows), then his sniff ends
      await pg.waitForFunction(() => { const N = window.__night, v = document.getElementById('verb'); if (!N.NS.anim) { N.S.x = 1.0; N.S.y = 9.0; } return v.offsetParent && /Take the pies/.test(v.textContent); }, null, { timeout: 90000, polling: 250 }).catch(() => {});
      await pg.click('#verb', { timeout: 20000 }).catch(() => {});
      await pg.waitForFunction(() => window.__night.NS.verbs.take && !window.__night.NS.anim, null, { timeout: 90000 }).catch(() => {});
      const took = await pg.evaluate(() => ({ take: window.__night.NS.verbs.take, pies: window.__night.NS.pies }));
      report(took.take && took.pies > 0, `${tag}: he took the pies with the button`, took);
      await pg.waitForFunction(() => window.__night.pieHand.w >= 0.99, null, { timeout: 60000 }).catch(() => {});
      let m = await measure(pg);
      console.log(`MEASURE ${tag} beside the props girl, size 1: pie ${m.px} px; with nothing in front ${m.noDepthPx} px; with his own body not drawn ${m.noBodyPx} px (she stands in front of his hand there)`);
      const spot = await bestSpot(pg);
      report(!!spot.best && spot.best[2] > 0, `${tag}: a wings spot where the pie shows`, spot);
      for (const k of SIZES) { await setSize(pg, k); m = await measure(pg); judge(`${tag} wings`, m, k, k === 1); await picture(pg, `pie_${tag}_wings_size${k}`, m, vp); }
      await setSize(pg, 1);
      // into the ring (test-side placement at the ring door, then W), standing in the first light
      await pg.evaluate(() => { const N = window.__night; N.NS.verbs.fall = true; N.NS.verbs.trip = true; N.NS.wfStopped = 1; N.NS.wfHold = 0; N.S.x = -1.25; N.S.y = N.S.data.endY - 1; });
      await pg.keyboard.down('KeyW');
      await pg.waitForFunction(() => window.__night.S.mode === 'act', null, { timeout: 240000 }).catch(() => {});
      await pg.keyboard.up('KeyW');
      await pg.waitForFunction(() => { const A = window.__night.NS.A; if (!(A && A.F && A.phase === 'fall')) return false; A.x = A.F.px; A.z = A.F.pz; return A.F.stage === 'roll' || A.F.stage === 'wait'; }, null, { timeout: 180000, polling: 250 }).catch(() => {});
      for (const k of SIZES) { await setSize(pg, k); m = await measure(pg); judge(`${tag} ring`, m, k, false); await picture(pg, `pie_${tag}_ring_size${k}`, m, vp); }
      await setSize(pg, 1);
      report(m.rig && m.w >= 0.99 && m.handY >= m.shoulderY - 0.05, `${tag} ring: carried raised, his hand at shoulder height or above`, { w: m.w, handY: m.handY, shoulderY: m.shoulderY });
      if (!mobile) {
        // a fall in the ring: his arm is released while the fall plays (his clips own it again), and raised again once he is up
        const rel = await pg.evaluate(() => new Promise((res) => {
          const N = window.__night, H = N.pieHand, A = N.NS.A; let k = 0, pressed = false, minW = 1, down = false;
          const f = () => {
            const F = A.F;
            if (!pressed) { A.x = F.px; A.z = F.pz; }
            if (!pressed && F.stage === 'roll' && !F.on) { pressed = true; N.fallPress(performance.now()); }
            if (pressed) { minW = Math.min(minW, H.w); if (N.chars.clown.gp.kind) down = true; }
            if (pressed && down && !N.chars.clown.gp.kind && H.w >= 0.99) return res({ pressed, down, minW: +minW.toFixed(2), w: +H.w.toFixed(2), shown: H.root.visible });
            if (++k > 1500) return res({ pressed, down, minW: +minW.toFixed(2), w: +H.w.toFixed(2), shown: H.root.visible, kind: N.chars.clown.gp.kind, timeout: true });
            requestAnimationFrame(f);
          };
          f();
        }));
        report(rel.pressed && rel.down && rel.minW <= 0.01 && rel.w >= 0.99 && rel.shown && !rel.timeout, 'a fall in the ring: the arm is released while it plays and raised again when he is up; the pie stays shown', rel);
      }
      if (!mobile) {
        // the Mirror World begins (test jump): the pie is gone from his hand and stays gone
        const mw = await pg.evaluate(() => new Promise((res) => { const N = window.__night; let err = ''; try { N.enterMW(); } catch (e) { err = String(e).slice(0, 120); } let k = 0; const f = () => { if (N.S.mode === 'mw' && N.pieHand.gone) return res({ mode: N.S.mode, visible: N.pieHand.root.visible, gone: N.pieHand.gone, err }); if (++k > 2000) return res({ mode: N.S.mode, visible: N.pieHand.root.visible, gone: N.pieHand.gone, err, timeout: true }); requestAnimationFrame(f); }; f(); }));
        report(mw.mode === 'mw' && mw.gone && !mw.visible, 'the Mirror World begins: the pie is hidden', mw);
      }
    } catch (x) { report(false, `${tag}: run`, String(x).slice(0, 200)); }
    await ctx.close();
  }
  // the build as shipped (no ?pie, the switch off): nothing built
  {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 }); const pg = await ctx.newPage(); pg.on('pageerror', (e) => errs.push('off: ' + String(e)));
    await pg.goto(url('')); await pg.waitForFunction(() => !!window.__night, null, { timeout: 180000 });
    const off = await pg.evaluate(() => ({ sw: window.__night.N1.pieInHand, built: !!window.__night.pieHand.root }));
    report(off.sw === false && !off.built, 'without ?pie (the build as it ships): the switch is off and no pie is built', off);
    await ctx.close();
  }
  report(!errs.length, 'no page errors', errs.slice(0, 2));
  for (const [name, b64] of shots) { console.log(`BEGIN FILE ${name} ${b64.length}`); console.log(b64.replace(/(.{1000})/g, '$1\n')); console.log('END FILE'); }
  console.log(`RESULT s63 pie ${pass} of ${all} pass`);
  await b.close(); srv.close(); process.exit(pass === all ? 0 : 1);
})();
