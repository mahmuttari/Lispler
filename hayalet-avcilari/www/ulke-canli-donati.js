// Hayalet Avcıları — DON3: ülkeye özel hareketli harita donatıları (51 ülke × 3 donatı).
// Her donatı sabit bir GÖVDE resmi ve kodla oynatılan bir PARÇA resmidir (döner, sallanır, yüzer, yükselir, düşer, gidip gelir).
// Resimler ChatGPT'den (gorsel/DONATI-SARTNAME.md); yalnız görsel: çarpışma, hayalet, ağ alanı yoktur. Yerleşim yalnız bölüm + ülke +
// bölge tohumundan ve GORSEL_LISTESI'ndeki sabit boylardan gelir (her cihazda aynı); resim yüklü mü diye BAKILMAZ. Resim yüklenmemişse
// donatı hiç çizilmez (kod yedeği yok). Hareket kodludur, Math.random yoktur; az hareket ayarında durur.
// Kancalar: yolculuk.js harita kurulumunun sonu (ulkeDonatiKur), game.js'te yolculukDonatilariCiz'in yanı (ulkeDonatiCiz).
// Veri: ulke-canli-donati-veri.js (ULKE_DONATI_VERI), resim boyları: GORSEL_LISTESI, bağlantı noktası: DONATI_PARCA (liste.js).

// Hareket türüne göre parçanın kendi mafsalı: parça kutusuna oranla [x, y]
const ULKE_DONATI_MAFSAL = { don: [0.5, 0.5], eks: [0.5, 0.5], sal: [0.5, 0], yal: [0.5, 1], bob: [0.5, 0.5], yuk: [0.5, 1], dus: [0.5, 0], kay: [0.5, 0.5] };
const ULKE_DONATI_BOLGE_ADET = [3, 5]; // bölge başına en az, en çok (E8, 6 Ara 2026: "hareketli donatıları artıralım"; eskiden 2-4)
const ULKE_DONATI_TAU = Math.PI * 2;
// DON4 'eks': parça KENDİ ekseni etrafında döner (yatay silindir, düşey eksen…); ekran düzleminde döndürülemez, bu yüzden Blender'dan
// alınmış kare dizisi oynatılır: donati-<kod>-<n>-parca-k<i> (veri girdisinin 4. ve 5. alanı: kare sayısı, dönüş simetrisi).
// Hız 'don' formülüyle aynı, ×ULKE_DONATI_EKS_HIZ (kare geçişi 10-12 kare/tur: 'don'daki yavaşlıkta takılır görünürdü).
const ULKE_DONATI_EKS_HIZ = 2;

function ulkeDonatiAnahtar(kod, n, ad) { return "donati-" + kod.toLowerCase() + "-" + n + "-" + ad; }

// Bir donatının resim boyları (liste sabiti): gövde kutusu ve parça kutusu oyun pikseli olarak; hazır değilse null
function ulkeDonatiBoyut(kod, n, boy, tip) {
  if (typeof GORSEL_LISTESI !== "object" || !GORSEL_LISTESI || typeof DONATI_PARCA !== "object" || !DONATI_PARCA) return null;
  const g = GORSEL_LISTESI[ulkeDonatiAnahtar(kod, n, "govde")], p = GORSEL_LISTESI[ulkeDonatiAnahtar(kod, n, "parca")];
  const bag = DONATI_PARCA[kod.toLowerCase() + "-" + n];
  if (!g || !p || !bag) return null;
  // boy = gövde + parçanın (dinlenme konumunda, mafsal noktasına oturmuş) birleşik yüksekliği; kesici (gorsel_kes.py) aynı kuralı uygular
  const mf = ULKE_DONATI_MAFSAL[tip], y0 = bag[1] * g[1] - mf[1] * p[1];
  const s = boy / (Math.max(g[1], y0 + p[1]) - Math.min(0, y0));
  return { gw: g[0] * s, gh: g[1] * s, pw: p[0] * s, ph: p[1] * s, ax: bag[0], ay: bag[1], s };
}

