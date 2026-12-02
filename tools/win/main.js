// Mirror for Windows: the shipped single-file game (game/index.html, built by tools/bundle_single.py) in its own window, offline.
// Served on a fixed custom origin (app://mirror) so saves in localStorage persist between launches (a random local port would lose them).
const { app, BrowserWindow, protocol, shell, screen } = require('electron');
const path = require('path');
const fs = require('fs');

// window size at launch (the game's own 16:9 frame)
const WIN_W = 1280;
// window height at launch
const WIN_H = 720;
// room kept for the title bar and borders when the screen is smaller than the window
const FRAME_ROOM = 48;
// the one origin the game runs on
const ORIGIN = 'app://mirror';

protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true } }]);

if (!app.requestSingleInstanceLock()) app.quit();

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.glb': 'model/gltf-binary', '.ktx2': 'image/ktx2', '.wasm': 'application/wasm' };
const ROOT = path.join(__dirname, 'game');

function serve() {
  protocol.handle('app', (req) => {
    const u = new URL(req.url);
    let rel = decodeURIComponent(u.pathname);
    if (rel === '/' || rel === '') rel = '/index.html';
    const f = path.normalize(path.join(ROOT, rel));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return new Response('', { status: 404 });
    return new Response(fs.readFileSync(f), { status: 200, headers: { 'Content-Type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream' } });
  });
}

// 1280x720 where the screen has room; on a smaller screen (a 1366x768 laptop, say) the largest 16:9 window that fits its work area
function launchSize() {
  const a = screen.getPrimaryDisplay().workAreaSize;
  const h = Math.min(WIN_H, a.height - FRAME_ROOM, Math.floor((a.width - 16) * 9 / 16));
  return { width: Math.round(h * 16 / 9), height: h };
}

function open() {
  const sz = launchSize();
  const w = new BrowserWindow({
    width: sz.width, height: sz.height, useContentSize: true, minWidth: 640, minHeight: 360, backgroundColor: '#000000', title: 'Mirror', autoHideMenuBar: true, show: false,
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, backgroundThrottling: true },
  });
  w.removeMenu();
  w.once('ready-to-show', () => w.show());
  // F11 toggles full screen; Esc stays the game's pause key
  w.webContents.on('before-input-event', (e, i) => { if (i.type === 'keyDown' && i.key === 'F11') { w.setFullScreen(!w.isFullScreen()); e.preventDefault(); } });
  // links never open inside the game window; web links go to the system browser
  w.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:\/\//.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  w.webContents.on('will-navigate', (e, url) => { if (!url.startsWith(ORIGIN + '/')) e.preventDefault(); });
  w.on('page-title-updated', (e) => e.preventDefault());
  w.loadURL(ORIGIN + '/index.html');
  return w;
}

app.on('second-instance', () => { const w = BrowserWindow.getAllWindows()[0]; if (w) { if (w.isMinimized()) w.restore(); w.focus(); } });
app.whenReady().then(() => { serve(); open(); });
app.on('window-all-closed', () => app.quit());
