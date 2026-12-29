// Hayalet Avcıları SLH3: süper atış. Her silahın (12 karakter imza silahı + 8 envanter silahı) kendi süper atış olasılığı, 3 kademesi,
// hasar çarpanı ve süper davranışı vardır. Hesap burada (saf, tohumlu), oyuna bağlantı game.js'te (fireProjectile, vuruş döngüsü,
// drawProjectile). Görsel: kademe başına 6 ChatGPT sprite'ı (super-t<k>-isik|halka|yildiz|parca1|parca2|iz; inci beyazı, kodla silah
// rengine boyanır) + kodla hareket. Ses: 12 ElevenLabs efekti (ses-sentez.js: superEnerji ... superPatlaBuyuk).
// DENGE: süper hasarı yalnız çarpanla gelir; ikinci hedefler (delen ok, sekme, zincir) ayrıca sayılır (SUPER_EK). Silah başına ortalama
// DPS artışı p × Σ q_k × (çarpan_k − 1 + ek_k) en kötü durumda ≤ %15 (test/slh3.test.mjs). Ağ: olay alanları değişmez; yalnız vuranın
// cihazı zarı atar, hasar mevcut "hit.dmg" alanıyla gider.
"use strict";

// tur: sok (şok dalgası), delen (delip geçen ok), yagmur (parçacık yağmuru), sekme (sekip ikinci hayalete), zincir (enerji zinciri),
// patlama (parlak patlama). p: atış başına süper olasılığı; q: kademe olasılıkları (1,2,3; toplam 1); m: hasar çarpanları; renk: boya (r,g,b).
const SUPER_PROFIL = {
  // karakter imza silahları
  kinkin:   { tur: "zincir",  p: 0.08,  q: [0.70, 0.25, 0.05], m: [1.5, 2.0, 3.0], renk: "103,232,249" },
  veryi:    { tur: "sok",     p: 0.13,  q: [0.55, 0.33, 0.12], m: [1.4, 1.8, 2.6], renk: "251,146,60" },
  kornet:   { tur: "yagmur",  p: 0.10,  q: [0.65, 0.27, 0.08], m: [1.5, 2.0, 2.8], renk: "192,132,252" },
  mark:     { tur: "delen",   p: 0.06,  q: [0.68, 0.25, 0.07], m: [1.3, 1.6, 2.2], renk: "214,184,138" },
  kent:     { tur: "zincir",  p: 0.09,  q: [0.72, 0.22, 0.06], m: [1.4, 1.9, 2.8], renk: "167,139,250" },
  ponko:    { tur: "sekme",   p: 0.068,  q: [0.75, 0.20, 0.05], m: [1.4, 1.8, 2.5], renk: "251,191,36" },
  gul:      { tur: "delen",   p: 0.062, q: [0.60, 0.30, 0.10], m: [1.3, 1.6, 2.2], renk: "244,114,182" },
  rani:     { tur: "sekme",   p: 0.055,  q: [0.70, 0.24, 0.06], m: [1.5, 2.0, 2.8], renk: "253,230,138" },
  beti:     { tur: "yagmur",  p: 0.088,  q: [0.66, 0.27, 0.07], m: [1.5, 2.0, 3.0], renk: "249,168,212" },
  fanatik:  { tur: "sok",     p: 0.04,  q: [0.78, 0.17, 0.05], m: [1.5, 2.0, 3.0], renk: "239,68,68" },
  silsen:   { tur: "yagmur",  p: 0.105,  q: [0.64, 0.28, 0.08], m: [1.5, 2.1, 3.0], renk: "134,239,172" },
  sercin:   { tur: "delen",   p: 0.072,  q: [0.72, 0.22, 0.06], m: [1.3, 1.6, 2.2], renk: "254,243,199" },
  // envanter silahları
  baloncuk: { tur: "patlama", p: 0.05,  q: [0.80, 0.15, 0.05], m: [1.5, 2.0, 3.0], renk: "147,197,253" },
  lazer:    { tur: "zincir",  p: 0.075,  q: [0.70, 0.25, 0.05], m: [1.5, 2.0, 3.0], renk: "248,113,113" },
  yesil:    { tur: "patlama", p: 0.095,  q: [0.65, 0.28, 0.07], m: [1.5, 2.0, 3.0], renk: "74,222,128" },
  pompali:  { tur: "sekme",   p: 0.065, q: [0.60, 0.30, 0.10], m: [1.5, 2.1, 3.0], renk: "229,231,235" },
  bazuka:   { tur: "sok",     p: 0.15,  q: [0.50, 0.35, 0.15], m: [1.4, 1.8, 2.4], renk: "253,186,116" },
  yildiz:   { tur: "patlama", p: 0.058,  q: [0.70, 0.22, 0.08], m: [1.4, 1.8, 2.6], renk: "253,224,71" },
  ejder:    { tur: "patlama", p: 0.11,  q: [0.62, 0.28, 0.10], m: [1.5, 2.0, 2.6], renk: "251,146,60" },
  gokkusagi:{ tur: "zincir",  p: 0.085,  q: [0.60, 0.30, 0.10], m: [1.5, 2.0, 2.8], renk: "192,132,252" },
  // BMR1: gösteri atış başına bir kez (pervane.js)
  bumerang: { tur: "patlama", p: 0.09,  q: [0.68, 0.25, 0.07], m: [1.4, 1.8, 2.5], renk: "253,186,116" },
  pervane:  { tur: "yagmur",  p: 0.07,  q: [0.70, 0.23, 0.07], m: [1.4, 1.8, 2.5], renk: "190,242,100" },
  testere:  { tur: "sok",     p: 0.10,  q: [0.66, 0.26, 0.08], m: [1.4, 1.8, 2.4], renk: "196,181,253" },
};
// İkinci hedefler (kademe başına, ana vuruşun temel hasarı = 1 birim): delen ok ikinci hedefe de ÇARPANLI hasar verir; sekme 1/1/2 sekme
// temel hasarla; zincir 1/2/3 ark × 0,4 hasar; şok, patlama, yağmur yalnız görsel + geri itme.
const SUPER_SEKME = [1, 1, 2];
const SUPER_ZINCIR = [1, 2, 3];
const SUPER_ZINCIR_PAY = 0.4;
function superEk(tur, m) {
  if (tur === "delen") return [m[0], m[1], m[2]];
  if (tur === "sekme") return SUPER_SEKME.slice();
  if (tur === "zincir") return SUPER_ZINCIR.map((n) => n * SUPER_ZINCIR_PAY);
  return [0, 0, 0];
}
// Ortalama DPS artışı (oran). enKotu=false: yalnız ana hedef; true: ikinci hedefler her zaman var.
function superDpsArtisi(anahtar, enKotu) {
  const pr = SUPER_PROFIL[anahtar];
  if (!pr) return 0;
  const ek = enKotu ? superEk(pr.tur, pr.m) : [0, 0, 0];
  let e = 0;
  for (let i = 0; i < 3; i++) e += pr.q[i] * (pr.m[i] - 1 + ek[i]);
  return pr.p * e;
}

