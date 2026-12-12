/* ============================================================
   HAYALET AVCILARI — HARİTA DÜZENLEYİCİ PANELLERİ (HDZ2b2)
   Yalnız index.html?duzenle=1 ile yüklenir (harita-duzenle.js'ten sonra). Çekirdeğin #hd-sol / #hd-sag yerlerine
   KATALOG ve ÖZELLİK panellerini, üst çubuğa Kaydet / Dosya indir / Dosya yükle düğmelerini kurar.
   Artır tohumlu dağıtır; Math.random yok.
   ============================================================ */
(function () {
  'use strict';
  if (!window.HD_KIP) return;
  const hy = () => window.HaritaYama, hd = () => window.HaritaDuzenle;
  const OLCEKLI = ['su', 'diken', 'lav', 'duvar', 'yapi', 'yuva', 'donati', 'canli'];
  const CSS = [
    '#hd-sol{padding:8px;display:flex;flex-direction:column;gap:6px}',
    '#hd-kat-ulke{width:100%;min-height:36px;border-radius:8px;border:1px solid #475569;background:#1e293b;color:#f8fafc;font:600 14px system-ui,sans-serif}',
    '#hd-kat-sekme{display:flex;flex-wrap:wrap;gap:4px}',
    '.hd-sekme{min-height:30px;padding:3px 8px;border-radius:14px;border:1px solid #475569;background:#1e293b;color:#f8fafc;font:600 12px system-ui,sans-serif;cursor:pointer}',
    '.hd-sekme.hd-acik{background:#2563eb;border-color:#60a5fa}',
    '#hd-kat-liste{display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:6px}',
    '.hd-kart{display:flex;flex-direction:column;align-items:center;gap:2px;padding:4px;min-width:0;border-radius:8px;background:#1e293b;border:1px solid #334155;cursor:grab;touch-action:pan-y;user-select:none;-webkit-user-select:none}',
    '.hd-kart canvas{width:96px;height:72px;pointer-events:none}',
    '.hd-kart span{font-size:12px;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;pointer-events:none}',
    '.hd-hayalet{position:fixed;z-index:2000;pointer-events:none;transform:translate(-50%,-50%);padding:6px 10px;border-radius:8px;background:rgba(37,99,235,.85);color:#fff;font:600 13px system-ui,sans-serif}',
    '#hd-sag{padding:8px}',
    '#hd-sag h3{margin:0 0 6px;font-size:15px;overflow-wrap:anywhere}',
    '#hd-sag label{display:flex;align-items:center;gap:6px;margin:4px 0}',
    '#hd-sag input{width:80px;min-height:32px;border-radius:6px;border:1px solid #475569;background:#0f172a;color:#f8fafc;font:14px system-ui,sans-serif}',
    '#hd-sag button{min-height:36px;padding:4px 10px;border-radius:8px;border:1px solid #475569;background:#1e293b;color:#f8fafc;font:600 14px system-ui,sans-serif;cursor:pointer}',
    '#hd-sag button:disabled{opacity:.45;cursor:default}',
    '.hd-sira{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:6px}',
    '#hd-kat-ara{width:100%;box-sizing:border-box;min-height:34px;padding:0 8px;border-radius:8px;border:1px solid #475569;background:#0f172a;color:#f8fafc;font:14px system-ui,sans-serif}',
    '.hd-kart{position:relative}',
    '.hd-rozet{position:absolute;top:3px;right:5px;padding:1px 5px;border-radius:6px;background:#7c3aed;color:#fff;font:700 11px system-ui,sans-serif;pointer-events:none}',
    '#hd-sag input[type=range]{width:120px}',
  ].join('');
  let sol = null, sag = null, ulkeSec = null, sekme = null, liste = null, gozcu = null, sunucu = null, dosyaGir = null;
  let katGrup = '', sonHarita = null, sonSag = null, taze = 0, ara = null;

  function yap(tag, ozel, ust) { const e = document.createElement(tag); if (ozel) Object.assign(e, ozel); if (ust) ust.appendChild(e); return e; }
  function dugme(ust, id, yazi, fn, once) { const b = yap('button', { id, type: 'button', textContent: yazi, title: yazi }); b.addEventListener('click', fn); ust.insertBefore(b, once || null); return b; }
  function not(t) { const n = document.getElementById('hd-not'); if (n) n.textContent = t; }
  function bayraksiz(s) { return Array.from(String(s)).filter((c) => { const k = c.codePointAt(0); return k < 0x1F1E6 || k > 0x1F1FF; }).join('').trim(); }
  function redYazi() { const r = hy().sonRed; return r === 'gecit' ? 'Köprü ve geçit yolları kapatılamaz' : r === 'kilitli' ? 'Kilitli nesne' : 'Buraya konamaz'; }

  // ---------- katalog ----------
  function onizle(cv) {
    const c = cv.getContext('2d');
    c.clearRect(0, 0, cv.width, cv.height);
    try { cv._oge.onizle(c, cv.width, cv.height); } catch (e) { /* önizleme yok */ }
    cv.dataset.cizildi = '1';
  }
  function kartBas(e, oge) {
    if (e.button !== 0 || !hd().hazir || hd().denemede) return;
    const sx = e.clientX, sy = e.clientY, id = e.pointerId;
    let hay = null;
    const hareket = (m) => {
      if (m.pointerId !== id) return;
      if (!hay && Math.hypot(m.clientX - sx, m.clientY - sy) < 8) return;
      if (!hay) hay = yap('div', { className: 'hd-hayalet', textContent: oge.ad }, document.body);
      hay.style.left = m.clientX + 'px'; hay.style.top = m.clientY + 'px';
    };
    const bit = (m) => {
      if (m.pointerId !== id) return;
      window.removeEventListener('pointermove', hareket); window.removeEventListener('pointerup', bit); window.removeEventListener('pointercancel', bit);
      if (!hay) { if (m.type === 'pointerup') hd().ekleBekleyen(oge); return; } // dokun: sonra haritaya dokun
      hay.remove();
      const el = m.type === 'pointerup' ? document.elementFromPoint(m.clientX, m.clientY) : null;
      if (el && el.id === 'game-canvas' && !hd().ekleBekleyen(oge, m.clientX, m.clientY)) not(redYazi());
    };
    window.addEventListener('pointermove', hareket); window.addEventListener('pointerup', bit); window.addEventListener('pointercancel', bit);
  }
  function katalogKur() {
    let G = [];
    const q = ara ? ara.value.trim() : '';
    try { G = q ? [{ grup: 'Arama', ogeler: hy().bsAra(q) }] : hy().katalog(ulkeSec.value || '-') || []; } catch (e) { G = []; }
    if (!G.some((g) => g.grup === katGrup)) katGrup = G[0] ? G[0].grup : '';
    sekme.textContent = '';
    for (const g of G) {
      const b = yap('button', { type: 'button', className: 'hd-sekme' + (g.grup === katGrup ? ' hd-acik' : ''), textContent: g.grup }, sekme);
      b.dataset.grup = g.grup;
      b.addEventListener('click', () => { katGrup = g.grup; katalogKur(); });
    }
    liste.textContent = '';
    if (gozcu) gozcu.disconnect();
    const g = G.find((q) => q.grup === katGrup);
    for (const oge of g ? g.ogeler : []) {
      const k = yap('div', { className: 'hd-kart', title: oge.ad }, liste);
      k.dataset.katalog = oge.katalog;
      k.dataset.tur = oge.tur;
      if (oge.uc) yap('b', { className: 'hd-rozet', textContent: '3B' }, k);
      const cv = yap('canvas', { width: 96, height: 72 }, k);
      cv._oge = oge;
      yap('span', { textContent: oge.ad }, k);
      if (gozcu) gozcu.observe(cv); else onizle(cv); // tembel: görününce çizilir
      k.addEventListener('pointerdown', (e) => kartBas(e, oge));
    }
  }

  // ---------- özellik paneli ----------
  function ekleKaydi(n) {
    if (!n.ref || !n.ref._hy) return null;
    return hy().yamaAl().ekle.find((q) => 'e' + q.tohum === String(n.kimlik)) || null;
  }
  function tasi(n, x, y) {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    const t = n.tur, k = n.kimlik, ox = n.x, oy = n.y;
    if (!hd().komut(() => hy().tasi(t, k, x, y), () => hy().tasi(t, k, ox, oy))) { not(redYazi()); sonSag = null; sagKur(); }
  }
  function olcekle(n, e, v) {
    if (!(v > 0)) return;
    const s = Math.max(0.3, Math.min(3, v));
    const r = hd().komut(() => { hy().sil(n.tur, n.kimlik); return hy().ekle(n.tur, e.katalog, n.x, n.y, s) || (hy().ekle(n.tur, e.katalog, n.x, n.y, e.olcek), null); });
    if (r) hd().sec(r); else not(redYazi());
  }
  // Artır: seçilenin katalog öğesinden n kopya, haritadaki boş yerlere tohumlu dağıtılır (çakışma ve kilitli şerit reddedilir)
  function artir(n, ka, adet) {
    adet = Math.max(1, Math.min(50, Math.floor(adet) || 1));
    const W = game.worldW, H = game.worldH, bw = n.w, bh = n.h;
    let t = 0;
    for (const c of hd().harita() + ':' + hy().yamaAl().ekle.length + ':' + n.kimlik) t = (Math.imul(t, 31) + c.charCodeAt(0)) | 0;
    const rnd = () => { t = (t + 0x6D2B79F5) | 0; let z = Math.imul(t ^ (t >>> 15), 1 | t); z = (z + Math.imul(z ^ (z >>> 7), 61 | z)) ^ z; return ((z ^ (z >>> 14)) >>> 0) / 4294967296; };
    const r = hd().komut(() => {
      const L = hy().nesneler().map((o) => ({ x: o.x, y: o.y, w: o.w, h: o.h }));
      const bos = (x, y) => !L.some((o) => Math.abs(o.x - x) * 2 < o.w + bw + 8 && Math.abs(o.y - y) * 2 < o.h + bh + 8);
      let konan = 0;
      for (let d = 0; d < adet * 80 && konan < adet; d++) {
        const x = 60 + bw / 2 + rnd() * Math.max(1, W - 120 - bw), y = 60 + bh / 2 + rnd() * Math.max(1, H - 120 - bh);
        if (!bos(x, y) || !hy().ekle(n.tur, ka.k, x, y, ka.s || 1, ka.ek)) continue;
        L.push({ x, y, w: bw, h: bh }); konan++;
      }
      return konan || null;
    });
    not(r ? r + ' tane eklendi' : 'Boş yer bulunamadı');
  }
  // BS2: bordür / sembol / 3B obje: ölçek kaydırıcısı, ayna, döndürme (hepsi geri alınabilir)
  function bsPanel(n) {
    const o = n.ref, ay = (ek) => hd().bsAyarla(n, ek);
    const l = yap('label', { textContent: 'Ölçek' }, sag);
    const r = yap('input', { id: 'hd-bs-olcek', type: 'range', min: '0.4', max: '2.5', step: '0.1', value: String(o.olcek || 1) }, l);
    r.addEventListener('change', () => ay({ olcek: Number(r.value) }));
    const s = yap('div', { className: 'hd-sira' }, sag);
    dugme(s, 'hd-ayna', '⇋ Ayna', () => ay({ ayna: !o.ayna }));
    if (n.tur === 'bordur') dugme(s, 'hd-dondur90', '↻ 90° döndür', () => hd().dondur(1));
    if (n.tur !== 'obje3b') return;
    dugme(s, 'hd-sola', '⟲', () => hd().dondur(-1));
    dugme(s, 'hd-saga', '⟳', () => hd().dondur(1));
    const l2 = yap('label', { textContent: 'Döndür' }, sag);
    const d = yap('input', { id: 'hd-aci', type: 'range', min: '0', max: '359', step: '15', value: String(o.aci || 0) }, l2);
    const y = yap('span', { textContent: (o.aci || 0) + '°' }, l2);
    d.addEventListener('input', () => { y.textContent = d.value + '°'; });
    d.addEventListener('change', () => ay({ aci: Number(d.value) }));
  }
  function sagKur() {
    let n = null;
    try { n = hd().secili(); } catch (e) { n = null; }
    const an = n ? [n.tur, n.kimlik, Math.round(n.x), Math.round(n.y), n.ref && n.ref.bs ? [n.ref.olcek, n.ref.aci, n.ref.ayna].join(',') : ''].join('|') : '';
    if (an === sonSag) return;
    sonSag = an;
    sag.textContent = '';
    if (!n) return;
    const T = hy().turler[n.tur] || {};
    yap('h3', { textContent: (T.ad || n.tur) + (n.kilitli ? ' 🔒' : '') }, sag);
    const kutu = (id, et, v, fn) => { const l = yap('label', { textContent: et }, sag); const i = yap('input', { id, type: 'number', step: 'any', value: String(v), disabled: n.kilitli }, l); i.addEventListener('change', () => fn(Number(i.value))); return i; };
    kutu('hd-x', 'x', Math.round(n.x), (v) => tasi(n, v, n.y));
    kutu('hd-y', 'y', Math.round(n.y), (v) => tasi(n, n.x, v));
    const e = ekleKaydi(n);
    if (e && OLCEKLI.includes(n.tur)) kutu('hd-olcek', 'Ölçek', e.olcek, (v) => olcekle(n, e, v));
    if (n.ref && n.ref.bs && !n.kilitli) bsPanel(n);
    if (n.kilitli) { yap('p', { textContent: 'Kilitli: taşınamaz, silinemez' }, sag); return; }
    const s = yap('div', { className: 'hd-sira' }, sag);
    dugme(s, 'hd-sil', '🗑 Sil', () => hd().sil());
    const ka = hd().katalogAnahtari(n), kop = !!ka && !!T.kopyalanabilir;
    dugme(s, 'hd-cogalt', '⧉ Çoğalt', () => hd().cogalt()).disabled = !kop;
    const a = yap('div', { className: 'hd-sira' }, sag);
    yap('span', { textContent: 'Artır:' }, a);
    const ni = yap('input', { id: 'hd-artir-n', type: 'number', min: '1', max: '50', value: '5' }, a);
    dugme(a, 'hd-artir', '➕ tane daha', () => artir(n, ka, Number(ni.value))).disabled = !kop;
  }

  // ---------- kaydet / dosya ----------
  function sunucuVar() {
    if (!sunucu) sunucu = fetch('harita-yama/__sunucu', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).then((j) => !!(j && j.ok)).catch(() => false);
    return sunucu;
  }
  function indir() {
    const a = hd().harita(), u = URL.createObjectURL(new Blob([JSON.stringify(hy().yamaAl(), null, 2)], { type: 'application/json' }));
    const l = yap('a', { href: u, download: a + '.json' }, document.body);
    l.click(); l.remove();
    setTimeout(() => URL.revokeObjectURL(u), 2000);
    return a + '.json';
  }
  async function kaydet() {
    const a = hd().harita();
    if (!a || !hd().hazir || hd().denemede) return;
    try { hy().kaydet(); } catch (e) { /* depolama kapalı */ }
    if (!(await sunucuVar())) { indir(); not('Dosya indirildi. Bu dosyayı Claude\'a ver, yayına alsın'); return; }
    try {
      const r = await fetch('harita-yama/kaydet', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ anahtar: a, yama: hy().yamaAl() }) });
      const j = await r.json();
      not(r.ok && j.ok ? (j.silindi ? 'Boş yama: dosya silindi' : 'Kaydedildi: ' + j.dosya) : 'Kaydedilemedi: ' + (j.hata || r.status));
    } catch (e) { not('Kaydedilemedi: sunucuya ulaşılamadı'); }
  }
  async function yukle() {
    const f = dosyaGir.files && dosyaGir.files[0];
    dosyaGir.value = '';
    if (!f || !hd().hazir) return;
    let j = null;
    try { j = JSON.parse(await f.text()); } catch (e) { j = null; }
    if (!j || j.surum !== 1) { not('Bu bir harita dosyası değil'); return; }
    if (j.anahtar && j.anahtar !== hd().harita()) { not('Bu dosya başka haritanın: ' + j.anahtar); return; }
    not(hd().komut(() => hy().yamaUygula(j)) ? 'Dosya yüklendi' : 'Dosya yüklenemedi');
  }

  function guncelle() {
    try {
      const a = hd().harita();
      if (a !== sonHarita) { sonHarita = a; ulkeSec.value = hd().ulke() || '-'; katGrup = ''; katalogKur(); }
      sagKur();
    } catch (e) { console.error('harita-duzenle panel', e); }
  }
  function kur() {
    sol = document.getElementById('hd-sol'); sag = document.getElementById('hd-sag');
    const ust = document.getElementById('hd-ust');
    if (!hd() || !sol || !sag || !ust || !window.HaritaYama) { setTimeout(kur, 100); return; }
    yap('style', { textContent: CSS }, document.head);
    const nt = document.getElementById('hd-not');
    dugme(ust, 'hd-kaydet', '💾 Kaydet', kaydet, nt);
    dugme(ust, 'hd-indir', '⬇ Dosya indir', () => { if (hd().hazir) not('İndirildi: ' + indir()); }, nt);
    dosyaGir = yap('input', { type: 'file', accept: '.json,application/json', hidden: true }, document.body);
    dosyaGir.addEventListener('change', yukle);
    dugme(ust, 'hd-yukle', '⬆ Dosya yükle', () => dosyaGir.click(), nt);
    ulkeSec = yap('select', { id: 'hd-kat-ulke', title: 'Katalog ülkesi' }, sol);
    yap('option', { value: '-', textContent: 'Genel (ülkesiz)' }, ulkeSec);
    const N = typeof ULKE_SAYISI === 'number' ? ULKE_SAYISI : 0;
    for (let i = 1; i <= N; i++) {
      let u = null;
      try { u = ulkeSirada(i); } catch (e) { u = null; }
      if (u && u.kod) yap('option', { value: String(u.kod).toUpperCase(), textContent: bayraksiz(u.ad || u.kod) }, ulkeSec);
    }
    ulkeSec.addEventListener('change', katalogKur);
    ara = yap('input', { id: 'hd-kat-ara', type: 'search', placeholder: '🔍 Ara (tüm ülkeler)', title: 'Katalogda ada göre ara' }, sol);
    ara.addEventListener('input', katalogKur);
    sekme = yap('div', { id: 'hd-kat-sekme' }, sol);
    liste = yap('div', { id: 'hd-kat-liste' }, sol);
    if (typeof IntersectionObserver === 'function') {
      gozcu = new IntersectionObserver((L) => { for (const g of L) if (g.isIntersecting) { gozcu.unobserve(g.target); onizle(g.target); } }, { root: sol });
    }
    window.addEventListener('gorsel-yuklendi', () => {
      if (!taze) taze = requestAnimationFrame(() => { taze = 0; liste.querySelectorAll('canvas[data-cizildi]').forEach(onizle); });
    });
    // BS2: bordür/sembol resmi ya da 3B model listesi gelince katalog hemen yeniden kurulur
    for (const ad of ['bs-resim', 'obje-3d-hazir']) window.addEventListener(ad, () => { if (sonHarita !== null) katalogKur(); });
    hd().degisti(guncelle);
    guncelle();
    sunucuVar();
    window.dispatchEvent(new Event('resize')); // üst çubuk boyu değişti
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', kur);
  else setTimeout(kur, 0);
})();
