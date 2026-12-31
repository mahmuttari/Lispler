// www/bulmaca.js — BUL1 (20 Ara 2026, kullanıcı: "oyun içinde bazen çeşitli bulmacalar bulunabilsin. Bulmacaları oyun bittikten
// sonra bulmacaların bulunduğu bir sayfa oluşturalım. Orada çözmeye çalışsın. Çözdüğünde para kazansın. ... 3 hata. Bulmacayı çözmeye
// bir tane hakkı düşsün. 3 hak olsun. 3 haktan sonra süreyle yeni haklar gelsin. ... 1 saat sonra yeni hak gelsin. O 1 saat sonraki
// haktan sonra da 2 saate çıksın"; "tangram olabilir, puzzle olabilir, kaydırmalı puzzle olabilir. Zorluk dereceleri kolay, orta, zor
// ... Zorluk derecesine göre ödülü de değişsin. Bazı özel bilmece şekilleri olabilir").
// Türler: yapboz (hikâye resmi parçaları), kaydırmalı, desen (sıradaki ne?), gölge (hangi boss?). Tangram ChatGPT parçalarıyla
// sonraki adımda eklenir. Görseller yalnız ChatGPT resimleri (hikâye ve boss); çizim yok. Math.random yok: tohumlu üreteç.
// Kayıt: save.bulmaca = { liste: [{id, tur, zor, tohum}], kalp, hata, bekleBas, kademe, gun, cozulen, say }.

const BUL = {
  KALP: 3, HATA: 3, SAAT: [1, 2, 3, 4], AZAMI: 12, SANS: 15, // SANS: binde, yakalanan her hayalet için (oyun başına en çok 1)
  ODUL: { kolay: 150, orta: 300, zor: 500 },
  TURLER: ["yapboz", "kaydir", "desen", "golge", "tangram", "hafiza", "sirala", "fark"], // BUL3: hafıza, sıralama, fark bul
  FARK_HAZIR: true, NESNE: 12, // fark bul nesne görselleri: ChatGPT, gorsel/bul-nesne-<n>.webp (araclar/bul_kes.py)
  RESIM: ["hikaye-acilis", "hikaye-bolum-1", "hikaye-bolum-2", "hikaye-bolum-3", "hikaye-bolum-4", "hikaye-bolum-5",
    "hikaye-bolum-6", "hikaye-bolum-7", "hikaye-bolum-8", "hikaye-bolum-9", "hikaye-bolum-10"],
  BOSS: ["TR", "US", "JP", "FR", "GB", "IT", "ES", "DE", "EG", "IN", "MX", "BR", "RU", "KR", "CN", "SA", "MA", "PE", "TH", "KE"],
  SIMGE: ["👻", "🎃", "⭐", "🍬", "🦇", "💎", "🔥", "❄️", "🍀", "🌙"],
};
const BUL_AD = () => ({ yapboz: t("Yapboz"), kaydir: t("Kaydırmalı"), desen: t("Desen"), golge: t("Gölge"), tangram: t("Tangram"), hafiza: t("Hafıza"), sirala: t("Sıralama"), fark: t("Fark Bul") });
const BUL_IKON = { yapboz: "🧩", kaydir: "🔢", desen: "🔮", golge: "👤", tangram: "🔷", hafiza: "🃏", sirala: "🎞️", fark: "🔍" };
const BUL_ZOR_AD = () => ({ kolay: t("Kolay"), orta: t("Orta"), zor: t("Zor") });