// Tohumlu zar (xorshift32; sistem rastgelesi kullanılmaz). Tohum açılışta saatten gelir; superTohumla(n) sınama için sabitler.
let _superDurum = (0x9e3779b9 ^ (Math.floor(typeof performance !== "undefined" ? performance.now() * 1000 : 1) | 0) ^ (Date.now() | 0)) >>> 0 || 1;
function superTohumla(n) { _superDurum = (n >>> 0) || 1; }
function superRnd() {
  let x = _superDurum;
  x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0;
  _superDurum = x || 1;
  return _superDurum / 4294967296;
}
// Atış başına bir zar: süper değilse null; süperse { kademe (1-3), carpan, tur, anahtar }.
function superKarar(anahtar, rnd) {
  if (!SUPER_PROFIL[anahtar] && typeof silahTaban === "function") anahtar = silahTaban(anahtar); // AZR4: nadir silah taban profilini kullanır
  const pr = SUPER_PROFIL[anahtar];
  if (!pr) return null;
  // Otomatik sınamada (WebDriver) süper kapalıdır: mevcut hasar sınamaları kesin kalsın; test/slh3.test.mjs window.SUPER_ACIK = true ile açar.
  if (!rnd && typeof navigator !== "undefined" && navigator.webdriver && !window.SUPER_ACIK) return null;
  const r = rnd || superRnd;
  if (r() >= pr.p * (typeof avciTakiCarpan === "function" ? avciTakiCarpan("super") : 1)) return null; // AZR4: Yıldız Tozu takısı
  const u = r();
  const kademe = u < pr.q[0] ? 1 : u < pr.q[0] + pr.q[1] ? 2 : 3;
  return { kademe, carpan: pr.m[kademe - 1], tur: pr.tur, anahtar };
}

