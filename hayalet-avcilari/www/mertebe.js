// www/mertebe.js — MRT1 (19 Ara 2026, kullanıcı: "Avcı mertebeleri ekleyelim. Kupa sayısına göre, yani geçilen bölüm sayısına göre
// bir mertebesi olsun. Kademe sayısını sen belirle"): bütün oyunlarda geçilen bölümlerin toplamına göre 8 kademe.
// Eski oyuncular için başlangıç: en yüksek bölüm rekoru − 1 (o kadar bölümü en az bir kez geçmişlerdir).

const MERTEBELER = [
  { esik: 0, ikon: "🕯️", ad: () => t("Çırak Avcı") },
  { esik: 10, ikon: "🔦", ad: () => t("Acemi Avcı") },
  { esik: 30, ikon: "🎯", ad: () => t("Avcı") },
  { esik: 60, ikon: "🛡️", ad: () => t("Usta Avcı") },
  { esik: 100, ikon: "⚔️", ad: () => t("Kahraman Avcı") },
  { esik: 160, ikon: "👻", ad: () => t("Hayalet Ustası") },
  { esik: 250, ikon: "🌟", ad: () => t("Efsane Avcı") },
  { esik: 400, ikon: "👑", ad: () => t("Büyük Üstat") },
];

function gecilenToplam() {
  if (typeof save !== "object" || !save) return 0;
  if (!Number.isFinite(save.gecilenToplam)) save.gecilenToplam = Math.max(0, (save.highestLevel || 1) - 1);
  return save.gecilenToplam;
}

function mertebeAl(n) {
  let i = 0;
  for (let k = 0; k < MERTEBELER.length; k++) if (n >= MERTEBELER[k].esik) i = k;
  const m = MERTEBELER[i], son = MERTEBELER[i + 1] || null;
  return { i, ikon: m.ikon, ad: m.ad(), sonraki: son ? { ikon: son.ikon, ad: son.ad(), kalan: son.esik - n, esik: son.esik } : null, taban: m.esik };
}

function mertebeIlerle(gecilen) {
  const g = Math.max(0, Math.floor(gecilen || 0));
  if (!g) return;
  const eski = mertebeAl(gecilenToplam());
  save.gecilenToplam = gecilenToplam() + g;
  const yeni = mertebeAl(save.gecilenToplam);
  if (yeni.i > eski.i) {
    setTimeout(() => {
      if (typeof showToast === "function") showToast(t("🎖 Yeni mertebe: {ikon} {ad}!", { ikon: yeni.ikon, ad: yeni.ad }));
      if (typeof konfetiPatlat === "function") { try { konfetiPatlat(); } catch (_) { /* yok */ } }
    }, 1200);
  }
}

function mertebeYaz() {
  const el = document.getElementById("menu-mertebe");
  if (!el) return;
  const m = mertebeAl(gecilenToplam());
  el.textContent = `${m.ikon} ${m.ad}`;
  el.title = m.sonraki ? t("Sonraki mertebe {ikon} {ad}: {n} bölüm daha", { ikon: m.sonraki.ikon, ad: m.sonraki.ad, n: m.sonraki.kalan }) : t("En yüksek mertebe!");
}

function mertebeGoster() {
  const n = gecilenToplam();
  const m = mertebeAl(n);
  const satir = m.sonraki
    ? t("{ikon} {ad} · Geçilen bölüm: {n} · Sonraki {ikon2} {ad2}: {k} bölüm daha", { ikon: m.ikon, ad: m.ad, n, ikon2: m.sonraki.ikon, ad2: m.sonraki.ad, k: m.sonraki.kalan })
    : t("{ikon} {ad} · Geçilen bölüm: {n} · En yüksek mertebe!", { ikon: m.ikon, ad: m.ad, n });
  if (typeof showToast === "function") showToast(satir);
}
