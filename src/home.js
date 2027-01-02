
/* ============ Ana ekran, menü ışığı ve İndirilenler (yalnızca Windows, v3.2.0) ============ */
if (window.OG_PC !== 0) (() => {
  const $$ = (s, r = document) => [...r.querySelectorAll(s)], still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const narrow = () => innerWidth < 761 && innerHeight > innerWidth;
  let lid = 0;
  const LOGO = () => { const i = 'vlg' + (++lid); return `<svg viewBox="0 0 430 100" aria-label="OG Player"><defs><linearGradient id="${i}" x1="0" y1="1" x2="1" y2="0"><stop stop-color="#3c83ff"/><stop offset=".5" stop-color="#2f7bff"/><stop offset="1" stop-color="#5ff3e4"/></linearGradient></defs><path d="M76.9 23.1A38 38 0 1 0 88 50" fill="none" stroke="url(#${i})" stroke-width="15" stroke-linecap="round"/><path d="M42 33.500v33a3.500 3.500 0 0 0 5.300 3L74 53a3.500 3.500 0 0 0 0-6L47.300 30.500a3.500 3.500 0 0 0-5.300 3z" fill="#fff"/><text x="122" y="71" font-family="Outfit,sans-serif" font-size="60" font-weight="300" letter-spacing="-.5" fill="#fff"><tspan font-weight="800">OG</tspan><tspan dx="14">Player</tspan></text></svg>`; };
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

  /* ---------- ana ekran ---------- */
  const TABK = ['live', 'movie', 'series'], TNAME = ['Canlı TV', 'Filmler', 'Diziler'];
  let root = null, sig = '', cur = null;
  const homeOn = () => root && root.isConnected && tab === 'home' && !P.exoActive && !$('#home').hidden && $('#player').hidden && $('#pcd').hidden && $('#pcs').hidden && dl.hidden && $('#welcome').hidden;
  /* son izlenen kanallar */
  let rc = LS.get('rc', []); if (!rc.length && LS.get('stch', '')) rc = [LS.get('stch', '')];
  const oLoad = loadItem; loadItem = function (it) { if (it && it.kind === 'live' && !(window.pcHidden && pcHidden(it))) { rc = [it.k, ...rc.filter(k => k !== it.k)].slice(0, 40); LS.set('rc', rc); } return oLoad(it); };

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
  const STAR = '<svg class="st" viewBox="0 0 24 24"><path d="M12 2.500 15 9l7 .8-5.200 4.700 1.500 7L12 18l-6.300 3.500 1.500-7L2 9.800 9 9z"/></svg>';
  const GLASS = '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M16.500 16.500 21 21"/></svg>';
  const IK = { tv: '<rect x="2" y="4" width="20" height="13" rx="1.200"/><path d="M7 19.800h10M10.200 8v5l4.200-2.500z"/>', film: '<path d="M3.500 10.500h17V19a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1zM3.500 10.500 2.700 7 19 3.200l.8 3.400zM7 6.100l2.300 3M12 4.900l2.300 3.100M7.500 10.500l-1.700 3.200M12.500 10.500l-1.700 3.200M17.500 10.500l-1.700 3.200M3.500 13.700h17"/>', dizi: '<rect x="3" y="8.500" width="18" height="12" rx="1.200"/><path d="M5 6h14M7.500 3.500h9M10.500 12v5l4.200-2.500z"/>', ara: '<circle cx="10.500" cy="10.500" r="6.500"/><path d="M15.500 15.500 21 21"/>', ayar: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>', liste: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>', yildiz: '<path d="m12 3.500 2.600 5.400 5.900.8-4.300 4.100 1 5.900-5.200-2.800-5.200 2.800 1-5.900L3.500 9.700l5.900-.8z"/>', dev: '<path d="M4.200 8A9 9 0 1 1 3 12.500M4 3.800V8h4.200M10.300 9.200v5.600l4.500-2.800z"/>', yeni: '<path d="M12 3.500c.7 5 3.500 7.800 8.500 8.500-5 .7-7.800 3.500-8.500 8.500-.7-5-3.500-7.800-8.500-8.500 5-.7 7.800-3.500 8.500-8.500zM19 3v3.500M17.300 4.700h3.500"/>', ind: '<circle cx="12" cy="12" r="9"/><path d="M12 7.500v8.500M8.500 12.700 12 16l3.500-3.300"/>', oyn: '<path fill="currentColor" d="M8 5.500v13l10.500-6.500z"/>', cop: '<path d="M4.500 7h15M9.500 7V4.500h5V7M6.500 7l.8 12.500h9.400L17.500 7M10.300 10.500v5.500M13.700 10.500v5.500"/>', geri: '<path d="M20 12H5M11 6l-6 6 6 6"/>' };
  const DU = { star: '<path d="M12 2.3c.5 0 .9.3 1.1.7l2.5 5.2 5.7.8c1 .1 1.4 1.4.7 2.1l-4.1 4 1 5.7c.2 1-.9 1.8-1.8 1.3L12 19.4l-5.1 2.7c-.9.5-2-.3-1.8-1.3l1-5.7-4.1-4c-.7-.7-.3-2 .7-2.1l5.7-.8L10.9 3c.2-.4.6-.7 1.1-.7z"/>', play: '<path d="M7.5 5.2v13.6c0 1 1.1 1.6 2 1l10.3-6.8a1.2 1.2 0 0 0 0-2L9.5 4.2c-.9-.6-2 0-2 1z"/>', yeni: '<path d="M10.5 4c.8 5.6 3.9 8.7 9.5 9.5-5.6.8-8.7 3.9-9.5 9.5C9.7 17.4 6.6 14.3 1 13.5 6.6 12.7 9.7 9.6 10.5 4z"/><path class="h" d="M19 1c.4 2.5 1.5 3.6 4 4-2.5.4-3.6 1.5-4 4-.4-2.5-1.5-3.6-4-4 2.5-.4 3.6-1.5 4-4z"/>', ind: '<path class="h" d="M3 14.5h4.5l1.7 2.3h5.6l1.7-2.3H21V18a3.5 3.5 0 0 1-3.5 3.5h-11A3.5 3.5 0 0 1 3 18z"/><path d="M10.7 3.8a1.3 1.3 0 0 1 2.6 0v6h2.5c.8 0 1.2.9.7 1.5l-3.8 4a1 1 0 0 1-1.4 0l-3.8-4c-.5-.6-.1-1.5.7-1.5h2.5z"/>' }, du = n => `<svg class="du" viewBox="0 0 24 24" aria-hidden="true">${DU[n]}</svg>`;
  const ic = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${IK[n]}</svg>`;
  /* ---------- kanal logoları: önce net arşiv, yoksa listenin logosu (beyaz zemini silinir), o da yoksa kanalın adı ---------- */
  const TVI = {}, TVM = new Map(), RAW = 'https://raw.githubusercontent.com/tv-logo/tv-logos/main/countries/';
  const lkey = s => String(s || '').replace(/İ/g, 'i').toLowerCase().replace(/ı/g, 'i').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/&/g, 'and').replace(/\+/g, 'plus').replace(/[^a-z0-9]/g, '');
  const tvIdx = c => { if (TVI[c]) return TVI[c]; const m = TVI[c] = new Map(); for (const s of (TVL.f[c] || '').split(' ')) { const k = lkey(s.split('/').pop()); if (!m.has(k)) m.set(k, s); } for (const [k, s] of [...m]) { const q = k.replace(/hd$/, ''); if (q !== k && q.length > 2 && !m.has(q)) m.set(q, s); } return m; };
  /* net logo arşivi (github.com/tv-logo/tv-logos): kişisel kopyada açık; herkese giden sürümde arşiv sahibinden izin gelince version.json içindeki "logo" ile açılır */
  const TVON = !!(LS.get('tvl', 0) || LS.get('tvr', 0)), arch = x => TVON ? archU(x) : '';
  function archU(x) {
    if (!x || !x.n) return ''; const id = x.n + '|' + (x.g || ''); if (TVM.has(id)) return TVM.get(id);
    const pm = /^\s*[\[(]?([A-Z]{2})[\])]?\s*[:|\-]/.exec(x.n); let c = pm ? pm[1] : (window.pcCat && pcCat(x.g || '', 'live').land) || ''; if (c === 'EN' || c === 'GB') c = 'UK';
    const k = lkey(chName(x.n)[0]), T = [k, k.replace(/tv$/, ''), k + 'tv', k.replace(/^tv/, '')].filter(v => v.length > 2 || v === k); let u = '';
    if (k && TVL.dir[c]) { const m = tvIdx(c); for (const v of T) if (m.has(v)) { u = RAW + TVL.dir[c][0] + '/' + m.get(v) + '-' + TVL.dir[c][1] + '.png'; break; } }
    if (!u && (c === 'TR' || !c)) for (const v of T) if (TVL.x[v]) { u = RAW + TVL.x[v] + '.png'; break; }
    TVM.set(id, u); return u;
  }
  window.ogLogo = x => arch(x) || x.l || '';
  /* logoyu inceler: zemini siler, kırpar, karta uyacak rengi bulur */
  async function logoFx(src) {
    const buf = src.startsWith(RAW) ? await (await fetch(src).then(r => { if (!r.ok) throw 0; return r; })).arrayBuffer() : await netGet(src);
    const bmp = await createImageBitmap(new Blob([buf])), S_ = Math.min(1, 340 / Math.max(bmp.width, bmp.height)), W = Math.max(1, Math.round(bmp.width * S_)), H = Math.max(1, Math.round(bmp.height * S_));
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const cx = cv.getContext('2d', { willReadFrequently: true }); cx.imageSmoothingQuality = 'high'; cx.drawImage(bmp, 0, 0, W, H);
    const im = cx.getImageData(0, 0, W, H), d = im.data, N = W * H, mn = i => Math.min(d[i], d[i + 1], d[i + 2]), mx = i => Math.max(d[i], d[i + 1], d[i + 2]);
    const box = () => { let a = W, b = -1, c = H, e = -1; for (let y = 0, i = 3; y < H; y++) for (let x = 0; x < W; x++, i += 4) if (d[i] > 40) { if (x < a) a = x; if (x > b) b = x; if (y < c) c = y; if (y > e) e = y; } return b < 0 ? null : [a, c, b - a + 1, e - c + 1]; };
    let bx = box(); if (!bx || bx[2] < 8 || bx[3] < 8) throw 0;
    /* kenarın orta kısımları: beyaz kutu mu, düz renk mi, zaten zeminsiz mi */
    let op = 0, wh = 0, n = 0; const col = [0, 0, 0], smp = [], [X, Y, BW, BH] = bx, q = Math.max(1, Math.round(Math.min(BW, BH) * .025));
    const at = (x, y) => { const i = (y * W + x) * 4; n++; if (d[i + 3] > 235) { op++; if (mn(i) > 228) wh++; smp.push(i); for (let c = 0; c < 3; c++) col[c] += d[i + c]; } };
    for (let t = .25; t <= .75; t += .02) { const x = X + Math.round(BW * t), y = Y + Math.round(BH * t); at(x, Y + q); at(x, Y + BH - 1 - q); at(X + q, y); at(X + BW - 1 - q, y); }
    const plate = wh / n > .8; let bg = '';
    if (!plate && op / n > .95) { for (let c = 0; c < 3; c++) col[c] = Math.round(col[c] / op); if (smp.every(i => Math.abs(d[i] - col[0]) + Math.abs(d[i + 1] - col[1]) + Math.abs(d[i + 2] - col[2]) < 60)) bg = `rgb(${col})`; }
    if (plate) {
      const f = new Uint8Array(N), st = []; const ok_ = p => { const i = p * 4, a = d[i + 3]; return a < 40 || mn(i) > 234 || (a < 250 && mn(i) > 180); }, add = p => { if (!f[p] && ok_(p)) { f[p] = 1; st.push(p); } };
      for (let x = 0; x < W; x++) { add(x); add((H - 1) * W + x); } for (let y = 0; y < H; y++) { add(y * W); add(y * W + W - 1); }
      while (st.length) { const p = st.pop(), x = p % W; if (x) add(p - 1); if (x < W - 1) add(p + 1); if (p >= W) add(p - W); if (p < N - W) add(p + W); }
      for (let p = 0; p < N; p++) { const i = p * 4; if (f[p]) { d[i + 3] = 0; continue; } const x = p % W; if ((x && f[p - 1]) || (x < W - 1 && f[p + 1]) || (p >= W && f[p - W]) || (p < N - W && f[p + W])) { const a = Math.max(.05, Math.min(1, (255 - mn(i)) / 110)); for (let c = 0; c < 3; c++) d[i + c] = Math.max(0, Math.min(255, (d[i + c] - 255 * (1 - a)) / a)); d[i + 3] = Math.round(a * d[i + 3]); } }
      bx = box(); if (!bx || bx[2] < 8 || bx[3] < 8) throw 0;
    }
    let tot = 0, dark = 0, sat = 0, R = 0, G = 0, B = 0; for (let i = 0; i < d.length; i += 8) if (d[i + 3] > 90) { tot++; const a = mx(i), s = a - mn(i); if (a < 78) dark++; if (s > 70) { sat++; R += d[i]; G += d[i + 1]; B += d[i + 2]; } }
    if (!tot) throw 0; let w = !bg && dark / tot > .34;
    /* koyu yazılı logo: beyaz kutu koymak yerine koyu gri kısımları beyaza çevir (içinde zaten beyaz yazı varsa dokunma) */
    if (w) { let li = 0; for (let i = 0; i < d.length; i += 8) if (d[i + 3] > 90 && mn(i) > 205) li++; if (li / tot < .13) { w = false; for (let i = 0; i < d.length; i += 4) { const a = mx(i); if (d[i + 3] && a < 200 && a - mn(i) < 46) d[i] = d[i + 1] = d[i + 2] = Math.round(255 - a * .2); } } }
    cx.putImageData(im, 0, 0);
    const o = document.createElement('canvas'); o.width = bx[2]; o.height = bx[3]; o.getContext('2d').drawImage(cv, bx[0], bx[1], bx[2], bx[3], 0, 0, bx[2], bx[3]);
    const bl = await new Promise(r => o.toBlob(r)); return { u: URL.createObjectURL(bl), ar: bx[2] / bx[3], bg, w, t: sat / tot > .6 || sat / tot < .03 ? '170,180,230' : [R / sat, G / sat, B / sat].map(Math.round).join() };
  }
  const FX = new Map(), fxWait = []; let fxRun = 0;
  const lgStyle = f => f.bg ? `background:${f.bg}` : f.w ? 'background:linear-gradient(#fff,#ecf1f8)' : `background:radial-gradient(90% 90% at 50% 42%,rgba(${f.t},.34),transparent),linear-gradient(160deg,#1c55d0,#0b2f93)`;
  const lgImg = f => `<img src="${f.raw ? esc(f.u) : f.u}" alt="" draggable="false" ${f.raw ? 'referrerpolicy="no-referrer" onerror="this.parentNode.classList.add(\'no\');this.remove()"' : ''} style="width:${Math.round(Math.min(.84, .8 * f.ar / 1.36, Math.sqrt(.46 * f.ar / 1.36)) * 100)}%">`;
  const fxPut = (k, f) => { FX.set(k, f); for (const e of $$('.ogl[data-u]')) if (e.dataset.u === k) { if (f.no) e.classList.add('no'); else { e.style.cssText = lgStyle(f); e.insertAdjacentHTML('beforeend', lgImg(f)); } delete e.dataset.u; } };
  async function fxPump() {
    while (fxRun < 4 && fxWait.length) {
      const [k, a, l] = fxWait.pop(); if (FX.get(k) !== 1) continue; if (!$$('.ogl[data-u]').some(e => e.dataset.u === k)) { FX.delete(k); continue; }
      fxRun++; (async () => { let f = null; for (const s of [a, l]) if (s && !f) { try { f = await logoFx(s); } catch { } } fxPut(k, f || (l ? { u: l, raw: 1, ar: 1.3, t: '170,180,230' } : { no: 1 })); })().finally(() => { fxRun--; fxPump(); });
    }
  }
  const logoBox = window.ogBox = x => {
    const a = arch(x), k = a + '|' + (x.l || ''), f = FX.get(k), nm = chName(x.n)[0], tx = `<s class="${nm.length > 9 ? 'm' : ''}">${esc(nm)}</s>`;
    if (!a && !x.l) return `<span class="ogl no">${tx}</span>`;
    if (f && f !== 1) return f.no ? `<span class="ogl no">${tx}</span>` : `<span class="ogl" style="${lgStyle(f)}">${tx}${lgImg(f)}</span>`;
    if (!f) { FX.set(k, 1); fxWait.push([k, a, x.l]); clearTimeout(logoBox.t); logoBox.t = setTimeout(fxPump, 30); } return `<span class="ogl" data-u="${esc(k)}">${tx}</span>`;
  };
  /* Canlı TV kartındaki sekiz kanal: önce son izlenenler, yoksa favoriler ve listenin başı */
  /* aynı kanalın 4K, Full HD, HD, yedek kopyaları tek kanal sayılır; en son izlenen kopya kalır */
  const sameKey = x => [archU(x), lkey(chName(x.n)[0].replace(/\b(yedek|backup|alternatif|sd|hq|uhd|fhd|hd|4k|8k|hevc|h\.?265|h\.?264|raw|50\s?fps|60\s?fps)\b|\(.*?\)|\[.*?\]/gi, ' ').replace(/[+*]+\s*$/, ''))].filter(Boolean);
  function quick() {
    const by = new Map(), want = new Set(rc), o = [], has = new Set(); for (const x of data.live) if (want.has(x.k)) by.set(x.k, x);
    const put = x => { if (!x || o.length > 7 || !ok(x)) return; const k = sameKey(x); if (k.some(v => has.has(v))) return; k.forEach(v => has.add(v)); o.push(x); };
    rc.forEach(k => put(by.get(k)));
    if (o.length < 8 && favs.size) for (const x of data.live) { if (o.length > 7) break; if (favs.has(x.k)) put(x); }
    if (o.length < 8) { const tr = x => window.pcCat && pcCat(x.g || '', 'live').land === 'TR'; for (const f of [tr, () => true]) for (const x of data.live) { if (o.length > 7) break; if (x.l && f(x)) put(x); } }
    return o;
  }
  const drawQuick = () => { const o = quick(), b = $('.ev-q', root); b.innerHTML = o.map(x => `<button data-r="${esc(x.k)}" aria-label="${esc(x.n)}">${logoBox(x)}</button>`).join(''); };
  /* kartlardaki iki afiş: listedeki en yeniler; açılmayan afiş atlanır */
  const ftok = {}, pimg = u => new Promise(res => { const i = new Image(), t = setTimeout(() => res(null), 7000); i.referrerPolicy = 'no-referrer'; i.decoding = 'async'; i.alt = ''; i.draggable = false; i.onload = () => { clearTimeout(t); res(i.naturalWidth > 60 && i.naturalHeight > i.naturalWidth ? i : null); }; i.onerror = () => { clearTimeout(t); res(null); }; i.src = u; });
  async function fan(t) {
    const me = ftok[t] = (ftok[t] || 0) + 1, all = data[t], seen = new Set(), c = [], put = x => { if (x && x.l && !seen.has(x.l) && ok(x)) { seen.add(x.l); c.push(x); } };
    newOf(t).list.slice(0, 40).forEach(put); for (let j = 0; j < 40 && all.length; j++) put(all[(j * 131) % all.length]);
    const got = []; for (const x of c.slice(0, 24)) { if (got.length > 1) break; const u = post(x.l), i = await pimg(u) || (u !== x.l && await pimg(x.l)); if (me !== ftok[t] || !root) return; if (i) { i.className = 'f' + got.length; got.push(i); const b = $('.ev-f[data-f="' + t + '"]', root); b && b.prepend(i); } }
  }
  function account() {
    const pl = curPl(); if (pl && pl.type === 'xtream' && pl.info && pl.info.exp) { const d = Math.ceil((pl.info.exp * 1000 - Date.now()) / 864e5), s = new Date(pl.info.exp * 1000).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }); return [d > 0 ? 'Abonelik bitişi: ' + s : 'Abonelik süresi doldu', d <= 7]; }
    return [pl ? pl.name : playlists.length ? playlists.length + ' liste' : '', false];
  }
  const when = ts => { if (!ts) return 'Listeyi yenile'; const d = new Date(ts), h = d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }), g = Math.floor((new Date().setHours(0, 0, 0, 0) - new Date(ts).setHours(0, 0, 0, 0)) / 864e5); return 'Liste son yenileme: ' + (g < 1 ? 'bugün ' : g === 1 ? 'dün ' : d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' }) + ' ') + h; };
  function small() {
    const [t, bad] = account(), a = $('.ev-a', root), pl = curPl(); a.textContent = t; a.classList.toggle('bad', bad); a.hidden = !t;
    $('.ev-y', root).textContent = when(pl ? pl.updated : Math.max(0, ...playlists.map(p => p.updated || 0)));
const put = (q, n) => { const e = $(`.ev-k[data-q=${q}] em`, root); e.hidden = !n; e.textContent = n > 99 ? "99+" : n; }, on = Object.keys(dlActive).length;
    put('fav', favs.size); put('hist', contList(['movie', 'series']).length); put('yeni', TABK.reduce((a, t) => a + newOf(t).list.length, 0)); put('dl', doneL().length + on); $('.ev-k[data-q=dl] em', root).classList.toggle('on', on > 0);
  }
  const NM = n => n.toLocaleString('tr-TR');
  skinHome28 = function (h) {
    const s = [activePid, data.live.length, data.movie.length, data.series.length, newOf('movie').list.length, newOf('series').list.length, window.pcLockSig ? pcLockSig() : ''].join('|');
    if (root && root.isConnected && sig === s) { drawQuick(); small(); return; }
    sig = s; const num = (n, w) => n ? NM(n) + ' ' + w : 'Listende yok';
    h.innerHTML = `<div class="ev"><div class="ev-t">${LOGO()}<div class="ev-s"><b id="hclock"></b><span id="hdate"></span></div><div class="ev-b">${[['search', 'ara', 'Ara'], ['lists', 'liste', 'Listeler'], ['set', 'ayar', 'Ayarlar']].map(([q, i, t]) => `<button data-q="${q}" aria-label="${t}" title="${t}">${ic(i)}</button>`).join('')}</div></div>
      <div class="ev-g"><div class="ev-c ev-l"><button class="ev-m ev-x" data-tab="live">Canlı TV<small>${num(data.live.length, 'kanal')}</small></button><div class="ev-q"></div></div>
      ${[['movie', 'Filmler', 'film', 'v1'], ['series', 'Diziler', 'dizi', 'v2']].map(([k, t, u, a]) => `<button class="ev-c ev-p ${a}" data-tab="${k}"><span class="ev-x">${t}<small>${num(data[k].length, u)}</small></span><span class="ev-f" data-f="${k}"></span></button>`).join('')}</div>
      <div class="ev-n">${[['fav', 'star', 'Favoriler'], ['hist', 'play', 'Devam et'], ['yeni', 'yeni', 'Yeni eklenenler'], ['dl', 'ind', 'İndirilenler']].map(([q, i, t]) => `<button class="ev-k" data-q="${q}">${du(i)}<span>${t}</span><em hidden></em></button>`).join('')}</div>
      <div class="ev-o"><button class="ev-a" data-act="plchoose"></button><button class="ev-y" data-q="upd" title="Listeleri şimdi yenile"></button></div></div>`;
    root = $('.ev', h); drawQuick(); small(); fan('movie'); fan('series');
    root.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.r) { e.stopPropagation(); const q = data.live.filter(ok), i = q.findIndex(x => x.k === b.dataset.r); if (i >= 0) openPlayer(q[i], q, i); }
      else if (b.dataset.q === 'yeni') { e.stopPropagation(); const t = ['movie', 'series', 'live'].find(t => newOf(t).list.length) || 'movie'; setTab(t); cat = '✦'; buildView(); }
    });
  };
  const focusCard = () => { const c = root && $('.ev-m', root); c && c.focus({ preventScroll: true }); };
  const oTab = setTab; setTab = function (t) { oTab(t); if (t === 'home' && kbd) setTimeout(focusCard, 40); };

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
  let jobK = '', speed = null, sel = '';
  const eta = a => { const t = Date.now(); if (!speed || speed.k !== a.k || a.mb < speed.mb) { speed = { k: a.k, mb: a.mb, t }; return ''; } const s = (t - speed.t) / 1000, r = (a.mb - speed.mb) / s; if (s < 4 || r <= 0 || !a.totalMb) return ''; const m = Math.ceil((a.totalMb - a.mb) / r / 60); return m > 90 ? `, yaklaşık ${Math.round(m / 60)} saat kaldı` : `, yaklaşık ${m} dk kaldı`; };
  const pctOf = x => { const p = prog[x.k]; return p && p.d ? Math.min(100, p.t / p.d * 100) : 0; }, seen_ = x => pctOf(x) >= 92;
  const doneL = () => Object.values(dlMeta).filter(x => !hidden(x)).sort((p, q) => (q.ts || 0) - (p.ts || 0));
  const PLACE = window.ogDl ? 'Bilgisayarda, OG Player\'ın indirme klasöründe duruyor.' : 'Cihazda OG Player\'ın kendi alanında duruyor; galeride ve dosyalarda görünmez.';
  const ring = (p, r, w) => `<svg viewBox="0 0 30 30"><circle cx="15" cy="15" r="${r}" stroke-width="${w}"/><circle class="on" cx="15" cy="15" r="${r}" stroke-width="${w}" style="stroke-dasharray:${(6.2832 * r * p / 100).toFixed(1)} 200"/></svg>`;
  const mins = s => { const m = Math.max(1, Math.round(s / 60)), h = Math.floor(m / 60); return ((h ? h + ' saat ' : '') + (m % 60 || !h ? m % 60 + ' dakika' : '')).trim(); };
  const dlName = x => x.rec ? [x.n, 'Canlı yayın kaydı'] : shownOf({ n: x.n, kind: x.kind, sk: x.sk, g: '' });
  const jobTxt = a => dlFail[a.k] && !dlActive[a.k] ? `Yarım kaldı, ${nf(a.mb || 0)} MB indi. ${a.msg || ''}` : a.status === 'queued' ? 'Sırada bekliyor' : a.status === 'waiting' ? 'Bağlantı koptu, yeniden bağlanıyor. İnen kısım duruyor.' : a.pct >= 0 ? `${nf(a.mb)} / ${nf(a.totalMb)} MB${eta(a)}` : a.mb ? nf(a.mb) + ' MB indirildi' : 'Başlıyor';
  const fails_ = () => Object.values(dlFail).filter(x => !dlActive[x.k] && !dlMeta[x.k] && !hidden(x));
  const acts_ = () => Object.values(dlActive).sort((a, b) => (b.status === 'downloading') - (a.status === 'downloading'));
  function jobUi(a) {
    const t = $$('.dq-i', dl).find(e => e.dataset.a === a.k); if (t) { const q = $('.dq-q', t); q.innerHTML = a.status === 'queued' ? '<b>Sırada</b>' : ring(Math.max(0, a.pct), 13, 2) + `<b>${a.pct >= 0 ? '%' + a.pct : '…'}</b>`; }
    if (sel === a.k) { const p = $('.dq-h p', dl); if (p) p.textContent = jobTxt(a); }
  }
  /* seçilen videonun büyük görseli; yoksa afişi bulanık olarak */
  let bgK = '';
  function hero() {
    const a = dlActive[sel], fl = !a && !dlMeta[sel] && dlFail[sel], x = dlMeta[sel] || a || fl, h = $('.dq-h', dl); if (!h || !x) return; const [t, s] = dlName(x), p = prog[x.k], d = p && p.d, c = pctOf(x), on = h.contains(document.activeElement) ? JSON.stringify(document.activeElement.dataset) : '';
    const info = a || fl ? jobTxt(x) : [s, d ? mins(d) : '', fmtBytes(x.sizeBytes), c >= 92 ? 'izlendi' : c > 2 ? mins(p.d - p.t) + ' kaldı' : ''].filter(Boolean).join(', ');
    h.innerHTML = `<h1 class="${t.length > 24 ? 'm' : ''}">${esc(t)}</h1><p>${esc(info)}</p><div>${fl ? `<button class="a" data-r="${esc(x.k)}">${ic('ind')}Sürdür</button><button data-f="${esc(x.k)}">${ic('cop')}Sil</button>` : a ? `<button data-c="${esc(x.k)}">${a.status === 'queued' ? 'Vazgeç' : 'İptal et'}</button>` : `<button class="a" data-p="${esc(x.k)}">${ic('oyn')}${c > 2 && c < 92 ? 'Devam et' : 'Oynat'}</button><button data-d="${esc(x.k)}">${ic('cop')}Sil</button>`}</div>`;
    if (on) { const b = $$('button', h).find(b => JSON.stringify(b.dataset) === on) || $('button', h); b.focus({ preventScroll: true }); }
    $$('.dq-i', dl).forEach(e => e.classList.toggle('on', (e.dataset.k || e.dataset.a) === sel));
    const bg = $('.dq-g', dl), k = x.k; if (bgK === k && bg.firstChild) return; bgK = k; bg.innerHTML = x.l && !x.rec ? `<img class="bl" src="${esc(x.l)}" referrerpolicy="no-referrer" alt="" onerror="this.remove()">` : '';
    backdrop(x).then(u => best(u)).then(i => { if (i && bgK === k && !dl.hidden) { i.className = 'in'; i.alt = ''; bg.replaceChildren(i); } }).catch(() => { });
  }
  const pick = k => { if (k && k !== sel) { sel = k; hero(); } };
  function drawDl() {
    const ae = document.activeElement, fk = ae && dl.contains(ae) ? JSON.stringify(ae.dataset) : null, box = $('.dq-l', dl), st = box ? box.scrollLeft : 0, acts = acts_(), done = doneL();
    const used = done.reduce((s, x) => s + (x.sizeBytes || 0), 0), free = dlFreeMb * 1048576, sn = done.filter(seen_).length, fl = fails_(), all = [...acts, ...fl, ...done]; if (!all.some(x => x.k === sel)) sel = (done.find(x => pctOf(x) > 2 && !seen_(x)) || all[0] || {}).k || '';
    const im = x => `<i style="${x.rec ? 'background:linear-gradient(160deg,#2f5086,#182d4f)' : '--h:' + hueOf(x.n)}">${x.rec ? '' : esc(dlName(x)[0].charAt(0).toUpperCase())}${x.l ? `<img class="${x.rec ? 'lo' : ''}" src="${esc(x.l)}" referrerpolicy="no-referrer" alt="" draggable="false" onerror="this.remove()">` : ''}`;
    dl.innerHTML = `<div class="dq-g"></div><header><button class="dq-b" data-x aria-label="Geri"><svg class="ic" viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button><h2>İndirilenler</h2>${free ? `<span>${ring(Math.max(2, used / (used + free) * 100), 12, 3)}${done.length ? fmtBytes(used) + ' dolu, ' : ''}${fmtBytes(free)} boş</span>` : ''}${window.ogDl ? '<button data-o>Klasörü aç</button>' : ''}${sn ? `<button data-w>İzlenenleri sil (${sn})</button>` : ''}</header>
      ${all.length ? `<section class="dq-h"></section><div class="dq-l">${acts.map(x => `<button class="dq-i" data-a="${esc(x.k)}">${im(x)}<span class="dq-q"></span></i><small>${esc(dlName(x)[0])}</small></button>`).join('')}${fl.map(x => `<button class="dq-i" data-a="${esc(x.k)}">${im(x)}<span class="dq-q"><b>Yarım</b></span></i><small>${esc(dlName(x)[0])}</small></button>`).join('')}${done.map(x => { const c = pctOf(x); return `<button class="dq-i" data-k="${esc(x.k)}">${im(x)}${c >= 92 ? '<em><svg viewBox="0 0 24 24"><path d="m6 12.500 4 4 8-9"/></svg></em>' : c > 2 ? `<u style="--p:${c}%"></u>` : ''}</i><small>${esc(dlName(x)[0])}</small></button>`; }).join('')}</div>` : '<div class="dl-no"><h2>Henüz indirilen bir şey yok</h2>Bir filmi ya da bölümü açıp İndir düğmesine bas. Canlı yayında Kaydet dersen o da buraya gelir. İnternet yokken de izlersin.</div>'}`;
    bgK = ''; const nb = $('.dq-l', dl); if (nb) nb.scrollLeft = st; jobK = acts[0] ? acts[0].k : ''; hero(); acts.forEach(jobUi);
    if (!$('#modal').hidden) return;
    if (fk) { const b = $$('button', dl).find(b => JSON.stringify(b.dataset) === fk); b && b.focus({ preventScroll: true }); }
    if (!dl.contains(document.activeElement)) ($('.dq-h button', dl) || $('[data-x]', dl)).focus({ preventScroll: true });
  }
  dl.addEventListener('focusin', e => { const i = e.target.closest('.dq-i'); if (i && kbd) pick(i.dataset.k || i.dataset.a); });
  dl.addEventListener('wheel', e => { const l = e.target.closest('.dq-l'); if (l && !e.deltaX && l.scrollWidth > l.clientWidth) { l.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
  /* uzun basınca ya da Sil'e dokununca açılan pencere */
  function askDl(k) {
    const x = dlMeta[k]; if (!x) return;
    openModal(`<div class="dq-s"><h2>${esc(dlName(x).join(', ').replace(/, $/, ''))}</h2><p>${fmtBytes(x.sizeBytes)}. ${PLACE}</p><button data-s="p">${ic('oyn')}Oynat</button><button class="kr" data-s="d">${ic('cop')}Cihazdan sil</button><button data-s="x">Vazgeç</button></div>`);
    $('#sheet').onclick = e => { const b = e.target.closest('[data-s]'); if (!b) return; $('#sheet').onclick = null; closeModal(); if (b.dataset.s === 'p') playDl(k); else { if (b.dataset.s === 'd') deleteDownload(k); drawDl(); } };
    setTimeout(() => { const b = $('#sheet [data-s=d]'); b && b.focus(); }, 30);
  }
  function askSeen() {
    const l = doneL().filter(seen_); if (!l.length) return;
    openModal(`<div class="dq-s"><h2>İzlenen ${l.length} video silinsin mi?</h2><p>${fmtBytes(l.reduce((s, x) => s + (x.sizeBytes || 0), 0))} yer açılır. Yarım kalanlar silinmez.</p><button class="kr" data-s="d">${ic('cop')}Hepsini sil</button><button data-s="x">Vazgeç</button></div>`);
    $('#sheet').onclick = e => { const b = e.target.closest('[data-s]'); if (!b) return; $('#sheet').onclick = null; closeModal(); if (b.dataset.s === 'd') l.forEach(x => deleteDownload(x.k)); drawDl(); };
    setTimeout(() => { const b = $('#sheet [data-s=x]'); b && b.focus(); }, 30);
  }
  const playDl = k => { const x = dlMeta[k]; if (!x) return; const o = { k: x.k, n: x.n, u: x.path, l: x.l, g: 'Çevrimdışı', kind: x.kind || 'movie', pid: '', sk: x.sk }; openPlayer(o, [o], 0); };
  { let t = 0, held = false; const off = () => clearTimeout(t); dl.addEventListener('pointerdown', e => { held = false; off(); const d = e.target.closest('.dq-i[data-k]'); if (d) t = setTimeout(() => { held = true; askDl(d.dataset.k); }, 480); });
    for (const v of ['pointerup', 'pointercancel', 'pointerleave']) dl.addEventListener(v, off); dl.addEventListener('scroll', off, true); dl.addEventListener('contextmenu', e => { const d = e.target.closest('.dq-i[data-k]'); if (d) { e.preventDefault(); off(); if ($('#modal').hidden) askDl(d.dataset.k); held = true; } });
    dl.addEventListener('click', e => { if (held) { held = false; e.stopImmediatePropagation(); e.preventDefault(); } }, true); }
  openDownloads = function () { closeModal(); dl.hidden = false; drawDl(); updateDlBar(); syncOfflineDisk().then(() => { if (!dl.hidden) drawDl(); }); };
  const closeDl = () => { dl.hidden = true; sel = ''; bgK = ''; dl._last = ''; dl.innerHTML = ''; jobK = ''; updateDlBar(); if (tab === 'home') { renderHome(); if (kbd) focusCard(); } };
  const oBar = updateDlBar; updateDlBar = function () { if (!dl.hidden) { $('#dlbar').hidden = true; return; } oBar(); };
  const oRef = refreshDlUi; refreshDlUi = function () { oRef(); if (!dl.hidden) drawDl(); };
  const oEv = onDlEvent; onDlEvent = function (ev) { oEv(ev); if (dl.hidden || !ev || ev.type !== 'dlProgress') return; const a = dlActive[findDlKeyById(ev.id)]; if (!a) return; if (a.k !== jobK && a.status === 'downloading') drawDl(); else jobUi(a); };
  dl.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if ('x' in d) closeDl(); else if ('o' in d) window.ogDl.open(); else if (d.c) cancelDownload(d.c); else if (d.r) resumeDl(d.r); else if (d.f) dropFail(d.f);
    else if (d.d) askDl(d.d); else if ('w' in d) askSeen(); else if (d.p) playDl(d.p); else if (d.a) pick(d.a); else if (d.k) { if (d.k === sel && (kbd || dl._last === d.k)) playDl(d.k); pick(d.k); dl._last = d.k; }
  });
  const oClose = doClose; doClose = function () { oClose(); if (!dl.hidden) drawDl(); else if (tab === 'home') { renderHome(); if (kbd) focusCard(); } };
  const oBack = handleBack; handleBack = function () { if (!dl.hidden && $('#modal').hidden && ($('#player').hidden || P.mini)) { closeDl(); return true; } return oBack(); };

  /* ---------- klavye ---------- */
  window.addEventListener('keydown', e => {
    const k = e.key, ae = document.activeElement, stop = () => { kbd = true; e.preventDefault(); e.stopImmediatePropagation(); };
    if (!$('#modal').hidden || !$('#otabar').hidden || !$('#welcome').hidden || (!$('#player').hidden && !P.mini)) return;
    if (!dl.hidden) {
      if (k === 'Escape' || k === 'BrowserBack' || k === 'Backspace') { stop(); closeDl(); }
      else if (ARROWS.includes(k)) { stop(); const it = ae && ae.closest('.dq-i'), il = it && $$('.dq-i', dl), ix = it ? il.indexOf(it) : -1; if (it && (k === 'ArrowLeft' || k === 'ArrowRight')) { const nx = il[ix + (k === 'ArrowRight' ? 1 : -1)]; if (nx) { nx.focus({ preventScroll: true }); nx.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } } else if (it && k === 'ArrowUp') { const q = $('.dq-h button', dl); q && q.focus(); } else if (ae && ae.closest('.dq-h') && k === 'ArrowDown') { const q = $('.dq-i.on', dl) || $('.dq-i', dl); q && q.focus(); } else if (!dl.contains(ae)) { const b = $('button', dl); b && b.focus(); } else { spatial(e, [dl]); document.activeElement.scrollIntoView({ block: 'nearest' }); } }
      else if ((k === 'Enter' || k === ' ') && ae && dl.contains(ae)) { stop(); ae.click(); }
      return;
    }
    if (tab !== 'home' || !homeOn()) return;
    if (k === '/') { stop(); return setTab('search'); }
    if (!ARROWS.includes(k)) return; stop(); if (!ae || !root.contains(ae)) return focusCard();
    /* en yakın düğme: önce aynı hizadakiler */
    const V_ = k === 'ArrowUp' || k === 'ArrowDown', s = k === 'ArrowDown' || k === 'ArrowRight' ? 1 : -1, A = ae.getBoundingClientRect(); let bst = null, bs = 1e9;
    for (const b of $$('button', root)) {
      if (b === ae || !b.offsetWidth) continue; const B = b.getBoundingClientRect(), [a0, a1, b0, b1, p0, p1, q0, q1] = V_ ? [A.top, A.bottom, B.top, B.bottom, A.left, A.right, B.left, B.right] : [A.left, A.right, B.left, B.right, A.top, A.bottom, B.top, B.bottom];
      const along = s > 0 ? b0 - a1 : a0 - b1; if (along < -3) continue; const gap = Math.max(0, q0 - p1, p0 - q1), off = Math.abs((p0 + p1) / 2 - (q0 + q1) / 2), sc = along + gap * 4 + off * .15; if (sc < bs) { bs = sc; bst = b; }
    }
    bst && bst.focus({ preventScroll: true });
  }, true);

  /* ---------- telefon (yatay) ve TV kutusu: tek satır üst menü, solda kategoriler, sağda afişler ---------- */
  const KM = () => innerWidth > innerHeight, inner_ = () => KM() && tab !== 'home';
  const kb = document.createElement('div'); kb.id = 'kb'; kb.hidden = true;
  kb.innerHTML = `<button class="kbk" data-kb="back" aria-label="Geri"><svg viewBox="0 0 24 24"><path d="M15 5 8 12l7 7"/></svg></button><div class="kbt">${TABK.map((t, i) => `<button data-kb="${t}">${TNAME[i]}</button>`).join('')}</div><h1 class="kbh"></h1><p class="kbn"></p><label class="kbq">${GLASS}<input type="text" enterkeyhint="search" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Ara"><button type="button" data-kb="x" aria-label="Aramayı kapat"><svg viewBox="0 0 24 24"><path d="M6 6 18 18M18 6 6 18"/></svg></button></label><button class="kbi" data-kb="find" aria-label="Ara">${GLASS}</button><button class="kbi kbs" data-kb="sort" aria-label="A'dan Z'ye sırala"><svg viewBox="0 0 24 24"><path d="M4 7h16M4 12h10M4 17h5"/></svg></button>`;
  $('#app').prepend(kb);
  const kin = $('.kbq input', kb); let kopen = false, kgap = 9, kt = 0, kgeo = '', kcat = null; /* arama bütün bölümde; kapanınca eski kategoriye dönülür */
  const kfind = v => { if (v.trim()) { if (cat !== '*') { kcat = cat; cat = '*'; } } else if (kcat != null) { cat = kcat; kcat = null; } query = v; $('#qin').value = v; buildView(); };
  $('#cats').addEventListener('click', () => { kcat = null; }, true);
  const kbDraw = () => {
    const on = inner_(), was = document.documentElement.classList.contains('kmp'); document.documentElement.classList.toggle('kmp', on); kb.hidden = !on;
    const ps = $('#plsel'), want = on ? kb : $('#top'); if (ps && ps.parentNode !== want) want.insertBefore(ps, on ? $('.kbs', kb) : $('#sortb'));
    if (on) { const m = TABK.includes(tab), gen = tab === 'search'; kb.classList.toggle('q', kopen || gen); $('.kbt', kb).hidden = !m; $('.kbh', kb).textContent = m || gen ? '' : tab === 'fav' ? 'Favoriler' : tab === 'hist' ? 'Devam et' : '';
      $$('.kbt button', kb).forEach(b => b.classList.toggle('on', b.dataset.kb === tab)); $('.kbs', kb).classList.toggle('on', sort === 'az'); $('.kbs', kb).hidden = $('[data-kb=find]', kb).hidden = !m; kin.placeholder = gen ? 'Kanal, film ya da dizi ara' : tab === 'live' ? 'Kanal adı yaz' : tab === 'series' ? 'Dizi adı yaz' : 'Film adı yaz'; }
    if (on !== was && tab !== 'home') { layout(); lastRange = ''; paint(true); }
  };
  const kclose = () => { kopen = false; kin.value = ''; kin.blur(); if (query) kfind(''); kbDraw(); };
  const oLay = layout; layout = function () {
    oLay(); if (!inner_()) return;
    if (tab === 'live') { const w = $('#list').clientWidth || 500, gap = Math.round(w / 62), one = Math.max(96, Math.min(170, innerWidth / 7.6)); L.grid = true; L.cols = Math.max(3, Math.min(10, Math.round((w - 6 + gap) / (one + gap)))); L.cardW = (w - 6 - gap * (L.cols - 1)) / L.cols; kgap = gap; { const H = ($('#list').clientHeight || 300) - 4, one_ = L.cardW / 1.016 + gap, n = Math.max(1, Math.round((H + gap) / one_)), fit = (H + gap) / n; L.rowH = Math.round(Math.abs(fit / one_ - 1) < .1 ? fit : one_); } document.documentElement.style.setProperty('--gp', gap + 'px'); document.documentElement.style.setProperty('--cw', L.cardW + 'px'); $('#vs').style.height = Math.ceil(view.length / L.cols) * L.rowH + 'px'; const g = 'l' + L.cols + '|' + Math.round(L.cardW); if (g !== kgeo) { kgeo = g; lastRange = ''; requestAnimationFrame(() => { if (inner_()) paint(true); }); } return; }
    if (!L.grid) return;
    /* TV'de üç, telefonda iki sıra afiş tam sığsın */
    const w = $('#list').clientWidth || 500, h = $('#list').clientHeight || 300, gap = 10, want = (h / (innerHeight > 900 ? 4 : innerHeight > 440 ? 3 : 2) - gap) / 1.5;
    L.cols = Math.max(3, Math.min(10, Math.round((w - 6 + gap) / (want + gap)))); L.cardW = (w - 6 - gap * (L.cols - 1)) / L.cols; L.rowH = Math.round(L.cardW * 1.5 + gap);
    $('#vs').style.height = Math.ceil(view.length / L.cols) * L.rowH + 'px';
    const g = L.cols + '|' + L.rowH; if (g !== kgeo) { kgeo = g; lastRange = ''; requestAnimationFrame(() => { if (inner_()) paint(true); }); }
  };
  /* kategorilerde önce Türkiye */
  const oCats = getCats; getCats = function () { const l = oCats(); if (l._tr) return l; const tr = g => { const p = window.pcCat ? pcCat(g, tab) : { land: '' }; return p.land === 'TR' ? 0 : p.land ? 2 : 1; }; l.map((x, i) => [tr(x[0]), i, x]).sort((p, q) => p[0] - q[0] || p[1] - q[1]).forEach((r, i) => { l[i] = r[2]; }); l._tr = 1; return l; };
  /* bütün kanallar: logo, ad, şu anki program */
  const oCard = cardHtml; cardHtml = function (x, i) {
    if (tab !== 'live' || !inner_()) return oCard(x, i);
    const nn = nowNext(x), c = nn && nn.cur;
    const [nm, q] = chName(x.n); return `<div class="card kch${zone === 'list' && i === li ? ' fcs' : ''}${favs.has(x.k) ? ' isf' : ''}" data-i="${i}" style="width:${L.cardW}px;height:${L.rowH - kgap}px">${logoBox(x)}<b class="${nm.length > 18 ? 'x' : nm.length > 12 ? 'm' : ''}"><i>${esc(nm)}${q ? ` <small>${q}</small>` : ''}</i></b>${STAR}${c ? `<u style="width:${Math.max(0, Math.min(100, (Date.now() - c[0]) / (c[1] - c[0]) * 100))}%"></u>` : ''}</div>`;
  };
  const nowLine = () => { const x = tab === 'live' && view[li], nn = x && nowNext(x), c = nn && nn.cur; $('.kbn', kb).textContent = x ? chName(x.n)[0] + (c && c[2] ? ': ' + c[2] + ', ' + hm(c[0]) + ' - ' + hm(c[1]) : '') : ''; };
  const oPaint = paint; paint = function (f) { oPaint(f); if (inner_()) nowLine(); };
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
