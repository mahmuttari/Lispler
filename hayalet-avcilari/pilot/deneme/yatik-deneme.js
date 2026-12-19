/* ATILACAK DENEME (depoya girmez): yatık görünüm. Ekrandaki düğme Tepe → Eğik kamera → İzometrik arasında geçer.
   Zemin katmanları (zemin, su, nehir, köprü, efektler) oyunun kendi çizimiyle izdüşümlü çizilir; dik nesneler (engel, yapı,
   süs, sandık, ev, hayalet, para, mermi, bot, avcı) basılmadan, ayak noktası izdüşüm yerine kaydırılarak, derinlik sırasıyla.
   İzometrikte joystick ve klavye ekran yönünde çalışır (yön dünyaya çevrilir). */
(function () {
  const KIPLER = ["tepe", "egik", "izo"];
  const ADLAR = { tepe: "Tepe", egik: "Eğik kamera", izo: "İzometrik" };
  let kip = "egik";
  try { const k = localStorage.getItem("yatikKip"); if (KIPLER.includes(k)) kip = k; } catch (_) {}
  const K_EGIK = 0.62, IZO = { sx: 1.05, sy: 0.525 };
  const asilRender = window.render, asilUpdate = window.update, asilKlavye = window.readKeyboardInput;

  const matris = (cx, cy) => kip === "egik"
    ? new DOMMatrix().translate(cx, cy).scale(1, K_EGIK).translate(-cx, -cy)
    : new DOMMatrix().translate(cx, cy).scale(IZO.sx, IZO.sy).rotate(45).translate(-cx, -cy);
  const tersIzo = new DOMMatrix().scale(IZO.sx, IZO.sy).rotate(45).inverse();
  function yonCevir(x, y) {
    if (kip !== "izo" || (!x && !y)) return { x, y };
    const p = tersIzo.transformPoint(new DOMPoint(x, y, 0, 0));
    const m = Math.hypot(x, y), n = Math.hypot(p.x, p.y) || 1;
    return { x: (p.x / n) * m, y: (p.y / n) * m };
  }
  window.update = function (dt, now) {
    if (kip !== "izo" || typeof game === "undefined" || !game.inputDir) return asilUpdate(dt, now);
    const ex = game.inputDir.x, ey = game.inputDir.y, y = yonCevir(ex, ey);
    game.inputDir.x = y.x; game.inputDir.y = y.y;
    try { return asilUpdate(dt, now); } finally { game.inputDir.x = ex; game.inputDir.y = ey; }
  };
  window.readKeyboardInput = function () {
    const k = asilKlavye();
    return k && kip === "izo" ? yonCevir(k.x, k.y) : k;
  };

  const EKRAN = ["isikHalkasiCiz", "aeUcuslarCiz", "gec1EkranCiz", "aeEkranEfektleriCiz", "havaParlamaCiz", "evPerdeCiz"];
  window.render = function () {
    if (kip === "tepe" || typeof game === "undefined" || !game.running || !game.player || !game.ctx) return asilRender();
    const ctx = game.ctx, cam = game.camera, W = game.W, H = game.H, P = game.player;
    const B = ctx.getTransform();
    const cx = P.x, cy = P.y, M = matris(cx, cy);
    // Çizim avcıyı ortalar (oyunun kendi kamerası yalnız oyun mantığında kalır); görüş alanı ekran köşelerinin dünyadaki
    // karşılıklarından (dik nesneler için pay)
    const camX = cam.x, camY = cam.y, c0x = P.x - W / 2, c0y = P.y - H * 0.55;
    const Mi = M.inverse();
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const [sx, sy] of [[0, 0], [W, 0], [0, H], [W, H]]) {
      const q = Mi.transformPoint(new DOMPoint(c0x + sx, c0y + sy));
      x0 = Math.min(x0, q.x); y0 = Math.min(y0, q.y); x1 = Math.max(x1, q.x); y1 = Math.max(y1, q.y);
    }
    const c1x = x0 - 160, c1y = y0 - 120, W1 = x1 - x0 + 320, H1 = y1 - y0 + 420;
    const genis = () => { cam.x = c1x; cam.y = c1y; game.W = W1; game.H = H1; };
    const dar = () => { cam.x = camX; cam.y = camY; game.W = W; game.H = H; };
    ctx.setTransform(B); ctx.clearRect(0, 0, W, H);
    const sakla = {
      walls: game.walls, ghosts: game.ghosts, pickups: game.pickups, projectiles: game.projectiles,
      enemyProjectiles: game.enemyProjectiles, don: game._yolculukDonatilar, sandiklar: game.sandiklar, ev: game.ev,
      bot: game.bot, bot2: game.bot2, evPerde: game.evPerde, waters: game.waters, spikes: game.spikes, lavas: game.lavas,
    };
    const geriKoy = () => Object.assign(game, {
      walls: sakla.walls, ghosts: sakla.ghosts, pickups: sakla.pickups, projectiles: sakla.projectiles,
      enemyProjectiles: sakla.enemyProjectiles, _yolculukDonatilar: sakla.don, sandiklar: sakla.sandiklar, ev: sakla.ev,
      bot: sakla.bot, bot2: sakla.bot2, evPerde: sakla.evPerde, waters: sakla.waters, spikes: sakla.spikes, lavas: sakla.lavas,
    });
    // 1) Zemin geçişi: oyunun kendi çizimi izdüşümle; dik nesneler ve ekran katmanları bu geçişte yok
    const ekran = {};
    for (const a of EKRAN) { ekran[a] = window[a]; window[a] = () => {}; }
    Object.assign(game, { walls: [], ghosts: [], pickups: [], projectiles: [], enemyProjectiles: [], _yolculukDonatilar: [],
      sandiklar: [], ev: null, bot: null, bot2: null, evPerde: game.evPerde || { deneme: true } });
    genis();
    try {
      ctx.setTransform(B.multiply(new DOMMatrix().translate(-c0x, -c0y)).multiply(M).multiply(new DOMMatrix().translate(c1x, c1y)));
      asilRender();
    } finally {
      dar(); geriKoy();
      for (const a of EKRAN) window[a] = ekran[a];
    }
    // 2) Dik geçiş
    const C = B.multiply(new DOMMatrix().translate(-c0x, -c0y));
    const ogeler = [];
    const ekle = (ax, ay, ciz) => { const p = M.transformPoint(new DOMPoint(ax, ay)); ogeler.push({ ax, ay, px: p.x, py: p.y, ciz }); };
    for (const o of sakla.walls || []) if (!o.donati) ekle(o.x + o.w / 2, o.y + o.h, () => { game.walls = [o]; engelleriCiz(ctx, "arka"); engelleriCiz(ctx, "on"); });
    for (const q of sakla.don || []) ekle(q.x, q.y + q.h / 2, () => { game._yolculukDonatilar = [q]; yolculukDonatilariCiz(ctx, "arka"); yolculukDonatilariCiz(ctx, "on"); });
    if (typeof sandiklariCiz === "function") {
      for (const sd of sakla.sandiklar || []) ekle(sd.x, sd.y + 12, () => { game.sandiklar = [sd]; game.ev = null; sandiklariCiz(ctx, "arka"); sandiklariCiz(ctx, "on"); });
      const ev = sakla.ev;
      if (ev) ekle(ev.x + ev.w / 2, ev.y + ev.h * 0.92, () => { game.sandiklar = []; game.ev = ev; sandiklariCiz(ctx, "arka"); sandiklariCiz(ctx, "on"); });
    }
    for (const p of sakla.pickups || []) ekle(p.x, p.y, () => drawPickup(ctx, p));
    for (const p of sakla.projectiles || []) ekle(p.x, p.y, () => drawProjectile(ctx, p));
    for (const p of sakla.enemyProjectiles || []) ekle(p.x, p.y, () => drawEnemyProjectile(ctx, p));
    const simdi = performance.now();
    for (const g of sakla.ghosts || []) ekle(g.x, g.y + 16, () => { drawGhost(ctx, g); if (typeof aeBuzKaplamaCiz === "function") aeBuzKaplamaCiz(ctx, g, simdi); });
    for (const b of [sakla.bot, sakla.bot2]) if (b) ekle(b.x, b.y + 28, () => drawBot(ctx, b));
    ekle(P.x, P.y + 28, () => {
      const guc = typeof getActivePower === "function" ? getActivePower() : null;
      if (sakla.evPerde && !P.dead) return;
      if (P.gizli && !P.dead) { gizliCiz(ctx); return; }
      if (!P.dead && P.invuln > 0 && Math.floor(P.invuln * 10) % 2 === 0) return;
      if (P.dead) { hayaletOyuncuCiz(ctx, P.charKey, P.costumeIdx, P.x, P.y, 0.5); return; }
      const ar = P.aimRaise || 0, rc = P.shootRecoil || 0;
      const ozel = guc && guc.type === "fanatik" ? "tekme" : (P.sevincUntil || 0) > simdi ? "sevinc" : null;
      const gorunmez = (P.invisibleUntil || 0) > simdi;
      if (gorunmez) { ctx.save(); ctx.globalAlpha = 0.4; }
      oyuncuCiz(ctx, P.charKey, P.costumeIdx, P.x, P.y, 70, P.facing, P.walkTimer || 0, ar, rc, P.gun, !!P.bakisSol, P.aci3d, "ben", ozel);
      if (gorunmez) ctx.restore();
    });
    ogeler.sort((a, b) => a.py - b.py);
    const ekX = c0x + W / 2, ekY = c0y + H / 2;
    Object.assign(game, { waters: [], spikes: [], lavas: [] });
    genis();
    try {
      for (const e of ogeler) {
        if (Math.abs(e.px - ekX) > W * 0.8 + 250 || Math.abs(e.py - ekY) > H * 0.8 + 350) continue;
        ctx.setTransform(C.multiply(new DOMMatrix().translate(e.px - e.ax, e.py - e.ay)));
        try { e.ciz(); } catch (_) { /* deneme */ }
      }
    } finally { dar(); geriKoy(); }
    // 3) Ekran katmanları (izdüşümsüz)
    ctx.setTransform(B);
    if (typeof isikHalkasiCiz === "function") isikHalkasiCiz(ctx, P.x - c0x, P.y - c0y);
    if (typeof aeUcuslarCiz === "function") aeUcuslarCiz(ctx, simdi);
    if (typeof gec1EkranCiz === "function") gec1EkranCiz(ctx, simdi);
    if (typeof aeEkranEfektleriCiz === "function") aeEkranEfektleriCiz(ctx, simdi);
    if (typeof havaParlamaCiz === "function") havaParlamaCiz(ctx);
    if (typeof evPerdeCiz === "function") evPerdeCiz(ctx);
  };

  // Görünüm düğmesi
  function dugmeKur() {
    const d = document.createElement("button");
    d.id = "yatik-dugme";
    d.type = "button";
    d.style.cssText = "position:fixed;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom,0px) + 150px);" +
      "z-index:99999;padding:9px 16px;border-radius:999px;background:rgba(24,10,48,.88);color:#fde047;" +
      "font:800 15px Nunito,'Baloo 2',sans-serif;border:2px solid #fde047;box-shadow:0 4px 14px rgba(0,0,0,.5)";
    const yaz = () => { d.textContent = "👁 Görünüm: " + ADLAR[kip]; };
    yaz();
    d.addEventListener("click", (e) => {
      e.stopPropagation();
      kip = KIPLER[(KIPLER.indexOf(kip) + 1) % KIPLER.length];
      try { localStorage.setItem("yatikKip", kip); } catch (_) {}
      yaz();
    });
    document.body.appendChild(d);
    window.yatikKip = () => kip;
    window.yatikKipSec = (k) => { if (KIPLER.includes(k)) { kip = k; yaz(); } };
  }
  if (document.body) dugmeKur(); else window.addEventListener("DOMContentLoaded", dugmeKur);

  // Yatay telefonda kamera daha uzaktan, tuşlar küçük (kullanıcı, 30 Kasım: "Ekran çok kalabalık bence biraz daha uzaktan
  // bakılmalı tuşlar biraz küçülmeli")
  const YATAY_OLCEK = 0.66;
  const yatayTelefon = () => window.innerWidth > window.innerHeight && Math.min(window.innerWidth, window.innerHeight) < 600;
  function yatayOlcekUygula() {
    if (typeof game === "undefined" || !game.canvas || !game.ctx || !yatayTelefon()) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    game.viewScale = YATAY_OLCEK;
    game.ctx.setTransform(dpr * YATAY_OLCEK, 0, 0, dpr * YATAY_OLCEK, 0, 0);
    game.W = window.innerWidth / YATAY_OLCEK;
    game.H = window.innerHeight / YATAY_OLCEK;
    if (game.running && typeof layoutWeaponBar === "function") layoutWeaponBar();
  }
  const asilBoyut = window.resizeCanvas;
  if (typeof asilBoyut === "function") window.resizeCanvas = function () { const r = asilBoyut.apply(this, arguments); yatayOlcekUygula(); return r; };
  window.addEventListener("resize", () => setTimeout(yatayOlcekUygula, 0));
  window.addEventListener("orientationchange", () => setTimeout(yatayOlcekUygula, 60));
  const st = document.createElement("style");
  st.textContent = "@media (orientation: landscape) and (max-height: 540px) {" +
    ".joystick { --kn-halka: 104px !important; width: 104px !important; height: 104px !important;" +
    " inset-inline-start: calc(18px + var(--sol)) !important; bottom: calc(14px + var(--alt)) !important; }" +
    ".joystick-knob { width: 40px !important; height: 40px !important; }" +
    ".inv-btn { width: 68px !important; height: 68px !important; inset-inline-end: calc(18px + var(--sag)) !important;" +
    " bottom: calc(14px + var(--alt)) !important; inset-inline-start: auto !important; }" +
    ".weapon-bar { --kn-slot: 44px !important; }" +
    ".weapon-bar .weapon-slot, .weapon-bar .weapon-more { font-size: 20px !important; }" +
    "#yatik-dugme { bottom: calc(8px + env(safe-area-inset-bottom, 0px)) !important; font-size: 12px !important; padding: 5px 11px !important; }" +
    "}";
  (document.head || document.documentElement).appendChild(st);
  yatayOlcekUygula();
  setTimeout(yatayOlcekUygula, 400);
})();
