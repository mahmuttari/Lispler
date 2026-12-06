/* Hayalet Avcıları — oyun içi kayıt (KYT1, 6 Aralık 2026).
   Kullanıcı: "oyun içinde hataları ve süreçleri kaydeden bir kayıt mekanizması olacaktı". Daha önce yalnız deneme sayfasında bir
   takılma kaydedici vardı (araclar/takilma-kaydi.js) ve sayfanın veri deposu tanımlı olmadığı için hiçbir yere yazamıyordu.
   Bu dosya oyunun kendisindedir (web sitesi, Android, deneme sayfası):
   - hatalar: yakalanmamış hata, yakalanmamış söz (promise) reddi, yüklenemeyen betik/resim/ses, console.error ve console.warn
   - süreçler: ekran geçişleri, oyun başı/sonu, bölüm yüklemeleri (süre ve en uzun görev), çevrimiçi oda/oyun olayları,
     "Host bekleniyor" şeridi, kurucudan durum gelmeyen uzun boşluklar
   - takılmalar: oyun sürerken 150 ms'den uzun kareler (o anki bölüm, kip, yükleme durumuyla) ve 30 sn'lik kare özeti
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
  // ---------- bulut (KYT2) ----------
  const ACIL = { "hata": 1, "uyarı": 1, "takılma": 1, "ağ": 1 }, PARCA_EN_COK = 60, PARCA_BOY = 15000;
  const kuyruk = [];
  let parcaNo = 0, gonderiyor = false, bulutBekle = 0, bulutZamanlayici = 0, sorunVar = false; // sorunsuz oturum hiç gönderilmez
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
  function durum() { // takılma ve süreç satırlarına eklenen kısa bağlam
    try {
      if (typeof game === "undefined") return "";
      const om = typeof online !== "undefined" && online ? online.mode : null;
      return " (bölüm " + game.level + (game.dunyaTuru ? " tur" : "") + (om ? " " + om : "") + (game._yukle ? " yükleniyor" : "") + (game.paused ? " duraklı" : "") + ")";
    } catch (_) { return ""; }
  }

  window.oyunKaydi = {
    yaz, metin, durum,
    liste: () => satirlar.slice(),
    gonder: () => { sorunVar = true; return bulutGonder(); }, // KYT2: elle / sınamada hemen gönder
    oturum,
    temizle: () => { satirlar = []; kirli = true; kaydet(); yaz("süreç", "kayıt temizlendi"); },
  };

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
    console[ad] = function (...a) { try { yaz(tur, a.map(kisalt).join(" ")); } catch (_) {} return asil.apply(this, a); };
  }

  // ---------- takılmalar ----------
  let sonKare = 0, kareSay = 0, a50 = 0, a150 = 0, enUzun = 0, ozetBas = performance.now(), sonTakilmaYazi = 0;
  function kare(t) {
    if (sonKare && !document.hidden) {
      const fark = t - sonKare;
      const oyunda = typeof game !== "undefined" && game && game.running && !game.paused;
      if (oyunda) {
        kareSay++; if (fark > 50) a50++; if (fark > TAKILMA_MS) a150++; if (fark > enUzun) enUzun = fark;
        if (fark > TAKILMA_MS && t - sonTakilmaYazi > 1000) { sonTakilmaYazi = t; yaz("takılma", Math.round(fark) + " ms kare" + durum()); }
      }
    }
    sonKare = document.hidden ? 0 : t;
    if (t - ozetBas >= OZET_MS) {
      if (kareSay > 30) yaz("kare", kareSay + " kare, 50 ms üstü " + a50 + ", 150 ms üstü " + a150 + ", en uzun " + Math.round(enUzun) + " ms" + durum());
      kareSay = a50 = a150 = enUzun = 0; ozetBas = t;
    }
    requestAnimationFrame(kare);
  }
  requestAnimationFrame(kare);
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
    sar("pauseGame", () => yaz("süreç", "duraklatıldı" + durum()));
    sar("resumeGame", () => yaz("süreç", "devam" + durum()));
    sar("endGame", (won) => yaz("süreç", "oyun bitti" + (won ? " (kazandı)" : "") + durum()));
    sar("goToMenu", () => { if (typeof game !== "undefined" && game.running) yaz("süreç", "menüye dönüldü" + durum()); });
    sar("submitCreateRoom", () => yaz("ağ", "oda kuruluyor"));
    sar("joinRoom", () => yaz("ağ", "odaya katılınıyor"));
    sar("enterLobby", () => yaz("ağ", "lobiye girildi"));
    sar("startMpGame", () => yaz("ağ", "çevrimiçi oyun başlatılıyor (kurucu)"));
    sar("startMpGameClient", () => yaz("ağ", "çevrimiçi oyuna katılınıyor (istemci)"));
    sar("hostDegisti", () => yaz("ağ", "kurucu değişti"));
    sar("leaveRoom", () => yaz("ağ", "odadan çıkıldı"));
    // Oyun içi bildirimler (showToast) kayda girmez: yedek kodu ve oyuncu adları içerebilir
    // kurucudan durum iletileri arasındaki uzun boşluklar (istemci)
    let sonDurumAni = 0;
    sar("durumGeldi", () => {
      const t = performance.now();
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
