// Hayalet Avcıları: Dünya Turu ülke botlarının tablosu (saf veri; aksesuarları uc-ulke-aksesuar.js kurar).
// UBT1 (5 Aralık 2026, kullanıcı kararı): 51 ülke botu Meshy kredisi harcanmadan yapılır. Gövde, bot'un TEK Meshy modelidir
// (www/model/avci-bot.glb); her ülke kendi aksesuarını ve tonunu modelin kafa/gövde kemiğine bağlı küçük 3B parçalar olarak alır.
// Tek kaynak: gorsel/ULKEKARAKTER-SARTNAME.md "Ülke tablosu" (51 ülke). Her ülke = ton + 1-3 aksesuar öğesi.
// Kural: bayrak, yazı, dinî simge, silah yok; yalnız giyim, dokuma, bitki ve zanaat öğeleri. Renkler doğadan ve zanaattan gelir.
// Aksesuar ailesi (f): baş ailesi kafa kemiğine, gövde ailesi gövde kemiğine bağlanır (yürürken ve nişan alırken modelle birlikte oynar).
// Ton (ton): kulaklık kapakları, omuzluklar ve bel kuşağı bu renkte boyanır (ülkeyi uzaktan ayırt eden ana renk).
//   baş:   bere, kep, genis (geniş kenarlı şapka), koni (sivri şapka/kapüşon), tac (çiçek/yaprak tacı), sargi (baş bağı),
//          bant (alın bandı), cicek (tepede/yanda çiçek)
//   gövde: atki, yaka (boncuk/nakış yaka), kusak (kuşak/şerit), sal (omuz şalı/pelerin), aski (omuz askısı)
// Çiçek konumu (x, y, z): baş çiçeğinde kafa kutusunun tepe ortasına, gövde çiçeğinde (govde: true) gövde kemiğine göredir.
export const ULKE_BOT_AILELERI = ["bere", "kep", "genis", "koni", "tac", "sargi", "bant", "cicek", "atki", "yaka", "kusak", "sal", "aski"];

// Kısa renk adları (ülke tablosunda tekrar eden)
const K = "#d8332f", Y = "#4f9a45", A = "#e6b422", B = "#f4efe0", S = "#1f1f24";

