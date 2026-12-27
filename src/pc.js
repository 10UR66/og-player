
/* ============ Windows (EXE) geliştirmeleri — v2.7.0 ============ */
window.OG_APK = !!(window.Capacitor && Capacitor.isNativePlatform && Capacitor.isNativePlatform());
/* telefonda, TV kutusunda ve dar pencerede canlı liste ana ekrandadır */
window.OG_LISTE_ANADA = () => OG_APK || innerWidth < 860 || innerHeight <= 640;
if (window.OG_PC !== 0) (() => {
  document.documentElement.classList.add('pc');
  const mk = (id, parent = document.body) => { const d = document.createElement('div'); d.id = id; d.hidden = true; parent.appendChild(d); return d; };
  const det = mk('pcd'), sets = mk('pcs'), zap = mk('pczap', $('#player')), nx = mk('pcnext', $('#player')), num = mk('pcnum');
  const ic = p => `<svg viewBox="0 0 24 24"><path d="${p}"/></svg>`;
  const BACK = 'M20 11H7.8l5.6-5.6L12 4l-8 8 8 8 1.4-1.4L7.8 13H20z';
  const img = (u, cls = '') => u ? `<img class="${cls}" src="${esc(u)}" referrerpolicy="no-referrer" loading="lazy" onerror="this.remove()">` : '';
  const plOf = it => playlists.find(p => p.id === it.pid);
  const xtApi = async (it, q) => {
    const p = plOf(it); if (!p || p.type !== 'xtream') return null; const { host, user, pass } = p.xt;
    return JSON.parse(decode(await withTimeout(netGet(`${normHost(host)}/player_api.php?username=${encodeURIComponent(user)}&password=${encodeURIComponent(pass)}&action=${q}`), 15000)));
  };
  /* TMDB görselinin en büyük hâlini iste */
  const bigImg = window.pcBig = u => String(u || '').replace(/(image\.tmdb\.org\/t\/p\/)[^/]+\//, '$1original/');
  const idOf = (k, ch) => { const m = new RegExp(':' + ch + '(\\d+)$').exec(k || ''); return m ? m[1] : null; };
  const playing = () => !$('#player').hidden && !P.mini;
  const focusIn = (root, sel) => { const b = sel.split(',').map(q => root.querySelector(q)).find(Boolean) || root.querySelector('button'); b && b.focus({ preventScroll: true }); };

  /* ---------- ebeveyn kilidi ---------- */
  let lock = LS.get('lock', { pin: '', cats: [] }), unlocked = false;
  const saveLock = () => LS.set('lock', lock);
  const kindOf = x => x.kind === 'show' || x.kind === 'series' ? 'series' : x.kind === 'movie' ? 'movie' : 'live';
  function catOf(x) {
    if (x.g && x.g !== 'Devam et') return x.g;
    const k = x.sk || x.k, hit = data[kindOf(x)].find(y => y.k === k); return hit ? hit.g : '';
  }
  const isLocked = x => !!(lock.pin && x && lock.cats.includes(kindOf(x) + '|' + catOf(x)));
  const hiddenNow = x => !unlocked && isLocked(x);
  function askPin(title, done) {
    let v = '';
    openModal(`<h2>${esc(title)}<button class="ib" data-act="close">${svg(IC.close)}</button></h2><div id="pcdots"></div>
      <div class="pcpad">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 'Sil', 0].map(n => `<button class="btn sec" data-n="${n}">${n}</button>`).join('')}</div>`);
    const draw = () => { $('#pcdots').textContent = '●'.repeat(v.length) + '○'.repeat(4 - v.length); };
    $('#sheet').onclick = ev => {
      const b = ev.target.closest('[data-n],[data-act]'); if (!b) return;
      if (b.dataset.act) return closeModal();
      const n = b.dataset.n; v = n === 'Sil' ? v.slice(0, -1) : (v + n).slice(0, 4); draw();
      if (v.length === 4) { const val = v; v = ''; if (done(val) === false) { draw(); toast('PIN yanlış', 1500); } }
    };
    draw(); focusIn($('#sheet'), '[data-n="1"]');
  }
  const unlockThen = fn => askPin('Kilitli içerik · PIN gir', v => { if (hash(v) !== lock.pin) return false; unlocked = true; closeModal(); fn(); });

  const oPlayer = openPlayer;
  openPlayer = function (item, queue, qi) {
    if (hiddenNow(item)) return unlockThen(() => openPlayer(item, queue, qi));
    if (!unlocked && queue) { queue = queue.filter(x => !isLocked(x)); qi = Math.max(0, queue.indexOf(item)); }
    return oPlayer(item, queue, qi);
  };
  const oMini = playMini;
  playMini = function (x) { if (hiddenNow(x)) return unlockThen(() => activateLive(x, false)); return oMini(x); };
  const oBuild = buildView;
  buildView = function () {
    oBuild();
    if (lock.pin && !unlocked) {
      const n = view.length; view = view.filter(x => !isLocked(x));
      if (view.length !== n) { layout(); lastRange = ''; paint(true); }
    }
  };
  const oCats = renderCats;
  renderCats = function () {
    oCats(); if (!lock.pin || NOCAT.includes(tab)) return;
    for (const b of $('#cats').children) if (lock.cats.includes(tab + '|' + b.dataset.cat)) b.classList.add('locked');
  };
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('#cats .cat.locked');
    if (b && !unlocked) { e.stopPropagation(); e.preventDefault(); const c = b.dataset.cat; unlockThen(() => { cat = c; buildView(); }); }
  }, true);

  window.pcLockedCat = c => !!(lock.pin && !unlocked && lock.cats.includes('live|' + c));
  window.pcUnlock = unlockThen;
  window.pcHidden = hiddenNow; window.pcLockSig = () => unlocked + '|' + lock.pin + '|' + lock.cats.length;
  window.pcResume = k => resumeItem(k); window.pcXt = xtApi;

  /* ---------- film ve dizi detay sayfası ---------- */
  let D = null;
  const closeDetail = () => {
    if (!D) return; const k = D.x.k; D = null; det.hidden = true; det.innerHTML = '';
    if (tab === 'home') renderHome(); else { const i = view.findIndex(v => v.k === k); if (i >= 0) li = i; buildViewKeep(); if (kbd && i >= 0) enterList(); }
  };
  function buildViewKeep() { const top = $('#list').scrollTop, l = li; buildView(); li = Math.min(l, Math.max(0, view.length - 1)); $('#list').scrollTop = top; lastRange = ''; paint(true); }
  async function openDetail(x) {
    if (hiddenNow(x)) return unlockThen(() => openDetail(x));
    const isShow = x.kind === 'show';
    D = { x, isShow, info: x.info || {}, eps: x.eps || null, season: null, loading: true };
    const me = D; det.hidden = false; drawDetail(); focusIn(det, '.pcd-main,[data-a="back"]');
    try {
      if (isShow && (!x.eps || !x.info)) {
        const j = await xtApi(x, 'get_series_info&series_id=' + x.x);
        if (j) {
          const p = plOf(x), base = normHost(p.xt.host), u = encodeURIComponent(p.xt.user), w = encodeURIComponent(p.xt.pass), eps = [];
          Object.keys(j.episodes || {}).forEach(sn => (j.episodes[sn] || []).forEach(e => eps.push({
            k: x.pid + ':e' + e.id, n: e.title || `${x.n} S${sn}E${e.episode_num}`, s: +sn, e: +e.episode_num,
            u: `${base}/series/${u}/${w}/${e.id}.${e.container_extension || 'mp4'}`, l: (e.info && e.info.movie_image) || x.l, kind: 'series', pid: x.pid, sk: x.k,
            plot: (e.info && e.info.plot) || '', dur: (e.info && e.info.duration) || ''
          })));
          eps.sort((a, b) => a.s - b.s || a.e - b.e);
          x.eps = eps; x.info = j.info || {};
        }
      } else if (!isShow && !x.info) {
        const id = idOf(x.k, 'v'), j = id ? await xtApi(x, 'get_vod_info&vod_id=' + id) : null;
        if (j && j.info) x.info = j.info;
      }
    } catch (e) { if (D === me) toast('Bilgiler alınamadı: ' + e.message, 4000); }
    if (D !== me) return;
    D.info = x.info || {}; D.eps = x.eps || null; D.loading = false; drawDetail(); focusIn(det, '.pcd-main,[data-a="back"]');
  }
  const resumable = k => { const p = prog[k]; return p && p.d && p.t > 10 && p.t / p.d < 0.95 ? p : null; };
  function nextEp() {
    const eps = D.eps || []; if (!eps.length) return null;
    let last = null; for (const e of eps) { const p = prog[e.k]; if (p && (!last || p.ts > prog[last.k].ts)) last = e; }
    if (!last) return eps[0];
    const p = prog[last.k]; return p.d && p.t / p.d >= 0.95 ? eps[eps.indexOf(last) + 1] || eps[0] : last;
  }
  /* "Dizi – S01E02 – 2. Bölüm" yerine yalnızca bölüm adı */
  function epName(e, show) {
    const t = String(e.n || '').replace(/^.*?S\d{1,2}\s*E\d{1,3}\s*[-–:.]*\s*/i, '').trim();
    if (!t || t === show) return e.e + '. Bölüm';
    return /^\d+\.?\s*b[öo]l[üu]m$/i.test(t) ? e.e + '. Bölüm' : e.e + '. ' + t;
  }
  function drawDetail() {
    const { x, isShow, info, eps, loading } = D;
    const bd = bigImg([].concat(info.backdrop_path || [])[0] || ''), cover = info.movie_image || info.cover_big || info.cover || x.l || '';
    const yr = String(info.releasedate || info.releaseDate || info.release_date || '').slice(0, 4), year = yr === '1970' ? '' : yr;
    const rate = parseFloat(info.rating), seasons = isShow && eps ? [...new Set(eps.map(e => e.s))] : [];
    const meta = [year, isShow ? (seasons.length ? seasons.length + ' sezon · ' + eps.length + ' bölüm' : '') : info.duration, info.genre || x.g].filter(Boolean).map(t => `<span>${esc(t)}</span>`).join('') + (rate > 0 ? `<span class="pcd-star">★ ${rate.toFixed(1)}</span>` : '');
    let btns = '';
    if (isShow) {
      const n = eps && nextEp();
      if (n) btns += `<button class="pcd-b pcd-main" data-a="next">${ic(IC.play)}${resumable(n.k) ? 'Devam et' : 'İzle'} · S${n.s} B${n.e}</button>`;
    } else {
      const r = resumable(x.k);
      btns += `<button class="pcd-b pcd-main" data-a="play">${ic(IC.play)}${r ? 'Devam et · ' + fmt(r.t) : 'İzle'}</button>`;
      if (r) btns += `<button class="pcd-b" data-a="restart">Baştan izle</button>`;
      if (hasOffline) btns += `<button class="pcd-b" data-a="dl">${ic(IC.dl)}${isDl(x.k) ? 'İndirildi' : dlActive[x.k] ? 'İndiriliyor ' + dlBtnLabel(x.k) : 'İndir'}</button>`;
    }
    btns += `<button class="pcd-b" data-a="fav">${ic(IC.fav)}${favs.has(x.k) ? 'Favorilerden çıkar' : 'Favorilere ekle'}</button>`;
    let body = '';
    if (isShow) {
      if (loading && !eps) body = '<div class="spin" style="margin:30px auto"></div>';
      else if (!eps || !eps.length) body = '<p class="pcd-plot">Bölüm bulunamadı.</p>';
      else {
        if (!seasons.includes(D.season)) { const n = nextEp(); D.season = n ? n.s : seasons[0]; }
        body = `<div class="pcd-seasons">${seasons.map(s => `<button class="chip ${s === D.season ? 'on' : ''}" data-s="${s}">${s}. Sezon</button>`).join('')}</div>
        <div class="pcd-eps">${eps.filter(e => e.s === D.season).map(e => {
          const p = prog[e.k], pc = p && p.d ? Math.min(100, p.t / p.d * 100) : 0;
          return `<div class="pcd-epw"><button class="pcd-ep" data-e="${esc(e.k)}"><span class="pcd-th">${img(e.l || cover)}${ic(IC.play)}${pc >= 95 ? '<em>✓ İzlendi</em>' : ''}<i style="width:${pc}%"></i></span><b>${esc(epName(e, x.n))}</b><small>${esc([e.dur, e.plot].filter(Boolean).join(' · '))}</small></button>${hasOffline ? `<button class="pcd-edl" data-d="${esc(e.k)}">${isDl(e.k) ? '✓ Hazır' : dlActive[e.k] ? 'İptal et · ' + dlBtnLabel(e.k) : ic(IC.dl) + 'İndir'}</button>` : ''}</div>`;
        }).join('')}</div>`;
      }
    }
    const ae = document.activeElement, fk = ae && det.contains(ae) ? JSON.stringify(ae.dataset) : null, st = det.scrollTop;
    det.innerHTML = `<div class="pcd-bg ${bd ? '' : 'blur'}">${bd ? `<img src="${esc(bd)}" referrerpolicy="no-referrer" onerror="this.onerror=null;this.src=this.dataset.o" data-o="${esc([].concat(info.backdrop_path || [])[0] || cover)}">` : img(cover)}</div>
      <button class="pcd-back" data-a="back">${ic(BACK)}Geri</button>
      <div class="pcd-top"><div class="pcd-poster">${img(cover)}</div><div class="pcd-info"><h1>${esc(x.n)}</h1><div class="pcd-meta">${meta}</div>
      <p class="pcd-plot">${esc(info.plot || info.description || (loading ? 'Bilgiler yükleniyor…' : 'Bu içerik için açıklama yok.'))}</p>
      ${info.cast ? `<p class="pcd-cast"><b>Oyuncular:</b> ${esc(info.cast)}</p>` : ''}${info.director ? `<p class="pcd-cast"><b>Yönetmen:</b> ${esc(info.director)}</p>` : ''}
      <div class="pcd-btns">${btns}</div></div></div><div class="pcd-body">${body}</div>`;
    det.scrollTop = st;
    if (fk) { const b = [...det.querySelectorAll('button')].find(b => JSON.stringify(b.dataset) === fk); b && b.focus({ preventScroll: true }); }
  }
  det.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || !D) return; const x = D.x, a = b.dataset.a, eps = D.eps || [];
    const playEp = ep => openPlayer(ep, eps, eps.indexOf(ep));
    if (a === 'back') closeDetail();
    else if (a === 'play') openPlayer(x, [x], 0);
    else if (a === 'restart') { delete prog[x.k]; LS.set('pg', prog); openPlayer(x, [x], 0); }
    else if (a === 'next') { const n = nextEp(); n && playEp(n); }
    else if (a === 'fav') { toggleFav(x); drawDetail(); }
    else if (a === 'dl') { if (isDl(x.k)) openDownloads(); else if (dlActive[x.k]) cancelDownload(x.k); else startDownload(x); drawDetail(); }
    else if (b.dataset.s) { D.season = +b.dataset.s; drawDetail(); }
    else if (b.dataset.e) { const ep = eps.find(v => v.k === b.dataset.e); ep && playEp(ep); }
    else if (b.dataset.d) { const ep = eps.find(v => v.k === b.dataset.d); if (!ep) return; if (isDl(ep.k)) openDownloads(); else if (dlActive[ep.k]) cancelDownload(ep.k); else startDownload(ep); drawDetail(); }
  });
  openShow = openDetail;
  const oEntry = openEntry;
  openEntry = function (x) {
    if (x.kind === 'movie') { const i = view.indexOf(x); if (i >= 0) { li = i; zone = 'list'; } return openDetail(x); }
    return oEntry(x);
  };
  const oTab = setTab;
  setTab = function (t) { if (t !== 'set') { D = null; det.hidden = true; sets.hidden = true; } oTab(t); };
  const oClose = doClose;
  doClose = function () {
    hideZap(); hideNext(); oClose();
    if (D) { drawDetail(); focusIn(det, '.pcd-main'); } else if (tab === 'home') renderHome();
  };
  const oBack = handleBack;
  handleBack = function () {
    if (!$('#modal').hidden || playing()) return oBack();
    if (!sets.hidden) { closeSets(); return true; }
    if (D) { closeDetail(); return true; }
    return oBack();
  };

  /* ---------- kaldığın yerden devam: dizi bilgisini de sakla ---------- */
  const oSave = saveProgress;
  saveProgress = function (force) {
    const it = P.item; oSave(force);
    if (!it) return;
    if (it.kind === 'catch') { if (prog[it.k]) { delete prog[it.k]; LS.set('pg', prog); } return; }
    if (it.sk && prog[it.k] && prog[it.k].sk !== it.sk) { prog[it.k].sk = it.sk; LS.set('pg', prog); }
  };
  async function resumeItem(k) {
    const v = prog[k]; if (!v) return;
    const x = { k, n: v.n, u: v.u, l: v.l, kind: v.kind, pid: v.pid, sk: v.sk };
    const sh = v.sk && data.series.find(s => s.k === v.sk);
    if (sh && !sh.eps) { busy('Bölümler alınıyor…'); try { sh.eps = (await loadXtreamEps(sh)).map(e => Object.assign(e, { sk: sh.k })); } catch { } busy(false); }
    const ep = sh && sh.eps && sh.eps.find(e => e.k === k);
    if (ep) openPlayer(ep, sh.eps, sh.eps.indexOf(ep)); else openPlayer(x, [x], 0);
  }
  const oHome = skinHome28;
  skinHome28 = function (h, name) {
    const full = data, fullProg = prog;
    if (lock.pin && !unlocked) {
      data = Object.fromEntries(Object.entries(full).map(([k, v]) => [k, v.filter(x => !isLocked(x))]));
      prog = Object.fromEntries(Object.entries(fullProg).filter(([k, v]) => !isLocked({ k, sk: v.sk, kind: v.kind })));
    }
    try { oHome(h, name); } finally { data = full; prog = fullProg; }
    const list = Object.entries(prog).filter(([, v]) => (v.kind === 'movie' || v.kind === 'series') && v.d && v.t / v.d > 0.02 && v.t / v.d < 0.95)
      .sort((a, b) => b[1].ts - a[1].ts).filter(([k, v]) => !hiddenNow({ k, sk: v.sk, kind: v.kind })).slice(0, 5);
    const dock = h.querySelector('.v8d'); if (!list.length || !dock) return;
    h.querySelector('.v8').classList.add('hascont');
    dock.insertAdjacentHTML('beforebegin', `<div class="pc-cont">${list.map(([k, v]) => `<button data-res="${esc(k)}"><span class="pc-th">${img(v.l)}</span><span class="pc-ct"><b>${esc((v.sk && (data.series.find(s => s.k === v.sk) || {}).n) || v.n)}</b><small>${v.sk ? esc(v.n) + ' · ' : ''}${Math.max(1, Math.round((v.d - v.t) / 60))} dk kaldı</small><span class="bar"><i style="width:${v.t / v.d * 100}%"></i></span></span></button>`).join('')}</div>`);
  };
  $('#home').addEventListener('click', e => { const b = e.target.closest('[data-res]'); if (b) resumeItem(b.dataset.res); });

  /* ---------- sonraki bölüm geri sayımı ---------- */
  let nxT = 0;
  function hideNext() { clearInterval(nxT); nx.hidden = true; }
  window.pcNext = () => {
    if (!P.item || P.item.kind !== 'series' || P.qi >= P.queue.length - 1) return false;
    const n = P.queue[P.qi + 1]; let s = 8; hideNext();
    nx.innerHTML = `<span class="pc-th">${img(n.l)}</span><div><small>Sonraki bölüm <b id="pcsec">${s}</b> saniye içinde</small><h3>${esc(n.n)}</h3><button class="pcd-b pcd-main" data-a="go">${ic(IC.play)}Şimdi oynat</button><button class="pcd-b" data-a="no">İptal</button></div>`;
    nx.hidden = false; showUi(); focusIn(nx, '[data-a="go"]');
    nxT = setInterval(() => { s--; const el = $('#pcsec'); if (el) el.textContent = s; if (s <= 0) { hideNext(); step(1); } }, 1000);
    return true;
  };
  nx.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b) return; hideNext(); if (b.dataset.a === 'go') step(1); });

  /* ---------- hızlı zap, önceki kanal, numarayla geçiş ---------- */
  let last = null, zapT = 0, digits = '', digT = 0;
  const oLoad = loadItem;
  loadItem = function (item) { if (P.item && P.item.kind === 'live' && item.kind === 'live' && P.item.k !== item.k) last = P.item; hideNext(); oLoad(item); if (!zap.hidden) drawZap(); };
  const chNo = (x, i) => x.no || i + 1;
  function hideZap() { clearTimeout(zapT); zap.hidden = true; }
  const zapKeep = () => { clearTimeout(zapT); zapT = setTimeout(hideZap, 7000); };
  let zi = 0;
  function drawZap() {
    const q = P.queue, a = Math.max(0, Math.min(zi - 4, q.length - 9));
    zap.innerHTML = `<div class="pc-zhead"><span>◀ ▶ kanal seç · Enter izle · 0 önceki kanal</span>${last ? `<button data-a="last">⟲ ${esc(last.n)}</button>` : ''}${P.item && P.item.ar ? '<button data-a="arch">⏮ Geçmiş yayınlar</button>' : ''}</div>
    <div class="pc-zrow">${q.slice(a, a + 9).map((x, j) => { const i = a + j, nn = nowNext(x); return `<button class="pc-z ${P.item && x.k === P.item.k ? 'on' : ''}" data-i="${i}"><small>${chNo(x, i)}</small><span class="pc-th">${img(x.l)}<em>${esc(x.n.charAt(0))}</em></span><b>${esc(x.n)}</b><small>${nn ? esc(nn.cur[2]) : ''}</small></button>`; }).join('')}</div>`;
    const f = zap.querySelector(`[data-i="${zi}"]`); f && f.focus({ preventScroll: true });
  }
  function showZap() { if (!P.live || !P.item) return; zi = P.qi; zap.hidden = false; drawZap(); zapKeep(); $('#player').classList.add('idle'); }
  zap.addEventListener('click', e => {
    e.stopPropagation(); const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.a === 'last') prevChannel(); else if (b.dataset.a === 'arch') { hideZap(); openArchive(P.item); }
    else { const i = +b.dataset.i; hideZap(); if (i !== P.qi) { P.qi = i; loadItem(P.queue[i]); } }
  });
  function prevChannel() {
    if (!last) return toast('Önceki kanal yok', 1400);
    let i = P.queue.findIndex(x => x.k === last.k); const t = last;
    if (i < 0) { P.queue = [t, ...P.queue]; i = 0; }
    hideZap(); P.qi = i; loadItem(P.queue[i]); toast(t.n, 1400);
  }
  function digit(d) {
    digits = (digits + d).slice(0, 4); num.textContent = digits; num.hidden = false; clearTimeout(digT);
    digT = setTimeout(() => {
      const n = +digits; digits = ''; num.hidden = true;
      const list = playing() ? P.queue : view, i = list.findIndex((x, j) => chNo(x, j) === n);
      if (i < 0) return toast(n + ' numaralı kanal yok', 1600);
      if (playing()) { hideZap(); P.qi = i; loadItem(list[i]); } else { zone = 'list'; setLi(i); }
    }, 1400);
  }
  const zbtn = document.createElement('button'); zbtn.id = 'pczb'; zbtn.textContent = '☰ Kanallar'; $('#player').appendChild(zbtn);
  zbtn.onclick = e => { e.stopPropagation(); zap.hidden ? showZap() : hideZap(); };

  /* ---------- geriye dönük izleme ---------- */
  const b64 = s => { try { return decode(Uint8Array.from(atob(s || ''), c => c.charCodeAt(0))); } catch { return s || ''; } };
  async function openArchive(ch) {
    if (hiddenNow(ch)) return unlockThen(() => openArchive(ch));
    const id = idOf(ch.k, 'l'); if (!id) return;
    openModal(`<h2>${esc(ch.n)} · Geçmiş yayınlar<button class="ib" data-act="close">${svg(IC.close)}</button></h2><div class="spin" style="margin:20px auto"></div>`);
    let list = [];
    try {
      const j = await xtApi(ch, 'get_simple_data_table&stream_id=' + id), now = Date.now() / 1000, min = now - (ch.ar || 1) * 86400;
      list = ((j && j.epg_listings) || []).filter(q => +q.stop_timestamp <= now && +q.start_timestamp >= min).sort((a, b) => b.start_timestamp - a.start_timestamp).slice(0, 120);
    } catch (e) { closeModal(); return toast('Arşiv alınamadı: ' + e.message, 5000); }
    if ($('#modal').hidden) return;
    const day = t => new Date(t * 1000).toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' });
    let prev = '';
    $('#sheet').innerHTML = `<h2>${esc(ch.n)} · Geçmiş yayınlar<button class="ib" data-act="close">${svg(IC.close)}</button></h2>` + (list.length ? list.map((q, i) => {
      const d = day(q.start_timestamp), h = d !== prev ? `<h3>${d}</h3>` : ''; prev = d;
      return `${h}<button class="pc-arch" data-i="${i}"><time>${hm(q.start_timestamp * 1000)} – ${hm(q.stop_timestamp * 1000)}</time><span>${esc(b64(q.title))}</span></button>`;
    }).join('') : '<p class="sub" style="white-space:normal">Sağlayıcı bu kanal için geçmiş yayın listesi vermiyor.</p>');
    $('#sheet').onclick = ev => {
      const t = ev.target.closest('button'); if (!t) return;
      if (t.dataset.act === 'close') return closeModal();
      const q = list[+t.dataset.i]; if (!q) return;
      const p = plOf(ch), { user, pass, host } = p.xt, mins = Math.max(1, Math.round((q.stop_timestamp - q.start_timestamp) / 60));
      const at = String(q.start).slice(0, 16).replace(' ', ':').replace(/:(\d\d)$/, '-$1');
      const item = { k: ch.pid + ':a' + id + '_' + q.start_timestamp, n: ch.n + ' · ' + b64(q.title), l: ch.l, kind: 'catch', g: ch.g, pid: ch.pid, u: `${normHost(host)}/timeshift/${encodeURIComponent(user)}/${encodeURIComponent(pass)}/${mins}/${at}/${id}.ts` };
      closeModal(); stopMini(); openPlayer(item, [item], 0);
    };
    focusIn($('#sheet'), '.pc-arch');
  }
  const oSide = updateSide;
  updateSide = function (x) {
    oSide(x);
    if (x && x.ar && !$('#side').hidden) $('#pepg').insertAdjacentHTML('afterbegin', `<button class="pc-archbtn">⏮ Geçmiş yayınları aç (${x.ar} gün)</button>`);
  };
  $('#side').addEventListener('click', e => { if (e.target.closest('.pc-archbtn') && sideItem) openArchive(sideItem); });

  /* ---------- canlı TV listesi: büyük satırlar ---------- */
  const oLayout = layout;
  layout = function () { oLayout(); if (!L.grid && tab === 'live' && isWide()) { L.rowH = 70; $('#vs').style.height = view.length * L.rowH + 'px'; } };

  /* ---------- ayarlar ---------- */
  let sec = 'view';
  const SECS = [['view', 'Görünüm'], ['play', 'Oynatma'], ['lists', 'Listeler ve rehber'], ['lock', 'Ebeveyn kilidi'], ['net', 'Bağlantı'], ['upd', 'Güncelleme'], ['data', 'Veri']];
  const closeSets = () => { sets.hidden = true; sets.innerHTML = ''; if (tab === 'home') renderHome(); else buildView(); };
  const opt = (key, label, hint, opts) => `<div class="pcs-f"><h3>${label}</h3>${hint ? `<p>${hint}</p>` : ''}<div class="pcs-o">${opts.map(([v, n]) => `<button class="${String(S[key]) === String(v) ? 'on' : ''}" data-k="${key}" data-v="${v}">${n}</button>`).join('')}</div></div>`;
  const act = (a, n) => `<button data-a="${a}">${n}</button>`;
  function secHtml() {
    if (sec === 'view') return opt('theme', 'Tema', '', [['dark', 'Koyu'], ['light', 'Açık'], ['auto', 'Sistemi izle']]) + opt('aspect', 'Görüntü oranı', '', [['fill', 'Tam ekran'], ['cover', 'Doldur (kırp)'], ['contain', '16:9 sığdır']]) + opt('fsOpen', 'Oynatıcıyı tam ekran aç', '', [[true, 'Evet'], [false, 'Hayır']]) + opt('homebg', 'Ana ekranda canlı önizleme', 'Canlı TV sekmesinde seçtiğin kanal arkada sessizce oynar ve bir bağlantı kullanır. Aboneliğin tek bağlantılıysa ve aynı anda başka bir cihaz izliyorsa Kapalı seç.', [['on', 'Açık'], ['off', 'Kapalı']]);
    if (sec === 'play') return opt('engine', 'Oynatıcı motoru', 'Sorun yoksa Otomatik kalsın.', [['auto', 'Otomatik'], ['hls', 'hls.js'], ['native', 'Yerel'], ['mpegts', 'MPEG-TS']]) + opt('buf', 'Tampon', 'Donma oluyorsa Yüksek seç.', [['high', 'Yüksek'], ['norm', 'Normal'], ['low', 'Düşük gecikme']]) + opt('xfmt', 'Canlı yayın biçimi', '', [['ts', 'MPEG-TS'], ['m3u8', 'HLS']]);
    if (sec === 'lists') return `<div class="pcs-f"><h3>Listeler</h3><div class="pcs-o">${act('lists', 'Listelerimi yönet (' + playlists.length + ')')}${act('refresh', 'Listeleri yenile')}${act('epgnow', 'Rehberi şimdi güncelle')}</div></div>` + opt('autoUp', 'Listeleri otomatik yenile', 'Arkada yenilenir, izlediğin yayını bölmez.' + (playlists.length ? ' Son yenileme: ' + new Date(Math.max(...playlists.map(p => p.updated || 0))).toLocaleString('tr-TR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) + '.' : ''), [['open', 'Her açılışta'], ['4', '4 saatte bir'], ['8', '8 saatte bir'], ['24', 'Günde bir'], ['off', 'Kapalı']]) + opt('epgAuto', 'Program rehberini otomatik güncelle', '', [[true, 'Evet'], [false, 'Hayır']]);
    if (sec === 'lock') {
      if (!lock.pin) return `<div class="pcs-f"><h3>Ebeveyn kilidi kapalı</h3><p>4 haneli bir PIN belirle, sonra kilitlenecek kategorileri seç.</p><div class="pcs-o">${act('setpin', 'PIN belirle')}</div></div>`;
      if (!unlocked) return `<div class="pcs-f"><h3>Ebeveyn kilidi açık</h3><p>Ayarları değiştirmek için PIN gir.</p><div class="pcs-o">${act('unlock', 'PIN gir')}</div></div>`;
      return `<div class="pcs-f"><div class="pcs-o">${act('locknow', 'Şimdi kilitle')}${act('setpin', 'PIN değiştir')}${act('nolock', 'Kilidi kaldır')}</div></div>` + [['live', 'Canlı TV'], ['movie', 'Filmler'], ['series', 'Diziler']].map(([k, n]) => {
        const cs = [...new Set(data[k].map(x => x.g))].sort((a, b) => a.localeCompare(b, 'tr'));
        return cs.length ? `<div class="pcs-f"><h3>${n}</h3><div class="pcs-o">${cs.map(c => `<button class="${lock.cats.includes(k + '|' + c) ? 'on' : ''}" data-lc="${esc(k + '|' + c)}">${lock.cats.includes(k + '|' + c) ? '🔒 ' : ''}${esc(c)}</button>`).join('')}</div></div>` : '';
      }).join('');
    }
    if (sec === 'net') return `<div class="pcs-f"><h3>CORS vekili (isteğe bağlı)</h3><input id="pc_proxy" value="${esc(S.proxy)}" placeholder="https://vekil.ornek.com/?url="></div>`;
    if (sec === 'upd') return opt('ota', 'Sürüm v' + APP_VER, '', [['on', 'Otomatik denetle'], ['off', 'Denetleme kapalı']]) + `<div class="pcs-f"><div class="pcs-o">${act('otachk', 'Güncellemeleri şimdi denetle')}</div></div>`;
    return `<div class="pcs-f"><h3>İzleme geçmişi</h3><div class="pcs-o">${act('clrprog', 'İzleme geçmişini temizle')}</div></div><p class="pcs-note">OG Player bir oynatıcıdır; içerik sağlamaz. Yalnızca izleme hakkına sahip olduğun listeleri ekle.</p>`;
  }
  function drawSets() {
    const ae = document.activeElement, fk = ae && sets.contains(ae) ? JSON.stringify(ae.dataset) : null, pane = sets.querySelector('.pcs-main'), st = pane ? pane.scrollTop : 0;
    sets.innerHTML = `<nav><button class="pcd-back" data-a="back">${ic(BACK)}Geri</button><h2>Ayarlar</h2>${SECS.map(([id, n]) => `<button class="${id === sec ? 'on' : ''}" data-sec="${id}">${n}</button>`).join('')}</nav><div class="pcs-main">${secHtml()}</div>`;
    sets.querySelector('.pcs-main').scrollTop = st;
    if (fk) { const b = [...sets.querySelectorAll('button')].find(b => JSON.stringify(b.dataset) === fk); b && b.focus({ preventScroll: true }); }
    if (!sets.contains(document.activeElement)) focusIn(sets, 'nav .on');
  }
  openSettings = function () { stopMini(); sets.hidden = false; drawSets(); focusIn(sets, 'nav .on'); };
  sets.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const a = b.dataset.a;
    if (b.dataset.sec) { sec = b.dataset.sec; drawSets(); }
    else if (b.dataset.k) { const k = b.dataset.k, v = b.dataset.v; S[k] = v === 'true' ? true : v === 'false' ? false : v; saveSt(); applyTheme(); drawSets(); }
    else if (b.dataset.lc) { const c = b.dataset.lc; lock.cats = lock.cats.includes(c) ? lock.cats.filter(y => y !== c) : [...lock.cats, c]; saveLock(); drawSets(); }
    else if (a === 'back') closeSets();
    else if (a === 'lists') { closeSets(); openLists(); }
    else if (a === 'refresh') updateAll();
    else if (a === 'epgnow') { busy('Rehber güncelleniyor…'); Promise.all(playlists.map(p => loadEpg(p, true))).then(() => toast('Rehber güncellendi')).finally(() => busy(false)); }
    else if (a === 'otachk') otaCheck(true);
    else if (a === 'clrprog') { if (confirm('İzleme geçmişi silinsin mi?')) { prog = {}; LS.set('pg', prog); toast('Temizlendi'); } }
    else if (a === 'unlock') askPin('PIN gir', v => { if (hash(v) !== lock.pin) return false; unlocked = true; closeModal(); drawSets(); });
    else if (a === 'locknow') { unlocked = false; drawSets(); toast('Kilitlendi', 1400); }
    else if (a === 'nolock') { lock = { pin: '', cats: [] }; saveLock(); drawSets(); toast('Ebeveyn kilidi kaldırıldı', 1600); }
    else if (a === 'setpin') askPin('Yeni PIN', v => { askPin('Yeni PIN (tekrar)', w => { if (v !== w) { closeModal(); toast('PIN\'ler aynı değil', 2000); return; } lock.pin = hash(w); unlocked = true; saveLock(); closeModal(); drawSets(); toast('PIN kaydedildi', 1600); }); });
  });
  sets.addEventListener('change', e => {
    if (e.target.id === 'pc_proxy') { S.proxy = e.target.value.trim(); saveSt(); }
  });

  /* ---------- klavye: üst katmanlar önce ---------- */
  function detNav(k, ae) {
    const go = el => { if (!el) return false; el.focus(); el.scrollIntoView({ block: 'nearest' }); return true; };
    const chip = det.querySelector('.pcd-seasons .chip.on'), eps = [...det.querySelectorAll('.pcd-ep')];
    if (k === 'ArrowDown' && ae.closest('.pcd-btns')) return go(chip);
    if (k === 'ArrowDown' && ae.closest('.pcd-seasons')) return go(eps[0]);
    if (k === 'ArrowUp' && ae.closest('.pcd-seasons')) { det.scrollTop = 0; return go(det.querySelector('.pcd-main')); }
    const i = eps.indexOf(ae);
    if (i >= 0 && (k === 'ArrowLeft' || k === 'ArrowRight')) return go(eps[i + (k === 'ArrowLeft' ? -1 : 1)]) || true;
    return false;
  }
  window.addEventListener('keydown', e => {
    const k = e.key, isDigit = /^[0-9]$/.test(k) && !e.ctrlKey && !e.altKey, ae = document.activeElement, enter = k === 'Enter' || k === ' ';
    const stop = () => { kbd = true; e.preventDefault(); e.stopPropagation(); };
    if (!$('#modal').hidden) {
      if ($('#pcdots')) {
        const key = isDigit ? k : k === 'Backspace' ? 'Sil' : null;
        if (key !== null) { stop(); $(`#sheet [data-n="${key}"]`).click(); }
      }
      return;
    }
    if (!$('#otabar').hidden || !$('#welcome').hidden) return;
    if (playing()) {
      if (!nx.hidden) {
        if (k === 'Escape' || k === 'Backspace') { stop(); hideNext(); }
        else if (enter) { stop(); (nx.contains(ae) ? ae : nx.querySelector('[data-a="go"]')).click(); }
        else if (ARROWS.includes(k)) { stop(); spatial(e, [nx]) || focusIn(nx, '[data-a="go"]'); }
        return;
      }
      if (!P.live || !$('#pmenu').hidden) return;
      if (isDigit) { stop(); if (k === '0' && !digits) prevChannel(); else digit(k); return; }
      if (!zap.hidden) {
        stop(); zapKeep();
        if (k === 'Escape' || k === 'Backspace' || k === 'ArrowDown') hideZap();
        else if (k === 'ArrowLeft' || k === 'ArrowRight') { zi = (zi + (k === 'ArrowLeft' ? -1 : 1) + P.queue.length) % P.queue.length; drawZap(); }
        else if (enter) { const b = zap.contains(ae) ? ae : zap.querySelector(`[data-i="${zi}"]`); b && b.click(); }
        else if (k === 'ArrowUp') { const b = zap.querySelector('.pc-zhead button'); b && b.focus(); }
        return;
      }
      const inUi = !$('#player').classList.contains('idle') && ae && ae.closest && ae.closest('#pui');
      if ((k === 'ArrowLeft' || k === 'ArrowRight') && !inUi) { stop(); showZap(); }
      return;
    }
    const top = !sets.hidden ? sets : D ? det : null;
    if (top) {
      if (k === 'Escape' || k === 'BrowserBack' || (k === 'Backspace' && !(ae && ae.tagName === 'INPUT'))) { stop(); handleBack(); }
      else if (ARROWS.includes(k)) {
        if (ae && ae.tagName === 'INPUT' && (k === 'ArrowLeft' || k === 'ArrowRight')) { e.stopPropagation(); return; }
        stop(); if (!top.contains(ae)) focusIn(top, '.pcd-main,nav .on'); else if (!(top === det && detNav(k, ae))) spatial(e, [top]);
      } else if (enter && ae && top.contains(ae) && ae.tagName === 'BUTTON') { stop(); ae.click(); }
      else e.stopPropagation();
      return;
    }
    if (tab === 'live' && isDigit && !(ae && ae.tagName === 'INPUT')) { stop(); digit(k); }
  }, true);
})();

