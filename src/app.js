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
const S = Object.assign({ theme: 'dark', engine: 'auto', xfmt: 'm3u8', aspect: 'fill', buf: 'high', epgAuto: true, proxy: '', fsOpen: true }, LS.get('st', {}));
if (!S._v12) { S.aspect = 'fill'; S.buf = 'high'; S._v12 = 1; LS.set('st', S); }
const ASPECT_BTN = { fill: 'Tam', cover: 'Doldur', contain: '16:9' };
const ASPECT_TR = { fill: 'Tam ekran (ekranı kapla)', cover: 'Doldur (yakınlaştır)', contain: '16:9 (orijinal oran)' };
let nativeProxy = '';
let playlists = LS.get('pl', []);
let activePid = LS.get('act', 'all');
let favs = new Set(LS.get('fv', []));
let prog = LS.get('pg', {});
let zone = 'ui', li = 0, kbd = false, sideItem = null;
const isWide = () => innerWidth >= 860;
const APP_VER = '1.2.0';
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
async function loadXtream(p) {
  const { host, user, pass } = p.xt; const base = normHost(host);
  const api = a => `${base}/player_api.php?username=${encodeURIComponent(user)}&password=${encodeURIComponent(pass)}${a ? '&action=' + a : ''}`;
  const J = async a => JSON.parse(decode(await netGet(api(a))));
  const info = await J('');
  if (!info.user_info || +info.user_info.auth !== 1) throw new Error('Giriş başarısız: sunucu, kullanıcı adı veya şifre hatalı.');
  const L = a => J(a).catch(() => []);
  const [lc, lsx, vc, vsx, sc, ssx] = await Promise.all([L('get_live_categories'), L('get_live_streams'), L('get_vod_categories'), L('get_vod_streams'), L('get_series_categories'), L('get_series')]);
  const cm = arr => { const m = {}; (arr || []).forEach(c => m[c.category_id] = c.category_name); return m; };
  const lcm = cm(lc), vcm = cm(vc), scm = cm(sc), items = [], shows = [], pid = p.id;
  const eu = encodeURIComponent(user), ep = encodeURIComponent(pass);
  (lsx || []).forEach(x => items.push({ k: pid + ':l' + x.stream_id, n: x.name, l: x.stream_icon || '', g: lcm[x.category_id] || 'Diğer', t: x.epg_channel_id || '', u: `${base}/live/${eu}/${ep}/${x.stream_id}`, xl: 1, kind: 'live', pid }));
  (vsx || []).forEach(x => items.push({ k: pid + ':v' + x.stream_id, n: x.name, l: x.stream_icon || '', g: vcm[x.category_id] || 'Diğer', u: `${base}/movie/${eu}/${ep}/${x.stream_id}.${x.container_extension || 'mp4'}`, kind: 'movie', pid }));
  (ssx || []).forEach(x => shows.push({ kind: 'show', k: pid + ':x' + x.series_id, n: x.name, l: x.cover || '', g: scm[x.category_id] || 'Diğer', pid, x: x.series_id, eps: null }));
  const ui = info.user_info; return { items, shows, uinfo: { exp: +ui.exp_date || 0, status: ui.status || '', max: ui.max_connections || '', act: ui.active_cons || '' }, epg: `${base}/xmltv.php?username=${encodeURIComponent(user)}&password=${encodeURIComponent(pass)}` };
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
async function refreshPlaylist(p, text) {
  let res;
  if (p.type === 'xtream') res = await loadXtream(p);
  else {
    if (text == null) { if (!p.url) throw new Error('Dosyadan eklenen liste yenilenemez; dosyayı yeniden yükle.'); text = decode(await netGet(p.url)); }
    res = parseM3U(text, p.id);
  }
  if (!res.items.length && !res.shows.length) throw new Error('Listede içerik bulunamadı. Bağlantı doğru bir M3U listesi mi?');
  store[p.id] = res; await idb.set('pl:' + p.id, { items: res.items, shows: res.shows });
  p.count = res.items.length + res.shows.length; p.updated = Date.now(); if (res.epg) p.epgAuto = res.epg; if (res.uinfo) p.info = res.uinfo;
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
  await idb.del('pl:' + id); await idb.del('epg:' + id);
  if (activePid === id) { activePid = 'all'; LS.set('act', 'all'); }
  rebuild(); renderPlSel();
}
function rebuild() {
  const d = { live: [], movie: [], series: [] };
  for (const p of playlists) {
    if (activePid !== 'all' && activePid !== p.id) continue;
    const s = store[p.id]; if (!s) continue;
    for (const it of s.items) d[it.kind === 'movie' ? 'movie' : 'live'].push(it);
    for (const sh of s.shows) d.series.push(sh);
  }
  data = d; catCache = {}; cat = '*'; if (tab === 'home') renderHome(); else buildView();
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
    if (cat === '★') list = list.filter(x => favs.has(x.k));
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
    const gap = 12, pad = 14, min = w < 520 ? 104 : 140;
    L.cols = Math.max(2, Math.floor((w - pad * 2 + gap) / (min + gap)));
    L.cardW = (w - pad * 2 - gap * (L.cols - 1)) / L.cols; L.rowH = Math.round(L.cardW * 1.5 + 64);
  } else { L.cols = 1; L.rowH = 68; }
  $('#vs').style.height = Math.ceil(view.length / L.cols) * L.rowH + 'px';
}
function renderNav() {
  const ae = document.activeElement, fk = ae && ae.closest && ae.closest('#rail') ? ae.dataset.tab : null;
  $('#rail').innerHTML = `<div class="logo">${logoSvg(46)}</div>` + TABS.map(([id, nm, ic]) => `<button class="nb ${tab === id ? 'on' : ''}" data-tab="${id}">${svg(ic)}<span>${nm}</span></button>`).join('') +
    `<div class="sp"></div><button class="nb" data-tab="set">${svg(IC.set)}<span>Ayarlar</span></button>`;
  if (fk) { const b = [...$('#rail').querySelectorAll('[data-tab]')].find(x => x.dataset.tab === fk); b && b.focus({ preventScroll: true }); }
  const t = TABS.find(x => x[0] === tab); $('#title').textContent = t ? t[1] : ({ search: 'Arama', hist: 'Geçmiş' }[tab] || '');
}
function renderCats() {
  const c = $('#cats');
  if (NOCAT.includes(tab)) { c.style.display = 'none'; return; } c.style.display = '';
  const kind = tab === 'series' ? 'series' : tab === 'movie' ? 'movie' : 'live';
  const tot = data[tab].length, fc = data[tab].filter(x => favs.has(x.k)).length;
  const cn = contList([kind]).length;
  const B = (id, name, n) => `<button class="cat ${cat === id ? 'on' : ''}" data-cat="${esc(id)}"><b style="font-weight:inherit">${esc(name)}</b><span>${n}</span></button>`;
  let h = B('*', 'Tümü', tot) + B('★', '★ Favoriler', fc);
  if (tab !== 'live') h += B('▶', '▶ Devam et', cn);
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
function cardHtml(x, i) {
  const fv = favs.has(x.k), pr = prog[x.k], w = L.cardW;
  const bar = pr && pr.d ? `<div class="bar"><i style="width:${Math.min(100, pr.t / pr.d * 100)}%"></i></div>` : '';
  const img = x.l ? `<img src="${esc(x.l)}" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">` : '';
  return `<div class="card${zone === 'list' && i === li ? ' fcs' : ''}" data-i="${i}" style="width:${w}px"><div class="poster" style="height:${Math.round(w * 1.5)}px;background:hsl(${hue(x.n || '')} 38% 24%)"><span class="ph">${esc((x.n || '?').trim().charAt(0).toUpperCase())}</span>${img}<button class="fv ${fv ? 'on' : ''}" data-fv="${i}" title="Favori">${svg(IC.fav)}</button>${bar}</div><div class="ct">${esc(x.n)}</div></div>`;
}
function paint(force) {
  const sc = $('#list'), rows = $('#rows');
  if (!playlists.length) { rows.innerHTML = ''; return; }
  if (!view.length) {
    $('#vs').style.height = 'auto'; rows.style.position = 'static'; rows.style.transform = '';
    const msg = tab === 'search' ? ['Ara', 'Kanal, film veya dizi adını yazmaya başla (en az 2 harf).'] : tab === 'hist' ? ['Henüz geçmiş yok', 'İzlemeye başladığın film ve bölümler burada görünür.'] : query ? ['Sonuç yok', 'Başka bir arama dene.'] : tab === 'fav' || cat === '★' ? ['Favori yok', 'Yıldıza dokunarak favori ekleyebilirsin.'] : ['Burada henüz bir şey yok', 'Bu bölümde içerik bulunamadı.'];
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
  const home = t === 'home';
  $('#home').hidden = !home; $('#top').hidden = home; $('#body').hidden = home;
  applyWide();
  $('#qin').placeholder = t === 'search' ? 'Kanal, film veya dizi ara…' : 'Ara…';
  renderNav();
  if (home) { renderHome(); if (kbd) setTimeout(() => { const b = $('.hc.live'); b && b.focus({ preventScroll: true }); }, 30); }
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
function placeMini() {
  const sl = $('#pslot'); if (!P.mini || !sl) return; const r = sl.getBoundingClientRect(), p = $('#player');
  p.style.left = r.left + 'px'; p.style.top = r.top + 'px'; p.style.width = r.width + 'px'; p.style.height = r.height + 'px';
}
function playMini(x) {
  const queue = view.filter(v => v.kind === 'live'); P.queue = queue; P.qi = Math.max(0, queue.indexOf(x)); P.mini = true;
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
  const p = $('#player'); p.classList.remove('mini'); p.style.cssText = ''; document.body.style.overflow = 'hidden';
  try { history.pushState({ p: 1 }, ''); } catch { }
  V.style.objectFit = S.aspect; $('#paspect').textContent = ASPECT_BTN[S.aspect] || 'Tam';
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
function setLi(n) {
  li = Math.max(0, Math.min(view.length - 1, n)); ensureVisible(); paint(true);
  const x = view[li];
  if (x && x.kind === 'live' && tab === 'live' && isWide()) {
    updateSide(x); clearTimeout(P.dw);
    P.dw = setTimeout(() => { if (zone === 'list' && view[li] === x && !(P.mini && P.item && P.item.k === x.k)) playMini(x); paint(true); }, 900);
  }
}
function enterList() {
  if (!view.length) return; zone = 'list'; const ae = document.activeElement; if (ae && ae !== document.body && ae.blur) ae.blur();
  li = Math.min(li, view.length - 1); ensureVisible(); paint(true);
  const x = view[li]; if (x && x.kind === 'live' && tab === 'live' && isWide()) updateSide(x);
}
function focusCat() { zone = 'ui'; const b = $('#cats .cat.on') || $('#cats .cat'); if (b) b.focus(); paint(true); }
function activateIdx(i) {
  const x = view[i]; if (!x) return; li = i;
  if (x.kind === 'live' && tab === 'live' && isWide()) activateLive(x, true); else openEntry(x);
}
function toggleFav(x) {
  favs.has(x.k) ? favs.delete(x.k) : favs.add(x.k); LS.set('fv', [...favs]);
  if (tab === 'fav' || cat === '★') buildView(); else { renderCats(); paint(true); }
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
  const ae = document.activeElement, fk = ae && ae.closest && ae.closest('#home') ? (ae.dataset.tab || ae.dataset.q) : null;
  h.innerHTML = `<div class="hhead"><div class="brand">${logoSvg(54)}<div><div class="bn">OG <b>PLAYER</b></div><button class="bs" data-act="plchoose">${esc(name)} ▾</button></div></div><div class="clock"><div id="hclock"></div><div id="hdate"></div></div></div>
  <div class="hcards">${card('live', 'CANLI TV', data.live.length, 'kanal', IC.live, data.live, 'tvs')}${card('movie', 'FİLMLER', data.movie.length, 'film', IC.movie, data.movie, 'pos')}${card('series', 'DİZİLER', data.series.length, 'dizi', IC.series, data.series, 'pos')}</div>
  <div class="hquick">${[['search', 'Ara', IC.search], ['fav', 'Favoriler', IC.fav], ['hist', 'Geçmiş', IC.hist], ['upd', 'Güncelle', IC.dl], ['set', 'Ayarlar', IC.set], ['lists', 'Listeler', IC.list]].map(([q, n, ic]) => `<button class="hq" data-q="${q}">${svg(ic)}<span>${n}</span></button>`).join('')}</div>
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
  const t = e.target.closest('[data-tab],[data-q],[data-act]'); if (!t) return;
  if (t.dataset.tab) return setTab(t.dataset.tab);
  if (t.dataset.act === 'plchoose') return openPlChooser();
  const q = t.dataset.q;
  if (q === 'search' || q === 'fav' || q === 'hist') setTab(q);
  else if (q === 'set') openSettings(); else if (q === 'lists') openLists(); else if (q === 'upd') updateAll();
}
function openPlChooser() {
  openModal(`<h2>Liste seç<button class="ib" data-act="close">${svg(IC.close)}</button></h2>` + [['all', 'Tüm listeler'], ...playlists.map(p => [p.id, p.name])].map(([id, n]) => `<button class="pli" data-pl="${id}" style="width:100%;text-align:left;color:inherit"><div class="meta"><div class="nm">${esc(n)}</div></div>${activePid === id ? '<b style="color:var(--ac)">✓</b>' : ''}</button>`).join(''));
  $('#sheet').onclick = ev => {
    const t = ev.target.closest('[data-pl],[data-act]'); if (!t) return;
    if (t.dataset.act === 'close') return closeModal();
    activePid = t.dataset.pl; LS.set('act', activePid); renderPlSel(); rebuild(); closeModal();
  };
}
async function updateAll() {
  const ups = playlists.filter(p => p.type === 'xtream' || p.url); if (!ups.length) return toast('Yenilenebilir liste yok');
  busy('Listeler güncelleniyor…');
  try { for (const p of ups) await refreshPlaylist(p); rebuild(); await Promise.all(ups.map(p => loadEpg(p, true))); toast('Listeler güncellendi'); }
  catch (e) { toast(e.message, 6000); } finally { busy(false); }
}
async function refreshXtInfo(p) {
  try {
    const { host, user, pass } = p.xt, base = normHost(host);
    const j = JSON.parse(decode(await netGet(`${base}/player_api.php?username=${encodeURIComponent(user)}&password=${encodeURIComponent(pass)}`)));
    if (j.user_info) { const ui = j.user_info; p.info = { exp: +ui.exp_date || 0, status: ui.status || '', max: ui.max_connections || '', act: ui.active_cons || '' }; savePl(); renderHome(); }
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
    ${list.map((e, i) => { const pr = prog[e.k]; return `<div class="erow" data-ep="${i}"><div class="n">${e.e || i + 1}</div><div class="meta" style="flex:1;min-width:0"><div class="nm">${esc(e.n)}</div>${pr && pr.d ? `<div class="bar"><i style="width:${Math.min(100, pr.t / pr.d * 100)}%"></i></div>` : ''}</div>${svg(IC.play)}</div>`; }).join('')}`;
    $('#sheet').onclick = ev => {
      const t = ev.target.closest('[data-season],[data-ep],[data-act]'); if (!t) return;
      if (t.dataset.season) { cs = +t.dataset.season; LS.set('ss:' + sh.k, cs); draw(); }
      else if (t.dataset.ep != null) { const l = eps.filter(e => e.s === cs), idx = +t.dataset.ep; closeModal(); openPlayer(l[idx], l, idx); }
      else if (t.dataset.act === 'close') closeModal();
      else if (t.dataset.act === 'sfav') { toggleFav(sh); draw(); }
    };
  };
  draw();
}

/* ============ pencereler ============ */
function openModal(html) { $('#sheet').innerHTML = html; $('#sheet').onclick = null; $('#sheet').onchange = null; $('#modal').hidden = false; }
function closeModal() { $('#modal').hidden = true; $('#sheet').innerHTML = ''; }
function openLists() {
  openModal(`<h2>Listelerim<button class="ib" data-act="close">${svg(IC.close)}</button></h2>
  ${playlists.length ? playlists.map(p => `<div class="pli"><div class="meta"><div class="nm">${esc(p.name)}</div><div class="sub">${p.type === 'xtream' ? 'Xtream' : p.url ? 'M3U bağlantısı' : 'M3U dosyası'} · ${nf(p.count)} içerik · ${p.updated ? new Date(p.updated).toLocaleString('tr-TR') : '—'}</div></div><div class="acts"><button class="btn sec sm" data-rf="${p.id}">Yenile</button><button class="btn bad sm" data-rm="${p.id}">Sil</button></div></div>`).join('') : '<div class="sub">Henüz liste yok.</div>'}
  <button class="btn" data-act="addnew" style="width:100%;margin-top:10px">＋ Yeni liste ekle</button>`);
  $('#sheet').onclick = ev => {
    const t = ev.target.closest('button'); if (!t) return;
    if (t.dataset.rf) { const p = playlists.find(x => x.id === t.dataset.rf); busy('Liste yenileniyor…'); refreshPlaylist(p).then(() => { rebuild(); toast('Liste yenilendi'); loadEpg(p, true); openLists(); }).catch(e => toast(e.message, 6000)).finally(() => busy(false)); return; }
    if (t.dataset.rm) { if (confirm('Bu liste silinsin mi?')) removePlaylist(t.dataset.rm).then(() => { if (!playlists.length) { closeModal(); showLogin(false); } else openLists(); }); return; }
    if (t.dataset.act === 'close') closeModal(); else if (t.dataset.act === 'addnew') { closeModal(); showLogin(true); }
  };
}
function openSettings() {
  const sel = (id, v, opts) => `<select id="${id}">${opts.map(([k, n]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${n}</option>`).join('')}</select>`;
  openModal(`<h2>Ayarlar<button class="ib" data-act="close">${svg(IC.close)}</button></h2>
  <button class="btn sec" data-act="lists" style="width:100%">Listelerimi yönet (${playlists.length})</button>
  <h3>Görünüm ve oynatıcı</h3>
  <div class="fld"><label>Tema</label>${sel('s_theme', S.theme, [['dark', 'Koyu'], ['light', 'Açık'], ['auto', 'Sistemi izle']])}</div>
  <div class="fld"><label>Oynatıcı motoru</label>${sel('s_engine', S.engine, [['auto', 'Otomatik (önerilen)'], ['hls', 'hls.js (kalite/ses seçimi)'], ['native', 'Yerel oynatıcı'], ['mpegts', 'MPEG-TS (.ts yayınlar)']])}</div>
  <div class="fld"><label>Tampon süresi (donma önleyici)</label>${sel('s_buf', S.buf, [['high', 'Yüksek — Donma önleyici (önerilen)'], ['norm', 'Normal'], ['low', 'Düşük gecikme']])}</div>
  <div class="fld"><label>Xtream canlı yayın biçimi</label>${sel('s_xfmt', S.xfmt, [['m3u8', 'm3u8 (HLS)'], ['ts', 'ts (MPEG-TS)']])}</div>
  <div class="fld"><label>Varsayılan görüntü oranı</label>${sel('s_aspect', S.aspect, [['fill', 'Tam ekran (ekranı kapla)'], ['cover', 'Doldur (orantılı kırp)'], ['contain', '16:9 (sığdır)']])}</div>
  <div class="fld"><label>Oynatıcıyı tam ekran aç</label>${sel('s_fs', S.fsOpen ? '1' : '0', [['1', 'Evet'], ['0', 'Hayır']])}</div>
  <div class="fld"><label>Program rehberini otomatik güncelle</label>${sel('s_epg', S.epgAuto ? '1' : '0', [['1', 'Evet'], ['0', 'Hayır']])}</div>
  <div class="fld"><label>CORS vekili (yalnızca tarayıcıda, isteğe bağlı)</label><input id="s_proxy" value="${esc(S.proxy)}" placeholder="https://vekil.ornek.com/?url="></div>
  <h3>Veri</h3>
  <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn sec" data-act="clrprog">İzleme geçmişini temizle</button><button class="btn sec" data-act="epgnow">Rehberi şimdi güncelle</button></div>
  <p class="sub" style="white-space:normal;margin-top:18px">OG Player bir oynatıcıdır; içerik sağlamaz. Yalnızca izleme hakkına sahip olduğun listeleri ekle.</p>`);
  $('#sheet').onclick = ev => {
    const t = ev.target.closest('button'); if (!t) return; const a = t.dataset.act;
    if (a === 'close') closeModal();
    else if (a === 'lists') openLists();
    else if (a === 'clrprog') { if (confirm('İzleme geçmişi silinsin mi?')) { prog = {}; LS.set('pg', prog); if (tab !== 'home') buildView(); toast('Temizlendi'); } }
    else if (a === 'epgnow') { busy('Rehber güncelleniyor…'); Promise.all(playlists.map(p => loadEpg(p, true))).then(() => toast('Rehber güncellendi')).finally(() => busy(false)); }
  };
  $('#sheet').onchange = ev => {
    const id = ev.target.id; if (!id || !id.startsWith('s_')) return;
    S.theme = $('#s_theme').value; S.engine = $('#s_engine').value; S.buf = $('#s_buf').value; S.xfmt = $('#s_xfmt').value; S.aspect = $('#s_aspect').value;
    S.fsOpen = $('#s_fs').value === '1'; S.epgAuto = $('#s_epg').value === '1'; S.proxy = $('#s_proxy').value.trim(); saveSt(); applyTheme();
  };
}

/* ---- giriş / liste ekleme ekranı ---- */
let lmode = 'xt', lfile = null;
const fl = (id, ic, ph, type = 'text') => `<label class="fl">${svg(ic)}<input id="${id}" type="${type}" placeholder="${ph}" autocomplete="off" autocapitalize="off" spellcheck="false"></label>`;
function loginFields() {
  let h = fl('l_name', IC.label, 'Liste adı');
  if (lmode === 'xt') h += fl('l_user', IC.person, 'Kullanıcı adı') + `<label class="fl">${svg(IC.lock)}<input id="l_pass" type="password" placeholder="Şifre" autocomplete="off"><button type="button" class="eye" data-w="eye">${svg(IC.eye)}</button></label>` + fl('l_host', IC.dns, 'Sunucu adresi  (http://adres.com:8080)', 'url');
  else if (lmode === 'url') h += fl('l_url', IC.link, 'M3U bağlantısı  (http://…/liste.m3u)', 'url');
  else h += `<label class="fl file">${svg(IC.file)}<span id="l_fn">${lfile ? esc(lfile.name) : 'M3U dosyası seç…'}</span><input id="l_f" type="file" accept=".m3u,.m3u8,.txt" hidden></label>`;
  h += `<details class="adv"><summary>Gelişmiş</summary>${fl('l_epg', IC.list, 'Program rehberi (XMLTV) adresi — isteğe bağlı', 'url')}</details>`;
  return h;
}
function showLogin(canClose) {
  lmode = 'xt'; lfile = null; const w = $('#welcome'); w.hidden = false;
  w.innerHTML = `<div class="wwrap"><div class="wbrand">${logoSvg(112)}<div class="wname">OG <b>PLAYER</b></div><div class="wsub">Size ait TV oynatıcısı</div></div>
  <div class="wcard">${canClose ? `<button class="ib wclose" data-w="close">${svg(IC.close)}</button>` : ''}
  <h2>${canClose ? 'Yeni liste ekle' : 'Hesabınıza giriş yapın'}</h2><p>${canClose ? 'Eklemek istediğin liste türünü seç.' : 'Size verilen bilgilerle giriş yapın veya bir M3U listesi ekleyin.'}</p>
  <div class="seg" id="lseg"><button data-w="m:xt" class="on">Xtream</button><button data-w="m:url">M3U</button><button data-w="m:file">Dosya</button></div>
  <div id="lfields">${loginFields()}</div>
  <button class="btn wbtn" id="l_go" data-w="go" disabled>Giriş yap</button>
  ${canClose ? '' : '<button class="lnk" data-w="demo">Demo listeyi dene</button>'}</div></div>`;
}
function hideLogin() { const w = $('#welcome'); w.hidden = true; w.innerHTML = ''; }
const lv = id => ($('#' + id) ? $('#' + id).value : '').trim();
function loginValid() {
  let ok;
  if (lmode === 'xt') ok = lv('l_user') && $('#l_pass').value && lv('l_host');
  else if (lmode === 'url') ok = /^https?:\/\//i.test(lv('l_url'));
  else ok = !!lfile;
  $('#l_go').disabled = !ok;
}
async function loginGo() {
  const name = lv('l_name'), epg = lv('l_epg');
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
const P = { mini: false, returnMini: false, fs: false, dw: 0, item: null, queue: [], qi: 0, hls: null, mp: null, order: [], ei: 0, live: false, playing: false, wd: 0, idle: 0, sleep: 0, sleepT: 0, lastSave: 0, wl: null, netRetry: 0, mediaRetry: 0, retryT: 0, started: false };
const urlOf = it => it.xl ? it.u + '.' + S.xfmt : it.u;
const extOf = u => { const m = /\.(m3u8|ts|mp4|mkv|avi|mov|webm|m4v|flv)(?:\?|#|$)/i.exec(u.split('?')[0] + (u.includes('?') ? '?' : '')); return m ? m[1].toLowerCase() : ''; };
const hasNativeFs = () => !!(window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.OGNative);
function openPlayer(item, queue, qi) {
  P.mini = false; P.returnMini = false; $('#player').classList.remove('mini'); $('#player').style.cssText = '';
  P.queue = queue && queue.length ? queue : [item]; P.qi = Math.max(0, qi);
  if ($('#player').hidden) { try { history.pushState({ p: 1 }, ''); } catch { } }
  $('#player').hidden = false; document.body.style.overflow = 'hidden';
  if (S.fsOpen && (hasNativeFs() || matchMedia('(pointer:coarse)').matches)) enterFs();
  V.style.objectFit = S.aspect; $('#paspect').textContent = ASPECT_BTN[S.aspect] || 'Tam';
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
  stopEngine(); saveProgress(true);
  P.item = item; P.live = item.kind === 'live'; P.playing = false; P.started = false; P.netRetry = 0; P.mediaRetry = 0;
  $('#ptitle').textContent = item.n; hideErr(); buf(true);
  $('#pseekrow').hidden = P.live; $('#plive').hidden = !P.live; $('#pm10').style.visibility = $('#pp10').style.visibility = P.live ? 'hidden' : '';
  const multi = P.queue.length > 1; $('#pprev').style.visibility = $('#pnext').style.visibility = multi ? '' : 'hidden';
  updSub(); setMediaSession();
  const url = urlOf(item), ext = extOf(url), pref = S.engine;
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
}
function stopEngine() {
  clearTimeout(P.wd); clearTimeout(P.retryT);
  if (P.hls) { try { P.hls.destroy(); } catch { } P.hls = null; }
  if (P.mp) { try { P.mp.pause(); P.mp.unload(); P.mp.detachMediaElement(); P.mp.destroy(); } catch { } P.mp = null; }
  try { V.pause(); V.removeAttribute('src'); V.load(); } catch { }
}
function failover(reason) {
  clearTimeout(P.wd); clearTimeout(P.retryT);
  if (P.hls) { try { P.hls.destroy(); } catch { } P.hls = null; }
  if (P.mp) { try { P.mp.pause(); P.mp.unload(); P.mp.detachMediaElement(); P.mp.destroy(); } catch { } P.mp = null; }
  P.ei++;
  if (P.ei >= P.order.length) { buf(false); return showErr(reason || 'Yayın açılamadı. Bağlantı kapalı olabilir ya da biçim desteklenmiyor.'); }
  const eng = P.order[P.ei], rawUrl = urlOf(P.item); P.engine = eng;
  const streamUrl = (eng !== 'native' && nativeProxy && /^https?:\/\//i.test(rawUrl)) ? (nativeProxy + encodeURIComponent(rawUrl)) : rawUrl;
  P.wd = setTimeout(() => { if (!P.playing) failover('Yayın zamanında başlamadı'); }, 25000);
  try {
    if (eng === 'native') { V.src = rawUrl; V.play().catch(() => { }); }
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
        maxBufferHole: 0.8,
        highBufferWatchdogPeriod: 3,
        nudgeOffset: 0.2,
        nudgeMaxRetry: 10,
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
      mp.on(mpegts.Events.ERROR, () => failover());
      mp.attachMediaElement(V); mp.load(); const pp = mp.play(); if (pp && pp.catch) pp.catch(() => { });
    }
  } catch (e) { failover(String(e.message || e)); }
}
function resume() {
  if (P.live) return; const pr = prog[P.item.k];
  if (pr && pr.d && pr.t > 10 && pr.t / pr.d < 0.95) { const go = () => { try { V.currentTime = pr.t; } catch { } }; V.readyState >= 1 ? go() : V.addEventListener('loadedmetadata', go, { once: true }); }
}
function buf(on) { $('#pbuf').hidden = !on; }
function showErr(m) { const e = $('#perr'); e.hidden = false; e.innerHTML = `<div style="font-weight:700;margin-bottom:6px">Oynatılamadı</div><div style="opacity:.85;margin-bottom:14px">${esc(m)}</div><div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap"><button class="btn" data-pe="retry">Tekrar dene</button><button class="btn sec" data-pe="eng">Motoru değiştir</button></div>`; showUi(); }
function hideErr() { $('#perr').hidden = true; }
function updSub() {
  const it = P.item, nn = it.kind === 'live' ? nowNext(it) : null;
  $('#psub').textContent = nn ? `${hm(nn.cur[0])}–${hm(nn.cur[1])}  ${nn.cur[2]}` + (nn.next ? `  ›  ${nn.next[2]}` : '') : (it.g || '');
}
function saveProgress(force) {
  const it = P.item; if (!it || P.live || !isFinite(V.duration) || V.duration < 30) return;
  const now = Date.now(); if (!force && now - P.lastSave < 5000) return; P.lastSave = now;
  if (V.currentTime < 5 && !prog[it.k]) return;
  prog[it.k] = { t: V.currentTime, d: V.duration, ts: now, n: it.n, u: it.u, l: it.l || '', kind: it.kind, pid: it.pid };
  const ks = Object.keys(prog); if (ks.length > 600) ks.sort((a, b) => prog[a].ts - prog[b].ts).slice(0, ks.length - 500).forEach(k => delete prog[k]);
  LS.set('pg', prog);
}
function step(d) {
  if (P.queue.length < 2) return; const n = P.qi + d; if (n < 0 || n >= P.queue.length) { if (d > 0 && P.live) P.qi = -1; else return; }
  P.qi = (P.qi + d + P.queue.length) % P.queue.length; loadItem(P.queue[P.qi]);
  const x = P.item, i = view.indexOf(x); if (i >= 0 && tab === 'live') li = i; if (!$('#side').hidden) updateSide(x);
}
function closePlayer() { if (history.state && history.state.p) history.back(); else doClose(); }
function doClose() {
  saveProgress(true); clearTimeout(P.sleepT); P.sleep = 0; $('#pmenu').hidden = true; document.body.style.overflow = '';
  try { P.wl && P.wl.release(); const K = window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.KeepAwake; if (K) K.allowSleep(); } catch { } P.wl = null; exitFs();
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
V.addEventListener('ended', () => { saveProgress(true); if (P.item && P.item.kind === 'series' && P.qi < P.queue.length - 1) { toast('Sonraki bölüm başlıyor…'); setTimeout(() => step(1), 1200); } });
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
$('#paspect').onclick = () => { const o = ['fill', 'cover', 'contain']; S.aspect = o[(o.indexOf(S.aspect) + 1) % 3]; V.style.objectFit = S.aspect; $('#paspect').textContent = ASPECT_BTN[S.aspect]; saveSt(); toast(ASPECT_TR[S.aspect], 1400); };
$('#psleep').onclick = () => openPMenu('sleep'); $('#pgear').onclick = () => openPMenu();
let lastTap = 0;
$('#player').addEventListener('click', e => {
  if (P.mini) { if (!e.target.closest('#perr')) goFull(); return; }
  if (e.target.closest('#pmenu,#perr')) return;
  if (e.target.closest('.pb,#pseek,#pvol')) { if (!$('#player').hidden && !P.mini) showUi(); return; }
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
function openPMenu(only) {
  const m = $('#pmenu'); let h = '';
  const ch = (g, id, name, on) => `<button class="chip ${on ? 'on' : ''}" data-g="${g}" data-v="${id}">${esc(name)}</button>`;
  if (!only) {
    if (P.hls && P.hls.levels.length > 1) h += `<h4>Kalite</h4><div class="chips">${ch('q', -1, 'Otomatik', P.hls.autoLevelEnabled)}${P.hls.levels.map((l, i) => ({ l, i })).sort((a, b) => b.l.height - a.l.height).map(({ l, i }) => ch('q', i, (l.height ? l.height + 'p' : Math.round(l.bitrate / 1000) + ' kb'), !P.hls.autoLevelEnabled && P.hls.currentLevel === i)).join('')}</div>`;
    if (P.hls && P.hls.audioTracks.length > 1) h += `<h4>Ses</h4><div class="chips">${P.hls.audioTracks.map((t, i) => ch('a', i, t.name || t.lang || 'Ses ' + (i + 1), P.hls.audioTrack === i)).join('')}</div>`;
    const subs = P.hls ? P.hls.subtitleTracks : [...V.textTracks].filter(t => t.kind === 'subtitles' || t.kind === 'captions');
    if (subs.length) h += `<h4>Altyazı</h4><div class="chips">${ch('s', -1, 'Kapalı', P.hls ? P.hls.subtitleTrack === -1 : subs.every(t => t.mode !== 'showing'))}${subs.map((t, i) => ch('s', i, t.name || t.label || t.lang || 'Altyazı ' + (i + 1), P.hls ? P.hls.subtitleTrack === i : t.mode === 'showing')).join('')}</div>`;
    if (!P.live) h += `<h4>Hız</h4><div class="chips">${[0.5, 0.75, 1, 1.25, 1.5, 2].map(r => ch('r', r, r + '×', V.playbackRate === r)).join('')}</div>`;
    h += `<h4>Görüntü Oranı</h4><div class="chips">${[['fill', 'Tam ekran'], ['cover', 'Doldur'], ['contain', '16:9']].map(([k, n]) => ch('ar', k, n, S.aspect === k)).join('')}</div>`;
    h += `<h4>Tampon (Donma Önleyici)</h4><div class="chips">${[['high', 'Yüksek (Donma önleyici)'], ['norm', 'Normal'], ['low', 'Düşük gecikme']].map(([k, n]) => ch('b', k, n, S.buf === k)).join('')}</div>`;
    if (P.item && P.item.xl) h += `<h4>Xtream Yayın Biçimi</h4><div class="chips">${[['m3u8', 'HLS (.m3u8)'], ['ts', 'MPEG-TS (.ts)']].map(([k, n]) => ch('xf', k, n, S.xfmt === k)).join('')}</div>`;
    h += `<h4>Motor</h4><div class="chips">${[['auto', 'Otomatik'], ['hls', 'hls.js'], ['native', 'Yerel'], ['mpegts', 'MPEG-TS']].map(([k, n]) => ch('e', k, n, S.engine === k)).join('')}</div>`;
  }
  h += `<h4>Uyku zamanlayıcı ${P.sleep ? '· ' + hm(P.sleep) + ' ’te kapanır' : ''}</h4><div class="chips">${[[0, 'Kapalı'], [15, '15 dk'], [30, '30 dk'], [45, '45 dk'], [60, '1 sa'], [90, '1,5 sa'], [120, '2 sa']].map(([k, n]) => ch('z', k, n, (k === 0 && !P.sleep))).join('')}</div>`;
  const ae = document.activeElement, fk = ae && ae.closest && ae.closest('#pmenu') ? ae.dataset.g + '|' + ae.dataset.v : null;
  m.innerHTML = h; m.hidden = false; clearTimeout(P.idle);
  const cs = [...m.querySelectorAll('.chip')]; const tgt = (fk && cs.find(c => c.dataset.g + '|' + c.dataset.v === fk)) || (kbd && (m.querySelector('.chip.on') || cs[0]));
  if (tgt) tgt.focus({ preventScroll: true });
}
$('#pmenu').addEventListener('click', e => {
  const b = e.target.closest('[data-g]'); if (!b) return; const g = b.dataset.g, v = b.dataset.v;
  if (g === 'q') P.hls.currentLevel = +v;
  else if (g === 'a') P.hls.audioTrack = +v;
  else if (g === 's') { if (P.hls) { P.hls.subtitleDisplay = +v >= 0; P.hls.subtitleTrack = +v; } else { const subs = [...V.textTracks].filter(t => t.kind === 'subtitles' || t.kind === 'captions'); subs.forEach((t, i) => t.mode = i === +v ? 'showing' : 'disabled'); } }
  else if (g === 'r') V.playbackRate = +v;
  else if (g === 'ar') { S.aspect = v; V.style.objectFit = v; $('#paspect').textContent = ASPECT_BTN[v]; saveSt(); }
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
  if (!$('#welcome').hidden) { if (playlists.length) { hideLogin(); return true; } return false; }
  if (!$('#modal').hidden) { closeModal(); return true; }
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
  else if (k === 'ArrowRight') { if (L.grid && li % cols < cols - 1 && li + 1 < n) ni = li + 1; }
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
  if (tab === 'home') {
    if (ARROWS.includes(k)) {
      if (!el || el === document.body) { const b = $('.hc.live'); if (b) { e.preventDefault(); b.focus(); } return; }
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
document.addEventListener('keydown', e => {
  kbd = true;
  if (!$('#player').hidden && !P.mini) return playerKey(e);
  const k = e.key;
  if (!$('#welcome').hidden) { if (ARROWS.includes(k)) navKey(e, [$('#welcome')]); else if (k === 'Escape') handleBack(); return; }
  if (!$('#modal').hidden) { if (k === 'Escape') closeModal(); else if (ARROWS.includes(k)) navKey(e, [$('#sheet')]); return; }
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

(async function init() {
  applyTheme(); renderNav(); renderPlSel();
  try { if (hasNativeFs() && Capacitor.Plugins.OGNative.getProxy) { const r = await Capacitor.Plugins.OGNative.getProxy(); nativeProxy = (r && r.base) || ''; } } catch { }
  for (const p of playlists) { const d = await idb.get('pl:' + p.id); if (d) store[p.id] = d; }
  rebuild(); setTab('home');
  if (!playlists.length) showLogin(false);
  for (const p of playlists) { loadEpg(p, false); if (p.type === 'xtream') refreshXtInfo(p); }
})();