// Çizilen kutu: gövde + parçanın mafsala göre en geniş yayılımı (dönen parça için daire, sallanan için pay)
function ulkeDonatiKutu(b, tip, cx, cy) {
  const x = cx - b.gw / 2, y = cy - b.gh / 2;
  const ox = x + b.ax * b.gw, oy = y + b.ay * b.gh, mf = ULKE_DONATI_MAFSAL[tip];
  const yar = Math.max(b.pw, b.ph) * (tip === "don" ? 0.5 : 0.6);
  let x0 = x, y0 = y, x1 = x + b.gw, y1 = y + b.gh;
  const mx = ox - mf[0] * b.pw, my = oy - mf[1] * b.ph;
  const a0 = tip === "don" ? ox - yar : mx - (tip === "sal" || tip === "yal" ? b.pw * 0.2 : 0);
  const a1 = tip === "don" ? ox + yar : mx + b.pw * (tip === "sal" || tip === "yal" ? 1.2 : 1);
  const c0 = tip === "don" ? oy - yar : my - (tip === "yuk" ? b.gh * 0.45 : 0);
  const c1 = tip === "don" ? oy + yar : my + b.ph + (tip === "dus" ? b.gh * 0.4 : 0);
  x0 = Math.min(x0, a0); x1 = Math.max(x1, a1); y0 = Math.min(y0, c0); y1 = Math.max(y1, c1);
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

// cizCak/cizEkle: yolculukHaritaKur'un çizilen kutu defteri. Hiçbir şey game.walls'a girmez (çarpışmasız): yürüme yolu etkilenmez.
function ulkeDonatiKur(cizCak, cizEkle) {
  game._ulkeDonatilar = [];
  const A = typeof YOLCULUK_AYAR === "object" ? YOLCULUK_AYAR : null, d = game && game._yolculukDuzen;
  const kod = typeof yolculukUlkeKodu === "function" ? yolculukUlkeKodu() : "-";
  if (!A || !d || kod === "-" || typeof ULKE_DONATI_VERI !== "object" || !ULKE_DONATI_VERI[kod]) return;
  const veri = ULKE_DONATI_VERI[kod], bolum = game.level || 1;
  const boyut = veri.map((v, i) => ulkeDonatiBoyut(kod, i + 1, v[2], v[1]));
  if (!boyut.some(Boolean)) return;
  const rnd = (b, n) => yolculukRastgele(bolum, kod, b, 9000 + n);
  const bas = yolculukBaslangic();
  const susler = game._yolculukDonatilar || [], sandiklar = game.sandiklar || [], yuvalar = game.yuvalar || [], liste = [];
  const ac = (a, b, pay) => a.x < b.x + b.w + pay && a.x + a.w + pay > b.x && a.y < b.y + b.h + pay && a.y + a.h + pay > b.y;
  // kademe 0 normal, 1 gevşek (süs payı yok, yuvaya biraz yakın), 2 son çare (yuvaya 100 px, engel payı 3 px, donatılar arası 8 px),
  // 3 yalnız bölgede 2'den az donatı kaldıysa (yuvaya 90 px, engel payı 0, çizilen kutu defteri yok sayılır, donatılar arası 4 px)
  const uygun = (U, cx, cy, z, oncekiCy, kademe) => {
    const ic = yolculukIcKutu(z);
    if (U.x < ic.x0 || U.x + U.w > ic.x1 || U.y < ic.y0 || U.y + U.h > ic.y1) return false;
    if (yolculukMeydanda(cx, cy, z, U.w, U.h) || yolculukYasakKutu(U.x, U.y, U.w, U.h, d, z, oncekiCy)) return false;
    if (yolculukArenaKapida(d, U.x, U.y, U.w, U.h)) return false;
    if (d.zones.some((zz) => U.x < zz.gate.x1 + 140 && U.x + U.w > zz.gate.x0 - 140 && U.y < zz.gate.bridgeY1 + 140 && U.y + U.h > zz.gate.bridgeY0 - 140)) return false;
    if (Math.hypot(cx - bas.x, cy - bas.y) < 150) return false;
    for (const yv of yuvalar) {
      const ag = yolculukYuvaAgzi(yv);
      const k1 = kademe === 0 ? 150 + U.w / 4 : kademe === 1 ? 120 : kademe === 2 ? 100 : 90, k2 = kademe === 0 ? 130 + U.w / 4 : kademe === 1 ? 105 : kademe === 2 ? 90 : 80;
      if (Math.hypot(ag.x - cx, ag.y - cy) < k1 || Math.hypot(yv.x - cx, yv.y - cy) < k2) return false;
    }
    if (game.ev && ac(U, game.ev, 24)) return false;
    if (sandiklar.some((s) => Math.hypot(s.x - cx, s.y - cy) < 90)) return false;
    if (yolculukEngelKesisir(U.x, U.y, U.w, U.h, kademe === 3 ? 0 : kademe === 2 ? 3 : 6)) return false; // su, duvar, diken, lav, yuva kutusu
    if (kademe < 3 && cizCak && cizCak(U, "donati", true)) return false;
    if (kademe === 0 && susler.some((p) => ac(U, { x: p.x - p.w / 2, y: p.y - p.h / 2, w: p.w, h: p.h }, 14))) return false;
    if (liste.some((q) => ac(U, q.kutu, kademe === 3 ? 4 : kademe === 2 ? 8 : 20))) return false;
    return true;
  };
  let oncekiCy = A.worldH / 2;
  for (let bolge = 1; bolge <= A.zoneCount; bolge++) {
    const z = d.zones[bolge - 1];
    const adet = ULKE_DONATI_BOLGE_ADET[0] + Math.floor(rnd(bolge, 1) * (ULKE_DONATI_BOLGE_ADET[1] - ULKE_DONATI_BOLGE_ADET[0] + 1));
    const bas0 = Math.floor(rnd(bolge, 2) * 3), { x0, x1, y0, y1 } = yolculukIcKutu(z);
    for (let q = 0; q < adet; q++) {
      let kondu = false;
      for (let tur = 0; tur < 3 && !kondu; tur++) { // sıradaki tür sığmazsa ötekiler denenir
        const idx = (bas0 + q + tur) % 3, b = boyut[idx];
        if (!b) continue;
        const sadece = (cx, cy, kademe) => {
          const U = ulkeDonatiKutu(b, veri[idx][1], cx, cy);
          if (!uygun(U, cx, cy, z, oncekiCy, kademe)) return false;
          const p = { kod, n: idx + 1, idx, tip: veri[idx][1], boy: veri[idx][2], x: cx, y: cy, w: b.gw, h: b.gh, bolge, kutu: U,
            eksN: veri[idx][3] || 0, eksSim: veri[idx][4] || 1, faz: rnd(bolge, 100 + q * 7 + idx), yon: rnd(bolge, 200 + q * 7 + idx) < 0.5 ? -1 : 1, hz: rnd(bolge, 300 + q * 7 + idx), b };
          liste.push(p); if (cizEkle) cizEkle(U, "donati", p);
          return true;
        };
        for (let deneme = 0; deneme < 150 && !kondu; deneme++) {
          const cx = x0 + b.gw / 2 + rnd(bolge, 400 + q * 977 + tur * 131 + deneme * 2) * Math.max(0, x1 - x0 - b.gw);
          const cy = y0 + b.gh / 2 + rnd(bolge, 401 + q * 977 + tur * 131 + deneme * 2) * Math.max(0, y1 - y0 - b.gh);
          kondu = sadece(cx, cy, 0);
        }
        // Yedek: seyrek ızgara taraması (belirlenimli sıra)
        const enKd = liste.filter((o) => o.bolge === bolge).length < 2 ? 3 : 2;
        for (let kd = 1; kd <= enKd && !kondu; kd++) for (let gy = y0 + 30; gy <= y1 - 30 && !kondu; gy += kd === 1 ? 44 : kd === 2 ? 26 : 20) for (let gx = x0 + 30; gx <= x1 - 30 && !kondu; gx += kd === 1 ? 44 : kd === 2 ? 26 : 20) kondu = sadece(gx, gy, kd);
      }
    }
    oncekiCy = z.gate.cy;
  }
  liste.sort((a, b) => (a.y + a.h / 2) - (b.y + b.h / 2));
  game._ulkeDonatilar = liste;
}

// LAV3b: 'yuk' donatıları: ateş (kıvılcım + ince duman) ya da buhar/duman (yumuşak puflar). Sınıflandırma ülke koduyla.
const ULKE_DONATI_ATES = { KE: 1, PK: 1, CA: 1, FR: 1, GH: 1, PL: 1 };
const ULKE_DONATI_PARCACIK_MAX = 40; // kare başına en çok çizilen parçacık (ekrandaki bütün donatılar toplamı)
// Ekranda n 'yuk' donatı varken donatı başına parçacık sayısı (saf): toplam her zaman ULKE_DONATI_PARCACIK_MAX'ı aşmaz.
function ulkeDonatiParcacikButcesi(n) {
  const kiv = n <= 4 ? 3 : n <= 8 ? 2 : 1, dum = n <= 8 ? 2 : 1;
  const topla = (kiv + dum) * n;
  if (n > 0 && topla > ULKE_DONATI_PARCACIK_MAX) { const k = Math.max(0, Math.floor(ULKE_DONATI_PARCACIK_MAX / n)); return { kivilcim: Math.min(kiv, Math.max(0, k - 1)), duman: Math.min(dum, k > 0 ? 1 : 0) }; }
  return { kivilcim: kiv, duman: dum };
}
// Havuzlu sprite'lar (bir kez kurulur; karede yeni nesne ya da gradyan yok)
let _udSpr;
function ulkeDonatiSprite() {
  if (_udSpr !== undefined) return _udSpr;
  _udSpr = null;
  try {
    const mk = (c0, c1, c2) => { const c = document.createElement("canvas"); c.width = c.height = 32; const x = c.getContext("2d"), g = x.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, c0); g.addColorStop(0.4, c1); g.addColorStop(1, c2); x.fillStyle = g; x.fillRect(0, 0, 32, 32); return c; };
    _udSpr = { kivilcim: mk("rgba(255,245,200,1)", "rgba(255,170,50,0.7)", "rgba(255,90,10,0)"), duman: mk("rgba(120,118,125,0.55)", "rgba(110,108,115,0.25)", "rgba(100,100,105,0)"), buhar: mk("rgba(255,255,255,0.7)", "rgba(240,244,250,0.32)", "rgba(235,240,248,0)") };
  } catch (e) { _udSpr = null; }
  return _udSpr;
}
function _udKarma(a, b) { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); }
// Parçacıklar: ox, oy (parçanın çıkış noktası, dünya), her biri (t + evre·T) / T içinde bir döngü; evre ve yön tohumlu
function ulkeDonatiParcacik(ctx, p, ox, oy, t, but) {
  const S = ulkeDonatiSprite();
  if (!S) return 0;
  const f = p.faz * 97.13, boy = p.h, ates = !!ULKE_DONATI_ATES[p.kod], e = ctx.globalAlpha;
  let say = 0;
  for (let j = 0; j < but.duman; j++) { // ince duman / buhar: yavaş, büyüyen, çok saydam
    const T = 2.6 + _udKarma(f, j + 5) * 1.4, v = (t + _udKarma(f, j + 9) * T) / T, u = v - Math.floor(v);
    const x = ox + Math.sin(u * 4 + f + j) * boy * 0.07 + (_udKarma(f, j + 2) - 0.5) * boy * 0.1 * u, y = oy - boy * (0.12 + 0.55 * u), r = boy * (0.09 + 0.16 * u);
    ctx.globalAlpha = e * Math.min(1, u * 5) * (1 - u) * (ates ? 0.35 : 0.5);
    ctx.drawImage(ates ? S.duman : S.buhar, x - r, y - r, r * 2, r * 2); say++;
  }
  if (ates && but.kivilcim > 0) {
    ctx.globalCompositeOperation = "lighter";
    for (let j = 0; j < but.kivilcim; j++) { // kıvılcım: kısa ömürlü, hızlı yükselir, yana savrulur
      const T = 0.8 + _udKarma(f, j + 21) * 0.9, v = (t + _udKarma(f, j + 25) * T) / T, u = v - Math.floor(v);
      const x = ox + (_udKarma(f, j + 31) - 0.5) * boy * 0.18 + Math.sin(u * 7 + j) * boy * 0.04 * u, y = oy - boy * (0.1 + 0.5 * Math.pow(u, 0.8)), r = Math.max(1.2, boy * 0.032) * (1 - 0.5 * u);
      ctx.globalAlpha = e * Math.min(1, u * 8) * (1 - u) * 0.9;
      ctx.drawImage(S.kivilcim, x - r * 1.6, y - r * 1.6, r * 3.2, r * 3.2); say++;
    }
    ctx.globalCompositeOperation = "source-over";
  }
  ctx.globalAlpha = e;
  return say;
}

