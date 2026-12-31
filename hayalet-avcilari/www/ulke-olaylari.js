/* OLY1 (30 Aralık 2026, kullanıcı: "Her ülkeye özel olaylar eklemeliyiz mesela hırsız maymunlar ormanın içinden aniden
   çıkıp paramızı çalacak, 50 100 altın"): Dünya Turu'nda ülkelere özel kısa sürpriz olaylar.
   - ULO.olaylar: ülke kodu -> olay (tür + görsel + ses + yazılar). ULO.turler: oynanış türleri (baslat, guncelle, ciz, iptal).
     Yeni ülke = olaylar'a bir satır; yeni oynanış = turler'e bir girdi.
   - İlk tür "hirsiz": ormanın içinden haber vermeden fırlar (30 Aralık 2026, kullanıcı: "Maymunlar ormanın içinden bir anda çıkmalı"), turdaki altını (runPara) kapar, kaçar; oyuncu dokunursa altın hediyeyle döner.
   - Çevrimiçi odada herkesin olayı kendi cihazındadır; ağa yalnız oyunun var olan dondurma olayı gider (ulke-olay-turleri.js).
   - OLY3: öteki yedi tür ulke-olay-turleri.js'de, 51 ülkenin olayları ve çevirileri ulke-olay-listesi.js'dedir.
   - Kancalar: game.js update -> ulkeOlaylariGuncelle(dt), draw -> ulkeOlaylariCiz(ctx, "arka" | "on").
   - Ormanın yeri: ulke-haritasi.js duvar kaydındaki sus alanı. */

const ULO = {
  ayar: {
    enAz: 50, enCok: 100, taban: 20, hediye: 10,
    ilk: [25, 45], ara: [60, 90], ulkeBasi: 2, yenidenDene: 0.4,
    cikis: 0.42, saldiri: 3.5, kacis: 9, firlama: 0.7, dokunulmaz: 0.7, gulmeAra: 2.4, gulme: 0.55, dagilma: 2.5,
    hizSaldiri: 0.86, hizFirlama: 2, hizKacis: 0.88, calR: 28, yakalaR: 40, r: 14, boy: 40, boy3b: 40,
    ormanYakin: 165, ormanUzak: 330,
  },
  olaylar: {
    TH: { model: "maymun",
      tur: "hirsiz", ses: "gelada", adet: 3, resim: "olay-maymun", gecici: "gorsel/olay-maymun-gecici.webp",
      caldi: "🐒 Maymun {n} altınını kaptı! Kovala!",
      geri: "🐒 Yakaladın! Altının geri geldi, üstüne {n} hediye!",
      kacti: "🐒 Maymun kaçtı!",
      atlatti: "🐒 Maymunları atlattın!",
    },
  },
  // Orman sayılan harita parçaları (ulke-haritasi.js süs adları); kaya, tarla, göl sayılmaz
  orman: new Set(["cengel", "b-orman", "karst", "yaprakli", "cam", "palmiye", "muz", "karadeniz"]),
  yaprak: "gorsel/bsa-yaprak.webp",
  turler: {},
  ceviri: {
    en: ["🐒 A monkey grabbed {n} of your gold! Chase it!", "🐒 Got it! Your gold is back, plus {n} as a gift!", "🐒 The monkey got away!", "🐒 You dodged the monkeys!"],
    es: ["🐒 ¡Un mono te quitó {n} de oro! ¡Persíguelo!", "🐒 ¡Lo atrapaste! Recuperas tu oro y {n} de regalo.", "🐒 ¡El mono escapó!", "🐒 ¡Esquivaste a los monos!"],
    zh: ["🐒 猴子抢走了你 {n} 金币！快追！", "🐒 抓到了！金币回来了，还多送 {n}！", "🐒 猴子跑掉了！", "🐒 你躲开了猴子！"],
    hi: ["🐒 बंदर ने तुम्हारा {n} सोना छीन लिया! पीछा करो!", "🐒 पकड़ लिया! सोना वापस, साथ में {n} का तोहफ़ा!", "🐒 बंदर भाग गया!", "🐒 तुम बंदरों से बच गए!"],
    ar: ["🐒 خطف القرد {n} من ذهبك! طارده!", "🐒 أمسكت به! عاد ذهبك ومعه {n} هدية!", "🐒 هرب القرد!", "🐒 نجوت من القرود!"],
  },
};
if (typeof I18N === "object" && I18N) {
  const o = ULO.olaylar.TH, anahtar = [o.caldi, o.geri, o.kacti, o.atlatti];
  for (const d in ULO.ceviri) if (I18N[d]) anahtar.forEach((k, i) => { if (!I18N[d][k]) I18N[d][k] = ULO.ceviri[d][i]; });
}

