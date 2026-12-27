/* ============================================================
   HAYALET AVCILARI — HAYVANLAR: haritalarda gezen hayvanlar (HAY1)
   Kullanıcının isteği: "Her ülkenin kendine has hayvanları hareketli olarak çayırlarda yürürken, otlarken, yatarken koyalım;
   bazıları yanına yaklaşınca hareketlensin. Büyüklükleri oranlı olsun. Hareketleri kod sağlasın."
   Şartname: gorsel/HAYVAN-SARTNAME.md (tür/boy tablosu §3, parça düzeni §4, yerleşim §5, başarım bütçesi §6).
   - Görsel ChatGPT'den (tür başına 5 parça + yatan poz: www/gorsel/hayvan-<tür>-<parça>.webp), hareket koddan: yürüme, otlama,
     bakınma, ürkme ve kaçma parçaların mafsal çevresinde döndürülmesiyle yapılır (kare kare animasyon yok).
   - Yalnız GÖRSEL ve yerel: çarpışmaya, hasara, hayalete, mermiye, puana ve çevrimiçi veriye girmez; hayvanlar oyun durumuna
     hiçbir şey yazmaz. Doğuş yerleri bölüm tohumundan gelir (yolculukRastgele); sonraki hareket her cihazda kendi rastgeleliğiyle
     yürür (özel üreteç: Math.random dizisini oyun mantığından ayrı tutar).
   - Veri güdümlü: resmi (HAYVAN_PARCA) olmayan tür atlanır, kod çizimi yedeği yoktur. Resimler açılışta yüklenmez; bölüm kurulurken
     yalnız o ülkenin 1-2 türü istenir (gorsel.js hayvanResimleriIste).
   - game.js'e yalnız üç çağrı satırı eklenir: update (hayvanlariGuncelle), çizim "arka" ve "on" (hayvanlariCiz).
   Sınama: test/hayvan.test.mjs, test/hayvan-perf.test.mjs
   ============================================================ */

// Tür tablosu: kod → [ad, gerçek boy (m), tip (D dört ayaklı / K kuş), tepki, grup (s sürü 2-4 / k 1-2 / 1 tek), çölde kumda da durur]
const HAYVAN_TUR_ISHAM = [
  ["fil", "Asya fili", 3.0, "D", "aldirmaz", "1", 0],
  ["devekusu", "devekuşu", 2.3, "K", "kac", "k", 0],
  ["mus", "mus (sığın)", 2.3, "D", "aldirmaz", "1", 0],
  ["deve", "tek hörgüçlü deve", 2.3, "D", "aldirmaz", "1", 1],
  ["at", "at", 1.9, "D", "urk", "k", 0],
  ["bizon", "bizon", 1.9, "D", "aldirmaz", "1", 0],
  ["manda", "manda (su mandası)", 1.7, "D", "aldirmaz", "s", 0],
  ["sigir", "uzun boynuzlu sığır", 1.6, "D", "aldirmaz", "s", 0],
  ["zebra", "zebra", 1.5, "D", "kac", "s", 0],
  ["turna", "turna (kırmızı taçlı)", 1.5, "K", "uc", "k", 0],
  ["oriks", "Arap oriksi", 1.4, "D", "urk", "k", 1],
  ["markhor", "markhor", 1.4, "D", "urk", "k", 0],
  ["esek", "eşek", 1.3, "D", "aldirmaz", "k", 0],
  ["geyik", "benekli geyik", 1.2, "D", "merak", "k", 0],
  ["tapir", "Malaya tapiri", 1.1, "D", "urk", "k", 0],
  ["antilop", "antilop (springbok tipli)", 1.1, "D", "zipla", "s", 0],
  ["suaygiri", "cüce su aygırı", 1.0, "D", "urk", "k", 0],
  ["tacli-turna", "gri taçlı turna", 1.0, "K", "uc", "k", 0],
  ["ceylan", "ceylan", 0.9, "D", "kac", "s", 0],
  ["keci", "keçi", 0.85, "D", "merak", "s", 1],
  ["koyun", "koyun", 0.8, "D", "urk", "s", 0],
  ["kaz", "kaz", 0.8, "K", "urk", "s", 0],
  ["tiftik-kecisi", "Ankara (tiftik) keçisi", 0.75, "D", "urk", "s", 0],
  ["yaban-domuzu", "Afrika yaban domuzu", 0.75, "D", "kac", "k", 0],
  ["vasak", "vaşak", 0.65, "D", "kac", "k", 0],
  ["kapibara", "kapibara", 0.6, "D", "aldirmaz", "s", 0],
  ["horoz", "horoz", 0.5, "K", "urk", "k", 0],
  ["balikcil", "sığır balıkçılı", 0.5, "K", "uc", "k", 0],
  ["sulun", "altın sülün", 0.45, "K", "uc", "k", 0],
  ["ordek", "ördek", 0.4, "K", "urk", "s", 0],
  ["gri-papagan", "gri papağan", 0.33, "K", "uc", "k", 0],
  ["van-kedisi", "Van kedisi", 0.3, "D", "merak", "k", 0],
  ["col-tilkisi", "çöl tilkisi (fenek)", 0.3, "D", "kac", "k", 1],
  ["cayir-kopegi", "çayır köpeği", 0.3, "D", "dal", "k", 0],
  ["keklik", "kınalı keklik", 0.3, "K", "uc", "k", 0],
  ["kaya-horozu", "And kaya horozu", 0.3, "K", "uc", "k", 0],
  ["tavsan", "yaban tavşanı", 0.25, "D", "zipla", "k", 0],
  ["armadillo", "armadillo", 0.25, "D", "top", "k", 0],
  ["kaplumbaga", "kara kaplumbağası", 0.25, "D", "top", "k", 0],
  ["saksagan", "saksağan", 0.25, "K", "uc", "k", 0],
  ["sincap", "kızıl sincap", 0.2, "D", "kac", "k", 0],
  ["kirpi", "kirpi", 0.15, "D", "top", "k", 0],
];

// Oyundaki boy (px): avcı 70 px ≈ 1,3 m; boy = 70 × (gerçek boy / 1,3)^0,6, 20-150 arası (şartname §1)
function hayvanBoyPx(m) { return Math.max(20, Math.min(150, Math.round(70 * Math.pow(m / 1.3, 0.6)))); }

const HAYVAN_TUR = {};
for (const [kod, ad, m, tip, tepki, grup, kum] of HAYVAN_TUR_ISHAM) HAYVAN_TUR[kod] = { kod, ad, boy: m, boyPx: hayvanBoyPx(m), tip, tepki, grup, kum: !!kum };

// Ülke → türler (rota sırası ulkeler.js; şartname §2)
// HAY2 (kullanıcı, 19 Aralık 2026: "ülkede gezinen hayvanları çoğaltabiliriz mevcutların yanına"): her ülkeye mevcut türlerden
// 1-3 uygun tür daha eklendi (yeni resim gerekmez); ülke başına 3-4 tür.
const HAYVAN_ULKE = {
  TR: ["tiftik-kecisi", "van-kedisi", "koyun", "keklik"], UA: ["kaz", "tavsan", "at", "kirpi"], PL: ["bizon", "geyik", "sincap"], DE: ["sincap", "kirpi", "geyik", "tavsan"], GB: ["koyun", "kirpi", "at", "sincap"],
  FR: ["horoz", "at", "koyun", "ordek"], IT: ["manda", "esek", "keci", "kaz"], ES: ["vasak", "keklik", "koyun", "esek"], MA: ["keci", "esek", "deve"], DZ: ["col-tilkisi", "deve", "keci"],
  CI: ["suaygiri", "gri-papagan", "antilop"], GH: ["antilop", "horoz", "gri-papagan"], NG: ["sigir", "keci", "horoz"], CD: ["gri-papagan", "suaygiri", "antilop"], AO: ["antilop", "zebra", "sigir"],
  ZA: ["antilop", "devekusu", "zebra"], MZ: ["yaban-domuzu", "antilop", "zebra"], MG: ["kaplumbaga", "horoz", "sigir"], TZ: ["zebra", "antilop", "devekusu"], UG: ["tacli-turna", "suaygiri", "antilop"],
  KE: ["zebra", "devekusu", "antilop"], ET: ["esek", "keci", "koyun", "at"], SD: ["sigir", "deve", "keci"], EG: ["esek", "balikcil", "deve"], YE: ["keci", "deve", "koyun"],
  SA: ["oriks", "deve", "ceylan"], PS: ["ceylan", "keci", "koyun"], IQ: ["keklik", "manda", "koyun"], IR: ["ceylan", "keklik", "koyun", "keci"], UZ: ["koyun", "at", "deve"],
  AF: ["keci", "esek", "koyun"], PK: ["markhor", "keklik", "manda"], IN: ["geyik", "fil", "manda", "horoz"], BD: ["balikcil", "keci", "manda"], MM: ["manda", "balikcil", "fil"],
  TH: ["fil", "manda", "horoz"], MY: ["tapir", "balikcil"], ID: ["manda", "horoz", "ordek"], PH: ["manda", "horoz", "keci"], VN: ["manda", "ordek", "horoz"],
  CN: ["sulun", "ordek", "manda", "turna"], KR: ["saksagan", "turna", "sincap"], JP: ["geyik", "turna", "sincap"], RU: ["mus", "kaz", "at", "sincap"], CA: ["mus", "vasak", "kaz", "sincap"],
  US: ["bizon", "cayir-kopegi", "at", "tavsan"], MX: ["armadillo", "tavsan", "esek", "horoz"], CO: ["kapibara", "kaya-horozu", "at"], PE: ["kaya-horozu", "koyun", "at"], BR: ["kapibara", "armadillo", "sigir"],
  AR: ["at", "koyun", "sigir", "armadillo"],
};
// Klasik temalar (Rastgele mod): yalnız çayırı olan Yeşil Orman (LEVEL_THEMES[1])
const HAYVAN_TEMA = { orman: ["tavsan", "sincap"] };

