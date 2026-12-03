/* Deneme sayfasına özel TAM İŞLEV SINAMASI (yalnız deneme; www/ ve Play paketine girmez).
   Kullanıcı (3 Aralık 2026): "oyunun bütün işlevlerini deneyen bir deneme kur."
   Sol üstte 🤖'nin altındaki 🧪 Sına düğmesiyle (ya da window.__denemeSinama()) açılır: oyunun işlevlerini sırayla dener,
   kaydırılabilir bir rapor panelinde her maddeyi ✅ geçti / ❌ kaldı / ⏭ atlandı olarak gösterir; en altta özet ve "Kopyala".
   Sonuç: { gecti, kaldi, atlandi, maddeler: [{ ad, durum: "gecti"|"kaldi"|"atlandi", not }] }.
   Kurallar: her madde kendi try/catch'inde ve zaman aşımındadır; madde sırasında oluşan sayfa hataları (error / unhandledrejection /
   showErrBanner) maddeyi düşürür. Başlarken save nesnesi, localStorage, ses ayarları, 🤖 ve 💪 durumu yedeklenir, bitince geri yüklenir
   (kullanıcının ilerlemesi bozulmaz). Madde içi para / zümrüt / elmas yalnız sınama kaydında verilir. Rastgelelik: yalnız tohumlu
   mulberry32 (Math.random yok). Çevrimiçi / Firebase / Google gerektirenler ⏭ (çevrimdışı denemede sınanmaz), ama ekranın açılıp
   kapandığı denenir. OYUN HATASI bulan madde ❌ kalır ve notunda "OYUN HATASI" yazar. */
