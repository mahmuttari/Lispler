// POZ1: Karakterler menüsündeki 12 avcı kartı için KENDİNE HAS duruş pozları.
// Saf veri + saf işlevler; uc-avci.js içe aktarır, node sınaması da okur.
// Eksen sözleşmesi (Claude GLB'den doğruladı): bütün eklemlerin dinlenme açısı 0,
// kollar ve bacaklar dinlenmede düz aşağı sarkar, karakter +Z'ye bakar,
// omuzSag/bacakSag +X tarafında, omuzSol/bacakSol -X tarafında; Euler sırası XYZ.
//   omuz*.rotation.x < 0: kol öne kalkar (-PI/2 = öne yatay, -PI ≈ yukarı dik)
//   omuzSag.rotation.z > 0 / omuzSol.rotation.z < 0: kol yana açılır
//   dirsek*.rotation.x < 0: ön kol öne bükülür (-1,5 ≈ dik açı)
//   bacak*.rotation.x < 0: bacak öne; bacakSag.z > 0 / bacakSol.z < 0: bacak yana açılır
//   diz*.rotation.x > 0: diz geriye bükülür (doğal)
//   govde.rotation.x > 0: öne eğilir; govde.rotation.y: belden dönüş; govde.rotation.z: yana eğilme
//   bas.rotation.y: başı çevirir; bas.rotation.x > 0: başı öne eğer; bas.rotation.z: yana yatırır
//   kalca.rotation.y tüm gövdeyi döndürür; kok.rotation.y = d.aci (bakış) + don
// Eklem adları yalnız AVCI_EKLEM içinden (kok hariç; kok yalnız "don" ile).
// Yazılmayan eklem 0'dır. Açılar |x|,|y|,|z| ≤ 2.9.

