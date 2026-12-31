// www/bot-dayanim.js — BDY1 (20 Ara 2026, kullanıcı: "Botun canı düşebilsin. Düşünce bozulsun. Canı düştükçe daha yavaş hareket
// etsin. Sonra tamir etmek için para harcansın."): satın alınmış yardımcı botların kalıcı dayanıklılığı (0–100, kayıtta
// save.botDayan.b1 / b2). Hayalet değince ve düşman mermisi değince düşer; düştükçe bot yavaşlar; 0'da bozulur (durur, ateş etmez,
// duman çıkarır, sonraki oyuna gelmez). Mağazanın Efsane bölümünde parayla tamir edilir (puan başına BDY.PARA).
// Oyuncunun bota ateş ettiği eski oyun (damageBot, 6 can, kalp düşer) ayrıdır ve dayanıklılığa dokunmaz.

const BDY = { TEMAS: 6, MERMI: 4, BOSS: 12, BEKLE: 0.8, PARA: 30, HIZ_EN_AZ: 0.45 };

function botDayanimKayit() {
  if (!save.botDayan || typeof save.botDayan !== "object") save.botDayan = { b1: 100, b2: 100 };
  for (const k of ["b1", "b2"]) if (!Number.isFinite(save.botDayan[k])) save.botDayan[k] = 100;
  return save.botDayan;
}
function botAnahtar(b) { return b && b === game.bot2 ? "b2" : "b1"; }
// Dayanıklılık yalnız satın alınmış bota işler (ilk bölümlerdeki deneme botu ve satın alınmamış Dünya Turu botu hiç yıpranmaz)
function botDayanimEtkin(b) {
  if (!b || (typeof online !== "undefined" && online.mode)) return false;
  return b === game.bot2 ? !!save.extraBot : !!save.bot1;
}
function botDayanim(b) {
  if (!botDayanimEtkin(b)) return 100;
  return Math.max(0, Math.min(100, botDayanimKayit()[botAnahtar(b)]));
}
function botBozukMu(b) { return botDayanimEtkin(b) && botDayanim(b) <= 0; }
function botHizCarpan(b) {
  if (!botDayanimEtkin(b)) return 1;
  const d = botDayanim(b);
  return d <= 0 ? 0 : BDY.HIZ_EN_AZ + (1 - BDY.HIZ_EN_AZ) * (d / 100);
}

function botDayanimHasar(b, miktar) {
  if (!botDayanimEtkin(b) || botBozukMu(b)) return;
  const simdi = performance.now();
  if (b._bdyT && simdi - b._bdyT < BDY.BEKLE * 1000) return; // aynı anda üst üste hasar yok
  b._bdyT = simdi;
  const k = botDayanimKayit(), a = botAnahtar(b);
  k[a] = Math.max(0, k[a] - miktar);
  b.hitFlash = 0.25;
  if (typeof spawnHitParticles === "function") spawnHitParticles(b.x, b.y);
  if (k[a] <= 0) {
    b.bozuk = true;
    if (typeof spawnDeathParticles === "function") spawnDeathParticles(b.x, b.y);
    if (typeof audio === "object" && typeof audio.botOl === "function") audio.botOl();
    if (typeof showToast === "function") showToast(t("🔧 Bot bozuldu! Mağazadan tamir edebilirsin."));
    try { persistSave(); } catch (_) {}
  } else if (k[a] <= 30 && !b._bdyUyari) {
    b._bdyUyari = true;
    if (typeof showToast === "function") showToast(t("⚠️ Bot çok hasarlı, yavaşladı!"));
  }
}

// Hayalet teması (game.js hayalet döngüsü): iki botu da dener
function botTemasHasar(g) {
  if (!g || g.temassiz) return;
  for (const b of [game.bot, game.bot2]) {
    if (!b || !botDayanimEtkin(b)) continue;
    if (Math.hypot(g.x - b.x, g.y - b.y) < g.r + b.r) botDayanimHasar(b, g.isBoss ? BDY.BOSS : BDY.TEMAS);
  }
}
// Düşman mermisi (game.js düşman mermi döngüsü): bota değdiyse true (mermi silinir)
function botMermiHasar(p) {
  for (const b of [game.bot, game.bot2]) {
    if (!b || !botDayanimEtkin(b) || botBozukMu(b)) continue;
    if (Math.hypot(p.x - b.x, p.y - b.y) < b.r + 7) { botDayanimHasar(b, BDY.MERMI); return true; }
  }
  return false;
}

