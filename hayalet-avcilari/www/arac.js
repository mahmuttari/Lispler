// Hayalet Avcıları ARC1: tank (araç). Bazı bölümlerde (~4'te 1) oyuncunun yakınında bir tank durur; oyuncu biner, sürer, topla savaşır.
// Dayanım bitince tank görkemli biçimde infilak eder (içindeyse bir kalp eksilir). Yalnız tek kişilik/botlu (çevrimdışı) oyunda çıkar:
// çevrimiçi eşitleme (host/istemci olayları) tank için genişletilmedi; böylece eski istemcilerle olay uyumu korunur.
//
// Kancalar (game.js): update() → aracGuncelle; oyuncu hareketi sıfırlama (game._aracIci); damagePlayer() → aracHasarYut; bölüm kurulumu
// → aracKur; render() → aracZeminCiz (yer katmanı: palet izi, yanık leke, şok halkası), aracCiz (gövde), aracUstCiz (duman, ateş, enkaz, HUD çubuğu).
// 3D çizim arac-3d.js (Blender modeli www/model/arac-tank.glb); WebGL/GLB yoksa kodla çizilen 2D yedek.
// Rastgelelik yalnız tohumdan (aracHash / aracRng); Math.random yok.

const ARAC = {
  OLASILIK: 25,          // yüzde: bölüm başına tank çıkma olasılığı (tohumlu)
  ILK_BOLUM: 2,          // ilk bölümde tank çıkmaz
  R: 30,                 // çarpışma yarıçapı (px)
  OLCEK: 1.3,            // model birimi → px (tank ~83 px uzunluk)
  HP: 100,               // dayanım (oyuncunun ~4,5 katı: oyuncu vuruşunun 22 birim aldığı tank 4,5 vuruş taşır)
  YANMA_SURE: 10,        // sn: ateş eşiğinin altına inen (yanan) tankın kalan dayanımının kendiliğinden tükenme süresi (eşik → 0); eşiğin üstünde dayanım yalnız isabetle düşer
  VURUS: 22,             // bir hayalet vuruşunun tanka verdiği hasar
  VURUS_BEKLEME: 0.45,   // sn: art arda gelen vuruşlar tek sayılır
  DUMAN_ESIK: 0.30,      // altında duman
  ATES_ESIK: 0.15,       // altında ateş, uyarı ve alarm
  BIN_MESAFE: 74,        // binmek için oyuncunun tanka uzaklığı (merkezden)
  HIZ: 112 * Cekirdek.sabitler.hizOran, // px/sn en yüksek hız (oyuncunun ~%60'ı); HIZ1: araçlar da aynı oranla yavaşlar
  IVME: 4.4,             // hızlanma/frenleme katsayısı (ağır)
  DONUS: 3.3,            // rad/sn gövde dönüşü (ağır)
  TARET_DONUS: 5.2,      // rad/sn taret dönüşü
  MENZIL: 470,           // taretin hedef aradığı uzaklık
  TOP_BEKLEME: 0.9,      // sn: top atış aralığı (yavaş)
  TOP_HIZ: 560, TOP_OMUR: 0.95, TOP_ALAN: 74, TOP_TABAN: 3, TOP_CARPAN: 4, // kabuk: hasar = TABAN + CARPAN × oyuncu hasarı (alan hasarı %60)
  PATLAMA_R: 190,        // infilak yarıçapı (hayaletler)
  PATLAMA_SURE: 2.0,     // infilak evresi (sn); duman sütunu ~4 sn sürer
  PATLAMA_TABAN: 12, PATLAMA_CARPAN: 8, // infilak hasarı = TABAN + CARPAN × oyuncu hasarı (kenarda yarısı)
  IZ_ARALIK: 15,         // px: palet izi örnekleme aralığı
};
// Boss'a tank topu ve infilak hasarı yarıya iner (BOS5: DENGE.bossAracCarpan = 0,5)
const ARAC_BOSS_CARPAN = (typeof DENGE !== "undefined" && DENGE.bossAracCarpan) || 0.5;

// ---------- ARC6: araç türleri (tek kaynak) ----------
// Tablo `ARAC_TURLERI`: her tür kendi dayanımı, hızı, ivmesi, dönüşü, yarıçapı, ölçeği, silahı, engel kuralı ve modeliyle tanımlıdır.
// engel: true = o engel türü aracı durdurur (tank hepsiyle durur). ucar: dünya sınırı dışında hiçbir engel yok, gölge yerde, gövde havada.
// kayma: hız vektörlü (kaygan/süzülen) hareket; yoksa gövde yönünde ağır sürüş (tank gibi). oto: silahın kendiliğinden ateşleme kuralı
// (hizali: namlu hedefe baktığında; menzilde: hedef menzildeyse; yakin: alan içinde hayalet varsa; surekli: ışın/emme, hedef konide ya da elle).
// mermi: {tip, hiz, omur, alan, taban, carpan, r}: hasar = taban + carpan × oyuncu hasarı. Boss çarpanı ve bossHasarSinirla her silahta geçerlidir
// (aracHayaletVur). Namlu: piv = taretin gövdedeki ileri ofseti, L = taretten ucuna uzaklık, h = ucun yüksekliği, dy = ekranda yukarı kayma (px).
const ARAC_ENGEL_YER = { duvar: true, su: true, lav: true, diken: true, kopruYan: true };
const ARAC_ENGEL_YOK = { duvar: false, su: false, lav: false, diken: false, kopruYan: false };
// SUR1 (12 Aralık 2026, kullanıcı: "2 a"): binici = açık araçta avcı aracın üstünde OTURARAK görünür (yalnız hali, motor, cip).
// poz: "otur" | "oturAta" (uc-avci.js OTUR_POZ); dy: oturma yüzeyinin araç zemininden yüksekliği (dünya pikseli, tr.olcek dahil; çizimde
// T.yukA ve süzülme salınımı üstüne eklenir); ileri: koltuğun gövde ekseni boyunca kayması (px, eksi = geri); bakis: "govde" (sürdüğü yöne)
// | "taret" (nişan yönüne, jet gibi). Başlangıç değerleri Blender betiklerinden: model biriminde h yüksekliği ekranda h · cos(55°) · 1,25 · olcek
// ≈ 0,93 · h px (arac-3d.js: eğim ve dikey germe), model kökü tuvalde ~1,5 px aşağıda. halı: kök kutu ortası, yüzey kökün ~5,8 altında → −7;
// motor: koltuk üstü z 24,9, x −4,4 → 21, −6; cip: sürücü oturağı üstü z 18,3, x −6,8 → 15, −9. Oyun görüntüsüyle ince ayar (12 Ara,
// 2 avcı × 5 yön): halı −16 (sürücü halının ortasında), cip 11 (bacaklar kaputtan az taşsın), motor aynı. İnce ayar yalnız bu tablodan.
const ARAC_TURLERI = {
  tank: { kod: "tank", model: "arac-tank", ikon: "🚜", hp: ARAC.HP, hiz: ARAC.HIZ, ivme: ARAC.IVME, donus: ARAC.DONUS, taretDonus: ARAC.TARET_DONUS, r: ARAC.R, olcek: ARAC.OLCEK,
    vurus: ARAC.VURUS, silah: "top", bekleme: ARAC.TOP_BEKLEME, menzil: ARAC.MENZIL, oto: "hizali", engel: ARAC_ENGEL_YER, ucar: false, kayma: false, palet: true, golge: 46,
    mermi: { tip: "top", hiz: ARAC.TOP_HIZ, omur: ARAC.TOP_OMUR, alan: ARAC.TOP_ALAN, taban: ARAC.TOP_TABAN, carpan: ARAC.TOP_CARPAN, r: 9 },
    namlu: { piv: 0, L: 38.3, h: 37, dy: -19 }, egzoz: { x: -21.8, l: 14.5, dy: -31 }, ses: { rolanti: 1, yuru: 1, atis: [0.9, 1.1] }, minSeviye: 2, sira: 0 },
  cip: { kod: "cip", model: "arac-cip", ikon: "🔦", hp: 60, hiz: 150 * Cekirdek.sabitler.hizOran, ivme: 6.2, donus: 5.2, taretDonus: 6.5, r: 24, olcek: 1.3,
    vurus: ARAC.VURUS, silah: "uv", bekleme: 0, menzil: 300, oto: "surekli", engel: ARAC_ENGEL_YER, ucar: false, kayma: false, palet: false, golge: 38,
    uv: { koni: 25, dps: 5, carpan: 5, yavas: 0.5 },
    namlu: { piv: 0.2, L: 4, h: 39.1, dy: -20 }, egzoz: { x: -21.4, l: -7.5, dy: -5 }, ses: { rolanti: 1.35, yuru: 1.25, atis: [1.8, 2.1] }, minSeviye: 2, sira: 1 }, // SUR2: binici kaldırıldı (kullanıcı: "jep te hiç görünmese daha iyi"); sürücü gizli
  vakum: { kod: "vakum", model: "arac-vakum", ikon: "🧹", hp: 150, hiz: 100 * Cekirdek.sabitler.hizOran, ivme: 4.6, donus: 3.7, taretDonus: 5.0, r: 31, olcek: 1.2,
    vurus: ARAC.VURUS, silah: "emme", bekleme: 0, menzil: 220, oto: "surekli", engel: ARAC_ENGEL_YER, ucar: false, kayma: false, palet: false, golge: 46,
    emme: { koni: 70, dps: 4, carpan: 2, cek: 150, agiz: 34, yutHp: 8, yutCarpan: 6, yavas: 0.6 },
    namlu: { piv: 27, L: 15, h: 9.8, dy: -5 }, egzoz: { x: -13.6, l: 14.6, dy: -17 }, ses: { rolanti: 0.85, yuru: 0.85, atis: [0.5, 0.56] }, minSeviye: 2, sira: 2 },
  robot: { kod: "robot", model: "arac-robot", ikon: "🤖", hp: 130, hiz: 110 * Cekirdek.sabitler.hizOran, ivme: 5.0, donus: 3.6, taretDonus: 6.0, r: 30, olcek: 1.3,
    vurus: ARAC.VURUS, silah: "yumruk", bekleme: 1.1, menzil: 130, oto: "yakin", engel: Object.assign({}, ARAC_ENGEL_YER, { diken: false }), ucar: false, kayma: false, palet: false, golge: 44,
    yumruk: { alan: 80, uzanma: 70, taban: 8, carpan: 10 }, // YMR1: alan darbe noktasının çevresi
    namlu: { piv: 2.5, pl: -17.8, L: 24.8, h: 21.1, dy: -11 }, egzoz: { x: -10, l: 0, dy: -20 }, ses: { rolanti: 0.8, yuru: 0.75, atis: [0.6, 0.7] }, minSeviye: 2, sira: 3 },
  hover: { kod: "hover", model: "arac-hover", ikon: "🚤", hp: 90, hiz: 140 * Cekirdek.sabitler.hizOran, ivme: 2.4, donus: 3.8, taretDonus: 6.0, r: 28, olcek: 1.3,
    taretSinir: Math.PI / 2, // HVR1: su topu baş tarafta; gövdeye göre en çok ±90° döner (kendi üstünden geriye ateş etmez)
    vurus: ARAC.VURUS, silah: "su", bekleme: 0.45, menzil: 380, oto: "hizali", engel: Object.assign({}, ARAC_ENGEL_YER, { su: false, lav: false }), ucar: false, kayma: true, palet: false, golge: 42,
    mermi: { tip: "su", hiz: 520, omur: 0.8, alan: 46, taban: 2, carpan: 3, r: 10, alanCarpan: 0.5 },
    namlu: { piv: 20.5, L: 9.2, h: 18.3, dy: -9.5 }, egzoz: { x: -20, l: 0, dy: -10 }, ses: { rolanti: 1.4, yuru: 1.3, atis: [1.1, 1.3] }, minSeviye: 3, sira: 4 },
  motor: { kod: "motor", model: "arac-motor", ikon: "🏍️", hp: 45, hiz: 190 * Cekirdek.sabitler.hizOran, ivme: 6.5, donus: 6.0, taretDonus: 8.0, r: 24, olcek: 1.3,
    vurus: ARAC.VURUS, silah: "isik", bekleme: 0.18, menzil: 340, oto: "hizali", engel: ARAC_ENGEL_YER, ucar: false, kayma: false, palet: false, golge: 38,
    mermi: { tip: "isik", hiz: 620, omur: 0.6, alan: 0, taban: 1, carpan: 1.2, r: 8 },
    namlu: { piv: 4, pl: 18.6, L: 4.2, h: 10.4, dy: -5.5 }, egzoz: { x: -24.8, l: -8.4, dy: -4 }, ses: { rolanti: 1.7, yuru: 1.6, atis: [1.5, 1.8] }, binici: { poz: "oturAta", dy: 21, ileri: -6, bakis: "govde", olcek: 0.85 }, minSeviye: 2, sira: 5 }, // SUR2: sürücü 0,85 ölçekte
  heli: { kod: "heli", model: "arac-heli", ikon: "🚁", hp: 85, hiz: 135 * Cekirdek.sabitler.hizOran, ivme: 2.9, donus: 3.6, taretDonus: 6.0, r: 28, olcek: 1.3,
    vurus: ARAC.VURUS, silah: "isik", bekleme: 0.2, menzil: 380, oto: "hizali", engel: ARAC_ENGEL_YOK, ucar: true, yuk: 44, kayma: true, palet: false, golge: 40,
    mermi: { tip: "isik", hiz: 560, omur: 0.7, alan: 0, taban: 1, carpan: 1.4, r: 9, duvarGec: true }, ara: { koni: 22, menzil: 300 },
    namlu: { piv: 8, L: 4, h: 14, dy: -6 }, egzoz: { x: -24, l: 0, dy: -10 }, ses: { rolanti: 1.1, yuru: 1.0, atis: [1.4, 1.6] }, minSeviye: 4, sira: 6 },
  zeplin: { kod: "zeplin", model: "arac-zeplin", ikon: "🎈", hp: 170, hiz: 70 * Cekirdek.sabitler.hizOran, ivme: 1.7, donus: 2.2, taretDonus: 4.0, r: 34, olcek: 1.2,
    vurus: ARAC.VURUS, silah: "balon", bekleme: 1.6, menzil: 420, oto: "menzilde", engel: ARAC_ENGEL_YOK, ucar: true, yuk: 54, kayma: true, palet: false, golge: 54, silahDon: false,
    mermi: { tip: "balon", sure: 0.95, alan: 130, taban: 5, carpan: 6, r: 0, duvarGec: true, tamAlan: true },
    namlu: { piv: 0, L: 0, h: 0, dy: 0 }, egzoz: { x: -30, l: 0, dy: -14 }, ses: { rolanti: 0.7, yuru: 0.65, atis: [0.8, 0.9] }, minSeviye: 4, sira: 7 },
  jet: { kod: "jet", model: "arac-jet", ikon: "🚀", hp: 55, hiz: 175 * Cekirdek.sabitler.hizOran, ivme: 5.0, donus: 5.5, taretDonus: 8.0, r: 22, olcek: 1.3,
    vurus: ARAC.VURUS, silah: "plazma", bekleme: 0.55, menzil: 420, oto: "hizali", engel: ARAC_ENGEL_YOK, ucar: true, yuk: 40, kayma: true, palet: false, golge: 30, oyuncuGorunur: true,
    mermi: { tip: "plazma", hiz: 900, omur: 0.55, alan: 30, taban: 4, carpan: 5, r: 9, duvarGec: true },
    namlu: { piv: 10, L: 6, h: 12, dy: -5 }, egzoz: { x: -14, l: 0, dy: -12 }, ses: { rolanti: 1.8, yuru: 1.6, atis: [1.7, 2.0] }, minSeviye: 4, sira: 8 },
  hali: { kod: "hali", model: "arac-hali", ikon: "🧞", hp: 80, hiz: 118 * Cekirdek.sabitler.hizOran, ivme: 2.6, donus: 3.3, taretDonus: 5.0, r: 28, olcek: 1.3,
    vurus: ARAC.VURUS, silah: "kure", bekleme: 0.6, menzil: 400, oto: "menzilde", engel: ARAC_ENGEL_YOK, ucar: true, yuk: 38, kayma: true, palet: false, golge: 40,
    mermi: { tip: "kure", hiz: 260, omur: 2.2, alan: 40, taban: 3, carpan: 3, r: 11, duvarGec: true, guder: 3.0 },
    namlu: { piv: 14, L: 4, h: 14, dy: -6 }, egzoz: { x: -22, l: 0, dy: -8 }, ses: { rolanti: 1.2, yuru: 1.0, atis: [1.3, 1.5] }, binici: { poz: "otur", dy: -16, ileri: 0, bakis: "taret", olcek: 0.85 }, minSeviye: 4, sira: 9 }, // SUR2: sürücü 0,85 ölçekte
};
// Oyuna çıkabilen (Blender modeli hazır olan) türler. Yeni model gelince YALNIZ o türün kodunu bu listeye ekle (örn. "robot").
const ARAC_HAZIR = ["tank", "cip", "vakum", "robot", "hover", "motor", "heli", "zeplin", "jet", "hali"];
function aracTr(T) { return ARAC_TURLERI[(T && T.tur) || "tank"] || ARAC_TURLERI.tank; }
// Tür adı (çeviri anahtarları düz t("…") çağrılarıyla bulunur)
function aracAdi(kod) {
  switch (kod) {
    case "cip": return t("Işık Cipi");
    case "vakum": return t("Vakum Kamyonu");
    case "robot": return t("Yürüyen Robot");
    case "hover": return t("Hoverkraft");
    case "motor": return t("Sepetli Motor");
    case "heli": return t("Helikopter");
    case "zeplin": return t("Zeplin");
    case "jet": return t("Jet Çanta");
    case "hali": return t("Uçan Halı");
    default: return t("Tank");
  }
}

// ---------- tohumlu rastgelelik ----------
function aracHash(a, b, c) {
  let h = (Math.imul((a | 0) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul((b | 0) + 0x7f4a7c15, 0xc2b2ae35) ^ Math.imul((c | 0) + 0x165667b1, 0x27d4eb2f)) | 0;
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35); h ^= h >>> 16;
  return h >>> 0;
}
function aracRng(tohum, n) { return aracHash(tohum, n, 0x51ed27) / 4294967296; } // [0, 1)
// Bu tohum ve bölümde tank çıkar mı: ~%25; ilk bölümde ve boss bölümünde hayır
function aracKarar(tohum, seviye, bossBolumu) {
  if (bossBolumu || seviye < ARAC.ILK_BOLUM) return false;
  return aracHash(tohum, seviye, 0xa7ac) % 100 < ARAC.OLASILIK;
}
// Çıkacak aracın türü: tohum ve seviyeden, YALNIZ modeli hazır (ARAC_HAZIR) ve bu seviyede çıkabilen türler arasından
function aracTurSec(tohum, seviye) {
  const aday = ARAC_HAZIR.filter((k) => ARAC_TURLERI[k] && seviye >= ARAC_TURLERI[k].minSeviye);
  if (!aday.length) return "tank";
  return aday[aracHash(tohum, seviye, 0x7e51) % aday.length];
}
// MRK-A1: marketteki satılık araçlar. Fiyat = taban + tür sırası × adım (tank 500 … uçan halı 1850 altın)
const ARAC_MARKET = { taban: 500, adim: 150 };
function aracMarketFiyat(kod) {
  const tr = ARAC_TURLERI[kod];
  return ARAC_MARKET.taban + ((tr && tr.sira) || 0) * ARAC_MARKET.adim;
}
// Tohumdan iki farklı tür (modeli hazır ve bu seviyede çıkabilen); ikiden az uygun tür varsa olanlar
function aracMarketTurleri(tohum, seviye) {
  const aday = ARAC_HAZIR.filter((k) => ARAC_TURLERI[k] && seviye >= ARAC_TURLERI[k].minSeviye);
  if (aday.length <= 2) return aday.slice();
  const i = aracHash(tohum, seviye, 0x3a11) % aday.length;
  let j = aracHash(tohum, seviye, 0x3a12) % (aday.length - 1);
  if (j >= i) j++;
  return [aday[i], aday[j]];
}
// Satın alınan aracı oyuncunun (market kapısının) yakınına koyar; yer yoksa sahnedeki araca dokunmadan null döner
function aracSatinKur(kod) {
  const tr = ARAC_TURLERI[kod];
  if (!tr || typeof game === "undefined" || !game.player || aracOnline()) return null;
  const yer = aracYerBul(((game.aracTohum || 0) ^ 0x6d2b79f5) >>> 0, game.level || 1, tr);
  if (!yer) return null;
  return aracKur(true, kod, yer);
}

