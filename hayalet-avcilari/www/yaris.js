// Hayalet Avcıları ARY1: 🏁 Araç yarışı (kullanıcı onayı 21 Ara 2026: "Başlasın").
// Ayrı ekranda, yukarıdan görünen kart yarışı: oyuncu kendi karakteriyle 3 robot rakibe karşı 3 tur yarışır; gaz kendiliğinden,
// yön ◀ ▶ (dokunma) ya da ok/A-D tuşlarıyla. 3 pist (orman, kumsal, perili mezarlık), birinci gelince sonraki açılır.
// Şakacı hayaletler yola balçık döker, turbo okları hızlandırır, yolda jeton toplanır. Görseller ChatGPT'nin (YR02–YR06, araclar/yaris_kes.py),
// sesler ElevenLabs'in (araclar/ses_uret_yaris.py). Pist yolunun orta çizgisi görselden ölçülür (gorsel/yaris/pistler.json).
// Ana oyunu ve çevrimiçi odaları etkilemez; kayıt save.yaris.

// PST1 orman pisti (Nürnberg): turbo ve jeton yerleri turun kesri, süsler dünya konumu (piksel); süs görselleri ChatGPT'nin (PS02), kod oynatır
const YRS_ORMAN2 = {
  turbo: [0.4, 0.58, 0.92],
  jeton: [0.05, 0.2, 0.36, 0.49, 0.64, 0.82],
  sus: [
    { r: "sus-degirmen", h: "dur", x: 1400, y: 880, b: 150 }, { r: "sus-pervane", h: "don", x: 1422, y: 853, b: 190 },
    { r: "sus-geyik", h: "zipla", x: 1255, y: 1035, x2: 1550, y2: 1045, b: 74 },
    { r: "sus-ordek", h: "yuz", x: 505, y: 985, rx: 80, ry: 34, b: 50 }, { r: "sus-ordek", h: "yuz", x: 505, y: 985, rx: 80, ry: 34, b: 40, faz: 2.6 },
    { r: "sus-seyirci", h: "sevin", x: 885, y: 1085, b: 116 }, { r: "sus-seyirci", h: "sevin", x: 1190, y: 1330, b: 124 }, { r: "sus-seyirci", h: "sevin", x: 1600, y: 735, b: 104 },
    { r: "sus-balon", h: "suz", x: 0, y: 330, b: 130, faz: 0.25 }, { r: "sus-balon", h: "suz", x: 0, y: 820, b: 116, faz: 0.7 },
  ],
};
// PST2 (kullanıcı, 29 Ara 2026: "Bu pistleri de iyileştie"): Kumsal (Monako limanı) ve Perili Mezarlık (gece İstanbul'u), süsler PS04 ve PS06
const YRS_KUMSAL2 = {
  turbo: [0.24, 0.43, 0.93],
  jeton: [0.06, 0.2, 0.37, 0.52, 0.66, 0.82],
  sus: [
    { r: "sus-yat", h: "yuz", x: 745, y: 440, rx: 95, ry: 28, b: 108 }, { r: "sus-yelkenli", h: "yuz", x: 745, y: 425, rx: 95, ry: 28, b: 78, faz: 3.1 },
    { r: "sus-yunus", h: "zipla", x: 1130, y: 56, x2: 1390, y2: 54, b: 72 },
    { r: "sus-yengec", h: "zipla", x: 1340, y: 692, x2: 1700, y2: 690, b: 66, faz: 2 },
    { r: "sus-seyirci-plaj", h: "sevin", x: 1110, y: 688, b: 124 }, { r: "sus-seyirci-plaj", h: "sevin", x: 1786, y: 1348, b: 112 },
    { r: "sus-marti", h: "suz", x: 0, y: 250, b: 92, faz: 0.2, hiz: 0.045, kanat: 5 }, { r: "sus-marti", h: "suz", x: 0, y: 800, b: 80, faz: 0.55, hiz: 0.038, kanat: 6 }, { r: "sus-marti", h: "suz", x: 0, y: 1140, b: 86, faz: 0.85, hiz: 0.042, kanat: 5.5 },
  ],
};
const YRS_MEZARLIK2 = {
  turbo: [0.17, 0.53, 0.93],
  jeton: [0.06, 0.2, 0.35, 0.47, 0.64, 0.83],
  sus: [
    { r: "sus-kayik", h: "yuz", x: 1452, y: 528, rx: 36, ry: 15, b: 64 },
    { r: "sus-kedi", h: "zipla", x: 1085, y: 780, x2: 1290, y2: 780, b: 92 },
    { r: "sus-kabak", h: "sevin", x: 1195, y: 862, b: 58 },
    { r: "sus-seyirci-gece", h: "sevin", x: 965, y: 1116, b: 104 }, { r: "sus-seyirci-gece", h: "sevin", x: 815, y: 1348, b: 116 }, { r: "sus-seyirci-gece", h: "sevin", x: 1795, y: 1345, b: 112 },
    { r: "sus-yarasa", h: "suz", x: 0, y: 300, b: 92, faz: 0.15, hiz: 0.05, kanat: 11 }, { r: "sus-yarasa", h: "suz", x: 0, y: 1120, b: 84, faz: 0.6, hiz: 0.055, kanat: 12 },
    { r: "sus-balon-kabak", h: "suz", x: 0, y: 700, b: 104, faz: 0.4 },
  ],
};
const YRS_PISTLER = [
  // PST1 (kullanıcı, 29 Ara 2026: "Bu pistler çok basit olmuş"): "resim" yeni büyük pist görseli ve pistler.json anahtarıdır; rekor da onunla
  // tutulur (yeni pistte en iyi süre sıfırdan başlar, eski pistin süresi kayıtta durur).
  { ad: "orman", resim: "orman2", tur: 2, turbo: YRS_ORMAN2.turbo, jeton: YRS_ORMAN2.jeton, sus: YRS_ORMAN2.sus, baslik: "Orman Pisti", simge: "🌲", zorluk: 0.84, toz: "176,140,90", sehir: "Nürnberg", ulke: "DE", konum: [49.45, 11.08] },
  { ad: "kumsal", resim: "kumsal2", tur: 2, turbo: YRS_KUMSAL2.turbo, jeton: YRS_KUMSAL2.jeton, sus: YRS_KUMSAL2.sus, baslik: "Kumsal Pisti", simge: "🏖️", zorluk: 0.92, toz: "235,205,140", sehir: "Monako", ulke: "", konum: [43.74, 7.42] },
  { ad: "mezarlik", resim: "mezarlik2", tur: 2, turbo: YRS_MEZARLIK2.turbo, jeton: YRS_MEZARLIK2.jeton, sus: YRS_MEZARLIK2.sus, baslik: "Perili Mezarlık", simge: "🎃", zorluk: 1.0, toz: "150,140,170", sehir: "İstanbul", ulke: "TR", konum: [41.01, 28.98] },
];
// ARY2 (kullanıcı, 22 Ara 2026: "Yarışa geçerken tatil arası deyip ... yarış pistlerinin olduğu konumlara uçsun"): her pist bir
// yarış şehrine bağlıdır; Yarış!'a basınca uçak Dünya Turu haritasında oyuncunun bulunduğu ülkeden o şehre uçar (tur-ucus.js).
if (typeof TUR_EK_KONUM === "object") YRS_PISTLER.forEach((p) => { TUR_EK_KONUM["yrs-" + p.ad] = p.konum; });
const YRS_INIS_SN = 4; // indikten sonra yarış bu kadar saniyede kendiliğinden başlar
const YRS_TUR = 3;
const YRS_ODUL = [{ para: 1500, elmas: 10 }, { para: 700, elmas: 0 }, { para: 400, elmas: 0 }, { para: 150, elmas: 0 }];
const YRS_JETON_DEGER = 20;
const YRS_RENK = ["kirmizi", "mavi", "yesil", "sari"];
const YRS_W = 1200, YRS_H = 800, YRS_ADIM = 9; // görünen alan; yol noktaları yaklaşık YRS_ADIM px arayla
const YRS_HIZ = 270;           // px/sn (dünya: 1200×800)
const yrs = { resim: {}, ses: {}, pistVeri: null, d: null, raf: 0, motor: null, ucus: null, tus: { sol: false, sag: false }, otoSurus: false };

