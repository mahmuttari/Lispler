/* ============================================================
   HAYALET AVCILARI — YON1: "bu yöne git" ipucu
   Çevredeki hayaletler bitince ilerlemeyi teşvik eder: ekranda hayalet yokken (kalan hayalet ya da sıradaki köprü/geçit
   başka yerdeyse) ~3 sn sonra, o yöndeki ekran kenarından küçük bir hayalet (hayalet-mini resmi) göz atar, el sallar
   ve aynı yöne süzülüp çıkar; arkasında kısa bir ışıltı izi kalır. Aynı kenarda yumuşakça atan bir ok da durur.
   - Yalnız görüntü: oyun durumuna, ağa ve kayda dokunmaz. Her istemci kendi bildiği hayalet konumlarından yerelde hesaplar.
   - Hedef: ekran dışındaki en yakın canlı hayalet; hayalet kalmadıysa yolculukta sıradaki köprü/geçit (ya da bölge girişi).
   - Susar: duraklatma, menü, boss arenası (geri sayım dâhil), bölüm geçişi (kutlama/portal), ev perdesi, ölü oyuncu,
     ekranda hayalet varken, hedefe yaklaşırken (mesafe azalıyor).
   - Az hareket tercihi: oka nabız ve hayalet yok; ok sabit durur.
   - Kare başına bellek ayırmaz: durum nesnesi ve ışıltı havuzu bir kez kurulur.
   Sınama: test/yon1.test.mjs.
   ============================================================ */

const YON1 = {
  bekle: 3,        // ekranda hayalet yokken ipucundan önce beklenen süre (sn)
  tekrar: 7,       // hayaletin göz atma aralığı (sn)
  perdeSure: 3.2,  // bir göz atmanın süresi (sn)
  pay: 60,         // ekran dışı sayılması için ekran kenarına eklenen pay (px)
  yaklasim: 20,    // 0,5 sn'de bu kadar yaklaşan "hedefe gidiyor" sayılır (px)
  ok: 30,          // ok kenardan bu kadar içeride (yatay)
  okUst: 74,       // ok üstten ve alttan bu kadar içeride (HUD ve parmak alanı)
  isilti: 10,      // ışıltı havuzu boyu
};

function yon1AzHareket() {
  if (typeof animAzHareket === "function") return animAzHareket();
  try { return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches); }
  catch (e) { return false; }
}

function yon1Durum() {
  let y = game.yon1;
  const dongu = typeof _donguNo === "number" ? _donguNo : 0;
  if (!y || y.dongu !== dongu || y.bolum !== game.level) {
    y = game.yon1 = {
      dongu, bolum: game.level,
      var: false,        // hedef var ve ekran dışında
      tur: "",           // "hayalet" | "gecit"
      hx: 0, hy: 0,      // hedef (dünya)
      aci: 0,            // oyuncudan hedefe yön (rad)
      bosta: 0,          // ekranda hayalet yokken geçen süre (sn)
      saat: 0,           // ipucu açıkken geçen süre (sn)
      acik: 0,           // ok görünürlüğü 0..1
      gorunur: false,    // ok çiziliyor mu
      perde: false,      // göz atan hayalet etkin mi
      okX: 0, okY: 0,    // okun ekran konumu
      kenarR: 0,         // oyuncudan kenara uzaklık (px)
      wx: 0, wy: 0, wRot: 0, wA: 0, // göz atan hayaletin ekran konumu, eğimi, saydamlığı
      ornek: 0, oncekiD: -1,
      izSaat: 0, izNo: 0,
      iz: [],
    };
    for (let i = 0; i < YON1.isilti; i++) y.iz.push({ x: 0, y: 0, omur: 0 });
  }
  return y;
}

function yon1Sifirla(y) {
  y.var = false; y.bosta = 0; y.saat = 0; y.gorunur = false; y.perde = false; y.oncekiD = -1; y.ornek = 0;
}

// Yolculukta hayaletsizken gidilecek yer: sıradaki köprü/geçit (ya da bölge girişi); yoksa false. Sonuç y.hx/y.hy'ye yazılır.
function yon1GecitHedefi(y, px) {
  if (typeof yolculukAcik !== "function" || !yolculukAcik() || !game._yolculukDuzen || !Array.isArray(game.kopruAcik)) return false;
  const duzen = game._yolculukDuzen, zones = duzen.zones;
  const b = hangiBolge(px, game.player.y);
  if (b >= 7) return false; // arena: boss akışı kendi yürür
  let aktif = 7; // ilk kapalı köprünün bölgesi (köprüler yalnız bölge temizlenince açılır)
  for (let i = 0; i < game.kopruAcik.length; i++) if (!game.kopruAcik[i]) { aktif = i + 1; break; }
  if (b === 0) { // başlangıç alanı: ilk bölgenin girişi
    const z = zones[0]; if (!z) return false;
    y.hx = z.x0 + 150; y.hy = YOLCULUK_AYAR.worldH / 2;
    return true;
  }
  if (b >= aktif) return false; // etkin bölgedeyiz: hayaletler yuvalardan doğar (doğum sürüyor ya da bölge temizlenmek üzere)
  const g = zones[b - 1].gate; // temizlenmiş bölgede: köprüsü açık, geçide git
  y.hx = (g.x0 + g.x1) / 2; y.hy = g.cy;
  return true;
}

