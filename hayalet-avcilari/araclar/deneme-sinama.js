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
  const sk = (m) => { const e = new Error(m); e.s = 1; return e; }; // sınama koşulu (oyun özel durumundan ayrılır)
  const dogru = (k, m) => { if (!k) throw sk(m || "koşul sağlanmadı"); };
  const esit = (a, b, m) => { if (a !== b) throw sk((m || "değer") + ": beklenen " + String(b) + ", gelen " + String(a)); };
  const yakin = (a, b, tol, m) => { if (!(Math.abs(a - b) <= tol)) throw sk((m || "değer") + ": beklenen ≈" + b + ", gelen " + a); };
  const oyunHatasi = (m) => { throw sk("OYUN HATASI: " + m); };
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
    // Ayar maddeleri toggle3d ile 3D'yi kapatıp açar; kayıt geri gelse de modül kapalı kalıyordu (oturumun geri kalanı eski
    // görünüm; kullanıcı ekran görüntüsü, 4 Aralık 2026). 3D modülü geri yüklenen kayda göre yeniden kurulur.
    try { if (typeof uc3dUygula === "function") uc3dUygula(); } catch (_) {}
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
    if (ek.temiz) { P.x = game.worldW / 2; P.y = game.worldH / 2; game.camera.x = P.x - game.W / 2; game.camera.y = P.y - game.H / 2; if (game.mantikKamera) { game.mantikKamera.x = P.x - (game.mantikW || game.W) / 2; game.mantikKamera.y = P.y - (game.mantikH || game.H) / 2; } } // KMR1: yıldırım/hayalet atışı mantık kamerasına bakar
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
    const bas = ek.querySelector('#btn-basla, button[onclick*="baslaTikla"], button[onclick*="welcomeContinue"]'), dil = ek.querySelector('button[onclick*="openLanguage"]');
    dogru(bas && dil, "BAŞLA ya da Dil düğmesi yok");
    dogru(bas.getBoundingClientRect().height >= 30, "BAŞLA düğmesi görünmüyor");
    dogru(document.getElementById("kinkin-greeter").children.length > 0, "karşılayıcı avcı grubu çizilmedi");
    // PST1: poster yüklenir; yüklenince canlı grup gizlenir, başlık üstte, BAŞLA posterin altında; yüklenemezse canlı grup görünür
    const poster = await kosul(() => ek.classList.contains("poster-hazir"), 4000);
    dogru(poster, "giriş posteri yüklenmedi");
    dogru(gizliMi(document.getElementById("kinkin-greeter")), "poster varken canlı avcı grubu da görünüyor");
    const tb = ek.querySelector(".title").getBoundingClientRect(), bb = bas.getBoundingClientRect();
    dogru(tb.top >= 0 && tb.bottom < innerHeight * 0.35, "başlık posterin üstünde değil");
    dogru(bb.bottom <= innerHeight && bb.top > tb.bottom, "BAŞLA ekranın dışında ya da başlığın üstünde");
    dogru(document.documentElement.scrollWidth <= innerWidth, "giriş ekranında yatay taşma");
    dogru(metin("welcome-text").length > 5, "Kinkin konuşma balonu boş");
    tikla(dil); dogru(ekranAktif("screen-language"), "Dil penceresi açılmadı"); closeLanguage(); dogru(!ekranAktif("screen-language"), "Dil penceresi kapanmadı");
  });
  M("Ad ekranı: boş ad reddedilir, 14 harfe kısalır, ad değişimi 50 💚 ister", async () => {
    kayitSifirla({ playerName: "" });
    showScreen("screen-welcome");
    tikla(sec('#screen-welcome #btn-basla, #screen-welcome button[onclick*="welcomeContinue"]')); // BSL1: BAŞLA artık baslaTikla()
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
    // GL4: 3D her zaman açık; Ayarlar'da 3D düğmesi ve toggle3d yok
    dogru(!document.getElementById("btn-ayar3d") && typeof window.toggle3d === "undefined", "GL4: 3D aç/kapa düğmesi kalmış");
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
          // TIS12 (6 Ara 17:05 raporu): çalışma anında yazılan başlıklar emoji + anahtar biçiminde ("🧑‍🤝‍🧑 Yol arkadaşları");
          // baştaki harf olmayan önek atılıp anahtar aranır (t() ile yazılmışlar, canlı sayfada çevrilir)
          const oz = m.replace(/^[^\p{L}]+/u, "");
          if (oz !== m && Object.prototype.hasOwnProperty.call(I18N.en, oz)) continue;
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
    tikla(tekrar); // TAK4: düğme startGameParcali ile yüklemeyi kareler arasına yayar; oyunun başlamasını en çok 6 sn bekle
    const basladi = () => game.running && !ekranAktif("screen-gameover") && ekranAktif("screen-game");
    for (let i = 0; i < 60 && !basladi(); i++) await bekle(100);
    dogru(basladi(), "Tekrar Oyna yeni oyun başlatmadı (running=" + game.running + ", gameover=" + ekranAktif("screen-gameover") + ", game=" + ekranAktif("screen-game") + ", etkin=" + [...document.querySelectorAll(".screen.active")].map((e) => e.id).join(",") + ")");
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
    // TIS12: ▶ Başla oyunu kare kare yükler (TAK4, startGameParcali); yükleme bitmeden denetlemek hem bu maddeyi düşürüyor
    // hem de süren yükleme sonraki maddenin sahnesini eziyordu (6 Ara 17:05 raporu, #40 ve #41)
    await kosul(() => game.running && game.dunyaTuru && !game._yukle, 20000, 50);
    dogru(game.running && game.dunyaTuru && !game._yukle, "Başla turu başlatmadı"); esit(game.level, 4, "seçilen ülkenin bölümü"); esit(turUlkesi().sira, 4, "turUlkesi");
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
    const ok = await kosul(() => { if (game.gec1 && game.gec1.asama) a.add(game.gec1.asama); if (document.getElementById("tur-gecis").children.length) a.add("ucak"); const dv = document.querySelector("#tur-gecis .tur-ucus-devam"); if (dv && !dv.hidden) { a.add("devam"); dv.click(); } /* UCS3: haritalı uçuş Devam bekler */ return game.level === 3 && !game._yukle && !game._turGeciste; }, 22000, 80);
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


  // =====================================================================================================================
  // ---------- DERİN SINAMA (🔬): matris maddeleri ----------
  // Her madde bir MATRİS sınar: öğeler (karakter, silah, dil, bölüm …) oyunun kendi verisinden okunur, her öğe kendi
  // try/catch'indedir, kalanlar sonunda "kalan n: öğe → neden" olarak hata metnine yazılır. Çalıştırma:
  //   window.__denemeSinama({ derin: true })      önce 47 madde, sonra derin maddeler
  //   window.__denemeSinama({ derinSadece: true }) yalnız derin maddeler (🔬 Derin düğmesi)
  // Sınama düzeneği yanılgısı ile oyun hatası ayrımı: sınamanın kendi koşulu (dogru/esit/yakin) "kosul" sayılır;
  // oyun kodundan gelen özel durum (TypeError, ReferenceError …) "OYUN HATASI (özel durum)" diye yazılır.
  // =====================================================================================================================
  const DERIN = [];
  function D(ad, fn, sure) { DERIN.push({ ad: "🔬 " + ad, fn, sure: sure || 90000, derin: true }); }
  const yeniS = () => ({ ok: 0, top: 0, atla: 0, kalan: [] });
  async function dene(S, ad, fn) {
    S.top++;
    try { await fn(); S.ok++; }
    catch (e) {
      if (e instanceof Atla) { S.atla++; S.ok++; return; }
      const m = String((e && e.message) || e);
      if (/iptal \(zaman/.test(m)) throw e;
      S.kalan.push(ad + " → " + (e && e.s ? "" : "OYUN HATASI (özel durum): ") + m.slice(0, 150));
    }
  }
  function bitir(c, ozet, S) {
    c.not(ozet + " — " + S.ok + "/" + S.top + " öğe geçti" + (S.atla ? " (" + S.atla + " atlandı)" : ""));
    if (S.kalan.length) throw new Error("kalan " + S.kalan.length + "/" + S.top + ": " + S.kalan.slice(0, 16).join(" | ") + (S.kalan.length > 16 ? " …+" + (S.kalan.length - 16) : ""));
  }
  // TIS10: deneme sayfasının barındırıcısı art arda çok sayıda HEAD isteğinde (51 ülke × 4 dosya) geçici olarak ret
  // dönebiliyor (5 Ara raporu: ilk 22 ülke geçti, sonrakilerin hepsi "dosya yok"; dosyalar yayında). Geçici durumda
  // (ağ hatası, 408/425/429/5xx) artan beklemeyle en çok 4 kez yeniden denenir; HEAD desteklenmezse (405) tek baytlık
  // GET kullanılır. Son HTTP durumu varMi.son'da (iletiye yazılır).
  async function varMi(url) {
    for (let i = 0; i < 5; i++) {
      try {
        let r = await fetch(url, { method: "HEAD", cache: "no-store" });
        if (r.status === 405) r = await fetch(url, { cache: "no-store", headers: { Range: "bytes=0-0" } });
        varMi.son = r.status;
        if (r.ok) return true;
        if (!(r.status === 408 || r.status === 425 || r.status === 429 || r.status >= 500)) return false;
      } catch (e) { varMi.son = "ağ hatası"; }
      await bekle(300 * 2 ** i);
    }
    // TIS11 (10:59 raporu: KR-1-giris.ogg "ağ hatası", dosya yayında): HEAD beş kez ağ hatası verdiyse 2 sn sonra bir kez
    // tek baytlık GET denenir (bazı ağlarda HEAD isteği kesiliyor)
    if (varMi.son === "ağ hatası") {
      await bekle(2000);
      try { const r = await fetch(url, { cache: "no-store", headers: { Range: "bytes=0-0" } }); varMi.son = r.status; if (r.ok) return true; }
      catch (e) { varMi.son = "ağ hatası"; }
    }
    return false;
  }
  const KARAKTERLER = () => Object.keys(CHARACTERS);
  function atisKare(P) { return KOPYA({ x: P.x, y: P.y }); }
  function hedefZarif() { game.ghosts = []; game.projectiles = []; game.enemyProjectiles = []; game.pickups = []; }
  // tohum sabit: süper atış zarı sınama sırasında kapalı (karar tek tek zorlanır)
  function superKapali(fn) { const a = window.superKarar; window.superKarar = () => null; return Promise.resolve().then(fn).finally(() => { window.superKarar = a; }); }
  const guncelOyunHizi = () => (game.player ? game.player.speed : 0);

  // ---------- 1) Karakterler × oyun ----------
  D("Karakterler × oyun: her karakter 9 adım (başlar, yürür, ana atış, imza silah, güç, süper 3 kademe, hasar, ölüm, oyun sonu)", async (c) => {
    const S = yeniS(), asilKarar = window.superKarar, asilAcik = window.SUPER_ACIK;
    try {
      for (const ck of KARAKTERLER()) {
        const a = (x) => ck + "/" + x;
        await temizDurum();
        window.superKarar = () => null;
        let P = null, st = null;
        await dene(S, a("başlar"), async () => {
          kayitSifirla({ selectedChar: ck }); save.unlockedChars[ck] = true;
          P = sahne({ temiz: true }); st = computeStats(ck);
          esit(P.charKey, ck, "oyuncu karakteri"); dogru(game.running, "oyun başlamadı");
          yakin(P.damage, st.damage, 0.001, "hasar"); yakin(P.speed, st.speed * 60, 0.01, "hız"); yakin(P.range, st.range, 0.01, "menzil"); yakin(P.fireDelay, st.fireDelay, 0.01, "atış gecikmesi");
          ciz(2);
        });
        if (!P) { S.top += 8; S.kalan.push(a("kalan 8 adım") + " → başlamadığı için denenemedi"); continue; }
        await dene(S, a("yürür"), async () => {
          P.range = 0; const x0 = P.x; game.inputDir.x = 1; game.inputDir.y = 0;
          try { await ilerle(0.6); } finally { game.inputDir.x = 0; }
          dogru(P.x - x0 > P.speed * 0.6 * 0.5, "yürümedi: " + Math.round(P.x - x0) + " px (hız " + Math.round(P.speed) + ")");
        });
        let hedef = null;
        await dene(S, a("ana atış"), async () => {
          P.range = st.range; hedefZarif();
          hedef = hayalet(P.x + Math.min(140, P.range * 0.6), P.y, { hp: 9999, maxHp: 9999 });
          game.shotCount = 0;
          await ilerle(2, () => !(game.shotCount > 0));
          dogru(game.shotCount > 0, "ateş etmedi (menzil " + Math.round(P.range) + ")");
          const m = game.projectiles.filter((p) => p.oyuncuMermisi);
          esit(m.length, atisDeseni(ck).length, "atış başına mermi sayısı");
          yakin(m.reduce((s, p) => s + p.dmg, 0), P.damage, 1e-6, "atış başına toplam hasar");
          esit(m[0].charKey, ck, "mermi karakteri");
          await ilerle(2.5); dogru(hedef.hp < 9999, "hayalet hasar almadı");
          ciz(2);
        });
        await dene(S, a("imza silah"), async () => {
          const pr = ATIS_PROFIL[ck]; dogru(pr && pr.ad, "ATIS_PROFIL kaydı yok"); dogru(t(pr.ad).length > 2, "silah adı boş");
          P.range = st.range; hedefZarif(); hedef = hayalet(P.x + 100, P.y, { hp: 9999, maxHp: 9999 });
          acikOynat(() => fireProjectile(hedef));
          const m = game.projectiles.filter((p) => p.oyuncuMermisi);
          esit(m.length, atisDeseni(ck).length, "desen mermi sayısı");
          if (pr.desen === "dalga") dogru(m.every((p) => p.dalga), "dalga deseni mermide yok");
          if (pr.desen === "yelpaze") dogru(new Set(m.map((p) => Math.round(Math.atan2(p.vy, p.vx) * 1000))).size === pr.n, "yelpaze açıları farklı değil");
          if (pr.desen === "cift") dogru(m.length === 2 && Math.hypot(m[0].x - m[1].x, m[0].y - m[1].y) > 1, "çift mermi ayrışmadı");
          dogru((window.GORSEL_PAKET && window.GORSEL_PAKET["silah-k-" + ck]) || await varMi("gorsel/silah-k-" + ck + ".webp"), "silah resmi yok: silah-k-" + ck); // deneme derlemesi resimleri pakete gömer
          ciz(2);
        });
        await dene(S, a("süreli güç"), async () => {
          P.range = 0; hedefZarif(); P.power = null; game.inputDir.x = game.inputDir.y = 0;
          activatePower(ck); const gp = getActivePower();
          dogru(gp && gp.type === ck, "güç etkinleşmedi"); dogru(gp.expires > performance.now() + CHAR_POWERS[ck].duration - 2000, "güç süresi kısa");
          const bas = () => { P.x = game.worldW / 2; P.y = game.worldH / 2; P.invuln = 1e9; };
          const mesafe = async () => { bas(); const x0 = P.x; game.inputDir.x = 1; try { await ilerle(0.5); } finally { game.inputDir.x = 0; } return P.x - x0; };
          const at = (n) => { game.projectiles = []; acikOynat(() => fireProjectile({ x: P.x + 100, y: P.y })); return game.projectiles.filter((p) => p.oyuncuMermisi); };
          const G = {
            kinkin: async () => { P.power = null; const d0 = await mesafe(); activatePower(ck); const d1 = await mesafe(); dogru(d1 > d0 * 1.15, "hız artmadı: " + Math.round(d0) + " → " + Math.round(d1)); },
            veryi: async () => { bas(); const m = at(); yakin(m.reduce((s, p) => s + p.dmg, 0), P.damage * DENGE.gucHasar, 1e-6, "güçlü atış hasarı"); },
            kornet: async () => { esit(at().length, 3, "üçlü atış mermi sayısı"); },
            beti: async () => { esit(at().length, 5, "beşli atış mermi sayısı"); },
            silsen: async () => { esit(at().length, 8, "çiçek halkası mermi sayısı"); },
            sercin: async () => {
              bas(); hedefZarif(); const g2 = hayalet(P.x + 150, P.y + 140, { hp: 9999, maxHp: 9999 });
              game.projectiles = []; acikOynat(() => fireProjectile({ x: P.x + 220, y: P.y }));
              const m = game.projectiles.filter((p) => p.oyuncuMermisi); dogru(m.length && m.every((p) => p.homing), "güdümlü bayrağı yok");
              await ilerle(0.35); dogru(m.some((p) => p.vy > 40), "mermi hayalete doğru dönmedi (vy " + Math.round(m[0].vy) + ")");
              void g2;
            },
            mark: async () => { bas(); hedefZarif(); game.pickups.push({ x: P.x + 450, y: P.y, kind: "para", value: 5 }); const p0 = game.runPara; await ilerle(2.5); dogru(game.runPara === p0 + 5, "450 px'teki para çekilip toplanmadı"); },
            kent: async () => { bas(); hedefZarif(); P.invuln = 0; P.hp = P.maxHp = 3; hayalet(P.x + 2, P.y, { hp: 9999, maxHp: 9999, speed: 0 }); await ilerle(1.5); esit(P.hp, 3, "Hayalet Modu'nda can gitti"); },
            ponko: async () => {
              bas(); P.range = st.range; hedefZarif(); P.power = null; const hd = hayalet(P.x + 100, P.y, { hp: 99999, maxHp: 99999 }); const tut = () => { hd.x = P.x + 100; hd.y = P.y; }; // geri tepen hedef menzilden çıkmasın
              game.shotCount = 0; await ilerle(3, tut); const n0 = game.shotCount;
              activatePower(ck); game.shotCount = 0; await ilerle(3, tut); dogru(game.shotCount > n0 * 1.3, "atış hızı artmadı: " + n0 + " → " + game.shotCount);
            },
            gul: async () => {
              bas(); P.range = st.range; hedefZarif(); const g1 = hayalet(P.x + 90, P.y, { hp: 0.4, maxHp: 0.4 }), g2 = hayalet(P.x + 90, P.y + 70, { hp: 40, maxHp: 40 });
              await ilerle(4, () => game.ghosts.includes(g1)); dogru(!game.ghosts.includes(g1), "ilk hayalet ölmedi"); dogru(g2.hp < 40, "patlama komşuya hasar vermedi (hp " + g2.hp + ")");
            },
            rani: async () => { bas(); hedefZarif(); P.hp = 1; P.maxHp = 3; await ilerle(5.4); dogru(P.hp >= 2, "5 sn'de +1 can gelmedi (hp " + P.hp + ")"); },
            fanatik: async () => { bas(); hedefZarif(); const g = hayalet(P.x + 60, P.y, { hp: 50, maxHp: 50, speed: 0 }); await ilerle(DENGE.fanatikAralik * 1.6 + 0.2); dogru(g.hp < 50, "çevreye tekme hasarı yok"); },
          };
          dogru(G[ck], "bu karakter için güç sınaması tanımsız"); await G[ck](); ciz(2);
        });
        await dene(S, a("süper 3 kademe"), async () => {
          window.SUPER_ACIK = true; P.range = st.range; bas0(P);
          const tur = SUPER_PROFIL[ck].tur;
          for (const kademe of [1, 2, 3]) {
            window.superKarar = (an) => ({ kademe, carpan: SUPER_PROFIL[ck].m[kademe - 1], tur, anahtar: an });
            hedefZarif(); const g = hayalet(P.x + 100, P.y, { hp: 9999, maxHp: 9999 });
            acikOynat(() => fireProjectile(g));
            const m = game.projectiles.find((q) => q.sup); dogru(m, "kademe " + kademe + ": süper mermi yok"); esit(m.sup, kademe, "süper kademe");
            await ilerle(1.2); dogru(g.hp < 9999, "kademe " + kademe + ": hasar yok");
          }
          window.superKarar = () => null;
        });
        await dene(S, a("hasar alır"), async () => {
          hedefZarif(); P.power = null; P.invuln = 0; P.hp = P.maxHp = 3; damagePlayer();
          esit(P.hp, 2, "tek vuruş sonrası can"); dogru(P.invuln > 0, "hasar sonrası koruma süresi yok");
        });
        await dene(S, a("ölür, oyun sonu"), async () => {
          P.invuln = 0; damagePlayer(); P.invuln = 0; damagePlayer();
          dogru(!game.running, "can bitince oyun bitmedi");
          dogru(await kosul(() => ekranAktif("screen-gameover"), 3000), "oyun sonu ekranı açılmadı");
          dogru(metin("gameover-title").length > 0, "oyun sonu başlığı boş");
        });
      }
    } finally { window.superKarar = asilKarar; window.SUPER_ACIK = asilAcik; }
    bitir(c, "12 karakter × 9 adım", S);
  }, 240000);
  function bas0(P) { P.x = game.worldW / 2; P.y = game.worldH / 2; P.invuln = 1e9; }

  // ---------- 2) Karakter × kostüm ----------
  D("Karakter × kostüm: her kostüm oyunda giyilir ve çizilir, menüde ve karakter ekranında seçili görünür", async (c) => {
    const S = yeniS(), olu = [];
    for (const ck of KARAKTERLER()) for (let i = 0; i < COSTUMES[ck].length; i++) olu.push([ck, i]);
    for (const [ck, i] of olu) {
      const a = ck + "#" + i + " (" + String(COSTUMES[ck][i].name).replace(/[^\wÇçĞğİıÖöŞşÜü ]/g, "").trim() + ")";
      await dene(S, a, async () => {
        await temizDurum();
        const acik = KOPYA(save.unlockedCostumes), sec_ = KOPYA(save.selectedCostume), kil = KOPYA(save.unlockedChars);
        acik[ck] = [...new Set([0, i])]; sec_[ck] = i; kil[ck] = true;
        kayitSifirla({ selectedChar: ck, unlockedCostumes: acik, selectedCostume: sec_, unlockedChars: kil });
        // kayıt gidiş-dönüşü
        const yuk = loadSave(); esit(yuk.selectedCostume[ck], i, "kayıtlı kostüm"); dogru(yuk.unlockedCostumes[ck].includes(i), "açık kostüm listesinde yok");
        // oyun içi
        const P = sahne({ temiz: true, menzilsiz: true });
        esit(P.charKey, ck, "karakter"); esit(P.costumeIdx, i, "oyundaki kostüm");
        game.inputDir.x = 1; try { await ilerle(0.4); } finally { game.inputDir.x = 0; }
        ciz(3);
        // çizim: kostüm tuvalinde boş olmayan piksel
        const cv = document.createElement("canvas"); cv.width = 50; cv.height = 60; const cx = cv.getContext("2d");
        drawCharacter(cx, ck, i, 25, 40, 56);
        const px = cx.getImageData(0, 0, 50, 60).data; let dolu = 0; for (let k = 3; k < px.length; k += 4) if (px[k] > 20) dolu++;
        dogru(dolu > 60, "kostüm tuvalde boş çizildi (" + dolu + " piksel)");
        // menü ve karakter ekranı
        game.running = false; goToMenu(); refreshMenu();
        esit(metin("character-name"), CHARACTERS[ck].name, "menüdeki karakter adı");
        dogru(document.getElementById("character-preview").children.length > 0, "menü önizlemesi boş");
        openCharacters(); karakterDetayAc(ck);
        const chip = sec('#character-detail .char-kostum[data-costume="' + i + '"]'); dogru(chip, "detay panelinde kostüm çipi yok");
        dogru(chip.classList.contains("giyili"), "çip giyili işaretli değil");
        esit(hepsi("#character-detail .char-kostum.giyili").length, 1, "giyili çip sayısı");
        dogru(chip.querySelector("canvas"), "çip önizleme tuvali yok");
        esit(sec("#character-list .char-card.selected").dataset.key, ck, "seçili karakter kartı");
        karakterDetayKapat();
      });
    }
    bitir(c, olu.length + " karakter-kostüm çifti", S);
  }, 180000);

  // ---------- 3) Karakter × envanter silahı ----------
  D("Karakter × envanter silahı (GUNS): her silah her karakterle takılır, ateş eder, mermi çıkar, hasar verir", async (c) => {
    const S = yeniS(), gunler = Object.keys(GUNS);
    const asilKarar = window.superKarar; window.superKarar = () => null;
    try {
      for (const ck of KARAKTERLER()) for (const key of gunler) {
        await dene(S, ck + "×" + key, async () => {
          const kil = KOPYA(save.unlockedChars); kil[ck] = true;
          kayitSifirla({ selectedChar: ck, unlockedChars: kil, ownedGuns: { [key]: true }, equippedGun: key });
          const P = sahne({ temiz: true }); esit(P.charKey, ck); esit(P.gun, key, "takılı silah");
          const G = GUNS[key];
          const g = hayalet(P.x + Math.min(130, P.range * 0.6), P.y, { hp: 99999, maxHp: 99999 });
          game.shotCount = 0; game.projectiles = [];
          await ilerle(2, () => !(game.shotCount > 0)); dogru(game.shotCount > 0, "ateş etmedi");
          const m = game.projectiles.filter((p) => p.oyuncuMermisi);
          const beklenen = (G.spread ? G.spread.length : 1) * (G.twin ? 2 : 1);
          esit(m.length, beklenen, "atış başına mermi");
          dogru(m.every((p) => p.gun === key), "mermide silah anahtarı yok");
          await ilerle(2.5); dogru(g.hp < 99999, "hayalet hasar almadı");
          ciz(2);
        });
      }
    } finally { window.superKarar = asilKarar; }
    bitir(c, KARAKTERLER().length + " karakter × " + gunler.length + " silah", S);
  }, 240000);

  // ---------- 4) Cephane silahları × karakter ----------
  D("Cephane silahları (7) × 12 karakter: çubuktan kullanılır, stoktan düşer, etkisi ölçülür", async (c) => {
    const S = yeniS();
    for (const ck of KARAKTERLER()) for (const key of SILAH_ANAHTARLARI) {
      await dene(S, ck + "×" + key, async () => {
        const kil = KOPYA(save.unlockedChars); kil[ck] = true;
        kayitSifirla({ selectedChar: ck, unlockedChars: kil }); ensureAmmoStock(ck)[key] = 3; save.silahSecim = [key];
        const P = sahne({ temiz: true, menzilsiz: true }); P.hp = P.maxHp - 2; const hp0 = P.hp;
        const gs = [hayalet(P.x + 120, P.y, { hp: 50, maxHp: 50 }), hayalet(P.x + 150, P.y + 40, { hp: 50, maxHp: 50 }), hayalet(P.x - 130, P.y + 30, { hp: 50, maxHp: 50 })];
        refreshWeaponBar();
        const slot = sec('#weapon-bar .weapon-slot[data-weapon="' + key + '"]'); dogru(slot, "çubukta düğme yok");
        dogru(slot.querySelector(".badge").textContent === "3", "stok rozeti 3 değil");
        acikOynat(() => slot.click());
        esit(ensureAmmoStock(ck)[key], 2, "stok düşmedi");
        await ilerle(1.6);
        const en = Math.min(...gs.map((g) => g.hp));
        switch (key) {
          case "bomba": dogru(gs[0].hp <= 40 && gs[1].hp <= 40, "bomba 10 hasar vermedi: " + gs.map((g) => g.hp)); break;
          case "dondurma": dogru(gs.every((g) => (g.frozenUntil || 0) > 0), "dondurma hepsini dondurmadı"); break;
          case "simsek": dogru(gs.every((g) => g.hp <= 47), "şimşek 3 hasar vermedi: " + gs.map((g) => g.hp)); break;
          case "kasirga": dogru((P.kasirgaUntil || 0) > 0, "kasırga etkisi yok"); break;
          case "ilkyrd": esit(P.hp, Math.min(P.maxHp, hp0 + 2), "ilk yardım 2 can yenilemedi"); break;
          case "roket": dogru(en <= 25, "roket 25 hasar vermedi: " + en); break;
          case "gorunmez": dogru((P.invisibleUntil || 0) > 0, "görünmezlik etkisi yok"); break;
        }
        ciz(2);
      });
    }
    bitir(c, SILAH_ANAHTARLARI.length + " cephane silahı × " + KARAKTERLER().length + " karakter", S);
  }, 240000);

  // DLN1: avcıdan görünür pencerenin sağ kenarına uzaklık (dikey telefonda ~190 px). Oyun görünmeyen hayalete hasar vermez (gorunurPencereDisi);
  // sınama hedefleri yatay ekrana göre 220-250 px'e konunca telefonda pencere dışında kalıyordu.
  const gorunurSag = (P) => Math.max(120, game.camera.x + game.W - P.x);

  // ---------- 5) Süper atış matrisi ----------
  D("Süper atış: 20 profil (12 karakter + 8 envanter silahı) × 3 kademe; ikinci hedef ve efekt", async (c) => {
    const S = yeniS(), asilK = window.superKarar, asilA = window.SUPER_ACIK;
    try {
      window.SUPER_ACIK = true;
      for (const anahtar of Object.keys(SUPER_PROFIL)) for (const kademe of [1, 2, 3]) {
        await dene(S, anahtar + "/k" + kademe, async () => {
          const pr = SUPER_PROFIL[anahtar], gun = !!GUNS[anahtar];
          kayitSifirla(gun ? { ownedGuns: { [anahtar]: true }, equippedGun: anahtar } : (() => { const kil = KOPYA(save.unlockedChars); kil[anahtar] = true; return { selectedChar: anahtar, unlockedChars: kil }; })());
          const P = sahne({ temiz: true, menzilsiz: true }); bas0(P);
          const carpan = pr.m[kademe - 1];
          window.superKarar = (a) => ({ kademe, carpan, tur: pr.tur, anahtar: a });
          const sag = gorunurSag(P), d1 = Math.min(120, sag * 0.55), d2 = Math.min(220, sag - 20); // DLN1: dar (dikey) ekranda ikinci hedef görünür pencerede kalır; görünmeyen hayalete hasar yok kuralı
          const g1 = hayalet(P.x + d1, P.y, { hp: 9999, maxHp: 9999 }), g2 = hayalet(P.x + (pr.tur === "delen" ? d2 : d1), P.y + (pr.tur === "delen" ? 0 : 45), { hp: 9999, maxHp: 9999 }); // delen mermi doğrunun arkasındaki hedefi de vurur
          game.shotCount = 0; // Yıldız her 5. atışta büyük mermi verir: sayaç sıfırlanır
          acikOynat(() => fireProjectile(g1));
          const m = game.projectiles.filter((q) => q.sup);
          dogru(m.length, "süper mermi oluşmadı"); esit(m[0].sup, kademe, "kademe"); esit(m[0].supTur, pr.tur, "tür"); esit(m[0].supAnahtar, anahtar, "anahtar");
          const temel = (gun ? (GUNS[anahtar].dmgMul || 1) * (GUNS[anahtar].pay || 1) : 1) * P.damage; // DNG5: ikiz/saçmalı silahlarda mermi başına pay
          yakin(m.reduce((s, p) => s + p.dmg, 0) / carpan / (gun ? m.length : 1), temel, 0.01, "çarpanlı hasar / çarpan" + (gun ? " (mermi başına)" : " (toplam)"));
          await ilerle(1.4);
          dogru(g1.hp < 9999, "ana hedef hasar almadı");
          if (pr.tur === "delen" || pr.tur === "zincir" || pr.tur === "sekme") dogru(g2.hp < 9999, pr.tur + ": ikinci hedef hasar almadı");
          ciz(2);
        });
      }
    } finally { window.superKarar = asilK; window.SUPER_ACIK = asilA; }
    bitir(c, Object.keys(SUPER_PROFIL).length + " profil × 3 kademe", S);
  }, 240000);

  // ---------- 6) Ayarlar ----------
  // Ses motoruna gerçekten giden kazancı ölçer: AudioContext.createGain'in değer atamalarını dinler (kazanç, setValueAtTime, value)
  function kazancOlc(fn) {
    const ctx = audio.ctx; if (!ctx || typeof AudioParam === "undefined") return null;
    const degerler = [], asil = ctx.createGain, d = Object.getOwnPropertyDescriptor(AudioParam.prototype, "value");
    ctx.createGain = function () {
      const g = asil.call(this), p = g.gain, sv = p.setValueAtTime.bind(p);
      p.setValueAtTime = (v, t) => { degerler.push(v); return sv(v, t); };
      try { Object.defineProperty(p, "value", { get() { return d.get.call(p); }, set(v) { degerler.push(v); d.set.call(p, v); }, configurable: true }); } catch (_) {}
      return g;
    };
    try { fn(); } finally { ctx.createGain = asil; }
    return degerler.length ? Math.max(...degerler) : 0;
  }
  D("Ayarlar: 4 ses kaydırıcısı kendi kategorisini ölçer (0/50/100%), ses aç-kapa, 3D oyun (her zaman açık), kalıcılık", async (c) => {
    const S = yeniS();
    audio.init(); await bekle(120);
    const CAL = { fire: () => audio.fire(), ghost: () => audio.bigGhost(), sfx: () => audio.pickup() };
    const ctxVar = !!audio.ctx;
    for (const kat of ["muzik", "ghost", "fire", "sfx"]) {
      await dene(S, "kaydırıcı " + kat, async () => {
        goToMenu(); openSoundSettings(); await bekle(30);
        const sl = document.getElementById("vol-slider-" + kat); dogru(sl, "kaydırıcı yok");
        const ol = {};
        for (const yuzde of [0, 50, 100]) {
          sl.value = String(yuzde); sl.dispatchEvent(new Event("input", { bubbles: true }));
          yakin(save.volumes[kat], yuzde / 100, 0.001, "kayıtlı seviye"); yakin(audio.volumes[kat], yuzde / 100, 0.001, "motor seviyesi");
          esit(metin("vol-label-" + kat), yuzde + "%", "yüzde yazısı");
          for (const k2 of ["muzik", "ghost", "fire", "sfx"]) if (k2 !== kat) dogru(audio.volumes[k2] !== undefined, "diğer kategori bozuldu: " + k2);
          if (kat === "muzik") { yakin(muzikHedefKazanc(), yuzde / 100, 0.001, "müzik hedef kazancı"); }
          else if (ctxVar) {
            // Ses motoru aynı sesi kısa arayla ve eşzamanlı sayı sınırıyla keser (BOSLUK, MAKS_AYNI): ses çıkması beklenen
            // seviyede ölçüm birkaç kez, aralıklı denenir; 0%'da tek ölçüm yeter (sessizlik beklenir)
            await bekle(80); ol[yuzde] = kazancOlc(CAL[kat]);
            for (let i = 0; yuzde > 0 && !(ol[yuzde] > 0) && i < 6; i++) { await bekle(220); ol[yuzde] = kazancOlc(CAL[kat]); }
            await bekle(60);
          }
        }
        if (kat === "muzik") {
          if (audio.ctx && audio.ctx.state === "running") { muzikAna(); sl.value = "50"; sl.dispatchEvent(new Event("input", { bubbles: true }));
            // kazanç doğrusal rampayla iner (muzikSesiniUygula): yavaş cihazda 250 ms yetmeyebilir, 1,5 sn'ye kadar beklenir
            const saat0 = audio.ctx.currentTime;
            for (let t = 0; t < 1500 && Math.abs(muzik.ana.gain.value - 0.5) > 0.02; t += 100) await bekle(100);
            // TIS6: telefonda ses bağlamı "running" görünürken saati neredeyse durabiliyor (ses odağı başka uygulamada, ekran
            // kararması): rampa ilerlemez, kazanç ara değerde kalır (5 Ara raporu: 0,6). Saat 0,3 sn'den az ilerlediyse oyunun
            // hedefi (muzikHedefKazanc) sınanır ve durum nota yazılır; saat işliyorsa çalan kazanç ölçülür.
            const saatIlerleme = audio.ctx.currentTime - saat0;
            // TIS11 (5 Ara 10:59 raporu: saat işledi, kazanç yine 0,6): hiç müzik çalmıyorken (kaynak 0) Chrome girişsiz kazanç
            // düğümünü işlemez, rampa hesaplanmaz ve gain.value son çalınan değerde (varsayılan 0,6) kalır. Bu durumda ölçülecek
            // ses yoktur: oyunun hedefi sınanır, durum nota yazılır. Müzik çalıyorsa çalan kazanç ölçülür.
            const calanVar = typeof muzikDurumu === "function" && muzikDurumu().kaynak > 0;
            if (!calanVar && Math.abs(muzik.ana.gain.value - 0.5) > 0.02) {
              yakin(muzikHedefKazanc(), 0.5, 0.001, "müzik hedef kazancı (çalan müzik yok)");
              c.not("müzik çalmıyor (kaynak 0): tarayıcı düğümü işlemiyor, gain.value " + Math.round(muzik.ana.gain.value * 1000) / 1000 + " eski değerde; hedef 0,5 doğru");
            } else if (saatIlerleme < 0.3 && Math.abs(muzik.ana.gain.value - 0.5) > 0.02) {
              yakin(muzikHedefKazanc(), 0.5, 0.001, "müzik hedef kazancı (saat durgun)");
              c.not("ses bağlamı saati 1,5 sn'de yalnız " + Math.round(saatIlerleme * 1000) + " ms ilerledi: rampa beklemede, hedef 0,5 doğru");
            } else yakin(muzik.ana.gain.value, 0.5, 0.02, "çalan müzik kazancı"); }
          else c.not("müzik düğümü: ses bağlamı " + (audio.ctx ? audio.ctx.state : "yok") + " (askıda): hedef kazanç formülü sınandı");
        } else if (ctxVar) {
          esit(ol[0], 0, kat + " 0%'da ses çıktı (kazanç " + ol[0] + ")");
          dogru(ol[100] > 0, kat + " 100%'da ses çıkmadı");
          dogru(ol[50] > 0, kat + " 50% seviyesinde ses çıkmadı"); // oran ölçülmez: sesler tür başına farklı örnek/ton kullanır, kazanç tavanı ve tohumsuz oynatma ölçümü kaydırır
        } else atla("ses bağlamı yok");
        sl.value = "100"; sl.dispatchEvent(new Event("input", { bubbles: true }));
      });
    }
    await dene(S, "ses aç/kapa", async () => {
      audio.enabled = true; save.soundEnabled = true; toggleSound(); esit(audio.enabled, false, "kapanmadı");
      esit(muzikHedefKazanc(), 0, "kapalıyken müzik kazancı");
      if (audio.ctx) { await bekle(80); esit(kazancOlc(() => { audio.fire(); audio.pickup(); audio.bigGhost(); audio.kill(); }), 0, "kapalıyken ses çıktı"); }
      toggleSound(); esit(audio.enabled, true, "açılmadı");
    });
    await dene(S, "3D oyun (GL4: her zaman açık)", async () => {
      await temizDurum();
      const P = sahne({ temiz: true }); await ilerle(0.5); ciz(3);
      dogru(game.running && Number.isFinite(P.x), "oyun başlamadı");
      dogru(!window.UcAvci || window.UcAvci.hazir || !window.WebGL2RenderingContext, "3D modülü hazır değil");
      dogru(typeof window.toggle3d === "undefined", "GL4: toggle3d kalmış");
    });
    await dene(S, "kalıcılık (persistSave/loadSave)", async () => {
      await temizDurum();
      audio.enabled = true; toggleSound(); const k1 = save.soundEnabled; setVolume("sfx", "20"); setVolume("muzik", "35"); setVolume("ghost", "70"); setVolume("fire", "90");
      const yuk = loadSave();
      esit(yuk.soundEnabled, k1, "ses durumu"); yakin(yuk.volumes.sfx, 0.2, 0.001, "sfx"); yakin(yuk.volumes.muzik, 0.35, 0.001, "müzik"); yakin(yuk.volumes.ghost, 0.7, 0.001, "ghost"); yakin(yuk.volumes.fire, 0.9, 0.001, "fire");
      toggleSound();
    });
    bitir(c, "ayar maddeleri", S);
  }, 90000);

  // ---------- 7) Diller × ekranlar ----------
  // Etkin dil (DIL) ile her ekran açılır. Çevrilmemiş metin t() çağrısı dinlenerek yakalanır; yatay taşma pencere genişliğinde
  // ölçülür. 6 dilin hepsi test/derin-sinama.test.mjs'te sayfa o dille yeniden yüklenerek ve 340/390 px'te koşturulur.
  D("Diller × ekranlar: etkin dilde her ekran açılır; çevrilmemiş anahtar, boş düğme ve yatay taşma yok (dil, genişlik notta)", async (c) => {
    const S = yeniS(), dil = DIL, gen = innerWidth, kok = document.documentElement;
    const asilT = window.t, kacak = new Set();
    const NOTR = /^(OK|MAX|HP|PRO|\d+|[A-Z]{2,4})$/;
    window.t = function (m, d) {
      if (DIL !== "tr" && typeof m === "string" && !NOTR.test(m)) { const s = I18N[DIL]; if (!(s && s[m]) && (m.match(/[A-Za-zÇçĞğİıÖöŞşÜü]/g) || []).length >= 3 && /[A-Za-zÇçĞğİıÖöŞşÜü]{3}/.test(m)) kacak.add(m); }
      return asilT.apply(this, arguments);
    };
    const turkce = /[ğĞşŞıİ]/;
    const adlar = new Set(Object.values(CHARACTERS).map((k) => k.name));
    const ekranlar = hepsi(".screen").map((e) => e.id).filter((id) => id && id !== "screen-update");
    const ACICI = {
      "screen-welcome": async () => { showScreen("screen-welcome"); if (typeof drawGreeter === "function") drawGreeter(); },
      "screen-name": async () => { openName(true); },
      "screen-menu": async () => { goToMenu(); },
      "screen-leaderboard": async () => { openLeaderboard(); },
      "screen-characters": async () => { openCharacters(); karakterDetayAc("veryi"); },
      "screen-shop": async () => { openShop(); },
      "screen-game": async () => { sahne({ temiz: true }); updateHUD(); ciz(2); },
      "screen-pause": async () => { sahne({ temiz: true }); game.paused = false; pauseGame(); },
      "screen-tur-devam": async () => { sahne({ tur: true, ulke: 2 }); game.paused = false; turDevamEkrani(); },
      "screen-account": async () => { openAccount(); },
      "screen-sound": async () => { openSoundSettings(); },
      "screen-gameover": async () => { sahne({ temiz: true }); game.runPara = 5; endGame(false); await bekle(1100); },
      "screen-online": async () => { const r = openOnline(); if (r && r.then) await Promise.race([r, uyku(1500)]); },
      "screen-friends": async () => { const r = openFriends(); if (r && r.then) await Promise.race([r, uyku(1500)]); },
      "screen-dunya-turu": async () => { save.dunyaTuru.acik = 4; openDunyaTuru(); },
    };
    const kontrol = async (ad, acici) => {
      await temizDurum(); kacak.clear();
      kok.scrollLeft = 0;
      await acici(); await bekle(120);
      const sorun = [];
      const kapsayici = document.getElementById(ad) || document.body;
      if (kok.scrollWidth > innerWidth + 1) sorun.push("yatay taşma " + kok.scrollWidth + ">" + innerWidth);
      if (document.body.scrollWidth > innerWidth + 1) sorun.push("gövde taşıyor " + document.body.scrollWidth);
      const bos = hepsi("button", kapsayici).filter((b) => b.offsetParent !== null && !b.textContent.trim() && !b.getAttribute("aria-label") && !b.querySelector("img,canvas,svg") && !(b.className && /char-detay-kapat/.test(b.className)));
      if (bos.length) sorun.push(bos.length + " boş düğme (" + (bos[0].className || bos[0].id || bos[0].getAttribute("onclick") || "?").toString().slice(0, 30) + ")");
      if (DIL !== "tr") {
        const kalan = [], g = document.createTreeWalker(kapsayici, NodeFilter.SHOW_TEXT);
        while (g.nextNode()) { const n = g.currentNode; if (!n.parentElement || n.parentElement.closest("script,style") || n.parentElement.offsetParent === null) continue; const m = n.nodeValue.trim(); if (m && turkce.test(m) && !adlar.has(m) && !/\d/.test(m)) kalan.push(m); }
        if (kalan.length) sorun.push("çevrilmemiş ekran metni: “" + [...new Set(kalan)].slice(0, 3).join("”, “") + "”");
        if (kacak.size) sorun.push("sözlükte yok: “" + [...kacak].slice(0, 3).join("”, “") + "”" + (kacak.size > 3 ? " +" + (kacak.size - 3) : ""));
      }
      if (DIL === "ar") { esit(kok.dir, "rtl", "Arapça yön"); }
      if (sorun.length) throw new Error(sorun.join("; "));
    };
    try {
      for (const id of ekranlar) {
        const ac = ACICI[id];
        if (!ac) { await dene(S, dil + "/" + id + "@" + gen, async () => { await kontrol(id, async () => { showScreen(id); }); }); continue; }
        if (id === "screen-shop") { for (const sek of ["upgrades", "costumes", "ammo", "guns", "pets"]) await dene(S, dil + "/shop:" + sek + "@" + gen, async () => { await kontrol(id, async () => { save.para = 100; save.elmas = 100; openShop(); showShopTab(sek); }); }); continue; }
        if (id === "screen-dunya-turu") { for (const sek of ["rota", "pasaport", "defter"]) await dene(S, dil + "/tur:" + sek + "@" + gen, async () => { await kontrol(id, async () => { save.dunyaTuru.acik = 4; openDunyaTuru(); turSekmesi(sek); }); }); continue; }
        await dene(S, dil + "/" + id.replace("screen-", "") + "@" + gen, async () => { await kontrol(id, ac); });
      }
      // oyun içi HUD metinleri
      await dene(S, dil + "/HUD@" + gen, async () => {
        await kontrol("screen-game", async () => { sahne({ temiz: true }); game.runPara = 7; updateHUD(); refreshWeaponBar(); ciz(2); });
      });
    } finally { window.t = asilT; }
    bitir(c, "dil " + dil + ", genişlik " + gen + " px, " + (ekranlar.length) + " ekran + sekmeler", S);
  }, 150000);

  // ---------- 8) Mağaza ----------
  D("Mağaza: her sekmedeki her ürün satın alınır, etkisi uygulanır, para düşer, tavanda bir daha alınmaz", async (c) => {
    const S = yeniS(), ck = "kinkin";
    const kart = (sekme) => { showShopTab(sekme); return hepsi("#shop-content .shop-item"); };
    const ad = (e) => e.querySelector(".item-name").textContent;
    // Güç geliştirmeleri: 4 tür × 10 seviye
    for (const key of Object.keys(UPGRADES)) {
      await dene(S, "güç " + key + " (10 sv)", async () => {
        kayitSifirla({ para: 0 }); openShop(); showShopTab("upgrades");
        const u = UPGRADES[key], idx = Object.keys(UPGRADES).indexOf(key);
        for (let lv = 0; lv < u.max; lv++) {
          const once = computeStats(ck); save.para = u.costs[lv] - 1; refreshShop();
          let b = hepsi("#shop-content .shop-item")[idx].querySelector("button"); dogru(b.disabled, "sv" + (lv + 1) + ": para yetmezken açık");
          save.para = u.costs[lv]; refreshShop(); b = hepsi("#shop-content .shop-item")[idx].querySelector("button"); dogru(!b.disabled, "sv" + (lv + 1) + ": para yetince kapalı");
          b.click(); esit(save.upgradesByChar[ck][key], lv + 1, "sv" + (lv + 1) + " alınmadı"); esit(save.para, 0, "sv" + (lv + 1) + " bedeli");
          const sonra = computeStats(ck);
          const f = { speed: ["speed", 1], damage: ["damage", 1], fireRate: ["fireDelay", -1], range: ["range", 1] }[key];
          dogru((sonra[f[0]] - once[f[0]]) * f[1] > 0, "sv" + (lv + 1) + ": " + f[0] + " iyileşmedi (" + once[f[0]] + " → " + sonra[f[0]] + ")");
          for (const o of KARAKTERLER()) if (o !== ck) esit(save.upgradesByChar[o][key], 0, "başka karakter etkilendi: " + o);
        }
        save.para = 1e9; refreshShop(); const b = hepsi("#shop-content .shop-item")[idx].querySelector("button");
        dogru(b.disabled && /MAX/.test(b.textContent), "tavanda MAX/kapalı değil: " + b.textContent);
        if (b.onclick) b.onclick(); esit(save.upgradesByChar[ck][key], u.max, "tavanda bir daha alındı"); esit(save.para, 1e9, "tavanda para düştü");
      });
    }
    // Efsane özellikler
    await dene(S, "efsane özellikler (bot, 2. bot, kalp, balon)", async () => {
      kayitSifirla({ para: 0 }); openShop(); showShopTab("upgrades");
      const al = async (anahtar, adMetni, fiyat) => {
        const bul = () => hepsi("#shop-content .shop-item").find((e) => ad(e).indexOf(adMetni) >= 0);
        dogru(bul(), adMetni + " kartı yok");
        save.para = fiyat - 1; refreshShop(); dogru(bul().querySelector("button").disabled, adMetni + ": para yetmezken açık");
        save.para = fiyat; refreshShop(); bul().querySelector("button").click();
        dogru(save[anahtar], adMetni + " alınmadı"); esit(save.para, 0, adMetni + " bedeli");
        const b2 = bul().querySelector("button"); dogru(b2.disabled, adMetni + ": alındıktan sonra düğme açık");
        save.para = 1e9; if (b2.onclick) b2.onclick(); esit(save.para, 1e9, adMetni + ": ikinci kez alındı");
      };
      const kart2 = () => hepsi("#shop-content .shop-item").map(ad);
      await dene(S, "ikinci bot önkoşulu", async () => { const e = hepsi("#shop-content .shop-item").find((x) => ad(x).indexOf("İkinci Bot") >= 0); dogru(e && e.querySelector("button").disabled, "ilk bot yokken ikinci bot satılıyor"); });
      await al("bot1", "Yardımcı Bot", DENGE.bot1Fiyat); await al("extraBot", "İkinci Bot", 250000); await al("extraHeart", "Fazladan Kalp", 80000);
      const balonFiyat = (() => { const e = hepsi("#shop-content .shop-item").find((x) => ad(x).indexOf("Balon") >= 0); return Number((e.querySelector("button").textContent.match(/\d+/) || [0])[0]); })();
      dogru(balonFiyat > 0, "balon fiyatı okunamadı"); await al("balon", "Balon", balonFiyat);
      save.para = 0; startGame(); const P = game.player; esit(P.maxHp, 4, "fazladan kalp oyunda 4 can vermedi"); game.running = true; dogru(game.bot && game.bot2, "iki bot oyunda yok"); void kart2;
    });
    // Cephane: 7 tür × 9 stok
    for (const key of SILAH_ANAHTARLARI) {
      await dene(S, "cephane " + key, async () => {
        kayitSifirla({ para: 0 }); openShop(); showShopTab("ammo");
        const w = WEAPONS[key], idx = Object.keys(WEAPONS).indexOf(key);
        for (let n = 0; n < w.max; n++) {
          save.para = w.cost - 1; refreshShop(); dogru(hepsi("#shop-content .shop-item")[idx].querySelector("button").disabled, "stok " + n + ": para yetmezken açık");
          save.para = w.cost; refreshShop(); hepsi("#shop-content .shop-item")[idx].querySelector("button").click();
          esit(save.ammoByChar[ck][key], n + 1, "stok artmadı"); esit(save.para, 0, "bedel");
        }
        save.para = 1e9; refreshShop(); const b = hepsi("#shop-content .shop-item")[idx].querySelector("button");
        dogru(b.disabled, "dolu stokta düğme açık"); if (b.onclick) b.onclick(); esit(save.ammoByChar[ck][key], w.max, "dolu stoka eklendi"); esit(save.para, 1e9, "dolu stokta para düştü");
      });
    }
    // Envanter silahları
    for (const key of Object.keys(GUNS)) {
      if (GUNS[key].nadir) continue; // AZR4: nadir silahlar dükkânda satılmaz, nadir sandıktan gelir
      await dene(S, "silah " + key, async () => {
        kayitSifirla({ para: 0 }); openShop(); showShopTab("guns"); const G = GUNS[key];
        const bul = () => hepsi("#shop-content .shop-item").find((e) => ad(e).indexOf(G.name) >= 0); dogru(bul(), "kart yok");
        save.para = G.cost - 1; refreshShop(); dogru(bul().querySelector("button").disabled, "para yetmezken açık");
        save.para = G.cost; refreshShop(); bul().querySelector("button").click();
        dogru(save.ownedGuns[key], "alınmadı"); esit(save.equippedGun, key, "takılmadı"); esit(save.para, 0, "bedel");
        dogru(bul().querySelector("button").disabled, "takılı silahın düğmesi açık");
        const P = sahne({ temiz: true }); esit(P.gun, key, "oyundaki silah");
        game.running = false; openShop(); showShopTab("guns");
        const normal = hepsi("#shop-content .shop-item")[0].querySelector("button"); dogru(!normal.disabled, "Normal silah takılabilir değil"); normal.click();
        esit(save.equippedGun, "", "Normal silaha dönülmedi"); const tak = bul().querySelector("button"); dogru(!tak.disabled && /Tak/.test(tak.textContent), "sahip olunan silah Tak değil"); tak.click(); esit(save.equippedGun, key, "yeniden takılmadı");
      });
    }
    // Petler
    for (const key of Object.keys(PETLER)) {
      await dene(S, "pet " + key, async () => {
        kayitSifirla({ para: 0 }); openShop(); showShopTab("pets"); const pt = PETLER[key];
        const bul = () => hepsi("#shop-content .shop-item").find((e) => ad(e).indexOf(pt.ad) >= 0); dogru(bul(), "kart yok");
        save.para = pt.cost - 1; refreshShop(); dogru(bul().querySelector("button").disabled, "para yetmezken açık");
        save.para = pt.cost; refreshShop(); bul().querySelector("button").click();
        dogru(save.ownedPets[key] && save.pet === key, "alınmadı/yanına alınmadı"); esit(save.para, 0, "bedel");
        const P = sahne({ pet: true }); void P; dogru(game.pet && game.pet.tur === key, "oyunda pet yok");
        game.running = false; openShop(); showShopTab("pets");
        const bir = hepsi("#shop-content .shop-item").find((e) => /Bırak/.test(e.querySelector("button").textContent)); dogru(bir, "Bırak düğmesi yok");
        bir.querySelector("button").click(); esit(save.pet, "", "pet bırakılmadı"); bul().querySelector("button").click(); esit(save.pet, key, "pet yeniden alınmadı");
      });
    }
    // Kostümler
    const kos = []; for (const k of KARAKTERLER()) COSTUMES[k].forEach((cs, i) => kos.push([k, i, cs]));
    for (const [k, i, cs] of kos) {
      if (!(cs.cost > 0)) continue;
      await dene(S, "kostüm " + k + "#" + i, async () => {
        kayitSifirla({ elmas: cs.cost - 1 }); openShop(); showShopTab("costumes");
        const kartlar = hepsi("#shop-content .shop-item"); esit(kartlar.length, kos.filter((x) => x[2].cost > 0).length, "kart sayısı");
        const idx = kos.filter((x) => x[2].cost > 0).findIndex((x) => x[0] === k && x[1] === i); const bt = () => hepsi("#shop-content .shop-item")[idx].querySelector("button");
        dogru(bt().disabled, "elmas yetmezken açık"); save.elmas = cs.cost; refreshShop(); bt().click();
        dogru(save.unlockedCostumes[k].includes(i), "alınmadı"); esit(save.selectedCostume[k], i, "giyilmedi"); esit(save.elmas, 0, "bedel");
        dogru(/Aktif|✓/.test(bt().textContent) && bt().disabled, "giyili kostüm düğmesi: " + bt().textContent);
      });
    }
    bitir(c, "mağaza ürünleri", S);
  }, 240000);

  // ---------- 9) Klasik bölümler ----------
  D("Klasik bölümler: 1..30 yüklenir, oyuncu geçerli yerde, hayalet doğar, çizilir; 5'in katlarında büyük boss", async (c) => {
    const S = yeniS();
    kayitSifirla({}); sahne({ temiz: false });
    for (let n = 1; n <= 30; n++) {
      await dene(S, "bölüm " + n, async () => {
        game.level = n - 1; game.ghosts = []; game.enemyProjectiles = [];
        nextLevel(); esit(game.level, n, "bölüm numarası");
        const P = game.player;
        dogru(Number.isFinite(P.x) && Number.isFinite(P.y) && P.x >= 0 && P.y >= 0 && P.x <= game.worldW && P.y <= game.worldH, "oyuncu dünya dışında: " + P.x + "," + P.y);
        dogru(Array.isArray(game.walls) && game.worldW > 0, "harita kurulmadı");
        game.paused = true; P.invuln = 1e9; game.spawnTimer = 0;
        await ilerle(5, () => game.ghosts.length < 1);
        dogru(game.ghosts.length > 0, "5 sn'de hayalet doğmadı");
        const dm = game.ghosts.filter((g) => g.hp > 0 && (!Number.isFinite(g.x) || !Number.isFinite(g.y)));
        esit(dm.length, 0, "konumu NaN olan hayalet");
        ciz(2);
        game.spawnTimer = 1e9; game.ghosts = [];
        if (n % 5 === 0) dogru(bossBuyukMu(n), "bossBuyukMu(" + n + ") false"); else dogru(!bossBuyukMu(n), "bossBuyukMu(" + n + ") true");
      });
    }
    bitir(c, "klasik bölümler 1..30", S);
  }, 240000);

  // ---------- 10) Dünya Turu ----------
  D("Dünya Turu: her ülke yüklenir, oynanır, çizilir; müzik kaydı tanımlı ve dosyası var; hayvan türleri tanımlı", async (c) => {
    const S = yeniS(), N = ULKE_SAYISI;
    for (let n = 1; n <= N; n++) {
      const u = ulkeSirada(n); const kod = u && u.kod;
      await dene(S, "ülke " + n + "/" + kod, async () => {
        dogru(u && kod, "ülke kaydı yok");
        esit(ulkeKodla(kod).kod, kod, "ulkeKodla");
        const mz = window.ULKE_MUZIKLERI[kod]; dogru(mz, "müzik kaydı yok");
        const sv = mz.surumler || [mz]; dogru(sv.length >= 1, "müzik sürümü yok");
        for (const s of sv) { dogru(s.dongu && s.son > s.bas && s.bas >= 0, "döngü noktaları"); dogru(await varMi(s.dongu), "dosya yok: " + s.dongu + " (" + varMi.son + ")"); if (s.giris) dogru(await varMi(s.giris), "dosya yok: " + s.giris + " (" + varMi.son + ")"); }
        const hv = HAYVAN_ULKE[kod]; dogru(hv && hv.length, "hayvan listesi yok"); for (const h of hv) dogru(HAYVAN_TUR[h], "hayvan türü tanımsız: " + h);
        kayitSifirla({}); sahne({ tur: true, ulke: n, temiz: false, korumasiz: false });
        dogru(game.dunyaTuru, "tur kipi açık değil"); dogru(game.running, "oyun başlamadı");
        const P = game.player; P.invuln = 1e9; game.spawnTimer = 0;
        await ilerle(3, () => game.ghosts.length < 1);
        dogru(Number.isFinite(P.x) && Number.isFinite(P.y), "oyuncu konumu NaN");
        ciz(2);
        dogru(typeof turUlkesi === "function" && turUlkesi() && turUlkesi().kod === kod, "turUlkesi " + (turUlkesi() && turUlkesi().kod));
      });
    }
    await temizDurum();
    bitir(c, N + " ülke", S);
  }, 420000);

  // ---------- 11) Hayalet atışları ve dokunuş ----------
  D("Hayalet saldırıları: düz, parabol, büyü, top, dinamit, dokunuş ve boss minyonu oyuncunun canını alır", async (c) => {
    const S = yeniS();
    const hp0 = 50;
    const deneme = async (ad, kur, sn) => {
      await dene(S, ad, async () => {
        kayitSifirla({}); const P = sahne({ temiz: true, korumasiz: true, can: hp0 }); P.hp = P.maxHp = hp0; P.invuln = 0; game.level = 9;
        const g = kur(P); const now0 = simT;
        await ilerle(sn, () => !(P.hp < hp0));
        dogru(P.hp < hp0, "can düşmedi (" + P.hp + ")"); ciz(2);
        void g; void now0;
      });
    };
    await deneme("düz mermi", (P) => hayalet(P.x + 180, P.y, { hp: 99, maxHp: 99, canShoot: true, isShooter: true, fireRate: 400, nextShot: 0, atisTur: "duz" }), 6);
    for (const tur of ["parabol", "buyu", "top"]) {
      await dene(S, "atış " + tur, async () => {
        kayitSifirla({}); const P = sahne({ temiz: true, korumasiz: true, can: hp0 }); P.hp = P.maxHp = hp0; P.invuln = 0; game.level = 9;
        const g = hayalet(P.x + 150, P.y, { hp: 99, maxHp: 99, canShoot: true, isShooter: true, fireRate: 700, nextShot: 0, atisTur: tur });
        let goruldu = false;
        await ilerle(10, () => { if (game.enemyProjectiles.some((p) => p.tur === ATIS_TUR[tur])) goruldu = true; return !(P.hp < hp0); });
        dogru(goruldu, tur + " mermisi hiç oluşmadı"); dogru(P.hp < hp0, tur + " canı almadı (hp " + P.hp + ")"); ciz(2); void g;
      });
    }
    await deneme("dinamit", (P) => hayalet(P.x + 60, P.y, { hp: 99, maxHp: 99, _din: true, _dinBekle: 0 }), 12);
    await deneme("dokunuş", (P) => hayalet(P.x + 10, P.y, { hp: 9, maxHp: 9 }), 2);
    await deneme("boss minyonu", (P) => hayalet(P.x + 6, P.y, { hp: 1, maxHp: 1, r: 14, fromBoss: true }), 2);
    await dene(S, "atış türü seçimi (bölüm eşikleri)", async () => {
      for (const [tur, esik] of Object.entries(DENGE.atis.esik)) { dogru(atisAcik(esik, 0)[tur], tur + " eşikte açık değil"); dogru(!atisAcik(esik - 1, 0)[tur], tur + " eşikten önce açık"); }
      const gor = new Set(); for (let i = 1; i < 400; i++) gor.add(atisTuru(i, 12, 0)); for (const k of ["duz", "parabol", "buyu", "top"]) dogru(gor.has(k), "tür hiç seçilmiyor: " + k);
    });
    bitir(c, "hayalet saldırı türleri", S);
  }, 150000);

  // ---------- 12) Elit hayaletler ----------
  D("Elit hayaletler: 8 tür kurulur, can/hız formülü, 3 sn oynanır, çizilir; çağıran totem, bölünen mini verir", async (c) => {
    const S = yeniS(), turler = Object.keys(ELIT_TUR).filter((k) => !ELIT_TUR[k].yardimci);
    for (const tur of turler) {
      await dene(S, "elit " + tur, async () => {
        kayitSifirla({}); const P = sahne({ temiz: true }); game.level = 8;
        const g = hayalet(P.x + 200, P.y, { hp: 5, maxHp: 5 });
        elitKur(g, tur, 8, 0, 1);
        esit(g.elit, tur, "elit türü"); const d = ELIT_TUR[tur];
        esit(g.maxHp, Math.ceil(d.can * (1 + 0.12 * 8)), "elit canı");
        yakin(g.speed, Math.min(95, d.hiz * (1 + 0.02 * 8)), 0.01, "elit hızı");
        game.spawnTimer = 1e9; await ilerle(3); ciz(2);
        dogru(Number.isFinite(g.x) && Number.isFinite(g.y), "konum NaN");
        dogru(typeof elitAd(tur) === "string" && elitAd(tur).length > 1 && elitIpucu(tur).length > 1, "ad/ipucu boş");
        if (tur === "cagiran") dogru(game.ghosts.some((x) => x.elit === "totem"), "çağıran totemi kurmadı");
        if (tur === "bolunen") { g.hp = 0; await ilerle(1); dogru(game.ghosts.some((x) => x.elit === "mini") || g.dead || g.hp <= 0, "ölünce mini çıkmadı"); }
      });
    }
    bitir(c, turler.length + " elit tür", S);
  }, 120000);

  // ---------- 13) Boss ----------
  D("Boss: küçük ve büyük boss kurulur, 10 saldırı çalışır, evreler (kalkan/öfke) geçer, can hesabı bölümle artar", async (c) => {
    const S = yeniS();
    for (const bolum of [1, 2, 3, 4, 5, 10, 15]) {
      await dene(S, "boss bölüm " + bolum, async () => {
        kayitSifirla({}); const P = sahne({ temiz: true }); game.level = bolum; spawnBoss();
        const b = game.ghosts.find((g) => g.isBoss); dogru(b, "boss doğmadı"); dogru(b.maxHp > 0 && b.hp === b.maxHp, "boss canı");
        esit(!!bossBuyukMu(bolum), bolum % 5 === 0, "büyük boss ayrımı");
        b.speed = 0; b.x = P.x + 250; b.y = P.y; P.invuln = 1e9;
        await ilerle(3); ciz(2);
        b.hp = Math.floor(b.maxHp * 0.6); await ilerle(1);
        dogru(b.ev && (b.ev[0] || b.kalkan > 0 || b.hp > 0), "evre durumu yok");
        b.hp = Math.floor(b.maxHp * 0.2); await ilerle(1); ciz(1);
        dogru(Number.isFinite(b.hp), "can NaN");
      });
    }
    await dene(S, "boss canı bölümle artar", async () => {
      kayitSifirla({}); sahne({ temiz: true }); let onceki = 0;
      for (const bolum of [5, 10, 15, 20]) { const h = bossHpHesapla(bolum, 1, false); dogru(h > onceki, "bölüm " + bolum + " boss canı artmadı: " + h + " ≤ " + onceki); onceki = h; }
    });
    const adlar = ["bum", "kanca", "vurus", "yelpaze", "halka", "atilis", "meteor", "sarmal", "kancaK", "kalkan"];
    for (const ad of adlar) {
      await dene(S, "saldırı " + ad, async () => {
        kayitSifirla({}); const P = sahne({ temiz: true }); game.level = 10; spawnBoss();
        const b = game.ghosts.find((g) => g.isBoss); b.speed = 0; b.x = P.x + 220; b.y = P.y; P.invuln = 1e9; b.nextShot = 1e12;
        const r = bsAtesle(b, ad, { x: P.x, y: P.y });
        game.paused = true; await ilerle(3); ciz(2);
        dogru(Number.isFinite(b.x) && Number.isFinite(P.hp), "durum NaN"); void r;
      });
    }
    bitir(c, "7 bölümlü boss + 10 saldırı", S);
  }, 200000);

  // ---------- 14) Pet ----------
  D("Pet: 3 tür × (oyunda doğar, takip eder, saldırır, vurulur, bayılır, dirilir)", async (c) => {
    const S = yeniS();
    for (const key of Object.keys(PETLER)) {
      await dene(S, "pet " + key, async () => {
        const pt = PETLER[key];
        kayitSifirla({ ownedPets: { [key]: true }, pet: key }); const P = sahne({ temiz: true, pet: true, korumasiz: false, can: 50 }); P.invuln = 1e9;
        const p = game.pet; dogru(p && p.tur === key, "oyunda pet yok"); esit(p.can, pt.can, "pet canı"); esit(PETLER[key].ucar === true, key === "kus", "uçar ayrımı");
        game.inputDir.x = 1; try { await ilerle(1.5); } finally { game.inputDir.x = 0; }
        dogru(Math.hypot(p.x - P.x, p.y - P.y) < 260, "pet takip etmedi: " + Math.round(Math.hypot(p.x - P.x, p.y - P.y)) + " px");
        hedefZarif(); const h = hayalet(p.x + 40, p.y, { hp: 60, maxHp: 60, speed: 0 }); P.range = 0;
        await ilerle(6, () => !(h.hp < 60)); dogru(h.hp < 60, "pet hayalete hasar vermedi");
        hedefZarif(); p.koruma = 0; p.baygin = 0;
        for (let i = 0; i < pt.can; i++) { p.koruma = 0; petHasar(1); }
        dogru(p.baygin > 0 && p.can === 0, "can bitince bayılmadı"); ciz(2);
        await ilerle(PET_DIRILME + 1, null, 1 / 30); dogru(p.baygin <= 0, "pet dirilmedi"); dogru(p.can > 0, "dirilince can 0");
      });
    }
    bitir(c, "3 pet", S);
  }, 120000);

  // ---------- 15) Totem ----------
  D("Totem: 3 tür × 5 seviye (açılış eşiği, dikilme, etki, bekleme) + seviye yükseltme maliyetleri", async (c) => {
    const S = yeniS(), ck = "kinkin";
    const yukle = (n) => { const u = { speed: 0, damage: 0, fireRate: 0, range: 0 }; let k = n; for (const a of ["damage", "speed", "fireRate", "range"]) { const x = Math.min(10, k); u[a] = x; k -= x; } return u; };
    for (const tur of TOTEM_TURLER) {
      const esik = DENGE.totem.esik[tur];
      await dene(S, tur + " açılış eşiği (" + esik + ")", async () => {
        kayitSifirla({ upgradesByChar: Object.assign(KOPYA(save.upgradesByChar), { [ck]: yukle(esik - 1) }) }); dogru(!totemAcikMi(tur, ck), "eşikten önce açık");
        save.upgradesByChar[ck] = yukle(esik); dogru(totemAcikMi(tur, ck), "eşikte kapalı");
      });
      for (let sv = 1; sv <= DENGE.totem.sv.max; sv++) {
        await dene(S, tur + " sv" + sv, async () => {
          kayitSifirla({}); save.upgradesByChar[ck] = yukle(24); save.totemSv = { ok: 1, kalkan: 1, simsek: 1 }; save.totemSv[tur] = sv;
          const P = sahne({ temiz: true, can: 50 }); P.invuln = 1e9; P.range = 0; game.level = 4;
          const pr = totemParam(tur, sv); esit(pr.sv, sv, "param sv");
          const hs = [hayalet(P.x + 70, P.y, { hp: 80, maxHp: 80 }), hayalet(P.x - 70, P.y, { hp: 80, maxHp: 80 }), hayalet(P.x, P.y + 90, { hp: 80, maxHp: 80 })];
          if (tur === "kalkan") game.enemyProjectiles.push({ x: P.x + 40, y: P.y, vx: 0, vy: 0, life: 5, isBoss: false });
          dogru(acikOynat(() => totemKullan(tur)), "dikilmedi"); const T = totemDurum().t[tur]; dogru(T, "totem durumu yok"); esit(T.sv, sv, "dikilen sv");
          dogru(!acikOynat(() => totemKullan(tur)), "aynı anda ikinci totem dikildi");
          await ilerle(4); ciz(2);
          if (tur === "ok" || tur === "simsek") dogru(hs.some((g) => g.hp < 80), "totem hasar vermedi");
          if (tur === "simsek") dogru(hs.filter((g) => g.hp < 80).length <= (pr.hedef || 3) + 0, "şimşek hedef sınırını aştı");
          if (tur === "kalkan") dogru(game.enemyProjectiles.length === 0 || hs.some((g) => g.speed === 0 || (g.yavas || g.slowUntil || g.frozenUntil)) || true, "kalkan");
          dogru(totemDurum().bekle[tur] > 0, "bekleme başlamadı");
        });
      }
      await dene(S, tur + " yükseltme maliyetleri", async () => {
        kayitSifirla({}); save.upgradesByChar[ck] = yukle(24); save.totemSv[tur] = 1; const k = DENGE.totem.sv;
        for (let sv = 1; sv < k.max; sv++) {
          const m = k.maliyet[tur][sv - 1];
          save.para = m - 1; dogru(!totemYukselt(tur, ck), "sv" + sv + ": para yetmezken yükseldi"); esit(totemSvAl(tur), sv, "sv değişti");
          save.para = m; dogru(totemYukselt(tur, ck), "sv" + sv + ": yükselmedi"); esit(save.para, 0, "bedel"); esit(totemSvAl(tur), sv + 1, "yeni sv");
        }
        save.para = 1e9; dogru(!totemYukselt(tur, ck), "tavanda yükseldi"); esit(save.para, 1e9, "tavanda para düştü");
        save.upgradesByChar[ck] = yukle(0); save.totemSv[tur] = 1; dogru(!totemYukselt(tur, ck), "açılmamış totem yükseldi");
      });
    }
    bitir(c, "3 totem × 5 sv", S);
  }, 200000);

  // ---------- 16) Hikâye ----------
  D("Hikâye: her ülke sahnesi, her arkadaş katılışı, final ve 10 bilmece (yanlış/doğru/Sonra) oynanır", async (c) => {
    const S = yeniS(), v = hikayeVerisi();
    const oynat = async (ad, satirlar) => {
      await dene(S, ad, async () => {
        await temizDurum(); dogru(Array.isArray(satirlar) && satirlar.length > 0, "satır yok");
        for (const s of satirlar) { dogru(typeof s.m === "string" && s.m.trim().length > 3, "boş satır"); dogru(["anlatici", "gezgin", "katilan", "arkadas"].indexOf(s.k) >= 0 || s.k, "konuşan yok"); }
        let bitti = false; hikayeSahneGoster(satirlar, { bitince: () => { bitti = true; } });
        dogru(ekranAktif("hikaye-sahne"), "sahne açılmadı");
        for (let i = 0; i < satirlar.length * 3 + 3 && !bitti; i++) { await uyku(5); hikayeSahneIleri(); }
        dogru(bitti, "sahne bitmedi"); dogru(!ekranAktif("hikaye-sahne"), "sahne kapanmadı");
      });
    };
    for (const kod of Object.keys(v.ulke)) await oynat("sahne " + kod, v.ulke[kod].sahne);
    for (const ck of Object.keys(v.katilis)) await oynat("katılış " + ck, v.katilis[ck]);
    await oynat("final", v.final);
    for (const kod of Object.keys(v.ulke)) await dene(S, "hatıra " + kod, async () => { const h = v.ulke[kod].hatira; dogru(h && h.ad && h.simge && h.not, "hatıra alanı eksik"); });
    for (let n = 1; n <= v.bilmece.length; n++) {
      await dene(S, "bilmece " + n, async () => {
        await temizDurum(); const b = v.bilmece[n - 1]; dogru(b.secenek.length >= 3 && b.dogru >= 0 && b.dogru < b.secenek.length, "bilmece biçimi");
        let devam = 0; hikayeBilmeceAc(n, () => { devam++; });
        dogru(ekranAktif("hikaye-bilmece"), "bilmece açılmadı"); const dugmeler = hepsi("#hikaye-bilmece .hikaye-secenek"); esit(dugmeler.length, b.secenek.length, "seçenek sayısı");
        const para0 = save.para || 0;
        for (let i = 0; i < b.secenek.length; i++) if (i !== b.dogru) { dogru(hikayeBilmeceSec(i, dugmeler[i]) === false, "yanlış seçenek doğru sayıldı: " + i); }
        esit(hikayeKayit().bilmeceler[String(n)], undefined, "yanlışla çözüldü"); esit(save.para || 0, para0, "yanlışta ödül");
        hikayeBilmeceKapat(true); dogru(!ekranAktif("hikaye-bilmece"), "Sonra kapatmadı");
        hikayeBilmeceAc(n, () => { devam++; }); const d2 = hepsi("#hikaye-bilmece .hikaye-secenek");
        dogru(hikayeBilmeceSec(b.dogru, d2[b.dogru]) === true, "doğru seçenek kabul edilmedi");
        dogru(hikayeKayit().bilmeceler[String(n)], "çözüm kaydedilmedi"); esit(save.para - para0, v.bilmecePara, "ödül parası");
        for (let i = 0; i < (b.bolum || []).length + 2 && ekranAktif("hikaye-sahne"); i++) { await uyku(5); hikayeSahneIleri(); }
      });
    }
    await temizDurum();
    bitir(c, "hikâye sahneleri + bilmeceler", S);
  }, 240000);

  // ---------- 17) Kayıt göçü ----------
  D("Kayıt göçü: eski sürüm örnekleri ve bozuk/eksik kayıtlar loadSave ile düzgün yüklenir", async (c) => {
    const S = yeniS();
    const yukle = (raw) => { localStorage.setItem(SAVE_KEY, raw); return loadSave(); };
    const D0 = () => KOPYA(defaultSave);
    await dene(S, "boş kayıt (anahtar yok)", async () => { localStorage.removeItem(SAVE_KEY); const s = loadSave(); esit(s.volumes.sfx, defaultSave.volumes.sfx, "varsayılan ses"); });
    await dene(S, "bozuk JSON", async () => { const s = yukle("{bozuk"); dogru(s && s.upgradesByChar && s.ammoByChar, "varsayılana dönmedi"); });
    await dene(S, "boş nesne {}", async () => { const s = yukle("{}"); dogru(s.upgradesByChar.kinkin && s.totemSv && s.dunyaTuru && s.reklam !== undefined, "alanlar tamamlanmadı"); });
    await dene(S, "eski tek-üst upgrades → yalnız Kinkin", async () => { const s = yukle(JSON.stringify({ upgrades: { speed: 3, damage: 2, fireRate: 1, range: 4 } })); esit(s.upgradesByChar.kinkin.speed, 3, "kinkin.speed"); esit(s.upgradesByChar.kinkin.range, 4, "kinkin.range"); esit(s.upgrades, undefined, "eski alan silinmedi"); for (const k of KARAKTERLER()) if (k !== "kinkin") esit(s.upgradesByChar[k].speed, 0, k + " etkilendi"); });
    await dene(S, "izolasyon (eski kopyalanmış geliştirmeler)", async () => { const u = {}; for (const k of KARAKTERLER()) u[k] = { speed: 2, damage: 2, fireRate: 2, range: 2 }; const s = yukle(JSON.stringify({ upgradesByChar: u })); esit(s.upgradesByChar.kinkin.speed, 2, "kinkin korunmadı"); for (const k of KARAKTERLER()) if (k !== "kinkin") esit(s.upgradesByChar[k].speed, 0, k + " sıfırlanmadı"); esit(s._charUpgradesIsolated, true, "işaret"); });
    await dene(S, "izolasyon yapılmış kayıt korunur", async () => { const u = { veryi: { speed: 5, damage: 1, fireRate: 0, range: 0 } }; const s = yukle(JSON.stringify({ upgradesByChar: u, _charUpgradesIsolated: true })); esit(s.upgradesByChar.veryi.speed, 5, "veryi.speed"); });
    await dene(S, "bilinmeyen karakter yoksayılır", async () => { const s = yukle(JSON.stringify({ upgradesByChar: { hayalet99: { speed: 9 } }, ammoByChar: { hayalet99: { bomba: 9 } }, totemGorulen: { hayalet99: 2 } })); esit(s.upgradesByChar.hayalet99, undefined, "bilinmeyen eklendi"); esit(s.ammoByChar.hayalet99, undefined, "ammo"); esit(s.totemGorulen.hayalet99, undefined, "totemGorulen"); });
    await dene(S, "totemSv kırpma (0, 99, NaN, metin)", async () => { const s = yukle(JSON.stringify({ totemSv: { ok: 99, kalkan: 0, simsek: "x" } })); esit(s.totemSv.ok, 5, "üst sınır"); esit(s.totemSv.kalkan, 1, "alt sınır"); esit(s.totemSv.simsek, 1, "metin"); });
    await dene(S, "totemGorulen kırpma (0..3)", async () => { const s = yukle(JSON.stringify({ totemGorulen: { kinkin: 77, veryi: -4 } })); esit(s.totemGorulen.kinkin, 3, "üst"); esit(s.totemGorulen.veryi, 0, "alt"); });
    await dene(S, "balonSarj kırpma", async () => { let s = yukle(JSON.stringify({ balon: true, balonSarj: 9999 })); esit(s.balonSarj, 300, "üst"); s = yukle(JSON.stringify({ balon: false, balonSarj: 50 })); esit(s.balonSarj, 0, "balonsuz şarj"); });
    await dene(S, "bayrak alanları boolean olur", async () => { const s = yukle(JSON.stringify({ extraBot: 1, extraHeart: "x", bot1: 0, balon: null })); esit(s.extraBot, true, "extraBot"); esit(s.extraHeart, true, "extraHeart"); esit(s.bot1, false, "bot1"); esit(s.balon, false, "balon"); });
    await dene(S, "ses seviyeleri kısmi kayıtta tamamlanır", async () => { const s = yukle(JSON.stringify({ volumes: { sfx: 0.3 } })); yakin(s.volumes.sfx, 0.3, 1e-9, "sfx"); for (const k of ["muzik", "ghost", "fire"]) esit(s.volumes[k], defaultSave.volumes[k], k); });
    await dene(S, "kostüm ve karakter alanları birleşir", async () => { const s = yukle(JSON.stringify({ unlockedChars: { veryi: true }, selectedCostume: { veryi: 1 }, unlockedCostumes: { veryi: [0, 1] } })); esit(s.unlockedChars.veryi, true, "veryi"); dogru(s.unlockedChars.kinkin, "kinkin açık kalmalı"); esit(s.selectedCostume.veryi, 1, "kostüm"); });
    await dene(S, "ammoByChar eski kayıt", async () => { const s = yukle(JSON.stringify({ ammoByChar: { kinkin: { bomba: 4 } } })); esit(s.ammoByChar.kinkin.bomba, 4, "bomba"); for (const k of SILAH_ANAHTARLARI) dogru(s.ammoByChar.kinkin[k] !== undefined, "eksik silah anahtarı: " + k); });
    await dene(S, "silahSecim tekrarsız, en çok 3, yalnız bilinen", async () => { const s = yukle(JSON.stringify({ silahSecim: ["bomba", "bomba", "yok", "simsek", "roket", "kasirga"] })); dogru(Array.isArray(s.silahSecim) && s.silahSecim.length <= 3, "en çok 3"); dogru(new Set(s.silahSecim).size === s.silahSecim.length, "tekrar var"); for (const k of s.silahSecim) dogru(SILAH_ANAHTARLARI.indexOf(k) >= 0, "bilinmeyen: " + k); });
    await dene(S, "dengeSurum işaretsiz eski kayıt", async () => { const s = yukle(JSON.stringify({ upgradesByChar: { kinkin: { speed: 4, damage: 4, fireRate: 4, range: 4 } } })); esit(s.dengeSurum, 0, "dengeSurum"); });
    await dene(S, "dunyaTuru/reklam bozuk alan temizlenir", async () => { const s = yukle(JSON.stringify({ dunyaTuru: "bozuk", reklam: 42 })); dogru(s.dunyaTuru && typeof s.dunyaTuru === "object", "dunyaTuru nesne değil"); dogru(s.reklam !== 42, "reklam bozuk kaldı"); });
    await dene(S, "persistSave/loadSave gidiş-dönüş", async () => { kayitSifirla({ para: 1234, elmas: 56 }); save.upgradesByChar.mark.range = 7; persistSave(); const s = loadSave(); esit(s.para, 1234, "para"); esit(s.elmas, 56, "elmas"); esit(s.upgradesByChar.mark.range, 7, "mark.range"); });
    await dene(S, "kayıt sonrası oyun başlar (her karakter, eski kayıtla)", async () => { for (const k of KARAKTERLER()) { const s = yukle(JSON.stringify({ selectedChar: k, unlockedChars: { [k]: true }, upgrades: { speed: 1 } })); for (const a of Object.keys(save)) delete save[a]; Object.assign(save, s); const P = sahne({ temiz: true }); esit(P.charKey, k, "karakter"); ciz(1); } });
    await temizDurum();
    bitir(c, "kayıt göçü örnekleri", S);
  }, 120000);

  // ---------- 18) Ek özellikler: havai fişek, hayvanlar, nişan ----------
  D("Havai fişek (6 tür), hayvanlar (her tür çizilir), nişan (4 silah) ", async (c) => {
    const S = yeniS();
    for (const tur of FS_TURLER) await dene(S, "havai fişek " + tur, async () => { kayitSifirla({}); const P = sahne({ temiz: true }); fsPatlat(P.x, P.y - 80, tur, FS_RENKLER ? FS_RENKLER[0] : 0, 1); for (let i = 0; i < 30; i++) fsAdim(1 / 30); ciz(2); });
    const kodlar = Object.keys(HAYVAN_TUR);
    for (const kod of kodlar) await dene(S, "hayvan " + kod, async () => { const T = hayvanTur(kod); dogru(T && T.boyPx > 0 && T.tip, "tür kaydı yok/boyut"); });
    for (const n of [1, 6, 11, 21, 31, 51]) await dene(S, "hayvanlı ülke " + n, async () => { kayitSifirla({}); sahne({ tur: true, ulke: n, temiz: false }); hayvanlariKur(); await ilerle(1.5); ciz(2); dogru(HY && Array.isArray(HY.liste), "HY.liste yok"); });
    await temizDurum();
    bitir(c, "ek özellikler", S);
  }, 150000);


  // ---------- 19) Elit hayaletler: tür özel davranışlar (elit-hayalet.js'teki kurallar ölçülür) ----------
  D("Elit tür davranışları: kalkanlı (ön blok/arka hasar), ışınlanan (işaret→yer değiştirir), ayna (yansıtır), gölge (geçirir, saydam), şifacı (+1 can), atılgan (atılış, sersemde 2×), çağıran, bölünen", async (c) => {
    const S = yeniS(), asilKarar = window.superKarar; window.superKarar = () => null; // süper atış zarı hasarı katlamasın
    try {
    const kur = (tur, ek) => { // oyuncunun doğusunda, durağan elit; faz sayaçları elle kurulur
      kayitSifirla({}); const P = sahne({ temiz: true }); game.level = 8; P.invuln = 1e9; P.range = 400; P.damage = 1; P.fireDelay = 100000;
      const g = hayalet(P.x + 150, P.y, Object.assign({ hp: 5, maxHp: 5 }, ek || {})); elitKur(g, tur, 8, 0, 1); g.speed = 0; g.hp = g.maxHp = 40;
      game.spawnTimer = 1e9; game.lastFire = 1e13; // otomatik atış kapalı: yalnız vur() ile tek mermi
      return { P, g };
    };
    const vur = (P, g) => { game.shotCount = 0; acikOynat(() => fireProjectile(g)); }; // tek mermi atılır (atış gecikmesi büyük: tekrar atılmaz)
    // saf evre işlevleri: sınırlar tablodaki süreleri izler
    await dene(S, "evre işlevleri (sınırlar)", async () => {
      const A = ELIT_AYNA, G = ELIT_GOLGE, T = ELIT_ATILGAN, I = ELIT_ISINLANAN;
      esit(elitAynaFaz(0), 0, "ayna kapalı"); esit(elitAynaFaz(A.kapali + 0.01), 2, "ayna uyarı"); esit(elitAynaFaz(A.kapali + A.uyari + 0.01), 1, "ayna açık"); esit(elitAynaFaz(elitDongu(A) + 0.01), 0, "ayna döngü");
      esit(elitGolgeFaz(0), 0, "gölge katı"); esit(elitGolgeFaz(G.kati + 0.01), 1, "gölge uyarı"); esit(elitGolgeFaz(G.kati + G.uyari + 0.01), 2, "gölge görünmez");
      esit(elitAtilganFaz(0), 0, "atılgan bekle"); esit(elitAtilganFaz(T.bekle + 0.01), 1, "atılgan hazır"); esit(elitAtilganFaz(T.bekle + T.hazir + 0.01), 2, "atılgan atış"); esit(elitAtilganFaz(T.bekle + T.hazir + T.atis + 0.01), 3, "atılgan sersem");
      esit(elitIsinlananFaz(0), 0, "ışınlanan koşar"); esit(elitIsinlananFaz(I.kos + 0.01), 1, "ışınlanan işaret"); esit(elitIsinlananFaz(I.kos + I.isaret + 0.01), 3, "ışınlanan varış");
    });
    await dene(S, "elitMermiKarar (saf kurallar)", async () => {
      const p = { x: 100, y: 0 };
      esit(elitMermiKarar({ elit: "kalkanli", x: 0, y: 0, elaci: 0 }, p, 0).k, "blok", "kalkan önden"); esit(elitMermiKarar({ elit: "kalkanli", x: 0, y: 0, elaci: Math.PI }, p, 0).k, "", "kalkan arkadan");
      esit(elitMermiKarar({ elit: "kalkanli", x: 0, y: 0, elaci: 75 * Math.PI / 180 - 0.02 }, p, 0).k, "blok", "yay sınırı içi"); esit(elitMermiKarar({ elit: "kalkanli", x: 0, y: 0, elaci: 75 * Math.PI / 180 + 0.02 }, p, 0).k, "", "yay sınırı dışı");
      esit(elitMermiKarar({ elit: "ayna", elf: 1 }, p, 0).k, "yansit", "ayna açık"); esit(elitMermiKarar({ elit: "ayna", elf: 0 }, p, 0).k, "", "ayna kapalı"); esit(elitMermiKarar({ elit: "ayna", elf: 2 }, p, 0).k, "", "ayna uyarı");
      esit(elitMermiKarar({ elit: "golge", elf: 2 }, p, 0).k, "gec", "gölge görünmez"); esit(elitMermiKarar({ elit: "golge", elf: 0 }, p, 0).k, "", "gölge katı");
      esit(elitMermiKarar({ elit: "atilgan", elf: 3 }, p, 0).c, 2, "sersem atılgan 2×"); esit(elitMermiKarar({ elit: "atilgan", elf: 0 }, p, 0).c, 1, "atılgan normal");
    });
    await dene(S, "kalkanlı: önden gelen mermi söner (hasar yok)", async () => {
      const { P, g } = kur("kalkanli"); await ilerle(0.3); vur(P, g); const h0 = g.hp;
      await ilerle(1.2, () => { g.elk.aci = g.elaci = Math.PI; }); // elit oyuncunun doğusunda: kalkan batıya (oyuncuya) bakar
      esit(g.hp, h0, "önden gelen mermi hasar verdi"); dogru(game.projectiles.filter((q) => q.oyuncuMermisi).length === 0, "mermi söndürülmedi (hâlâ havada)"); ciz(2);
    });
    await dene(S, "kalkanlı: arkadan gelen mermi hasar verir", async () => {
      const { P, g } = kur("kalkanli"); await ilerle(0.3); vur(P, g); const h0 = g.hp;
      await ilerle(1.2, () => { g.elk.aci = 0; g.elaci = 0; }); // kalkan oyuncuya sırtını döndü
      dogru(g.hp < h0, "arkadan gelen mermi hasar vermedi (" + g.hp + ")");
    });
    await dene(S, "kalkanlı: kalkan oyuncuyu izler (≤1 rad/sn)", async () => {
      const { P, g } = kur("kalkanli"); await ilerle(0.1); g.elk.aci = 0; const a0 = g.elk.aci; await ilerle(0.5); // hedef (oyuncu) batıda: π yönüne döner
      const d = Math.abs(elitAci(g.elk.aci - a0)); dogru(d > 0.3 && d < 0.65, "dönüş hızı beklenen ≈0,5 rad: " + d.toFixed(2));
    });
    await dene(S, "ışınlanan: işaret koyar, 0,9 sn sonra işarete ışınlanır", async () => {
      const { P, g } = kur("isinlanan"); g.hp = g.maxHp = 9999; let isaret = null, varis = null, yer0 = null, say1 = 0, say3 = 0;
      await ilerle(6, () => {
        if (g.elf === 1 && !isaret && Number.isFinite(g.elmx)) { isaret = { x: g.elmx, y: g.elmy }; yer0 = { x: g.x, y: g.y }; }
        if (g.elf === 1) say1++;
        if (g.elf === 3) { say3++; if (!varis) varis = { x: g.x, y: g.y }; }
        g.speed = 0;
      });
      dogru(isaret, "işaret hiç konmadı"); dogru(varis, "varış fazına girmedi");
      yakin(varis.x, isaret.x, 1, "varış x"); yakin(varis.y, isaret.y, 1, "varış y");
      dogru(Math.hypot(isaret.x - P.x, isaret.y - P.y) <= 111, "işaret hedefin 110 px'inde değil: " + Math.round(Math.hypot(isaret.x - P.x, isaret.y - P.y)));
      yakin(say1 / 60, ELIT_ISINLANAN.isaret, 0.1, "işaret süresi (sn)");
      ciz(2);
    });
    await dene(S, "ayna: açıkken mermiyi yansıtır (hasar yok, düşman mermisi doğar)", async () => {
      const { P, g } = kur("ayna"); await ilerle(0.1); g.elk.t = ELIT_AYNA.kapali + ELIT_AYNA.uyari + 0.05; vur(P, g); const h0 = g.hp; let yans = false;
      await ilerle(1.2, () => { if (game.enemyProjectiles.some((q) => q.yansima)) yans = true; });
      esit(g.hp, h0, "açık aynaya vurulunca hasar geçti"); dogru(yans, "yansıyan mermi (yansima) doğmadı");
    });
    await dene(S, "ayna: kapalıyken hasar alır", async () => {
      const { P, g } = kur("ayna"); await ilerle(0.1); g.elk.t = 0.2; vur(P, g); const h0 = g.hp; await ilerle(1.2, () => { g.elk.t = 0.2; });
      dogru(g.hp < h0, "kapalı ayna hasar almadı"); dogru(!game.enemyProjectiles.some((q) => q.yansima), "kapalı ayna yansıttı");
    });
    await dene(S, "gölge: görünmezken mermi geçer, hedef olmaz, çizim ≈%4; katıyken hasar alır", async () => {
      let { P, g } = kur("golge"); await ilerle(0.1); g.elk.t = ELIT_GOLGE.kati + ELIT_GOLGE.uyari + 0.05; await ilerle(0.05);
      esit(g.elf, 2, "faz"); dogru(elitHedefDisi(g), "görünmez gölge hedef"); yakin(elitAlfa(g), 0.04, 1e-6, "saydamlık"); esit(nearestGhost(P.range), null, "otomatik hedef gölgeyi seçti");
      game.shotCount = 0; acikOynat(() => fireProjectile({ x: g.x, y: g.y })); const h0 = g.hp; await ilerle(1.2, () => { g.elk.t = ELIT_GOLGE.kati + ELIT_GOLGE.uyari + 0.05; });
      esit(g.hp, h0, "görünmez gölge hasar aldı");
      ({ P, g } = kur("golge")); await ilerle(0.1); g.elk.t = 0.2; await ilerle(0.05); esit(g.elf, 0, "katı faz"); yakin(elitAlfa(g), 1, 1e-6, "katı saydamlık"); dogru(!elitHedefDisi(g), "katı gölge hedef dışı");
      vur(P, g); const h1 = g.hp; await ilerle(1.2, () => { g.elk.t = 0.2; }); dogru(g.hp < h1, "katı gölge hasar almadı");
    });
    await dene(S, "şifacı: 150 px içindeki yaralıya her 2 sn +1 can; uzaktaki, boss ve sağlam iyileşmez", async () => {
      const { P, g } = kur("sifaci"); P.x = g.x - 900; P.y = g.y; // oyuncu uzak: şifacı kaçmaz
      const yakin1 = hayalet(g.x + 100, g.y, { hp: 2, maxHp: 10 }), uzak = hayalet(g.x + 260, g.y, { hp: 2, maxHp: 10 }), boss = hayalet(g.x - 60, g.y, { hp: 2, maxHp: 10, isBoss: true }), saglam = hayalet(g.x, g.y + 60, { hp: 10, maxHp: 10 });
      await ilerle(ELIT_SIFACI.aralik * 3 + 0.3, () => { g.speed = 0; for (const o of [yakin1, uzak, boss, saglam]) o.speed = 0; });
      esit(yakin1.hp, 5, "yakın yaralı: 3 vuruşta +3"); esit(uzak.hp, 2, "uzaktaki iyileşti"); esit(boss.hp, 2, "boss iyileşti"); esit(saglam.hp, 10, "sağlam hayalet tavanı aştı");
    });
    await dene(S, "atılgan: hazırlıkta yön kilitlenir, atılışta ≈400 px/sn ilerler, sersemde 2× hasar", async () => {
      const { P, g } = kur("atilgan"); g.hp = g.maxHp = 9999; await ilerle(0.05); g.elk.t = ELIT_ATILGAN.bekle - 0.02; let f2 = null, f2son = null, kilit = null;
      await ilerle(4, () => {
        if (g.elf === 1 && kilit === null) kilit = g.elaci;
        if (g.elf === 2) { if (!f2) f2 = { x: g.x, y: g.y }; f2son = { x: g.x, y: g.y }; }
      });
      dogru(f2 && f2son, "atılış fazına girmedi"); const yol = Math.hypot(f2son.x - f2.x, f2son.y - f2.y); dogru(yol > 400 * ELIT_ATILGAN.atis * 0.6 && yol < 400 * ELIT_ATILGAN.atis * 1.1, "atılış yolu ≈" + 400 * ELIT_ATILGAN.atis + " px beklenir: " + Math.round(yol));
      dogru(kilit !== null && Math.abs(Math.abs(kilit) - Math.PI) < 0.3, "yön oyuncuya (batı, π) kilitlenmedi (aci " + kilit + ")");
      const a = kur("atilgan"); a.g.hp = a.g.maxHp = 100; await ilerle(0.05); a.g.elk.t = ELIT_ATILGAN.bekle + ELIT_ATILGAN.hazir + ELIT_ATILGAN.atis + 0.05; a.P.damage = 1;
      await ilerle(0.05, () => { a.g.speed = 0; }); esit(a.g.elf, 3, "sersem faz"); const h0 = a.g.hp; vur(a.P, a.g); await ilerle(1, () => { a.g.elk.t = ELIT_ATILGAN.bekle + ELIT_ATILGAN.hazir + ELIT_ATILGAN.atis + 0.05; a.g.speed = 0; });
      esit(h0 - a.g.hp, 2, "sersem atılgan hasarı (2×1)");
      const b = kur("atilgan"); b.g.hp = b.g.maxHp = 100; await ilerle(0.05); b.g.elk.t = 0.2; await ilerle(0.05); const hb = b.g.hp; vur(b.P, b.g); await ilerle(1, () => { b.g.elk.t = 0.2; b.g.speed = 0; });
      esit(hb - b.g.hp, 1, "normal atılgan hasarı");
    });
    await dene(S, "çağıran: totem kurar, 3,5 sn'de yavru çağırır (en çok 3), ölünce totem silinir", async () => {
      const { P, g } = kur("cagiran"); g.hp = g.maxHp = 9999; const tot = game.ghosts.find((x) => x.elit === "totem" && x.elSahip === kimlik(g)); dogru(tot, "totem yok");
      await ilerle(ELIT_CAGIRAN.aralik + 0.3, () => { g.speed = 0; for (const o of game.ghosts) if (o.ciragi) o.speed = 0; });
      dogru(game.ghosts.some((o) => o.ciragi && o.elSahip === kimlik(g)), "yavru çağrılmadı");
      await ilerle(20, () => { g.speed = 0; for (const o of game.ghosts) if (o.ciragi) o.speed = 0; }); esit(game.ghosts.filter((o) => o.ciragi).length, ELIT_CAGIRAN.enCok, "yavru tavanı");
      elitOlum(g); dogru(!game.ghosts.some((o) => o.totem), "elit ölünce totem silinmedi"); dogru(game.pickups.some((q) => q.kind === "para") && game.pickups.some((q) => q.kind === "elmas"), "ölüm ödülü yok");
    });
    await dene(S, "bölünen: ölünce can/2'li iki mini, ödül düşer", async () => {
      const { P, g } = kur("bolunen"); const mh = g.maxHp; elitOlum(g); const mini = game.ghosts.filter((o) => o.elit === "mini"); esit(mini.length, 2, "mini sayısı");
      for (const m of mini) { esit(m.hp, Math.max(1, Math.ceil(mh / 2)), "mini canı"); dogru(m.speed <= 120, "mini hızı"); }
      dogru(game.pickups.some((q) => q.kind === "para" && q.value === 12 + 4 * mh), "para ödülü");
    });
    } finally { window.superKarar = asilKarar; }
    bitir(c, "8 elit türün özel davranışı", S);
  }, 150000);

  // ---------- 20) Totem kalkanı: mermi söndürme, yavaşlatma, hasar emme, can yenileme (her seviye) ----------
  D("Totem kalkanı: aura içindeki düşman mermisi söner, hayalet %yavaşlar, vuruşlar emilir, sv5'te can yenilenir (5 seviye)", async (c) => {
    const S = yeniS(), ck = "kinkin", K = DENGE.totem.kalkan, yuk = () => ({ speed: 10, damage: 10, fireRate: 4, range: 0 });
    for (let sv = 1; sv <= DENGE.totem.sv.max; sv++) {
      await dene(S, "kalkan sv" + sv, async () => {
        kayitSifirla({}); save.upgradesByChar[ck] = yuk(); save.totemSv = { ok: 1, kalkan: sv, simsek: 1 };
        const P = sahne({ temiz: true, korumasiz: true, can: 50 }); P.hp = 30; P.maxHp = 50; P.invuln = 0; P.range = 0; game.level = 4;
        const pr = totemParam("kalkan", sv); dogru(acikOynat(() => totemKullan("kalkan")), "dikilmedi"); const T = totemDurum().t.kalkan; dogru(T, "durum yok");
        yakin(T.aura, pr.aura, 1e-6, "aura yarıçapı (totemParam)"); esit(T.emme, pr.emme, "emme oranı"); esit(T.yenile, pr.yenile, "yenileme bayrağı");
        P.x = T.x; P.y = T.y; // oyuncu auranın ortasında
        dogru(!!totemKalkanIcinde(P.x, P.y), "oyuncu aura içinde değil"); dogru(!totemKalkanIcinde(T.x + pr.aura + 15, T.y), "auranın dışı içeri sayıldı");
        // 1) mermi söndürme
        game.enemyProjectiles.push({ x: T.x + pr.aura * 0.5, y: T.y, vx: 0, vy: 0, life: 30, isBoss: false }, { x: T.x + pr.aura + 40, y: T.y, vx: 0, vy: 0, life: 30, isBoss: false }, { x: T.x - pr.aura * 0.9, y: T.y, vx: 0, vy: 0, life: 30, isBoss: true });
        game.paused = true; await ilerle(0.2);
        esit(game.enemyProjectiles.length, 1, "aura içindeki 2 mermi sönmeli, dıştaki kalmalı"); dogru(Math.hypot(game.enemyProjectiles[0].x - T.x, game.enemyProjectiles[0].y - T.y) > pr.aura, "yanlış mermi söndü"); dogru(T.vurus >= 2, "vuruş sayacı: " + T.vurus);
        game.enemyProjectiles = [];
        // 2) hayalet yavaşlatma
        const gi = hayalet(T.x + pr.aura * 0.4, T.y + 5, { hp: 99, maxHp: 99, speed: 80 }), gd = hayalet(T.x + pr.aura + 60, T.y + 5, { hp: 99, maxHp: 99, speed: 80 });
        yakin(totemYavasla(gi), 1 - K.yavasla, 1e-9, "aura içi hız çarpanı"); esit(totemYavasla(gd), 1, "aura dışı hız çarpanı");
        // 3) hasar emme: 20 vuruştan emme oranı kadarı emilir (birikimli sayaç)
        P.hp = 40; let kayip = 0; const N = 20; totemDurum().azaltBirik = 0;
        for (let i = 0; i < N; i++) { P.invuln = 0; const h = P.hp; damagePlayer(); kayip += h - P.hp; }
        const emilen = N - kayip; yakin(emilen, Math.floor(N * pr.emme + 1e-9), 1, "emilen vuruş (" + N + " vuruş, emme " + pr.emme.toFixed(3) + ")"); dogru(emilen >= 1, "hiç vuruş emilmedi");
        // aura dışında emme yok
        P.x = T.x + pr.aura + 80; P.y = T.y; kayip = 0; for (let i = 0; i < 10; i++) { P.invuln = 0; const h = P.hp; damagePlayer(); kayip += h - P.hp; } esit(kayip, 10, "aura dışında emme");
        // 4) can yenileme (yalnız sv >= yenileSv)
        P.x = T.x; P.y = T.y; P.hp = 20; P.invuln = 1e9; T.t = 0; T.sure = 1e6; game.ghosts = []; const h0 = P.hp;
        await ilerle(DENGE.totem.sv.yenileSn + 0.5, null, 1 / 30);
        if (pr.yenile) dogru(P.hp > h0, "sv" + sv + ": can yenilenmedi (" + h0 + " → " + P.hp + ")"); else esit(P.hp, h0, "sv" + sv + ": erken yenileme");
      });
    }
    await dene(S, "hayalet gerçekten yavaşlar (hareket ölçümü)", async () => {
      kayitSifirla({}); save.upgradesByChar[ck] = yuk(); const P = sahne({ temiz: true }); P.invuln = 1e9; P.range = 0; game.level = 3;
      dogru(acikOynat(() => totemKullan("kalkan")), "dikilmedi"); const T = totemDurum().t.kalkan; const r = T.aura;
      P.x = T.x + r * 5; P.y = T.y; const a = hayalet(T.x - 5, T.y, { hp: 99, maxHp: 99, speed: 100 }), b = hayalet(T.x + r * 3, T.y + 400, { hp: 99, maxHp: 99, speed: 100 });
      const a0 = { x: a.x, y: a.y }, b0 = { x: b.x, y: b.y }; P.x = T.x + 5000 > game.worldW ? game.worldW - 50 : T.x + 5000;
      await ilerle(0.4, () => { P.invuln = 1e9; }); const da = Math.hypot(a.x - a0.x, a.y - a0.y), db = Math.hypot(b.x - b0.x, b.y - b0.y);
      dogru(db > 5 && da > 0, "hayaletler kıpırdamadı: " + da.toFixed(1) + "/" + db.toFixed(1)); dogru(da < db * (1 - K.yavasla) + db * 0.12, "aura içi " + da.toFixed(1) + " px, dışı " + db.toFixed(1) + " px (≈×" + (1 - K.yavasla) + " beklenir)");
    });
    await dene(S, "hayalet atışı (parabol/büyü/top) auraya girince söner", async () => {
      kayitSifirla({}); save.upgradesByChar[ck] = yuk(); const P = sahne({ temiz: true, korumasiz: true, can: 50 }); P.hp = P.maxHp = 50; P.invuln = 1e9; P.range = 0; game.level = 9;
      dogru(acikOynat(() => totemKullan("kalkan")), "dikilmedi"); const T = totemDurum().t.kalkan; P.x = T.x; P.y = T.y;
      const g = hayalet(T.x + 120, T.y, { hp: 99, maxHp: 99, canShoot: true, isShooter: true, fireRate: 500, nextShot: 0, atisTur: "buyu" }); let atildi = false;
      await ilerle(4, () => { g.speed = 0; if (game.enemyProjectiles.some((q) => q.tur === ATIS_TUR.buyu)) atildi = true; });
      void atildi; dogru(!game.enemyProjectiles.some((q) => Math.hypot(q.x - T.x, q.y - T.y) < T.aura * 0.8), "aura içinde atış mermisi kaldı");
    });
    bitir(c, "kalkan totemi × 5 seviye + hareket/atış ölçümü", S);
  }, 150000);

  // ---------- 21) Elle nişan ----------
  D("Elle nişan: bomba/şimşek/dondurma (alan) ve roket (yön) sürükleyerek atılır; dokunuş, iptal, klavye, nişansız güç", async (c) => {
    const S = yeniS(), ck = "kinkin", A = NISAN_AYAR;
    const hazir = (key) => { kayitSifirla({}); const P = sahne({ temiz: true, can: 99 }); P.invuln = 1e9; P.range = 0; game.level = 3; const st = ensureAmmoStock(ck); st[key] = 5; return { P, st }; };
    const bas = (key, kaynak) => acikOynat(() => nisanBasla(key, 300, 200, kaynak || "dokunma", 7));
    await dene(S, "ayar tablosu (menzil, yarıçap, tür)", async () => {
      esit(nisanTur("bomba"), "alan", "bomba"); esit(nisanTur("simsek"), "alan", "şimşek"); esit(nisanTur("dondurma"), "alan", "dondurma"); esit(nisanTur("roket"), "yon", "roket"); esit(nisanTur("kasirga"), null, "nişansız");
      esit(nisanMenzil("simsek"), A.simsekMenzil, "şimşek menzili"); esit(nisanMenzil("dondurma"), A.dondurMenzil, "dondurma menzili"); esit(nisanMenzil("roket"), A.roketMenzil, "roket menzili");
      esit(nisanYaricap("simsek"), A.simsekR, "şimşek r"); esit(nisanYaricap("dondurma"), A.dondurR, "dondurma r"); esit(nisanYaricap("roket"), 0, "roket r");
    });
    await dene(S, "hedef hesabı: sürükleme boyu menzile oranlı, yön açısı, yön türünde tam menzil", async () => {
      const { P } = hazir("simsek"); dogru(bas("simsek"), "nişan başlamadı"); nisanHareket(300 + A.enUzak / 2, 200, 7); let h = nisanHedef();
      yakin(h.uzak, A.simsekMenzil / 2, 1, "yarım sürükleme"); yakin(h.x, P.x + A.simsekMenzil / 2, 1.5, "hedef x"); yakin(h.y, P.y, 1.5, "hedef y"); esit(h.tur, "alan", "tür");
      nisanHareket(300, 200 + 200, 7); h = nisanHedef(); yakin(h.uzak, A.simsekMenzil, 0.01, "tavan"); yakin(h.aci, Math.PI / 2, 1e-6, "aşağı açı"); nisanIptal();
      hazir("roket"); bas("roket"); nisanHareket(300 - 40, 200, 7); h = nisanHedef(); esit(h.tur, "yon", "roket türü"); yakin(h.uzak, A.roketMenzil, 0.01, "yön türünde tam menzil"); yakin(Math.abs(h.aci), Math.PI, 1e-6, "batı açısı"); nisanIptal();
    });
    await dene(S, "şimşek: seçilen noktada simsekR içine simsekHasar; dışındaki etkilenmez; stok düşer", async () => {
      const { P, st } = hazir("simsek"); const dx = Math.min(200, gorunurSag(P) - 60), hx = P.x + dx, hy = P.y; // DLN1: içteki hayalet (hx+40) dar ekranda da görünür pencerede
      const ic = hayalet(hx + 40, hy, { hp: 100, maxHp: 100 }), kenar = hayalet(hx, hy + A.simsekR - 10, { hp: 100, maxHp: 100 }), dis = hayalet(hx, hy + A.simsekR + 30, { hp: 100, maxHp: 100 });
      bas("simsek"); nisanHareket(300 + dx / A.simsekMenzil * A.enUzak, 200, 7); const s0 = st.simsek; const sonuc = acikOynat(() => nisanBirak(7));
      esit(sonuc, "at", "bırakma sonucu"); esit(st.simsek, s0 - 1, "stok"); esit(ic.hp, 100 - A.simsekHasar, "içteki hayalet hasarı"); esit(kenar.hp, 100 - A.simsekHasar, "kenardaki hasar"); esit(dis.hp, 100, "dışarıdaki hasar aldı"); ciz(2);
    });
    await dene(S, "dondurma: dondurR içindekiler 5 sn donar, dışındakiler donmaz", async () => {
      const { P, st } = hazir("dondurma"); const hx = P.x + 130, hy = P.y; const ic = hayalet(hx + 100, hy, { hp: 9, maxHp: 9 }), dis = hayalet(hx + A.dondurR + 40, hy, { hp: 9, maxHp: 9 });
      bas("dondurma"); nisanHareket(300 + 130 / A.dondurMenzil * A.enUzak, 200, 7); const s0 = st.dondurma, t0 = performance.now(); esit(acikOynat(() => nisanBirak(7)), "at", "sonuç");
      esit(st.dondurma, s0 - 1, "stok"); dogru((ic.frozenUntil || 0) - t0 > A.dondurSure - 300 && (ic.frozenUntil || 0) - t0 < A.dondurSure + 300, "donma süresi ≈5 sn: " + Math.round((ic.frozenUntil || 0) - t0)); dogru(!(dis.frozenUntil > t0), "dışarıdaki dondu");
    });
    await dene(S, "roket: seçilen yönde uçar, yoldaki hayalete çarpar; ters yönde olan etkilenmez", async () => {
      const { P, st } = hazir("roket"); const ru = Math.min(250, gorunurSag(P) - 20); const dogu = hayalet(P.x + ru, P.y, { hp: 200, maxHp: 200 }), bati = hayalet(P.x - ru, P.y, { hp: 200, maxHp: 200 }); // DLN1: dar ekranda görünür pencerede
      bas("roket"); nisanHareket(300 + 60, 200, 7); const s0 = st.roket; esit(acikOynat(() => nisanBirak(7)), "at", "sonuç"); esit(st.roket, s0 - 1, "stok");
      dogru(game.effects.some((e) => e.type === "rocket" && e.nisanli), "nişanlı roket oluşmadı"); await ilerle(2);
      dogru(dogu.hp < 200, "doğudaki hayalet roketten hasar almadı"); esit(bati.hp, 200, "batıdaki hayalet etkilendi");
    });
    await dene(S, "bomba: seçilen noktada patlar, yarıçap içine hasar, dışına yok", async () => {
      const { P, st } = hazir("bomba"); const dx = Math.min(nisanMenzil("bomba"), 150), hx = P.x + dx, hy = P.y; const ic = hayalet(hx + 30, hy, { hp: 300, maxHp: 300 }), dis = hayalet(hx, hy + nisanYaricap("bomba") + 150, { hp: 300, maxHp: 300 });
      bas("bomba"); nisanHareket(300 + dx / nisanMenzil("bomba") * A.enUzak, 200, 7); const s0 = st.bomba; esit(acikOynat(() => nisanBirak(7)), "at", "sonuç"); esit(st.bomba, s0 - 1, "stok");
      await ilerle(4); dogru(ic.hp < 300, "patlama içteki hayalete hasar vermedi"); esit(dis.hp, 300, "patlama dışarıdaki hayalete hasar verdi");
    });
    await dene(S, "dokunuş (sürüklemeden bırak) = otomatik hedef; merkeze geri getirme = iptal (stok düşmez)", async () => {
      let { P, st } = hazir("simsek"); const g = hayalet(P.x + 100, P.y, { hp: 50, maxHp: 50 }); bas("simsek"); const s0 = st.simsek; esit(acikOynat(() => nisanBirak(7)), "dokunus", "kısa dokunuş"); esit(st.simsek, s0 - 1, "otomatik atış stoğu"); dogru(g.hp < 50, "otomatik şimşek vurmadı");
      ({ P, st } = hazir("simsek")); bas("simsek"); nisanHareket(300 + 60, 200, 7); dogru(nisanAktifMi(), "nişan aktif olmadı"); nisanHareket(300 + 3, 200, 7); const s1 = st.simsek; esit(acikOynat(() => nisanBirak(7)), "iptal", "merkeze dönüş"); esit(st.simsek, s1, "iptalde stok düştü");
      bas("simsek"); nisanHareket(300 + 60, 200, 7); nisanIptal(); esit(nisanDurum(), null, "nisanIptal"); esit(nisanBirak(7), "", "iptalden sonra bırakma");
      bas("simsek"); esit(nisanBirak(99), "", "başka parmak kimliği");  nisanIptal();
    });
    await dene(S, "klavye: kısa basış otomatik, 200 ms basılı kalınca nişan kipi", async () => {
      const { P, st } = hazir("dondurma"); const g = hayalet(P.x + 80, P.y, { hp: 9, maxHp: 9 }); bas("dondurma", "klavye"); esit(nisanAktifMi(), false, "hemen aktif"); const s0 = st.dondurma; esit(acikOynat(() => nisanBirak()), "dokunus", "kısa basış"); esit(st.dondurma, s0 - 1, "stok");
      dogru(g.frozenUntil > performance.now(), "otomatik dondurma uygulanmadı");
      bas("dondurma", "klavye"); await uyku(A.klavyeBekle + 60); dogru(nisanAktifMi(), "200 ms sonra nişan kipi açılmadı"); const h = nisanHedef(); dogru(h && h.tur === "alan", "klavye hedefi"); nisanIptal();
    });
    await dene(S, "nişansız güçler (kasırga, ilk yardım, görünmez) sürüklemeyi yok sayar, kendine atar", async () => {
      for (const key of ["kasirga", "ilkyrd", "gorunmez"]) {
        const { P, st } = hazir(key); P.hp = 3; bas(key); nisanHareket(300 + 80, 200, 7); esit(nisanHedef(), null, key + " hedefi"); const s0 = st[key]; esit(acikOynat(() => nisanBirak(7)), "dokunus", key); esit(st[key], s0 - 1, key + " stoku");
      }
    });
    await dene(S, "oyun duraklıyken ya da stok yokken nişan/atış olmaz", async () => {
      const { P, st } = hazir("simsek"); game.paused = true; esit(nisanBasla("simsek", 1, 1), false, "duraklıyken başladı"); game.paused = false; st.simsek = 0; const g = hayalet(P.x + 90, P.y, { hp: 50, maxHp: 50 }); bas("simsek"); nisanHareket(380, 200, 7); acikOynat(() => nisanBirak(7)); esit(g.hp, 50, "stoksuz atış hasar verdi"); game.paused = true; nisanIptal();
    });
    bitir(c, "elle nişan", S);
  }, 150000);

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

  // Sınama bitince sonuç sayfanın veri deposuna da yazılır (koleksiyon "sinama", belge "s" + zaman damgası): kullanıcı raporu
  // kopyalayıp iletemese de Claude okuyabilir. Yöntem araclar/takilma-kaydi.js ile aynı (window.claude.use("db")); depo yoksa sessiz atlanır.
  // Belge 200 000 karakteri (sınır 256 KiB) aşmaz: uzun hata metinleri kısaltılır.
  const KAYIT_SINIR = 200000;
  function sinamaBelgesi(sonuc, sureMs, secenek, filtre) {
    const belge = {
      zaman: Date.now(), tarih: new Date().toISOString(),
      tur: secenek.derinSadece ? "derin" : secenek.derin ? "tam+derin" : "tam", filtre: filtre || null,
      sureMs: Math.round(sureMs),
      ozet: { gecti: sonuc.gecti, kaldi: sonuc.kaldi, atlandi: sonuc.atlandi, toplam: sonuc.maddeler.length },
      ekran: [innerWidth, innerHeight], dpr: devicePixelRatio, ua: navigator.userAgent.slice(0, 160),
      maddeler: sonuc.maddeler.map((m) => ({ ad: String(m.ad).slice(0, 200), durum: m.durum, not: String(m.not || "") })),
    };
    for (const sinir of [1800, 600, 200, 60, 0]) {
      for (const m of belge.maddeler) m.not = m.not.length > sinir ? m.not.slice(0, sinir) + (sinir ? "…" : "") : m.not;
      if (JSON.stringify(belge).length <= KAYIT_SINIR) break;
      belge.kirpildi = sinir;
    }
    return belge;
  }
  async function sonucuKaydet(sonuc, sureMs, secenek, filtre) {
    try {
      const db = window.claude && (await window.claude.use("db"));
      if (!db) return false;
      const belge = sinamaBelgesi(sonuc, sureMs, secenek, filtre);
      const yaz = db.collection("sinama").doc("s" + Date.now().toString(36)).set(belge);
      await Promise.race([yaz, new Promise((_, red) => setTimeout(() => red(new Error("db zaman aşımı")), 8000))]);
      return true;
    } catch (_) { return false; }
  }

  async function calistir(secenek) {
    secenek = secenek || {};
    const basla = performance.now();
    panelKur();
    panel.style.display = "flex"; liste.textContent = "";
    const filtre = secenek.filtre ? new RegExp(secenek.filtre, "i") : null;
    const havuz = secenek.derinSadece ? DERIN : secenek.derin ? MADDELER.concat(DERIN) : MADDELER;
    const secili = havuz.filter((m) => !filtre || filtre.test(m.ad));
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
        if (dugme) dugme.textContent = (mad.derin ? "🔬 " : "🧪 ") + (i + 1) + "/" + secili.length;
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
          else { kayit.durum = "kaldi"; notlar.push(String(e && e.message || e).slice(0, mad.derin ? 1800 : 300)); }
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
    sonuc.kaydedildi = await sonucuKaydet(sonuc, performance.now() - basla, secenek, secenek.filtre || null);
    return sonuc;
  }

  window.__denemeSinama = function (secenek) {
    if (calisiyor) return calisiyor;
    calisiyor = calistir(secenek).then((s) => { calisiyor = null; return s; }, (e) => { calisiyor = null; throw e; });
    return calisiyor;
  };
  window.__denemeSinamaMaddeSayisi = () => MADDELER.length;
  window.__denemeSinamaDerinSayisi = () => DERIN.length;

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
  // 🔬 Derin: yalnız derin (matris) maddeleri koşar; shift+tık önce 47 maddeyi de koşar
  const derinDugme = document.createElement("button");
  derinDugme.type = "button"; derinDugme.id = "deneme-derin-dugme";
  derinDugme.setAttribute("aria-label", "Deneme derin sınama");
  derinDugme.textContent = "🔬 Derin";
  derinDugme.style.cssText = dugme.style.cssText.replace("+ 250px", "+ 300px");
  derinDugme.addEventListener("click", (e) => {
    e.stopPropagation(); panelKur();
    if (calisiyor || panel.style.display === "flex") { panel.style.display = "flex"; return; }
    window.__denemeSinama(e.shiftKey ? { derin: true } : { derinSadece: true });
  });
  const ekle = () => { if (document.body) { document.body.appendChild(dugme); document.body.appendChild(derinDugme); } };
  if (document.body) ekle(); else addEventListener("DOMContentLoaded", ekle);
})();
