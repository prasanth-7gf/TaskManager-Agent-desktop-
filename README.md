# TaskDot

**TaskDot** is a local-first Windows 10/11 desktop To-Do application built with Electron, React, Vite, Framer Motion, and Lucide. Everything stays offline on your PC in Electron's `userData` folder.

## Features

- **Main App Workspace**: Add, edit, delete, prioritize (`Low` / `Medium` / `High`), schedule due dates, search across titles & notes, and organize rich per-task notes (`- ` bullets and clickable URLs).
- **Floating Desktop Widget**: Always-on-top `56px` emoji orb with a live circular completion ring, pending badge, hover tooltip, and manual pointer drag.
- **Smart Popup Panel**: `360×560` glass popup that opens on whichever side of the widget has more free screen space, with `Today / Upcoming / Done` tabs, inline per-task notes, collapsible `Scratchpad`, and keyboard shortcuts (`Up`/`Down`/`Space`/`N`/`Esc`).
- **System Tray & Startup**: Single-instance lock, close-to-tray behavior, dark/light theme sync, and optional Windows startup launch.

---

## Install from GitHub Releases

1. Open this repository's **Releases** page on GitHub.
2. Download **`TaskDot-Setup-1.0.0.exe`** (or the latest version) from the release assets.
3. Double-click the installer to run it (note: the installer is currently **unsigned**, so Windows SmartScreen may show *"Windows protected your PC"* — click **More info** → **Run anyway**).

---

## Run in Development Mode (Windows)

1. Install **Node.js 20 LTS** from [nodejs.org](https://nodejs.org/).
2. Install dependencies and generate `package-lock.json`:
   ```powershell
   npm install
   ```
   > **Important:** Always commit `package-lock.json` to your repository—GitHub Actions runs `npm ci`, which requires a lockfile.
3. Start Vite + Electron together:
   ```powershell
   npm run electron:dev
   ```
4. To build an unsigned Windows installer locally without publishing:
   ```powershell
   npm run dist
   ```

---

## App Icon (`build/icon.ico`)

1. Place a **256×256 multi-size `.ico`** file at **`build/icon.ico`** in the project root.
2. To create one from a `256×256` (or `512×512`) square PNG:
   - **Online**: Use a multi-size PNG-to-ICO converter (include `16, 32, 48, 64, 128, 256` sizes) and save as `build/icon.ico`.
   - **CLI (ImageMagick)**: `magick icon.png -define icon:auto-resize=256,128,64,48,32,16 build/icon.ico`

---

## Publish a New Release via GitHub Actions

1. Replace `YOUR_GITHUB_USERNAME` and `YOUR_REPO_NAME` in `electron-builder.yml` with your GitHub details.
2. In your GitHub repo, go to **Settings → Actions → General → Workflow permissions** and select **Read and write permissions**.
3. Update `"version"` in `package.json` (for example `"1.0.1"`), commit `package.json` and `package-lock.json`, then tag and push:
   ```powershell
   git tag v1.0.1
   git push origin v1.0.1
   ```
4. GitHub Actions (`.github/workflows/release.yml`) automatically runs on `windows-latest` and publishes the Setup `.exe`, `latest.yml`, and `.blockmap` to **Releases**.

---

## Optional Auto-Updater

`electron/main.cjs` includes a clearly marked `OPTIONAL AUTO-UPDATE` section using `electron-updater`. It runs **only** in the installed packaged app (never in dev mode), wraps all checks in `try/catch`, downloads updates from GitHub Releases in the background, and displays a non-intrusive **"Update ready — restart to install"** bar when ready. To disable it completely, delete the `initOptionalAutoUpdater` block in `electron/main.cjs`.
