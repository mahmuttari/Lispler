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
  // kinkin: hızlı koşucu erkek, enerji tabancası. Kendi Meshy "idle" klibi var; üstüne
  // tabancalı sağ kol dirsekten bükülü yukarı (namlu gökyüzüne, yüz hizasında), hafif öne eğik hazır duruş.
  kinkin: {
    klip: true,
    ek: {
      omuzSag: [-1.15, 0, 0.35],
      dirsekSag: [-1.55, 0, 0],
      elSag: [-0.25, 0, 0],
      omuzSol: [-0.35, 0, -0.25],
      dirsekSol: [-0.55, 0, 0],
      govde: [0.12, 0, 0],
      bas: [0.05, 0.15, 0],
    },
    don: 0,
    can: ["govde", "x", 0.03, 3.6],
  },

  // veryi: iri demirci torunu, dev çekiç. Çekiç omuzda (sağ kol öne-yukarı kalkık, dirsek çok bükülü,
  // çekiç başı omuz arkasında), sol el belde, bacaklar yana açık, gövde dik ve göğüs önde.
  veryi: {
    eklem: {
      omuzSag: [-1.9, 0, 0.15],
      dirsekSag: [-2.35, 0, 0],
      elSag: [-0.15, 0, 0],
      omuzSol: [-0.35, 0, -0.85],
      dirsekSol: [-1.55, 0, 0],
      elSol: [0, 0, 0],
      bacakSag: [0, 0, 0.28],
      bacakSol: [0, 0, -0.28],
      dizSag: [0.12, 0, 0],
      dizSol: [0.12, 0, 0],
      govde: [-0.08, 0, 0],
      bas: [-0.05, 0, 0],
    },
    don: 0,
    can: ["govde", "x", 0.025, 4.2],
  },

  // kornet: gizemli büyücü, kristal asa. Asa yere dik (sağ kol yana-aşağı, asa dikey),
  // sol kol yukarı açık (büyü yapar gibi, avuç havada), baş hafif yana.
  kornet: {
    eklem: {
      omuzSag: [-0.55, 0, 0.45],
      dirsekSag: [-0.5, 0, 0],
      omuzSol: [-2.6, 0, -0.55],
      dirsekSol: [-0.45, 0, 0],
      elSol: [-0.2, 0, 0],
      govde: [-0.06, 0, 0.06],
      bas: [-0.12, 0.2, 0.1],
    },
    don: 0.15,
    silah: { aci: 1.25, yan: -0.6 }, // asa yana-yukarı yaslı, kristal gökyüzüne
    can: ["omuzSol", "x", 0.04, 3.4],
  },

  // mark: kız hazine avcısı, arbalet. Arbalet omuza yaslı (sağ kol bükülü, silah yukarı-geriye),
  // sol el belde, ağırlık tek kalçada (gövde z ile hafif yana, bir bacak hafif öne), baş merakla yana eğik.
  mark: {
    eklem: {
      omuzSag: [-1.35, 0, 0.2],
      dirsekSag: [-2.05, 0, 0],
      elSag: [-0.3, 0, 0],
      omuzSol: [-2.25, 0, -0.55],
      dirsekSol: [-2.05, 0, 0],
      bacakSag: [-0.22, 0, 0.05],
      bacakSol: [0.1, 0, -0.05],
      dizSag: [0.15, 0, 0],
      govde: [0, 0, 0.1],
      bas: [-0.08, 0.4, 0.08],
    },
    don: -0.2,
    can: ["bas", "y", 0.05, 4.0],
  },

  // kent: kapüşonlu gölge lordu, hançer. Yan dönük (don ≈ 0.5), hafif çömelik (dizler bükülü,
  // gövde öne eğik), hançerli el aşağıda-önde, öbür kol göğsün önünde.
  kent: {
    eklem: {
      omuzSag: [-1.25, 0, -0.35],
      dirsekSag: [-1.85, 0, 0],
      omuzSol: [-1.25, 0, 0.35],
      dirsekSol: [-1.85, 0, 0],
      bacakSag: [-0.1, 0, 0.12],
      bacakSol: [0.1, 0, -0.12],
      govde: [-0.05, 0, 0],
      bas: [-0.1, -0.45, 0],
    },
    don: 0.65,
    silah: { aci: 1.2, yan: 0.4 }, // kollar kavuşuk, hançer omuz arkasında yukarı
    can: ["govde", "x", 0.02, 3.8],
  },

  // ponko: küçük kovboy şerif, tabanca. Düello duruşu: bacaklar açık, iki kol aşağıda ve hafif
  // yana açık (eller kılıf hizasında, dirsekler hafif bükülü), gövde dik, baş hafif öne.
  ponko: {
    eklem: {
      omuzSag: [-0.25, 0, 0.3],
      dirsekSag: [-0.55, 0, 0],
      omuzSol: [-2.35, 0, -0.5],
      dirsekSol: [-1.7, 0, 0],
      bacakSag: [-0.12, 0, 0.18],
      bacakSol: [0.05, 0, -0.15],
      dizSol: [0.12, 0, 0],
      govde: [0, 0, -0.08],
      bas: [0.12, -0.35, -0.08], // kovboy: baş yana, şapka selamı
    },
    don: 0,
    silah: { aci: -0.7, yan: 0.2 }, // tabanca aşağı-öne, kılıf hizasında
    can: ["bas", "x", 0.02, 4.5],
  },

  // gul: okçu prenses, yay. Dik ve zarif; yay SAĞ ELDE yanda aşağıda dik (silah açısı dikey),
  // sol el göğüste ya da hafif yana zarif, baş hafif kalkık, bir ayak hafif öne.
  gul: {
    eklem: {
      omuzSag: [-0.5, 0, 0.3],
      dirsekSag: [-0.45, 0, 0],
      omuzSol: [-0.25, 0, -0.75],
      dirsekSol: [-1.6, 0, 0],
      bacakSag: [-0.3, 0, 0.08],
      bacakSol: [0.08, 0, -0.04],
      dizSol: [0.12, 0, 0],
      govde: [-0.05, 0.1, 0],
      bas: [-0.15, 0.2, 0.15], // çene havada, başı yaya dönük
    },
    don: 0.1,
    silah: { aci: 0.2, yan: -1.1 }, // yay önünde çapraz, sol el belde, çene havada
    can: ["govde", "x", 0.02, 4.0],
  },

  // rani: minik şifacı kız, sapan. Sapan omuzda (sağ kol bükülü yukarı), sol kol havada selam
  // (yukarı kalkık, dirsek hafif bükülü), neşeli.
  rani: {
    eklem: {
      omuzSag: [-1.55, 0, 0.25],
      dirsekSag: [-2.15, 0, 0],
      elSag: [-0.2, 0, 0],
      omuzSol: [-0.35, 0, -2.45],
      dirsekSol: [-0.85, 0, 0],
      elSol: [-0.15, 0, 0],
      govde: [0, 0, -0.08],
      bas: [-0.05, -0.15, -0.12],
    },
    don: 0,
    can: ["dirsekSol", "x", 0.06, 3.2],
  },

  // beti: şeker perisi kız, lolipop. Lolipop havada (sağ kol yukarı dik), tek ayak hafif kalkık
  // (bir diz geriye bükülü), gövde hafif yana, sol kol yana açık.
  beti: {
    eklem: {
      omuzSag: [-2.85, 0, 0.15],
      dirsekSag: [-0.25, 0, 0],
      elSag: [0, 0, 0],
      omuzSol: [-0.35, 0, -1.15],
      dirsekSol: [-0.35, 0, 0],
      bacakSag: [0.15, 0, 0.05],
      bacakSol: [-0.35, 0, -0.05],
      dizSol: [1.15, 0, 0],
      govde: [0, 0, 0.1],
      bas: [0, 0, 0.15],
    },
    don: 0,
    can: ["govde", "z", 0.03, 3.5],
  },

  // fanatik: kung-fu ustası, nunçaku. Kung-fu nöbeti: bacaklar geniş açık, dizler bükülü
  // (alçak duruş), sol el önde açık avuç (sol kol öne yatay, dirsek hafif bükülü),
  // sağ kol bükülü belde (nunçaku arkada), gövde hafif yan (don ≈ 0.35).
  fanatik: {
    eklem: {
      omuzSag: [-0.35, 0, 0.55],
      dirsekSag: [-1.85, 0, 0],
      elSag: [0, 0, 0],
      omuzSol: [-1.55, 0, -0.15],
      dirsekSol: [-0.55, 0, 0],
      elSol: [-0.15, 0, 0],
      bacakSag: [-0.15, 0, 0.45],
      bacakSol: [0.15, 0, -0.45],
      dizSag: [0.65, 0, 0],
      dizSol: [0.65, 0, 0],
      govde: [0.1, 0, 0],
      bas: [0, -0.15, 0],
    },
    don: 0.35,
    can: ["govde", "x", 0.025, 3.6],
  },

  // silsen: bahar bekçisi kız, çiçekli bayrak asa. Bayrak asa yanda dik (sağ kol yana-aşağı,
  // asa dikey yere), sol el göğüste (sol kol bükülü, el göğüs önünde), sakin, baş hafif yana.
  silsen: {
    eklem: {
      omuzSag: [-0.2, 0, 0.42],
      dirsekSag: [-0.35, 0, 0],
      omuzSol: [-0.75, 0, -0.2],
      dirsekSol: [-1.95, 0, 0],
      bacakSol: [-0.15, 0, -0.05],
      dizSol: [0.2, 0, 0],
      govde: [0, 0, 0.04],
      bas: [0, 0.2, 0.14],
    },
    don: 0,
    silah: { aci: 1.5, yan: 0 }, // bayrak asa yanda dik
    can: ["govde", "x", 0.02, 4.4],
  },

  // sercin: rüzgâr kızı, kanat tüyleri. Kollar iki yana açık (kanat gibi, omuz z büyük),
  // hafif öne eğik, tek ayak hafif geride (uçacakmış gibi).
  sercin: {
    eklem: {
      omuzSag: [-0.15, 0, 1.35],
      dirsekSag: [-0.25, 0, 0],
      elSag: [0, 0, 0],
      omuzSol: [-0.15, 0, -1.35],
      dirsekSol: [-0.25, 0, 0],
      elSol: [0, 0, 0],
      bacakSag: [-0.15, 0, 0.1],
      bacakSol: [0.35, 0, -0.1],
      dizSol: [0.35, 0, 0],
      govde: [0.18, 0, 0],
      bas: [-0.1, 0, 0],
    },
    don: 0,
    can: ["omuzSag", "z", 0.05, 3.0],
  },
};

export const POZ_SIRA = Object.keys(POZ_TABLO);

// Karakterin "can" sinüs katkısını döndürür: { eklem, eksen, deger }.
// deger = genlik * sin(2*PI*simdiMs/1000/periyot + faz); faz = karakterin POZ_TABLO'daki sırası * 0.9.
// azHareket doğruysa deger 0 (hareket azaltma tercihi).
export function pozCanlilik(charKey, simdiMs, azHareket) {
  const p = POZ_TABLO[charKey];
  if (!p || !p.can) return null;
  const [eklem, eksen, genlik, periyot] = p.can;
  const faz = POZ_SIRA.indexOf(charKey) * 0.9;
  const deger = azHareket ? 0 : genlik * Math.sin(2 * Math.PI * simdiMs / 1000 / periyot + faz);
  return { eklem, eksen, deger };
}
