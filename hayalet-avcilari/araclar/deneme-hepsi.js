/* Deneme sayfasına özel "her şey açık" kipi (yalnız deneme; www/ ve Play paketine girmez).
   Kullanıcı (5 Aralık 2026): "Deneme oyununa özel olarak her bölüme bir tane araç koy. Her bölümde mutlaka bir araç olsun.
   Karakterlerin hepsini aç. Güçlerin, silahların hepsini aç. Deneme oyununa özel olarak bütün her şeyi deneyelim."
   - Her bölümde araç: aracKur sarılır; tür bölüm sırasıyla döner (1. bölüm tank, 2. cip, …), hepsi sırayla denensin.
     Seçilen türe yer bulunamazsa sıradaki tür denenir. Çevrimiçinde dokunulmaz (araç orada kapalı).
   - Bütün karakterler, kostümler, envanter silahları, petler, ikinci bot, +1 kalp, yardımcı bot, balon açık.
   - Tek kullanımlık güçler (bomba, dondurma, şimşek…) her karakterde sürekli dolu (9).
   - 🧪 Sınama sürerken (window.__denemeSinamaCalisiyor) ikisi de devre dışı: sınama kilitli/satın alma durumlarını kendisi kurar.
   - Totemler: açılma eşiği karakterin toplam geliştirmesi (en yüksek eşik 24); her geliştirme en az 6 yapılır, totem seviyeleri 5. */
(function () {
  "use strict";
  const cevrimici = () => typeof online !== "undefined" && online && online.mode;
  const sinamada = () => !!window.__denemeSinamaCalisiyor; // 🧪 sınama kendi kaydını kurar (satın alma, kilit): o sürerken dokunma

  // ---- her bölümde araç ----
  const asilArac = window.aracKur;
  if (typeof asilArac === "function") {
    window.aracKur = function (zorla, zorlaTur) {
      if (zorla || zorlaTur || cevrimici() || sinamada() || typeof game === "undefined" || !game || typeof ARAC_HAZIR === "undefined") {
        return asilArac.apply(this, arguments);
      }
      const liste = ARAC_HAZIR.filter((k) => typeof ARAC_TURLERI !== "undefined" && ARAC_TURLERI[k]);
      if (!liste.length) return asilArac.apply(this, arguments);
      const lv = Math.max(1, game.level || 1);
      let r = null;
      for (let i = 0; i < liste.length && !r; i++) {
        if (i > 0) game.aracSonSeviye = lv - 1; // tohum yenilenmesin (aynı bölüm, başka tür)
        r = asilArac.call(this, true, liste[(lv - 1 + i) % liste.length]);
      }
      return r;
    };
  }

  // ---- her şey açık ----
  const GELISTIRME_EN_AZ = 6; // 4 geliştirme × 6 = 24 = en yüksek totem eşiği (şimşek)
  const hepsiniAc = () => {
    if (typeof save !== "object" || !save || cevrimici() || sinamada()) return;
    let degisti = false;
    const ac = (nesne, k) => { if (nesne && !nesne[k]) { nesne[k] = true; degisti = true; } };
    if (typeof CHARACTERS === "object") {
      save.unlockedChars = save.unlockedChars || {};
      save.unlockedCostumes = save.unlockedCostumes || {};
      save.upgradesByChar = save.upgradesByChar || {};
      for (const k of Object.keys(CHARACTERS)) {
        ac(save.unlockedChars, k);
        const liste = save.unlockedCostumes[k] = Array.isArray(save.unlockedCostumes[k]) ? save.unlockedCostumes[k] : [0];
        const n = typeof COSTUMES === "object" && Array.isArray(COSTUMES[k]) ? COSTUMES[k].length : 1;
        for (let i = 0; i < n; i++) if (!liste.includes(i)) { liste.push(i); degisti = true; }
        const u = save.upgradesByChar[k] = save.upgradesByChar[k] || { speed: 0, damage: 0, fireRate: 0, range: 0 };
        for (const s of ["speed", "damage", "fireRate", "range"]) {
          if (!((Number(u[s]) | 0) >= GELISTIRME_EN_AZ)) { u[s] = GELISTIRME_EN_AZ; degisti = true; }
        }
        if (typeof WEAPONS === "object" && typeof ensureAmmoStock === "function") {
          const stok = ensureAmmoStock(k);
          for (const w of Object.keys(WEAPONS)) {
            const tavan = WEAPONS[w].max || 9;
            if (stok[w] < tavan) { stok[w] = tavan; degisti = true; }
          }
        }
      }
    }
    save.ownedGuns = save.ownedGuns || {};
    if (typeof GUNS === "object") for (const k of Object.keys(GUNS)) ac(save.ownedGuns, k);
    save.ownedPets = save.ownedPets || {};
    if (typeof PETLER === "object") for (const k of Object.keys(PETLER)) ac(save.ownedPets, k);
    for (const k of ["extraBot", "extraHeart", "bot1", "balon"]) ac(save, k);
    if (typeof DENGE === "object" && DENGE.totem && DENGE.totem.sv) {
      save.totemSv = save.totemSv || {};
      for (const k of Object.keys(DENGE.totem.esik)) {
        if ((save.totemSv[k] || 0) < DENGE.totem.sv.max) { save.totemSv[k] = DENGE.totem.sv.max; degisti = true; }
      }
    }
    if (degisti) { try { if (typeof persistSave === "function") persistSave(); } catch (_) {} }
  };
  window.__denemeHepsiniAc = hepsiniAc;
  hepsiniAc();
  setInterval(hepsiniAc, 2000);
})();
