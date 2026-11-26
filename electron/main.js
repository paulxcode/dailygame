const {
  app,
  BrowserWindow,
  Notification,
  Tray,
  Menu,
  nativeImage,
  ipcMain,
  powerMonitor,
} = require('electron');
const path = require('path');

const isDev = process.argv.includes('--dev');
const iconPath = path.join(__dirname, 'tray.png');

const WINDOW_WIDTH = 688;
const WINDOW_HEIGHT = 800;

const TITLEBAR_HEIGHT = 36;

let mainWindow = null;
let tray = null;
let isQuitting = false;

let reminderTimer = null;
let randomTimer = null;
let reminderState = { enabled: false, time: null, random: false };

const RANDOM_WINDOW_START = 8;
const RANDOM_WINDOW_END = 21;
const RANDOM_MIN_GAP = 50;
const RANDOM_EXTRA_GAP = 60;
const RANDOM_LINES = [
  'Tiny quest check-in: one small task is still a win.',
  'Random save point. What is the next smallest thing?',
  'Hey. Your streak would like a word.',
  'Plot twist: the task takes less time than avoiding it.',
  'Checkpoint reached. Grab one quick one?',
  'Your friendly arcade machine reminding you to play.',
  'A 5 XP task is a 5 XP task. Go get it.',
];
let pendingCount = 0;
let pendingTitle = '';

function showWindow() {
  if (!mainWindow || mainWindow.isDestroyed()) {
    createWindow();
    return;
  }
  if (mainWindow.isMinimized()) mainWindow.restore();
  mainWindow.show();
  mainWindow.focus();
}

function updateTray() {
  if (!tray) return;
  const status =
    pendingCount > 0
      ? `${pendingCount} task${pendingCount === 1 ? '' : 's'} left today`
      : 'All tasks done today';
  tray.setToolTip(`dailygame · ${status}`);
  tray.setContextMenu(
    Menu.buildFromTemplate([
      { label: 'Open dailygame', click: showWindow },
      { label: status, enabled: false },
      { type: 'separator' },
      {
        label: 'Quit',
        click: () => {
          isQuitting = true;
          app.quit();
        },
      },
    ]),
  );
}

function createTray() {
  if (tray) return;
  let image = nativeImage.createFromPath(iconPath);
  if (image.isEmpty()) image = nativeImage.createEmpty();
  tray = new Tray(image);
  tray.on('click', showWindow);
  updateTray();
}

function createWindow() {
  if (mainWindow && !mainWindow.isDestroyed()) {
    showWindow();
    return;
  }
  const win = new BrowserWindow({
    width: WINDOW_WIDTH,
    height: WINDOW_HEIGHT,
    minWidth: WINDOW_WIDTH,
    minHeight: WINDOW_HEIGHT,
    maxWidth: WINDOW_WIDTH,
    maxHeight: WINDOW_HEIGHT,
    useContentSize: true,
    ...(process.platform === 'win32'
      ? {
          titleBarStyle: 'hidden',
          titleBarOverlay: {
            color: '#0e1526',
            symbolColor: '#22d3ee',
            height: TITLEBAR_HEIGHT,
          },
        }
      : {}),
    resizable: false,
    maximizable: false,
    fullscreenable: false,
    backgroundColor: '#020617',
    icon: iconPath,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
    autoHideMenuBar: true,
  });
  mainWindow = win;
  win.setResizable(false);
  win.setMinimumSize(WINDOW_WIDTH, WINDOW_HEIGHT);
  win.setMaximumSize(WINDOW_WIDTH, WINDOW_HEIGHT);
  if (isDev) {
    win.loadURL('http://localhost:5173');
  } else {
    win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }
  win.on('close', (event) => {
    if (isQuitting) return;
    event.preventDefault();
    win.hide();
  });
  win.on('closed', () => {
    if (mainWindow === win) mainWindow = null;
  });
}

function notify(body) {
  if (!Notification.isSupported()) return;
  const notification = new Notification({
    title: 'DAILYGAME',
    body,
    icon: iconPath,
  });
  notification.on('click', () => {
    showWindow();
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('nav:today');
    }
  });
  notification.show();
}

