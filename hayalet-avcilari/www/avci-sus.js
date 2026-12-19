/* ============================================================
   HAYALET AVCILARI — AVCI VE ARAÇ SÜSLERİ (AVS1)
   Kullanıcı (19 Aralık 2026): "süslemeler mantıklı geldi" (avcı ve araç süsü: renk, şapka, evcil hayvan).
   Oyunda 24 kostüm ve evcil hayvanlar zaten var; AVS1 üç yeni süs ekler:
     - Avcı izi: koşarken avcının arkasında uçuşan parçacıklar (yıldız, kalp, kar, kabarcık, nota, çiçek)
     - Ayak halesi: avcının altında yerde parlayan renkli halka (pembe, mavi, yeşil, altın, mor, gökkuşağı)
     - Araç boyası: tank, cip ve öteki araçların ana rengini değiştirir (arac-3d.js'teki malzeme tonu; çizim yok)
   Süsler altınla alınır; bazıları kart albümündeki serinin tamamlanmasıyla açılır (koleksiyon.js, save.koleksiyon.s).
   Kayıt: save.sus = { iz, hale, boya, al: { "iz-kalp": 1, ... } }. Süsler yalnız kendi ekranında görünür (ağa yeni alan yok).
   Görseller ChatGPT paftası AS01'den (avs-iz-*, avs-hale-*); resim yoksa basit kod yedeği. Rastgelelik yok.
   Sınama: test/avs1.test.mjs
   ============================================================ */

const SUS_IZ = [
  { k: "yildiz", ad: "Yıldız izi", ikon: "⭐", fiyat: 3000 },
  { k: "kalp", ad: "Kalp izi", ikon: "💖", fiyat: 3000 },
  { k: "kar", ad: "Kar izi", ikon: "❄️", fiyat: 5000 },
  { k: "balon", ad: "Kabarcık izi", ikon: "🫧", fiyat: 5000 },
  { k: "nota", ad: "Nota izi", ikon: "🎵", fiyat: 8000 },
  { k: "cicek", ad: "Çiçek izi", ikon: "🌸", seri: "tatli" },
];
const SUS_HALE = [
  { k: "pembe", ad: "Pembe hale", renk: "#f472b6", fiyat: 4000 },
  { k: "mavi", ad: "Mavi hale", renk: "#38bdf8", fiyat: 4000 },
  { k: "yesil", ad: "Yeşil hale", renk: "#84cc16", fiyat: 6000 },
  { k: "mor", ad: "Mor hale", renk: "#a78bfa", fiyat: 8000 },
  { k: "altin", ad: "Altın hale", renk: "#fbbf24", seri: "hazine" },
  { k: "gokkusagi", ad: "Gökkuşağı hale", renk: "#f472b6", seri: "uzay" },
];
// Araç boyası: hedef ton (0-1); aracın bütün doygun gövde parçaları bu tona boyanır.
const SUS_BOYA = [
  { k: "pembe", ad: "Pembe boya", renk: "#ec4899", ton: 0.92, fiyat: 6000 },
  { k: "mor", ad: "Mor boya", renk: "#8b5cf6", ton: 0.74, fiyat: 6000 },
  { k: "mavi", ad: "Mavi boya", renk: "#3b82f6", ton: 0.6, fiyat: 6000 },
  { k: "yesil", ad: "Yeşil boya", renk: "#22c55e", ton: 0.38, fiyat: 6000 },
  { k: "kirmizi", ad: "Kırmızı boya", renk: "#ef4444", ton: 0.0, fiyat: 8000 },
  { k: "altin", ad: "Altın boya", renk: "#eab308", ton: 0.13, seri: "oyuncak" },
];
const SUS_TURLER = { iz: SUS_IZ, hale: SUS_HALE, boya: SUS_BOYA };

