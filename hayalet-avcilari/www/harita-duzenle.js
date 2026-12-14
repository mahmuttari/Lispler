/* ============================================================
   HAYALET AVCILARI — HARİTA DÜZENLEYİCİ ÇEKİRDEĞİ (HDZ2b1)
   Yalnız index.html?duzenle=1 ile yüklenir (harita-duzenle.html buraya yönlendirir); normal açılışta hiç yüklenmez.
   Harita oyunun kendi kurucusuyla kurulur, sonra oyun durdurulur: hayalet doğmaz, zaman akmaz, HUD gizli, ses kapalı,
   oyuncu kaydı yazılmaz (index.html kancası). Çizim oyunun render()'ı ile, düzenleyici kamerasıyla ve yalnız
   değişiklik/etkileşim olunca yapılır. Düzenlemeler HaritaYama ile yapılır; her değişiklik hyama:<anahtar>'a yazılır.
   Katalog (#hd-sol) ve özellik (#hd-sag) panelleri harita-duzenle-panel.js'te: ona window.HaritaDuzenle açılır.
   Math.random yok.
   ============================================================ */
(function () {
  'use strict';
  if (!window.HD_KIP || window.HaritaDuzenle) return;
  const KLASIK = 30, EN_COK_ADIM = 200, LS_SON = 'hduzenle:son';
  const hy = () => window.HaritaYama;
  const cam = { x: 0, y: 0, z: 0.7 };
  const geriY = [], ileriY = [], dinleyiciler = [], ptr = new Map(), ui = {};
  let secim = '', hazir = false, denemede = false, izgara = 0;
  let seciliK = null, seciliN = null, bekleyen = null, surukle = null, istek = 0, miniTaban = null, sonSay = -1;

  const CSS = [
    'body.hd-kip #screen-game > :not(canvas){display:none!important}',
    'body.hd-kip .screen:not(#screen-game):not(.oyun-onay){display:none!important}',
    'body.hd-kip #toast,body.hd-kip .tur-perde,body.hd-kip .hikaye-perde,body.hd-kip #davet-seridi,body.hd-kip #sur-uyum-serit,body.hd-kip #ony1-yukleme,body.hd-kip .aki-konfeti-tuval{display:none!important}',
    'body.hd-kip #game-canvas{touch-action:none;cursor:default}',
    'body.hd-kip.hd-bekle #game-canvas{cursor:copy}',
    '.oyun-onay{z-index:10000!important}',
    '#hd-ust{position:fixed;top:0;left:0;right:0;z-index:1000;display:flex;flex-wrap:wrap;gap:6px;align-items:center;padding:6px 8px;box-sizing:border-box;max-width:100vw;overflow:hidden;background:rgba(15,23,42,.95);color:#f8fafc;font:600 14px system-ui,sans-serif}',
    '#hd-ust button,#hd-ust select,#hd-zoom button,#hd-don{min-height:36px;padding:4px 10px;border-radius:8px;border:1px solid #475569;background:#1e293b;color:#f8fafc;font:600 14px system-ui,sans-serif;cursor:pointer;white-space:nowrap}',
    '#hd-ust button:disabled{opacity:.45;cursor:default}',
    '#hd-harita{max-width:min(220px,40vw)}',
    '#hd-not{color:#fde047;font-size:13px;flex:1 1 120px;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '#hd-sol,#hd-sag{position:fixed;top:var(--hd-ust,48px);z-index:900;box-sizing:border-box;overflow:auto;background:rgba(15,23,42,.9);color:#f8fafc;font:14px system-ui,sans-serif}',
    '#hd-sol{left:0;bottom:0;width:280px;max-width:45vw}',
    '#hd-sag{right:0;width:260px;max-width:45vw;max-height:calc(100vh - var(--hd-ust,48px) - 330px)}',
    '#hd-sag:empty{display:none}',
    '#hd-say-liste{position:fixed;top:var(--hd-ust,48px);right:8px;z-index:1001;max-height:60vh;overflow:auto;padding:8px 12px;border-radius:8px;background:#0f172a;color:#f8fafc;font:13px system-ui,sans-serif;border:1px solid #475569}',
    '#hd-mini{position:fixed;right:10px;bottom:10px;z-index:950;border:2px solid #475569;border-radius:6px;cursor:pointer;background:#14532d;touch-action:none}',
    '#hd-zoom{position:fixed;right:10px;bottom:160px;z-index:950;display:flex;flex-direction:column;gap:6px}',
    '#hd-zoom button{min-width:44px}',
    '#hd-don{position:fixed;top:8px;left:50%;transform:translateX(-50%);z-index:9000;display:none}',
    'body.hd-dene #hd-don{display:block}',
    'body.hd-dene #hd-ust,body.hd-dene #hd-sol,body.hd-dene #hd-sag,body.hd-dene #hd-mini,body.hd-dene #hd-zoom,body.hd-dene #hd-say-liste,body.hd-dene #btn-tekrar{display:none!important}',
  ].join('');

  try { audio.enabled = false; } catch (e) { /* ses yok */ }
  document.body.classList.add('hd-kip');
  // Oyunda dene sırasında 'Menüye dön' düzenleyiciye döner
  const cikisAsil = window.quitToMenu;
  window.quitToMenu = function () { if (denemede) { donus(); return undefined; } return cikisAsil.apply(this, arguments); };

  // ---------- yardımcılar ----------
  function yap(tag, ozel, ust) { const e = document.createElement(tag); if (ozel) Object.assign(e, ozel); if (ust) ust.appendChild(e); return e; }
  function dugme(ust, id, yazi, fn, baslik) { const b = yap('button', { id, type: 'button', textContent: yazi, title: baslik || yazi }, ust); b.addEventListener('click', fn); return b; }
  function bayraksiz(s) { return Array.from(String(s)).filter((c) => { const k = c.codePointAt(0); return k < 0x1F1E6 || k > 0x1F1FF; }).join('').trim(); }
  function genislik(el) { return el && el.getClientRects().length ? el.getBoundingClientRect().width : 0; }
  function ulkeSira(kod) {
    const N = typeof ULKE_SAYISI === 'number' ? ULKE_SAYISI : 0;
    for (let n = 1; n <= N; n++) { try { if (String(ulkeSirada(n).kod).toUpperCase() === kod) return n; } catch (e) { /* yok */ } }
    return 1;
  }
  function ulke() { const m = /^tur-([A-Z]{2})/.exec(secim); return m ? m[1] : ''; }
  function yapistir(v) { return izgara ? Math.round(v / izgara) * izgara : v; }
  function kaydet() { try { hy().kaydet(); } catch (e) { /* depolama kapalı */ } }
  // taşıma/ekleme reddedilince sebebi (HaritaYama.sonRed) nota yazılır
  function redNot(yedek) {
    if (!ui.not) return;
    let r = '';
    try { r = hy().sonRed || ''; } catch (e) { r = ''; }
    const t = r === 'kilitli' ? 'Kilitli nesne taşınamaz' : r === 'gecit' ? 'Köprü ve geçit yolları kapatılamaz' : yedek;
    if (t) ui.not.textContent = t;
  }

  // ---------- kamera ----------
  function alan() {
    const W = innerWidth, H = innerHeight;
    const x0 = Math.min(genislik(ui.sol), W * 0.5), x1 = Math.max(x0 + 100, W - genislik(ui.sag));
    return { x0, y0: ui.ust ? ui.ust.offsetHeight : 48, x1, y1: H };
  }
  function dunyaya(sx, sy) { return { x: cam.x + sx / cam.z, y: cam.y + sy / cam.z }; }
  function ekrana(x, y) { return { x: (x - cam.x) * cam.z, y: (y - cam.y) * cam.z }; }
  function zSinirla(z) {
    const W = game.worldW || 4000, H = game.worldH || 3000;
    return Math.max(Math.min(innerWidth / W, innerHeight / H) * 0.5, Math.min(3, z));
  }
  function ortala(x, y, z) {
    if (z) cam.z = zSinirla(z);
    const A = alan();
    cam.x = x - (A.x0 + A.x1) / 2 / cam.z;
    cam.y = y - (A.y0 + A.y1) / 2 / cam.z;
    iste();
  }
  function merkez() { const A = alan(); return dunyaya((A.x0 + A.x1) / 2, (A.y0 + A.y1) / 2); }
  function zoomAt(sx, sy, f) {
    const w = dunyaya(sx, sy);
    cam.z = zSinirla(cam.z * f);
    cam.x = w.x - sx / cam.z; cam.y = w.y - sy / cam.z;
    iste();
  }
  function zoomOrta(f) { const A = alan(); zoomAt((A.x0 + A.x1) / 2, (A.y0 + A.y1) / 2, f); }
  function tumunuGor() {
    if (!game.worldW) return;
    const A = alan();
    ortala(game.worldW / 2, game.worldH / 2, Math.min((A.x1 - A.x0) / game.worldW, (A.y1 - A.y0) / game.worldH) * 0.95);
  }

  // ---------- çizim (yalnız istenince) ----------
  function iste() { if (!istek) istek = requestAnimationFrame(ciz); }
  function ciz() {
    istek = 0;
    if (denemede || !hazir || !game.player || !game.ctx || !game.canvas) return;
    const c = game.ctx, k = game.canvas.width / Math.max(1, innerWidth);
    c.setTransform(k * cam.z, 0, 0, k * cam.z, 0, 0);
    game.viewScale = cam.z; game.W = innerWidth / cam.z; game.H = innerHeight / cam.z;
    game.camera.x = cam.x; game.camera.y = cam.y;
    const isik = window.isikHalkasiCiz;
    try { window.isikHalkasiCiz = null; render(); } catch (e) { console.error('harita-duzenle çizim', e); } finally { window.isikHalkasiCiz = isik; }
    if (c.kareBitir) c.kareBitir();
    // render() hayvan/çalı gibi tembel dizileri kurabilir: Say sayacı nesneler() ile eş tutulur
    try { const L = hy().nesneler(); if (L.length !== sonSay) sayYaz(L); } catch (e) { /* liste yok */ }
    ustCiz(c, k);
    miniCiz();
    try { if (typeof zeminGorunurKur === 'function' && zeminGorunurKur()) iste(); } catch (e) { /* zemin sonra */ }
  }
  function ustCiz(c, k) {
    const n = seciliN;
    if (!n) return;
    c.save();
    c.setTransform(k * cam.z, 0, 0, k * cam.z, -cam.x * k * cam.z, -cam.y * k * cam.z);
    c.lineWidth = 2 / cam.z;
    let x = n.x, y = n.y;
    const s = surukle && surukle.tur === 'tasi' && surukle.oynadi && !n.kilitli ? surukle : null;
    if (s) {
      c.setLineDash([6 / cam.z, 4 / cam.z]); c.strokeStyle = 'rgba(250,204,21,.6)';
      c.strokeRect(x - n.w / 2, y - n.h / 2, n.w, n.h); c.setLineDash([]);
      x = yapistir(n.x + s.dx); y = yapistir(n.y + s.dy);
    }
    if (n.kilitli) { c.fillStyle = 'rgba(148,163,184,.18)'; c.fillRect(x - n.w / 2, y - n.h / 2, n.w, n.h); }
    c.strokeStyle = n.kilitli ? '#9ca3af' : '#facc15';
    c.strokeRect(x - n.w / 2, y - n.h / 2, n.w, n.h);
    if (n.kilitli) {
      c.font = Math.round(18 / cam.z) + 'px sans-serif'; c.textBaseline = 'bottom'; c.fillStyle = '#e5e7eb';
      c.fillText('🔒', x - n.w / 2, y - n.h / 2 - 2 / cam.z);
    }
    // BS2: 3B obje döndürme tutamacı, bordür dizme çizgisi, döndürürken açı
    if (n.tur === 'obje3b' && !n.kilitli) { const h = tutamac(n); c.beginPath(); c.arc(h.x, h.y, 9 / cam.z, 0, Math.PI * 2); c.fillStyle = '#2563eb'; c.fill(); c.strokeStyle = '#fff'; c.stroke(); }
    const d = surukle;
    if (d && d.tur === 'dizi') { c.strokeStyle = '#22d3ee'; c.beginPath(); c.moveTo(d.x0, d.y0); c.lineTo(d.x1, d.y1); c.stroke(); }
    if (d && d.tur === 'don') { c.font = Math.round(16 / cam.z) + 'px sans-serif'; c.textBaseline = 'bottom'; c.fillStyle = '#fff'; c.fillText(d.aci + '°', n.x, n.y - n.h / 2 - 6 / cam.z); }
    c.restore();
  }
  function miniCiz() {
    const c = ui.mini;
    if (!c || !game.worldW) return;
    const W = game.worldW, H = game.worldH, w = 180, h = Math.round(Math.max(40, Math.min(140, w * H / W)));
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; c.style.width = w + 'px'; c.style.height = h + 'px'; miniTaban = null; }
    const kx = w / W, ky = h / H;
    if (!miniTaban) {
      miniTaban = document.createElement('canvas'); miniTaban.width = w; miniTaban.height = h;
      const t = miniTaban.getContext('2d');
      t.fillStyle = '#14532d'; t.fillRect(0, 0, w, h);
      const kat = (d, renk) => { t.fillStyle = renk; for (const o of d || []) if (o && Number.isFinite(o.x)) t.fillRect(o.x * kx, o.y * ky, Math.max(1, (o.w || 0) * kx), Math.max(1, (o.h || 0) * ky)); };
      kat(game.waters, '#2563eb'); kat(game.lavas, '#f97316'); kat(game.walls, '#a8a29e');
    }
    const x = c.getContext('2d');
    x.drawImage(miniTaban, 0, 0);
    x.strokeStyle = '#facc15'; x.lineWidth = 2;
    x.strokeRect(cam.x * kx, cam.y * ky, innerWidth / cam.z * kx, innerHeight / cam.z * ky);
  }
  function miniTik(e) {
    if (denemede || !hazir || !game.worldW) return;
    e.preventDefault();
    const r = ui.mini.getBoundingClientRect();
    ortala((e.clientX - r.left) / r.width * game.worldW, (e.clientY - r.top) / r.height * game.worldH);
  }

  // ---------- seçim ve bildirim ----------
  function bulNesne(k) {
    try { return hy().nesneler().find((n) => n.tur === k.tur && String(n.kimlik) === String(k.kimlik)) || null; } catch (e) { return null; }
  }
  function sec(n) { seciliK = n ? { tur: n.tur, kimlik: n.kimlik } : null; bildir(); }
  function sayYaz(L) {
    if (!ui.say) return;
    const say = {}, T = hy().turler;
    for (const n of L) say[n.tur] = (say[n.tur] || 0) + 1;
    ui.say.textContent = 'Say: ' + L.length;
    sonSay = L.length;
    ui.sayListe.textContent = '';
    for (const t of Object.keys(say).sort((a, b) => say[b] - say[a])) yap('div', { textContent: ((T[t] && T[t].ad) || t) + ': ' + say[t] }, ui.sayListe);
  }
  function bildir() {
    let L = [];
    if (hazir && !denemede) { try { L = hy().nesneler(); } catch (e) { L = []; } }
    seciliN = seciliK ? L.find((n) => n.tur === seciliK.tur && String(n.kimlik) === String(seciliK.kimlik)) || null : null;
    if (hazir && seciliK && !seciliN) seciliK = null;
    sayYaz(L);
    if (ui.geri) { ui.geri.disabled = !geriY.length; ui.yinele.disabled = !ileriY.length; }
    if (ui.not) {
      const T = seciliN && hy().turler[seciliN.tur];
      ui.not.textContent = bekleyen ? 'Haritaya dokun: ' + (bekleyen.ad || bekleyen.katalog) + ' eklenecek'
        : (seciliN ? ((T && T.ad) || seciliN.tur) + (seciliN.kilitli ? ' (kilitli)' : '') : (hazir ? '' : 'Harita kuruluyor…'));
    }
    document.body.classList.toggle('hd-bekle', !!bekleyen);
    for (const f of dinleyiciler.slice()) { try { f(); } catch (e) { console.error('harita-duzenle dinleyici', e); } }
    iste();
  }

  // ---------- geri alınabilir işlemler ----------
  function yigin(a) { geriY.push(a); if (geriY.length > EN_COK_ADIM) geriY.shift(); ileriY.length = 0; }
  // geriFn verilmezse yamanın anlık görüntüsü saklanır; geri al o görüntüyle haritayı yeniden kurar
  function komut(fn, geriFn) {
    if (denemede || !hazir || typeof fn !== 'function') return null;
    const onceki = typeof geriFn === 'function' ? null : hy().yamaAl();
    let r = null;
    try { r = fn(); } catch (e) { console.error('harita-duzenle komut', e); r = null; }
    if (r) {
      if (onceki) { const sonra = hy().yamaAl(); yigin({ ileri: () => yukle(sonra), geri: () => yukle(onceki) }); }
      else yigin({ ileri: fn, geri: geriFn });
      miniTaban = null;
    }
    kaydet(); bildir();
    return r;
  }
  function geriAl() {
    if (denemede || !hazir) return false;
    const a = geriY.pop();
    if (!a) return false;
    try { a.geri(); } catch (e) { console.error('harita-duzenle geri al', e); }
    ileriY.push(a); miniTaban = null; kaydet(); bildir();
    return true;
  }
  function yinele() {
    if (denemede || !hazir) return false;
    const a = ileriY.pop();
    if (!a) return false;
    try { a.ileri(); } catch (e) { console.error('harita-duzenle yinele', e); }
    geriY.push(a); miniTaban = null; kaydet(); bildir();
    return true;
  }
  function yukle(y) {
    try { localStorage.setItem('hyama:' + secim, JSON.stringify(y)); } catch (e) { /* depolama kapalı */ }
    kur(secim, false);
  }
  function ekleOge(oge, x, y) {
    if (!oge || !oge.tur || !hazir || denemede) return null;
    const r = komut(() => hy().ekle(oge.tur, oge.katalog, yapistir(x), yapistir(y), oge.olcek || 1));
    if (r) sec(r);
    else redNot('');
    return r;
  }
  function sil() {
    const n = seciliN;
    if (!n || n.kilitli) return false;
    const t = n.tur, k = n.kimlik;
    const r = komut(() => hy().sil(t, k));
    if (r) sec(null);
    return !!r;
  }
  function katalogAnahtari(n) {
    const o = n.ref || {};
    if (o._hy) { const e = hy().yamaAl().ekle.find((q) => 'e' + q.tohum === String(n.kimlik)); if (e) return { k: e.katalog, s: e.olcek, ek: { aci: e.aci || 0, ayna: !!e.ayna } }; }
    switch (n.tur) {
      case 'su': case 'lav': case 'diken': case 'sandik': case 'cali': return { k: n.tur };
      case 'yapi': return o.anahtar ? { k: o.anahtar } : null;
      case 'duvar': {
        if (o.tur !== 'obje1' && o.tur !== 'obje2') return { k: 'duvar' };
        const kod = o.tema || ulke();
        return kod ? { k: 'ulke-' + kod + '-' + (o.tur === 'obje1' ? 1 : 2) } : null;
      }
      case 'yuva': case 'donati': return o.tur ? { k: String(o.tur) } : null;
      case 'canli': return o.kod ? { k: 'udonati-' + o.kod + '-' + o.n } : null;
      case 'hayvan': return o.kod ? { k: 'hayvan-' + o.kod } : null;
      default: return null;
    }
  }
  function cogalt() {
    const n = seciliN;
    if (!n || n.kilitli) return null;
    const T = hy().turler[n.tur], k = katalogAnahtari(n);
    if (!T || !T.kopyalanabilir || !k) return null;
    const r = komut(() => hy().ekle(n.tur, k.k, n.x + 40, n.y + 40, k.s || 1, k.ek));
    if (r) sec(r);
    return r;
  }
  function kaydir(dx, dy) {
    const n = seciliN;
    if (!n) { cam.x += dx * 5 / cam.z; cam.y += dy * 5 / cam.z; iste(); return; }
    if (n.kilitli) return;
    const t = n.tur, k = n.kimlik, ox = n.x, oy = n.y, nx = n.x + dx, ny = n.y + dy;
    if (!komut(() => hy().tasi(t, k, nx, ny), () => hy().tasi(t, k, ox, oy))) redNot('Buraya taşınamaz');
  }

  // ---------- BS2: bordür / sembol / 3B obje ----------
  function tutamac(n) { return { x: n.x + n.w / 2, y: n.y - n.h / 2 }; }
  // ölçek/açı/ayna değişikliği; geri al eski değerlere döner
  function bsAyarla(n, ek) {
    n = n || seciliN;
    if (!n || !n.ref || n.kilitli || !ek) return null;
    const o = n.ref, t = n.tur, k = n.kimlik, eski = { olcek: o.olcek, aci: o.aci || 0, ayna: !!o.ayna };
    return komut(() => hy().ayarla(t, k, ek), () => hy().ayarla(t, k, eski));
  }
  function dondur(yon) {
    const n = seciliN;
    if (!n || !n.ref || (n.tur !== 'bordur' && n.tur !== 'obje3b')) return null;
    return bsAyarla(n, { aci: (n.ref.aci || 0) + (n.tur === 'bordur' ? 90 : 15) * (yon < 0 ? -1 : 1) });
  }
  // Shift + sürükle: seçili bordürden çizgi boyunca öğe boyu aralıkla bordür dizilir (tek komut)
  function diziBirak(s) {
    const o = s.n.ref, ka = katalogAnahtari(s.n), dx = s.x1 - s.x0, dy = s.y1 - s.y0, d = Math.hypot(dx, dy), L = Math.max(o.w, o.h);
    if (!ka || !(L > 0) || d < L / 2) return;
    const adet = Math.min(200, Math.floor(d / L) + 1), ek = { aci: Math.abs(dx) >= Math.abs(dy) ? 0 : 90, ayna: !!o.ayna };
    const r = komut(() => {
      let m = 0;
      for (let i = 0; i < adet; i++) { const f = i * L / d; if (hy().ekle('bordur', ka.k, yapistir(s.x0 + dx * f), yapistir(s.y0 + dy * f), ka.s || 1, ek)) m++; }
      return m || null;
    });
    if (ui.not) ui.not.textContent = r ? r + ' bordür dizildi' : 'Buraya bordür konamadı';
  }

  // ---------- harita kurulumu ----------
  function kur(a, oyna) {
    const m = /^tur-([A-Z]{2})$/.exec(a), b = /^bolum-([0-9]+)$/.exec(a);
    online.mode = null;
    audio.enabled = false;
    if (m) startGame({ tur: true, ulke: ulkeSira(m[1]) });
    else {
      startGame();
      const n = b ? Number(b[1]) : 1;
      if (n > 1) { game.level = n - 1; nextLevel(); }
    }
    try { if (typeof turMuzigiSondur === 'function') turMuzigiSondur(0); } catch (e) { /* müzik yok */ }
    if (!oyna) {
      game.running = false; game.paused = true; // döngü durur: hayalet doğmaz, zaman akmaz
      game.ghosts.length = 0; game.enemyProjectiles.length = 0; game.bot = null; game.bot2 = null;
    }
    miniTaban = null;
  }
  async function haritaAc(a) {
    if (denemede || !a) return;
    hazir = false; secim = a; seciliK = null; seciliN = null; bekleyen = null; surukle = null;
    geriY.length = 0; ileriY.length = 0;
    if (ui.harita && ui.harita.value !== a) ui.harita.value = a;
    try { localStorage.setItem(LS_SON, a); } catch (e) { /* depolama kapalı */ }
    bildir();
    try { await Promise.race([hy().onden(a), new Promise((r) => setTimeout(r, 4000))]); } catch (e) { /* dosya yaması yok */ }
    if (secim !== a || denemede) return;
    try { kur(a, false); } catch (e) { console.error('harita-duzenle kurulum', e); }
    // HB4: harita kuruldu, yama uygulandı; ana binalara patika
    try { if (typeof anaBinaPatikalariKur === 'function') anaBinaPatikalariKur(); } catch (e) { console.error('harita-duzenle patika', e); }
    hazir = true;
    const P = game.player;
    ortala(P ? P.x : game.worldW / 2, P ? P.y : game.worldH / 2, 0.7);
    bildir();
  }
  async function sifirla() {
    if (denemede || !hazir) return;
    const soru = 'Bu haritadaki bütün düzenlemeler silinsin mi? Geri al ile dönebilirsin.';
    let ok = false;
    try { ok = typeof oyunOnay === 'function' ? await oyunOnay(soru, { evet: 'Sıfırla', hayir: 'Vazgeç' }) : window.confirm(soru); } catch (e) { ok = false; }
    if (!ok || denemede || !hazir) return;
    const onceki = hy().yamaAl(), bos = { surum: 1, anahtar: secim, tasi: [], sil: [], ekle: [], ayar: {} };
    seciliK = null;
    yukle(bos);
    yigin({ ileri: () => yukle(bos), geri: () => yukle(onceki) });
    kaydet(); bildir();
  }
  // Oyunda dene: bu harita yamasıyla çevrimdışı oynanır; çıkınca (düğme ya da Menüye dön) düzenleyiciye dönülür
  function dene() {
    if (denemede || !hazir) return;
    kaydet();
    denemede = true; surukle = null; bekleyen = null; ptr.clear();
    document.body.classList.remove('hd-kip'); document.body.classList.add('hd-dene');
    try { kur(secim, true); } catch (e) { console.error('harita-duzenle oyunda dene', e); }
    game.paused = false;
  }
  function donus() {
    if (!denemede) return;
    game.running = false; game.paused = false; game.menude = false;
    for (const id of ['screen-pause', 'screen-gameover', 'screen-tur-devam']) { const e = document.getElementById(id); if (e) e.classList.remove('active'); }
    try { if (typeof aracSesDurdur === 'function') aracSesDurdur(); if (audio.ortamDurdur) audio.ortamDurdur(); } catch (e) { /* ses yok */ }
    denemede = false;
    document.body.classList.remove('hd-dene'); document.body.classList.add('hd-kip');
    try { kur(secim, false); } catch (e) { console.error('harita-duzenle dönüş', e); }
    bildir();
  }

  // ---------- girdi ----------
  function iki() {
    const [a, b] = [...ptr.values()];
    return { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 };
  }
  function kaydirBasla(x, y) { surukle = { tur: 'kaydir', sx: x, sy: y, cx: cam.x, cy: cam.y }; }
  function asagi(e) {
    if (denemede || !hazir) return;
    const odak = document.activeElement;
    if (odak && odak !== document.body && typeof odak.blur === 'function') odak.blur();
    try { ui.cv.setPointerCapture(e.pointerId); } catch (er) { /* yakalanamadı */ }
    try { if (document.pointerLockElement && document.exitPointerLock) document.exitPointerLock(); } catch (er) { /* kilit yok */ }
    if (e.isPrimary) ptr.clear(); // birincil iniş: bırakılışı kaçmış eski işaretçiler bayattır (yoksa iki parmak kipine düşer)
    ptr.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptr.size === 2) { const q = iki(); surukle = { tur: 'iki', d0: q.d, wx: cam.x + q.mx / cam.z, wy: cam.y + q.my / cam.z, z0: cam.z }; return; }
    if (ptr.size > 2) return;
    if (e.button === 1 || e.button === 2) { e.preventDefault(); kaydirBasla(e.clientX, e.clientY); return; }
    if (e.button !== 0) return;
    const w = dunyaya(e.clientX, e.clientY);
    if (bekleyen) { const oge = bekleyen; bekleyen = null; surukle = null; ekleOge(oge, w.x, w.y); return; }
    const sn = seciliN;
    if (sn && sn.ref && sn.tur === 'obje3b' && !sn.kilitli) {
      const h = tutamac(sn);
      if (Math.hypot(w.x - h.x, w.y - h.y) <= 14 / cam.z) { const a0 = sn.ref.aci || 0; surukle = { tur: 'don', id: e.pointerId, n: sn, aci0: a0, aci: a0, d0: Math.atan2(w.y - sn.y, w.x - sn.x) }; iste(); return; }
    }
    if (e.shiftKey && sn && sn.ref && sn.tur === 'bordur') { surukle = { tur: 'dizi', id: e.pointerId, n: sn, x0: w.x, y0: w.y, x1: w.x, y1: w.y }; return; }
    let n = null;
    try { n = hy().bul(w.x, w.y); } catch (er) { n = null; }
    if (n) {
      sec(n);
      // sürükleme kendi işaretçisine ve inişteki nesneye bağlı: seçim sonradan değişse de bırakınca bu nesne taşınır
      surukle = { tur: 'tasi', id: e.pointerId, n: { tur: n.tur, kimlik: n.kimlik, x: n.x, y: n.y, kilitli: n.kilitli }, sx: e.clientX, sy: e.clientY, mx: 0, my: 0, dx: 0, dy: 0, oynadi: false };
    }
    else { if (seciliK) sec(null); kaydirBasla(e.clientX, e.clientY); }
  }
  // imleç kilitliyken clientX/Y donar: fark movementX/Y toplamından alınır
  function fark(s, e) {
    return document.pointerLockElement ? { x: s.mx, y: s.my } : { x: e.clientX - s.sx, y: e.clientY - s.sy };
  }
  function hareket(e) {
    const s = surukle, benim = !!s && s.id !== undefined && s.id === e.pointerId;
    if (!ptr.has(e.pointerId) && !benim) return;
    if (ptr.has(e.pointerId)) ptr.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (!s) return;
    if (s.tur === 'iki') {
      if (ptr.size < 2) return;
      const q = iki();
      cam.z = zSinirla(s.z0 * q.d / s.d0); cam.x = s.wx - q.mx / cam.z; cam.y = s.wy - q.my / cam.z;
      iste();
    } else if (s.tur === 'kaydir') {
      cam.x = s.cx - (e.clientX - s.sx) / cam.z; cam.y = s.cy - (e.clientY - s.sy) / cam.z;
      iste();
    } else if (s.tur === 'tasi') {
      if (!benim) return;
      s.mx += e.movementX || 0; s.my += e.movementY || 0;
      const f = fark(s, e);
      if (!s.oynadi && Math.hypot(f.x, f.y) < 4) return;
      s.oynadi = true; s.dx = f.x / cam.z; s.dy = f.y / cam.z;
      iste();
    } else if (benim && (s.tur === 'don' || s.tur === 'dizi')) {
      const w = dunyaya(e.clientX, e.clientY);
      s.x1 = w.x; s.y1 = w.y;
      if (s.tur === 'don') s.aci = ((Math.round((s.aci0 + (Math.atan2(w.y - s.n.y, w.x - s.n.x) - s.d0) * 180 / Math.PI) / 15) * 15) % 360 + 360) % 360;
      iste();
    }
  }
  function yukari(e) {
    const s = surukle, benim = !!s && s.id !== undefined && s.id === e.pointerId;
    if (!ptr.has(e.pointerId) && !benim) return;
    ptr.delete(e.pointerId);
    surukle = null;
    if (benim && (s.tur === 'don' || s.tur === 'dizi')) {
      if (e.type === 'pointerup') {
        if (s.tur === 'don') { if (s.aci !== s.aci0) bsAyarla(s.n, { aci: s.aci }); }
        else { const w = dunyaya(e.clientX, e.clientY); s.x1 = w.x; s.y1 = w.y; diziBirak(s); }
      }
      iste();
      return;
    }
    // son konum bırakma anındaki imleçten alınır (ara hareket olayları kaçmış olsa da taşınır)
    if (benim && e.type === 'pointerup' && Number.isFinite(e.clientX) && Number.isFinite(e.clientY)) {
      const f = fark(s, e);
      if (s.oynadi || Math.hypot(f.x, f.y) >= 4) { s.oynadi = true; s.dx = f.x / cam.z; s.dy = f.y / cam.z; }
    }
    const n = benim && s.oynadi && e.type === 'pointerup' ? s.n : null;
    if (n && !n.kilitli) {
      const t = n.tur, k = n.kimlik, ox = n.x, oy = n.y, nx = yapistir(n.x + s.dx), ny = yapistir(n.y + s.dy);
      // bırakınca taşınır; kilitli olan yerinde kalır
      if (!komut(() => hy().tasi(t, k, nx, ny), () => hy().tasi(t, k, ox, oy))) redNot('Buraya taşınamaz');
    }
    iste();
  }
  function tus(e) {
    if (denemede || !hazir) return;
    const tg = e.target;
    if (tg && /^(INPUT|SELECT|TEXTAREA)$/.test(tg.tagName)) return;
    if (document.querySelector('.oyun-onay')) return;
    const ctrl = e.ctrlKey || e.metaKey, k = e.key || '', kk = k.toLowerCase();
    let ok = true;
    if (ctrl && kk === 'z' && !e.shiftKey) geriAl();
    else if (ctrl && (kk === 'y' || (kk === 'z' && e.shiftKey))) yinele();
    else if (ctrl && kk === 'd') cogalt();
    else if (k === 'Delete' || k === 'Backspace') sil();
    else if (k.indexOf('Arrow') === 0) {
      const a = e.shiftKey ? 20 : 2;
      kaydir(k === 'ArrowLeft' ? -a : k === 'ArrowRight' ? a : 0, k === 'ArrowUp' ? -a : k === 'ArrowDown' ? a : 0);
    } else if (!ctrl && (kk === 'q' || kk === 'e') && seciliN && (seciliN.tur === 'bordur' || seciliN.tur === 'obje3b')) dondur(kk === 'e' ? 1 : -1);
    else if (k === 'Escape') { bekleyen = null; sec(null); }
    else ok = false;
    if (ok) { e.preventDefault(); e.stopPropagation(); }
  }

  // ---------- arayüz ----------
  function yerlesim() {
    document.documentElement.style.setProperty('--hd-ust', (ui.ust ? ui.ust.offsetHeight : 48) + 'px');
    iste();
  }
  function arayuzKur() {
    yap('style', { textContent: CSS }, document.head);
    const u = ui.ust = yap('div', { id: 'hd-ust' }, document.body);
    const s = ui.harita = yap('select', { id: 'hd-harita', title: 'Harita seç' }, u);
    const g1 = yap('optgroup', { label: 'Dünya Turu' }, s);
    const N = typeof ULKE_SAYISI === 'number' ? ULKE_SAYISI : 0;
    for (let n = 1; n <= N; n++) {
      let k = null;
      try { k = ulkeSirada(n); } catch (e) { k = null; }
      if (k && k.kod) yap('option', { value: 'tur-' + String(k.kod).toUpperCase(), textContent: n + '. ' + bayraksiz(k.ad || k.kod) }, g1);
    }
    const g2 = yap('optgroup', { label: 'Klasik oyun' }, s);
    for (let n = 1; n <= KLASIK; n++) yap('option', { value: 'bolum-' + n, textContent: 'Bölüm ' + n }, g2);
    s.addEventListener('change', () => haritaAc(s.value));
    ui.geri = dugme(u, 'hd-geri', '↶ Geri al', geriAl, 'Geri al (Ctrl+Z)');
    ui.yinele = dugme(u, 'hd-yinele', '↷ Yinele', yinele, 'Yinele (Ctrl+Y)');
    dugme(u, 'hd-sifirla', '⟲ Haritayı sıfırla', sifirla);
    dugme(u, 'hd-dene', '▶ Oyunda dene', dene);
    const iz = yap('select', { id: 'hd-izgara', title: 'Izgaraya yapıştır' }, u);
    for (const v of [0, 10, 20, 40]) yap('option', { value: String(v), textContent: v ? 'Izgara ' + v : 'Izgara yok' }, iz);
    iz.addEventListener('change', () => { izgara = Number(iz.value) || 0; });
    ui.say = dugme(u, 'hd-say', 'Say', () => { ui.sayListe.hidden = !ui.sayListe.hidden; }, 'Haritadaki nesne sayıları');
    ui.not = yap('span', { id: 'hd-not' }, u);
    ui.sayListe = yap('div', { id: 'hd-say-liste', hidden: true }, document.body);
    ui.sol = yap('div', { id: 'hd-sol' }, document.body); // katalog paneli (harita-duzenle-panel.js)
    ui.sag = yap('div', { id: 'hd-sag' }, document.body); // özellik paneli (harita-duzenle-panel.js)
    const z = yap('div', { id: 'hd-zoom' }, document.body);
    dugme(z, 'hd-arti', '+', () => zoomOrta(1.25), 'Yakınlaştır');
    dugme(z, 'hd-eksi', '−', () => zoomOrta(0.8), 'Uzaklaştır');
    dugme(z, 'hd-tum', '⤢', tumunuGor, 'Tümünü gör');
    ui.mini = yap('canvas', { id: 'hd-mini', title: 'Genel harita: dokun, oraya git' }, document.body);
    ui.mini.addEventListener('pointerdown', miniTik);
    dugme(document.body, 'hd-don', '⬅ Düzenleyiciye dön', donus);
    yerlesim();
  }

  async function basla() {
    try {
      audio.enabled = false;
      online.mode = null;
      arayuzKur();
      const cv = ui.cv = document.getElementById('game-canvas');
      cv.addEventListener('pointerdown', asagi);
      // hareket ve bırakma pencereden, yakalama evresinde dinlenir: başka dinleyici yayılımı kesse ya da tuvalin dışında bırakılsa da sürükleme biter
      window.addEventListener('pointermove', hareket, true);
      window.addEventListener('pointerup', yukari, true);
      window.addEventListener('pointercancel', yukari, true);
      cv.addEventListener('wheel', (e) => { if (denemede || !hazir) return; e.preventDefault(); zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY * 0.0015)); }, { passive: false });
      cv.addEventListener('contextmenu', (e) => { if (!denemede) e.preventDefault(); });
      document.addEventListener('keydown', tus, true);
      window.addEventListener('resize', yerlesim);
      for (const ad of ['gorsel-yuklendi', 'uc-avci-hazir', 'uc-avci-model', 'bs-resim', 'obje-3d-hazir']) window.addEventListener(ad, () => iste());
      let q = null;
      try { q = new URLSearchParams(location.search).get('harita'); } catch (e) { q = null; }
      if (!q) { try { q = localStorage.getItem(LS_SON); } catch (e) { q = null; } }
      const var_ = [...ui.harita.options].map((o) => o.value);
      await haritaAc(var_.includes(q) ? q : (var_.includes('tur-TR') ? 'tur-TR' : var_[0]));
    } catch (e) { console.error('harita-duzenle başlangıç', e); }
  }

  window.HaritaDuzenle = {
    get hazir() { return hazir; },
    get denemede() { return denemede; },
    secili: () => (seciliK && hazir ? bulNesne(seciliK) : null),
    sec: (n) => sec(n && n.tur != null ? n : null),
    // katalog öğesi bekletilir, haritaya dokununca eklenir; ekran noktası verilirse hemen oraya eklenir (sürükle-bırak)
    ekleBekleyen(oge, sx, sy) {
      if (!oge) { bekleyen = null; bildir(); return null; }
      if (sx != null && sy != null) { const w = dunyaya(sx, sy); return ekleOge(oge, w.x, w.y); }
      bekleyen = oge; bildir();
      return true;
    },
    ekle: (oge, x, y) => ekleOge(oge, x, y),
    degisti(fn) {
      if (typeof fn === 'function') dinleyiciler.push(fn);
      return () => { const i = dinleyiciler.indexOf(fn); if (i >= 0) dinleyiciler.splice(i, 1); };
    },
    komut, geriAl, yinele, sil, cogalt,
    bsAyarla: (n, ek) => bsAyarla(n, ek), dondur, // BS2
    katalogAnahtari: (n) => { try { return n ? katalogAnahtari(n) : null; } catch (e) { return null; } }, // HDZ2b2: özellik paneli için
    adimlar: () => ({ geri: geriY.length, ileri: ileriY.length }),
    kamera: { dunyaya, ekrana, ortala, tumunuGor, merkez, get x() { return cam.x; }, get y() { return cam.y; }, get z() { return cam.z; } },
    yenidenCiz: iste,
    harita: () => secim,
    ulke,
    haritaAc, dene, donus,
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(basla, 0));
  else setTimeout(basla, 0);
})();
