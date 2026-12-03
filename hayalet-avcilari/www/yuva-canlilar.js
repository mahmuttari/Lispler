// Hayalet Avcıları — YUV2/YUV3: hayalet yuvasının çevresindeki fareler ve yarasalar.
// Oyuncu ekrandaki yuvaya yaklaşınca (300 px) canlılar kaçar; yuva ekrandan 8 sn uzakta kalınca geri gelir.
// Yalnız görsel ve yerel: çarpışma, hasar, ağ alanı ve denge değişmez. Doğuş yeri ve sayısı tohumludur (yuvaCanliRnd);
// kaçışın kendisi (YUV3) her cihazda yerel rastgelelikle oynar: aynı yuvadan her kaçış farklı görünür (§7.5, gorsel/HAYVAN-SARTNAME.md).
// Kaçış biçimleri: fare F1-F6, yarasa Y1-Y6; her yuvanın karışık bir torbası vardır, art arda aynı ana biçim gelmez.
// Görseller: fare-kos / fare-bekle / yarasa animasyonları hazır olduğunda kullanılır; yoksa küçük kod çizimi.

const YC = { durumlar: new Map(), zaman: 0, nx: 0, ny: 0, ang: 0, v: 0, dogrudan: false, wx: 0, wy: 0, wd: 0 };
const YC_FARE_BICIM = ["F1", "F2", "F3", "F4", "F5", "F6"];
const YC_YARASA_BICIM = ["Y1", "Y2", "Y3", "Y4", "Y5", "Y6"];
const YC_HIZ = { fare: [95, 150], fareEnCok: 185, yarasa: [80, 135], yarasaEnCok: 135, az: 90 };
const YC_D = Math.PI / 180;

// Yerel rastgelelik: küçük özel üreteç (Math.random dizisini oyun mantığından ayrı tutar); sınama kancası window.YC_TEST = { rnd }.
let _ycS = (Math.random() * 4294967296) >>> 0 || 1;
function yuvaCanliYR() {
  const t = typeof window !== "undefined" ? window.YC_TEST : null;
  if (t && typeof t.rnd === "function") return t.rnd();
  _ycS = (_ycS + 0x6D2B79F5) >>> 0;
  let z = _ycS;
  z = Math.imul(z ^ (z >>> 15), z | 1);
  z ^= z + Math.imul(z ^ (z >>> 7), z | 61);
  return ((z ^ (z >>> 14)) >>> 0) / 4294967296;
}
function yuvaCanliAr(a, b) { return a + yuvaCanliYR() * (b - a); }
function yuvaCanliIsaret() { return yuvaCanliYR() < 0.5 ? -1 : 1; }

function yuvaCanliAzHareket() {
  if (typeof aeAzHareket === "function") return aeAzHareket();
  if (typeof yolculukAzHareket === "function") return yolculukAzHareket();
  return false;
}

function yuvaCanliRnd(idx, n) {
  const bolum = (typeof game !== "undefined" && game && game.level) || 1;
  const ulke = typeof yolculukUlkeKodu === "function" ? yolculukUlkeKodu() : "-";
  return typeof yolculukRastgele === "function" ? yolculukRastgele(bolum, ulke, idx, n) : 0.5;
}

// Yuvanın merkezi kameranın gördüğü dikdörtgenin içinde mi? (pay: dışına taşan tolerans)
function yuvaCanliEkranda(yv, pay) {
  if (typeof game === "undefined" || !game || !game.camera || !yv) return false;
  const cam = game.camera, W = game.W || 0, H = game.H || 0;
  return yv.x >= cam.x - pay && yv.x <= cam.x + W + pay && yv.y >= cam.y - pay && yv.y <= cam.y + H + pay;
}

// Su ya da duvar içinde mi? (fare yerleşimi ve kaçış yolu için)
function yuvaCanliUygun(x, y) {
  if (typeof game === "undefined" || !game) return true;
  if (typeof engelCarpisir === "function" && engelCarpisir(game.walls, x, y, 3)) return false;
  if (typeof collidesWaters === "function" && collidesWaters(x, y, 3)) return false;
  return true;
}

// Bir canlının bütün alanları baştan kurulur (nesne şekli sabit kalsın: kare başına ayırma yok)
function yuvaCanliYeni(tur, x, y, yon, faz, sure) {
  return {
    tur, x, y, basX: x, basY: y, yon, durum: "bekle", alfa: 1, faz, faz2: 0, tt: 0, sure, hiz: 0, bx: x, by: y,
    dirX: 0, dirY: 0, perpX: 0, perpY: 0, olcek: 1, boy: 1, red: false, gec: 0, donus: 0, donusYon: 1,
    giriyor: false, girisKalan: 0, a0: 0, ang: 0, ayna: 1, bicim: "", bicimEff: "", takip: false, lider: null, lag: 0,
    ox: 0, oy: 0, zip: 0, p1: 0, p2: 0, p3: 0, p4: 0, p5: 0, p6: 0, p7: 0, p8: 0,
    bakAt: -1, bakSure: 0, kaAt: -1, kaSure: 0, ayrilma: 0,
    iz: tur === "fare" ? new Float32Array(3 * 96) : null, izN: 0, izI: 0,
  };
}

// Bir yuvanın canlı durumunu kur (tembel): 3-6 fare çevrede, 2-4 yarasa ağız üstünde.
function yuvaCanliDurumKur(yv, idx) {
  const r = yv.r || 32;
  const ag = typeof yolculukYuvaAgzi === "function" ? yolculukYuvaAgzi(yv) : { x: yv.x, y: yv.y + r + 16 };
  const st = { yv, idx, critterlar: [], kacti: false, uzakSure: 0, puf: [], torba: { F: [], Y: [] }, sonAna: { F: "", Y: "" }, y5: { gx: 0, gy: 0, dx: 0, dy: -1 }, takipVar: false };
  const fareSayi = 3 + Math.floor(yuvaCanliRnd(idx, 1) * 4);
  for (let i = 0; i < fareSayi; i++) {
    let x = yv.x, y = yv.y;
    for (let t = 0; t < 14; t++) {
      const a = yuvaCanliRnd(idx, 10 + i * 17 + t) * Math.PI * 2;
      const R = r + 8 + t * 3 + yuvaCanliRnd(idx, 30 + i * 19 + t) * 10;
      x = yv.x + Math.cos(a) * R; y = yv.y + Math.sin(a) * R;
      if (yuvaCanliUygun(x, y)) break;
    }
    st.critterlar.push(yuvaCanliYeni("fare", x, y, yuvaCanliRnd(idx, 50 + i) < 0.5 ? -1 : 1, yuvaCanliRnd(idx, 60 + i) * Math.PI * 2, 0));
  }
  const yarasaSayi = 2 + Math.floor(yuvaCanliRnd(idx, 2) * 3);
  for (let i = 0; i < yarasaSayi; i++) {
    const x = ag.x + (yuvaCanliRnd(idx, 90 + i) - 0.5) * r * 0.7;
    const y = ag.y - 22 - yuvaCanliRnd(idx, 100 + i) * 16;
    st.critterlar.push(yuvaCanliYeni("yarasa", x, y, 1, yuvaCanliRnd(idx, 110 + i) * Math.PI * 2, 1.2));
  }
  YC.durumlar.set(yv, st);
  return st;
}