function yon1Guncelle(dt) {
  if (typeof game === "undefined" || !game || !game.running || !game.player) return;
  const y = yon1Durum();
  const p = game.player;
  const sus = game.paused || game.menude || p.dead || game.levelTransitioning || game.gec1 || game.evPerde || game._yukle ||
    (game._arenaBossDurum === 1) || (game.bossDefeated && game.ghosts.length === 0);
  if (sus) { yon1Sifirla(y); y.acik = Math.max(0, y.acik - dt * 4); return; }
  const cam = game.camera, W = game.W, H = game.H, pay = YON1.pay;
  const yolculuk = typeof yolculukAcik === "function" && yolculukAcik() && !!game._yolculukDuzen;
  if (yolculuk && hangiBolge(p.x, p.y) === 7) { yon1Sifirla(y); y.acik = Math.max(0, y.acik - dt * 4); return; }

  // Ekranda (pay dâhil) hayalet var mı; yoksa ekran dışındaki en yakın canlı hayalet
  let ekranda = false, enYakin = null, enD = Infinity;
  const gl = game.ghosts;
  for (let i = 0; i < gl.length; i++) {
    const g = gl[i];
    if (!g || g.hp <= 0) continue;
    if (g.x > cam.x - pay && g.x < cam.x + W + pay && g.y > cam.y - pay && g.y < cam.y + H + pay) { ekranda = true; break; }
    const d = (g.x - p.x) * (g.x - p.x) + (g.y - p.y) * (g.y - p.y);
    if (d < enD) { enD = d; enYakin = g; }
  }
  if (ekranda) { yon1Sifirla(y); y.acik = Math.max(0, y.acik - dt * 3); return; }

  y.var = false;
  if (enYakin) { y.hx = enYakin.x; y.hy = enYakin.y; y.tur = "hayalet"; y.var = true; }
  else if (yon1GecitHedefi(y, p.x)) {
    y.tur = "gecit"; y.var = true;
    // hedef zaten ekrandaysa (geçidin önündeyiz) ipucuna gerek yok
    if (y.hx > cam.x + 40 && y.hx < cam.x + W - 40 && y.hy > cam.y + 40 && y.hy < cam.y + H - 40) y.var = false;
  }
  if (!y.var) { yon1Sifirla(y); y.acik = Math.max(0, y.acik - dt * 3); return; }

  const dx = y.hx - p.x, dy = y.hy - p.y, d = Math.hypot(dx, dy);
  y.aci = Math.atan2(dy, dx);

  // Hedefe doğru ilerliyor mu (0,5 sn'de 20 px'ten çok yaklaştıysa): bekleme sayacı sıfırlanır, ipucu susar
  y.ornek += dt;
  if (y.ornek >= 0.5) {
    if (y.oncekiD >= 0 && d < y.oncekiD - YON1.yaklasim) { y.bosta = 0; y.saat = 0; }
    y.oncekiD = d; y.ornek = 0;
  }
  y.bosta += dt;
  const hedefAcik = y.bosta >= YON1.bekle ? 1 : 0;
  if (!hedefAcik) { y.saat = 0; y.gorunur = false; y.perde = false; y.acik = Math.max(0, y.acik - dt * 3); }
  else {
    y.saat += dt;
    y.acik = Math.min(1, y.acik + dt * 2);
    y.gorunur = true;
  }

  // Ok ve hayaletin kenar konumu: oyuncunun ekran noktasından yöne doğru ışın, içeri kaydırılmış dikdörtgene değene dek
  const ox = p.x - cam.x, oy = p.y - cam.y;
  const cx = Math.cos(y.aci), sy = Math.sin(y.aci);
  const kay = Math.min(YON1.okUst, H * 0.3);
  const x0 = YON1.ok, x1 = W - YON1.ok, y0 = kay, y1 = H - kay;
  let t = Infinity;
  if (cx > 1e-6) t = Math.min(t, (x1 - ox) / cx); else if (cx < -1e-6) t = Math.min(t, (x0 - ox) / cx);
  if (sy > 1e-6) t = Math.min(t, (y1 - oy) / sy); else if (sy < -1e-6) t = Math.min(t, (y0 - oy) / sy);
  if (!(t > 0) || !isFinite(t)) t = 0;
  y.kenarR = t;
  y.okX = ox + cx * t; y.okY = oy + sy * t;

  // Göz atan hayalet: her 7 sn'de 3,2 sn; az harekette yok
  const azH = yon1AzHareket();
  const ct = y.saat > 0 ? (y.saat - 0.0001) % YON1.tekrar : -1;
  y.perde = hedefAcik === 1 && !azH && ct >= 0 && ct < YON1.perdeSure;
  if (y.perde) {
    const k = ct / YON1.perdeSure, r0 = t + 54;
    let r;
    if (k < 0.28) r = r0 + (t - 66 - r0) * (1 - Math.pow(1 - k / 0.28, 2));   // içeri süzül
    else if (k < 0.7) r = t - 66;                                              // el sallar
    else { const u = (k - 0.7) / 0.3; r = t - 66 + (r0 + 24 - (t - 66)) * u * u; } // aynı yöne süzülüp çıkar
    const sal = k >= 0.28 && k < 0.7 ? Math.sin((k - 0.28) * 38) : 0;
    y.wx = ox + cx * r - sy * 4 * sal; y.wy = oy + sy * r + cx * 4 * sal;
    y.wRot = 0.32 * sal;
    y.wA = k < 0.12 ? k / 0.12 : k > 0.85 ? Math.max(0, (1 - k) / 0.15) : 1;
    y.izSaat -= dt;
    if (y.izSaat <= 0) { // kısa ışıltı izi: havuzdan bir parça
      y.izSaat = 0.07;
      const q = y.iz[y.izNo = (y.izNo + 1) % y.iz.length];
      q.x = y.wx; q.y = y.wy; q.omur = 0.7;
    }
  }
  for (let i = 0; i < y.iz.length; i++) if (y.iz[i].omur > 0) y.iz[i].omur -= dt;
}

