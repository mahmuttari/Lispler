/* ============================================================
   HAYALET AVCILARI — DÜNYA TURU: DÜNYA HARİTASINDA UÇUŞ VE BAYRAKLAR (UCS1, 14 Aralık 2026)
   Kullanıcı: "Ülkeden ülkeye geçişleri bir dünya haritası üzerinden uçan uçakla yaptır, her gidilen ülkeye bir bayrak
   diktir, gerçek dünya haritası olsun, görselleri GPT yapsın."
   - Harita tur-dunya.webp (1536 × 768): eşdikdörtgen (plate carrée) izdüşüm; boylam −180..180 → x 0..W, enlem 90..−90 →
     y 0..H. ChatGPT Natural Earth kıyı kalıbının üstüne boyadı (gorsel/CHATGPT-ISTEMI-DUNYA.md); uyumu
     araclar/dunya_harita_kes.py ölçer. Siyasi sınır yok: ülkenin yeri başkentinin enlem/boylamıyla işaretlenir.
   - Uçak büyük çember (en kısa yol) üstünde uçar; uçağın üstten resmi (tur-ucak-ust) burnu yukarı bakar.
   - Damgalı (tamamlanmış) her ülkede tur-bayrak dikilidir; az önce biten ülkenin bayrağı uçuşun başında dikilir.
   - Resimler yüklenmediyse ucakGecisi eski kutulu perdeyi açar (dunya-turu.js). Az harekette son kare durağan gösterilir.
   dunya-turu.js'ten sonra yüklenir; yalnız çağrıldığında çalışır.
   ============================================================ */

// Başkentlerin enlem ve boylamı (derece, 0,01°). Filistin: Ramallah.
const ULKE_KONUM = {
  TR: [39.93, 32.85], UA: [50.45, 30.52], PL: [52.23, 21.01], DE: [52.52, 13.40], GB: [51.51, -0.13], FR: [48.86, 2.35],
  IT: [41.90, 12.50], ES: [40.42, -3.70], MA: [34.02, -6.84], DZ: [36.75, 3.06], CI: [6.82, -5.28], GH: [5.60, -0.19],
  NG: [9.08, 7.40], CD: [-4.32, 15.31], AO: [-8.84, 13.23], ZA: [-25.75, 28.19], MZ: [-25.97, 32.57], MG: [-18.88, 47.51],
  TZ: [-6.16, 35.75], UG: [0.35, 32.58], KE: [-1.29, 36.82], ET: [9.03, 38.74], SD: [15.50, 32.56], EG: [30.04, 31.24],
  YE: [15.37, 44.19], SA: [24.71, 46.68], PS: [31.90, 35.20], IQ: [33.31, 44.36], IR: [35.69, 51.39], UZ: [41.30, 69.24],
  AF: [34.56, 69.21], PK: [33.68, 73.05], IN: [28.61, 77.21], BD: [23.81, 90.41], MM: [19.76, 96.08], TH: [13.76, 100.50],
  MY: [3.14, 101.69], ID: [-6.21, 106.85], PH: [14.60, 120.98], VN: [21.03, 105.85], CN: [39.90, 116.41], KR: [37.57, 126.98],
  JP: [35.68, 139.69], RU: [55.76, 37.62], CA: [45.42, -75.70], US: [38.91, -77.04], MX: [19.43, -99.13], CO: [4.71, -74.07],
  PE: [-12.05, -77.04], BR: [-15.79, -47.88], AR: [-34.60, -58.38],
};
// ARY2: ülke listesi dışındaki uçuş noktaları (yarış şehirleri; yaris.js doldurur). ULKE_KONUM 51 ülke olarak kalır.
const TUR_EK_KONUM = {};
function turKonum(kod) { return ULKE_KONUM[kod] || TUR_EK_KONUM[kod] || null; }
// Bayrak resminin dikme noktası (resme oranla; dunya_harita_kes.py --bayrak ölçer) ve ekrandaki boyu (CSS px)
const TUR_BAYRAK_DIP = [0.23, 0.95], TUR_BAYRAK_BOY = 34, TUR_UCAK_BOY = 32; // UCS3: uçak küçüldü (44 → 32)
const TUR_OTO_DEVAM_MS = 8000; // çevrimiçi kurucu: iniş sonrası "Devam"a basılmazsa bu kadar sonra kendiliğinden
const TUR_DENIZ = "#17506e"; // haritanın dışı (görüş alanı harita kenarını aşarsa)

