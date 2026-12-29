const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("desktop", {
  action: (command) => ipcRenderer.invoke("updates", command),
  listen: (fn) => ipcRenderer.on("status", (_, data) => fn(data)),
});