// Boss dengesi (BOS5): süper çarpanı boss'a en çok DENGE.bossSuperTavan (1,5) kadar uygulanır; kademe 3 de boss'ta 1,5× olur.
function superBossTavan() { return (typeof DENGE !== "undefined" && DENGE.bossSuperTavan) || 1.5; } // SUPER_BOSS_TAVAN
function superBossCarpan(carpan, g) { return g && g.isBoss ? Math.min(carpan, superBossTavan()) : carpan; }
// Vuruşta kullanılacak hasar: boss'a çarpan tavanlanır (p.dmg çarpanlı hasardır)
function superVurusHasari(p, g) { return p.sup && p.supCarpan > 1 ? p.dmg / p.supCarpan * superBossCarpan(p.supCarpan, g) : p.dmg; }

// ---- Ses ----
const SUPER_SES = {
  zincir: ["superEnerji", "superEnerji", "superYildirim"],
  delen: ["superYay", "superYay", "superOk"],
  yagmur: ["superKristal", "superKristal", "superKristalYagmur"],
  sekme: ["superSekme", "superSekme", "superSekmeBuyuk"],
  sok: ["superSok", "superSok", "superSokBuyuk"],
  patlama: ["superPatla", "superPatla", "superPatlaBuyuk"],
};
const SUPER_PERDE = [[0.97, 1.12], [0.84, 0.95], [0.94, 1.04]];
function superSesAdi(tur, kademe) { return (SUPER_SES[tur] || SUPER_SES.patlama)[kademe - 1]; }
function superSes(sup) {
  if (!sup || typeof audio === "undefined") return false;
  const ad = superSesAdi(sup.tur, sup.kademe);
  return typeof audio[ad] === "function" ? audio[ad](1, SUPER_PERDE[sup.kademe - 1]) : false;
}

// EFR1: süper atışta avcının efor nidası (kademe 1-2 kısa, 3 büyük). Efekt sesinden kısık; ortak 250 ms ara, aynı anda en çok 2 nida.
const EFOR_SES = { kinkin: "eforKinkin", veryi: "eforVeryi", kornet: "eforKornet", mark: "eforMark", kent: "eforKent", ponko: "eforPonko", gul: "eforGul", rani: "eforRani", beti: "eforBeti", fanatik: "eforFanatik", silsen: "eforSilsen", sercin: "eforSercin" };
const EFOR_CARP = [0.865, 1, 1];        // kademe 1: 0,45 (0,52 × 0,865), kademe 2: 0,52, kademe 3 (Buyuk): 0,60
const EFOR_PERDE = [0.97, 1.03];
const EFOR_ORTAK_BOSLUK = 250;         // ms, herhangi iki efor nidası arası
const EFOR_MAKS = 2;                    // aynı anda çalan en çok nida
const EFOR_SURE = [700, 700, 1100];     // ms, kademe başına nidanın çalma süresi (eşzamanlılık sayımı için)
const _efor = { son: -1e9, bitisler: [] };
function eforSesAdi(charKey, kademe) { const ad = EFOR_SES[charKey]; if (!ad) return null; return kademe >= 3 ? ad + "Buyuk" : ad; }
function eforSes(charKey, sup, simdi) {
  if (!sup || typeof audio === "undefined") return false;
  const ad = eforSesAdi(charKey, sup.kademe);
  if (!ad || typeof audio[ad] !== "function") return false;
  const t = (typeof simdi === "number") ? simdi : performance.now();
  if (t - _efor.son < EFOR_ORTAK_BOSLUK) return false;
  _efor.bitisler = _efor.bitisler.filter((x) => x > t);
  if (_efor.bitisler.length >= EFOR_MAKS) return false;
  const k = Math.min(3, Math.max(1, sup.kademe | 0));
  const sonuc = audio[ad](EFOR_CARP[k - 1], EFOR_PERDE);
  if (sonuc === false) return false;
  _efor.son = t;
  _efor.bitisler.push(t + EFOR_SURE[k - 1]);
  return true;
}
function eforSifirla() { _efor.son = -1e9; _efor.bitisler.length = 0; }

