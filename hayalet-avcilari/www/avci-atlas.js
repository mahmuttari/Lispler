// Hayalet Avcıları ATL1 (7 Aralık 2026, kullanıcı: "doğrudan WebGL ve atlasa başla"): avcı duruş atlası okuyucusu.
// Atlası derleme aracı üretir (araclar/avci_atlas.mjs): gorsel/atlas/avci-atlas.js (dizin, window.AVCI_ATLAS), m-<model>.js (model tabloları),
// m-<model>-g<N>.webp (gövde sayfaları), m-<model>-s-<silah>-<N>.webp (silah sayfaları). Bu modülü uc-avci.js YALNIZ bayrak açıkken yükler
// (URL ?atlas=1 ya da localStorage hayaletAvcilariAtlas === "1"; ?atlas=0 ezer; varsayılan KAPALI): bayrak kapalıyken ne dizin ne sayfa indirilir.
// Her şey tembel: dizin ilk çağrıda, bir modelin tablosu ve sayfaları ilk istendiğinde (menüdeki seçili avcı, bot ya da oyunda çizilen avcı).
// Bir duruş iki katmandır: gövde (silahsız) ve silah (gövde arkasında kalan pikseller boş); oyun ikisini aynı çizim noktasına üst üste basar
// (drawImage(sayfa, sx, sy, sw, sh, dx, dy, dw, dh): 2D tuvalde ve ileride WebGL dokusu olarak aynı dikdörtgenler).
// Sıra numaraları (araclar/avci_atlas.mjs ile aynı):
//   taban   d*24 + nisan*12 + (yürüme: kare 0..7 | bekleme: 8 + kare 0..3)           [gövde V0 ve silah tablosu]
//   özel    384 + özelSıra*128 + d*8 + kare (nişansız)                                [V0 ve silah tablosu]
//   ateş    silah tablosu: 384 + özelSay*128 + d*2 + kare; gövde: sınıf tablosu sh[c][d*2+kare]
//   yakın   (veryi, kent imza silahı) nişanlı duruşlar: yb[d*12 + (yürüme kare | 8 + bekleme kare)], ateş ys[d*2+kare]
// Gövde satırı: [sayfa, x, y, w, h, ox, oy, ayakX*16, zemin*16, izH*16, tabanSag.x*16, tabanSag.y*16, tabanSol.x*16, tabanSol.y*16]
// Silah satırı: [sayfa, x, y, w, h, ox, oy, namluX*16, namluY*16, ölçekÇarpanı*4096] (w = 0: bu karede silah görünmüyor). ox, oy: 160 px'lik kare tuvalinde kırpma konumu.
// ölçekÇarpanı: canlı yolun kare ölçeği silahı da içeren sınır kutusundan türer; gövde katmanı silahsız ölçüldüğü için bu çarpanla canlı ölçeğe getirilir.
const KLASOR = "./gorsel/atlas/";
const GOVDE_K = 14, SILAH_K = 10;
const REF_S = 0.7;            // pişirme anındaki avcı boyutu (size/100); uc-avci oyunCiz'de oran = sRef / REF_S
const GLB_BOY = 1.05;         // uc-avci.js AVCI_GLB_BOY
export const YOK = 0, BEKLE = 1;

function base64Int16(b64) {
  const s = atob(b64), u = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
  return new Int16Array(u.buffer);
}