const ulo = { olay: null, sayi: 0, bekle: 0, walls: null, denemeVerildi: false, resimler: {}, modelBekle: 0, hata: false };

function uloArasi(a) { return a[0] + Math.random() * (a[1] - a[0]); }
function uloDeneme() {
  if (ulo.deneme === undefined) { try { ulo.deneme = localStorage.getItem("hayaletAvcilariOlayDene") === "1"; } catch (e) { ulo.deneme = false; } }
  return ulo.deneme;
}
function uloAzHareket() { return typeof aeAzHareket === "function" && aeAzHareket(); }
function uloBoss() { return !!(game.bossDefeated || game._arenaBossDurum || (game.ghosts || []).some((g) => g && g.isBoss)); }
function uloBolge(x, y) { const b = typeof hangiBolge === "function" ? hangiBolge(x, y) : 0; /* ülke haritasında bölge x ve y ile belirlenir */ return b >= 1 && b <= 6 ? b : 0; }
function uloYurunur(x, y, bolge) { return uloZemin(x, y, bolge) && !uloSusVar(x, y); } // canlı buraya basabilir mi (süsler dahil: ulke-olay-cikis.js)
function uloZemin(x, y, bolge) { return (!bolge || uloBolge(x, y) === bolge) && typeof yolculukYuruyebilir === "function" && !!yolculukYuruyebilir(x, y, ULO.ayar.r); }
function uloGorunur(x, y, pay) { const c = game.camera; return x > c.x + pay && x < c.x + game.W - pay && y > c.y + pay && y < c.y + game.H - pay; }
function uloSes(ad, x, y, perde) { if (ad && typeof audio !== "undefined" && audio.canliSes) audio.canliSes(ad, x, y, 0.7, perde || 1); }
function uloTanim() { return ULO.olaylar[typeof yolculukUlkeKodu === "function" ? yolculukUlkeKodu() : "-"] || null; }

// Oyuncunun ve oyunun o anki hâli olaya izin veriyor mu (süren olay da buna bakar; çalıda saklanmak ayrı ele alınır)
function uloOrtamUygun() {
  const p = game.player;
  return !!(game.running && game.dunyaTuru && p && !p.dead && !p.dusus && !game._aracIci && !game.evPerde && !game.menude
    && !game.levelTransitioning && uloBolge(p.x, p.y) && !uloBoss());
}
function uloUygun() {
  return uloOrtamUygun() && !game.player.gizli && !!uloTanim() && (uloTanim().tur !== "hirsiz" || (game.runPara || 0) >= ULO.ayar.taban);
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
    if (!uloModelHazir(uloTanim())) return; // 3B kareler pişene dek bekler
    uloDosya(ULO.yaprak); // çıkış ani: resimler önceden hazır olsun
    ulo.bekle -= dt;
    if (ulo.bekle <= 0 && !ulkeOlayiBaslat()) ulo.bekle = ULO.ayar.yenidenDene;
  } catch (e) { ulo.hata = true; ulo.olay = null; console.error("ülke olayı", e); } // olay oyunu hiçbir zaman durdurmaz
}
function ulkeOlaylariCiz(ctx, katman) {
  const o = ulo.olay;
  if (!o || ulo.hata || ulo.walls !== game.walls) return;
  ctx.save();
  try { o.isleyici.ciz(o, ctx, katman); } catch (e) { ulo.hata = true; ulo.olay = null; console.error("ülke olayı çizimi", e); }
  ctx.restore();
}