// Hareket: zaman sn, p tohumlu parametreler. Sonuç ortak nesneye yazılır (kare başına nesne üretilmez).
const _udH = { x: 0, y: 0, a: 0, al: 1, ol: 1, k: 0 };
function ulkeDonatiHareket(p, t, az) {
  const h = _udH; h.x = 0; h.y = 0; h.a = 0; h.al = 1; h.ol = 1; h.k = 0;
  const f = p.faz, boy = p.h;
  // Rüzgâr: yavaş, her donatıda faz farkıyla esen ortak kuvvet
  const ruzgar = 0.75 + 0.25 * Math.sin(t * 0.31 + f * ULKE_DONATI_TAU);
  switch (p.tip) {
    case "eks": h.k = az ? f : p.yon * (0.1 + 0.12 * p.hz) * ULKE_DONATI_EKS_HIZ * (t + 2 * Math.sin(0.31 * t + f * 6)) + f; break; // tur sayısı (kesirli); kare seçimi ulkeDonatiCiz'de
    case "don": h.a = az ? f * ULKE_DONATI_TAU : p.yon * ULKE_DONATI_TAU * (0.1 + 0.12 * p.hz) * (t + 2 * Math.sin(0.31 * t + f * 6)) + f * ULKE_DONATI_TAU; break;
    case "sal": if (!az) h.a = 0.15 * ruzgar * (0.7 * Math.sin(t * (1.5 + p.hz * 0.7) + f * ULKE_DONATI_TAU) + 0.3 * Math.sin(t * 3.4 + f * 3)); break;
    case "yal": if (!az) h.a = 0.075 * ruzgar * (0.7 * Math.sin(t * (1.1 + p.hz * 0.5) + f * ULKE_DONATI_TAU) + 0.3 * Math.sin(t * 2.6 + f * 3)); break;
    case "bob": if (!az) { h.y = Math.sin(t * 1.7 + f * 6.28) * boy * 0.03; h.a = 0.05 * Math.sin(t * 1.3 + f * 6.28 + 1); h.x = Math.sin(t * 0.7 + f * 5) * boy * 0.02; } break;
    case "yuk": { // LAV3b: yükselirken yana yalpalar (u ile büyür); ateşte ölçek ve alfa hafif titrer
      const u = az ? 0.45 : (t * 0.3 + f) % 1; h.y = -u * boy * 0.5; h.ol = 0.55 + 0.65 * u; h.al = Math.min(1, u * 4) * (1 - u) * 1.4; if (h.al > 0.85) h.al = 0.85;
      if (!az) {
        h.x = Math.sin(t * 1.3 + f * 6.28) * boy * 0.045 * u;
        if (ULKE_DONATI_ATES[p.kod]) { h.ol *= 1 + 0.05 * Math.sin(t * 11 + f * 30) + 0.03 * Math.sin(t * 17.3 + f * 11); h.al *= 0.9 + 0.1 * Math.sin(t * 13 + f * 21); }
      }
      break;
    }
    case "dus": { const u = az ? 0.3 : (t * 0.85 + f) % 1; h.y = u * u * boy * 0.4; h.al = u < 0.8 ? 1 : (1 - u) * 5; h.ol = 0.55; break; } // damla resmi şişman çiziliyor: yarıya yakın küçültülür
    case "kay": if (!az) h.x = Math.sin(t * 0.55 + f * 6.28) * p.w * 0.22; break;
  }
  return h;
}

