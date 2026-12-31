/* ============================================================
   HAYALET AVCILARI — ENGELLER (3.13.0)
   Su, duvar, obje, diken ve lavın BİÇİMİ: engelin dikdörtgeninin içinde kalan daire (d), elips (e) ve yuvarlak köşeli
   kutu (k) parçalarının birleşimi. Çarpışma biçimi izler (collidesWalls/Waters/Spikes/Lavas → engelCarpisir).
   Harita üretimi (buildWalls/buildWaters/buildHazards: yer, boyut, çakışma) değişmez; biçim her build işlevinin
   sonunda engelBicimleriniKur() ile eklenir. Bütün süs ve biçimler tohumlu rastgele: her cihazda aynı.
   Çizim: her engel kendi tuvaline bir kez çizilir (engelResmi, ölçek engelOlcegi), render her karede engelleriCiz ile
   önbelleği basar ve üstüne canlı katmanı (dalga, lav, alev, ENGEL_CANLI) çizer. Tema ressamları engel-temalari.js'te.
   Tasarım: docs/superpowers/specs/2026-10-23-hayalet-engeller-design.md
   game.js'ten önce yüklenir; game.js'in değişkenlerine (game) yalnız çağrı anında erişir.
   ============================================================ */
(function () {
  // ---------- rastgele, tohum, renk ----------
  function engelRastgele(tohum) {
    let s = (tohum >>> 0) || 0x9e3779b9;
    return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  }
  // FNV-1a (32 bit): bölüm, tür, sıra ve dikdörtgenden
  function engelTohumu(level, tur, sira, kutu) {
    const s = `${level}:${tur}:${sira}:${Math.round(kutu.x)}:${Math.round(kutu.y)}:${Math.round(kutu.w)}:${Math.round(kutu.h)}`;
    let h = 0x811c9dc5;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    return h >>> 0;
  }
  // LAV2: "bazen düzenli" seçimi: nesne tohumundan (karma, rastgele üretici tüketmez) deterministik; yaklaşık oran kadarı düzenli kalır
  function duzenliMi(tohum, oran = 0.3) {
    let h = ((tohum >>> 0) ^ 0x2545f491) >>> 0;
    h = Math.imul(h ^ (h >>> 16), 0x45d9f3b) >>> 0; h = Math.imul(h ^ (h >>> 16), 0x45d9f3b) >>> 0; h = (h ^ (h >>> 16)) >>> 0;
    return h / 4294967296 < oran;
  }
  function karistir(a, b, k) {
    const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
    const c = (sh) => Math.round(((pa >> sh) & 255) * (1 - k) + ((pb >> sh) & 255) * k);
    return "#" + ((1 << 24) | (c(16) << 16) | (c(8) << 8) | c(0)).toString(16).slice(1);
  }
  const acik = (c, k) => karistir(c, "#ffffff", k);
  const koyu = (c, k) => karistir(c, "#000000", k);
  const sinirla = (v, a, b) => Math.max(a, Math.min(b, v));


  // ---------- LAV3a: tohumlu, düşük frekanslı gürültülü kenar ----------
  // Gürültülü parçada (q.g = { A, p1, p2, p3, s }) kenar, parça merkezinden bakılan açıya (θ) göre en çok A px içe ya da dışa
  // kayar: A · (0,5 sin(2θ+p1) + 0,3 sin(3θ+p2) + 0,2 sin(4θ+p3)), yani |kayma| ≤ A ve eğim ≈ 2,7·A/yarıçap. Görünen çokgen
  // (gurultuNoktalari) ile çarpışma uzaklığı (parcaUzaklik) AYNI seviye eğrisidir: görünmez duvar ya da içine girilen kenar yok.
  // Çokgen parça başına ve b başına bir kez kurulur (WeakMap önbellek): karede yeni yol kurulmaz.
  const TAM = Math.PI * 2;
  function gurultu(g, th) { return g.A * (0.5 * Math.sin(2 * th + g.p1) + 0.3 * Math.sin(3 * th + g.p2) + 0.2 * Math.sin(4 * th + g.p3)); }
  // Karma (rastgele üretici tüketmez): (tohum, i) → [0,1)
  function karma01(a, i) {
    let h = Math.imul((a | 0) ^ 0x2545f491, 0x9e3779b1) ^ Math.imul((i | 0) + 0x7f4a7c15, 0x85ebca6b);
    h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; h = Math.imul(h, 0x297a2d39); h ^= h >>> 15;
    return (h >>> 0) / 4294967296;
  }
  const _gYol = new WeakMap();
  let _gYolSay = 0;
  function gurultuNoktalari(q, b) {
    let m = _gYol.get(q);
    if (!m) _gYol.set(q, m = new Map());
    let p = m.get(b);
    if (p) return p;
    _gYolSay++;
    const cx = q.t === "k" ? q.x + q.w / 2 : q.x, cy = q.t === "k" ? q.y + q.h / 2 : q.y, g = q.g;
    const R = q.t === "d" ? q.r : q.t === "e" ? Math.max(q.rx, q.ry) : Math.hypot(q.w, q.h) / 2;
    const n = Math.max(28, Math.min(180, Math.round(TAM * (R + Math.abs(b)) / 3)));
    p = [];
    for (let i = 0; i < n; i++) {
      const th = (i / n) * TAM, ux = Math.cos(th), uy = Math.sin(th), hedef = gurultu(g, th) + b;
      let lo = 0, hi = R + Math.abs(b) + g.A + 2;
      for (let k = 0; k < 18; k++) { const mid = (lo + hi) / 2; if (temelUzaklik(q, cx + ux * mid, cy + uy * mid) < hedef) lo = mid; else hi = mid; }
      const rho = (lo + hi) / 2;
      p.push({ x: cx + ux * rho, y: cy + uy * rho });
    }
    for (let i = 0; i < n; i++) { // dış normal (ekranda saat yönündeki çokgen için sağ yan)
      const a = p[(i + n - 1) % n], c = p[(i + 1) % n], tx = c.x - a.x, ty = c.y - a.y, L = Math.hypot(tx, ty) || 1;
      p[i].nx = ty / L; p[i].ny = -tx / L;
    }
    m.set(b, p);
    return p;
  }
  // Kapalı çokgeni yay uzunluğuna göre aralik aralıkla yeniden örnekler (normal ara değerlenir). tohum verilirse aralık her
  // adımda ±%25 sapar (kayalık, kamış, kıyı taşı dizilimi düzgün saat gibi olmaz).
  function yayOrnekle(p, aralik, tohum) {
    const n = p.length, out = [], jit = (k) => (tohum ? aralik * (0.75 + 0.5 * karma01(tohum, k)) : aralik);
    let sonraki = tohum ? aralik * karma01(tohum, 9999) : 0, yol = 0, k = 1;
    for (let i = 0; i < n; i++) {
      const a = p[i], c = p[(i + 1) % n], L = Math.hypot(c.x - a.x, c.y - a.y);
      while (L > 1e-9 && sonraki <= yol + L) {
        const t = (sonraki - yol) / L, nx = a.nx + (c.nx - a.nx) * t, ny = a.ny + (c.ny - a.ny) * t, nl = Math.hypot(nx, ny) || 1;
        out.push({ x: a.x + (c.x - a.x) * t, y: a.y + (c.y - a.y) * t, nx: nx / nl, ny: ny / nl });
        sonraki += jit(k++);
      }
      yol += L;
    }
    return out;
  }
  // Parçanın kutu kenarlarına payı (parça kutunun içinde kalır; gürültü dışarı taşarsa çarpışma ön elemesi (dikdörtgen) kaçırırdı)
  function parcaPayi(q, w, h) {
    if (q.t === "d") return Math.min(q.x - q.r, w - q.x - q.r, q.y - q.r, h - q.y - q.r);
    if (q.t === "e") return Math.min(q.x - q.rx, w - q.x - q.rx, q.y - q.ry, h - q.y - q.ry);
    return Math.min(q.x, w - q.x - q.w, q.y, h - q.y - q.h);
  }
  // Gürültü genliği: küçük nesnelerde (kısa kenar < 100) ≤ boyutun %8'i, büyüklerde ≤ %12'si; ayrıca parçanın yarı boyunun ≤ %18'i
  // (eğim sınırı) ve kutu payı (nesne dikdörtgeninin dışına taşmaz). genislet: çarpışma biçiminin parçaya eklediği büyütme.
  const GURULTU_KUCUK = 0.08, GURULTU_BUYUK = 0.12;
  function gurultuOrani(w, h) { return Math.min(w, h) < 100 ? GURULTU_KUCUK : GURULTU_BUYUK; }
  function gurultuUygula(P, w, h, tohum, genislet = 0) {
    const ust = Math.min(w, h) * gurultuOrani(w, h), r = engelRastgele((tohum ^ 0x3a8f05c5) >>> 0);
    P.forEach((q, i) => {
      const yari = q.t === "d" ? q.r : q.t === "e" ? Math.min(q.rx, q.ry) : Math.min(q.w, q.h) / 2;
      const A = Math.min(ust * (0.6 + 0.4 * r()), yari * 0.18, parcaPayi(q, w, h) - genislet - 0.3);
      const f1 = r() * TAM, f2 = r() * TAM, f3 = r() * TAM;
      if (A >= 0.5) q.g = { A, p1: f1, p2: f2, p3: f3, s: ((tohum >>> 0) ^ Math.imul(i + 1, 0x9e3779b1)) | 0 };
    });
    return P;
  }
  // Biçimin sınır kutusu (gürültü genliği dahil); önbellekli
  function bicimSiniri(B) {
    if (B._bb) return B._bb;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const q of B) {
      const a = q.g ? q.g.A : 0;
      if (q.t === "d") { x0 = Math.min(x0, q.x - q.r - a); x1 = Math.max(x1, q.x + q.r + a); y0 = Math.min(y0, q.y - q.r - a); y1 = Math.max(y1, q.y + q.r + a); }
      else if (q.t === "e") { x0 = Math.min(x0, q.x - q.rx - a); x1 = Math.max(x1, q.x + q.rx + a); y0 = Math.min(y0, q.y - q.ry - a); y1 = Math.max(y1, q.y + q.ry + a); }
      else { x0 = Math.min(x0, q.x - a); x1 = Math.max(x1, q.x + q.w + a); y0 = Math.min(y0, q.y - a); y1 = Math.max(y1, q.y + q.h + a); }
    }
    return (B._bb = { x0, y0, x1, y1 });
  }
  // Jitterli ızgara: biçimin içinde (kenardan en az "pay" içeride) yaklaşık "adim" aralıklı noktalar. sapma > 0 ve biçim
  // düzenli seçilmediyse (B.duzenli): satırlar hafif kıvrılır, her nokta ± sapma·adim kayar, kenara doğru seyrelir (seyrek),
  // satır başı tohumlu kayar. Rastgele sayılar her hücre için çekilir (süzgeçten bağımsız): sonuç her cihazda aynı.
  // secenek: { x0, y0, x1, y1 (varsayılan: biçim kutusu), pay, satirAdim, kaydir (tek satırlar), ilkY, kivrim, seyrek, uygun(x, y) }
  // Dönüş: [{ x, y, j (satır), i (sütun), ic (0 kenarda … 1 içeride) }], y'ye göre sıralı.
  function izgaraNoktalari(B, adim, sapma, tohum, secenek = {}) {
    const bb = bicimSiniri(B), o = secenek;
    const x0 = o.x0 !== undefined ? o.x0 : bb.x0, x1 = o.x1 !== undefined ? o.x1 : bb.x1, y0 = o.y0 !== undefined ? o.y0 : bb.y0, y1 = o.y1 !== undefined ? o.y1 : bb.y1;
    const pay = o.pay || 0, sy = o.satirAdim || adim, kaydir = o.kaydir || 0, duz = !(sapma > 0) || !!B.duzenli;
    const kiv = duz ? 0 : (o.kivrim !== undefined ? o.kivrim : adim * 0.4), seyrek = duz ? 0 : (o.seyrek !== undefined ? o.seyrek : 0.55);
    const r = engelRastgele((tohum ^ 0x6d2b79f5) >>> 0), out = [];
    for (let y = o.ilkY !== undefined ? o.ilkY : y0, j = 0; y <= y1; y += sy, j++) {
      const faz = r() * TAM, ofs = (r() - 0.5) * adim * 0.5, dalga = 0.025 + r() * 0.03;
      for (let x = x0 + (j % 2) * kaydir + (duz ? 0 : ofs), i = 0; x <= x1; x += adim, i++) {
        const jx = (r() * 2 - 1) * sapma * adim, jy = (r() * 2 - 1) * sapma * adim * 0.8, kes = r();
        const px = duz ? x : x + jx, py = duz ? y : y + Math.sin(x * dalga + faz) * kiv + jy;
        const d = engelUzaklik(B, px, py);
        if (d > -pay) continue;
        const ic = sinirla((-d - pay) / (adim * 1.1), 0, 1);
        if (kes < seyrek * (1 - ic)) continue; // kenara doğru seyrelir
        if (o.uygun && !o.uygun(px, py)) continue;
        out.push({ x: px, y: py, j, i, ic });
      }
    }
    return out.sort((a, c) => a.y - c.y);
  }

  // ---------- şekil yolları ----------
  function elips(ctx, x, y, rx, ry, renk) { ctx.fillStyle = renk; ctx.beginPath(); ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, Math.PI * 2); ctx.fill(); }
  // yuvarlak köşeli kutu alt yolu (beginPath yok: birleşim yoluna eklenir; saat yönünde → nonzero ile birleşim)
  function kutuYolu(ctx, x, y, w, h, rr) {
    rr = Math.max(0, Math.min(rr, w / 2, h / 2));
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr); ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr); ctx.arcTo(x, y, x + w, y, rr); ctx.closePath();
  }
  function yuvarlak(ctx, x, y, w, h, rr) { ctx.beginPath(); kutuYolu(ctx, x, y, w, h, rr); }
  function parcaYolu(ctx, q, ox, oy, b) {
    if (q.g) { // LAV3a: gürültülü kenar: tohumlu çokgen (gurultuNoktalari önbellekli; karede yeni yol kurulmaz)
      const p = gurultuNoktalari(q, b);
      ctx.moveTo(ox + p[0].x, oy + p[0].y);
      for (let i = 1; i < p.length; i++) ctx.lineTo(ox + p[i].x, oy + p[i].y);
      ctx.closePath();
    } else if (q.t === "d") { ctx.moveTo(ox + q.x + q.r + b, oy + q.y); ctx.arc(ox + q.x, oy + q.y, Math.max(0.1, q.r + b), 0, Math.PI * 2); }
    else if (q.t === "e") { ctx.moveTo(ox + q.x + q.rx + b, oy + q.y); ctx.ellipse(ox + q.x, oy + q.y, Math.max(0.1, q.rx + b), Math.max(0.1, q.ry + b), 0, 0, Math.PI * 2); }
    else kutuYolu(ctx, ox + q.x - b, oy + q.y - b, q.w + 2 * b, q.h + 2 * b, q.rr + b);
  }
  function yol(ctx, P, ox = 0, oy = 0, b = 0) { ctx.beginPath(); for (const q of P) parcaYolu(ctx, q, ox, oy, b); }
  function doldur(ctx, P, renk, ox = 0, oy = 0, b = 0) { yol(ctx, P, ox, oy, b); ctx.fillStyle = renk; ctx.fill(); }
  function cizgi(ctx, P, renk, kal, ox = 0, oy = 0) { yol(ctx, P, ox, oy, 0); ctx.strokeStyle = renk; ctx.lineWidth = kal; ctx.lineJoin = "round"; ctx.stroke(); }
  function kirp(ctx, P, fn, ox = 0, oy = 0, b = 0) { ctx.save(); yol(ctx, P, ox, oy, b); ctx.clip(); fn(); ctx.restore(); }

  // ---------- uzaklık, hat, iç noktalar ----------
  // işaretli uzaklık (içeride eksi). Elips yaklaşık: (k − 1) / |∇k| (eksenlerde tam, dışarıda birkaç px içinde);
  // eski (k − 1) × min(rx, ry) uzun eksende uzaklığı yarıya indirip ~21 px görünmez duvar yapıyordu
  function temelUzaklik(q, x, y) {
    if (q.t === "d") return Math.hypot(x - q.x, y - q.y) - q.r;
    if (q.t === "e") {
      const px = (x - q.x) / q.rx, py = (y - q.y) / q.ry, k0 = Math.hypot(px, py), k1 = Math.hypot(px / q.rx, py / q.ry);
      return k1 > 1e-9 ? (k0 * (k0 - 1)) / k1 : -Math.min(q.rx, q.ry);
    }
    const cx = q.x + q.w / 2, cy = q.y + q.h / 2, qx = Math.abs(x - cx) - (q.w / 2 - q.rr), qy = Math.abs(y - cy) - (q.h / 2 - q.rr);
    return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - q.rr;
  }
  // LAV3a: gürültülü parçada kenar, parça merkezinden bakılan açıya göre içe/dışa kayar (görünen çokgenle aynı seviye eğrisi)
  function parcaUzaklik(q, x, y) {
    const d = temelUzaklik(q, x, y);
    if (!q.g) return d;
    const c = q.t === "k" ? q.x + q.w / 2 : q.x, e = q.t === "k" ? q.y + q.h / 2 : q.y;
    return d - gurultu(q.g, Math.atan2(y - e, x - c));
  }
  // EGK1: eğik geçit nehri (P.dilim = dilim yüksekliği; yukarıdan aşağı bitişik dilimler). Yalnız y'ye yakın dilimlere bakılır; sonuç
  // sinir'den küçükse tam uzaklıktır, değilse sinir'e eşit ya da büyük bir değerdir (kutu bütün haritayı kapladığı için tam tarama ağırdı)
  function dilimUzaklik(P, x, y, sinir) {
    const n = P.length, D = P.dilim; let m = Infinity; if (!n) return m;
    let i = Math.max(0, Math.min(n - 1, Math.floor((y - P[0].y) / D)));
    while (i > 0 && P[i].y > y) i--; // dünya dışında kalan dilimler atlanmış olabilir: sıra y'den doğrudan çıkmaz
    while (i + 1 < n && P[i + 1].y <= y) i++;
    for (let k = 0; k < n; k++) {
      if ((k - 1) * D >= Math.min(m, sinir)) break;
      if (i - k >= 0) m = Math.min(m, parcaUzaklik(P[i - k], x, y));
      if (k && i + k < n) m = Math.min(m, parcaUzaklik(P[i + k], x, y));
    }
    return m;
  }
  function engelUzaklik(P, x, y, sinir = Infinity) { if (P.uzaklik) return P.uzaklik(x, y); /* KYH1: mağara kaya hattı */ if (P.dilim) return dilimUzaklik(P, x, y, sinir); let m = Infinity; for (const q of P) m = Math.min(m, parcaUzaklik(q, x, y)); return m; }
  // Birleşimin dış hattı boyunca noktalar (her parçanın b kadar büyütülmüş çevresinden, başka parçanın içinde
  // kalmayanlar); y'ye göre sıralı. (Taslaktaki denetim noktayı yarı yola çekip b ile karşılaştırdığı için b ≥ 2'de hiç
  // nokta dönmüyordu: kamış, lav kıyısı taşları ve palmiye çizilmiyordu.)
  function kenarNoktalari(P, aralik, b = 0) {
    const out = [];
    for (const q of P) {
      const ekle = (x, y, nx, ny) => { if (engelUzaklik(P, x, y) > b - 0.8) out.push({ x, y, nx, ny }); };
      if (q.g) { // LAV3a: gürültülü kenar boyunca, aralık ±%25 sapmalı
        for (const k of yayOrnekle(gurultuNoktalari(q, b), aralik, q.g.s)) ekle(k.x, k.y, k.nx, k.ny);
      } else if (q.t === "d" || q.t === "e") {
        const rx = (q.t === "d" ? q.r : q.rx) + b, ry = (q.t === "d" ? q.r : q.ry) + b;
        const n = Math.max(6, Math.round((2 * Math.PI * (rx + ry) / 2) / aralik));
        for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; const nx = Math.cos(a), ny = Math.sin(a); ekle(q.x + nx * rx, q.y + ny * ry, nx, ny); }
      } else {
        const x0 = q.x - b, y0 = q.y - b, w = q.w + 2 * b, h = q.h + 2 * b;
        for (let x = x0 + q.rr; x <= x0 + w - q.rr; x += aralik) { ekle(x, y0, 0, -1); ekle(x, y0 + h, 0, 1); }
        for (let y = y0 + q.rr; y <= y0 + h - q.rr; y += aralik) { ekle(x0, y, -1, 0); ekle(x0 + w, y, 1, 0); }
      }
    }
    return out.sort((a, c) => a.y - c.y);
  }
  // Yalnız birleşimin DIŞ hattını çizer (parçaların iç çemberleri görünmez)
  function parcaCevresi(q, b, adim) {
    const out = [];
    if (q.g) {
      for (const k of yayOrnekle(gurultuNoktalari(q, b), adim, 0)) out.push({ x: k.x, y: k.y });
    } else if (q.t === "d" || q.t === "e") {
      const rx = (q.t === "d" ? q.r : q.rx) + b, ry = (q.t === "d" ? q.r : q.ry) + b;
      const n = Math.max(12, Math.round(Math.PI * (rx + ry) / adim));
      for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; out.push({ x: q.x + Math.cos(a) * rx, y: q.y + Math.sin(a) * ry }); }
    } else {
      const x0 = q.x - b, y0 = q.y - b, w = q.w + 2 * b, h = q.h + 2 * b, rr = q.rr + b;
      const kose = (cx, cy, a0) => { for (let i = 0; i < 6; i++) { const a = a0 + (i / 6) * Math.PI / 2; out.push({ x: cx + Math.cos(a) * rr, y: cy + Math.sin(a) * rr }); } };
      for (let x = x0 + rr; x < x0 + w - rr; x += adim) out.push({ x, y: y0 }); kose(x0 + w - rr, y0 + rr, -Math.PI / 2);
      for (let y = y0 + rr; y < y0 + h - rr; y += adim) out.push({ x: x0 + w, y }); kose(x0 + w - rr, y0 + h - rr, 0);
      for (let x = x0 + w - rr; x > x0 + rr; x -= adim) out.push({ x, y: y0 + h }); kose(x0 + rr, y0 + h - rr, Math.PI / 2);
      for (let y = y0 + h - rr; y > y0 + rr; y -= adim) out.push({ x: x0, y }); kose(x0 + rr, y0 + rr, Math.PI);
    }
    return out;
  }
  // LAV3a: biçim düzenli seçilmediyse (P.duzenli === false) çizgi tohumlu dilimlere ayrılır: her dilimin kalınlığı ±%20 sapar,
  // dilim sınırı yarım kalınlık kadar yanal kayar, ara sıra (~%5) dilim eksik kalır (çit ve bordür yer yer kopuk).
  function hatCiz(ctx, P, renk, kal, ox = 0, oy = 0, b = 0) {
    ctx.strokeStyle = renk; ctx.lineWidth = kal; ctx.lineCap = "round"; ctx.lineJoin = "round";
    const jit = P.duzenli === false;
    for (const q of P) {
      const nok = parcaCevresi(q, b, 3);
      const disMi = (n) => P.every((o) => o === q || parcaUzaklik(o, n.x, n.y) - b > -0.4);
      if (!jit) {
        ctx.beginPath(); let acikYol = false;
        for (let i = 0; i <= nok.length; i++) {
          const n = nok[i % nok.length];
          if (disMi(n)) { if (acikYol) ctx.lineTo(ox + n.x, oy + n.y); else { ctx.moveTo(ox + n.x, oy + n.y); acikYol = true; } } else acikYol = false;
        }
        ctx.stroke();
        continue;
      }
      const tohum = q.g ? q.g.s : ((P.tohum | 0) ^ 0x5bd1e995);
      for (let i = 0, kk = 0; i < nok.length; kk++) {
        const boy = 6 + Math.floor(karma01(tohum, kk * 3) * 8), bos = karma01(tohum, kk * 3 + 1) < 0.05;
        ctx.lineWidth = kal * (0.8 + 0.4 * karma01(tohum, kk * 3 + 2));
        ctx.beginPath(); let acikYol = false;
        for (let j = i; j <= Math.min(i + boy, nok.length); j++) {
          const n = nok[j % nok.length];
          if (disMi(n)) { if (acikYol) ctx.lineTo(ox + n.x, oy + n.y); else { ctx.moveTo(ox + n.x, oy + n.y); acikYol = true; } } else acikYol = false;
        }
        if (!bos) ctx.stroke();
        i += boy;
      }
      ctx.lineWidth = kal;
    }
  }
  // Biçimin içinde, kenardan en az "pay" uzak, birbirine en az "ara" uzak noktalar (süs yerleşimi); y'ye göre sıralı
  function icNoktalar(P, w, h, n, pay, ara, r) {
    const out = [];
    for (let deneme = 0; deneme < n * 40 && out.length < n; deneme++) {
      const x = r() * w, y = r() * h;
      if (engelUzaklik(P, x, y) > -pay) continue;
      if (out.some((o) => Math.hypot(o.x - x, o.y - y) < ara)) continue;
      out.push({ x, y });
    }
    return out.sort((a, c) => a.y - c.y);
  }


  // ---------- zemin uyumu (UYUM paketi): kenar şeridi, süs resmi, tema eşlemesi ----------
  // Dünya Turu ailesinin tuzak tabanı/dikeni için klasik tema numarası (CHATGPT-ISTEMI-UYUM.md 5.3 K1)
  const AILE_DIKEN = { K: 1, DA: 1, KS: 3, KP: 3, GA: 3, SH: 2, SV: 2, KA: 2, GDA: 2, LA: 5 };
  function ulkeAilesi(tema) { const u = window.ulkeKodla && window.ulkeKodla(tema); return (u && u.aile) || null; }
  function kenarAnahtari(tema) {
    if (typeof tema === "number") return `tema${tema + 1}-kenar`;
    const A = ulkeAilesi(tema);
    return A ? `aile-${A}-kenar` : null;
  }
  function dikenTemaNo(tema) { return typeof tema === "number" ? tema + 1 : (AILE_DIKEN[ulkeAilesi(tema)] || 1); }
  function gorselVar(k) { return !!(k && typeof gorsel === "function" && gorsel(k)); }
  // Kenar şeridini noktalar dizisi boyunca sarar. nok: [{x,y}] sıralı; isaret +1: dış yön (ty,-tx), -1: tersi.
  // Şeridin üst kenarı dışa bakar; dilimler 1 birim bindirilir. kal: şerit kalınlığı, dis: şeridin hattın dışına taşan kısmı.
  // LAV3a: jit (tohum, 0 değil) verilirse aynı resim eşit adımla döşenmez: kalınlık (±%22) ve dışa taşma (±%30) yumuşak
  // gürültüyle kayar (ölçek en-boy oranıyla birlikte), her ~26 px'te kaynak şeritte tohumlu atlama olur, ara sıra (~%5) bir
  // parça eksik kalır. Nehir şeridi (yolculuk.js) jit vermez: eski görünüm.
  function seritDizi(ctx, nok, im, kal, isaret, dis, jit) {
    const iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height;
    if (!(iw > 0 && ih > 0) || nok.length < 2) return;
    const sc = kal / ih;
    let toplam = 0;
    for (let i = 0; i + 1 < nok.length; i++) toplam += Math.hypot(nok[i + 1].x - nok[i].x, nok[i + 1].y - nok[i].y);
    let c = 0, kaynak = jit ? karma01(jit, 77) * iw : 0, sonKume = -1, bos = false;
    const ruz = (cc, k) => { const q = cc / 17, i = Math.floor(q), f = q - i, t = f * f * (3 - 2 * f); return (karma01(jit, k * 1009 + i) * 2 - 1) * (1 - t) + (karma01(jit, k * 1009 + i + 1) * 2 - 1) * t; };
    for (let i = 0; i + 1 < nok.length; i++) {
      const a = nok[i], b = nok[i + 1], dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy);
      if (L < 1e-6) continue;
      let tx = dx / L, ty = dy / L;
      if (isaret < 0) { tx = -tx; ty = -ty; }
      const u = isaret < 0 ? toplam - c - L : c; // kaynak şeritteki konum (yol parametresi)
      let kK = kal, dK = dis, scK = sc, sx;
      if (jit) {
        const kume = Math.floor(c / 26);
        if (kume !== sonKume) { sonKume = kume; kaynak += karma01(jit, 300 + kume) * iw * 0.6; bos = karma01(jit, 500 + kume) < 0.05; }
        kK = kal * (1 + 0.22 * ruz(c, 1)); dK = dis * (1 + 0.3 * ruz(c, 2)); scK = kK / ih;
        sx = ((kaynak % iw) + iw) % iw;
        kaynak += (L + 1) / scK;
      } else sx = (((u / sc) % iw) + iw) % iw;
      c += L;
      if (jit && bos) { kK *= 0.5; dK = Math.min(dK, kK * 0.5 + 1.2); scK = kK / ih; } // "boşluk": şerit incelir (kenar tümden çıplak kalmaz; çarpışma alanı boyalı kalır)
      const dw = L + 1, sw = dw / scK;
      ctx.save(); ctx.translate((a.x + b.x) / 2, (a.y + b.y) / 2); ctx.rotate(Math.atan2(ty, tx));
      if (sx + sw <= iw) ctx.drawImage(im, sx, 0, sw, ih, -dw / 2, -dK, dw, kK);
      else { const w1 = iw - sx; ctx.drawImage(im, sx, 0, w1, ih, -dw / 2, -dK, w1 * scK, kK); ctx.drawImage(im, 0, 0, sw - w1, ih, -dw / 2 + w1 * scK, -dK, (sw - w1) * scK, kK); }
      ctx.restore();
    }
  }
  // Birleşik biçimin DIŞ hattı boyunca şerit sarar (başka parçanın içinde kalan yaylar atlanır). Hat sıralı dolaşılır.
  function seritSar(ctx, P, im, kal, dis = 4) {
    for (const q of P) {
      const nok = parcaCevresi(q, 0, 3), n = nok.length;
      const dist = nok.map((k) => P.every((o) => o === q || parcaUzaklik(o, k.x, k.y) > -0.4));
      let bas = dist.findIndex((d) => !d), halka = false;
      if (bas < 0) { bas = 0; halka = true; }
      let yay = [];
      const jit = P.duzenli === false ? (((q.g ? q.g.s : (P.tohum | 0)) ^ Math.imul(Math.round(nok[0].x * 7 + nok[0].y * 13) | 0, 0x9e3779b1)) | 1) : 0; // LAV3a: dağınık biçimde şerit sapmalı
      let yayNo = 0;
      const bitir = () => { if (yay.length > 1) seritDizi(ctx, yay, im, kal, 1, dis, jit ? jit + yayNo++ * 7919 : 0); yay = []; };
      for (let j = 1; j <= n; j++) {
        const i = (bas + j) % n;
        if (dist[i]) yay.push(nok[i]); else bitir();
      }
      if (halka) yay.push(nok[bas]);
      bitir();
    }
  }
  // Süs resmini genişliği gen birim olacak biçimde basar (hiza "alt": taban (x, y); "orta": merkez). false: resim yok
  function susBas(ctx, ad, x, y, gen, hiza = "alt", aci = 0) {
    const im = typeof gorsel === "function" ? gorsel(ad) : null;
    if (!im) return false;
    const iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height;
    if (!(iw > 0 && ih > 0)) return false;
    const gh = gen * ih / iw;
    ctx.save(); ctx.translate(x, y); if (aci) ctx.rotate(aci);
    ctx.drawImage(im, -gen / 2, hiza === "alt" ? -gh : -gh / 2, gen, gh);
    ctx.restore();
    return true;
  }

  // ---------- ortak süs parçaları ----------
  function cimTutami(ctx, x, y, s, renk) {
    ctx.strokeStyle = renk; ctx.lineWidth = 1.4; ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x - s * 0.6, y); ctx.lineTo(x - s * 0.9, y - s);
    ctx.moveTo(x, y); ctx.lineTo(x, y - s * 1.2);
    ctx.moveTo(x + s * 0.6, y); ctx.lineTo(x + s * 0.9, y - s);
    ctx.stroke();
  }
  function gozler(ctx, x, y, ara, rr, renk, bebek) {
    elips(ctx, x - ara, y, rr, rr * 1.15, renk); elips(ctx, x + ara, y, rr, rr * 1.15, renk);
    if (bebek) { elips(ctx, x - ara + rr * 0.25, y + rr * 0.2, rr * 0.45, rr * 0.5, bebek); elips(ctx, x + ara + rr * 0.25, y + rr * 0.2, rr * 0.45, rr * 0.5, bebek); }
  }
  function tasOrgu(ctx, x0, y0, w, h, satir, renk, r) {
    for (let y = y0; y < y0 + h; y += satir) {
      let x = x0 - r() * satir * 1.4;
      while (x < x0 + w) {
        const bw = satir * (1.3 + r() * 1.1);
        ctx.fillStyle = karistir(renk, r() < 0.5 ? "#ffffff" : "#000000", r() * 0.14);
        yuvarlak(ctx, x + 1, y + 1, bw - 2, satir - 2, 2.5); ctx.fill();
        x += bw;
      }
    }
  }

  // ---------- biçim aileleri (yerel koordinat, dikdörtgenin içinde) ----------
  // Göl (su, lav): ortada elips + kenarlara yaslanan farklı boylarda daireler; pay: kıyı payı
  function bicimGol(w, h, r, pay) {
    const cx = w / 2 + (r() - 0.5) * w * 0.08, cy = h / 2 + (r() - 0.5) * h * 0.08;
    const P = [{ t: "e", x: cx, y: cy, rx: Math.min(w * 0.36, cx - pay, w - cx - pay), ry: Math.min(h * 0.32, cy - pay, h - cy - pay) }];
    const n = 3 + Math.floor(r() * 3), a0 = r() * Math.PI * 2, enCok = (Math.min(w, h) - 2 * pay) / 2;
    for (let i = 0; i < n; i++) {
      const R = Math.min(Math.min(w, h) * (0.17 + r() * 0.15), enCok), a = a0 + (i / n) * Math.PI * 2 + (r() - 0.5) * 0.7;
      P.push({ t: "d", r: R,
        x: sinirla(w / 2 + Math.cos(a) * w * 0.32, R + pay, w - R - pay),
        y: sinirla(h / 2 + Math.sin(a) * h * 0.3, R + pay, h - R - pay) });
    }
    return P;
  }
  // Biçimin kapladığı alan (px²): adim px'lik ızgarayla örneklenir. Yalnız kurulumda (lav alanı eşitleme) ve denetimde.
  function bicimAlani(P, w, h, adim = 2) {
    let n = 0;
    for (let y = adim / 2; y < h; y += adim) for (let x = adim / 2; x < w; x += adim) if (engelUzaklik(P, x, y) < 0) n++;
    return n * adim * adim;
  }
  // LAV2 — kaotik lav kuyusu: gürültüyle bozulmuş, girintili çıkıntılı kenar. Ortada küçük bir çekirdek, çevresinde farklı
  // boy ve uzaklıkta 8–11 lob (daire), 1–2 sızıntı (küçülen daire zinciri) ve 1–3 kopuk lav adacığı. Rastgele sayılar bir
  // kez çekilir (u); boyut çarpanı k yalnız ölçekler: böylece alan eşitleme döngüsü her cihazda aynı sonucu verir.
  // hedefAlan: eski düzenli gölün (bicimGol) alanı; sonuç ±%12 içinde tutulur → hasar alanı eskisinden belirgin büyümez,
  // görünen lav ile hasar veren alan aynı biçimdir (çarpışma biçimi izler).
  function lavParcalari(w, h, u, pay, k) {
    let ui = 0; const U = () => u[ui++ % u.length];
    const cx = w / 2 + (U() - 0.5) * w * 0.05, cy = h / 2 + (U() - 0.5) * h * 0.05;
    const ex = w / 2 - pay, ey = h / 2 - pay;
    const P = [{ t: "e", x: cx, y: cy,
      rx: Math.max(6, Math.min(w * 0.17 * k * (0.88 + U() * 0.24), cx - pay, w - cx - pay)),
      ry: Math.max(6, Math.min(h * 0.16 * k * (0.88 + U() * 0.24), cy - pay, h - cy - pay)) }];
    const f1 = U() * 6.283, f2 = U() * 6.283, f3 = U() * 6.283, a0 = U() * 6.283, n = 8 + Math.floor(U() * 3);
    const enCok = Math.min(ex, ey);
    const ekle = (R, x, y) => P.push({ t: "d", r: R, x: sinirla(x, R + pay, w - R - pay), y: sinirla(y, R + pay, h - R - pay) });
    for (let i = 0; i < n; i++) {
      const a = a0 + (i + (U() - 0.5) * 0.85) * 6.283 / n, ca = Math.cos(a), sa = Math.sin(a);
      // çok katlı gürültü (2, 3, 5 katlı): lob uzaklığı kabarır ya da çöker → derin körfezler ve uzun çıkıntılar
      const f = sinirla(0.5 + 0.5 * (0.55 * Math.sin(2 * a + f1) + 0.3 * Math.sin(3 * a + f2) + 0.25 * Math.sin(5 * a + f3)) / 1.1, 0, 1);
      const Rm = Math.min(Math.abs(ca) > 1e-6 ? ex / Math.abs(ca) : Infinity, Math.abs(sa) > 1e-6 ? ey / Math.abs(sa) : Infinity);
      const R = Math.min((3 + U() * 6.5) * k * (0.7 + 0.6 * f), enCok), d = Rm * (0.1 + 0.8 * Math.pow(f, 1.4)) * (0.88 + U() * 0.24);
      ekle(R, cx + ca * d, cy + sa * d);
      if (U() < 0.7) { // parmak: aynı yönde daha küçük ikinci daire (uzun, dar çıkıntı)
        const r2 = R * (0.55 + U() * 0.2); ekle(r2, cx + ca * (d + R * 0.95), cy + sa * (d + R * 0.95));
      }
      if (U() < 0.5) { // yan kabarcık: lobun yanında küçük çıkıntı
        const r3 = 2.4 + U() * 2.2, dy = (U() < 0.5 ? -1 : 1) * (R + r3 * 0.2); ekle(r3, cx + ca * d - sa * dy, cy + sa * d + ca * dy);
      }
    }
    // Sızıntılar: biçimin kenarından dışa doğru küçülen daire zinciri (kuyudan taşan dil)
    const sz = 1 + Math.floor(U() * 2);
    for (let s = 0; s < sz; s++) {
      const a = U() * 6.283, ca = Math.cos(a), sa = Math.sin(a), uz0 = U();
      let d = 6; while (d < 90 && engelUzaklik(P, cx + ca * d, cy + sa * d) < 0) d += 1;
      let rr = (4.2 + uz0 * 1.6) * k, px = cx + ca * (d - 1.5), py = cy + sa * (d - 1.5);
      for (let j = 0; j < 3 && rr > 1.8; j++) {
        if (px < rr + pay || px > w - rr - pay || py < rr + pay || py > h - rr - pay) break;
        P.push({ t: "d", r: rr, x: px, y: py });
        const sonraki = rr * 0.78; px += ca * (rr + sonraki) * 0.82; py += sa * (rr + sonraki) * 0.82; rr = sonraki;
      }
    }
    // Adacıklar: biçimden 3,5–9 px ayrık küçük kopuk lav
    const ad = 1 + Math.floor(U() * 3);
    for (let s = 0; s < ad; s++) {
      const ri = (2.3 + U() * 2.2) * Math.max(0.85, k), kaynak = U();
      for (let deneme = 0; deneme < 24; deneme++) {
        const x = pay + ri + U() * (w - 2 * pay - 2 * ri), y = pay + ri + U() * (h - 2 * pay - 2 * ri), dd = engelUzaklik(P, x, y);
        if (dd >= ri + 3.5 && dd <= ri + 9) { P.push({ t: "d", r: ri, x, y }); break; }
      }
      void kaynak;
    }
    return P;
  }
  function bicimLav(w, h, r, pay, hedefAlan) {
    const u = []; for (let i = 0; i < 96; i++) u.push(r());
    let k = 1, P = lavParcalari(w, h, u, pay, k);
    if (hedefAlan > 0) {
      for (let it = 0; it < 6; it++) {
        const oran = bicimAlani(P, w, h) / (hedefAlan * 0.83);
        if (oran >= 0.92 && oran <= 1.08) break;
        k *= sinirla(Math.pow(1 / oran, 0.7), 0.8, 1.3);
        P = lavParcalari(w, h, u, pay, k);
      }
    }
    return P;
  }
  // Yama (objeler): dikdörtgeni büyük ölçüde dolduran yuvarlak çekirdek ve kenarda taşan daireler
  // LAV3a: kaotik = true ise yuvarlak köşeli dikdörtgen çekirdek kaçınılır: kenarları ayrı ayrı içe çekilir, köşeleri çok daha
  // yuvarlaktır; çevresindeki dairelerin açı, uzaklık ve boyu sapar (düzenli seçilen ~%30 nesne eski biçimle aynı kalır).
  function bicimYama(w, h, r, pay = 7, kaotik = false) {
    const m = Math.min(w, h);
    let P;
    if (kaotik) {
      const u = engelRastgele((Math.floor(r() * 4294967296) ^ 0x1b873593) >>> 0), ic = () => 0.05 + u() * 0.11;
      const sol = pay + w * ic(), ust = pay + h * ic(), sag = w - pay - w * ic(), alt = h - pay - h * ic();
      P = [{ t: "k", x: sol, y: ust, w: sag - sol, h: alt - ust, rr: m * (0.28 + u() * 0.16) }];
      const n = 5 + Math.floor(u() * 4), a0 = u() * Math.PI * 2, enCok = (m - 2 * pay) / 2;
      for (let i = 0; i < n; i++) {
        const R = Math.min(m * (0.16 + u() * 0.2), enCok), a = a0 + ((i + (u() - 0.5) * 0.8) / n) * Math.PI * 2, uz = 0.3 + u() * 0.16;
        P.push({ t: "d", r: R,
          x: sinirla(w / 2 + Math.cos(a) * w * uz, R + pay, w - R - pay),
          y: sinirla(h / 2 + Math.sin(a) * h * uz, R + pay, h - R - pay) });
      }
      return P;
    }
    P = [{ t: "k", x: pay + w * 0.1, y: pay + h * 0.1, w: w - 2 * pay - w * 0.2, h: h - 2 * pay - h * 0.2, rr: Math.min(w, h) * 0.22 }];
    const n = 5 + Math.floor(r() * 3), a0 = r() * Math.PI * 2, enCok = (Math.min(w, h) - 2 * pay) / 2;
    for (let i = 0; i < n; i++) {
      const R = Math.min(Math.min(w, h) * (0.2 + r() * 0.12), enCok), a = a0 + (i / n) * Math.PI * 2;
      P.push({ t: "d", r: R,
        x: sinirla(w / 2 + Math.cos(a) * w * 0.4, R + pay, w - R - pay),
        y: sinirla(h / 2 + Math.sin(a) * h * 0.4, R + pay, h - R - pay) });
    }
    return P;
  }
  // Kale: yuvarlak köşeli gövde, üstten taşan yuvarlak kuleler ve mazgallar; ön yüz gövdenin altında (derinlik)
  function bicimKale(w, h, r) {
    const d = Math.round(sinirla(h * 0.2, 12, 24)), ust = 13;
    const P = [{ t: "k", x: 5, y: ust, w: w - 10, h: h - d - ust - 2, rr: Math.min(16, (h - d - ust) * 0.35) }];
    const R = Math.min(19, w * 0.16, (h - d) * 0.3);
    P.push({ t: "d", x: R + 4, y: R + 4, r: R }, { t: "d", x: w - R - 4, y: R + 4, r: R });
    const orta = w > 150;
    if (orta) P.push({ t: "d", x: w / 2, y: R * 0.85 + 4, r: R * 0.85 });
    for (let x = R * 2 + 6; x + 9 <= w - R * 2 - 6; x += 15) {
      if (orta && Math.abs(x + 4.5 - w / 2) < R * 1.2) continue;
      P.push({ t: "k", x, y: ust - 7 + (r() < 0.3 ? 2 : 0), w: 9, h: 12, rr: 4.5 });
    }
    P.derinlik = d; P.kuleler = P.filter((q) => q.t === "d");
    return P;
  }
  // Harabe: kale gövdesi; kuleler yerine farklı boylarda 3–5 kırık sütun başı
  function bicimHarabe(w, h, r) {
    const d = Math.round(sinirla(h * 0.2, 12, 22)), ust = 14;
    const P = [{ t: "k", x: 5, y: ust, w: w - 10, h: h - d - ust - 2, rr: 10 }];
    const n = 3 + Math.floor(r() * 3);
    for (let i = 0; i < n; i++) {
      const R = Math.min(7 + r() * 5, (w - 10) / (2 * n));
      const x = sinirla(5 + (w - 10) * (i + 0.5) / n + (r() - 0.5) * 6, R + 4, w - R - 4);
      P.push({ t: "d", x, y: R + 4 + r() * 5, r: R });
    }
    P.derinlik = d; P.kuleler = P.filter((q) => q.t === "d");
    return P;
  }
  // Kütük çit: gövde + üst kenarda boyları değişen yuvarlak kütük başları
  function bicimKutuk(w, h, r) {
    const d = Math.round(sinirla(h * 0.24, 14, 28));
    const P = [{ t: "k", x: 4, y: 13, w: w - 8, h: h - d - 15, rr: 12 }];
    for (let x = 11; x <= w - 11; x += 12) P.push({ t: "d", x, y: 11 + r() * 5, r: 6.5 });
    P.derinlik = d;
    return P;
  }
  // Kaya: ortada gövde elipsi ve üst üste binen yumrular (daire/elips)
  function bicimKaya(w, h, r) {
    const d = Math.round(sinirla(h * 0.12, 8, 14)), pay = 4, alt = h - d - 2;
    const P = [{ t: "e", x: w / 2, y: (pay + alt) / 2, rx: (w - 2 * pay) * 0.36, ry: (alt - pay) * 0.34 }];
    const n = 3 + Math.floor(r() * 4), enCok = Math.min(w - 2 * pay, alt - pay) / 2;
    for (let i = 0; i < n; i++) {
      const R = Math.min(Math.min(w, h) * (0.22 + r() * 0.16), enCok), a = r() * Math.PI * 2;
      const x = sinirla(w / 2 + Math.cos(a) * w * 0.3, R + pay, w - R - pay), y = sinirla((pay + alt) / 2 + Math.sin(a) * (alt - pay) * 0.3, R + pay, alt - R);
      P.push(r() < 0.5 ? { t: "d", x, y, r: R } : { t: "e", x, y, rx: R, ry: R * (0.75 + r() * 0.2) });
    }
    P.derinlik = d;
    return P;
  }
  // Uzay istasyonu: yuvarlak köşeli gövde ve dört köşede yuvarlak modüller
  function bicimIstasyon(w, h, r) {
    const d = Math.round(sinirla(h * 0.16, 12, 20)), pay = 4, R = Math.min(w, h) * 0.16, alt = h - d - 2;
    const P = [{ t: "k", x: 8, y: 10, w: w - 16, h: alt - 10, rr: 14 },
      { t: "d", x: R + pay, y: R + pay, r: R }, { t: "d", x: w - R - pay, y: R + pay, r: R },
      { t: "d", x: R + pay, y: alt - R, r: R }, { t: "d", x: w - R - pay, y: alt - R, r: R }];
    P.derinlik = d;
    return P;
  }
  // Diken plakası: elips ve iki yanında taşan daireler
  function bicimPlaka(w, h, r, kaotik = false) {
    const P = [{ t: "e", x: w / 2, y: h / 2, rx: w / 2 - 6, ry: h / 2 - 8 }];
    if (kaotik) { // LAV3a: ortadaki elips küçülür ve kayar; çevrede 3–5 farklı boyda daire
      const u = engelRastgele((Math.floor(r() * 4294967296) ^ 0x68e31da4) >>> 0), cx = w / 2 + (u() - 0.5) * w * 0.06, cy = h / 2 + (u() - 0.5) * h * 0.06;
      P[0] = { t: "e", x: cx, y: cy, rx: Math.max(6, Math.min(w / 2 - 6, cx - 6, w - cx - 6) * (0.82 + u() * 0.18)), ry: Math.max(6, Math.min(h / 2 - 8, cy - 8, h - cy - 8) * (0.8 + u() * 0.2)) };
      const n = 3 + Math.floor(u() * 3), a0 = u() * Math.PI * 2;
      for (let i = 0; i < n; i++) {
        const R = Math.min(w, h) * (0.14 + u() * 0.16), a = a0 + ((i + (u() - 0.5) * 0.7) / n) * Math.PI * 2, uz = 0.24 + u() * 0.1;
        P.push({ t: "d", r: R, x: sinirla(w / 2 + Math.cos(a) * w * uz, R + 3, w - R - 3), y: sinirla(h / 2 + Math.sin(a) * h * uz, R + 3, h - R - 3) });
      }
      return P;
    }
    for (let i = 0; i < 3; i++) {
      const R = Math.min(w, h) * (0.2 + r() * 0.08), a = r() * Math.PI * 2;
      P.push({ t: "d", r: R, x: sinirla(w / 2 + Math.cos(a) * w * 0.3, R + 3, w - R - 3), y: sinirla(h / 2 + Math.sin(a) * h * 0.3, R + 3, h - R - 3) });
    }
    return P;
  }
  // Harita sınırı: ince şerit; haritaya bakan kenarda yuvarlak mazgal başları (dünya dışına bakan kenar taşabilir)
  function bicimSinir(w, h, yon) {
    const P = [];
    if (yon === "ust" || yon === "alt") {
      P.push({ t: "k", x: -8, y: yon === "ust" ? -8 : 7, w: w + 16, h: h - 7 + 8, rr: 6 });
      for (let x = 10; x < w - 6; x += 20) P.push({ t: "d", x, y: yon === "ust" ? h - 7 : 7, r: 6.5 });
    } else {
      P.push({ t: "k", x: yon === "sol" ? -8 : 7, y: -8, w: w - 7 + 8, h: h + 16, rr: 6 });
      for (let y = 10; y < h - 6; y += 20) P.push({ t: "d", x: yon === "sol" ? w - 7 : 7, y, r: 6.5 });
    }
    P.yon = yon;
    return P;
  }
  const GURULTULU_AILE = { gol: 1, yama: 1, plaka: 1, kaya: 1 }; // LAV3a: doğal alan biçimleri; kale/harabe/kütük/istasyon mimaridir, düzgün kalır
  const AILELER = { kale: bicimKale, harabe: bicimHarabe, kutuk: bicimKutuk, kaya: bicimKaya, istasyon: bicimIstasyon, yama: (w, h, r) => bicimYama(w, h, r) };
  // Görselin biçim dışına taşma payı (kıyı, kenar süsü, gölge)
  const PAY = { kale: 4, harabe: 4, kutuk: 4, kaya: 4, istasyon: 4, yama: 7, plaka: 2.5, sinir: 0 };
  // Tema başına duvar ve obje aileleri (spec §4); belirtilmeyen obje "yama"
  const ENGEL_AILELERI = [{ duvar: "kale" }, { duvar: "kutuk" }, { duvar: "harabe" }, { duvar: "kale" }, { duvar: "kaya" }, { duvar: "istasyon", obje1: "kaya" }];

  function buyut(q, b) {
    if (q.t === "d") return { ...q, r: q.r + b };
    if (q.t === "e") return { ...q, rx: q.rx + b, ry: q.ry + b };
    return { ...q, x: q.x - b, y: q.y - b, w: q.w + 2 * b, h: q.h + 2 * b, rr: q.rr + b };
  }

  // Kutuya biçim, çarpışma ve süs bilgisi ekler (yerinde) ve kutuyu döndürür
  function engelOlustur(o, tur, tema, tohum, yon) {
    // Dünya Turu'nda tema ülke kodudur (ulkeler.js ulkeBicimSeti); normal oyunda tema dizini
    const r = engelRastgele(tohum), set = typeof tema === "string" ? window.ulkeBicimSeti(tema) : (ENGEL_AILELERI[tema] || ENGEL_AILELERI[0]);
    let aile, P, pay;
    if (tur === "sinir") { aile = "sinir"; P = bicimSinir(o.w, o.h, yon); }
    else if (tur === "lav") {
      // LAV2: kaotik biçim; alan eski düzenli gölün (aynı tohumla) alanına eşitlenir
      aile = "gol"; pay = 7;
      P = bicimLav(o.w, o.h, r, pay, bicimAlani(bicimGol(o.w, o.h, engelRastgele(tohum), pay), o.w, o.h));
    }
    else if (tur === "su") { aile = "gol"; pay = 9; P = bicimGol(o.w, o.h, r, pay); }
    else if (tur === "diken") { aile = "plaka"; }
    else { aile = set[tur] || (tur === "duvar" ? "kale" : "yama"); }
    // LAV3a: düzenli seçilen (~%30) nesne eski düzgün biçimle kalır; kalanı gürültülü kenarlı (yama: kaotik çekirdek)
    const duzenli = tur === "sinir" ? true : tur === "lav" ? false : duzenliMi(tohum);
    if (tur === "diken") P = bicimPlaka(o.w, o.h, r, !duzenli);
    else if (aile === "yama" && tur !== "sinir" && tur !== "lav" && tur !== "su") P = bicimYama(o.w, o.h, r, 7, !duzenli);
    else if (!P) P = AILELER[aile](o.w, o.h, r);
    if (pay === undefined) pay = PAY[aile];
    P.tohum = tohum; // LAV2: ressamlar (lale bahçesi, lav) kendi tohumlu seçimlerini buradan türetir
    P.duzenli = duzenli; // LAV3a: ressamlar (jitterli ızgara, kıyı taşı, şerit) aynı seçimi kullanır
    // Resimli obje (obje1/obje2) gürültüsüz: çarpışma resmin içinde kalmalı (fix3 kapsama; gürültü kubbe/kenar dışına taşıyordu)
    if (!duzenli && GURULTULU_AILE[aile] && tur !== "lav" && tur !== "obje1" && tur !== "obje2") gurultuUygula(P, o.w, o.h, tohum, aile === "yama" ? 3 : aile === "plaka" ? 2.5 : 0);
    P.ox = o.x; P.oy = o.y; // ressamlar için dünya konumu (suyun renk geçişi dünya y'sinde)
    const derinlik = P.derinlik || 0;
    // Çarpışma: duvar ailesinde ön yüz dahil (biçim + derinlik kadar aşağı kaydırılmış kopyası); objede kenar süsü (+3);
    // dikende kırmızı kenar (+2,5); su, lav ve sınırda biçimin kendisi (kıyı yürünür)
    const carpisma = derinlik ? P.concat(P.map((q) => ({ ...q, y: q.y + derinlik })))
      : aile === "yama" ? P.map((q) => buyut(q, 3)) : aile === "plaka" ? P.map((q) => buyut(q, 2.5)) : P.slice();
    return Object.assign(o, { tur, tema, tohum, yon: yon || null, aile, bicim: P, derinlik, carpisma, pay });
  }

  // Obje engelinin resim anahtarı: yapı kaydı varsa tablodan, yoksa temadan.
  function objeResimAnahtari(o, tur, tema) {
    if (o && o.anahtar && typeof window.yapiKaydi === "function") {
      const y = window.yapiKaydi(o.anahtar);
      if (y && y.resim) return y.resim;
    }
    return typeof tema === "string" ? `ulke-${tema}-${tur === "obje1" ? 1 : 2}` : `tema${tema + 1}-${tur}`;
  }

  // Obje (obje1/obje2) kutusunu resmin doğal en-boyuna uydurur (OBJ1): uzun/geniş kutuda resim küçük kalıyor, bütün kutunun
  // gölgesi koyu sütun/şerit olarak görünüyor ve görünmez duvar oluyordu. Kutunun merkezi ve alanı (yaklaşık) korunur;
  // yalnız KÜÇÜLÜR (kutu yerleştirildiği boşluktan çıkmaz, komşuya girmez). Sabit tablo: GORSEL_LISTESI statik betiktir
  // (gorsel/liste.js), her cihazda aynı; kutu yalnız girdisinden (w, h, resim oranı) hesaplanır, tohum/yüklenme gerekmez.
  // Zaten oranına yakın kutu değişmez (idempotent: çevrimiçi istemcide tekrar çalışsa aynı sonuç).
  function objeKutusuUydur(o, tur, tema) {
    if (tur !== "obje1" && tur !== "obje2") return o;
    if (typeof GORSEL_LISTESI !== "object" || !GORSEL_LISTESI) return o;
    const k = objeResimAnahtari(o, tur, tema);
    const d = GORSEL_LISTESI[k];
    if (!d || !(d[0] > 0 && d[1] > 0) || !(o.w > 0 && o.h > 0)) return o;
    const ar = d[0] / d[1];
    // Yuvarlama eski kutunun dışına çıkarmasın (köprü ağzı bandı gibi sınırlar tam kenarda): kutu içinde sıkıştırılır
    const x1 = o.x + o.w, y1 = o.y + o.h;
    const cx = o.x + o.w / 2, cy = o.y + o.h / 2;
    const yerles = (nw, nh) => {
      o.x = Math.min(x1 - nw, Math.max(o.x, Math.round(cx - nw / 2))); o.y = Math.min(y1 - nh, Math.max(o.y, Math.round(cy - nh / 2)));
      o.w = nw; o.h = nh;
    };
    if (Math.abs(o.w / o.h - ar) / ar >= 0.04) {
      const A = o.w * o.h;
      let nw = Math.sqrt(A * ar), nh = nw / ar;
      const f = Math.min(1, o.w / nw, o.h / nh); // yalnız küçül
      nw = Math.max(8, Math.floor(nw * f)); nh = Math.max(8, Math.floor(nw / ar));
      if (nh > o.h) { nh = Math.floor(o.h); nw = Math.max(8, Math.floor(nh * ar)); }
      if (nw > o.w) nw = Math.floor(o.w);
      yerles(nw, nh);
    }
    // Boy tavanı (BOY1): resim kutunun ×1,15'ine sığdırılır (objeResmi); çizim yüksekliği hedefi aşıyorsa kutu küçülür.
    // Oran uydurmasının erken dönüşünden bağımsız çalışır; merkez korunur, yalnız küçülür, ikinci çağrıda değişmez.
    const H = OBJE_HEDEF_BOY[k];
    if (H && o.h * 1.15 > H) {
      const nh = Math.max(8, Math.floor(H / 1.15)), nw = Math.min(Math.floor(o.w), Math.max(8, Math.floor(nh * ar)));
      if (nh < o.h) yerles(nw, nh);
    }
    return o;
  }

  // build işlevlerinin sonunda: biçimi olmayan her engeli tamamlar (kılık: kesişen iç blok duvar, değilse (i + bölüm) % 3)
  function engelBicimleriniKur() {
    if (typeof game === "undefined" || !game.walls) return;
    _engelSurum++;
    const L = game.level, ic = game.walls.slice(4);
    const u = window.turUlkesi && window.turUlkesi();
    const tema = u ? u.kod : (L - 1) % 6; // Dünya Turu'nda ülke kodu
    if (u && window.gorselUlkeHazirla) window.gorselUlkeHazirla(u.kod); // YUK1: harita kurulunca ülkenin resimleri yüklenmeye başlar
    if (u && window.UcAvci && window.UcAvci.ulkeBotHazirla) window.UcAvci.ulkeBotHazirla(u.kod); // KAR3: ülkeye girişte botun 3D giysisi kurulur (oyun ortasında kurulum yok)
    const kesisir = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
    game.walls.forEach((o, i) => {
      if (o.bicim) return;
      if (i < 4) { engelOlustur(o, "sinir", tema, engelTohumu(L, "sinir", i, o), ["ust", "alt", "sol", "sag"][i]); return; }
      const k = i - 4;
      const tur = o.tur || (ic.some((b) => b !== o && kesisir(o, b)) ? "duvar" : ["duvar", "obje1", "obje2"][(k + L) % 3]);
      objeKutusuUydur(o, tur, tema);
      engelOlustur(o, tur, tema, engelTohumu(L, tur, k, o));
    });
    for (const [liste, tur] of [[game.waters, "su"], [game.spikes, "diken"], [game.lavas, "lav"]]) {
      (liste || []).forEach((o, i) => { if (!o.bicim) engelOlustur(o, tur, tema, engelTohumu(L, tur, i, o)); });
    }
  }

  // Uzamsal kova: 400 px'lik sütunlara göre engel listesi (engelBicimleriniKur listeyi değiştirince yenilenir).
  // Çarpışma/uzaklık yalnız sorgu dikdörtgeninin değdiği sütunlardaki engelleri gezer; sonuç aynı kalır.
  const KOLON_GENISLIGI = 400;
  let _engelSurum = 0;
  const _kolonOnbellek = new WeakMap();
  function kolonlarAl(liste) {
    const k = _kolonOnbellek.get(liste);
    if (k && k.surum === _engelSurum && k.n === liste.length) return k.kolonlar;
    const kolonlar = new Map();
    for (const o of liste) {
      const i0 = Math.floor(o.x / KOLON_GENISLIGI), i1 = Math.floor((o.x + o.w) / KOLON_GENISLIGI);
      for (let i = i0; i <= i1; i++) {
        let a = kolonlar.get(i);
        if (!a) kolonlar.set(i, a = []);
        a.push(o);
      }
    }
    _kolonOnbellek.set(liste, { surum: _engelSurum, n: liste.length, kolonlar });
    return kolonlar;
  }

  // Listedeki engellerin (x, y)'deki en küçük işaretli uzaklığı; yalnız dikdörtgeni r kadar yakın olanlar (uzaktakiler
  // Infinity). Biçimi kurulmamış engelde dikdörtgenin uzaklığı. Kayarak yürümede yüzey normali bunun eğiminden bulunur.
  function engelMesafesi(liste, x, y, r) {
    let m = Infinity;
    if (!liste || !liste.length) return m;
    const kolonlar = kolonlarAl(liste);
    const i0 = Math.floor((x - r) / KOLON_GENISLIGI), i1 = Math.floor((x + r) / KOLON_GENISLIGI);
    for (let i = i0; i <= i1; i++) {
      const adaylar = kolonlar.get(i);
      if (!adaylar) continue;
      for (const o of adaylar) {
        if (x + r <= o.x || x - r >= o.x + o.w || y + r <= o.y || y - r >= o.y + o.h) continue;
        const d = o.carpisma ? engelUzaklik(o.carpisma, x - o.x, y - o.y, m) : parcaUzaklik({ t: "k", x: o.x, y: o.y, w: o.w, h: o.h, rr: 0 }, x, y);
        if (d < m) m = d;
      }
    }
    return m;
  }
  // Dikdörtgenle ön eleme, sonra biçimin işaretli uzaklığı; biçimi kurulmamış engelde dikdörtgen
  function engelCarpisir(liste, x, y, r) {
    if (!liste || !liste.length) return false;
    const kolonlar = kolonlarAl(liste);
    const i0 = Math.floor((x - r) / KOLON_GENISLIGI), i1 = Math.floor((x + r) / KOLON_GENISLIGI);
    for (let i = i0; i <= i1; i++) {
      const adaylar = kolonlar.get(i);
      if (!adaylar) continue;
      for (const o of adaylar) {
        if (x + r <= o.x || x - r >= o.x + o.w || y + r <= o.y || y - r >= o.y + o.h) continue;
        if (!o.carpisma) {
          const cx = Math.max(o.x, Math.min(x, o.x + o.w)), cy = Math.max(o.y, Math.min(y, o.y + o.h));
          if (Math.hypot(x - cx, y - cy) < r) return true;
          continue;
        }
        if (engelUzaklik(o.carpisma, x - o.x, y - o.y, r) < r) return true;
      }
    }
    return false;
  }

  // ENG1: (x0, y0) → (x1, y1) doğrusu, r yarıçaplı mermi için listedeki bir engele takılıyor mu? Önce dikdörtgenle eleme (çoğu engel
  // burada düşer), sonra yalnız dikdörtgenin içinde kalan parçada 6 px adımla biçime bakılır.
  function engelYoluKeser(liste, x0, y0, x1, y1, r) {
    if (!liste || !liste.length) return false;
    const kolonlar = kolonlarAl(liste), dx = x1 - x0, dy = y1 - y0, boy = Math.hypot(dx, dy);
    const i0 = Math.floor((Math.min(x0, x1) - r) / KOLON_GENISLIGI), i1 = Math.floor((Math.max(x0, x1) + r) / KOLON_GENISLIGI);
    for (let i = i0; i <= i1; i++) {
      const adaylar = kolonlar.get(i);
      if (!adaylar) continue;
      for (const o of adaylar) {
        const ax = o.x - r, bx = o.x + o.w + r, ay = o.y - r, by = o.y + o.h + r;
        let t0 = 0, t1 = 1;
        if (dx === 0) { if (x0 <= ax || x0 >= bx) continue; }
        else { const u = (ax - x0) / dx, v = (bx - x0) / dx; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v)); if (t0 >= t1) continue; }
        if (dy === 0) { if (y0 <= ay || y0 >= by) continue; }
        else { const u = (ay - y0) / dy, v = (by - y0) / dy; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v)); if (t0 >= t1) continue; }
        if (!o.carpisma) return true;
        const n = Math.max(1, Math.ceil((t1 - t0) * boy / 6));
        for (let k = 0; k <= n; k++) {
          const t = t0 + (t1 - t0) * k / n;
          if (engelUzaklik(o.carpisma, x0 + dx * t - o.x, y0 + dy * t - o.y, r) < r) return true;
        }
      }
    }
    return false;
  }

  // ---------- ortak ressamlar: kıyı taşları, su tabanı, diken, lav ----------
  // Biçimin hattına dizili yuvarlak taşlar (b: hattan dışarı kayma, en: en büyük taş)
  // LAV3a: dağınık biçimde (P.duzenli === false) taşlar ara sıra (~%6) eksik kalır, normal boyunca ±%30 kayar
  function kayalikKenar(ctx, P, renk, r, aralik = 9, b = 3, en = 7) {
    const jit = P.duzenli === false;
    for (let k of kenarNoktalari(P, aralik, b)) {
      const s = 4 + r() * (en - 4);
      if (jit) {
        const u1 = r(), u2 = r();
        if (u1 < 0.06) continue;
        k = { x: k.x + k.nx * (u2 - 0.5) * 0.6 * s, y: k.y + k.ny * (u2 - 0.5) * 0.6 * s, nx: k.nx, ny: k.ny };
      }
      elips(ctx, k.x + 1, k.y + 1.5, s, s * 0.8, "rgba(0,0,0,0.35)");
      elips(ctx, k.x, k.y, s, s * 0.8, karistir(renk, "#000000", r() * 0.25));
      elips(ctx, k.x - s * 0.3, k.y - s * 0.3, s * 0.4, s * 0.3, acik(renk, 0.25));
    }
  }
  // Su: tema kıyısı (kiyiCiz), koyu kenar, mavi; renk geçişi dünya y'sinde (0 → SU_BOY) olduğu için kesişen göller
  // tek göl gibi birleşir
  const SU_BOY = 1200;
  // Su boyanırken engelin teması (engelBoya verir): ChatGPT su dokusu (gorsel.js temaDeseni) varsa o kullanılır
  let _boyaTema = null;
  function suTabani(ctx, w, h, r, B, kiyiCiz, kenarRengi = "#0b2a55") {
    // Kenar şeridi resmi (tema<n>-kenar / aile-<A>-kenar) varsa kıyıyı engelResmi ayrı katmanda sarar (suSeritResmi):
    // kod taş/çimen bandı ve koyu kenar çizilmez; yoksa bugünkü kod kıyısı yedek kalır.
    const seritli = gorselVar(kenarAnahtari(_boyaTema));
    if (!seritli) { if (kiyiCiz) kiyiCiz(); doldur(ctx, B, kenarRengi, 0, 0, 2); }
    else doldur(ctx, B, kenarRengi); // dokunun saydam pikseli altta boşluk bırakmasın
    // Klasik tema (sayı): tema<n>-su; Dünya Turu (ülke kodu): ChatGPT dere-su dokusu
    const desen = typeof _boyaTema === "number" && typeof window.temaDeseni === "function" ? window.temaDeseni(_boyaTema + 1, "su")
      : typeof _boyaTema === "string" && typeof window.dereSuDeseni === "function" ? window.dereSuDeseni() : null;
    const oy = B.oy || 0, g = ctx.createLinearGradient(0, -oy, 0, SU_BOY - oy);
    g.addColorStop(0, "#2b8fe6"); g.addColorStop(1, "#0f4fae");
    doldur(ctx, B, desen || g);
    kirp(ctx, B, () => { for (const q of B) if (q.t !== "k") elips(ctx, q.x - (q.r || q.rx) * 0.3, q.y - (q.r || q.ry) * 0.45, (q.r || q.rx) * 0.45, 3, "rgba(255,255,255,0.12)"); });
  }
  // Diken plakası: leke biçimi, içi koyu tuzak tabanı dokusu (tema<n>-diken-taban, biçime kırpılır), taban üstüne biçimin
  // İÇİNDEKİ noktalara tek tek konan diken öbekleri (tema<n>-diken; kırpılmaz, kesilmez) ve biçimin dış hattında kenar
  // şeridi (tema<n>-kenar). Dünya Turu'nda aileye göre tema eşlemesi (dikenTemaNo). Üç resimden biri yoksa eski görünüm yedek.
  const DIKEN_BOY = 26, DIKEN_ADIM = 24, DIKEN_SERIT = 9;
  function dikenCiz(ctx, w, h, r, p, B) {
    const n = dikenTemaNo(_boyaTema);
    const taban = typeof gorsel === "function" ? gorsel(`tema${n}-diken-taban`) : null;
    const oge = typeof gorsel === "function" ? gorsel(`tema${n}-diken`) : null;
    const serit = typeof gorsel === "function" ? gorsel(kenarAnahtari(_boyaTema) || `tema${n}-kenar`) : null;
    if (taban && oge && serit) {
      doldur(ctx, B, "#2a2430");
      kirp(ctx, B, () => {
        const desen = ctx.createPattern(taban, "repeat");
        if (desen) {
          if (desen.setTransform && typeof DOMMatrix === "function") desen.setTransform(new DOMMatrix().scaleSelf(96 / (taban.naturalWidth || taban.width), 96 / (taban.naturalHeight || taban.height)));
          ctx.fillStyle = desen; ctx.fillRect(0, 0, w, h);
        }
      });
      // Öbekler kaydırmalı ızgarada: taban noktası kenardan >= 8, uç (üstteki nokta) ve yanlar biçimin içinde
      const iw = oge.naturalWidth || oge.width, ih = oge.naturalHeight || oge.height;
      const gen0 = DIKEN_BOY * iw / ih;
      // LAV3a: jitterli ızgara (satırlar kıvrılır, noktalar sapar, kenara doğru seyrelir); düzenli seçilen biçimde eski ızgara
      const izSec = { x0: 10, y0: 14, x1: w - 0.01, y1: h + 5.99, kaydir: DIKEN_ADIM / 2, pay: 8, kivrim: 4,
        uygun: (x, y) => !(engelUzaklik(B, x, y - DIKEN_BOY * 0.8) > -4 || engelUzaklik(B, x - gen0 / 2, y - 2) > -2 || engelUzaklik(B, x + gen0 / 2, y - 2) > -2) };
      let nok = izgaraNoktalari(B, DIKEN_ADIM, 0.2, B.tohum || 0, izSec);
      // Küçük plakada seyrelme ve sapma öbekleri 1-2'ye düşürebiliyor (zuy1): önce seyrelmesiz, yetmezse düz ızgara.
      // Yedek yollarda yan sınama en geniş öbeğe (ölçek ≤ 1,12) ve öbeğin çizilen tabanına (y + 3) göre yapılır: öbek kenardan taşmaz.
      if (nok.length < 3) {
        const yg = gen0 * 0.56, sec2 = { ...izSec, seyrek: 0, uygun: (x, y) => izSec.uygun(x, y) && engelUzaklik(B, x - yg, y + 1) <= -2 && engelUzaklik(B, x + yg, y + 1) <= -2 };
        const n2 = izgaraNoktalari(B, DIKEN_ADIM, 0.2, B.tohum || 0, sec2); if (n2.length > nok.length) nok = n2;
        if (nok.length < 3) { const n3 = izgaraNoktalari(B, DIKEN_ADIM, 0, B.tohum || 0, sec2); if (n3.length > nok.length) nok = n3; }
        if (nok.length < 3) { const n4 = izgaraNoktalari(B, DIKEN_ADIM * 0.75, 0, B.tohum || 0, { ...sec2, kaydir: DIKEN_ADIM * 0.375 }); if (n4.length > nok.length) nok = n4; }
      }
      nok.forEach((k) => { const f = 0.88 + r() * 0.24; susBas(ctx, `tema${n}-diken`, k.x, k.y + 3, gen0 * f, "alt"); });
      seritSar(ctx, B, serit, DIKEN_SERIT, 3);
      return [];
    }
    // Yedek: eski kod görünümü (kırmızı kenar, taş zemin, sivri uçlar)
    const doku = typeof gorsel === "function" ? (gorsel("zemin-catlak-tas") || gorsel("zemin-yol-tas")) : null;
    if (doku) {
      doldur(ctx, B, "#7f1d1d", 0, 0, 2.5);
      doldur(ctx, B, "#2a2430");
      kirp(ctx, B, () => {
        const desen = ctx.createPattern(doku, "repeat");
        if (desen) {
          if (desen.setTransform && typeof DOMMatrix === "function") desen.setTransform(new DOMMatrix().scaleSelf(0.25, 0.25));
          ctx.fillStyle = desen; ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = "rgba(40,24,40,0.35)"; ctx.fillRect(0, 0, w, h); // tuzak koyu dursun
        }
        dikenUclari(ctx, w, h, B);
      });
      return [];
    }
    doldur(ctx, B, "#7f1d1d", 0, 0, 2.5);
    doldur(ctx, B, "#2a2430");
    kirp(ctx, B, () => {
      tasOrgu(ctx, 0, 0, w, h, 11, "#3a3442", r);
      dikenUclari(ctx, w, h, B);
    });
    return [];
  }
  function dikenUclari(ctx, w, h, B) {
    const s = 12;
    for (const { x, y } of izgaraNoktalari(B, s, 0.2, B.tohum || 0, { x0: 4, y0: 6, x1: w - 0.01, y1: h + 5.99, kaydir: s / 2, pay: 5, kivrim: 2.5 })) {
      elips(ctx, x, y + 3, 4, 1.6, "rgba(0,0,0,0.5)");
      const g = ctx.createLinearGradient(x - 4, 0, x + 4, 0); g.addColorStop(0, "#f1f5f9"); g.addColorStop(1, "#64748b");
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - 4, y + 3); ctx.lineTo(x, y - 7); ctx.lineTo(x + 4, y + 3); ctx.closePath(); ctx.fill();
    }
  }
  // Lav tabanı (önbellek): kayalık kıyı ve eski drawLava'nın durağan kızgın renk geçişi; çatlak, kabarcık, 🔥 ve alevler
  // her karede üstüne çizilir
  function lavCiz(ctx, w, h, r, p, B) {
    // LAV2: ChatGPT lav kareleri hazırsa önbellekte yalnız kömürleşmiş, çatlak kenar durur (iç, lavCanli'da her karede akar);
    // kareler yoksa eski kod lavı (kayalık kıyı + kızgın renk geçişi) yedek olarak çizilir.
    if (typeof animHazir === "function" && animHazir("lav") >= 3) { lavKenariCiz(ctx, w, h, r, B); return []; }
    doldur(ctx, B, "#1a0b0b", 0, 0, 6);
    kayalikKenar(ctx, B, "#3f3f46", r, 8, 2, 6.5);
    const g = ctx.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, Math.max(w, h) * 0.7);
    g.addColorStop(0, "#fef3c7"); g.addColorStop(0.25, "#facc15"); g.addColorStop(0.55, "#f97316");
    g.addColorStop(0.85, "#dc2626"); g.addColorStop(1, "#450a0a");
    doldur(ctx, B, g);
    return [];
  }
  // Kömürleşmiş, çatlak, yanık kenar (önbellek, bir kez): yanık hale, koyu kabuk, düzensiz kabuk parçaları, dışa uzanan
  // kızgın çatlaklar ve ince parlak iç dudak. Taşma payı 6 px (biçim kutuya 7 px içeride durur).
  function lavKenariCiz(ctx, w, h, r, B) {
    doldur(ctx, B, "rgba(20,8,5,0.5)", 0, 0, 6);
    doldur(ctx, B, "#1c0f0b", 0, 0, 4.6);
    doldur(ctx, B, "#33190f", 0, 0, 3.2);
    for (const k of kenarNoktalari(B, 4, 2.4)) {
      const s = 1.4 + r() * 2.4, j = r() * 1.6;
      elips(ctx, k.x + k.nx * j, k.y + k.ny * j, s, s * 0.75, karistir("#3a2016", r() < 0.55 ? "#7a5238" : "#000000", r() * 0.4));
    }
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    for (const k of kenarNoktalari(B, 5, 1.2)) {
      if (r() > 0.2) continue;
      let px = k.x, py = k.y, a = Math.atan2(k.ny, k.nx);
      ctx.strokeStyle = r() < 0.5 ? "rgba(255,118,28,0.75)" : "rgba(255,170,60,0.6)"; ctx.lineWidth = 0.7 + r() * 0.6;
      ctx.beginPath(); ctx.moveTo(px, py);
      for (let i = 0, n = 2 + Math.floor(r() * 2); i < n; i++) { a += (r() - 0.5) * 1.3; const d = 1.2 + r() * 1.8; px += Math.cos(a) * d; py += Math.sin(a) * d; ctx.lineTo(px, py); }
      ctx.stroke();
    }
    hatCiz(ctx, B, "rgba(255,100,20,0.55)", 2.6, 0, 0, 0.1);
    hatCiz(ctx, B, "rgba(255,190,90,0.55)", 0.8, 0, 0, 0);
  }
  // Biçimin y satırındaki iç aralıkları (kenardan "ic" px içeride; yalnız daire ve elips parçaları): kırpmadan çizmek için.
  // Satırdan ±(ic − 1,5) px sapan çizgi de biçimin içinde kalır.
  function satirAraliklari(P, y, ic) {
    const ara = [];
    for (const q of P) {
      if (q.t === "k") continue;
      const ga = q.g ? q.g.A : 0; // LAV3a: gürültü dışa taşan kenarı da güvenli tutar
      const rx = (q.t === "d" ? q.r : q.rx) - ic - ga, ry = (q.t === "d" ? q.r : q.ry) - ic - ga, dy = y - q.y;
      if (rx <= 0 || ry <= 0 || Math.abs(dy) >= ry) continue;
      const yari = rx * Math.sqrt(1 - (dy / ry) * (dy / ry));
      ara.push([q.x - yari, q.x + yari]);
    }
    ara.sort((a, c) => a[0] - c[0]);
    const out = [];
    for (const a of ara) { const son = out[out.length - 1]; if (son && a[0] <= son[1]) son[1] = Math.max(son[1], a[1]); else out.push(a.slice()); }
    return out;
  }
  // Aralıklar boyunca kayan sinüs çizgisi (yol; çağıran stroke eder)
  function sinusYolu(ctx, ox, oy, araliklar, adim, egri) {
    for (const [x0, x1] of araliklar) {
      for (let x = x0, ilk = true; ; x = Math.min(x + adim, x1)) {
        if (ilk) { ctx.moveTo(ox + x, oy + egri(x)); ilk = false; } else ctx.lineTo(ox + x, oy + egri(x));
        if (x >= x1) break;
      }
    }
  }
  // ---------- LAV2: hibrit ateş kuyusu (resim + kod) ----------
  // Resim: an-lav-1..3 karelerinin iç magma bölümü (çapraz karışımla, kare kesmeden) ve doku-lav-1/2 magma dokuları (iki kopya
  // farklı hızda kayıp dönerek akar). Kod: patlayıp sönen kabarcıklar, nefes alan ışıma, kenarda titreyen alev dilleri, yükselen
  // kıvılcım ve kor. Her lavın dizilimi (kabarcık yeri, alev sırası, parçacık kökeni, faz) tohumlu ve lav başına farklıdır;
  // ağır işler (kırpma yolu, kenar resmi, alev ve parçacık parametreleri, sprite'lar) lav başına bir kez kurulur, karede yeni
  // yol ya da gradyan yoktur. Hareketi azalt: kare 1 sabit, akış ve parçacık yok.
  const LAV_KIRP = [0.2, 0.27, 0.6, 0.5]; // kare içi magma bölümü (kayalık kenar ve alev dışarıda): sx, sy, sw, sh oranı
  let _lavSprite, _lavButce = 12;
  function lavSpriteKur() {
    if (_lavSprite !== undefined) return _lavSprite;
    _lavSprite = null;
    try {
      const mk = (w, h, fn) => { const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d"); if (!x) throw new Error("tuval"); fn(x); return c; };
      const yuvarlakGrad = (c0, c1, c2) => (x) => { const g = x.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, c0); g.addColorStop(0.35, c1); g.addColorStop(1, c2); x.fillStyle = g; x.fillRect(0, 0, 32, 32); };
      _lavSprite = {
        kor: mk(32, 32, yuvarlakGrad("rgba(255,250,215,1)", "rgba(255,180,60,0.8)", "rgba(255,90,10,0)")),
        kuvvet: mk(32, 32, yuvarlakGrad("rgba(255,200,90,1)", "rgba(240,90,20,0.65)", "rgba(160,30,0,0)")),
        isi: mk(64, 64, (x) => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, "rgba(255,170,70,1)"); g.addColorStop(0.5, "rgba(255,110,30,0.45)"); g.addColorStop(1, "rgba(255,60,0,0)"); x.fillStyle = g; x.fillRect(0, 0, 64, 64); }),
        // alev dili: alttan sarı-beyaz, ortası turuncu, ucu saydam kırmızı; taban ortada (x 16, y 64)
        // alev dili: eğri, dalgalı kenarlı, tabanı saydam (lavın içinden doğar), ucu yumuşak sönen; kenar gölgeyle yumuşatılır
        alev: mk(32, 64, (x) => {
          x.shadowColor = "rgba(255,120,20,0.9)"; x.shadowBlur = 4;
          const g = x.createLinearGradient(0, 62, 0, 4);
          g.addColorStop(0, "rgba(255,210,110,0)"); g.addColorStop(0.18, "rgba(255,200,90,0.8)"); g.addColorStop(0.55, "rgba(255,120,30,0.6)"); g.addColorStop(1, "rgba(220,40,10,0)");
          x.fillStyle = g; x.beginPath(); x.moveTo(6, 62);
          x.bezierCurveTo(1, 46, 8, 34, 11, 24); x.bezierCurveTo(13, 16, 15, 10, 16, 4);
          x.bezierCurveTo(19, 12, 18, 18, 21, 25); x.bezierCurveTo(26, 36, 31, 46, 26, 62); x.closePath(); x.fill();
          x.shadowBlur = 0;
          const g2 = x.createLinearGradient(0, 62, 0, 22); g2.addColorStop(0, "rgba(255,250,210,0)"); g2.addColorStop(0.3, "rgba(255,245,190,0.7)"); g2.addColorStop(1, "rgba(255,220,110,0)");
          x.fillStyle = g2; x.beginPath(); x.moveTo(11, 62); x.bezierCurveTo(10, 48, 14, 38, 16, 26); x.bezierCurveTo(19, 38, 22, 48, 21, 62); x.closePath(); x.fill();
        }),
      };
      // önceden eğilmiş alev dilleri de burada kurulur: oyun sırasında yeni tuval açılmaz (engel-bicim önbellek ısınması)
      for (let i = -ALEV_EGIM_KADEME; i <= ALEV_EGIM_KADEME; i++) alevEgik(_lavSprite, i * ALEV_EGIM_ADIM);
    } catch (_) { _lavSprite = null; }
    return _lavSprite;
  }
  // Kare çapraz karışımı: u kare cinsinden zaman (kare/sn × sn). Taban kare i0 tam opak, sonraki kare i1 alfa (0..1, yumuşak
  // geçiş; alfa 1'e varınca taban kare i1 olur: kare değişimi sert değil). Saf işlev (denetlenir).
  function lavKarisim(u, n) {
    const t = Math.floor(u), f = u - t, i0 = ((t % n) + n) % n;
    return { i0, i1: (i0 + 1) % n, alfa: f * f * (3 - 2 * f) };
  }
  function lavKarma(a, b, c) {
    let h = Math.imul(a | 0, 0x9e3779b1) ^ Math.imul(b | 0, 0x85ebca6b) ^ Math.imul(c | 0, 0xc2b2ae35);
    h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12;
    return (h >>> 0) / 4294967296;
  }
  // Lav başına bir kez: kırpma yolu (Path2D), kenar noktaları, alev dilleri, kabarcık ve parçacık parametreleri
  function lavDurum(B, x, y, w, h) {
    if (B._lav2) return B._lav2;
    const tohum = (B.tohum >>> 0) || ((Math.imul(Math.round(x), 73856093) ^ Math.imul(Math.round(y), 19349663) ^ 0x9e3779b9) >>> 0);
    const r = engelRastgele((tohum ^ 0x7f4a7c15) >>> 0);
    const L = B._lav2 = { tohum, faz: r() * 40, yol: null, alev: [], kab: [], havuz: [], kaynak: [], kor: [], kenar: null, kenarOlcek: 0 };
    B.__lavFaz = L.faz; // lav başına farklı zaman kayması: bütün kuyular eşzamanlı oynamaz
    try { const yo = new Path2D(); for (const q of B) parcaYolu(yo, q, 0, 0, -0.4); L.yol = yo; } catch (_) { L.yol = null; }
    const kenar = kenarNoktalari(B, 7, 0);
    const yukari = kenar.filter((k) => k.ny < -0.1);
    for (let i = yukari.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [yukari[i], yukari[j]] = [yukari[j], yukari[i]]; }
    for (const k of yukari.slice(0, 10)) L.alev.push({ x: k.x, y: k.y + 2, faz: r() * 6.283, boy: 10 + r() * 15, gen: 5.5 + r() * 4.5, hiz: 2.2 + r() * 2.8, sal: 0.15 + r() * 0.3 });
    L.havuz = icNoktalar(B, w, h, 12, 7, 12, r);
    if (!L.havuz.length) L.havuz = [{ x: w / 2, y: h / 2 }];
    for (let i = 0; i < 5; i++) { const T = 1.7 + r() * 1.7; L.kab.push({ i, T, ph: r() * T * 4, rmax: 2.6 + r() * 3.2 }); }
    L.kaynak = L.havuz.concat(kenar.filter(() => r() < 0.5));
    for (let i = 0; i < 12; i++) {
      const kuvvet = i >= 7, T = kuvvet ? 2 + r() * 1.6 : 0.9 + r() * 0.9;
      L.kor.push({ L: T, ph: r() * T * 6, rise: kuvvet ? 8 + r() * 14 : 18 + r() * 26, drift: (r() - 0.5) * 12, kuvvet });
    }
    return L;
  }
  // Kenar resmi (lav başına, ölçek başına bir kez): biçimin içinde koyu iç gölge ve kenardan içe uzanan kızgın çatlaklar
  function lavKenarResmi(L, B, w, h) {
    const s = engelOlcegi();
    if (L.kenar !== null && L.kenarOlcek === s) return L.kenar;
    tuvalBirak(L.kenar); L.kenar = false; L.kenarOlcek = s;
    try {
      const c = document.createElement("canvas"); c.width = Math.ceil(w * s); c.height = Math.ceil(h * s);
      const x = c.getContext("2d");
      if (!x || !L.yol) return false;
      x.scale(s, s); x.clip(L.yol);
      x.lineJoin = "round"; x.lineCap = "round";
      for (const [kal, a] of [[15, 0.18], [10, 0.26], [5.5, 0.36]]) { x.strokeStyle = `rgba(26,5,0,${a})`; x.lineWidth = kal; x.stroke(L.yol); }
      const r = engelRastgele((L.tohum ^ 0x3c6ef372) >>> 0);
      for (const k of kenarNoktalari(B, 6, -1.2)) {
        if (r() > 0.38) continue;
        let px = k.x, py = k.y, a = Math.atan2(-k.ny, -k.nx);
        x.strokeStyle = r() < 0.5 ? "rgba(255,150,40,0.6)" : "rgba(255,95,20,0.55)"; x.lineWidth = 0.7 + r() * 0.5;
        x.beginPath(); x.moveTo(px, py);
        for (let i = 0, n = 2 + Math.floor(r() * 2); i < n; i++) { a += (r() - 0.5) * 1.2; const d = 1.8 + r() * 2.8; px += Math.cos(a) * d; py += Math.sin(a) * d; x.lineTo(px, py); }
        x.stroke();
      }
      L.kenar = c;
    } catch (_) { L.kenar = false; }
    return L.kenar;
  }
  // Isınma: lavın sprite'ları ve kenar resmi bölüm başında kurulur (gezerken ilk çizimde yeni tuval açılmaz)
  function lavIsit(o) {
    if (!o.bicim) return;
    try { if (lavSpriteKur()) { const L = lavDurum(o.bicim, o.x, o.y, o.w, o.h); lavKenarResmi(L, o.bicim, o.w, o.h); lavIcTuvali(L, o.w, o.h); lavParcaTuvali(L, o.w, o.h); } } catch (_) { /* yedek çizim yolu */ }
    // KMR1: magma deseni kaynağı (desenKaynagi tuval kopyası) da ısınmada kurulur: geri çekilen kamerada lav ilk kez gezerken görüşe giriyordu
    if (typeof desenKaynagi === "function" && typeof gorsel === "function") for (const ad of ["doku-lav-1", "doku-lav-2"]) { const im = gorsel(ad); if (im) desenKaynagi(im); }
  }
  const _lavDesen = {};
  function lavDesen(ctx, ad) {
    const im = typeof gorsel === "function" ? gorsel(ad) : null;
    if (!im) return null;
    const o = _lavDesen[ad];
    if (o && o.im === im) return o.p;
    // TBL1: desen resim öğesinden değil tuval kopyasından (gorsel.js desenKaynagi; resim kaynaklı desen dolgusu Chrome'da çok pahalı)
    let p = null; try { p = ctx.createPattern(typeof desenKaynagi === "function" ? desenKaynagi(im) : im, "repeat"); } catch (_) { p = null; }
    _lavDesen[ad] = { im, p };
    return p;
  }
  // Magma dokusu: pencereyi (0,0,w,h) kaplayan dönen, kayan, ölçekli kopya (desen CTM ile birlikte dönüşür)
  function lavAkis(ctx, desen, w, h, T, olcek, hiz, yon, aciHiz, aci0, alfa, mod) {
    ctx.save();
    ctx.globalCompositeOperation = mod; ctx.globalAlpha = alfa;
    ctx.translate(w / 2, h / 2); ctx.rotate(aci0 + aciHiz * T); ctx.scale(olcek, olcek);
    const vx = Math.cos(yon) * hiz * T / olcek, vy = Math.sin(yon) * hiz * T / olcek, L2 = 90 / olcek;
    ctx.translate(-vx, -vy);
    ctx.fillStyle = desen; ctx.fillRect(vx - L2, vy - L2, 2 * L2, 2 * L2);
    ctx.restore();
  }
  // Lav içi (kırpma çağıranda): koyu taban, kaynayan kareler (çapraz karışım), iki akan magma dokusu, ışıma, kabarcıklar
  function lavIcBoya(ctx, L, w, h, T, n, az, S) {
    ctx.fillStyle = "#6a1708"; ctx.fillRect(0, 0, w, h);
    const kr = lavKarisim(az ? 0 : T * 1.9, n), i0 = kr.i0, sm = kr.alfa;
    const kare = (k) => { const im = typeof gorsel === "function" ? gorsel(`an-lav-${k + 1}`) : null; if (!im) return; const iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height; ctx.drawImage(im, iw * LAV_KIRP[0], ih * LAV_KIRP[1], iw * LAV_KIRP[2], ih * LAV_KIRP[3], 5, 5, w - 10, h - 10); };
    const d1 = lavDesen(ctx, "doku-lav-1"), d2 = lavDesen(ctx, "doku-lav-2");
    const yn = L.tohum % 628 / 100;
    kare(i0); // kaynayan kareler altta; sonraki kare çapraz karışır (kare değişimi sert değil)
    if (sm > 0.004) { ctx.globalAlpha = sm; kare(kr.i1); ctx.globalAlpha = 1; }
    if (d1) lavAkis(ctx, d1, w, h, T, 0.5, 5, yn, 0.045, yn, 0.7, "overlay"); // kabuk ve kızgın çatlaklar: yavaş akar ve döner
    if (d2) lavAkis(ctx, d2, w, h, T, 0.8, 8, yn + 2.4, -0.07, yn * 2, 0.3, "screen"); // ikinci kopya: ters yönde, başka hızda
    if (S) { // nefes alan sıcak ışıma
      ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = az ? 0.16 : 0.16 + 0.1 * Math.sin(T * 1.9);
      ctx.drawImage(S.isi, -w * 0.15, -h * 0.2, w * 1.3, h * 1.4);
    }
    ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1;
    if (!az) { // patlayıp sönen kabarcıklar
      for (const b of L.kab) {
        const v = (T + b.ph) / b.T, c = Math.floor(v), q = v - c, p = L.havuz[Math.floor(lavKarma(L.tohum, b.i, c) * L.havuz.length)];
        if (q < 0.78) {
          const e = q / 0.78, rr = b.rmax * (1 - (1 - e) * (1 - e));
          ctx.fillStyle = "rgba(255,150,40,0.4)"; ctx.beginPath(); ctx.arc(p.x, p.y, rr, 0, 6.2832); ctx.fill();
          ctx.strokeStyle = "rgba(255,225,140,0.9)"; ctx.lineWidth = 0.9; ctx.stroke();
          ctx.fillStyle = "rgba(255,255,255,0.7)"; ctx.beginPath(); ctx.arc(p.x - rr * 0.3, p.y - rr * 0.3, rr * 0.25, 0, 6.2832); ctx.fill();
        } else {
          const e = (q - 0.78) / 0.22;
          ctx.globalAlpha = 1 - e; ctx.strokeStyle = "rgba(255,236,170,0.9)"; ctx.lineWidth = 0.9;
          ctx.beginPath(); ctx.arc(p.x, p.y, b.rmax * (1 + 0.8 * e), 0, 6.2832); ctx.stroke();
          ctx.fillStyle = "rgba(255,240,180,0.5)"; ctx.beginPath(); ctx.arc(p.x, p.y, b.rmax * 0.6 * (1 - e), 0, 6.2832); ctx.fill();
          ctx.globalAlpha = 1;
        }
      }
    }
    ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1;
  }
  // Ara tuval yenileme aralığı (sn): magma yavaş akar (doku 5-8 px/sn, kare karışımı 1,9 kare/sn) → 15 Hz; alev ve kor daha hızlı → 30 Hz
  const LAV_MAGMA_ADIM = 1 / 15, LAV_IC_ADIM = 1 / 30;
  // Ara tuval ve biçim maskesi (lav başına, ölçek başına bir kez)
  function lavIcTuvali(L, w, h) {
    const s = engelOlcegi();
    if (L.ic !== undefined && L.icOlcek === s) return L.ic;
    if (L.ic) { tuvalBirak(L.ic.c); tuvalBirak(L.ic.m); }
    L.ic = null; L.icOlcek = s; L.icT = null;
    try {
      const W = Math.ceil(w * s), H = Math.ceil(h * s);
      const c = document.createElement("canvas"), m = document.createElement("canvas");
      c.width = m.width = W; c.height = m.height = H;
      const mx = m.getContext("2d");
      if (!mx || !c.getContext("2d")) return null;
      mx.scale(s, s); mx.fillStyle = "#fff";
      if (L.yol) mx.fill(L.yol); else mx.fillRect(7, 7, w - 14, h - 14);
      L.ic = { c, m, s };
    } catch (_) { L.ic = null; }
    return L.ic;
  }
  // Önceden eğilmiş alev dili resimleri (kademe 0,06; |k| ≤ 0,72): taban (y 64) sabit, uç k × 64 px kayar
  const ALEV_EGIM_ADIM = 0.06, ALEV_EGIM_KADEME = 12;
  function alevEgik(S, k) {
    if (!S.egik) S.egik = [];
    const i = Math.max(-ALEV_EGIM_KADEME, Math.min(ALEV_EGIM_KADEME, Math.round(k / ALEV_EGIM_ADIM)));
    const j = i + ALEV_EGIM_KADEME;
    if (S.egik[j] !== undefined) return S.egik[j];
    S.egik[j] = null;
    try {
      const kk = i * ALEV_EGIM_ADIM, ek = Math.ceil(64 * Math.abs(kk)), sol = kk > 0 ? ek : 0;
      const c = document.createElement("canvas"); c.width = 32 + ek; c.height = 64;
      const x = c.getContext("2d");
      if (!x) return null;
      // (xs, ys) → (xs + kk × (ys − 64), ys): taban satırı yerinde, uç eğilir
      x.setTransform(1, 0, kk, 1, sol - 64 * kk, 0); x.drawImage(S.alev, 0, 0);
      S.egik[j] = { c, sol };
    } catch (_) { S.egik[j] = null; }
    return S.egik[j];
  }
  // Alev dilleri ve kor (lav yerel koordinatında); K kor sayısı
  function lavParcaBoya(ctx, L, T, az, S, K) {
    ctx.globalCompositeOperation = "lighter";
    for (const a of L.alev) {
      const t1 = az ? 0.5 : Math.sin(T * a.hiz + a.faz) * 0.5 + 0.5, t2 = az ? 0.5 : Math.sin(T * a.hiz * 1.7 + a.faz * 2.1) * 0.5 + 0.5;
      const boy = a.boy * (0.65 + 0.5 * t1), gen = a.gen * (0.85 + 0.3 * t2), sal = az ? 0 : Math.sin(T * a.hiz * 0.6 + a.faz) * a.sal;
      ctx.globalAlpha = 0.45 + 0.4 * t2;
      // Eğim (tabandan yukarı kayma, sal × yükseklik) önceden eğilmiş resimden: eğik dönüşümle örnekleme yazılım çiziminde pahalı.
      // Resim uzayındaki eğim k = sal × (boy / 64) / (2 × gen / 32); kademesi 0,06 (en çok ~1,9 px fark).
      const e = alevEgik(S, sal * boy / (4 * gen)), sx = gen / 16;
      if (e) ctx.drawImage(e.c, a.x - gen - e.sol * sx, a.y + 3 - boy, e.c.width * sx, boy);
      else { ctx.save(); ctx.translate(a.x, a.y + 3); ctx.transform(1, 0, sal, 1, 0, 0); ctx.drawImage(S.alev, -gen, -boy, gen * 2, boy); ctx.restore(); }
    }
    ctx.globalAlpha = 1;
    // --- yükselen kıvılcım ve kor (sayı lav sayısına göre sınırlı) ---
    if (!az) {
      for (let k = 0; k < K; k++) {
        const q = L.kor[k], v = (T + q.ph) / q.L, c = Math.floor(v), e = v - c, src = L.kaynak[Math.floor(lavKarma(L.tohum, k + 31, c) * L.kaynak.length)];
        const a = Math.min(1, e * 8) * Math.pow(1 - e, 1.3), sz = q.kuvvet ? 5.5 * (1 - 0.5 * e) : 3.6 * (1 - 0.4 * e);
        const px = src.x + q.drift * e + Math.sin(e * 5 + q.ph) * 2.2, py = src.y - q.rise * Math.pow(e, 0.8);
        ctx.globalAlpha = a * 0.9;
        ctx.drawImage(q.kuvvet ? S.kuvvet : S.kor, px - sz / 2, py - sz / 2, sz, sz);
      }
    }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";
  }
  // Toplamsal katman payı: alev dili (boy ≤ ~29 px, eğim ≤ ~13 px), kor (≤ ~47 px yükselir, ±9 px savrulur)
  const LAV_PAY_X = 28, LAV_PAY_UST = 52, LAV_PAY_ALT = 8;
  function lavParcaTuvali(L, w, h) {
    const s = engelOlcegi();
    if (L.pk !== undefined && L.pkOlcek === s) return L.pk;
    if (L.pk) tuvalBirak(L.pk.c);
    L.pk = null; L.pkOlcek = s; L.pkT = null;
    try {
      const c = document.createElement("canvas");
      c.width = Math.ceil((w + 2 * LAV_PAY_X) * s); c.height = Math.ceil((h + LAV_PAY_UST + LAV_PAY_ALT) * s);
      if (!c.getContext("2d")) return null;
      L.pk = { c, s };
    } catch (_) { L.pk = null; }
    return L.pk;
  }
  function lavHibrit(ctx, x, y, w, h, B, n) {
    const L = lavDurum(B, x, y, w, h), az = typeof animAzHareket === "function" && animAzHareket();
    const T = az ? 0 : performance.now() / 1000 + L.faz;
    const S = lavSpriteKur();
    // --- iç magma: lav başına ara tuvalde boyanır, biçim maskesiyle bir kez kırpılır, ana tuvale tek resim olarak basılır.
    // Karmaşık kırpma yolu altında doğrudan boyamak (kare karışımı, iki akan doku, ışıma, kabarcık) yazılım çiziminde
    // ekrandaki tek lav için kare başına ~1,4 ms tutuyordu (PERF1). İç akış yavaş olduğundan ara tuval en çok 15 Hz yenilenir.
    const ic = lavIcTuvali(L, w, h);
    if (ic && (L.icT === null || (az ? L.icT !== 0 : Math.abs(T - L.icT) >= LAV_MAGMA_ADIM))) {
      const cx = ic.c.getContext("2d");
      cx.setTransform(1, 0, 0, 1, 0, 0); cx.globalCompositeOperation = "source-over"; cx.globalAlpha = 1; cx.clearRect(0, 0, ic.c.width, ic.c.height);
      cx.setTransform(ic.s, 0, 0, ic.s, 0, 0);
      lavIcBoya(cx, L, w, h, T, n, az, S);
      cx.setTransform(1, 0, 0, 1, 0, 0); cx.globalCompositeOperation = "destination-in"; cx.drawImage(ic.m, 0, 0);
      cx.globalCompositeOperation = "source-over";
      // iç gölge ve kenar çatlakları (hazır resim, biçimin içinde) ara tuvale eklenir: karede ayrı basılmaz
      const kn = lavKenarResmi(L, B, w, h);
      if (kn) cx.drawImage(kn, 0, 0, ic.c.width, ic.c.height);
      L.icT = az ? 0 : T;
    }
    // Ara tuvaller piksele hizalı ve tam boyutta basılır (bas): kesirli konumda süzgeçli örnekleme yazılım çiziminde pahalı
    if (ic) bas(ctx, ic.c, x, y, w, h);
    ctx.save(); ctx.translate(x, y);
    if (!ic) {
      ctx.save();
      if (L.yol) ctx.clip(L.yol); else { ctx.beginPath(); ctx.rect(7, 7, w - 14, h - 14); ctx.clip(); }
      lavIcBoya(ctx, L, w, h, T, n, az, S);
      ctx.restore();
      // --- iç gölge ve kenar çatlakları (hazır resim) ---
      const kn = lavKenarResmi(L, B, w, h);
      if (kn) ctx.drawImage(kn, 0, 0, w, h);
    }
    // --- kenarda titreyen alev dilleri, yükselen kıvılcım ve kor (sayı ekrandaki lav sayısına göre sınırlı): toplamsal katman.
    // 22 küçük çizim yerine ara tuvalde (saydam üstüne "lighter") toplanıp ana tuvale tek "lighter" çizimiyle basılır; toplama
    // birleşmeli olduğundan sonuç tek tek basmakla aynıdır. Yazılım çiziminde çağrı başına yük (~5 µs) baskın; en çok 30 Hz yenilenir.
    let pkCiz = null;
    if (S) {
      const K = az ? 0 : Math.min(_lavButce, L.kor.length);
      const pk = lavParcaTuvali(L, w, h);
      if (pk) {
        if (L.pkT === null || L.pkK !== K || (az ? L.pkT !== 0 : Math.abs(T - L.pkT) >= LAV_IC_ADIM)) {
          const cx = pk.c.getContext("2d");
          cx.setTransform(1, 0, 0, 1, 0, 0); cx.globalCompositeOperation = "source-over"; cx.globalAlpha = 1; cx.clearRect(0, 0, pk.c.width, pk.c.height);
          cx.setTransform(pk.s, 0, 0, pk.s, LAV_PAY_X * pk.s, LAV_PAY_UST * pk.s);
          lavParcaBoya(cx, L, T, az, S, K);
          cx.setTransform(1, 0, 0, 1, 0, 0);
          L.pkT = az ? 0 : T; L.pkK = K;
        }
        pkCiz = pk;
      } else lavParcaBoya(ctx, L, T, az, S, K);
    }
    ctx.restore();
    if (pkCiz) {
      ctx.globalCompositeOperation = "lighter";
      bas(ctx, pkCiz.c, x - LAV_PAY_X, y - LAV_PAY_UST, w + 2 * LAV_PAY_X, h + LAV_PAY_UST + LAV_PAY_ALT);
      ctx.globalCompositeOperation = "source-over";
    }
  }
  function lavCanli(ctx, x, y, w, h, B) {
    // ChatGPT lav kareleri hazırsa hibrit çizim (resim + kod); biçim yoksa dikdörtgene sığdırılmış kare; hiçbiri yoksa kod lavı
    const n = typeof animHazir === "function" ? animHazir("lav") : 0;
    if (n >= 3 && B) { lavHibrit(ctx, x, y, w, h, B, n); return; }
    if (n >= 3 && typeof animCiz === "function") { const kare = typeof animDongu === "function" ? animDongu("lav", performance.now() / 1000, 4) : 1; if (kare) { animCiz(ctx, "lav", animAzHareket() ? 1 : kare, x, y, w, h); return; } }
    const simdi = performance.now(), t = simdi / 300;
    const satirlar = (B && B._catlaklar) || [0, 1, 2, 3].map((k) => {
      const yy = 12 + k * (h - 24) / 4;
      return [k, yy, B ? satirAraliklari(B, yy, 6) : [[4, w - 4]]];
    });
    if (B) B._catlaklar = satirlar;
    ctx.strokeStyle = "rgba(254, 240, 138, 0.85)";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    for (const [k, yy, araliklar] of satirlar) sinusYolu(ctx, x, y + yy, araliklar, 6, (col) => Math.sin((col + t * 60 + k * 30) / 14) * 4);
    ctx.stroke();
    ctx.fillStyle = "rgba(255, 250, 200, 0.95)";
    ctx.strokeStyle = "rgba(254, 215, 170, 0.7)"; ctx.lineWidth = 1;
    for (let i = 0; i < 9; i++) {
      const bx = 6 + ((i * 47 + t * 22) % (w - 12));
      const by = h - 10 - ((i * 31 + t * 18) % (h - 18));
      const br = 2.2 + ((i + Math.floor(t)) % 4) * 0.7;
      if (B && engelUzaklik(B, bx, by) > -(br + 3)) continue;
      ctx.beginPath(); ctx.arc(x + bx, y + by, br, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(x + bx, y + by, br + 2, 0, Math.PI * 2); ctx.stroke();
    }
    const boy = Math.min(20, Math.min(w, h) / 4), titre = 1 + Math.sin(simdi / 120) * 0.08;
    ctx.save(); ctx.font = `${boy}px sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; // yazı ayarı sızmasın
    ctx.translate(x + w / 2, y + h / 2); ctx.scale(titre, titre); ctx.fillText("🔥", 0, 0); ctx.restore();
  }
  // Lavın üst hattından yükselen alev dilleri (her karede; uçlar engelde saklı, salınım tohumlu)
  const ALEV_RENKLERI = [["rgba(249,115,22,0.75)", 1], ["rgba(250,204,21,0.8)", 0.6]];
  function alevler(ctx, o, zaman) {
    const uclar = o._alevUclari || (o._alevUclari = kenarNoktalari(o.bicim, 11, 0).filter((k) => k.ny < -0.35));
    // Alev başına tohumlu (faz, boy, genişlik) bir kez hesaplanır; her karede rastgele üretici kurulmaz
    let par = o._alevPar;
    if (!par || par.length !== uclar.length * 3) {
      const r = engelRastgele(o.tohum);
      par = o._alevPar = [];
      for (let i = 0; i < uclar.length; i++) par.push(r() * 6.28, 12 + r() * 12, 5 + r() * 3);
    }
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    for (let ai = 0; ai < uclar.length; ai++) {
      const k = uclar[ai];
      const faz = par[ai * 3], boy = par[ai * 3 + 1], gen = par[ai * 3 + 2];
      const t = Math.sin(zaman * 4 + faz) * 0.5 + 0.5, b = boy * (0.7 + t * 0.5), sal = Math.sin(zaman * 3 + faz) * 3;
      for (const [renk, oran] of ALEV_RENKLERI) {
        const x = o.x + k.x, y = o.y + k.y + 3, g2 = gen * oran, b2 = b * oran;
        ctx.fillStyle = renk; ctx.beginPath(); ctx.moveTo(x - g2, y);
        ctx.quadraticCurveTo(x - g2 * 0.9, y - b2 * 0.55, x + sal * oran, y - b2);
        ctx.quadraticCurveTo(x + g2 * 0.9, y - b2 * 0.55, x + g2, y);
        ctx.closePath(); ctx.fill();
      }
    }
    ctx.restore();
  }
  // Suyun içinde kayan dalgalar (eski drawWater'ın dalgaları): her satırda biçimin 4 px içindeki aralıklara, kırpmasız.
  // Satırlar ve evre dünya koordinatında: kesişen göllerin dalgaları birbirinin devamıdır.
  function dalgalar(ctx, o, zaman) {
    if (!o._dalgalar) {
      o._dalgalar = [];
      for (let y = Math.ceil((o.y + 10) / 14) * 14; y < o.y + o.h - 4; y += 14) o._dalgalar.push([y - o.y, satirAraliklari(o.bicim, y - o.y, 4)]);
    }
    // LAV3b: satır başına tohumlu genlik, evre, hız, dalga boyu ve saydamlık (14 px aralıklı aynı satırlar yerine doğal dalgalanma).
    // Tohum dünya satırından (y) türer: kesişen göllerin dalgaları yine birbirinin devamıdır. Az hareket: dalga durur.
    const az = typeof animAzHareket === "function" && animAzHareket();
    ctx.lineWidth = 1.5;
    for (const [satir, araliklar] of o._dalgalar) { // satır satır: ince yolların taranması tek büyük yoldan ucuz
      const D = dalgaSatiri(o.y + satir), ox = o.x;
      const tt = az ? 0 : zaman * D.hiz;
      ctx.strokeStyle = D.renk;
      ctx.beginPath(); sinusYolu(ctx, o.x, o.y + satir, araliklar, 8, (x) => Math.sin((ox + x) / D.boy + tt + D.faz) * D.gen + Math.sin((ox + x) / (D.boy * 0.43) - tt * 1.7 + D.faz * 2) * D.gen * 0.22); ctx.stroke();
    }
  }
  // Dünya satırı y'nin dalga parametreleri (karma; önbellekli, satır sayısı sınırlı değil ama küçük): gen px, boy px, hiz rad/sn, faz rad
  const _dalgaOnb = new Map();
  function dalgaSatiri(y) {
    const a = Math.round(y);
    let D = _dalgaOnb.get(a);
    if (D) return D;
    const r1 = lavKarma(a, 11, 3), r2 = lavKarma(a, 23, 7), r3 = lavKarma(a, 37, 5), r4 = lavKarma(a, 51, 9);
    D = { gen: 1.2 + r1 * 2.3, boy: 16 + r2 * 14, hiz: (0.55 + r3 * 0.95) * (lavKarma(a, 5, 1) < 0.5 ? -1 : 1) * 2.5 * 0.45, faz: r4 * 6.283, renk: `rgba(255,255,255,${(0.24 + r3 * 0.2).toFixed(2)})` };
    if (_dalgaOnb.size > 4000) _dalgaOnb.clear();
    _dalgaOnb.set(a, D);
    return D;
  }

  // ---------- canlı katman: ressamların bıraktığı noktalara her karede küçük şekiller ----------
  // (ctx, x, y, zaman, n, k): x, y dünya koordinatı; zaman saniye; n [0,1) noktanın evresi; k noktanın kaydı
  // Canlı süsün ChatGPT resmi varsa, bugünkü titreme/süzülme dönüşüm olarak uygulanıp çizilir
  function canliResim(ctx, ad, x, y, boy, sc = 1, dx = 0, dy = 0) {
    const im = typeof gorsel === "function" ? gorsel("canli-" + ad) : null;
    if (!im) return false;
    ctx.save();
    ctx.translate(x + dx, y + dy);
    ctx.scale(sc, sc);
    resmiKutuyaCiz(ctx, im, -boy / 2, -boy / 2, boy, boy);
    ctx.restore();
    return true;
  }

  const ENGEL_CANLI = {
    // mum alevi titrer (x, y mumun üstü)
    mum(ctx, x, y, zaman, n) {
      const t = 1 + Math.sin(zaman * 13 + n * 40) * 0.12 + Math.sin(zaman * 7.3 + n * 9) * 0.08;
      if (canliResim(ctx, "mum", x, y - 11, 13, t, 0, -(t - 1) * 4)) return;
      elips(ctx, x, y - 11, 5.5 * t, 6.5 * t, "rgba(251, 191, 36, 0.22)");
      elips(ctx, x, y - 11 - (t - 1) * 4, 2 * t, 3.5 * t, "#fde047");
      elips(ctx, x, y - 10, 0.9, 1.4, "#fffbeb");
    },
    // kovukta parlayan gözler: 3 sn'de bir 150 ms kırpar
    goz(ctx, x, y, zaman, n, k) {
      const ara = (k && k.ara) || 2.2, rr = (k && k.rr) || 1.5;
      if (canliResim(ctx, "goz", x, y, 10 + rr * 2)) return;
      if ((zaman + n * 3) % 3 < 0.15) {
        ctx.strokeStyle = "#fde047"; ctx.lineWidth = 1; ctx.lineCap = "round"; ctx.beginPath();
        ctx.moveTo(x - ara - rr, y); ctx.lineTo(x - ara + rr, y); ctx.moveTo(x + ara - rr, y); ctx.lineTo(x + ara + rr, y); ctx.stroke();
        return;
      }
      elips(ctx, x - ara, y, rr * 2.3, rr * 2.3, "rgba(253, 224, 71, 0.2)"); elips(ctx, x + ara, y, rr * 2.3, rr * 2.3, "rgba(253, 224, 71, 0.2)");
      gozler(ctx, x, y, ara, rr, "#fde047");
    },
    // kristal ve buz parıltısı: dört kollu yıldız belirip kaybolur
    parilti(ctx, x, y, zaman, n) {
      const a = Math.sin(zaman * 2.2 + n * 6.283);
      if (canliResim(ctx, "parilti", x, y, 10, 0.6 + Math.max(0, a) * 0.8)) return;
      if (a < 0.08) return;
      const s = 2 + a * 3.5, eski = ctx.globalAlpha;
      ctx.globalAlpha = eski * a;
      elips(ctx, x, y, s, s, "rgba(165, 243, 252, 0.3)");
      ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.moveTo(x, y - s * 1.4);
      ctx.quadraticCurveTo(x, y, x + s * 1.4, y); ctx.quadraticCurveTo(x, y, x, y + s * 1.4);
      ctx.quadraticCurveTo(x, y, x - s * 1.4, y); ctx.quadraticCurveTo(x, y, x, y - s * 1.4); ctx.fill();
      ctx.globalAlpha = eski;
    },
    // sıcak su buharı: kabarcıklar yükselip söner
    buhar(ctx, x, y, zaman, n) {
      if (canliResim(ctx, "buhar", x, y - 8, 12, 1, Math.sin(zaman * 3 + n * 9) * 2)) return;
      const eski = ctx.globalAlpha;
      for (const k of [0, 0.5]) {
        const t = (zaman * 0.55 + n + k) % 1;
        ctx.globalAlpha = eski * (1 - t) * 0.7;
        elips(ctx, x + Math.sin(t * 6 + n * 9) * 2, y - t * 16, 2 + t * 3, 2 + t * 3, "rgba(255, 255, 255, 0.85)");
      }
      ctx.globalAlpha = eski;
    },
    // gülen alev ruhu: titreyen alev, iki göz ve gülümseme
    alevruhu(ctx, x, y, zaman, n) {
      const t = 1 + Math.sin(zaman * 9 + n * 30) * 0.08, sal = Math.sin(zaman * 5 + n * 12) * 1.5, h = 15 * t, g = 6.5;
      if (canliResim(ctx, "alevruhu", x, y - h * 0.4, 16, t, sal)) return;
      elips(ctx, x, y - h * 0.4, g * 1.8, h * 0.75, "rgba(249, 115, 22, 0.2)");
      for (const [renk, o] of [["#f97316", 1], ["#facc15", 0.62]]) {
        ctx.fillStyle = renk; ctx.beginPath(); ctx.moveTo(x - g * o, y);
        ctx.quadraticCurveTo(x - g * o * 1.1, y - h * o * 0.55, x + sal * o, y - h * o);
        ctx.quadraticCurveTo(x + g * o * 1.1, y - h * o * 0.55, x + g * o, y);
        ctx.quadraticCurveTo(x, y + g * 0.45 * o, x - g * o, y); ctx.fill();
      }
      elips(ctx, x - 2, y - h * 0.32, 0.9, 1.2, "#7c2d12"); elips(ctx, x + 2, y - h * 0.32, 0.9, 1.2, "#7c2d12");
      ctx.strokeStyle = "#7c2d12"; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.arc(x, y - h * 0.24, 2, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    },
    // istasyon ve UFO ışıkları: yanıp söner (k.renk)
    isik(ctx, x, y, zaman, n, k) {
      const renk = (k && k.renk) || "#22d3ee";
      if ((zaman * 0.8 + n) % 1 < 0.45) { elips(ctx, x, y, 2, 2, "rgba(255,255,255,0.25)"); return; }
      elips(ctx, x, y, 5.5, 5.5, renk + "40");
      elips(ctx, x, y, 2.4, 2.4, renk);
      elips(ctx, x - 0.7, y - 0.7, 0.9, 0.9, "#ffffff");
    },
    // havuzda yıldız yansıması: küçük beş kollu yıldız göz kırpar
    yildiz(ctx, x, y, zaman, n) {
      const a = 0.5 + 0.5 * Math.sin(zaman * 2.8 + n * 6.283);
      const s = 1.6 + a * 2, eski = ctx.globalAlpha;
      ctx.globalAlpha = eski * (0.3 + a * 0.7);
      if (susBas(ctx, "gol-sus-yildiz", x, y, 7 + a * 7, "orta")) { ctx.globalAlpha = eski; return; } // ChatGPT yıldız parıltısı
      ctx.fillStyle = "#fef9c3"; ctx.beginPath();
      for (let i = 0; i < 10; i++) { const b = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? s * 0.42 : s; ctx.lineTo(x + Math.cos(b) * rr, y + Math.sin(b) * rr); }
      ctx.closePath(); ctx.fill();
      ctx.globalAlpha = eski;
    },
    // ateş böceği: sinüsle parlar, hafifçe süzülür
    atesbocegi(ctx, x, y, zaman, n) {
      const a = 0.5 + 0.5 * Math.sin(zaman * 2.6 + n * 6.283), dx = Math.sin(zaman * 0.9 + n * 11) * 2.5, dy = Math.cos(zaman * 1.1 + n * 7) * 2;
      if (canliResim(ctx, "atesbocegi", x, y, 9, 0.7 + a * 0.5, dx, dy)) return;
      const eski = ctx.globalAlpha;
      ctx.globalAlpha = eski * (0.25 + a * 0.75);
      elips(ctx, x + dx, y + dy, 5, 5, "rgba(190, 242, 100, 0.3)");
      elips(ctx, x + dx, y + dy, 1.7, 1.7, "#ecfccb");
      ctx.globalAlpha = eski;
    },
  };

  // ---------- önbellek ----------
  // Önbellek ölçeği: ekran çözünürlüğü × tablet yakınlaştırması, en çok 2 (bellek)
  function engelOlcegi() {
    const vs = (typeof game !== "undefined" && (game.eskiOlcek || game.viewScale)) || 1; // KMR1: kamera geri çekilse de engel önbelleği eski netlikte
    // GPU1: çözünürlük koruması katı (game.js cizimDpr): yavaş boyayan cihazda önbellekler de ana tuvalle aynı ölçeğe iner
    const dpr = typeof window.cizimDpr === "function" ? window.cizimDpr() : Math.min(window.devicePixelRatio || 1, 2);
    return Math.min(dpr * vs, 2);
  }
  // GPU1: önbellek tuvali bırakılırken belleği hemen geri verilir (boyut 0). Çöp toplayıcı beklenirse eski bölümün
  // onlarca MB'lık tuvalleri yenileriyle birlikte yaşar; tarayıcı tuval belleği sınırına dayanınca yeni kurulan tuvali
  // (en kötüsü ana tuvali) ekran kartı yerine işlemcide boyar ve kare 35-80 ms'ye çıkar.
  function tuvalBirak(c) {
    if (c && c.width) { try { c.width = 0; c.height = 0; } catch (_) { /* yoksay */ } }
  }
  function engelTuvalBirak(o) {
    const R = o._resim;
    if (R) { tuvalBirak(R.c); tuvalBirak(R.ic); tuvalBirak(R.serit); if (R.parcalar) for (const c of R.parcalar.values()) tuvalBirak(c); }
    if (o._parlama) { tuvalBirak(o._parlama); o._parlama = null; o._parlamaOlcek = 0; }
    const L2 = o.bicim && o.bicim._lav2; if (L2 && L2.kenar) { tuvalBirak(L2.kenar); L2.kenar = null; }
    if (L2 && L2.ic) { tuvalBirak(L2.ic.c); tuvalBirak(L2.ic.m); L2.ic = undefined; }
    if (L2 && L2.pk) { tuvalBirak(L2.pk.c); L2.pk = undefined; }
    o._resim = null;
  }
  // Bölüm yeniden kurulmadan önce (game.js buildWallsAdim, startGame): eldeki bütün engel önbellekleri bırakılır
  function engelTuvalleriBirak() {
    if (typeof game === "undefined" || !game) return;
    for (const l of [game.walls || [], game.waters || [], game.spikes || [], game.lavas || []]) for (const o of l) { engelTuvalBirak(o); o._olcek = 0; o._isinma = 0; }
    _isinmaTamam = 0;
  }
  function yedekRessam(ctx, w, h, r, p, B) { doldur(ctx, B, "#475569"); return []; }
  // ---------- ChatGPT engel resimleri (TEM1) ----------
  // Biçim ve çarpışma değişmez: önce çarpışma biçimi koyu palet rengiyle doldurulur (hiçbir çarpışma pikseli boş kalmaz),
  // sonra resim yalnız biçimin içine kırpılarak çizilir. Resim yoksa bugünkü kod ressamı çalışır.
  const engelGorsel = (k) => (typeof gorsel === "function" ? gorsel(k) : null);
  function engelKoyuRenk(p) {
    p = p || {};
    return p.duvarKoyu || p.koyu || p.bazalt || p.tas || p.tahta || p.toprak || p.cim || p.metal || "#334155";
  }
  // Resmi kutuya "cover" sığdırır (oran korunur, kutu taşarsa kırpma zaten biçimdir)
  function resimKapak(ctx, im, x, y, w, h) {
    const iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height;
    if (!(iw > 0 && ih > 0)) return;
    const o = Math.max(w / iw, h / ih), dw = iw * o, dh = ih * o;
    ctx.drawImage(im, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
  }
  // Duvar: resim dönmez, kırpılmaz; tamamı görünür, en-boy oranı korunur, taban yerde.
  // Yatayda parçalar yan yana (en çok ±%15 esnetme), dikeyde yukarıdan aşağı ~%30 örtüşerek yığılır.
  // FIX4: kulenin ayağı (resmin alt %30'u) çarpışma kutusunun içinde kalır: dikeyde üst kule aşağı iner, yatayda kuleler içeri
  // alınır, sığmazsa ortada tek kule. Çizilen kule dikdörtgenleri B._duvarYerlesim'e yazılır (örtme solması bunlara bakar).
  const KULE_AYAK = 0.3;
  function duvarResmi(ctx, w, h, p, B, duvarK, kuleK, dikeyK) {
    B._duvarYerlesim = { kuleler: [], kutu: [0, 0, w, h] };
    const d = B.derinlik || 0;
    doldur(ctx, B, "rgba(0,0,0,0.25)");
    if (d) doldur(ctx, B, "rgba(0,0,0,0.25)", 0, d);
    if (h >= 1.3 * w && dikeyK && dikeyDuvarResmi(ctx, w, h, engelGorsel(dikeyK))) return [];
    const im = engelGorsel(duvarK);
    if (!im) return [];
    const iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height;
    if (!(iw > 0 && ih > 0)) return [];
    const ar = iw / ih, dikey = h >= 1.3 * w, yatay = w >= 1.3 * h;
    let tasan = null;
    if (yatay) {
      const kh = Math.max(4, h), temel = Math.max(4, kh * ar);
      const lor = Math.ceil(w / temel / 1.15 - 1e-9), hir = Math.floor(w / temel / 0.85 + 1e-9);
      let n = Math.max(1, Math.round(w / temel));
      if (hir >= Math.max(1, lor)) n = Math.min(Math.max(n, Math.max(1, lor)), hir);
      const pw = w / n;
      for (let i = 0; i < n; i++) ctx.drawImage(im, i * pw, 0, pw, kh);
    } else {
      const pw = Math.max(4, w), ph = Math.max(4, pw * ih / iw), adim = ph * 0.7;
      if (ph >= h) {
        ctx.drawImage(im, 0, h - ph, pw, ph);
        tasan = [0, h - ph, pw, ph];
      } else {
        let y = 0;
        ctx.drawImage(im, 0, y, pw, ph);
        while (y + ph < h - 0.5) { y = Math.min(y + adim, h - ph); ctx.drawImage(im, 0, y, pw, ph); if (y >= h - ph - 1e-6) break; }
      }
    }
    const kim = engelGorsel(kuleK);
    if (kim) {
      const ki = kim.naturalWidth || kim.width, kj = kim.naturalHeight || kim.height;
      if (ki > 0 && kj > 0) {
        const kalin = dikey ? w : h, kh = Math.max(8, kalin * 1.6), kw = kh * ki / kj;
        let uclar;
        if (dikey) {
          // TTR1: kısa dikey duvarda iki kule üst üste biniyor, aynı kulenin kopyası gibi duruyordu: yer yoksa yalnız alttaki
          const ust = Math.min(h, kh * KULE_AYAK);
          uclar = h - ust < kh ? [[w / 2, h]] : [[w / 2, ust], [w / 2, h]];
        } else {
          const ic = kw / 2;
          if (w < kw * 1.5) uclar = [[w / 2, h]];
          else uclar = [[ic, h], [w - ic, h]];
        }
        for (const [x, y] of uclar) {
          ctx.drawImage(kim, x - kw / 2, y - kh, kw, kh);
          B._duvarYerlesim.kuleler.push([x - kw / 2, y - kh, kw, kh]);
        }
      }
    }
    let x0 = 0, y0 = 0, x1 = w, y1 = h;
    if (tasan) {
      if (tasan[1] < y0) y0 = tasan[1];
      if (tasan[1] + tasan[3] > y1) y1 = tasan[1] + tasan[3];
    }
    const kl = B._duvarYerlesim.kuleler;
    for (let i = 0; i < kl.length; i++) {
      const k = kl[i];
      if (k[0] < x0) x0 = k[0];
      if (k[1] < y0) y0 = k[1];
      if (k[0] + k[2] > x1) x1 = k[0] + k[2];
      if (k[1] + k[3] > y1) y1 = k[1] + k[3];
    }
    B._duvarYerlesim.kutu = [x0, y0, x1 - x0, y1 - y0];
    return [];
  }
  // K18 dikey duvar: resim genişliğe ölçeklenir, tek parça çizilir; kutu resimden uzunsa üç dilim (üst başlık, ortadaki
  // taş/kütük bandı yinelenir, alt taban). Dilimler kaynak dikdörtgeniyle çizilir (ek yeri çizgisi olmaz), taban yerde.
  const DIKEY_UST = 0.28, DIKEY_ALT = 0.22;
  function dikeyDuvarResmi(ctx, w, h, im) {
    if (!im) return false;
    const iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height;
    if (!(iw > 0 && ih > 0)) return false;
    const o = w / iw, tam = ih * o;
    if (h <= tam * 1.2) { ctx.drawImage(im, 0, 0, iw, ih, 0, 0, w, h); return true; } // en çok %20 esnetme
    const ustK = ih * DIKEY_UST, altK = ih * DIKEY_ALT, ortK = ih - ustK - altK;
    const ustH = ustK * o, altH = altK * o, ortH = ortK * o, araH = h - ustH - altH;
    const n = Math.max(1, Math.round(araH / ortH)), parca = araH / n; // bant en çok ~%30 esner, yarım bant kalmaz
    for (let i = 0; i < n; i++) ctx.drawImage(im, 0, ustK, iw, ortK, 0, ustH + i * parca - 0.5, w, parca + 1);
    ctx.drawImage(im, 0, ih - altK, iw, altK, 0, h - altH, w, altH);
    ctx.drawImage(im, 0, 0, iw, ustK, 0, 0, w, ustH);
    return true;
  }
  // Harita sınırı: yatayda kusursuz şerit; dikey sınırda 90° döndür
  function sinirResmi(ctx, w, h, p, B, k) {
    doldur(ctx, B, engelKoyuRenk(p));
    const im = engelGorsel(k);
    if (!im) return [];
    const iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height;
    if (!(iw > 0 && ih > 0)) return [];
    const ar = iw / ih, dikey = B.yon === "sol" || B.yon === "sag";
    kirp(ctx, B, () => {
      if (!dikey) {
        const kh = h, kw = Math.max(4, kh * ar);
        for (let x = -kw; x < w + kw; x += kw) ctx.drawImage(im, x, 0, kw, kh);
      } else {
        ctx.save(); ctx.translate(w, 0); ctx.rotate(Math.PI / 2);
        const ph = w, pw = Math.max(4, ph * ar);
        for (let y = -pw; y < h + pw; y += pw) ctx.drawImage(im, y, 0, pw, ph);
        ctx.restore();
      }
    });
    return [];
  }
  // Obje resminin avcıya göre hedef ÇİZİM yüksekliği (dünya birimi; avcı ~68 birim, 1 m ~ 52 birim): ayçiçeği ~1,2 avcı boyu,
  // telefon kulübesi ~1,9, anıtlar 3 avcıya kadar. objeKutusuUydur kutuyu bu boyu aşmayacak biçimde küçültür (BOY1).
  // Sabit tablo (yüklenen resme bakılmaz, her cihazda aynı).
  const OBJE_HEDEF_BOY = {
    "tema1-obje1": 75, "tema1-obje2": 68, "tema2-obje1": 82, "tema2-obje2": 150,
    "tema3-obje1": 109, "tema3-obje2": 109, "tema4-obje1": 82, "tema4-obje2": 109,
    "tema5-obje1": 95, "tema5-obje2": 95, "tema6-obje1": 88, "tema6-obje2": 95,
    "ulke-AF-1": 122, "ulke-AF-2": 122, "ulke-AO-1": 136, "ulke-AO-2": 61,
    "ulke-AR-1": 136, "ulke-AR-2": 177, "ulke-BD-1": 95, "ulke-BD-2": 122,
    "ulke-BR-1": 150, "ulke-BR-2": 163, "ulke-CA-1": 150, "ulke-CA-2": 88,
    "ulke-CD-1": 122, "ulke-CD-2": 82, "ulke-CI-1": 122, "ulke-CI-2": 150,
    "ulke-CN-1": 102, "ulke-CN-2": 109, "ulke-CO-1": 163, "ulke-CO-2": 177,
    "ulke-DE-1": 82, "ulke-DE-2": 177, "ulke-DZ-1": 109, "ulke-DZ-2": 136,
    "ulke-EG-1": 204, "ulke-EG-2": 109, "ulke-ES-1": 177, "ulke-ES-2": 163,
    "ulke-ET-1": 204, "ulke-ET-2": 75, "ulke-FR-1": 218, "ulke-FR-2": 68,
    "ulke-GB-1": 129, "ulke-GB-2": 218, "ulke-GH-1": 95, "ulke-GH-2": 163,
    "ulke-ID-1": 68, "ulke-ID-2": 109, "ulke-IN-1": 204, "ulke-IN-2": 122,
    "ulke-IQ-1": 122, "ulke-IQ-2": 177, "ulke-IR-1": 109, "ulke-IR-2": 190,
    "ulke-IT-1": 204, "ulke-IT-2": 163, "ulke-JP-1": 150, "ulke-JP-2": 136,
    "ulke-KE-1": 190, "ulke-KE-2": 88, "ulke-KR-1": 150, "ulke-KR-2": 75,
    "ulke-MA-1": 177, "ulke-MA-2": 122, "ulke-MG-1": 190, "ulke-MG-2": 68,
    "ulke-MM-1": 102, "ulke-MM-2": 88, "ulke-MX-1": 122, "ulke-MX-2": 61,
    "ulke-MY-1": 218, "ulke-MY-2": 61, "ulke-MZ-1": 109, "ulke-MZ-2": 122,
    "ulke-NG-1": 163, "ulke-NG-2": 75, "ulke-PE-1": 177, "ulke-PE-2": 95,
    "ulke-PH-1": 122, "ulke-PH-2": 109, "ulke-PK-1": 129, "ulke-PK-2": 122,
    "ulke-PL-1": 150, "ulke-PL-2": 150, "ulke-PS-1": 122, "ulke-PS-2": 82,
    "ulke-RU-1": 82, "ulke-RU-2": 150, "ulke-SA-1": 163, "ulke-SA-2": 177,
    "ulke-SD-1": 177, "ulke-SD-2": 122, "ulke-TH-1": 88, "ulke-TH-2": 95,
    "ulke-TR-1": 177, "ulke-TR-2": 61, "ulke-TZ-1": 122, "ulke-TZ-2": 136,
    "ulke-UA-1": 82, "ulke-UA-2": 136, "ulke-UG-1": 88, "ulke-UG-2": 136,
    "ulke-US-1": 218, "ulke-US-2": 122, "ulke-UZ-1": 122, "ulke-UZ-2": 116,
    "ulke-VN-1": 136, "ulke-VN-2": 122, "ulke-YE-1": 150, "ulke-YE-2": 190,
    "ulke-ZA-1": 122, "ulke-ZA-2": 61,
  };
  // YAP-P: ünlü yapıların (yapi-XX-n) hedef boyları yapilar.js'ten (betikle üretilir) gelir; tavan kuralı aynı tablodan işler
  if (typeof YAPI_HEDEF_BOY === "object" && YAPI_HEDEF_BOY) Object.assign(OBJE_HEDEF_BOY, YAPI_HEDEF_BOY);
  window.objeHedefBoy = (k) => OBJE_HEDEF_BOY[k] || 0;
  // LAV2: lale bahçesi resmi (ulke-TR-2) dağınık sınırla (nesne başına tohumlu; ~%70'i, ~%30'u düzenli kalır): kenar taşları yer yer
  // oyulur (kesintili bordür, girintili kenar), bahçenin kendi laleleri kırpılıp kenarda sınırın dışına taşar. Resim kendi
  // parçalarıyla çalışır (kırpma + karıştırma); çarpışma ve yerleşim değişmez. Tuval kurulamazsa false (düzenli resim).
  function laleDaginik(ctx, im, rect, B) {
    const M = 24, s = engelOlcegi(), rw = rect[2], rh = rect[3];
    let cv, c;
    try { cv = document.createElement("canvas"); cv.width = Math.ceil((rw + 2 * M) * s); cv.height = Math.ceil((rh + 2 * M) * s); c = cv.getContext("2d"); } catch (_) { c = null; }
    if (!c || !cv.width) return false;
    const r = engelRastgele((B.tohum ^ 0x6a09e667) >>> 0), iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height;
    c.scale(s, s); c.translate(M, M);
    c.drawImage(im, 0, 0, rw, rh);
    const cx = rw / 2, cy = rh * 0.54, ax = rw * 0.5, ay = rh * 0.47;
    // Kenar taşları ve kenar bitkileri yer yer oyulur: kısa, düzensiz yaylar (kesintili bordür)
    c.globalCompositeOperation = "destination-out";
    const oyuk = 7 + Math.floor(r() * 5);
    for (let i = 0; i < oyuk; i++) {
      const a = r() * 6.2832, sa = Math.sin(a);
      if (sa < -0.1) continue; // üst kenar (laleler) korunur: yalnız yan ve alt taş bordür oyulur
      const d = 0.97 + r() * 0.1, rr = rw * (0.035 + r() * 0.05), px = cx + Math.cos(a) * ax * d, py = cy + sa * ay * d;
      for (let j = 0, m = 2 + Math.floor(r() * 2); j < m; j++) { // her oyuk 2-3 örtüşen elips: düzensiz, yuvarlak olmayan leke
        c.beginPath(); c.ellipse(px + (r() - 0.5) * rr, py + (r() - 0.5) * rr * 0.6, rr * (0.6 + r() * 0.6), rr * (0.45 + r() * 0.4), r() * 3, 0, 6.2832); c.fill();
      }
    }
    c.globalAlpha = 1; c.globalCompositeOperation = "source-over";
    // Taşan laleler: bahçenin kendi lalelerinden yumuşak kenarlı parçalar, kenarın dışına serpilir
    const KAYNAK = [[0.54, 0.0, 0.19, 0.22], [0.37, 0.0, 0.17, 0.22], [0.12, 0.24, 0.17, 0.22], [0.72, 0.1, 0.17, 0.22], [0.31, 0.44, 0.16, 0.22]];
    const parca = KAYNAK.map((q) => {
      const pw = Math.max(8, Math.ceil(q[2] * rw * s)), ph = Math.max(8, Math.ceil(q[3] * rw * s * (iw / ih)));
      const t = document.createElement("canvas"); t.width = pw; t.height = ph; const x = t.getContext("2d");
      x.drawImage(im, q[0] * iw, q[1] * ih, q[2] * iw, q[3] * ih, 0, 0, pw, ph);
      x.globalCompositeOperation = "destination-in";
      const g = x.createRadialGradient(pw / 2, ph * 0.5, 0, pw / 2, ph * 0.5, Math.max(pw, ph) * 0.52);
      g.addColorStop(0, "#000"); g.addColorStop(0.62, "#000"); g.addColorStop(1, "rgba(0,0,0,0)");
      x.fillStyle = g; x.fillRect(0, 0, pw, ph);
      return { t, w: q[2] * rw, h: q[3] * rw * (iw / ih) };
    });
    const tas = 5 + Math.floor(r() * 4);
    for (let i = 0; i < tas; i++) {
      const a = r() * 6.2832, sa = Math.sin(a);
      if (sa < -0.2) continue; // yalnız yanlar ve alt
      const q = parca[Math.floor(r() * parca.length)], k = 0.55 + r() * 0.35, d = 1.0 + r() * 0.1;
      const px = Math.max(-M + q.w * k / 2, Math.min(rw + M - q.w * k / 2, cx + Math.cos(a) * ax * d)), py = Math.min(rh + M - q.h * k * 0.4 - 1, cy + sa * ay * d);
      c.save(); c.translate(px, py); c.rotate((r() - 0.5) * 0.9);
      c.globalAlpha = 0.95; c.drawImage(q.t, -q.w * k / 2, -q.h * k * 0.6, q.w * k, q.h * k); c.restore();
    }
    ctx.drawImage(cv, rect[0] - M, rect[1] - M, rw + 2 * M, rh + 2 * M);
    return true;
  }
  // LAV3a: alan nesnelerinin (tarla, bahçe, göl, tepe) ChatGPT resimleri; laleDaginik'in genelleştirmesi. Resim DEĞİŞMEZ:
  // yalnız kenarı dağıtılır. Resmin alfa kanalından bir kez (resim başına) kenar haritası çıkarılır; nesne tohumuyla (düzenli
  // seçilmeyen ~%70'inde) yan ve alt kenarda yumuşak oyuklar açılır, resmin kendi kenar parçalarından yumuşak maskeli parçalar
  // kenarın dışına serpilir. Çarpışma ve yerleşim değişmez. Parçalı (canlı) objelerde de çalışır: aynı rect ve tohumla hem
  // dinlenme kompozitinde hem hareket sırasındaki taban önbelleğinde aynı oyuklar açılır (rect tabanın dikdörtgenidir).
  const DAGINIK_RESIM = new Set(["ulke-UA-1", "ulke-FR-2", "ulke-DZ-1", "ulke-KE-2", "ulke-SA-1", "ulke-PS-1", "ulke-AF-2", "ulke-PK-2",
    "ulke-IN-2", "ulke-ID-2", "ulke-PH-1", "ulke-MX-2", "tema1-obje2", "tema3-obje1"]);
  const _kenarHaritasi = new WeakMap();
  function resimKenari(im) {
    let m = _kenarHaritasi.get(im);
    if (m !== undefined) return m;
    m = null;
    try {
      const iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height, N = 48, M = Math.max(8, Math.round(N * ih / iw));
      const c = document.createElement("canvas"); c.width = N; c.height = M;
      const x = c.getContext("2d", { willReadFrequently: true });
      if (x && iw > 0 && ih > 0) {
        x.drawImage(im, 0, 0, N, M);
        const d = x.getImageData(0, 0, N, M).data, dolu = (i, j) => (i < 0 || j < 0 || i >= N || j >= M ? 0 : d[(j * N + i) * 4 + 3] > 100 ? 1 : 0);
        m = [];
        for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) {
          if (!dolu(i, j) || (dolu(i - 1, j) && dolu(i + 1, j) && dolu(i, j - 1) && dolu(i, j + 1))) continue;
          let nx = 0, ny = 0;
          for (let dj = -2; dj <= 2; dj++) for (let di = -2; di <= 2; di++) if (!dolu(i + di, j + dj)) { nx += di; ny += dj; }
          const L = Math.hypot(nx, ny);
          if (L > 1e-6) m.push({ u: (i + 0.5) / N, v: (j + 0.5) / M, nx: nx / L, ny: ny / L });
        }
      }
    } catch (_) { m = null; }
    _kenarHaritasi.set(im, m);
    return m;
  }
  // Çizilmiş resmin (rect: [x, y, w, h], ctx'te) kenarını dağıtır; lim: tuvalde güvenli sınırlar { x0, x1, y0, y1 }. Dağıtılamazsa false.
  // guvenli(x, y, yaricap): oyuk çarpışma alanının içine (boyalı kalması gereken yere) değiyorsa false döner; o oyuk atlanır
  function resimDaginik(ctx, im, rect, tohum, lim, guvenli) {
    const E = resimKenari(im);
    if (!E || E.length < 16) return false;
    const aday = E.filter((k) => k.ny > -0.2), yan = E.filter((k) => k.ny > -0.05);
    if (aday.length < 8 || yan.length < 4) return false;
    const r = engelRastgele((tohum ^ 0x3c6ef372) >>> 0), rx = rect[0], ry = rect[1], rw = rect[2], rh = rect[3];
    const iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height, s = engelOlcegi();
    const dunya = (k) => [rx + k.u * rw, ry + k.v * rh];
    // 1) oyuklar: yumuşak kenarlı, 2–3 örtüşen elips; merkez kenarın biraz içinde
    ctx.save(); ctx.globalCompositeOperation = "destination-out";
    const oyuk = 6 + Math.floor(r() * 5);
    for (let i = 0; i < oyuk; i++) {
      const k = aday[Math.floor(r() * aday.length)], [px, py] = dunya(k), rr = rw * (0.028 + r() * 0.034);
      for (let j = 0, m = 2 + Math.floor(r() * 2); j < m; j++) {
        const cx = px - k.nx * rr * 0.2 + (r() - 0.5) * rr, cy = py - k.ny * rr * 0.2 + (r() - 0.5) * rr * 0.7, ex = rr * (0.6 + r() * 0.6), ey = rr * (0.45 + r() * 0.4), a = r() * 3;
        if (guvenli && !guvenli(cx, cy, Math.max(ex, ey))) continue;
        ctx.save(); ctx.translate(cx, cy); ctx.rotate(a); ctx.scale(ex, ey);
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, "rgba(0,0,0,1)"); g.addColorStop(0.62, "rgba(0,0,0,0.92)"); g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 1, 0, TAM); ctx.fill();
        ctx.restore();
      }
    }
    ctx.restore();
    // 2) serpilen parçalar: resmin kendi kenar parçası (yumuşak maskeli), kenarın dışına, biraz küçük ve eğik
    const sp = 4 + Math.floor(r() * 3);
    for (let i = 0; i < sp; i++) {
      const k = yan[Math.floor(r() * yan.length)], [px, py] = dunya(k), pr = rw * (0.042 + r() * 0.03);
      const sxm = px - k.nx * pr * 1.05, sym = py - k.ny * pr * 1.05; // kaynak: kenarın içinde
      const pw = Math.max(8, Math.ceil(2 * pr * s));
      let t = null, x = null;
      try { t = document.createElement("canvas"); t.width = pw; t.height = pw; x = t.getContext("2d"); } catch (_) { x = null; }
      if (!x) continue;
      x.drawImage(im, ((sxm - pr - rx) / rw) * iw, ((sym - pr - ry) / rh) * ih, (2 * pr / rw) * iw, (2 * pr / rh) * ih, 0, 0, pw, pw);
      x.globalCompositeOperation = "destination-in";
      const g = x.createRadialGradient(pw / 2, pw / 2, 0, pw / 2, pw / 2, pw / 2); g.addColorStop(0, "#000"); g.addColorStop(0.6, "#000"); g.addColorStop(1, "rgba(0,0,0,0)");
      x.fillStyle = g; x.fillRect(0, 0, pw, pw);
      const sc = 0.55 + r() * 0.3, d = pr * (0.6 + r() * 0.6);
      const cx = sinirla(px + k.nx * d, lim.x0 + pr, lim.x1 - pr), cy = sinirla(py + k.ny * d, lim.y0 + pr, lim.y1 - pr);
      ctx.save(); ctx.translate(cx, cy); ctx.rotate((r() - 0.5) * 0.8); ctx.drawImage(t, -pr * sc, -pr * sc, 2 * pr * sc, 2 * pr * sc); ctx.restore();
      tuvalBirak(t);
    }
    return true;
  }
  // Obje resmi: dönmez, kırpılmaz; tek resim en-boy oranı korunarak kutuya (×1.15, alt-orta hizalı) sığdırılır.
  // Çarpışma alanı koyu renkle doldurulmaz; yerde yumuşak bir gölge elipsi kalır. Resim kutunun üstünden/yanından taşabilir.
  // Parçalı objede (OBJE_PARCA, ANM2) dinlenme pozu (taban + dinlenmedeki parçalar) TEK resme pişirilir ve eski durağan resmin
  // kutusuna (×1.15, alt-orta) sığacak biçimde ölçeklenir: boy tavanı (BOY1) ve yerleşim (UST1) eski resimle aynı kalır.
  // Animasyonda kullanılan yalnız-taban önbelleği (sadeTaban) aynı ölçekte gölge + taban içerir; tabanın dikdörtgeni
  // _objeYerlesim.taban, birleşik dikdörtgen kayit[0]'dır. Parçalı objenin gölgesi tabanın ayak izindedir.
  function objeResmi(ctx, w, h, p, B, k, sadeTaban, tohumVer) {
    const P = objeParcaHazir(k);
    const im = engelGorsel(P ? P.taban : k);
    const iw = im ? (im.naturalWidth || im.width) : 0, ih = im ? (im.naturalHeight || im.height) : 0;
    // Hedef kutu: nesne kutusunun ×1.15'i, alt-orta hizalı; resim altı kutunun 4 px altında
    const tw = w * 1.15, th = h * 1.15, alt = h + 4;
    let rect, comp = null, olcek = 0;
    if (P && iw > 0 && ih > 0) {
      comp = objeParcaKutu(P, iw, ih); // taban pikseli biriminde [x0, y0, x1, y1]
      const bw = comp[2] - comp[0], bh = comp[3] - comp[1];
      olcek = Math.min(tw / bw, th / bh);
      rect = [w / 2 - bw * olcek / 2 - comp[0] * olcek, alt - bh * olcek - comp[1] * olcek, iw * olcek, ih * olcek]; // taban
    } else {
      olcek = iw > 0 && ih > 0 ? Math.min(tw / iw, th / ih) : 0;
      rect = [w / 2 - iw * olcek / 2, alt - ih * olcek, iw * olcek, ih * olcek];
    }
    const dw = rect[2], dh = rect[3];
    // Yumuşak zemin gölgesi: geçiş kenarda tam sıfıra iner, böylece resmin saydam yerlerinde keskin kenarlı koyu dikdörtgen
    // kalmaz (ANM2: yarıçap eskiden w*0.78'di, kutu kenarında %16 kalıyordu). Tek resimde çarpışma kutusunun içinde, parçalı
    // objede tabanın ayak izinde.
    if (w > 0 && h > 0) {
      ctx.save();
      let gw = w;
      if (P && dw > 0) { gw = dw * 0.84; ctx.translate(rect[0] + dw / 2, rect[1] + dh * 0.9); ctx.scale(1, dh * 0.15 / gw); }
      else { ctx.translate(w / 2, h / 2); ctx.scale(1, h / w); }
      const gr = ctx.createRadialGradient(0, 0, 0, 0, 0, gw * 0.5);
      gr.addColorStop(0, "rgba(0,0,0,0.22)");
      gr.addColorStop(0.6, "rgba(0,0,0,0.16)");
      gr.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = gr; ctx.fillRect(-gw / 2, -gw / 2, gw, gw); // ölçekli uzayda kutunun kendisi: gölge kutudan taşmaz
      ctx.restore();
    }
    if (!(iw > 0 && ih > 0)) return [];
    if (!P) {
      if (B) B._objeYerlesim = { kapak: false, kayit: [rect] };
      if (k === "ulke-TR-2" && B && B.tohum !== undefined && !sadeTaban && !duzenliMi(B.tohum) && laleDaginik(ctx, im, rect, B)) return [];
      ctx.drawImage(im, rect[0], rect[1], rect[2], rect[3]);
      daginikSon(ctx, im, rect, k, B ? B.tohum : tohumVer, w, h, B);
      return [];
    }
    const kutu = [rect[0] + comp[0] * olcek, rect[1] + comp[1] * olcek, (comp[2] - comp[0]) * olcek, (comp[3] - comp[1]) * olcek];
    if (B) B._objeYerlesim = { kapak: false, kayit: [kutu], taban: rect };
    const baki = sadeTaban ? null : objeParcaBaki(k, P, comp, kutu[2], kutu[3]);
    if (baki) ctx.drawImage(baki, kutu[0], kutu[1], kutu[2], kutu[3]);
    else ctx.drawImage(im, rect[0], rect[1], rect[2], rect[3]);
    daginikSon(ctx, im, rect, k, B ? B.tohum : tohumVer, w, h, B);
    return [];
  }
  // LAV3a: resim çizildikten sonra kenarını dağıtır (nesne tohumlu; ~%30 düzenli kalır). Tuval payı: objePayi (yanlar %30, üst %40, alt %30)
  function daginikSon(ctx, im, rect, k, tohum, w, h, B) {
    if (tohum === undefined || !DAGINIK_RESIM.has(k) || duzenliMi(tohum)) return;
    // çarpışma alanı (kenar süsü +3 dahil) boyalı kalmalı: oyuk biçime en az yarıçap kadar uzak olmalı
    resimDaginik(ctx, im, rect, tohum, { x0: -0.28 * w, x1: 1.28 * w, y0: -0.38 * h, y1: 1.28 * h }, B ? (x, y, yr) => engelUzaklik(B, x, y) > yr * 0.9 + 1.5 : null);
  }
  function golResmi(ctx, w, h, p, B, k) {
    doldur(ctx, B, engelKoyuRenk(p));
    const im = engelGorsel(k);
    if (im) kirp(ctx, B, () => resimKapak(ctx, im, 0, 0, w, h));
    return [];
  }
  // Bu engel için resim ressamı varsa döndürür (yoksa null: bugünkü kod ressamı çizsin)
  function engelResimRessami(o) {
    const dt = typeof o.tema === "string";
    if (o.tur === "sinir") {
      if (dt) { // Dünya Turu: aile-<A>-sinir resmi yok; ailenin duvar resmi (aile-<A>-duvar) sınır şeridi gibi döşenir
        const u = window.ulkeKodla && window.ulkeKodla(o.tema), A = u && u.aile, kd = A && `aile-${A}-duvar`;
        return kd && engelGorsel(kd) ? (ctx, w, h, r, p, B) => sinirResmi(ctx, w, h, p, B, kd) : null;
      }
      const k = `tema${o.tema + 1}-sinir`;
      return engelGorsel(k) ? (ctx, w, h, r, p, B) => sinirResmi(ctx, w, h, p, B, k) : null;
    }
    if (o.tur === "duvar") {
      if (dt) {
        const u = window.ulkeKodla && window.ulkeKodla(o.tema), A = u && u.aile;
        if (!A) return null;
        const k = `aile-${A}-duvar`;
        return engelGorsel(k) ? (ctx, w, h, r, p, B) => duvarResmi(ctx, w, h, p, B, k, `aile-${A}-kule`) : null;
      }
      const k = `tema${o.tema + 1}-duvar`;
      return engelGorsel(k) ? (ctx, w, h, r, p, B) => duvarResmi(ctx, w, h, p, B, k, `tema${o.tema + 1}-buyuk`, `tema${o.tema + 1}-duvar-dikey`) : null;
    }
    if (o.tur === "obje1" || o.tur === "obje2") {
      const k = objeResimAnahtari(o, o.tur, o.tema);
      return engelGorsel(k) ? (ctx, w, h, r, p, B) => objeResmi(ctx, w, h, p, B, k) : null;
    }
    // Gölet: temanın göl ressamı (leke biçimi + taş/kum/buz kıyı, içi ChatGPT su dokusu). Kıyılı göl resmi kullanılmaz:
    // leke biçimine sığmayan resim kırpılınca kıyıları kesik görünüyordu (kullanıcı: "aynı sınır yöntemleriyle", 27 Kasım).
    return null;
  }
  function objeBekleRessam(ctx, w, h) { // ESK1: resim beklenirken yalnız yumuşak zemin gölgesi
    if (!(w > 0 && h > 0)) return [];
    ctx.save(); ctx.translate(w / 2, h / 2); ctx.scale(1, h / w);
    const gr = ctx.createRadialGradient(0, 0, 0, 0, 0, w * 0.5);
    gr.addColorStop(0, "rgba(0,0,0,0.16)"); gr.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = gr; ctx.fillRect(-w / 2, -w / 2, w, w); ctx.restore();
    return [];
  }
  function ressam(o) {
    if (o.tur === "diken") return [dikenCiz, {}];
    if (o.tur === "lav") return [lavCiz, {}];
    // Dünya Turu'nda tema ülke kodudur: aile duvarı ve suyu, ülkenin objeleri, birleşik palet (ulkeler.js ulkeEngelSeti)
    const T = window.ENGEL_TEMALARI || [];
    const set = typeof o.tema === "string" ? (window.ulkeEngelSeti(o.tema) || {}) : (T[o.tema] || T[0] || {});
    const resim = engelResimRessami(o);
    // ESK1: obje resmi listede var ama henüz yüklenmediyse eski kod çizimi (kum zemin, sütun parçaları) gösterilmez; yalnız
    // gölge çizilir, resim gelince "gorsel-yuklendi" önbelleği siler ve resim çizilir. Listede olmayan resimde kod yedeği kalır.
    if (!resim && (o.tur === "obje1" || o.tur === "obje2") && typeof GORSEL_LISTESI === "object" && GORSEL_LISTESI
      && GORSEL_LISTESI[objeResimAnahtari(o, o.tur, o.tema)]) return [objeBekleRessam, {}];
    return [resim || set[o.tur === "sinir" ? "duvar" : o.tur] || yedekRessam, set.palet || {}];
  }
  // Engeli ctx'e yerel koordinatta çizer; canlı katman noktalarını döndürür. Rastgele dizi biçiminkinden ayrı tohumdan.
  function engelBoya(ctx, o) {
    const [ciz, palet] = ressam(o);
    _boyaTema = o.tema;
    try { return ciz(ctx, o.w, o.h, engelRastgele((o.tohum ^ 0x5bd1e995) >>> 0), palet, o.bicim) || []; }
    finally { _boyaTema = null; }
  }
  // Tema dokusu sonradan yüklenince (gorsel.js) suların önbellek resmi yeniden çizilsin
  window.engelSuOnbellegiSil = () => { for (const o of ((typeof game !== "undefined" && game.waters) || [])) engelTuvalBirak(o); };
  // Engellerin resmi görseller yüklenmeden çizildiyse "gorsel-yuklendi" olayında önbellek boşaltılır (TEM1)
  window.engelOnbellegiSil = () => {
    if (typeof game === "undefined" || !game) return;
    for (const l of [game.walls || [], game.waters || [], game.spikes || [], game.lavas || []]) for (const o of l) { engelTuvalBirak(o); o._olcek = 0; o._isinma = 0; }
    _isinmaTamam = 0;
  };
  window.addEventListener("gorsel-yuklendi", (e) => { if (window.gorselOlayiBaskaUlke && window.gorselOlayiBaskaUlke(e)) return; window.engelOnbellegiSil(); }); // TAK1: başka ülkenin resmi önbelleği silmez
  // Engelin önbellek resmi { c: tuval, canli: noktalar }; ölçek değişmişse yeniden çizilir. Tuval oluşturulamazsa null
  // (çağıran o karede doğrudan çizer).
  let _boyanan = 0; // bu karede çizilen resim (engelleriCiz sıfırlar; ısınma bütçesi için)
  let _isinmaTamam = 0, _isinmaN = -1, _isinmaW = null; // bütün engeller bu ölçekte ısındı: kare başına tarama yapılmaz (PERF1)
  // Obje resmi varsa anahtarı (objeResmi resim çizer); yoksa null. Önbellek payı buna göre büyütülür.
  function objeResimAnahtar(o) {
    if (o.tur !== "obje1" && o.tur !== "obje2") return null;
    const k = objeResimAnahtari(o, o.tur, o.tema);
    return engelGorsel(k) ? k : null;
  }
  // Obje önbelleğinin tuval payı: resim ve gölge kutunun dışına taşabilsin (sağ/sol %30, üst %40, alt %30)
  function objePayi(o) { return { x: Math.ceil(o.w * 0.3), y: Math.ceil(o.h * 0.4), alt: Math.ceil(o.h * 0.3) }; }
  // Duvar önbelleğinin tuval payı: uç kuleleri kutunun üstünden/yanından taşabilsin (FIXG2)
  function duvarPayi(o) {
    const w = o.w, h = o.h, alt = Math.ceil(h * 0.3);
    if (h >= 1.3 * w) return { x: Math.ceil(w * 2), y: Math.ceil(w * 1.7), alt };
    if (w >= 1.3 * h) return { x: Math.ceil(h * 2), y: Math.ceil(h * 0.7), alt };
    const b = Math.ceil(Math.max(w, h) * 0.5);
    return { x: b, y: b, alt };
  }
  const SU_PAYI = { x: 14, y: 30, alt: 14 }, DIKEN_PAYI = { x: 6, y: 6, alt: 6 };
  function engelResmi(o) {
    const s = engelOlcegi();
    if (o._resim && o._olcek === s) return o._resim;
    if (o._resimHata === s && performance.now() - (o._resimHataT || 0) < 2000) return null; // DNT-D-D2-4: tuval kurulamadıysa her karede yeniden denenmez
    engelTuvalBirak(o); o._olcek = s;
    // Obje payı resim henüz yüklenmemişken de verilir: gölge önbellek kenarında kesilmesin.
    // Su: kıyı süsleri (palmiye, bambu, kamış) kutunun dışına taşabilsin; diken: kenar şeridinin dışa sönen kısmı kesilmesin
    const pay = (o.tur === "obje1" || o.tur === "obje2") ? objePayi(o) : o.tur === "duvar" ? duvarPayi(o)
      : o.tur === "su" ? SU_PAYI : o.tur === "diken" ? DIKEN_PAYI : null;
    const px = pay ? pay.x : 0, py = pay ? pay.y : 0, palt = pay ? pay.alt : 0;
    const gw = Math.ceil((o.w + 2 * px) * s), gh = Math.ceil((o.h + py + palt) * s);
    if (!(gw > 0 && gh > 0)) return null;
    // SNR1: dünya kenarı şeridi tek tuvalde 14400×60 px'e varıyordu (bir kerede ~25-40 ms, CPU 4× yavaşta 100-150 ms; mobil GPU doku
    // sınırı 4096/8192'yi aşıp yazılım çizimine düşebiliyordu). Uzun kenar SINIR_PARCA'lık dilimlere bölünür; dilim ilk göründüğünde
    // kurulur, yalnız görünen dilimler basılır (sinirParcaCiz).
    if (o.tur === "sinir" && Math.max(gw, gh) > SINIR_PARCA) return (o._resim = { parcali: true, gw, gh, s, yatay: gw >= gh, parcalar: new Map(), canli: [], pay: null });
    let c = null, cx = null;
    try { c = document.createElement("canvas"); c.width = gw; c.height = gh; cx = c.getContext("2d"); } catch (_) { cx = null; }
    if (!cx || c.width !== gw || c.height !== gh) { o._resimHata = s; o._resimHataT = performance.now(); return null; } // DNT-D-D2-4
    cx.scale(s, s); cx.translate(px, py);
    _boyanan++;
    const canli = engelBoya(cx, o);
    return (o._resim = { c, canli, pay });
  }
  // Su başka bir gölle kesişiyor mu (kesişen göller ikinci geçişte maskeli iç resimle birleşir)
  function komsuMu(o) {
    if (o._komsu === undefined) o._komsu = (game.waters || []).some((b) => b !== o && b.x < o.x + o.w && b.x + b.w > o.x && b.y < o.y + o.h && b.y + b.h > o.y);
    return o._komsu;
  }
  // Kesişen göllerin ikinci geçişi için suyun yalnız biçim içi (kırpma yolu yerine bir kez maskelenmiş resim)
  function icResmi(o) {
    const R = engelResmi(o);
    if (!R) return null;
    if (R.ic !== undefined) return R.ic;
    R.ic = null;
    const c = document.createElement("canvas"); c.width = R.c.width; c.height = R.c.height;
    const cx = c.getContext("2d");
    if (!cx) return null;
    cx.drawImage(R.c, 0, 0);
    const pp = R.pay || { x: 0, y: 0 };
    cx.globalCompositeOperation = "destination-in"; cx.scale(o._olcek, o._olcek); doldur(cx, o.bicim, "#000", pp.x, pp.y, -1.5); // kenar pikseli koyu kıyıyı taşımasın
    return (R.ic = c);
  }
  // Gölün kıyı şeridi katmanı (engelResmi ile aynı boyut ve pay; yalnız şerit). Kesişen göllerde şerit komşunun suyunun
  // içinde kalan kısımlardan silinir; böylece ortak alanda kıyı görünmez. Resim yoksa null (kod kıyısı suTabani'nda).
  const SU_SERIT = 12;
  function suSeritResmi(o) {
    const R = engelResmi(o);
    if (!R) return null;
    if (R.serit !== undefined) return R.serit;
    R.serit = null;
    const k = kenarAnahtari(o.tema), im = k && engelGorsel(k);
    if (!im) return null;
    const pp = R.pay || { x: 0, y: 0 };
    let c = null, cx = null;
    try { c = document.createElement("canvas"); c.width = R.c.width; c.height = R.c.height; cx = c.getContext("2d"); } catch (_) { cx = null; }
    if (!cx) return null;
    cx.scale(o._olcek, o._olcek); cx.translate(pp.x, pp.y);
    seritSar(cx, o.bicim, im, SU_SERIT, 4);
    if (komsuMu(o)) {
      cx.globalCompositeOperation = "destination-out";
      for (const b of game.waters || []) if (b !== o && b.bicim && b.x < o.x + o.w + 14 && b.x + b.w > o.x - 14 && b.y < o.y + o.h + 14 && b.y + b.h > o.y - 14) doldur(cx, b.bicim, "#000", b.x - o.x, b.y - o.y, 1);
    }
    return (R.serit = c);
  }
  // Lavın turuncu parlaması: biçimin gölgesi bir kez çizilir, her karede saydamlığı nabız gibi değişir
  const PARLAMA = 26;
  function parlamaResmi(o) {
    const s = engelOlcegi();
    if (o._parlamaOlcek === s) return o._parlama;
    tuvalBirak(o._parlama); o._parlama = null; o._parlamaOlcek = s;
    let c = null, cx = null;
    try { c = document.createElement("canvas"); c.width = Math.ceil((o.w + 2 * PARLAMA) * s); c.height = Math.ceil((o.h + 2 * PARLAMA) * s); cx = c.getContext("2d"); } catch (_) { cx = null; }
    if (!cx) return null;
    cx.scale(s, s); cx.shadowColor = "#fb923c"; cx.shadowBlur = 20 * s;
    doldur(cx, o.bicim, "#fb923c", PARLAMA, PARLAMA, 6);
    return (o._parlama = c);
  }
  // Önbellek resmini basar. Önbellek ölçeği tuvalin cihaz ölçeğiyle aynıysa (telefonlar) piksele hizalı 1:1: süzgeç
  // gerekmez, yazılımsal taramada ~10 kat hızlı ve bulanıklık yok (konum en çok yarım cihaz pikseli kayar). Değilse
  // (tablette ölçek 2'de sınırlı) dikdörtgene ölçeklenir. _matris her karede engelleriCiz'in başında okunur.
  let _matris = null;
  function bas(ctx, c, x, y, w, h) {
    const m = _matris;
    if (m && m.bir) ctx.drawImage(c, (Math.round(m.a * x + m.e) - m.e) / m.a, (Math.round(m.a * y + m.f) - m.f) / m.a, c.width / m.a, c.height / m.a);
    else ctx.drawImage(c, x, y, w, h);
  }
  // SNR1: dilimli kenar şeridi. i. dilim uzun eksende [i·SINIR_PARCA, (i+1)·SINIR_PARCA) cihaz pikselini kaplar; aynı engelBoya
  // çağrısı dilime kaydırılarak çizilir (tuval dışı kırpılır), görünüm tek tuvaldekiyle aynıdır.
  const SINIR_PARCA = 2048;
  function sinirParca(o, R, i) {
    let c = R.parcalar.get(i);
    if (c !== undefined) return c;
    c = null;
    const bas0 = i * SINIR_PARCA, boy = Math.min(SINIR_PARCA, (R.yatay ? R.gw : R.gh) - bas0);
    let cx = null;
    try { c = document.createElement("canvas"); c.width = R.yatay ? boy : R.gw; c.height = R.yatay ? R.gh : boy; cx = c.getContext("2d"); } catch (_) { cx = null; }
    if (!cx) { R.parcalar.set(i, null); return null; }
    cx.translate(R.yatay ? -bas0 : 0, R.yatay ? 0 : -bas0); cx.scale(R.s, R.s);
    _boyanan++;
    engelBoya(cx, o);
    R.parcalar.set(i, c);
    return c;
  }
  function sinirParcaCiz(ctx, o, R) {
    const cam = game.camera || { x: 0, y: 0 }, W = game.W || 0, H = game.H || 0, s = R.s, adim = SINIR_PARCA / s;
    const a0 = R.yatay ? cam.x - o.x : cam.y - o.y, a1 = a0 + (R.yatay ? W : H);
    const n = Math.ceil((R.yatay ? R.gw : R.gh) / SINIR_PARCA);
    for (let i = Math.max(0, Math.floor(a0 / adim) - 1); i < n && i * adim < a1 + adim; i++) {
      const c = sinirParca(o, R, i);
      if (!c) continue;
      if (R.yatay) bas(ctx, c, o.x + i * adim, o.y, c.width / s, c.height / s);
      else bas(ctx, c, o.x, o.y + i * adim, c.width / s, c.height / s);
    }
  }
  // Sınama/tanı: önbellek resmi tek tuval olarak ({ c, canli, pay }); dilimli kenar şeridi dilimleri birleştirilerek (oyun kullanmaz)
  function engelResmiTam(o) {
    const R = engelResmi(o);
    if (!R || !R.parcali) return R;
    const c = document.createElement("canvas"); c.width = R.gw; c.height = R.gh;
    const cx = c.getContext("2d"), n = Math.ceil((R.yatay ? R.gw : R.gh) / SINIR_PARCA);
    for (let i = 0; i < n; i++) { const p = sinirParca(o, R, i); if (p) cx.drawImage(p, R.yatay ? i * SINIR_PARCA : 0, R.yatay ? 0 : i * SINIR_PARCA); }
    return { c, canli: R.canli, pay: R.pay, parcali: true };
  }
  function resimCiz(ctx, o) {
    const R = engelResmi(o);
    if (R && R.parcali) { sinirParcaCiz(ctx, o, R); return R.canli; }
    if (R) {
      const p = R.pay;
      if (p) bas(ctx, R.c, o.x - p.x, o.y - p.y, o.w + 2 * p.x, o.h + p.y + p.alt);
      else bas(ctx, R.c, o.x, o.y, o.w, o.h);
      return R.canli;
    }
    ctx.save(); ctx.translate(o.x, o.y);
    const canli = engelBoya(ctx, o);
    ctx.restore();
    return canli;
  }
  function canliCiz(ctx, o, canli, zaman) {
    if (!canli || !canli.length) return;
    for (const k of canli) { const f = ENGEL_CANLI[k.tur]; if (f) f(ctx, o.x + k.x, o.y + k.y, zaman, k.n || 0, k); }
  }

  // ---------- ZEM3A: derinlik sırası ve örtme solması (yalnız görsel) ----------
  // Referans çizgisi oyuncunun ayakları. Ölü/oyuncu yoksa +Infinity: her şey "arka" (bugünkü davranış).
  function zem3aRefY() {
    if (typeof game === "undefined" || !game || !game.player || game.player.dead) return Infinity;
    const p = game.player;
    if (!Number.isFinite(p.y)) return Infinity;
    return p.y + (Number.isFinite(p.r) ? p.r : 22);
  }
  // Yakındaki (yatayda oyuncudan en çok 160 px) ve tabanı referansın önünde olan nesne "ön"dür.
  function zem3aOnKutu(x, y, w, h, alt) {
    const r = zem3aRefY();
    if (!Number.isFinite(r)) return false;
    const taban = alt == null ? y + h : alt;
    if (!(taban > r)) return false;
    if (typeof game === "undefined" || !game || !game.player) return false;
    const px = game.player.x;
    return x < px + 160 && x + w > px - 160;
  }
  // Ön nesne avcının ya da botun 30×60 gövde kutusunu örtüyorsa 0.5 saydamlığa, örtmüyorsa 1'e yumuşak geçiş.
  // kutular verilmişse (duvarın çizilen kule dikdörtgenleri, FIX4) sınama tek kutu yerine bunlarla yapılır.
  function zem3aAlfa(o, x, y, w, h, kutular) {
    const p = (typeof game !== "undefined" && game && game.player) || null;
    const b = (typeof game !== "undefined" && game && game.bot) || null;
    let hedef = 1;
    const kullan = kutular && kutular.length > 0;
    if (p && !p.dead) {
      const px = p.x, py = p.y;
      if (kullan) {
        for (let i = 0; i < kutular.length; i++) {
          const k = kutular[i];
          if (k[0] < px + 15 && k[0] + k[2] > px - 15 && k[1] < py && k[1] + k[3] > py - 60) { hedef = 0.5; break; }
        }
      } else if (x < px + 15 && x + w > px - 15 && y < py && y + h > py - 60) {
        hedef = 0.5;
      }
    }
    if (hedef === 1 && b && !b.dead) {
      const bx = b.x, by = b.y;
      if (kullan) {
        for (let i = 0; i < kutular.length; i++) {
          const k = kutular[i];
          if (k[0] < bx + 15 && k[0] + k[2] > bx - 15 && k[1] < by && k[1] + k[3] > by - 60) { hedef = 0.5; break; }
        }
      } else if (x < bx + 15 && x + w > bx - 15 && y < by && y + h > by - 60) {
        hedef = 0.5;
      }
    }
    const simdi = performance.now();
    const dt = o._solmaSon ? Math.max(0, Math.min(100, simdi - o._solmaSon)) : 16;
    o._solmaSon = simdi;
    let s = typeof o._solma === "number" ? o._solma : 1;
    const adim = (dt / 150) * 0.5;
    s += Math.max(-adim, Math.min(adim, hedef - s));
    if (Math.abs(hedef - s) <= 0.05) s = hedef;
    o._solma = s;
    return s;
  }
  // FIX4: duvarın dünya koordinatındaki örtme dikdörtgenleri (çarpışma kutusu + çizilen kuleler); kule yoksa null
  function zem3aDuvarKutulari(o) {
    const y = o.bicim && o.bicim._duvarYerlesim;
    if (!y || !y.kuleler || y.kuleler.length === 0) return null;
    if (o._solmaKutularKaynak !== y || o._solmaKutularX !== o.x || o._solmaKutularY !== o.y) {
      const liste = [[o.x, o.y, o.w, o.h]];
      for (let i = 0; i < y.kuleler.length; i++) {
        const k = y.kuleler[i];
        liste.push([o.x + k[0], o.y + k[1], k[2], k[3]]);
      }
      o._solmaKutular = liste;
      o._solmaKutularKaynak = y;
      o._solmaKutularX = o.x;
      o._solmaKutularY = o.y;
    }
    return o._solmaKutular;
  }
  window.ZEM3A = { refY: zem3aRefY, onKutu: zem3aOnKutu, alfa: zem3aAlfa };

  // ---------- çizim hattı (render her karede çağırır; ctx dünya koordinatında) ----------
  let _sonOlcek = 0, _sira = null;
  // Donatılar yolculuk.js'te çizilir; süzülmüş duvar listesi her karede yeniden kurulmaz (duvar dizisi ya da boyu değişince)
  let _cizDuvar = { kaynak: null, n: -1, liste: [] };
  const cizimDuvarlari = () => {
    const W = game.walls || [];
    if (_cizDuvar.kaynak !== W || _cizDuvar.n !== W.length) _cizDuvar = { kaynak: W, n: W.length, liste: W.some((o) => o.donati) ? W.filter((o) => !o.donati) : W };
    return _cizDuvar.liste;
  };
  const listeler = () => [cizimDuvarlari(), game.waters || [], game.spikes || [], game.lavas || []];
  // "Hepsinin biçimi var mı" yanıtı dört listenin kimliği ve boyu değişmedikçe yeniden hesaplanmaz
  // (duvarSirasi'nın _sira'sı gibi); engelBicimleriniKur sonrası bir kez tazelenir.
  let _bicimTam = { kaynak: null, n: null, tam: true };
  function bicimlerTamMi(ls) {
    const n = [ls[0].length, ls[1].length, ls[2].length, ls[3].length];
    if (!_bicimTam.kaynak || _bicimTam.kaynak[0] !== ls[0] || _bicimTam.kaynak[1] !== ls[1] ||
      _bicimTam.kaynak[2] !== ls[2] || _bicimTam.kaynak[3] !== ls[3] ||
      _bicimTam.n[0] !== n[0] || _bicimTam.n[1] !== n[1] || _bicimTam.n[2] !== n[2] || _bicimTam.n[3] !== n[3]) {
      _bicimTam = { kaynak: ls.slice(), n, tam: !ls.some((l) => l.some((o) => !o.bicim)) };
    }
    return _bicimTam.tam;
  }
  // duvar ve objeler alt kenarlarına göre (önde duran sonra çizilir); liste her bölümde yenidir
  function duvarSirasi() {
    const W = game.walls || [];
    if (!_sira || _sira.kaynak !== W || _sira.n !== W.length) _sira = { kaynak: W, n: W.length, liste: W.filter((o) => !o.donati).sort((a, b) => (a.y + a.h) - (b.y + b.h)) };
    return _sira.liste;
  }
  // Önbellek ısınması: bölüm başında (ve ölçek değişince) bütün engellerin resmi, her karede çizimden sonra, kameraya en
  // yakından başlayarak hazırlanır (lavda parlama, kesişen gölde maskeli iç resim de). O karede hiç resim çizilmediyse
  // en az bir engel, sonra karenin engel işi ISINMA_MS'yi bulana kadar. Engel görüş alanına girdiğinde resmi hazırdır:
  // oyun ortasında ilk çizim sıçraması olmaz. Her engel ölçek başına bir kez denenir (tuval oluşturulamazsa döngü yok).
  const ISINMA_MS = 6;
  function onbellegiIsit(t0, s) {
    const n = (game.walls || []).length + (game.waters || []).length + (game.spikes || []).length + (game.lavas || []).length;
    if (_isinmaTamam === s && _isinmaN === n && _isinmaW === game.walls) return; // yeni bölümde dizi değişir: yeniden ısınır
    _isinmaTamam = 0;
    const cam = game.camera || { x: 0, y: 0 }, mx = cam.x + (game.W || 0) / 2, my = cam.y + (game.H || 0) / 2;
    for (let ilk = _boyanan === 0; ilk || performance.now() - t0 < ISINMA_MS; ilk = false) {
      let en = null, enD = Infinity;
      for (const l of listeler()) for (const o of l) {
        if (!o.bicim || o._isinma === s || o.gecit) continue;
        const d = Math.hypot(o.x + o.w / 2 - mx, o.y + o.h / 2 - my);
        if (d < enD) { enD = d; en = o; }
      }
      if (!en) { _isinmaTamam = s; _isinmaN = n; _isinmaW = game.walls; return; }
      // SNR1: dilimli kenar şeridi her ısınma adımında bir dilim (bütçe aşılmaz); hepsi kurulunca ısınmış sayılır
      const R0 = engelResmi(en);
      if (R0 && R0.parcali) {
        const pn = Math.ceil((R0.yatay ? R0.gw : R0.gh) / SINIR_PARCA);
        let i = 0; while (i < pn && R0.parcalar.has(i)) i++;
        if (i < pn) { sinirParca(en, R0, i); if (i + 1 < pn) continue; }
      }
      en._isinma = s;
      if (en.tur === "lav") { parlamaResmi(en); lavIsit(en); }
      else if (en.tur === "su") { if (!suSeritResmi(en) && komsuMu(en)) icResmi(en); }
    }
  }
  // ---- Canlı ülke objeleri: parçalarla canlanır (ANM2, OBJE_PARCA); kare dizisi (an-<obje>-1..3) paketten çıktı (GRS1) ----
  // SES1: canlı obje resim anahtarı → ses adı
  const CANLI_SES = {
    "ulke-CN-1": "panda", "ulke-ID-1": "komodo", "ulke-PL-1": "ejder-alev", "ulke-PL-2": "leylek",
    "ulke-CI-2": "fil", "ulke-ZA-2": "penguen", "ulke-MG-2": "lemur", "ulke-KE-1": "zurafa",
    "ulke-KE-2": "flamingo", "ulke-ET-2": "gelada", "ulke-SD-2": "deve", "ulke-IN-2": "tavus",
    "ulke-BD-2": "kaplan", "ulke-CA-2": "kunduz", "ulke-MX-2": "aksolotl", "ulke-PE-2": "lama",
    "ulke-BR-1": "papagan", "tema5-obje1": "yavru-ejder",
  };
  let _azSesSon = -1e9;
  function objeAnimAnahtar(o) {
    return objeResimAnahtari(o, o.tur, o.tema);
  }
  // Animasyon penceresi başlarken (k null → kare) bir kez ses çal; pencere bitince (k null) bayrağı sıfırla.
  // Hareketi azaltmada pencere hiç açılmaz: görünen obje başına tohumlu 6-10 sn, aynı anda en çok bir obje (2 sn ara).
  // `tohumlu` doğruysa (parçası olmayan obje: hareket penceresi yok, durağan resim) bu düzen her zaman kullanılır.
  function canliObjeSesi(o, k, gorunur, zaman, tohumlu) {
    if (!gorunur) return;
    const az = tohumlu || (typeof aeAzHareket === "function" && aeAzHareket());
    if (az) {
      if (!k) o._sesVerildi = false;
      const ad = CANLI_SES[k || objeAnahtar(o)];
      if (!ad) return;
      const h = (o.tohum >>> 0) || 0x9e3779b9;
      const periyot = 6 + ((h % 997) / 997) * 4;
      if (o._azSesSonra == null) o._azSesSonra = zaman + periyot * (((h >>> 7) % 1000) / 1000);
      if (zaman < o._azSesSonra || zaman - _azSesSon < 2) return;
      o._azSesSonra = zaman + periyot;
      _azSesSon = zaman;
      if (typeof audio !== "undefined" && audio.canliSes) audio.canliSes(ad, o.x + o.w / 2, o.y + o.h / 2);
      return;
    }
    if (!k) { o._sesVerildi = false; return; }
    if (o._sesVerildi) return;
    o._sesVerildi = true;
    const ad = CANLI_SES[k];
    if (ad && typeof audio !== "undefined" && audio.canliSes) audio.canliSes(ad, o.x + o.w / 2, o.y + o.h / 2);
  }
  // Obje resim anahtarı (ulke-<ÜLKE>-<n> ya da tema<n>-obje<n>); engel başına bir kez kurulur (her karede dizgi üretilmez)
  function objeAnahtar(o) {
    let k = o._animAd;
    if (k === undefined || o._animTema !== o.tema) {
      k = o._animAd = objeResimAnahtari(o, o.tur, o.tema);
      o._animTema = o.tema;
    }
    return k;
  }
  // Tohumlu zaman bilgisi (parçalı animasyon): her obje 4–8 sn'lik dönem, tohumdan faz
  // Dönüş: { periyot, t: bu dönemdeki saniye (0..periyot), n: biten dönem sayısı, h: obje tohumu }
  function objeAnimSaat(o, zaman) {
    const h = (o.tohum >>> 0) || 0x9e3779b9;
    const periyot = 4 + ((h % 997) / 997) * 4;          // 4–8 sn
    const faz = (((h >>> 10) % 997) / 997) * periyot;
    const tt = zaman + faz, n = Math.floor(tt / periyot);
    return { periyot, t: tt - n * periyot, n, h };
  }
  // ---- Parçalı canlı objeler (ANM2): tek resim yerine taban + parça resimleri, parçalar kodla döndürülür ----
  // Konum/pivot 0-1: yer = parça pivotunun oturduğu nokta (taban resminin hedef dikdörtgenine göre), pivot = parça resminin
  // içinde dönme noktası, en = parça genişliği / taban genişliği (resmin kendi boyuna güvenilmez: ChatGPT parçaları tabana göre
  // büyük çizdi). Dinlenme kompozitinin tamamı (taban + parçalar) eski
  // durağan resmin kutusuna sığacak biçimde ölçeklenir (objeResmi).
  // Katman sırası = dizi sırası (alttan üste). Bir parça resmi bile yüklü değilse obje eski durağan resmiyle çizilir.
  const OBJE_PARCA = {
    "ulke-PL-2": { taban: "pr-ulke-PL-2-taban", sure: 1.6, parcalar: [
      { im: "pr-ulke-PL-2-kanat-arka", yer: [0.324, -0.072], pivot: [0.05, 0.30], en: 0.395, hareket: "kanatArka" },
      { im: "pr-ulke-PL-2-govde", yer: [0.30, 0.03], pivot: [0.50, 0.80], en: 0.24, hareket: "kabar" },
      { im: "pr-ulke-PL-2-bas", yer: [0.384, -0.084], pivot: [0.25, 0.90], en: 0.215, hareket: "leylekBas" },
      { im: "pr-ulke-PL-2-kanat-kapali", yer: [0.372, -0.064], pivot: [0.88, 0.12], en: 0.25, hareket: "kapali" },
      { im: "pr-ulke-PL-2-kanat-on", yer: [0.348, -0.064], pivot: [0.95, 0.50], en: 0.395, hareket: "kanatOn" } ] },
    "ulke-ES-1": { taban: "pr-ulke-ES-1-taban", sure: 2.4, surekli: true, parcalar: [
      { im: "pr-ulke-ES-1-pervane", yer: [0.395, 0.248], pivot: [0.5, 0.5], en: 0.42, hareket: "pervane", ezme: [0.94, 1] },
      { im: "pr-ulke-ES-1-pervane", yer: [0.775, 0.395], pivot: [0.5, 0.5], en: 0.25, hareket: "pervane", faz: 0.7, ezme: [0.94, 1] } ] },
    // Parti 1: Wawel ejderi (alev), ara papağanı (kanat), tavus (kuyruk yelpazesi)
    "ulke-PL-1": { taban: "pr-ulke-PL-1-taban", sure: 1.4, parcalar: [
      { im: "pr-ulke-PL-1-alev", yer: [0.28, 0.17], pivot: [0.92, 0.50], en: 0.32, hareket: "alev" } ] },
    "ulke-BR-1": { taban: "pr-ulke-BR-1-taban", sure: 1.6, parcalar: [
      { im: "pr-ulke-BR-1-kanat-kapali", yer: [0.63, 0.36], pivot: [0.20, 0.05], en: 0.17, hareket: "kapali" },
      { im: "pr-ulke-BR-1-kanat-acik", yer: [0.63, 0.36], pivot: [0.08, 0.82], en: 0.36, hareket: "kanatAcik" } ] },
    "ulke-IN-2": { taban: "pr-ulke-IN-2-taban", sure: 2.0, parcalar: [
      { im: "pr-ulke-IN-2-kuyruk-kapali", yer: [0.17, 0.62], pivot: [0.95, 0.05], en: 0.22, hareket: "kapali" },
      { im: "pr-ulke-IN-2-kuyruk-acik", yer: [0.13, 0.62], pivot: [0.50, 0.95], en: 0.46, hareket: "yelpaze", aci0: -15 } ] },
    // Parti 2: penguen (iki yüzgeç), flamingo (ortadakinin boynu), lemur (kuyruk), kunduz (kuyruk), zürafa (baş+boyun), yavru ejder (iki kanat)
    "ulke-ZA-2": { taban: "pr-ulke-ZA-2-taban", sure: 1.6, parcalar: [
      { im: "pr-ulke-ZA-2-yuzgec-sol", yer: [0.42, 0.30], pivot: [0.69, 0.08], en: 0.14, hareket: "egil", genlik: 22, titre: 4, devir: 4 },
      { im: "pr-ulke-ZA-2-yuzgec-sag", yer: [0.64, 0.30], pivot: [0.27, 0.08], en: 0.14, hareket: "egil", genlik: -22, titre: -4, devir: 4 } ] },
    "ulke-KE-2": { taban: "pr-ulke-KE-2-taban", sure: 2.0, parcalar: [
      { im: "pr-ulke-KE-2-boyun", yer: [0.45, 0.47], pivot: [0.70, 0.92], en: 0.145, hareket: "egil", genlik: -42 } ] },
    "ulke-MG-2": { taban: "pr-ulke-MG-2-taban", sure: 1.8, parcalar: [
      { im: "pr-ulke-MG-2-kuyruk", yer: [0.84, 0.37], pivot: [0.19, 0.92], en: 0.19, hareket: "sallan", genlik: 18, devir: 1.5 } ] },
    "ulke-CA-2": { taban: "pr-ulke-CA-2-taban", sure: 1.4, parcalar: [
      { im: "pr-ulke-CA-2-kuyruk", yer: [0.78, 0.47], pivot: [0.10, 0.84], en: 0.23, hareket: "vur", genlik: -25 } ] },
    "ulke-KE-1": { taban: "pr-ulke-KE-1-taban", sure: 2.0, parcalar: [
      { im: "pr-ulke-KE-1-bas", yer: [0.28, 0.42], pivot: [0.28, 0.93], en: 0.24, hareket: "egil", genlik: 8 } ] },
    // Parti 3: panda (kol+bambu), lama (kulak), aksolotl (iki solungaç), kaplan (kuyruk), Komodo (dil), gelada (kol+ot), deve (baş), fil (hortum)
    "ulke-CN-1": { taban: "pr-ulke-CN-1-taban", sure: 2.0, parcalar: [
      { im: "pr-ulke-CN-1-kol", yer: [0.74, 0.56], pivot: [0.72, 0.78], en: 0.23, hareket: "egil", genlik: -14, titre: 2, devir: 3 } ] },
    "ulke-PE-2": { taban: "pr-ulke-PE-2-taban", sure: 1.2, parcalar: [
      { im: "pr-ulke-PE-2-kulak", yer: [0.43, 0.205], pivot: [0.5, 0.93], en: 0.09, hareket: "egil", aci0: 14, genlik: -45 } ] },
    "ulke-MX-2": { taban: "pr-ulke-MX-2-taban", sure: 1.8, parcalar: [
      { im: "pr-ulke-MX-2-solungac-sol", yer: [0.49, 0.51], pivot: [0.85, 0.85], en: 0.15, hareket: "nabiz", genlik: 4, devir: 2 },
      { im: "pr-ulke-MX-2-solungac-sag", yer: [0.80, 0.49], pivot: [0.15, 0.85], en: 0.15, hareket: "nabiz", genlik: -4, devir: 2 } ] },
    "ulke-BD-2": { taban: "pr-ulke-BD-2-taban", sure: 1.8, parcalar: [
      { im: "pr-ulke-BD-2-kuyruk", yer: [0.35, 0.46], pivot: [0.4, 0.04], en: 0.08, hareket: "sallan", genlik: 16, devir: 2 } ] },
    "ulke-ID-1": { taban: "pr-ulke-ID-1-taban", sure: 1.4, parcalar: [
      { im: "pr-ulke-ID-1-dil", yer: [0.95, 0.19], pivot: [0.08, 0.4], en: 0.16, hareket: "dil" } ] },
    "ulke-ET-2": { taban: "pr-ulke-ET-2-taban", sure: 2.0, parcalar: [
      { im: "pr-ulke-ET-2-kol", yer: [0.47, 0.38], pivot: [0.5, 0.08], en: 0.20, hareket: "egil", genlik: 16, titre: 2, devir: 3 } ] },
    "ulke-SD-2": { taban: "pr-ulke-SD-2-taban", sure: 1.6, parcalar: [
      { im: "pr-ulke-SD-2-bas", yer: [0.55, 0.64], pivot: [0.62, 0.9], en: 0.13, hareket: "sallan", genlik: 5, devir: 3 } ] },
    "ulke-CI-2": { taban: "pr-ulke-CI-2-taban", sure: 1.8, parcalar: [
      { im: "pr-ulke-CI-2-hortum", yer: [0.425, 0.36], pivot: [0.5, 0.04], en: 0.105, hareket: "kapali" },
      { im: "pr-ulke-CI-2-hortum-kalkik", yer: [0.425, 0.36], pivot: [0.5, 0.95], en: 0.15, hareket: "hortumKalk" } ] },
    "tema5-obje1": { taban: "pr-tema5-obje1-taban", sure: 1.4, parcalar: [
      { im: "pr-tema5-obje1-kanat-sol", yer: [0.385, 0.41], pivot: [0.92, 0.84], en: 0.38, hareket: "sallan", genlik: 10, devir: 1.5 },
      { im: "pr-tema5-obje1-kanat-sag", yer: [0.63, 0.415], pivot: [0.08, 0.83], en: 0.36, hareket: "sallan", genlik: -10, devir: 1.5 } ] },
  };
  // Parçanın dinlenme pozundaki dönüşümü ({aci, sx, sy, alfa}); sahte nesneyle (tohum 1) hep aynı
  const _OBJE_SAHTE = { tohum: 1 };
  function objeParcaDinlenme(pc) { const f = OBJE_PARCA_HAREKET[pc.hareket]; return f ? f(null, 0, _OBJE_SAHTE, pc) : null; }
  // Dinlenme kompozitinin sınır kutusu, taban pikseli biriminde [x0, y0, x1, y1] (taban (0,0,iw,ih)); P başına bir kez
  function objeParcaKutu(P, iw, ih) {
    if (P._kutu && P._kutuB === iw * 4096 + ih) return P._kutu;
    let x0 = 0, y0 = 0, x1 = iw, y1 = ih;
    for (const pc of P.parcalar) {
      const im = gorsel(pc.im), m = objeParcaDinlenme(pc);
      if (!im || !m || m.alfa <= 0.004) continue;
      const pw = pc.en * iw, ph = pw * ((im.naturalHeight || im.height) / (im.naturalWidth || im.width));
      const cx = pc.yer[0] * iw, cy = pc.yer[1] * ih;
      let a, b, c, d;
      if (pc.hareket === "pervane") { const r = Math.hypot(pw / 2, ph / 2); a = cx - r; b = cy - r; c = cx + r; d = cy + r; } // her açıda çember içi
      else { a = cx - pc.pivot[0] * pw; b = cy - pc.pivot[1] * ph; c = a + pw; d = b + ph; }
      if (a < x0) x0 = a; if (b < y0) y0 = b; if (c > x1) x1 = c; if (d > y1) y1 = d;
    }
    P._kutuB = iw * 4096 + ih;
    return (P._kutu = [x0, y0, x1, y1]);
  }
  // Dinlenme kompozitini (taban + dinlenmede görünen parçalar) tek tuvale pişirir; kutu boyutu + cihaz ölçeğine göre önbellekli
  const _parcaBaki = new Map();
  function objeParcaBaki(k, P, comp, kw, kh) {
    if (typeof document === "undefined") return null;
    const s = engelOlcegi(), cw = Math.max(1, Math.ceil(kw * s)), ch = Math.max(1, Math.ceil(kh * s));
    const an = `${k}|${cw}x${ch}`;
    let c = _parcaBaki.get(an);
    if (c) return c;
    const tb = gorsel(P.taban);
    if (!tb) return null;
    try {
      c = document.createElement("canvas"); c.width = cw; c.height = ch;
      const x = c.getContext("2d"); if (!x) return null;
      x.imageSmoothingQuality = "high";
      const iw = tb.naturalWidth || tb.width, ih = tb.naturalHeight || tb.height;
      x.scale(cw / (comp[2] - comp[0]), ch / (comp[3] - comp[1])); x.translate(-comp[0], -comp[1]); // taban pikseli birimi
      x.drawImage(tb, 0, 0, iw, ih);
      for (const pc of P.parcalar) {
        const im = gorsel(pc.im), m = objeParcaDinlenme(pc);
        if (!im || !m || m.alfa <= 0.004) continue;
        const pw = pc.en * iw, ph = pw * ((im.naturalHeight || im.height) / (im.naturalWidth || im.width));
        x.save(); x.globalAlpha = m.alfa;
        x.translate(pc.yer[0] * iw, pc.yer[1] * ih);
        if (pc.ezme) x.scale(pc.ezme[0], pc.ezme[1]);
        x.rotate(m.aci); x.scale(m.sx, m.sy);
        x.drawImage(im, -pc.pivot[0] * pw, -pc.pivot[1] * ph, pw, ph);
        x.restore();
      }
    } catch (e) { return null; }
    if (_parcaBaki.size >= 12) _parcaBaki.clear();
    _parcaBaki.set(an, c);
    return c;
  }
  // Tablo girdisi, taban ve bütün parça resimleri yüklüyse; değilse null (eski durağan resim yedeği)
  function objeParcaHazir(k) {
    const P = OBJE_PARCA[k];
    if (!P || typeof gorsel !== "function" || !gorsel(P.taban)) return null;
    for (const pc of P.parcalar) if (!gorsel(pc.im)) return null;
    return P;
  }
  // Bu objenin parça tablosu (hazırsa), değilse null
  function objeParcaAl(o) {
    if (o.tur !== "obje1" && o.tur !== "obje2") return null;
    const k = objeAnahtar(o);
    return OBJE_PARCA[k] ? objeParcaHazir(k) : null;
  }
  // Animasyon durumu: null = hareket yok (hareketi azalt açık ya da parça tablosu yok); -1 = pencere dışı (dinlenme pozu,
  // sürekli parçalar yine döner); 0..1 = tohumlu pencerenin ilerlemesi
  function objeParcaDurum(o, zaman, P) {
    if (typeof aeAzHareket === "function" && aeAzHareket()) return null;
    P = P || objeParcaAl(o);
    if (!P) return null;
    const t = objeAnimSaat(o, zaman).t;
    return t < P.sure ? t / P.sure : -1;
  }
  // Parça hareket işlevleri: (u, t, o, parça) => { aci (radyan), sx, sy, alfa }
  const OBJE_PARCA_HAREKET = (() => {
    const DEG = Math.PI / 180;
    const smoothstep = (x) => x * x * (3 - 2 * x);
    const e = (u) => {
      const s = Math.sin(Math.PI * u);
      return s * s;
    };
    const kanatDerece = (u) => 30 - 55 * e(u) + 5 * Math.sin(6 * Math.PI * u) * e(u);
    const a = (u) => {
      if (u === null || u < 0) return 0;
      const v = u / 0.1;
      const w = (1 - u) / 0.1;
      return smoothstep(Math.min(1, v, w));
    };

    return {
      kabar: (u, t, o, pc) => {
        const sonuc = { aci: 0, sx: 1, sy: 1, alfa: 1 };
        if (u !== null && u >= 0) sonuc.sy = 1 + 0.03 * e(u);
        return sonuc;
      },
      leylekBas: (u, t, o, pc) => {
        const sonuc = { aci: 0, sx: 1, sy: 1, alfa: 1 };
        if (u !== null && u >= 0) {
          const eu = e(u);
          sonuc.aci = (-14 * eu + 3 * Math.sin(12 * Math.PI * u) * eu) * DEG;
        }
        return sonuc;
      },
      kapali: (u, t, o, pc) => {
        const sonuc = { aci: 0, sx: 1, sy: 1, alfa: 1 };
        if (u !== null && u >= 0) {
          if (u < 0.12) sonuc.alfa = 1 - u / 0.12;
          else if (u <= 0.88) sonuc.alfa = 0;
          else sonuc.alfa = (u - 0.88) / 0.12;
        }
        return sonuc;
      },
      kanatOn: (u, t, o, pc) => {
        const sonuc = { aci: 0, sx: 1, sy: 1, alfa: 0 };
        const ac = a(u);
        sonuc.alfa = ac;
        if (ac > 0) {
          sonuc.aci = kanatDerece(u) * DEG;
          sonuc.sx = sonuc.sy = 0.6 + 0.4 * ac;
        }
        return sonuc;
      },
      kanatArka: (u, t, o, pc) => {
        const sonuc = { aci: 0, sx: 1, sy: 1, alfa: 0 };
        const ac = a(u);
        sonuc.alfa = ac;
        if (ac > 0) {
          sonuc.aci = -0.8 * kanatDerece(u) * DEG;
          sonuc.sx = sonuc.sy = 0.6 + 0.4 * ac;
        }
        return sonuc;
      },
      // Parti 1 (ANM2): ağızdan çıkan alev (dinlenmede görünmez; ağız ucundan büyür, titrer)
      alev: (u, t, o, pc) => {
        const sonuc = { aci: 0, sx: 1, sy: 1, alfa: 0 };
        const ac = a(u);
        sonuc.alfa = ac;
        if (ac > 0) {
          const s = 0.6 + 0.4 * e(u);
          sonuc.aci = (pc.aci0 || 0) * DEG + 2.5 * Math.sin(10 * Math.PI * u) * DEG;
          sonuc.sx = s; sonuc.sy = s * (1 + 0.07 * Math.sin(16 * Math.PI * u));
        }
        return sonuc;
      },
      // Tek açık kanat (omuz pivotu): yukarıdan başlar, aşağı çarpar, yukarı döner; pc.aci0 taban açısı (derece)
      kanatAcik: (u, t, o, pc) => {
        const sonuc = { aci: 0, sx: 1, sy: 1, alfa: 0 };
        const ac = a(u);
        sonuc.alfa = ac;
        if (ac > 0) {
          sonuc.aci = ((pc.aci0 || 0) - 30 + 45 * e(u) + 4 * Math.sin(8 * Math.PI * u) * e(u)) * DEG;
          sonuc.sx = sonuc.sy = 0.6 + 0.4 * ac;
        }
        return sonuc;
      },
      // Tavus yelpazesi (kök pivotu): kökten büyüyerek açılır (ölçek 0.35 -> 1), hafif parıldar
      yelpaze: (u, t, o, pc) => {
        const sonuc = { aci: 0, sx: 1, sy: 1, alfa: 0 };
        if (u === null || u < 0) return sonuc;
        const ac = smoothstep(Math.min(1, u / 0.22, (1 - u) / 0.12));
        sonuc.alfa = ac;
        if (ac > 0) {
          sonuc.aci = ((pc.aci0 || 0) + 2 * Math.sin(6 * Math.PI * u)) * DEG;
          sonuc.sx = sonuc.sy = 0.35 + 0.65 * ac;
        }
        return sonuc;
      },
      // Parti 2: yalnız açıyla oynayan parçalar (dinlenmede 0°, alfa hep 1). egil: genlik·e(u) + titreme; sallan: genlik·sin(devir·2πu)·zarf;
      // vur (kunduz kuyruğu): yavaşça kalkar, hızla vurur, sekip yerine döner
      egil: (u, t, o, pc) => {
        const sonuc = { aci: 0, sx: 1, sy: 1, alfa: 1 };
        sonuc.aci = (pc.aci0 || 0) * DEG; // aci0: dinlenme açısı (derece; lama kulağı gibi kıvrık duran parça)
        if (u !== null && u >= 0) { const eu = e(u); sonuc.aci += ((pc.genlik || 0) * eu + (pc.titre || 0) * Math.sin(2 * Math.PI * (pc.devir || 3) * u) * eu) * DEG; }
        return sonuc;
      },
      // Parti 3: nabiz (aksolotl solungacı: kökten ölçek 1 -> 1+buyut, hafif sallanır); dil (Komodo: ağız ucundan uzar, çatallı uç titrer);
      // hortumKalk (fil: kalkık hortum resmi kökten büyüyerek açılır, hafif sallanır; inik hortum "kapali" ile söner)
      nabiz: (u, t, o, pc) => {
        const sonuc = { aci: 0, sx: 1, sy: 1, alfa: 1 };
        if (u !== null && u >= 0) {
          const eu = e(u);
          sonuc.sx = sonuc.sy = 1 + (pc.buyut || 0.15) * eu;
          sonuc.aci = (pc.genlik || 0) * Math.sin(2 * Math.PI * (pc.devir || 2) * u) * eu * DEG;
        }
        return sonuc;
      },
      dil: (u, t, o, pc) => {
        const sonuc = { aci: 0, sx: 1, sy: 1, alfa: 0 };
        if (u === null || u < 0) return sonuc;
        const ac = smoothstep(Math.min(1, u / 0.25, (1 - u) / 0.2));
        sonuc.alfa = ac > 0.02 ? 1 : 0;
        sonuc.sx = Math.max(0.05, ac * (1 + 0.08 * Math.sin(14 * Math.PI * u)));
        sonuc.aci = 4 * Math.sin(10 * Math.PI * u) * ac * DEG;
        return sonuc;
      },
      hortumKalk: (u, t, o, pc) => {
        const sonuc = { aci: 0, sx: 1, sy: 1, alfa: 0 };
        const ac = a(u);
        sonuc.alfa = ac;
        if (ac > 0) {
          sonuc.aci = (pc.aci0 || 0) * DEG + 3 * Math.sin(6 * Math.PI * u) * e(u) * DEG;
          sonuc.sx = sonuc.sy = 0.7 + 0.3 * ac;
        }
        return sonuc;
      },
      sallan: (u, t, o, pc) => {
        const sonuc = { aci: 0, sx: 1, sy: 1, alfa: 1 };
        if (u !== null && u >= 0) sonuc.aci = (pc.genlik || 0) * Math.sin(2 * Math.PI * (pc.devir || 1) * u) * Math.sin(Math.PI * u) * DEG;
        return sonuc;
      },
      vur: (u, t, o, pc) => {
        const sonuc = { aci: 0, sx: 1, sy: 1, alfa: 1 };
        if (u === null || u < 0) return sonuc;
        const g = pc.genlik || 0;
        let k;
        if (u < 0.55) k = smoothstep(u / 0.55);
        else if (u < 0.7) k = 1 - 1.3 * smoothstep((u - 0.55) / 0.15);
        else k = -0.3 * (1 - smoothstep((u - 0.7) / 0.3));
        sonuc.aci = g * k * DEG;
        return sonuc;
      },
      pervane: (u, t, o, pc) => {
        const sonuc = { aci: 0, sx: 1, sy: 1, alfa: 1 };
        const S = objeAnimSaat(o, t);
        const h = S.h;
        const faz0 = ((h >>> 5) % 628) / 100 + (pc.faz || 0);
        if (u === null) {
          sonuc.aci = faz0;
          return sonuc;
        }
        const sure = 2.4;
        const uu = Math.min(1, S.t / sure);
        const g = uu / 2 - Math.sin(2 * Math.PI * uu) / (4 * Math.PI);
        const esintiAci = 1.1 * sure * (0.5 * S.n + g);
        sonuc.aci = faz0 + 0.5 * t + esintiAci;
        return sonuc;
      }
    };
  })();

  // Yalnız-taban önbelleği (gölge + taban, animasyon sırasında): engelResmi önbelleğiyle aynı boyut ve pay; engel başına bir kez
  function objeTabanOnbellek(o, R) {
    if (R.taban !== undefined) return R.taban;
    R.taban = null;
    try {
      const s = engelOlcegi(), p = R.pay || { x: 0, y: 0, alt: 0 };
      const c = document.createElement("canvas"); c.width = R.c.width; c.height = R.c.height;
      const x = c.getContext("2d");
      if (x && c.width === R.c.width) {
        x.scale(s, s); x.translate(p.x, p.y);
        objeResmi(x, o.w, o.h, null, null, objeAnahtar(o), true, o.tohum);
        R.taban = c;
      }
    } catch (_) { R.taban = null; }
    return R.taban;
  }
  // Parçalı objeyi çizer. Dinlenmede (u null ya da pencere dışı, sürekli olmayan) pişmiş kompozit TEK resim; animasyonda
  // gölge + taban önbelleği ve hareketli parçalar ayrı çizilir. Eski durağan resim çizilmişse (taban kaydı yok) false.
  function objeParcaCiz(ctx, o, P, u, zaman) {
    const statik = u === null || (u < 0 && !P.surekli);
    const R = statik ? null : engelResmi(o);
    let yerlesim = o.bicim && o.bicim._objeYerlesim;
    const B = R && R.c && yerlesim && yerlesim.taban ? objeTabanOnbellek(o, R) : null;
    if (B) { const pp = R.pay; bas(ctx, B, o.x - (pp ? pp.x : 0), o.y - (pp ? pp.y : 0), o.w + (pp ? 2 * pp.x : 0), o.h + (pp ? pp.y + pp.alt : 0)); }
    else { resimCiz(ctx, o); yerlesim = o.bicim && o.bicim._objeYerlesim; }
    const T = yerlesim && yerlesim.taban;
    if (!T) return false;
    if (!B) return true;

    ctx.save();
    ctx.translate(o.x, o.y);

    for (const pc of P.parcalar) {
      const im = gorsel(pc.im);
      if (!im) continue;

      const hf = OBJE_PARCA_HAREKET[pc.hareket];
      const m = hf ? hf(u, zaman, o, pc) : null;
      if (!m || m.alfa <= 0.004) continue;

      const pw = pc.en * T[2];
      const ph = pw * (im.naturalHeight / im.naturalWidth);

      ctx.save();
      ctx.globalAlpha *= m.alfa;
      ctx.translate(T[0] + pc.yer[0] * T[2], T[1] + pc.yer[1] * T[3]);

      if (pc.ezme) ctx.scale(pc.ezme[0], pc.ezme[1]);
      ctx.rotate(m.aci);
      ctx.scale(m.sx, m.sy);

      const x = -pc.pivot[0] * pw;
      const y = -pc.pivot[1] * ph;

      const e = gorselKucuk(im, pw, ph, engelOlcegi());
      if (e) ctx.drawImage(e.c, x, y, pw, ph);
      else ctx.drawImage(im, x, y, pw, ph);

      ctx.restore();
    }

    ctx.restore();
    return true;
  }

  function engelleriCiz(ctx, kip) {
    if (typeof game === "undefined") return;
    const t0 = performance.now();
    _boyanan = 0;
    const s = engelOlcegi();
    const ls = listeler();
    if (s !== _sonOlcek) { for (const l of ls) for (const o of l) { engelTuvalBirak(o); o._olcek = 0; o._isinma = 0; } _sonOlcek = s; _isinmaTamam = 0; } // ekran döndü: hepsi yeniden
    if (!bicimlerTamMi(ls)) { engelBicimleriniKur(); _bicimTam.tam = !ls.some((l) => l.some((o) => !o.bicim)); }
    const m = ctx.getTransform ? ctx.getTransform() : null;
    _matris = m && { a: m.a, e: m.e, f: m.f, bir: m.b === 0 && m.c === 0 && m.a === m.d && Math.abs(m.a - s) < 1e-9 };
    const cam = game.camera || { x: 0, y: 0 }, W = game.W || 0, H = game.H || 0;
    const gor = (o, b) => o.x - b < cam.x + W && o.x + o.w + b > cam.x && o.y - b < cam.y + H && o.y + o.h + b > cam.y;
    const zaman = performance.now() / 1000;
    // "on" geçişi yalnız öndeki duvar/objeleri çizer; düz katmanlar (su, diken, lav) her zaman "arka"da kalır.
    if (kip !== "on") {
      // Sular iki geçişte: önce hepsi kıyısıyla, sonra başka gölle kesişenlerin yalnız suyu yeniden (kesişen göller tek göl
      // gibi birleşir); dalgalar ve canlı süsler en üstte
      // Görüşte su yoksa filtre/map dizileri hiç kurulmaz (yolculuk haritasında çoğu karede su görünmez)
      let sular = null;
      if (game.waters) for (const o of game.waters) if (!o.gecit && gor(o, 12)) (sular || (sular = [])).push(o);
      if (sular) {
        const canlilar = sular.map((o) => resimCiz(ctx, o));
        sular.forEach((o, i) => {
          const pp = o._resim && o._resim.pay, serit = suSeritResmi(o);
          const ic = !serit && komsuMu(o) ? icResmi(o) : null;
          if (ic) bas(ctx, ic, o.x - (pp ? pp.x : 0), o.y - (pp ? pp.y : 0), o.w + (pp ? 2 * pp.x : 0), o.h + (pp ? pp.y + pp.alt : 0));
          if (serit) bas(ctx, serit, o.x - (pp ? pp.x : 0), o.y - (pp ? pp.y : 0), o.w + (pp ? 2 * pp.x : 0), o.h + (pp ? pp.y + pp.alt : 0));
          dalgalar(ctx, o, zaman);
          canliCiz(ctx, o, canlilar[i], zaman);
        });
      }
      for (const o of game.spikes || []) if (gor(o, 6)) resimCiz(ctx, o);
      let lavSay = 0;
      if (game.lavas) for (const o of game.lavas) if (gor(o, 40)) lavSay++;
      _lavButce = lavSay <= 6 ? 12 : lavSay <= 10 ? 8 : lavSay <= 16 ? 5 : 3; // parçacık sayısı ekrandaki lav sayısıyla sınırlı
      const lavAz = typeof animAzHareket === "function" && animAzHareket();
      for (const o of game.lavas || []) {
        if (!gor(o, 40)) continue;
        // ChatGPT lav kareleri (R10) hazırsa hibrit lav (lavCanli: resim + kod katmanı); kod parıltısı ve alevleri yalnız yedek.
        const lavResimli = typeof animHazir === "function" && animHazir("lav") >= 3;
        const parlama = parlamaResmi(o);
        if (parlama) {
          const eski = ctx.globalAlpha;
          if (lavResimli) { // nefes alan ışıma: lav başına farklı evre, toplamsal karışım
            const faz = (o.tohum % 628) / 100;
            ctx.globalAlpha = eski * (lavAz ? 0.4 : 0.34 + 0.2 * Math.sin(zaman * 1.85 + faz));
            ctx.globalCompositeOperation = "lighter"; bas(ctx, parlama, o.x - PARLAMA, o.y - PARLAMA, o.w + 2 * PARLAMA, o.h + 2 * PARLAMA); ctx.globalCompositeOperation = "source-over";
          } else {
            ctx.globalAlpha = eski * (0.6 + Math.sin(zaman * 1000 / 220) * 0.25);
            bas(ctx, parlama, o.x - PARLAMA, o.y - PARLAMA, o.w + 2 * PARLAMA, o.h + 2 * PARLAMA);
          }
          ctx.globalAlpha = eski;
        }
        resimCiz(ctx, o);
        lavCanli(ctx, o.x, o.y, o.w, o.h, o.bicim);
        if (!lavResimli) alevler(ctx, o, zaman);
      }
    }
    let animSayaci = 0;
    for (const o of duvarSirasi()) {
      if (!gor(o, 8)) continue;
      // Objede görsel kutu = çizilen resmin hedef dikdörtgeni (dünya koordinatı); taban çizgisi çarpışma kutusunun altı
      // FIX4: duvarda çizilen kutu (uç kuleleri, taşan dik parça) çarpışma kutusundan büyüktür
      const dv = o.bicim && o.bicim._duvarYerlesim, dk = dv ? zem3aDuvarKutulari(o) : null;
      const q = (o.bicim && o.bicim._objeYerlesim && o.bicim._objeYerlesim.kayit && o.bicim._objeYerlesim.kayit[0]) || (dv && dv.kutu);
      const kx = q ? o.x + q[0] : o.x, ky = q ? o.y + q[1] : o.y, kw = q ? q[2] : o.w, kh = q ? q[3] : o.h;
      const on = zem3aOnKutu(kx, ky, kw, kh, o.y + o.h);
      if (kip === "arka" && on) continue; // ön sırada çizilecek
      if (kip === "on" && !on) continue;
      if (!on) o._solma = 1; // arka nesne hiç solmaz
      const eskiAlfa = ctx.globalAlpha;
      if (on) { const a = zem3aAlfa(o, kx, ky, kw, kh, dk); if (a !== 1) ctx.globalAlpha = eskiAlfa * a; }
      const P = objeParcaAl(o);
      if (P) { // ANM2: parçalı obje (resimCiz'i objeParcaCiz kendisi çağırır); kare başına en çok 3 pencere
        let du = objeParcaDurum(o, zaman, P);
        const pencere = du !== null && du >= 0 && !P.surekli;
        if (pencere) { if (animSayaci < 3) animSayaci++; else du = -1; }
        objeParcaCiz(ctx, o, P, du, zaman);
        canliObjeSesi(o, pencere && du >= 0 ? objeAnahtar(o) : null, true, zaman);
      } else {
        canliCiz(ctx, o, resimCiz(ctx, o), zaman);
        canliObjeSesi(o, null, true, zaman, true); // SES1: parçası olmayan canlı obje durağan + ses (tohumlu 6-10 sn düzeni)
      }
      if (window.canliAnimUst) canliAnimUst(ctx, o, zaman); // CAN1: gömülü canlıların nefes/sallanma katmanı (canli-anim.js)
      ctx.globalAlpha = eskiAlfa;
    }
    if (kip !== "on") onbellegiIsit(t0, s);
  }

  Object.assign(window, { engelRastgele, engelTohumu, engelUzaklik, engelOlustur, objeKutusuUydur, objeResimAnahtari, engelBicimleriniKur, engelCarpisir, engelYoluKeser, engelMesafesi, ENGEL_AILELERI,
    engelOlcegi, engelTuvalleriBirak, tuvalBirak, engelResmi, engelResmiTam, suSeritResmi, engelBoya, engelleriCiz, lavCanli, ENGEL_CANLI,
    CANLI_SES, canliObjeSesi, OBJE_PARCA, OBJE_PARCA_HAREKET, objeParcaHazir, objeParcaDurum, objeParcaCiz });
  window.ENGEL_TEST = { sinirParca, resimCiz }; // SNR1 sınaması
  window.ENGEL = { dalgaSatiri, lavKarisim, duzenliMi, bicimGol, bicimLav, bicimAlani, yol, doldur, cizgi, kirp, hatCiz, kenarNoktalari, icNoktalar, karistir, acik, koyu, elips, yuvarlak, kutuYolu, tasOrgu, gozler, cimTutami, sinirla, parcaUzaklik,
    kayalikKenar, suTabani, dikenCiz, lavCiz, seritDizi, seritSar, susBas, gorselVar, kenarAnahtari,
    // LAV3a
    izgaraNoktalari, gurultuNoktalari, yayOrnekle, karma01, gurultu, gurultuUygula, gurultuOrani, resimKenari, resimDaginik, DAGINIK_RESIM, bicimSiniri, bicimYama, bicimPlaka,
    gurultuSayaci: () => _gYolSay };
})();
