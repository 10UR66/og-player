'use strict';
/* ============ yardımcılar ============ */
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const hash = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36); };
const norm = s => String(s || '').toLocaleLowerCase('tr').replace(/ı/g, 'i').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const fmt = t => { if (!isFinite(t)) return '0:00'; t = Math.max(0, Math.floor(t)); const h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60), s = t % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s).padStart(2, '0'); };
const hm = ms => new Date(ms).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
const decode = buf => new TextDecoder('utf-8').decode(buf);
const LS = {
  get(k, d) { try { const v = localStorage.getItem('atv.' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('atv.' + k, JSON.stringify(v)); } catch { } }
};
const mem = new Map();
const idb = {
  db: null,
  open() {
    return this.db || (this.db = new Promise((res, rej) => {
      try {
        const r = indexedDB.open('akistv', 1);
        r.onupgradeneeded = () => r.result.createObjectStore('kv');
        r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
      } catch (e) { rej(e); }
    }));
  },
  async get(k) { try { const db = await this.open(); return await new Promise((res, rej) => { const q = db.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); }); } catch { return mem.get(k); } },
  async set(k, v) { try { const db = await this.open(); await new Promise((res, rej) => { const t = db.transaction('kv', 'readwrite'); t.objectStore('kv').put(v, k); t.oncomplete = res; t.onerror = () => rej(t.error); }); } catch { mem.set(k, v); } },
  async del(k) { try { const db = await this.open(); await new Promise((res, rej) => { const t = db.transaction('kv', 'readwrite'); t.objectStore('kv').delete(k); t.oncomplete = res; t.onerror = () => rej(t.error); }); } catch { mem.delete(k); } }
};
const IC = {
  live: 'M21 3H3c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h5v2h8v-2h5c1.1 0 1.99-.9 1.99-2L23 5c0-1.1-.9-2-2-2zm0 14H3V5h18v12z',
  movie: 'M18 4l2 4h-3l-2-4h-2l2 4h-3l-2-4H8l2 4H7L5 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V4h-4z',
  series: 'M4 6H2v14c0 1.1.9 2 2 2h14v-2H4V6zm16-4H8c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm-8 12.5v-9l6 4.5-6 4.5z',
  fav: 'M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z',
  set: 'M19.43 12.98c.04-.32.07-.64.07-.98s-.03-.66-.07-.98l2.11-1.65c.19-.15.24-.42.12-.64l-2-3.46c-.12-.22-.39-.3-.61-.22l-2.49 1c-.52-.4-1.08-.73-1.69-.98l-.38-2.65A.488.488 0 0 0 14 2h-4c-.25 0-.46.18-.49.42l-.38 2.65c-.61.25-1.17.59-1.69.98l-2.49-1c-.23-.09-.49 0-.61.22l-2 3.46c-.13.22-.07.49.12.64l2.11 1.65c-.04.32-.07.65-.07.98s.03.66.07.98l-2.11 1.65c-.19.15-.24.42-.12.64l2 3.46c.12.22.39.3.61.22l2.49-1c.52.4 1.08.73 1.69.98l.38 2.65c.03.24.24.42.49.42h4c.25 0 .46-.18.49-.42l.38-2.65c.61-.25 1.17-.59 1.69-.98l2.49 1c.23.09.49 0 .61-.22l2-3.46c.12-.22.07-.49-.12-.64l-2.11-1.65zM12 15.5c-1.93 0-3.5-1.57-3.5-3.5s1.57-3.5 3.5-3.5 3.5 1.57 3.5 3.5-1.57 3.5-3.5 3.5z',
  search: 'M15.5 14h-.79l-.28-.27A6.471 6.471 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z',
  play: 'M8 5v14l11-7z', pause: 'M6 19h4V5H6v14zm8-14v14h4V5h-4z',
  vol: 'M3 9v6h4l5 5V4L7 9H3zm13.5 3A4.5 4.5 0 0 0 14 7.97v8.05c1.48-.73 2.5-2.25 2.5-4.02z',
  mute: 'M16.5 12A4.5 4.5 0 0 0 14 7.97v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51A8.796 8.796 0 0 0 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06a8.99 8.99 0 0 0 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4L9.91 6.09 12 8.18V4z',
  home: 'M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z',
  hist: 'M13 3a9 9 0 0 0-9 9H1l3.89 3.89.07.14L9 12H6c0-3.87 3.13-7 7-7s7 3.13 7 7-3.13 7-7 7c-1.93 0-3.68-.79-4.94-2.06l-1.42 1.42A8.954 8.954 0 0 0 13 21a9 9 0 0 0 0-18zm-1 5v5l4.28 2.54.72-1.21-3.5-2.08V8H12z',
  dl: 'M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z',
  list: 'M3 13h2v-2H3v2zm0 4h2v-2H3v2zm0-8h2V7H3v2zm4 4h14v-2H7v2zm0 4h14v-2H7v2zM7 7v2h14V7H7z',
  person: 'M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z',
  lock: 'M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z',
  label: 'M17.63 5.84C17.27 5.33 16.67 5 16 5L5 5.01C3.9 5.01 3 5.9 3 7v10c0 1.1.9 1.99 2 1.99L16 19c.67 0 1.27-.33 1.63-.84L22 12l-4.37-6.16z',
  dns: 'M20 13H4c-.55 0-1 .45-1 1v6c0 .55.45 1 1 1h16c.55 0 1-.45 1-1v-6c0-.55-.45-1-1-1zM7 19c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zM20 3H4c-.55 0-1 .45-1 1v6c0 .55.45 1 1 1h16c.55 0 1-.45 1-1V4c0-.55-.45-1-1-1zM7 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2z',
  eye: 'M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z',
  link: 'M3.9 12c0-1.71 1.39-3.1 3.1-3.1h4V7H7c-2.76 0-5 2.24-5 5s2.24 5 5 5h4v-1.9H7c-1.71 0-3.1-1.39-3.1-3.1zM8 13h8v-2H8v2zm9-6h-4v1.9h4c1.71 0 3.1 1.39 3.1 3.1s-1.39 3.1-3.1 3.1h-4V17h4c2.76 0 5-2.24 5-5s-2.24-5-5-5z',
  file: 'M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z',
  close: 'M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z',
  refresh: 'M17.65 6.35A7.958 7.958 0 0 0 12 4c-4.42 0-7.99 3.58-7.99 8s3.57 8 7.99 8c3.73 0 6.84-2.55 7.73-6h-2.08A5.99 5.99 0 0 1 12 18c-3.31 0-6-2.69-6-6s2.69-6 6-6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z'
};
const svg = p => `<svg viewBox="0 0 24 24"><path d="${p}"/></svg>`;
let toastT;
function toast(msg, ms = 3200) { const t = $('#toast'); t.textContent = msg; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => t.hidden = true, ms); }
function busy(msg) { const b = $('#busy'); if (!msg) { b.hidden = true; return; } $('#busyt').textContent = msg; b.hidden = false; }

/* ============ durum ============ */
const S = Object.assign({ theme: 'dark', engine: 'auto', xfmt: 'm3u8', aspect: 'fill', buf: 'high', epgAuto: true, proxy: '', fsOpen: true, skin: '', fx: 'on', ota: 'on', homebg: 'on', autoUp: '8' }, LS.get('st', {}));
const DEFAULT_SKIN = 'v28', FORCE_SKIN = 'v28';
S.skin = FORCE_SKIN;
if (!S._v12) { S.aspect = 'fill'; S.buf = 'high'; S._v12 = 1; LS.set('st', S); }
const ASPECT_BTN = { fill: 'Tam ekran', cover: 'Doldur', contain: 'Orijinal oran' };
const ASPECT_TR = { fill: 'Tam ekran (ekranı kapla)', cover: 'Doldur (yakınlaştır)', contain: '16:9 (orijinal oran)' };
let nativeProxy = '';
let hasExo = false;
let hasApkInstaller = false;
let hasOffline = false;
let dlFreeMb = 0;
let dlMeta = LS.get('dl', {});
const dlActive = {};
/* kanal adı: ülke eki atılır, 4K ve HD ayrı yazılır */
function chName(n) {
  let s = String(n || '').replace(/^\s*(?:\[?[A-Z]{2,3}\]?|4K)\s*[:|]\s*/, '').replace(/\s*\((?:tv\+?|yedek|backup|\d)\)\s*$/i, ''), q = '', m;
  const R = /[\s([|-]*\b(4k|uhd|8k|full\s?hd|fhd|hd|sd|raw|hevc|h265|50\s?fps|1080p|2160p|720p)\b\+?\s*[)\]]?\s*$/i;
  while ((m = R.exec(s)) && m.index > 0) { const t = m[1].toUpperCase().replace(/\s/g, ''); q = /4K|UHD|2160P/.test(t) ? '4K' : q || (/FULLHD|FHD|1080P/.test(t) ? 'FHD' : /^(HD|720P)$/.test(t) ? 'HD' : t === 'SD' ? 'SD' : ''); s = s.slice(0, m.index); }
  return [s.trim() || String(n || ''), q];
}
/* "Dizi - S01E02 - 2. Bölüm" */
function epParts(n) { const m = /^(.*?)[\s\-–:.|]*\bS\s?(\d{1,2})\s*\.?\s*E\s?(\d{1,3})\b[\s\-–:.]*(.*)$/i.exec(String(n || '')); return m ? { show: m[1].trim(), s: +m[2], e: +m[3], name: /^\d*\.?\s*b[öo]l[üu]m(\s*\d+)?$/i.test(m[4].trim()) ? '' : m[4].trim() } : null; }
function shownOf(it) {
  if (it.kind === 'live') return [chName(it.n)[0], it.g || ''];
  const p = epParts(it.n), sh = it.sk && data.series.find(s => s.k === it.sk), g = /^(Devam et|Çevrimdışı)$/.test(it.g || '') ? '' : it.g || '';
  if (p || (it.s && it.e)) { const q = p || { s: it.s, e: it.e, name: '' }; return [(sh && sh.n) || q.show || it.n, `${q.s}. sezon, ${q.e}. bölüm${q.name && q.name !== (sh && sh.n) ? ', ' + q.name : ''}`]; }
  return [String(it.n || '').replace(/^\s*[A-Z]{2,3}\s*[:|]\s*/, ''), g];
}
/* kuyruktaki sonraki gerçekten aynı dizinin bölümü mü */
function hasNextEp() {
  const a = P.item, b = P.queue[P.qi + 1]; if (!a || !b || a.kind !== 'series' || b.kind !== 'series') return false;
  if (a.sk && b.sk) return a.sk === b.sk; const x = epParts(a.n), y = epParts(b.n); return !!(x && y && x.show.toLowerCase() === y.show.toLowerCase());
}
const dlId = k => String(k || '').replace(/[^a-zA-Z0-9_-]/g, '_');
const isDl = k => !!(dlMeta[k] && dlMeta[k].path);
const useExo = () => hasExo && (S.engine === 'auto' || S.engine === 'exo');
let playlists = LS.get('pl', []);
let activePid = LS.get('act', 'all');
let favs = new Set(LS.get('fv', []));
let prog = LS.get('pg', {});
let zone = 'ui', li = 0, kbd = false, sideItem = null;
const isWide = () => innerWidth >= 860 && innerHeight > innerWidth;
const APP_VER = '3.8.1';
const NATIVE_VER = window.OG_NATIVE || window.OG_BUILT || APP_VER;

const store = {};        // pid -> {items, shows}
const epgData = {};      // pid -> {p:{id:[[s,e,t]]}, names:{norm:id}}
let data = { live: [], movie: [], series: [] };
let tab = 'home', cat = '*', query = '', sort = 'def';
const TABS = [['home', 'Ana sayfa', IC.home], ['live', 'Canlı TV', IC.live], ['movie', 'Filmler', IC.movie], ['series', 'Diziler', IC.series], ['fav', 'Favoriler', IC.fav]];
const logoSvg = z => `<span class="lgo" style="width:${z}px;height:${z}px"><svg viewBox="0 0 100 100"><path d="M38 27v46l37-23z" fill="#fff"/></svg></span>`;
const saveSt = () => LS.set('st', S);
const savePl = () => LS.set('pl', playlists);
function applyTheme() {
  let t = S.theme; if (t === 'auto') t = matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  document.documentElement.dataset.theme = t;
}

/* ============ ağ ============ */
const b64buf = b => { const s = atob(b), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u.buffer; };
async function netGet(url) {
  const cap = window.Capacitor;
  if (cap && cap.isNativePlatform && cap.isNativePlatform() && cap.Plugins && cap.Plugins.CapacitorHttp) {
    const r = await cap.Plugins.CapacitorHttp.get({ url, responseType: 'blob', readTimeout: 90000, connectTimeout: 20000 });
    if (r.status >= 400) throw new Error('Sunucu hatası: HTTP ' + r.status);
    if (typeof r.data !== 'string') return new TextEncoder().encode(JSON.stringify(r.data)).buffer;
    const ct = Object.entries(r.headers || {}).find(([k]) => k.toLowerCase() === 'content-type');
    if (ct && String(ct[1]).toLowerCase().includes('application/json')) return new TextEncoder().encode(r.data).buffer;
    return b64buf(r.data);
  }
  let r;
  try { r = await fetch(url); }
  catch (e) {
    if (S.proxy) r = await fetch(S.proxy + encodeURIComponent(url));
    else throw new Error('Adrese ulaşılamadı. Tarayıcıda çalışıyorsan CORS engeli olabilir; Android/Windows uygulamasında bu sorun olmaz. Ayarlardan "CORS vekili" de girebilirsin.');
  }
  if (!r.ok) throw new Error('Sunucu hatası: HTTP ' + r.status);
  return r.arrayBuffer();
}
async function gunzipIfNeeded(buf) {
  const u = new Uint8Array(buf);
  if (u[0] === 0x1f && u[1] === 0x8b && 'DecompressionStream' in window) {
    const ds = new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip')));
    return ds.arrayBuffer();
  }
  return buf;
}

