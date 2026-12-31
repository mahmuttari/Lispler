// Hayalet Avcıları BOM2: patlamada zemine göre savrulan resimli parçalar (yalnız GÖRÜNTÜ; hasar, ağ ve oyun durumuna alan girmez).
// Kullanıcı (2 Aralık 2026): "Bomba patlama efekti parçalı resimlerden oluşsun; mesela zeminden, o zemine göre materyaller etrafa uçuşsun."
// anim-ek.js aePatlamaEkle patlama noktasının zemin türünü ppZeminTuru ile bulur, ppPatlat parçaları fırlatır; game.js kare sonunda ppCiz çağırır.
// Parça resimleri pp-<tür>-<1..6> (ChatGPT paftaları PC01-PC02). Resim yüklenmediyse ppPatlat false döner: anim-ek.js kodlu toprak kırıntısına döner.
// Uçuş: yerdeki konum (x, y) + sahte yükseklik z; yay çizer, dönerek yükselir ve düşer, yere değince 1-2 kez seker, 0,8-1,4 sn'de solar.
// Rastgelelik: anim-ek.js aePtRast (tohumlu; Math.random yok).
const PP_MAX = 60;          // eşzamanlı parça (havuz sınırı)
const PP_G = 1500;          // px/sn² (sahte yükseklik için yerçekimi)
const PP_HALKA_MAX = 8;
const PP_TURLER = ["cimen", "tas", "kum", "kar", "tahta", "su", "kul", "orman"];
// Dünya Turu aile kodu → zemin türü (aile zeminleri: gorsel/CHATGPT-ISTEMI-UYUM.md tablosu)
const PP_AILE = { K: "cimen", GDA: "cimen", KS: "tas", DA: "tas", KP: "kum", SH: "kum", SV: "kum", GA: "orman", KA: "orman", LA: "orman" };
// Klasik tema sırası (LEVEL_THEMES): Mor Şato, Yeşil Orman, Çöl, Buz Mağarası, Volkan, Uzay
const PP_TEMA = ["tas", "cimen", "kum", "kar", "kul", "tas"];
const PP = { parca: [], havuz: [], halka: [], son: "" }; // son: en son patlamanın zemin türü (sınama ve hata ayıklama)

function ppAz() { return typeof aeAzHareket === "function" && aeAzHareket(); }
function ppRast() { return typeof aePtRast === "function" ? aePtRast() : 0.5; }

// (x, y) noktasındaki zemin türü (engel sınaması r = 2: r 0'da engelCarpisir hiçbir zaman doğru dönmez): köprü → tahta; su → su (Volkan temasında lav → kul); lav kutusu → kul; sonra ülke ailesi / tema zemini.
function ppZeminTuru(x, y) {
  try {
    if (typeof koprudeMi === "function" && koprudeMi(x, y, 0)) return "tahta";
    const ulke = typeof turUlkesi === "function" ? turUlkesi() : null;
    let ti = -1;
    if (!ulke && typeof getTheme === "function" && typeof LEVEL_THEMES !== "undefined") ti = LEVEL_THEMES.indexOf(getTheme());
    if (typeof collidesWaters === "function" && collidesWaters(x, y, 2)) return ti === 4 ? "kul" : "su";
    if (typeof collidesLavas === "function" && collidesLavas(x, y, 2)) return "kul";
    if (ulke) return PP_AILE[ulke.aile] || "cimen";
    return PP_TEMA[ti] || "tas";
  } catch (e) { return "cimen"; }
}

function ppResim(tur, n) { return typeof gorsel === "function" ? gorsel("pp-" + tur + "-" + n) : null; }
function ppAl() { return PP.parca.length >= PP_MAX ? PP.parca.shift() : (PP.havuz.pop() || {}); }
function ppVer(p) { if (PP.havuz.length < 80) PP.havuz.push(p); }

// Patlama parçalarını fırlatır. f: tam patlamanın bütçe payı (1, 0,75, 0,55); 0: tam olmayan (3'ten fazla eşzamanlı) patlama, 3 parça.
// Zemin türünün resmi yoksa false (çağıran kodlu yedeği kullanır). Az hareket: 3 parça, uçuş yok (son konumlarında belirip solar).
function ppPatlat(x, y, r, tur, f, now = performance.now()) {
  const zt = ppZeminTuru(x, y);
  PP.son = zt;
  if (!ppResim(zt, 1)) return false;
  const az = ppAz(), roket = tur === "roket", balon = tur === "balon";
  let n;
  if (az) n = 3;
  else if (!(f > 0)) n = PP.parca.length < 40 ? 3 : 0;
  else n = Math.max(3, Math.round((roket ? 9 : balon ? 12 : 14) * f));
  const ilk = (ppRast() * 6) | 0;
  let su = 0;
  for (let i = 0; i < n; i++) {
    const idx = ((ilk + i) % 6) + 1;
    const im = ppResim(zt, idx);
    if (!im) continue;
    const p = ppAl();
    const a = (i + ppRast() * 0.8) / n * Math.PI * 2;
    p.im = im; p.tur = zt; p.idx = idx; p.bas = now; p.son = now; p.az = az;
    p.sz = r * (0.13 + 0.08 * ppRast()); // uzun kenar: r 200 → 26-42 px
    p.sabit = false; p.sek = 0; p.sekMax = 1 + (ppRast() < 0.5 ? 1 : 0);
    p.omur = az ? 700 : 800 + 600 * ppRast();
    p.rot = ppRast() * 6.283; p.don = (Math.cos(a) >= 0 ? 1 : -1) * (5 + 9 * ppRast());
    const d = r * (0.45 + 0.9 * ppRast()), vz = 380 + 260 * ppRast(), T = 2 * vz / PP_G, hv = d / (T * 0.95);
    p.x = x; p.y = y; p.z = 6; p.vz = vz; p.vx = Math.cos(a) * hv; p.vy = Math.sin(a) * hv * 0.7;
    if (az) { p.x = x + Math.cos(a) * d * 0.6; p.y = y + Math.sin(a) * d * 0.4; p.z = 0; p.vx = p.vy = p.vz = 0; p.don = 0; p.rot = 0; }
    else if (zt === "su" && (idx === 2 || idx === 6) && su < 2) { // sıçrama yayı ve taç: merkezde büyür ve solar
      su++; p.sabit = true; p.x = x; p.y = y; p.vx = p.vy = p.vz = 0; p.don = 0; p.rot = 0; p.sz = r * 0.42; p.omur = 520;
    }
    PP.parca.push(p);
  }
  if (zt === "su" && !az && n > 0) { // yere yayılan halkalar
    for (let k = 0; k < 2; k++) {
      const h = PP.halka.length >= PP_HALKA_MAX ? PP.halka.shift() : {};
      h.x = x; h.y = y; h.r = r * (0.42 + 0.14 * k); h.bas = now + k * 110;
      PP.halka.push(h);
    }
  }
  return n > 0 || az;
}