function susKayit() {
  if (typeof save !== "object" || !save) return { iz: "", hale: "", boya: "", al: {} };
  let s = save.sus;
  if (!s || typeof s !== "object") s = save.sus = {};
  if (!s.al || typeof s.al !== "object") s.al = {};
  for (const tur of ["iz", "hale", "boya"]) {
    if (typeof s[tur] !== "string" || (s[tur] && !SUS_TURLER[tur].some((x) => x.k === s[tur]))) s[tur] = "";
  }
  return s;
}

function susBul(tur, k) { return (SUS_TURLER[tur] || []).find((x) => x.k === k) || null; }
function susSahip(tur, k) {
  const o = susBul(tur, k);
  if (!o) return false;
  if (o.seri) { const kol = save.koleksiyon; return !!(kol && kol.s && kol.s[o.seri]); }
  return !!susKayit().al[tur + "-" + k];
}

// Al ya da kuşan. Dönüş: "kusandi" | "cikardi" | "aldi" | "para" | "kilit" | "yok"
function susSec(tur, k) {
  const S = susKayit(), o = susBul(tur, k);
  if (!o) return "yok";
  if (!susSahip(tur, k)) {
    if (o.seri) return "kilit";
    if ((save.para || 0) < o.fiyat) { if (typeof showToast === "function") showToast(t("💰 Yetmedi: {n} altın gerekiyor.", { n: o.fiyat.toLocaleString("tr-TR") })); return "para"; }
    save.para -= o.fiyat;
    S.al[tur + "-" + k] = 1;
    S[tur] = k;
    if (typeof persistSave === "function") persistSave();
    susSes("al");
    if (typeof showToast === "function") showToast(t("🎀 {ad} senin!", { ad: t(o.ad) }));
    const el = document.getElementById("menu-para");
    if (el && typeof akiSayacYaz === "function") akiSayacYaz(el, save.para); else if (el) el.textContent = save.para;
    return "aldi";
  }
  const cikar = S[tur] === k;
  S[tur] = cikar ? "" : k;
  if (typeof persistSave === "function") persistSave();
  susSes(cikar ? "cikar" : "kus");
  return cikar ? "cikardi" : "kusandi";
}

// ---- Araç boyası (arac-3d.js her karede çağırır: susAracBoya(malzemeler)) ----
let _susBoyaHsl = { h: 0, s: 0, l: 0 };
function susAracBoyaKod() { const S = susKayit(); return S.boya && susSahip("boya", S.boya) ? S.boya : ""; }
// m.userData.taban: malzemenin özgün rengi (THREE.Color). Boya değişince taban0'dan yeniden hesaplanır.
function susAracBoya(malzemeler) {
  if (!malzemeler || !malzemeler.length) return;
  const kod = susAracBoyaKod();
  if (malzemeler._susBoya === kod) return;
  malzemeler._susBoya = kod;
  const o = susBul("boya", kod);
  const DIS = /^(cam|cam_lamba|kure_cam|stop|kontur|sari|sari_koyu|isik|isik_sari|far|alev|duman|altin|pirinc|krem|ahsap|ahsap_koyu|deri|deri_koyu|metal|krom|jant|jant_ic|lastik|palet|namlu|volan|koyu|gri|gri_koyu|gri_acik)$/;
  // Boyanın tonu bütün doygun gövde parçalarına verilir (açıklık ve doygunluk kalır: gölgeler ve parça ayrımı korunur). Cam, ışık, metal,
  // lastik gibi parçalar DIS listesinde. Tek renk: çocuk seçtiği rengi aracın her yerinde görür (araçların ana rengi türden türe değişiyor).
  for (const m of malzemeler) {
    if (!m.userData || !m.userData.taban) continue;
    if (!m.userData.taban0) m.userData.taban0 = m.userData.taban.clone();
    m.userData.taban.copy(m.userData.taban0);
    if (!o || m.map || DIS.test(m.name || "")) continue;
    m.userData.taban0.getHSL(_susBoyaHsl);
    if (_susBoyaHsl.s < 0.3) continue;
    const l = o.k === "altin" ? Math.max(_susBoyaHsl.l, 0.42) : _susBoyaHsl.l;
    m.userData.taban.setHSL(o.ton, _susBoyaHsl.s, l);
  }
}

