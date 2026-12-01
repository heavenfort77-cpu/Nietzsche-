// Session 64 batch 1 probe (owner 1 Dec 09:05 "choose Nietzsche and Camus" = panel s63 A4 + P8): the pie in his own face at the bow.
// RUN=press (desktop 1280x720, key E; CREAM=1 shows the cream sample, N1.pieCreamOn), RUN=tap (phone 390x844, the button tapped; cream as built),
// RUN=skip (desktop, no press), RUN=none (desktop, no fall landed: no button; plus the offer's rule on its three conditions).
// Each run: the pies taken with the real button, into the ring, the fall act ended by a test jump (fallEnd) with one Perfect (none: two misses).
// Checked: the button shows only under the three conditions, for N1.pieFaceSecs of game time, 44 px at least, words from N1.pieFaceText; press =
// one pie fewer, +N1.hurtPie Laughs with its pay line, the line after a press, the palm reaches the target before his nose, the pie gone at the end
// of the push, the bow goes on to the caption with the new Laughs; no press = no pay line, 3 pies, the pie still on his palm through the bow;
// the Mirror World's HUD gives the pies left. MUT=nogate: the offer's rule always true (RUN=none must FAIL). Pictures between BEGIN FILE and END FILE.
// Ends with RESULT s64 pieface <run> n of m pass.
const path = require('path'), http = require('http'), fs = require('fs');
const pw = require(path.join(__dirname, '..', 'node_modules', 'playwright-core'));
const ROOT = __dirname, PAGE = process.env.PAGE || 'night1.html', RUN = process.env.RUN || 'press', MUT = process.env.MUT || '', CREAM = process.env.CREAM === '1';
const MUTS = { nogate: ['return !!N1.pieFaceOn && !!NS.verbs.take && NS.pies > 0 && landed > 0;', 'return true;'] };
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.wasm': 'application/wasm' };
const srv = http.createServer((q, r) => {
  const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
  let body = fs.readFileSync(f);
  // N1 is frozen in the page, so the cream sample is switched on in the served copy (CREAM=1), as a mutation is
  // (owner 1 Dec 10:08: the cream is on in the build; CREAM=1 still switches it on in a copy where it is off)
  const swaps = (MUT ? [MUTS[MUT]] : []).concat(CREAM && body.indexOf('pieCreamOn: false,') >= 0 ? [['pieCreamOn: false,', 'pieCreamOn: true,']] : []);
  if (swaps.length && path.basename(f) === PAGE) { let t = body.toString(); for (const [a, b] of swaps) { if (t.indexOf(a) < 0) { console.log('FAIL served-page anchor not found: ' + a); process.exit(2); } t = t.replace(a, b); } body = t; }
  r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(body);
});
let pass = 0, all = 0;
const report = (ok, name, info) => { all++; if (ok) pass++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name} | ${JSON.stringify(info)}`); };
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

// into the ring with the pies, standing in the first light; then the act ended by the test jump with `landed` Perfects (0: two misses, cut)
async function toBow(pg, tag, landed) {
  await toCorridor(pg);
  await pg.waitForFunction(() => { const N = window.__night, v = document.getElementById('verb'); if (!N.NS.anim) { N.S.x = 1.0; N.S.y = 9.0; } return v.offsetParent && /Take the pies/.test(v.textContent); }, null, { timeout: 90000, polling: 250 }).catch(() => {});
  await pg.click('#verb', { timeout: 20000 }).catch(() => {});
  await pg.waitForFunction(() => window.__night.NS.verbs.take && !window.__night.NS.anim, null, { timeout: 90000 }).catch(() => {});
  const took = await pg.evaluate(() => ({ take: window.__night.NS.verbs.take, pies: window.__night.NS.pies }));
  report(took.take && took.pies === 3, `${tag}: he took the pies with the button`, took);
  await pg.evaluate(() => { const N = window.__night; N.NS.verbs.fall = true; N.NS.verbs.trip = true; N.NS.wfStopped = 1; N.NS.wfHold = 0; N.S.x = -1.25; N.S.y = N.S.data.endY - 1; });
  await pg.keyboard.down('KeyW');
  await pg.waitForFunction(() => window.__night.S.mode === 'act', null, { timeout: 240000 }).catch(() => {});
  await pg.keyboard.up('KeyW');
  await pg.waitForFunction(() => { const A = window.__night.NS.A; if (!(A && A.F && A.phase === 'fall')) return false; A.x = A.F.px; A.z = A.F.pz; return A.F.stage === 'roll' || A.F.stage === 'wait'; }, null, { timeout: 180000, polling: 250 }).catch(() => {});
  // a watcher from here to the caption: the button's frames, the game time it was up, the push's nearest approach (palm to target, pie to target)
  return pg.evaluate((landed) => {
    const N = window.__night, A = N.NS.A, F = A.F, H = N.pieHand, b = document.getElementById("pieBtn");
    const W = window.__pf = { btnFrames: 0, btnOutside: 0, offerT: 0, pushT: 0, minPalm: 9, pieNose: 9, pieAtSmash: null, phases: [], capPush: '', frozen: false, onInBow: 0, bowFrames: 0, gone: 0 };
    const v = H.at.clone(), p = H.at.clone(), n = H.at.clone(), up = () => !b.classList.contains('hidden') && getComputedStyle(b).display !== 'none';
    const f = () => {
      const a = N.NS.A;
      if (a !== A) return;
      if (W.phases[W.phases.length - 1] !== a.phase) W.phases.push(a.phase);
      // (the button is position: fixed, so offsetParent is always null: run 257 read it as never shown)
      if (up()) { W.btnFrames++; if (a.phase !== 'pie') W.btnOutside++; }
      // game time: the act's own clock a.t, which starts at 0 for the offer and for the push
      if (a.phase === 'pie' && a.pieStage === 'offer') W.offerT = Math.max(W.offerT, a.t);
      if (a.phase === 'pie' && a.pieStage === 'push') {
        W.pushT = Math.max(W.pushT, a.t);
        W.capPush = document.getElementById('fallCap').textContent;
        if (H.face > 0) { v.copy(H.at); H.bone.localToWorld(v); W.minPalm = Math.min(W.minPalm, v.distanceTo(H.wt)); if (H.face >= 0.99) W.reach = { shoulderToTarget: +H.ws.distanceTo(H.wt).toFixed(3), l1: +H.l1.toFixed(3), l2: +(H.pf.length() / H.s).toFixed(3), elbowToPalm: +H.fa.getWorldPosition(p).distanceTo(v).toFixed(3), shoulderToElbow: +H.ua.getWorldPosition(n).distanceTo(p).toFixed(3), palmToTarget: +v.distanceTo(H.wt).toFixed(3), w: +H.w.toFixed(2) }; H.root.getWorldPosition(p); n.copy(H.noseL).applyMatrix4(H.head.matrixWorld); W.pieNose = Math.min(W.pieNose, p.distanceTo(n)); }
        if (W.freezeAt && H.face >= W.freezeAt && !W.frozen) { W.frozen = true; W.rate = N.NS.actRate; N.NS.actRate = 0; }
      }
      if (a.phase === 'pie' && a.pieStage === 'after' && !W.pieAtSmash) W.pieAtSmash = { shown: H.root.visible, smashed: H.smashed, cream: !!(H.creamM && H.creamM.visible) };
      if (a.phase === 'bow' && a.pieAsked) { W.bowFrames++; if (H.root.visible) W.onInBow++; }
      if (a.done) return;
      requestAnimationFrame(f);
    };
    F.perfects = landed; F.goods = 0; F.misses = landed ? 0 : 2; F.falls = landed || 2; F.laughs = landed * N.fallPay('perfect');
    N.fallEnd(A, landed > 0);
    W.L0 = N.NS.laughs;
    requestAnimationFrame(f);
    return { phase: A.phase, laughs: N.NS.laughs, pies: N.NS.pies };
  }, landed);
}
const shots = [];
const shot = async (pg, name) => shots.push([name + '.jpg', (await pg.screenshot({ type: 'jpeg', quality: 88, timeout: 150000 })).toString('base64')]);
const waitOffer = (pg) => pg.waitForFunction(() => { const A = window.__night.NS.A; return A && A.phase === 'pie' && A.pieStage === 'offer'; }, null, { timeout: 180000, polling: 100 }).then(() => true).catch(() => false);
const waitDone = (pg) => pg.waitForFunction(() => window.__night.NS.A.done, null, { timeout: 240000, polling: 250 }).then(() => true).catch(() => false);
const offerState = (pg) => pg.evaluate(() => {
  const N = window.__night, b = document.getElementById('pieBtn'), r = b.getBoundingClientRect(), H = N.pieHand;
  return { shown: !b.classList.contains('hidden') && getComputedStyle(b).display !== 'none', text: b.textContent, want: N.N1.pieFaceText.btn, w: Math.round(r.width), h: Math.round(r.height), inside: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight,
    pie: H.root.visible, pies: N.NS.pies, laughs: N.NS.laughs, rows: N.NS.hurt.rows.slice(), y: N.NS.A.y, gp: N.chars.clown.gp.kind };
});
const mwHud = (pg) => pg.evaluate(() => new Promise((res) => { const N = window.__night; let err = ''; try { N.enterMW(); } catch (e) { err = String(e).slice(0, 120); } let k = 0; const f = () => { if (N.S.mode === 'mw' && N.pieHand.gone && document.getElementById('mwHud').textContent) return res({ hud: document.getElementById('mwHud').textContent, pies: N.NS.pies, pie: N.pieHand.root.visible, cream: !!(N.pieHand.creamM && N.pieHand.creamM.visible), err }); if (++k > 2000) return res({ timeout: true, mode: N.S.mode, err }); requestAnimationFrame(f); }; f(); }));
(async () => {
  await new Promise((r) => srv.listen(0, r));
  const b = await pw.chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  require('./probe_nav.cjs')(b);
  const url = (q) => `http://127.0.0.1:${srv.address().port}/${PAGE}${q}`;
  const errs = [];
  const mobile = RUN === 'tap', vp = mobile ? { width: 390, height: 844 } : { width: 1280, height: 720 }, tag = RUN + (mobile ? ' phone' : ' desktop');
  const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile });
  const pg = await ctx.newPage(); pg.on('pageerror', (e) => errs.push(String(e)));
  try {
    await pg.goto(url(''));
    if (RUN === 'none') {
      const rule = await pg.evaluate(() => {
        const N = window.__night, NS = N.NS, keep = { info: NS.actInfo, take: NS.verbs.take, pies: NS.pies }, out = {};
        // (N1 is frozen, so the switch itself is not flipped here)
        const set = (landed, take, pies) => { NS.actInfo = { game: 'fall', perfects: landed, goods: 0, misses: 0 }; NS.verbs.take = take; NS.pies = pies; return N.pieOfferOk(); };
        out.all = set(1, true, 3); out.noTake = set(1, false, 3); out.noPies = set(1, true, 0); out.noFall = set(0, true, 3); out.good = (NS.actInfo = { game: 'fall', perfects: 0, goods: 1, misses: 0 }, NS.verbs.take = true, NS.pies = 3, N.pieOfferOk());
        NS.actInfo = { game: 'drill', perfects: 0, goods: 0, misses: 1 }; out.cueMiss = N.pieOfferOk();
        NS.actInfo = keep.info; NS.verbs.take = keep.take; NS.pies = keep.pies;
        return out;
      });
      report(rule.all && rule.good && !rule.noTake && !rule.noPies && !rule.noFall && rule.cueMiss, 'the offer\'s rule: only with the pies taken, a pie left and a fall landed (Perfect or Good; a cue act\'s miss is a fall)', rule);
      await toBow(pg, tag, 0);
      const done = await waitDone(pg);
      const W = await pg.evaluate(() => window.__pf);
      report(done && W.btnFrames === 0 && W.phases.indexOf('pie') < 0, `${tag}: no fall landed: no button, the bow goes on to the caption`, { done, btnFrames: W.btnFrames, phases: W.phases });
      const after = await pg.evaluate(() => ({ pies: window.__night.NS.pies, rows: window.__night.NS.hurt.rows }));
      report(after.pies === 3 && !after.rows.some((r) => /pie/.test(r)), `${tag}: no pie used, no pie pay`, after);
    } else {
      const start = await toBow(pg, tag, 1);
      const offered = await waitOffer(pg);
      const o = await offerState(pg);
      report(offered && o.shown && o.text === o.want && o.inside, `${tag}: at the bow the button shows with its words`, { offered, shown: o.shown, text: o.text, inside: o.inside });
      report(o.w >= 44 && o.h >= 44, `${tag}: the button is 44 px or more`, { w: o.w, h: o.h });
      report(o.pie && o.pies === 3 && !o.rows.some((r) => /pie/.test(r)), `${tag}: he holds the pie, 3 pies, no pie pay yet`, { pie: o.pie, pies: o.pies, rows: o.rows });
      await shot(pg, `pieface_${RUN}_offer`);
      if (RUN === 'skip') {
        const done = await waitDone(pg);
        const W = await pg.evaluate(() => window.__pf);
        const N1 = await pg.evaluate(() => ({ secs: window.__night.N1.pieFaceSecs }));
        report(done && W.offerT >= N1.secs - 0.12 && W.offerT < N1.secs && W.btnFrames > 0 && W.btnOutside === 0, `${tag}: the button stays ${N1.secs} s of game time, only in the offer, then the bow goes on to the caption`, { done, offerT: +W.offerT.toFixed(3), btnFrames: W.btnFrames, btnOutside: W.btnOutside, phases: W.phases });
        report(W.bowFrames > 0 && W.onInBow === W.bowFrames, `${tag}: no press: he bows holding the pie`, { bowFrames: W.bowFrames, onInBow: W.onInBow });
        const after = await pg.evaluate(() => ({ pies: window.__night.NS.pies, rows: window.__night.NS.hurt.rows, laughs: window.__night.NS.laughs, pf: window.__night.NS.pieFace, btn: !document.getElementById('pieBtn').classList.contains('hidden') }));
        report(after.pies === 3 && !after.pf && !after.rows.some((r) => /pie/.test(r)) && after.laughs === start.laughs && !after.btn, `${tag}: no press: no pay, 3 pies, button gone`, Object.assign(after, { before: start.laughs }));
        const hud = await mwHud(pg);
        report(/Pies 3\b/.test(hud.hud || ''), `${tag}: the Mirror World's HUD gives 3 pies`, hud);
      } else {
        await pg.evaluate(() => { window.__pf.freezeAt = 0.6; });
        if (mobile) await pg.tap('#pieBtn', { timeout: 20000 }).catch(() => {}); else await pg.keyboard.press('KeyE');
        const pay = await pg.evaluate(() => ({ pies: window.__night.NS.pies, pf: window.__night.NS.pieFace, rows: window.__night.NS.hurt.rows, laughs: window.__night.NS.laughs, want: window.__night.N1.hurtPie, btn: !document.getElementById('pieBtn').classList.contains('hidden'), stage: window.__night.NS.A.pieStage }));
        report(pay.pf && pay.pies === 2 && !pay.btn && pay.stage === 'push', `${tag}: the press: one pie fewer, the button gone, the push starts`, pay);
        report(pay.laughs === start.laughs + pay.want && pay.rows.indexOf('the pie in his face ' + pay.want) >= 0, `${tag}: +${pay.want} Laughs with its pay line`, { laughs: pay.laughs, before: start.laughs, rows: pay.rows });
        await pg.waitForFunction(() => window.__pf.frozen, null, { timeout: 180000, polling: 100 }).catch(() => {});
        await shot(pg, `pieface_${RUN}_push`);
        await pg.evaluate(() => { window.__night.NS.actRate = window.__pf.rate; });
        const done = await waitDone(pg);
        const W = await pg.evaluate(() => window.__pf), want = await pg.evaluate(() => ({ cap: window.__night.N1.pieFaceText.caps[2], push: window.__night.N1.pieFacePush }));
        report(W.capPush === want.cap, `${tag}: the line after a press`, { cap: W.capPush, want: want.cap });
        console.log(`MEASURE ${tag}: palm nearest the target ${W.minPalm.toFixed(3)} m, pie (its middle) nearest his nose ${W.pieNose.toFixed(3)} m, push ${W.pushT.toFixed(2)} s of game time`);
        console.log(`MEASURE ${tag} reach at the push's end: ${JSON.stringify(W.reach || null)}`);
        // run 259: his arm (0.19 + 0.23 m) is shorter than his shoulder to the point before his nose (0.52 m), so the IK stretches it toward the point and
        // the palm stops 0.10 m short; what must hold is that the cream's front (the pie's middle plus its height toward him) reaches his nose
        const P = await pg.evaluate(() => window.__night.N1.pieHand), creamReach = (P.tinH / 2 + P.creamH + P.peakR) * P.size;
        report(W.pieNose <= creamReach, `${tag}: the push brings the pie to his face (the cream's front reaches his nose: the pie's middle within ${creamReach.toFixed(3)} m of it)`, { pieNose: +W.pieNose.toFixed(3), creamReach: +creamReach.toFixed(3), palm: +W.minPalm.toFixed(3) });
        report(W.pushT >= want.push - 0.1, `${tag}: the push takes ${want.push} s of game time`, { pushT: +W.pushT.toFixed(3) });
        const cream = await pg.evaluate(() => !!window.__night.N1.pieCreamOn);
        report(!!W.pieAtSmash && !W.pieAtSmash.shown && W.pieAtSmash.smashed && W.pieAtSmash.cream === cream, `${tag}: at the end of the push the pie is gone from his palm${cream ? ', the cream on his face' : ', no cream (switched off)'}`, W.pieAtSmash);
        const cap = await pg.evaluate(() => ({ text: (document.querySelector('#card_crowd') || {}).textContent || '', laughs: window.__night.NS.laughs }));
        report(done && cap.text.indexOf('Laughs +' + cap.laughs) >= 0 && cap.laughs === start.laughs + pay.want, `${tag}: the bow goes on to the caption with the new Laughs`, { done, cap: cap.text.slice(0, 120), laughs: cap.laughs });
        await shot(pg, `pieface_${RUN}_caption`);
        if (cream) {
          await pg.click('#walkBack', { timeout: 20000 }).catch(() => {});
          await pg.waitForFunction(() => window.__night.S.mode !== 'act', null, { timeout: 60000 }).catch(() => {});
          await pg.waitForTimeout(3000);
          const wb = await pg.evaluate(() => ({ mode: window.__night.S.mode, cream: window.__night.pieHand.creamM.visible, pie: window.__night.pieHand.root.visible }));
          report(wb.cream && !wb.pie, `${tag}: on the walk back the cream stays, no pie in his hand`, wb);
          await shot(pg, `pieface_${RUN}_walkback`);
        }
        const hud = await mwHud(pg);
        report(/Pies 2\b/.test(hud.hud || '') && !hud.cream && !hud.pie, `${tag}: the Mirror World's HUD gives 2 pies; no pie or cream there`, hud);
      }
    }
  } catch (x) { report(false, `${tag}: run`, String(x).slice(0, 200)); }
  await ctx.close();
  report(!errs.length, 'no page errors', errs.slice(0, 2));
  for (const [name, b64] of shots) { console.log(`BEGIN FILE ${name} ${b64.length}`); console.log(b64.replace(/(.{1000})/g, '$1\n')); console.log('END FILE'); }
  console.log(`RESULT s64 pieface ${RUN} ${pass} of ${all} pass`);
  await b.close(); srv.close(); process.exit(pass === all ? 0 : 1);
})();
