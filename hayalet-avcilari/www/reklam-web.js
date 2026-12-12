/* ============================================================
   HAYALET AVCILARI — WEB REKLAMLARI (GL4 web sürümü, 6 Aralık 2026)
   Kullanıcı: "reklam almamız çok önemli". Android'de AdMob (Capacitor eklentisi) sürer; tarayıcıda (web sürümü,
   kullanıcının alan adı) aynı reklam akışı Google AdSense "H5 Games Ad Placement API" ile çalışır:
   adsbygoogle.js + adBreak({type:"next"}) geçiş, adBreak({type:"reward"}) ödüllü reklam.
   Bu dosya reklam.js'nin kullandığı AdMob arayüzünü (initialize, requestConsentInfo, prepareInterstitial,
   showInterstitial, prepareRewardVideoAd, showRewardVideoAd, addListener, showPrivacyOptionsForm…) taklit eder;
   sıklık sınırları ve ödül mantığı reklam.js'de aynen kalır. window.ReklamWeb olarak verilir; reklam.js'de
   admobPlugin() Capacitor eklentisi yoksa bunu döndürür.
   - Android uygulamasında (Capacitor yerel platform) hiçbir şey yapmaz.
   - WebGL2 yoksa (gl2-denetim.js, oyun açılmaz) reklam da yüklenmez.
   - Otomasyon tarayıcısında (navigator.webdriver; sınamalar) yüklenmez; sınama localStorage "hayaletReklamWebSina"
     = "1" ile açar.
   - Reklam içerik sınırı (en çok G), AB onayı (CMP) ve çocuklara yönelik ayarlar AdSense hesabında yapılır
     (Engelleme denetimleri › hassas kategoriler; Gizlilik ve mesajlaşma). Yayıncı kimliği AdMob ile aynı hesap.
   - Yerel/deneme adreslerinde (localhost, ?reklamdeneme=1) data-adbreak-test="on": Google deneme reklamı gösterir.
   ============================================================ */
