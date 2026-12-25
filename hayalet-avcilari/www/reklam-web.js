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
   - CRZ1 (kullanıcı, 25 Aralık 2026: "Çerez onayını yapalım", hedef kitle "Aile ve çocuk"): Google betiği ONAYDAN ÖNCE YÜKLENMEZ.
     Kendi onay penceremiz her ülkede sorar (Kabul et / Reddet aynı boyda). Reddedince reklam yok, oyun eksiksiz sürer. Seçim
     localStorage "hayaletReklamOnay"da durur; ana menüdeki 🔒 Gizlilik düğmesinden değişir. Kabul edilse de istekler çocuklara
     yönelik (data-tag-for-child-directed-treatment="1") ve kişiselleştirilmemiş (requestNonPersonalizedAds=1) gider.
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
  let betikIstendi = false;
  function betikYukle() { // yalnız onay "kabul" iken çağrılır
    if (betikIstendi) return;
    betikIstendi = true;
    window.adsbygoogle.requestNonPersonalizedAds = 1;
    const s = document.createElement("script");
    s.async = true;
    s.src = "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=" + YAYINCI;
    s.crossOrigin = "anonymous";
    s.setAttribute("data-ad-client", YAYINCI);
    s.setAttribute("data-ad-frequency-hint", "30s"); // asıl sınırı reklam.js koyar (4 dk, saatte 4); Google'ın alt sınırı
    s.setAttribute("data-tag-for-child-directed-treatment", "1"); // hedef kitle aile ve çocuk
    let deneme = false;
    try { deneme = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) || new URLSearchParams(location.search).has("reklamdeneme"); } catch (_) { /* eski tarayıcı */ }
    if (deneme) s.setAttribute("data-adbreak-test", "on");
    s.onerror = () => betikBitti("hata"); // reklam engelleyici ya da ağ yok: reklamsız oynanır
    (document.head || document.documentElement).appendChild(s);
    adConfig({ preloadAdBreaks: "on", sound: "on", onReady: () => betikBitti("hazir") });
  }
  async function betikBekle() {
    betikYukle();
    if (betikDurum === "yukleniyor") await new Promise((coz) => { betikBekleyen.push(coz); setTimeout(coz, 8000); });
    return betikDurum !== "hata";
  }

  // ---- CRZ1: onay ----
  const ONAY = "hayaletReklamOnay";
  let onayBellek = null; // depolama kapalıysa yalnız bu oturum
  function onayOku() {
    try { const o = JSON.parse(localStorage.getItem(ONAY) || "null"); if (o && (o.s === "kabul" || o.s === "ret")) return o.s; } catch (_) { /* bozuk ya da kapalı */ }
    return onayBellek;
  }
  function onayYaz(s) {
    onayBellek = s;
    try { localStorage.setItem(ONAY, JSON.stringify({ v: 1, s, z: Date.now() })); } catch (_) { /* depolama kapalı */ }
  }
  // Onay geri alınınca reklam betiğinin bu sitede bıraktığı çerezler silinir (Google'ın kendi alan adındakileri tarayıcı ayarları siler)
  function reklamCerezleriniSil() {
    try {
      for (const c of document.cookie.split(";")) {
        const ad = c.split("=")[0].trim();
        if (!/^(__gads|__gpi|__eoi|__gpi_optout|_gcl_\w+)$/.test(ad)) continue;
        const p = location.hostname.split(".");
        for (let i = 0; i < Math.max(1, p.length - 1); i++) document.cookie = `${ad}=; Max-Age=0; path=/; domain=.${p.slice(i).join(".")}`;
        document.cookie = `${ad}=; Max-Age=0; path=/`;
      }
    } catch (_) { /* çerez kapalı */ }
  }
  const cev = (m, d) => (typeof window.t === "function" ? window.t(m, d) : m);
  let pencere = null; // açık pencerenin sözü: ikinci çağrı aynı pencereyi bekler
  function onayPenceresi() {
    if (pencere) return pencere;
    pencere = new Promise((coz) => {
      const el = document.createElement("div");
      el.className = "cerez-onay"; el.id = "cerez-onay";
      el.innerHTML = '<div class="cerez-kutu" role="dialog" aria-modal="true" aria-labelledby="cerez-baslik"><h2 id="cerez-baslik"></h2><p></p><p></p>' +
        '<p class="cerez-simdi"></p><div class="cerez-dugmeler"><button type="button" data-s="kabul"></button><button type="button" data-s="ret"></button></div>' +
        '<a href="/gizlilik.html" target="_blank" rel="noopener"></a></div>';
      const p = el.querySelectorAll("p"), b = el.querySelectorAll("button"), simdi = onayOku();
      el.querySelector("h2").textContent = "🍪 " + cev("Reklam çerezleri");
      p[0].textContent = cev("Oyunda reklam göstermek için Google çerez kullanır. Kabul edersen reklam gösterilir. Reddedersen oyunu reklamsız, eksiksiz oynarsın; yalnız reklam izleyerek ödül alma kapalı olur.");
      p[1].textContent = cev("Seçimini ana menüdeki 🔒 Gizlilik düğmesinden istediğin zaman değiştirebilirsin. Çocuksan bu seçimi bir büyüğünle yap.");
      b[0].textContent = cev("Kabul et"); b[1].textContent = cev("Reddet");
      if (simdi) p[2].textContent = cev("Şu anki seçimin: {a}", { a: cev(simdi === "kabul" ? "Kabul et" : "Reddet") }); else p[2].remove();
      el.querySelector("a").textContent = cev("Gizlilik politikası");
      // Oyunun klavye ve dokunuş dinleyicileri pencerenin altında çalışmasın; Tab pencerede kalır
      for (const o of ["pointerdown", "touchstart", "mousedown", "keyup"]) el.addEventListener(o, (e) => e.stopPropagation());
      const odak = [b[0], b[1], el.querySelector("a")];
      el.addEventListener("keydown", (e) => {
        e.stopPropagation();
        if (e.key === "Tab") { e.preventDefault(); const i = odak.indexOf(document.activeElement); odak[(i + (e.shiftKey ? 2 : 1)) % 3].focus(); }
      });
      const sec = (s) => { onayYaz(s); el.remove(); pencere = null; coz(s); };
      b.forEach((x) => x.addEventListener("click", () => sec(x.dataset.s)));
      el.tabIndex = -1;
      document.body.appendChild(el); el.focus(); // hiçbir düğme önceden seçili değil
    });
    return pencere;
  }
  const onayBilgi = (ok, durum) => ({ status: durum || "OBTAINED", canRequestAds: ok, isConsentFormAvailable: true, privacyOptionsRequirementStatus: "REQUIRED" });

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
    async initialize() { /* betik onaydan sonra yüklenir (requestConsentInfo / showConsentForm) */ },
    async requestConsentInfo() {
      const s = onayOku();
      if (!s) return onayBilgi(false, "REQUIRED");
      return onayBilgi(s === "kabul" && await betikBekle());
    },
    async showConsentForm() { await onayPenceresi(); return this.requestConsentInfo(); },
    // 🔒 Gizlilik düğmesi: seçim değişince reklam hemen açılır ya da kapanır
    async showPrivacyOptionsForm() {
      const once = onayOku(), s = await onayPenceresi();
      if (s === once) return;
      if (s === "kabul") { if (typeof window.reklamBaslat === "function") await window.reklamBaslat(); return; }
      window.adsbygoogle.pauseAdRequests = 1;
      reklamCerezleriniSil();
      if (betikIstendi) location.reload(); // yüklenmiş Google betiği ancak sayfa yenilenince tamamen kalkar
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
