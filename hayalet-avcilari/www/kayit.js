/* Hayalet Avcıları — oyun içi kayıt (KYT1, 6 Aralık 2026).
   Kullanıcı: "oyun içinde hataları ve süreçleri kaydeden bir kayıt mekanizması olacaktı". Daha önce yalnız deneme sayfasında bir
   takılma kaydedici vardı (araclar/takilma-kaydi.js) ve sayfanın veri deposu tanımlı olmadığı için hiçbir yere yazamıyordu.
   Bu dosya oyunun kendisindedir (web sitesi, Android, deneme sayfası):
   - hatalar: yakalanmamış hata, yakalanmamış söz (promise) reddi, yüklenemeyen betik/resim/ses, console.error ve console.warn
   - süreçler: ekran geçişleri, oyun başı/sonu, bölüm yüklemeleri (süre ve en uzun görev), çevrimiçi oda/oyun olayları,
     "Host bekleniyor" şeridi, kurucudan durum gelmeyen uzun boşluklar
   - takılmalar: oyun sürerken 150 ms'den uzun kareler (o anki bölüm, kip, yükleme durumuyla) ve 30 sn'lik kare özeti;
     KSL1: hafif kasılmalar, ağ düzensizliği, sıçrayan nesneler ve oyuncunun "takıldı" işareti (aşağıda, takılmalar bölümü)
   Kayıtlar cihazda tutulur (localStorage, en çok 600 satır). Kişisel bilgi yazılmaz (ad, e-posta, oda kodu yok).
   Hesap / Duraklat > 📋 Kayıtlar penceresinden görülür, kopyalanır ya da paylaşılır.
   KYT2 (kullanıcı: "sen o kayıtları okuyabileceğin bir sistem kur, oyuncuların yaşadığı sorunları kayıtlardan okuyabil"): bu
   oturumun satırları Firebase RTDB'ye de gönderilir: kayitlar/{anonim uid}/{oturum}/p0..p59 = { z, v: sürüm, l: metin ≤15000,
   b: cihaz başlığı (yalnız p0) }. Kural yalnız kendi uid'ine yazmaya izin verir, okuma kapalıdır (yalnız proje yöneticisi;
   araclar/kayit_oku.mjs). Yalnız sorunlu oturumlar gönderilir: oturumda hata/uyarı/takılma/ağ satırı olunca oturumun baştan
   tüm satırları (bağlam) gider; sonra 60 sn'de bir ve arka plana alınınca. Sorunsuz tek kişilik oturum hiç gönderilmez; çevrimdışıysa
   ya da otomasyonda (navigator.webdriver) gönderilmez; başarısızlıkta 60 sn beklenir. Gönderim hatası kayda yazılmaz (döngü olmasın).
   Ayrıca window.oyunKaydi.yaz(tur, mesaj) ile oyunun her yerinden satır eklenebilir. */