// Bozuk bot: yerinde durur, ara ara duman çıkarır (updateBot başında çağrılır; true dönerse bot bu kare başka iş yapmaz)
function botBozukGuncelle(b, dt) {
  if (!botBozukMu(b)) return false;
  b.bozuk = true;
  b.aimRaise = Math.max(0, (b.aimRaise || 0) - dt * 4);
  b.walkTimer = 0;
  b._duman = (b._duman || 0) + dt;
  if (b._duman > 0.35 && game.particles) {
    b._duman = 0;
    const k = (b._dumanSay = ((b._dumanSay || 0) + 1) % 5);
    game.particles.push({ x: b.x - 6 + k * 3, y: b.y - 34, vx: (k - 2) * 6, vy: -28, life: 0.9, color: "#6b7280" });
  }
  return true;
}

// Bot etiketinin altındaki dayanıklılık çubuğu (botEtiketi'nden)
function botDayanimCiz(ctx, b) {
  if (!botDayanimEtkin(b)) return;
  const d = botDayanim(b);
  if (d >= 100) return;
  const w = 34, y = b.y - 32;
  ctx.save();
  if (d <= 0) {
    ctx.font = "800 11px Nunito, sans-serif"; ctx.textAlign = "center"; ctx.lineWidth = 3; ctx.strokeStyle = "#000"; ctx.fillStyle = "#fca5a5";
    const yazi = t("🔧 Bozuk");
    ctx.strokeText(yazi, b.x, y + 4); ctx.fillText(yazi, b.x, y + 4);
  } else {
    ctx.fillStyle = "rgba(0,0,0,0.6)"; ctx.fillRect(b.x - w / 2 - 1, y - 1, w + 2, 5);
    ctx.fillStyle = d > 60 ? "#38bdf8" : d > 30 ? "#f59e0b" : "#ef4444";
    ctx.fillRect(b.x - w / 2, y, w * d / 100, 3);
  }
  ctx.restore();
}

// Oyun başında bozuk bot gelmez (bir kez uyarılır)
function botBaslangicDenetle() {
  if (!game || (typeof online !== "undefined" && online.mode)) return;
  let uyar = false;
  if (game.bot && botBozukMu(game.bot)) { game.bot = null; uyar = true; }
  if (game.bot2 && botBozukMu(game.bot2)) { game.bot2 = null; uyar = true; }
  if (uyar && typeof showToast === "function") setTimeout(() => { if (game.running) showToast(t("🔧 Botun bozuk. Mağazada tamir edebilirsin.")); }, 2500);
}

// Botu tamir eder (mağaza ve ONR1 onarım merkezi); para yetmezse ya da bot sağlamsa false
function botTamirEt(a) {
  const bedel = botTamirBedeli(a);
  if (bedel <= 0 || (save.para || 0) < bedel) return false;
  save.para -= bedel;
  botDayanimKayit()[a] = 100;
  persistSave();
  for (const b of [game.bot, game.bot2]) if (b && botAnahtar(b) === a) { b.bozuk = false; b._bdyUyari = false; }
  if (typeof efsaneHemenUygula === "function") efsaneHemenUygula(a === "b1" ? "bot1" : "extraBot"); // süren oyunda bot geri gelir
  return true;
}
function botTamirBedeli(a) { return Math.ceil((100 - Math.max(0, Math.min(100, botDayanimKayit()[a]))) * BDY.PARA); }

// Mağaza satırı (Efsane bölümü): sahip olunan ve hasarlı her bot için "Tamir et" düğmesi
function botTamirSatiri() {
  const k = botDayanimKayit();
  const kutu = document.createElement("div");
  const botlar = [];
  if (save.bot1) botlar.push(["b1", t("🤖 Yardımcı Bot")]);
  if (save.extraBot) botlar.push(["b2", t("🤖 İkinci Bot")]);
  for (const [a, ad] of botlar) {
    const d = Math.round(Math.max(0, k[a]));
    const item = document.createElement("div");
    item.className = "shop-item bot-tamir";
    const bedel = botTamirBedeli(a);
    item.innerHTML = `<div class="item-icon">🔧</div><div class="item-info"><div class="item-name">${escapeHtml(t("{ad} tamiri", { ad }))}</div>` +
      `<div class="item-desc">${escapeHtml(d <= 0 ? t("Bozuk: tamir edilmeden oyuna gelmez.") : t("Dayanıklılık: %{d}. Hasar aldıkça yavaşlar.", { d }))}</div>` +
      `<div class="kol-cubuk bot-tamir-cubuk"><i style="width:${d}%"></i></div></div>`;
    const btn = document.createElement("button");
    if (bedel <= 0) { btn.textContent = t("✓ Sağlam"); btn.disabled = true; }
    else {
      btn.textContent = `🔧 ${bedel} 💰`;
      btn.disabled = save.para < bedel;
      btn.onclick = () => {
        if (!botTamirEt(a)) return;
        if (typeof audio === "object" && audio.buy) audio.buy();
        if (typeof showToast === "function") showToast(t("🔧 Bot tamir edildi!"));
        if (typeof refreshShop === "function") refreshShop();
      };
    }
    item.appendChild(btn);
    kutu.appendChild(item);
  }
  return kutu;
}
