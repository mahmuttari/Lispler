// Hayalet Avcıları — DON3: ülkeye özel hareketli harita donatıları (51 ülke × 3 donatı).
// Her donatı sabit bir GÖVDE resmi ve kodla oynatılan bir PARÇA resmidir (döner, sallanır, yüzer, yükselir, düşer, gidip gelir).
// Resimler ChatGPT'den (gorsel/DONATI-SARTNAME.md); yalnız görsel: çarpışma, hayalet, ağ alanı yoktur. Yerleşim yalnız bölüm + ülke +
// bölge tohumundan ve GORSEL_LISTESI'ndeki sabit boylardan gelir (her cihazda aynı); resim yüklü mü diye BAKILMAZ. Resim yüklenmemişse
// donatı hiç çizilmez (kod yedeği yok). Hareket kodludur, Math.random yoktur; az hareket ayarında durur.
// Kancalar: yolculuk.js harita kurulumunun sonu (ulkeDonatiKur), game.js'te yolculukDonatilariCiz'in yanı (ulkeDonatiCiz).
// Veri: ulke-canli-donati-veri.js (ULKE_DONATI_VERI), resim boyları: GORSEL_LISTESI, bağlantı noktası: DONATI_PARCA (liste.js).

// Hareket türüne göre parçanın kendi mafsalı: parça kutusuna oranla [x, y]
const ULKE_DONATI_MAFSAL = { don: [0.5, 0.5], eks: [0.5, 0.5], sal: [0.5, 0], yal: [0.5, 1], bob: [0.5, 0.5], yuk: [0.5, 1], dus: [0.5, 0], kay: [0.5, 0.5] };
const ULKE_DONATI_BOLGE_ADET = [3, 5]; // bölge başına en az, en çok (E8, 6 Ara 2026: "hareketli donatıları artıralım"; eskiden 2-4)
const ULKE_DONATI_TAU = Math.PI * 2;
// DON4 'eks': parça KENDİ ekseni etrafında döner (yatay silindir, düşey eksen…); ekran düzleminde döndürülemez, bu yüzden Blender'dan
// alınmış kare dizisi oynatılır: donati-<kod>-<n>-parca-k<i> (veri girdisinin 4. ve 5. alanı: kare sayısı, dönüş simetrisi).
// Hız 'don' formülüyle aynı, ×ULKE_DONATI_EKS_HIZ (kare geçişi 10-12 kare/tur: 'don'daki yavaşlıkta takılır görünürdü).
const ULKE_DONATI_EKS_HIZ = 2;

// ---------------------------------------------------------------------------------------------------------------
// DON6 (29 Ara 2026, kullanıcı: "maden arabası rayın eksenine dik gidip geliyor, mantıksız animasyonları mantıklı hale getirelim"):
// hareketi genel türe uymayan donatılar nesnenin gerçek işleyişine göre oynar. Yalnız çizim; yerleşim, kutu ve ağ değişmez.
//   bag: parçanın gövdedeki yeri (gövdeye oran), mf: parçanın mafsalı (parçaya oran), ol: parça ölçeği (sayı ya da [en, boy])
//   oz: özel çizici (ULKE_DONATI_OZCIZ). Uzunluklar resim pikseli (×b.s = oyun pikseli).
const ULKE_DONATI_OZEL = {
  "DE-2": { oz: "ray", yol: 158, sure: 6, dur: 1.3, teker: [[56.5, 151], [142, 151]], yari: 27 },                 // araba rayın üstünde, tekerlek yol/yarıçap kadar döner
  "RU-1": { oz: "kizak", a: [0.46, 0.3], b: [0.74, 0.72], aci: 0.72, ol: 0.62 },                                   // kızak kar yolundan aşağı kayar, yavaşça yukarı çekilir
  "GH-1": { oz: "mekik", bag: [0.5, 0.42], ol: 0.5, yol: 0.15, aci: 0 },
  "PE-2": { oz: "mekik", bag: [0.55, 0.33], ol: 0.5, yol: 0.14, aci: 0.2 },
  "AF-2": { oz: "tarak", bag: [0.5, 0.5], ol: 0.5, yol: 0.17 },                                                     // kirkit: dişler aşağı, dokumayı yukarıdan döver
  "IN-1": { oz: "kaldirac", bag: [0.66, 0.07], ol: 0.8, kol: "kol", mf: [141, 50], a0: -0.05, a1: 0.55, sure: 7, asili: [["ag", 207, 14, 112, 2, 0.8]] },
  "EG-3": { oz: "kaldirac", bag: [0.525, 0.105], ol: 1, kol: "kol", mf: [84, 9], a0: 0.32, a1: -0.3, sure: 6, asili: [["agirlik", 134, 10, 21, 2, 1], ["kova", 6, 12, 15.5, 2, 1]] },
  "JP-1": { oz: "bambu", bag: [0.66, 0.2], mf: [0.55, 0.5] },
  "KE-2": { oz: "semafor", mf: [0.5, 0.1], ol: 0.72 },
  "MX-2": { oz: "asili", bag: [0.5, 0.13], k: 0.16, sy: 0.05, per: 3.4 },                                          // hamak: iki ucu bağlı, karnı sallanır
  "MA-3": { oz: "asili", bag: [0.595, 0.35], ol: 1.05, k: 0.05, sy: 0.015, per: 3.1 },                               // halı iki kancada
  "UA-3": { oz: "asili", bag: [0.5, 0.42], ol: 0.74, k: 0.1, sy: 0, per: 2.3 },                                    // çömlek ipi iki çit kazığına bağlı
  "PL-3": { oz: "asili", bag: [0.515, 0.34], ol: 0.7, k: 0.09, sy: 0, per: 2.2 },                                  // kurutma ipi iki direğe bağlı
  "YE-3": { oz: "asili", bag: [0.5, 0.33], ol: [0.68, 0.56], k: 0.015, sy: 0.085, per: 2.6 },                       // salıncak öne arkaya (karşıdan: boyu uzar kısalır)
  "US-3": { oz: "asili", bag: [0.55, 0.36], ol: 0.56, k: 0.01, sy: 0.06, per: 3 },
  "PS-2": { oz: "tas", yol: 0.07, per: 9 },                                                                        // değirmen taşı teknede yuvarlanır
  "US-2": { mf: [0.511, 0.485] }, "CO-2": { bag: [0.755, 0.35] }, "ET-3": { bag: [0.945, 0.5] },                                                   // askı kancanın ucunda
  "ZA-3": { bag: [0.5, 0.3] }, "AR-1": { bag: [0.65, 0.21], mf: [0.25, 1] },                                       // duman ızgaranın üstünden, buhar çaydanlığın ağzından
};
function ulkeDonatiOzel(p) { return p._oz !== undefined ? p._oz : (p._oz = ULKE_DONATI_OZEL[p.kod + "-" + p.n] || null); }
// Dönen parçanın yönü (+1 ekranda saat yönü): su çarkında suyun akışına, fırıldakta kanat kıvrımına, yel değirmeninde alışılmış yöne uyar.
const ULKE_DONATI_YON = { "DZ-1": -1, "IQ-1": -1, "KR-1": -1, "PK-2": -1, "CN-1": -1, "FR-1": -1, "RU-3": -1 };
// Düzgün dönenler (su çarkı, elle çevrilen çark): esinti dalgalanması yok denecek kadar az. Kalanı rüzgârla döner.
const ULKE_DONATI_DUZGUN = { "TR-1": 1, "DE-1": 1, "BR-2": 1, "DZ-1": 1, "UG-3": 1, "IN-2": 1, "IQ-1": 1, "AF-1": 1, "KR-1": 1, "EG-1": 1, "PH-3": 1, "US-2": 1, "CO-3": 1, "NG-3": 1, "UZ-1": 1, "TZ-1": 1, "MM-2": 1, "MA-2": 1 };
// Yük çeken makaralar: sarar, durur, geri salar, durur.
const ULKE_DONATI_VINC = { "PL-2": 1, "ZA-1": 1, "ET-2": 1, "UA-1": 1, "YE-2": 1 };
// Damla: [su yüzeyi (gövde yüksekliğine oran), ölçek, saniyede damla]; damla ağızda büyür, hızlanarak düşer, su yüzeyinde kaybolur.
const ULKE_DONATI_DAMLA = { "TR-2": [0.675, 0.3, 0.8], "FR-2": [0.73, 0.28, 0.8], "IT-3": [0.69, 0.42, 0.8], "DZ-3": [0.73, 0.2, 0.9], "NG-1": [0.94, 0.45, 0.55], "PS-3": [0.74, 0.25, 0.8], "MY-2": [0.745, 0.3, 0.3], "ID-1": [0.69, 0.28, 0.8], "CA-1": [0.74, 0.3, 0.32] };
// Kalın gövdeli ağaçlar: gövdenin alt payı kıpırdamaz, yalnız taç eğilir.
const ULKE_DONATI_GOVDE = { "YE-1": 0.4, "PS-1": 0.35, "MZ-3": 0.32, "IN-3": 0.38, "IR-2": 0.42, "UZ-2": 0.36, "RU-2": 0.4 };

