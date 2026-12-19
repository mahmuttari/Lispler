// Hayalet Avcıları — SAN1: sandık / ev açılma efektleri (kullanıcı, 2 Aralık 2026: "Sandıklara açılma efekti yap, 10 tane rastgele çıksın").
// Sandık (ya da ev) açılınca 10 efektten biri sandığın üstünde oynar. Hepsi KODLA çizilir (resim yok): önbellekli küçük sprite'lar
// (parıltı, yıldız, sikke, mücevher, ışın, sütun, kabarcık) drawImage ile basılır; karede gradyan yaratılmaz.
// Seçim "rastgele" ama BELİRLENİMLİDİR: tohum = oda/oyun tuzu + bölüm + ülke; sandık kimliği (0-5) aynı bölümdeki on türün
// karma sıralamasından bir sıra alır → aynı bölümde iki sandık aynı efekti almaz; kurucu ve istemci aynı türü görür.
// Ağ alanı YOK: açılış anı her iki tarafta zaten işleniyor; burada sandığın "açık" duruma geçtiği an her karede taranır
// (sandiklariCiz → sandikEfektCiz). Yalnız GÖRÜNTÜ: ganimet, ses, hasar, eşitleme değişmez.
// Nadirlik: içerikteki en yüksek kademe (sandikKademe) + mücevherli çeşit → ölçek, parçacık ve süre artar, ek halka çıkar.
// Performans: efekt başına ≤ 60 parçacık, 3 havuzlu kayıt (aynı anda en çok 3; dördüncüde en eski düşer), yalnız ekrandaysa çizilir,
// aeAzHareket() açıkken tek parıltı + tek halka.

const SEF = {
  max: 3, parca: 60,
  adlar: ["Altın sikke fıskiyesi", "Işık sütunu", "Konfeti patlaması", "Yıldız halkası", "Sihirli girdap",
    "Mini havai fişekler", "Ateşböceği sürüsü", "Mücevher yağmuru", "Güneş patlaması", "Gökkuşağı ve kabarcıklar"],
  sure: [1.3, 1.2, 1.5, 1.1, 1.5, 1.6, 1.6, 1.4, 1.1, 1.6],
  carpan: [1, 1.15, 1.4, 1.7],
  renk: { altin: "255,214,64", beyaz: "255,255,255", mavi: "96,190,255", pembe: "255,110,200", yesil: "140,255,120",
    mor: "190,120,255", turuncu: "255,150,50", kirmizi: "255,80,80", cyan: "80,240,255", sari: "255,245,150" },
  gokkusagi: ["#ff4d4d", "#ff9a3d", "#ffd93d", "#5be37d", "#4da6ff", "#a678ff"],
  liste: [], havuz: [], son: -1, say: 0, _o: null,
};

// Karma işlevi (elitRnd ile aynı algoritma; yükleme sırasından bağımsız olsun diye kendi kopyası)
function sefRnd(tohum, n) {
  const s = `${tohum}|${n}`;
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995) >>> 0; h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}

// Saf: sandık kimliği + bölüm + ülke (+ tuz) → efekt türü 0-9. On türün tuzlu karma karıştırması; sandık i sıra i'yi alır.
function sandikEfektTuru(i, tuz, bolum, ulke) {
  const a = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], tohum = `sef|${tuz}|${bolum}|${ulke}`;
  for (let k = 9; k > 0; k--) {
    const j = Math.floor(sefRnd(tohum, k) * (k + 1)), t = a[k]; a[k] = a[j]; a[j] = t;
  }
  return a[((Math.floor(i) % 10) + 10) % 10];
}

// ---------- önbellekli sprite'lar ----------

function _sefTuval(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h || w; return c; }