// ---------- durum ----------
let aracTank = null;                  // tek tank: { x, y, govdeA, taretA, hiz, hp, maxHp, durum: "park"|"surus"|"patliyor", icinde, ... }
const aracFx = {                      // havuzlar (yer ve üst katman)
  iz: [], izKalan: 0,                 // palet izleri (yer)
  yanik: [],                          // yanık lekeler (yer)
  sok: [],                            // yer şok halkaları
  hale: [],                           // ATS2: isabet yerinde ≥3 sn kalan, silahın renginde parlayan halka (yer)
  kabuk: [],                          // top mermileri
  duman: [], alev: [], kivilcim: [], parca: [], ates: [], parlama: [], ikiz: [], // üst katman
  rn: 0,                              // efekt rastgelelik sayacı
  taret: null,                        // infilakta kopan taret (3D)
};
let aracAtesBasili = false, aracAtesIstek = false;
let aracHud = null;
const aracSes = { rolanti: null, yuru: null, palet: null, paletB: null, alarmT: 0, tur: null, robotT: null, // ARS1: tur = çalan döngülerin araç türü
  yol: null, evre: "dur", saat: 0, klip: null, klipBitis: 0, durT: 0, parcalar: [], parca: null, son: [], sayi: 0, surusG: null }; // ARS2: evre makinesi (saat: oyun zamanı)
const aracGuncel = { dt: 0 };

// ATS2 (kullanıcı, 5 Aralık 2026: "araç atışları çok çabuk açılıp kapanıyor … bu açılış ve kapanışlar görsel olarak fark edilsin en az 3 sn"):
// sürekli ışınlar açılınca en az ISIN_MIN sn açık kalır, ISIN_AC sn'de uzayarak açılır, ISIN_KAPA sn'de kısalarak kapanır; her isabet yerinde
// silahın renginde ≥3 sn kalan halka, iz (yanık / ıslaklık) ve uzun duman kalır. Hasar ve bekleme süreleri değişmedi.
const ARAC_IZ = { ISIN_MIN: 3, ISIN_AC: 0.6, ISIN_KAPA: 1.0, HALE: 3.2, IZ: 4.5, DUMAN: 3 };
const ARAC_IZ_RENK = { top: [255, 140, 40], su: [56, 189, 248], balon: [56, 189, 248], isik: [253, 224, 120], plazma: [217, 70, 239], kure: [167, 139, 250], yumruk: [251, 191, 36] };
// İsabet yerine kalıcı iz bırakır. tip: mermi tipi (top, su, isik, plazma, kure, balon, yumruk); r: halkanın yarıçapı (px)
function aracIzBirak(x, y, tip, r) {
  const F = aracFx, renk = ARAC_IZ_RENK[tip] || ARAC_IZ_RENK.top, islak = tip === "su" || tip === "balon";
  // seri atışta (ışık topu 0,18 sn) aynı yere düşen isabetler yeni halka açmaz: var olan halka tazelenir (açık kalır, 3 sn sonra kapanır)
  const yakin = F.hale.find((e) => e.renk === renk && Math.hypot(e.x - x, e.y - y) < e.r * 0.6);
  if (yakin) { yakin.t = Math.min(yakin.t, 0.5); yakin.x += (x - yakin.x) * 0.3; yakin.y += (y - yakin.y) * 0.3; }
  else { while (F.hale.length >= 28) F.hale.shift(); F.hale.push({ x, y, t: 0, omur: ARAC_IZ.HALE, r: Math.max(26, r), renk }); }
  const boy = Math.max(18, r * 0.55), iz = F.yanik.find((e) => e.kucuk && e.islak === islak && Math.hypot(e.x - x, e.y - y) < e.boy * 0.7);
  if (iz) iz.t = Math.min(iz.t, 0.2);
  else {
    while (F.yanik.length >= 24) { const i = F.yanik.findIndex((e) => e.kucuk); if (i < 0) break; F.yanik.splice(i, 1); }
    F.yanik.push({ x, y, t: 0, omur: ARAC_IZ.IZ, boy, kucuk: true, islak });
  }
  if (yakin && iz) return; // aynı yere seri atış: duman da her isabette eklenmez
  if (!islak) aracDumanSac(x, y - 4, tip === "top" ? 0.9 : 0.55, aracAz() ? 1 : (tip === "top" ? 4 : 2), null, true);
}
function aracAz() { return typeof aeAzHareket === "function" && aeAzHareket(); }
function aracRn() { return aracRng(game._aracTohum | 0, ++aracFx.rn); }
function aracYon(a) { return { x: Math.cos(a), y: Math.sin(a) }; }
function aracAciFark(a, b) { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; }
function aracOnline() { return typeof online !== "undefined" && !!online.mode; }
function aracOran() { return aracTank ? Math.max(0, aracTank.hp) / aracTank.maxHp : 0; }
// 0 sağlam, 1 duman (< %30), 2 ateş + uyarı (< %15)
function aracHasarSeviyesi(oran) { return oran < ARAC.ATES_ESIK ? 2 : oran < ARAC.DUMAN_ESIK ? 1 : 0; }
function aracBossCarpan(g) { return g && g.isBoss ? ARAC_BOSS_CARPAN : 1; }

// Tank (ve onun gibi yarıçaplı gövde) bu noktaya girebilir mi: duvar/bina, lav, su, diken yasak.
// Köprü (KPR3): tankın gövdesi (çap 60) güverteden dar ya da ona yakın olduğundan köprüde gövde yerine MERKEZ güverte
// şeridine sıkıştırılır: koprudeMi(x, y, r) şeridi göl köprüsünde KOPRU.serbest (18), geçit köprüsünde güverte yarısı eksi r (~18)
// kadardır. Merkez bu şeritteyken (köprünün boyuna ekseninde) su ve yan kuleler sayılmaz; merkez şeritten çıkarsa su/korkuluk
// normal yasaktır, yani tank yandan düşmez ve korkuluğun içinden geçmez. Duvar denetimi köprüde küçük yarıçapla yapılır
// (gövde güverteden taşar ama kıyıdaki engellere değmez); kapalı köprü kapısı ise tam yarıçapla durdurur.
const ARAC_KOPRU_DUVAR_R = 8;
// ATS2: geçit köprüsünün resmi oyuncunun ayağına göre aşağıda çizilir (görünen güverte merkez çizgisinin ~5..51 px
// altı); araç gövdesi yer noktasının üstünde durduğu için kuzey yarıdaki araç güvertenin dışında, suyun üstünde
// görünüyordu. Yerdeki araç yatay geçit köprüsünde merkez çizgisinin en az ARAC_KOPRU_KUZEY px güneyinde kalır
// (güney sınırı olduğu gibi); köprü ağzı hunisi aracı merkezin ARAC_KOPRU_ORTA px güneyine yöneltir, düz giren takılmaz.
const ARAC_KOPRU_KUZEY = 6, ARAC_KOPRU_ORTA = 12;
// ROB2: robotun yürüyüşü modelden ölçülür (www/model/arac-robot.glb): kalça pivotu yerden 25,5 model birimi yukarıda (bacak_s/d düğümü, y = 25,5; taban y ≈ 0),
// bacak kalçadan döner (rotation.z, ±genlik). Ayak yere basarken gövdeye göre kalça açısıyla L·sin(açı) kadar geri kayar: bir adımda (bir bacağın basma evresi)
// ayağın ileri-geri yolu 2·L·sin(genlik) model birimi. Evre (adimFaz) her adımda 1 artar: gidilen yol / adım uzunluğu (px = model birimi × tür ölçeği).
// Bu yüzden her hızda "attığı adım = gidilen yol"; genlik hıza bağlı değil (yavaşken aynı yolda daha çok adım görünmez). Duruşta bacak durus sn'de nötre döner.
// kaldir: salınım (havadaki) bacağın kalça yüksekliğinden kalktığı en çok model birimi (yerde sürünmesin).
const ARAC_ROBOT_YURUYUS = { kalca: 25.5, genlik: 0.55, kaldir: 2.0, durus: 0.15 };
function aracRobotAdimPx(olcek) { return 2 * ARAC_ROBOT_YURUYUS.kalca * Math.sin(ARAC_ROBOT_YURUYUS.genlik) * olcek; }
// tr (isteğe bağlı): araç türü satırı; verilmezse tank kuralı. ARC6: ucar = yalnız dünya sınırı; hover su/lav, robot diken geçer.
function aracYuruyebilir(x, y, r, tr) {
  if (typeof game === "undefined" || !game.worldW) return false;
  if (x < r + 12 || y < r + 12 || x > game.worldW - r - 12 || y > game.worldH - r - 12) return false;
  const E = (tr && tr.engel) || ARAC_ENGEL_YER;
  if (tr && tr.ucar) return true;
  const kopruda = typeof koprudeMi === "function" && koprudeMi(x, y, r);
  if (kopruda) {
    if (tr && E.su && typeof koprudeki === "function") { // yalnız araç; yaya oyuncunun kuralı (tr yok) değişmez
      const k = koprudeki(x, y, r);
      if (k && k.su && k.su.gecit && k.yatay && y - k.c < ARAC_KOPRU_KUZEY) return false;
    }
    if (typeof yolculukKopruKapaliNokta === "function" && yolculukKopruKapaliNokta(x, y, r)) return false; // kilitli kapı tankı da durdurur
    if (typeof yolculukTakCarpisir === "function" && yolculukTakCarpisir(x, y, r)) return false; // ZTK1: tank da takın ayağından geçemez
    if (E.duvar && typeof collidesWalls === "function" && collidesWalls(x, y, Math.min(r, ARAC_KOPRU_DUVAR_R))) return false;
    if (E.lav && typeof collidesLavas === "function" && collidesLavas(x, y, r)) return false;
    if (E.diken && typeof collidesSpikes === "function" && collidesSpikes(x, y, r)) return false;
    return true;
  }
  if (E.duvar && typeof collidesWalls === "function" && collidesWalls(x, y, r)) return false;
  if (E.lav && typeof collidesLavas === "function" && collidesLavas(x, y, r)) return false;
  if (E.su && typeof collidesWaters === "function" && collidesWaters(x, y, r)) return false;
  if (E.diken && typeof collidesSpikes === "function" && collidesSpikes(x, y, r)) return false;
  if (E.kopruYan && typeof kopruYanEngel === "function" && kopruYanEngel(x, y, r)) return false;
  return true;
}
// KPR4: yer aracının engele işaretli uzaklığı (kayarakYuru için; collidesX ile aynı kurallar). Köprüde su sayılmaz, duvar küçük yarıçapla
// ölçülür (aracYuruyebilir ile aynı); r - yarıçap farkı eklenir ki "d < r" çarpışma sınaması aracYuruyebilir'in kararıyla örtüşsün.
function aracEngelMesafesi(tr, x, y, r) {
  const E = (tr && tr.engel) || ARAC_ENGEL_YER;
  const kopruda = typeof koprudeMi === "function" && koprudeMi(x, y, r);
  let m = Infinity;
  if (E.duvar && typeof engelMesafesi === "function") {
    const rr = kopruda ? Math.min(r, ARAC_KOPRU_DUVAR_R) : r;
    m = Math.min(m, engelMesafesi(game.walls, x, y, rr) + (r - rr));
  }
  if (!kopruda && typeof engelMesafesi === "function") {
    if (E.su) m = Math.min(m, engelMesafesi(game.waters, x, y, r));
    if (E.lav) m = Math.min(m, engelMesafesi(game.lavas, x, y, r));
    if (E.diken) m = Math.min(m, engelMesafesi(game.spikes, x, y, r));
  } else if (kopruda && typeof engelMesafesi === "function") {
    if (E.lav) m = Math.min(m, engelMesafesi(game.lavas, x, y, r));
    if (E.diken) m = Math.min(m, engelMesafesi(game.spikes, x, y, r));
  }
  return m;
}
// Oyuncunun (yaya) bu noktada durabilmesi: tankın kuralı (duvar, su, lav, diken yok); suya bağışık oyuncu su sayılmaz
function aracOyuncuYuruyebilir(x, y, r) {
  if (!aracYuruyebilir(x, y, r)) return typeof game !== "undefined" && game.player && game.player.waterImmune
    ? (aracYuruyebilir(x, y, r, { engel: Object.assign({}, ARAC_ENGEL_YER, { su: false }) })) : false;
  return true;
}

// Oyuncunun yakınında, dokunmayan ama ulaşılabilir (>= 150 px) yürünebilir bir yer; tohumdan sıralı denemeyle
// (ARC6: tr = tür satırı; araç yarıçapı ve engel kuralı türe göre. Uçan türler de yürünebilir yere iner: oyuncu oradan biner.)
function aracYerBul(tohum, seviye, tr) {
  const P = game.player, R = tr ? tr.r : ARAC.R, bos = tr ? Object.assign({}, tr, { ucar: false, engel: ARAC_ENGEL_YER }) : null;
  for (let i = 0; i < 48; i++) {
    const a = aracRng(tohum, seviye * 131 + i * 2) * Math.PI * 2;
    const d = 150 + aracRng(tohum, seviye * 131 + i * 2 + 1) * 140;
    const x = P.x + Math.cos(a) * d, y = P.y + Math.sin(a) * d;
    if (!aracYuruyebilir(x, y, R + 10, bos)) continue;
    // çevresi de açık olsun: sıkışık bir cebe konmasın
    let acik = 0;
    for (let k = 0; k < 8; k++) if (aracYuruyebilir(x + Math.cos(k * Math.PI / 4) * 58, y + Math.sin(k * Math.PI / 4) * 58, R * 0.6, bos)) acik++;
    if (acik < 6) continue;
    return { x, y, a: aracRng(tohum, seviye * 131 + i * 2 + 7) * Math.PI * 2 };
  }
  return null;
}

// ---------- bölüm kurulumu ----------
function aracSifirla() {
  if (typeof game !== "undefined" && game._aracIci && game.player && aracTank && aracTank._oyuncu === game.player) aracOyuncuyuGeriVer(false);
  aracTank = null;
  for (const k of ["iz", "yanik", "sok", "hale", "kabuk", "duman", "alev", "kivilcim", "parca", "ates", "parlama", "ikiz"]) aracFx[k].length = 0;
  aracFx.taret = null; aracFx.izKalan = 0; aracFx.rn = 0;
  aracAtesBasili = aracAtesIstek = false;
  if (typeof game !== "undefined") game._aracIci = false;
  aracSesDurdur();
  aracHudGizle();
}
// Bölüm başında çağrılır (game.js: startGameAdim, nextLevelAdim, çevrimiçi bölüm değişimi). zorla: sınama için araç kesin çıkar
// (varsayılan tank; ikinci bağımsız değişken tür kodu verirse o tür, modeli hazır olmasa da).
function aracKur(zorla, zorlaTur, hazirYer) {
  aracSifirla();
  if (typeof game === "undefined" || !game.player || aracOnline()) return null;
  if (game.aracTohum == null || (game.level || 1) <= (game.aracSonSeviye || 0)) {
    game.aracTohum = ((Date.now() >>> 0) ^ 0x2545f491) >>> 0; // yeni oyun: yeni tohum (bölümden bölüme aynı oyunda sabit)
  }
  game.aracSonSeviye = game.level || 1;
  game._aracTohum = game.aracTohum;
  if (!zorla && !aracKarar(game.aracTohum, game.level || 1, false)) return null;
  const kod = zorlaTur && ARAC_TURLERI[zorlaTur] ? zorlaTur : zorla ? "tank" : aracTurSec(game.aracTohum, game.level || 1);
  const tr = ARAC_TURLERI[kod];
  const yer = hazirYer || aracYerBul(game.aracTohum, game.level || 1, tr); // MRK-A1: marketten alınan araç önceden bulunan yere
  if (!yer) return null;
  aracTank = {
    tur: kod, x: yer.x, y: yer.y, govdeA: yer.a, taretA: yer.a, hiz: 0, hp: tr.hp, maxHp: tr.hp, durum: "park", icinde: false, bindi: false,
    tekerA: 0, paletFaz: 0, topT: 0, vurusT: 0, geriT: 0, kararma: 0, ilkDuman: false, uyar15: false, dumanT: 0, egzozT: 0, izMesafe: 0,
    hedef: null, vurusParla: 0, seviye: 0,
    vx: 0, vy: 0, adimFaz: 0, yuruK: 0, pervaneA: 0, etekFaz: 0, yukA: 0, yumrukT: 0, isinAktif: false, isinFade: 0, tikT: 0, sesT: 0, hedefA: yer.a,
  };
  if (typeof audio !== "undefined" && audio.aracSesHazirla) audio.aracSesHazirla(tr.silah, kod); // SES6: silah sesleri araç parktayken yüklenir (ARS1: türün döngüleri de)
  return aracTank;
}