export function atlasKur(secenek = {}) {
  const degisti = secenek.degisti || (() => {});
  let dizin = null, dizinDurum = 0; // 0 yok, 1 yükleniyor, 2 hazır, 3 hata
  const modeller = new Map();   // model → { durum: 1|2|3, veri, g: {a, sh, yb, ys, y}, k: {silah: {a, y}} }
  const sayfalar = new Map();   // dosya → { durum, bmp }
  const kumeler = new Map();    // "model|silah" → { durum: 0|1|2, m, gSayfa: [], sSayfa: [], silah: Int16Array }
  const sayac = { bekleyen: 0, indirilen: 0, indirilenBayt: 0, bitmapBayt: 0, modelIndirilen: 0 };
  const gunSinifOnb = new Map();
  // Dizin ya da bir küme değişince: bekleyen kümelerin adımı (dizin gelince) başlar, ardından dışarıdaki dinleyici çağrılır
  const sar = () => { if (dizinDurum === 2) for (const k of kumeler.values()) if (k.durum === BEKLE && k.adim && !k.basladi) { k.basladi = true; k.adim(); } };
  const bildir = () => { sar(); degisti(); };

  window.AVCI_ATLAS_M = (ad, veri) => {
    const m = modeller.get(ad); if (!m) return;
    m.veri = veri;
    const g = veri.g;
    m.g = { a: base64Int16(g.a), sh: {}, yb: g.yb ? base64Int16(g.yb) : null, ys: g.ys ? base64Int16(g.ys) : null, y: g.y };
    for (const c of Object.keys(g.sh || {})) m.g.sh[c] = base64Int16(g.sh[c]);
    m.k = {};
    for (const s of Object.keys(veri.k || {})) m.k[s] = { a: base64Int16(veri.k[s].a), y: veri.k[s].y };
    m.ozel = veri.ozel || [];
    m.yakin = !!veri.yakin;
  };

  function betikYukle(yol, tamam, hata) {
    sayac.bekleyen++;
    const e = document.createElement("script");
    e.async = true; e.src = yol;
    e.onload = () => { sayac.bekleyen--; tamam(); };
    e.onerror = () => { sayac.bekleyen--; hata(); };
    document.head.appendChild(e);
  }

  function dizinYukle() {
    if (dizinDurum) return;
    dizinDurum = 1;
    betikYukle(KLASOR + "avci-atlas.js", () => {
      dizin = window.AVCI_ATLAS || null;
      dizinDurum = dizin && dizin.m && dizin.s === 2 ? 2 : 3; // şema uyuşmazsa atlas kullanılmaz (canlı pişirme)
      bildir();
    }, () => { dizinDurum = 3; bildir(); });
  }

  function sayfaYukle(dosya) {
    let s = sayfalar.get(dosya);
    if (s) return s.p;
    s = { durum: 1, bmp: null };
    sayac.bekleyen++;
    s.p = fetch(KLASOR + dosya).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.blob(); }).then(async (b) => {
      sayac.indirilen++; sayac.indirilenBayt += b.size;
      if (typeof createImageBitmap === "function") s.bmp = await createImageBitmap(b);
      else s.bmp = await new Promise((coz, red) => { const im = new Image(); im.onload = () => coz(im); im.onerror = red; im.src = URL.createObjectURL(b); });
      sayac.bitmapBayt += (s.bmp.width || 0) * (s.bmp.height || 0) * 4;
      s.durum = 2;
    }).catch(() => { s.durum = 3; }).finally(() => { sayac.bekleyen--; });
    sayfalar.set(dosya, s);
    return s.p;
  }

  function modelYukle(ad) {
    let m = modeller.get(ad);
    if (m) return m.p;
    m = { durum: 1, veri: null, p: null };
    modeller.set(ad, m);
    const h = dizin && dizin.m[ad] ? dizin.m[ad].h : "";
    m.p = new Promise((coz) => {
      betikYukle(KLASOR + "m-" + ad + ".js?h=" + h, () => { m.durum = m.veri ? 2 : 3; sayac.modelIndirilen++; coz(); }, () => { m.durum = 3; coz(); });
    });
    return m.p;
  }

  // (model, silah) kümesini hazırlar: dizin → model tablosu → gövde ve silah sayfaları. Durum: YOK, BEKLE, 2 (var).
  function kumeAl(ad, silah) {
    const anahtar = ad + "|" + silah;
    let k = kumeler.get(anahtar);
    if (k) return k;
    k = { durum: BEKLE };
    kumeler.set(anahtar, k);
    const bitir = (d) => { k.durum = d; bildir(); };
    const adim = () => {
      if (dizinDurum === 3) return bitir(YOK);
      if (dizinDurum !== 2) return; // dizin yüklenince yeniden çağrılır
      const e = dizin.m[ad];
      if (!e || !e.silah || e.silah.indexOf(silah) < 0) return bitir(YOK);
      modelYukle(ad).then(() => {
        const m = modeller.get(ad);
        if (!m || m.durum !== 2 || !m.k[silah]) return bitir(YOK);
        const dosyalar = [...m.g.y, ...m.k[silah].y];
        return Promise.all(dosyalar.map(sayfaYukle)).then(() => {
          if (dosyalar.some((f) => sayfalar.get(f).durum !== 2)) return bitir(YOK);
          k.m = m; k.silahTablo = m.k[silah].a;
          k.gSayfa = m.g.y.map((f) => sayfalar.get(f).bmp);
          k.sSayfa = m.k[silah].y.map((f) => sayfalar.get(f).bmp);
          bitir(2);
        });
      });
    };
    k.adim = adim;
    dizinYukle();
    if (dizinDurum === 2) { k.basladi = true; adim(); }
    else if (dizinDurum === 3) bitir(YOK);
    return k;
  }

  const sinifAl = (silah) => {
    let c = gunSinifOnb.get(silah);
    if (c === undefined) {
      const g = typeof tepmeGucu === "function" ? tepmeGucu(silah) : 0.25;
      const sinif = (dizin && dizin.sinif) || [[9, 0.25]];
      c = sinif.findIndex((x) => g <= x[0]); if (c < 0) c = sinif.length - 1;
      gunSinifOnb.set(silah, c);
    }
    return c;
  };

  // Bir duruşun gövde satırı ve silah satırı. Döner: kayıt | YOK | BEKLE. kkBoy: o anki kutu boyu (kk.alt - kk.ust), sRef: avcı boyutu/100.
  function bak(ad, silah, dir, poz, nisan, kare, kkBoy, sRef) {
    const k = kumeAl(ad, silah);
    if (k.durum !== 2) return k.durum;
    const m = k.m;
    let T, gi, si;
    const ozelAd = poz.indexOf("ozel:") === 0 ? poz.slice(5) : null;
    if (poz === "shoot") {
      if (m.yakin && silah === "") { T = m.g.ys; gi = dir * 2 + kare; }
      else { T = m.g.sh[sinifAl(silah)]; gi = dir * 2 + kare; }
      si = 384 + m.ozel.length * 128 + dir * 2 + kare;
    } else if (ozelAd) {
      const oi = m.ozel.indexOf(ozelAd);
      if (oi < 0) return YOK;
      T = m.g.a; gi = 384 + oi * 128 + dir * 8 + kare; si = gi; nisan = false; // özel duruşlar nişansız pişirilir
    } else {
      if (poz !== "walk" && poz !== "idle") return YOK; // koşu vb. atlasta yok: canlı pişirme
      const j = poz === "walk" ? kare : 8 + kare;
      if (m.yakin && silah === "" && nisan) { T = m.g.yb; gi = dir * 12 + j; }
      else { T = m.g.a; gi = dir * 24 + (nisan ? 12 : 0) + j; }
      si = dir * 24 + (nisan ? 12 : 0) + j;
    }
    if (!T) return YOK;
    const o = gi * GOVDE_K;
    if (!(o + GOVDE_K <= T.length) || !T[o + 3]) return YOK;
    const sy = T[o];
    const izH = T[o + 9] / 16;
    const s = {
      atlas: true, dir, poz, nisan: !!nisan, kare, boyut: 160, silah,
      gBmp: k.gSayfa[sy], gx: T[o + 1], gy: T[o + 2], gw: T[o + 3], gh: T[o + 4], gox: T[o + 5], goy: T[o + 6],
      ayakX: T[o + 7] / 16, altPx: T[o + 8] / 16, izH,
      tabanSag: { x: T[o + 10] / 16, y: T[o + 11] / 16 }, tabanSol: { x: T[o + 12] / 16, y: T[o + 13] / 16 },
      refS: REF_S, kkBoy, olcek: (kkBoy * REF_S * 1.06 * 0.92 * GLB_BOY) / izH,
      ox: 0, oy: 0, namluX0: 0, namluY0: 0, sBmp: null, sx: 0, sy: 0, sw: 0, sh: 0, sox: 0, soy: 0,
    };
    const q = si * SILAH_K, S = k.silahTablo;
    if (q + SILAH_K <= S.length) {
      s.namluX0 = S[q + 7] / 16; s.namluY0 = S[q + 8] / 16; // 160 px'lik kare tuvalinde (ox = oy = 0)
      s.olcek *= (S[q + 9] || 4096) / 4096; // canlı yolun silahlı ölçeği
      if (S[q + 3]) { s.sBmp = k.sSayfa[S[q]]; s.sx = S[q + 1]; s.sy = S[q + 2]; s.sw = S[q + 3]; s.sh = S[q + 4]; s.sox = S[q + 5]; s.soy = S[q + 6]; }
    }
    return s;
  }
  // Yürüme karesinin gövde ölçüleri (adım bilgisi için; silahtan bağımsız): { ayakX, altPx, izH, sag: {x, y}, sol: {x, y} } | YOK | BEKLE
  function yurume(ad, silah, dir, nisan, kare) {
    const k = kumeAl(ad, silah);
    if (k.durum !== 2) return k.durum;
    const T = k.m.g.a, o = (dir * 24 + (nisan ? 12 : 0) + kare) * GOVDE_K;
    if (!T[o + 3]) return YOK;
    return { ayakX: T[o + 7] / 16, altPx: T[o + 8] / 16, izH: T[o + 9] / 16, sag: { x: T[o + 10] / 16, y: T[o + 11] / 16 }, sol: { x: T[o + 12] / 16, y: T[o + 13] / 16 } };
  }
  // Kümenin durumu (çizmeden): YOK | BEKLE | 2
  function durum(ad, silah) { return kumeAl(ad, silah).durum; }

  return {
    bak, yurume, durum,
    bekleyen: () => sayac.bekleyen,
    sayac: () => ({ ...sayac, dizin: dizinDurum, model: modeller.size, kume: kumeler.size }),
    modeller: () => (dizin ? Object.keys(dizin.m) : []),
    dizin: () => dizin,
  };
}