function sefHazirla() {
  if (SEF._o) return SEF._o;
  const o = SEF._o = {};
  for (const ad of Object.keys(SEF.renk)) {
    const rgb = SEF.renk[ad];
    // parıltı
    let c = _sefTuval(64), x = c.getContext("2d"), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.22, `rgba(${rgb},0.9)`);
    g.addColorStop(0.6, `rgba(${rgb},0.3)`); g.addColorStop(1, `rgba(${rgb},0)`);
    x.fillStyle = g; x.fillRect(0, 0, 64, 64); o["i" + ad] = c;
    // dört uçlu yıldız
    c = _sefTuval(32); x = c.getContext("2d");
    x.fillStyle = `rgb(${rgb})`; x.beginPath();
    x.moveTo(16, 1); x.quadraticCurveTo(18, 14, 31, 16); x.quadraticCurveTo(18, 18, 16, 31);
    x.quadraticCurveTo(14, 18, 1, 16); x.quadraticCurveTo(14, 14, 16, 1); x.fill();
    x.fillStyle = "rgba(255,255,255,0.9)"; x.beginPath(); x.arc(16, 16, 3.2, 0, Math.PI * 2); x.fill(); o["y" + ad] = c;
    // mücevher
    c = _sefTuval(24); x = c.getContext("2d");
    x.fillStyle = `rgb(${rgb})`; x.beginPath(); x.moveTo(12, 1); x.lineTo(21, 8); x.lineTo(12, 23); x.lineTo(3, 8); x.closePath(); x.fill();
    x.fillStyle = "rgba(255,255,255,0.55)"; x.beginPath(); x.moveTo(12, 1); x.lineTo(7, 8); x.lineTo(12, 23); x.closePath(); x.fill();
    x.strokeStyle = "rgba(255,255,255,0.8)"; x.lineWidth = 1; x.beginPath(); x.moveTo(3, 8); x.lineTo(21, 8); x.stroke(); o["e" + ad] = c;
  }
  // sikke
  let c = _sefTuval(24), x = c.getContext("2d");
  x.fillStyle = "#b8860b"; x.beginPath(); x.ellipse(12, 12, 11, 11, 0, 0, Math.PI * 2); x.fill();
  x.fillStyle = "#ffd84a"; x.beginPath(); x.ellipse(12, 12, 9, 9, 0, 0, Math.PI * 2); x.fill();
  x.strokeStyle = "#d89b00"; x.lineWidth = 1.6; x.beginPath(); x.ellipse(12, 12, 6, 6, 0, 0, Math.PI * 2); x.stroke();
  x.fillStyle = "rgba(255,255,255,0.7)"; x.beginPath(); x.ellipse(8.5, 8.5, 2.6, 1.5, -0.7, 0, Math.PI * 2); x.fill(); o.sikke = c;
  // ışık sütunu: yatayda kenarlar silik, üstte erir
  c = _sefTuval(32, 128); x = c.getContext("2d");
  let g = x.createLinearGradient(0, 0, 32, 0);
  g.addColorStop(0, "rgba(255,230,140,0)"); g.addColorStop(0.5, "rgba(255,250,215,1)"); g.addColorStop(1, "rgba(255,230,140,0)");
  x.fillStyle = g; x.fillRect(0, 0, 32, 128);
  x.globalCompositeOperation = "destination-in";
  g = x.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(0.7, "rgba(0,0,0,0.85)"); g.addColorStop(1, "rgba(0,0,0,1)");
  x.fillStyle = g; x.fillRect(0, 0, 32, 128); o.sutun = c;
  // ışın: tabanı geniş, ucu silik üçgen (taban dönme merkezine gelir)
  c = _sefTuval(16, 128); x = c.getContext("2d");
  g = x.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, "rgba(255,244,190,0)"); g.addColorStop(1, "rgba(255,244,190,0.95)");
  x.fillStyle = g; x.beginPath(); x.moveTo(8, 0); x.lineTo(16, 128); x.lineTo(0, 128); x.closePath(); x.fill(); o.isin = c;
  // kabarcık
  c = _sefTuval(32); x = c.getContext("2d");
  x.fillStyle = "rgba(170,225,255,0.16)"; x.beginPath(); x.arc(16, 16, 13, 0, Math.PI * 2); x.fill();
  x.strokeStyle = "rgba(190,235,255,0.95)"; x.lineWidth = 2; x.stroke();
  x.fillStyle = "rgba(255,255,255,0.95)"; x.beginPath(); x.ellipse(11, 10, 3.4, 2, -0.6, 0, Math.PI * 2); x.fill(); o.kabarcik = c;
  return o;
}

