(() => {
  'use strict';

  const CFG = window.SITE_CONFIG || {};
  const DICT = window.I18N || {};
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const PASSCODE = '1209';

  const safeGet = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const safeSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* ignore */ } };

  /* ---------------- i18n ---------------- */
  let lang = safeGet('lang');
  if (lang !== 'ar' && lang !== 'en') lang = (navigator.language || '').toLowerCase().startsWith('ar') ? 'ar' : 'en';
  const t = (k) => (DICT[lang] && DICT[lang][k]) || (DICT.en && DICT.en[k]) || k;
  const listeners = [];

  function applyLang() {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.title = t('title');
    $$('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
    $$('[data-i18n-aria]').forEach((el) => { el.setAttribute('aria-label', t(el.dataset.i18nAria)); });
    $('#langBtn').textContent = t('langBtn');
    $('#langBtn').setAttribute('aria-label', lang === 'ar' ? 'Switch to English' : 'التبديل إلى العربية');
    listeners.forEach((fn) => fn());
  }
  $('#langBtn').addEventListener('click', () => {
    lang = lang === 'ar' ? 'en' : 'ar';
    safeSet('lang', lang);
    applyLang();
  });

  /* ---------------- Secret gate ---------------- */
  const gate = $('#gate');
  const pins = $$('.pin-in');
  const gateMsg = $('#gateMsg');
  const site = $('#site');

  function unlock(instant) {
    document.body.classList.remove('locked');
    site.removeAttribute('aria-hidden');
    if (instant) { gate.hidden = true; startReveal(); return; }
    gate.classList.add('open');
    setTimeout(() => { gate.hidden = true; }, reduceMotion ? 50 : 1300);
    startReveal();
  }

  function checkPin() {
    const v = pins.map((p) => p.value).join('');
    if (v.length < 4) return;
    if (v === PASSCODE) {
      gateMsg.textContent = '';
      try { sessionStorage.setItem('unlocked', '1'); } catch (e) { /* ignore */ }
      unlock(false);
    } else {
      gateMsg.textContent = t('gate.wrong');
      gate.classList.remove('shake');
      void gate.offsetWidth;
      gate.classList.add('shake');
      pins.forEach((p) => { p.value = ''; });
      pins[0].focus();
    }
  }
  listeners.push(() => { if (gateMsg.textContent) gateMsg.textContent = t('gate.wrong'); });

  pins.forEach((inp, i) => {
    inp.addEventListener('input', () => {
      inp.value = inp.value.replace(/\D/g, '').slice(-1);
      if (inp.value && i < pins.length - 1) pins[i + 1].focus();
      checkPin();
    });
    inp.addEventListener('keydown', (e) => {
      if (e.key === 'Backspace' && !inp.value && i > 0) { pins[i - 1].focus(); pins[i - 1].value = ''; }
    });
    inp.addEventListener('paste', (e) => {
      const txt = ((e.clipboardData || window.clipboardData).getData('text') || '').replace(/\D/g, '').slice(0, 4);
      if (!txt) return;
      e.preventDefault();
      txt.split('').forEach((c, k) => { if (pins[k]) pins[k].value = c; });
      pins[Math.min(txt.length, 3)].focus();
      checkPin();
    });
  });
  $('#pinForm').addEventListener('submit', (e) => e.preventDefault());

  /* ---------------- Reveal on scroll ---------------- */
  let io;
  function startReveal() {
    const els = $$('.reveal');
    if (!('IntersectionObserver' in window) || reduceMotion) { els.forEach((e) => e.classList.add('in')); return; }
    io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -6% 0px' });
    els.forEach((e, i) => { e.style.transitionDelay = (i % 4) * 0.08 + 's'; io.observe(e); });
  }

  /* ---------------- Story counter ---------------- */
  const startDate = new Date(CFG.startDate || '2026-12-09T00:00:00+01:00');
  const nf = () => new Intl.NumberFormat(lang === 'ar' ? 'ar-EG' : 'en-US');
  function tick() {
    let diff = Math.max(0, Date.now() - startDate.getTime());
    const s = Math.floor(diff / 1000);
    const d = Math.floor(s / 86400);
    const h = Math.floor((s % 86400) / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    const f = nf();
    $('#cDays').textContent = f.format(d);
    $('#cHours').textContent = f.format(h);
    $('#cMins').textContent = f.format(m);
    $('#cSecs').textContent = f.format(sec);
  }
  tick();
  setInterval(tick, 1000);

  /* ---------------- Letter ---------------- */
  const letterCard = $('#letterCard');
  const typed = $('#letterTyped');
  let typing = null;
  let letterState = 'closed'; // closed | typing | done

  function letterText() { return t('letter.body'); }
  function finishLetter() {
    clearInterval(typing);
    typed.textContent = letterText();
    typed.classList.remove('caret');
    letterState = 'done';
    $('#skipLetter').hidden = true;
  }
  function startLetter() {
    if (letterState !== 'closed') return;
    letterCard.classList.add('open');
    $('#openLetter').setAttribute('aria-expanded', 'true');
    if (reduceMotion) { finishLetter(); return; }
    letterState = 'typing';
    const chars = Array.from(letterText());
    let i = 0;
    typed.classList.add('caret');
    typing = setInterval(() => {
      i += 1;
      typed.textContent = chars.slice(0, i).join('');
      if (i >= chars.length) finishLetter();
    }, 32);
  }
  $('#openLetter').addEventListener('click', startLetter);
  $('#skipLetter').addEventListener('click', finishLetter);
  listeners.push(() => { if (letterState === 'done') typed.textContent = letterText(); else if (letterState === 'typing') finishLetter(); });

  /* ---------------- Dialog helpers ---------------- */
  function bindDialog(dlg, opts = {}) {
    dlg.addEventListener('click', (e) => {
      if (e.target === dlg || e.target.closest('[data-close]')) dlg.close();
    });
    dlg.addEventListener('close', () => { if (opts.onClose) opts.onClose(); });
  }

  /* ---------------- Gifts ---------------- */
  const giftDlg = $('#giftDlg');
  bindDialog(giftDlg);
  const giftIcons = {
    flower: '<svg viewBox="0 0 60 170"><use href="#tulip"/></svg>',
    wish: '<span>✦</span>',
    promise: '<span>♡</span>'
  };
  let openGift = null;
  function fillGift() {
    if (!openGift) return;
    $('#giftTitle').textContent = t('gift.' + openGift + '.name');
    $('#giftText').textContent = t('gift.' + openGift + '.text');
  }
  $$('[data-gift]').forEach((b) => b.addEventListener('click', () => {
    openGift = b.dataset.gift;
    $('#giftIco').innerHTML = giftIcons[openGift];
    $('#giftIco').className = 'dlg-ico ' + openGift;
    fillGift();
    giftDlg.showModal();
  }));
  giftDlg.addEventListener('close', () => { openGift = null; });
  listeners.push(fillGift);

  /* ---------------- Flowers bloom ---------------- */
  const bouquet = $('#bouquet');
  if (bouquet) {
    const bo = new IntersectionObserver((en) => {
      if (en[0].isIntersecting) { bouquet.classList.add('bloom'); bo.disconnect(); }
    }, { threshold: 0.35 });
    bo.observe(bouquet);
  }

  /* ---------------- Storage (IndexedDB + optional Supabase) ---------------- */
  const idb = {
    db: null,
    open() {
      if (this.db) return Promise.resolve(this.db);
      return new Promise((res, rej) => {
        const r = indexedDB.open('milochty', 1);
        r.onupgradeneeded = () => {
          r.result.createObjectStore('photos', { keyPath: 'id' });
          r.result.createObjectStore('kv');
        };
        r.onsuccess = () => { this.db = r.result; res(r.result); };
        r.onerror = () => rej(r.error);
      });
    },
    async tx(store, mode, fn) {
      const db = await this.open();
      return new Promise((res, rej) => {
        const tx = db.transaction(store, mode);
        const req = fn(tx.objectStore(store));
        tx.oncomplete = () => res(req && req.result);
        tx.onerror = () => rej(tx.error);
      });
    }
  };

  const sb = CFG.supabase || {};
  const remote = !!(sb.url && sb.anonKey);
  const sbHeaders = () => ({ apikey: sb.anonKey, Authorization: 'Bearer ' + sb.anonKey });
  const sbBase = () => sb.url.replace(/\/$/, '') + '/storage/v1/object';
  const bucket = sb.bucket || 'moments';

  const store = {
    async list() {
      if (remote) {
        const r = await fetch(sbBase() + '/list/' + bucket, {
          method: 'POST',
          headers: { ...sbHeaders(), 'Content-Type': 'application/json' },
          body: JSON.stringify({ prefix: '', limit: 300, sortBy: { column: 'created_at', order: 'asc' } })
        });
        if (!r.ok) throw new Error('list ' + r.status);
        const rows = await r.json();
        return rows.filter((x) => x.id && x.name && !x.name.startsWith('.')).map((x) => ({
          id: x.name, remote: true,
          url: sbBase() + '/public/' + bucket + '/' + encodeURIComponent(x.name)
        }));
      }
      const all = (await idb.tx('photos', 'readonly', (s) => s.getAll())) || [];
      all.sort((a, b) => a.ts - b.ts);
      return all.map((p) => ({ id: p.id, remote: false, url: URL.createObjectURL(p.blob) }));
    },
    async add(blob) {
      const id = Date.now() + '-' + Math.random().toString(36).slice(2, 8);
      if (remote) {
        const name = id + '.jpg';
        const r = await fetch(sbBase() + '/' + bucket + '/' + name, {
          method: 'POST',
          headers: { ...sbHeaders(), 'Content-Type': blob.type || 'image/jpeg' },
          body: blob
        });
        if (!r.ok) throw new Error('upload ' + r.status);
        return { id: name, remote: true, url: sbBase() + '/public/' + bucket + '/' + encodeURIComponent(name) };
      }
      await idb.tx('photos', 'readwrite', (s) => s.put({ id, blob, ts: Date.now() }));
      return { id, remote: false, url: URL.createObjectURL(blob) };
    },
    async remove(p) {
      if (p.remote) {
        const r = await fetch(sbBase() + '/' + bucket, {
          method: 'DELETE',
          headers: { ...sbHeaders(), 'Content-Type': 'application/json' },
          body: JSON.stringify({ prefixes: [p.id] })
        });
        if (!r.ok) throw new Error('delete ' + r.status);
        return;
      }
      await idb.tx('photos', 'readwrite', (s) => s.delete(p.id));
    }
  };

  function downscale(file, max = 1600, quality = 0.82) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        const k = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * k);
        c.height = Math.round(img.height * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        c.toBlob((b) => (b ? resolve(b) : reject(new Error('blob'))), 'image/jpeg', quality);
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('img')); };
      img.src = url;
    });
  }

  /* ---------------- Gallery ---------------- */
  let photos = [];
  let galFallback = false;
  const gallery = $('#gallery');
  const galStatus = $('#galStatus');
  let statusKey = null;
  function setStatus(key) { statusKey = key; galStatus.textContent = key ? t(key) : ''; }
  listeners.push(() => { if (statusKey) galStatus.textContent = t(statusKey); renderGallery(); });

  function baseStatus() { setStatus(galFallback ? 'moments.fallback' : (remote ? 'moments.remote' : 'moments.local')); }

  function renderGallery() {
    gallery.textContent = '';
    $('#galEmpty').hidden = photos.length > 0;
    photos.forEach((p, i) => {
      const fig = document.createElement('div');
      fig.className = 'tile';
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'tile-open';
      b.setAttribute('aria-label', t('moments.photo') + ' ' + (i + 1));
      const im = document.createElement('img');
      im.src = p.url; im.alt = ''; im.loading = 'lazy'; im.decoding = 'async';
      b.appendChild(im);
      b.addEventListener('click', () => openLb(i));
      const d = document.createElement('button');
      d.type = 'button'; d.className = 'tile-del'; d.textContent = '✕';
      d.setAttribute('aria-label', t('moments.del'));
      d.addEventListener('click', () => removePhoto(i));
      fig.append(b, d);
      gallery.appendChild(fig);
    });
  }

  async function loadPhotos() {
    try {
      photos = await store.list();
    } catch (e) {
      if (remote) {
        galFallback = true;
        try {
          const all = (await idb.tx('photos', 'readonly', (s) => s.getAll())) || [];
          photos = all.sort((a, b) => a.ts - b.ts).map((p) => ({ id: p.id, remote: false, url: URL.createObjectURL(p.blob) }));
        } catch (e2) { photos = []; }
      } else { photos = []; }
    }
    renderGallery();
    baseStatus();
  }

  async function removePhoto(i) {
    const p = photos[i];
    if (!p || !window.confirm(t('moments.confirm'))) return;
    try {
      await store.remove(p);
      photos.splice(i, 1);
      renderGallery();
      if (lb.open) { if (!photos.length) lb.close(); else openLb(Math.min(i, photos.length - 1)); }
    } catch (e) { setStatus('moments.error'); }
  }

  $('#photoInput').addEventListener('change', async (e) => {
    const files = Array.from(e.target.files || []).filter((f) => f.type.startsWith('image/'));
    e.target.value = '';
    if (!files.length) return;
    setStatus('moments.saving');
    let failed = false;
    for (const f of files) {
      try {
        const blob = await downscale(f);
        photos.push(await store.add(blob));
        renderGallery();
      } catch (err) { failed = true; }
    }
    if (failed) setStatus('moments.error'); else baseStatus();
  });

  /* ---------------- Lightbox ---------------- */
  const lb = $('#lb');
  const lbImg = $('#lbImg');
  let cur = 0;
  bindDialog(lb);
  function openLb(i) {
    cur = (i + photos.length) % photos.length;
    lbImg.classList.add('fade');
    const p = photos[cur];
    const next = new Image();
    next.onload = () => { lbImg.src = p.url; requestAnimationFrame(() => lbImg.classList.remove('fade')); };
    next.src = p.url;
    $('#lbCount').textContent = (cur + 1) + ' / ' + photos.length;
    const multi = photos.length > 1;
    $('#lbPrev').hidden = !multi; $('#lbNext').hidden = !multi;
    if (!lb.open) lb.showModal();
  }
  $('#lbPrev').addEventListener('click', () => openLb(cur - 1));
  $('#lbNext').addEventListener('click', () => openLb(cur + 1));
  $('#lbDel').addEventListener('click', () => removePhoto(cur));
  lb.addEventListener('keydown', (e) => {
    const rtl = document.documentElement.dir === 'rtl';
    if (e.key === 'ArrowRight') openLb(cur + (rtl ? -1 : 1));
    if (e.key === 'ArrowLeft') openLb(cur + (rtl ? 1 : -1));
  });
  let sx = null;
  lb.addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener('touchend', (e) => {
    if (sx === null || photos.length < 2) return;
    const dx = e.changedTouches[0].clientX - sx;
    sx = null;
    if (Math.abs(dx) > 50) openLb(cur + (dx < 0 ? 1 : -1));
  }, { passive: true });

  /* ---------------- Music player ---------------- */
  const audio = $('#audio');
  const playBtn = $('#playBtn');
  const seek = $('#seek');
  const vol = $('#vol');
  const music = CFG.music || {};
  let musicMsgKey = null;
  let localMusicUrl = null;

  function setMusicMsg(k) { musicMsgKey = k; $('#musicMsg').textContent = k ? t(k) : ''; }
  function fmt(s) { if (!isFinite(s)) return '0:00'; const m = Math.floor(s / 60); const r = Math.floor(s % 60); return m + ':' + String(r).padStart(2, '0'); }
  function renderSong() {
    $('#songTitle').textContent = music.title || t('music.defaultTitle');
    $('#songArtist').textContent = music.artist || t('music.defaultArtist');
    playBtn.setAttribute('aria-label', audio.paused ? t('music.play') : t('music.pause'));
    if (musicMsgKey) $('#musicMsg').textContent = t(musicMsgKey);
  }
  listeners.push(renderSong);

  async function initMusic() {
    try {
      const blob = await idb.tx('kv', 'readonly', (s) => s.get('song'));
      if (blob) { localMusicUrl = URL.createObjectURL(blob); audio.src = localMusicUrl; return; }
    } catch (e) { /* ignore */ }
    audio.src = music.src || 'assets/music/song.mp3';
  }

  playBtn.addEventListener('click', async () => {
    if (!audio.src) await initMusic();
    if (audio.paused) {
      try { await audio.play(); setMusicMsg(null); } catch (e) {
        if (audio.error) setMusicMsg('music.missing'); else setMusicMsg('music.blocked');
      }
    } else { audio.pause(); }
  });
  audio.addEventListener('play', () => { document.body.classList.add('playing'); renderSong(); });
  audio.addEventListener('pause', () => { document.body.classList.remove('playing'); renderSong(); });
  audio.addEventListener('error', () => { document.body.classList.remove('playing'); if (audio.src) setMusicMsg('music.missing'); renderSong(); });
  audio.addEventListener('loadedmetadata', () => { $('#tDur').textContent = fmt(audio.duration); });
  audio.addEventListener('timeupdate', () => {
    $('#tNow').textContent = fmt(audio.currentTime);
    if (audio.duration) { seek.value = (audio.currentTime / audio.duration) * 100; seek.style.setProperty('--p', seek.value + '%'); }
  });
  audio.addEventListener('ended', () => { audio.currentTime = 0; seek.value = 0; seek.style.setProperty('--p', '0%'); });
  seek.addEventListener('input', () => { if (audio.duration) audio.currentTime = (seek.value / 100) * audio.duration; seek.style.setProperty('--p', seek.value + '%'); });
  vol.addEventListener('input', () => { audio.volume = parseFloat(vol.value); vol.style.setProperty('--p', (vol.value * 100) + '%'); });
  audio.volume = 0.8; vol.style.setProperty('--p', '80%');

  $('#mp3Input').addEventListener('change', async (e) => {
    const f = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!f) return;
    try { await idb.tx('kv', 'readwrite', (s) => s.put(f, 'song')); } catch (err) { /* playing still works for this session */ }
    if (localMusicUrl) URL.revokeObjectURL(localMusicUrl);
    localMusicUrl = URL.createObjectURL(f);
    audio.src = localMusicUrl;
    setMusicMsg(null);
    audio.play().catch(() => setMusicMsg('music.blocked'));
  });

  /* ---------------- Finale: stars + surprise ---------------- */
  const cv = $('#stars');
  const cx = cv.getContext('2d');
  let stars = [];
  let finaleVisible = false;
  function sizeStars() {
    const r = cv.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = r.width * dpr; cv.height = r.height * dpr;
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.round((r.width * r.height) / 9000);
    stars = Array.from({ length: n }, () => ({
      x: Math.random() * r.width, y: Math.random() * r.height,
      r: Math.random() * 1.4 + 0.3, p: Math.random() * Math.PI * 2, s: Math.random() * 0.02 + 0.006,
      heart: Math.random() < 0.08
    }));
  }
  function drawStars() {
    const r = cv.getBoundingClientRect();
    cx.clearRect(0, 0, r.width, r.height);
    stars.forEach((s) => {
      s.p += s.s;
      const a = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(s.p));
      cx.fillStyle = 'rgba(247,241,235,' + a.toFixed(3) + ')';
      if (s.heart) { cx.font = (10 + s.r * 4) + 'px serif'; cx.fillStyle = 'rgba(234,214,207,' + a.toFixed(3) + ')'; cx.fillText('♥', s.x, s.y); }
      else { cx.beginPath(); cx.arc(s.x, s.y, s.r, 0, 6.2832); cx.fill(); }
    });
    if (finaleVisible && !reduceMotion) requestAnimationFrame(drawStars);
  }
  sizeStars(); drawStars();
  window.addEventListener('resize', () => { sizeStars(); drawStars(); });
  new IntersectionObserver((en) => {
    const was = finaleVisible; finaleVisible = en[0].isIntersecting;
    if (finaleVisible && !was) drawStars();
  }, { threshold: 0.05 }).observe($('#finale'));

  const surprise = $('#surprise');
  const sHearts = $('#sHearts');
  let heartTimer = null;
  function spawnHeart() {
    const h = document.createElement('span');
    h.textContent = Math.random() < 0.8 ? '♥' : '✦';
    h.style.left = Math.random() * 100 + '%';
    h.style.fontSize = (14 + Math.random() * 26) + 'px';
    h.style.animationDuration = (4 + Math.random() * 4) + 's';
    h.style.opacity = (0.35 + Math.random() * 0.5).toFixed(2);
    sHearts.appendChild(h);
    setTimeout(() => h.remove(), 8500);
  }
  bindDialog(surprise, { onClose: () => { clearInterval(heartTimer); sHearts.textContent = ''; } });
  $('#surpriseBtn').addEventListener('click', () => {
    surprise.showModal();
    if (reduceMotion) return;
    for (let i = 0; i < 14; i++) setTimeout(spawnHeart, i * 90);
    heartTimer = setInterval(spawnHeart, 320);
  });

  /* ---------------- Boot ---------------- */
  applyLang();
  renderSong();
  loadPhotos();
  initMusic();
  let wasUnlocked = false;
  try { wasUnlocked = sessionStorage.getItem('unlocked') === '1'; } catch (e) { /* ignore */ }
  if (wasUnlocked) unlock(true); else pins[0].focus();
})();
