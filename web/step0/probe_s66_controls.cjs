// Session 66 (owner 10 Dec 06:28: "several player informed me that the control on pc are stiff"): the page's own input code run in Node, no browser,
// no drawing: real key streams (keydown, the OS repeat of the last key only, keyup) against the handlers cut out of night1.html.
// Usage: node web/step0/probe_s66_controls.cjs [page.html]. Ends with RESULT s66 controls n of m pass.
const fs = require('fs'), vm = require('vm'), path = require('path');
const src = fs.readFileSync(process.argv[2] || path.join(__dirname, 'night1.html'), 'utf8');
let pass = 0, all = 0;
const report = (ok, name, info) => { all++; if (ok) pass++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name} | ${JSON.stringify(info)}`); };
// a top-level block of the page: from its first line to the first line that closes it at column 0
function cut(start) {
  const i = src.indexOf('\n' + start);
  if (i < 0) throw new Error('not in the page: ' + start);
  const line = src.slice(i + 1, src.indexOf('\n', i + 1));
  if (/\}\s*$/.test(line) && /^function/.test(line)) return line;
  const m = /\n\}\)?;?[^\n]*/g; m.lastIndex = i + 1;
  const e = m.exec(src);
  return src.slice(i + 1, e.index + e[0].length);
}
const opt = (start) => { try { return cut(start); } catch (e) { return ''; } };
const inputBlock = src.slice(src.indexOf('// ===== INPUT ====='), src.indexOf('// touch stick: appears where'));
const parts = [cut('const CONFIG = Object.freeze({'), cut('const N1 = Object.freeze({')];
const fns = ['function turnToward', 'function stickCurve', 'function moveInput', 'function bound(', 'function releaseHeld', 'function pauseGame', 'function resumeGame', 'function n1Key', 'function fallPlaying', 'function fallInArea',
  'function dashOwned', 'function pratfall', 'function dash(', 'function gag(', 'function mwFall', 'function mwBare', 'function mwClown'].map(cut);
const extra = ['function walkKey', 'function letGoTouch', 'function clownTurn', 'function pressLater', 'function pressKept'].map(opt);
// what the page itself calls to let go of input where this function hands over
const SITE = (fn) => /(releaseHeld|letGoTouch)\(\)/.exec(cut(fn))[1];
const THREE = { MathUtils: { degToRad: (d) => d * Math.PI / 180, clamp: (v, a, b) => Math.min(b, Math.max(a, v)) }, LoopOnce: 1 };
function world() {
  const L = {};
  const clip = () => ({ reset() { return this; }, play() { return this; }, stop() { return this; }, setLoop() { return this; }, setEffectiveWeight() { return this; }, getEffectiveWeight: () => 1, crossFadeTo() { return this; }, timeScale: 1 });
  const el = new Proxy({}, { get: (t, k) => t[k] || (t[k] = { classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, style: { setProperty() {} }, click() {}, querySelector: () => ({ click() { ctx.onCard && ctx.onCard(); } }) }) });
  const V = () => ({ set() { return this; }, x: 0, y: 0, z: 0 });
  const ctx = { THREE, console, Math, performance: { now: () => ctx.T * 1000 }, T: 0, el, n1: true, RUN: { n: 1 },
    location: { hash: '', search: '', protocol: 'https:', href: 'https://x/' }, URLSearchParams, matchMedia: () => ({ matches: false }), navigator: { maxTouchPoints: 0, userAgent: '' },
    window: { addEventListener: (t, f) => { (L[t] = L[t] || []).push(f); }, matchMedia: () => ({ matches: false }), innerWidth: 1280, innerHeight: 720, devicePixelRatio: 1 }, document: { addEventListener() {}, hidden: false },
    input: { kx: 0, ky: 0, tx: 0, ty: 0, touchId: -1, ox: 0, oy: 0 }, keys: new Set(), foes: [], pool: { pie: {} }, TIPS: {},
    S: { room: false, running: true, ended: false, hold: false, holdAng: 0, basisX: 0, basisZ: -1, dirX: 0, dirZ: -1, wantYaw: Math.PI, speed: 0.764, mode: '', mood: {} },
    NS: { paused: false, scene: 'walk', A: null, card: null, wf: null, acts: [], bought: ['dash'], pies: 3, mw: null, night: 1 },
    chars: { clown: { walk: clip(), idle: clip(), slapClip: { duration: 1 }, mixer: { clipAction: clip, update() {} }, root: { position: V(), rotation: { y: 0 } }, blob: { position: V() }, gp: { kind: '' } } },
    camera: { getWorldDirection: (v) => { v.x = 0; v.z = -1; } }, tmp: { x: 0, z: 0 }, mwScene: { add() {}, remove() {} }, mwCam: {}, mwTmp: {},
    tone() {}, tip() {}, mwSpent() {}, mwDrain(n) { ctx.drained = (ctx.drained || 0) + n; }, hitFoe() {}, nearestFoe: () => null, gpStart() {}, gpStop() {}, gpEval: () => false, gpApply() {}, gpDone: () => true, gpMood: () => ({}), noteFall() {},
    moodRestore() {}, moodApply() {}, setFace() {}, boxRoom: () => null, mwApart() {}, mwCut() {}, doVerb() {}, piePress() {}, pieOffering: () => false, fallPress() { ctx.drops = (ctx.drops || 0) + 1; },
    startLoop() {}, musicHold() {}, cancelAnimationFrame() {}, keyLabel: () => '', bindScene: () => 'mw', turnRoom() {}, setText() {}, goOut() {}, tryEnd() {}, logoOut() {}, smallPress() {}, pickAct() {} };
  vm.createContext(ctx);
  vm.runInContext(parts.concat(inputBlock, fns, extra).join('\n') + '\n;this.CONFIG = CONFIG; this.N1 = N1;', ctx);
  ctx.fire = (t) => (L[t] || []).forEach((f) => f({}));
  ctx.mwNew = () => { ctx.S.mode = 'mw'; ctx.NS.scene = 'mw'; return ctx.NS.mw = { x: 0, z: 0, yaw: Math.PI, t: 0, cd: 0, laughs: 100, over: false, fall: null, dash: null, dashCd: 0, slapT: 0, still: 0, moving: false, hurtT: 0, space: 'ring', tips: [], tip: '', pieOn: false, wantK: '', wantMouse: null, wantT: 0 }; };
  const fire = (t, code, repeat) => (L[t] || []).forEach((f) => f({ code, repeat: !!repeat, timeStamp: ctx.T * 1000, preventDefault() {}, altKey: false, ctrlKey: false, metaKey: false }));
  // a keyboard: only the key pressed last repeats (after 0.5 s, then 30 times a second), as Windows and macOS do
  const held = new Set(); let last = '', nextRep = 0;
  ctx.kb = { down(c) { held.add(c); last = c; nextRep = ctx.T + 0.5; fire('keydown', c, false); }, up(c) { held.delete(c); if (last === c) last = ''; fire('keyup', c); },
    tap(c) { this.down(c); this.up(c); }, tick(dt) { ctx.T += dt; if (last && ctx.T >= nextRep) { nextRep = ctx.T + 1 / 30; fire('keydown', last, true); } } };
  return ctx;
}
const run = (c, secs, step) => { for (let t = 0; t < secs; t += 1 / 60) { c.kb.tick(1 / 60); if (step) step(1 / 60); } };
const A = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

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