function _udYumusak(u) { return u <= 0 ? 0 : u >= 1 ? 1 : u * u * u * (u * (6 * u - 15) + 10); }
// Gidiş geliş 0..1: git (sure), dur (bekle), dön (sure), dur. Hız uçlarda sıfıra iner.
function ulkeDonatiGidis(t, faz, sure, bekle) {
  const T = 2 * (sure + bekle), u = (((t / T + faz) % 1) + 1) % 1 * T;
  return u < sure ? _udYumusak(u / sure) : u < sure + bekle ? 1 : u < 2 * sure + bekle ? 1 - _udYumusak((u - sure - bekle) / sure) : 0;
}
// Tek resim basar: mafsal (mx, my) (px, py)'de, w × h oyun pikseli; k: yana yatırma (alt/üst sabit), a: dönme
function ulkeDonatiBas(ctx, im, px, py, w, h, mx, my, a, k, olcek, ayna) {
  const e = gorselKucuk(im, w, h, olcek);
  ctx.save(); ctx.translate(px, py);
  if (a) ctx.rotate(a);
  if (ayna || k) ctx.transform(ayna ? -1 : 1, 0, k || 0, 1, 0, 0);
  ctx.drawImage(e ? e.c : im, -mx, -my, w, h);
  ctx.restore();
}
// Çiziciler: x, y gövdenin sol üstü (oyun pikseli); b boyut; t sn; az: az hareket (durağan, mantıklı bir poz)
const ULKE_DONATI_OZCIZ = {
  ray(ctx, p, O, pim, x, y, b, t, az, olc) {
    const S = b.s, v = az ? 0.35 : ulkeDonatiGidis(t, p.faz, O.sure, O.dur), yol = (v * 2 - 1) * O.yol, tk = gorsel(ulkeDonatiAnahtar(p.kod, p.n, "teker"));
    const cx = x + b.ax * b.gw + yol * S, cy = y + b.ay * b.gh, r = O.yari * S;
    ulkeDonatiBas(ctx, pim, cx, cy, b.pw, b.ph, b.pw / 2, b.ph / 2, 0, 0, olc);
    if (tk) for (const q of O.teker) ulkeDonatiBas(ctx, tk, cx - b.pw / 2 + q[0] * S, cy - b.ph / 2 + q[1] * S, 2 * r + 2 * S, 2 * r + 2 * S, r + S, r + S, yol / O.yari, 0, olc);
  },
  kizak(ctx, p, O, pim, x, y, b, t, az, olc) { // 0-1,6 sn hızlanarak iner, durur, 5 sn'de yavaşça yukarı çekilir, durur
    const u = (t + p.faz * 9.4) % 9.4, v = az ? 0.4 : u < 1.6 ? (u / 1.6) * (u / 1.6) * (2.2 - 1.2 * (u / 1.6)) : u < 2.8 ? 1 : u < 7.8 ? 1 - _udYumusak((u - 2.8) / 5) : 0;
    const w = b.pw * O.ol, h = b.ph * O.ol;
    ulkeDonatiBas(ctx, pim, x + (O.a[0] + (O.b[0] - O.a[0]) * v) * b.gw, y + (O.a[1] + (O.b[1] - O.a[1]) * v) * b.gh, w, h, w / 2, h * 0.75, O.aci, 0, olc, true);
  },
  mekik(ctx, p, O, pim, x, y, b, t, az, olc) { // çözgünün arasından bir yana, bekler, öbür yana
    const v = az ? 0.5 : ulkeDonatiGidis(t, p.faz, 0.9, 0.8), w = b.pw * O.ol, h = b.ph * O.ol;
    ulkeDonatiBas(ctx, pim, x + (O.bag[0] + (v * 2 - 1) * O.yol) * b.gw, y + O.bag[1] * b.gh, w, h, w / 2, h / 2, O.aci, 0, olc);
  },
  tarak(ctx, p, O, pim, x, y, b, t, az, olc) { // bir yerde üç vuruş, sonra yana geçer
    const u = az ? 0 : t / 2.4 + p.faz * 4, n = Math.floor(u), f = u - n, yer = (i) => ((((i % 4) + 4) % 4) === 3 ? 1 : ((i % 4) + 4) % 4) - 1; // -1, 0, 1, 0
    const g = _udYumusak((f - 0.8) / 0.2), yan = (yer(n) * (1 - g) + yer(n + 1) * g) * O.yol, vur = az || f > 0.75 ? 0 : Math.pow(Math.abs(Math.sin(f * 4 * Math.PI)), 0.7);
    const w = b.pw * O.ol, h = b.ph * O.ol;
    ulkeDonatiBas(ctx, pim, x + (O.bag[0] + yan) * b.gw, y + O.bag[1] * b.gh - vur * b.gh * 0.09, w, h, w, h / 2, Math.PI / 2, 0, olc);
  },
  kaldirac(ctx, p, O, pim, x, y, b, t, az, olc) { // kol mafsalında kalkıp iner; asılı yükler dik kalır
    const S = b.s * O.ol, v = az ? 0.2 : ulkeDonatiGidis(t, p.faz, O.sure * 0.45, O.sure * 0.12), a = O.a0 + (O.a1 - O.a0) * v, c = Math.cos(a), s = Math.sin(a);
    const kim = gorsel(ulkeDonatiAnahtar(p.kod, p.n, O.kol)); if (!kim) return;
    const px = x + O.bag[0] * b.gw, py = y + O.bag[1] * b.gh;
    for (const q of O.asili) {
      const im = gorsel(ulkeDonatiAnahtar(p.kod, p.n, q[0])); if (!im) continue;
      const dx = (q[1] - O.mf[0]) * S, dy = (q[2] - O.mf[1]) * S, S2 = S * (q[5] || 1);
      ulkeDonatiBas(ctx, im, px + dx * c - dy * s, py + dx * s + dy * c, (im.naturalWidth || im.width) * S2, (im.naturalHeight || im.height) * S2, q[3] * S2, q[4] * S2, az ? 0 : 0.035 * Math.sin(t * 2.1 + p.faz * 6), 0, olc);
    }
    ulkeDonatiBas(ctx, kim, px, py, (kim.naturalWidth || kim.width) * S, (kim.naturalHeight || kim.height) * S, O.mf[0] * S, O.mf[1] * S, a, 0, olc);
  },
  bambu(ctx, p, O, pim, x, y, b, t, az, olc) { // bambu su düdüğü: ağzı yukarıda dolar, birden devrilip boşalır, geri düşüp tıklar
    const u = az ? 1 : (t + p.faz * 6) % 6, dolu = 0.72;
    const a = u < 3.9 ? dolu - 0.1 * _udYumusak(u / 3.9) : u < 4.25 ? (dolu - 0.1) * (1 - Math.pow((u - 3.9) / 0.35, 2)) : u < 5 ? 0 : u < 5.35 ? dolu * Math.pow((u - 5) / 0.35, 2) : dolu - 0.09 * Math.abs(Math.sin((u - 5.35) * 9.7)) * Math.max(0, 1 - (u - 5.35) / 0.65);
    ulkeDonatiBas(ctx, pim, x + O.bag[0] * b.gw, y + O.bag[1] * b.gh, b.pw, b.ph, O.mf[0] * b.pw, O.mf[1] * b.ph, a, 0, olc);
  },
  semafor(ctx, p, O, pim, x, y, b, t, az, olc) { // işaret kolu iki konum arasında geçer, konumda bekler, dururken hafifçe seker
    const u = az ? 0 : (t + p.faz * 9) % 9, A = -1.45, B = -0.7, git = (d) => 1 - Math.exp(-5 * d) * Math.cos(9 * d);
    const a = u < 4.5 ? B + (A - B) * git(u) : A + (B - A) * git(u - 4.5);
    ulkeDonatiBas(ctx, pim, x + b.ax * b.gw, y + b.ay * b.gh, b.pw * O.ol, b.ph * O.ol, O.mf[0] * b.pw * O.ol, O.mf[1] * b.ph * O.ol, a, 0, olc);
  },
  asili(ctx, p, O, pim, x, y, b, t, az, olc) { // iki noktadan asılı: üst kenar sabit, altı yana kayar (k) ya da öne arkaya gelir (sy)
    const f = p.faz * ULKE_DONATI_TAU, w = ULKE_DONATI_TAU / O.per, r = 0.75 + 0.25 * Math.sin(t * 0.31 + f);
    const k = az ? 0 : O.k * r * Math.sin(t * w + f), sy = az ? 1 : 1 + O.sy * r * Math.sin(t * w + f + 1), ow = Array.isArray(O.ol) ? O.ol[0] : O.ol || 1, oh = Array.isArray(O.ol) ? O.ol[1] : O.ol || 1;
    const e = gorselKucuk(pim, b.pw * ow, b.ph * oh, olc);
    ctx.save(); ctx.translate(x + O.bag[0] * b.gw, y + O.bag[1] * b.gh); ctx.transform(1, 0, k, sy, 0, 0);
    ctx.drawImage(e ? e.c : pim, -b.pw * ow / 2, 0, b.pw * ow, b.ph * oh); ctx.restore();
  },
  tas(ctx, p, O, pim, x, y, b, t, az, olc) { // kaymadan yuvarlanır: dönme = yol / yarıçap
    const d = az ? 0 : O.yol * b.gw * Math.sin(t * ULKE_DONATI_TAU / O.per + p.faz * ULKE_DONATI_TAU);
    ulkeDonatiBas(ctx, pim, x + b.ax * b.gw + d, y + b.ay * b.gh, b.pw, b.ph, b.pw / 2, b.ph / 2, d / (b.pw / 2), 0, olc);
  },
};

