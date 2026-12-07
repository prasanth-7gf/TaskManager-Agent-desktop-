const path = require('path');
const {BrowserWindow, screen} = require('electron');

// 56px orb + 64px progress ring inside 184x116 frame so glow, badge, and hover tooltip never clip
const WIDGET_WIN_W = 184;
const WIDGET_WIN_H = 116;
const ORB_CENTER_X = 92;
const ORB_CENTER_Y = 70;
const ORB_VISUAL_RADIUS = 32;

// 360x560 card + 12px transparent margin on every side for layered drop shadow & caret
const POPUP_MARGIN = 12;
const POPUP_CARD_W = 360;
const POPUP_CARD_H = 560;
const POPUP_WIN_W = POPUP_CARD_W + POPUP_MARGIN * 2;
const POPUP_WIN_H = POPUP_CARD_H + POPUP_MARGIN * 2;
const POPUP_GAP = 10;

const getWindowURL = (role, isDev) => {
  if (isDev) {
    return `http://localhost:3000/?window=${role}`;
  }
  return null;
};

const loadWindowContent = (win, role, isDev) => {
  const devUrl = getWindowURL(role, isDev);
  if (devUrl) {
    win.loadURL(devUrl);
  } else {
    win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'), {
      search: `?window=${role}`,
    });
  }
};

/**
 * Clamps the widget window coordinates so the orb stays inside the nearest monitor's
 * workArea across multi-monitor setups and disconnected display configurations.
 */
const clampWidgetPosition = (x, y) => {
  const centerX = x + ORB_CENTER_X;
  const centerY = y + ORB_CENTER_Y;
  const display = screen.getDisplayNearestPoint({x: centerX, y: centerY});
  const wa = display.workArea;

  const minX = wa.x - (ORB_CENTER_X - ORB_VISUAL_RADIUS - 8);
  const maxX = wa.x + wa.width - (ORB_CENTER_X + ORB_VISUAL_RADIUS + 8);
  const minY = wa.y - (ORB_CENTER_Y - ORB_VISUAL_RADIUS - 8);
  const maxY = wa.y + wa.height - (ORB_CENTER_Y + ORB_VISUAL_RADIUS + 8);

  return {
    x: Math.max(minX, Math.min(maxX, Math.round(x))),
    y: Math.max(minY, Math.min(maxY, Math.round(y))),
  };
};

const getDefaultWidgetPosition = () => {
  const primary = screen.getPrimaryDisplay().workArea;
  return {
    x: primary.x + primary.width - (ORB_CENTER_X + ORB_VISUAL_RADIUS) - 24,
    y: primary.y + Math.round(primary.height * 0.25),
  };
};

/**
 * Places the 360x560 popup cleanly on whichever side (left or right) of the orb
 * has more free screen space, clamped fully inside the active monitor's workArea.
 */
const computePopupPlacement = (widgetBounds) => {
  const orbCenterX = widgetBounds.x + ORB_CENTER_X;
  const orbCenterY = widgetBounds.y + ORB_CENTER_Y;
  const orbLeft = orbCenterX - ORB_VISUAL_RADIUS;
  const orbRight = orbCenterX + ORB_VISUAL_RADIUS;

  const display = screen.getDisplayNearestPoint({x: orbCenterX, y: orbCenterY});
  const wa = display.workArea;

  const spaceLeft = orbLeft - wa.x;
  const spaceRight = wa.x + wa.width - orbRight;
  const side = spaceLeft >= spaceRight ? 'left' : 'right';

  let x =
    side === 'left'
      ? orbLeft - POPUP_CARD_W - POPUP_GAP - POPUP_MARGIN
      : orbRight + POPUP_GAP - POPUP_MARGIN;

  x = Math.max(
    wa.x - POPUP_MARGIN + 8,
    Math.min(wa.x + wa.width - POPUP_WIN_W + POPUP_MARGIN - 8, x),
  );

  let y = orbCenterY - 76 - POPUP_MARGIN;
  y = Math.max(
    wa.y - POPUP_MARGIN + 8,
    Math.min(wa.y + wa.height - POPUP_WIN_H + POPUP_MARGIN - 8, y),
  );

  const cardTop = y + POPUP_MARGIN;
  const caretOffsetY = orbCenterY - cardTop;

  return {
    x: Math.round(x),
    y: Math.round(y),
    meta: {
      side,
      caretOffsetY: Math.round(caretOffsetY),
    },
  };
};

const createMainWindow = ({preloadPath, isDev, onHideToTray, isQuitting}) => {
  const win = new BrowserWindow({
    width: 1080,
    height: 740,
    minWidth: 780,
    minHeight: 560,
    frame: false,
    show: false,
    backgroundColor: '#0B0B0F',
    title: 'TaskDot',
    webPreferences: {
      preload: preloadPath,
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  win.once('ready-to-show', () => {
    win.show();
  });

  win.on('maximize', () => {
    win.webContents.send('taskdot:main-maximize-changed', true);
  });

  win.on('unmaximize', () => {
    win.webContents.send('taskdot:main-maximize-changed', false);
  });

  win.on('close', (event) => {
    if (!isQuitting()) {
      event.preventDefault();
      win.hide();
      onHideToTray?.();
    }
  });

  loadWindowContent(win, 'main', isDev);
  return win;
};

const createWidgetWindow = ({preloadPath, isDev, savedPosition}) => {
  const initial = savedPosition
    ? clampWidgetPosition(savedPosition.x, savedPosition.y)
    : getDefaultWidgetPosition();

  const win = new BrowserWindow({
    width: WIDGET_WIN_W,
    height: WIDGET_WIN_H,
    x: initial.x,
    y: initial.y,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    skipTaskbar: true,
    resizable: false,
    maximizable: false,
    minimizable: false,
    fullscreenable: false,
    hasShadow: false,
    focusable: true,
    webPreferences: {
      preload: preloadPath,
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  win.setAlwaysOnTop(true, 'screen-saver');
  win.setVisibleOnAllWorkspaces(true, {visibleOnFullScreen: true});
  // Transparent margins pass clicks through to desktop while orb hover toggles interactive mode
  win.setIgnoreMouseEvents(true, {forward: true});

  loadWindowContent(win, 'widget', isDev);
  return win;
};

const createPopupWindow = ({preloadPath, isDev, onBlur}) => {
  const options = {
    width: POPUP_WIN_W,
    height: POPUP_WIN_H,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    skipTaskbar: true,
    resizable: false,
    maximizable: false,
    minimizable: false,
    fullscreenable: false,
    hasShadow: false,
    show: false,
    webPreferences: {
      preload: preloadPath,
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  };

  if (process.platform === 'win32') {
    options.backgroundMaterial = 'acrylic';
  }

  let win;
  try {
    win = new BrowserWindow(options);
  } catch {
    delete options.backgroundMaterial;
    win = new BrowserWindow(options);
  }

  win.setAlwaysOnTop(true, 'screen-saver');
  win.setVisibleOnAllWorkspaces(true, {visibleOnFullScreen: true});

  win.on('blur', () => {
    onBlur?.();
  });

  loadWindowContent(win, 'popup', isDev);
  return win;
};

module.exports = {
  clampWidgetPosition,
  computePopupPlacement,
  createMainWindow,
  createWidgetWindow,
  createPopupWindow,
};