const HAYVAN_GRUP_EN_COK = 8, HAYVAN_EN_COK = 20; // HAY2: bölümde en çok grup ve hayvan (önce 6 ve 14)
const HAYVAN_KAT = 3; // resimler boyun 3 katı çözünürlükte kesilir
const HAYVAN_PARCALAR = { D: ["govde", "bas", "on-bacak", "arka-bacak", "kuyruk", "yatan"], K: ["govde", "bas", "bacak", "kanat", "kuyruk", "yatan"] };
const H_YURU = 0, H_OTLA = 1, H_BAK = 2, H_YAT = 3, H_TEPKI = 4;
const H_TP = { kac: 1, urk: 2, zipla: 3, uc: 4, merak: 5, top: 6, aldirmaz: 7, dal: 8 };
const H_DERECE = Math.PI / 180;

const HY = {
  liste: [], kutu: [], uclar: [], yol: [], zk: null, lekeler: null, walls: null, waters: null, istenen: [], zaman: 0, hazirT: 0,
  px: 0, py: 0, pHiz: 0, pOk: false, pVar: false, az: false, bas: { x: 0, y: 0 }, arenaX: Infinity,
  azT: 0, top: new Float64Array(8), sonSayi: 0,
};

// ---------- SES: tür → ses grubu (ElevenLabs, www/sfx/canli/hy-<grup>-1|2.m4a; araclar/sfx_canli.py hayvan) ----------
// Aynı sese sahip türler bir grupta toplanır; her grubun iki sürümü vardır. Ülke bölümünde yalnız o ülkenin grupları yüklenir.
const HAYVAN_SES = {
  keci: "meme", "tiftik-kecisi": "meme", koyun: "meme", markhor: "meme",
  sigir: "inek", manda: "inek", bizon: "inek", mus: "inek",
  at: "at", zebra: "at", oriks: "at", esek: "esek", fil: "fil",
  "van-kedisi": "kedi", vasak: "kedi", horoz: "horoz", ordek: "ordek", kaz: "kaz",
  turna: "turna", "tacli-turna": "turna", balikcil: "turna", devekusu: "devekusu",
  keklik: "kus", sulun: "kus", "kaya-horozu": "kus", saksagan: "kus", "gri-papagan": "papagan",
  geyik: "geyik", ceylan: "geyik", antilop: "geyik", tapir: "geyik",
  "col-tilkisi": "tilki", "cayir-kopegi": "tilki",
  "yaban-domuzu": "domuz", suaygiri: "domuz", deve: "deve",
  tavsan: "kemirgen", sincap: "kemirgen", kirpi: "kemirgen", kapibara: "kemirgen", armadillo: "kemirgen", kaplumbaga: "kemirgen",
};
const HAYVAN_SES_SURUM = 2;
const HAYVAN_SES_GENEL = 3;     // iki hayvan sesi arası en az (sn, oyun saati)
const HAYVAN_SES_TEPKI_ARA = 8; // aynı hayvanın iki sesi arası en az (sn)
HY.sesSon = -1e9; HY.sesIste = {};
function hayvanSesAdi(kod, v) { const g = HAYVAN_SES[kod]; return g ? "hy-" + g + "-" + (v || 1) : null; }
// Ülkenin türlerinin ses dosyalarını (tembel) yükler; ses bağlamı henüz yoksa sonraki çağrıda yeniden dener
function hayvanSesYukle(turler) {
  if (typeof audio === "undefined" || !audio || !audio.ctx || typeof audio.loadSample !== "function") return;
  for (const kod of turler) for (let v = 1; v <= HAYVAN_SES_SURUM; v++) {
    const ad = hayvanSesAdi(kod, v);
    if (!ad || HY.sesIste[ad] || (audio.samples && audio.samples["c:" + ad])) continue;
    HY.sesIste[ad] = 1;
    audio.loadSample("c:" + ad, "sfx/canli/" + ad + ".m4a");
  }
}
// Tek hayvan sesi: ekranda olmalı, genel 3 sn ve hayvan başına süre sınırı geçerli; ses kapalıysa (audio.enabled) çalmaz ve sınır tüketilmez.
// Dönüş: çalındı mı. Mesafe sesi ve kaydırma audio.canliSes'te (700 px'te sessiz); perde ±%6.
function hayvanSesCal(h, tepki) {
  if (!h || !h.gorunur || !HAYVAN_SES[h.kod]) return false;
  if (typeof audio === "undefined" || !audio || typeof audio.canliSes !== "function") return false;
  if (HY.zaman - HY.sesSon < HAYVAN_SES_GENEL) return false;
  if (tepki && HY.zaman - h.sesAn < HAYVAN_SES_TEPKI_ARA) return false;
  const ad = hayvanSesAdi(h.kod, 1 + Math.floor(hyR() * HAYVAN_SES_SURUM));
  if (audio.samples && !audio.samples["c:" + ad]) { hayvanSesYukle([h.kod]); return false; }
  if (!audio.canliSes(ad, h.x, h.y - h.boy / 2, 0.5, 1 + hyAr(-0.06, 0.06))) return false;
  HY.sesSon = HY.zaman; h.sesAn = HY.zaman; h.sesT = hyAr(12, 25);
  return true;
}

// Yerel rastgelelik (özel üreteç; yalnız görsel durum için)
let _hyS = (Math.random() * 4294967296) >>> 0 || 7;
function hyR() {
  _hyS = (_hyS + 0x6D2B79F5) >>> 0;
  let z = _hyS;
  z = Math.imul(z ^ (z >>> 15), z | 1);
  z ^= z + Math.imul(z ^ (z >>> 7), z | 61);
  return ((z ^ (z >>> 14)) >>> 0) / 4294967296;
}
function hyAr(a, b) { return a + hyR() * (b - a); }
function hyIsaret() { return hyR() < 0.5 ? -1 : 1; }

