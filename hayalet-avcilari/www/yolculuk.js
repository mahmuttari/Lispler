/* ============================================================
   HAYALET AVCILARI — YOLCULUK HARİTASI (3.21.0, Y1a)
   Soldan sağa uzun harita: başlangıç alanı, 6 bölge, boss arenası. Her bölgenin sağ kenarında boydan boya
   geçit (su şeridi) ve ortasında bir köprü vardır. Köprü kapalıyken oyuncu ve hayaletler geçemez; açılınca
   bir daha kapanmaz. Yerleşim bölüm (ve Dünya Turu'nda ülke) tohumundan üretilir; her cihazda aynıdır.
   Çevrimiçi: oda yj taşıyorsa yolculuk haritası (her cihaz aynı tohumla kurar), yoksa eski 1600x1200 harita.
   ============================================================ */

const YOLCULUK_AYAR = {
  worldW: 7200,
  worldH: 1000,
  startW: 500,
  zoneCount: 6,
  arenaW: 900,
  gateW: 90,
  bridgeW: 156, // FIX2: eski 120; görünür güverteye göre ~%30 genişletildi
  kenar: 80,
  agizBos: 160, // köprü ağzının önünde/arkasında boş bırakılan alan (px)
  koridor: 130, // bölge içindeki yürüme koridorunun yarı genişliği (px)
};
YOLCULUK_AYAR.zoneW = (YOLCULUK_AYAR.worldW - YOLCULUK_AYAR.startW - YOLCULUK_AYAR.arenaW) / YOLCULUK_AYAR.zoneCount;
// FIX2: açık köprü resminin güvertesi (korkuluklar arası) resim yüksekliğinin ~%62'sidir
// (yol1-kopru-acik.webp alfa ölçümü: 146 px resimde 23..111. satırlar, 89/146 ≈ 0,61). Çizimde resim
// yüksekliği = güverte / oran seçilir; böylece güverte, yürünebilir şeritle aynı yere gelir.
const KOPRU_GUVERTE_ORANI = 0.62;
// Görünür güverte bandının yarı yüksekliği (oyuncu merkezi değil, tahtanın tamamı)
function yolculukKopruDeckYari() { return (YOLCULUK_AYAR.bridgeW * KOPRU_GUVERTE_ORANI) / 2; }
// Oyuncu merkezinin köprüde gidebileceği yarı genişlik: güverte eksi oyuncu yarıçapı
function yolculukKopruYurumeYari(r) { return Math.max(2, yolculukKopruDeckYari() - (r || 0)); }
// Köprü resminin çizileceği yükseklik (güverte bandı / destek oranı = bridgeW)
function yolculukKopruResimBoyu() { return (yolculukKopruDeckYari() * 2) / KOPRU_GUVERTE_ORANI; }
// KPR1: açık köprü resimlerinin ölçüleri (256 px genişlikte doğal yükseklik; güverte üst/alt oranı; kemer px).
// Resim yüklenmeden de aynı sonucu veren saf tablo; oyuncunun ayakları güverteye basar.
const KOPRU_RESIM = {
  "kopru-acik": [149, .27, .75, 4], "yol1-kopru-acik": [146, .27, .59, 4], "yol2-kopru-acik": [129, .30, .80, 4],
  "yol3-kopru-acik": [142, .27, .68, 4], "yol4-kopru-acik": [151, .31, .62, 4], "yol5-kopru-acik": [138, .27, .63, 4],
  "yol6-kopru-acik": [113, .22, .80, 4], "yolA-DA-kopru-acik": [167, .38, .60, 12], "yolA-GA-kopru-acik": [155, .33, .58, 12],
  "yolA-GDA-kopru-acik": [164, .31, .52, 12], "yolA-K-kopru-acik": [137, .26, .47, 12], "yolA-KA-kopru-acik": [214, .41, .60, 12],
  "yolA-KP-kopru-acik": [131, .26, .56, 12], "yolA-KS-kopru-acik": [145, .27, .53, 12], "yolA-LA-kopru-acik": [197, .42, .60, 12],
  "yolA-SH-kopru-acik": [143, .28, .56, 12], "yolA-SV-kopru-acik": [144, .33, .58, 12],
};
// Köprü resminin tablo anahtarı: resim yüklemeden, bölüm/tema ya da Dünya Turu ailesinden belirlenir
function yolculukKopruTabloAnahtari() {
  try {
    if (typeof game !== "undefined" && game && game.dunyaTuru) {
      const u = typeof turUlkesi === "function" ? turUlkesi() : null;
      const k = `yolA-${u.aile}-kopru-acik`;
      return KOPRU_RESIM[k] ? k : "kopru-acik";
    }
    let n = 1;
    const th = typeof getTheme === "function" ? getTheme() : null;
    if (th && typeof LEVEL_THEMES !== "undefined") { const i = LEVEL_THEMES.indexOf(th); if (i >= 0) n = i + 1; }
    const k = `yol${n}-kopru-acik`;
    return KOPRU_RESIM[k] ? k : "kopru-acik";
  } catch (e) { return "kopru-acik"; }
}
// Köprü resminin çizim kutusu: ayak çizgisi (cy + 30) güverte merkezine oturur; saf aritmetik
function yolculukKopruKutu(anahtar, cx, cy) {
  const v = KOPRU_RESIM[anahtar] || KOPRU_RESIM["kopru-acik"];
  const h = v[0], ust = v[1], alt = v[2], kemer = v[3];
  const s = Math.min(1.2, Math.max(1, 46 / ((alt - ust) * h)));
  const w = 256 * s, hh = h * s;
  const x = cx - w / 2, y = cy + 30 - kemer / 2 - ((ust + alt) / 2) * hh;
  return { x, y, w, h: hh, gUst: y + ust * hh, gAlt: y + alt * hh, kemer };
}
// Bölge kotası: bölgede doğacak hayalet sayısı (Y2 ölçümüne göre)
// eski: Math.max(1, Math.round((10 + 3 * bolum) * (0.8 + 0.08 * bolge))); Y2C: (10 + 1.6 * bolum) * (0.75 + 0.06 * bolge)
// Y2D: erken bölümler daha az hayalet (8 + 0,35·bölüm + 0,08·bölüm²), bölge çarpanı yumuşatıldı (0,83 + 0,03·bölge);
// bölüm ve bölgeyle tekdüze artar.
YOLCULUK_AYAR.kota = function (bolum, bolge) {
  return Math.max(1, Math.round((8 + 0.35 * bolum + 0.08 * bolum * bolum) * (0.83 + 0.03 * bolge)));
};
// Bölge zorluk çarpanları (Y2 ölçümüne göre)
YOLCULUK_AYAR.zorluk = {
  can: (bolge) => Math.floor((bolge - 1) / 2),
  // eski: 1 + 0.04 * (bolge - 1)
  hiz: (bolge) => 1 + 0.025 * (bolge - 1),
  // eski: 0.02 * (bolge - 1)
  ates: (bolge) => 0.012 * (bolge - 1),
};

function yolculukAcik() {
  if (typeof online === "undefined" || !online || !online.mode) return true; // çevrimdışı
  if (online._yjYok) return false; // eski kurallar: yolculuk alanları yazılamadı
  return !!(online.cachedRoom && online.cachedRoom.yj);
}

function yolculukUlkeKodu() {
  try { const u = typeof turUlkesi === "function" ? turUlkesi() : null; return u ? u.kod : "-"; }
  catch (e) { return "-"; }
}

// Deterministik tohum: bölüm + ülke + bölge
// BAS2: duvar, su, diken, lav kutularından biri (x, y, w, h) kutusuna gap kadar yaklaşıyor mu (eskiden dört dizi her çağrıda
// concat ile birleştirilirdi: bölüm kurulurken binlerce kez dizi kopyası). Sonuç aynı.
// EGK1: eğik geçit nehrinin kutusu bütün haritayı kaplar; asıl biçim 16 px'lik dilimlerdir (yukarıdan aşağı sıralı)
function yolculukEgikSudaMi(o, x, y, w, h, gap) {
  const b = o.bicim, t = b.length ? b[0].y + o.y : 0;
  for (let i = Math.max(0, Math.floor((y - gap - t) / 16)); i < b.length; i++) {
    const q = b[i], qy = q.y + o.y, qx = q.x + o.x;
    if (qy >= y + h + gap) return false;
    if (qy + q.h + gap > y && qx < x + w + gap && qx + q.w > x - gap) return true;
  }
  return false;
}
function yolculukEngelKesisir(x, y, w, h, gap) {
  const L = [game.walls, game.waters, game.spikes, game.lavas];
  for (let j = 0; j < 4; j++) {
    const a = L[j];
    for (let i = 0, n = a.length; i < n; i++) {
      const o = a[i];
      if (x < o.x + o.w + gap && x + w + gap > o.x && y < o.y + o.h + gap && y + h + gap > o.y && (!o.egik || yolculukEgikSudaMi(o, x, y, w, h, gap))) return true;
    }
  }
  return false;
}

// BAS2: sonuç `${bolum}|${ulke}|${bolge}|${n}` dizgisinin FNV-1a özetiyle birebir aynı; yalnız önek (bolum|ulke|bolge|) her
// çağrıda yeniden özetlenmez (son önek bellekte), tamsayı n'nin rakamları dizgi kurmadan işlenir (bölüm kurulurken yüz
// binlerce çağrı yapılır).
const _rastOnek = { ok: false, b: undefined, u: undefined, z: undefined, h: 0 };
function yolculukRastgele(bolum, ulke, bolge, n) {
  const O = _rastOnek;
  let h;
  if (O.ok && O.b === bolum && O.u === ulke && O.z === bolge) h = O.h;
  else {
    const s = `${bolum}|${ulke}|${bolge}|`;
    h = 2166136261 >>> 0;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    O.ok = true; O.b = bolum; O.u = ulke; O.z = bolge; O.h = h;
  }
  if (Number.isInteger(n) && n >= 0 && n < 1e15) {
    let k = 1;
    while (k * 10 <= n) k *= 10;
    for (; k >= 1; k = Math.floor(k / 10)) {
      h ^= 48 + (Math.floor(n / k) % 10); h = Math.imul(h, 16777619) >>> 0;
    }
  } else {
    const s = String(n);
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  }
  return ((h >>> 0) % 1000000) / 1000000;
}

// KPR2: kemerin ayakları arasındaki güvenli merkez açıklığı (resim genişliğine oran).
// Alt cephedeki alfa boşluğu ölçülerek, asimetrik kemerlerde dar taraf esas alındı.
const KOPRU_KEMER_ORANI = {
  "yolA-K-kopru-acik": .25, "yolA-KS-kopru-acik": .24,
  "yolA-GDA-kopru-acik": .40, "yolA-KP-kopru-acik": .38,
};
// Geçit nehri eğrisi: resmin tamamı ve 24 px pay boyunca düz; sonra smoothstep ile kıvrılır.
function yolculukGecitEgri(z, bolum, ulke) {
  const A = YOLCULUK_AYAR, g = z.gate;
  if (bolum == null) bolum = (typeof game !== "undefined" && game.level) || 1;
  if (ulke == null) ulke = yolculukUlkeKodu();
  const merkez = (g.x0 + g.x1) / 2;
  const adet = 2 + Math.floor(yolculukRastgele(bolum, ulke, z.i, 210) * 2); // 2 ya da 3
  const toplamAmp = 55 + yolculukRastgele(bolum, ulke, z.i, 211) * 30;      // 55-85 px
  const oranlar = adet === 2 ? [0.85, 0.15] : [0.7, 0.2, 0.1];
  const parcalar = [];
  for (let k = 0; k < adet; k++) {
    parcalar.push({
      amp: toplamAmp * oranlar[k],
      dalga: 220 + yolculukRastgele(bolum, ulke, z.i, 220 + k) * 200, // 220-420 px
      faz: yolculukRastgele(bolum, ulke, z.i, 240 + k) * Math.PI * 2,
    });
  }
  const yumusak = (t) => t * t * (3 - 2 * t);
  const anahtar = yolculukKopruTabloAnahtari();
  const K = yolculukKopruKutu(anahtar, merkez, g.cy);
  const duzUst = Math.min(K.y, g.bridgeY0) - 24;
  const duzAlt = Math.max(K.y + K.h, g.bridgeY1) + 24;
  const archHalf = K.w * (KOPRU_KEMER_ORANI[anahtar] || .45) / 2;
  // Bank çizgisinin dışa taşan 7,5 px'lik kısmı da açıklığın içinde kalır.
  const kopruYarim = Math.min(A.gateW / 2, archHalf - 8);
  const gecis = (y) => yumusak(Math.max(0, Math.min(1, Math.max(duzUst - y, y - duzAlt) / 100)));
  const yari = (y) => kopruYarim + (A.gateW / 2 - kopruYarim) * gecis(y);
  const offset = (y) => {
    const k = gecis(y);
    if (k === 0) return 0;
    let s = 0;
    for (const p of parcalar) s += p.amp * Math.sin((2 * Math.PI * (y - g.cy)) / p.dalga + p.faz);
    return s * k;
  };
  if (z.kaos) { // KAO1: düzensiz sınır (ulke-kaos.js); köprünün altında yine düz
    const { x, r } = z.kaos, oku = window.kaosOku;
    return { merkez, yarim: A.gateW / 2, egim: z.egim, kaos: true, archHalf, duzUst, duzAlt, offset: (y) => (gecis(y) === 0 ? 0 : oku(x, y)),
      yari: (y) => { const k = gecis(y); return kopruYarim + (k ? (Math.max(A.gateW / 2, oku(r, y)) - kopruYarim) * k : 0); } };
  }
  if (z.egim) return egikNehirEgrisi(z.egim, { merkez, yarim: A.gateW / 2, yari, offset, archHalf, duzUst, duzAlt }, gecis); // EGK1
  return { merkez, yarim: A.gateW / 2, yari, offset, archHalf, duzUst, duzAlt };
}

// EGK1 (27 Aralık 2026, Mahmut: "Haritaları illa düşey bölmene gerek yoktu ... çeşitli açılar da olabilir"): eğik geçit nehri. Köprünün
// altında düz (köprü hep soldan sağa geçilir), dışında dx/dy = egim ile eğilir; akışa dik genişlik ve kıvrım korunur.
function egikNehirEgrisi(egim, e, gecis) {
  const buyut = Math.sqrt(1 + egim * egim);
  const uz = (y) => (y < e.duzUst ? y - e.duzUst : y > e.duzAlt ? y - e.duzAlt : 0);
  return { ...e, egim, yari: (y) => e.yari(y) * (1 + (buyut - 1) * gecis(y)),
    offset: (y) => { const u = uz(y), a = Math.abs(u); return e.offset(y) * (1 + (buyut - 1) * 0.6) + egim * Math.sign(u) * (a < 100 ? a * a / 200 : a - 50); } };
}
// EGK1: bölgenin iç kutusu (yerleşim adayları bu kutudan seçilir; eğik bölgede bölge denetimi yolculukYasakKutu'dadır)
function yolculukIcKutu(z) {
  return z.ic || { x0: z.x0 + 30, x1: z.gate.x0 - 20, y0: 60, y1: YOLCULUK_AYAR.worldH - 60 };
}
// EGK1: nokta arenanın ya da kapısının yanında mı
function yolculukArenayaYakin(d, x, y) {
  return d.egik ? hangiBolge(x, y) === 7 : x > d.arena.x0 - 140;
}

// 16 px yüksekliğinde yatay dilimler: nehir merkez çizgisini izler (dünya koordinatı)
function yolculukGecitDilimleri(egri) {
  const A = YOLCULUK_AYAR, y0 = 30, y1 = A.worldH - 30, out = [];
  for (let y = y0; y < y1; y += 16) {
    const h = Math.min(16, y1 - y);
    const c = egri.merkez + egri.offset(y + h / 2), yarim = egri.yari(y + h / 2);
    if (egri.egim && (c + yarim < -60 || c - yarim > A.worldW + 60)) { if (egri.kaos) out.push({ x: c < 0 ? -70 : A.worldW + 60, y, w: 4, h }); continue; } // EGK1: dünya dışı (KAO1: dilim sırası bozulmasın)
    out.push({ x: c - yarim, y, w: yarim * 2, h });
  }
  return out;
}

// Nehirdeki küçük seviye düşmeleri (şelale): tohumlu, köprüden ve birbirinden en az 200 px uzak.
// 90..910 aralığında 205 px'lik yuvalardan seçilir; böylece her geçitte 2-3 düşme garanti edilir.
function yolculukGecitDusmeleri(egri, z, bolum, ulke) {
  if (egri.egim) return []; // EGK1: şelale resmi yalnız aşağı akan nehre uyar
  const A = YOLCULUK_AYAR, g = z.gate;
  const adet = 2 + Math.floor(yolculukRastgele(bolum, ulke, z.i, 300) * 2);
  const alt = 90, ust = A.worldH - 30 - 60;
  const yuvalar = [];
  for (let y = alt; y <= ust + 0.01; y += 205) {
    if (Math.abs(y - g.cy) < 201) continue; // köprüden en az 200 px (+1 px jitter payı)
    yuvalar.push(y);
  }
  const sira = yuvalar.map((y, k) => ({ y, r: yolculukRastgele(bolum, ulke, z.i, 300 + k) }));
  sira.sort((a, b) => a.r - b.r);
  const out = [];
  for (let k = 0; k < adet && k < sira.length; k++) {
    const j = (yolculukRastgele(bolum, ulke, z.i, 340 + k) - 0.5) * 2;
    const y = Math.max(alt, Math.min(ust, sira[k].y + j));
    const c = egri.merkez + egri.offset(y);
    out.push({ y, x: c, yarim: egri.yari(y), tohum: yolculukRastgele(bolum, ulke, z.i, 360 + k) });
  }
  out.sort((a, b) => a.y - b.y);
  return out;
}

// Kıyı süsleri (DSU1): kamış, çakıl, dal, çiçek bankta; nilüfer (2) ve yosunlu kaya (4) su içinde.
// Tohum bölüm/ülke/bölge; köprüden 120 px, şelaleden 40 px uzak; aralarında en az 40 px. Görsel only.
function yolculukGecitSuslari(z, egri, dilimler, bolum, ulke) {
  if (bolum == null) bolum = (typeof game !== "undefined" && game.level) || 1;
  if (ulke == null) ulke = yolculukUlkeKodu();
  if (window.UlkeHarita && window.UlkeHarita.acik) return window.UlkeHarita.dereSus(z, egri, bolum, ulke); // DSU2
  const g = z.gate, drops = z._gecitDusmeler || [], out = [];
  const rnd = (n) => yolculukRastgele(bolum, ulke, z.i, n);
  const dilim = (y) => {
    let son = dilimler[0];
    for (const q of dilimler) { if (y >= q.y && y < q.y + q.h) return q; if (q.y < y) son = q; }
    return son;
  };
  const uygun = (x, y) => {
    if (Math.abs(y - g.cy) < 120) return false;
    for (const d of drops) if (Math.abs(y - d.y) < 40) return false;
    for (const s of out) if (Math.hypot(s.x - x, s.y - y) < 40) return false;
    return true;
  };
  const yerlestir = (kind, su) => {
    for (let t = 0; t < 90; t++) {
      const n = 400 + out.length * 3 + t;
      const y = 50 + rnd(n) * 900;
      const q = dilim(y), c = egri.merkez + egri.offset(y), yarim = egri.yari(y);
      const sol = rnd(n + 1) < 0.5, ic = 8 + rnd(n + 2) * 12;
      // Komşu dilimler 16 px'lik sınırlarda taşabildiği için yakın dilimlerin birleşimi kullanılır.
      let enSol = Infinity, enSag = -Infinity;
      for (const q2 of dilimler) {
        if (y <= q2.y - 2 || y >= q2.y + q2.h + 2) continue;
        if (q2.x < enSol) enSol = q2.x;
        if (q2.x + q2.w > enSag) enSag = q2.x + q2.w;
      }
      let x;
      if (su) {
        x = sol ? c - yarim + ic : c + yarim - ic;
        const alt = enSol + 3, ust = enSag - 3; // çarpışma birleşiminin içinde kal
        if (x < alt || x > ust) x = sol ? alt : ust;
      } else {
        x = sol ? c - yarim - ic : c + yarim + ic;
        if (sol) x = Math.min(x, enSol - ic); else x = Math.max(x, enSag + ic);
      }
      if (!uygun(x, y)) continue;
      out.push({ kind, x, y, size: 34 + rnd(n + 3) * 22 });
      return true;
    }
    return false;
  };
  yerlestir(2, true); yerlestir(2, true); yerlestir(4, true); // 2 nilüfer + 1 yosunlu kaya
  const bankAdet = 7 + Math.floor(rnd(390) * 7); // 7-13 bankta → toplam 10-16
  const turler = [1, 3, 5, 6]; // kamış, çakıl, dal, çiçek
  for (let i = 0; i < bankAdet; i++) yerlestir(turler[Math.floor(rnd(800 + i) * 4) % 4], false);
  return out;
}

// "Hareketi azalt" tercihi (hava.js ile aynı ölçüt)
function yolculukAzHareket() {
  if (typeof animAzHareket === "function") return animAzHareket(); // MediaQueryList önbellekli (her kare çağrılır)
  try { return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches); }
  catch (e) { return false; }
}

function yolculukDuzeni() {
  const A = YOLCULUK_AYAR;
  const bolum = (typeof game !== "undefined" && game.level) || 1;
  const ulke = yolculukUlkeKodu();
  const zones = [];
  for (let i = 1; i <= A.zoneCount; i++) {
    const x0 = A.startW + (i - 1) * A.zoneW, x1 = A.startW + i * A.zoneW;
    const off = (yolculukRastgele(bolum, ulke, i, 1) - 0.5) * A.worldH * 0.34;
    const cy = Math.max(A.kenar + A.bridgeW, Math.min(A.worldH - A.kenar - A.bridgeW, A.worldH / 2 + off));
    zones.push({
      i,
      x0, x1,
      gate: { x0: x1 - A.gateW, x1, bridgeY0: cy - A.bridgeW / 2, bridgeY1: cy + A.bridgeW / 2, cy },
    });
  }
  return {
    zones,
    arena: { x0: A.startW + A.zoneCount * A.zoneW, x1: A.worldW },
    start: { x0: 0, x1: A.startW },
  };
}

function hangiBolge(x) {
  // DON2: sınırlar yalnız YOLCULUK_AYAR'dan gelir (yolculukDuzeni ile aynı sayılar). Eskiden her çağrıda (kare başına
  // birkaç kez) bütün düzen yeniden kurulup atılıyordu: 6 bölge nesnesi ve 6 metin özeti.
  const A = YOLCULUK_AYAR;
  if (x < A.startW) return 0;
  if (x >= A.startW + A.zoneCount * A.zoneW) return 7;
  const i = 1 + Math.floor((x - A.startW) / A.zoneW);
  return Math.max(1, Math.min(A.zoneCount, i));
}

// ULK1: arenanın orta yüksekliği; ülke haritası kaydırabilir, verilmezse haritanın ortası
function yolculukOrtaY() { return YOLCULUK_AYAR.ortaY || YOLCULUK_AYAR.worldH / 2; }

function yolculukBaslangic() {
  return { x: YOLCULUK_AYAR.startW / 2, y: YOLCULUK_AYAR.worldH / 2 };
}

// GOR1C: normal oyun temasının (1-6) yol parçası resmi; Dünya Turu'nda ya da resim yoksa null (bugünkü çizim kalır)
function yolculukTemaParca(parca) {
  if (typeof game === "undefined" || !game) return null;
  try {
    if (game.dunyaTuru) {
      const u = typeof turUlkesi === "function" ? turUlkesi() : null;
      if (!u) return null;
      if (parca === "kopru-acik" || parca === "kopru-kapali" || parca === "arena") {
        const k = `yolA-${u.aile}-${parca}`;
        return (typeof gorsel === "function" && gorsel(k)) ? k : null;
      }
      return null;
    }
    let n = 1;
    const th = typeof getTheme === "function" ? getTheme() : null;
    if (th && typeof LEVEL_THEMES !== "undefined") { const i = LEVEL_THEMES.indexOf(th); if (i >= 0) n = i + 1; }
    const k = `yol${n}-${parca}`;
    return (typeof gorsel === "function" && gorsel(k)) ? k : null;
  } catch (e) { return null; }
}

// Hayalet yuvası türleri: tema/ülke ailesine göre tohumlu seçilir (KAY1)
function yolculukYuvaTurleri() {
  let u = null;
  try { u = typeof turUlkesi === "function" ? turUlkesi() : null; } catch (e) { u = null; }
  if (u) {
    // YUV4: ülkeye özel 4 yuva (yuva-<kod>-<1..4>). Havuz resim LİSTESİNDEN kurulur (yükleme durumundan değil): harita her cihazda aynı
    // kalır. Resimler tembel yüklenir; gelene dek çizim eski genel türün kod çizimini kullanır. Liste yoksa eski genel türler.
    const ozel = [];
    if (typeof GORSEL_LISTESI === "object" && GORSEL_LISTESI && u.kod) {
      for (let n = 1; n <= 4; n++) if (GORSEL_LISTESI[`yuva-${String(u.kod).toLowerCase()}-${n}`]) ozel.push(`${String(u.kod).toLowerCase()}-${n}`);
    }
    if (ozel.length) { ozel.dagit = true; return ozel; }
    if (u.aile === "SV" || u.aile === "GDA" || u.aile === "KA") return ["magara", "kovuk"];
    return ["mezarlik", "izbe", "kuyu"];
  }
  const i = (((game && game.level ? game.level - 1 : 0) % 6) + 6) % 6;
  if (i === 0) return ["mezarlik", "izbe"];
  if (i === 1) return ["magara", "kovuk"];
  if (i === 2) return ["magara", "izbe"];
  if (i === 3) return ["magara"];
  if (i === 4) return ["magara", "mezarlik"];
  return ["magara"];
}

// Yuvanın ağzı: hayaletler bu noktada belirir (yuvanın gövdesi katı engeldir, ağız yürünebilir)
function yolculukYuvaAgzi(y) {
  return { x: y.x, y: y.y + y.r + 16 };
}

function dunyaBoyutunuAyarla() {
  if (typeof game === "undefined") return;
  if (yolculukAcik()) { game.worldW = YOLCULUK_AYAR.worldW; game.worldH = YOLCULUK_AYAR.worldH; }
  else { game.worldW = SBT.dunyaW; game.worldH = SBT.dunyaH; }
}

// Kapalı köprünün engeli: şerit boyunca, köprü genişliğinde bir kutu
function yolculukKopruKapaliNokta(x, y, r) {
  if (!yolculukAcik() || !game || !game.kopruAcik || !game._yolculukDuzen) return false;
  const zones = game._yolculukDuzen.zones;
  for (let i = 0; i < zones.length; i++) {
    if (game.kopruAcik[i]) continue;
    const g = zones[i].gate;
    if (x > g.x0 - 6 - r && x < g.x1 + 6 + r && y > g.bridgeY0 - r && y < g.bridgeY1 + r) return true;
  }
  return false;
}

// K5: x, kilitli herhangi bir geçidin dikey şeridinde mi (x0 - 6 - r .. x1 + 6 + r, bütün harita yüksekliği)
function yolculukKapaliGecitSeridi(x, r, y) {
  if (!yolculukAcik() || typeof game === "undefined" || !game || !game.kopruAcik || !game._yolculukDuzen) return false;
  const zones = game._yolculukDuzen.zones;
  r = r || 0;
  for (let i = 0; i < zones.length; i++) {
    if (game.kopruAcik[i]) continue;
    const g = zones[i].gate, e = zones[i]._gecitEgri;
    if (e && e.egim) { if (Math.abs(x - e.merkez - e.offset(y)) < e.yari(y) + 6 + r) return true; continue; } // EGK1
    if (x > g.x0 - 6 - r && x < g.x1 + 6 + r) return true;
  }
  return false;
}

// (x, y) kapalı köprünün kutusunda mı (çizim ve sınama için)
function yolculukKopruKapali(i) {
  return !!(game && game.kopruAcik && !game.kopruAcik[i]);
}

function yolculukKopruAc(i) {
  if (!yolculukAcik() || !game || !game.kopruAcik || i < 0 || i >= game.kopruAcik.length) return false;
  if (game.kopruAcik[i]) return false;
  game.kopruAcik[i] = true;
  game._kopruAnim = game._kopruAnim || {};
  game._kopruAnim[i] = 0.6;
  game._kilitAcilis = game._kilitAcilis || {}; // KLT1: kilit açılma görseli (yalnız görüntü; oyun durumuna girmez)
  game._kilitAcilis[i] = performance.now();
  try {
    if (typeof audio !== "undefined") {
      if (!(audio.hikayeSes && audio.hikayeSes("kopru-ac"))) {
        if (typeof audio.unlock === "function") audio.unlock();
        else if (typeof audio.levelUp === "function") audio.levelUp();
      }
    }
  } catch (e) { /* ses yoksa sessiz */ }
  // BUF1: dar bildirim şeridi, köprü resmiyle (ilerleme çubuğunun altı; oyun alanını kapatmaz)
  if (typeof showBanner === "function") {
    let tk = null;
    if (window.UlkeHarita && window.UlkeHarita.dagMi && window.UlkeHarita.dagMi(i)) { showBanner(t("🚪 Kapı açıldı!").replace(/^🚪\s*/u, ""), "yol-cubuk-kilit", "🚪"); return true; } // DAG1
    try { tk = yolculukTemaParca("kopru-acik"); } catch (e) { tk = null; }
    showBanner(t("🌉 Köprü açıldı!").replace(/^🌉\s*/u, ""), tk || "kopru-acik", "🌉");
  } else if (typeof showToast === "function") showToast(t("🌉 Köprü açıldı!"));
  return true;
}

