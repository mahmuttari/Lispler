/* OLY1 (30 Aralık 2026, kullanıcı: "Her ülkeye özel olaylar eklemeliyiz mesela hırsız maymunlar ormanın içinden aniden
   çıkıp paramızı çalacak, 50 100 altın"): Dünya Turu'nda ülkelere özel kısa sürpriz olaylar.
   - ULO.olaylar: ülke kodu -> olay (tür + görsel + ses + yazılar). ULO.turler: oynanış türleri (baslat, guncelle, ciz, iptal).
     Yeni ülke = olaylar'a bir satır; yeni oynanış = turler'e bir girdi.
   - İlk tür "hirsiz": çalıdan çıkar, turdaki altını (runPara) kapar, kaçar; oyuncu dokunursa altın hediyeyle döner.
   - Ağa hiçbir şey yazılmaz: çevrimiçi odada herkesin olayı kendi cihazındadır ve yalnız kendi altınını ilgilendirir.
   - Kancalar: game.js update -> ulkeOlaylariGuncelle(dt), draw -> ulkeOlaylariCiz(ctx). */

const ULO = {
  ayar: {
    enAz: 50, enCok: 100, taban: 20, hediye: 10,
    ilk: [25, 45], ara: [60, 90], ulkeBasi: 2, yenidenDene: 5,
    uyari: 1.2, saldiri: 5, kacis: 9, firlama: 0.7, dokunulmaz: 0.7, gulmeAra: 2.4, gulme: 0.55, dagilma: 2.5,
    hizSaldiri: 1.12, hizFirlama: 2, hizKacis: 0.88, calR: 34, yakalaR: 40, r: 14, boy: 66,
  },
  olaylar: {
    TH: {
      tur: "hirsiz", ses: "gelada", adet: 3, resim: "olay-maymun", gecici: "gorsel/olay-maymun-gecici.webp",
      uyari: "🐒 Çalılar kıpırdıyor!",
      caldi: "🐒 Maymun {n} altınını kaptı! Kovala!",
      geri: "🐒 Yakaladın! Altının geri geldi, üstüne {n} hediye!",
      kacti: "🐒 Maymun kaçtı!",
      atlatti: "🐒 Maymunları atlattın!",
    },
  },
  turler: {},
  ceviri: {
    en: ["🐒 The bushes are rustling!", "🐒 A monkey grabbed {n} of your gold! Chase it!", "🐒 Got it! Your gold is back, plus {n} as a gift!", "🐒 The monkey got away!", "🐒 You dodged the monkeys!"],
    es: ["🐒 ¡Los arbustos se mueven!", "🐒 ¡Un mono te quitó {n} de oro! ¡Persíguelo!", "🐒 ¡Lo atrapaste! Recuperas tu oro y {n} de regalo.", "🐒 ¡El mono escapó!", "🐒 ¡Esquivaste a los monos!"],
    zh: ["🐒 灌木丛在动！", "🐒 猴子抢走了你 {n} 金币！快追！", "🐒 抓到了！金币回来了，还多送 {n}！", "🐒 猴子跑掉了！", "🐒 你躲开了猴子！"],
    hi: ["🐒 झाड़ियाँ हिल रही हैं!", "🐒 बंदर ने तुम्हारा {n} सोना छीन लिया! पीछा करो!", "🐒 पकड़ लिया! सोना वापस, साथ में {n} का तोहफ़ा!", "🐒 बंदर भाग गया!", "🐒 तुम बंदरों से बच गए!"],
    ar: ["🐒 الشجيرات تتحرك!", "🐒 خطف القرد {n} من ذهبك! طارده!", "🐒 أمسكت به! عاد ذهبك ومعه {n} هدية!", "🐒 هرب القرد!", "🐒 نجوت من القرود!"],
  },
};
if (typeof I18N === "object" && I18N) {
  const o = ULO.olaylar.TH, anahtar = [o.uyari, o.caldi, o.geri, o.kacti, o.atlatti];
  for (const d in ULO.ceviri) if (I18N[d]) anahtar.forEach((k, i) => { if (!I18N[d][k]) I18N[d][k] = ULO.ceviri[d][i]; });
}

const ulo = { olay: null, sayi: 0, bekle: 0, walls: null, denemeVerildi: false, resimler: {}, hata: false };

