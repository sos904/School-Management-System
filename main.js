/* // main.js
const { app, BrowserWindow, session } = require("electron");
const path = require("path");
const fs = require("fs");

let win;

function createWindow() {
  const preloadPath = path.join(__dirname, "preload.js"); // ✅ fixed path

  console.log("🔍 Preload path:", preloadPath);
  if (!fs.existsSync(preloadPath)) {
    console.error("❌ preload.js not found at:", preloadPath);
  }

  Object.keys(require.cache).forEach((key) => delete require.cache[key]);
  console.log("✅ Node.js module cache cleared");

  win = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      preload: preloadPath,
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: false,
    },
  });

  win.webContents.session
    .clearCache()
    .then(() => console.log("✅ Electron cache cleared"));
  win.webContents.session
    .clearStorageData()
    .then(() => console.log("✅ Storage cleared"));

  // You can set NODE_ENV manually if not using cross-env
  const isDev =
    process.env.NODE_ENV === "development" ||
    !fs.existsSync(path.join(__dirname, "dist"));

  if (isDev) {
    win.loadURL("http://localhost:5173").catch((err) => {
      console.error("❌ Failed to load dev URL:", err);
    });
    win.webContents.openDevTools();
  } else {
    const indexPath = path.join(app.getAppPath(), "dist", "index.html");
    win.loadFile(indexPath).catch((err) => {
      console.error("❌ Failed to load index.html:", err);
    });
    win.webContents.openDevTools();
  }
}

app.whenReady().then(() => {
  session.defaultSession.webRequest.onHeadersReceived((details, callback) => {
    callback({
      responseHeaders: {
        ...details.responseHeaders,
        "Content-Security-Policy": [
          process.env.NODE_ENV === "development"
            ? "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; connect-src 'self' ws://localhost:5173;"
            : "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; connect-src 'self';",
        ],
      },
    });
  });
  createWindow();
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});
 */

// main.js (replace your createWindow path logic with the snippet below)
// main.jsconst { app, BrowserWindow } = require("electron");
// main.js

const { app, BrowserWindow } = require("electron");
const path = require("path");
const fs = require("fs");

let logFile;

// Safe logging function
function log(...args) {
  try {
    const msg = args.join(" ");
    if (logFile)
      fs.appendFileSync(logFile, `[${new Date().toISOString()}] ${msg}\n`);
    console.log(msg);
  } catch (e) {
    console.error("Log write failed:", e);
  }
}

function createMainWindow() {
  const basePath = app.isPackaged
    ? path.join(process.resourcesPath, "app.asar")
    : __dirname;

  const preloadPath = path.join(basePath, "preload.js");
  const indexPath = path.join(basePath, "dist", "index.html");

  log("🟢 Starting app");
  log("isPackaged:", app.isPackaged);
  log("basePath:", basePath);
  log("indexPath:", indexPath);
  log("preloadPath:", preloadPath);

  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 1000,
    minHeight: 700,
    backgroundColor: "#ffffff",
    center: true, // ✅ always open centered
    webPreferences: {
      preload: preloadPath,
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  // ✅ Hide devtools permanently in production
  if (!app.isPackaged) {
    win.loadURL("http://localhost:5173").catch((err) => {
      console.error("Failed to load dev server:", err);
    });
    win.webContents.openDevTools({ mode: "detach" }); // only in dev
  } else {
    const distPath = path.join(__dirname, "dist", "index.html");
    if (fs.existsSync(distPath)) {
      win.loadFile(distPath).catch((err) => {
        console.error("Failed to load index.html:", err);
      });
    } else {
      console.error("❌ Could not find index.html at:", distPath);
    }

    // 🧹 Just in case: ensure no leftover DevTools layout
    win.webContents.closeDevTools();
    win.setBounds({ width: 1200, height: 800, x: 100, y: 100 });
  }

  win.webContents.on("did-fail-load", (e, code, desc, url) => {
    log(`❌ did-fail-load (${code}): ${desc} → ${url}`);
  });

  win.on("closed", () => log("🛑 Window closed"));
}

// ✅ Only start after Electron initializes
app.whenReady().then(() => {
  process.env.USER_DATA_PATH = app.getPath("userData");
  createMainWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createMainWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

process.on("uncaughtException", (err) => {
  const msg = err.stack || err.message || String(err);
  if (logFile)
    fs.appendFileSync(logFile, `[${new Date().toISOString()}] ${msg}\n`);
  console.error("❌ Uncaught exception:", msg);
});