function yuvaCanliDurum(yv, idx) {
  return YC.durumlar.get(yv) || yuvaCanliDurumKur(yv, idx || 0);
}

function yuvaCanlilariSifirla() { YC.durumlar.clear(); YC.zaman = 0; }

// ---- YUV3: torba çekilişi ----
// Her yuvanın tür başına 6 biçimlik karışık bir torbası vardır; her kaçışta sıradaki biçim "ana biçim" olur. Torba bitince yeniden
// karılır ve yeni torbanın ilki bir öncekinin sonuncusuyla aynı olamaz: aynı yuvada art arda aynı ana biçim gelmez.
function yuvaCanliTorba(st, tur) {
  const k = tur === "yarasa" ? "Y" : "F";
  const liste = k === "F" ? YC_FARE_BICIM : YC_YARASA_BICIM;
  let t = st.torba[k];
  if (!t.length) {
    t = st.torba[k] = liste.slice();
    for (let i = t.length - 1; i > 0; i--) { const j = Math.floor(yuvaCanliYR() * (i + 1)); const a = t[i]; t[i] = t[j]; t[j] = a; }
    if (t[0] === st.sonAna[k]) { const j = 1 + Math.floor(yuvaCanliYR() * (t.length - 1)); const a = t[0]; t[0] = t[j]; t[j] = a; }
  }
  const ana = t.shift();
  st.sonAna[k] = ana;
  return ana;
}
// Karışım için ikinci biçim: torbadaki sıradaki tek başına oynanabilir (grup olmayan) biçim; torba bittiyse ana dışında rastgele
function yuvaCanliIkinci(st, tur, ana) {
  const k = tur === "yarasa" ? "Y" : "F";
  const grup = k === "F" ? "F6" : "Y5";
  const t = st.torba[k];
  for (let i = 0; i < t.length; i++) if (t[i] !== grup && t[i] !== ana) return t[i];
  const liste = k === "F" ? YC_FARE_BICIM : YC_YARASA_BICIM;
  for (let d = 0; d < 12; d++) { const b = liste[Math.floor(yuvaCanliYR() * liste.length)]; if (b !== grup && b !== ana) return b; }
  return k === "F" ? "F1" : "Y6";
}

// F3 için en yakın duvar noktası (YC.wx, YC.wy, YC.wd); 380 px içinde duvar yoksa false
function yuvaCanliEnYakinDuvar(x, y) {
  let en = 380 * 380, bx = 0, by = 0, bulundu = false;
  const duvarlar = (typeof game !== "undefined" && game && game.walls) || [];
  for (let i = 0; i < duvarlar.length; i++) {
    const o = duvarlar[i];
    const cx = x < o.x ? o.x : x > o.x + o.w ? o.x + o.w : x, cy = y < o.y ? o.y : y > o.y + o.h ? o.y + o.h : y;
    const d2 = (cx - x) * (cx - x) + (cy - y) * (cy - y);
    if (d2 < en && d2 > 0.01) { en = d2; bx = cx; by = cy; bulundu = true; }
  }
  if (bulundu) { YC.wx = bx; YC.wy = by; YC.wd = Math.sqrt(en); }
  return bulundu;
}

// Bir canlıya kişiye özel sayıları ver (§7.5.4): hız ±%20, gecikme 0-0,6 sn, ayna, boy ±%12
function yuvaCanliKisisel(c, aralik) {
  const u = yuvaCanliYR(), v = yuvaCanliYR();
  c.hiz = Math.max(aralik[0], Math.min(aralik[1], (aralik[0] + (aralik[1] - aralik[0]) * (0.1 + 0.8 * u)) * (0.8 + 0.4 * v)));
  c.gec = yuvaCanliYR() * 0.6;
  c.ayna = yuvaCanliIsaret();
  c.boy = 0.88 + yuvaCanliYR() * 0.24;
  c.faz2 = yuvaCanliYR() * Math.PI * 2;
  c.donus = 0; c.donusYon = yuvaCanliIsaret();
  c.bakAt = -1; c.kaAt = -1; c.ox = 0; c.oy = 0; c.zip = 0; c.takip = false; c.lider = null; c.izN = 0; c.izI = 0;
}

// Fare biçiminin başlangıç sayıları (Kacir içinde, canlı başına bir kez)
function yuvaCanliFareKur(st, c, a0, eff) {
  c.bicimEff = eff;
  c.p1 = 0; c.p2 = 0; c.p3 = 0; c.p4 = 0; c.p5 = 0; c.p6 = 0; c.p7 = 0; c.p8 = 0;
  c.ang = a0;
  if (eff === "F1") {
    c.p1 = yuvaCanliAr(0.25, 0.5); c.p2 = c.ayna; c.p3 = yuvaCanliAr(35, 60) * YC_D;
  } else if (eff === "F2") {
    c.p1 = yuvaCanliAr(0.35, 0.9); // donma süresi
    c.sure = Math.max(c.sure, c.p1 + 1.9);
  } else if (eff === "F3") {
    if (yuvaCanliEnYakinDuvar(c.x, c.y)) { c.p1 = 0; c.p2 = yuvaCanliAr(8, 12); c.p3 = c.ayna; }
    else { c.bicimEff = "F1"; c.p1 = yuvaCanliAr(0.25, 0.5); c.p2 = c.ayna; c.p3 = yuvaCanliAr(35, 60) * YC_D; }
  } else if (eff === "F4") {
    c.p1 = 0; c.p2 = 0.05; c.p3 = 0; c.p4 = 3 + Math.floor(yuvaCanliYR() * 3); // sıçrama sayısı
    c.p5 = yuvaCanliAr(26, 44); c.p7 = yuvaCanliAr(6, 9);
    c.sure = Math.max(c.sure, c.p4 * 0.54 + 0.5);
  } else if (eff === "F5") {
    const yv = st.yv;
    c.p1 = Math.atan2(c.y - yv.y, c.x - yv.x); c.p2 = Math.hypot(c.x - yv.x, c.y - yv.y);
    c.p3 = (yv.r || 32) + yuvaCanliAr(20, 45); c.p4 = yuvaCanliAr(200, 320) * YC_D; c.p5 = c.ayna; c.p6 = 0;
    c.sure = Math.max(c.sure, 3.6);
  }
}

