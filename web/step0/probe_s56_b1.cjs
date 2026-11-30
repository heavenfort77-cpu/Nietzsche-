// Session 56 batch 1 probe (owner 29 Nov 17:19 items 1 and 3; 19:09 item 1). Runs on CI (tools/probe_ci.sh), software GL, logic and DOM only.
// 1 "the old man in corridor is not saying good luck": every crew member with a line and no task (the stagehand) shows his line when the clown is
//   near him, on nights 1, 2 and 7, with only one crew bubble on screen (N1.oneBubble).
// 3 "the white face should switch place with the old man, white face in corridor to say discouraging words": the whiteface stands at N1.wfAt in the
//   corridor and the stagehand at the whiteface's old wings place; walking up the corridor (before the rope, no fall yet) he is stopped there.
// 19:09 item 1 "the dialogue and the thought bubble between white face and him is way too large and block view": the whiteface's bubble and his
//   thought bubble each cover at most 3% of the picture on a 1280x720 desk and 9% on a 390x844 phone, and neither covers the other one's body.
// MUT=off serves the page with session 55's behaviour put back (one bubble only for the next task, the whiteface in the wings past the rope,
// the old bubble sizes, no side placement); MUT=oldbub only the old bubble sizes and placement. Ends with RESULT s56 b1 n of m pass.
const path = require('path'), http = require('http'), fs = require('fs');
const pw = require(path.join(__dirname, '..', 'node_modules', 'playwright-core'));
const ROOT = __dirname, PAGE = 'night1.html';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.wasm': 'application/wasm' };
const srv = http.createServer((q, r) => {
  const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f));
});
let pass = 0, all = 0;
const report = (ok, name, info) => { all++; if (ok) pass++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name} | ${JSON.stringify(info)}`); };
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
const MUTS = {
  off: [["const say = N1.oneBubble ? oneSay(nextVerb()) : null;", "const next = N1.oneBubble ? nextVerb() : null, say = next;"],
    ["(m.saidT > 0 ? m.doneText : (m === say ? m.lineText : ''))", "(m.saidT > 0 ? m.doneText : (near && m === say ? m.lineText : ''))"],
    ["wfAt: [0.62, 4.9], wfYaw: -90,", "wfAt: null, wfYaw: -90,"], ["wfLine: 3.4,", "wfLine: 12.2,"],
    ["{ id: 'stagehand', title: 'Stagehand', at: [-1.7, 10.6], yaw: -60,", "{ id: 'stagehand', title: 'Stagehand', at: [0.62, 4.9], yaw: -90,"]],
  oldbub: [],
};
const BUB = [["max-width: min(46vw, 190px); box-sizing: border-box; background: #1e1714f0; color: #f3ead9; padding: 2px 7px; border-radius: 4px; font-size: 14px; line-height: 1.15;", "max-width: min(64vw, 260px); box-sizing: border-box; background: #1e1714f0; color: #f3ead9; padding: 3px 9px; border-radius: 4px; font-size: 14px; line-height: 1.3;"],
  ["max-width: min(52vw, 200px); background: #f3ead9; color: #1e1714; padding: 5px 10px 6px; font-size: 12px; line-height: 1.3;", "max-width: min(82%, 340px); background: #f3ead9; color: #1e1714; padding: 9px 14px 10px; font-size: 15px; line-height: 1.4;"],
  ["@media (pointer: fine) { #wfBub button { min-height: 22px; margin: 2px auto 1px; padding: 0 10px; } }", ""], ["if (W.side !== 2) x = W.side", "if (false) x = W.side"], ["W.under = (window.innerHeight", "W.under = false && (window.innerHeight"]];
MUTS.off.push(...BUB); MUTS.oldbub.push(...BUB);
const MUT = process.env.MUT || '';
if (MUT && !MUTS[MUT]) { console.log('FAIL unknown MUT ' + MUT); process.exit(1); }
const srv2 = http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split('?')[0]);
  if (MUT && u === '/' + PAGE) { let s = fs.readFileSync(path.join(ROOT, PAGE), 'utf8'); for (const [a, b2] of MUTS[MUT]) { if (s.split(a).length !== 2) { console.log('FAIL mutation anchor not found once: ' + a.slice(0, 60)); process.exit(1); } s = s.replace(a, b2); } r.writeHead(200, { 'Content-Type': 'text/html' }); r.end(s); return; }
  srv.emit('request', q, r);
});
async function open(b, hash, vp, touch) {
  const ctx = await b.newContext({ viewport: vp, hasTouch: !!touch, isMobile: !!touch });
  const pg = await ctx.newPage(), errs = [];
  pg.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
  await pg.goto(`http://127.0.0.1:${srv2.address().port}/${PAGE}${hash}`); if (hash) await pg.reload();
  await pg.waitForFunction(() => window.__night && window.__night.S.ready, null, { timeout: 180000 });
  return { ctx, pg, errs };
}
// steps him 0.05 m a frame up the corridor at x from y0 to y1, no fall yet; stops at a scene change
const walkUp = ([x, y0, y1]) => new Promise((res) => {
  const N = window.__night, S = N.S;
  N.NS.verbs.fall = false; S.x = x; S.y = y0; N.NS.wfPrevY = undefined;
  let k = 0;
  const f = () => { if (N.NS.scene !== 'walk' || S.y >= y1 || k > 200) return res({ scene: N.NS.scene, stopped: N.NS.wfStopped || 0, y: +S.y.toFixed(2), fall: !!N.NS.verbs.fall, cable: N.N1.cableY }); S.y += 0.05; k++; requestAnimationFrame(f); };
  requestAnimationFrame(requestAnimationFrame.bind(null, f));
});
// the bubble's box and the two bodies' screen boxes (feet and head, +-0.28 m), all in canvas px
const boxes = () => {
  const N = window.__night, S = N.S, cam = window.__walkTest.camera, b = document.getElementById('wfBub'), q = document.getElementById('gl').getBoundingClientRect();
  const scr = (root, h) => { let l = 1e9, r = -1e9, t = 1e9, bo = -1e9; for (const dx of [-0.28, 0.28]) for (const dy of [0, h]) { const v = root.position.clone(); v.x += dx; v.y += dy; v.project(cam); const x = (v.x + 1) / 2 * S.w, y = (1 - v.y) / 2 * S.h; l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); bo = Math.max(bo, y); } return { l: Math.round(l), r: Math.round(r), t: Math.round(t), b: Math.round(bo) }; };
  const br = b.getBoundingClientRect(), bub = { l: Math.round(br.left - q.left), r: Math.round(br.right - q.left), t: Math.round(br.top - q.top), b: Math.round(br.bottom - q.top) };
  // the part of the bubble inside the picture
  const ix = Math.max(0, Math.min(br.right, q.right) - Math.max(br.left, q.left)), iy = Math.max(0, Math.min(br.bottom, q.bottom) - Math.max(br.top, q.top));
  const area = +(100 * ix * iy / (q.width * q.height)).toFixed(2);
  return { shown: !b.classList.contains('hidden') && br.width > 0, think: b.classList.contains('think'), text: b.innerText.slice(0, 80), area, bub, clown: scr(N.chars.clown.root, N.NS.clownH), wf: scr(N.chars.whiteface.root, N.NS.wfH || 1.8), pic: [Math.round(q.width), Math.round(q.height)] };
};
const over = (a, c) => a.l < c.r && a.r > c.l && a.t < c.b && a.b > c.t;
(async () => {
  await new Promise((r) => srv2.listen(0, r));
  const b = await pw.chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  require('./probe_nav.cjs')(b);
  const errs = [];
  const runs = [[1, '', { width: 1280, height: 720 }, false, 3], [2, '#n=2&m=0&s=0&b=&t=&lo=0', { width: 1280, height: 720 }, false, 3], [7, '#n=7&m=0&s=0&b=&t=&lo=0', { width: 1280, height: 720 }, false, 3], [1, '', { width: 390, height: 844 }, true, 9]];
  for (const [n, hash, vp, touch, maxA] of runs) {
    const tag = `night ${n} ${vp.width}x${vp.height}`;
    const { ctx, pg, errs: e } = await open(b, hash, vp, touch);
    try {
      await toCorridor(pg);
      // places: whiteface at its corridor place, stagehand at the wings place
      const pl = await pg.evaluate(() => { const N = window.__night, wf = N.chars.whiteface.root.position, sh = N.crew.find((m) => m.cd.id === 'stagehand'), z = N.S.data.shots;
        const inZ = (zn, x, y) => x >= zn[0] && x <= zn[2] && y >= zn[1] && y <= zn[3];
        return { wf: [+wf.x.toFixed(2), +(-wf.z).toFixed(2)], wfCorr: inZ(z.corridor.zone, wf.x, -wf.z), sh: [sh.x, sh.y], shWings: inZ(z.wings.zone, sh.x, sh.y) }; });
      report(pl.wfCorr && pl.shWings, `${tag}: whiteface stands in the corridor, the stagehand in the wings (places swapped)`, pl);
      const w = await pg.evaluate(walkUp, [-0.3, 2.0, 7.9]);
      report(w.scene === 'wf' && w.y < w.cable && !w.fall, `${tag}: walking up the corridor (no fall yet) the whiteface stops him there`, w);
      if (w.scene !== 'wf') throw new Error('not stopped in the corridor');
      await pg.waitForFunction(() => window.__night.NS.wf && window.__night.NS.wf.phase === 'say', null, { timeout: 15000 }).catch(() => {});
      await pg.waitForTimeout(300);
      const s1 = await pg.evaluate(boxes);
      report(s1.shown && !s1.think && /Whiteface/.test(s1.text), `${tag}: the whiteface's line in its bubble`, { text: s1.text });
      report(s1.area <= maxA, `${tag}: the whiteface's bubble covers at most ${maxA}% of the picture`, { area: s1.area, bub: s1.bub, pic: s1.pic });
      report(!over(s1.bub, s1.clown), `${tag}: the whiteface's bubble does not cover the clown`, { bub: s1.bub, clown: s1.clown });
      await pg.evaluate(() => document.querySelector('#wfBub #wfNext').click()); await pg.waitForTimeout(300);
      const s2 = await pg.evaluate(boxes);
      report(s2.shown && s2.think, `${tag}: his thought in its bubble`, { text: s2.text });
      report(s2.area <= maxA, `${tag}: his thought bubble covers at most ${maxA}% of the picture`, { area: s2.area, bub: s2.bub, pic: s2.pic });
      report(!over(s2.bub, s2.wf), `${tag}: his thought bubble does not cover the whiteface`, { bub: s2.bub, wf: s2.wf });
      await pg.evaluate(() => document.querySelector('#wfBub #wfGo').click());
      await pg.waitForFunction(() => !window.__night.NS.wf, null, { timeout: 15000 }).catch(() => {});
      // item 1 sweep: every crew member with a line and no task is heard when he is 1 m from it; one crew bubble only
      const quiet = await pg.evaluate(() => window.__night.crew.filter((m) => m.lineText && !m.cd.verb).map((m) => m.cd.id));
      report(quiet.length > 0, `${tag}: the sweep has members with a line and no task`, quiet);
      for (const id of quiet) {
        const h = await pg.evaluate((id) => new Promise((res) => { const N = window.__night, S = N.S, m = N.crew.find((c) => c.cd.id === id);
          N.NS.wfPrevY = undefined; S.back = false; S.x = m.x + 0.7; S.y = m.y - 0.7; N.NS.wfPrevY = S.y;
          let k = 0; const f = () => { if (++k < 20) return requestAnimationFrame(f); const shown = N.crew.filter((c) => !c.lab.classList.contains('hidden') && c.lab.textContent).map((c) => c.lab.textContent); res({ want: m.lineText, shown, vis: m.root.visible }); }; requestAnimationFrame(f); }), id);
        report(h.shown.length === 1 && h.shown[0] === h.want && h.vis, `${tag}: ${id} (no task) is drawn and says "${h.want}" when he is near, the one bubble on screen`, h);
      }
    } catch (x) { report(false, `${tag}: run`, String(x).slice(0, 200)); }
    errs.push(...e); await ctx.close();
  }
  report(errs.length === 0, 'no page errors', errs.slice(0, 3));
  console.log(`RESULT s56 b1 ${pass} of ${all} pass${MUT ? ' (MUT=' + MUT + ')' : ''}`);
  await b.close(); srv2.close(); srv.close();
  process.exit(pass === all ? 0 : 1);
})().catch((x) => { console.log('FAIL probe error | ' + String(x && x.stack || x).slice(0, 400)); process.exit(1); });
