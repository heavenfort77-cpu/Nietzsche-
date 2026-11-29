// Session 52: dry run of web/gpu_night1.mjs's night-7 scenes on a Linux runner (tools/probe_ci.sh "step0/dry_gpu_n7.cjs"), software GL, so the new
// scenes are known to set up and stay in the Mirror World before the Mac `gpu` job times them. Counts only, no frame-time gates.
// Installs puppeteer-core in /tmp/pp and links it into web/node_modules (gpu_night1.mjs imports it as an ES module, which ignores NODE_PATH).
// Ends with gpu_night1's own "RESULT gpu dry n7 n of m pass"; exits with its code.
const path = require('path'), fs = require('fs'), { execSync, spawnSync } = require('child_process');
const WEB = path.join(__dirname, '..');
execSync('npm i --prefix /tmp/pp --no-save puppeteer-core > /dev/null 2>&1');
fs.mkdirSync(path.join(WEB, 'node_modules'), { recursive: true });
const link = path.join(WEB, 'node_modules', 'puppeteer-core');
try { fs.rmSync(link, { recursive: true, force: true }); } catch (e) { /* none */ }
fs.symlinkSync('/tmp/pp/node_modules/puppeteer-core', link);
const r = spawnSync('node', ['gpu_night1.mjs', 'step0'], {
  cwd: WEB, stdio: 'inherit',
  env: Object.assign({}, process.env, { DRY_N7: '1', CHROME: process.env.CHROME || '/usr/bin/google-chrome', EXTRA_ARGS: '--use-angle=swiftshader --enable-unsafe-swiftshader' }),
});
process.exit(r.status === null ? 2 : r.status);