function fireReminder(force = false) {
  if (!force && pendingCount <= 0) return;
  const body = force
    ? 'Notifications are working.'
    : pendingCount === 1
      ? pendingTitle
        ? `Next up: ${pendingTitle}`
        : '1 task left today'
      : `${pendingCount} tasks left today${pendingTitle ? ` · next: ${pendingTitle}` : ''}`;
  notify(body);
}

function fireRandomReminder() {
  if (pendingCount <= 0) return;
  const line = RANDOM_LINES[Math.floor(Math.random() * RANDOM_LINES.length)];
  notify(`${line} ${pendingCount} left today.`);
}

function scheduleRandom() {
  if (randomTimer) clearTimeout(randomTimer);
  randomTimer = null;
  if (!reminderState.random) return;

  const now = new Date();
  const start = new Date(now);
  start.setHours(RANDOM_WINDOW_START, 0, 0, 0);
  const end = new Date(now);
  end.setHours(RANDOM_WINDOW_END, 0, 0, 0);

  let next = new Date(now.getTime() + (RANDOM_MIN_GAP + Math.random() * RANDOM_EXTRA_GAP) * 60000);
  if (next < start) next = new Date(start.getTime() + Math.random() * RANDOM_EXTRA_GAP * 60000);
  if (next > end) {
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(RANDOM_WINDOW_START, 0, 0, 0);
    next = new Date(tomorrow.getTime() + Math.random() * RANDOM_EXTRA_GAP * 60000);
  }

  randomTimer = setTimeout(() => {
    fireRandomReminder();
    scheduleRandom();
  }, Math.max(1000, next.getTime() - now.getTime()));
}

function scheduleReminder() {
  if (reminderTimer) clearTimeout(reminderTimer);
  reminderTimer = null;
  scheduleRandom();
  if (!reminderState.enabled || !reminderState.time) return;

  const [h, m] = reminderState.time.split(':').map(Number);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return;

  const now = new Date();
  const next = new Date();
  next.setHours(h, m, 0, 0);
  if (next <= now) next.setDate(next.getDate() + 1);

  reminderTimer = setTimeout(() => {
    fireReminder();
    scheduleReminder();
  }, Math.max(1000, next.getTime() - now.getTime()));
}

ipcMain.on('reminder:schedule', (_event, state) => {
  reminderState = {
    enabled: !!(state && state.enabled),
    time: (state && state.time) || null,
    random: !!(state && state.random),
  };
  scheduleReminder();
});

ipcMain.on('reminder:pending', (_event, count, title) => {
  pendingCount = Number(count) || 0;
  pendingTitle = typeof title === 'string' ? title : '';
  updateTray();
});

ipcMain.on('reminder:test', () => {
  fireReminder(true);
});

ipcMain.handle('app:autostart:get', () => {
  try {
    return app.getLoginItemSettings().openAtLogin === true;
  } catch {
    return false;
  }
});

ipcMain.handle('app:autostart:set', (_event, enabled) => {
  try {
    app.setLoginItemSettings({ openAtLogin: enabled === true });
    return app.getLoginItemSettings().openAtLogin === true;
  } catch {
    return false;
  }
});

const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;
ipcMain.on('theme:titlebar', (_event, colors) => {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  if (typeof mainWindow.setTitleBarOverlay !== 'function') return;
  const color = HEX_COLOR.test(colors && colors.color) ? colors.color : '#0e1526';
  const symbolColor = HEX_COLOR.test(colors && colors.symbolColor)
    ? colors.symbolColor
    : '#22d3ee';
  try {
    mainWindow.setTitleBarOverlay({ color, symbolColor, height: TITLEBAR_HEIGHT });
  } catch {
  }
});

app.setAppUserModelId('com.dailygame.app');

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', showWindow);

  app.whenReady().then(() => {
    createTray();
    createWindow();
    powerMonitor.on('resume', scheduleReminder);
    app.on('activate', showWindow);
  });
}

app.on('window-all-closed', () => {});

app.on('before-quit', () => {
  isQuitting = true;
});