function _sefG(ctx, ad, x, y, r, a) {
  if (!(a > 0.01)) return;
  ctx.globalAlpha = a > 1 ? 1 : a;
  ctx.drawImage(SEF._o["i" + ad], x - r, y - r, r * 2, r * 2);
}
function _sefS(ctx, on, ad, x, y, r, a) {
  if (!(a > 0.01)) return;
  ctx.globalAlpha = a > 1 ? 1 : a;
  ctx.drawImage(SEF._o[on + ad], x - r, y - r, r * 2, r * 2);
}
const _c01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const _eo = (v) => 1 - Math.pow(1 - _c01(v), 3);
const _LIGHT = "lighter", _NORMAL = "source-over";

// ---------- on efekt ----------
// Her işlev: (ctx, e, k = 0..1 ilerleme, t = sn, u = ölçek, x, y, n = parçacık sayısı). q(j, c) = parçacık j'nin c. tohum sayısı.

function _sefSikke(ctx, e, k, t, u, x, y, n, q) {
  ctx.globalCompositeOperation = _LIGHT;
  if (k < 0.3) _sefG(ctx, "altin", x, y - 4 * u, 36 * u * (1 + k), 0.8 * (1 - k / 0.3));
  ctx.globalCompositeOperation = _NORMAL;
  const fade = k > 0.72 ? (1 - k) / 0.28 : 1, spr = SEF._o.sikke;
  ctx.globalAlpha = fade;
  for (let j = 0; j < n; j++) {
    const tt = t - q(j, 2) * 0.14;
    if (tt < 0) continue;
    const a = -Math.PI / 2 + (q(j, 0) - 0.5) * 0.95, v = (210 + 170 * q(j, 1)) * u;
    const px = x + Math.cos(a) * v * tt, py = y - 6 * u + Math.sin(a) * v * tt + 280 * u * tt * tt;
    const h = (11 + 4 * q(j, 3)) * u, w = Math.max(0.18 * h, h * Math.abs(Math.cos(tt * 13 + q(j, 4) * 6.283)));
    ctx.drawImage(spr, px - w / 2, py - h / 2, w, h);
  }
}

function _sefSutun(ctx, e, k, t, u, x, y, n, q) {
  ctx.globalCompositeOperation = _LIGHT;
  const gir = _eo(k / 0.25), cik = k > 0.6 ? (1 - k) / 0.4 : 1, H = 250 * u * gir, W = (44 + 10 * Math.sin(t * 18)) * u * (0.6 + 0.4 * cik);
  ctx.globalAlpha = 0.9 * cik;
  ctx.drawImage(SEF._o.sutun, x - W / 2, y - H, W, H);
  _sefG(ctx, "sari", x, y, 40 * u * (0.7 + 0.3 * cik), 0.85 * cik);
  for (let j = 0; j < n; j++) {
    const tt = t - q(j, 2) * 0.5;
    if (tt < 0 || tt > 0.8) continue;
    const py = y - tt * (140 + 100 * q(j, 1)) * u, px = x + (q(j, 0) - 0.5) * 30 * u + Math.sin(tt * 9 + q(j, 3) * 6) * 4 * u;
    _sefS(ctx, "y", j & 1 ? "beyaz" : "altin", px, py, (5 + 4 * q(j, 4)) * u, Math.sin(Math.PI * tt / 0.8));
  }
}

