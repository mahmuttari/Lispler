/* ============================================================
   HAYALET AVCILARI — CAN1: bütün canlılar hareketli (kod + resim hibrit)
   Kullanıcı (3 Aralık 2026): "Oyundaki görsellerde hiçbir canlı yaratık hareketsiz kalmasın. Hepsi mutlaka bir animasyon içerisinde
   olsun. Bunları yine her zamanki gibi kod ve resim hibrit bir çözümle hazırlayalım."
   Bu dosya üç iş yapar:
   1) ENVANTER: oyunda görünen canlıların kaydı (CANLI_ENVANTER) ve her canlının hareket türü (CANLI_ANIM: ad -> tür).
   2) GÖMÜLÜ CANLI KATMANI: ülke objesi resimlerine (ulke-XX-n) gömülü canlılar. İki katman birlikte çalışır:
      - PARÇA: Codex ile üretilen taban + parça paftaları (gorsel/CHATGPT-ISTEMI-UYUM.md CA01-CA04, pr-ulke-XX-n-*); parçalar
        engeller.js'in OBJE_PARCA düzenine (ANM2) eklenir, hareketleri sürekli (surekli) ya da pencereli olur.
      - NEFES/SALLANMA KATMANI (canliAnimUst): resmin canlı bölgesi (taban ya da özgün resim) yumuşak kenarlı bir kesit olarak
        aynı yere, küçük bir dönüşümle (nefes: yukarı doğru %3'e kadar uzama, sallanma, baş eğme, kuyruk dalgası, zıplama)
        yeniden çizilir. Dönüşüm hep dışa/yukarı doğru küçük olduğu için alttaki resimde delik ya da dikiş izi kalmaz.
      Parçası olan canlının parçası bulunan bölgesi kesitlere GİRMEZ (kesit parçanın üstünü örterdi).
   3) Küçük ek canlılar: koi göleti (ENGEL_CANLI.koi), yatan gezen hayvanların nefesi hayvanlar.js'te.
   Kurallar: yalnız GÖRSEL (çarpışma, ağ, puan yok); Math.random yok (faz obje tohumundan); hareketi azalt açıkken dönüşüm sabit
   (kesit hiç çizilmez, parçalar dinlenme pozunda kalır); kare başına yeni nesne/yol kurulmaz (kesitler bir kez pişer,
   dönüşüm paylaşılan tek nesneye yazılır).
   Kancalar: engeller.js engelleriCiz (obje çiziminden sonra tek satır: canliAnimUst), engeller.js dışa aktarımı (OBJE_PARCA_HAREKET),
   ulke-aileleri.js koiGoleti (koi canlı katmana geçer), hayvanlar.js hayvanCiz1 (yatan nefes), index.html (bu dosya).
   Sınama: test/can1-canli.test.mjs.
   ============================================================ */