function yolculukGuncelle(dt) {
  if (!game || !game._kopruAnim) return;
  for (const k in game._kopruAnim) game._kopruAnim[k] = Math.max(0, game._kopruAnim[k] - dt);
}

// Canlı oyuncuların konumları: kurucu kendi oyuncusunu ve çevrimiçi öbür oyuncuları bilir
function yolculukCanliKonumlar() {
  const k = [];
  if (game && game.player && !game.player.dead) k.push({ x: game.player.x, y: game.player.y });
  if (typeof online !== "undefined" && online && online.mode === "host") {
    for (const rp of Object.values(online.remotePlayers || {})) {
      if (rp && !rp.dead && !rp.magarada && Number.isFinite(rp.x) && Number.isFinite(rp.y)) k.push({ x: rp.x, y: rp.y });
    }
  }
  return k;
}

const YOLCULUK_ARENA_BEKLEME_MS = 10000;
// Arenaya ilk canlı oyuncu girince 10 sn geri sayım başlar; 10/5/3 sn kala küçük bildirim (kurucu ve istemci)
function yolculukArenaToastKontrol() {
  if (!game || game._arenaBossDurum !== 1) return;
  const n = Math.ceil((game._arenaBekleme || 0) / 1000);
  if ((n === 10 || n === 5 || n === 3) && game._arenaSonToast !== n) {
    game._arenaSonToast = n;
    if (typeof showToast === "function") showToast(t("👑 Boss {n} sn içinde geliyor", { n }));
  }
}

// Arena: bütün canlı oyuncular içerideyse hemen, değilse ilk girenden 10 sn sonra boss gelir
function yolculukArenaGuncelle(dt) {
  if (!game || game.bossDefeated) return;
  if (game._arenaBossDurum === 2 || game.ghosts.some((g) => g.isBoss)) return;
  const canli = yolculukCanliKonumlar();
  if (!canli.length) return;
  const icerde = canli.filter((p) => hangiBolge(p.x, p.y) === 7).length;
  if (!icerde) return;
  if (game._arenaBossDurum !== 1) {
    game._arenaBossDurum = 1;
    game._arenaBekleme = YOLCULUK_ARENA_BEKLEME_MS;
    game._arenaSonToast = null;
  }
  if (icerde === canli.length) { // herkes içeride: beklemeden gelsin
    game._arenaBossDurum = 2;
    game._arenaBekleme = 0;
    if (typeof spawnBoss === "function") spawnBoss();
    return;
  }
  game._arenaBekleme = Math.max(0, (game._arenaBekleme || 0) - dt * 1000);
  if (game._arenaBekleme <= 0) { // ilk girenden 10 sn sonra
    game._arenaBossDurum = 2;
    if (typeof spawnBoss === "function") spawnBoss();
    return;
  }
  yolculukArenaToastKontrol();
}

// KPR-SRV: sunucu bölgede canlı hayalet sayarken (bolgeCanli > 0) yerelde hayalet kalmadıysa ilerleme izlenir: bolgeCanli azalması
// ya da görünen sunucu hayaletinin hp'sinin düşmesi. İlerlemesiz geçen oyun süresi (dt) eşiği aşınca true döner (bölge temiz sayılır).
// Görünen sunucu hayaleti yoksa eşik KPR_SRV_GORUNMEZ, varsa KPR_SRV_BEKLE. Bölge değişince sayaç sıfırlanır.
const KPR_SRV_BEKLE = 20, KPR_SRV_GORUNMEZ = 10;
function yolculukKprSrvSure(z, sc, dt) {
  let S = game._kprSrv;
  if (!S || S.z !== z) S = game._kprSrv = { z, sure: 0, canli: sc, hp: new Map() };
  let ilerleme = sc < S.canli;
  S.canli = sc;
  const hp = new Map();
  let gorunen = 0;
  for (const g of game.ghosts) {
    if (!g.sunucu || g.isBoss || g.bolge !== z) continue;
    gorunen++;
    if (!Number.isFinite(g.hp)) continue;
    const k = g.id != null ? "i" + g.id : g, onceki = S.hp.get(k);
    if (onceki != null && g.hp < onceki) ilerleme = true;
    hp.set(k, g.hp);
  }
  S.hp = hp;
  if (ilerleme) S.sure = 0;
  S.sure += Math.max(0, dt || 0);
  return S.sure >= (gorunen ? KPR_SRV_BEKLE : KPR_SRV_GORUNMEZ);
}

// KIS1: oyuncu ayrılınca bitmemiş bölgelerin kotası kalan kişiye göre iner (geri dönerse bölüm başındaki sayıya kadar çıkar); sonradan
// giren oyuncu yeni kotayı bir sonraki bölümde getirir. Kota yalnız kurucuda işler.
// Bekçi: sunucunun kotası bizimkinden küçük kalmışsa (kurucu devri, eski sürüm kurucu) doğum durur ve köprü hiç açılmazdı; tek kişilik
// sayı doğmuş, sağ hayalet kalmamış ve KIS_BEKLE sn yeni hayalet gelmemişse bölge tamam sayılır.
const KIS_BEKLE = 8;
function yolculukKotaGuncelle(dt) {
  if (typeof online === "undefined" || online.mode !== "host" || !game.bolgeKotaIlk) return;
  const k = kisiCarpani();
  for (let z = 1; z <= YOLCULUK_AYAR.zoneCount; z++) {
    if (!game.bolgeTemiz[z] && game.bolgeKotaIlk[z]) game.bolgeKota[z] = Math.min(game.bolgeKotaIlk[z], Math.round(game.bolgeKotaBaz[z] * k));
  }
  const z = game.bolge, dogan = game.bolgeDogan[z] || 0;
  const srv = window.AgSunucu && AgSunucu.hayaletKipi && AgSunucu.hayaletKipi();
  if (!srv || z >= 7 || dogan < game.bolgeKotaBaz[z] || dogan >= game.bolgeKota[z]
      || AgSunucu.bolgeCanli(z) > 0 || game.ghosts.some((g) => g.bolge === z)) { game._kotaDur = null; return; }
  const d = game._kotaDur;
  if (!d || d.z !== z || d.dogan !== dogan) { game._kotaDur = { z, dogan, t: 0 }; return; }
  d.t += Math.max(0, dt || 0);
  if (d.t >= KIS_BEKLE) { game.bolgeKotaIlk[z] = game.bolgeKota[z] = dogan; game._kotaDur = null; }
}

// Bölgeleri güncelle: kotası dolan ve hayaleti kalmayan bölge temizlenir, köprüsü açılır, sıradaki bölge etkin olur.
// Arena (7): son köprü açıkken canlı oyuncuların hepsi ya da ilk girenden 10 sn sonra boss gelir.
function yolculukBolgeGuncelle(dt) {
  if (!yolculukAcik() || !game || !game._yolculukDuzen || !game.bolgeTemiz) return;
  const A = YOLCULUK_AYAR;
  yolculukKotaGuncelle(dt); // KIS1
  let ilk = 0; // KPR-SRV: etkin (ilk temizlenmemiş) bölge
  for (let z = 1; z <= A.zoneCount; z++) {
    if (game.bolgeTemiz[z]) continue;
    if (!ilk) ilk = z;
    if ((game.bolgeDogan[z] || 0) < (game.bolgeKota[z] || 0)) continue;
    let canli = false, yerel = false;
    for (const g of game.ghosts) if (!g.isBoss && g.bolge === z) { canli = true; if (!g.sunucu) { yerel = true; break; } }
    const srv = typeof online !== "undefined" && online.mode && window.AgSunucu && AgSunucu.hayaletKipi && AgSunucu.hayaletKipi();
    const sc = srv ? AgSunucu.bolgeCanli(z) : 0;
    if (!canli && sc > 0) canli = true; // SRV13
    // KPR-SRV: yalnız kurucuda (konuk köprüyü kurucudan alır); kalan sunucu hayaletleri silinmez
    if (canli && !yerel && sc > 0 && z === ilk && (online.mode === "host" || !online.mode) && yolculukKprSrvSure(z, sc, dt)) {
      canli = false;
      // KPR-SRV: görünen artık sunucu hayaletleri vuruşla silinir (sunucunun hayalet tavanı sonraki bölgeyi tıkamasın)
      if (typeof AgSunucu.vurus === "function") {
        for (const g of game.ghosts.slice()) if (g.sunucu && g.bolge === z && g.hp > 0) AgSunucu.vurus(g, 250);
      }
    }
    if (canli) continue; // SRV13
    game.bolgeTemiz[z] = true;
    yolculukKopruAc(z - 1); // köprü bir daha kapanmaz
  }
  let aktif = 0;
  for (let z = 1; z <= A.zoneCount; z++) if (!game.bolgeTemiz[z]) { aktif = z; break; }
  if (!aktif) aktif = 7;
  game.bolge = aktif;

  if (aktif === 7) yolculukArenaGuncelle(dt);
}

// Yolculuk doğumu: yalnız etkin bölgede (arena ise boss yaşarken eşlik edenler)
function yolculukSpawnGuncelle(dt, spawnInterval, maxGhosts) {
  if (!yolculukAcik() || !game || !game._yolculukDuzen || !game.bolgeKota) return;
  yolculukBolgeGuncelle(dt); // SRV13
  if (typeof online !== "undefined" && online.mode && window.AgSunucu && AgSunucu.hayaletKipi && AgSunucu.hayaletKipi()) return; // SRV13: temel hayalet doğumu sunucuda
  if (game.bossDefeated) return;
  const z = game.bolge;
  if (z >= 7) {
    if (!game.ghosts.some((g) => g.isBoss)) return; // boss ölünce doğum durur
    game.spawnTimer -= dt;
    const cap = Math.floor(maxGhosts / 2);
    if (game.spawnTimer <= 0 && game.ghosts.length < cap) {
      const ar = game._yolculukDuzen.arena;
      spawnGhost({ x0: ar.x0 + 40, x1: ar.x1 - 40, bolge: 7 });
      game.spawnTimer = spawnInterval;
    }
    return;
  }
  const zone = game._yolculukDuzen.zones[z - 1];
  if (!zone) return;
  const konumlar = yolculukCanliKonumlar();
  // Canlı oyunculardan biri bölgenin içindeyse ya da önceki köprü açık ve bölgeye 300 px yakınsa doğum başlar
  let basla = false;
  for (const p of konumlar) {
    if (hangiBolge(p.x, p.y) === z) { basla = true; break; }
    if (game._yolculukDuzen.egik) { // EGK1
      const e = z > 1 && zone.i ? game._yolculukDuzen.zones[z - 2]._gecitEgri : null;
      if (z === 1 || (game.kopruAcik[z - 2] && e && Math.hypot(p.x - e.merkez, p.y - game._yolculukDuzen.zones[z - 2].gate.cy) <= 345)) { basla = true; break; }
      continue;
    }
    if (z === 1) { if (p.x >= zone.x0 - 300) { basla = true; break; } }
    else if (game.kopruAcik[z - 2]) {
      const uzak = Math.max(zone.x0 - p.x, p.x - zone.x1, 0);
      if (uzak <= 300) { basla = true; break; }
    }
  }
  if (!basla) return;
  // Geride (önceki temizlenmiş bölgede) canlı oyuncu varsa yanına doğma: yeterince uzak yuva yoksa ertele
  const geride = konumlar.some((p) => { const b = hangiBolge(p.x, p.y); return b >= 1 && b < z; });
  if (geride) {
    const uzak = typeof HAYALET_DOGUM_UZAKLIK === "number" ? HAYALET_DOGUM_UZAKLIK : 320;
    const uygun = (game.yuvalar || []).some((yv) => {
      if (yv.bolge !== z || yv.ulasilir === false) return false;
      const agiz = typeof yolculukYuvaAgzi === "function" ? yolculukYuvaAgzi(yv) : { x: yv.x, y: yv.y };
      return konumlar.every((p) => Math.hypot(agiz.x - p.x, agiz.y - p.y) >= uzak);
    });
    if (!uygun) return;
  }
  game.spawnTimer -= dt;
  if (game.spawnTimer <= 0 && game.ghosts.length < maxGhosts && (game.bolgeDogan[z] || 0) < game.bolgeKota[z]) {
    spawnGhost(zone.ic ? { x0: zone.ic.x0, x1: zone.ic.x1, bolge: z, egik: true } : { x0: zone.x0 + 20, x1: Math.min(zone.gate.x0 - 20, (zone.gecitSol ?? zone.gate.x0) - 30), bolge: z });
    game.bolgeDogan[z] = (game.bolgeDogan[z] || 0) + 1;
    if (typeof elitDogumKontrol === "function") elitDogumKontrol(z, game.ghosts[game.ghosts.length - 1]); // BEC1: bölgeye bir elit
    game.spawnTimer = spawnInterval;
  }
}

// Bir engel köprü ağzına / geçit şeridine / bölgenin yürüme koridoruna değiyor mu
function yolculukYasakKutu(x, y, w, h, duzen, zone, oncekiCy) {
  const A = YOLCULUK_AYAR, g = zone.gate;
  const kesisir = (b) => x < b.x1 && x + w > b.x0 && y < b.y1 && y + h > b.y0;
  // Geçit şeridi ve iki ağzı
  if (kesisir({ x0: g.x0 - A.agizBos, x1: g.x1, y0: 0, y1: A.worldH })) return true;
  if (kesisir({ x0: g.x1, x1: g.x1 + A.agizBos, y0: 0, y1: A.worldH })) return true;
  // Bir önceki geçidin arkası: bölgenin sol kenarındaki 160 px
  if (kesisir({ x0: zone.x0, x1: zone.x0 + A.agizBos, y0: 0, y1: A.worldH })) return true;
  // Bölgenin yürüme koridoru: soldan sağa köprü ağzına
  const ax = zone.x0 + 20, ay = oncekiCy;
  const bx = g.x0, by = g.cy;
  const dx = bx - ax, dy = by - ay, uz = Math.hypot(dx, dy) || 1;
  const cx = x + w / 2, cy = y + h / 2;
  const t = Math.max(0, Math.min(1, ((cx - ax) * dx + (cy - ay) * dy) / (uz * uz)));
  const enYakin = Math.hypot(cx - (ax + dx * t), cy - (ay + dy * t));
  if (enYakin < A.koridor + Math.max(w, h) / 2) return true;
  return false;
}

// YER1: ChatGPT harita yerleşim şablonları (gorsel/hamyerlesim -> yerlesim-sablonlari.js)
function yolculukSablonlari() {
  try { return (typeof window !== "undefined" && Array.isArray(window.YERLESIM_SABLONLARI)) ? window.YERLESIM_SABLONLARI : []; }
  catch (e) { return []; }
}

function yolculukSablonUygun(y, i) {
  if (!y || !Array.isArray(y.uygun)) return false;
  const u = y.uygun;
  if (i === 7) return u.indexOf("arena") >= 0;
  if (i === 1) {
    const varMi = yolculukSablonlari().some((s) => s && Array.isArray(s.uygun) && s.uygun.indexOf("baslangic") >= 0);
    return varMi ? u.indexOf("baslangic") >= 0 : u.indexOf("her") >= 0;
  }
  const ruh = i <= 2 ? ["sakin"] : i <= 4 ? ["dar", "kalabalik"] : ["gizemli"];
  return ruh.some((t) => u.indexOf(t) >= 0) || u.indexOf("her") >= 0;
}

// Tohumlu şablon seçimi (bölge başına); aynı şablon üst üste iki bölgeye gelmez
function yolculukSablonSec(bolum, ulke, i, oncekiId) {
  const hepsi = yolculukSablonlari();
  if (!hepsi.length) return null;
  let havuz = hepsi.filter((y) => yolculukSablonUygun(y, i));
  if (!havuz.length) return null;
  if (havuz.length > 1 && oncekiId) {
    const kalan = havuz.filter((y) => y.id !== oncekiId);
    if (kalan.length) havuz = kalan;
  }
  const r = yolculukRastgele(bolum, ulke, i, 4242);
  return havuz[Math.min(havuz.length - 1, Math.floor(r * havuz.length))];
}

// Normalize şablonu bölge iç dikdörtgenine eşle (u yatay; istenirse aynalanır)
function yolculukSablonYerle(y, x0, x1, ayna) {
  const A = YOLCULUK_AYAR, W = Math.max(1, x1 - x0), H = A.worldH - 140;
  const mx = (u) => x0 + (ayna ? 1 - u : u) * W;
  const my = (v) => 70 + v * H;
  const ogeler = [];
  const meydanlar = [];
  for (const o of (y.ogeler || [])) {
    if (!o) continue;
    if (o.tip === "meydan") { meydanlar.push({ x: mx(o.u), y: my(o.v), r: (o.r || 0.1) * W }); continue; }
    const e = { tip: o.tip, x: mx(o.u), y: my(o.v), adet: o.adet || 0 };
    if (o.tip === "gol" || o.tip === "anit" || o.tip === "obje" || o.tip === "duvar") {
      e.w = o.w * W; e.h = o.h * H;
    }
    ogeler.push(e);
  }
  // Patika noktaları bölge kenarlarından içeride kalır: geçit nehri kıvrımlıdır, geçide yakın nokta patikayı nehre sokar
  const yx = (x) => Math.max(x0 + 40, Math.min(x1 - 120, x));
  const yol = Array.isArray(y.yol) ? y.yol.map((p) => ({ x: yx(mx(p[0])), y: my(p[1]) })) : [];
  if (ayna) yol.reverse(); // aynalı şablonda da patika soldaki girişten sağdaki geçide gider (yoksa bölgeyi zikzakla keser)
  return { id: y.id, ogeler, meydanlar, yol };
}

// Şablonun meydanı (merkez noktası içinde mi) ya da şablon patikası (w×h kutusu patikanın 40 px yakınında mı): ikisine de
// öğe, göl, yuva ve donatı konmaz; yoksa patika göle girer ya da objeyle kesilir.
function yolculukMeydanda(x, y, z, w = 0, h = 0) {
  if (!z) return false;
  const liste = z._sablonMeydan;
  if (liste && liste.length) for (const m of liste) if (Math.hypot(x - m.x, y - m.y) < m.r) return true;
  const yol = z._sablonYol;
  if (yol && yol.length > 1) {
    // BAS2: patikanın 16 px'lik örnek noktaları bölge başına bir kez çıkarılır (aynı değerler, aynı sıra); her sorguda yeniden
    // hesaplanıp hypot çağrılmaz. Önbellek patika dizisinin kimliğine ve uzunluğuna bağlıdır.
    let ons = z._onbellekMeydan;
    if (!ons || ons.yol !== yol || ons.n !== yol.length) {
      const xs = [], ys = [];
      for (let i = 0; i + 1 < yol.length; i++) {
        const a = yol[i], b = yol[i + 1], n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 16));
        for (let k = 0; k <= n; k++) { xs.push(a.x + (b.x - a.x) * k / n); ys.push(a.y + (b.y - a.y) * k / n); }
      }
      ons = z._onbellekMeydan = { yol, n: yol.length, xs, ys, s: xs.length };
    }
    const pay = 40, x0 = x - w / 2 - pay, x1 = x + w / 2 + pay, y0 = y - h / 2 - pay, y1 = y + h / 2 + pay;
    const xs = ons.xs, ys = ons.ys;
    for (let i = 0, s = ons.s; i < s; i++) {
      const px = xs[i], py = ys[i];
      if (px > x0 && px < x1 && py > y0 && py < y1) return true;
    }
  }
  return false;
}

// Ülkenin etkin yapı tablosu; eksik görseller varsa eski yerleşim kullanılır.
function yapiTablosu(ulke) {
  if (typeof YAPILAR !== "object" || !YAPILAR || typeof GORSEL_LISTESI !== "object" || !GORSEL_LISTESI) return null;
  const t = YAPILAR[ulke];
  if (!Array.isArray(t) || !t.length) return null;
  return t.every((s) => s && typeof s.anahtar === "string" && s.anahtar && typeof s.resim === "string" && s.resim
    && s.boy > 0 && GORSEL_LISTESI[s.resim] && GORSEL_LISTESI[s.resim][0] > 0 && GORSEL_LISTESI[s.resim][1] > 0) ? t : null;
}

// Yapının kaydı, tablonun etkinliğinden bağımsız olarak bulunur.
function yapiKaydi(anahtar) {
  if (typeof anahtar !== "string" || typeof YAPILAR !== "object" || !YAPILAR) return null;
  const t = YAPILAR[anahtar.split("-")[1]];
  return Array.isArray(t) ? t.find((s) => s && s.anahtar === anahtar) || null : null;
}
window.yapiKaydi = yapiKaydi;
window.yapiTablosu = yapiTablosu;

// Yapıları tohumlu sırayla bölgelere dağıt.
function yapiBolgeEslemesi(bolum, ulke) {
  const tablo = yapiTablosu(ulke);
  if (!tablo) return null;
  const sirali = tablo.map((s, j) => ({ s, j, r: yolculukRastgele(bolum, ulke, 0, 8800 + j) }))
    .sort((a, b) => a.r - b.r || a.j - b.j);
  const dizi = [null];
  for (let i = 1; i <= YOLCULUK_AYAR.zoneCount; i++) dizi[i] = sirali[(i - 1) % sirali.length].s;
  return dizi;
}

// Çizim yüksekliğinden çarpışma kutusunu hesapla.
function yapiKutuBoyu(satir) {
  const d = GORSEL_LISTESI[satir.resim], ar = d[0] / d[1];
  const h = Math.max(8, Math.floor(satir.boy / 1.15));
  return { w: Math.max(8, Math.floor(h * ar)), h };
}

// Korumalı yapının 300 px'lik koruma alanı dört yuvaya yer bıraksın diye önce köşeleri dene.
// Sonra şablon öğelerini, ardından tohumlu boş yerleri dene.
function yolculukYapiKoy(i, z, satir, harita, arac) {
  const A = YOLCULUK_AYAR, { w, h } = yapiKutuBoyu(satir), bas = yolculukBaslangic();
  const { icX0, icX1 } = arac;
  const dene = (cx, cy) => {
    if (icX1 - w < icX0) return false;
    const x = Math.max(icX0, Math.min(icX1 - w, cx - w / 2));
    const y = Math.max(70, Math.min(A.worldH - 70 - h, cy - h / 2));
    if (yolculukMeydanda(x + w / 2, y + h / 2, z, w, h)) return false;
    if (yolculukYasakKutu(x, y, w, h, arac.d, z, arac.oncekiCy) || arac.cak(x, y, w, h, 20)) return false;
    if (bas.x >= x - 80 && bas.x <= x + w + 80 && bas.y >= y - 80 && bas.y <= y + h + 80) return false;
    const kayit = { x, y, w, h, tur: "obje1", anahtar: satir.anahtar };
    const kutu = yolculukCizilenKutu(kayit, "obje1", arac.temaK);
    if (arac.cizCak(kutu, "yapi", true)) return false;
    game.walls.push(kayit);
    arac.cizEkle(kutu, "yapi", kayit);
    return kayit;
  };
  if (satir.koruma) {
    const xSol = icX0 + 130 + w / 2, xSag = icX1 - 140 - w / 2;
    const yUst = 70 + h / 2, yAlt = A.worldH - 70 - h / 2;
    const koseler = [[xSol, yUst], [xSag, yUst], [xSol, yAlt], [xSag, yAlt]];
    const sira = [0, 1, 2, 3].map((k) => ({ k, r: yolculukRastgele(arac.bolum, arac.ulke, i, 8850 + k) }));
    sira.sort((a, b) => a.r - b.r || a.k - b.k);
    for (const { k } of sira) {
      const kayit = dene(...koseler[k]);
      if (kayit) return kayit;
    }
  }
  if (harita) {
    for (const tip of ["anit", "obje"]) {
      for (const o of harita.ogeler) {
        if (o.tip !== tip) continue;
        const kayit = dene(o.x, o.y);
        if (kayit) { o.yapiAldi = true; return kayit; }
      }
    }
  }
  const R = (n) => yolculukRastgele(arac.bolum, arac.ulke, i, n);
  for (let deneme = 0; deneme < 400; deneme++) {
    const cx = icX0 + w / 2 + R(8900 + deneme * 2) * Math.max(0, icX1 - icX0 - w);
    const cy = 70 + h / 2 + R(8901 + deneme * 2) * Math.max(0, A.worldH - 140 - h);
    const kayit = dene(cx, cy);
    if (kayit) return kayit;
  }
  return null;
}

// Tablo resmi bir bölgede en çok bir kez kullanılabilir.
function yapiTurSec(tur, ulke, tablo, sayac) {
  if (!tablo || (tur !== "obje1" && tur !== "obje2")) return tur;
  const uygun = (t) => {
    const anahtar = `ulke-${ulke}-${t === "obje1" ? 1 : 2}`;
    return !tablo.some((s) => s.resim === anahtar) || !(sayac[anahtar] > 0);
  };
  if (uygun(tur)) return tur;
  const oteki = tur === "obje1" ? "obje2" : "obje1";
  return uygun(oteki) ? oteki : "duvar";
}

function yapiTurSay(tur, ulke, tablo, sayac) {
  if (!tablo || (tur !== "obje1" && tur !== "obje2")) return;
  const anahtar = `ulke-${ulke}-${tur === "obje1" ? 1 : 2}`;
  if (tablo.some((s) => s.resim === anahtar)) sayac[anahtar] = (sayac[anahtar] || 0) + 1;
}

// Korunan yapıların merkezine 300 px içinde yuva konmaz.
function yapiKorumaYakin(x, y) {
  return game.walls.some((o) => {
    if (!o.anahtar) return false;
    const s = yapiKaydi(o.anahtar);
    return s && s.koruma && Math.hypot(x - (o.x + o.w / 2), y - (o.y + o.h / 2)) < 300;
  });
}

// Yakındaki yapının etiketi yalnız tuvalde görünür.
const _yapiEtiket = { anahtar: null, alfa: 0, son: 0, ustT: -1e9, ust: 0 };
function yapiEtiketleriCiz(ctx, simdi) {
  if (typeof game === "undefined" || !game || !game.yolculuk || !game.player || !game.walls) {
    if (typeof game !== "undefined" && game) game._yapiEtiket = null;
    return;
  }
  const e = _yapiEtiket;
  let yakin = null, uzaklik = Infinity;
  for (const o of game.walls) {
    if (!o.anahtar) continue;
    const b = yolculukCizilenKutu(o, "obje1", typeof o.tema === "string" ? o.tema : yolculukUlkeKodu());
    const dx = Math.max(b.x - game.player.x, 0, game.player.x - b.x - b.w);
    const dy = Math.max(b.y - game.player.y, 0, game.player.y - b.y - b.h);
    const d = Math.hypot(dx, dy);
    if (d <= 140 && d < uzaklik) { yakin = o; uzaklik = d; }
  }
  const dt = Math.max(0, Math.min(0.1, (simdi - e.son) / 1000));
  e.son = simdi;
  if (yakin && e.alfa === 0) e.anahtar = yakin.anahtar;
  const hedef = yakin && yakin.anahtar === e.anahtar ? 1 : 0;
  e.alfa = hedef ? Math.min(1, e.alfa + dt / 0.2) : Math.max(0, e.alfa - dt / 0.2);
  if (e.alfa <= 0) {
    if (!yakin) e.anahtar = null;
    game._yapiEtiket = null;
    return;
  }
  const anahtar = e.anahtar, s = yapiKaydi(anahtar);
  const o = yakin && yakin.anahtar === anahtar ? yakin : game.walls.find((q) => q.anahtar === anahtar);
  if (!s || !o) { game._yapiEtiket = null; return; }
  const kutu = yolculukCizilenKutu(o, "obje1", typeof o.tema === "string" ? o.tema : yolculukUlkeKodu());
  const metin = s.sehir ? `${s.ad} · ${s.sehir}` : s.ad;
  if (simdi - e.ustT >= 500) {
    e.ustT = simdi;
    e.ust = 0;
    try {
      if (typeof document !== "undefined") {
        for (const el of document.querySelectorAll(".hud > *")) {
          const r = el.getBoundingClientRect();
          if (r.height > 0) e.ust = Math.max(e.ust, r.bottom);
        }
        e.ust = e.ust / (game.viewScale || 1) + 6;
      }
    } catch (_) { e.ust = 0; }
  }
  ctx.save();
  ctx.font = "700 11px Nunito, \"Baloo Bhaijaan 2\", sans-serif"; // YZA1: yapı adı etiketi küçük ve silik
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  let satirlar = [metin];
  if (ctx.measureText(metin).width + 20 > game.W - 16 && s.sehir) satirlar = [s.ad, s.sehir];
  const w = Math.max(...satirlar.map((t) => ctx.measureText(t).width)) + 14, h = satirlar.length * 14 + 6;
  const cx = kutu.x + kutu.w / 2 - game.camera.x;
  const ekranSolX = Math.max(8, Math.min(game.W - 8 - w, cx - w / 2));
  // Üstte yer yoksa etiketi yapının altına yerleştir.
  const dogalY = kutu.y - game.camera.y - 8 - h;
  let ekranUstY = dogalY;
  if (dogalY < e.ust) {
    const altY = kutu.y + kutu.h - game.camera.y + 8;
    ekranUstY = Math.max(e.ust, altY);
  }
  ekranUstY = Math.max(e.ust, Math.min(game.H - h - 8, ekranUstY));
  const x = ekranSolX + game.camera.x, y = ekranUstY + game.camera.y;
  ctx.globalAlpha = e.alfa * 0.7;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, 10);
  else {
    ctx.moveTo(x + 10, y);
    ctx.arcTo(x + w, y, x + w, y + h, 10);
    ctx.arcTo(x + w, y + h, x, y + h, 10);
    ctx.arcTo(x, y + h, x, y, 10);
    ctx.arcTo(x, y, x + w, y, 10);
    ctx.closePath();
  }
  ctx.fillStyle = "rgba(10, 5, 24, 0.42)";
  ctx.fill();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.18)";
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = "#fff";
  satirlar.forEach((t, j) => ctx.fillText(t, x + w / 2, y + 3 + (j + 0.5) * 14));
  ctx.restore();
  game._yapiEtiket = { anahtar, metin, alfa: e.alfa, kutu: { x: ekranSolX, y: ekranUstY, w, h } };
}