/* ============ ayrıştırıcılar ============ */
const reAttr = /([\w-]+)="([^"]*)"/g;
const reSE = /^(.*?)[\s._\-:]*[(\[]?\bS(\d{1,2})\s*[ ._-]?\s*E(\d{1,3})\b/i;
const reTR = /^(.*?)[\s._\-:]*(\d{1,2})\.?\s*sezon\s*[-–]?\s*(\d{1,3})\.?\s*b[öo]l[üu]m/i;
function detectKind(name, group, url) {
  if (/\/movie\//i.test(url)) return 'movie';
  if (/\/series\//i.test(url)) return 'series';
  if (reSE.test(name) || reTR.test(name)) return 'series';
  if (/\b(dizi|series|season|sezon)\b/i.test(group)) return 'series';
  if (/\b(film|movie|sinema|vod|cinema)/i.test(group)) return 'movie';
  if (/\.(mp4|mkv|avi|mov|wmv)(\?|$)/i.test(url)) return 'movie';
  return 'live';
}
function parseM3U(text, pid) {
  const lines = text.split(/\r?\n/);
  const items = [], eps = [];
  let epg = '', cur = null;
  for (let raw of lines) {
    const line = raw.trim(); if (!line) continue;
    if (line.startsWith('#EXTM3U')) { const m = /(?:x-tvg-url|url-tvg)="([^"]+)"/i.exec(line); if (m) epg = m[1].split(',')[0]; continue; }
    if (line.startsWith('#EXTINF')) {
      const a = {}; let m; reAttr.lastIndex = 0;
      while ((m = reAttr.exec(line))) a[m[1].toLowerCase()] = m[2];
      const ci = line.indexOf(',', Math.max(line.lastIndexOf('"') + 1, 0));
      cur = { n: (ci >= 0 ? line.slice(ci + 1).trim() : '') || a['tvg-name'] || 'Adsız', l: a['tvg-logo'] || '', g: a['group-title'] || 'Diğer', t: a['tvg-id'] || '', no: a['tvg-chno'] || '' };
      continue;
    }
    if (line.startsWith('#EXTGRP:') && cur) { if (!cur.g || cur.g === 'Diğer') cur.g = line.slice(8).trim(); continue; }
    if (line[0] === '#') continue;
    if (!cur) continue;
    cur.u = line; cur.pid = pid;
    cur.kind = detectKind(cur.n, cur.g, cur.u);
    cur.k = pid + ':' + hash(cur.n + '|' + cur.u);
    (cur.kind === 'series' ? eps : items).push(cur);
    cur = null;
  }
  return { items, shows: groupSeries(eps, pid), epg };
}
function groupSeries(eps, pid) {
  const map = new Map();
  for (const it of eps) {
    let m = reSE.exec(it.n), s = 1, e = 0, name = it.n;
    if (m) { name = m[1]; s = +m[2]; e = +m[3]; }
    else if ((m = reTR.exec(it.n))) { name = m[1]; s = +m[2]; e = +m[3]; }
    name = (name || it.n).replace(/[\s\-–:._]+$/, '').trim() || it.n;
    const key = norm(name) + '|' + it.g;
    let sh = map.get(key);
    if (!sh) { sh = { kind: 'show', k: pid + ':s:' + hash(key), n: name, l: it.l, g: it.g, pid, eps: [] }; map.set(key, sh); }
    if (!sh.l && it.l) sh.l = it.l;
    sh.eps.push({ k: it.k, n: it.n, u: it.u, l: it.l, s, e, kind: 'series', pid });
  }
  for (const sh of map.values()) sh.eps.sort((a, b) => a.s - b.s || a.e - b.e);
  return [...map.values()];
}
const normHost = h => { h = h.trim().replace(/\/+$/, ''); if (!/^https?:\/\//i.test(h)) h = 'http://' + h; return h; };

/* ---- sunucuya giriş ---- */
const withTimeout = (pr, ms) => Promise.race([pr, new Promise((_, rej) => setTimeout(() => rej(new Error('Zaman aşımı: sunucu yanıt vermedi.')), ms))]);
const xtProbe = async (base, user, pass) => JSON.parse(decode(await withTimeout(netGet(`${base}/player_api.php?username=${encodeURIComponent(user)}&password=${encodeURIComponent(pass)}`), 15000)));
/* sağlayıcı adresteki numarayı değiştirirse (sunucu1 → sunucu2) yenisini ara.
   Şifre yalnızca aynı ana alan adına gönderilir; ana adın kendisi değişiyorsa önce sorulur. */
const scanAt = {};
function hostVariants(host) {
  let u; try { u = new URL(normHost(host)); } catch { return null; }
  const L = u.hostname.split('.'); if (/^[\d.]+$/.test(u.hostname) || L.length < 2) return null;
  const root = L.length > 2 && /^(com|net|org|co|gen|web|info)$/.test(L[L.length - 2]) && L[L.length - 1].length === 2 ? 3 : 2;
  let at = -1; for (let i = 0; i < L.length - root + 1; i++) if (/\d/.test(L[i])) { at = i; break; }
  if (at < 0) return null;
  const m = /^(.*?)(\d+)(\D*)$/.exec(L[at]); if (!m || m[2].length > 4) return null;
  const n = +m[2], list = [1, 2, 3, 4, 5, 6, -1, -2].map(d => n + d).filter(v => v >= 0).map(v => { const q = L.slice(); q[at] = m[1] + String(v).padStart(m[2].length, '0') + m[3]; return `${u.protocol}//${q.join('.')}${u.port ? ':' + u.port : ''}`; });
  return { list, same: at < L.length - root };
}
async function scanHost(p) {
  const x = p.xt, v = x.host && hostVariants(x.host); if (!v || Date.now() - (scanAt[p.id] || 0) < 60000) return null; scanAt[p.id] = Date.now();
  const ask = async (b, q) => { try { return JSON.parse(decode(await withTimeout(netGet(`${b}/player_api.php${q}`), 8000))); } catch { return null; } };
  const auth = `?username=${encodeURIComponent(x.user)}&password=${encodeURIComponent(x.pass)}`, okj = j => j && j.user_info && +j.user_info.auth === 1;
  for (let i = 0; i < v.list.length; i += 4) {
    const g = v.list.slice(i, i + 4), r = await Promise.all(g.map(b => ask(b, v.same ? auth : '')));
    for (let k = 0; k < g.length; k++) {
      if (v.same) { if (okj(r[k])) return { host: g[k], info: r[k] }; continue; }
      if (!r[k] || !r[k].user_info) continue;
      if (!confirm(`Eski sunucu yanıt vermiyor. Şu adres yanıt veriyor:\n\n${g[k]}\n\nSağlayıcın bu adrese mi geçti? Tamam dersen kullanıcı adın ve şifren bu adrese gönderilir.`)) return null;
      const j = await ask(g[k], auth); if (okj(j)) return { host: g[k], info: j };
    }
  }
  return null;
}
async function pickHost(p) {
  const x = p.xt;
  const c = [], add = h => { h = (h || '').trim(); if (h && !c.some(y => normHost(y).toLowerCase() === normHost(h).toLowerCase())) c.push(h); };
  add(x.host); add(x.alt); (x.hosts || []).forEach(add);
  if (!c.length) throw new Error('Sunucu adresi bulunamadı. Adresi kontrol et.');
  let authErr = null, netErr = null;
  for (const h of c) {
    try {
      const j = await xtProbe(normHost(h), x.user, x.pass);
      if (j && j.user_info && +j.user_info.auth === 1) { const s = j.server_info; if (s && s.url && /^[\w.-]+\.[a-z]{2,}$/i.test(s.url)) x.alt = `${s.server_protocol === 'https' ? 'https' : 'http'}://${s.url}:${s.server_protocol === 'https' ? s.https_port || 443 : s.port || 80}`; return { host: h, info: j }; }
      authErr = new Error('Giriş başarısız: kullanıcı adı veya şifre hatalı.');
    } catch (e) { netErr = e; }
  }
  if (!authErr) { const f = await scanHost(p); if (f) return f; }
  throw authErr || netErr;
}
function applyHost(p, host) {
  const x = p.xt; if (normHost(host) === normHost(x.host || 'x')) return false;
  if (!x.built && x.host) x.built = normHost(x.host);
  x.host = host; savePl(); return true;
}
function fixHost(it, url) {
  const p = it.pid && playlists.find(q => q.id === it.pid);
  if (!p || p.type !== 'xtream' || !p.xt.built || !p.xt.host) return url;
  const cur = normHost(p.xt.host);
  return p.xt.built !== cur && url.startsWith(p.xt.built) ? cur + url.slice(p.xt.built.length) : url;
}
async function loadXtream(p, auto) {
  const pk = await pickHost(p); applyHost(p, pk.host);
  const { user, pass } = p.xt; const base = normHost(p.xt.host);
  const api = a => `${base}/player_api.php?username=${encodeURIComponent(user)}&password=${encodeURIComponent(pass)}${a ? '&action=' + a : ''}`;
  const J = async a => JSON.parse(decode(await netGet(api(a))));
  const info = pk.info;
  const L = a => J(a).then(j => Array.isArray(j) ? j : null).catch(() => null), sec = x => +x > 1e12 ? +x : +x > 1e9 ? +x * 1000 : /^\d{4}-\d\d-\d\d/.test(x || '') ? Date.parse(String(x).replace(' ', 'T')) || 0 : 0;
  const [lc, lsx, vc, vsx, sc, ssx] = await Promise.all([L('get_live_categories'), L('get_live_streams'), L('get_vod_categories'), L('get_vod_streams'), L('get_series_categories'), L('get_series')]);
  if (!lsx && !vsx && !ssx) throw new Error('Liste alınamadı: sunucu yanıt vermedi. Biraz sonra tekrar dene.');
  const cm = arr => { const m = {}; (arr || []).forEach(c => m[c.category_id] = c.category_name); return m; };
  const lcm = cm(lc), vcm = cm(vc), scm = cm(sc), items = [], shows = [], pid = p.id;
  const eu = encodeURIComponent(user), ep = encodeURIComponent(pass);
  (lsx || []).forEach(x => items.push({ k: pid + ':l' + x.stream_id, n: x.name, l: x.stream_icon || '', g: lcm[x.category_id] || 'Diğer', t: x.epg_channel_id || '', u: `${base}/live/${eu}/${ep}/${x.stream_id}`, xl: 1, kind: 'live', pid, ar: +x.tv_archive ? (+x.tv_archive_duration || 1) : 0, ad: sec(x.added) }));
  (vsx || []).forEach(x => items.push({ k: pid + ':v' + x.stream_id, n: x.name, l: x.stream_icon || '', g: vcm[x.category_id] || 'Diğer', u: `${base}/movie/${eu}/${ep}/${x.stream_id}.${x.container_extension || 'mp4'}`, kind: 'movie', pid, ad: sec(x.added) }));
  (ssx || []).forEach(x => shows.push({ kind: 'show', k: pid + ':x' + x.series_id, n: x.name, l: x.cover || '', g: scm[x.category_id] || 'Diğer', pid, x: x.series_id, eps: null, lm: sec(x.last_modified) }));
  /* bir bölüm gelmediyse eldekini koru */
  const old = store[pid];
  if (old) {
    const miss = r => !r || (auto && !r.length), ob = p.xt.built, mv = it => ob && ob !== base && it.u && it.u.startsWith(ob) ? Object.assign({}, it, { u: base + it.u.slice(ob.length) }) : it;
    if (miss(lsx)) for (const it of old.items) if (it.kind === 'live') items.push(mv(it));
    if (miss(vsx)) for (const it of old.items) if (it.kind === 'movie') items.push(mv(it));
    if (miss(ssx)) for (const it of old.shows) shows.push(it);
  }
  const ui = info.user_info; return { base, items, shows, uinfo: { exp: +ui.exp_date || 0, status: ui.status || '', max: ui.max_connections || '', act: ui.active_cons || '' }, epg: `${base}/xmltv.php?username=${encodeURIComponent(user)}&password=${encodeURIComponent(pass)}` };
}
async function loadXtreamEps(sh) {
  const p = playlists.find(x => x.id === sh.pid); const { host, user, pass } = p.xt; const base = normHost(host);
  const buf = await netGet(`${base}/player_api.php?username=${encodeURIComponent(user)}&password=${encodeURIComponent(pass)}&action=get_series_info&series_id=${sh.x}`);
  const j = JSON.parse(decode(buf)); const eps = [];
  Object.keys(j.episodes || {}).forEach(sn => (j.episodes[sn] || []).forEach(e => eps.push({
    k: sh.pid + ':e' + e.id, n: e.title || `${sh.n} S${sn}E${e.episode_num}`, s: +sn, e: +e.episode_num,
    u: `${base}/series/${encodeURIComponent(user)}/${encodeURIComponent(pass)}/${e.id}.${e.container_extension || 'mp4'}`, l: (e.info && e.info.movie_image) || sh.l, kind: 'series', pid: sh.pid
  })));
  eps.sort((a, b) => a.s - b.s || a.e - b.e);
  if (j.info && j.info.cover && !sh.l) sh.l = j.info.cover;
  return eps;
}

/* ---- EPG ---- */
function xt(s) {
  const m = /^(\d{4})(\d\d)(\d\d)(\d\d)(\d\d)(\d\d)?\s*([+-]\d{4})?/.exec(s || ''); if (!m) return 0;
  let t = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +(m[6] || 0));
  if (m[7]) { const sg = m[7][0] === '-' ? -1 : 1; t -= sg * ((+m[7].slice(1, 3)) * 60 + (+m[7].slice(3, 5))) * 60000; }
  return t;
}
const unent = s => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;|&#39;/g, "'");
function parseXmltv(xml) {
  const now = Date.now(), from = now - 3 * 3600e3, to = now + 36 * 3600e3;
  const p = {}, names = {};
  for (const m of xml.matchAll(/<channel\s+id="([^"]*)"[^>]*>([\s\S]*?)<\/channel>/g)) {
    const id = unent(m[1]).toLowerCase();
    for (const d of m[2].matchAll(/<display-name[^>]*>([^<]*)<\/display-name>/g)) names[norm(unent(d[1]))] = id;
  }
  for (const m of xml.matchAll(/<programme\s+([^>]*)>([\s\S]*?)<\/programme>/g)) {
    const at = m[1]; const st = /start="([^"]+)"/.exec(at), sp = /stop="([^"]+)"/.exec(at), ch = /channel="([^"]*)"/.exec(at);
    if (!st || !sp || !ch) continue;
    const s = xt(st[1]), e = xt(sp[1]); if (e < from || s > to) continue;
    const tt = /<title[^>]*>([^<]*)<\/title>/.exec(m[2]); const id = unent(ch[1]).toLowerCase();
    const dd = /<desc[^>]*>([^<]*)<\/desc>/.exec(m[2]);
    (p[id] || (p[id] = [])).push([s, e, tt ? unent(tt[1]) : '', dd ? unent(dd[1]).slice(0, 160) : '']);
  }
  for (const k in p) p[k].sort((a, b) => a[0] - b[0]);
  return { p, names, ts: now };
}
async function loadEpg(pl, force) {
  const url = pl.epg || pl.epgAuto; if (!url) return;
  const key = 'epg:' + pl.id;
  let d = await idb.get(key);
  if (d && !force && (!S.epgAuto || Date.now() - d.ts < 6 * 3600e3)) { epgData[pl.id] = d; return; }
  if (!force && !S.epgAuto) return;
  if (d) epgData[pl.id] = d;
  try {
    const buf = await gunzipIfNeeded(await netGet(url));
    d = parseXmltv(decode(buf));
    epgData[pl.id] = d; epgVer++; await idb.set(key, d); paint(true); if (sideItem) updateSide(sideItem);
  } catch (e) { console.warn('EPG', e); if (force) toast('Program rehberi alınamadı: ' + e.message); }
}
let epgVer = 0;
function epgArr(it) {
  const d = epgData[it.pid]; if (!d) return null;
  if (it._ev !== epgVer) { it._e = undefined; it._ev = epgVer; }
  if (it._e === undefined) it._e = (it.t && d.p[it.t.toLowerCase()]) ? it.t.toLowerCase() : (d.names[norm(it.n)] || null);
  return (it._e && d.p[it._e]) || null;
}
function nowNext(it) {
  const arr = epgArr(it); if (!arr) return null;
  const now = Date.now();
  for (let i = 0; i < arr.length; i++) if (arr[i][0] <= now && now < arr[i][1]) return { cur: arr[i], next: arr[i + 1] };
  return null;
}

/* ============ listeler ============ */
/* yeni eklenenler: her yenilemede eski listeyle karşılaştırılır */
const NEW_DAYS = 7, newMap = {}; let newCache = {};
const kindOf = x => x.kind === 'show' ? 'series' : x.kind;
async function markNew(p, old, res) {
  const now = Date.now(), m = {}, all = [...res.items, ...res.shows], was = newMap[p.id] || {}, cnt = { live: 0, movie: 0, series: 0 };
  const have = new Set(), oc = { live: 0, movie: 0, series: 0 }; if (old) for (const x of [...old.items, ...old.shows]) { have.add(x.k); oc[kindOf(x)]++; }
  const fresh = { live: [], movie: [], series: [] };
  for (const x of all) { if (was[x.k] > now - NEW_DAYS * 864e5) m[x.k] = was[x.k]; if (!have.has(x.k)) fresh[kindOf(x)].push(x.k); }
  /* bölüm ilk kez geldiyse ya da baştan aşağı değiştiyse hiçbiri "yeni" sayılmaz */
  for (const k in fresh) if (oc[k] && fresh[k].length <= Math.max(20, oc[k] * .3)) { cnt[k] = fresh[k].length; for (const q of fresh[k]) m[q] = now; }
  newMap[p.id] = m; newCache = {}; await idb.set('new:' + p.id, m); return cnt;
}
function newOf(t) {
  if (newCache[t]) return newCache[t];
  const now = Date.now(), from = now - NEW_DAYS * 864e5, all = data[t] || [], ok = v => v > from && v < now + 864e5, map = new Map();
  let n = 0; for (const x of all) if (ok(x.ad || x.lm)) n++;
  const useAd = n <= Math.max(20, all.length * .3);
  for (const x of all) { const a = (newMap[x.pid] || {})[x.k] || 0, b = useAd ? x.ad || x.lm || 0 : 0; if (ok(a)) map.set(x, { ts: a, s: 'Yeni' }); else if (ok(b)) map.set(x, { ts: b, s: x.lm ? 'Güncellendi' : 'Yeni' }); }
  /* son 7 günde gelen yoksa en son eklenen 40 içerik */
  if (!map.size && useAd) for (const x of all.filter(y => y.ad && y.ad < now).sort((a, b) => b.ad - a.ad).slice(0, 40)) map.set(x, { ts: x.ad, s: 'Yeni' });
  /* önce yeni gelenler, sonra güncellenen diziler */
  const up = x => map.get(x).s === 'Yeni' ? 0 : 1, list = [...map.keys()].sort((a, b) => up(a) - up(b) || map.get(b).ts - map.get(a).ts);
  return newCache[t] = { list, map };
}
const newTag = x => { const t = kindOf(x), r = data[t] && newOf(t).map.get(x); return r && Date.now() - r.ts < 3 * 864e5 ? r.s : ''; };
async function refreshPlaylist(p, text, auto) {
  let res; const old = store[p.id];
  if (p.type === 'xtream') res = await loadXtream(p, auto);
  else {
    if (text == null) { if (!p.url) throw new Error('Dosyadan eklenen liste yenilenemez; dosyayı yeniden yükle.'); text = decode(await netGet(p.url)); }
    res = parseM3U(text, p.id);
  }
  if (!res.items.length && !res.shows.length) throw new Error('Listede içerik bulunamadı. Bağlantı doğru bir M3U listesi mi?');
  p.fresh = await markNew(p, old, res);
  store[p.id] = res; await idb.set('pl:' + p.id, { items: res.items, shows: res.shows });
  p.count = res.items.length + res.shows.length; p.updated = Date.now(); p.nv = 1; if (res.epg) p.epgAuto = res.epg; if (res.uinfo) p.info = res.uinfo; if (res.base && p.xt) p.xt.built = res.base;
  savePl();
}
async function addPlaylist(cfg) {
  const p = { id: 'p' + Date.now().toString(36), name: cfg.name || 'Liste', type: cfg.type, url: cfg.url || '', epg: cfg.epg || '', xt: cfg.xt || null, updated: 0, count: 0 };
  busy('Liste indiriliyor ve işleniyor…');
  try {
    await refreshPlaylist(p, cfg.text);
    playlists.push(p); savePl(); rebuild(); renderPlSel(); closeModal(); hideLogin(); setTab('home');
    toast(`“${p.name}” eklendi: ${p.count} içerik`);
    loadEpg(p);
  } catch (e) { toast(e.message, 6000); }
  finally { busy(false); }
}
async function removePlaylist(id) {
  playlists = playlists.filter(p => p.id !== id); savePl(); delete store[id]; delete epgData[id];
  delete newMap[id]; await idb.del('new:' + id); await idb.del('pl:' + id); await idb.del('epg:' + id);
  if (activePid === id) { activePid = 'all'; LS.set('act', 'all'); }
  rebuild(); renderPlSel();
}
function rebuild() { fillData(); cat = '*'; if (tab === 'home') renderHome(); else buildView(); }
/* kullanıcının yerini bozmadan yenile */
function softRebuild() {
  const x = view[li], top = $('#list').scrollTop, i0 = li, c0 = L.cols; fillData();
  if (tab === 'home') return renderHome();
  if (cat !== '*' && cat !== '★' && cat !== '▶' && !(data[tab] || []).some(y => y.g === cat) && cat !== '✦') cat = '*';
  buildView(); const i = x ? view.findIndex(y => y.k === x.k) : -1;
  if (i >= 0) { li = i; $('#list').scrollTop = Math.max(0, top + (Math.floor(i / L.cols) - Math.floor(i0 / c0)) * L.rowH); }
  lastRange = ''; paint(true);
}
function fillData() {
  const d = { live: [], movie: [], series: [] };
  for (const p of playlists) {
    if (activePid !== 'all' && activePid !== p.id) continue;
    const s = store[p.id]; if (!s) continue;
    for (const it of s.items) d[it.kind === 'movie' ? 'movie' : 'live'].push(it);
    for (const sh of s.shows) d.series.push(sh);
  }
  data = d; catCache = {}; newCache = {};
}
function renderPlSel() {
  const s = $('#plsel');
  s.innerHTML = `<option value="all">Tüm listeler</option>` + playlists.map(p => `<option value="${p.id}">${esc(p.name)}</option>`).join('');
  if (activePid !== 'all' && !playlists.some(p => p.id === activePid)) activePid = 'all';
  s.value = activePid; s.style.display = playlists.length > 1 ? '' : 'none';
}

/* ============ liste ekranı ============ */
const NOCAT = ['fav', 'search', 'hist'];
const KIND_TR = { live: 'Canlı TV', movie: 'Film', series: 'Dizi', show: 'Dizi' };
let view = [], catCache = {}, lastRange = '', L = { grid: false, cols: 1, rowH: 68, cardW: 0 };
const allEntries = () => [...data.live, ...data.movie, ...data.series];
function entriesForTab() {
  if (tab === 'fav') return allEntries().filter(x => favs.has(x.k));
  if (tab === 'search') return query.trim().length >= 2 ? allEntries() : [];
  return data[tab] || [];
}
function contList(kinds) {
  return Object.entries(prog).filter(([, v]) => v.d && v.t / v.d > 0.02 && v.t / v.d < 0.95 && kinds.includes(v.kind))
    .sort((a, b) => b[1].ts - a[1].ts).map(([k, v]) => ({ k, n: v.n, u: v.u, l: v.l, kind: v.kind, g: 'Devam et', pid: v.pid }));
}
function getCats() {
  if (NOCAT.includes(tab)) return [];
  if (catCache[tab]) return catCache[tab];
  const m = new Map(); for (const x of data[tab]) m.set(x.g, (m.get(x.g) || 0) + 1);
  return catCache[tab] = [...m.entries()].sort((a, b) => a[0].localeCompare(b[0], 'tr'));
}
function buildView() {
  let list;
  if (tab === 'hist') list = contList(['movie', 'series']);
  else if (cat === '▶') list = contList([tab === 'series' ? 'series' : 'movie']);
  else {
    list = entriesForTab();
    if (cat === '✦' && data[tab]) list = newOf(tab).list;
    else if (cat === '★') list = list.filter(x => favs.has(x.k));
    else if (cat !== '*' && !NOCAT.includes(tab)) list = list.filter(x => x.g === cat);
  }
  const q = norm(query.trim());
  if (q) { const parts = q.split(/\s+/); list = list.filter(x => { const s = x._s || (x._s = norm(x.n)); return parts.every(p => s.includes(p)); }); }
  if (sort === 'az') list = [...list].sort((a, b) => a.n.localeCompare(b.n, 'tr'));
  view = list; li = 0; renderCats(); layout(); $('#list').scrollTop = 0; lastRange = ''; paint(true); if (tab === 'live' && isWide() && !P.mini) updateSide(null);
}
function layout() {
  const w = $('#list').clientWidth || 360;
  L.grid = tab === 'movie' || tab === 'series';
  if (L.grid) {
    const gap = 10, pad = 12, min = w < 520 ? 96 : w < 900 ? 110 : 126;
    L.cols = Math.max(2, Math.floor((w - pad * 2 + gap) / (min + gap)));
    L.cardW = (w - pad * 2 - gap * (L.cols - 1)) / L.cols; L.rowH = Math.round(L.cardW * 1.48 + 46);
  } else { L.cols = 1; L.rowH = isWide() ? 50 : 68; }
  $('#vs').style.height = Math.ceil(view.length / L.cols) * L.rowH + 'px';
}
function renderNav() {
  const ae = document.activeElement, fk = ae && ae.closest && ae.closest('#rail') ? ae.dataset.tab : null;
  $('#rail').innerHTML = `<div class="logo">${logoSvg(46)}</div><div class="pills">` + TABS.map(([id, nm, ic]) => `<button class="nb ${tab === id ? 'on' : ''}" data-tab="${id}">${svg(ic)}<span>${nm}</span></button>`).join('') + '</div>' +
    `<div class="sp"></div><button class="nb" data-tab="set">${svg(IC.set)}<span>Ayarlar</span></button>`;
  if (fk) { const b = [...$('#rail').querySelectorAll('[data-tab]')].find(x => x.dataset.tab === fk); b && b.focus({ preventScroll: true }); }
  const t = TABS.find(x => x[0] === tab); $('#title').textContent = t ? t[1] : ({ search: 'Arama', hist: 'Geçmiş' }[tab] || '');
}
function renderCats() {
  const c = $('#cats');
  if (NOCAT.includes(tab) || tab === 'home') { c.style.display = 'none'; return; } c.style.display = '';
  const kind = tab === 'series' ? 'series' : tab === 'movie' ? 'movie' : 'live';
  const tot = data[tab].length, fc = data[tab].filter(x => favs.has(x.k)).length;
  const cn = contList([kind]).length;
  const B = (id, name, n) => `<button class="cat ${cat === id ? 'on' : ''}" data-cat="${esc(id)}"><b style="font-weight:inherit">${esc(name)}</b><span>${n}</span></button>`;
  let h = B('*', 'Tümü', tot) + B('★', '★ Favoriler', fc);
  if (tab !== 'live') h += B('▶', '▶ Devam et', cn);
  h += B('✦', '✦ Yeni eklenenler', newOf(tab).list.length);
  h += getCats().map(([g, n]) => B(g, g, n)).join('');
  const ae = document.activeElement, fk = ae && ae.closest && ae.closest('#cats') ? ae.dataset.cat : null;
  c.innerHTML = h;
  if (fk != null) { const b = [...c.children].find(x => x.dataset.cat === fk); b && b.focus({ preventScroll: true }); }
}
const hue = n => { let h = 0; for (let i = 0; i < n.length; i++) h = (h * 31 + n.charCodeAt(i)) % 360; return h; };
function rowHtml(x, i) {
  const fv = favs.has(x.k); let sub = esc(x.g || ''), bar = '';
  const mixed = tab === 'fav' || tab === 'search' || tab === 'hist';
  if (mixed) sub = `${KIND_TR[x.kind] || ''} · ${esc(x.g || '')}`;
  if (x.kind === 'live') {
    const nn = nowNext(x);
    if (nn) { sub = `<b style="color:var(--tx);font-weight:600">${hm(nn.cur[0])}</b> ${esc(nn.cur[2])}` + (nn.next ? ` · sonra: ${esc(nn.next[2])}` : ''); bar = `<div class="bar"><i style="width:${Math.min(100, (Date.now() - nn.cur[0]) / (nn.cur[1] - nn.cur[0]) * 100)}%"></i></div>`; }
  } else if (x.kind === 'show') sub = (mixed ? 'Dizi · ' : '') + esc(x.g) + (x.eps ? ` · ${x.eps.length} bölüm` : '');
  const pr = prog[x.k]; if (pr && pr.d && x.kind !== 'live') bar = `<div class="bar"><i style="width:${Math.min(100, pr.t / pr.d * 100)}%"></i></div>`;
  const lg = x.l ? `<img src="${esc(x.l)}" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">` : '';
  const cls = (zone === 'list' && i === li ? ' fcs' : '') + (P.mini && P.item && P.item.k === x.k ? ' pl' : '');
  const no = x.kind === 'live' ? `<span class="no">${x.no || i + 1}</span>` : '';
  return `<div class="row${cls}" data-i="${i}"><div class="lg ${x.kind === 'live' ? 'lt' : ''}"><span>${esc((x.n || '?').trim().charAt(0).toUpperCase())}</span>${lg}</div><div class="meta"><div class="nm">${esc(x.n)}</div><div class="sub">${sub}</div>${bar}</div>${no}<button class="fv ${fv ? 'on' : ''}" data-fv="${i}" title="Favori">${svg(IC.fav)}</button></div>`;
}
function dlBtnLabel(k) {
  if (isDl(k)) return '✓';
  const a = dlActive[k];
  if (a) return a.status === 'queued' ? '⏳' : (a.pct >= 0 ? a.pct + '%' : (a.mb > 0 ? Math.round(a.mb) + 'M' : '⬇'));
  return '⬇';
}
function cardHtml(x, i) {
  const fv = favs.has(x.k), pr = prog[x.k], w = L.cardW;
  const bar = pr && pr.d ? `<div class="bar"><i style="width:${Math.min(100, pr.t / pr.d * 100)}%"></i></div>` : '';
  const img = x.l ? `<img src="${esc(x.l)}" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">` : '';
  const dlBtn = (hasOffline && x.kind === 'movie') ? `<button class="dlb ${isDl(x.k) ? 'ok' : dlActive[x.k] ? 'act' : ''}" data-dl="${i}" title="Çevrimdışı indir">${dlBtnLabel(x.k)}</button>` : '';
  return `<div class="card${zone === 'list' && i === li ? ' fcs' : ''}" data-i="${i}" style="width:${w}px"><div class="poster" style="height:${Math.round(w * 1.5)}px;background:hsl(${hue(x.n || '')} 38% 24%)"><span class="ph">${esc((x.n || '?').trim().charAt(0).toUpperCase())}</span>${img}${cat !== '✦' && newTag(x) ? `<em class="nwt">${newTag(x)}</em>` : ''}${dlBtn}<button class="fv ${fv ? 'on' : ''}" data-fv="${i}" title="Favori">${svg(IC.fav)}</button>${bar}</div><div class="ct">${esc(x.n)}</div></div>`;
}
function paint(force) {
  const sc = $('#list'), rows = $('#rows');
  if (!playlists.length) { rows.innerHTML = ''; return; }
  if (!view.length) {
    $('#vs').style.height = 'auto'; rows.style.position = 'static'; rows.style.transform = '';
    const msg = tab === 'search' ? ['Ara', 'Kanal, film veya dizi adını yazmaya başla (en az 2 harf).'] : tab === 'hist' ? ['Henüz geçmiş yok', 'İzlemeye başladığın film ve bölümler burada görünür.'] : query ? ['Sonuç yok', 'Başka bir arama dene.'] : cat === '✦' ? ['Henüz yeni eklenen yok', 'Listene yeni bir şey geldiğinde burada görünür ve 7 gün kalır.'] : tab === 'fav' || cat === '★' ? ['Favori yok', 'Yıldıza dokunarak favori ekleyebilirsin.'] : ['Burada henüz bir şey yok', 'Bu bölümde içerik bulunamadı.'];
    rows.innerHTML = `<div class="empty"><h2>${msg[0]}</h2><p>${msg[1]}</p></div>`; return;
  }
  rows.style.position = 'absolute';
  const top = sc.scrollTop, h = sc.clientHeight || 600, rh = L.rowH, nrows = Math.ceil(view.length / L.cols);
  const a = Math.max(0, Math.floor(top / rh) - 3), b = Math.min(nrows, Math.ceil((top + h) / rh) + 3);
  const key = a + ':' + b + ':' + L.cols; if (!force && key === lastRange) return; lastRange = key;
  let html = '';
  for (let r = a; r < b; r++) {
    if (L.grid) { let c = ''; for (let j = r * L.cols; j < Math.min(view.length, (r + 1) * L.cols); j++) c += cardHtml(view[j], j); html += `<div class="grow" style="height:${rh}px">${c}</div>`; }
    else html += rowHtml(view[r], r);
  }
  rows.innerHTML = html; rows.style.transform = `translateY(${a * rh}px)`;
}
function applyWide() {
  const w = isWide() && tab === 'live';
  $('#body').classList.toggle('live3', w); $('#side').hidden = !w; document.body.classList.toggle('wide', isWide());
}
function setTab(t) {
  if (t === 'set') { openSettings(); return; }
  stopMini();
  tab = t; cat = '*'; sort = 'def'; query = ''; $('#qin').value = ''; li = 0; zone = 'ui'; sideItem = null;
  const home = t === 'home'; document.body.classList.toggle('onhome', home);
  $('#home').hidden = !home; $('#top').hidden = home; $('#body').hidden = home;
  applyWide(); { const sc = $('#scene'); if (sc) sc.classList.toggle('dim', !home); }
  $('#qin').placeholder = t === 'search' ? 'Kanal, film veya dizi ara…' : 'Ara…';
  renderNav();
  if (home) { renderHome(); if (kbd) setTimeout(() => { const b = $('.hc.live,.v8c.movie'); b && b.focus({ preventScroll: true }); }, 30); }
  else {
    buildView();
    if (t === 'search') setTimeout(() => $('#qin').focus(), 60);
    else if (kbd) setTimeout(() => { NOCAT.includes(t) ? enterList() : focusCat(); }, 30);
  }
}
function openEntry(x) {
  if (x.kind === 'show') return openShow(x);
  const i = view.indexOf(x); if (i >= 0) { li = i; zone = 'list'; }
  if (x.kind === 'live' && tab === 'live' && isWide()) return activateLive(x, !!(P.mini && P.item && P.item.k === x.k));
  const queue = x.kind === 'live' ? view.filter(v => v.kind === 'live') : [x];
  openPlayer(x, queue, Math.max(0, queue.indexOf(x)));
}
/* ---- önizleme (mini oynatıcı) ve yan panel ---- */
function slotBounds() {
  const sl = $('#pslot');
  if (!sl) return { left: 0, top: 0, width: 0, height: 0, vw: innerWidth, vh: innerHeight };
  const r = sl.getBoundingClientRect();
  return { left: r.left, top: r.top, width: r.width, height: r.height, vw: innerWidth, vh: innerHeight };
}
function placeMini() {
  const sl = $('#pslot'); if (!P.mini || !sl) return;
  const r = sl.getBoundingClientRect();
  if (P.exoActive && hasExo) {
    Capacitor.Plugins.OGNative.exoUpdateBounds({ left: r.left, top: r.top, width: r.width, height: r.height, vw: innerWidth, vh: innerHeight }).catch(() => { });
    return;
  }
  const p = $('#player');
  p.style.left = r.left + 'px'; p.style.top = r.top + 'px'; p.style.width = r.width + 'px'; p.style.height = r.height + 'px';
}
function playMini(x) {
  const queue = view.filter(v => v.kind === 'live'); P.queue = queue; P.qi = Math.max(0, queue.indexOf(x)); P.mini = true;
  if (useExo()) {
    document.body.classList.remove('exofs');
    $('#player').hidden = true;
    loadItem(x); updateSide(x);
    return;
  }
  const p = $('#player'); p.hidden = false; p.classList.add('mini'); p.classList.remove('idle'); placeMini();
  V.style.objectFit = 'contain'; loadItem(x); updateSide(x);
}
function activateLive(x, full) {
  const i = view.indexOf(x); if (i >= 0) li = i; zone = 'list';
  if (!P.mini || !P.item || P.item.k !== x.k) playMini(x);
  updateSide(x); paint(true);
  if (full) goFull();
}
function goFull() {
  if (!P.mini) return; P.mini = false; P.returnMini = true;
  if (P.exoActive && hasExo) {
    document.body.classList.add('exofs');
    Capacitor.Plugins.OGNative.exoSetFullscreen({ full: true }).catch(() => { });
    acquireWake();
    return;
  }
  const p = $('#player'); p.classList.remove('mini'); p.style.cssText = ''; document.body.style.overflow = 'hidden';
  try { history.pushState({ p: 1 }, ''); } catch { }
  V.style.objectFit = S.aspect; $('#paspect b').textContent = ASPECT_BTN[S.aspect] || 'Tam';
  if (S.fsOpen && (hasNativeFs() || matchMedia('(pointer:coarse)').matches)) enterFs();
  acquireWake(); showUi();
}
function stopMini() {
  if (!P.mini) return; stopEngine(); const p = $('#player'); p.hidden = true; p.classList.remove('mini'); p.style.cssText = '';
  P.mini = false; P.item = null; P.returnMini = false; sideItem = null;
}
function updateSide(x) {
  sideItem = x; const side = $('#side'); if (!side || side.hidden) return;
  if (!x) { $('#pnow').innerHTML = ''; $('#pepg').innerHTML = ''; return; }
  const idx = view.indexOf(x) + 1;
  const lg = x.l ? `<img src="${esc(x.l)}" referrerpolicy="no-referrer" onerror="this.remove()">` : '';
  $('#pnow').innerHTML = `<div class="lg lt"><span>${esc((x.n || '?').trim().charAt(0).toUpperCase())}</span>${lg}</div><div class="ninfo"><div class="nm">${esc(x.n)}</div><div class="sub"><b class="liv">CANLI</b> · ${idx} / ${view.length}</div></div><button class="fv ${favs.has(x.k) ? 'on' : ''}" data-sfav title="Favori">${svg(IC.fav)}</button>`;
  const arr = epgArr(x), now = Date.now(); let h = '<div class="eh">YAYIN AKIŞI</div>';
  if (arr) {
    const list = arr.filter(q => q[1] > now).slice(0, 8);
    h += list.length ? list.map(q => { const cur = q[0] <= now; return `<div class="ep ${cur ? 'cur' : ''}"><div class="et"><span>${esc(q[2] || '—')}</span><time>${hm(q[0])} – ${hm(q[1])}</time></div>${cur ? `<div class="bar"><i style="width:${Math.min(100, (now - q[0]) / (q[1] - q[0]) * 100)}%"></i></div>` : ''}${cur && q[3] ? `<div class="ed">${esc(q[3])}</div>` : ''}</div>`; }).join('') : '<div class="ed">Program bilgisi yok.</div>';
  } else h += '<div class="ed">Bu kanal için program rehberi yok.</div>';
  $('#pepg').innerHTML = h;
}
/* ---- liste odağı ---- */
function ensureVisible() {
  const sc = $('#list'), rh = L.rowH, r = Math.floor(li / L.cols), top = r * rh, bot = top + rh;
  if (top < sc.scrollTop) sc.scrollTop = Math.max(0, top - rh); else if (bot > sc.scrollTop + sc.clientHeight) sc.scrollTop = bot - sc.clientHeight + rh;
}
let sideT = 0;
function syncListFocus() {
  const prev = $('#rows .fcs');
  if (prev) prev.classList.remove('fcs');
  const cur = $(`#rows [data-i="${li}"]`);
  if (cur) cur.classList.add('fcs');
  else paint(true);
}
function setLi(n) {
  li = Math.max(0, Math.min(view.length - 1, n)); ensureVisible(); paint(false); syncListFocus();
  const x = view[li];
  if (x && x.kind === 'live' && tab === 'live' && isWide()) {
    clearTimeout(sideT);
    sideT = setTimeout(() => { if (view[li] === x) updateSide(x); }, 120);
  }
}
function enterList() {
  if (!view.length) return; zone = 'list'; const ae = document.activeElement; if (ae && ae !== document.body && ae.blur) ae.blur();
  li = Math.min(li, view.length - 1); ensureVisible(); paint(false); syncListFocus();
  const x = view[li]; if (x && x.kind === 'live' && tab === 'live' && isWide()) updateSide(x);
}
function focusCat() { zone = 'ui'; const b = $('#cats .cat.on') || $('#cats .cat'); if (b) b.focus(); const prev = $('#rows .fcs'); if (prev) prev.classList.remove('fcs'); }
function activateIdx(i) {
  const x = view[i]; if (!x) return; li = i;
  if (x.kind === 'live' && tab === 'live' && isWide()) activateLive(x, true); else openEntry(x);
}
function toggleFav(x) {
  const added = !favs.has(x.k);
  added ? favs.add(x.k) : favs.delete(x.k); LS.set('fv', [...favs]);
  toast(added ? '★ Favorilere eklendi: ' + x.n : '☆ Favorilerden çıkarıldı: ' + x.n, 1600);
  if (tab === 'fav' || cat === '★') buildView();
  else {
    renderCats();
    const idx = view.indexOf(x);
    if (idx >= 0) { const btn = $(`#rows [data-fv="${idx}"]`); if (btn) btn.classList.toggle('on', added); }
    const sbtn = $('[data-sfav]'); if (sbtn && sideItem && sideItem.k === x.k) sbtn.classList.toggle('on', added);
  }
}

/* ============ ana sayfa ============ */
const nf = n => Number(n).toLocaleString('tr-TR');
const curPl = () => activePid !== 'all' ? playlists.find(p => p.id === activePid) : (playlists.length === 1 ? playlists[0] : null);
function sample(arr, n) {
  const out = [], step = Math.max(1, Math.floor(Math.min(arr.length, 4000) / 40));
  for (let i = 0; i < arr.length && out.length < n; i += step) if (arr[i].l && !out.includes(arr[i].l)) out.push(arr[i].l);
  for (let i = 0; i < arr.length && out.length < n && i < 3000; i++) if (arr[i].l && !out.includes(arr[i].l)) out.push(arr[i].l);
  return out;
}
function footHtml() {
  const pl = curPl();
  if (pl && pl.type === 'xtream' && pl.info) {
    const i = pl.info, exp = i.exp ? new Date(i.exp * 1000) : null, days = exp ? Math.ceil((exp - Date.now()) / 864e5) : null;
    const ok = (!exp || days > 0) && (!i.status || /active/i.test(i.status));
    return `<span class="fi">${svg(IC.person)} Kullanıcı: ${esc(pl.xt.user)}</span><span class="fi"><i class="dot ${ok ? 'ok' : 'bad'}"></i>${exp ? (days > 0 ? `Bitiş ${exp.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', year: 'numeric' })} · ${days} gün kaldı` : 'Abonelik süresi dolmuş') : 'Süresiz'}</span>${i.max ? `<span class="fi">Bağlantı: ${esc(i.act || 0)} / ${esc(i.max)}</span>` : ''}<span class="ver">v${APP_VER}</span>`;
  }
  if (pl) return `<span class="fi">${svg(IC.list)} ${esc(pl.name)} · ${nf(pl.count)} içerik</span>${pl.updated ? `<span class="fi">Son güncelleme: ${new Date(pl.updated).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' })}</span>` : ''}<span class="ver">v${APP_VER}</span>`;
  return `<span class="fi">${playlists.length} liste · ${nf(data.live.length + data.movie.length + data.series.length)} içerik</span><span class="ver">v${APP_VER}</span>`;
}
function renderHome() {
  const h = $('#home'); if (h.hidden) return;
  const pl = curPl(), name = pl ? pl.name : 'Tüm listeler';
  const art = (arr, cls) => sample(arr, cls === 'tvs' ? 3 : 2).map((u, i) => `<img class="a${i}" src="${esc(u)}" referrerpolicy="no-referrer" onerror="this.remove()">`).join('');
  const card = (id, ttl, n, unit, ic, arr, cls) => `<button class="hc ${id}" data-tab="${id}"><div class="hart ${cls}">${art(arr, cls)}</div><div class="hic">${svg(ic)}</div><div class="ht">${ttl}</div><div class="hn">${nf(n)} <small>${unit}</small></div></button>`;
  const ae = document.activeElement, fk = ae && ae.closest && ae.closest('#home') ? (ae.dataset.tab || ae.dataset.q || (ae.dataset.h ? 'h' + ae.dataset.h : null)) : null;
  if (S.skin !== 'classic') { skinHome(h, name); if (fk) { const b = [...h.querySelectorAll('[data-tab],[data-q],[data-h]')].find(x => (x.dataset.tab || x.dataset.q || (x.dataset.h ? 'h' + x.dataset.h : '')) === fk); b && b.focus({ preventScroll: true }); } tickClock(); return; }
  h.innerHTML = `<div class="hhead"><div class="brand">${logoSvg(54)}<div><div class="bn">OG <b>PLAYER</b></div><button class="bs" data-act="plchoose">${esc(name)} ▾</button></div></div><div class="clock"><div id="hclock"></div><div id="hdate"></div></div></div>
  <div class="hcards">${card('live', 'CANLI TV', data.live.length, 'kanal', IC.live, data.live, 'tvs')}${card('movie', 'FİLMLER', data.movie.length, 'film', IC.movie, data.movie, 'pos')}${card('series', 'DİZİLER', data.series.length, 'dizi', IC.series, data.series, 'pos')}</div>
  <div class="hquick">${[['search', 'Ara', IC.search], ['fav', 'Favoriler', IC.fav], ['hist', 'Geçmiş', IC.hist], ['upd', 'Listeleri yenile', IC.dl], ['appupd', 'Güncel mi?', IC.refresh], ['set', 'Ayarlar', IC.set], ['lists', 'Listeler', IC.list]].map(([q, n, ic]) => `<button class="hq" data-q="${q}">${svg(ic)}<span>${n}</span></button>`).join('')}</div>
  <div class="hfoot">${footHtml()}</div>`;
  if (fk) { const b = [...h.querySelectorAll('[data-tab],[data-q]')].find(x => (x.dataset.tab || x.dataset.q) === fk); b && b.focus({ preventScroll: true }); }
  tickClock();
}
function tickClock() {
  const c = $('#hclock'); if (!c) return; const d = new Date();
  c.textContent = d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
  $('#hdate').textContent = d.toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' });
}
function homeClick(e) {
  const t = e.target.closest('[data-tab],[data-q],[data-act],[data-h],[data-hfav]'); if (!t) return;
  if (t.dataset.h != null) { const [x, q] = hItems[+t.dataset.h] || []; if (!x) return; if (x.kind === 'show') return openShow(x); const queue = q || [x]; return openPlayer(x, queue, Math.max(0, queue.indexOf(x))); }
  if (t.dataset.hfav != null) { const [x] = hItems[+t.dataset.hfav] || []; if (x) { toggleFav(x); renderHome(); } return; }
  if (t.dataset.tab) return setTab(t.dataset.tab);
  if (t.dataset.act === 'plchoose') return openPlChooser();
  const q = t.dataset.q;
  if (q === 'search' || q === 'fav' || q === 'hist') setTab(q);
  else if (q === 'dl') openDownloads();
  else if (q === 'set') openSettings(); else if (q === 'lists') openLists(); else if (q === 'upd') updateAll(); else if (q === 'appupd') otaCheck(true);
}
function openPlChooser() {
  openModal(`<h2>Liste seç<button class="ib" data-act="close">${svg(IC.close)}</button></h2>` + [['all', 'Tüm listeler'], ...playlists.map(p => [p.id, p.name])].map(([id, n]) => `<button class="pli" data-pl="${id}" style="width:100%;text-align:left;color:inherit"><div class="meta"><div class="nm">${esc(n)}</div></div>${activePid === id ? '<b style="color:var(--ac)">✓</b>' : ''}</button>`).join(''));
  $('#sheet').onclick = ev => {
    const t = ev.target.closest('[data-pl],[data-act]'); if (!t) return;
    if (t.dataset.act === 'close') return closeModal();
    activePid = t.dataset.pl; LS.set('act', activePid); renderPlSel(); rebuild(); closeModal();
  };
}
const newText = ps => { const c = { movie: 0, series: 0, live: 0 }; for (const p of ps) for (const k in c) c[k] += (p.fresh || {})[k] || 0; return [['movie', 'film'], ['series', 'dizi'], ['live', 'kanal']].filter(([k]) => c[k]).map(([k, n]) => c[k] + ' ' + n).join(', '); };
/* kendiliğinden yenileme: arkada çalışır, film ya da maç izlenirken beklemede kalır */
let autoBusy = false, autoWait = [], autoBoot = true; const autoTry = {};
const watching = () => P.exoActive && !P.mini || !$('#player').hidden && !P.mini;
async function autoUpdate() {
  if (autoBusy || S.autoUp === 'off' || watching() || document.hidden || !$('#modal').hidden) return;
  if (!autoWait.length) {
    const boot = autoBoot; autoBoot = false; const now = Date.now(), age = S.autoUp === 'open' ? (boot ? 6e5 : Infinity) : (+S.autoUp || 8) * 36e5;
    const due = playlists.filter(p => (p.type === 'xtream' || p.url) && (p.nv !== 1 || now - (p.updated || 0) > age) && now - (autoTry[p.id] || 0) > 18e5); if (!due.length) return;
    autoBusy = true; if (due.some(p => p.nv !== 1)) toast('Yeni eklenenler hazırlanıyor…', 6000);
    for (const p of due) { autoTry[p.id] = now; try { await refreshPlaylist(p, null, true); autoWait.push(p); } catch (e) { console.warn('otomatik yenileme', e.message); } }
    autoBusy = false;
  }
  if (!autoWait.length || watching() || query) return;
  const ps = autoWait; autoWait = []; softRebuild(); const t = newText(ps); if (t) toast('Yeni eklendi: ' + t, 5000); ps.forEach(p => loadEpg(p, false));
}
async function updateAll() {
  const ups = playlists.filter(p => p.type === 'xtream' || p.url); if (!ups.length) return toast('Yenilenebilir liste yok');
  busy('Listeler güncelleniyor…');
  try { for (const p of ups) await refreshPlaylist(p); rebuild(); await Promise.all(ups.map(p => loadEpg(p, true))); const nt = newText(ups); toast(nt ? 'Listeler güncellendi. Yeni: ' + nt : 'Listeler güncellendi, yeni eklenen yok', 4500); }
  catch (e) { toast(e.message, 6000); } finally { busy(false); }
}
async function refreshXtInfo(p) {
  try {
    const pk = await pickHost(p), changed = applyHost(p, pk.host), ui = pk.info.user_info;
    p.info = { exp: +ui.exp_date || 0, status: ui.status || '', max: ui.max_connections || '', act: ui.active_cons || '' }; savePl(); renderHome();
    if (changed) { toast('Sunucu adresi otomatik güncellendi', 4000); await refreshPlaylist(p); rebuild(); loadEpg(p, true); }
  } catch { }
}

/* ============ diziler ============ */
async function openShow(sh) {
  let eps = sh.eps;
  openModal(`<h2>${esc(sh.n)}<button class="ib" data-act="close">${svg(IC.close)}</button></h2><div class="empty"><div class="spin" style="margin:auto"></div></div>`);
  if (!eps) {
    try { eps = sh.eps = await loadXtreamEps(sh); } catch (e) { toast('Bölümler alınamadı: ' + e.message, 5000); closeModal(); return; }
  }
  const seasons = [...new Set(eps.map(e => e.s))]; let cs = LS.get('ss:' + sh.k, seasons[0]);
  if (!seasons.includes(cs)) cs = seasons[0];
  const draw = () => {
    const list = eps.filter(e => e.s === cs);
    $('#sheet').innerHTML = `<h2>${esc(sh.n)}<button class="ib" data-act="close">${svg(IC.close)}</button></h2>
    <div class="shead"><div class="lg">${sh.l ? `<img src="${esc(sh.l)}" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}</div><div><div class="sub">${esc(sh.g)} · ${eps.length} bölüm</div><button class="fv ${favs.has(sh.k) ? 'on' : ''}" data-act="sfav" style="width:auto;padding:0 10px;display:flex;gap:6px;align-items:center">${svg(IC.fav)} Favori</button></div></div>
    <div class="chips">${seasons.map(s => `<button class="chip ${s === cs ? 'on' : ''}" data-season="${s}">${seasons.length === 1 && s === 1 ? 'Bölümler' : s + '. Sezon'}</button>`).join('')}</div>
    ${list.map((e, i) => {
      const pr = prog[e.k];
      const dlH = hasOffline ? `<button type="button" class="epdl ${isDl(e.k) ? 'ok' : dlActive[e.k] ? 'act' : ''}" data-epdl="${i}" data-epk="${esc(e.k)}" title="Çevrimdışı indir">${isDl(e.k) ? '✓ Hazır' : dlActive[e.k] ? dlBtnLabel(e.k) : '⬇ İndir'}</button>` : '';
      return `<div class="erow" data-ep="${i}"><div class="n">${e.e || i + 1}</div><div class="meta" style="flex:1;min-width:0"><div class="nm">${esc(e.n)}</div>${pr && pr.d ? `<div class="bar"><i style="width:${Math.min(100, pr.t / pr.d * 100)}%"></i></div>` : ''}</div>${dlH}<button type="button" class="epplay" data-ep="${i}" title="Oynat">${svg(IC.play)}<span>İzle</span></button></div>`;
    }).join('')}`;
    $('#sheet').onclick = ev => {
      const dlBtn = ev.target.closest('[data-epdl]');
      if (dlBtn) {
        ev.stopPropagation();
        const l = eps.filter(e => e.s === cs), ep = l[+dlBtn.dataset.epdl];
        if (!ep) return;
        if (isDl(ep.k)) openDownloads();
        else if (dlActive[ep.k]) { cancelDownload(ep.k); draw(); }
        else { startDownload(ep); draw(); }
        return;
      }
      const t = ev.target.closest('[data-season],[data-ep],[data-act]'); if (!t) return;
      if (t.dataset.season) { cs = +t.dataset.season; LS.set('ss:' + sh.k, cs); draw(); }
      else if (t.dataset.ep != null) { const l = eps.filter(e => e.s === cs), idx = +t.dataset.ep; closeModal(); openPlayer(l[idx], l, idx); }
      else if (t.dataset.act === 'close') closeModal();
      else if (t.dataset.act === 'sfav') { toggleFav(sh); draw(); }
    };
    const fp = $('#sheet .epplay');
    if (fp) fp.focus({ preventScroll: true });
  };
  draw();
}

/* ============ pencereler ============ */
function openModal(html) { if (P.mini && P.exoActive) stopMini(); $('#sheet').innerHTML = html; $('#sheet').onclick = null; $('#sheet').onchange = null; $('#modal').hidden = false; }
function closeModal() { dlModalOpen = false; $('#modal').hidden = true; $('#sheet').innerHTML = ''; updateDlBar(); }
function openLists() {
  openModal(`<h2>Listelerim<button class="ib" data-act="close">${svg(IC.close)}</button></h2>
  ${playlists.length ? playlists.map(p => `<div class="pli"><div class="meta"><div class="nm">${esc(p.name)}</div><div class="sub">${p.type === 'xtream' ? 'Xtream' : p.url ? 'M3U bağlantısı' : 'M3U dosyası'} · ${nf(p.count)} içerik · ${p.updated ? new Date(p.updated).toLocaleString('tr-TR') : '—'}</div></div><div class="acts"><button class="btn sec sm" data-ad="${p.id}">Düzenle</button><button class="btn sec sm" data-rf="${p.id}">Yenile</button><button class="btn bad sm" data-rm="${p.id}">Sil</button></div></div>`).join('') : '<div class="sub">Henüz liste yok.</div>'}
  <button class="btn" data-act="addnew" style="width:100%;margin-top:10px">＋ Yeni liste ekle</button>`);
  $('#sheet').onclick = ev => {
    const t = ev.target.closest('button'); if (!t) return;
    if (t.dataset.rf) { const p = playlists.find(x => x.id === t.dataset.rf); busy('Liste yenileniyor…'); refreshPlaylist(p).then(() => { rebuild(); toast('Liste yenilendi'); loadEpg(p, true); openLists(); }).catch(e => toast(e.message, 6000)).finally(() => busy(false)); return; }
    if (t.dataset.ad) return editPl(playlists.find(x => x.id === t.dataset.ad));
    if (t.dataset.rm) { if (confirm('Bu liste silinsin mi?')) removePlaylist(t.dataset.rm).then(() => { if (!playlists.length) { closeModal(); showLogin(false); } else openLists(); }); return; }
    if (t.dataset.act === 'close') closeModal(); else if (t.dataset.act === 'addnew') { closeModal(); showLogin(true); }
  };
}
function editPl(p) {
  const x = p.type === 'xtream' ? p.xt : null, F = (id, l, v, ph = '', t = 'text') => `<div class="fld"><label for="${id}">${l}</label><input id="${id}" type="${t}" value="${esc(v || '')}" placeholder="${esc(ph)}" autocomplete="off" autocapitalize="off" spellcheck="false"></div>`;
  openModal(`<h2>Listeyi düzenle<button class="ib" data-act="close">${svg(IC.close)}</button></h2>
  ${F('ed_n', 'Liste adı', p.name)}${x ? F('ed_h', 'Sunucu adresi', x.host, 'http://adres.com:8080', 'url') + F('ed_u', 'Kullanıcı adı', x.user) + F('ed_p', 'Şifre', '', 'Değişmediyse boş bırak', 'password') : p.url ? F('ed_l', 'M3U bağlantısı', p.url, 'http://…/liste.m3u', 'url') : ''}
  <button class="btn" data-act="edok" style="width:100%">Kaydet</button>`);
  const val = id => ($('#' + id) ? $('#' + id).value : '').trim();
  $('#sheet').onclick = async ev => {
    const t = ev.target.closest('button'); if (!t) return; if (t.dataset.act === 'close') return openLists(); if (t.dataset.act !== 'edok' || t.disabled) return;
    const n = val('ed_n') || p.name, h = val('ed_h'), u = val('ed_u'), pw = $('#ed_p') ? $('#ed_p').value : '', l = val('ed_l');
    if (x && (!h || !u)) return toast('Sunucu adresi ve kullanıcı adı boş kalamaz', 4000);
    const chg = x ? normHost(h) !== normHost(x.host || 'x') || u !== x.user || (pw && pw !== x.pass) : p.url && l && l !== p.url, old = x ? { ...x } : p.url;
    t.disabled = true; busy(chg ? 'Yeni bilgiler deneniyor…' : 'Kaydediliyor…');
    try {
      if (chg && x) {
        const np = pw || x.pass, j = await xtProbe(normHost(h), u, np).catch(() => { throw new Error('Bu adrese ulaşılamadı. Adresi kontrol et.'); });
        if (!j || !j.user_info || +j.user_info.auth !== 1) throw new Error('Bu adres kullanıcı adını ya da şifreyi kabul etmedi.');
        applyHost(p, h); x.user = u; x.pass = np;
      } else if (chg) p.url = l;
      if (chg) { await refreshPlaylist(p); rebuild(); loadEpg(p, true); }
      p.name = n; savePl(); renderPlSel(); if (tab === 'home') renderHome(); openLists(); toast('Kaydedildi');
    } catch (e) { if (x) { Object.keys(x).forEach(k => delete x[k]); Object.assign(x, old); } else if (chg) p.url = old; savePl(); t.disabled = false; toast('Kaydedilmedi: ' + e.message, 6000); }
    finally { busy(false); }
  };
}
function openSettings() {
  const sel = (id, v, opts) => `<select id="${id}">${opts.map(([k, n]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${n}</option>`).join('')}</select>`;
  openModal(`<h2>Ayarlar<button class="ib" data-act="close">${svg(IC.close)}</button></h2>
  <button class="btn sec" data-act="lists" style="width:100%">Listelerimi yönet (${playlists.length})</button>
  <h3>Oynatıcı ve görünüm</h3>
  <div class="fld"><label>Tema</label>${sel('s_theme', S.theme, [['dark', 'Koyu'], ['light', 'Açık'], ['auto', 'Sistemi izle']])}</div>
  <div class="fld"><label>Oynatıcı motoru</label>${sel('s_engine', S.engine, [['auto', hasExo ? 'Otomatik (Donanım ExoPlayer)' : 'Otomatik (önerilen)'], ...(hasExo ? [['exo', 'ExoPlayer (Donanım — donmasız)']] : []), ['hls', 'hls.js (kalite/ses seçimi)'], ['native', 'Yerel WebView'], ['mpegts', 'MPEG-TS (.ts yayınlar)']])}</div>
  <div class="fld"><label>Tampon süresi (donma önleyici)</label>${sel('s_buf', S.buf, [['high', 'Yüksek — Donma önleyici (önerilen)'], ['norm', 'Normal'], ['low', 'Düşük gecikme']])}</div>
  <div class="fld"><label>Xtream canlı yayın biçimi</label>${sel('s_xfmt', S.xfmt, [['ts', 'ts (MPEG-TS — Kesintisiz akış, TV için önerilen)'], ['m3u8', 'm3u8 (HLS — Parçalı akış)']])}</div>
  <div class="fld"><label>Varsayılan görüntü oranı</label>${sel('s_aspect', S.aspect, [['fill', 'Tam ekran (ekranı kapla)'], ['cover', 'Doldur (orantılı kırp)'], ['contain', '16:9 (sığdır)']])}</div>
  <div class="fld"><label>Oynatıcıyı tam ekran aç</label>${sel('s_fs', S.fsOpen ? '1' : '0', [['1', 'Evet'], ['0', 'Hayır']])}</div>
  <div class="fld"><label>Program rehberini otomatik güncelle</label>${sel('s_epg', S.epgAuto ? '1' : '0', [['1', 'Evet'], ['0', 'Hayır']])}</div>

  <div class="fld"><label>CORS vekili (yalnızca tarayıcıda, isteğe bağlı)</label><input id="s_proxy" value="${esc(S.proxy)}" placeholder="https://vekil.ornek.com/?url="></div>
  <h3>Uygulama güncellemesi</h3>
  <div class="fld"><label>Sürüm: v${APP_VER}${NATIVE_VER !== APP_VER ? ' (kabuk v' + NATIVE_VER + ')' : ''}</label>${sel('s_ota', S.ota, [['on', 'Yeni sürümü otomatik denetle'], ['off', 'Otomatik denetleme kapalı']])}</div>
  <button class="btn sec" data-act="otachk" style="width:100%">Güncellemeleri şimdi denetle</button>
  <h3>Veri</h3>
  <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn sec" data-act="clrprog">İzleme geçmişini temizle</button><button class="btn sec" data-act="epgnow">Rehberi şimdi güncelle</button></div>
  <p class="sub" style="white-space:normal;margin-top:18px">OG Player bir oynatıcıdır; içerik sağlamaz. Yalnızca izleme hakkına sahip olduğun listeleri ekle.</p>`);
  $('#sheet').onclick = ev => {
    const t = ev.target.closest('button'); if (!t) return; const a = t.dataset.act;
    if (a === 'close') closeModal();
    else if (a === 'lists') openLists();
    else if (a === 'otachk') otaCheck(true);
    else if (a === 'clrprog') { if (confirm('İzleme geçmişi silinsin mi?')) { prog = {}; LS.set('pg', prog); if (tab !== 'home') buildView(); toast('Temizlendi'); } }
    else if (a === 'epgnow') { busy('Rehber güncelleniyor…'); Promise.all(playlists.map(p => loadEpg(p, true))).then(() => toast('Rehber güncellendi')).finally(() => busy(false)); }
  };
  $('#sheet').onchange = ev => {
    const id = ev.target.id; if (!id || !id.startsWith('s_')) return;
    S.theme = $('#s_theme').value; S.engine = $('#s_engine').value; S.buf = $('#s_buf').value; S.xfmt = $('#s_xfmt').value; S.aspect = $('#s_aspect').value;
    S.ota = $('#s_ota').value; S.fsOpen = $('#s_fs').value === '1'; S.epgAuto = $('#s_epg').value === '1'; S.proxy = $('#s_proxy').value.trim(); saveSt(); applyTheme();
  };
}

/* ---- giriş / liste ekleme ekranı ---- */
let lmode = 'ac', lfile = null;
const LMODES = [['ac', 'Hesap'], ['url', 'M3U'], ['file', 'Dosya']];
const fl = (id, ic, ph, type = 'text') => `<label class="fl">${svg(ic)}<input id="${id}" type="${type}" placeholder="${ph}" autocomplete="off" autocapitalize="off" spellcheck="false"></label>`;
function loginFields() {
  let h = fl('l_name', IC.label, 'Liste adı');
  if (lmode === 'ac') {
    h += fl('l_user', IC.person, 'Kullanıcı adı') + `<label class="fl">${svg(IC.lock)}<input id="l_pass" type="password" placeholder="Şifre" autocomplete="off"><button type="button" class="eye" data-w="eye">${svg(IC.eye)}</button></label>`;
    h += fl('l_host', IC.dns, 'Sunucu adresi  (http://adres.com:8080)', 'url');
    return h;
  }
  if (lmode === 'xt') h += fl('l_user', IC.person, 'Kullanıcı adı') + `<label class="fl">${svg(IC.lock)}<input id="l_pass" type="password" placeholder="Şifre" autocomplete="off"><button type="button" class="eye" data-w="eye">${svg(IC.eye)}</button></label>` + fl('l_host', IC.dns, 'Sunucu adresi  (http://adres.com:8080)', 'url');
  else if (lmode === 'url') h += fl('l_url', IC.link, 'M3U bağlantısı  (http://…/liste.m3u)', 'url');
  else h += `<label class="fl file">${svg(IC.file)}<span id="l_fn">${lfile ? esc(lfile.name) : 'M3U dosyası seç…'}</span><input id="l_f" type="file" accept=".m3u,.m3u8,.txt" hidden></label>`;
  h += `<details class="adv"><summary>Gelişmiş</summary>${fl('l_epg', IC.list, 'Program rehberi (XMLTV) adresi — isteğe bağlı', 'url')}</details>`;
  return h;
}
function showLogin(canClose) {
  lmode = 'ac'; lfile = null; const w = $('#welcome'); w.hidden = false;
  w.innerHTML = `<div class="wwrap"><div class="wbrand">${logoSvg(112)}<div class="wname">OG <b>PLAYER</b></div><div class="wsub">Size ait TV oynatıcısı</div></div>
  <div class="wcard">${canClose ? `<button class="ib wclose" data-w="close">${svg(IC.close)}</button>` : ''}
  <h2>${canClose ? 'Yeni liste ekle' : 'Hesabınıza giriş yapın'}</h2><p>${canClose ? 'Eklemek istediğin liste türünü seç.' : 'Kullanıcı adını, şifreni ve sağlayıcının verdiği sunucu adresini yaz.'}</p>
  <div class="seg" id="lseg">${LMODES.map(([k, n]) => `<button data-w="m:${k}" class="${k === lmode ? 'on' : ''}">${n}</button>`).join('')}</div>
  <div id="lfields">${loginFields()}</div>
  <button class="btn wbtn" id="l_go" data-w="go" disabled>Giriş yap</button>
  ${canClose ? '' : '<button class="lnk" data-w="demo">Demo listeyi dene</button>'}</div></div>`;
}
function hideLogin() { const w = $('#welcome'); w.hidden = true; w.innerHTML = ''; }
const lv = id => ($('#' + id) ? $('#' + id).value : '').trim();
function loginValid() {
  let ok;
  if (lmode === 'ac') ok = lv('l_user') && $('#l_pass').value && lv('l_host');
  else if (lmode === 'xt') ok = lv('l_user') && $('#l_pass').value && lv('l_host');
  else if (lmode === 'url') ok = /^https?:\/\//i.test(lv('l_url'));
  else ok = !!lfile;
  $('#l_go').disabled = !ok;
}
async function loginGo() {
  const name = lv('l_name'), epg = lv('l_epg');
  if (lmode === 'ac') {
    return addPlaylist({ type: 'xtream', name: name || 'Hesabım', xt: { host: lv('l_host'), user: lv('l_user'), pass: $('#l_pass').value }, epg });
  }
  if (lmode === 'xt') return addPlaylist({ type: 'xtream', name: name || 'Xtream', xt: { host: lv('l_host'), user: lv('l_user'), pass: $('#l_pass').value }, epg });
  if (lmode === 'url') return addPlaylist({ type: 'm3u', name: name || 'M3U Listesi', url: lv('l_url'), epg });
  addPlaylist({ type: 'm3u', name: name || lfile.name.replace(/\.\w+$/, ''), text: await lfile.text(), epg });
}
function welcomeClick(e) {
  const t = e.target.closest('[data-w]'); if (!t) return; const w = t.dataset.w;
  if (w === 'close') hideLogin();
  else if (w === 'demo') addPlaylist({ type: 'm3u', name: 'Demo', text: DEMO });
  else if (w === 'eye') { const i = $('#l_pass'); i.type = i.type === 'password' ? 'text' : 'password'; }
  else if (w === 'go') loginGo();
  else if (w.startsWith('m:')) { lmode = w.slice(2); lfile = null; document.querySelectorAll('#lseg button').forEach(b => b.classList.toggle('on', b === t)); $('#lfields').innerHTML = loginFields(); loginValid(); }
}
$('#welcome').addEventListener('click', welcomeClick);
$('#welcome').addEventListener('input', loginValid);
$('#welcome').addEventListener('change', e => { if (e.target.id === 'l_f') { lfile = e.target.files[0] || null; $('#l_fn').textContent = lfile ? lfile.name : 'M3U dosyası seç…'; loginValid(); } });
$('#welcome').addEventListener('keydown', e => { if (e.key === 'Enter' && !$('#l_go').disabled) loginGo(); });
const DEMO = `#EXTM3U
#EXTINF:-1 tvg-id="bipbop" group-title="Demo Kanallar",Apple Test Yayını
https://devstreaming-cdn.apple.com/videos/streaming/examples/img_bipbop_adv_example_fmp4/master.m3u8
#EXTINF:-1 tvg-id="mux" group-title="Demo Kanallar",Mux Test Yayını
https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8
#EXTINF:-1 group-title="Demo Filmler",Big Buck Bunny
https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4
#EXTINF:-1 group-title="Demo Filmler",Sintel
https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4
#EXTINF:-1 group-title="Demo Diziler",Demo Dizi S01E01
https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4
#EXTINF:-1 group-title="Demo Diziler",Demo Dizi S01E02
https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4
`;

/* ============ oynatıcı ============ */
const V = $('#vid');
const P = { mini: false, returnMini: false, fs: false, exoActive: false, dw: 0, item: null, queue: [], qi: 0, hls: null, mp: null, order: [], ei: 0, live: false, playing: false, wd: 0, idle: 0, sleep: 0, sleepT: 0, lastSave: 0, wl: null, netRetry: 0, mediaRetry: 0, retryT: 0, started: false };
const urlOf = it => (it && dlMeta[it.k] && dlMeta[it.k].path) ? dlMeta[it.k].path : fixHost(it, it.xl ? it.u + '.' + S.xfmt : it.u);
const altUrlOf = it => (it && it.xl) ? fixHost(it, it.u + '.' + (S.xfmt === 'ts' ? 'm3u8' : 'ts')) : '';
const extOf = u => { const m = /\.(m3u8|ts|mp4|mkv|avi|mov|webm|m4v|flv)(?:\?|#|$)/i.exec(u.split('?')[0] + (u.includes('?') ? '?' : '')); return m ? m[1].toLowerCase() : ''; };
const hasNativeFs = () => !!(window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.OGNative);
function openPlayer(item, queue, qi) {
  /* Devam et listesinden açılan bölüm kendi dizisinin sırasıyla açılsın */
  if (item && item.g === 'Devam et' && window.pcResume && prog[item.k]) return window.pcResume(item.k);
  P.mini = false; P.returnMini = false; $('#player').classList.remove('mini'); $('#player').style.cssText = '';
  P.queue = queue && queue.length ? queue : [item]; P.qi = Math.max(0, qi);
  if (useExo()) {
    $('#player').hidden = true;
    document.body.classList.add('exofs');
    acquireWake(); loadItem(item);
    return;
  }
  if ($('#player').hidden) { try { history.pushState({ p: 1 }, ''); } catch { } }
  $('#player').hidden = false; document.body.style.overflow = 'hidden';
  if (S.fsOpen && (hasNativeFs() || matchMedia('(pointer:coarse)').matches)) enterFs();
  V.style.objectFit = S.aspect; $('#paspect b').textContent = ASPECT_BTN[S.aspect] || 'Tam';
  acquireWake(); showUi(); loadItem(item);
}
function enterFs() {
  P.fs = true;
  if (hasNativeFs()) { Capacitor.Plugins.OGNative.setFullscreen({ full: true }).catch(() => { }); return; }
  const e = $('#player'); try { (e.requestFullscreen || e.webkitRequestFullscreen).call(e).then?.(() => { try { screen.orientation.lock('landscape').catch(() => { }); } catch { } }).catch?.(() => { }); } catch { }
}
function exitFs() {
  P.fs = false;
  if (hasNativeFs()) { Capacitor.Plugins.OGNative.setFullscreen({ full: false }).catch(() => { }); return; }
  try { if (document.fullscreenElement) document.exitFullscreen(); screen.orientation.unlock(); } catch { }
}
async function acquireWake() { try { const K = window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.KeepAwake; if (K) K.keepAwake(); else if ('wakeLock' in navigator) P.wl = await navigator.wakeLock.request('screen'); } catch { } }
function loadItem(item) {
  const keepExo = useExo();
  if (!keepExo) stopEngine();
  else { clearTimeout(P.wd); clearTimeout(P.retryT); clearTimeout(P.healT); }
  saveProgress(true);
  P.item = item; P.live = item.kind === 'live'; P.playing = false; P.started = false; P.netRetry = 0; P.mediaRetry = 0; P.mpRetry = 0; P.healed = false;
  $('#ptitle').textContent = shownOf(item)[0]; hideErr(); buf(true);
  $('#pseekrow').hidden = P.live; $('#plive').hidden = !P.live; $('#pm10').hidden = $('#pp10').hidden = P.live;
  const multi = P.queue.length > 1 && P.live; $('#pprev').hidden = $('#pnext').hidden = !multi; $('#plist').hidden = !P.live || P.queue.length < 2; pUi();
  updSub(); setMediaSession(); recUi();
  const url = urlOf(item);
  if (keepExo) {
    P.exoActive = true; P.engine = 'exo';
    if (!P.mini) document.body.classList.add('exofs');
    const nn = item.kind === 'live' ? nowNext(item) : null;
    const sub = nn ? `${hm(nn.cur[0])}–${hm(nn.cur[1])}  ${nn.cur[2]}` + (nn.next ? `  ›  ${nn.next[2]}` : '') : shownOf(item)[1];
    const epgCur = nn ? `${hm(nn.cur[0])} – ${hm(nn.cur[1])}  ${nn.cur[2]}` : '';
    const epgNext = (nn && nn.next) ? `${hm(nn.next[0])} ${nn.next[2]}` : '';
    const epgPct = nn ? Math.min(100, Math.max(1, Math.round((Date.now() - nn.cur[0]) / Math.max(1, nn.cur[1] - nn.cur[0]) * 100))) : 0;
    const chNo = item.kind === 'live' ? String(item.no || (P.qi + 1)) : '';
    const pr = !P.live ? prog[item.k] : null;
    const resumeSec = (pr && pr.d && pr.t > 10 && pr.t / pr.d < 0.95) ? Math.floor(pr.t) : 0;
    const b = P.mini ? slotBounds() : { left: 0, top: 0, width: 0, height: 0, vw: innerWidth, vh: innerHeight };
    Capacitor.Plugins.OGNative.exoPlay({
      url, altUrl: altUrlOf(item), title: item.n || '', sub, subtitle: sub, chNo, epgCur, epgNext, epgPct,
      dlId: dlId(item.k), dlState: isDl(item.k) ? 'done' : dlActive[item.k] ? 'act' : '',
      shown: shownOf(item)[0], logo: P.live && window.ogLogo ? window.ogLogo(item) : '', hasNext: hasNextEp(),
      isLive: P.live, live: P.live, isFav: favs.has(item.k), mini: P.mini, full: !P.mini,
      aspect: S.aspect, buf: S.buf, resumeSec,
      left: b.left, top: b.top, width: b.width, height: b.height, vw: b.vw, vh: b.vh
    }).catch(() => { });
    if (item.pid) { clearTimeout(P.healT); P.healT = setTimeout(() => { if (P.item === item && !P.playing && !P.healed) tryHeal(null, true); }, 12000); }
    return;
  }
  const ext = extOf(url), pref = S.engine;
  const isAndroid = /android/i.test(navigator.userAgent);
  const nat = !isAndroid && !!V.canPlayType('application/vnd.apple.mpegurl') && /^((?!chrome|android|electron).)*safari/i.test(navigator.userAgent);
  let order;
  if (pref === 'hls') order = ['hls', 'native', 'mpegts'];
  else if (pref === 'native') order = ['native', 'hls', 'mpegts'];
  else if (pref === 'mpegts') order = ['mpegts', 'native', 'hls'];
  else if (ext === 'm3u8') order = nat ? ['native', 'hls', 'mpegts'] : ['hls', 'native', 'mpegts'];
  else if (ext === 'ts') order = ['mpegts', 'native', 'hls'];
  else if (ext) order = ['native', 'hls', 'mpegts'];
  else order = nat ? ['native', 'hls', 'mpegts'] : ['hls', 'mpegts', 'native'];
  P.order = order; P.ei = -1; failover();
  if (item.pid) { clearTimeout(P.healT); P.healT = setTimeout(() => { if (P.item === item && !P.playing && !P.healed) tryHeal(null, true); }, 6000); }
}
function stopEngine() {
  clearTimeout(P.wd); clearTimeout(P.retryT); clearTimeout(P.healT);
  document.body.classList.remove('exofs');
  if (P.exoActive) { P.exoActive = false; try { Capacitor.Plugins.OGNative.exoStop().catch(() => { }); } catch { } }
  if (P.hls) { try { P.hls.destroy(); } catch { } P.hls = null; }
  if (P.mp) { try { P.mp.pause(); P.mp.unload(); P.mp.detachMediaElement(); P.mp.destroy(); } catch { } P.mp = null; }
  try { V.pause(); V.removeAttribute('src'); V.load(); } catch { }
}
function tryHeal(reason, soft) {
  const it = P.item, p = it && playlists.find(q => q.id === it.pid);
  if (!p || p.type !== 'xtream' || P.healed) return false;
  P.healed = true; if (!soft) buf(true);
  const fail = () => { if (soft) return; if (P.item === it) { buf(false); showErr(reason || 'Yayın açılamadı. Bağlantı kapalı olabilir ya da biçim desteklenmiyor.'); } };
  pickHost(p).then(pk => {
    if (P.item !== it) return;
    if (applyHost(p, pk.host)) { toast('Sunucu adresi güncellendi', 3000); refreshPlaylist(p).then(() => { rebuild(); loadEpg(p, true); }).catch(() => { }); loadItem(it); }
    else fail();
  }).catch(fail);
  return true;
}
function failover(reason) {
  clearTimeout(P.wd); clearTimeout(P.retryT);
  if (P.hls) { try { P.hls.destroy(); } catch { } P.hls = null; }
  if (P.mp) { try { P.mp.pause(); P.mp.unload(); P.mp.detachMediaElement(); P.mp.destroy(); } catch { } P.mp = null; }
  P.ei++;
  if (P.ei >= P.order.length) { buf(false); if (tryHeal(reason)) return; return showErr(reason || 'Yayın açılamadı. Bağlantı kapalı olabilir ya da biçim desteklenmiyor.'); }
  const eng = P.order[P.ei], rawUrl = urlOf(P.item); P.engine = eng;
  const streamUrl = (eng !== 'native' && nativeProxy && /^https?:\/\//i.test(rawUrl)) ? (nativeProxy + encodeURIComponent(rawUrl)) : rawUrl;
  P.wd = setTimeout(() => { if (!P.playing) failover('Yayın zamanında başlamadı'); }, 25000);
  try {
    if (eng === 'native') { V.src = rawUrl; resume(); V.play().catch(() => { }); }
    else if (eng === 'hls') {
      if (!window.Hls || !Hls.isSupported()) return failover();
      const bf = S.buf === 'low'
        ? { sync: 3, maxLat: 7, maxBuf: 25, maxMax: 50 }
        : S.buf === 'norm'
          ? { sync: 5, maxLat: 12, maxBuf: 45, maxMax: 90 }
          : { sync: 7, maxLat: 18, maxBuf: 75, maxMax: 140 };
      const h = P.hls = new Hls({
        enableWorker: true,
        lowLatencyMode: false,
        backBufferLength: 30,
        maxBufferLength: bf.maxBuf,
        maxMaxBufferLength: bf.maxMax,
        liveSyncDurationCount: bf.sync,
        liveMaxLatencyDurationCount: bf.maxLat,
        maxBufferHole: 1.5,
        fragLoadingMaxRetryTimeout: 8000,
        nudgeMaxRetry: 20,
        highBufferWatchdogPeriod: 3,
        nudgeOffset: 0.2,
        manifestLoadingTimeOut: 15000,
        manifestLoadingMaxRetry: 5,
        manifestLoadingRetryDelay: 800,
        levelLoadingTimeOut: 15000,
        levelLoadingMaxRetry: 5,
        levelLoadingRetryDelay: 800,
        fragLoadingTimeOut: 20000,
        fragLoadingMaxRetry: 6,
        fragLoadingRetryDelay: 800,
        startPosition: -1
      });
      h.on(Hls.Events.MANIFEST_PARSED, () => { V.play().catch(() => { }); resume(); });
      h.on(Hls.Events.FRAG_LOADED, () => { P.netRetry = 0; P.mediaRetry = 0; });
      h.on(Hls.Events.ERROR, (e, d) => {
        if (!d.fatal) return;
        if (d.type === Hls.ErrorTypes.NETWORK_ERROR && P.netRetry++ < 5) {
          clearTimeout(P.retryT);
          P.retryT = setTimeout(() => { if (P.hls === h) h.startLoad(); }, Math.min(3000, 600 * P.netRetry));
          return;
        }
        if (d.type === Hls.ErrorTypes.MEDIA_ERROR && P.mediaRetry++ < 3) return h.recoverMediaError();
        failover();
      });
      h.loadSource(streamUrl); h.attachMedia(V);
    } else if (eng === 'mpegts') {
      if (!window.mpegts || !mpegts.getFeatureList().mseLivePlayback) return failover();
      const mp = P.mp = mpegts.createPlayer(
        { type: 'mpegts', isLive: P.live, url: streamUrl, cors: true },
        {
          enableWorker: true,
          enableStashBuffer: true,
          stashInitialSize: S.buf === 'low' ? 128 * 1024 : S.buf === 'norm' ? 512 * 1024 : 1024 * 1024,
          autoCleanupSourceBuffer: true,
          autoCleanupMaxBackwardDuration: 35,
          autoCleanupMinBackwardDuration: 15,
          liveBufferLatencyChasing: S.buf === 'low',
          liveBufferLatencyMaxLatency: S.buf === 'high' ? 25 : 14,
          liveBufferLatencyMinRemain: S.buf === 'high' ? 6 : 3,
          fixAudioTimestampGap: true
        }
      );
      mp.on(mpegts.Events.ERROR, () => { if (P.mpRetry++ < 6 && P.live) { clearTimeout(P.retryT); P.retryT = setTimeout(() => { if (P.mp === mp) { P.ei = Math.max(-1, P.ei - 1); failover(); } }, 1200); } else failover(); });
      mp.attachMediaElement(V); mp.load(); const pp = mp.play(); if (pp && pp.catch) pp.catch(() => { });
    }
  } catch (e) { failover(String(e.message || e)); }
}
/* Donma bekçisi: canlı yayında görüntü ilerlemezse önce yumuşak, sonra tam yeniden bağlanır */
let stLast = -1, stSec = 0, stRestarts = 0, stItem = null;
setInterval(() => {
  const pl = $('#player'); if (!P.item || !P.live || pl.hidden || V.paused || V.ended || !P.started) { stSec = 0; return; }
  if (stItem !== P.item) { stItem = P.item; stRestarts = 0; stSec = 0; stLast = -1; }
  const t = V.currentTime;
  if (Math.abs(t - stLast) > 0.05) { stLast = t; stSec = 0; stRestarts = Math.max(0, stRestarts - 0.02); return; }
  stSec++;
  if (stSec === 5) { buf(true); try { if (P.hls) { P.hls.startLoad(); } else if (P.mp) { /* akış yeniden bağlanır */ } } catch { } }
  if (stSec === 9 && P.hls) { try { P.hls.recoverMediaError(); } catch { } }
  if (stSec >= 14) {
    stSec = 0;
    if (stRestarts++ < 6) { P.netRetry = 0; P.mediaRetry = 0; P.ei = Math.max(-1, P.ei - 1); failover(); }
    else { stRestarts = 0; failover(); }
  }
}, 1000);
V.addEventListener('playing', () => { stSec = 0; buf(false); });
function resume() {
  if (P.live) return; const pr = prog[P.item.k];
  if (pr && pr.d && pr.t > 10 && pr.t / pr.d < 0.95) { const go = () => { try { V.currentTime = pr.t; } catch { } }; V.readyState >= 1 ? go() : V.addEventListener('loadedmetadata', go, { once: true }); }
}
function buf(on) { $('#pbuf').hidden = !on; }
function showErr(m) { const e = $('#perr'); e.hidden = false; e.innerHTML = `<div style="font-weight:700;margin-bottom:6px">Oynatılamadı</div><div style="opacity:.85;margin-bottom:14px">${esc(m)}</div><div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap"><button class="btn" data-pe="retry">Tekrar dene</button><button class="btn sec" data-pe="eng">Motoru değiştir</button></div>`; showUi(); }
function hideErr() { $('#perr').hidden = true; }
/* oynatıcıdaki favori, indirme ve canlı program çubuğu */
function pUi() {
  const it = P.item; if (!it) return;
  $('#pfav').classList.toggle('on', favs.has(it.k)); $('#pnexte').hidden = !hasNextEp();
  const lg = P.live && window.ogLogo ? window.ogLogo(it) : '', li_ = $('#plogo'); if (li_.dataset.u !== lg) { li_.dataset.u = lg; li_.hidden = true; if (lg) li_.src = lg; else li_.removeAttribute('src'); } else li_.hidden = !lg || !li_.naturalWidth;
  const b = $('#pdl'), a = dlActive[it.k]; b.hidden = P.live || !hasOffline || it.g === 'Çevrimdışı' || /^file:/.test(it.u || '');
  $('b', b).textContent = isDl(it.k) ? 'İndirildi' : a ? (a.status === 'queued' ? 'Sırada' : 'İndiriliyor' + (a.pct >= 0 ? ' %' + a.pct : '')) : 'İndir';
}
function updLive() {
  const r = $('#plrow'), nn = P.item && P.live ? nowNext(P.item) : null, c = nn && nn.cur; r.hidden = !c; if (!c) return;
  const s = r.querySelectorAll('span'); s[0].textContent = hm(c[0]); s[1].textContent = hm(c[1]); r.querySelector('u').style.setProperty('--p', Math.max(0, Math.min(100, (Date.now() - c[0]) / (c[1] - c[0]) * 100)) + '%');
}
setInterval(() => { if (P.item && P.live && !P.exoActive && !P.mini) updLive(); }, 20000);
function updSub() {
  updLive();
  const it = P.item, nn = it.kind === 'live' ? nowNext(it) : null;
  $('#psub').textContent = nn ? nn.cur[2] + (nn.next ? `, sonra ${hm(nn.next[0])} ${nn.next[2]}` : '') : shownOf(it)[1];
}
function saveProgress(force) {
  const it = P.item; if (!it || P.live || !isFinite(V.duration) || V.duration < 30) return;
  const now = Date.now(); if (!force && now - P.lastSave < 5000) return; P.lastSave = now;
  if (V.currentTime < 5 && !prog[it.k]) return;
  prog[it.k] = { t: V.currentTime, d: V.duration, ts: now, n: it.n, u: it.u, l: it.l || '', kind: it.kind, pid: it.pid, sk: it.sk || (prog[it.k] || {}).sk };
  const ks = Object.keys(prog); if (ks.length > 600) ks.sort((a, b) => prog[a].ts - prog[b].ts).slice(0, ks.length - 500).forEach(k => delete prog[k]);
  LS.set('pg', prog);
}
function step(d) {
  if (P.queue.length < 2) return; const n = P.qi + d; if (n < 0 || n >= P.queue.length) { if (d > 0 && P.live) P.qi = -1; else return; }
  P.qi = (P.qi + d + P.queue.length) % P.queue.length; loadItem(P.queue[P.qi]);
  const x = P.item, i = view.indexOf(x); if (i >= 0 && tab === 'live') li = i; if (!$('#side').hidden) updateSide(x);
}
/* oynatıcıdaki Kanal listesi: kanallar sayfasını açar, izlenen kanalı seçer */
function showInList(it) { if (tab !== 'live') setTab('live'); let i = it ? view.indexOf(it) : -1; if (i < 0 && it) { cat = '*'; buildView(); i = view.indexOf(it); } if (i >= 0) { zone = 'list'; setLi(i); paint(true); } }
function closePlayer() { if (history.state && history.state.p) history.back(); else doClose(); }
function saveExoProgress(pos, dur) {
  const it = P.item; if (!it || P.live || !isFinite(dur) || dur < 30) return;
  if (pos < 5 && !prog[it.k]) return;
  prog[it.k] = { t: pos, d: dur, ts: Date.now(), n: it.n, u: it.u, l: it.l || '', kind: it.kind, pid: it.pid, sk: it.sk || (prog[it.k] || {}).sk };
  const ks = Object.keys(prog); if (ks.length > 600) ks.sort((a, b) => prog[a].ts - prog[b].ts).slice(0, ks.length - 500).forEach(k => delete prog[k]);
  LS.set('pg', prog);
}
function doClose() {
  saveProgress(true); clearTimeout(P.sleepT); P.sleep = 0; $('#pmenu').hidden = true; document.body.style.overflow = '';
  try { P.wl && P.wl.release(); const K = window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.KeepAwake; if (K) K.allowSleep(); } catch { } P.wl = null;
  if (P.exoActive) {
    document.body.classList.remove('exofs');
    if (P.returnMini && P.item && P.item.kind === 'live' && tab === 'live' && isWide()) {
      P.returnMini = false; P.mini = true;
      const b = slotBounds();
      Capacitor.Plugins.OGNative.exoSetFullscreen({ full: false, left: b.left, top: b.top, width: b.width, height: b.height, vw: b.vw, vh: b.vh }).catch(() => { });
      const a = document.activeElement; if (a && a !== document.body && a.blur) a.blur();
      zone = 'list'; const ix = view.indexOf(P.item); if (ix >= 0) li = ix; ensureVisible(); paint(true); updateSide(P.item);
      return;
    }
    stopEngine(); P.mini = false; P.returnMini = false; P.item = null; renderCats(); paint(true);
    return;
  }
  exitFs();
  if (P.returnMini && P.item && P.item.kind === 'live' && tab === 'live' && isWide()) {
    P.returnMini = false; P.mini = true; const p = $('#player'); p.classList.add('mini'); p.classList.remove('idle'); placeMini(); V.style.objectFit = 'contain';
    const a = document.activeElement; if (a && a !== document.body && a.blur) a.blur();
    zone = 'list'; const ix = view.indexOf(P.item); if (ix >= 0) li = ix; ensureVisible(); paint(true); updateSide(P.item);
    return;
  }
  stopEngine(); const p = $('#player'); p.hidden = true; p.classList.remove('mini'); p.style.cssText = ''; P.mini = false; P.returnMini = false; P.item = null; renderCats(); paint(true);
}
function setMediaSession() {
  if (!('mediaSession' in navigator)) return;
  try {
    navigator.mediaSession.metadata = new MediaMetadata({ title: P.item.n, artist: 'OG Player', artwork: P.item.l ? [{ src: P.item.l }] : [] });
    navigator.mediaSession.setActionHandler('play', () => V.play()); navigator.mediaSession.setActionHandler('pause', () => V.pause());
    navigator.mediaSession.setActionHandler('nexttrack', P.queue.length > 1 ? () => step(1) : null); navigator.mediaSession.setActionHandler('previoustrack', P.queue.length > 1 ? () => step(-1) : null);
  } catch { }
}
function showUi() { const p = $('#player'); p.classList.remove('idle'); clearTimeout(P.idle); P.idle = setTimeout(() => { if (!P.mini && !V.paused && $('#pmenu').hidden && $('#perr').hidden) hideUi(); }, kbd ? 6000 : 3800); }
function hideUi() {
  const p = $('#player'); clearTimeout(P.idle); p.classList.add('idle');
  const a = document.activeElement; if (a && p.contains(a)) a.blur();
  if (!P.mini && P.fs && hasNativeFs()) Capacitor.Plugins.OGNative.setFullscreen({ full: true }).catch(() => { });
}
function seekBy(d) { if (P.live || !isFinite(V.duration)) return; V.currentTime = Math.max(0, Math.min(V.duration, V.currentTime + d)); }
function setPlayIcon() { $('#pplayi').setAttribute('d', V.paused ? IC.play : IC.pause); }
function setVolIcon() { $('#pmutei').setAttribute('d', V.muted || V.volume === 0 ? IC.mute : IC.vol); }

V.addEventListener('playing', () => { P.playing = true; P.started = true; P.netRetry = 0; P.mediaRetry = 0; clearTimeout(P.wd); buf(false); hideErr(); setPlayIcon(); showUi(); });
V.addEventListener('waiting', () => buf(true));
V.addEventListener('canplay', () => { if (!V.paused || P.started) buf(false); });
V.addEventListener('pause', () => { setPlayIcon(); showUi(); });
V.addEventListener('play', setPlayIcon);
V.addEventListener('volumechange', () => { setVolIcon(); $('#pvol').value = V.muted ? 0 : V.volume; });
V.addEventListener('error', () => { if (P.engine === 'native' || !P.hls && !P.mp) failover(); });
V.addEventListener('ended', () => { saveProgress(true); if (window.pcNext && window.pcNext()) return; if (hasNextEp()) { toast('Sonraki bölüm başlıyor…'); setTimeout(() => step(1), 1200); } });
V.addEventListener('timeupdate', () => {
  if (!isFinite(V.duration) || P.live) { $('#ptime').textContent = ''; return; }
  $('#ptime').textContent = fmt(V.currentTime); $('#pdur').textContent = fmt(V.duration);
  if (!P.seeking) $('#pseek').value = V.currentTime / V.duration * 1000; saveProgress();
});
$('#pseek').addEventListener('input', e => { P.seeking = true; if (isFinite(V.duration)) $('#ptime').textContent = fmt(e.target.value / 1000 * V.duration); });
$('#pseek').addEventListener('change', e => { if (isFinite(V.duration)) V.currentTime = e.target.value / 1000 * V.duration; P.seeking = false; });
$('#pvol').addEventListener('input', e => { V.muted = false; V.volume = +e.target.value; });
$('#pmute').onclick = () => { V.muted = !V.muted; };
$('#pplay').onclick = () => V.paused ? V.play() : V.pause();
$('#pprev').onclick = () => step(-1); $('#pnext').onclick = () => step(1);
$('#pm10').onclick = () => seekBy(-10); $('#pp10').onclick = () => seekBy(10);
$('#pback').onclick = closePlayer;
$('#pfs').onclick = () => { if (hasNativeFs()) { P.fs ? exitFs() : enterFs(); return; } document.fullscreenElement ? exitFs() : enterFs(); };
$('#ppip').onclick = async () => { try { document.pictureInPictureElement ? await document.exitPictureInPicture() : await V.requestPictureInPicture(); } catch { toast('Küçük pencere bu cihazda desteklenmiyor'); } };
$('#paspect').onclick = () => { const o = ['fill', 'cover', 'contain']; S.aspect = o[(o.indexOf(S.aspect) + 1) % 3]; V.style.objectFit = S.aspect; $('#paspect b').textContent = ASPECT_BTN[S.aspect]; saveSt(); toast(ASPECT_TR[S.aspect], 1400); };
$('#prec').onclick = () => { if (REC) { window.ogRec.stop(REC.id); return; } openPMenu('rec'); };
$('#pnexte').onclick = () => step(1); $('#plogo').onload = () => { $('#plogo').hidden = !P.live; }; $('#plogo').onerror = () => { $('#plogo').hidden = true; };
$('#pfav').onclick = () => { quickFav(P.item); pUi(); }; $('#pdl').onclick = () => { const it = P.item; if (!isDl(it.k) && !dlActive[it.k]) startDownload(it); pUi(); }; $('#ptrk').onclick = () => openPMenu(); $('#plist').onclick = () => { const z = $('#pczb'); z ? z.click() : (closePlayer(), setTimeout(() => setTab('live'), 60)); };
$('#psleep').onclick = () => openPMenu('sleep'); $('#pgear').onclick = () => openPMenu();
let lastTap = 0;
$('#player').addEventListener('click', e => {
  if (P.mini) { if (!e.target.closest('#perr')) goFull(); return; }
  if (e.target.closest('#pmenu,#perr')) return;
  if (e.target.closest('.pb,.pp,#pseek,#pvol')) { if (!$('#player').hidden && !P.mini) showUi(); return; }
  if (!$('#pmenu').hidden) { $('#pmenu').hidden = true; showUi(); return; }
  const now = Date.now(), r = $('#player').getBoundingClientRect(), x = (e.clientX - r.left) / r.width;
  if (!P.live && now - lastTap < 280) {
    lastTap = 0;
    if (x < .32) { seekBy(-10); showUi(); return; }
    if (x > .68) { seekBy(10); showUi(); return; }
  }
  lastTap = now;
  const p = $('#player'); if (p.classList.contains('idle')) showUi(); else hideUi();
});
$('#player').addEventListener('pointermove', e => { if (e.pointerType === 'mouse') showUi(); });
$('#perr').addEventListener('click', e => { const b = e.target.closest('[data-pe]'); if (!b) return; if (b.dataset.pe === 'retry') loadItem(P.item); else openPMenu(); });
document.addEventListener('focusin', e => { const w = e.target && e.target.closest && e.target.closest('#welcome'); if (w) try { e.target.scrollIntoView({ block: 'nearest' }); } catch { } });
/* ============ kayıt (yalnızca Windows uygulaması) ============ */
let REC = null;
function recUi() { const b = $('#prec'); if (!b) return; b.hidden = !(window.ogRec && P.item && P.live) && !REC; b.classList.toggle('on', !!REC); $('b', b).textContent = b.title = REC ? 'Kaydı durdur' : 'Kaydet'; }
async function startRec(v) {
  const it = P.item; if (!it || REC) return;
  let ms; if (v === 'ep') { const nn = nowNext(it); ms = nn ? nn.cur[1] - Date.now() + 5 * 60000 : 3600000; } else ms = +v * 60000;
  const url = fixHost(it, it.xl ? it.u + '.ts' : it.u);
  const r = await window.ogRec.start({ url, name: it.n, ms });
  if (!r || !r.ok) { toast('Kayıt başlamadı: ' + ((r && r.err) || '')); return; }
  REC = { id: r.id, name: it.n }; recUi(); toast('Kayıt başladı · ' + Math.round(r.ms / 60000) + ' dk');
}
if (window.ogRec) window.ogRec.onEnd(d => { REC = null; recUi(); const mb = Math.round((d.bytes || 0) / 1048576); toast((d.why === 'time' ? 'Kayıt bitti' : 'Kayıt durduruldu') + ' · ' + mb + ' MB', 6000); });
function openPMenu(only) {
  const m = $('#pmenu'); let h = '';
  const ch = (g, id, name, on) => `<button class="chip ${on ? 'on' : ''}" data-g="${g}" data-v="${id}">${esc(name)}</button>`;
  if (only === 'rec') {
    const nn = nowNext(P.item); const ops = [];
    if (nn) ops.push(['ep', 'Program bitene kadar · ' + hm(nn.cur[1]) + ' · ' + String(nn.cur[2] || '').slice(0, 28)]);
    [[30, '30 dk'], [60, '1 saat'], [120, '2 saat'], [180, '3 saat'], [240, '4 saat']].forEach(([m, n]) => ops.push([m, n]));
    h += `<h4>Kaydet — ne kadar sürsün?</h4><div class="chips">${ops.map(([v, n]) => ch('rc', v, n, false)).join('')}</div><h4>Kayıtlar</h4><div class="chips">${ch('rc', 'open', 'Kayıt klasörünü aç', false)}</div>`;
  } else if (!only) {
    if (P.hls && P.hls.levels.length > 1) h += `<h4>Kalite</h4><div class="chips">${ch('q', -1, 'Otomatik', P.hls.autoLevelEnabled)}${P.hls.levels.map((l, i) => ({ l, i })).sort((a, b) => b.l.height - a.l.height).map(({ l, i }) => ch('q', i, (l.height ? l.height + 'p' : Math.round(l.bitrate / 1000) + ' kb'), !P.hls.autoLevelEnabled && P.hls.currentLevel === i)).join('')}</div>`;
    if (P.hls && P.hls.audioTracks.length > 1) h += `<h4>Ses</h4><div class="chips">${P.hls.audioTracks.map((t, i) => ch('a', i, t.name || t.lang || 'Ses ' + (i + 1), P.hls.audioTrack === i)).join('')}</div>`;
    const subs = P.hls ? P.hls.subtitleTracks : [...V.textTracks].filter(t => t.kind === 'subtitles' || t.kind === 'captions');
    if (subs.length) h += `<h4>Altyazı</h4><div class="chips">${ch('s', -1, 'Kapalı', P.hls ? P.hls.subtitleTrack === -1 : subs.every(t => t.mode !== 'showing'))}${subs.map((t, i) => ch('s', i, t.name || t.label || t.lang || 'Altyazı ' + (i + 1), P.hls ? P.hls.subtitleTrack === i : t.mode === 'showing')).join('')}</div>`;
    if (!P.live) h += `<h4>Hız</h4><div class="chips">${[0.5, 0.75, 1, 1.25, 1.5, 2].map(r => ch('r', r, r + '×', V.playbackRate === r)).join('')}</div>`;
    h += `<h4>Görüntü Oranı</h4><div class="chips">${[['fill', 'Tam ekran'], ['cover', 'Doldur'], ['contain', '16:9']].map(([k, n]) => ch('ar', k, n, S.aspect === k)).join('')}</div>`;
    h += `<h4>Tampon (Donma Önleyici)</h4><div class="chips">${[['high', 'Yüksek (Donma önleyici)'], ['norm', 'Normal'], ['low', 'Düşük gecikme']].map(([k, n]) => ch('b', k, n, S.buf === k)).join('')}</div>`;
    if (P.item && P.item.xl) h += `<h4>Xtream Yayın Biçimi</h4><div class="chips">${[['m3u8', 'HLS (.m3u8)'], ['ts', 'MPEG-TS (.ts)']].map(([k, n]) => ch('xf', k, n, S.xfmt === k)).join('')}</div>`;
    h += `<h4>Motor</h4><div class="chips">${[['auto', 'Otomatik'], ...(hasExo ? [['exo', 'ExoPlayer']] : []), ['hls', 'hls.js'], ['native', 'Yerel'], ['mpegts', 'MPEG-TS']].map(([k, n]) => ch('e', k, n, S.engine === k)).join('')}</div>`;
  }
  if (only !== 'rec') h += `<h4>Uyku zamanlayıcı ${P.sleep ? '· ' + hm(P.sleep) + ' ’te kapanır' : ''}</h4><div class="chips">${[[0, 'Kapalı'], [15, '15 dk'], [30, '30 dk'], [45, '45 dk'], [60, '1 sa'], [90, '1,5 sa'], [120, '2 sa']].map(([k, n]) => ch('z', k, n, (k === 0 && !P.sleep))).join('')}</div>`;
  const ae = document.activeElement, fk = ae && ae.closest && ae.closest('#pmenu') ? ae.dataset.g + '|' + ae.dataset.v : null;
  m.innerHTML = h; m.hidden = false; clearTimeout(P.idle);
  const cs = [...m.querySelectorAll('.chip')]; const tgt = (fk && cs.find(c => c.dataset.g + '|' + c.dataset.v === fk)) || (kbd && (m.querySelector('.chip.on') || cs[0]));
  if (tgt) tgt.focus({ preventScroll: true });
}
$('#pmenu').addEventListener('click', e => {
  const b = e.target.closest('[data-g]'); if (!b) return; const g = b.dataset.g, v = b.dataset.v;
  if (g === 'rc') { $('#pmenu').hidden = true; if (v === 'open') window.ogRec.open(); else startRec(v); return; }
  if (g === 'q') P.hls.currentLevel = +v;
  else if (g === 'a') P.hls.audioTrack = +v;
  else if (g === 's') { if (P.hls) { P.hls.subtitleDisplay = +v >= 0; P.hls.subtitleTrack = +v; } else { const subs = [...V.textTracks].filter(t => t.kind === 'subtitles' || t.kind === 'captions'); subs.forEach((t, i) => t.mode = i === +v ? 'showing' : 'disabled'); } }
  else if (g === 'r') V.playbackRate = +v;
  else if (g === 'ar') { S.aspect = v; V.style.objectFit = v; $('#paspect b').textContent = ASPECT_BTN[v]; saveSt(); }
  else if (g === 'b') { S.buf = v; saveSt(); loadItem(P.item); $('#pmenu').hidden = true; toast('Tampon güncellendi'); return; }
  else if (g === 'xf') { S.xfmt = v; saveSt(); loadItem(P.item); $('#pmenu').hidden = true; toast('Yayın biçimi: ' + v.toUpperCase()); return; }
  else if (g === 'e') { S.engine = v; saveSt(); loadItem(P.item); $('#pmenu').hidden = true; return; }
  else if (g === 'z') { clearTimeout(P.sleepT); const mins = +v; P.sleep = mins ? Date.now() + mins * 60000 : 0; if (mins) { P.sleepT = setTimeout(() => { V.pause(); closePlayer(); toast('Uyku zamanlayıcı: kapandı'); }, mins * 60000); toast(mins + ' dakika sonra kapanacak'); } }
  openPMenu(); showUi();
});
/* ============ klavye / kumanda (D-pad) ============ */
const ARROWS = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
const isRed = e => e.key === 'ColorF0Red' || e.keyCode === 403;
const isGreen = e => e.key === 'ColorF1Green' || e.keyCode === 404;
const isBlue = e => e.key === 'ColorF3Blue' || e.keyCode === 406;
function focusables(root) {
  return [...root.querySelectorAll('button:not([disabled]),input:not([type=hidden]):not([disabled]),select:not([disabled]),summary,[tabindex="0"]')]
    .filter(el => { if (el.closest('#rows') || el.hidden) return false; const r = el.getBoundingClientRect(); return r.width > 2 && r.height > 2 && getComputedStyle(el).visibility !== 'hidden'; });
}
function spatial(e, roots) {
  const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!d) return false;
  const items = roots.flatMap(r => r ? focusables(r) : []); const cur = document.activeElement;
  if (!cur || !items.includes(cur)) { if (items[0]) { items[0].focus(); return true; } return false; }
  const a = cur.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2; let best = null, bs = 1e18;
  for (const el of items) {
    if (el === cur) continue; const r = el.getBoundingClientRect(), dx = r.left + r.width / 2 - ax, dy = r.top + r.height / 2 - ay;
    const along = d[0] ? dx * d[0] : dy * d[1]; if (along < 4) continue;
    const across = d[0] ? Math.abs(dy) : Math.abs(dx); const score = along + across * 2.4; if (score < bs) { bs = score; best = el; }
  }
  if (best) { best.focus(); best.scrollIntoView({ block: 'nearest', inline: 'nearest' }); return true; }
  return false;
}
function navKey(e, roots) {
  const el = document.activeElement, tag = el && el.tagName, k = e.key;
  if ((k === 'ArrowLeft' || k === 'ArrowRight') && tag === 'INPUT' && !['button', 'checkbox', 'file'].includes(el.type)) return false;
  if (el && el.type === 'range' && (k === 'ArrowLeft' || k === 'ArrowRight')) return false;
  if (spatial(e, roots)) { e.preventDefault(); return true; } return false;
}
function handleBack() {
  if (!$('#otabar').hidden) { $('#otabar').hidden = true; return true; }
  if (!$('#welcome').hidden) { if (playlists.length) { hideLogin(); return true; } return false; }
  if (!$('#modal').hidden) { closeModal(); return true; }
  if (P.exoActive && !P.mini) { doClose(); return true; }
  if (!$('#player').hidden && !P.mini) { closePlayer(); return true; }
  if (tab === 'home') return false;
  if (zone === 'list' && !NOCAT.includes(tab)) { focusCat(); return true; }
  setTab('home'); return true;
}
function listKey(e) {
  const k = e.key, n = view.length; if (!n) { zone = 'ui'; return; }
  const cols = L.cols, pg = Math.max(1, Math.floor($('#list').clientHeight / L.rowH) - 1); let ni = li, ok = true;
  if (k === 'ArrowDown') { ni = Math.floor(li / cols) === Math.floor((n - 1) / cols) ? li : Math.min(n - 1, li + cols); }
  else if (k === 'ArrowUp') { if (li < cols) { zone = 'ui'; $('#qin').focus(); paint(true); e.preventDefault(); return; } ni = li - cols; }
  else if (k === 'ArrowLeft') { if (L.grid && li % cols > 0) ni = li - 1; else { e.preventDefault(); if (!NOCAT.includes(tab)) focusCat(); else { zone = 'ui'; const b = $('#rail .nb.on'); b && b.focus(); paint(true); } return; } }
  else if (k === 'ArrowRight') { if (L.grid) { if (li % cols < cols - 1 && li + 1 < n) ni = li + 1; } else { toggleFav(view[li]); } }
  else if (k === 'PageDown') ni = Math.min(n - 1, li + pg * cols); else if (k === 'PageUp') ni = Math.max(0, li - pg * cols);
  else if (k === 'ChannelDown') ni = Math.min(n - 1, li + 1); else if (k === 'ChannelUp') ni = Math.max(0, li - 1);
  else if (k === 'Home') ni = 0; else if (k === 'End') ni = n - 1;
  else if (k === 'Enter' || k === ' ') activateIdx(li);
  else if (k === 'f' || k === 'F' || isRed(e)) toggleFav(view[li]);
  else if (k === '/' || isGreen(e)) { zone = 'ui'; $('#qin').focus(); paint(true); }
  else if (isBlue(e)) { sort = sort === 'az' ? 'def' : 'az'; buildView(); }
  else ok = false;
  if (ok) e.preventDefault(); if (ni !== li) setLi(ni);
}
function mainKey(e) {
  const k = e.key, el = document.activeElement, typing = el && /INPUT|TEXTAREA/.test(el.tagName) && el.type !== 'range';
  if (k === 'Escape' || k === 'BrowserBack' || (k === 'Backspace' && !typing)) { if (handleBack()) e.preventDefault(); return; }
  if (!$('#otabar').hidden) {
    if (ARROWS.includes(k)) {
      if (!el || !$('#otabar').contains(el)) { const b = $('#otabar .btn'); if (b) { e.preventDefault(); b.focus(); } return; }
      navKey(e, [$('#otabar')]);
      return;
    }
    if (k === 'Enter' || k === ' ') {
      if (!el || !$('#otabar').contains(el)) { const b = $('#otabar .btn'); if (b) { e.preventDefault(); b.click(); } }
      return;
    }
  }
  if (tab === 'home') {
    if (ARROWS.includes(k)) {
      if (!el || el === document.body) { const b = $('.hc.live,.v8c.movie'); if (b) { e.preventDefault(); b.focus(); } return; }
      navKey(e, [$('#home'), $('#rail')]);
    }
    return;
  }
  if (zone === 'list') { listKey(e); return; }
  if (ARROWS.includes(k)) {
    if (!el || el === document.body) { e.preventDefault(); NOCAT.includes(tab) ? enterList() : focusCat(); return; }
    if (k === 'ArrowRight' && el && view.length && (el.closest('#cats') || (el.closest('#rail') && $('#cats').style.display === 'none'))) { e.preventDefault(); enterList(); return; }
    if (k === 'ArrowDown' && el && el.closest('#top') && view.length) { e.preventDefault(); enterList(); return; }
    navKey(e, [$('#rail'), $('#top'), $('#cats')]);
  } else if (k === '/' && !typing) { e.preventDefault(); $('#qin').focus(); }
}
function quickFav(it) {
  if (!it) return; favs.has(it.k) ? favs.delete(it.k) : favs.add(it.k); LS.set('fv', [...favs]); toast(favs.has(it.k) ? 'Favorilere eklendi' : 'Favorilerden çıkarıldı', 1400);
}
function playerKey(e) {
  const k = e.key, p = $('#player'), ae = document.activeElement, wasIdle = p.classList.contains('idle');
  const inUi = !wasIdle && ae && ae !== document.body && ae.closest && ae.closest('#pui,#pmenu');
  showUi();
  if (k === 'Escape' || k === 'Backspace' || k === 'BrowserBack') {
    e.preventDefault(); if (!$('#pmenu').hidden) { $('#pmenu').hidden = true; $('#pgear').focus(); } else if (inUi) { ae.blur(); p.classList.add('idle'); } else closePlayer(); return;
  }
  if (isRed(e)) { e.preventDefault(); quickFav(P.item); return; }
  if (isGreen(e) || k === 'ContextMenu' || k === 'Menu') { e.preventDefault(); openPMenu(); return; }
  if (inUi && ARROWS.includes(k)) {
    if (ae.type === 'range' && (k === 'ArrowLeft' || k === 'ArrowRight')) return;
    if (spatial(e, [$('#pui'), $('#pmenu')])) e.preventDefault(); return;
  }
  if (k === 'Enter') { e.preventDefault(); if (inUi) ae.click(); else if (wasIdle) $('#pplay').focus(); else V.paused ? V.play() : V.pause(); return; }
  if (k === ' ' || k === 'k' || k === 'MediaPlayPause') { e.preventDefault(); V.paused ? V.play() : V.pause(); return; }
  if (k === 'ArrowUp' || k === 'ArrowDown') { e.preventDefault(); if (P.live && P.queue.length > 1) step(k === 'ArrowUp' ? -1 : 1); else V.volume = Math.max(0, Math.min(1, V.volume + (k === 'ArrowUp' ? .05 : -.05))); return; }
  if (k === 'ArrowLeft' || k === 'ArrowRight') { e.preventDefault(); if (!P.live) seekBy(k === 'ArrowLeft' ? -10 : 10); else if (wasIdle) $('#pplay').focus(); return; }
  if (k === 'PageUp' || k === 'ChannelUp' || k === 'MediaTrackPrevious' || k === 'p') step(-1);
  else if (k === 'PageDown' || k === 'ChannelDown' || k === 'MediaTrackNext' || k === 'n') step(1);
  else if (k === 'f' || k === 'F') $('#pfs').click(); else if (k === 'm') V.muted = !V.muted;
  else if (k === 'MediaFastForward') seekBy(30); else if (k === 'MediaRewind') seekBy(-30);
}
function otaKey(e) {
  const k = e.key, kc = e.keyCode, el = document.activeElement, b = $('#otabar');
  if (el && /INPUT|TEXTAREA/.test(el.tagName) && !b.contains(el) && k !== 'Escape' && k !== 'BrowserBack') return;
  if (k === 'Escape' || k === 'BrowserBack' || k === 'Backspace') { e.preventDefault(); b.hidden = true; return; }
  if (ARROWS.includes(k)) {
    if (!el || !b.contains(el)) { const f = b.querySelector('.btn'); if (f) { e.preventDefault(); f.focus(); } return; }
    navKey(e, [b]);
    return;
  }
  if (k === 'Enter' || k === ' ' || kc === 23 || kc === 66) {
    e.preventDefault();
    const tgt = (el && b.contains(el)) ? el : b.querySelector('.btn');
    if (tgt) tgt.click();
  }
}
document.addEventListener('keydown', e => {
  kbd = true;
  if (!$('#player').hidden && !P.mini) return playerKey(e);
  if (!$('#otabar').hidden) return otaKey(e);
  const k = e.key;
  if (!$('#welcome').hidden) { if (ARROWS.includes(k)) navKey(e, [$('#welcome')]); else if (k === 'Escape') handleBack(); return; }
  if (!$('#modal').hidden) {
    const ae = document.activeElement, yaz = ae && $('#sheet').contains(ae) && /INPUT|TEXTAREA/.test(ae.tagName);
    if (yaz && (k === 'Backspace' || k === 'ArrowLeft' || k === 'ArrowRight')) return; /* kutuda yazarken silme ve imleç tuşları kutunundur */
    if (yaz && k === 'Enter') { const b = $('#sheet [data-act=edok]'); if (b) { e.preventDefault(); b.click(); } return; }
    if (k === 'Escape' || k === 'BrowserBack' || k === 'Backspace') { e.preventDefault(); closeModal(); }
    else if (ARROWS.includes(k)) navKey(e, [$('#sheet')]);
    else if (k === 'Enter' || k === ' ' || e.keyCode === 23 || e.keyCode === 66) {
      const el = document.activeElement;
      if (el && $('#sheet').contains(el) && el.tagName !== 'INPUT' && el.tagName !== 'SELECT') { e.preventDefault(); el.click(); }
    }
    return;
  }
  mainKey(e);
});
['mousedown', 'touchstart'].forEach(ev => document.addEventListener(ev, () => { kbd = false; }, { passive: true }));
document.addEventListener('focusin', e => { if (zone === 'list' && !(e.target.closest && e.target.closest('#rows'))) { zone = 'ui'; paint(true); } });
$('#player').addEventListener('wheel', e => { if (P.mini || !$('#pmenu').hidden) return; V.volume = Math.max(0, Math.min(1, V.volume + (e.deltaY < 0 ? .05 : -.05))); showUi(); }, { passive: true });
window.addEventListener('popstate', () => { if (!$('#player').hidden && !P.mini) doClose(); });
if (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App) {
  window.Capacitor.Plugins.App.addListener('backButton', () => { if (!handleBack()) window.Capacitor.Plugins.App.exitApp(); });
}

/* ============ olaylar ve başlangıç ============ */
$('#rail').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b) setTab(b.dataset.tab); });
$('#cats').addEventListener('click', e => { const b = e.target.closest('[data-cat]'); if (b) { cat = b.dataset.cat; buildView(); } });
$('#list').addEventListener('scroll', () => requestAnimationFrame(() => paint()), { passive: true });
window.addEventListener('resize', () => { applyWide(); if (tab !== 'home') { layout(); paint(true); } if (P.mini) { if (!isWide() || tab !== 'live') stopMini(); else placeMini(); } });
$('#rows').addEventListener('click', e => {
  const d = e.target.closest('[data-dl]'); if (d) {
    e.stopPropagation();
    const x = view[+d.dataset.dl]; if (!x) return;
    if (isDl(x.k)) openDownloads();
    else if (dlActive[x.k]) cancelDownload(x.k);
    else startDownload(x);
    return;
  }
  const f = e.target.closest('[data-fv]'); if (f) { e.stopPropagation(); return toggleFav(view[+f.dataset.fv]); }
  const r = e.target.closest('[data-i]'); if (r) openEntry(view[+r.dataset.i]);
});
$('#home').addEventListener('click', homeClick);
$('#side').addEventListener('click', e => { if (e.target.closest('[data-sfav]') && sideItem) { toggleFav(sideItem); updateSide(sideItem); } });
$('#backb').onclick = () => setTab('home');
let qt; $('#qin').addEventListener('input', e => { clearTimeout(qt); qt = setTimeout(() => { query = e.target.value; buildView(); }, 160); });
$('#sortb').onclick = () => { sort = sort === 'az' ? 'def' : 'az'; toast(sort === 'az' ? 'A–Z sıralı' : 'Liste sırası', 1200); buildView(); };
$('#plsel').onchange = e => { activePid = e.target.value; LS.set('act', activePid); rebuild(); };
$('#modal').addEventListener('click', e => { if (e.target.id === 'modal') closeModal(); });
$('#qi').setAttribute('d', IC.search);
setInterval(() => { tickClock(); if ($('#player').hidden && tab === 'live' && epgData && Object.keys(epgData).length) paint(true); else if (!$('#player').hidden && P.item) updSub(); }, 60000);


/* ============ görünüm: klasik / V13 / V15 ============ */
const rnd = (() => { let q = 15; return () => (q = (q * 16807) % 2147483647) / 2147483647; })();
function sceneHtml(kind) {
  if (kind === 'v28') return `<div style="position:absolute;inset:0;background:radial-gradient(1000px 700px at 50% 0%,rgba(92,152,255,.45),transparent 70%),radial-gradient(800px 600px at 8% 55%,rgba(44,107,255,.30),transparent 70%),radial-gradient(800px 600px at 92% 55%,rgba(20,200,200,.26),transparent 70%),#05080d"></div>`;
  if (kind === 'v13') return `<div style="position:absolute;inset:0;background:linear-gradient(180deg,#0B1B33 0%,#1F3F63 30%,#D9703A 62%,#F7B25B 72%,#2A1A22 73%,#0A0C12 100%)"></div>
<div style="position:absolute;left:1180px;top:290px;width:520px;height:520px;border-radius:50%;background:radial-gradient(circle,#FFF3D0 0,#FFC46B 18%,rgba(255,150,70,.55) 36%,rgba(255,120,60,0) 68%)"></div>
<div style="position:absolute;left:1370px;top:480px;width:140px;height:140px;border-radius:50%;background:#FFF6DC;box-shadow:0 0 120px 50px rgba(255,190,100,.8)"></div>
<div style="position:absolute;left:0;right:0;bottom:290px;height:330px;background:#1A2740;clip-path:polygon(0 70%,8% 40%,15% 55%,24% 20%,33% 50%,42% 30%,51% 62%,60% 38%,70% 58%,80% 28%,90% 50%,100% 36%,100% 100%,0 100%);opacity:.9"></div>
<div style="position:absolute;left:0;right:0;bottom:250px;height:300px;background:#141C30;clip-path:polygon(0 60%,10% 30%,19% 52%,30% 16%,40% 46%,52% 26%,62% 58%,73% 22%,84% 48%,93% 30%,100% 52%,100% 100%,0 100%)"></div>
<div style="position:absolute;left:0;right:0;bottom:200px;height:200px;background:linear-gradient(180deg,rgba(255,170,110,0),rgba(255,170,110,.35) 60%,rgba(255,170,110,0))"></div>
<div style="position:absolute;left:0;right:0;bottom:120px;height:260px;background:#0C111D;clip-path:polygon(0 55%,12% 35%,24% 58%,36% 28%,47% 55%,58% 34%,70% 60%,81% 30%,92% 52%,100% 40%,100% 100%,0 100%)"></div>
<div style="position:absolute;left:1352px;top:632px;width:34px;height:110px;background:#05070C;border-radius:16px 16px 4px 4px"></div><div style="position:absolute;left:1357px;top:604px;width:24px;height:24px;border-radius:50%;background:#05070C"></div>`;
  const bld = (x, w, h) => { const col = ['rgba(90,240,255,.95)', 'rgba(255,205,120,.95)', 'rgba(255,110,190,.95)'][Math.floor(rnd() * 3)], sx = [18, 22, 26][Math.floor(rnd() * 3)], sy = [26, 30, 34][Math.floor(rnd() * 3)];
    return `<div style="position:absolute;left:${x}px;bottom:150px;width:${w}px;height:${h}px;background-color:#060d18;background-image:radial-gradient(circle,${col} 2px,transparent 3px),linear-gradient(180deg,rgba(255,80,160,.2),rgba(0,0,0,0) 40%);background-size:${sx}px ${sy}px,100% 100%;background-position:6px 8px,0 0;box-shadow:inset 0 3px 0 rgba(120,200,255,.4)"></div>`; };
  let far = '', near = '', x = -30;
  while (x < 1940) { const w = 90 + Math.floor(rnd() * 110), h = 80 + Math.floor(rnd() * 220); far += `<div style="position:absolute;left:${x}px;bottom:150px;width:${w}px;height:${h}px;background:#0b1c3a;opacity:.85"></div>`; x += w - Math.floor(rnd() * 20); }
  x = -20; while (x < 1940) { const w = 70 + Math.floor(rnd() * 100), h = 110 + Math.floor(rnd() * 290); near += bld(x, w, h); x += w + Math.floor(rnd() * 18) - 10; }
  const city = far + near;
  return `<div style="position:absolute;inset:0;background:linear-gradient(180deg,#030c1a 0%,#0a224d 34%,#8F1D7A 60%,#FF5E7E 75%,#FFB36B 85%,#060b14 85.5%)"></div>
<div style="position:absolute;left:1180px;top:70px;width:560px;height:560px;border-radius:50%;background:radial-gradient(circle,rgba(255,110,180,.4),rgba(255,110,180,0) 65%)"></div>
<div style="position:absolute;left:1240px;top:130px;width:440px;height:440px;border-radius:50%;background:linear-gradient(180deg,#FFE27A 0,#FF6FA8 55%,#3c7eff 100%);-webkit-mask-image:repeating-linear-gradient(180deg,#000 0 30px,transparent 30px 38px);mask-image:repeating-linear-gradient(180deg,#000 0 30px,transparent 30px 38px);filter:drop-shadow(0 0 80px rgba(255,90,170,.7))"></div>
<div style="position:absolute;left:0;right:0;top:560px;height:380px;background:linear-gradient(180deg,rgba(255,94,126,0),rgba(255,94,126,.28) 70%,rgba(255,180,110,.2))"></div>${city}
<div style="position:absolute;left:980px;top:262px;font-size:46px;font-weight:800;letter-spacing:.12em;color:#5AF0FF;text-shadow:0 0 12px #5AF0FF,0 0 40px #00B8D9;transform:rotate(-4deg)">OG</div>
<div style="position:absolute;left:0;right:0;top:930px;bottom:0;background:linear-gradient(180deg,#08162f,#03070f)"></div>
<div style="position:absolute;left:0;right:0;top:930px;height:150px;overflow:hidden;opacity:.3;filter:blur(2px);-webkit-mask-image:linear-gradient(180deg,#000,transparent);mask-image:linear-gradient(180deg,#000,transparent)"><div style="position:absolute;left:0;top:-930px;width:1920px;height:1080px;transform:scaleY(-1);transform-origin:0 930px">${city}</div></div>
<div style="position:absolute;left:0;right:0;top:934px;height:3px;background:linear-gradient(90deg,rgba(0,0,0,0),#5AF0FF,#FF3EA5,rgba(0,0,0,0));box-shadow:0 0 30px 6px rgba(255,62,165,.6)"></div>
<div style="position:absolute;inset:0;background:repeating-linear-gradient(105deg,rgba(255,255,255,.06) 0 1px,transparent 1px 16px);opacity:.5"></div>`;
}
function fitScene() { const sc = document.querySelector('#scene .sc'); if (!sc) return; const k = Math.max(innerWidth / 1920, innerHeight / 1080); sc.style.transform = `translateX(-50%) scale(${k})`; }
function applySkin() {
  const k = S.skin || 'classic'; document.documentElement.dataset.skin = k; document.documentElement.dataset.fx = S.fx || 'on';
  let sc = document.getElementById('scene'); if (!sc) { sc = document.createElement('div'); sc.id = 'scene'; document.body.insertBefore(sc, document.body.firstChild); }
  sc.innerHTML = k === 'classic' ? '' : `<div class="sc">${sceneHtml(k)}</div>`; fitScene();
  sc.classList.toggle('dim', typeof tab !== 'undefined' && tab !== 'home');
}
addEventListener('resize', fitScene);
let hItems = [];
const V8_ICO = {live: "<svg viewBox=\"0 0 260 260\" xmlns=\"http://www.w3.org/2000/svg\"> <defs><linearGradient id=\"tb\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#FFFFFF\"/><stop offset=\"1\" stop-color=\"#B9CCFF\"/></linearGradient><linearGradient id=\"ts\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#1b4278\"/><stop offset=\"1\" stop-color=\"#0a1d38\"/></linearGradient></defs> <g stroke=\"#fff\" stroke-width=\"9\" stroke-linecap=\"round\" fill=\"none\"><path d=\"M130 82 L88 30\"/><path d=\"M130 82 L172 30\"/></g> <g stroke=\"rgba(255,255,255,.7)\" stroke-width=\"6\" stroke-linecap=\"round\" fill=\"none\"><path d=\"M60 22 Q44 36 56 54\"/><path d=\"M42 14 Q18 36 38 66\"/><path d=\"M200 22 Q216 36 204 54\"/><path d=\"M218 14 Q242 36 222 66\"/></g> <circle cx=\"88\" cy=\"30\" r=\"8\" fill=\"#fff\"/><circle cx=\"172\" cy=\"30\" r=\"8\" fill=\"#fff\"/> <rect x=\"28\" y=\"82\" width=\"204\" height=\"140\" rx=\"30\" fill=\"url(#tb)\"/> <rect x=\"44\" y=\"98\" width=\"140\" height=\"108\" rx=\"20\" fill=\"url(#ts)\"/> <path d=\"M60 190 L96 150 L120 176 L146 140 L170 190 Z\" fill=\"rgba(106,165,255,.35)\"/> <circle cx=\"76\" cy=\"118\" r=\"8\" fill=\"#FF3D71\"/><text x=\"92\" y=\"124\" font-size=\"16\" font-weight=\"800\" fill=\"#fff\" font-family=\"Plus Jakarta Sans,sans-serif\" letter-spacing=\"2\">CANLI</text> <circle cx=\"208\" cy=\"124\" r=\"10\" fill=\"#7A93D6\"/><circle cx=\"208\" cy=\"156\" r=\"10\" fill=\"#7A93D6\"/><rect x=\"198\" y=\"182\" width=\"20\" height=\"6\" rx=\"3\" fill=\"#7A93D6\"/> <rect x=\"60\" y=\"222\" width=\"22\" height=\"14\" rx=\"5\" fill=\"#B9CCFF\"/><rect x=\"178\" y=\"222\" width=\"22\" height=\"14\" rx=\"5\" fill=\"#B9CCFF\"/></svg>", movie: "<svg viewBox=\"0 0 260 260\" xmlns=\"http://www.w3.org/2000/svg\"> <defs><linearGradient id=\"cb\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#FFFFFF\"/><stop offset=\"1\" stop-color=\"#c9ddff\"/></linearGradient></defs> <g transform=\"rotate(-14 130 70)\"><rect x=\"30\" y=\"38\" width=\"200\" height=\"44\" rx=\"12\" fill=\"#0e1e3a\"/> <path d=\"M52 38 L82 38 L58 82 L28 82 Z M104 38 L134 38 L110 82 L80 82 Z M156 38 L186 38 L162 82 L132 82 Z M208 38 L232 38 L232 62 L214 82 L184 82 Z\" fill=\"#fff\"/></g> <rect x=\"30\" y=\"92\" width=\"200\" height=\"132\" rx=\"20\" fill=\"url(#cb)\"/> <rect x=\"30\" y=\"92\" width=\"200\" height=\"22\" fill=\"#0e1e3a\" opacity=\".12\"/> <path d=\"M108 128 L108 192 L166 160 Z\" fill=\"#3b74d6\"/> <g fill=\"#3b74d6\" opacity=\".55\"><rect x=\"46\" y=\"200\" width=\"30\" height=\"8\" rx=\"4\"/><rect x=\"184\" y=\"200\" width=\"30\" height=\"8\" rx=\"4\"/></g> <g fill=\"#fff\" opacity=\".9\"><circle cx=\"48\" cy=\"104\" r=\"3.5\"/><circle cx=\"212\" cy=\"104\" r=\"3.5\"/></g></svg>", series: "<svg viewBox=\"0 0 260 260\" xmlns=\"http://www.w3.org/2000/svg\"> <defs><linearGradient id=\"s1\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#FFFFFF\"/><stop offset=\"1\" stop-color=\"#BFF3F0\"/></linearGradient></defs> <rect x=\"64\" y=\"22\" width=\"132\" height=\"22\" rx=\"11\" fill=\"rgba(255,255,255,.35)\"/> <rect x=\"46\" y=\"52\" width=\"168\" height=\"28\" rx=\"14\" fill=\"rgba(255,255,255,.6)\"/> <rect x=\"24\" y=\"90\" width=\"212\" height=\"140\" rx=\"26\" fill=\"url(#s1)\"/> <path d=\"M112 124 L112 198 L172 161 Z\" fill=\"#0E8F94\"/> <rect x=\"40\" y=\"104\" width=\"42\" height=\"22\" rx=\"11\" fill=\"#0E8F94\"/><text x=\"61\" y=\"120\" font-size=\"14\" font-weight=\"800\" fill=\"#fff\" text-anchor=\"middle\" font-family=\"Plus Jakarta Sans,sans-serif\">S1</text> <g fill=\"#0E8F94\" opacity=\".55\"><circle cx=\"190\" cy=\"212\" r=\"5\"/><circle cx=\"206\" cy=\"212\" r=\"5\"/><circle cx=\"222\" cy=\"212\" r=\"5\" opacity=\".5\"/></g></svg>"};

function skinHome28(h, name) {
  hItems = []; const now = Date.now(), pl = curPl();
  const nowProg = x => { const a = epgArr(x); return a && a.find(q => q[0] <= now && q[1] > now); };
  let liveSub = 'Tüm kanallar'; { const L0 = data.live; let f = null, fp = null; for (let i = 0; i < L0.length && i < 3000; i++) { if (favs.has(L0[i].k)) { const c = nowProg(L0[i]); if (c) { f = L0[i]; fp = c; break; } } } if (!f) for (let i = 0; i < L0.length && i < 3000; i++) { const c = nowProg(L0[i]); if (c) { f = L0[i]; fp = c; break; } } if (fp && fp[2]) liveSub = 'Şimdi: ' + fp[2]; }
  const cont = Object.values(prog).filter(v => v.kind !== 'live' && v.d && v.t / v.d < .97).sort((a, b) => b.ts - a.ts);
  const cm = cont.find(v => v.kind === 'movie'), cs = cont.find(v => v.kind !== 'movie');
  const dayPick = arr => { const p = arr.filter(x => x.l); const a = p.length ? p : arr; return a.length ? a[(Math.floor(now / 864e5) * 7919) % a.length] : null; };
  const mp = dayPick(data.movie), sp = dayPick(data.series);
  const movieSub = cm ? 'Devam: ' + cm.n : mp ? 'Öneri: ' + mp.n : 'Film kütüphanesi';
  const seriesSub = cs ? 'Devam: ' + cs.n : sp ? 'Öneri: ' + sp.n : 'Dizi kütüphanesi';
  let st = '', stOk = true;
  if (pl && pl.type === 'xtream' && pl.info && pl.info.exp) { const days = Math.ceil((pl.info.exp * 1000 - now) / 864e5); stOk = days > 0 && (!pl.info.status || /active/i.test(pl.info.status)); st = stOk ? `Bağlı · ${days} gün` : 'Abonelik doldu'; } else if (pl) st = pl.name;
  const upd = pl && pl.updated ? (() => { const d = new Date(pl.updated), t = d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }), dd = Math.floor((new Date().setHours(0, 0, 0, 0) - new Date(pl.updated).setHours(0, 0, 0, 0)) / 864e5); return dd <= 0 ? 'Bugün ' + t : dd === 1 ? 'Dün ' + t : d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' }); })() : 'Güncelle';
  const histN = Object.values(prog).filter(v => v.kind !== 'live').length;
  const card = (id, ttl, lab, n, unit, sub, live) => `<button class="v8c ${id}" data-tab="${id}"><i class="v8r"></i><span class="v8in"><span class="v8g"></span><span class="v8i">${V8_ICO[id]}</span><span class="v8sh"></span><span class="v8lab">${lab}</span><span class="v8sub"><i style="background:${live ? '#FF3D71' : '#FFD36B'}"></i>${esc(sub)}</span><span class="v8tt">${ttl}</span><span class="v8n">${nf(n)}<small>${unit}</small></span></span></button>`;
  const dk = (q, nm, sub, cl, ic) => `<button class="v8dk" data-q="${q}"><span class="v8di" style="background:linear-gradient(145deg,${cl})">${svg(ic)}</span><b>${nm}</b><small>${esc(sub)}</small></button>`;
  /* sade ve şık arka plan (afiş karmaşası yok) */
  const accLabel = pl ? (pl.type === 'xtream' && pl.xt && pl.xt.user ? pl.xt.user : pl.name) : (playlists.length > 1 ? playlists.length + ' liste' : '');
  const stText = st && accLabel && !st.includes(accLabel) ? `${accLabel} · ${st}` : (st || accLabel);
  const dlCount = Object.keys(dlMeta).length;
  const dlActCount = Object.keys(dlActive).length;
  const dlSub = dlActCount ? dlActCount + ' indiriliyor…' : (dlCount ? dlCount + ' video · Çevrimdışı' : 'Çevrimdışı izle');
  h.innerHTML = `<div class="v8"><div class="v8t"><div class="v8lg">${logoSvg(50)}<span class="v8bn">OG <b>PLAYER</b></span></div><span class="v8sp"></span>${stText ? `<button class="v8st" data-act="plchoose"><i class="${stOk ? '' : 'bad'}"></i><span>${esc(stText)}</span>${playlists.length > 1 ? ' ▾' : ''}</button>` : ''}<div class="clock"><div id="hclock"></div><div id="hdate"></div></div></div>
  <div class="v8cs">${card('live', 'Canlı TV', 'TÜM KANALLAR', data.live.length, 'kanal', liveSub, true)}${card('movie', 'Filmler', 'FİLMLER', data.movie.length, 'film', movieSub, false)}${card('series', 'Diziler', 'DİZİLER', data.series.length, 'dizi', seriesSub, false)}</div>
  <div class="v8d">${dk('search', 'Ara', 'Kanal, film, dizi', '#3B82F6,#1D4ED8', IC.search)}${dk('fav', 'Favoriler', favs.size + ' öğe', '#FBA31A,#E8590C', IC.fav)}${dk('dl', 'İndirilenler', dlSub, '#14B8A6,#0F766E', IC.dl)}${dk('hist', 'Geçmiş', histN ? histN + ' kayıt' : 'Son izlenenler', '#558df7,#2868d9', IC.hist)}${dk('upd', 'Liste yenile', upd, '#10C98F,#0B8A62', IC.refresh)}${dk('appupd', 'Güncel mi?', 'v' + APP_VER, '#06B6D4,#0284C7', IC.refresh)}${dk('set', 'Ayarlar', 'Oynatıcı, sistem', '#64748B,#334155', IC.set)}${dk('lists', 'Listeler', playlists.length + ' liste', '#F43F5E,#BE123C', IC.list)}</div>
  <div class="v8f">${footHtml()}</div></div>`;
}
function skinHome(h, name) {
  if (S.skin === 'v28') return skinHome28(h, name);
  hItems = []; const now = Date.now(), v13 = S.skin === 'v13';
  const reg = (x, q) => hItems.push([x, q]) - 1;
  const hue = s => { let a = 7; for (const c of String(s)) a = (a * 31 + c.charCodeAt(0)) | 0; return Math.abs(a) % 360; };
  const img = (u, cls) => u ? `<img ${cls ? `class="${cls}" ` : ''}src="${esc(u)}" referrerpolicy="no-referrer" loading="lazy" onerror="this.remove()">` : '';
  const pool = [...data.movie, ...data.series].filter(x => x.l);
  const feat = pool.length ? pool[(Math.floor(now / 864e5) * 7919) % pool.length] : null;
  let hero;
  if (feat) {
    const i = reg(feat), fi = reg(feat), isShow = feat.kind === 'show';
    hero = `<section class="sk-hero"><div class="sk-ht"><div class="sk-eb"><i></i>ÖNE ÇIKAN · ${isShow ? 'DİZİ' : 'FİLM'}</div><h2 class="sk-title">${esc(feat.n)}</h2>
      <div class="sk-meta"><span class="sk-chip">${isShow ? 'DİZİ' : 'FİLM'}</span>${feat.g ? `<span>${esc(feat.g)}</span>` : ''}${favs.has(feat.k) ? '<span style="color:var(--fav)">★ Favorilerinde</span>' : ''}</div>
      <div class="sk-btns"><button class="sk-b pri" data-h="${i}">${svg(IC.play || 'M8 5v14l11-7z')}<span>${isShow ? 'Bölümleri gör' : 'İzle'}</span></button><button class="sk-b" data-hfav="${fi}">${favs.has(feat.k) ? '★ Favoriden çıkar' : '☆ Favori'}</button></div></div>
      <div class="sk-pos">${img(feat.l)}</div></section>`;
  } else hero = `<section class="sk-hero"><div class="sk-ht"><div class="sk-eb"><i></i>HOŞ GELDİN</div><h2 class="sk-title">OG Player</h2><div class="sk-meta"><span>${data.live.length ? nf(data.live.length) + ' canlı kanal' : 'Liste yükleniyor veya boş'}</span></div><div class="sk-btns"><button class="sk-b pri" data-tab="live">${svg(IC.live)}<span>Canlı TV</span></button></div></div></section>`;
  /* canlı kanallar */
  const live = []; const L0 = data.live, seen = new Set();
  const nowProg = x => { const a = epgArr(x); return a && a.find(q => q[0] <= now && q[1] > now); };
  for (let i = 0; i < L0.length && live.length < 14 && i < 4000; i++) if (favs.has(L0[i].k)) { live.push(L0[i]); seen.add(L0[i].k); }
  for (let i = 0; i < L0.length && live.length < 14 && i < 4000; i++) { const x = L0[i]; if (!seen.has(x.k) && nowProg(x)) { live.push(x); seen.add(x.k); } }
  for (let i = 0; i < L0.length && live.length < 14 && i < 4000; i++) { const x = L0[i]; if (!seen.has(x.k) && x.l) { live.push(x); seen.add(x.k); } }
  for (let i = 0; i < L0.length && live.length < 14; i++) { const x = L0[i]; if (!seen.has(x.k)) { live.push(x); seen.add(x.k); } }
  const liveCards = live.map(x => {
    const c = nowProg(x), hu = hue(x.n), pr = c ? Math.min(100, (now - c[0]) / (c[1] - c[0]) * 100) : 0;
    return `<button class="sk-c sk-lc" data-h="${reg(x, L0)}" style="--h:${hu}"><span class="sk-lg">${img(x.l)}<b>${esc((x.n || '?').trim().charAt(0).toUpperCase())}</b></span><span class="sk-lv">CANLI</span><span class="sk-ct"><b>${esc(x.n)}</b><small>${c ? esc(c[2] || '—') + ' · ' + hm(c[0]) + '–' + hm(c[1]) : 'Program bilgisi yok'}</small></span>${c ? `<i style="width:${pr}%"></i>` : ''}</button>`;
  }).join('');
  /* kaldığın yerden */
  const cont = Object.entries(prog).filter(([, v]) => v.kind !== 'live' && v.d && v.t / v.d < .97).sort((a, b) => b[1].ts - a[1].ts).slice(0, 12).map(([k, v]) => ({ k, n: v.n, u: v.u, l: v.l, kind: v.kind, g: 'Devam et', pid: v.pid }));
  const contCards = cont.map(x => { const v = prog[x.k]; return `<button class="sk-c sk-wc" data-h="${reg(x)}" style="--h:${hue(x.n)}">${img(x.l)}<span class="sk-ct"><b>${esc(x.n)}</b><small>${Math.max(1, Math.round((v.d - v.t) / 60))} dk kaldı</small></span><i style="width:${Math.min(100, v.t / v.d * 100)}%"></i></button>`; }).join('');
  /* afiş rafları */
  const posters = (arr, n) => { const out = [], step = Math.max(1, Math.floor(Math.min(arr.length, 3000) / (n * 2))); for (let i = 0; i < arr.length && out.length < n; i += step) if (arr[i].l && arr[i] !== feat) out.push(arr[i]); for (let i = 0; i < arr.length && out.length < n && i < 3000; i++) if (arr[i].l && arr[i] !== feat && !out.includes(arr[i])) out.push(arr[i]); return out; };
  const pc = x => `<button class="sk-c sk-pc" data-h="${reg(x)}" style="--h:${hue(x.n)}"><span class="sk-pi">${img(x.l)}<em>${esc((x.n || '?').trim().charAt(0).toUpperCase())}</em></span><span class="sk-pn">${esc(x.n)}</span></button>`;
  const mv = posters(data.movie, 16), sr = posters(data.series, 16);
  const top10 = v13 ? mv.slice(0, 10).map((x, i) => `<button class="sk-c sk-tc" data-h="${reg(x)}" style="--h:${hue(x.n)}"><b class="sk-no">${i + 1}</b><span class="sk-pi">${img(x.l)}<em>${esc((x.n || '?').trim().charAt(0).toUpperCase())}</em></span></button>`).join('') : '';
  const row = (title, badge, html, more) => html ? `<section class="sk-sec"><h3>${badge ? `<span class="sk-live">● CANLI</span>` : ''}${title}${more ? `<a data-tab="${more}" tabindex="-1">Hepsini gör ›</a>` : ''}</h3><div class="sk-row">${html}</div></section>` : '';
  h.innerHTML = `<div class="hhead"><div class="brand">${logoSvg(54)}<div><div class="bn">OG <b>PLAYER</b></div><button class="bs" data-act="plchoose">${esc(name)} ▾</button></div></div><div class="clock"><div id="hclock"></div><div id="hdate"></div></div></div>` + hero +
    row('Şimdi ekranlarda', true, liveCards, 'live') + row('Kaldığın yerden devam et', false, contCards) + (v13 ? row('Bu hafta ilk 10', false, top10) : '') + row('Filmler', false, mv.map(pc).join(''), 'movie') + row('Diziler', false, sr.map(pc).join(''), 'series') +
    `<div class="hquick">${[['search', 'Ara', IC.search], ['fav', 'Favoriler', IC.fav], ['hist', 'Geçmiş', IC.hist], ['upd', 'Liste yenile', IC.dl], ['appupd', 'Güncel mi?', IC.refresh], ['set', 'Ayarlar', IC.set], ['lists', 'Listeler', IC.list]].map(([q, n, ic]) => `<button class="hq" data-q="${q}">${svg(ic)}<span>${n}</span></button>`).join('')}</div><div class="hfoot">${footHtml()}</div>`;
}

/* ============ otomatik güncelleme (GitHub: 10UR66/og-player → ota/) ============ */
const OTA_BASE = 'https://raw.githubusercontent.com/10UR66/og-player/main/ota/';
const REL_URL = 'https://github.com/10UR66/og-player/releases/latest';
const cmpVer = (a, b) => { a = String(a).split('.'); b = String(b).split('.'); for (let i = 0; i < 3; i++) { const d = (+a[i] || 0) - (+b[i] || 0); if (d) return d; } return 0; };
let otaBusy = false, otaInfo = null;
/* bilgisayarda .exe, telefonda .apk */
const otaDosya = () => { const u = otaInfo && otaInfo.apk; return !u ? REL_URL : /Electron|Windows/i.test(navigator.userAgent) ? u.replace(/\.apk$/, '.exe') : u; };
function runOtaAction(a) {
  const b = $('#otabar');
  if (b) b.hidden = true;
  if (a === 'apply') otaApply();
  else if (a === 'apk' && hasApkInstaller && otaInfo && otaInfo.apk) {
    busy('Yeni sürüm indiriliyor…');
    Capacitor.Plugins.OGNative.installApk({ url: otaInfo.apk }).catch(() => { busy(false); openExternal(REL_URL); });
  } else if (a === 'open') {
    openExternal(otaDosya());
  }
}
function otaBar(kind, j) {
  const b = $('#otabar'); if (!b) return;
  otaInfo = j || null;
  if (kind === 'native') {
    const canAuto = hasApkInstaller && j && j.apk;
    b.innerHTML = canAuto
      ? `<span>Yeni sürüm <b>v${esc(j.ver)}</b> hazır${j.note ? ' · ' + esc(j.note) : ''}</span><button type="button" class="btn" data-ota="apk">Hemen İndir ve Kur</button><button type="button" class="btn sec" data-ota="later">Sonra</button>`
      : `<span>Yeni uygulama sürümü <b>v${esc(j.ver)}</b> çıktı. Kurulum dosyasını indirmen gerekiyor.</span><button type="button" class="btn" data-ota="open">İndir</button><button type="button" class="btn sec" data-ota="later">Sonra</button>`;
  } else {
    b.innerHTML = `<span>Yeni sürüm <b>v${esc(j.ver)}</b> hazır${j.note ? ' · ' + esc(j.note) : ''}</span><button type="button" class="btn" data-ota="apply">Güncelle</button><button type="button" class="btn sec" data-ota="later">Sonra</button>`;
  }
  b.querySelectorAll('[data-ota]').forEach(btn => {
    btn.onclick = ev => { ev.stopPropagation(); runOtaAction(btn.dataset.ota); };
  });
  b.hidden = false;
  setTimeout(() => { const btn = b.querySelector('.btn'); if (btn) btn.focus({ preventScroll: true }); }, 40);
}
async function otaCheck(manual) {
  try {
    const r = await fetch(OTA_BASE + 'version.json?t=' + Date.now(), { cache: 'no-store' });
    if (!r.ok) throw new Error('http ' + r.status);
    const j = await r.json(); LS.set('tvr', j.logo ? 1 : 0);
    if (cmpVer(j.ver, APP_VER) > 0) { otaBar(j.native && cmpVer(j.native, NATIVE_VER) > 0 ? 'native' : 'ota', j); return 'new'; }
    if (manual) toast('Güncel sürümdesin · v' + APP_VER); return 'ok';
  } catch (e) { if (manual) toast('Güncelleme denetlenemedi. İnternet bağlantısını kontrol et.'); return 'err'; }
}
async function otaApply() {
  if (otaBusy) return; otaBusy = true; busy('Güncelleme indiriliyor…');
  try {
    const vj = await (await fetch(OTA_BASE + 'version.json?t=' + Date.now(), { cache: 'no-store' })).json();
    const r = await fetch(OTA_BASE + 'app.html?t=' + Date.now(), { cache: 'no-store' }); if (!r.ok) throw new Error('http ' + r.status);
    const h = await r.text();
    if (h.length < 300000 || !h.includes("const APP_VER = '" + vj.ver + "'")) throw new Error('dosya eksik');
    await idb.set('ota:html', h);
    try { localStorage.removeItem('og.ota.h'); } catch { }
    localStorage.setItem('og.ota.v', vj.ver); localStorage.setItem('og.ota.n', '0');
    busy(false); toast('Güncellendi · yeniden başlatılıyor…', 1500); setTimeout(() => location.reload(), 600);
  } catch (e) { busy(false); try { localStorage.removeItem('og.ota.h'); localStorage.removeItem('og.ota.v'); idb.del('ota:html'); } catch { } toast('Güncelleme yapılamadı: ' + (e.message || e), 5000); }
  otaBusy = false;
}
function openExternal(u) { try { const A = window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.App; if (A && A.openUrl) return A.openUrl({ url: u }); } catch { } window.open(u, '_blank'); }
document.addEventListener('click', e => {
  const db = e.target.closest && e.target.closest('[data-dlb]');
  if (db) { if (db.dataset.dlb === 'open') openDownloads(); else if (db.dataset.dlb === 'can' && db.dataset.k) cancelDownload(db.dataset.k); return; }
  const t = e.target.closest && e.target.closest('[data-ota]'); if (!t) return; const a = t.dataset.ota;
  if (a === 'apply') otaApply();
  else if (a === 'apk' && hasApkInstaller && otaInfo && otaInfo.apk) {
    $('#otabar').hidden = true;
    busy('Yeni sürüm indiriliyor…');
    Capacitor.Plugins.OGNative.installApk({ url: otaInfo.apk }).catch(() => { busy(false); openExternal(REL_URL); });
  } else if (a === 'open') { $('#otabar').hidden = true; openExternal(otaDosya()); }
  else $('#otabar').hidden = true;
});
setTimeout(() => { try { localStorage.setItem('og.ota.n', '0'); if (!window.__ogOta && !localStorage.getItem('og.ota.v')) idb.del('ota:html'); } catch { } }, 5000);
if (S.ota !== 'off') { setTimeout(() => otaCheck(false), 6000); setInterval(() => otaCheck(false), 6 * 3600 * 1000); }
/* ============ çevrimdışı indir & izle (Android + Windows) ============ */
let dlModalOpen = false;
const fmtBytes = b => !b ? '0 MB' : b >= 1073741824 ? (b / 1073741824).toFixed(1).replace('.', ',') + ' GB' : Math.max(1, Math.round(b / 1048576)) + ' MB';
const saveDl = () => LS.set('dl', dlMeta);
/* yarım kalanlar: uygulama kapansa da unutulmaz, kaldığı yerden sürer */
let dlFail = LS.get('dlf', {});
const saveAct = () => LS.set('dlf', Object.assign({}, dlFail, Object.fromEntries(Object.values(dlActive).map(a => [a.k, { ...a, msg: '' }]))));
function resumeDl(k) { const a = dlFail[k]; if (a) startDownload(a); }
function dropFail(k) { delete dlFail[k]; saveAct(); const id = dlId(k); if (window.ogDl) window.ogDl.remove(id); else if (hasNativeFs()) Capacitor.Plugins.OGNative.dlDelete({ id }).catch(() => { }); refreshDlUi(); }
function updateDlBar() {
  const bar = $('#dlbar'); if (!bar) return;
  const list = Object.values(dlActive);
  if (!list.length || (dlModalOpen && !$('#modal').hidden)) { bar.hidden = true; return; }
  const cur = list.find(x => x.status === 'downloading') || list[0];
  const more = list.length > 1 ? ` (+${list.length - 1} sırada)` : '';
  const st = cur.status === 'queued'
    ? 'Sunucuya bağlanıyor / sırada…'
    : cur.status === 'waiting' ? 'Bağlantı koptu, yeniden bağlanıyor…' : (cur.pct >= 0 ? `%${cur.pct} · ${cur.mb} / ${cur.totalMb} MB` : cur.mb ? `${cur.mb} MB indirildi…` : 'Başlıyor…');
  const pct = cur.status === 'queued' ? 4 : (cur.pct >= 0 ? Math.max(3, cur.pct) : 30);
  bar.innerHTML = `<div class="dlm"><div class="dlt">⬇ ${esc(cur.n)}${more}</div><div class="dls">${esc(st)}</div><div class="bar"><i style="width:${pct}%"></i></div></div><button class="btn sec" data-dlb="open">İndirilenler</button><button class="btn bad" data-dlb="can" data-k="${esc(cur.k)}">İptal</button>`;
  bar.hidden = false;
}
function refreshDlUi() {
  updateDlBar();
  if (tab === 'home') renderHome();
  else if (L.grid) paint(true);
  if (dlModalOpen && !$('#modal').hidden) openDownloads();
}
async function syncOfflineDisk() {
  if (!hasOffline) return;
  try {
    const res = window.ogDl ? await window.ogDl.list() : await Capacitor.Plugins.OGNative.dlList();
    if (!res) return;
    dlFreeMb = res.freeMb || 0;
    const disk = res.files || {};
    let changed = false;
    Object.keys(dlMeta).forEach(k => {
      const f = disk[dlId(k)];
      if (f && f.path) {
        if (dlMeta[k].path !== f.path || dlMeta[k].sizeBytes !== f.sizeBytes) {
          dlMeta[k].path = f.path; dlMeta[k].sizeBytes = f.sizeBytes; changed = true;
        }
      } else { delete dlMeta[k]; changed = true; }
    });
    if (changed) saveDl();
  } catch { }
}
function startDownload(item) {
  if (!hasOffline) return toast('Çevrimdışı indirme yalnızca Android ve Windows uygulamasında desteklenir.', 4000);
  if (!item || item.kind === 'live') return toast('Canlı TV kanalları indirilemez; sadece film ve diziler indirilebilir.');
  if (isDl(item.k)) return toast('Bu içerik zaten indirildi · İndirilenler bölümünden izleyebilirsin.');
  if (dlActive[item.k]) return toast('Zaten indirme sırasında.');
  const u = fixHost(item, item.u);
  const ext = extOf(u) || 'mp4';
  if (ext === 'm3u8') return toast('HLS (.m3u8) biçimli içerik indirilemiyor; sadece MP4/MKV dosyalar indirilebilir.', 4500);
  dlActive[item.k] = { k: item.k, n: item.n, l: item.l || '', g: item.g || '', kind: item.kind, sk: item.sk || '', pid: item.pid || '', u: item.u, status: 'queued', pct: 0, mb: 0, totalMb: 0 };
  delete dlFail[item.k]; saveAct();
  const payload = { id: dlId(item.k), url: u, ext, name: shownOf(item).filter(Boolean).slice(0, item.kind === 'series' ? 2 : 1).join(', ') };
  saveAct();
  if (window.ogDl) window.ogDl.start(payload);
  else Capacitor.Plugins.OGNative.dlStart(payload).catch(() => { });
  toast('⬇ İndirme sırasına eklendi: ' + item.n, 3000);
  refreshDlUi();
}
function cancelDownload(k) {
  const id = dlId(k);
  delete dlActive[k]; saveAct();
  if (window.ogDl) window.ogDl.cancel(id);
  else if (hasNativeFs() && Capacitor.Plugins.OGNative.dlCancel) Capacitor.Plugins.OGNative.dlCancel({ id }).catch(() => { });
  toast('İndirme iptal edildi');
  refreshDlUi();
}
function deleteDownload(k) {
  const id = dlId(k);
  delete dlActive[k]; delete dlMeta[k]; saveDl();
  if (window.ogDl) window.ogDl.remove(id);
  else if (hasNativeFs() && Capacitor.Plugins.OGNative.dlDelete) Capacitor.Plugins.OGNative.dlDelete({ id }).catch(() => { });
  syncOfflineDisk().then(refreshDlUi);
  toast('İndirilen dosya silindi');
}
function findDlKeyById(id) {
  return Object.keys(dlActive).find(k => dlId(k) === id) || Object.keys(dlMeta).find(k => dlId(k) === id) || null;
}
function onDlEvent(ev) {
  if (!ev || !ev.id) return;
  const k = findDlKeyById(ev.id); setTimeout(pUi, 0);
  if (ev.type === 'dlProgress' && k && dlActive[k]) {
    Object.assign(dlActive[k], { status: ev.status || 'downloading', pct: ev.pct, mb: ev.mb || 0, totalMb: ev.totalMb || 0 });
    updateDlBar();
    if (dlModalOpen && !$('#modal').hidden) openDownloads();
    const epb = [...document.querySelectorAll('[data-epk]')].find(x => x.dataset.epk === k);
    if (epb) { epb.classList.add('act'); epb.textContent = dlBtnLabel(k); }
    if (L.grid) {
      const idx = view.findIndex(x => x.k === k);
      if (idx >= 0) { const b = $(`#rows [data-dl="${idx}"]`); if (b) { b.classList.add('act'); b.textContent = dlBtnLabel(k); } }
    }
  } else if (ev.type === 'dlDone' && k) {
    const a = dlActive[k] || dlMeta[k] || { k, n: 'İndirilen video', l: '', g: '', kind: 'movie', pid: '' };
    dlMeta[k] = { k: a.k, n: a.n, l: a.l || '', g: a.g || '', kind: a.kind || 'movie', pid: a.pid || '', sk: a.sk || '', u: a.u || '', path: ev.path, sizeBytes: ev.sizeBytes || 0, ts: Date.now() };
    delete dlActive[k]; delete dlFail[k]; saveAct();
    saveDl();
    const epb = [...document.querySelectorAll('[data-epk]')].find(x => x.dataset.epk === k);
    if (epb) { epb.classList.remove('act'); epb.classList.add('ok'); epb.textContent = '✓ Hazır'; }
    syncOfflineDisk().then(refreshDlUi);
    toast('✓ İndirme tamamlandı (Çevrimdışı hazır): ' + dlMeta[k].n, 4500);
  } else if (ev.type === 'dlCanceled' && k) {
    delete dlActive[k]; saveAct();
    const epb = [...document.querySelectorAll('[data-epk]')].find(x => x.dataset.epk === k);
    if (epb) { epb.classList.remove('act', 'ok'); epb.textContent = '⬇ İndir'; }
    refreshDlUi();
  } else if (ev.type === 'dlError' && k) {
    const nm = dlActive[k] ? dlActive[k].n : '';
    if (dlActive[k]) dlFail[k] = { ...dlActive[k], mb: ev.mb || dlActive[k].mb || 0, msg: ev.message || '' };
    delete dlActive[k]; saveAct();
    const epb = [...document.querySelectorAll('[data-epk]')].find(x => x.dataset.epk === k);
    if (epb) { epb.classList.remove('act', 'ok'); epb.textContent = '⬇ İndir'; }
    toast('İndirme durdu' + (nm ? ' (' + nm + ')' : '') + '. ' + (ev.message || '') + '. İnen kısım İndirilenlerde duruyor, oradan sürdürebilirsin.', 9000);
    refreshDlUi();
  }
}
function openDownloads() {
  dlModalOpen = true;
  updateDlBar();
  const acts = Object.values(dlActive);
  const done = Object.values(dlMeta).sort((a, b) => (b.ts || 0) - (a.ts || 0));
  const totalBytes = done.reduce((s, x) => s + (x.sizeBytes || 0), 0);
  const freeTxt = dlFreeMb > 0 ? ` · Boş alan: ${(dlFreeMb / 1024).toFixed(1)} GB` : '';
  const openDirBtn = window.ogDl ? `<button class="btn sec sm" data-dlact="open" style="margin-left:auto">Klasörü aç</button>` : '';
  const actHtml = acts.length ? `<h3>İndiriliyor (${acts.length})</h3>` + acts.map(a => `
    <div class="dli"><div class="meta" style="flex:1;min-width:0">
      <div class="nm">${esc(a.n)}</div>
      <div class="sub">${a.status === 'queued' ? 'Sırada bekliyor…' : (a.pct >= 0 ? `%${a.pct} · ${a.mb} / ${a.totalMb} MB` : a.mb ? `${a.mb} MB indirildi…` : 'Başlıyor…')}</div>
      <div class="bar"><i style="width:${Math.max(4, a.pct || 4)}%"></i></div>
    </div><button class="btn bad sm" data-dlcan="${esc(a.k)}">İptal</button></div>`).join('') : '';
  const doneHtml = done.length ? `<h3>Çevrimdışı Hazır (${done.length})</h3>` + done.map(x => {
    const pr = prog[x.k];
    const bar = pr && pr.d ? `<div class="bar"><i style="width:${Math.min(100, pr.t / pr.d * 100)}%"></i></div>` : '';
    const lg = x.l ? `<img src="${esc(x.l)}" referrerpolicy="no-referrer" onerror="this.remove()">` : '';
    return `<div class="dli" data-dlplay="${esc(x.k)}">
      <div class="lg"><span>${esc((x.n || '?').trim().charAt(0).toUpperCase())}</span>${lg}</div>
      <div class="meta" style="flex:1;min-width:0"><div class="nm">${esc(x.n)}</div><div class="sub">${x.kind === 'series' ? 'Dizi' : 'Film'} · ${fmtBytes(x.sizeBytes)} · Çevrimdışı</div>${bar}</div>
      <button class="btn sm" data-dlplay="${esc(x.k)}">▶ İzle</button>
      <button class="btn bad sm" data-dldel="${esc(x.k)}">Sil</button>
    </div>`;
  }).join('') : (!acts.length ? `<div class="empty" style="padding:28px 10px"><h2>İndirilen video yok</h2><p>Filmler veya Diziler ekranındaki <b>⬇ İndir</b> butonuna basarak internet yokken izleyebilirsin.</p></div>` : '');
  openModal(`<h2>İndirilenler (Çevrimdışı)<button class="ib" data-act="close">${svg(IC.close)}</button></h2>
    <div class="dlsum"><span>Kullanılan: <b>${fmtBytes(totalBytes)}</b>${freeTxt}</span>${openDirBtn}</div>
    ${actHtml}${doneHtml}`);
  $('#sheet').onclick = ev => {
    const can = ev.target.closest('[data-dlcan]'); if (can) { cancelDownload(can.dataset.dlcan); return; }
    const del = ev.target.closest('[data-dldel]'); if (del) { if (confirm('Bu indirilen dosya cihazdan silinsin mi?')) deleteDownload(del.dataset.dldel); return; }
    const pl = ev.target.closest('[data-dlplay]'); if (pl) {
      const it = dlMeta[pl.dataset.dlplay];
      if (it) { dlModalOpen = false; closeModal(); openPlayer({ k: it.k, n: it.n, u: it.path, l: it.l, g: 'Çevrimdışı · ' + (it.g || ''), kind: it.kind || 'movie', pid: '' }, [{ k: it.k, n: it.n, u: it.path, l: it.l, g: 'Çevrimdışı', kind: it.kind || 'movie', pid: '' }], 0); }
      return;
    }
    const act = ev.target.closest('[data-dlact],[data-act]'); if (!act) return;
    if (act.dataset.dlact === 'open' && window.ogDl) window.ogDl.open();
    else if (act.dataset.act === 'close') { dlModalOpen = false; closeModal(); }
  };
}
function findHdTwin(it) {
  if (!it || it.kind !== 'live' || !data.live.length) return null;
  const clean = s => norm(s).replace(/\b(4k|uhd|2160p|hevc|raw|fhd|hd|sd|1080p|720p|h265|vip|yedek)\b/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim();
  const target = clean(it.n);
  if (!target || target.length < 3) return null;
  const cands = data.live.filter(x => x !== it && (!it.pid || x.pid === it.pid) && !/\b(4k|uhd|2160p)\b/i.test(x.n) && clean(x.n) === target);
  if (!cands.length) return null;
  return cands.find(x => /\bfhd\b/i.test(x.n)) || cands.find(x => /\b(hd|1080p)\b/i.test(x.n)) || cands[0];
}
(async function init() {
  applyTheme(); applySkin(); renderNav(); renderPlSel();
  try {
    if (hasNativeFs() && Capacitor.Plugins.OGNative.getProxy) {
      const r = await Capacitor.Plugins.OGNative.getProxy();
      nativeProxy = (r && r.base) || '';
      hasExo = !!(r && r.exo);
      hasApkInstaller = !!(r && r.apkInstaller);
      hasOffline = !!(r && r.offline);
      if (hasExo && (!S._v21 || !S._v24)) {
        S.xfmt = 'ts';
        S.engine = 'auto';
        S.buf = 'high';
        S._v21 = 1;
        S._v24 = 1;
        saveSt();
      }
      if (hasExo && Capacitor.Plugins.OGNative.addListener) {
        Capacitor.Plugins.OGNative.addListener('exoEvent', ev => {
          if (!ev || !ev.type) return;
          if (ev.type === 'dlProgress' || ev.type === 'dlDone' || ev.type === 'dlCanceled' || ev.type === 'dlError') { onDlEvent(ev); return; }
          if (ev.type === 'dlCurrent' && P.item) { startDownload(P.item); return; }
          if (ev.type === 'apkProgress') {
            busy('Güncelleme indiriliyor… ' + (ev.pct >= 0 ? '%' + ev.pct + ' (' + ev.mb + ' / ' + ev.totalMb + ' MB)' : ev.mb + ' MB'));
            return;
          }
          if (ev.type === 'apkDone') { busy(false); toast('İndirildi · kurulum açılıyor…', 4000); return; }
          if (ev.type === 'apkError') { busy(false); toast('Otomatik indirme başarısız: ' + (ev.message || ''), 4500); openExternal(REL_URL); return; }
          if (ev.type === 'hw4kUnsupported' && P.item) {
            const hd = findHdTwin(P.item);
            if (hd) {
              toast('Telefon çipi 4K 50fps desteklemiyor · ' + hd.n + ' açılıyor', 4000);
              loadItem(hd);
              if (!$('#side').hidden) updateSide(hd);
            }
            return;
          }
          if (ev.type === 'ready') { P.playing = true; P.started = true; clearTimeout(P.healT); }
          else if (ev.type === 'progress') { saveExoProgress(ev.pos, ev.dur); }
          else if (ev.type === 'close') { if (ev.dur > 30) saveExoProgress(ev.pos, ev.dur); doClose(); }
          else if (ev.type === 'list') { const it = P.item; closePlayer(); setTimeout(() => showInList(it), 60); }
          else if (ev.type === 'recDone') { const d = new Date(ev.start || Date.now()), k = ev.id; dlMeta[k] = { k, n: ev.title + ', ' + d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' }) + ' ' + hm(d.getTime()), l: ev.logo || '', path: ev.path, sizeBytes: ev.sizeBytes, ts: Date.now(), kind: 'movie', rec: 1, g: 'Kayıt' }; saveDl(); refreshDlUi(); }
          else if (ev.type === 'step') { step(ev.d || 1); }
          else if (ev.type === 'goFull') { goFull(); }
          else if (ev.type === 'aspect' && ev.aspect) { S.aspect = ev.aspect; saveSt(); }
          else if (ev.type === 'xfmt' && ev.xfmt) { S.xfmt = ev.xfmt; saveSt(); toast('Yayın biçimi: ' + ev.xfmt.toUpperCase(), 1500); }
          else if (ev.type === 'fav' && P.item) { toggleFav(P.item); toast(favs.has(P.item.k) ? 'Favorilere eklendi' : 'Favorilerden çıkarıldı', 1600); }
          else if (ev.type === 'ended') {
            if (ev.dur > 30) saveExoProgress(ev.pos, ev.dur);
            if (hasNextEp()) { toast('Sonraki bölüm başlıyor…'); setTimeout(() => step(1), 1200); }
          } else if (ev.type === 'error') {
            if (P.item && P.item.pid && !P.healed) tryHeal(ev.message || 'Yayın açılamadı', false);
          }
        });
      }
    }
  } catch { }
  if (window.ogDl) { hasOffline = true; window.ogDl.onEvent(ev => onDlEvent(ev)); }
  await syncOfflineDisk();
  /* uygulama kapanınca yarım kalanlar */
  setTimeout(() => { for (const k of Object.keys(dlFail)) if (dlMeta[k]) { delete dlFail[k]; } else if (!dlFail[k].msg && !dlActive[k]) startDownload(dlFail[k]); saveAct(); }, 6000);
  for (const p of playlists) { const d = await idb.get('pl:' + p.id); if (d) store[p.id] = d; newMap[p.id] = await idb.get('new:' + p.id) || {}; delete p.fresh; }
  rebuild(); setTab('home');
  if (!playlists.length && !Object.keys(dlMeta).length) showLogin(false);
  for (const p of playlists) { loadEpg(p, false); if (p.type === 'xtream') refreshXtInfo(p); }
  setTimeout(autoUpdate, playlists.some(p => p.nv !== 1) ? 4000 : 12000); setInterval(autoUpdate, 60000);
})();