function _sefKonfeti(ctx, e, k, t, u, x, y, n, q) {
  ctx.globalCompositeOperation = _LIGHT;
  if (k < 0.2) _sefG(ctx, "beyaz", x, y - 4 * u, 40 * u, 0.7 * (1 - k / 0.2));
  ctx.globalCompositeOperation = _NORMAL;
  const C = SEF.gokkusagi, fade = k > 0.7 ? (1 - k) / 0.3 : 1;
  ctx.globalAlpha = fade;
  for (let j = 0; j < n; j++) {
    const tt = t - q(j, 2) * 0.05;
    if (tt < 0) continue;
    const a = -Math.PI * (0.05 + 0.9 * q(j, 0)), v = (170 + 170 * q(j, 1)) * u, d = (1 - Math.exp(-2.4 * tt)) / 2.4;
    const px = x + Math.cos(a) * v * d, py = y - 6 * u + Math.sin(a) * v * d + 200 * u * tt * tt;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(tt * (6 + 10 * q(j, 3)) * (q(j, 4) < 0.5 ? -1 : 1) + q(j, 5) * 6);
    ctx.fillStyle = C[j % 6];
    const w = (5 + 3 * q(j, 3)) * u, h = w * (0.5 + 0.4 * Math.abs(Math.sin(tt * 10 + q(j, 4) * 6)));
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.restore();
  }
}

function _sefYildizHalka(ctx, e, k, t, u, x, y, n, q) {
  ctx.globalCompositeOperation = _LIGHT;
  if (k < 0.25) _sefG(ctx, "altin", x, y, 34 * u, 0.8 * (1 - k / 0.25));
  const per = Math.max(6, Math.floor(n / 3)), renk = ["altin", "beyaz", "pembe"];
  for (let r = 0; r < 3; r++) {
    const kq = (t - r * 0.12) / 0.8;
    if (kq <= 0 || kq >= 1) continue;
    const R = (14 + 112 * _eo(kq)) * u, al = Math.pow(1 - kq, 0.7);
    for (let j = 0; j < per; j++) {
      const a = j / per * Math.PI * 2 + kq * 1.6 + r * 0.35;
      _sefS(ctx, "y", renk[r], x + Math.cos(a) * R, y + Math.sin(a) * R * 0.55, (9 - 4 * kq) * u, al);
    }
  }
}

function _sefGirdap(ctx, e, k, t, u, x, y, n, q) {
  ctx.globalCompositeOperation = _LIGHT;
  const per = Math.max(6, Math.floor(n / 3)), renk = ["mor", "cyan", "pembe"], env = Math.sin(Math.PI * _c01(k));
  if (k < 0.25) _sefG(ctx, "mor", x, y, 36 * u, 0.7 * (1 - k / 0.25));
  const ilerle = _eo(k * 1.1);
  for (let arm = 0; arm < 3; arm++) {
    for (let j = 0; j < per; j++) {
      const s = j / per;
      if (s > ilerle * 1.15) continue;
      const R = (6 + 104 * s * ilerle) * u, a = arm * Math.PI * 2 / 3 + s * 5.2 + t * 5.5;
      const py = y - (4 + 62 * s * ilerle) * u + Math.sin(a) * R * 0.28;
      _sefG(ctx, renk[arm], x + Math.cos(a) * R, py, (13 - 7 * s) * u, env * (1 - 0.5 * s));
    }
  }
}