// BAS2: harita kurulumu aşamalara bölünmüş bir üreteçtir (yield noktaları bölge sınırlarında): hiçbir adım tek başına ~25 ms'yi
// aşmaz. yolculukHaritaKur eşzamanlı sarmalayıcıdır (hepsini hemen koşturur, sonuç eskisiyle birebir); parçalı yol (startGameParcali,
// nextLevelParcali) adımları kareler arasına dağıtır. Yield yalnız boşa zaman verir, değişken ya da sıra değişmez.
function yolculukHaritaKur() {
  const g = yolculukHaritaKurAdim();
  while (!g.next().done);
}
function* yolculukHaritaKurAdim() {
  const A = YOLCULUK_AYAR, d = yolculukDuzeni();
  const bolum = game.level || 1, ulke = yolculukUlkeKodu();
  game._yolculukDuzen = d;
  if (typeof yuvaCanlilariSifirla === "function") yuvaCanlilariSifirla(); // YUV1: canlı durumları yeni bölümde sıfırlanır
  game.yolculuk = true;
  game.kopruAcik = new Array(A.zoneCount).fill(false);
  game._kopruAnim = {};
  game.bolge = 1; // etkin bölge: en soldaki temizlenmemiş bölge, hepsi bitince 7 (arena)
  game.bolgeKota = {};
  game.bolgeKotaBaz = {}; game.bolgeKotaIlk = {}; game._kotaDur = null; // KIS1
  const kisiK = typeof kisiCarpani === "function" ? kisiCarpani() : 1;
  game.bolgeDogan = {};
  game.bolgeTemiz = {};
  for (let i = 1; i <= A.zoneCount; i++) {
    game.bolgeKotaBaz[i] = A.kota(bolum, i); // KIS1: tek kişilik sayı
    game.bolgeKota[i] = game.bolgeKotaIlk[i] = Math.round(game.bolgeKotaBaz[i] * kisiK);
    game.bolgeDogan[i] = 0;
    game.bolgeTemiz[i] = false;
  }
  game._bolgeBossGeldi = false;
  game._arenaBossDurum = 0;
  game._arenaBekleme = 0;
  game._arenaSonToast = null;
  game._kprSrv = null; // KPR-SRV sayacı yeni haritada sıfırlanır
  game.yuvalar = [];
  game.walls = [];
  game.waters = [];
  game.spikes = [];
  game.lavas = [];
  // Dış sınır (engelBicimleriniKur ilk 4 duvarı sınır sayar)
  game.walls.push({ x: 0, y: 0, w: A.worldW, h: 30 });
  game.walls.push({ x: 0, y: A.worldH - 30, w: A.worldW, h: 30 });
  game.walls.push({ x: 0, y: 0, w: 30, h: A.worldH });
  game.walls.push({ x: A.worldW - 30, y: 0, w: 30, h: A.worldH });
  if (window.UlkeHarita && window.UlkeHarita.acik) window.UlkeHarita.cografyaKur(); // ULK1

  const rnd = (z, n) => yolculukRastgele(bolum, ulke, z, n);
  const cak = (x, y, w, h, gap) => {
    return yolculukEngelKesisir(x, y, w, h, gap);
  };

  // UST1: duvar türü (duvar/obje1/obje2) engelBicimleriniKur'daki kuralla ((indeks + bölüm) % 3) yerleşirken açıkça verilir; böylece
  // çizilen kutu (kule, resim taşması) yerleşim anında bilinir. Duvarlar birbirine 20 px'ten yaklaşmadığı için o kuralın "kesişen iç
  // blok duvar" kolu rastgele duvarda zaten hiç işlemez; yuva kutuları duvarlardan sonra eklendiği için indeks de kaymaz.
  const temaK = (typeof turUlkesi === "function" && turUlkesi()) ? turUlkesi().kod : (((game.level || 1) - 1) % 6 + 6) % 6;
  const sonrakiTur = () => ["duvar", "obje1", "obje2"][(game.walls.length - 4 + bolum) % 3];
  const yapiTablo = yapiTablosu(ulke), yapiEsleme = yapiBolgeEslemesi(bolum, ulke);
  let yapiSayac = {}; // öneri B: bu bölgede çizilen tablo resimleri
  // UST1 çizilen kutu defteri: haritaya konan her şey KONDUĞU ANDA çizilen kutusuyla buraya girer (duvar/obje: yolculukCizilenKutu,
  // göl + 4 px kıyı, diken + 3 px, lav, yuva ± 1,1 r). Her yerleşim döngüsünde aday, çarpışma denetimlerine EK olarak çizilen kutusu
  // defterdekilerle kesişirse reddedilir; döngü sıradaki tohumu dener (adetler kaldırarak değil yeniden deneyerek korunur). Göl-göl
  // kesişmesi serbest (tasarım gereği). Şablonun yuva noktaları önceden "rezerv" girer: rastgele duvar/obje oraya konmaz, yuva
  // oturabilsin (şablonun kendi öğeleri rezervi yok sayar: şablon düzeni öğeyi ve yuvayı birlikte verir).
  const ciz = [];
  const kesis = (a, c) => Math.min(a.x + a.w, c.x + c.w) - Math.max(a.x, c.x) > 2 && Math.min(a.y + a.h, c.y + c.h) - Math.max(a.y, c.y) > 2;
  // cb: adayın çarpışma kutusu. Rezerv yalnız çarpışma kutusu yuvanın kenar payının (c.pay) dışında kalıp çizimi yuvaya binen adayı
  // reddeder; çarpışma kutusu kenar payına giren aday o noktayı yuvaya zaten kapatır (yuva başka yere konur), reddedilmez.
  const cizCak = (b, tip, rezervYok, cb) => ciz.some((c) => !(tip === "gol" && c.tip === "gol")
    && !(c.tip === "rezerv" && (rezervYok || (cb && kesis(cb, c.pay)))) && kesis(b, c));
  const cizEkle = (b, tip, o) => { ciz.push({ x: b.x, y: b.y, w: b.w, h: b.h, tip, o: o || null }); };
  const duvarKutu = (x, y, w, h, tur) => yolculukCizilenKutu({ x, y, w, h }, tur, temaK);

  // Geçit nehirlerinin geometrisi engellerden önce kurulur: çarpışma, çizim ve hayalet doğum sınırı bunu kullanır
  d.zones.forEach((z) => {
    const egri = yolculukGecitEgri(z, bolum, ulke);
    const dilimler = yolculukGecitDilimleri(egri);
    let minX = Infinity, maxX = -Infinity;
    for (const q of dilimler) { if (q.x < minX) minX = q.x; if (q.x + q.w > maxX) maxX = q.x + q.w; }
    z.gecitSol = minX; z.gecitSag = maxX; z._gecitDilimler = dilimler; z._gecitEgri = egri;
    z._gecitDusmeler = yolculukGecitDusmeleri(egri, z, bolum, ulke);
    z._gecitSus = yolculukGecitSuslari(z, egri, dilimler, bolum, ulke); // kıyı süsleri (görsel)
    z._gecitYol = null; // yol/bank/orta önbellekleri harita kurulunca yenilenir
  });

  // YER1: bölge başına şablon seç (şablon yoksa hiçbir şey değişmez)
  const sablonVar = yolculukSablonlari().length > 0;
  const bolgeSablon = {};
  if (sablonVar) {
    let oncekiId = null;
    for (let i = 1; i <= A.zoneCount; i++) {
      const y = yolculukSablonSec(bolum, ulke, i, oncekiId);
      bolgeSablon[i] = y;
      if (y) oncekiId = y.id;
    }
    bolgeSablon[7] = yolculukSablonSec(bolum, ulke, 7, oncekiId);
  }

  let oncekiCy = A.worldH / 2;
  for (let i = 1; i <= A.zoneCount; i++) {
    const z = d.zones[i - 1];
    const { x0: icX0, x1: icX1, y0: icY0, y1: icY1 } = yolculukIcKutu(z); // geçit nehri zaten 160 px ağız bandıyla korunur
    const icW = icX1 - icX0;
    const sablon = bolgeSablon[i] || null;
    const harita = sablon ? yolculukSablonYerle(sablon, icX0, icX1, yolculukRastgele(bolum, ulke, i, 4243) < 0.5) : null;
    z._sablonMeydan = harita ? harita.meydanlar : [];
    z._sablonYol = harita ? harita.yol : null;
    z._sablonYuvalar = harita ? harita.ogeler.filter((o) => o.tip === "yuva") : [];
    z._sablonDonati = [];
    // UST1 rezervi: şablon yuva noktasının çizim alanı (± 1,1 r). Yalnız rastgele duvar/obje uyar: kulesi ya da resmi çarpışma
    // kutusundan çok taşar, yuvanın 24 px kenar payının dışında kalıp yuva resmine binebilir. Göl/diken/lav en çok 4 px taşar, o pay
    // zaten kapsar; onlara rezerv koymak yalnız haritayı şablonsuz hâlinden uzaklaştırır.
    // Yuvanın kendi kurallarıyla hiç oturamayacağı noktaya (meydan/patika, koridor ve geçit ağzı, başlangıca 300 px) rezerv konmaz.
    const basN = yolculukBaslangic();
    for (const p of z._sablonYuvalar) {
      const r = p.r || 34;
      if (yolculukMeydanda(p.x, p.y, z, r * 1.6, r * 1.6) || yolculukYasakKutu(p.x - r * 0.8, p.y - r * 0.8, r * 1.6, r * 1.6, d, z, oncekiCy)) continue;
      if (Math.hypot(p.x - basN.x, p.y - basN.y) < 300) continue;
      const k2 = r * 0.8 + 24; // kaynakDene: çarpışma kutusu ± 0,8 r, kenar payı 24 px
      cizEkle({ x: p.x - r * 1.1, y: p.y - r * 1.1, w: r * 2.2, h: r * 2.2 }, "rezerv");
      ciz[ciz.length - 1].pay = { x: p.x - k2, y: p.y - k2, w: k2 * 2, h: k2 * 2 };
    }
    // Duvarlar / tema objeleri
    const duvarSayi = 3 + Math.floor((i - 1) / 2);
    let k = 0;
    yapiSayac = {};
    if (yapiEsleme && yolculukYapiKoy(i, z, yapiEsleme[i], harita, { d, oncekiCy, icX0, icX1, cak, cizCak, cizEkle, temaK, bolum, ulke })) {
      yapiSayac[yapiEsleme[i].resim] = 1;
      k++;
    }
    if (harita) {
      for (const o of harita.ogeler) {
        if (o.yapiAldi || (o.tip !== "anit" && o.tip !== "obje" && o.tip !== "duvar")) continue;
        if (k >= duvarSayi) break;
        const w = o.tip === "duvar" ? (o.w || 80) : Math.max(60, Math.min(200, o.w || 120));
        const h = o.tip === "duvar" ? (o.h || 120) : Math.max(60, Math.min(200, o.h || 120));
        const x = o.x - w / 2, y = o.y - h / 2;
        if (yolculukMeydanda(o.x, o.y, z, w, h)) continue;
        if (yolculukYasakKutu(x, y, w, h, d, z, oncekiCy) || cak(x, y, w, h, 20)) continue;
        const tur = yapiTurSec(o.tip === "anit" ? "obje1" : o.tip === "obje" ? "obje2" : "duvar", ulke, yapiTablo, yapiSayac), kutu = duvarKutu(x, y, w, h, tur);
        if (cizCak(kutu, "duvar", true)) continue;
        const yeni = { x, y, w, h, tur };
        game.walls.push(yeni); cizEkle(kutu, "duvar", yeni); yapiTurSay(tur, ulke, yapiTablo, yapiSayac);
        k++;
      }
    }
    for (let deneme = 0, sinir = harita ? 280 : 140; k < duvarSayi && deneme < sinir; deneme++) { // şablonda patika da yer tutar
      const w = 80 + rnd(i, k * 3 + deneme * 7) * 100;
      const h = 80 + rnd(i, k * 5 + deneme * 11 + 50) * 100;
      const x = icX0 + rnd(i, k * 13 + deneme * 17 + 1) * Math.max(0, icW - w);
      const y = icY0 + 10 + rnd(i, k * 19 + deneme * 23 + 2) * Math.max(0, icY1 - icY0 - 20 - h);
      if (yolculukMeydanda(x + w / 2, y + h / 2, z, w, h)) continue;
      if (yolculukYasakKutu(x, y, w, h, d, z, oncekiCy) || cak(x, y, w, h, 20)) continue;
      const tur = yapiTurSec(sonrakiTur(), ulke, yapiTablo, yapiSayac), kutu = duvarKutu(x, y, w, h, tur);
      if (cizCak(kutu, "duvar", false, { x, y, w, h })) continue;
      const yeni = { x, y, w, h, tur };
      game.walls.push(yeni); cizEkle(kutu, "duvar", yeni); yapiTurSay(tur, ulke, yapiTablo, yapiSayac);
      k++;
    }
    // Şablon gölü (varsa ve geçerliyse) bugünkü tek gölün yerini alır
    let golKondu = false;
    if (harita) {
      for (const o of harita.ogeler) {
        if (o.tip !== "gol") continue;
        const w = Math.max(80, Math.min(icW - 20, o.w || 130)), h = Math.max(70, Math.min(A.worldH - 160, o.h || 100));
        const x = o.x - w / 2, y = o.y - h / 2;
        if (yolculukMeydanda(o.x, o.y, z, w, h)) continue;
        if (yolculukYasakKutu(x, y, w, h, d, z, oncekiCy) || cak(x, y, w, h, 16)) continue;
        const kutu = { x: x - 4, y: y - 4, w: w + 8, h: h + 8 }; // kıyı şeridi
        if (cizCak(kutu, "gol", true)) continue;
        const yeni = { x, y, w, h };
        game.waters.push(yeni); cizEkle(kutu, "gol", yeni);
        golKondu = true;
        break;
      }
    }
    // Şablon donatı kümelerini tercih noktası olarak sakla (adet kadar)
    if (harita) {
      for (const o of harita.ogeler) {
        if (o.tip !== "donati") continue;
        if (yolculukMeydanda(o.x, o.y, z)) continue;
        const n = Math.max(2, Math.min(5, o.adet || 2));
        for (let q = 0; q < n; q++) z._sablonDonati.push({ x: o.x, y: o.y });
      }
    }
    // Sular: bölge başına TEK büyük göl (kenarlar ×1,3, alan ~1,7 kat; eskiden iki küçük göl vardı; toplam su alanı biraz azalır,
    // yuvalara ve donatılara yer kalır). Büyük hâli sığmazsa o göl eski boyunda kalır.
    for (let k = 0, deneme = 0; k < (golKondu ? 0 : 1) && deneme < (harita ? 160 : 80); deneme++) {
      const w0 = 110 + rnd(i, k * 29 + deneme * 31 + 3) * 80;
      const h0 = 80 + rnd(i, k * 37 + deneme * 41 + 4) * 70;
      let eklendi = false;
      for (const [w, h] of [[w0 * 1.3, h0 * 1.3], [w0, h0]]) {
        const aday = w > w0 ? 40 : 1;
        for (let t = 0; t < aday; t++) {
          const x = icX0 + rnd(i, k * 43 + deneme * 47 + 5 + t * 71) * Math.max(0, icW - w);
          const y = icY0 + 20 + rnd(i, k * 53 + deneme * 59 + 6 + t * 83) * Math.max(0, icY1 - icY0 - 40 - h);
          if (yolculukMeydanda(x + w / 2, y + h / 2, z, w, h)) continue;
          if (yolculukYasakKutu(x, y, w, h, d, z, oncekiCy) || cak(x, y, w, h, 16)) continue;
          const kutu = { x: x - 4, y: y - 4, w: w + 8, h: h + 8 }; // kıyı şeridi
          if (cizCak(kutu, "gol", true)) continue;
          const yeni = { x, y, w, h };
          game.waters.push(yeni); cizEkle(kutu, "gol", yeni);
          k++;
          eklendi = true;
          break;
        }
        if (eklendi) break;
      }
    }
    // Diken ve lav (bölge ilerledikçe artar)
    const spikeSayi = Math.min(3, Math.floor(i / 2));
    const lavaSayi = i >= 5 ? 2 : i >= 3 ? 1 : 0;
    const yerlestir = (liste, w, h, n, tip, pay) => {
      // UST1: çizilen kutu kuralı yeri daraltır; sınır büyütüldü ve şablonlu/şablonsuz eşit (adetler iki durumda da aynı kalsın)
      for (let k = 0, deneme = 0; k < n && deneme < 200; deneme++) {
        const x = icX0 + rnd(i, 61 + n * 5 + deneme * 3) * Math.max(0, icW - w);
        const y = icY0 + 40 + rnd(i, 67 + n * 7 + deneme * 9) * Math.max(0, icY1 - icY0 - 80 - h);
        if (yolculukMeydanda(x + w / 2, y + h / 2, z, w, h)) continue;
        if (yolculukYasakKutu(x, y, w, h, d, z, oncekiCy) || cak(x, y, w, h, 18)) continue;
        const kutu = { x: x - pay, y: y - pay, w: w + 2 * pay, h: h + 2 * pay };
        if (cizCak(kutu, tip, true)) continue;
        const yeni = { x, y, w, h };
        liste.push(yeni); cizEkle(kutu, tip, yeni);
        k++;
      }
    };
    yerlestir(game.spikes, 90, 90, spikeSayi, "diken", 3); // dikenin kırmızı kenarı
    yerlestir(game.lavas, 110, 90, lavaSayi, "lav", 0);
    oncekiCy = z.gate.cy;
    yield;
  }

  // Hayalet yuvaları (KAY1): her bölgede 4, arenada 4 (hayaletler dört bir yandan çıksın). Tohumlu; yürüme koridorundan ve geçit ağzından uzak,
  // duvar/su ile çakışmaz, aralarında en az 260 px (dar bölgede 200/150), başlangıç noktasından en az 300 px.
  {
    const havuz = yolculukYuvaTurleri();
    const bas = yolculukBaslangic();
    let sy = 0;
    // UST1 son çare: bölgeye 4. yuva hiç sığmazsa yuva önceliklidir. Adayın çarpışma payına giren ya da çizilen kutusu kesişen
    // engellerin HEPSİ kaldırılabilir duvar/obje ise aday reddedilmez, o duvar/objeler kaldırılır (göl, diken, lav, sınır, başka yuva
    // ya da meydan/koridor/geçit ağzı yine reddeder). Dolu bölgede adayların hepsi bu yüzden düşüyordu (UST1 takip ölçümü).
    let yuvaZorla = false;
    const kaynakDene = (x, y, r, bolge, zone, oncekiCy, ara, pay) => {
      if (window.UlkeHarita && window.UlkeHarita.acik && !window.UlkeHarita.yuvaUygun(x, y, bolge)) return false; // ULK1
      const bx = x - r * 0.8, by = y - r * 0.8, bw = r * 1.6, bh = r * 1.6;
      const meydan = zone || (bolge === 7 ? d.arena : null);
      if (meydan && yolculukMeydanda(x, y, meydan, bw, bh)) return false;
      if (zone && yolculukYasakKutu(bx, by, bw, bh, d, zone, oncekiCy)) return false;
      let atilacak = null;
      if (cak(bx, by, bw, bh, pay)) {
        if (!yuvaZorla) return false;
        const yakin = (o) => bx < o.x + o.w + pay && bx + bw + pay > o.x && by < o.y + o.h + pay && by + bh + pay > o.y;
        if (game.waters.some((o) => yakin(o) && (!o.egik || yolculukEgikSudaMi(o, bx, by, bw, bh, pay))) || game.spikes.some(yakin) || game.lavas.some(yakin)) return false;
        atilacak = game.walls.filter(yakin);
        if (atilacak.some((o) => o.anahtar || o.tur !== "duvar" && o.tur !== "obje1" && o.tur !== "obje2")) return false; // sınır ve yuva kutusunun türü yok
      }
      if (Math.hypot(x - bas.x, y - bas.y) < 300) return false;
      if (yapiKorumaYakin(x, y)) return false; // koruma: dinî yapı ve anıt mezar çevresine yuva konmaz
      if (!zone && Math.abs(y - yolculukOrtaY()) < 150) return false; // arena: orta şerit boss ve oyuncu yolu, yuva konmaz
      if (!zone && yolculukArenaKapida(d, bx, by, bw, bh)) return false; // arena kapısının zemini boş kalır
      if (game.yuvalar.some((o) => Math.hypot(o.x - x, o.y - y) < ara)) return false;
      // YUV4: ülke havuzunda bölgedeki yuvalar sırayla (bölgeye göre tohumlu başlangıçtan) FARKLI türlere dağıtılır; ilk 4 yuva 4 ayrı tür olur
      const tur = havuz.dagit
        ? havuz[(Math.floor(rnd(bolge, 955) * havuz.length) + game.yuvalar.filter((o) => o.bolge === bolge).length) % havuz.length]
        : havuz[Math.min(havuz.length - 1, Math.floor(rnd(bolge, 960 + sy) * havuz.length))];
      const yb = { x: x - r * 1.1, y: y - r * 1.1, w: r * 2.2, h: r * 2.2 }; // yuva resmi merkez ± 1,1 r
      let kesen = null;
      if (cizCak(yb, "yuva", true)) {
        if (!yuvaZorla) return false;
        kesen = ciz.filter((c) => c.tip !== "rezerv" && kesis(yb, c));
        if (kesen.some((c) => c.tip !== "duvar")) return false;
      }
      const yv = { x: x, y: y, tur, bolge, r };
      // Yuvanın çarpışma kutusu: kutunun ortasında yarıçapı 0,6 r olan daire, biçimi burada kurulu (ağız y + r + 16'dadır; daire
      // ağzın 40 px'lik ulaşma ızgarasındaki hücresini kapatmasın: 0,8 r'de çoğu alt kenar yuvası kendi dairesine takılıyordu). Eskiden kutu türsüz kalıyor,
      // engelBicimleriniKur ona indeks kuralıyla duvar/obje türü veriyordu: kutu yuva resminin altında duvar/obje olarak ÇİZİLİYOR
      // (kullanıcının gördüğü "kubbeli duvar kulesinin üstüne yuva binmiş" görüntüsü) ve duvar türünün ön yüzü yuvanın ağzını
      // kapatabiliyordu (UST1 takip ölçümü: 63 haritada 64 yuva ulaşılamaz). donati işareti engeller.js'te "kutusu çizilmez, resmi
      // başka yerde çizilir" demektir; yuvanın resmini yolculukYuvalariCiz çizer.
      const bicim = [{ t: "d", x: bw / 2, y: bh / 2, r: r * 0.6 }];
      const kutu = { x: bx, y: by, w: bw, h: bh, yuva: true, donati: true, aile: "yama", derinlik: 0, tohum: 1, bicim, carpisma: bicim.map((q) => ({ ...q })) };
      // Ağzı kapalı cepteki aday olmaz. Sınama, yuvanın kendi kutusu eklenmiş YENİ bir dizide yapılır: engeller.js'in sütun önbelleği
      // diziyi kimliği ve uzunluğuyla tanır; eskiden "ekle, sına, geri al" yapılınca sonraki aday aynı uzunlukta sınanıyor, önbellek
      // önceki adayın kutusunu tutuyordu. Aday olmazsa eski dizi (değişmedi, önbelleği geçerli) geri konur. Son çarede kaldırılacak
      // duvar/objeler bu yeni diziye alınmaz.
      const at = new Set([...(atilacak || []), ...(kesen || []).map((c) => c.o)]), eski = game.walls;
      const yeni = eski.filter((o) => !at.has(o));
      yeni.push(kutu);
      game.walls = yeni;
      const kb = yolculukYuvaBolgesi(yv), ag = yolculukYuvaAgzi(yv);
      if (!yolculukBolgedeUlasir(kb.ax, kb.ay, ag.x, ag.y, kb.x0, kb.x1)) { game.walls = eski; return false; }
      if (at.size) for (let q = ciz.length - 1; q >= 0; q--) if (at.has(ciz[q].o)) ciz.splice(q, 1);
      game.yuvalar.push(yv);
      cizEkle(yb, "yuva", yv);
      return true;
    };
    const kaynakKoy = (bolge, zone, oncekiCy, x0, x1, ara = 260, pay = 24, tercihler) => {
      // YER1: önce şablonun yuva noktaları
      if (tercihler) {
        const bayrak = yuvaZorla ? "_zorlaDenendi" : "_denendi"; // son çarede şablon noktaları yeniden ve önce denenir
        for (const p of tercihler) {
          if (p[bayrak]) continue;
          p[bayrak] = true;
          sy++;
          if (kaynakDene(p.x, p.y, p.r || 34, bolge, zone, oncekiCy, ara, pay)) return true;
        }
      }
      const ky = (zone || d.arena).ic || { y0: 60, y1: A.worldH - 60 }; // EGK1
      for (let deneme = 0; deneme < 600; deneme++) {
        sy++;
        const r = 30 + rnd(bolge, 900 + sy * 7) * 8;
        const x = x0 + r + rnd(bolge, 920 + sy * 13) * Math.max(0, x1 - x0 - 2 * r);
        const y = ky.y0 + 20 + r + rnd(bolge, 940 + sy * 17) * Math.max(0, ky.y1 - ky.y0 - 40 - 2 * r);
        if (kaynakDene(x, y, r, bolge, zone, oncekiCy, ara, 36)) return true;
      }
      // Yedek: seyrek ızgara taraması (tohumlu rastgele 600 deneme yetmezse) — yerleşimin garanti olması için
      for (let gy = ky.y0 + 50; gy <= ky.y1 - 50; gy += 40) {
        for (let gx = x0 + 40; gx <= x1 - 40; gx += 40) {
          sy++;
          const r = 26 + rnd(bolge, 980 + sy) * 6;
          if (kaynakDene(gx, gy, r, bolge, zone, oncekiCy, ara, pay)) return true;
        }
      }
      return false;
    };
    for (let i = 1; i <= A.zoneCount; i++) {
      const z = d.zones[i - 1];
      const oncekiCy = i === 1 ? A.worldH / 2 : d.zones[i - 2].gate.cy;
      const { x0: icX0, x1: icX1 } = yolculukIcKutu(z);
      const tercihler = (d.egik ? window.UlkeHarita.yuvaTercih(i) : z._sablonYuvalar || []).map((p) => ({ x: p.x, y: p.y, r: p.r || 34 }));
      // Dar bölgede 260 px aralıkla sığmazsa 200, o da olmazsa 150 px ve dar kenar payıyla yeniden denenir
      for (let k = 0; k < 4; k++) kaynakKoy(i, z, oncekiCy, icX0, icX1, 260, 24, tercihler) || kaynakKoy(i, z, oncekiCy, icX0, icX1, 200, 24, tercihler) || kaynakKoy(i, z, oncekiCy, icX0, icX1, 150, 10, tercihler) || (yuvaZorla = true, kaynakKoy(i, z, oncekiCy, icX0, icX1, 150, 10, tercihler))
        // YAP-P: korumalı yapının 300 px'lik alanı bölgeyi daraltırsa 4. yuva 100 px aralıkla sığdırılır (yalnız yapı tablolu ülkede)
        || (yapiEsleme && kaynakKoy(i, z, oncekiCy, icX0, icX1, 100, 10, tercihler))
        // ULK1: büyük ülkede yola yakın yer kalmadıysa yoldan daha uzağa bakılır
        || (window.UlkeHarita && window.UlkeHarita.acik && (window.UlkeHarita.yuvaGenis = true, kaynakKoy(i, z, oncekiCy, icX0, icX1, 150, 10))); if (window.UlkeHarita) window.UlkeHarita.yuvaGenis = false; yuvaZorla = false;
      yield;
    }
    const arenaSablon = bolgeSablon[7];
    const arenaHarita = arenaSablon ? yolculukSablonYerle(arenaSablon, d.arena.x0 + A.agizBos, d.arena.x1 - 40, yolculukRastgele(bolum, ulke, 7, 4243) < 0.5) : null;
    d.arena._sablonMeydan = arenaHarita ? arenaHarita.meydanlar : [];
    const arenaTercihler = arenaHarita ? arenaHarita.ogeler.filter((o) => o.tip === "yuva").map((p) => ({ x: p.x, y: p.y, r: 34 })) : [];
    const arenaSayac = {};
    if (arenaHarita) {
      for (const o of arenaHarita.ogeler) {
        if (o.tip !== "anit" && o.tip !== "obje" && o.tip !== "duvar") continue;
        const w = o.w || 120, h = o.h || 120, x = o.x - w / 2, y = o.y - h / 2;
        if (yolculukMeydanda(o.x, o.y, d.arena)) continue;
        // arena: orta şerit (boss ve oyuncu yolu) ile giriş ağzı boş kalır
        if (Math.abs(o.y - yolculukOrtaY()) < 150 + h / 2 || x < d.arena.x0 + A.agizBos + 40) continue;
        if (yolculukArenaKapida(d, x, y, w, h)) continue; // arena kapısının zemini boş kalır
        if (cak(x, y, w, h, 20)) continue;
        const tur = yapiTurSec(o.tip === "anit" ? "obje1" : o.tip === "obje" ? "obje2" : "duvar", ulke, yapiTablo, arenaSayac), kutu = duvarKutu(x, y, w, h, tur);
        if (cizCak(kutu, "duvar", true)) continue;
        const yeni = { x, y, w, h, tur };
        game.walls.push(yeni); cizEkle(kutu, "duvar", yeni); yapiTurSay(tur, ulke, yapiTablo, arenaSayac);
      }
    }
    const ak = d.arena.ic || { x0: d.arena.x0 + A.agizBos, x1: d.arena.x1 - 40 }; // KAO1: ülke haritasında arenanın geniş kutusu
    for (let k = 0; k < 4; k++) kaynakKoy(7, null, 0, ak.x0, ak.x1, 260, 24, arenaTercihler) || kaynakKoy(7, null, 0, ak.x0, ak.x1, 200, 24, arenaTercihler) || (yuvaZorla = true, kaynakKoy(7, null, 0, ak.x0, ak.x1, 200, 24, arenaTercihler)); yuvaZorla = false;
  }

  // Geçit suyu şeritleri (sınırlara girmeden) — en sona eklenir; timsahlar bunları kullanmaz
  const gecitSulari = [];
  const u = typeof turUlkesi === "function" ? turUlkesi() : null;
  const gecitTema = u ? u.kod : (game.level - 1) % 6;
  for (const z of d.zones) {
    const dilimler = z._gecitDilimler, minX = z.gecitSol, maxX = z.gecitSag;
    const o = { x: minX, y: 30, w: maxX - minX, h: A.worldH - 60, gecit: true, tema: gecitTema };
    // Kıvrılan geçit: çarpışma/biçim, merkez çizgiyi izleyen 16 px'lik yatay dilimlerdir (dikdörtgen makinesi değişmez)
    o.bicim = dilimler.map((q) => ({ t: "k", x: q.x - minX, y: q.y - 30, w: q.w, h: q.h, rr: 0 }));
    o.carpisma = o.bicim.map((q) => ({ ...q }));
    o.aile = "gol"; o.pay = 0; o.derinlik = 0; o.yon = null; o.tohum = 1;
    if (z.egim) { o.egik = true; o.carpisma.dilim = 16; o._z = z.i; } // EGK1
    game.waters.push(o);
    gecitSulari.push(o);
  }

  // Köprüler: her geçitte tek, dikeyde ortada (tohumlu kaydırma)
  game.kopruler = d.zones.map((z, idx) => ({
    su: gecitSulari[idx], yatay: true,
    a: z.gate.x0 - (typeof KOPRU !== "undefined" ? KOPRU.karaPay : 30),
    b: z.gate.x1 + (typeof KOPRU !== "undefined" ? KOPRU.karaPay : 30),
    c: z.gate.cy, bolge: z.i, sira: idx,
  }));
  game._kopruSular = game.waters;
  if (window.UlkeHarita && window.UlkeHarita.acik) window.UlkeHarita.kopruEkle(); // ULK1

  yield;
  yield* yolculukDonatilariKurAdim(cizCak); // UST1: çarpışmasız süs resmi de çizilen kutulara binmesin
  yield;
  yolculukSandiklariKur(cizCak, cizEkle); // SND2: süslerden sonra ayrı geçiş (süs tohumları değişmez); çarpışmasız
  yolculukUstUsteBinmeyiGider(temaK); // UST1 güvenlik ağı (yol garantisinden ÖNCE: yalnız kaldırır, yolu kapatmaz)
  yield;
  yolculukYoluGarantile();
  yield;
  // Son denetim (süs objeleri ve yol açma sonrası): ağzına yürünemeyen yuvadan hayalet doğmaz, yalnız süs kalır
  for (const yv of game.yuvalar) {
    const kb = yolculukYuvaBolgesi(yv), ag = yolculukYuvaAgzi(yv);
    yv.ulasilir = yolculukBolgedeUlasir(kb.ax, kb.ay, ag.x, ag.y, kb.x0, kb.x1);
  }
  yield;
  yolculukEvKur(cizCak, cizEkle); // EV2: en son (yol garantisinden ve yuva denetiminden sonra); önceki yerleşim evsiz kurulumla aynı
  if (typeof ulkeDonatiKur === "function") ulkeDonatiKur(cizCak, cizEkle); // DON3: ülke donatıları (ulke-canli-donati.js), çarpışmasız, evden sonra
}

