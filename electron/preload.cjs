const {contextBridge, ipcRenderer} = require('electron');

const subscribe = (channel, callback) => {
  const listener = (_event, payload) => callback(payload);
  ipcRenderer.on(channel, listener);
  return () => {
    ipcRenderer.removeListener(channel, listener);
  };
};

contextBridge.exposeInMainWorld('taskdotAPI', {
  // Data CRUD & Settings
  getState: () => ipcRenderer.invoke('taskdot:get-state'),
  createTask: (payload) => ipcRenderer.invoke('taskdot:create-task', payload),
  updateTask: (payload) => ipcRenderer.invoke('taskdot:update-task', payload),
  deleteTask: (id) => ipcRenderer.invoke('taskdot:delete-task', id),
  toggleTask: (id) => ipcRenderer.invoke('taskdot:toggle-task', id),
  updateScratchpad: (text) =>
    ipcRenderer.invoke('taskdot:update-scratchpad', text),
  updateSettings: (settings) =>
    ipcRenderer.invoke('taskdot:update-settings', settings),

  // Floating Widget Manual Drag, Hover Hit-Testing & Popup Control
  moveWidgetBy: (dx, dy) => ipcRenderer.send('taskdot:widget-move-by', dx, dy),
  commitWidgetPosition: () =>
    ipcRenderer.invoke('taskdot:widget-commit-position'),
  setWidgetInteractive: (interactive) =>
    ipcRenderer.send('taskdot:widget-set-interactive', Boolean(interactive)),
  togglePopup: () => ipcRenderer.send('taskdot:toggle-popup'),
  closePopup: () => ipcRenderer.send('taskdot:close-popup'),
  getPopupMeta: () => ipcRenderer.invoke('taskdot:get-popup-meta'),

  // Main Window & External Links
  openMainWindow: () => ipcRenderer.send('taskdot:open-main'),
  openExternal: (url) => ipcRenderer.invoke('taskdot:open-external', url),
  minimizeMainWindow: () => ipcRenderer.send('taskdot:main-minimize'),
  toggleMaximizeMainWindow: () =>
    ipcRenderer.send('taskdot:main-toggle-maximize'),
  closeMainWindowToTray: () => ipcRenderer.send('taskdot:main-close-to-tray'),
  isMainWindowMaximized: () => ipcRenderer.invoke('taskdot:main-is-maximized'),

  // Optional Auto-Update Controls
  installUpdate: () => ipcRenderer.send('taskdot:install-update'),
  onUpdateReady: (cb) => subscribe('taskdot:update-ready', cb),

  // Push Subscriptions
  onStateChanged: (cb) => subscribe('taskdot:state-changed', cb),
  onPopupMetaChanged: (cb) => subscribe('taskdot:popup-meta-changed', cb),
  onMaximizeChanged: (cb) => subscribe('taskdot:main-maximize-changed', cb),
});