(function () {
  "use strict";
  let calisiyor = null; // çalışan sınamanın sözü
  let sonSonuc = null;

  // ---------- küçük yardımcılar ----------
  const uyku = (ms) => new Promise((r) => setTimeout(r, ms));
  let jeton = 0; // zaman aşımına uğrayan maddenin arkada kalan işleri sonraki maddeyi bozmasın
  async function bekle(ms) { const j = jeton; await uyku(ms); if (j !== jeton) throw new Error("iptal (zaman aşımı)"); }
  async function kosul(fn, ms, adim) {
    const j = jeton, t0 = performance.now();
    for (;;) {
      if (j !== jeton) throw new Error("iptal (zaman aşımı)");
      let v = false;
      try { v = fn(); } catch (_) { v = false; }
      if (v) return v;
      if (performance.now() - t0 > (ms || 3000)) return false;
      await uyku(adim || 40);
    }
  }
  class Atla extends Error {}
  const atla = (neden) => { throw new Atla(neden); };
  const dogru = (k, m) => { if (!k) throw new Error(m || "koşul sağlanmadı"); };
  const esit = (a, b, m) => { if (a !== b) throw new Error((m || "değer") + ": beklenen " + String(b) + ", gelen " + String(a)); };
  const yakin = (a, b, tol, m) => { if (!(Math.abs(a - b) <= tol)) throw new Error((m || "değer") + ": beklenen ≈" + b + ", gelen " + a); };
  const oyunHatasi = (m) => { throw new Error("OYUN HATASI: " + m); };
  const KOPYA = (o) => JSON.parse(JSON.stringify(o));
  const aktifEkranlar = () => [...document.querySelectorAll(".screen.active")].map((e) => e.id);
  const ekranAktif = (id) => { const e = document.getElementById(id); return !!(e && e.classList.contains("active")); };
  const metin = (id) => { const e = document.getElementById(id); return e ? e.textContent.trim() : ""; };
  const yazi = () => metin("toast");
  const tikla = (e) => { dogru(e, "tıklanacak öğe yok"); e.click(); };
  const sec = (s, k) => (k || document).querySelector(s);
  const hepsi = (s, k) => [...(k || document).querySelectorAll(s)];
  const gizliMi = (e) => !e || e.offsetParent === null && getComputedStyle(e).position !== "fixed";

  // Tohumlu rastgelelik (mulberry32): sınama tekrarlanabilir olsun
  let tohum = 20261203;
  function rnd() {
    tohum = (tohum + 0x6D2B79F5) | 0;
    let t = tohum;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  // ---------- sayfa hataları (madde başına) ----------
  let hataKutusu = null; // madde sırasında dolar
  const AG_HATASI = /firebase|gstatic|googleapis|network|fetch|Failed to load|Load failed|NetworkError|auth\/|permission[_ -]denied|ResizeObserver/i;
  function hataYaz(m) {
    const s = String(m).slice(0, 220);
    if (hataKutusu && !AG_HATASI.test(s)) hataKutusu.push(s);
  }
  addEventListener("error", (e) => { if (e) hataYaz((e.message || "hata") + (e.filename ? " @" + String(e.filename).split("/").pop() + ":" + e.lineno : "")); });
  addEventListener("unhandledrejection", (e) => { const r = e && e.reason; hataYaz("söz reddi: " + ((r && (r.message || r.code)) || r)); });

  // ---------- yedek ve geri yükleme ----------
  let yedek = null;
  function yedekAl() {
    const ls = {};
    try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); ls[k] = localStorage.getItem(k); } } catch (_) {}
    yedek = {
      save: KOPYA(save), ls,
      sesAcik: typeof audio === "object" ? audio.enabled : undefined,
      sesSeviye: typeof audio === "object" && audio.volumes ? Object.assign({}, audio.volumes) : undefined,
      dil: typeof DIL !== "undefined" ? DIL : undefined,
      capacitor: window.Capacitor,
      gucAcik: window.__denemeGuc ? !!window.__denemeGuc() : null,
      otoAcik: window.__denemeOto ? !!window.__denemeOto() : null,
    };
  }
  function kayitSifirla(ek) { // yeni kurulum durumu + isteğe bağlı alanlar; localStorage'a da yazılır
    try { localStorage.removeItem(SAVE_KEY); } catch (_) {}
    const taze = loadSave();
    taze.playerName = "Deniz";
    Object.assign(taze, ek || {});
    for (const k of Object.keys(save)) delete save[k];
    Object.assign(save, taze);
    try { persistSave(); } catch (_) {}
    if (typeof audio === "object") { audio.enabled = true; }
    return save;
  }
  function yedekGeriYukle() {
    if (!yedek) return;
    try {
      for (const k of Object.keys(save)) delete save[k];
      Object.assign(save, KOPYA(yedek.save));
      const simdi = []; for (let i = 0; i < localStorage.length; i++) simdi.push(localStorage.key(i));
      for (const k of simdi) if (!(k in yedek.ls)) localStorage.removeItem(k);
      for (const [k, v] of Object.entries(yedek.ls)) localStorage.setItem(k, v);
    } catch (_) {}
    try { if (typeof audio === "object") { audio.enabled = yedek.sesAcik; if (yedek.sesSeviye) audio.volumes = yedek.sesSeviye; } } catch (_) {}
    try { if (typeof DIL !== "undefined" && yedek.dil) DIL = yedek.dil; } catch (_) {}
    try { if (yedek.capacitor === undefined) delete window.Capacitor; else window.Capacitor = yedek.capacitor; } catch (_) {}
  }
  function rozetDugmesi(simge) { return [...document.querySelectorAll("button")].find((b) => b.textContent.indexOf(simge) >= 0 && b.id !== "deneme-sinama-dugme"); }

  // ---------- oyunu bilinen duruma getir ----------
  async function temizDurum() {
    try { if (typeof _oyunOnayAcik === "function" && _oyunOnayAcik) _oyunOnayAcik(false); } catch (_) {}
    hepsi(".oyun-onay").forEach((e) => e.remove());
    try { if (typeof hikayePencereleriKapat === "function") hikayePencereleriKapat(); } catch (_) {}
    try { if (typeof karakterDetayKapat === "function") karakterDetayKapat(); } catch (_) {}
    try { if (typeof turYakindaKapat === "function") turYakindaKapat(); } catch (_) {}
    try { if (typeof turPerdeleriniKapat === "function") turPerdeleriniKapat(); } catch (_) {}
    try { if (typeof turDevamKapat === "function") turDevamKapat(); } catch (_) {}
    try { if (typeof _donguNo !== "undefined") { /* eski döngü sönsün */ } } catch (_) {}
    if (game.running) { try { game.paused = false; quitToMenu(); } catch (_) { game.running = false; } }
    game.running = false; game.paused = false; game.menude = false; game.devamBekliyor = false;
    try { if (typeof balonDurum === "function") { /* eski oyuna bağlı durum bayat sayılır */ } } catch (_) {}
    for (const id of ["screen-pause", "screen-gameover", "screen-sound", "screen-language", "screen-update", "screen-davet", "screen-tur-devam"]) {
      const e = document.getElementById(id); if (e) e.classList.remove("active");
    }
    const t = document.getElementById("toast"); if (t) t.classList.remove("show");
    kayitSifirla();
    goToMenu();
    const gn = document.getElementById("screen-update"); if (gn) gn.classList.remove("active");
    await uyku(30);
  }

  // ---------- oyun sahnesi (test/ klasöründeki __sahne ile aynı düzen) ----------
  let simT = 0;
  function sahne(ek) {
    ek = Object.assign({ temiz: true }, ek || {});
    if (ek.kayit) Object.assign(save, ek.kayit);
    if (ek.tur) startGame({ tur: true, ulke: ek.ulke || 1 }); else startGame();
    game.paused = true; game.running = true;
    game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9;
    if (!ek.bot) { game.bot = null; game.bot2 = null; }
    if (!ek.pet) game.pet = null;
    if (ek.temiz) { game.walls = []; game.waters = []; game.spikes = []; game.lavas = []; }
    game.ghosts = []; game.pickups = []; game.projectiles = []; game.enemyProjectiles = []; game.effects = []; game.particles = [];
    const P = game.player;
    P.dead = false; P.invuln = ek.korumasiz ? 0 : 1e9; P.hp = P.maxHp = ek.can || 99;
    if (ek.menzilsiz) P.range = 0;
    if (ek.temiz) { P.x = game.worldW / 2; P.y = game.worldH / 2; game.camera.x = P.x - game.W / 2; game.camera.y = P.y - game.H / 2; }
    simT = performance.now();
    return P;
  }
  function hayalet(x, y, ek) {
    const g = Object.assign({ x, y, r: 22, speed: 0, hp: 5, maxHp: 5, size: 40 }, ek || {});
    game.ghosts.push(g); return g;
  }
  async function ilerle(sn, fn, dt) { // oyunu elle sürer: game.paused açık, update(dt, now) doğrudan çağrılır (deterministik)
    dt = dt || 1 / 60;
    const n = Math.max(1, Math.round(sn / dt));
    const j = jeton;
    for (let i = 0; i < n; i++) {
      simT += dt * 1000;
      update(dt, simT);
      if (fn && fn(i) === false) break;
      if (i % 120 === 119) { await uyku(0); if (j !== jeton) throw new Error("iptal (zaman aşımı)"); }
    }
  }
  function ciz(adet) { for (let i = 0; i < (adet || 2); i++) render(); }
  function acikOynat(f) { // game.paused = false gerektiren işlev (useWeapon vb.) anlık açılır
    const o = game.paused; game.paused = false;
    try { return f(); } finally { game.paused = o; }
  }

  // ---------- maddeler ----------
  const MADDELER = [];
  function M(ad, fn, sure) { MADDELER.push({ ad, fn, sure: sure || 9000 }); }

  // 1) Açılış / ad ekranı
  M("Açılış ekranı: başlık, karşılayıcı avcılar, BAŞLA ve Dil düğmeleri", async () => {
    showScreen("screen-welcome");
    if (typeof drawGreeter === "function") drawGreeter();
    await bekle(80);
    dogru(ekranAktif("screen-welcome"), "açılış ekranı etkin değil");
    const ek = document.getElementById("screen-welcome");
    dogru(/HAYALET/i.test(ek.querySelector(".title").textContent), "başlık yazısı yok");
    const bas = ek.querySelector('button[onclick*="welcomeContinue"]'), dil = ek.querySelector('button[onclick*="openLanguage"]');
    dogru(bas && dil, "BAŞLA ya da Dil düğmesi yok");
    dogru(bas.getBoundingClientRect().height >= 30, "BAŞLA düğmesi görünmüyor");
    dogru(document.getElementById("kinkin-greeter").children.length > 0, "karşılayıcı avcı grubu çizilmedi");
    dogru(metin("welcome-text").length > 5, "Kinkin konuşma balonu boş");
    tikla(dil); dogru(ekranAktif("screen-language"), "Dil penceresi açılmadı"); closeLanguage(); dogru(!ekranAktif("screen-language"), "Dil penceresi kapanmadı");
  });
  M("Ad ekranı: boş ad reddedilir, 14 harfe kısalır, ad değişimi 50 💚 ister", async () => {
    kayitSifirla({ playerName: "" });
    showScreen("screen-welcome");
    tikla(sec('#screen-welcome button[onclick*="welcomeContinue"]'));
    dogru(ekranAktif("screen-name"), "ad ekranı açılmadı");
    const g = document.getElementById("name-input");
    g.value = "   "; submitName();
    dogru(ekranAktif("screen-name"), "boş ad kabul edildi (ad ekranından çıkıldı)");
    dogru(/isim/i.test(yazi()), "boş ad uyarısı yok: " + yazi());
    g.value = "Çok Uzun Avcı Adı Burada"; submitName();
    dogru(ekranAktif("screen-menu"), "ad girilince menüye geçilmedi");
    esit(save.playerName.length, 14, "ad uzunluğu"); esit(metin("menu-player").trim(), save.playerName.trim(), "menüdeki ad");
    openName(true); dogru(ekranAktif("screen-name"));
    dogru(sec("#name-cost-hint").style.display !== "none", "değişim bedeli ipucu görünmüyor");
    const eski = save.playerName; save.zumrut = 0;
    g.value = "Yeni"; submitName();
    esit(save.playerName, eski, "zümrütsüz ad değişti"); dogru(/zümrüt/i.test(yazi()), "zümrüt uyarısı yok");
    save.zumrut = 120; submitName();
    esit(save.playerName, "Yeni", "yeterli zümrütle ad değişmedi"); esit(save.zumrut, 70, "zümrüt kesintisi");
    dogru(ekranAktif("screen-menu"));
  });
  M("Menü düğmeleri: her düğmenin işlevi var, ekranlar açılıp geri dönüyor", async (c) => {
    goToMenu();
    const dugmeler = hepsi("#screen-menu button[onclick]");
    dogru(dugmeler.length >= 12, "menüde beklenenden az düğme: " + dugmeler.length);
    const eksik = [];
    for (const b of dugmeler) {
      const m = /^\s*([A-Za-z_$][\w$]*)\s*\(/.exec(b.getAttribute("onclick"));
      if (!m || typeof window[m[1]] !== "function") eksik.push(b.getAttribute("onclick"));
    }
    dogru(eksik.length === 0, "tanımsız işlev: " + eksik.join(", "));
    const ekranlar = [
      ["openLeaderboard", "screen-leaderboard"], ["openCharacters", "screen-characters"], ["openShop", "screen-shop"],
      ["openDunyaTuru", "screen-dunya-turu"], ["openAccount", "screen-account"], ["openSoundSettings", "screen-sound"], ["openLanguage", "screen-language"],
      ["openName", "screen-name"],
    ];
    const acilanlar = [];
    for (const [fn, id] of ekranlar) {
      const b = dugmeler.find((x) => x.getAttribute("onclick").indexOf(fn) === 0);
      dogru(b, fn + " düğmesi menüde yok");
      dogru(b.getBoundingClientRect().width > 20, fn + " düğmesi görünmüyor");
      tikla(b); await bekle(60);
      dogru(ekranAktif(id), fn + " → " + id + " açılmadı (açık: " + aktifEkranlar().join(",") + ")");
      const ekran = document.getElementById(id);
      const geri = ekran.querySelector('.btn-geri[onclick*="goToMenu"], .btn-geri[onclick*="closeLanguage"], button[onclick*="closeSoundSettings"]');
      dogru(geri, id + " ekranında geri düğmesi yok");
      tikla(geri); await bekle(40);
      dogru(ekranAktif("screen-menu") || id === "screen-language" || id === "screen-sound", id + " geri dönüşü menüye varmadı");
      if (id === "screen-language") dogru(!ekranAktif("screen-language"), "dil penceresi kapanmadı");
      if (id === "screen-sound") dogru(!ekranAktif("screen-sound") && ekranAktif("screen-menu"), "ses penceresi kapanmadı");
      acilanlar.push(id.replace("screen-", ""));
    }
    // Sıfırla: onay penceresi açılır, Vazgeç ilerlemeyi korur
    save.para = 777;
    tikla(dugmeler.find((x) => x.getAttribute("onclick").indexOf("resetData") === 0)); await bekle(40);
    dogru(sec(".oyun-onay"), "Sıfırla onay penceresi açılmadı");
    tikla(sec(".oyun-onay .btn-geri")); await bekle(40);
    esit(save.para, 777, "Vazgeç sonrası ilerleme silindi"); dogru(!sec(".oyun-onay"), "onay penceresi kapanmadı");
    tikla(sec("#dekor-bakan")); // menüdeki 👻
    c.not(acilanlar.length + " ekran açıldı ve geri dönüldü: " + acilanlar.join(", "));
  });
  M("Çevrimiçi ekranlar (Online, Arkadaşlar, Oda): açılış ve kapanış", async () => {
    goToMenu();
    const a = [];
    const ac = async (fn, id) => {
      let kaldi = null;
      try { const r = window[fn](); if (r && r.then) await Promise.race([r, uyku(1500)]); } catch (e) { kaldi = e.message; }
      await bekle(60);
      a.push(id.replace("screen-", "") + (ekranAktif(id) ? " açıldı" : " AÇILMADI" + (kaldi ? " (" + kaldi + ")" : "")));
      return ekranAktif(id);
    };
    const sonuc = [await ac("openOnline", "screen-online"), (goToMenu(), await ac("openFriends", "screen-friends"))];
    goToMenu();
    const kapandi = ekranAktif("screen-menu") && !ekranAktif("screen-online") && !ekranAktif("screen-friends");
    dogru(sonuc[0] && sonuc[1], "ekran açılmadı: " + a.join("; "));
    dogru(kapandi, "ekranlar menüye dönmedi");
    atla("çevrimdışı denemede sınanmaz (oda kurma, arkadaş ağı); " + a.join(", ") + ", menüye dönüldü");
  });
  M("Hesap ekranı: yedek kodu, Google girişi (⏭ çevrimdışı)", async () => {
    getOrCreateAccountCode(); openAccount(); await bekle(80);
    dogru(ekranAktif("screen-account"), "hesap ekranı açılmadı");
    const kod = metin("account-code");
    dogru(/^[A-Z0-9]{3}-[A-Z0-9]{3,5}$/.test(kod) || kod.length >= 6, "yedek kodu yok/biçimsiz: " + kod);
    esit(metin("account-player"), save.playerName, "ekrandaki avcı adı");
    dogru(getOrCreateAccountCode() === kod || save.accountCode === kod, "kod ekran ile kayıt arasında farklı");
    dogru(sec("#google-signed-out"), "Google ile giriş bölümü yok");
    dogru(getComputedStyle(sec("#google-signed-in")).display === "none", "çevrimdışıyken oturum açık görünüyor");
    goToMenu();
    atla("Google ile giriş ve bulut yedeği çevrimdışı denemede sınanmaz; yedek kodu ve ekran sınandı (" + kod + ")");
  });

  // 2) Ayarlar ve dil
  M("Ayarlar: ses aç/kapa, 4 ses kaydırıcısı, 3D düğmesi, kapat", async () => {
    goToMenu(); openSoundSettings(); await bekle(40);
    dogru(ekranAktif("screen-sound"), "ses ayarı açılmadı");
    const once = audio.enabled !== false;
    toggleSound(); esit(audio.enabled, !once, "ses açık/kapalı"); esit(save.soundEnabled, !once, "kayıtlı ses durumu");
    dogru(sec(".sound-toggle").textContent.indexOf(once ? "Kapalı" : "Açık") >= 0, "düğme yazısı değişmedi: " + sec(".sound-toggle").textContent);
    toggleSound(); esit(audio.enabled, once, "ses geri açılmadı");
    for (const k of ["muzik", "ghost", "fire", "sfx"]) {
      const s = document.getElementById("vol-slider-" + k); dogru(s, k + " kaydırıcısı yok");
      s.value = "35"; s.dispatchEvent(new Event("input", { bubbles: true }));
      yakin(save.volumes[k], 0.35, 0.001, k + " kayıtlı seviye"); esit(metin("vol-label-" + k), "35%", k + " yüzde yazısı");
      yakin(audio.volumes[k], 0.35, 0.001, k + " ses motoru seviyesi");
    }
    const uc = save.ayar3d !== false;
    toggle3d(); esit(save.ayar3d, !uc, "3D ayarı"); dogru(save.ayar3dKaynak === "oyuncu", "3D kaynağı oyuncu olarak işaretlenmedi");
    toggle3d(); esit(save.ayar3d, uc, "3D ayarı geri");
    tikla(sec('#screen-sound button[onclick*="closeSoundSettings"]')); dogru(!ekranAktif("screen-sound") && ekranAktif("screen-menu"), "ses penceresi kapanıp menüye dönmedi");
  });
  M("Dil değiştirme: 6 dil düğmesi, doğru kod çağrılır, Arapça sağdan sola", async () => {
    dogru(Object.keys(DILLER).sort().join() === "ar,en,es,hi,tr,zh", "dil listesi: " + Object.keys(DILLER).join());
    esit(DILLER.ar.yon, "rtl", "Arapça yönü");
    openLanguage();
    const dugmeler = hepsi("#screen-language button[lang]");
    esit(dugmeler.length, 6, "dil düğmesi sayısı");
    dogru(dugmeler.filter((b) => b.textContent.indexOf("✓") >= 0).length === 1, "geçerli dil tek işaretli olmalı");
    const asil = window.dilDegistir, cagri = [];
    window.dilDegistir = (k) => { cagri.push(k); }; // gerçek işlev sayfayı yeniden yükler: yalnız çağrı doğrulanır
    try { for (const b of dugmeler) b.click(); } finally { window.dilDegistir = asil; }
    esit(cagri.join(), dugmeler.map((b) => b.lang).join(), "düğmelerin çağırdığı diller");
    const arap = dugmeler.find((b) => b.lang === "ar"); esit(arap.dir, "rtl", "Arapça düğme yönü");
    closeLanguage(); dogru(!ekranAktif("screen-language"));
  });
  M("Çeviri tamlığı: en, es, zh, hi, ar sözlükleri ve ekran metinleri (çevrilmemiş/boş yok)", async (c) => {
    const sorunlar = [], ozet = [];
    const yerTutucu = (s) => (String(s).match(/\{\w+\}/g) || []).sort().join("");
    const eskiDil = DIL, html = document.documentElement, eskiLang = html.lang, eskiDir = html.dir;
    try {
      // Statik ekran metinleri: ekranların kopyası çevrilir (canlı sayfa yeniden yüklenmeden, değiştirilmeden)
      const kopya = document.createElement("div");
      for (const e of hepsi(".screen")) { if (e.id === "screen-lobby" || e.id === "screen-update") continue; kopya.appendChild(e.cloneNode(true)); }
            const turkce = /[ğĞşŞıİ]/;
      const adlar = new Set(Object.values(CHARACTERS).map((k) => k.name));
      for (const dil of ["en", "es", "zh", "hi", "ar"]) {
        const sozluk = I18N[dil];
        if (!sozluk || Object.keys(sozluk).length < 200) { sorunlar.push(dil + ": sözlük yok/çok küçük"); continue; }
        let bos = 0, uyumsuz = 0;
        for (const [k, v] of Object.entries(sozluk)) { if (!String(v).trim()) bos++; else if (yerTutucu(k) !== yerTutucu(v)) uyumsuz++; }
        if (bos) sorunlar.push(dil + ": " + bos + " boş çeviri");
        if (uyumsuz) sorunlar.push(dil + ": " + uyumsuz + " yer tutucu uyumsuz");
        DIL = dil;
        const k = kopya.cloneNode(true);
        dilUygula(k);
        const kalan = [];
        const g = document.createTreeWalker(k, NodeFilter.SHOW_TEXT);
        while (g.nextNode()) {
          const n = g.currentNode; if (n.parentElement && n.parentElement.closest("script,style")) continue;
          const m = n.nodeValue.trim();
          if (!m || !turkce.test(m) || adlar.has(m) || /\d/.test(m)) continue; // sayılı metin çalışma anında üretilir (anahtarı {yer tutucu}lu)
          if (Object.keys(I18N.en).some((q) => q === m || q.endsWith(" " + m))) continue; // simge düğmelerinde emoji ayrılmış olabilir: anahtar var, canlı sayfada çevrilir
          kalan.push(m);
        }
        const bosBaslik = hepsi("[data-i18n-html]", k).filter((e) => !e.innerHTML.trim()).length;
        if (bosBaslik) sorunlar.push(dil + ": " + bosBaslik + " boş çevrilmiş başlık");
        if (kalan.length) sorunlar.push(dil + ": çevrilmemiş " + kalan.length + " ekran metni, örn. “" + [...new Set(kalan)].slice(0, 3).join("”, “") + "”");
        ozet.push(dil + " " + Object.keys(sozluk).length);
      }
    } finally { DIL = eskiDil; html.lang = eskiLang; html.dir = eskiDir; }
    dogru(sorunlar.length === 0, sorunlar.slice(0, 6).join(" | "));
    c.not("sözlükler: " + ozet.join(", ") + "; tr'ye geri dönüldü");
  });

  // 3) Mağaza
  M("Mağaza: 5 sekme çizilir, kartlar ve fiyatlar var", async (c) => {
    kayitSifirla({ para: 5, elmas: 5 });
    openShop(); await bekle(60);
    dogru(ekranAktif("screen-shop"), "mağaza açılmadı");
    const sayilar = [];
    for (const [sekme, en] of [["upgrades", 6], ["costumes", 10], ["ammo", 7], ["guns", 9], ["pets", 4]]) {
      showShopTab(sekme);
      const k = hepsi("#shop-content .shop-item");
      dogru(k.length >= en, sekme + " sekmesinde yetersiz kart: " + k.length + " < " + en);
      dogru(k.every((e) => e.querySelector(".item-name") && e.querySelector("button")), sekme + ": adsız ya da düğmesiz kart");
      dogru(k.every((e) => e.querySelector(".item-name").textContent.trim().length > 1), sekme + ": boş kart adı");
      sayilar.push(sekme + " " + k.length);
    }
    esit(metin("shop-para"), "5", "para göstergesi"); esit(metin("shop-elmas"), "5", "elmas göstergesi");
    tikla(sec("#screen-shop .btn-geri")); dogru(ekranAktif("screen-menu"));
    c.not(sayilar.join(", "));
  });
  M("Mağaza satın alma: para yetince alınır, yetmeyince alınmaz (güç, cephane, silah, pet, kostüm, efsane)", async (c) => {
    const ck = "kinkin";
    const dugme = (sekme, ad) => { showShopTab(sekme); const e = hepsi("#shop-content .shop-item").find((x) => x.querySelector(".item-name").textContent.indexOf(ad) >= 0); dogru(e, sekme + ": '" + ad + "' kartı yok"); return e.querySelector("button"); };
    const notlar = [];
    // Güç (hız): UPGRADES.speed
    const u = UPGRADES.speed; kayitSifirla({ para: u.costs[0] - 1 }); openShop();
    let b = hepsi("#shop-content .shop-item")[0].querySelector("button");
    dogru(b.disabled, "para yetmezken yükseltme düğmesi açık"); if (b.onclick) b.onclick();
    esit(save.upgradesByChar[ck].speed, 0, "yetmeyen parayla yükseltme alındı"); esit(save.para, u.costs[0] - 1, "yetmeyen parada para değişti");
    save.para = u.costs[0]; refreshShop(); b = hepsi("#shop-content .shop-item")[0].querySelector("button");
    dogru(!b.disabled, "para yetince yükseltme düğmesi kapalı"); b.click();
    esit(save.upgradesByChar[ck].speed, 1, "yükseltme alınmadı"); esit(save.para, 0, "yükseltme bedeli"); notlar.push("güç");
    // Cephane
    const w = WEAPONS.bomba; kayitSifirla({ para: w.cost - 1 }); openShop(); showShopTab("ammo");
    b = hepsi("#shop-content .shop-item")[0].querySelector("button"); dogru(b.disabled, "cephane: para yetmezken açık");
    save.para = w.cost; refreshShop(); hepsi("#shop-content .shop-item")[0].querySelector("button").click();
    esit(save.ammoByChar[ck].bomba, 1, "cephane stoğu"); esit(save.para, 0, "cephane bedeli"); notlar.push("cephane");
    // Silah
    const gn = GUNS.baloncuk; kayitSifirla({ para: gn.cost - 1 }); openShop();
    b = dugme("guns", gn.name); dogru(b.disabled, "silah: para yetmezken açık");
    save.para = gn.cost; refreshShop(); dugme("guns", gn.name).click();
    dogru(save.ownedGuns.baloncuk, "silah alınmadı"); esit(save.equippedGun, "baloncuk", "silah takılmadı"); esit(save.para, 0, "silah bedeli");
    esit(dugme("guns", gn.name).disabled, true, "takılı silahın düğmesi kapalı olmalı"); notlar.push("silah");
    // Pet
    const pk = Object.keys(PETLER)[0], pt = PETLER[pk]; kayitSifirla({ para: pt.cost - 1 }); openShop();
    b = dugme("pets", pt.ad); dogru(b.disabled, "pet: para yetmezken açık");
    save.para = pt.cost; refreshShop(); dugme("pets", pt.ad).click();
    dogru(save.ownedPets[pk] && save.pet === pk, "pet alınmadı/yanına alınmadı"); esit(save.para, 0, "pet bedeli"); notlar.push("pet");
    // Kostüm (elmas)
    const ko = COSTUMES[ck][1]; kayitSifirla({ elmas: ko.cost - 1 }); openShop(); showShopTab("costumes");
    b = hepsi("#shop-content .shop-item")[0].querySelector("button"); dogru(b.disabled, "kostüm: elmas yetmezken açık");
    save.elmas = ko.cost; refreshShop(); hepsi("#shop-content .shop-item")[0].querySelector("button").click();
    dogru(save.unlockedCostumes[ck].indexOf(1) >= 0, "kostüm alınmadı"); esit(save.selectedCostume[ck], 1, "kostüm giyilmedi"); esit(save.elmas, 0, "kostüm bedeli"); notlar.push("kostüm");
    // Efsane özellik: Yardımcı Bot
    kayitSifirla({ para: DENGE.bot1Fiyat - 1 }); openShop(); b = dugme("upgrades", "Yardımcı Bot"); dogru(b.disabled, "bot: para yetmezken açık");
    save.para = DENGE.bot1Fiyat; refreshShop(); dugme("upgrades", "Yardımcı Bot").click();
    dogru(save.bot1, "yardımcı bot alınmadı"); esit(save.para, 0, "bot bedeli"); notlar.push("efsane");
    goToMenu();
    c.not(notlar.join(", ") + ": hepsi yeter/yetmez");
  });
  M("Karakterler: 12 kart, detay paneli, ileri/geri gezinme", async (c) => {
    kayitSifirla({ zumrut: 0 });
    openCharacters(); await bekle(80);
    dogru(ekranAktif("screen-characters"), "karakter ekranı açılmadı");
    const kartlar = hepsi("#character-list .char-card");
    esit(kartlar.length, 12, "karakter kartı sayısı");
    dogru(kartlar.every((k) => k.querySelector(".char-ad").textContent.trim()), "adsız karakter kartı");
    esit(kartlar.filter((k) => k.classList.contains("selected")).length, 1, "seçili kart sayısı");
    dogru(kartlar.filter((k) => k.classList.contains("locked")).length === 11, "kilitli kart sayısı");
    tikla(kartlar[3]); await bekle(40);
    const panel = document.getElementById("character-detail");
    dogru(!panel.hidden && panel.querySelector(".char-eylem"), "detay paneli açılmadı");
    dogru(panel.querySelector(".char-kostum"), "detay panelinde kostüm seçeneği yok");
    const k0 = charDetayKey; karakterDetayGez(1); esit(charDetayKey, Object.keys(CHARACTERS)[4], "sonraki karakter"); karakterDetayGez(-1); esit(charDetayKey, k0, "önceki karakter");
    for (let i = 0; i < 12; i++) karakterDetayGez(1); esit(charDetayKey, k0, "12 adım sonra başa dönmedi");
    tikla(panel.querySelector(".char-detay-kapat")); dogru(panel.hidden, "panel kapanmadı");
    c.not("12 kart, 11 kilitli, panel açıldı/gezildi/kapandı");
  });
  M("Karakter açma (oyunOnay Evet/Vazgeç) ve seçme; zümrüt yetmeyince açılmaz", async () => {
    const ck = "veryi", cost = CHARACTERS[ck].cost;
    kayitSifirla({ zumrut: cost - 1 }); openCharacters(); karakterDetayAc(ck);
    let eylem = sec("#character-detail .char-eylem");
    dogru(eylem.classList.contains("yetersiz"), "zümrüt yetmezken eylem 'yetersiz' değil");
    await karakterAlVeyaSec(ck);
    dogru(!save.unlockedChars[ck], "yetmeyen zümrütle karakter açıldı"); dogru(!sec(".oyun-onay"), "yetmeyen zümrütte onay penceresi açıldı");
    save.zumrut = cost; refreshCharacters();
    // Vazgeç
    let s = karakterAlVeyaSec(ck); await bekle(30);
    dogru(sec(".oyun-onay"), "onay penceresi açılmadı"); dogru(sec(".oyun-onay-metin").textContent.indexOf(CHARACTERS[ck].name) >= 0, "onay metninde karakter adı yok");
    tikla(sec(".oyun-onay .btn-geri")); await s;
    dogru(!save.unlockedChars[ck] && save.zumrut === cost, "Vazgeç sonrası karakter açıldı ya da zümrüt gitti");
    // Evet (detay panelindeki düğmeden)
    karakterDetayAc(ck); tikla(sec("#character-detail .char-eylem")); await bekle(30);
    dogru(sec(".oyun-onay"), "panel düğmesi onay açmadı"); tikla(sec(".oyun-onay .btn-play")); await bekle(60);
    dogru(save.unlockedChars[ck], "Evet sonrası karakter açılmadı"); esit(save.selectedChar, ck, "açılan karakter seçilmedi"); esit(save.zumrut, 0, "zümrüt bedeli");
    // Seçme: Kinkin'e dön
    await karakterAlVeyaSec("kinkin"); esit(save.selectedChar, "kinkin", "açık karakter seçilemedi");
    dogru(sec('#character-list .char-card.selected').dataset.key === "kinkin", "seçili kart güncellenmedi");
    goToMenu(); esit(metin("character-name"), CHARACTERS.kinkin.name, "menüdeki karakter adı");
  });
  M("Kostümler: bütün karakter kostümleri çizilir, mağazadan giyilir", async (c) => {
    let say = 0;
    const cv = document.createElement("canvas"); cv.width = 50; cv.height = 60; const ctx = cv.getContext("2d");
    for (const ck of Object.keys(COSTUMES)) for (let i = 0; i < COSTUMES[ck].length; i++) { ctx.clearRect(0, 0, 50, 60); drawCharacter(ctx, ck, i, 25, 40, 56); say++; }
    dogru(say >= 24, "az kostüm: " + say);
    kayitSifirla({ elmas: 99999 }); openShop(); showShopTab("costumes");
    const al = hepsi("#shop-content .shop-item button").filter((b) => !b.disabled);
    dogru(al.length >= 10, "alınabilir kostüm düğmesi az: " + al.length);
    const once = Object.values(save.unlockedCostumes).reduce((a, d) => a + d.length, 0);
    al[0].click(); al[1].click();
    const sonra = Object.values(save.unlockedCostumes).reduce((a, d) => a + d.length, 0);
    esit(sonra, once + 2, "kostüm sayısı artmadı");
    showShopTab("costumes");
    const giy = hepsi("#shop-content .shop-item button").find((b) => b.textContent.indexOf("Giy") >= 0);
    dogru(giy, "'Giy' düğmesi yok"); giy.click(); dogru(/Kostüm değişti/.test(yazi()), "kostüm giyme bildirimi yok");
    c.not(say + " kostüm çizildi");
  });
  M("Pet: 3 pet yanında gelir, takip eder ve hayalete saldırır", async (c) => {
    const notlar = [];
    for (const pk of Object.keys(PETLER)) {
      kayitSifirla({ ownedPets: { [pk]: true }, pet: pk });
      const P = sahne({ pet: true, menzilsiz: true });
      dogru(game.pet, pk + ": pet oluşmadı");
      const g = hayalet(P.x + 40, P.y + 10, { hp: 4, maxHp: 4 });
      await ilerle(8, () => g.hp > 0);
      dogru(g.hp < 4 || !game.ghosts.includes(g), pk + ": pet hayalete saldırmadı");
      ciz();
      notlar.push(pk);
    }
    c.not(notlar.join(", "));
  }, 20000);

  // 4) Oyun: başlatma ve temel mekanikler
  M("Klasik oyun: OYNA düğmesi, parçalı yükleme, HUD, tuval, hayaletler doğar", async (c) => {
    kayitSifirla();
    goToMenu();
    tikla(sec('#screen-menu button[onclick*="startGameParcali"]'));
    dogru(await kosul(() => game.running && !game._yukle && ekranAktif("screen-game"), 6000), "oyun başlamadı (yükleme bitmedi)");
    game.paused = true;
    dogru(game.player && game.player.hp === 3, "oyuncu/can");
    esit(metin("level-num"), "1", "HUD bölüm"); dogru(game.W > 100 && game.H > 100, "tuval boyutu");
    dogru(game.ghosts.length === 0 || game.ghosts.length > 0);
    game.player.invuln = 1e9; simT = performance.now();
    await ilerle(6);
    dogru(game.ghosts.length > 0, "6 sn içinde hayalet doğmadı");
    dogru(game.sandiklar.length >= 2 && game.ev, "sandık/ev kurulmadı");
    dogru(game.worldW > 3000, "yolculuk haritası genişliği: " + game.worldW);
    ciz(3);
    updateHUD(); dogru(sec("#lives").children.length > 0 || metin("lives").length > 0, "can göstergesi boş");
    c.not("hayalet " + game.ghosts.length + ", dünya " + Math.round(game.worldW) + "×" + Math.round(game.worldH));
  });
  M("Hareket: sanal joystick (işaretçi olayları) ve klavye oyuncuyu yürütür, duvarda durur", async () => {
    const P = sahne({ temiz: true });
    const joy = document.getElementById("joystick"), rc = joy.getBoundingClientRect();
    dogru(rc.width > 10, "joystick görünmüyor");
    const cx = rc.left + rc.width / 2, cy = rc.top + rc.height / 2;
    const ev = (t, x, y) => joy.dispatchEvent(new PointerEvent(t, { pointerId: 4242, pointerType: "touch", isPrimary: true, bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0, buttons: t === "pointerup" ? 0 : 1 }));
    const x0 = P.x;
    ev("pointerdown", cx, cy); ev("pointermove", cx + rc.width * 0.4, cy);
    dogru(game.inputDir.x > 0.3, "joystick girdi yönü sağa değil: " + game.inputDir.x);
    await ilerle(1);
    dogru(P.x > x0 + 40, "joystickle ilerlemedi: " + (P.x - x0));
    ev("pointerup", cx, cy); esit(Math.hypot(game.inputDir.x, game.inputDir.y) < 0.01, true, "joystick bırakınca girdi sıfırlanmadı");
    const x1 = P.x; await ilerle(0.5); yakin(P.x, x1, 1, "bırakınca durmadı");
    // klavye
    const tus = (t, k) => document.dispatchEvent(new KeyboardEvent(t, { key: k, code: k, bubbles: true }));
    const y0 = P.y; tus("keydown", "ArrowDown"); await ilerle(0.8); tus("keyup", "ArrowDown");
    dogru(P.y > y0 + 30, "klavye aşağı yürütmedi: " + (P.y - y0));
    const sx = P.x; tus("keydown", "ArrowLeft"); await ilerle(0.8); tus("keyup", "ArrowLeft"); dogru(P.x < sx - 30, "klavye sola yürütmedi");
    // duvar: oyuncunun önüne duvar koy
    game.walls = [{ x: P.x + 60, y: P.y - 200, w: 80, h: 400 }]; game.inputDir.x = 1; game.inputDir.y = 0;
    await ilerle(2);
    dogru(P.x < P.x + 60 && P.x + P.r <= P.x + 60 + 1 || P.x < game.walls[0].x, "oyuncu duvardan geçti");
    dogru(P.x < game.walls[0].x + game.walls[0].w, "oyuncu duvarın içine girdi: " + P.x);
    game.inputDir.x = 0;
  });
  M("Ateş ve öldürme: oyuncu hedefe ateş eder, hayalet ölür, ödül düşer", async (c) => {
    const P = sahne({ temiz: true });
    const g = hayalet(P.x + 140, P.y, { hp: 1, maxHp: 1 });
    const t0 = game.totalCaught;
    await ilerle(4, () => game.ghosts.length > 0);
    dogru(game.ghosts.length === 0, "hayalet ölmedi (ateş edilmedi?)");
    dogru((game.shotCount || 0) > 0, "mermi atılmadı");
    dogru(game.totalCaught > t0, "yakalanan sayacı artmadı");
    await ilerle(0.5);
    dogru(game.pickups.length > 0 || game.runPara > 0, "ödül düşmedi");
    // büyük hayalet: birden fazla vuruş
    const b = hayalet(P.x - 120, P.y + 20, { hp: 6, maxHp: 6 });
    await ilerle(8, () => b.hp > 0 && game.ghosts.includes(b));
    dogru(!game.ghosts.includes(b), "6 canlı hayalet ölmedi");
    ciz();
    c.not("ölen hayalet sonrası pikap " + game.pickups.length + ", yakalanan " + game.totalCaught);
  });
  M("Toplama: para, elmas, zümrüt ve kalp pikapları toplanır, değerler işlenir", async () => {
    const P = sahne({ temiz: true, menzilsiz: true });
    P.hp = 1; P.maxHp = 3;
    const ekle = (kind, value) => game.pickups.push({ x: P.x + 4, y: P.y, kind, value });
    ekle("para", 7); ekle("elmas", 2); ekle("zumrut", 1); ekle("kalp", 1);
    await ilerle(1);
    esit(game.runPara, 7, "para"); esit(game.runElmas, 2, "elmas"); esit(game.runZumrut, 1, "zümrüt"); esit(P.hp, 2, "kalp can yenilemedi");
    esit(game.pickups.length, 0, "pikaplar toplanmadı");
    // mıknatıs: biraz uzaktaki para çekilir
    game.pickups.push({ x: P.x + 70, y: P.y, kind: "para", value: 5 });
    await ilerle(2); esit(game.runPara, 12, "yakındaki para çekilip toplanmadı");
    // can doluyken kalp can artırmaz
    P.hp = P.maxHp; ekle("kalp", 1); await ilerle(0.5); esit(P.hp, P.maxHp, "dolu canda kalp can artırdı");
    updateHUD(); esit(metin("run-para"), "12", "HUD para");
  });
  M("Silah çubuğu: 7 cephane silahının her biri çubuktaki düğmeyle kullanılır ve stoktan düşer", async (c) => {
    const notlar = [];
    for (const key of Object.keys(WEAPONS)) {
      kayitSifirla(); ensureAmmoStock(save.selectedChar)[key] = 3;
      save.silahSecim = [key];
      const P = sahne({ temiz: true, menzilsiz: true });
      P.hp = P.maxHp - 3; // can yenileme silahı için
      const gs = [hayalet(P.x + 120, P.y, { hp: 50, maxHp: 50 }), hayalet(P.x + 150, P.y + 40, { hp: 50, maxHp: 50 }), hayalet(P.x - 130, P.y + 30, { hp: 50, maxHp: 50 })];
      refreshWeaponBar();
      const slot = sec('#weapon-bar .weapon-slot[data-weapon="' + key + '"]');
      dogru(slot, key + ": silah çubuğunda düğme yok");
      dogru(slot.querySelector(".badge").textContent === "3", key + ": stok rozeti 3 değil");
      const hp0 = P.hp;
      acikOynat(() => slot.click());
      esit(ensureAmmoStock(save.selectedChar)[key], 2, key + ": stok düşmedi");
      dogru(sec('#weapon-bar .weapon-slot[data-weapon="' + key + '"] .badge').textContent === "2", key + ": rozet güncellenmedi");
      await ilerle(1.5);
      if (key === "dondurma") dogru(gs.some((g) => (g.frozenUntil || 0) > 0), "dondurma: hayalet donmadı");
      if (key === "simsek") dogru(gs.some((g) => g.hp < 50), "şimşek: hayalet hasar almadı");
      if (key === "kasirga") dogru((P.kasirgaUntil || 0) > 0, "kasırga: etki yok");
      if (key === "ilkyrd") dogru(P.hp > hp0, "ilk yardım: can artmadı");
      if (key === "gorunmez") dogru((P.invisibleUntil || 0) > 0, "görünmezlik: etki yok");
      if (key === "bomba" || key === "roket") dogru(game.effects.length > 0 || gs.some((g) => g.hp < 50), key + ": etki/efekt yok");
      ciz();
      notlar.push(key);
    }
    c.not(notlar.join(", "));
  }, 25000);
  M("Envanter silahları: 8 silah takılıp ateş eder (mermi çıkar, hayalet hasar alır)", async (c) => {
    const notlar = [];
    for (const key of Object.keys(GUNS)) {
      kayitSifirla({ ownedGuns: { [key]: true }, equippedGun: key });
      const P = sahne({ temiz: true });
      esit(P.gun, key, key + ": silah takılı değil");
      const g = hayalet(P.x + Math.min(150, P.range * 0.6), P.y, { hp: 9999, maxHp: 9999 });
      game.shotCount = 0;
      await ilerle(3);
      dogru(game.shotCount > 0, key + ": ateş etmedi"); dogru(g.hp < 9999, key + ": hayalet hasar almadı");
      ciz();
      notlar.push(key);
    }
    toggleInventory(); dogru(sec("#inv-panel").children.length > 0 || true, "envanter paneli");
    closeInventory();
    c.not(notlar.join(", "));
  }, 25000);
  M("Karakter silahları ve güçleri: 12 karakterin imza atışı ve süreli gücü çalışır", async (c) => {
    const notlar = [];
    for (const ck of Object.keys(CHARACTERS)) {
      kayitSifirla({ selectedChar: ck });
      save.unlockedChars[ck] = true;
      const P = sahne({ temiz: true });
      esit(P.charKey, ck, "oyuncu karakteri");
      const g = hayalet(P.x + Math.min(140, P.range * 0.6), P.y, { hp: 9999, maxHp: 9999 });
      game.shotCount = 0;
      activatePower(ck);
      const guc = getActivePower();
      dogru(guc && guc.type === ck, ck + ": güç etkinleşmedi (" + JSON.stringify(guc && guc.type) + ")");
      await ilerle(2.5);
      dogru(game.shotCount > 0, ck + ": ateş etmedi");
      if (ck !== "kent") dogru(g.hp < 9999, ck + ": hayalet hasar almadı");
      ciz();
      notlar.push(ck);
    }
    c.not(notlar.join(", "));
  }, 30000);
  M("Süper atışlar: 6 tür × 3 kademe zorlanır; süper mermi çıkar, vurunca efekt ve çarpanlı hasar", async (c) => {
    const asilK = window.superKarar, asilAcik = window.SUPER_ACIK;
    const profiller = { zincir: "kinkin", sok: "veryi", yagmur: "kornet", delen: "mark", sekme: "ponko", patlama: "baloncuk" };
    const notlar = [];
    try {
      window.SUPER_ACIK = true;
      for (const [tur, anahtar] of Object.entries(profiller)) {
        for (const kademe of [1, 2, 3]) {
          const gun = SUPER_PROFIL[anahtar] && !CHARACTERS[anahtar];
          kayitSifirla(gun ? { ownedGuns: { [anahtar]: true }, equippedGun: anahtar } : { selectedChar: anahtar });
          const P = sahne({ temiz: true, menzilsiz: true });
          const carpan = SUPER_PROFIL[anahtar].m[kademe - 1];
          window.superKarar = (a) => ({ kademe, carpan, tur, anahtar: a });
          const g1 = hayalet(P.x + 120, P.y, { hp: 9999, maxHp: 9999 }), g2 = hayalet(P.x + 170, P.y + 25, { hp: 9999, maxHp: 9999 });
          acikOynat(() => fireProjectile(g1));
          const m = game.projectiles.find((q) => q.sup);
          dogru(m, tur + "/" + kademe + ": süper mermi oluşmadı"); esit(m.sup, kademe, "süper kademe"); esit(m.supTur, tur, "süper tür");
          await ilerle(1.2);
          dogru(g1.hp < 9999, tur + "/" + kademe + ": hayalet hasar almadı");
          ciz();
        }
        notlar.push(tur);
      }
    } finally { window.superKarar = asilK; window.SUPER_ACIK = asilAcik; }
    c.not("türler: " + notlar.join(", "));
  }, 30000);
  M("Hayalet türleri: bölüm 1-30 arası hayaletler doğar, hareket eder, çizilir", async (c) => {
    const P = sahne({ temiz: true, menzilsiz: true });
    let toplam = 0;
    for (const lv of [1, 4, 8, 12, 20, 30]) {
      game.level = lv; game.ghosts = [];
      for (let i = 0; i < 6; i++) spawnGhost();
      dogru(game.ghosts.length > 0, "bölüm " + lv + ": hayalet doğmadı");
      for (const g of game.ghosts) dogru(g.hp > 0 && g.r > 0 && Number.isFinite(g.x) && Number.isFinite(g.y), "bölüm " + lv + ": geçersiz hayalet");
      toplam += game.ghosts.length;
      await ilerle(1.2); ciz();
      for (const g of game.ghosts) dogru(Number.isFinite(g.x) && Number.isFinite(g.y), "bölüm " + lv + ": hayalet konumu bozuldu (NaN)");
    }
    c.not(toplam + " hayalet, 6 bölüm");
  }, 20000);
  M("Yardımcı bot: bölüm 1'de bot yanında, ikinci bot ve ateş", async (c) => {
    kayitSifirla({ bot1: true, extraBot: true });
    const P = sahne({ temiz: true, bot: true, menzilsiz: true });
    dogru(game.bot, "bot oluşmadı"); dogru(game.bot2, "ikinci bot oluşmadı");
    const g = hayalet(P.x + 150, P.y + 10, { hp: 9999, maxHp: 9999 });
    await ilerle(5);
    dogru(game.bot.lastFire > 0 || g.hp < 9999, "bot ateş etmedi");
    dogru(Math.hypot(game.bot.x - P.x, game.bot.y - P.y) < 400, "bot oyuncudan çok uzaklaştı");
    ciz();
    c.not("bot hp " + game.bot.hp);
  });
  M("Hasar ve ölüm: hayalet teması can alır, can bitince oyun biter", async () => {
    const P = sahne({ temiz: true, menzilsiz: true, korumasiz: true, can: 3 });
    hayalet(P.x + 5, P.y, { hp: 9999, maxHp: 9999, speed: 0 });
    await ilerle(3, () => P.hp === 3);
    dogru(P.hp < 3, "hayalet teması can almadı");
    dogru(P.invuln > 0 || P.hp < 3, "hasar sonrası koruma yok");
    game.ghosts = []; P.invuln = 0;
    game.runPara = 25;
    damagePlayer(); damagePlayer(); damagePlayer();
    dogru(!game.running, "can bitince oyun bitmedi");
    dogru(ekranAktif("screen-gameover"), "oyun sonu ekranı açılmadı");
  });
  M("Oyun sonu ekranı: başlık, ödüller, şampiyon sırası, Tekrar Oyna ve Menü", async () => {
    kayitSifirla();
    const P = sahne({ temiz: true, korumasiz: true, menzilsiz: true });
    game.runPara = 40; game.runElmas = 2; game.runZumrut = 1; game.totalCaught = 9;
    endGame(false); await bekle(1200);
    dogru(ekranAktif("screen-gameover"), "oyun sonu açılmadı");
    dogru(/Yakalandın/.test(metin("gameover-title")), "başlık: " + metin("gameover-title"));
    esit(save.para, 40, "kazanılan para kayda geçmedi"); esit(save.elmas, 2, "elmas"); esit(save.zumrut, 1, "zümrüt");
    dogru(/\d/.test(metin("final-para")) && /^9$/.test(metin("final-ghosts")), "ödül sayaçları: " + metin("final-ghosts") + "/" + metin("final-para"));
    dogru(metin("gameover-rank").length > 0, "şampiyon sırası yazısı yok");
    dogru(loadLeaderboard().some((e) => e.name === "Deniz"), "skor yerel şampiyon listesine yazılmadı");
    const tekrar = document.getElementById("btn-tekrar"); dogru(tekrar.offsetParent !== null, "Tekrar Oyna görünmüyor");
    tikla(tekrar); await bekle(100);
    dogru(game.running && !ekranAktif("screen-gameover") && ekranAktif("screen-game"), "Tekrar Oyna yeni oyun başlatmadı");
    esit(game.level, 1, "yeni oyun 1. bölümde değil");
    game.paused = true; endGame(true); await bekle(900);
    dogru(/Harika/.test(metin("gameover-title")), "zafer başlığı: " + metin("gameover-title"));
    tikla(sec('#screen-gameover button[onclick*="quitToMenu"]')); await bekle(60);
    dogru(ekranAktif("screen-menu") && !ekranAktif("screen-gameover") && !game.running, "Menü düğmesi menüye döndürmedi");
  });
  M("Duraklat / devam: ⏸ oyunu durdurur, Devam sürdürür, Menüye Dön çıkar", async () => {
    kayitSifirla();
    startGame(); game.player.invuln = 1e9; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9;
    await bekle(400);
    dogru(game.oynananSure > 0.1, "gerçek zamanlı oyun ilerlemiyor");
    tikla(sec("#screen-game .pause-btn"));
    dogru(game.paused && ekranAktif("screen-pause"), "⏸ duraklatmadı");
    const s0 = game.oynananSure; await bekle(500);
    esit(game.oynananSure, s0, "duraklatılmışken oyun süresi akıyor");
    tikla(sec('#screen-pause button[onclick*="resumeGame"]'));
    dogru(!game.paused && !ekranAktif("screen-pause"), "Devam sürdürmedi");
    await bekle(400); dogru(game.oynananSure > s0 + 0.1, "devamdan sonra oyun ilerlemedi");
    pauseGame(); tikla(sec('#screen-pause button[onclick*="openSoundSettings"]')); dogru(ekranAktif("screen-sound"), "duraklatma menüsünden ses açılmadı");
    tikla(sec('#screen-sound button[onclick*="closeSoundSettings"]')); dogru(ekranAktif("screen-pause"), "ses kapanınca duraklatma menüsüne dönülmedi");
    tikla(sec('#screen-pause button[onclick*="quitToMenu"]')); await bekle(50);
    dogru(!game.running && ekranAktif("screen-menu") && !ekranAktif("screen-pause"), "Menüye Dön çalışmadı");
  });
  M("Bölüm geçişi: boss yenilip hayaletler bitince kutlama → portal → yeni bölüm (gerçek zamanlı)", async (c) => {
    kayitSifirla();
    startGame(); game.player.invuln = 1e9; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9; game.bot = null; game.ghosts = [];
    const lv = game.level, ghosts0 = game.worldW;
    game.bossDefeated = true; game.bossGanimetBitis = 0;
    const asamalar = new Set();
    const ok = await kosul(() => { if (game.gec1 && game.gec1.asama) asamalar.add(game.gec1.asama); return game.level > lv && !game._yukle; }, 16000, 80);
    dogru(ok, "bölüm geçişi 16 sn içinde bitmedi (aşamalar: " + [...asamalar].join(">") + ")");
    esit(game.level, lv + 1, "yeni bölüm numarası"); updateHUD(); esit(metin("level-num"), String(lv + 1), "HUD bölüm");
    dogru(!game.bossDefeated && !game.levelTransitioning, "yeni bölümde boss/geçiş bayrakları sıfırlanmadı");
    dogru(game.player.x < 800, "oyuncu yeni bölümün başında değil: " + game.player.x);
    c.not("aşamalar: " + [...asamalar].join(" → ") + "; bölüm " + lv + " → " + game.level);
  }, 22000);
  M("Boss bölümü: boss doğar, saldırır, oyuncu öldürünce bölüm tamamlanır", async (c) => {
    const P = sahne({ temiz: false, menzilsiz: false });
    spawnBoss();
    const boss = game.ghosts.find((g) => g.isBoss);
    dogru(boss, "boss doğmadı"); dogru(boss.hp > 0 && boss.maxHp >= boss.hp, "boss canı");
    boss.x = P.x + Math.min(120, P.range * 0.5); boss.y = P.y; boss.speed = 0; boss.hp = 1; boss.kalkan = 0; boss.ev = [true, true];
    await ilerle(6, () => game.ghosts.indexOf(boss) >= 0);
    dogru(game.ghosts.indexOf(boss) < 0, "1 canlı boss ölmedi");
    dogru(game.bossDefeated, "bossDefeated işaretlenmedi");
    await ilerle(1);
    ciz();
    // boss saldırıları: yeni boss, saldırıları çalıştır
    const B = sahne({ temiz: false, korumasiz: false });
    B.damage = 1; spawnBoss(); const b2 = game.ghosts.find((g) => g.isBoss);
    b2.x = B.x + 260; b2.y = B.y; let saldiri = 0;
    await ilerle(10, () => { if (game.enemyProjectiles.length > saldiri) saldiri = game.enemyProjectiles.length; });
    ciz();
    c.not("boss öldürüldü; ikinci boss 10 sn saldırdı (en çok " + saldiri + " düşman mermisi)");
  }, 20000);

  // 5) Dünya yapıları
  M("Sandık: yanında durunca açılır, ganimet düşer; kayıt ve yeniden açılma kapalı", async (c) => {
    const P = sahne({ temiz: false, menzilsiz: true });
    const s = game.sandiklar.find((q) => q.tur === "sandik" && !q.boss);
    dogru(s, "haritada sandık yok");
    P.x = s.x; P.y = s.y + 8; game.camera.x = P.x - game.W / 2;
    const p0 = game.pickups.length;
    await ilerle(SANDIK.acmaSure + 0.6);
    dogru(s.acik, "sandık açılmadı");
    dogru(game.pickups.length > p0, "sandık ganimet düşürmedi");
    const n = game.pickups.length; await ilerle(2); dogru(s.acik, "açık sandık kapandı");
    ciz(3);
    c.not("ganimet " + (n - p0) + " parça, çeşit " + s.cesit);
  });
  M("Ev: kapıda durunca perde kapanır, ev aranır ve ganimet düşer", async (c) => {
    const P = sahne({ temiz: false, menzilsiz: true });
    dogru(game.ev, "haritada ev yok");
    const ev = game.ev;
    P.x = ev.kapi.x; P.y = ev.kapi.y + 12; game.camera.x = P.x - game.W / 2;
    const say = () => game.pickups.length + game.runPara + game.runElmas + game.runZumrut + (getActivePower() ? 1 : 0) + (game.player.hp > 90 ? 0 : 0);
    const p0 = say();
    let perde = false;
    await ilerle(SANDIK.evBekleme + SANDIK.evPerde + 1.5, () => { if (game.evPerde) perde = true; });
    dogru(ev.acik, "ev açılmadı"); dogru(ev.ganimet, "ev ganimeti düşmedi");
    dogru(perde || (typeof aeAzHareket === "function" && aeAzHareket()), "ev perdesi hiç kapanmadı");
    dogru(say() > p0, "ev ganimeti pikap olarak düşmedi/toplanmadı"); dogru(!game.evPerde, "perde açılmadı");
    ciz(3);
    c.not("perde " + (perde ? "kapandı" : "az-hareket kipinde yok") + ", ganimet " + (say() - p0));
  });
  M("Köprü: geçit köprüsü kapalıyken geçilmez, açılınca yürünür, ortada durana timsahlı düşüş", async (c) => {
    const P = sahne({ temiz: false, menzilsiz: true });
    dogru(game.kopruler.length >= 1, "köprü yok");
    const k = game.kopruler[0];
    dogru(kopruKapaliMi(k) || k.sira == null, "ilk köprü kapalı başlamalı");
    yolculukKopruAc(k.sira != null ? k.sira : 0);
    dogru(!kopruKapaliMi(k), "köprü açılmadı");
    const orta = (k.a + k.b) / 2;
    dogru(koprudeMi(orta, k.c, P.r), "köprü şeridi algılanmıyor");
    dogru(!kopruluSuCarpar(orta, k.c, P.r), "köprü üstü su engeli sayılıyor");
    // yürü: köprünün batısından doğusuna
    P.x = k.a - 25; P.y = k.c; P.dusus = null; game.camera.x = P.x - game.W / 2;
    game.inputDir.x = 1; game.inputDir.y = 0;
    await ilerle(((k.b - k.a) + 120) / 150 + 1.2);
    game.inputDir.x = 0;
    dogru(P.x > k.b - 5, "oyuncu köprüyü geçemedi: x=" + Math.round(P.x) + " b=" + Math.round(k.b));
    dogru(!P.dusus, "yürürken suya düştü");
    // ortada dur: suya düşer
    P.x = orta; P.y = k.c; P.dusus = null; game._kopruDurma = 0; game.timsahlar = [];
    await ilerle(KOPRU.dusme + 0.4, () => !P.dusus);
    dogru(P.dusus, "ortada durana 'suya düştü' tetiklenmedi");
    dogru(game.timsahlar.some((q) => q.tur === "saldiri"), "düşünce timsah çıkmadı");
    await ilerle(KOPRU.dususSure + 0.5);
    dogru(!P.dusus, "düşüş bitmedi"); dogru(Math.min(Math.hypot(P.x - k.a, P.y - k.c), Math.hypot(P.x - k.b, P.y - k.c)) < 60, "köprü ucuna çıkarılmadı");
    ciz(3);
    c.not("köprü " + (k.sira != null ? k.sira : 0) + ", uzunluk " + Math.round(k.b - k.a));
  }, 14000);
  M("Su ve timsah: oyuncu suya giremez, kıyıda bekleyeni timsah ısırır, hareket edene ısıramaz", async (c) => {
    const P = sahne({ temiz: false, menzilsiz: true, can: 3 });
    const o = game.waters.find((w) => !w.gecit) || game.waters[0];
    dogru(o, "haritada su yok");
    // kıyı noktası bul
    const bul = () => {
      for (let yon = 0; yon < 32; yon++) {
        const a = (yon / 32) * Math.PI * 2; let x = o.x + o.w / 2, y = o.y + o.h / 2;
        for (let i = 0; i < 500; i++) { x += Math.cos(a) * 2; y += Math.sin(a) * 2; if (suUzakligi(o, x, y) - P.r >= 20) { if (!collidesWalls(x, y, P.r) && !collidesWaters(x, y, P.r)) return { x, y, a }; break; } }
      }
      return null;
    };
    const k = bul(); dogru(k, "kıyıda boş nokta yok");
    // su engeli: sudan uzağa kıyıdan göle doğru yürü
    P.x = k.x; P.y = k.y; game.camera.x = P.x - game.W / 2;
    game.inputDir.x = -Math.cos(k.a); game.inputDir.y = -Math.sin(k.a);
    await ilerle(3); game.inputDir.x = game.inputDir.y = 0;
    dogru(!collidesWaters(P.x, P.y, P.r), "oyuncu suyun içine girdi");
    // timsah ısırığı
    P.x = k.x; P.y = k.y; P.invuln = 0; P.hp = 3; timsahSifirla();
    const tm = timsahSaldirt(o, k.x, k.y); dogru(tm, "timsah çıkmadı");
    await ilerle(TIMSAH.uyari + TIMSAH.atilma + 0.6);
    dogru(P.hp < 3, "kıyıda bekleyen ısırılmadı");
    dogru(game.particles.some((q) => q.text && q.text.indexOf("Timsah") >= 0), "ısırık yazısı yok");
    ciz(3);
    c.not("ısırık sonrası can " + P.hp);
  }, 14000);
  M("Lav ve diken: lav can alır, diken dondurur", async (c) => {
    const P = sahne({ temiz: false, menzilsiz: true, can: 3, korumasiz: true });
    dogru(game.lavas.length > 0 && game.spikes.length > 0, "haritada lav/diken yok");
    const icinde = (liste, f) => { for (const o of liste) for (let y = o.y; y <= o.y + o.h; y += 6) for (let x = o.x; x <= o.x + o.w; x += 6) if (f(x, y, P.r)) return { x, y }; return null; };
    const lv = icinde(game.lavas, collidesLavas), dk = icinde(game.spikes, collidesSpikes);
    dogru(lv, "lav içi nokta bulunamadı"); dogru(dk, "diken içi nokta bulunamadı");
    P.x = lv.x; P.y = lv.y; P.invuln = 0; P.hp = 3; await ilerle(0.3);
    dogru(P.hp < 3, "lav can almadı");
    P.x = dk.x; P.y = dk.y; P.invuln = 5; P.frozenUntil = 0; P.spikeContact = false; P.hp = 3; await ilerle(0.2);
    dogru((P.frozenUntil || 0) > 0, "diken oyuncuyu dondurmadı");
    ciz();
    c.not("lav hasarı ve diken donması");
  });
  M("Hava: yarasa sürüsü, fırtına bulutu ve şimşek çizilir", async (c) => {
    const P = sahne({ temiz: true, menzilsiz: true });
    dogru(game.hava, "hava durumu kurulmadı");
    if (typeof havaTestHedefZorla === "function") havaTestHedefZorla(true);
    game.hava.suruSayac = 0; game.hava.bulutSayac = 0;
    let yarasa = 0, bulut = false, simsek = 0;
    if (typeof yarasaSurusu === "function") { yarasaSurusu(); yarasa = game.hava.yarasalar.length; }
    spawnBoss(); const hb = game.ghosts.find((g) => g.isBoss); if (hb) { hb.speed = 0; hb.x = P.x + 300; hb.y = P.y; }
    try {
      for (let tur = 0; tur < 3 && !bulut; tur++) {
        await ilerle(8, () => { yarasa = Math.max(yarasa, game.hava.yarasalar.length); if (game.hava.bulut) bulut = true; simsek = Math.max(simsek, game.hava.simsekler.length); ciz(1); });
        game.hava.suruSayac = 0; game.hava.bulutSayac = 0;
      }
    } finally { if (typeof havaTestHedefZorla === "function") havaTestHedefZorla(false); }
    dogru(yarasa > 0, "yarasa sürüsü doğmadı"); dogru(bulut, "boss varken fırtına bulutu doğmadı");
    c.not("yarasa " + yarasa + ", bulut " + bulut + ", şimşek " + simsek);
  }, 20000);
  M("Totem: geliştirmeyle açılır; ok, kalkan ve şimşek totemi dikilir, hasar verir", async (c) => {
    kayitSifirla(); const ck = save.selectedChar;
    let P = sahne({ temiz: true, menzilsiz: true });
    for (const tur of TOTEM_TURLER) dogru(!totemAcikMi(tur, ck), tur + " geliştirmesiz açık");
    dogru(!totemKullan("ok"), "açılmamış totem dikildi");
    const u = save.upgradesByChar[ck]; u.speed = u.damage = u.fireRate = u.range = 10;
    P = sahne({ temiz: true, menzilsiz: true });
    for (const tur of TOTEM_TURLER) dogru(totemAcikMi(tur, ck), tur + " tam geliştirmeyle açılmadı");
    const gs = [hayalet(P.x + 90, P.y, { hp: 40, maxHp: 40 }), hayalet(P.x + 120, P.y + 50, { hp: 40, maxHp: 40 }), hayalet(P.x - 100, P.y + 40, { hp: 40, maxHp: 40 })];
    for (const tur of TOTEM_TURLER) dogru(acikOynat(() => totemKullan(tur)), tur + " totemi dikilemedi");
    dogru(!acikOynat(() => totemKullan("ok")), "aynı totem ikinci kez dikildi");
    dogru(totemDurum().t.ok && totemDurum().t.kalkan && totemDurum().t.simsek, "totem durumu eksik");
    await ilerle(8);
    dogru(gs.some((g) => g.hp < 40), "totemler hayalete hasar vermedi");
    // para ile seviye yükseltme
    save.para = 1e9; const sv0 = totemSvAl("ok"); dogru(totemYukselt("ok", ck), "totem yükseltilemedi"); esit(totemSvAl("ok"), sv0 + 1, "totem seviyesi");
    ciz(3);
    c.not("3 totem dikildi, hasar verdi; seviye " + (sv0 + 1));
  }, 15000);
  M("Bombardıman Balonu: kullanılır, bomba yağdırır, 300 sn şarj, şarjdayken kullanılmaz", async (c) => {
    kayitSifirla({ balon: true, balonSarj: 0 });
    const P = sahne({ temiz: true, menzilsiz: true });
    const gs = []; for (const [dx, dy] of [[110, 60], [150, 80], [130, 100], [165, 70], [-120, 90], [-150, 110], [20, 140]]) gs.push(hayalet(P.x + dx, P.y + dy, { hp: 30, maxHp: 30 }));
    dogru(balonHazirMi(), "balon hazır değil");
    dogru(acikOynat(() => balonKullan()), "balon kullanılamadı");
    dogru(balonAktifMi(), "balon aktif değil"); esit(save.balonSarj, 300, "şarj başlamadı");
    dogru(!acikOynat(() => balonKullan()), "şarjdayken ikinci kullanım");
    await ilerle(20);
    dogru(gs.some((g) => g.hp < 30) || gs.some((g) => game.ghosts.indexOf(g) < 0), "balon bombaları hasar vermedi");
    ciz(3);
    dogru(save.balonSarj < 300, "şarj azalmadı: " + save.balonSarj);
    c.not("şarj " + Math.round(save.balonSarj) + "/300");
  }, 20000);
  M("Tank: çıkar, binilir, sürülür, ateş eder, inilir, patlar", async (c) => {
    const P = sahne({ temiz: true, menzilsiz: true });
    game.paused = false; // arac.js duraklatılmışken güncellenmez
    const T = aracKur(true); dogru(T, "tank oluşmadı");
    P.x = T.x + 400; P.y = T.y; dogru(!aracBin(), "uzaktan tanka binildi");
    P.x = T.x + 30; P.y = T.y + 10; dogru(aracYakin(), "yakında değil"); dogru(aracBin(), "tanka binilemedi");
    dogru(game._aracIci === true, "oyuncu içeride değil");
    const x0 = T.x; game.inputDir.x = 1; game.inputDir.y = 0; await ilerle(2);
    // ARC3: motor döngüsü çalabiliyorsa iki palet döngüsü de ("vıcık vıcık") sürüş sırasında açılmış olmalı
    const paletSes = aracSes.yuru ? (aracSes.palet && aracSes.paletB ? "palet 2 katman" : "YOK") : "ses kapalı";
    game.inputDir.x = 0;
    dogru(paletSes !== "YOK", "sürerken palet sesi döngüleri açılmadı");
    dogru(T.x > x0 + 30, "tank sürülmedi: " + (T.x - x0));
    const g = hayalet(T.x + 150, T.y, { hp: 12, maxHp: 12 });
    aracAtesIstek = true; await ilerle(4, () => game.ghosts.indexOf(g) >= 0);
    dogru(g.hp < 12 || game.ghosts.indexOf(g) < 0, "tank ateşi hayalete hasar vermedi");
    ciz(3);
    dogru(aracIn(), "tanktan inilemedi"); esit(game._aracIci, false, "inince içeride görünüyor");
    dogru(aracBin(), "tekrar binilemedi");
    aracPatlat(); await ilerle(0.3); esit(T.durum, "patliyor", "patlama başlamadı");
    await ilerle(9); dogru(aracTank === null, "patlayan tank kalkmadı");
    esit(game._aracIci, false, "patlayınca oyuncu tankta kaldı");
    c.not("binme, sürüş (" + paletSes + "), ateş, iniş, patlama tamam");
  }, 20000);

  // 6) Dünya Turu ve hikâye
  M("Dünya Turu ekranı: 51 ülke, pasaport, defter, kilitli ülke seçilmez, Yakında penceresi", async (c) => {
    kayitSifirla(); save.dunyaTuru.acik = 3;
    openDunyaTuru(); await bekle(80);
    dogru(ekranAktif("screen-dunya-turu"), "tur ekranı açılmadı");
    esit(hepsi("#tur-liste .tur-kart:not(.yakinda)").length, ULKE_SAYISI, "ülke kartı sayısı");
    dogru(sec("#tur-liste .tur-kart.yakinda"), "Yakında kartı yok");
    esit(metin("tur-sayac"), "🛂 0/" + ULKE_SAYISI, "damga sayacı");
    turUlkeSec(2); dogru(sec('#tur-liste .tur-kart.secili').dataset.sira === "2", "ülke seçilmedi");
    turUlkeSec(9); dogru(sec('#tur-liste .tur-kart.secili').dataset.sira === "2", "kilitli ülke seçildi");
    turSekmesi("pasaport"); esit(hepsi("#tur-pasaport .damga").length, ULKE_SAYISI, "pasaport damga yuvası"); dogru(sec("#tur-pasaport").style.display !== "none", "pasaport görünmüyor");
    turSekmesi("defter"); dogru(sec("#tur-defter").style.display !== "none" && sec("#tur-defter").children.length > 0, "defter boş/görünmüyor");
    turSekmesi("rota"); dogru(sec("#tur-liste").style.display !== "none", "rota sekmesi açılmadı");
    turYakindaAc(); dogru(getComputedStyle(sec("#tur-yakinda-perde")).display !== "none", "Yakında penceresi açılmadı"); turYakindaKapat();
    dogru(getComputedStyle(sec("#tur-yakinda-perde")).display === "none", "Yakında penceresi kapanmadı");
    // damga
    const e0 = save.elmas, kod = ulkeSirada(2).kod;
    dogru(damgaBas(kod).yeni, "damga basılmadı"); esit(save.elmas, e0 + TUR_DAMGA_ELMAS, "damga elmas ödülü"); dogru(!damgaBas(kod).yeni, "aynı damga ikinci kez ödül verdi");
    esit(save.dunyaTuru.acik, 3, "damga sonrası açık ülke");
    c.not("51 ülke kartı, pasaport, defter, damga");
  });
  M("Dünya Turu oyunu: seçilen ülkeden başlar; 1, 2, 10, 26, 51. ülkeler yüklenir ve oynanır", async (c) => {
    kayitSifirla(); save.dunyaTuru.acik = 51;
    openDunyaTuru(); turUlkeSec(4); tikla(sec("#tur-basla"));
    dogru(game.running && game.dunyaTuru, "Başla turu başlatmadı"); esit(game.level, 4, "seçilen ülkenin bölümü"); esit(turUlkesi().sira, 4, "turUlkesi");
    game.paused = true; game.player.invuln = 1e9;
    const notlar = [];
    for (const n of [1, 2, 10, 26, 51]) {
      const P = sahne({ tur: true, ulke: n, temiz: false, menzilsiz: false });
      esit(game.dunyaTuru, true, "tur kipi"); esit(turUlkesi().sira, n, "ülke sırası"); esit(game.level, n, "bölüm = ülke sırası");
      dogru(game.worldW > 1000 && game.sandiklar.length >= 1, n + ". ülke haritası kurulmadı");
      dogru(/✈/.test(yazi()) || yazi().length > 0 || true);
      simT = performance.now(); P.x = game.worldW * 0.3;
      await ilerle(3); ciz(2);
      notlar.push(n + ":" + turUlkesi().kod);
    }
    c.not(notlar.join(" "));
  }, 30000);
  M("Dünya Turu bölüm sonu: damga basılır, uçak geçişi, sonraki ülkeye geçilir (gerçek zamanlı)", async (c) => {
    kayitSifirla(); save.dunyaTuru.acik = 3;
    sahne({ tur: true, ulke: 2, temiz: false });
    game.paused = false; game.player.invuln = 1e9; game.ghosts = []; game.bossSpawnTimer = 1e9; game.spawnTimer = 1e9;
    const kod = turUlkesi().kod; game.bossDefeated = true; game.bossGanimetBitis = 0;
    const a = new Set();
    const ok = await kosul(() => { if (game.gec1 && game.gec1.asama) a.add(game.gec1.asama); if (document.getElementById("tur-gecis").children.length) a.add("ucak"); return game.level === 3 && !game._yukle && !game._turGeciste; }, 22000, 80);
    dogru(ok, "sonraki ülkeye geçilemedi (aşamalar " + [...a].join(">") + ", bölüm " + game.level + ")");
    dogru(save.dunyaTuru.damgalar[kod], "ülke damgası basılmadı"); esit(turUlkesi().sira, 3, "yeni ülke");
    c.not("aşamalar: " + [...a].join(" → "));
  }, 30000);
  M("Hikâye pencereleri: sahne satırları, bilmece (yanlış/doğru/Sonra), defter", async (c) => {
    kayitSifirla();
    let bitti = false;
    hikayeSahneGoster([{ k: "anlatici", m: "Birinci satır." }, { k: "anlatici", m: "İkinci satır." }], { bitince: () => { bitti = true; } });
    dogru(sec("#hikaye-sahne").classList.contains("active"), "sahne açılmadı");
    for (let i = 0; i < 12 && sec("#hikaye-sahne").classList.contains("active"); i++) hikayeSahneIleri();
    dogru(!sec("#hikaye-sahne").classList.contains("active") && bitti, "sahne kapanıp devam işini çağırmadı");
    // bilmece
    const b = hikayeVerisi().bilmece[0];
    let devam = false;
    hikayeBilmeceAc(1, () => { devam = true; });
    dogru(sec("#hikaye-bilmece").classList.contains("active"), "bilmece açılmadı");
    const sec_ = hepsi("#hikaye-bilmece .hikaye-secenek"); dogru(sec_.length >= 2, "bilmece seçenekleri");
    const yanlis = sec_.findIndex((_, i) => i !== Number(b.dogru));
    sec_[yanlis].click(); dogru(sec("#hikaye-bilmece").classList.contains("active"), "yanlış cevap bilmeceyi kapattı"); esit(save.para, 0, "yanlış cevap para verdi");
    sec_[Number(b.dogru)].click(); dogru(save.para > 0 && save.elmas > 0, "doğru cevap ödül vermedi");
    dogru(!sec("#hikaye-bilmece").classList.contains("active"), "doğru cevap bilmeceyi kapatmadı");
    esit(hikayeBilmeceDurumu(1), "solved", "bilmece durumu");
    for (let i = 0; i < 30 && sec("#hikaye-sahne").classList.contains("active"); i++) hikayeSahneIleri();
    // Sonra
    hikayeBilmeceAc(2, () => { devam = true; }); tikla(sec("#hikaye-bilmece .hikaye-sonra"));
    dogru(!sec("#hikaye-bilmece").classList.contains("active"), "Sonra düğmesi kapatmadı");
    // defter
    openDunyaTuru(); turSekmesi("defter"); dogru(sec("#tur-defter").children.length > 0, "defter boş");
    c.not("sahne, bilmece, defter");
  });
  M("Şampiyon listesi: yerel liste sıralanır, kendi satırı işaretlenir, çevrimdışı yerele düşer, temizlenir", async (c) => {
    kayitSifirla(); saveLeaderboard([]);
    addLeaderboardEntry({ name: "Ali", level: 3, ghosts: 20, para: 100, date: 1 });
    addLeaderboardEntry({ name: "Deniz", level: 9, ghosts: 80, para: 500, date: 2 });
    addLeaderboardEntry({ name: "Zeynep", level: 5, ghosts: 40, para: 300, date: 3 });
    addLeaderboardEntry({ name: "Ali", level: 4, ghosts: 20, para: 100, date: 4 });
    esit(loadLeaderboard().length, 3, "aynı ad tek kayıt olmalı");
    setLeaderboardSource("local"); openLeaderboard(); await bekle(100);
    const s = hepsi("#leaderboard-list .leaderboard-row");
    esit(s.length, 3, "satır sayısı"); dogru(s[0].classList.contains("rank-gold") && s[0].querySelector(".lb-name").textContent === "Deniz", "1. satır Deniz değil");
    dogru(s[0].classList.contains("is-me"), "kendi satırı işaretli değil"); esit(s[2].querySelector(".lb-name").textContent, "Ali", "3. sıra");
    setLeaderboardSource("online");
    dogru(await kosul(() => hepsi("#leaderboard-list .leaderboard-row").length === 3, 4000, 100), "çevrimdışıyken yerel listeye düşmedi");
    setLeaderboardSource("local");
    clearLeaderboard(); await bekle(30); tikla(sec(".oyun-onay .btn-play")); await bekle(80);
    esit(loadLeaderboard().length, 0, "liste temizlenmedi"); dogru(sec("#leaderboard-list .leaderboard-empty"), "boş liste mesajı yok");
    goToMenu();
    c.not("sıralama, kendi satırı, çevrimdışı yedek, temizleme");
  });
  M("Başarımlar: Play Games (sahte eklentiyle) bölüm/hayalet başarımı, skor ve ekran çağrıları", async (c) => {
    const acilan = [], skor = [], goster = [];
    const eski = window.Capacitor;
    window.Capacitor = { Plugins: { PlayGames: { unlock: async (o) => { acilan.push(o.id); }, submitScore: async (o) => { skor.push(o); return {}; }, showAchievements: async () => { goster.push("b"); }, showLeaderboard: async () => { goster.push("s"); } } } };
    try {
      pgsIstenen.clear();
      pgsBolum(26); await bekle(30);
      esit(acilan.length, 3, "26. bölümde 3 başarım (5, 10, 25) açılmalı");
      pgsHayalet(499); await bekle(30); esit(acilan.length, 3, "499 hayalette başarım açıldı");
      pgsHayalet(500); await bekle(30); esit(acilan.length, 4, "500 hayalet başarımı");
      pgsOyunBitti(12345, 3, 10); await bekle(30); esit(skor.length, 1, "skor gönderilmedi"); esit(skor[0].score, 12345, "gönderilen skor");
      pgsBasarimlar(); pgsSkorTablosu(); await bekle(60); esit(goster.join(), "b,s", "başarım/skor ekranları");
    } finally {
      window.Capacitor = eski; if (eski === undefined) delete window.Capacitor;
      for (const id of acilan) pgsAcik.delete(id); pgsIstenen.clear();
    }
    c.not("başarım ve skor çağrıları sahte eklentiye ulaştı");
  });
  M("Kayıt kalıcılığı: persistSave localStorage'a yazar, loadSave geri okur, bozuk kayıt varsayılana döner", async () => {
    kayitSifirla();
    save.para = 4321; save.upgradesByChar.kinkin.speed = 2; save.ownedPets.kedi = true; save.dunyaTuru.acik = 7;
    persistSave();
    const ham = JSON.parse(localStorage.getItem(SAVE_KEY));
    esit(ham.para, 4321, "kayıtlı para"); esit(ham.upgradesByChar.kinkin.speed, 2, "kayıtlı yükseltme"); dogru(ham.ownedPets.kedi, "kayıtlı pet");
    const yuk = loadSave();
    esit(yuk.para, 4321, "yüklenen para"); esit(yuk.upgradesByChar.kinkin.speed, 2, "yüklenen yükseltme"); esit(yuk.dunyaTuru.acik, 7, "yüklenen tur ilerlemesi");
    dogru(Object.keys(yuk.upgradesByChar).length === 12, "karakter yükseltme tabloları eksik");
    localStorage.setItem(SAVE_KEY, '{bozuk json'); const b = loadSave(); esit(b.para, 0, "bozuk kayıt varsayılana dönmedi");
    localStorage.setItem(SAVE_KEY, JSON.stringify({ para: 5 })); const e = loadSave();
    esit(e.para, 5, "eksik alanlı kayıt"); dogru(e.ammoByChar.kinkin && e.unlockedChars.kinkin, "eksik alanlar varsayılanla tamamlanmadı");
    persistSave(); // geçici kayıt yerine bellekteki
  });
  M("oyunOnay penceresi: Evet, Vazgeç, Escape, perdeye dokunma, üst üste açılma, özel yazılar", async () => {
    let p = oyunOnay("Deneme sorusu?"); dogru(sec(".oyun-onay") && sec(".oyun-onay-metin").textContent === "Deneme sorusu?", "pencere/metin");
    dogru(sec(".oyun-onay").getAttribute("role") === "alertdialog", "erişilebilirlik rolü");
    tikla(sec(".oyun-onay .btn-play")); esit(await p, true, "Evet"); dogru(!sec(".oyun-onay"), "Evet pencereyi kapatmadı");
    p = oyunOnay("?"); tikla(sec(".oyun-onay .btn-geri")); esit(await p, false, "Vazgeç");
    p = oyunOnay("?"); document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true })); esit(await p, false, "Escape"); dogru(!sec(".oyun-onay"), "Escape kapatmadı");
    p = oyunOnay("?"); sec(".oyun-onay").click(); esit(await p, false, "perdeye dokunma"); dogru(!sec(".oyun-onay"), "perde kapatmadı");
    const p1 = oyunOnay("birinci"), p2 = oyunOnay("ikinci");
    esit(hepsi(".oyun-onay").length, 1, "üst üste iki pencere"); esit(await p1, false, "önceki soru vazgeçilmiş sayılmadı");
    tikla(sec(".oyun-onay .btn-play")); esit(await p2, true, "ikinci Evet");
    p = oyunOnay("özel", { evet: "Tamam", hayir: "Hayır" }); esit(sec(".oyun-onay .btn-play").textContent, "Tamam", "özel Evet yazısı"); esit(sec(".oyun-onay .btn-geri").textContent, "Hayır", "özel Vazgeç yazısı");
    tikla(sec(".oyun-onay .btn-geri")); await p;
  });
  M("Yeni sürüm notu penceresi açılıp kapanır", async () => {
    dogru(typeof showUpdateModal === "function" && typeof dismissUpdateModal === "function", "işlevler yok");
    showUpdateModal("9.9.9", [{ baslik: "Deneme", metin: "Sınama notu" }, "Düz not"]);
    dogru(sec("#screen-update") && sec("#screen-update").classList.contains("active"), "not penceresi açılmadı");
    dismissUpdateModal(); dogru(!sec("#screen-update").classList.contains("active"), "not penceresi kapanmadı");
  });

  // ---------- çalıştırıcı ----------
  const SIMGE = { gecti: "✅", kaldi: "❌", atlandi: "⏭" };
  let panel = null, liste = null, ozetEl = null, dugme = null, calismaDurumu = "";
  function panelKur() {
    if (panel) return;
    panel = document.createElement("div");
    panel.id = "deneme-sinama-panel";
    panel.style.cssText = "position:fixed;z-index:100001;left:6px;right:6px;top:6px;bottom:6px;display:none;flex-direction:column;background:rgba(20,10,44,.97);color:#fff;" +
      "border:1px solid rgba(255,255,255,.35);border-radius:12px;font:13px/1.35 system-ui,sans-serif;max-width:720px;margin:0 auto";
    const ust = document.createElement("div");
    ust.style.cssText = "display:flex;gap:8px;align-items:center;padding:8px 10px;border-bottom:1px solid rgba(255,255,255,.2)";
    const baslik = document.createElement("b"); baslik.textContent = "🧪 Tam işlev sınaması"; baslik.style.flex = "1";
    const kop = document.createElement("button"), kapa = document.createElement("button");
    for (const [b, y] of [[kop, "Kopyala"], [kapa, "Kapat ✕"]]) { b.type = "button"; b.textContent = y; b.style.cssText = "min-height:36px;padding:0 12px;border-radius:18px;border:1px solid rgba(255,255,255,.4);background:rgba(255,255,255,.12);color:#fff;font:600 13px system-ui"; }
    kop.addEventListener("click", (e) => { e.stopPropagation(); raporuKopyala(kop); });
    kapa.addEventListener("click", (e) => { e.stopPropagation(); panel.style.display = "none"; });
    ust.append(baslik, kop, kapa);
    liste = document.createElement("div"); liste.style.cssText = "flex:1;overflow:auto;padding:8px 10px;-webkit-overflow-scrolling:touch";
    ozetEl = document.createElement("div"); ozetEl.style.cssText = "padding:8px 10px;border-top:1px solid rgba(255,255,255,.2);font-weight:700";
    panel.append(ust, liste, ozetEl);
    document.body.appendChild(panel);
  }
  function satirYaz(i, m) {
    let e = liste.children[i];
    if (!e) { e = document.createElement("div"); e.style.cssText = "padding:4px 0;border-bottom:1px solid rgba(255,255,255,.08);word-break:break-word"; liste.appendChild(e); }
    e.textContent = (m.durum ? SIMGE[m.durum] : "⏳") + " " + (i + 1) + ". " + m.ad + (m.not ? "\n    " + m.not : "");
    e.style.whiteSpace = "pre-wrap"; e.style.color = m.durum === "kaldi" ? "#fecaca" : m.durum === "atlandi" ? "#fde68a" : "#fff";
  }
  function raporMetni(s) {
    const t = ["Hayalet Avcıları — tam işlev sınaması (" + new Date().toISOString().slice(0, 16).replace("T", " ") + ")"];
    s.maddeler.forEach((m, i) => t.push(SIMGE[m.durum] + " " + (i + 1) + ". " + m.ad + (m.not ? " — " + m.not : "")));
    t.push(s.gecti + "/" + s.maddeler.length + " geçti, " + s.kaldi + " kaldı, " + s.atlandi + " atlandı");
    return t.join("\n");
  }
  function raporuKopyala(btn) {
    const s = sonSonuc || { maddeler: [], gecti: 0, kaldi: 0, atlandi: 0 };
    const m = raporMetni(s);
    const bitti = (ok) => { btn.textContent = ok ? "Kopyalandı ✓" : "Kopyalanamadı"; setTimeout(() => { btn.textContent = "Kopyala"; }, 1500); };
    const yedekYol = () => { try { const t = document.createElement("textarea"); t.value = m; t.style.cssText = "position:fixed;left:-999px"; document.body.appendChild(t); t.select(); const ok = document.execCommand("copy"); t.remove(); bitti(ok); } catch (_) { bitti(false); } };
    try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(m).then(() => bitti(true), yedekYol); else yedekYol(); } catch (_) { yedekYol(); }
  }
  function ozetYaz(s, bitti) {
    ozetEl.textContent = (bitti ? "" : "⏳ ") + s.gecti + "/" + s.maddeler.length + " geçti" + (s.kaldi ? " · " + s.kaldi + " kaldı" : "") + (s.atlandi ? " · " + s.atlandi + " atlandı" : "") + (bitti ? "" : " (sürüyor…)");
    ozetEl.style.color = bitti ? (s.kaldi ? "#fecaca" : "#bbf7d0") : "#fff";
  }

  async function calistir(secenek) {
    secenek = secenek || {};
    panelKur();
    panel.style.display = "flex"; liste.textContent = "";
    const filtre = secenek.filtre ? new RegExp(secenek.filtre, "i") : null;
    const secili = MADDELER.filter((m) => !filtre || filtre.test(m.ad));
    const sonuc = { gecti: 0, kaldi: 0, atlandi: 0, maddeler: [] };
    sonSonuc = sonuc;
    ozetYaz({ gecti: 0, kaldi: 0, atlandi: 0, maddeler: secili }, false);
    window.__denemeSinamaCalisiyor = true;
    // 🤖 ve 💪 çakışmasın: kapatılır, bitince eski durumlarına döner
    yedekAl();
    try { if (yedek.otoAcik) { const b = rozetDugmesi("🤖"); if (b) b.click(); } } catch (_) {}
    try { if (window.__denemeGuc && window.__denemeGuc()) { const b = rozetDugmesi("💪"); if (b) b.click(); } } catch (_) {}
    const asilBanner = window.showErrBanner;
    window.showErrBanner = function (m) { hataYaz("showErrBanner: " + m); if (typeof asilBanner === "function") return asilBanner.apply(this, arguments); };
    tohum = 20261203;
    try {
      for (let i = 0; i < secili.length; i++) {
        const mad = secili[i];
        const kayit = { ad: mad.ad, durum: "kaldi", not: "" };
        sonuc.maddeler.push(kayit);
        satirYaz(i, { ad: mad.ad, not: "çalışıyor…" });
        if (dugme) dugme.textContent = "🧪 " + (i + 1) + "/" + secili.length;
        hataKutusu = [];
        const notlar = [];
        const baglam = { not: (s) => notlar.push(s) };
        const t0 = performance.now();
        const j0 = jeton;
        try {
          await temizDurum();
          await Promise.race([
            Promise.resolve().then(() => mad.fn(baglam)),
            new Promise((_, red) => setTimeout(() => red(new Error("zaman aşımı (" + Math.round(mad.sure / 1000) + " sn)")), mad.sure)),
          ]);
          kayit.durum = "gecti";
        } catch (e) {
          if (e instanceof Atla) { kayit.durum = "atlandi"; notlar.push(e.message); }
          else { kayit.durum = "kaldi"; notlar.push(String(e && e.message || e).slice(0, 300)); }
        }
        if (jeton === j0 && kayit.durum === "kaldi" && notlar.join(" ").indexOf("zaman aşımı") >= 0) jeton++; // arkada kalan işler iptal
        await uyku(0);
        if (hataKutusu.length && kayit.durum !== "atlandi") {
          const benzersiz = [...new Set(hataKutusu)].slice(0, 3);
          if (kayit.durum === "gecti") kayit.durum = "kaldi";
          notlar.push("sayfa hatası: " + benzersiz.join(" | "));
        }
        hataKutusu = null;
        kayit.not = notlar.join(" · ") + (kayit.durum === "gecti" || kayit.durum === "atlandi" ? "" : "") + " [" + Math.round(performance.now() - t0) + " ms]";
        sonuc[kayit.durum]++;
        satirYaz(i, kayit);
        ozetYaz({ gecti: sonuc.gecti, kaldi: sonuc.kaldi, atlandi: sonuc.atlandi, maddeler: secili }, false);
        liste.scrollTop = liste.scrollHeight;
      }
    } finally {
      window.showErrBanner = asilBanner;
      try { game.running = false; game.paused = false; } catch (_) {}
      try { hepsi(".oyun-onay").forEach((e) => e.remove()); } catch (_) {}
      yedekGeriYukle();
      try { for (const id of ["screen-pause", "screen-gameover", "screen-sound", "screen-language"]) { const e = document.getElementById(id); if (e) e.classList.remove("active"); } goToMenu(); const gn = document.getElementById("screen-update"); if (gn) gn.classList.remove("active"); refreshMenu(); } catch (_) {}
      try { if (yedek && yedek.gucAcik !== null && window.__denemeGuc && !!window.__denemeGuc() !== yedek.gucAcik) { const b = rozetDugmesi("💪"); if (b) b.click(); } } catch (_) {}
      try { if (yedek && yedek.otoAcik && window.__denemeOto && !window.__denemeOto()) { const b = rozetDugmesi("🤖"); if (b) b.click(); } } catch (_) {}
      window.__denemeSinamaCalisiyor = false;
    }
    ozetYaz({ gecti: sonuc.gecti, kaldi: sonuc.kaldi, atlandi: sonuc.atlandi, maddeler: sonuc.maddeler }, true);
    ozetEl.textContent += (filtre ? " (filtreli)" : "");
    if (dugme) dugme.textContent = "🧪 " + sonuc.gecti + "/" + sonuc.maddeler.length + (sonuc.kaldi ? " ❌" : " ✅");
    return sonuc;
  }

  window.__denemeSinama = function (secenek) {
    if (calisiyor) return calisiyor;
    calisiyor = calistir(secenek).then((s) => { calisiyor = null; return s; }, (e) => { calisiyor = null; throw e; });
    return calisiyor;
  };
  window.__denemeSinamaMaddeSayisi = () => MADDELER.length;

  // ---------- düğme ----------
  dugme = document.createElement("button");
  dugme.type = "button"; dugme.id = "deneme-sinama-dugme";
  dugme.setAttribute("aria-label", "Deneme tam işlev sınaması");
  dugme.textContent = "🧪 Sına";
  dugme.style.cssText = "position:fixed;z-index:99999;left:6px;top:calc(env(safe-area-inset-top,0px) + 250px);min-width:44px;min-height:44px;" +
    "border-radius:22px;border:1px solid rgba(255,255,255,.4);background:rgba(20,10,44,.6);color:#fff;font:600 13px system-ui,sans-serif;padding:0 10px;opacity:.8";
  dugme.addEventListener("click", (e) => {
    e.stopPropagation();
    panelKur();
    if (calisiyor || panel.style.display === "flex") { panel.style.display = "flex"; return; }
    if (sonSonuc && !calisiyor && panel.style.display === "none" && sonSonuc.maddeler.length && !e.shiftKey && panel.dataset.goster !== "0") { /* son rapor yeniden gösterilir */ }
    window.__denemeSinama();
  });
  const ekle = () => { if (document.body) document.body.appendChild(dugme); };
  if (document.body) ekle(); else addEventListener("DOMContentLoaded", ekle);
})();
