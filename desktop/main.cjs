const {
  app,
  BrowserWindow,
  Menu,
  ipcMain,
  dialog,
  shell,
  session,
} = require("electron");
const path = require("node:path");
const fs = require("node:fs/promises");
const { spawn } = require("node:child_process");
const { once } = require("node:events");
const updater = require("./updates.cjs");
const mac = process.platform === "darwin";
const portable =
  !mac &&
  Boolean(
    process.env.PORTABLE_EXECUTABLE_FILE || process.env.PORTABLE_EXECUTABLE_DIR,
  );
const version = app.getVersion();
let win,
  asset,
  ready,
  busy = false;
let state = { version, portable, status: "idle" };
function send(status, extra = {}) {
  state = {
    version,
    portable,
    status,
    next: asset?.version,
    notes: asset?.notes,
    ...extra,
  };
  if (win && !win.isDestroyed()) win.webContents.send("status", state);
}
async function action(command) {
  if (command === "status") return state;
  if (busy) return;
  busy = true;
  try {
    if (command === "check") {
      asset = null;
      ready = null;
      send("checking");
      asset = await updater.check(version, portable, mac);
      send(asset ? "available" : "current");
    } else if (command === "download" && asset && !ready) {
      let destination;
      if (portable) {
        const choice = await dialog.showSaveDialog(win, {
          title: "PlyPocket",
          defaultPath: path.join(app.getPath("downloads"), asset.name),
          filters: [{ name: "EXE", extensions: ["exe"] }],
        });
        if (choice.canceled) return;
        destination = choice.filePath;
      }
      send("downloading", { progress: 0 });
      const dir = await fs.mkdtemp(
        path.join(app.getPath("temp"), "PlyPocket-"),
      );
      const file = path.join(dir, asset.name);
      try {
        await updater.download(asset, file, (progress) =>
          send("downloading", { progress }),
        );
        if (portable) {
          await fs.copyFile(file, destination, fs.constants.COPYFILE_EXCL);
          shell.showItemInFolder(destination);
          send("saved");
        } else {
          ready = file;
          send("ready");
        }
      } finally {
        if (!ready) await fs.rm(dir, { recursive: true, force: true });
      }
    } else if (command === "install" && ready && !portable) {
      const hash = require("node:crypto").createHash("sha256");
      for await (const chunk of require("node:fs").createReadStream(ready))
        hash.update(chunk);
      if ("sha256:" + hash.digest("hex") !== asset.digest)
        throw Error("Installer changed");
      if (mac) {
        const error = await shell.openPath(ready);
        if (error) throw Error(error);
        app.quit();
        return;
      }
      const child = spawn(ready, ["--updated"], {
        detached: true,
        stdio: "ignore",
      });
      await once(child, "spawn");
      child.unref();
      app.quit();
    }
  } catch (err) {
    console.error(err.message);
    send("error", { failed: command });
  } finally {
    busy = false;
  }
}
if (!mac) app.setAppUserModelId("com.dav1d17.plypocket");
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on("second-instance", () => {
    if (win) {
      win.restore();
      win.focus();
    }
  });
  app.on("window-all-closed", () => {
    if (!mac) app.quit();
  });
  app.whenReady().then(async () => {
    session.defaultSession.setPermissionRequestHandler((_, __, cb) =>
      cb(false),
    );
    session.defaultSession.webRequest.onBeforeRequest(
      { urls: ["http://*/*", "https://*/*"] },
      (_, cb) => cb({ cancel: true }),
    );
    if (mac) {
      Menu.setApplicationMenu(
        Menu.buildFromTemplate([
          { role: "appMenu" },
          { role: "fileMenu" },
          { role: "editMenu" },
          { role: "windowMenu" },
        ]),
      );
      app.on("activate", () => {
        if (!win) createWindow();
        else win.show();
      });
    }
    ipcMain.handle("updates", (e, cmd) => {
      if (e.senderFrame === win?.webContents.mainFrame) return action(cmd);
    });
    await createWindow();
    action("check");
  });
  async function createWindow() {
    win = new BrowserWindow({
      width: 1320,
      height: 910,
      minWidth: 820,
      minHeight: 620,
      autoHideMenuBar: true,
      backgroundColor: "#f7f8fc",
      webPreferences: {
        preload: path.join(__dirname, "preload.cjs"),
        contextIsolation: true,
        sandbox: true,
        nodeIntegration: false,
      },
    });
    if (!mac) win.removeMenu();
    win.on("closed", () => {
      win = null;
    });
    win.webContents.on("will-navigate", (e) => e.preventDefault());
    win.webContents.setWindowOpenHandler(({ url }) => {
      if (url === "https://github.com/Dav1d17/PlyPocket")
        shell.openExternal(url);
      return { action: "deny" };
    });
    await win.loadFile(path.join(__dirname, "../PlyPocket.html"));
  }
}