// ---------- binme / inme ----------
function aracYakin() {
  const T = aracTank, P = game && game.player;
  if (!T || !P || T.durum !== "park" || P.dead || game._turGeciste || game.evPerde) return false;
  return Math.hypot(T.x - P.x, T.y - P.y) <= ARAC.BIN_MESAFE;
}
function aracBin() {
  const T = aracTank, P = game.player;
  if (!aracYakin() || T.icinde) return false;
  const tr = aracTr(T);
  T.icinde = true; T.bindi = true; T.durum = "surus"; T._oyuncu = P;
  game._aracIci = true;
  T._range = P.range; T._r = P.r; T._facing = P.facing;
  P.range = 0;              // oyuncunun kendi silahı sustu: aracın silahı ateş eder
  P.r = tr.r - 6;           // hayalet teması aracın gövdesiyle olur
  aracGecisBasla(1, P.x, P.y, 0); // KTR2
  P.x = T.x; P.y = T.y;
  T.hiz = 0; T.vx = 0; T.vy = 0; T.donV = 0;
  if (typeof audio !== "undefined" && audio.aracBin) audio.aracBin();
  if (typeof audio !== "undefined" && audio.aracSesHazirla) audio.aracSesHazirla(tr.silah, tr.kod); // SES6: ses bağlamı parkta yoksa şimdi
  navigator.vibrate?.(30);
  if (typeof showToast === "function") { const a = aracSilahAciklama(tr); if (a) showToast(a); } // ATS2: araca binince silahı ne yapar
  return true;
}
// ATS2 (kullanıcı: "robotun atışını hala anlamadım ne yapıyor ne atıyor?"): her silahın tek satırlık açıklaması (binince bildirim)
function aracSilahAciklama(tr) {
  const ac = { top: ["💥", "Top mermisi: patlayıp çevresini vurur"], uv: ["🔦", "UV ışını: hayaletleri yakar ve yavaşlatır"], emme: ["🌀", "Emme hunisi: hayaletleri çeker, zayıfı yutar"],
    yumruk: ["🤜", "Roket yumruk: yakındaki hayalete fırlatır"], su: ["💧", "Su topu: hızlı su mermisi"], isik: ["✨", "Işık topu: seri ışık mermisi"],
    balon: ["🎈", "Su balonu: hedefe düşüp geniş alanı ıslatır"], plazma: ["🟣", "Plazma: güçlü enerji mermisi"], kure: ["🔮", "Güdümlü küre: hayaleti kendisi bulur"] }[tr && tr.silah];
  return ac ? ac[0] + " " + (typeof t === "function" ? t(ac[1]) : ac[1]) : "";
}
// Oyuncunun (yaya) araçtan inebileceği yer: uçan araçta yalnız altındaki nokta, yürünebilirse; yer araçlarında (hoverkraft dahil)
// aracın yanında yürünebilir bir nokta. Yoksa null (inme olmaz). Oyuncunun kendi yarıçapı (T._r) kullanılır.
function aracInisYeri(T) {
  const tr = aracTr(T), pr = (T && T._r) || (game.player && game.player.r) || 18;
  if (tr.ucar) return aracOyuncuYuruyebilir(T.x, T.y, pr) ? { x: T.x, y: T.y } : null;
  const d = tr.r + pr + 16, a0 = T.govdeA + (Math.cos(T.govdeA) < -0.01 ? -1 : 1) * Math.PI / 2; // aracın yan tarafı; KTR2: aracın arkasında kaybolmasın diye ekranda öne (aşağıya) bakan yan
  for (let k = 0; k < 16; k++) {
    const a = a0 + (k % 2 ? -1 : 1) * Math.ceil(k / 2) * 0.4;
    const x = T.x + Math.cos(a) * d, y = T.y + Math.sin(a) * d;
    if (aracOyuncuYuruyebilir(x, y, pr)) return { x, y };
  }
  return null;
}
// Oyuncuyu araçtan çıkarır (inme ya da infilak). yerles: aracın yanına yürünebilir bir noktaya koy
function aracOyuncuyuGeriVer(yerles) {
  const T = aracTank, P = game.player;
  game._aracIci = false;
  if (!P) return;
  if (T) {
    if (T._range != null) P.range = T._range;
    if (T._r != null) P.r = T._r;
    T.icinde = false;
    if (yerles) {
      const yer = aracInisYeri(T);
      if (yer) { P.x = yer.x; P.y = yer.y; }
    }
  }
}
function aracIn() {
  const T = aracTank;
  if (!T || !T.icinde) return false;
  if (!aracInisYeri(T)) { // uçan araç yürünemez yerin üstünde (su, lav, duvar...), hoverkraft çevresi yürünemezken: inme olmaz
    if (typeof showToast === "function") showToast(t("Burada inemezsin"));
    return false;
  }
  const cikX = game.player.x, cikY = game.player.y, cikZ = aracKoltukYuk(T), cikB = aracBinici(T); // KTR2
  aracOyuncuyuGeriVer(true);
  aracGecisBasla(-1, cikX, cikY, cikZ);
  if (T.gecis) T.gecis.son = cikB ? cikB.olcek || 1 : aracTr(T).oyuncuGorunur ? 1 : 0.5;
  T.durum = "park"; T.hiz = 0; T.vx = 0; T.vy = 0;
  game.player.invuln = Math.max(game.player.invuln || 0, 0.5);
  if (typeof audio !== "undefined" && audio.aracIn) audio.aracIn();
  navigator.vibrate?.(30);
  return true;
}
function aracBinIn() { return aracTank && aracTank.icinde ? aracIn() : aracBin(); }

// ---------- hasar ----------
// damagePlayer() başında: aracın içindeyken vuruşu araç yer (true = oyuncu hasar almaz)
function aracHasarYut() {
  const T = aracTank;
  if (!T || !T.icinde || !game._aracIci) return false;
  if (T.durum === "patliyor") return false;
  if (T.vurusT > 0) return true; // aynı vuruş dizisi: art arda temaslar tek sayılır
  T.vurusT = ARAC.VURUS_BEKLEME;
  T.hp -= aracTr(T).vurus;
  T.vurusParla = 0.25;
  aracKivilcimSac(T.x, T.y - 8, 7, 1);
  if (typeof audio !== "undefined" && audio.aracVurus) audio.aracVurus();
  navigator.vibrate?.(60);
  if (typeof aeSarsinti === "function") aeSarsinti(0.14, 3);
  return true;
}
// game.js tehlike temasları: ad "diken" | "lav". Aracın türü o engeli geçebiliyorsa (robot diken; hover ve uçanlar lav; uçanlar diken)
// içindeki oyuncuya o tehlike işlemez.
function aracTehlikeBagisik(ad) {
  const T = aracTank;
  if (!T || !T.icinde || !game._aracIci) return false;
  return !aracTr(T).engel[ad];
}
// Oyuncu görünür mü (jet çanta: oyuncu sırtında jetle çizilir) ve çizim yüksekliği (uçanlarda yer üstü yükseklik)
// SUR1: açık aracın sürücü tanımı (araç içindeyse ve türün binici satırı geçerliyse), yoksa null. T verilmezse sahnedeki araç.
const ARAC_BINICI_POZ = { otur: true, oturAta: true };
function aracBinici(T) {
  if (T === undefined) T = aracTank;
  if (!T || !T.icinde) return null;
  const b = aracTr(T).binici;
  if (!b || ARAC_BINICI_POZ[b.poz] !== true || !Number.isFinite(b.dy) || !Number.isFinite(b.ileri)) return null;
  return b;
}
// Uçan araçların süzülme salınımı (px); aracGovdeCiz ve oturan sürücü aynı değeri kullanır, uçmayanlarda 0
function aracSalinim(T, tr, now) {
  if (!T || !tr || !tr.ucar) return 0;
  return Math.sin((Number.isFinite(now) ? now : performance.now()) / 420 + T.x * 0.01) * 3;
}
function aracOyuncuGorunur() { const T = aracTank; return !!(T && T.icinde && (aracTr(T).oyuncuGorunur || aracBinici(T))); }
// now (isteğe bağlı): salınımın zamanı (sınama çizimle aynı anı verir)
function aracOyuncuYuk(now) {
  const T = aracTank;
  if (!T || !T.icinde) return 0;
  const tr = aracTr(T), b = aracBinici(T);
  if (b) return (T.yukA || 0) + aracSalinim(T, tr, now) + b.dy; // SUR1: sürücü araçla birlikte süzülür, koltuğun üstünde
  return tr.oyuncuGorunur ? (T.yukA || 0) : 0;
}
function aracHayaletVur(g, hasar) {
  // BOS5: boss'ta ×0,5 çarpan + tek vuruş tavanı + evre kalkanı bossHasarSinirla'dadır (çift kesilmesin); yoksa kendi ×0,5 çarpanı
  let d = hasar;
  if (g.isBoss) d = typeof bossHasarSinirla === "function" ? bossHasarSinirla(g, hasar, "arac") : hasar * aracBossCarpan(g);
  g.hp -= d;
  g.uzakVurdu = false;
  if (g.hp <= 0) {
    const i = game.ghosts.indexOf(g);
    if (i >= 0) killGhost(g, i);
  } else {
    if (typeof hasarPuani === "function") hasarPuani(g, d, false);
    if (typeof spawnHitParticles === "function") spawnHitParticles(g.x, g.y);
  }
  return d;
}
function aracOyuncuHasari() { return Math.max(1, (game.player && game.player.damage) || 1); }

// ---------- silahlar ----------
// Namlu ucunun gövde merkezine göre konumu (türe göre; tankta eski değerler). Ekran yukarı kayması tr.namlu.dy (px).
function aracNamluYer(T) {
  const tr = aracTr(T), n = tr.namlu, o = tr.olcek;
  const pl = (n.pl || 0) * o;                    // taretin gövdede yana ofseti (sola +): sepetli motor, robotun sağ kolu
  const gx = Math.cos(T.govdeA) * n.piv * o + Math.sin(T.govdeA) * pl, gy = Math.sin(T.govdeA) * n.piv * o - Math.cos(T.govdeA) * pl;
  return { x: T.x + gx + Math.cos(T.taretA) * n.L * o, y: T.y + gy + Math.sin(T.taretA) * n.L * o };
}
function aracNamluUcu(T) {
  const tr = aracTr(T), u = aracNamluYer(T);
  return { x: u.x, y: u.y + tr.namlu.dy };   // ARC4: namlu daha yüksekte (tankta z 37)
}
function aracAtesSes(T, tr, carp) {
  if (typeof audio === "undefined") return;
  // TNK1/SES6: her silah kendi 10+ sürümlü ElevenLabs sesini çalar (top → tankTop, su → atisSu, uv → isinUv…); torba
  // aynı sürümü art arda çalmaz, aracın perde aralığı (tr.ses.atis) aynı silahı taşıyan araçları da ayırır
  const ad = audio.aracSilahSesAdi ? audio.aracSilahSesAdi(tr.silah) : (tr.silah === "top" ? "tankTop" : "aracAtis");
  const f = audio[ad] || audio.aracAtis;
  if (f) f(carp, tr.ses.atis);
}
function aracAtes() {
  const T = aracTank;
  if (!T || !T.icinde || T.topT > 0 || T.durum !== "surus") return false;
  const tr = aracTr(T);
  if (tr.silah === "uv" || tr.silah === "emme") return false; // sürekli silahlar aracSurekliGuncelle'de
  T.topT = tr.bekleme;
  if (tr.silah === "yumruk") return aracYumruk(T, tr);
  if (tr.silah === "balon") return aracBalonAt(T, tr);
  aracMermiAt(T, tr);
  return true;
}
// Mermi (top, su topu, ışık topu, plazma, güdümlü küre). Tankta davranış değişmez.
function aracMermiAt(T, tr) {
  const m = tr.mermi, tank = tr.silah === "top";
  T.geriT = tank ? 0.22 : 0.1; // geri tepme (namlu geri kayar)
  const u = tank || !tr.ucar ? aracNamluUcu(T) : aracNamluYer(T), d = aracYon(T.taretA);
  aracFx.kabuk.push({ x: u.x, y: u.y, vx: d.x * m.hiz, vy: d.y * m.hiz, omur: m.omur, izT: 0, don: 0, tip: m.tip, hasar: m.taban + m.carpan * aracOyuncuHasari(), alan: m.alan, r: m.r, alanCarpan: m.alanCarpan == null ? 0.6 : m.alanCarpan,
    duvarGec: !!m.duvarGec, guder: m.guder || 0, z: tr.ucar ? (T.yukA || 0) : 0 });
  // TNK1 (kullanıcı, 5 Aralık 2026: "Tankın atışı biraz haşmetli olsun"): büyük namlu alevi, namlu ağzında şok halkası, bol duman ve kıvılcım,
  // daha güçlü sarsıntı ve titreşim
  aracFx.ates.push({ tur: "namlu", x: u.x, y: u.y - (tr.ucar ? (T.yukA || 0) : 0), a: T.taretA, t: 0, omur: tank ? 0.26 : 0.1, olcek: tank ? 1.7 : 1 });
  if (tank) {
    T.geriT = 0.32;
    const az = aracAz();
    aracFx.sok.push({ x: u.x, y: u.y, t: 0, omur: 0.28, r: 52, ince: false, namlu: true }); // namlu şok halkası (isabet değil)
    aracDumanSac(u.x, u.y, 0.95, az ? 5 : 10, T.taretA);
    aracKivilcimSac(u.x, u.y, az ? 8 : 16, 1.3, T.taretA);
  } else aracKivilcimSac(u.x, u.y - (tr.ucar ? (T.yukA || 0) : 0), 3, 0.6, T.taretA);
  aracAtesSes(T, tr, tank ? undefined : 0.55);
  if (typeof aeSarsinti === "function") aeSarsinti(tank ? 0.24 : 0.04, tank ? 4.5 : 1);
  if (tank) navigator.vibrate?.(55);
  return true;
}
// Zeplin: su balonu hedef bölgeye düşer (uçuş boyunca vurmaz, inince geniş alanda patlar)
function aracBalonAt(T, tr) {
  const m = tr.mermi, hedef = T.hedef || (typeof nearestGhost === "function" ? nearestGhost(tr.menzil) : null);
  let hx, hy;
  if (hedef) { hx = hedef.x; hy = hedef.y; }
  else { hx = T.x + Math.cos(T.taretA) * tr.menzil * 0.55; hy = T.y + Math.sin(T.taretA) * tr.menzil * 0.55; }
  const dd = Math.hypot(hx - T.x, hy - T.y);
  if (dd > tr.menzil) { hx = T.x + (hx - T.x) / dd * tr.menzil; hy = T.y + (hy - T.y) / dd * tr.menzil; }
  hx = Math.max(20, Math.min(game.worldW - 20, hx)); hy = Math.max(20, Math.min(game.worldH - 20, hy));
  aracFx.kabuk.push({ x: T.x, y: T.y, x0: T.x, y0: T.y, hx, hy, vx: 0, vy: 0, omur: m.sure, sure: m.sure, izT: 0, don: 0, tip: "balon", hasar: m.taban + m.carpan * aracOyuncuHasari(), alan: m.alan, r: 0,
    alanCarpan: 1, duvarGec: true, tamAlan: true, guder: 0, z: T.yukA || 0 });
  aracAtesSes(T, tr, 0.6);
  if (typeof aeSarsinti === "function") aeSarsinti(0.05, 1.2);
  return true;
}
// Robot yumruğu (YMR1): darbe robotun kendi ortasına değil, menzildeki en yakın hayaletin üstüne (yoksa önüne, kolun ucuna) iner;
// şok dalgası, kıvılcım ve hasar alanı o noktada. İtme robottan dışa doğru (yumruk hayaleti geri savurur).
function aracYumrukYeri(T, tr) {
  const y = tr.yumruk, h = T.hedef && !T.hedef.temassiz && game.ghosts.includes(T.hedef) ? T.hedef : (typeof nearestGhost === "function" ? nearestGhost(tr.menzil) : null);
  if (h) {
    const dx = h.x - T.x, dy = h.y - T.y, d = Math.hypot(dx, dy) || 1, uz = Math.max(y.uzanma * 0.6, Math.min(tr.menzil, d));
    return { x: T.x + dx / d * uz, y: T.y + dy / d * uz, a: Math.atan2(dy, dx), h };
  }
  const yon = aracYon(T.govdeA);
  return { x: T.x + yon.x * y.uzanma, y: T.y + yon.y * y.uzanma, a: T.govdeA, h: null };
}
// ATS2 (kullanıcı, 5 Aralık 2026: "robotun atışını hala anlamadım ne yapıyor ne atıyor?"): robot ROKET YUMRUK fırlatır. Yumruk (🤜) kolundan
// kopar, kabloyla hedefe uçar (yolda hedefi izler), çarptığı yerde şok dalgası + hasar alanı + 3 sn kalan iz bırakır, sonra kola geri döner.
// Hasar, alan ve bekleme değişmedi (YMR1); hasar yalnız ~0,1-0,15 sn'lik uçuş kadar gecikir.
const ARAC_YUMRUK_UCUS = { hiz: 900, enAz: 0.1, donus: 0.35 };
function aracYumruk(T, tr) {
  const y = tr.yumruk, hasar = y.taban + y.carpan * aracOyuncuHasari(), u = aracYumrukYeri(T, tr), kol = aracNamluYer(T);
  T.yumrukT = 0.35; T.geriT = 0.18; T.yumrukA = u.a;
  const sure = Math.max(ARAC_YUMRUK_UCUS.enAz, Math.hypot(u.x - kol.x, u.y - kol.y) / ARAC_YUMRUK_UCUS.hiz);
  aracFx.kabuk.push({ x: kol.x, y: kol.y, x0: kol.x, y0: kol.y, hx: u.x, hy: u.y, hedef: u.h, vx: 0, vy: 0, omur: sure, sure, izT: 0, don: 0, tip: "yumruk", hasar, alan: y.alan, r: 0,
    alanCarpan: 1, duvarGec: true, guder: 0, z: 0, a: u.a });
  aracFx.ates.push({ tur: "namlu", x: kol.x, y: kol.y, a: u.a, t: 0, omur: 0.12, olcek: 0.7 });
  aracAtesSes(T, tr, 0.6);
  if (aracRn() < 0.35) aracRobotSes(); // ARS1: yumruk anında robotun kendi sesi
  return true;
}
// Roket yumruk çarptı: hasar alanı, itme, şok dalgası ve kalıcı iz (eski aracYumruk'un vuruş bölümü)
function aracYumrukVur(k) {
  const T = aracTank, tr = T ? aracTr(T) : ARAC_TURLERI.robot, y = tr.yumruk || ARAC_TURLERI.robot.yumruk;
  for (const g of game.ghosts.slice()) {
    if (g.temassiz) continue;
    const d = Math.hypot(g.x - k.x, g.y - k.y);
    if (d > y.alan + g.r) continue;
    aracHayaletVur(g, k.hasar * (1 - 0.35 * Math.min(1, d / y.alan)));
  }
  const ox = T ? T.x : k.x0, oy = T ? T.y : k.y0;
  if (typeof hayaletItmeUygula === "function") { try { hayaletItmeUygula(ox, oy, Math.hypot(k.x - ox, k.y - oy) + y.alan, "bomba"); } catch (_) {} }
  aracFx.sok.push({ x: k.x, y: k.y, t: 0, omur: aracAz() ? 0.5 : 0.9, r: y.alan * 1.3, ince: false });
  aracFx.ates.push({ tur: "vurus", x: k.x, y: k.y, t: 0, omur: 0.5, olcek: 1.1 });
  aracKivilcimSac(k.x, k.y, aracAz() ? 8 : 16, 1.3);
  aracDumanSac(k.x, k.y + 4, 0.8, 4);
  aracIzBirak(k.x, k.y, "yumruk", y.alan);
  if (typeof audio !== "undefined") { const f = audio.yumrukVurus || audio.tankPatlama || audio.aracVurus; if (f) f(audio.yumrukVurus ? undefined : 0.55); } // SES6: yumruğun kendi çarpma sesi
  if (typeof aeSarsinti === "function") aeSarsinti(0.2, 4);
  navigator.vibrate?.(40);
}
function aracKabukPatla(k, hedef) {
  const hasar = k.hasar != null ? k.hasar : ARAC.TOP_TABAN + ARAC.TOP_CARPAN * aracOyuncuHasari();
  const alan = k.alan == null ? ARAC.TOP_ALAN : k.alan, ac = k.alanCarpan == null ? 0.6 : k.alanCarpan;
  const liste = game.ghosts.slice();
  for (const g of liste) {
    if (g.temassiz) continue;
    const d = Math.hypot(g.x - k.x, g.y - k.y);
    if (k.tamAlan) { if (d < alan + g.r) aracHayaletVur(g, hasar * (1 - 0.4 * Math.min(1, d / alan))); }
    else if (g === hedef) aracHayaletVur(g, hasar);
    else if (alan > 0 && ac > 0 && d < alan + g.r) aracHayaletVur(g, hasar * ac);
  }
  if (k.tip === "balon" && typeof hayaletItmeUygula === "function") {
    // VKM1: itme merkezi düşüş noktasından araca doğru 40 px kayar: hayaletler zepline doğru değil, ondan uzağa savrulur
    let ox = k.x, oy = k.y; const T = aracTank;
    if (T) { const dx = T.x - k.x, dy = T.y - k.y, d = Math.hypot(dx, dy); if (d > 1) { const s = Math.min(d, 40) / d; ox += dx * s; oy += dy * s; } }
    try { hayaletItmeUygula(ox, oy, alan + 40, "balon"); } catch (_) {}
  }
  const buyuk = k.tip === "balon" || k.tip === "top";
  if (k.tip === "top") {
    // TNK1 (kullanıcı, 5 Aralık 2026: "bomba sesi olsun"): tank mermisi bomba gibi patlar: ateş topu kareleri, kalın şok halkası,
    // bol kıvılcım ve duman, bomba sesi (tankPatlama; eskiden metal tıngırtısı aracVurus çalıyordu)
    const az = aracAz();
    aracFx.ates.push({ tur: "vurus", x: k.x, y: k.y, t: 0, omur: 0.55, olcek: 1.8 });
    aracFx.ikiz.push({ x: k.x, y: k.y + 4, bekle: 0, t: 0, omur: 0.75, olcek: 0.42 });
    aracFx.sok.push({ x: k.x, y: k.y, t: 0, omur: 0.4, r: Math.max(alan, 40) * 1.5, ince: false });
    aracKivilcimSac(k.x, k.y, az ? 9 : 18, 1.4);
    aracDumanSac(k.x, k.y, 1.0, az ? 4 : 8);
    if (typeof audio !== "undefined") { if (audio.tankPatlama) audio.tankPatlama(); else if (audio.aracVurus) audio.aracVurus(); }
    if (typeof aeSarsinti === "function") aeSarsinti(0.2, 4);
    aracIzBirak(k.x, k.y, "top", Math.max(alan, 40) * 1.1);
    return;
  }
  aracFx.ates.push({ tur: "vurus", x: k.x, y: k.y, t: 0, omur: buyuk ? 0.4 : 0.25, olcek: buyuk ? 1 : 0.55 });
  if (alan > 0) aracFx.sok.push({ x: k.x, y: k.y, t: 0, omur: 0.3, r: alan * 1.1, ince: true });
  aracKivilcimSac(k.x, k.y, buyuk ? 9 : 4, 1);
  if (buyuk) aracDumanSac(k.x, k.y, 0.6, 3);
  aracIzBirak(k.x, k.y, k.tip, Math.max(alan, 24) * (buyuk ? 1 : 0.9));
  if (typeof audio !== "undefined" && audio.aracVurus) audio.aracVurus();
  if (typeof aeSarsinti === "function") aeSarsinti(buyuk ? 0.1 : 0.03, buyuk ? 2.5 : 1);
}
function aracKabuklariGuncelle(dt) {
  for (let i = aracFx.kabuk.length - 1; i >= 0; i--) {
    const k = aracFx.kabuk[i];
    k.izT += dt; k.don += dt * 14;
    if (k.z > 0 && k.tip !== "balon") k.z = Math.max(0, k.z - dt * 160);
    if (k.tip === "yumruk") { // ATS2: roket yumruk hedefe uçar (hedefi izler), çarpınca vurur, sonra kola döner
      const T = aracTank;
      if (k.geri) {
        k.omur -= dt; const kol = T ? aracNamluYer(T) : { x: k.x0, y: k.y0 }, u = Math.min(1, 1 - k.omur / k.sure);
        k.x = k.hx + (kol.x - k.hx) * u; k.y = k.hy + (kol.y - k.hy) * u; k.x0 = kol.x; k.y0 = kol.y;
        if (k.omur <= 0) aracFx.kabuk.splice(i, 1);
        continue;
      }
      if (k.hedef && game.ghosts.includes(k.hedef) && T) { // hedef kaçarsa izler (menzil içinde)
        const dx = k.hedef.x - T.x, dy = k.hedef.y - T.y, d = Math.hypot(dx, dy) || 1, uz = Math.min(aracTr(T).menzil, d);
        k.hx = T.x + dx / d * uz; k.hy = T.y + dy / d * uz;
      }
      if (T) { const kol = aracNamluYer(T); k.x0 = kol.x; k.y0 = kol.y; }
      k.omur -= dt; const u = Math.min(1, 1 - k.omur / k.sure);
      k.x = k.x0 + (k.hx - k.x0) * u; k.y = k.y0 + (k.hy - k.y0) * u; k.a = Math.atan2(k.hy - k.y0, k.hx - k.x0);
      if (k.omur <= 0) { k.x = k.hx; k.y = k.hy; aracYumrukVur(k); k.geri = true; k.omur = k.sure = ARAC_YUMRUK_UCUS.donus; }
      continue;
    }
    if (k.tip === "balon") { // yay çizerek hedef noktaya iner; uçarken kimseye değmez
      k.omur -= dt; const u = Math.min(1, 1 - k.omur / k.sure);
      k.x = k.x0 + (k.hx - k.x0) * u; k.y = k.y0 + (k.hy - k.y0) * u;
      if (k.omur <= 0) { aracFx.kabuk.splice(i, 1); k.x = k.hx; k.y = k.hy; aracKabukPatla(k, null); }
      continue;
    }
    const hiz0 = Math.hypot(k.vx, k.vy) || 1;
    if (k.guder > 0 && game.ghosts) { // güdümlü: en yakın hayalete döner
      let en = null, enD = 420;
      for (const g of game.ghosts) { if (g.temassiz) continue; const d = Math.hypot(g.x - k.x, g.y - k.y); if (d < enD) { en = g; enD = d; } }
      if (en) {
        const a = Math.atan2(k.vy, k.vx), f = aracAciFark(a, Math.atan2(en.y - k.y, en.x - k.x)), ad = Math.max(-k.guder * dt, Math.min(k.guder * dt, f));
        k.vx = Math.cos(a + ad) * hiz0; k.vy = Math.sin(a + ad) * hiz0;
      }
    }
    const adim = Math.max(1, Math.ceil(hiz0 * dt / 12)), h = dt / adim, hr = k.r == null ? 9 : k.r;
    let patladi = false, hedef = null;
    for (let s = 0; s < adim && !patladi; s++) {
      k.x += k.vx * h; k.y += k.vy * h; k.omur -= h;
      for (const g of game.ghosts) {
        if (g.temassiz) continue;
        if (Math.hypot(g.x - k.x, g.y - k.y) < g.r + hr) { hedef = g; patladi = true; break; }
      }
      if (!patladi && !k.duvarGec && typeof collidesWalls === "function" && collidesWalls(k.x, k.y, 4)) patladi = true;
      if (!patladi && k.omur <= 0) patladi = true;
    }
    if (k.izT >= 0.022) { k.izT = 0; if (k.tip === "top") { aracDumanSac(k.x, k.y, 0.3, 1); if (!aracAz()) aracKivilcimSac(k.x, k.y, 1, 0.5, Math.atan2(k.vy, k.vx) + Math.PI); } }
    if (patladi) { aracFx.kabuk.splice(i, 1); aracKabukPatla(k, hedef); }
  }
}
// Sürekli silahlar (ışık cipinin UV ışını, vakum kamyonunun emme hunisi). aktif: ışın bu karede açık mı.
// Koni içindeki hayalete her 0,2 sn'de bir hasar (dps × 0,2; boss çarpanı aracHayaletVur'da), UV yavaşlatır, emme çeker.
function aracSurekliGuncelle(dt, T, tr, aktif, now) {
  const sol = tr.silah === "uv";
  const P = sol ? tr.uv : tr.emme;
  // ATS2: açılan ışın en az ARAC_IZ.ISIN_MIN sn açık kalır (araçtan inince ya da araç patlayınca hemen kapanır); uzayarak açılır, kısalarak kapanır
  const surucu = T.icinde && T.durum === "surus";
  T.isinKalan = surucu ? Math.max(0, (T.isinKalan || 0) - dt) : 0;
  if (aktif && !T.isinAktif) T.isinKalan = ARAC_IZ.ISIN_MIN;
  aktif = surucu && (aktif || T.isinKalan > 0);
  T.isinFade = aktif ? Math.min(1, T.isinFade + dt / ARAC_IZ.ISIN_AC) : Math.max(0, T.isinFade - dt / ARAC_IZ.ISIN_KAPA);
  T.isinAktif = aktif;
  if (!aktif) { T.tikT = 0; return; }
  T.isinT = (T.isinT || 0) + dt;
  T.tikT -= dt;
  const tik = T.tikT <= 0;
  if (tik) T.tikT += 0.2;
  const u = aracNamluYer(T), yar = P.koni * Math.PI / 360;
  const dps = P.dps + P.carpan * aracOyuncuHasari();
  let vurulan = 0;
  for (const g of game.ghosts.slice()) {
    if (g.temassiz || !(g.hp > 0)) continue;
    const dx = g.x - u.x, dy = g.y - u.y, d = Math.hypot(dx, dy);
    if (d > tr.menzil + g.r) continue;
    const sap = d > g.r ? Math.asin(Math.min(1, g.r / d)) : Math.PI;   // hayaletin açısal genişliği
    if (Math.abs(aracAciFark(T.taretA, Math.atan2(dy, dx))) > yar + sap) continue;
    vurulan++;
    g._aracYavasSon = now + 300;                                      // game.js: hiz × 0,5
    if (!sol) {
      // emme: ağıza çeker (duvara girmez); boss çekilmez, elit yarı güçle
      if (!g.isBoss && !(g.frozenUntil > now)) {
        const adim = P.cek * (g.elit ? 0.5 : 1) * dt, dd = Math.max(1, d), ox = g.x, oy = g.y;
        let yol = Math.min(adim, Math.max(0, d - P.agiz * 0.5));
        // VKM1: yutulamayacak güçlü hayalet aracın temas mesafesine çekilmez (ağzın önünde durur; yoksa aracı içeriden vurur)
        if (!(g.hp <= P.yutHp + P.yutCarpan * aracOyuncuHasari())) {
          const sinir = Math.max(1, tr.r - 6) + (g.r || 0) + 6, dT = Math.hypot(g.x - T.x, g.y - T.y);
          if (dT - yol < sinir) yol = Math.max(0, Math.min(yol, dT - sinir));
        }
        const mx = -dx / dd * yol, my = -dy / dd * yol;
        if (!(typeof collidesWalls === "function" && collidesWalls(ox + mx, oy, g.r))) g.x = ox + mx;
        if (!(typeof collidesWalls === "function" && collidesWalls(g.x, oy + my, g.r))) g.y = oy + my;
      }
      // ağza ulaşan zayıf hayalet yutulur
      const d2 = Math.hypot(g.x - u.x, g.y - u.y);
      if (!g.isBoss && d2 <= P.agiz + g.r * 0.4 && g.hp <= P.yutHp + P.yutCarpan * aracOyuncuHasari()) {
        aracFx.ates.push({ tur: "vurus", x: g.x, y: g.y, t: 0, omur: 0.25, olcek: 0.5 });
        aracKivilcimSac(g.x, g.y, 5, 0.7);
        g.hp = 0; aracHayaletVur(g, 0);   // hp ≤ 0 → killGhost (ödüller ve ölüm efekti olağan yolla)
        continue;
      }
    }
    if (tik) aracHayaletVur(g, dps * 0.2);
  }
  T.vurulan = vurulan;
  T.sesT = (T.sesT || 0) - dt;
  if (T.sesT <= 0) { T.sesT = 0.17; aracAtesSes(T, tr, 0.35); }
}

