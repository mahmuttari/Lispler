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
  TURLER: ["yapboz", "kaydir", "desen", "golge"],
  RESIM: ["hikaye-acilis", "hikaye-bolum-1", "hikaye-bolum-2", "hikaye-bolum-3", "hikaye-bolum-4", "hikaye-bolum-5",
    "hikaye-bolum-6", "hikaye-bolum-7", "hikaye-bolum-8", "hikaye-bolum-9", "hikaye-bolum-10"],
  BOSS: ["TR", "US", "JP", "FR", "GB", "IT", "ES", "DE", "EG", "IN", "MX", "BR", "RU", "KR", "CN", "SA", "MA", "PE", "TH", "KE"],
  SIMGE: ["👻", "🎃", "⭐", "🍬", "🦇", "💎", "🔥", "❄️", "🍀", "🌙"],
};
const BUL_AD = () => ({ yapboz: t("Yapboz"), kaydir: t("Kaydırmalı"), desen: t("Desen"), golge: t("Gölge") });
const BUL_IKON = { yapboz: "🧩", kaydir: "🔢", desen: "🔮", golge: "👤" };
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
  const tr = tur || BUL.TURLER[Math.floor(r() * BUL.TURLER.length)];
  const b = { id: (k.say * 1000 + Math.floor(r() * 1000)) >>> 0, tur: tr, zor: zorluk, tohum: Math.floor(r() * 2147483647) };
  k.liste.push(b);
  try { persistSave(); } catch (_) {}
  bulRozetGuncelle();
  return b;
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
function bulKalpHtml(k) {
  let h = `<div class="bul-kalpler">`;
  for (let i = 0; i < BUL.KALP; i++) h += `<span class="${i < k.kalp ? "dolu" : "bos"}">${i < k.kalp ? "❤️" : "🤍"}</span>`;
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
  let h = `<div class="kol-album-kutu bul-kutu">` + bulUstHtml(`🧩 ${escapeHtml(t("Bulmacalar"))}`, false) + bulKalpHtml(k);
  if (!k.liste.length) h += `<p class="kol-album-ipucu">${escapeHtml(t("Henüz bulmacan yok. Hayalet avlarken ara sıra bulmaca düşer."))}</p>`;
  k.liste.forEach((b, i) => {
    h += `<div class="gorev-satir bul-satir bul-${b.zor}"><div class="gorev-yazi"><b>${BUL_IKON[b.tur]} ${escapeHtml(ad[b.tur])}</b>` +
      `<small><span class="bul-zor">${escapeHtml(za[b.zor])}</span> · 🎁 ${BUL.ODUL[b.zor]} 💰</small></div>` +
      `<button class="btn gorev-al" ${k.kalp > 0 ? "" : "disabled"} onclick="bulBasla(${i})">${escapeHtml(t("Çöz"))}</button></div>`;
  });
  h += `<p class="kol-album-ipucu">${escapeHtml(t("3 hata 1 hak götürür. Haklar bitince yeni hak 1 saat, sonra 2, 3, 4 saat sonra gelir."))}` +
    (k.cozulen ? ` · ${escapeHtml(t("Çözülen:"))} ${k.cozulen}` : "") + `</p></div>`;
  el.innerHTML = h;
  if (bulKalanMs(k) > 0) {
    _bulAktif = null;
    const z = setInterval(() => {
      const s = el.querySelector("[data-bul-bekle]");
      if (!el.classList.contains("acik") || !s) { clearInterval(z); return; }
      const kk = bulKayit();
      if (kk.kalp > 0) { clearInterval(z); bulListeCiz(); return; }
      s.textContent = `⏳ ${t("Yeni hak:")} ${bulSureYaz(bulKalanMs(kk))}`;
    }, 1000);
  }
}
function bulVazgec() { bulListeCiz(); }

function bulBasla(i) {
  const k = bulKayit();
  const b = k.liste[i];
  if (!b || k.kalp <= 0) { bulListeCiz(); return; }
  const r = bulRng(b.tohum);
  _bulAktif = { b, r, zamanlayici: null };
  const kur = { yapboz: bulYapbozKur, kaydir: bulKaydirKur, desen: bulDesenKur, golge: bulGolgeKur }[b.tur];
  kur(_bulAktif);
  bulOyunCiz();
}
function bulOyunCiz() {
  const el = document.getElementById("bulmaca-panel"), a = _bulAktif;
  if (!el || !a) return;
  const k = bulKayit();
  el.innerHTML = `<div class="kol-album-kutu bul-kutu bul-oyun">` +
    bulUstHtml(`${BUL_IKON[a.b.tur]} ${escapeHtml(BUL_AD()[a.b.tur])} · ${escapeHtml(BUL_ZOR_AD()[a.b.zor])}`, true) + bulKalpHtml(k) +
    `<div class="bul-alan" id="bul-alan"></div></div>`;
  a.ciz(document.getElementById("bul-alan"));
}
// Hata: 3 hata 1 kalp; kalp biterse bulmaca kapanır (bulmaca listede kalır)
function bulHata(eleman) {
  const k = bulKayit();
  k.hata++;
  if (typeof audio === "object" && audio.hit) audio.hit();
  if (eleman) { eleman.classList.remove("bul-titre"); void eleman.offsetWidth; eleman.classList.add("bul-titre"); }
  if (k.hata >= BUL.HATA) {
    k.hata = 0; k.kalp = Math.max(0, k.kalp - 1);
    if (k.kalp <= 0) k.bekleBas = bulSimdi();
    try { persistSave(); } catch (_) {}
    if (k.kalp <= 0) { showToast(t("💔 Hakların bitti. Yeni hak için bekle.")); bulListeCiz(); return true; }
    showToast(t("💔 Bir hak gitti!"));
  } else { try { persistSave(); } catch (_) {} }
  const ust = document.querySelector("#bulmaca-panel .bul-kalpler");
  if (ust) ust.outerHTML = bulKalpHtml(k);
  return false;
}
function bulCozuldu() {
  const a = _bulAktif;
  if (!a) return;
  const k = bulKayit();
  const i = k.liste.indexOf(a.b);
  if (i >= 0) k.liste.splice(i, 1);
  const odul = BUL.ODUL[a.b.zor];
  save.para = (save.para || 0) + odul;
  k.cozulen++;
  try { persistSave(); } catch (_) {}
  bulAktifBitir();
  if (typeof konfetiPatlat === "function") konfetiPatlat();
  if (typeof audio === "object" && audio.buy) audio.buy();
  showToast(t("🧩 Bulmacayı çözdün! +{n} 💰", { n: odul }));
  if (typeof akiSayacYaz === "function") try { akiSayacYaz(); } catch (_) {}
  bulListeCiz();
  bulRozetGuncelle();
}

