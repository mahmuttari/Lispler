/* ÜLKE HARİTASI (ULK1, 27 Aralık 2026): Dünya Turu'nda her ülke gerçek biçimiyle kurulur; bölgeler ülkenin biçimine göre
   dikey, yatay ya da eğik bölünür (EGK1). Veriler ulke-verisi.js'te. Eski düz haritalar durur: ?ulkeharita=0 ile açılır.
   Kıyı ve sınır noktaları boylam/enlem olarak elle yazıldı; dar yerler (Boğazlar, Gelibolu, Kocaeli) oynanabilsin diye genişletildi. */
(function () {
  "use strict";
  const ISTEK = !/[?&]ulkeharita=0/.test(location.search); // ULK1: Dünya Turu'nda varsayılan; ?ulkeharita=0 eski haritaları açar
  const U = window.UlkeHarita = { acik: false, istek: ISTEK };
  if (!ISTEK || typeof YOLCULUK_AYAR === "undefined") return;

  let V = null, LON0 = 0, LAT0 = 0, KX = 1, KY = 1, W = 0, H = 0;
  const X = (lon) => (lon - LON0) * KX, Y = (lat) => (LAT0 - lat) * KY;
  const P = (q) => ({ x: X(q[0]), y: Y(q[1]) });
  const ESKI = {}, YENI = {};
  for (const k of ["worldW", "worldH", "startW", "arenaW", "ortaY"]) ESKI[k] = YOLCULUK_AYAR[k];

  // ---------- coğrafya: [tür, noktalar]; k = kıyı, s = kara sınırı, g = Boğaz kesimi (iki kara burada nehirle ayrılır) ----------

  // Tohumlu küçük düzensizlik (her açılışta aynı)
  const kr = (a, b) => { let h = Math.imul((a | 0) ^ 0x9e3779b1, 0x85ebca6b) ^ Math.imul((b | 0) + 0x7f4a7c15, 0xc2b2ae35); h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 13; return (h >>> 0) / 4294967296; };
  function zincir(tur, noktalar, no) {
    let q = noktalar.map(P);
    if (tur === "g") return q;
    const kat = tur === "k" ? 3 : 1;
    for (let t = 0; t < kat; t++) {
      if (t < 2 && tur === "k") { // ara noktaya hafif girinti çıkıntı (dar yerleri kapatmasın diye en çok 9 px)
        const y = [q[0]];
        for (let i = 0; i + 1 < q.length; i++) {
          const a = q[i], b = q[i + 1], L = Math.hypot(b.x - a.x, b.y - a.y) || 1, s = (kr(no * 97 + i, t) - 0.5) * Math.min(18, L * 0.22);
          if (L > 40) y.push({ x: (a.x + b.x) / 2 - (b.y - a.y) / L * s, y: (a.y + b.y) / 2 + (b.x - a.x) / L * s });
          y.push(b);
        }
        q = y;
      }
      const y = [q[0]];
      for (let i = 0; i + 1 < q.length; i++) {
        const a = q[i], b = q[i + 1];
        if (i) y.push({ x: a.x * 0.75 + b.x * 0.25, y: a.y * 0.75 + b.y * 0.25 });
        if (i + 2 < q.length) y.push({ x: a.x * 0.25 + b.x * 0.75, y: a.y * 0.25 + b.y * 0.75 });
      }
      y.push(q[q.length - 1]); q = y;
    }
    return q;
  }
  let kiyilar = [], sinirlar = [], kara = [], komsu = [], kiyi = [], engel = [];
  // TTR1: bütün komşu çokgenler tek yolda kırpılıyor (nonzero); ters yönlü ikisi üst üste binince orası delik kalır (deniz görünür). Hepsi aynı yöne çevrilir.
  function ayniYon(c) {
    let alan = 0; for (let i = 0, j = c.length - 1; i < c.length; j = i++) alan += c[j].x * c[i].y - c[i].x * c[j].y;
    return alan < 0 ? c.reverse() : c;
  }
  function cokgen(parcalar, no) {
    const c = [];
    parcalar.forEach(([tur, n], i) => { const z = zincir(tur, n, no * 10 + i); if (tur === "k") kiyilar.push(z); if (tur === "s") sinirlar.push(z); for (let j = 0; j + 1 < z.length; j++) c.push(z[j]); });
    return c;
  }


  const satirAralik = (y) => { // y satırında yürünebilir kara aralıkları
    const ar = [];
    for (const c of kara) {
      const k = [];
      for (let i = 0; i < c.length; i++) { const a = c[i], b = c[(i + 1) % c.length]; if ((a.y > y) !== (b.y > y)) k.push(a.x + (y - a.y) * (b.x - a.x) / (b.y - a.y)); }
      k.sort((p, q) => p - q);
      for (let i = 0; i + 1 < k.length; i += 2) ar.push([k[i], k[i + 1]]);
    }
    ar.sort((p, q) => p[0] - q[0]);
    const out = [];
    for (const r of ar) { const s = out[out.length - 1]; if (s && r[0] - s[1] < 5) s[1] = Math.max(s[1], r[1]); else out.push(r.slice()); }
    return out;
  };
  const karada = U.karada = (x, y) => satirAralik(y).some((r) => x >= r[0] && x <= r[1]);

  // Geçilmez alan (deniz + komşu kara): satır satır dikdörtgenler, dikeyde benzer olanlar birleşir
  const SATIR = 14;
  function engelKur() {
    let acikK = [];
    for (let y = 0; y < H; y += SATIR) {
      const h = Math.min(SATIR, H - y), ar = satirAralik(y + h / 2), bos = [];
      let x = 0;
      for (const [a, b] of ar) { if (a - x > 2) bos.push([x, a]); x = b; }
      if (W - x > 2) bos.push([x, W]);
      const yeni = [];
      for (const [a, b] of bos) {
        const e = acikK.find((o) => Math.abs(o.x - a) < 3 && Math.abs(o.x + o.w - b) < 3);
        if (e) { e.h += h; yeni.push(e); acikK.splice(acikK.indexOf(e), 1); } else { const o = { x: a, y, w: b - a, h }; engel.push(o); yeni.push(o); }
      }
      acikK = yeni;
    }
  }

  // ---------- yolculuk düzeni ----------
  let SINIR_X = [], KOPRU_LAT = [], YOL = [], BAS = null, CANAKKALE = null, SUS = [], YAPI = [], BOLGE = [], GEMI = [], YUNUS = [], BALON = [];
  // Ülke seçimi: verisinden bütün geometriyi kurar (aynı ülke yeniden seçilirse iş yapmaz)
  function sec(kod) {
    if (V && V.kod === kod) return;
    V = window.UlkeVerisi[kod]; V.kod = kod; ({ LON0, LAT0, KX, KY, W, H } = V);
    Object.assign(YENI, { worldW: W, worldH: H, startW: 680, arenaW: 700, ortaY: V.arenaY || 0, arenaHedefX: V.arenaMerkez });
    kiyilar = []; sinirlar = []; kiyi = []; engel = [];
    kara = V.kara.map((k, i) => cokgen(k, i + 1)); komsu = V.komsu.map((k) => ayniYon(k.map(P)));
    // AGZ1: verisi ters yönde yazılmış kara ve kıyılar çevrilir (kumsalın köpüğü denize, otu karaya baksın)
    for (const k of kara) { let a = 0; k.forEach((p, i) => { const q = k[(i + 1) % k.length]; a += p.x * q.y - q.x * p.y; }); if (a < 0) k.reverse(); }
    for (const z of kiyilar) {
      let oy = 0; const n = Math.max(1, Math.floor(z.length / 40));
      for (let i = 0; i + 1 < z.length; i += n) { const a = z[i], b = z[i + 1], L = Math.hypot(b.x - a.x, b.y - a.y); if (L < 0.01) continue; const x = (a.x + b.x) / 2, y = (a.y + b.y) / 2, nx = -(b.y - a.y) / L * 14, ny = (b.x - a.x) / L * 14; oy += (karada(x + nx, y + ny) ? 1 : 0) - (karada(x - nx, y - ny) ? 1 : 0); }
      if (oy < 0) { z.reverse(); (U.tersKiyi = U.tersKiyi || []).push(kod); }
    }
    // Kıyı parçaları: a→b yönünde kara sağda (ekranda saat yönü); u: şeritteki konum
  for (const z of kiyilar) { let u = 0; for (let i = 0; i + 1 < z.length; i++) { const a = z[i], b = z[i + 1], L = Math.hypot(b.x - a.x, b.y - a.y); if (L < 0.01) continue; kiyi.push({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, L, aci: Math.atan2(b.y - a.y, b.x - a.x), u, ek: 0 }); if (i && kiyi.length > 1) { const p = kiyi[kiyi.length - 2], q = kiyi[kiyi.length - 1]; let d = Math.abs(q.aci - p.aci); if (d > Math.PI) d = 2 * Math.PI - d; const e = Math.min(26, d * 40); p.ek = Math.max(p.ek, e); q.ek = Math.max(q.ek, e); } u += L; } } // ek: dönüşlerde yelpaze boşluğu kalmasın
    engelKur();
    SINIR_X = V.sinirX; KOPRU_LAT = V.kopruLat; YOL = V.yol.map((b) => b.map(P)); BAS = P(V.bas);
    CANAKKALE = V.bogaz ? { a: X(V.bogaz.lon0) - 30, b: X(V.bogaz.lon1) + 30, c: Y(V.bogaz.lat) } : null;
    const D = (window.UlkeDag || {})[kod] || {}; V.dagTas = D.kapi || 1; V.dagBoy = D.dar || 1; // DAG1: sınır başına dağ parçaları {r: resimler, a, b: y aralığı}
    const ad_ = (s) => s.split(" ").map((k) => (oranlar["b-" + k] ? "b-" + k : k));
    V.dag = Array.from({ length: 6 }, (_, i) => { const q = D[i + 1]; return !q ? [] : typeof q === "string" ? [{ r: ad_(q), a: 0, b: H }] : q.map(([r, u, v]) => ({ r: ad_(r), a: Math.max(0, Y(u)), b: Math.min(H, Y(v)) })); });
    V.evre = D.evre || null; if (V.evre) { const S = evreler(V.evre); for (const Q of V.dag) for (const p of Q) p.r = S; } // DGS3
    V.dagTum = V.dag.map((q) => q.some((p) => p.a <= 0 && p.b >= H)); V.bir = V.kaos ? V.kaos.map((q) => q.bir) : [[], [], [], [], [], []];
    V.bir.forEach((B, i) => { for (const [u, v] of B) V.dag[i] = V.dag[i].flatMap((p) => (v < p.a || u > p.b ? [p] : [{ ...p, b: u }, { ...p, a: v }].filter((s) => s.b - s.a > 60))); }); // KAO1: birleşen kol önceki sınırda biter
    // UCK1: köprülü geçide 200 px'ten yakın dağ kırpılır (dağ köprünün ağzını kapatmasın); geçidi içine alan parça dağ kapısıdır, kalır
    V.dag = V.dag.map((Q, i) => { const c = Y(KOPRU_LAT[i]); return Q.map((p) => (c > p.a && c < p.b ? p : p.b <= c ? { ...p, b: Math.min(p.b, c - 200) } : { ...p, a: Math.max(p.a, c + 200) })).filter((p) => p.b - p.a > 60); });
    SUS = V.sus; YAPI = V.yapi; BOLGE = V.bolge; GEMI = V.gemi || []; YUNUS = V.yunus || []; BALON = V.balon || [];
    U.egik = !!V.egim; egriK = ""; agizD = null;
    maskeler = null; ucD = null; susler = []; buyukHarita = null; dvK = "";
    Object.assign(U, { V, YOL, kara, engel, SINIR_X, CANAKKALE, W, H });
  }

  const o_ = { duzen: yolculukDuzeni, bolge: hangiBolge, bas: yolculukBaslangic, boyut: dunyaBoyutunuAyarla, yasak: yolculukYasakKutu, sablon: yolculukSablonlari, esleme: yapiBolgeEslemesi, yuvaB: yolculukYuvaBolgesi, zeminKur: window.zeminKatmaniKurAdim, zemin: window.turZeminCiz, parca: window.zeminKatmaniCiz, kilit: typeof yolculukKilitleriCiz === "function" ? yolculukKilitleriCiz : null };

  function uygunMu() {
    try { if (!game || !game.dunyaTuru) return false; const u = turUlkesi(); return !!u && !!(window.UlkeVerisi && window.UlkeVerisi[u.kod]); } catch (e) { return false; }
  }
  dunyaBoyutunuAyarla = function () {
    const a = uygunMu();
    U.acik = a;
    if (a) sec(turUlkesi().kod);
    Object.assign(YOLCULUK_AYAR, a ? YENI : ESKI);
    o_.boyut();
    if (a) { resimleriIste(); acilisGoster(); } else haritaKutusu(false);
  };
  // EGK1: eğik bölme (V.egim: tek sayı ya da geçit başına dx/dy). Sınır, köprünün altından geçip eğilen nehrin sağ kıyısıdır.
  let egriK = "", EGRI = [], IC = [];
  function egriler() {
    const k = V.kod + "|" + ((typeof game !== "undefined" && game && game.level) || 1); if (egriK === k) return EGRI; egriK = k;
    const A = YOLCULUK_AYAR;
    EGRI = SINIR_X.map((x1, i) => { const cy = Y(KOPRU_LAT[i]); return yolculukGecitEgri({ i: i + 1, kaos: V.kaos && V.kaos[i], egim: Array.isArray(V.egim) ? V.egim[i] : V.egim, gate: { x0: x1 - A.gateW, x1, bridgeY0: cy - A.bridgeW / 2, bridgeY1: cy + A.bridgeW / 2, cy } }); });
    IC = Array.from({ length: 7 }, () => ({ x0: 1e9, x1: 0, y0: 1e9, y1: 0 }));
    for (let y = 60; y < H - 60; y += 40) for (const [a, b] of satirAralik(y)) for (let x = a + 30; x < b - 20; x += 40) { const q = IC[egikBolge(x, y) - 1]; if (x < q.x0) q.x0 = x; if (x > q.x1) q.x1 = x; if (y < q.y0) q.y0 = y; if (y > q.y1) q.y1 = y; }
    return EGRI;
  }
  const egikBolge = (x, y) => { for (let k = 0; k < 6; k++) { const e = EGRI[k]; if (x < e.merkez + e.offset(y) + e.yari(y)) return k + 1; } return 7; };
  const nehreYakin = (e, x, y, w, h, pay) => { const p = pay * Math.sqrt(1 + e.egim * e.egim); for (const v of [y, y + h / 2, y + h]) { const m = e.merkez + e.offset(v), r = e.yari(v) + p; if (x < m + r && x + w > m - r) return true; } return false; };
  // Yolculuk çubuğu: 0..1, geçilen bölge + bölge içinde yol boyunca ilerleme
  U.ilerleme = function (x, y) {
    egriler(); const b = egikBolge(x, y); if (b > 6 || !game._yolculukDuzen) return 6.5 / 7;
    const L = tamYol(b - 1); let en = 1e9, u = 0, top = 0;
    for (let i = 0; i + 1 < L.length; i++) { const a = L[i], c = L[i + 1], dx = c.x - a.x, dy = c.y - a.y, d = Math.hypot(dx, dy) || 1, t = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / (d * d))), m = Math.hypot(x - a.x - dx * t, y - a.y - dy * t); if (m < en) { en = m; u = top + d * t; } top += d; }
    return (b - 1 + Math.min(1, u / (top || 1))) / 7;
  };
  // Yuva adayları: yolun iki yanında, tohumlu sırayla
  U.yuvaTercih = function (bolge) {
    const L = tamYol(bolge - 1), out = [];
    for (let i = 0; i + 1 < L.length; i++) { const a = L[i], c = L[i + 1], d = Math.hypot(c.x - a.x, c.y - a.y) || 1; for (let s = 60; s < d; s += 130) for (const o of [190, 270, 350]) for (const t of [-1, 1]) { const x = Math.round(a.x + (c.x - a.x) * s / d - (c.y - a.y) / d * o * t), y = Math.round(a.y + (c.y - a.y) * s / d + (c.x - a.x) / d * o * t); if (egikBolge(x, y) === bolge && karada(x, y)) out.push({ x, y, r: 32, s: kr(x, y) }); } }
    return out.sort((p, q) => p.s - q.s).slice(0, 90);
  };
  yolculukDuzeni = function () {
    if (!U.acik) return o_.duzen();
    if (U.egik) {
      const A = YOLCULUK_AYAR, E = egriler(), ax = V.arenaMerkez;
      const zones = SINIR_X.map((x1, k) => { const cy = Y(KOPRU_LAT[k]); return { i: k + 1, x0: IC[k].x0, x1: IC[k].x1, ic: IC[k], egim: E[k].egim, kaos: V.kaos && V.kaos[k], _gecitEgri: E[k], gate: { x0: x1 - A.gateW, x1, bridgeY0: cy - A.bridgeW / 2, bridgeY1: cy + A.bridgeW / 2, cy } }; });
      return { egik: true, zones, arena: { x0: ax - 350, x1: ax + 350, ic: { x0: Math.max(60, ax - 700), x1: Math.min(W - 60, ax + 700), y0: Math.max(60, V.arenaY - 700), y1: Math.min(H - 60, V.arenaY + 700) } }, start: { x0: 0, x1: 40 } };
    }
    const A = YOLCULUK_AYAR, zones = SINIR_X.map((x1, k) => {
      const cy = Y(KOPRU_LAT[k]);
      return { i: k + 1, x0: k ? SINIR_X[k - 1] : 40, x1, gate: { x0: x1 - A.gateW, x1, bridgeY0: cy - A.bridgeW / 2, bridgeY1: cy + A.bridgeW / 2, cy } };
    });
    return { zones, arena: { x0: SINIR_X[5], x1: V.arenaX1 }, start: { x0: 0, x1: 40 } };
  };
  hangiBolge = function (x, y) {
    if (!U.acik) return o_.bolge(x);
    if (U.egik) { egriler(); return egikBolge(x, y == null ? (game.player ? game.player.y : H / 2) : y); }
    for (let k = 0; k < 6; k++) if (x < SINIR_X[k]) return k + 1;
    return 7;
  };
  yolculukBaslangic = function () { return U.acik ? { x: BAS.x, y: BAS.y } : o_.bas(); };
  yolculukSablonlari = function () { return U.acik ? [] : o_.sablon(); };
  yapiBolgeEslemesi = function (b, u) { return U.acik ? null : o_.esleme(b, u); };
  yolculukYuvaBolgesi = function (yv) { const d = game._yolculukDuzen; return U.acik && U.egik && !(yv.bolge >= 1 && yv.bolge <= 6) ? { ax: V.arenaMerkez, ay: V.arenaY, x0: d.arena.ic.x0, x1: d.arena.ic.x1 } : o_.yuvaB(yv); }; // KAO1: arenada ulaşma boss alanının ortasından ölçülür
  const o_kapida = yolculukArenaKapida;
  yolculukArenaKapida = function (d, x, y, w, h) { return o_kapida(d, x, y, w, h) || (U.acik && (U.egik ? egikBolge(x + w / 2, y + h / 2) === 1 : x < SINIR_X[0]) && yolaUzak(tamYol(0), x + w / 2, y + h / 2) < 75 + Math.max(w, h) / 2); };
  const tamYol = (i) => { const z = game._yolculukDuzen.zones, p = i ? z[i - 1].gate : null, g = z[i].gate; return [p ? { x: p.x1, y: p.cy } : BAS, ...(p ? [{ x: p.x1 + 170, y: p.cy }] : []), ...YOL[i], { x: g.x0 - 180, y: g.cy }, { x: g.x0, y: g.cy }]; };
  const yolaUzak = (L, x, y) => { let m = 1e9; for (let i = 0; i + 1 < L.length; i++) { const a = L[i], b = L[i + 1], dx = b.x - a.x, dy = b.y - a.y, t = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1))); m = Math.min(m, Math.hypot(x - a.x - dx * t, y - a.y - dy * t)); } return m; };
  yolculukYasakKutu = function (x, y, w, h, d, z, oc, kademe) {
    if (!U.acik) return o_.yasak(x, y, w, h, d, z, oc);
    if (U.egik) {
      if (egikBolge(x + w / 2, y + h / 2) !== z.i) return true;
      for (const q of d.zones) { const g = q.gate; if (nehreYakin(q._gecitEgri, x, y, w, h, kademe === 3 ? 30 : 55)) return true; const pay = kademe === 3 ? 90 : 0; if (x < g.x1 + 200 - pay && x + w > g.x0 - 200 + pay && y < g.cy + 170 - pay && y + h > g.cy - 190 + pay) return true; }
      if (!(kademe >= 2) && !U.yuvaGenis && z.i > 1 && z.i < 7) { const v = y + h / 2, s = EGRI[z.i - 2], e = EGRI[z.i - 1]; if (Math.max(x - (s.merkez + s.offset(v) + s.yari(v)), e.merkez + e.offset(v) - e.yari(v) - x - w) < 160) return true; } // DGS4: iki sınırın yaklaştığı dar geçide nesne konmaz, yoksa bölgenin gerisine girilemez
      if (CANAKKALE && x < CANAKKALE.b + 130 && x + w > CANAKKALE.a - 130 && y < CANAKKALE.c + 130 && y + h > CANAKKALE.c - 150) return true;
      return kademe >= 2 ? false : yolaUzak(tamYol(z.i - 1), x + w / 2, y + h / 2) < (kademe ? 40 : 85) + Math.max(w, h) / 2;
    }
    for (const q of d.zones) {
      const g = q.gate;
      if (x < g.x1 + 75 && x + w > g.x0 - 75) return true; // nehir şeridi (kıvrım payıyla)
      if (x < g.x1 + 200 && x + w > g.x0 - 200 && y < g.cy + 170 && y + h > g.cy - 190) return true; // köprü ağzı
    }
    if (CANAKKALE && x < CANAKKALE.b + 130 && x + w > CANAKKALE.a - 130 && y < CANAKKALE.c + 130 && y + h > CANAKKALE.c - 150) return true;
    return yolaUzak(tamYol(z.i - 1), x + w / 2, y + h / 2) < 85 + Math.max(w, h) / 2;
  };

  // Yuva yola yakın olsun: ülke bugünkü haritadan yüksek, hayalet uzaktan gelmek zorunda kalıp oyunu yavaşlatmasın
  U.yuvaUygun = function (x, y, bolge) {
    if (U.egik && egikBolge(x, y) !== bolge) return false;
    if (bolge > 6) { const g = game._yolculukDuzen.zones[5].gate, m = { x: V.arenaMerkez, y: V.arenaY || H / 2 }; return Math.hypot(x - m.x, y - m.y) < 760 && !(U.egik && yolaUzak([{ x: g.x1, y: g.cy }, { x: g.x1 + 260, y: g.cy }, m], x, y) < 130); } // KAO1: son kapıdan boss alanına giden yol boş kalır
    const ys = U.yuvaGenis ? V.yuvaOzel : V.yuvaYasak; if (ys && ys(x, y, bolge)) return false; // geniş aramada süsün çevresindeki pay aranmaz (süsün kendisi yine engeldir)
    const u = yolaUzak(tamYol(bolge - 1), x, y); return u > 95 && u < (V.yuvaEn || 620) * (U.yuvaGenis ? 2 : 1);
  };
  // ---------- coğrafi süsler: [resim, boylam, enlem, genişlik] (taban ortası değil, resim merkezi) ----------
  const oranlar = { karadeniz: 376 / 471, toros: 361 / 481, agri: 364 / 475, erciyes: 273 / 484, uludag: 295 / 470, dogu: 252 / 483, tuz: 297 / 471, van: 323 / 482, aycicek: 322 / 464, cay: 347 / 473, pamuk: 342 / 482,
    himalaya: 322 / 454, mesa: 294 / 464, karst: 343 / 454, kilimanjaro: 237 / 485, kumul: 241 / 470, tepe: 262 / 474, cam: 402 / 446, yaprakli: 381 / 443, cengel: 385 / 464, vaha: 416 / 466, akasya: 366 / 474, palmiye: 409 / 468, bugday: 387 / 455, pirinc: 384 / 467, bag: 391 / 460, muz: 407 / 471, misir: 404 / 454, lavanta: 390 / 471, uzungol: 178 / 474, buzulgol: 298 / 446, sazlik: 275 / 474,
    "b-alp": 304 / 440, "b-yamac": 276 / 440, "b-kizil": 278 / 440, "b-orman": 300 / 440, "b-kum": 275 / 440, "b-volkan": 271 / 440, "b-eski": 283 / 440, "b-buz": 269 / 440, "b-kuru": 279 / 440 };
  for (const [b, h] of [[1, 243], [2, 241], [3, 187], [4, 248]]) for (let n = 1; n <= 12; n++) for (const s of "sct") oranlar[`${s}${b}-${n}`] = h / 360; // DGS3: tek sıradağ; dört biçim, 1 kar kaplı … 7 çıplak kaya … 12 ormanlı
  const SULAR = new Set(["tuz", "van", "uzungol", "buzulgol", "sazlik"]);
  let susler = [];

  // Üreteç kancası (yolculuk.js): dört sınır duvarından hemen sonra; sonraki bütün yerleşim bu engellerden kaçınır
  U.cografyaKur = function () {
    const kutu = (o, bicim) => Object.assign(o, { gecit: true, ulkeH: true, bicim, carpisma: bicim.map((q) => ({ ...q })), aile: "gol", pay: 0, derinlik: 0, yon: null, tohum: 1, tema: V.kod });
    for (const e of engel) game.waters.push(kutu({ x: e.x, y: e.y, w: e.w, h: e.h, deniz: true }, [{ t: "k", x: 0, y: 0, w: e.w, h: e.h, rr: 0 }]));
    susler = SUS.map(([k, lon, lat, w]) => ({ k, x: X(lon), y: Y(lat), w, h: w * oranlar[k] }));
    // Boğaz'ın güneyinde Ege'yi İç Anadolu'dan ayıran sıradağlar (birinci geçidin karadaki devamı)
    if (V.sirt && !V.evre) {
      const z = game._yolculukDuzen.zones[V.sirt.bolge - 1], egri = yolculukGecitEgri(z), sira = V.sirt.resim;
      let n = 0;
      for (let y = Y(V.sirt.lat0); y < Y(V.sirt.lat1); y += 84) { const w = 190; susler.push({ k: sira[n++ % sira.length], x: egri.merkez + egri.offset(y), y, w, h: w * oranlar[sira[(n - 1) % sira.length]], sirt: true }); }
    }
    if (V.evre) {
      let a = H, b = 0; const bak = (x, y) => { if (karada(x, y)) { a = Math.min(a, y); b = Math.max(b, y); } };
      for (const z of game._yolculukDuzen.zones) { const e = z._gecitEgri || yolculukGecitEgri(z); for (const q of V.dag[z.i - 1]) for (let y = Math.max(20, q.a); y < Math.min(H - 20, q.b); y += 20) bak(e.merkez + e.offset(y), y); }
      V.dagUc = [a, Math.max(b, a + 1)];
      for (const s of susler) if (/^(himalaya|toros)$/.test(s.k)) { s.k = evreAd(1, evreAt(s.y)); s.h = s.w * oranlar[s.k]; } // tek duran dağlar da bulunduğu enleme uyar
      if (V.sirt) dagDiz(game._yolculukDuzen.zones[V.sirt.bolge - 1], { a: Y(V.sirt.lat0) - 30, b: Y(V.sirt.lat1) });
    }
    for (const z of game._yolculukDuzen.zones) dagDiz(z);
    susler.sort((a, b) => a.y + a.h / 2 - b.y - b.h / 2);
    for (const s of susler) {
      const w = s.w * (V.evre && (s.dag || s.sirt) ? 0.74 : 0.86), h = s.h * 0.8, su = SULAR.has(s.k);
      const o = { x: s.x - w / 2, y: s.y - h / 2 + s.h * 0.04, w, h };
      const b = [{ t: "e", x: w / 2, y: h / 2, rx: w / 2, ry: h / 2 }];
      if (su) game.waters.push(kutu(o, b)); else game.walls.push(Object.assign(kutu(o, b), { donati: true, aile: "yama", sus: s.k })); // OLY1: sus = parçanın adı (orman mı)
    }
    for (const [anahtar, lon, lat] of YAPI) {
      const s = yapiKaydi(anahtar); if (!s || !GORSEL_LISTESI[s.resim]) continue;
      const b = yapiKutuBoyu(s);
      game.walls.push({ x: X(lon) - b.w / 2, y: Y(lat) - b.h / 2, w: b.w, h: b.h, tur: "obje1", anahtar });
    }
    game.kopruler = CANAKKALE ? [canakkaleKoprusu()] : []; for (const k of adaKopruleri()) game.kopruler.push(k); game._kopruSular = game.waters;
  };
  // DAG1: sınır çizgisi boyunca dağ ve sarp yamaç dizisi; kapının iki yanında kulelere dayanır
  const KAPI = { w: 249, h: 303, yol: 126, ust: 88, alt: 118, on: 62 }; // yol: resmin üstünden cy'ye uzaklık (yol ortası ayak çizgisinde, cy + 30)
  // DGS1–3 (Mahmut, 30 Aralık: "karlı dağ başlar, sonra yeşilliksiz, daha sonra yeşilliğe doğru iner… geçişler belli olmasın", "aralarında bir doğru düzgün bir geçiş olur"):
  // V.evre: kuzeyden güneye 1 (kar kaplı) … 12 (ormanlı) arasında duraklar. Komşu dağ hep bir önceki ya da sonraki evredendir, boyu da dalga dalga yükselip alçalır.
  // Evre sayısı: 1–12 serin ülke (s), 21–32 çöl: gri kaya → kızıl kaya → kum (c), 41–52 sıcak ülke: gri kaya → ot → tropik orman (t). 7, 21 ve 41 aynı çıplak gri kayadır, birinden ötekine geçilir.
  const evreAd = (b, n) => (n > 40 ? "t" + b + "-" + (n - 40) : n > 20 ? "c" + b + "-" + (n - 20) : "s" + b + "-" + n), GRI = new Set([7, 21, 41]);
  const evreParca = (E) => { const L = []; for (let i = 0; i + 1 < E.length; i++) if (!(GRI.has(E[i]) && GRI.has(E[i + 1]))) L.push([E[i], E[i + 1]]); return L; };
  const evreAt = (y) => { const L = evreParca(V.evre), f = Math.max(0, Math.min(1, (y - V.dagUc[0]) / (V.dagUc[1] - V.dagUc[0]))) * L.length, i = Math.min(L.length - 1, Math.floor(f)); return Math.round(L[i][0] + (L[i][1] - L[i][0]) * (f - i)); };
  function evreler(E) { const S = new Set(); for (const [a, c] of evreParca(E)) for (let n = Math.min(a, c); n <= Math.max(a, c); n++) for (const b of [1, 2, 3, 4]) S.add(evreAd(b, n)); return [...S]; }
  // Yanındaki sınıra (dere ya da öbür sıradağ) uzaklık: yaklaştığı yerde dağ küçülür, arada yürünecek yer kalır
  function komsuUzak(z, y) {
    const e0 = z._gecitEgri || yolculukGecitEgri(z), x = e0.merkez + e0.offset(y); let d = 1e6;
    for (const k of game._yolculukDuzen.zones) if (Math.abs(k.i - z.i) === 1) { const e = k._gecitEgri || yolculukGecitEgri(k); for (let v = -320; v <= 320; v += 40) d = Math.min(d, Math.hypot(e.merkez + e.offset(y + v) - x, v)); }
    return d;
  }
  function dagDiz(z, sirt) {
    const e = z._gecitEgri || yolculukGecitEgri(z), cy = sirt ? -1e6 : z.gate.cy, boy = V.dagBoy, G = !!V.evre;
    for (const q of sirt ? [sirt] : V.dag[z.i - 1]) {
      let n = z.i, ay = 82 * boy, ax = 112 * boy;
      const koy = (y, yon) => {
        let k, w; const y0 = yon ? cy + yon * 150 : y;
        if (G) { const b = [1, 3, 2, 4][n % 4]; k = evreAd(b, evreAt(y0)); w = (194 + 22 * Math.sin(y0 / 210 + z.i * 1.7)) * (b === 3 ? 1.06 : 1) * boy; w = Math.max(112 * boy, Math.min(w, (komsuUzak(z, y0) - 200) / 0.4)); ax = w * 0.5; } else { k = q.r[n % q.r.length]; w = (176 + (n * 37 % 5) * 9) * boy; }
        const h = w * oranlar[k], yy = yon ? cy + yon * ((yon < 0 ? KAPI.ust : KAPI.alt) + h / 2) : y, x = e.merkez + e.offset(yy);
        if (karada(x, yy) || karada(x, yy + 26) || karada(x, yy - 26)) susler.push(Object.assign({ k, x, y: yy, w, h, ters: G && (n >> 2) % 2 === 1 }, sirt ? { sirt: true } : { dag: z.i }));
        n++; if (G) ay = h * 0.54; return yy; // sıradağ: arkadakinin eteği öndekinin zirvesiyle örtülür
      };
      const yuru = (y, son, yon) => { let b = 0; for (; yon > 0 ? y < son : y > son; y += 4 * yon) { b += Math.hypot((e.offset(y + 4 * yon) - e.offset(y)) / ax, 4 / ay); if (b >= 1) { b = 0; koy(y); } } };
      if (cy > q.a && cy < q.b) { yuru(koy(0, -1), q.a, -1); yuru(koy(0, 1), q.b, 1); } else { koy(q.a + 30); yuru(q.a + 30, q.b, 1); }
    }
  }
  // Kapının kutusu (çizim ve kulelerin çarpışması); k: köprü kaydı
  U.kapiKutu = (k) => ({ x: (k.a + k.b) / 2 - 78, y: k.c - 90, w: 156, h: 250 });
  // acilis: 0 kapalı … 1 açık; on: yalnız öndeki kule (oyuncudan sonra)
  U.kapiCiz = function (ctx, i, acilis, on) {
    const z = game._yolculukDuzen && game._yolculukDuzen.zones[i]; if (!z) return false; const g = z.gate, K = { x: (g.x0 + g.x1 - KAPI.w) / 2, y: g.cy - KAPI.yol, w: KAPI.w, h: KAPI.h }, im = [1, 2, 3].map((n) => R["kapi-" + V.dagTas + "-" + n]); if (im.some((q) => !q)) return false;
    ctx.save(); const e0 = ctx.globalAlpha; if (on) { ctx.beginPath(); ctx.rect(K.x, g.cy + KAPI.on, K.w, K.h); ctx.clip(); }
    const v = Math.max(0, Math.min(1, acilis)) * 2, n = Math.min(1, Math.floor(v)), f = v - n;
    if (f < 1) { ctx.globalAlpha = e0 * Math.min(1, 2 * (1 - f)); ctx.drawImage(im[n], K.x, K.y, K.w, K.h); }
    if (f > 0) { ctx.globalAlpha = e0 * Math.min(1, 2 * f); ctx.drawImage(im[n + 1], K.x, K.y, K.w, K.h); }
    ctx.restore(); return true;
  };
  let bogazSu = null;
  function canakkaleKoprusu() {
    bogazSu = game.waters.find((o) => o.deniz && o.y <= CANAKKALE.c && o.y + o.h >= CANAKKALE.c && o.x < CANAKKALE.b && o.x + o.w > CANAKKALE.a) || game.waters[0];
    return { su: bogazSu, yatay: true, a: CANAKKALE.a, b: CANAKKALE.b, c: CANAKKALE.c, bolge: 1, sira: null };
  }
  // Adalar arası tahta köprüler: V.ada = [[boylam, enlem, dikey?]]; nokta boğazın içindedir, uçlar iki yandaki kıyıdan bulunur
  function adaKopruleri() {
    return (V.ada || []).map(([lon, lat, dikey], i) => {
      const x = X(lon), y = Y(lat), su = { x: x - 40, y: y - 40, w: 80, h: 80, deniz: true }, kr_ = (d) => (dikey ? karada(x, d) : karada(d, y)), m = dikey ? y : x;
      let a = m, b = m; while (!kr_(a) && m - a < 700) a -= 4; while (!kr_(b) && b - m < 700) b += 4;
      return { su, yatay: !dikey, a: a - 34, b: b + 34, c: dikey ? x : y, bolge: hangiBolge(x, y), sira: null, uhAda: i + 1 };
    });
  }
  U.kopruEkle = function () { if (CANAKKALE) game.kopruler.push(canakkaleKoprusu()); for (const k of adaKopruleri()) game.kopruler.push(k); };
  // Nehir yalnız karada çizilir. V.nehirLat[geçit]: [kuzey, güney] ya da birden çok kara için [[kuzey, güney], …]
  // AGZ1 (Mahmut, 27 Aralık: "Böyle hatalar olmasın"): nehrin denize ulaştığı yerde kumsal şeridi kesilir, nehir AGIZ px denize uzanıp dalgaya karışır.
  // q.agiz: kıyı parçası suyun önünde (kum ve köpük çizilmez); q.agizG: kıyı duvarını da örten geniş pay (kırpma ve karışma)
  const AGIZ = 34; let agizD = null, agizEksik = false;
  // DAG1: köprüsü dağda olan geçit (köprü yerine kapı çizilir); sıra 0'dan
  U.dagMi = (i) => { if (!U.acik || !V || i == null || !V.dag[i]) return false; const c = Y(KOPRU_LAT[i]); return V.dag[i].some((q) => c > q.a && c < q.b); };
  // SUD1: burada gerçekten su var mı. Ülke dışının tamamı (gri komşu ülkeler dahil) ve dağ sırasının altı çarpışmada "su" sayılır;
  // timsah ve kayık yalnız denizi, dereyi ve gölü kullanır.
  U.suMu = (x, y) => {
    if (!U.acik || !V) return true;
    if (!karada(x, y)) return !komsu.some((k) => { let ic = false; for (let i = 0, j = k.length - 1; i < k.length; j = i++) { const a = k[i], b = k[j]; if ((a.y > y) !== (b.y > y) && x < a.x + (y - a.y) * (b.x - a.x) / (b.y - a.y)) ic = !ic; } return ic; });
    const d = typeof game !== "undefined" && game && game._yolculukDuzen; if (!d) return false;
    return d.zones.some((z) => {
      const e = z._gecitEgri || yolculukGecitEgri(z), i = z.i - 1; if (Math.abs(x - e.merkez - e.offset(y)) > e.yari(y)) return false;
      return !V.dag[i].some((p) => y > p.a - 30 && y < p.b + 30) && !V.bir[i].some(([a, b]) => y > a && y < b);
    });
  };
  U.nehirsiz = (z) => V.dagTum[z.i - 1];
  function nehirAralik(z) {
    const D = V.dag[z.i - 1].concat(V.bir[z.i - 1].map(([a, b]) => ({ a: a < 60 ? 0 : a + 40, b: b > H - 60 ? H : b - 40 })));
    if (V.dagTum[z.i - 1]) return (z._uhKara = []);
    if (D.length && !(V.sirt && V.nehirLat && V.nehirLat[z.i])) { // dağ parçalarının arasında kalan nehir
      if (!z._uhKara) { let u = 0; z._uhKara = []; for (const q of D.slice().sort((a, b) => a.a - b.a)) { if (q.a - u > 60) z._uhKara.push([u, q.a - 20]); u = q.b + 20; } if (H - u > 60) z._uhKara.push([u, H]); }
      return z._uhKara;
    }
    if (U.egik && !V.nehirLat) return null;
    if (!z._uhKara) {
      const n = V.sirt && V.nehirLat && V.nehirLat[z.i]; if (!n) return null; // yalnız sıradağla örtülen nehir kısaltılır; ötekiler engel olduğu her karada görünür
      z._uhKara = (Array.isArray(n[0]) ? n : [n]).map((q) => [Y(q[0]) - 6, Y(q[1]) + 6]);
      if (V.nehirTabana && z.i >= V.nehirTabana) z._uhKara[z._uhKara.length - 1][1] = H;
    }
    return z._uhKara;
  }
  function agizKur() {
    const d = game._yolculukDuzen; if (!d || agizD === d || !d.zones.every((z) => z._gecitEgri)) return; agizD = d; // nehirlerin hepsi kurulmadan hesaplanmaz
    for (const q of kiyi) q.agiz = q.agizG = 0;
    for (const z of d.zones) {
      const e = z._gecitEgri; z._uhAgiz = null; z._uhAgizM = null; if (!e) continue;
      const ar = nehirAralik(z), kirp = new YerelYol(), L = []; let var_ = false;
      for (const k of kara) cizYol(kirp, k);
      for (const q of kiyi) {
        if (ar && !ar.some(([a, b]) => q.y > a - 160 && q.y < b + 160)) continue;
        const u = Math.abs(q.x - e.merkez - e.offset(q.y)), y = e.yari(q.y); if (u > y + 150) continue;
        // eğik nehirde x farkı büyük görünür: gerçek uzaklık yerel eğime göre küçültülür
        const m = (e.offset(q.y + 8) - e.offset(q.y - 8)) / 16, k = 1 / Math.hypot(1, m), v = u * k, h = y * k;
        if (v < h - 3) { q.agiz = 1; var_ = true; }
        if (v < h + 90) { L.push(q); if (v < h + 60 && [10, 22, 34].every((r) => !karada(q.x + Math.sin(q.aci) * r, q.y - Math.cos(q.aci) * r))) q.agizG = 1; }
      }
      if (var_) {
        z._uhAgiz = L;
        for (const q of L) agizDort(kirp, q, -14, AGIZ);
      }
      z._uhKirp = kirp;
      // Nehrin iki duvarıyla birlikte bandı: denize karışma yalnız bunun içinde boyanır, yandaki kumsala taşmaz
      const bant = z._uhBant = new YerelYol(), kn = (y) => (e.yari(y) + 13 * Math.hypot(1, (e.offset(y + 8) - e.offset(y - 8)) / 16));
      for (let y = 0; y <= H; y += 8) bant[y ? "lineTo" : "moveTo"](e.merkez + e.offset(y) - kn(y), y);
      for (let y = Math.floor(H / 8) * 8; y >= 0; y -= 8) bant.lineTo(e.merkez + e.offset(y) + kn(y), y);
      bant.closePath();
    }
    if (agizEksik) { agizEksik = false; if (window.zeminKatmaniSil) window.zeminKatmaniSil(); } // ağızlar belli olmadan boyanan zemin yenilenir
  }
  // Kıyı parçasının denize doğru [a, b] px arasındaki dörtgeni (kara ile aynı dönüş yönünde: birleşim delinmez)
  function agizDort(yol, q, a, b) {
    const c = Math.cos(q.aci), s = Math.sin(q.aci), l = q.L / 2 + 1 + q.ek / 2, nx = s, ny = -c; // kara sağda: deniz sol yanda
    yol.moveTo(q.x - c * l + nx * b, q.y - s * l + ny * b); yol.lineTo(q.x + c * l + nx * b, q.y + s * l + ny * b);
    yol.lineTo(q.x + c * l + nx * a, q.y + s * l + ny * a); yol.lineTo(q.x - c * l + nx * a, q.y - s * l + ny * a); yol.closePath();
  }
  // UCK1 (Mahmut, 28 Aralık: "Tuhaf paradoks durumlar var. Çelişkili görüntüler var."): dağa varan ya da başka dereye katılan nehir düz yatay
  // çizgiyle kesiliyordu. Artık uç akışa diktir: dağa varan nehir dağın ortasına dek sürer ve dağ üstüne yeniden çizilir (yamaçtan doğar),
  // dereye katılan nehrin ağzında iki derenin kıyı şeridi ve kıyı gölgesi kesilir (tek su).
  const egimY = (e, y) => (e.offset(y + 8) - e.offset(y - 8)) / 16;
  function nehirBandi(e, y0, y1, pay) { // [y0, y1] arasında eksene dik genişlikte bant
    const sol = [], sag = [], n = Math.max(2, Math.ceil(Math.abs(y1 - y0) / 6));
    for (let i = 0; i <= n; i++) { const y = y0 + (y1 - y0) * i / n, m = egimY(e, y), h = Math.hypot(1, m), r = e.yari(y) / h + pay, x = e.merkez + e.offset(y); sol.push([x - r / h, y + r * m / h]); sag.push([x + r / h, y - r * m / h]); }
    const p = new YerelYol(); sol.concat(sag.reverse()).forEach(([x, y], i) => p[i ? "lineTo" : "moveTo"](x, y)); p.closePath(); return p;
  }
  let ucD = null;
  function ucKur() {
    const d = game._yolculukDuzen; if (!d || ucD === d || !U.egik || !d.zones.every((z) => z._gecitEgri)) return; ucD = d;
    const D = susler.filter((s) => s.dag);
    for (const z of d.zones) { z._uhUst = []; z._uhDis = []; z._uhBant2 = null; }
    for (const z of d.zones) {
      const e = z._gecitEgri, ar = nehirAralik(z); if (!ar) continue; const bant = z._uhBant2 = new YerelYol();
      const yuru = (y0, yon, enCok, bak) => { let yol = 0, y = y0; while (yol < enCok && y > 0 && y < H) { if (bak(e.merkez + e.offset(y), y)) return y; yol += 2 * Math.hypot(1, egimY(e, y)); y += 2 * yon; } return null; };
      const uc = (y0, yon) => {
        if (y0 <= 0 || y0 >= H) return y0;
        let en = 0.8, yer = null; // en yakın dağın ortası
        yuru(y0 - yon * 40, yon, 330, (x, y) => { for (const s of D) { const u = Math.hypot((x - s.x) / s.w, (y - s.y) / s.h) * 2; if (u < en - 0.02) { en = u; yer = y; } } return en < 0.25; });
        if (yer != null) { // nehir dağ sırasının altından çıkana dek geri gidilir; L: yol boyunca değen dağlar
          let geri = yer, bos = 0; const L = new Set(); yuru(yer, -yon, 1500, (x, y) => { let var_ = false; for (const s of D) if (Math.abs(x - s.x) < s.w * 0.5 + 75 && Math.abs(y - s.y) < s.h * 0.5 + 75) { L.add(s); var_ = true; } geri = y; bos = var_ ? 0 : bos + 1; return bos > 12; });
          const Lx = susler.filter((s) => L.has(s)), k4 = [Math.min(...Lx.map((s) => s.x - s.w)), Math.min(...Lx.map((s) => s.y - s.h)), Math.max(...Lx.map((s) => s.x + s.w)), Math.max(...Lx.map((s) => s.y + s.h))];
          z._uhUst.push({ L: Lx, k: k4, yol: nehirBandi(e, geri, yer + yon * 14 / Math.hypot(1, egimY(e, yer)), 30) }); return yer; }
        for (const o of d.zones) { // başka dereye katılma: ötekinin kıyısından biraz içeride biter
          const f = o._gecitEgri, oa = o !== z && !U.nehirsiz(o) && (nehirAralik(o) || [[0, H]]); if (!oa) continue;
          const y = yuru(y0 - yon * 90, yon, 420, (x, v) => { const h = Math.hypot(1, egimY(f, v)); return oa.some(([a, b]) => v > a - 10 && v < b + 10) && Math.abs(x - f.merkez - f.offset(v)) / h < f.yari(v) / h - 20; });
          if (y == null) continue;
          const git = (g, v, yn) => { let q = v, t = 0; while (t < 260 && q > 0 && q < H) { t += 4 * Math.hypot(1, egimY(g, q)); q += 4 * yn; } return q; };
          const cev = (p) => { const r = new YerelYol(); r.rect(-500, -500, W + 1000, H + 1000); r.addPath(p); return r; };
          z._uhDis.push(cev(nehirBandi(f, git(f, y, -1), git(f, y, 1), -1))); o._uhDis.push(cev(nehirBandi(e, git(e, y, -yon), y, -1))); return y;
        }
        const kb = yuru(y0, yon, 200, (x, y) => !karada(x, y) && !karada(x - 40, y) && !karada(x + 40, y)); if (kb != null) return kb; // ülke kenarından girer
        (z._uhAcik || (z._uhAcik = [])).push([Math.round(e.merkez + e.offset(y0)), Math.round(y0)]); return y0; // yanında ne dağ ne dere var (sınama listeler)
      };
      for (const [a, b] of ar) { const ya = uc(a, -1), yb = uc(b, 1); if (yb - ya > 20) bant.addPath(nehirBandi(e, ya, yb, 30)); }
    }
  }
  U.nehirUcu = function (ctx, z) { ucKur(); if (z._uhBant2) ctx.clip(z._uhBant2.al()); };
  U.kolAgzi = function (ctx, z) { if (z._uhDis) for (const p of z._uhDis) ctx.clip(p.al(), "evenodd"); };
  // Nehirlerden sonra: nehrin vardığı dağ, nehrin bandı içinde yeniden çizilir
  U.nehirUstDag = function (ctx) {
    const d = game._yolculukDuzen, c = game.camera; if (!U.acik || !d || !U.resimHazir || ucD !== d) return;
    for (const z of d.zones) for (const q of z._uhUst || []) {
      if (q.k[2] < c.x || q.k[0] > c.x + game.W || q.k[3] < c.y || q.k[1] > c.y + game.H) continue;
      ctx.save(); ctx.clip(q.yol.al());
      for (const s of q.L) { const im = R[s.k]; if (im && s.x + s.w > c.x && s.x - s.w < c.x + game.W && s.y + s.h > c.y && s.y - s.h < c.y + game.H) susCiz(ctx, im, s); }
      ctx.restore();
    }
  };
  U.nehirKirp = function (ctx, z) {
    agizKur(); const g = z.gate, ar = nehirAralik(z);
    if (ar && !U.egik) { ctx.beginPath(); for (const [a, b] of ar) ctx.rect(g.x0 - 140, a - 60, g.x1 - g.x0 + 280, b - a + 120); ctx.clip(); }
    if (z._uhKirp) ctx.clip(z._uhKirp.al());
  };
  // DSU2 (Mahmut, 27 Aralık: "Dere kenarlarında çeşitli donatılar olsun, sazlık, kayalık, şelaleler", "Güzel animasyonlu"): nehrin iki kıyısı boyunca
  // hareketli süsler. Yalnız görüntü: çarpışma yok, yeri bölüm/ülke/bölge tohumundan gelir. Kapıdan 170 px, deniz ağzından, yapı ve engelden uzak durur.
  // [tür, genişlik, ağırlık, salınım]; k: gorsel.js resmi (dere-sus-N) ya da bu dosyanın R resmi
  const DSUS = [["d-sazlik", 112, 20, 1], ["dere-sus-1", 58, 14, 1], ["d-iris", 74, 12, 1], ["dere-sus-6", 52, 10, 1], ["d-kaya", 104, 11, 0], ["dere-sus-3", 54, 7, 0], ["d-tas", 88, 7, 0], ["d-sogut", 128, 7, 1.4], ["d-kutuk", 78, 6, 0.3]];
  U.dereSus = function (z, e, bolum, ulke) {
    agizKur(); const out = [], g = z.gate, ar = nehirAralik(z), rnd = (n) => yolculukRastgele(bolum, ulke, z.i, n), top = DSUS.reduce((a, q) => a + q[2], 0);
    const engelli = (x, y, r) => game.walls.some((o) => x + r > o.x && x - r < o.x + o.w && y + r > o.y && y - r < o.y + o.h) || (game.yuvalar || []).some((o) => Math.hypot(o.x - x, o.y - y) < r + 100) || (game._yolculukDonatilar || []).some((o) => Math.abs(o.x - x) < r + o.w / 2 && y + r > o.y - o.h && y - r < o.y + 6) || (typeof _mag !== "undefined" && _mag && _mag.agiz && Math.hypot(_mag.agiz.x - x, _mag.agiz.y - y) < r + 150) || (game.kopruler || []).some((b) => b.uhAda && Math.hypot((b.yatay ? (b.a + b.b) / 2 : b.c) - x, (b.yatay ? b.c : (b.a + b.b) / 2) - y) < 200);
    const egimi = (y) => (e.offset(y + 8) - e.offset(y - 8)) / 16, suda = (px, py, pay) => Math.abs(px - e.merkez - e.offset(py)) < e.yari(py) + pay * Math.hypot(1, egimi(py));
    const bosMu = (x, y, r) => [[0, 0], [-1, 0], [1, 0], [0, 1], [0, -1]].every(([a, b]) => karada(x + a * (r + 34), y + b * (r + 34))) && !engelli(x, y, r);
    // Önce şelaleler: nehir başına en çok 3, havuzu suda, tepesi karada olan yerler; aralarında en az 480 px
    const aday = [];
    for (let y = 90; y < H - 90; y += 36) for (const yan of [-1, 1]) {
      const w = 138, x = e.merkez + e.offset(y) + yan * (e.yari(y) + w * 0.12), dib = w * 0.27; let en = 0;
      if ((ar && !ar.some(([a, b]) => y > a + 60 && y < b - 60)) || Math.hypot(x - (g.x0 + g.x1) / 2, y - g.cy) < 230) continue;
      for (const [dx, dy] of [[0, 0], [yan * 16, 0], [0, -14], [0, -28], [yan * 10, -20]]) {
        const X_ = x + dx, Y_ = y + dy, s = [-0.3, 0, 0.3].filter((u) => suda(X_ + u * w, Y_ + dib, -2)).length;
        if (!suda(X_, Y_ + dib, -2) || s < 2 || suda(X_, Y_ - dib * 0.4, 8) || suda(X_ - w * 0.28, Y_ - dib, 0) || suda(X_ + w * 0.28, Y_ - dib, 0) || s <= en) continue;
        en = s; aday.push({ x: X_, y: Y_, p: s + rnd(5000 + aday.length) });
      }
    }
    aday.sort((a, b) => b.p - a.p); let sSay = 0;
    for (const q of aday) { if (sSay >= 3) break; if (out.some((s) => Math.hypot(s.x - q.x, s.y - q.y) < 480) || !bosMu(q.x, q.y, 50)) continue; out.push({ kind: "d-selale", x: q.x, y: q.y, size: 126 + rnd(5900 + sSay) * 24, sal: 0, faz: rnd(5910 + sSay) * 6.283, ters: rnd(5920 + sSay++) < 0.5 }); }
    let no = 0;
    for (const yan of [-1, 1]) {
      let y = 40 + rnd(2000 + yan) * 60;
      while (y < H - 40) {
        const m = (e.offset(y + 8) - e.offset(y - 8)) / 16, hz = Math.hypot(1, m), n = 2100 + no++ * 5, adim = 46 + rnd(n) * 74; // kıyı boyunca 46-120 px
        y += adim / hz;
        const c = e.merkez + e.offset(y), kx = c + yan * e.yari(y);
        if (ar && !ar.some(([a, b]) => y > a + 40 && y < b - 40)) continue;
        if (Math.hypot(kx - (g.x0 + g.x1) / 2, y - g.cy) < 170) continue;
        let p = rnd(n + 1) * top, q = DSUS[0]; for (const t of DSUS) { if ((p -= t[2]) < 0) { q = t; break; } }
        const w = q[1] * (0.82 + rnd(n + 2) * 0.36), ust = yan * m > 0.25, uz = (ust ? 0.52 : 0.38) * w + 3 + rnd(n + 3) * 12; // üst kıyıda resim aşağı doğru uzar: daha geriden
        // kıyının dış normali: eğik nehirde süs suyun üstüne binmesin
        let x = kx + yan * uz / hz, y2 = y - yan * uz * m / hz; const r = w * 0.36, dib = w * 0.38;
        for (let d = 0; d < 5 && [-0.3, 0, 0.3].some((u) => suda(x + u * w, y2 + dib, 6)); d++) { x += yan * 14 / hz; y2 -= yan * 14 * m / hz; } if (suda(x, y2 + dib, 0) && ust) continue;
        if (!bosMu(x, y2, r) || out.some((s) => Math.hypot(s.x - x, s.y - y2) < (s.size + w) * 0.4)) continue;
        out.push({ kind: q[0], x, y: y2, size: w, sal: q[3], faz: rnd(n + 4) * 6.283, ters: rnd(n + 3) < 0.5 });
      }
    }
    // su içi: nilüfer ve yosunlu kaya
    for (let y = 120, i = 0; y < H - 60; i++) {
      const m = (e.offset(y + 8) - e.offset(y - 8)) / 16, n = 3600 + i * 4; y += (150 + rnd(n) * 260) / Math.hypot(1, m);
      const yan = rnd(n + 1) < 0.5 ? -1 : 1, x = e.merkez + e.offset(y) + yan * e.yari(y) * 0.55;
      if ((ar && !ar.some(([a, b]) => y > a + 40 && y < b - 40)) || Math.hypot(x - (g.x0 + g.x1) / 2, y - g.cy) < 150 || !karada(x - 60, y) || !karada(x + 60, y)) continue;
      out.push({ kind: rnd(n + 2) < 0.62 ? 2 : 4, x, y, size: 34 + rnd(n + 3) * 20, sal: 0, faz: rnd(n) * 6.283 });
    }
    return out.sort((a, b) => a.y - b.y);
  };
  U.dereSusCiz = function (ctx, s, az) {
    const t = az ? 0 : an(), su = s.kind === 2 || s.kind === 4, Yv = game.yuvalar || [], M = typeof _mag !== "undefined" && _mag && _mag.agizlar && _mag.agizlar.length ? _mag.agizlar : null;
    if (s.yn !== Yv.length + (M ? 1000 : 0)) { s.yn = Yv.length + (M ? 1000 : 0); s.gizli = !su && (Yv.some((o) => Math.hypot(o.x - s.x, o.y - s.y) < s.size * 0.36 + 100) || !!(M && M.some((m) => Math.hypot(m.x - s.x, m.y - s.y) < s.size * 0.36 + 150))); } // yuvalar ve mağara sonradan kurulur
    if (s.gizli) return;
    if (s.kind === "d-selale") { // dört kare, yumuşak geçişle akar
      const v = (t * 7 + s.faz * 3) % 4, a = Math.floor(v), f = v - a, A = R["d-selale-" + (a + 1)], B = R["d-selale-" + ((a + 1) % 4 + 1)]; if (!A || !B) return;
      const h = s.size * A.naturalHeight / A.naturalWidth; ctx.save(); ctx.translate(s.x, s.y); if (s.ters) ctx.scale(-1, 1);
      ctx.drawImage(A, -s.size / 2, -h / 2, s.size, h); ctx.globalAlpha = f; ctx.drawImage(B, -s.size / 2, -h / 2, s.size, h); ctx.restore(); return;
    }
    const im = su ? gorsel("dere-sus-" + s.kind) : s.kind[0] === "d" && s.kind[1] === "-" ? R[s.kind] : gorsel(s.kind); if (!im || !im.naturalWidth) return;
    const h = s.size * im.naturalHeight / im.naturalWidth; ctx.save();
    if (su) { ctx.translate(s.x + Math.sin(t * 0.8 + s.faz) * 3, s.y + Math.sin(t * 1.5 + s.faz) * 2); ctx.rotate(Math.sin(t * 0.9 + s.faz) * (s.kind === 2 ? 0.09 : 0.02)); ctx.drawImage(im, -s.size / 2, -h / 2, s.size, h); }
    else { // taban sabit, tepe rüzgârda eğilir; kayalıkta yalnız hafif soluma
      const r = Math.sin(t * 1.3 + s.faz + s.x * 0.006) * 0.075 + Math.sin(t * 2.9 + s.faz * 2) * 0.025, b = 1 + Math.sin(t * 1.7 + s.faz) * (s.sal ? 0.012 : 0.008);
      ctx.translate(s.x, s.y + h * 0.45); ctx.transform(s.ters ? -1 : 1, 0, -r * s.sal, b, 0, 0); ctx.drawImage(im, -s.size / 2, -h * 0.95, s.size, h);
    }
    ctx.restore();
  };
  // Nehrin denize uzanan ucu basamak basamak deniz dokusuna karışır (kırpma: nehrin kendi biçimi)
  // TLF1: eskiden her karede 6 kat × (iki bütün-harita kırpması + 5 deniz resmi) çiziliyordu; ekran kartının en ağır işi buydu. Geçişin
  // saydamlığı bir kez maskeye pişer (ağız başına bir tuval), her karede deniz bir kez boyanıp maskeyle kesilir ve tek resim basılır.
  const AGIZ_KAT = [[2, 0.16], [8, 0.2], [14, 0.26], [20, 0.36], [26, 0.55], [31, 0.8]];
  function agizMaskeleri(z) {
    const kume = []; // birbirine yakın ağız parçaları tek maskede
    for (const q of z._uhAgiz) {
      if (!q.agizG) continue;
      const r = q.L / 2 + q.ek / 2 + AGIZ + 6, k = [q.x - r, q.y - r, q.x + r, q.y + r];
      const L = [q]; let kut = k;
      for (let i = kume.length - 1; i >= 0; i--) { const o = kume[i]; if (kut[0] < o.k[2] && kut[2] > o.k[0] && kut[1] < o.k[3] && kut[3] > o.k[1]) { L.push(...o.L); kut = [Math.min(kut[0], o.k[0]), Math.min(kut[1], o.k[1]), Math.max(kut[2], o.k[2]), Math.max(kut[3], o.k[3])]; kume.splice(i, 1); } }
      kume.push({ L, k: kut, c: null });
    }
    for (const o of kume) o.k = [Math.floor(o.k[0]), Math.floor(o.k[1]), Math.ceil(o.k[2]), Math.ceil(o.k[3])];
    return kume;
  }
  function agizMaskesi(z, o) {
    const c = o.c = document.createElement("canvas"); c.width = o.k[2] - o.k[0]; c.height = o.k[3] - o.k[1];
    const g = c.getContext("2d"); g.translate(-o.k[0], -o.k[1]); g.beginPath(); for (const a of z._uhBant.alt) a.forEach((p, i) => g[i ? "lineTo" : "moveTo"](p[0], p[1])); g.clip();
    for (const [a, s] of AGIZ_KAT) { const yol = new Path2D(); for (const q of o.L) agizDort(yol, q, a, AGIZ + 3); g.fillStyle = `rgba(0,0,0,${1 - (1 - s) * (1 - 0.38 * s)})`; g.fill(yol); }
    return c;
  }
  // Yükleme karelerinde çağrı başına bir maske (yolculukGecitOnHazirla): nehir ağzı ekrana ilk girdiğinde tuval kurulmaz. true: iş yapıldı
  U.agizOnHazirla = function (z) {
    if (!U.acik) return false; agizKur(); if (!z._uhAgiz || !z._uhBant) return false;
    for (const o of z._uhAgizM || (z._uhAgizM = agizMaskeleri(z))) if (!o.c) { agizMaskesi(z, o); return true; }
    return false;
  };
  let agizT = null;
  U.nehirAgzi = function (ctx, z) {
    if (!z._uhAgiz || !R.deniz) return;
    const c = game.camera, M = z._uhAgizM || (z._uhAgizM = agizMaskeleri(z)), m = ctx.getTransform();
    for (const o of M) {
      const x0 = Math.max(o.k[0], c.x - 12), y0 = Math.max(o.k[1], c.y - 12), x1 = Math.min(o.k[2], c.x + game.W + 12), y1 = Math.min(o.k[3], c.y + game.H + 12);
      if (x1 <= x0 || y1 <= y0) continue;
      const mk = o.c || agizMaskesi(z, o), ex = Math.floor(x0 * m.a + m.e), ey = Math.floor(y0 * m.d + m.f), w = Math.ceil(x1 * m.a + m.e) - ex, h = Math.ceil(y1 * m.d + m.f) - ey;
      if (!agizT) agizT = document.createElement("canvas");
      if (agizT.width < w || agizT.height < h) { agizT.width = Math.max(agizT.width, w); agizT.height = Math.max(agizT.height, h); }
      const g = agizT.getContext("2d"); g.setTransform(m.a, 0, 0, m.d, m.e - ex, m.f - ey);
      g.globalCompositeOperation = "source-over"; if (!denizDesenli(g, x0 - 2, y0 - 2, x1 + 2, y1 + 2)) denizDoku(g, x0 - 2, y0 - 2, x1 + 2, y1 + 2, 1);
      g.globalCompositeOperation = "destination-in"; g.drawImage(mk, o.k[0], o.k[1]); g.globalCompositeOperation = "source-over"; g.globalAlpha = 1;
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(agizT, 0, 0, w, h, ex, ey, w, h); ctx.restore();
    }
  };
  window.zeminKatmaniKurAdim = function* () {
    if (U.acik && game._yolculukDuzen) game._yolculukDuzen.zones.forEach((z, i) => { z._sablonYol = YOL[i]; });
    yield* o_.zeminKur();
    if (U.acik && game._zeminKatmani) game._zeminKatmani.lekeler = [];
  };
  window.zeminKatmaniKur = function () { const g = window.zeminKatmaniKurAdim(); while (!g.next().done); };

  // Yön oku: ülkede yol dolandığı için geçide düz çizgiyle değil, yolun sıradaki dönüşüne bakar (yoksa Marmara'nın üstünü gösterir)
  const o_ok = typeof yon1GecitHedefi === "function" ? yon1GecitHedefi : null;
  if (o_ok) yon1GecitHedefi = function (y, px) {
    if (!o_ok(y, px)) return false;
    if (!U.acik) return true;
    const py = game.player.y, L = tamYol(hangiBolge(px, py) - 1); let en = 0, m = 1e9;
    for (let i = 0; i + 1 < L.length; i++) { const u = yolaUzak([L[i], L[i + 1]], px, py); if (u < m) { m = u; en = i; } }
    let j = en + 1; while (j + 1 < L.length && Math.hypot(L[j].x - px, L[j].y - py) < 220) j++;
    y.hx = L[j].x; y.hy = L[j].y; return true;
  };

  // ---------- resimler (yalnız ülke haritası açıkken iner) ----------
  const R = {}, DERE = ["d-sazlik", "d-kaya", "d-iris", "d-sogut", "d-tas", "d-kutuk", "d-selale-1", "d-selale-2", "d-selale-3", "d-selale-4"], ORTAK = [...DERE, "deniz", "kiyi", "kopuk", "z-komsu", "marti", "bulut", "yunus"]; U.resimHazir = false;
  function resimleriIste() {
    const S = new Set([...ORTAK, V.taban, ...BOLGE.map((b) => b[0]), ...SUS.map((q) => q[0]), ...(V.sirt ? (V.evre ? evreler(V.evre) : V.sirt.resim) : []), ...V.dag.flat().flatMap((q) => q.r), ...(V.dag.flat().length ? [1, 2, 3].map((n) => `kapi-${V.dagTas}-${n}`) : []), ...GEMI.map((g) => g[0])]); if (BALON.length) S.add("balon");
    const ad = [...S].filter((k) => !R[k]), kod = V.kod; if (!ad.length) { U.resimHazir = true; return; }
    U.resimHazir = false; let kalan = ad.length;
    for (const k of ad) { const im = new Image(); im.onload = im.onerror = () => { if (im.naturalWidth) { R[k] = im; oranlar[k] = oranlar[k] || im.naturalHeight / im.naturalWidth; } if (!--kalan && V.kod === kod) { U.resimHazir = true; if (window.zeminKatmaniSil) window.zeminKatmaniSil(); buyukHarita = null; } }; im.src = "gorsel/uh-" + k + ".webp"; }
  }

  // ---------- zemin: bölgelerin yumuşak geçişli dokuları ----------
  let maskeler = null;
  function maskeKur() {
    const B = 16, mw = Math.ceil(W / B), mh = Math.ceil(H / B); maskeler = {};
    for (const [k, f] of BOLGE) {
      const c = document.createElement("canvas"); c.width = mw; c.height = mh; const x = c.getContext("2d"), im = x.createImageData(mw, mh);
      for (let j = 0; j < mh; j++) for (let i = 0; i < mw; i++) {
        const wx = i * B, wy = j * B, l = LON0 + wx / KX + 0.18 * 303 / KX * Math.sin(wy / 97 + wx / 210) + 0.08 * 303 / KX * Math.sin(wy / 41), e = LAT0 - wy / KY + 0.14 * 390 / KY * Math.sin(wx / 113 + wy / 180) + 0.06 * 390 / KY * Math.sin(wx / 47);
        im.data[(j * mw + i) * 4 + 3] = 255 * f(l, e);
      }
      x.putImageData(im, 0, 0); maskeler[k] = { c, f };
    }
    kabaKur(B, mw, mh);
  }
  // TTR1: bütün ülkenin 1/16 küçük, düz renkli resmi (her zemin kendi resminin ortalama rengiyle). Yavaş cihazda parça yetişmezse o
  // kare için bu çizilir; eskiden bir ekran boyu kara deniz gibi görünüyor, ırmak ve sazlar denizin üstünde kalıyordu.
  let kaba = null;
  function kabaKur(B, mw, mh) {
    const yeni = () => { const c = document.createElement("canvas"); c.width = mw; c.height = mh; return c; };
    const renk = (k) => { // resmi adım adım 1 piksele küçültür (tek adımda küçültme noktaları atlar)
      let im = R[k]; if (!im) return null;
      for (const n of [64, 8, 1]) { const c = document.createElement("canvas"); c.width = c.height = n; const g = c.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(im, 0, 0, n, n); im = c; }
      return im;
    };
    const boya = (g, yol, k, maske) => {
      const r = renk(k); if (!r) return;
      const c = yeni(), x = c.getContext("2d");
      if (maske) { x.drawImage(maske, 0, 0); x.globalCompositeOperation = "source-in"; }
      x.drawImage(r, 0, 0, mw, mh);
      g.save(); g.scale(1 / B, 1 / B); g.beginPath(); for (const q of yol) cizYol(g, q); g.clip(); g.scale(B, B); g.drawImage(c, 0, 0); g.restore();
    };
    kaba = yeni(); const g = kaba.getContext("2d");
    boya(g, komsu, "z-komsu"); boya(g, kara, V.taban);
    for (const [k] of BOLGE) boya(g, kara, k, maskeler[k].c);
  }
  U.kabaCiz = function (ctx, x, y, boy) {
    if (!U.acik || !maskeler || !kaba) return false;
    const x0 = Math.max(0, x), y0 = Math.max(0, y), x1 = Math.min(kaba.width * 16, x + boy), y1 = Math.min(kaba.height * 16, y + boy);
    if (x1 <= x0 || y1 <= y0) return false;
    ctx.drawImage(kaba, x0 / 16, y0 / 16, (x1 - x0) / 16, (y1 - y0) / 16, x0, y0, x1 - x0, y1 - y0);
    return true;
  };
  const cizYol = (c, q) => { q.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y))); c.closePath(); };
  function doku(c, k, x, y, w, h) { const im = R[k], b = 640; if (!im) return; for (let j = Math.floor(y / b); j * b < y + h; j++) for (let i = Math.floor(x / b); i * b < x + w; i++) c.drawImage(im, i * b, j * b, b + 0.5, b + 0.5); }
  function seritler(c, im, kal, dis, x0, y0, x1, y1, alfa) {
    if (!im) return; // kıyı resmi inmediyse (kötü bağlantı) kıyı şeritsiz çizilir
    const s = kal / im.naturalHeight, iw = im.naturalWidth;
    for (const q of kiyi) {
      if (q.agiz || q.x < x0 - 60 || q.x > x1 + 60 || q.y < y0 - 60 || q.y > y1 + 60) continue;
      c.save(); c.translate(q.x, q.y); c.rotate(q.aci + Math.PI); if (alfa) c.globalAlpha = alfa(q);
      const L = q.L + 1.6 + q.ek, sw = L / s, sx = (iw - ((((q.u + q.L + q.ek / 2) / s) % iw) + iw) % iw) % iw;
      if (sx + sw <= iw) c.drawImage(im, sx, 0, sw, im.naturalHeight, -L / 2, -dis, L, kal);
      else { const a = iw - sx; c.drawImage(im, sx, 0, a, im.naturalHeight, -L / 2, -dis, a * s, kal); c.drawImage(im, 0, 0, sw - a, im.naturalHeight, -L / 2 + a * s, -dis, (sw - a) * s, kal); }
      c.restore();
    }
  }
  // MGY1: (x, y)'deki zemin dokusunun adı (maskeKur ile aynı dalgalı sınır) ve yanında yanardağ/dağ süsü var mı (mağara türü)
  U.zeminTuru = function (x, y) {
    if (!V) return null;
    const l = LON0 + x / KX + 0.18 * 303 / KX * Math.sin(y / 97 + x / 210) + 0.08 * 303 / KX * Math.sin(y / 41), e = LAT0 - y / KY + 0.14 * 390 / KY * Math.sin(x / 113 + y / 180) + 0.06 * 390 / KY * Math.sin(x / 47);
    let ad = V.taban; for (const [k, f] of BOLGE) if (f(l, e) >= 0.5) ad = k;
    const yakin = (s, d) => Math.hypot(Math.max(Math.abs(s.x - x) - s.w / 2, 0), Math.max(Math.abs(s.y - y) - s.h / 2, 0)) < d;
    return { ad: ad.replace(/^z-/, ""), volkan: susler.some((s) => /volkan/.test(s.k) && yakin(s, 420)), dag: susler.some((s) => /^(b-(?!volkan)|karadeniz|toros|agri|erciyes|uludag|dogu|himalaya|mesa|karst|kilimanjaro|tepe)/.test(s.k) && yakin(s, 150)) };
  };
  // Bir kare parçanın karasını boyar; deniz saydam kalır (altında canlı deniz çizilir)
  U.parcaZemin = function* (c, ox, oy, B, yBoy) {
    const BY = yBoy || B;
    if (!U.resimHazir) return;
    if (!maskeler) maskeKur(); agizKur(); if (agizD !== game._yolculukDuzen) agizEksik = true;
    c.save(); c.beginPath(); for (const k of komsu) cizYol(c, k); c.clip(); doku(c, "z-komsu", ox, oy, B, BY); c.restore();
    yield;
    c.save(); c.beginPath(); for (const k of kara) cizYol(c, k); c.clip(); doku(c, V.taban, ox, oy, B, BY);
    const m = c.getTransform();
    for (const [k, f] of BOLGE) {
      let var_ = false;
      for (let j = 0; j <= 4 && !var_; j++) for (let i = 0; i <= 4 && !var_; i++) { const l = LON0 + (ox + B * i / 4) / KX, e = LAT0 - (oy + BY * j / 4) / KY; var_ = f(l, e) > 0 || f(l + 79 / KX, e) > 0 || f(l - 79 / KX, e) > 0 || f(l, e + 78 / KY) > 0 || f(l, e - 78 / KY) > 0; }
      if (!var_) continue;
      const t = document.createElement("canvas"); t.width = c.canvas.width; t.height = c.canvas.height;
      const x = t.getContext("2d"); x.setTransform(m); doku(x, k, ox, oy, B, BY);
      x.globalCompositeOperation = "destination-in"; x.imageSmoothingEnabled = true; x.drawImage(maskeler[k].c, 0, 0, Math.ceil(W / 16) * 16, Math.ceil(H / 16) * 16);
      c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(t, 0, 0); c.setTransform(m);
      yield;
    }
    c.restore();
    // Kara sınırı: komşu tarafın üstüne yumuşak gölge
    c.save(); c.lineJoin = "round"; c.lineCap = "round";
    for (const z of sinirlar) { c.beginPath(); z.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y))); for (const [g, a] of [[26, 0.10], [16, 0.14], [7, 0.3]]) { c.lineWidth = g; c.strokeStyle = `rgba(40,28,16,${a})`; c.stroke(); } }
    c.restore();
    yield;
    seritler(c, R.kiyi, 46, 32, ox, oy, ox + B, oy + BY);
  };
  // Adalı ülkelerde toprak yol yalnız karada kalır (denizin üstünde tahta köprü vardır)
  U.yolKirp = function (c) {
    if (!V.ada) return;
    c.save(); c.globalAlpha = 1; c.globalCompositeOperation = "destination-in"; c.fillStyle = "#000"; c.beginPath(); for (const k of kara) cizYol(c, k); c.fill(); c.restore();
  };
  // Yolların üstüne: boğaz açıklığı, dağlar, göller, tarlalar
  function susCiz(c, im, s) { // DGS1: ters → aynalı; aynı resim yan yana kopya gibi durmasın
    if (!s.ters) { c.drawImage(im, s.x - s.w / 2, s.y - s.h / 2, s.w, s.h); return; }
    c.save(); c.translate(s.x, 0); c.scale(-1, 1); c.drawImage(im, -s.w / 2, s.y - s.h / 2, s.w, s.h); c.restore();
  }
  U.parcaUst = function (c, ox, oy, B, yBoy) {
    if (!U.resimHazir) return;
    const BY = yBoy || B, bx = CANAKKALE ? CANAKKALE.a + 39 : 0, bw = CANAKKALE ? CANAKKALE.b - CANAKKALE.a - 78 : 0;
    if (CANAKKALE && bx < ox + B && bx + bw > ox && CANAKKALE.c - 60 < oy + BY && CANAKKALE.c + 60 > oy) c.clearRect(bx, CANAKKALE.c - 60, bw, 120);
    for (const s of susler) {
      const im = R[s.k]; if (!im || s.x + s.w < ox || s.x - s.w > ox + B || s.y + s.h < oy || s.y - s.h > oy + BY) continue;
      susCiz(c, im, s);
    }
  };

  // ---------- her karede: canlı deniz, köpük, taşıtlar ----------
  const an = () => performance.now() / 1000;
  function denizDoku(ctx, x0, y0, x1, y1, o) { // iki kat kayan deniz; o: genel saydamlık
    const t = an(), kat = (b, dx, dy, a) => { ctx.globalAlpha = a; for (let j = Math.floor((y0 - dy) / b); j * b + dy < y1; j++) for (let i = Math.floor((x0 - dx) / b); i * b + dx < x1; i++) ctx.drawImage(R.deniz, i * b + dx, j * b + dy, b + 1, b + 1); };
    kat(512, (t * 9) % 512, Math.sin(t * 0.5) * 7, o); kat(730, -(t * 13) % 730, Math.cos(t * 0.4) * 9 + 200, 0.38 * o); ctx.globalAlpha = 1;
  }
  // AKC1: tam ekran deniz, aygıt çözünürlüğünde önceden pişirilmiş iki karo desenle boyanır (kaydırma tam piksele oturur).
  // Ölçekli 10 resim yerine iki dolgu; görüntü ve hareket aynı. Dönüşüm eğikse ya da desen kurulamazsa eski yola düşer.
  let dzD = null;
  function denizDesenli(ctx, x0, y0, x1, y1) {
    if (typeof DOMMatrix !== "function" || typeof CanvasPattern === "undefined" || !CanvasPattern.prototype.setTransform || typeof ctx.getTransform !== "function") return false;
    const m = ctx.getTransform(); if (m.b !== 0 || m.c !== 0 || m.a !== m.d || !(m.a > 0)) return false;
    if (!dzD || dzD.a !== m.a || dzD.im !== R.deniz) {
      dzD = { a: m.a, im: R.deniz, kat: null };
      try {
        dzD.kat = [512, 730].map((b) => { const px = Math.max(1, Math.round(b * m.a)), c = document.createElement("canvas"); c.width = px; c.height = px; c.getContext("2d").drawImage(R.deniz, 0, 0, px, px); return { d: ctx.createPattern(c, "repeat"), k: px / b }; });
      } catch (_) { dzD.kat = null; }
    }
    if (!dzD.kat || !dzD.kat[0].d || !dzD.kat[1].d) return false;
    const t = an(), boya = (q, dx, dy, a) => {
      q.d.setTransform(new DOMMatrix([1 / m.a, 0, 0, 1 / m.d, (Math.round(m.a * dx + m.e) - m.e) / m.a, (Math.round(m.d * dy + m.f) - m.f) / m.d]));
      ctx.globalAlpha = a; ctx.fillStyle = q.d; ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
    };
    boya(dzD.kat[0], (t * 9) % 512, Math.sin(t * 0.5) * 7, 1); boya(dzD.kat[1], -(t * 13) % 730, Math.cos(t * 0.4) * 9 + 200, 0.38); ctx.globalAlpha = 1;
    return true;
  }
  window.turZeminCiz = function (ctx) {
    if (!U.acik) return o_.zemin(ctx);
    const cam = game.camera, t = an(), vw = game.W, vh = game.H;
    if (!R.deniz) { ctx.fillStyle = "#1479c4"; ctx.fillRect(cam.x, cam.y, vw, vh); return true; }
    const x0 = Math.max(0, cam.x - 2), y0 = Math.max(0, cam.y - 2);
    if (!denizVar(cam.x, cam.y, vw, vh)) return true; // görünümde deniz yok: zemin parçaları tam örter
    agizKur(); if (!denizDesenli(ctx, x0, y0, cam.x + vw, cam.y + vh)) denizDoku(ctx, x0, y0, cam.x + vw, cam.y + vh, 1);
    if (R.kopuk) kopukCiz(ctx, cam, vw, vh, t);
    return true;
  };
  // TKL1: kıyı köpüğü her karede yüzlerce döndürülmüş resim çiziyordu (telefonda karenin büyük kısmı). Köpük artık arka
  // tuvale kare başına birkaç parça çizilir, bitince öne alınır; ekrana tek resim basılır. Köpük yavaş kıpırdadığı için fark görünmez.
  const KOPUK_PAY = 200; let kp = null;
  function kopukCiz(ctx, cam, vw, vh, t) {
    const bw = Math.ceil(vw + 2 * KOPUK_PAY), bh = Math.ceil(vh + 2 * KOPUK_PAY);
    if (!kp || kp.w !== bw || kp.h !== bh || kp.kiyi !== kiyi) {
      const yap = () => { const c = document.createElement("canvas"); c.width = bw; c.height = bh; return { c, g: c.getContext("2d"), x: 0, y: 0, dolu: false, liste: null, i: 0, t: 0 }; };
      kp = { w: bw, h: bh, kiyi, on: yap(), arka: yap() };
    }
    const kaynak = R.kopuk, s = 20 / kaynak.naturalHeight, iw = kaynak.naturalWidth, ih = Math.ceil(46 / s);
    const kur = () => {
      const a = kp.arka; a.x = Math.round(cam.x - KOPUK_PAY); a.y = Math.round(cam.y - KOPUK_PAY); a.t = t; a.i = 0;
      a.liste = kiyi.filter((q) => !q.agiz && q.x > a.x - 60 && q.x < a.x + bw + 60 && q.y > a.y - 60 && q.y < a.y + bh + 60);
      a.g.setTransform(1, 0, 0, 1, 0, 0); a.g.clearRect(0, 0, bw, bh); a.g.setTransform(1, 0, 0, 1, -a.x, -a.y);
      // iki dalga bandı tek şerit resmine pişirilir: parça başına iki yerine tek döndürülmüş çizim
      if (!kp.serit) { kp.serit = document.createElement("canvas"); kp.serit.width = iw; kp.serit.height = ih; }
      const g = kp.serit.getContext("2d"); g.clearRect(0, 0, iw, ih);
      for (const f of [0, 0.5]) { const u = (t * 0.17 + f) % 1, dis = 12 - 26 * (1 - u) - 6; g.globalAlpha = Math.sin(u * Math.PI) * 0.75; g.drawImage(kaynak, 0, (6 - dis) / s); }
      g.globalAlpha = 1;
    };
    const adim = (n) => {
      const a = kp.arka, c = a.g, im = kp.serit, son = Math.min(a.liste.length, a.i + n);
      for (; a.i < son; a.i++) {
        const q = a.liste[a.i], L = q.L + 1.6 + q.ek, sw = L / s, sx = (iw - ((((q.u + q.L + q.ek / 2) / s) % iw) + iw) % iw) % iw;
        c.save(); c.translate(q.x, q.y); c.rotate(q.aci + Math.PI);
        if (sx + sw <= iw) c.drawImage(im, sx, 0, sw, ih, -L / 2, -6, L, 46);
        else { const b = iw - sx; c.drawImage(im, sx, 0, b, ih, -L / 2, -6, b * s, 46); c.drawImage(im, 0, 0, sw - b, ih, -L / 2 + b * s, -6, (sw - b) * s, 46); }
        c.restore();
      }
      if (a.i >= a.liste.length) { a.dolu = true; a.liste = null; kp.arka = kp.on; kp.on = a; }
    };
    const on = kp.on;
    if (!on.dolu || cam.x < on.x || cam.y < on.y || cam.x + vw > on.x + bw || cam.y + vh > on.y + bh) { kur(); adim(1e9); } // görünüm öndeki tuvalin dışına taştı: bir kerede kur
    else { // arka tuval kare hızından bağımsız yaklaşık yarım saniyede dolar (yavaş cihazda köpük kesik kesik atlamasın)
      if (!kp.arka.liste) kur();
      const gecen = Math.min(0.2, Math.max(0.008, t - (kp.son || t - 0.016)));
      adim(Math.max(6, Math.ceil(kp.arka.liste.length * gecen / 0.5)));
    }
    kp.son = t;
    ctx.drawImage(kp.on.c, kp.on.x, kp.on.y);
  }
  let dvK = "", dvS = true;
  function denizVar(x, y, w, h) {
    const k = Math.floor(x / 64) + "|" + Math.floor(y / 64); if (k === dvK) return dvS; dvK = k; dvS = false;
    if (!U.resimHazir) return (dvS = true);
    for (const e of engel) if (e.x < x + w + 80 && e.x + e.w > x - 80 && e.y < y + h + 80 && e.y + e.h > y - 80) { dvS = true; break; }
    return dvS;
  }
  // Rotalar: iki uç arasında gidip gelir; yön değişince resim aynalanır
  const gor = (x, y, r) => { const c = game.camera; return x + r > c.x && x - r < c.x + game.W && y + r > c.y && y - r < c.y + game.H; };
  const bas = (ctx, im, x, y, w, ters, aci) => { const h = w * im.naturalHeight / im.naturalWidth; ctx.save(); ctx.translate(x, y); if (ters) ctx.scale(-1, 1); if (aci) ctx.rotate(aci); ctx.drawImage(im, -w / 2, -h / 2, w, h); ctx.restore(); };
  // Geminin t anındaki yeri ve yönü; deniz-canlilari.js ardındaki dalgayı da bundan çizer
  U.gemiAn = an; Object.defineProperty(U, "gemiler", { configurable: true, get: () => GEMI });
  U.gemiYer = (i, t) => {
    const [k, a, b, w, hiz] = GEMI[i], A = P(a), B = P(b), L = Math.hypot(B.x - A.x, B.y - A.y) || 1, q = (((t * hiz + i * 311) % (2 * L)) + 2 * L) % (2 * L) / L, ileri = q < 1, v = ileri ? q : 2 - q, s = ileri ? 1 : -1;
    return { x: A.x + (B.x - A.x) * v, y: A.y + (B.y - A.y) * v + Math.sin(t * 1.6 + i) * 3, dx: (B.x - A.x) / L * s, dy: (B.y - A.y) / L * s, w, hiz, boyY: R[k] ? w * R[k].naturalHeight / R[k].naturalWidth : w * 0.7 };
  };
  window.zeminKatmaniCiz = function (ctx) {
    o_.parca(ctx);
    if (!U.acik || !U.resimHazir) return;
    const t = an();
    GEMI.forEach(([k], i) => { const g = U.gemiYer(i, t); if (gor(g.x, g.y, 120)) bas(ctx, R[k], g.x, g.y, g.w, g.dx < 0, Math.sin(t * 1.3 + i) * 0.035); });
    if (!(window.DenizCanlilari && DenizCanlilari.hazir)) YUNUS.forEach((q, i) => { const p = P(q), u = ((t + i * 1.9) % 5) / 1.5; if (u < 1 && gor(p.x, p.y, 120)) { ctx.globalAlpha = Math.min(1, Math.sin(u * Math.PI) * 3); bas(ctx, R.yunus, p.x - 45 + u * 90, p.y - Math.sin(u * Math.PI) * 42, 62, false, -0.6 + u * 1.3); ctx.globalAlpha = 1; } });
  };
  yolculukKilitleriCiz = function (ctx) {
    if (o_.kilit) o_.kilit(ctx);
    if (!U.acik || !U.resimHazir) return;
    if (game.player) for (let i = 0; i < 6; i++) { const g = game._yolculukDuzen.zones[i].gate; if (game.kopruAcik[i] && U.dagMi(i) && Math.abs(game.player.x - (g.x0 + g.x1) / 2) < 190 && Math.abs(game.player.y - g.cy) < 90) U.kapiCiz(ctx, i, 1, true); } // öndeki kule avcının önünde
    const t = an(), pl = game.player;
    const solgun = (x, y, r) => (pl && Math.hypot(pl.x - x, pl.y - y) < r ? 0.35 : 1); // avcının üstündeyken saydamlaşır
    for (const [lon, lat, f] of BALON) { const x = X(lon) + Math.sin(t * 0.16 + f) * 70, y = Y(lat) + Math.sin(t * 0.7 + f) * 9; if (!gor(x, y, 200)) continue; ctx.globalAlpha = 0.95 * solgun(x, y, 110); bas(ctx, R.balon, x, y, 105, false, Math.sin(t * 0.5 + f) * 0.04); }
    (V.marti || []).forEach(([lon, lat, f], i) => { const a = t * 0.5 + f, x = X(lon) + Math.cos(a) * 150, y = Y(lat) + Math.sin(a) * 80; if (!gor(x, y, 60)) return; ctx.globalAlpha = 0.95; ctx.save(); ctx.translate(x, y); ctx.rotate(Math.atan2(Math.cos(a) * 80, -Math.sin(a) * 150)); ctx.scale(1, 0.86 + 0.14 * Math.sin(t * 5 + f)); ctx.drawImage(R.marti, -17, -26, 34, 52); ctx.restore(); });
    for (let i = 0; i < 7; i++) { const x = ((i * 1130 + t * 14) % (W + 600)) - 300, y = Y(V.bulutLat) + ((i * 379) % 5) * 90 - 120; if (!gor(x, y, 160)) continue; ctx.globalAlpha = 0.5 * solgun(x, y, 170); bas(ctx, R.bulut, x, y, 210); }
    ctx.globalAlpha = 1;
    haritaGuncelle();
  };

  // ---------- küçük harita ve açılışta kuşbakışı ülke ----------
  let buyukHarita = null, kutu = null, nokta = null, perde = null, perdeAn = 0, son = 0;
  U.haritaResmi = function (en) {
    const c = document.createElement("canvas"), s = en / W; c.width = en; c.height = Math.round(H * s); const x = c.getContext("2d");
    const kat = document.createElement("canvas"); kat.width = c.width; kat.height = c.height; const k = kat.getContext("2d"); k.setTransform(s, 0, 0, s, 0, 0);
    const g = U.parcaZemin(k, 0, 0, W, H); while (!g.next().done);
    const b = susler.map((q) => q); susler = b.map((q) => ({ ...q, w: q.w * 1.12, h: q.h * 1.12 })); U.parcaUst(k, 0, 0, W, H); susler = b;
    x.setTransform(s, 0, 0, s, 0, 0); doku(x, "deniz", 0, 0, W, H); x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(kat, 0, 0); x.setTransform(s, 0, 0, s, 0, 0);
    // DAG1: dereler, köprüler ve dağ kapıları ülke haritasında da görünür
    const Z = game._yolculukDuzen.zones; for (const z of Z) if (!z._gecitEgri) yolculukGecitEgri(z);
    for (const z of Z) {
      const e = z._gecitEgri, i = z.i - 1, r = z.gate; if (!e) continue;
      if (!U.nehirsiz(z)) {
        const kirp = new Path2D(), yol = new Path2D(), ar = nehirAralik(z) || [[0, H]]; for (const q of kara) cizYol(kirp, q);
        for (const [a, b] of ar) { let ilk = true; for (let y = a; y <= b; y += 16) { const px = e.merkez + e.offset(y); if (ilk) yol.moveTo(px, y); else yol.lineTo(px, y); ilk = false; } }
        x.save(); x.clip(kirp); x.lineJoin = x.lineCap = "round"; x.strokeStyle = "rgba(20,50,70,.55)"; x.lineWidth = 92; x.stroke(yol); x.strokeStyle = "#1d8fe0"; x.lineWidth = 66; x.stroke(yol); x.strokeStyle = "rgba(190,235,255,.55)"; x.lineWidth = 14; x.stroke(yol); x.restore();
      }
      if (U.dagMi(i)) U.kapiCiz(x, i, 0);
      else { const k = yolculukTemaParca("kopru-acik"), im = k && gorsel(k); if (im) { const K = yolculukKopruKutu(yolculukKopruTabloAnahtari(), (r.x0 + r.x1) / 2, r.cy); x.drawImage(im, K.x, K.y, K.w, K.h); } }
    }
    for (const q of game.walls) if (q.anahtar && typeof gorsel === "function" && gorsel(yapiKaydi(q.anahtar).resim)) gorselKutuya(x, yapiKaydi(q.anahtar).resim, q.x - q.w * 0.2, q.y - q.h * 0.4, q.w * 1.4, q.h * 1.4, true);
    return c;
  };
  function haritaKutusu(ac) {
    if (!ac) { if (kutu) kutu.style.display = "none"; if (perde) perde.style.display = "none"; return; }
    if (!kutu) {
      kutu = document.createElement("div"); kutu.id = "uh-harita";
      kutu.style.cssText = "position:fixed;left:10px;top:130px;width:172px;height:74px;border-radius:10px;border:2px solid rgba(255,255,255,.75);background:#1479c4 center/100% 100%;z-index:30;box-shadow:0 2px 8px rgba(0,0,0,.45);cursor:pointer;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none";
      nokta = document.createElement("i"); nokta.style.cssText = "position:absolute;width:10px;height:10px;margin:-6px 0 0 -6px;border-radius:50%;background:#ffd23e;border:2px solid #7a1020;box-shadow:0 0 6px #fff;z-index:1";
      kutu.appendChild(nokta); document.body.appendChild(kutu); kutuParmak();
    }
    kutuYerlestir(); kutu.style.display = "block";
    if (typeof naraSeritYerlestir === "function") naraSeritYerlestir(); // TTR1: söz şeridi açıkken kutu gelirse şerit yana kayar
  }
  // MHT1: küçük harita tek parmakla taşınır, iki parmakla büyür/küçülür (farede tekerlek); kısa dokunuş yine büyük haritayı açar.
  // Yer, ekranda kalan boşluğun kesri olarak saklanır: telefon dönünce ya da ülke değişince kutu ekrandan taşmaz.
  const KUTU_KAYIT = "hayaletAvcilariMiniHarita";
  const yer = { o: 1, x: null, y: null };
  try { const k = JSON.parse(localStorage.getItem(KUTU_KAYIT) || "{}"); for (const a in yer) if (Number.isFinite(k[a])) yer[a] = k[a]; } catch (e) { /* kayıt yok ya da bozuk: varsayılan yer */ }
  function kutuYerlestir() {
    const vw = innerWidth, vh = innerHeight, tw = Math.min(172, 120 * W / H), th = tw * H / W;
    const enAz = 84 / Math.max(tw, th), enCok = Math.max(enAz, Math.min((vw - 16) / tw, vh * 0.6 / th));
    const o = Math.max(enAz, Math.min(enCok, yer.o)), w = tw * o, h = th * o, bx = Math.max(8, vw - w - 8), by = Math.max(8, vh - h - 8);
    const x = Math.max(8, Math.min(bx, yer.x === null ? 10 : yer.x * vw)), y = Math.max(8, Math.min(by, yer.y === null ? 130 : yer.y * vh));
    Object.assign(kutu.style, { width: w + "px", height: h + "px", left: x + "px", top: y + "px" });
    return { x, y, w, h, o };
  }
  function kutuParmak() {
    const el = new Map(); let bas = null, oynadi = false; // el: kutuyu tutan parmaklar (en çok iki)
    const orta = () => { const p = [...el.values()], a = p[0], b = p[1] || a; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) }; };
    const basla = () => { bas = el.size ? { ...orta(), k: kutuYerlestir() } : null; };
    const kaydet = () => { try { localStorage.setItem(KUTU_KAYIT, JSON.stringify(yer)); } catch (e) { /* saklanamadı: bu oturumda geçerli */ } };
    const ayarla = (o, tx, ty, cx, cy, k) => { // k kutusunun (tx, ty) noktası (cx, cy) altında kalsın
      yer.o = o; yer.o = kutuYerlestir().o; const s = yer.o / k.o;
      yer.x = (cx - (tx - k.x) * s) / innerWidth; yer.y = (cy - (ty - k.y) * s) / innerHeight;
      const n = kutuYerlestir(); yer.x = n.x / innerWidth; yer.y = n.y / innerHeight;
    };
    window.addEventListener("pointerdown", (e) => {
      if (kutu.style.display === "none" || el.size > 1 || (e.pointerType === "mouse" && e.button !== 0)) return;
      if (!kutu.contains(e.target)) { // kutu küçük: ikinci parmak hemen yanına, oyun alanına da basabilir
        const r = kutu.getBoundingClientRect(), pay = 90;
        if (!el.size || e.target !== game.canvas || e.clientX < r.left - pay || e.clientX > r.right + pay || e.clientY < r.top - pay || e.clientY > r.bottom + pay) return;
      }
      e.preventDefault(); e.stopPropagation(); if (!el.size) oynadi = false; else oynadi = true;
      el.set(e.pointerId, { x: e.clientX, y: e.clientY }); try { kutu.setPointerCapture(e.pointerId); } catch (err) { /* pencere dinleyicileri yine izler */ }
      basla();
    }, true);
    window.addEventListener("pointermove", (e) => {
      const p = el.get(e.pointerId); if (!p) return; p.x = e.clientX; p.y = e.clientY;
      const c = orta(); if (!oynadi && Math.hypot(c.x - bas.x, c.y - bas.y) < 8) return; oynadi = true;
      ayarla(bas.d > 0 ? bas.k.o * c.d / bas.d : bas.k.o, bas.x, bas.y, c.x, c.y, bas.k);
    }, true);
    const birak = (e) => {
      if (!el.delete(e.pointerId)) return; basla(); if (el.size) return;
      if (oynadi) kaydet(); else if (e.type === "pointerup") acilisGoster(true);
    };
    window.addEventListener("pointerup", birak, true); window.addEventListener("pointercancel", birak, true); kutu.addEventListener("lostpointercapture", birak);
    kutu.addEventListener("wheel", (e) => { e.preventDefault(); const k = kutuYerlestir(); ayarla(k.o * Math.exp(-e.deltaY * 0.0015), e.clientX, e.clientY, e.clientX, e.clientY, k); kaydet(); }, { passive: false });
  }
  // MHT2: çevrimiçi odada öbür avcılar da haritada görünür. Konum odadan zaten gelir (online.remotePlayers); yeni ağ verisi yok.
  // Renk kimlik sırasından çıkar: sıra her cihazda aynı olduğundan bir oyuncu herkeste aynı renktir. Gizli hayaletin yeri yazılmaz.
  const ARK_RENK = ["#4dd8ff", "#7CFF6B", "#ff7ad9", "#ff9d3c", "#b79bff", "#ff5c5c", "#ffffff"];
  function arkadaslarYaz(kap, cap, adli) {
    const l = kap._ark || (kap._ark = new Map()), on = typeof online === "object" && online && online.mode ? online : null, uz = (on && on.remotePlayers) || {};
    for (const [uid, el] of l) if (!uz[uid]) { el.remove(); l.delete(uid); }
    if (!on) return;
    const sira = [on.uid, ...Object.keys(uz)].sort();
    for (const uid in uz) {
      const r = uz[uid]; let el = l.get(uid);
      if (!r || !Number.isFinite(r.x) || !Number.isFinite(r.y)) { if (el) el.style.display = "none"; continue; }
      if (!el) {
        el = document.createElement("i"); el.className = "uh-ark"; el.appendChild(document.createElement("b")); kap.appendChild(el); l.set(uid, el);
        el.style.cssText = `position:absolute;box-sizing:border-box;width:${cap}px;height:${cap}px;margin:${-cap / 2}px 0 0 ${-cap / 2}px;border-radius:50%;border:2px solid #10233f;box-shadow:0 0 4px #fff;pointer-events:none;font-style:normal`;
        el.firstChild.style.cssText = "position:absolute;bottom:100%;margin-bottom:2px;padding:1px 5px;border-radius:7px;background:rgba(10,20,45,.82);color:#fff;font:700 11px/1.3 system-ui,sans-serif;white-space:nowrap";
      }
      const ox = Math.max(0, Math.min(1, r.x / W)), oy = Math.max(0, Math.min(1, r.y / H)), ad = el.firstChild, yazi = String(r.name || "?").slice(0, 10);
      Object.assign(el.style, { display: "block", left: ox * 100 + "%", top: oy * 100 + "%", background: ARK_RENK[sira.indexOf(uid) % ARK_RENK.length], opacity: r.dead || r.magarada ? "0.4" : "1" }); // mağaradaki avcı ağızda, soluk durur (MGR8)
      if (ad.textContent !== yazi) ad.textContent = yazi;
      ad.dir = "auto"; ad.style.display = adli ? "block" : "none";
      ad.style.left = ox < 0.75 ? "-4px" : "auto"; ad.style.right = ox < 0.75 ? "auto" : "-4px"; // ad haritanın kenarından taşmasın
      ad.style.bottom = oy < 0.2 ? "auto" : "100%"; ad.style.top = oy < 0.2 ? "calc(100% + 2px)" : "auto";
    }
  }
  function acilisGoster(elle) { perdeAn = elle ? -1 : -2; }
  U.perdeAcik = () => U.acik && perdeAn !== 0; // TTR1: tanıtım satırı büyük harita kapanınca görünür
  function perdeAc(sure) {
    if (!perde) { perde = document.createElement("div"); perde.id = "uh-perde"; perde.style.cssText = "position:fixed;inset:0;z-index:45;display:flex;align-items:center;justify-content:center;background:rgba(6,30,58,.72);transition:opacity .5s;pointer-events:none"; document.body.appendChild(perde); perde.appendChild(document.createElement("div")); }
    const ic = perde.firstChild; ic.style.cssText = `position:relative;width:min(94vw,calc(var(--boy) * ${W / H * 0.86}));aspect-ratio:${W}/${H};border-radius:18px;border:4px solid #fff;background:url(${buyukHarita.url}) center/100% 100%;box-shadow:0 10px 40px rgba(0,0,0,.6)`;
    const p = game.player; ic.innerHTML = `<i style="position:absolute;left:${p.x / W * 100}%;top:${p.y / H * 100}%;width:18px;height:18px;margin:-11px 0 0 -11px;border-radius:50%;background:#ffd23e;border:3px solid #7a1020;z-index:1"></i>`; ic._ark = null; arkadaslarYaz(ic, 16, true);
    perde.style.display = "flex"; perde.style.opacity = "1"; perdeAn = performance.now() + sure;
  }
  function haritaGuncelle() {
    const n = performance.now();
    if (n - son < 120) return; son = n;
    if (!buyukHarita) { const c = U.haritaResmi(1400); buyukHarita = { c, url: c.toDataURL("image/webp", 0.85) }; haritaKutusu(true); kutu.style.backgroundImage = `url(${buyukHarita.url})`; }
    haritaKutusu(true);
    if (game.player) { nokta.style.left = game.player.x / W * 100 + "%"; nokta.style.top = game.player.y / H * 100 + "%"; }
    arkadaslarYaz(kutu, 10, kutu.offsetWidth >= 240); // büyütülünce adlar da yazılır
    if (perde && perde.style.display === "flex" && perdeAn > 0) { const ic = perde.firstChild, b = ic.firstChild; if (game.player && b) { b.style.left = game.player.x / W * 100 + "%"; b.style.top = game.player.y / H * 100 + "%"; } arkadaslarYaz(ic, 16, true); }
    if (perdeAn === -1 || perdeAn === -2) perdeAc(typeof online === "object" && online && online.mode ? 3500 : perdeAn === -2 ? 2600 : 2000);
    else if (perdeAn && n > perdeAn) { perde.style.opacity = "0"; if (n > perdeAn + 600) { perde.style.display = "none"; perdeAn = 0; } }
  }
  // Menüye dönünce kutu gizlenir
  // MHT3: mağarada da gizlenir (harita orada güncellenmez: donmuş nokta yanlış yeri gösterir, açık kalan büyük harita ekranı kapatırdı)
  setInterval(() => { if (kutu && (!U.acik || typeof game === "undefined" || !game.running || (typeof magaraIcinde === "function" && magaraIcinde()))) { haritaKutusu(false); if (perdeAn > 0) perdeAn = 0; } }, 400);
  Object.assign(U, { X, Y, tamYol, sec, satirAralik });
})();
