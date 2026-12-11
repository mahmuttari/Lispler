// ESL1 — 11 Aralık 2026
// Kullanıcının isteği: "Giriş yapılmış olan web veya uygulamada anlık güncellensin. Yedekleyip tekrar yedek çekmek çok sıkıntılı bir durum. Nerede ne kadar ilerlediğin belli olmuyor. Oyuna girildiğinde en son ne güncellendiyse orası gelsin yani."
// Google oturumu açıkken yerel kayıt değişikliklerini gecikmeli olarak RTDB accounts_google/{uid} düğümüne yazar;
// açılışta/oturum değişiminde bulut ile yerel kaydı karşılaştırır, gerekirse en son güncelleneni uygular.
// Cihaza özgü alanlar (ses, düğme düzeni, reklam, hesap kodu vb.) bulut kaydı uygulanırken korunur.
(function () {
  "use strict";

  const CIHAZ_ALANLARI = ["soundEnabled", "volumes", "ayar3d", "ayar3dKaynak", "dugmeDuzen", "reklam", "accountCode", "guncellenme"];
  const ESITLEME_ANAHTAR = "hayaletAvcilariBulutEsitleme";

  let hazir = false;
  let sonYerelOz = "";
  let calisiyor = false;
  let yeniden = false;
  let ertelendi = false;
  let uyguluyor = false;
  let zamanlayici = null;
  let ilkBekleyen = 0;
  let dinleyiciKapat = null;
  let durum = "";
  let sonBasari = 0;

  function hesapOzu(s) {
    const kayit = s || {};
    const d = {};
    Object.keys(kayit)
      .filter((k) => CIHAZ_ALANLARI.indexOf(k) === -1)
      .sort()
      .forEach((k) => { d[k] = kayit[k]; });
    return JSON.stringify(d);
  }

  function karma(dizge) {
    let h = 0x811c9dc5;
    const metin = String(dizge);
    for (let i = 0; i < metin.length; i++) {
      h ^= metin.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    return ("00000000" + h.toString(16)).slice(-8);
  }

  function ozet(s) {
    return karma(hesapOzu(s));
  }

  function bosMu(s) {
    const k = s || {};
    return (k.para || 0) === 0 &&
      (k.elmas || 0) === 0 &&
      (k.zumrut || 0) === 0 &&
      (k.kupa || 0) === 0 &&
      (k.highestLevel || 1) <= 1 &&
      !k.playerName &&
      (!Array.isArray(k.unlockedChars) || k.unlockedChars.length <= 1);
  }

  function esitlemeOku() {
    try {
      const raw = localStorage.getItem(ESITLEME_ANAHTAR);
      if (!raw) return {};
      const o = JSON.parse(raw);
      return o && typeof o === "object" ? o : {};
    } catch (_) {
      return {};
    }
  }

  function esitlemeYaz(o) {
    try {
      localStorage.setItem(ESITLEME_ANAHTAR, JSON.stringify(o));
    } catch (_) {}
  }

  function karar({ yerel, bulut, esitleme, uid }) {
    const e = esitleme || {};
    if (!bulut) return bosMu(yerel) ? "bekle" : "yaz";

    if (e.uid !== uid) {
      if (bosMu(yerel)) return "cek";
      if (ozet(yerel) === ozet(bulut.save)) return "cek";
      if (bosMu(bulut.save)) return "yaz";
      return "sor";
    }

    const kirli = ozet(yerel) !== e.oz;
    let sonuc;
    if (bulut.updatedAt > (e.son || 0)) {
      if (!kirli) sonuc = "cek";
      else sonuc = ((yerel.guncellenme || 0) > bulut.updatedAt) ? "yaz" : "cek";
    } else {
      sonuc = kirli ? "yaz" : "bekle";
    }

    if (sonuc === "yaz" && bosMu(yerel) && bulut && !bosMu(bulut.save)) return "cek";
    return sonuc;
  }

  const arka = {
    async oku(uid) {
      const db = fbDb();
      if (!db) throw new Error("db yok");
      const snap = await db.ref("accounts_google/" + uid).get();
      return snap.exists() ? snap.val() : null;
    },
    async yaz(uid, payload) {
      const db = fbDb();
      if (!db) throw new Error("db yok");
      await db.ref("accounts_google/" + uid).set(payload);
      return true;
    },
    dinle(uid, cb) {
      const db = fbDb();
      if (!db) return () => {};
      const r = db.ref("accounts_google/" + uid + "/updatedAt");
      const f = (snap) => cb(snap.val());
      r.on("value", f);
      return () => r.off("value", f);
    }
  };

  const kullanici = () => (typeof currentFirebaseUser === "function" ? currentFirebaseUser() : null);

  function kaydedildi(s) {
    if (uyguluyor) return;
    if (!hazir) return;
    const o = ozet(s);
    if (o === sonYerelOz) return;
    sonYerelOz = o;
    s.guncellenme = Date.now();
    planla();
  }

  function planla() {
    const u = BulutKayit._kullanici();
    if (!u) return;

    const simdi = Date.now();
    if (!ilkBekleyen) ilkBekleyen = simdi;

    if (simdi - ilkBekleyen >= 15000) {
      if (zamanlayici) {
        clearTimeout(zamanlayici);
        zamanlayici = null;
      }
      esitle("azami");
      return;
    }

    if (zamanlayici) clearTimeout(zamanlayici);
    zamanlayici = setTimeout(() => {
      zamanlayici = null;
      esitle("planli");
    }, 3000);
  }

  async function esitle(neden) {
    if (calisiyor) {
      yeniden = true;
      return;
    }

    calisiyor = true;
    ilkBekleyen = 0;

    try {
      const u = BulutKayit._kullanici();
      if (!u) {
        hazir = true;
        durum = "";
        durumGuncelle();
        return;
      }

      let ham;
      try {
        ham = await BulutKayit._arka.oku(u.uid);
      } catch (e) {
        durum = "bekliyor";
        durumGuncelle();
        return;
      }

      let bulut = null;
      if (ham && typeof ham.save === "string") {
        try {
          bulut = { save: JSON.parse(ham.save), updatedAt: Number(ham.updatedAt) || 0 };
        } catch (_) {
          bulut = null;
        }
      }

      const k = karar({ yerel: save, bulut, esitleme: esitlemeOku(), uid: u.uid });

      if (k === "bekle") {
        durum = "esit";
        sonYerelOz = ozet(save);
      } else if (k === "yaz") {
        await yaz(u, bulut);
      } else if (k === "cek" && ozet(save) === ozet(bulut.save)) {
        isaretle(u.uid, bulut.updatedAt); // aynı kayıt: menüye atmadan yalnız işaretle
      } else if (k === "cek") {
        if (typeof game !== "undefined" && game.running) {
          ertelendi = true;
          durum = "ertelendi";
        } else {
          uygula(u.uid, bulut);
        }
      } else if (k === "sor") {
        if (typeof game !== "undefined" && game.running) {
          ertelendi = true;
          durum = "ertelendi";
        } else {
          const evet = await oyunOnay(
            t("Bu Google hesabının bulut kaydı ile bu cihazdaki kayıt farklı.\nBulutta: 💰 {bp} · ⭐ {bb}\nBu cihazda: 💰 {yp} · ⭐ {yb}\nBuluttaki kayıt yüklensin mi?", {
              bp: bulut.save.para || 0,
              bb: bulut.save.highestLevel || 1,
              yp: save.para || 0,
              yb: save.highestLevel || 1
            }),
            { evet: t("Buluttakini yükle"), hayir: t("Bu cihazdakini kullan") }
          );
          if (evet) uygula(u.uid, bulut);
          else await yaz(u, bulut);
        }
      }
    } catch (e) {
      console.warn("ESL1 eşitleme hatası", e);
    } finally {
      hazir = true;
      calisiyor = false;
      durumGuncelle();
      if (yeniden) {
        yeniden = false;
        esitle("yeniden");
      }
    }
  }

  async function yaz(u, bulut) {
    if (bosMu(save) && bulut && !bosMu(bulut.save)) return;

    const metin = JSON.stringify(save);
    if (metin.length > 200000) {
      durum = "buyuk";
      durumGuncelle();
      return;
    }

    const ua = Math.max(Date.now(), save.guncellenme || 0, bulut ? bulut.updatedAt + 1 : 0);
    const payload = { save: metin, updatedAt: ua };

    try {
      if (typeof googleAdi === "function") payload.googleName = (googleAdi(u) || "").slice(0, 200);
    } catch (_) {}
    try {
      if (typeof googleEpostasi === "function") payload.googleEmail = (googleEpostasi(u) || "").slice(0, 320);
    } catch (_) {}
    if (save.playerName) payload.name = String(save.playerName).slice(0, 50);

    try {
      await BulutKayit._arka.yaz(u.uid, payload);
      esitlemeYaz({ uid: u.uid, son: ua, oz: ozet(save) });
      sonYerelOz = ozet(save);
      sonBasari = Date.now();
      durum = "esit";
      durumGuncelle();
    } catch (e) {
      durum = "bekliyor";
      durumGuncelle();
      console.warn("ESL1 buluta yazma hatası", e);
    }
  }

  function uygula(uid, bulut) {
    const yerelCihaz = {};
    for (const k of CIHAZ_ALANLARI) {
      if (k !== "guncellenme" && save[k] !== undefined) yerelCihaz[k] = save[k];
    }

    uyguluyor = true;
    try {
      for (const k of Object.keys(save)) delete save[k];
      Object.assign(save, bulut.save, yerelCihaz);
      save.guncellenme = bulut.updatedAt;
      persistSave();
      Object.assign(save, loadSave());
      if (typeof dengeGocuUygula === "function") dengeGocuUygula();
      persistSave();
    } finally {
      uyguluyor = false;
    }

    esitlemeYaz({ uid, son: bulut.updatedAt, oz: ozet(save) });
    sonYerelOz = ozet(save);
    sonBasari = Date.now();
    ertelendi = false;
    durum = "esit";

    try { if (typeof refreshAccountScreen === "function") refreshAccountScreen(); } catch (_) {}
    try { if (typeof showToast === "function") showToast(t("☁ En son kaydın yüklendi")); } catch (_) {}
    try { if (typeof goToMenu === "function") goToMenu(); } catch (_) {}
  }

  function hemenYaz() {
    if (zamanlayici) {
      clearTimeout(zamanlayici);
      zamanlayici = null;
      esitle("hemen");
    }
  }

  function isaretle(uid, updatedAt) {
    esitlemeYaz({ uid, son: updatedAt, oz: ozet(save) });
    sonYerelOz = ozet(save);
    durum = "esit";
    sonBasari = Date.now();
    durumGuncelle();
  }

  function oturumDegisti(u) {
    if (dinleyiciKapat) {
      try { dinleyiciKapat(); } catch (_) {}
      dinleyiciKapat = null;
    }

    if (u && !u.isAnonymous) {
      esitle("giris");
      try {
        dinleyiciKapat = BulutKayit._arka.dinle(u.uid, (v) => {
          const e = esitlemeOku();
          if (typeof v === "number" && e.uid === u.uid && v > (e.son || 0)) esitle("canli");
        });
      } catch (_) {}
    } else {
      hazir = true;
      durum = "";
      durumGuncelle();
    }
  }

  function durumGuncelle() {
    const el = document.getElementById("bulut-durum");
    if (!el) return;

    const u = BulutKayit._kullanici();
    if (!u) {
      el.textContent = "";
      return;
    }

    if (durum === "esit") {
      const d = new Date(sonBasari || Date.now());
      const saat = String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
      el.textContent = t("☁ Otomatik eşitleme açık · son: {saat}", { saat });
    } else if (durum === "bekliyor") {
      el.textContent = t("☁ Eşitleme bekliyor (bağlantı yok)");
    } else if (durum === "ertelendi") {
      el.textContent = t("☁ Yeni kayıt oyun bitince yüklenecek");
    } else if (durum === "buyuk") {
      el.textContent = t("☁ Kayıt çok büyük, eşitlenemedi");
    } else {
      el.textContent = t("☁ Otomatik eşitleme açık");
    }
  }

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) hemenYaz();
    else esitle("one");
  });
  window.addEventListener("pagehide", hemenYaz);
  window.addEventListener("online", () => esitle("online"));

  try {
    const App = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App;
    if (App && App.addListener) {
      App.addListener("pause", hemenYaz);
      App.addListener("resume", () => esitle("resume"));
    }
  } catch (_) {}

  setInterval(() => {
    if (ertelendi && !(typeof game !== "undefined" && game.running)) esitle("ertelenen");
  }, 5000);

  setTimeout(() => {
    if (!hazir && !BulutKayit._kullanici()) hazir = true;
  }, 8000);

  const BulutKayit = {
    CIHAZ_ALANLARI,
    hesapOzu,
    karma,
    ozet,
    bosMu,
    karar,
    esitlemeOku,
    esitlemeYaz,
    kaydedildi,
    planla,
    esitle,
    hemenYaz,
    isaretle,
    oturumDegisti,
    durumGuncelle,
    _arka: arka,
    _kullanici: kullanici,
    get hazir() { return hazir; },
    set hazir(v) { hazir = !!v; },
    get ertelendi() { return ertelendi; },
    get durum() { return durum; }
  };

  window.BulutKayit = BulutKayit;
})();