function _sefHavai(ctx, e, k, t, u, x, y, n, q) {
  ctx.globalCompositeOperation = _LIGHT;
  const spark = Math.max(6, Math.floor(n / 3) - 3), renk = ["kirmizi", "mavi", "altin"];
  for (let r = 0; r < 3; r++) {
    const tt = t - r * 0.17, dx = (r - 1) * 46 * u + (q(r, 0) - 0.5) * 14 * u, hy = (112 + 38 * q(r, 1)) * u, yuk = 0.5;
    if (tt < 0) continue;
    const bx = x + dx, by = y - hy;
    if (tt < yuk) { // yükseliş + iz
      const f = _eo(tt / yuk);
      for (let z = 0; z < 3; z++) {
        const ff = _eo(Math.max(0, tt - z * 0.04) / yuk);
        _sefG(ctx, "sari", x + dx * ff, y - hy * ff, (7 - 1.6 * z) * u, 0.9 - 0.25 * z);
      }
      void f;
    } else { // patlama
      const pp = (tt - yuk) / 0.9;
      if (pp >= 1) continue;
      if (pp < 0.18) _sefG(ctx, "beyaz", bx, by, 38 * u * (0.6 + pp * 3), 0.9 * (1 - pp / 0.18));
      for (let j = 0; j < spark; j++) {
        const a = j / spark * Math.PI * 2 + q(r * 10 + j, 2) * 0.5, v = (70 + 30 * q(r * 10 + j, 3)) * u, d = _eo(pp);
        const px = bx + Math.cos(a) * v * d * 1.1, py = by + Math.sin(a) * v * d * 1.1 + 40 * u * pp * pp;
        _sefG(ctx, renk[r], px, py, (7 - 3 * pp) * u, Math.pow(1 - pp, 0.8));
      }
    }
  }
}

function _sefAtesBocegi(ctx, e, k, t, u, x, y, n, q) {
  ctx.globalCompositeOperation = _LIGHT;
  const gir = _c01(k / 0.15), cik = k > 0.7 ? (1 - k) / 0.3 : 1;
  for (let j = 0; j < n; j++) {
    const a = q(j, 0) * Math.PI * 2 + t * (q(j, 2) - 0.5) * 2, R = (14 + 72 * q(j, 1)) * u * _eo(k * 1.4);
    const px = x + Math.cos(a) * R + Math.sin(t * 5 + q(j, 3) * 6) * 8 * u;
    const py = y - 10 * u - (t * 50 + q(j, 4) * 36) * u * (0.5 + q(j, 1)) + Math.sin(a) * R * 0.3;
    const blink = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 12 + q(j, 5) * 6.283));
    const al = blink * gir * cik;
    _sefG(ctx, j & 1 ? "sari" : "yesil", px, py, 8 * u, al);
    _sefG(ctx, "beyaz", px, py, 2.6 * u, al);
  }
}

function _sefMucevher(ctx, e, k, t, u, x, y, n, q) {
  ctx.globalCompositeOperation = _NORMAL;
  const renk = ["pembe", "cyan", "yesil", "altin", "mor"], dus = 0.5;
  for (let j = 0; j < n; j++) {
    const tt = t - q(j, 1) * 0.6;
    if (tt < 0) continue;
    const px = x + (q(j, 0) - 0.5) * 104 * u, h0 = (150 + 70 * q(j, 2)) * u, ad = renk[j % 5];
    if (tt < dus) {
      const f = tt / dus, py = y - 4 * u - h0 * (1 - f * f);
      _sefS(ctx, "e", ad, px, py, (7 + 3 * q(j, 3)) * u, 1);
    } else { // yere değince parıltıya dönüşür
      const pp = (tt - dus) / 0.35;
      if (pp >= 1) continue;
      ctx.globalCompositeOperation = _LIGHT;
      _sefS(ctx, "y", "beyaz", px, y - 4 * u - 8 * u * pp, (5 + 9 * pp) * u, 1 - pp);
      ctx.globalCompositeOperation = _NORMAL;
    }
  }
}

