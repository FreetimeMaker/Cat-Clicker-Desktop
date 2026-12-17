const { app, BrowserWindow, ipcMain, Menu, net, protocol } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const entry = 'cat-clicker://app/index.html';
protocol.registerSchemesAsPrivileged([
  { scheme: 'cat-clicker', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } },
]);
let window;
let flush = () => {};

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (window?.isMinimized()) window.restore();
    window?.focus();
  });
  app.whenReady().then(start).catch(error => {
    console.error(error);
    app.exit(1);
  });
  app.on('before-quit', () => flush());
  app.on('window-all-closed', () => app.quit());
}

async function start() {
  const { newGame, restore, earn, buy, accrue } = await import('./game.mjs');
  const directory = app.getPath('userData');
  const save = path.join(directory, 'save-v1.json');
  let game = newGame();
  let dirty = false;
  let warning = '';
  let readOnly = false;
  try {
    game = restore(JSON.parse(fs.readFileSync(save, 'utf8')));
  } catch (error) {
    if (error.code !== 'ENOENT') {
      readOnly = true;
      warning = 'Save could not be loaded. The original file is unchanged; this session will not save.';
      console.error(error);
    }
  }
  const snapshot = () => ({ game, warning });
  const publish = () => {
    if (window && !window.isDestroyed()) window.webContents.send('game:state', snapshot());
  };
  const update = next => {
    if (game === next) return false;
    game = next;
    dirty = true;
    publish();
    return true;
  };
  flush = () => {
    if (!dirty || readOnly) return;
    const previousWarning = warning;
    try {
      fs.mkdirSync(directory, { recursive: true });
      fs.writeFileSync(`${save}.tmp`, JSON.stringify(game), { mode: 0o600 });
      fs.renameSync(`${save}.tmp`, save);
      dirty = false;
      warning = '';
    } catch (error) {
      warning = 'Could not save progress. The app will try again.';
      console.error(error);
    }
    if (warning !== previousWarning) publish();
  };

  protocol.handle('cat-clicker', request => {
    const url = new URL(request.url);
    const file = url.pathname.slice(1);
    if (url.host !== 'app' || !/^(?:index\.html|style\.css|renderer\.js|game\.mjs|assets\/images\/cat\d+\.(?:jpg|jpeg|png|webp)|assets\/sounds\/(?:Click|Buy[1-3])\.mp3)$/.test(file)) {
      return new Response(null, { status: 404 });
    }
    return net.fetch(pathToFileURL(path.join(__dirname, file)).href);
  });
  Menu.setApplicationMenu(null);
  window = new BrowserWindow({
    width: 1080, height: 760, minWidth: 620, minHeight: 540,
    title: 'Cat Clicker', backgroundColor: '#181426', icon: path.join(__dirname, 'assets/icon.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'), nodeIntegration: false, contextIsolation: true, sandbox: true },
  });
  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  window.webContents.on('will-navigate', event => event.preventDefault());
  window.webContents.session.setPermissionRequestHandler((_contents, _permission, callback) => callback(false));
  const handle = (channel, handler) => ipcMain.handle(`game:${channel}`, (event, value) => {
    if (event.sender !== window.webContents || event.senderFrame !== window.webContents.mainFrame ||
        event.senderFrame.url !== entry) throw new Error('Unexpected game message sender');
    return handler(value);
  });
  handle('load', snapshot);
  handle('click', () => update(earn(game)));
  handle('buy', index => update(buy(game, index)));
  handle('mute', () => update({ ...game, muted: !game.muted }));

  let previous = performance.now();
  const resetClock = () => { previous = performance.now(); };
  for (const event of ['show', 'hide', 'minimize', 'restore']) window.on(event, resetClock);
  const ticker = setInterval(() => {
    const now = performance.now();
    if (window.isVisible() && !window.isMinimized()) update(accrue(game, Math.floor(now) - Math.floor(previous)));
    previous = now;
  }, 250);
  const autosave = setInterval(flush, 3000);
  window.on('close', flush);
  window.on('closed', () => { clearInterval(ticker); clearInterval(autosave); window = undefined; });
  await window.loadURL(entry);
}