// ---------- görsel: listedeki kareler (1-4 koşu, 5 gülme, 6 şaşkın), yoksa geçici tek resim ----------
function uloResim(tanim, kare) {
  if (typeof GORSEL_LISTESI === "object" && GORSEL_LISTESI && GORSEL_LISTESI[tanim.resim + "-1"]) {
    const im = typeof gorsel === "function" ? gorsel(tanim.resim + "-" + kare) || gorsel(tanim.resim + "-1") : null;
    if (im) return { im, kareli: true };
  }
  const im = uloDosya(tanim.gecici);
  return im ? { im, kareli: false } : null;
}
// 3B model (olay-3b.js): hazırsa ya da hiç gelemeyecekse true
function uloModelHazir(tanim) {
  const O = window.Olay3B;
  if (!tanim.model) { if (O) O.yalniz([]); if (tanim.gecici) uloResim(tanim, 1); return true; }
  if (!O) return !!tanim.gecici && ++ulo.modelBekle > 1200; // modül yüklenemedi: yedek resim (yoksa olay gelmez)
  const l = [tanim.model, tanim.kutu, tanim.is === "kopru" && "kutukkopru"].filter(Boolean);
  O.yalniz(l); // önceki ülkenin kareleri bellekten çıkar
  for (const k of l) O.yukle(k);
  if (l.every((k) => O.hazirMi(k))) return true;
  if (!tanim.gecici) return false;
  if (O.hata || O.sonHata) { uloResim(tanim, 1); return true; }
  return false;
}
// Yönü yumuşakça çevirir (rad)
function uloDon(m, hedef, dt) {
  if (m.aci === undefined) { m.aci = hedef; return; }
  const f = Math.atan2(Math.sin(hedef - m.aci), Math.cos(hedef - m.aci));
  m.aci += f * Math.min(1, dt * 11);
}
// Dosyayı bir kez yükler; hazır değilse null
function uloDosya(yol) {
  let im = ulo.resimler[yol];
  if (!im) { im = ulo.resimler[yol] = new Image(); im.src = yol; }
  return im.complete && im.naturalWidth ? im : null;
}

// ---------- tür: hırsız ----------
// Noktadan oyuncuya düz yol yürünebilir mi (maymun kayaya, suya takılıp kalmasın)
function uloYolAcik(x, y, bolge) {
  const p = game.player, d = Math.hypot(p.x - x, p.y - y), n = Math.ceil(d / 16);
  for (let i = 0; i < n; i++) if (!uloZemin(x + (p.x - x) * i / n, y + (p.y - y) * i / n, bolge)) return false;
  return true;
}
// Oyuncuya yakın bir ormanın kıyısı: içerideki başlangıç (ix, iy) ve dışarıdaki basış noktaları. Orman yakında değilse null.
function uloOrmandanCikis(bolge, adet, cins = ULO.orman, yakin = ULO.ayar.ormanYakin, uzak = ULO.ayar.ormanUzak, pay = 50) {
  const p = game.player, A = ULO.ayar, uygun = [];
  for (const o of game.walls) {
    if (!o.sus || !cins.has(o.sus)) continue;
    const rx = o.w / 2, ry = o.h / 2, cx = o.x + rx, cy = o.y + ry;
    if (Math.abs(cx - p.x) > uzak + rx || Math.abs(cy - p.y) > uzak + ry) continue;
    const orta = Math.atan2(p.y - cy, p.x - cx), noktalar = [];
    for (const sapma of [0, 0.35, -0.35, 0.7, -0.7, 1.05, -1.05]) {
      const c = Math.cos(orta + sapma), q = Math.sin(orta + sapma), k = 1 / Math.hypot(c / rx, q / ry); // elipsin kıyısı
      for (let e = 0; e <= 64; e += 16) { // OLY6: sıradağın üst üste binen parçalarında kıyı komşu parçanın içinde kalır; dışarı doğru ilk açık yer aranır
        const x = cx + c * (k + e + A.r + 8), y = cy + q * (k + e + A.r + 8), u = Math.hypot(x - p.x, y - p.y);
        if (u < yakin || !uloZemin(x, y, bolge)) continue;
        if (u <= uzak && uloGorunur(x, y, pay) && y > game.camera.y + 115 && uloYolAcik(x, y, bolge) && !uloSusVar(x, y) && !uloSusVar(cx + c * (k + e + 4), cy + q * (k + e + 4))) {
          const ic = Math.max(0, k + e - 46), ix = cx + c * ic, iy = cy + q * ic;
          if (!uloKapida(ix, iy) && !uloKapida(x, y) && (ic <= k || game.walls.some((w) => w.sus && cins.has(w.sus) && ((ix - w.x - w.w / 2) / (w.w / 2)) ** 2 + ((iy - w.y - w.h / 2) / (w.h / 2)) ** 2 < 1))) noktalar.push({ ix, iy, x, y });
        }
        break;
      }
    }
    if (noktalar.length) uygun.push(noktalar);
  }
  if (!uygun.length) return null;
  const n = uygun[Math.floor(Math.random() * uygun.length)];
  return Array.from({ length: adet }, (_, i) => n[i % n.length]);
}

