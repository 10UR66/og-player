const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('ogRec', {
  start: (o) => ipcRenderer.invoke('rec:start', o),
  stop: (id) => ipcRenderer.invoke('rec:stop', id),
  open: () => ipcRenderer.invoke('rec:open'),
  onEnd: (fn) => ipcRenderer.on('rec:end', (_e, d) => fn(d))
});
