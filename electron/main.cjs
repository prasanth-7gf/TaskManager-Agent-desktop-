const path = require('path');
const {app, ipcMain, shell} = require('electron');
const {TaskDotStore} = require('./store.cjs');
const {TaskDotTray} = require('./tray.cjs');
const {
  clampWidgetPosition,
  computePopupPlacement,
  createMainWindow,
  createPopupWindow,
  createWidgetWindow,
} = require('./windows.cjs');

const isDev = !app.isPackaged;
const preloadPath = path.join(__dirname, 'preload.cjs');

let store;
let tray;
let mainWindow = null;
let widgetWindow = null;
let popupWindow = null;
let isQuitting = false;
let lastPopupMeta = {side: 'left', caretOffsetY: 54};
let lastPopupToggleAt = 0;

// Enforce single running instance
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
}

const broadcastState = (nextState) => {
  const windows = [mainWindow, widgetWindow, popupWindow];
  for (const win of windows) {
    if (win && !win.isDestroyed()) {
      win.webContents.send('taskdot:state-changed', nextState);
    }
  }
};

const syncWidgetVisibility = (showWidget) => {
  if (!widgetWindow || widgetWindow.isDestroyed()) return;
  if (showWidget) {
    widgetWindow.showInactive();
    widgetWindow.setAlwaysOnTop(true, 'screen-saver');
  } else {
    if (popupWindow && !popupWindow.isDestroyed() && popupWindow.isVisible()) {
      popupWindow.hide();
    }
    widgetWindow.hide();
  }
  tray?.updateMenu(Boolean(showWidget));
};

const syncStartupSetting = (launchOnStartup) => {
  if (app.isPackaged) {
    app.setLoginItemSettings({
      openAtLogin: Boolean(launchOnStartup),
      path: process.execPath,
    });
  }
};

const openMainWindow = () => {
  if (!mainWindow || mainWindow.isDestroyed()) {
    mainWindow = createMainWindow({
      preloadPath,
      isDev,
      isQuitting: () => isQuitting,
    });
  }
  if (mainWindow.isMinimized()) mainWindow.restore();
  mainWindow.show();
  mainWindow.focus();
};

const closePopup = () => {
  if (popupWindow && !popupWindow.isDestroyed() && popupWindow.isVisible()) {
    popupWindow.hide();
  }
};

const togglePopup = () => {
  lastPopupToggleAt = Date.now();
  if (!popupWindow || popupWindow.isDestroyed() || !widgetWindow) return;

  if (popupWindow.isVisible()) {
    popupWindow.hide();
    return;
  }

  const wb = widgetWindow.getBounds();
  const placement = computePopupPlacement(wb);
  lastPopupMeta = placement.meta;

  popupWindow.setPosition(placement.x, placement.y);
  popupWindow.webContents.send('taskdot:popup-meta-changed', lastPopupMeta);
  popupWindow.show();
  popupWindow.focus();
};

app.on('second-instance', () => {
  openMainWindow();
});