// ---------- parçacık havuzları ----------
function aracDumanSac(x, y, olcek, adet, yonA, uzun) {
  for (let i = 0; i < adet; i++) {
    if (aracFx.duman.length >= 110) aracFx.duman.shift();
    const r = aracRn(), r2 = aracRn();
    const a = yonA != null ? yonA + (r - 0.5) * 1.2 : r * Math.PI * 2;
    if (uzun) { aracFx.duman.push({ x: x + (r2 - 0.5) * 14, y: y + (r - 0.5) * 8, vx: (r2 - 0.5) * 14, vy: -10 - r * 10, t: 0, omur: ARAC_IZ.DUMAN + r * 0.8, s0: olcek * 0.6, s1: olcek * 1.7, a: 0.55, koyu: 0 }); continue; }
    aracFx.duman.push({ x: x + (r2 - 0.5) * 8, y: y + (r - 0.5) * 8, vx: Math.cos(a) * 26 * r2, vy: Math.sin(a) * 26 * r2 - 24, t: 0, omur: 0.7 + r * 0.7, s0: olcek * 0.5, s1: olcek * 1.2, a: 0.7, koyu: 0 });
  }
}
function aracKivilcimSac(x, y, adet, guc, yonA) {
  for (let i = 0; i < adet; i++) {
    if (aracFx.kivilcim.length >= 80) aracFx.kivilcim.shift();
    const r = aracRn(), r2 = aracRn();
    const a = yonA != null ? yonA + (r - 0.5) * 1.6 : r * Math.PI * 2;
    const hiz = (110 + r2 * 220) * guc;
    aracFx.kivilcim.push({ x, y, z: 6, vx: Math.cos(a) * hiz, vy: Math.sin(a) * hiz, vz: 120 + r * 160, t: 0, omur: 0.35 + r2 * 0.4, s: 0.18 + r * 0.2 });
  }
}

// ---------- ana güncelleme ----------
function aracGuncelle(dt, now) {
  const T = aracTank;
  aracGuncel.dt = dt; aracGuncel.now = now;
  aracEfektleriGuncelle(dt);
  if (game.ghosts) aracKabuklariGuncelle(dt);
  if (!T || !game.running) { aracHudGuncelle(); aracSesGuncelle(0, false); return; }
  if (game.paused) return;
  T.vurusT = Math.max(0, T.vurusT - dt);
  T.topT = Math.max(0, T.topT - dt);
  T.geriT = Math.max(0, T.geriT - dt);
  T.vurusParla = Math.max(0, T.vurusParla - dt);
  aracGecisGuncelle(T, dt); // KTR2
  if (T.durum === "patliyor") { aracPatlamaGuncelle(dt); aracHudGuncelle(); aracSesGuncelle(0, false); return; }
  if (T.icinde && game.player.dead) aracOyuncuyuGeriVer(true), T.durum = "park";
  // dayanım: içinde olmak dayanımı azaltmaz, yalnız isabet düşürür (aracHasarYut). Tek kendiliğinden azalma YANMA: dayanım ateş eşiğinin
  // altına inince (ateş görseli ve alarm başladığı an) binilmiş tank, içinde olsun olmasın, YANMA_SURE sn'de tükenir. Duman eşiği yalnız görsel.
  const tr = aracTr(T);
  const yaniyor = T.hp / T.maxHp < ARAC.ATES_ESIK;
  if (T.bindi && yaniyor) T.hp -= (ARAC.ATES_ESIK * T.maxHp / ARAC.YANMA_SURE) * dt;
  // uçan araç: biniliyken yükselir, inince alçalır; pervane/etek/bacak animasyon fazları
  if (tr.ucar) T.yukA += ((T.icinde ? tr.yuk : 0) - T.yukA) * Math.min(1, 3.5 * dt);
  T.pervaneA += dt * (T.icinde ? 34 : 6) * (tr.ucar ? 1 : 0.6); T.etekFaz += dt * 7;
  T.yumrukT = Math.max(0, (T.yumrukT || 0) - dt);
  // uyarı eşikleri
  const sev = aracHasarSeviyesi(aracOran());
  if (sev >= 1 && !T.ilkDuman) { T.ilkDuman = true; }
  if (sev >= 2 && !T.uyar15) {
    T.uyar15 = true;
    if (T.icinde && typeof showToast === "function") showToast(tr.kod === "tank" ? t("Tank yanıyor!") : t("Araç yanıyor!"));
  }
  T.seviye = sev;
  if (sev >= 1) {
    T.dumanT -= dt;
    if (T.dumanT <= 0) {
      T.dumanT = sev >= 2 ? 0.07 : 0.13;
      const ar = aracYon(T.govdeA + Math.PI);
      const dm = { x: T.x + ar.x * 18, y: T.y + ar.y * 18 - 26 - (T.yukA || 0) };
      aracDumanSac(dm.x, dm.y, sev >= 2 ? 1.1 : 0.85, 1);
      const son = aracFx.duman[aracFx.duman.length - 1]; if (son) { son.koyu = 1; son.vy -= 22; son.omur += 0.5; }
      if (sev >= 2 && aracRn() < 0.45) aracKivilcimSac(dm.x, dm.y + 6, 2, 0.8);
    }
  }
  if (sev >= 2 && (T.icinde || T.bindi)) {
    aracSes.alarmT -= dt;
    if (aracSes.alarmT <= 0) { aracSes.alarmT = 1.0; if (T.icinde && typeof audio !== "undefined" && audio.aracAlarm) audio.aracAlarm(); }
  }
  T.kararma = Math.min(1, Math.max(0, (1 - aracOran()) * 1.25));
  if (T.hp <= 0) { aracPatlat(); aracHudGuncelle(); return; }
  if (T.icinde) aracSur(dt, now);
  else { T.hiz = 0; T.vx = T.vy = 0; T.yuruK = Math.max(0, (T.yuruK || 0) - dt / ARAC_ROBOT_YURUYUS.durus); if (T.isinAktif || T.isinFade > 0) aracSurekliGuncelle(dt, T, tr, false, now); }
  // egzoz dumanı
  if (T.icinde) {
    T.egzozT -= dt;
    if (T.egzozT <= 0) {
      T.egzozT = Math.abs(T.hiz) > 20 ? 0.09 : 0.26;
      const L = aracEgzoz(T);
      aracDumanSac(L.x, L.y, Math.abs(T.hiz) > 20 ? 0.45 : 0.3, 1, T.govdeA + Math.PI);
      const son = aracFx.duman[aracFx.duman.length - 1]; if (son) { son.a = 0.45; son.koyu = 0; }
    }
  }
  aracHudGuncelle();
  aracSesGuncelle(T.icinde ? Math.abs(T.hiz) : 0, T.icinde);
}
function aracEgzoz(T) {
  const tr = aracTr(T), e = tr.egzoz, o = tr.olcek;
  const f = aracYon(T.govdeA), sol = { x: Math.sin(T.govdeA), y: -Math.cos(T.govdeA) };
  return { x: T.x + f.x * e.x * o + sol.x * e.l * o, y: T.y + f.y * e.x * o + sol.y * e.l * o + e.dy - (T.yukA || 0) };
}

function aracGirdi() {
  let dx = game.inputDir ? game.inputDir.x : 0, dy = game.inputDir ? game.inputDir.y : 0;
  const kb = typeof readKeyboardInput === "function" ? readKeyboardInput() : null;
  if (kb) { dx = kb.x; dy = kb.y; }
  if (game.menude) { dx = 0; dy = 0; }
  return { x: dx, y: dy, mag: Math.hypot(dx, dy) };
}

// KTR2 (22 Ara 2026, kullanıcı: "araçlara binmeleri, araç hareketleri"): gövde sabit hızla dönüp birden durmaz; dönüş hızı kısa
// sürede artar, hedefe yaklaşırken azalır. Süzülen araç yön verilmeyince ARAC_FREN katı hızla yavaşlar (hoverkraft 2,2 sn kayıyordu).
const ARAC_FREN = 1.7;
function aracGovdeDon(T, tr, hedefA, dt) {
  const fark = aracAciFark(T.govdeA, hedefA);
  const hedefV = Math.max(-tr.donus, Math.min(tr.donus, fark * 8));
  T.donV = (T.donV || 0) + (hedefV - (T.donV || 0)) * Math.min(1, 14 * dt);
  const adim = T.donV * dt;
  T.govdeA += Math.abs(adim) > Math.abs(fark) ? fark : adim;
  return fark;
}

