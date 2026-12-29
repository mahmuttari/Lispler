// Hayalet Avcıları 3.20.0 — ek animasyonlar (anim-ek.js).
// Amaç: oyundaki her eylem görsel bir karşılık bulsun (ek cephane silahları, karakter güçleri, mermiler, olaylar).
// Kural: yalnız GÖRÜNTÜ. Hasar, hız, çarpışma ve çevrimiçi eşitleme değişmez; burada hiçbir ağ alanı yoktur.
// ChatGPT kareleri geldikçe aynı adlarla (an-<ad>-<n>) otomatik kullanılır; kare yoksa kod çizimi çalışır.
// Yardımcılar gorsel.js (animHazir/animDongu/animBirKez/animCiz/animGovdeCiz) ve anim.js (animEfektEkle) ile paylaşılır.

const AE = {
  efektler: [],   // kod çizimi efektleri (en çok 40)
  ekran: [],      // parlama, vinyet, bölüm yazısı
  sars: { bas: 0, sure: 0, guc: 0 },
};

function aeAzHareket() {
  return typeof animAzHareket === "function" ? animAzHareket()
    : !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
}

// Deterministik sahte rastgele (kare başına aynı değer): yıldırımın titremesi 50 ms'de bir yenilenir
function aeRast(seed) { const x = Math.sin(seed * 127.1 + 0.7) * 43758.5453; return x - Math.floor(x); }

function aeEkle(tur, x, y, secenek = {}) {
  if (AE.efektler.length >= 40) AE.efektler.shift(); // en eskiyi düşür (performans)
  AE.efektler.push({
    tur, x, y, bas: secenek.now ?? performance.now(), sure: secenek.sure || 0.5,
    renk: secenek.renk || "255, 255, 255", boyut: secenek.boyut || 40,
    hedefX: secenek.hedefX, hedefY: secenek.hedefY, metin: secenek.metin, ek: secenek.ek,
  });
  return AE.efektler[AE.efektler.length - 1];
}

// ---- Ekran efektleri: sarsıntı, parlama, vinyet, bölüm yazısı ----
function aeSarsinti(sure = 0.25, guc = 6) {
  if (aeAzHareket()) return;
  const simdi = performance.now(), kalan = AE.sars.bas + AE.sars.sure - simdi;
  if (kalan > 0 && AE.sars.guc * (kalan / AE.sars.sure) >= guc) return; // süren daha güçlü sarsıntı varsa küçüğü onu kesmez (art arda patlamada)
  AE.sars = { bas: performance.now(), sure: Math.max(0.05, sure) * 1000, guc };
}
function aeSarsintiOfset(now = performance.now()) {
  if (aeAzHareket()) return { x: 0, y: 0 };
  const k = (now - AE.sars.bas) / AE.sars.sure;
  if (!(k >= 0 && k < 1)) return { x: 0, y: 0 };
  const g = AE.sars.guc * (1 - k);
  return { x: Math.sin(now / 17.0) * g, y: Math.cos(now / 13.0) * g };
}
function aeParlama(sure = 0.25, renk = "255, 255, 255") {
  if (aeAzHareket()) return;
  AE.ekran.push({ tur: "parlama", bas: performance.now(), sure: sure * 1000, renk });
}
function aeVinyet(sure = 0.3, renk = "239, 68, 68") {
  if (aeAzHareket()) return;
  AE.ekran.push({ tur: "vinyet", bas: performance.now(), sure: sure * 1000, renk });
}
function aeBanner(metin, sure = 1200) {
  AE.ekran.push({ tur: "banner", bas: performance.now(), sure, metin });
}

function aeEkranEfektleriCiz(ctx, now = performance.now()) {
  const W = (typeof game === "object" && game && game.W) || 800;
  const H = (typeof game === "object" && game && game.H) || 400;
  for (let i = AE.ekran.length - 1; i >= 0; i--) {
    const e = AE.ekran[i];
    const k = (now - e.bas) / e.sure;
    if (k >= 1) { AE.ekran.splice(i, 1); continue; }
    if (k < 0) continue;
    ctx.save();
    if (e.tur === "parlama") {
      ctx.globalAlpha = (1 - k) * 0.8;
      ctx.fillStyle = `rgb(${e.renk})`;
      ctx.fillRect(0, 0, W, H);
    } else if (e.tur === "vinyet") {
      const gr = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.28, W / 2, H / 2, Math.max(W, H) * 0.75);
      gr.addColorStop(0, `rgba(${e.renk}, 0)`);
      gr.addColorStop(1, `rgba(${e.renk}, ${0.55 * (1 - k)})`);
      ctx.fillStyle = gr;
      ctx.fillRect(0, 0, W, H);
    } else if (e.tur === "banner") {
      const giris = Math.min(1, k / 0.18), cikis = Math.max(0, (k - 0.75) / 0.25);
      const sc = aeAzHareket() ? 1 : 0.55 + 0.45 * (1 - Math.pow(1 - giris, 3));
      ctx.globalAlpha = Math.min(1, giris * 2) * (1 - cikis);
      ctx.translate(W / 2, H * 0.22);
      ctx.scale(sc, sc);
      ctx.textAlign = "center";
      ctx.font = "900 30px Baloo 2, Nunito, sans-serif";
      ctx.lineWidth = 6; ctx.strokeStyle = "rgba(0,0,0,0.65)";
      ctx.strokeText(e.metin, 0, 0);
      const gr = ctx.createLinearGradient(0, -24, 0, 12);
      gr.addColorStop(0, "#fff7cc"); gr.addColorStop(1, "#fbbf24");
      ctx.fillStyle = gr;
      ctx.fillText(e.metin, 0, 0);
    }
    ctx.restore();
  }
}

// ---- Renkli kare (beyaz kareyi karakter rengine boyar; kare+renk başına önbellek) ----
const _aeRenkKare = {}, _aeKodTuval = {};
// ham: yalnız boyalı kare (aeKareCiz dönüşümü kendisi uygular). K sınıfı halka (tip "aura", guc-aura) için ham olmayan çağrı, çağıranın
// doğrudan drawImage yaptığı kopyayı verir: ölçek ve alfa nabzı kopyaya gömülür (çağıran kodu değişmeden hareket sürer).
function aeRenkliKare(ad, i, renk, ham = false) {
  const K = !ham && !aeAzHareket() && typeof animKodVar === "function" ? animKodVar(ad) : null;
  if (K && K.tip === "aura") {
    const ham1 = aeRenkliKare(ad, i, renk, true);
    if (!ham1) return null;
    const W = ham1.width, H = ham1.height, ak = `${ad}|${renk}`;
    let cv = _aeKodTuval[ak];
    if (!cv || cv.width !== W || cv.height !== H) { cv = _aeKodTuval[ak] = document.createElement("canvas"); cv.width = W; cv.height = H; }
    const sn = _kodSnAl(ad, i), dilim = Math.floor(sn * 30); // nabız yavaş: kopya saniyede 30 kez tazelenir (aynı dilimde aynı kopya)
    if (cv.__dilim === dilim && cv.__ham === ham1) return cv;
    cv.__dilim = dilim; cv.__ham = ham1;
    const x = cv.getContext("2d");
    x.clearRect(0, 0, W, H);
    _kodHesapla(K, sn, i, 0, W, H);
    const pv = K.pivot || [0.5, 0.5], px = W * pv[0], py = H * pv[1];
    x.save();
    x.globalAlpha = _kd.alfa;
    x.translate(px, py); x.scale(_kd.sx, _kd.sy); x.translate(-px, -py);
    x.drawImage(ham1, 0, 0);
    x.restore();
    if (K.kivilcim) _kodKivilcimlar(x, K, _kd.u, 1, 0, 0, W, H, renk); // gerçek kare başına: kıvılcımlar karakter renginde
    return cv;
  }
  // K sınıfı anahtarlarda (gorsel.js ANIM_KOD) tek kare vardır: istenen numara yok sayılır, tablodaki kare boyanır
  const kodKare = typeof animKodKare === "function" ? animKodKare(ad) : 0;
  const anahtar = `${ad}|${kodKare || i}|${renk}`;
  if (_aeRenkKare[anahtar]) return _aeRenkKare[anahtar];
  const im = typeof gorsel === "function" ? gorsel(`an-${ad}-${kodKare || i}`) : null;
  if (!im) return null;
  const W = im.naturalWidth || im.width, H = im.naturalHeight || im.height;
  if (!W || !H) return null;
  const cv = document.createElement("canvas");
  cv.width = W; cv.height = H;
  const x = cv.getContext("2d");
  x.drawImage(im, 0, 0);
  x.globalCompositeOperation = "source-atop";
  x.fillStyle = renk;
  x.fillRect(0, 0, W, H);
  return (_aeRenkKare[anahtar] = cv);
}

function aeGucRengi(charKey) {
  try {
    const idx = (save && save.selectedCostume && save.selectedCostume[charKey]) || 0;
    const kos = COSTUMES[charKey] && COSTUMES[charKey][idx];
    if (kos && kos.body) return kos.body;
    return (CHARACTERS[charKey] && CHARACTERS[charKey].color.body) || "#fde047";
  } catch (_) { return "#fde047"; }
}

// ---- Kod efektlerinin çizimi ----
function aeKareCiz(ctx, ad, k, x, y, boyut, renk) {
  const kare = typeof animBirKez === "function" ? animBirKez(ad, k) : 0;
  if (!kare) return false;
  if (renk && typeof aeRenkliKare === "function") {
    const im = aeRenkliKare(ad, kare, renk, true);
    if (im) {
      const K = typeof animKodVar === "function" ? animKodVar(ad) : null; // K sınıfı: renkli kare de kod dönüşümüyle
      if (K && K.tip !== "sabit" && !aeAzHareket()) {
        _kg.im = im; _kg.mod = 1; _kg.ix = x - boyut / 2; _kg.iy = y - boyut / 2; _kg.iw = boyut; _kg.ih = boyut;
        _kodCiz(ctx, K, performance.now() / 1000 + k, kare, x - boyut / 2, y - boyut / 2, boyut, boyut);
      } else ctx.drawImage(im, x - boyut / 2, y - boyut / 2, boyut, boyut);
      return true;
    }
  }
  return typeof animCiz === "function" ? animCiz(ctx, ad, kare, x - boyut / 2, y - boyut / 2, boyut, boyut) : false;
}

function aeYildiz(ctx, x, y, r) { if (typeof animYildiz === "function") animYildiz(ctx, x, y, r); }