// ---- Avcı izi ve halesi ----
const _susPar = [];
for (let i = 0; i < 36; i++) _susPar.push({ act: false, x: 0, y: 0, vx: 0, vy: 0, t: 0, omur: 1, a: 0, n: 0 });
let _susSay = 0, _susSonX = null, _susSonY = 0;

function susAracta() { return !!(game && game._aracIci); }

function susGuncelle(dt) {
  for (const p of _susPar) if (p.act) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.t >= p.omur) p.act = false; }
  const S = susKayit(), P = game && game.player;
  if (!S.iz || !P || P.dead || !game.running || game.paused || susAracta() || !susSahip("iz", S.iz)) { _susSonX = null; return; }
  if (_susSonX === null) { _susSonX = P.x; _susSonY = P.y; return; }
  const d = Math.hypot(P.x - _susSonX, P.y - _susSonY);
  if (d < 22) return;
  const az = typeof aeAzHareket === "function" && aeAzHareket();
  const p = _susPar.find((x) => !x.act);
  _susSonX = P.x; _susSonY = P.y;
  if (!p) return;
  _susSay++;
  const yan = ((_susSay * 7) % 5 - 2) * 5; // sabit düzende sağa sola dağılım
  p.act = true; p.t = 0; p.omur = az ? 0.6 : 1.0; p.n = _susSay;
  p.x = P.x + yan; p.y = P.y + 6;
  p.vx = az ? 0 : yan * 1.6; p.vy = az ? 0 : -34 - (_susSay % 3) * 10;
  p.a = ((_susSay * 37) % 60 - 30) * Math.PI / 180;
}