export const ULKE_BOT = {
  TR: { ton: "#2aa6b8", ogeler: [{ f: "cicek", tur: "lale", r: "#e0243a", yaprak: Y, x: 0, y: 13 }, { f: "kusak", r: K, c2: A, dugum: true }] },
  UA: { ton: "#f3e3b8", ogeler: [{ f: "tac", cicek: ["#ffffff", "#e03b3b"], yaprak: Y, kurdele: ["#e8788a", "#f2862a"] }, { f: "kusak", r: S, c2: "#d12e2e" }] },
  PL: { ton: "#6fb4ea", ogeler: [{ f: "kep", r: "#d9334a", bant: B, cicekler: ["#f5a623", "#ee5fa0", "#3cb371"], kurdele: ["#3cb371", "#f2862a", "#ee5fa0"] }, { f: "aski", r: "#ee5fa0" }] },
  DE: { ton: "#d9c7a0", ogeler: [{ f: "kep", r: "#4a7a3a", bant: "#8a5a2b", ust: 0.72, tuy: "#c9a36a" }, { f: "aski", r: "#7a4a22", toka: A }] },
  GB: { ton: "#6b8f3a", ogeler: [{ f: "bere", r: "#b8312f", ponpon: B }, { f: "atki", r: "#2f7a3a", cizgi: ["#c8312f"] }] },
  FR: { ton: "#9b7fd0", ogeler: [{ f: "bere", r: "#9e2a3a", yan: true }, { f: "cicek", tur: "lavanta", r: "#8a5ad0", yaprak: Y, x: -11, y: 10 }] },
  IT: { ton: "#2a9d95", ogeler: [{ f: "koni", r: "#8a3fb0", kenar: 3, yaricap: 17, yuk: 15, bant: A, egim: 0.2, kivrim: A }, { f: "kusak", r: A, c2: "#8a3fb0" }] },
  ES: { ton: "#e5574d", ogeler: [{ f: "cicek", tur: "karanfil", r: "#d8202f", yaprak: "#f5ecdc", x: -11, y: 10 }, { f: "yaka", renkler: ["#f5ecdc", "#e5574d"], n: 18, yaricap: 1.9 }] },
  MA: { ton: "#1f4fa8", ogeler: [{ f: "koni", r: "#2a54b0", yaricap: 16, yuk: 17, fayans: ["#e8782a", B, "#1f4fa8"] }, { f: "yaka", renkler: ["#e8782a", B, "#2a54b0"], sekil: "kutu", n: 14 }] },
  DZ: { ton: "#c9b38a", ogeler: [{ f: "kep", r: "#7a1f3a", bant: A, ust: 0.85, yuk: 8 }] },
  CI: { ton: "#f28a1e", ogeler: [{ f: "sargi", r: "#f2862a", bag: "#2b9a8a", dugum: "kelebek" }] },
  GH: { ton: "#f2b91c", ogeler: [{ f: "atki", r: A, cizgi: ["#8a1f2d", S], uc: "kuyruk" }] },
  NG: { ton: "#2bb3a6", ogeler: [{ f: "kep", r: "#ee6b5a", bant: "#f7a08e", yuk: 7, ust: 0.95 }, { f: "yaka", renkler: ["#1fb5a8", "#ffffff"], n: 16 }] },
  CD: { ton: "#8a5a36", ogeler: [{ f: "kep", r: "#8a5a36", desen: ["#f2e6c8"], ust: 0.9, yuk: 9 }] },
  AO: { ton: "#1f9aa6", ogeler: [{ f: "sargi", r: "#d93a2e", bag: "#f2c12a", dugum: "kelebek" }] },
  ZA: { ton: "#2455d6", ogeler: [{ f: "yaka", renkler: ["#2455d6", "#f2c12a", "#e5574d", "#2ea66a", "#ffffff"], sekil: "kutu", n: 16, yaricap: 2.6, genis: 1.15 }] },
  MZ: { ton: "#2e9e6a", ogeler: [{ f: "sargi", r: "#2fa8b0", bag: "#f28a2a", dugum: "kelebek" }] },
  MG: { ton: "#b5543a", ogeler: [{ f: "genis", r: "#d9b66a", ser: "#a8421f", kenar: 25, yuk: 7 }, { f: "sal", r: "#b5543a", c2: "#e9c27a" }] },
  TZ: { ton: "#7d4fc4", ogeler: [{ f: "sargi", r: "#7d4fc4", bag: "#f2c12a", dugum: "kelebek" }] },
  UG: { ton: "#e98aa8", ogeler: [{ f: "sal", r: "#f4c7d4", c2: "#e98aa8" }, { f: "kusak", r: "#f6efe0", c2: "#e98aa8" }] },
  KE: { ton: "#c8372d", ogeler: [{ f: "bant", renkler: ["#d8332f", "#2457c8", "#f2c12a"] }, { f: "yaka", renkler: ["#d8332f", "#2457c8", "#f2c12a", "#ffffff"], n: 18 }] },
  ET: { ton: "#6f4a30", ogeler: [{ f: "sal", r: "#f6f0e2", c2: "#2e8b4a", c3: A }] },
  SD: { ton: "#e8dcbf", ogeler: [{ f: "sal", r: "#f1ead8", c2: "#c9b38a" }, { f: "cicek", tur: "disk", r: "#c9a45a", govde: true, x: -9, y: 9, z: 10.6 }] },
  EG: { ton: "#27b3b0", ogeler: [{ f: "sargi", r: "#2a6ab8", bag: A, dugum: "yok", seritli: true }, { f: "cicek", tur: "lotus", r: "#f2a3c4", yaprak: Y, x: 0, y: -2, z: 13, onde: true }] },
  YE: { ton: "#b9803f", ogeler: [{ f: "kep", r: "#7a4a22", yuk: 7, ust: 0.92 }, { f: "kusak", r: "#c98a3a", c2: S, toka: A }] },
  SA: { ton: "#d4ab55", ogeler: [{ f: "genis", r: "#d9b878", ser: "#8a6a2a", kenar: 22, yuk: 6 }, { f: "kusak", r: "#b3202f", c2: S, c3: B, toka: A }] },
  PS: { ton: "#6f8a3a", ogeler: [{ f: "tac", cicek: ["#3d4a22"], yaprak: "#6f8a3a", yaprak2: "#8aa84a" }, { f: "yaka", renkler: ["#d8442a", "#f28a2a"], sekil: "kutu", n: 16 }] },
  IQ: { ton: "#c9a040", ogeler: [{ f: "genis", r: "#c9a85a", ser: "#8a6a2a", kenar: 24, yuk: 8 }, { f: "atki", r: "#2f6aa8", cizgi: [B] }] },
  IR: { ton: "#1ab3c0", ogeler: [{ f: "kep", r: "#1ab3c0", desen: ["#f2c12a", "#c8312f"], ust: 0.9, yuk: 8 }] },
  UZ: { ton: "#2a8ae0", ogeler: [{ f: "kep", r: "#1f5fb0", bant: B, desen: ["#e5574d", "#f2c12a"], kare: true, yuk: 9 }, { f: "sal", r: "#3a7fd8", c2: "#e5574d" }] },
  AF: { ton: "#b3202f", ogeler: [{ f: "kep", r: "#a31a2a", desen: ["#e4e6ee"], ust: 0.88, yuk: 8 }, { f: "yaka", renkler: ["#c8202a", "#e4e6ee"], n: 18, yaricap: 1.7 }] },
  PK: { ton: "#f2c12a", ogeler: [{ f: "sal", r: "#1f3a8a", c2: "#c8202a" }, { f: "cicek", tur: "cicek", r: "#e5574d", govde: true, x: -9, y: 9, z: 10.6 }] },
  IN: { ton: "#ef6fa0", ogeler: [{ f: "sargi", r: "#ef6fa0", bag: A, dugum: "yok", uc: true }] },
  BD: { ton: "#2f9aa0", ogeler: [{ f: "atki", r: "#3a7fc0", cizgi: [B, "#2f9aa0"] }, { f: "cicek", tur: "nilufer", r: "#f2a3c4", yaprak: Y, govde: true, x: 9, y: 9, z: 10.6 }] },
  MM: { ton: "#a653b8", ogeler: [{ f: "sargi", r: "#8a3fb8", bag: A, dugum: "kelebek" }] },
  TH: { ton: "#f58a1f", ogeler: [{ f: "cicek", tur: "orkide", r: "#c24fb0", yaprak: Y, x: 11, y: 10 }, { f: "kusak", r: "#f58a1f", c2: A, dugum: true }] },
  MY: { ton: "#1d9a9a", ogeler: [{ f: "sargi", r: "#c8202a", bag: A, dugum: "yan" }] },
  ID: { ton: "#4fa84a", ogeler: [{ f: "kep", r: "#6a4a2a", desen: ["#f2e6c8"], ust: 0.9, yuk: 8 }] },
  PH: { ton: "#8cc9ea", ogeler: [{ f: "koni", r: "#d9c08a", yaricap: 30, yuk: 10, bant: "#8a6a2a" }] },
  VN: { ton: "#f0c230", ogeler: [{ f: "koni", r: "#e8d49a", yaricap: 25, yuk: 15, bant: "#c8202a" }] },
  CN: { ton: "#c8202a", ogeler: [{ f: "kusak", r: "#c8202a", c2: A, dugum: true, uzun: true }] },
  KR: { ton: "#f2a3c4", ogeler: [{ f: "atki", r: "#f2a3c4", cizgi: ["#8ec5f0", "#f6e07a", "#9ee0b0"] }, { f: "bant", renkler: ["#f2a3c4"], kuyruk: ["#8ec5f0", "#f2a3c4"] }] },
  JP: { ton: "#f7a6c3", ogeler: [{ f: "atki", r: "#2a3a6a", cizgi: ["#f2a3c4"] }, { f: "cicek", tur: "cicek", r: "#f9b6cf", x: 11, y: 10 }] },
  RU: { ton: "#9ec9ee", ogeler: [{ f: "kep", r: "#2a9a8a", bant: A, desen: [B], yuk: 7, ust: 0.95, tepe: true }, { f: "atki", r: "#2f6ab8", cizgi: ["#f4f4f8"] }] },
  CA: { ton: "#e8c8a8", ogeler: [{ f: "kep", r: "#8a5a3a", kurk: "#f4ead8", kulak: true, yuk: 8 }, { f: "atki", r: "#c8202a", cizgi: [S] }] },
  US: { ton: "#e8892e", ogeler: [{ f: "genis", r: "#b88a4a", ser: "#6a3f1a", kenar: 25, yuk: 11, kivrik: true }, { f: "atki", r: K, uc: "ucgen", nokta: B }] },
  MX: { ton: "#d6338f", ogeler: [{ f: "genis", r: "#e8c46a", ser: "#d6338f", kenar: 31, yuk: 11, ust: 0.55, kagit: ["#d6338f", "#1fb5a8", "#f2c12a", "#ee5fa0"] }] },
  CO: { ton: "#1fa86a", ogeler: [{ f: "genis", r: "#efe4c8", ser: S, kenar: 22, yuk: 8, desen: [S] }] },
  PE: { ton: "#d9692e", ogeler: [{ f: "bere", r: "#c8312f", kulak: true, desen: ["#f2c12a", S], ponpon: "#f2c12a" }] },
  BR: { ton: "#2f9a4a", ogeler: [{ f: "tac", cicek: ["#f2c12a", "#e5574d", "#f2862a"], yaprak: "#2f9a4a", tuy: ["#e5574d", "#f2c12a", "#2e8bd8"], kurdele: ["#f2c12a", "#e5574d"] }] },
  AR: { ton: "#b8732e", ogeler: [{ f: "bere", r: "#6a4a2a", yassi: true }, { f: "atki", r: "#c8873a", uc: "ucgen" }] },
};

// 1 tabanlı sıra numarası: 3D önbellek anahtarında kostüm numarası olarak kullanılır (0 = ülkesiz genel bot)
export const ULKE_BOT_KODLARI = Object.keys(ULKE_BOT);
export function ulkeBotNo(kod) {
  const i = ULKE_BOT_KODLARI.indexOf(String(kod || "").toUpperCase());
  return i < 0 ? 0 : i + 1;
}
export function ulkeBotKodu(no) { return ULKE_BOT_KODLARI[no - 1] || null; }
