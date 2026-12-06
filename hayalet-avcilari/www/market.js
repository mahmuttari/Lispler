/* Hayalet Avcıları — oyun içi market (MRK1, 7 Aralık 2026).
   Kullanıcı: "3 bölümde bir market bulalım haritada orada geliştirme ve silah cephane satın alınabilsin".
   - 3., 6., 9. … bölümde haritanın girilebilir evi (EV2, sandik.js / yolculuk.js'in yerleştirdiği) market olur: üstünde
     "🛒 MARKET" tabelası, ganimet yerine kapıda 0,5 sn durunca mağaza açılır. Yerleşim, çarpışma ve yol denetimleri evinkidir.
   - Mağaza menüdeki mağazanın aynısıdır (aynı fiyatlar: denge değişmez), yalnız Güçler (geliştirme), Cephane ve Silahlar sekmeleri.
   - Bu oyunda toplanan para da harcanır (oyun içi para ölümde kaybolmadığı için ekonomi değişmez): açılışta oyun içi para
     kasaya emanet konur, kapanışta harcanmayan kısmı oyun içi paraya döner (harcama önce oyun içi paradan sayılır).
   - Tek kişilikte oyun duraklar. Çevrimiçinde oyun durmaz; marketteyken avcı hedeflenmez ve hasar almaz.
   - Alınan geliştirme o anki oyuna da yansır (fark kadar), alınan silah kuşanılınca hemen kullanılır, cephane çubuğu yenilenir.
   - Market tekrar tekrar girilebilir: çıkınca kapıdan uzaklaşıp dönmek gerekir.
   Mevcut kodu değiştirmez: yolculukEvKur, _evGuncelle, evCiz, goToMenu, endGame, quitToMenu, startGame sarılır. */