// Canlıları bir kez kaçır (oyuncu yaklaşması ya da yuvadan hayalet doğması).
function yuvaCanliKacir(st) {
  if (!st || st.kacti) return;
  st.kacti = true;
  const p = (typeof game !== "undefined" && game && game.player) || null;
  const az = yuvaCanliAzHareket();
  let fareAna = "", yarasaAna = "", fareIk = "", yarasaIk = "", fareYuzde = 0, yarasaYuzde = 0;
  if (!az) {
    if (st.critterlar.some((c) => c.tur === "fare")) { fareAna = yuvaCanliTorba(st, "fare"); fareIk = yuvaCanliIkinci(st, "fare", fareAna); fareYuzde = yuvaCanliAr(0.6, 0.7); }
    if (st.critterlar.some((c) => c.tur === "yarasa")) { yarasaAna = yuvaCanliTorba(st, "yarasa"); yarasaIk = yuvaCanliIkinci(st, "yarasa", yarasaAna); yarasaYuzde = yuvaCanliAr(0.6, 0.7); }
  }
  st.takipVar = false;
  // F6: bir önder + 1-2 takipçi; Y5: bütün yarasalar
  const fareler = st.critterlar.filter((c) => c.tur === "fare");
  let onder = null, takipci = 0;
  if (fareAna === "F6" && fareler.length) {
    onder = fareler[Math.floor(yuvaCanliYR() * fareler.length)];
    takipci = Math.min(fareler.length - 1, yuvaCanliYR() < 0.5 ? 1 : 2);
  }
  const yv = st.yv || { x: 0, y: 0, r: 32 };
  if (yarasaAna === "Y5") {
    const r = yv.r || 32;
    st.y5.gx = yv.x + yuvaCanliAr(-40, 40); st.y5.gy = yv.y + r - 120 + yuvaCanliAr(-20, 20);
  }
  let bat = 0, nBat = 0, takipSira = 0;
  for (const c of st.critterlar) if (c.tur === "yarasa") nBat++;
  for (let i = 0; i < st.critterlar.length; i++) {
    const c = st.critterlar[i];
    c.tt = 0; c.alfa = 1; c.bx = c.x; c.by = c.y;
    c.olcek = 1; c.bicim = ""; c.bicimEff = "";
    const px = p ? p.x : c.x - 1, py = p ? p.y : c.y;
    if (az) {
      // Hareketi azalt: düz çizgi, oyuncudan uzağa, ±20°; gecikme/zigzag/kanat yok.
      const a = Math.atan2(c.y - py, c.x - px) + (yuvaCanliYR() * 2 - 1) * (20 * YC_D);
      c.red = true; c.gec = 0; c.durum = "kac"; c.donus = 0; c.boy = 1; c.ox = 0; c.oy = 0; c.zip = 0;
      c.a0 = a; c.dirX = Math.cos(a); c.dirY = Math.sin(a);
      c.hiz = YC_HIZ.az; c.sure = 0.8; c.yon = c.dirX < 0 ? -1 : 1;
      continue;
    }
    c.red = false;
    c.durum = "kac";
    if (c.tur === "fare") {
      yuvaCanliKisisel(c, YC_HIZ.fare);
      c.sure = yuvaCanliAr(2.4, 3.6);
      const a0 = Math.atan2(c.y - py, c.x - px) + (yuvaCanliYR() * 2 - 1) * (60 * YC_D);
      c.a0 = a0; c.dirX = Math.cos(a0); c.dirY = Math.sin(a0);
      // biçim: ana (%60-70) ya da torbadaki sıradaki; F6 grubunda önder ve takipçiler dışındakiler ikinciyi oynar
      let b = fareAna, eff;
      if (fareAna === "F6") {
        if (c === onder) { b = "F6"; eff = yuvaCanliYR() < 0.5 ? "F1" : "F3"; }
        else if (takipci > 0) { takipci--; b = "F6"; eff = "T"; }
        else { b = fareIk; eff = b; }
      } else { if (yuvaCanliYR() >= fareYuzde) b = fareIk; eff = b; }
      c.bicim = b;
      if (eff === "T") {
        takipSira++;
        c.takip = true; c.lider = onder; c.lag = yuvaCanliAr(0.25, 0.45) * takipSira;
        c.ayrilma = yuvaCanliAr(0.6, 0.75) * c.sure; c.bicimEff = "T"; c.gec = 0; st.takipVar = true;
        c.ang = a0;
      } else yuvaCanliFareKur(st, c, a0, eff);
      if (c === onder) c.gec = Math.min(c.gec, 0.15);
      if (yuvaCanliYR() < 0.15) { c.bakAt = c.sure * yuvaCanliAr(0.35, 0.6); c.bakSure = yuvaCanliAr(0.3, 0.5); } // yarı yolda bir kez dur, arkasına bak
      c.yon = c.dirX < 0 ? -1 : 1;
      const np = 2 + Math.floor(yuvaCanliYR() * 2);
      for (let k = 0; k < np; k++) {
        st.puf.push({ x: c.x + (yuvaCanliYR() - 0.5) * 8, y: c.y + (yuvaCanliYR() - 0.5) * 6, bas: YC.zaman });
      }
    } else {
      yuvaCanliKisisel(c, YC_HIZ.yarasa);
      c.sure = yuvaCanliAr(2.8, 4.0);
      const a0 = Math.atan2(c.y - py, c.x - px) + (yuvaCanliYR() * 2 - 1) * (60 * YC_D);
      let dx = Math.cos(a0), dy = Math.sin(a0);
      dy = Math.min(dy, -0.35); // yukarı ve oyuncudan uzağa
      const mm = Math.hypot(dx, dy) || 1; dx /= mm; dy /= mm;
      c.a0 = Math.atan2(dy, dx); c.dirX = dx; c.dirY = dy; c.perpX = -dy; c.perpY = dx;
      let b = yarasaAna;
      if (yarasaAna !== "Y5" && yuvaCanliYR() >= yarasaYuzde) b = yarasaIk;
      c.bicim = b; c.bicimEff = b;
      c.p1 = 0; c.p2 = 0; c.p3 = 0; c.p4 = 0; c.p5 = 0; c.p6 = 0; c.p7 = 0; c.p8 = 0;
      if (b === "Y1") { // sarmal: yarıçap 10 → son yarıçap, yükselerek
        c.p1 = yuvaCanliYR() * Math.PI * 2; c.p2 = 10; c.p3 = yuvaCanliAr(70, 100); c.p4 = yuvaCanliIsaret(); c.p5 = yuvaCanliAr(10, 18);
        c.p6 = c.x - 10 * Math.cos(c.p1); c.p7 = c.y - 5.5 * Math.sin(c.p1);
      } else if (b === "Y2") { // pike: önce yüksel, sonra oyuncunun başının üstünden dalıp öbür yana
        const rise = yuvaCanliAr(30, 50);
        const sx = c.x, sy = c.y - rise;
        const mx = px + yuvaCanliAr(-14, 14), my = py - 35 - yuvaCanliAr(25, 40);
        const ex = 2 * px - sx + yuvaCanliAr(-30, 30), ey = sy - yuvaCanliAr(20, 40);
        c.p1 = sx; c.p2 = sy; c.p3 = 2 * mx - 0.5 * (sx + ex); c.p4 = 2 * my - 0.5 * (sy + ey); c.p5 = ex; c.p6 = ey;
      } else if (b === "Y3") { // yatık sekiz
        c.p1 = yuvaCanliAr(40, 62); c.p2 = yuvaCanliAr(15, 25); c.p3 = yuvaCanliAr(1.2, 1.5); c.p4 = yuvaCanliYR() * Math.PI * 2; c.p5 = c.ayna;
      } else if (b === "Y4") { // dur-kalk
        c.p1 = 1; c.p2 = yuvaCanliAr(0.2, 0.35); c.p3 = c.a0;
      } else if (b === "Y5") { // dağıl-toplan
        c.gec = yuvaCanliYR() * 0.12;
        c.p1 = (bat / Math.max(1, nBat)) * Math.PI * 2 + yuvaCanliAr(-0.35, 0.35); c.p2 = yuvaCanliAr(60, 90);
        c.p3 = yuvaCanliAr(-8, 8); c.p4 = yuvaCanliAr(-8, 8);
        c.sure = Math.max(3.7, Math.min(4.0, c.sure + 0.5));
        st.y5.dx = dx; st.y5.dy = dy;
      } else { // Y6 dalgalı yükseliş
        c.p1 = yuvaCanliAr(10, 15); c.p2 = yuvaCanliAr(3, 4);
      }
      if (yuvaCanliYR() < 0.15) { c.kaAt = c.sure * yuvaCanliAr(0.2, 0.6); c.kaSure = 0.2; } // tek kanat çırpışı atlanır
      bat++;
      c.yon = dx < 0 ? -1 : 1;
    }
  }
  // SES1: kaçış sesi (fare/yarasa varsa), kaçış başına bir kez; FSE1: 10 sürümden torba, perde ±%7
  if (typeof audio !== "undefined" && audio.canliSes) {
    const yvv = st.yv || { x: 0, y: 0 };
    if (st.critterlar.some((c) => c.tur === "fare")) audio.canliSes("fare-kac", yvv.x, yvv.y, 0.55, 1 + yuvaCanliAr(-0.07, 0.07), st.yv || st);
    if (st.critterlar.some((c) => c.tur === "yarasa")) audio.canliSes("yarasa-kac", yvv.x, yvv.y, 0.45, 1 + yuvaCanliAr(-0.08, 0.08));
  }
}