export const POZ_TABLO = {
  // kinkin: hızlı koşucu erkek, enerji tabancası. Kendi Meshy "idle" klibi var; üstüne tabanca yukarı,
  // omuz hizasında hazır duruş, sol el kalça yanında serbest.
  kinkin: {
    klip: true,
    ek: {
      omuzSag: [-1.35, 0.3, 0.39],
      dirsekSag: [-1.58, 0, 0],
      elSag: [-0.13, 0, -0.07],
      omuzSol: [0.08, 0, -0.24],
      dirsekSol: [-0.33, 0, 0],
      govde: [0.1, 0, 0],
      bas: [0.05, 0.15, 0],
    },
    don: 0,
    ortakHaric: ["nefes", "nefesBas", "agirlik", "agirlikBas", "silahKolu"],
    jest: { kanallar: [["elSag", "x", 0.06]], ic: 1.6, D: 2.4, P: 9 },
    model: true, // POZ4: kartta pozlu Meshy modeli (avci-<kostüm anahtarı>-poz.glb), yoksa iskelet pozu
  },

  // veryi: iri demirci torunu, dev çekiç. Çekiç omuz üstünde geri-yukarı (yazılmış tutuş), sol el belde,
  // bacaklar yana açık, gövde dik.
  veryi: {
    eklem: {
      omuzSag: [-1.63, 0.34, 0.13],
      dirsekSag: [-2.2, 0, 0],
      elSag: [-0.15, 0, 0],
      omuzSol: [0.6, 0.73, 0],
      dirsekSol: [-1.56, 0, 0],
      bacakSag: [0, 0, 0.28],
      bacakSol: [0, 0, -0.28],
      dizSag: [0.12, 0, 0],
      dizSol: [0.12, 0, 0],
      govde: [-0.08, 0, 0],
      bas: [-0.05, 0, 0],
    },
    don: 0,
    model: true, // POZ3: kartta pozlu Meshy modeli (avci-<kostüm anahtarı>-poz.glb), yoksa iskelet pozu
    jest: { kanallar: [["omuzSag", "x", 0.04]], ic: 2.0, D: 2.0, P: 10 },
  },

  // kornet: gizemli büyücü, kristal asa. Asa dik (kristal yukarıda), sağ el göğüs–omuz arasında dışta;
  // sol avuç göğüs hizasında önde açık (büyü çevirme jesti).
  kornet: {
    eklem: {
      omuzSag: [-2.14, 0.72, 0.3],
      dirsekSag: [-0.65, 0, 0],
      omuzSol: [-0.68, 0, 0.3],
      dirsekSol: [-0.3, 0, 0],
      elSol: [-0.2, 0, 0],
      govde: [-0.06, 0, 0.06],
      bas: [-0.12, 0.2, 0.1],
      elSag: [-0.22, 0, -0.35],
    },
    don: 0,
    jest: { kanallar: [["elSol", "z", 0.10], ["dirsekSol", "x", 0.04]], ic: 1.8, D: 3.0, P: 8 },
    model: true, // POZ4: kartta pozlu Meshy modeli (avci-<kostüm anahtarı>-poz.glb), yoksa iskelet pozu
  },

  // mark (Marli): arbalet iki elle göğüs önünde çapraz yukarı-sola; sol el silahın üstünde,
  // baş hafif yana.
  mark: {
    eklem: {
      omuzSag: [-0.97, -0.79, -0.64],
      dirsekSag: [-1.33, 0, 0],
      omuzSol: [-1.93, -0.07, 0.07],
      dirsekSol: [-0.02, 0, 0],
      bacakSag: [-0.22, 0, 0.05],
      bacakSol: [0.1, 0, -0.05],
      dizSag: [0.15, 0, 0],
      govde: [0, 0, 0.08],
      bas: [-0.08, 0.3, 0.08],
      elSag: [-0.33, 0, 0.02],
      elSol: [0, 0, 0],
    },
    don: 0,
    model: true, // POZ3: kartta pozlu Meshy modeli (avci-<kostüm anahtarı>-poz.glb), yoksa iskelet pozu
    jest: { kanallar: [["bas", "z", 0.06]], ic: 3.0, D: 3.0, P: 9 },
  },

  // kent (Kenit): pelerinli gizemli, hançer. Hançer kalça yanında aşağı-dışa, sol el göğüste (pelerin),
  // hafif yan dönük, baş öne eğik yana bakar.
  kent: {
    eklem: {
      omuzSag: [0.39, -0.54, 0.65],
      dirsekSag: [-0.26, 0, 0],
      omuzSol: [-0.01, 0.8, 0.94],
      dirsekSol: [-1.98, 0, 0],
      bacakSag: [-0.2, 0, 0.12],
      bacakSol: [0.1, 0, -0.12],
      dizSag: [0.3, 0, 0],
      dizSol: [0.25, 0, 0],
      govde: [0.08, 0, 0],
      bas: [0.12, -0.3, 0],
      elSag: [-0.27, 0, 0],
    },
    don: 0.3,
    ortakHaric: ["bakinma"], // jesti zaten yavaş yan bakış; ortak bakınmayla toplanınca baş 0,10 sınırını aşar
    model: true, // POZ3: kartta pozlu Meshy modeli (avci-<kostüm anahtarı>-poz.glb), yoksa iskelet pozu
    jest: { kanallar: [["bas", "y", 0.08]], ic: 6.0, D: 3.0, P: 11, yarim: true },
  },

  // ponko: küçük kovboy şerif, tabanca. Şapka selamı (sol el şapka kenarında), tabanca kalça yanında
  // aşağı-öne, baş yana.
  ponko: {
    eklem: {
      omuzSag: [0.01, 0.06, 0.17],
      dirsekSag: [-0.06, 0, 0],
      omuzSol: [-2.57, 0.58, -0.5],
      dirsekSol: [-0.27, 0, 0],
      bacakSag: [-0.12, 0, 0.18],
      bacakSol: [0.05, 0, -0.15],
      dizSol: [0.12, 0, 0],
      govde: [0, 0, -0.08],
      bas: [0.12, -0.3, -0.08],
      elSag: [-0.35, 0, 0.09],
    },
    don: 0,
    jest: { kanallar: [["bas", "x", 0.05], ["dirsekSol", "x", 0.04]], ic: 4.8, D: 2.4, P: 9, yarim: true },
    model: true, // POZ4: kartta pozlu Meshy modeli (avci-<kostüm anahtarı>-poz.glb), yoksa iskelet pozu
  },

  // gul (Güllu): yay sağ yumrukta dik, yumruk yayın tam ortasında; ön kol bel hizasında yana-öne uzanır. Yay kendi
  // sap ekseni çevresinde yarım tur döner (silah: [0, 0, 3.14]) → kiriş dışa bakar, yay gövdeye değmez, iki kolu ve
  // kirişi kameradan görünür. Sol el belde, çene havada.
  gul: {
    eklem: {
      omuzSag: [-0.2, 0.93, 0.2],
      dirsekSag: [-1.38, 0, 0],
      omuzSol: [0.6, 0.71, 0],
      dirsekSol: [-1.47, 0, 0],
      bacakSag: [-0.3, 0, 0.08],
      bacakSol: [0.08, 0, -0.04],
      dizSol: [0.12, 0, 0],
      govde: [-0.05, 0.1, 0],
      bas: [-0.15, 0.2, 0.15],
      elSag: [-0.04, 0, 0.12],
    },
    don: 0,
    silah: [0, 0, 3.14], // yayın yumruktaki yerel dönüşü (yerel z = yayın sap ekseni)
    // POZ2: kartta pozlu Meshy modeli (www/model/avci-<kostüm anahtarı>-poz.glb); gelene kadar yukarıdaki iskelet pozu yedek
    model: true,
    jest: { kanallar: [["govde", "y", 0.03]], ic: 4.0, D: 4.0, P: 10 },
  },

  // rani: sapan yukarı-dışa (omuz hizasında dışta), sol elle baş yanında selam / el sallama.
  rani: {
    eklem: {
      omuzSag: [-1.06, 0.28, 0.85],
      dirsekSag: [-1.5, 0, 0],
      omuzSol: [-0.6, 0, -1.15],
      dirsekSol: [-1.5, 0, 0],
      govde: [0, 0, -0.08],
      bas: [-0.05, -0.15, -0.12],
      elSag: [0.08, 0, 0.35],
    },
    don: 0,
    model: true, // POZ3: kartta pozlu Meshy modeli (avci-<kostüm anahtarı>-poz.glb), yoksa iskelet pozu
    jest: { kanallar: [["elSol", "z", 0.15], ["dirsekSol", "x", 0.08]], ic: 1.2, D: 3.6, P: 8 },
  },

  // beti: lolipop havada (baş üstü hizasında sağda), sol kol yanda serbest, arka ayak parmak ucunda.
  beti: {
    eklem: {
      omuzSag: [-2.57, 0.43, 0.3],
      dirsekSag: [-0.52, 0, 0],
      omuzSol: [0.46, 0, -0.86],
      dirsekSol: [-0.56, 0, 0],
      bacakSag: [0.15, 0, 0.05],
      bacakSol: [-0.35, 0, -0.05],
      dizSol: [0.8, 0, 0],
      govde: [0, 0, 0.1],
      bas: [0, 0, 0.15],
      elSag: [-0.01, 0, -0.01],
    },
    don: 0,
    ortakHaric: ["agirlik", "agirlikBas"],
    jest: { kanallar: [["elSag", "z", 0.10], ["dizSol", "x", 0.05]], ic: 1.5, D: 3.0, P: 8 },
    model: true, // POZ4: kartta pozlu Meshy modeli (avci-<kostüm anahtarı>-poz.glb), yoksa iskelet pozu
  },

  // fanatik: kung-fu duruşu; silah yukarı-dışa, sol avuç göğüs hizasında önde açık, dizler hafif bükük,
  // hafif yan dönük.
  fanatik: {
    eklem: {
      omuzSag: [-0.6, 0.53, -0.05],
      dirsekSag: [-1.77, 0, 0],
      omuzSol: [-1.31, -0.8, 0.49],
      dirsekSol: [-0.15, 0, 0],
      elSol: [-0.15, 0, 0],
      bacakSag: [-0.15, 0, 0.35],
      bacakSol: [0.15, 0, -0.35],
      dizSag: [0.45, 0, 0],
      dizSol: [0.45, 0, 0],
      govde: [0.1, 0, 0],
      bas: [0, -0.15, 0],
      elSag: [-0.23, 0, -0.05],
    },
    don: 0.3,
    ortakHaric: ["agirlik", "agirlikBas"],
    jest: { kanallar: [["dirsekSol", "x", 0.05], ["govde", "y", 0.03]], ic: 2.8, D: null, P: null },
    model: true, // POZ4: kartta pozlu Meshy modeli (avci-<kostüm anahtarı>-poz.glb), yoksa iskelet pozu
  },

  // silsen: bayrak asa dışa eğik dik (sağ el göğüs hizasında dışta), sol el göğüste.
  silsen: {
    eklem: {
      omuzSag: [-1.26, 0.8, 0.87],
      dirsekSag: [-1.45, 0, 0],
      omuzSol: [0.3, 0.8, 0.6],
      dirsekSol: [-2.05, 0, 0],
      bacakSol: [-0.15, 0, -0.05],
      dizSol: [0.2, 0, 0],
      govde: [0, 0, 0.04],
      bas: [0, 0.2, 0.14],
      elSag: [-0.23, 0, -0.03],
    },
    don: 0,
    model: true, // POZ3: kartta pozlu Meshy modeli (avci-<kostüm anahtarı>-poz.glb), yoksa iskelet pozu
    jest: { kanallar: [["elSag", "z", 0.05]], ic: 3.0, D: null, P: null },
  },

  // sercin: kollar kanat gibi yana açık, değnek sağda yana uzanır.
  sercin: {
    eklem: {
      omuzSag: [0.25, 0, 0.85],
      dirsekSag: [-0.49, 0, 0],
      omuzSol: [0.1, 0, -0.85],
      dirsekSol: [0, 0, 0],
      bacakSag: [-0.15, 0, 0.1],
      bacakSol: [0.35, 0, -0.1],
      dizSol: [0.35, 0, 0],
      govde: [0.12, 0, 0],
      bas: [-0.1, 0, 0],
      elSag: [0.22, 0, 0.29],
    },
    don: 0,
    model: true, // POZ3: kartta pozlu Meshy modeli (avci-<kostüm anahtarı>-poz.glb), yoksa iskelet pozu
    jest: { kanallar: [["omuzSag", "z", 0.05], ["omuzSol", "z", -0.05]], ic: 1.4, D: 2.8, P: 7 },
  },
};