function ulkeDonatiAnahtar(kod, n, ad) { return "donati-" + kod.toLowerCase() + "-" + n + "-" + ad; }

// Bir donatının resim boyları (liste sabiti): gövde kutusu ve parça kutusu oyun pikseli olarak; hazır değilse null
function ulkeDonatiBoyut(kod, n, boy, tip) {
  if (typeof GORSEL_LISTESI !== "object" || !GORSEL_LISTESI || typeof DONATI_PARCA !== "object" || !DONATI_PARCA) return null;
  const g = GORSEL_LISTESI[ulkeDonatiAnahtar(kod, n, "govde")], p = GORSEL_LISTESI[ulkeDonatiAnahtar(kod, n, "parca")];
  const bag = DONATI_PARCA[kod.toLowerCase() + "-" + n];
  if (!g || !p || !bag) return null;
  // boy = gövde + parçanın (dinlenme konumunda, mafsal noktasına oturmuş) birleşik yüksekliği; kesici (gorsel_kes.py) aynı kuralı uygular
  const mf = ULKE_DONATI_MAFSAL[tip], y0 = bag[1] * g[1] - mf[1] * p[1];
  const s = boy / (Math.max(g[1], y0 + p[1]) - Math.min(0, y0));
  return { gw: g[0] * s, gh: g[1] * s, pw: p[0] * s, ph: p[1] * s, ax: bag[0], ay: bag[1], s };
}