// UST1: yerleştirici (cak) yalnız ÇARPIŞMA kutularına bakar; oysa çizilen resimler kutudan taşar (duvarın uç kuleleri, obje resmi
// ×1,15, yuva ±1,1 r, göl kıyı şeridi, diken kenarı). Girdi yalnız kutu, tür ve GORSEL_LISTESI'ndeki sabit [en, boy] değerleridir
// (yüklenmiş resim değil): her cihazda aynı sonuç. Bu işlev bir duvar/obje kutusunun ÇİZİLEN kutusunu {x, y, w, h} verir
// (tur: "duvar" | "obje1" | "obje2"; tema: klasik temada sayı, Dünya Turu'nda ülke kodu). Süs donatısının çarpışma kutusu (o.donati)
// resmini kendi kutusunda taşır: çizilen kutusu kutunun kendisidir.
function yolculukCizilenKutu(o, tur, tema) {
  const bos = { x: o.x, y: o.y, w: o.w, h: o.h };
  if (o.donati) return bos;
  if (typeof GORSEL_LISTESI !== "object" || !GORSEL_LISTESI) return bos;
  const GL = GORSEL_LISTESI, boy = (k) => (GL[k] && GL[k][0] > 0 && GL[k][1] > 0 ? GL[k] : null);
  const ulke = typeof tema === "string" ? tema : null; // Dünya Turu'nda ülke kodu
  if (tur === "obje1" || tur === "obje2") {
    const d = boy(typeof objeResimAnahtari === "function" ? objeResimAnahtari(o, tur, tema) : ulke ? `ulke-${ulke}-${tur === "obje1" ? 1 : 2}` : `tema${tema + 1}-${tur}`);
    if (!d) return bos;
    // Obje kutusu engelBicimleriniKur'da resmin oranına küçültülür (objeKutusuUydur); çizilen kutu küçülmüş kutudan hesaplanır
    const c = typeof objeKutusuUydur === "function" ? objeKutusuUydur({ x: o.x, y: o.y, w: o.w, h: o.h, anahtar: o.anahtar }, tur, tema) : o;
    const s = Math.min(c.w * 1.15 / d[0], c.h * 1.15 / d[1]), dw = d[0] * s, dh = d[1] * s;
    return { x: c.x + c.w / 2 - dw / 2, y: c.y + c.h + 4 - dh, w: dw, h: dh }; // alt-orta hizalı, altı kutunun 4 px altında
  }
  const u = typeof turUlkesi === "function" ? turUlkesi() : null, aile = u && u.aile;
  const w = o.w, h = o.h, dikey = h >= 1.3 * w, yatay = w >= 1.3 * h;
  const duvarK = ulke ? (aile && `aile-${aile}-duvar`) : `tema${tema + 1}-duvar`;
  const kuleK = ulke ? (aile && `aile-${aile}-kule`) : `tema${tema + 1}-buyuk`;
  const dikeyK = ulke ? null : `tema${tema + 1}-duvar-dikey`;
  if (dikey && dikeyK && boy(dikeyK)) return bos; // klasik temada dikey duvarın kendi resmi var: kule yok
  let x0 = o.x, y0 = o.y, x1 = o.x + w, y1 = o.y + h;
  const dd = duvarK && boy(duvarK);
  if (dd && !yatay) { const ph = w * dd[1] / dd[0]; if (ph >= h) y0 = Math.min(y0, o.y + h - ph); } // dikey/kare parça üstten taşar
  const kd = kuleK && boy(kuleK);
  if (kd) {
    const kalin = dikey ? w : h, kh = Math.max(8, kalin * 1.6), kw = kh * kd[0] / kd[1];
    const uclar = dikey ? [[w / 2, 0], [w / 2, h]] : [[0, h], [w, h]]; // uç kuleleri (tabanı ucun üstünde)
    for (const [ux, uy] of uclar) {
      x0 = Math.min(x0, o.x + ux - kw / 2); x1 = Math.max(x1, o.x + ux + kw / 2);
      y0 = Math.min(y0, o.y + uy - kh); y1 = Math.max(y1, o.y + uy);
    }
  }
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

// UST1 güvenlik ağı: yerleştirici her adayı çizilen kutu defteriyle zaten denetler (yolculukHaritaKur); bu geçiş, tüm engeller
// yerleştikten sonra kalan bir kesişme olursa onu giderir. Yalnız KALDIRIR (kaydırmaz) ve yalnız duvar, obje ve süs donatısı kutusu
// kaldırır: göl, diken, lav ve yuvaya ASLA dokunmaz (yerleri ve adetleri oyun kuralı). Kesişen çiftte önce süs donatısı, sonra
// duvar/obje gider. Engel kaldırmak yolu kapatmaz; yol garantisinden önce çalışır. Girdi yalnız harita ve GORSEL_LISTESI'ndeki sabit
// değerlerdir: her cihazda aynı sonuç. Kaldırılan sayısını döndürür (game._ustKaldirilan).
function yolculukUstUsteBinmeyiGider(tema) {
  if (typeof game === "undefined" || !game || !game.walls) return 0;
  const kutular = []; // oncelik: 0 süs donatısı, 1 duvar/obje (kaldırılabilir); 9 yapı, göl, diken, lav, yuva (dokunulmaz)
  const turu = (o) => (o.tur === "obje1" || o.tur === "obje2" ? o.tur : "duvar");
  const ekle = (o, oncelik, b, gol) => kutular.push({ o, oncelik, gol: !!gol, x: b.x, y: b.y, w: b.w, h: b.h });
  game.walls.forEach((o, i) => {
    if (i < 4 || o.yuva || o.gecit || o.tur === "sinir") return; // yuva kutusu aşağıda yuvanın kendi çizim alanıyla eklenir
    ekle(o, o.anahtar ? 9 : o.donati ? 0 : 1, yolculukCizilenKutu(o, turu(o), tema));
  });
  for (const yv of game.yuvalar || []) { const r = yv.r || 32; ekle(yv, 9, { x: yv.x - r * 1.1, y: yv.y - r * 1.1, w: r * 2.2, h: r * 2.2 }); }
  for (const o of game.waters || []) if (!o.gecit) ekle(o, 9, { x: o.x - 4, y: o.y - 4, w: o.w + 8, h: o.h + 8 }, true);
  for (const o of game.spikes || []) ekle(o, 9, { x: o.x - 3, y: o.y - 3, w: o.w + 6, h: o.h + 6 });
  for (const o of game.lavas || []) ekle(o, 9, o);
  // Kesişme: iki kutu 2 px içeri alınarak (değen kenarlar sayılmaz); göl-göl serbest (tasarım gereği)
  const keser = (a, c) => !(a.gol && c.gol) && Math.min(a.x + a.w, c.x + c.w) - Math.max(a.x, c.x) > 4 && Math.min(a.y + a.h, c.y + c.h) - Math.max(a.y, c.y) > 4;
  const komsu = kutular.map((a, i) => kutular.map((_, j) => j).filter((j) => j !== i && keser(a, kutular[j])));
  const canli = kutular.map(() => true);
  let kaldirilan = 0;
  for (;;) {
    // Aday: kendinden düşük olmayan öncelikli canlı komşusu bulunan kaldırılabilir kutu. Önce en düşük öncelik, sonra en çok
    // çakışan, eşitlikte en son eklenen (deterministik).
    let en = -1, enDeg = -1;
    for (let i = 0; i < kutular.length; i++) {
      if (!canli[i] || kutular[i].oncelik > 1) continue;
      let deg = 0, zorunlu = false;
      for (const j of komsu[i]) if (canli[j]) { deg++; if (kutular[j].oncelik >= kutular[i].oncelik) zorunlu = true; }
      if (!zorunlu) continue;
      if (en < 0 || kutular[i].oncelik < kutular[en].oncelik || (kutular[i].oncelik === kutular[en].oncelik && deg >= enDeg)) { en = i; enDeg = deg; }
    }
    if (en < 0) break;
    const k = kutular[en];
    canli[en] = false;
    game.walls = game.walls.filter((o) => o !== k.o); // yeni dizi: engeller.js'in sütun önbelleği bayat kalmasın
    if (k.o.donati && Array.isArray(game._yolculukDonatilar)) { // çarpışması kalkan süs objesinin resmi de kalkar
      game._yolculukDonatilar = game._yolculukDonatilar.filter((q) => !(Math.abs(q.x - q.w / 2 - k.o.x) < 0.01 && Math.abs(q.y - q.h / 2 - k.o.y) < 0.01));
    }
    kaldirilan++;
  }
  game._ustKaldirilan = kaldirilan;
  return kaldirilan;
}

// ---------- harita süs objeleri (DON1) ----------
// Türler üç aileye ayrılır; bölge temasına göre karışım değişir. Görseli olmayan tür hiç konmaz.
const YOLCULUK_DONATI = {
  koy: ["fici", "sandik", "fener", "bank", "tabela", "saman"],
  doga: ["cali", "ciceklik", "mantar", "kutuk", "tas", "yaprak"],
  urkek: ["balkabagi", "araba", "cit", "korkuluk", "mum", "orumcek"],
};
// Yuvarlak engel olan büyük objeler (düz olanlar hiç çarpışmaz)
const YOLCULUK_DONATI_BUYUK = { fici: 1, sandik: 1, saman: 1, araba: 1, korkuluk: 1, tas: 1, kutuk: 1, bank: 1 };
const YOLCULUK_DONATI_BOY = {
  yaprak: 38, orumcek: 36, mantar: 38, ciceklik: 40, mum: 38, tabela: 42,
  fici: 52, sandik: 48, bank: 56, cali: 44, tas: 48, kutuk: 50,
  cit: 58, balkabagi: 46, fener: 54, araba: 64, saman: 62, korkuluk: 60,
};

function yolculukDonatiVar(k) {
  return typeof gorsel === "function" && !!gorsel("donati-" + k);
}

// cizCak (UST1, isteğe bağlı): yolculukHaritaKur'un çizilen kutu denetimi. Çarpışmasız süs resmi game.walls'ta olmadığından güvenlik
// ağı (yolculukUstUsteBinmeyiGider) onu göremez; yerleşirken denetlenir. Çarpışmalı büyük süsün kutusunu ağ denetler.
function yolculukDonatilariKur(cizCak) {
  const g = yolculukDonatilariKurAdim(cizCak);
  while (!g.next().done);
}
function* yolculukDonatilariKurAdim(cizCak) {
  const A = YOLCULUK_AYAR, d = game && game._yolculukDuzen;
  game._yolculukDonatilar = [];
  if (!d) return;
  const hepsi = YOLCULUK_DONATI.doga.concat(YOLCULUK_DONATI.koy, YOLCULUK_DONATI.urkek);
  const donVarOn = new Map(); // BAS2: resmin yüklü olup olmadığı bu kurulumda bir kez sorulur
  const donVar = (k) => { let v = donVarOn.get(k); if (v === undefined) { v = yolculukDonatiVar(k); donVarOn.set(k, v); } return v; };
  if (!hepsi.some(donVar)) return; // hiç görsel yoksa obje konmaz
  const bolum = game.level || 1, ulke = yolculukUlkeKodu();
  const rnd = (b, n) => yolculukRastgele(bolum, ulke, b, 2000 + n);
  const bas = yolculukBaslangic();
  const u = typeof turUlkesi === "function" ? turUlkesi() : null;
  const tema = ((bolum - 1) % 6 + 6) % 6;
  const koyFazla = !!u;                       // Dünya Turu ülkelerinde köy objeleri daha çok
  const urkekFazla = !u && (tema === 0 || tema === 4); // şato ve volkan temasında ürkünç objeler daha çok
  const cak = (x, y, w, h, gap) => {
    return yolculukEngelKesisir(x, y, w, h, gap);
  };
  const liste = [];
  const sec = (havuz, sira) => {
    for (let q = 0; q < havuz.length; q++) {
      const k = havuz[(sira + q) % havuz.length];
      if (donVar(k)) return k;
    }
    return null;
  };
  let sayac = 0;
  const bolgeKoy = (b, x0, x1, y0, y1, zone, oncekiCy) => {
    const n = 10 + Math.floor(rnd(b, 1) * 7); // 10-16
    let nDoga = Math.round(n * 0.5), nKoy = Math.round(n * 0.3);
    if (koyFazla) { nKoy = Math.min(n, nKoy + 2); nDoga = Math.max(0, n - nKoy - Math.round(n * 0.2)); }
    if (urkekFazla) { nDoga = Math.max(0, nDoga - 2); }
    let nUrkek = n - nDoga - nKoy;
    if (nUrkek < 0) { nKoy += nUrkek; nUrkek = 0; }
    const tercih = (zone && Array.isArray(zone._sablonDonati)) ? zone._sablonDonati : [];
    const istek = [];
    for (let q = 0; q < nDoga; q++) istek.push("doga");
    for (let q = 0; q < nKoy; q++) istek.push("koy");
    for (let q = 0; q < nUrkek; q++) istek.push("urkek");
    for (let q = istek.length - 1; q > 0; q--) { // tohumlu karıştırma
      const j = Math.floor(rnd(b, 10 + q) * (q + 1));
      const t = istek[q]; istek[q] = istek[j]; istek[j] = t;
    }
    for (let qi = 0; qi < istek.length; qi++) {
      const aile = istek[qi];
      let kondu = false;
      for (let deneme = 0; deneme < 300 && !kondu; deneme++) {
        sayac++;
        const havuz = YOLCULUK_DONATI[aile];
        let tur = sec(havuz, Math.floor(rnd(b, 100 + sayac) * havuz.length) + deneme);
        if (!tur) break;
        const taban = YOLCULUK_DONATI_BOY[tur] || 44;
        let w = Math.max(36, Math.min(64, taban * (0.92 + rnd(b, 200 + sayac) * 0.16)));
        let h = w;
        const tc = tercih[qi];
        const x = tc ? tc.x + (deneme === 0 ? 0 : (rnd(b, 300 + sayac) - 0.5) * 24)
          : x0 + w / 2 + rnd(b, 300 + sayac) * Math.max(0, x1 - x0 - w);
        const y = tc ? tc.y + (deneme === 0 ? 0 : (rnd(b, 400 + sayac) - 0.5) * 24)
          : y0 + h / 2 + rnd(b, 400 + sayac) * Math.max(0, y1 - y0 - h);
        // Hayalet yuvasına yakın objeler daha çok ürkünç aileden seçilir
        if (aile !== "urkek" && game.yuvalar && game.yuvalar.some((y2) => Math.hypot(y2.x - x, y2.y - y) < 300)) {
          const u2 = sec(YOLCULUK_DONATI.urkek, Math.floor(rnd(b, 500 + sayac) * YOLCULUK_DONATI.urkek.length));
          if (u2) { const olcek = w / taban; tur = u2; const tb2 = YOLCULUK_DONATI_BOY[tur] || 44; w = Math.max(36, Math.min(64, tb2 * olcek)); h = w; }
        }
        const bx = x - w / 2, by = y - h / 2;
        if (zone && yolculukMeydanda(x, y, zone, w, h)) continue;
        if (zone && yolculukYasakKutu(bx, by, w, h, d, zone, oncekiCy)) continue; // koridor + köprü ağzı
        if (!zone && Math.hypot(x - bas.x, y - bas.y) < 140 + w / 2) continue;    // başlangıç tabelası
        if (yolculukArenayaYakin(d, x, y)) continue;                               // arena kapısı
        if (yolculukArenaKapida(d, bx, by, w, h)) continue;                        // arena kapısının zemini boş kalır
        if (d.zones.some((z) => x > z.gate.x0 - 140 && x < z.gate.x1 + 140 && y > z.gate.bridgeY0 - 140 && y < z.gate.bridgeY1 + 140)) continue;
        if ((game.yuvalar || []).some((y2) => Math.hypot(y2.x - x, y2.y - y) < 90 + w / 2)) continue; // yuva ağzı (bölgede 4 yuva)
        if (cak(bx, by, w, h, 4)) continue; // su, duvar, diken, lav
        if (cizCak && !YOLCULUK_DONATI_BUYUK[tur] && cizCak({ x: bx, y: by, w, h }, "donati", true)) continue; // UST1: kule, resim, kıyı
        if (liste.some((p) => Math.hypot(p.x - x, p.y - y) < 70)) continue;
        const p = { tur, x, y, w, h, bolge: b };
        liste.push(p);
        if (YOLCULUK_DONATI_BUYUK[tur]) {
          const r = w * 0.4;
          const bicim = [{ t: "d", x: w / 2, y: h / 2, r }];
          game.walls.push({ x: bx, y: by, w, h, donati: true, aile: "yama", derinlik: 0, tohum: 1, bicim, carpisma: bicim.map((q) => ({ ...q })) });
        }
        kondu = true;
      }
    }
  };
  // Başlangıç alanı
  bolgeKoy(0, 40, A.startW - 40, 60, A.worldH - 60, null, 0);
  yield;
  let oncekiCy = A.worldH / 2;
  for (let i = 1; i <= A.zoneCount; i++) {
    const z = d.zones[i - 1];
    const ic = yolculukIcKutu(z); bolgeKoy(i, ic.x0, ic.x1, ic.y0, ic.y1, z, oncekiCy);
    oncekiCy = z.gate.cy;
    yield;
  }
  liste.sort((a, b) => (a.y + a.h / 2) - (b.y + b.h / 2)); // alt kenara göre derinlik
  game._yolculukDonatilar = liste;
}

function yolculukDonatilariCiz(ctx, kip) {
  if (!yolculukAcik() || !game || !Array.isArray(game._yolculukDonatilar) || !game._yolculukDonatilar.length) return;
  const cam = game.camera || { x: 0, y: 0 }, W = game.W || 0, H = game.H || 0;
  const Z = window.ZEM3A;
  const t0 = performance.now() / 1000, az0 = yolculukAzHareket();
  for (const p of game._yolculukDonatilar) {
    if (p.x + p.w / 2 < cam.x || p.x - p.w / 2 > cam.x + W || p.y + p.h / 2 < cam.y || p.y - p.h / 2 > cam.y + H) continue;
    const k = p.tur === "sandik" ? "fici" : p.tur; // SND2: kapalı sandık görünen her şey açılabilir; süs sandığı fıçı çizilir
    if (!yolculukDonatiVar(k)) continue;
    const bx = p.x - p.w / 2, by = p.y - p.h / 2;
    const on = Z ? Z.onKutu(bx, by, p.w, p.h, p.y + p.h / 2) : false;
    if (kip === "arka" && on) continue;
    if (kip === "on" && !on) continue;
    if (!on) p._solma = 1;
    const eski = ctx.globalAlpha;
    if (on) { const a = Z.alfa(p, bx, by, p.w, p.h); if (a !== 1) ctx.globalAlpha = eski * a; }
    if (!yolculukSusCiz(ctx, k, p, bx, by, t0, az0)) gorselKutuya(ctx, "donati-" + k, bx, by, p.w, p.h, true);
    ctx.globalAlpha = eski;
  }
}

// LAV3b: harita süslerinde ince hareket. mum ve fener: alev ışıması + titreme (alfa, ölçek); örümcek: iplikte sarkma; korkuluk,
// çiçeklik, mantar: tabandan hafif sallanma; yaprak: yerinde hafif süzülme. Evre süsün konumundan türer (hepsi aynı anda
// oynamaz), hareket ortak ulkeDonatiHareket'ten gelir (yoksa yerel). Az hareket: sabit. Dönüş true = çizildi.
const YOLCULUK_SUS_HAREKET = { mum: 1, fener: 1, orumcek: 1, korkuluk: 1, ciceklik: 1, mantar: 1, yaprak: 1 };
const YOLCULUK_SUS_ALEV = { mum: [[0.51, 0.12, 0.5], [0.29, 0.42, 0.4], [0.71, 0.52, 0.4]], fener: [[0.62, 0.5, 0.9]] }; // [x, y, ışıma boyu/genişlik]
let _susIsik = null;
function yolculukSusIsik() {
  if (_susIsik !== null) return _susIsik;
  _susIsik = false;
  try {
    const c = document.createElement("canvas"); c.width = c.height = 48;
    const x = c.getContext("2d"), g = x.createRadialGradient(24, 24, 0, 24, 24, 24);
    g.addColorStop(0, "rgba(255,225,140,0.95)"); g.addColorStop(0.35, "rgba(255,170,60,0.4)"); g.addColorStop(1, "rgba(255,120,20,0)");
    x.fillStyle = g; x.fillRect(0, 0, 48, 48); _susIsik = c;
  } catch (e) { _susIsik = false; }
  return _susIsik;
}
const _susH = { tip: "yal", faz: 0, hz: 0.5, h: 40, w: 40, yon: 1 };
function yolculukSusCiz(ctx, k, p, bx, by, t, az) {
  if (!YOLCULUK_SUS_HAREKET[k]) return false;
  const im = gorsel("donati-" + k);
  if (!im) return false;
  if (p._faz === undefined) { const f = Math.sin(p.x * 12.9898 + p.y * 78.233) * 43758.5453; p._faz = f - Math.floor(f); p._hz = ((p.x * 0.013 + p.y * 0.007) % 1 + 1) % 1; }
  const f = p._faz, kw = im.naturalWidth || im.width, kh = im.naturalHeight || im.height, o = Math.min(p.w / kw, p.h / kh), dw = kw * o, dh = kh * o;
  const dx = bx + (p.w - dw) / 2, dy = by + p.h - dh;
  const alev = YOLCULUK_SUS_ALEV[k];
  let aci = 0, px = dx + dw / 2, py = dy + dh, yuk = 0;
  if (!az) {
    const H = _susH; H.faz = f; H.hz = p._hz; H.h = dh; H.w = dw; H.yon = 1;
    if (k === "orumcek") { H.tip = "sal"; aci = 0.03 * Math.sin(t * (1.1 + p._hz * 0.4) + f * 6.283) + 0.012 * Math.sin(t * 2.7 + f * 3); px = dx + dw * 0.74; py = dy + dh * 0.12; }
    else if (k === "yaprak") { yuk = Math.sin(t * 0.9 + f * 6.283) * 0.8; aci = 0.012 * Math.sin(t * 0.7 + f * 5); py = dy + dh / 2; }
    else if (alev) aci = 0;
    else { H.tip = "yal"; aci = (typeof ulkeDonatiHareket === "function" ? ulkeDonatiHareket(H, t, false).a : 0.07 * Math.sin(t * 1.3 + f * 6.283)) * (k === "korkuluk" ? 0.5 : 0.6); }
  }
  ctx.save();
  if (aci !== 0 || yuk !== 0) { ctx.translate(px, py + yuk); if (aci) ctx.rotate(aci); ctx.translate(-px, -py); }
  ctx.drawImage(im, dx, dy, dw, dh);
  ctx.restore();
  if (alev) { // ışıma: toplamsal, titreyen; her alevin kendi evresi
    const S = yolculukSusIsik();
    if (S) {
      const e = ctx.globalAlpha;
      ctx.globalCompositeOperation = "lighter";
      for (let i = 0; i < alev.length; i++) {
        const a = alev[i], fl = az ? 0.5 : 0.5 + 0.25 * Math.sin(t * (9 + i * 1.7) + f * 40 + i * 2) + 0.2 * Math.sin(t * (5.3 + i) + f * 17);
        const r = dw * a[2] * (0.5 + 0.12 * fl), cx = dx + dw * a[0], cy = dy + dh * a[1] - (az ? 0 : (fl - 0.5) * dh * 0.02);
        ctx.globalAlpha = e * (0.28 + 0.4 * fl);
        ctx.drawImage(S, cx - r, cy - r, r * 2, r * 2);
      }
      ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = e;
    }
  }
  return true;
}

// SND2: açılabilir hazine sandıkları (sandik.js). Bölüm başına SANDIK.adet: biri 1-3., biri 4-6. bölgede; bölge ve konum yalnız
// bölüm + ülke tohumundan (her cihazda aynı yer). Süslerden SONRA ayrı geçiş: süs yerleşimi ve tohum sırası değişmez. Sandık
// game.walls'a girmez (çarpışmasız): UST1 ağı ve yol garantisi onu kaldıramaz, yol kapanmaz. Çizilen kutusu deftere yazılır.
// Ret kuralları süslerle aynı (meydan, koridor, köprü ağzı, geçit ± 140, arena kapısı, cak, defter) + yuva ağzı < 120 px,
// süslere < 70 px, öbür sandığa < 400 px. 600 denemede yer çıkmazsa grubun sıradaki bölgesi denenir (SND3: kutu 78 px olunca
// 300 deneme 51 ülkenin 3'ünde yetmedi; ilk 300 adayın sırası aynı, bulunan yerler değişmez).
function yolculukSandiklariKur(cizCak, cizEkle) {
  game.sandiklar = [];
  const A = YOLCULUK_AYAR, d = game && game._yolculukDuzen;
  if (!d || typeof SANDIK !== "object" || typeof sandikAcik !== "function" || !sandikAcik()) return;
  // SND3: aday her zaman en büyük türün kutusuyla denenir (konum türden bağımsız, yalnız bölüm + ülkeye bağlı); tür tuzdan gelir
  const bolum = game.level || 1, ulke = yolculukUlkeKodu(), b = Math.max(...SANDIK.turSira.map((k) => SANDIK.turler[k].boy));
  const yapili = typeof yapiTablosu === "function" && !!yapiTablosu(ulke);
  const susler = game._yolculukDonatilar || [];
  const cak = (x, y, w, h, gap) => {
    return yolculukEngelKesisir(x, y, w, h, gap);
  };
  const gruplar = [[1, 2, 3], [4, 5, 6]].slice(0, SANDIK.adet);
  gruplar.forEach((grup, gi) => {
    const ilk = Math.min(2, Math.floor(yolculukRastgele(bolum, ulke, 0, 7000 + gi) * 3));
    for (let q = 0; q < grup.length; q++) {
      const bolge = grup[(ilk + q) % grup.length], z = d.zones[bolge - 1];
      if (!z) continue;
      const oncekiCy = bolge === 1 ? A.worldH / 2 : d.zones[bolge - 2].gate.cy;
      const { x0, x1, y0, y1 } = yolculukIcKutu(z);
      let kondu = null;
      for (let deneme = 0; deneme < 600 && !kondu; deneme++) {
        const x = x0 + b / 2 + yolculukRastgele(bolum, ulke, bolge, 7100 + deneme) * Math.max(0, x1 - x0 - b);
        const y = y0 + b / 2 + yolculukRastgele(bolum, ulke, bolge, 7500 + deneme) * Math.max(0, y1 - y0 - b);
        const bx = x - b / 2, by = y - b / 2, kutu = typeof sandikCizilenKutu === "function" ? sandikCizilenKutu(x, y, b) : { x: bx, y: by, w: b, h: b };
        if (yolculukMeydanda(x, y, z, b, b)) continue;
        if (yolculukYasakKutu(bx, by, b, b, d, z, oncekiCy)) continue;  // koridor + köprü ağzı
        if (yolculukArenayaYakin(d, x, y)) continue;                       // arena kapısı
        if (yolculukArenaKapida(d, bx, by, b, b)) continue;
        if (d.zones.some((zz) => x > zz.gate.x0 - 140 && x < zz.gate.x1 + 140 && y > zz.gate.bridgeY0 - 140 && y < zz.gate.bridgeY1 + 140)) continue;
        if ((game.yuvalar || []).some((yv) => { const ag = yolculukYuvaAgzi(yv); return Math.hypot(ag.x - x, ag.y - y) < 120 || Math.hypot(yv.x - x, yv.y - y) < 120; })) continue;
        if (cak(bx, by, b, b, 8)) continue;                                // su, duvar, diken, lav
        if (cizCak && cizCak(kutu, "donati", true)) continue;              // UST1: kule, resim, kıyı
        if (susler.some((p) => Math.hypot(p.x - x, p.y - y) < 70)) continue;
        if (game.sandiklar.some((s) => Math.hypot(s.x - x, s.y - y) < 400)) continue;
        // YAP-P: yapı ve süsler arasında kapalı cepte sandık kalmasın; yapısız ülkelerde yerleşim değişmez. Sandık resmi süs resmiyle örtüşmesin.
        if (yapili) {
          if (susler.some((p) => {
            if (typeof p.w !== "number" || typeof p.h !== "number") return false;
            const c = { x: p.x - p.w / 2, y: p.y - p.h / 2, w: p.w, h: p.h };
            return Math.min(kutu.x + kutu.w, c.x + c.w) - Math.max(kutu.x, c.x) > 0 &&
              Math.min(kutu.y + kutu.h, c.y + c.h) - Math.max(kutu.y, c.y) > 0;
          })) continue;
          if (typeof yolculukYuruyebilir === "function" && !yolculukYuruyebilir(x, y, 22)) continue;
          if (typeof yolculukBolgedeUlasir === "function" && !yolculukBolgedeUlasir(z.gate.x0 - 70, z.gate.cy, x, y, z.ic ? z.ic.x0 : z.x0, z.ic ? z.ic.x1 : z.gate.x0 + 20)) continue;
        }
        kondu = { i: gi, tur: "sandik", x, y, bolge, acik: false, ilerleme: 0 };
        if (typeof sandikCesit === "function") sandikCesit(kondu); // SND3: cesit alanı (küçük, orta, büyük, mücevherli) tuzdan
        if (cizEkle) cizEkle(kutu, "donati");
      }
      if (kondu) { game.sandiklar.push(kondu); break; }
    }
  });
}

// EV2: girilebilir ev (sandik.js, EV-SARTNAME §2). Bölüm başına 1, 2-5. bölgelerden birinde; yer yalnız bölüm + ülke tohumundan.
// yolculukHaritaKur'un EN SONUNDA (yol garantisi ve yuva ulaşılırlık denetiminden sonra) çağrılır: önceki bütün yerleşim evsiz
// kurulumla birebir aynı kalır, UST1 ağı ve yol garantisi evi kaldıramaz. Ev game.walls'a büyük süs kalıbıyla (donati: kutusu
// çizilmez) yalnız ayak izi çarpışmasıyla girer.
// Ret: resim kutusu için UST1 defteri, geçit ± 140, arena kapısı, süslere < 40, sandığa < SANDIK.evSandikUzak; ayak izi için meydan,
// koridor, cak 12; resim kutusu için köprü ağzı bantları; merkezden yuva ağzına < 160 (yuvaya < 120); kapı önü dairesi yürünemez
// ya da kapı önü (çıkış + ganimet) bir resmin altında; ev konunca kapı önü bölgenin çıkışından ulaşılamaz, başlangıçtan arenaya ya
// da kapı önüne yol (köprüler açık) yok, ya da bölgedeki ulaşılır bir yuva kapanır.
// Ölçüm: kurulu haritada bölge ev boyunda boşluk bırakmıyor (resim kutusuyla 20 klasik haritanın hiçbirinde yer çıkmadı; ayak
// iziyle bile koridor kuralı en dar boğaz). Bu yüzden koridor üç kademede gevşer: (0) yolculukYasakKutu, (1) ayak izi koridorun
// orta çizgisine en az koridor / 2, (2) koridor kuralı yok (yolu aşağıdaki yol denetimleri korur). Her kademede önce bölge
// başına 400 tohumlu deneme (seçilen bölgeden başlayarak 2-5 sırayla), sonra 40 px ızgara. Görsel kaydı yoksa ev kurulmaz.
// TTR1: bölgenin ana yolu (ülke haritasında yolun kendisi, düz haritada geçitten geçide düz çizgi)
const EV_YOL_PAY = 45; // px; çizilen yol 64 px geniş
function yolculukAnaYol(z, oncekiCy) {
  const U = window.UlkeHarita;
  const yol = U && U.acik && typeof U.tamYol === "function" ? U.tamYol(z.i - 1) : null;
  return yol && yol.length > 1 ? yol : [{ x: z.x0 + 20, y: oncekiCy }, { x: z.gate.x0, y: z.gate.cy }];
}
function yolculukEvYolda(F, yol) {
  for (let i = 0; i + 1 < yol.length; i++) {
    const a = yol[i], b = yol[i + 1], n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 12));
    for (let j = 0; j <= n; j++) {
      const x = a.x + (b.x - a.x) * j / n, y = a.y + (b.y - a.y) * j / n;
      if (Math.hypot(Math.max(F.x - x, 0, x - F.x - F.w), Math.max(F.y - y, 0, y - F.y - F.h)) < EV_YOL_PAY) return true;
    }
  }
  return false;
}
function yolculukEvKur(cizCak, cizEkle) {
  game.ev = null;
  game.evPerde = null; // bölüm değişince yarım kalan perde biter
  const A = YOLCULUK_AYAR, d = game && game._yolculukDuzen;
  if (!d || typeof SANDIK !== "object" || typeof evBilgisi !== "function" || typeof sandikAcik !== "function" || !sandikAcik()) return;
  const bilgi = evBilgisi();
  if (!bilgi) return;
  const bolum = game.level || 1, ulke = yolculukUlkeKodu(), w = bilgi.w, h = bilgi.h;
  const susler = game._yolculukDonatilar || [], sandiklar = game.sandiklar || [];
  const bas = yolculukBaslangic(), arena = { x: A.arenaHedefX || A.worldW - A.startW, y: yolculukOrtaY() };
  const cak = (x, y, ww, hh, gap) => {
    return yolculukEngelKesisir(x, y, ww, hh, gap);
  };
  // TTR1: ülke haritasının ünlü yapıları cografyaKur'da konur, cizCak defterinde yoktur; ev resminin yapının ÇİZİLEN kutusuna
  // binmesi (çarpışma kutuları değmese de) burada engellenir
  const temaU = (typeof turUlkesi === "function" && turUlkesi()) ? ulke : (bolum - 1) % 6;
  const yapilar = game.walls.filter((o) => o.anahtar && (o.tur === "obje1" || o.tur === "obje2")).map((o) => yolculukCizilenKutu(o, o.tur, temaU));
  // Köprü ağzı bantları (yolculukYasakKutu'nun ilk üç kuralı) her kademede resim kutusuyla (R; game.walls'taki ev kutusu resim
  // kutusudur); koridor kademe 0'da yolculukYasakKutu (ayak izi), kademe 1'de ayak izinin orta çizgiye uzaklığı, kademe 2'de yok
  // TTR1: son kademe koridoru büsbütün bıraktığından ev ana yolun ortasında durabiliyordu (Nijerya). Evin ayak izi her kademede
  // yolun orta çizgisine EV_YOL_PAY'dan yakın olamaz; hiç yer kalmazsa ev kurulmaz.
  const cizilenYol = !!(window.UlkeHarita && window.UlkeHarita.acik); // düz haritada çizilmiş yol yok: orada yerleşim eskisi gibi
  const yoldaMi = (F, z, oncekiCy) => cizilenYol && yolculukEvYolda(F, yolculukAnaYol(z, oncekiCy));
  const koridorda = (F, R, z, oncekiCy, kademe) => {
    if (yoldaMi(F, z, oncekiCy)) return true;
    const g = z.gate, kes = (x0, x1) => R.x < x1 && R.x + R.w > x0;
    if (d.egik) return yolculukYasakKutu(R.x, R.y, R.w, R.h, d, z, oncekiCy, kademe); // EGK1
    if (kes(g.x0 - A.agizBos, g.x1) || kes(g.x1, g.x1 + A.agizBos) || kes(z.x0, z.x0 + A.agizBos)) return true;
    if (kademe === 0) return yolculukYasakKutu(F.x, F.y, F.w, F.h, d, z, oncekiCy);
    if (kademe >= 2) return false;
    const ax = z.x0 + 20, ay = oncekiCy, dx = g.x0 - ax, dy = g.cy - ay, uz2 = dx * dx + dy * dy || 1;
    const mx = F.x + F.w / 2, my = F.y + F.h / 2;
    for (const [qx, qy] of [[F.x, F.y], [F.x + F.w, F.y], [F.x, F.y + F.h], [F.x + F.w, F.y + F.h], [mx, F.y], [mx, F.y + F.h], [mx, my]]) {
      const t = Math.max(0, Math.min(1, ((qx - ax) * dx + (qy - ay) * dy) / uz2));
      if (Math.hypot(qx - (ax + dx * t), qy - (ay + dy * t)) < A.koridor / 2) return true;
    }
    return false;
  };
  // EVH1: adaylar arasında haritada değişen tek şey evin kendisi. Noktanın evsiz yürünebilirliği bir kez hesaplanıp saklanır, adayda yalnız
  // ev kutusuna bakılır; sonuç eskisiyle aynıdır (evin yeri kurucuda ve konukta aynı çıkmalı). Köprüler açık ve kapalıyken ayrı defter.
  const defter = [new Map(), new Map()];
  let kopruler = 0;
  const yurur = (ev) => (x, y, r) => {
    if (!Number.isInteger(x) || !Number.isInteger(y) || r !== 22 || x < 0 || y < 0) return yolculukYuruyebilir(x, y, r) && !engelCarpisir(ev, x, y, r);
    const D = defter[kopruler], a = x * 65536 + y; // ızgara noktaları
    let v = D.get(a);
    if (v === undefined) D.set(a, v = yolculukYuruyebilir(x, y, r));
    return v && !engelCarpisir(ev, x, y, r);
  };
  const dene = (x, y, bolge, kademe) => { // x, y: resim kutusunun sol-üstü
    // TTR1: son kademe (3) boşluk paylarını daraltır; yolun, engellerin ve resimlerin üstüne yine konmaz
    const dar = kademe === 3, gecitPay = dar ? 80 : 140, susPay = dar ? 6 : 40, yuvaPay = dar ? 40 : 0;
    const z = d.zones[bolge - 1], oncekiCy = bolge === 1 ? A.worldH / 2 : d.zones[bolge - 2].gate.cy;
    const G = evGeometri(bilgi, x, y), R = G.resim, F = G.carpismaKutu, cx = x + w / 2, cy = y + h / 2;
    const ic = yolculukIcKutu(z);
    if (x < ic.x0 || x + w > ic.x1 || y < ic.y0 || y + h > ic.y1) return null;
    if (yolculukArenayaYakin(d, x + w, y + h) || yolculukArenaKapida(d, x, y, w, h)) return null;
    if (d.zones.some((zz) => x < zz.gate.x1 + gecitPay && x + w > zz.gate.x0 - gecitPay && y < zz.gate.bridgeY1 + gecitPay && y + h > zz.gate.bridgeY0 - gecitPay)) return null;
    if (yolculukMeydanda(F.x + F.w / 2, F.y + F.h / 2, z, F.w, F.h)) return null;
    if (koridorda(F, R, z, oncekiCy, kademe)) return null;
    if ((game.yuvalar || []).some((yv) => { const ag = yolculukYuvaAgzi(yv); return Math.hypot(ag.x - cx, ag.y - cy) < 160 - yuvaPay || Math.hypot(yv.x - cx, yv.y - cy) < 120 - yuvaPay / 2; })) return null;
    if (cak(F.x, F.y, F.w, F.h, dar ? 6 : 12)) return null;                       // su, duvar, diken, lav, büyük süs, yuva kutusu
    if (yapilar.some((p) => R.x < p.x + p.w + 16 && R.x + R.w + 16 > p.x && R.y < p.y + p.h + 16 && R.y + R.h + 16 > p.y)) return null; // TTR1
    if (cizCak && cizCak(R, "obje", false, F)) return null;             // UST1: kule, resim, kıyı, yuva, sandık
    if (susler.some((p) => x < p.x + p.w / 2 + susPay && x + w + susPay > p.x - p.w / 2 && y < p.y + p.h / 2 + susPay && y + h + susPay > p.y - p.h / 2)) return null;
    if (sandiklar.some((s) => Math.hypot(s.x - cx, s.y - cy) < SANDIK.evSandikUzak)) return null;
    if (!yolculukYuruyebilir(G.cikis.x, G.cikis.y, SANDIK.evKapiBosluk)) return null; // kapı önü (ev konmadan önce)
    // Kapı önü (çıkış ve ganimet yeri) hiçbir resmin altında kalmaz: yuva, duvar kulesi, süs vb. ganimeti örtmesin
    const onu = { x: G.kapi.x - SANDIK.evKapiBosluk, y: G.kapi.y, w: 2 * SANDIK.evKapiBosluk, h: SANDIK.evGanimetDy + 24 };
    if (cizCak && cizCak(onu, "obje", true)) return null;
    if (susler.some((p) => onu.x < p.x + p.w / 2 && onu.x + onu.w > p.x - p.w / 2 && onu.y < p.y + p.h / 2 && onu.y + onu.h > p.y - p.h / 2)) return null;
    const duvar = { x, y, w, h, donati: true, ev: true, aile: "yama", derinlik: 0, tohum: 1, bicim: G.bicim, carpisma: G.bicim.map((q) => ({ ...q })) };
    const yur = yurur([duvar]);
    let tamam = yolculukBolgedeUlasir(z.gate.x0 - 70, z.gate.cy, G.cikis.x, G.cikis.y, z.ic ? z.ic.x0 : z.x0, z.ic ? z.ic.x1 : z.gate.x0 + 20, yur);
    if (tamam) {
      for (const yv of game.yuvalar || []) {
        if (yv.bolge !== bolge || !yv.ulasilir) continue;
        const kb = yolculukYuvaBolgesi(yv), ag = yolculukYuvaAgzi(yv);
        if (!yolculukBolgedeUlasir(kb.ax, kb.ay, ag.x, ag.y, kb.x0, kb.x1, yur)) { tamam = false; break; }
      }
    }
    if (tamam) {
      const acik = game.kopruAcik.slice();
      game.kopruAcik = new Array(A.zoneCount).fill(true); kopruler = 1; // köprüler açık varsayılır (yolculukYoluGarantile gibi)
      tamam = yolculukYolVarMi(bas.x, bas.y, arena.x, arena.y, yur) && yolculukYolVarMi(bas.x, bas.y, G.cikis.x, G.cikis.y, yur);
      game.kopruAcik = acik; kopruler = 0;
    }
    if (!tamam) return null;
    game.walls = game.walls.concat([duvar]); // YENİ dizi: engeller.js'in sütun önbelleği diziyi kimliği ve uzunluğuyla tanır
    if (cizEkle) cizEkle(R, "obje", duvar);
    return { i: 2, tur: "ev", k: bilgi.k, anahtar: bilgi.anahtar, x, y, w, h, kapiOran: bilgi.kapiOran,
      kapi: G.kapi, cikis: G.cikis, bolge, kademe, acik: false, ilerleme: 0, duvar };
  };
  const ilk = 2 + Math.min(3, Math.floor(yolculukRastgele(bolum, ulke, 0, 7002) * 4));
  const sira = [0, 1, 2, 3].map((q) => 2 + ((ilk - 2 + q) % 4));
  for (let kademe = 0; kademe <= 3; kademe++) {
    const adim = kademe === 3 ? 20 : 40, bolgeler = kademe === 3 && cizilenYol ? [...sira, 6, 1] : sira; // 1. ve 6. bölge yalnız son çare
    for (const bolge of bolgeler) {
      const z = d.zones[bolge - 1];
      if (!z) continue;
      const { x0, x1, y0, y1 } = yolculukIcKutu(z);
      for (let deneme = 0; deneme < 400; deneme++) {
        const x = x0 + yolculukRastgele(bolum, ulke, bolge, 7600 + kademe * 1000 + deneme) * Math.max(0, x1 - x0 - w);
        const y = y0 + yolculukRastgele(bolum, ulke, bolge, 7700 + kademe * 1000 + deneme) * Math.max(0, y1 - y0 - h);
        const ev = dene(x, y, bolge, kademe);
        if (ev) { game.ev = ev; return; }
      }
    }
    for (const bolge of bolgeler) { // kademenin son çaresi: 40 px (3. kademede 20 px) ızgara
      const z = d.zones[bolge - 1];
      if (!z) continue;
      const ic = yolculukIcKutu(z);
      for (let y = ic.y0; y + h <= ic.y1; y += adim) {
        for (let x = ic.x0; x + w <= ic.x1; x += adim) {
          const ev = dene(x, y, bolge, kademe);
          if (ev) { game.ev = ev; return; }
        }
      }
    }
  }
}