export const POZ_SIRA = Object.keys(POZ_TABLO);

// Ortak boşta kanalları: her karakterde (ortakHaric ile çıkarılmadıkça) uygulanır.
// periyot "nefes" ise karakterin nefes periyodu (3.4 + sıra mod 6 × 0.2) kullanılır.
export const ORTAK_KANAL = [
  { ad: "nefes", eklem: "govde", eksen: "x", genlik: 0.020, periyot: "nefes", fazEk: 0 },
  { ad: "nefesBas", eklem: "bas", eksen: "x", genlik: -0.010, periyot: "nefes", fazEk: 0 },
  { ad: "agirlik", eklem: "govde", eksen: "z", genlik: 0.015, periyot: 7.0, fazEk: 1.3 },
  { ad: "agirlikBas", eklem: "bas", eksen: "z", genlik: -0.009, periyot: 7.0, fazEk: 1.3 },
  { ad: "bakinma", eklem: "bas", eksen: "y", genlik: 0.05, periyot: 9.0, fazEk: 2.1, ikinci: { genlik: 0.015, carpan: 2 } },
  { ad: "silahKolu", eklem: "dirsekSag", eksen: "x", genlik: 0.015, periyot: "nefes", fazEk: -0.6 },
];

// Karakterin nefes periyodu: 3.4 + (sıra mod 6) × 0.2.
function nefesPeriyot(charKey) {
  return 3.4 + (POZ_SIRA.indexOf(charKey) % 6) * 0.2;
}