// Binme / inme atlayışı (yalnız çizim; kural aynı karede işler): avcı bulunduğu yerden araca bir yay çizerek atlar, inerken yere atlar.
const ARAC_GECIS_SURE = 0.32;
function aracGecisBasla(yon, x, y, z) {
  const T = aracTank;
  if (!T || aracAz()) return;
  T.gecis = { yon, x, y, z, t: 0 };
  if (yon < 0) T.yayT = 0.26;
}
function aracGecisGuncelle(T, dt) {
  T.yayT = Math.max(0, (T.yayT || 0) - dt);
  if (!T.gecis) return;
  T.gecis.t += dt;
  if (T.gecis.t >= ARAC_GECIS_SURE) { if (T.gecis.yon > 0) T.yayT = 0.26; T.gecis = null; } // araca konunca gövde esner
}
// Avcının araçtaki yeri yerden ne kadar yukarıda: sürücü koltuğu (render'daki ayak payıyla), jet ya da kapalı aracın üst kapağı
function aracKoltukYuk(T) {
  const P = game.player, b = aracBinici(T), ol = b && b.olcek > 0 ? b.olcek : 1;
  if (b) return aracOyuncuYuk() + (typeof ayakY === "function" ? ayakY(P.charKey, P.costumeIdx, 0.7 * ol) : 0);
  return (T.yukA || 0) + (aracTr(T).oyuncuGorunur ? 0 : ARAC_KAPAK);
}
const ARAC_KAPAK = 30;
// Atlayan avcının ekran yeri ({x, y, olcek}) ya da null
function aracGecisPoz() {
  const T = aracTank, P = game.player, G = T && T.gecis;
  if (!G || !P || P.dead || T.durum === "patliyor") return null;
  const k = Math.min(1, G.t / ARAC_GECIS_SURE), e = k * k * (3 - 2 * k), b = aracBinici(T), son = G.son ? G.son : b && b.olcek ? b.olcek : aracTr(T).oyuncuGorunur ? 1 : 0.5;
  const hx = G.yon > 0 && !b ? T.x : P.x, hy = G.yon > 0 && !b ? T.y : P.y, hz = G.yon > 0 ? aracKoltukYuk(T) : 0;
  return { x: G.x + (hx - G.x) * e, y: G.y + (hy - G.y) * e - (G.z + (hz - G.z) * e) - 26 * Math.sin(Math.PI * k), olcek: G.yon > 0 ? 1 + (son - 1) * e : son + (1 - son) * e };
}

function aracSur(dt, now) {
  const T = aracTank, P = game.player, tr = aracTr(T);
  const g = aracGirdi();
  let dx, dy;
  if (tr.kayma) {
    // kaygan / süzülen hareket (hoverkraft, uçanlar): hız vektörü hedef hıza ivmeyle yaklaşır; gövde hız yönüne döner
    const hx = g.mag > 0.15 ? g.x / Math.max(1, g.mag) * Math.min(1, g.mag) * tr.hiz : 0, hy = g.mag > 0.15 ? g.y / Math.max(1, g.mag) * Math.min(1, g.mag) * tr.hiz : 0;
    const k = Math.min(1, tr.ivme * (g.mag > 0.15 ? 1 : ARAC_FREN) * dt); // KTR2
    T.vx += (hx - T.vx) * k; T.vy += (hy - T.vy) * k;
    T.hiz = Math.hypot(T.vx, T.vy);
    if (T.hiz < 1) { T.vx = T.vy = 0; T.hiz = 0; }
    if (T.hiz > 12 || g.mag > 0.15) {
      const hedefA = g.mag > 0.15 ? Math.atan2(g.y, g.x) : Math.atan2(T.vy, T.vx);
      aracGovdeDon(T, tr, hedefA, dt); // KTR2
    } else T.donV = 0;
    dx = T.vx * dt; dy = T.vy * dt;
  } else {
    // gövde: hareket yönüne ağır döner; yön farkı büyükken yavaşlar (yerinde dönüş yavaş)
    let hedefHiz = 0;
    if (g.mag > 0.15) {
      const fark = aracGovdeDon(T, tr, Math.atan2(g.y, g.x), dt); // KTR2
      hedefHiz = tr.hiz * Math.min(1, g.mag) * Math.max(0.2, Math.cos(Math.min(Math.abs(fark), Math.PI / 2)));
    } else T.donV = 0;
    T.hiz += (hedefHiz - T.hiz) * Math.min(1, tr.ivme * dt);
    if (Math.abs(T.hiz) < 1) T.hiz = 0;
    const yon0 = aracYon(T.govdeA);
    dx = yon0.x * T.hiz * dt; dy = yon0.y * T.hiz * dt;
  }
  const yon = aracYon(T.govdeA);
  const yavasla = (c) => { T.hiz *= c; if (tr.kayma) { T.vx *= c; T.vy *= c; } };
  const ox = T.x, oy = T.y;
  if (dx || dy) {
    // KPR3: köprü ağzı hunisi (oyuncudakiyle aynı yardımcılar, kopru.js): ağza yakın ve köprü yönünde ilerleyen aracın adımı
    // orta çizgiye doğru bükülür (yandan gidene etki yok; kapalı köprüde yok). Araç gövde yönünde gider, yalnız adım kayar.
    const ao = { x: T.x, y: T.y, r: tr.r, dead: false, kopruOfs: tr.engel && tr.engel.su ? ARAC_KOPRU_ORTA : 0 }; // ATS2
    if (tr.ucar) {
      // uçanlar: yalnız dünya sınırı; eksen eksen dene (engel yok, yavaşlatma yalnız sınırda)
      if (aracYuruyebilir(T.x + dx, T.y + dy, tr.r, tr)) { T.x += dx; T.y += dy; }
      else if (aracYuruyebilir(T.x + dx, T.y, tr.r, tr)) { T.x += dx; yavasla(0.85); if (tr.kayma) T.vy *= 0.3; }
      else if (aracYuruyebilir(T.x, T.y + dy, tr.r, tr)) { T.y += dy; yavasla(0.85); if (tr.kayma) T.vx *= 0.3; }
      else yavasla(0.4);
    } else {
      // KPR4: yer aracı da oyuncu gibi yürür (kopru.js kopruAdimi: huni + engel yüzeyi boyunca kayma + köşe kurtarma). Eskiden eksen eksen
      // denenip her engellenen karede hız %15-60 kırpılıyordu: köprü ağzında ve kıyıda araç kesintisiz yavaşlayıp duruyordu.
      const boy = Math.hypot(dx, dy);
      kopruAdimi(ao, dx, dy, (x, y, r) => !aracYuruyebilir(x, y, r, tr), (x, y, r) => aracEngelMesafesi(tr, x, y, r));
      T.x = ao.x; T.y = ao.y;
      const yol = Math.hypot(T.x - ox, T.y - oy);
      const enAz = tr.hiz * 0.3; // HIZ1: engele sürtünen araç bu hızın altına inmez; yavaş araç köprü ağzında 2 sn takılıyordu
      if (yol < boy * 0.25) { if (T.hiz > enAz) yavasla(0.4); } // gerçekten sıkıştı: yavaşla
      else if (yol < boy * 0.95 && tr.kayma) { // süzülen araç engel boyunca kayar: hız yüzeye paralel
        const v = yol / dt, c = g.mag > 0.15 && v > 1e-6 && v < enAz ? enAz / v : 1;
        T.vx = (T.x - ox) / dt * c; T.vy = (T.y - oy) / dt * c;
      }
    }
  }
  // K5: uçan araç ve hoverkraft kilitli geçidin şeridine dışarıdan giremez; şeridin içinde başlayan araç dışarı çıkabilir
  if ((tr.ucar || !(tr.engel || ARAC_ENGEL_YER).su) && typeof yolculukKapaliGecitSeridi === "function"
      && !yolculukKapaliGecitSeridi(ox, tr.r, oy) && yolculukKapaliGecitSeridi(T.x, tr.r, T.y)) {
    if (aracYuruyebilir(ox, T.y, tr.r, tr)) T.x = ox; else { T.x = ox; T.y = oy; }
    if (tr.kayma) { T.vx = 0; T.hiz = Math.hypot(T.vx, T.vy); } else T.hiz *= 0.4;
  }
  const adim = Math.hypot(T.x - ox, T.y - oy);
  T.tekerA += adim / 5.75 / tr.olcek;
  T.paletFaz += adim / 3.4;
  T.adimFaz += adim / aracRobotAdimPx(tr.olcek);  // ROB2: robot bacak evresi, adım başına 1 (adım uzunluğu modelden: aracRobotAdimPx)
  T.yuruK += Math.max(-dt / ARAC_ROBOT_YURUYUS.durus, Math.min(dt / ARAC_ROBOT_YURUYUS.durus, (adim > 5 * dt ? 1 : 0) - T.yuruK)); // ROB2: yürüyüş genliği (0 = nötr, 1 = tam); dururken 0,15 sn'de nötre
  // palet izi (yalnız tank)
  T.izMesafe += adim;
  if (tr.palet && T.izMesafe >= ARAC.IZ_ARALIK) {
    T.izMesafe = 0;
    aracFx.iz.push({ x: T.x - yon.x * 8, y: T.y - yon.y * 8, a: T.govdeA, t: 0 });
    if (aracFx.iz.length > 90) aracFx.iz.shift();
  }
  // oyuncu araçla birlikte: kamera, hayalet takibi, toplama
  P.x = T.x; P.y = T.y;
  P.facing = T.govdeA;
  // taret: görüştekiler arasında en yakın hayalete döner; yoksa gövde yönüne (robotta silah yok: yumruk her yöne)
  // ENG1: yer aracının düz silahı engelin arkasındaki hayalete kendiliğinden ateş etmez; uçan araç üstten atar, robot yumruğu engeli aşar
  const hedef = typeof nearestGhost === "function" ? nearestGhost(tr.menzil, !tr.ucar && tr.silah !== "yumruk") : null;
  T.hedef = hedef;
  const hA = hedef ? Math.atan2(hedef.y - T.y, hedef.x - T.x) : T.govdeA;
  if (tr.silahDon === false) T.taretA = T.govdeA;
  else if (tr.taretSinir) {
    // HVR1: sınırlı taret. Açılar gövdeye göre ±taretSinir içinde tutulur; dönüş yay içinde doğrusal ilerler (arkadan dolaşmaz)
    const S = tr.taretSinir, tAdim = tr.taretDonus * dt, sik = (v) => Math.max(-S, Math.min(S, v));
    const simdi = sik(aracAciFark(T.govdeA, T.taretA)), hedefB = sik(aracAciFark(T.govdeA, hA));
    T.taretA = T.govdeA + simdi + Math.max(-tAdim, Math.min(tAdim, hedefB - simdi));
  } else {
    const f2 = aracAciFark(T.taretA, hA), tAdim = tr.taretDonus * dt;
    T.taretA += Math.max(-tAdim, Math.min(tAdim, f2));
  }
  if (tr.oyuncuGorunur) { // JET1: jet çantadaki avcı nişan (taret) yönüne bakar; gövde ekseni 3D bakışa çevrilir (aci3d = atan2(x, y))
    P.aci3d = Math.atan2(Math.cos(T.taretA), Math.sin(T.taretA)); P.bakisSol = Math.cos(T.taretA) < 0;
  }
  const bin = aracBinici(T);
  if (bin) { // SUR1: oturan sürücü koltukta (araç + gövde ekseninde ileri kayma); bakış gövde ya da taret yönünde (JET1'in dönüşümü)
    P.x = T.x + Math.cos(T.govdeA) * bin.ileri; P.y = T.y + Math.sin(T.govdeA) * bin.ileri;
    const ba = bin.bakis === "taret" ? T.taretA : T.govdeA;
    P.aci3d = Math.atan2(Math.cos(ba), Math.sin(ba)); P.bakisSol = Math.cos(ba) < 0;
  }
  // atış: ateş düğmesi/Space; ya da türün otomatik kuralı
  const elle = aracAtesBasili || aracAtesIstek || (typeof keys !== "undefined" && keys[" "]);
  const hizali = hedef && Math.abs(aracAciFark(T.taretA, hA)) < 0.12;
  if (tr.silah === "uv" || tr.silah === "emme") {
    // sürekli silah: elle basılıyken ya da namlu hedefe bakıp hedef menzildeyken ışın açık
    aracSurekliGuncelle(dt, T, tr, !!(elle || hizali), now);
  } else if (T.topT <= 0) {
    let oto = false;
    if (tr.oto === "hizali") oto = !!hizali;
    else if (tr.oto === "menzilde") oto = !!hedef;
    else if (tr.oto === "yakin") oto = game.ghosts.some((q) => !q.temassiz && Math.hypot(q.x - T.x, q.y - T.y) < tr.menzil + q.r * 0.5); // YMR1: kolun yettiği yer
    if (elle || oto) aracAtes();
  }
  aracAtesIstek = false;
}

// ---------- infilak ----------
// (x, y)'ye en yakın, yaya için yürünebilir nokta (halka halka arar); bulunamazsa null
function aracGuvenliYer(x, y, r) {
  for (let d = 24; d <= 420; d += 24) for (let k = 0; k < 16; k++) {
    const a = k * Math.PI / 8, nx = x + Math.cos(a) * d, ny = y + Math.sin(a) * d;
    if (aracOyuncuYuruyebilir(nx, ny, r)) return { x: nx, y: ny };
  }
  return null;
}
function aracPatlat() {
  const T = aracTank;
  if (!T || T.durum === "patliyor") return;
  const iceride = T.icinde && game._aracIci;
  T.durum = "patliyor";
  T.patlama = { t: 0, dumanT: 0, ikizler: false, azHareket: aracAz() };
  T.hp = 0;
  const px = T.x, py = T.y, azH = T.patlama.azHareket;
  // 1) oyuncu: içerideyse çıkar (tankın olduğu yerde belirir) ve bir kalp kaybeder; dışarıdaysa hasar yok
  if (iceride) {
    aracOyuncuyuGeriVer(false);
    const P = game.player;
    P.x = px; P.y = py;
    if (!aracOyuncuYuruyebilir(px, py, P.r)) { const yer = aracGuvenliYer(px, py, P.r); if (yer) { P.x = yer.x; P.y = yer.y; } } // uçan araç su/lav/duvar üstünde patladıysa yaya en yakın yürünebilir yere düşer
    if (!P.dead && (P.invuln || 0) <= 0) damagePlayer(); // kalkan/dokunulmazlık kuralları damagePlayer ve invuln'dedir
    if (!P.dead) P.invuln = Math.max(P.invuln || 0, 1.8);
    T.icinde = false;
  }
  // 2) hayaletler: yarıçap içinde ağır hasar (kenarda yarısı), boss'a yarı hasar; itme
  const taban = ARAC.PATLAMA_TABAN + ARAC.PATLAMA_CARPAN * aracOyuncuHasari();
  for (const g of game.ghosts.slice()) {
    if (g.temassiz) continue;
    const d = Math.hypot(g.x - px, g.y - py);
    if (d > ARAC.PATLAMA_R + g.r) continue;
    const k = 1 - 0.5 * Math.min(1, d / ARAC.PATLAMA_R);
    aracHayaletVur(g, taban * k);
  }
  if (typeof hayaletItmeUygula === "function") { try { hayaletItmeUygula(px, py, ARAC.PATLAMA_R, "bomba"); } catch (_) {} }
  // 3) görsel ve ses
  aracFx.sok.push({ x: px, y: py, t: 0, omur: azH ? 0.5 : 0.85, r: ARAC.PATLAMA_R * 1.25, ince: false });
  aracFx.yanik.push({ x: px, y: py, t: 0, omur: 10, boy: ARAC.PATLAMA_R * 1.15 }); // bomba izi kuralı: 10 sn, son 4 sn solar, alfa ≤0,45
  aracFx.parlama.push({ x: px, y: py, t: 0, omur: azH ? 0.2 : 0.3 });
  aracFx.ates.push({ tur: "top", x: px, y: py, t: 0, omur: azH ? 1.0 : 1.55, olcek: 1 });
  if (!azH) {
    // enkaz: taret (3D, havaya fırlar, takla atar), parçalar, palet, kıvılcım yağmuru
    const trP = aracTr(T);
    if (trP.silahDon !== false && !trP.ucar) aracFx.taret = { tur: T.tur || "tank", x: px, y: py, z: 0, vx: (aracRn() - 0.5) * 120, vy: (aracRn() - 0.5) * 90, vz: 560, don: 0, vdon: 5 + aracRn() * 3, a: T.taretA, t: 0, omur: 1.6 };
    const parcaAd = ["arac-parca-1", "arac-parca-2", "arac-parca-3", "arac-parca-2", "arac-palet", "arac-parca-3", "arac-parca-1"];
    for (let i = 0; i < parcaAd.length; i++) {
      const a = (i / parcaAd.length) * Math.PI * 2 + aracRn() * 0.7, hiz = 130 + aracRn() * 200;
      aracFx.parca.push({ img: parcaAd[i], x: px, y: py, z: 10, vx: Math.cos(a) * hiz, vy: Math.sin(a) * hiz * 0.85, vz: 340 + aracRn() * 300, rot: aracRn() * 6.28, vr: (aracRn() - 0.5) * 16, s: 0.3 + aracRn() * 0.22, t: 0, omur: 1.3 + aracRn() * 0.5 });
    }
    aracKivilcimSac(px, py, 40, 2.2);
    for (let i = 0; i < 6; i++) {
      const a = aracRn() * Math.PI * 2, d = 20 + aracRn() * 60;
      aracFx.ikiz.push({ x: px + Math.cos(a) * d, y: py + Math.sin(a) * d * 0.8, bekle: 0.12 + i * 0.09, t: 0, omur: 1.0, olcek: 0.4 + aracRn() * 0.25 });
    }
    for (let i = 0; i < 5; i++) aracFx.alev.push({ x: px + (aracRn() - 0.5) * 70, y: py + (aracRn() - 0.5) * 40, t: 0, omur: 0.8 + aracRn() * 0.6, s: 0.45 + aracRn() * 0.3, bekle: aracRn() * 0.25 });
    if (typeof aeSarsinti === "function") aeSarsinti(0.55, 11);
    if (typeof aeParlama === "function") aeParlama(0.22, "255, 240, 190");
  } else {
    aracKivilcimSac(px, py, 8, 1);
  }
  if (typeof audio !== "undefined" && audio.aracInfilak) audio.aracInfilak();
  navigator.vibrate?.([60, 30, 120]);
  aracSesDurdur();
  game._aracIci = false;
  aracHudGizle();
}
function aracPatlamaGuncelle(dt) {
  const T = aracTank, p = T.patlama;
  p.t += dt;
  // duman sütunu: 0.2 .. 1.4 sn arası sürekli, yükselir ve yayılır; ardından birkaç sn solar (havuz güncellemesinde)
  if (!p.azHareket && p.t > 0.15 && p.t < 1.45) {
    p.dumanT -= dt;
    while (p.dumanT <= 0) {
      p.dumanT += 0.05;
      if (aracFx.duman.length >= 70) aracFx.duman.shift();
      const r = aracRn(), r2 = aracRn();
      aracFx.duman.push({ x: T.x + (r - 0.5) * 46, y: T.y - 10 + (r2 - 0.5) * 20, vx: (r - 0.5) * 22, vy: -(48 + r2 * 56), t: 0, omur: 2.6 + r2 * 1.4, s0: 0.7, s1: 2.0 + r * 0.8, a: 0.85, koyu: 1 });
    }
  }
  if (p.t >= ARAC.PATLAMA_SURE + 0.1 && !aracFx.ates.some((e) => e.tur === "top")) {
    aracTank = null;       // tank gitti; havuzdaki duman, leke ve enkaz kendi ömrünce sürer
  }
}

