// Session 53 batch 2 probe (owner 29 Nov 12:40 item 1: "the photographs room should show his pic when he left"). Runs on CI, software GL, game time.
// Night 3, the photograph room first on the route, its figures put down (the door open), both layouts. A bot walks him with the game's stick input to
// the open door: he is not cut away at once; he turns round (facing the room) with the smile, the flash goes, his picture is drawn into the fourth print
// (the print shown, its pixels not blank and not one colour), the camera moves in to the prints for the beat with no game time for the room, then the
// cut to the next space with his face back to sad. The four frames stand clear of the door on both layouts. The print stays when the room is seen again.
// Prints a picture of the beat (page canvas) between BEGIN FILE and END FILE. MUT=off serves photoLeave false (the picture steps must FAIL).
// Ends with RESULT s53 photo n of m pass.
const path = require('path'), http = require('http'), fs = require('fs');
const pw = require(path.join(__dirname, '..', 'node_modules', 'playwright-core'));
const ROOT = __dirname, PAGE = 'night1.html', MUT = process.env.MUT || '';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.wasm': 'application/wasm' };
const srv = http.createServer((q, r) => {
  const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
  let body = fs.readFileSync(f);
  if (MUT === 'off' && path.basename(f) === PAGE) { const a = '  photoLeave: true,'; const t = body.toString(); if (t.indexOf(a) < 0) throw new Error('MUT anchor'); body = t.replace(a, '  photoLeave: false,'); }
  r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(body);
});
let pass = 0, all = 0;
const report = (ok, name, info) => { all++; if (ok) pass++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name} | ${JSON.stringify(info)}`); };
// into the photograph room, layout v, figures down so the door opens
const into = (v) => {
  const N = window.__night, NS = N.NS, N1 = N.N1;
  for (const id of ['curtain', 'logo', 'fog']) { const e = document.getElementById(id); if (e) e.classList.add('hidden'); }
  NS.act = 'fall'; NS.actInfo = { scene: 'results', perfects: 1, goods: 2, misses: 1, actLaughs: 40, mask: 1 }; NS.hurt = { falls: 1, total: 0, rows: [], best: '', bestN: 0 };
  NS.routeOrder = ['photo']; NS.laughs = 300; N.enterMW();
  const M = NS.mw; M.tollRate = 0; N1.gnaw.on = false; M.laughs = 300;
  N.mwLeaveLeg(); M.leg = M.route.findIndex((l) => l.style === 'photo'); M.route[M.leg].v = v; N.mwEnterLeg(M); M.t = 0;
  for (const f of N.foes) f.alive = false;
  for (let i = 0; i < 120 && !M.open; i++) N.stepFrame(1 / 60);
  const P = N1.photo, FX = N1.photoFrameX || [], door = [M.vs * P.doorX - P.doorW, M.vs * P.doorX + P.doorW];
  const clear = FX.every((x) => x + 0.5 <= door[0] || x - 0.5 >= door[1]);
  return { space: M.space, open: !!M.open, vs: M.vs, frames: FX, door, clear };
};
// the bot walks to the open door with the stick; stops at the first beat or cut
const toDoor = () => {
  const N = window.__night, NS = N.NS, M = NS.mw, P = N.N1.photo, inp = N.input;
  const tx = P.at[0] + M.vs * P.doorX, tz = P.at[1] - P.half[1] + 0.1;
  let i = 0;
  for (; i < 900; i++) {
    if (M.cutting || M.reveal > 0) break;
    const dx = tx - M.x, dz = tz - M.z, d = Math.hypot(dx, dz) || 1;
    inp.tx = dx / d; inp.ty = -dz / d;
    N.stepFrame(1 / 60);
  }
  inp.tx = 0; inp.ty = 0;
  const c = N.chars.clown;
  return { frames: i, reveal: +(M.reveal || 0).toFixed(2), kind: M.revealKind, cut: !!M.cutting, yaw: +M.yaw.toFixed(2), rootYaw: +c.root.rotation.y.toFixed(2), face: c.faceNow,
    shown: !!(NS.photoMine && NS.photoMine.visible), flash: document.getElementById('flash') ? document.getElementById('flash').classList.contains('on') : null, t: +M.t.toFixed(3) };
};
// the picture's pixels: not blank, more than one colour
const shotPixels = () => {
  const N = window.__night, NS = N.NS, rt = NS.photoRT;
  if (!rt) return { rt: false };
  const w = rt.width, h = rt.height, buf = new Uint8Array(w * h * 4), r = window.__walkTest && window.__walkTest.renderer;
  if (!r) return { rt: true, renderer: false };
  r.readRenderTargetPixels(rt, 0, 0, w, h, buf);
  let lit = 0, sum = 0, sum2 = 0, n = w * h;
  for (let i = 0; i < buf.length; i += 4) { const l = 0.3 * buf[i] + 0.59 * buf[i + 1] + 0.11 * buf[i + 2]; if (l > 8) lit++; sum += l; sum2 += l * l; }
  const mean = sum / n;
  return { rt: true, lit: +(lit / n).toFixed(2), mean: +mean.toFixed(1), sd: +Math.sqrt(Math.max(0, sum2 / n - mean * mean)).toFixed(1) };
};
// the beat: step 1 s, the camera and the room's game time, then a picture of the canvas
const beat = () => {
  const N = window.__night, M = N.NS.mw, cam = N.mwCam, P = N.N1.photo, t0 = M.t;
  for (let i = 0; i < 60 && M.reveal > 0; i++) N.stepFrame(1 / 60);
  const cv = document.getElementById('gl') || document.querySelector('canvas');
  return { camZ: +(cam.position.z - P.at[1]).toFixed(2), camY: +cam.position.y.toFixed(2), fov: +cam.fov.toFixed(1), tMoved: +(M.t - t0).toFixed(3), cut: !!M.cutting, url: cv.toDataURL('image/png') };
};
// the rest of the beat in game time, until the cut starts (its fade runs on the page's own clock, so the probe waits for it outside)
const toCut = () => { const N = window.__night, M = N.NS.mw; let i = 0; for (; i < 240 && !M.cutting; i++) N.stepFrame(1 / 60); return { frames: i, cutting: !!M.cutting }; };
const after = () => {
  const N = window.__night, M = N.NS.mw;
  const c = N.chars.clown;
  return { space: M.space, face: c.faceNow, shot: !!M.shot, shown: !!(N.NS.photoMine && N.NS.photoMine.visible) };
};
(async () => {
  await new Promise((r) => srv.listen(0, r));
  const b = await pw.chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  require('./probe_nav.cjs')(b);
  const ctx = await b.newContext({ viewport: { width: 1280, height: 720 } });
  const pg = await ctx.newPage(), errs = [];
  pg.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
  try {
    await pg.goto(`http://127.0.0.1:${srv.address().port}/${PAGE}#n=3&m=1&s=0&sp=photo.void.parade.tilt`); await pg.reload();
    await pg.waitForFunction(() => window.__night && window.__night.S.ready, null, { timeout: 180000 });
    await pg.waitForSelector('#logo.hidden', { state: 'attached', timeout: 30000 }).catch(() => {});
    for (const v of [0, 1]) {
      const e = await pg.evaluate(into, v);
      report(e.open && e.clear, `layout ${v}: four frames on the back wall, all clear of the door`, e);
      const d = await pg.evaluate(toDoor);
      report(d.reveal > 0 && d.kind === 'photo' && !d.cut, `layout ${v}: at the open door he is not cut away at once (the beat starts)`, d);
      report(Math.abs(d.yaw) < 0.01 && Math.abs(d.rootYaw) < 0.01 && d.face === 'smile', `layout ${v}: he turns round to face the room with the painted smile for the picture`, d);
      report(d.shown && d.flash === true, `layout ${v}: the flash goes and the fourth print shows his picture`, d);
      const px = await pg.evaluate(shotPixels);
      report(px.rt && px.lit > 0.9 && px.sd > 12, `layout ${v}: the picture is drawn (lit, more than one colour)`, px);
      const bt = await pg.evaluate(beat);
      const url = bt.url; delete bt.url;
      report(bt.camZ < 3.0 && bt.tMoved === 0 && !bt.cut, `layout ${v}: the camera moves in to the prints for the beat, no game time for the room`, bt);
      if (v === 0) { console.log('BEGIN FILE s53-photo-beat.png'); console.log(url); console.log('END FILE'); }
      const tc = await pg.evaluate(toCut);
      await pg.waitForFunction(() => { const M = window.__night.NS.mw; return M.space !== 'photo' && !M.cutting; }, null, { timeout: 30000 }).catch(() => {});
      const a = await pg.evaluate(after); a.toCut = tc;
      report(a.space !== 'photo' && a.shown && a.face === 'sad', `layout ${v}: then the cut to the next space; the print stays on the wall, his face back to sad`, a);
    }
  } catch (x) { report(false, 'run', String(x).slice(0, 300)); }
  report(errs.length === 0, 'no page errors', errs.slice(0, 3));
  console.log(`RESULT s53 photo ${pass} of ${all} pass${MUT ? ' (MUT=' + MUT + ')' : ''}`);
  await b.close(); srv.close();
  process.exit(pass === all ? 0 : 1);
})().catch((x) => { console.log('FAIL probe error | ' + String(x && x.stack || x).slice(0, 400)); process.exit(1); });
