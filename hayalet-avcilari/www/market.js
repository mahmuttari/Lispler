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
   Mevcut kodu değiştirmez: yolculukEvKur, _evGuncelle, evCiz, goToMenu, endGame, quitToMenu, startGame sarılır.
   MRK2: market binası her ülkeye / klasik temaya özel ChatGPT resmi ("pr-market-<kod>"); resim yoksa evin üstüne tabela (eski görünüm). */
(function () {
  "use strict";
  const MARKET = { aralik: 3 };
  window.MARKET = MARKET;
  const marketBolumu = (n) => Number.isFinite(n) && n > 0 && n % MARKET.aralik === 0;
  window.marketBolumu = marketBolumu;
  // MRK2: ülkeye / klasik temaya özel market binası (ChatGPT, gorsel/CHATGPT-ISTEMI-MARKET.md): "pr-market-<ülke kodu | temaN>"
  function marketAnahtari() {
    try { const u = typeof turUlkesi === "function" ? turUlkesi() : null; if (u && u.kod) return u.kod; } catch (_) {}
    return "tema" + ((((game.level || 1) - 1) % 6 + 6) % 6 + 1);
  }
  window.marketAnahtari = marketAnahtari;
  // Bina kutusu (dünya): evin yüksekliğinin 1,15 katı, tabanı evin tabanında; resmin alt-ortadaki kapısı evin kapı noktasıyla aynı x'te
  function marketKutu(ev, resim) {
    const h = ev.h * 1.15, w = h * resim.width / resim.height;
    return { x: ev.kapi.x - w / 2, y: ev.y + ev.h - h, w, h };
  }
  window.marketKutu = marketKutu;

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
    if (game.ev && marketBolumu(game.level)) { game.ev.market = true; game.ev._marketIpucu = false; game.ev._marketBekle = false; game.ev.marketK = marketAnahtari(); }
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

  // Çizim: market binası resmi varsa evin yerine o (gölge, kapı parıltısı, bekleme halkası, tabela); yoksa ev + tabela (MRK1)
  sar("evCiz", function (eski, a) {
    const ev = game.ev, ctx = a[0], kip = a[1], cam = a[2], W = a[3], H = a[4], Z = a[5], simdi = a[6];
    const resim = ev && ev.market && typeof gorsel === "function" ? gorsel("pr-market-" + (ev.marketK || marketAnahtari())) : null;
    if (!resim) { eski.apply(this, a); if (ev && ev.market && kip === "on") tabela(ctx, ev, cam, W, H, simdi, null); return; }
    const k = marketKutu(ev, resim);
    if (k.x + k.w < cam.x || k.x > cam.x + W || k.y + k.h < cam.y || k.y > cam.y + H) return;
    const alt = ev.y + ev.h * 0.92;
    const on = Z ? Z.onKutu(k.x, k.y, k.w, k.h, alt) : false;
    if (kip === "arka" && on) return;
    if (kip === "on" && !on) { tabela(ctx, ev, cam, W, H, simdi, k); return; }
    const eskiA = ctx.globalAlpha;
    if (on) { const al = Z.alfa(ev, k.x, k.y, k.w, k.h); if (al !== 1) ctx.globalAlpha = eskiA * al; }
    const az = typeof aeAzHareket === "function" && aeAzHareket();
    ctx.save();
    ctx.fillStyle = "rgba(0, 0, 0, 0.24)";
    ctx.beginPath(); ctx.ellipse(ev.kapi.x, alt - 2, k.w * 0.46, ev.h * 0.08, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.drawImage(resim, k.x, k.y, k.w, k.h);
    // kapı parıltısı ve bekleme halkası (evCiz'deki gibi; kapı resmin alt ortasında)
    const cx = ev.kapi.x, cy = k.y + k.h * 0.8, r = k.w * 0.17;
    const nabiz = az ? 0.5 : 0.5 + 0.5 * Math.sin((simdi / 2000) * Math.PI * 2 + ev.x * 0.01);
    ctx.save();
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, `rgba(253, 224, 71, ${0.18 + 0.22 * nabiz})`); g.addColorStop(1, "rgba(253, 224, 71, 0)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    if (ev.ilerleme > 0) {
      const f = Math.min(1, ev.ilerleme / SANDIK.evBekleme), hr = Math.max(18, k.w * 0.1);
      ctx.lineWidth = 5; ctx.lineCap = "round";
      ctx.strokeStyle = "rgba(0, 0, 0, 0.35)"; ctx.beginPath(); ctx.arc(cx, cy, hr, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = "#fde047"; ctx.beginPath(); ctx.arc(cx, cy, hr, -Math.PI / 2, -Math.PI / 2 + f * Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
    ctx.globalAlpha = eskiA;
    if (kip === "on") tabela(ctx, ev, cam, W, H, simdi, k);
  });

  // Tabela "🛒 MARKET": binanın (resim varsa) çatısının üstünde, yoksa evin kapısının üstünde; ekranın üstünden taşmaz
  function tabela(ctx, ev, cam, W, H, simdi, k) {
    if (ev.x + ev.w < cam.x || ev.x > cam.x + W || ev.y + ev.h < cam.y || ev.y > cam.y + H) return;
    const yazi = t("🛒 MARKET"), cx = k ? ev.kapi.x : ev.x + ev.w / 2;
    const az = typeof aeAzHareket === "function" && aeAzHareket();
    const salla = az ? 0 : Math.sin((simdi || 0) / 380) * 2.5;
    ctx.save();
    ctx.font = "bold 20px system-ui, sans-serif";
    const gw = Math.max(110, ctx.measureText(yazi).width + 28), gh = 34, x = cx - gw / 2;
    let y;
    if (k) y = Math.min(Math.max(k.y - gh * 0.6, cam.y + 56), k.y + k.h * 0.55) + salla;
    else {
      const tab = SANDIK.evler[ev.k], kapiUst = tab && tab.kapiYer ? ev.y + tab.kapiYer[1] * ev.h : ev.y + ev.h * 0.45;
      y = Math.max(kapiUst - gh - 6, ev.y + 4);
      y = Math.min(Math.max(y, cam.y + 56), kapiUst - gh * 0.4) + salla;
    }
    ctx.fillStyle = "rgba(0, 0, 0, 0.28)";
    const kutu = (kx, ky) => { ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(kx, ky, gw, gh, 10); else ctx.rect(kx, ky, gw, gh); };
    kutu(x + 3, y + 4); ctx.fill();
    ctx.fillStyle = "#15803d"; ctx.strokeStyle = "#fde047"; ctx.lineWidth = 3;
    kutu(x, y); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#ffffff"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(yazi, cx, y + gh / 2 + 1);
    ctx.restore();
  }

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
    const oyunda = !!game.running; // DNT-A-1: oyun market açıkken (sarılmamış bir yoldan) bittiyse emanet kasada kalır
    const geri = oyunda ? Math.max(0, Math.min(save.para, emanet - harcanan)) : 0; // DNT-A-1: bitmiş oyunun runPara'sına taşınıp yok olmasın
    save.para -= geri; game.runPara = (game.runPara || 0) + geri; emanet = 0;
    try { persistSave(); } catch (_) {}
    const p = game.player;
    if (oyunda && p && eskiStat && p.charKey === eskiKarakter) { // DNT-A-1: biten oyuna yansıtılmaz; geliştirme bu oyuna da: yalnız fark kadar (geçici güç etkileri bozulmaz)
      const y = computeStats(eskiKarakter);
      p.speed += (y.speed - eskiStat.speed) * 60;
      p.damage += y.damage - eskiStat.damage;
      p.fireDelay += y.fireDelay - eskiStat.fireDelay;
      const mf = y.range - eskiStat.range; // GZD1: araçtayken menzil araçta saklıdır (inince geri yazılır); fark oraya eklenir
      if (game._aracIci && typeof aracTank !== "undefined" && aracTank && typeof aracTank._range === "number") aracTank._range += mf;
      else p.range += mf;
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

  // ---------- MRK-A1: satılık araçlar (yalnız market kapısından açılan mağazada, tek kişilik) ----------
  function marketAracTohum(ev) {
    const s = String(ev.marketK || marketAnahtari()) + ":" + Math.round(ev.kapi ? ev.kapi.x : (ev.x || 0));
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
    return h >>> 0;
  }
  function marketAracBolumu(content) {
    if (!acik || online.mode || !game.ev || !content || typeof aracMarketTurleri !== "function" || typeof aracSatinKur !== "function") return;
    const ev = game.ev, turler = aracMarketTurleri(marketAracTohum(ev), game.level || 1);
    if (!turler.length) return;
    const alinan = ev._aracAlinan || (ev._aracAlinan = {});
    const baslik = document.createElement("div");
    baslik.className = "upgrade-header market-arac-baslik";
    baslik.textContent = t("🚗 Satılık araçlar");
    content.appendChild(baslik);
    for (const kod of turler) {
      const tr = ARAC_TURLERI[kod], fiyat = aracMarketFiyat(kod);
      const item = document.createElement("div");
      item.className = "shop-item market-arac";
      item.dataset.arac = kod;
      item.dataset.fiyat = String(fiyat);
      const icon = document.createElement("div");
      icon.className = "item-icon";
      icon.style.fontSize = "26px"; icon.style.display = "flex"; icon.style.alignItems = "center"; icon.style.justifyContent = "center";
      marketAracIkonKoy(icon, kod, tr.ikon); // GOR3B: aracın kendi 3B görüntüsü (yoksa emoji)
      const info = document.createElement("div");
      info.className = "item-info";
      const ad = document.createElement("div");
      ad.className = "item-name";
      ad.textContent = aracAdi(kod);
      const ac = document.createElement("div");
      ac.className = "item-desc";
      ac.textContent = typeof aracSilahAciklama === "function" ? aracSilahAciklama(tr) : "";
      info.append(ad, ac);
      const btn = document.createElement("button");
      if (alinan[kod]) { btn.textContent = t("✓ Alındı"); btn.disabled = true; }
      else {
        btn.textContent = `💰 ${fiyat}`;
        btn.disabled = save.para < fiyat;
        btn.onclick = () => marketAracAl(kod);
      }
      item.append(icon, info, btn);
      content.appendChild(item);
    }
  }
  // GOR3B: araç kartının simgesi aracın kendi 3B görüntüsü (araç düğmesi gibi Arac3D.ikon); hazır değilse emoji, model gelince yenilenir
  function marketAracIkonKoy(icon, kod, emoji) {
    const A = window.Arac3D;
    let src = null;
    try { src = A && A.hazir && typeof A.ikon === "function" ? A.ikon(kod) : null; } catch (_) { src = null; }
    if (src) {
      icon.textContent = "";
      const im = document.createElement("img");
      im.className = "market-arac-resim"; im.src = src; im.alt = ""; im.draggable = false;
      im.style.width = "44px"; im.style.height = "44px"; im.style.objectFit = "contain";
      icon.appendChild(im);
      delete icon.dataset.emoji;
      return true;
    }
    icon.textContent = emoji;
    icon.dataset.emoji = "1";
    return false;
  }
  function marketAracIkonlariYenile() {
    for (const item of document.querySelectorAll("#shop-content .shop-item.market-arac")) {
      const icon = item.querySelector(".item-icon[data-emoji]");
      const tr = typeof ARAC_TURLERI === "object" ? ARAC_TURLERI[item.dataset.arac] : null;
      if (icon && tr) marketAracIkonKoy(icon, item.dataset.arac, tr.ikon);
    }
  }
  window.addEventListener("arac-3d-hazir", marketAracIkonlariYenile);
  function marketAracAl(kod) {
    const ev = game.ev;
    if (!acik || online.mode || !ev || typeof aracSatinKur !== "function") return;
    const alinan = ev._aracAlinan || (ev._aracAlinan = {});
    const fiyat = aracMarketFiyat(kod);
    if (alinan[kod] || save.para < fiyat) return;
    if (!aracSatinKur(kod)) { showToast(t("🚗 Araç için uygun yer bulunamadı")); return; }
    save.para -= fiyat;
    alinan[kod] = true;
    if (typeof audio !== "undefined" && audio.buy) audio.buy();
    kaydet("market araç alındı: " + kod + " (" + fiyat + ")");
    marketKapat();
    showToast(t("🚗 {ad} market kapısının yanında!", { ad: aracAdi(kod) }));
  }
  window.marketAracBolumu = marketAracBolumu;

  window.marketAc = marketAc;
  window.marketKapat = marketKapat;
  window.marketAcikMi = () => acik;

  // Oyun market açıkken biterse / menüye dönülürse önce market kapanır (emanet para oyun içi paraya döner, sonra hesaplanır)
  // DNT-A-1: çevrimiçi tur sonu (turSonu → oyunSonu), oda kapanması (odaKapandi), odadan çıkma (odadanCik), arkadaş daveti
  // (davetiKabulEt → oyunSonu) ve parçalı yükleme (startGameParcali) endGame'den geçmez: market bunlarda da önce kapanır
  for (const ad of ["endGame", "quitToMenu", "startGame", "startGameParcali", "oyunSonu", "odaKapandi", "odadanCik"]) sar(ad, function (eski, a) { if (acik) marketKapat(); return eski.apply(this, a); });
  // Geri düğmesi / Android geri tuşu markette oyundan çıkarmaz, markete kapatır
  sar("goToMenu", function (eski, a) { if (acik) { marketKapat(); return; } return eski.apply(this, a); });
})();