function yuvaCanlilariUrkut(yv) {
  if (typeof game === "undefined" || !game || !Array.isArray(game.yuvalar)) return;
  const idx = game.yuvalar.indexOf(yv);
  if (idx < 0) return;
  if (!yuvaCanliEkranda(yv, 0)) return; // ekran dışındaki yuva boşuna kaçmasın; oyuncu gelince görülsün
  const st = YC.durumlar.get(yv);
  if (st) yuvaCanliKacir(st);
  else yuvaCanliKacir(yuvaCanliDurumKur(yv, idx)); // henüz kurulmamış: kur ve kaçır
}

function yuvaCanliDirilt(st) {
  st.kacti = false; st.uzakSure = 0; st.puf.length = 0; st.takipVar = false;
  for (const c of st.critterlar) {
    // geri gelişte doğuş noktası ±14 px ve bakış yönü yeniden çekilir (§7.5.5)
    let x = c.basX + (yuvaCanliYR() * 2 - 1) * 14, y = c.basY + (yuvaCanliYR() * 2 - 1) * 14;
    if (c.tur === "fare" && !yuvaCanliUygun(x, y)) { x = c.basX; y = c.basY; }
    c.x = x; c.y = y; c.alfa = 0; c.durum = "bekle";
    if (c.tur === "fare") c.yon = yuvaCanliIsaret();
    c.tt = 0; c.giriyor = true; c.girisKalan = 0.5; c.olcek = 1;
    c.red = false; c.gec = 0; c.donus = 0; c.ox = 0; c.oy = 0; c.zip = 0; c.takip = false; c.lider = null; c.bicim = ""; c.bicimEff = "";
  }
}

