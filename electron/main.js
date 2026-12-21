const { app, BrowserWindow, Menu, shell } = require('electron');
const path = require('path');
const rec = require('./rec');
const dl = require('./dl');

// Yayınlar için otomatik oynatma izni
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

function createWindow() {
  const win = new BrowserWindow({
    width: 1366, height: 800, minWidth: 420, minHeight: 520,
    backgroundColor: '#0a0e16', title: 'OG Player', autoHideMenuBar: true,
    icon: path.join(__dirname, '..', 'build', 'icon.png'),
    webPreferences: {
      // Yayın sunucuları çoğunlukla CORS başlığı göndermez; masaüstü uygulamada bu kontrol kapatılır.
      webSecurity: false,
      allowRunningInsecureContent: true,
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false
    }
  });
  Menu.setApplicationMenu(null);
  win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  win.webContents.setWindowOpenHandler(({ url }) => { shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('before-input-event', (e, input) => {
    if (input.type === 'keyDown' && input.key === 'F11') { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); }
    if (input.type === 'keyDown' && input.key === 'F12' && input.control) win.webContents.toggleDevTools();
  });
}
const lock = app.requestSingleInstanceLock();
if (!lock) app.quit();
else {
  app.whenReady().then(() => { rec.init(); dl.init(); createWindow(); });
  app.on('window-all-closed', () => app.quit());
}