// ---------- efekt havuzları ----------
function aracEfektleriGuncelle(dt) {
  const F = aracFx;
  for (let i = F.iz.length - 1; i >= 0; i--) { F.iz[i].t += dt; if (F.iz[i].t > 7) F.iz.splice(i, 1); }
  for (let i = F.yanik.length - 1; i >= 0; i--) { F.yanik[i].t += dt; if (F.yanik[i].t > F.yanik[i].omur) F.yanik.splice(i, 1); }
  for (let i = F.sok.length - 1; i >= 0; i--) { F.sok[i].t += dt; if (F.sok[i].t > F.sok[i].omur) F.sok.splice(i, 1); }
  for (let i = F.hale.length - 1; i >= 0; i--) { F.hale[i].t += dt; if (F.hale[i].t > F.hale[i].omur) F.hale.splice(i, 1); }
  for (let i = F.ates.length - 1; i >= 0; i--) { F.ates[i].t += dt; if (F.ates[i].t > F.ates[i].omur) F.ates.splice(i, 1); }
  for (let i = F.parlama.length - 1; i >= 0; i--) { F.parlama[i].t += dt; if (F.parlama[i].t > F.parlama[i].omur) F.parlama.splice(i, 1); }
  for (let i = F.ikiz.length - 1; i >= 0; i--) { const e = F.ikiz[i]; if (e.bekle > 0) e.bekle -= dt; else { e.t += dt; if (e.t > e.omur) F.ikiz.splice(i, 1); } }
  for (let i = F.alev.length - 1; i >= 0; i--) { const e = F.alev[i]; if (e.bekle > 0) e.bekle -= dt; else { e.t += dt; if (e.t > e.omur) F.alev.splice(i, 1); } }
  for (let i = F.duman.length - 1; i >= 0; i--) {
    const e = F.duman[i]; e.t += dt; e.x += e.vx * dt; e.y += e.vy * dt; e.vx *= 1 - 0.8 * dt; e.vy *= 1 - 0.6 * dt;
    if (e.t > e.omur) F.duman.splice(i, 1);
  }
  for (let i = F.kivilcim.length - 1; i >= 0; i--) {
    const e = F.kivilcim[i]; e.t += dt; e.x += e.vx * dt; e.y += e.vy * dt; e.z += e.vz * dt; e.vz -= 700 * dt; e.vx *= 1 - 1.4 * dt; e.vy *= 1 - 1.4 * dt;
    if (e.z < 0) { e.z = 0; e.vz = 0; }
    if (e.t > e.omur) F.kivilcim.splice(i, 1);
  }
  for (let i = F.parca.length - 1; i >= 0; i--) {
    const e = F.parca[i]; e.t += dt; e.x += e.vx * dt; e.y += e.vy * dt; e.z += e.vz * dt; e.vz -= 900 * dt; e.rot += e.vr * dt;
    if (e.z < 0) { e.z = 0; e.vz *= -0.35; e.vx *= 0.6; e.vy *= 0.6; e.vr *= 0.6; if (Math.abs(e.vz) < 40) e.vz = 0; }
    if (e.t > e.omur) F.parca.splice(i, 1);
  }
  if (F.taret) {
    const e = F.taret; e.t += dt; e.x += e.vx * dt; e.y += e.vy * dt; e.z += e.vz * dt; e.vz -= 1000 * dt; e.don += e.vdon * dt;
    if (e.z < 0) { e.z = 0; if (e.vz < -160) { e.vz *= -0.3; e.vx *= 0.5; e.vy *= 0.5; e.vdon *= 0.4; } else { e.vz = 0; e.vx = e.vy = 0; e.vdon = 0; } }
    if (e.t > e.omur) F.taret = null;
  }
}

// ---------- çizim ----------
function aracImg(ad) { return typeof gorsel === "function" ? gorsel(ad) : null; }
function aracSprite(ctx, ad, x, y, boy, alfa, don) {
  const im = aracImg(ad);
  if (!im) return false;
  const o = boy / Math.max(im.naturalWidth || im.width, im.naturalHeight || im.height);
  const w = (im.naturalWidth || im.width) * o, h = (im.naturalHeight || im.height) * o;
  ctx.save();
  ctx.translate(x, y);
  if (don) ctx.rotate(don);
  ctx.globalAlpha = Math.max(0, Math.min(1, alfa == null ? 1 : alfa));
  ctx.drawImage(im, -w / 2, -h / 2, w, h);
  ctx.restore();
  return true;
}

// Yer katmanı: palet izleri, yanık lekeler, şok halkaları. Oyuncudan, hayaletlerden ve altından önce çizilir (hiçbirini örtmez).
function aracZeminCiz(ctx) {
  const F = aracFx;
  if (!F.iz.length && !F.yanik.length && !F.sok.length && !F.hale.length) return;
  const cam = game.camera, W = game.W, H = game.H;
  const gor = (x, y, pay) => x > cam.x - pay && x < cam.x + W + pay && y > cam.y - pay && y < cam.y + H + pay;
  ctx.save();
  for (const e of F.yanik) {
    if (!gor(e.x, e.y, 260)) continue;
    const a = Math.min(1, e.t / 0.12) * 0.45 * Math.max(0, Math.min(1, (e.omur - e.t) / (e.kucuk ? 1.5 : 4)));
    if (e.islak) { // ATS2: su ve balon isabetinde yerde ıslaklık (yanık değil)
      ctx.globalAlpha = a * 1.3; ctx.fillStyle = "rgba(30,110,170,0.55)"; ctx.beginPath(); ctx.ellipse(e.x, e.y + 4, e.boy * 0.95, e.boy * 0.7, 0, 0, 6.283); ctx.fill();
      ctx.globalAlpha = a; ctx.fillStyle = "rgba(150,220,255,0.6)"; ctx.beginPath(); ctx.ellipse(e.x - e.boy * 0.2, e.y, e.boy * 0.3, e.boy * 0.18, -0.3, 0, 6.283); ctx.fill();
      continue;
    }
    if (!aracSprite(ctx, "arac-yanik", e.x, e.y + 4, e.boy * 1.75, a, 0)) {
      ctx.globalAlpha = a * 0.6; ctx.fillStyle = "#1f1308"; ctx.beginPath(); ctx.ellipse(e.x, e.y + 4, e.boy * 0.8, e.boy * 0.62, 0, 0, 6.283); ctx.fill();
    }
  }
  const im = aracImg("arac-palet");
  for (const e of F.iz) {
    if (!gor(e.x, e.y, 80)) continue;
    const a = Math.min(1, (7 - e.t) / 3) * 0.5;
    ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(e.a); ctx.globalAlpha = Math.max(0, a);
    if (im) ctx.drawImage(im, -24, -28, 48, 56);
    else { ctx.fillStyle = "#3b2a1a"; ctx.fillRect(-12, -26, 24, 9); ctx.fillRect(-12, 17, 24, 9); }
    ctx.restore();
  }
  // ATS2: isabet halesi: 0,5 sn'de büyüyerek açılır, nabız gibi atar, son 1,2 sn'de küçülerek kapanır (≥3 sn görünür)
  for (const e of F.hale) {
    if (!gor(e.x, e.y, e.r + 40)) continue;
    const ac = Math.min(1, e.t / 0.5), kapa = Math.max(0, Math.min(1, (e.omur - e.t) / 1.2)), g = Math.min(ac, kapa);
    const r = e.r * (0.35 + 0.65 * (1 - Math.pow(1 - ac, 3))) * (0.6 + 0.4 * kapa), nabiz = 0.8 + 0.2 * Math.sin(e.t * 9), [cr, cg, cb] = e.renk;
    ctx.save(); ctx.translate(e.x, e.y + 6); ctx.scale(1, 0.82); ctx.globalCompositeOperation = "lighter";
    const gr = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
    gr.addColorStop(0, `rgba(${cr},${cg},${cb},${0.42 * g * nabiz})`); gr.addColorStop(0.7, `rgba(${cr},${cg},${cb},${0.16 * g})`); gr.addColorStop(1, `rgba(${cr},${cg},${cb},0)`);
    ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(0, 0, r, 0, 6.283); ctx.fill();
    ctx.globalAlpha = 0.85 * g; ctx.strokeStyle = `rgb(${cr},${cg},${cb})`; ctx.lineWidth = 2 + 3 * g * nabiz; ctx.beginPath(); ctx.arc(0, 0, r, 0, 6.283); ctx.stroke();
    ctx.restore();
  }
  for (const e of F.sok) {
    if (!gor(e.x, e.y, e.r + 40)) continue;
    const k = e.t / e.omur, r = e.r * (0.18 + 0.82 * (1 - Math.pow(1 - k, 3)));
    const a = (1 - k) * (e.ince ? 0.6 : 0.9);
    ctx.save(); ctx.translate(e.x, e.y + 6); ctx.scale(1, 0.82);
    ctx.globalAlpha = Math.max(0, a);
    const im2 = aracImg("arac-sok");
    if (im2) ctx.drawImage(im2, -r, -r, r * 2, r * 2);
    else { ctx.strokeStyle = "#fde68a"; ctx.lineWidth = 8 * (1 - k) + 2; ctx.beginPath(); ctx.arc(0, 0, r, 0, 6.283); ctx.stroke(); }
    ctx.restore();
  }
  ctx.restore();
}

// jet çanta sırtta: oyuncu boyuna göre küçültme ve çantanın ayaktan yüksekliği (px). JET1 (4 Aralık 2026, kullanıcının ekran görüntüsü):
// önce k 0.62, dy 30 idi; çanta başın üstünde ayrı bir nesne gibi asılı duruyordu. Artık sırtta (omuzdan kalçaya) oturur, bakış yönünün
// tersine kayar (sırt), avcı arkasını dönünce önde çizilir.
// JET2 (12 Aralık 2026, kullanıcı: "jetpack hala biçimsiz"): YEN1'in yeni avcı modelleri ve KMR3'ün 55° kamerasıyla çanta başı örtüyor,
// arkadan bakışta itici yerine askılı yüz görünüyordu. Çanta küçültüldü ve omuzdan bele indirildi (12 avcı × 6 yön ölçüldü); gövdesi
// avcının bakışıyla döner (askılı yüz sırta, iticiler dışarı).
const ARAC_JET_SIRT = { k: 0.46, dy: 0, geri: 8, derin: 3 };
// Bakış yönüne göre çantanın ekran kayması ve önde mi çizileceği (avcı kameraya sırtını dönmüşse çanta önde görünür)
function aracJetSirt(P) {
  const a = P && Number.isFinite(P.aci3d) ? P.aci3d : 0; // aci3d = atan2(x, y): 0 kameraya (aşağı), π uzağa (yukarı)
  return { dx: -Math.sin(a) * ARAC_JET_SIRT.geri, dy: -Math.cos(a) * ARAC_JET_SIRT.derin, onde: Math.cos(a) < -0.25 };
}
function aracJetCiz(ctx, T, tr) {
  const P = game.player, s = aracJetSirt(P);
  ctx.save(); ctx.translate(s.dx, s.dy);
  const a = P && Number.isFinite(P.aci3d) ? P.aci3d : 0; // JET2: aci3d = atan2(x, y) → gövde açısı π/2 − aci3d (aşağı bakınca π/2)
  aracGovdeCiz(ctx, T, (T.yukA || 0) + ARAC_JET_SIRT.dy, { olcek: tr.olcek * ARAC_JET_SIRT.k, govdeA: Math.PI / 2 - a });
  ctx.restore();
}
function aracGolgeCiz(ctx, x, y, r, alfa) {
  ctx.save(); ctx.globalAlpha = alfa; ctx.fillStyle = "#000";
  ctx.beginPath(); ctx.ellipse(x, y + 6, r, r * 0.55, 0, 0, 6.283); ctx.fill(); ctx.restore();
}

// Araç gövdesi (park halinde ve sürerken; oyuncu çizilirken gizlenir). Uçan araçta burada yalnız gölge ve ipucu halkası çizilir;
// gövde en üst katmanda (aracUstCiz → aracGovdeCiz) çizilir ki her şeyin üstünde dursun.
// ek: { olcek, govdeA } — jet çantada çanta oyuncunun sırtında küçük ve kameraya dönük (askılı yüz oyuncuya) çizilir
function aracGovdeCiz(ctx, T, yukselti, ek) {
  const tr = aracTr(T), now = performance.now(), sev = T.seviye || 0;
  const kizil = sev >= 2 ? (Math.floor(now / 160) % 2 ? 0.9 : 0.15) : 0; // uyarı: %15 altında kırmızı yanıp söner
  const kuvvet = T.geriT > 0 ? T.geriT / 0.22 : 0;
  const sal = aracSalinim(T, tr, now);          // uçanlarda hafif süzülme salınımı
  const durum = { govdeA: ek && ek.govdeA != null ? ek.govdeA : T.govdeA, taretA: T.taretA, tekerA: T.tekerA, paletFaz: T.paletFaz, kararma: T.kararma, kizil, taretYok: false, taretOf: null, govdeYok: false, geriTepme: kuvvet * 3.2,
    adimFaz: T.adimFaz, adimK: T.yuruK || 0, adimGen: ARAC_ROBOT_YURUYUS.genlik, adimKaldir: ARAC_ROBOT_YURUYUS.kaldir, yumrukT: T.yumrukT || 0, pervaneA: T.pervaneA || 0, etekFaz: T.etekFaz || 0, hiz: T.hiz, sil: tr.silahDon !== false };
  let cizildi = false;
  const yuk = (typeof kopruYukselti === "function" ? kopruYukselti(T.x, T.y) : 0) + (yukselti || 0) + sal;
  if (yuk) { ctx.save(); ctx.translate(0, -yuk); }
  const yay = T.yayT > 0 ? Math.sin(Math.PI * T.yayT / 0.26) : 0; // KTR2: avcı konunca / atlayınca gövde bir kez esner
  if (yay) { ctx.save(); ctx.translate(T.x, T.y + 14); ctx.scale(1 + 0.05 * yay, 1 - 0.09 * yay); ctx.translate(-T.x, -T.y - 14); }
  if (window.Arac3D && window.Arac3D.hazir) cizildi = window.Arac3D.ciz(ctx, T.x, T.y, (ek && ek.olcek) || tr.olcek, durum, tr.kod);
  if (!cizildi) aracYedekCiz(ctx, T, kizil);
  if (yay) ctx.restore();
  if (yuk) ctx.restore();
  if (T.vurusParla > 0) { ctx.save(); ctx.globalAlpha = T.vurusParla * 2.2; ctx.globalCompositeOperation = "lighter"; ctx.fillStyle = "#ff9d6b"; ctx.beginPath(); ctx.ellipse(T.x, T.y - 6 - yuk, 40, 28, 0, 0, 6.283); ctx.fill(); ctx.restore(); }
}
function aracCiz(ctx) {
  const T = aracTank;
  if (!T) return;
  const cam = game.camera;
  if (T.x < cam.x - 120 || T.x > cam.x + game.W + 120 || T.y < cam.y - 120 || T.y > cam.y + game.H + 120) return;
  const now = performance.now();
  if (T.durum === "patliyor") return; // kopan taret üst katmanda çizilir
  const tr = aracTr(T);
  aracGolgeCiz(ctx, T.x, T.y, tr.golge, tr.ucar ? 0.28 - 0.1 * Math.min(1, (T.yukA || 0) / tr.yuk) : 0.28);
  const halka = () => { // park halinde vurgu halkası (yakınsa binme ipucu)
    if (T.durum === "park" && aracYakin() && !aracAz()) {
      ctx.save(); ctx.globalAlpha = 0.45 + 0.25 * Math.sin(now / 220); ctx.strokeStyle = "#fde047"; ctx.lineWidth = 3; ctx.setLineDash([8, 6]);
      ctx.beginPath(); ctx.ellipse(T.x, T.y + 6, 50, 34, 0, 0, 6.283); ctx.stroke(); ctx.restore();
    }
  };
  if (tr.ucar && tr.oyuncuGorunur && T.icinde) { if (!aracJetSirt(game.player).onde) aracJetCiz(ctx, T, tr); return; } // jet: sırtta, oyuncunun arkasında (oyuncu sonra çizilir); arkası dönükse aracUstCiz önde çizer
  if (tr.ucar && aracBinici(T)) { aracGovdeCiz(ctx, T, T.yukA || 0); return; } // SUR1: sürücülü uçan halı avcıdan önce çizilir (avcı üstte)
  if (tr.ucar) { halka(); return; } // gövde üst katmanda
  // KPR3: geçit köprüsünün kemerinde araç da yükselir (yalnız çizim); köprü zaten aracın altında, araç sonradan çizilir
  aracGovdeCiz(ctx, T, 0);
  halka();
}

// Patlamadan sonra kopan taret (3D); yedekte parça sprite'ı
function aracPatlamaTaretCiz(ctx) {
  const e = aracFx.taret;
  if (!e) return;
  const kod = e.tur || "tank", tr = ARAC_TURLERI[kod] || ARAC_TURLERI.tank;
  aracGolgeCiz(ctx, e.x, e.y, 22 * (1 - Math.min(0.6, e.z / 400)), 0.25);
  const ok = window.Arac3D && window.Arac3D.hazir && window.Arac3D.ciz(ctx, e.x, e.y, tr.olcek, { govdeA: 0, taretA: e.a, tekerA: 0, paletFaz: 0, kararma: 0.7, kizil: 0, taretYok: false, govdeYok: true, taretOf: { x: 0, y: 0, z: e.z / (tr.olcek * 0.75), don: e.don } }, kod);
  if (!ok) aracSprite(ctx, "arac-parca-1", e.x, e.y - e.z, 70, 1, e.don);
}

// DNT-C-2: ctx.roundRect olmayan eski WebView/tarayıcıda düz dikdörtgen (canCubuguCiz'deki korumanın aynısı)
function aracYuvarlakYol(ctx, x, y, w, h, r) {
  if (typeof ctx.roundRect === "function") ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h);
}

// 3D yokken kodla çizilen yedek tank
// GL4: 3D model yüklenene dek (WebGL2 zorunlu; ARC8 kare tablosu kaldırıldı) kısa süre bu basit çizim görünür
function aracYedekCiz(ctx, T, kizil) {
  ctx.save();
  ctx.translate(T.x, T.y); ctx.rotate(T.govdeA);
  ctx.fillStyle = "#374151";
  ctx.beginPath(); aracYuvarlakYol(ctx, -34, -30, 68, 14, 6); ctx.fill(); ctx.beginPath(); aracYuvarlakYol(ctx, -34, 16, 68, 14, 6); ctx.fill(); // DNT-C-2
  ctx.fillStyle = kizil > 0.5 ? "#ef4444" : "#38bdf8"; ctx.strokeStyle = "#1b1030"; ctx.lineWidth = 3;
  ctx.beginPath(); aracYuvarlakYol(ctx, -30, -20, 60, 40, 10); ctx.fill(); ctx.stroke(); // DNT-C-2
  ctx.restore();
  ctx.save();
  ctx.translate(T.x, T.y - 8); ctx.rotate(T.taretA);
  ctx.fillStyle = "#64748b"; ctx.fillRect(4, -4, 40 - T.geriT * 12, 8);
  ctx.fillStyle = kizil > 0.5 ? "#f87171" : "#0ea5e9"; ctx.strokeStyle = "#1b1030"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(0, 0, 15, 0, 6.283); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#fb923c"; ctx.beginPath(); ctx.arc(-4, 0, 5, 0, 6.283); ctx.fill();
  ctx.restore();
}