function uloArasi(a) { return a[0] + Math.random() * (a[1] - a[0]); }
function uloDeneme() {
  if (ulo.deneme === undefined) { try { ulo.deneme = localStorage.getItem("hayaletAvcilariOlayDene") === "1"; } catch (e) { ulo.deneme = false; } }
  return ulo.deneme;
}
function uloAzHareket() { return typeof aeAzHareket === "function" && aeAzHareket(); }
function uloBoss() { return !!(game.bossDefeated || game._arenaBossDurum || (game.ghosts || []).some((g) => g && g.isBoss)); }
function uloBolge(x) { const b = typeof hangiBolge === "function" ? hangiBolge(x) : 0; return b >= 1 && b <= 6 ? b : 0; }
function uloYurunur(x, y, bolge) { return (!bolge || uloBolge(x) === bolge) && typeof yolculukYuruyebilir === "function" && !!yolculukYuruyebilir(x, y, ULO.ayar.r); }
function uloGorunur(x, y, pay) { const c = game.camera; return x > c.x + pay && x < c.x + game.W - pay && y > c.y + pay && y < c.y + game.H - pay; }
function uloSes(ad, x, y, perde) { if (ad && typeof audio !== "undefined" && audio.canliSes) audio.canliSes(ad, x, y, 0.7, perde || 1); }
function uloTanim() { return ULO.olaylar[typeof yolculukUlkeKodu === "function" ? yolculukUlkeKodu() : "-"] || null; }

// Oyuncunun ve oyunun o anki hâli olaya izin veriyor mu (süren olay da buna bakar; çalıda saklanmak ayrı ele alınır)
function uloOrtamUygun() {
  const p = game.player;
  return !!(game.running && game.dunyaTuru && p && !p.dead && !p.dusus && !game._aracIci && !game.evPerde && !game.menude
    && !game.levelTransitioning && uloBolge(p.x) && !uloBoss());
}
function uloUygun() {
  return uloOrtamUygun() && !game.player.gizli && (game.runPara || 0) >= ULO.ayar.taban && !!uloTanim();
}

function uloSifirla() {
  ulo.walls = game.walls; ulo.olay = null; ulo.sayi = 0; ulo.bekle = uloDeneme() ? 4 : uloArasi(ULO.ayar.ilk);
}

function ulkeOlayiBaslat() {
  if (ulo.walls !== game.walls) uloSifirla();
  if (ulo.olay || !uloUygun()) return false;
  const tanim = uloTanim(), tur = ULO.turler[tanim.tur];
  const o = tur && tur.baslat(tanim);
  if (!o) return false;
  o.tanim = tanim; o.isleyici = tur; ulo.olay = o; ulo.sayi++;
  return true;
}
function uloBitir() { ulo.olay = null; ulo.bekle = uloDeneme() ? 12 : uloArasi(ULO.ayar.ara); }

function ulkeOlaylariGuncelle(dt) {
  if (ulo.hata || typeof game === "undefined" || !game || !game.running || game.paused) return;
  try {
    if (ulo.walls !== game.walls) uloSifirla();
    dt = Math.min(0.1, Math.max(0, dt || 0));
    const o = ulo.olay;
    if (o) {
      if (o.asama !== "bitis" && !uloOrtamUygun()) o.isleyici.iptal(o);
      if (o.isleyici.guncelle(o, dt)) uloBitir();
      return;
    }
    const deneme = uloDeneme();
    if (!deneme && ulo.sayi >= ULO.ayar.ulkeBasi) return;
    if (deneme && !ulo.denemeVerildi && game.dunyaTuru && uloTanim()) { ulo.denemeVerildi = true; game.runPara = Math.max(120, game.runPara || 0); }
    if (!uloUygun()) return;
    ulo.bekle -= dt;
    if (ulo.bekle <= 0 && !ulkeOlayiBaslat()) ulo.bekle = ULO.ayar.yenidenDene;
  } catch (e) { ulo.hata = true; ulo.olay = null; console.error("ülke olayı", e); } // olay oyunu hiçbir zaman durdurmaz
}
function ulkeOlaylariCiz(ctx) {
  const o = ulo.olay;
  if (!o || ulo.hata || ulo.walls !== game.walls) return;
  ctx.save();
  try { o.isleyici.ciz(o, ctx); } catch (e) { ulo.hata = true; ulo.olay = null; console.error("ülke olayı çizimi", e); }
  ctx.restore();
}