// UCS2: geçiş resimleri genel resim kuyruğunu (açılışta ~1.100 resim) beklemesin: betik yüklenince ayrıca, öncelikli istenir.
// Telefonda kuyruk ilk ülkenin sonuna kadar bitmeyebiliyordu; o zaman eski perde açılıyordu.
const _turOnYuklu = {};
for (const k of ["tur-dunya", "tur-bayrak", "tur-ucak-ust"]) {
  const im = new Image();
  if ("fetchPriority" in im) im.fetchPriority = "high";
  im.decoding = "async";
  im.src = `gorsel/${k}.webp`;
  _turOnYuklu[k] = im;
}
// BYK1 (oyun kaydı, 20 Aralık 2026: her uçuşun ilk karesi 137–152 ms "tur-ucus.js:kare"): büyük dünya haritası her uçuşta yeniden
// çözülüyordu. Bir kez çözülmüş kopyası (ImageBitmap) bellekte tutulur ve çizim ondan yapılır; hazır değilse resmin kendisi.
let _turHaritaBit = null, _turHaritaIstendi = false;
function turHaritaHazir(im) {
  if (_turHaritaBit) return _turHaritaBit;
  if (im && !_turHaritaIstendi && typeof createImageBitmap === "function") {
    _turHaritaIstendi = true;
    createImageBitmap(im).then((b) => { _turHaritaBit = b; }).catch(() => {});
  }
  return im;
}
function turResim(k) {
  const g = typeof gorsel === "function" ? gorsel(k) : null;
  if (g) return g;
  const im = _turOnYuklu[k];
  return im && im.complete && im.naturalWidth > 0 ? im : null;
}
const _r = Math.PI / 180;
function _birim(kod) {
  const k = turKonum(kod); if (!k) return null;
  const la = k[0] * _r, lo = k[1] * _r;
  return [Math.cos(la) * Math.cos(lo), Math.cos(la) * Math.sin(lo), Math.sin(la)];
}
// İki ülke arası merkez açısı (radyan); bilinmeyen kod null
function turMerkezAcisi(a, b) {
  const p = _birim(a), q = _birim(b); if (!p || !q) return null;
  return Math.acos(Math.max(-1, Math.min(1, p[0] * q[0] + p[1] * q[1] + p[2] * q[2])));
}
// Uçuş süresi (ms). UCS3 (kullanıcı, 15 Ara: "tüm geçişler en az 4 sn sürsün"): kısa sekme 4 sn, okyanus aşırı
// (Moskova → Ottawa) ~5,6 sn, en çok 6 sn. Sonra harita "Devam" düğmesine basılana dek açık kalır.
function turUcusSuresi(a, b) {
  const d = turMerkezAcisi(a, b);
  return d == null ? TUR_UCAK_MS : Math.round(4000 + 2000 * Math.min(1, d / 1.4));
}
// UCS3: "yavaşça kalkıp hızlıca uçup yavaşça konsun": kalkışta (zamanın ilk %30'u) hızlanır, ortada sabit hızla uçar,
// inişte (son %30) yavaşlar. t (0..1) zaman → yolun kesri (0..1). Yükseklik (0..1) kalkışta artar, inişte azalır.
const TUR_KALKIS = 0.3, TUR_INIS = 0.3;
function turUcusKesri(t) {
  t = Math.max(0, Math.min(1, t));
  const a = TUR_KALKIS, d = TUR_INIS, v = 1 / (1 - a / 2 - d / 2);
  if (t < a) return v * t * t / (2 * a);
  if (t > 1 - d) return 1 - v * (1 - t) * (1 - t) / (2 * d);
  return v * (a / 2 + (t - a));
}
function turUcusYuksekligi(t) {
  const k = (x) => x * x * (3 - 2 * x);
  return t < TUR_KALKIS ? k(Math.max(0, t) / TUR_KALKIS) : t > 1 - TUR_INIS ? k(Math.max(0, 1 - t) / TUR_INIS) : 1;
}
// Büyük çember yolu: n+1 nokta, harita pikseli (W × H). Boylam sıçraması (180°) açılır: x süreklidir (haritanın dışına taşabilir).
function turUcusYolu(a, b, W, H, n = 64) {
  const p = _birim(a), q = _birim(b); if (!p || !q) return null;
  const d = turMerkezAcisi(a, b), s = Math.sin(d), yol = [];
  let oncekiX = null;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const ka = s < 1e-6 ? 1 - t : Math.sin((1 - t) * d) / s, kb = s < 1e-6 ? t : Math.sin(t * d) / s;
    const v = [ka * p[0] + kb * q[0], ka * p[1] + kb * q[1], ka * p[2] + kb * q[2]];
    const lat = Math.atan2(v[2], Math.hypot(v[0], v[1])) / _r, lon = Math.atan2(v[1], v[0]) / _r;
    let x = (lon + 180) / 360 * W;
    if (oncekiX != null) { while (x - oncekiX > W / 2) x -= W; while (oncekiX - x > W / 2) x += W; }
    oncekiX = x;
    yol.push({ x, y: (90 - lat) / 180 * H });
  }
  return yol;
}
function turKonumXY(kod, W, H) {
  const k = turKonum(kod);
  return k ? { x: (k[1] + 180) / 360 * W, y: (90 - k[0]) / 180 * H } : null;
}
// Harita ve uçak resmi hazır ve iki ülkenin konumu biliniyorsa true (yoksa eski perde)
function turUcusHazir(onceki, sonraki) {
  return !!(onceki && sonraki && turKonum(onceki.kod) && turKonum(sonraki.kod) && turResim("tur-dunya"));
}
// Görüş kutusu (harita pikseli): yolun sınır kutusu + pay, en az 46° boylam genişliği, tuvalin en-boy oranında;
// harita sığıyorsa kenarlara kıstırılır
function turGorusKutusu(yol, W, H, oran) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const p of yol) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); }
  const enAz = W * 46 / 360;
  let w = Math.max(enAz, (x1 - x0) * 1.35 + W * 8 / 360), h = Math.max(enAz / oran, (y1 - y0) * 1.35 + H * 10 / 180);
  if (w / h > oran) h = w / oran; else w = h * oran;
  if (w > W) { w = W; h = w / oran; }
  let cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  if (w <= W) cx = Math.max(w / 2, Math.min(W - w / 2, cx));
  if (h <= H) cy = Math.max(h / 2, Math.min(H - h / 2, cy));
  return { cx, cy, w, h };
}