// ---- Görünüm ----
const SUPER_PARCA_SINIR = 48;         // aynı anda en çok efekt parçası
const SUPER_OLCEK = [1.25, 1.5, 1.85]; // mermi boyu çarpanı
const SUPER_ISIK = [30, 44, 64];       // mermi çevresi ışık boyu (px)
const SUPER_IZ = [34, 52, 76];         // mermi arkası iz boyu (px)
const SUPER_ISIK_KUTU = [34, 52, 80];  // vuruş ışığı boyu
const SUPER_HALKA = [44, 68, 100];     // vuruş halkası son boyu
const SUPER_PARCA_SAYI = [3, 7, 13];
const SUPER_EFEKT = [];
let _superSay = 0;
const _superBoya = new Map();
function superAz() { return typeof animAzHareket === "function" ? animAzHareket() : !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches); }
function superR(s) { const x = Math.sin(s * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
function superSpriteAdi(kademe, ad) { return `super-t${kademe}-${ad}`; }
function superMermiOlcek(p) { return p && p.sup ? SUPER_OLCEK[p.sup - 1] : 1; }

// Sprite'ı silah rengine boyar (çarpma karışımı + alfa maskesi; önbellekli). Boyama başarısızsa özgün resim.
function superBoyali(im, ad, renk) {
  const an = ad + "|" + renk;
  let c = _superBoya.get(an);
  if (c === undefined) {
    try {
      c = document.createElement("canvas");
      c.width = im.naturalWidth || im.width; c.height = im.naturalHeight || im.height;
      const x = c.getContext("2d");
      x.drawImage(im, 0, 0);
      x.globalCompositeOperation = "multiply";
      x.fillStyle = `rgb(${renk})`;
      x.fillRect(0, 0, c.width, c.height);
      x.globalCompositeOperation = "destination-in";
      x.drawImage(im, 0, 0);
    } catch (e) { c = null; }
    _superBoya.set(an, c);
  }
  return c || im;
}
function superEkle(o) {
  while (SUPER_EFEKT.length >= SUPER_PARCA_SINIR) SUPER_EFEKT.shift();
  SUPER_EFEKT.push(o);
}
// Sprite (ya da resim yoksa kod yedeği) çizer: x,y merkez, b boy, d dönüş
function superSpriteCiz(ctx, kademe, ad, renk, x, y, b, d) {
  const an = superSpriteAdi(kademe, ad);
  const im = typeof gorsel === "function" ? gorsel(an) : null;
  ctx.save();
  ctx.translate(x, y);
  if (d) ctx.rotate(d);
  if (im) {
    const bi = superBoyali(im, an, renk);
    if (typeof resmiKutuyaCiz === "function") resmiKutuyaCiz(ctx, bi, -b / 2, -b / 2, b, b);
    else ctx.drawImage(bi, -b / 2, -b / 2, b, b);
  } else { // resim yüklenmediyse kod yedeği
    if (ad === "halka") { ctx.strokeStyle = `rgba(${renk}, 0.9)`; ctx.lineWidth = Math.max(1.5, b * 0.06); ctx.beginPath(); ctx.arc(0, 0, b * 0.45, 0, 6.2832); ctx.stroke(); }
    else {
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, b * 0.5);
      g.addColorStop(0, `rgba(255,255,255,0.95)`); g.addColorStop(0.35, `rgba(${renk}, 0.8)`); g.addColorStop(1, `rgba(${renk}, 0)`);
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, b * 0.5, 0, 6.2832); ctx.fill();
    }
  }
  ctx.restore();
}

