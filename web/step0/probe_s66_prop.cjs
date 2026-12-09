// Session 66 batch 3 (owner 10 Dec 07:45 "prop and go"): the prop goes into the Mirror with him. The page's own code in Node, no browser.
// Usage: node web/step0/probe_s66_prop.cjs [page.html]; MUT=<name> breaks one rule on purpose (the run must then FAIL).
// Ends with RESULT s66 prop n of m pass.
const { world, run, src } = require('./s66_world.cjs'), vm = require('vm');
let pass = 0, all = 0;
const report = (ok, name, info) => { all++; if (ok) pass++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name} | ${JSON.stringify(info)}`); };
const MUTS = {
  relay: ['if (!M.propLaid) M.propLay = true;', 'M.propLay = true;'], dive: ['d < P.r && !M.fall &&', 'd < P.r &&'], atonce: ['M.propLaid = M.propOn = M.propIn = true;', 'M.propLaid = M.propOn = true; M.propIn = false;'],
  again: ['f.cling || f.tripped ||', 'f.cling ||'], perf: ["f.kind === 'performer' || !f.alive", '!f.alive'], steer: ['else if (M.downT > 0) moving = false;', ''], gag: ['M.fall || M.downT > 0 || M.cd > 0', 'M.fall || M.cd > 0'],
  carry: ['  propOut(M);\n  M.space = leg.style;', '  M.space = leg.style;'], gnaw: ['M.fall || M.downT > 0 || M.slapT > 0 ? 0', 'M.fall || M.slapT > 0 ? 0'],
};
if (process.env.MUT) {
  const fs = require('fs'), [a, b] = MUTS[process.env.MUT], f = `/tmp/s66_prop_${process.env.MUT}.html`;
  if (src.split(a).length !== 2) throw new Error('mutation text not found once: ' + a);
  fs.writeFileSync(f, src.replace(a, b));
  const r = require('child_process').spawnSync('node', [__filename, f], { env: { ...process.env, MUT: '' }, encoding: 'utf8' });
  fs.unlinkSync(f);
  console.log(`${r.status ? 'PASS' : 'FAIL'} mutation ${process.env.MUT} is caught | ${(r.stdout.match(/^FAIL [^|]*/m) || [''])[0]}`);
  process.exit(r.status ? 0 : 1);
}
const start = (act) => { const c = world(); c.NS.act = act || 'sweep'; const M = c.mwNew(); c.step = (dt) => { if (M.cd > 0) M.cd -= dt; c.mwClown(M, dt); c.propStep(M); for (const f of c.foes) if (f.escT > 0) f.escT -= dt; }; return [c, M]; };
// he drops walking down (toward +z); the prop lies where he lands
const laid = (act) => { const [c, M] = start(act); c.kb.down('KeyS'); run(c, 0.2, c.step); c.kb.tap('Space'); run(c, 0.6, c.step); c.kb.up('KeyS'); return [c, M]; };
{ const [c, M] = laid(), x = M.propX, z = M.propZ; run(c, 0.3, c.step); const on = M.propOn; c.kb.tap('Space'); run(c, 1, c.step);
  report(on && Math.abs(z - 2) < 1 && M.propX === x && M.propZ === z, 'P1 the first Drop leaves the prop where he lands; the second does not move it', { on, at: [+x.toFixed(2), +z.toFixed(2)], after: [+M.propX.toFixed(2), +M.propZ.toFixed(2)] }); }
{ const [c, M] = laid(); M.x = M.propX; M.z = M.propZ; M.propIn = true; run(c, 1, c.step); report(M.propOn && !(M.downT > 0), 'P2 standing up on it where he landed does not trip him', { downT: M.downT }); }
// he walks off it, comes back: down hisSecs, no steering, no gag, the gnaw's clock still; then up and walking
const back = (c, M) => { M.x = M.propX; M.z = M.propZ + 1.5; run(c, 0.1, c.step); c.kb.down('KeyW'); let t = 0; for (; t < 2 && !(M.downT > 0); t += 1 / 60) run(c, 1 / 60, c.step); return t; };
{ const [c, M] = laid(); back(c, M); const d0 = M.downT, z0 = M.z, l0 = c.drained; let t = 0, still = 0, z1 = M.z; c.kb.tap('KeyJ'); for (; t < 3 && M.downT > 0; t += 1 / 60) { run(c, 1 / 60, c.step); still = Math.max(still, M.still); if (M.downT > 0) z1 = M.z; if (t > 0.3 && t < 0.35) c.kb.tap('KeyJ'); }
  const spent = c.drained - l0; run(c, 0.5, c.step);
  report(d0 > 0.9 && Math.abs(t - c.N1.prop.hisSecs) < 0.06 && Math.abs(z1 - z0) < 0.01 && spent === 0 && still === 0 && M.z < z1 - 0.3, 'P3 crossing it himself: down 1 s, no steering, no gag, the gnaw does not count it, then he walks', { secs: +t.toFixed(2), slid: +(z1 - z0).toFixed(3), spent, still, walkedAfter: +(z1 - M.z).toFixed(2) }); }
{ const [c, M] = laid(); back(c, M); run(c, 2.5, c.step); const n = M.downT; report(M.z < M.propZ - 0.8 && !(n > 0), 'P4 walking on over it trips him once, not again and again', { z: +M.z.toFixed(2), prop: +M.propZ.toFixed(2), downT: n }); }
{ const [c, M] = laid(); M.x = M.propX; M.z = M.propZ + 1; run(c, 0.05, c.step); M.propIn = false; c.kb.down('KeyW'); run(c, 0.03, c.step); c.kb.tap('Space'); let tripped = false; for (let t = 0; t < 0.6; t += 1 / 60) { run(c, 1 / 60, c.step); tripped = tripped || M.downT > 0; }
  report(!tripped && M.z < M.propZ - 0.6, 'P5 a Drop dives over it safely', { tripped, past: +(M.propZ - M.z).toFixed(2) }); }
{ const [c, M] = laid(); run(c, 0.1, c.step); const bad = [];
  for (const kind of ['whisper', 'stare', 'shame', 'sergeant', 'weigher', 'neighbour', 'double']) { c.foes.length = 0; c.knocks = 0; const f = { kind, alive: true, x: M.propX + 0.4, z: M.propZ, escT: 0 }; c.foes.push(f); run(c, 4.5, c.step); if (c.knocks !== 1) bad.push([kind, c.knocks]); }
  report(!bad.length, 'P6 each kind that walks goes down on it once a night', { bad }); }
{ const [c, M] = laid(); run(c, 0.1, c.step); c.knocks = 0; c.foes.push({ kind: 'light', alive: true, x: M.propX, z: M.propZ, escT: 0 }, { kind: 'performer', alive: true, x: M.propX, z: M.propZ, escT: 0 }, { kind: 'shame', alive: true, cling: true, x: M.propX, z: M.propZ, escT: 0 }, { kind: 'whisper', alive: false, x: M.propX, z: M.propZ, escT: 0 }); run(c, 1, c.step);
  report(c.knocks === 0, 'P7 not the Light, the Performer, a Shame on his back or one that is gone', { knocks: c.knocks }); }
{ const enter = /function mwEnterLeg\(M\) \{[\s\S]{0,200}/.exec(src); const [c, M] = laid(); back(c, M); c.propOut(M); run(c, 0.2, c.step); c.kb.tap('Space'); run(c, 1, c.step);
  report(!M.propOn && !(M.downT > 0) && /propOut\(M\);/.test(enter[0]), 'P8 a new space: it stays behind, he is on his feet, and it is not laid twice', { propOn: M.propOn, downT: M.downT }); }
{ const [c, M] = start(); c.kb.tap('Space'); run(c, 0.3, c.step); M.cutting = true; run(c, 0.4, c.step); const a = M.propLaid; M.cutting = false; c.propOut(M); c.kb.tap('Space'); run(c, 0.7, c.step);
  report(!a && M.propOn, 'P9 a Drop that ends in a doorway keeps it for the next space', { laidInDoor: a, then: M.propOn }); }
{ const [c] = start(); const words = ['fall', 'sweep', 'scale', 'drill', 'trade', ''].map((a) => { c.NS.act = a; return vm.runInContext('propWord(N1.propTip)', c); });
  report(words.every((w) => w && !/\{|undefined/.test(w)), 'P10 every act has its prop and its words', { first: words[0] }); }
{ const t = Number(/hisSecs: ([\d.]+)/.exec(src)[1]), held = Number(/escHold: ([\d.]+)/.exec(src)[1]); report(t === 1 && held === 2, 'P11 a figure is down 2 s, he is down 1 s', { his: t, figure: held }); }
console.log(`RESULT s66 prop ${pass} of ${all} pass`);
process.exit(pass === all ? 0 : 1);
