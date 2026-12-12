/* Deneme sayfası takılma kaydedici (yalnız deneme; oyuna girmez).
   Her kareyi ölçer; 40 ms'den uzun kareleri o anki oyun durumuyla birlikte toplar ve 15 sn'de bir
   sayfanın veri deposuna (db, "takilma" koleksiyonu) tek belge olarak yazar. Claude bu kayıtları okur.
   TAK2 (5 Aralık 2026): çevrimiçi akış ölçümü ("ag": durum geliş aralığı ort/en uzun, 250/600 ms üstü boşluk, onay bekleyen
   yazım tavanı, oynatma gecikmesi), 🧪 sınama bayrağı ("sinama"), DOM ve tuval sayısı. */
(function () {
  "use strict";
  const ESIK = 40, YAZ_MS = 15000, EN_COK = 60;
  const oturum = "o" + Date.now().toString(36) + "-" + Math.floor(performance.now()).toString(36);
  let son = 0, kareler = 0, top = 0, a33 = 0, a50 = 0, a100 = 0, enUzun = 0, parca = 0;
  const olaylar = [], dagilim = new Array(12).fill(0);
  let uzunGorevler = [];
  try {
    new PerformanceObserver((l) => { for (const e of l.getEntries()) uzunGorevler.push([Math.round(e.startTime), Math.round(e.duration)]); if (uzunGorevler.length > 40) uzunGorevler = uzunGorevler.slice(-40); }).observe({ type: "longtask", buffered: true });
  } catch (_) {}
  // Kare başına kod süresi (update + render) ve drawImage sayısı: kod mu, ekrana boyama mı ayırt edilir
  let jsMs = 0, cizimSay = 0, jsTop = 0, jsMax = 0, jsKare = 0;
  const sar = (ad) => {
    const asil = window[ad]; if (typeof asil !== "function" || asil.__olc) return;
    const yeni = function () { const t0 = performance.now(); try { return asil.apply(this, arguments); } finally { jsMs += performance.now() - t0; } };
    yeni.__olc = true; window[ad] = yeni;
  };
  setTimeout(() => { sar("update"); sar("render"); }, 0);
  // TAK3 (5 Aralık 2026): uzun karede update+render'ın içini ayırmak için alt ölçüm. Klasik kipte oturumun ilk ~2 dakikası her
  // uzun karede ~35 ms kod sürüyor, sonra birden 2 ms'ye düşüyor; bulut makinesinde yeniden üretilemedi. Uzun karede en pahalı
  // 6 alt iş (ms) ve tuval çağrı süreleri "alt" alanına yazılır.
  const altMs = Object.create(null);
  const ALT = ["updateBot", "drawBot", "botEtiketi", "drawGhost", "hayaletHareket", "engelleriCiz", "zeminKatmaniCiz", "yolculukGecitCiz",
    "yolculukYuvalariCiz", "yolculukYuvaSisiCiz", "yuvaCanlilariCiz", "yuvaCanlilariGuncelle", "ucCizOlc", "updateHUD", "lavCanli", "lavHibrit",
    "drawCharacter", "gorselKucuk", "timsahlariCiz", "hayvanlariCiz", "petleriCiz", "aracGuncelle", "aracCiz", "superKarar", "fireProjectile",
    "updatePets", "updateHayvanlar", "parcaciklariCiz", "drawParticles", "havaCiz", "isinmaOneAl", "gorselRenkli", "animCiz", "ycKapiGuncelle", "ycFoto"];
  const altSar = (ad) => {
    const asil = window[ad]; if (typeof asil !== "function" || asil.__alt) return;
    const yeni = function () { const t0 = performance.now(); try { return asil.apply(this, arguments); } finally { altMs[ad] = (altMs[ad] || 0) + performance.now() - t0; } };
    yeni.__alt = true; window[ad] = yeni;
  };
  const altHepsi = () => { for (const ad of ALT) altSar(ad); };
  setTimeout(altHepsi, 0); window.addEventListener("load", altHepsi); setTimeout(altHepsi, 8000);
  try {
    const P = CanvasRenderingContext2D.prototype, di = P.drawImage;
    P.drawImage = function () { cizimSay++; const t0 = performance.now(); try { return di.apply(this, arguments); } finally { altMs["~drawImage"] = (altMs["~drawImage"] || 0) + performance.now() - t0; } };
    for (const ad of ["fill", "stroke", "fillText", "strokeText", "getImageData", "putImageData", "fillRect"]) {
      const f = P[ad]; if (typeof f !== "function") continue;
      P[ad] = function () { const t0 = performance.now(); try { return f.apply(this, arguments); } finally { altMs["~" + ad] = (altMs["~" + ad] || 0) + performance.now() - t0; } };
    }
  } catch (_) {}
  let sesSay = 0;
  try {
    const A = (window.BaseAudioContext || window.AudioContext).prototype;
    for (const ad of ["createOscillator", "createBufferSource"]) { const f = A[ad]; if (typeof f === "function") A[ad] = function () { sesSay++; return f.apply(this, arguments); }; }
  } catch (_) {}
  // Uzun kare raporu (Long Animation Frame): ana iş parçacığını kimin tuttuğunu söyler (betik, stil/yerleşim, boyama)
  let loaf = [];
  try {
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) {
        const sc = (e.scripts || []).slice().sort((a, b) => b.duration - a.duration).slice(0, 3).map((x) => [
          Math.round(x.duration), String(x.invoker || x.invokerType || "").slice(0, 60),
          String(x.sourceFunctionName || "").slice(0, 40), String(x.sourceURL || "").split("/").pop().slice(0, 40)]);
        loaf.push({ t: Math.round(e.startTime), d: Math.round(e.duration), blok: Math.round(e.blockingDuration || 0),
          stil: e.styleAndLayoutStart ? Math.round(e.startTime + e.duration - e.styleAndLayoutStart) : 0,
          cizBas: e.renderStart ? Math.round(e.renderStart - e.startTime) : 0, sc });
      }
      if (loaf.length > 60) loaf = loaf.slice(-60);
    }).observe({ type: "long-animation-frame", buffered: true });
  } catch (_) {}
  let bakeOnce = 0;
  // Çevrimiçi akış: host'tan durumun geliş aralığı (istemci), onayı beklenen yazımlar (host ve istemci)
  const NET = { sonDurum: 0, aralikTop: 0, aralikSay: 0, aralikMax: 0, a250: 0, a600: 0, mpYoldaMax: 0, durumYoldaMax: 0 };
  const netOku = () => {
    try {
      if (typeof online === "undefined" || !online || !online.mode) return;
      const sd = online.sonDurum || 0;
      if (sd && sd !== NET.sonDurum) {
        if (NET.sonDurum) {
          const a = sd - NET.sonDurum;
          if (a > 0 && a < 10000) { NET.aralikTop += a; NET.aralikSay++; if (a > NET.aralikMax) NET.aralikMax = a; if (a > 250) NET.a250++; if (a > 600) NET.a600++; }
        }
        NET.sonDurum = sd;
      }
      if (typeof _mpYolda === "number" && _mpYolda > NET.mpYoldaMax) NET.mpYoldaMax = _mpYolda;
      if (typeof _durumYolda === "number" && _durumYolda > NET.durumYoldaMax) NET.durumYoldaMax = _durumYolda;
    } catch (_) {}
  };
  const netOzet = (sifirla) => {
    try {
      if (typeof online === "undefined" || !online || !online.mode) return null;
      const a = online.durumAkis, o = {
        kip: online.mode, oda: online.roomId ? String(online.roomId).slice(0, 6) : null,
        uzak: Object.keys(online.remotePlayers || {}).length,
        gelen: NET.aralikSay, aralikOrt: NET.aralikSay ? Math.round(NET.aralikTop / NET.aralikSay) : null, aralikMax: Math.round(NET.aralikMax),
        a250: NET.a250, a600: NET.a600, mpYoldaMax: NET.mpYoldaMax, durumYoldaMax: NET.durumYoldaMax,
        sessiz: online.sonDurum ? Math.round(performance.now() - online.sonDurum) : null,
        akis: a ? { ort: Math.round(a.ort), sap: Math.round(a.sap), gecikme: Math.round(a.gecikme), gec: Math.round(a.gec), ust: Math.round(a.ust), damgali: a.damgali } : null,
      };
      if (sifirla) Object.assign(NET, { aralikTop: 0, aralikSay: 0, aralikMax: 0, a250: 0, a600: 0, mpYoldaMax: 0, durumYoldaMax: 0 });
      return o;
    } catch (e) { return { hata: String(e && e.message || e).slice(0, 80) }; }
  };
  const durum = () => {
    const g = typeof game !== "undefined" ? game : null, o = {};
    try {
      o.ekran = g ? (g.running ? (g.paused ? "durdu" : "oyun") : "menu") : "?";
      if (g) {
        o.bolum = g.level; o.tur = !!g.dunyaTuru; o.hay = (g.ghosts || []).length;
        o.mermi = (g.bullets || []).length + (g.enemyBullets || []).length;
        o.boss = !!(g.boss || (g.ghosts || []).some((h) => h && h.boss));
        if (g.player) { o.x = Math.round(g.player.x); o.y = Math.round(g.player.y); }
        if (g.zone != null) o.bolge = g.zone;
        if (g.player && typeof hangiBolge === "function") { try { const b = hangiBolge(g.player.x); o.bolge = b && b.i != null ? b.i : b; } catch (_) {} }
        o.odak = document.hasFocus();
        if (typeof window.__cozunurluk === "function") { try { const c = window.__cozunurluk(); o.cozKat = c && (c.kat != null ? c.kat : c.dpr); } catch (_) {} }
        if (g.oyunNo != null) o.oyunNo = g.oyunNo;
      }
      if (typeof online !== "undefined" && online) { o.cevrimici = !!(online.active || online.mode); if (online.mode) { o.kip = online.mode; o.uzak = Object.keys(online.remotePlayers || {}).length; o.sessiz = online.sonDurum ? Math.round(performance.now() - online.sonDurum) : null; } }
      if (window.__denemeSinamaCalisiyor) o.sinama = true; // 🧪 sınama sürüyor: bu kayıtlar oyuncu oyunu değil
      o.dom = document.getElementsByTagName("*").length; o.tuvalSay = document.getElementsByTagName("canvas").length;
      if (window.__denemeGuc) o.guc = window.__denemeGuc();
      if (window.__denemeOtoRapor) { try { o.oto = window.__denemeOtoRapor(); } catch (_) {} }
      if (window.UcAvci && UcAvci._sayac) { const s = UcAvci._sayac(); o.bake = s.bake; o.bakeFark = s.bake - bakeOnce; bakeOnce = s.bake; o.onbellek = s.onbellekSay; o.isinma = s.isinmaKalan; }
      if (typeof HY !== "undefined" && HY && HY.liste) o.hayvan = HY.liste.length;
      if (performance.memory) o.yiginMB = Math.round(performance.memory.usedJSHeapSize / 1048576);
    } catch (e) { o.hata = String(e && e.message || e).slice(0, 80); }
    return o;
  };
  function kare(t) {
    netOku();
    if (son) {
      const dt = t - son;
      if (!document.hidden && dt < 2000) {
        kareler++; top += dt; jsTop += jsMs; if (jsMs > jsMax) jsMax = jsMs; jsKare++;
        dagilim[Math.min(11, Math.floor(dt / 10))]++;
        if (dt > 33) a33++; if (dt > 50) a50++; if (dt > 100) a100++;
        if (dt > enUzun) enUzun = dt;
        if (dt > ESIK && olaylar.length < EN_COK) {
          const d = durum(); d.t = Math.round(t); d.dt = Math.round(dt);
          d.uzun = uzunGorevler.filter((u) => u[0] > t - dt - 50).slice(-3);
          d.js = Math.round(jsMs * 10) / 10; d.cizim = cizimSay; d.ses = sesSay;
          d.alt = Object.entries(altMs).filter((e) => e[1] >= 0.5).sort((x, y) => y[1] - x[1]).slice(0, 8).map((e) => [e[0], Math.round(e[1] * 10) / 10]);
          d.loaf = loaf.filter((u) => u.t > t - dt - 60).slice(-2);
          olaylar.push(d);
        }
      }
    }
    son = t; jsMs = 0; cizimSay = 0; sesSay = 0; for (const k in altMs) altMs[k] = 0;
    requestAnimationFrame(kare);
  }
  requestAnimationFrame(kare);
  let db = null;
  const yaz = async () => {
    if (!db || !kareler) return;
    const belge = {
      oturum, parca: parca++, zaman: Date.now(), ekranGen: innerWidth, ekranYuk: innerHeight, dpr: devicePixelRatio,
      ua: navigator.userAgent.slice(0, 160), uc3d: (() => { try { // MSH6: 3D neden açılmadı (WebGL, motor hatası, ayar, GLB durumu)
        const U = window.UcAvci || {}; const gl = (tur) => { try { const c = document.createElement('canvas'); const x = c.getContext(tur); if (!x) return false; const e = x.getExtension('WEBGL_debug_renderer_info'); const r = e ? x.getParameter(e.UNMASKED_RENDERER_WEBGL) : x.getParameter(x.RENDERER); const k = x.getExtension('WEBGL_lose_context'); if (k) k.loseContext(); return String(r || true).slice(0, 80); } catch (e2) { return 'hata: ' + String(e2 && e2.message || e2).slice(0, 80); } };
        const T = U._test || {}; const g = typeof T.avciGlbDurum === 'function' ? T.avciGlbDurum() : null;
        return { hazir: !!U.hazir, destek: typeof U.destek === 'function' ? !!U.destek() : null, hata: window.__ucAvciHata || null, ayar3d: (typeof save === 'object' && save) ? save.ayar3d : null,
          ...(window.__glTeshis || (window.__glTeshis = { gl2: gl('webgl2'), gl1: gl('webgl') })), glb: g ? { y: g.yuklenen.length, e: g.yedek, b: g.bekleyen.length } : null, atlas: typeof MESHY_ATLAS === 'object' };
      } catch (e) { return { hata2: String(e && e.message || e).slice(0, 120) }; } })(), tuval: (() => { try { const c = document.querySelector('canvas'); return c ? [c.width, c.height] : null; } catch (_) { return null; } })(), kareler, ortMs: Math.round(top / kareler * 10) / 10,
      a33, a50, a100, enUzun: Math.round(enUzun), jsOrt: jsKare ? Math.round(jsTop / jsKare * 10) / 10 : null, jsMax: Math.round(jsMax), dagilim10ms: dagilim.slice(), ag: netOzet(true), sinama: !!window.__denemeSinamaCalisiyor, olaylar: olaylar.splice(0), simdi: durum(), oto: (() => { try { return window.__denemeOtoRapor ? window.__denemeOtoRapor() : null; } catch (_) { return null; } })(), loafSon: loaf.slice(-25),
    };
    kareler = 0; top = 0; jsTop = 0; jsMax = 0; jsKare = 0; a33 = 0; a50 = 0; a100 = 0; enUzun = 0; dagilim.fill(0);
    const ref = db.collection("takilma").doc(oturum + "-" + String(belge.parca).padStart(4, "0"));
    // Belge sınırı 256 KiB: büyükse ayrıntı kırpılır; yazım yine olmazsa hata kaydı bırakılır
    let boy = JSON.stringify(belge).length;
    if (boy > 200000) { belge.olaylar = belge.olaylar.slice(0, 25).map((o) => { const k = Object.assign({}, o); if (k.loaf) k.loaf = k.loaf.slice(0, 1); return k; }); belge.loafSon = (belge.loafSon || []).slice(-10); belge.kirpildi = boy; }
    try { await ref.set(belge); }
    catch (e) { try { await ref.set({ oturum, parca: belge.parca, zaman: belge.zaman, hata: String(e && (e.code || e.message) || e).slice(0, 200), boy, kareler: belge.kareler, ortMs: belge.ortMs, a50: belge.a50, jsOrt: belge.jsOrt, simdi: belge.simdi }); } catch (_) {} }
  };
  (async () => {
    try { const c = window.claude && (await window.claude.use("db")); if (c) { db = c; setInterval(yaz, YAZ_MS); addEventListener("pagehide", yaz); } } catch (_) {}
  })();
})();