// ---- Kaçış hareketleri ----
// Fare: biçim işlevi YC.ang + YC.v (yön ve hız) ya da YC.dogrudan + YC.nx/ny (doğrudan hedef nokta) bırakır; ortak kısım duvar/su
// denetimini yapar. Yarasa uçar: hedef konum çözümsel hesaplanır, adım uzunluğu en çok YC_HIZ.yarasaEnCok * dt ile sınırlanır.
function yuvaCanliIzYaz(c, t) {
  const i = c.izI * 3;
  c.iz[i] = c.x; c.iz[i + 1] = c.y; c.iz[i + 2] = t;
  c.izI = (c.izI + 1) % 96; if (c.izN < 96) c.izN++;
}
// Öndere ait izde tHedef anındaki konum (YC.nx, YC.ny); iz henüz o ana varmadıysa false
function yuvaCanliIzBul(lider, tHedef) {
  const z = lider.iz;
  if (!z || !lider.izN) return false;
  let sonraki = -1;
  for (let k = 0; k < lider.izN; k++) {
    const i = ((lider.izI - 1 - k + 96) % 96) * 3;
    if (z[i + 2] <= tHedef) {
      if (sonraki < 0) { YC.nx = z[i]; YC.ny = z[i + 1]; return true; }
      const j = sonraki, t0 = z[i + 2], t1 = z[j + 2], u = t1 > t0 ? (tHedef - t0) / (t1 - t0) : 0;
      YC.nx = z[i] + (z[j] - z[i]) * u; YC.ny = z[i + 1] + (z[j + 1] - z[i + 1]) * u;
      return true;
    }
    sonraki = i;
  }
  return false;
}

function yuvaCanliFareHareket(st, c, dt) {
  const t = c.tt - c.gec;
  YC.dogrudan = false;
  if (c.bicimEff === "T") { // F6 takipçisi: önderin izini gecikmeyle sürer; sonunda ayrılır
    if (c.tt >= c.ayrilma) { c.takip = false; c.bicimEff = "F1"; c.p1 = yuvaCanliAr(0.25, 0.5); c.p2 = c.ayna; c.p3 = yuvaCanliAr(35, 60) * YC_D; c.a0 = c.ang; }
    else {
      const l = c.lider;
      if (l && yuvaCanliIzBul(l, l.tt - c.lag)) {
        const k = Math.max(0, 1 - c.tt / 0.7);
        YC.nx += (c.bx - l.bx) * k; YC.ny += (c.by - l.by) * k;
        YC.dogrudan = true;
      } else { YC.v = 0; YC.ang = c.ang; }
      return;
    }
  }
  const e2 = c.bicimEff;
  if (e2 === "F1") {
    c.p1 -= dt;
    if (c.p1 <= 0) { c.p1 = yuvaCanliAr(0.25, 0.5); c.p2 = -c.p2; c.p3 = yuvaCanliAr(35, 60) * YC_D; }
    YC.ang = c.a0 + c.p2 * c.p3; YC.v = c.hiz;
  } else if (e2 === "F2") {
    if (t < c.p1) { YC.v = 0; YC.ang = c.a0; }
    else { const r = Math.min(1, (t - c.p1) / 0.3); YC.v = Math.min(YC_HIZ.fareEnCok - 5, c.hiz * (0.15 + 1.1 * r)); YC.ang = c.a0; }
  } else if (e2 === "F3") {
    if (!yuvaCanliEnYakinDuvar(c.x, c.y)) { YC.v = c.hiz; YC.ang = c.a0; return; }
    const wx = YC.wx, wy = YC.wy, wd = YC.wd;
    if (c.p1 === 0 && wd <= c.p2 + 3) c.p1 = 1;
    if (c.p1 === 0) { YC.ang = Math.atan2(wy - c.y, wx - c.x); YC.v = c.hiz; }
    else {
      const nxv = (c.x - wx) / wd, nyv = (c.y - wy) / wd;
      const sapma = Math.max(-0.6, Math.min(0.6, (c.p2 - wd) * 0.12));
      YC.ang = Math.atan2(nxv * c.p3 + nyv * sapma, -nyv * c.p3 + nxv * sapma);
      YC.v = c.hiz;
    }
  } else if (e2 === "F4") {
    // sıçra-dağıl: duraklama / sıçrama dönüşümlü; her sıçramada yön ±40° değişir
    c.p2 -= dt;
    if (c.p1 === 1) { // sıçramada
      const u = Math.max(0, Math.min(1, 1 - c.p2 / 0.24));
      c.zip = Math.sin(u * Math.PI) * c.p7;
      YC.ang = c.a0; YC.v = c.p5 / 0.24;
      if (c.p2 <= 0) { c.p1 = 0; c.p2 = yuvaCanliAr(0.12, 0.3); c.zip = 0; c.p3++; }
    } else {
      YC.v = 0; YC.ang = c.a0;
      if (c.p2 <= 0) {
        if (c.p3 >= c.p4) { c.durum = "soluk"; c.sure = 0.5; c.tt = 0; return; }
        c.p1 = 1; c.p2 = 0.24; c.p5 = yuvaCanliAr(26, 44); c.p7 = yuvaCanliAr(6, 9);
        c.a0 += yuvaCanliIsaret() * yuvaCanliAr(10, 40) * YC_D;
        YC.ang = c.a0; YC.v = c.p5 / 0.24;
      }
    }
  } else if (e2 === "F5") {
    const yv = st.yv;
    if (c.p6 === 0) {
      c.p2 += (c.p3 - c.p2) * Math.min(1, dt * 4);
      const dth = c.p5 * c.hiz * dt / Math.max(c.p2, 12);
      c.p1 += dth; c.p4 -= Math.abs(dth);
      if (c.p4 <= 0) { c.p6 = 1; c.p8 = Math.hypot(c.x - yv.x, c.y - (yv.y + (yv.r || 32) + 16)) + 1; }
      YC.nx = yv.x + Math.cos(c.p1) * c.p2; YC.ny = yv.y + Math.sin(c.p1) * c.p2;
    } else {
      const ax = yv.x, ay = typeof yolculukYuvaAgzi === "function" ? yolculukYuvaAgzi(yv).y : yv.y + (yv.r || 32) + 16;
      const dx = ax - c.x, dy = ay - c.y, d = Math.hypot(dx, dy);
      if (d < 5) { c.durum = "yok"; c.alfa = 0; return; }
      const adim = Math.min(d, c.hiz * 1.1 * dt);
      YC.nx = c.x + dx / d * adim; YC.ny = c.y + dy / d * adim;
      c.olcek = Math.max(0.15, Math.min(1, d / c.p8));
    }
    YC.dogrudan = true;
  } else { YC.v = c.hiz; YC.ang = c.a0; }
}