// Uçan süper mermi: çevresinde ışık, arkasında iz ve dönen pırıltılar (kademe arttıkça büyür). Az harekette sabit ışık + iz.
function superMermiCiz(ctx, p) {
  if (!p || !p.sup) return;
  const k = p.sup, pr = SUPER_PROFIL[p.supAnahtar], renk = (pr && pr.renk) || "255,255,255";
  const t = performance.now() / 1000, az = superAz();
  const ang = Math.atan2(p.vy, p.vx), nb = az ? 1 : 1 + 0.12 * Math.sin(t * 14 + p.x * 0.05);
  ctx.save();
  ctx.globalAlpha = 0.85;
  const iz = SUPER_IZ[k - 1];
  ctx.save();
  ctx.translate(p.x, p.y); ctx.rotate(ang); ctx.translate(-iz * 0.42, 0);
  superSpriteCiz(ctx, k, "iz", renk, 0, 0, iz, 0);
  ctx.restore();
  ctx.globalAlpha = 0.9;
  superSpriteCiz(ctx, k, "isik", renk, p.x, p.y, SUPER_ISIK[k - 1] * nb, az ? 0 : t * (1 + k * 0.4));
  if (!az && k >= 2) {
    const n = k === 2 ? 1 : 2;
    for (let i = 0; i < n; i++) {
      const a = t * 6 + i * Math.PI, r = SUPER_ISIK[k - 1] * 0.5;
      superSpriteCiz(ctx, k, "yildiz", renk, p.x + Math.cos(a) * r, p.y + Math.sin(a) * r, 11 + k * 2, t * 4 + i);
    }
  }
  ctx.restore();
}

// Vuruş patlaması (kademe ve türe göre): ışık, halka, parçalar, pırıltılar. Parçacık sayısı SUPER_PARCA_SINIR ile sınırlı.
function superVurusEfekti(x, y, kademe, tur, anahtar, aci, now) {
  const pr = SUPER_PROFIL[anahtar], renk = (pr && pr.renk) || "255,255,255", az = superAz();
  const i = kademe - 1, tohum = ++_superSay * 7.31 + x * 0.013 + y * 0.017, r = (n) => superR(tohum + n * 3.77);
  superEkle({ tur: "isik", x, y, bas: now, sure: az ? 0.25 : 0.32, kademe, renk, b0: SUPER_ISIK_KUTU[i] * 0.5, b1: SUPER_ISIK_KUTU[i], a: 0.95 });
  superEkle({ tur: "halka", x, y, bas: now, sure: az ? 0.3 : (tur === "sok" ? 0.5 : 0.4), kademe, renk, b0: SUPER_HALKA[i] * 0.2, b1: SUPER_HALKA[i] * (tur === "sok" ? 1.5 : 1), a: 0.9 });
  if (az) return;
  if (kademe === 3) superEkle({ tur: "halka", x, y, bas: now + 90, sure: 0.45, kademe, renk, b0: SUPER_HALKA[i] * 0.15, b1: SUPER_HALKA[i] * 1.25, a: 0.7 });
  const n = SUPER_PARCA_SAYI[i];
  for (let j = 0; j < n; j++) {
    const a = ((j + r(10 + j) * 0.7) / n) * 6.2832 + r(2);
    let hiz = 55 + r(20 + j) * 70 + kademe * 18, vx = Math.cos(a) * hiz, vy = Math.sin(a) * hiz, y0 = y;
    let g = 80;
    if (tur === "yagmur") { y0 = y - 40 - r(30 + j) * 24; vx *= 0.25; vy = 90 + r(40 + j) * 70; g = 160; }          // yukarıdan yağar
    else if (tur === "delen" && aci !== undefined) { const s = (j % 2 ? 1 : -1) * 0.55 + (r(50 + j) - 0.5) * 0.4; vx = Math.cos(aci + s) * hiz * 1.2; vy = Math.sin(aci + s) * hiz * 1.2; g = 30; } // ok yönünde saçılır
    else if (tur === "patlama") { vx *= 1.25; vy *= 1.25; }
    superEkle({ tur: "parca", x, y: y0, bas: now + (tur === "yagmur" ? r(60 + j) * 160 : 0), sure: 0.42 + r(70 + j) * 0.22, kademe, renk, vx, vy, g,
      b: 11 + kademe * 3 + r(80 + j) * 5, ad: j % 2 ? "parca2" : "parca1", d: r(90 + j) * 6.28, dh: (r(100 + j) - 0.5) * 10, a: 0.9 });
  }
  const y2 = kademe === 1 ? 1 : kademe === 2 ? 2 : 4;
  for (let j = 0; j < y2; j++) {
    const a = r(110 + j) * 6.28, d = 8 + r(120 + j) * 16 * kademe;
    superEkle({ tur: "yildiz", x: x + Math.cos(a) * d, y: y + Math.sin(a) * d - 4, bas: now + r(130 + j) * 110, sure: 0.36, kademe, renk, b: 12 + kademe * 4, a: 0.9 });
  }
}
// Enerji zinciri: iki nokta arasında çatlak çizgi (kısa ömürlü)
function superSimsekEkle(x0, y0, x1, y1, kademe, anahtar, now) {
  const pr = SUPER_PROFIL[anahtar], renk = (pr && pr.renk) || "255,255,255";
  superEkle({ tur: "sim", x0, y0, x1, y1, bas: now, sure: 0.28, kademe, renk, tohum: ++_superSay });
}