// Karakterin "canlılık" katkılarını döndürür: [{ eklem, eksen, deger }, ...].
// Ortak kanallar + jest; aynı eklem+eksen çiftleri toplanır. azHareket doğruysa [].
// Saf işlev: rastgelelik ve saat okuması yok.
export function pozCanlilik(charKey, simdiMs, azHareket) {
  if (azHareket) return [];
  const p = POZ_TABLO[charKey];
  if (!p) return [];
  const t = simdiMs / 1000;
  const faz = POZ_SIRA.indexOf(charKey) * 0.9;
  const haric = new Set(p.ortakHaric || []);
  const toplam = new Map(); // "eklem.eksen" → deger
  const ekle = (eklem, eksen, deger) => {
    const k = eklem + "." + eksen;
    toplam.set(k, (toplam.get(k) || 0) + deger);
  };
  // Ortak kanallar
  for (const c of ORTAK_KANAL) {
    if (haric.has(c.ad)) continue;
    const periyot = c.periyot === "nefes" ? nefesPeriyot(charKey) : c.periyot;
    const aci = 2 * Math.PI * t / periyot + faz + c.fazEk;
    let deger = c.genlik * Math.sin(aci);
    if (c.ikinci) deger += c.ikinci.genlik * Math.sin(c.ikinci.carpan * aci);
    ekle(c.eklem, c.eksen, deger);
  }
  // Jest
  const j = p.jest;
  if (j) {
    if (j.D === null || j.P === null) {
      // Sürekli jest
      for (const [eklem, eksen, genlik] of j.kanallar) {
        ekle(eklem, eksen, genlik * Math.sin(2 * Math.PI * t / j.ic + faz));
      }
    } else {
      // Pencereli jest
      const u = (((t + faz) % j.P) + j.P) % j.P;
      if (u < j.D) {
        const zarf = Math.sin(Math.PI * u / j.D) ** 2;
        const S = j.yarim ? Math.sin(Math.PI * u / j.ic) : Math.sin(2 * Math.PI * u / j.ic);
        for (const [eklem, eksen, genlik] of j.kanallar) {
          ekle(eklem, eksen, genlik * zarf * S);
        }
      }
    }
  }
  const sonuc = [];
  for (const [k, deger] of toplam) {
    const [eklem, eksen] = k.split(".");
    sonuc.push({ eklem, eksen, deger });
  }
  return sonuc;
}