// Üst katman: duman, ateş, enkaz, kıvılcım, kabuklar, infilak, dayanım çubuğu
function aracUstCiz(ctx) {
  const F = aracFx, T = aracTank, cam = game.camera, now = performance.now();
  const gor = (x, y, pay) => x > cam.x - pay && x < cam.x + game.W + pay && y > cam.y - pay && y < cam.y + game.H + pay;
  // enkaz gölgeleri
  for (const e of F.parca) if (gor(e.x, e.y, 80)) aracGolgeCiz(ctx, e.x, e.y, 10, Math.max(0, 0.25 - e.z / 900));
  // uçan araç gövdesi: her şeyin üstünde (gölge yerde aracCiz'de)
  if (T && T.durum !== "patliyor" && aracTr(T).ucar && !(aracTr(T).oyuncuGorunur && T.icinde) && !aracBinici(T) && gor(T.x, T.y, 120)) aracGovdeCiz(ctx, T, T.yukA || 0); // SUR1: sürücülü halı aracCiz'de
  else if (T && T.durum !== "patliyor" && aracTr(T).oyuncuGorunur && T.icinde && aracJetSirt(game.player).onde && gor(T.x, T.y, 120)) aracJetCiz(ctx, T, aracTr(T)); // JET1: avcının arkası dönük: çanta önde
  aracIsinCiz(ctx, T, now);
  // hasarlı aracın ateşi (< %15): gövdenin üstünde alev dilleri
  if (T && T.durum !== "patliyor" && (T.seviye || 0) >= 2 && gor(T.x, T.y, 80)) {
    for (let i = 0; i < 3; i++) {
      const salinim = Math.sin(now / 90 + i * 2.1);
      const bx = T.x + (i - 1) * 17 - Math.cos(T.govdeA) * 8, by = T.y - 18 - Math.abs(Math.sin(T.govdeA)) * 4 - (T.yukA || 0);
      aracSprite(ctx, "arac-alev", bx + salinim * 2, by - 14, 66 + 10 * salinim, 0.95, salinim * 0.08);
    }
  }
  // duman (koyu olanlar yerdeki ısıyla kararır)
  for (const e of F.duman) {
    if (!gor(e.x, e.y, 120)) continue;
    const k = e.t / e.omur, s = (e.s0 + (e.s1 - e.s0) * Math.min(1, k * 1.4)) * 52;
    const a = e.a * (k < 0.15 ? k / 0.15 : 1 - (k - 0.15) / 0.85);
    if (!aracSprite(ctx, "arac-duman", e.x, e.y, s, a * (e.koyu ? 0.85 : 0.6), e.t * 0.6)) {
      ctx.save(); ctx.globalAlpha = Math.max(0, a * 0.5); ctx.fillStyle = e.koyu ? "#1f2937" : "#9ca3af"; ctx.beginPath(); ctx.arc(e.x, e.y, s * 0.4, 0, 6.283); ctx.fill(); ctx.restore();
    }
  }
  // infilak: ateş topu kare dizisi + ek patlamalar + alev dilleri + parlama
  for (const e of F.ates) {
    if (!gor(e.x, e.y, 320)) continue;
    if (e.tur === "namlu") {
      const k = e.t / e.omur;
      ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(e.a);
      const im = aracImg("arac-namlu");
      if (im) { ctx.globalAlpha = 1 - k; const w = 74 * (e.olcek || 1) * (0.7 + k * 0.5), h = w * ((im.naturalHeight || im.height) / (im.naturalWidth || im.width)); ctx.drawImage(im, -4, -h / 2, w, h); }
      else { ctx.globalAlpha = 1 - k; ctx.fillStyle = "#fde047"; ctx.beginPath(); ctx.arc(10, 0, 14 * (e.olcek || 1) * (1 - k * 0.4), 0, 6.283); ctx.fill(); }
      ctx.restore();
    } else if (e.tur === "vurus") {
      const k = e.t / e.omur, kare = Math.min(7, 1 + Math.floor(k * 4));
      aracSprite(ctx, "arac-ates-" + kare, e.x, e.y - 6, 78 * (e.olcek || 1) * (0.6 + 0.6 * k), 1 - k * 0.7, 0) || (ctx.save(), ctx.globalAlpha = 1 - k, ctx.fillStyle = "#fb923c", ctx.beginPath(), ctx.arc(e.x, e.y, 26 * (0.5 + k), 0, 6.283), ctx.fill(), ctx.restore());
    } else if (e.tur === "top") aracTopCiz(ctx, e);
  }
  for (const e of F.ikiz) {
    if (e.bekle > 0 || !gor(e.x, e.y, 200)) continue;
    const k = e.t / e.omur, kare = Math.max(1, Math.min(8, 1 + Math.floor(k * 7.4)));
    aracSprite(ctx, "arac-ates-" + kare, e.x, e.y - 18 - k * 20, 190 * e.olcek * (0.5 + 0.7 * Math.min(1, k * 2)), 1 - Math.max(0, k - 0.6) * 2, 0);
  }
  for (const e of F.alev) {
    if (e.bekle > 0 || !gor(e.x, e.y, 100)) continue;
    const k = e.t / e.omur, boy = 110 * e.s * (0.6 + 0.6 * Math.sin(Math.min(1, k * 1.6) * Math.PI * 0.5));
    aracSprite(ctx, "arac-alev", e.x, e.y - boy * 0.35, boy, 1 - Math.pow(k, 2), Math.sin(now / 70 + e.x) * 0.06);
  }
  // enkaz
  for (const e of F.parca) {
    if (!gor(e.x, e.y, 120)) continue;
    aracSprite(ctx, e.img, e.x, e.y - e.z, 64 * e.s * 2.6, 1 - Math.max(0, e.t / e.omur - 0.75) * 4, e.rot);
  }
  if (F.taret) aracPatlamaTaretCiz(ctx);
  // mermiler (tür başına görünüm: top, su topu, ışık topu, plazma, güdümlü küre, balon)
  for (const k of F.kabuk) {
    if (!gor(k.x, k.y, 60)) continue;
    aracMermiCiz(ctx, k, now);
  }
  // kıvılcımlar
  ctx.save(); ctx.globalCompositeOperation = "lighter";
  for (const e of F.kivilcim) {
    if (!gor(e.x, e.y, 60)) continue;
    const k = e.t / e.omur;
    if (!aracSprite(ctx, "arac-kivilcim", e.x, e.y - e.z, 40 * e.s * 2, 1 - k, e.t * 9)) { ctx.globalAlpha = 1 - k; ctx.fillStyle = "#fbbf24"; ctx.fillRect(e.x - 2, e.y - e.z - 2, 4, 4); }
  }
  ctx.restore();
  // infilak parlaması (yerel)
  for (const e of F.parlama) {
    if (!gor(e.x, e.y, 400)) continue;
    const k = e.t / e.omur, r = ARAC.PATLAMA_R * (0.7 + 1.4 * k);
    const gr = ctx.createRadialGradient(e.x, e.y - 10, 0, e.x, e.y - 10, r);
    gr.addColorStop(0, `rgba(255,255,235,${(1 - k) * 0.95})`); gr.addColorStop(0.45, `rgba(255,214,110,${(1 - k) * 0.6})`); gr.addColorStop(1, "rgba(255,140,40,0)");
    ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(e.x, e.y - 10, r, 0, 6.283); ctx.fill(); ctx.restore();
  }
  // dayanım çubuğu (tankın üstünde)
  if (T && T.durum !== "patliyor" && gor(T.x, T.y, 80) && (T.icinde || T.bindi || T.hp < T.maxHp)) aracCubukCiz(ctx, T, now);
  // park halinde ipucu: "Bin" balonu DOM'da (aracHudGuncelle)
}
function aracTopCiz(ctx, e) {
  const k = e.t / e.omur;
  if (e.azH || aracAz() || (aracTank && aracTank.patlama && aracTank.patlama.azHareket)) {
    // az hareket: tek ateş karesi yerinde solar
    const kare = Math.min(8, 3 + Math.floor(k * 5));
    aracSprite(ctx, "arac-ates-" + kare, e.x, e.y - 20, 240, 1 - Math.pow(k, 2), 0);
    return;
  }
  // 8 karelik ateş topu: ilk 0.25 sn'de patlayarak büyür, sonra kare ilerler; ölçek kodla
  const kare = Math.max(1, Math.min(8, 1 + Math.floor(Math.pow(k, 0.85) * 8)));
  const buyume = 1 - Math.pow(1 - Math.min(1, e.t / 0.45), 3);
  const boy = 360 * (0.35 + 0.75 * buyume);
  aracSprite(ctx, "arac-ates-" + kare, e.x, e.y - 28 - k * 34, boy, 1 - Math.max(0, k - 0.78) * 4.5, 0);
  if (e.t < 0.4) { // çekirdek: ekleme (lighter) parlaması
    ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = (1 - e.t / 0.4) * 0.7;
    ctx.fillStyle = "#fff3b0"; ctx.beginPath(); ctx.arc(e.x, e.y - 26, boy * 0.28, 0, 6.283); ctx.fill(); ctx.restore();
  }
}
function aracMermiCiz(ctx, k, now) {
  ctx.save();
  const z = k.z || 0;
  if (k.tip === "balon") {
    const u = Math.min(1, 1 - k.omur / k.sure), yay = Math.sin(u * Math.PI) * 120 + (k.z || 0) * (1 - u);
    aracGolgeCiz(ctx, k.x, k.y, 10 + 6 * Math.sin(u * Math.PI), 0.25);
    ctx.translate(k.x, k.y - yay);
    ctx.fillStyle = "#38bdf8"; ctx.strokeStyle = "#0c4a6e"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(0, 0, 13, 15, 0, 0, 6.283); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,0.65)"; ctx.beginPath(); ctx.ellipse(-4, -5, 3.5, 5, -0.4, 0, 6.283); ctx.fill();
    ctx.restore(); return;
  }
  if (k.tip === "yumruk") { // ATS2: kol ile yumruk arasında kablo, arkada roket alevi, yumruk emojisi (🤜) uçuş yönüne bakar
    const kx = k.x0, ky = k.y0 - 14, yx = k.x, yy = k.y - 14, a = Math.atan2(yy - ky, yx - kx);
    ctx.strokeStyle = "rgba(30,41,59,0.9)"; ctx.lineWidth = 4; ctx.setLineDash([6, 4]); ctx.beginPath(); ctx.moveTo(kx, ky); ctx.lineTo(yx, yy); ctx.stroke();
    ctx.setLineDash([]); ctx.strokeStyle = "rgba(148,163,184,0.9)"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(kx, ky); ctx.lineTo(yx, yy); ctx.stroke();
    if (!k.geri) { // roket alevi
      ctx.save(); ctx.globalCompositeOperation = "lighter";
      for (let j = 1; j <= 3; j++) { ctx.globalAlpha = 0.55 / j; ctx.fillStyle = j === 1 ? "#fde047" : "#fb923c"; ctx.beginPath(); ctx.arc(yx - Math.cos(a) * 14 * j, yy - Math.sin(a) * 14 * j, 11 - j * 2 + Math.sin(now / 40 + j) * 2, 0, 6.283); ctx.fill(); }
      ctx.restore();
    }
    ctx.translate(yx, yy); if (Math.cos(a) < 0) { ctx.scale(-1, 1); ctx.rotate(Math.PI - a); } else ctx.rotate(a);
    ctx.font = "38px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("🤜", 0, 0);
    ctx.restore(); return;
  }
  ctx.translate(k.x, k.y - 12 - z);
  if (k.tip === "su") {
    ctx.globalCompositeOperation = "lighter"; ctx.fillStyle = "rgba(56,189,248,0.5)"; ctx.beginPath(); ctx.arc(0, 0, 14, 0, 6.283); ctx.fill();
    ctx.globalCompositeOperation = "source-over"; ctx.fillStyle = "#7dd3fc"; ctx.strokeStyle = "#0369a1"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, 8, 0, 6.283); ctx.fill(); ctx.stroke();
  } else if (k.tip === "isik") {
    ctx.globalCompositeOperation = "lighter"; ctx.fillStyle = "rgba(253,240,150,0.55)"; ctx.beginPath(); ctx.arc(0, 0, 10, 0, 6.283); ctx.fill();
    ctx.fillStyle = "#fffbe0"; ctx.beginPath(); ctx.arc(0, 0, 4.5, 0, 6.283); ctx.fill();
  } else if (k.tip === "plazma") {
    const a = Math.atan2(k.vy, k.vx); ctx.rotate(a); ctx.globalCompositeOperation = "lighter";
    ctx.fillStyle = "rgba(217,70,239,0.55)"; ctx.beginPath(); ctx.ellipse(-6, 0, 22, 8, 0, 0, 6.283); ctx.fill();
    ctx.fillStyle = "#f5d0fe"; ctx.beginPath(); ctx.ellipse(0, 0, 10, 4, 0, 0, 6.283); ctx.fill();
  } else if (k.tip === "kure") {
    ctx.globalCompositeOperation = "lighter"; ctx.fillStyle = "rgba(167,139,250,0.5)"; ctx.beginPath(); ctx.arc(0, 0, 15 + Math.sin(now / 80) * 2, 0, 6.283); ctx.fill();
    ctx.fillStyle = "#ede9fe"; ctx.beginPath(); ctx.arc(0, 0, 6, 0, 6.283); ctx.fill();
  } else {
    ctx.globalCompositeOperation = "lighter"; ctx.fillStyle = "rgba(255,170,60,0.55)"; ctx.beginPath(); ctx.arc(0, 0, 13, 0, 6.283); ctx.fill();
    ctx.globalCompositeOperation = "source-over"; ctx.fillStyle = "#fde047"; ctx.strokeStyle = "#7c2d12"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, 6.5, 0, 6.283); ctx.fill(); ctx.stroke();
  }
  ctx.restore();
}

// Işınlar: cipin UV ışını (mor-beyaz koni), vakumun emme hunisi (içe akan çizgiler), helikopterin arama ışığı (aşağıya sarı koni + yerde leke)
function aracIsinCiz(ctx, T, now) {
  if (!T || T.durum === "patliyor") return;
  const tr = aracTr(T), yuk = T.yukA || 0;
  const u = aracNamluYer(T), uy = u.y + tr.namlu.dy - (tr.ucar ? yuk : 0);
  if ((tr.silah === "uv" || tr.silah === "emme") && T.isinFade > 0.02) {
    const sol = tr.silah === "uv", P = sol ? tr.uv : tr.emme, f = T.isinFade, uzan = 1 - Math.pow(1 - f, 2), yar = P.koni * Math.PI / 360 * (0.35 + 0.65 * uzan), L = Math.max(8, tr.menzil * uzan); // ATS2
    const a0 = T.taretA - yar, a1 = T.taretA + yar, titre = 0.8 + 0.2 * Math.sin(now / 45);
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    const gr = ctx.createRadialGradient(u.x, uy, 4, u.x, uy, L);
    if (sol) { gr.addColorStop(0, `rgba(240,225,255,${0.85 * f * titre})`); gr.addColorStop(0.5, `rgba(167,100,255,${0.38 * f})`); gr.addColorStop(1, "rgba(120,60,255,0)"); }
    else { gr.addColorStop(0, `rgba(200,255,200,${0.15 * f})`); gr.addColorStop(0.6, `rgba(120,220,255,${0.22 * f})`); gr.addColorStop(1, "rgba(80,160,255,0)"); }
    ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(u.x, uy); ctx.arc(u.x, uy, L, a0, a1); ctx.closePath(); ctx.fill();
    if (!sol) { // içe akan çizgiler (azalt hareketle: yalnız sayısı)
      ctx.strokeStyle = `rgba(220,250,255,${0.55 * f})`; ctx.lineWidth = 2;
      const n = aracAz() ? 3 : 7;
      for (let i = 0; i < n; i++) {
        const a = a0 + (a1 - a0) * ((i + 0.5) / n), ph = ((now / 600) + i * 0.37) % 1, d1 = L * (1 - ph), d2 = d1 - 34;
        if (d2 < 10) continue;
        ctx.beginPath(); ctx.moveTo(u.x + Math.cos(a) * d1, uy + Math.sin(a) * d1); ctx.lineTo(u.x + Math.cos(a) * d2, uy + Math.sin(a) * d2); ctx.stroke();
      }
    } else { // ışın merkez çizgisi
      ctx.strokeStyle = `rgba(255,255,255,${0.7 * f * titre})`; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(u.x, uy); ctx.lineTo(u.x + Math.cos(T.taretA) * L, uy + Math.sin(T.taretA) * L); ctx.stroke();
    }
    ctx.restore();
  }
  if (tr.ara && T.icinde && T.durum === "surus") { // helikopter arama ışığı: namludan hedefe (ya da öne) geniş sarı koni, yerde ışık lekesi
    const L = tr.ara.menzil, yar = tr.ara.koni * Math.PI / 360;
    const hx = T.x + Math.cos(T.taretA) * L * 0.8, hy = T.y + Math.sin(T.taretA) * L * 0.8;
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    const gr = ctx.createLinearGradient(u.x, uy, hx, hy);
    gr.addColorStop(0, "rgba(255,248,200,0.35)"); gr.addColorStop(1, "rgba(255,240,160,0.10)");
    ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(u.x, uy);
    ctx.lineTo(hx + Math.cos(T.taretA + Math.PI / 2) * L * 0.8 * Math.tan(yar), hy + Math.sin(T.taretA + Math.PI / 2) * L * 0.8 * Math.tan(yar));
    ctx.lineTo(hx + Math.cos(T.taretA - Math.PI / 2) * L * 0.8 * Math.tan(yar), hy + Math.sin(T.taretA - Math.PI / 2) * L * 0.8 * Math.tan(yar)); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(255,245,190,0.22)"; ctx.beginPath(); ctx.ellipse(hx, hy, 70, 46, 0, 0, 6.283); ctx.fill();
    ctx.restore();
  }
}

function aracCubukCiz(ctx, T, now) {
  const tr = aracTr(T), w = 62, h = 8, x = T.x - w / 2 + 6, y = T.y - 62 - (T.yukA || 0);
  const o = aracOran(), sev = T.seviye || 0;
  ctx.save();
  if (sev >= 2 && Math.floor(now / 160) % 2) ctx.globalAlpha = 0.45;
  ctx.fillStyle = "rgba(0,0,0,0.55)"; ctx.beginPath(); aracYuvarlakYol(ctx, x - 2, y - 2, w + 4, h + 4, 5); ctx.fill(); // DNT-C-2
  ctx.fillStyle = sev >= 2 ? "#ef4444" : sev >= 1 ? "#f59e0b" : "#22c55e";
  ctx.beginPath(); aracYuvarlakYol(ctx, x, y, Math.max(3, w * o), h, 4); ctx.fill(); // DNT-C-2
  // tür simgesi (çubuğun solunda) ve adı (üstünde)
  ctx.globalAlpha = 1; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.font = "16px sans-serif"; ctx.fillText(tr.ikon, x - 14, y + h / 2);
  if (T.icinde || T.bindi) {
    ctx.font = "800 11px Nunito, sans-serif"; ctx.lineWidth = 3; ctx.strokeStyle = "rgba(0,0,0,0.6)"; ctx.fillStyle = "#fff";
    const ad = aracAdi(tr.kod); ctx.strokeText(ad, x + w / 2, y - 9); ctx.fillText(ad, x + w / 2, y - 9);
  }
  ctx.restore();
}

