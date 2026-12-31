// SRV8 çekirdek: hayalet YOL BULMA + HAREKET + BOŞ YER (sunucuda koşar; DOM, Date, Math.random yok: zaman `sure` sn, rastgelelik `rng`).
// KAYNAK: www/game.js hayaletIzgara / hayaletHucreKapali / hayaletGorus / hayaletAlan / hayaletHareket / freeSpot / hayaletYolAcik /
// hayaletYakinYer (8 Aralık 2026 sürümü). SAYILAR oyunla aynıdır (test/srv8 game.js ile karşılaştırır): hücre 20 px, BFS menzili 50 hücre,
// süzülme 1,5 sn bekleme / 70 px/sn. Fark: çarpışma `collidesWalls` yerine istemcinin gönderdiği hücre ızgarasının duvar bitidir (hayalet
// yarıçapı 22 px ızgaraya işlenmiş: yalnız merkez noktasına bakılır); `kayarakYuru`'nun yüzey normaliyle dışarı itmesi yoktur (alt adımlı
// eksen kayması). Yolculuk yuvaları, itme, elit/boss hareketi taşınmadı.
(function (kok, fabrika) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = fabrika(require('./sabitler.js'));
  else { kok.Cekirdek = kok.Cekirdek || {}; kok.Cekirdek.hayalet = fabrika(kok.Cekirdek.sabitler); }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (sbt) {
  'use strict';

  var SABIT = { HUC: 20, MENZIL: 50, SONSUZ: 65535, SUZUL_BEKLE: 1.5, SUZUL_HIZ: 70 * sbt.hizOran, KENAR: 30 };

  function dolu(iz, x, y, maske) { // SRV15
    if (x !== x || y !== y) return true; // SRV15
    var sx = Math.floor(x / iz.hucre), sy = Math.floor(y / iz.hucre); // SRV15
    if (sx < 0 || sy < 0 || sx >= iz.sutun || sy >= iz.satir) return true; // SRV15
    return (iz.veri[sy * iz.sutun + sx] & (maske || 1)) !== 0; // SRV15
  }

  function yuru(iz, o, dx, dy, maske) { // SRV15
    var n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / iz.hucre)); // SRV15
    var ax = dx / n, ay = dy / n, yurudu = false; // SRV15
    for (var i = 0; i < n; i++) { // SRV15
      if (dolu(iz, o.x, o.y, maske)) { o.x += ax; o.y += ay; yurudu = true; } // SRV15
      else if (!dolu(iz, o.x + ax, o.y + ay, maske)) { o.x += ax; o.y += ay; yurudu = true; } // SRV15
      else { // SRV15
        if (!dolu(iz, o.x + ax, o.y, maske)) { o.x += ax; yurudu = true; } // SRV15
        if (!dolu(iz, o.x, o.y + ay, maske)) { o.y += ay; yurudu = true; } // SRV15
      } // SRV15
    } // SRV15
    return yurudu; // SRV15
  }

  function yolOlustur(iz, dunyaW, dunyaH, maske) { // SRV15
    var nx = Math.ceil(dunyaW / SABIT.HUC); // SRV15
    var ny = Math.ceil(dunyaH / SABIT.HUC); // SRV15
    var kapali = new Int8Array(nx * ny); // SRV15
    for (var i = 0; i < kapali.length; i++) kapali[i] = -1; // SRV15
    return { iz: iz, w: dunyaW, h: dunyaH, nx: nx, ny: ny, kapali: kapali, alanlar: [], kuyruk: null, maske: maske || 1 }; // SRV15
  }

  function hucreKapali(Y, ix, iy) { // SRV15
    if (ix < 0 || iy < 0 || ix >= Y.nx || iy >= Y.ny) return true; // SRV15
    var c = iy * Y.nx + ix; // SRV15
    if (Y.kapali[c] < 0) { // SRV15
      Y.kapali[c] = dolu(Y.iz, (ix + 0.5) * SABIT.HUC, (iy + 0.5) * SABIT.HUC, Y.maske) ? 1 : 0; // SRV15
    } // SRV15
    return Y.kapali[c] === 1; // SRV15
  }

  function gorus(Y, x0, y0, x1, y1) {
    var n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 10));
    for (var i = 0; i <= n; i++) {
      var ix = Math.floor((x0 + (x1 - x0) * i / n) / SABIT.HUC);
      var iy = Math.floor((y0 + (y1 - y0) * i / n) / SABIT.HUC);
      if (hucreKapali(Y, ix, iy)) return false;
    }
    return true;
  }

  function alan(Y, tx, ty, sure) {
    var hx = Math.floor(tx / SABIT.HUC), hy = Math.floor(ty / SABIT.HUC);
    var hucre = hy * Y.nx + hx;
    var k, i;
    for (i = 0; i < Y.alanlar.length; i++) {
      k = Y.alanlar[i];
      if (k.hucre === hucre || (sure - k.t < 0.4 &&
          Math.abs(k.hucre % Y.nx - hx) <= 1 && Math.abs(Math.floor(k.hucre / Y.nx) - hy) <= 1)) return k.alan;
    }
    var a = new Uint16Array(Y.nx * Y.ny);
    for (i = 0; i < a.length; i++) a[i] = SABIT.SONSUZ;
    if (!Y.kuyruk || Y.kuyruk.length < a.length) Y.kuyruk = new Int32Array(a.length);
    var kuyruk = Y.kuyruk;
    var son = 0;
    for (var iy = hy - 2; iy <= hy + 2; iy++) {
      for (var ix = hx - 2; ix <= hx + 2; ix++) {
        if (hucreKapali(Y, ix, iy)) continue;
        var c = iy * Y.nx + ix;
        a[c] = 0; kuyruk[son++] = c;
      }
    }
    for (var q = 0; q < son; q++) {
      var cc = kuyruk[q], cx = cc % Y.nx, cy = Math.floor(cc / Y.nx);
      for (var oy = -1; oy <= 1; oy++) {
        for (var ox = -1; ox <= 1; ox++) {
          var jx = cx + ox, jy = cy + oy, j = jy * Y.nx + jx;
          if (Math.abs(jx - hx) > SABIT.MENZIL || Math.abs(jy - hy) > SABIT.MENZIL) continue;
          if (a[j] !== SABIT.SONSUZ || hucreKapali(Y, jx, jy)) continue;
          if (ox && oy && (hucreKapali(Y, jx, cy) || hucreKapali(Y, cx, jy))) continue;
          a[j] = a[cc] + 1; kuyruk[son++] = j;
        }
      }
    }
    Y.alanlar.push({ hucre: hucre, t: sure, alan: a });
    while (Y.alanlar.length > 6) Y.alanlar.shift();
    return a;
  }

  function hareket(Y, g, tx, ty, hedefVar, hiz, dt, sure, itmeAktif) { // SRV13
    var r = g.r;
    if (g._suzul) {
      g._suzul.t += dt;
      var sdx = tx - g.x, sdy = ty - g.y, sd = Math.hypot(sdx, sdy);
      if (sd > 2) {
        var adim = Math.min(sd, Math.max(hiz, SABIT.SUZUL_HIZ) * dt);
        g.x += sdx / sd * adim; g.y += sdy / sd * adim;
      }
      g.x = Math.max(SABIT.KENAR + r, Math.min(Y.w - SABIT.KENAR - r, g.x));
      g.y = Math.max(SABIT.KENAR + r, Math.min(Y.h - SABIT.KENAR - r, g.y));
      if (g._suzul.t >= 0.3 && !dolu(Y.iz, g.x, g.y, Y.maske) && // SRV15
          (gorus(Y, g.x, g.y, tx, ty) ||
           alan(Y, tx, ty, sure)[Math.floor(g.y / SABIT.HUC) * Y.nx + Math.floor(g.x / SABIT.HUC)] < SABIT.SONSUZ ||
           g._suzul.t >= 1.5)) {
        g._suzul = null;
        g._sikisBasX = g.x; g._sikisBasY = g.y; g._sikisSay = 0;
      }
      return;
    }

    if (hiz > 0) {
      var yonX = tx, yonY = ty;
      if (hedefVar && !gorus(Y, g.x, g.y, tx, ty)) {
        var al = alan(Y, tx, ty, sure);
        var ix = Math.floor(g.x / SABIT.HUC), iy = Math.floor(g.y / SABIT.HUC);
        var c = iy * Y.nx + ix;
        if (al[c] === SABIT.SONSUZ) {
          var en = Infinity;
          for (var jy = iy - 2; jy <= iy + 2; jy++) {
            for (var jx = ix - 2; jx <= ix + 2; jx++) {
              if (jx < 0 || jy < 0 || jx >= Y.nx || jy >= Y.ny || al[jy * Y.nx + jx] === SABIT.SONSUZ) continue;
              var xx = (jx + 0.5) * SABIT.HUC, yy = (jy + 0.5) * SABIT.HUC;
              var puan = al[jy * Y.nx + jx] * SABIT.HUC + Math.hypot(xx - g.x, yy - g.y);
              if (puan < en) { en = puan; yonX = xx; yonY = yy; }
            }
          }
        } else {
          for (var ad = 0; ad < 6; ad++) {
            var en2 = al[iy * Y.nx + ix], enD = Infinity, ex = ix, ey = iy;
            for (var oy2 = -1; oy2 <= 1; oy2++) {
              for (var ox2 = -1; ox2 <= 1; ox2++) {
                var jx2 = ix + ox2, jy2 = iy + oy2;
                if (jx2 < 0 || jy2 < 0 || jx2 >= Y.nx || jy2 >= Y.ny) continue;
                var v = al[jy2 * Y.nx + jx2];
                if (v >= al[iy * Y.nx + ix] || v > en2) continue;
                if (ox2 && oy2 && (hucreKapali(Y, jx2, iy) || hucreKapali(Y, ix, jy2))) continue;
                var dd = Math.hypot((jx2 + 0.5) * SABIT.HUC - tx, (jy2 + 0.5) * SABIT.HUC - ty);
                if (v < en2 || dd < enD) { en2 = v; enD = dd; ex = jx2; ey = jy2; }
              }
            }
            if (ex === ix && ey === iy) break;
            ix = ex; iy = ey;
            var x2 = (ix + 0.5) * SABIT.HUC, y2 = (iy + 0.5) * SABIT.HUC;
            if (ad === 0 || gorus(Y, g.x, g.y, x2, y2)) { yonX = x2; yonY = y2; }
          }
        }
      }
      var dx = yonX - g.x, dy = yonY - g.y, d = Math.hypot(dx, dy) || 1;
      yuru(Y.iz, g, dx / d * hiz * dt, dy / d * hiz * dt, Y.maske); // SRV15
    }

    if (g._sikisBasX === undefined) {
      g._sikisBasX = g.x; g._sikisBasY = g.y; g._sikisSay = 0;
    }
    if (!itmeAktif && dolu(Y.iz, g.x, g.y, Y.maske)) { // SRV13 // SRV15
      g._suzul = { t: 0 };
    } else if (!itmeAktif && hedefVar && hiz > 0 && Math.hypot(tx - g.x, ty - g.y) > r + 30) { // SRV13
      g._sikisSay += dt;
      if (Math.hypot(g.x - g._sikisBasX, g.y - g._sikisBasY) > Math.min(16, hiz * 0.6)) {
        g._sikisBasX = g.x; g._sikisBasY = g.y; g._sikisSay = 0;
      }
      if (g._sikisSay >= SABIT.SUZUL_BEKLE) {
        g._suzul = { t: 0 }; g._sikisSay = 0;
      }
    } else {
      g._sikisBasX = g.x; g._sikisBasY = g.y; g._sikisSay = 0;
    }
  }

  function bosYer(Y, x, y, r, rng, maske) { // SRV15
    var minX = SABIT.KENAR + r, maxX = Y.w - SABIT.KENAR - r; // SRV15
    var minY = SABIT.KENAR + r, maxY = Y.h - SABIT.KENAR - r; // SRV15
    function clampX(v) { return Math.max(minX, Math.min(maxX, v)); } // SRV15
    function clampY(v) { return Math.max(minY, Math.min(maxY, v)); } // SRV15
    x = clampX(x); y = clampY(y); // SRV15
    if (!dolu(Y.iz, x, y, maske || Y.maske)) return { x: x, y: y }; // SRV15
    for (var d = 16; d <= 480; d += 16) { // SRV15
      var steps = Math.max(8, Math.round((2 * Math.PI * d) / 24)); // SRV15
      var a0 = rng.sonraki() * Math.PI * 2; // SRV15
      for (var k = 0; k < steps; k++) { // SRV15
        var a = a0 + (k / steps) * Math.PI * 2; // SRV15
        var tx = clampX(x + Math.cos(a) * d), ty = clampY(y + Math.sin(a) * d); // SRV15
        if (!dolu(Y.iz, tx, ty, maske || Y.maske)) return { x: tx, y: ty }; // SRV15
      } // SRV15
    } // SRV15
    var best = { x: Y.w / 2, y: Y.h / 2 }, bestD = Infinity; // SRV15
    for (var gx = minX; gx <= maxX; gx += 20) { // SRV15
      for (var gy = minY; gy <= maxY; gy += 20) { // SRV15
        if (dolu(Y.iz, gx, gy, maske || Y.maske)) continue; // SRV15
        var dd = Math.hypot(gx - x, gy - y); // SRV15
        if (dd < bestD) { bestD = dd; best = { x: gx, y: gy }; } // SRV15
      } // SRV15
    } // SRV15
    return best; // SRV15
  }

  function yolAcik(Y, x, y) { // SRV15
    for (var i = 0; i < 8; i++) { // SRV15
      var a = (i / 8) * Math.PI * 2; // SRV15
      if (!dolu(Y.iz, x + Math.cos(a) * 24, y + Math.sin(a) * 24, Y.maske)) return true; // SRV15
    } // SRV15
    return false; // SRV15
  }

  function yakinYer(Y, x, y, r, rng) {
    for (var i = 0; i < 12; i++) {
      var a = rng.sonraki() * Math.PI * 2, rr = 30 + rng.sonraki() * 60;
      var p = bosYer(Y, x + Math.cos(a) * rr, y + Math.sin(a) * rr, r, rng);
      if (yolAcik(Y, p.x, p.y)) return p;
    }
    return null;
  }

  return { SABIT: SABIT, dolu: dolu, yuru: yuru, yolOlustur: yolOlustur, hucreKapali: hucreKapali, gorus: gorus, alan: alan,
           hareket: hareket, bosYer: bosYer, yolAcik: yolAcik, yakinYer: yakinYer };
});