function yuvaCanliFareAdim(st, c, dt) {
  // yarı yolda bir kez durup arkasına bakma
  if (c.bakAt >= 0 && c.tt >= c.bakAt && c.tt < c.bakAt + c.bakSure) {
    c.yon = Math.cos(c.ang) < 0 ? 1 : -1;
    if (c.iz) yuvaCanliIzYaz(c, c.tt);
    return;
  }
  yuvaCanliFareHareket(st, c, dt);
  if (c.durum !== "kac") return;
  let nx, ny;
  if (YC.dogrudan) {
    nx = YC.nx; ny = YC.ny;
    const dx = nx - c.x, dy = ny - c.y, d = Math.hypot(dx, dy), en = YC_HIZ.fareEnCok * dt;
    if (d > en) { nx = c.x + dx / d * en; ny = c.y + dy / d * en; }
    if (!yuvaCanliUygun(nx, ny)) { c.durum = "soluk"; c.sure = 0.5; c.tt = 0; return; }
    if (d > 0.05) c.ang = Math.atan2(dy, dx);
  } else {
    // Duvar/su: yönü ±90° çevirip yeniden dene (en çok 3 kez), olmazsa sön.
    let a = YC.ang;
    const v = Math.min(YC.v, YC_HIZ.fareEnCok);
    nx = c.x + Math.cos(a) * v * dt; ny = c.y + Math.sin(a) * v * dt;
    while (v > 0 && !yuvaCanliUygun(nx, ny) && c.donus < 3) {
      c.a0 += c.donusYon * Math.PI / 2; c.donus++;
      if (c.bicimEff === "F3") c.p1 = 0; // duvar köşesi: yeniden duvara yönel
      a = c.bicimEff === "F1" ? c.a0 + c.p2 * c.p3 : c.a0;
      nx = c.x + Math.cos(a) * v * dt; ny = c.y + Math.sin(a) * v * dt;
    }
    if (v > 0 && !yuvaCanliUygun(nx, ny)) { c.durum = "soluk"; c.sure = 0.5; c.tt = 0; return; }
    if (v > 0) c.ang = a;
  }
  c.x = nx; c.y = ny;
  if (c.iz) yuvaCanliIzYaz(c, c.tt);
  const kx = Math.cos(c.ang);
  if (kx > 0.05 || kx < -0.05) c.yon = kx < 0 ? -1 : 1;
  if (c.tt >= c.sure) { c.durum = "soluk"; c.sure = 0.5; c.tt = 0; }
}

function yuvaCanliYarasaAdim(st, c, dt) {
  const t = c.tt - c.gec, sure = Math.max(0.5, c.sure - c.gec);
  let nx = c.x, ny = c.y;
  const b = c.bicimEff, v = c.hiz;
  if (b === "Y1") { // sarmal: sabit çizgisel hızla dönülür, yarıçap büyür, merkez yükselir
    c.p1 += c.p4 * v * dt / Math.max(c.p2, 14);
    c.p2 += (c.p3 - 10) / sure * dt;
    c.p7 -= c.p5 * dt;
    nx = c.p6 + c.p2 * Math.cos(c.p1); ny = c.p7 + c.p2 * 0.55 * Math.sin(c.p1);
  } else if (b === "Y2") { // pike
    if (t < 0.7) { const u = t / 0.7, e = 1 - (1 - u) * (1 - u); nx = c.bx; ny = c.by + (c.p2 - c.by) * e; }
    else {
      const u = Math.min(1, (t - 0.7) / Math.max(0.5, sure - 0.7)), w = 1 - u;
      nx = w * w * c.p1 + 2 * w * u * c.p3 + u * u * c.p5; ny = w * w * c.p2 + 2 * w * u * c.p4 + u * u * c.p6;
    }
  } else if (b === "Y3") { // yatık sekiz (Lissajous 1:2), sonunda yükselir
    const w = c.p3, ph = c.p4;
    nx = c.bx + c.p5 * c.p1 * (Math.sin(w * t + ph) - Math.sin(ph));
    ny = c.by - t * 8 - Math.max(0, t - 0.62 * sure) * 40 + c.p2 * (Math.sin(2 * w * t + 2 * ph) - Math.sin(2 * ph));
  } else if (b === "Y4") { // kesik çırpınış: ilerle / havada asılı titre
    c.p2 -= dt;
    if (c.p1 === 1) {
      nx = c.x + Math.cos(c.p3) * v * dt; ny = c.y + Math.sin(c.p3) * v * dt;
      c.ox = 0; c.oy = 0;
      if (c.p2 <= 0) { c.p1 = 0; c.p2 = yuvaCanliAr(0.1, 0.2); }
    } else {
      c.ox = Math.sin(c.tt * 60) * 4; c.oy = Math.cos(c.tt * 51) * 3;
      if (c.p2 <= 0) {
        c.p1 = 1; c.p2 = yuvaCanliAr(0.2, 0.35);
        let a = c.p3 + yuvaCanliIsaret() * 45 * YC_D;
        if (Math.sin(a) > -0.15) a = -Math.PI / 2 + (Math.cos(a) < 0 ? -0.9 : 0.9); // hep biraz yukarı
        c.p3 = a;
      }
    }
  } else if (b === "Y5") { // dağıl-toplan: yıldız gibi açıl, ortak noktada topla, birlikte uzaklaş
    const g = st.y5, T1 = 0.8, T2 = 1.3, T3 = 2.9;
    const ex = c.bx + Math.cos(c.p1) * c.p2, ey = c.by + Math.sin(c.p1) * c.p2;
    if (t < T1) { const u = t / T1, e = 1 - (1 - u) * (1 - u); nx = c.bx + (ex - c.bx) * e; ny = c.by + (ey - c.by) * e; }
    else if (t < T2) { nx = ex; ny = ey + Math.sin(t * 9 + c.faz) * 2; }
    else if (t < T3) { const u = (t - T2) / (T3 - T2), e = u * u * (3 - 2 * u); nx = ex + (g.gx + c.p3 - ex) * e; ny = ey + (g.gy + c.p4 - ey) * e; }
    else { const d = t - T3; nx = g.gx + c.p3 + g.dx * 95 * d; ny = g.gy + c.p4 + g.dy * 95 * d; }
  } else { // Y6: dalgalı yükseliş (yavaşlatılmış)
    const yana = c.p1 * Math.sin(t * c.p2 + c.faz);
    nx = c.bx + c.dirX * v * t + c.perpX * yana;
    ny = c.by + c.dirY * v * t + c.perpY * yana;
  }
  // adım sınırı: uçan canlı bile hız sınırını aşmaz
  const dx = nx - c.x, dy = ny - c.y, d = Math.hypot(dx, dy), en = YC_HIZ.yarasaEnCok * dt;
  if (d > en) { nx = c.x + dx / d * en; ny = c.y + dy / d * en; }
  if (nx - c.x > 0.2) c.yon = 1; else if (nx - c.x < -0.2) c.yon = -1;
  c.x = nx; c.y = ny;
  // tek kanat çırpışı atlanır: animasyon bu sürede donar
  if (c.kaAt >= 0 && c.tt >= c.kaAt && c.tt < c.kaAt + c.kaSure) c.faz -= dt;
  c.olcek = 1 + 0.3 * Math.min(1, t / sure);
  if (c.tt >= c.sure) { c.durum = "yok"; c.alfa = 0; }
  else if (c.tt > c.sure - 0.7) c.alfa = Math.max(0, (c.sure - c.tt) / 0.7);
  else c.alfa = 1;
}