function yrsKayit() {
  if (!save.yaris || typeof save.yaris !== "object") save.yaris = {};
  const k = save.yaris;
  if (!k.acik) k.acik = 1;
  if (!k.en || typeof k.en !== "object") k.en = {};
  if (!k.kupa) k.kupa = 0;
  return k;
}
function yrsResim(ad) {
  if (!yrs.resim[ad]) { const im = new Image(); im.fetchPriority = "high"; /* arka planda inen yüzlerce oyun görselinin arkasında beklemesin */ im.src = "gorsel/yaris/" + ad + ".webp"; yrs.resim[ad] = im; }
  return yrs.resim[ad];
}
function yrsPistAd(p) { return p.resim || p.ad; }
function yrsPistKucuk(p) { return "pist-" + yrsPistAd(p) + (p.resim ? "-kucuk" : ""); } // menü önizlemesi ve küçük harita
function yrsTurSayi(p) { return p.tur || YRS_TUR; }
function yrsHazir(im) { return im && im.complete && im.naturalWidth > 0; }
function yrsSure(ms) {
  if (!(ms > 0)) return "–";
  const s = ms / 1000, d = Math.floor(s / 60);
  return d + ":" + (s - d * 60).toFixed(2).padStart(5, "0");
}

// ---- Ses (ElevenLabs) ----
function yrsSesYukle(ad) {
  if (typeof audio === "undefined" || !audio || !audio.enabled) return Promise.reject();
  if (typeof audio.init === "function" && !audio.ctx) audio.init();
  const ctx = audio.ctx; if (!ctx) return Promise.reject();
  const v = yrs.ses[ad];
  if (v && v.then) return v;
  if (v) return Promise.resolve(v);
  const p = fetch("sfx/oyun/" + ad + "-1.m4a").then((r) => (r.ok ? r.arrayBuffer() : Promise.reject()))
    .then((b) => ctx.decodeAudioData(b)).then((buf) => { yrs.ses[ad] = buf; return buf; });
  yrs.ses[ad] = p; p.catch(() => {});
  return p;
}
function yrsSes(ad, ses = 0.8) {
  return yrsSesYukle(ad).then((buf) => {
    try {
      const ctx = audio.ctx, src = ctx.createBufferSource(), g = ctx.createGain();
      g.gain.value = ses; src.buffer = buf; src.connect(g);
      g.connect(typeof audio._cikis === "function" ? audio._cikis() : ctx.destination); src.start();
      return src;
    } catch (_) {}
  }).catch(() => {});
}
function yrsMotorBaslat() {
  yrsMotorDur();
  yrsSesYukle("yrsMotor").then((buf) => {
    if (!yrs.d || yrs.d.bitti) return;
    try {
      const ctx = audio.ctx, src = ctx.createBufferSource(), g = ctx.createGain();
      src.buffer = buf; src.loop = true; g.gain.value = 0.16; src.connect(g);
      g.connect(typeof audio._cikis === "function" ? audio._cikis() : ctx.destination); src.start();
      yrs.motor = { src, g };
    } catch (_) {}
  }).catch(() => {});
}
function yrsMotorDur() {
  if (yrs.motor) { try { yrs.motor.src.stop(); } catch (_) {} yrs.motor = null; }
}

