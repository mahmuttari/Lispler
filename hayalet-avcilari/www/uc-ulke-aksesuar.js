// Hayalet Avcıları UBT1: Dünya Turu ülke botunun aksesuarları (tablo: uc-ulke-bot.js, kurucu: uc-avci.js).
// Gövde bot'un TEK Meshy modelidir (www/model/avci-bot.glb); her ülke kendi aksesuarını ve tonunu modelin üstüne takılan küçük
// parametrik 3B parçalar olarak alır (Meshy kredisi harcanmaz). Baş aileleri kafa kemiğine (rig.bas), gövde aileleri gövde kemiğine
// (rig.govde), ton parçaları omuz kemiklerine bağlı tek birleşik ağlardır: yürürken ve nişan alırken modelle birlikte oynar.
//
// Ölçüler Meshy Bot'tan ölçüldü (avci-bot.glb, kemik yerel çerçevesinde):
//  - Kafa (bas): kutu x ±17,5 (kulaklıklar ±21,6, y 4..22), y 3..28, z -9,4..15,2 (yüz ekranı z≈15). Saç tepesi y 44 (kutudan 16 yukarı).
//    Başlık ailelerinde çerçeve "KAFA": başlangıç kutunun tepe ortası (y 28, z 2,8); y yukarı, z öne. Saç (x ±19, tepeye doğru daralır)
//    başlığın altında kalır: şapkalar saçı örten elips (yarı eksen 19,5 × 14) üstüne oturur.
//  - Gövde (govde): göğüs x ±16,3 (omuz y 12), z -11..10,4; bel y 0..8 (x ±12,5); boyun y 13..21; baş kutusu y≈20,8'den başlar.
//    Gövde aileleri kemiğin mutlak yerel koordinatındadır.
// Kural: bayrak, yazı, dinî simge, silah yok (tablo ve kurucular yalnız giyim, dokuma, bitki, zanaat).
import { ULKE_BOT } from './uc-ulke-bot.js';

const A_B = "#f4efe0";
const KAFA_Y = 28, KAFA_Z = 2.8;   // kafa kemiğinde kutu tepesi ve kutu orta z
const SAC_RX = 19.5, SAC_RZ = 14;  // saçı örten başlık elipsi (yarı eksenler)
const GOVDE_Z = -0.3;              // gövde göğüs-sırt orta z
const GOVDE_AILE = new Set(["atki", "yaka", "kusak", "sal", "aski"]);

function _halka(n, rx, rz, f) { for (let i = 0; i < n; i++) { const t = i / n * Math.PI * 2; f(i, t, rx * Math.sin(t), rz * Math.cos(t)); } }
function _dongu(a, i) { return a[i % a.length]; }
// Parça toplayıcı + parça sayacı
function _sayac(yapi) {
  const y = yapi(); let n = 0; const e = y.ekle;
  y.ekle = function (...a) { n++; return e.apply(y, a); };
  y.say = () => n;
  return y;
}
// Konum öteleyen görünüm (başlık ailelerini kafa çerçevesinde yazmak için): dönüşler değişmez, yalnız konum öteler
function _ofset(y, dx, dy, dz) {
  return { ekle(geo, renk, x = 0, yy = 0, z = 0, o = {}) { y.ekle(geo, renk, x + dx, yy + dy, z + dz, o); return this; } };
}

