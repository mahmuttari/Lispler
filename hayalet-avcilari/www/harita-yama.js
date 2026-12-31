/* ============================================================
   HAYALET AVCILARI — HARİTA YAMASI (HDZ1, 1. aşama)
   Haritalar tohumla üretilmeye devam eder; elle yapılan düzenlemeler (taşı, sil, ekle) bir YAMA olarak üretimden
   SONRA uygulanır: game.js bölüm kurulumunda (startGameAdim, nextLevelAdim) oyuncu konduktan sonra, yol ızgaraları,
   zemin katmanı ve ilk çizim önbellekleri kurulmadan önce HaritaYama.bolumKuruldu() çağrılır.
   Anahtar: Dünya Turu tur-<KOD>, klasik oyun bolum-<n> (haritaYamaAnahtari()).
   Kaynak: 1) localStorage hyama:<anahtar>  2) harita-yama/<anahtar>.json (harita-yama/liste.json ile bilinir).
   Çevrimiçi oyunda yama KAPALI (her cihaz haritayı kendisi kurar; docs/HARITA-YAMA.md). Math.random yok.
   ============================================================ */
(function () {
  'use strict';
  const SURUM = 1, LS = 'hyama:', KOK = 'harita-yama/', EN_COK = 2000;
  const ANAHTAR_DESEN = /^(tur-[A-Z]{2}(-[0-9]+)?|bolum-[0-9]+)$/;
  const oyun = () => (typeof game !== 'undefined' && game ? game : null);
  const cevrimici = () => typeof online !== 'undefined' && !!online && !!online.mode;
  const sayi = (v) => typeof v === 'number' && Number.isFinite(v);
  const kopya = (o) => JSON.parse(JSON.stringify(o));
  const gorselVar = (k) => typeof GORSEL_LISTESI === 'object' && !!GORSEL_LISTESI && !!GORSEL_LISTESI[k];

  function haritaYamaAnahtari() {
    const G = oyun();
    if (!G) return '';
    if (G.dunyaTuru) {
      let u = null;
      try { u = typeof turUlkesi === 'function' ? turUlkesi() : null; } catch (e) { u = null; }
      return u && u.kod ? 'tur-' + String(u.kod).toUpperCase() : '';
    }
    return 'bolum-' + (G.level || 1);
  }

  // Sıradaki haritanın anahtarı (portal/iris sırasında beklemeden hazır olsun diye önden çekilir)
  function sonrakiAnahtar() {
    const G = oyun();
    if (!G) return '';
    const n = (G.level || 1) + 1;
    if (G.dunyaTuru) {
      try {
        if (typeof ULKE_SAYISI === 'number' && n > ULKE_SAYISI) return '';
        const u = typeof ulkeSirada === 'function' ? ulkeSirada(n) : null;
        return u && u.kod ? 'tur-' + String(u.kod).toUpperCase() : '';
      } catch (e) { return ''; }
    }
    return 'bolum-' + n;
  }

  // ---------- yardımcılar ----------
  function kirp(x, y, w, h) {
    const G = oyun(), W = G.worldW || 0, H = G.worldH || 0;
    const k = (v, b, M) => (b >= M - 60 ? M / 2 : Math.max(30 + b / 2, Math.min(M - 30 - b / 2, v)));
    return { x: k(x, w, W), y: k(y, h, H) };
  }
  function cikar(d, o) {
    const i = Array.isArray(d) ? d.indexOf(o) : -1;
    if (i >= 0) d.splice(i, 1);
    return i >= 0;
  }
  // Köprü-kilit akışı bozulmasın: köprü koridoruna (köprü ve iki ucu) ve arena kapısına nesne konmaz.
  // Nehrin geri kalanı serbest; köprüsü bilinmeyen geçitte bütün şerit korunur. Başka nesnelerle üst üste gelmek serbest.
  function kopruKutulari() {
    const G = oyun(), out = [];
    for (const k of (G && Array.isArray(G.kopruler) ? G.kopruler : [])) {
      if (!k || !sayi(k.a) || !sayi(k.b) || !sayi(k.c)) continue;
      const u0 = Math.min(k.a, k.b) - 40, u1 = Math.max(k.a, k.b) + 40, v0 = k.c - 50, v1 = k.c + 50;
      out.push(k.yatay ? { x0: u0, x1: u1, y0: v0, y1: v1 } : { x0: v0, x1: v1, y0: u0, y1: u1 });
    }
    return out;
  }
  function gecitKesisir(x0, y0, w, h) {
    const G = oyun(), d = G && G._yolculukDuzen, K = kopruKutulari();
    if (K.some((q) => x0 < q.x1 && x0 + w > q.x0 && y0 < q.y1 && y0 + h > q.y0)) return true;
    if (!d || !Array.isArray(d.zones)) return false;
    for (const z of d.zones) {
      if (!z) continue;
      if (d.egik) { const o = (G.waters || []).find((q) => q.egik && q._z === z.i); if (o && yolculukEgikSudaMi(o, x0, y0, w, h, 12)) return true; continue; } // EGK1
      const sol = z.gecitSol != null ? z.gecitSol : z.gate && z.gate.x0, sag = z.gecitSag != null ? z.gecitSag : z.gate && z.gate.x1;
      if (!sayi(sol) || !sayi(sag)) continue;
      const a = sol - 12, b = sag + 12;
      if (!K.some((q) => q.x0 < b && q.x1 > a) && x0 < b && x0 + w > a) return true;
    }
    try { if (typeof yolculukArenaKapida === 'function' && yolculukArenaKapida(d, x0, y0, w, h)) return true; } catch (e) { /* kapı yok */ }
    return false;
  }
  // İlk 4 duvar dış sınırdır (kilitli)
  function sinirIsaretle() {
    const G = oyun();
    if (!G || !Array.isArray(G.walls) || G.walls.length < 4 || G.walls.some((o) => o && o._sinir)) return;
    for (let i = 0; i < 4; i++) G.walls[i]._sinir = true;
  }
  function bagAyarla(o, w) { Object.defineProperty(o, '_hw', { value: w, writable: true, configurable: true, enumerable: false }); }
  function temizle(o) { delete o._solma; delete o._faz; delete o._hz; }

  // HDZ2a: ekleme şablonları (bölüm kurulumunda oyunun kendi kurduğu ev ve ilk sandık), hayvan ve yuva canlısı yardımcıları
  let kurulumda = false, evSablon = null, sandikSablon = null, hayvanSarili = false;
  function klonla(o, ek) {
    const c = Object.assign({}, o);
    for (const k of ['_hk', '_hy', '_solma', '_faz', '_hz'].concat(ek || [])) delete c[k];
    return c;
  }
  function evKlon(o) {
    const c = klonla(o, ['_aracAlinan', '_marketIpucu', '_marketBekle']);
    c.duvar = o.duvar ? Object.assign({}, o.duvar) : null;
    c.ilerleme = 0;
    return c;
  }
  function ertele(T) { return !!(T && T.ertele && T.ertele()); }
  function yeniTohum(Y) {
    const t = Math.max(Y.ekle.reduce((m, e) => Math.max(m, e.tohum), 0), durum.sonTohum || 0) + 1;
    durum.sonTohum = t;
    return t;
  }
  // yuva-canlilar.js: farelerin/yarasaların durumu yuvaya bağlı (YC.durumlar); yuva taşınınca/silinince yeni yerde yeniden kurulur
  function ycSil(o) { if (typeof YC === 'object' && YC && YC.durumlar) YC.durumlar.delete(o); }
  // hayvanlar.js: HY.liste ilk karede hayvanlariKur ile kurulur; duvar/su dizisi değişince yeniden kurulur
  function hayvanGuncel() {
    const G = oyun();
    return typeof HY === 'object' && !!HY && !!G && Array.isArray(HY.liste) && HY.walls === G.walls && HY.waters === G.waters;
  }
  function hayvanIste(kodlar) {
    if (!kodlar.length) return;
    try {
      if (typeof HY === 'object' && HY && Array.isArray(HY.istenen)) for (const k of kodlar) if (HY.istenen.indexOf(k) < 0) HY.istenen.push(k);
      if (typeof hayvanResimleriIste === 'function') hayvanResimleriIste(kodlar);
      if (typeof hayvanSesYukle === 'function') hayvanSesYukle(kodlar);
    } catch (e) { /* resim ve ses sonra gelir */ }
  }
  // Yamadaki hayvan listesi (ayar.hayvan: [[kod, x, y, grup], ...]) hayvanlariKur'dan hemen sonra kurulur
  function hayvanAnlikKur() {
    if (window.UlkeHarita && window.UlkeHarita.acik) return; // ULK1: bugünkü TR yaması yalnız bugünkü haritaya aittir
    if (api.devreDisi || cevrimici() || typeof HY !== 'object' || !HY || durum.anahtar !== haritaYamaAnahtari()) return;
    const L = durum.yama.ayar && durum.yama.ayar.hayvan;
    if (!Array.isArray(L) || typeof hayvanTur !== 'function' || typeof hayvanYeni !== 'function') return;
    const yeni = [], kodlar = [];
    for (const q of L.slice(0, 200)) {
      if (!Array.isArray(q) || !sayi(q[1]) || !sayi(q[2])) continue;
      const T = hayvanTur(String(q[0]));
      if (!T) continue;
      yeni.push(hayvanYeni(T, q[1], q[2], sayi(q[3]) ? q[3] : 0, q[1], q[2]));
      if (kodlar.indexOf(T.kod) < 0) kodlar.push(T.kod);
    }
    HY.liste.length = 0;
    for (const h of yeni) HY.liste.push(h);
    hayvanIste(kodlar);
  }
  function hayvanSar() {
    if (hayvanSarili || typeof window.hayvanlariKur !== 'function') return;
    const eski = window.hayvanlariKur;
    hayvanSarili = true;
    window.hayvanlariKur = function () {
      const r = eski.apply(this, arguments);
      try { hayvanAnlikKur(); } catch (e) { console.error('harita-yama hayvan', e); }
      return r;
    };
  }
  function hayvanDizi() {
    hayvanSar();
    const G = oyun();
    if (!hayvanGuncel() && !kurulumda && G && Array.isArray(G.walls) && typeof hayvanlariKur === 'function') {
      try { hayvanlariKur(); } catch (e) { console.error('harita-yama hayvan', e); }
    }
    return hayvanGuncel() ? HY.liste : [];
  }

  const DIK = { al: (o) => ({ x: o.x + o.w / 2, y: o.y + o.h / 2 }), boyut: (o) => ({ w: o.w, h: o.h }) };
  const MERKEZ = { al: (o) => ({ x: o.cx, y: o.cy }), boyut: (o) => ({ w: o.w, h: o.h }) };
  const NOKTA = (w, h) => ({ al: (o) => ({ x: o.x, y: o.y }), boyut: () => ({ w, h }) });

  function dikdortgenTur(tur, ad, diziAd, suz, yeni) {
    return {
      tur, ad, kaynak: [diziAd], silinebilir: true, tasinabilir: true, kopyalanabilir: !!yeni, kilitli: false,
      dizi() { sinirIsaretle(); const G = oyun(); return G && Array.isArray(G[diziAd]) ? G[diziAd].filter(suz) : []; },
      al: DIK.al, boyut: DIK.boyut,
      ver(o, x, y) { o.x = x - o.w / 2; o.y = y - o.h / 2; },
      yeni: yeni || null,
      koy(o) { oyun()[diziAd].push(o); },
      sil(o) { cikar(oyun()[diziAd], o); },
    };
  }
  function kilitliTur(tur, ad, dizi, konum) {
    return Object.assign({ tur, ad, kaynak: [], silinebilir: false, tasinabilir: false, kopyalanabilir: false, kilitli: true, hesapli: true, dizi }, konum);
  }
  function oyunDizisi(ad) {
    return () => { const G = oyun(); return G && Array.isArray(G[ad]) ? G[ad].filter((o) => o && sayi(o.x) && sayi(o.y)) : []; };
  }

  // ---------- tür kaydı ----------
  const TURLER = {};
  const kayit = (T) => { TURLER[T.tur] = T; };

  kayit(dikdortgenTur('su', 'Su (göl)', 'waters', (o) => o && !o.gecit, (k, s) => (k === 'su' ? { x: 0, y: 0, w: 130 * s, h: 100 * s } : null)));
  kayit(dikdortgenTur('diken', 'Diken', 'spikes', (o) => !!o, (k, s) => (k === 'diken' ? { x: 0, y: 0, w: 90 * s, h: 90 * s } : null)));
  kayit(dikdortgenTur('lav', 'Lav', 'lavas', (o) => !!o, (k, s) => (k === 'lav' ? { x: 0, y: 0, w: 110 * s, h: 90 * s } : null)));
  kayit(dikdortgenTur('duvar', 'Duvar / ülke objesi', 'walls',
    (o) => o && !o._sinir && !o.yuva && !o.donati && !o.ev && !o.anahtar && !o.gecit,
    (k, s) => {
      if (k === 'duvar') return { x: 0, y: 0, w: 100 * s, h: 100 * s, tur: 'duvar' };
      const m = /^ulke-([A-Z]{2})-([12])$/.exec(k);
      if (!m || !gorselVar(k)) return null;
      const o = { x: 0, y: 0, w: 120 * s, h: 120 * s, tur: m[2] === '1' ? 'obje1' : 'obje2' };
      const a = haritaYamaAnahtari();
      if (a !== 'tur-' + m[1]) o.tema = m[1]; // başka ülkenin objesi: ressam o ülkenin resmini seçsin
      return o;
    }));
  kayit(dikdortgenTur('yapi', 'Ünlü yapı', 'walls', (o) => o && !!o.anahtar && !o._sinir,
    (k, s) => {
      const sat = typeof yapiKaydi === 'function' ? yapiKaydi(k) : null;
      if (!sat || !gorselVar(sat.resim) || typeof yapiKutuBoyu !== 'function') return null;
      const b = yapiKutuBoyu(sat);
      return { x: 0, y: 0, w: b.w * s, h: b.h * s, tur: 'obje1', anahtar: sat.anahtar };
    }));

  kayit({
    tur: 'yuva', ad: 'Hayalet yuvası', kaynak: ['walls', 'yuvalar'], silinebilir: true, tasinabilir: true, kopyalanabilir: true, kilitli: false,
    dizi() { const G = oyun(); return G && Array.isArray(G.yuvalar) ? G.yuvalar : []; },
    al: (o) => ({ x: o.x, y: o.y }),
    boyut: (o) => ({ w: (o.r || 32) * 2.2, h: (o.r || 32) * 2.2 }),
    ver(o, x, y) {
      o.x = x; o.y = y;
      const r = o.r || 32;
      if (o._hw) { o._hw.x = x - r * 0.8; o._hw.y = y - r * 0.8; }
      o._yd = true; // bölge ve ulaşılırlık yeniden hesaplanacak
      ycSil(o); // yuva canlıları yeni yerde yeniden kurulsun
    },
    yeni(k, s) {
      if (!/^[a-z]{2}-[1-4]$/.test(k) && ['magara', 'kovuk', 'mezarlik', 'izbe', 'kuyu'].indexOf(k) < 0) return null;
      const r = Math.max(26, Math.min(50, 34 * s)), bw = r * 1.6;
      const bicim = [{ t: 'd', x: bw / 2, y: bw / 2, r: r * 0.6 }];
      const o = { x: 0, y: 0, tur: k, bolge: 0, r };
      bagAyarla(o, { x: 0, y: 0, w: bw, h: bw, yuva: true, donati: true, aile: 'yama', derinlik: 0, tohum: 1, bicim, carpisma: bicim.map((q) => Object.assign({}, q)) });
      return o;
    },
    koy(o) { const G = oyun(); G.yuvalar.push(o); if (o._hw) G.walls.push(o._hw); },
    sil(o) { const G = oyun(); cikar(G.yuvalar, o); if (o._hw) cikar(G.walls, o._hw); ycSil(o); },
    bagla() {
      const G = oyun();
      if (!G || !Array.isArray(G.yuvalar) || !Array.isArray(G.walls)) return;
      for (const yv of G.yuvalar) {
        if (yv._hw !== undefined) continue;
        const r = yv.r || 32;
        bagAyarla(yv, G.walls.find((w) => w && w.yuva && Math.abs(w.x - (yv.x - r * 0.8)) < 0.01 && Math.abs(w.y - (yv.y - r * 0.8)) < 0.01) || null);
      }
    },
  });

  kayit({
    tur: 'donati', ad: 'Süs objesi', kaynak: ['walls', 'donati'], silinebilir: true, tasinabilir: true, kopyalanabilir: true, kilitli: false,
    dizi() { const G = oyun(); return G && Array.isArray(G._yolculukDonatilar) ? G._yolculukDonatilar : []; },
    al: (o) => ({ x: o.x, y: o.y }),
    boyut: (o) => ({ w: o.w, h: o.h }),
    ver(o, x, y) {
      o.x = x; o.y = y;
      if (o._hw) { o._hw.x = x - o.w / 2; o._hw.y = y - o.h / 2; }
      if (typeof hangiBolge === 'function') o.bolge = hangiBolge(x, y);
    },
    yeni(k, s) {
      if (typeof YOLCULUK_DONATI !== 'object') return null;
      const hepsi = YOLCULUK_DONATI.doga.concat(YOLCULUK_DONATI.koy, YOLCULUK_DONATI.urkek);
      if (hepsi.indexOf(k) < 0) return null;
      const taban = (typeof YOLCULUK_DONATI_BOY === 'object' && YOLCULUK_DONATI_BOY[k]) || 44;
      const w = Math.max(24, Math.min(128, taban * s));
      const p = { tur: k, x: 0, y: 0, w, h: w, bolge: 0 };
      if (typeof YOLCULUK_DONATI_BUYUK === 'object' && YOLCULUK_DONATI_BUYUK[k]) {
        const bicim = [{ t: 'd', x: w / 2, y: w / 2, r: w * 0.4 }];
        bagAyarla(p, { x: 0, y: 0, w, h: w, donati: true, aile: 'yama', derinlik: 0, tohum: 1, bicim, carpisma: bicim.map((q) => Object.assign({}, q)) });
      }
      return p;
    },
    koy(p) {
      const G = oyun();
      if (!Array.isArray(G._yolculukDonatilar)) G._yolculukDonatilar = [];
      G._yolculukDonatilar.push(p);
      if (p._hw) G.walls.push(p._hw);
    },
    sil(p) { const G = oyun(); cikar(G._yolculukDonatilar, p); if (p._hw) cikar(G.walls, p._hw); },
    bagla() {
      const G = oyun();
      if (!G || !Array.isArray(G._yolculukDonatilar) || !Array.isArray(G.walls)) return;
      for (const p of G._yolculukDonatilar) {
        if (p._hw !== undefined) continue;
        bagAyarla(p, G.walls.find((w) => w && w.donati && !w.yuva && !w.ev && Math.abs(w.x - (p.x - p.w / 2)) < 0.01 && Math.abs(w.y - (p.y - p.h / 2)) < 0.01) || null);
      }
    },
  });

  // HDZ2a: ülkeye özgü hareketli donatılar (ulke-canli-donati.js, game._ulkeDonatilar; çarpışmasız, yalnız görsel)
  kayit({
    tur: 'canli', ad: 'Hareketli ülke objesi', kaynak: ['canli'], silinebilir: true, tasinabilir: true, kopyalanabilir: true, kilitli: false,
    dizi() { const G = oyun(); return G && Array.isArray(G._ulkeDonatilar) ? G._ulkeDonatilar : []; },
    al: (p) => (p.kutu ? { x: p.kutu.x + p.kutu.w / 2, y: p.kutu.y + p.kutu.h / 2 } : { x: p.x, y: p.y }),
    boyut: (p) => (p.kutu ? { w: p.kutu.w, h: p.kutu.h } : { w: p.w || 60, h: p.h || 60 }),
    ver(p, x, y) {
      const K = p.kutu, ox = K ? K.x + K.w / 2 - p.x : 0, oy = K ? K.y + K.h / 2 - p.y : 0;
      p.x = x - ox; p.y = y - oy;
      if (p.b && typeof ulkeDonatiKutu === 'function') p.kutu = ulkeDonatiKutu(p.b, p.tip, p.x, p.y);
      if (typeof hangiBolge === 'function') p.bolge = hangiBolge(p.x, p.y);
    },
    yeni(k, s, tohum) {
      const m = /^udonati-([A-Z]{2})-([1-9])$/.exec(k);
      if (!m || typeof ULKE_DONATI_VERI !== 'object' || !ULKE_DONATI_VERI || typeof ulkeDonatiBoyut !== 'function' || typeof ulkeDonatiKutu !== 'function') return null;
      const n = Number(m[2]), v = (ULKE_DONATI_VERI[m[1]] || [])[n - 1];
      if (!v) return null;
      const boy = v[2] * s, b = ulkeDonatiBoyut(m[1], n, boy, v[1]);
      if (!b) return null;
      const t = tohum || 1;
      return { kod: m[1], n, idx: n - 1, tip: v[1], boy, x: 0, y: 0, w: b.gw, h: b.gh, bolge: 0, kutu: ulkeDonatiKutu(b, v[1], 0, 0),
        eksN: v[3] || 0, eksSim: v[4] || 1, faz: (t * 0.6180339887) % 1, yon: t % 2 ? 1 : -1, hz: (t * 0.7548776662) % 1, b };
    },
    koy(p) { const G = oyun(); if (!Array.isArray(G._ulkeDonatilar)) G._ulkeDonatilar = []; G._ulkeDonatilar.push(p); },
    sil(p) { cikar(oyun()._ulkeDonatilar, p); },
  });

  // HDZ2a: hayvanlar.js (HY.liste). Yerleşim ilk karede haritaya göre yapıldığı için düzenleme listenin bütünü olarak saklanır (ayar.hayvan)
  kayit({
    tur: 'hayvan', ad: 'Hayvan', kaynak: [], silinebilir: true, tasinabilir: true, kopyalanabilir: true, kilitli: false, anlik: true,
    dizi: hayvanDizi,
    ertele: () => !hayvanGuncel(),
    anlikAl: () => (hayvanGuncel() ? HY.liste.slice(0, 200).map((h) => [h.kod, Math.round(h.x0), Math.round(h.y0), sayi(h.grup) ? h.grup : 0]) : []),
    al: (h) => ({ x: h.x, y: h.y }), boyut: (h) => ({ w: h.boy || 40, h: h.boy || 40 }),
    ver(h, x, y) { h.x = h.x0 = h.ox = h.gx = h.hx = x; h.y = h.y0 = h.oy = h.gy = h.hy = y; },
    yeni(k, s, tohum) {
      const m = /^hayvan-([a-z-]+)$/.exec(k), T = m && typeof hayvanTur === 'function' ? hayvanTur(m[1]) : null;
      if (!T || typeof hayvanYeni !== 'function' || !hayvanGuncel()) return null;
      hayvanIste([T.kod]);
      return hayvanYeni(T, 0, 0, 1000 + (tohum || 0), 0, 0);
    },
    koy(h) { HY.liste.push(h); },
    sil(h) { cikar(HY.liste, h); },
  });

  kayit({
    tur: 'sandik', ad: 'Hazine sandığı', kaynak: [], silinebilir: true, tasinabilir: true, kopyalanabilir: true, kilitli: false,
    dizi() { const G = oyun(); return G && Array.isArray(G.sandiklar) ? G.sandiklar : []; },
    al: (o) => ({ x: o.x, y: o.y }), boyut: () => ({ w: 64, h: 64 }),
    ver(o, x, y) { o.x = x; o.y = y; if (typeof hangiBolge === 'function') o.bolge = hangiBolge(x, y); },
    // ekleme: bölümün ilk sandığının (sandik.js'in kurduğu) kopyası; bölümde sandık yoksa eklenemez
    yeni(k) { return k === 'sandik' && sandikSablon ? klonla(sandikSablon) : null; },
    koy(o) { const G = oyun(); if (!Array.isArray(G.sandiklar)) G.sandiklar = []; G.sandiklar.push(o); },
    sil(o) { cikar(oyun().sandiklar, o); },
  });

  kayit({
    tur: 'ev', ad: 'Girilebilir ev / market', kaynak: ['walls'], silinebilir: true, kopyalanabilir: false, kilitli: false,
    get tasinabilir() { return typeof evGeometri === 'function' && typeof evBilgisi === 'function'; },
    dizi() { const G = oyun(); return G && G.ev ? [G.ev] : []; },
    al: DIK.al, boyut: DIK.boyut,
    ver(o, x, y) {
      const nx = x - o.w / 2, ny = y - o.h / 2;
      let G2 = null;
      try { G2 = evGeometri(evBilgisi(), nx, ny); } catch (e) { G2 = null; }
      o.x = nx; o.y = ny;
      if (G2) { o.kapi = G2.kapi; o.cikis = G2.cikis; }
      if (o.duvar) {
        o.duvar.x = nx; o.duvar.y = ny;
        if (G2 && Array.isArray(G2.bicim)) { o.duvar.bicim = G2.bicim; o.duvar.carpisma = G2.bicim.map((q) => Object.assign({}, q)); }
      }
    },
    // HDZ2a: haritada tek ev olur (önce var olan silinmeli). Yeni ev bu bölümde oyunun kurduğu evin kopyası, yoksa yolculukEvKur();
    // kapı ve çarpışma ver() içinde evGeometri ile kurulur. 'market': market.js'in mağaza ve satılık araçları bu evde açılır
    yeni(k) {
      const G = oyun();
      if ((k !== 'ev' && k !== 'market') || G.ev) return null;
      let o = evSablon && evSablon.a === haritaYamaAnahtari() ? evKlon(evSablon.o) : null;
      if (!o && typeof yolculukEvKur === 'function') {
        const n = G.walls.length;
        try { yolculukEvKur(); } catch (e) { /* kurucu yer bulamadı */ }
        if (G.ev) { o = evKlon(G.ev); if (G.ev.duvar) cikar(G.walls, G.ev.duvar); G.ev = null; }
        if (G.walls.length > n) G.walls.length = n;
      }
      if (!o) return null;
      o.market = k === 'market';
      if (o.market) o.marketK = typeof marketAnahtari === 'function' ? marketAnahtari() : o.marketK;
      else delete o.marketK;
      return o;
    },
    koy(o) { const G = oyun(); G.ev = o; if (o.duvar) G.walls.push(o.duvar); },
    sil(o) { const G = oyun(); if (o.duvar) cikar(G.walls, o.duvar); G.ev = null; },
  });

  kayit({
    tur: 'cali', ad: 'Çalı / çim', kaynak: [], silinebilir: true, tasinabilir: true, kopyalanabilir: true, kilitli: false,
    dizi() { return typeof calilarHazir === 'function' ? calilarHazir() : []; },
    al: (o) => ({ x: o.x, y: o.y }),
    boyut: () => { const d = typeof CALI === 'object' ? CALI.r * 2 : 92; return { w: d, h: d }; },
    ver(o, x, y) { o.x = x; o.y = y; },
    yeni(k, s, tohum) { return k === 'cali' ? { x: 0, y: 0, tohum: tohum || 0 } : null; },
    koy(o) { calilarHazir().push(o); },
    sil(o) { cikar(oyun().calilar, o); },
  });

  // BS2: yol bordürü (çarpışmasız, avcının altında çizilir), kültürel sembol ve döndürülebilir 3B obje (taban elipsi çarpışır,
  // y'ye göre sıralı). Hepsi game._bsOgeler'de; konum kutu merkezidir. Alanlar: gorsel, olcek (0.4–2.5), aci, ayna.
  const BS_BOY = { bordur: [96, 40], sembol: [96, 96], obje3b: [110, 110], tasiyici: [110, 110] };
  const BS_DESEN = { bordur: /^bord-[A-Z]{2}-[0-9]+$/, sembol: /^semb-[A-Z]{2}-[0-9]+$/, obje3b: /^(bord|semb)-[A-Z]{2}-[0-9]+$/, tasiyici: /^tas-(kameriye|tezgah|bank)-[0-9]+$/ };
  // SYR1: sembollerin üstüne konduğu taşıyıcılar (kameriye + masa, pazar tezgâhı, bank; ChatGPT TS01) ve ön tanımlı boyları (px).
  // Sembolün "boy" alanı ekrandaki yüksekliğidir (olcek yerine; gerçekçi ölçek), "yuk" alanı taşıyıcı yüzeyine yükseltisidir
  // (çizim yukarı kayar; taban, sıralama ve çarpışma yerde kalır; yükseltilmiş sembolün kendi çarpışması yoktur).
  const TAS_BOY = { kameriye: 118, tezgah: 100, bank: 46 };
  const bsResimAd = (g) => (/^tas-bank-[0-9]+$/.test(g) ? 'donati-bank' : g);
  function bsOran(g) {
    const L = typeof GORSEL_LISTESI === 'object' && GORSEL_LISTESI ? GORSEL_LISTESI[bsResimAd(g)] : null;
    return L && L[0] > 0 && L[1] > 0 ? L[0] / L[1] : 1;
  }
  // taban elipsi (genişliğin %60'ı × yüksekliğin %20'si) yan yana disklerle; bordürde çarpışma yok
  function bsBicim(o) {
    if (o.bs === 'bordur' || o.yuk > 0) return; // SYR1: taşıyıcı üstündeki sembolün çarpışmasını taşıyıcı verir
    const ew = o.w * 0.6, eh = Math.max(8, o.h * 0.2), r = eh / 2, n = Math.max(1, Math.ceil(ew / eh)), bicim = [];
    for (let i = 0; i < n; i++) bicim.push({ t: 'd', x: n > 1 ? r + i * (ew - eh) / (n - 1) : ew / 2, y: r, r });
    const w = { x: o.x - ew / 2, y: o.y + o.h / 2 - eh, w: ew, h: eh, donati: true, bs: true, aile: 'yama', derinlik: 0, tohum: 1, bicim, carpisma: bicim.map((q) => Object.assign({}, q)) };
    if (o._hw) Object.assign(o._hw, w); else bagAyarla(o, w);
  }
  function bsTur(tur, ad, adim) {
    return {
      tur, ad, bs: true, aciAdim: adim, kaynak: tur === 'bordur' ? [] : ['walls'],
      silinebilir: true, tasinabilir: true, kopyalanabilir: true, kilitli: false,
      dizi() { const G = oyun(); return G && Array.isArray(G._bsOgeler) ? G._bsOgeler.filter((o) => o.bs === tur) : []; },
      al: (o) => ({ x: o.x, y: o.y }), boyut: (o) => ({ w: o.w, h: o.h }),
      ver(o, x, y) { o.x = x; o.y = y; bsBicim(o); },
      yeni(k, s, tohum, ek) {
        if (!BS_DESEN[tur].test(k)) return null;
        const o = { bs: tur, gorsel: k, x: 0, y: 0, w: 1, h: 1, olcek: 1, aci: 0, ayna: false, boy: 0, yuk: 0 };
        if (tur === 'tasiyici') o.boy = TAS_BOY[k.split('-')[1]] || 100;
        TURLER[tur].guncelle(o, { olcek: s, aci: ek && ek.aci, ayna: !!(ek && ek.ayna), boy: ek && ek.boy, yuk: ek && ek.yuk });
        return o;
      },
      guncelle(o, ek) {
        if (sayi(ek.olcek) && ek.olcek > 0) o.olcek = Math.max(0.4, Math.min(2.5, ek.olcek));
        if (adim && sayi(ek.aci)) o.aci = ((Math.round(ek.aci / adim) * adim) % 360 + 360) % 360;
        if (typeof ek.ayna === 'boolean') o.ayna = ek.ayna;
        if (tur !== 'bordur' && sayi(ek.boy) && ek.boy > 0) o.boy = Math.max(12, Math.min(320, ek.boy)); // SYR1
        if (tur !== 'bordur' && tur !== 'tasiyici' && sayi(ek.yuk)) o.yuk = Math.max(0, Math.min(200, ek.yuk));
        const b = BS_BOY[tur], dik = tur === 'bordur' && o.aci % 180 === 90; // BS5: yalnız tam dikte en/boy yer değiştirir
        if (o.boy > 0) { o.h = o.boy; o.w = o.boy * bsOran(o.gorsel); } // SYR1: gerçekçi boy (olcek kullanılmaz)
        else { o.w = b[dik ? 1 : 0] * o.olcek; o.h = b[dik ? 0 : 1] * o.olcek; }
        bsBicim(o);
      },
      koy(o) { const G = oyun(); if (!Array.isArray(G._bsOgeler)) G._bsOgeler = []; G._bsOgeler.push(o); if (o._hw) G.walls.push(o._hw); },
      sil(o) { const G = oyun(); cikar(G._bsOgeler, o); if (o._hw) cikar(G.walls, o._hw); },
    };
  }
  kayit(bsTur('bordur', 'Yol bordürü', 5)); // BS5: bordür 5° adımla serbest döner (yolu izler)
  kayit(bsTur('sembol', 'Kültürel sembol', 0));
  kayit(bsTur('obje3b', '3B obje', 15));
  kayit(bsTur('tasiyici', 'Taşıyıcı (kameriye, tezgâh, bank)', 0)); // SYR1

  // Kilitli türler: listelenir, taşınamaz, silinemez
  kayit(kilitliTur('sinir', 'Dış sınır', () => { sinirIsaretle(); const G = oyun(); return G && Array.isArray(G.walls) ? G.walls.filter((o) => o && o._sinir) : []; }, DIK));
  kayit(kilitliTur('gecit', 'Geçit nehri', () => { const G = oyun(); return G && Array.isArray(G.waters) ? G.waters.filter((o) => o && o.gecit) : []; }, DIK));
  kayit(kilitliTur('kopru', 'Köprü / yolculuk geçidi', () => { const G = oyun(); return G && Array.isArray(G.kopruler) ? G.kopruler : []; }, {
    al: (k) => (k.yatay ? { x: (k.a + k.b) / 2, y: k.c } : { x: k.c, y: (k.a + k.b) / 2 }),
    boyut: (k) => (k.yatay ? { w: Math.abs(k.b - k.a), h: 60 } : { w: 60, h: Math.abs(k.b - k.a) }),
  }));
  kayit(kilitliTur('dogus', 'Avcı doğuş noktası', () => {
    const G = oyun();
    if (!G) return [];
    let b = null;
    try { if (typeof yolculukAcik === 'function' && yolculukAcik() && typeof yolculukBaslangic === 'function') b = yolculukBaslangic(); } catch (e) { b = null; }
    if (!b) b = { x: G.worldW / 2, y: G.worldH / 2 };
    return [{ _hk: 0, cx: b.x, cy: b.y, w: 44, h: 44 }];
  }, MERKEZ));
  kayit(kilitliTur('tak', 'Boss arenası takı', () => {
    const G = oyun(), d = G && G._yolculukDuzen;
    if (!d || typeof yolculukTakYer !== 'function') return [];
    let t = null;
    try { t = yolculukTakYer(d); } catch (e) { t = null; }
    return t ? [{ _hk: 0, cx: t.cx, cy: t.cy, w: t.kutu.w, h: t.kutu.h }] : [];
  }, MERKEZ));
  kayit(kilitliTur('arena', 'Boss arenası girişi', () => {
    const G = oyun(), d = G && G._yolculukDuzen;
    if (!d || typeof yolculukArenaKapiKutu !== 'function') return [];
    let k = null;
    try { k = yolculukArenaKapiKutu(d); } catch (e) { k = null; }
    return k ? [{ _hk: 0, cx: k.x + k.w / 2, cy: k.y + k.h / 2, w: k.w, h: k.h }] : [];
  }, MERKEZ));
  kayit(kilitliTur('portal', 'Bölüm portalı', () => {
    const G = oyun(), s = G && G.gec1;
    return s && s.asama === 'portal' && sayi(s.portalX) ? [{ _hk: 0, cx: s.portalX, cy: s.portalY, w: 70, h: 70 }] : [];
  }, MERKEZ));
  kayit(kilitliTur('timsah', 'Timsah', oyunDizisi('timsahlar'), NOKTA(64, 32)));
  // hayvan: HY.liste (hayvanlar.js), yukarıda
  kayit(kilitliTur('balik', 'Balık', oyunDizisi('baliklar'), NOKTA(30, 30)));

  // Çizim sırası (alttan üste): nesneler() bu sırayla, bul() tersinden arar
  const SIRA = ['su', 'gecit', 'diken', 'lav', 'kopru', 'dogus', 'tak', 'arena', 'portal', 'yuva', 'sandik', 'cali', 'bordur', 'donati', 'canli', 'tasiyici', 'sembol', 'obje3b', 'ev', 'duvar', 'yapi', 'sinir', 'timsah', 'hayvan', 'balik'];

  function turBul(ad) { return typeof ad === 'string' && Object.prototype.hasOwnProperty.call(TURLER, ad) ? TURLER[ad] : null; }
  function hk(o, i) { return o && o._hk !== undefined ? o._hk : i; }
  function bulHk(T, k) {
    const d = T.dizi();
    for (let i = 0; i < d.length; i++) if (d[i] && String(hk(d[i], i)) === String(k)) return d[i];
    return null;
  }
  // Kimlik = üretim sırasındaki indeks; listede henüz kimlik yoksa bir kez verilir
  function kimlikVer(T) {
    const d = T.dizi();
    if (d.length && !d.some((o) => o && o._hk !== undefined)) d.forEach((o, i) => { if (o) o._hk = i; });
  }
  function hazirla(caliDahil) {
    for (const ad of SIRA) {
      const T = TURLER[ad];
      if (!T || T.hesapli || (ad === 'cali' && !caliDahil)) continue;
      try { if (T.bagla) T.bagla(); kimlikVer(T); } catch (e) { console.error('harita-yama kimlik', ad, e); }
    }
  }
  function kaynakKat(kir, T) { for (const k of T.kaynak || []) kir.add(k); }

  // son reddin sebebi: 'kilitli' | 'gecit' | ''
  let red = '';
  function tasiYap(T, o, x, y) {
    red = '';
    if (!T) return false;
    if (T.kilitli || !T.tasinabilir || !T.ver) { red = 'kilitli'; return false; }
    if (!sayi(x) || !sayi(y)) return false;
    const b = T.boyut(o), k = kirp(x, y, b.w, b.h);
    if (gecitKesisir(k.x - b.w / 2, k.y - b.h / 2, b.w, b.h)) { red = 'gecit'; return false; }
    T.ver(o, k.x, k.y);
    temizle(o);
    return true;
  }
  function ekleYap(T, katalog, x, y, olcek, tohum, ek) {
    red = '';
    if (!T) return null;
    if (T.kilitli || !T.yeni) { red = 'kilitli'; return null; }
    if (!sayi(x) || !sayi(y)) return null;
    const s = Math.max(0.3, Math.min(3, sayi(olcek) && olcek > 0 ? olcek : 1));
    let o = null;
    try { o = T.yeni(String(katalog), s, tohum, ek); } catch (e) { o = null; }
    if (!o) return null;
    const b = T.boyut(o), k = kirp(x, y, b.w, b.h);
    if (gecitKesisir(k.x - b.w / 2, k.y - b.h / 2, b.w, b.h)) { red = 'gecit'; return null; }
    T.ver(o, k.x, k.y);
    T.koy(o);
    o._hk = 'e' + tohum;
    o._hy = true;
    return o;
  }

  // Değişen engel dizileri yeni diziyle değişir (engeller.js, hayalet/bot ızgaraları dizinin kimliğine bakar), biçimler yeniden kurulur
  function yenidenKur(kir) {
    const G = oyun();
    if (!G) return;
    const hyOnce = hayvanGuncel();
    let engel = false;
    for (const ad of ['walls', 'waters', 'spikes', 'lavas']) {
      if (!kir.has(ad) || !Array.isArray(G[ad])) continue;
      const eski = G[ad], yeni = eski.slice();
      G[ad] = yeni;
      engel = true;
      for (const k of Object.keys(G)) if (k !== ad && G[k] === eski) G[k] = yeni; // _kopruSular, _caliSular vb. bayatlamasın
    }
    if (engel) {
      try {
        if (typeof engelTuvalleriBirak === 'function') engelTuvalleriBirak();
        if (typeof engelBicimleriniKur === 'function') engelBicimleriniKur();
      } catch (e) { console.error('harita-yama engel', e); }
    }
    if (kir.has('yuvalar') && Array.isArray(G.yuvalar)) {
      for (const yv of G.yuvalar) {
        if (!yv._yd) continue;
        delete yv._yd;
        if (typeof hangiBolge === 'function') yv.bolge = hangiBolge(yv.x, yv.y);
        try {
          if (yv.bolge >= 1 && G._yolculukDuzen && typeof yolculukYuvaBolgesi === 'function') {
            const kb = yolculukYuvaBolgesi(yv), ag = yolculukYuvaAgzi(yv);
            yv.ulasilir = yolculukBolgedeUlasir(kb.ax, kb.ay, ag.x, ag.y, kb.x0, kb.x1);
          } else yv.ulasilir = false;
        } catch (e) { yv.ulasilir = false; }
      }
    }
    if (kir.has('donati') && Array.isArray(G._yolculukDonatilar)) G._yolculukDonatilar.sort((a, b) => (a.y + a.h / 2) - (b.y + b.h / 2));
    if (kir.has('canli') && Array.isArray(G._ulkeDonatilar)) G._ulkeDonatilar.sort((a, b) => (a.y + a.h / 2) - (b.y + b.h / 2));
    // kurulmuş hayvanlar yeni engel dizilerine bağlanır (yeniden kurulup düzenlemeler kaybolmasın), engel kutuları tazelenir
    if (hyOnce && engel) {
      HY.walls = G.walls; HY.waters = G.waters;
      try { if (typeof hayvanEngelKutulari === 'function') hayvanEngelKutulari(); } catch (e) { /* hayvan kutuları */ }
    }
    try { if (G.player && typeof ensurePlayerSafe === 'function') ensurePlayerSafe(); } catch (e) { /* doğuş itmesi */ }
  }

  function uygula(y) {
    const kir = new Set();
    let adet = 0;
    for (const t of y.tasi) {
      const T = turBul(t.tur);
      if (!T || ertele(T)) continue;
      const o = bulHk(T, t.kimlik);
      if (o && tasiYap(T, o, t.x, t.y)) { kaynakKat(kir, T); adet++; }
    }
    for (const s of y.sil) {
      const T = turBul(s.tur);
      if (!T || T.kilitli || !T.silinebilir || ertele(T)) continue;
      const o = bulHk(T, s.kimlik);
      if (!o) continue;
      T.sil(o);
      kaynakKat(kir, T);
      adet++;
    }
    for (const e of y.ekle) {
      const T = turBul(e.tur);
      if (T && !ertele(T) && ekleYap(T, e.katalog, e.x, e.y, e.olcek, e.tohum, e)) { kaynakKat(kir, T); adet++; }
    }
    return { kir, adet };
  }

  // ---------- yama biçimi ----------
  function bos(a) { return { surum: SURUM, anahtar: a, tasi: [], sil: [], ekle: [], ayar: {}, patikalar: [] }; }
  // HB5: yamadaki patikalar (ChatGPT'nin çizdiği hatlar): [{ noktalar: [[x,y], ...] }], 2–8 nokta, harita başına en çok 24
  const PATIKA_EN_COK = 24;
  function patikaBicim(noktalar) {
    if (!Array.isArray(noktalar) || noktalar.length < 2 || noktalar.length > 8) return null;
    const out = [];
    for (const p of noktalar) {
      if (!Array.isArray(p) || !sayi(p[0]) || !sayi(p[1])) return null;
      out.push([p[0], p[1]]);
    }
    return out;
  }
  function patikaListe(v) {
    const out = [];
    for (const p of Array.isArray(v) ? v : []) {
      const n = p && typeof p === 'object' ? patikaBicim(p.noktalar) : null;
      if (n && out.length < PATIKA_EN_COK) out.push({ noktalar: n });
    }
    return out;
  }
  // HB5: zemindeki yama patikalarını yeniden kurar (yalnız zemin verisi)
  function patikaYenile() {
    try { if (typeof anaBinaPatikalariKur === 'function') anaBinaPatikalariKur(); } catch (e) { console.error('harita-yama patika', e); }
  }
  function kimlikGecerli(v) { return (typeof v === 'number' && Number.isInteger(v) && v >= 0) || (typeof v === 'string' && v.length > 0 && v.length <= 24); }
  function normalize(j, anahtar) {
    if (typeof j === 'string') { try { j = JSON.parse(j); } catch (e) { return null; } }
    if (!j || typeof j !== 'object' || j.surum !== SURUM) return null;
    if (anahtar && j.anahtar && j.anahtar !== anahtar) return null;
    const dizi = (v) => (Array.isArray(v) ? v.slice(0, EN_COK) : []);
    const tasi = dizi(j.tasi).filter((t) => t && turBul(t.tur) && kimlikGecerli(t.kimlik) && sayi(t.x) && sayi(t.y)).map((t) => ({ tur: t.tur, kimlik: t.kimlik, x: t.x, y: t.y }));
    const sil = dizi(j.sil).filter((t) => t && turBul(t.tur) && kimlikGecerli(t.kimlik)).map((t) => ({ tur: t.tur, kimlik: t.kimlik }));
    const ham = dizi(j.ekle).filter((e) => e && turBul(e.tur) && typeof e.katalog === 'string' && e.katalog.length <= 64 && sayi(e.x) && sayi(e.y));
    let enb = 0;
    for (const e of ham) if (Number.isInteger(e.tohum) && e.tohum > 0) enb = Math.max(enb, e.tohum);
    const gorulen = new Set(), ekle = [];
    for (const e of ham) {
      const tohum = Number.isInteger(e.tohum) && e.tohum > 0 && !gorulen.has(e.tohum) ? e.tohum : ++enb;
      gorulen.add(tohum);
      const q = { tur: e.tur, katalog: e.katalog, x: e.x, y: e.y, olcek: sayi(e.olcek) && e.olcek > 0 ? e.olcek : 1, tohum };
      if (sayi(e.aci)) q.aci = ((Math.round(e.aci) % 360) + 360) % 360; // BS2
      if (e.ayna === true) q.ayna = true;
      if (sayi(e.boy) && e.boy > 0) q.boy = e.boy; // SYR1
      if (sayi(e.yuk) && e.yuk > 0) q.yuk = e.yuk;
      ekle.push(q);
    }
    let ayar = {};
    if (j.ayar && typeof j.ayar === 'object' && !Array.isArray(j.ayar)) { try { ayar = kopya(j.ayar); } catch (e) { ayar = {}; } }
    return { surum: SURUM, anahtar: anahtar || (typeof j.anahtar === 'string' ? j.anahtar : ''), tasi, sil, ekle, ayar, patikalar: patikaListe(j.patikalar) }; // HB5
  }

  // ---------- dosya yamaları ----------
  const dosya = { liste: null, soz: null, yamalar: new Map(), istek: new Map() };
  function listeAl() {
    if (dosya.soz) return dosya.soz;
    if (typeof fetch !== 'function') { dosya.liste = new Set(); dosya.soz = Promise.resolve(dosya.liste); return dosya.soz; }
    dosya.soz = fetch(KOK + 'liste.json', { cache: 'no-store' })
      .then((r) => (r && r.ok ? r.json() : null))
      .then((j) => {
        const a = j && Array.isArray(j.anahtarlar) ? j.anahtarlar.filter((s) => typeof s === 'string' && ANAHTAR_DESEN.test(s)) : [];
        dosya.liste = new Set(a);
        return dosya.liste;
      })
      .catch(() => { dosya.liste = new Set(); return dosya.liste; });
    return dosya.soz;
  }
  // Önden çekme: liste bir kez, yama yalnız listedeyse; bölüm kurulumu beklemez (zamanında gelmezse yamasız kurulur)
  function onden(anahtar) {
    try {
      if (cevrimici() || api.devreDisi) return Promise.resolve(null);
      const a = anahtar || haritaYamaAnahtari();
      if (!ANAHTAR_DESEN.test(a)) return Promise.resolve(null);
      return listeAl().then((L) => {
        if (!L.has(a)) return null;
        if (dosya.yamalar.has(a)) return dosya.yamalar.get(a);
        if (dosya.istek.has(a)) return dosya.istek.get(a);
        const s = fetch(KOK + a + '.json', { cache: 'no-store' })
          .then((r) => (r && r.ok ? r.json() : null))
          .then((j) => { const n = j ? normalize(j, a) : null; dosya.yamalar.set(a, n); return n; })
          .catch(() => { dosya.yamalar.set(a, null); return null; });
        dosya.istek.set(a, s);
        return s;
      }).catch(() => null);
    } catch (e) { return Promise.resolve(null); }
  }

  // ---------- durum ----------
  const durum = { anahtar: '', yama: bos(''), kaynak: '' };
  function durumAl() {
    const a = haritaYamaAnahtari();
    if (durum.anahtar !== a) { durum.anahtar = a; durum.yama = bos(a); durum.kaynak = ''; durum.sonTohum = 0; }
    return durum;
  }
  function canliMi() {
    const G = oyun();
    return !cevrimici() && !api.devreDisi && !(window.UlkeHarita && window.UlkeHarita.acik) && !!G && Array.isArray(G.walls);
  }

  // game.js kancası: bölüm üretildi, oyuncu kondu; ızgaralar ve önbellekler henüz kurulmadı
  function bolumKuruldu() {
    const G = oyun();
    if (!G) return false;
    hayvanSar();
    cizimSar();
    G._bsOgeler = []; // BS2: bordür/sembol/3B obje yalnız yamadan gelir
    const a = haritaYamaAnahtari();
    durum.anahtar = a; durum.yama = bos(a); durum.kaynak = ''; durum.sonTohum = 0;
    // HDZ2a: ekleme şablonları, oyunun bu bölüm için kurduğu ev ve ilk sandıktan (yamadan önce)
    if (G.ev) evSablon = { a, o: evKlon(G.ev) };
    if (Array.isArray(G.sandiklar) && G.sandiklar[0]) sandikSablon = klonla(G.sandiklar[0]);
    if (api.devreDisi || cevrimici() || !a) return false;
    if (window.UlkeHarita && window.UlkeHarita.acik) return false; // ULK1
    let y = null, kaynak = '';
    try { const s = localStorage.getItem(LS + a); if (s) { y = normalize(s, a); kaynak = 'yerel'; } } catch (e) { y = null; }
    if (!y && dosya.yamalar.get(a)) { y = kopya(dosya.yamalar.get(a)); kaynak = 'dosya'; }
    let degisti = false;
    if (y) {
      durum.yama = y;
      durum.kaynak = kaynak;
      if (y.tasi.length || y.sil.length || y.ekle.length) {
        const caliGerek = y.tasi.concat(y.sil, y.ekle).some((t) => t.tur === 'cali');
        kurulumda = true; // hayvanlar burada kurulmaz (zemin katmanı henüz yok); kendi kurulumlarından sonra uygulanır
        try {
          hazirla(caliGerek);
          const s = uygula(y);
          if (s.kir.size) yenidenKur(s.kir);
          degisti = s.adet > 0;
        } finally { kurulumda = false; }
        if (degisti) {
          try { if (typeof ensurePlayerSafe === 'function') ensurePlayerSafe(); if (typeof kameraAniKonumla === 'function') kameraAniKonumla(); } catch (e) { /* kamera */ }
        }
      }
    }
    const sonraki = sonrakiAnahtar();
    if (sonraki) onden(sonraki);
    return degisti;
  }

  // ---------- düzenleyici API ----------
  function nesneler() {
    hazirla(true);
    const out = [];
    for (const ad of SIRA) {
      const T = TURLER[ad];
      let d = [];
      try { d = T.dizi(); } catch (e) { d = []; }
      for (let i = 0; i < d.length; i++) {
        const o = d[i];
        if (!o) continue;
        const a = T.al(o), b = T.boyut(o);
        if (!a || !sayi(a.x) || !sayi(a.y)) continue;
        out.push({ tur: ad, kimlik: hk(o, i), ref: o, x: a.x, y: a.y, w: b.w, h: b.h, kilitli: !!T.kilitli || (!T.tasinabilir && !T.silinebilir) });
      }
    }
    return out;
  }
  function bul(x, y) {
    const L = nesneler();
    for (let i = L.length - 1; i >= 0; i--) {
      const n = L[i];
      if (Math.abs(x - n.x) <= n.w / 2 && Math.abs(y - n.y) <= n.h / 2) return n;
    }
    return null;
  }
  function apiTasi(tur, kimlik, x, y) {
    api.sonRed = '';
    if (!canliMi()) return false;
    const T = turBul(tur);
    if (!T) return false;
    if (T.kilitli || !T.tasinabilir) { api.sonRed = 'kilitli'; return false; }
    hazirla(true);
    const Y = durumAl().yama, o = bulHk(T, kimlik);
    if (!o) return false;
    if (!tasiYap(T, o, Number(x), Number(y))) { api.sonRed = red; return false; }
    const a = T.al(o), k = o._hk;
    if (T.anlik) Y.ayar[tur] = T.anlikAl();
    else if (o._hy) {
      const e = Y.ekle.find((q) => 'e' + q.tohum === String(k));
      if (e) { e.x = a.x; e.y = a.y; }
    } else {
      Y.tasi = Y.tasi.filter((t) => !(t.tur === tur && String(t.kimlik) === String(k)));
      Y.tasi.push({ tur, kimlik: k, x: a.x, y: a.y });
    }
    const kir = new Set(); kaynakKat(kir, T); yenidenKur(kir);
    return true;
  }
  function apiSil(tur, kimlik) {
    if (!canliMi()) return false;
    const T = turBul(tur);
    if (!T || T.kilitli || !T.silinebilir) return false;
    hazirla(true);
    const Y = durumAl().yama, o = bulHk(T, kimlik);
    if (!o) return false;
    const k = o._hk;
    T.sil(o);
    if (T.anlik) Y.ayar[tur] = T.anlikAl();
    else if (o._hy) Y.ekle = Y.ekle.filter((q) => 'e' + q.tohum !== String(k));
    else {
      Y.tasi = Y.tasi.filter((t) => !(t.tur === tur && String(t.kimlik) === String(k)));
      if (!Y.sil.some((t) => t.tur === tur && String(t.kimlik) === String(k))) Y.sil.push({ tur, kimlik: k });
    }
    const kir = new Set(); kaynakKat(kir, T); yenidenKur(kir);
    return true;
  }
  function apiEkle(tur, katalog, x, y, olcek, ek) {
    api.sonRed = '';
    if (!canliMi()) return null;
    const T = turBul(tur);
    if (!T) return null;
    if (T.kilitli || !T.yeni) { api.sonRed = 'kilitli'; return null; }
    hazirla(true);
    const Y = durumAl().yama;
    const tohum = yeniTohum(Y);
    const s = sayi(olcek) && olcek > 0 ? olcek : 1;
    const o = ekleYap(T, katalog, Number(x), Number(y), s, tohum, ek);
    if (!o) { api.sonRed = red; return null; }
    const a = T.al(o);
    if (T.anlik) Y.ayar[tur] = T.anlikAl();
    else {
      const e = { tur, katalog: String(katalog), x: a.x, y: a.y, olcek: s, tohum };
      if (T.bs) bsKayit(e, o);
      Y.ekle.push(e);
    }
    const kir = new Set(); kaynakKat(kir, T); yenidenKur(kir);
    return { tur, kimlik: o._hk };
  }
  // BS2: eklenmiş bordür/sembol/3B objenin ölçeği, açısı, aynası değişir; yamadaki ekle kaydı yerinde güncellenir
  function bsKayit(e, o) {
    e.x = o.x; e.y = o.y; e.olcek = o.olcek;
    if (o.aci) e.aci = o.aci; else delete e.aci;
    if (o.ayna) e.ayna = true; else delete e.ayna;
    if (o.bs !== 'bordur' && o.boy > 0) e.boy = Math.round(o.boy * 10) / 10; else delete e.boy; // SYR1
    if (o.yuk > 0) e.yuk = Math.round(o.yuk * 10) / 10; else delete e.yuk;
  }
  function apiAyarla(tur, kimlik, ek) {
    if (!canliMi() || !ek) return false;
    const T = turBul(tur);
    if (!T || !T.guncelle) return false;
    const o = bulHk(T, kimlik);
    if (!o) return false;
    T.guncelle(o, ek);
    const k = kirp(o.x, o.y, o.w, o.h);
    T.ver(o, k.x, k.y);
    const e = durumAl().yama.ekle.find((q) => 'e' + q.tohum === String(o._hk));
    if (e) bsKayit(e, o);
    const kir = new Set(); kaynakKat(kir, T); yenidenKur(kir);
    return true;
  }
  function yamaAl() {
    const d = durumAl(), Y = kopya(d.yama);
    Y.anahtar = d.anahtar;
    if (!Array.isArray(Y.patikalar) || !Y.patikalar.length) delete Y.patikalar; // HB5: alan yalnız doluysa yazılır
    return Y;
  }
  function yamaUygula(json) {
    if (!canliMi()) return false;
    const d = durumAl(), n = normalize(json, d.anahtar);
    if (!n) return false;
    const enb = d.yama.ekle.reduce((m, e) => Math.max(m, e.tohum), 0);
    if (enb) for (const e of n.ekle) e.tohum += enb;
    hazirla(true);
    const s = uygula(n);
    for (const t of n.tasi) {
      d.yama.tasi = d.yama.tasi.filter((q) => !(q.tur === t.tur && String(q.kimlik) === String(t.kimlik)));
      d.yama.tasi.push(t);
    }
    for (const t of n.sil) if (!d.yama.sil.some((q) => q.tur === t.tur && String(q.kimlik) === String(t.kimlik))) d.yama.sil.push(t);
    for (const e of n.ekle) d.yama.ekle.push(e);
    Object.assign(d.yama.ayar, n.ayar);
    // HB5: yamadaki patikalar (aynısı varsa yinelenmez)
    const PL = patikaDizi();
    for (const q of n.patikalar) {
      const imza = JSON.stringify(q.noktalar);
      if (PL.length < PATIKA_EN_COK && !PL.some((o) => JSON.stringify(o.noktalar) === imza)) PL.push(q);
    }
    if (n.ayar && Array.isArray(n.ayar.hayvan) && hayvanGuncel()) hayvanAnlikKur();
    if (s.kir.size) yenidenKur(s.kir);
    // HB4: yamayla gelen ana binalara patika (yalnız zemin verisi)
    try { if (typeof anaBinaPatikalariKur === 'function') anaBinaPatikalariKur(); } catch (e) { console.error('harita-yama patika', e); }
    return true;
  }
  // Kayıtlı yerel yamayı ve düzenlemeleri siler; ekrandaki harita bir sonraki kurulumda yamasız gelir
  function sifirla() {
    const d = durumAl();
    try { if (d.anahtar) localStorage.removeItem(LS + d.anahtar); } catch (e) { /* depolama kapalı */ }
    d.yama = bos(d.anahtar);
    d.kaynak = '';
    patikaYenile(); // HB5: yama patikaları da silinir
    return true;
  }
  // HB5: patika API'si. Patikanın nereye gideceğine kod karar vermez; yalnız verilen hat doğrulanır ve kurulur.
  function patikaDizi() {
    const Y = durumAl().yama;
    if (!Array.isArray(Y.patikalar)) Y.patikalar = [];
    return Y.patikalar;
  }
  // sonRed: 'gecersiz' | 'dolu' | 'disarda' | 'boy' | 'su'
  function apiPatikaEkle(noktalar) {
    api.sonRed = '';
    if (!canliMi()) return false;
    const n = patikaBicim(noktalar);
    if (!n) { api.sonRed = 'gecersiz'; return false; }
    const P = patikaDizi();
    if (P.length >= PATIKA_EN_COK) { api.sonRed = 'dolu'; return false; }
    let r = '';
    try { r = typeof patikaDogrula === 'function' ? patikaDogrula(n) : ''; } catch (e) { r = 'gecersiz'; }
    if (r) { api.sonRed = r; return false; }
    P.push({ noktalar: n });
    patikaYenile();
    return true;
  }
  function apiPatikalar() { return kopya(patikaDizi()); }
  function apiPatikaSil(sira) {
    const P = patikaDizi();
    if (!Number.isInteger(sira) || sira < 0 || sira >= P.length) return false;
    P.splice(sira, 1);
    patikaYenile();
    return true;
  }
  function kaydet() {
    const d = durumAl();
    if (!d.anahtar) return false;
    try { localStorage.setItem(LS + d.anahtar, JSON.stringify(yamaAl())); return true; } catch (e) { return false; }
  }

  // ---------- katalog ----------
  function resimCiz(ctx, w, h, k) {
    let im = null;
    try { im = typeof gorsel === 'function' ? gorsel(k) : null; } catch (e) { im = null; }
    const iw = im && (im.naturalWidth || im.width), ih = im && (im.naturalHeight || im.height);
    if (!iw || !ih) return false;
    const s = Math.min(w / iw, h / ih);
    try { ctx.drawImage(im, (w - iw * s) / 2, (h - ih * s) / 2, iw * s, ih * s); } catch (e) { return false; }
    return true;
  }
  function yedek(renk) {
    return (ctx, w, h) => {
      ctx.save();
      ctx.fillStyle = renk;
      ctx.beginPath(); ctx.ellipse(w / 2, h / 2, w * 0.38, h * 0.32, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    };
  }
  function onizle(k, yd) { return (ctx, w, h) => { if (!k || !resimCiz(ctx, w, h, k)) yd(ctx, w, h); }; }
  // hayvan resimleri tembel yüklenir: önizleme ilk çizimde ister, yeniden çizimde görünür
  function hayvanOnizle(k) {
    const yd = yedek('#a8a29e');
    return (ctx, w, h) => { if (!resimCiz(ctx, w, h, 'hayvan-' + k + '-yatan')) { hayvanIste([k]); yd(ctx, w, h); } };
  }

  // ---------- BS2: resimler, katalog öğeleri, çizim ----------
  const bsKat = () => (typeof BS_KATALOG === 'object' && BS_KATALOG) || {};
  const modelVar = (g) => !!(window.Obje3D && window.Obje3D.modelVar(g));
  const bsResimler = new Map();
  // gorsel/<g>.webp tembel yüklenir; yüklenince ya da yüklenemeyince 'bs-resim' olayı (katalog ve düzenleyici tazelenir)
  function bsResim(g) {
    let r = bsResimler.get(g);
    if (r) return r;
    r = { im: new Image(), ok: false, hata: false };
    bsResimler.set(g, r);
    r.im.onload = () => { r.ok = true; window.dispatchEvent(new Event('bs-resim')); };
    r.im.onerror = () => { r.hata = true; window.dispatchEvent(new Event('bs-resim')); };
    r.im.src = 'gorsel/' + g + '.webp';
    return r;
  }
  function bsGorsel(g) {
    if (gorselVar(g) && typeof gorsel === 'function') { try { const im = gorsel(g); if (im && (im.naturalWidth || im.width)) return im; } catch (e) { /* paket resmi yok */ } }
    const r = bsResim(g);
    return r.ok ? r.im : null;
  }
  const bsResimVar = (g) => gorselVar(g) || bsResim(g).ok;
  function bsOnizle(g, uc) {
    const yd = yedek(uc ? '#7c3aed' : '#a16207');
    return (ctx, w, h) => {
      let im = uc && window.Obje3D ? window.Obje3D.sprite(g, 0) : null;
      if (!im) im = bsGorsel(g);
      const iw = im && (im.naturalWidth || im.width), ih = im && (im.naturalHeight || im.height);
      if (!iw || !ih) { yd(ctx, w, h); return; }
      const s = Math.min(w / iw, h / ih);
      ctx.drawImage(im, (w - iw * s) / 2, (h - ih * s) / 2, iw * s, ih * s);
    };
  }
  // BS_KATALOG öğesi → katalog öğeleri (bordür ya da sembol; modeli varsa ayrıca 3B obje)
  function bsOgeler(e) {
    const L = [{ katalog: e.gorsel, ad: e.ad, tur: e.tur === 'bordur' ? 'bordur' : 'sembol', onizle: bsOnizle(e.gorsel) }];
    if (modelVar(e.gorsel)) L.push({ katalog: e.gorsel, ad: e.ad, tur: 'obje3b', uc: true, onizle: bsOnizle(e.gorsel, true) });
    return L;
  }
  // Tüm ülkelerde ada göre arama (yalnız eşleşenlerin resmi istenir)
  function bsAra(metin) {
    const q = String(metin || '').toLocaleLowerCase('tr').trim(), out = [], K = bsKat();
    if (!q) return out;
    for (const kod of Object.keys(K)) {
      for (const e of Array.isArray(K[kod]) ? K[kod] : []) {
        if (out.length >= 60) return out;
        if (!e || typeof e.ad !== 'string' || !e.gorsel || e.ad.toLocaleLowerCase('tr').indexOf(q) < 0 || !bsResimVar(e.gorsel)) continue;
        for (const o of bsOgeler(e)) out.push(o);
      }
    }
    return out;
  }
  function bsOgeCiz(c, o) {
    let im = o.bs === 'obje3b' && window.Obje3D ? window.Obje3D.sprite(o.gorsel, o.aci || 0) : null;
    const uc = !!im;
    if (!im) im = bsGorsel(bsResimAd(o.gorsel)); // model yüklenene kadar 2B resim
    const iw = im && (im.naturalWidth || im.width), ih = im && (im.naturalHeight || im.height);
    if (!iw || !ih) return false;
    const don = o.bs === 'bordur' ? o.aci || 0 : 0, dik = don % 180 === 90; // BS5
    const bw = dik ? o.h : o.w, bh = dik ? o.w : o.h, s = Math.min(bw / iw, bh / ih), dw = iw * s, dh = ih * s;
    c.translate(o.x, o.y - (o.yuk > 0 ? o.yuk : 0)); // SYR1: taşıyıcı yüzeyine yükselti
    if (don) c.rotate(don * Math.PI / 180);
    if (o.ayna) c.scale(-1, 1);
    c.drawImage(im, -dw / 2, o.bs === 'bordur' ? -dh / 2 : bh / 2 - dh, dw, dh);
    if (uc) api.bs3bToplam++;
    return true;
  }
  // BSK1: bordür/sembol/3B obje, render() içinde öteki donatılar gibi iki katmanda çizilir (game.js çağırır):
  // "arka" = bordürler + tabanı avcının gerisinde kalanlar (avcıdan ÖNCE, avcı üstte görünür);
  // "on" = tabanı avcının önünde kalanlar (avcıdan SONRA; avcıyı örterse 0,5'e solar, ZEM3A ile aynı kural).
  // Eskiden avcının çevresi dikdörtgen kırpılıyordu; nesnede dikdörtgen delik açılıyordu.
  function bsOnde(o) {
    if (o.bs === 'bordur') return false;
    const Z = window.ZEM3A, x = o.x - o.w / 2, y = o.y - o.h / 2, taban = o.y + o.h / 2;
    if (Z && typeof Z.onKutu === 'function') return !!Z.onKutu(x, y, o.w, o.h, taban);
    const P = oyun() && oyun().player;
    return !!(P && taban > P.y);
  }
  function bsKatmanCiz(c, kip) {
    const G = oyun(), L = G && G._bsOgeler;
    if (kip !== 'on') api.bsCizilen = 0;
    api._bsKatmanli = true;
    if (!L || !L.length || !c || !G.camera) return;
    const cam = G.camera, W = G.W || (G.canvas ? G.canvas.width : 0) || innerWidth, H = G.H || (G.canvas ? G.canvas.height : 0) || innerHeight;
    const pay = 200, x0 = cam.x - pay, y0 = cam.y - pay, x1 = cam.x + W + pay, y1 = cam.y + H + pay;
    const sira = L.filter((o) => o.x + o.w / 2 > x0 && o.x - o.w / 2 < x1 && o.y + o.h / 2 > y0 && o.y - o.h / 2 < y1)
      .sort((a, b) => (a.bs === 'bordur' ? 0 : 1) - (b.bs === 'bordur' ? 0 : 1) || (a.y + a.h / 2) - (b.y + b.h / 2) || (a.yuk || 0) - (b.yuk || 0));
    const Z = window.ZEM3A;
    for (const o of sira) {
      const on = bsOnde(o);
      if ((kip === 'on') !== on) continue;
      c.save();
      if (on && Z && typeof Z.alfa === 'function') { const yk = o.yuk > 0 ? o.yuk : 0, a = Z.alfa(o, o.x - o.w / 2, o.y - o.h / 2 - yk, o.w, o.h); if (a !== 1) c.globalAlpha *= a; }
      else o._solma = 1;
      try { if (bsOgeCiz(c, o)) api.bsCizilen++; } finally { c.restore(); }
    }
  }
  window.bsKatmanCiz = bsKatmanCiz;
  // Yedek: game.js katman çağrısı yoksa (eski yapı) render() sonrası hepsi tek seferde, kırpmasız
  function bsCiz() {
    const G = oyun();
    if (api._bsKatmanli || !G || !G.ctx || !G.canvas || !G.camera) return;
    const c = G.ctx, z = G.canvas.width / Math.max(1, innerWidth) * (G.viewScale || 1);
    c.save();
    c.setTransform(z, 0, 0, z, -G.camera.x * z, -G.camera.y * z);
    try { bsKatmanCiz(c, 'arka'); bsKatmanCiz(c, 'on'); } finally { api._bsKatmanli = false; c.restore(); }
  }
  let cizimSarili = false;
  function cizimSar() {
    if (cizimSarili || typeof window.render !== 'function') return;
    const eski = window.render;
    cizimSarili = true;
    window.render = function () {
      api._bsKatmanli = false;
      const r = eski.apply(this, arguments);
      try { bsCiz(); } catch (e) { console.error('harita-yama bs çizim', e); }
      return r;
    };
  }

  // Ülkeye özgü gruplar (ulke alanıyla) ve tema bağımsız gruplar
  function katalog(ulkeKodu) {
    let kod = String(ulkeKodu || '').toUpperCase();
    if (!kod) { const a = haritaYamaAnahtari(); if (a.indexOf('tur-') === 0) kod = a.slice(4, 6); }
    const gruplar = [];
    const grup = (ad, ogeler, ulke) => { if (ogeler.length) gruplar.push(ulke ? { grup: ad, ulke, ogeler } : { grup: ad, ogeler }); };
    let mk = 'pr-market-' + kod;
    if (!/^[A-Z]{2}$/.test(kod)) { try { mk = 'pr-market-' + (typeof marketAnahtari === 'function' ? marketAnahtari() : 'tema1'); } catch (e) { mk = 'pr-market-tema1'; } }
    const binalar = [
      { katalog: 'ev', ad: 'Girilebilir ev', tur: 'ev', onizle: yedek('#a16207') },
      { katalog: 'market', ad: 'Market', tur: 'ev', onizle: onizle(gorselVar(mk) ? mk : null, yedek('#15803d')) },
    ];
    if (/^[A-Z]{2}$/.test(kod)) {
      let ulkeAd = kod;
      try { const u = typeof ulkeKodla === 'function' ? ulkeKodla(kod) : null; if (u && u.ad) ulkeAd = u.ad; } catch (e) { ulkeAd = kod; }
      const obj = [];
      for (const n of [1, 2]) {
        const k = 'ulke-' + kod + '-' + n;
        if (gorselVar(k)) obj.push({ katalog: k, ad: ulkeAd + ' ' + n, tur: 'duvar', onizle: onizle(k, yedek('#a16207')) });
      }
      grup('Ülke objeleri', obj, kod);
      const canli = [], veri = typeof ULKE_DONATI_VERI === 'object' && ULKE_DONATI_VERI ? ULKE_DONATI_VERI[kod] : null;
      if (Array.isArray(veri)) veri.forEach((v, i) => {
        const g = 'donati-' + kod.toLowerCase() + '-' + (i + 1) + '-govde';
        if (gorselVar(g)) canli.push({ katalog: 'udonati-' + kod + '-' + (i + 1), ad: typeof v[0] === 'string' && v[0] ? v[0] : ulkeAd + ' hareketli ' + (i + 1), tur: 'canli', onizle: onizle(g, yedek('#0f766e')) });
      });
      grup('Hareketli objeler', canli, kod);
      const yap = [], tablo = typeof YAPILAR === 'object' && YAPILAR ? YAPILAR[kod] : null;
      if (Array.isArray(tablo)) {
        for (const s of tablo) if (s && s.anahtar && gorselVar(s.resim)) yap.push({ katalog: s.anahtar, ad: s.sehir ? s.ad + ' · ' + s.sehir : s.ad, tur: 'yapi', onizle: onizle(s.resim, yedek('#92400e')) });
      }
      grup('Binalar', yap.concat(binalar), kod);
      const lc = kod.toLowerCase(), yv = [];
      for (let n = 1; n <= 4; n++) {
        const k = 'yuva-' + lc + '-' + n;
        if (gorselVar(k)) yv.push({ katalog: lc + '-' + n, ad: 'Yuva ' + n, tur: 'yuva', onizle: onizle(k, yedek('#1e1b2e')) });
      }
      grup('Hayalet yuvaları', yv, kod);
      const hv = [];
      for (const k of (typeof HAYVAN_ULKE === 'object' && HAYVAN_ULKE && HAYVAN_ULKE[kod]) || []) {
        if (typeof hayvanTur === 'function' && hayvanTur(k)) hv.push({ katalog: 'hayvan-' + k, ad: (typeof HAYVAN_TUR === 'object' && HAYVAN_TUR[k] && HAYVAN_TUR[k].ad) || k, tur: 'hayvan', onizle: hayvanOnizle(k) });
      }
      grup('Hayvanlar', hv, kod);
      const ck = 'cim-' + kod;
      if (gorselVar(ck) || (window.GORSEL_PAKET && window.GORSEL_PAKET[ck])) grup('Çalı/Çim', [{ katalog: 'cali', ad: 'Çim', tur: 'cali', onizle: onizle(gorselVar(ck) ? ck : null, yedek('#15803d')) }], kod);
      // BS2: yalnız bu ülkenin resimleri tembel istenir; resmi olmayan öğe gösterilmez
      const bord = [], semb = [], uc = [], bl = bsKat()[kod];
      for (const e of Array.isArray(bl) ? bl : []) {
        if (!e || !e.gorsel || !bsResimVar(e.gorsel)) continue;
        for (const q of bsOgeler(e)) (q.tur === 'obje3b' ? uc : q.tur === 'bordur' ? bord : semb).push(q);
      }
      grup('Yol bordürleri', bord, kod);
      grup('Kültürel semboller', semb, kod);
      grup('3B objeler', uc, kod);
    } else grup('Binalar', binalar);
    if (typeof YOLCULUK_DONATI === 'object' && YOLCULUK_DONATI) {
      for (const [ad, aile] of [['Doğa', 'doga'], ['Köy', 'koy'], ['Ürkünç', 'urkek']]) {
        const l = [];
        for (const k of YOLCULUK_DONATI[aile] || []) if (gorselVar('donati-' + k)) l.push({ katalog: k, ad: k, tur: 'donati', onizle: onizle('donati-' + k, yedek('#64748b')) });
        grup(ad, l);
      }
    }
    grup('Su/Lav/Diken', [
      { katalog: 'su', ad: 'Göl', tur: 'su', onizle: yedek('#1e7fd6') },
      { katalog: 'lav', ad: 'Lav', tur: 'lav', onizle: yedek('#f97316') },
      { katalog: 'diken', ad: 'Diken', tur: 'diken', onizle: yedek('#64748b') },
    ]);
    grup('Sandık', [{ katalog: 'sandik', ad: 'Hazine sandığı', tur: 'sandik', onizle: onizle(gorselVar('sandik') ? 'sandik' : null, yedek('#b45309')) }]);
    const genel = [
      { katalog: 'duvar', ad: 'Duvar', tur: 'duvar', onizle: yedek('#78350f') },
      { katalog: 'cali', ad: 'Çalı', tur: 'cali', onizle: onizle(gorselVar('cali') ? 'cali' : null, yedek('#166534')) },
    ];
    for (const t of ['magara', 'kovuk', 'mezarlik', 'izbe', 'kuyu']) genel.push({ katalog: t, ad: 'Yuva: ' + t, tur: 'yuva', onizle: onizle(gorselVar('yuva-' + t) ? 'yuva-' + t : null, yedek('#1e1b2e')) });
    grup('Genel', genel);
    return gruplar;
  }

  const api = {
    devreDisi: false,
    sonRed: '', // son tasi/ekle reddinin sebebi: 'kilitli' | 'gecit' | ''
    turler: TURLER,
    anahtar: haritaYamaAnahtari,
    kaynak: () => durum.kaynak,
    nesneler, bul,
    tasi: apiTasi, sil: apiSil, ekle: apiEkle,
    yamaAl, yamaUygula, sifirla, kaydet, katalog, onden, bolumKuruldu,
    ayarla: apiAyarla, bsAra, // BS2
    patikaEkle: apiPatikaEkle, patikalar: apiPatikalar, patikaSil: apiPatikaSil, // HB5
    bsCizilen: 0, bs3bToplam: 0, // son karede çizilen bs öğesi; 3B sprite ile çizim sayacı
  };
  for (const ad of Object.keys(TURLER)) {
    const T = TURLER[ad];
    T.kimlik = (o) => (o ? o._hk : undefined);
    T.onbellekTemizle = temizle;
    if (T.yeni) T.ekle = (katalogOgesi, x, y, olcek) => apiEkle(ad, katalogOgesi && katalogOgesi.katalog ? katalogOgesi.katalog : katalogOgesi, x, y, olcek);
  }
  window.HaritaYama = api;
  window.haritaYamaAnahtari = haritaYamaAnahtari;
})();