// Bir adım yürütür; engelde eksenleri ayrı dener. Yürüyemediyse false.
function uloAdim(m, vx, vy, dt, bolge) {
  const x = m.x + vx * dt, y = m.y + vy * dt;
  if (Math.abs(vx) > 8) m.yon = vx < 0 ? -1 : 1;
  const x0 = m.x, y0 = m.y, bak = () => { if (m.x !== x0 || m.y !== y0) uloDon(m, Math.atan2(m.y - y0, m.x - x0), dt); return true; };
  if (uloYurunur(x, y, bolge)) { m.x = x; m.y = y; return bak(); }
  const yan = m.yan || (m.yan = Math.random() < 0.5 ? -1 : 1); // engelin çevresinden dolan: önce son dönülen yandan
  for (const s of [yan, -yan]) for (const a of [0.6, 1.1, 1.6]) {
    const c = Math.cos(a * s), q = Math.sin(a * s), dx = (vx * c - vy * q) * dt, dy = (vx * q + vy * c) * dt;
    if (uloYurunur(m.x + dx, m.y + dy, bolge) && uloYurunur(m.x + dx * 4, m.y + dy * 4, bolge)) { m.yan = s; m.x += dx; m.y += dy; return bak(); }
  }
  if (uloYurunur(x, m.y, bolge)) { m.x = x; return bak(); }
  if (uloYurunur(m.x, y, bolge)) { m.y = y; return bak(); }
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
  if (ileti) showToast(t(ileti, { n, e: o.tanim.simge || "" }));
}