// Çizilen kutu: gövde + parçanın mafsala göre en geniş yayılımı (dönen parça için daire, sallanan için pay)
function ulkeDonatiKutu(b, tip, cx, cy) {
  const x = cx - b.gw / 2, y = cy - b.gh / 2;
  const ox = x + b.ax * b.gw, oy = y + b.ay * b.gh, mf = ULKE_DONATI_MAFSAL[tip];
  const yar = Math.max(b.pw, b.ph) * (tip === "don" ? 0.5 : 0.6);
  let x0 = x, y0 = y, x1 = x + b.gw, y1 = y + b.gh;
  const mx = ox - mf[0] * b.pw, my = oy - mf[1] * b.ph;
  const a0 = tip === "don" ? ox - yar : mx - (tip === "sal" || tip === "yal" ? b.pw * 0.2 : 0);
  const a1 = tip === "don" ? ox + yar : mx + b.pw * (tip === "sal" || tip === "yal" ? 1.2 : 1);
  const c0 = tip === "don" ? oy - yar : my - (tip === "yuk" ? b.gh * 0.45 : 0);
  const c1 = tip === "don" ? oy + yar : my + b.ph + (tip === "dus" ? b.gh * 0.4 : 0);
  x0 = Math.min(x0, a0); x1 = Math.max(x1, a1); y0 = Math.min(y0, c0); y1 = Math.max(y1, c1);
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

// cizCak/cizEkle: yolculukHaritaKur'un çizilen kutu defteri. Hiçbir şey game.walls'a girmez (çarpışmasız): yürüme yolu etkilenmez.
function ulkeDonatiKur(cizCak, cizEkle) {
  game._ulkeDonatilar = [];
  const A = typeof YOLCULUK_AYAR === "object" ? YOLCULUK_AYAR : null, d = game && game._yolculukDuzen;
  const kod = typeof yolculukUlkeKodu === "function" ? yolculukUlkeKodu() : "-";
  if (!A || !d || kod === "-" || typeof ULKE_DONATI_VERI !== "object" || !ULKE_DONATI_VERI[kod]) return;
  const veri = ULKE_DONATI_VERI[kod], bolum = game.level || 1;
  const boyut = veri.map((v, i) => ulkeDonatiBoyut(kod, i + 1, v[2], v[1]));
  if (!boyut.some(Boolean)) return;
  const rnd = (b, n) => yolculukRastgele(bolum, kod, b, 9000 + n);
  const bas = yolculukBaslangic();
  const susler = game._yolculukDonatilar || [], sandiklar = game.sandiklar || [], yuvalar = game.yuvalar || [], liste = [];
  const ac = (a, b, pay) => a.x < b.x + b.w + pay && a.x + a.w + pay > b.x && a.y < b.y + b.h + pay && a.y + a.h + pay > b.y;
  // kademe 0 normal, 1 gevşek (süs payı yok, yuvaya biraz yakın), 2 son çare (yuvaya 100 px, engel payı 3 px, donatılar arası 8 px),
  // 3 yalnız bölgede 2'den az donatı kaldıysa (yuvaya 90 px, engel payı 0, çizilen kutu defteri yok sayılır, donatılar arası 4 px)
  const uygun = (U, cx, cy, z, oncekiCy, kademe) => {
    const ic = yolculukIcKutu(z);
    if (U.x < ic.x0 || U.x + U.w > ic.x1 || U.y < ic.y0 || U.y + U.h > ic.y1) return false;
    if (yolculukMeydanda(cx, cy, z, U.w, U.h) || yolculukYasakKutu(U.x, U.y, U.w, U.h, d, z, oncekiCy)) return false;
    if (yolculukArenaKapida(d, U.x, U.y, U.w, U.h)) return false;
    if (d.zones.some((zz) => U.x < zz.gate.x1 + 140 && U.x + U.w > zz.gate.x0 - 140 && U.y < zz.gate.bridgeY1 + 140 && U.y + U.h > zz.gate.bridgeY0 - 140)) return false;
    if (Math.hypot(cx - bas.x, cy - bas.y) < 150) return false;
    for (const yv of yuvalar) {
      const ag = yolculukYuvaAgzi(yv);
      const k1 = kademe === 0 ? 150 + U.w / 4 : kademe === 1 ? 120 : kademe === 2 ? 100 : 90, k2 = kademe === 0 ? 130 + U.w / 4 : kademe === 1 ? 105 : kademe === 2 ? 90 : 80;
      if (Math.hypot(ag.x - cx, ag.y - cy) < k1 || Math.hypot(yv.x - cx, yv.y - cy) < k2) return false;
    }
    if (game.ev && ac(U, game.ev, 24)) return false;
    if (sandiklar.some((s) => Math.hypot(s.x - cx, s.y - cy) < 90)) return false;
    if (yolculukEngelKesisir(U.x, U.y, U.w, U.h, kademe === 3 ? 0 : kademe === 2 ? 3 : 6)) return false; // su, duvar, diken, lav, yuva kutusu
    if (kademe < 3 && cizCak && cizCak(U, "donati", true)) return false;
    if (kademe === 0 && susler.some((p) => ac(U, { x: p.x - p.w / 2, y: p.y - p.h / 2, w: p.w, h: p.h }, 14))) return false;
    if (liste.some((q) => ac(U, q.kutu, kademe === 3 ? 4 : kademe === 2 ? 8 : 20))) return false;
    return true;
  };
  let oncekiCy = A.worldH / 2;
  for (let bolge = 1; bolge <= A.zoneCount; bolge++) {
    const z = d.zones[bolge - 1];
    const adet = ULKE_DONATI_BOLGE_ADET[0] + Math.floor(rnd(bolge, 1) * (ULKE_DONATI_BOLGE_ADET[1] - ULKE_DONATI_BOLGE_ADET[0] + 1));
    const bas0 = Math.floor(rnd(bolge, 2) * 3), { x0, x1, y0, y1 } = yolculukIcKutu(z);
    for (let q = 0; q < adet; q++) {
      let kondu = false;
      for (let tur = 0; tur < 3 && !kondu; tur++) { // sıradaki tür sığmazsa ötekiler denenir
        const idx = (bas0 + q + tur) % 3, b = boyut[idx];
        if (!b) continue;
        const sadece = (cx, cy, kademe) => {
          const U = ulkeDonatiKutu(b, veri[idx][1], cx, cy);
          if (!uygun(U, cx, cy, z, oncekiCy, kademe)) return false;
          const p = { kod, n: idx + 1, idx, tip: veri[idx][1], boy: veri[idx][2], x: cx, y: cy, w: b.gw, h: b.gh, bolge, kutu: U,
            eksN: veri[idx][3] || 0, eksSim: veri[idx][4] || 1, faz: rnd(bolge, 100 + q * 7 + idx), yon: rnd(bolge, 200 + q * 7 + idx) < 0.5 ? -1 : 1, hz: rnd(bolge, 300 + q * 7 + idx), b };
          liste.push(p); if (cizEkle) cizEkle(U, "donati", p);
          return true;
        };
        for (let deneme = 0; deneme < 150 && !kondu; deneme++) {
          const cx = x0 + b.gw / 2 + rnd(bolge, 400 + q * 977 + tur * 131 + deneme * 2) * Math.max(0, x1 - x0 - b.gw);
          const cy = y0 + b.gh / 2 + rnd(bolge, 401 + q * 977 + tur * 131 + deneme * 2) * Math.max(0, y1 - y0 - b.gh);
          kondu = sadece(cx, cy, 0);
        }
        // Yedek: seyrek ızgara taraması (belirlenimli sıra)
        const enKd = liste.filter((o) => o.bolge === bolge).length < 2 ? 3 : 2;
        for (let kd = 1; kd <= enKd && !kondu; kd++) for (let gy = y0 + 30; gy <= y1 - 30 && !kondu; gy += kd === 1 ? 44 : kd === 2 ? 26 : 20) for (let gx = x0 + 30; gx <= x1 - 30 && !kondu; gx += kd === 1 ? 44 : kd === 2 ? 26 : 20) kondu = sadece(gx, gy, kd);
      }
    }
    oncekiCy = z.gate.cy;
  }
  liste.sort((a, b) => (a.y + a.h / 2) - (b.y + b.h / 2));
  game._ulkeDonatilar = liste;
}

// LAV3b: 'yuk' donatıları: ateş (kıvılcım + ince duman) ya da buhar/duman (yumuşak puflar). Sınıflandırma ülke koduyla.
const ULKE_DONATI_ATES = { KE: 1, PK: 1, CA: 1, FR: 1, GH: 1, PL: 1 };
const ULKE_DONATI_PARCACIK_MAX = 40; // kare başına en çok çizilen parçacık (ekrandaki bütün donatılar toplamı)
// Ekranda n 'yuk' donatı varken donatı başına parçacık sayısı (saf): toplam her zaman ULKE_DONATI_PARCACIK_MAX'ı aşmaz.
function ulkeDonatiParcacikButcesi(n) {
  const kiv = n <= 4 ? 3 : n <= 8 ? 2 : 1, dum = n <= 8 ? 2 : 1;
  const topla = (kiv + dum) * n;
  if (n > 0 && topla > ULKE_DONATI_PARCACIK_MAX) { const k = Math.max(0, Math.floor(ULKE_DONATI_PARCACIK_MAX / n)); return { kivilcim: Math.min(kiv, Math.max(0, k - 1)), duman: Math.min(dum, k > 0 ? 1 : 0) }; }
  return { kivilcim: kiv, duman: dum };
}
// Havuzlu sprite'lar (bir kez kurulur; karede yeni nesne ya da gradyan yok)
let _udSpr;
function ulkeDonatiSprite() {
  if (_udSpr !== undefined) return _udSpr;
  _udSpr = null;
  try {
    const mk = (c0, c1, c2) => { const c = document.createElement("canvas"); c.width = c.height = 32; const x = c.getContext("2d"), g = x.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, c0); g.addColorStop(0.4, c1); g.addColorStop(1, c2); x.fillStyle = g; x.fillRect(0, 0, 32, 32); return c; };
    _udSpr = { kivilcim: mk("rgba(255,245,200,1)", "rgba(255,170,50,0.7)", "rgba(255,90,10,0)"), duman: mk("rgba(120,118,125,0.55)", "rgba(110,108,115,0.25)", "rgba(100,100,105,0)"), buhar: mk("rgba(255,255,255,0.7)", "rgba(240,244,250,0.32)", "rgba(235,240,248,0)") };
  } catch (e) { _udSpr = null; }
  return _udSpr;
}
function _udKarma(a, b) { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); }
// Parçacıklar: ox, oy (parçanın çıkış noktası, dünya), her biri (t + evre·T) / T içinde bir döngü; evre ve yön tohumlu
function ulkeDonatiParcacik(ctx, p, ox, oy, t, but) {
  const S = ulkeDonatiSprite();
  if (!S) return 0;
  const f = p.faz * 97.13, boy = p.h, ates = !!ULKE_DONATI_ATES[p.kod], e = ctx.globalAlpha;
  let say = 0;
  for (let j = 0; j < but.duman; j++) { // ince duman / buhar: yavaş, büyüyen, çok saydam
    const T = 2.6 + _udKarma(f, j + 5) * 1.4, v = (t + _udKarma(f, j + 9) * T) / T, u = v - Math.floor(v);
    const x = ox + Math.sin(u * 4 + f + j) * boy * 0.07 + (_udKarma(f, j + 2) - 0.5) * boy * 0.1 * u, y = oy - boy * (0.12 + 0.55 * u), r = boy * (0.09 + 0.16 * u);
    ctx.globalAlpha = e * Math.min(1, u * 5) * (1 - u) * (ates ? 0.35 : 0.5);
    ctx.drawImage(ates ? S.duman : S.buhar, x - r, y - r, r * 2, r * 2); say++;
  }
  if (ates && but.kivilcim > 0) {
    ctx.globalCompositeOperation = "lighter";
    for (let j = 0; j < but.kivilcim; j++) { // kıvılcım: kısa ömürlü, hızlı yükselir, yana savrulur
      const T = 0.8 + _udKarma(f, j + 21) * 0.9, v = (t + _udKarma(f, j + 25) * T) / T, u = v - Math.floor(v);
      const x = ox + (_udKarma(f, j + 31) - 0.5) * boy * 0.18 + Math.sin(u * 7 + j) * boy * 0.04 * u, y = oy - boy * (0.1 + 0.5 * Math.pow(u, 0.8)), r = Math.max(1.2, boy * 0.032) * (1 - 0.5 * u);
      ctx.globalAlpha = e * Math.min(1, u * 8) * (1 - u) * 0.9;
      ctx.drawImage(S.kivilcim, x - r * 1.6, y - r * 1.6, r * 3.2, r * 3.2); say++;
    }
    ctx.globalCompositeOperation = "source-over";
  }
  ctx.globalAlpha = e;
  return say;
}