// ---- Pist yolu ----
function yrsYolHazirla(ham) {
  const w = ham.w || YRS_W, h = ham.h || YRS_H; // dünya boyu: görünen alandan büyükse kamera oyuncuyu izler
  let p = ham.yol.map(([x, y, g]) => [x * w / 100, y * h / 100, (g || ham.genislik) / 100 * h / 2]); // [x, y, yarı genişlik]
  // eşit aralıklı n noktaya yeniden örnekle
  const uz = [0];
  for (let i = 1; i <= p.length; i++) { const a = p[i - 1], b = p[i % p.length]; uz.push(uz[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  const L = uz[p.length], n = ham.w ? Math.round(L / YRS_ADIM) : 320, yeni = [];
  for (let k = 0, j = 0; k < n; k++) {
    const s = k / n * L;
    while (uz[j + 1] < s) j++;
    const a = p[j], b = p[(j + 1) % p.length], f = (s - uz[j]) / Math.max(1e-6, uz[j + 1] - uz[j]);
    yeni.push(a.map((v, i) => v + (b[i] - v) * f));
  }
  p = yeni;
  if (!ham.w) { // eski pistler: başlangıç alttaki damalı çizgidir (alt düzlüğün ortası); yeni pistlerin yolu çizgiden başlar
    let bas = 0, enIyi = 1e9;
    p.forEach(([x, y], i) => { if (y > h * 0.6) { const d = Math.abs(x - w / 2); if (d < enIyi) { enIyi = d; bas = i; } } });
    p = p.slice(bas).concat(p.slice(0, bas));
    if (p[6][0] < p[0][0]) p = [p[0]].concat(p.slice(1).reverse()); // alt düzlükte sağa doğru gidilir
  }
  const yon = p.map((a, i) => { const b = p[(i + 1) % n], c = p[(i - 1 + n) % n]; return Math.atan2(b[1] - c[1], b[0] - c[0]); });
  return { p, yon, L, n, w, h, yg: ham.genislik / 100 * h / 2 };
}
function yrsNokta(yol, i, yan = 0) {
  const k = ((Math.round(i) % yol.n) + yol.n) % yol.n, [x, y] = yol.p[k], a = yol.yon[k];
  return [x - Math.sin(a) * yan, y + Math.cos(a) * yan, a];
}
function yrsYarim(yol, i) { return yol.p[((Math.round(i) % yol.n) + yol.n) % yol.n][2]; } // o noktada yolun yarı genişliği

// ---- Ekran ----
function yrsEkranAc() {
  let el = document.getElementById("yrs-ekran");
  if (!el) {
    el = document.createElement("div");
    el.id = "yrs-ekran"; el.className = "kol-album yrs-ekran";
    document.body.appendChild(el);
  }
  YRS_PISTLER.forEach((p) => yrsResim(yrsPistKucuk(p)));
  ["kupa", "madalya-gumus", "madalya-bronz", "bayrak", "jeton", "tatil-hayalet"].forEach(yrsResim);
  if (!yrs.pistVeri) {
    fetch("gorsel/yaris/pistler.json").then((r) => r.json()).then((j) => { yrs.pistVeri = j; }).catch(() => {});
  }
  yrsSecimYaz();
  el.classList.add("acik");
}
function yrsEkranKapat() {
  yrsUcusBitir();
  yrsYarisBitir(true);
  const el = document.getElementById("yrs-ekran");
  if (el) { el.classList.remove("acik"); el.innerHTML = ""; }
  if (typeof refreshMenu === "function") try { refreshMenu(); } catch (_) {}
}
function yrsSecimYaz() {
  const el = document.getElementById("yrs-ekran");
  if (!el) return;
  const k = yrsKayit();
  let h = `<div class="kol-album-kutu yrs-kutu"><div class="kol-album-ust"><h2>🏁 ${escapeHtml(t("Yarış"))}</h2>` +
    `<button class="kol-kapat" onclick="yrsEkranKapat()" aria-label="${escapeHtml(t("Kapat"))}">✕</button></div>` +
    `<div class="yrs-kupalar"><img class="yrs-kupa-simge" src="gorsel/yaris/kupa.webp" alt=""><b>${k.kupa}</b> ${escapeHtml(t("Kupalar"))}</div><div class="yrs-pistler">`;
  YRS_PISTLER.forEach((p, i) => {
    const acik = i < k.acik;
    h += `<div class="yrs-pist${acik ? "" : " kilitli"}" style="animation-delay:${-i * 0.6}s">` +
      `<div class="yrs-pist-resim" style="background-image:url('gorsel/yaris/${yrsPistKucuk(p)}.webp')">${acik ? "" : '<span class="yrs-kilit">🔒</span>'}</div>` +
      `<div class="yrs-pist-ad">${p.simge} ${escapeHtml(t(p.baslik))}</div>` +
      `<div class="yrs-pist-sehir">📍 <bdi>${escapeHtml(yrsSehir(p))}</bdi></div>` +
      `<div class="yrs-pist-en">⏱️ ${escapeHtml(t("En iyi süre"))}: <b>${yrsSure(k.en[yrsPistAd(p)])}</b></div>` +
      (acik ? `<button class="btn yrs-basla" onclick="yrsUcusBaslat(${i})">🏁 ${escapeHtml(t("Yarış!"))}</button>`
        : `<div class="yrs-kilit-yazi">${escapeHtml(t("Kilitli: önceki pistte birinci ol"))}</div>`) + `</div>`;
  });
  h += `</div><p class="cnv-para">💰 ${(save.para || 0).toLocaleString("tr-TR")} · 💎 ${(save.elmas || 0).toLocaleString("tr-TR")}</p></div>`;
  el.innerHTML = h;
}

// ---- Tatil arası: yarış şehrine uçuş (ARY2) ----
function yrsSehir(p) {
  const u = typeof ulkeKodla === "function" ? ulkeKodla(p.ulke) : null;
  return t(p.sehir) + (u ? ", " + u.ad : "");
}
function yrsUcusBitir() {
  const u = yrs.ucus;
  yrs.ucus = null; // turUcusBaslat'ın çizimi bir sonraki karede durur
  if (!u) return;
  clearInterval(u.sayac);
  if (u.ses) u.ses.then((src) => { try { src && src.stop(); } catch (_) {} });
}
function yrsUcusBaslat(pi) {
  const el = document.getElementById("yrs-ekran"), p = YRS_PISTLER[pi];
  if (!el || !p) return;
  yrsUcusBitir();
  // Oyuncunun Dünya Turu'nda bulunduğu ülke (tur hiç oynanmadıysa Türkiye)
  let evi = null;
  try { evi = ulkeSirada(turKaydi().acik); } catch (_) {}
  const nereden = evi && { kod: evi.kod, ad: evi.ad, bayraksiz: true };
  const nereye = { kod: "yrs-" + p.ad, ad: t(p.sehir), varisResim: yrsResim("bayrak") };
  if (!nereden || typeof turUcusHazir !== "function" || !turUcusHazir(nereden, nereye)) return yrsYarisBaslat(pi); // harita inmediyse beklemeden yarış
  yrsResim("pist-" + yrsPistAd(p)); (p.sus || []).forEach((z) => yrsResim(z.r)); yrsResim("kart-" + p.ad); YRS_RENK.forEach((r) => yrsResim("araba-" + r)); // uçarken pist yüklenir
  const u = yrs.ucus = { pi, sayac: 0, indi: false, ses: null };
  el.innerHTML = `<div class="yrs-ucus"><div class="yrs-ucus-ust"><h2>🏖️ ${escapeHtml(t("Tatil arası!"))}</h2>` +
    `<p aria-live="polite">${escapeHtml(t("{sehir} yarış pistine uçuyoruz!", { sehir: t(p.sehir) }))}</p>` +
    `<button class="kol-kapat" onclick="yrsSecimeDon()" aria-label="${escapeHtml(t("Kapat"))}">✕</button></div>` +
    `<div class="yrs-ucus-harita"><canvas class="tur-ucus-tuval" aria-hidden="true"></canvas>` +
    `<img class="yrs-tatil-hayalet" src="gorsel/yaris/tatil-hayalet.webp" alt="">` +
    `<div class="yrs-kartpostal" hidden><img src="gorsel/yaris/kart-${p.ad}.webp" alt=""><b>📍 <bdi>${escapeHtml(yrsSehir(p))}</bdi></b></div>` +
    `<button class="btn yrs-ucus-dugme">${escapeHtml(t("Atla"))} ⏭</button></div></div>`;
  const dugme = el.querySelector(".yrs-ucus-dugme");
  const basla = () => { if (yrs.ucus !== u) return; yrsUcusBitir(); yrsYarisBaslat(pi); };
  dugme.addEventListener("click", basla);
  u.ses = yrsSes("yrsUcak", 0.6);
  turUcusBaslat(el, nereden, nereye, () => yrs.ucus === u && el.classList.contains("acik"), () => {
    if (yrs.ucus !== u) return;
    u.indi = true;
    el.querySelector(".yrs-kartpostal").hidden = false;
    el.querySelector(".yrs-ucus-ust p").textContent = t("{sehir} pistine hoş geldin!", { sehir: t(p.sehir) });
    let k = YRS_INIS_SN;
    const yaz = () => { dugme.textContent = `🏁 ${t("Yarış!")} (${k})`; };
    dugme.classList.add("yrs-basla"); yaz();
    u.sayac = setInterval(() => { if (--k <= 0) basla(); else yaz(); }, 1000);
  });
}

// ---- Yarış ----
function yrsYarisBaslat(pi, tekrar = 0) {
  const el = document.getElementById("yrs-ekran");
  if (!el) return;
  yrsUcusBitir();
  if (!yrs.pistVeri) { // pist verisi gelmediyse kısa bekle
    if (tekrar > 40) return;
    fetch("gorsel/yaris/pistler.json").then((r) => r.json()).then((j) => { yrs.pistVeri = j; }).catch(() => {});
    return setTimeout(() => yrsYarisBaslat(pi, tekrar + 1), 150);
  }
  const pist = YRS_PISTLER[pi], yol = yrsYolHazirla(yrs.pistVeri[yrsPistAd(pist)]);
  el.innerHTML = `<div class="yrs-yaris"><canvas id="yrs-cv" width="${YRS_W}" height="${YRS_H}"></canvas>` +
    `<div class="yrs-hud"><span id="yrs-tur"></span><span id="yrs-sira"></span><span id="yrs-zaman"></span><span id="yrs-jeton"></span></div>` +
    `<button class="kol-kapat yrs-cik" onclick="yrsSecimeDon()" aria-label="${escapeHtml(t("Kapat"))}">✕</button>` +
    `<button class="yrs-yon yrs-sol" aria-label="◀">◀</button><button class="yrs-yon yrs-sag" aria-label="▶">▶</button>` +
    `<div id="yrs-sonuc" class="yrs-sonuc"></div></div>`;
  const baglaYon = (sec, ad) => {
    const b = el.querySelector(sec);
    const bas = (e) => { e.preventDefault(); yrs.tus[ad] = true; b.classList.add("basili"); };
    const birak = (e) => { if (e) e.preventDefault(); yrs.tus[ad] = false; b.classList.remove("basili"); };
    b.addEventListener("pointerdown", bas); b.addEventListener("pointerup", birak);
    b.addEventListener("pointerleave", birak); b.addEventListener("pointercancel", birak);
  };
  baglaYon(".yrs-sol", "sol"); baglaYon(".yrs-sag", "sag");
  const cv = el.querySelector("#yrs-cv");
  const cvBas = (e) => { const r = cv.getBoundingClientRect(); const sol = e.clientX < r.left + r.width / 2; yrs.tus.sol = sol; yrs.tus.sag = !sol; };
  const cvBirak = () => { yrs.tus.sol = yrs.tus.sag = false; };
  cv.addEventListener("pointerdown", cvBas); cv.addEventListener("pointerup", cvBirak); cv.addEventListener("pointerleave", cvBirak);

  const sec = save.selectedChar || "kinkin";
  const digerleri = Object.keys(typeof CHARACTERS === "object" ? CHARACTERS : {}).filter((c) => c !== sec);
  const surucuResim = (c) => { try { const im = new Image(); im.src = charIconUrl(c); return im; } catch (_) { return null; } };
  const arabalar = [0, 1, 2, 3].map((j) => {
    const idx = yol.n - 6 - Math.floor(j / 2) * 9, yan = (j % 2 ? 1 : -1) * yol.yg * 0.42;
    const [x, y, a] = yrsNokta(yol, idx, yan);
    return { j, oyuncu: j === 0, x, y, a, v: 0, idx, tur: 0, yan, renk: YRS_RENK[j],
      surucu: surucuResim(j === 0 ? sec : digerleri[(j - 1) % Math.max(1, digerleri.length)]),
      hizCarpan: j === 0 ? 1 : pist.zorluk * [1, 0.97, 0.94][j - 1], turbo: 0, kayma: 0, bitis: 0, faz: j * 1.7, egzoz: 0, iz: 0 };
  });
  YRS_RENK.forEach((r) => yrsResim("araba-" + r)); ["turbo", "balcik", "hayalet-kova", "jeton", "bayrak"].forEach(yrsResim);
  ["yrsBip", "yrsBasla", "yrsTurbo", "yrsBalcik", "yrsJeton", "yrsBitis", "yrsKikir", "yrsMotor"].forEach((s) => yrsSesYukle(s).catch(() => {}));
  const turbolar = (pist.turbo || [0.2, 0.5, 0.77]).map((f, i) => ({ idx: Math.round(f * yol.n), yan: (i % 3 - 1) * yol.yg * 0.3 }));
  (pist.sus || []).forEach((z) => yrsResim(z.r));
  yrs.d = { pi, pist, yol, arabalar, turbolar, jetonlar: [], balciklar: [], hayaletler: [], parcacik: [], izler: [], konfeti: [],
    t: 0, geri: 3, sonGeri: 3, zaman: 0, jeton: 0, hayaletSaat: 4.5, sarsinti: 0, bitti: false, sonuc: null };
  yrsJetonDiz();
  yrs.tus.sol = yrs.tus.sag = false;
  yrsSes("yrsBip", 0.7);
  cancelAnimationFrame(yrs.raf);
  let onceki = performance.now();
  const kare = (an) => {
    if (!yrs.d) return;
    const dt = Math.max(0, Math.min(0.05, (an - onceki) / 1000)); onceki = Math.max(onceki, an);
    yrsGuncelle(dt); yrsCiz();
    yrs.raf = requestAnimationFrame(kare);
  };
  yrs.raf = requestAnimationFrame(kare);
}
function yrsJetonDiz() {
  const d = yrs.d;
  d.jetonlar = [];
  (d.pist.jeton || [0.32, 0.62, 0.9]).forEach((f, g) => {
    for (let k = 0; k < 4; k++) d.jetonlar.push({ idx: (Math.round(f * d.yol.n) + k * 7) % d.yol.n, yan: (g % 2 ? 0.45 : -0.45) * d.yol.yg * (1 - k * 0.25), alindi: 0 });
  });
}
function yrsSecimeDon() { yrsUcusBitir(); yrsYarisBitir(true); yrsSecimYaz(); }
function yrsYarisBitir(iptal) {
  cancelAnimationFrame(yrs.raf); yrsMotorDur();
  if (iptal) yrs.d = null;
}
function yrsKlavye(e, bas) {
  if (!yrs.d) return;
  const k = e.key;
  if (k === "ArrowLeft" || k === "a" || k === "A") { yrs.tus.sol = bas; e.preventDefault(); }
  else if (k === "ArrowRight" || k === "d" || k === "D") { yrs.tus.sag = bas; e.preventDefault(); }
}
window.addEventListener("keydown", (e) => yrsKlavye(e, true));
window.addEventListener("keyup", (e) => yrsKlavye(e, false));

function yrsAciFark(a, b) { let f = a - b; while (f > Math.PI) f -= 2 * Math.PI; while (f < -Math.PI) f += 2 * Math.PI; return f; }
function yrsIlerleme(c) { return c.tur * yrs.d.yol.n + c.idx; }

function yrsGuncelle(dt) {
  const d = yrs.d, yol = d.yol, tur = yrsTurSayi(d.pist);
  if (!d.yuklendi) { // pist ve araba resimleri inmeden geri sayım başlamaz (en çok 10 sn bekler)
    d.bekle = (d.bekle || 0) + dt;
    d.yuklendi = d.bekle > 10 || (yrsHazir(yrsResim("pist-" + yrsPistAd(d.pist))) && YRS_RENK.every((r) => yrsHazir(yrsResim("araba-" + r))));
    if (!d.yuklendi) return;
  }
  d.t += dt;
  if (d.geri > -1) { // 3-2-1, sonra "Başla!" yazısı söner
    const once = d.geri; d.geri -= dt;
    const s = Math.ceil(d.geri);
    if (s !== d.sonGeri && s >= 1 && s <= 3) { d.sonGeri = s; yrsSes("yrsBip", 0.7); }
    if (once > 0 && d.geri <= 0) { yrsSes("yrsBasla", 0.85); yrsMotorBaslat(); d.basladi = d.t; }
  }
  if (d.geri <= 0 && !d.bitti) d.zaman += dt;
  const yarisiyor = d.geri <= 0;
  const oyuncu = d.arabalar[0];

  d.arabalar.forEach((c) => {
    // en yakın yol noktası (pencere içinde arar)
    let enI = c.idx, enD = 1e9;
    for (let k = -12; k <= 30; k++) {
      const i = c.idx + k, [x, y] = yrsNokta(yol, i), dd = (x - c.x) ** 2 + (y - c.y) ** 2;
      if (dd < enD) { enD = dd; enI = i; }
    }
    if (enI >= yol.n) { enI -= yol.n; c.tur++; if (c.oyuncu && !d.bitti) yrsTurGecti(c); }
    else if (enI < 0) { enI += yol.n; c.tur--; }
    c.idx = enI;
    const uzak = Math.sqrt(enD), yarim = yrsYarim(yol, c.idx), disarida = uzak > yarim * 0.92;
    // PST1: kıvrımlı pistte yoldan çok uzaklaşan (ya da çimden kestirme deneyen) araba biraz sonra yola geri konur
    c.kayip = yarisiyor && uzak > yarim * 1.8 ? (c.kayip || 0) + dt : 0;
    if (c.kayip > 0.9) {
      const [x, y, a] = yrsNokta(yol, c.idx); c.x = x; c.y = y; c.a = a; c.v = 60; c.kayip = 0; c.kayma = 0; c.parla = 1.2;
      if (c.oyuncu) yrsSes("yrsKikir", 0.6);
    }
    if (c.parla > 0) c.parla -= dt;
    if (c.tur > tur && !c.bitis) c.bitis = d.zaman || 0.001;

    let direksiyon = 0;
    const [, , yolAci] = yrsNokta(yol, c.idx);
    if (c.oyuncu && !yrs.otoSurus && !c.bitis) {
      direksiyon = (yrs.tus.sag ? 1 : 0) - (yrs.tus.sol ? 1 : 0);
      if (!direksiyon && yarisiyor) c.a += yrsAciFark(yolAci, c.a) * Math.min(1, 0.9 * dt); // çocuk için hafif yardım
    } else {
      const ileri = c.idx + 9, kay = c.oyuncu ? 0 : Math.sin(d.t * 0.35 + c.faz) * 0.35 * yrsYarim(yol, ileri);
      const [hx, hy] = yrsNokta(yol, ileri, c.yan * 0.2 + kay);
      direksiyon = Math.max(-1, Math.min(1, yrsAciFark(Math.atan2(hy - c.y, hx - c.x), c.a) * 2.2));
    }
    let hedefV = 0;
    if (yarisiyor) {
      hedefV = YRS_HIZ * c.hizCarpan * (disarida ? 0.45 : 1) * (c.turbo > 0 ? 1.6 : 1);
      if (!c.oyuncu && !c.bitis) { // lastik bant: çok önde ya da geride kalmasın
        const fark = (yrsIlerleme(c) - yrsIlerleme(oyuncu)) / 320; // yol noktası farkı: her pistte aynı uzaklık
        hedefV *= fark > 0.35 ? 0.88 : fark < -0.25 ? 1.08 : 1;
      }
      if (c.bitis) hedefV *= 0.55;
    }
    if (c.kayma > 0) { c.kayma -= dt; hedefV *= 0.45; c.a += Math.sin(c.kayma * 14) * 5 * dt; }
    if (c.turbo > 0) c.turbo -= dt;
    c.v += (hedefV - c.v) * Math.min(1, (hedefV > c.v ? 1.6 : 3) * dt);
    c.a += direksiyon * 2.7 * Math.min(1, c.v / 110) * dt;
    c.x += Math.cos(c.a) * c.v * dt; c.y += Math.sin(c.a) * c.v * dt;
    c.x = Math.max(20, Math.min(yol.w - 20, c.x)); c.y = Math.max(20, Math.min(yol.h - 20, c.y));
    c.dir = direksiyon;

    // turbo okları ve balçık
    d.turbolar.forEach((tb) => {
      const [x, y] = yrsNokta(yol, tb.idx, tb.yan);
      if (Math.hypot(x - c.x, y - c.y) < 38 && c.turbo < 1.2) { c.turbo = 1.5; if (c.oyuncu) { yrsSes("yrsTurbo", 0.8); d.sarsinti = 0.15; } }
    });
    d.balciklar.forEach((b) => {
      if (b.omur > 0 && b.buyu > 0.6 && Math.hypot(b.x - c.x, b.y - c.y) < 34 && c.kayma <= 0) {
        c.kayma = 1.1; if (c.oyuncu) { yrsSes("yrsBalcik", 0.85); d.sarsinti = 0.4; }
      }
    });
    // efektler: egzoz, toz, kayma izi, turbo alevi
    const arkaX = c.x - Math.cos(c.a) * 24, arkaY = c.y - Math.sin(c.a) * 24;
    c.egzoz -= dt;
    if (yarisiyor && c.egzoz <= 0) {
      c.egzoz = c.turbo > 0 ? 0.03 : 0.09;
      d.parcacik.push({ x: arkaX, y: arkaY, vx: -Math.cos(c.a) * 30 + (Math.random() - 0.5) * 20, vy: -Math.sin(c.a) * 30 + (Math.random() - 0.5) * 20,
        r: c.turbo > 0 ? 7 : 4, omur: c.turbo > 0 ? 0.35 : 0.7, top: c.turbo > 0 ? 0.35 : 0.7, tur: c.turbo > 0 ? "alev" : "duman" });
    }
    if ((disarida || c.kayma > 0) && c.v > 60 && Math.random() < 0.6) {
      d.parcacik.push({ x: arkaX + (Math.random() - 0.5) * 16, y: arkaY + (Math.random() - 0.5) * 16, vx: (Math.random() - 0.5) * 40, vy: (Math.random() - 0.5) * 40,
        r: 6 + Math.random() * 6, omur: 0.8, top: 0.8, tur: "toz" });
    }
    c.iz -= dt;
    if ((Math.abs(c.dir) > 0.6 && c.v > 180 || c.kayma > 0) && c.iz <= 0) {
      c.iz = 0.03;
      [-1, 1].forEach((s) => d.izler.push({ x: arkaX - Math.sin(c.a) * 11 * s, y: arkaY + Math.cos(c.a) * 11 * s, a: c.a, omur: 3.5, j: c.j * 2 + (s > 0 ? 1 : 0) }));
    }
  });
  // arabalar birbirini iter
  const A = d.arabalar;
  for (let i = 0; i < A.length; i++) for (let j = i + 1; j < A.length; j++) {
    const dx = A[j].x - A[i].x, dy = A[j].y - A[i].y, m = Math.hypot(dx, dy);
    if (m > 0 && m < 40) { const f = (40 - m) / 2; A[i].x -= dx / m * f; A[i].y -= dy / m * f; A[j].x += dx / m * f; A[j].y += dy / m * f; }
  }
  // jetonlar (oyuncu toplar)
  d.jetonlar.forEach((jt) => {
    if (jt.alindi) return;
    const [x, y] = yrsNokta(yol, jt.idx, jt.yan);
    if (Math.hypot(x - oyuncu.x, y - oyuncu.y) < 32) {
      jt.alindi = d.t; d.jeton++; yrsSes("yrsJeton", 0.6);
      for (let k = 0; k < 8; k++) d.parcacik.push({ x, y, vx: Math.cos(k) * 90, vy: Math.sin(k) * 90, r: 3, omur: 0.5, top: 0.5, tur: "kivilcim" });
    }
  });
  // şakacı hayaletler: oyuncunun önüne uçup balçık döker
  if (yarisiyor && !d.bitti) {
    d.hayaletSaat -= dt;
    if (d.hayaletSaat <= 0 && d.balciklar.filter((b) => b.omur > 0).length < 3) {
      d.hayaletSaat = 5 + Math.random() * 3.5;
      const idx = oyuncu.idx + 40 + Math.floor(Math.random() * 15), yan = (Math.random() - 0.5) * yol.yg * 0.9;
      const [hx, hy, ha] = yrsNokta(yol, idx, yan), dis = Math.random() < 0.5 ? 1 : -1;
      d.hayaletler.push({ hx, hy, bx: hx - Math.sin(ha) * (yol.yg + 120) * dis, by: hy + Math.cos(ha) * (yol.yg + 120) * dis, t: 0, dokuldu: false });
      yrsSes("yrsKikir", 0.75);
    }
  }
  d.hayaletler.forEach((h) => {
    h.t += dt;
    if (h.t > 1.2 && !h.dokuldu) { h.dokuldu = true; d.balciklar.push({ x: h.hx, y: h.hy, omur: 9, buyu: 0, faz: Math.random() * 6 }); }
  });
  d.hayaletler = d.hayaletler.filter((h) => h.t < 2.6);
  d.balciklar.forEach((b) => { b.omur -= dt; b.buyu = Math.min(1, b.buyu + dt * 2.5); });
  d.balciklar = d.balciklar.filter((b) => b.omur > -0.6);
  d.parcacik.forEach((p) => { p.omur -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.96; p.vy *= 0.96; });
  d.parcacik = d.parcacik.filter((p) => p.omur > 0);
  d.izler.forEach((z) => { z.omur -= dt; });
  d.izler = d.izler.filter((z) => z.omur > 0).slice(-900);
  d.konfeti.forEach((k) => { k.y += k.vy * dt; k.x += Math.sin(d.t * 2 + k.f) * 40 * dt; k.r += k.vr * dt; });
  d.konfeti = d.konfeti.filter((k) => k.y < YRS_H + 30);
  if (d.sarsinti > 0) d.sarsinti -= dt;
  // motor sesi hıza göre
  if (yrs.motor) { try { yrs.motor.src.playbackRate.value = 0.75 + oyuncu.v / YRS_HIZ * 0.7; } catch (_) {} }
  // HUD
  const sira = yrsSira();
  const tEl = document.getElementById("yrs-tur");
  if (tEl) {
    tEl.textContent = `🏁 ${t("Tur")} ${Math.max(1, Math.min(tur, oyuncu.tur))}/${tur}`;
    document.getElementById("yrs-sira").textContent = `🏆 ${t("Sıra")} ${sira.indexOf(oyuncu) + 1}/4`;
    document.getElementById("yrs-zaman").textContent = "⏱️ " + yrsSure(d.zaman * 1000);
    document.getElementById("yrs-jeton").textContent = "🪙 " + d.jeton;
  }
  if (!d.bitti && oyuncu.bitis) yrsSonuc();
}
function yrsSira() {
  return yrs.d.arabalar.slice().sort((a, b) => (a.bitis && b.bitis ? a.bitis - b.bitis : a.bitis ? -1 : b.bitis ? 1 : yrsIlerleme(b) - yrsIlerleme(a)));
}
function yrsTurGecti(c) {
  const d = yrs.d;
  if (c.tur >= 2 && c.tur <= yrsTurSayi(d.pist)) { yrsSes("yrsJeton", 0.4); d.turYazi = { t: d.t, n: c.tur }; yrsJetonDiz(); }
}
function yrsSonuc() {
  const d = yrs.d, k = yrsKayit();
  d.bitti = true; yrsMotorDur();
  const sira = yrsSira().indexOf(d.arabalar[0]), sure = Math.round(d.zaman * 1000);
  const odul = YRS_ODUL[sira], jetonPara = d.jeton * YRS_JETON_DEGER;
  const rekor = !k.en[yrsPistAd(d.pist)] || sure < k.en[yrsPistAd(d.pist)];
  if (rekor) k.en[yrsPistAd(d.pist)] = sure;
  let yeniPist = false;
  if (sira === 0) { k.kupa++; if (k.acik < YRS_PISTLER.length && d.pi + 1 >= k.acik) { k.acik = d.pi + 2; yeniPist = true; } }
  save.para = (save.para || 0) + odul.para + jetonPara;
  save.elmas = (save.elmas || 0) + odul.elmas;
  if (typeof persistSave === "function") persistSave();
  d.sonuc = { sira, sure, odul, jetonPara, rekor, yeniPist };
  yrsSes("yrsBitis", 0.9);
  for (let i = 0; i < (sira === 0 ? 160 : 60); i++) {
    d.konfeti.push({ x: Math.random() * YRS_W, y: -Math.random() * 500, vy: 120 + Math.random() * 160, r: Math.random() * 6, vr: (Math.random() - 0.5) * 10,
      f: Math.random() * 6, renk: ["#ff5a5a", "#ffd23f", "#4cc9f0", "#7bd389", "#c77dff", "#ff9f1c"][i % 6] });
  }
  const resim = ["kupa", "madalya-gumus", "madalya-bronz", "bayrak"][sira];
  const baslik = [t("Birinci!"), t("İkinci"), t("Üçüncü"), t("Dördüncü")][sira];
  const el = document.getElementById("yrs-sonuc");
  if (!el) return;
  let h = `<div class="yrs-sonuc-kutu"><img class="yrs-sonuc-resim s${sira}" src="gorsel/yaris/${resim}.webp" alt="">` +
    `<h3>${escapeHtml(baslik)}</h3><p>⏱️ ${escapeHtml(t("Süre"))}: <b>${yrsSure(sure)}</b>${rekor ? ` <span class="yrs-rekor">${escapeHtml(t("Yeni rekor!"))}</span>` : ""}</p>` +
    `<p class="yrs-odul">+${(odul.para + jetonPara).toLocaleString("tr-TR")} 💰${odul.elmas ? ` · +${odul.elmas} 💎` : ""}` +
    (d.jeton ? ` <small>(🪙 ${d.jeton} × ${YRS_JETON_DEGER})</small>` : "") + `</p>` +
    (yeniPist ? `<p class="yrs-yeni-pist">🔓 ${escapeHtml(t("Yeni pist açıldı!"))}</p>` : "") +
    `<div class="yrs-sonuc-dugme"><button class="btn yrs-basla" onclick="yrsYarisBaslat(${d.pi})">🔁 ${escapeHtml(t("Tekrar yarış"))}</button>` +
    `<button class="btn" onclick="yrsSecimeDon()">🏁 ${escapeHtml(t("Pistler"))}</button></div></div>`;
  el.innerHTML = h; el.classList.add("acik");
  if (el.parentElement) el.parentElement.classList.add("bitti"); // TTR1: yön düğmeleri sonuç kutusunun altında kalmasın
}

// ---- Çizim (ChatGPT görselleri kodla oynatılır) ----
// Kamera: oyuncunun biraz önüne bakar, yumuşak kayar, dünyanın dışını göstermez (eski tek ekranlık pistlerde hep 0,0)
function yrsKamera(d) {
  const { w, h } = d.yol, c = d.arabalar[0], k = d.kam || (d.kam = { gx: null });
  if (w <= YRS_W && h <= YRS_H) { k.x = k.y = 0; return k; }
  const hx = Math.max(0, Math.min(w - YRS_W, c.x + Math.cos(c.a) * 130 - YRS_W / 2)), hy = Math.max(0, Math.min(h - YRS_H, c.y + Math.sin(c.a) * 90 - YRS_H / 2));
  if (k.gx === null) { k.gx = hx; k.gy = hy; k.t = d.t; }
  const e = 1 - Math.exp(-3.2 * Math.max(0, d.t - k.t)); k.t = d.t;
  k.gx += (hx - k.gx) * e; k.gy += (hy - k.gy) * e; k.x = Math.round(k.gx); k.y = Math.round(k.gy);
  return k;
}
// Hareketli süsler: don (döner), yuz (gölde tur atar), zipla (iki nokta arasında sıçrar), sevin (yerinde zıplar), suz (gökte süzülür; hiz geçiş hızı, kanat çırpma hızı), dur (sabit gövde)
function yrsSusCiz(ctx, d, gor, ust) {
  const zt = d.t;
  (d.pist.sus || []).forEach((z, i) => {
    if ((z.h === "suz") !== ust) return;
    const im = yrsResim(z.r); if (!yrsHazir(im)) return;
    let x = z.x, y = z.y, a = 0, sx = 1, sy = 1;
    if (z.h === "don") a = zt * 0.9;
    else if (z.h === "yuz") { const f = zt * 0.35 + (z.faz || 0); x += Math.cos(f) * z.rx; y += Math.sin(f) * z.ry; sx = Math.sin(f) > 0 ? -1 : 1; a = Math.sin(zt * 3 + i) * 0.06; }
    else if (z.h === "zipla") {
      const T = 9, f = (zt + (z.faz || 0)) % T / T, git = f < 0.5, u = git ? f * 2 : 2 - f * 2, b = Math.abs(Math.sin(u * Math.PI * 4));
      x += (z.x2 - z.x) * u; y += (z.y2 - z.y) * u - b * 16; sx = (z.x2 > z.x) === git ? 1 : -1; a = (0.5 - b) * 0.18 * sx;
    } else if (z.h === "sevin") { const b = Math.abs(Math.sin(zt * 5 + i * 1.7)); y -= b * 9; sy = 0.96 + b * 0.07; }
    else if (z.h === "suz") { const f = (zt * (z.hiz || 0.016) + (z.faz || 0)) % 1; x = -200 + (d.yol.w + 400) * f; y += Math.sin(zt * 0.7 + i) * 22; a = Math.sin(zt * 0.9) * 0.05; if (z.kanat) sy = 0.88 + Math.sin(zt * z.kanat + i) * 0.14; }
    if (!gor(x, y, z.b)) return;
    const en = z.b, boy = z.b * im.naturalHeight / im.naturalWidth;
    ctx.save();
    if (ust) { const o = d.arabalar[0], uz = Math.hypot(o.x - x, o.y - y); ctx.globalAlpha = Math.max(0.3, Math.min(1, (uz - 60) / 160)); } // balon oyuncunun arabasını örtmez
    ctx.translate(x, y); ctx.rotate(a); ctx.scale(sx, sy); ctx.drawImage(im, -en / 2, -boy / 2, en, boy); ctx.restore();
  });
}
// Küçük harita: pistin küçük görseli bir kez hazırlanır, üstünde arabaların yeri
function yrsKucukHarita(ctx, d) {
  if (d.yol.w <= YRS_W) return;
  const im = yrsResim(yrsPistKucuk(d.pist)), en = 210, boy = Math.round(en * d.yol.h / d.yol.w), x0 = (YRS_W - en) / 2, y0 = YRS_H - boy - 10; // yön düğmelerinin arası boştur
  if (!d.harita) {
    if (!yrsHazir(im)) return;
    const cv = d.harita = document.createElement("canvas"); cv.width = en; cv.height = boy;
    const c = cv.getContext("2d"); c.beginPath(); c.roundRect(0, 0, en, boy, 16); c.clip(); c.imageSmoothingQuality = "high"; c.drawImage(im, 0, 0, en, boy);
  }
  ctx.fillStyle = "rgba(30,12,60,0.85)"; ctx.beginPath(); ctx.roundRect(x0 - 6, y0 - 6, en + 12, boy + 12, 20); ctx.fill(); // yazı kutularının mor zemini
  ctx.drawImage(d.harita, x0, y0);
  d.arabalar.slice().reverse().forEach((c) => {
    const r = yrsResim("araba-" + c.renk), o = c.oyuncu ? 1.7 + Math.sin(d.t * 6) * 0.2 : 1.1; // oyuncununki büyük ve nabız gibi atar
    if (!yrsHazir(r)) return;
    ctx.save(); ctx.translate(x0 + c.x / d.yol.w * en, y0 + c.y / d.yol.h * boy); ctx.rotate(c.a + Math.PI / 2); ctx.scale(o, o); ctx.drawImage(r, -7, -10, 14, 20); ctx.restore();
  });
}
function yrsCiz() {
  const d = yrs.d, cv = document.getElementById("yrs-cv");
  if (!d || !cv) return;
  const ctx = cv.getContext("2d"), yol = d.yol, zt = d.t;
  ctx.save();
  if (d.sarsinti > 0) ctx.translate((Math.random() - 0.5) * 12 * d.sarsinti, (Math.random() - 0.5) * 12 * d.sarsinti);
  const zemin = yrsResim("pist-" + yrsPistAd(d.pist)), kam = yrsKamera(d);
  if (yrsHazir(zemin)) { // görsel dünya boyundadır: tam piksele oturan, ölçeksiz basım
    if (yol.w === YRS_W) ctx.drawImage(zemin, 0, 0, YRS_W, YRS_H); else ctx.drawImage(zemin, kam.x, kam.y, YRS_W, YRS_H, 0, 0, YRS_W, YRS_H);
  } else { ctx.fillStyle = "#3d7a3a"; ctx.fillRect(0, 0, YRS_W, YRS_H); }
  ctx.save(); ctx.translate(-kam.x, -kam.y); // buradan sonrası dünya konumuyla çizilir
  const gor = (x, y, pay = 70) => x > kam.x - pay && x < kam.x + YRS_W + pay && y > kam.y - pay && y < kam.y + YRS_H + pay;
  yrsSusCiz(ctx, d, gor, false);
  // kayma izleri
  d.izler.forEach((z) => { if (!gor(z.x, z.y)) return; ctx.fillStyle = `rgba(40,30,30,${Math.min(0.35, z.omur * 0.12)})`; ctx.beginPath(); ctx.arc(z.x, z.y, 3.2, 0, 7); ctx.fill(); });
  // turbo okları (nabız gibi parlar)
  const tbR = yrsResim("turbo");
  d.turbolar.forEach((tb, i) => {
    const [x, y, a] = yrsNokta(yol, tb.idx, tb.yan), s = 1 + Math.sin(zt * 6 + i) * 0.08;
    if (!gor(x, y)) return;
    ctx.save(); ctx.translate(x, y); ctx.rotate(a + Math.PI / 2); ctx.scale(s, s);
    ctx.shadowColor = "rgba(255,170,40,0.9)"; ctx.shadowBlur = 18 + Math.sin(zt * 6 + i) * 8;
    if (yrsHazir(tbR)) ctx.drawImage(tbR, -26, -32, 52, 64);
    ctx.restore();
  });
  // balçıklar (büyüyerek yayılır, titrer, sonunda söner)
  const blR = yrsResim("balcik");
  d.balciklar.forEach((b) => {
    const s = b.buyu * (1 + Math.sin(zt * 4 + b.faz) * 0.05) * Math.min(1, (b.omur + 0.6) / 0.6);
    if (s <= 0 || !yrsHazir(blR)) return;
    ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.faz); ctx.scale(s * (1 + Math.sin(zt * 3 + b.faz) * 0.06), s);
    ctx.globalAlpha = Math.min(1, b.omur + 0.6); ctx.drawImage(blR, -34, -30, 68, 60); ctx.restore();
  });
  // jetonlar (döner, süzülür)
  const jR = yrsResim("jeton");
  d.jetonlar.forEach((jt, i) => {
    if (jt.alindi) return;
    const [x, y] = yrsNokta(yol, jt.idx, jt.yan);
    if (!gor(x, y)) return;
    ctx.save(); ctx.translate(x, y - 4 + Math.sin(zt * 4 + i) * 3); ctx.scale(Math.cos(zt * 3 + i * 0.6), 1);
    if (yrsHazir(jR)) ctx.drawImage(jR, -14, -14, 28, 28);
    ctx.restore();
  });
  // parçacıklar (alt katman: toz/duman)
  d.parcacik.forEach((p) => {
    if (!gor(p.x, p.y)) return;
    const f = p.omur / p.top;
    if (p.tur === "toz") ctx.fillStyle = `rgba(${d.pist.toz},${f * 0.5})`;
    else if (p.tur === "duman") ctx.fillStyle = `rgba(220,220,225,${f * 0.45})`;
    else if (p.tur === "alev") ctx.fillStyle = `rgba(255,${120 + f * 110},40,${f * 0.9})`;
    else ctx.fillStyle = `rgba(255,215,80,${f})`;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (p.tur === "kivilcim" ? 1 : 1.6 - f * 0.6), 0, 7); ctx.fill();
  });
  // arabalar
  d.arabalar.slice().sort((a, b) => a.y - b.y).forEach((c) => {
    if (!gor(c.x, c.y) || c.parla > 0 && Math.sin(c.parla * 30) < -0.2) return; // yola yeni konan araba yanıp söner
    const im = yrsResim("araba-" + c.renk), titre = d.geri <= 0 ? Math.sin(zt * 45 + c.faz) * 0.6 : Math.sin(zt * 30 + c.faz) * 0.4;
    ctx.save(); ctx.translate(c.x, c.y);
    ctx.fillStyle = "rgba(0,0,0,0.25)"; ctx.beginPath(); ctx.ellipse(3, 5, 24, 17, c.a, 0, 7); ctx.fill();
    ctx.rotate(c.a + Math.PI / 2 + (c.dir || 0) * 0.06); ctx.translate(titre, 0);
    if (c.turbo > 0) { ctx.shadowColor = "rgba(255,160,30,0.9)"; ctx.shadowBlur = 20; }
    if (yrsHazir(im)) ctx.drawImage(im, -23, -33, 46, 66);
    ctx.restore();
    if (c.surucu && yrsHazir(c.surucu)) { // sürücü dik durur, hafif zıplar
      const zip = Math.abs(Math.sin(zt * 9 + c.faz)) * (c.v > 30 ? 2 : 0.6);
      ctx.drawImage(c.surucu, c.x - 19, c.y - 40 - zip, 38, 43);
    }
    if (c.oyuncu) { // oyuncuyu gösteren ok
      ctx.fillStyle = "#ffd23f"; ctx.strokeStyle = "#4a2a00"; ctx.lineWidth = 2;
      const oy = c.y - 54 + Math.sin(zt * 5) * 3;
      ctx.beginPath(); ctx.moveTo(c.x - 8, oy - 8); ctx.lineTo(c.x + 8, oy - 8); ctx.lineTo(c.x, oy + 2); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
  });
  // şakacı hayaletler: kenardan süzülerek gelir, kovayı boşaltır, kıkırdayıp uçar
  const hR = yrsResim("hayalet-kova");
  d.hayaletler.forEach((h) => {
    let x, y, al = 1;
    if (h.t < 1.2) { const f = h.t / 1.2, e = 1 - (1 - f) ** 3; x = h.bx + (h.hx - h.bx) * e; y = h.by + (h.hy - h.by) * e - 30; }
    else { const f = (h.t - 1.2) / 1.4; x = h.hx + f * 60; y = h.hy - 30 - f * f * 260; al = 1 - f; }
    y += Math.sin(h.t * 7) * 5;
    ctx.save(); ctx.globalAlpha = Math.max(0, al); ctx.translate(x, y); ctx.rotate(Math.sin(h.t * 5) * 0.15 + (h.t > 1 && h.t < 1.5 ? 0.35 : 0));
    if (yrsHazir(hR)) ctx.drawImage(hR, -32, -34, 64, 68);
    ctx.restore();
  });
  yrsSusCiz(ctx, d, gor, true);
  ctx.restore();
  yrsKucukHarita(ctx, d);
  // geri sayım, tur yazısı, bayrak
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  if (d.geri > -0.8) {
    const s = d.geri > 0 ? String(Math.ceil(d.geri)) : t("Başla!"), f = d.geri > 0 ? d.geri % 1 : 1 + d.geri / 0.8;
    const olc = d.geri > 0 ? 1 + f * 0.6 : 1 + (1 - f) * 0.8;
    ctx.save(); ctx.translate(YRS_W / 2, YRS_H / 2); ctx.scale(olc, olc); ctx.globalAlpha = d.geri > 0 ? 1 : Math.max(0, f);
    ctx.font = "900 120px system-ui, sans-serif"; ctx.lineWidth = 12; ctx.strokeStyle = "#3a1d5a"; ctx.strokeText(s, 0, 0);
    ctx.fillStyle = d.geri > 0 ? "#ffd23f" : "#7bd389"; ctx.fillText(s, 0, 0); ctx.restore();
  }
  if (d.turYazi && zt - d.turYazi.t < 1.6) {
    const f = (zt - d.turYazi.t) / 1.6, s = d.turYazi.n === yrsTurSayi(d.pist) ? t("Son tur!") : `${t("Tur")} ${d.turYazi.n}/${yrsTurSayi(d.pist)}`;
    ctx.save(); ctx.globalAlpha = 1 - f; ctx.translate(YRS_W / 2, YRS_H * 0.42 - f * 40); ctx.scale(1 + f * 0.3, 1 + f * 0.3);
    ctx.font = "900 64px system-ui, sans-serif"; ctx.lineWidth = 9; ctx.strokeStyle = "#3a1d5a"; ctx.strokeText(s, 0, 0);
    ctx.fillStyle = "#fff"; ctx.fillText(s, 0, 0); ctx.restore();
  }
  const bay = yrsResim("bayrak");
  if (yrsHazir(bay) && (d.geri > -0.8 || d.bitti)) { // dalgalanan bayrak
    ctx.save(); ctx.translate(YRS_W / 2 - 150, YRS_H * 0.5); ctx.transform(1, Math.sin(zt * 6) * 0.12, 0, 1, 0, 0); ctx.rotate(Math.sin(zt * 4) * 0.1);
    ctx.drawImage(bay, -45, -55, 90, 110); ctx.restore();
  }
  d.konfeti.forEach((k) => { ctx.save(); ctx.translate(k.x, k.y); ctx.rotate(k.r); ctx.fillStyle = k.renk; ctx.fillRect(-5, -3, 10, 6); ctx.restore(); });
  ctx.restore();
}