// --- Yapboz: resim n×n parçaya bölünür; parçaya, sonra yerine dokunulur. Yanlış yer = hata ---
function bulYapbozKur(a) {
  const n = { kolay: 3, orta: 4, zor: 5 }[a.b.zor];
  a.n = n; a.resim = BUL.RESIM[Math.floor(a.r() * BUL.RESIM.length)];
  a.yerli = new Array(n * n).fill(false);
  a.tepsi = bulKarisik([...Array(n * n).keys()], a.r);
  a.secili = -1;
  a.ciz = (alan) => {
    const parca = (p) => `background-image:url(gorsel/${a.resim}.webp);background-size:${n * 100}% ${n * 100}%;background-position:${(p % n) / (n - 1) * 100}% ${Math.floor(p / n) / (n - 1) * 100}%`;
    let h = `<div class="bul-tahta" style="grid-template-columns:repeat(${n},1fr);aspect-ratio:3/2">`;
    for (let p = 0; p < n * n; p++) h += `<div class="bul-yuva${a.yerli[p] ? " dolu" : ""}" data-yuva="${p}" style="${a.yerli[p] ? parca(p) : ""}"></div>`;
    h += `</div><p class="bul-ipucu">${escapeHtml(t("Bir parçaya, sonra yerine dokun."))}</p><div class="bul-tepsi">`;
    for (const p of a.tepsi) h += `<div class="bul-parca${a.secili === p ? " secili" : ""}" data-parca="${p}" style="${parca(p)};aspect-ratio:3/2"></div>`;
    alan.innerHTML = h + `</div>`;
    alan.querySelectorAll("[data-parca]").forEach((d) => d.onclick = () => { a.secili = +d.dataset.parca; a.ciz(alan); });
    alan.querySelectorAll("[data-yuva]").forEach((d) => d.onclick = () => {
      const y = +d.dataset.yuva;
      if (a.secili < 0 || a.yerli[y]) return;
      if (a.secili === y) {
        a.yerli[y] = true; a.tepsi = a.tepsi.filter((p) => p !== y); a.secili = -1;
        if (typeof kolSes === "function") kolSes("al");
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
    const s = document.getElementById("bul-sure");
    if (s) s.textContent = `⏱ ${bulSureYaz(a.kalan * 1000)}`;
    if (a.kalan <= 0) { a.kalan = a.sure; if (!bulHata(document.getElementById("bul-alan"))) showToast(t("⏱ Süre bitti! Bir hata sayıldı.")); }
  }, 1000);
  a.ciz = (alan) => {
    let h = `<p class="bul-sure" id="bul-sure">⏱ ${bulSureYaz(a.kalan * 1000)}</p><div class="bul-tahta" style="grid-template-columns:repeat(${n},1fr);aspect-ratio:3/2">`;
    for (let i = 0; i < n * n; i++) {
      const p = a.d[i];
      h += p === n * n - 1 ? `<div class="bul-yuva bos"></div>` :
        `<div class="bul-yuva dolu kayar" data-k="${i}" style="background-image:url(gorsel/${a.resim}.webp);background-size:${n * 100}% ${n * 100}%;background-position:${(p % n) / (n - 1) * 100}% ${Math.floor(p / n) / (n - 1) * 100}%"></div>`;
    }
    alan.innerHTML = h + `</div><p class="bul-ipucu">${escapeHtml(t("Boş kareye komşu parçaya dokun."))}</p>`;
    alan.querySelectorAll("[data-k]").forEach((d) => d.onclick = () => {
      const i = +d.dataset.k, b = a.d.indexOf(n * n - 1);
      if (!bulKomsu(b, n).includes(i)) return;
      a.d[b] = a.d[i]; a.d[i] = n * n - 1;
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
        if (typeof kolSes === "function") kolSes("al");
        if (a.tur >= a.turlar.length) { bulCozuldu(); return; }
        a.ciz(alan);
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
        if (typeof kolSes === "function") kolSes("al");
        if (a.tur >= a.turlar.length) { bulCozuldu(); return; }
        a.ciz(alan);
      } else { d.disabled = true; bulHata(d); }
    });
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