(function () {
  "use strict";
  const MARKET = { aralik: 3 };
  window.MARKET = MARKET;
  const marketBolumu = (n) => Number.isFinite(n) && n > 0 && n % MARKET.aralik === 0;
  window.marketBolumu = marketBolumu;

  let acik = false, emanet = 0, acilisPara = 0, eskiStat = null, eskiKarakter = null, koruma = 0;
  const kaydet = (m) => { try { if (window.oyunKaydi) window.oyunKaydi.yaz("süreç", m); } catch (_) {} };

  function sar(ad, fn) {
    const eski = window[ad];
    if (typeof eski !== "function") return;
    const yeni = function () { return fn.call(this, eski, arguments); };
    for (const k of Object.keys(eski)) yeni[k] = eski[k]; // başka sarmalayıcıların işaretleri (kayit.js __kayit) korunur
    window[ad] = yeni;
  }

  // ---------- ev → market ----------
  sar("yolculukEvKur", function (eski, a) {
    const r = eski.apply(this, a);
    if (game.ev && marketBolumu(game.level)) { game.ev.market = true; game.ev._marketIpucu = false; game.ev._marketBekle = false; }
    return r;
  });

  sar("_evGuncelle", function (eski, a) {
    const ev = game.ev;
    if (!ev || !ev.market) return eski.apply(this, a);
    const dt = a[0], p = a[1], acabilir = a[2];
    const d = Math.hypot(p.x - ev.kapi.x, p.y - ev.kapi.y);
    if (!ev._marketIpucu && acabilir && d < SANDIK.ipucuUzak) { ev._marketIpucu = true; showToast(t("🛒 Market burada! Kapıya gel, alışveriş yap.")); }
    if (ev._marketBekle) { if (d > SANDIK.evTetik + 24) ev._marketBekle = false; ev.ilerleme = 0; return; }
    if (!acabilir || acik || d > SANDIK.evTetik) { ev.ilerleme = 0; return; }
    ev.ilerleme = (ev.ilerleme || 0) + dt;
    if (ev.ilerleme < SANDIK.evBekleme) return;
    ev.ilerleme = 0; ev._marketBekle = true;
    marketAc();
  });

  // Tabela: evin çatısının üstünde (dünya koordinatı; evCiz kamerayla kaydırılmış bağlamda çizer)
  sar("evCiz", function (eski, a) {
    eski.apply(this, a);
    const ev = game.ev, ctx = a[0], kip = a[1], cam = a[2], W = a[3], H = a[4], simdi = a[6];
    if (!ev || !ev.market || kip !== "on") return;
    if (ev.x + ev.w < cam.x || ev.x > cam.x + W || ev.y + ev.h < cam.y || ev.y > cam.y + H) return;
    const yazi = t("🛒 MARKET"), cx = ev.x + ev.w / 2;
    const az = typeof aeAzHareket === "function" && aeAzHareket();
    const salla = az ? 0 : Math.sin((simdi || 0) / 380) * 2.5;
    ctx.save();
    ctx.font = "bold 20px system-ui, sans-serif";
    const gw = Math.max(110, ctx.measureText(yazi).width + 28), gh = 34, x = cx - gw / 2;
    // kapının hemen üstünde, cephede; ev ekranın üstünden taşıyorsa tabela görünür alana iner (kapıyı örtmeden)
    const tab = SANDIK.evler[ev.k], kapiUst = tab && tab.kapiYer ? ev.y + tab.kapiYer[1] * ev.h : ev.y + ev.h * 0.45;
    let y = Math.max(kapiUst - gh - 6, ev.y + 4);
    y = Math.min(Math.max(y, cam.y + 56), kapiUst - gh * 0.4) + salla;
    ctx.fillStyle = "rgba(0, 0, 0, 0.28)";
    const kutu = (kx, ky) => { ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(kx, ky, gw, gh, 10); else ctx.rect(kx, ky, gw, gh); };
    kutu(x + 3, y + 4); ctx.fill();
    ctx.fillStyle = "#15803d"; ctx.strokeStyle = "#fde047"; ctx.lineWidth = 3;
    kutu(x, y); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#ffffff"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(yazi, cx, y + gh / 2 + 1);
    ctx.restore();
  });

  // ---------- mağaza penceresi ----------
  function ekranHazirla() {
    const ekran = document.getElementById("screen-shop");
    if (!ekran) return null;
    if (!ekran.querySelector(".market-not")) {
      const h2 = ekran.querySelector("h2");
      const not = document.createElement("div");
      not.className = "market-not";
      if (h2) h2.after(not); else ekran.querySelector(".menu-content").prepend(not);
      const don = document.createElement("button");
      don.className = "btn btn-big market-don";
      don.onclick = () => marketKapat();
      const geri = ekran.querySelector(".btn-geri");
      (geri ? geri.parentNode : ekran.querySelector(".menu-content")).appendChild(don);
    }
    ekran.querySelector(".market-not").textContent = t("🛒 Market — bu oyunda topladığın para da sayılır") +
      (online.mode ? " · " + t("Çevrimiçi oyun durmaz; markette hayaletler sana dokunamaz.") : "");
    ekran.querySelector(".market-don").textContent = t("▶ Oyuna dön");
    return ekran;
  }

  function marketAc() {
    if (acik || !game.player || !game.running) return;
    const ekran = ekranHazirla();
    if (!ekran) return;
    acik = true;
    if (online.mode) {
      game.menude = true;
      const p = game.player;
      koruma = setInterval(() => { const q = game.player; if (!q) return; q.invisibleUntil = Math.max(q.invisibleUntil || 0, performance.now() + 400); q.invuln = Math.max(q.invuln || 0, 0.5); }, 100);
      p.invisibleUntil = Math.max(p.invisibleUntil || 0, performance.now() + 400); p.invuln = Math.max(p.invuln || 0, 0.5);
    } else { game.paused = true; game._duraklamaBas = performance.now(); }
    emanet = Math.max(0, Number(game.runPara) || 0);
    save.para += emanet; game.runPara = 0;
    acilisPara = save.para;
    eskiKarakter = game.player.charKey;
    eskiStat = computeStats(eskiKarakter);
    ekran.classList.add("active", "market-acik");
    showShopTab("upgrades");
    if (typeof audio !== "undefined" && audio.buy) audio.buy();
    kaydet("market açıldı (bölüm " + game.level + ")");
  }

  function marketKapat() {
    if (!acik) return;
    acik = false;
    const ekran = document.getElementById("screen-shop");
    if (ekran) ekran.classList.remove("active", "market-acik");
    if (koruma) { clearInterval(koruma); koruma = 0; }
    const harcanan = Math.max(0, acilisPara - save.para);
    const geri = Math.max(0, Math.min(save.para, emanet - harcanan));
    save.para -= geri; game.runPara = (game.runPara || 0) + geri; emanet = 0;
    try { persistSave(); } catch (_) {}
    const p = game.player;
    if (p && eskiStat && p.charKey === eskiKarakter) { // geliştirme bu oyuna da: yalnız fark kadar (geçici güç etkileri bozulmaz)
      const y = computeStats(eskiKarakter);
      p.speed += (y.speed - eskiStat.speed) * 60;
      p.damage += y.damage - eskiStat.damage;
      p.fireDelay += y.fireDelay - eskiStat.fireDelay;
      p.range += y.range - eskiStat.range;
    }
    eskiStat = null;
    if (typeof refreshWeaponBar === "function") { try { refreshWeaponBar(); } catch (_) {} }
    if (online.mode) game.menude = false;
    else {
      if (game._duraklamaBas) { oyunSaatiniKaydir(performance.now() - game._duraklamaBas); game._duraklamaBas = 0; }
      game.paused = false;
    }
    game.lastFrame = performance.now();
    kaydet("market kapandı (harcanan " + harcanan + ")");
  }

  window.marketAc = marketAc;
  window.marketKapat = marketKapat;
  window.marketAcikMi = () => acik;

  // Oyun market açıkken biterse / menüye dönülürse önce market kapanır (emanet para oyun içi paraya döner, sonra hesaplanır)
  for (const ad of ["endGame", "quitToMenu", "startGame"]) sar(ad, function (eski, a) { if (acik) marketKapat(); return eski.apply(this, a); });
  // Geri düğmesi / Android geri tuşu markette oyundan çıkarmaz, markete kapatır
  sar("goToMenu", function (eski, a) { if (acik) { marketKapat(); return; } return eski.apply(this, a); });
})();