// KPI1: arena kapısı — son geçit nehrinin ARKASINDAKİ karada duran yer imi. Eşiği yürüme hattına (cy) oturur.
// Saf aritmetik; sonuç d üzerinde önbelleklenir, aynı d için hep aynı kutuyu verir.
function yolculukArenaKapiKutu(d) {
  if (!d) d = (typeof game !== "undefined" && game && game._yolculukDuzen) ? game._yolculukDuzen : null;
  if (!d) return null;
  if (d._arenaKapi) return d._arenaKapi;
  const A = YOLCULUK_AYAR;
  try {
    const z = d.zones[d.zones.length - 1], g = z.gate, cy = g.cy, w = 220, h = 220;
    const y = cy + 44 - h;
    const egri = yolculukGecitEgri(z);
    let sagKiyi = -Infinity;
    for (let yy = y; yy <= y + h; yy += 8) {
      const s = egri.merkez + egri.yari(yy) + egri.offset(yy);
      if (s > sagKiyi) sagKiyi = s;
    }
    const K = yolculukKopruKutu(yolculukKopruTabloAnahtari(), (g.x0 + g.x1) / 2, cy);
    let x = Math.ceil(Math.max(sagKiyi + 24, K.x + K.w + 8, d.egik ? 0 : d.arena.x0 + 24));
    if (!d.egik && x + w > d.arena.x1 - 200) x = d.arena.x1 - 200 - w;
    const k = { x, y, w, h, taban: cy + 10, cx: x + w / 2, cy };
    d._arenaKapi = k;
    return k;
  } catch (e) {
    const bx = d.arena ? d.arena.x0 + 120 : 0, by = yolculukOrtaY() - 176;
    const k = { x: bx, y: by, w: 220, h: 220, taban: yolculukOrtaY() + 10, cx: bx + 110, cy: yolculukOrtaY() };
    d._arenaKapi = k;
    return k;
  }
}
// ZTK1 (9 Aralık 2026; kullanıcı: "boss bölümüne giriş taglarını 3b üretelim ve köprünün tam karşısına 3b olarak koyalım içinden geçilebilir olsun meshyai ile yine"; seçim: tek ortak taş zafer takı). Kareler Meshy modelinin render'ı (araclar/tak_kare.mjs, gorsel/hammeshy/tak.glb); sayılar araclar/tak-kare.json'dan.
const TAK_RESIM = {
  arka: "tak-arka", on: "tak-on", w: 258, h: 360,
  merkez: [130.8, 260.2],                       // resimde takın zemin merkezi (iki ayak tabanının ortası)
  arkaTaban: [65.7, 199.6], arkaR: [47.1, 35.5], // uzak ayak taban merkezi ve taban elipsi yarıçapları (resim px)
  onTaban: [199.2, 318.9], onR: [47.0, 35.4],     // yakın ayak
  carpismaOran: 0.6,                             // çarpışma elipsi = taban elipsi × oran (kaide kenarına oyuncu biraz girebilir, geçit rahat kalır)
  arkaKutular: [[24, 0, 112, 40], [0, 40, 149, 40], [1, 80, 153, 40], [26, 120, 125, 40], [6, 160, 114, 40], [6, 200, 114, 39]],
  onKutular: [[111, 48, 62, 32], [108, 80, 85, 40], [113, 120, 128, 40], [132, 160, 111, 40], [157, 200, 84, 40], [160, 240, 81, 40], [145, 280, 113, 40], [153, 320, 102, 40]],
};
// UTK1 (11 Ara 2026; kullanıcı: "Her ülkenin giriş tagı aynı çıkıyor. Giriş taglarını düzelt.", seçim "Ülkeye özgü 3B tak"):
// Ülke takı TAK_ULKE'de ise yolculukTakTanim kullanılır; değilse boyalı ortak tak sürer. yolculukTakResmi yalnız boyalı yedektir:
// Dünya Turu'nda ortak taş tak ülkenin paletiyle boyanır (taşın gölge ve oyma ayrıntısı kalır, renk ülkenin vurgu ve duvar renginden). Normal oyunda taş tak.
const _takBoyali = new Map();
function yolculukTakResmi(anahtar) {
  if (typeof gorsel !== "function") return null;
  const im = gorsel(anahtar);
  const u = (typeof game !== "undefined" && game && game.dunyaTuru && typeof turUlkesi === "function") ? turUlkesi() : null;
  if (!u || !u.palet) return im;
  if (!im) return null;
  const k = `${anahtar}:${u.kod}`;
  const hazir = _takBoyali.get(k);
  if (hazir) return hazir;
  const w = im.naturalWidth || im.width, h = im.naturalHeight || im.height;
  if (!w || !h || typeof document === "undefined") return im;
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const x = c.getContext("2d");
  if (!x) return im;
  x.drawImage(im, 0, 0);
  x.globalCompositeOperation = "color"; // parlaklık taşta kalır, ton ve doygunluk paletten
  const gr = x.createLinearGradient(0, 0, 0, h);
  gr.addColorStop(0, u.palet.vurgu1); gr.addColorStop(0.55, u.palet.vurgu2 || u.palet.vurgu1); gr.addColorStop(1, u.palet.duvar);
  x.globalAlpha = 0.62;
  x.fillStyle = gr; x.fillRect(0, 0, w, h);
  x.globalCompositeOperation = "destination-in"; x.globalAlpha = 1; // saydam kenarlar resimdeki gibi
  x.drawImage(im, 0, 0);
  c.dataset.kaynak = `${anahtar}-${u.kod}`; // hata ayıklama / sınama: tuvalin hangi takın boyası olduğu
  _takBoyali.set(k, c);
  return c;
}
// UTK1: Dünya Turu'nda ülke takı TAK_ULKE'de varsa onun tanımı, yoksa ortak TAK_RESIM. Ülke başına önbellekli.
const _takUlkeTanim = new Map();
function yolculukTakTanim() {
  try {
    if (typeof TAK_ULKE === "undefined") return TAK_RESIM;
    if (typeof game === "undefined" || !game || !game.dunyaTuru || typeof turUlkesi !== "function") return TAK_RESIM;
    const u = turUlkesi();
    if (!u || !u.kod) return TAK_RESIM;
    const kod = String(u.kod).toUpperCase();
    if (!TAK_ULKE[kod]) return TAK_RESIM;
    const hazir = _takUlkeTanim.get(kod);
    if (hazir) return hazir;
    const v = TAK_ULKE[kod];
    const t = {
      arka: `tak-${kod}-arka`, on: `tak-${kod}-on`, ulke: kod,
      w: v.w, h: v.h, merkez: v.merkez, arkaTaban: v.arkaTaban, arkaR: v.arkaR,
      onTaban: v.onTaban, onR: v.onR, carpismaOran: TAK_RESIM.carpismaOran,
      arkaKutular: v.arkaKutular, onKutular: v.onKutular,
    };
    _takUlkeTanim.set(kod, t);
    return t;
  } catch (e) { return TAK_RESIM; }
}
// Takın yerleşimi: son köprünün tam karşısında, arena tarafındaki karada. Resim yüklenmesine bağlı değil.
function yolculukTakYer(d) {
  if (!d) d = (typeof game !== "undefined" && game && game._yolculukDuzen) ? game._yolculukDuzen : null;
  if (!d) return null;
  const T = yolculukTakTanim();
  if (d._tak && d._tak.tanim === T) return d._tak;
  try {
    const k = yolculukArenaKapiKutu(d);
    if (!k) return null;
    const o = T.carpismaOran;
    const x = k.x + 4 - (T.arkaTaban[0] - T.arkaR[0]);  // uzak ayağın taban elipsinin sol kenarı kapı kutusunun soluna (kıyı + köprü payı hesaplı) 4 px içeride
    const y = k.cy - T.merkez[1];                        // takın zemin merkezi yürüme hattında (son köprünün cy'si)
    const arka = { x: x + T.arkaTaban[0], y: y + T.arkaTaban[1], rx: T.arkaR[0] * o, ry: T.arkaR[1] * o };
    const on = { x: x + T.onTaban[0], y: y + T.onTaban[1], rx: T.onR[0] * o, ry: T.onR[1] * o };
    const kx0 = Math.min(arka.x - T.arkaR[0], on.x - T.onR[0]), kx1 = Math.max(arka.x + T.arkaR[0], on.x + T.onR[0]);
    const ky0 = arka.y - T.arkaR[1], ky1 = on.y + T.onR[1];
    const t = { x, y, w: T.w, h: T.h, cx: x + T.merkez[0], cy: k.cy, arka, on, kutu: { x: kx0, y: ky0, w: kx1 - kx0, h: ky1 - ky0 }, tanim: T };
    d._tak = t;
    return t;
  } catch (e) { return null; }
}
// Takın ayakları katı: (x, y) noktası r yarıçaplı daireyle ayak elipslerinden birine değiyor mu
function yolculukTakCarpisir(x, y, r) {
  if (typeof yolculukAcik === "function" && !yolculukAcik()) return false;
  if (typeof game === "undefined" || !game || !game._yolculukDuzen) return false;
  const t = yolculukTakYer(game._yolculukDuzen);
  if (!t) return false;
  const ayaklar = [t.arka, t.on];
  for (let i = 0; i < ayaklar.length; i++) {
    const p = ayaklar[i];
    const ax = (x - p.x) / (p.rx + r), ay = (y - p.y) / (p.ry + r);
    if (ax * ax + ay * ay < 1) return true;
  }
  return false;
}
// (x, y, w, h) kutusu arena kapısı kutusuna (24 px şişirilmiş) değiyor mu
function yolculukArenaKapida(d, x, y, w, h) {
  try {
    const k = yolculukArenaKapiKutu(d);
    if (!k) return false;
    if (x < k.x + k.w + 24 && x + w > k.x - 24 && y < k.y + k.h + 24 && y + h > k.y - 24) return true;
    const t = yolculukTakYer(d);
    if (t) {
      const b = t.kutu;
      if (x < b.x + b.w + 24 && x + w > b.x - 24 && y < b.y + b.h + 24 && y + h > b.y - 24) return true;
    }
    return false;
  } catch (e) { return false; }
}

