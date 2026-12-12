/* ============================================================
   HAYALET AVCILARI — ÇALI: SAKLANMA YERİ (3.15.0)
   Kullanıcının seçimi: "Çalı" — haritada birkaç sık çalı; içine giren oyuncuyu hayaletler göremez, başka yere yönelir.
   İçerideyken ateş edilmez; en çok CALI.enCok sn saklanılır, sonra CALI.bekleme sn çalılar saklamaz.
   - Her bölümde CALI.sayi çalı; yerleri bölüm tohumundan (çevrimiçinde herkeste aynı). Duvar, su, diken, lav, köprü ve
     başka çalıya değmez; oyuncunun doğduğu orta alandan uzak durur. Çalı engel değildir, içinden yürünür.
   - Saklanan oyuncu (game.player.gizli) görünmez gücüyle aynı yoldan korunur: hayaletler onu kovalamaz, ona değince ve
     mermileri çarpınca can gitmez; o da ateş etmez. Çalının içinde yalnız gözleri görünür.
   - Erken çıkan, saklandığı sürenin oranında bekler (5 sn saklanan 8 sn; içeri girip çıkarak sınırsız saklanılmaz).
   - Çevrimiçi: saklanma oda kaydına yazılır (players/$uid/gz); kurucunun hayaletleri saklananı kovalamaz, ötekiler onu
     çalıda göz olarak görür.
   - CIM1: Dünya Turu'nda ülkenin "cim-<KOD>" resmi yüklüyse çalı yerine o çim çizilir; içindeki avcı koyu silüet olarak
     otların arasında görünür (arkada resmin tamamı, sonra silüet, önde yalnız alt %40'ı), gözler gösterilmez. Çimin alt kenarı
     (ayak çizgisi) çim merkezinin CIM.ayak px altında, yüksekliği CIM.boy; silüetin ayakları bu çizgiye oturacak biçimde dikeyde kaydırılır
     (avcı ≈ 62 px, çim 78 px: gövdenin üstü otların arasında, altı ön yaprakların arkasında), çizginin altı çizilmez. Resim yoksa çalı ve gözler eskisi gibi.
   Sınama: test/cali.test.mjs, test/cim1.test.mjs.
   ============================================================ */

const CALI = {
  sayi: 3,        // bölüm başına çalı
  r: 46,          // çalının yarıçapı (px)
  icPay: 12,      // oyuncu merkezi çalının bu kadar içindeyse saklanır
  enCok: 5,       // en uzun saklanma (sn)
  bekleme: 8,     // sonra çalılar bu kadar saklamaz (sn)
};

// CIM1: çim resimleri, tek silüet tuvali ve sayaçlar (sınama okur)
const CIM = {
  resimler: {}, tuval: null, tuvalCtx: null, tuvalKurulum: 0, zaman: 0, onAlt: 0.4, isaret: [], iz: [],
  boy: 78, ayak: 18, // çim yüksekliği (≈ avcı boyunun 1,25 katı; size 70 avcı ekranda ≈ 62 px) ve ayak çizgisinin (resmin alt kenarı) çim merkezine uzaklığı
  renk: "rgba(26,16,48,0.8)", parilti: "#7c6bd6", // silüet ve 1 px kenar parıltısı (alfa 0,5)
  tw: 170, th: 210, // silüet tuvali (dünya birimi; ≥ 160×200): avcı yatayda ortada, ayak noktası yüksekliğin %80'inde
  cimSay: 0, yedekSay: 0, siluetSay: 0, onSay: 0,
};