// ---------- düğmeler (DOM) ----------
function aracHudKur() {
  if (aracHud) return aracHud;
  const inv = document.getElementById("inv-btn");
  if (!inv || !inv.parentNode) return null;
  const yap = (id, sinif) => {
    const b = document.createElement("button");
    b.id = id; b.type = "button"; b.className = "arac-btn " + sinif; b.style.display = "none";
    b.innerHTML = '<span class="arac-ikon"></span><span class="arac-yazi"></span>';
    inv.parentNode.appendChild(b);
    return b;
  };
  const bin = yap("arac-bin", "arac-bin"), ates = yap("arac-ates", "arac-ates");
  bin.addEventListener("pointerdown", (e) => { e.preventDefault(); e.stopPropagation(); aracBinIn(); });
  ates.addEventListener("pointerdown", (e) => { e.preventDefault(); e.stopPropagation(); aracAtesBasili = true; aracAtesIstek = true; });
  for (const ev of ["pointerup", "pointercancel", "pointerleave"]) ates.addEventListener(ev, () => { aracAtesBasili = false; });
  if (!window._aracKlavye) {
    window._aracKlavye = true;
    window.addEventListener("keydown", (e) => {
      if (e.repeat || !game || !game.running || game.paused || game.menude || game.evPerde || e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
      if (e.key === "e" || e.key === "E") { if (aracTank && (aracTank.icinde || aracYakin())) aracBinIn(); }
    });
  }
  aracHud = { bin, ates };
  return aracHud;
}
function aracHudGizle() {
  document.body && document.body.classList.remove("arac-icinde");
  if (!aracHud) return;
  aracHud.bin.style.display = "none"; aracHud.ates.style.display = "none";
}
function aracHudKonumla() {
  const H = aracHud, inv = document.getElementById("inv-btn"), T = aracTank;
  if (!H || !T) return;
  const rtl = typeof dugmeAyna === "function" ? dugmeAyna() : getComputedStyle(document.documentElement).direction === "rtl"; // DUG1: true = yay sağa açılır
  const w = window.innerWidth, h = window.innerHeight;
  const koy = (el, cx, cy, boy) => {
    cx = Math.max(boy / 2 + 4, Math.min(w - boy / 2 - 4, cx)); cy = Math.max(boy / 2 + 4, Math.min(h - boy / 2 - 4, cy));
    el.style.setProperty("--bd", boy + "px"); el.style.left = Math.round(cx - boy / 2) + "px"; el.style.top = Math.round(cy - boy / 2) + "px";
  };
  if (T.icinde && typeof dugmeSatir === "function" && dugmeSatir("arac", [H.ates, H.bin])) return; // DUG1: özel yerleşim
  if (T.icinde && inv) {
    const ir = inv.getBoundingClientRect();
    if (ir.width > 0) {
      const cx = ir.left + ir.width / 2, cy = ir.top + ir.height / 2, boy = 56 * (typeof dugmeOlcek === "function" ? dugmeOlcek() : 1);
      const yaricap = Math.max(boy * 1.8, ir.width / 2 + boy / 2 + 10);
      const ac = (d) => { const a = (rtl ? 180 - d : d) * Math.PI / 180; return [cx + Math.cos(a) * yaricap, cy + Math.sin(a) * yaricap]; };
      let p = ac(216); koy(H.ates, p[0], p[1], typeof dugmeBoy === "function" ? dugmeBoy("ates") : 66);
      p = ac(256); koy(H.bin, p[0], p[1], typeof dugmeBoy === "function" ? dugmeBoy("bin") : 52);
      return;
    }
  }
  // park halinde: tankın üstünde küçük "Bin" balonu (ekran konumu)
  const c = game.canvas, r = c ? c.getBoundingClientRect() : { left: 0, top: 0, width: w, height: h };
  const sc = r.width / (game.W || r.width);
  koy(H.bin, r.left + (T.x - game.camera.x) * sc, r.top + (T.y - game.camera.y - 64) * sc, 52);
}
function aracHudGuncelle() {
  const T = aracTank;
  const H = aracHudKur();
  if (!H) return;
  const goster = !!T && game.running && !game.paused && T.durum !== "patliyor";
  const icinde = goster && T.icinde, yakin = goster && !T.icinde && !T.gecis && aracYakin(); // KTR2: iniş atlayışını düğme örtmesin
  document.body.classList.toggle("arac-icinde", icinde);
  H.ates.style.display = icinde ? "flex" : "none";
  H.bin.style.display = icinde || yakin ? "flex" : "none";
  if (!(icinde || yakin)) return;
  const yazi = icinde ? t("İn") : t("Bin");
  const yz = H.bin.querySelector(".arac-yazi"); if (yz.textContent !== yazi) yz.textContent = yazi;
  H.bin.setAttribute("aria-label", yazi);
  H.bin.classList.toggle("icinde", icinde);
  const o = aracOran();
  H.bin.style.setProperty("--p", icinde ? o : 1);
  H.bin.classList.toggle("duman", icinde && T.seviye === 1);
  H.bin.classList.toggle("tehlike", icinde && T.seviye >= 2);
  if (icinde) {
    const y2 = H.ates.querySelector(".arac-yazi"), a = t("Ateş"); if (y2.textContent !== a) y2.textContent = a;
    H.ates.setAttribute("aria-label", a);
    const bk = aracTr(T).bekleme;
    H.ates.style.setProperty("--p", bk > 0 ? 1 - Math.min(1, T.topT / bk) : 1);
    H.ates.classList.toggle("sarjda", T.topT > 0);
  }
  const ik = H.bin.querySelector(".arac-ikon"), trH = aracTr(T);
  if (ik.dataset.k !== trH.kod) {
    const url = window.Arac3D && window.Arac3D.ikon ? window.Arac3D.ikon(trH.kod) : null;
    if (url) { ik.style.backgroundImage = `url("${url}")`; ik.dataset.k = trH.kod; ik.textContent = ""; }
    else ik.textContent = trH.ikon;
  } else if (ik.textContent) ik.textContent = "";
  aracHudKonumla();
}

// ---------- ses döngüleri ----------
function aracDongu(ad) {
  const A = typeof audio !== "undefined" ? audio : null;
  if (!A || !A.ctx || !A.enabled || !A.sesDosyaTampon) return null;
  const buf = A.sesDosyaTampon(ad, 1);
  if (!buf) return null;
  const src = A.ctx.createBufferSource(), gain = A.ctx.createGain();
  src.buffer = buf; src.loop = true; gain.gain.value = 0;
  src.connect(gain).connect(A._cikis ? A._cikis() : A.ctx.destination); // VSE1: ortak son sınırlayıcı
  try { src.start(); } catch (_) { return null; }
  return { src, gain };
}
// ARS1: türün ses adı eki (tank → Tank, jet → Jet): aracRolanti<Tur>, aracYuru<Tur>
function aracSesTur(kod) { return kod ? kod.charAt(0).toUpperCase() + kod.slice(1) : "Tank"; }
// ARS1: döngü kurar: önce türün kendi döngüsü (ozel), tamponu yoksa eski ortak döngü; ortak çalarken kendi tamponu gelince ona geçer
function aracDonguKur(A, k, ozelAd, ortakAd) {
  const o = aracSes[k];
  if (o && (o.ozel || !A.sesDosyaTampon(ozelAd, 1))) return o;
  let yeni = aracDongu(ozelAd);
  if (yeni) { yeni.ozel = true; if (o) aracDonguKapat(o); }
  else yeni = o || aracDongu(ortakAd);
  return (aracSes[k] = yeni);
}
// ARS1: tek seferlik dosya sesi (döngüsüz); oran: sfx düzeyinin çarpanı
function aracTekSes(ad, n, oran) {
  const A = typeof audio !== "undefined" ? audio : null;
  if (!A || !A.ctx || !A.enabled || !A.sesDosyaTampon) return false;
  const buf = A.sesDosyaTampon(ad, n);
  if (!buf) return false;
  const src = A.ctx.createBufferSource(), gain = A.ctx.createGain();
  src.buffer = buf; gain.gain.value = oran * (A._v ? A._v("sfx") : 1);
  src.connect(gain).connect(A._cikis ? A._cikis() : A.ctx.destination);
  try { src.start(); } catch (_) { return false; }
  if (A.sesGunlugu) A.sesGunlugu.push({ ad, rate: 1, vol: gain.gain.value, surum: n }); // sınama günlüğü
  return true;
}
// ARS1: robotun kendi "bip-bop" sesi (robotSes-1..4, tohumlu seçim), sfx düzeyinin %60'ı
function aracRobotSes() { return aracTekSes("robotSes", 1 + Math.min(3, Math.floor(aracRn() * 4)), 0.6); }
function aracSesGuncelle(hiz, icinde) {
  const A = typeof audio !== "undefined" ? audio : null;
  if (!A || !A.ctx || !A.enabled) { aracSesDurdur(); return; }
  if (!icinde || game.paused || game.menude) { aracSesDurdur(); return; }
  const tr = aracTr(aracTank), so = tr.ses, B = aracSesTur(tr.kod);
  if (aracSes.tur !== tr.kod) { aracSesDurdur(); aracSes.tur = tr.kod; } // ARS1: yeni araca binince eski döngüler durur
  const yol = A.sesDosyaTampon && A.sesDosyaTampon("aracSurus" + B, 1) ? "ars2" : "ars1"; // ARS2: sürüş tamponu varsa üç evreli yol
  if (aracSes.yol && aracSes.yol !== yol) aracEvreSifirla(); // ARS2
  aracSes.yol = yol; // ARS2
  aracDonguKur(A, "rolanti", "aracRolanti" + B, "aracRolanti");
  aracDonguKur(A, "yuru", "aracYuru" + B, "aracYuru");
  const v = 0.42 * (A._v ? A._v("sfx") : 1), t0 = A.ctx.currentTime;
  const hareket = Math.min(1, hiz / (tr.hiz * 0.6));
  // ARS1: kendi döngüsü (ozel) doğal perdede çalar; perde çarpanı (tr.ses) yalnız ortak döngüde
  if (aracSes.rolanti) { aracSes.rolanti.gain.gain.setTargetAtTime(v * (1 - 0.7 * hareket), t0, 0.12); const rr = aracSes.rolanti.ozel ? 1 : so.rolanti; if (rr !== 1) aracSes.rolanti.src.playbackRate.setTargetAtTime(rr, t0, 0.2); }
  if (aracSes.yuru) {
    if (yol === "ars2") aracSes.yuru.gain.gain.setTargetAtTime(0, t0, 0.12); // ARS2: yürüyüş döngüsü bu yolda kullanılmaz (kazanç 0)
    else { aracSes.yuru.gain.gain.setTargetAtTime(v * hareket, t0, 0.12); aracSes.yuru.src.playbackRate.setTargetAtTime(aracSes.yuru.ozel ? 0.95 + 0.12 * hareket : (0.9 + 0.25 * hareket) * so.yuru, t0, 0.2); }
  }
  if (yol === "ars2") aracEvreGuncelle(A, B, hareket, v); // ARS2: ivme → sürüş → yavaşlama
  // ARS1: robot sürülürken (durur ya da yürürken) her 4-9 sn'de bir kendi sesi (aralık ve seçim tohumlu)
  if (tr.kod === "robot") {
    if (aracSes.robotT == null) aracSes.robotT = 4 + 5 * aracRn();
    aracSes.robotT -= aracGuncel.dt || 0;
    if (aracSes.robotT <= 0) { aracSes.robotT = 4 + 5 * aracRn(); aracRobotSes(); }
  }
  // ARC3: palet sesi ("vıcık vıcık"), motordan ayrı iki katman. Farklı boyda iki döngü farklı hızlarda üst üste çalar, böylece
  // karışık ve kendini kısa sürede tekrar etmeyen bir doku çıkar; hız arttıkça ikisi de hızlanır. Yalnız tank ilerlerken duyulur
  // (ARC6: diğer türlerde palet sesi yok; türün farkı motor perdesindedir).
  if (!tr.palet) return;
  if (!aracSes.palet) aracSes.palet = aracDongu("aracPalet");
  if (!aracSes.paletB) aracSes.paletB = aracDongu("aracPaletB");
  const palet = hareket < 0.05 ? 0 : Math.min(1, 0.35 + 0.65 * hareket);
  if (aracSes.palet) { aracSes.palet.gain.gain.setTargetAtTime(v * 1.15 * palet, t0, 0.08); aracSes.palet.src.playbackRate.setTargetAtTime(0.8 + 0.35 * hareket, t0, 0.15); }
  if (aracSes.paletB) { aracSes.paletB.gain.gain.setTargetAtTime(v * 0.85 * palet, t0, 0.08); aracSes.paletB.src.playbackRate.setTargetAtTime(0.92 + 0.42 * hareket, t0, 0.15); }
}
function aracDonguKapat(o) {
  try { o.gain.gain.setTargetAtTime(0, o.src.context.currentTime, 0.05); o.src.stop(o.src.context.currentTime + 0.3); } catch (_) {}
}
function aracSesDurdur() {
  for (const k of ["rolanti", "yuru", "palet", "paletB"]) {
    const o = aracSes[k];
    if (!o) continue;
    aracDonguKapat(o);
    aracSes[k] = null;
  }
  aracSes.tur = null; aracSes.robotT = null; // ARS1
  aracEvreSifirla(); // ARS2: tek seferlik klipler ve sürüş parçaları da kapanır
}

// ---------- ARS2: üç evreli araç sesi (ivme → sürüş → yavaşlama) ----------
// Evreler oyun zamanıyla (aracGuncel.dt) ilerler; ses düğümleri ctx zamanına göre kurulur. Rastgelelik yalnız aracRn() (tohumlu).
// ARS2: tek seferlik ya da parça klibi: kendi BufferSource + zarf Gain'i. o: { kazanc, ac, kapa, hedef, dongu, ofset, rate, uz (duvar sn) }
function aracKlipKur(A, ad, n, o) {
  const buf = A.sesDosyaTampon(ad, n);
  if (!buf) return null;
  const src = A.ctx.createBufferSource(), env = A.ctx.createGain(), t0 = A.ctx.currentTime, rate = o.rate || 1;
  src.buffer = buf; src.loop = !!o.dongu; src.playbackRate.value = rate;
  const uz = o.uz != null ? o.uz : buf.duration / rate, ac = Math.max(0.04, o.ac || 0.04), kapa = Math.max(0.04, Math.min(o.kapa || 0.04, uz - ac));
  env.gain.setValueAtTime(0, t0);
  env.gain.linearRampToValueAtTime(o.kazanc, t0 + ac);
  env.gain.setValueAtTime(o.kazanc, t0 + Math.max(ac, uz - kapa));
  env.gain.linearRampToValueAtTime(0, t0 + uz);
  src.connect(env).connect(o.hedef);
  try { src.start(t0, o.ofset || 0); src.stop(t0 + uz + 0.05); } catch (_) { return null; }
  return { src, env, uz, sure: buf.duration };
}
// ARS2: klibi sure sn'de söndürür
function aracKlipSondur(k, sure) {
  if (!k) return;
  try {
    const g = k.env.gain, t = k.src.context.currentTime;
    if (g.cancelAndHoldAtTime) g.cancelAndHoldAtTime(t); else { g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); }
    g.linearRampToValueAtTime(0, t + sure);
    k.src.stop(t + sure + 0.05);
  } catch (_) {}
}
function aracParcalariSondur(sure) { for (const k of aracSes.parcalar) aracKlipSondur(k, sure); aracSes.parcalar = []; } // ARS2
function aracEvreSifirla() { // ARS2
  const S = aracSes;
  aracKlipSondur(S.klip, 0.05); aracParcalariSondur(0.05);
  const g = S.surusG;
  if (g) { try { g.gain.setTargetAtTime(0, g.context.currentTime, 0.05); setTimeout(() => { try { g.disconnect(); } catch (_) {} }, 400); } catch (_) {} }
  Object.assign(S, { yol: null, evre: "dur", saat: 0, klip: null, klipBitis: 0, durT: 0, parcalar: [], parca: null, son: [], sayi: 0, surusG: null });
}
function aracEvreIvme(A, B, v, cikis) { // ARS2: yavaş klibi 0,12 sn'de söner, ivme klibi kısa rampayla başlar
  const S = aracSes;
  aracKlipSondur(S.klip, 0.12);
  S.klip = aracKlipKur(A, "aracIvme" + B, 1, { kazanc: v, ac: 0.05, kapa: 0.25, hedef: cikis });
  S.klipBitis = S.saat + (S.klip ? S.klip.uz : 0);
  S.evre = "ivme"; S.durT = 0;
}
function aracEvreYavas(A, B, v, cikis) { // ARS2: sürüş/ivme 0,3 sn'de söner, yavaşlama klibi 0,3 sn'de girer
  const S = aracSes;
  aracParcalariSondur(0.3); aracKlipSondur(S.klip, 0.3);
  S.klip = aracKlipKur(A, "aracYavas" + B, 1, { kazanc: v, ac: 0.3, kapa: 0.06, hedef: cikis });
  S.klipBitis = S.saat + (S.klip ? S.klip.uz : 0);
  S.evre = "yavas";
}
// ARS2: sürüş parçası: üç klipten biri, rastgele ofsetten 2,5-4,5 sn; aynı klip+yakın ofset art arda gelmez
function aracParcaBaslat(A, B, hareket, v, cikis, ac) {
  const S = aracSes, ad = "aracSurus" + B;
  const klipler = [1, 2, 3].filter((n) => A.sesDosyaTampon(ad, n));
  if (!klipler.length) return;
  if (!S.surusG) { S.surusG = A.ctx.createGain(); S.surusG.gain.value = v * (0.85 + 0.15 * hareket); S.surusG.connect(cikis); }
  const once = S.parca, uzun = (n) => A.sesDosyaTampon(ad, n).duration;
  let klip, ofset;
  if (once && klipler.includes(once.klip) && (klipler.length === 1 || aracRn() < 0.25)) {
    klip = once.klip; const L = uzun(klip);
    ofset = (once.ofset + 1 + aracRn() * Math.max(0, L - 2)) % L; // aynı klipte en az 1 sn uzak
  } else {
    const aday = klipler.filter((n) => !once || n !== once.klip);
    klip = aday[Math.min(aday.length - 1, Math.floor(aracRn() * aday.length))];
    ofset = aracRn() * uzun(klip);
  }
  const sure = 2.5 + 2 * aracRn(), rc = 1 + (aracRn() * 2 - 1) * 0.025, kc = 1 + (aracRn() * 2 - 1) * 0.06;
  const rate = (0.95 + 0.12 * hareket) * rc;
  const k = aracKlipKur(A, ad, klip, { dongu: true, ofset, rate, uz: sure / rate, kazanc: kc, ac, kapa: 0.4, hedef: S.surusG });
  if (!k) return;
  k.rc = rc; k.bitis = S.saat + k.uz;
  S.parcalar.push(k);
  S.parca = { klip, ofset, sure, rate: rc, kazanc: kc };
  S.son.push(S.parca); if (S.son.length > 8) S.son.shift();
  S.sayi++;
}
function aracSurusGuncelle(A, B, hareket, v, cikis) { // ARS2: hız değişince rate ve kazanç yumuşakça izler
  const S = aracSes, t0 = A.ctx.currentTime, taban = 0.95 + 0.12 * hareket;
  if (S.surusG) S.surusG.gain.setTargetAtTime(v * (0.85 + 0.15 * hareket), t0, 0.3);
  S.parcalar = S.parcalar.filter((k) => S.saat < k.bitis + 0.1);
  for (const k of S.parcalar) k.src.playbackRate.setTargetAtTime(taban * k.rc, t0, 0.3);
  const son = S.parcalar[S.parcalar.length - 1];
  if (!son || S.saat >= son.bitis - 0.4) aracParcaBaslat(A, B, hareket, v, cikis, 0.4);
}
function aracEvreGuncelle(A, B, hareket, v) { // ARS2: evre makinesi
  const S = aracSes, dt = aracGuncel.dt || 0, cikis = A._cikis ? A._cikis() : A.ctx.destination;
  S.saat += dt;
  S.durT = hareket < 0.08 ? S.durT + dt : 0;
  if (S.evre === "dur") { if (hareket > 0.18) aracEvreIvme(A, B, v, cikis); }
  else if (S.evre === "ivme") {
    if (S.durT >= 0.25) aracEvreYavas(A, B, v, cikis);
    else if (S.saat >= S.klipBitis - 0.25) { S.evre = "surus"; aracParcaBaslat(A, B, hareket, v, cikis, 0.3); }
  } else if (S.evre === "surus") {
    if (S.durT >= 0.25) aracEvreYavas(A, B, v, cikis);
    else aracSurusGuncelle(A, B, hareket, v, cikis);
  } else if (S.evre === "yavas") {
    if (hareket > 0.18) aracEvreIvme(A, B, v, cikis);
    else if (S.saat >= S.klipBitis) { S.evre = "dur"; S.klip = null; }
  }
}
// ARS2: sınama kancası
window.aracSesDurum = () => ({ yol: aracSes.yol, evre: aracSes.evre, parca: aracSes.parca, son: aracSes.son.slice(), sayi: aracSes.sayi });
