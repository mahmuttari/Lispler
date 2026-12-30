// HRK1 (29 Aralık 2026, Mahmut: "karakterlerin yürüyüşleri, hareketleri, bütün bu aksiyonları daha güzel, daha akıcı, daha detaylı olsun").
// Hareket canlılığı: avcının çizimine binen yaylı (sönümlü) ağırlık hissi. Yalnız görüntüdür; konum, hız, hasar, atış anı ve çarpışma
// değişmez. İki katman:
//   1) Bu dosya: çizim dönüşümü (ayak çizgisi çevresinde eğilme ve ez-uzat). Pişmiş karelerle çizilen avcılarda da (telefon, çevrimiçi,
//      bot) çalışır; yeni resim ya da 3B çizim istemez, kare başına birkaç çarpımdır.
//   2) uc-avci.js hrkIskelet: canlı çizilen iskelette (masaüstü, bekleme hareketi) baş ve gövdenin gecikmeli izlemesi.
// Hareketler: kalkışta öne uzanma, duruşta çöküp toparlanma, gidiş yönüne yatma ve yön değişince geriden gelme, atışta ayak sabitken
// geriye sallanıp toparlanma, vuruş yiyince büzülüp savrulma. Dururken bütün değerler sıfırdır: çizim eskisiyle birebir aynıdır.
// Örnek aşaması: yalnız HRK.acik'taki avcılar. localStorage "hayaletAvcilariHrk": "0" hepsinde kapalı, "1" hepsinde açık.
const HRK = {
  acik: null, // null: bütün avcılar (kullanıcı, 29 Ara 2026: "Tamam, harika olmuş. Bu şekilde 3 boyutlu canlı yapalım."); nesne verilirse yalnız içindekiler
  yay: 260, sonum: 18,       // yay sertliği ve sönümü (sönüm oranı ~0,56: bir kez taşar, sonra oturur)
  hizRef: 180 * (typeof Cekirdek === "object" ? Cekirdek.sabitler.hizOran : 1), // tam yatma için yatay hız (px/sn); HIZ1: yürüme hızıyla ölçeklenir
  yat: 0.1,                  // gidiş yönüne en çok yatma (rad)
  kalkis: 2.2, durus: 3.0,   // kalkışta uzama, duruşta çökme itkisi
  durusEgim: 4.5,            // duruşta gövdenin gidiş yönünün tersine yaylanması
  atisEgim: 3.0, atisEz: 1.4, // atışta nişanın tersine sallanma ve çökme itkisi
  darbeEz: 3.4, darbeEgim: 2.8,
  egimSinir: 0.16, ezAlt: -0.16, ezUst: 0.14,
};
const _hrkDurum = new Map();
let _hrkBayrak = null;
function hrkBayrakOku() {
  try { _hrkBayrak = localStorage.getItem("hayaletAvcilariHrk"); } catch (_) { _hrkBayrak = null; }
  return _hrkBayrak;
}
hrkBayrakOku();
function hrkAcikMi(charKey) {
  if (_hrkBayrak === "0") return false;
  if (typeof animAzHareket === "function" && animAzHareket()) return false; // az hareket tercihi
  return _hrkBayrak === "1" || !HRK.acik || !!HRK.acik[charKey];
}
function hrkYeni(x, y, simdi) {
  return { x, y, t: simdi, vx: 0, egim: 0, egimV: 0, ez: 0, ezV: 0, yuru: false, rec: 0, cik: null };
}
// Vuruş yeme: yon = itilme yönünün yatay payı (-1 sola, 1 sağa; bilinmiyorsa 0)
function hrkDarbe(kimlik, yon) {
  const d = _hrkDurum.get(kimlik);
  if (!d) return;
  d.ezV -= HRK.darbeEz;
  d.egimV += HRK.darbeEgim * Math.max(-1, Math.min(1, yon || 0));
}
// Kare başına bir kez adımlar; dönüş { egim, sx, sy } ya da null (dönüşüm gerekmez). aci: nişan açısı (atan2(dx, dy)) ya da null.
function hrkAl(kimlik, charKey, x, y, yuruyor, shootRecoil, aci, simdi) {
  if (!hrkAcikMi(charKey)) { if (_hrkDurum.size) _hrkDurum.delete(kimlik); return null; }
  let d = _hrkDurum.get(kimlik);
  if (!d) { d = hrkYeni(x, y, simdi); _hrkDurum.set(kimlik, d); }
  const dt = (simdi - d.t) / 1000;
  if (dt <= 0) return d.cik; // aynı karede ikinci çizim
  d.t = simdi;
  const ilerleme = Math.hypot(x - d.x, y - d.y);
  if (dt > 0.25 || ilerleme > 60) { // uzun ara ya da ışınlanma: sıfırdan
    const yeni = hrkYeni(x, y, simdi); yeni.yuru = !!yuruyor; yeni.rec = shootRecoil || 0;
    _hrkDurum.set(kimlik, yeni);
    return null;
  }
  const h = Math.min(0.05, dt);
  d.vx += ((x - d.x) / dt - d.vx) * (1 - Math.exp(-14 * h));
  d.x = x; d.y = y;
  if (!!yuruyor !== d.yuru) {
    d.ezV += yuruyor ? HRK.kalkis : -HRK.durus;
    if (!yuruyor) d.egimV -= HRK.durusEgim * Math.max(-1, Math.min(1, d.vx / HRK.hizRef));
    d.yuru = !!yuruyor;
  }
  const rec = Math.max(0, Math.min(1, shootRecoil || 0));
  if (rec > d.rec + 0.3) { // atış anı
    const a = Number.isFinite(aci) ? aci : 0;
    d.egimV -= HRK.atisEgim * Math.sin(a);
    d.ezV -= HRK.atisEz * (0.4 + 0.6 * Math.abs(Math.cos(a)));
  }
  d.rec = rec;
  const hedef = HRK.yat * Math.max(-1, Math.min(1, d.vx / HRK.hizRef));
  const adim = h / 2;
  for (let i = 0; i < 2; i++) {
    d.egimV += (-HRK.yay * (d.egim - hedef) - HRK.sonum * d.egimV) * adim; d.egim += d.egimV * adim;
    d.ezV += (-HRK.yay * d.ez - HRK.sonum * d.ezV) * adim; d.ez += d.ezV * adim;
  }
  if (d.egim > HRK.egimSinir) { d.egim = HRK.egimSinir; d.egimV = Math.min(0, d.egimV); }
  if (d.egim < -HRK.egimSinir) { d.egim = -HRK.egimSinir; d.egimV = Math.max(0, d.egimV); }
  if (d.ez > HRK.ezUst) { d.ez = HRK.ezUst; d.ezV = Math.min(0, d.ezV); }
  if (d.ez < HRK.ezAlt) { d.ez = HRK.ezAlt; d.ezV = Math.max(0, d.ezV); }
  if (Math.abs(d.egim) < 0.002 && Math.abs(d.ez) < 0.002 && Math.abs(d.egimV) < 0.02 && Math.abs(d.ezV) < 0.02 && Math.abs(hedef) < 0.002) {
    d.egim = d.ez = d.egimV = d.ezV = 0; d.cik = null;
    return null;
  }
  d.cik = d.cik || { egim: 0, sx: 1, sy: 1 };
  d.cik.egim = d.egim; d.cik.sy = 1 + d.ez; d.cik.sx = 1 - d.ez * 0.55;
  return d.cik;
}
// Dönüşümü ayak çizgisi (yerel ayakYerel) çevresinde uygular: ayak yerinden oynamaz
function hrkUygula(ctx, c, ayakYerel) {
  if (!c) return;
  ctx.translate(0, ayakYerel); ctx.rotate(c.egim); ctx.scale(c.sx, c.sy); ctx.translate(0, -ayakYerel);
}
function hrkSifirla() { _hrkDurum.clear(); }
if (typeof window !== "undefined") Object.assign(window, { HRK, hrkAl, hrkUygula, hrkDarbe, hrkAcikMi, hrkSifirla, hrkBayrakOku });
if (typeof module !== "undefined" && module.exports) module.exports = { HRK, hrkAl, hrkUygula, hrkDarbe, hrkAcikMi, hrkSifirla, hrkBayrakOku };