function superEfektiCiz(ctx, e, now) {
  const t = (now - e.bas) / 1000, k = t / e.sure;
  if (k < 0 || k >= 1) return;
  ctx.save();
  if (e.tur === "isik") {
    const b = e.b0 + (e.b1 - e.b0) * (1 - Math.pow(1 - k, 2));
    ctx.globalAlpha = e.a * (1 - k);
    superSpriteCiz(ctx, e.kademe, "isik", e.renk, e.x, e.y, b, k * 1.2);
  } else if (e.tur === "halka") {
    const b = e.b0 + (e.b1 - e.b0) * (1 - Math.pow(1 - k, 3));
    ctx.globalAlpha = e.a * Math.pow(1 - k, 1.4);
    superSpriteCiz(ctx, e.kademe, "halka", e.renk, e.x, e.y, b, 0);
  } else if (e.tur === "parca") {
    const sd = 3, yol = (1 - Math.exp(-sd * t)) / sd;
    const px = e.x + e.vx * yol, py = e.y + e.vy * yol + 0.5 * e.g * t * t, b = e.b * (1 - 0.5 * k);
    ctx.globalAlpha = e.a * Math.min(1, (1 - k) * 1.6);
    superSpriteCiz(ctx, e.kademe, e.ad, e.renk, px, py, b, e.d + e.dh * t);
  } else if (e.tur === "yildiz") {
    const s = Math.sin(k * Math.PI), b = e.b * (0.5 + 0.7 * s);
    ctx.globalAlpha = e.a * s;
    superSpriteCiz(ctx, e.kademe, "yildiz", e.renk, e.x, e.y, b, 0.5 * k);
  } else if (e.tur === "sim") {
    const n = 6, dx = e.x1 - e.x0, dy = e.y1 - e.y0, d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d;
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    for (let kat = 0; kat < 2; kat++) {
      ctx.globalAlpha = (1 - k) * (kat ? 1 : 0.6);
      ctx.strokeStyle = kat ? "#ffffff" : `rgb(${e.renk})`;
      ctx.lineWidth = kat ? 1.2 + e.kademe * 0.4 : 3 + e.kademe;
      ctx.beginPath(); ctx.moveTo(e.x0, e.y0);
      for (let j = 1; j < n; j++) {
        const f = j / n, o = (superR(e.tohum * 5.1 + j * 2.3 + Math.floor(now / 45)) - 0.5) * 14;
        ctx.lineTo(e.x0 + dx * f + nx * o, e.y0 + dy * f + ny * o);
      }
      ctx.lineTo(e.x1, e.y1); ctx.stroke();
    }
  }
  ctx.restore();
}
function superEfektleriCiz(ctx, now) {
  now = now || performance.now();
  for (let i = SUPER_EFEKT.length - 1; i >= 0; i--) {
    const e = SUPER_EFEKT[i];
    if ((now - e.bas) / 1000 >= e.sure) { SUPER_EFEKT.splice(i, 1); continue; }
    superEfektiCiz(ctx, e, now);
  }
}