function _sefGunes(ctx, e, k, t, u, x, y, n, q) {
  ctx.globalCompositeOperation = _LIGHT;
  const gir = _eo(k / 0.3), cik = k > 0.45 ? (1 - k) / 0.55 : 1;
  _sefG(ctx, "sari", x, y, (30 + 70 * gir) * u, 0.95 * cik);
  _sefG(ctx, "beyaz", x, y, 24 * u * (0.6 + 0.4 * cik), 0.9 * cik);
  const rays = Math.min(14, Math.max(8, n)), spr = SEF._o.isin;
  ctx.globalAlpha = 0.9 * cik;
  for (let j = 0; j < rays; j++) {
    const a = j / rays * Math.PI * 2 + t * 0.9, uz = (46 + 94 * gir) * u * (j & 1 ? 0.7 : 1), w = (j & 1 ? 9 : 13) * u;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a);
    ctx.drawImage(spr, -w / 2, -uz, w, uz);
    ctx.restore();
  }
  for (let j = 0; j < 6; j++) {
    const a = j / 6 * Math.PI * 2 + 0.4, R = (50 + 80 * gir) * u;
    _sefS(ctx, "y", "beyaz", x + Math.cos(a) * R, y + Math.sin(a) * R, 7 * u, cik);
  }
}

function _sefGokkusagi(ctx, e, k, t, u, x, y, n, q) {
  const C = SEF.gokkusagi, p = _eo(k / 0.4), al = k < 0.7 ? 0.9 : 0.9 * (1 - k) / 0.3;
  ctx.globalCompositeOperation = _NORMAL;
  ctx.lineWidth = 5.5 * u; ctx.lineCap = "round"; ctx.globalAlpha = al;
  for (let i = 0; i < 6; i++) {
    ctx.strokeStyle = C[i];
    ctx.beginPath();
    ctx.arc(x, y + 4 * u, (44 + i * 6) * u, Math.PI, Math.PI + Math.PI * p);
    ctx.stroke();
  }
  const bk = SEF._o.kabarcik;
  for (let j = 0; j < n; j++) {
    const tt = t - q(j, 1) * 0.5;
    if (tt < 0 || tt > 1.0) continue;
    const px = x + (q(j, 0) - 0.5) * 60 * u + Math.sin(tt * 6 + q(j, 2) * 6) * 8 * u, py = y - 6 * u - tt * (70 + 50 * q(j, 3)) * u;
    const r = (4 + 6 * q(j, 4)) * u;
    ctx.globalAlpha = 0.85 * Math.sin(Math.PI * tt / 1.0);
    ctx.drawImage(bk, px - r, py - r, r * 2, r * 2);
  }
}

const SEF_CIZ = [_sefSikke, _sefSutun, _sefKonfeti, _sefYildizHalka, _sefGirdap, _sefHavai, _sefAtesBocegi, _sefMucevher, _sefGunes, _sefGokkusagi];
// türe göre parçacık tabanı (rut ile ×1 … ×1,6; üst sınır SEF.parca)
const SEF_N = [24, 14, 36, 30, 36, 39, 20, 30, 12, 14];

function _sefAz(ctx, e, k, t, u, x, y) {
  ctx.globalCompositeOperation = _LIGHT;
  _sefG(ctx, "altin", x, y, 34 * u * (0.7 + 0.5 * k), 0.9 * (1 - k));
  ctx.globalCompositeOperation = _NORMAL;
  ctx.globalAlpha = 0.8 * (1 - k); ctx.strokeStyle = "#ffe27a"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(x, y, (18 + 44 * _eo(k)) * u, 0, Math.PI * 2); ctx.stroke();
}

// Nadir sandık: ek genişleyen halkalar (rut 2: bir, rut 3: iki)
function _sefEkHalka(ctx, e, t, u, x, y) {
  const m = e.rut - 1;
  if (m <= 0) return;
  ctx.globalCompositeOperation = _NORMAL;
  ctx.lineWidth = 3;
  for (let r = 0; r < m; r++) {
    const kq = (t - 0.08 - r * 0.14) / 0.75;
    if (kq <= 0 || kq >= 1) continue;
    ctx.globalAlpha = 0.8 * (1 - kq);
    ctx.strokeStyle = r ? "#fff2b0" : "#ffd84a";
    ctx.beginPath(); ctx.ellipse(x, y + 6 * u, (22 + 100 * _eo(kq)) * u, (12 + 56 * _eo(kq)) * u, 0, 0, Math.PI * 2); ctx.stroke();
  }
}

