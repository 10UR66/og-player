const { app, ipcMain, BrowserWindow, shell } = require('electron');
const fs = require('fs');
const path = require('path');
const http = require('http');
const https = require('https');
const { pathToFileURL } = require('url');

const safeId = id => String(id || 'vid').replace(/[^a-zA-Z0-9_-]/g, '_');
const safeExt = ext => {
  const e = String(ext || 'mp4').toLowerCase().replace(/[^a-z0-9]/g, '');
  return ['mkv', 'mp4', 'avi', 'mov', 'webm', 'm4v', 'ts'].includes(e) ? e : 'mp4';
};
const outDir = () => {
  const d = path.join(app.getPath('videos'), 'OG Player Indirilenler');
  fs.mkdirSync(d, { recursive: true });
  return d;
};
const broadcast = (payload) => {
  BrowserWindow.getAllWindows().forEach(w => {
    try { w.webContents.send('dl:ev', payload); } catch { }
  });
};

const queue = [];
const cancels = new Map();
let running = false;

function runNext() {
  if (running || !queue.length) return;
  const job = queue.shift();
  const state = cancels.get(job.id);
  if (!state || state.canceled) {
    cancels.delete(job.id);
    broadcast({ type: 'dlCanceled', id: job.id });
    return runNext();
  }
  running = true;
  const dir = outDir();
  const sid = safeId(job.id), ext = safeExt(job.ext);
  const finalPath = path.join(dir, `${sid}.${ext}`);
  const partPath = finalPath + '.part';

  if (fs.existsSync(finalPath) && fs.statSync(finalPath).size > 100000) {
    cancels.delete(job.id);
    running = false;
    broadcast({ type: 'dlDone', id: job.id, path: pathToFileURL(finalPath).href, sizeBytes: fs.statSync(finalPath).size });
    return runNext();
  }

  const startReq = (u, redirects) => {
    if (state.canceled) { finishCancel(); return; }
    const mod = u.startsWith('https:') ? https : http;
    const req = mod.get(u, { headers: { 'User-Agent': 'IPTVSmartersPlayer' } }, res => {
      if ([301, 302, 303, 307, 308].includes(res.statusCode) && res.headers.location && redirects < 8) {
        res.resume();
        return startReq(new URL(res.headers.location, u).toString(), redirects + 1);
      }
      if (res.statusCode < 200 || res.statusCode >= 300) {
        res.resume();
        return finishErr('HTTP ' + res.statusCode);
      }
      const total = Number(res.headers['content-length'] || 0);
      const ws = fs.createWriteStream(partPath);
      state.ws = ws;
      let done = 0, lastEmit = 0;
      res.on('data', chunk => {
        if (state.canceled) { req.destroy(); ws.destroy(); return; }
        done += chunk.length;
        const now = Date.now();
        if (now - lastEmit >= 450) {
          lastEmit = now;
          broadcast({
            type: 'dlProgress', id: job.id, status: 'downloading',
            pct: total > 0 ? Math.min(99, Math.floor((done * 100) / total)) : -1,
            mb: Math.round(done / 10485.76) / 100,
            totalMb: total > 0 ? Math.round(total / 10485.76) / 100 : 0
          });
        }
      });
      res.pipe(ws);
      ws.on('finish', () => {
        if (state.canceled) return finishCancel();
        try {
          if (fs.existsSync(finalPath)) fs.unlinkSync(finalPath);
          fs.renameSync(partPath, finalPath);
          const sz = fs.statSync(finalPath).size;
          cancels.delete(job.id); running = false;
          broadcast({ type: 'dlDone', id: job.id, path: pathToFileURL(finalPath).href, sizeBytes: sz });
          runNext();
        } catch (e) { finishErr(e.message); }
      });
      ws.on('error', e => finishErr(e.message));
      res.on('error', e => finishErr(e.message));
    });
    state.req = req;
    req.setTimeout(30000, () => req.destroy(new Error('Zaman aşımı')));
    req.on('error', e => state.canceled ? finishCancel() : finishErr(e.message));
  };

  const finishCancel = () => {
    try { if (fs.existsSync(partPath)) fs.unlinkSync(partPath); } catch { }
    cancels.delete(job.id); running = false;
    broadcast({ type: 'dlCanceled', id: job.id });
    runNext();
  };
  const finishErr = (msg) => {
    try { if (fs.existsSync(partPath)) fs.unlinkSync(partPath); } catch { }
    cancels.delete(job.id); running = false;
    broadcast({ type: 'dlError', id: job.id, message: msg || 'İndirme hatası' });
    runNext();
  };

  startReq(job.url, 0);
}

function init() {
  ipcMain.handle('dl:start', (_e, { id, url, ext }) => {
    if (!id || !url) return { ok: false };
    if (cancels.has(id)) return { ok: true };
    cancels.set(id, { canceled: false, req: null, ws: null });
    queue.push({ id, url, ext });
    broadcast({ type: 'dlProgress', id, status: 'queued', pct: 0, mb: 0, totalMb: 0 });
    runNext();
    return { ok: true };
  });
  ipcMain.handle('dl:cancel', (_e, id) => {
    const st = cancels.get(id);
    if (st) {
      st.canceled = true;
      try { st.req && st.req.destroy(); st.ws && st.ws.destroy(); } catch { }
    }
    return { ok: true };
  });
  ipcMain.handle('dl:delete', (_e, id) => {
    const st = cancels.get(id);
    if (st) {
      st.canceled = true;
      try { st.req && st.req.destroy(); st.ws && st.ws.destroy(); } catch { }
    }
    const dir = outDir(), pref = safeId(id) + '.';
    try {
      fs.readdirSync(dir).forEach(f => {
        if (f.startsWith(pref)) { try { fs.unlinkSync(path.join(dir, f)); } catch { } }
      });
    } catch { }
    return { ok: true };
  });
  ipcMain.handle('dl:list', () => {
    const dir = outDir(), files = {};
    try {
      fs.readdirSync(dir).forEach(f => {
        if (f.endsWith('.part')) return;
        const full = path.join(dir, f), st = fs.statSync(full);
        if (!st.isFile()) return;
        const dot = f.lastIndexOf('.');
        const key = dot > 0 ? f.slice(0, dot) : f;
        files[key] = { path: pathToFileURL(full).href, sizeBytes: st.size };
      });
    } catch { }
    return { freeMb: 0, files };
  });
  ipcMain.handle('dl:open', () => { shell.openPath(outDir()); return { ok: true }; });
}

module.exports = { init };
