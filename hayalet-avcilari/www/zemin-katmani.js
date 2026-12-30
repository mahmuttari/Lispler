/* ============================================================
   HAYALET AVCILARI — ZEMİN KATMANI (ZEM1A1)
   Harita zeminine yol/patika çizer. Yalnız görseldir: çarpışma,
   oyun akışı ve ağ davranışı değişmez. Yollar 512x512 dünya
   parçalarında önbelleklenir; görünür eksikler tek tek kurulur.
   ZEM-T: çevre parçaları kare bütçesiyle adım adım hazırlanır.
   ============================================================ */
(function () {
  "use strict";
  const PARCA = 512;
  let ISIK_HALKASI = true; // ZEM3B: oyuncu çevresi ışık halkası (kapatmak için false)

  // Bir noktanın (px,py) AB doğru parçasına uzaklığı (dünya px)
  function noktaCizgiUzaklik(px, py, ax, ay, bx, by) {
    const dx = bx - ax, dy = by - ay, uz = dx * dx + dy * dy;
    let t = uz ? ((px - ax) * dx + (py - ay) * dy) / uz : 0;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(px - (ax + dx * t), py - (ay + dy * t));
  }

  // Parçanın görünür kutusunu yol genişliği kadar büyütüp kesişim sınar
  function yolParcaKesiyor(yol, ox, oy, boy) {
    const p = (Array.isArray(yol.ornekler) && yol.ornekler.length) ? yol.ornekler : yol.noktalar;
    const yari = (yol.gen || 64) / 2 + 28;
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const q of p) {
      if (q.x < minX) minX = q.x; if (q.x > maxX) maxX = q.x;
      if (q.y < minY) minY = q.y; if (q.y > maxY) maxY = q.y;
    }
    return !(maxX + yari < ox || minX - yari > ox + boy || maxY + yari < oy || minY - yari > oy + boy);
  }

  // Noktalardan yumuşak eğri (orta noktalardan geçen ikinci derece eğriler)
  function yolEgri(c, pts) {
    c.beginPath();
    c.moveTo(pts[0].x, pts[0].y);
    if (pts.length === 2) { c.lineTo(pts[1].x, pts[1].y); return; }
    for (let i = 1; i < pts.length - 1; i++) {
      const p = pts[i], q = pts[i + 1];
      c.quadraticCurveTo(p.x, p.y, (p.x + q.x) / 2, (p.y + q.y) / 2);
    }
    const son = pts[pts.length - 1], onceki = pts[pts.length - 2];
    c.quadraticCurveTo(onceki.x, onceki.y, son.x, son.y);
  }

  // Taş yol mu: tema 1, 4, 6 ve Dünya Turu'nda K / KS / DA aileleri
  function tasYolMu() {
    try {
      if (typeof game !== "undefined" && game && game.dunyaTuru) {
        const u = typeof turUlkesi === "function" ? turUlkesi() : null;
        return !!u && (u.aile === "K" || u.aile === "KS" || u.aile === "DA");
      }
      const th = typeof getTheme === "function" ? getTheme() : null;
      if (!th || typeof LEVEL_THEMES === "undefined") return false;
      const i = LEVEL_THEMES.indexOf(th) + 1;
      return i === 1 || i === 4 || i === 6;
    } catch (e) { return false; }
  }

  // Yol dolgusu: zemin-yol-* resmi varsa 256 dünya px döşeme deseni; yoksa düz toprak/taş rengi
  function yolDeseni(c, tas) {
    let im = null;
    try { im = typeof gorsel === "function" ? gorsel(tas ? "zemin-yol-tas" : "zemin-yol-toprak") : null; } catch (e) { im = null; }
    if (!im || !im.width) return null;
    try {
      const desen = c.createPattern(im, "repeat");
      if (desen && desen.setTransform && typeof DOMMatrix === "function") {
        const k = 256 / im.width;
        desen.setTransform(new DOMMatrix([k, 0, 0, k, 0, 0]));
      }
      return desen;
    } catch (e) { return null; }
  }

  // Leke dokusu: aile/temaya göre ikinci zemin resmi (yoksa null → düz açık renk)
  function lekeDokusu(indeks) {
    try {
      if (typeof game !== "undefined" && game && game.dunyaTuru) {
        const u = typeof turUlkesi === "function" ? turUlkesi() : null;
        const a = u && u.aile;
        if (a === "K" || a === "KS" || a === "DA") return typeof indeks === "number" ? (indeks % 2 ? "zemin-catlak-tas" : "zemin-yol-tas") : "zemin-yol-tas";
        if (a === "KP" || a === "SH" || a === "SV" || a === "GA") return "zemin-kuru";
        if (a === "GDA" || a === "KA" || a === "LA") return "zemin-cimen";
        return null;
      }
      const th = typeof getTheme === "function" ? getTheme() : null;
      if (!th || typeof LEVEL_THEMES === "undefined") return null;
      const i = LEVEL_THEMES.indexOf(th) + 1;
      if (i === 4) return "zemin-kiragi"; // Buz Mağarası
      if (i === 1 && typeof indeks === "number") return indeks % 2 ? "zemin-catlak-tas" : "zemin-yosunlu-tas";
      return i === 1 ? "zemin-yosunlu-tas" : i === 2 ? "zemin-cimen" : i === 3 ? "zemin-kum" : i === 5 ? "zemin-kuru" : null;
    } catch (e) { return null; }
  }

  function acikRenk(hex, oran) {
    let h = String(hex || "").replace("#", "");
    if (h.length === 3) h = h.split("").map((c) => c + c).join("");
    if (h.length !== 6) return "rgb(90,86,80)";
    const r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
    const f = (v) => Math.round(v + (255 - v) * oran);
    return `rgb(${f(r)},${f(g)},${f(b)})`;
  }

  // Küçük leke tuvası: doku (varsa) ya da düz renk, yumuşak radyal alfa maskesiyle çarpılır
  function lekeTuvali(im, renk) {
    try {
      const B = 96, tv = document.createElement("canvas");
      tv.width = B; tv.height = B;
      const c = tv.getContext("2d");
      if (!c) return null;
      if (im && im.width && im.height) {
        const o = Math.max(B / im.width, B / im.height);
        const dw = im.width * o, dh = im.height * o;
        c.drawImage(im, (B - dw) / 2, (B - dh) / 2, dw, dh);
      } else {
        c.fillStyle = renk || "rgb(90,86,80)";
        c.fillRect(0, 0, B, B);
      }
      c.globalCompositeOperation = "destination-in";
      const g = c.createRadialGradient(B / 2, B / 2, B * 0.12, B / 2, B / 2, B * 0.5);
      g.addColorStop(0, "rgba(0,0,0,1)");
      g.addColorStop(0.62, "rgba(0,0,0,0.72)");
      g.addColorStop(1, "rgba(0,0,0,0)");
      c.fillStyle = g;
      c.fillRect(0, 0, B, B);
      c.globalCompositeOperation = "source-over";
      return tv;
    } catch (e) { return null; }
  }

  // ---------- ZEM1B: taban süsleri ve temas gölgeleri ----------
  // Çevreye göre süs ailesi (Z02/Z03 resimleri; yoksa dere-sus-* yedeği)
  function susAilesi() {
    try {
      if (typeof game !== "undefined" && game && game.dunyaTuru) {
        const u = typeof turUlkesi === "function" ? turUlkesi() : null;
        const a = u && u.aile;
        if (a === "GDA" || a === "KA" || a === "LA" || a === "K") return ["sus-cimen", "sus-cicek", "sus-cali", "sus-yaprak"];
        if (a === "KP" || a === "SH" || a === "SV" || a === "GA") return ["sus-cakil", "sus-kaya", "sus-cimen-kuru", "sus-toprak-leke"];
        if (a === "KS" || a === "DA") return ["sus-kaya", "sus-yosun", "sus-cicek", "sus-su-birikintisi"];
      }
      const th = typeof getTheme === "function" ? getTheme() : null;
      if (!th || typeof LEVEL_THEMES === "undefined") return ["sus-cimen", "sus-kaya"];
      const i = LEVEL_THEMES.indexOf(th);
      if (i === 0) return ["sus-kaya", "sus-yosun", "sus-mantar", "sus-su-birikintisi"];
      if (i === 1) return ["sus-cimen", "sus-cicek", "sus-mantar", "sus-cali", "sus-yaprak"];
      if (i === 2) return ["sus-cakil", "sus-kaya", "sus-toprak-leke"];
      if (i === 3) return ["sus-kaya-buz"];
      if (i === 4) return ["sus-kaya", "sus-cakil", "sus-toprak-leke"];
      if (i === 5) return ["sus-cakil"];
    } catch (e) { /* varsayılan */ }
    return ["sus-cimen", "sus-kaya"];
  }

  const SUS_YEDEK = ["dere-sus-1", "dere-sus-2", "dere-sus-3", "dere-sus-4", "dere-sus-5", "dere-sus-6"];

  // Süs resmi: önce Z02/Z03 anahtarı, yoksa dere-sus-* yedeği. Kuru çimen renklendirilmiş kopya.
  function susResmi(ad, sira) {
    try {
      if (ad === "sus-cimen-kuru") {
        const k = (typeof gorsel === "function" && gorsel("sus-cimen")) ? "sus-cimen" : SUS_YEDEK[sira % SUS_YEDEK.length];
        return (typeof gorselRenkli === "function" ? gorselRenkli(k, "#b28a2a") : null) || (typeof gorsel === "function" ? gorsel(k) : null);
      }
      if (ad === "sus-kaya-buz") { // Buz teması: kayalar açık maviye boyanır
        const k = (typeof gorsel === "function" && gorsel("sus-kaya")) ? "sus-kaya" : SUS_YEDEK[sira % SUS_YEDEK.length];
        return (typeof gorselRenkli === "function" ? gorselRenkli(k, "#bae6fd") : null) || (typeof gorsel === "function" ? gorsel(k) : null);
      }
      const im = typeof gorsel === "function" ? gorsel(ad) : null;
      if (im) return im;
      return typeof gorsel === "function" ? gorsel(SUS_YEDEK[sira % SUS_YEDEK.length]) : null;
    } catch (e) { return null; }
  }

  // Yumuşak temas gölgesi: taban elipsi + sol üst ışığa göre sağ alta uzayan yönlü gölge
  function golgeCiz(c, x, y, rx, ry, h) {
    if (!(rx > 0 && ry > 0)) return;
    c.save();
    c.translate(x, y); c.scale(rx, ry);
    let g = null;
    try {
      g = c.createRadialGradient(0, 0, 0.15, 0, 0, 1);
      g.addColorStop(0, "rgba(0,0,0,0.22)");
      g.addColorStop(0.65, "rgba(0,0,0,0.12)");
      g.addColorStop(1, "rgba(0,0,0,0)");
    } catch (e) { g = null; }
    c.fillStyle = g || "rgba(0,0,0,0.22)";
    c.beginPath(); c.arc(0, 0, 1, 0, Math.PI * 2); c.fill();
    c.restore();
    // ZEM3B: yönlü gölge — nesne yüksekliğinin %35'i kadar sağ alta sünmüş yumuşak biçim
    const L = Math.max(0, (h || 0) * 0.35);
    if (L > 1) {
      c.save();
      c.translate(x + L * 0.34, y + L * 0.27);
      c.rotate(0.62);
      c.scale(L * 0.62 + rx * 0.18, Math.max(2, ry * 0.62));
      let g2 = null;
      try {
        g2 = c.createRadialGradient(0, 0, 0.1, 0, 0, 1);
        g2.addColorStop(0, "rgba(0,0,0,0.20)");
        g2.addColorStop(0.55, "rgba(0,0,0,0.11)");
        g2.addColorStop(1, "rgba(0,0,0,0)");
      } catch (e) { g2 = null; }
      c.fillStyle = g2 || "rgba(0,0,0,0.20)";
      c.beginPath(); c.arc(0, 0, 1, 0, Math.PI * 2); c.fill();
      c.restore();
    }
  }

  // Resim yoksa kısa çimen tutamı (paletin çim rengi)
  function tutamCiz(c, x, y, boy, renk) {
    c.save();
    c.strokeStyle = renk || "#3f7d3f";
    c.lineWidth = Math.max(1, boy * 0.09);
    c.lineCap = "round";
    const n = 3 + Math.floor((boy * 7) % 3);
    for (let i = 0; i < n; i++) {
      const sap = ((i / Math.max(1, n - 1)) - 0.5) * boy * 0.55;
      c.beginPath(); c.moveTo(x + sap * 0.25, y);
      c.quadraticCurveTo(x + sap * 0.7, y - boy * 0.55, x + sap, y - boy);
      c.stroke();
    }
    c.restore();
  }

  function susCiz(c, s) {
    // ZEM2B: yol kenarı süslerinde tür belliyse resim/yedek seçimi türe göre yapılır
    if (s && (s.tur === "cimen" || s.tur === "cicek" || s.tur === "tas")) {
      let im = null;
      try {
        if (typeof gorsel === "function") {
          // Z02-Z04 resimleri yokken mevcut ChatGPT resimleri kullanılır (döndürme yok)
          if (s.tur === "cimen") im = (s.ad && gorsel(s.ad)) || gorsel("dere-sus-1");
          else if (s.tur === "cicek") im = gorsel("dere-sus-6");
          else im = gorsel("dere-sus-3");
        }
      } catch (e) { im = null; }
      if (im && im.width) {
        const b = s.boy;
        try { typeof resmiKutuyaCiz === "function" ? resmiKutuyaCiz(c, im, s.x - b / 2, s.y - b, b, b, true) : c.drawImage(im, s.x - b / 2, s.y - b, b, b); }
        catch (e) { /* çizim hatası oyunu durdurmasın */ }
        return;
      }
      if (s.tur === "tas") { // dere-sus-3 de yoksa sade çakıl tutamı
        tutamCiz(c, s.x, s.y, s.boy, "#8a8a86");
        return;
      }
      tutamCiz(c, s.x, s.y, s.boy, s.tur === "cicek" ? "#c95a8a" : (s.ad === "sus-uzun-cimen" ? "#4a8a3a" : "#3f7d3f"));
      return;
    }
    const im = susResmi(s.ad, s.idx);
    if (im && im.width) {
      const b = s.boy;
      try { typeof resmiKutuyaCiz === "function" ? resmiKutuyaCiz(c, im, s.x - b / 2, s.y - b, b, b, true) : c.drawImage(im, s.x - b / 2, s.y - b, b, b); }
      catch (e) { /* çizim hatası oyunu durdurmasın */ }
      return;
    }
    let renk = "#3f7d3f";
    try { const th = typeof getTheme === "function" ? getTheme() : null; if (th && th.floor) renk = "#3f7d3f"; } catch (e) { /* varsayılan */ }
    if (s.ad === "sus-cimen-kuru") renk = "#9a7b32";
    tutamCiz(c, s.x, s.y, s.boy, renk);
  }

  // BAS1: basamak taşlarının yerleri. Kullanıcı (27 Kasım 2026): "evlere doğru dizili taş yollar daha kaotik olmalı".
  // Taşlar düz çizgi yerine kıvrılan bir patika boyunca dizilir (uçlarda sıfıra inen yan kayma, 1-2,5 dalga);
  // aralık 15-31 px, yana sapma ±8 px, boy 18-30 px, açı ±0,6 rad; arada bir küçük yan taş, arada bir boşluk.
  // Tohum patikanın uç noktalarından gelir (Math.random yok): aynı harita her açılışta aynı taşları çizer.
  function basamakNoktalari(yol) {
    const q = yol && yol.noktalar;
    if (!Array.isArray(q) || q.length < 2) return [];
    const a = q[0], b = q[q.length - 1];
    const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy);
    if (L < 8) return [];
    const ux = dx / L, uy = dy / L, nx = -uy, ny = ux;
    const tohum = Math.round(a.x) * 31 + Math.round(a.y) * 17 + Math.round(b.x) * 7 + Math.round(b.y);
    const h = (i, k) => tohumHash(tohum, i, k);
    const A = Math.max(10, Math.min(28, L * 0.2)) * (h(0, 1) < 0.5 ? -1 : 1);
    const dalga = 1 + h(0, 2) * 1.5, faz = h(0, 3) * Math.PI;
    const ikinci = 0.35 * (h(0, 4) - 0.5);
    const out = [];
    let d = 8 + h(0, 5) * 10;
    for (let i = 1; d < L - 6 && i < 200; i++) {
      const t = d / L, zarf = Math.sin(Math.PI * t);
      const kay = A * zarf * (Math.sin(Math.PI * dalga * t + faz) + ikinci * Math.sin(Math.PI * 3.3 * t));
      const yan = (h(i, 1) - 0.5) * 16 * zarf;
      const x = a.x + ux * d + nx * (kay + yan), y = a.y + uy * d + ny * (kay + yan);
      let engel = false;
      try { engel = (typeof collidesWaters === "function" && collidesWaters(x, y, 2)) || (typeof collidesWalls === "function" && collidesWalls(x, y, 2)); } catch (e) { /* yok */ }
      if (!engel && h(i, 2) > 0.1) { // ~%10 boşluk; suya ve engele taş konmaz
        out.push({ x, y, boy: 18 + h(i, 3) * 12, aci: (h(i, 4) - 0.5) * 1.2 });
        if (h(i, 5) < 0.2) { // ~%20 küçük yan taş
          const s = h(i, 6) < 0.5 ? -1 : 1;
          out.push({ x: x + nx * s * 13 + ux * 4, y: y + ny * s * 13 + uy * 4, boy: 12 + h(i, 7) * 6, aci: (h(i, 8) - 0.5) * 1.6 });
        }
      }
      d += 15 + h(i, 9) * 16;
    }
    return out;
  }

  // Kısa patikada dokulu yol yerine sus-basamak taşları (yalnız resim varsa)
  function basamakCiz(c, yol) {
    const im = typeof gorsel === "function" ? gorsel("sus-basamak") : null;
    if (!im) return false;
    for (const p of basamakNoktalari(yol)) {
      try {
        c.save();
        c.translate(p.x, p.y);
        // FIX5: resim döndürülmez (FIXG3 kuralı: "haritadaki görsellerin kimisi yatık duruyor"; taş resmi eğik bakışlı,
        // çimeni dik). BAS1'in taştan taşa çeşitliliği açıyla değil yatay aynayla verilir; dizilişin kaosu aynen durur.
        if (p.aci < 0) c.scale(-1, 1);
        const r = p.boy / 2;
        typeof resmiKutuyaCiz === "function" ? resmiKutuyaCiz(c, im, -r, -r, p.boy, p.boy, true) : c.drawImage(im, -r, -r, p.boy, p.boy);
        c.restore();
      } catch (e) { try { c.restore(); } catch (e2) { /* yok */ } return true; }
    }
    return true;
  }

  // Köprü ağzına 60 px'den yakın süs konmaz
  function kopruYakin(x, y) {
    if (typeof game === "undefined" || !game || !Array.isArray(game.kopruler)) return false;
    for (const k of game.kopruler) {
      if (!k) continue;
      const cx = (k.a + k.b) / 2, hw = Math.abs(k.b - k.a) / 2;
      const ex = k.yatay === false ? y : x, ey = k.yatay === false ? x : y; // DNT-D-9: dikey köprüde a/b ekseni y, c ekseni x
      if (Math.abs(ex - cx) < hw + 60 && Math.abs(ey - k.c) < 60) return true;
    }
    return false;
  }

  // Süs noktası uygun mu: suda, yolda, duvarda ya da dünya dışında olmasın
  function susUygun(x, y) {
    const W = (typeof game !== "undefined" && game && game.worldW) || 0;
    const H = (typeof game !== "undefined" && game && game.worldH) || 0;
    if (W && (x < 8 || x > W - 8 || y < 8 || y > H - 8)) return false;
    try { if (typeof collidesWaters === "function" && collidesWaters(x, y, 0)) return false; } catch (e) { /* yok */ }
    try { if (typeof collidesWalls === "function" && collidesWalls(x, y, 0)) return false; } catch (e) { /* yok */ }
    try { if (zeminKatmaniYolMu(x, y)) return false; } catch (e) { /* yok */ }
    if (kopruYakin(x, y)) return false;
    return true;
  }

  function susTohum(bolum, ulke, sira, n) {
    return typeof yolculukRastgele === "function" ? yolculukRastgele(bolum, ulke, sira, n) : 0.5;
  }

  // Bir engel/prop çevresine 2-10 süs: çevre uzunluğuna göre, çarpışma kenarının 0-14 px dışına
  function cevreSusEkle(zemin, bolum, ulke, x0, y0, w, h, aile, sira0) {
    const perim = 2 * (w + h);
    const n = Math.max(2, Math.min(10, Math.round(perim / 80)));
    let eklenen = 0;
    for (let i = 0; i < n; i++) {
      let tamam = false;
      for (let t = 0; t < 12 && !tamam; t++) {
        const seed = sira0 + i * 13 + t;
        const kenar = Math.floor(susTohum(bolum, ulke, seed, 1) * 4);
        const u = susTohum(bolum, ulke, seed, 2);
        const dis = susTohum(bolum, ulke, seed, 3) * 14;
        let x, y;
        if (kenar === 0) { x = x0 + u * w; y = y0 - dis; }
        else if (kenar === 1) { x = x0 + w + dis; y = y0 + u * h; }
        else if (kenar === 2) { x = x0 + u * w; y = y0 + h + dis; }
        else { x = x0 - dis; y = y0 + u * h; }
        if (!susUygun(x, y)) continue;
        const ad = aile[Math.floor(susTohum(bolum, ulke, seed, 4) * aile.length) % aile.length];
        const boy = 18 + susTohum(bolum, ulke, seed, 5) * 28;
        zemin.suslar.push({ x, y, boy, ad, idx: Math.floor(susTohum(bolum, ulke, seed, 6) * 6) });
        eklenen++; tamam = true;
      }
    }
    return eklenen;
  }

  // Haritadaki bütün taban süslerini ve gölgeleri tohumlu kur (parça önbelleğinde çizilir)
  function suslariKur(zemin, bolum, ulke) {
    if (!zemin || typeof game === "undefined" || !game) return;
    zemin.suslar = zemin.suslar || [];
    zemin.golgeler = zemin.golgeler || [];
    const aile = susAilesi();
    let sira = 0;
    const W = game.worldW || 0, H = game.worldH || 0;
    // 1) Engeller: duvar, obje1, obje2 (sınır ve yuva duvarları hariç)
    for (const o of (game.walls || [])) {
      if (!o || o.yuva) continue;
      if (o.tur !== "duvar" && o.tur !== "obje1" && o.tur !== "obje2") continue;
      zemin.golgeler.push({ x: o.x + o.w / 2, y: o.y + o.h / 2 + 4, rx: o.w * 0.525, ry: Math.max(6, o.h * 0.22), h: o.h });
      cevreSusEkle(zemin, bolum, ulke, o.x, o.y, o.w, o.h, aile, 10000 + (sira += 37));
    }
    // 2) Yolculuk donatıları (x,y merkez)
    for (const p of (game._yolculukDonatilar || [])) {
      if (!p || !(p.w > 0) || !(p.h > 0)) continue;
      const px = p.x - p.w / 2, py = p.y - p.h / 2;
      zemin.golgeler.push({ x: p.x, y: p.y + 4, rx: p.w * 0.525, ry: Math.max(6, p.h * 0.22), h: p.h });
      cevreSusEkle(zemin, bolum, ulke, px, py, p.w, p.h, aile, 20000 + (sira += 37));
    }
    // 3) Hayalet yuvaları: yalnız temas gölgesi
    for (const yv of (game.yuvalar || [])) {
      if (!yv) continue;
      const r = yv.r || 30;
      zemin.golgeler.push({ x: yv.x, y: yv.y + 4, rx: r * 1.05, ry: Math.max(6, r * 0.5), h: r * 2 });
    }
    // 4) Göl ve nehir kıyıları: her 50-70 px'de kaya/çimen (köprü ağzı ve su içi hariç)
    const kiysiAile = ["sus-kaya", "sus-cimen"];
    let ky = 0;
    for (const o of (game.waters || [])) {
      if (!o || !(o.w > 0) || !(o.h > 0)) continue;
      const adim = 50 + susTohum(bolum, ulke, 30000 + ky, 1) * 20;
      ky += 11;
      // KIY1: ülke haritasında su kutuları dere, dağ ve ülke dışını satır satır örter; süs yalnız kutunun o yanında gerçekten su ya da sınır varsa konur
      // (yoksa çimenin ortasında cetvelle çizilmiş gibi dik bitki sıraları çıkıyordu)
      const UH = o.gecit && window.UlkeHarita && window.UlkeHarita.acik && window.UlkeHarita.suMu ? window.UlkeHarita : null;
      const koy = (x, y) => {
        if (UH) {
          const qx = Math.max(o.x + 8, Math.min(o.x + o.w - 8, x)), qy = Math.max(o.y + 4, Math.min(o.y + o.h - 4, y));
          if (UH.karada(qx, qy) && !UH.suMu(qx, qy)) return;
        }
        if (!susUygun(x, y)) return;
        const ad = kiysiAile[Math.floor(susTohum(bolum, ulke, 31000 + ky, x + y) * 2) % 2];
        const boy = 18 + susTohum(bolum, ulke, 32000 + ky, x - y) * 16;
        zemin.suslar.push({ x, y, boy, ad, idx: Math.floor(susTohum(bolum, ulke, 33000 + ky, x * 0.5 + y) * 6) });
      };
      // KIY1: geçit nehri kıvrılır; süsler kutunun dik kenarına değil kıyı çizgisine, düzensiz aralık ve uzaklıkla konur (cetvelle dizilmiş gibi duruyordu)
      const zn = o.gecit && !(window.UlkeHarita && window.UlkeHarita.acik) && game._yolculukDuzen && game._yolculukDuzen.zones.find((z) => z.gate && z.gate.x0 < o.x + o.w && z.gate.x1 > o.x);
      const eg = zn && (zn._gecitEgri || (typeof yolculukGecitEgri === "function" && yolculukGecitEgri(zn)));
      if (eg) {
        for (const yn of [-1, 1]) for (let y = o.y + 12, k = 0; y <= o.y + o.h - 12; k++) {
          const s1 = susTohum(bolum, ulke, 34000 + ky, k * 2 + (yn > 0 ? 1 : 0)), s2 = susTohum(bolum, ulke, 35000 + ky, k * 2 + (yn > 0 ? 1 : 0));
          koy(eg.merkez + eg.offset(y) + yn * (eg.yari(y) + 24 + s1 * s1 * 60), y); y += adim * (0.45 + s2 * 1.2);
        }
        continue;
      }
      for (let x = o.x + 12; x <= o.x + o.w - 12; x += adim) { koy(x, o.y - 6); koy(x, o.y + o.h + 6); }
      for (let y = o.y + 12; y <= o.y + o.h - 12; y += adim) { koy(o.x - 6, y); koy(o.x + o.w + 6, y); }
    }
    // 5) Yol kenarları: her 70-110 px'de çimen tutamı/çakıl (iki yan)
    const kenarAile = aile.indexOf("sus-cakil") >= 0 ? ["sus-cakil", "sus-cimen"] : ["sus-cimen", "sus-cakil"];
    let py2 = 0;
    for (const yol of (zemin.yollar || []).concat(zemin.patikalar || [])) {
      const q = yol && yol.noktalar;
      if (!Array.isArray(q) || q.length < 2) continue;
      let birikim = 0, hedef = 70 + susTohum(bolum, ulke, 40000 + py2, 1) * 40;
      py2 += 7;
      for (let i = 0; i < q.length - 1; i++) {
        const ax = q[i].x, ay = q[i].y, bx = q[i + 1].x, by = q[i + 1].y;
        const L = Math.hypot(bx - ax, by - ay);
        if (L < 1) continue;
        const nx = -(by - ay) / L, ny = (bx - ax) / L, yari = (yol.gen || 64) / 2;
        let d = hedef - birikim;
        while (d <= L) {
          const t = d / L, x = ax + (bx - ax) * t, y = ay + (by - ay) * t;
          for (const yon of [-1, 1]) {
            const dis = yari + 6 + susTohum(bolum, ulke, 41000 + py2, Math.round(d) + (yon > 0 ? 1 : 2)) * 10;
            const sx = x + nx * dis * yon, sy = y + ny * dis * yon;
            if (!susUygun(sx, sy)) continue;
            const ad = kenarAile[Math.floor(susTohum(bolum, ulke, 42000 + py2, Math.round(d) + yon) * 2) % 2];
            const boy = 18 + susTohum(bolum, ulke, 43000 + py2, Math.round(d) - yon) * 12;
            zemin.suslar.push({ x: sx, y: sy, boy, ad, idx: Math.floor(susTohum(bolum, ulke, 44000 + py2, Math.round(d)) * 6) });
          }
          d += hedef;
          hedef = 70 + susTohum(bolum, ulke, 45000 + py2 + Math.round(d), 1) * 40;
        }
        birikim += L;
      }
    }
  }

  // ---------- ZEM2B: yol kenarı kaosu (taş, çimen, çiçek) ve çatal tabelaları ----------
  function arenaIcinde(x, y) {
    try {
      if (typeof game === "undefined" || !game) return false;
      const d = game._yolculukDuzen;
      return !!(d && d.arena && (d.egik ? hangiBolge(x, y) === 7 : x >= d.arena.x0));
    } catch (e) { return false; }
  }

  // Yolun düzensiz kenarının 2-14 px dışına, her 35-70 px'de iki yana bir süs koyar.
  // Yalnız görsel; su, duvar, başka yol, köprü ağzı ve arena dışlanır.
  function kenarSuslariKur(zemin, bolum, ulke) {
    if (!zemin) return;
    zemin.suslar = zemin.suslar || [];
    let py = 0;
    for (const yol of (zemin.yollar || []).concat(zemin.patikalar || [])) {
      const S = Array.isArray(yol.ornekler) && yol.ornekler.length > 1 ? yol.ornekler : (yol && yol.noktalar);
      if (!Array.isArray(S) || S.length < 2) continue;
      const yari = (yol.gen || 64) / 2;
      py += 17;
      // kalan: bu parçanın başından bir sonraki süse olan yol boyu (parçadan parçaya taşınır; her 35-70 px'de bir süs)
      let kalan = 35 + susTohum(bolum, ulke, 80000 + py, 0) * 35, sira = 0;
      for (let i = 0; i < S.length - 1; i++) {
        const a = S[i], b = S[i + 1];
        const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy);
        if (L < 0.01) continue;
        const nx = -dy / L, ny = dx / L;
        const wa = a.w || 1, wb = b.w || 1;
        let d = kalan;
        while (d <= L) {
          sira++;
          const t = d / L, w = wa + (wb - wa) * t, r = yari * w;
          const x = a.x + dx * t, y = a.y + dy * t;
          for (const yon of [-1, 1]) {
            const sd = 80000 + py * 13 + sira * 2 + (yon > 0 ? 1 : 0);
            const dis = r + 2 + susTohum(bolum, ulke, sd, 1) * 12;
            const sx = x + nx * dis * yon, sy = y + ny * dis * yon;
            if (!susUygun(sx, sy) || arenaIcinde(sx, sy)) continue;
            const turR = susTohum(bolum, ulke, sd, 2);
            const boyR = susTohum(bolum, ulke, sd, 3);
            const adR = susTohum(bolum, ulke, sd, 4);
            let tur, ad, boy;
            if (turR < 0.10) { tur = "cicek"; ad = "sus-cicek"; boy = 16 + boyR * 10; }
            else if (turR < 0.55) { tur = "tas"; ad = adR < 0.5 ? "sus-yol-taslari" : "sus-cakil"; boy = 14 + boyR * 12; }
            else { tur = "cimen"; ad = adR < 0.34 ? "sus-cimen-serit" : adR < 0.67 ? "sus-cimen" : "sus-uzun-cimen"; boy = 16 + boyR * 16; }
            zemin.suslar.push({ x: sx, y: sy, boy, ad, idx: Math.floor(susTohum(bolum, ulke, sd, 5) * 6), tur, kenar: true });
          }
          d += 35 + susTohum(bolum, ulke, 80000 + py * 13 + sira * 2, 6) * 35;
        }
        kalan = d - L;
      }
    }
  }

  // SUS1: üst üste binen taban süslerini ayıkla (görünür iç kutu = boyun %70'i).
  // Sıra önceliktir: önce gelen süs kalır, çakışan sonraki 6 tohumlu adaya kaydırılır.
  function susAyikla(zemin, bolum, ulke) {
    if (window.__susAyiklaKapali) return;
    if (!zemin || !Array.isArray(zemin.suslar)) return;
    const yarim = (boy) => Math.max(0, boy * 0.35);
    const sabit = [];
    let yolculuk = false;
    try { yolculuk = typeof yolculukAcik === "function" && yolculukAcik(); } catch (e) { yolculuk = false; }
    if (yolculuk && typeof game !== "undefined" && game) {
      if (Array.isArray(game._yolculukDonatilar)) {
        for (const p of game._yolculukDonatilar) {
          if (!p || !(p.w > 0) || !(p.h > 0)) continue;
          sabit.push({ x: p.x, y: p.y, hx: p.w * 0.4, hy: p.h * 0.4 });
        }
      }
      const d = game._yolculukDuzen;
      if (d && Array.isArray(d.zones)) {
        for (const z of d.zones) {
          if (!z || !Array.isArray(z._gecitSus)) continue;
          for (const g of z._gecitSus) {
            if (!g) continue;
            const h = Math.max(0, (g.size || 0) * 0.35);
            sabit.push({ x: g.x, y: g.y, hx: h, hy: h });
          }
        }
      }
      if (Array.isArray(game.yuvalar)) {
        for (const yv of game.yuvalar) {
          if (!yv) continue;
          const h = yv.r || 32;
          sabit.push({ x: yv.x, y: yv.y, hx: h, hy: h });
        }
      }
    }
    if (Array.isArray(zemin.tabelalar)) {
      for (const tb of zemin.tabelalar) {
        if (!tb) continue;
        sabit.push({ x: tb.x, y: tb.y, hx: 24, hy: 24 });
      }
    }
    const cakisan = (x, y, h, liste) => {
      for (let j = 0; j < liste.length; j++) {
        const o = liste[j];
        if (Math.abs(x - o.x) < h + o.hx && Math.abs(y - o.y) < h + o.hy) return true;
      }
      return false;
    };
    const eski = zemin.suslar;
    const yeni = [];
    const icler = [];
    for (let i = 0; i < eski.length; i++) {
      const s = eski[i];
      if (!s || !(s.boy > 0)) continue;
      let x = s.x, y = s.y;
      let h = yarim(s.boy);
      let cx = x, cy = y - s.boy / 2;
      if (!cakisan(cx, cy, h, sabit) && !cakisan(cx, cy, h, icler)) {
        yeni.push(s); icler.push({ x: cx, y: cy, hx: h, hy: h }); continue;
      }
      let kondu = false;
      for (let t = 0; t < 6; t++) {
        const aci = susTohum(bolum, ulke, 90000 + i, t) * Math.PI * 2;
        const dis = 12 + 6 * t;
        const nx = s.x + Math.cos(aci) * dis, ny = s.y + Math.sin(aci) * dis;
        if (!susUygun(nx, ny)) continue;
        if (s.kenar === true && arenaIcinde(nx, ny)) continue;
        const ncx = nx, ncy = ny - s.boy / 2;
        if (cakisan(ncx, ncy, h, sabit) || cakisan(ncx, ncy, h, icler)) continue;
        x = nx; y = ny; cx = ncx; cy = ncy; kondu = true; break;
      }
      if (!kondu) continue;
      s.x = x; s.y = y;
      yeni.push(s); icler.push({ x: cx, y: cy, hx: h, hy: h });
    }
    zemin.suslar = yeni;
  }

  // Çatal noktaları: patikaların ana yola değdiği başlangıç ve yolculuk yolunun başı.
  // En çok 4 tabela, aralarında en az 500 px; yol/su/duvar üstüne konmaz.
  function tabelalariKur(zemin, bolum, ulke) {
    if (!zemin) return;
    zemin.tabelalar = [];
    const adaylar = [];
    const ilk = zemin.yollar && zemin.yollar[0];
    if (ilk && Array.isArray(ilk.noktalar) && ilk.noktalar.length >= 2) {
      const q = ilk.noktalar;
      adaylar.push({ x: q[0].x, y: q[0].y, dx: q[1].x - q[0].x, dy: q[1].y - q[0].y });
    }
    for (const p of (zemin.patikalar || [])) {
      const q = p && p.noktalar;
      if (!Array.isArray(q) || q.length < 2) continue;
      adaylar.push({ x: q[0].x, y: q[0].y, dx: q[1].x - q[0].x, dy: q[1].y - q[0].y });
    }
    let i = 0;
    for (const a of adaylar) {
      if (zemin.tabelalar.length >= 4) break;
      const L = Math.hypot(a.dx, a.dy);
      if (L < 1) { i++; continue; }
      let yer = null;
      for (let ek = 0; ek < 3 && !yer; ek++) {
        for (let t = 0; t < 16 && !yer; t++) {
          const ac = (t / 16) * Math.PI * 2 + susTohum(bolum, ulke, 90000 + i * 17, 1) * 0.5;
          const dis = 22 + susTohum(bolum, ulke, 90000 + i * 17, t + 2) * 8 + ek * 22;
          const x = a.x + Math.cos(ac) * dis, y = a.y + Math.sin(ac) * dis;
          if (!susUygun(x, y)) continue;
          if (zemin.tabelalar.some((tb) => Math.hypot(tb.x - x, tb.y - y) < 500)) continue;
          yer = { x, y };
        }
      }
      if (yer) {
        zemin.tabelalar.push({ x: yer.x, y: yer.y, k: i % 2 === 0 ? "tabela-1" : "tabela-2", aci: Math.atan2(a.dy, a.dx) });
      }
      i++;
    }
  }

  // Tabelayı zemine düz (üstten) çiz: resim varsa 56 px boyunda, yoksa kod yedeği
  function tabelaCiz(c, tb) {
    let im = null;
    try { im = typeof gorsel === "function" ? (gorsel(tb.k) || gorsel("tabela-tas")) : null; } catch (e) { im = null; }
    if (im && im.width) {
      try { typeof resmiKutuyaCiz === "function" ? resmiKutuyaCiz(c, im, tb.x - 28, tb.y - 56, 56, 56, true) : c.drawImage(im, tb.x - 28, tb.y - 56, 56, 56); }
      catch (e) { /* çizim hatası oyunu durdurmasın */ }
      return;
    }
    // Tabela asla döndürülmez: direk dikey, tahta yatay; ok ucu yöne göre sola/sağa bakar
    const yon = Math.cos(tb.aci || 0) < 0 ? -1 : 1;
    c.save();
    c.fillStyle = "rgba(40,28,16,0.9)";
    c.fillRect(tb.x - 4, tb.y - 40, 8, 40);
    c.fillStyle = "#6b4a2b";
    c.fillRect(tb.x - 3, tb.y - 40, 6, 40);
    const cx = tb.x, cy = tb.y - 48;
    const plank = (yar, kal, renk, kay) => {
      c.beginPath();
      c.moveTo(cx - yar + kay, cy - kal);
      c.lineTo(cx + yar + kay, cy - kal);
      c.lineTo(cx + yar + kay, cy + kal);
      c.lineTo(cx - yar + kay, cy + kal);
      c.closePath();
      c.fillStyle = renk; c.fill();
    };
    const okUcu = (kal, renk, kay) => {
      const bx = cx + kay + yon * 15;
      c.beginPath();
      c.moveTo(bx, cy - kal);
      c.lineTo(bx + yon * 8, cy);
      c.lineTo(bx, cy + kal);
      c.closePath();
      c.fillStyle = renk; c.fill();
    };
    plank(14, 6.5, "rgba(40,28,16,0.9)", 0);
    plank(12.5, 5, "#9a6b3a", 0);
    okUcu(6.5, "rgba(40,28,16,0.9)", 0);
    okUcu(5, "#9a6b3a", 0);
    c.restore();
  }

  // Harita genişliğine göre 6-12 yumuşak leke / 2000 px; su üstüne konmaz
  function lekeleriKur(bolum, ulke) {
    const W = (typeof game !== "undefined" && game && game.worldW) || 0;
    const H = (typeof game !== "undefined" && game && game.worldH) || 0;
    if (!W || !H) return [];
    const n = Math.round((W / 2000) * (6 + yolculukRastgele(bolum, ulke, 7000, 0) * 6));
    const adet = Math.max(1, n);
    let renk = "rgb(90,86,80)";
    try {
      const th = typeof getTheme === "function" ? getTheme() : null;
      if (th && th.floor) renk = acikRenk(th.floor, 0.1);
    } catch (e) { /* varsayılan renk */ }
    const out = [];
    for (let i = 0; i < adet; i++) {
      const doku = lekeDokusu(i);
      let x = 0, y = 0, r = 0, oldu = false;
      for (let t = 0; t < 24; t++) {
        r = 140 + yolculukRastgele(bolum, ulke, 7100 + i * 5, t * 3 + 1) * 240;
        const rx = Math.min(r, (W - 120) / 2), ry = Math.min(r, (H - 120) / 2);
        if (rx < 40 || ry < 40) continue;
        x = 60 + rx + yolculukRastgele(bolum, ulke, 7200 + i * 11, t * 3 + 2) * Math.max(0, W - 120 - 2 * rx);
        y = 60 + ry + yolculukRastgele(bolum, ulke, 7300 + i * 17, t * 3 + 3) * Math.max(0, H - 120 - 2 * ry);
        r = Math.min(r, rx, ry);
        if (typeof collidesWaters === "function" && collidesWaters(x, y, 0)) continue;
        oldu = true;
        break;
      }
      if (oldu) out.push({ x, y, r, doku, renk });
    }
    return out;
  }

  // Ana yoldan engelin dikdörtgen kenarına 38 px'lik patika (suya girmeyen, en çok 10)
  function enYakinCizgiNoktasi(px, py, ax, ay, bx, by) {
    const dx = bx - ax, dy = by - ay, uz = dx * dx + dy * dy;
    let t = uz ? ((px - ax) * dx + (py - ay) * dy) / uz : 0;
    t = Math.max(0, Math.min(1, t));
    return { x: ax + dx * t, y: ay + dy * t };
  }

  function cizgiSuda(a, b) {
    if (typeof collidesWaters !== "function") return false;
    const L = Math.hypot(b.x - a.x, b.y - a.y), n = Math.max(2, Math.ceil(L / 16));
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      if (collidesWaters(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, 0)) return true;
    }
    return false;
  }

  function patikalarEkle(yollar, patikalar) {
    if (typeof game === "undefined" || !game || !Array.isArray(game.walls)) return;
    if (!Array.isArray(patikalar)) return;
    let eklenen = 0;
    for (const o of game.walls) {
      if (eklenen >= 10) break;
      if (!o || (o.tur !== "obje1" && o.tur !== "obje2")) continue;
      const cx = o.x + o.w / 2, cy = o.y + o.h / 2;
      let en = Infinity, pm = null;
      for (const yol of yollar) {
        const p = yol && yol.noktalar;
        if (!Array.isArray(p) || p.length < 2) continue;
        for (let i = 0; i < p.length - 1; i++) {
          const q = enYakinCizgiNoktasi(cx, cy, p[i].x, p[i].y, p[i + 1].x, p[i + 1].y);
          const d = Math.hypot(q.x - cx, q.y - cy);
          if (d < en) { en = d; pm = q; }
        }
      }
      if (!pm || en > 420) continue;
      const ex = Math.max(o.x, Math.min(o.x + o.w, pm.x));
      const ey = Math.max(o.y, Math.min(o.y + o.h, pm.y));
      const dx = ex - pm.x, dy = ey - pm.y, uz = Math.hypot(dx, dy);
      if (uz < 1) continue; // yol engelin içinden geçiyor: patika kurulamaz
      const son = { x: ex - (dx / uz) * 6, y: ey - (dy / uz) * 6 };
      if (Math.hypot(son.x - pm.x, son.y - pm.y) < 12) continue;
      if (cizgiSuda(pm, son)) continue;
      patikalar.push({ noktalar: [{ x: pm.x, y: pm.y }, son], gen: 38, patika: true });
      eklenen++;
    }
  }

  // Klasik harita: merkez çevresinde 6-8 tohumlu noktadan kapalı döngü yolu
  function klasikDonguKur(yollar, bolum, ulke) {
    const W = game.worldW, H = game.worldH;
    if (!W || !H) return;
    const n = 6 + Math.floor(yolculukRastgele(bolum, ulke, 6000, 0) * 3);
    const cx = W / 2, cy = H / 2, pts = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + (yolculukRastgele(bolum, ulke, 6100 + i, 1) - 0.5) * 0.35;
      const rx = W * (0.35 + yolculukRastgele(bolum, ulke, 6200 + i, 2) * 0.1);
      const ry = H * (0.35 + yolculukRastgele(bolum, ulke, 6300 + i, 3) * 0.1);
      const x = Math.max(60, Math.min(W - 60, cx + Math.cos(a) * rx));
      const y = Math.max(60, Math.min(H - 60, cy + Math.sin(a) * ry));
      pts.push({ x, y });
    }
    pts.push({ x: pts[0].x, y: pts[0].y });
    yollar.push({ noktalar: pts, gen: 64, dongu: true });
  }

  // ---------- ZEM2A: organik yol geometrisi ve düzensiz dolgu ----------
  // Tohumlu karma (Math.random yok): aynı girdi her zaman aynı 0..1 değerini verir
  function tohumHash(a, b, c) {
    let h = (a | 0) * 374761393 + (b | 0) * 668265263 + (c | 0) * 1442695040;
    h = (h ^ (h >>> 13)) * 1274126177;
    h = h ^ (h >>> 16);
    return (h >>> 0) / 4294967296;
  }

  // Yol polyline'ını ~20 px'de bir yeniden örnekler; orta çizgi yumuşak gürültüyle
  // yana kayar, her örnekte 0.7..1.3 arası bir genişlik katsayısı (w) tutulur.
  // İlk/son nokta sabit kalır (köprü ağzı, arena girişi).
  function yolOrnekle(yol, bolum, ulke, sira) {
    const q = yol && yol.noktalar;
    if (!Array.isArray(q) || q.length < 2) { if (yol) yol.ornekler = null; return; }
    const patika = !!yol.patika;
    const amp = patika ? 8 : 16;
    const parcaL = []; let L = 0;
    for (let i = 0; i < q.length - 1; i++) { const d = Math.hypot(q[i + 1].x - q[i].x, q[i + 1].y - q[i].y); parcaL.push(d); L += d; }
    if (L < 4) { yol.ornekler = q.map((p) => ({ x: p.x, y: p.y, w: 1 })); return; }
    const rnd = (k) => typeof yolculukRastgele === "function" ? yolculukRastgele(bolum, ulke, 50000 + sira * 131 + k, 7) : 0.5;
    const l1 = 120 + rnd(1) * 280, l2 = 120 + rnd(2) * 280, l3 = 120 + rnd(3) * 280;
    const f1 = rnd(4) * Math.PI * 2, f2 = rnd(5) * Math.PI * 2, f3 = rnd(6) * Math.PI * 2;
    const gl1 = 160 + rnd(7) * 240, gl2 = 160 + rnd(8) * 240, gl3 = 160 + rnd(9) * 240;
    const g1 = rnd(10) * Math.PI * 2, g2 = rnd(11) * Math.PI * 2, g3 = rnd(12) * Math.PI * 2;
    const n = Math.max(2, Math.round(L / 20));
    const ornekler = [];
    let seg = 0, segBas = 0;
    for (let k = 0; k <= n; k++) {
      const d = L * k / n;
      while (seg < parcaL.length - 1 && segBas + parcaL[seg] < d) { segBas += parcaL[seg]; seg++; }
      const sl = parcaL[seg] || 1, t = Math.max(0, Math.min(1, (d - segBas) / sl));
      const a = q[seg], b = q[seg + 1] || a;
      const dx = b.x - a.x, dy = b.y - a.y, uz = Math.hypot(dx, dy) || 1;
      const nx = -dy / uz, ny = dx / uz;
      let kenar = Math.min(1, d / 45, (L - d) / 45); // uçlarda kayma sıfıra iner
      // KYB1: köprüyle bağlanan düz yaklaşma parçalarında dalgalanma sönük (60 birimde artar)
      if (yol.duzBas > 0) kenar = Math.min(kenar, Math.max(0, (d - yol.duzBas) / 60));
      if (yol.duzSon > 0) kenar = Math.min(kenar, Math.max(0, (L - d - yol.duzSon) / 60));
      const gur = 0.6 * Math.sin((d / l1) * Math.PI * 2 + f1) + 0.3 * Math.sin((d / l2) * Math.PI * 2 + f2) + 0.1 * Math.sin((d / l3) * Math.PI * 2 + f3);
      const wn = 0.5 + 0.5 * (0.7 * Math.sin((d / gl1) * Math.PI * 2 + g1) + 0.2 * Math.sin((d / gl2) * Math.PI * 2 + g2) + 0.1 * Math.sin((d / gl3) * Math.PI * 2 + g3));
      ornekler.push({
        x: a.x + dx * t + nx * amp * kenar * gur,
        y: a.y + dy * t + ny * amp * kenar * gur,
        w: 1 + (wn - 0.5) * 0.6 * kenar,
      });
    }
    ornekler[0] = { x: q[0].x, y: q[0].y, w: 1 };
    ornekler[n] = { x: q[q.length - 1].x, y: q[q.length - 1].y, w: 1 };
    // KYB2: köprü başında yol, son ~80 birimde kademeli genişler (40 birimden içeride tam); eksen biraz kayar
    const kafaUygula = (kafa, uzak, ters) => {
      if (!kafa) return;
      for (let k = 0; k <= n; k++) {
        const dd = ters ? L - L * k / n : L * k / n;
        const t = Math.max(0, Math.min(1, (80 - dd) / 40)), f = t * t * (3 - 2 * t);
        if (f <= 0) continue;
        ornekler[k].y += kafa.dy * f;
        ornekler[k].w = Math.max(ornekler[k].w, 1 + (kafa.w - 1) * f);
      }
    };
    kafaUygula(yol.kafaBas, 0, false);
    kafaUygula(yol.kafaSon, 0, true);
    yol.ornekler = ornekler;
  }

  // Düzensiz çokgen benek (6-9 köşe, köşe yarıçapı ±25 % tohumlu)
  function benekCiz(c, x, y, r, tohum) {
    if (!(r > 0.3)) return;
    const n = 6 + Math.floor(tohumHash(tohum, 0, 1) * 4);
    c.beginPath();
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const rr = r * (0.75 + tohumHash(tohum, i + 1, 2) * 0.5);
      const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
      if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
    }
    c.closePath(); c.fill();
  }

  // Yolu stroke yerine üst üste binen beneklerle döşer: orta gövde, taşan kenar
  // parçaları, ortada soluk aşınma şeridi ve kenarı kemiren destination-out ısırıkları
  function* yolBenekleriAdim(kc, yol, sira, ox, oy, tas) {
    const S = Array.isArray(yol.ornekler) && yol.ornekler.length > 1 ? yol.ornekler : yol.noktalar;
    if (!Array.isArray(S) || S.length < 2) return;
    const yari = (yol.gen || 64) / 2;
    const desen = yolDeseni(kc, tas);
    const tohumTemel = 60000 + sira * 1000;
    let tohum = 0;
    const kutu = { x0: ox - 28, y0: oy - 28, x1: ox + PARCA + 28, y1: oy + PARCA + 28 };
    const cizBenek = (x, y, r) => {
      if (x + r < kutu.x0 || x - r > kutu.x1 || y + r < kutu.y0 || y - r > kutu.y1) return;
      benekCiz(kc, x, y, r, tohumTemel + (tohum++));
    };
    kc.fillStyle = desen || (tas ? "rgba(91,88,102,0.9)" : "rgba(107,90,67,0.9)");
    // a) Gövde: örnekler arası ~0.30 r adımla, r = gen*w/2
    for (let i = 0; i < S.length - 1; i++) {
      const a = S[i], b = S[i + 1];
      const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy);
      if (L < 0.01) continue;
      const wa = a.w || 1, wb = b.w || 1;
      let d = 0;
      while (d <= L) {
        const t = d / L, w = wa + (wb - wa) * t, r = yari * w;
        cizBenek(a.x + dx * t, a.y + dy * t, r);
        d += Math.max(4, r * 0.30);
      }
    }
    yield;
    // b) Kenarlardan taşan küçük toprak parçaları (her ~30 px'de yan başına 1-3)
    for (let i = 0; i < S.length - 1; i++) {
      const a = S[i], b = S[i + 1];
      const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy);
      if (L < 0.01) continue;
      const nx = -dy / L, ny = dx / L;
      const wa = a.w || 1, wb = b.w || 1;
      let d = 0;
      while (d <= L) {
        const t = d / L, w = wa + (wb - wa) * t, r = yari * w;
        const x = a.x + dx * t, y = a.y + dy * t;
        for (const yon of [-1, 1]) {
          const adet = 1 + Math.floor(tohumHash(tohumTemel + i, Math.round(d), yon > 0 ? 1 : 2) * 3);
          for (let j = 0; j < adet; j++) {
            const h = tohumHash(tohumTemel + i * 7 + j, Math.round(d), yon > 0 ? 3 : 4);
            const br = 3 + h * 4;
            const dis = r - br * 0.4 + tohumHash(tohumTemel + i * 7 + j, Math.round(d), yon > 0 ? 5 : 6) * 6;
            cizBenek(x + nx * dis * yon, y + ny * dis * yon, br);
          }
        }
        d += 30;
      }
    }
    yield;
    // c) Ortada soluk aşınma şeridi (yol genişliğinin %35'i, benek tabanlı)
    kc.fillStyle = "rgba(0,0,0,0.08)";
    for (let i = 0; i < S.length - 1; i++) {
      const a = S[i], b = S[i + 1];
      const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy);
      if (L < 0.01) continue;
      const wa = a.w || 1, wb = b.w || 1;
      let d = 0;
      while (d <= L) {
        const t = d / L, w = wa + (wb - wa) * t, r = yari * w * 0.175;
        cizBenek(a.x + dx * t, a.y + dy * t, r);
        d += Math.max(4, r * 0.6);
      }
    }
    yield;
    // b) Kenara giren ısırıklar: çimen alttan görünür
    kc.globalCompositeOperation = "destination-out";
    for (let i = 0; i < S.length - 1; i++) {
      const a = S[i], b = S[i + 1];
      const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy);
      if (L < 0.01) continue;
      const nx = -dy / L, ny = dx / L;
      const wa = a.w || 1, wb = b.w || 1;
      let d = 15;
      while (d <= L) {
        const t = d / L, w = wa + (wb - wa) * t, r = yari * w;
        const x = a.x + dx * t, y = a.y + dy * t;
        for (const yon of [-1, 1]) {
          const h = tohumHash(tohumTemel + i * 11, Math.round(d), yon > 0 ? 7 : 8);
          if (h > 0.55) continue;
          const br = 3 + tohumHash(tohumTemel + i * 13, Math.round(d), yon > 0 ? 9 : 10) * 6;
          const dis = r * 0.95 - h * 3;
          cizBenek(x + nx * dis * yon, y + ny * dis * yon, br);
        }
        d += 30;
      }
    }
    kc.globalCompositeOperation = "source-over";
    yield;
    // ZEM3B: çukur yolun iç pervazı — sol üst kenar koyu (gölgede), sağ alt kenar açık (ışık alır)
    const pervazlar = [
      { koyu: true, kal: 3, renk: "rgba(0,0,0,0.18)" },
      { koyu: false, kal: 2, renk: "rgba(255,240,210,0.12)" },
    ];
    for (const pv of pervazlar) {
      kc.fillStyle = pv.renk;
      for (let i = 0; i < S.length - 1; i++) {
        const a = S[i], b = S[i + 1];
        const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy);
        if (L < 0.01) continue;
        const nx = -dy / L, ny = dx / L;
        const yon = pv.koyu ? ((nx + ny) <= 0 ? 1 : -1) : ((nx + ny) <= 0 ? -1 : 1);
        const wa = a.w || 1, wb = b.w || 1;
        let d = 0;
        while (d <= L) {
          const t = d / L, w = wa + (wb - wa) * t, r = yari * w;
          const h = tohumHash(tohumTemel + i * 17, Math.round(d), pv.koyu ? 11 : 12);
          const br = pv.kal * (0.7 + h * 0.6);
          const dis = r - br * 0.55 - h * 1.2;
          if (dis > 0) cizBenek(a.x + dx * t + nx * dis * yon, a.y + dy * t + ny * dis * yon, br);
          d += Math.max(4, br * 1.5);
        }
      }
    }
    yield;
  }

  // Tek bir 512x512 dünya parçasını (ölçekli tuval) yol çizgileriyle boyar
  function* parcaAdimlari(zemin, cx, cy, s, katmanAl) {
    let tuval;
    try {
      tuval = document.createElement("canvas");
      tuval.width = Math.max(1, Math.ceil(PARCA * s));
      tuval.height = Math.max(1, Math.ceil(PARCA * s));
    } catch (e) { return null; }
    const c = tuval.getContext("2d");
    if (!c) return null;
    const ox = cx * PARCA, oy = cy * PARCA;
    c.setTransform(s, 0, 0, s, -ox * s, -oy * s);
    c.lineCap = "round";
    c.lineJoin = "round";
    yield;
    if (window.UlkeHarita && window.UlkeHarita.acik) yield* window.UlkeHarita.parcaZemin(c, ox, oy, PARCA); // ULK1
    // Alan çeşitliliği: yumuşak zemin lekeleri yolların altına boyanır
    for (const leke of (zemin.lekeler || [])) {
      if (!leke) continue;
      if (leke.x + leke.r < ox || leke.x - leke.r > ox + PARCA || leke.y + leke.r < oy || leke.y - leke.r > oy + PARCA) continue;
      let im = null;
      try { im = leke.doku && typeof gorsel === "function" ? gorsel(leke.doku) : null; } catch (e) { im = null; }
      if (!leke._tv || leke._tvIm !== im) { leke._tv = lekeTuvali(im, leke.renk); leke._tvIm = im; }
      if (!leke._tv) continue;
      c.globalAlpha = 0.4;
      c.drawImage(leke._tv, leke.x - leke.r, leke.y - leke.r, leke.r * 2, leke.r * 2);
      c.globalAlpha = 1;
      yield;
    }
    const tas = tasYolMu();
    // ZEM2A: yollar doğrudan tuvale değil, aynı dönüşümlü küçük bir yol katmanına çizilir
    let katman = null, kc = null;
    function yolKatmani() {
      if (kc) return kc;
      try {
        katman = katmanAl(tuval.width, tuval.height);
        kc = katman.getContext("2d");
        if (!kc) { katman = null; return null; }
        kc.setTransform(s, 0, 0, s, -ox * s, -oy * s);
        kc.lineCap = "round"; kc.lineJoin = "round";
      } catch (e) { kc = null; katman = null; return null; }
      return kc;
    }
    let patikaSira = 0, yolSira = 0;
    for (const yol of zemin.yollar.concat(zemin.patikalar || [])) {
      if (!yol || !Array.isArray(yol.noktalar) || yol.noktalar.length < 2) continue;
      if (!yolParcaKesiyor(yol, ox, oy, PARCA)) continue;
      const sira = yolSira++;
      if (yol.patika && patikaSira < 3) {
        patikaSira++;
        if (basamakCiz(c, yol)) { // sus-basamak varsa patika taşlarla döşenir
          yield;
          continue;
        }
      } else if (yol.patika) patikaSira++;
      const kctx = yolKatmani();
      if (!kctx) continue;
      yield* yolBenekleriAdim(kctx, yol, sira, ox, oy, tas);
    }
    // Düzensiz yol katmanını parçaya bindir (hafif dış gölge + kendisi)
    if (kc && katman) {
      if (window.UlkeHarita && window.UlkeHarita.acik) window.UlkeHarita.yolKirp(kc); // ULK1
      c.save();
      c.setTransform(1, 0, 0, 1, 0, 0);
      const w = katman.width, h = katman.height;
      for (const [kayma, alfa] of [[Math.round(2 * s), 0.12], [0, 1]]) {
        c.globalAlpha = alfa;
        for (let i = 0; i < 8; i++) { // GPU2: 4 → 8 dilim; her adım ~3 ms (telefonda 20-30 ms'lik takılma yok)
          const y0 = Math.floor(i * h / 8);
          const h0 = Math.min(Math.floor((i + 1) * h / 8), h - kayma) - y0;
          if (h0 <= 0) continue;
          c.drawImage(katman, 0, y0, w, h0, 0, y0 + kayma, w, h0);
          yield;
        }
      }
      c.restore();
    }
    if (window.UlkeHarita && window.UlkeHarita.acik) window.UlkeHarita.parcaUst(c, ox, oy, PARCA); // ULK1
    // ZEM1B: temas gölgeleri ve taban süsleri (yolların üstüne; parça başına bir kez)
    for (const g of (zemin.golgeler || [])) {
      if (!g) continue;
      const r = Math.max(g.rx, g.ry);
      if (g.x + r < ox || g.x - r > ox + PARCA || g.y + r < oy || g.y - r > oy + PARCA) continue;
      golgeCiz(c, g.x, g.y, g.rx, g.ry, g.h);
    }
    yield;
    let susAdet = 0;
    for (const s of (zemin.suslar || [])) {
      if (!s) continue;
      const b = s.boy;
      if (s.x + b < ox || s.x - b > ox + PARCA || s.y + b < oy || s.y - b > oy + PARCA) continue;
      susCiz(c, s);
      if (++susAdet % 60 === 0) yield;
    }
    yield;
    // ZEM2B: çatal tabelaları süslerin üstünde, taban noktasına oturur
    for (const tb of (zemin.tabelalar || [])) {
      if (!tb) continue;
      if (tb.x + 40 < ox || tb.x - 40 > ox + PARCA || tb.y + 12 < oy || tb.y - 60 > oy + PARCA) continue;
      tabelaCiz(c, tb);
    }
    yield;
    return tuval;
  }

  // ZEM-T: eşzamanlı kurucular ayrı yol katmanları kullanır.
  const _katmanlar = { senkron: null, arka: null, test: null };
  function tazeKatman(w, h) {
    const katman = document.createElement("canvas");
    katman.width = w; katman.height = h;
    return katman;
  }

  function katmanYenidenAl(ad, w, h) {
    let katman = _katmanlar[ad];
    if (!katman || katman.width !== w || katman.height !== h) {
      katman = _katmanlar[ad] = tazeKatman(w, h);
    } else {
      const c = katman.getContext("2d");
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.globalAlpha = 1;
      c.globalCompositeOperation = "source-over";
      c.fillStyle = "#000";
      c.strokeStyle = "#000";
      c.lineWidth = 1;
      c.clearRect(0, 0, w, h);
    }
    return katman;
  }

  const senkronKatman = (w, h) => katmanYenidenAl("senkron", w, h);
  const arkaKatman = (w, h) => katmanYenidenAl("arka", w, h);
  const testKatman = (w, h) => katmanYenidenAl("test", w, h);

  function sonunaKadar(it) {
    let sonuc;
    do { sonuc = it.next(); } while (!sonuc.done);
    return sonuc.value;
  }

  function parcaKur(zemin, cx, cy, s) {
    return sonunaKadar(parcaAdimlari(zemin, cx, cy, s, senkronKatman));
  }

  const zeminKatmaniTest = {
    kopruYakin, // DNT-D-9: sınama
    oyunIci: false,
    kur(cx, cy, s) {
      const zemin = game._zeminKatmani;
      return zemin ? sonunaKadar(parcaAdimlari(zemin, cx, cy, s, tazeKatman)) : null;
    },
    adimliKur(cx, cy, s) {
      const zemin = game._zeminKatmani;
      if (!zemin) return null;
      const it = parcaAdimlari(zemin, cx, cy, s, testKatman);
      let sonuc, adim = 0;
      do { sonuc = it.next(); adim++; } while (!sonuc.done);
      if (sonuc.value) sonuc.value._adim = adim;
      return sonuc.value;
    },
  };

  // İki uç arasına 1-2 tohumlu ara nokta (dikey ±60 px) ekler
  function araliNoktalar(a, b, bolum, ulke, sira) {
    const A = typeof YOLCULUK_AYAR !== "undefined" ? YOLCULUK_AYAR : null;
    const yukari = A && A.worldH ? A.worldH : (typeof game !== "undefined" && game.worldH) || 1000;
    const n = 1 + Math.floor(yolculukRastgele(bolum, ulke, sira, 1) * 2);
    const pts = [{ x: a.x, y: a.y }];
    for (let k = 1; k <= n; k++) {
      const t = k / (n + 1);
      const sap = (yolculukRastgele(bolum, ulke, sira, k + 1) * 2 - 1) * 60;
      const x = a.x + (b.x - a.x) * t;
      const y = a.y + (b.y - a.y) * t + sap;
      pts.push({ x, y: Math.max(60, Math.min(yukari - 60, y)) });
    }
    pts.push({ x: b.x, y: b.y });
    return pts;
  }

  // Bölümün zemin betimini kur: yol polyline'ları (nehir şeritleri ayrı parçalara bölünür)
  // BAS2: eşzamanlı sarmalayıcı; asıl iş aşamalı üreteçtir (parçalı bölüm başlatma adımları kareler arasına dağıtır, sonuç aynı)
  function zeminKatmaniKur() {
    const g = zeminKatmaniKurAdim();
    while (!g.next().done);
  }
  function* zeminKatmaniKurAdim() {
    if (typeof game === "undefined" || !game) return;
    const yollar = [], lekeler = [], patikalar = [];
    game._zeminKatmani = { yollar, lekeler, patikalar };
    zeminKatmaniSil();
    const bolum = game.level || 1;
    const ulke = typeof yolculukUlkeKodu === "function" ? yolculukUlkeKodu() : "-";
    if (typeof yolculukRastgele === "function") {
      for (const leke of lekeleriKur(bolum, ulke)) lekeler.push(leke);
    }
    let acik = false;
    try { acik = typeof yolculukAcik === "function" && yolculukAcik(); } catch (e) { acik = false; }
    if (acik && typeof yolculukBaslangic === "function") {
      const d = game._yolculukDuzen;
      if (d && Array.isArray(d.zones) && d.arena) {
        const A = typeof YOLCULUK_AYAR !== "undefined" ? YOLCULUK_AYAR : { worldH: game.worldH || 1000 };
        // KYB1: yol köprüye eksen boyunca düz girer/çıkar; köprü resminin ucunun biraz içinde biter/başlar
        const KYB_DUZ = 110, KYB_PAY = 24, KYB_CIKIS = 135; // çıkış düz parçası köprü ucundan ~110 öteye uzanır
        const kopruKutu = (g) => typeof yolculukKopruKutu === "function" && typeof yolculukKopruTabloAnahtari === "function"
          ? yolculukKopruKutu(yolculukKopruTabloAnahtari(), (g.x0 + g.x1) / 2, g.cy) : null;
        // KYB2: yol ekseni güverte merkezidir (kutu ve tablodan hesaplanır, resim yüklenmesine bağlı değil).
        // Köprü başında bant güvertenin üst kenarından kutu yüksekliğinin %80'ine (ışıklı kapı / kule tabanı) açılır:
        // eksen güverte merkezinden en çok 9 birim aşağı kayar (uç noktalar bu eksende kalır), genişlik gerisini karşılar.
        const kopruEksen = (g, K) => {
          if (!K) return g.cy;
          const yc = (K.gUst + K.gAlt) / 2;
          return yc + Math.max(-9, Math.min(9, (K.gUst + K.y + 0.8 * K.h) / 2 - yc));
        };
        const kopruKafa = (K, ey) => {
          if (!K) return null;
          const ust = K.gUst, alt = K.y + 0.8 * K.h;
          return { dy: 0, w: Math.max(1, (Math.max(ey - ust, alt - ey) + 4) / 32) };
        };
        let onceki = yolculukBaslangic();
        let oncekiDuz = null; // önceki köprüden çıkan düz parça: [{x,y}, {x,y}]
        let oncekiKafa = null; // önceki köprünün baş genişlemesi
        for (let i = 0; i < d.zones.length; i++) {
          const z = d.zones[i];
          const g = z.gate, K = kopruKutu(g), yc = kopruEksen(g, K);
          const bas = oncekiDuz ? oncekiDuz : [onceki];
          const basSon = bas[bas.length - 1];
          // Köprüye ~KYB_DUZ yakın ya da köprünün altına düşen şablon noktaları atılır (yol geri dönmesin)
          const solSinir = K ? K.x - KYB_DUZ - 8 : g.x0 - 40;
          const sagSinir = oncekiDuz ? basSon.x + 8 : -Infinity;
          const son = K ? [{ x: K.x - KYB_DUZ, y: yc }, ...(g.x0 - 40 > K.x - KYB_DUZ && g.x0 - 40 < K.x + KYB_PAY ? [{ x: g.x0 - 40, y: yc }] : []), { x: K.x + KYB_PAY, y: yc }] : [{ x: g.x0 - 40, y: g.cy }];
          let noktalar;
          if (Array.isArray(z._sablonYol) && z._sablonYol.length) {
            // YER1: şablonun "yol" noktaları ana patikaya yön verir
            noktalar = bas.slice();
            for (const p of z._sablonYol) if (!K || d.egik || (p.x < solSinir && p.x > sagSinir)) noktalar.push({ x: p.x, y: p.y });
            for (const p of son) noktalar.push(p);
          } else {
            noktalar = araliNoktalar(basSon, son[0], bolum, ulke, i * 2 + 1);
            if (oncekiDuz) noktalar = bas.slice(0, -1).concat(noktalar);
            for (const p of son.slice(1)) noktalar.push(p);
          }
          const yol = { noktalar, gen: 64 };
          if (K) { yol.duzSon = KYB_DUZ + KYB_PAY; yol.kafaSon = kopruKafa(K, yc); if (oncekiDuz) { yol.duzBas = KYB_CIKIS; yol.kafaBas = oncekiKafa; } }
          yollar.push(yol);
          // Nehir şeridi atlanır; sonraki parça köprünün sağ ucundan başlar
          if (K) {
            const bx = K.x + K.w - KYB_PAY;
            oncekiDuz = [{ x: bx, y: yc }, ...(g.x1 + 40 > bx && g.x1 + 40 < bx + KYB_CIKIS ? [{ x: g.x1 + 40, y: yc }] : []), { x: bx + KYB_CIKIS, y: yc }];
            oncekiKafa = kopruKafa(K, yc);
          } else { onceki = { x: g.x1 + 40, y: g.cy }; oncekiDuz = null; oncekiKafa = null; }
        }
        {
          const bas = oncekiDuz ? oncekiDuz : [onceki];
          const arenaNokta = araliNoktalar(bas[bas.length - 1], { x: d.arena.x0 - 20, y: yolculukOrtaY() }, bolum, ulke, 999);
          // Arena girişi köprü ucundan önceyse (arena köprüye bitişik) yol eksende düz biter, geri dönmez
          const arenayaDuz = oncekiDuz && !d.egik && bas[bas.length - 1].x >= d.arena.x0 - 60;
          const yol = { noktalar: arenayaDuz ? bas.slice() : oncekiDuz ? bas.slice(0, -1).concat(arenaNokta) : arenaNokta, gen: 64 };
          if (oncekiDuz) { yol.duzBas = KYB_CIKIS; yol.kafaBas = oncekiKafa; }
          yollar.push(yol);
        }
      }
    } else if (typeof yolculukRastgele === "function") {
      klasikDonguKur(yollar, bolum, ulke);
    }
    patikalarEkle(yollar, patikalar);
    yield;
    // ZEM2A: her yol/patika için organik orta çizgi ve genişlik örnekleri (tohumlu)
    let osira = 0;
    for (const yol of yollar) yolOrnekle(yol, bolum, ulke, osira++);
    for (const yol of patikalar) yolOrnekle(yol, bolum, ulke, osira++);
    // ZEM1B: taban süsleri/gölgeler yollar kurulduktan sonra tohumlanır (yol kontrolü hazır)
    suslariKur(game._zeminKatmani, bolum, ulke);
    yield;
    // ZEM2B: yoğun yol kenarı kaosu ve çatal tabelaları
    kenarSuslariKur(game._zeminKatmani, bolum, ulke);
    tabelalariKur(game._zeminKatmani, bolum, ulke);
    yield;
    // SUS1: üst üste binen süsleri ayıkla
    susAyikla(game._zeminKatmani, bolum, ulke);
    // HB4: ana binalara patika (yama bu noktada uygulanmış; yalnız Dünya Turu)
    try { anaBinaPatikalariKur(); } catch (e) { /* patika yalnız görsel */ }
    // MGY1: mağara ağızlarından yola kısa patika
    if (typeof magaraPlanHazirlaAdim === "function") { yield; yield* magaraPlanHazirlaAdim(); }
    try {
      if (typeof magaraPatikalar === "function") for (const noktalar of magaraPatikalar()) {
        const yol = { noktalar, gen: 38, patika: true, mgr: true };
        yolOrnekle(yol, bolum, ulke, 900 + patikalar.length);
        patikalar.push(yol);
      }
    } catch (e) { console.error("mağara patikası", e); }
  }

  // ---------- HB4: ana binalara patika (sembol, 3B obje, ünlü yapı, ev) ----------
  // HB4: eğriyi ~8 px'de bir örnekleyip sınar (cizgiSuda benzeri)
  function hb4EgriSina(p, fn) {
    for (let i = 0; i < p.length - 1; i++) {
      const a = p[i], b = p[i + 1];
      const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 8));
      for (let k = 0; k <= n; k++) {
        const t = k / n;
        if (fn(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t)) return true;
      }
    }
    return false;
  }

  // HB5: yamadaki patikanın köşelerini hafif yumuşatır (köşe kesme; uçlar sabit, kıvrım eklenmez, çizilen hat korunur)
  function hb5Yumusat(P) {
    if (P.length < 3) return P.map((q) => ({ x: q.x, y: q.y }));
    const out = [{ x: P[0].x, y: P[0].y }];
    for (let i = 1; i < P.length - 1; i++) {
      const a = P[i - 1], b = P[i], c = P[i + 1];
      out.push({ x: b.x + (a.x - b.x) * 0.25, y: b.y + (a.y - b.y) * 0.25 });
      out.push({ x: b.x + (c.x - b.x) * 0.25, y: b.y + (c.y - b.y) * 0.25 });
    }
    out.push({ x: P[P.length - 1].x, y: P[P.length - 1].y });
    return out;
  }

  // HB5: yama patikası doğrulaması ([[x,y],...], 2–8 nokta, dünya pikseli). "" = geçerli; yoksa sebep:
  // "gecersiz" (biçim), "disarda" (harita dışı), "boy" (toplam boy 40–900 px değil), "su" (bir parça suya giriyor)
  function patikaDogrula(noktalar) {
    if (typeof game === "undefined" || !game) return "gecersiz";
    if (!Array.isArray(noktalar) || noktalar.length < 2 || noktalar.length > 8) return "gecersiz";
    const W = game.worldW || 0, H = game.worldH || 0;
    let boy = 0;
    for (let i = 0; i < noktalar.length; i++) {
      const p = noktalar[i];
      if (!Array.isArray(p) || !Number.isFinite(p[0]) || !Number.isFinite(p[1])) return "gecersiz";
      if (p[0] < 0 || p[1] < 0 || p[0] > W || p[1] > H) return "disarda";
      if (i) boy += Math.hypot(p[0] - noktalar[i - 1][0], p[1] - noktalar[i - 1][1]);
    }
    if (boy < 40 || boy > 900) return "boy";
    const P = noktalar.map((p) => ({ x: p[0], y: p[1] }));
    if (hb4EgriSina(P, (x, y) => typeof collidesWaters === "function" && collidesWaters(x, y, 0))) return "su";
    return "";
  }

  // HB5: patikayı KENDİ SEÇMEZ; yalnız yamada verilen patikaları (HaritaYama.patikalar()) kurar (yalnız Dünya Turu; yalnız görsel).
  // Geçersiz patika sessizce atlanır; harita başına en çok 24.
  // Yeniden çağrılınca önceki HB4 patikalarını silip baştan kurar. Eklenen patika sayısını döndürür.
  function anaBinaPatikalariKur() {
    if (typeof game === "undefined" || !game) return 0;
    const z = game._zeminKatmani;
    if (!z || !Array.isArray(z.yollar) || !Array.isArray(z.patikalar)) return 0;
    let degisti = false;
    for (let i = z.patikalar.length - 1; i >= 0; i--) {
      if (z.patikalar[i] && z.patikalar[i].hb4) { z.patikalar.splice(i, 1); degisti = true; }
    }
    const bitir = (n) => { if (degisti) zeminKatmaniSil(); return n; }; // HB4: etkilenen parçalar bütçeli kurucuyla yeniden üretilir
    const HY = window.HaritaYama;
    if (!HY || typeof HY.patikalar !== "function") return bitir(0);
    let anahtar = "", L = [];
    try { anahtar = typeof HY.anahtar === "function" ? HY.anahtar() : ""; } catch (e) { anahtar = ""; }
    if (!/^tur-/.test(anahtar)) return bitir(0); // klasik bölümlerde çalışmaz
    try { L = HY.patikalar() || []; } catch (e) { L = []; }
    if (!L.length) return bitir(0);
    const bolum = game.level || 1;
    const ulke = typeof yolculukUlkeKodu === "function" ? yolculukUlkeKodu() : "-";
    const suda = (x, y) => typeof collidesWaters === "function" && collidesWaters(x, y, 0);
    let eklenen = 0;
    for (const p of L) {
      if (eklenen >= 24) break; // HB5: harita başına en çok 24
      const ham = p && p.noktalar;
      if (patikaDogrula(ham)) continue; // HB5: geçersiz patika sessizce atlanır
      const P = ham.map((q) => ({ x: q[0], y: q[1] }));
      let noktalar = hb5Yumusat(P);
      if (hb4EgriSina(noktalar, suda)) noktalar = P; // yumuşatma suya taşırdıysa verilen hat aynen kullanılır
      const yol = { noktalar, gen: 38, patika: true, hb4: true };
      yolOrnekle(yol, bolum, ulke, z.yollar.length + z.patikalar.length);
      if (!Array.isArray(yol.ornekler) || yol.ornekler.length < 2 || hb4EgriSina(yol.ornekler, suda)) {
        yol.ornekler = noktalar.map((q) => ({ x: q.x, y: q.y, w: 1 })); // örnekleme suya taşırdıysa hat düz örneklenir
      }
      z.patikalar.push(yol);
      eklenen++;
      degisti = true;
    }
    return bitir(eklenen);
  }

  let _nesil = 0;
  let _arka = null;
  const _sayac = { senkron: 0, arkaAdim: 0, arkaBiten: 0, iptal: 0, enUzunArkaMs: 0, tekKarede: 0, atilan: 0 };
  let _cagriNo = 0; // ZEM-T: halka kurucusunun çağrı sayacı (tek karede biten parçayı ayırmak için)
  let _sonAdimMs = 0; // ZEM-T: son arka adımının süresi (bütçe tahmini)

  function zeminOyunDisi() {
    if (zeminKatmaniTest.oyunIci === true) return false;
    return !game.running || game.paused || game.levelTransitioning ||
      (game.gec1 && game.gec1.aktif && game.gec1.asama !== "kutlama" && game.gec1.asama !== "portal");
  }

  function zeminKatmaniSil() {
    _nesil++;
    if (_arka) { _arka = null; _sayac.iptal++; }
    if (typeof game !== "undefined" && game) {
      if (game._zeminParcalari && typeof game._zeminParcalari.clear === "function") {
        // GPU1: parça tuvallerinin belleği hemen geri verilir (28 parça × 1024² ≈ 112 MB; çöp toplayıcı beklenirse eski ve
        // yeni bölümün parçaları birlikte yaşar, tuval belleği sınırı aşılır). Liste aşağıda boşaltıldığı için kimse çizmez.
        for (const tv of game._zeminParcalari.values()) if (tv && tv.width) { try { tv.width = 0; tv.height = 0; } catch (e) { /* yoksay */ } }
        game._zeminParcalari.clear();
      } else game._zeminParcalari = new Map();
    }
    _zeminGorunum.liste = null; _zeminGorunum.halkaTam = false;
  }

  // Son çizilen görünümün hazır parçaları: görünüm hücreleri ve önbellek değişmedikçe her karede
  // anahtar kurmak/aramak ve çevre halkasını taramak yerine liste doğrudan çizilir (davranış aynı).
  const _zeminGorunum = { onbellek: null, boyut: -1, x0: NaN, y0: NaN, x1: NaN, y1: NaN, s: 0, liste: null, halkaTam: false };

  // GPU2: parça önbelleği görünüm + 1 parça halkasıyla sınırlıdır. Eskiden dünya boyunca gezildikçe parçalar birikiyordu
  // (7200x1000 dünyada 28 parça × 1024² ≈ 112 MB; ekranda yalnız 2-4'ü görünür) ve çözünürlük kademesi değişince eski ölçeğin
  // parçaları yeni ölçeğinkilerle birlikte yaşıyordu. Toplam tuval belleği tarayıcının hızlandırılmış tuval sınırına dayanınca
  // telefonda kare 70-90 ms'ye çıkıyordu (bölge 3'ten sonra, bellek biriktikçe). Halkanın dışındaki ve eski ölçekteki parçalar
  // bırakılırken belleği hemen geri verilir (boyut 0); geri dönülürse halka kurucusu parçayı bütçeli adımlarla yeniden kurar.
  const PARCA_HALKA = 1;
  // ZYN1: yeni ölçek parçası yazılınca aynı hücrenin öteki ölçek parçalarını bırak
  function eskiOlcekleriBirak(onbellek, cx, cy, s) {
    const on = cx + "|" + cy + "|";
    for (const [k, tv] of onbellek) {
      if (k === on + s || !k.startsWith(on)) continue;
      if (tv && tv.width) { try { tv.width = 0; tv.height = 0; } catch (e) { /* yoksay */ } }
      onbellek.delete(k);
      _sayac.atilan++;
    }
  }
  function parcaBudaMa(onbellek, x0, y0, x1, y1, s) {
    let atilan = 0;
    for (const [k, tv] of onbellek) {
      const p = k.split("|"), cx = +p[0], cy = +p[1];
      if (+p[2] === s && cx >= x0 - PARCA_HALKA && cx <= x1 + PARCA_HALKA && cy >= y0 - PARCA_HALKA && cy <= y1 + PARCA_HALKA) continue;
      if (_arka && _arka.anahtar === k) continue;
      // ZYN1: halka içinde ve geçerli ölçek henüz yoksa eski ölçek yedek kalsın
      if (+p[2] !== s && cx >= x0 - PARCA_HALKA && cx <= x1 + PARCA_HALKA && cy >= y0 - PARCA_HALKA && cy <= y1 + PARCA_HALKA && !onbellek.has(cx + "|" + cy + "|" + s)
        && cx >= 0 && cy >= 0 && cx * PARCA <= (game.worldW || 0) && cy * PARCA <= (game.worldH || 0)) continue; // KMR1: dünya dışı hücre (görüş dünyadan büyük) yedek kalmaz; arka kurucu zaten atlar, görünürse görünür döngü kurar
      if (tv && tv.width) { try { tv.width = 0; tv.height = 0; } catch (e) { /* yoksay */ } }
      onbellek.delete(k);
      atilan++;
    }
    if (atilan) { _zeminGorunum.liste = null; _zeminGorunum.halkaTam = false; _sayac.atilan += atilan; }
    return atilan;
  }
  // Ölçüm için: önbellekteki dolu parça sayısı ve bayt toplamı
  function zeminParcaOzet() {
    const o = typeof game !== "undefined" && game && game._zeminParcalari;
    let adet = 0, bayt = 0;
    if (o && typeof o.values === "function") for (const tv of o.values()) if (tv && tv.width) { adet++; bayt += tv.width * tv.height * 4; }
    return { adet, bayt };
  }

  // TTR1: kesirli kamerada parça kenarı piksel ortasına düşünce arasından alttaki deniz ince mavi çizgi olarak sızıyordu. Kenarlar
  // cihaz pikseline yuvarlanır; komşu iki parça aynı kenarı aynı piksele yuvarladığından arada boşluk ya da biniş kalmaz.
  function parcaBas(ctx, m, tv, x, y) {
    if (!m || m.b || m.c || !(m.a > 0) || !(m.d > 0)) { ctx.drawImage(tv, x, y, PARCA, PARCA); return; }
    const X0 = Math.round(m.a * x + m.e), X1 = Math.round(m.a * (x + PARCA) + m.e), Y0 = Math.round(m.d * y + m.f), Y1 = Math.round(m.d * (y + PARCA) + m.f);
    ctx.drawImage(tv, (X0 - m.e) / m.a, (Y0 - m.f) / m.d, (X1 - X0) / m.a, (Y1 - Y0) / m.d);
  }
  // Görünür parçaları önbellekten çiz; eksikse bu çağrıda en çok birini kur
  function zeminKatmaniCiz(ctx) {
    if (typeof game === "undefined" || !game || !ctx) return;
    const zemin = game._zeminKatmani;
    if (!zemin || !Array.isArray(zemin.yollar) || !zemin.yollar.length) return;
    if (typeof engelOlcegi !== "function") return;
    const s = engelOlcegi() || 1;
    if (!game._zeminParcalari || typeof game._zeminParcalari.get !== "function") game._zeminParcalari = new Map();
    const onbellek = game._zeminParcalari;
    const cam = game.camera || { x: 0, y: 0 };
    const W = game.W || 0, H = game.H || 0;
    const x0 = Math.floor(cam.x / PARCA), x1 = Math.floor((cam.x + W) / PARCA);
    const y0 = Math.floor(cam.y / PARCA), y1 = Math.floor((cam.y + H) / PARCA);
    let kurulan = false;
    // KRE1: görüntü birden uzağa sıçradıysa (mağaradan çıkış, ışınlanma, uçan araçtan iniş) görünür parçaların hepsi aynı karede kurulur;
    // eskiden karede bir parça kurulduğu için zeminde birkaç kare boyunca keskin kenarlı kare yamalar görünüyordu.
    const sicrama = Math.abs(cam.x - (_zeminGorunum.camX === undefined ? -1e9 : _zeminGorunum.camX)) + Math.abs(cam.y - (_zeminGorunum.camY || 0)) > 96; // TTR1: 256 idi; yumuşak kamera ışınlanmada karede 256 altı kayınca deniz rengi görünüyordu (yürüyüş karede ~10 px)
    _zeminGorunum.camX = cam.x; _zeminGorunum.camY = cam.y;
    { const V = _zeminGorunum; if (V.s !== s || V.x0 !== x0 || V.x1 !== x1 || V.y0 !== y0 || V.y1 !== y1) parcaBudaMa(onbellek, x0, y0, x1, y1, s); } // yalnız görünüm hücresi ya da ölçek değişince
    const mt = typeof ctx.getTransform === "function" ? ctx.getTransform() : null; // TTR1
    const eskiDuz = ctx.imageSmoothingEnabled;
    ctx.imageSmoothingEnabled = false; // parçalar dünya ölçeğinde 1:1; yumuşatma taraması pahalı
    const G = _zeminGorunum;
    const ayni = G.onbellek === onbellek && G.boyut === onbellek.size && G.s === s &&
      G.x0 === x0 && G.y0 === y0 && G.x1 === x1 && G.y1 === y1 && G.liste;
    if (ayni) {
      // Görünüm değişmedi: hazır listedeki parçaları doğrudan çiz
      for (const q of G.liste) parcaBas(ctx, mt, q.canvas, q.x, q.y);
      if (G.halkaTam) { ctx.imageSmoothingEnabled = eskiDuz; return; }
    } else {
      for (let cy = y0; cy <= y1; cy++) {
        for (let cx = x0; cx <= x1; cx++) {
          const anahtar = cx + "|" + cy + "|" + s;
          const varOlan = onbellek.get(anahtar);
          if (varOlan !== undefined) {
            if (varOlan) parcaBas(ctx, mt, varOlan, cx * PARCA, cy * PARCA);
            continue;
          }
          // ZYN1: geçerli ölçek yoksa başka ölçekteki dolu parçayı yedek çiz, eşzamanlı kurma
          {
            const on = cx + "|" + cy + "|";
            let yedek = null;
            for (const [k, tv] of onbellek) if (k !== anahtar && k.startsWith(on) && tv && tv.width) { yedek = tv; break; }
            if (yedek) {
              parcaBas(ctx, mt, yedek, cx * PARCA, cy * PARCA);
              G.liste = null; G.halkaTam = false;
              continue;
            }
          }
          if (!kurulan || sicrama) {
            // Kurulan parça aynı karede çizilir (eskiden bir sonraki kareye kalıyordu: kamera kayınca dikdörtgen boşluk)
            let yeni;
            if (_arka && _arka.anahtar === anahtar && _arka.nesil === _nesil && _arka.s === s) {
              yeni = sonunaKadar(_arka.it) || 0;
              _arka = null;
            } else {
              yeni = parcaKur(zemin, cx, cy, s) || 0;
            }
            _sayac.senkron++;
            onbellek.set(anahtar, yeni);
            eskiOlcekleriBirak(onbellek, cx, cy, s); // ZYN1
            if (yeni) parcaBas(ctx, mt, yeni, cx * PARCA, cy * PARCA);
            kurulan = true;
          } else if (window.UlkeHarita && window.UlkeHarita.kabaCiz) { // TTR1: sırası gelmeyen parçanın yerine deniz değil düz kara rengi
            window.UlkeHarita.kabaCiz(ctx, cx * PARCA, cy * PARCA, PARCA); _sayac.kaba = (_sayac.kaba || 0) + 1;
          }
        }
      }
    }
    // ZEM-T: görünüm çevresini kare bütçesiyle hazırla.
    let halkaKurdu = false;
    if (!kurulan) {
      if (_arka && (_arka.nesil !== _nesil || _arka.s !== s || onbellek.has(_arka.anahtar))) {
        _arka = null;
        _sayac.iptal++;
      }
      const oyunDisi = zeminOyunDisi();
      const butce = oyunDisi ? 12 : 3;
      const cagri = ++_cagriNo;
      const t0 = performance.now();
      let gecen = 0;
      do {
        if (!_arka) {
          dis: for (let cy = y0 - 1; cy <= y1 + 1; cy++) {
            for (let cx = x0 - 1; cx <= x1 + 1; cx++) {
              if (cx < 0 || cy < 0 || cx * PARCA > (game.worldW || 0) || cy * PARCA > (game.worldH || 0)) continue;
              const anahtar = cx + "|" + cy + "|" + s;
              if (onbellek.has(anahtar)) continue;
              _arka = { anahtar, cx, cy, s, nesil: _nesil, it: parcaAdimlari(zemin, cx, cy, s, arkaKatman), adim: 0, cagri };
              break dis;
            }
          }
        }
        if (!_arka) break;
        const a0 = performance.now();
        const sonuc = _arka.it.next();
        _sonAdimMs = performance.now() - a0;
        _sayac.arkaAdim++;
        _arka.adim++;
        halkaKurdu = true;
        if (sonuc.done) {
          onbellek.set(_arka.anahtar, sonuc.value || 0);
          eskiOlcekleriBirak(onbellek, _arka.cx, _arka.cy, _arka.s); // ZYN1
          _sayac.arkaBiten++;
          if (!oyunDisi && _arka.cagri === cagri) _sayac.tekKarede++; // ZEM-T: oyun içinde tek karede baştan sona kurulan
          _arka = null;
        }
        gecen = performance.now() - t0;
        // ZEM-T: oyun içinde sıradaki adım (son adım kadar sürer sayılır) bütçeyi aşacaksa sonraki kareye kalır
      } while (gecen < butce && (oyunDisi || gecen + _sonAdimMs <= butce));
      if (!oyunDisi && halkaKurdu) {
        _sayac.enUzunArkaMs = Math.max(_sayac.enUzunArkaMs, performance.now() - t0);
      }
      halkaKurdu = halkaKurdu || !!_arka;
    }
    // Görünüm listesini tazele (tüm görünür parçalar hazırsa) ve halka tamam bayrağını güncelle
    if (!kurulan) {
      const liste = [];
      let eksik = false;
      for (let cy = y0; cy <= y1 && !eksik; cy++) for (let cx = x0; cx <= x1; cx++) {
        const cv = onbellek.get(cx + "|" + cy + "|" + s);
        if (cv === undefined) { eksik = true; break; }
        if (cv) liste.push({ canvas: cv, x: cx * PARCA, y: cy * PARCA });
      }
      G.liste = eksik ? null : liste;
      G.halkaTam = !halkaKurdu;
    } else {
      G.liste = null; G.halkaTam = false;
    }
    G.onbellek = onbellek; G.boyut = onbellek.size; G.s = s;
    G.x0 = x0; G.y0 = y0; G.x1 = x1; G.y1 = y1;
    ctx.imageSmoothingEnabled = eskiDuz;
  }

  // TAK2: yükleme sırasında görünür parçalardan eksik olan BİRİNİ kurar, hiçbir şey çizmez (bölüm başının ilk oyun
  // karelerinde art arda parça kurulmasın). Kurduysa true, görünür parça eksik değilse false.
  function zeminGorunurKur() {
    if (typeof game === "undefined" || !game) return false;
    const zemin = game._zeminKatmani;
    if (!zemin || !Array.isArray(zemin.yollar) || !zemin.yollar.length || typeof engelOlcegi !== "function") return false;
    const s = engelOlcegi() || 1;
    if (!game._zeminParcalari || typeof game._zeminParcalari.get !== "function") game._zeminParcalari = new Map();
    const onbellek = game._zeminParcalari;
    const cam = game.camera || { x: 0, y: 0 };
    const W = game.W || 0, H = game.H || 0;
    const x0 = Math.floor(cam.x / PARCA), x1 = Math.floor((cam.x + W) / PARCA);
    const y0 = Math.floor(cam.y / PARCA), y1 = Math.floor((cam.y + H) / PARCA);
    for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) {
      const anahtar = cx + "|" + cy + "|" + s;
      if (onbellek.has(anahtar)) continue;
      onbellek.set(anahtar, parcaKur(zemin, cx, cy, s) || 0);
      _sayac.senkron++;
      return true;
    }
    return false;
  }

  function zeminKatmaniYolMu(x, y) {
    if (typeof game === "undefined" || !game || !game._zeminKatmani) return false;
    const z = game._zeminKatmani;
    // BAS2: dizi birleştirmeden iki listeyi sırayla gez; doğru parçası kutusunun (yarıçap kadar genişletilmiş) dışındaki
    // noktada uzaklık kesin olarak yarıçaptan büyüktür, hypot hiç hesaplanmaz (sonuç aynı; 1e-6 pay yuvarlama içindir)
    const listeler = [z.yollar || [], z.patikalar || []];
    if (!Array.isArray(listeler[0]) || !Array.isArray(listeler[1])) return false;
    for (let li = 0; li < 2; li++) {
      const yollar = listeler[li];
      for (let yi = 0; yi < yollar.length; yi++) {
        const yol = yollar[yi];
        const p = (Array.isArray(yol.ornekler) && yol.ornekler.length > 1) ? yol.ornekler : (yol && yol.noktalar);
        if (!Array.isArray(p) || p.length < 2) continue;
        const yari = (yol.gen || 64) / 2;
        for (let i = 0; i < p.length - 1; i++) {
          const a = p[i], b = p[i + 1];
          const w = ((a.w || 1) + (b.w || 1)) / 2, lim = yari * w + 1e-6;
          if (x < (a.x < b.x ? a.x : b.x) - lim || x > (a.x > b.x ? a.x : b.x) + lim
            || y < (a.y < b.y ? a.y : b.y) - lim || y > (a.y > b.y ? a.y : b.y) + lim) continue;
          if (noktaCizgiUzaklik(x, y, a.x, a.y, b.x, b.y) <= yari * w) return true;
        }
      }
    }
    return false;
  }

  // ---------- ZEM3B: oyuncu çevresi ışık halkası (ekran uzayı, önceden bir kez çizilir) ----------
  let _isikTuv = null, _isikBoyut = "", _isikAlfa = 0, _isikSon = 0;

  // Ekran boyutu için iki katı büyüklükte halka tuvali (boyut değişince yeniden kurulur)
  function isikHalkasiTuvall(W, H) {
    const anahtar = W + "x" + H;
    if (_isikTuv && _isikBoyut === anahtar) return _isikTuv;
    try {
      const tv = document.createElement("canvas");
      tv.width = Math.max(2, W * 2); tv.height = Math.max(2, H * 2);
      const c = tv.getContext("2d");
      if (!c) return null;
      const r0 = 0.42 * Math.min(W, H);
      const r1 = Math.hypot(W, H) / 2;
      const g = c.createRadialGradient(W, H, r0, W, H, Math.max(r0 + 1, r1));
      g.addColorStop(0, "rgba(255,200,120,0.04)"); // içte çok hafif sıcak ton
      g.addColorStop(0.45, "rgba(10,8,20,0.12)");
      g.addColorStop(1, "rgba(10,8,20,0.34)"); // ekran köşelerinde koyulaşır
      c.fillStyle = g;
      c.fillRect(0, 0, tv.width, tv.height);
      _isikTuv = tv; _isikBoyut = anahtar;
      return tv;
    } catch (e) { return null; }
  }

  // Işık halkasını oyuncunun ekran konumuna çiz; menüde/ölüyken/uçuşta 300 ms'de söner
  function isikHalkasiCiz(ctx, ekranX, ekranY) {
    if (!ctx || typeof game === "undefined" || !game) return false;
    const g = game;
    const aktif = !!(ISIK_HALKASI && g.running && !g.paused && !g.menude && !g._turGeciste && g.player && !g.player.dead);
    const simdi = performance.now();
    const dt = _isikSon ? Math.min(120, Math.max(0, simdi - _isikSon)) : 16;
    _isikSon = simdi;
    const hedef = aktif ? 1 : 0;
    if (_isikAlfa < hedef) _isikAlfa = Math.min(hedef, _isikAlfa + dt / 300);
    else if (_isikAlfa > hedef) _isikAlfa = Math.max(hedef, _isikAlfa - dt / 300);
    if (_isikAlfa <= 0.002) return false;
    const W = g.W || (ctx.canvas && ctx.canvas.width) || 0;
    const H = g.H || (ctx.canvas && ctx.canvas.height) || 0;
    if (!(W > 0 && H > 0) || !g.player) return false;
    const tv = isikHalkasiTuvall(W, H);
    if (!tv) return false;
    const px = Number.isFinite(ekranX) ? ekranX : (g.player.x - ((g.camera && g.camera.x) || 0));
    const py = Number.isFinite(ekranY) ? ekranY : (g.player.y - ((g.camera && g.camera.y) || 0));
    if (isikHizliCiz(ctx, tv, px, py, W, H)) return true;
    ctx.save();
    ctx.globalAlpha = _isikAlfa;
    ctx.drawImage(tv, px - W, py - H);
    ctx.restore();
    return true;
  }

  // AKC1: avcı ekranda aynı yerde durdukça (kamera onu ortada tutar) halka, aygıt çözünürlüğünde ekran boyu tek resimden
  // ölçeksiz basılır. Avcı ekranda kayıyorsa, halka sönüyorsa ya da dönüşüm eğikse eski yol kullanılır.
  let _isikH = null, _isikDur = 0, _isikPx = NaN, _isikPy = NaN;
  function isikHizliCiz(ctx, tv, px, py, W, H) {
    if (_isikAlfa < 1 || typeof ctx.getTransform !== "function") { _isikDur = 0; return false; }
    const m = ctx.getTransform();
    if (m.b !== 0 || m.c !== 0 || m.a !== m.d || !(m.a > 0)) { _isikDur = 0; return false; }
    const dx = Math.round(m.a * px + m.e), dy = Math.round(m.d * py + m.f); // avcının aygıt pikseli
    if (dx !== _isikPx || dy !== _isikPy) { _isikPx = dx; _isikPy = dy; _isikDur = 0; return false; }
    const cw = ctx.canvas.width, ch = ctx.canvas.height;
    if (!_isikH || _isikH.cw !== cw || _isikH.ch !== ch || _isikH.dx !== dx || _isikH.dy !== dy || _isikH.tv !== tv || _isikH.a !== m.a) {
      if (++_isikDur < 12) return false; // yeri oturmadan resim pişirilmez
      try {
        const c = (_isikH && _isikH.c) || document.createElement("canvas");
        if (c.width !== cw || c.height !== ch) { c.width = cw; c.height = ch; }
        const g = c.getContext("2d"); if (!g) return false;
        g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cw, ch);
        g.setTransform(m.a, 0, 0, m.d, m.e, m.f); g.drawImage(tv, px - W, py - H);
        _isikH = { c, cw, ch, dx, dy, tv, a: m.a };
      } catch (e) { _isikH = null; return false; }
    }
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(_isikH.c, 0, 0); ctx.restore();
    return true;
  }

  try {
    Object.defineProperty(window, "ISIK_HALKASI", {
      configurable: true,
      get() { return ISIK_HALKASI; },
      set(v) { ISIK_HALKASI = !!v; },
    });
  } catch (e) { /* tarayıcı yok */ }

  window.addEventListener("gorsel-yuklendi", (e) => { if (window.gorselOlayiBaskaUlke && window.gorselOlayiBaskaUlke(e)) return; zeminKatmaniSil(); }); // TAK1: başka ülkenin resmi önbelleği silmez

  Object.assign(window, {
    zeminKatmaniKur, zeminKatmaniKurAdim, zeminKatmaniCiz, zeminKatmaniSil, zeminKatmaniYolMu, zeminGorunurKur,
    zeminKatmaniSayac: () => ({ ..._sayac, arkaSuruyor: !!_arka }),
    zeminParcaOzet,
    anaBinaPatikalariKur, patikaDogrula, // HB4, HB5
    zeminKatmaniTest,
    isikHalkasiCiz, zeminGolgeCiz: golgeCiz, basamakNoktalari,
    isikHalkasiDurum: () => ({ alfa: _isikAlfa, acik: ISIK_HALKASI }),
  });
})();