// ---------- başlatma, çizim ----------

// Efekti başlatır. x, y: çıkış noktası (dünya); tur 0-9; rut 0-3 (nadirlik); tohum: parçacık sabitleri; u: boyut çarpanı.
function sandikEfektBaslat(x, y, tur, rut = 0, tohum = "", u = 1, now = performance.now()) {
  tur = ((Math.floor(tur) % 10) + 10) % 10;
  rut = Math.max(0, Math.min(3, Math.floor(rut) || 0));
  sefHazirla();
  let e;
  if (SEF.liste.length >= SEF.max) e = SEF.liste.shift();
  else e = SEF.havuz.pop() || { r: new Float32Array(SEF.parca * 6) };
  const az = typeof aeAzHareket === "function" && aeAzHareket();
  e.tur = tur; e.x = x; e.y = y; e.bas = now; e.rut = rut; e.az = az;
  e.u = u * SEF.carpan[rut];
  e.sure = az ? 0.7 : SEF.sure[tur] * (1 + 0.12 * rut);
  e.n = Math.min(SEF.parca, Math.round(SEF_N[tur] * (1 + 0.2 * rut)));
  const ts = tohum + "|" + tur;
  for (let i = 0, L = e.r.length; i < L; i++) e.r[i] = sefRnd(ts, i);
  SEF.liste.push(e);
  SEF.say++;
  return e;
}

function sandikEfektCiz(ctx, now = performance.now()) {
  if (typeof game === "object" && game) sandikEfektTara(now);
  const L = SEF.liste;
  if (!L.length) return;
  for (let i = L.length - 1; i >= 0; i--) {
    const e = L[i], t = (now - e.bas) / 1000;
    if (t >= e.sure) { L.splice(i, 1); SEF.havuz.push(e); continue; }
    if (t < 0) continue;
    const aeEk = typeof aeEkranda === "function" ? aeEkranda(e.x, e.y, 260) : true;
    if (!aeEk) continue;
    const k = t / e.sure, r = e.r;
    ctx.save();
    if (e.az) _sefAz(ctx, e, k, t, e.u, e.x, e.y);
    else {
      SEF_CIZ[e.tur](ctx, e, k, t, e.u, e.x, e.y, e.n, (j, c) => r[j * 6 + c]);
      _sefEkHalka(ctx, e, t, e.u, e.x, e.y);
    }
    ctx.restore();
  }
}

// Sandığın içeriğindeki en yüksek kademe: 0 sıradan, 1 nadir, 2 destansı, 3 efsane
function sandikEfektKademe(s, ev) {
  try {
    const tuz = sandikTuz(), L = game.level || 1, ulke = yolculukUlkeKodu();
    const icerik = sandikIcerik(s.i, tuz, L, ulke, s.bolge), sira = { siradan: 0, nadir: 1, destansi: 2, efsane: 3 };
    let m = 0;
    for (const g of icerik) {
      const deger = g.tur === "silah" ? Object.keys(GUNS).indexOf(g.anahtar) : g.deger;
      m = Math.max(m, sira[sandikKademe(g.tur, deger)] || 0);
    }
    if (!ev && sandikCesit(s) === "mucevher") m = Math.max(m, 1);
    return m;
  } catch (err) { return 0; }
}

