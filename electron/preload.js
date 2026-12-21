const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('ogRec', {
  start: (o) => ipcRenderer.invoke('rec:start', o),
  stop: (id) => ipcRenderer.invoke('rec:stop', id),
  open: () => ipcRenderer.invoke('rec:open'),
  onEnd: (fn) => ipcRenderer.on('rec:end', (_e, d) => fn(d))
});
contextBridge.exposeInMainWorld('ogDl', {
  start: (o) => ipcRenderer.invoke('dl:start', o),
  cancel: (id) => ipcRenderer.invoke('dl:cancel', id),
  remove: (id) => ipcRenderer.invoke('dl:delete', id),
  list: () => ipcRenderer.invoke('dl:list'),
  open: () => ipcRenderer.invoke('dl:open'),
  onEvent: (fn) => ipcRenderer.on('dl:ev', (_e, d) => fn(d))
});
