// Session 66 (owner 10 Dec 06:28: "several player informed me that the control on pc are stiff"): the page's own input code run in Node, no browser,
// no drawing: real key streams (keydown, the OS repeat of the last key only, keyup) against the handlers cut out of night1.html.
// Usage: node web/step0/probe_s66_controls.cjs [page.html]. Ends with RESULT s66 controls n of m pass.
const vm = require('vm'), { world, run, A, SITE, cut } = require('./s66_world.cjs');
let pass = 0, all = 0;
const report = (ok, name, info) => { all++; if (ok) pass++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name} | ${JSON.stringify(info)}`); };
// K1 a key held into the fall act: pressed while he walks on, or held as the light comes up (fallStart lets go of everything)
for (const when of ['before the act', 'during the walk-on']) {
  const c = world(); c.NS.scene = 'act'; c.S.mode = 'act'; c.NS.A = { F: {}, phase: 'walkon' };
  if (when === 'before the act') { c.NS.scene = 'walk'; c.S.mode = ''; c.kb.down('KeyD'); run(c, 0.3); c.NS.scene = 'act'; c.S.mode = 'act'; } else c.kb.down('KeyD');
  run(c, 1); c[SITE('function fallStart')](); c.NS.A.phase = 'fall'; run(c, 1);
  report(c.input.kx === 1, `K1 D held since ${when}: he walks when the act starts`, { kx: c.input.kx });
}
// K2 W held into the whiteface's stop, its two bubbles pressed away with Enter: he walks on
{ const c = world(); c.kb.down('KeyW'); run(c, 1); c[SITE('function wfStop')](); c.NS.scene = 'wf'; run(c, 1); c.kb.tap('Enter'); c.NS.scene = 'wf2'; run(c, 1); c.kb.tap('Enter'); c.NS.scene = 'walk'; run(c, 1);
  report(c.input.ky === 1, 'K2 W held through the whiteface\'s words: he walks on after them', { ky: c.input.ky }); }
// K3 W and D held into the Mirror World's first pages, read with Enter
{ const c = world(); c.kb.down('KeyW'); c.kb.down('KeyD'); run(c, 1); c[SITE('function mwPagesShow')](); c.NS.scene = 'mwpage'; c.S.mode = 'mw'; run(c, 1); c.kb.tap('Enter'); c.mwNew(); run(c, 1);
  report(c.input.kx === 1 && c.input.ky === 1, 'K3 W and D held through the Mirror World\'s pages: he moves after them', { kx: c.input.kx, ky: c.input.ky }); }
// K4 W and D held through the pause (the page's own pauseGame and resumeGame, Esc and Esc): nothing moves while paused, both after
{ const c = world(); const M = c.mwNew(); c.kb.down('KeyW'); c.kb.down('KeyD'); run(c, 1); c.kb.tap('Escape'); const p = [c.NS.paused, c.input.kx, c.input.ky]; run(c, 1); c.kb.tap('Escape'); run(c, 1);
  report(p[0] && !p[1] && !p[2] && c.input.kx === 1 && c.input.ky === 1, 'K4 W and D held through the pause: still while paused, both after it', { paused: p, kx: c.input.kx, ky: c.input.ky }); }
// K5 a key let go while the page was not listening must never stay down (F69)
{ const c = world(); c.kb.down('KeyW'); run(c, 1); c.NS.scene = 'wf'; c[SITE('function wfStop')](); c.kb.up('KeyW'); c.NS.scene = 'walk'; run(c, 1);
  report(c.input.ky === 0, 'K5 W let go during a bubble: he stands', { ky: c.input.ky }); }
// K6 blur: the keys let go outside the page are never heard; he must stand (F69)
{ const c = world(); c.kb.down('KeyW'); run(c, 0.2); c.fire('blur'); run(c, 0.2);
  report(c.input.ky === 0, 'K6 let go by the page (blur): he stands until the key speaks again', { ky: c.input.ky }); }
// K7 slaps pressed at a steady 4 a second (cooldown 0.45 s): a press inside the cooldown or the Drop is not thrown away
{ const c = world(); const M = c.mwNew(); c.kb.down('KeyJ'); c.kb.up('KeyJ'); const step = (dt) => { if (M.cd > 0) M.cd -= dt; c.mwClown(M, dt); };
  const d0 = c.drained; run(c, 0.3, step); c.kb.tap('KeyJ'); run(c, 0.5, step);
  report(c.drained - d0 === 2, 'K7 a slap pressed 0.15 s before the last one is over is thrown when it is over', { laughsAfterFirst: d0, second: c.drained - d0 }); }
{ const c = world(); const M = c.mwNew(); const step = (dt) => { if (M.cd > 0) M.cd -= dt; c.mwClown(M, dt); };
  c.kb.tap('Space'); run(c, 0.33, step); const d0 = c.drained; c.kb.tap('KeyJ'); run(c, 0.4, step);
  report(c.drained - d0 === 2, 'K7 a slap pressed 0.1 s before a Drop lands is thrown when it lands', { second: c.drained - d0 }); }
// K8 one press, one gag: a kept press is never thrown twice, and an old one is forgotten
{ const c = world(); const M = c.mwNew(); const step = (dt) => { if (M.cd > 0) M.cd -= dt; c.mwClown(M, dt); };
  c.kb.tap('KeyJ'); run(c, 0.05, step); c.kb.tap('KeyJ'); run(c, 2, step);
  report(c.drained === 2, 'K8 a slap pressed 0.4 s early is forgotten (no gag he did not mean)', { drained: c.drained }); }
// K9 the turn: from W to S he faces the new way inside 0.15 s (he moves that way from the first frame)
{ const c = world(); const M = c.mwNew(); const step = (dt) => c.mwClown(M, dt); c.kb.down('KeyW'); run(c, 0.5, step); c.kb.up('KeyW'); c.kb.down('KeyS');
  let t = 0, slid = 0; const z0 = M.z; for (; t < 1; t += 1 / 60) { if (A(M.yaw, 0) < 0.2) break; c.kb.tick(1 / 60); step(1 / 60); slid = M.z - z0; }
  report(t <= 0.15, 'K9 Mirror World, W to S: faces the new way inside 0.15 s', { secs: +t.toFixed(3), slidBackwardM: +slid.toFixed(2) }); }
// K10 the corridor: key let go, he stops within 0.04 s (the 0.12 s hold is for a wobbling thumb)
{ const hold = /S\.still < (\([^)]*\)|[^)]+)\)/.exec(cut('function updateClown'))[1]; const c = world();
  const v = vm.runInContext(`(() => { const mag = 0; NS.touch = false; return ${hold}; })()`, c);
  report(v <= 0.04, 'K10 the corridor, keys: stops within 0.04 s of letting go', { secs: v, expr: hold }); }
// K11 the Drop and the dash are kept the same way: pressed 0.1 s before the Drop in hand lands
for (const [key, what] of [['Space', 'Drop'], ['ShiftLeft', 'dash']]) { const c = world(); const M = c.mwNew(); const step = (dt) => c.mwClown(M, dt);
  c.kb.tap('Space'); run(c, 0.35, step); const d0 = c.drained; c.kb.tap(key); run(c, 0.3, step);
  report(c.drained - d0 === 1, `K11 a ${what} pressed 0.1 s before a Drop lands is done when it lands`, { second: c.drained - d0 }); }
// K12 macOS: a key let go under Cmd is never heard; letting go of Cmd lets go of it
{ const c = world(); c.kb.down('KeyW'); run(c, 0.2); c.kb.down('MetaLeft'); c.kb.held; run(c, 0.1); c.kb.up('MetaLeft'); run(c, 0.2);
  report(c.input.ky === 0, 'K12 W and Cmd: nothing stays down after Cmd', { ky: c.input.ky }); }
// K13 the room: D turns the wall once and nothing walks him off later (the key came up there)
{ const c = world(); c.S.room = true; c.NS.scene = 'room'; c.kb.down('KeyD'); run(c, 0.3); c.kb.up('KeyD'); c.S.room = false; c.mwNew(); run(c, 1);
  report(c.input.kx === 0, 'K13 a key pressed and let go in the room does not walk him in the Mirror World', { kx: c.input.kx }); }
console.log(`RESULT s66 controls ${pass} of ${all} pass`);
process.exit(pass === all ? 0 : 1);