// Sandık / ev açıldı: türü ve nadirliği seçip efekti başlatır
function sandikEfektAc(s, ev, now = performance.now()) {
  const tuz = sandikTuz(), L = game.level || 1, ulke = yolculukUlkeKodu();
  let tur = sandikEfektTuru(s.i, tuz, L, ulke);
  if (tur === SEF.son) tur = (tur + 1) % 10; // art arda aynı efekt gelmesin (belirlenimli kayma)
  SEF.son = tur;
  const b = ev ? 90 : SANDIK.turler[sandikCesit(s)].boy;
  const x = ev ? ev.kapi.x : s.x, y = ev ? ev.kapi.y - 28 : s.y - b * 0.3;
  const u = Math.max(0.8, Math.min(1.5, b / 52));
  return sandikEfektBaslat(x, y, tur, sandikEfektKademe(s, ev), `${tuz}|${L}|${ulke}|${s.i}`, u, now);
}

// Her karede: yeni "açık" duruma geçen sandık/ev için efekt. Açılalı 1,5 sn'den eskiyse (çevrimiçi ilk eşitleme) oynamaz.
function sandikEfektTara(now) {
  if (!game) return;
  for (const s of game.sandiklar || []) {
    if (!s.acik || s._efGor) continue;
    s._efGor = 1;
    if (s.tur === "sandik" && now - (s.acZaman || 0) < 1500) sandikEfektAc(s, null, now);
  }
  const ev = game.ev;
  if (ev && ev.acik && !ev._efGor) {
    ev._efGor = 1;
    if (ev.kapi && now - (ev.acZaman || 0) < 1500) sandikEfektAc({ i: 2, bolge: ev.bolge, tur: "ev" }, ev, now);
  }
}

// AZR1c: nadir sandığın mor/altın halkası ve parıltısı (sandik.js › sandikCiz çağırır; gölgenin üstünde, gövdenin altında).
// x, y: sandığın alt orta noktası (dünya); b: sandık boyu; k: görünürlük (düşüş ilerlemesi, açıkken yarı). Önbellekli sprite'lar;
// az harekette sabit parıltı. Yalnız görüntü.
function sandikNadirHaleCiz(ctx, x, y, b, simdi, k = 1) {
  const taban = ctx.globalAlpha * Math.max(0, Math.min(1, Number.isFinite(k) ? k : 1));
  if (!(taban > 0.01)) return;
  sefHazirla();
  const az = typeof aeAzHareket === "function" && aeAzHareket();
  const ts = (simdi || 0) / 1000, nabiz = az ? 0.5 : 0.5 + 0.5 * Math.sin(ts * 3);
  ctx.save();
  // yumuşak mor ışık
  ctx.globalCompositeOperation = _LIGHT;
  _sefG(ctx, "mor", x, y - b * 0.4, b * (0.95 + 0.1 * nabiz), taban * (0.3 + 0.2 * nabiz));
  // zeminde mor dış, altın iç halka
  ctx.globalCompositeOperation = _NORMAL;
  ctx.globalAlpha = taban * 0.85;
  ctx.lineWidth = 3; ctx.strokeStyle = `rgb(${SEF.renk.mor})`;
  ctx.beginPath(); ctx.ellipse(x, y - 2, b * 0.7, b * 0.21, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = 2; ctx.strokeStyle = `rgb(${SEF.renk.altin})`;
  ctx.beginPath(); ctx.ellipse(x, y - 2, b * 0.58, b * 0.16, 0, 0, Math.PI * 2); ctx.stroke();
  // halkada dönüp hafifçe yükselen yıldızlar
  ctx.globalCompositeOperation = _LIGHT;
  const n = az ? 2 : 5;
  for (let i = 0; i < n; i++) {
    const a = (az ? 0 : ts * 0.9) + i * Math.PI * 2 / n;
    const yuk = az ? 0 : (0.5 + 0.5 * Math.sin(ts * 2 + i * 1.7)) * b * 0.25;
    const parla = az ? 0.8 : 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(ts * 4 + i * 2.1));
    _sefS(ctx, "y", i % 2 ? "altin" : "mor", x + Math.cos(a) * b * 0.66, y - 2 + Math.sin(a) * b * 0.19 - yuk, 6, taban * parla);
  }
  ctx.restore();
}