(function () {
  "use strict";
  const DEG = Math.PI / 180, TAU = Math.PI * 2;

  // ------------------------------------------------------------------------------------------------
  // 1) Hareket dönüşümü: saf işlev (tür, zaman, faz, genlik, az hareket) -> paylaşılan çıktı nesnesi
  //    a: dönme (radyan), sx/sy: ölçek, tx/ty: öteleme (kesit boyuna oranla). Çıktı her çağrıda aynı nesnedir (bellek ayrılmaz).
  // ------------------------------------------------------------------------------------------------
  const CIKTI = { a: 0, sx: 1, sy: 1, tx: 0, ty: 0 };
  function sifirla(o) { o.a = 0; o.sx = 1; o.sy = 1; o.tx = 0; o.ty = 0; return o; }
  // Tohumlu olay penceresi: her P saniyede bir, d saniye süren 0..1 çan eğrisi (faz her canlıda farklı)
  function olay(t, faz, P, d) {
    const x = ((t / P + faz) % 1) * P;
    if (x >= d) return 0;
    const s = Math.sin(Math.PI * x / d);
    return s * s;
  }
  // Obje tohumu + bölge sırasından 0..1 faz (deterministik; Math.random yok)
  function canliAnimFaz(tohum, i) {
    let h = (((tohum >>> 0) || 0x9e3779b9) + Math.imul((i | 0) + 1, 0x85ebca6b)) >>> 0;
    h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) >>> 0;
    h = Math.imul(h ^ (h >>> 12), 0x297a2d39) >>> 0;
    return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
  }
  // Hareket türleri: nefes, kafa, sal, kuyruk, zipla, kanat
  const TURLER = ["nefes", "kafa", "sal", "kuyruk", "zipla", "kanat"];
  function canliAnimDonusum(tur, t, faz, g, az, cikti) {
    const o = sifirla(cikti || CIKTI);
    if (az) return o; // hareketi azalt: dönüşüm sabit
    g = g || 1;
    switch (tur) {
      case "nefes": { // göğüs şişer: yukarı doğru %3'e kadar uzama (aşağı küçülme yok: alttaki resim hep örtülü kalır)
        const s = Math.sin(TAU * (t / 3.6 + faz)), u = 0.5 + 0.5 * s;
        o.sy = 1 + 0.032 * g * u; o.sx = 1 + 0.010 * g * u; o.a = 0.6 * DEG * g * s; break;
      }
      case "kafa": { // baş hafif sallanır; ara sıra daha belirgin bir bakınma
        const ph = TAU * (t / 4.1 + faz), ol = olay(t, faz, 7.5, 1.2);
        o.a = (2.8 * Math.sin(ph) + 6.5 * ol * Math.sin(TAU * t * 1.4)) * DEG * g;
        o.sy = 1 + 0.014 * g * (0.5 + 0.5 * Math.sin(ph)); o.ty = -0.012 * g * ol; break;
      }
      case "sal": { // ağırlık aktarma / salınma
        const s = Math.sin(TAU * (t / 3.1 + faz));
        o.a = 2.4 * DEG * g * s; o.sx = 1 + 0.008 * g * (0.5 + 0.5 * s); o.sy = 1 + 0.012 * g * (0.5 + 0.5 * Math.sin(TAU * (t / 3.1 + faz) + 1.2)); break;
      }
      case "kuyruk": { // kuyruk dalgası: zarfla kabarıp sönen iki sinüs
        const env = 0.55 + 0.45 * Math.sin(TAU * (t / 5 + faz));
        o.a = (7 * Math.sin(TAU * (t / 1.15 + faz)) + 2.5 * Math.sin(TAU * (t / 0.55 + faz * 3))) * env * g * DEG; break;
      }
      case "zipla": { // yavru kuş / civciv: nefes + ara sıra küçük zıplama
        const s = Math.sin(TAU * (t / 2.6 + faz)), ol = olay(t, faz, 4.2, 0.55);
        o.sy = 1 + 0.03 * g * (0.5 + 0.5 * s); o.ty = -0.10 * g * Math.sin(Math.PI * Math.min(1, ol * 1.2)) * (ol > 0 ? 1 : 0); break;
      }
      case "kanat": { // kanat: hafif titreme + ara sıra çırpma
        const ol = olay(t, faz, 5.5, 0.9);
        o.a = -(2 * Math.sin(TAU * (t / 1.4 + faz)) + 11 * ol * Math.abs(Math.sin(TAU * t * 2.3))) * DEG * g; break;
      }
      default: break;
    }
    return o;
  }

  // ------------------------------------------------------------------------------------------------
  // 2) Kesit tablosu. Anahtar = obje resim anahtarı. Parçası olan objede kaynak = taban resmi, yoksa özgün resim.
  //    [ad, x0, y0, x1, y1, tür, pivotX, pivotY, genlik]  (koordinatlar kaynak resme oranla; pivot kesite oranla)
  //    Parçanın (OBJE_PARCA) dinlenme pozunda göründüğü bölgeler kesite alınmaz.
  // ------------------------------------------------------------------------------------------------
  const CANLI_ALAN = {
    // ---- parçalı objeler: kalan canlılar ----
    "ulke-PL-2": [["civciv", 0.58, 0.16, 0.92, 0.41, "zipla", 0.5, 1, 1]],
    "ulke-BR-1": [["tukan", 0.10, 0.34, 0.43, 0.74, "kafa", 0.45, 0.9, 1], ["papagan-bas", 0.58, 0.10, 0.82, 0.33, "kafa", 0.5, 1, 1], ["papagan-kuyruk", 0.82, 0.52, 0.97, 0.80, "kuyruk", 0.3, 0, 0.8]],
    "ulke-IN-2": [["tavus-kosk", 0.57, 0.30, 0.78, 0.52, "kafa", 0.5, 1, 1], ["tavus-bas", 0.20, 0.34, 0.40, 0.52, "kafa", 0.5, 1, 1]],
    "ulke-ZA-2": [["penguen-sol", 0.11, 0.27, 0.46, 0.88, "nefes", 0.5, 1, 1], ["penguen-yatan", 0.50, 0.56, 0.98, 0.86, "nefes", 0.5, 1, 1], ["penguen-arka-bas", 0.45, 0.0, 0.68, 0.27, "kafa", 0.5, 1, 1]],
    "ulke-KE-2": [["flamingo-icen", 0.14, 0.38, 0.42, 0.72, "kafa", 0.95, 0.15, 1], ["flamingo-uzun", 0.55, 0.14, 0.85, 0.62, "sal", 0.45, 1, 1], ["flamingo-orta", 0.50, 0.45, 0.64, 0.66, "nefes", 0.5, 1, 1]],
    "ulke-MG-2": [["lemur-ust", 0.50, 0.0, 0.80, 0.46, "nefes", 0.5, 1, 1], ["lemur-orta", 0.12, 0.32, 0.50, 0.80, "nefes", 0.5, 1, 1], ["lemur-orta-kuyruk", 0.06, 0.20, 0.28, 0.58, "kuyruk", 0.8, 1, 0.9], ["lemur-alt", 0.50, 0.55, 0.82, 0.95, "nefes", 0.5, 1, 1], ["lemur-alt-kuyruk", 0.83, 0.50, 0.98, 0.88, "kuyruk", 0.1, 1, 0.9]],
    "ulke-KE-1": [["zurafa-buyuk", 0.0, 0.52, 0.36, 0.86, "nefes", 0.5, 1, 1], ["zurafa-buyuk-kuyruk", 0.0, 0.50, 0.10, 0.75, "kuyruk", 0.8, 0, 1], ["zurafa-yavru-bas", 0.40, 0.33, 0.60, 0.50, "kafa", 0.6, 1, 1.2], ["zurafa-yavru", 0.42, 0.50, 0.70, 0.86, "nefes", 0.5, 1, 1]],
    "ulke-CN-1": [["panda-yavru", 0.10, 0.58, 0.52, 0.93, "nefes", 0.5, 1, 1], ["panda-buyuk-bas", 0.46, 0.18, 0.92, 0.38, "kafa", 0.5, 1, 0.8]],
    "ulke-PE-2": [["lama-buyuk", 0.03, 0.42, 0.55, 0.90, "nefes", 0.5, 1, 1], ["lama-kucuk-bas", 0.58, 0.18, 0.85, 0.55, "kafa", 0.8, 1, 1], ["lama-kucuk", 0.60, 0.50, 0.98, 0.90, "nefes", 0.5, 1, 1]],
    "ulke-MX-2": [["aksolotl-kuyruk", 0.16, 0.46, 0.52, 0.74, "kuyruk", 1, 0.5, 0.9]],
    "ulke-BD-2": [["kaplan", 0.40, 0.28, 0.78, 0.72, "nefes", 0.5, 1, 1], ["kaplan-bas", 0.55, 0.28, 0.78, 0.52, "kafa", 0.5, 1, 1]],
    "ulke-ID-1": [["komodo-buyuk", 0.12, 0.06, 0.86, 0.60, "nefes", 0.5, 1, 1], ["komodo-kucuk", 0.22, 0.44, 0.78, 0.92, "nefes", 0.5, 1, 1]],
    "ulke-ET-2": [["gelada-sol", 0.08, 0.40, 0.42, 0.90, "nefes", 0.5, 1, 1], ["gelada-yavru", 0.58, 0.52, 0.93, 0.93, "nefes", 0.5, 1, 1], ["gelada-buyuk-bas", 0.30, 0.0, 0.80, 0.36, "kafa", 0.5, 1, 0.8]],
    "ulke-SD-2": [["deve-buyuk-bas", 0.38, 0.22, 0.55, 0.42, "kafa", 0.3, 1, 1], ["deve-buyuk", 0.05, 0.38, 0.44, 0.80, "nefes", 0.5, 1, 1], ["deve-kucuk-bas", 0.64, 0.30, 0.80, 0.46, "kafa", 0.7, 1, 1], ["deve-kucuk", 0.73, 0.40, 0.97, 0.72, "nefes", 0.5, 1, 1], ["deve-yatan", 0.64, 0.58, 0.95, 0.88, "nefes", 0.5, 1, 1]],
    "ulke-CI-2": [["fil-buyuk-kulak", 0.06, 0.12, 0.30, 0.45, "sal", 0.95, 0.3, 1.5], ["fil-buyuk", 0.06, 0.45, 0.36, 0.78, "nefes", 0.5, 1, 1], ["fil-ikinci-kulak", 0.78, 0.27, 0.97, 0.62, "sal", 0.1, 0.3, 1.5], ["fil-ikinci", 0.60, 0.42, 0.95, 0.80, "nefes", 0.5, 1, 1]],
    "ulke-CA-2": [["kunduz", 0.35, 0.12, 0.76, 0.52, "nefes", 0.5, 1, 1], ["kunduz-bas", 0.38, 0.10, 0.72, 0.45, "kafa", 0.5, 1, 0.9]],
    "tema5-obje1": [["yavru-ejder-bas", 0.28, 0.0, 0.72, 0.34, "kafa", 0.5, 1, 1], ["yavru-ejder", 0.40, 0.34, 0.62, 0.62, "nefes", 0.5, 1, 1]],
    "ulke-PL-1": [["ejder-bas", 0.34, 0.0, 0.72, 0.40, "kafa", 0.7, 1, 1], ["ejder-kanat", 0.64, 0.24, 0.97, 0.50, "kanat", 0, 1, 1.4], ["ejder-kuyruk", 0.80, 0.58, 0.96, 0.80, "kuyruk", 0.1, 0.3, 1], ["ejder-govde", 0.30, 0.38, 0.74, 0.75, "nefes", 0.5, 1, 1]],
    // ---- CAN1'de taban + parçaya çevrilen objeler ----
    "ulke-CD-1": [["okapi-govde", 0.27, 0.36, 0.70, 0.90, "nefes", 0.5, 1, 1], ["okapi-kafa", 0.62, 0.22, 0.88, 0.40, "kafa", 0.2, 1, 1], ["okapi-kuyruk", 0.24, 0.40, 0.34, 0.66, "kuyruk", 0.7, 0, 1]],
    "ulke-CN-2": [["ejder-kafa", 0.0, 0.0, 0.66, 0.52, "kafa", 0.75, 0.95, 0.9], ["ejder-govde", 0.30, 0.42, 0.90, 0.74, "sal", 0.5, 0.9, 1]],
    "ulke-UZ-1": [["adam", 0.02, 0.36, 0.30, 0.92, "sal", 0.5, 1, 1.2], ["deve1-govde", 0.40, 0.45, 0.66, 0.88, "nefes", 0.5, 1, 1], ["deve2-bas", 0.60, 0.30, 0.74, 0.50, "kafa", 0.7, 1, 1], ["deve2-govde", 0.70, 0.40, 0.97, 0.78, "nefes", 0.5, 1, 1]],
    "ulke-UG-1": [["goril-buyuk-bas", 0.28, 0.15, 0.60, 0.52, "kafa", 0.5, 1, 0.9], ["goril-buyuk", 0.30, 0.50, 0.92, 0.92, "nefes", 0.5, 1, 1], ["goril-yavru-bas", 0.15, 0.52, 0.42, 0.72, "kafa", 0.5, 1, 1.1], ["goril-yavru", 0.14, 0.70, 0.45, 0.90, "nefes", 0.5, 1, 1]],
    "ulke-MM-1": [["balikci", 0.20, 0.10, 0.62, 0.62, "sal", 0.5, 1, 1.2]],
    // ---- özgün resimle (parçasız) ----
    "ulke-TH-1": [["kadin-bas", 0.32, 0.05, 0.80, 0.45, "kafa", 0.55, 1, 0.9], ["kadin-govde", 0.40, 0.38, 0.75, 0.66, "nefes", 0.5, 1, 1]],
  };

  // ------------------------------------------------------------------------------------------------
  // 3) Yeni parçalar (engeller.js OBJE_PARCA): CAN1 paftaları CA01-CA04 (taban + parça, Codex).
  //    yer = parça pivotunun taban resmindeki yeri, en = parça genişliği / taban genişliği.
  // ------------------------------------------------------------------------------------------------
  const YENI_PARCA = {
    "ulke-DE-1": { taban: "pr-ulke-DE-1-taban", sure: 1.8, parcalar: [
      { im: "pr-ulke-DE-1-kus", yer: [0.50, 0.335], pivot: [0.5, 0.9], en: 0.17, hareket: "cik" } ] },
    "ulke-CD-1": { taban: "pr-ulke-CD-1-taban", sure: 1.2, parcalar: [
      { im: "pr-ulke-CD-1-kulak", yer: [0.79, 0.17], pivot: [0.22, 0.92], en: 0.267, hareket: "egil", genlik: 9, titre: 2, devir: 3 } ] },
    "ulke-CN-2": { taban: "pr-ulke-CN-2-taban", sure: 2.0, surekli: true, parcalar: [
      { im: "pr-ulke-CN-2-kuyruk", yer: [0.92, 0.42], pivot: [0.5, 0.93], en: 0.359, hareket: "tutam" } ] },
    "ulke-UZ-1": { taban: "pr-ulke-UZ-1-taban", sure: 2.0, surekli: true, parcalar: [
      { im: "pr-ulke-UZ-1-bas", yer: [0.316, 0.55], pivot: [0.8, 0.95], en: 0.191, hareket: "basS", genlik: 4, per: 3.6 } ] },
    "ulke-UG-1": { taban: "pr-ulke-UG-1-taban", sure: 2.0, surekli: true, parcalar: [
      { im: "pr-ulke-UG-1-bas", yer: [0.70, 0.27], pivot: [0.5, 0.92], en: 0.266, hareket: "basS", genlik: 5, per: 3.2 } ] },
    "ulke-MM-1": { taban: "pr-ulke-MM-1-taban", sure: 2.0, surekli: true, parcalar: [
      { im: "pr-ulke-MM-1-sepet", yer: [0.77, 0.30], pivot: [0.5, 0.04], en: 0.387, hareket: "salinS", genlik: 5, per: 2.6 } ] },
  };
  // Sürekli (parça) hareketleri: engeller.js OBJE_PARCA_HAREKET işlevleriyle aynı imza (u, t, o, parça). u === null: hareket yok
  // (hareketi azalt ya da dinlenme sorgusu): dinlenme pozu. Çıktı paylaşılan tek nesnedir (kare başına bellek ayrılmaz).
  const PM = { aci: 0, sx: 1, sy: 1, alfa: 1 };
  function pmSifir(alfa) { PM.aci = 0; PM.sx = 1; PM.sy = 1; PM.alfa = alfa; return PM; }
  function fazO(o, pc) { return canliAnimFaz(o && o.tohum, (pc && pc.im ? pc.im.length : 0)); }
  const YENI_HAREKET = {
    // guguklu saat kuşu: pencerede (u 0..1) sekiden büyüyerek çıkar, öter (titrer), geri iner; dinlenmede görünmez
    cik(u, t, o, pc) {
      pmSifir(0);
      if (u === null || u < 0) return PM;
      const gir = Math.min(1, u / 0.16), cik = Math.min(1, (1 - u) / 0.16), k = Math.max(0, Math.min(gir, cik));
      const e = k * k * (3 - 2 * k);
      PM.alfa = e > 0.02 ? 1 : 0;
      PM.sx = 0.35 + 0.65 * e; PM.sy = 0.25 + 0.75 * e;
      PM.aci = 5 * DEG * Math.sin(TAU * 7 * u) * e;
      return PM;
    },
    // kuyruk tutamı: sürekli dalgalanır (alev gibi), pivotu kökte
    tutam(u, t, o, pc) {
      pmSifir(1);
      if (u === null) return PM;
      const f = fazO(o, pc);
      PM.aci = (6 * Math.sin(TAU * (t / 1.3 + f)) + 2.5 * Math.sin(TAU * (t / 0.62 + f * 2))) * DEG;
      PM.sy = 1 + 0.04 * Math.sin(TAU * (t / 0.9 + f));
      return PM;
    },
    // baş: sürekli yavaş eğilme + ara sıra bakınma (pc.genlik derece, pc.per saniye)
    basS(u, t, o, pc) {
      pmSifir(1);
      if (u === null) return PM;
      const f = fazO(o, pc), g = pc.genlik || 4, per = pc.per || 3.6, ol = olay(t, f, 8, 1.3);
      PM.aci = (g * Math.sin(TAU * (t / per + f)) + 1.6 * g * ol * Math.sin(TAU * t * 1.3)) * DEG;
      PM.sy = 1 + 0.015 * Math.sin(TAU * (t / per + f) + 1.1);
      return PM;
    },
    // sarkan nesne: sürekli sallanır (pivot üstte)
    salinS(u, t, o, pc) {
      pmSifir(1);
      if (u === null) return PM;
      const f = fazO(o, pc), g = pc.genlik || 5, per = pc.per || 2.6;
      PM.aci = g * DEG * Math.sin(TAU * (t / per + f)) * (0.7 + 0.3 * Math.sin(TAU * (t / 7 + f)));
      return PM;
    },
  };

  // Kayıt: OBJE_PARCA'ya yeni girdiler, OBJE_PARCA_HAREKET'e yeni hareketler (engeller.js dışa aktarır; yoksa sessizce atlanır)
  function kaydet() {
    if (window.OBJE_PARCA) for (const k of Object.keys(YENI_PARCA)) if (!window.OBJE_PARCA[k]) window.OBJE_PARCA[k] = YENI_PARCA[k];
    if (window.OBJE_PARCA_HAREKET) Object.assign(window.OBJE_PARCA_HAREKET, YENI_HAREKET);
  }
  kaydet();

  // ------------------------------------------------------------------------------------------------
  // 4) Çizim: nefes/sallanma kesitleri
  // ------------------------------------------------------------------------------------------------
  const _kesit = new Map(); // "kaynak#i" -> kesit tuvali (kenarı yumuşatılmış); resim yüklenince bir kez pişer
  function kesitAl(srcKey, i, im, a) {
    const an = srcKey + "#" + i;
    let c = _kesit.get(an);
    if (c) return c;
    if (typeof document === "undefined") return null;
    const iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height;
    if (!(iw > 0 && ih > 0)) return null;
    const sx = Math.floor(a[1] * iw), sy = Math.floor(a[2] * ih), w = Math.max(2, Math.ceil(a[3] * iw) - sx), h = Math.max(2, Math.ceil(a[4] * ih) - sy);
    try {
      c = document.createElement("canvas"); c.width = w; c.height = h;
      const x = c.getContext("2d"); if (!x) return null;
      x.drawImage(im, sx, sy, w, h, 0, 0, w, h);
      // kenar yumuşatma: dört kenardan içeri doğru şeffaflığa inen eğim (kesit altındaki aynı piksellerle örtüştüğü için görünmez)
      const F = Math.max(2, Math.round(Math.min(w, h) * 0.14));
      x.globalCompositeOperation = "destination-out";
      const kenar = (x0, y0, x1, y1, rx, ry, rw, rh) => {
        const g = x.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, "rgba(0,0,0,1)"); g.addColorStop(1, "rgba(0,0,0,0)");
        x.fillStyle = g; x.fillRect(rx, ry, rw, rh);
      };
      kenar(0, 0, F, 0, 0, 0, F, h); kenar(w, 0, w - F, 0, w - F, 0, F, h);
      kenar(0, 0, 0, F, 0, 0, w, F); kenar(0, h, 0, h - F, 0, h - F, w, F);
    } catch (e) { return null; }
    _kesit.set(an, c);
    return c;
  }
  function azHareket() {
    return typeof aeAzHareket === "function" ? aeAzHareket() : !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }
  // Obje için kesit yapılandırması (bir kez bakılır): { key, A } ya da null
  function cfgBul(o) {
    if (o.tur !== "obje1" && o.tur !== "obje2") return null;
    const key = typeof objeResimAnahtari === "function" ? objeResimAnahtari(o, o.tur, o.tema) : null;
    const A = key && CANLI_ALAN[key];
    return A ? { key, A } : null;
  }
  // engelleriCiz'de obje çiziminden hemen sonra (ctx: dünya koordinatı, o.x/o.y başlangıçlı)
  function canliAnimUst(ctx, o, zaman) {
    let C = o._caCfg;
    if (C === undefined) C = o._caCfg = cfgBul(o);
    if (!C) return;
    if (azHareket()) return;
    const Y = o.bicim && o.bicim._objeYerlesim;
    if (!Y) return;
    const key = C.key, P = window.OBJE_PARCA && window.OBJE_PARCA[key];
    let srcKey, rect;
    if (P) {
      if (typeof objeParcaHazir === "function" && !objeParcaHazir(key)) return;
      srcKey = P.taban; rect = Y.taban;
    } else { srcKey = key; rect = Y.kayit && Y.kayit[0]; }
    if (!rect) return;
    const im = typeof gorsel === "function" ? gorsel(srcKey) : null;
    if (!im) return;
    const A = C.A, n = A.length, tohum = o.tohum;
    for (let i = 0; i < n; i++) {
      const a = A[i], kes = kesitAl(srcKey, i, im, a);
      if (!kes) continue;
      const T = canliAnimDonusum(a[5], zaman, canliAnimFaz(tohum, i), a[8], false, CIKTI);
      const dw = (a[3] - a[1]) * rect[2], dh = (a[4] - a[2]) * rect[3];
      const px = o.x + rect[0] + a[1] * rect[2] + a[6] * dw, py = o.y + rect[1] + a[2] * rect[3] + a[7] * dh;
      ctx.save();
      ctx.translate(px + T.tx * dw, py + T.ty * dh);
      if (T.a) ctx.rotate(T.a);
      ctx.scale(T.sx, T.sy);
      ctx.drawImage(kes, -a[6] * dw, -a[7] * dh, dw, dh);
      ctx.restore();
    }
  }

  // ------------------------------------------------------------------------------------------------
  // 5) Koi göleti: iki koi bir halka içinde birbirini kovalar (resim: gol-sus-koi, tek resimde iki balık). Resim yavaşça döner,
  //    boyu hafifçe soluk alır. x, y göl içi nokta; k.g genişlik, k.a başlangıç açısı, k.n faz.
  // ------------------------------------------------------------------------------------------------
  function koiCiz(ctx, x, y, zaman, n, k) {
    const im = typeof gorsel === "function" ? gorsel("gol-sus-koi") : null;
    if (!im) return;
    const iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height;
    if (!(iw > 0 && ih > 0)) return;
    const g = (k && k.g) || 28, gh = g * ih / iw, az = azHareket();
    const yon = n < 0.5 ? 1 : -1;
    const aci = ((k && k.a) || 0) + (az ? 0 : yon * zaman * 0.32);
    const s = az ? 1 : 1 + 0.03 * Math.sin(TAU * (zaman / 4.2 + n));
    ctx.save(); ctx.translate(x, y); ctx.rotate(aci); ctx.scale(yon * s, s); // DON6: ters yönde dönen halka aynalanır, balık geri geri yüzmez
    ctx.drawImage(im, -g / 2, -gh / 2, g, gh);
    ctx.restore();
  }
  if (window.ENGEL_CANLI) window.ENGEL_CANLI.koi = koiCiz;

  // ------------------------------------------------------------------------------------------------
  // 6) ENVANTER: oyunda görünen canlılar. ad = "<yer>/<canlı>", tur = hareket türü, gomulu = büyük nesne resmine gömülü mü,
  //    kaynak: parca (OBJE_PARCA parçası, mevcut ANM2), yeni-parca (CAN1 Codex parçası), yeni-kod (CAN1 kesit katmanı),
  //    mevcut (zaten hareketli sistem), baska-ajan (kapsam dışı).
  // ------------------------------------------------------------------------------------------------
  const CANLI_ENVANTER = [];
  const CANLI_ANIM = {};
  function e(ad, tur, gomulu, kaynak, yer) { CANLI_ENVANTER.push({ ad, tur, gomulu, kaynak, yer }); CANLI_ANIM[ad] = tur; }
  const G = true;
  // -- ülke objelerine gömülü canlılar (resim: ulke-XX-n; çizim: engeller.js engelleriCiz > objeParcaCiz + canliAnimUst) --
  e("ulke-PL-2/leylek", "kanat+bas+nefes", G, "parca", "engeller.js:2171");      e("ulke-PL-2/civciv", "zipla", G, "yeni-kod", "canli-anim.js:CANLI_ALAN");
  e("ulke-BR-1/papagan", "kanat+kafa+kuyruk", G, "parca", "engeller.js:2171");    e("ulke-BR-1/tukan", "kafa", G, "yeni-kod", "canli-anim.js:CANLI_ALAN");
  e("ulke-IN-2/tavus-yelpaze", "yelpaze+kafa", G, "parca", "engeller.js:2171");   e("ulke-IN-2/tavus-kosk", "kafa", G, "yeni-kod", "canli-anim.js:CANLI_ALAN");
  e("ulke-ZA-2/penguen-arka", "yuzgec+kafa", G, "parca", "engeller.js:2171");     e("ulke-ZA-2/penguen-sol", "nefes", G, "yeni-kod", "canli-anim.js:CANLI_ALAN"); e("ulke-ZA-2/penguen-yatan", "nefes", G, "yeni-kod", "canli-anim.js:CANLI_ALAN");
  e("ulke-KE-2/flamingo-orta", "boyun+nefes", G, "parca", "engeller.js:2171");    e("ulke-KE-2/flamingo-icen", "kafa", G, "yeni-kod", "canli-anim.js:CANLI_ALAN"); e("ulke-KE-2/flamingo-uzun", "sal", G, "yeni-kod", "canli-anim.js:CANLI_ALAN");
  e("ulke-MG-2/lemur-ust", "kuyruk+nefes", G, "parca", "engeller.js:2171");       e("ulke-MG-2/lemur-orta", "nefes+kuyruk", G, "yeni-kod", "canli-anim.js:CANLI_ALAN"); e("ulke-MG-2/lemur-alt", "nefes+kuyruk", G, "yeni-kod", "canli-anim.js:CANLI_ALAN");
  e("ulke-KE-1/zurafa-buyuk", "bas+nefes+kuyruk", G, "parca", "engeller.js:2171"); e("ulke-KE-1/zurafa-yavru", "kafa+nefes", G, "yeni-kod", "canli-anim.js:CANLI_ALAN");
  e("ulke-CN-1/panda-buyuk", "kol+kafa", G, "parca", "engeller.js:2171");         e("ulke-CN-1/panda-yavru", "nefes", G, "yeni-kod", "canli-anim.js:CANLI_ALAN");
  e("ulke-PE-2/lama-buyuk", "kulak+nefes", G, "parca", "engeller.js:2171");       e("ulke-PE-2/lama-kucuk", "kafa+nefes", G, "yeni-kod", "canli-anim.js:CANLI_ALAN");
  e("ulke-MX-2/aksolotl", "solungac+kuyruk", G, "parca", "engeller.js:2171");
  e("ulke-BD-2/kaplan", "kuyruk+nefes+kafa", G, "parca", "engeller.js:2171");
  e("ulke-ID-1/komodo-buyuk", "dil+nefes", G, "parca", "engeller.js:2171");       e("ulke-ID-1/komodo-kucuk", "nefes", G, "yeni-kod", "canli-anim.js:CANLI_ALAN");
  e("ulke-ET-2/gelada-buyuk", "kol+kafa", G, "parca", "engeller.js:2171");        e("ulke-ET-2/gelada-sol", "nefes", G, "yeni-kod", "canli-anim.js:CANLI_ALAN"); e("ulke-ET-2/gelada-yavru", "nefes", G, "yeni-kod", "canli-anim.js:CANLI_ALAN");
  e("ulke-SD-2/deve-yatan", "bas+nefes", G, "parca", "engeller.js:2171");         e("ulke-SD-2/deve-buyuk", "kafa+nefes", G, "yeni-kod", "canli-anim.js:CANLI_ALAN"); e("ulke-SD-2/deve-kucuk", "kafa+nefes", G, "yeni-kod", "canli-anim.js:CANLI_ALAN");
  e("ulke-CI-2/fil-anne", "hortum+kulak+nefes", G, "parca", "engeller.js:2171");   e("ulke-CI-2/fil-ikinci", "kulak+nefes", G, "yeni-kod", "canli-anim.js:CANLI_ALAN");
  e("ulke-CA-2/kunduz", "kuyruk+nefes+kafa", G, "parca", "engeller.js:2171");
  e("tema5-obje1/yavru-ejder", "kanat+kafa+nefes", G, "parca", "engeller.js:2171");
  e("ulke-PL-1/wawel-ejderi", "alev+kafa+kanat+kuyruk+nefes", G, "parca", "engeller.js:2171");
  // -- CAN1: yeni taban + parça (Codex CA01-CA04) ve kesit katmanı --
  e("ulke-DE-1/guguk-kusu", "cik", G, "yeni-parca", "pr-ulke-DE-1-kus");
  e("ulke-CD-1/okapi", "kulak+nefes+kafa+kuyruk", G, "yeni-parca", "pr-ulke-CD-1-kulak");
  e("ulke-CN-2/dans-ejderi", "tutam+kafa+sal", G, "yeni-parca", "pr-ulke-CN-2-kuyruk");
  e("ulke-UZ-1/deve-on", "bas+nefes", G, "yeni-parca", "pr-ulke-UZ-1-bas");       e("ulke-UZ-1/deve-arka", "kafa+nefes", G, "yeni-kod", "canli-anim.js:CANLI_ALAN"); e("ulke-UZ-1/kervancı", "sal", G, "yeni-kod", "canli-anim.js:CANLI_ALAN");
  e("ulke-UG-1/goril-yavru-ust", "bas", G, "yeni-parca", "pr-ulke-UG-1-bas");      e("ulke-UG-1/goril-buyuk", "kafa+nefes", G, "yeni-kod", "canli-anim.js:CANLI_ALAN"); e("ulke-UG-1/goril-yavru-sol", "kafa+nefes", G, "yeni-kod", "canli-anim.js:CANLI_ALAN");
  e("ulke-MM-1/balikci", "sepet+sal", G, "yeni-parca", "pr-ulke-MM-1-sepet");
  e("ulke-TH-1/sandalci-kadin", "kafa+nefes", G, "yeni-kod", "canli-anim.js:CANLI_ALAN");
  // -- ayrı sprite ya da başka sistemle zaten hareketli olanlar (yalnız kayıt) --
  e("hayvanlar/ayakta", "yurume+otlama+bakinma+ursme", false, "mevcut", "hayvanlar.js:hayvanAyaktaCiz");
  e("hayvanlar/yatan", "nefes", false, "yeni-kod", "hayvanlar.js:hayvanCiz1");
  e("ulke-aileleri/koi", "yuzme-halka", false, "yeni-kod", "ulke-aileleri.js:koiGoleti + canli-anim.js:koiCiz");
  e("yolculuk/balik-sicrama", "sicrama", false, "mevcut", "yolculuk.js:2166");
  e("game/hayalet", "suzulme+goz-kirpma+yuz", false, "mevcut", "game.js:drawGhost > anim.js hayaletAnim, hayalet-yuz.js");
  e("game/boss-elit", "suzulme+saldiri-kareleri", false, "mevcut", "game.js:drawGhost, boss-saldiri.js, elit-hayalet.js");
  e("game/boss-yuz", "kovala+bekle+kirp+aci+ofke+ez-uzat+egilme+sisme", false, "mevcut", "game.js:drawGhost > boss-yuz.js, gorsel.js hayaletResmiCiz (BYZ1)");
  e("game/avci-bot", "yurume+nisan", false, "mevcut", "game.js:drawCharacter, drawBot (uc-avci.js)");
  e("menu/dekor", "dort-hayalet+yarasa", false, "mevcut", "menu-hayalet.js (index.html .menu-dekor)");
  e("hikaye/hayalet", "kare-dizisi", false, "mevcut", "hikaye.js:hikayeAnimImg");
  e("yuva-canlilar/fare-yarasa", "kos+ucus", false, "baska-ajan", "yuva-canlilar.js (LAV3b dışı: başka ajan)");
  e("pet/kedi-kopek-kus", "yurume+kanat", false, "baska-ajan", "pet.js (başka ajan)");
  e("timsah/timsah", "yuzme+ısırma", false, "baska-ajan", "timsah.js (başka ajan)");
  e("yolculuk/sus-canlilari", "fener-mum-orumcek-korkuluk", false, "baska-ajan", "yolculuk.js süsleri (LAV3b yapıyor)");
  e("ulke-canli-donati/donatilar", "sal-yuk-don-eks", false, "baska-ajan", "ulke-canli-donati*.js (LAV3b yapıyor)");

  // Yatan gezen hayvan: boyun yukarı doğru %3'e kadar uzaması (alt kenar sabit); az hareket: 1
  function canliNefesOrani(t, faz) {
    if (azHareket()) return 1;
    return 1 + 0.03 * (0.5 + 0.5 * Math.sin(TAU * (t / 3.4) + (faz || 0)));
  }
  Object.assign(window, { CANLI_ANIM, CANLI_ENVANTER, CANLI_ALAN, CANLI_YENI_PARCA: YENI_PARCA, CANLI_TURLER: TURLER, canliAnimDonusum, canliAnimFaz, canliAnimUst, canliNefesOrani });
})();
