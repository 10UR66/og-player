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

  const WAIT = module.exports.WAIT; let fails = 0, restarts = 0, total = -1, over = false;
  const size = () => { try { return fs.statSync(partPath).size; } catch { return 0; } };
  const mb = b => Math.round(b / 10485.76) / 100;
  const emit = (status, done) => broadcast({ type: 'dlProgress', id: job.id, status, pct: total > 0 ? Math.min(99, Math.floor(done * 100 / total)) : -1, mb: mb(done), totalMb: total > 0 ? mb(total) : 0 });
  const end = ev => { if (over) return; over = true; clearTimeout(state.t); cancels.delete(job.id); running = false; broadcast({ id: job.id, ...ev }); runNext(); };
  const finishCancel = () => { try { fs.unlinkSync(partPath); } catch { } end({ type: 'dlCanceled' }); };
  /* inen kısım durur, sonra kaldığı yerden sürdürülür */
  const stop = msg => end({ type: 'dlError', message: msg, mb: mb(size()) });
  const again = msg => {
    if (over) return; if (state.canceled) return finishCancel();
    if (fails >= WAIT.length) return stop(/^HTTP/.test(msg) ? `Sunucu izin vermedi (${msg}). Aynı anda başka bir yayın açık olabilir` : 'İnternet bağlantısı kurulamadı');
    emit('waiting', size()); state.t = setTimeout(() => startReq(job.url, 0), WAIT[fails++]);
  };
  const startReq = (u, redirects) => {
    if (state.canceled) return finishCancel();
    let from = size(), done = from, closed = false; const fail = m => { if (!closed) { closed = true; again(m); } };
    const req = (u.startsWith('https:') ? https : http).get(u, { headers: { 'User-Agent': 'IPTVSmartersPlayer', ...(from ? { Range: `bytes=${from}-` } : {}) } }, res => {
      const code = res.statusCode;
      if ([301, 302, 303, 307, 308].includes(code) && res.headers.location && redirects < 8) { closed = true; res.resume(); return startReq(new URL(res.headers.location, u).toString(), redirects + 1); }
      if (code === 416) {
        closed = true; res.resume(); const all = Number((/\/(\d+)/.exec(res.headers['content-range'] || '') || [])[1] || 0); if (all && all === from) return complete();
        try { fs.unlinkSync(partPath); } catch { } return ++restarts > 2 ? stop('Sunucu dosyayı vermedi') : startReq(job.url, 0);
      }
      if (code === 404 || code === 410) { closed = true; res.resume(); return stop('Dosya sunucuda bulunamadı'); }
      if (code < 200 || code >= 300) { res.resume(); return fail('HTTP ' + code); }
      const append = code === 206 && from > 0;
      if (!append && from > 0) { if (++restarts > 2) { closed = true; req.destroy(); return stop('Sunucu indirmeyi yarıda kesiyor ve kaldığı yerden sürdürmeye izin vermiyor'); } from = done = 0; }
      const len = Number(res.headers['content-length'] || 0); total = len ? done + len : -1;
      const ws = fs.createWriteStream(partPath, { flags: append ? 'a' : 'w' }); state.ws = ws; let last = 0, broken = '';
      res.on('data', c => { done += c.length; if (fails && done - from > 1048576) fails = 0; const now = Date.now(); if (now - last >= 450) { last = now; emit('downloading', done); } });
      res.on('error', e => { broken = e.message || 'koptu'; ws.end(); }); res.on('aborted', () => { broken = broken || 'koptu'; ws.end(); });
      res.pipe(ws);
      ws.on('error', () => { if (closed) return; closed = true; req.destroy(); state.canceled ? finishCancel() : stop('Dosya yazılamadı, yer dolmuş olabilir'); });
      ws.on('close', () => { if (closed) return; if (state.canceled) { closed = true; return finishCancel(); } if (broken || (total > 0 && size() < total)) return fail(broken || 'Bağlantı erken kapandı'); closed = true; size() < 100000 ? stop('Sunucu dosya yerine boş yanıt verdi') : complete(); });
    });
    state.req = req; req.setTimeout(30000, () => req.destroy(new Error('Zaman aşımı')));
    req.on('error', e => { if (!state.ws || state.ws.closed || state.ws.destroyed || !req.res) fail(e.message); });
  };
  const complete = () => { try { if (fs.existsSync(finalPath)) fs.unlinkSync(finalPath); fs.renameSync(partPath, finalPath); end({ type: 'dlDone', path: pathToFileURL(finalPath).href, sizeBytes: fs.statSync(finalPath).size }); } catch (e) { stop('Dosya kaydedilemedi'); } };
  state.cancel = () => { try { state.req && state.req.destroy(); state.ws && state.ws.destroy(); } catch { } clearTimeout(state.t); setTimeout(finishCancel, 50); };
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
      st.cancel && st.cancel();
    }
    return { ok: true };
  });
  ipcMain.handle('dl:delete', (_e, id) => {
    const st = cancels.get(id);
    if (st) {
      st.canceled = true;
      st.cancel && st.cancel();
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
    let freeMb = 0; try { const s = fs.statfsSync(dir); freeMb = Math.round(s.bavail * s.bsize / 1048576); } catch { }
    return { freeMb, files };
  });
  ipcMain.handle('dl:open', () => { shell.openPath(outDir()); return { ok: true }; });
}

module.exports = { init, WAIT: [2000, 4000, 8000, 15000, 30000, 30000, 60000, 60000, 60000, 60000] };