(function () {
  "use strict";
  const ANAHTAR = "hayaletAvcilariKayit", EN_COK = 600, MESAJ_SINIR = 300, KAYDET_MS = 2000;
  const TAKILMA_MS = 150, OZET_MS = 30000, DURUM_BOSLUK_MS = 1500;
  let satirlar = [];
  try { const eski = JSON.parse(localStorage.getItem(ANAHTAR) || "[]"); if (Array.isArray(eski)) satirlar = eski.slice(-EN_COK); } catch (_) { satirlar = []; }
  const oturum = Date.now().toString(36);
  let kirli = false, kayitZamanlayici = 0;
  let sonOlay = null; // KSL1 [an, metin]: kasılmadan hemen önceki süreç/ağ/ekran olayı
  // ---------- bulut (KYT2) ----------
  const ACIL = { "hata": 1, "uyarı": 1, "takılma": 1, "ağ": 1, "işaret": 1 }, PARCA_EN_COK = 60, PARCA_BOY = 15000;
  const kuyruk = [];
  // TLF1: deneme telefonu. Adres bir kez ?deneme=1 ile açılınca bu cihaz sorunsuz oturumu da gönderir (?deneme=0 kapatır); öteki oyuncularda kapalıdır
  let deneme = false;
  try { const q = /[?&]deneme=([01])/.exec(location.search); if (q) localStorage.setItem("hayaletAvcilariDeneme", q[1]); deneme = localStorage.getItem("hayaletAvcilariDeneme") === "1"; } catch (_) {}
  let parcaNo = 0, gonderiyor = false, bulutBekle = 0, bulutZamanlayici = 0, sorunVar = deneme; // sorunsuz oturum gönderilmez
  function bulutPlanla(ms) { if (!bulutZamanlayici) bulutZamanlayici = setTimeout(() => { bulutZamanlayici = 0; bulutGonder(); }, ms); }
  function cihazBasligi() {
    const yerel = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
    return ((navigator.userAgent || "").slice(0, 220) + " | " + innerWidth + "x" + innerHeight + " dpr " + devicePixelRatio + " | " + (yerel ? "android" : "web") +
      " | " + (typeof DIL !== "undefined" ? DIL : "?")).slice(0, 400);
  }
  async function bulutGonder() {
    if (!sorunVar || gonderiyor || !kuyruk.length || parcaNo >= PARCA_EN_COK || Date.now() < bulutBekle) return;
    if ((navigator.webdriver && !window.__kayitBulutZorla) || navigator.onLine === false) return;
    if (typeof firebase === "undefined" || typeof fbDb !== "function" || typeof fbKullaniciBekle !== "function") return;
    gonderiyor = true;
    try {
      const u = await fbKullaniciBekle(10000);
      const db = u && fbDb();
      if (!u || !db) { bulutBekle = Date.now() + 60000; return; }
      while (kuyruk.length && parcaNo < PARCA_EN_COK) {
        let l = "", n = 0;
        while (n < kuyruk.length) { const sat = satirMetni(kuyruk[n]) + "\n"; if (n && l.length + sat.length > PARCA_BOY) break; l += sat; n++; }
        const veri = { z: Date.now(), v: typeof APP_VERSION !== "undefined" ? String(APP_VERSION).slice(0, 20) : "?", l: l.slice(0, PARCA_BOY) };
        if (parcaNo === 0) veri.b = cihazBasligi();
        await Promise.race([db.ref("kayitlar/" + u.uid + "/" + oturum + "/p" + parcaNo).set(veri), new Promise((_, red) => setTimeout(() => red(new Error("zaman aşımı")), 15000))]);
        parcaNo++; kuyruk.splice(0, n);
      }
    } catch (_) { bulutBekle = Date.now() + 60000; } // gönderim hatası kayda yazılmaz
    finally { gonderiyor = false; }
  }
  setInterval(() => { if (kuyruk.length) bulutGonder(); }, 60000);

  function kaydet() {
    kayitZamanlayici = 0;
    if (!kirli) return;
    kirli = false;
    try { localStorage.setItem(ANAHTAR, JSON.stringify(satirlar)); }
    catch (_) { satirlar = satirlar.slice(-Math.floor(EN_COK / 2)); try { localStorage.setItem(ANAHTAR, JSON.stringify(satirlar)); } catch (__) {} }
  }
  function kisalt(m) {
    let s;
    try { s = typeof m === "string" ? m : (m && m.stack) ? String(m.stack) : (m instanceof Error) ? m.message : JSON.stringify(m); } catch (_) { s = String(m); }
    s = String(s == null ? "" : s).replace(/\s+/g, " ").trim();
    return s.length > MESAJ_SINIR ? s.slice(0, MESAJ_SINIR) + "…" : s;
  }
  // Satır: [zaman (ms), oturum, tür, mesaj]. Aynı mesaj art arda gelirse sayacı artar (kayıt dolmasın).
  function yaz(tur, mesaj) {
    const m = kisalt(mesaj);
    if (!m) return;
    const son = satirlar[satirlar.length - 1];
    if (son && son[1] === oturum && son[2] === tur && son[3] === m) { son[4] = (son[4] || 1) + 1; son[0] = Date.now(); }
    else { const yeni = [Date.now(), oturum, tur, m]; satirlar.push(yeni); kuyruk.push(yeni); if (satirlar.length > EN_COK) satirlar.splice(0, satirlar.length - EN_COK); if (kuyruk.length > EN_COK) kuyruk.splice(0, kuyruk.length - EN_COK); }
    kirli = true;
    if (tur === "süreç" || tur === "ağ" || tur === "ekran") sonOlay = [performance.now(), m.slice(0, 60)];
    if (ACIL[tur]) { sorunVar = true; bulutPlanla(5000); }
    if (!kayitZamanlayici) kayitZamanlayici = setTimeout(kaydet, KAYDET_MS);
  }
  const iki = (n) => String(n).padStart(2, "0");
  function satirMetni(s) {
    const d = new Date(s[0]);
    return iki(d.getDate()) + "." + iki(d.getMonth() + 1) + " " + iki(d.getHours()) + ":" + iki(d.getMinutes()) + ":" + iki(d.getSeconds()) +
      " [" + s[2] + "] " + s[3] + (s[4] > 1 ? " (×" + s[4] + ")" : "");
  }
  function metin() {
    const surum = typeof APP_VERSION !== "undefined" ? APP_VERSION : "?";
    const bas = "Hayalet Avcıları kayıt — sürüm " + surum + " — " + new Date().toISOString() + " — " + innerWidth + "×" + innerHeight + " dpr " + devicePixelRatio + "\n" +
      (navigator.userAgent || "").slice(0, 160) + "\n";
    let onceki = null, govde = "";
    for (const s of satirlar) { if (s[1] !== onceki) { govde += "—— oturum " + s[1] + " ——\n"; onceki = s[1]; } govde += satirMetni(s) + "\n"; }
    return bas + govde;
  }
  // TLF1: aynı odadaki cihazların kayıtlarını eşleştirmek için kısa özet. Oda kodu, oyuncu adı ve kimliği kayda yazılmaz.
  function ozet(m) { let h = 2166136261; for (let i = 0; i < m.length; i++) h = Math.imul(h ^ m.charCodeAt(i), 16777619); return (h >>> 0).toString(36).slice(-5); }
  function cihazEtiketi(uid) { return uid && online.roomId ? ozet(online.roomId + "|" + uid) : "?"; }
  function odaMetni(kurucu) { return "oda #" + ozet("oda|" + online.roomId) + ", bu cihaz #" + cihazEtiketi(online.uid) + (kurucu === online.uid ? " (kurucu)" : "") + ", kurucu #" + cihazEtiketi(kurucu) + ", " + Object.keys((online.cachedRoom && online.cachedRoom.players) || {}).length + " oyuncu"; }
  function kurucuNedeni(yeni) { // hostDegisti'den hemen önce: oda verisi henüz eski kurucuyu gösterir
    const r = online.cachedRoom || {}, P = r.players || {}, eski = r.hostUid, p = P[eski];
    if (online._emanet && online._emanet === yeni) return "asıl kurucu mağaradan döndü";
    if (!p) return "eski kurucu odadan çıktı ya da bağlantısı koptu";
    if (Number(p.invisible) === 2 || (eski === online.uid && typeof magaraBireyselIc === "function" && magaraBireyselIc())) return "eski kurucu mağaraya girdi";
    const sus = typeof sunucuSimdi === "function" ? sunucuSimdi() - (Number(p.lastSeen) || 0) : 0;
    return sus > 7000 ? "eski kurucu " + Math.round(sus / 1000) + " sn sessiz kaldı" : "eski kurucu devretti (uygulama arka plana geçti)";
  }
  function sahne() { // oyuncunun yeri: ağır çizimin haritada nerede olduğu kayıttan bulunur
    if (!game.running || !game.player) return "";
    const ic = typeof _mag !== "undefined" && _mag && _mag.ic;
    return " yer " + Math.round(game.player.x) + "," + Math.round(game.player.y) + (ic ? " mağara " + ic.tur : "");
  }
  function durum() { // takılma ve süreç satırlarına eklenen kısa bağlam
    try {
      if (typeof game === "undefined") return "";
      const om = typeof online !== "undefined" && online ? online.mode : null;
      return " (bölüm " + game.level + (game.dunyaTuru ? " tur" : "") + (om ? " " + om : "") + (game._yukle ? " yükleniyor" : "") + (game.paused ? " duraklı" : "") + sahne() + ")";
    } catch (_) { return ""; }
  }

  window.oyunKaydi = {
    yaz, metin, durum,
    liste: () => satirlar.slice(),
    gonder: () => { sorunVar = true; return bulutGonder(); }, // KYT2: elle / sınamada hemen gönder
    isaretle: (k) => isaretle(k || "elle"), // KSL1
    oturum,
    temizle: () => { satirlar = []; kirli = true; kaydet(); yaz("süreç", "kayıt temizlendi"); },
  };

  // WGL1 (7 Aralık 2026): zayıf tabletlerin gerçek ekran kartı var mı? Oturumda bir kez, oyun çizici belli olunca yazılır.
  // Kişisel veri yok: yalnız GPU çizici adı (gl2-denetim.js, WEBGL_debug_renderer_info), yazılım GL ve çizici türü.
  // GL çizici etkinse her 30 sn özetine kare başı ortalama: dörtgen, çizim çağrısı, yedek yol işlemi, katman boşaltma, yüklenen piksel, doku belleği
  let glOnceki = null;
  function glOzeti() {
    if (!window.GLTuval || !window.GLTuval.son || typeof game === "undefined" || !game || !game.ctx || !game.ctx.kareBitir) return "";
    const t = window.GLTuval.toplam, o = glOnceki || {}, n = (t.kare - (o.kare || 0)) || 1;
    const f = (k) => Math.round(((t[k] || 0) - (o[k] || 0)) / n);
    glOnceki = Object.assign({}, t);
    // TBL1: büyük katman boşaltmalarının (tuvalin ≥ %20'si) sayısı, ortalama boyu ve en sık 3 çağıran satırı (yalnız dosya:satır)
    let b = ""; try { b = typeof window.GLTuval.buyukAl === "function" ? window.GLTuval.buyukAl() : ""; } catch (_) { b = ""; }
    return " | gl: dörtgen " + f("dortgen") + ", çizim " + f("cizim") + ", yedek " + f("yedekIslem") + ", boşaltma " + f("bosaltma") + ", yükl.px " + f("yuklenenPx") + ", doku " + window.GLTuval.bellekMB() + " MB" + (b ? ", " + b : "");
  }
  // TBL1 (8 Aralık 2026): kare hızı zamanla düşüyorsa büyüyen bir şey var mı? 30 sn'de oluşturulan tuval sayısı ve JS yığını
  // (performance.memory yalnız Chromium'da). Kişisel veri yok.
  let tuvalSay = 0, tuvaller = []; // TLF1: yaşayan tuvallerin toplam boyu (telefonda ekran kartı belleği doluyor mu)
  try {
    const asilOlustur = document.createElement;
    document.createElement = function (ad) { const e = asilOlustur.apply(this, arguments); if (ad === "canvas" || ad === "CANVAS") { tuvalSay++; if (typeof WeakRef === "function") tuvaller.push(new WeakRef(e)); } return e; };
  } catch (_) { /* sayaç yok: özet yalnız yığını yazar */ }
  function bellekOzeti() {
    let m = " · tuval +" + tuvalSay; tuvalSay = 0;
    let top = 0; tuvaller = tuvaller.filter((r) => { const e = r.deref(); if (e) top += e.width * e.height * 4; return !!e; });
    if (tuvaller.length) m += " (" + tuvaller.length + " adet " + Math.round(top / 1048576) + " MB)";
    try { const p = performance.memory; if (p && p.usedJSHeapSize) m += ", yığın " + Math.round(p.usedJSHeapSize / 1048576) + " MB"; } catch (_) { /* yok */ }
    return m;
  }
  let gpuYazildi = false;
  function gpuYaz() {
    if (gpuYazildi || typeof game === "undefined" || !game || !game.ctx) return;
    gpuYazildi = true;
    const b = window.GL2_BILGI || {};
    const cizici = game.ctx.kareBitir ? "webgl" : "2d";
    const neden = cizici === "2d" && window.GLTuval && window.GLTuval.neden ? " (" + window.GLTuval.neden + ")" : "";
    yaz("süreç", "ekran kartı: " + (b.cizici || "bilinmiyor") + ", yazılım GL: " + (b.yazilim === true ? "evet" : b.yazilim === false ? "hayır" : "?") + ", çizici: " + cizici + neden);
  }

  yaz("süreç", "oturum başladı — " + location.pathname.replace(/[^/]*$/, "") + " " + innerWidth + "×" + innerHeight);

  // ---------- hatalar ----------
  window.addEventListener("error", (e) => {
    const h = e.target;
    if (h && h !== window && (h.src || h.href)) { // başka siteden (reklam, Firebase SDK) gelemeyen dosya "dış": tek başına oturumu sorunlu saymaz (reklam engelleyici)
      const adr = String(h.src || h.href), yerli = adr.indexOf(location.origin) === 0 || !/^https?:/.test(adr);
      yaz(yerli ? "hata" : "dış", "yüklenemedi: " + adr.replace(location.origin, "").slice(0, 160)); return; }
    yaz("hata", (e.message || "hata") + (e.filename ? " @ " + String(e.filename).split("/").pop() + ":" + e.lineno + ":" + e.colno : "") + (e.error && e.error.stack ? " | " + e.error.stack : ""));
  }, true);
  window.addEventListener("unhandledrejection", (e) => { const r = e.reason; yaz("hata", "söz reddi: " + kisalt(r && (r.stack || r.message) || r)); });
  for (const [ad, tur] of [["error", "hata"], ["warn", "uyarı"]]) {
    const asil = console[ad];
    if (typeof asil !== "function") continue;
    // DNT-A-13: oda kodu, yedek kodu ve kimlik içeren veritabanı yolları kayda (ve buluta) maskelenerek yazılır
    console[ad] = function (...a) { try { yaz(tur, a.map(kisalt).join(" ").replace(/(rooms|accounts_google|accounts|users|presence|friendCodes|players|ayrilanlar|invites|requests|sent|friends|blocks|kayitlar)[/][A-Za-z0-9_-]+/g, "$1/•")); } catch (_) {} return asil.apply(this, a); };
  }

  // ---------- takılmalar ----------
  // KSL1 (7 Aralık 2026, kullanıcı: "bazen hafif kasılmalar takılmalar oluyor bunları nasıl tespit"): 150 ms altı kasılmalar da yazılır.
  // - Göreli eşik: cihazın olağan kare süresinin 3 katı (en az 25 ms) üstü kare "kasılma" satırı olur (30 sn'de en çok 5 satır).
  // - Neden: tarayıcının uzun kare ölçeri (long-animation-frame; yoksa longtask) o karede en uzun süren betiği verir; ayrıca son 3 sn'deki olay.
  // - Ağ (çevrimiçi): kurucu durumu ve kurucu kaydı arasındaki süreler, tampon boşalması (hareket eden nesnenin yeni görüntüsü gecikti),
  //   ekranda sıçrayan nesneler. 30 sn özetine eklenir.
  // - "Takıldı" işareti: oyuncu T tuşuna ya da ⏸ menüsündeki "🐢 Az önce takıldı"ya basınca son 5 sn'nin dökümü "işaret" satırı olur.
  // Kasılma satırları tek başına oturumu sorunlu saymaz; 30 sn'de 3+ kasılma ya da sıçrama olunca, ya da işaret konunca oturum gönderilir.
  const KASILMA_EN_AZ = 25, HALKA_MS = 10000, KASILMA_SATIR = 5, ISARET_MS = 5000;
  let sonKare = 0, kareSay = 0, a50 = 0, a150 = 0, enUzun = 0, ozetBas = performance.now(), sonTakilmaYazi = 0;
  let taban = 0, kasSay = 0, kasYazi = 0;
  const halka = [];  // son 10 sn: [an, tür, değer]; tür: k kare, a durum aralığı, n kurucu kaydı aralığı, b tampon boş, s sıçrama
  const halkaEkle = (t, tur, d) => { halka.push([t, tur, d]); while (halka.length && halka[0][0] < t - HALKA_MS) halka.shift(); };
  function sorunIsaretle() { sorunVar = true; bulutPlanla(5000); }
  // uzun kare ölçeri: hangi betik / çizim sürdü
  const uzunKareler = [];
  function loafBilgi(e) {
    const p = [];
    const s = (e.scripts || []).slice().sort((x, y) => y.duration - x.duration).slice(0, 2);
    for (const k of s) {
      const dosya = String(k.sourceURL || "").split("/").pop().split("?")[0];
      const ad = k.sourceFunctionName || k.invoker || k.invokerType || "?";
      p.push((dosya ? dosya + ":" : "") + String(ad).slice(0, 40) + " " + Math.round(k.duration) + " ms");
    }
    if (e.renderStart) { const ciz = e.startTime + e.duration - e.renderStart; if (ciz > 8) p.push("çizim " + Math.round(ciz) + " ms"); }
    if (e.blockingDuration) p.push("engel " + Math.round(e.blockingDuration) + " ms");
    return p.join(", ");
  }
  try {
    const turler = (typeof PerformanceObserver === "function" && PerformanceObserver.supportedEntryTypes) || [];
    if (turler.indexOf("long-animation-frame") >= 0) new PerformanceObserver((l) => { for (const e of l.getEntries()) uzunKareler.push([e.startTime, e.startTime + e.duration, loafBilgi(e)]); if (uzunKareler.length > 30) uzunKareler.splice(0, uzunKareler.length - 30); }).observe({ type: "long-animation-frame" });
    else if (turler.indexOf("longtask") >= 0) new PerformanceObserver((l) => { for (const e of l.getEntries()) uzunKareler.push([e.startTime, e.startTime + e.duration, "uzun görev " + Math.round(e.duration) + " ms"]); if (uzunKareler.length > 30) uzunKareler.splice(0, uzunKareler.length - 30); }).observe({ type: "longtask" });
  } catch (_) {}
  function neden(bas, son) {
    const p = [];
    for (const u of uzunKareler) if (u[1] >= bas - 5 && u[0] <= son + 5 && u[2]) { p.push(u[2]); break; }
    if (sonOlay && son - sonOlay[0] < 3000) p.push(((son - sonOlay[0]) / 1000).toFixed(1) + " sn önce: " + sonOlay[1]);
    return p.length ? " — " + p.join(" · ") : "";
  }
  // ağ ve görüntü ölçümü (çevrimiçi)
  let ag = null;
  const agSifir = () => { ag = { aralik: [], nabiz: [], bos: 0, sic: 0, sicEn: 0, sonD: 0, sonN: 0 }; };
  agSifir();
  window.__kslDurumGeldi = function () { // durumGeldi sarmalayıcısından (aşağıda)
    const t = performance.now();
    if (ag.sonD && t - ag.sonD < 5000) { ag.aralik.push(t - ag.sonD); halkaEkle(t, "a", t - ag.sonD); }
    ag.sonD = t;
  };
  function nesneleriOlc(t) {
    const om = typeof online !== "undefined" && online ? online : null;
    if (!om || !om.mode) return;
    if (om.kurucuNabiz && om.kurucuNabiz !== ag.sonN) { if (ag.sonN && om.kurucuNabiz - ag.sonN < 5000) { ag.nabiz.push(om.kurucuNabiz - ag.sonN); halkaEkle(t, "n", om.kurucuNabiz - ag.sonN); } ag.sonN = om.kurucuNabiz; }
    let bos = false;
    const bak = (o) => {
      if (!o || !Number.isFinite(o.x)) return;
      const b = o._gt;
      if (b && o._tr !== undefined && b.t.length > 1) {
        const n = b.t.length - 1, hiz = Math.hypot(b.x[n] - b.x[n - 1], b.y[n] - b.y[n - 1]) / Math.max(1, b.t[n] - b.t[n - 1]);
        if (hiz > 0.02 && o._tr > b.t[n] + 40) bos = true;
      }
      if (o._kslX !== undefined) {
        const d = Math.hypot(o.x - o._kslX, o.y - o._kslY), ort = o._kslAdim || 0;
        if (d > 12 && d < 300 && d > 4 * ort + 2) { ag.sic++; if (d > ag.sicEn) ag.sicEn = d; halkaEkle(t, "s", d); }
        o._kslAdim = ort + (Math.min(d, 40) - ort) * 0.2;
      }
      o._kslX = o.x; o._kslY = o.y;
    };
    if (typeof game !== "undefined" && game.ghosts) for (const g of game.ghosts) bak(g);
    if (om.remotePlayers) for (const k in om.remotePlayers) bak(om.remotePlayers[k]);
    if (bos) { ag.bos++; halkaEkle(t, "b", 1); }
  }
  const yuzde = (a, p) => { if (!a.length) return 0; const s = a.slice().sort((x, y) => x - y); return Math.round(s[Math.min(s.length - 1, Math.floor(s.length * p))]); };
  // ONY2: çözünürlük katı, arka tampon boyu ve son karenin çizim kodu süresi (yavaş cihazda darboğazın piksel mi kod mu olduğu)
  function cozOzeti() {
    try {
      const c = typeof window.__cozunurluk === "function" ? window.__cozunurluk() : null;
      if (!c || !c.tuval) return "";
      return " · çöz " + c.kat + " (" + c.tuval[0] + "×" + c.tuval[1] + "), çizim " + Math.round(c.cizMs) + " ms";
    } catch (_) { return ""; }
  }
  function agOzeti() {
    if (typeof online === "undefined" || !online || !online.mode) return "";
    let m = " · ağ:";
    if (ag.aralik.length) m += " durum aralığı ort " + yuzde(ag.aralik, 0.5) + ", p95 " + yuzde(ag.aralik, 0.95) + ", en uzun " + Math.round(Math.max.apply(null, ag.aralik)) + " ms, 250 ms üstü " + ag.aralik.filter((x) => x > 250).length + ";";
    if (ag.nabiz.length) m += " kurucu kaydı p95 " + yuzde(ag.nabiz, 0.95) + ", en uzun " + Math.round(Math.max.apply(null, ag.nabiz)) + " ms;";
    m += " tampon boş " + ag.bos + " kare, sıçrama " + ag.sic + (ag.sic ? " (en büyük " + Math.round(ag.sicEn) + " px)" : "");
    return m;
  }
  function kare(t) {
    if (sonKare && !document.hidden) {
      const fark = t - sonKare;
      const oyunda = typeof game !== "undefined" && game && game.running && !game.paused;
      if (oyunda) {
        kareSay++; if (fark > 50) a50++; if (fark > TAKILMA_MS) a150++; if (fark > enUzun) enUzun = fark;
        if (!taban) taban = Math.min(fark, 34);
        else if (fark < taban * 1.6) taban += (fark - taban) * 0.05; // olağan kare süresi (uzun kareler katılmaz)
        else taban += Math.min(fark - taban, 1) * 0.002;           // yenileme hızı düştüyse yavaşça uyar
        const esik = Math.max(KASILMA_EN_AZ, 3 * taban);
        if (fark > esik) halkaEkle(t, "k", fark);
        if (fark > TAKILMA_MS && t - sonTakilmaYazi > 1000) {
          sonTakilmaYazi = t; const ms = Math.round(fark), bas = t - fark, d = durum();
          setTimeout(() => yaz("takılma", ms + " ms kare" + d + neden(bas, t)), 300); // uzun kare ölçerin kaydı biraz sonra gelir
        } else if (fark > esik && fark <= TAKILMA_MS) {
          kasSay++;
          if (kasYazi < KASILMA_SATIR) { kasYazi++; const ms = Math.round(fark), tb = taban.toFixed(1), bas = t - fark, d = durum(); setTimeout(() => yaz("kasılma", ms + " ms kare (olağan " + tb + " ms)" + d + neden(bas, t)), 300); }
        }
      }
      if (oyunda || (typeof game !== "undefined" && game && game.running)) nesneleriOlc(t);
    }
    sonKare = document.hidden ? 0 : t;
    if (t - ozetBas >= OZET_MS) {
      if (kareSay > 30) {
        gpuYaz();
        yaz("kare", kareSay + " kare, 50 ms üstü " + a50 + ", 150 ms üstü " + a150 + ", en uzun " + Math.round(enUzun) + " ms, olağan " + taban.toFixed(1) + " ms, kasılma " + kasSay + cozOzeti() + bellekOzeti() + glOzeti() + agOzeti() + durum());
        if (kasSay >= 3 || ag.sic >= 3) sorunIsaretle();
      }
      kareSay = a50 = a150 = enUzun = kasSay = kasYazi = 0; ozetBas = t; agSifir();
    }
    requestAnimationFrame(kare);
  }
  requestAnimationFrame(kare);
  // "Takıldı" işareti: son 5 sn'nin dökümü
  let sonIsaret = 0;
  function isaretle(kaynak, son) {
    const t = performance.now();
    if (t - sonIsaret < 1000) return false;
    sonIsaret = t;
    son = son || t;
    const p = halka.filter((h) => h[0] >= son - ISARET_MS && h[0] <= son + 50);
    const sec = (tur) => p.filter((h) => h[1] === tur);
    const k = sec("k"), a = sec("a").map((h) => h[2]), n = sec("n").map((h) => h[2]), s = sec("s");
    const enler = k.slice().sort((x, y) => y[2] - x[2]).slice(0, 4).map((h) => "−" + ((son - h[0]) / 1000).toFixed(1) + " sn " + Math.round(h[2]) + " ms");
    let m = "oyuncu takılma işaretledi (" + kaynak + "), son 5 sn: kasılan kare " + k.length + (enler.length ? " [" + enler.join(", ") + "]" : "") + ", olağan kare " + taban.toFixed(1) + " ms";
    if (typeof online !== "undefined" && online && online.mode) {
      m += "; durum aralığı en uzun " + (a.length ? Math.round(Math.max.apply(null, a)) : "-") + " ms (" + a.length + " durum), kurucu kaydı en uzun " + (n.length ? Math.round(Math.max.apply(null, n)) : "-") + " ms" +
        ", tampon boş " + sec("b").length + " kare, sıçrama " + s.length + (s.length ? " (en büyük " + Math.round(Math.max.apply(null, s.map((h) => h[2]))) + " px)" : "");
    }
    const uz = uzunKareler.filter((u) => u[1] >= son - ISARET_MS && u[0] <= son).sort((x, y) => (y[1] - y[0]) - (x[1] - x[0]))[0];
    if (uz) m += "; en uzun kare: " + Math.round(uz[1] - uz[0]) + " ms " + uz[2];
    yaz("işaret", m + durum());
    if (typeof showToast === "function") showToast(tr("🐢 Takılma işaretlendi, teşekkürler!"));
    return true;
  }
  document.addEventListener("keydown", (e) => {
    if (e.repeat || (e.key !== "t" && e.key !== "T")) return;
    const h = e.target, yazi = h && (h.tagName === "INPUT" || h.tagName === "TEXTAREA" || h.isContentEditable);
    if (yazi || typeof game === "undefined" || !game.running) return;
    isaretle("T tuşu");
  });
  document.addEventListener("visibilitychange", () => { yaz("süreç", document.hidden ? "arka plana alındı" : "öne geldi"); if (document.hidden) { kaydet(); bulutGonder(); } });
  window.addEventListener("pagehide", kaydet);

  // ---------- süreçler: oyunun genel işlevleri sarılır (game.js yüklendikten sonra) ----------
  function sar(ad, once, sonra) {
    const asil = window[ad];
    if (typeof asil !== "function" || asil.__kayit) return;
    const yeni = function (...a) {
      try { if (once) once.apply(this, a); } catch (_) {}
      const r = asil.apply(this, a);
      try { if (sonra) sonra.call(this, r, a); } catch (_) {}
      return r;
    };
    yeni.__kayit = true;
    window[ad] = yeni;
  }
  let sonEkran = "";
  function kur() {
    sar("showScreen", (id) => { if (id !== sonEkran) { sonEkran = id; yaz("ekran", String(id).replace(/^screen-/, "")); } });
    sar("startGame", (s) => yaz("süreç", "oyun başlıyor" + (s && s.tur ? " (Dünya Turu, ülke " + s.ulke + ")" : "") + (typeof online !== "undefined" && online.mode ? " çevrimiçi " + online.mode : "")));
    sar("startGameParcali", (s) => yaz("süreç", "oyun yükleniyor (parçalı)" + (s && s.tur ? " Dünya Turu ülke " + s.ulke : "")));
    sar("nextLevelParcali", () => yaz("süreç", "sonraki bölüm yükleniyor" + durum()));
    sar("clientApplyLevelParcali", (n) => yaz("ağ", "kurucu bölüm " + n + "'e geçti, istemci kuruyor" + durum()));
    sar("clientApplyLevel", (n) => yaz("ağ", "istemci bölüm " + n + " (eşzamanlı)"));
    // parçalı yüklemenin süresi: bitti geri çağrısı sarılır
    const pc = window.parcaliCalistir;
    if (typeof pc === "function" && !pc.__kayitSure) {
      const yeni = function (gen, bitti) {
        const t0 = performance.now();
        return pc.call(this, gen, function () {
          try { const O = (typeof game !== "undefined" && game._yukleOlcum) || {}; yaz("süreç", "yükleme bitti: " + Math.round(performance.now() - t0) + " ms, " + (O.adim || 0) + " adım, en uzun görev " + Math.round(O.enUzunGorev || 0) + " ms" + durum()); } catch (_) {}
          if (bitti) return bitti.apply(this, arguments);
        });
      };
      yeni.__kayitSure = true; yeni.__kayit = true; window.parcaliCalistir = yeni;
    }
    let duraklatAni = 0;
    sar("pauseGame", () => { duraklatAni = performance.now(); yaz("süreç", "duraklatıldı" + durum()); });
    // KSL1: ⏸ menüsünde "🐢 Az önce takıldı": menü açılmadan önceki 5 sn işaretlenir
    const kayitDugme = document.querySelector('#screen-pause button[onclick="kayitlariAc()"]');
    if (kayitDugme && !document.getElementById("btn-takildi")) {
      const d = document.createElement("button");
      d.id = "btn-takildi"; d.className = "btn btn-geri"; d.type = "button";
      d.textContent = tr("🐢 Az önce takıldı");
      d.onclick = () => { if (isaretle("duraklat menüsü", duraklatAni || performance.now())) d.disabled = true; };
      kayitDugme.parentNode.insertBefore(d, kayitDugme);
      new MutationObserver(() => { if (document.getElementById("screen-pause").classList.contains("active")) { d.disabled = false; d.textContent = tr("🐢 Az önce takıldı"); } })
        .observe(document.getElementById("screen-pause"), { attributes: true, attributeFilter: ["class"] });
    }
    sar("resumeGame", () => yaz("süreç", "devam" + durum()));
    sar("endGame", (won) => yaz("süreç", "oyun bitti" + (won ? " (kazandı)" : "") + durum()));
    sar("goToMenu", () => { if (typeof game !== "undefined" && game.running) yaz("süreç", "menüye dönüldü" + durum()); });
    sar("submitCreateRoom", () => yaz("ağ", "oda kuruluyor"));
    sar("joinRoom", () => yaz("ağ", "odaya katılınıyor"));
    sar("enterLobby", () => yaz("ağ", "lobiye girildi"));
    sar("startMpGame", () => yaz("ağ", "çevrimiçi oyun başlatılıyor (kurucu)"));
    sar("startMpGameClient", () => yaz("ağ", "çevrimiçi oyuna katılınıyor (istemci)"));
    sar("hostDegisti", (yeni) => {
      if (!yeni || typeof online === "undefined" || !online.roomId || !online.cachedRoom) return;
      const eski = online.cachedRoom.hostUid;
      yaz("ağ", eski && eski !== yeni ? "kurucu değişti: " + kurucuNedeni(yeni) + "; " + odaMetni(yeni) : odaMetni(yeni));
    });
    sar("leaveRoom", () => yaz("ağ", "odadan çıkıldı"));
    // Oyun içi bildirimler (showToast) kayda girmez: yedek kodu ve oyuncu adları içerebilir
    // kurucudan durum iletileri arasındaki uzun boşluklar (istemci)
    let sonDurumAni = 0;
    sar("durumGeldi", () => {
      const t = performance.now();
      try { if (typeof online !== "undefined" && online.mode === "client") window.__kslDurumGeldi(); } catch (_) {}
      if (sonDurumAni && t - sonDurumAni > DURUM_BOSLUK_MS && typeof game !== "undefined" && game.running) {
        // NBZ1: kurucunun kendi kaydı gelmeye devam ettiyse durum yalnız değişmemiştir (sakin an), kurucu kopmamıştır
        const nabiz = typeof online !== "undefined" && online.kurucuNabiz ? Math.round(t - online.kurucuNabiz) : -1;
        if (nabiz >= 0 && nabiz < DURUM_BOSLUK_MS) yaz("süreç", "durum " + Math.round(t - sonDurumAni) + " ms değişmedi, kurucu canlı" + durum());
        else yaz("ağ", "kurucudan " + Math.round(t - sonDurumAni) + " ms durum gelmedi" + (nabiz >= 0 ? ", kurucu kaydı " + nabiz + " ms önce" : "") + durum());
      }
      sonDurumAni = t;
    });
    sar("stopMpSync", () => { sonDurumAni = 0; });
    // "Host bekleniyor" şeridi
    const bekleme = document.getElementById("bekleme");
    if (bekleme && typeof MutationObserver === "function") {
      let acik = bekleme.classList.contains("acik");
      new MutationObserver(() => { const a = bekleme.classList.contains("acik"); if (a !== acik) { acik = a; yaz("ağ", (a ? "\"Host bekleniyor\" açıldı" : "\"Host bekleniyor\" kapandı") + durum()); } })
        .observe(bekleme, { attributes: true, attributeFilter: ["class"] });
    }
    yaz("süreç", "oyun yüklendi" + (typeof APP_VERSION !== "undefined" ? " — sürüm " + APP_VERSION : ""));
  }
  if (document.readyState === "complete") setTimeout(kur, 0); else window.addEventListener("load", () => setTimeout(kur, 0));

  // ---------- pencere: 📋 Kayıtlar ----------
  const tr = (m) => (typeof t === "function" ? t(m) : m);
  window.kayitlariAc = function () {
    let el = document.getElementById("kayit-pencere");
    if (!el) {
      el = document.createElement("div");
      el.id = "kayit-pencere";
      el.setAttribute("role", "dialog");
      el.style.cssText = "position:fixed;inset:0;z-index:99999;background:rgba(8,4,20,.92);display:flex;flex-direction:column;padding:max(12px,env(safe-area-inset-top)) 12px 12px;gap:8px;font-family:inherit";
      el.innerHTML = '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center"><b id="kayit-baslik" style="color:#fff;font-size:18px;flex:1"></b>' +
        '<button class="btn btn-small btn-play" id="kayit-kopyala"></button><button class="btn btn-small" id="kayit-paylas"></button>' +
        '<button class="btn btn-small" id="kayit-temizle"></button><button class="btn btn-small" id="kayit-kapat"></button></div>' +
        '<textarea id="kayit-metin" readonly style="flex:1;width:100%;box-sizing:border-box;background:#120a26;color:#e9e3ff;border:1px solid #3b2a6b;border-radius:8px;padding:8px;font:12px/1.35 ui-monospace,Menlo,Consolas,monospace;white-space:pre;overflow:auto"></textarea>';
      document.body.appendChild(el);
      el.querySelector("#kayit-kapat").onclick = () => { el.style.display = "none"; };
      el.querySelector("#kayit-temizle").onclick = () => { window.oyunKaydi.temizle(); el.querySelector("#kayit-metin").value = metin(); };
      el.querySelector("#kayit-kopyala").onclick = () => {
        const m = metin(), ta = el.querySelector("#kayit-metin");
        const yedek = () => { ta.focus(); ta.select(); try { document.execCommand("copy"); } catch (_) {} if (typeof showToast === "function") showToast(tr("📋 Kayıtlar kopyalandı")); };
        try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(m).then(() => { if (typeof showToast === "function") showToast(tr("📋 Kayıtlar kopyalandı")); }, yedek); else yedek(); } catch (_) { yedek(); }
      };
      el.querySelector("#kayit-paylas").onclick = () => {
        const m = metin();
        if (navigator.share) navigator.share({ title: "Hayalet Avcıları kayıt", text: m }).catch(() => {});
        else el.querySelector("#kayit-kopyala").onclick();
      };
    }
    el.querySelector("#kayit-baslik").textContent = tr("📋 Kayıtlar");
    el.querySelector("#kayit-kopyala").textContent = tr("📋 Kopyala");
    el.querySelector("#kayit-paylas").textContent = tr("📤 Paylaş");
    el.querySelector("#kayit-temizle").textContent = tr("🗑 Temizle");
    el.querySelector("#kayit-kapat").textContent = tr("Kapat");
    el.querySelector("#kayit-paylas").style.display = navigator.share ? "" : "none";
    const ta = el.querySelector("#kayit-metin");
    ta.value = metin();
    el.style.display = "flex";
    setTimeout(() => { ta.scrollTop = ta.scrollHeight; }, 0);
  };
})();