// ---- Vuruşta davranış (game.js vuruş döngüsünden çağrılır) ----
// Hasar uygulaması game.js'te: superHasar(hayalet, hasar) (çevrimiçi istemcide uzaktanVur, kurucuda doğrudan).
function superEnYakin(x, y, menzil, haric) {
  let en = null, ed = menzil;
  for (const g of game.ghosts) {
    if (g.cikis > 0 || haric.indexOf(g) >= 0) continue;
    const d = Math.hypot(g.x - x, g.y - y);
    if (d < ed) { en = g; ed = d; }
  }
  return en;
}
function superVurus(p, g, now) {
  if (!p || !p.sup || !g) return;
  now = now || performance.now();
  const k = p.sup, tur = p.supTur, birim = p.dmg / (p.supCarpan || 1); // birim: süpersiz tek vuruş hasarı
  const aci = Math.atan2(p.vy, p.vx);
  superVurusEfekti(g.x, g.y, k, tur, p.supAnahtar, aci, now);
  if (tur === "sok" || tur === "patlama") {
    const R = (tur === "sok" ? [70, 95, 130] : [45, 60, 80])[k - 1];
    for (const g2 of game.ghosts) {
      if (g2 === g || g2.cikis > 0) continue;
      const d = Math.hypot(g2.x - g.x, g2.y - g.y);
      if (d < R && typeof vurusGeriIt === "function") for (let n = 0; n < k; n++) vurusGeriIt(g2, g2.x - g.x, g2.y - g.y); // yalnız geri itme: hasar yok
    }
  } else if (tur === "zincir") {
    const kullan = [g]; let onceki = g;
    for (let n = 0; n < SUPER_ZINCIR[k - 1]; n++) {
      const h = superEnYakin(onceki.x, onceki.y, 150 + k * 20, kullan);
      if (!h) break;
      kullan.push(h);
      superSimsekEkle(onceki.x, onceki.y, h.x, h.y, k, p.supAnahtar, now);
      superVurusEfekti(h.x, h.y, 1, "zincir", p.supAnahtar, undefined, now);
      if (typeof superHasar === "function") superHasar(h, birim * SUPER_ZINCIR_PAY);
      onceki = h;
    }
  } else if (tur === "sekme") {
    const kalan = p.supSekme !== undefined ? p.supSekme : SUPER_SEKME[k - 1];
    if (kalan > 0) {
      const hedefler = (p.hits || []).concat([g]);
      const h = superEnYakin(g.x, g.y, 150 + k * 40, hedefler);
      if (h) {
        const a = Math.atan2(h.y - g.y, h.x - g.x), hiz = 520;
        game.projectiles.push({ x: g.x, y: g.y, yeni: true, vx: Math.cos(a) * hiz, vy: Math.sin(a) * hiz, life: 0.6, dmg: birim,
          charKey: p.charKey, gun: p.gun, pierce: 0, hits: hedefler, oyuncuMermisi: true, atBot: false,
          sup: k, supTur: "sekme", supAnahtar: p.supAnahtar, supCarpan: 1, supSekme: kalan - 1, k: 0.85 });
      }
    }
  }
}
