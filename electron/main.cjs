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
const APP_ID = 'com.yourname.taskdot';

// Match appId in electron-builder.yml for Windows taskbar & startup integration
if (process.platform === 'win32') {
  app.setAppUserModelId(APP_ID);
}

let store;
let tray;
let mainWindow = null;
let widgetWindow = null;
let popupWindow = null;
let isQuitting = false;
let lastPopupMeta = {side: 'left', caretOffsetY: 54};
let lastPopupToggleAt = 0;

// Enforce single running instance in both dev and installed .exe builds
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
  // Only register Windows startup login item when running the installed packaged app
  if (!app.isPackaged) return;
  try {
    app.setLoginItemSettings({
      openAtLogin: Boolean(launchOnStartup),
      path: process.execPath,
      args: [],
    });
  } catch (err) {
    console.error('[TaskDot] Failed to update startup login setting:', err);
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

// ============================================================================
// OPTIONAL AUTO-UPDATE (safe to skip or remove if you do not want auto-updates)
// Runs only in the packaged Windows app and wraps everything in try/catch so a
// failed check or missing package never crashes TaskDot.
// ============================================================================
let autoUpdaterInstance = null;

const initOptionalAutoUpdater = () => {
  if (!app.isPackaged) return;
  try {
    const {autoUpdater} = require('electron-updater');
    autoUpdaterInstance = autoUpdater;
    autoUpdater.autoDownload = true;
    autoUpdater.autoInstallOnAppQuit = true;

    autoUpdater.on('update-downloaded', (info) => {
      try {
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.webContents.send(
            'taskdot:update-ready',
            info?.version || '',
          );
        }
      } catch {
        // Ignore IPC send errors during shutdown
      }
    });

    autoUpdater.on('error', (err) => {
      console.warn('[TaskDot] Auto-update check skipped:', err?.message || err);
    });

    autoUpdater.checkForUpdatesAndNotify().catch(() => {});
  } catch (err) {
    console.warn('[TaskDot] Auto-updater unavailable:', err?.message || err);
  }
};

app.on('second-instance', () => {
  if (!gotLock) return;
  openMainWindow();
});

app.whenReady().then(() => {
  if (!gotLock) return;

  store = new TaskDotStore(app.getPath('userData'));
  const initialState = store.getState();

  // Sync Windows startup registry entry on launch for installed builds
  syncStartupSetting(initialState.settings.launchOnStartup);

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

  // Optional auto-update IPC action (safe no-op if auto-updater is unused)
  ipcMain.on('taskdot:install-update', () => {
    try {
      isQuitting = true;
      autoUpdaterInstance?.quitAndInstall();
    } catch {
      // Ignore errors if updater is unavailable
    }
  });

  initOptionalAutoUpdater();
});

app.on('before-quit', () => {
  isQuitting = true;
});

app.on('window-all-closed', () => {
  // Keep TaskDot alive in the Windows System Tray until Quit is explicitly chosen
});