// Perdenin içeriği: üstte iki ülke adı, ortada tuval, altta inişten sonra görünen "Devam" düğmesi
function turUcusHtml(onceki, sonraki) {
  const ad = (u, sinif) => `<div class="tur-gecis-ad ${sinif}"><span class="tur-gecis-sira">${u.sira}</span> <bdi>${escapeHtml(u.ad)}</bdi></div>`;
  return `<div class="tur-perde-kutu tur-ucus-kutu"><div class="tur-ucus-adlar">${ad(onceki, "bas")}<span class="tur-ucus-ok" aria-hidden="true">✈</span>${ad(sonraki, "son")}</div>` +
    `<canvas class="tur-ucus-tuval" aria-hidden="true"></canvas>` +
    `<div class="tur-ucus-yukle" hidden><span class="tur-ucus-yukle-yazi"></span><span class="tur-ucus-yukle-cubuk"><i></i></span></div>` + // BYK1
    `<button type="button" class="tur-ucus-devam" hidden><bdi>${escapeHtml(t("Devam"))}</bdi> <span class="tur-ucus-sayac"></span> ▶</button></div>`;
}

// Uçuşu çizer; süreyi (ms) döner. Uçuştan sonra da harita çizilmeye devam eder (bayraklar, varış halkası, oyuncunun
// gezinmesi); surdur() false olunca çizim durur ve kapaninca() bir kez çağrılır. inince() uçak konunca bir kez çağrılır.
// UCS3: haritada gezinme (her an): tek parmak/fare sürükleme kaydırır, iki parmak sıkıştırma ve fare tekerleği yakınlaştırır.
// Oyuncu dokununca kamera artık uçağı izlemez. Ülke adları (oyunun dilinde, ulkeler.js'in t() adları) başkentin altında yazılır;
// çakışan adlardan önemsiz olanı (varış > kalkış > damgalı > öbürleri) çizilmez.
function turUcusBaslat(el, onceki, sonraki, surdur, inince, kapaninca) {
  const tuval = el.querySelector(".tur-ucus-tuval");
  const harita0 = turResim("tur-dunya"), harita = turHaritaHazir(harita0), ucak = turResim("tur-ucak-ust"), bayrak = turResim("tur-bayrak");
  const sure = turUcusSuresi(onceki.kod, sonraki.kod);
  if (!tuval || !harita) return sure;
  const W = harita0.naturalWidth, H = harita0.naturalHeight;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const cw = Math.max(1, tuval.clientWidth), ch = Math.max(1, tuval.clientHeight), oran = cw / ch;
  tuval.width = Math.round(cw * dpr); tuval.height = Math.round(ch * dpr);
  const ctx = tuval.getContext("2d");
  const yol = turUcusYolu(onceki.kod, sonraki.kod, W, H);
  const kutu = turGorusKutusu(yol, W, H, oran);
  const kayit = typeof turKaydi === "function" ? turKaydi() : { damgalar: {} };
  const damgali = new Set(Object.keys(kayit.damgalar || {}).filter((k) => ULKE_KONUM[k]));
  const bayraklar = [...damgali].filter((k) => onceki.bayraksiz || k !== onceki.kod).map((k) => ({ kod: k, ...turKonumXY(k, W, H) }));
  const adlar = (typeof ULKELER !== "undefined" ? ULKELER : []).filter((u) => ULKE_KONUM[u.kod]).map((u) => ({
    ad: u.ad, ...turKonumXY(u.kod, W, H),
    onem: u.kod === sonraki.kod ? 3 : u.kod === onceki.kod ? 2 : damgali.has(u.kod) ? 1 : 0,
  })).concat(TUR_EK_KONUM[sonraki.kod] ? [{ ad: sonraki.ad, ...turKonumXY(sonraki.kod, W, H), onem: 3 }] : []) // ARY2: şehir adı
    .sort((a, b) => b.onem - a.onem);
  const az = typeof animAzHareket === "function" && animAzHareket();
  const bas = performance.now();
  let indi = false, indiAn = 0, kapandi = false, kul = null; // kul: oyuncunun görüşü { cx, cy, w } (harita pikseli)
  const durum = { gorus: null, etiket: 0, indi: false };
  el._ucus = durum;

  // ---------- Gezinme ----------
  const enDar = W * 10 / 360;
  function gorusKisitla(g) {
    g.w = Math.max(enDar, Math.min(W, g.w));
    const h = g.w / oran;
    g.cy = h >= H ? H / 2 : Math.max(h / 2, Math.min(H - h / 2, g.cy));
    g.cx = ((g.cx % W) + W) % W; // yatayda dünya sarılır (yan kopyalar çizilir)
    return g;
  }
  let sonGorus = null; // son karede kullanılan görüş (dokunuşun başladığı görüş)
  const parmak = new Map();
  let jest = null;
  const yer = (e) => { const r = tuval.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  function jestBaslat() {
    const g = kul || { ...sonGorus };
    const p = [...parmak.values()];
    const m = p.length > 1 ? { x: (p[0].x + p[1].x) / 2, y: (p[0].y + p[1].y) / 2 } : p[0];
    const d = p.length > 1 ? Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) : 0;
    jest = { g: { ...g }, m, d };
  }
  tuval.addEventListener("pointerdown", (e) => {
    if (!sonGorus) return;
    try { tuval.setPointerCapture(e.pointerId); } catch (h) { /* etkin olmayan işaretçi: yakalamasız sürer */ }
    parmak.set(e.pointerId, yer(e)); jestBaslat(); e.preventDefault();
  });
  tuval.addEventListener("pointermove", (e) => {
    if (!parmak.has(e.pointerId) || !jest) return;
    parmak.set(e.pointerId, yer(e));
    const p = [...parmak.values()], g0 = jest.g, o0 = cw / g0.w;
    const m = p.length > 1 ? { x: (p[0].x + p[1].x) / 2, y: (p[0].y + p[1].y) / 2 } : p[0];
    let w = g0.w;
    if (p.length > 1 && jest.d > 8) w = g0.w * jest.d / Math.max(8, Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y));
    w = Math.max(enDar, Math.min(W, w));
    const o = cw / w;
    // Jestin başladığı noktadaki harita yeri parmakların ortasının altında kalır
    const hx = g0.cx - g0.w / 2 + jest.m.x / o0, hy = g0.cy - g0.w / oran / 2 + jest.m.y / o0;
    kul = gorusKisitla({ w, cx: hx - m.x / o + w / 2, cy: hy - m.y / o + w / oran / 2 });
    e.preventDefault();
  });
  const birak = (e) => { if (parmak.delete(e.pointerId)) { if (parmak.size) jestBaslat(); else jest = null; } };
  tuval.addEventListener("pointerup", birak); tuval.addEventListener("pointercancel", birak);
  tuval.addEventListener("wheel", (e) => {
    if (!sonGorus) return;
    e.preventDefault();
    const g = kul || { ...sonGorus }, p = yer(e), o0 = cw / g.w;
    const hx = g.cx - g.w / 2 + p.x / o0, hy = g.cy - g.w / oran / 2 + p.y / o0;
    const w = Math.max(enDar, Math.min(W, g.w * Math.pow(1.0015, e.deltaY))), o = cw / w;
    kul = gorusKisitla({ w, cx: hx - p.x / o + w / 2, cy: hy - p.y / o + w / oran / 2 });
  }, { passive: false });

  function bayrakCiz(x, y, olcek, dusus) {
    if (bayrak) {
      const h = TUR_BAYRAK_BOY * olcek, w = h * bayrak.naturalWidth / bayrak.naturalHeight;
      ctx.drawImage(bayrak, x - w * TUR_BAYRAK_DIP[0], y - h * TUR_BAYRAK_DIP[1] - dusus, w, h);
    } else {
      ctx.font = `${Math.round(24 * olcek)}px sans-serif`; ctx.textAlign = "left"; ctx.textBaseline = "bottom";
      ctx.fillText("🚩", x - 4 * olcek, y - dusus);
    }
  }
  function kare(an) {
    if (!surdur()) { if (!kapandi) { kapandi = true; if (kapaninca) kapaninca(); } return; }
    const ms = az ? sure : an - bas;
    const tz = Math.max(0, Math.min(1, (ms - 500) / (sure - 800))); // uçuşun zaman kesri
    // Kamera: oyuncu dokunmadıysa uçuş boyunca %8 yakınlaşır; dokunduysa oyuncunun görüşü
    const yak = 1.08 - 0.08 * Math.min(1, ms / sure);
    const g = kul || { cx: kutu.cx, cy: kutu.cy, w: kutu.w * yak };
    sonGorus = { ...g }; durum.gorus = sonGorus;
    const vw = g.w, vh = g.w / oran, o = cw / vw, ox = g.cx - vw / 2, oy = g.cy - vh / 2;
    // Bir harita noktasını ekrana getirir; yatayda görüşe en yakın kopyayı seçer
    const ekran = (p) => { let x = p.x; while (x - g.cx > W / 2) x -= W; while (g.cx - x > W / 2) x += W; return { x: (x - ox) * o, y: (p.y - oy) * o }; };
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = TUR_DENIZ; ctx.fillRect(0, 0, cw, ch);
    for (const kay of [-W, 0, W]) {
      if (ox + vw < kay || ox > kay + W) continue;
      ctx.drawImage(harita, (kay - ox) * o, -oy * o, W * o, H * o);
    }
    // Yol: gidilen kısım kesiksiz altın, kalan kısım soluk kesikli (yol kendi içinde süreklidir; başlangıcına göre kaydırılır)
    const kay0 = ekran(yol[0]).x - (yol[0].x - ox) * o;
    const ekranYol = (p) => ({ x: (p.x - ox) * o + kay0, y: (p.y - oy) * o });
    const ilerle = az ? 1 : turUcusKesri(tz);
    const n = yol.length - 1, kesir = ilerle * n, i0 = Math.min(n - 1, Math.floor(kesir)), f = kesir - i0;
    const uc = { x: yol[i0].x + (yol[i0 + 1].x - yol[i0].x) * f, y: yol[i0].y + (yol[i0 + 1].y - yol[i0].y) * f };
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.setLineDash([2, 9]); ctx.lineWidth = 3; ctx.strokeStyle = "rgba(255,255,255,0.75)";
    ctx.beginPath(); yol.forEach((p, i) => { const e = ekranYol(p); i ? ctx.lineTo(e.x, e.y) : ctx.moveTo(e.x, e.y); }); ctx.stroke();
    ctx.setLineDash([10, 7]); ctx.lineWidth = 4; ctx.strokeStyle = "#ffd166";
    ctx.beginPath();
    for (let i = 0; i <= i0; i++) { const e = ekranYol(yol[i]); i ? ctx.lineTo(e.x, e.y) : ctx.moveTo(e.x, e.y); }
    const eu = ekranYol(uc); ctx.lineTo(eu.x, eu.y); ctx.stroke(); ctx.setLineDash([]);
    // Varış: atan halka
    const eb = ekran(turKonumXY(sonraki.kod, W, H));
    const nabiz = az ? 0.5 : (an / 900) % 1;
    ctx.strokeStyle = `rgba(255,209,102,${1 - nabiz})`; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(eb.x, eb.y, 6 + 14 * nabiz, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = "#ffd166"; ctx.beginPath(); ctx.arc(eb.x, eb.y, 4, 0, Math.PI * 2); ctx.fill();
    // Ülke adları: başkentin altında; çakışan önemsiz ad atlanır
    ctx.textAlign = "center"; ctx.textBaseline = "top"; ctx.lineJoin = "round";
    const dolu = []; let etiket = 0;
    for (const a of adlar) {
      const e = ekran(a);
      if (e.x < -60 || e.x > cw + 60 || e.y < -20 || e.y > ch + 20) continue;
      const boy = a.onem >= 2 ? 14 : 11;
      ctx.font = `800 ${boy}px Nunito, "Baloo 2", sans-serif`;
      const gen = ctx.measureText(a.ad).width, kx = e.x - gen / 2 - 3, ky = e.y + (a.onem === 3 ? 14 : 5), kh = boy + 4; // varış adı konan uçağın altında kalmasın
      if (dolu.some((d) => kx < d.x + d.w && kx + gen + 6 > d.x && ky < d.y + d.h && ky + kh > d.y)) continue;
      dolu.push({ x: kx, y: ky, w: gen + 6, h: kh }); etiket++;
      ctx.lineWidth = 3.5; ctx.strokeStyle = "rgba(20,14,40,0.85)"; ctx.strokeText(a.ad, e.x, ky + 1);
      ctx.fillStyle = a.onem === 3 ? "#ffd166" : a.onem === 2 ? "#fde68a" : a.onem === 1 ? "#ffffff" : "rgba(255,255,255,0.78)";
      ctx.fillText(a.ad, e.x, ky + 1);
    }
    durum.etiket = etiket;
    // Bayraklar: eski damgalı ülkeler + az önce biten ülke (düşerek dikilir); kuzeyden güneye sıralı
    const ea = ekran(turKonumXY(onceki.kod, W, H));
    const liste = bayraklar.map((b) => ({ ...ekran(b), yeni: false })).concat(onceki.bayraksiz ? [] : [{ ...ea, yeni: true }]).sort((a, b) => a.y - b.y);
    for (const b of liste) {
      if (b.x < -40 || b.x > cw + 40 || b.y < -10 || b.y > ch + 60) continue;
      if (!b.yeni) { bayrakCiz(b.x, b.y, 0.85, 0); continue; }
      const t0 = az ? 1 : Math.min(1, ms / 520);
      bayrakCiz(b.x, b.y, 1.05 * (t0 < 1 ? 1 + 0.25 * Math.sin(t0 * Math.PI) : 1), (1 - t0) * (1 - t0) * 60);
    }
    // ARY2: varışta yarış bayrağı düşerek dikilir ve dalgalanır
    const vr = sonraki.varisResim;
    if (indi && vr && vr.complete && vr.naturalWidth > 0) {
      const t1 = az ? 1 : Math.min(1, (an - indiAn) / 520), h = 46, w = h * vr.naturalWidth / vr.naturalHeight;
      ctx.save(); ctx.translate(eb.x, eb.y - (1 - t1) * (1 - t1) * 80); ctx.rotate(az ? 0 : Math.sin(an / 260) * 0.09);
      ctx.drawImage(vr, -w * 0.3, -h, w, h); ctx.restore();
    }
    // Uçak: yönü yolun teğeti; kalkışta yükselir (büyür, gölgesi uzaklaşır), inişte alçalır
    const j = Math.min(n, i0 + 1), ileri = ekranYol(yol[j]), geri = ekranYol(yol[Math.max(0, i0)]);
    const aci = Math.atan2(ileri.y - geri.y, ileri.x - geri.x) + Math.PI / 2;
    const yuksel = az ? 0 : turUcusYuksekligi(tz), boy = TUR_UCAK_BOY * (1 + 0.35 * yuksel);
    if (ucak) {
      const w = boy, h = boy * ucak.naturalHeight / ucak.naturalWidth;
      ctx.save(); ctx.translate(eu.x + 3 + 10 * yuksel, eu.y + 4 + 12 * yuksel); ctx.rotate(aci);
      ctx.globalAlpha = 0.3; ctx.filter = "brightness(0)"; ctx.drawImage(ucak, -w / 2, -h / 2, w, h); ctx.restore();
      ctx.save(); ctx.translate(eu.x, eu.y); ctx.rotate(aci); ctx.drawImage(ucak, -w / 2, -h / 2, w, h); ctx.restore();
    } else {
      ctx.save(); ctx.translate(eu.x, eu.y); ctx.rotate(aci - Math.PI / 4); ctx.font = `${Math.round(boy * 0.8)}px sans-serif`;
      ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("✈️", 0, 0); ctx.restore();
    }
    if (!indi && ms >= sure) { indi = true; indiAn = an; durum.indi = true; if (inince) inince(); }
    requestAnimationFrame(kare);
  }
  requestAnimationFrame(kare);
  return sure;
}
Object.assign(window, { ULKE_KONUM, TUR_EK_KONUM, turUcusSuresi, turUcusKesri, turUcusYuksekligi, turUcusYolu, turKonumXY, turUcusHazir, turGorusKutusu });