// Dönen parçanın tur sayısı: yön donatıya özgü, sabit (tohumdan değil); makara sarıp geri salar, çark düzgün, yel esintiyle döner
function ulkeDonatiTur(p, t, az, kat) {
  const k = p.kod + "-" + p.n, f = p.faz;
  if (az) return f;
  if (ULKE_DONATI_VINC[k]) return f + 2.5 * ulkeDonatiGidis(t, f, 9 / kat + 2, 1.6);
  if (ULKE_DONATI_DUZGUN[k]) return f + (ULKE_DONATI_YON[k] || 1) * (0.09 + 0.05 * p.hz) * kat * (t + 0.3 * Math.sin(0.31 * t + f * 6));
  return f + (ULKE_DONATI_YON[k] || 1) * (0.1 + 0.12 * p.hz) * kat * (t + 2 * Math.sin(0.31 * t + f * 6));
}

// Hareket: zaman sn, p tohumlu parametreler. Sonuç ortak nesneye yazılır (kare başına nesne üretilmez).
const _udH = { x: 0, y: 0, a: 0, al: 1, ol: 1, k: 0 };
function ulkeDonatiHareket(p, t, az) {
  const h = _udH; h.x = 0; h.y = 0; h.a = 0; h.al = 1; h.ol = 1; h.k = 0;
  const f = p.faz, boy = p.h;
  // Rüzgâr: yavaş, her donatıda faz farkıyla esen ortak kuvvet
  const ruzgar = 0.75 + 0.25 * Math.sin(t * 0.31 + f * ULKE_DONATI_TAU);
  switch (p.tip) {
    case "eks": h.k = ulkeDonatiTur(p, t, az, ULKE_DONATI_EKS_HIZ); break; // tur sayısı (kesirli); kare seçimi ulkeDonatiCiz'de
    case "don": h.a = ULKE_DONATI_TAU * ulkeDonatiTur(p, t, az, 1); break;
    case "sal": if (!az) h.a = 0.15 * ruzgar * (0.7 * Math.sin(t * (1.5 + p.hz * 0.7) + f * ULKE_DONATI_TAU) + 0.3 * Math.sin(t * 3.4 + f * 3)); break;
    case "yal": if (!az) h.a = 0.075 * ruzgar * (0.7 * Math.sin(t * (1.1 + p.hz * 0.5) + f * ULKE_DONATI_TAU) + 0.3 * Math.sin(t * 2.6 + f * 3)); break;
    case "bob": if (!az) { h.y = Math.sin(t * 1.7 + f * 6.28) * boy * 0.03; h.a = 0.05 * Math.sin(t * 1.3 + f * 6.28 + 1); h.x = Math.sin(t * 0.7 + f * 5) * boy * 0.02; } break;
    case "yuk": { // LAV3b: yükselirken yana yalpalar (u ile büyür); ateşte ölçek ve alfa hafif titrer
      const u = az ? 0.45 : (t * 0.3 + f) % 1; h.y = -u * boy * 0.5; h.ol = 0.55 + 0.65 * u; h.al = Math.min(1, u * 9) * (1 - u) * 1.4; if (h.al > 0.85) h.al = 0.85;
      if (!az) {
        h.x = Math.sin(t * 1.3 + f * 6.28) * boy * 0.045 * u;
        if (ULKE_DONATI_ATES[p.kod]) { h.ol *= 1 + 0.05 * Math.sin(t * 11 + f * 30) + 0.03 * Math.sin(t * 17.3 + f * 11); h.al *= 0.9 + 0.1 * Math.sin(t * 13 + f * 21); }
      }
      break;
    }
    case "dus": { // DON6: ağızda büyür (u < 0.4), hızlanarak su yüzeyine düşer; yüzeyin altı çizilmez (ulkeDonatiCiz)
      const D = ULKE_DONATI_DAMLA[p.kod + "-" + p.n] || [0.75, 0.3, 0.8], u = az ? 0.4 : (t * D[2] + f) % 1, d = Math.max(0, (u - 0.4) / 0.6);
      h.ol = D[1] * (u < 0.4 ? 0.15 + 0.85 * _udYumusak(u / 0.4) : 1); h.y = d * d * Math.max(0, D[0] - (p.b ? p.b.ay : 0.5)) * boy; break;
    }
    case "kay": if (!az) h.x = Math.sin(t * 0.55 + f * 6.28) * p.w * 0.22; break;
  }
  return h;
}