function susZeminCiz(ctx) {
  const S = susKayit(), P = game && game.player;
  const simdi = performance.now() / 1000, az = typeof aeAzHareket === "function" && aeAzHareket();
  if (P && !P.dead && S.hale && !susAracta() && susSahip("hale", S.hale)) {
    const o = susBul("hale", S.hale), nabiz = az ? 1 : 1 + Math.sin(simdi * 3) * 0.05;
    const w = 86 * nabiz, h = 42 * nabiz;
    ctx.save();
    ctx.globalAlpha = 0.9;
    if (!(typeof gorselKutuya === "function" && gorselKutuya(ctx, "avs-hale-" + o.k, P.x - w / 2, P.y + 4 - h / 2, w, h))) {
      ctx.strokeStyle = o.renk; ctx.lineWidth = 4; ctx.globalAlpha = 0.7;
      ctx.beginPath(); ctx.ellipse(P.x, P.y + 4, w * 0.42, h * 0.38, 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  }
  const iz = S.iz && susBul("iz", S.iz);
  if (!iz) return;
  const im = typeof gorsel === "function" ? gorsel("avs-iz-" + iz.k) : null;
  for (const p of _susPar) {
    if (!p.act) continue;
    const f = p.t / p.omur, boy = 22 * (f < 0.2 ? 0.5 + f * 2.5 : 1 - (f - 0.2) * 0.4);
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - f * f);
    ctx.translate(p.x, p.y); ctx.rotate(p.a + (az ? 0 : f * 0.8));
    if (im) ctx.drawImage(im, -boy / 2, -boy / 2, boy, boy * (im.naturalHeight / im.naturalWidth || 1));
    else { ctx.font = `${Math.round(boy)}px sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(iz.ikon, 0, 0); }
    ctx.restore();
  }
}

// ---- Ses (WebAudio sentez, kredisiz) ----
function susSes(tur) {
  if (typeof audio === "undefined" || !audio || !audio.enabled || !audio.ctx) return false;
  const ctx = audio.ctx, t0 = ctx.currentTime + 0.01;
  const v = 0.12 * (typeof audio._v === "function" ? audio._v("sfx") : 1);
  const notalar = tur === "al" ? [784, 988, 1175, 1568] : tur === "kus" ? [659, 988] : [659, 440];
  notalar.forEach((fr, i) => {
    const o = ctx.createOscillator(), g = ctx.createGain(), b = t0 + i * 0.07;
    o.type = "triangle"; o.frequency.value = fr;
    g.gain.setValueAtTime(0.0001, b); g.gain.exponentialRampToValueAtTime(v, b + 0.01); g.gain.exponentialRampToValueAtTime(0.0008, b + 0.22);
    o.connect(g); g.connect(ctx.destination); o.start(b); o.stop(b + 0.25);
  });
  return true;
}

// ---- Panel ----
let _susSekme = "iz";
function susAc() {
  susKapat();
  const el = document.createElement("div");
  el.className = "kol-album sus-panel";
  el.id = "sus-panel";
  el.onclick = (e) => { if (e.target === el) susKapat(); };
  document.body.appendChild(el);
  susCiz();
  if (typeof audio === "object" && typeof audio.click === "function") audio.click();
}
function susKapat() { const el = document.getElementById("sus-panel"); if (el) el.remove(); }
function susSekmeSec(s) { _susSekme = s; susCiz(); }
function susSecTik(tur, k) { susSec(tur, k); susCiz(); }

function susCiz() {
  const el = document.getElementById("sus-panel");
  if (!el) return;
  const S = susKayit(), liste = SUS_TURLER[_susSekme];
  const seriAd = (s) => { const x = typeof KOL_SERILER !== "undefined" ? KOL_SERILER.find((y) => y.id === s) : null; return x ? t(x.ad) : s; };
  const sekme = (k, ad) => `<button class="sus-sekme${_susSekme === k ? " secili" : ""}" onclick="susSekmeSec('${k}')">${ad}</button>`;
  const kart = (o) => {
    const sahip = susSahip(_susSekme, o.k), giyili = S[_susSekme] === o.k && sahip;
    let simge;
    if (_susSekme === "iz") simge = typeof GORSEL_LISTESI === "object" && GORSEL_LISTESI["avs-iz-" + o.k] ? `<img src="gorsel/avs-iz-${o.k}.webp" alt="">` : `<span>${o.ikon}</span>`;
    else if (_susSekme === "hale") simge = typeof GORSEL_LISTESI === "object" && GORSEL_LISTESI["avs-hale-" + o.k] ? `<img src="gorsel/avs-hale-${o.k}.webp" alt="">` : `<span class="sus-renk" style="background:${o.renk}"></span>`;
    else simge = `<span class="sus-renk" style="background:${o.renk}"></span>`;
    const alt = giyili ? `<b class="sus-durum">✓ ${t("Takılı")}</b>`
      : sahip ? `<b class="sus-durum">${t("Tak")}</b>`
        : o.seri ? `<small>🔒 ${t("{seri} serisini tamamla", { seri: seriAd(o.seri) })}</small>`
          : `<b class="sus-fiyat">${o.fiyat.toLocaleString("tr-TR")} 💰</b>`;
    return `<button class="sus-kart${giyili ? " giyili" : ""}${!sahip && o.seri ? " kilitli" : ""}" onclick="susSecTik('${_susSekme}','${o.k}')">${simge}<span class="sus-ad">${escapeHtml(t(o.ad))}</span>${alt}</button>`;
  };
  el.innerHTML = `<div class="kol-album-kutu">
    <div class="kol-album-ust"><h2>🎀 ${escapeHtml(t("Süsler"))}</h2><button class="kol-kapat" onclick="susKapat()" aria-label="${escapeHtml(t("Kapat"))}">✕</button></div>
    <p class="kol-album-aciklama">${escapeHtml(t("Avcını ve aracını süsle! Tekrar dokunursan çıkarırsın."))} 💰 ${(save.para || 0).toLocaleString("tr-TR")}</p>
    <div class="sus-sekmeler">${sekme("iz", "✨ " + t("İz"))}${sekme("hale", "⭕ " + t("Hale"))}${sekme("boya", "🎨 " + t("Araç boyası"))}</div>
    <div class="sus-izgara">${liste.map(kart).join("")}</div>
  </div>`;
}