function yuvaCanliGuncelle(st, dt, uzaklik, az, sayac) {
  if (st.puf.length) st.puf = st.puf.filter((f) => YC.zaman - f.bas < 0.3);
  // Dirilme: bütün canlılar "yok" olduktan sonra yuva ekrandan 8 sn uzakta kalınca geri gelir.
  const hepsiYok = !st.critterlar.some((c) => c.durum !== "yok");
  if (st.kacti && hepsiYok) {
    if (!yuvaCanliEkranda(st.yv, 100)) {
      st.uzakSure += dt;
      if (st.uzakSure >= 8) yuvaCanliDirilt(st);
    } else st.uzakSure = 0;
  } else st.uzakSure = 0;
  // Ekrandan uzakta ve hareket eden canlı yoksa canlı canlı güncellenmez (dirilme sayacı yukarıda işledi).
  const ekranda = yuvaCanliEkranda(st.yv, 300);
  const hareketVar = st.critterlar.some((c) => c.durum === "kac" || c.durum === "soluk");
  if (!ekranda && !hareketVar) return;
  // önderler önce, takipçiler sonra (takipçi önderin bu karedeki konumunu görsün)
  for (let gecis = 0; gecis < (st.takipVar ? 2 : 1); gecis++) {
    for (const c of st.critterlar) {
      if (st.takipVar && (gecis === 0) === c.takip) continue;
      if (c.durum === "yok") continue;
      if (sayac.n >= 80) break;
      sayac.n++;
      if (c.giriyor) {
        c.girisKalan -= dt;
        c.alfa = Math.max(0, Math.min(1, 1 - c.girisKalan / 0.5));
        if (c.girisKalan <= 0) { c.giriyor = false; c.alfa = 1; }
      }
      if (c.durum === "bekle") {
        if (c.tur === "yarasa" && !az) c.y = c.basY + Math.sin(YC.zaman * 3 + c.faz) * 2;
      } else if (c.durum === "kac") {
        c.tt += dt;
        if (c.red) {
          // Hareketi azalt: düz çizgi, yavaş, sönerek.
          c.x += c.dirX * c.hiz * dt; c.y += c.dirY * c.hiz * dt;
          c.alfa = Math.max(0, 1 - c.tt / c.sure);
          if (c.tt >= c.sure) { c.durum = "yok"; c.alfa = 0; }
          continue;
        }
        if (c.tt < c.gec) { if (c.iz) yuvaCanliIzYaz(c, c.tt); continue; } // gecikmeli başlangıç: kıpırdamadan bekle
        if (c.tur === "fare") yuvaCanliFareAdim(st, c, dt);
        else yuvaCanliYarasaAdim(st, c, dt);
      } else if (c.durum === "soluk") {
        c.tt += dt;
        c.alfa = Math.max(0, 1 - c.tt / c.sure);
        c.ox = 0; c.oy = 0; c.zip = 0;
        if (c.alfa <= 0) c.durum = "yok";
      }
    }
  }
}

function yuvaCanlilariGuncelle(dt) {
  if (typeof game === "undefined" || !game || !Array.isArray(game.yuvalar) || !game.yuvalar.length) return;
  dt = Math.max(0, Math.min(0.05, dt || 0));
  YC.zaman += dt;
  const cam = game.camera || { x: 0, y: 0 }, W = game.W || 0, H = game.H || 0;
  const p = game.player, canli = p && !p.dead;
  const az = yuvaCanliAzHareket();
  const sayac = { n: 0 };
  game.yuvalar.forEach((yv, idx) => {
    let st = YC.durumlar.get(yv);
    const ekranda = yv.x > cam.x - 100 && yv.x < cam.x + W + 100 && yv.y > cam.y - 100 && yv.y < cam.y + H + 100;
    const uzaklik = canli ? Math.hypot(yv.x - p.x, yv.y - p.y) : Infinity;
    if (!st) {
      if (!ekranda && !(canli && uzaklik < 600)) return;
      st = yuvaCanliDurumKur(yv, idx);
    }
    if (!st.kacti && canli && yuvaCanliEkranda(yv, -24) && uzaklik <= 300) yuvaCanliKacir(st);
    // SES1: oturan farelerin cik sesi; oyuncu 400 px içindeyken, yuvaya tohumlu 6-12 sn'de bir
    if (canli && !st.kacti && uzaklik <= 400 && st.critterlar.some((c) => c.tur === "fare" && c.durum === "bekle")) {
      if (typeof audio !== "undefined" && audio.canliSes) {
        const simdi = performance.now();
        if (st.fareCikSonra == null) st.fareCikSonra = simdi + (6 + yuvaCanliRnd(idx, 4100) * 6) * 1000;
        else if (simdi >= st.fareCikSonra) {
          audio.canliSes("fare-cik", yv.x, yv.y, 0.25, 1 + yuvaCanliAr(-0.07, 0.07), yv);
          st.fareCikSonra = simdi + (6 + yuvaCanliRnd(idx, 4101) * 6) * 1000;
        }
      }
    } else if (uzaklik > 400) st.fareCikSonra = null;
    yuvaCanliGuncelle(st, dt, uzaklik, az, sayac);
  });
}

