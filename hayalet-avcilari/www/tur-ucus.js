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
// Bayrak resminin dikme noktası (resme oranla; dunya_harita_kes.py --bayrak ölçer) ve ekrandaki boyu (CSS px)
const TUR_BAYRAK_DIP = [0.23, 0.95], TUR_BAYRAK_BOY = 34, TUR_UCAK_BOY = 44;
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
function turResim(k) {
  const g = typeof gorsel === "function" ? gorsel(k) : null;
  if (g) return g;
  const im = _turOnYuklu[k];
  return im && im.complete && im.naturalWidth > 0 ? im : null;
}
const _r = Math.PI / 180;
function _birim(kod) {
  const k = ULKE_KONUM[kod]; if (!k) return null;
  const la = k[0] * _r, lo = k[1] * _r;
  return [Math.cos(la) * Math.cos(lo), Math.cos(la) * Math.sin(lo), Math.sin(la)];
}
// İki ülke arası merkez açısı (radyan); bilinmeyen kod null
function turMerkezAcisi(a, b) {
  const p = _birim(a), q = _birim(b); if (!p || !q) return null;
  return Math.acos(Math.max(-1, Math.min(1, p[0] * q[0] + p[1] * q[1] + p[2] * q[2])));
}
// Uçuş süresi (ms): kısa sekme 2,6 sn, okyanus aşırı (Moskova → Ottawa) ~3,6 sn, en çok 4 sn
function turUcusSuresi(a, b) {
  const d = turMerkezAcisi(a, b);
  return d == null ? TUR_UCAK_MS : Math.round(2600 + 1400 * Math.min(1, d / 1.4));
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
  const k = ULKE_KONUM[kod];
  return k ? { x: (k[1] + 180) / 360 * W, y: (90 - k[0]) / 180 * H } : null;
}
// Harita ve uçak resmi hazır ve iki ülkenin konumu biliniyorsa true (yoksa eski perde)
function turUcusHazir(onceki, sonraki) {
  return !!(onceki && sonraki && ULKE_KONUM[onceki.kod] && ULKE_KONUM[sonraki.kod] && turResim("tur-dunya"));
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
const _yumusak = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

// Perdenin içeriği: üstte iki ülke adı, altta tuval
function turUcusHtml(onceki, sonraki) {
  const ad = (u, sinif) => `<div class="tur-gecis-ad ${sinif}"><span class="tur-gecis-sira">${u.sira}</span> <bdi>${escapeHtml(u.ad)}</bdi></div>`;
  return `<div class="tur-perde-kutu tur-ucus-kutu"><div class="tur-ucus-adlar">${ad(onceki, "bas")}<span class="tur-ucus-ok" aria-hidden="true">✈</span>${ad(sonraki, "son")}</div>` +
    `<canvas class="tur-ucus-tuval" aria-hidden="true"></canvas></div>`;
}

// Uçuşu çizer; süreyi (ms) döner. surdur() false olunca (perde kapandı ya da yenisi açıldı) çizim durur.
function turUcusBaslat(el, onceki, sonraki, surdur) {
  const tuval = el.querySelector(".tur-ucus-tuval");
  const harita = turResim("tur-dunya"), ucak = turResim("tur-ucak-ust"), bayrak = turResim("tur-bayrak");
  const sure = turUcusSuresi(onceki.kod, sonraki.kod);
  if (!tuval || !harita) return sure;
  const W = harita.naturalWidth, H = harita.naturalHeight;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const cw = Math.max(1, tuval.clientWidth), ch = Math.max(1, tuval.clientHeight);
  tuval.width = Math.round(cw * dpr); tuval.height = Math.round(ch * dpr);
  const ctx = tuval.getContext("2d");
  const yol = turUcusYolu(onceki.kod, sonraki.kod, W, H);
  const kutu = turGorusKutusu(yol, W, H, cw / ch);
  const kayit = typeof turKaydi === "function" ? turKaydi() : { damgalar: {} };
  const bayraklar = Object.keys(kayit.damgalar || {}).filter((k) => k !== onceki.kod && ULKE_KONUM[k])
    .map((k) => ({ kod: k, ...turKonumXY(k, W, H) }));
  const az = typeof animAzHareket === "function" && animAzHareket();
  const bas = performance.now();

  function bayrakCiz(x, y, olcek, dusus) {
    if (bayrak) {
      const h = TUR_BAYRAK_BOY * olcek, w = h * bayrak.naturalWidth / bayrak.naturalHeight;
      ctx.drawImage(bayrak, x - w * TUR_BAYRAK_DIP[0], y - h * TUR_BAYRAK_DIP[1] - dusus, w, h);
    } else { // bayrak resmi yoksa yalnız emoji
      ctx.font = `${Math.round(24 * olcek)}px sans-serif`; ctx.textAlign = "left"; ctx.textBaseline = "bottom";
      ctx.fillText("🚩", x - 4 * olcek, y - dusus);
    }
  }
  function kare(an) {
    const ms = az ? sure : Math.min(sure, an - bas);
    // Kamera: uçuş boyunca %8 yakınlaşma
    const yak = 1.08 - 0.08 * _yumusak(Math.min(1, ms / sure));
    const vw = kutu.w * yak, vh = kutu.h * yak;
    const o = cw / vw; // harita pikseli → CSS px
    const ox = kutu.cx - vw / 2, oy = kutu.cy - vh / 2;
    const ekran = (p) => ({ x: (p.x - ox) * o, y: (p.y - oy) * o });
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = TUR_DENIZ; ctx.fillRect(0, 0, cw, ch);
    // Harita (görüş kutusu yatayda haritayı aşarsa yan kopyalar; yol 180°'yi geçerse de kesintisiz)
    for (const kay of [-W, 0, W]) {
      if (ox + vw < kay || ox > kay + W) continue;
      ctx.drawImage(harita, (kay - ox) * o, -oy * o, W * o, H * o);
    }
    // Yol: gidilen kısım kesiksiz altın, kalan kısım soluk kesikli
    const ilerle = az ? 1 : _yumusak(Math.max(0, Math.min(1, (ms - 500) / (sure - 1000))));
    const n = yol.length - 1, kesir = ilerle * n, i0 = Math.min(n - 1, Math.floor(kesir)), f = kesir - i0;
    const uc = { x: yol[i0].x + (yol[i0 + 1].x - yol[i0].x) * f, y: yol[i0].y + (yol[i0 + 1].y - yol[i0].y) * f };
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.setLineDash([2, 9]); ctx.lineWidth = 3; ctx.strokeStyle = "rgba(255,255,255,0.75)";
    ctx.beginPath(); yol.forEach((p, i) => { const e = ekran(p); i ? ctx.lineTo(e.x, e.y) : ctx.moveTo(e.x, e.y); }); ctx.stroke();
    ctx.setLineDash([10, 7]); ctx.lineWidth = 4; ctx.strokeStyle = "#ffd166";
    ctx.beginPath();
    for (let i = 0; i <= i0; i++) { const e = ekran(yol[i]); i ? ctx.lineTo(e.x, e.y) : ctx.moveTo(e.x, e.y); }
    const eu = ekran(uc); ctx.lineTo(eu.x, eu.y); ctx.stroke(); ctx.setLineDash([]);
    // Varış noktası: atan halka
    const eb = ekran(turKonumXY(sonraki.kod, W, H));
    const nabiz = az ? 0.5 : (an / 900) % 1;
    ctx.strokeStyle = `rgba(255,209,102,${1 - nabiz})`; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(eb.x, eb.y, 6 + 14 * nabiz, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = "#ffd166"; ctx.beginPath(); ctx.arc(eb.x, eb.y, 5, 0, Math.PI * 2); ctx.fill();
    // Bayraklar: eski damgalı ülkeler + az önce biten ülke (düşerek dikilir); kuzeyden güneye sıralı (öndeki üstte)
    const ea = ekran(turKonumXY(onceki.kod, W, H));
    const liste = bayraklar.map((b) => ({ ...ekran(b), yeni: false })).concat([{ ...ea, yeni: true }]).sort((a, b) => a.y - b.y);
    for (const b of liste) {
      if (b.x < -40 || b.x > cw + 40 || b.y < -10 || b.y > ch + 60) continue;
      if (!b.yeni) { bayrakCiz(b.x, b.y, 0.85, 0); continue; }
      const t = az ? 1 : Math.min(1, ms / 520);
      const sek = t < 1 ? 1 + 0.25 * Math.sin(t * Math.PI) : 1;
      bayrakCiz(b.x, b.y, 1.05 * sek, (1 - t) * (1 - t) * 60);
    }
    // Uçak: yönü yolun teğeti; ortada biraz büyür (yükseliş), gölgesi altta
    const j = Math.min(n, i0 + 1), ileri = ekran(yol[j]), geri = ekran(yol[Math.max(0, i0)]);
    const aci = Math.atan2(ileri.y - geri.y, ileri.x - geri.x) + Math.PI / 2;
    const yuksel = Math.sin(Math.PI * ilerle), boy = TUR_UCAK_BOY * (1 + 0.25 * yuksel);
    if (ucak) {
      const w = boy, h = boy * ucak.naturalHeight / ucak.naturalWidth;
      ctx.save(); ctx.translate(eu.x + 6 + 10 * yuksel, eu.y + 8 + 12 * yuksel); ctx.rotate(aci);
      ctx.globalAlpha = 0.28; ctx.filter = "brightness(0)"; ctx.drawImage(ucak, -w / 2, -h / 2, w, h); ctx.restore();
      ctx.save(); ctx.translate(eu.x, eu.y); ctx.rotate(aci); ctx.drawImage(ucak, -w / 2, -h / 2, w, h); ctx.restore();
    } else {
      ctx.save(); ctx.translate(eu.x, eu.y); ctx.rotate(aci - Math.PI / 4); ctx.font = `${Math.round(boy * 0.8)}px sans-serif`;
      ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("✈️", 0, 0); ctx.restore();
    }
    if (!az && an - bas < sure + 200 && surdur()) requestAnimationFrame(kare);
  }
  requestAnimationFrame(kare);
  return sure;
}
Object.assign(window, { ULKE_KONUM, turUcusSuresi, turUcusYolu, turKonumXY, turUcusHazir, turGorusKutusu });