function calilariKur() {
  game.calilar = [];
  game._caliSular = game.waters;
  game._caliBekleme = 0;
  if (game.player) { game.player.gizli = false; game.player.gizliSure = 0; }
  const W = game.worldW, H = game.worldH, lvl = game.level || 1;
  const rand = (n) => (Math.sin((83 + lvl * 23 + n) * 47.31) + 1) / 2;
  const { cx, cy } = layoutCenter();
  const R = CALI.r + 14;
  for (let i = 0; i < 60 && game.calilar.length < CALI.sayi; i++) {
    const x = 100 + rand(i * 3) * (W - 200), y = 100 + rand(i * 5 + 1) * (H - 200);
    if (Math.hypot(x - cx, y - cy) < 220) continue;
    if (collidesWalls(x, y, R) || collidesWaters(x, y, R) || collidesSpikes(x, y, R) || collidesLavas(x, y, R)) continue;
    if (koprudeMi(x, y) || (game.kopruler || []).some((k) => kopruUclari(k).some((u) => Math.hypot(u.x - x, u.y - y) < R + 30))) continue;
    if (game.calilar.some((c) => Math.hypot(c.x - x, c.y - y) < 260)) continue;
    game.calilar.push({ x, y, tohum: i });
  }
}

function calilarHazir() {
  if (game._caliSular !== game.waters || !game.calilar) calilariKur();
  return game.calilar;
}

// (x, y)'yi saklayan çalı
function caliIcinde(x, y) {
  for (const c of calilarHazir()) if (Math.hypot(c.x - x, c.y - y) <= CALI.r - CALI.icPay) return c;
  return null;
}

// update() oyuncu yürüdükten sonra çağırır
function caliGuncelle(dt) {
  calilarHazir();
  const p = game.player;
  if (!p) return;
  game._caliBekleme = Math.max(0, (game._caliBekleme || 0) - dt);
  const c = !p.dead && !p.dusus && caliIcinde(p.x, p.y);
  if (c && game._caliBekleme <= 0) {
    if (!p.gizli) {
      p.gizli = true; p.gizliSure = 0; p.gizliCali = c;
      showFloat(t("🌿 Saklandın!"), p.x, p.y - 40);
    }
    p.gizliSure += dt;
    if (p.gizliSure >= CALI.enCok) {
      p.gizli = false;
      game._caliBekleme = CALI.bekleme;
      showFloat(t("🌿 Çalı seni artık gizlemiyor!"), p.x, p.y - 40);
    }
  } else if (p.gizli) {
    p.gizli = false;
    game._caliBekleme = Math.min(CALI.bekleme, (p.gizliSure / CALI.enCok) * CALI.bekleme);
  }
}