export function ulkeAksesuarKur({ yapi, YG }) {
  function cicekKur(o, B, G) {
    const Y = o.govde ? G : B, dik = !!(o.govde || o.onde);
    const x = o.x || 0, yy = o.y === undefined ? 10 : o.y, z = o.z || 0, tur = o.tur;
    const yap = o.yaprak || "#4f9a45";
    // yerel (lx, ly=yukarı/dışa, lz) -> kemik çerçevesi
    const P = (lx, ly, lz) => dik ? [x + lx, yy + lz, z + ly] : [x + lx, yy + ly, z + lz];
    const S = (sx, sy, sz) => dik ? [sx, sz, sy] : [sx, sy, sz];
    const rz = (a) => dik ? [0, a, 0] : [0, 0, a];
    const ry = (a) => dik ? [0, 0, a] : [0, a, 0];
    const ek = (geo, renk, lx, ly, lz, s, r) => Y.ekle(geo, renk, ...P(lx, ly, lz), { s: S(...s), r, kontur: 0 });
    const kure = YG.kure(8, 5);
    if (!dik && tur !== "lavanta") ek(kure, yap, 0, -1.4, 0, [3.6, 1.2, 2.8], [0, 0, 0]); // taban yaprağı
    if (tur === "lale") {
      for (let i = 0; i < 3; i++) { const t = i * Math.PI * 2 / 3; ek(kure, o.r, Math.sin(t) * 2.4, 4.6, Math.cos(t) * 2.4, [4, 7, 3.4], [0, 0, 0]); }
      ek(YG.kutu(1.4, 5, 1.4, 0.4, 1), yap, 0, -0.6, 0, [1, 1, 1], [0, 0, 0]);
      for (const yon of [-1, 1]) ek(kure, yap, yon * 3.8, 0.8, 0, [1.7, 6.4, 1.2], rz(-yon * 0.7));
    } else if (tur === "lavanta") {
      ek(YG.kutu(0.7, 10, 0.7, 0.4, 1), yap, 0, 3.5, 0, [1, 1, 1], [0, 0, 0]);
      for (let i = 0; i < 5; i++) ek(kure, o.r, (i % 2 ? 0.5 : -0.5), 3 + i * 1.7, 0, [1.3, 1.1, 1.3], [0, 0, 0]);
      ek(kure, yap, 2, 1, 0, [0.8, 3.4, 0.7], rz(-0.5));
    } else if (tur === "karanfil") {
      _halka(8, 2.6, 2.6, (i, t, px, pz) => ek(kure, yap, px, 0, pz, [1.7, 1.5, 1.7], [0, 0, 0]));
      ek(kure, o.r, 0, 0.8, 0, [3.4, 2.8, 3.4], [0, 0, 0]);
      _halka(5, 1.5, 1.5, (i, t, px, pz) => ek(kure, o.r, px, 1.9, pz, [1.3, 1.2, 1.3], [0, 0, 0]));
    } else if (tur === "orkide") {
      for (let i = 0; i < 3; i++) { const t = i * Math.PI * 2 / 3 + 0.5; ek(kure, o.r, Math.sin(t) * 3, 0.6, Math.cos(t) * 3, [3.2, 1.1, 1.8], ry(t)); }
      for (const yon of [-1, 1]) ek(kure, "#e9a0dc", yon * 2, 1.4, -2, [2, 1, 1.5], ry(yon * 0.8));
      ek(kure, "#f2c12a", 0, 1.2, 0, [1.4, 1.2, 1.4], [0, 0, 0]);
    } else if (tur === "lotus" || tur === "nilufer") {
      const n = tur === "lotus" ? 5 : 7;
      for (let i = 0; i < n; i++) { const a = (i / (n - 1) - 0.5) * 2.0; ek(kure, i % 2 ? o.r : "#f8c6d8", Math.sin(a) * 2.6, 2 + Math.cos(a) * 1.4, 0, [1.6, 3.8, 1.1], rz(-a)); }
      ek(kure, "#f2c12a", 0, 0.8, 0, [1.4, 1.2, 1.4], [0, 0, 0]);
      if (tur === "nilufer") ek(kure, yap, 0, -1.2, 0, [4.4, 0.9, 3.4], [0, 0, 0]);
    } else if (tur === "disk") {
      Y.ekle(YG.silindir(1, 1, 14), o.r, ...P(0, 0, 0), { s: S(3.6, 1, 3.6), r: dik ? [Math.PI / 2, 0, 0] : [0, 0, 0], kontur: 0 });
      Y.ekle(YG.silindir(1, 1, 14), A_B, ...P(0, 0.4, 0), { s: S(1.6, 0.6, 1.6), r: dik ? [Math.PI / 2, 0, 0] : [0, 0, 0], kontur: 0 });
    } else { // papatya / sakura: 6 yassı yaprak
      for (let i = 0; i < 6; i++) { const t = i * Math.PI / 3; ek(kure, o.r, Math.sin(t) * 2.5, 0.4, Math.cos(t) * 2.5, [2.5, 1, 1.4], ry(t + Math.PI / 2)); }
      ek(kure, "#f2c12a", 0, 1.1, 0, [1.5, 1.2, 1.5], [0, 0, 0]);
    }
  }

  // Başlık aileleri (B = kafa çerçevesi: y 0 = kutu tepesi, z 0 = kutu ortası, yüz z +12,4'te, ensenin kutusu z -12,2'de)
  const AILE = {
    bere(o, B) {
      const yan = !!o.yan, yas = !!o.yassi, x = yan ? -1.5 : 0;
      const rx = yas ? 21 : 20.5, ry = yas ? 12 : 15.5, rz = yas ? 15 : 15, cy = yas ? 8 : 6;
      B.ekle(YG.kure(14, 8), o.r, x, cy, 0, { s: [rx, ry, rz], r: yan ? [0.06, 0, -0.16] : [0.06, 0, 0] });
      (o.desen || []).forEach((c, i) => {
        const yy = cy - ry * 0.55 + i * 3, k = Math.sqrt(Math.max(0, 1 - ((yy - cy) / ry) ** 2));
        B.ekle(YG.silindir(1, 1, 16), c, x, yy, 0, { s: [rx * k + 0.5, 1.6, rz * k + 0.5], kontur: 0 });
      });
      if (o.ponpon) B.ekle(YG.kure(10, 6), o.ponpon, x, cy + ry + 1.2, 0, { s: 3.6, kontur: 0 });
      else if (!yas && !o.kulak) B.ekle(YG.kutu(1.6, 2.6, 1.6, 0.4, 1), "#3a2a2a", x, cy + ry + 1.4, 0, { kontur: 0 });
      if (o.kulak) for (const yon of [-1, 1]) {
        B.ekle(YG.kutu(3.4, 14, 9, 0.35, 2), o.r, yon * 22.6, -9, 0, {});
        B.ekle(YG.kure(8, 5), "#f2c12a", yon * 22.6, -17.4, 0, { s: 2.2, kontur: 0 });
      }
    },
    kep(o, B) {
      const h = (o.yuk || 10) + 12, ust = o.ust || 0.8, top = h - 1;
      if (o.kare) B.ekle(YG.kutu(38.6, h, 27, 0.3, 2), o.r, 0, h / 2 - 1, 0, {});
      else B.ekle(YG.silindir(ust, 1, 18), o.r, 0, h / 2 - 1, 0, { s: [19.8, h, 14.4] });
      if (o.bant) {
        if (o.kare) B.ekle(YG.kutu(39.2, 2.8, 27.6, 0.3, 1), o.bant, 0, 1.2, 0, { kontur: 0 });
        else B.ekle(YG.silindir(1, 1, 18), o.bant, 0, 1.2, 0, { s: [20.3, 2.8, 14.9], kontur: 0 });
      }
      if (o.kurk) B.ekle(YG.silindir(1, 1, 18), o.kurk, 0, 2.2, 0, { s: [21.2, 4, 15.6] });
      const dy = h * 0.55 - 1, f = 1 - (1 - ust) * 0.55;
      if (o.desen) {
        if (o.kare) for (let i = -5; i <= 5; i++) { B.ekle(YG.kutu(2.4, 2.4, 1.2, 0.3, 1), _dongu(o.desen, i + 5), i * 3.3, dy, 13.9, { kontur: 0 }); B.ekle(YG.kutu(2.4, 2.4, 1.2, 0.3, 1), _dongu(o.desen, i + 5), i * 3.3, dy, -13.9, { kontur: 0 }); }
        else _halka(14, 19.8 * f + 0.6, 14.4 * f + 0.6, (i, t, px, pz) => B.ekle(YG.kutu(2.4, 2.4, 1.2, 0.3, 1), _dongu(o.desen, i), px, dy, pz, { r: [0, t, 0], kontur: 0 }));
      }
      if (o.tuy) B.ekle(YG.kapsul(1.4, 11, 5), o.tuy, -12, top + 3, -2, { r: [0.2, 0, 0.45], kontur: 0 });
      if (o.cicekler) o.cicekler.forEach((c, i) => B.ekle(YG.kure(8, 5), c, (i - 1) * 4.6, top + 1, 0, { s: 3, kontur: 0 }));
      if (o.kurdele) o.kurdele.forEach((c, i) => B.ekle(YG.kutu(2.2, 16, 0.8, 0.3, 1), c, (i - 1) * 6, -8, -13.4, { r: [0, 0, (i - 1) * 0.12], kontur: 0 }));
      if (o.kulak) for (const yon of [-1, 1]) {
        B.ekle(YG.kutu(3.6, 14, 10, 0.35, 2), o.r, yon * 22.4, -9, 0, {});
        B.ekle(YG.kutu(4, 3.6, 10.4, 0.35, 1), o.kurk || o.r, yon * 22.4, -16, 0, { kontur: 0 });
      }
      if (o.tepe) _halka(12, 17.8, 12.4, (i, t, px, pz) => B.ekle(YG.kure(8, 5), A_B, px, top + 0.3, pz, { s: 1.9, kontur: 0 }));
    },
    genis(o, B) {
      const R = o.kenar || 25, h = (o.yuk || 9) + 12, ust = o.ust || 0.78;
      B.ekle(YG.silindir(1, 1, 22), o.r, 0, 0.8, 0.5, { s: [R, 1.8, R * 0.74], r: o.kivrik ? [-0.05, 0, 0] : [0, 0, 0] });
      B.ekle(YG.silindir(ust, 1, 18), o.r, 0, 1 + h / 2, 0, { s: [18.8, h, 13.8] });
      B.ekle(YG.silindir(1, 1, 18), o.ser, 0, 2.8, 0, { s: [19.3, 2.4, 14.3], kontur: 0 });
      if (o.desen) _halka(14, 19.4, 14.4, (i, t, px, pz) => B.ekle(YG.kutu(2.2, 1.8, 1.2, 0.3, 1), o.desen[0], px, 2.8 + (i % 2 ? 0.9 : -0.9), pz, { r: [0, t, 0], kontur: 0 }));
      if (o.kagit) _halka(18, R - 0.6, (R - 0.6) * 0.74, (i, t, px, pz) => B.ekle(YG.koni(3), _dongu(o.kagit, i), px, -1.6, pz + 0.5, { s: [1.8, 4.2, 1.8], r: [Math.PI, t, 0], kontur: 0 }));
    },
    koni(o, B) {
      const R = Math.max(o.yaricap || 16, 19), h = (o.yuk || 15) + 6, kn = o.kenar || 12;
      const rz = R * 0.74;
      B.ekle(YG.kure(14, 8), o.r, 0, 6, 0, { s: [19.2, 15, 13.8] }); // saçı örten kafa kalıbı; sivri uç ya da hasır koni üstüne oturur
      if (R < 24) B.ekle(YG.koni(kn), o.r, 0, 4 + (h + 8) / 2, 0, { s: [R * 0.92, h + 8, rz * 0.92], r: [0, kn === 3 ? 0.5 : 0, -(o.egim || 0)] });
      else B.ekle(YG.silindir(0.3, 1, kn), o.r, 0, -0.5 + h / 2, 0, { s: [R, h, rz] });
      const rr = R * (1 - 2 / h) + 0.4;
      if (o.bant) B.ekle(YG.silindir(1, 1, 18), o.bant, 0, 1.4, 0, { s: [rr, 2.2, rr * 0.74], kontur: 0 });
      if (o.fayans) _halka(12, rr + 0.9, (rr + 0.9) * 0.74, (i, t, px, pz) => B.ekle(YG.kutu(2.8, 2.8, 1.4, 0.3, 1), _dongu(o.fayans, i), px, 2.2, pz, { r: [0, t, 0], kontur: 0 }));
      if (o.kivrim) B.ekle(YG.yay(Math.PI * 1.7), o.kivrim, 5, h * 0.55, 6, { s: 4.5, r: [0.4, 0.6, 0.2], kontur: 0 });
    },
    tac(o, B) {
      const yaprak2 = o.yaprak2 || o.yaprak, n = 11, kt = o.cicek || [];
      _halka(n, 20.6, 14.6, (i, t, px, pz) => {
        if (i % 2 === 0 || !kt.length) B.ekle(YG.kure(8, 5), i % 4 ? o.yaprak : yaprak2, px, 3.2, pz, { s: [3.8, 1.6, 2.5], r: [0, t + Math.PI / 2, 0], kontur: 0 });
        else {
          B.ekle(YG.kure(8, 5), _dongu(kt, i >> 1), px, 4.4, pz, { s: 2.8, kontur: 0 });
          B.ekle(YG.kure(6, 4), "#f2c12a", px, 6, pz, { s: 1.0, kontur: 0 });
        }
      });
      if (o.tuy) o.tuy.forEach((c, j, a) => B.ekle(YG.kapsul(1.5, 12, 5), c, (j - (a.length - 1) / 2) * 5, 14, -11, { r: [-0.5, 0, (j - (a.length - 1) / 2) * 0.5], kontur: 0 }));
      if (o.kurdele) o.kurdele.forEach((c, i) => B.ekle(YG.kutu(2.2, 14, 0.8, 0.3, 1), c, (i ? 1 : -1) * 5, -6, -13.4, { r: [0, 0, (i ? 1 : -1) * 0.14], kontur: 0 }));
    },
    sargi(o, B) {
      B.ekle(YG.kure(14, 8), o.r, 0, 6, 0, { s: [20.6, 15, 14.8] });
      B.ekle(YG.silindir(1, 1, 18), o.bag, 0, 2.6, 0, { s: [20.7, 1.8, 14.9], kontur: 0 });
      if (o.seritli) B.ekle(YG.silindir(1, 1, 18), o.bag, 0, 7.6, 0, { s: [18.4, 1.6, 13.3], kontur: 0 });
      if (o.dugum === "kelebek") {
        for (const yon of [-1, 1]) B.ekle(YG.kure(8, 5), o.bag, yon * 5.4, 20.6, 1, { s: [5.4, 3, 2.6], r: [0, 0, yon * 0.6], kontur: 0 });
        B.ekle(YG.kure(8, 5), o.bag, 0, 20.2, 1, { s: 2.2, kontur: 0 });
      } else if (o.dugum === "yan") B.ekle(YG.kure(8, 5), o.bag, 10, 18.6, 0, { s: [6, 3.4, 3], r: [0, 0, -0.7], kontur: 0 });
      if (o.uc) {
        B.ekle(YG.kutu(10, 19, 2.4, 0.3, 1), o.r, -7, -8, -13.4, {});
        B.ekle(YG.kutu(10.4, 2.8, 2.6, 0.25, 1), o.bag, -7, -16.6, -13.4, { kontur: 0 });
      }
    },
    bant(o, B) {
      const c = o.renkler, y0 = -3.5;
      B.ekle(YG.kutu(39, 3.2, 1.6, 0.3, 1), c[0], 0, y0, 13.6, { kontur: 0 });
      B.ekle(YG.kutu(39, 3.2, 1.6, 0.3, 1), c[0], 0, y0, -13.2, { kontur: 0 });
      for (const yon of [-1, 1]) B.ekle(YG.kutu(1.6, 3.2, 27.2, 0.3, 1), c[0], yon * 19.6, y0, 0.2, { kontur: 0 });
      if (c.length > 1) for (let i = 0; i < 7; i++) B.ekle(YG.kure(8, 5), _dongu(c, i), -12 + i * 4, y0, 14.7, { s: 1.6, kontur: 0 });
      if (o.kuyruk) o.kuyruk.forEach((k, i) => B.ekle(YG.kutu(2.4, 15, 0.8, 0.3, 1), k, -8 + i * 5, y0 - 9, -13.6, { r: [0, 0, (i ? 1 : -1) * 0.15], kontur: 0 }));
    },
    cicek: cicekKur,
    // Gövde aileleri (G = gövde kemiği çerçevesi)
    atki(o, B, G) {
      G.ekle(YG.kutu(33.4, 4.6, 22.4, 0.35, 2), o.r, 0, 19, GOVDE_Z, {});
      (o.cizgi || []).forEach((c, j) => { for (const yon of [-1, 1]) G.ekle(YG.kutu(1.7, 5, 23, 0.2, 1), c, yon * (5 + j * 4.6), 19, GOVDE_Z, { kontur: 0 }); });
      const uc = o.uc || "kuyruk";
      if (uc === "ucgen") {
        G.ekle(YG.koni(3), o.r, 0, 12.6, 11, { s: [6.8, 9, 1.8], r: [Math.PI, 0, 0], kontur: 0 });
        if (o.nokta) for (const [px, py] of [[0, 14.2], [-2.2, 12.4], [2.2, 12.4]]) G.ekle(YG.kure(6, 4), o.nokta, px, py, 12, { s: 0.8, kontur: 0 });
      } else {
        G.ekle(YG.kutu(6, 15, 2.2, 0.3, 1), o.r, -10, 11.4, 11.2, {});
        (o.cizgi || []).slice(0, 1).forEach((c) => { G.ekle(YG.kutu(6.4, 1.6, 2.6, 0.2, 1), c, -10, 8, 11.2, { kontur: 0 }); G.ekle(YG.kutu(6.4, 1.6, 2.6, 0.2, 1), c, -10, 13, 11.2, { kontur: 0 }); });
      }
    },
    yaka(o, B, G) {
      const n = o.n || 16, g = o.genis || 1, rad = o.yaricap || 2.2, c = o.renkler;
      _halka(n, 16.4 * g, 11.4 * g, (i, t, px, pz) => {
        if (o.sekil === "kutu") G.ekle(YG.kutu(rad * 1.8, rad * 1.4, rad * 1.4, 0.3, 1), _dongu(c, i), px, 19, pz + GOVDE_Z, { r: [0, t, 0], kontur: 0 });
        else G.ekle(YG.kure(8, 5), _dongu(c, i), px, 19, pz + GOVDE_Z, { s: rad, kontur: 0 });
      });
    },
    kusak(o, B, G) {
      G.ekle(YG.kutu(27, 3.8, 22.4, 0.3, 2), o.r, 0, 3.6, GOVDE_Z, {});
      G.ekle(YG.kutu(27.4, 1.1, 22.8, 0.2, 1), o.c2, 0, 3.6, GOVDE_Z, { kontur: 0 });
      if (o.c3) { G.ekle(YG.kutu(27.4, 0.8, 22.8, 0.2, 1), o.c3, 0, 5.4, GOVDE_Z, { kontur: 0 }); G.ekle(YG.kutu(27.4, 0.8, 22.8, 0.2, 1), o.c3, 0, 1.8, GOVDE_Z, { kontur: 0 }); }
      if (o.toka) G.ekle(YG.silindir(1, 1, 14), o.toka, 0, 3.6, 11.4, { s: [2.4, 0.9, 2.4], r: [Math.PI / 2, 0, 0], kontur: 0 });
      if (o.dugum) {
        const u = o.uzun ? 16 : 9;
        G.ekle(YG.kure(8, 5), o.c2, -9, 3.6, 11.3, { s: [2.6, 2.4, 1.6], kontur: 0 });
        G.ekle(YG.kutu(2.6, u, 1, 0.3, 1), o.r, -10.6, 3.6 - u / 2, 11.4, { r: [0, 0, 0.18], kontur: 0 });
        G.ekle(YG.kutu(2.6, u, 1, 0.3, 1), o.c2, -7.4, 3.6 - u / 2, 11.4, { r: [0, 0, -0.18], kontur: 0 });
      }
    },
    sal(o, B, G) {
      G.ekle(YG.kutu(35.4, 4.6, 22.4, 0.35, 2), o.r, 0, 17.8, GOVDE_Z, {});
      G.ekle(YG.kutu(35.8, 1.3, 22.8, 0.2, 1), o.c2, 0, 15.6, GOVDE_Z, { kontur: 0 });
      G.ekle(YG.kutu(30, 15, 2.2, 0.3, 2), o.r, 0, 9.4, -12.4, {});
      G.ekle(YG.kutu(30.2, 2.2, 2.6, 0.2, 1), o.c2, 0, 2.8, -12.4, { kontur: 0 });
      if (o.c3) G.ekle(YG.kutu(30.2, 1, 2.6, 0.2, 1), o.c3, 0, 5.2, -12.4, { kontur: 0 });
      G.ekle(YG.kutu(6, 13, 2, 0.3, 1), o.r, -9.5, 10.4, 11.2, {});
      G.ekle(YG.kutu(6.3, 1.8, 2.4, 0.2, 1), o.c2, -9.5, 4.8, 11.2, { kontur: 0 });
    },
    aski(o, B, G) {
      for (const yon of [-1, 1]) {
        G.ekle(YG.kutu(3, 22, 1.4, 0.3, 1), o.r, yon * 9.5, 10.6, 11, { kontur: 0 });
        G.ekle(YG.kutu(3, 22, 1.4, 0.3, 1), o.r, yon * 9.5, 10.6, -11.6, { kontur: 0 });
        G.ekle(YG.kutu(3, 1.4, 23.4, 0.3, 1), o.r, yon * 9.5, 21.4, GOVDE_Z, { kontur: 0 });
        if (o.toka) G.ekle(YG.kure(8, 5), o.toka, yon * 9.5, 5, 11.9, { s: 1.5, kontur: 0 });
      }
    },
  };

  // Ülke tonu: kulaklık kapakları (kafa), omuzluklar (omuz kemikleri) ve bel kuşağı (gövde). Gözler ve ışıklar cyan kalır.
  function tonEkle(rig, ton) {
    const b = _sayac(yapi);
    const KY = 13 - KAFA_Y; // kulaklıkların orta yüksekliği (kafa çerçevesi)
    for (const yon of [-1, 1]) b.ekle(YG.silindir(1, 1, 16), ton, yon * 22.4, KY + KAFA_Y, KAFA_Z, { s: [6.4, 1.6, 6.4], r: [0, 0, Math.PI / 2], kontur: 0 });
    b.bitir(rig.bas).name = "ulke_ton_kulak";
    const g = _sayac(yapi);
    g.ekle(YG.kutu(26.6, 2.2, 22.4, 0.3, 2), ton, 0, -0.2, GOVDE_Z, { kontur: 0 });
    g.bitir(rig.govde).name = "ulke_ton_kusak";
    for (const [omuz, yon] of [[rig.omuzSag, 1], [rig.omuzSol, -1]]) {
      yapi().ekle(YG.kure(10, 6), ton, yon * 2.6, 3, 0, { s: [6.6, 3.6, 6.4] })
        .ekle(YG.silindir(1, 1, 14), ton, yon * 2.6, -4.4, 0, { s: [6.1, 1.4, 6.1], kontur: 0 }).bitir(omuz).name = "ulke_ton_omuz";
    }
  }

  // Ülke botunun giysisi: tabloya göre aksesuarlar + ton. Yalnız o ülkenin parçaları eklenir (rig ülke başına ayrı klondur).
  function ulkeGiydir(rig, kod) {
    const T = ULKE_BOT[kod];
    if (!T) return false;
    const B = _sayac(yapi), G = _sayac(yapi);
    const Bk = _ofset(B, 0, KAFA_Y, KAFA_Z);
    for (const o of T.ogeler) AILE[o.f](o, Bk, G);
    if (B.say()) B.bitir(rig.bas).name = "ulke_bas";
    if (G.say()) G.bitir(rig.govde).name = "ulke_govde";
    if (T.ton) tonEkle(rig, T.ton);
    rig.ulke = kod;
    return true;
  }
  return { ulkeGiydir, GOVDE_AILE };
}