// ---- Çizim ----
function yuvaCanliFareCiz(ctx, c, az) {
  const kos = c.durum === "kac" && !az;
  ctx.save();
  ctx.globalAlpha *= c.alfa;
  ctx.translate(c.x + c.ox, c.y + c.oy - c.zip);
  if (c.yon < 0) ctx.scale(-1, 1);
  if (c.durum === "kac" && !c.red && !(c.tt < (c.gec || 0))) ctx.scale(1.15 * c.boy, 1.15 * c.boy);
  else if (c.boy !== 1) ctx.scale(c.boy, c.boy);
  if (c.olcek !== 1) ctx.scale(c.olcek, c.olcek);
  let resimli = false;
  if (kos && typeof animHazir === "function" && typeof animCiz === "function" && animHazir("fare-kos") >= 3 && typeof animDongu === "function") {
    resimli = typeof animCizKarisik === "function" ? animCizKarisik(ctx, "fare-kos", YC.zaman + c.faz, 8, -11, -9, 22, 16) : animCiz(ctx, "fare-kos", animDongu("fare-kos", YC.zaman + c.faz, 8), -11, -9, 22, 16);
  } else if (!kos && typeof animHazir === "function" && typeof animCiz === "function" && animHazir("fare-bekle") >= 3 && typeof animDongu === "function") {
    resimli = typeof animCizKarisik === "function" ? animCizKarisik(ctx, "fare-bekle", YC.zaman + c.faz, 3, -11, -9, 22, 16) : animCiz(ctx, "fare-bekle", animDongu("fare-bekle", YC.zaman + c.faz, 3), -11, -9, 22, 16);
  }
  if (!resimli) {
    // Küçük kod yedeği: gri-kahve gövde, koyu baş, pembe ince kuyruk, iki kulak.
    ctx.strokeStyle = "#e39aa5"; ctx.lineWidth = 1.2; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(-6, 1); ctx.lineTo(-12, 3); ctx.stroke();
    ctx.fillStyle = "#7a5a43";
    ctx.beginPath(); ctx.ellipse(0, 0, 7, 4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#3f2c20";
    ctx.beginPath(); ctx.ellipse(5, -1, 3, 2.6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(4, -4, 1.6, 0, Math.PI * 2); ctx.arc(7, -4, 1.6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function yuvaCanliYarasaCiz(ctx, c) {
  ctx.save();
  ctx.globalAlpha *= c.alfa;
  ctx.translate(c.x + c.ox, c.y + c.oy);
  if (c.yon < 0) ctx.scale(-1, 1);
  if (c.durum === "kac" && !c.red) ctx.scale(1.3 * c.boy, 1.3 * c.boy);
  if (c.olcek && c.olcek !== 1) ctx.scale(c.olcek, c.olcek);
  let resimli = false;
  // YRS1: kod güdümlü kanat çırpışı (hava.js yarasaKanatCiz): kişisel hız 11-15 Hz, süzülme anlarında küçük/yavaş çırpış;
  // az hareket tercihinde yumuşak ve yavaş. Kutu animCiz'deki gibi 34x14'e sığar (kare oranı korunur).
  if (typeof yarasaKanatCiz === "function") {
    const az = yuvaCanliAzHareket();
    if (!c.kHz) c.kHz = 11 + ((c.faz * 7.3) % 1 + 1) % 1 * 4; // yuva başına sabit (kare başına üretim yok)
    const suz = Math.max(0, Math.sin(YC.zaman * 1.3 + c.faz * 3) - 0.6) / 0.4;
    const gen = az ? 0.45 : 1 - 0.65 * suz;
    const hz = az ? 1.3 : c.kHz * (1 - 0.5 * suz);
    const dtk = c.kSon === undefined ? 0 : Math.min(0.1, Math.max(0, YC.zaman - c.kSon)); // faz birikir: hız değişince sıçramaz
    c.kSon = YC.zaman; c.kf = (c.kf === undefined ? c.faz : c.kf) + dtk * hz * 6.283185307179586;
    resimli = yarasaKanatCiz(ctx, c.kf, -13.6, -7, 27.2, 14, gen);
  }
  if (!resimli && typeof animHazir === "function" && typeof animCiz === "function" && typeof animDongu === "function" && animHazir("yarasa") >= 3) {
    resimli = typeof animCizKarisik === "function" ? animCizKarisik(ctx, "yarasa", YC.zaman + c.faz, 7, -17, -7, 34, 14) : animCiz(ctx, "yarasa", animDongu("yarasa", YC.zaman + c.faz, 7), -17, -7, 34, 14);
  } else if (!resimli && typeof gorsel === "function" && typeof gorselKutuya === "function" && gorsel("yarasa")) {
    resimli = gorselKutuya(ctx, "yarasa", -17, -7, 34, 14);
  }
  if (!resimli) {
    ctx.fillStyle = "#241a2e";
    ctx.beginPath(); ctx.ellipse(0, 0, 4, 3, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-11, -5); ctx.lineTo(-12, 2); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(11, -5); ctx.lineTo(12, 2); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

function yuvaCanlilariCiz(ctx, kip) {
  if (typeof game === "undefined" || !game || !Array.isArray(game.yuvalar) || !game.yuvalar.length) return;
  const cam = game.camera || { x: 0, y: 0 }, W = game.W || 0, H = game.H || 0;
  const az = yuvaCanliAzHareket();
  for (const st of YC.durumlar.values()) {
    const yv = st.yv;
    if (!yv || (yv.x < cam.x - 120 || yv.x > cam.x + W + 120 || yv.y < cam.y - 120 || yv.y > cam.y + H + 120)) continue;
    if (kip === "arka") {
      for (const f of st.puf) {
        const yas = YC.zaman - f.bas;
        if (yas < 0 || yas > 0.3) continue;
        ctx.save(); ctx.globalAlpha *= Math.max(0, 1 - yas / 0.3) * 0.6; ctx.fillStyle = "#b9b3a8";
        ctx.beginPath(); ctx.arc(f.x, f.y, 3 + yas * 10, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      }
      for (const c of st.critterlar) if (c.tur === "fare" && c.durum !== "yok" && c.alfa > 0.02) yuvaCanliFareCiz(ctx, c, az);
    } else if (kip === "on") {
      for (const c of st.critterlar) if (c.tur === "yarasa" && c.durum !== "yok" && c.alfa > 0.02) yuvaCanliYarasaCiz(ctx, c);
    }
  }
}