// ---------- çizim ----------
function caliCiz(ctx, c, zaman, sallanma) {
  const yapraklar = [[0, 0, 1], [-22, 8, 0.7], [22, 8, 0.7], [-14, -14, 0.72], [16, -12, 0.7], [0, 16, 0.75], [-26, -4, 0.55], [27, -2, 0.55]];
  ctx.save();
  ctx.translate(c.x, c.y);
  const cim = cimResmi(); // CIM1: ülkenin çimi varsa çalının yerine
  ctx.fillStyle = "rgba(0,0,0,0.25)";
  ctx.beginPath(); ctx.ellipse(0, cim ? CIM.ayak : 22, CALI.r * (cim ? 0.8 : 1), CALI.r * (cim ? 0.2 : 0.35), 0, 0, Math.PI * 2); ctx.fill();
  if (cim) { CIM.zaman = zaman; c._sal = sallanma; ctx.restore(); cimCiz(ctx, c, cim, false); return; }
  CIM.yedekSay++;
  if (typeof gorsel === "function" && gorsel("cali")) {
    // ChatGPT görseli: rüzgârda ve biri içinden geçerken (sallanma) tabanından sallanır
    ctx.translate(0, 26);
    ctx.rotate(Math.sin(zaman * 2 + c.tohum) * 0.025 * (1 + sallanma * 3));
    const w = CALI.r * 2.3, h = w * 0.87;
    gorselKutuya(ctx, "cali", -w / 2, -h, w, h, true);
    ctx.restore();
    return;
  }
  yapraklar.forEach(([x, y, k], i) => {
    const s = Math.sin(zaman * 2 + i + c.tohum) * (1 + sallanma * 3);
    ctx.fillStyle = i % 3 === 0 ? "#166534" : i % 3 === 1 ? "#15803d" : "#14532d";
    ctx.beginPath(); ctx.arc(x + s, y, CALI.r * 0.5 * k, 0, Math.PI * 2); ctx.fill();
  });
  ctx.fillStyle = "#22c55e";
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9 + c.tohum, d = 8 + (i * 13) % 26;
    ctx.beginPath(); ctx.ellipse(Math.cos(a) * d, Math.sin(a) * d * 0.8 - 4, 5, 2.6, a, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// ---------- CIM1: ülkeye özgü saklanma çimi ----------
// Resim gorsel()'den (listedeyse), yoksa GORSEL_PAKET ya da gorsel/<anahtar>.webp'ten bir kez tembel yüklenir; yalnız listede
// ya da pakette olan anahtar istenir (olmayan ülke için istek yok).
function cimResmi() {
  const u = game.dunyaTuru && typeof turUlkesi === "function" ? turUlkesi() : null;
  if (!u || !u.kod) return null;
  const k = "cim-" + u.kod;
  const listede = typeof GORSEL_LISTESI === "object" && GORSEL_LISTESI && GORSEL_LISTESI[k];
  if (listede && typeof gorsel === "function") { const im = gorsel(k); if (im) return im; }
  let r = CIM.resimler[k];
  if (!r) {
    const paket = window.GORSEL_PAKET && window.GORSEL_PAKET[k];
    if (!paket && !listede) return null;
    r = CIM.resimler[k] = { im: new Image(), hazir: false };
    r.im.onload = () => { r.hazir = true; };
    r.im.src = paket || "gorsel/" + k + ".webp";
  }
  return r.hazir ? r.im : null;
}

// CIM1: çizim sırası izi (sınama okur): "arka" tam resim, "siluet", "on" ön yapraklar
function cimIz(s) {
  if (CIM.iz.length >= 64) CIM.iz.length = 0;
  CIM.iz.push(s);
}

// Çim resmi: alt kenarı (ayak çizgisi) çim merkezinin CIM.ayak px altında, yüksekliği CIM.boy (en/boy korunur), tabanından
// rüzgârda sallanır. on: yalnız alt CIM.onAlt bandı (ön yapraklar; kaynak kırpmasıyla aynı yere, tam resim yeniden çizilmez)
function cimCiz(ctx, c, im, on) {
  const iw = im.naturalWidth || im.width || 1, ih = im.naturalHeight || im.height || 1;
  let h = CIM.boy, w = h * iw / ih;
  const wEnCok = CALI.r * 3.4;
  if (w > wEnCok) { h *= wEnCok / w; w = wEnCok; }
  ctx.save();
  ctx.translate(c.x, c.y + CIM.ayak);
  ctx.rotate(Math.sin(CIM.zaman * 2 + c.tohum) * 0.025 * (1 + (c._sal || 0) * 3));
  if (on) {
    const sy = ih * (1 - CIM.onAlt);
    ctx.drawImage(im, 0, sy, iw, ih - sy, -w / 2, -h * CIM.onAlt, w, h * CIM.onAlt);
    CIM.onSay++;
    cimIz("on");
  } else {
    ctx.drawImage(im, -w / 2, -h, w, h);
    CIM.cimSay++;
    cimIz("arka");
  }
  ctx.restore();
}

// Oyuncu (yerel ya da çevrimiçi) silüet çizilsin mi: çim resmi var ve oyuncu saklanıyor ya da çimin içinde. Çimi döndürür.
function caliSiluetMi(p) {
  if (!p || p.dead || !Number.isFinite(p.x) || !Number.isFinite(p.y) || !cimResmi()) return null;
  const sinir = p.gizli ? CALI.r : CALI.r - CALI.icPay;
  for (const c of calilarHazir()) if (Math.hypot(c.x - p.x, c.y - p.y) <= sinir) return c;
  return null;
}

// (x, y)'ye en yakın çim/çalı (CALI.r içinde)
function caliYakin(x, y) {
  let en = null, d = CALI.r;
  for (const c of calilarHazir()) { const e = Math.hypot(c.x - x, c.y - y); if (e <= d) { d = e; en = c; } }
  return en;
}

const CIM_KAYMA = [[1, 0], [-1, 0], [0, 1], [0, -1]]; // 1 px kenar parıltısı

// (x, y)'de çizilen avcının ayaklarının oyuncu noktasına uzaklığı (game.js ayakY, size 70); oyuncu bulunamazsa ≈ kutu altı (46 × 0,7)
function cimAyakPay(x, y) {
  let q = game.player && game.player.x === x && game.player.y === y ? game.player : null;
  if (!q && typeof online !== "undefined" && online.mode && online.remotePlayers) {
    for (const k in online.remotePlayers) { const r = online.remotePlayers[k]; if (r && r.x === x && r.y === y) { q = r; break; } }
  }
  let a = NaN;
  try { if (q && typeof ayakY === "function") a = ayakY(q.charKey || "kinkin", q.costumeIdx || 0, 0.7); } catch (_) { a = NaN; }
  return Number.isFinite(a) && a > 5 && a < 80 ? a : 32;
}

// Avcının normal çizimi (ciz) tek, yeniden kullanılan tuvale yapılır; source-in ile önce açık mora boyanıp 4 yöne 1 px kaydırılarak
// (alfa 0,5) parıltı, sonra koyu mor-siyaha (#1a1030, alfa 0,8) boyanıp üstüne basılır. Çimin ayak çizgisinin altı çizilmez.
// Ara tuvalin ölçeği ana ctx'in gerçek dönüşümünden okunur (cihaz piksel oranı × çözünürlük katı × görüş ölçeği); avcı tuvalin
// yerel orijinine (dünya (x, y) → tuvalde (w/2, h·0,8)) çizilir, sonra ana ctx'e (x − w/2, y − h·0,8) noktasından basılır.
function caliSiluetCiz(ctx, x, y, ciz) {
  const w = CIM.tw, h = CIM.th, ox = w / 2, oy = h * 0.8;
  let k = 0;
  try { const m = ctx.getTransform(); k = Math.hypot(m.a, m.b); } catch (_) { k = 0; }
  if (!(k > 0) || !Number.isFinite(k)) k = Math.min(window.devicePixelRatio || 1, 2) * (game.viewScale || 1);
  k = Math.min(k, 4);
  const gw = Math.max(1, Math.ceil(w * k)), gh = Math.max(1, Math.ceil(h * k));
  if (!CIM.tuval) { CIM.tuval = document.createElement("canvas"); CIM.tuvalKurulum++; }
  const tv = CIM.tuval;
  if (tv.width !== gw || tv.height !== gh) { tv.width = gw; tv.height = gh; CIM.tuvalCtx = null; }
  const c = CIM.tuvalCtx || (CIM.tuvalCtx = tv.getContext("2d"));
  if (!c) return;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalCompositeOperation = "source-over"; c.globalAlpha = 1;
  c.clearRect(0, 0, gw, gh);
  c.setTransform(k, 0, 0, k, 0, 0);
  c.translate(-x + ox, -y + oy); // avcı tuvalin yerel orijinine
  c.save();
  try { ciz(c); } catch (e) { console.error("cim siluet", e); } finally { c.restore(); }
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalAlpha = 1;
  c.globalCompositeOperation = "source-over";
  const cali = caliYakin(x, y);
  // Avcının ayakları (y + ayakY) çimin ayak çizgisine oturur. Kaydırılmadan çizilen silüetin çoğu ayak çizgisinin altında ve ön
  // yaprakların arkasında kalıyordu (avcı çimden kısa, ayakları oyuncu noktasının ≈ 32 px altında): ekranda yalnız baş tepesi görünürdü
  const kay = cali ? cali.y + CIM.ayak - (y + cimAyakPay(x, y)) : 0;
  const X = x - ox, Y = y - oy + kay;
  const ayakCizgisi = cali ? cali.y + CIM.ayak : Y + h; // yalnız bu çizginin ALTI kırpılır (dikey eksen)
  const dh = Math.max(0, Math.min(h, ayakCizgisi - Y));
  const sh = Math.min(gh, gh * dh / h);
  if (sh >= 1) {
    c.globalCompositeOperation = "source-in";
    c.fillStyle = CIM.parilti;
    c.fillRect(0, 0, gw, gh);
    ctx.save();
    ctx.globalAlpha *= 0.5;
    for (const [kx, ky] of CIM_KAYMA) ctx.drawImage(tv, 0, 0, gw, sh, X + kx, Y + ky, w, dh);
    ctx.restore();
    c.fillStyle = CIM.renk;
    c.fillRect(0, 0, gw, gh);
    ctx.drawImage(tv, 0, 0, gw, sh, X, Y, w, dh);
  }
  c.globalCompositeOperation = "source-over";
  CIM.siluetSay++;
  cimIz("siluet");
}

// render() oyuncu çiziminden hemen sonra çağırır: silüetli oyuncunun bulunduğu çimin ön yaprakları önde; saklanma halkası
function caliOnCiz(ctx) {
  const im = cimResmi();
  if (!im) return;
  const L = CIM.isaret;
  L.length = 0;
  const ekle = (q) => { const c = caliSiluetMi(q); if (c && L.indexOf(c) < 0) L.push(c); };
  if (game.player) ekle(game.player);
  if (typeof online !== "undefined" && online.mode && online.remotePlayers) for (const k in online.remotePlayers) ekle(online.remotePlayers[k]);
  for (const c of L) cimCiz(ctx, c, im, true);
  const p = game.player;
  if (p && p.gizli && caliSiluetMi(p)) gizliCiz(ctx); // silüet yolunda yalnız halka
}

// Çalıdan bakan gözler (saklanan oyuncu); yanıp söner
function caliGozleri(ctx, x, y, zaman) {
  if (Math.sin(zaman * 1.3) > 0.93) return; // göz kırpma
  const bak = Math.sin(zaman * 0.8) * 2;
  // GOR4: ChatGPT "çalıdan bakan gözler" (efekt-cali-goz): gözler resmin ortasında; resim yoksa kod gözleri
  if (typeof gorsel === "function" && gorsel("efekt-cali-goz")) {
    gorselKutuya(ctx, "efekt-cali-goz", x - 32, y - 28, 64, 40);
    return;
  }
  ctx.save();
  for (const k of [-1, 1]) {
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.ellipse(x + k * 7, y - 6, 5, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#111"; ctx.beginPath(); ctx.arc(x + k * 7 + bak, y - 5, 2.6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// render() engellerden sonra (oyunculardan önce) çağırır
function calilariCiz(ctx) {
  const zaman = performance.now() / 1000, p = game.player;
  const cam = game.camera || { x: 0, y: 0 }, W = game.W || 1e9, H = game.H || 1e9, pay = CALI.r + 10;
  for (const c of calilarHazir()) {
    if (c.x + pay < cam.x || c.x - pay > cam.x + W || c.y + pay < cam.y || c.y - pay > cam.y + H) continue; // ekran dışı
    const icinde = p && !p.dead && Math.hypot(p.x - c.x, p.y - c.y) < CALI.r;
    caliCiz(ctx, c, zaman, icinde ? 1 : 0);
  }
}

// Saklanan oyuncu: çim resmi varsa (CIM1 silüet yolu; avcı silüet olarak ayrıca çizilir) yalnız kalan süre halkası,
// yoksa çalıdan bakan gözler ve halka (oyuncunun yerine çizilir)
function gizliCiz(ctx) {
  const p = game.player, zaman = performance.now() / 1000;
  if (!caliSiluetMi(p)) caliGozleri(ctx, p.x, p.y, zaman);
  gizliHalka(ctx);
}

// Kalan saklanma süresi halkası (göz yolunda ve CIM1 silüet yolunda)
function gizliHalka(ctx) {
  const p = game.player;
  const kalan = Math.max(0, 1 - (p.gizliSure || 0) / CALI.enCok);
  const c = p.gizliCali || { x: p.x, y: p.y };
  ctx.save();
  ctx.strokeStyle = kalan > 0.3 ? "rgba(134,239,172,0.9)" : "rgba(253,186,116,0.95)";
  ctx.lineWidth = 4; ctx.lineCap = "round";
  ctx.beginPath(); ctx.arc(c.x, c.y, CALI.r + 6, -Math.PI / 2, -Math.PI / 2 + kalan * Math.PI * 2); ctx.stroke();
  ctx.restore();
}