// ---------- görsel: listedeki kareler (1-4 koşu, 5 gülme, 6 şaşkın), yoksa geçici tek resim ----------
function uloResim(tanim, kare) {
  if (typeof GORSEL_LISTESI === "object" && GORSEL_LISTESI && GORSEL_LISTESI[tanim.resim + "-1"]) {
    const im = typeof gorsel === "function" ? gorsel(tanim.resim + "-" + kare) || gorsel(tanim.resim + "-1") : null;
    if (im) return { im, kareli: true };
  }
  let im = ulo.resimler[tanim.gecici];
  if (!im) { im = ulo.resimler[tanim.gecici] = new Image(); im.src = tanim.gecici; }
  return im.complete && im.naturalWidth ? { im, kareli: false } : null;
}

// ---------- tür: hırsız ----------
// Noktadan oyuncuya düz yol yürünebilir mi (maymun kayaya, suya takılıp kalmasın)
function uloYolAcik(x, y, bolge) {
  const p = game.player, d = Math.hypot(p.x - x, p.y - y), n = Math.ceil(d / 16);
  for (let i = 0; i < n; i++) if (!uloYurunur(x + (p.x - x) * i / n, y + (p.y - y) * i / n, bolge)) return false;
  return true;
}
function uloCikisNoktasi(bolge) {
  const p = game.player;
  const uygun = (x, y) => { const d = Math.hypot(x - p.x, y - p.y); return d >= 240 && d <= 420 && uloGorunur(x, y, 70) && uloYolAcik(x, y, bolge); };
  const cali = (typeof calilarHazir === "function" ? calilarHazir() || [] : []).filter((c) => uygun(c.x, c.y));
  if (cali.length) { const c = cali[Math.floor(Math.random() * cali.length)]; return { x: c.x, y: c.y }; }
  for (let i = 0; i < 80; i++) {
    const a = Math.random() * Math.PI * 2, d = 240 + Math.random() * 180, x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d;
    if (uygun(x, y)) return { x, y };
  }
  return null;
}

// Bir adım yürütür; engelde eksenleri ayrı dener. Yürüyemediyse false.
function uloAdim(m, vx, vy, dt, bolge) {
  const x = m.x + vx * dt, y = m.y + vy * dt;
  if (Math.abs(vx) > 8) m.yon = vx < 0 ? -1 : 1;
  if (uloYurunur(x, y, bolge)) { m.x = x; m.y = y; return true; }
  if (uloYurunur(x, m.y, bolge)) { m.x = x; return true; }
  if (uloYurunur(m.x, y, bolge)) { m.y = y; return true; }
  return false;
}
// 16 yönden en iyi kaçış yönü: oyuncudan uzak, eski yöne yakın, görünür alanda, önü açık
function uloKacisYonu(m, bolge) {
  const p = game.player;
  let iyi = null, puan = -Infinity;
  for (let i = 0; i < 16; i++) {
    const a = i * Math.PI / 8, cx = Math.cos(a), cy = Math.sin(a);
    if (!uloYurunur(m.x + cx * 20, m.y + cy * 20, bolge) || !uloYurunur(m.x + cx * 45, m.y + cy * 45, bolge)) continue;
    const ux = m.x + cx * 90, uy = m.y + cy * 90;
    const s = Math.hypot(ux - p.x, uy - p.y) - Math.hypot(m.x - p.x, m.y - p.y)
      + (uloYurunur(ux, uy, bolge) ? 45 : 0) + 25 * (cx * (m.kx || 0) + cy * (m.ky || 0)) + (uloGorunur(ux, uy, 50) ? 40 : 0);
    if (s > puan) { puan = s; iyi = [cx, cy]; }
  }
  return iyi;
}
function uloKac(m, hiz, dt, bolge) {
  m.yonT = (m.yonT || 0) - dt;
  if (m.yonT <= 0) { const y = uloKacisYonu(m, bolge); m.kx = y ? y[0] : 0; m.ky = y ? y[1] : 0; m.yonT = 0.2; }
  if ((m.kx || m.ky) && !uloAdim(m, m.kx * hiz, m.ky * hiz, dt, bolge)) m.yonT = 0;
}

function uloHirsizBitis(o, ileti, n) {
  o.asama = "bitis"; o.t = 0; o.calinan = 0;
  for (const m of o.maymunlar) if (!m.dagil) m.dagil = 0.01;
  if (ileti) showToast(t(ileti, { n }));
}

