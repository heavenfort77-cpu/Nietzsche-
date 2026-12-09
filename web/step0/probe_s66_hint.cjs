// Session 66 batch 2 (owner 10 Dec 06:50: "A clearer hint on where to go after each act would also help."): the page's own walk code in Node, no browser.
// The player does only what the line on screen says: holds the key it names, lets go at each camera cut, reads the next line. He must reach the
// dressing room's way out, then the mirror wall. A line that names no key is followed by the key its words point at (down = S, left = A).
// Usage: node web/step0/probe_s66_hint.cjs [page.html]. Ends with RESULT s66 hint n of m pass.
const fs = require('fs'), vm = require('vm'), path = require('path');
const src = fs.readFileSync(process.argv[2] || path.join(__dirname, 'night1.html'), 'utf8');
let pass = 0, all = 0;
const report = (ok, name, info) => { all++; if (ok) pass++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name} | ${JSON.stringify(info)}`); };
function cut(start) {
  const i = src.indexOf('\n' + start);
  if (i < 0) throw new Error('not in the page: ' + start);
  const line = src.slice(i + 1, src.indexOf('\n', i + 1));
  if (/\}\s*$/.test(line) && /^function/.test(line)) return line;
  const m = /\n\}\)?;?[^\n]*/g; m.lastIndex = i + 1;
  const e = m.exec(src);
  return src.slice(i + 1, e.index + e[0].length);
}
const opt = (s) => { try { return cut(s); } catch (e) { return ''; } };
(async () => {
  const THREE = await import(path.join(__dirname, 'lib', 'build', 'three.module.js'));
  const data = JSON.parse(fs.readFileSync(path.join(__dirname, 'walk', 'plates', 'shots.json')));
  const world = (touch) => {
    const c = { THREE, Math, console, n1: true, NO_HIDE: [], input: { kx: 0, ky: 0, tx: 0, ty: 0 }, tmp: new THREE.Vector3(), camera: new THREE.PerspectiveCamera(58, 16 / 9, 0.1, 60), NS: { verbs: { fall: true, trip: true, take: true }, touch: !!touch, scene: 'back' },
      S: { data, back: true, shot: '', x: 0, y: 0, hold: false, holdAng: 0, dirX: 0, dirZ: -1, wantYaw: 0, speed: 0.764, mood: { tempo: 0.78 }, turnSide: 0, ended: false, shotList: Object.keys(data.shots).map((name) => Object.assign({ name }, data.shots[name])) },
      crew: [], performers: [] };
    c.cutTo = (n) => { if (c.S.shot === n) return; const s = data.shots[n]; c.S.shot = n; c.cuts = (c.cuts || 0) + 1; c.camera.position.fromArray(s.pos); c.camera.fov = s.fov; c.camera.updateProjectionMatrix(); c.camera.lookAt(...s.look); c.camera.updateMatrixWorld(); };
    c.el = { }; vm.createContext(c);
    const names = src.slice(src.indexOf('const KEY_NAMES'), src.indexOf('\n', src.indexOf('};', src.indexOf('const KEY_NAMES'))));
    vm.runInContext([cut('const CONFIG = Object.freeze({'), cut('const N1 = Object.freeze({'), names, 'function keyName', 'function inRect', 'function crewRadius', 'function free(', 'function stickCurve', 'function moveInput', 'function stepMove', 'function walkTurn(',
      'function walkTurnFree', 'function walkTurnSide', 'function inShotFrame', 'function pickShot'].map((x) => /^function/.test(x) ? cut(x) : x).concat(opt('function goalLine'), opt('function backBend')).join('\n') + '\n;this.CONFIG = CONFIG; this.N1 = N1;', c);
    for (const m of c.N1.crew) c.crew.push({ cd: m, x: m.at[0], y: m.at[1] });
    c.performers.push({ x: c.N1.wfAt[0], y: c.N1.wfAt[1] });
    c.line = (k) => c.goalLine ? vm.runInContext(`goalLine(${JSON.stringify(k)})`, c) : c.N1.goalText[k] || '';
    return c;
  };
  const keyOf = (t) => { const m = /\b(?:Hold|Press) ([WASD])\b/.exec(t); return m ? m[1] : /down/.test(t) ? 'S' : /left/.test(t) ? 'A' : /right/.test(t) ? 'D' : ''; };
  const DIR = { W: [0, 1], S: [0, -1], A: [-1, 0], D: [1, 0] };
  const walk = (c, pick, secs) => {
    c.S.x = c.CONFIG.backStart[0]; c.S.y = c.CONFIG.backStart[1]; c.cutTo('entrance');
    let cuts = c.cuts, key = '', t = 0; const log = [];
    for (; t < secs && c.S.y > c.CONFIG.backEndY; t += 1 / 60) {
      if (!key || c.cuts !== cuts) { cuts = c.cuts; c.input.kx = c.input.ky = 0; c.moveInput(1 / 60); key = pick(c.S.shot); log.push(`${c.S.shot}:${key}`); }
      [c.input.kx, c.input.ky] = DIR[key] || [0, 0];
      const m = c.moveInput(1 / 60); if (m) c.stepMove(m, 1 / 60);
      c.pickShot();
    }
    return { out: c.S.y <= c.CONFIG.backEndY, secs: +t.toFixed(1), at: [+c.S.x.toFixed(2), +c.S.y.toFixed(2)], log };
  };
  { const c = world(), r = walk(c, (s) => keyOf(c.line('back' + s)), 25);
    report(r.out, 'H1 a newcomer who does what the lines say, key by key, gets out of the wings', Object.assign(r, { lines: ['backentrance', 'backwings'].map((k) => c.line(k)) })); }
  // H6 whichever of the two keys he tries, held all the way or pressed again after the cut, from either side of the entrance
  { const bad = [];
    for (const key of ['S', 'A']) for (const again of [false, true]) for (const x of [-1.25, -1.8, -0.8]) {
      const c = world(); c.S.x = x; c.S.y = c.CONFIG.backStart[1]; c.cutTo('entrance'); let t = 0, cuts = c.cuts, k = 'S';
      for (; t < 25 && c.S.y > c.CONFIG.backEndY; t += 1 / 60) {
        if (c.cuts !== cuts) { cuts = c.cuts; if (again || key !== k) { c.input.kx = c.input.ky = 0; c.moveInput(1 / 60); } k = key; }
        [c.input.kx, c.input.ky] = DIR[k]; const m = c.moveInput(1 / 60); if (m) c.stepMove(m, 1 / 60); c.pickShot();
      }
      if (c.S.y > c.CONFIG.backEndY) bad.push({ key, again, x, at: [+c.S.x.toFixed(2), +c.S.y.toFixed(2)] }); else if (key === 'S' && !again && x === -1.25) console.log('INFO S held all the way: s ' + t.toFixed(2));
    }
    report(!bad.length, 'H6 down or left, held through the cut or pressed again after it: out of the wings', { bad }); }
  // H7 the bend never takes over: up and right still turn him round
  { const c = world(); c.cutTo('wings'); c.S.x = -0.8; c.S.y = 11.5; const y0 = c.S.y, d = []; for (const k of ['W', 'D']) { c.input.kx = c.input.ky = 0; c.moveInput(1 / 60); [c.input.kx, c.input.ky] = DIR[k]; c.moveInput(1 / 60); d.push(+(-c.S.dirZ).toFixed(2)); }
    report(d[0] > 0.2 && d[1] > 0.2, 'H7 up and right still walk him away from the way out', { awayPerM: d }); }
  { const c = world(), L = ['backentrance', 'backwings'].map((k) => c.line(k));
    report(L.every((t) => /\b(Hold|Press) [A-Z]/.test(t)), 'H2 on a keyboard both walk-back lines name the key', { L });
    const p = world(true), T = ['backentrance', 'backwings'].map((k) => p.line(k));
    report(T.every((t) => !/\b(Hold|Press) /.test(t) && /Drag/.test(t)), 'H3 on a phone they name the drag, no key', { T }); }
  // the room: from each wall, what the line and the buttons say leads to the mirror
  for (const touch of [false, true]) {
    const c = world(touch), order = c.CONFIG.roomOrder, bad = [], L = {};
    for (const w of order) {
      const t = L[w] = c.line('room_' + w);
      if (w === 'mirror') { if (!/face the mirror/i.test(t)) bad.push(w); continue; }
      const left = /left/.test(t), n = /two walls/.test(t) ? 2 : 1, i = (order.indexOf(w) + (left ? 1 : -1) * n + order.length * 2) % order.length;
      const lead = c.N1.roomLead && c.N1.roomLead[w];
      if (!t || left === /right/.test(t) || order[i] !== 'mirror' || lead !== (left ? 'L' : 'R') || /\{/.test(t)) bad.push(w);
    }
    report(!bad.length, `H4 the room, ${touch ? 'phone' : 'keys'}: from every wall the line and the lit button lead to the mirror`, { bad, L });
  }
  { const c = world(), W = c.N1.wayArrow || {};
    const ok = ['backentrance', 'backwings'].every((k) => W[k] && W[k][0] > 3 && W[k][0] < 97 && W[k][1] > 10 && W[k][1] < 95);
    let side = null; if (W.backwings) { c.cutTo('wings'); c.S.x = -1.25; c.S.y = 13; const v = new THREE.Vector3(0, 0, -8.4).project(c.camera); side = [Math.round((v.x + 1) * 50), Math.round((1 - v.y) * 50)]; }
    report(ok && side && Math.hypot(W.backwings[0] - side[0], W.backwings[1] - side[1]) < 12, 'H5 the arrow in the wings stands at the way out (percent of the picture)', { arrow: W.backwings, wayOut: side }); }
  console.log(`RESULT s66 hint ${pass} of ${all} pass`);
  process.exit(pass === all ? 0 : 1);
})();