function bulSimdi() { return Date.now() + (window.__bulZamanKaydir || 0); }
function bulGun() { const d = new Date(bulSimdi()); return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); }
// Tohumlu üreteç (mulberry32)
function bulRng(tohum) {
  let a = tohum >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let x = a; x = Math.imul(x ^ (x >>> 15), x | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
}
function bulKarisik(dizi, r) { const a = dizi.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

function bulKayit() {
  if (!save.bulmaca || typeof save.bulmaca !== "object") save.bulmaca = {};
  const k = save.bulmaca;
  if (!Array.isArray(k.liste)) k.liste = [];
  if (!Number.isFinite(k.kalp)) k.kalp = BUL.KALP;
  if (!Number.isFinite(k.hata)) k.hata = 0;
  if (!Number.isFinite(k.kademe)) k.kademe = 0;
  if (!Number.isFinite(k.cozulen)) k.cozulen = 0;
  if (!Number.isFinite(k.say)) k.say = 0;
  if (k.bekleBas === undefined) k.bekleBas = null;
  if (!Array.isArray(k.dy)) k.dy = []; // BUL3: dosya yıldızları k.dy[dosya][adım] (0 = çözülmedi)
  if (!k.dodul || typeof k.dodul !== "object") k.dodul = {}; // dosya ödülü: 1 tamamlandı, 2 hepsi 3 yıldız
  if (!Number.isFinite(k.seri)) k.seri = 0;
  bulKalpGuncelle(k);
  return k;
}
// Kalp yenilenmesi: kalpler bitince ilk kalp 1 sa, sonraki 2, 3, 4 sa sonra gelir; bekleme sırası her gün başa döner
function bulKalpGuncelle(k) {
  const gun = bulGun();
  if (k.gun !== gun) { k.gun = gun; k.kademe = 0; }
  if (k.kalp <= 0) {
    if (!k.bekleBas) k.bekleBas = bulSimdi();
    const sure = BUL.SAAT[Math.min(k.kademe, BUL.SAAT.length - 1)] * 3600e3;
    if (bulSimdi() >= k.bekleBas + sure) { k.kalp = 1; k.hata = 0; k.kademe++; k.bekleBas = null; try { persistSave(); } catch (_) {} }
  }
}
function bulKalanMs(k) {
  if (k.kalp > 0 || !k.bekleBas) return 0;
  return Math.max(0, k.bekleBas + BUL.SAAT[Math.min(k.kademe, BUL.SAAT.length - 1)] * 3600e3 - bulSimdi());
}
function bulSureYaz(ms) {
  const s = Math.ceil(ms / 1000), sa = Math.floor(s / 3600), dk = Math.floor((s % 3600) / 60), sn = s % 60;
  return sa > 0 ? `${sa}:${String(dk).padStart(2, "0")}:${String(sn).padStart(2, "0")}` : `${dk}:${String(sn).padStart(2, "0")}`;
}

// --- Bulma: yakalanan hayalette ara sıra (tohumlu), oyun başına en çok 1 ---
let _bulBekleZ = 0; // GZD1: bekleme sayacının zamanlayıcısı
let _bulOyundaBulundu = false;
function bulmacaOyunBasi() { _bulOyundaBulundu = false; }
function bulmacaAvSans(g) {
  if (_bulOyundaBulundu) return;
  const k = bulKayit();
  if (k.liste.length >= BUL.AZAMI) return;
  k.say = (k.say + 1) >>> 0;
  const r = bulRng(k.say * 2654435761 + (game.level || 0) * 97 + (game.totalCaught || 0));
  if (Math.floor(r() * 1000) >= BUL.SANS) return;
  _bulOyundaBulundu = true;
  bulmacaEkle(r);
  if (g && typeof showFloat === "function") showFloat("🧩", g.x, g.y - 30, "#fde047");
  if (typeof showToast === "function") showToast(t("🧩 Bulmaca buldun! Oyun bitince çözebilirsin."));
}
function bulmacaEkle(r, tur, zor) {
  const k = bulKayit();
  r = r || bulRng(k.say * 7919 + k.liste.length + 1);
  const z = r();
  const zorluk = zor || (z < 0.5 ? "kolay" : z < 0.85 ? "orta" : "zor");
  const turler = BUL.TURLER.filter(bulTurVar);
  const tr = tur || turler[Math.floor(r() * turler.length)];
  const b = { id: (k.say * 1000 + Math.floor(r() * 1000)) >>> 0, tur: tr, zor: zorluk, tohum: Math.floor(r() * 2147483647) };
  // BUL3: türü ve zorluğu verilmeyen bulmaca bir "ipucu zarfı"dır: sıradaki Hayalet Dosyası adımına bağlanır
  const sira = !tur && !zor && typeof bulDosyaSiradaki === "function" ? bulDosyaSiradaki(k) : null;
  if (sira) { const pl = bulDosyaPlan(sira.d, sira.a); b.tur = pl.tur; b.zor = pl.zor; b.tohum = pl.tohum; b.d = sira.d; b.a = sira.a; }
  k.liste.push(b);
  try { persistSave(); } catch (_) {}
  bulRozetGuncelle();
  return b;
}

// --- BUL3: hareket sesleri (ElevenLabs kayıtları sfx/oyun/bul*-<n>.m4a; araclar/ses_uret_bul.py). Sık çalanlar 10 sürüm; sürüm
// sırayla dolaşılır (Math.random yok), art arda aynı dosya çalmaz. Dosya yoksa sessiz. ---
const BUL_SES = { bulAl: 4, bulOtur: 10, bulKay: 10, bulDon: 6, bulBirak: 4, bulYanlis: 4, bulDogru: 4, bulHak: 2, bulSure: 2, bulAc: 2, bulCoz: 3, bulYildiz: 3, bulKart: 6, bulDosya: 2 };
const _bulSesTampon = {}, _bulSesSira = {};
function bulSes(ad) {
  if (typeof audio === "undefined" || !audio || !audio.enabled || !BUL_SES[ad]) return;
  if (typeof audio.init === "function" && !audio.ctx) audio.init();
  const ctx = audio.ctx;
  if (!ctx) return;
  const sira = _bulSesSira[ad] = (_bulSesSira[ad] || 0) + 1;
  const dosya = ad + "-" + (1 + (sira * 7) % BUL_SES[ad]);
  const cal = (buf) => {
    try {
      const src = ctx.createBufferSource(), g = ctx.createGain();
      g.gain.value = 0.8; src.buffer = buf; src.connect(g); g.connect(typeof audio._cikis === "function" ? audio._cikis() : ctx.destination); src.start();
    } catch (_) {}
  };
  const tm = _bulSesTampon[dosya];
  if (tm && tm !== "yok" && tm !== "yukleniyor") return cal(tm);
  if (tm) return;
  _bulSesTampon[dosya] = "yukleniyor";
  fetch("sfx/oyun/" + dosya + ".m4a").then((r) => (r.ok ? r.arrayBuffer() : Promise.reject()))
    .then((b) => ctx.decodeAudioData(b)).then((buf) => { _bulSesTampon[dosya] = buf; cal(buf); })
    .catch(() => { _bulSesTampon[dosya] = "yok"; });
}
// Süre sayacı: son 10 saniyede uyarı sesi ve nabız
function bulSureYazEl(a) {
  const s = document.getElementById("bul-sure");
  if (s) { s.textContent = `⏱ ${bulSureYaz(a.kalan * 1000)}`; s.classList.toggle("bul-sure-az", a.kalan <= 10); }
  if (a.kalan === 10 || a.kalan === 5) bulSes("bulSure");
}
// Çözüm kutlaması: listenin üstünde kısa süre görünen, dokunmayı engellemeyen katman (resimli türlerde resim canlanır)
function bulKutla(a, odul, ek) {
  const kutu = document.getElementById("bulmaca-panel");
  if (!kutu) return;
  ek = ek || { yildiz: 0 };
  const d = document.createElement("div");
  d.className = "bul-kutlama" + (ek.dosya ? " bul-kutlama-uzun" : "");
  let h = ek.dosya && a.b.d != null ? bulRozetHtml(a.b.d, true) :
    a.resim ? `<img class="bul-canlan" src="gorsel/${a.resim}.webp" alt="" draggable="false">` : `<div class="bul-canlan bul-kutlama-ikon">${BUL_IKON[a.b.tur]}</div>`;
  if (ek.yildiz) { h += `<div class="bul-yildizlar">`; for (let i = 0; i < 3; i++) h += `<span class="bul-yildiz ${i < ek.yildiz ? "dolu" : "bos"}" style="animation-delay:${0.35 + i * 0.25}s"></span>`; h += `</div>`; }
  if (odul) h += `<div class="bul-odul-yazi">+${odul} 💰${ek.elmas ? ` +${ek.elmas} 💎` : ""}</div>`;
  else if (ek.elmas) h += `<div class="bul-odul-yazi">+${ek.elmas} 💎</div>`;
  if (ek.dosya) h += `<div class="bul-kutlama-not">📁 ${escapeHtml(ek.usta ? t("Dosya kusursuz kapandı!") : t("Dosya kapandı! Rozet kazandın."))}</div>`;
  else if (ek.usta) h += `<div class="bul-kutlama-not">🏅 ${escapeHtml(t("Dosyanın bütün yıldızları tamam!"))}</div>`;
  if (ek.seri > 1) h += `<div class="bul-kutlama-not">🔥 ${escapeHtml(t("{n} gün üst üste!", { n: ek.seri }))}</div>`;
  d.innerHTML = h;
  kutu.appendChild(d);
  for (let i = 0; i < ek.yildiz; i++) setTimeout(() => d.isConnected && bulSes("bulYildiz"), 350 + i * 250);
  if (ek.dosya) setTimeout(() => d.isConnected && bulSes("bulDosya"), 1100);
  setTimeout(() => d.remove(), ek.dosya ? 3400 : 2300);
}

// --- Sayfa ---
let _bulAktif = null; // { b, durum, zamanlayici }
function bulmacaAc() {
  let el = document.getElementById("bulmaca-panel");
  if (!el) {
    el = document.createElement("div");
    el.id = "bulmaca-panel"; el.className = "kol-album bulmaca-panel";
    el.addEventListener("click", (e) => { if (e.target === el && !_bulAktif) bulmacaKapat(); });
    document.body.appendChild(el);
  }
  el.classList.add("acik");
  if (typeof bulGunlukZarf === "function") bulGunlukZarf();
  bulListeCiz();
}
function bulmacaKapat() {
  bulAktifBitir();
  const el = document.getElementById("bulmaca-panel");
  if (el) el.classList.remove("acik");
  bulRozetGuncelle();
}
function bulAktifBitir() {
  if (_bulAktif && _bulAktif.zamanlayici) clearInterval(_bulAktif.zamanlayici);
  _bulAktif = null;
}
function bulKalpHtml(k, giden) {
  let h = `<div class="bul-kalpler">`;
  for (let i = 0; i < BUL.KALP; i++) h += `<span class="${i < k.kalp ? "dolu" : "bos"}${giden && i === k.kalp ? " bul-kalp-giden" : ""}">${i < k.kalp ? "❤️" : "🤍"}</span>`;
  h += `<span class="bul-hata">${escapeHtml(t("Hata"))}: ${"●".repeat(k.hata)}${"○".repeat(BUL.HATA - k.hata)}</span>`;
  const kalan = bulKalanMs(k);
  if (kalan > 0) h += `<span class="bul-bekle" data-bul-bekle>⏳ ${escapeHtml(t("Yeni hak:"))} ${bulSureYaz(kalan)}</span>`;
  return h + `</div>`;
}
function bulUstHtml(baslik, geri) {
  return `<div class="kol-album-ust"><h2>${baslik}</h2>` +
    (geri ? `<button class="btn bul-geri" onclick="bulVazgec()">⬅ ${escapeHtml(t("Listeye dön"))}</button>` : "") +
    `<button class="kol-kapat" onclick="bulmacaKapat()" aria-label="${escapeHtml(t("Kapat"))}">✕</button></div>`;
}
function bulListeCiz() {
  const el = document.getElementById("bulmaca-panel");
  if (!el) return;
  bulAktifBitir();
  const k = bulKayit(), ad = BUL_AD(), za = BUL_ZOR_AD();
  let h = `<div class="kol-album-kutu bul-kutu">` + bulUstHtml(`🧩 ${escapeHtml(t("Bulmacalar"))}`, false) + bulKalpHtml(k) +
    (typeof bulDosyaKartHtml === "function" ? bulDosyaKartHtml(k) : "");
  if (!k.liste.length) h += `<p class="kol-album-ipucu">${escapeHtml(t("Henüz bulmacan yok. Hayalet avlarken ara sıra bulmaca düşer."))}</p>`;
  k.liste.forEach((b, i) => {
    h += `<div class="gorev-satir bul-satir bul-${b.zor}"><div class="gorev-yazi"><b>${BUL_IKON[b.tur]} ${escapeHtml(ad[b.tur])}</b>` +
      `<small>${b.d != null ? `📁 ${escapeHtml(t("Dosya"))} ${b.d + 1} · ${b.a + 1}/${BUL_DOSYA.ADIM} · ` : ""}<span class="bul-zor">${escapeHtml(za[b.zor])}</span> · 🎁 ${BUL.ODUL[b.zor]} 💰</small></div>` +
      `<button class="btn gorev-al" ${k.kalp > 0 ? "" : "disabled"} onclick="bulBasla(${i})">${escapeHtml(t("Çöz"))}</button></div>`;
  });
  h += `<p class="kol-album-ipucu">${escapeHtml(t("3 hata 1 hak götürür. Haklar bitince yeni hak 1 saat, sonra 2, 3, 4 saat sonra gelir."))}` +
    (k.cozulen ? ` · ${escapeHtml(t("Çözülen:"))} ${k.cozulen}` : "") + `</p></div>`;
  el.innerHTML = h;
  if (bulKalanMs(k) > 0) {
    _bulAktif = null;
    if (_bulBekleZ) clearInterval(_bulBekleZ); // GZD1: liste yeniden çizilince eski sayaç birikmesin
    const z = _bulBekleZ = setInterval(() => {
      const s = el.querySelector("[data-bul-bekle]");
      if (!el.classList.contains("acik") || !s) { clearInterval(z); return; }
      const kk = bulKayit();
      if (kk.kalp > 0) { clearInterval(z); bulListeCiz(); return; }
      s.textContent = `⏳ ${t("Yeni hak:")} ${bulSureYaz(bulKalanMs(kk))}`;
    }, 1000);
  }
}
function bulVazgec() { bulListeCiz(); }

function bulBasla(i) { bulBaslat(bulKayit().liste[i]); }
function bulBaslat(b) {
  const k = bulKayit();
  if (!b || k.kalp <= 0) { bulListeCiz(); return; }
  const r = bulRng(b.tohum);
  _bulAktif = { b, r, zamanlayici: null, hataSay: 0 };
  const kur = { yapboz: bulYapbozKur, kaydir: bulKaydirKur, desen: bulDesenKur, golge: bulGolgeKur, tangram: bulTangramKur,
    hafiza: bulHafizaKur, sirala: bulSiralaKur, fark: bulFarkKur }[b.tur];
  kur(_bulAktif);
  bulSes("bulAc");
  bulOyunCiz();
}
function bulOyunCiz() {
  const el = document.getElementById("bulmaca-panel"), a = _bulAktif;
  if (!el || !a) return;
  const k = bulKayit();
  el.innerHTML = `<div class="kol-album-kutu bul-kutu bul-oyun bul-t-${a.b.tur}">` +
    bulUstHtml(`${BUL_IKON[a.b.tur]} ${escapeHtml(BUL_AD()[a.b.tur])} · ${escapeHtml(BUL_ZOR_AD()[a.b.zor])}`, true) + bulKalpHtml(k) +
    `<div class="bul-alan bul-gir" id="bul-alan"></div></div>`;
  a.ciz(document.getElementById("bul-alan"));
}
// Hata: 3 hata 1 kalp; kalp biterse bulmaca kapanır (bulmaca listede kalır)
function bulHata(eleman) {
  const k = bulKayit();
  k.hata++;
  if (_bulAktif) _bulAktif.hataSay = (_bulAktif.hataSay || 0) + 1; // BUL3: yıldız hesabı
  let giden = false;
  if (eleman) { eleman.classList.remove("bul-titre"); void eleman.offsetWidth; eleman.classList.add("bul-titre"); }
  if (k.hata >= BUL.HATA) {
    k.hata = 0; k.kalp = Math.max(0, k.kalp - 1); giden = true; bulSes("bulHak");
    if (k.kalp <= 0) k.bekleBas = bulSimdi();
    try { persistSave(); } catch (_) {}
    if (k.kalp <= 0) { showToast(t("💔 Hakların bitti. Yeni hak için bekle.")); bulListeCiz(); return true; }
    showToast(t("💔 Bir hak gitti!"));
  } else { bulSes("bulYanlis"); try { persistSave(); } catch (_) {} }
  const ust = document.querySelector("#bulmaca-panel .bul-kalpler");
  if (ust) ust.outerHTML = bulKalpHtml(k, giden);
  return false;
}
function bulCozuldu() {
  const a = _bulAktif;
  if (!a) return;
  const k = bulKayit();
  const i = k.liste.indexOf(a.b);
  if (i >= 0) k.liste.splice(i, 1);
  // BUL3: yıldız (hatasız 3, en çok 2 hata 2, yoksa 1); tekrar çözümde para yok, yalnız yıldız yükselir
  const yildiz = !a.hataSay ? 3 : a.hataSay <= 2 ? 2 : 1;
  const ek = { yildiz, dosyaPara: 0, elmas: 0, seri: 0, dosya: false, usta: false };
  if (a.b.d != null && typeof bulDosyaIsle === "function") bulDosyaIsle(k, a.b, yildiz, ek);
  if (typeof bulSeriIsle === "function") bulSeriIsle(k, ek);
  const odul = (a.b.tekrar ? 0 : BUL.ODUL[a.b.zor]) + ek.dosyaPara;
  save.para = (save.para || 0) + odul;
  if (ek.elmas) save.elmas = (save.elmas || 0) + ek.elmas;
  if (!a.b.tekrar) k.cozulen++;
  try { persistSave(); } catch (_) {}
  bulAktifBitir();
  if (typeof konfetiPatlat === "function") konfetiPatlat();
  bulSes("bulCoz");
  if (typeof akiSayacYaz === "function") for (const id of ["menu-para", "shop-para"]) { const pe = document.getElementById(id); if (pe) akiSayacYaz(pe, save.para); }
  if (ek.elmas) for (const id of ["menu-elmas", "shop-elmas"]) { const pe = document.getElementById(id); if (pe) pe.textContent = String(save.elmas); } // GZD1: sayaç ödülden sonra güncellenir
  bulListeCiz();
  bulKutla(a, odul, ek);
  bulRozetGuncelle();
}

// --- Yapboz: resim n×n parçaya bölünür; parçaya, sonra yerine dokunulur. Yanlış yer = hata ---
function bulYapbozKur(a) {
  const n = { kolay: 3, orta: 4, zor: 5 }[a.b.zor];
  a.n = n; a.resim = BUL.RESIM[Math.floor(a.r() * BUL.RESIM.length)];
  a.yerli = new Array(n * n).fill(false);
  a.tepsi = bulKarisik([...Array(n * n).keys()], a.r);
  a.secili = -1; a.sonYuva = -1;
  a.ciz = (alan) => {
    const parca = (p) => `background-image:url(gorsel/${a.resim}.webp);background-size:${n * 100}% ${n * 100}%;background-position:${(p % n) / (n - 1) * 100}% ${Math.floor(p / n) / (n - 1) * 100}%`;
    let h = `<div class="bul-tahta" style="grid-template-columns:repeat(${n},1fr);aspect-ratio:3/2">`;
    for (let p = 0; p < n * n; p++) h += `<div class="bul-yuva${a.yerli[p] ? " dolu" : ""}${a.sonYuva === p ? " bul-otur" : ""}" data-yuva="${p}" style="${a.yerli[p] ? parca(p) : ""}"></div>`;
    h += `</div><p class="bul-ipucu">${escapeHtml(t("Bir parçaya, sonra yerine dokun."))}</p><div class="bul-tepsi">`;
    for (const p of a.tepsi) h += `<div class="bul-parca${a.secili === p ? " secili" : ""}" data-parca="${p}" style="${parca(p)};aspect-ratio:3/2"></div>`;
    alan.innerHTML = h + `</div>`;
    a.sonYuva = -1;
    alan.querySelectorAll("[data-parca]").forEach((d) => d.onclick = () => { a.secili = +d.dataset.parca; bulSes("bulAl"); a.ciz(alan); });
    alan.querySelectorAll("[data-yuva]").forEach((d) => d.onclick = () => {
      const y = +d.dataset.yuva;
      if (a.secili < 0 || a.yerli[y]) return;
      if (a.secili === y) {
        a.yerli[y] = true; a.tepsi = a.tepsi.filter((p) => p !== y); a.secili = -1; a.sonYuva = y;
        bulSes("bulOtur");
        if (a.yerli.every(Boolean)) { bulCozuldu(); return; }
        a.ciz(alan);
      } else if (!bulHata(d)) { a.secili = -1; setTimeout(() => _bulAktif === a && a.ciz(alan), 250); }
    });
  };
}

// --- Kaydırmalı: boş kareye komşu parça kayar; süre biterse hata sayılır, süre yeniden başlar ---
function bulKaydirKur(a) {
  const ayar = { kolay: [3, 40, 240], orta: [3, 120, 240], zor: [4, 140, 420] }[a.b.zor];
  const n = ayar[0]; a.n = n; a.resim = BUL.RESIM[Math.floor(a.r() * BUL.RESIM.length)];
  a.d = [...Array(n * n).keys()]; // a.d[konum] = parça; n*n-1 boş
  let bos = n * n - 1, onceki = -1;
  for (let i = 0; i < ayar[1]; i++) { // çözülmüş hâlden geçerli hamlelerle karıştır (her zaman çözülebilir)
    const kom = bulKomsu(bos, n).filter((x) => x !== onceki);
    const s = kom[Math.floor(a.r() * kom.length)];
    a.d[bos] = a.d[s]; a.d[s] = n * n - 1; onceki = bos; bos = s;
  }
  a.sure = ayar[2]; a.kalan = ayar[2];
  a.zamanlayici = setInterval(() => {
    if (_bulAktif !== a) { clearInterval(a.zamanlayici); return; }
    a.kalan--;
    bulSureYazEl(a);
    if (a.kalan <= 0) { a.kalan = a.sure; if (!bulHata(document.getElementById("bul-alan"))) showToast(t("⏱ Süre bitti! Bir hata sayıldı.")); }
  }, 1000);
  a.ciz = (alan) => {
    let h = `<p class="bul-sure" id="bul-sure">⏱ ${bulSureYaz(a.kalan * 1000)}</p><div class="bul-tahta" style="grid-template-columns:repeat(${n},1fr);aspect-ratio:3/2">`;
    for (let i = 0; i < n * n; i++) {
      const p = a.d[i];
      h += p === n * n - 1 ? `<div class="bul-yuva bos"></div>` :
        `<div class="bul-yuva dolu kayar${a.kayan && a.kayan.i === i ? " bul-kay" : ""}" data-k="${i}" style="${a.kayan && a.kayan.i === i ? `--bdx:${a.kayan.dx * 100}%;--bdy:${a.kayan.dy * 100}%;` : ""}background-image:url(gorsel/${a.resim}.webp);background-size:${n * 100}% ${n * 100}%;background-position:${(p % n) / (n - 1) * 100}% ${Math.floor(p / n) / (n - 1) * 100}%"></div>`;
    }
    alan.innerHTML = h + `</div><p class="bul-ipucu">${escapeHtml(t("Boş kareye komşu parçaya dokun."))}</p>`;
    a.kayan = null;
    alan.querySelectorAll("[data-k]").forEach((d) => d.onclick = () => {
      const i = +d.dataset.k, b = a.d.indexOf(n * n - 1);
      if (!bulKomsu(b, n).includes(i)) return;
      a.d[b] = a.d[i]; a.d[i] = n * n - 1;
      a.kayan = { i: b, dx: (i % n) - (b % n), dy: Math.floor(i / n) - Math.floor(b / n) }; // parça eski yerinden yenisine kayar
      bulSes("bulKay");
      if (a.d.every((p, j) => p === j)) { bulCozuldu(); return; }
      a.ciz(alan);
    });
  };
}
function bulKomsu(i, n) { const x = i % n, y = Math.floor(i / n), s = []; if (x > 0) s.push(i - 1); if (x < n - 1) s.push(i + 1); if (y > 0) s.push(i - n); if (y < n - 1) s.push(i + n); return s; }

// --- Desen: dizide sıradaki simge hangisi? Birkaç tur; yanlış seçim = hata ---
function bulDesenKur(a) {
  const ayar = { kolay: [3, 2, 2], orta: [4, 3, 3], zor: [5, 4, 4] }[a.b.zor]; // [tur, en çok periyot, en çok farklı simge]
  a.tur = 0; a.turlar = [];
  for (let k = 0; k < ayar[0]; k++) {
    const p = 2 + Math.floor(a.r() * (ayar[1] - 1)), simge = bulKarisik(BUL.SIMGE, a.r);
    const fark = Math.min(p, 2 + Math.floor(a.r() * (ayar[2] - 1)));
    const kalip = []; for (let i = 0; i < p; i++) kalip.push(simge[i < fark ? i : Math.floor(a.r() * fark)]);
    if (new Set(kalip).size < 2) kalip[p - 1] = simge[1];
    const uz = p * 2 + 1 + Math.floor(a.r() * p);
    const dizi = []; for (let i = 0; i < uz; i++) dizi.push(kalip[i % p]);
    const dogru = kalip[uz % p];
    const secenek = bulKarisik([dogru, ...bulKarisik(simge.filter((s) => s !== dogru), a.r).slice(0, 3)], a.r);
    a.turlar.push({ dizi, dogru, secenek });
  }
  a.ciz = (alan) => {
    const x = a.turlar[a.tur];
    alan.innerHTML = `<p class="bul-ipucu">${escapeHtml(t("Sırada hangisi gelir?"))} (${a.tur + 1}/${a.turlar.length})</p>` +
      `<div class="bul-dizi">${x.dizi.map((s) => `<span>${s}</span>`).join("")}<span class="bul-soru">❓</span></div>` +
      `<div class="bul-secenek">${x.secenek.map((s, i) => `<button class="btn" data-s="${i}">${s}</button>`).join("")}</div>`;
    alan.querySelectorAll("[data-s]").forEach((d) => d.onclick = () => {
      if (x.secenek[+d.dataset.s] === x.dogru) {
        a.tur++;
        bulSes("bulDogru");
        if (a.tur >= a.turlar.length) { bulCozuldu(); return; }
        a.ciz(alan);
        alan.classList.remove("bul-gir"); void alan.offsetWidth; alan.classList.add("bul-gir");
      } else { d.disabled = true; bulHata(d); }
    });
  };
}

// --- Gölge: bir bossun gölgesi gösterilir, 4 resimden doğrusu seçilir ---
function bulGolgeKur(a) {
  const tur = { kolay: 3, orta: 5, zor: 7 }[a.b.zor], sec = { kolay: 3, orta: 4, zor: 4 }[a.b.zor];
  a.tur = 0; a.turlar = [];
  const hepsi = bulKarisik(BUL.BOSS, a.r);
  for (let k = 0; k < tur; k++) {
    const dogru = hepsi[k % hepsi.length];
    const secenek = bulKarisik([dogru, ...bulKarisik(BUL.BOSS.filter((s) => s !== dogru), a.r).slice(0, sec - 1)], a.r);
    a.turlar.push({ dogru, secenek, ayna: a.b.zor === "zor" && a.r() < 0.5 });
  }
  a.ciz = (alan) => {
    const x = a.turlar[a.tur];
    alan.innerHTML = `<p class="bul-ipucu">${escapeHtml(t("Bu gölge hangi bossun?"))} (${a.tur + 1}/${a.turlar.length})</p>` +
      `<div class="bul-golge"><img src="gorsel/boss-${x.dogru}.webp" alt="" draggable="false" style="${x.ayna ? "transform:scaleX(-1)" : ""}"></div>` +
      `<div class="bul-secenek bul-resimli">${x.secenek.map((s, i) => `<button class="btn" data-s="${i}"><img src="gorsel/boss-${s}.webp" alt="" draggable="false"></button>`).join("")}</div>`;
    alan.querySelectorAll("[data-s]").forEach((d) => d.onclick = () => {
      if (x.secenek[+d.dataset.s] === x.dogru) {
        a.tur++;
        bulSes("bulDogru");
        if (a.tur >= a.turlar.length) { bulCozuldu(); return; }
        a.ciz(alan);
        alan.classList.remove("bul-gir"); void alan.offsetWidth; alan.classList.add("bul-gir");
      } else { d.disabled = true; bulHata(d); }
    });
  };
}

// --- Tangram: hedef gölge şekli verilen parçalarla doldurulur. Parçayı sürükle; dokununca 90° döner (paralelkenar dört dönüşten
// sonra ters çevrilir). Konum 1 birimlik ızgaraya oturur. Parça dokuları ChatGPT görseli (tangram-0..7.webp), şekil yalnız maske.
// Çözüm 4×4 karede; hedef çözümün bir alt kümesi (kolay 2-3, orta 4, zor 6-7 parça), 90° döndürülmüş ya da aynalanmış. Süre bitince hata.
const TANGRAM = {
  T1: [[0, 0], [4, 0], [2, 2]], T2: [[0, 0], [2, 2], [0, 4]], T3: [[4, 2], [4, 4], [2, 4]], T4: [[3, 1], [4, 0], [4, 2]],
  T5: [[2, 2], [3, 3], [1, 3]], KR: [[2, 2], [3, 1], [4, 2], [3, 3]], PR: [[0, 4], [1, 3], [3, 3], [2, 4]],
  KUME: {
    kolay: [["T1", "T2"], ["T1", "T4", "KR"], ["T3", "PR", "T5"]],
    orta: [["T1", "T4", "KR", "T3"], ["T2", "T5", "PR", "T3"], ["T1", "T2", "T5", "KR"]],
    zor: [["T1", "T2", "T3", "T4", "T5", "KR", "PR"], ["T1", "T2", "T4", "T5", "KR", "PR"], ["T1", "T2", "T3", "T5", "KR", "PR"]],
  },
  EN: 8, BOY: 10, // sahne birimleri; hedef üstte (2,1)'den başlayan 4×4 alanda, parçalar altta
};
const TG_ADLAR = ["T1", "T2", "T3", "T4", "T5", "KR", "PR"];
function tgDonustur(nk, rot, ayna) { // 4×4 karede döndür (90°·rot); ayna ise önce x'i çevir
  return nk.map(([x, y]) => { if (ayna) x = 4 - x; for (let i = 0; i < rot; i++) [x, y] = [4 - y, x]; return [x, y]; });
}
function tgNormal(nk) { const mx = Math.min(...nk.map((p) => p[0])), my = Math.min(...nk.map((p) => p[1])); return nk.map(([x, y]) => [x - mx, y - my]); }
function tgIcinde(px, py, nk) {
  let ic = false;
  for (let i = 0, j = nk.length - 1; i < nk.length; j = i++) {
    const [xi, yi] = nk[i], [xj, yj] = nk[j];
    if ((yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) ic = !ic;
  }
  return ic;
}
function bulTangramKur(a) {
  const kumeler = TANGRAM.KUME[a.b.zor];
  const kume = kumeler[Math.floor(a.r() * kumeler.length)];
  const rot = Math.floor(a.r() * 4), ayna = a.r() < 0.5;
  a.hedef = kume.map((ad) => tgDonustur(TANGRAM[ad], rot, ayna).map(([x, y]) => [x + 2, y + 1]));
  a.cozum = kume.map((ad, i) => { const nk = a.hedef[i]; return { ad, rot, ayna, x: Math.min(...nk.map((q) => q[0])), y: Math.min(...nk.map((q) => q[1])) }; });
  let x = 0, y = 6, satirBoy = 0;
  a.parca = bulKarisik(kume, a.r).map((ad) => {
    const p = { ad, doku: TG_ADLAR.indexOf(ad), rot: Math.floor(a.r() * 4), ayna: false, x: 0, y: 0 };
    const nk = tgNormal(tgDonustur(TANGRAM[ad], p.rot, false));
    const w = Math.max(...nk.map((q) => q[0])), h = Math.max(...nk.map((q) => q[1]));
    if (x + w > TANGRAM.EN) { x = 0; y += satirBoy; satirBoy = 0; }
    p.x = x; p.y = Math.min(y, TANGRAM.BOY - h); x += w; satirBoy = Math.max(satirBoy, h);
    return p;
  });
  a.sure = { kolay: 180, orta: 300, zor: 420 }[a.b.zor]; a.kalan = a.sure;
  a.zamanlayici = setInterval(() => {
    if (_bulAktif !== a) { clearInterval(a.zamanlayici); return; }
    a.kalan--;
    bulSureYazEl(a);
    if (a.kalan <= 0) { a.kalan = a.sure; if (!bulHata(document.getElementById("bul-alan"))) showToast(t("⏱ Süre bitti! Bir hata sayıldı.")); }
  }, 1000);
  a.kose = (p) => tgNormal(tgDonustur(TANGRAM[p.ad], p.rot, p.ayna)).map(([x, y]) => [x + p.x, y + p.y]);
  a.kontrol = () => { // hedefin her örnek noktası tam bir parçayla, hedef dışı hiçbir nokta örtülü değil
    const tum = a.parca.map(a.kose);
    if (!tum.every((k) => k.every(([x, y]) => x >= 2 && x <= 6 && y >= 1 && y <= 5))) return false;
    for (let gx = 2; gx < 6; gx += 0.25) for (let gy = 1; gy < 5; gy += 0.25) {
      const px = gx + 0.1, py = gy + 0.17;
      const hedefte = a.hedef.some((h) => tgIcinde(px, py, h));
      const say = tum.filter((k) => tgIcinde(px, py, k)).length;
      if (hedefte ? say !== 1 : say !== 0) return false;
    }
    return true;
  };
  a.ciz = (alan) => {
    const ust = alan.getBoundingClientRect().top + ((alan.closest(".kol-album") || {}).scrollTop || 0); // SIG1: tahta ekranın kalan yüksekliğine de sığar
    const W = Math.min(alan.clientWidth || 340, 440, Math.max(150, (window.innerHeight - ust - 98) * TANGRAM.EN / TANGRAM.BOY)), u = W / TANGRAM.EN;
    const kutu = (nk) => { const w = Math.max(...nk.map((q) => q[0])) || 1, h = Math.max(...nk.map((q) => q[1])) || 1; return { w, h, yol: `polygon(${nk.map(([x, y]) => `${(x / w) * 100}% ${(y / h) * 100}%`).join(",")})` }; };
    let h = `<p class="bul-sure" id="bul-sure">⏱ ${bulSureYaz(a.kalan * 1000)}</p><div class="bul-tg" style="width:${W}px;height:${u * TANGRAM.BOY}px">`;
    // hedef tek gölge: bütün parçalar tek path() içinde birleşir (iç çizgiler görünmez, çözüm ele verilmez)
    const yol = a.hedef.map((hk) => "M" + hk.map(([x, y]) => `${((x - 2) * u).toFixed(1)} ${((y - 1) * u).toFixed(1)}`).join(" L") + " Z").join(" ");
    h += `<div class="bul-tg-hedef" style="left:${2 * u}px;top:${u}px;width:${4 * u}px;height:${4 * u}px;clip-path:path('${yol}')"></div>`;
    a.parca.forEach((p, i) => {
      const k = kutu(tgNormal(tgDonustur(TANGRAM[p.ad], p.rot, p.ayna)));
      h += `<div class="bul-tg-parca${a.donen === p ? " bul-don" : a.birakilan === p ? " bul-birak" : ""}" data-tp="${i}" style="left:${p.x * u}px;top:${p.y * u}px;width:${k.w * u}px;height:${k.h * u}px;clip-path:${k.yol};background-image:url(gorsel/tangram-${p.doku}.webp)"></div>`;
    });
    alan.innerHTML = h + `</div><p class="bul-ipucu">${escapeHtml(t("Parçaları sürükleyip gölgeyi doldur. Döndürmek için parçaya dokun."))}</p>`;
    a.donen = a.birakilan = null;
    let kat = 10;
    alan.querySelectorAll("[data-tp]").forEach((d) => {
      const p = a.parca[+d.dataset.tp];
      d.onpointerdown = (e) => {
        e.preventDefault(); try { d.setPointerCapture(e.pointerId); } catch (_) {}
        d.style.zIndex = String(++kat); d.classList.add("bul-tutulan"); bulSes("bulAl");
        const bx = e.clientX, by = e.clientY, l0 = p.x * u, t0 = p.y * u; let oynadi = false;
        d.onpointermove = (m) => { const dx = m.clientX - bx, dy = m.clientY - by; if (Math.hypot(dx, dy) > 6) oynadi = true; if (oynadi) { d.style.left = (l0 + dx) + "px"; d.style.top = (t0 + dy) + "px"; } };
        d.onpointerup = (m) => {
          d.onpointermove = d.onpointerup = null;
          if (!oynadi) { p.rot = (p.rot + 1) % 4; if (p.rot === 0 && p.ad === "PR") p.ayna = !p.ayna; a.donen = p; bulSes("bulDon"); }
          else { a.birakilan = p; bulSes("bulBirak"); p.x = Math.round((l0 + m.clientX - bx) / u); p.y = Math.round((t0 + m.clientY - by) / u); }
          a.yerlestir(p);
        };
      };
    });
  };
  a.yerlestir = (p) => { // ızgaraya sınırla, çözüldü mü bak, yeniden çiz
    const nk = tgNormal(tgDonustur(TANGRAM[p.ad], p.rot, p.ayna));
    p.x = Math.max(0, Math.min(TANGRAM.EN - Math.max(...nk.map((q) => q[0])), p.x));
    p.y = Math.max(0, Math.min(TANGRAM.BOY - Math.max(...nk.map((q) => q[1])), p.y));
    if (a.kontrol()) { bulCozuldu(); return; }
    const alan = document.getElementById("bul-alan");
    if (alan) a.ciz(alan);
  };
}

// Menü düğmesindeki ve oyun sonu ekranındaki sayaç
function bulRozetGuncelle() {
  const k = save && save.bulmaca;
  const n = k && Array.isArray(k.liste) ? k.liste.length : 0;
  const r = document.getElementById("menu-bulmaca-rozet");
  if (r) { r.textContent = String(n); r.style.display = n > 0 ? "" : "none"; }
  const g = document.getElementById("btn-bulmaca-son");
  if (g) g.style.display = n > 0 ? "" : "none";
}
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !_bulAktif) bulmacaKapat(); });
setInterval(() => { try { bulRozetGuncelle(); } catch (_) {} }, 2000);