// GOR1C: tema parçaları — arena girişi, başlangıç tabelası, temizlenen bölgenin bayrağı. Yalnız ekranda olan çizilir;
// hiçbiri duvar/çarpışma eklemez, oyuncunun arkasında (hayaletlerden ve oyuncudan önce) çizilir.
// LAV3b: köprü bayrağı rüzgârda sallanır. Resim yatay şeritlere bölünür; bayrak bezinin bölgesinde (üst çubuğun altı, direk
// kökünün üstü) şeritler aşağı doğru artan genlikle yana kayar (dalga). Üst topuz, çubuk ve kaide sabit. Az hareket: düz çizim.
// Saf: bayrakKayma(t, faz, oran) → px (testlenir). Ortak nesne yok, sayı döner.
function bayrakKayma(t, faz, oran, genlik = 1.6) {
  const a = Math.min(1, Math.max(0, (oran - 0.16) / 0.38)); // 0.16..0.54 arası bez: aşağı doğru genlik artar
  return genlik * a * (Math.sin(t * 2.2 - oran * 5 + faz * 6.283) * 0.75 + Math.sin(t * 3.7 + faz * 9 - oran * 3) * 0.25);
}
function yolculukBayrakCiz(ctx, anahtar, x, y, w, h, t, faz) {
  const im = gorsel(anahtar);
  if (!im) return false;
  const kw = im.naturalWidth || im.width, kh = im.naturalHeight || im.height, o = Math.min(w / kw, h / kh), dw = kw * o, dh = kh * o;
  const dx = x + (w - dw) / 2, dy = y + h - dh;
  if (yolculukAzHareket()) { ctx.drawImage(im, dx, dy, dw, dh); return true; }
  const N = 14, sh = kh / N, dsh = dh / N;
  for (let i = 0; i < N; i++) {
    const oran = (i + 0.5) / N, kay = bayrakKayma(t, faz, oran, dw * 0.055);
    // şeritler 0,5 ekran pikseli bindirilir (ek yeri görünmesin); kaynakta aynı oranda bindirilir ki resim basılmasın
    const pd = i < N - 1 ? 0.5 : 0, ps = pd * sh / dsh;
    ctx.drawImage(im, 0, i * sh, kw, sh + ps, dx + kay, dy + i * dsh, dw, dsh + pd);
  }
  return true;
}
function yolculukTemaParcalariCiz(ctx, kip) {
  if (!yolculukAcik() || !game || !game._yolculukDuzen) return;
  const cam = game.camera || { x: 0, y: 0 }, W = game.W || 0, H = game.H || 0, A = YOLCULUK_AYAR, d = game._yolculukDuzen;
  const gorunur = (x, y, w, h) => !(x + w < cam.x || x > cam.x + W || y + h < cam.y || y > cam.y + H);
  const Z = window.ZEM3A;
  const durumlar = game._zem3aTema || (game._zem3aTema = {});
  const parca = (anahtar, x, y, w, h, alt, sal) => {
    const on = Z ? Z.onKutu(x, y, w, h, alt == null ? y + h : alt) : false;
    if (kip === "arka" && on) return;
    if (kip === "on" && !on) return;
    const durum = durumlar[anahtar] || (durumlar[anahtar] = {});
    if (!on) durum._solma = 1;
    const eski = ctx.globalAlpha;
    if (on) { const a = Z.alfa(durum, x, y, w, h); if (a !== 1) ctx.globalAlpha = eski * a; }
    if (!(sal && yolculukBayrakCiz(ctx, anahtar, x, y, w, h, performance.now() / 1000, x * 0.0173 + y * 0.0071))) gorselKutuya(ctx, anahtar, x, y, w, h, anahtar !== yolculukTemaParca("arena"));
    ctx.globalAlpha = eski;
  };
  const takParca = (anahtar, im, alt, kutular) => {
    const on = Z ? Z.onKutu(tak.x, tak.y, tak.w, tak.h, alt) : false;
    if (kip === "arka" && on) return;
    if (kip === "on" && !on) return;
    const durum = durumlar[anahtar] || (durumlar[anahtar] = {});
    if (!on) durum._solma = 1;
    const eski = ctx.globalAlpha;
    if (on) { const a = Z.alfa(durum, tak.x, tak.y, tak.w, tak.h, kutular.map((k) => [tak.x + k[0], tak.y + k[1], k[2], k[3]])); if (a !== 1) ctx.globalAlpha = eski * a; }
    ctx.drawImage(im, tak.x, tak.y, tak.w, tak.h);
    ctx.globalAlpha = eski;
  };
  const tak = window.__kapiYok ? null : yolculukTakYer(d); // __kapiYok: sınama kancası (kapı maliyeti ölçümü)
  let takA = null, takO = null;
  if (tak) {
    if (tak.tanim.ulke) { takA = gorsel(tak.tanim.arka); takO = gorsel(tak.tanim.on); } // UTK1: ülke resmi yüklenmediyse null → çizilmez
    else { takA = yolculukTakResmi(TAK_RESIM.arka); takO = yolculukTakResmi(TAK_RESIM.on); }
  }
  if (tak && takA && takO && gorunur(tak.x, tak.y, tak.w, tak.h)) { takParca(tak.tanim.arka, takA, tak.arka.y, tak.tanim.arkaKutular); takParca(tak.tanim.on, takO, tak.on.y, tak.tanim.onKutular); }
  else if (tak && kip !== "on" && gorunur(tak.x, tak.y, tak.w, tak.h)) { // DNT-D-D2-3: resim yüklenmediyse katı ayaklar basit taş sütun olarak görünür (görünmez engel kalmaz)
    ctx.save();
    ctx.fillStyle = "#8b8478"; ctx.strokeStyle = "rgba(0,0,0,0.35)"; ctx.lineWidth = 2;
    for (const p of [tak.arka, tak.on]) { const w = p.rx * 1.6, h = 110; ctx.fillRect(p.x - w / 2, p.y - h, w, h); ctx.strokeRect(p.x - w / 2, p.y - h, w, h); }
    ctx.restore();
  }
  const tabelaK = yolculukTemaParca("tabela");
  if (tabelaK) {
    const b = yolculukBaslangic(), tw = 70, th = 70, tx = b.x + 70 - tw / 2, ty = b.y - 220;
    if (gorunur(tx, ty, tw, th)) parca(tabelaK, tx, ty, tw, th, ty + th);
  }
  const bayrakK = yolculukTemaParca("bayrak");
  if (bayrakK && Array.isArray(game.kopruAcik)) {
    for (let i = 0; i < d.zones.length; i++) {
      if (!game.kopruAcik[i]) continue;
      const g = d.zones[i].gate, bw = 56, bh = 56, bx = g.x1 + 10, by = g.cy - bh;
      if (gorunur(bx, by, bw, bh)) parca(bayrakK, bx, by, bw, bh, by + bh, true);
    }
  }
}

// Yürünebilir mi: duvar, diken, lav ve (köprü şeridi dışında) su engel
function yolculukYuruyebilir(x, y, r) {
  if (typeof collidesWalls === "function" && collidesWalls(x, y, r)) return false;
  if (typeof collidesSpikes === "function" && collidesSpikes(x, y, r)) return false;
  if (typeof collidesLavas === "function" && collidesLavas(x, y, r)) return false;
  if (typeof collidesWaters === "function" && collidesWaters(x, y, r)) {
    if (typeof koprudeMi === "function" && koprudeMi(x, y, r)) return true;
    if (game._yolculukDuzen) {
      const yari = yolculukKopruYurumeYari(r);
      for (const z of game._yolculukDuzen.zones) {
        if (x >= z.gate.x0 - 20 && x <= z.gate.x1 + 20 && Math.abs(y - z.gate.cy) <= yari) return true;
      }
    }
    return false;
  }
  return true;
}

// Bölge kutusunda (x0..x1) kaba ızgara taşkın doldurma: (ax, ay) noktasından (hx, hy)'ye yürüme yolu var mı (hücre 40 px).
// Hayalet yuvasının ağzı kapalı bir cepte kalmasın diye (oradan çıkan hayalet hapsolur, bölge temizlenemez).
function yolculukBolgedeUlasir(ax, ay, hx, hy, x0, x1, yur = yolculukYuruyebilir) {
  const A = YOLCULUK_AYAR, HUC = 40, r = 22, y0 = 40;
  x0 = 20 + Math.floor((x0 - 20) / HUC) * HUC; // yolculukYolVarMi ile aynı ızgara hizası (dar geçitler aynı görünsün)
  const nx = Math.max(1, Math.ceil((x1 - x0) / HUC)), ny = Math.ceil((A.worldH - 80) / HUC);
  const bul = (x, y) => Math.max(0, Math.min(ny - 1, Math.round((y - y0) / HUC))) * nx + Math.max(0, Math.min(nx - 1, Math.round((x - x0) / HUC)));
  // Hedef: ağzın çevresinde yürünebilir noktaların hücreleri (hayalet ağzın biraz altında/yanında belirir)
  const hedefler = new Set();
  for (const [ox, oy] of [[0, 0], [0, 20], [0, 40], [20, 0], [-20, 0], [20, 20], [-20, 20]]) {
    if (yur(hx + ox, hy + oy, r)) hedefler.add(bul(hx + ox, hy + oy));
  }
  if (!hedefler.size) return false;
  const bas = bul(ax, ay);
  const gorulen = new Uint8Array(nx * ny);
  const kuyruk = [bas];
  gorulen[bas] = 1;
  for (let q = 0; q < kuyruk.length; q++) {
    const c = kuyruk[q];
    if (hedefler.has(c)) return true;
    const ix = c % nx, iy = (c - ix) / nx;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const jx = ix + dx, jy = iy + dy;
      if (jx < 0 || jy < 0 || jx >= nx || jy >= ny) continue;
      const k = jy * nx + jx;
      if (gorulen[k]) continue;
      gorulen[k] = 1;
      if (!yur(x0 + jx * HUC, y0 + jy * HUC, r)) continue;
      kuyruk.push(k);
    }
  }
  return false;
}
// Yuvanın bölgesinin kutusu ve oradan kesin yürünebilen çıkış noktası (köprü ağzı ya da arena girişi)
function yolculukYuvaBolgesi(yv) {
  const d = game._yolculukDuzen, A = YOLCULUK_AYAR;
  if (yv.bolge >= 1 && yv.bolge <= A.zoneCount) {
    const z = d.zones[yv.bolge - 1];
    return { ax: z.gate.x0 - 70, ay: z.gate.cy, x0: z.ic ? z.ic.x0 : z.x0, x1: z.ic ? z.ic.x1 : z.gate.x0 + 20 };
  }
  return { ax: d.arena.x0 + 80, ay: yolculukOrtaY(), x0: d.arena.x0, x1: d.arena.x1 };
}

// Kaba ızgara taşkın doldurma: başlangıçtan hedefe yol var mı (hücre 40 px)
function yolculukYolVarMi(bx, by, hx, hy, yur = yolculukYuruyebilir) {
  const A = YOLCULUK_AYAR, HUC = 40, r = 22;
  const x0 = 20, y0 = 40;
  const nx = Math.ceil((A.worldW - 40) / HUC), ny = Math.ceil((A.worldH - 80) / HUC);
  const idx = (ix, iy) => iy * nx + ix;
  const hucre = (ix, iy) => ({ x: x0 + ix * HUC, y: y0 + iy * HUC });
  const sinirla = (ix, iy) => ({ ix: Math.max(0, Math.min(nx - 1, Math.round((ix - x0) / HUC))), iy: Math.max(0, Math.min(ny - 1, Math.round((iy - y0) / HUC))) });
  const bas = sinirla(bx, by), hedef = sinirla(hx, hy);
  const gorulen = new Uint8Array(nx * ny);
  const kuyruk = [idx(bas.ix, bas.iy)];
  gorulen[kuyruk[0]] = 1;
  for (let q = 0; q < kuyruk.length; q++) {
    const c = kuyruk[q], ix = c % nx, iy = (c - ix) / nx;
    if (ix === hedef.ix && iy === hedef.iy) return true;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const jx = ix + dx, jy = iy + dy;
      if (jx < 0 || jy < 0 || jx >= nx || jy >= ny) continue;
      const j = idx(jx, jy);
      if (gorulen[j]) continue;
      gorulen[j] = 1;
      const p = hucre(jx, jy);
      if (!yur(p.x, p.y, r)) continue;
      kuyruk.push(j);
    }
  }
  return false;
}

// Açık köprülerle başlangıçtan arenaya yol yoksa engelleri seyrelt (tohumlu, deterministik)
function yolculukYoluGarantile() {
  const A = YOLCULUK_AYAR;
  const b = yolculukBaslangic(), arena = { x: A.arenaHedefX || A.worldW - A.startW, y: yolculukOrtaY() }; // ULK1: ülkede arenanın ortası (sabit nokta denize düşebiliyor)
  const acik = game.kopruAcik.slice();
  game.kopruAcik = new Array(A.zoneCount).fill(true);
  let tamam = yolculukYolVarMi(b.x, b.y, arena.x, arena.y);
  for (let tur = 0; tur < 8 && !tamam; tur++) {
    // Bölge bölge fazla engelleri kaldır (son eklenenden başlayarak)
    for (const liste of [game.lavas, game.spikes, game.waters, game.walls]) {
      for (let i = liste.length - 1; i >= 0; i--) {
        const o = liste[i];
        if (o.gecit) continue;
        // Sınır duvarlarını, hayalet yuvalarını ve yapıları koru
        if (liste === game.walls && (i < 4 || o.yuva || o.anahtar)) continue;
        liste.splice(i, 1);
        if (o.donati && Array.isArray(game._yolculukDonatilar)) game._yolculukDonatilar = game._yolculukDonatilar.filter((q) => !(Math.abs(q.x - q.w / 2 - o.x) < 0.01 && Math.abs(q.y - q.h / 2 - o.y) < 0.01)); // DNT-D-D2-8: çarpışması kalkan süsün resmi de kalkar
        if (yolculukYolVarMi(b.x, b.y, arena.x, arena.y)) { tamam = true; break; }
      }
      if (tamam) break;
    }
  }
  game.kopruAcik = acik;
  if (typeof engelBicimleriniKur === "function") engelBicimleriniKur();
}

// ---------- çizim ----------
// Geçit nehri: tema suları gibi renk geçişi, eğri kıyılar, taş/kamış. Bir kez temaya özel döşeme çizilir;
// her karede yalnız görünen parça basılır, parıltı çizgileri kaydırılarak canlanır (gölge yok).
const YOLCULUK_GECIT = { anahtar: "", tuval: null, h: 0 };
function yolculukGecitTemasi() {
  try {
    if (typeof turUlkesi === "function") {
      const u = turUlkesi();
      if (u && typeof ulkeTemasi === "function") return ulkeTemasi(u);
    }
  } catch (e) { /* tema yoksa */ }
  return typeof getTheme === "function" ? getTheme()
    : { floor: "#1e293b", wall: "#475569", wallDark: "#1e293b", waterTop: "#1e7fd6", waterBot: "#0a3a8a" };
}
function yolculukGecitDoseme(th) {
  const w = YOLCULUK_AYAR.gateW, h = YOLCULUK_AYAR.worldH - 60;
  const anahtar = [w, h, th.waterTop, th.waterBot, th.wall, th.wallDark, th.floor].join("|");
  if (YOLCULUK_GECIT.anahtar === anahtar) return YOLCULUK_GECIT;
  let c = null, cx = null;
  try { c = document.createElement("canvas"); c.width = w; c.height = h; cx = c.getContext("2d"); } catch (e) { cx = null; }
  if (!cx) { YOLCULUK_GECIT.anahtar = anahtar; YOLCULUK_GECIT.tuval = null; return YOLCULUK_GECIT; }
  const g = cx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, th.waterTop || "#1e7fd6"); g.addColorStop(1, th.waterBot || "#0a3a8a");
  cx.fillStyle = g; cx.fillRect(0, 0, w, h);
  // Durağan dalga çizgileri (tema gölü gibi)
  cx.strokeStyle = "rgba(255,255,255,0.16)"; cx.lineWidth = 1.5;
  for (let y = 18, k = 0; y < h - 6; y += 26, k++) {
    const sol = 10 + Math.sin(y * 0.05) * 2, sag = w - 10 - Math.sin(y * 0.045 + 1.3) * 2;
    cx.beginPath();
    for (let x = sol; x <= sag; x += 8) {
      const yy = y + Math.sin((x + k * 7) / 17) * 1.8;
      if (x === sol) cx.moveTo(x, yy); else cx.lineTo(x, yy);
    }
    cx.stroke();
  }
  // Eğri kıyılar: tema zemin/kenar rengi, iki yanda
  const kiyi = (taraf) => {
    const puan = [];
    for (let y = 0; y <= h; y += 8) {
      const kalin = 9 + Math.sin(y * 0.018 + (taraf < 0 ? 0 : 1.7)) * 2.2 + Math.sin(y * 0.007) * 1.4;
      puan.push([taraf < 0 ? kalin : w - kalin, y]);
    }
    cx.beginPath(); cx.moveTo(taraf < 0 ? 0 : w, 0);
    for (const [x, y] of puan) cx.lineTo(x, y);
    cx.lineTo(taraf < 0 ? 0 : w, h); cx.closePath();
    cx.fillStyle = th.wallDark || th.wall || "#1e293b"; cx.fill();
    cx.beginPath();
    puan.forEach(([x, y], i) => (i ? cx.lineTo(x, y) : cx.moveTo(x, y)));
    cx.strokeStyle = th.wall || th.floor || "#475569"; cx.lineWidth = 2.5; cx.stroke();
  };
  kiyi(-1); kiyi(1);
  // Kıyıda birkaç tema taşı ve kamış (tohumlu)
  const rast = (n) => { const s = Math.sin(n * 91.7 + 13) * 43758.5453; return s - Math.floor(s); };
  for (let i = 0; i < 14; i++) {
    const y = 18 + rast(i) * (h - 36), sol = rast(i + 20) < 0.5;
    const x = sol ? 5 + rast(i + 3) * 7 : w - 5 - rast(i + 3) * 7;
    if (rast(i + 30) < 0.45) {
      cx.strokeStyle = "#4d7c0f"; cx.lineWidth = 1.4;
      for (let j = 0; j < 3; j++) {
        cx.beginPath(); cx.moveTo(x + j * 1.5, y);
        cx.lineTo(x + j * 1.5 + Math.sin(y * 0.05 + j) * 2, y - 7 - j * 2); cx.stroke();
      }
    } else {
      const r = 2.2 + rast(i + 7) * 2.6;
      cx.fillStyle = "rgba(0,0,0,0.25)"; cx.beginPath(); cx.ellipse(x + 1, y + 1.5, r, r * 0.75, 0, 0, Math.PI * 2); cx.fill();
      cx.fillStyle = th.wall || "#64748b"; cx.beginPath(); cx.ellipse(x, y, r, r * 0.75, 0, 0, Math.PI * 2); cx.fill();
      cx.fillStyle = "rgba(255,255,255,0.18)"; cx.beginPath(); cx.ellipse(x - r * 0.3, y - r * 0.3, r * 0.45, r * 0.32, 0, 0, Math.PI * 2); cx.fill();
    }
  }
  YOLCULUK_GECIT.anahtar = anahtar; YOLCULUK_GECIT.tuval = c; YOLCULUK_GECIT.h = h;
  return YOLCULUK_GECIT;
}
// GOR1C: tema nehir resmi deseni (resim başına bir kez kurulur; karo genişliği şerit genişliğine ölçeklenir)
let _gecitNehirDesen = null;
// Geçit nehrinin suyu: kod kıvrımlı kıyıyı kendisi çizer ve içini kırpar; içine yalnız KIYISIZ su dokusu döşenir.
// (yol<n>-nehir ve nehir-doku resimlerinin kendi kıyısı ve çimeni var; kıvrımlı kanala uymuyor, ortada düz şerit kalıyordu.)
// Normal temada tema<n>-su (Volkan'da kaplıca suyu), Dünya Turu'nda dere suyu dokusu (dere-su; yoksa berrak mavi tema4-su).
// Dünya Turu ortak nehir dokusunun kıyısız orta şeridi: 160×256 tuval, iki yönde de kusursuz döşenir.
let _ortakNehirKaro = null;
function yolculukOrtakNehirKaro() {
  if (typeof gorsel !== "function") return null;
  const im = gorsel("yol-nehir-ortak");
  if (!im) return null;
  if (_ortakNehirKaro && _ortakNehirKaro.im === im) return _ortakNehirKaro.tuval;
  let tuval = null;
  try {
    const c = document.createElement("canvas");
    c.width = 160; c.height = 256;
    const cx = c.getContext("2d");
    cx.drawImage(im, 88, 0, 80, 256, 0, 0, 80, 256);
    cx.save(); cx.translate(160, 0); cx.scale(-1, 1);
    cx.drawImage(im, 88, 0, 80, 256, 0, 0, 80, 256); cx.restore();
    c._karo = 160;
    tuval = c;
  } catch (e) { tuval = null; }
  _ortakNehirKaro = { im, tuval };
  return tuval;
}
function yolculukNehirSuyu() {
  if (typeof gorsel !== "function") return null;
  if (typeof game !== "undefined" && game && game.dunyaTuru) {
    const ortak = yolculukOrtakNehirKaro();
    if (ortak) return ortak;
  }
  let k = gorsel("dere-su") ? "dere-su" : "tema4-su";
  if (typeof game !== "undefined" && game && !game.dunyaTuru) {
    let n = 1;
    try {
      const th = typeof getTheme === "function" ? getTheme() : null;
      if (th && typeof LEVEL_THEMES !== "undefined") { const i = LEVEL_THEMES.indexOf(th); if (i >= 0) n = i + 1; }
    } catch (e) { n = 1; }
    k = n === 5 ? "doku-kaplica" : `tema${n}-su`;
  }
  return gorsel(k) || gorsel("tema4-su") || null;
}
const NEHIR_SU_KARO = 256; // su dokusunun dünyadaki karo boyu (göllerdeki tema suyuyla aynı ölçek)

