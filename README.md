# TaskDot

A local-first Windows 10/11 desktop To-Do application built with **Electron**, **React**, **Vite**, **Framer Motion**, and **Lucide**, featuring a full task workspace with per-task notes, a `56px` always-on-top floating emoji widget with a live completion ring, and a smart-positioned `360×560` quick popup panel.

---

## Project Structure

```text
taskdot/
├── electron/
│   ├── main.cjs            # Single-instance lock, IPC handlers, safe shell.openExternal, tray & lifecycle
│   ├── preload.cjs         # Secure contextBridge API (contextIsolation: true, nodeIntegration: false)
│   ├── store.cjs           # Atomic JSON persistence & safe schema migration in app.getPath('userData')
│   ├── tray.cjs            # Programmatic PNG tray icon + Open App / Show-Hide Widget / Quit menu
│   └── windows.cjs         # Frameless Main window, 184x116 padded Widget, 360x560 Acrylic Popup
├── src/
│   ├── bridge/
│   │   └── taskdotBridge.ts # Unified adapter (Electron IPC in desktop, localStorage simulator in browser)
│   ├── components/
│   │   ├── CustomControls.tsx
│   │   ├── DesktopSimulator.tsx
│   │   ├── MainApp.tsx
│   │   ├── NoteRenderer.tsx
│   │   ├── PopupPanel.tsx
│   │   ├── ProgressRing.tsx
│   │   ├── Settings.tsx
│   │   ├── SetupGuideModal.tsx
│   │   ├── TaskDetailPanel.tsx
│   │   ├── TaskForm.tsx
│   │   ├── TaskItem.tsx
│   │   ├── TaskList.tsx
│   │   └── WidgetIcon.tsx
│   ├── styles/
│   │   └── tokens.css      # CSS custom property design tokens (Dark default + Light theme)
│   ├── types/
│   │   └── todo.ts
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── electron-builder.yml    # Windows NSIS .exe installer configuration
├── index.html
├── package.json
└── vite.config.ts
```

---

## 1. Beginner Setup on Windows (Development Mode)

1. **Install Node.js**:
   - Download the **LTS** installer from [nodejs.org](https://nodejs.org/).
   - Run the `.msi` installer with default settings (keep **"Add to PATH"** checked).
   - Verify installation in **PowerShell** or **Command Prompt**:
     ```powershell
     node -v
     npm -v
     ```
2. **Install Project & Electron Dependencies**:
   - Open PowerShell inside the project folder and run:
     ```powershell
     npm install
     npm install -D electron electron-builder concurrently wait-on
     ```
3. **Run in Development Mode**:
   - Launch Vite + Electron together:
     ```powershell
     npm run electron:dev
     ```
   - Alternatively, run in two terminals (`npm run dev` in Terminal 1, then `npm start` in Terminal 2).

---

## 2. Build an Installable Windows `.exe`

1. Make sure you installed `electron` and `electron-builder` as dev dependencies (Step 2 above).
2. Run:
   ```powershell
   npm run dist
   ```
3. `electron-builder` compiles the Vite production bundle (`dist/`) and packages an NSIS Windows installer inside `release/`:
   - `release/TaskDot Setup 1.0.0.exe`

---

## 3. Top 3 Likely Windows Electron Issues & How TaskDot Fixes Them

1. **Transparent window shadow clipping or black rectangular corners**
   - *Cause*: Chromium clips CSS `box-shadow` and glow effects at the `BrowserWindow` bounds, and `backdrop-filter: blur()` can render inconsistently on transparent frameless Windows.
   - *Fix*: TaskDot renders the `56×56px` orb and `64px` ring inside a `184×116px` transparent window with pass-through transparent margins (`setIgnoreMouseEvents(true, { forward: true })`) and uses Windows 11 `backgroundMaterial: 'acrylic'` with a solid-translucent CSS fallback (`--td-popup-bg`).
2. **Widget failing to stay on top of fullscreen/borderless apps or blocking clicks**
   - *Cause*: CSS `-webkit-app-region: drag` swallows JavaScript `click` handlers, and default `alwaysOnTop: true` sits below elevated windows.
   - *Fix*: TaskDot implements manual pointer-event dragging (`< 5px` travel = click, `>= 5px` = IPC `setPosition`) and sets `win.setAlwaysOnTop(true, 'screen-saver')` plus `setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true })`.
3. **Widget disappearing off-screen on multi-monitor setups or DPI changes**
   - *Cause*: Restoring saved `(x, y)` coordinates after disconnecting a secondary monitor places the window outside visible bounds.
   - *Fix*: `clampWidgetPosition` and `computePopupPlacement` in `electron/windows.cjs` query `screen.getDisplayNearestPoint()` and clamp all coordinates strictly within `display.workArea`.
