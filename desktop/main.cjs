const {
  app,
  BrowserWindow,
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
const portable = Boolean(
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
      asset = await updater.check(version, portable);
      send(asset ? "available" : "current");
    } else if (command === "download" && asset && !ready) {
      let destination;
      if (portable) {
        const choice = await dialog.showSaveDialog(win, {
          title: "Save updated PlyPocket",
          defaultPath: path.join(app.getPath("downloads"), asset.name),
          filters: [{ name: "Windows executable", extensions: ["exe"] }],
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
app.setAppUserModelId("com.dav1d17.plypocket");
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on("second-instance", () => {
    if (win) {
      win.restore();
      win.focus();
    }
  });
  app.on("window-all-closed", () => app.quit());
  app.whenReady().then(async () => {
    session.defaultSession.setPermissionRequestHandler((_, __, cb) =>
      cb(false),
    );
    session.defaultSession.webRequest.onBeforeRequest(
      { urls: ["http://*/*", "https://*/*"] },
      (_, cb) => cb({ cancel: true }),
    );
    win = new BrowserWindow({
      width: 1320,
      height: 910,
      minWidth: 820,
      minHeight: 620,
      autoHideMenuBar: true,
      backgroundColor: "#f8f9f6",
      webPreferences: {
        preload: path.join(__dirname, "preload.cjs"),
        contextIsolation: true,
        sandbox: true,
        nodeIntegration: false,
      },
    });
    win.removeMenu();
    win.webContents.on("will-navigate", (e) => e.preventDefault());
    win.webContents.setWindowOpenHandler(({ url }) => {
      if (url === "https://github.com/Dav1d17/PlyPocket")
        shell.openExternal(url);
      return { action: "deny" };
    });
    ipcMain.handle("updates", (e, cmd) => {
      if (e.senderFrame === win.webContents.mainFrame) return action(cmd);
    });
    await win.loadFile(path.join(__dirname, "../PlyPocket.html"));
    action("check");
  });
}
