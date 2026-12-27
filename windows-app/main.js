// Manong Diver as an app: one window that shows the game from its own folder. It never uses the internet.
'use strict';
const { app, BrowserWindow, Menu, dialog, ipcMain, protocol, screen, session, shell } = require('electron');
const fs = require('fs');
const path = require('path');

const GAME = path.join(__dirname, 'game');
const HOME = 'app://game/index.html';
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.woff2': 'font/woff2' };
const RULES = "default-src 'self'; connect-src 'self' data: blob:; img-src 'self' data: blob:; media-src 'self' data: blob:; font-src 'self' data:; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'; worker-src 'self' blob:; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'";

// Did the last start get as far as the menu? If not, this one uses the graphics card in the most careful way, exactly as a browser would
const starting = path.join(app.getPath('userData'), 'starting'), begun = Date.now();
let failed = 0; try { failed = Math.min(9, parseInt(fs.readFileSync(starting, 'utf8'), 10) || 0); } catch { /* the last start was fine */ }
const careful = failed > 0, count = (n) => { try { if (n) fs.writeFileSync(starting, String(n)); else fs.rmSync(starting, { force: true }); } catch { /* the disk is full or locked */ } };
if (!careful) { // a computer with two graphics chips must use the fast one
  app.commandLine.appendSwitch('force_high_performance_gpu');
  app.commandLine.appendSwitch('ignore-gpu-blocklist');
}
app.commandLine.appendSwitch('disable-gpu-watchdog'); // on the very first start a slow graphics driver may be busy for longer than a web page ever is
// A short list of what happened during this start, to find out why the game does not run somewhere. It stays on this computer and is written anew every time
const notes = path.join(app.getPath('userData'), 'log.txt'); let lines = 0;
const note = (s) => { if (++lines > 200) return; try { fs[lines === 1 ? 'writeFileSync' : 'appendFileSync'](notes, `${((Date.now() - begun) / 1000).toFixed(1)} s  ${s}\r\n`); } catch { /* no notes then */ } };
// Nothing in here may go online: no name is ever looked up, and no proxy is asked
app.commandLine.appendSwitch('host-resolver-rules', 'MAP * ~NOTFOUND');
app.commandLine.appendSwitch('no-proxy-server');
app.commandLine.appendSwitch('disable-background-networking');
app.commandLine.appendSwitch('disable-component-update');
if (!app.commandLine.hasSwitch('no-sandbox')) app.enableSandbox(); // the game runs in a closed box: it cannot reach your files, your camera or your microphone

// Browsers do not let a page from the disk load its own modules, so the game gets an address of its own
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true, codeCache: true } }]);
async function serve(request) {
  let name;
  try { name = decodeURIComponent(new URL(request.url).pathname); } catch { return new Response(null, { status: 400 }); }
  const file = path.normalize(path.join(GAME, name === '/' ? 'index.html' : name));
  if (!file.startsWith(GAME + path.sep)) return new Response(null, { status: 403 });
  try {
    const body = await fs.promises.readFile(file);
    return new Response(body, { headers: { 'content-type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream', 'content-length': String(body.length), 'content-security-policy': RULES } });
  } catch { return new Response(null, { status: 404 }); }
}

// How the window stood the last time
const memory = () => path.join(app.getPath('userData'), 'window.json');
let atMenu = false, how = { full: false, size: 'page', box: null }, win = null, busy = 0;
const recall = () => { try { const o = JSON.parse(fs.readFileSync(memory(), 'utf8')); how = { full: o.full === true, size: /^(page|own|\d{3,4}x\d{3,4})$/.test(o.size) ? o.size : 'page', box: good(o.box) }; } catch { /* the first time */ } };
const remember = () => { try { fs.writeFileSync(memory(), JSON.stringify(how)); } catch { /* the disk is full or locked: the window just starts at its usual size */ } };
const good = (b) => (b && [b.x, b.y, b.w, b.h].every(Number.isFinite) && b.w >= 200 && b.h >= 150 ? { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.w), h: Math.round(b.h) } : null);

function place() {
  busy = Date.now() + 700; // the events of the next moment come from here, not from the player
  if (how.full) { if (!win.isFullScreen()) win.setFullScreen(true); return; }
  if (win.isFullScreen()) win.setFullScreen(false);
  if (how.size === 'page') { win.maximize(); return; }
  if (win.isMaximized()) win.unmaximize();
  const asked = /^(\d+)x(\d+)$/.exec(how.size);
  if (how.size === 'own' && how.box) {
    const { x, y, w, h } = how.box, a = screen.getDisplayMatching({ x, y, width: w, height: h }).workArea, W = Math.min(w, a.width), H = Math.min(h, a.height);
    win.setBounds({ x: Math.max(a.x, Math.min(x, a.x + a.width - W)), y: Math.max(a.y, Math.min(y, a.y + a.height - H)), width: W, height: H });
    return;
  }
  const a = screen.getDisplayMatching(win.getBounds()).workArea;
  const w = asked ? +asked[1] : a.width * 0.7, h = asked ? +asked[2] : a.height * 0.7;
  win.setContentSize(Math.round(Math.min(w, a.width)), Math.round(Math.min(h, a.height - 40)));
  win.center();
}

