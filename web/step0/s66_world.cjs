// The page's own input and Mirror World code, cut out of night1.html and run in Node (no browser): the world the s66 probes share.
// The page: argv[2], else night1.html.
const fs = require('fs'), vm = require('vm'), path = require('path');
const src = fs.readFileSync(process.argv[2] || path.join(__dirname, 'night1.html'), 'utf8');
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
const extra = ['function propKind', 'function propWord', 'function propOut', 'function propPut', 'function propStep', 'function propTrip', 'function walkKey', 'function letGoTouch', 'function clownTurn', 'function pressLater', 'function pressKept'].map(opt);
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
    input: { kx: 0, ky: 0, tx: 0, ty: 0, touchId: -1, ox: 0, oy: 0 }, keys: new Set(), foes: [], pool: { pie: {}, prop: { position: { set() {} }, rotation: {} }, propOf: {} }, TIPS: {},
    S: { room: false, running: true, ended: false, hold: false, holdAng: 0, basisX: 0, basisZ: -1, dirX: 0, dirZ: -1, wantYaw: Math.PI, speed: 0.764, mode: '', mood: {} },
    NS: { paused: false, scene: 'walk', A: null, card: null, wf: null, acts: [], bought: ['dash'], pies: 3, mw: null, night: 1 },
    chars: { clown: { walk: clip(), idle: clip(), slapClip: { duration: 1 }, mixer: { clipAction: clip, update() {} }, root: { position: V(), rotation: { y: 0 } }, blob: { position: V() }, gp: { kind: '' } } },
    camera: { getWorldDirection: (v) => { v.x = 0; v.z = -1; } }, tmp: { x: 0, z: 0 }, mwScene: { add() {}, remove() {} }, mwCam: {}, mwTmp: {},
    tone() {}, tip() {}, mwSpent() {}, mwDrain(n) { ctx.drained = (ctx.drained || 0) + n; }, hitFoe() {}, escKnock(f) { f.escT = ctx.N1.escHold; ctx.knocks = (ctx.knocks || 0) + 1; }, nearestFoe: () => null, gpStart() {}, gpStop() {}, gpEval: () => false, gpApply() {}, gpDone: () => true, gpMood: () => ({}), noteFall() {},
    moodRestore() {}, moodApply() {}, setFace() {}, boxRoom: () => null, mwApart() {}, mwCut() {}, doVerb() {}, piePress() {}, pieOffering: () => false, fallPress() { ctx.drops = (ctx.drops || 0) + 1; },
    startLoop() {}, musicHold() {}, cancelAnimationFrame() {}, keyLabel: () => '', bindScene: () => 'mw', turnRoom() {}, setText() {}, goOut() {}, tryEnd() {}, logoOut() {}, smallPress() {}, pickAct() {} };
  vm.createContext(ctx);
  vm.runInContext(parts.concat(inputBlock, fns, extra).join('\n') + '\n;this.CONFIG = CONFIG; this.N1 = N1;', ctx);
  ctx.fire = (t) => (L[t] || []).forEach((f) => f({}));
  ctx.mwNew = () => { ctx.S.mode = 'mw'; ctx.NS.scene = 'mw'; return ctx.NS.mw = { x: 0, z: 0, yaw: Math.PI, t: 0, cd: 0, laughs: 100, over: false, fall: null, dash: null, dashCd: 0, slapT: 0, still: 0, moving: false, hurtT: 0, space: 'ring', tips: [], tip: '', pieOn: false, wantK: '', wantMouse: null, wantT: 0, propLaid: !(ctx.N1.prop && ctx.N1.prop.on), propLay: false, propOn: false, propX: 0, propZ: 0, propIn: true, downT: 0, cutting: false }; };
  const fire = (t, code, repeat) => (L[t] || []).forEach((f) => f({ code, repeat: !!repeat, timeStamp: ctx.T * 1000, preventDefault() {}, altKey: false, ctrlKey: false, metaKey: false }));
  // a keyboard: only the key pressed last repeats (after 0.5 s, then 30 times a second), as Windows and macOS do
  const held = new Set(); let last = '', nextRep = 0;
  ctx.kb = { down(c) { held.add(c); last = c; nextRep = ctx.T + 0.5; fire('keydown', c, false); }, up(c) { held.delete(c); if (last === c) last = ''; fire('keyup', c); },
    tap(c) { this.down(c); this.up(c); }, tick(dt) { ctx.T += dt; if (last && ctx.T >= nextRep) { nextRep = ctx.T + 1 / 30; fire('keydown', last, true); } } };
  return ctx;
}
const run = (c, secs, step) => { for (let t = 0; t < secs; t += 1 / 60) { c.kb.tick(1 / 60); if (step) step(1 / 60); } };
const A = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

module.exports = { world, run, A, SITE, cut, vm, src };