/* ---------- kategori listesi: sade görünüm (yalnızca Windows) ---------- */
if (document.documentElement.classList.contains('pc')) (() => {
  const LAND = { TR: 'Türkiye', DE: 'Almanya', EN: 'İngilizce', UK: 'İngiltere', US: 'Amerika', FR: 'Fransa', NL: 'Hollanda', AZ: 'Azerbaycan', AR: 'Arapça', IT: 'İtalya', ES: 'İspanya', RU: 'Rusya' };
  const FIX = { tv: 'TV', 'tv+': 'TV+', tod: 'TOD', trt: 'TRT', bein: 'beIN', blutv: 'BluTV', hbo: 'HBO', hd: 'HD', fhd: 'FHD', uhd: 'UHD', '4k': '4K', imdb: 'IMDb', carsamba: 'Çarşamba', persembe: 'Perşembe', sali: 'Salı', altyazili: 'Altyazılı', gerceklik: 'Gerçeklik', yabanci: 'Yabancı', cocuk: 'Çocuk', muzik: 'Müzik', belgesel: 'Belgesel', gunluk: 'Günlük' };
  const title = s => s.replace(/İ/g, 'i').split(/\s+/).map(w => { const l = w.toLowerCase(); return FIX[l] || l.charAt(0).toUpperCase() + l.slice(1); }).join(' ');
  function parse(raw, t) {
    const m = /^\s*\[?([A-Z]{2,3})\]?\s*[|:]\s*(.+)$/.exec(raw);
    let n = m ? m[2] : raw;
    if (n === n.toLocaleUpperCase('en')) n = title(n);
    const cut = t === 'series' ? /\s+(dizi|diziler|dizileri|series|serien)$/i : t === 'movie' ? /\s+(film|filmler|filmleri|movies|filme)$/i : null;
    if (cut) n = n.replace(cut, '') || n;
    return { land: m ? m[1] : '', name: n };
  }
  window.pcCat = parse;
  const color = n => { let h = 0; for (const c of n) h = (h * 31 + c.charCodeAt(0)) % 360; return `hsl(${h} 62% 46%)`; };
  const BRAND = [[/netflix/i, '#e50914'], [/disney/i, '#1463d8'], [/amazon|prime/i, '#1399c6'], [/apple/i, '#6b7280'], [/blutv|max|hbo/i, '#5b2be0'], [/exxen/i, '#e0a100'], [/gain/i, '#e0186c'], [/bein/i, '#6d28d9'], [/anime|animasyon/i, '#f97316'], [/belgesel/i, '#15803d'], [/spor/i, '#16a34a'], [/haber/i, '#dc2626'], [/çocuk|cocuk/i, '#f59e0b']];
  const brand = n => (BRAND.find(([re]) => re.test(n)) || [])[1] || color(n);
  /* kullanıcının kendi eklediği logolar: aynı platformun bütün kategorilerinde kullanılır */
  let logos = LS.get('logos', {});
  const logoKey = n => { const hit = BRAND.find(([re]) => re.test(n)); return hit ? hit[0].source : n.toLocaleLowerCase('tr'); };
  const pick = document.createElement('input'); pick.type = 'file'; pick.accept = 'image/*'; pick.id = 'pclogo'; pick.hidden = true; document.body.appendChild(pick);
  let pickKey = '';
  $('#cats').addEventListener('contextmenu', e => {
    const b = e.target.closest('.cat'); if (!b || ['*', '★', '▶', '✦'].includes(b.dataset.cat)) return;
    e.preventDefault(); pickKey = logoKey(parse(b.dataset.cat, tab).name);
    if (logos[pickKey] && confirm('Bu logo kaldırılsın mı?\n(Tamam: kaldır · İptal: yeni resim seç)')) { delete logos[pickKey]; LS.set('logos', logos); renderCats(); return; }
    pick.value = ''; pick.click();
  });
  pick.addEventListener('change', () => {
    const f = pick.files[0]; if (!f) return; const img = new Image(), url = URL.createObjectURL(f);
    img.onload = () => {
      const c = document.createElement('canvas'), k = 72 / Math.max(img.width, img.height); c.width = Math.max(1, Math.round(img.width * k)); c.height = Math.max(1, Math.round(img.height * k));
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
      logos[pickKey] = c.toDataURL('image/png'); LS.set('logos', logos); renderCats(); toast('Logo eklendi', 1400);
    };
    img.onerror = () => { URL.revokeObjectURL(url); toast('Bu resim açılamadı', 2500); };
    img.src = url;
  });
  let lock = { pin: '', cats: [] };
  const base = renderCats;
  renderCats = function () {
    const keep = $('#cats').scrollTop;
    base(); if (NOCAT.includes(tab) || tab === 'home') return;
    lock = LS.get('lock', { pin: '', cats: [] });
    const box = $('#cats'); let prev = '';
    for (const b of [...box.querySelectorAll('.cat')]) {
      const raw = b.dataset.cat, label = b.querySelector('b');
      if (raw === '*' || raw === '★' || raw === '▶' || raw === '✦') { b.classList.add('pc-sys'); label.textContent = label.textContent.replace(/^[★▶✦]\s*/, ''); b.insertAdjacentHTML('afterbegin', `<i>${raw === '*' ? '≡' : raw}</i>`); continue; }
      const p = parse(raw, tab);
      if (p.land && p.land !== prev) { prev = p.land; b.insertAdjacentHTML('beforebegin', `<div class="pc-land">${esc(LAND[p.land] || p.land)}</div>`); }
      label.textContent = p.name; b.title = raw + ' — sağ tık: logo ekle';
      const key = logoKey(p.name), logo = logos[key];
      b.insertAdjacentHTML('afterbegin', logo ? `<i class="has"><img src="${logo}" alt=""></i>` : `<i style="background:${brand(p.name)}">${esc(p.name.charAt(0).toUpperCase())}</i>`);
    }
    box.scrollTop = keep;
    const on = box.querySelector('.cat.on');
    if (on) { const r = on.getBoundingClientRect(), o = box.getBoundingClientRect(); if (r.top < o.top || r.bottom > o.bottom) on.scrollIntoView({ block: 'nearest' }); }
  };
})();