ULO.turler.hirsiz = {
  baslat(tanim) {
    const bolge = uloBolge(game.player.x), n = uloCikisNoktasi(bolge);
    if (!n) return null;
    showToast(t(tanim.uyari));
    uloSes(tanim.ses, n.x, n.y, 1.25);
    const maymunlar = [];
    for (let i = 0; i < tanim.adet; i++) maymunlar.push({ x: n.x, y: n.y, yon: game.player.x < n.x ? -1 : 1, cik: i * 0.15, faz: Math.random() * 6, dagil: 0 });
    return { asama: "uyari", t: 0, zaman: 0, bolge, cikis: n, calinan: 0, hirsiz: null, maymunlar };
  },

  guncelle(o, dt) { // true dönerse olay bitti
    const A = ULO.ayar, p = game.player, hiz = p.speed;
    o.t += dt; o.zaman += dt;
    for (const m of o.maymunlar) if (m.dagil) { m.dagil += dt; if (m !== o.hirsiz && !m.sasti) uloKac(m, hiz * 1.1, dt, o.bolge); }
    if (o.asama === "uyari") {
      if (o.t >= A.uyari) { o.asama = "saldiri"; o.t = 0; }
    } else if (o.asama === "saldiri") {
      if (p.gizli || o.t > A.saldiri) { uloHirsizBitis(o, o.tanim.atlatti); return false; }
      for (const m of o.maymunlar) {
        if (o.t < m.cik) continue;
        let dx = p.x - m.x, dy = p.y - m.y;
        const d = Math.hypot(dx, dy) || 1;
        if (d < A.calR) { this.cal(o, m); return false; }
        dx /= d; dy /= d;
        for (const n of o.maymunlar) { // iç içe girmesinler
          const ax = m.x - n.x, ay = m.y - n.y, u = Math.hypot(ax, ay);
          if (n !== m && u < 40) { dx += (u ? ax / u : Math.cos(m.faz)) * 0.6; dy += (u ? ay / u : Math.sin(m.faz)) * 0.6; }
        }
        const b = Math.hypot(dx, dy) || 1;
        uloAdim(m, dx / b * hiz * A.hizSaldiri, dy / b * hiz * A.hizSaldiri, dt, o.bolge);
      }
    } else if (o.asama === "kacis") {
      const h = o.hirsiz;
      if (o.t > A.dokunulmaz && Math.hypot(h.x - p.x, h.y - p.y) < A.yakalaR) { this.yakala(o); return false; }
      if (o.t > A.kacis) { uloHirsizBitis(o, o.tanim.kacti); return false; }
      const faz = (o.t - A.firlama) % A.gulmeAra, guluyor = o.t > A.firlama && faz > A.gulmeAra - A.gulme;
      if (guluyor && !h.gul) { h.yon = p.x < h.x ? -1 : 1; uloSes(o.tanim.ses, h.x, h.y, 1.5); }
      h.gul = guluyor;
      if (!guluyor) uloKac(h, hiz * (o.t < A.firlama ? A.hizFirlama : A.hizKacis), dt, o.bolge);
    } else return o.t > A.dagilma;
    return false;
  },

  cal(o, m) {
    const A = ULO.ayar, para = Math.max(0, Math.floor(game.runPara || 0));
    const n = Math.min(A.enAz + Math.floor(Math.random() * (A.enCok - A.enAz + 1)), Math.floor(para / 2));
    if (n <= 0) { uloHirsizBitis(o, o.tanim.atlatti); return; }
    game.runPara -= n;
    o.calinan = n; o.hirsiz = m; o.asama = "kacis"; o.t = 0;
    for (const k of o.maymunlar) if (k !== m) k.dagil = 0.01;
    showFloat("-" + n, game.player.x, game.player.y - 40, "#f87171");
    showToast(t(o.tanim.caldi, { n }));
    spawnHitParticles(game.player.x, game.player.y - 10);
    uloSes(o.tanim.ses, m.x, m.y, 1.4);
  },

  yakala(o) {
    const h = o.hirsiz, toplam = o.calinan + ULO.ayar.hediye;
    game.runPara = (game.runPara || 0) + toplam;
    h.sasti = true; h.gul = false;
    showFloat("+" + toplam, h.x, h.y - 50, "#ffd166");
    if (typeof aeUcusEkle === "function") for (let i = 0; i < 5; i++) aeUcusEkle(h.x + (i - 2) * 12, h.y - 20 - (i % 2) * 10, "para");
    if (typeof audio !== "undefined" && audio.pickup) audio.pickup();
    uloHirsizBitis(o, o.tanim.geri, ULO.ayar.hediye);
  },

  // Boss, bölüm geçişi, ölüm, araç...: çalınan altın aynen geri verilir
  iptal(o) {
    if (o.calinan > 0) { game.runPara = (game.runPara || 0) + o.calinan; if (game.player) showFloat("+" + o.calinan, game.player.x, game.player.y - 40, "#ffd166"); }
    uloHirsizBitis(o, null);
  },

  ciz(o, ctx) {
    const az = uloAzHareket(), z = o.zaman;
    if (o.asama === "uyari") { // sarsılan çalı
      const k = Math.min(1, o.t * 4), s = az ? 1 : 1 + Math.sin(z * 22) * 0.07, w = 78 * k, h = 68 * k;
      if (typeof gorsel === "function" && gorsel("cali")) {
        ctx.save(); ctx.translate(o.cikis.x, o.cikis.y + 20);
        if (!az) ctx.rotate(Math.sin(z * 30) * 0.09);
        ctx.scale(s, 2 - s); ctx.drawImage(gorsel("cali"), -w / 2, -h, w, h); ctx.restore();
      }
      return;
    }
    for (const m of [...o.maymunlar].sort((a, b) => a.y - b.y)) {
      if (o.asama === "saldiri" && o.t < m.cik) continue;
      if (o.asama === "bitis" && !m.dagil) continue;
      const alfa = m.dagil ? Math.max(0, 1 - Math.max(0, m.dagil - 1.2) / (ULO.ayar.dagilma - 1.2)) : 1;
      if (alfa <= 0) continue;
      const kosu = !m.gul && !m.sasti, faz = z * 11 + m.faz;
      const r = uloResim(o.tanim, m.sasti ? 6 : m.gul ? 5 : 1 + Math.floor(z * 10 + m.faz) % 4);
      if (!r) continue;
      const zip = az ? 0 : kosu ? Math.abs(Math.sin(faz)) : m.sasti ? Math.max(0, Math.sin(Math.min(1, m.dagil * 2.5) * Math.PI)) * 1.6 : 0;
      const h = ULO.ayar.boy, w = h * r.im.naturalWidth / r.im.naturalHeight;
      ctx.globalAlpha = alfa;
      if (typeof zeminGolgesi === "function") zeminGolgesi(ctx, m.x, m.y, 1 - zip * 0.25);
      ctx.save();
      ctx.translate(m.x + (m.gul && !az ? Math.sin(z * 45) * 1.5 : 0), m.y - zip * (r.kareli ? 4 : 14));
      ctx.scale(m.yon, 1);
      if (!az && !r.kareli) {
        if (kosu) ctx.rotate(0.12 + Math.sin(faz * 2) * 0.1);
        const s = kosu ? 1 + (zip - 0.5) * 0.14 : m.gul ? 1 + Math.sin(z * 24) * 0.05 : 1;
        ctx.scale(2 - s, s);
      }
      ctx.drawImage(r.im, -w / 2, -h, w, h);
      if (m === o.hirsiz && o.asama === "kacis" && !(r.kareli && m.gul)) { // elindeki kese
        const k = typeof gorsel === "function" && gorsel("kol-kese");
        if (k) { ctx.translate(w * 0.36, -h * 0.34); if (!az) ctx.rotate(Math.sin(z * 14) * 0.25); ctx.drawImage(k, -13, -10, 26, 26); }
      }
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    const g = o.asama === "kacis" && o.hirsiz; // görünmüyorsa ekran kenarında yönünü gösteren kese
    if (g && !uloGorunur(g.x, g.y - 20, 0) && typeof gorsel === "function" && gorsel("kol-kese")) {
      const c = game.camera, b = az ? 30 : 30 + Math.sin(z * 8) * 4;
      const x = Math.max(c.x + 34, Math.min(c.x + game.W - 34, g.x)), y = Math.max(c.y + 70, Math.min(c.y + game.H - 40, g.y));
      ctx.globalAlpha = 0.85; ctx.drawImage(gorsel("kol-kese"), x - b / 2, y - b / 2, b, b); ctx.globalAlpha = 1;
    }
  },
};