// Ekran uzayında çizim (render sonunda, HUD'un altında)
function yon1Ciz(ctx) {
  const y = typeof game !== "undefined" && game && game.yon1;
  if (!y || game.paused || game.menude) return;
  const azH = yon1AzHareket();
  // Işıltı izi
  if (!azH) {
    for (let i = 0; i < y.iz.length; i++) {
      const q = y.iz[i];
      if (q.omur <= 0) continue;
      const a = Math.min(1, q.omur / 0.7);
      ctx.save();
      ctx.globalAlpha = 0.85 * a;
      ctx.fillStyle = "#fff6c9";
      const r = 1.5 + 2.5 * a;
      ctx.fillRect(q.x - r, q.y - 0.7, 2 * r, 1.4); // dört köşeli küçük yıldız
      ctx.fillRect(q.x - 0.7, q.y - r, 1.4, 2 * r);
      ctx.restore();
    }
  }
  // Göz atan hayalet
  if (y.perde && y.wA > 0.01) {
    ctx.save();
    ctx.globalAlpha = y.wA;
    ctx.translate(y.wx, y.wy);
    ctx.rotate(y.wRot);
    const im = typeof gorsel === "function" ? gorsel("hayalet-mini") : null;
    if (im && typeof gorselKutuya === "function") gorselKutuya(ctx, "hayalet-mini", -22, -26, 44, 52);
    else { // resim yüklenemezse yedek: sade beyaz hayalet
      ctx.fillStyle = "rgba(240, 235, 255, 0.92)";
      ctx.beginPath(); ctx.arc(0, -4, 17, Math.PI, 0); ctx.lineTo(17, 20); ctx.lineTo(0, 14); ctx.lineTo(-17, 20); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#312e81"; ctx.fillRect(-8, -8, 4, 6); ctx.fillRect(4, -8, 4, 6);
    }
    ctx.restore();
  }
  // Kenar oku: yumuşak ışık halkası + ok başı; az harekette sabit
  if (y.gorunur && y.acik > 0.01) {
    const nabiz = azH ? 0.5 : 0.5 + 0.5 * Math.sin(y.saat * 3.2);
    ctx.save();
    ctx.translate(y.okX, y.okY);
    ctx.globalAlpha = y.acik * (0.30 + 0.18 * nabiz);
    ctx.fillStyle = "#c4b5fd";
    ctx.beginPath(); ctx.arc(0, 0, 26 + 4 * nabiz, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = y.acik * (0.22 + 0.12 * nabiz);
    ctx.beginPath(); ctx.arc(0, 0, 19, 0, Math.PI * 2); ctx.fill();
    ctx.rotate(y.aci);
    ctx.globalAlpha = y.acik * (azH ? 0.85 : 0.7 + 0.25 * nabiz);
    const it = azH ? 0 : 2.5 * nabiz; // ok başı yönüne doğru hafif ileri-geri
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "rgba(76, 29, 149, 0.85)";
    ctx.lineWidth = 2.5; ctx.lineJoin = "round";
    ctx.beginPath(); ctx.moveTo(10 + it, 0); ctx.lineTo(-6 + it, -10); ctx.lineTo(-2 + it, 0); ctx.lineTo(-6 + it, 10); ctx.closePath();
    ctx.stroke(); ctx.fill();
    ctx.restore();
  }
}