// Kare sonunda (varlıkların üstünde, patlamanın kare dizisinden sonra) çizilir: fizik adımı + gölge + parça + halka
function ppCiz(ctx, now = performance.now()) {
  const L = PP.parca, H = PP.halka;
  if (!L.length && !H.length) return;
  for (let i = L.length - 1; i >= 0; i--) { // 1) adım ve silme
    const p = L[i], t = now - p.bas;
    if (t >= p.omur) { ppVer(L.splice(i, 1)[0]); continue; }
    if (p.az || p.sabit) continue;
    const dt = Math.min(0.05, Math.max(0, (now - p.son) / 1000));
    p.son = now;
    p.x += p.vx * dt; p.y += p.vy * dt; p.vz -= PP_G * dt; p.z += p.vz * dt; p.rot += p.don * dt;
    if (p.z <= 0) { // yere değdi: sek (en çok sekMax kez), sonra kayıp durur
      p.z = 0;
      if (p.sek < p.sekMax && p.vz < -60) { p.vz = -p.vz * 0.45; p.vx *= 0.6; p.vy *= 0.6; p.don *= 0.6; p.sek++; }
      else { p.vz = 0; p.vx *= 0.82; p.vy *= 0.82; p.don *= 0.5; }
    }
  }
  ctx.save();
  if (L.length) {
    ctx.globalAlpha = 0.2; ctx.fillStyle = "#000"; // 2) gölgeler: tek yolda tek fill; yükseldikçe küçülür
    ctx.beginPath();
    let golge = false;
    for (let i = 0; i < L.length; i++) {
      const p = L[i];
      if (p.sabit || p.az) continue;
      const w = p.sz * 0.45 * (1 - Math.min(0.6, p.z / 220));
      ctx.moveTo(p.x + w, p.y); ctx.ellipse(p.x, p.y, w, w * 0.45, 0, 0, Math.PI * 2);
      golge = true;
    }
    if (golge) ctx.fill();
    for (let i = 0; i < L.length; i++) { // 3) parçalar
      const p = L[i], t = now - p.bas, k = t / p.omur;
      const im = p.im, oran = (im.naturalHeight || im.height) / (im.naturalWidth || im.width);
      if (p.sabit) {
        const s = p.sz * (0.6 + 0.9 * k);
        ctx.globalAlpha = Math.max(0, 1 - k) * 0.95;
        ctx.drawImage(im, p.x - s / 2, p.y - s * oran * 0.5 - s * 0.35 * k, s, s * oran);
        continue;
      }
      ctx.globalAlpha = k > 0.65 ? Math.max(0, (1 - k) / 0.35) : 1;
      const w = p.sz, h = w * oran;
      if (p.az) { ctx.drawImage(im, p.x - w / 2, p.y - h / 2, w, h); continue; }
      ctx.save();
      ctx.translate(p.x, p.y - p.z);
      ctx.rotate(p.rot);
      ctx.drawImage(im, -w / 2, -h / 2, w, h);
      ctx.restore();
    }
  }
  if (H.length) { // 4) su halkaları (yatık elips çizgi)
    ctx.strokeStyle = "#e0f2fe";
    for (let i = H.length - 1; i >= 0; i--) {
      const h = H[i], k = (now - h.bas) / 520;
      if (k >= 1) { H.splice(i, 1); continue; }
      if (k < 0) continue;
      ctx.globalAlpha = (1 - k) * 0.85; ctx.lineWidth = 3 - 2 * k;
      const rx = h.r * (0.25 + 0.75 * k);
      ctx.beginPath(); ctx.ellipse(h.x, h.y, rx, rx * 0.5, 0, 0, Math.PI * 2); ctx.stroke();
    }
  }
  ctx.restore();
}

function ppSayac() {
  const tur = {};
  for (const p of PP.parca) tur[p.tur] = (tur[p.tur] || 0) + 1;
  return { parca: PP.parca.length, halka: PP.halka.length, tur, son: PP.son };
}