// SEL1: şelale kareleri (an-selale-*) mavi çizilmiş (~200°); dere temanın suyunu alır. Kullanıcı (28 Kasım): "şelale ile dere
// rengi farklı". Tonlar ekranda çizilmiş derenin ölçülen renginden (doku ortalaması gölge/yosun yüzünden yanıltıyordu):
// Mor Şato 261°, Orman 159°, Çöl 174°, Buz 198° (şelaleyle aynı: boyanmaz), Volkan 169°, Uzay 221°. Dünya Turu'nun deresi mavi.
// Kareler gorselRenkli ile boyanır (aydınlık korunur, köpük açık kalır).
const SELALE_TON = { 1: 261, 2: 159, 3: 174, 4: null, 5: 169, 6: 221 };
function yolculukSelaleRengi() {
  if (typeof game === "undefined" || !game || game.dunyaTuru) return null;
  let n = 1;
  try {
    const th = typeof getTheme === "function" ? getTheme() : null;
    if (th && typeof LEVEL_THEMES !== "undefined") { const i = LEVEL_THEMES.indexOf(th); if (i >= 0) n = i + 1; }
  } catch (e) { n = 1; }
  const ton = SELALE_TON[n];
  return ton == null ? null : `hsl(${ton}, 62%, 50%)`;
}
function yolculukNehirDesen(ctx, im) {
  if (_gecitNehirDesen && _gecitNehirDesen.im === im) return _gecitNehirDesen.desen;
  let desen = null;
  try {
    // TBL1: desen resim öğesinden değil tuval kopyasından kurulur (gorsel.js desenKaynagi): klasik bölümlerin tema<n>-su resmi
    // IMG olduğu için nehir ekrandayken her kare çok yavaştı. Ölçek ve akış aynı (kopya aynı boyda).
    desen = ctx.createPattern(typeof desenKaynagi === "function" ? desenKaynagi(im) : im, "repeat");
    const o = (im._karo || NEHIR_SU_KARO) / (im.naturalWidth || im.width || 1);
    if (desen && desen.setTransform && typeof DOMMatrix === "function") desen.setTransform(new DOMMatrix([o, 0, 0, o, 0, 0]));
  } catch (e) { desen = null; }
  _gecitNehirDesen = { im, desen, o: desen ? (im._karo || NEHIR_SU_KARO) / (im.naturalWidth || im.width || 1) : 1, ofsY: 0, ofsX: 0 };
  return desen;
}
// LAV3b: nehir ve dere suyu akar. Desen dönüşümü (ölçek + kayma) zamanla değişir: dokunun karo boyu içinde aşağı doğru kayar,
// hafif yanal salınır; bölge başına faz. Ortak DOMMatrix yeniden kullanılır (karede yeni nesne yok). Az hareket: sabit.
// Saf: kayma değeri nehirAkisOfseti(zaman, faz, karo) → {x, y} (testlenir).
const NEHIR_AKIS_HIZ = 16; // px/sn (karo boyundan bağımsız, yavaş akış)
const _nehirOfs = { x: 0, y: 0 };
function nehirAkisOfseti(zaman, faz, karo) {
  _nehirOfs.y = (((zaman * NEHIR_AKIS_HIZ + faz * karo) % karo) + karo) % karo;
  _nehirOfs.x = Math.sin(zaman * 0.37 + faz * 6.283) * 3.2;
  return _nehirOfs;
}
let _nehirMat = null;
function yolculukNehirAkit(desen, zaman, faz) {
  const G = _gecitNehirDesen;
  if (!desen || !G || G.desen !== desen || !desen.setTransform || typeof DOMMatrix !== "function") return;
  const karo = G.im._karo || NEHIR_SU_KARO;
  const of = nehirAkisOfseti(zaman, faz, karo);
  G.ofsX = of.x; G.ofsY = of.y;
  if (!_nehirMat) _nehirMat = new DOMMatrix();
  _nehirMat.a = G.o; _nehirMat.d = G.o; _nehirMat.e = of.x; _nehirMat.f = of.y;
  try { desen.setTransform(_nehirMat); } catch (e) { /* eski tarayıcı: sabit doku */ }
}
// KLT1: köprünün kilidi açılınca ortasında belirgin bir "kilit açıldı" görseli (1,4 sn): açık kilit resmi (kilit-acik) büyüyerek
// belirir, altın parıltı ve sekiz kıvılcım saçar, sonra yükselip söner. Kullanıcı (28 Kasım): "kilit açıldı da bir görsel çıkmıyor"
// (eskisi köprünün sol kenarında 24 px, 0,4 sn idi). Bittiyse false döner.
function yolculukKilitAcilisCiz(ctx, x, y, t0) {
  const SURE = 1400, gecen = performance.now() - t0;
  if (gecen < 0 || gecen > SURE) return false;
  const u = gecen / SURE, az = typeof animAzHareket === "function" && animAzHareket();
  const giris = Math.min(1, u / 0.22), c = 1.70158; // ease-out-back
  const olcek = az ? 1 : 1 + (c + 1) * Math.pow(giris - 1, 3) + c * Math.pow(giris - 1, 2);
  const cikis = u > 0.62 ? (u - 0.62) / 0.38 : 0;
  const alfa = az ? 1 - cikis : Math.min(1, giris * 1.5) * (1 - cikis);
  const yuk = az ? 0 : -cikis * 30 + Math.sin(gecen / 160) * (cikis ? 0 : 2);
  const boy = 64 * Math.max(0.05, olcek);
  ctx.save();
  ctx.translate(x, y + yuk);
  // altın parıltı
  const R = 70 * (0.6 + giris * 0.6);
  const gr = ctx.createRadialGradient(0, 0, 0, 0, 0, R);
  gr.addColorStop(0, "rgba(255,226,120,0.75)"); gr.addColorStop(0.45, "rgba(255,196,60,0.28)"); gr.addColorStop(1, "rgba(255,196,60,0)");
  ctx.globalAlpha = alfa; ctx.globalCompositeOperation = "lighter";
  ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.fill();
  if (!az) { // sekiz kıvılcım dışa saçılır
    const d = 18 + Math.min(1, u / 0.5) * 58;
    for (let k = 0; k < 8; k++) {
      const a = k * Math.PI / 4 + 0.3;
      ctx.globalAlpha = alfa * (1 - Math.min(1, u / 0.7));
      ctx.fillStyle = k % 2 ? "#fff7d1" : "#ffd65a";
      ctx.beginPath(); ctx.arc(Math.cos(a) * d, Math.sin(a) * d, 3.2 - u * 2, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = alfa;
  if (typeof gorsel === "function" && gorsel("kilit-acik")) gorselKutuya(ctx, "kilit-acik", -boy / 2, -boy / 2, boy, boy);
  else { ctx.font = `${Math.round(boy * 0.8)}px sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("🔓", 0, 0); }
  ctx.restore();
  return true;
}

// KLT1: açılan köprülerin kilit görselleri; render() bunu karakterlerin ve efektlerin üstünde çağırır (köprü resmi örtmesin)
function yolculukKilitleriCiz(ctx) {
  if (!game || !game._kilitAcilis || !game._yolculukDuzen) return;
  for (const k of Object.keys(game._kilitAcilis)) {
    const z = game._yolculukDuzen.zones[k]; if (!z) { delete game._kilitAcilis[k]; continue; }
    const g = z.gate;
    if (!yolculukKilitAcilisCiz(ctx, (g.x0 + g.x1) / 2, (g.bridgeY0 + g.bridgeY1) / 2, game._kilitAcilis[k])) delete game._kilitAcilis[k];
  }
}

// UYUM: nehir kıyı şeridi anahtarı (klasik: tema<n>-kenar, Dünya Turu: aile-<A>-kenar); resim yoksa null (eski düz kıyı)
function yolculukKenarAnahtari() {
  if (typeof game !== "undefined" && game && game.dunyaTuru) {
    const u = typeof turUlkesi === "function" ? turUlkesi() : null;
    const A = u && typeof ulkeKodla === "function" ? (ulkeKodla(u.kod) || {}).aile : null;
    return A ? `aile-${A}-kenar` : null;
  }
  let n = 1;
  try {
    const th = typeof getTheme === "function" ? getTheme() : null;
    if (th && typeof LEVEL_THEMES !== "undefined") { const i = LEVEL_THEMES.indexOf(th); if (i >= 0) n = i + 1; }
  } catch (e) { n = 1; }
  return `tema${n}-kenar`;
}
// Bölgenin iki kıyısı için kenar şeridi tuvalleri (bölge başına bir kez; dar ve uzun, kare başına yalnız görünen dilim basılır)
const NEHIR_SERIT = 12;
// EGK1: eğik nehrin kıyı şeridi tek büyük tuval yerine 256 px yüksekliğinde parçalarla (bellek)
function egikBankParcalari(egri, gy0, gy1, taraf, im, E) {
  const out = [], pad = 16, W = YOLCULUK_AYAR.worldW;
  for (let a = gy0; a < gy1; a += 256) {
    const nok = []; let mn = Infinity, mx = -Infinity;
    for (let y = a; y <= Math.min(gy1, a + 258); y += 1.5) { const x = egri.merkez + egri.offset(y) + taraf * egri.yari(y); if (x < -120 || x > W + 120) continue; nok.push({ x, y }); mn = Math.min(mn, x); mx = Math.max(mx, x); }
    if (nok.length < 3) continue;
    const c = document.createElement("canvas"), y0 = nok[0].y - pad; c.width = Math.ceil(mx - mn + 2 * pad); c.height = Math.ceil(nok[nok.length - 1].y - y0 + pad);
    const cx = c.getContext("2d"); if (!cx) return null;
    cx.translate(pad - mn, -y0); E.seritDizi(cx, nok, im, NEHIR_SERIT, taraf < 0 ? -1 : 1, 4);
    nehirKiyiGolge(cx, egri, taraf, gy0, gy1, a, Math.min(gy1, a + 256));
    out.push({ c, x: mn - pad, y: y0 });
  }
  return out;
}
// TLF1: kıyının suya düşen iç gölgesi (15 ve 7 px'lik iki saydam çizgi) kıyı şeridinin tuvaline bir kez pişer; eskiden her karede çiziliyordu
function nehirKiyiGolge(cx, egri, taraf, gy0, gy1, a, b) {
  const x = (y, t) => egri.merkez + egri.offset(y) + t * egri.yari(y), y0 = Math.max(gy0, a - 40), y1 = Math.min(gy1, b + 40), kiyi = new Path2D(), su = new Path2D();
  for (let y = y0; y <= y1; y += 4) { kiyi[y === y0 ? "moveTo" : "lineTo"](x(y, taraf), y); su[y === y0 ? "moveTo" : "lineTo"](x(y, taraf), y); }
  for (let y = y1; y >= y0; y -= 4) su.lineTo(egri.merkez + egri.offset(y), y);
  su.closePath();
  cx.save(); cx.beginPath(); cx.rect(-1e4, a, 3e4, b - a); cx.clip(); cx.clip(su); cx.globalCompositeOperation = "destination-over"; cx.lineJoin = "round";
  cx.strokeStyle = "rgba(0,0,0,0.26)"; cx.lineWidth = 15; cx.stroke(kiyi); cx.strokeStyle = "rgba(0,0,0,0.16)"; cx.lineWidth = 7; cx.stroke(kiyi);
  cx.restore();
}
function yolculukBankSerit(z, egri, gy0, gy1) {
  const k = yolculukKenarAnahtari();
  const im = k && typeof gorsel === "function" ? gorsel(k) : null;
  const E = typeof ENGEL !== "undefined" ? ENGEL : null;
  if (!im || !E || !E.seritDizi) return null;
  if (z._gecitSerit && z._gecitSerit.im === im) return z._gecitSerit;
  const yap = (taraf) => {
    const nok = [];
    if (egri.egim) return egikBankParcalari(egri, gy0, gy1, taraf, im, E); // EGK1
    for (let y = gy0; y <= gy1; y += 3) { const c = egri.merkez + egri.offset(y), ya = egri.yari(y); nok.push({ x: c + taraf * ya, y }); }
    let mn = Infinity, mx = -Infinity;
    for (const q of nok) { mn = Math.min(mn, q.x); mx = Math.max(mx, q.x); }
    const pad = 16, c = document.createElement("canvas");
    c.width = Math.ceil(mx - mn + 2 * pad); c.height = Math.ceil(gy1 - gy0 + 2 * pad);
    const cx = c.getContext("2d");
    if (!cx) return null;
    cx.translate(pad - mn, pad - gy0);
    E.seritDizi(cx, nok, im, NEHIR_SERIT, taraf < 0 ? -1 : 1, 4);
    nehirKiyiGolge(cx, egri, taraf, gy0, gy1, gy0, gy1);
    return { c, x: mn - pad, y: gy0 - pad };
  };
  let sol = null, sag = null;
  try { sol = yap(-1); sag = yap(1); } catch (e) { sol = sag = null; }
  return (z._gecitSerit = sol && sag ? { im, sol, sag } : null);
}
// SEL2: dereyle uyumlu şelale (an-selale2 / an-selale3) ve derede sıçrayan balık (an-balik-1..6). Yalnız görsel: çarpışma, ağ ve
// oyun kuralı değişmez. Kullanıcı (28 Kasım): "şelaleler daha uyumlu olsun dere ile ... derede de zıplayan balıklar olsun".
// Balık: game.baliklar ({ x, y, bas, ayna, z }), harita değişince (_yolculukDuzen yeni) sıfırlanır; zaman şelalenin saatiyle.
// Tohumlu sayaçla doğar (Math.random yok); yalnız görünen derede, köprüde ve şelalede değil; "az hareket"te hiç doğmaz.
// BLK2 (29 Kasım 2026, kullanıcı: "balıkları çeşitlendirelim neden aynı balık zıplasın ayrıca balıklar küçük olsun aşırı büyük olmuş"):
// her sıçrama tohumlu bir tür seçer (balik-tur-1..6, art arda aynı tür olmaz); balık tek resimle KODLA sıçrar: parabolik yay,
// burun hız yönüne döner, suya girişte ve çıkışta halka + damla. Kesimde en uzun balığın en büyük kenarı 96 px (ref); ekranda
// uzun kenar 30 px (avcı ~68 px: ~%44). Tür resmi yoksa eski an-balik kare dizisi küçültülmüş boyda yedek olarak çizilir.
const BALIK = { sure: 1.3, ucus: 0.9, tur: 6, ref: 96, uzun: 30, yay: 30, yatay: 26, enCok: 2, araMin: 2.5, araAz: 2.5,
  adet: 6, olcek: 0.2, genis: 153, yuks: 192, suX: 76.5, suY: 165 };

function yolculukBalikDogur(z, egri, cam, H, vy0, vy1, zaman, bolum, ulke) {
  if (!game.baliklar || game._baliklarDuzen !== game._yolculukDuzen) {
    game.baliklar = [];
    game._baliklarDuzen = game._yolculukDuzen;
  }
  if (yolculukAzHareket()) return;
  if (game.baliklar.length >= BALIK.enCok) return;

  if (z._balikT === undefined) {
    z._balikT = zaman + 0.5 + 1.5 * yolculukRastgele(bolum, ulke, z.i, 600);
    return;
  }
  if (zaman < z._balikT) return;

  z._balikN = (z._balikN || 0) + 1;
  const denemeSayisi = 6;
  let bulundu = false;

  for (let n = 0; n < denemeSayisi; n++) {
    const r = (idx) => yolculukRastgele(bolum, ulke, z.i, 610 + (z._balikN - 1) * 8 + idx);
    const aralik = vy1 - vy0 - 100;
    if (aralik < 0) {
      z._balikT = zaman + 0.5;
      return;
    }
    const y = vy0 + 70 + r(2 * n) * aralik;

    if (y < 90 || y > YOLCULUK_AYAR.worldH - 90) continue;
    if (!(y < egri.duzUst - 10 || y > egri.duzAlt + 95)) continue;

    let gecitEngel = false;
    for (const d of (z._gecitDusmeler || [])) {
      if (!(y < d.y - 70 || y > d.y + 60)) { gecitEngel = true; break; }
    }
    if (gecitEngel) continue;

    if (y < cam.y + 40 || y > cam.y + H - 10) continue;

    const lim = egri.yari(y) - 8 - 22;
    if (lim < 6) continue;

    const x = egri.merkez + egri.offset(y) + (r(2 * n + 1) * 2 - 1) * lim;

    // tür: tohumlu; bir önceki sıçramayla aynıysa sıradaki türe kayar (art arda aynı balık yok)
    let tur = Math.min(BALIK.tur - 1, Math.floor(yolculukRastgele(bolum, ulke, z.i, 800 + z._balikN) * BALIK.tur));
    if (tur === z._balikSon) tur = (tur + 1) % BALIK.tur;
    z._balikSon = tur;
    game.baliklar.push({
      x: x,
      y: y,
      bas: zaman,
      ayna: yolculukRastgele(bolum, ulke, z.i, 700 + z._balikN + n) < 0.5,
      tur: tur,
      // damlalar: [yatay hız çarpanı, yükseliş çarpanı] (tohumlu)
      damla: [0, 1, 2].map((k) => [yolculukRastgele(bolum, ulke, z.i, 900 + z._balikN * 4 + k) * 2 - 1, 0.6 + 0.4 * yolculukRastgele(bolum, ulke, z.i, 950 + z._balikN * 4 + k)]),
      z: z.i
    });
    bulundu = true;
    break;
  }

  if (bulundu) {
    z._balikT = zaman + BALIK.araMin + BALIK.araAz * yolculukRastgele(bolum, ulke, z.i, 605 + z._balikN);
  } else {
    z._balikT = zaman + 0.4;
  }
}

function yolculukBalikSil(zaman) {
  if (!game.baliklar || game._baliklarDuzen !== game._yolculukDuzen) {
    game.baliklar = [];
    game._baliklarDuzen = game._yolculukDuzen;
    return;
  }
  for (let i = game.baliklar.length - 1; i >= 0; i--) {
    if (game.baliklar[i].bas + BALIK.sure < zaman) {
      game.baliklar.splice(i, 1);
    }
  }
}

// Suya giriş/çıkış halkası (ellips, açılıp solar) ve 3 damla (küçük yaylar); k: efektin başından beri geçen sn
function yolculukBalikSu(ctx, x, y, k, b, yon) {
  const s = k / 0.45;
  if (s < 0 || s > 1) return;
  ctx.save();
  ctx.globalAlpha = 0.75 * (1 - s);
  ctx.strokeStyle = "#e8f6ff"; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.ellipse(x, y, 3 + 9 * s, 1.4 + 3.6 * s, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = "#f2faff";
  for (const d of b.damla) {
    const dx = d[0] * 9 * s + yon * 3 * s, dy = -(14 * d[1]) * 4 * s * (1 - s) * 1.0;
    ctx.beginPath(); ctx.arc(x + dx, y + dy, 1.7 * (1 - 0.5 * s), 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function yolculukBalikCiz(ctx, z, zaman) {
  if (!game.baliklar) return;
  for (const b of game.baliklar) {
    if (b.z !== z.i) continue;
    const t = zaman - b.bas;
    if (t < 0 || t > BALIK.sure) continue;
    const dir = b.ayna ? -1 : 1;
    const u = t / BALIK.ucus;
    const x0 = b.x - dir * BALIK.yatay / 2, x1 = b.x + dir * BALIK.yatay / 2;
    const im = typeof gorsel === "function" ? gorsel(`balik-tur-${b.tur + 1}`) : null;

    if (im) {
      if (u >= 0 && u <= 1) {
        const px = x0 + dir * BALIK.yatay * u, py = b.y - BALIK.yay * 4 * u * (1 - u);
        // burun hız yönüne: çıkışta yukarı, tepede yatay, inişte aşağı (yerel x = hareket yönü)
        const aci = Math.atan2(-BALIK.yay * 4 * (1 - 2 * u), BALIK.yatay);
        const k = BALIK.uzun / BALIK.ref;
        const w = (im.naturalWidth || im.width) * k, h = (im.naturalHeight || im.height) * k;
        ctx.save();
        // yüzeyin altı kesilir: balık sudan çıkıyor / suya giriyor görünür
        ctx.beginPath(); ctx.rect(b.x - 80, b.y - 120, 160, 120 + 1); ctx.clip();
        ctx.translate(px, py);
        ctx.scale(dir, 1);
        ctx.rotate(aci);
        ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high";
        ctx.drawImage(im, -w / 2, -h / 2, w, h);
        ctx.restore();
      }
      yolculukBalikSu(ctx, x0, b.y, t, b, -dir);
      yolculukBalikSu(ctx, x1, b.y, t - BALIK.ucus, b, dir);
    } else if (u <= 1) {
      // yedek: eski kare dizisi, küçültülmüş (tür resmi yok ya da yüklenmedi)
      const w = BALIK.genis * BALIK.olcek, h = BALIK.yuks * BALIK.olcek;
      const pivotX = w * BALIK.suX / BALIK.genis, pivotY = h * BALIK.suY / BALIK.yuks;
      const kare = 1 + Math.min(BALIK.adet - 1, Math.floor(u * BALIK.adet));
      if (b.ayna) {
        ctx.save(); ctx.translate(b.x, 0); ctx.scale(-1, 1);
        animCiz(ctx, "balik", kare, -pivotX, b.y - pivotY, w, h);
        ctx.restore();
      } else {
        animCiz(ctx, "balik", kare, b.x - pivotX, b.y - pivotY, w, h);
      }
    }
  }
}

// Küçük şelale: yeni dere karesi (çeşit tohumdan, genişlik dereyi aşmaz, klasik temada dere rengine boyanır); yoksa eski yedek.
// SEL3: şelale karesinin üst ve alt kenarı suya yumuşak karışır (düz kesilen açık renk parça gibi duruyordu); kaynak başına bir kez hazırlanır
const _selaleYumusak = new WeakMap();
function yolculukSelaleYumusat(kaynak) {
  let c = _selaleYumusak.get(kaynak);
  if (c) return c;
  const w = kaynak.naturalWidth || kaynak.width, h = kaynak.naturalHeight || kaynak.height;
  c = document.createElement("canvas"); c.width = w; c.height = h;
  const x = c.getContext("2d"), g = x.createLinearGradient(0, 0, 0, h);
  x.drawImage(kaynak, 0, 0);
  for (const [u, a] of [[0, 0], [0.1, 0.1], [0.34, 0.92], [0.42, 1], [0.6, 1], [0.7, 0.85], [0.92, 0.08], [1, 0]]) g.addColorStop(u, `rgba(0,0,0,${a})`);
  x.globalCompositeOperation = "destination-in"; x.fillStyle = g; x.fillRect(0, 0, w, h);
  _selaleYumusak.set(kaynak, c);
  return c;
}
function yolculukSelaleCiz(ctx, d, egri, vy0, vy1, zt) {
  const cx = egri.merkez + egri.offset(d.y);
  const ker = d.yarim - 2;

  const ad = d.tohum < 0.5 ? "selale2" : "selale3";
  const hazir = typeof animHazir === "function" ? animHazir(ad) : 0;

  if (hazir === 3) {
    const kare = typeof animDongu === "function" ? animDongu(ad, zt + d.tohum, 6) : 1;
    const gen = d.yarim * 2 + 4;
    const refImg = typeof gorsel === "function" ? gorsel("an-" + ad + "-1") : null;
    if (refImg && refImg.naturalWidth) {
      const boy = gen * refImg.naturalHeight / refImg.naturalWidth;
      const ust = d.y - boy * 0.5;
      const sol = cx - gen / 2;
      const boyaRenk = typeof yolculukSelaleRengi === "function" ? yolculukSelaleRengi() : null;
      // LAV3b: kareler çapraz karışımla akar (6 kare/sn kesik oynuyordu); her şelalenin fazı tohumlu. SEL3: suyun kıyı çizgisine kırpılır
      const az = typeof animAzHareket === "function" && animAzHareket(), f = az ? 0 : (zt + d.tohum * 7.3) * 6, k0 = Math.floor(f) % 3, pay = f - Math.floor(f);
      const al = (k) => { const ad1 = `an-${ad}-${k + 1}`, q = (boyaRenk && typeof gorselRenkli === "function" && gorselRenkli(ad1, boyaRenk)) || gorsel(ad1); return q && yolculukSelaleYumusat(q); };
      const a = al(((k0 % 3) + 3) % 3), b = pay > 0.02 ? al((((k0 + 1) % 3) + 3) % 3) : null;
      if (a) {
        const yari = (y) => (egri.yari ? egri.yari(y) : d.yarim), n = 6;
        ctx.save(); ctx.beginPath();
        for (let i = 0; i <= n; i++) { const y = ust + boy * i / n; ctx.lineTo(egri.merkez + egri.offset(y) - yari(y), y); }
        for (let i = n; i >= 0; i--) { const y = ust + boy * i / n; ctx.lineTo(egri.merkez + egri.offset(y) + yari(y), y); }
        ctx.clip();
        const oz = ctx.globalAlpha; ctx.drawImage(a, sol - gen * 0.15, ust, gen * 1.3, boy);
        if (b) { ctx.globalAlpha = oz * pay; ctx.drawImage(b, sol - gen * 0.15, ust, gen * 1.3, boy); }
        ctx.restore();
        return;
      }
    }
  }

  // Eski yedek çizimler (yeni kareler hazır değilse veya çizim başarısızsa)
  // Su dudağı
  ctx.strokeStyle = "rgba(255,255,255,0.13)";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx - ker, d.y - 5);
  ctx.lineTo(cx + ker, d.y - 5);
  ctx.stroke();

  // Koyu basamak çizgisi
  ctx.strokeStyle = "rgba(0,0,0,0.38)";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(cx - ker, d.y);
  ctx.lineTo(cx + ker, d.y);
  ctx.stroke();

  // Eski şelale kareleri (an-selale-1)
  const sim = typeof gorsel === "function" ? gorsel("an-selale-1") : null;
  if (sim && typeof animCiz === "function") {
    const gen = d.yarim * 2 + 30;
    const boy = gen * sim.naturalHeight / sim.naturalWidth;
    const kare = typeof animDongu === "function" ? animDongu("selale", zt + d.tohum, 6) : 0;
    const boyaRenk = kare ? (typeof yolculukSelaleRengi === "function" ? yolculukSelaleRengi() : null) : null;
    if (kare && typeof animCizKarisik === "function" && animCizKarisik(ctx, "selale", zt + d.tohum * 7.3, 6, cx - gen / 2, d.y - boy * 0.55, gen, boy, false, 0, "dongu", boyaRenk)) return;
    const boyali = boyaRenk && typeof gorselRenkli === "function" ? gorselRenkli("an-selale-" + kare, boyaRenk) : null;
    if (boyali) {
      ctx.drawImage(boyali, cx - gen / 2, d.y - boy * 0.55, gen, boy);
      return;
    }
    if (kare && animCiz(ctx, "selale", kare, cx - gen / 2, d.y - boy * 0.55, gen, boy)) {
      return;
    }
  }

  // Köpük bandı (düzensiz, yarı saydam)
  ctx.beginPath();
  for (let i = 0; i <= 8; i++) {
    const t = i / 8;
    const xx = cx - ker + 2 + (2 * ker - 4) * t;
    const yy = d.y + 7 + Math.sin(i * 1.7 + d.tohum * 6) * 2;
    if (i === 0) ctx.moveTo(xx, yy); else ctx.lineTo(xx, yy);
  }
  ctx.strokeStyle = "rgba(255,255,255,0.7)";
  ctx.lineWidth = 9;
  ctx.stroke();

  // Akış çizgisinin düşmede kırılıp parlaması
  ctx.strokeStyle = "rgba(255,255,255,0.40)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - 12, d.y - 12);
  ctx.lineTo(cx - 12, d.y - 2);
  ctx.stroke();

  // Aşağı sürüklenip sönen köpük baloncukları (hareket azaltsa da sabit kalır)
  for (let i = 0; i < 8; i++) {
    const t = (zt * 0.55 + i * 0.37 + d.tohum * 2) % 1;
    const bx = cx + Math.sin(i * 2.1 + zt * 2 + d.tohum * 9) * ker * 0.75;
    const by = d.y + 8 + t * 26;
    ctx.fillStyle = `rgba(255,255,255,${(0.7 * (1 - t)).toFixed(3)})`;
    ctx.beginPath(); ctx.arc(bx, by, 1.2 + (i % 3) * 0.5, 0, Math.PI * 2); ctx.fill();
  }
}
// TLF1 (telefon kaydı, 29 Aralık 2026: Samsung A55 ve Redmi 13C'de kare 60-100 ms, oyun kodu 7 ms): nehrin kırpma ve kenar yolları bütün
// haritanın yoluydu (binlerce nokta, her karede 14 kez); ekran kartı bunları her karede yeniden işliyor, çözünürlük düşse de hafiflemiyordu.
// Yol bir kez nokta olarak tutulur, çizimde yalnız görünümün çevresine (256 px'lik pencere) kesilmiş parçası verilir. Görüntü aynıdır:
// kesik kenarlar ekranın en az 160 px dışında kalır.
class YerelYol {
  constructor(acik) { this.acik = !!acik; this.alt = []; this.k = ""; this.p = null; }
  moveTo(x, y) { this.alt.push([[x, y]]); }
  lineTo(x, y) { if (this.alt.length) this.alt[this.alt.length - 1].push([x, y]); else this.moveTo(x, y); }
  closePath() { /* kapalı yolda her alt yol zaten kapatılır */ }
  rect(x, y, w, h) { this.alt.push([[x, y], [x + w, y], [x + w, y + h], [x, y + h]]); }
  addPath(q) { for (const a of q.alt) this.alt.push(a.slice()); }
  al() {
    const c = game.camera || { x: 0, y: 0 }, x0 = Math.floor((c.x - 160) / 256) * 256, y0 = Math.floor((c.y - 160) / 256) * 256,
      x1 = Math.ceil((c.x + (game.W || 0) + 160) / 256) * 256, y1 = Math.ceil((c.y + (game.H || 0) + 160) / 256) * 256, k = x0 + "|" + y0 + "|" + x1 + "|" + y1;
    if (this.p && this.k === k) return this.p;
    const p = new Path2D(); this.k = k; this.p = p;
    for (const a of this.alt) {
      if (this.acik) { // açık çizgi: penceredeki kesintisiz parçalar
        let once = null, ciz = false;
        for (const q of a) { const ic = q[1] >= y0 && q[1] <= y1; if (ic || ciz) { if (!ciz) { const b = once || q; p.moveTo(b[0], b[1]); } p.lineTo(q[0], q[1]); } ciz = ic; once = q; }
        continue;
      }
      const L = yolKes(yolKes(yolKes(yolKes(a, 0, x0, 1), 0, x1, -1), 1, y0, 1), 1, y1, -1);
      if (L.length < 3) continue;
      p.moveTo(L[0][0], L[0][1]); for (let i = 1; i < L.length; i++) p.lineTo(L[i][0], L[i][1]); p.closePath();
    }
    return p;
  }
}
// Çokgeni tek kenardan keser (Sutherland-Hodgman). e: eksen 0 x, 1 y; yon 1: s'den büyük taraf kalır
function yolKes(a, e, s, yon) {
  let hepsi = true; for (const q of a) if ((q[e] - s) * yon < 0) { hepsi = false; break; }
  if (hepsi) return a;
  const o = [], n = a.length;
  for (let i = 0; i < n; i++) {
    const A = a[(i + n - 1) % n], B = a[i], ia = (A[e] - s) * yon >= 0, ib = (B[e] - s) * yon >= 0;
    if (ia !== ib) { const t = (s - A[e]) / (B[e] - A[e]); o.push(e ? [A[0] + (B[0] - A[0]) * t, s] : [s, A[1] + (B[1] - A[1]) * t]); }
    if (ib) o.push(B);
  }
  return o;
}
// Kıyı hattı: her 4 px'de merkez çizgiden (yolculukGecitEgri) sol/sağ bank. Bölge başına bir kez kurulur.
function yolculukGecitYollari(z, egri, gy0, gy1) {
  if (z._gecitYol) return;
  const bank = (y) => { const c = egri.merkez + egri.offset(y); const yarim = egri.yari(y); return [c - yarim, c + yarim]; };
  const p = new Path2D();
  let b = bank(gy0);
  p.moveTo(b[0], gy0);
  // 4 px adım: kıyı köşesiz, yumuşak görünür (yol bir kez kurulur; çarpışma dilimleri 16 px kalır)
  for (let y = gy0 + 4; y <= gy1; y += 4) { b = bank(y); p.lineTo(b[0], y); }
  b = bank(gy1); p.lineTo(b[1], gy1);
  for (let y = gy1 - 4; y >= gy0; y -= 4) { b = bank(y); p.lineTo(b[1], y); }
  p.closePath();
  z._gecitYol = p;
  // Açık bank çizgileri (duvar) ve merkez çizgisi ayrı yollarda önbelleğe alınır
  const sol = new Path2D(), sag = new Path2D(), orta = new Path2D();
  b = bank(gy0); sol.moveTo(b[0], gy0); sag.moveTo(b[1], gy0);
  orta.moveTo(egri.merkez + egri.offset(gy0), gy0);
  for (let y = gy0 + 4; y <= gy1; y += 4) {
    b = bank(y); sol.lineTo(b[0], y); sag.lineTo(b[1], y);
    orta.lineTo(egri.merkez + egri.offset(y), y);
  }
  z._gecitSolBank = sol; z._gecitSagBank = sag; z._gecitOrta = orta;
  const yy = z._gecitYerel = { yol: new YerelYol(), sol: new YerelYol(true), sag: new YerelYol(true), orta: new YerelYol(true) }; // TLF1: çizimde kullanılanlar
  const Y = []; for (let y = gy0; y < gy1; y += 4) Y.push(y); Y.push(gy1);
  Y.forEach((y, i) => { const q = bank(y), ad = i ? "lineTo" : "moveTo"; yy.yol[ad](q[0], y); yy.sol[ad](q[0], y); yy.sag[ad](q[1], y); yy.orta[ad](egri.merkez + egri.offset(y), y); });
  for (let i = Y.length - 1; i >= 0; i--) yy.yol.lineTo(bank(Y[i])[1], Y[i]);
}
// DON2: nehrin bir kez kurulan parçaları (kıyı yolları, süsler, iki kenar şeridi tuvali) eskiden nehir ekrana İLK girdiği
// karede kuruluyordu: her köprüye yaklaşırken bir karelik takılma. Şimdi bölüm başında, dört karede bir, bir bölgenin
// parçaları önceden kurulur (6 bölge ≈ ilk yarım saniye). Kenar resmi henüz gelmediyse şerit beklenir; hiç gelmezse
// eski yol (ilk görünüşte kurma, resimsiz düz çizgi) aynen çalışır. Yalnız görüntü önbelleği: oyun durumuna dokunmaz.
let _gecitOnKare = 0;
function yolculukGecitOnHazirla(gy0, gy1) {
  if ((++_gecitOnKare & 3) !== 0) return;
  const d = game._yolculukDuzen;
  if (!d || d._gecitOnBitti) return;
  const k = yolculukKenarAnahtari();
  const resimVar = !!(k && typeof GORSEL_LISTESI === "object" && GORSEL_LISTESI && GORSEL_LISTESI[k]);
  const im = k && typeof gorsel === "function" ? gorsel(k) : null;
  let bekleyen = false;
  for (const z of d.zones) {
    const egri = z._gecitEgri;
    if (!egri || z._gecitOn) continue;
    if (!z._gecitYol) { // 1. adım: yollar ve süsler
      yolculukGecitYollari(z, egri, gy0, gy1);
      if (!z._gecitSus) z._gecitSus = yolculukGecitSuslari(z, egri, z._gecitDilimler, game.level, yolculukUlkeKodu());
      return;
    }
    if (resimVar && !im) { bekleyen = true; continue; } // kenar resmi yolda: şerit sonra
    z._gecitOn = true;
    if (im) { yolculukBankSerit(z, egri, gy0, gy1); return; } // 2. adım: iki kıyı şeridi
  }
  // 3. adım: şelalenin temaya boyanmış kareleri (klasik bölümlerde; çağrı başına bir kare). Resim gelmediyse atlanır.
  const renk = yolculukSelaleRengi();
  if (renk && typeof gorselRenkli === "function" && typeof gorsel === "function") {
    const yapilan = d._selaleOn || (d._selaleOn = {});
    for (const ad of ["selale2", "selale3"]) for (let kare = 1; kare <= 3; kare++) {
      const an = "an-" + ad + "-" + kare;
      if (yapilan[an]) continue;
      yapilan[an] = 1;
      if (gorsel(an)) { gorselRenkli(an, renk); return; }
    }
  }
  // 4. adım (TBL1): nehir suyu deseninin tuval kopyası (gorsel.js desenKaynagi) da önceden: nehrin ilk karesinde tuval kurulmasın
  if (!d._suDesenOn) {
    const su = yolculukNehirSuyu();
    if (su) { d._suDesenOn = true; if (typeof desenKaynagi === "function" && desenKaynagi(su) !== su) return; }
  }
  // 5. adım (TLF1): nehrin denize karıştığı yerlerin saydamlık maskeleri
  if (window.UlkeHarita && UlkeHarita.agizOnHazirla) for (const z of d.zones) if (z._gecitEgri && UlkeHarita.agizOnHazirla(z)) return;
  if (!bekleyen) d._gecitOnBitti = true;
}
function yolculukGecitCiz(ctx) {
  if (!yolculukAcik() || !game._yolculukDuzen) return;
  const cam = game.camera || { x: 0, y: 0 }, W = game.W || 0, H = game.H || 0, A = YOLCULUK_AYAR;
  const gy0 = 30, gy1 = A.worldH - 30;
  if (gy1 < cam.y || gy0 > cam.y + H) return;
  const th = yolculukGecitTemasi();
  const zaman = performance.now() / 1000;
  yolculukBalikSil(zaman); // SEL2: süresi dolan balıklar (dizi ve düzen kontrolü de burada)
  const vy0 = Math.max(gy0, cam.y - 8), vy1 = Math.min(gy1, cam.y + H + 8);
  if (vy1 <= vy0) return;
  yolculukGecitOnHazirla(gy0, gy1); // DON2: sıradaki nehirlerin parçaları önceden
  for (const z of game._yolculukDuzen.zones) {
    const egri = z._gecitEgri;
    if (!egri || z.gecitSag < cam.x || z.gecitSol > cam.x + W) continue;
    if (window.UlkeHarita && window.UlkeHarita.acik && window.UlkeHarita.nehirsiz(z)) continue; // DAG1: sınır dağdır, su yok
    yolculukGecitYollari(z, egri, gy0, gy1); // kıyı yolları (bir kez)
    const yy = z._gecitYerel, yol = yy.yol.al(), solBank = yy.sol.al(), sagBank = yy.sag.al(), orta = yy.orta.al(); // TLF1
    const susler = z._gecitSus || (z._gecitSus = yolculukGecitSuslari(z, egri, z._gecitDilimler, game.level, yolculukUlkeKodu()));
    const azHareket = yolculukAzHareket();
    ctx.save();
    const uh = window.UlkeHarita && window.UlkeHarita.acik ? window.UlkeHarita : null;
    if (uh) { uh.nehirKirp(ctx, z); ctx.save(); uh.nehirUcu(ctx, z); } // ULK1, UCK1
    ctx.lineJoin = "round"; ctx.lineCap = "round";
    // Kanal duvarları: su dışında toprak şerit; dış kenarda açık zemin hattı (sol gölgede, sağ aydınlık)
    // UYUM: kenar şeridi resmi varsa kıyı su dolgusundan sonra şeritle çizilir; yoksa bugünkü düz çizgiler
    const serit = yolculukBankSerit(z, egri, gy0, gy1);
    if (!serit) {
      ctx.strokeStyle = "rgba(255,255,255,0.22)"; ctx.lineWidth = 15; ctx.stroke(solBank); ctx.stroke(sagBank);
      ctx.strokeStyle = th.wallDark || "#1e293b"; ctx.lineWidth = 12; ctx.stroke(solBank);
      ctx.strokeStyle = th.wall || "#475569"; ctx.lineWidth = 12; ctx.stroke(sagBank);
    }
    // Su: kırpma yolu içinde dikey renk geçişi (döşeme varsa onun yerine geçit temasıyla uyumlu geçiş)
    ctx.save();
    ctx.clip(yol);
    const nehirIm = yolculukNehirSuyu();
    const nehirDesen = nehirIm ? yolculukNehirDesen(ctx, nehirIm) : null;
    const nehirFaz = (((z.i || 0) * 0.381966) % 1);
    if (nehirDesen) {
      yolculukNehirAkit(nehirDesen, azHareket ? 0 : zaman, nehirFaz);
      ctx.fillStyle = nehirDesen;
      ctx.fillRect(z.gecitSol, vy0, z.gecitSag - z.gecitSol, vy1 - vy0);
    } else {
      // Renk geçişi kare başına yeniden kurulmaz (tema/ölçü değişince bir kez)
      const anahtar = [gy0, gy1, th.waterTop, th.waterBot].join("|");
      if (!z._gecitGrad || z._gecitGradAnahtar !== anahtar) {
        const g2 = ctx.createLinearGradient(0, gy0, 0, gy1);
        g2.addColorStop(0, th.waterTop || "#1e7fd6"); g2.addColorStop(1, th.waterBot || "#0a3a8a");
        z._gecitGrad = g2; z._gecitGradAnahtar = anahtar;
      }
      ctx.fillStyle = z._gecitGrad;
      ctx.fillRect(z.gecitSol, vy0, z.gecitSag - z.gecitSol, vy1 - vy0);
    }
    // Kanal derinliği: banklara yakın iç gölge (geniş sonra ince) ve orta çizgide açık bant
    if (!serit) { // TLF1: şerit varsa gölge şeridin tuvalinde
      if (uh) { ctx.save(); uh.kolAgzi(ctx, z); } // UCK1: kolun ağzında kıyı gölgesi yok
      ctx.strokeStyle = "rgba(0,0,0,0.26)"; ctx.lineWidth = 15; ctx.stroke(yol);
      ctx.strokeStyle = "rgba(0,0,0,0.16)"; ctx.lineWidth = 7; ctx.stroke(yol);
      if (uh) ctx.restore();
    }
    ctx.strokeStyle = "rgba(255,255,255,0.10)"; ctx.lineWidth = 28; ctx.stroke(orta);
    // Merkez çizgiyi izleyen, aşağı akan parıltı çizgileri (banklara yakın olanlar ince ve soluk)
    // İki yan çizgi aynı biçimde: tek yolda toplanıp bir kez çizilir (orta çizgi ayrı)
    ctx.strokeStyle = "rgba(255,255,255,0.10)"; ctx.lineWidth = 1;
    ctx.beginPath();
    // LAV3b: üç çizginin evresi, hızı ve genliği ayrı (bölge tohumuyla); hepsi aynı anda aynı biçimde kıpırdamaz
    const zf = nehirFaz * 6.283, zt2 = azHareket ? 0 : zaman;
    for (const k of [-1, 1]) {
      const hz = k < 0 ? 1.15 : 1.45, ev = zf + (k < 0 ? 0 : 2.1), ge = k < 0 ? 2.2 : 3.1;
      for (let y = vy0; y <= vy1; y += 6) {
        const x = egri.merkez + egri.offset(y) + k * 18 + Math.sin(y / 23 + zt2 * hz + ev) * ge;
        if (y === vy0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
    }
    ctx.stroke();
    ctx.strokeStyle = "rgba(255,255,255,0.22)"; ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let y = vy0; y <= vy1; y += 6) {
      const x = egri.merkez + egri.offset(y) + Math.sin(y / 23 + zt2 * 1.3 + zf + 4.2) * (2.5 + 0.8 * Math.sin(zt2 * 0.4 + zf));
      if (y === vy0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    // Küçük şelaleler (seviye düşmeleri): yalnız görünür olanlar
    const zt = azHareket ? 0 : zaman;
    for (const d of z._gecitDusmeler || []) {
      if (d.y < vy0 - 12 || d.y > vy1 + 30) continue;
      yolculukSelaleCiz(ctx, d, egri, vy0, vy1, zt);
    }
    // Su içi süsler (nilüfer, yosunlu kaya): su dolgusundan sonra, kırpma içinde
    for (const s of susler) {
      if (s.kind !== 2 && s.kind !== 4) continue;
      if (s.x + s.size < cam.x || s.x - s.size > cam.x + W || s.y + s.size < cam.y || s.y - s.size > cam.y + H) continue;
      if (s.faz != null) { window.UlkeHarita.dereSusCiz(ctx, s, azHareket); continue; } // DSU2
      gorselKutuya(ctx, `dere-sus-${s.kind}`, s.x - s.size / 2, s.y - s.size / 2, s.size, s.size);
    }
    ctx.restore();
    // SEL2: sıçrayan balık (su üstünde, kıyı şeridinin altında)
    yolculukBalikDogur(z, egri, cam, H, vy0, vy1, zaman, game.level, yolculukUlkeKodu());
    yolculukBalikCiz(ctx, z, zaman);
    if (serit) {
      if (uh) uh.kolAgzi(ctx, z); // UCK1
      for (const b of [serit.sol, serit.sag].flat()) {
        if (b.x > cam.x + W || b.x + b.c.width < cam.x) continue;
        const sy0 = Math.max(vy0, b.y), sy1 = Math.min(vy1, b.y + b.c.height);
        if (sy1 > sy0) ctx.drawImage(b.c, 0, sy0 - b.y, b.c.width, sy1 - sy0, b.x, sy0, b.c.width, sy1 - sy0);
      }
    }
    if (uh) ctx.restore(); // UCK1: süsler uç kırpmasına girmez
    // Bank süsleri (kamış, çakıl, dal, çiçek): bank çizgilerinden sonra
    for (const s of susler) {
      if (s.kind === 2 || s.kind === 4) continue;
      if (s.x + s.size < cam.x || s.x - s.size > cam.x + W || s.y + s.size < cam.y || s.y - s.size > cam.y + H) continue;
      if (s.faz != null) { window.UlkeHarita.dereSusCiz(ctx, s, azHareket); continue; } // DSU2
      gorselKutuya(ctx, `dere-sus-${s.kind}`, s.x - s.size / 2, s.y - s.size / 2, s.size, s.size);
    }
    // Su ile duvarın buluştuğu koyu gölge çizgisi
    if (!serit) { ctx.strokeStyle = "rgba(0,0,0,0.35)"; ctx.lineWidth = 2; ctx.stroke(yol); }
    if (window.UlkeHarita && window.UlkeHarita.acik) window.UlkeHarita.nehirAgzi(ctx, z); // AGZ1
    ctx.restore();
  }
  if (window.UlkeHarita && window.UlkeHarita.acik) window.UlkeHarita.nehirUstDag(ctx); // UCK1
}
// LAV3b: köprü açılış karışımı (saf). ilerleme 0..1 → n görüntü (0 = kapalı … n-1 = açık) arasında sürekli geçiş.
// Sonuç {i0, i1 (0 tabanlı), a0, a1 (çizim alfaları), w1}. n = 2: kapalı/açık yarısında değil 0,25–0,75 arasında karışır.
const _kopruK = { i0: 0, i1: 0, a0: 1, a1: 0, w1: 0 };
function yolculukKopruKarisim(ilerleme, n) {
  const K = _kopruK, p = Math.min(1, Math.max(0, ilerleme));
  let v = p * (n - 1);
  if (n === 2) v = Math.min(1, Math.max(0, (p - 0.25) / 0.5));
  const t = Math.min(n - 2, Math.floor(v)), f = v - t, s = f * f * (3 - 2 * f);
  K.i0 = t; K.i1 = t + 1; K.w1 = s; K.a0 = Math.min(1, 2 * (1 - s)); K.a1 = Math.min(1, 2 * s);
  return K;
}
// Kapalı köprü: kalkık asma köprü / parlayan kapı (tema renklerinde, sade)
function yolculukCiz(ctx) {
  if (!yolculukAcik() || !game._yolculukDuzen) return;
  const cam = game.camera || { x: 0, y: 0 }, W = game.W || 0, H = game.H || 0;
  const th = typeof getTheme === "function" ? getTheme() : { grid: "#64748b", floor: "#1e293b" };
  const zaman = performance.now() / 1000;
  for (let i = 0; i < game._yolculukDuzen.zones.length; i++) {
    const z = game._yolculukDuzen.zones[i], g = z.gate;
    if (g.x1 + 170 < cam.x || g.x0 - 170 > cam.x + W || g.bridgeY1 + 170 < cam.y || g.bridgeY0 - 170 > cam.y + H) continue;
    const anim = (game._kopruAnim && game._kopruAnim[i]) || 0;
    const acik = game.kopruAcik[i];
    if (acik && anim <= 0) continue;
    const kapali = acik ? Math.min(1, anim / 0.6) : 1; // 1 → kapalı, 0 → açık
    if (window.UlkeHarita && window.UlkeHarita.dagMi(i) && window.UlkeHarita.kapiCiz(ctx, i, 1 - kapali)) continue; // DAG1: köprü yerine dağ kapısı
    const x0 = g.x0 - 4, x1 = g.x1 + 4, y0 = g.bridgeY0, y1 = g.bridgeY1;
    // KPR1: kapalı/açılış resimleri açık köprü resminin kutusuna, taban hizalı çizilir (direkler zıplamasın)
    const anahtarAcik = yolculukTemaParca("kopru-acik") || "kopru-acik";
    const K = (typeof yolculukKopruKutu === "function") ? yolculukKopruKutu(anahtarAcik, (g.x0 + g.x1) / 2, (y0 + y1) / 2) : null;
    const boyResim = K ? K.h : (typeof yolculukKopruResimBoyu === "function" ? yolculukKopruResimBoyu() : y1 - y0);
    const acikX = K ? K.x : g.x0 - 4 - (typeof KOPRU !== "undefined" ? KOPRU.karaPay : 30) - ((typeof KOPRU !== "undefined" ? KOPRU.kalin : 56) / 2);
    const acikW = K ? K.w : (g.x1 - g.x0) + (typeof KOPRU !== "undefined" ? KOPRU.karaPay : 30) * 2 + (typeof KOPRU !== "undefined" ? KOPRU.kalin : 56);
    const acikY = K ? K.y : (y0 + y1) / 2 - boyResim / 2;
    const temaKapali = yolculukTemaParca("kopru-kapali"), temaAcik = yolculukTemaParca("kopru-acik");
    ctx.save();
    // Kapalı köprü resmi varsa kod çizimi yerine o çizilir (çarpışma kutusu değişmez)
    const kapaliK = temaKapali || "kopru-kapali";
    if (!acik && gorsel(kapaliK)) {
      gorselKutuya(ctx, kapaliK, acikX, acikY, acikW, boyResim, true);
      ctx.restore(); continue;
    }
    // Tema köprüsü varsa açılış: %50'ye kadar kapalı, sonra açık resim (an-kopru-in-* yalnız genel köprüde)
    // LAV3b: açılış sert atlamaz; komşu görüntüler alfa ile karışır (yolculukKopruKarisim)
    if (acik && anim > 0 && temaKapali && temaAcik && gorsel(temaKapali) && gorsel(temaAcik)) {
      const ilerleme = Math.min(1, Math.max(0, 1 - anim / 0.6));
      const k = yolculukKopruKarisim(ilerleme, 2), e0 = ctx.globalAlpha;
      if (k.a0 < 1) ctx.globalAlpha = e0 * k.a0;
      gorselKutuya(ctx, k.i0 === 0 ? temaKapali : temaAcik, acikX, acikY, acikW, boyResim, k.i0 === 0);
      if (k.a1 > 0.004) { ctx.globalAlpha = e0 * k.a1; gorselKutuya(ctx, k.i1 === 0 ? temaKapali : temaAcik, acikX, acikY, acikW, boyResim, k.i1 === 0); }
      ctx.globalAlpha = e0;
      ctx.restore(); continue;
    }
    // Açılış kareleri: kapalı → in-1 → in-2 → açık
    if (acik && anim > 0 && gorsel("kopru-kapali") && gorsel("kopru-acik") && animHazir("kopru-in") >= 2) {
      const ilerleme = Math.min(1, Math.max(0, 1 - anim / 0.6));
      const k = yolculukKopruKarisim(ilerleme, 4), e0 = ctx.globalAlpha;
      const ad = (i) => i === 0 ? "kopru-kapali" : i === 3 ? "kopru-acik" : `an-kopru-in-${i}`;
      if (k.a0 < 1) ctx.globalAlpha = e0 * k.a0;
      gorselKutuya(ctx, ad(k.i0), acikX, acikY, acikW, boyResim, true);
      if (k.a1 > 0.004) { ctx.globalAlpha = e0 * k.a1; gorselKutuya(ctx, ad(k.i1), acikX, acikY, acikW, boyResim, true); }
      ctx.globalAlpha = e0;
      ctx.restore(); continue;
    }
    // Kalkan köprünün gölgesi
    ctx.fillStyle = "rgba(0,0,0,0.25)";
    ctx.fillRect(x0, y0 + 4, x1 - x0, y1 - y0);
    // Kapı kolları
    ctx.strokeStyle = th.grid || "#64748b";
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0, y1); ctx.moveTo(x1, y0); ctx.lineTo(x1, y1); ctx.stroke();
    // Kalkık köprü tahtası (üstten bakış: uzak kenar daralır; açılırken yumuşakça iner)
    const yuk = kapali * (y1 - y0) * 0.9;
    const ust = y0 - yuk, alt = y1 - yuk, ic = 4 + kapali * 12;
    ctx.fillStyle = "#a16207";
    ctx.strokeStyle = "#451a03";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x0 + ic, ust); ctx.lineTo(x1 - ic, ust); ctx.lineTo(x1, alt); ctx.lineTo(x0, alt); ctx.closePath();
    ctx.fill(); ctx.stroke();
    for (let q = 1; q < 5; q++) {
      const u = q / 5, yy = ust + (alt - ust) * u;
      ctx.beginPath(); ctx.moveTo(x0 + ic * (1 - u) + 2, yy); ctx.lineTo(x1 - ic * (1 - u) - 2, yy); ctx.stroke();
    }
    // İki zincir: karşı kıyıdan kalkık tahtanın serbest ucuna
    if (kapali > 0.02) {
      ctx.strokeStyle = "rgba(226,232,240,0.8)"; ctx.lineWidth = 2.5;
      const serbestX = x1 - ic;
      ctx.beginPath();
      ctx.moveTo(x1, y0 + 6); ctx.quadraticCurveTo((x1 + serbestX) / 2, (y0 + ust) / 2 - 10, serbestX, ust + 6);
      ctx.moveTo(x1, y1 - 6); ctx.quadraticCurveTo((x1 + serbestX) / 2, (y1 + alt) / 2 + 10, serbestX, alt - 6);
      ctx.stroke();
    }
    // Kapalıyken köprü ağzında parlayan engel çizgisi ve kilit
    if (!acik) {
      const agizX = g.x0 + 2;
      const alfa = 0.35 + 0.25 * Math.sin(zaman * 3 + i);
      ctx.strokeStyle = `rgba(253,224,71,${alfa * 0.6})`;
      ctx.lineWidth = 10;
      ctx.beginPath(); ctx.moveTo(agizX, y0); ctx.lineTo(agizX, y1); ctx.stroke();
      ctx.strokeStyle = "rgba(253,224,71,0.9)"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(agizX, y0); ctx.lineTo(agizX, y1); ctx.stroke();
      ctx.fillStyle = `rgba(253,224,71,${alfa})`;
      ctx.beginPath(); ctx.arc(agizX + 12, (y0 + y1) / 2, 12, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#fde047";
      ctx.font = "800 18px Nunito, sans-serif";
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText("🔒", agizX + 12, (y0 + y1) / 2);
    }
    ctx.restore();
  }
}

// ---------- hayalet yuvaları (KAY1) ----------
// Yuvanın sis katmanı için tek seferlik yumuşak daire sprite'ı (kare başına gradyan kurulmaz).
let _yuvaSisSprite = null;
function yolculukYuvaSisSprite() {
  if (_yuvaSisSprite) return _yuvaSisSprite;
  const s = 64, c = document.createElement("canvas");
  c.width = c.height = s;
  const x = c.getContext("2d");
  const gr = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  gr.addColorStop(0, "rgba(203,213,225,0.55)");
  gr.addColorStop(0.55, "rgba(196,181,253,0.24)");
  gr.addColorStop(1, "rgba(196,181,253,0)");
  x.fillStyle = gr; x.fillRect(0, 0, s, s);
  return (_yuvaSisSprite = c);
}

// Yuvanın ağzında canlı sis: K12 kareleri varsa animasyon, yoksa önbellekli sprite'dan yükselen 3 duman.
// Doğumdan sonraki 0.7 sn sis 1.6 kat büyür/parlar. Hareketi azalt tercihinde statik kalır.
function yolculukYuvaSisiCiz(ctx, yv, r, zaman, az, olcek = 1) {
  const faz = (yv.x * 0.013 + yv.y * 0.017) % (Math.PI * 2);
  const gecen = yv._dogumAn ? zaman * 1000 - yv._dogumAn : 1e9;
  const p = Math.max(0, Math.min(1, gecen / 700));
  const etki = (1 - p) * (1 - p);
  const buyuk = 1 + 0.6 * etki, ek = 0.25 * etki;
  const t = az ? 0 : zaman;
  const sisVar = typeof animHazir === "function" && animHazir("yuva-sis");
  const dumanVar = typeof animHazir === "function" && animHazir("yuva-duman");
  const kucuk = buyuk < 1.02; // doğum büyümesinde boyut her karede değişir: orijinal kare; sakin halde önceden küçültülmüş kopya
  if (sisVar) {
    const kare = animDongu("yuva-sis", t + faz, 3);
    const w = r * 3.2 * buyuk, kay = az ? 0 : Math.sin(t * 0.5 + faz) * 6;
    const alfa = az ? 0.55 : 0.55 + 0.15 * Math.sin(t * 0.9 + faz);
    ctx.save(); ctx.globalAlpha = Math.min(1, alfa + ek);
    animCiz(ctx, "yuva-sis", kare, yv.x + kay - w / 2, yv.y + r * 0.55 - w / 2, w, w, false, kucuk ? olcek : 0);
    ctx.restore();
  }
  if (dumanVar) {
    const kare = animDongu("yuva-duman", t + faz, 4);
    const w = r * 1.3 * buyuk;
    ctx.save(); ctx.globalAlpha = Math.min(1, 0.5 + ek);
    animCiz(ctx, "yuva-duman", kare, yv.x - w / 2, yv.y - r * 0.2 - w / 2, w, w, false, kucuk ? olcek : 0);
    ctx.restore();
  }
  if (sisVar || dumanVar) return;
  const sp = yolculukYuvaSisSprite();
  // Yerde nefes alan düz sis
  const gw = r * 2.1 * buyuk, gh = r * 0.65 * buyuk;
  ctx.globalAlpha = Math.min(1, (az ? 0.16 : 0.14 + 0.05 * Math.sin(t * 0.8 + faz)) + ek * 0.5);
  ctx.drawImage(sp, yv.x - gw / 2, yv.y + r * 0.55 - gh / 2, gw, gh);
  // Ağızdan yavaşça yükselen, büyüyüp solan duman topları (görünmeyen an atlanır)
  const adet = az ? 1 : 3;
  for (let i = 0; i < adet; i++) {
    const ilerleme = az ? 0.3 : ((t / 2.4 + i / 3 + faz * 0.16) % 1);
    const alfa = 0.35 * Math.sin(ilerleme * Math.PI) + ek * 0.4;
    if (alfa < 0.05) continue;
    const boy = r * (0.55 + ilerleme * 0.5) * buyuk;
    const x = yv.x + (az ? 0 : Math.sin(t * 0.6 + i * 2.1 + faz) * r * 0.35);
    const y = yv.y + r * 0.75 - ilerleme * r * 2.2;
    ctx.globalAlpha = Math.min(1, alfa);
    ctx.drawImage(sp, x - boy / 2, y - boy / 2, boy, boy);
  }
  ctx.globalAlpha = 1;
}

// Harita objeleriyle birlikte, karakterlerin altında çizilir. Önce "yuva-<tur>" resmi denenir; yoksa tema
// renkleriyle okunaklı kod çizimi. Ardından yuvanın ağzında canlı sis katmanı çizilir.
function yolculukYuvalariCiz(ctx, kip) {
  if (!yolculukAcik() || !game || !game._yolculukDuzen || !Array.isArray(game.yuvalar) || !game.yuvalar.length) return;
  const cam = game.camera || { x: 0, y: 0 }, W = game.W || 0, H = game.H || 0;
  const th = typeof getTheme === "function" ? getTheme() : null;
  const tas = (th && th.wall) || "#64748b", koyu = (th && th.wallDark) || "#1e293b", toprak = (th && th.floor) || "#1e293b";
  const zaman = performance.now() / 1000;
  const az = yolculukAzHareket();
  const el = (x, y, rx, ry, renk) => { ctx.fillStyle = renk; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill(); };
  const Z = window.ZEM3A;
  const mt = ctx.getTransform ? ctx.getTransform() : null, olcek = mt ? Math.hypot(mt.a, mt.b) || 1 : 1;
  for (const yv of game.yuvalar) {
    const r = yv.r || 32;
    if (yv.x + r * 1.4 < cam.x || yv.x - r * 1.4 > cam.x + W || yv.y + r * 1.4 < cam.y || yv.y - r * 1.4 > cam.y + H) continue;
    const bx = yv.x - r * 1.1, by = yv.y - r * 1.1, bw = r * 2.2, bh = r * 2.2;
    const on = Z ? Z.onKutu(bx, by, bw, bh, yv.y + r * 0.75) : false;
    if (kip === "arka" && on) continue;
    if (kip === "on" && !on) continue;
    if (!on) yv._solma = 1;
    const eskiAlfa = ctx.globalAlpha;
    if (on) { const a = Z.alfa(yv, bx, by, bw, bh); if (a !== 1) ctx.globalAlpha = eskiAlfa * a; }
    ctx.save();
    ctx.translate(yv.x, yv.y);
    el(0, r * 0.75, r * 1.12, r * 0.38, "rgba(0,0,0,0.25)"); // yumuşak gölge
    let resimli = false;
    const kodTur = /^[a-z]{2}-[1-4]$/.test(yv.tur) ? ["izbe", "kovuk", "kuyu", "magara"][Number(yv.tur.slice(3)) - 1] : yv.tur; // YUV4: yedek çizim
    const yim = typeof gorsel === "function" && typeof resmiKutuyaCizKucuk === "function" ? gorsel("yuva-" + yv.tur) : null;
    if (yim) {
      resmiKutuyaCizKucuk(ctx, yim, -r * 1.1, -r * 1.1, r * 2.2, r * 2.2, olcek); resimli = true;
    }
    if (!resimli) {
      if (kodTur === "mezarlik") {
        // 3-4 mezar taşı ve kırık çit
        const taslar = [[-0.62, -0.05, 0.34, 0.72, -0.08], [0.02, 0.18, 0.4, 0.88, 0.05], [0.62, 0.02, 0.32, 0.62, 0.12]];
        for (const [ox, oy, mw, mh, eg] of taslar) {
          ctx.save(); ctx.translate(ox * r, oy * r); ctx.rotate(eg);
          const w2 = mw * r, h2 = mh * r;
          ctx.fillStyle = tas;
          ctx.beginPath(); ctx.moveTo(-w2 / 2, h2 / 2); ctx.lineTo(-w2 / 2, -h2 / 2 + w2 / 2);
          ctx.arc(0, -h2 / 2 + w2 / 2, w2 / 2, Math.PI, 0); ctx.lineTo(w2 / 2, h2 / 2); ctx.closePath(); ctx.fill();
          ctx.fillStyle = "rgba(0,0,0,0.28)"; ctx.fillRect(-w2 * 0.08, -h2 * 0.22, w2 * 0.16, h2 * 0.4);
          ctx.restore();
        }
        ctx.strokeStyle = koyu; ctx.lineWidth = Math.max(2, r * 0.1); ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(-r * 0.9, r * 0.55); ctx.lineTo(-r * 0.9, r * 0.2); ctx.moveTo(-r * 0.55, r * 0.6); ctx.lineTo(-r * 0.4, r * 0.3); ctx.stroke();
      } else if (kodTur === "magara") {
        el(0, r * 0.15, r * 1.02, r * 0.85, tas); // kaya tepesi
        el(-r * 0.42, r * 0.02, r * 0.42, r * 0.36, "rgba(255,255,255,0.10)");
        ctx.fillStyle = "#05070d";
        ctx.beginPath(); ctx.moveTo(-r * 0.42, r * 0.68); ctx.lineTo(-r * 0.42, r * 0.05);
        ctx.quadraticCurveTo(0, -r * 0.58, r * 0.42, r * 0.05); ctx.lineTo(r * 0.42, r * 0.68); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = "rgba(255,255,255,0.18)"; ctx.lineWidth = Math.max(2, r * 0.07);
        ctx.beginPath(); ctx.moveTo(-r * 0.42, r * 0.05); ctx.quadraticCurveTo(0, -r * 0.58, r * 0.42, r * 0.05); ctx.stroke();
      } else if (kodTur === "izbe") {
        ctx.fillStyle = toprak;
        ctx.beginPath(); ctx.moveTo(-r * 0.75, r * 0.65); ctx.lineTo(-r * 0.68, -r * 0.18); ctx.lineTo(0, -r * 0.32); ctx.lineTo(r * 0.7, -r * 0.15); ctx.lineTo(r * 0.76, r * 0.65); ctx.closePath(); ctx.fill();
        ctx.fillStyle = koyu; ctx.beginPath(); ctx.moveTo(-r * 0.86, -r * 0.2); ctx.lineTo(-r * 0.1, -r * 0.72); ctx.lineTo(r * 0.2, -r * 0.5); ctx.lineTo(r * 0.82, -r * 0.16); ctx.lineTo(r * 0.55, 0); ctx.lineTo(-r * 0.5, 0); ctx.closePath(); ctx.fill();
        ctx.fillStyle = "#05070d"; ctx.fillRect(-r * 0.18, r * 0.12, r * 0.36, r * 0.53); // karanlık kapı
        ctx.strokeStyle = koyu; ctx.lineWidth = Math.max(2, r * 0.08);
        ctx.beginPath(); ctx.moveTo(r * 0.1, -r * 0.5); ctx.lineTo(r * 0.28, -r * 0.15); ctx.stroke(); // kırık çatı
      } else if (kodTur === "kovuk") {
        ctx.fillStyle = "#4a2f1b";
        ctx.beginPath(); ctx.moveTo(-r * 0.32, r * 0.75); ctx.lineTo(-r * 0.22, -r * 0.25);
        ctx.quadraticCurveTo(-r * 0.1, -r * 0.75, r * 0.12, -r * 0.35); ctx.lineTo(r * 0.3, r * 0.75); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = "#4a2f1b"; ctx.lineWidth = Math.max(3, r * 0.16); ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(-r * 0.05, -r * 0.3); ctx.lineTo(-r * 0.55, -r * 0.62); ctx.moveTo(r * 0.1, -r * 0.15); ctx.lineTo(r * 0.6, -r * 0.48); ctx.stroke();
        ctx.fillStyle = "#05070d"; ctx.beginPath(); ctx.ellipse(0, r * 0.12, r * 0.2, r * 0.3, 0, 0, Math.PI * 2); ctx.fill(); // kovuk
      } else {
        // kuyu
        el(0, r * 0.35, r * 0.82, r * 0.44, koyu);
        el(0, r * 0.28, r * 0.72, r * 0.36, tas);
        el(0, r * 0.3, r * 0.5, r * 0.22, "#05070d");
        ctx.strokeStyle = "rgba(0,0,0,0.3)"; ctx.lineWidth = Math.max(1, r * 0.05);
        for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(k * r * 0.26, r * 0.0); ctx.lineTo(k * r * 0.26, r * 0.52); ctx.stroke(); }
        ctx.strokeStyle = "#6b4a2a"; ctx.lineWidth = Math.max(2, r * 0.1);
        ctx.beginPath(); ctx.moveTo(-r * 0.55, -r * 0.6); ctx.lineTo(-r * 0.55, r * 0.2); ctx.moveTo(r * 0.55, -r * 0.6); ctx.lineTo(r * 0.55, r * 0.2); ctx.moveTo(-r * 0.62, -r * 0.55); ctx.lineTo(r * 0.62, -r * 0.55); ctx.stroke();
      }
    }
    ctx.restore();
    yolculukYuvaSisiCiz(ctx, yv, r, zaman, az, olcek);
    ctx.globalAlpha = eskiAlfa;
  }
}