// Sınama için: her "eklem.eksen" kanalının olası en büyük |toplam| değeri (genliklerin mutlak toplamı).
export function pozKanalSinir(charKey) {
  const p = POZ_TABLO[charKey];
  if (!p) return {};
  const haric = new Set(p.ortakHaric || []);
  const sinir = {};
  const ekle = (eklem, eksen, genlik) => {
    const k = eklem + "." + eksen;
    sinir[k] = (sinir[k] || 0) + Math.abs(genlik);
  };
  for (const c of ORTAK_KANAL) {
    if (haric.has(c.ad)) continue;
    let g = Math.abs(c.genlik);
    if (c.ikinci) g += Math.abs(c.ikinci.genlik);
    ekle(c.eklem, c.eksen, g);
  }
  const j = p.jest;
  if (j) for (const [eklem, eksen, genlik] of j.kanallar) ekle(eklem, eksen, genlik);
  return sinir;
}

// ===== BKL1: beklerken doğal hareketler =====
// Kullanıcı (26 Aralık 2026): "Beklerken doğal hareketler yapsınlar, eğilsin kalksın, ayakkabısını düzeltsin, bir şeyler etsin."
// Her hareket anahtar karelerden oluşur: [saniye, { eklem: [x, y, z] }]. Karede yazılmayan eklem avcının kendi duruş pozundadır;
// ilk ve son kare boştur, hareket pozdan çıkıp poza döner. "cok" (0..1) çömelme: ayaklar düz basar, diz ve kalça ondan hesaplanır.
const _BAGCIK = (t, k) => [t, { cok: 1.12, govde: [0.5, -0.14, -0.06], bas: [0.12 + 0.05 * k, -0.15, 0], omuzSol: [-1.0 + 0.1 * k, 0, 0.12 - 0.1 * k], dirsekSol: [-0.2 - 0.25 * k, 0, 0], omuzSag: [-0.35, 0, 0.2], dirsekSag: [-1.35, 0, 0] }];
const _BAKIN = (t, y) => [t, { bas: [-0.02, y, 0], govde: [0.06, y * 0.45, 0], omuzSol: [-2.0, 0, -0.55], dirsekSol: [-1.5, 0, 0] }];
const _KASI = (t, k) => [t, { bas: [0.12, 0.12, 0.14], govde: [0.03, 0, 0.05], omuzSol: [-2.55, 0, -0.52 + 0.08 * k], dirsekSol: [-1.1 - 0.35 * k, 0, 0] }];
const _TEMPO = (t, k) => [t, { bacakSol: [-0.3, 0, -0.1], dizSol: [0.12, 0, 0], bilekSol: [0.12 - 0.42 * k, 0, 0], omuzSol: [0.55, 0.7, -0.1], dirsekSol: [-1.5, 0, 0], bas: [0.02, 0.28, 0.1], govde: [0, 0.08, 0.05] }];
const _SILAH = (t, y) => [t, { omuzSag: [-1.15, 0.25, 0.1], dirsekSag: [-0.85, 0, 0], elSag: [0, 0, y], omuzSol: [-1.05, 0, 0.45], dirsekSol: [-0.95, 0, 0], bas: [0.24, -0.2, 0], govde: [0.1, -0.1, 0] }];
export const BEKLEME = {
  bagcik: { sure: 5.0, kareler: [[0, {}], _BAGCIK(0.9, 0), _BAGCIK(1.3, 1), _BAGCIK(1.65, 0), _BAGCIK(2.0, 1), _BAGCIK(2.35, 0), _BAGCIK(2.7, 1), _BAGCIK(3.1, 0), _BAGCIK(3.7, 0.2), [5.0, {}]] },
  egil: { sure: 4.0, kareler: [[0, {}],
    [0.8, { cok: 1, govde: [0.42, 0, 0], bas: [-0.2, 0, 0], omuzSol: [-1.35, 0, 0], dirsekSol: [-0.15, 0, 0] }],
    [1.5, { cok: 0.12, govde: [0.02, 0, 0], bas: [0, 0, 0], omuzSol: [-0.1, 0, -0.15], dirsekSol: [-0.25, 0, 0] }],
    [2.3, { cok: 1, govde: [0.42, 0, 0], bas: [-0.2, 0, 0], omuzSol: [-1.35, 0, 0], dirsekSol: [-0.15, 0, 0] }],
    [3.1, { cok: 0.08, govde: [-0.05, 0, 0], bas: [-0.05, 0, 0], omuzSol: [-0.05, 0, -0.2], dirsekSol: [-0.2, 0, 0] }], [4.0, {}]] },
  esne: { sure: 4.2, kareler: [[0, {}],
    [0.9, { govde: [-0.2, 0, 0], bas: [-0.28, 0, 0], omuzSol: [-2.95, 0, -0.1], dirsekSol: [-0.2, 0, 0] }],
    [1.6, { govde: [-0.14, 0, 0.26], bas: [-0.2, 0, 0.12], omuzSol: [-2.95, 0, 0.12], dirsekSol: [-0.35, 0, 0] }],
    [2.4, { govde: [-0.14, 0, -0.2], bas: [-0.2, 0, -0.1], omuzSol: [-2.95, 0, -0.2], dirsekSol: [-0.1, 0, 0] }],
    [3.2, { govde: [0.12, 0, 0], bas: [0.12, 0, 0], omuzSol: [-0.5, 0, -0.5], dirsekSol: [-0.4, 0, 0] }], [4.2, {}]] },
  bakin: { sure: 4.4, kareler: [[0, {}], _BAKIN(0.8, 0.55), _BAKIN(1.7, 0.62), _BAKIN(2.5, -0.5), _BAKIN(3.5, -0.58), [4.4, {}]] },
  kasi: { sure: 3.2, kareler: [[0, {}], _KASI(0.7, 0), _KASI(0.95, 1), _KASI(1.2, 0), _KASI(1.45, 1), _KASI(1.7, 0), _KASI(1.95, 1), _KASI(2.3, 0), [3.2, {}]] },
  tempo: { sure: 3.6, kareler: [[0, {}], _TEMPO(0.6, 0), _TEMPO(0.85, 1), _TEMPO(1.1, 0), _TEMPO(1.35, 1), _TEMPO(1.6, 0), _TEMPO(1.85, 1), _TEMPO(2.1, 0), _TEMPO(2.35, 1), _TEMPO(2.7, 0), [3.6, {}]] },
  silah: { sure: 3.8, kareler: [[0, {}], _SILAH(0.8, 0), _SILAH(1.5, 0.45), _SILAH(2.3, -0.35), _SILAH(2.9, 0), [3.8, {}]] },
};
export const BEKLEME_SIRA = ["bagcik", "bakin", "egil", "kasi", "esne", "tempo", "silah"];
export const BEKLEME_ILK = 4.2, BEKLEME_ARA = 7.4; // sn: durduktan sonra ilk hareket; iki hareketin başlangıç aralığı
// Durma süresine göre oynayan hareket: { ad, t } ya da null. Saf işlev; tohum (durma anı) sıranın başını değiştirir, art arda aynı hareket gelmez.
export function beklemeSec(charKey, durmaSn, tohum) {
  const u = durmaSn - BEKLEME_ILK;
  if (!(u >= 0)) return null;
  const n = Math.floor(u / BEKLEME_ARA), t = u - n * BEKLEME_ARA;
  const bas = Math.abs(Math.floor(tohum || 0)) + Math.max(0, POZ_SIRA.indexOf(charKey));
  const ad = BEKLEME_SIRA[(bas + n * 3) % BEKLEME_SIRA.length]; // 3 adım 7 hareketin hepsini dolaşır
  return t < BEKLEME[ad].sure ? { ad, t } : null;
}