app.whenReady().then(() => {
  store = new TaskDotStore(app.getPath('userData'));
  const initialState = store.getState();

  mainWindow = createMainWindow({
    preloadPath,
    isDev,
    isQuitting: () => isQuitting,
  });

  widgetWindow = createWidgetWindow({
    preloadPath,
    isDev,
    savedPosition: initialState.widgetPosition,
  });

  popupWindow = createPopupWindow({
    preloadPath,
    isDev,
    onBlur: () => {
      if (Date.now() - lastPopupToggleAt > 180) {
        closePopup();
      }
    },
  });

  syncWidgetVisibility(initialState.settings.showWidget);

  tray = new TaskDotTray({
    onOpenApp: openMainWindow,
    onToggleWidget: () => {
      const current = store.getState().settings.showWidget;
      const nextState = store.updateSettings({showWidget: !current});
      syncWidgetVisibility(nextState.settings.showWidget);
      broadcastState(nextState);
    },
    onQuit: () => {
      isQuitting = true;
      tray?.destroy();
      app.quit();
    },
  });

  // Register IPC Handlers
  ipcMain.handle('taskdot:get-state', () => store.getState());

  ipcMain.handle('taskdot:create-task', (_e, payload) => {
    const next = store.createTask(payload);
    broadcastState(next);
    return next;
  });

  ipcMain.handle('taskdot:update-task', (_e, payload) => {
    const next = store.updateTask(payload);
    broadcastState(next);
    return next;
  });

  ipcMain.handle('taskdot:toggle-task', (_e, id) => {
    const next = store.toggleTask(id);
    broadcastState(next);
    return next;
  });

  ipcMain.handle('taskdot:delete-task', (_e, id) => {
    const next = store.deleteTask(id);
    broadcastState(next);
    return next;
  });

  ipcMain.handle('taskdot:update-scratchpad', (_e, text) => {
    const next = store.updateScratchpad(text);
    broadcastState(next);
    return next;
  });

  ipcMain.handle('taskdot:update-settings', (_e, partial) => {
    const next = store.updateSettings(partial);
    if (partial && partial.showWidget !== undefined) {
      syncWidgetVisibility(next.settings.showWidget);
    }
    if (partial && partial.launchOnStartup !== undefined) {
      syncStartupSetting(next.settings.launchOnStartup);
    }
    broadcastState(next);
    return next;
  });

  ipcMain.on('taskdot:widget-move-by', (_e, dx, dy) => {
    if (!widgetWindow || widgetWindow.isDestroyed()) return;
    if (popupWindow && !popupWindow.isDestroyed() && popupWindow.isVisible()) {
      popupWindow.hide();
    }
    const [curX, curY] = widgetWindow.getPosition();
    const clamped = clampWidgetPosition(curX + dx, curY + dy);
    widgetWindow.setPosition(clamped.x, clamped.y);
  });

  ipcMain.handle('taskdot:widget-commit-position', () => {
    if (!widgetWindow || widgetWindow.isDestroyed()) return;
    const [x, y] = widgetWindow.getPosition();
    const clamped = clampWidgetPosition(x, y);
    widgetWindow.setPosition(clamped.x, clamped.y);
    const next = store.setWidgetPosition(clamped);
    broadcastState(next);
  });

  ipcMain.on('taskdot:widget-set-interactive', (_e, interactive) => {
    if (!widgetWindow || widgetWindow.isDestroyed()) return;
    widgetWindow.setIgnoreMouseEvents(!interactive, {forward: true});
  });

  ipcMain.on('taskdot:toggle-popup', togglePopup);
  ipcMain.on('taskdot:close-popup', closePopup);
  ipcMain.handle('taskdot:get-popup-meta', () => lastPopupMeta);

  ipcMain.on('taskdot:open-main', () => {
    closePopup();
    openMainWindow();
  });

  // Safely open http/https URLs from per-task notes in default OS browser
  ipcMain.handle('taskdot:open-external', async (_e, rawUrl) => {
    try {
      const parsed = new URL(String(rawUrl));
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        await shell.openExternal(parsed.toString());
      }
    } catch {
      // Ignore malformed or disallowed URL schemes
    }
  });

  ipcMain.on('taskdot:main-minimize', () => {
    mainWindow?.minimize();
  });

  ipcMain.on('taskdot:main-toggle-maximize', () => {
    if (!mainWindow) return;
    if (mainWindow.isMaximized()) {
      mainWindow.unmaximize();
    } else {
      mainWindow.maximize();
    }
  });

  ipcMain.on('taskdot:main-close-to-tray', () => {
    mainWindow?.hide();
  });

  ipcMain.handle('taskdot:main-is-maximized', () => {
    return mainWindow ? mainWindow.isMaximized() : false;
  });
});

app.on('before-quit', () => {
  isQuitting = true;
});

app.on('window-all-closed', () => {
  // Keep TaskDot alive in the Windows System Tray until Quit is explicitly chosen
});