function hayvanAzHareket() {
  if (typeof aeAzHareket === "function") return aeAzHareket();
  return !!(typeof window !== "undefined" && window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
}

// ---------- tür çalışma nesnesi (resimler) ----------
const _hyTurler = {};
function hayvanTur(kod) {
  let T = _hyTurler[kod];
  if (T) return T;
  const d = HAYVAN_TUR[kod];
  const pr = typeof HAYVAN_PARCA === "object" && HAYVAN_PARCA ? HAYVAN_PARCA[kod] : null;
  if (!d || !pr) return null;
  T = _hyTurler[kod] = {
    kod, d, tip: pr.tip || d.tip, boyPx: pr.boy || d.boyPx, tepki: H_TP[d.tepki], kum: d.kum, yer: pr.yer,
    hazir: false, im: null, w: null, h: null, tuval: null, gw: 0, gh: 0, ayak: 0, bacakBoy: 0, adim: 40, yurHiz: 0,
  };
  T.yurHiz = T.boyPx * 0.45;
  return T;
}

// Bütün parça resimleri yüklendi mi? Yüklendiyse boyutları ve ayak seviyesini hesaplar (bir kez)
function hayvanTurHazirla(T) {
  if (T.hazir) return true;
  const adlar = HAYVAN_PARCALAR[T.tip];
  const im = {}, w = {}, h = {};
  for (const a of adlar) {
    const k = `hayvan-${T.kod}-${a}`;
    const g = typeof gorsel === "function" ? gorsel(k) : null;
    const boy = typeof GORSEL_LISTESI === "object" && GORSEL_LISTESI ? GORSEL_LISTESI[k] : null;
    if (!g || !boy) return false;
    im[a] = g; w[a] = boy[0] / HAYVAN_KAT; h[a] = boy[1] / HAYVAN_KAT;
  }
  T.im = im; T.w = w; T.h = h;
  T.gw = w.govde; T.gh = h.govde;
  const bk = T.tip === "D" ? "on-bacak" : "bacak";
  const yb = T.yer[bk];
  T.ayak = yb[1] * T.gh + (1 - yb[3]) * h[bk];
  T.bacakBoy = (1 - yb[3]) * h[bk];
  const A = (T.tip === "K" ? 26 : 22) * H_DERECE;
  T.adim = Math.max(8, 4 * T.bacakBoy * Math.sin(A)); // bir tam adım döngüsünde gövdenin aldığı yol (ayak kaymasın)
  T.hazir = true;
  return true;
}

// ---------- engel kutuları ve uygunluk ----------
function hayvanEngelKutulari() {
  const k = HY.kutu; k.length = 0;
  HY.uclar.length = 0;
  const ekle = (x, y, w, h) => { if (Number.isFinite(x + y + w + h)) k.push(x, y, x + w, y + h); };
  const g = game;
  let temaK = 0;
  try { temaK = (typeof turUlkesi === "function" && turUlkesi()) ? turUlkesi().kod : ((((g.level || 1) - 1) % 6) + 6) % 6; } catch (e) { temaK = 0; }
  (g.walls || []).forEach((o, i) => {
    if (i < 4) return; // dış sınır: harita kenarı payı ayrıca
    ekle(o.x, o.y, o.w, o.h);
    if (o.donati) return;
    try {
      if (typeof yolculukCizilenKutu === "function") {
        const b = yolculukCizilenKutu(o, o.tur === "obje1" || o.tur === "obje2" ? o.tur : "duvar", temaK);
        if (b) ekle(b.x, b.y, b.w, b.h);
      }
    } catch (e) { /* çizilen kutu yok: fiziksel kutu yeter */ }
  });
  for (const q of [g.waters, g.spikes, g.lavas]) for (const o of q || []) ekle(o.x, o.y, o.w, o.h);
  for (const yv of g.yuvalar || []) { const r = (yv.r || 32) * 1.1 + 6; ekle(yv.x - r, yv.y - r, 2 * r, 2 * r); }
  for (const s of g.sandiklar || []) ekle(s.x - 60, s.y - 60, 120, 120);
  if (g.ev && Number.isFinite(g.ev.x)) ekle(g.ev.x, g.ev.y, g.ev.w || 0, g.ev.h || 0);
  for (const p of g._yolculukDonatilar || []) if (typeof p.w === "number") ekle(p.x - p.w / 2, p.y - p.h / 2, p.w, p.h);
  try {
    const cl = typeof calilarHazir === "function" ? calilarHazir() : (g.calilar || []);
    for (const c of cl) ekle(c.x - 50, c.y - 50, 100, 100);
  } catch (e) { /* çalı yok */ }
  for (const kp of g.kopruler || []) {
    try { if (typeof kopruUclari === "function") for (const u of kopruUclari(kp)) HY.uclar.push(u.x, u.y); } catch (e) { /* köprü yok */ }
  }
  hayvanZeminTazele();
  HY.arenaX = Infinity;
  const d = g._yolculukDuzen;
  if (d && d.arena && !d.egik && Number.isFinite(d.arena.x0)) HY.arenaX = d.arena.x0 - 300;
  if (g.yolculuk && typeof yolculukBaslangic === "function") { const b = yolculukBaslangic(); HY.bas.x = b.x; HY.bas.y = b.y; }
  else { HY.bas.x = (g.worldW || 0) / 2; HY.bas.y = (g.worldH || 0) / 2; }
}

// Zemin katmanı (yol/patika parçaları ve leke listesi) kur ya da tazelenince bir kez düz diziye alınır: kare başına ayırma olmasın
function hayvanZeminTazele() {
  const z = game._zeminKatmani;
  HY.zk = z || null;
  HY.lekeler = (z && z.lekeler) || [];
  const s = HY.yol; s.length = 0;
  if (!z) return;
  for (const liste of [z.yollar, z.patikalar]) {
    for (const yol of liste || []) {
      const pt = (Array.isArray(yol.ornekler) && yol.ornekler.length > 1) ? yol.ornekler : (yol && yol.noktalar);
      if (!Array.isArray(pt) || pt.length < 2) continue;
      const yari = (yol.gen || 64) / 2;
      for (let i = 0; i < pt.length - 1; i++) {
        const w = ((pt[i].w || 1) + (pt[i + 1].w || 1)) / 2;
        s.push(pt[i].x, pt[i].y, pt[i + 1].x, pt[i + 1].y, yari * w);
      }
    }
  }
}
// (x, y) yolun ya da patikanın üstünde mi? (zeminKatmaniYolMu ile aynı ölçü, ayırmasız)
function hayvanYolda(x, y) {
  const s = HY.yol;
  for (let i = 0; i < s.length; i += 5) {
    const ax = s[i], ay = s[i + 1], dx = s[i + 2] - ax, dy = s[i + 3] - ay, uz = dx * dx + dy * dy;
    let t = uz ? ((x - ax) * dx + (y - ay) * dy) / uz : 0;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const ex = x - (ax + dx * t), ey = y - (ay + dy * t);
    if (ex * ex + ey * ey <= s[i + 4] * s[i + 4]) return true;
  }
  return false;
}

// Kum, taş döşeme ya da kuru toprak lekesinde mi? (çayır şartı)
const HAYVAN_CAYIRSIZ = /zemin-kum|zemin-yol-tas|zemin-catlak-tas|zemin-kuru|zemin-kiragi|zemin-yosunlu-tas/;

// Ayırmasız hızlı denetim: harita kenarı, engel kutuları (duvar, su, diken, lav, yuva, sandık, çalı, donatı), köprü uçları, yol, leke
function hayvanHizliUygun(x, y, r, kumOk) {
  const g = game, W = g.worldW || 0, H = g.worldH || 0;
  if (x < 80 || y < 80 || x > W - 80 || y > H - 80) return false;
  const k = HY.kutu, r2 = r * r;
  for (let i = 0; i < k.length; i += 4) {
    const dx = x < k[i] ? k[i] - x : x > k[i + 2] ? x - k[i + 2] : 0, dy = y < k[i + 1] ? k[i + 1] - y : y > k[i + 3] ? y - k[i + 3] : 0;
    if (dx * dx + dy * dy < r2) return false;
  }
  const u = HY.uclar;
  for (let i = 0; i < u.length; i += 2) { const dx = u[i] - x, dy = u[i + 1] - y; if (dx * dx + dy * dy < 3600) return false; }
  if (hayvanYolda(x, y)) return false;
  if (!kumOk) {
    const L = HY.lekeler;
    if (L) for (let i = 0; i < L.length; i++) {
      const l = L[i];
      if (l.doku && HAYVAN_CAYIRSIZ.test(l.doku) && (x - l.x) * (x - l.x) + (y - l.y) * (y - l.y) < l.r * l.r * 0.81) return false;
    }
  }
  return true;
}

// Tam denetim (doğuş ve sınama): hızlı denetim + oyunun çarpışma işlevleri + köprü şeridi
function hayvanUygun(x, y, r, kumOk) {
  const g = game;
  if (!g || !g.walls) return false;
  if (!hayvanHizliUygun(x, y, r, kumOk)) return false;
  if (typeof collidesWalls === "function" && collidesWalls(x, y, r)) return false;
  if (typeof collidesWaters === "function" && collidesWaters(x, y, r)) return false;
  if (typeof collidesSpikes === "function" && collidesSpikes(x, y, r)) return false;
  if (typeof collidesLavas === "function" && collidesLavas(x, y, r)) return false;
  if (typeof koprudeMi === "function" && koprudeMi(x, y, r)) return false;
  return true;
}

// Doğuş için ek koşullar: yolun 24 px yakını, oyuncunun doğuş noktası, arena kapısı ve boss alanı
function hayvanDogusOk(x, y, T) {
  if (!hayvanUygun(x, y, T.boyPx / 2 + 14, T.kum)) return false;
  if (hayvanYolda(x + 24, y) || hayvanYolda(x - 24, y) || hayvanYolda(x, y + 24) || hayvanYolda(x, y - 24)) return false;
  if (Math.hypot(x - HY.bas.x, y - HY.bas.y) < 260) return false;
  if (x > HY.arenaX) return false;
  return true;
}

function hayvanlariSifirla() {
  HY.liste.length = 0; HY.walls = null; HY.waters = null; HY.zaman = 0; HY.pOk = false; HY.pHiz = 0;
}

function hayvanBolumTurleri() {
  let l = [];
  try {
    if (game.dunyaTuru) l = HAYVAN_ULKE[typeof yolculukUlkeKodu === "function" ? yolculukUlkeKodu() : "-"] || [];
    else if (typeof getTheme === "function" && typeof LEVEL_THEMES !== "undefined" && getTheme() === LEVEL_THEMES[1]) l = HAYVAN_TEMA.orman;
  } catch (e) { l = []; }
  return l.filter((k) => hayvanTur(k));
}

function hayvanYeni(T, x, y, grup, ox, oy) {
  return {
    T, kod: T.kod, x, y, x0: x, y0: y, grup, ox, oy, yon: hyIsaret(), r: T.boyPx / 2 + 14, boy: T.boyPx,
    durum: H_BAK, t: 0, sure: 1, faz: hyR() * 6.28, hx: x, hy: y, hiz: T.yurHiz, ang: 0, faz2: hyR() * 6.28,
    ha: 0, haH: 0, kuyA: 0, bob: 0, la1: 0, la2: 0, la3: 0, la4: 0, kanA: 0, kanG: false, sy: 1, yatTr: 0, alfa: 1, alt: 0, zip: 0,
    gorunur: false, parcali: true, d2: 0, sakin: 0, zT: 0, zkx: 0, zky: 0, tp: 0, fz: 0, cig1: 0, cig2: 0, donus: 0, kalan: 0, dist: 0,
    sayac: 0, hop: 0, yokT: 0, gizli: false, jx: 0, egildi: false, ol: 1, tepkiBak: 0, kanSay: 0, hopH: 0, ex: 0, ey: 0, lx: 0, ly: 0, ucS: 0, maxAlt: 0, cikis: false,
    chk: 0, gx: x, gy: y, sesT: hyAr(12, 25), sesAn: -1e9,
  };
}

// Bölüm kurulumu: tohumlu yerleşim (şartname §5). Aynı bölümde iki kez çağrılırsa aynı yerleri verir.
function hayvanlariKur() {
  hayvanlariSifirla();
  if (typeof game === "undefined" || !game || !game.walls) return;
  HY.walls = game.walls; HY.waters = game.waters;
  const turler = hayvanBolumTurleri();
  if (HY.istenen.length && typeof hayvanResimleriBirak === "function") hayvanResimleriBirak(HY.istenen.filter((k) => !turler.includes(k)));
  HY.istenen = turler.slice();
  if (!turler.length) return;
  if (typeof hayvanResimleriIste === "function") hayvanResimleriIste(turler);
  hayvanSesYukle(turler);
  hayvanEngelKutulari();
  const bolum = game.level || 1, ulke = typeof yolculukUlkeKodu === "function" ? yolculukUlkeKodu() : "-";
  let sayac = 0;
  const rnd = () => (typeof yolculukRastgele === "function" ? yolculukRastgele(bolum, ulke, "hayvan", sayac++) : hyR());
  const W = game.worldW || 0, H = game.worldH || 0;
  const grupSayi = Math.max(1, Math.min(HAYVAN_GRUP_EN_COK, Math.round((W * H) / 1.0e6))); // HAY2: 6 → 8 grup
  const merkezler = [];
  let toplam = 0;
  for (let gi = 0; gi < grupSayi && toplam < HAYVAN_EN_COK; gi++) {
    const T = hayvanTur(turler[gi % turler.length]);
    let boyut = T.d.grup === "s" ? 2 + Math.floor(rnd() * 3) : T.d.grup === "k" ? 1 + Math.floor(rnd() * 2) : 1;
    boyut = Math.min(boyut, HAYVAN_EN_COK - toplam);
    let mx = 0, my = 0, bulundu = false;
    for (let dn = 0; dn < 500 && !bulundu; dn++) {
      const x = 80 + rnd() * Math.max(1, W - 160), y = 80 + rnd() * Math.max(1, H - 160);
      if (!hayvanDogusOk(x, y, T)) continue;
      let yakin = false;
      for (const m of merkezler) if (Math.hypot(m.x - x, m.y - y) < 420) { yakin = true; break; }
      if (yakin) continue;
      mx = x; my = y; bulundu = true;
    }
    if (!bulundu) continue;
    merkezler.push({ x: mx, y: my });
    for (let i = 0; i < boyut; i++) {
      for (let dn = 0; dn < 80; dn++) {
        const a = rnd() * Math.PI * 2, d = i === 0 ? 0 : 30 + rnd() * 60;
        const x = mx + Math.cos(a) * d, y = my + Math.sin(a) * d;
        if (!hayvanDogusOk(x, y, T)) continue;
        let degiyor = false;
        for (const o of HY.liste) if (Math.hypot(o.x - x, o.y - y) < (o.boy + T.boyPx) / 4 + 8) { degiyor = true; break; }
        if (degiyor) continue;
        const h = hayvanYeni(T, x, y, gi, mx, my);
        HY.liste.push(h); toplam++;
        // başlangıç durumu: kendi rastgeleliği, saatler kişiye özel kaydırılır
        const r = hyR();
        hayvanDurum(h, r < 0.4 ? H_OTLA : r < 0.7 ? H_BAK : r < 0.85 ? H_YURU : H_YAT);
        h.t = hyR() * h.sure * 0.8;
        break;
      }
    }
  }
}

// ---------- durumlar ----------
function hayvanHedefSec(h) {
  for (let dn = 0; dn < 6; dn++) {
    const a = hyR() * Math.PI * 2, d = hyAr(20, 90);
    const x = h.ox + Math.cos(a) * d, y = h.oy + Math.sin(a) * d;
    if (!hayvanUygun(x, y, h.r, h.T.kum)) continue;
    let yakin = false;
    for (const o of HY.liste) if (o !== h && Math.hypot(o.x - x, o.y - y) < (o.boy + h.boy) / 4) { yakin = true; break; }
    if (yakin) continue;
    h.hx = x; h.hy = y;
    return true;
  }
  return false;
}

function hayvanDurum(h, d) {
  if (HY.az && (d === H_YURU || d === H_OTLA)) d = H_BAK; // hareketi azalt: yalnız bakar ve yatar
  h.durum = d; h.t = 0; h.fz = 0; h.alt = 0; h.zip = 0; h.kanG = false; h.sy = 1; h.alfa = 1; h.gizli = false;
  if (d === H_YURU) {
    h.sure = hyAr(3, 7); h.hiz = h.T.yurHiz * hyAr(0.9, 1.1);
    if (!hayvanHedefSec(h)) { hayvanDurum(h, H_BAK); return; }
    h.yon = h.hx < h.x ? -1 : 1;
  } else if (d === H_OTLA) {
    h.sure = hyAr(4, 9); h.cig1 = h.sure * hyAr(0.25, 0.4); h.cig2 = h.sure * hyAr(0.65, 0.8);
  } else if (d === H_BAK) {
    h.sure = hyAr(2, 5);
    if (hyR() < 0.3) h.yon = -h.yon;
  } else if (d === H_YAT) {
    h.sure = hyAr(8, 20);
  }
}
function hayvanSonraki(h) {
  const d = h.durum, r = hyR();
  if (HY.az) { hayvanDurum(h, r < 0.6 ? H_BAK : H_YAT); return; }
  if (d === H_YURU) hayvanDurum(h, r < 0.45 ? H_OTLA : r < 0.7 ? H_BAK : r < 0.85 ? H_YAT : H_YURU);
  else if (d === H_OTLA) hayvanDurum(h, r < 0.5 ? H_BAK : H_YURU);
  else if (d === H_BAK) hayvanDurum(h, r < 0.45 ? H_YURU : r < 0.85 ? H_OTLA : H_YAT);
  else hayvanDurum(h, H_BAK);
}

// Tepki bitti: 6-10 sn sakinleşme, sonra bakınma
function hayvanTepkiBitir(h) {
  h.sakin = hyAr(6, 10);
  h.alfa = 1; h.alt = 0; h.zip = 0; h.kanG = false; h.sy = 1; h.gizli = false; h.yatTr = 0;
  hayvanDurum(h, H_BAK);
}

// Adım atar. Her adımda ayırmasız hızlı denetim (kutular, yol, leke, harita kenarı), 12. adımda oyunun tam çarpışma denetimi
// (engelCarpisir her çağrıda küçük nesne üretir). Uygunsuzsa son uygun noktaya döner ve false verir (en çok 12 adım payı: birkaç px,
// uygunluk yarıçapının çok altında).
function hayvanIlerle(h, ang, v, dt) {
  const nx = h.x + Math.cos(ang) * v * dt, ny = h.y + Math.sin(ang) * v * dt;
  if (!hayvanHizliUygun(nx, ny, h.r, h.T.kum)) { h.x = h.gx; h.y = h.gy; return false; }
  if (++h.chk % 12 === 0) {
    if (!hayvanUygun(nx, ny, h.r, h.T.kum)) { h.x = h.gx; h.y = h.gy; return false; }
    h.gx = nx; h.gy = ny;
  }
  h.x = nx; h.y = ny;
  return true;
}

// Tepkiyi başlat (kaynak: tetikleyen nesne; oyuncu, hayalet ya da mermi)
function hayvanTepki(h, kaynak) { if (kaynak) hayvanTepkiXY(h, kaynak.x, kaynak.y); }
function hayvanTepkiXY(h, kx, ky) {
  if (HY.az) { // hareketi azalt: yalnız başını çevirir
    h.yon = kx < h.x ? -1 : 1; h.tepkiBak = 2; h.sakin = hyAr(6, 10);
    return;
  }
  const T = h.T;
  h.durum = H_TEPKI; h.tp = T.tepki; h.t = 0; h.fz = 0; h.zkx = kx; h.zky = ky; h.donus = 0; h.egildi = false; h.dist = 0; h.sayac = 0;
  h.alt = 0; h.zip = 0; h.gizli = false; h.cikis = false;
  hayvanSesCal(h, true); // ürkme/kaçış/uçuş/merak: tepki başlarken ses
  const uzak = Math.atan2(h.y - ky, h.x - kx);
  h.ang = uzak + hyAr(-35, 35) * H_DERECE;
  if (h.tp === 3) { h.sayac = 3 + Math.floor(hyR() * 4); h.hop = 0; h.t = 0; }
  if (h.tp === 5) h.yon = kx < h.x ? -1 : 1;
  // sürü komşuları 0,1-0,5 sn gecikmeyle ürker
  const L = HY.liste;
  for (let i = 0; i < L.length; i++) {
    const o = L[i];
    if (o !== h && o.grup === h.grup && o.durum !== H_TEPKI && o.sakin <= 0 && o.zT <= 0) { o.zT = hyAr(0.1, 0.5); o.zkx = kx; o.zky = ky; }
  }
}

// ---------- güncelleme ----------
function hayvanlariGuncelle(dt) {
  if (typeof game === "undefined" || !game || !game.walls || !game.camera) return;
  if (HY.walls !== game.walls || HY.waters !== game.waters) hayvanlariKur();
  const L = HY.liste, n = L.length;
  if (!n) return;
  if (HY.zk !== game._zeminKatmani) hayvanZeminTazele();
  dt = Math.max(0, Math.min(0.05, dt || 0));
  HY.zaman += dt;
  HY.azT -= dt; // matchMedia her çağrıda nesne üretir: tercih yarım saniyede bir okunur
  if (HY.azT <= 0) { HY.azT = 0.5; HY.az = hayvanAzHareket(); }
  const p = game.player;
  HY.pVar = !!(p && !p.dead && Number.isFinite(p.x) && Number.isFinite(p.y));
  if (HY.pVar) {
    if (HY.pOk && dt > 0) { const d = Math.hypot(p.x - HY.px, p.y - HY.py); HY.pHiz = d < 150 ? d / dt : 0; } else HY.pHiz = 0;
    HY.px = p.x; HY.py = p.y; HY.pOk = true;
  } else { HY.pOk = false; HY.pHiz = 0; }
  // resimler hazır mı (0,3 sn'de bir yokla)
  HY.hazirT -= dt;
  if (HY.hazirT <= 0) {
    HY.hazirT = 0.3;
    for (let i = 0; i < n; i++) if (!L[i].T.hazir) hayvanTurHazirla(L[i].T);
  }
  const cam = game.camera, W = game.W || 0, H = game.H || 0;
  const top = HY.top; top.fill(Infinity);
  let gor = 0;
  for (let i = 0; i < n; i++) {
    const h = L[i];
    h.gorunur = h.alfa > 0.01 && h.x > cam.x - 140 && h.x < cam.x + W + 140 && h.y - h.alt > cam.y - 140 - h.boy && h.y < cam.y + H + 140 + h.boy;
    if (h.gorunur) {
      gor++;
      const dx = h.x - (HY.pOk ? HY.px : cam.x + W / 2), dy = h.y - (HY.pOk ? HY.py : cam.y + H / 2);
      h.d2 = dx * dx + dy * dy;
      // en yakın 8 (ekleme sıralaması, ayırma yok)
      if (h.d2 < top[7]) { let j = 7; while (j > 0 && top[j - 1] > h.d2) { top[j] = top[j - 1]; j--; } top[j] = h.d2; }
    }
  }
  HY.sonSayi = gor;
  const esik = top[7];
  for (let i = 0; i < n; i++) L[i].parcali = gor <= 8 || L[i].d2 <= esik;
  for (let i = 0; i < n; i++) hayvanGuncelle1(L[i], dt);
}

function hayvanBacakSon(h, dt, hizli) {
  const k = 1 - Math.min(1, dt * (hizli ? 14 : 9));
  h.la1 *= k; h.la2 *= k; h.la3 *= k; h.la4 *= k;
}

function hayvanGuncelle1(h, dt) {
  const T = h.T;
  h.t += dt;
  if (h.sakin > 0) h.sakin -= dt;
  if (h.tepkiBak > 0) h.tepkiBak -= dt;
  if (h.zT > 0) {
    h.zT -= dt;
    if (h.zT <= 0 && h.durum !== H_TEPKI && h.sakin <= 0 && HY.pVar) hayvanTepkiXY(h, h.zkx, h.zky);
  }
  // hareketi azalt: tepki ya da hareket durumundayken sakince bakışa geç
  if (HY.az && (h.durum === H_YURU || h.durum === H_OTLA || h.durum === H_TEPKI)) {
    h.alfa = 1; h.alt = 0; h.zip = 0; h.kanG = false; h.sy = 1; h.gizli = false; h.yatTr = 0;
    hayvanDurum(h, H_BAK);
  }
  // görünmeyen hayvan: yalnız durum saati ilerler (konum değişmez); tepki sürerken tam güncellenir
  if (!h.gorunur && h.durum !== H_TEPKI) {
    if (h.t >= h.sure) hayvanSonraki(h);
    return;
  }
  if (!T.hazir && h.durum !== H_TEPKI) { if (h.t >= h.sure) hayvanSonraki(h); return; }
  // seyrek ses: yalnız ekrandayken ve tepkide değilken sayar; çalamazsa süre yeniden kurulur
  if (h.durum !== H_TEPKI && h.gorunur) {
    h.sesT -= dt;
    if (h.sesT <= 0 && !hayvanSesCal(h, false)) h.sesT = hyAr(12, 25);
  }
  // tetik: oyuncu yaklaşınca, yakındaki silah atışı ve hayalet de ürkütür
  if (h.durum !== H_TEPKI && h.sakin <= 0 && h.zT <= 0 && h.gorunur && !h.gizli) hayvanTetikle(h);
  switch (h.durum) {
    case H_YURU: hayvanYuru(h, dt); break;
    case H_OTLA: hayvanOtla(h, dt); break;
    case H_BAK: hayvanBak(h, dt); break;
    case H_YAT: hayvanYat(h, dt); break;
    case H_TEPKI: hayvanTepkiGuncelle(h, dt); break;
  }
  // baş ve kuyruk yumuşak izler
  h.ha += (h.haH - h.ha) * Math.min(1, dt * 8);
}

function hayvanTetikle(h) {
  const g = game;
  let kx = 0, ky = 0, tetik = false;
  if (HY.pVar) {
    const ts = (90 + h.boy) * (HY.pHiz > 120 ? 1.3 : 1);
    const dx = HY.px - h.x, dy = HY.py - h.y;
    if (dx * dx + dy * dy < ts * ts) { kx = HY.px; ky = HY.py; tetik = true; }
  }
  if (!tetik) {
    const gs = g.ghosts;
    if (gs) for (let i = 0; i < gs.length; i++) {
      const q = gs[i], dx = q.x - h.x, dy = q.y - h.y;
      if (dx * dx + dy * dy < 22500) { kx = q.x; ky = q.y; tetik = true; break; }
    }
  }
  if (!tetik) {
    const ps = g.projectiles;
    if (ps) for (let i = 0; i < ps.length; i++) {
      const q = ps[i], dx = q.x - h.x, dy = q.y - h.y;
      if (dx * dx + dy * dy < 22500) { kx = q.x; ky = q.y; tetik = true; break; }
    }
  }
  if (tetik) hayvanTepkiXY(h, kx, ky);
}

// YUR1: yerdeki ayak sabit hızla geriye gider (sinüste ortada fazla hızlı, uçta yavaştı: ayak kayıyordu); dönüşler yumuşak
function hayvanDalga(f) { return Math.asin(0.985 * Math.sin(f)) / 1.3974; }
// Bacak açısı A olan yürüyüşte bir döngünün yolu (T.adim, yürüyüş açısı içindir)
function hayvanCevrim(T, A) { return T.adim * Math.sin(A * H_DERECE) / Math.sin((T.tip === "K" ? 26 : 22) * H_DERECE); }
function hayvanYuru(h, dt) {
  const T = h.T;
  const dx = h.hx - h.x, dy = h.hy - h.y, d = Math.hypot(dx, dy);
  if (d < 3 || h.t >= h.sure) { hayvanSonraki(h); return; }
  const adim = Math.min(d, h.hiz * dt), x0 = h.x, y0 = h.y;
  const a = Math.atan2(dy, dx);
  if (!hayvanIlerle(h, a, adim / Math.max(dt, 1e-6), dt)) {
    if (++h.donus > 3 || !hayvanHedefSec(h)) { hayvanDurum(h, H_BAK); return; }
  }
  if (Math.abs(dx) > 2) h.yon = dx < 0 ? -1 : 1;
  h.faz += (Math.hypot(h.x - x0, h.y - y0) / T.adim) * 6.2832; // gerçekten gidilen yol
  const s = hayvanDalga(h.faz), A = T.tip === "K" ? 26 : 22;
  h.la1 = A * s; h.la2 = -A * s; h.la3 = -A * s; h.la4 = A * s;
  h.bob = 1.5 * Math.abs(s);
  h.haH = -0.5 + 3.5 * Math.sin(h.faz + 1);
  h.kuyA = 10 * Math.sin(h.faz * 1.3);
  h.sy = 1;
}

function hayvanOtla(h, dt) {
  const T = h.T;
  if (h.t >= h.sure) { hayvanSonraki(h); return; }
  hayvanBacakSon(h, dt, false);
  const cig = (h.t >= h.cig1 && h.t < h.cig1 + 0.6) || (h.t >= h.cig2 && h.t < h.cig2 + 0.6);
  const ino = T.tip === "K" ? 50 : 55;
  if (cig) h.haH = -4 + Math.sin(h.t * 38) * 2;
  else h.haH = ino + 5 * Math.sin(h.t * 13.8 + h.faz2);
  h.kuyA = (h.t > h.sure * 0.5 && h.t < h.sure * 0.5 + 0.5) ? 18 * Math.sin((h.t - h.sure * 0.5) * 20) : h.kuyA * (1 - Math.min(1, dt * 6));
  h.bob *= 1 - Math.min(1, dt * 8);
  h.sy = 1;
}

function hayvanBak(h, dt) {
  if (h.t >= h.sure) { hayvanSonraki(h); return; }
  hayvanBacakSon(h, dt, false);
  h.haH = h.tepkiBak > 0 ? -10 : 2 + 5 * Math.sin(h.t * 0.9 + h.faz2) + 5 * Math.sin(h.t * 1.7 + h.faz);
  h.kuyA = 5 * Math.sin(h.t * 2.1 + h.faz2) * (Math.sin(h.t * 0.5 + h.faz) > 0.4 ? 1.6 : 0.5);
  h.sy = 1 + 0.015 * Math.sin(h.t * 2.5133);
  h.bob *= 1 - Math.min(1, dt * 8);
}

function hayvanYat(h, dt) {
  if (h.t >= h.sure) { h.yatTr = 0; hayvanDurum(h, H_BAK); return; }
  hayvanBacakSon(h, dt, true);
  const u = h.t < 0.35 ? h.t / 0.35 : h.t > h.sure - 0.35 ? Math.max(0, (h.sure - h.t) / 0.35) : 1;
  h.yatTr = u;
  h.sy = 1 + 0.015 * Math.sin(h.t * 2.5133);
  h.haH = 0; h.bob = 0;
}

// ---------- tepkiler (şartname §4.4) ----------
function hayvanTepkiGuncelle(h, dt) {
  const T = h.T;
  const t = h.t;
  const kx = h.zkx, ky = h.zky;
  switch (h.tp) {
    case 1: { // kaç: irkilme, sonra oyuncudan uzağa koşu
      if (h.fz === 0) {
        h.sy = 0.94; h.haH = -15; hayvanBacakSon(h, dt, true);
        if (t >= 0.15) { h.fz = 1; h.t = 0; h.sure = hyAr(1.8, 3); h.hiz = Math.min(150, T.yurHiz * 3); h.sy = 1; h.yon = Math.cos(h.ang) < 0 ? -1 : 1; }
      } else {
        const kal = h.sure - h.t;
        const v = h.hiz * (kal < 0.5 ? Math.max(0.15, kal / 0.5) : 1);
        if (!hayvanIlerle(h, h.ang, v, dt)) {
          if (++h.donus > 3) { hayvanTepkiBitir(h); return; }
          h.ang += (h.donus % 2 ? 1 : -1) * 60 * H_DERECE;
          h.yon = Math.cos(h.ang) < 0 ? -1 : 1;
        }
        h.faz += (v / hayvanCevrim(T, 34)) * 6.2832 * dt;
        const s = hayvanDalga(h.faz), A = 34;
        if (T.tip === "K") { h.la1 = A * s; h.la3 = -A * s; } else { h.la1 = A * s; h.la2 = -A * s; h.la3 = -A * s; h.la4 = A * s; }
        h.bob = 2.5 * Math.abs(s); h.haH = -6 + 4 * Math.sin(h.faz + 1);
        h.kuyA = h.kod === "yaban-domuzu" ? -40 : 14 * Math.sin(h.faz * 1.3);
        if (h.t >= h.sure) hayvanTepkiBitir(h);
      }
      break;
    }
    case 2: { // ürk: küçük sıçrama, kısa tırıs, dönüp bakış
      if (h.fz === 0) {
        if (h.t === dt || h.hopH === 0) h.hopH = hyAr(8, 12);
        const u = Math.min(1, t / 0.25);
        h.zip = Math.sin(u * Math.PI) * h.hopH; h.haH = -12; hayvanBacakSon(h, dt, true);
        if (T.tip === "K" && T.im && T.im.kanat) { h.kanG = true; h.kanA = -10 + 55 * Math.sin(t * 25); }
        if (t >= 0.25) {
          h.fz = 1; h.t = 0; h.zip = 0; h.hopH = 0; h.kanG = false; h.dist = 0; h.kalan = hyAr(60, 110); h.hiz = T.yurHiz * 2;
          h.yon = Math.cos(h.ang) < 0 ? -1 : 1;
        }
      } else if (h.fz === 1) {
        const v = h.hiz;
        if (!hayvanIlerle(h, h.ang, v, dt)) {
          if (++h.donus > 3) { h.fz = 2; h.t = 0; }
          else { h.ang += (h.donus % 2 ? 1 : -1) * 60 * H_DERECE; h.yon = Math.cos(h.ang) < 0 ? -1 : 1; }
        } else h.dist += v * dt;
        h.faz += (v / hayvanCevrim(T, 28)) * 6.2832 * dt;
        const s = hayvanDalga(h.faz), A = 28;
        if (T.tip === "K") { h.la1 = A * s; h.la3 = -A * s; } else { h.la1 = A * s; h.la2 = -A * s; h.la3 = -A * s; h.la4 = A * s; }
        h.bob = 2 * Math.abs(s); h.haH = -4;
        if (T.tip === "K" && T.im && T.im.kanat && h.t < 0.6) { h.kanG = true; h.kanA = -10 + 55 * Math.sin(h.t * 22); } else h.kanG = false;
        if (h.dist >= h.kalan) { h.fz = 2; h.t = 0; }
      } else { // dön ve bak
        hayvanBacakSon(h, dt, false); h.kanG = false;
        if (h.t < 0.05) h.yon = (HY.pOk ? HY.px : kx) < h.x ? -1 : 1;
        h.haH = -8; h.bob *= 0.8;
        if (h.t >= 0.6) hayvanTepkiBitir(h);
      }
      break;
    }
    case 3: { // zıpla: 3-6 sıçrama (pronk); gölge yerde kalır
      const sure = 0.35;
      const u = (h.t % sure) / sure;
      const hopNo = Math.floor(h.t / sure);
      if (hopNo !== h.hop) { // yeni sıçrama: yön ±20° değişir
        h.hop = hopNo;
        h.ang += hyAr(-20, 20) * H_DERECE;
      }
      if (hopNo >= h.sayac) { h.zip = 0; hayvanTepkiBitir(h); return; }
      h.zip = Math.sin(u * Math.PI) * h.boy * 0.6;
      const v = (h.boy * 1.1) / sure;
      h.yon = Math.cos(h.ang) < 0 ? -1 : 1;
      if (!hayvanIlerle(h, h.ang, v, dt)) h.ang += 90 * H_DERECE * hyIsaret();
      const g = 12 * (1 - Math.sin(u * Math.PI));
      const bacakAc = T.kod === "antilop" ? 6 : 28;
      const sg = T.kod === "antilop" ? 1 : -1;
      h.la1 = -bacakAc * sg * (1 - u) + g; h.la3 = h.la1; h.la2 = bacakAc * sg * (1 - u) - g; h.la4 = h.la2;
      if (T.kod === "antilop") { h.la1 = h.la2 = h.la3 = h.la4 = g * 0.6; }
      h.haH = -5; h.kuyA = 12;
      h.sy = 1 + 0.06 * Math.sin(u * Math.PI);
      break;
    }
    case 4: { // uç: çömelme, kanat çırpışı, yükselip uzaklaşma ya da başka noktaya iniş
      if (h.fz === 0) {
        h.sy = 0.9; h.haH = 10; hayvanBacakSon(h, dt, true);
        if (t >= 0.2) {
          h.fz = 1; h.t = 0; h.sy = 1; h.sure = hyAr(1.2, 2.0); h.maxAlt = hyAr(55, 90);
          // iniş noktası: 250-400 px ötede, başka bir çayır noktası; bulunamazsa ekrandan çıkar
          h.cikis = true;
          if (hyR() < 0.6) {
            for (let dn = 0; dn < 8; dn++) {
              const a = h.ang + hyAr(-60, 60) * H_DERECE, d = hyAr(250, 400);
              const x = h.x + Math.cos(a) * d, y = h.y + Math.sin(a) * d;
              if (hayvanUygun(x, y, h.r, T.kum)) { h.lx = x; h.ly = y; h.cikis = false; break; }
            }
          }
          h.ex = h.x; h.ey = h.y;
          h.yon = (h.cikis ? Math.cos(h.ang) : h.lx - h.x) < 0 ? -1 : 1;
        }
      } else if (h.fz === 1) {
        const u = Math.min(1, h.t / h.sure);
        h.kanG = true; h.kanA = -10 + 55 * Math.sin(h.t * 56.5);
        h.la1 = 60; h.la3 = 60; h.haH = -8; h.kuyA = -10; h.bob = 0;
        if (h.cikis) {
          const e = 1 - (1 - u) * (1 - u);
          h.alt = h.maxAlt * e;
          h.x += Math.cos(h.ang) * 230 * dt; h.y += Math.sin(h.ang) * 230 * dt * 0.5;
          h.ex = h.x;
          const cam = game.camera;
          if (u >= 1 && (h.x < cam.x - 160 || h.x > cam.x + (game.W || 0) + 160 || h.y < cam.y - 260 || h.y > cam.y + (game.H || 0) + 260 || h.t > h.sure + 3)) {
            h.fz = 9; h.t = 0; h.yokT = hyAr(8, 14); h.gizli = true; h.alt = 0; h.kanG = false;
          }
        } else {
          const e = u * u * (3 - 2 * u);
          h.x = h.ex + (h.lx - h.ex) * e; h.y = h.ey + (h.ly - h.ey) * e;
          h.alt = h.maxAlt * Math.sin(u * Math.PI);
          if (u >= 1) { h.alt = 0; hayvanTepkiBitir(h); }
        }
      } else { // ekran dışında bekle, sonra kendi yerine döner
        h.alfa = 0; h.alt = 0; h.kanG = false;
        const cam = game.camera;
        const gor = h.x0 > cam.x - 100 && h.x0 < cam.x + (game.W || 0) + 100 && h.y0 > cam.y - 100 && h.y0 < cam.y + (game.H || 0) + 100;
        if (h.t >= h.yokT && !gor) { h.x = h.x0; h.y = h.y0; h.alfa = 1; h.gizli = false; h.cikis = false; hayvanTepkiBitir(h); }
      }
      break;
    }
    case 5: { // merak: kaçmaz, yavaşça yaklaşır; koşarak gelene ürker
      const dx = (HY.pOk ? HY.px : kx) - h.x, dy = (HY.pOk ? HY.py : ky) - h.y, d = Math.hypot(dx, dy);
      if (HY.pHiz > 120) { h.tp = 2; h.fz = 0; h.t = 0; h.hopH = 0; h.ang = Math.atan2(-dy, -dx) + hyAr(-35, 35) * H_DERECE; break; }
      const ts = (90 + h.boy) * 1.4;
      if (d > ts || t > 10 || !HY.pVar) { hayvanTepkiBitir(h); break; }
      h.yon = dx < 0 ? -1 : 1;
      if (d > 40 + h.boy * 0.3) {
        const v = T.boyPx * 0.3;
        hayvanIlerle(h, Math.atan2(dy, dx), v, dt);
        h.faz += (v / hayvanCevrim(T, 18)) * 6.2832 * dt;
        const s = hayvanDalga(h.faz), A = 18;
        if (T.tip === "K") { h.la1 = A * s; h.la3 = -A * s; } else { h.la1 = A * s; h.la2 = -A * s; h.la3 = -A * s; h.la4 = A * s; }
        h.bob = Math.abs(s);
      } else hayvanBacakSon(h, dt, false);
      let hh = -10 + 10 * Math.sin(t * 1.7);
      if (h.kod === "geyik" && d <= 48 + h.boy * 0.3 && !h.egildi) { h.egildi = true; h.kalan = t; }
      if (h.egildi && t - h.kalan < 0.7) hh = 38;
      h.haH = hh; h.kuyA = 20 * Math.sin(t * 8);
      break;
    }
    case 6: { // top: yatan resme (top / kabuk) geçer, 2-4 sn titrer, açılır
      if (h.fz === 0) { h.sure = hyAr(2, 4); h.fz = 1; }
      hayvanBacakSon(h, dt, true);
      const u = t < 0.25 ? t / 0.25 : t > h.sure - 0.25 ? Math.max(0, (h.sure - t) / 0.25) : 1;
      h.yatTr = u;
      h.jx = u >= 1 ? Math.sin(t * 50) * 1 : 0;
      h.sy = 1;
      if (t >= h.sure) { h.yatTr = 0; h.jx = 0; hayvanTepkiBitir(h); }
      break;
    }
    case 7: { // aldırmaz: otlamayı bırakıp başını kaldırır, oyuncuya döner, kulak/kuyruk bir kez sallanır
      if (h.fz === 0) { h.sure = hyAr(2, 3); h.fz = 1; h.yon = kx < h.x ? -1 : 1; }
      hayvanBacakSon(h, dt, false);
      h.haH = -12; h.kuyA = t > 0.6 && t < 1.1 ? 18 * Math.sin((t - 0.6) * 25) : h.kuyA * (1 - Math.min(1, dt * 6));
      h.sy = 1 + 0.015 * Math.sin(t * 2.5133);
      if (t >= h.sure) hayvanTepkiBitir(h);
      break;
    }
    case 8: { // dal: nöbetçi dikilir, sonra yere dalıp kaybolur; 5-9 sn sonra 60 px ötede belirir
      if (h.fz === 0) { // 0,6 sn bak
        h.yatTr = Math.min(1, t / 0.25); h.yon = kx < h.x ? -1 : 1;
        if (t >= 0.6) { h.fz = 1; h.t = 0; }
      } else if (h.fz === 1) { // 0,3 sn'de küçül
        h.yatTr = 1; h.ol = Math.max(0, 1 - t / 0.3); h.alfa = h.ol;
        if (t >= 0.3) { h.fz = 2; h.t = 0; h.yokT = hyAr(5, 9); h.gizli = true; h.alfa = 0; }
      } else if (h.fz === 2) {
        h.alfa = 0;
        if (t >= h.yokT) {
          let ok = false;
          for (let dn = 0; dn < 8 && !ok; dn++) {
            const a = hyR() * 6.2832, x = h.x + Math.cos(a) * 60, y = h.y + Math.sin(a) * 60;
            if (hayvanUygun(x, y, h.r, T.kum)) { h.x = x; h.y = y; ok = true; }
          }
          h.fz = 3; h.t = 0; h.gizli = false;
        }
      } else { // yeniden belirir
        h.alfa = Math.min(1, t / 0.25); h.ol = h.alfa; h.yatTr = 1 - Math.min(1, t / 0.25);
        if (t >= 0.3) { h.ol = 1; h.alfa = 1; hayvanTepkiBitir(h); }
      }
      break;
    }
    default: hayvanTepkiBitir(h);
  }
  h.ha += 0;
}

// ---------- çizim ----------
function hayvanParcaCiz(ctx, im, pw, ph, ax, ay, mx, my, ang) {
  if (ang) {
    const r = ang * H_DERECE;
    ctx.translate(ax, ay); ctx.rotate(r);
    ctx.drawImage(im, -mx * pw, -my * ph, pw, ph);
    ctx.rotate(-r); ctx.translate(-ax, -ay);
  } else ctx.drawImage(im, ax - mx * pw, ay - my * ph, pw, ph);
}

// Ayakta poz: orijinde ayak tabanı (gövde merkezi yatayda). Dört ayaklı: uzak arka, uzak ön, kuyruk, gövde, yakın arka, yakın ön, baş.
// Kuş: uzak bacak, kuyruk, gövde, yakın bacak, baş, (açık) kanat.
function hayvanAyaktaCiz(ctx, T, h) {
  const gw = T.gw, gh = T.gh, x0 = -gw / 2, y0 = -T.ayak - h.bob, Y = T.yer, im = T.im, w = T.w, hh = T.h;
  const fx = 0.07 * gw, fy = -0.03 * gw;
  if (T.tip === "D") {
    const ab = Y["arka-bacak"], ob = Y["on-bacak"], ky = Y.kuyruk, bs = Y.bas;
    hayvanParcaCiz(ctx, im["arka-bacak"], w["arka-bacak"], hh["arka-bacak"], x0 + ab[0] * gw + fx, y0 + ab[1] * gh + fy, ab[2], ab[3], h.la4);
    hayvanParcaCiz(ctx, im["on-bacak"], w["on-bacak"], hh["on-bacak"], x0 + ob[0] * gw + fx, y0 + ob[1] * gh + fy, ob[2], ob[3], h.la3);
    hayvanParcaCiz(ctx, im.kuyruk, w.kuyruk, hh.kuyruk, x0 + ky[0] * gw, y0 + ky[1] * gh, ky[2], ky[3], h.kuyA);
    ctx.drawImage(im.govde, x0, y0, gw, gh);
    hayvanParcaCiz(ctx, im["arka-bacak"], w["arka-bacak"], hh["arka-bacak"], x0 + ab[0] * gw, y0 + ab[1] * gh, ab[2], ab[3], h.la2);
    hayvanParcaCiz(ctx, im["on-bacak"], w["on-bacak"], hh["on-bacak"], x0 + ob[0] * gw, y0 + ob[1] * gh, ob[2], ob[3], h.la1);
    hayvanParcaCiz(ctx, im.bas, w.bas, hh.bas, x0 + bs[0] * gw, y0 + bs[1] * gh, bs[2], bs[3], h.ha);
  } else {
    const bc = Y.bacak, ky = Y.kuyruk, bs = Y.bas, kn = Y.kanat;
    hayvanParcaCiz(ctx, im.bacak, w.bacak, hh.bacak, x0 + bc[0] * gw + fx, y0 + bc[1] * gh + fy, bc[2], bc[3], h.la3);
    hayvanParcaCiz(ctx, im.kuyruk, w.kuyruk, hh.kuyruk, x0 + ky[0] * gw, y0 + ky[1] * gh, ky[2], ky[3], h.kuyA);
    ctx.drawImage(im.govde, x0, y0, gw, gh);
    hayvanParcaCiz(ctx, im.bacak, w.bacak, hh.bacak, x0 + bc[0] * gw, y0 + bc[1] * gh, bc[2], bc[3], h.la1);
    hayvanParcaCiz(ctx, im.bas, w.bas, hh.bas, x0 + bs[0] * gw, y0 + bs[1] * gh, bs[2], bs[3], h.ha);
    if (h.kanG) hayvanParcaCiz(ctx, im.kanat, w.kanat, hh.kanat, x0 + kn[0] * gw, y0 + kn[1] * gh, kn[2], kn[3], h.kanA);
  }
}

// Uzaktaki hayvanlar için tek resimli ayakta poz: tür başına bir kez tuvale dizilir (nötr poz, 2× çözünürlük)
const _hyNotr = { bob: 0, la1: 0, la2: 0, la3: 0, la4: 0, ha: 0, kuyA: 0, kanG: false, kanA: 0 };
function hayvanAyaktaTuval(tur) {
  const T = typeof tur === "string" ? hayvanTur(tur) : tur;
  if (!T || !T.hazir) return null;
  if (T.tuval) return T.tuval;
  const Wc = Math.ceil(T.gw * 3), Hc = Math.ceil(T.boyPx * 1.4 + 8), K = 2;
  let c;
  try { c = typeof OffscreenCanvas === "function" ? new OffscreenCanvas(Wc * K, Hc * K) : document.createElement("canvas"); } catch (e) { c = document.createElement("canvas"); }
  c.width = Wc * K; c.height = Hc * K;
  const x = c.getContext("2d");
  if (!x) return null;
  x.scale(K, K); x.translate(Wc / 2, Hc - 4);
  hayvanAyaktaCiz(x, T, _hyNotr);
  T.tuval = { c, w: Wc, h: Hc, ox: Wc / 2, oy: Hc - 4 };
  return T.tuval;
}

function hayvanCiz1(ctx, h) {
  const T = h.T;
  const yatik = h.yatTr > 0.001 && (h.durum === H_YAT || h.tp === 6 || h.tp === 8);
  ctx.save();
  const a0 = ctx.globalAlpha;
  ctx.translate(h.x + h.jx, h.y - h.alt - h.zip);
  const ol = (h.alt > 4 ? 1.2 : 1) * (h.ol || 1);
  ctx.scale(h.yon * ol, ol * (h.sy || 1));
  if (yatik) {
    const u = h.yatTr, yw = T.w.yatan, yh = T.h.yatan;
    if (u < 0.999) { // ayakta dizilişi dikeyde %70'e ezilir, yatan resim %115'ten %100'e açılır
      ctx.globalAlpha = a0 * h.alfa * (1 - u);
      ctx.save(); ctx.scale(1, 1 - 0.3 * u); hayvanAyaktaCiz(ctx, T, h); ctx.restore();
    }
    ctx.globalAlpha = a0 * h.alfa * u;
    const s = 1.15 - 0.15 * u;
    const nf = window.canliNefesOrani ? canliNefesOrani(HY.zaman, h.faz) : 1; // CAN1: yatan hayvan soluk alır (canli-anim.js; az hareket: 1)
    ctx.drawImage(T.im.yatan, -yw * s / 2, -yh * s * nf + 2, yw * s, yh * s * nf);
  } else {
    ctx.globalAlpha = a0 * h.alfa;
    const tv = !h.parcali ? hayvanAyaktaTuval(T) : null;
    if (tv && h.durum !== H_TEPKI) ctx.drawImage(tv.c, -tv.ox, -tv.oy, tv.w, tv.h);
    else hayvanAyaktaCiz(ctx, T, h);
  }
  ctx.restore();
}

function hayvanlariCiz(ctx, kip) {
  if (typeof game === "undefined" || !game || !game.camera || !HY.liste.length) return;
  const L = HY.liste, n = L.length;
  for (let i = 0; i < n; i++) {
    const h = L[i];
    if (!h.gorunur || h.alfa <= 0.01 || !h.T.hazir) continue;
    const ucuyor = h.alt > 4;
    if (kip === "arka") {
      // gölge ayak hizasında bir kez; havadaki hayvanın gölgesi yerde kalır ve küçülür
      const yat = h.yatTr > 0.5 && (h.durum === H_YAT || h.tp === 6);
      const s = (yat ? h.T.w.yatan : h.T.gw) / 36 * (1 - Math.min(0.5, h.alt / 160)) * (h.ol || 1);
      if (typeof zeminGolgesi === "function") {
        const a0 = ctx.globalAlpha;
        ctx.globalAlpha = a0 * h.alfa * (h.zip > 0 || ucuyor ? 0.7 : 1);
        zeminGolgesi(ctx, h.x + h.jx, h.y, s, false);
        ctx.globalAlpha = a0;
      }
      if (!ucuyor) hayvanCiz1(ctx, h);
    } else if (ucuyor) hayvanCiz1(ctx, h);
  }
}
