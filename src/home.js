
/* ============ Ana ekran, menü ışığı ve İndirilenler (yalnızca Windows, v3.2.0) ============ */
if (window.OG_PC !== 0) (() => {
  { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700&display=swap'; document.head.appendChild(l); }
  const $$ = (s, r = document) => [...r.querySelectorAll(s)], still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const narrow = () => innerWidth < 761 && innerHeight > innerWidth;
  let lid = 0;
  const LOGO = () => { const i = 'vlg' + (++lid); return `<svg viewBox="0 0 372 100" aria-label="OG Player"><defs><linearGradient id="${i}" gradientUnits="userSpaceOnUse" x1="5" y1="5" x2="185" y2="95"><stop offset="0" stop-color="#ffa03d"/><stop offset="1" stop-color="#ff2f5b"/></linearGradient></defs><g fill="none" stroke="url(#${i})" stroke-width="16"><circle cx="50" cy="50" r="36"/><path d="M168 24.5A36 36 0 1 0 179 52H147"/></g><path d="M43 37 65 50 43 63Z" fill="#fff" stroke="#fff" stroke-width="5" stroke-linejoin="round"/><text x="202" y="69" font-family="Outfit,sans-serif" font-size="56" font-weight="500" letter-spacing="-1" fill="currentColor">player</text></svg>`; };
  const hidden = x => window.pcHidden ? pcHidden(x) : false;
  const ADULT = /xxx|adult|\+\s?18|18\s?\+|yeti[sş]kin|erot|porn/i, clean18 = x => !ADULT.test((x.g || '') + ' ' + x.n);
  const ok = x => clean18(x) && !hidden(x);
  /* adlardaki kaynak ve kalite eklerini ekranda gösterme */
  const nice = n => { let s = String(n || '').replace(/^\s*(?:\[?[A-Z]{2,3}\]?|4K)\s*[:|]\s*/, '').replace(/\s*[([|-]*\s*\b(4k|uhd|full\s?hd|fhd|hd|raw|hevc|1080p|2160p|720p)\b\s*[)\]]?\s*$/i, '').replace(/\s*[-–]\s*((?:19|20)\d\d)\s*$/, '').replace(/\s*\((?:19|20)\d\d\)\s*$/, '').trim(); return s || String(n || ''); };
  const hueOf = n => { let h = 7; for (const c of String(n)) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };

  /* ---------- menü ışığı ---------- */
  function lampIn(el, home) {
    const l = document.createElement('span'); l.className = 'vlamp'; el.prepend(l);
    const to = b => { if (!b || !b.offsetWidth) return; l.hidden = false; l.style.width = b.offsetWidth + 'px'; l.style.transform = `translateX(${b.offsetLeft}px)`; $$('button', el).forEach(x => x.classList.toggle('at', x === b)); el._x = [l.style.width, l.style.transform]; };
    el.addEventListener('pointerover', e => to(e.target.closest('button'))); el.addEventListener('focusin', e => to(e.target.closest('button'))); el.addEventListener('pointerleave', () => to(home()));
    new ResizeObserver(() => { const f = el.contains(document.activeElement) ? document.activeElement : home(); to(f); }).observe(el);
    return { to, l };
  }

  /* ---------- ana ekran: arkada seçilenin büyük resmi, önde kavisli kart dizisi ---------- */
  const TABK = ['live', 'movie', 'series'], TNAME = ['Canlı TV', 'Filmler', 'Diziler'], TALL = ['Tüm kanallar', 'Tüm filmler', 'Tüm diziler'];
  let root = null, sig = '', hc = 0, at = [0, 0, 0], rows = [[], [], []], cur = null, bg = { v: null, h: null, t: 0, w: 0 }, bdT = 0, token = 0;
  const now_ = () => rows[hc][at[hc]];
  const homeOn = () => root && root.isConnected && tab === 'home' && !P.exoActive && !$('#home').hidden && $('#player').hidden && $('#pcd').hidden && $('#pcs').hidden && dl.hidden && $('#welcome').hidden;

  /* seçili kanalın yayını: arkada, sessiz; aynı anda tek bağlantı */
  if (S.homebg === 'auto') S.homebg = 'on';
  function bgStop(keep) {
    clearTimeout(bg.t); clearTimeout(bg.w);
    if (bg.h) { try { bg.h.destroy(); } catch { } bg.h = null; }
    if (bg.v) {
      const v = bg.v; bg.v = null; const sky = v.parentNode;
      if (keep && sky && v.classList.contains('on') && v.videoWidth) { try { const c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight; c.getContext('2d').drawImage(v, 0, 0); c.className = 'old'; $$('.old', sky).forEach(e => e.remove()); sky.insertBefore(c, v); c.offsetWidth; c.classList.add('dim'); } catch { } }
      try { v.pause(); v.removeAttribute('src'); v.load(); } catch { } v.remove();
    }
  }
  const oldOut = () => { if (root) $$('.vh-sky .old', root).forEach(e => { e.classList.add('out'); setTimeout(() => e.remove(), 700); }); };
  function bgStart(x, wait) {
    bgStop(true); if (S.homebg === 'off' || !x || !x.u) return oldOut();
    let tries = 0;
    const open = () => {
      if (!homeOn() || hc || cur !== x || document.hidden || (!OG_APK && !document.hasFocus())) return;
      if (OG_APK && navigator.connection && navigator.connection.type === 'cellular') return oldOut();
      const raw = fixHost(x, x.xl ? x.u + '.m3u8' : x.u), ex = extOf(raw), u = nativeProxy && /^https?:/i.test(raw) ? nativeProxy + encodeURIComponent(raw) : raw, v = document.createElement('video'); v.muted = true; v.playsInline = true; bg.v = v; $('.vh-sky', root).appendChild(v);
      const fail = () => { if (bg.v !== v) return; bgStop(); if (tries++ < 1) bg.t = setTimeout(open, 1500); else oldOut(); };
      v.addEventListener('playing', () => {
        if (bg.v !== v || v.classList.contains('on')) return; clearTimeout(bg.w); v.classList.add('on');
        const b = $('.vl-bm', root), R = b && !b.hidden && !narrow() ? b.getBoundingClientRect() : { right: innerWidth / 2, top: !narrow() ? innerHeight / 2 : 0, height: 0 }, p = `at ${R.right}px ${Math.max(0, Math.min(innerHeight, R.top + R.height / 2))}px`;
        if (still || !v.animate) return oldOut(); v.animate([{ clipPath: `circle(0px ${p})` }, { clipPath: `circle(${Math.hypot(innerWidth, innerHeight)}px ${p})` }], { duration: 650, easing: 'cubic-bezier(.4,0,.2,1)' }).onfinish = oldOut;
      });
      v.addEventListener('error', fail);
      if (ex === 'm3u8' && window.Hls && Hls.isSupported()) {
        const h = bg.h = new Hls({ maxBufferLength: 8, capLevelToPlayerSize: true }); let err = 0;
        h.on(Hls.Events.ERROR, (e, d) => { if (d.fatal || ++err > 6) fail(); }); h.loadSource(u); h.attachMedia(v);
      } else if ((ex === 'ts' || !ex) && window.mpegts && mpegts.getFeatureList().mseLivePlayback) {
        const m = bg.h = mpegts.createPlayer({ type: 'mpegts', isLive: true, url: u, cors: true }, { enableWorker: true, autoCleanupSourceBuffer: true }); m.on(mpegts.Events.ERROR, fail); m.attachMediaElement(v); m.load();
      } else v.src = u;
      v.play().catch(() => { });
      bg.w = setTimeout(() => { if (!v.classList.contains('on')) fail(); }, 9000);
    };
    bg.t = setTimeout(open, wait == null ? 550 : wait);
  }
  const oLoad = loadItem; loadItem = function (it) { bgStop(); return oLoad(it); };

  /* içeriğin geniş görseli (sağlayıcı veriyorsa) */
  const bdMem = LS.get('bd', {});
  async function backdrop(x) {
    if (!x) return ''; const key = x.sk || x.k; if (bdMem[key] != null) return bdMem[key];
    let u = '';
    try {
      const m = /:v(\d+)$/.exec(x.k || ''), show = x.kind === 'show' ? x : x.sk ? data.series.find(s => s.k === x.sk) : null;
      if (!window.pcXt) return '';
      const j = show && show.x ? await pcXt(show, 'get_series_info&series_id=' + show.x) : m ? await pcXt(x, 'get_vod_info&vod_id=' + m[1]) : null;
      const i = j && j.info; u = i ? String([].concat(i.backdrop_path || [])[0] || '') : '';
    } catch { return ''; }
    const ks = Object.keys(bdMem); if (ks.length > 400) delete bdMem[ks[0]]; bdMem[key] = u; LS.set('bd', bdMem); return u;
  }
  const loadImg = (u, min = 700) => new Promise(r => { if (!u) return r(null); const i = new Image(); i.referrerPolicy = 'no-referrer'; i.onload = () => r(i.naturalWidth >= min && i.naturalWidth > i.naturalHeight ? i : null); i.onerror = () => r(null); i.src = u; });

  const best = async (u, min) => { if (!u) return null; const b = window.pcBig ? pcBig(u) : u; return (b !== u && await loadImg(b, min)) || loadImg(u, min); };

  const post = u => String(u || '').replace(/(image\.tmdb\.org\/t\/p\/)[^/]+\//, '$1w500/');
  const abbr = n => { const w = nice(n).replace(/[^\p{L}\p{N} ]/gu, ' ').trim().split(/\s+/); return (w.length > 1 ? w[0][0] + w[1][0] : (w[0] || '?').slice(0, 2)).toLocaleUpperCase('tr'); };
  const MAXN = 13;
  function picks() {
    const day = Math.floor(Date.now() / 864e5) * 7919, out = [[], [], []];
    const left = v => Math.max(1, Math.round((v.d - v.t) / 60));
    const cont = Object.entries(prog).filter(([k, v]) => v.d && v.t / v.d > .02 && v.t / v.d < .95 && ok({ k, sk: v.sk, kind: v.kind, n: v.n || '', g: '' })).sort((a, b) => b[1].ts - a[1].ts);
    const fill = (o, list, mk) => { const seen = new Set(o.map(q => q.k)), pic = new Set(o.map(q => q.x.l)), nm = new Set(o.map(q => q.t)), n = list.length, put = (x, w) => { if (x && x.l && o.length < MAXN && !seen.has(x.k) && !pic.has(x.l) && !nm.has(nice(x.n)) && ok(x)) { seen.add(x.k); pic.add(x.l); nm.add(nice(x.n)); o.push(mk(x, w)); } };
      if (favs.size) { let c = 0; for (const x of list) { if (c > 3) break; if (favs.has(x.k)) { put(x, 'Favorin'); c++; } } }
      if (n) for (const x of newOf(kindOf(list[0])).list.slice(0, 40)) { if (o.filter(q => q.nw).length > 3) break; const c = o.length; put(x, newOf(kindOf(x)).map.get(x).s === 'Yeni' ? 'Yeni eklendi' : 'Güncellendi'); if (o.length > c) o[c].nw = 1; }
      for (let j = 0; j < Math.min(n, 600) && o.length < MAXN; j++) put(list[(day + j * 131) % n], 'Bugünün önerisi');
      for (let j = 0; j < n && j < 3000 && o.length < MAXN; j++) put(list[j], 'Bugünün önerisi'); return o; };
    const sub = (x, w) => esc(x.g ? w + ', ' + String(x.g).trim() : w);
    out[1] = fill(cont.filter(([, v]) => v.kind === 'movie').slice(0, 5).map(([k, v]) => ({ x: { k, kind: 'movie', pid: v.pid, l: v.l, n: v.n }, k, h: hueOf(v.n), t: nice(v.n), p: `Kaldığın yerden, ${left(v)} dk kaldı`, pr: v.t / v.d * 100, b: 'Devam et', go: () => pcResume(k) })), data.movie, (x, w) => ({ x, k: x.k, h: hueOf(x.n), t: nice(x.n), p: sub(x, w), pr: 0, b: 'Filme bak', go: () => openShow(x) }));
    const sk = new Set(), cs = cont.filter(([, v]) => v.kind === 'series' && !sk.has(v.sk) && sk.add(v.sk)).slice(0, 5).map(([k, v]) => { const sh = data.series.find(q => q.k === v.sk); return { x: { k, sk: v.sk, kind: 'series', pid: v.pid, l: (sh && sh.l) || v.l, n: v.n }, k: v.sk || k, h: hueOf(sh ? sh.n : v.n), t: nice(sh ? sh.n : v.n), p: esc((sh ? epn(v.n) + ', ' : 'Kaldığın yerden, ') + left(v) + ' dk kaldı'), pr: v.t / v.d * 100, b: 'Devam et', go: () => pcResume(k) }; });
    out[2] = fill(cs, data.series, (x, w) => ({ x, k: x.k, h: hueOf(x.n), t: nice(x.n), p: sub(x, w), pr: 0, b: 'Bölümleri gör', go: () => openShow(x) }));
    out.forEach((o, i) => { if (i && !o.length) o.push({ k: '', none: 1, h: 215, t: TNAME[i], p: 'Listende bu bölüm boş', pr: 0, b: 'Listeler', go: () => openLists() }); });
    return out;
  }
  const epn = n => { const m = /S(\d+)\s*E(\d+)/i.exec(n || ''); return m ? `${+m[1]}. sezon ${+m[2]}. bölüm` : String(n || ''); };

  /* seçilenin rengi: afişin en canlı tonu (okunabiliyorsa), yoksa addan */
  const hues = {}; const tint = h => { document.body.style.setProperty('--c1', `hsl(${h} 100% 68%)`); document.body.style.setProperty('--c2', `hsl(${h} 92% 48%)`); };
  function tone(o, cb) {
    const u = !o.ch && o.x && o.x.l; if (!u) return; if (hues[u] != null) return cb(hues[u]);
    const i = new Image(); i.crossOrigin = 'anonymous'; i.referrerPolicy = 'no-referrer';
    i.onload = () => { try {
      const c = document.createElement('canvas'); c.width = 24; c.height = 36; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0, 24, 36); const d = g.getImageData(0, 0, 24, 36).data, bin = new Array(24).fill(0);
      for (let p = 0; p < d.length; p += 4) { const R = d[p], G = d[p + 1], B = d[p + 2], M = Math.max(R, G, B), m = Math.min(R, G, B), q = M - m; if (q < 30) continue; const h = M === R ? ((G - B) / q + 6) % 6 : M === G ? (B - R) / q + 2 : (R - G) / q + 4; bin[Math.floor(h * 4) % 24] += q * q / (M || 1); }
      const b = bin.indexOf(Math.max(...bin)); if (bin[b] > 0) { hues[u] = b * 15 + 7; cb(hues[u]); }
    } catch { } }; i.src = u.replace(/(image\.tmdb\.org\/t\/p\/)[^/]+\//, '$1w92/');
  }

  const inner = o => `<div class="in" style="--hh:${o.h}">${o.x && o.x.l ? `<img src="${esc(post(o.x.l))}" referrerpolicy="no-referrer" alt="" decoding="async" draggable="false" onerror="if(this.dataset.r)this.remove();else{this.dataset.r=1;this.src=this.dataset.o}" data-o="${esc(o.x.l)}">` : ''}<span class="vn">${esc(o.t)}</span>${o.pr ? `<u style="width:${o.pr}%"></u>` : ''}</div>`;
  function drawRow() {
    const arc = $('.vh-arc', root), had = arc.contains(document.activeElement);
    $$('.vh-cat button', root).forEach((b, i) => b.classList.toggle('on', i === hc));
    root.classList.toggle('lv', !hc); if (!hc) { arc.replaceChildren(); clearTimeout(bdT); token++; $$('.vh-sky>img', root).forEach(m => m.remove()); $('.vh-hero', root).innerHTML = ''; return liveOpen(); }
    bgStop(); $$('.vh-sky .old', root).forEach(e => e.remove());
    arc.replaceChildren(...rows[hc].map((o, i) => { const b = document.createElement('button'); b.className = 'vh-k'; b.setAttribute('aria-label', o.t); b.innerHTML = inner(o); b.onclick = () => at[hc] === i ? now_().go() : pick(i); return b; }));
    pick(at[hc], true); if (had) focusCard();
  }
  /* ---------- canlı TV: ince kanal listesi (yalnızca görünen satırlar çizilir) ---------- */
  const STAR = '<svg class="st" viewBox="0 0 24 24"><path d="M12 2.500 15 9l7 .8-5.200 4.700 1.500 7L12 18l-6.300 3.500 1.500-7L2 9.800 9 9z"/></svg>';
  let lcat = '*', LF = [], li2 = 0, rh = 38;
  /* yalnızca kanallarda arama: liste ekranda kalır, arkadaki yayın sürer */
  let cq = null; const fold = s => String(s || '').toLocaleLowerCase('tr').replace(/ı/g, 'i').replace(/ş/g, 's').replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ö/g, 'o').replace(/ç/g, 'c').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const GLASS = '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M16.500 16.500 21 21"/></svg>';
  function found() {
    const w = fold(cq).split(/\s+/).filter(Boolean), j = w.join(''), a = [], b = [];
    for (const x of data.live) { if (!ok(x)) continue; const f = x._f || (x._f = fold(x.n)); if (w.every(t => f.includes(t)) || (j.length > 2 && f.replace(/\s+/g, '').includes(j))) (fold(nice(x.n)).startsWith(w[0] || '') ? a : b).push(x); }
    return a.concat(b);
  }
  function searchRun() { if (cq) LF = found(); else liveSet(); li2 = cur ? LF.indexOf(cur) : -1; const L = $('.vl-l', root); L.scrollTop = 0; liveRows(); if (!cq && li2 >= 0) choose(li2, true); $('.vl-0', root).hidden = !cq || LF.length > 0; }
  function searchOpen(t) { const v = $('.vh-live', root), i = $('.vl-q input', root); if (cq == null) { cq = ''; v.classList.add('sq'); i.value = ''; } if (t) { i.value += t; cq = i.value.trim(); searchRun(); } i.focus({ preventScroll: true }); }
  function searchClose(quiet) { if (cq == null) return; cq = null; $('.vh-live', root).classList.remove('sq'); $('.vl-q input', root).blur(); $('.vl-0', root).hidden = true; if (quiet) return; liveSet(); if (cur && !LF.includes(cur)) { lcat = '*'; liveCats(); liveSet(); } li2 = Math.max(0, LF.indexOf(cur)); choose(li2, true); if (kbd) focusCard(); }
  const catName = c => { if (c === '*') return 'Tümü'; if (c === '★') return 'Favoriler'; if (!c) return 'Diğer'; const p = window.pcCat ? pcCat(c, 'live') : { name: c, land: '' }; return p.land && p.land !== 'TR' ? p.land + ' ' + p.name : p.name; };
  const liveSet = () => { LF = data.live.filter(x => ok(x) && (lcat === '*' || (lcat === '★' ? favs.has(x.k) : (x.g || '') === lcat))); };
  function liveCats() {
    const seen = new Set(), g = []; for (const x of data.live) { const c = x.g || ''; if (!seen.has(c)) { seen.add(c); if (ok(x)) g.push(c); } }
    if (lcat !== '*' && lcat !== '★' && !g.includes(lcat)) lcat = '*';
    $('.vl-c', root).innerHTML = ['*', '★', ...g].map(c => `<button tabindex="-1" data-c="${esc(c)}" class="${c === lcat ? 'on' : ''}">${esc(catName(c))}</button>`).join('');
  }
  function liveOpen() {
    searchClose(true);
    document.body.style.setProperty('--c1', '#ffb45a'); document.body.style.setProperty('--c2', '#ff3a4a');
    liveCats(); liveSet(); if (!LF.length && lcat !== '*') { lcat = '*'; liveCats(); liveSet(); }
    const k = cur ? cur.k : LS.get('stch', ''); li2 = Math.max(0, LF.findIndex(x => x.k === k)); cur = null; $('.vl-l', root).innerHTML = '<div class="vl-s"><i class="vl-bm"></i></div>'; choose(li2, true);
    const on = $('.vl-c .on', root); on && on.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  function setCat(c) { lcat = c; $$('.vl-c button', root).forEach(b => b.classList.toggle('on', b.dataset.c === c)); const b = $('.vl-c .on', root); b && b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' }); liveSet(); const i = LF.indexOf(cur); choose(i < 0 ? 0 : i, true); }
  function liveRows() {
    const L = $('.vl-l', root), box = $('.vl-s', L); if (!box) return; rh = Math.round(Math.max(34, Math.min(50, innerHeight * .0505))); L.style.setProperty('--rh', rh + 'px'); box.style.height = LF.length * rh + 46 + 'px';
    const a = Math.max(0, Math.floor(L.scrollTop / rh) - 4), z = Math.min(LF.length, a + Math.ceil(L.clientHeight / rh) + 9), have = new Map($$('.vl-r', box).map(b => [b.dataset.k + '|' + b.dataset.i, b]));
    for (let i = a; i < z; i++) {
      const x = LF[i], id = x.k + '|' + i; let b = have.get(id);
      if (b) have.delete(id); else { b = document.createElement('div'); b.className = 'vl-r'; b.dataset.k = x.k; b.dataset.i = i; b.setAttribute('role', 'option'); b.innerHTML = `<i class="vl-g">${x.l ? `<img src="${esc(x.l)}" referrerpolicy="no-referrer" alt="" decoding="async" onerror="this.replaceWith(document.createTextNode(this.dataset.a))" data-a="${esc(abbr(x.n))}">` : esc(abbr(x.n))}</i><span class="${x.n.length > 40 ? 'lo' : ''}">${esc(x.n)}</span>${STAR}`; box.appendChild(b); }
      b.style.top = i * rh + 'px'; b.classList.toggle('sel', i === li2); b.classList.toggle('isf', favs.has(x.k)); b.setAttribute('aria-selected', i === li2);
    }
    have.forEach(b => b.remove());
    const bm = $('.vl-bm', box); bm.hidden = !LF.length || li2 < 0; bm.style.transform = `translateY(${li2 * rh}px)`;
  }
  function choose(i, now) {
    const L = $('.vl-l', root); li2 = Math.max(0, Math.min(LF.length - 1, i)); const x = LF[li2]; liveRows();
    if (x) { const y = li2 * rh; if (now || y < L.scrollTop || y + rh > L.scrollTop + L.clientHeight - 50) { L.scrollTo({ top: Math.max(0, y - L.clientHeight / 2 + rh / 2), behavior: 'auto' }); liveRows(); } }
    if (x && x === cur) return; cur = x || null; liveInfo();
    if (!x) { bgStop(); oldOut(); return; } bgStart(x, now ? 300 : null);
  }
  const watch = () => { if (!cur) return; LS.set('stch', cur.k); const q = cq == null ? LF : data.live.filter(ok); openPlayer(cur, q, Math.max(0, q.indexOf(cur))); };
  function liveInfo() {
    const n = $('.vh-ln', root); if (!cur) { n.innerHTML = data.live.length ? '<h1 style="--fz:2.9vw">Bu bölümde kanal yok</h1>' : `<h1 style="--fz:2.9vw">Listende kanal yok</h1><div class="bt"><button class="vh-go"><span class="pr" style="--p:100"></span>Listeler</button></div>`; const b = $('button', n); if (b) b.onclick = () => openLists(); return; }
    const nn = nowNext(cur), c = nn && nn.cur, t = c && c[2] ? c[2] : nice(cur.n), foc = n.contains(document.activeElement) ? $$('button', n).indexOf(document.activeElement) : -1, fv = favs.has(cur.k);
    n.innerHTML = `${cur.l ? `<img class="lg0" src="${esc(cur.l)}" referrerpolicy="no-referrer" alt="" onerror="this.remove()">` : ''}<h1 style="--fz:${fz(t) * .85}vw">${esc(t)}</h1>${c ? `<p>${hm(c[0])}<i style="--p:${Math.max(0, Math.min(100, (Date.now() - c[0]) / (c[1] - c[0]) * 100))}%"></i>${hm(c[1])}</p>` : '<p>Şu an yayında</p>'}${nn && nn.next && nn.next[2] ? `<p class="nx">Sonra: ${esc(nn.next[2])}</p>` : ''}<div class="bt"><button class="vh-go"><span class="pr" style="--p:100"></span>Canlı izle</button>${OG_LISTE_ANADA() && !KM() ? '' : '<button class="vh-go all" data-l="all"><svg class="lst" viewBox="0 0 24 24"><path d="M4 6h3M4 12h3M4 18h3M11 6h9M11 12h9M11 18h9"/></svg>Tüm kanallar</button>'}<button class="vh-go all rnd ${fv ? 'isf' : ''}" data-l="fav" aria-label="${fv ? 'Favoriden çıkar' : 'Favoriye ekle'}">${STAR}</button></div>`;
    const b = $$('button', n); b[0].onclick = watch; const al = $('[data-l=all]', n); if (al) al.onclick = () => setTab('live'); $('[data-l=fav]', n).onclick = () => { toggleFav(cur); toast(favs.has(cur.k) ? 'Favorilere eklendi' : 'Favorilerden çıkarıldı', 1600); if (lcat === '★') { liveSet(); const i = LF.indexOf(cur); choose(i < 0 ? li2 : i); } liveRows(); liveInfo(); }; if (foc >= 0 && b[foc]) b[foc].focus({ preventScroll: true });
  }
  setInterval(() => { if (homeOn() && !hc && cur) liveInfo(); }, 30000);
  addEventListener('resize', () => { if (homeOn() && !hc) { liveRows(); if (li2 >= 0) choose(li2); } });

  const fz = t => { const l = t.length; return l > 46 ? 2.3 : l > 32 ? 2.9 : l > 20 ? 3.7 : 4.6; };
  function pick(i, force) {
    const L = rows[hc], n = L.length; i = (i % n + n) % n; if (i === at[hc] && !force) return; at[hc] = i; const o = L[i], me = ++token, sky = $('.vh-sky', root), h = $('.vh-hero', root), foc = h.contains(document.activeElement) ? $$('button', h).indexOf(document.activeElement) : -1;
    $$('.vh-k', root).forEach((b, j) => { let d = ((j - i) % n + n) % n; if (d > n / 2) d -= n; b.style.setProperty('--d', d); b.style.setProperty('--q', d * d); b.classList.toggle('sel', !d); b.classList.toggle('far', Math.abs(d) > (narrow() ? 2 : 4)); b.tabIndex = d ? -1 : 0; });
    tint(o.h); tone(o, q => { if (me === token) tint(q); });
    const im = k => { const y = L[(i + k) % n]; return y.x && y.x.l && !y.ch ? `background-image:url(&quot;${esc(encodeURI(decodeURI_(post(y.x.l))))}&quot;)` : `background-color:hsl(${y.h} 88% 46%)`; };
    h.innerHTML = `<h1 style="--fz:${fz(o.t)}vw">${esc(o.t)}</h1><p>${o.p}</p><div class="bt"><button class="vh-go"><span class="pr" style="--p:${o.pr || 100}"></span>${o.b}</button>${o.none ? '' : `<button class="vh-go all"><span class="fan"><i style="${im(1)}"></i><i style="${im(2)}"></i><i style="${im(0)}"></i></span>${TALL[hc]}</button>`}</div>`;
    const bs = $$('button', h); bs[0].onclick = () => o.go(); if (bs[1]) bs[1].onclick = () => setTab(TABK[hc]); if (foc >= 0) (bs[foc] || bs[0]).focus({ preventScroll: true });
    /* arka plan: önce seçilenin rengi, büyük resmi gelince o */
    clearTimeout(bdT); const clr = () => $$('img', sky).forEach(m => { m.classList.remove('on'); setTimeout(() => m.remove(), 900); });
    if (!o.x) return clr();
    bdT = setTimeout(() => backdrop(o.x).then(u => best(u, 1200)).then(m => { if (me !== token || !root) return; clr(); if (!m) return; m.alt = ''; sky.appendChild(m); m.offsetWidth; m.classList.add('on'); }), force ? 0 : 260);
  }
  const decodeURI_ = u => { try { return decodeURI(u); } catch { return u; } };

  const DOCK = [['search', 'Ara', '<circle cx="11" cy="11" r="7"/><path d="M16.5 16.5 21 21"/>'], ['fav', 'Favoriler', '<path d="M12 3.5 14.6 9l6 .7-4.4 4.1 1.2 6L12 16.9 6.6 19.8l1.2-6L3.400 9.700l6-.7z"/>'], ['dl', 'İndirilen', '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>'], ['hist', 'Geçmiş', '<circle cx="12" cy="12" r="8.500"/><path d="M12 7v5l3.500 2"/>'], ['upd', 'Yenile', '<path d="M20 11a8 8 0 1 0-2 6M20 5v6h-6"/>'], ['appupd', 'Güncelle', '<circle cx="12" cy="12" r="8.500"/><path d="M12 16V8.500M8.500 11.500 12 8l3.500 3.500"/>'], ['lists', 'Listeler', '<path d="M8 6h13M8 12h13M8 18h13M3.500 6h.01M3.500 12h.01M3.500 18h.01"/>'], ['set', 'Ayarlar', '<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.800"/><circle cx="8" cy="17" r="2.800"/>']];
  function account() {
    const pl = curPl(); if (pl && pl.type === 'xtream' && pl.info && pl.info.exp) { const d = Math.ceil((pl.info.exp * 1000 - Date.now()) / 864e5); return [d > 0 ? d + ' gün kaldı' : 'Abonelik doldu', d <= 0]; }
    return [pl ? pl.name : playlists.length ? playlists.length + ' liste' : '', false];
  }
  function small() {
    const [t, bad] = account(), a = $('.vh-acc', root); a.textContent = t; a.classList.toggle('bad', bad); a.hidden = !t;
    const n = Object.keys(dlActive).length, u = $('[data-q="dl"]', root), c = $('u', u); if (n) { if (c) c.textContent = n; else u.insertAdjacentHTML('beforeend', `<u>${n}</u>`); } else if (c) c.remove();
  }
  const mark = r => JSON.stringify(r.map(l => l.map(o => [o.k, o.t, o.p])));
  skinHome28 = function (h) {
    const s = [activePid, favs.size, data.live.length, data.movie.length, data.series.length, window.pcLockSig ? pcLockSig() : ''].join('|'), keep = rows.map((l, i) => l[at[i]] && l[at[i]].k), old = mark(rows);
    const next = picks(), same = root && root.isConnected && sig === s; at = next.map((l, i) => Math.max(0, l.findIndex(o => o.k === keep[i])));
    if (same) { rows = next; small(); if (mark(rows) !== old) drawRow(); else resume_(); return; }
    bgStop(); sig = s; rows = next;
    h.innerHTML = `<div class="vh"><div class="vh-sky"></div>
      <div class="vh-top">${LOGO()}<button class="vh-acc" data-act="plchoose"></button><div class="clock" style="display:contents"><div id="hclock"></div><div id="hdate"></div></div></div>
      <div class="vh-cat">${TNAME.map(t => `<button>${t}</button>`).join('')}</div><div class="vh-hero"></div><div class="vh-arc"></div><div class="vh-live"><div class="vl-t"><button class="vl-b" aria-label="Kanal ara">${GLASS}<span>Kanal ara</span></button><div class="vl-c"></div><label class="vl-q">${GLASS}<input type="text" enterkeyhint="search" placeholder="Kanal adı yaz" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Kanal adı"><button type="button" class="vl-x" aria-label="Aramayı kapat"><svg viewBox="0 0 24 24"><path d="M6 6 18 18M18 6 6 18"/></svg></button></label></div><p class="vl-0" hidden>Bu adla kanal yok</p><div class="vl-l" tabindex="0" role="listbox" aria-label="Kanallar"></div></div><div class="vh-ln"></div>
      <div class="vh-dock">${DOCK.map(([q, n, p], i) => `<button data-q="${q}" class="${i > 3 ? 'ex' : ''}"><svg viewBox="0 0 24 24">${p}</svg>${n}</button>`).join('')}<button class="oth"><svg viewBox="0 0 24 24"><path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3.500"/></svg>Diğer</button></div><div class="vh-more" hidden>${DOCK.slice(4).map(([q, n, p]) => `<button data-q="${q}"><svg viewBox="0 0 24 24">${p}</svg>${n}</button>`).join('')}</div></div>`;
    root = $('.vh', h); small();
    $$('.vh-cat button', root).forEach((b, i) => { b.onclick = () => go_(i); });
    const arc = $('.vh-arc', root); let wt = 0, dx = null;
    arc.addEventListener('wheel', e => { const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY; if (Date.now() - wt < 200 || Math.abs(d) < 8) return; wt = Date.now(); pick(at[hc] + Math.sign(d)); }, { passive: true });
    arc.addEventListener('pointerdown', e => { dx = e.clientX; }); arc.addEventListener('click', e => { if (dx != null && Math.abs(e.clientX - dx) > 40) { e.stopPropagation(); e.preventDefault(); pick(at[hc] - Math.sign(e.clientX - dx)); } dx = null; }, true);
    { const q = $('.vl-q input', root); let t = 0; $('.vl-b', root).onclick = () => searchOpen(); $('.vl-x', root).onclick = e => { e.preventDefault(); searchClose(); };
      q.oninput = () => { clearTimeout(t); t = setTimeout(() => { if (cq == null) return; cq = q.value.trim(); searchRun(); }, 120); }; }
    const vc = $('.vl-c', root), vl = $('.vl-l', root); vc.onclick = e => { const b = e.target.closest('button'); if (b) setCat(b.dataset.c); }; vc.addEventListener('wheel', e => { e.preventDefault(); vc.scrollLeft += Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY; }, { passive: false });
    vl.addEventListener('scroll', liveRows, { passive: true }); vl.onclick = e => { const b = e.target.closest('.vl-r'); if (!b) return; const i = +b.dataset.i; if (i === li2) watch(); else choose(i); };
    const more = $('.vh-more', root); $('.oth', root).onclick = () => { more.hidden = !more.hidden; }; root.addEventListener('click', e => { if (!e.target.closest('.oth')) more.hidden = true; });
    let sx = null, sy = 0; arc.addEventListener('touchstart', e => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true }); arc.addEventListener('touchend', e => { if (sx == null) return; const d = e.changedTouches[0].clientX - sx; sx = null; if (Math.abs(d) > 36 && Math.abs(d) > Math.abs(e.changedTouches[0].clientY - sy)) pick(at[hc] - Math.sign(d)); }, { passive: true });
    const dock = $('.vh-dock', root); lampIn(dock, () => $('button.at', dock) || $('button', dock)); drawRow(); const cat = $('.vh-cat', root); lampIn(cat, () => $('button.on', cat));
  };
  const go_ = i => { if (i !== hc) { hc = i; drawRow(); } };
  const resume_ = () => { if (!root || !homeOn()) return; if (!hc && cur && !bg.v) { liveInfo(); bgStart(cur, 300); } };
  const focusCard = () => { const c = root && $(hc ? '.vh-k.sel' : '.vl-l', root); c && c.focus({ preventScroll: true }); };
  const oTab = setTab;
  setTab = function (t) { if (t === 'live' && OG_LISTE_ANADA() && !KM()) { hc = 0; if (root) sig = ''; t = 'home'; } if (t !== 'home') { bgStop(); } oTab(t); if (t === 'home') { if (kbd) setTimeout(focusCard, 40); } };
  const oSet = openSettings; openSettings = function () { bgStop(); oSet(); };
  const oShow = openShow; openShow = function (x) { bgStop(); return oShow(x); };
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (tab === 'home') bgStop(); } else resume_(); }); addEventListener('blur', () => { if (OG_APK) return; if (tab === 'home') { bgStop(); } }); addEventListener('focus', () => resume_());

  /* ---------- iç sayfaların menüsü ---------- */
  let lastLamp = null; const oNav = renderNav;
  renderNav = function () {
    oNav(); const r = $('#rail'), p = $('.pills', r); $('.logo', r).innerHTML = LOGO();
    p.insertAdjacentHTML('beforeend', `<button class="nb" data-dlnav>${svg(IC.dl)}<span>İndirilenler</span></button>`);
    const L = lampIn(p, () => $('.nb.on', p)); L.l.style.transition = 'none'; if (lastLamp) { L.l.style.width = lastLamp[0]; L.l.style.transform = lastLamp[1]; L.l.offsetWidth; } L.l.style.transition = '';
    requestAnimationFrame(() => { L.l.hidden = !$('.nb.on', p); L.to($('.nb.on', p)); lastLamp = p._x || lastLamp; });
  };
  $('#rail').addEventListener('click', e => { if (e.target.closest('[data-dlnav]')) openDownloads(); });

  /* ---------- İndirilenler sayfası ---------- */
  const dl = document.createElement('div'); dl.id = 'pcdl'; dl.hidden = true; document.body.appendChild(dl);
  const css = u => `url("${String(u).replace(/["\\\n]/g, encodeURIComponent)}")`; let jobK = '', speed = null;
  const eta = a => { const t = Date.now(); if (!speed || speed.k !== a.k || a.mb < speed.mb) { speed = { k: a.k, mb: a.mb, t }; return ''; } const s = (t - speed.t) / 1000, r = (a.mb - speed.mb) / s; if (s < 4 || r <= 0 || !a.totalMb) return ''; const m = Math.ceil((a.totalMb - a.mb) / r / 60); return m > 90 ? `, yaklaşık ${Math.round(m / 60)} saat kaldı` : `, yaklaşık ${m} dk kaldı`; };
  function jobUi(a) {
    const j = $('.dl-job', dl); if (!j) return; const has = a.pct >= 0 && a.status !== 'queued', pc = has ? a.pct : 0;
    $('strong', j).textContent = has ? '%' + a.pct : a.status === 'queued' ? '…' : nf(a.mb) + ' MB'; $('.c', j).style.clipPath = `inset(0 ${100 - pc}% 0 0)`; $('.line', j).style.left = pc + '%';
    $('p', j).textContent = a.status === 'queued' ? 'Sunucuya bağlanıyor' : has ? `${nf(a.mb)} / ${nf(a.totalMb)} MB${eta(a)}` : 'İndiriliyor';
  }
  function drawDl() {
    const ae = document.activeElement, fk = ae && dl.contains(ae) ? JSON.stringify(ae.dataset) : null, st = dl.scrollTop;
    const acts = Object.values(dlActive), a = acts.find(x => x.status === 'downloading') || acts[0], wait = acts.filter(x => x !== a), done = Object.values(dlMeta).filter(x => !hidden(x)).sort((p, q) => (q.ts || 0) - (p.ts || 0));
    const used = done.reduce((s, x) => s + (x.sizeBytes || 0), 0), free = dlFreeMb * 1048576;
    const it = (x, w) => { const p = prog[x.k], c = p && p.d ? Math.min(100, p.t / p.d * 100) : 0; return `<div class="dl-it ${w ? 'w' : ''}" style="--h:${hueOf(x.n)}"><button class="po" ${w ? 'data-n' : 'data-p'}="${esc(x.k)}" aria-label="${esc(x.n)}">${esc(nice(x.n).charAt(0).toUpperCase())}${x.l ? `<img src="${esc(x.l)}" referrerpolicy="no-referrer" alt="" onerror="this.remove()">` : ''}${c ? `<i style="width:${c}%"></i>` : ''}</button><b>${esc(nice(x.n))}</b><small>${w ? 'Sırada bekliyor' : fmtBytes(x.sizeBytes)}</small><button class="rm" ${w ? 'data-c' : 'data-d'}="${esc(x.k)}">${w ? 'Vazgeç' : 'Sil'}</button></div>`; };
    dl.innerHTML = `<header>${LOGO()}<button class="dl-x" data-x>Geri</button></header><div class="dl-top"><h1>İndirilenler</h1><div class="dl-disk">${done.length ? fmtBytes(used) + ' indirildi' : ''}${free ? `${done.length ? ', ' : ''}${fmtBytes(free)} boş` : ''}${free ? `<div><i style="width:${Math.max(1, Math.min(100, used / (used + free) * 100))}%"></i></div>` : ''}</div>${window.ogDl ? '<button class="dl-x" data-o>Klasörü aç</button>' : ''}</div>
      ${a ? `<div class="dl-job"><div class="im g"></div><div class="im c"></div><i class="line"></i><div class="tx"><strong></strong><div><h2>${esc(nice(a.n))}</h2><p></p></div><button data-c="${esc(a.k)}">İptal et</button></div></div>` : ''}
      ${wait.length || done.length ? `<div class="dl-grid">${wait.map(x => it(x, 1)).join('')}${done.map(x => it(x)).join('')}</div>` : a ? '' : '<div class="dl-no"><h2>Henüz indirilen bir şey yok</h2>Bir filmi ya da bölümü açıp İndir düğmesine bas. Burada toplanır ve internet yokken de izlenir.</div>'}`;
    dl.scrollTop = st; jobK = a ? a.k : '';
    if (a) { const set = u => { if (jobK === a.k && u) $$('.dl-job .im', dl).forEach(d => { d.style.backgroundImage = css(u); }); }; set(a.l); jobUi(a); backdrop(a).then(best).then(i => i && set(i.src)); }
    if (fk) { const b = $$('button', dl).find(b => JSON.stringify(b.dataset) === fk); b && b.focus({ preventScroll: true }); }
    if (!dl.contains(document.activeElement)) ($('.dl-job button,.po', dl) || $('[data-x]', dl)).focus({ preventScroll: true });
  }
  openDownloads = function () { closeModal(); bgStop(); dl.hidden = false; drawDl(); updateDlBar(); syncOfflineDisk().then(() => { if (!dl.hidden) drawDl(); }); };
  const closeDl = () => { dl.hidden = true; dl.innerHTML = ''; jobK = ''; updateDlBar(); if (tab === 'home') { renderHome(); if (kbd) focusCard(); } };
  const oBar = updateDlBar; updateDlBar = function () { if (!dl.hidden) { $('#dlbar').hidden = true; return; } oBar(); };
  const oRef = refreshDlUi; refreshDlUi = function () { oRef(); if (!dl.hidden) drawDl(); };
  const oEv = onDlEvent; onDlEvent = function (ev) { oEv(ev); if (dl.hidden || !ev || ev.type !== 'dlProgress') return; const a = dlActive[findDlKeyById(ev.id)]; if (!a) return; if (a.k !== jobK && a.status === 'downloading') drawDl(); else if (a.k === jobK) jobUi(a); };
  dl.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if ('x' in d) closeDl(); else if ('o' in d) window.ogDl.open(); else if (d.c) cancelDownload(d.c);
    else if (d.d) { if (confirm('Bu indirilen dosya bilgisayardan silinsin mi?')) deleteDownload(d.d); }
    else if (d.p) { const x = dlMeta[d.p]; if (x) { const o = { k: x.k, n: x.n, u: x.path, l: x.l, g: 'Çevrimdışı', kind: x.kind || 'movie', pid: '' }; openPlayer(o, [o], 0); } }
  });
  const oClose = doClose; doClose = function () { oClose(); if (!dl.hidden) drawDl(); else if (tab === 'home') { renderHome(); if (kbd) focusCard(); } };
  const oBack = handleBack; handleBack = function () { if (tab === 'home' && cq != null && !hc && homeOn()) { searchClose(); return true; } const mo = root && $('.vh-more', root); if (mo && !mo.hidden && tab === 'home') { mo.hidden = true; return true; } if (!dl.hidden && $('#modal').hidden && ($('#player').hidden || P.mini)) { closeDl(); return true; } return oBack(); };

  /* ---------- klavye ---------- */
  window.addEventListener('keydown', e => {
    const k = e.key, ae = document.activeElement, stop = () => { kbd = true; e.preventDefault(); e.stopImmediatePropagation(); };
    if (!$('#modal').hidden || !$('#otabar').hidden || !$('#welcome').hidden || (!$('#player').hidden && !P.mini)) return;
    if (!dl.hidden) {
      if (k === 'Escape' || k === 'BrowserBack' || k === 'Backspace') { stop(); closeDl(); }
      else if (ARROWS.includes(k)) { stop(); if (!dl.contains(ae)) { const b = $('button', dl); b && b.focus(); } else { spatial(e, [dl]); document.activeElement.scrollIntoView({ block: 'nearest' }); } }
      else if ((k === 'Enter' || k === ' ') && ae && dl.contains(ae)) { stop(); ae.click(); }
      return;
    }
    if (tab !== 'home' || !homeOn()) return;
    if (!hc && ae && ae.closest('.vl-q')) {
      const inp = ae.tagName === 'INPUT';
      if (k === 'Escape' || k === 'BrowserBack') { stop(); return searchClose(); }
      if (inp && (k === 'Enter' || k === 'ArrowDown')) { stop(); cq = ae.value.trim(); if (cq) searchRun(); if (!LF.length) return; ae.blur(); choose(li2 < 0 ? 0 : li2); return focusCard(); }
      if (k === 'ArrowUp') { stop(); return $('.vh-cat .on', root).focus({ preventScroll: true }); }
      if (inp && k === 'ArrowRight' && ae.selectionStart === ae.value.length) { stop(); return $('.vl-x', root).focus({ preventScroll: true }); }
      if (!inp && k === 'ArrowLeft') { stop(); return $('.vl-q input', root).focus({ preventScroll: true }); }
      if (!inp && k === 'ArrowDown') { stop(); return focusCard(); }
      e.stopImmediatePropagation(); return;
    }
    if (!hc && cq != null && (k === 'Escape' || k === 'BrowserBack')) { stop(); return searchClose(); }
    if (!hc && k.length === 1 && /[\p{L}\p{N}]/u.test(k) && !e.ctrlKey && !e.altKey && !e.metaKey && !(ae && ae.tagName === 'INPUT')) { stop(); return searchOpen(k); }
    if (k === '/') { stop(); return setTab('search'); }
    if (!hc && ae && ae.classList.contains('vl-l')) {
      if (k === 'Enter' || k === ' ') { stop(); return watch(); } const j = { ArrowDown: 1, ArrowUp: -1, PageDown: 10, PageUp: -10 }[k], pg = Math.abs(j || 0) > 1;
      if (j && (pg || (LF[li2 + j]))) { stop(); return choose(li2 + j); } if (k === 'Home' || k === 'End') { stop(); return choose(k === 'Home' ? 0 : LF.length - 1); }
    }
    if (!ARROWS.includes(k)) return; stop();
    if (!hc) {
      const f = q => { const b = $(q, root); if (b) b.focus({ preventScroll: true }); }, on = q => ae && ae.closest(q), bs = $$('.vh-ln button', root), i = bs.indexOf(ae);
      if (on('.vl-l')) return k === 'ArrowDown' ? f('.vh-dock button') : k === 'ArrowUp' || k === 'ArrowLeft' ? f(cq != null ? '.vl-q input' : '.vl-c .on') : f('.vh-ln button');
      if (on('.vl-b')) return k === 'ArrowDown' ? f('.vl-l') : k === 'ArrowUp' ? f('.vh-cat .on') : k === 'ArrowRight' ? f('.vl-c button') : null;
      if (on('.vl-c')) { if (k === 'ArrowLeft' && !ae.previousSibling) return f('.vl-b'); if (k === 'ArrowDown') return f('.vl-l'); if (k === 'ArrowUp') return f('.vh-cat .on'); const b = ae[k === 'ArrowRight' ? 'nextSibling' : 'previousSibling']; if (b) { setCat(b.dataset.c); b.focus({ preventScroll: true }); } return; }
      if (i >= 0) { if (k === 'ArrowRight') return bs[i + 1] && bs[i + 1].focus(); if (k === 'ArrowDown') return f('.vh-dock button'); if (k === 'ArrowLeft' && i) return bs[i - 1].focus(); return f('.vl-l'); }
      if (on('.vh-cat') && k === 'ArrowDown') return f(cq != null ? '.vl-q input' : '.vl-c .on');
      if (on('.vh-dock') && k === 'ArrowUp') return f('.vl-l');
    }
    if (ae && ae.classList.contains('vh-k') && (k === 'ArrowLeft' || k === 'ArrowRight')) { pick(at[hc] + (k === 'ArrowLeft' ? -1 : 1)); return focusCard(); }
    const R = [[...$$('.vh-cat button', root), $('.vh-acc', root)], $$('.vh-hero button', root), [$('.vh-k.sel', root)], $$('.vh-dock button', root).filter(b => b.offsetWidth)].map(r => r.filter(b => b && !b.hidden)), y = R.findIndex(r => r.includes(ae));
    if (y < 0) return focusCard(); const x = R[y].indexOf(ae);
    if (k === 'ArrowLeft' || k === 'ArrowRight') { const n = R[y][x + (k === 'ArrowLeft' ? -1 : 1)]; if (n) { n.focus({ preventScroll: true }); if (!y && R[y].indexOf(n) < 3) go_(R[y].indexOf(n)); } return; }
    const to = R[y + (k === 'ArrowUp' ? -1 : 1)]; if (!to) return;
    if (y === 1 && k === 'ArrowUp') return $('.vh-cat .on', root).focus({ preventScroll: true });
    if (to[0].classList.contains('vh-k')) return focusCard(); if (to[0].classList.contains('vh-go')) return to[0].focus({ preventScroll: true });
    const c = ae.getBoundingClientRect(), cx = c.left + c.width / 2, near = to.map(b => { const q = b.getBoundingClientRect(); return [Math.abs(q.left + q.width / 2 - cx), b]; }).sort((p, q) => p[0] - q[0])[0][1]; near.focus({ preventScroll: true });
  }, true);

  /* ---------- telefon (yatay) ve TV kutusu: tek satır üst menü, solda kategoriler, sağda afişler ---------- */
  const KM = () => innerWidth > innerHeight && innerHeight <= 640, inner_ = () => KM() && tab !== 'home';
  const kb = document.createElement('div'); kb.id = 'kb'; kb.hidden = true;
  kb.innerHTML = `<button class="kbk" data-kb="back" aria-label="Geri"><svg viewBox="0 0 24 24"><path d="M15 5 8 12l7 7"/></svg></button><div class="kbt">${TABK.map((t, i) => `<button data-kb="${t}">${TNAME[i]}</button>`).join('')}</div><h1 class="kbh"></h1><label class="kbq">${GLASS}<input type="text" enterkeyhint="search" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Ara"><button type="button" data-kb="x" aria-label="Aramayı kapat"><svg viewBox="0 0 24 24"><path d="M6 6 18 18M18 6 6 18"/></svg></button></label><button class="kbi" data-kb="find" aria-label="Ara">${GLASS}</button><button class="kbi kbs" data-kb="sort" aria-label="A'dan Z'ye sırala"><svg viewBox="0 0 24 24"><path d="M4 7h16M4 12h10M4 17h5"/></svg></button>`;
  $('#app').prepend(kb);
  const kin = $('.kbq input', kb); let kopen = false, kt = 0, kgeo = '', kcat = null; /* arama bütün bölümde; kapanınca eski kategoriye dönülür */
  const kfind = v => { if (v.trim()) { if (cat !== '*') { kcat = cat; cat = '*'; } } else if (kcat != null) { cat = kcat; kcat = null; } query = v; $('#qin').value = v; buildView(); };
  $('#cats').addEventListener('click', () => { kcat = null; }, true);
  const kbDraw = () => {
    const on = inner_(), was = document.documentElement.classList.contains('kmp'); document.documentElement.classList.toggle('kmp', on); kb.hidden = !on;
    const ps = $('#plsel'), want = on ? kb : $('#top'); if (ps && ps.parentNode !== want) want.insertBefore(ps, on ? $('.kbs', kb) : $('#sortb'));
    if (on) { const m = TABK.includes(tab), gen = tab === 'search'; kb.classList.toggle('q', kopen || gen); $('.kbt', kb).hidden = !m; $('.kbh', kb).textContent = m || gen ? '' : tab === 'fav' ? 'Favoriler' : tab === 'hist' ? 'Geçmiş' : '';
      $$('.kbt button', kb).forEach(b => b.classList.toggle('on', b.dataset.kb === tab)); $('.kbs', kb).classList.toggle('on', sort === 'az'); $('.kbs', kb).hidden = $('[data-kb=find]', kb).hidden = !m; kin.placeholder = gen ? 'Kanal, film ya da dizi ara' : tab === 'live' ? 'Kanal adı yaz' : tab === 'series' ? 'Dizi adı yaz' : 'Film adı yaz'; }
    if (on !== was && tab !== 'home') { layout(); lastRange = ''; paint(true); }
  };
  const kclose = () => { kopen = false; kin.value = ''; kin.blur(); if (query) kfind(''); kbDraw(); };
  const oLay = layout; layout = function () {
    oLay(); if (!inner_()) return;
    if (tab === 'live') { const w = $('#list').clientWidth || 500, gap = 8; L.grid = true; L.cols = Math.max(1, Math.round(w / 255)); L.cardW = (w - 6 - gap * (L.cols - 1)) / L.cols; L.rowH = Math.round(Math.max(60, Math.min(72, innerHeight * .135))); $('#vs').style.height = Math.ceil(view.length / L.cols) * L.rowH + 'px'; const g = 'l' + L.cols + '|' + Math.round(L.cardW); if (g !== kgeo) { kgeo = g; lastRange = ''; requestAnimationFrame(() => { if (inner_()) paint(true); }); } return; }
    if (!L.grid) return;
    /* TV'de üç, telefonda iki sıra afiş tam sığsın */
    const w = $('#list').clientWidth || 500, h = $('#list').clientHeight || 300, gap = 10, want = (h / (innerHeight > 440 ? 3 : 2) - gap) / 1.5;
    L.cols = Math.max(3, Math.min(10, Math.round((w - 6 + gap) / (want + gap)))); L.cardW = (w - 6 - gap * (L.cols - 1)) / L.cols; L.rowH = Math.round(L.cardW * 1.5 + gap);
    $('#vs').style.height = Math.ceil(view.length / L.cols) * L.rowH + 'px';
    const g = L.cols + '|' + L.rowH; if (g !== kgeo) { kgeo = g; lastRange = ''; requestAnimationFrame(() => { if (inner_()) paint(true); }); }
  };
  /* kategorilerde önce Türkiye */
  const oCats = getCats; getCats = function () { const l = oCats(); if (l._tr) return l; const tr = g => { const p = window.pcCat ? pcCat(g, tab) : { land: '' }; return p.land === 'TR' ? 0 : p.land ? 2 : 1; }; l.map((x, i) => [tr(x[0]), i, x]).sort((p, q) => p[0] - q[0] || p[1] - q[1]).forEach((r, i) => { l[i] = r[2]; }); l._tr = 1; return l; };
  /* bütün kanallar: logo, ad, şu anki program */
  const oCard = cardHtml; cardHtml = function (x, i) {
    if (tab !== 'live' || !inner_()) return oCard(x, i);
    const nn = nowNext(x), c = nn && nn.cur, a = esc(abbr(x.n));
    return `<div class="card kch${zone === 'list' && i === li ? ' fcs' : ''}${favs.has(x.k) ? ' isf' : ''}" data-i="${i}" style="width:${L.cardW}px;height:${L.rowH - 8}px"><i class="vl-g">${x.l ? `<img src="${esc(x.l)}" loading="lazy" referrerpolicy="no-referrer" alt="" onerror="this.replaceWith(document.createTextNode(this.dataset.a))" data-a="${a}">` : a}</i><div><b class="${x.n.length > 30 ? 'lo' : ''}">${esc(x.n)}</b>${c && c[2] ? `<small>${esc(c[2])}</small>` : ''}</div>${STAR}${c ? `<u style="width:${Math.max(0, Math.min(100, (Date.now() - c[0]) / (c[1] - c[0]) * 100))}%"></u>` : ''}</div>`;
  };
  const oTab2 = setTab; setTab = function (t) { kopen = false; kcat = null; kin.value = ''; oTab2(t); kbDraw(); if (inner_()) { if (t === 'search') setTimeout(() => kin.focus(), 80); else if (tab !== 'home') { layout(); if (t === 'live') kgo(cur ? cur.k : LS.get('stch', '')); lastRange = ''; paint(true); } } };
  const kgo = k => { const i = view.findIndex(x => x.k === k); if (i > 0) { li = i; $('#list').scrollTop = Math.max(0, Math.floor(i / L.cols) * L.rowH - $('#list').clientHeight / 2 + L.rowH / 2); } };
  const oClose2 = doClose; doClose = function () { const it = P.item; oClose2(); if (it && it.kind === 'live') { LS.set('stch', it.k); if (tab === 'live' && inner_()) { cur = it; sig = ''; kgo(it.k); lastRange = ''; paint(true); } } };
  addEventListener('resize', kbDraw);
  if (window.ResizeObserver) new ResizeObserver(() => { if (inner_() && $('#list').clientWidth) { layout(); lastRange = ''; paint(true); } }).observe($('#list'));
  kin.oninput = () => { clearTimeout(kt); kt = setTimeout(() => kfind(kin.value), 180); };
  kb.addEventListener('click', e => {
    const b = e.target.closest('[data-kb]'); if (!b) return; const k = b.dataset.kb;
    if (k === 'back') setTab('home'); else if (k === 'find') { kopen = true; kbDraw(); kin.focus(); }
    else if (k === 'x') { e.preventDefault(); if (tab === 'search') setTab('home'); else { kclose(); if (kbd) focusCat(); } }
    else if (k === 'sort') { sort = sort === 'az' ? 'def' : 'az'; buildView(); kbDraw(); toast(sort === 'az' ? 'A\'dan Z\'ye sıralandı' : 'Listedeki sıraya dönüldü', 1600); }
    else if (k !== tab) setTab(k);
  });
  window.addEventListener('keydown', e => {
    if (e.defaultPrevented || !inner_() || !$('#modal').hidden || !$('#otabar').hidden || !$('#welcome').hidden || !$('#pcd').hidden || !$('#pcs').hidden || !dl.hidden || P.exoActive || (!$('#player').hidden && !P.mini)) return;
    const k = e.key, ae = document.activeElement, stop = () => { kbd = true; e.preventDefault(); e.stopImmediatePropagation(); }, bs = $$('button,select', kb).filter(b => b.offsetWidth), top = () => { zone = 'ui'; const p = $('#rows .fcs'); if (p) p.classList.remove('fcs'); (kopen || tab === 'search' ? $('.kbq [data-kb=x]', kb) : $('.kbt .on', kb) || bs[0]).focus({ preventScroll: true }); };
    if (zone === 'list') { if (k === 'ArrowUp' && li < L.cols) { stop(); top(); } return; }
    if (ae === kin) {
      if (k === 'Enter' || k === 'ArrowDown') { stop(); clearTimeout(kt); if (query !== kin.value) kfind(kin.value); kin.blur(); if (view.length) enterList(); }
      else if (k === 'Escape' || k === 'BrowserBack') { stop(); tab === 'search' ? setTab('home') : kclose(); }
      else if (k === 'ArrowRight' && kin.selectionStart === kin.value.length) { stop(); $('.kbq [data-kb=x]', kb).focus(); }
      else e.stopImmediatePropagation(); return;
    }
    if (ae && kb.contains(ae)) {
      const i = bs.indexOf(ae);
      if (k === 'ArrowLeft' && ae.dataset.kb === 'x') { stop(); kin.focus(); }
      else if (k === 'ArrowLeft' || k === 'ArrowRight') { stop(); const n = bs[i + (k === 'ArrowLeft' ? -1 : 1)]; n && n.focus(); }
      else if (k === 'ArrowUp') stop();
      else if (k === 'ArrowDown') { stop(); NOCAT.includes(tab) || i > bs.length - 4 && i > 3 ? enterList() : focusCat(); }
      return;
    }
    if (k === 'ArrowUp' && ae && ae.closest('#cats') && ae === $('#cats .cat')) { stop(); top(); }
  }, true);

  /* ana ekranda geri: sormadan çıkma */
  const oBack2 = handleBack; handleBack = function () {
    if (inner_() && kopen && $('#modal').hidden && $('#pcd').hidden && $('#player').hidden && !P.exoActive) { kclose(); return true; }
    if (oBack2()) return true; if (!OG_APK || !$('#welcome').hidden) return false;
    openModal('<div class="cik"><h2>OG Player\'dan çıkılsın mı?</h2><div><button class="btn sec" data-act="kal">Vazgeç</button><button class="btn" data-act="cik">Çık</button></div></div>');
    $('#sheet').onclick = e => { const b = e.target.closest('[data-act]'); if (!b) return; closeModal(); if (b.dataset.act === 'cik') Capacitor.Plugins.App.exitApp(); else if (kbd) focusCard(); };
    setTimeout(() => { const b = $('#sheet [data-act=kal]'); b && b.focus(); }, 30); return true;
  };
  const wl = () => { const g = $('#welcome .wbrand .lgo'), n = $('#welcome .wname'); if (g) { const d = document.createElement('div'); d.className = 'wlogo'; d.innerHTML = LOGO(); g.replaceWith(d); if (n) n.remove(); } }; wl(); new MutationObserver(wl).observe($('#welcome'), { childList: true, subtree: true });
  if (tab === 'home') renderHome(); else renderNav();
})();