// 'eks' donatının kare dizisi: bütün kareler yüklendiyse resim dizisi, değilse null (eski tek resim sabit çizilir). Hazır olunca p._kare'de tutulur.
function ulkeDonatiKareler(p) {
  if (p._kare) return p._kare;
  const n = p.eksN || 0;
  if (n < 2) return null;
  const d = [];
  for (let i = 0; i < n; i++) { const im = gorsel(ulkeDonatiAnahtar(p.kod, p.n, "parca-k" + i)); if (!im) return null; d.push(im); }
  return (p._kare = d);
}

function ulkeDonatiCiz(ctx, kip) {
  if (typeof yolculukAcik !== "function" || !yolculukAcik() || !game || !Array.isArray(game._ulkeDonatilar) || !game._ulkeDonatilar.length) return;
  const cam = game.camera || { x: 0, y: 0 }, W = game.W || 0, H = game.H || 0;
  const Z = window.ZEM3A;
  const az = typeof yolculukAzHareket === "function" ? yolculukAzHareket() : false;
  const t = performance.now() / 1000;
  const mt = ctx.getTransform ? ctx.getTransform() : null, olcek = mt ? Math.hypot(mt.a, mt.b) || 1 : 1;
  const L = game._ulkeDonatilar;
  let yukSay = 0; // ekrandaki 'yuk' donatı sayısı: parçacık bütçesi buna göre
  for (let i = 0; i < L.length; i++) { const p = L[i], K = p.kutu; if (p.tip === "yuk" && !(K.x + K.w < cam.x || K.x > cam.x + W || K.y + K.h < cam.y || K.y > cam.y + H)) yukSay++; }
  const but = ulkeDonatiParcacikButcesi(yukSay);
  for (let i = 0; i < L.length; i++) {
    const p = L[i], K = p.kutu;
    if (K.x + K.w < cam.x || K.x > cam.x + W || K.y + K.h < cam.y || K.y > cam.y + H) continue; // ekran dışı: çizilmez
    const b = p.b, bx = p.x - b.gw / 2, by = p.y - b.gh / 2;
    const on = Z ? Z.onKutu(bx, by, b.gw, b.gh, by + b.gh) : false;
    if (kip === "arka" && on) continue;
    if (kip === "on" && !on) continue;
    const gim = gorsel(ulkeDonatiAnahtar(p.kod, p.n, "govde")), pim = gim ? gorsel(ulkeDonatiAnahtar(p.kod, p.n, "parca")) : null;
    if (!gim || !pim) continue; // resim yoksa donatı yok (kod yedeği yok)
    if (!on) p._solma = 1;
    const eski = ctx.globalAlpha;
    if (on) { const a = Z.alfa(p, bx, by, b.gw, b.gh); if (a !== 1) ctx.globalAlpha = eski * a; }
    const ga = ctx.globalAlpha;
    let ga0 = ga;
    resmiKutuyaCizKucuk(ctx, gim, bx, by, b.gw, b.gh, olcek, true);
    const oz = ulkeDonatiOzel(p);
    if (oz && oz.oz) { ULKE_DONATI_OZCIZ[oz.oz](ctx, p, oz, pim, bx, by, b, t, az, olcek); ctx.globalAlpha = eski; continue; } // DON6
    const h = ulkeDonatiHareket(p, t, az), mf = (oz && oz.mf) || ULKE_DONATI_MAFSAL[p.tip], ax = oz && oz.bag ? oz.bag[0] : b.ax, ay = oz && oz.bag ? oz.bag[1] : b.ay;
    const pw = b.pw * h.ol, ph = b.ph * h.ol;
    ctx.save();
    ctx.translate(bx + ax * b.gw + h.x, by + ay * b.gh + h.y);
    if (p.tip === "yal") { ulkeDonatiEgilen(ctx, pim, b, olcek, h.a, ULKE_DONATI_GOVDE[p.kod + "-" + p.n] || 0); ctx.restore(); ctx.globalAlpha = eski; continue; }
    if (p.tip === "dus") { ulkeDonatiDamla(ctx, pim, b, olcek, pw, ph, Math.max(0, ((ULKE_DONATI_DAMLA[p.kod + "-" + p.n] || [0.75])[0] - ay) * b.gh - h.y)); ctx.restore(); ctx.globalAlpha = eski; continue; }
    if (h.a !== 0) ctx.rotate(h.a);
    if (h.al !== 1) ctx.globalAlpha = ga * h.al;
    let cim = pim, cim2 = null, a2 = 0;
    if (p.tip === "eks") { // zamandan kare; dizi tam yüklenmediyse eski tek resim SABİT (yanlış dönme yok)
      const kd = ulkeDonatiKareler(p);
      if (kd) { // LAV3b: iki bitişik kare alfa ile karışır (2–5 kare/sn kesik görünürdü); dizi döngüsel
        const tur = h.k * (p.eksSim || 1); let u = tur - Math.floor(tur); if (u >= 1) u = 0;
        const n = kd.length, pos = u * n, i0 = Math.floor(pos) % n, K = animKarisimUlke(pos - Math.floor(pos), az);
        cim = kd[i0]; if (K.a1 > 0.004) { cim2 = kd[(i0 + 1) % n]; a2 = K.a1; } ga0 = ga * K.a0;
      }
    }
    if (ga0 !== ga) ctx.globalAlpha = ga0;
    ulkeDonatiParcaCiz(ctx, cim, b, olcek, mf, pw, ph);
    if (cim2) { ctx.globalAlpha = ga * a2; ulkeDonatiParcaCiz(ctx, cim2, b, olcek, mf, pw, ph); }
    ctx.restore();
    ctx.globalAlpha = eski;
    if (p.tip === "yuk" && !az) { // faz kaydırmalı ikinci kopya (yarım döngü sonra) ve kodla ince parçacıklar
      const ox = bx + ax * b.gw + h.x, oy = by + ay * b.gh;
      const h2 = ulkeDonatiYukIkinci(p, t);
      ctx.save();
      ctx.translate(bx + ax * b.gw + h2.x, by + ay * b.gh + h2.y);
      ctx.globalAlpha = ga * h2.al * 0.6;
      ulkeDonatiParcaCiz(ctx, pim, b, olcek, mf, b.pw * h2.ol, b.ph * h2.ol);
      ctx.restore();
      ctx.globalAlpha = ga;
      ulkeDonatiParcacik(ctx, p, ox, oy, t, but);
      ctx.globalAlpha = eski;
    }
  }
}
// 'eks' karışımı (saf): f 0..1 kesir → taban kare alfa a0 (yarıdan sonra söner), sonraki kare a1 (yarıya dek belirir); az hareket: karışım yok
const _ukK = { a0: 1, a1: 0, w1: 0 };
function animKarisimUlke(f, az) {
  const s = az ? 0 : f * f * (3 - 2 * f);
  _ukK.w1 = s; _ukK.a0 = Math.min(1, 2 * (1 - s)); _ukK.a1 = Math.min(1, 2 * s);
  return _ukK;
}
function ulkeDonatiParcaCiz(ctx, cim, b, olcek, mf, pw, ph) {
  const e = gorselKucuk(cim, b.pw, b.ph, olcek); // önbellek her zaman taban boyda (yuk ölçeği karede değişir)
  if (e) ctx.drawImage(e.c, -mf[0] * pw, -mf[1] * ph, pw, ph); else ctx.drawImage(cim, -mf[0] * pw, -mf[1] * ph, pw, ph);
}
// Bitki rüzgârda: kök sabit, tepe yana kayar (bütün gövde dönmez); g > 0 ise gövdenin alt payı hiç kıpırdamaz
function ulkeDonatiEgilen(ctx, im, b, olcek, a, g) {
  const e = gorselKucuk(im, b.pw, b.ph, olcek), c = e ? e.c : im, iw = c.naturalWidth || c.width, ih = c.naturalHeight || c.height, w = b.pw, h = b.ph;
  if (g > 0) { const sy = Math.floor(ih * (1 - g)); ctx.drawImage(c, 0, sy, iw, ih - sy, -w / 2, -h * (1 - sy / ih), w, h * (1 - sy / ih)); ctx.translate(0, -h * (1 - sy / ih)); ctx.transform(1, 0, -a * 0.8, 1, 0, 0); ctx.drawImage(c, 0, 0, iw, Math.min(ih, sy + 1), -w / 2, -h * sy / ih, w, h * Math.min(ih, sy + 1) / ih); return; }
  ctx.transform(1, 0, -a, 1, 0, 0); ctx.drawImage(c, -w / 2, -h, w, h);
}
// Damla: su yüzeyinin (kalan px aşağıda) altında kalan bölümü çizilmez, suya girer gibi kaybolur
function ulkeDonatiDamla(ctx, im, b, olcek, w, h, kalan) {
  const o = Math.min(1, kalan / h); if (o <= 0.02) return;
  const e = gorselKucuk(im, b.pw, b.ph, olcek), c = e ? e.c : im, iw = c.naturalWidth || c.width, ih = c.naturalHeight || c.height;
  ctx.drawImage(c, 0, 0, iw, ih * o, -w / 2, 0, w, h * o);
}
// 'yuk' ikinci kopyası: ilk kopyanın yarım döngü gerisindeki evre (faz + 0.5), kendi yalpası; ortak nesne
const _udH2 = { x: 0, y: 0, ol: 1, al: 1 };
function ulkeDonatiYukIkinci(p, t) {
  const h = _udH2, f = p.faz + 0.5, boy = p.h, u = (t * 0.3 + f) % 1;
  h.y = -u * boy * 0.5; h.ol = 0.55 + 0.65 * u; h.al = Math.min(0.85, Math.min(1, u * 4) * (1 - u) * 1.4);
  h.x = Math.sin(t * 1.1 + f * 6.28 + 2) * boy * 0.05 * u;
  return h;
}