(function () {
  "use strict";
  const YAYINCI = "ca-pub-2417242373034448";
  const yerel = !!(window.Capacitor && typeof window.Capacitor.isNativePlatform === "function" && window.Capacitor.isNativePlatform());
  let sina = false;
  try { sina = localStorage.getItem("hayaletReklamWebSina") === "1"; } catch (_) { /* depolama kapalı */ }
  if (yerel || window.GL2_YOK || (navigator.webdriver && !sina)) return;

  // H5 API kuyruğu: betik gelmeden yapılan çağrılar sıraya girer (Google'ın önerdiği kurulum)
  window.adsbygoogle = window.adsbygoogle || [];
  const adBreak = window.adBreak = window.adBreak || function (o) { window.adsbygoogle.push(o); };
  const adConfig = window.adConfig = window.adConfig || function (o) { window.adsbygoogle.push(o); };

  let betikDurum = "yukleniyor"; // "yukleniyor" | "hazir" | "hata"
  const betikBekleyen = [];
  const betikBitti = (d) => { if (betikDurum !== "yukleniyor") return; betikDurum = d; betikBekleyen.splice(0).forEach((f) => f(d)); };
  const s = document.createElement("script");
  s.async = true;
  s.src = "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=" + YAYINCI;
  s.crossOrigin = "anonymous";
  s.setAttribute("data-ad-client", YAYINCI);
  s.setAttribute("data-ad-frequency-hint", "30s"); // asıl sınırı reklam.js koyar (4 dk, saatte 4); Google'ın alt sınırı
  let deneme = false;
  try { deneme = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) || new URLSearchParams(location.search).has("reklamdeneme"); } catch (_) { /* eski tarayıcı */ }
  if (deneme) s.setAttribute("data-adbreak-test", "on");
  s.onerror = () => betikBitti("hata"); // reklam engelleyici ya da ağ yok: reklamsız oynanır
  (document.head || document.documentElement).appendChild(s);
  adConfig({ preloadAdBreaks: "on", sound: "on", onReady: () => betikBitti("hazir") });

  const dinleyiciler = {};
  const yay = (ad, veri) => (dinleyiciler[ad] || []).slice().forEach((f) => { try { f(veri || {}); } catch (e) { console.warn("ReklamWeb", ad, e); } });

  // Reklam boyunca oyunun sesi susar, bitince geri gelir (reklam.js › reklamSesi)
  const sesKis = (evet) => { if (typeof window.reklamSesi === "function") window.reklamSesi(evet); };

  let mesgul = false;       // bir adBreak sürüyor
  let aktif = 0;            // süren adBreak'in numarası (eski bir arayı biten yenisi mesgul'ü bırakmasın)
  let sayac = 0;
  let odulGoster = null;    // beforeReward'ın verdiği showAdFn: ödüllü reklam hazır
  let odulIstendi = false;  // reklam.js ödüllü reklam istedi (geçiş reklamından sonra yeniden hazırlanır)
  let odulBekleyen = null;  // prepareRewardVideoAd sözü {coz, red}
  let odulAkisi = null;     // gösterilen ödüllü reklamın durumu {izlendi, no}
  let odulNo = 0;           // hazır ödüllü reklamın adBreak numarası

  function odulHazirla() {
    if (mesgul || odulGoster) return;
    mesgul = true;
    const no = aktif = ++sayac;
    adBreak({
      type: "reward",
      name: "odul",
      beforeAd: () => sesKis(true),
      afterAd: () => sesKis(false),
      beforeReward: (goster) => {
        odulGoster = goster; odulNo = no;
        if (aktif === no) mesgul = false;
        if (odulBekleyen) { odulBekleyen.coz({}); odulBekleyen = null; }
      },
      adViewed: () => { if (odulAkisi && odulAkisi.no === no) odulAkisi.izlendi = true; },
      adDismissed: () => { /* izlemeden kapattı: ödül yok */ },
      adBreakDone: (bilgi) => {
        if (aktif === no) mesgul = false;
        if (odulAkisi && odulAkisi.no === no) {
          // Gösterilen ödüllü reklam bitti: önce ödül, sonra kapanış (AdMob sırası)
          const a = odulAkisi; odulAkisi = null;
          if (a.izlendi) yay("onRewardedVideoAdReward", {});
          if (bilgi && bilgi.breakStatus === "error") yay("onRewardedVideoAdFailedToShow", bilgi);
          else yay("onRewardedVideoAdDismissed", bilgi);
          return;
        }
        // beforeReward hiç çağrılmadı: şu an reklam yok (sıklık sınırı, dolum yok)
        if (!odulGoster && odulBekleyen) { odulBekleyen.red(new Error((bilgi && bilgi.breakStatus) || "reklam yok")); odulBekleyen = null; odulIstendi = false; }
      },
    });
  }

  window.ReklamWeb = {
    web: true,
    async initialize() {
      if (betikDurum === "yukleniyor") {
        const d = await new Promise((coz) => { betikBekleyen.push(coz); setTimeout(() => coz(betikDurum), 8000); });
        if (d === "hata") throw new Error("adsbygoogle yüklenemedi");
      } else if (betikDurum === "hata") throw new Error("adsbygoogle yüklenemedi");
    },
    // AB onayı AdSense'in kendi onay iletisiyle (Google CMP) sayfa açılışında sorulur
    async requestConsentInfo() {
      const fc = !!(window.googlefc && typeof window.googlefc.showRevocationMessage === "function");
      return { status: "OBTAINED", canRequestAds: true, isConsentFormAvailable: false,
        privacyOptionsRequirementStatus: fc ? "REQUIRED" : "NOT_REQUIRED" };
    },
    async showConsentForm() { return this.requestConsentInfo(); },
    async showPrivacyOptionsForm() {
      if (window.googlefc && typeof window.googlefc.showRevocationMessage === "function") window.googlefc.showRevocationMessage();
    },
    // H5 API geçiş reklamını kendisi önceden yükler (preloadAdBreaks)
    async prepareInterstitial() { if (betikDurum === "hata") throw new Error("reklam yok"); },
    showInterstitial() {
      return new Promise((coz, red) => {
        if (mesgul) return red(new Error("meşgul"));
        mesgul = true;
        const no = aktif = ++sayac;
        const eskiOdul = !!odulGoster; odulGoster = null; // başka adBreak, hazır ödüllü reklamı geçersiz kılar
        adBreak({
          type: "next",
          name: "oyun-sonu",
          beforeAd: () => sesKis(true),
          afterAd: () => sesKis(false),
          adBreakDone: (bilgi) => {
            if (aktif === no) mesgul = false;
            const st = bilgi && bilgi.breakStatus;
            if (st === "viewed" || st === "dismissed") yay("interstitialAdDismissed", bilgi); else yay("interstitialAdFailedToShow", bilgi);
            if (eskiOdul || odulIstendi) odulHazirla(); // ödüllü düğme açık kalsın
          },
        });
        coz();
      });
    },
    prepareRewardVideoAd() {
      odulIstendi = true;
      if (odulGoster) return Promise.resolve({});
      return new Promise((coz, red) => { odulBekleyen = { coz, red }; odulHazirla(); });
    },
    async showRewardVideoAd() {
      if (!odulGoster) throw new Error("ödüllü reklam hazır değil");
      const goster = odulGoster; odulGoster = null; odulIstendi = false;
      odulAkisi = { izlendi: false, no: aktif = odulNo };
      mesgul = true;
      goster();
    },
    addListener(ad, f) {
      (dinleyiciler[ad] = dinleyiciler[ad] || []).push(f);
      return Promise.resolve({ remove: () => { dinleyiciler[ad] = (dinleyiciler[ad] || []).filter((g) => g !== f); } });
    },
  };
})();
