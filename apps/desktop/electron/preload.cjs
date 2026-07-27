const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("careerosCredentials", {
  has: (id) => ipcRenderer.invoke("careeros:credential:has", id),
  put: (id, value) => ipcRenderer.invoke("careeros:credential:put", id, value),
  delete: (id) => ipcRenderer.invoke("careeros:credential:delete", id)
});
contextBridge.exposeInMainWorld("careerosGitHub", { sync: () => ipcRenderer.invoke("careeros:github:sync"), start: (clientId) => ipcRenderer.invoke("careeros:github:start", clientId), complete: (clientId, device) => ipcRenderer.invoke("careeros:github:complete", clientId, device) });