/* ---------- Canlı TV liste ekranı (yalnızca Windows, v2.9.0) ---------- */
if (document.documentElement.classList.contains('pc')) (() => {
  const st = document.createElement('div'); st.id = 'pcstage'; st.hidden = true;
  st.innerHTML = `<aside class="st-cats"><button class="st-back" data-s="back">← Ana sayfa</button><nav></nav></aside>
    <section class="st-list"><input class="st-q" type="search" placeholder="Kanal ara…" autocomplete="off"><div class="st-rows"></div></section>
    <div class="st-view"><time></time><div class="st-info"><h1></h1><p></p><u><i></i></u><small></small><button class="st-arch" data-s="arch">⏮ Geçmiş yayınlar</button></div></div>`;
  document.body.appendChild(st);
  const q = s => st.querySelector(s), nav = q('nav'), box = q('.st-rows'), find = q('.st-q');
  const clean = s => String(s || '').replace(/^\s*\[?[A-Z]{2,3}\]?\s*[|:]\s*/, '') || String(s || '');
  const inFull = () => (!$('#player').hidden && !P.mini) || (P.exoActive && !P.mini);
  const on = () => !OG_LISTE_ANADA() && tab === 'live' && playlists.length > 0 && data.live.length > 0;
  const blocked = () => !$('#modal').hidden || !$('#welcome').hidden || !$('#pcs').hidden || !$('#pcd').hidden;
  let selAt = 0, catSig = '', top = 0;
  const cur = () => view[li];

  function drawCats() {
    const list = [['*', 'Tümü'], ['★', '★ Favoriler'], ['✦', '✦ Yeni'], ...getCats().map(([g]) => [g, clean(g)])];
    const sig = JSON.stringify(list);
    if (sig !== catSig) { catSig = sig; nav.innerHTML = list.map(([id, n]) => `<button data-cat="${esc(id)}">${esc(n)}</button>`).join(''); }
    for (const b of nav.children) b.classList.toggle('on', b.dataset.cat === cat);
    const sel = nav.querySelector('.on'); if (sel && !nav.contains(document.activeElement)) sel.scrollIntoView({ block: 'nearest' });
  }
  function drawInfo() {
    const x = cur(), arch = q('.st-arch'), h = q('.st-info h1'), p = q('.st-info p'), bar = q('.st-info u'), nx = q('.st-info small');
    if (!x) { h.textContent = query ? 'Sonuç yok' : cat === '★' ? 'Favori kanal yok' : 'Kanal yok'; p.textContent = nx.textContent = ''; arch.hidden = bar.hidden = true; return; }
    const nn = nowNext(x);
    h.textContent = nn && nn.cur[2] ? nn.cur[2] : clean(x.n);
    p.textContent = nn ? `${clean(x.n)}  ·  ${hm(nn.cur[0])} – ${hm(nn.cur[1])}` : 'Program bilgisi yok';
    nx.textContent = nn && nn.next ? `Sırada: ${nn.next[2]}` : '';
    bar.hidden = !nn; if (nn) bar.firstElementChild.style.width = Math.max(0, Math.min(100, (Date.now() - nn.cur[0]) / (nn.cur[1] - nn.cur[0]) * 100)) + '%';
    arch.hidden = !x.ar;
  }
  /* yalnızca ekrana sığan satırlar çizilir: binlerce kanalda da hızlı kalır */
  const rowH = () => Math.max(28, Math.round(window.innerHeight * .04));
  const fits = () => Math.max(1, Math.floor((box.clientHeight || window.innerHeight - 60) / rowH()));
  const bound = () => { top = Math.max(0, Math.min(top, view.length - fits())); };
  function row(i) {
    const x = view[i], name = esc(clean(x.n));
    const logo = x.l ? `<img src="${esc(x.l)}" referrerpolicy="no-referrer" alt="" loading="lazy" onerror="this.remove()">` : '';
    return `<button class="st-row ${i === li ? 'f' : ''}" data-i="${i}" title="${name}" style="height:${rowH()}px"><s>${x.no || i + 1}</s><span class="st-logo">${logo}</span><b>${name}</b><em>${favs.has(x.k) ? '★' : ''}</em></button>`;
  }
  function drawList() {
    const n = view.length;
    if (n) li = Math.max(0, Math.min(n - 1, li));
    bound();
    let h = ''; for (let i = top; i < Math.min(n, top + fits()); i++) h += row(i);
    box.innerHTML = h; drawInfo();
  }
  function reveal(center) {
    const f = fits();
    if (center) top = li - Math.floor(f / 2);
    else if (li < top + 1) top = li - 1;
    else if (li > top + f - 2) top = li - f + 2;
    bound();
  }
  function draw() { if (!on()) return; drawCats(); reveal(true); drawList(); }
  function select(i, now) {
    const n = view.length; if (!n) return;
    li = (i + n) % n; zone = 'list'; selAt = now ? 0 : Date.now();
    LS.set('stch', view[li].k); reveal(); drawList(); tick();
  }
  function toCards() { if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur(); zone = 'list'; reveal(); drawList(); }
  function toTop() { zone = 'ui'; const b = nav.querySelector('.on') || nav.firstElementChild; if (b) b.focus(); }

  /* durum: görünürlük, saat, seçili kanalın önizlemesi */
  function tick() {
    const show = on() && !inFull();
    if (st.hidden === show) { st.hidden = !show; document.body.classList.toggle('staged', show); if (show) { draw(); placeMini(); } }
    if (!show) return;
    if (box.childElementCount !== Math.min(view.length - top, fits())) drawList();
    q('time').textContent = new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
    const playingNow = P.mini && P.item && !$('#player').hidden;
    st.classList.toggle('nov', !playingNow && !P.exoActive);
    const x = cur();
    if (x && (zone === 'list' || !playingNow) && !blocked() && !(P.mini && P.item && P.item.k === x.k) && Date.now() - selAt > 600) { playMini(x); placeMini(); st.classList.remove('nov'); }
  }
  setInterval(tick, 300);
  setInterval(() => { if (!st.hidden) drawInfo(); }, 20000);

  /* mevcut uygulama ile bağlantılar */
  const oPlace = placeMini;
  placeMini = function () {
    if (!on() || (P.exoActive && hasExo)) return oPlace();
    if (!P.mini) return; const p = $('#player'); const w = q('.st-view').getBoundingClientRect().left; p.style.left = w + 'px'; p.style.top = '0'; p.style.width = `calc(100% - ${w}px)`; p.style.height = '100%';
  };
  const oBuild = buildView;
  buildView = function () {
    oBuild(); if (tab !== 'live') return;
    const k = P.mini && P.item ? P.item.k : LS.get('stch', ''), i = view.findIndex(x => x.k === k);
    li = i < 0 ? 0 : i; selAt = Date.now(); draw();
  };
  const oTab = setTab;
  setTab = function (t) { oTab(t); if (t === 'live') { find.value = ''; setTimeout(() => { tick(); if (on()) { draw(); toCards(); } }, 60); } else tick(); };
  const oEnter = enterList;
  enterList = function () { if (st.hidden) return oEnter(); toCards(); };
  const oFocus = focusCat;
  focusCat = function () { if (st.hidden) return oFocus(); toTop(); };
  const oSetLi = setLi;
  setLi = function (n) { if (st.hidden) return oSetLi(n); select(n); };
  const oSide = updateSide;
  updateSide = function (x) { oSide(x); if (on() && x) { const i = view.indexOf(x); if (i >= 0 && i !== li) { li = i; LS.set('stch', x.k); } if (!st.hidden) { reveal(); drawList(); } } };
  const oFull = goFull;
  goFull = function () { oFull(); tick(); };
  const oClose = doClose;
  doClose = function () { oClose(); selAt = Date.now(); tick(); if (!st.hidden) toCards(); };
  const oOpen = openPlayer;
  openPlayer = function (a, b, c) { const r = oOpen(a, b, c); tick(); return r; };
  const oFav = toggleFav;
  toggleFav = function (x) { oFav(x); if (!st.hidden) drawList(); };

  st.addEventListener('click', e => {
    kbd = false;
    const c = e.target.closest('.st-row'), k = e.target.closest('[data-cat]'), s = e.target.closest('[data-s]');
    if (k) { const id = k.dataset.cat, go = () => { cat = id; buildView(); zone = 'list'; selAt = Date.now(); }; return window.pcLockedCat(id) ? window.pcUnlock(go) : go(); }
    if (c) { const i = +c.dataset.i; if (i !== li) return select(i, true); tick(); if (P.mini) goFull(); else activateLive(cur(), true); return; }
    if (s) { if (s.dataset.s === 'back') setTab('home'); else { const b = document.createElement('button'); b.className = 'pc-archbtn'; sideItem = cur(); $('#side').appendChild(b); b.click(); b.remove(); } return; }
    if (e.target.closest('.st-view') && !e.target.closest('.st-info') && P.mini) goFull();
  });
  let catWas = null; /* arama bütün kanallarda; silinince eski kategoriye dönülür */
  find.addEventListener('input', () => { query = find.value; if (query.trim()) { if (cat !== '*') { catWas = cat; cat = '*'; } } else if (catWas != null) { cat = catWas; catWas = null; } buildView(); zone = 'ui'; });
  nav.addEventListener('click', () => { catWas = null; }, true);
  box.addEventListener('wheel', e => { top += Math.sign(e.deltaY) * 3; drawList(); }, { passive: true });
  window.addEventListener('resize', () => { if (!st.hidden) { reveal(); drawList(); placeMini(); } });

  window.addEventListener('keydown', e => {
    if (e.defaultPrevented || st.hidden || blocked() || !$('#otabar').hidden) return;
    const k = e.key, ae = document.activeElement, x = cur();
    const stop = () => { kbd = true; e.preventDefault(); e.stopPropagation(); };
    if (ae === find) {
      if (k === 'Escape') { stop(); find.value = ''; query = ''; buildView(); toCards(); }
      else if (k === 'Enter' || k === 'ArrowDown') { stop(); toCards(); }
      else e.stopPropagation();
      return;
    }
    if (ae && st.contains(ae) && zone === 'ui') {
      const inNav = nav.contains(ae), all = [...st.querySelectorAll('.st-back,nav button')], at = all.indexOf(ae);
      if (k === 'ArrowUp' || k === 'ArrowDown') { stop(); const n = all[at + (k === 'ArrowUp' ? -1 : 1)]; if (n) { n.focus(); n.scrollIntoView({ block: 'nearest' }); } }
      else if (k === 'ArrowRight') { stop(); toCards(); }
      else if (k === 'Enter' || k === ' ') { stop(); ae.click(); if (inNav && $('#modal').hidden) toCards(); }
      else if (k === 'Escape' || k === 'Backspace' || k === 'BrowserBack') { stop(); setTab('home'); }
      else if (k === 'ArrowLeft') stop();
      return;
    }
    if (k === 'ArrowUp' && li === 0) { stop(); find.focus(); zone = 'ui'; }
    else if (k === 'ArrowUp' || k === 'ChannelDown') { stop(); select(li - 1); }
    else if (k === 'ArrowDown' || k === 'ChannelUp') { stop(); select(li + 1); }
    else if (k === 'PageUp') { stop(); select(Math.max(0, li - fits())); }
    else if (k === 'PageDown') { stop(); select(Math.min(view.length - 1, li + fits())); }
    else if (k === 'Home') { stop(); select(0); } else if (k === 'End') { stop(); select(view.length - 1); }
    else if (k === 'ArrowLeft') { stop(); toTop(); }
    else if (k === 'ArrowRight') { stop(); if (x && x.ar) q('.st-arch').click(); }
    else if (k === 'Enter' || k === ' ') { stop(); if (x) activateLive(x, true); }
    else if (k === 'f' || k === 'F' || isRed(e)) { stop(); x && toggleFav(x); }
    else if (k === '/') { stop(); zone = 'ui'; find.focus(); }
    else if (k === 'Escape' || k === 'Backspace' || k === 'BrowserBack') { stop(); toTop(); }
  }, true);
})();