function moved(size) { // the player changed the window by hand
  if (Date.now() < busy || !win || win.isFullScreen() || win.isMinimized()) return;
  const b = win.getBounds();
  how = { full: false, size, box: size === 'own' ? { x: b.x, y: b.y, w: b.width, h: b.height } : how.box };
  remember();
  win.webContents.send('size', size, how.box);
}

function open() {
  recall();
  win = new BrowserWindow({
    width: 1280, height: 720, minWidth: 640, minHeight: 400, useContentSize: true, show: false, backgroundColor: '#04222e', title: 'Manong Diver', icon: path.join(__dirname, 'icon.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true, nodeIntegration: false, spellcheck: false, webviewTag: false, backgroundThrottling: false, devTools: !app.isPackaged },
  });
  let shown = false; const show = () => { if (shown || !win) return; shown = true; place(); win.show(); win.focus(); }; win.once('ready-to-show', show); setTimeout(show, 1500);
  win.on('enter-full-screen', () => win.webContents.send('full', true));
  win.on('leave-full-screen', () => win.webContents.send('full', false));
  win.on('maximize', () => moved('page'));
  let wait = null;
  for (const n of ['resize', 'move']) win.on(n, () => { clearTimeout(wait); wait = setTimeout(() => { if (win && !win.isMaximized()) moved('own'); }, 400); });
  win.on('page-title-updated', (e) => e.preventDefault());
  win.on('closed', () => { clearTimeout(wait); win = null; });

  const page = win.webContents;
  page.setWindowOpenHandler(({ url }) => { if (/^https?:\/\//.test(url)) shell.openExternal(url); return { action: 'deny' }; }); // the sources of the facts and photos open in the player's own browser
  page.on('will-navigate', (e, url) => { if (!url.startsWith('app://game/')) e.preventDefault(); });
  page.on('render-process-gone', async (e, why) => {
    note(`the page stopped: ${why.reason}`); if (why.reason === 'clean-exit' || !win) return;
    const { response } = await dialog.showMessageBox(win, { type: 'warning', title: 'Manong Diver', message: 'The game stopped.', detail: 'Your progress is saved. If this keeps happening, choose a lower quality in Settings, under Graphics.', buttons: ['Start again', 'Close'], defaultId: 0, cancelId: 1 });
    if (response === 0 && win) win.loadURL(HOME); else app.quit();
  });
  page.on('console-message', (e) => { if (e.level === 'error' || /Not ready|Left out|not quite ready|could not/i.test(e.message)) note(`${e.level}: ${e.message.slice(0, 300)}`); });
  page.on('will-attach-webview', (e) => e.preventDefault());
  win.loadURL(HOME);
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  count(failed + 1); note(`Manong Diver ${app.getVersion()}, Electron ${process.versions.electron}, ${process.platform} ${process.getSystemVersion()}${careful ? `, careful start (${failed})` : ''}`);
  app.on('child-process-gone', (e, d) => { // the part that talks to the graphics card stopped before the menu was there: once more, carefully
    note(`${d.type} stopped: ${d.reason} ${d.exitCode}`); if (d.type !== 'GPU' || d.reason === 'clean-exit' || atMenu || careful) return; app.relaunch(); app.exit(0);
  });
  app.whenReady().then(() => {
    Menu.setApplicationMenu(null); // its shortcuts, such as Ctrl + W, would close the game in the middle of a dive
    protocol.handle('app', serve);
    const s = session.defaultSession;
    s.setSpellCheckerEnabled(false); // it would fetch a word list
    s.webRequest.onBeforeRequest((d, answer) => answer({ cancel: !/^(app|blob|data|devtools):/.test(d.url) }));
    const allowed = ['pointerLock', 'fullscreen']; s.setPermissionRequestHandler((w, what, answer) => answer(allowed.includes(what))); s.setPermissionCheckHandler((w, what) => allowed.includes(what)); s.setDevicePermissionHandler(() => false);
    s.on('will-download', (e) => e.preventDefault()); // the game never saves a file on your computer
    ipcMain.on('full?', (e) => { e.returnValue = !!win && (how.full || win.isFullScreen()); });
    ipcMain.on('window', (e, full, size, box) => {
      const next = { full: full === true, size: /^(page|own|\d{3,4}x\d{3,4})$/.test(size) ? size : 'page', box: good(box) || how.box };
      if (next.full === how.full && next.size === how.size) return;
      how = next; remember(); if (win) place();
    });
    ipcMain.on('ready', (e, what, about) => {
      note(`${what === 'all' ? 'the whole game is ready' : 'the menu is there'} ${about}`); if (what !== 'all') { atMenu = true; count(0); } else if (win) win.webContents.setBackgroundThrottling(true); // from now on it rests while you use another window
    });
    ipcMain.on('quit', () => app.quit());
    open();
  });
  app.on('window-all-closed', () => app.quit());
}