function aeEfektleriCiz(ctx, now = performance.now()) {
  for (let i = AE.efektler.length - 1; i >= 0; i--) {
    const e = AE.efektler[i];
    const k = (now - e.bas) / 1000 / e.sure;
    if (k >= 1) { AE.efektler.splice(i, 1); continue; }
    if (k < 0) continue;
    ctx.save();
    if (e.tur === "sifa") aeSifaCiz(ctx, e, k);
    else if (e.tur === "hasar") aeHasarCiz(ctx, e, k);
    else if (e.tur === "duman") aeDumanCiz(ctx, e, k);
    else if (e.tur === "simsek") aeSimsekCiz(ctx, e, k, now);
    else if (e.tur === "seviye") aeSeviyeCiz(ctx, e, k);
    else if (e.tur === "guc-patlama") aeGucPatlamaCiz(ctx, e, k);
    else if (e.tur === "gorunmez") aeGorunmezCiz(ctx, e, k);
    else if (e.tur === "kivilcim") aeKivilcimCiz(ctx, e, k);
    ctx.restore();
  }
}
// ---- Tek tek efekt çizimleri ----
function aeSifaCiz(ctx, e, k) {
  const r = 10 + (typeof animYumusak === "function" ? animYumusak(k) : k) * 46;
  ctx.globalAlpha = 1 - k;
  ctx.strokeStyle = "#34d399"; ctx.lineWidth = 4 * (1 - k) + 1;
  ctx.beginPath(); ctx.arc(e.x, e.y, r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = "#f9a8d4"; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(e.x, e.y, r * 0.66, 0, Math.PI * 2); ctx.stroke();
  // Yükselen kalpler ve artı işaretleri
  for (let j = 0; j < 5; j++) {
    const y = e.y - 8 - k * (34 + j * 7) - j * 3;
    const x = e.x + (j - 2) * 13 + Math.sin(k * 6 + j) * 4;
    ctx.globalAlpha = (1 - k) * 0.9;
    if (j % 2 === 0) {
      ctx.fillStyle = "#fb7185";
      const s = 4 + 2 * Math.sin(k * Math.PI);
      ctx.beginPath();
      ctx.moveTo(x, y + s * 0.6);
      ctx.bezierCurveTo(x - s, y - s * 0.4, x - s * 0.5, y - s, x, y - s * 0.45);
      ctx.bezierCurveTo(x + s * 0.5, y - s, x + s, y - s * 0.4, x, y + s * 0.6);
      ctx.fill();
    } else {
      ctx.fillStyle = "#6ee7b7";
      ctx.fillRect(x - 1.5, y - 5, 3, 10); ctx.fillRect(x - 5, y - 1.5, 10, 3);
    }
  }
}

function aeHasarCiz(ctx, e, k) {
  if (typeof animHazir === "function" && animHazir("hasar-patlama")) return; // ChatGPT karesi çizilir
  ctx.globalAlpha = 1 - k;
  ctx.strokeStyle = "#ef4444"; ctx.lineWidth = 3 * (1 - k) + 1;
  for (let j = 0; j < 8; j++) {
    const a = j * (Math.PI / 4) + 0.2;
    const r0 = 8 + k * 18, r1 = 22 + k * 30;
    ctx.beginPath();
    ctx.moveTo(e.x + Math.cos(a) * r0, e.y + Math.sin(a) * r0);
    ctx.lineTo(e.x + Math.cos(a) * r1, e.y + Math.sin(a) * r1);
    ctx.stroke();
  }
  ctx.fillStyle = "#fecaca";
  for (let j = 0; j < 5; j++) {
    const a = j * 1.3 + k * 2;
    aeYildiz(ctx, e.x + Math.cos(a) * (10 + k * 26), e.y + Math.sin(a) * (10 + k * 26), 3 * (1 - k) + 0.5);
  }
}

function aeDumanCiz(ctx, e, k) {
  const r = e.boyut * (0.28 + k * 0.55);
  ctx.globalAlpha = (1 - k) * 0.5;
  ctx.fillStyle = "rgba(203, 213, 225, 0.9)";
  ctx.beginPath(); ctx.arc(e.x, e.y - k * 10, r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "rgba(148, 163, 184, 0.6)";
  ctx.beginPath(); ctx.arc(e.x + r * 0.5, e.y - k * 6, r * 0.62, 0, Math.PI * 2); ctx.fill();
}

// Yıldırım: ekranın üstünden hayalete inen, 50 ms'de bir yeniden titreyen parlayan kırık çizgi
function aeSimsekCiz(ctx, e, k, now) {
  const bas = (typeof game === "object" && game && game.camera) ? game.camera.y - 8 : e.hedefY - 260;
  const hx = e.hedefX ?? e.x, hy = e.hedefY ?? e.y;
  if (typeof animHazir === "function" && animHazir("simsek")) {
    const kare = (typeof animBirKez === "function") ? animBirKez("simsek", k) : 0;
    if (kare) {
      ctx.globalAlpha = 1 - k * 0.6;
      const boy = Math.max(60, hy - bas), en = 42;
      animCiz(ctx, "simsek", kare, hx - en / 2, bas, en, boy, true);
      return;
    }
  }
  const dilim = Math.floor(now / 50);
  ctx.globalAlpha = (1 - k) * 0.95;
  ctx.lineJoin = "round";
  for (let kat = 0; kat < 2; kat++) {
    ctx.strokeStyle = kat === 0 ? "rgba(191, 219, 254, 0.55)" : "#ffffff";
    ctx.lineWidth = kat === 0 ? 6 : 2;
    if (kat === 1 && ctx.shadowBlur !== undefined) { ctx.shadowColor = "#7dd3fc"; ctx.shadowBlur = 8; }
    ctx.beginPath();
    ctx.moveTo(hx + (aeRast(dilim) - 0.5) * 10, bas);
    const n = 7;
    for (let s = 1; s < n; s++) {
      const t = s / n;
      const y = bas + (hy - bas) * t;
      const genlik = 14 * Math.sin(t * Math.PI);
      ctx.lineTo(hx + (aeRast(dilim + s * 7.3) - 0.5) * 2 * genlik, y);
    }
    ctx.lineTo(hx, hy);
    ctx.stroke();
  }
  ctx.shadowBlur = 0;
  // Çarpma parlaması
  ctx.globalAlpha = (1 - k) * 0.8;
  const gr = ctx.createRadialGradient(hx, hy, 0, hx, hy, 26);
  gr.addColorStop(0, "rgba(255,255,255,0.95)");
  gr.addColorStop(0.4, "rgba(125,211,252,0.6)");
  gr.addColorStop(1, "rgba(125,211,252,0)");
  ctx.fillStyle = gr;
  ctx.beginPath(); ctx.arc(hx, hy, 26, 0, Math.PI * 2); ctx.fill();
}

function aeSeviyeCiz(ctx, e, k) {
  // Seviye rozeti: resim varsa yukarı süzülerek çizilir (az harekette sabit)
  if (typeof gorselKutuya === "function" && typeof gorsel === "function" && gorsel("ui-seviye")) {
    const cy = e.y - (aeAzHareket() ? 78 : 78 + 14 * k);
    ctx.save();
    ctx.globalAlpha = 1 - k;
    gorselKutuya(ctx, "ui-seviye", e.x - 36, cy - 36, 72, 72);
    ctx.restore();
  }
  if (typeof animHazir === "function" && animHazir("seviye-atla")) return; // ChatGPT karesi çizilir
  ctx.globalAlpha = 1 - k;
  const r = 12 + k * 70;
  ctx.strokeStyle = "#fde047"; ctx.lineWidth = 4 * (1 - k) + 1;
  ctx.beginPath(); ctx.arc(e.x, e.y, r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = "#a78bfa"; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(e.x, e.y, r * 0.62, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = "#fef9c3";
  for (let j = 0; j < 8; j++) {
    const a = j * (Math.PI / 4) + k * 2;
    aeYildiz(ctx, e.x + Math.cos(a) * r, e.y + Math.sin(a) * r, 4 * (1 - k) + 0.5);
  }
}

function aeGucPatlamaCiz(ctx, e, k) {
  if (e.ek === "kare") { // beyaz kare karakter rengine boyanır
    const kare = typeof animBirKez === "function" ? animBirKez("guc-patlama", k) : 0;
    const im = kare ? aeRenkliKare("guc-patlama", kare, `rgb(${e.renk})`) : null;
    if (im) {
      ctx.globalAlpha = 1 - k * 0.7;
      const b = e.boyut || 120;
      ctx.drawImage(im, e.x - b / 2, e.y - b / 2, b, b);
      return;
    }
  }
  const renk = e.renk || "253, 224, 71";
  const r = 10 + (typeof animYumusak === "function" ? animYumusak(k) : k) * 64;
  ctx.globalAlpha = 1 - k;
  ctx.strokeStyle = `rgb(${renk})`; ctx.lineWidth = 5 * (1 - k) + 1;
  ctx.beginPath(); ctx.arc(e.x, e.y, r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,255,0.8)"; ctx.lineWidth = 2;
  for (let j = 0; j < 12; j++) {
    const a = j * (Math.PI / 6) + 0.15;
    ctx.beginPath();
    ctx.moveTo(e.x + Math.cos(a) * (r * 0.5), e.y + Math.sin(a) * (r * 0.5));
    ctx.lineTo(e.x + Math.cos(a) * (r * 1.15), e.y + Math.sin(a) * (r * 1.15));
    ctx.stroke();
  }
}

function aeGorunmezCiz(ctx, e, k) {
  ctx.globalAlpha = (1 - k);
  for (let j = 0; j < 9; j++) {
    const a = j * 0.7 + (e.ek || 0);
    const r = 8 + k * (26 + (j % 3) * 10);
    ctx.fillStyle = j % 2 ? "#e9d5ff" : "#c4b5fd";
    aeYildiz(ctx, e.x + Math.cos(a) * r, e.y + Math.sin(a) * r * 0.7, 3.2 * (1 - k) + 0.4);
  }
}
// ---- Donmuş hayaletin buz kaplaması ----
function aeDonmaBasladi(g, until) {
  if (!g) return;
  g.__aeDonmaBas = performance.now();
  g.__aeDonmaBitis = until;
}
function aeBuzKaplamaCiz(ctx, g, now = performance.now()) {
  const until = (g && g.frozenUntil) || 0;
  if (!g || until <= now) return;
  const s = (g.size || 40) / 40;
  const bas = g.__aeDonmaBas ?? (until - 5000);
  const gecen = now - bas, kalan = until - now;
  ctx.save();
  ctx.translate(g.x, g.y);
  if (gecen < 400 && !aeAzHareket()) {
    if (typeof animHazir === "function" && animHazir("donma")) {
      const kare = animBirKez("donma", gecen / 400);
      if (kare) { animCiz(ctx, "donma", kare, -24 * s, -30 * s, 48 * s, 52 * s); ctx.restore(); return; }
    }
  } else if (kalan < 400) {
    if (typeof animHazir === "function" && animHazir("cozulme")) {
      const kare = animBirKez("cozulme", 1 - kalan / 400);
      if (kare) { animCiz(ctx, "cozulme", kare, -24 * s, -30 * s, 48 * s, 52 * s); ctx.restore(); return; }
    }
    // Kod: çatlayan buz parçaları düşer
    ctx.globalAlpha = Math.min(1, kalan / 400);
    ctx.fillStyle = "rgba(186, 230, 253, 0.55)";
    const n = 5;
    for (let i = 0; i < n; i++) {
      const k = 1 - kalan / 400;
      const px = (-14 + i * 7) * s, py = (6 + k * 26 + (i % 3) * 6) * s;
      ctx.save(); ctx.translate(px, py); ctx.rotate(k * 2 + i);
      ctx.fillRect(-3, -2, 6, 4); ctx.restore();
    }
    ctx.restore();
    return;
  }
  // Sabit buz bloğu (son donma karesi varsa o, yoksa kod)
  if (typeof animHazir === "function" && animHazir("donma") && !aeAzHareket()) {
    const n = animHazir("donma");
    animCiz(ctx, "donma", n, -24 * s, -30 * s, 48 * s, 52 * s);
    ctx.restore();
    return;
  }
  const w = 38 * s, h = 46 * s, r = 9 * s;
  ctx.globalAlpha = 0.72;
  ctx.fillStyle = "rgba(147, 197, 253, 0.55)";
  ctx.beginPath();
  ctx.moveTo(-w / 2 + r, -h + 6 * s);
  ctx.lineTo(w / 2 - r, -h + 6 * s); ctx.quadraticCurveTo(w / 2, -h + 6 * s, w / 2, -h + 6 * s + r);
  ctx.lineTo(w / 2, 10 * s - r); ctx.quadraticCurveTo(w / 2, 10 * s, w / 2 - r, 10 * s);
  ctx.lineTo(-w / 2 + r, 10 * s); ctx.quadraticCurveTo(-w / 2, 10 * s, -w / 2, 10 * s - r);
  ctx.lineTo(-w / 2, -h + 6 * s + r); ctx.quadraticCurveTo(-w / 2, -h + 6 * s, -w / 2 + r, -h + 6 * s);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(224, 242, 254, 0.9)"; ctx.lineWidth = 1.5 * s; ctx.stroke();
  // Parlamalar ve küçük kristaller
  ctx.globalAlpha = 0.85;
  ctx.strokeStyle = "#f0f9ff"; ctx.lineWidth = 2 * s;
  ctx.beginPath(); ctx.moveTo(-w * 0.22, -h * 0.68); ctx.lineTo(-w * 0.1, -h * 0.5); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(w * 0.16, -h * 0.42); ctx.lineTo(w * 0.28, -h * 0.3); ctx.stroke();
  ctx.fillStyle = "#e0f2fe";
  for (let i = 0; i < 3; i++) aeYildiz(ctx, (i - 1) * 9 * s, (-2 + i * 5) * s, 1.8 * s);
  ctx.restore();
}

// ---- Roket: kare varsa döngü, yoksa karikatür roket + titreyen alev ----
function aeRoketGuncelle(e, dt, now = performance.now()) {
  if (e.__aeSonDuman === undefined) e.__aeSonDuman = 0;
  if (now - e.__aeSonDuman >= 40) {
    e.__aeSonDuman = now;
    if (typeof animHazir === "function" && animHazir("duman")) animEfektEkle("kare", e.x, e.y, { ad: "duman", sure: 0.5, boyut: 30 });
    else aeEkle("duman", e.x, e.y, { sure: 0.5, boyut: 26 });
  }
  // PTL1: her 60 ms'de bir kıvılcım (az harekette yalnız duman kalır)
  if (!aeAzHareket() && now - (e.__aeSonKivilcim || 0) >= 60) {
    e.__aeSonKivilcim = now;
    aeEkle("kivilcim", e.x, e.y, { sure: 0.3, boyut: 3, ek: aeRast(now * 0.013 + e.x * 0.1), now });
  }
}
function aeKivilcimCiz(ctx, e, k) {
  const a = (e.ek || 0) * Math.PI * 2, d = 14 * k;
  ctx.globalAlpha = 1 - k;
  ctx.fillStyle = "#fde047";
  aeYildiz(ctx, e.x + Math.cos(a) * d, e.y + Math.sin(a) * d + 18 * k * k, e.boyut * (1 - k) + 0.6);
}
function aeRoketCiz(ctx, e) {
  const aci = Math.atan2(e.vy, e.vx);
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.rotate(aci);
  // PTL1: kalkışta 0,6 → 1,0 ölçekle belirir, uçarken ±2 px yalpalar (konum değişmez; az harekette ikisi de yok)
  const simdi = performance.now();
  if (e.__aeBas === undefined) e.__aeBas = simdi;
  if (!aeAzHareket()) {
    const kk = Math.min(1, (simdi - e.__aeBas) / 150);
    const ol = 0.6 + 0.4 * (typeof animYumusak === "function" ? animYumusak(kk) : kk);
    ctx.translate(0, Math.sin(simdi / 55 + (e.__aeBas % 6.28)) * 2);
    ctx.scale(ol, ol);
  }
  if (typeof animHazir === "function" && animHazir("roket")) {
    const kare = animDongu("roket", performance.now() / 1000, 12);
    if (kare) { animCiz(ctx, "roket", kare, -20, -14, 40, 28); ctx.restore(); return true; }
  }
  // Alev (titrek)
  const fl = 18 + Math.random() * 9;
  const gr = ctx.createLinearGradient(-fl, 0, -2, 0);
  gr.addColorStop(0, "rgba(254, 240, 138, 0)");
  gr.addColorStop(0.45, "rgba(251, 146, 60, 0.9)");
  gr.addColorStop(1, "rgba(220, 38, 38, 1)");
  ctx.fillStyle = gr;
  ctx.beginPath();
  ctx.moveTo(-fl, -5); ctx.quadraticCurveTo(-fl * 0.5, 0, -fl, 5);
  ctx.lineTo(-2, 4); ctx.lineTo(-2, -4); ctx.closePath(); ctx.fill();
  // Gövde ve burun
  ctx.fillStyle = "#f1f5f9";
  ctx.beginPath(); ctx.moveTo(-10, -6); ctx.lineTo(6, -6); ctx.quadraticCurveTo(14, 0, 6, 6); ctx.lineTo(-10, 6);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#475569"; ctx.lineWidth = 1.2; ctx.stroke();
  ctx.fillStyle = "#dc2626";
  ctx.beginPath(); ctx.moveTo(6, -6); ctx.lineTo(15, 0); ctx.lineTo(6, 6); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#64748b";
  ctx.beginPath(); ctx.moveTo(-10, -6); ctx.lineTo(-16, -11); ctx.lineTo(-4, -6); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-10, 6); ctx.lineTo(-16, 11); ctx.lineTo(-4, 6); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#38bdf8";
  ctx.beginPath(); ctx.arc(1, 0, 2.4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  return true;
}

// ---- Karakter gücü: yer aurası, imza izi ve ince zaman halkası ----
function aeGucAuraCiz(ctx, player, power, now = performance.now()) {
  if (!player || !power) return false;
  const charKey = power.type;
  const renk = aeGucRengi(charKey);
  const t = now / 1000;
  const kalan = Math.max(0, power.expires - now);
  const alfa = Math.min(1, kalan / 500);
  ctx.save();
  ctx.globalAlpha = alfa;
  // Yer elipsi (nabız)
  const nabiz = aeAzHareket() ? 1 : 1 + Math.sin(t * 4) * 0.08;
  ctx.strokeStyle = renk; ctx.lineWidth = 3;
  ctx.globalAlpha = alfa * 0.65;
  ctx.beginPath(); ctx.ellipse(player.x, player.y + 30, 34 * nabiz, 12 * nabiz, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.globalAlpha = alfa * 0.22;
  ctx.fillStyle = renk;
  ctx.beginPath(); ctx.ellipse(player.x, player.y + 30, 34 * nabiz, 12 * nabiz, 0, 0, Math.PI * 2); ctx.fill();
  // Yükselen kıvılcımlar
  if (!aeAzHareket()) {
    ctx.globalAlpha = alfa * 0.8;
    for (let i = 0; i < 7; i++) {
      const d = ((t * 0.9 + i * 0.14) % 1);
      const x = player.x + Math.sin(i * 2.1 + t * 2) * 26;
      const y = player.y + 30 - d * 56;
      ctx.fillStyle = renk;
      aeYildiz(ctx, x, y, 2.2 * (1 - d) + 0.6);
    }
  }
  // ChatGPT guc-aura kareleri (beyaz kare boyanır); karakterin kendi imza halkası varsa o kullanılır
  const imza = typeof gorsel === "function" ? gorsel(`guc-imza-${charKey}`) : null;
  if (imza) aeGucImzaHalkaCiz(ctx, imza, player, power, renk, alfa, t, now);
  else if (typeof animHazir === "function" && animHazir("guc-aura") && !aeAzHareket()) {
    const kare = animDongu("guc-aura", t, 8);
    const im = kare ? aeRenkliKare("guc-aura", kare, renk) : null;
    if (im) {
      ctx.globalAlpha = alfa * 0.7;
      ctx.drawImage(im, player.x - 44, player.y - 16, 88, 88);
    }
  }
  aeGucImzaCiz(ctx, player, charKey, renk, t, now);
  ctx.restore();
  return true;
}

// AUR2 (4 Aralık 2026, "güç halkaları daha hareketli olsun; sabit resim dönüyor, resim kod karışık hareketli olsun"): ChatGPT imza
// halkası katmanlı canlanır: açılışta büyüyerek belirir (sıçrama), ana halka döner ve solur, ikinci kopya ters yönde ışıltıyla
// (toplamsal) döner, halka üstünde izli yörünge kıvılcımları ve dönen ışık yayı, ara ara dışa yayılan nabız halkası; son 2 sn'de
// yanıp söner (gücün bittiği belli olur). Az harekette yalnız sabit resim.
function aeGucImzaHalkaCiz(ctx, imza, player, power, renk, alfa, t, now) {
  const boy = 126; // ~1,8 × oyuncunun çizilen boyu (70)
  const cx = player.x, cy = player.y - 6;
  ctx.save();
  ctx.translate(cx, cy);
  if (aeAzHareket()) {
    ctx.globalAlpha = alfa * 0.85;
    resmiKutuyaCiz(ctx, imza, -boy / 2, -boy / 2, boy, boy);
    ctx.restore();
    return;
  }
  const sure = Math.max(1, power.duration || 12000);
  const gecen = Math.max(0, now - (power.expires - sure)) / 1000; // gücün açılışından beri (sn)
  const kalan = (power.expires - now) / 1000;
  // açılış sıçraması: 0,45 sn'de 0,35 → 1,12 → 1 (yay gibi oturur)
  const ac = Math.min(1, gecen / 0.45);
  const sicra = ac < 1 ? 0.35 + 0.77 * Math.sin(ac * Math.PI / 2) : 1 + 0.12 * Math.exp(-(gecen - 0.45) * 7) * Math.cos((gecen - 0.45) * 18);
  const nefes = 1 + Math.sin(t * 3.1) * 0.06;
  const son = kalan < 2 ? 0.45 + 0.55 * Math.abs(Math.cos(kalan * Math.PI * (kalan < 1 ? 5 : 3))) : 1; // bitişe doğru yanıp söner
  const a0 = alfa * son;
  // 1) ana halka: dönüş + soluma
  ctx.save();
  ctx.globalAlpha = a0 * 0.85;
  ctx.rotate(t * 0.9);
  const b1 = boy * sicra * nefes;
  resmiKutuyaCiz(ctx, imza, -b1 / 2, -b1 / 2, b1, b1);
  ctx.restore();
  // 2) ters dönen küçük kopya, toplamsal ışıltı (renkler parlar)
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.globalAlpha = a0 * (0.28 + 0.18 * Math.sin(t * 5.3));
  ctx.rotate(-t * 1.7 + 0.5);
  const b2 = boy * 0.78 * sicra * (2 - nefes);
  resmiKutuyaCiz(ctx, imza, -b2 / 2, -b2 / 2, b2, b2);
  ctx.restore();
  // 3) dönen ışık yayı (halkanın üstünde süpüren parlak kuyruk)
  const R = boy * 0.42 * sicra;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.lineCap = "round";
  const bas = t * 3.4;
  for (let i = 0; i < 6; i++) {
    ctx.globalAlpha = a0 * 0.5 * (1 - i / 6);
    ctx.strokeStyle = i < 2 ? "#ffffff" : renk;
    ctx.lineWidth = 3.2 - i * 0.4;
    ctx.beginPath(); ctx.arc(0, 0, R, bas - i * 0.16, bas - i * 0.16 + 0.17); ctx.stroke();
  }
  // 4) yörünge kıvılcımları: halka üstünde, iz bırakarak, farklı hızlarda
  for (let k = 0; k < 4; k++) {
    const hiz = k % 2 ? -2.2 : 1.6, faz = k * (Math.PI / 2);
    for (let j = 0; j < 4; j++) {
      const a = t * hiz + faz - Math.sign(hiz) * j * 0.12;
      const rr = R * (0.92 + 0.1 * Math.sin(t * 4 + k));
      ctx.globalAlpha = a0 * (0.9 - j * 0.2);
      ctx.fillStyle = j === 0 ? "#ffffff" : renk;
      aeYildiz(ctx, Math.cos(a) * rr, Math.sin(a) * rr, (j === 0 ? 3.2 : 2.2 - j * 0.4) * (1 + 0.25 * Math.sin(t * 9 + k)));
    }
  }
  // 5) nabız halkası: her 1,1 sn'de dışa yayılıp söner
  const np = (gecen % 1.1) / 1.1;
  ctx.globalAlpha = a0 * 0.55 * (1 - np);
  ctx.strokeStyle = renk; ctx.lineWidth = 2.5 * (1 - np) + 0.5;
  ctx.beginPath(); ctx.arc(0, 0, R * (0.7 + np * 0.75), 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
  ctx.restore();
}

function aeGucImzaCiz(ctx, player, charKey, renk, t, now) {
  const x = player.x, y = player.y;
  ctx.globalAlpha = 0.75;
  switch (charKey) {
    case "kinkin": { // hız çizgileri ve art arda izler
      ctx.strokeStyle = "#bfdbfe"; ctx.lineWidth = 2;
      for (let i = 0; i < 3; i++) {
        const oy = -18 + i * 15;
        ctx.beginPath(); ctx.moveTo(x - 26 - i * 7, y + oy); ctx.lineTo(x - 44 - i * 7, y + oy); ctx.stroke();
      }
      ctx.globalAlpha = 0.18; ctx.fillStyle = renk;
      ctx.beginPath(); ctx.ellipse(x - 20, y - 4, 16, 26, 0, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case "veryi": { // kırmızı öfke halesi
      ctx.globalAlpha = 0.35 + 0.15 * Math.sin(t * 8);
      ctx.strokeStyle = "#ef4444"; ctx.lineWidth = 2;
      for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(x, y - 6, 26 + i * 5, t + i, t + i + 1.5); ctx.stroke(); }
      break;
    }
    case "kornet": { // üç yörünge küresi
      for (let i = 0; i < 3; i++) {
        const a = t * 2.5 + i * (Math.PI * 2 / 3);
        ctx.fillStyle = i === 0 ? "#fde047" : "#c084fc";
        ctx.beginPath(); ctx.arc(x + Math.cos(a) * 30, y - 10 + Math.sin(a) * 12, 3.4, 0, Math.PI * 2); ctx.fill();
      }
      break;
    }
    case "mark": { // yakın toplanabilirlere mıknatıs çizgileri
      const pks = (typeof game === "object" && game && game.pickups) || [];
      ctx.strokeStyle = "#34d399"; ctx.lineWidth = 1.4;
      for (let i = 0; i < Math.min(6, pks.length); i++) {
        const p = pks[i];
        ctx.globalAlpha = 0.35 + 0.25 * Math.sin(t * 5 + i);
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(x, y - 8); ctx.stroke();
      }
      break;
    }
    case "kent": { // koyu pelerin parıltısı
      ctx.globalAlpha = 0.3;
      ctx.fillStyle = "#0f172a";
      ctx.beginPath(); ctx.ellipse(x, y - 8, 28, 34, 0, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case "ponko": { // alevli namlu
      if ((player.shootRecoil || 0) > 0.5) {
        ctx.fillStyle = "#fb923c";
        ctx.beginPath(); ctx.arc(x + (player.facing >= 0 ? 34 : -34), y - 4, 6, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#fde047";
        ctx.beginPath(); ctx.arc(x + (player.facing >= 0 ? 30 : -30), y - 4, 3, 0, Math.PI * 2); ctx.fill();
      }
      break;
    }
    case "gul": { // mermi fitili kıvılcımı
      ctx.fillStyle = "#fbbf24";
      for (let i = 0; i < 2; i++) aeYildiz(ctx, x + 20 + i * 8, y - 14 - i * 6, 2.2 + Math.sin(t * 12 + i));
      break;
    }
    case "rani": { // her şifa anında kalp nabzı
      const at = Math.max(0, Math.sin(t * 3));
      ctx.globalAlpha = 0.35 + at * 0.4;
      ctx.fillStyle = "#fb7185";
      ctx.beginPath(); ctx.arc(x, y - 4, 4 + at * 4, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case "beti": { // şeker parıltıları
      for (let i = 0; i < 4; i++) {
        const a = t * 3 + i * 1.6;
        ctx.fillStyle = ["#f43f5e", "#fbbf24", "#22d3ee", "#a855f7"][i];
        ctx.beginPath(); ctx.arc(x + Math.cos(a) * 24, y - 8 + Math.sin(a) * 16, 2.6, 0, Math.PI * 2); ctx.fill();
      }
      break;
    }
    case "silsen": { // taç yaprakları
      ctx.fillStyle = "#fda4af";
      for (let i = 0; i < 6; i++) {
        const a = t * 1.6 + i * (Math.PI / 3);
        ctx.save(); ctx.translate(x + Math.cos(a) * 28, y - 6 + Math.sin(a) * 18); ctx.rotate(a);
        ctx.beginPath(); ctx.ellipse(0, 0, 4, 2, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      }
      break;
    }
    case "sercin": { // tüy izi
      ctx.strokeStyle = "#f1f5f9"; ctx.lineWidth = 1.5;
      for (let i = 0; i < 3; i++) {
        const yy = y + 4 + i * 8, xx = x - 22 - i * 8 + Math.sin(t * 4 + i) * 4;
        ctx.beginPath(); ctx.moveTo(xx, yy); ctx.quadraticCurveTo(xx - 5, yy + 3, xx - 10, yy); ctx.stroke();
      }
      break;
    }
    default: break; // fanatik: mevcut tekme görseli korunur
  }
}
// ---- Görünmezlik: başlangıç/bitiş parıltısı ve titreyen saydamlık ----
function aeGorunmezBasla(px, py, sureMs = 5000) {
  aeEkle("gorunmez", px, py, { sure: 0.5, ek: Math.random() * 6 });
  const simdi = performance.now();
  AE.efektler.push({ tur: "gorunmez", x: px, y: py, bas: simdi + sureMs, sure: 0.5, renk: "196, 181, 253", boyut: 40, ek: 1.3 });
}
function aeGorunmezAlfa(now = performance.now()) {
  if (aeAzHareket()) return 0.4;
  return 0.32 + 0.14 * Math.sin(now / 110);
}
function aeGorunmezParilti(ctx, player, now = performance.now()) {
  if (!player || aeAzHareket()) return;
  const t = now / 1000;
  // ChatGPT görünmezlik parıltısı kareleri (N10): 6 kare/sn döngü, ~1,6 × oyuncu boyu
  if (typeof animHazir === "function" && animHazir("gorunmez-parilti")) {
    const kare = animDongu("gorunmez-parilti", t, 6);
    if (kare) {
      const boy = 1.6 * 70;
      ctx.save();
      ctx.globalAlpha = 0.8;
      animCiz(ctx, "gorunmez-parilti", kare, player.x - boy / 2, player.y - boy / 2 - 4, boy, boy);
      ctx.restore();
      return;
    }
  }
  ctx.save();
  ctx.globalAlpha = 0.8;
  for (let i = 0; i < 4; i++) {
    const d = ((t * 0.8 + i * 0.25) % 1);
    const x = player.x + Math.sin(i * 2.4 + t * 2.2) * 18;
    const y = player.y - 10 - d * 40;
    ctx.fillStyle = i % 2 ? "#e9d5ff" : "#c4b5fd";
    aeYildiz(ctx, x, y, 2.4 * (1 - d) + 0.5);
  }
  ctx.restore();
}

// ---- Mermiler: iz, parlama ve yeni kareler ----
// ===== ATS2: atış izleri =====
// Her mermiye (envanter silahı ya da karakterin normal atışı) kendine özel, İNCE bir iz çizilir. Yalnız görüntü: hasar, hız, ağ yok.
// Bellek: iz kayıtları açılışta bir kez ayrılan havuzdan verilir (96 kayıt × 10 nokta, Float64Array); kare başına yeni nesne üretilmez.
// Mermi ölünce kaydı 0,22 sn boyunca solarak çizilir, sonra havuza döner. "Az hareket" açıkken iz 3 noktaya iner ve tek ince çizgi olur.
const IZ_HAVUZ = 96;
const IZ_NOKTA = 10;
const IZ_SONME = 220; // ms
const _izHavuz = Array.from({ length: IZ_HAVUZ }, () => ({
  n: 0, length: 0, x: new Float64Array(IZ_NOKTA), y: new Float64Array(IZ_NOKTA), t: new Float64Array(IZ_NOKTA),
  son: -1e12, sahip: null, stil: null, tohum: 0,
}));
let _izTohum = 0;
let _izx = 1, _izy = 0, _ipx = 0, _ipy = 1, _iac = 0; // izin baş yönü, dik yönü ve açısı (izCiz ayarlar)
const _IZ_GOK = ["#ef4444", "#f59e0b", "#facc15", "#22c55e", "#3b82f6", "#a855f7"];
// Stil tablosu. uz: en çok nokta (≤ 10); serit: ince şeritler [{renk, w, a, yan, dal}]; parca: noktalarda küçük parçacıklar
// {sekil, renk[], r, buyume, yan, a, adim, w}; duman: kısa çizgiler; alev: ince alev dili; az: az hareket rengi.
const ATIS_IZ = {
  // envanter silahları
  lazer: { uz: 8, serit: [{ renk: "#f87171", w: 2, a: 0.5 }, { renk: "#fff1f2", w: 0.8, a: 0.9 }], az: "#f87171" },
  baloncuk: { uz: 8, parca: { sekil: "halka", renk: ["#bfdbfe", "#93c5fd"], r: 1.1, buyume: 2.6, yan: 3, a: 0.7, adim: 2 }, az: "#93c5fd" },
  yesil: { uz: 8, serit: [{ renk: "#4ade80", w: 1.6, a: 0.55, dal: 1.4 }, { renk: "#dcfce7", w: 0.6, a: 0.8, dal: 1.4 }], az: "#4ade80" },
  pompali: { uz: 4, duman: { renk: "#e5e7eb", a: 0.45 }, az: "#e5e7eb" },
  bazuka: { uz: 10, parca: { sekil: "duman", renk: ["#9ca3af", "#d1d5db"], r: 1.6, buyume: 5, yan: 1.5, a: 0.28, adim: 1 },
    serit: [{ renk: "#fdba74", w: 1, a: 0.6 }], kivilcim: "#fb923c", az: "#9ca3af" },
  yildiz: { uz: 8, parca: { sekil: "arti", renk: ["#fde047", "#fef9c3"], r: 2.2, buyume: 1.6, yan: 3, a: 0.9, adim: 2 }, az: "#fde047" },
  ejder: { uz: 6, alev: true, az: "#fb923c" },
  gokkusagi: { uz: 9, serit: _IZ_GOK.map((r, i) => ({ renk: r, w: 0.9, a: 0.75, yan: (i - 2.5) * 1.3 })), az: "#a855f7" },
  // BMR1: dönen silahların kavis izi
  bumerang: { uz: 10, serit: [{ renk: "#fdba74", w: 5, a: 0.35 }, { renk: "#fff7ed", w: 1.6, a: 0.8 }], az: "#fdba74" },
  pervane: { uz: 9, serit: [{ renk: "#bef264", w: 4, a: 0.4 }, { renk: "#f7fee7", w: 1.4, a: 0.8 }], az: "#bef264" },
  testere: { uz: 9, serit: [{ renk: "#a78bfa", w: 5, a: 0.4 }, { renk: "#ede9fe", w: 1.6, a: 0.8 }], az: "#a78bfa" },
  // karakterlerin normal atışları
  kinkin: { uz: 7, serit: [{ renk: "#67e8f9", w: 1.3, a: 0.55 }], parca: { sekil: "daire", renk: ["#ecfeff"], r: 0.9, buyume: 0, yan: 2.4, a: 0.9, adim: 3 }, az: "#67e8f9" },
  veryi: { uz: 6, parca: { sekil: "yay", renk: ["#e7e5e4", "#a8a29e"], r: 3, buyume: 6, yan: 0, a: 0.6, adim: 2, w: 1.1 }, duman: { renk: "#a8a29e", a: 0.3 }, az: "#a8a29e" },
  kornet: { uz: 9, serit: [{ renk: "#c084fc", w: 0.9, a: 0.35, dal: 1.2 }], parca: { sekil: "arti", renk: ["#e879f9", "#f5d0fe", "#c084fc"], r: 2, buyume: 1.2, yan: 3.2, a: 0.85, adim: 2 }, az: "#c084fc" },
  mark: { uz: 8, serit: [{ renk: "#e5e7eb", w: 0.9, a: 0.55 }, { renk: "#d6b88a", w: 0.5, a: 0.4, yan: 1.6 }], az: "#e5e7eb" },
  kent: { uz: 6, serit: [{ renk: "#a78bfa", w: 0.7, a: 0.45 }], parca: { sekil: "girdap", renk: ["#cbd5e1", "#e9d5ff"], r: 4.5, buyume: 1.5, yan: 0, a: 0.8, adim: 2, w: 0.8 }, az: "#cbd5e1" },
  ponko: { uz: 5, serit: [{ renk: "#fbbf24", w: 1.4, a: 0.65 }, { renk: "#fff7ed", w: 0.6, a: 0.9 }], parca: { sekil: "daire", renk: ["#fde68a"], r: 0.8, buyume: 0, yan: 3.4, a: 0.9, adim: 2 }, az: "#fbbf24" },
  gul: { uz: 8, serit: [{ renk: "#fbcfe8", w: 0.8, a: 0.5 }], parca: { sekil: "yaprak", renk: ["#4ade80", "#f9a8d4", "#86efac"], r: 1.3, buyume: 0.8, yan: 3.6, a: 0.8, adim: 3 }, az: "#fbcfe8" },
  rani: { uz: 8, serit: [{ renk: "#fde68a", w: 0.7, a: 0.3 }], parca: { sekil: "daire", renk: ["#fde68a", "#a5f3fc", "#ffffff"], r: 1, buyume: 0.5, yan: 3.4, a: 0.9, adim: 1 }, az: "#fde68a" },
  beti: { uz: 8, parca: { sekil: "daire", renk: ["#f43f5e", "#fbbf24", "#22d3ee", "#a855f7"], r: 1.2, buyume: 0.6, yan: 3.2, a: 0.9, adim: 1 }, az: "#f9a8d4" },
  fanatik: { uz: 9, parca: { sekil: "yay", renk: ["#dc2626", "#fca5a5"], r: 2.6, buyume: 2.4, yan: 0, a: 0.7, adim: 1, w: 1.3 }, az: "#fca5a5" },
  silsen: { uz: 8, parca: { sekil: "yaprak", renk: ["#ffffff", "#ffffff", "#fbbf24"], r: 1.3, buyume: 0.6, yan: 3.4, a: 0.85, adim: 2 }, az: "#ffffff" },
  sercin: { uz: 8, parca: { sekil: "tuy", renk: ["#fef3c7", "#ffffff"], r: 3, buyume: 1, yan: 3.2, a: 0.7, adim: 2, w: 0.8 }, az: "#fef3c7" },
};
function atisIziStil(p) {
  if (!p || p.charKey === "bot") return null;
  if (p.gun && !ATIS_IZ[p.gun] && typeof nadirIzStil === "function") return nadirIzStil(p.gun, ATIS_IZ); // AZR4: taban izi, kendi renginde
  return ATIS_IZ[p.gun || p.charKey] || null;
}
function izUzunluk(st) {
  return Math.min(IZ_NOKTA, aeAzHareket() ? Math.min(3, st.uz) : st.uz);
}
function izAl(p, now) {
  const st = atisIziStil(p);
  p.iz = null;
  if (!st) return;
  for (let i = 0; i < IZ_HAVUZ; i++) {
    const s = _izHavuz[i];
    if (s.sahip === null || now - s.son > IZ_SONME) {
      s.sahip = p; s.stil = st; s.n = 0; s.length = 0; s.son = now; s.tohum = (_izTohum = (_izTohum + 7) % 997);
      p.iz = s;
      return;
    }
  }
}
function aeMermiIziGuncelle(p) {
  if (!p) return;
  const now = performance.now();
  if (p.iz === undefined) izAl(p, now);
  const s = p.iz;
  if (!s || s.sahip !== p) return;
  const uz = izUzunluk(s.stil);
  while (s.n >= uz) { // en eski nokta düşer (tamponda yerinde kaydırma: yeni nesne yok)
    s.x.copyWithin(0, 1, s.n); s.y.copyWithin(0, 1, s.n); s.t.copyWithin(0, 1, s.n); s.n--;
  }
  s.x[s.n] = p.x; s.y[s.n] = p.y; s.t[s.n] = now; s.n++;
  s.length = s.n;
  s.son = now;
}
function izYon(s) {
  const n = s.n, dx = s.x[n - 1] - s.x[0], dy = s.y[n - 1] - s.y[0], d = Math.hypot(dx, dy) || 1;
  _izx = dx / d; _izy = dy / d; _ipx = -_izy; _ipy = _izx; _iac = Math.atan2(_izy, _izx);
}
function izSerit(ctx, s, f, sr, now) {
  const n = s.n, yan = sr.yan || 0, dal = sr.dal || 0, kes = 3;
  ctx.strokeStyle = sr.renk;
  for (let c = 0; c < kes; c++) {
    const i0 = Math.floor(c * (n - 1) / kes), i1 = Math.floor((c + 1) * (n - 1) / kes);
    if (i1 <= i0) continue;
    const k = (c + 1) / kes;
    ctx.globalAlpha = sr.a * f * k;
    ctx.lineWidth = sr.w * (0.45 + 0.55 * k);
    ctx.beginPath();
    for (let i = i0; i <= i1; i++) {
      const o = yan + (dal ? dal * Math.sin(i * 1.3 + now / 80 + s.tohum) : 0);
      if (i === i0) ctx.moveTo(s.x[i] + _ipx * o, s.y[i] + _ipy * o); else ctx.lineTo(s.x[i] + _ipx * o, s.y[i] + _ipy * o);
    }
    ctx.stroke();
  }
}
function izParca(ctx, s, f, now, pa) {
  const n = s.n, rl = pa.renk.length;
  for (let i = 0; i < n; i += pa.adim) {
    const k = n > 1 ? i / (n - 1) : 1, g = 1 - k;        // k: 0 kuyruk, 1 baş
    const rs = aeRast(s.tohum * 0.37 + i * 1.7);
    const o = (rs - 0.5) * 2 * pa.yan * (0.35 + g);
    const x = s.x[i] + _ipx * o, y = s.y[i] + _ipy * o, r = pa.r + pa.buyume * g;
    const a = pa.a * f * (0.12 + 0.88 * k);
    if (a <= 0.01) continue;
    const renk = pa.renk[(i + s.tohum) % rl];
    ctx.globalAlpha = a;
    switch (pa.sekil) {
      case "daire": ctx.fillStyle = renk; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.fill(); break;
      case "duman": ctx.globalAlpha = a * 0.6; ctx.fillStyle = renk; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.fill(); break;
      case "halka": ctx.strokeStyle = renk; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.stroke(); break;
      case "arti": {
        const tw = 0.55 + 0.45 * Math.sin(now / 70 + i * 1.7);
        ctx.globalAlpha = a * tw; ctx.strokeStyle = renk; ctx.lineWidth = 0.8;
        ctx.beginPath(); ctx.moveTo(x - r, y); ctx.lineTo(x + r, y); ctx.moveTo(x, y - r); ctx.lineTo(x, y + r); ctx.stroke(); break;
      }
      case "cizgi": {
        const an = rs * 3.1416 * 2;
        ctx.strokeStyle = renk; ctx.lineWidth = pa.w || 1.5; ctx.lineCap = "butt";
        ctx.beginPath(); ctx.moveTo(x - Math.cos(an) * r, y - Math.sin(an) * r); ctx.lineTo(x + Math.cos(an) * r, y + Math.sin(an) * r); ctx.stroke(); ctx.lineCap = "round"; break;
      }
      case "yaprak": ctx.fillStyle = renk; ctx.beginPath(); ctx.ellipse(x, y, r * 1.5, r * 0.65, rs * 6.28 + g * 3, 0, 6.2832); ctx.fill(); break;
      case "yay": ctx.strokeStyle = renk; ctx.lineWidth = pa.w || 0.9; ctx.beginPath(); ctx.arc(x, y, r, _iac - 0.85, _iac + 0.85); ctx.stroke(); break;
      case "girdap": { const b = now / 60 + i; ctx.strokeStyle = renk; ctx.lineWidth = pa.w || 0.8; ctx.beginPath(); ctx.arc(x, y, r, b, b + 1.7); ctx.stroke(); break; }
      case "tuy": {
        ctx.strokeStyle = renk; ctx.lineWidth = pa.w || 0.8;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x - _izx * r * 0.5 + _ipx * r * 0.7, y - _izy * r * 0.5 + _ipy * r * 0.7, x - _izx * r * 1.4, y - _izy * r * 1.4); ctx.stroke(); break;
      }
      default: break;
    }
  }
}
function izDuman(ctx, s, f, du) {
  const n = s.n, hx = s.x[n - 1], hy = s.y[n - 1];
  ctx.strokeStyle = du.renk; ctx.lineWidth = 0.9;
  for (let k = -1; k <= 1; k++) {
    const u = 9 + (k === 0 ? 7 : 0), yo = k * 3;
    ctx.globalAlpha = du.a * f * (k === 0 ? 1 : 0.7);
    ctx.beginPath(); ctx.moveTo(hx - _izx * 5 + _ipx * yo, hy - _izy * 5 + _ipy * yo); ctx.lineTo(hx - _izx * (5 + u) + _ipx * yo * 1.3, hy - _izy * (5 + u) + _ipy * yo * 1.3); ctx.stroke();
  }
}
function izAlev(ctx, s, f, now) {
  const n = s.n;
  for (let kat = 0; kat < 2; kat++) {
    const gen = kat === 0 ? 2.6 : 1.2;
    ctx.globalAlpha = (kat === 0 ? 0.75 : 0.9) * f;
    ctx.fillStyle = kat === 0 ? "#fb923c" : "#fde68a";
    ctx.beginPath();
    ctx.moveTo(s.x[n - 1] + _izx * 3, s.y[n - 1] + _izy * 3);
    for (let i = n - 1; i >= 0; i--) { const w = gen * (i / (n - 1)) * (1 + 0.3 * Math.sin(now / 45 + i * 1.3)); ctx.lineTo(s.x[i] + _ipx * w, s.y[i] + _ipy * w); }
    for (let i = 0; i < n; i++) { const w = gen * (i / (n - 1)) * (1 + 0.3 * Math.sin(now / 50 + i * 1.7 + 2)); ctx.lineTo(s.x[i] - _ipx * w, s.y[i] - _ipy * w); }
    ctx.closePath(); ctx.fill();
  }
}
const _IZ_AZ = { renk: "", w: 1.1, a: 0.5 };
function izCiz(ctx, s, f, now) {
  const st = s.stil, n = s.n;
  if (n < 2 || !st) return;
  izYon(s);
  if (aeAzHareket()) { _IZ_AZ.renk = st.az; izSerit(ctx, s, f, _IZ_AZ, now); return; }
  if (st.alev) { izAlev(ctx, s, f, now); return; }
  if (st.duman) izDuman(ctx, s, f, st.duman);
  if (st.serit) for (let i = 0; i < st.serit.length; i++) izSerit(ctx, s, f, st.serit[i], now);
  if (st.parca) izParca(ctx, s, f, now, st.parca);
  if (st.kivilcim) { // bazuka: baş çevresinde iki küçük kıvılcım
    ctx.fillStyle = st.kivilcim;
    for (let k = 0; k < 2; k++) {
      const r = aeRast(s.tohum + k * 3.1 + Math.floor(now / 50)), o = (r - 0.5) * 6, b = 4 + r * 8;
      ctx.globalAlpha = 0.85 * f; ctx.beginPath(); ctx.arc(s.x[n - 1] - _izx * b + _ipx * o, s.y[n - 1] - _izy * b + _ipy * o, 0.9, 0, 6.2832); ctx.fill();
    }
  }
}
// Bütün izleri bir geçişte çizer (game.js: mermilerden önce). Mermisi bitmiş kayıtlar IZ_SONME sürede solar.
function atisIzleriCiz(ctx, now) {
  ctx.save();
  ctx.lineCap = "round"; ctx.lineJoin = "round";
  for (let i = 0; i < IZ_HAVUZ; i++) {
    const s = _izHavuz[i];
    if (s.sahip === null) continue;
    const yas = now - s.son;
    if (yas > IZ_SONME) { s.sahip = null; s.n = 0; s.length = 0; continue; }
    if (s.n < 2) continue;
    izCiz(ctx, s, yas > 60 ? 1 - (yas - 60) / (IZ_SONME - 60) : 1, now);
  }
  ctx.restore();
}
const _izParlama = (() => { // yumuşak parlama sprite'ı bir kez çizilir (kare başına gradyan üretilmez)
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas"); c.width = c.height = 32;
  const g = c.getContext("2d"), gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  gr.addColorStop(0, "rgba(255,255,255,0.7)"); gr.addColorStop(0.5, "rgba(125,211,252,0.32)"); gr.addColorStop(1, "rgba(125,211,252,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 32, 32);
  return c;
})();
function aeMermiIziCiz(ctx, p) {
  if (!p || p.charKey === "bot") return;
  if (p.charKey === "gul" && !p.gun && !p.sup) return; // OKA1: Güllü'nün oku parlayan top gibi görünmesin
  const t = performance.now() / 1000;
  // Yumuşak parlama (nabız): önceden çizilmiş sprite
  const r = 10 + Math.sin(t * 10 + p.x * 0.05) * 2;
  if (_izParlama) { ctx.globalAlpha = 0.8; ctx.drawImage(_izParlama, p.x - r, p.y - r, r * 2, r * 2); }
  // Veryi gücü: mermide kırmızı hale
  const pw = (typeof getActivePower === "function") ? getActivePower() : null;
  if (pw && pw.type === "veryi") {
    ctx.globalAlpha = 0.4;
    ctx.fillStyle = "#ef4444";
    ctx.beginPath(); ctx.arc(p.x, p.y, 6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// Kare ile çizilebilen mermiler. Çizdiyse true (mevcut kod çizimi atlanır).
function aeMermiKareCiz(ctx, p, ang) {
  if (!p) return false;
  const hos = typeof animHazir === "function";
  // Baloncuk tabancası
  if (p.gun === "baloncuk") {
    if (hos && animHazir("mermi-baloncuk")) {
      const kare = animDongu("mermi-baloncuk", performance.now() / 1000, 10);
      if (kare) { ctx.save(); ctx.rotate(ang); animCiz(ctx, "mermi-baloncuk", kare, -10, -10, 20, 20); ctx.restore(); return true; }
    }
    // Kod: hafifçe yalpalayan baloncuk
    const wob = aeAzHareket() ? 1 : 1 + Math.sin(performance.now() / 120 + p.x) * 0.12;
    ctx.save(); ctx.scale(wob, 1 / wob);
    const g = ctx.createRadialGradient(-2, -2, 0, 0, 0, 8);
    g.addColorStop(0, "#eff6ff"); g.addColorStop(0.55, "#60a5fa"); g.addColorStop(1, "rgba(37,99,235,0.3)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#1d4ed8"; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,0.9)";
    ctx.beginPath(); ctx.arc(-2.6, -2.6, 2, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    return true;
  }
  // Dev bazuka: küçük roket (roket kareleri ya da kod)
  if (p.gun === "bazuka") {
    ctx.save(); ctx.rotate(ang);
    if (hos && animHazir("roket")) {
      const kare = animDongu("roket", performance.now() / 1000, 12);
      if (kare) animCiz(ctx, "roket", kare, -18, -12, 36, 24);
      else aeRoketKucukCiz(ctx);
    } else aeRoketKucukCiz(ctx);
    ctx.restore();
    return true;
  }
  // Varsayılan mermi: mermi-enerji kareleri varsa hıza göre döndürülür. Avcının kendi mermi resmi (mermi-<avcı>) varsa o çizilir
  // (game.js drawProjectile); enerji kareleri yalnız resmi olmayan avcıya yedektir (önceden Kent'in resmi hiç görünmüyordu).
  const kendiResmi = p.charKey && typeof gorsel === "function" && gorsel("mermi-" + p.charKey);
  // OKA1: okçular (Güllü, Mark) resim gelmeden enerji topu atmaz; kod ya da ok resmi çizilir
  if (!p.gun && p.charKey !== "bot" && p.charKey !== "gul" && p.charKey !== "mark" && !kendiResmi && hos && animHazir("mermi-enerji")) {
    const kare = animDongu("mermi-enerji", performance.now() / 1000, 12);
    if (kare) { ctx.save(); ctx.rotate(ang); animCiz(ctx, "mermi-enerji", kare, -10, -10, 20, 20); ctx.restore(); return true; }
  }
  return false;
}
function aeRoketKucukCiz(ctx) {
  const fl = 12 + Math.random() * 5;
  ctx.fillStyle = "#fb923c";
  ctx.beginPath(); ctx.moveTo(-fl, -3); ctx.lineTo(-4, 0); ctx.lineTo(-fl, 3); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#e5e7eb";
  ctx.beginPath(); ctx.moveTo(-5, -5); ctx.lineTo(6, -5); ctx.quadraticCurveTo(12, 0, 6, 5); ctx.lineTo(-5, 5); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#dc2626";
  ctx.beginPath(); ctx.moveTo(6, -5); ctx.lineTo(13, 0); ctx.lineTo(6, 5); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#64748b";
  ctx.beginPath(); ctx.moveTo(-5, -5); ctx.lineTo(-10, -9); ctx.lineTo(-1, -5); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-5, 5); ctx.lineTo(-10, 9); ctx.lineTo(-1, 5); ctx.closePath(); ctx.fill();
}

// ---- Cephane çubuğu: dokunma zıplaması, rozet popu, pasif görünüm ----
const _aeBarStok = {};
function aeDugmeZip(btn) {
  if (!btn) return;
  btn.classList.remove("ae-bas");
  void btn.offsetWidth; // animasyonu yeniden başlat
  btn.classList.add("ae-bas");
  setTimeout(() => btn.classList.remove("ae-bas"), 170);
}
function aeRozetPop(key, badge, count) {
  if (!badge) return;
  const once = _aeBarStok[key];
  _aeBarStok[key] = count;
  if (once === undefined || once === count) return;
  badge.classList.remove("ae-rozet-pop");
  void badge.offsetWidth;
  badge.classList.add("ae-rozet-pop");
}

// ---- HUD sayaçlarının zıplaması ----
const _aeHud = {};
function aeHudKontrol(g) {
  if (!g || !g.player) return;
  const zipla = (el, deger) => {
    if (!el) return;
    const once = _aeHud[el.id];
    _aeHud[el.id] = deger;
    if (once === undefined || deger <= once) return;
    el.classList.remove("ae-pop");
    void el.offsetWidth;
    el.classList.add("ae-pop");
  };
  zipla(document.getElementById("run-para"), g.runPara || 0);
  zipla(document.getElementById("ghost-count"), g.totalCaught || 0);
  zipla(document.getElementById("lives"), g.player.hp || 0);
}

// ---- Silah ve olay kancaları ----
function aeBombaVurus(px, py) { aeParlama(0.25); aeSarsinti(0.25, 6); }
function aeSimsekVur(g, sira) {
  aeEkle("simsek", g.x, g.y, { sure: 0.35, hedefX: g.x, hedefY: g.y, now: performance.now() + Math.min(11, sira) * 40 }); // DNT-D-6: aeEkle başlangıcı now'dan okur (bas yok sayılıyordu); yıldırımlar 40 ms arayla iner
  if (sira === 0) aeParlama(0.08);
}
function aeSifaEkle(px, py) {
  if (typeof animHazir === "function" && animHazir("sifa")) animEfektEkle("kare", px, py, { ad: "sifa", sure: 0.8, boyut: 90 });
  else aeEkle("sifa", px, py, { sure: 0.8 });
  if (typeof animEfektEkle === "function") animEfektEkle("topla", px, py - 20, { renk: "52, 211, 153" });
}
function aeGucPatlama(charKey, player) {
  if (!player) return;
  const renk = aeGucRengi(charKey);
  const kareVar = typeof animHazir === "function" && animHazir("guc-patlama");
  aeEkle("guc-patlama", player.x, player.y, { sure: kareVar ? 0.5 : 0.55, renk: aeRenkRgb(renk), ek: kareVar ? "kare" : null, boyut: 120 });
}
function aeRenkRgb(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || "");
  if (!m) return "253, 224, 71";
  const n = parseInt(m[1], 16);
  return `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}`;
}
function aeHasarEkle(px, py) {
  // ChatGPT hasar patlaması (N11) varsa kare olarak; kod efekti geriye dönük kayıt olarak durur, resim varken çizilmez
  aeEkle("hasar", px, py, { sure: 0.35, renk: "239, 68, 68" });
  if (typeof animHazir === "function" && animHazir("hasar-patlama") && typeof animEfektEkle === "function")
    animEfektEkle("kare", px, py, { ad: "hasar-patlama", sure: 0.3, boyut: 90 });
  aeVinyet(0.3);
  aeSarsinti(0.2, 4);
}
function aeSeviyeEkle(player, level) {
  if (player) {
    aeEkle("seviye", player.x, player.y, { sure: 0.7 });
    // ChatGPT seviye atlama ışınları (N12) varsa kare olarak; kod halkası resim varken çizilmez
    if (typeof animHazir === "function" && animHazir("seviye-atla") && typeof animEfektEkle === "function")
      animEfektEkle("kare", player.x, player.y, { ad: "seviye-atla", sure: 0.6, boyut: 160 });
    aeEkle("guc-patlama", player.x, player.y, { sure: 0.5, renk: "253, 224, 71" });
  }
  aeBanner(t("Bölüm {n}", { n: level }), 1200);
}


// ---- GEC1: bölüm geçişi görselleri (kutlama, portal, iris, başlık) ----
// Yalnız çizim: oyun kuralları, hasar, hız ve çevrimiçi alanlar değişmez. Kare başına nesne üretilmez.
const GEC1_RENK = ["#fde047", "#fb7185", "#38bdf8", "#34d399", "#c084fc", "#fb923c"];

// ---- PRT1: bölüm geçiş portalı, tamamen kodla çizilen animasyon ----
// Kullanıcı kararı (1 Aralık 2026): "Bölüm geçiş portalını da güzel bir animasyon yapalım. Kodlarla yapalım, resimlerle
// değil." Bu, projenin "görseller ChatGPT'den" kuralının bilerek tanınan istisnasıdır: portal resim (gecit-acik/gecit-kapali)
// kullanmaz, yalnız canvas ile çizilir. Resim dosyaları diskte ve yükleyici listesinde durur, portal tarafından çizilmez.
// Yalnız görüntü: portalX/portalY, portalAcik, 38 px giriş eşiği, süreler ve çevrimiçi alanlar değişmez.
// Hız: kare başına nesne üretilmez (sabit tipli diziler + ton başına bir kez kurulan sprite'lar), ekran dışında çizilmez.
const PRT = {
  RX: 40, RY: 58,            // dünya px; eski resim kutusu 90x124'tü
  N_KOL: 5, N_MOT: 30, N_RUN: 10, N_PAR: 6, N_IS: 12,
  motA: new Float32Array(30), motH: new Float32Array(30), motF: new Float32Array(30), motB: new Float32Array(30),
  parF: new Float32Array(6), parH: new Float32Array(6),
  hueOn: new Map(), sprite: new Map(), hazir: false,
};
function prtHazirla() {
  if (PRT.hazir) return;
  PRT.hazir = true;
  for (let i = 0; i < PRT.N_MOT; i++) {
    PRT.motA[i] = aeRast(i + 11) * Math.PI * 2;      // başlangıç açısı
    PRT.motH[i] = 0.16 + aeRast(i + 71) * 0.2;       // iç çekim hızı (tur/sn)
    PRT.motF[i] = aeRast(i + 131);                   // faz
    PRT.motB[i] = 1.2 + aeRast(i + 191) * 1.6;       // boyut
  }
  for (let i = 0; i < PRT.N_PAR; i++) { PRT.parF[i] = aeRast(i + 29) * 6.283; PRT.parH[i] = 0.6 + aeRast(i + 43) * 0.7; }
}
// Temanın ana rengi: tema.grid (rgba ya da #hex) → 0-360 ton; bilinmeyen tema mora düşer
function prtTon() {
  let th = null;
  try { th = typeof getTheme === "function" ? getTheme() : null; } catch (e) { th = null; }
  if (!th) return 280;
  const ad = th.name || "";
  let h = PRT.hueOn.get(ad);
  if (h !== undefined) return h;
  h = 280;
  const g = String(th.grid || th.wall || "");
  let r = NaN, gg = NaN, b = NaN;
  const m = g.match(/(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
  if (m) { r = +m[1]; gg = +m[2]; b = +m[3]; }
  else if (/^#[0-9a-f]{6}$/i.test(g)) { r = parseInt(g.slice(1, 3), 16); gg = parseInt(g.slice(3, 5), 16); b = parseInt(g.slice(5, 7), 16); }
  if (!Number.isNaN(r)) {
    const mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), d = mx - mn;
    if (d > 8) {
      const k = mx === r ? ((gg - b) / d) % 6 : mx === gg ? (b - r) / d + 2 : (r - gg) / d + 4;
      h = Math.round(((k * 60) + 360) % 360);
    }
  }
  PRT.hueOn.set(ad, h);
  return h;
}
function prtSprite(h) {
  let sp = PRT.sprite.get(h);
  if (sp) return sp;
  const mk = (w, hh) => { const c = document.createElement("canvas"); c.width = w; c.height = hh; return c; };
  const hs = (dh, s, l, a = 1) => `hsla(${(h + dh + 360) % 360}, ${s}%, ${l}%, ${a})`;
  // Yumuşak ışıma
  const glow = mk(128, 128); let x = glow.getContext("2d");
  let gr = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, hs(0, 95, 82, 0.9)); gr.addColorStop(0.35, hs(0, 90, 65, 0.45)); gr.addColorStop(1, hs(0, 90, 60, 0));
  x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
  // Girdap tabanı: ortası parlak, kenarı koyu
  const disk = mk(128, 128); x = disk.getContext("2d");
  gr = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, hs(0, 90, 95)); gr.addColorStop(0.22, hs(8, 90, 72)); gr.addColorStop(0.6, hs(18, 75, 40)); gr.addColorStop(1, hs(28, 70, 16));
  x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
  // Dört uçlu pırıltı (beyaz çekirdek, renkli kenar)
  const star = mk(48, 48); x = star.getContext("2d");
  gr = x.createRadialGradient(24, 24, 0, 24, 24, 24);
  gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.25, hs(0, 95, 85, 0.85)); gr.addColorStop(1, hs(0, 95, 70, 0));
  x.fillStyle = gr; x.beginPath(); x.moveTo(24, 0); x.quadraticCurveTo(26, 22, 48, 24); x.quadraticCurveTo(26, 26, 24, 48);
  x.quadraticCurveTo(22, 26, 0, 24); x.quadraticCurveTo(22, 22, 24, 0); x.fill();
  sp = { glow, disk, star, acik: hs(0, 95, 80), orta: hs(0, 90, 66), beyaz: "#ffffff", kol: hs(20, 100, 78), mot: hs(-10, 100, 88) };
  PRT.sprite.set(h, sp);
  return sp;
}

// Portal: resim yok; açılış (ölçek + parlama), boşta (girdap), girilirken (hızlanan girdap + ışık patlaması)
function aePortalCiz(ctx, s, now) {
  const p3 = window.Portal3D; // PRT3: 3B model (portal-3d.js) ilk gerektiğinde yüklenir
  if (p3 && !p3.hazir()) p3.hazirla();
  const px = s.portalX, py = s.portalY;
  if (!aeEkranda(px, py, 150)) return;
  prtHazirla();
  const az = aeAzHareket();
  const sp = prtSprite(prtTon());
  const RX = PRT.RX, RY = PRT.RY, PI2 = Math.PI * 2;
  const tb = Math.max(0, now - s.portalBas);
  const gir = Math.min(1, tb / (az ? 500 : 850));
  let olcek = gir;
  if (!az) { const c1 = 1.70158, c3 = c1 + 1, q = gir - 1; olcek = 1 + c3 * q * q * q + c1 * q * q; } // easeOutBack
  const giriyor = s.asama === "kapan" || s.asama === "fadeKapan";
  const ek = giriyor ? Math.max(0, Math.min(1, (now - s.wipeBas) / 600)) : 0;
  const t = now * 0.001 * (az ? 0.12 : 1);
  const spin = t * 1.7 + (az ? 0 : ek * ek * 7);
  const nabiz = az ? 1 : 1 + 0.06 * Math.sin(t * 3.2);
  const aOlcek = olcek * nabiz;
  if (p3 && p3.hazir()) { prt3dCiz(ctx, p3, sp, px, py, gir, olcek, nabiz, ek, t, spin, az); return; } // PRT3: 3B model yolu

  ctx.save();
  // Zemin gölgesi (portal yerde duruyor)
  ctx.globalAlpha = 0.28 * gir;
  ctx.fillStyle = "#000";
  ctx.beginPath(); ctx.ellipse(px, py + RY * 0.96, RX * 0.95 * olcek, 9 * olcek, 0, 0, PI2); ctx.fill();
  ctx.globalCompositeOperation = "lighter";

  // Arka ışıma
  const gb = RX * 4.2 * aOlcek;
  ctx.globalAlpha = Math.min(1, (0.5 + 0.5 * ek) * gir);
  ctx.drawImage(sp.glow, px - gb / 2, py - gb * 0.62, gb, gb * 1.24);

  ctx.translate(px, py);

  // Girdap: elips içine kırpılmış taban + dönen sarmal kollar
  ctx.save();
  ctx.beginPath(); ctx.ellipse(0, 0, RX * aOlcek, RY * aOlcek, 0, 0, PI2); ctx.clip();
  ctx.globalCompositeOperation = "source-over";
  ctx.globalAlpha = 0.96 * gir;
  ctx.drawImage(sp.disk, -RX * aOlcek, -RY * aOlcek, RX * 2 * aOlcek, RY * 2 * aOlcek);
  ctx.globalCompositeOperation = "lighter";
  ctx.lineCap = "round";
  for (let pass = 0; pass < 2; pass++) {
    ctx.strokeStyle = pass === 0 ? sp.orta : sp.kol;
    ctx.lineWidth = (pass === 0 ? 7 : 2.6) * aOlcek;
    ctx.globalAlpha = (pass === 0 ? 0.55 : 0.9) * gir;
    ctx.beginPath();
    for (let k = 0; k < PRT.N_KOL; k++) {
      const a0 = spin + k * (PI2 / PRT.N_KOL);
      for (let j = 0; j <= 14; j++) {
        const r = 0.06 + (j / 14) * 1.0;
        const a = a0 + r * 3.1;                        // dışa doğru geriye kıvrılır
        const x = Math.cos(a) * r * RX * aOlcek, y = Math.sin(a) * r * RY * aOlcek;
        if (j === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
    }
    ctx.stroke();
  }
  // Merkez parlaması
  const gm = RX * (0.9 + 1.6 * ek) * aOlcek;
  ctx.globalAlpha = Math.min(1, (0.55 + 0.45 * ek) * gir);
  ctx.drawImage(sp.glow, -gm, -gm * 1.2, gm * 2, gm * 2.4);
  ctx.restore();

  // Halka: dış ışıma, ana halka, iç ince halka
  ctx.globalCompositeOperation = "lighter";
  ctx.strokeStyle = sp.orta; ctx.lineWidth = 12 * aOlcek; ctx.globalAlpha = (0.22 + 0.1 * Math.sin(t * 3.2)) * gir;
  ctx.beginPath(); ctx.ellipse(0, 0, RX * aOlcek, RY * aOlcek, 0, 0, PI2); ctx.stroke();
  ctx.strokeStyle = sp.acik; ctx.lineWidth = 4.5 * aOlcek; ctx.globalAlpha = 0.95 * gir;
  ctx.beginPath(); ctx.ellipse(0, 0, RX * aOlcek, RY * aOlcek, 0, 0, PI2); ctx.stroke();
  ctx.strokeStyle = sp.beyaz; ctx.lineWidth = 1.4; ctx.globalAlpha = 0.55 * gir;
  ctx.beginPath(); ctx.ellipse(0, 0, RX * 0.9 * aOlcek, RY * 0.9 * aOlcek, 0, 0, PI2); ctx.stroke();

  // Açılış: genişleyen parlama halkası (az hareket tercihinde yok)
  if (!az && gir < 1) {
    ctx.strokeStyle = sp.beyaz; ctx.lineWidth = 5 * (1 - gir) + 1; ctx.globalAlpha = Math.max(0, 1 - gir * 1.25);
    ctx.beginPath(); ctx.ellipse(0, 0, RX * (0.5 + gir * 1.5), RY * (0.5 + gir * 1.5), 0, 0, PI2); ctx.stroke();
  }
  // Boşta: ara sıra dışa yayılan yumuşak halka
  if (!az && gir >= 1 && !giriyor) {
    const u = (t * 0.55) % 1;
    ctx.strokeStyle = sp.orta; ctx.lineWidth = 2.5; ctx.globalAlpha = 0.5 * (1 - u);
    ctx.beginPath(); ctx.ellipse(0, 0, RX * (1 + u * 0.55), RY * (1 + u * 0.4), 0, 0, PI2); ctx.stroke();
  }

  // Rünler: halkanın dışında yavaş dönen küçük işaretler (üç biçim: artı, V, nokta-çizgi); tek yolda toplu çizilir
  ctx.strokeStyle = sp.kol; ctx.lineWidth = 2; ctx.lineCap = "round"; ctx.globalAlpha = (0.55 + 0.25 * Math.sin(t * 2.1)) * gir;
  ctx.beginPath();
  const rd = t * 0.32;
  for (let i = 0; i < PRT.N_RUN; i++) {
    const a = rd + i * (PI2 / PRT.N_RUN);
    const ca = Math.cos(a), sa = Math.sin(a);
    const x = ca * RX * 1.17 * aOlcek, y = sa * RY * 1.17 * aOlcek;
    let nx = ca / RX, ny = sa / RY; const nl = Math.hypot(nx, ny) || 1; nx /= nl; ny /= nl; // elipsin dış normali
    const tx = -ny, ty = nx, L = 5.5 * aOlcek;
    const bic = i % 3;
    if (bic === 0) { ctx.moveTo(x - nx * L, y - ny * L); ctx.lineTo(x + nx * L, y + ny * L); ctx.moveTo(x - tx * 3.5, y - ty * 3.5); ctx.lineTo(x + tx * 3.5, y + ty * 3.5); }
    else if (bic === 1) { ctx.moveTo(x - tx * 4 + nx * L, y - ty * 4 + ny * L); ctx.lineTo(x - nx * L * 0.7, y - ny * L * 0.7); ctx.lineTo(x + tx * 4 + nx * L, y + ty * 4 + ny * L); }
    else { ctx.moveTo(x - nx * L, y - ny * L); ctx.lineTo(x + nx * L * 0.1, y + ny * L * 0.1); ctx.moveTo(x + nx * L * 0.75 + tx * 1.5, y + ny * L * 0.75 + ty * 1.5); ctx.lineTo(x + nx * L + tx * 1.5, y + ny * L + ty * 1.5); }
  }
  ctx.stroke();

  // Yörüngede pırıltılar
  for (let i = 0; i < PRT.N_PAR; i++) {
    const a = t * PRT.parH[i] * (i % 2 ? -1 : 1) + PRT.parF[i];
    const rr = 1.06 + 0.2 * Math.sin(t * 1.3 + PRT.parF[i]);
    const tw = az ? 0.7 : 0.55 + 0.45 * Math.sin(t * 4 + PRT.parF[i] * 3);
    const z = (11 + 8 * tw) * aOlcek;
    ctx.globalAlpha = tw * gir;
    ctx.drawImage(sp.star, Math.cos(a) * RX * rr * aOlcek - z / 2, Math.sin(a) * RY * rr * aOlcek - z / 2, z, z);
  }

  // İçe çekilen ışık zerreleri: dışarıdan merkeze sarmal; konum zamandan türetilir (kare başına durum tutulmaz)
  ctx.fillStyle = sp.mot; ctx.globalAlpha = 0.85 * gir;
  ctx.beginPath();
  const nm = az ? 10 : PRT.N_MOT;
  for (let i = 0; i < nm; i++) {
    const u = (t * PRT.motH[i] * (1 + ek * 1.5) + PRT.motF[i]) % 1;
    const r = 1.9 * (1 - u) + 0.04;
    const a = PRT.motA[i] + u * 3.4;
    const x = Math.cos(a) * r * RX * aOlcek, y = Math.sin(a) * r * RY * aOlcek;
    const bz = PRT.motB[i] * Math.sin(u * Math.PI) * aOlcek;
    if (bz < 0.2) continue;
    ctx.moveTo(x + bz, y); ctx.arc(x, y, bz, 0, PI2);
  }
  ctx.fill();

  // Girerken: ışık patlaması (yumuşak ışınlar + dışa saçılan pırıltılar); az hareket tercihinde yok
  if (ek > 0 && !az) {
    ctx.strokeStyle = sp.kol; ctx.lineWidth = 2.4; ctx.lineCap = "round";
    ctx.globalAlpha = Math.sin(ek * Math.PI) * 0.55;
    ctx.beginPath();
    for (let i = 0; i < PRT.N_IS; i++) {
      const a = i * (PI2 / PRT.N_IS) + spin * 0.15;
      const r0 = 0.55 + ek * 0.6, r1 = 0.9 + ek * 1.5;
      ctx.moveTo(Math.cos(a) * RX * r0, Math.sin(a) * RY * r0); ctx.lineTo(Math.cos(a) * RX * r1, Math.sin(a) * RY * r1);
    }
    ctx.stroke();
    for (let i = 0; i < 8; i++) {
      const a = i * (PI2 / 8) + 0.4, rr = 0.4 + ek * 2.2, z = 22 * (1 - ek * 0.5);
      ctx.globalAlpha = 1 - ek;
      ctx.drawImage(sp.star, Math.cos(a) * RX * rr - z / 2, Math.sin(a) * RY * rr - z / 2, z, z);
    }
  }
  ctx.restore();
}

// ---- PRT3: 3B portal modeli (portal-3d.js sprite'ı) ----
// Kullanıcı (12 Ara 2026): "o Portalı ... üç boyutlu yapalım ... ışıl ışıl". PRT1'in "yalnız kod" kararını günceller: model sprite'ı tek
// drawImage ile yerde durur; üstüne ayna yüzeyine kırpılmış canlı girdap, nabızlı halka ve parçacıklar kodla çizilir. Rünler ve kod
// halkası/diski bu yolda çizilmez. portalX/portalY ve 38 px giriş eşiği değişmez.
const PRT3_BOY = 150; // ekrandaki model yüksekliği (dünya px)
const _prt3A = { x: 0, y: 0 };
// Ayna merkezinin dünya konumu (portal tam açık ölçekte); model hazır değilse null. Sonuç nesnesi yeniden kullanılır.
function prt3AynaMerkez(s) {
  const p3 = window.Portal3D;
  if (!p3 || !p3.hazir()) return null;
  const o = p3.olcu();
  if (!o) return null;
  const oc = PRT3_BOY / (o.boy || o.h);
  _prt3A.x = s.portalX + (o.aynaX - o.ayakX) * oc;
  _prt3A.y = s.portalY + PRT.RY * 0.96 + (o.aynaY - o.ayakY) * oc;
  return _prt3A;
}
function prt3dCiz(ctx, p3, sp, px, py, gir, olcek, nabiz, ek, t, spin, az) {
  const o = p3.olcu(), im = p3.sprite();
  if (!o || !im) return;
  const PI2 = Math.PI * 2, RX = PRT.RX, ol = Math.max(0, olcek);
  const oc = PRT3_BOY / (o.boy || o.h) * ol;                    // sprite px → dünya px (açılış ölçeği dahil)
  const fx = px, fy = py + PRT.RY * 0.96;                       // kaidenin alt-ortası: eski gölge yeri
  const ax = fx + (o.aynaX - o.ayakX) * oc, ay = fy + (o.aynaY - o.ayakY) * oc;
  const arx = o.aynaRX * oc, ary = o.aynaRY * oc;
  const rx = arx * nabiz, ry = ary * nabiz, kal = arx / RX;
  ctx.save();
  // 1) Zemin gölgesi
  ctx.globalAlpha = 0.28 * gir;
  ctx.fillStyle = "#000";
  ctx.beginPath(); ctx.ellipse(fx, fy, RX * 0.95 * ol, 9 * ol, 0, 0, PI2); ctx.fill();
  // 2) Arka ışıma (ayna merkezinde)
  ctx.globalCompositeOperation = "lighter";
  const gb = RX * 4.2 * ol * nabiz;
  ctx.globalAlpha = Math.min(1, (0.5 + 0.5 * ek) * gir);
  ctx.drawImage(sp.glow, ax - gb / 2, ay - gb * 0.62, gb, gb * 1.24);
  // 3) Model
  ctx.globalCompositeOperation = "source-over";
  ctx.globalAlpha = gir;
  if (oc > 0) ctx.drawImage(im, fx - o.ayakX * oc, fy - o.ayakY * oc, o.w * oc, o.h * oc);
  ctx.translate(ax, ay);
  // 4) Ayna yüzeyinde hafif canlı girdap + merkez parlaması
  ctx.save();
  ctx.beginPath(); ctx.ellipse(0, 0, arx, ary, 0, 0, PI2); ctx.clip();
  ctx.globalCompositeOperation = "lighter";
  ctx.lineCap = "round";
  const ga = (0.35 + 0.45 * ek) * gir;
  for (let pass = 0; pass < 2; pass++) {
    ctx.strokeStyle = pass === 0 ? sp.orta : sp.kol;
    ctx.lineWidth = (pass === 0 ? 7 : 2.6) * kal;
    ctx.globalAlpha = (pass === 0 ? 0.55 : 0.9) * ga;
    ctx.beginPath();
    for (let k = 0; k < PRT.N_KOL; k++) {
      const a0 = spin + k * (PI2 / PRT.N_KOL);
      for (let j = 0; j <= 14; j++) {
        const r = 0.06 + (j / 14) * 1.0;
        const a = a0 + r * 3.1;
        const x = Math.cos(a) * r * arx, y = Math.sin(a) * r * ary;
        if (j === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
    }
    ctx.stroke();
  }
  const gm = arx * (0.9 + 1.6 * ek) * nabiz;
  ctx.globalAlpha = Math.min(1, (0.45 + 0.55 * ek) * gir);
  ctx.drawImage(sp.glow, -gm, -gm * 1.2, gm * 2, gm * 2.4);
  ctx.restore();
  // 5) Ayna çevresinde nabızlı ince parlak halka
  ctx.globalCompositeOperation = "lighter";
  ctx.strokeStyle = sp.acik; ctx.lineWidth = 2.5 * kal; ctx.globalAlpha = (0.25 + 0.1 * Math.sin(t * 3.2)) * gir;
  ctx.beginPath(); ctx.ellipse(0, 0, arx * 1.02, ary * 1.02, 0, 0, PI2); ctx.stroke();
  // 6) Yörünge pırıltıları
  for (let i = 0; i < PRT.N_PAR; i++) {
    const a = t * PRT.parH[i] * (i % 2 ? -1 : 1) + PRT.parF[i];
    const rr = 1.06 + 0.2 * Math.sin(t * 1.3 + PRT.parF[i]);
    const tw = az ? 0.7 : 0.55 + 0.45 * Math.sin(t * 4 + PRT.parF[i] * 3);
    const z = (11 + 8 * tw) * ol * nabiz;
    ctx.globalAlpha = tw * gir;
    ctx.drawImage(sp.star, Math.cos(a) * rx * rr - z / 2, Math.sin(a) * ry * rr - z / 2, z, z);
  }
  // İçe çekilen ışık zerreleri (konum zamandan türetilir)
  ctx.fillStyle = sp.mot; ctx.globalAlpha = 0.85 * gir;
  ctx.beginPath();
  const nm = az ? 10 : PRT.N_MOT;
  for (let i = 0; i < nm; i++) {
    const u = (t * PRT.motH[i] * (1 + ek * 1.5) + PRT.motF[i]) % 1;
    const r = 1.9 * (1 - u) + 0.04;
    const a = PRT.motA[i] + u * 3.4;
    const x = Math.cos(a) * r * rx, y = Math.sin(a) * r * ry;
    const bz = PRT.motB[i] * Math.sin(u * Math.PI) * ol * nabiz;
    if (bz < 0.2) continue;
    ctx.moveTo(x + bz, y); ctx.arc(x, y, bz, 0, PI2);
  }
  ctx.fill();
  // Girerken ışık patlaması; az hareket tercihinde yok
  if (ek > 0 && !az) {
    ctx.strokeStyle = sp.kol; ctx.lineWidth = 2.4; ctx.lineCap = "round";
    ctx.globalAlpha = Math.sin(ek * Math.PI) * 0.55;
    ctx.beginPath();
    for (let i = 0; i < PRT.N_IS; i++) {
      const a = i * (PI2 / PRT.N_IS) + spin * 0.15;
      const r0 = 0.55 + ek * 0.6, r1 = 0.9 + ek * 1.5;
      ctx.moveTo(Math.cos(a) * arx * r0, Math.sin(a) * ary * r0); ctx.lineTo(Math.cos(a) * arx * r1, Math.sin(a) * ary * r1);
    }
    ctx.stroke();
    for (let i = 0; i < 8; i++) {
      const a = i * (PI2 / 8) + 0.4, rr = 0.4 + ek * 2.2, z = 22 * (1 - ek * 0.5);
      ctx.globalAlpha = 1 - ek;
      ctx.drawImage(sp.star, Math.cos(a) * arx * rr - z / 2, Math.sin(a) * ary * rr - z / 2, z, z);
    }
  }
  ctx.restore();
}

// Girerken avcı portala çekilir: küçülür, döner (az hareket tercihinde yalnız küçülür ve solar).
// true dönerse çağıran ctx.restore() yapar.
function aePortalOyuncu(ctx, P, now = performance.now()) {
  const s = (typeof game === "object" && game && game.gec1) || null;
  if (!s || !s.aktif || !s.yolculuk || !P || P.dead) return false;
  if (s.asama !== "kapan" && s.asama !== "fadeKapan") return false;
  const k = Math.max(0, Math.min(1, (now - s.wipeBas) / 600)), e = k * k;
  ctx.save();
  const am = prt3AynaMerkez(s); // PRT3: 3B modelde avcı ayna merkezine çekilir
  const hx = am ? am.x : s.portalX, hy = am ? am.y : s.portalY;
  ctx.translate(P.x + (hx - P.x) * e, P.y + (hy - P.y) * e);
  if (!aeAzHareket()) ctx.rotate(e * Math.PI * 3);
  const sc = 1 - 0.92 * e;
  ctx.scale(sc, sc);
  ctx.translate(-P.x, -P.y);
  ctx.globalAlpha = ctx.globalAlpha * (1 - 0.55 * e);
  return true;
}

// Dünya uzayı: portal halkası ve kutlama konfetisi (oyuncunun çevresinde)
function gec1DunyaCiz(ctx, now = performance.now()) {
  const s = (typeof game === "object" && game && game.gec1) || null;
  if (!s || !s.aktif) return;
  // Portal yalnız yolculuk haritasında, kutlama bitince görünür
  if (s.yolculuk && (s.asama === "portal" || s.asama === "kapan" || s.asama === "fadeKapan")) {
    aePortalCiz(ctx, s, now); // PRT1: kodla çizilen portal (resim yok)
  }
  // Konfeti: az hareket tercihinde hiç çizilmez
  if (s.asama === "kutlama" && s.mod !== "fade" && game.player) {
    const P = game.player;
    ctx.save();
    for (let i = 0; i < 26; i++) {
      const x = P.x + Math.cos(i * 2.399 + s.bas * 0.001) * (26 + (i % 5) * 20);
      const y = P.y - 96 + ((now * 0.09 + i * 47) % 250) - 40;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(now * 0.004 + i);
      ctx.fillStyle = GEC1_RENK[i % GEC1_RENK.length];
      ctx.fillRect(-3, -2, 6, 4);
      ctx.restore();
    }
    ctx.restore();
  }
}

// Ekran uzayı: kutlama şeridi resmi, iris/soluk perde ve bölüm başlık kartı
function gec1EkranCiz(ctx, now = performance.now()) {
  const s = (typeof game === "object" && game && game.gec1) || null;
  if (!s || !s.aktif) return;
  const W = game.W, H = game.H;
  if (s.asama === "kutlama") {
    return; // BLD1: kutlama şeridi resmi artık sağ üstteki bölüm bildiriminde (style.css .gec1-banner::before)
  }
  const cx = s.wipeX - game.camera.x, cy = s.wipeY - game.camera.y;
  const maxR = Math.hypot(W, H) || 1;
  const kapali = s.asama === "kapan" || s.asama === "fadeKapan";
  const acik = s.asama === "kart" || s.asama === "fadeAc";
  if (kapali || acik) {
    const k = Math.max(0, Math.min(1, (now - s.wipeBas) / 600));
    ctx.save();
    if (s.mod === "fade") {
      ctx.globalAlpha = kapali ? k : 1 - k;
      ctx.fillStyle = "#080412";
      ctx.fillRect(0, 0, W, H);
    } else {
      // Dışı koyu, ortası oyuncuya daralan/açılan daire (evenodd: kare başına ayırma yok)
      const r = maxR * (kapali ? 1 - k : k);
      ctx.fillStyle = "rgba(8, 4, 18, 1)";
      ctx.beginPath();
      ctx.rect(0, 0, W, H);
      ctx.arc(cx, cy, Math.max(0, r), 0, Math.PI * 2, true);
      ctx.fill("evenodd");
    }
    ctx.restore();
  }
  if (acik) {
    const k = (now - s.kartBas) / 1400;
    if (k >= 0 && k < 1) {
      const giris = Math.min(1, k / 0.2), cikis = Math.max(0, (k - 0.8) / 0.2);
      const kay = s.mod === "fade" ? 0 : (1 - giris) * 70 - cikis * 70;
      ctx.save();
      ctx.globalAlpha = Math.min(1, giris * 1.6) * (1 - cikis);
      ctx.translate(W / 2 + kay, H * 0.45);
      ctx.fillStyle = "rgba(16, 9, 34, 0.84)";
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(-Math.min(W * 0.42, 220), -62, Math.min(W * 0.84, 440), 124, 18);
      else ctx.rect(-Math.min(W * 0.42, 220), -62, Math.min(W * 0.84, 440), 124);
      ctx.fill();
      ctx.textAlign = "center";
      ctx.font = "900 38px Baloo 2, Nunito, sans-serif";
      ctx.lineWidth = 6; ctx.strokeStyle = "rgba(0,0,0,0.65)";
      const baslik = s.baslik || "";
      ctx.strokeText(baslik, 0, -6);
      const gr = ctx.createLinearGradient(0, -34, 0, 8);
      gr.addColorStop(0, "#fff7cc"); gr.addColorStop(1, "#fbbf24");
      ctx.fillStyle = gr;
      ctx.fillText(baslik, 0, -6);
      if (s.tema) {
        ctx.font = "800 18px Nunito, sans-serif";
        ctx.fillStyle = "#c4b5fd";
        ctx.fillText(s.tema, 0, 34);
      }
      ctx.restore();
    }
  }
}

function aeEkranda(x, y, pay = 80) {
  if (typeof game !== "object" || !game || !game.camera) return true;
  return x > game.camera.x - pay && x < game.camera.x + game.W + pay &&
         y > game.camera.y - pay && y < game.camera.y + game.H + pay;
}

// ====== AKI1: oyun hissi (yalnız görüntü; havuzlu, en çok sayıda sınırlı) ======
// Ölüm "pop"u: hayaletin son görüntüsü 0.18 sn içinde 1.35'e büyür ve solar.
const AE_POP_MAX = 24;
AE.poplar = [];
function aeOlumPopEkle(g) {
  if (!g) return;
  const e = AE.poplar.length >= AE_POP_MAX ? AE.poplar.shift() : {};
  e.g = g; e.bas = performance.now(); e.boyut = g.size || 40;
  AE.poplar.push(e);
}
function aeOlumPoplariCiz(ctx, now = performance.now()) {
  for (let i = AE.poplar.length - 1; i >= 0; i--) {
    const e = AE.poplar[i];
    const k = (now - e.bas) / 180;
    if (k >= 1) { AE.poplar.splice(i, 1); continue; }
    if (k < 0) continue;
    const g = e.g;
    if (!aeEkranda(g.x, g.y, 90)) continue; // yalnız ekrandaki efekt çizilir
    const sc = 1 + 0.35 * (1 - Math.pow(1 - k, 2));
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - k) * 0.9;
    // GOR4: ChatGPT ölüm pop'u (efekt-olum-pop) hayaletin son görüntüsünün yerine; hayalet boyunda, büyüyerek solar
    const popTon = !g.isBoss && typeof olumTonu === "function" ? olumTonu(g) : null; // KAR1: ölüm pop'u hayaletin tonunda
    const popIm = typeof gorsel === "function" ? (popTon && typeof olumBoyaliKare === "function" ? olumBoyaliKare("efekt-olum-pop", popTon, 56) : gorsel("efekt-olum-pop")) : null;
    if (popIm) {
      const b = (g.size || 40) * 1.5 * sc;
      resmiKutuyaCiz(ctx, popIm, g.x - b / 2, g.y - b / 2, b, b);
      ctx.restore();
      continue;
    }
    ctx.translate(g.x, g.y);
    ctx.scale(sc, sc);
    ctx.translate(-g.x, -g.y);
    drawGhost(ctx, g);
    ctx.restore();
  }
}

// Uçan sayılar: hasar (beyaz), öldürme (altın). En çok 24; havuzdaki nesne yeniden kullanılır.
const AE_PUAN_MAX = 24;
AE.puanlar = [];
function aePuanEkle(x, y, text, renk) {
  const e = AE.puanlar.length >= AE_PUAN_MAX ? AE.puanlar.shift() : {};
  e.x = x; e.y = y; e.text = String(text); e.renk = renk || "#ffffff"; e.bas = performance.now();
  AE.puanlar.push(e);
}
function aePuanlariCiz(ctx, now = performance.now()) {
  for (let i = AE.puanlar.length - 1; i >= 0; i--) {
    const e = AE.puanlar[i];
    const k = (now - e.bas) / 600;
    if (k >= 1) { AE.puanlar.splice(i, 1); continue; }
    if (k < 0) continue;
    if (!aeEkranda(e.x, e.y, 60)) continue;
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - k);
    ctx.textAlign = "center";
    ctx.font = "900 15px Nunito, sans-serif";
    ctx.lineWidth = 3;
    ctx.strokeStyle = "rgba(0,0,0,0.75)";
    const yy = e.y - 26 * k;
    ctx.strokeText(e.text, e.x, yy);
    ctx.fillStyle = e.renk;
    ctx.fillText(e.text, e.x, yy);
    ctx.restore();
  }
}

// Toplanan paranın HUD sayacına uçuşu (ekran uzayı; yay çizerek, hızlanarak).
const AE_UCUS_MAX = 20;
AE.ucuslar = [];
function aeUcusEkle(x, y, tip) {
  const el = document.getElementById(tip === "elmas" ? "run-elmas" : "run-para") || document.getElementById("run-para");
  const vs = (game && game.viewScale) || 1;
  const e = AE.ucuslar.length >= AE_UCUS_MAX ? AE.ucuslar.shift() : {};
  e.bas = performance.now(); e.sure = 450; e.tip = tip;
  e.sx = x - (game ? game.camera.x : 0); e.sy = y - (game ? game.camera.y : 0);
  if (el) {
    const r = el.getBoundingClientRect();
    e.hx = (r.left + r.width / 2) / vs; e.hy = (r.top + r.height / 2) / vs;
  } else { e.hx = (game ? game.W : 800) - 60; e.hy = 24; }
  AE.ucuslar.push(e);
}
function aeUcuslarCiz(ctx, now = performance.now()) {
  for (let i = AE.ucuslar.length - 1; i >= 0; i--) {
    const e = AE.ucuslar[i];
    const k = (now - e.bas) / e.sure;
    if (k >= 1) { AE.ucuslar.splice(i, 1); continue; }
    if (k < 0) continue;
    if (game && (e.sx < -60 || e.sx > game.W + 60 || e.sy < -60 || e.sy > game.H + 60)) continue;
    const t = k * k; // ease-in
    const x = e.sx + (e.hx - e.sx) * t;
    const y = e.sy + (e.hy - e.sy) * t - Math.sin(k * Math.PI) * 60;
    ctx.save();
    ctx.globalAlpha = Math.min(1, 1.2 - k);
    let resimli = false;
    if (e.tip === "elmas") {
      if (typeof gorsel === "function" && gorsel("esya-elmas") && typeof gorselKutuya === "function") {
        resimli = gorselKutuya(ctx, "esya-elmas", x - 8, y - 8, 16, 16);
      }
    } else if (typeof animHazir === "function" && animHazir("para") && typeof animDongu === "function" && typeof animCiz === "function") {
      const kare = animDongu("para", (typeof aeAzHareket === "function" && aeAzHareket()) ? 0 : now / 1000, 12);
      if (kare) resimli = animCiz(ctx, "para", kare, x - 8, y - 8, 16, 16);
    }
    if (!resimli) {
      ctx.fillStyle = e.tip === "elmas" ? "#60a5fa" : "#fbbf24";
      ctx.strokeStyle = "rgba(0,0,0,0.5)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(x, y, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#fff7cc";
      ctx.beginPath(); ctx.arc(x - 1.6, y - 1.6, 2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
}

// Avcının ayak tozları: yürürken 0.22 sn'de bir birkaç küçük yumuşak parçacık. Havuzlu.
const AE_TOZ_MAX = 48;
AE.tozlar = [];
function aeTozEkle(x, y) {
  const n = aeAzHareket() ? 1 : 2 + ((Math.random() * 2) | 0);
  for (let i = 0; i < n; i++) {
    const e = AE.tozlar.length >= AE_TOZ_MAX ? AE.tozlar.shift() : {};
    e.x = x + (Math.random() - 0.5) * 14;
    e.y = y + (Math.random() - 0.5) * 4;
    e.vx = (Math.random() - 0.5) * 18;
    e.vy = -6 - Math.random() * 10;
    e.bas = performance.now(); e.sure = 380 + Math.random() * 160;
    AE.tozlar.push(e);
  }
}
function aeTozlariCiz(ctx, now = performance.now()) {
  for (let i = AE.tozlar.length - 1; i >= 0; i--) {
    const e = AE.tozlar[i];
    const k = (now - e.bas) / e.sure;
    if (k >= 1) { AE.tozlar.splice(i, 1); continue; }
    if (k < 0) continue;
    if (!aeEkranda(e.x, e.y, 40)) continue;
    ctx.save();
    // GOR4: ChatGPT toz bulutu (efekt-toz); kod dairesinin yerine, aynı yolda ve büyüyerek solar
    const tozIm = typeof gorsel === "function" ? gorsel("efekt-toz") : null;
    if (tozIm) {
      ctx.globalAlpha = (1 - k) * 0.7;
      const d = 12 + k * 10;
      resmiKutuyaCiz(ctx, tozIm, e.x + e.vx * k - d / 2, e.y + e.vy * k - d / 2, d, d);
      ctx.restore();
      continue;
    }
    ctx.globalAlpha = (1 - k) * 0.35;
    ctx.fillStyle = "#e7e5e4";
    ctx.beginPath();
    ctx.arc(e.x + e.vx * k, e.y + e.vy * k, 2.5 + k * 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

// ====== ANM1: hareketli her şeye hafif canlılık (yalnız GÖRÜNTÜ) ======
// Kullanıcı (28 Kasım 2026): "atışlara animasyon ekle, arkaya ışıldama bıraksın, bu tür hareketli her şeyde animasyonlar olmalı".
// Hiçbir oyun durumu, çarpışma, süre ya da çevrimiçi alan değişmez: yalnız nesneye "_" önekli görsel alanlar (_dg, _iz) yazılır
// (eşitlenmez) ve performance.now() kullanılır. Rastgelelik yok: kıvılcım fazı konumdan, deterministik sin ile gelir.
// Tüm yeni hareketler "hareketi azalt" tercihinde kapanır ya da en aza iner.
const _anmParlamaOnbellek = Object.create(null);
// Yumuşak radyal parıltı resmi (renk başına bir kez çizilir; karede yalnız drawImage)
function anmParlamaResmi(renk) {
  let c = _anmParlamaOnbellek[renk];
  if (c) return c;
  c = document.createElement("canvas"); c.width = c.height = 64;
  const x = c.getContext("2d");
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, `rgba(${renk},0.9)`); g.addColorStop(0.4, `rgba(${renk},0.32)`); g.addColorStop(1, `rgba(${renk},0)`);
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  _anmParlamaOnbellek[renk] = c;
  return c;
}
// Parıltıyı (x, y) merkezli çizer; çağıran "lighter" bileşimini kurar ve geri alır
function anmParlama(ctx, x, y, r, renk, alfa) {
  ctx.globalAlpha = alfa;
  ctx.drawImage(anmParlamaResmi(renk), x - r, y - r, r * 2, r * 2);
}
// Belirme "pop"u: nesne ilk çizildiğinde küçükten büyüyüp hafifçe aşar (ease-out back). Az harekette hep 1.
function anmAcilis(o, now, sure = 380) {
  if (o._dg === undefined) o._dg = now;
  if (aeAzHareket()) return 1;
  const k = (now - o._dg) / sure;
  if (k >= 1) return 1;
  if (k <= 0) return 0.05;
  const c = 1.9, e = 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2);
  return Math.max(0.05, e);
}
// Dört köşeli kıvılcım: ~1,4 sn'de bir kısa parlar (faz konumdan); az harekette çizilmez
function anmKivilcim(ctx, x, y, r, faz, now, renk = "#ffffff") {
  if (aeAzHareket()) return false;
  const k = (((now / 1000 + faz) / 1.4) % 1 + 1) % 1;
  if (k > 0.28) return false;
  const s = Math.sin((k / 0.28) * Math.PI);
  const a = r * s, b = a * 0.2;
  ctx.save();
  ctx.translate(x, y); ctx.rotate(k * 1.2);
  ctx.globalAlpha = 0.5 + 0.5 * s;
  ctx.fillStyle = renk;
  ctx.beginPath();
  ctx.moveTo(0, -a); ctx.lineTo(b, -b); ctx.lineTo(a, 0); ctx.lineTo(b, b);
  ctx.lineTo(0, a); ctx.lineTo(-b, b); ctx.lineTo(-a, 0); ctx.lineTo(-b, -b);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  return true;
}
// Toplanabilirin yukarı-aşağı süzülmesi (game.js drawPickup ile aynı formül; az harekette durur)
function anmPickupBob(p, now) {
  return aeAzHareket() ? 0 : Math.sin(now / 200 + p.x) * 3;
}
const ANM_PICKUP_RENK = { para: "253,224,71", kalp: "252,165,165", guc: "253,224,71", elmas: "96,165,250", zumrut: "52,211,153" };
// Toplanabilir: yerde süzülmeyle birlikte daralıp genişleyen yumuşak gölge + renkli ışıltı; ardından (gövdenin üstüne) kıvılcım
function anmPickupAlti(ctx, p, now, u) {
  const bob = anmPickupBob(p, now);
  const yuk = u ? Math.min(1, u.yuk) : 0;
  ctx.fillStyle = u ? "rgba(0,0,0," + 0.22 * (1 - 0.5 * yuk) + ")" : "rgba(0,0,0,0.22)";
  const w = 9 * (1 + bob * 0.06) * (1 - 0.45 * yuk);
  ctx.beginPath(); ctx.ellipse(p.x + 1 + (u ? u.gx : 0), p.y + 13 + (u ? u.gy : 0), w, w * 0.32, 0, 0, Math.PI * 2); ctx.fill();
  const renk = ANM_PICKUP_RENK[p.kind];
  if (renk && !aeAzHareket()) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const nabiz = 0.5 + 0.5 * Math.sin(now / 420 + p.x * 0.07);
    anmParlama(ctx, p.x + (u ? u.dx : 0), p.y + bob + (u ? u.dy : 0), 17 + nabiz * 3, renk, 0.22 + nabiz * 0.14);
    ctx.restore();
  }
}
function anmPickupUstu(ctx, p, now, u) {
  if (p.kind === "elmas" || p.kind === "zumrut") return; // mücevherin kendi parıltısı var (N07)
  const bob = anmPickupBob(p, now);
  const faz = p.x * 0.017 + p.y * 0.011;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  anmKivilcim(ctx, p.x + 6 + (u ? u.dx : 0), p.y + bob - 7 + (u ? u.dy : 0), p.kind === "guc" ? 8 : 6, faz, now, p.kind === "kalp" ? "#fecaca" : "#fff7cc");
  ctx.restore();
}
// Roket: arkasında solan turuncu ışık izi + titreyen kafa parıltısı (konum geçmişi mermi nesnesinde, durum değil)
function anmRoketIzi(ctx, e, now) {
  const az = aeAzHareket();
  const iz = e._iz || (e._iz = []);
  const son = iz[iz.length - 1];
  if (!son || Math.hypot(e.x - son.x, e.y - son.y) >= 6) { iz.push({ x: e.x, y: e.y }); if (iz.length > (az ? 3 : 9)) iz.shift(); }
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (let i = 0; i < iz.length - 1; i++) {
    const k = (i + 1) / iz.length;
    anmParlama(ctx, iz[i].x, iz[i].y, 5 + k * 9, "251,146,60", 0.1 + k * 0.28);
  }
  const titre = az ? 0 : Math.sin(now / 45 + e.x * 0.1) * 0.12;
  anmParlama(ctx, e.x, e.y, 20, "254,215,170", 0.42 + titre);
  ctx.restore();
}
// Yürüyen botun / petin hafif yalpalaması (radyan)
function anmYalpa(faz, genlik) {
  return aeAzHareket() ? 0 : Math.sin(faz) * genlik;
}

// ====== PTL1: bomba ve füze patlamaları (yalnız GÖRÜNTÜ; parça A) ======
// Kullanıcı (28 Kasım 2026): "bomba füze bunlar gerçek animasyonlarla çalışsın ve hayaletlerde patlama etkisi ile saçılma
// etkisi oluştursun". Hasar, yarıçap, itme ve ağ burada YOK: game.js bu işlevleri çağırır (r = oyun yarıçapı: bomba 200, füze 110).
// Patlamanın kendisi (ateş topu, halka, kor, duman, iz) tamamen KOD ile çizilir, resim kullanılmaz (BOM1; aşağıda). Bombanın uçan
// gövdesi için esya-bomba resmi (varsa pt-bomba*) kalır. Her karede dizgi/nesne kurulmaz: kayıtlar havuzlu ve sınırlı;
// rastgelelik aeRast ile. Az hareket: sarsıntı, parlama, kor, duman, dönme, nabız ve ez-uzat yok; yalnız sade halka ve yerdeki iz.
const PATLAMA_ENCOK = 3;                       // aynı anda tam katmanlı patlama; fazlası yalnız kare dizisi + halka
const AE_PATLAMA_KAYIT = 4;                    // halka kaydı üst sınırı (tam 3 + 1)
const AE_ENKAZ_MAX = 90, AE_DUMAN_MAX = 16, AE_IZ_MAX = 12, AE_BOMBA_MAX = 6;
const AE_PATLAMA_HALKA_MS = 450, AE_PATLAMA_TAM_MS = 1250, AE_ENKAZ_MS = 800, AE_DUMAN_MS = 1300, AE_IZ_MS = 10000;
// BAL2 (kullanıcı, 2 Aralık 2026: "bombanın patlama efektini çok daha güzel yapalım, hem kod hem resim, karışık"): ChatGPT kiti (PT01:
// ptl-ates-1..8 kare dizisi, ptl-duman, ptl-yildiz, ptl-sok halka, ptl-catlak zemin lekesi) + kodla katmanlar (ekleme parlaması, savrulan
// yıldız/kıvılcım/toprak kırıntısı, yükselen duman yumakları, sarsıntı). Resimler yüklenmediyse eski kod çizimi yedek olarak çalışır.
const AE_KARE_SAYI = 8, AE_KARE_MS = 78;      // 8 kare × 78 ms = 624 ms
const AE_ATES_CAP = 1.76, AE_SOK_CAP = 3.3;   // resim tuvali / r: ateş topu tuvalin %71'i (≈1,25 r); halka gövdesi tuvalin %60'ı (2 r)
AE.sonPatlama = []; // son patlamalar {x, y, r, bas, tur} (en çok 8): istemcide ölen hayaletin fırlama yönü için (ağ alanı yok)
// IZ2 (kullanıcı, 2 Aralık 2026: "bombanın düştüğü yerde 1 dk boyunca zamanla soğuyan iz oluşsun"): iz 60 sn kalır;
// ilk AE_IZ_SICAK_MS boyunca kızgın (sarı-turuncu → kızıl) parlar ve korları söner, sonra kararmış yanık olarak durur, son 10 sn'de silinir.
// BAL3 (kullanıcı, 3 Aralık 2026: "bomba atılmış alan görseli hemen her şeyi kapatıyor"): iz yalnız ZEMİN katmanında (game.js render: zemin
// dokusundan hemen sonra), soluk (en çok AE_IZ_ALFA), yumuşak kenarlı, patlama yarıçapını aşmaz, 10 sn'de söner (ilk 4 sn kızgın, son 4 sn
// silinir), en çok 12 iz (en eski önce gider); üst üste düşen bombalar aynı lekeyi tazeler (birikip koyu leke olmaz); bina/köprü üstüne iz konmaz.
const AE_IZ_SICAK_MS = 4000, AE_IZ_SON_MS = 4000, AE_IZ_ALFA = 0.45, AE_IZ_BIRLES = 0.5;
const AE_ITME_MS = 250, AE_ITME_PARLA_MS = 80, AE_DON_MS = 550;
AE.patlamalar = [];   // halka + yerel parlama kayıtları {x, y, r, bas, bit, tam}
AE.enkaz = [];        // saçılan parçalar
AE.dumanlar = [];     // duman karesi kayıtları
AE.izler = [];        // yerdeki yanık izi (varlıkların altında)
AE.bombalar = [];     // havadaki / fitildeki bombalar
AE.kalkis = [];       // füze namlu parlaması (en çok 1)
let _aePtTohum = 0;
function aePtRast() { return aeRast(++_aePtTohum + 0.37); }
// İsteğe bağlı Z51 parçaları (pt-bomba, pt-bomba-kizgin, pt-iz, pt-enkaz-1/2): yoksa kod çizimi
function aePt(ad) { return typeof gorsel === "function" ? gorsel("pt-" + ad) : null; }

// Bomba: (x0, y0)'dan (x1, y1)'e yay çizerek uçar, yere değer, fitil yanar. Yalnız görsel kayıt; patlamayı game.js tetikler.
function aeBombaAt(x0, y0, x1, y1, ucus = 0.40, fitil = 0.20, now = performance.now()) {
  const e = AE.bombalar.length >= AE_BOMBA_MAX ? AE.bombalar.shift() : {};
  e.x0 = x0; e.y0 = y0; e.x1 = x1; e.y1 = y1;
  e.bas = now; e.ucus = ucus * 1000; e.fitil = fitil * 1000;
  e.yay = Math.min(90, 60 + 0.1 * Math.hypot(x1 - x0, y1 - y0)); // görsel yükseklik: z(u) = 4·YAY·u·(1−u)
  e.patlamaAni = now + e.ucus + e.fitil;
  AE.bombalar.push(e);
  return { patlamaAni: e.patlamaAni };
}

// Havadaki ve fitildeki bombalar (varlık katmanında). Süresi dolan kayıt silinir.
function aeBombalariCiz(ctx, now = performance.now()) {
  const L = AE.bombalar;
  if (!L.length) return;
  const az = aeAzHareket();
  ctx.save();
  for (let i = L.length - 1; i >= 0; i--) {
    const e = L[i];
    if (now >= e.patlamaAni) { L.splice(i, 1); continue; }
    const t = now - e.bas;
    if (t < 0) continue;
    let x, y, z = 0, u = 1, olcek = 1, fitil = -1;
    if (t < e.ucus) {
      u = t / e.ucus;
      x = e.x0 + (e.x1 - e.x0) * u; y = e.y0 + (e.y1 - e.y0) * u;
      z = 4 * e.yay * u * (1 - u);
      olcek = 1 + 0.25 * Math.sin(Math.PI * u);
    } else {
      x = e.x1; y = e.y1;
      fitil = (t - e.ucus) / e.fitil;
      if (!az) olcek = 1 + 0.15 * (0.5 - 0.5 * Math.cos(4 * Math.PI * fitil)); // iki nabız
    }
    if (!aeEkranda(x, y, 60)) continue;
    // Yer gölgesi: bomba yükseldikçe küçülür ve silikleşir
    const yuk = Math.min(1, z / e.yay);
    ctx.globalAlpha = 0.3 * (1 - 0.5 * yuk);
    ctx.fillStyle = "#000";
    ctx.beginPath(); ctx.ellipse(x, y + 4, 11 * (1 - 0.45 * yuk), 4 * (1 - 0.45 * yuk), 0, 0, Math.PI * 2); ctx.fill();
    // Bomba gövdesi (resim varsa resim; fitilde kızgın resim ya da kırmızı ışıma)
    const kizgin = fitil >= 0 ? aePt("bomba-kizgin") : null;
    const im = kizgin || aePt("bomba") || (typeof gorsel === "function" ? gorsel("esya-bomba") : null);
    ctx.globalAlpha = 1;
    ctx.save();
    ctx.translate(x, y - z);
    if (!az && fitil < 0) ctx.rotate(u * 3 * Math.PI); // 540°
    ctx.scale(olcek, olcek);
    if (im) resmiKutuyaCiz(ctx, im, -15, -15, 30, 30);
    else {
      ctx.fillStyle = "#1f2937";
      ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    if (fitil >= 0 && !kizgin) {
      ctx.globalCompositeOperation = "lighter";
      anmParlama(ctx, x, y - 2, 22 * olcek, "239,68,68", 0.3 + 0.5 * fitil);
      ctx.globalCompositeOperation = "source-over";
    }
    // Fitilin kıvılcımı
    if (!az) {
      ctx.globalAlpha = 1;
      ctx.fillStyle = "#fde047";
      aeYildiz(ctx, x + 7 * olcek, y - z - 14 * olcek, 2.2 + 1.4 * Math.abs(Math.sin(now / 30)));
    }
  }
  ctx.restore();
}

// ---- Kod çizimi patlama (BOM1; kullanıcı 2 Aralık 2026: "bomba patlama efektini tamamen koda çevirelim") ----
// Resim karesi (an-patlama, an-duman, pt-*) bomba ve füze patlamasında KULLANILMAZ. Katmanlar, alttan üste:
// yerde yanık iz → gri duman bulutçukları → ateş topu (dalgalı kenarlı, turuncudan kırmızıya soğur) → şok halkası →
// kor/kıvılcım parçacıkları → beyaz-sarı çekirdek parlaması. Küçük tuvaller (ateş topu, duman) bir kez çizilip önbelleğe
// alınır; karede yalnız drawImage ve tek yolda toplu fill. Kayıtlar havuzludur (AE._havuz); rastgelelik aePtRast ile.
const AE_ATES_MS = 420, AE_CEKIRDEK_MS = 140, AE_SICAK_MS = 340;
AE._havuz = [];
function aePtAl(L, max) { return L.length >= max ? L.shift() : (AE._havuz.pop() || {}); }
function aePtVer(e) { if (e && AE._havuz.length < 96) AE._havuz.push(e); }
function aePtTuval(n) { const c = document.createElement("canvas"); c.width = c.height = n; return c; }
const _aePtOnbellek = {};
// Dalgalı kenarlı ateş topu: 11 yuvarlak dil; sıcak: sarı-turuncu, soğuk: kızıl-kahve
function aePtAtesResmi(soguk) {
  const ad = soguk ? "ates-soguk" : "ates-sicak";
  if (_aePtOnbellek[ad]) return _aePtOnbellek[ad];
  const N = 128, c = aePtTuval(N), x = c.getContext("2d"), m = N / 2;
  x.beginPath();
  for (let i = 0; i <= 96; i++) {
    const a = i / 96 * Math.PI * 2;
    const r = m * (0.80 + 0.10 * Math.cos(a * 11) + 0.05 * Math.sin(a * 3 + 1));
    if (i === 0) x.moveTo(m + Math.cos(a) * r, m + Math.sin(a) * r); else x.lineTo(m + Math.cos(a) * r, m + Math.sin(a) * r);
  }
  x.closePath();
  const g = x.createRadialGradient(m, m, 0, m, m, m * 0.95);
  if (soguk) { g.addColorStop(0, "#fb923c"); g.addColorStop(0.45, "#ea580c"); g.addColorStop(0.8, "#b91c1c"); g.addColorStop(1, "#7f1d1d"); }
  else { g.addColorStop(0, "#fffbd0"); g.addColorStop(0.28, "#fde047"); g.addColorStop(0.62, "#fb923c"); g.addColorStop(1, "#ef4444"); }
  x.fillStyle = g; x.fill();
  return (_aePtOnbellek[ad] = c);
}
// Yumuşak gri duman bulutçuğu
function aePtDumanResmi() {
  if (_aePtOnbellek.duman) return _aePtOnbellek.duman;
  const N = 64, c = aePtTuval(N), x = c.getContext("2d");
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(214,219,228,0.95)"); g.addColorStop(0.55, "rgba(160,168,184,0.65)"); g.addColorStop(1, "rgba(130,140,158,0)");
  x.fillStyle = g; x.fillRect(0, 0, N, N);
  return (_aePtOnbellek.duman = c);
}

// Patlama: şok halkası + yerdeki iz her patlamada; tam katmanlı (kare dizisi, parlama, kor/yıldız/toprak, duman) en çok PATLAMA_ENCOK tane.
// tur: "bomba" (r 200), "balon" (balon bombası, r 170; ekran parlaması yok, sarsıntı küçük; 12-14 patlama art arda) ya da "roket".
// kendi=false (izleyen oyuncu): ekran parlaması ve sarsıntı yok. Parçacık bütçesi aynı anda süren tam patlama sayısına göre paylaşılır
// (1 tam: %100, 2: %75, 3: %55), böylece art arda patlamada kare takılmaz. Az hareket: tek durağan kare + sade halka + yerdeki iz.
function aePatlamaEkle(x, y, r, tur = "bomba", kendi = true, now = performance.now()) {
  const roket = tur === "roket", balon = tur === "balon";
  if (kendi) { if (roket) aeSarsinti(0.15, 3); else if (balon) aeSarsinti(0.22, 4.5); else aeBombaVurus(x, y); } // az harekette hepsi kendiliğinden keser
  const son = AE.sonPatlama.length >= 8 ? AE.sonPatlama.shift() : {};
  son.x = x; son.y = y; son.r = r; son.bas = now; son.tur = tur;
  AE.sonPatlama.push(son);
  // Yerdeki iz ekran dışında da kaydedilir (geri dönünce görünür)
  const izler = AE.izler;
  const izYasak = typeof balonYasakMi === "function" && balonYasakMi(x, y, 1); // bina/köprü üstüne iz konmaz (BAL3)
  const izTohum = aePtRast(); // iz konsa da konmasa da çekilir: tohumlu rastgele dizisi (parçalar vb.) değişmez
  if (!izYasak) {
    for (let i = izler.length - 1; i >= 0; i--) { // yakın eski iz tazelenir: üst üste birikip koyu leke olmaz
      const e = izler[i], dx = e.x - x, dy = e.y - y, m = AE_IZ_BIRLES * Math.max(r, e.r);
      if (dx * dx + dy * dy < m * m) aePtVer(izler.splice(i, 1)[0]);
    }
    const iz = aePtAl(izler, AE_IZ_MAX);
    iz.x = x; iz.y = y; iz.r = r; iz.bas = now; iz.t = izTohum;
    izler.push(iz);
  }
  if (!aeEkranda(x, y, r)) return;
  const L = AE.patlamalar;
  let tam = 0;
  for (let i = L.length - 1; i >= 0; i--) { if (now >= L[i].bit) aePtVer(L.splice(i, 1)[0]); else if (L[i].tam) tam++; }
  const tamMi = tam < PATLAMA_ENCOK;
  // Kayıt dolunca tam katmanlı kayıt düşmez (sayımı bozar): önce en eski halka-yalnız kayıt gider
  let p;
  if (L.length >= AE_PATLAMA_KAYIT) {
    let j = 0;
    while (j < L.length - 1 && L[j].tam) j++;
    p = L.splice(j, 1)[0];
  } else p = AE._havuz.pop() || {};
  p.x = x; p.y = y; p.r = r; p.bas = now; p.tam = tamMi; p.tur = tur; p.ayna = aePtRast() < 0.5;
  p.bit = now + (tamMi ? AE_PATLAMA_TAM_MS : AE_KARE_SAYI * AE_KARE_MS + 100);
  L.push(p);
  const pp = typeof ppPatlat === "function"; // BOM2: zemine göre resimli parçalar (patlama-parca.js)
  if (!tamMi) { if (pp) ppPatlat(x, y, r, tur, 0, now); return; }
  if (aeAzHareket()) { if (pp) ppPatlat(x, y, r, tur, 1, now); return; }
  const f = tam === 0 ? 1 : tam === 1 ? 0.75 : 0.55;
  const resimli = pp && ppPatlat(x, y, r, tur, f, now); // resim yoksa false: kodlu toprak kırıntısı yedek
  const say = (n) => Math.max(2, Math.round(n * f));
  // Kor (iri turuncu) ve kıvılcım (sarı): merkezden dışa, hız r'ye oranlı, sürtünme 3/sn, hafif yerçekimi; 0,8 sn
  const nk = say(roket ? 6 : 12);
  for (let i = 0; i < nk; i++) {
    const e = aePtAl(AE.enkaz, AE_ENKAZ_MAX);
    const a = (i + aePtRast() * 0.8) / nk * Math.PI * 2, hiz = r * (1.6 + 1.8 * aePtRast());
    e.x = x; e.y = y; e.vx = Math.cos(a) * hiz; e.vy = Math.sin(a) * hiz;
    e.bas = now; e.t = i & 1; e.b = e.t ? 5.5 + 2 * aePtRast() : 3.2 + 1.4 * aePtRast();
    AE.enkaz.push(e);
  }
  // Yıldız/kıvılcım resimleri: dönerek savrulur (t = 2); resim yoksa atlanır
  if (!roket && aePtl("yildiz")) {
    const ny = say(balon ? 6 : 8);
    for (let i = 0; i < ny; i++) {
      const e = aePtAl(AE.enkaz, AE_ENKAZ_MAX);
      const a = (i + aePtRast() * 0.9) / ny * Math.PI * 2, hiz = r * (1.3 + 1.4 * aePtRast());
      e.x = x; e.y = y; e.vx = Math.cos(a) * hiz; e.vy = Math.sin(a) * hiz;
      e.bas = now; e.t = 2; e.b = 9 + 8 * aePtRast(); e.don = (aePtRast() - 0.5) * 12;
      AE.enkaz.push(e);
    }
  }
  // Toprak/çakıl kırıntıları: yukarı fırlayıp yerçekimiyle düşer (t = 3, koyu kahve)
  const nt = resimli ? 0 : say(roket ? 4 : 10);
  for (let i = 0; i < nt; i++) {
    const e = aePtAl(AE.enkaz, AE_ENKAZ_MAX);
    const a = aePtRast() * Math.PI * 2, hiz = r * (0.9 + 1.4 * aePtRast());
    e.x = x; e.y = y; e.vx = Math.cos(a) * hiz * 0.8; e.vy = Math.sin(a) * hiz * 0.5 - r * 1.6;
    e.bas = now; e.t = 3; e.b = 2.2 + 2.2 * aePtRast();
    AE.enkaz.push(e);
  }
  // Duman yumakları: merkezden 0,3 r açıkta, 0,15 sn'de belirir, yavaşça yükselir ve genişler
  const nd = Math.max(1, Math.round((roket ? 2 : balon ? 3 : 4) * (f < 1 ? 0.7 : 1)));
  const a0 = aePtRast() * Math.PI * 2;
  for (let i = 0; i < nd; i++) {
    const d = aePtAl(AE.dumanlar, AE_DUMAN_MAX);
    const a = a0 + i * (Math.PI * 2 / nd);
    d.x = x + Math.cos(a) * 0.3 * r; d.y = y + Math.sin(a) * 0.3 * r;
    d.bas = now + 150; d.boyut = 0.24 * r + 0.08 * r * aePtRast(); d.yuk = 26; d.don = (aePtRast() - 0.5) * 0.8;
    AE.dumanlar.push(d);
  }
}

// En yakın yeni patlamadan dışa yön (radyan) ve tür: istemcide (patlamayı kendi hesaplamadığı) hayalet ölürken fırlama yönü için.
// maxMs içinde, hayalet patlamanın r + 30 yarıçapındaysa { aci, tur }; yoksa null. Sonuç nesnesi yeniden kullanılır.
const _aeYon = { aci: 0, tur: "bomba" };
function aePatlamaYonu(x, y, maxMs = 700, now = performance.now()) {
  let en = Infinity, bul = null;
  for (const s of AE.sonPatlama) {
    if (now - s.bas > maxMs || now < s.bas) continue;
    const d = Math.hypot(x - s.x, y - s.y);
    if (d < s.r + 30 && d < en) { en = d; bul = s; }
  }
  if (!bul) return null;
  _aeYon.aci = en < 1 ? 0 : Math.atan2(y - bul.y, x - bul.x); _aeYon.tur = bul.tur;
  return _aeYon;
}
function aePtl(ad) { return typeof gorsel === "function" ? gorsel("ptl-" + ad) : null; }

// Yerdeki yanık izleri (IZ2): varlıkların ALTINDA çizilir. 60 sn: önce kızgın ışıma (sıcak → kızıl sprite geçişi) ve
// tohumlu kor noktaları zamanla söner, koyu yanık kalır; son 10 sn'de silinir. Karede gradyan/nesne yok (önbellekli sprite).
function aeIzIsikResmi(sicak) {
  const ad = sicak ? "izSicak" : "izSoguk";
  if (_aePtOnbellek[ad]) return _aePtOnbellek[ad];
  const c = document.createElement("canvas"); c.width = c.height = 64;
  const x = c.getContext("2d"), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  if (sicak) { g.addColorStop(0, "rgba(255,236,150,1)"); g.addColorStop(0.35, "rgba(255,150,40,0.85)"); g.addColorStop(0.7, "rgba(200,60,20,0.35)"); }
  else { g.addColorStop(0, "rgba(190,50,20,0.9)"); g.addColorStop(0.45, "rgba(120,30,15,0.55)"); g.addColorStop(0.8, "rgba(60,15,8,0.15)"); }
  g.addColorStop(1, "rgba(0,0,0,0)");
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  return (_aePtOnbellek[ad] = c);
}
function aeIzYanikResmi() { // yumuşak kenarlı koyu yanık lekesi (önbellekli)
  if (_aePtOnbellek.izYanik) return _aePtOnbellek.izYanik;
  const c = document.createElement("canvas"); c.width = c.height = 64;
  const x = c.getContext("2d"), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(28,16,8,1)"); g.addColorStop(0.55, "rgba(28,16,8,0.8)"); g.addColorStop(1, "rgba(28,16,8,0)");
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  return (_aePtOnbellek.izYanik = c);
}
function aePatlamaZeminCiz(ctx, now = performance.now()) {
  const L = AE.izler;
  if (!L.length) return;
  const az = aeAzHareket();
  ctx.save();
  for (let i = L.length - 1; i >= 0; i--) {
    const e = L[i], yas = now - e.bas;
    if (yas >= AE_IZ_MS) { aePtVer(L.splice(i, 1)[0]); continue; }
    if (yas < 0 || !aeEkranda(e.x, e.y, e.r)) continue;
    const sil = yas > AE_IZ_MS - AE_IZ_SON_MS ? (AE_IZ_MS - yas) / AE_IZ_SON_MS : 1;
    const rx = 0.45 * e.r, ry = 0.30 * e.r;
    const ct = aePtl("catlak"); // BAL2: ChatGPT çatlak toprak lekesi, yanığın altında (iz süresince)
    const A = AE_IZ_ALFA * sil; // hiçbir katman AE_IZ_ALFA'yı aşmaz (BAL3)
    if (ct) { const cw = 1.1 * e.r, ch = Math.min(cw * ct.height / ct.width, 2 * e.r); ctx.globalAlpha = A * Math.min(1, yas / 250); ctx.drawImage(ct, e.x - cw / 2, e.y - ch / 2, cw, ch); }
    // Koyu yanık: yumuşak kenarlı sprite, ilk 1 sn'de koyulaşır (yarıçap <= 0,52 r)
    ctx.globalAlpha = A * 0.85 * Math.min(1, yas / 1000 + 0.4);
    ctx.drawImage(aeIzYanikResmi(), e.x - rx * 1.15, e.y - ry * 1.15, rx * 2.3, ry * 2.3);
    if (yas >= AE_IZ_SICAK_MS) continue;
    // Soğuma: k 0 → 1; ışıma (1 - k)^1.6 ile söner, renk sıcaktan kızıla kayar
    const k = yas / AE_IZ_SICAK_MS, isik = Math.pow(1 - k, 1.25);
    const nabiz = az ? 1 : 0.88 + 0.12 * Math.sin(now / 260 + e.t * 6.283);
    if (az) { // az hareket: resim/kor yok; soğuma tek renkli dolguyla (turuncu → kızıl) gösterilir
      ctx.globalAlpha = A * isik;
      ctx.fillStyle = k < 0.45 ? "#e8752a" : "#a8361a";
      ctx.beginPath(); ctx.ellipse(e.x, e.y, rx * 0.8, ry * 0.8, 0, 0, Math.PI * 2); ctx.fill();
      continue;
    }
    const gw = rx * 1.5, gh = ry * 1.5;
    const sicak = Math.max(0, 1 - k * 2.2); // ilk ~%45'te sarı-turuncu, sonra yalnız kızıl
    if (sicak > 0) { ctx.globalAlpha = A * isik * sicak * nabiz; ctx.drawImage(aeIzIsikResmi(true), e.x - gw, e.y - gh, gw * 2, gh * 2); }
    ctx.globalAlpha = A * isik * nabiz;
    ctx.drawImage(aeIzIsikResmi(false), e.x - gw, e.y - gh, gw * 2, gh * 2);
    // Korlar: 6 tohumlu nokta, her biri kendi hızında söner (ilk 1-4 sn)
    for (let j = 0; j < 6; j++) {
      const a = aeRast(e.t * 97 + j * 1.7) * 6.283, d = Math.sqrt(aeRast(e.t * 53 + j * 2.3));
      const omur = 1200 + 2600 * aeRast(e.t * 31 + j * 3.1);
      if (yas >= omur) continue;
      const q = 1 - yas / omur, tit = az ? 1 : 0.7 + 0.3 * Math.sin(now / (120 + 40 * j) + j);
      ctx.globalAlpha = A * q * tit;
      ctx.fillStyle = q > 0.6 ? "#ffd166" : q > 0.3 ? "#ff8a3d" : "#c2401c";
      const s = 1.5 + 1.5 * q;
      ctx.fillRect(e.x + Math.cos(a) * rx * 0.8 * d - s / 2, e.y + Math.sin(a) * ry * 0.8 * d - s / 2, s, s);
    }
  }
  ctx.restore();
}

// Duman, ateş topu (kare dizisi), şok halkası, kor/yıldız/toprak, parlama ve füze namlu parlaması (varlıkların ÜSTÜNDE)
function aePatlamaCiz(ctx, now = performance.now()) {
  const P = AE.patlamalar, En = AE.enkaz, Du = AE.dumanlar, K = AE.kalkis;
  if (!P.length && !En.length && !Du.length && !K.length) return;
  const az = aeAzHareket();
  ctx.save();
  // Duman: yumak büyür, yükselir, söner (resim varsa ChatGPT duman yumağı, yoksa kod çizimi bulutçuk)
  if (Du.length) {
    const rs = aePtl("duman"), im = rs || aePtDumanResmi(), oran = im.height / im.width;
    for (let i = Du.length - 1; i >= 0; i--) {
      const d = Du[i], k = (now - d.bas) / AE_DUMAN_MS;
      if (k >= 1) { aePtVer(Du.splice(i, 1)[0]); continue; }
      if (k < 0) continue;
      const b = d.boyut * (1 + (rs ? 0.95 : 0.5) * k), y = d.y - d.yuk * (now - d.bas) / 1000;
      ctx.globalAlpha = (rs ? 0.62 : 0.6) * (1 - k * k) * Math.min(1, k / 0.12 + 0.2);
      if (rs && d.don) { ctx.save(); ctx.translate(d.x, y); ctx.rotate(d.don * k); ctx.drawImage(im, -b, -b * oran, b * 2, b * 2 * oran); ctx.restore(); }
      else ctx.drawImage(im, d.x - b, y - b * oran, b * 2, b * 2 * oran);
    }
  }
  // Ateş topu: ChatGPT kare dizisi (8 kare × 78 ms, iki kare çapraz geçiş); resim yoksa kod çizimli sıcak/soğuk top
  const f0 = aePtl("ates-1");
  for (let i = P.length - 1; i >= 0; i--) {
    const e = P[i], t = now - e.bas;
    if (t < 0) continue;
    if (az) { // tek durağan kare (ateş topunun en dolu hali) ve sade halka; hareket yok
      const im = aePtl("ates-4");
      if (im && t < AE_PATLAMA_HALKA_MS) { const S = AE_ATES_CAP * e.r * 0.85; ctx.globalAlpha = 1 - t / AE_PATLAMA_HALKA_MS; ctx.drawImage(im, e.x - S / 2, e.y - S / 2, S, S); }
      continue;
    }
    if (f0) {
      const sira = t / AE_KARE_MS;
      if (sira >= AE_KARE_SAYI) continue;
      const a = Math.floor(sira), fr = sira - a;
      const pop = 0.82 + 0.18 * animYumusak(Math.min(1, t / 110)), S = AE_ATES_CAP * e.r * pop * (1 + 0.04 * Math.min(1, sira / AE_KARE_SAYI));
      const im1 = aePtl("ates-" + (a + 1)), im2 = a + 1 < AE_KARE_SAYI && e.tam ? aePtl("ates-" + (a + 2)) : null;
      if (e.ayna) { ctx.save(); ctx.translate(e.x, e.y); ctx.scale(-1, 1); ctx.translate(-e.x, -e.y); }
      if (im1) { ctx.globalAlpha = im2 ? 1 - fr * 0.6 : (a === AE_KARE_SAYI - 1 ? 1 - fr : 1); ctx.drawImage(im1, e.x - S / 2, e.y - S / 2, S, S); }
      if (im2) { ctx.globalAlpha = fr; ctx.drawImage(im2, e.x - S / 2, e.y - S / 2, S, S); }
      if (e.ayna) ctx.restore();
      continue;
    }
    if (!e.tam || t >= AE_ATES_MS) continue;
    const k = t / AE_ATES_MS, R = e.r * 0.55 * (0.25 + 0.75 * animYumusak(Math.min(1, k / 0.7))) * (1 + 0.08 * Math.max(0, k - 0.7));
    const son = k > 0.75 ? (1 - k) / 0.25 : 1, gecis = Math.min(1, Math.max(0, (t - 60) / AE_SICAK_MS));
    ctx.globalAlpha = son;
    ctx.drawImage(aePtAtesResmi(true), e.x - R, e.y - R, R * 2, R * 2);
    ctx.globalAlpha = son * (1 - gecis);
    ctx.drawImage(aePtAtesResmi(false), e.x - R * 0.92, e.y - R * 0.92, R * 1.84, R * 1.84);
  }
  // Şok halkası: ChatGPT halka resmi 0,15 r → r büyür ve solar; resim yoksa ya da az harekette çizgi halka (çizgi 6 → 1 px)
  const sok = az ? null : aePtl("sok");
  ctx.strokeStyle = "#fde68a";
  for (let i = P.length - 1; i >= 0; i--) {
    const e = P[i];
    if (now >= e.bit) { aePtVer(P.splice(i, 1)[0]); continue; }
    const k = (now - e.bas) / AE_PATLAMA_HALKA_MS;
    if (k < 0 || k >= 1) continue;
    if (sok) {
      const R = e.r * (0.15 + 0.85 * animYumusak(k)), S = AE_SOK_CAP * R;
      ctx.globalAlpha = (1 - k) * 0.95;
      ctx.drawImage(sok, e.x - S / 2, e.y - S / 2, S, S);
      continue;
    }
    ctx.globalAlpha = (1 - k) * 0.9;
    ctx.lineWidth = 6 - 5 * k;
    ctx.beginPath(); ctx.arc(e.x, e.y, e.r * animYumusak(k), 0, Math.PI * 2); ctx.stroke();
  }
  // Kor/kıvılcım ve toprak: renk gruplarına göre tek yolda tek fill; yarıçap zamanla küçülür. Yıldız resimleri ayrı çizilir.
  if (En.length) {
    for (let i = En.length - 1; i >= 0; i--) if (now - En[i].bas >= AE_ENKAZ_MS) aePtVer(En.splice(i, 1)[0]);
    ctx.globalAlpha = 1;
    for (let t = 0; t < 4; t++) {
      if (t === 2) continue;
      ctx.fillStyle = t === 0 ? "#fef08a" : t === 1 ? "#fb923c" : "#6b4a2b";
      ctx.beginPath();
      let dolu = false;
      for (let i = 0; i < En.length; i++) {
        const e = En[i];
        if (e.t !== t) continue;
        const yas = now - e.bas;
        if (yas < 0) continue;
        const s = yas / 1000, k = yas / AE_ENKAZ_MS, f = (1 - Math.exp(-3 * s)) / 3, rr = e.b * (1 - k * k * (t === 3 ? 0.5 : 1));
        if (rr < 0.4) continue;
        const px = e.x + e.vx * f, py = e.y + e.vy * f + (t === 3 ? 700 : 140) * s * s;
        ctx.moveTo(px + rr, py); ctx.arc(px, py, rr, 0, Math.PI * 2);
        dolu = true;
      }
      if (dolu) ctx.fill();
    }
    const ys = aePtl("yildiz");
    if (ys) {
      const oran = ys.height / ys.width;
      for (let i = 0; i < En.length; i++) {
        const e = En[i];
        if (e.t !== 2) continue;
        const yas = now - e.bas;
        if (yas < 0) continue;
        const s = yas / 1000, k = yas / AE_ENKAZ_MS, f = (1 - Math.exp(-3 * s)) / 3, b = e.b * (1 - 0.6 * k * k) * 1.2;
        const px = e.x + e.vx * f, py = e.y + e.vy * f + 120 * s * s;
        ctx.globalAlpha = Math.min(1, (1 - k) * 1.6);
        ctx.save(); ctx.translate(px, py); ctx.rotate(e.don * s);
        ctx.drawImage(ys, -b, -b * oran, b * 2, b * 2 * oran);
        ctx.restore();
      }
    }
  }
  // Çekirdek parlaması (beyaz-sarı, 0-0,14 sn) + sıcak ışık (turuncu, 0,34 sn) ve füze namlu parlaması: toplamalı karışım
  ctx.globalCompositeOperation = "lighter";
  if (!az) {
    for (let i = P.length - 1; i >= 0; i--) {
      const e = P[i];
      if (!e.tam) continue;
      const k = (now - e.bas) / AE_CEKIRDEK_MS, k2 = (now - e.bas) / AE_SICAK_MS;
      if (k2 >= 0 && k2 < 1) anmParlama(ctx, e.x, e.y, 1.1 * e.r, "251,146,60", 0.5 * (1 - k2));
      if (k >= 0 && k < 1) anmParlama(ctx, e.x, e.y, 0.8 * e.r, "255,248,200", 1 - k);
    }
    for (let i = K.length - 1; i >= 0; i--) {
      const k = (now - K[i].bas) / 120;
      if (k >= 1) { K.splice(i, 1); continue; }
      if (k >= 0) anmParlama(ctx, K[i].x, K[i].y, 22, "254,215,170", 1 - k);
    }
  } else K.length = 0;
  ctx.restore();
}

// Füze namlu parlaması; roketin 0,6 → 1,0 ölçekle belirmesi aeRoketCiz'de (roketin ilk çizim anından)
function aeRoketKalkis(x, y, aci, now = performance.now()) {
  if (aeAzHareket()) return;
  const k = AE.kalkis[0] || (AE.kalkis[0] = {});
  k.x = x + Math.cos(aci) * 14; k.y = y + Math.sin(aci) * 14; k.bas = now;
}

// İtilen hayaletin ez-uzat, beyaz parıltı ve dönme durumu (g._aeItme; ağa/oyun durumuna girmez). (nx, ny) itme yönü, guc01 0-1.
// don (radyan, işaretli): bombayla savrulan hayalet 0,55 sn'de bu kadar döner (sendeleyerek); 0 ise dönme yok.
function aeItmeBasla(g, nx, ny, guc01 = 1, now = performance.now(), don = 0, zip = 0, sureMs = 0) {
  if (!g) return;
  if (aeAzHareket()) { g._aeItme = null; return; }
  const it = g._aeItme || (g._aeItme = {});
  it.ac = Math.hypot(nx, ny) > 1e-6 ? Math.atan2(ny, nx) : 0;
  it.guc = Math.max(0, Math.min(1, guc01));
  it.bas = now;
  it.don = Number.isFinite(don) ? don : 0;
  it.zip = zip > 0 ? zip : 0;                 // BAL2: yerden sekme yüksekliği (px); iki sekme, sönümlü
  it.son = sureMs > 0 ? sureMs : AE_DON_MS;   // dönme/sekme süresi (ms)
}
// { sx, sy, aci, parla, don } ya da null. Sonuç nesnesi her çağrıda yeniden kullanılır: hemen okunmalı, saklanmamalı.
// Çizim: yönü aci olan eksende sx, ona dikeyde sy ölçeği; parla 0-1 beyaz parıltı (80 ms); don dönme açısı (radyan, yavaşlayarak durur).
const _aeItmeDon = { sx: 1, sy: 1, aci: 0, parla: 0, don: 0, zip: 0 };
function aeItmeDonusum(g, now = performance.now()) {
  const it = g && g._aeItme;
  if (!it) return null;
  const t = now - it.bas, son = it.don ? (it.son || AE_DON_MS) : AE_ITME_MS;
  if (t >= son || aeAzHareket()) { g._aeItme = null; return null; }
  const k = Math.max(0, t) / AE_ITME_MS, e = k >= 1 ? 0 : (1 - k) * (1 - k);
  _aeItmeDon.sx = 1 + 0.25 * it.guc * e;   // itme yönünde 1,25'e uzar
  _aeItmeDon.sy = 1 - 0.15 * it.guc * e;   // dikeyde 0,85'e ezilir
  _aeItmeDon.aci = it.ac;
  _aeItmeDon.parla = Math.max(0, 1 - t / AE_ITME_PARLA_MS);
  const kd = Math.min(1, Math.max(0, t) / (it.son || AE_DON_MS));
  _aeItmeDon.zip = it.zip ? it.zip * (1 - kd) * Math.abs(Math.sin(kd * Math.PI * 2)) : 0; // iki sönümlü sekme
  _aeItmeDon.don = it.don ? it.don * (1 - (1 - kd) * (1 - kd)) : 0; // ease-out: hızlı döner, yavaşlayıp durur
  return _aeItmeDon;
}

function aePatlamaSayac() {
  let tam = 0;
  for (const e of AE.patlamalar) if (e.tam) tam++;
  return { patlama: tam, enkaz: AE.enkaz.length, duman: AE.dumanlar.length, iz: AE.izler.length, bomba: AE.bombalar.length };
}
