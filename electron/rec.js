// Canlı yayın kaydı: düz akış (.ts) ya da HLS (.m3u8) kaydını Videolar\OG Player Kayıtlar klasörüne yazar.
const { app, ipcMain, shell } = require('electron');
const fs = require('fs'), path = require('path'), http = require('http'), https = require('https');
const jobs = new Map(); let seq = 0;
const UA = 'Mozilla/5.0 OGPlayer';
function dir() { const d = path.join(app.getPath('videos'), 'OG Player Kayıtlar'); fs.mkdirSync(d, { recursive: true }); return d; }
function safe(n) { return String(n || 'kayit').replace(/[^\p{L}\p{N} ._-]/gu, '').trim().slice(0, 60) || 'kayit'; }
function open(url, cb, hops = 0) {
  const lib = url.startsWith('https') ? https : http;
  const req = lib.get(url, { headers: { 'User-Agent': UA } }, res => {
    if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location && hops < 5) { res.resume(); return open(new URL(res.headers.location, url).href, cb, hops + 1); }
    cb(null, res, url);
  });
  req.on('error', e => cb(e)); return req;
}
function getText(url) { return new Promise((ok, no) => open(url, (e, res, fin) => { if (e) return no(e); if (res.statusCode !== 200) { res.resume(); return no(new Error('HTTP ' + res.statusCode)); } let b = ''; res.setEncoding('utf8'); res.on('data', c => b += c); res.on('end', () => ok({ text: b, url: fin })); res.on('error', no); })); }
function pipeTo(url, out, job) { return new Promise((ok, no) => { const r = open(url, (e, res) => { if (e) return no(e); if (res.statusCode !== 200) { res.resume(); return no(new Error('HTTP ' + res.statusCode)); } job.res = res; res.on('data', c => { out.write(c); job.bytes += c.length; }); res.on('end', ok); res.on('error', no); }); job.req = r; }); }
async function runRaw(job, url) { while (!job.stop) { try { await pipeTo(url, job.out, job); } catch (e) { if (job.stop) break; job.err = e.message; } if (!job.stop) await new Promise(r => setTimeout(r, 2000)); } }
async function runHls(job, url) {
  const seen = new Set(); let cur = url;
  while (!job.stop) {
    try {
      let { text, url: u } = await getText(cur); cur = u;
      if (/#EXT-X-STREAM-INF/.test(text)) { const L = text.split(/\r?\n/); let best = '', bw = -1; for (let i = 0; i < L.length; i++) { const m = /BANDWIDTH=(\d+)/.exec(L[i]); if (L[i].startsWith('#EXT-X-STREAM-INF') && m && +m[1] > bw) { bw = +m[1]; best = L[i + 1]; } } cur = new URL(best || L.find(x => x && !x.startsWith('#')), cur).href; continue; }
      const segs = text.split(/\r?\n/).filter(x => x && !x.startsWith('#')).map(x => new URL(x, cur).href);
      for (const s of segs) { if (job.stop) break; if (seen.has(s)) continue; seen.add(s); try { await pipeTo(s, job.out, job); } catch (e) { job.err = e.message; } }
      if (seen.size > 500) { const a = [...seen].slice(-200); seen.clear(); a.forEach(x => seen.add(x)); }
    } catch (e) { job.err = e.message; }
    if (!job.stop) await new Promise(r => setTimeout(r, 2000));
  }
}
function finish(id, why) {
  const job = jobs.get(id); if (!job) return; job.stop = true; clearTimeout(job.t);
  try { job.res && job.res.destroy(); job.req && job.req.destroy(); } catch { }
  setTimeout(() => { try { job.out.end(); } catch { } }, 300);
  jobs.delete(id); if (job.win && !job.win.isDestroyed()) job.win.webContents.send('rec:end', { id, why, file: job.file, bytes: job.bytes });
}
function init() {
  ipcMain.handle('rec:start', (e, o) => {
    const url = String(o.url || ''); if (!/^https?:/i.test(url)) return { ok: false, err: 'Adres geçersiz' };
    const d = new Date(), p = n => String(n).padStart(2, '0');
    const file = path.join(dir(), `${safe(o.name)} ${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}.${p(d.getMinutes())}.ts`);
    const id = ++seq, job = { id, file, bytes: 0, stop: false, out: fs.createWriteStream(file), win: require('electron').BrowserWindow.fromWebContents(e.sender) };
    jobs.set(id, job);
    const ms = Math.max(60000, Math.min(+o.ms || 3600000, 8 * 3600000)); job.t = setTimeout(() => finish(id, 'time'), ms);
    (/\.m3u8(\?|$)/i.test(url) ? runHls : runRaw)(job, url);
    return { ok: true, id, file, ms };
  });
  ipcMain.handle('rec:stop', (e, id) => { finish(id, 'user'); return true; });
  ipcMain.handle('rec:open', () => shell.openPath(dir()));
  app.on('before-quit', () => [...jobs.keys()].forEach(id => finish(id, 'quit')));
}
module.exports = { init };