ULO.turler.hirsiz = {
  baslat(tanim) { // haber verilmez: maymunlar ağaçların arasından bir anda fırlar
    const bolge = uloBolge(game.player.x, game.player.y), g = tanim.nere ? uloCikis(tanim, ULO.ayar.ormanYakin, ULO.ayar.ormanUzak, 50, bolge) : null;
    const n = tanim.nere ? g && Array.from({ length: tanim.adet }, () => ({ ...g.giris, x: g.x, y: g.y })) : uloOrmandanCikis(bolge, tanim.adet);
    if (!n) return null;
    const maymunlar = n.map((q, i) => ({ q, x: q.ix, y: q.iy, yon: game.player.x < q.ix ? -1 : 1, cik: i * 0.09, faz: Math.random() * 6, dagil: 0, k: 0 }));
    const yapraklar = [];
    if (n[0].tur === "su") uloSuSesi(n[0].x, n[0].y);
    if (!n[0].tur || n[0].tur === "orman") for (let i = 0; i < 13; i++) {
      const q = n[i % n.length], a = Math.atan2(q.y - q.iy, q.x - q.ix) + (Math.random() - 0.5) * 2, h = 90 + Math.random() * 190;
      yapraklar.push({ x: (q.x + q.ix) / 2, y: (q.y + q.iy) / 2 - 20, vx: Math.cos(a) * h, vy: Math.sin(a) * h - 90, a: Math.random() * 6, d: (Math.random() - 0.5) * 9, b: 13 + Math.random() * 10 });
    }
    uloSes(tanim.ses, n[0].x, n[0].y, 1.35);
    return { asama: "cikis", t: 0, zaman: 0, bolge, calinan: 0, hirsiz: null, maymunlar, yapraklar };
  },

  guncelle(o, dt) { // true dönerse olay bitti
    const A = ULO.ayar, p = game.player, hiz = p.speed;
    o.t += dt; o.zaman += dt;
    if (o.zaman < 1.6) for (const y of o.yapraklar) { y.x += y.vx * dt; y.y += y.vy * dt; y.vy += 170 * dt; y.vx *= 1 - 1.5 * dt; y.a += y.d * dt; }
    for (const m of o.maymunlar) if (m.dagil) { m.dagil += dt; if (m !== o.hirsiz && !m.sasti && !(m.k < 1)) uloKac(m, hiz * 1.1, dt, o.bolge); }
    if (o.asama === "cikis") {
      let kalan = 0;
      for (const m of o.maymunlar) {
        const k = m.k = Math.max(0, Math.min(1, (o.t - m.cik * (m.q.tur === "kenar" || m.q.tur === "gok" ? 2.5 : 1)) / (m.q.sure || A.cikis)));
        m.x = m.q.ix + (m.q.x - m.q.ix) * k; m.y = m.q.iy + (m.q.y - m.q.iy) * k;
        m.aci = Math.atan2(m.q.y - m.q.iy, m.q.x - m.q.ix);
        if (k < 1) kalan++;
      }
      if (!kalan) { o.asama = "saldiri"; o.t = 0; }
    } else if (o.asama === "saldiri") {
      if (p.gizli || o.t > A.saldiri) { uloHirsizBitis(o, o.tanim.atlatti); return false; }
      for (const m of o.maymunlar) {
        let dx = p.x - m.x, dy = p.y - m.y;
        const d = Math.hypot(dx, dy) || 1;
        if (d < A.calR) { this.cal(o, m); return false; }
        dx /= d; dy /= d;
        for (const n of o.maymunlar) { // iç içe girmesinler
          const ax = m.x - n.x, ay = m.y - n.y, u = Math.hypot(ax, ay);
          if (n !== m && u < 74) { dx += (u ? ax / u : Math.cos(m.faz)) * 0.6; dy += (u ? ay / u : Math.sin(m.faz)) * 0.6; }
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
      if (guluyor) uloDon(h, Math.atan2(p.y - h.y, p.x - h.x), dt);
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
    showToast(t(o.tanim.caldi, { n, e: o.tanim.simge || "" }));
    spawnHitParticles(game.player.x, game.player.y - 10);
    uloSes(o.tanim.ses, m.x, m.y, 1.4);
  },

  yakala(o) {
    const h = o.hirsiz, hediye = o.tanim.hediye || ULO.ayar.hediye, toplam = o.calinan + hediye;
    game.runPara = (game.runPara || 0) + toplam;
    h.sasti = true; h.gul = false; h.aci = Math.PI / 2;
    showFloat("+" + toplam, h.x, h.y - 50, "#ffd166");
    if (typeof aeUcusEkle === "function") for (let i = 0; i < 5; i++) aeUcusEkle(h.x + (i - 2) * 12, h.y - 20 - (i % 2) * 10, "para");
    if (typeof audio !== "undefined" && audio.pickup) audio.pickup();
    uloHirsizBitis(o, o.tanim.geri, hediye);
  },

  // Boss, bölüm geçişi, ölüm, araç...: çalınan altın aynen geri verilir
  iptal(o) {
    if (o.calinan > 0) { game.runPara = (game.runPara || 0) + o.calinan; if (game.player) showFloat("+" + o.calinan, game.player.x, game.player.y - 40, "#ffd166"); }
    uloHirsizBitis(o, null);
  },

  // katman "arka": henüz ağaçların içindeki maymun, üstüne orman yeniden çizilir. "on": dışarıdakiler ve uçuşan yapraklar
  ciz(o, ctx, katman) {
    const az = uloAzHareket(), z = o.zaman, icte = (m) => m.k < 0.62 && (!m.q.tur || m.q.tur === "orman" || m.q.tur === "dag");
    if (katman === "arka" && o.asama === "cikis") for (const m of o.maymunlar) if (icte(m)) { this.maymunCiz(o, m, ctx, az, z); uloOrtu(ctx, m.x, m.y, o.tanim.boy || ULO.ayar.boy3b); }
    for (const m of [...o.maymunlar].sort((a, b) => a.y - b.y)) if (!icte(m) && uloKatman(m) === katman) this.maymunCiz(o, m, ctx, az, z);
    if (katman !== "on") return;
    const yp = !az && z < 1.6 && uloDosya(ULO.yaprak); // resmin sol alt yaprak dalı
    if (yp) for (const y of o.yapraklar) {
      const w = yp.naturalWidth, h = yp.naturalHeight;
      ctx.save(); ctx.globalAlpha = Math.max(0, Math.min(1, (1.6 - z) * 1.6)); ctx.translate(y.x, y.y); ctx.rotate(y.a);
      ctx.drawImage(yp, 0, h * 0.5, w * 0.32, h * 0.5, -y.b / 2, -y.b / 2, y.b, y.b * 1.3); ctx.restore();
    }
    ctx.globalAlpha = 1;
    const g = o.asama === "kacis" && o.hirsiz; // görünmüyorsa ekran kenarında yönünü gösteren kese
    if (g && !uloGorunur(g.x, g.y - 20, 0) && typeof gorsel === "function" && gorsel("kol-kese")) {
      const c = game.camera, b = az ? 30 : 30 + Math.sin(z * 8) * 4;
      const x = Math.max(c.x + 34, Math.min(c.x + game.W - 34, g.x)), y = Math.max(c.y + 70, Math.min(c.y + game.H - 40, g.y));
      ctx.globalAlpha = 0.85; ctx.drawImage(gorsel("kol-kese"), x - b / 2, y - b / 2, b, b); ctx.globalAlpha = 1;
    }
  },

  maymunCiz(o, m, ctx, az, z) {
    const alfa = m.dagil ? Math.max(0, 1 - Math.max(0, m.dagil - 1.2) / (ULO.ayar.dagilma - 1.2)) : 1;
    if (alfa <= 0) return;
    const kosu = !m.gul && !m.sasti, faz = z * 11 + m.faz;
    const O = window.Olay3B;
    if (o.tanim.model && O && O.hazirMi(o.tanim.model)) {
      const T = O.TUR[o.tanim.model], ozgun = T && T.hareket.kosKese, tasi = m === o.hirsiz && o.asama === "kacis"; // maymunun kendi hareketleri var; ötekiler kos/dur/ozel
      if (!ozgun) {
        const zy = (o.tanim.z || 0) + (m.k < 1 ? m.q.tur === "gok" ? 70 * (1 - m.k) : m.q.tur === "kenar" ? 0 : Math.sin(m.k * Math.PI) * 26 : 0), b = o.tanim.boy;
        uloModelCiz(ctx, o.tanim.model, m.x, m.y, zy, m.aci || 0, m.sasti || m.gul ? "ozel" : "kos", z * (m.gul ? 1.6 : 2.6) + m.faz, b, alfa);
        const k = tasi && typeof gorsel === "function" && gorsel("kol-kese");
        if (k) ctx.drawImage(k, m.x - 10 + Math.cos(m.aci || 0) * b * 0.3, m.y - zy - b * 0.7 + (az ? 0 : Math.sin(z * 14) * 2), 20, 20);
        return;
      }
      const tur = m.sasti ? "sas" : m.gul ? "gul" : m.k < 1 ? "firla" : m === o.hirsiz ? "kosKese" : "kos";
      const evre = tur === "sas" ? Math.min(0.99, m.dagil * 1.6) : tur === "gul" ? z * 3 : tur === "firla" ? Math.min(0.99, m.k) : z * (tur === "kos" ? 3 : 2.6) + m.faz;
      const yukari = m.k < 1 ? Math.sin(m.k * Math.PI) * 26 : 0;
      ctx.globalAlpha = alfa;
      if (typeof zeminGolgesi === "function") zeminGolgesi(ctx, m.x, m.y, 0.6 - yukari / 150);
      if (O.ciz(ctx, o.tanim.model, m.x, m.y - yukari, m.aci || 0, tur, evre, ULO.ayar.boy3b)) { ctx.globalAlpha = 1; return; }
    }
    const r = uloResim(o.tanim, m.sasti ? 6 : m.gul ? 5 : 1 + Math.floor(z * 10 + m.faz) % 4);
    if (!r) return;
    const zip = m.k < 1 ? Math.sin(m.k * Math.PI) * 2.6 : az ? 0 : kosu ? Math.abs(Math.sin(faz)) : m.sasti ? Math.max(0, Math.sin(Math.min(1, m.dagil * 2.5) * Math.PI)) * 1.6 : 0;
    const h = ULO.ayar.boy, w = h * r.im.naturalWidth / r.im.naturalHeight;
    ctx.globalAlpha = alfa;
    if (typeof zeminGolgesi === "function") zeminGolgesi(ctx, m.x, m.y, Math.max(0.4, 1 - zip * 0.25));
    ctx.save();
    ctx.translate(m.x + (m.gul && !az ? Math.sin(z * 45) * 1.5 : 0), m.y - zip * (r.kareli && !(m.k < 1) ? 4 : 14));
    ctx.scale(m.yon, 1);
    if (!az && !r.kareli) {
      if (kosu) ctx.rotate(0.12 + Math.sin(faz * 2) * 0.1);
      const s = kosu ? 1 + (Math.min(1, zip) - 0.5) * 0.14 : m.gul ? 1 + Math.sin(z * 24) * 0.05 : 1;
      ctx.scale(2 - s, s);
    }
    ctx.drawImage(r.im, -w / 2, -h, w, h);
    if (m === o.hirsiz && o.asama === "kacis" && !(r.kareli && m.gul)) { // elindeki kese
      const k = typeof gorsel === "function" && gorsel("kol-kese");
      if (k) { ctx.translate(w * 0.36, -h * 0.34); if (!az) ctx.rotate(Math.sin(z * 14) * 0.25); ctx.drawImage(k, -8, -6, 16, 16); }
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  },
};