// 'eks' donatının kare dizisi: bütün kareler yüklendiyse resim dizisi, değilse null (eski tek resim sabit çizilir). Hazır olunca p._kare'de tutulur.
function ulkeDonatiKareler(p) {
  if (p._kare) return p._kare;
  const n = p.eksN || 0;
  if (n < 2) return null;
  const d = [];
  for (let i = 0; i < n; i++) { const im = gorsel(ulkeDonatiAnahtar(p.kod, p.n, "parca-k" + i)); if (!im) return null; d.push(im); }
  return (p._kare = d);
}

function ulkeDonatiCiz(ctx, kip) {
  if (typeof yolculukAcik !== "function" || !yolculukAcik() || !game || !Array.isArray(game._ulkeDonatilar) || !game._ulkeDonatilar.length) return;
  const cam = game.camera || { x: 0, y: 0 }, W = game.W || 0, H = game.H || 0;
  const Z = window.ZEM3A;
  const az = typeof yolculukAzHareket === "function" ? yolculukAzHareket() : false;
  const t = performance.now() / 1000;
  const mt = ctx.getTransform ? ctx.getTransform() : null, olcek = mt ? Math.hypot(mt.a, mt.b) || 1 : 1;
  const L = game._ulkeDonatilar;
  let yukSay = 0; // ekrandaki 'yuk' donatı sayısı: parçacık bütçesi buna göre
  for (let i = 0; i < L.length; i++) { const p = L[i], K = p.kutu; if (p.tip === "yuk" && !(K.x + K.w < cam.x || K.x > cam.x + W || K.y + K.h < cam.y || K.y > cam.y + H)) yukSay++; }
  const but = ulkeDonatiParcacikButcesi(yukSay);
  for (let i = 0; i < L.length; i++) {
    const p = L[i], K = p.kutu;
    if (K.x + K.w < cam.x || K.x > cam.x + W || K.y + K.h < cam.y || K.y > cam.y + H) continue; // ekran dışı: çizilmez
    const b = p.b, bx = p.x - b.gw / 2, by = p.y - b.gh / 2;
    const on = Z ? Z.onKutu(bx, by, b.gw, b.gh, by + b.gh) : false;
    if (kip === "arka" && on) continue;
    if (kip === "on" && !on) continue;
    const gim = gorsel(ulkeDonatiAnahtar(p.kod, p.n, "govde")), pim = gim ? gorsel(ulkeDonatiAnahtar(p.kod, p.n, "parca")) : null;
    if (!gim || !pim) continue; // resim yoksa donatı yok (kod yedeği yok)
    if (!on) p._solma = 1;
    const eski = ctx.globalAlpha;
    if (on) { const a = Z.alfa(p, bx, by, b.gw, b.gh); if (a !== 1) ctx.globalAlpha = eski * a; }
    const ga = ctx.globalAlpha;
    let ga0 = ga;
    resmiKutuyaCizKucuk(ctx, gim, bx, by, b.gw, b.gh, olcek, true);
    const h = ulkeDonatiHareket(p, t, az), mf = ULKE_DONATI_MAFSAL[p.tip];
    const pw = b.pw * h.ol, ph = b.ph * h.ol;
    ctx.save();
    ctx.translate(bx + b.ax * b.gw + h.x, by + b.ay * b.gh + h.y);
    if (h.a !== 0) ctx.rotate(h.a);
    if (h.al !== 1) ctx.globalAlpha = ga * h.al;
    let cim = pim, cim2 = null, a2 = 0;
    if (p.tip === "eks") { // zamandan kare; dizi tam yüklenmediyse eski tek resim SABİT (yanlış dönme yok)
      const kd = ulkeDonatiKareler(p);
      if (kd) { // LAV3b: iki bitişik kare alfa ile karışır (2–5 kare/sn kesik görünürdü); dizi döngüsel
        const tur = h.k * (p.eksSim || 1); let u = tur - Math.floor(tur); if (u >= 1) u = 0;
        const n = kd.length, pos = u * n, i0 = Math.floor(pos) % n, K = animKarisimUlke(pos - Math.floor(pos), az);
        cim = kd[i0]; if (K.a1 > 0.004) { cim2 = kd[(i0 + 1) % n]; a2 = K.a1; } ga0 = ga * K.a0;
      }
    }
    if (ga0 !== ga) ctx.globalAlpha = ga0;
    ulkeDonatiParcaCiz(ctx, cim, b, olcek, mf, pw, ph);
    if (cim2) { ctx.globalAlpha = ga * a2; ulkeDonatiParcaCiz(ctx, cim2, b, olcek, mf, pw, ph); }
    ctx.restore();
    ctx.globalAlpha = eski;
    if (p.tip === "yuk" && !az) { // faz kaydırmalı ikinci kopya (yarım döngü sonra) ve kodla ince parçacıklar
      const ox = bx + b.ax * b.gw + h.x, oy = by + b.ay * b.gh;
      const h2 = ulkeDonatiYukIkinci(p, t);
      ctx.save();
      ctx.translate(bx + b.ax * b.gw + h2.x, by + b.ay * b.gh + h2.y);
      ctx.globalAlpha = ga * h2.al * 0.6;
      ulkeDonatiParcaCiz(ctx, pim, b, olcek, mf, b.pw * h2.ol, b.ph * h2.ol);
      ctx.restore();
      ctx.globalAlpha = ga;
      ulkeDonatiParcacik(ctx, p, ox, oy, t, but);
      ctx.globalAlpha = eski;
    }
  }
}
// 'eks' karışımı (saf): f 0..1 kesir → taban kare alfa a0 (yarıdan sonra söner), sonraki kare a1 (yarıya dek belirir); az hareket: karışım yok
const _ukK = { a0: 1, a1: 0, w1: 0 };
function animKarisimUlke(f, az) {
  const s = az ? 0 : f * f * (3 - 2 * f);
  _ukK.w1 = s; _ukK.a0 = Math.min(1, 2 * (1 - s)); _ukK.a1 = Math.min(1, 2 * s);
  return _ukK;
}
function ulkeDonatiParcaCiz(ctx, cim, b, olcek, mf, pw, ph) {
  const e = gorselKucuk(cim, b.pw, b.ph, olcek); // önbellek her zaman taban boyda (yuk ölçeği karede değişir)
  if (e) ctx.drawImage(e.c, -mf[0] * pw, -mf[1] * ph, pw, ph); else ctx.drawImage(cim, -mf[0] * pw, -mf[1] * ph, pw, ph);
}
// 'yuk' ikinci kopyası: ilk kopyanın yarım döngü gerisindeki evre (faz + 0.5), kendi yalpası; ortak nesne
const _udH2 = { x: 0, y: 0, ol: 1, al: 1 };
function ulkeDonatiYukIkinci(p, t) {
  const h = _udH2, f = p.faz + 0.5, boy = p.h, u = (t * 0.3 + f) % 1;
  h.y = -u * boy * 0.5; h.ol = 0.55 + 0.65 * u; h.al = Math.min(0.85, Math.min(1, u * 4) * (1 - u) * 1.4);
  h.x = Math.sin(t * 1.1 + f * 6.28 + 2) * boy * 0.05 * u;
  return h;
}
