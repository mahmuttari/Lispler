// Hayalet Avcıları FSK1: gerçekçi, ince havai fişek motoru (yalnız GÖRÜNTÜ; hasar, ağ ve oyun durumuna alan girmez).
// Kullanıcı (3 Aralık 2026): "Kutlama havai fişeğinin sabit resmi güzel değil; tamamen hareketli olsun, kod ve resim karışık, çok ince resimler, gerçekçi."
// Akış: roket alttan yükselir (kavis, yavaşlayarak, kıvılcım izi) → tepede patlar → yüzlerce ince yıldız parçacığı (yerçekimi + hava direnci,
// kısa geçmiş noktalarından incelen ışık çizgisi, beyazdan renge sonra koyulaşarak sönme, titreme) → çıtırtı pırıltıları + hafif duman.
// Türler: peony (küre), krizantem (uzun izli), soguk (altın söğüt), halka, crossette (ikinci patlamalar), strobe (çakan noktalar).
// Resimler (ChatGPT paftası FS01, gorsel/CHATGPT-ISTEMI-FISEK.md): fs-nokta, fs-cizgi, fs-yildiz, fs-parilti, fs-duman-1..3, fs-kor, fs-yildiz6, fs-isik,
// fs-catirti, fs-patlak: renksiz ışık parçaları; renk tonu kodla (renk başına bir kez boyanmış tuval önbelleği). Resim yoksa kodlu nokta/çizgi yedeği.
// Performans: havuz sınırı FS_MAX nokta, iz geçmişi kısa; çizgiler (renk × solma kademesi) kovalarında tek yolda çizilir; patlama başına nokta sayısı
// eşzamanlı fişek sayısına bölünür. Az hareket (aeAzHareket): roket ve iz yok, birkaç sade patlama (yerinde belirip solan noktalar).
// Rastgelelik: tohumlu fsRast (Math.random yok). Kare sonunda game.js fsCiz(ctx, now) çağırır (dünya koordinatı; ppCiz'den sonra).
const FS_MAX = 900;        // eşzamanlı yıldız parçacığı (havuz sınırı)
const FS_ROKET_MAX = 12, FS_PATLAMA_MAX = 16, FS_DUMAN_MAX = 40, FS_CATIRTI_MAX = 120, FS_FLAS_MAX = 14, FS_KV_MAX = 80;
const FS_TURLER = ["peony", "krizantem", "soguk", "halka", "crossette", "strobe"];
const FS_TABAN = { peony: 130, krizantem: 120, soguk: 100, halka: 72, crossette: 24, strobe: 90 }; // tek başına patlamada nokta sayısı
// Renk paleti: [ad, taban renk]; ramp: beyaz → taban → koyu (kor) 8 kademe
const FS_RENKLER = [["kirmizi", [255, 74, 74]], ["turuncu", [255, 150, 56]], ["altin", [255, 206, 96]], ["limon", [236, 255, 110]],
  ["yesil", [96, 255, 150]], ["turkuaz", [84, 240, 236]], ["mavi", [96, 156, 255]], ["mor", [186, 124, 255]], ["pembe", [255, 118, 206]], ["beyaz", [235, 242, 255]]];
const FS = {
  parca: [], havuz: [], roket: [], patlama: [], duman: [], catirti: [], flas: [], kv: [], plan: [],
  sayim: { patlama: 0, tur: {}, roket: 0, enCok: 0 }, son: 0, tohum: 0, ramp: null, boya: new Map(), kova: [],
};
for (const t of FS_TURLER) FS.sayim.tur[t] = 0;

function fsRast() { const x = Math.sin(++FS.tohum * 127.1 + 0.913) * 43758.5453; return x - Math.floor(x); }
function fsAz() { return typeof aeAzHareket === "function" && aeAzHareket(); }
function fsHazir() { return true; }
function fsOlcek() {
  const W = typeof game === "object" && game && game.W ? game.W : 800, H = typeof game === "object" && game && game.H ? game.H : 400;
  return Math.max(0.8, Math.min(1.6, Math.min(W, H) / 390));
}
function fsSprite(ad) { return typeof gorsel === "function" ? gorsel("fs-" + ad) : null; }

// Renk rampı: her renk için 8 kademe (0 beyaz-sıcak, 1-4 taban, 5-7 koyulaşan kor)
function fsRamp() {
  if (FS.ramp) return FS.ramp;
  const kar = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  FS.ramp = FS_RENKLER.map(([, c]) => {
    const kor = [c[0] * 0.55 + 70, c[1] * 0.22 + 20, c[2] * 0.12 + 8];
    const o = [];
    for (let i = 0; i < 8; i++) {
      let r;
      if (i === 0) r = kar([255, 250, 238], c, 0.25);
      else if (i === 1) r = kar([255, 250, 238], c, 0.7);
      else if (i <= 4) r = c;
      else r = kar(c, kor, (i - 4) / 3);
      o.push("rgb(" + (r[0] | 0) + "," + (r[1] | 0) + "," + (r[2] | 0) + ")");
    }
    return o;
  });
  return FS.ramp;
}
function fsHex(ci) { const c = FS_RENKLER[ci][1]; return "rgb(" + c[0] + "," + c[1] + "," + c[2] + ")"; }

// Renk tonlu sprite (renk başına bir kez boyanır): saydam piksellere taban renk, çekirdek beyaza yakın kalır
function fsBoya(ad, ci) {
  const im = fsSprite(ad);
  if (!im) return null;
  const k = ad + "|" + ci;
  let c = FS.boya.get(k);
  if (c && c._im === im) return c;
  c = document.createElement("canvas");
  c.width = im.naturalWidth || im.width; c.height = im.naturalHeight || im.height;
  const x = c.getContext("2d");
  x.drawImage(im, 0, 0);
  x.globalCompositeOperation = "source-atop";
  x.globalAlpha = 0.78; x.fillStyle = fsHex(ci); x.fillRect(0, 0, c.width, c.height);
  x.globalAlpha = 0.42; x.drawImage(im, 0, 0);
  c._im = im;
  FS.boya.set(k, c);
  return c;
}

function fsAl() { return FS.parca.length >= FS_MAX ? null : (FS.havuz.pop() || { hx: [], hy: [] }); }
function fsVer(p) { if (FS.havuz.length < 200) FS.havuz.push(p); }
function fsOzel(tur) { // tür özellikleri: sürükleme, yerçekimi, ömür, iz uzunluğu (nokta), iz örnekleme aralığı (sn)
  switch (tur) {
    case "krizantem": return { drag: 1.35, g: 38, omur: 2.3, K: 7, ds: 0.03 };
    case "soguk": return { drag: 2.1, g: 62, omur: 3.1, K: 8, ds: 0.05 };
    case "halka": return { drag: 1.7, g: 30, omur: 1.7, K: 5, ds: 0.025 };
    case "crossette": return { drag: 1.5, g: 34, omur: 1.9, K: 5, ds: 0.025 };
    case "strobe": return { drag: 1.9, g: 34, omur: 2.0, K: 2, ds: 0.03 };
    default: return { drag: 1.8, g: 42, omur: 1.8, K: 5, ds: 0.026 };
  }
}

// Tek yıldız parçacığı
function fsNokta(x, y, vx, vy, tur, ci, omur, o) {
  const p = fsAl();
  if (!p) return null;
  const oz = fsOzel(tur);
  p.x = x; p.y = y; p.vx = vx; p.vy = vy; p.tur = tur; p.ci = ci; p.yas = 0;
  p.omur = omur || oz.omur; p.drag = oz.drag; p.g = oz.g; p.K = oz.K; p.ds = oz.ds; p.acc = 0;
  p.faz = fsRast() * 6.283; p.frek = 18 + 14 * fsRast(); p.n = 1; p.bol = 0; p.boy = 1; p.cocuk = false; p.kv = false; p.az = false;
  if (o) Object.assign(p, o);
  p.hx.length = 0; p.hy.length = 0; p.hx.push(x); p.hy.push(y);
  FS.parca.push(p);
  return p;
}

// (x, y) noktasında tür patlaması. boyut: 1 normal, 1,3 büyük. n: nokta sayısı (verilmezse bütçeye göre)
function fsPatlat(x, y, tur, ci, boyut = 1, n, ci2) {
  if (FS_TURLER.indexOf(tur) < 0) tur = "peony";
  if (typeof ci !== "number") ci = (fsRast() * FS_RENKLER.length) | 0;
  if (typeof ci2 !== "number") ci2 = ci;
  const az = fsAz(), ol = fsOlcek() * boyut;
  const aktif = FS.patlama.length + FS.roket.length + FS.plan.length;
  if (az && FS.patlama.length >= 3) return 0;
  if (FS.patlama.length >= FS_PATLAMA_MAX) FS.patlama.shift();
  const bos = FS_MAX - FS.parca.length;
  let sayi = n || Math.round(FS_TABAN[tur] * Math.max(0.42, 1 - 0.09 * Math.max(0, aktif))); // eşzamanlı fişek arttıkça pay küçülür
  if (!n) sayi = Math.min(sayi, Math.max(20, Math.floor(bos / Math.max(1, FS.roket.length + FS.plan.length + 1))));
  if (az) sayi = Math.min(sayi, 26);
  sayi = Math.min(sayi, bos);
  const R = 120 * ol;
  const kure = (i) => { const z = 1 - 2 * ((i * 0.618034 + 0.17) % 1); return 0.3 + 0.7 * Math.sqrt(1 - z * z); }; // 3B küre izdüşümü: yarıçap çarpanı (kenarda yoğun, içeride seyrek)
  let yap = 0;
  const a0 = fsRast() * 6.283;
  if (az) { // sade: yerinde belirip solan noktalar
    for (let i = 0; i < sayi; i++) {
      const a = a0 + i / sayi * 6.283, d = R * (0.5 + 0.3 * ((i * 7) % 3) / 2);
      const p = fsNokta(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.9, 0, 0, tur, i & 1 ? ci2 : ci, 0.9, { az: true, K: 1, g: 0, drag: 9 });
      if (p) yap++;
    }
  } else if (tur === "halka") {
    const tilt = 0.45 + 0.5 * fsRast(), rot = fsRast() * 3.14;
    for (let i = 0; i < sayi; i++) {
      const a = i / sayi * 6.283, v = R * 1.7 * (0.97 + 0.06 * fsRast());
      const ux = Math.cos(a) * v, uy = Math.sin(a) * v * tilt;
      const p = fsNokta(x, y, ux * Math.cos(rot) - uy * Math.sin(rot), ux * Math.sin(rot) + uy * Math.cos(rot), tur, ci, 1.6 + 0.3 * fsRast());
      if (p) yap++;
    }
  } else if (tur === "krizantem") {
    for (let i = 0; i < sayi; i++) {
      const a = a0 + i / sayi * 6.283 + 0.06 * fsRast(), v = R * 1.35 * (i & 1 ? 1 : 0.62) * kure(i) * (0.92 + 0.16 * fsRast());
      const p = fsNokta(x, y, Math.cos(a) * v, Math.sin(a) * v, tur, i & 1 ? ci2 : ci, 2.0 + 0.5 * fsRast());
      if (p) yap++;
    }
  } else if (tur === "soguk") {
    for (let i = 0; i < sayi; i++) {
      const a = a0 + i / sayi * 6.283 + 0.08 * fsRast(), v = R * 1.5 * (0.7 + 0.4 * fsRast()) * (0.55 + 0.45 * kure(i));
      const p = fsNokta(x, y, Math.cos(a) * v, Math.sin(a) * v * 0.9 - 10, tur, i % 5 === 0 ? 9 : 2, 2.7 + 0.8 * fsRast());
      if (p) yap++;
    }
  } else if (tur === "crossette") {
    for (let i = 0; i < sayi; i++) {
      const a = a0 + i / sayi * 6.283, v = R * 1.45 * (0.92 + 0.16 * fsRast());
      const p = fsNokta(x, y, Math.cos(a) * v, Math.sin(a) * v, tur, i & 1 ? ci2 : ci, 1.9, { bol: 0.5 + 0.12 * fsRast(), boy: 1.25 });
      if (p) yap++;
    }
  } else if (tur === "strobe") {
    for (let i = 0; i < sayi; i++) {
      const a = a0 + i / sayi * 6.283 + 0.1 * fsRast(), v = R * 1.3 * (0.55 + 0.5 * fsRast()) * kure(i);
      const p = fsNokta(x, y, Math.cos(a) * v, Math.sin(a) * v, tur, 9, 1.6 + 0.8 * fsRast(), { frek: 10 + 8 * fsRast() });
      if (p) yap++;
    }
  } else { // peony: eşit dağılmış küre (iki halka kabuğu)
    for (let i = 0; i < sayi; i++) {
      const a = a0 + i / sayi * 6.283 * 1.0 + 0.05 * fsRast(), v = R * 1.8 * (i % 3 === 0 ? 0.72 : 1) * kure(i) * (0.94 + 0.1 * fsRast());
      const p = fsNokta(x, y, Math.cos(a) * v, Math.sin(a) * v, tur, i % 3 === 1 ? ci2 : ci, 1.7 + 0.35 * fsRast());
      if (p) yap++;
    }
  }
  FS.sayim.patlama++; FS.sayim.tur[tur]++;
  const pt = { x, y, tur, ci, bas: FS.son, t: 0, catir: az ? 0 : Math.round((tur === "strobe" ? 8 : 12) * Math.max(0.5, boyut)), sonraki: 0.5, ol };
  FS.patlama.push(pt);
  // ışık yayılımı: çok hafif yumuşak parlama (disk + patlak) ve duman tülü
  if (!az) {
    if (FS.flas.length >= FS_FLAS_MAX) FS.flas.shift();
    FS.flas.push({ x, y, t: 0, omur: 0.42, ci, r: 150 * ol });
    const dn = Math.min(3, FS_DUMAN_MAX - FS.duman.length);
    for (let i = 0; i < dn; i++) {
      if (FS.duman.length >= FS_DUMAN_MAX) FS.duman.shift();
      const a = fsRast() * 6.283, d = 25 * ol * fsRast();
      FS.duman.push({ x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, vx: (fsRast() - 0.5) * 10, vy: -7 - 6 * fsRast(), t: -0.25 - 0.25 * i, omur: 2.6 + fsRast(), r0: 34 * ol, r1: (70 + 30 * fsRast()) * ol, k: 1 + (i % 3), rot: fsRast() * 6.283 });
    }
  }
  FS.sayim.enCok = Math.max(FS.sayim.enCok, FS.parca.length);
  return yap;
}

// Roket: (x0, y0)'dan (x1, y1) tepe noktasına kavisle yükselir (yavaşlayarak), orada patlar. Az hareket: roketsiz doğrudan patlama.
function fsRoketAt(x0, y0, x1, y1, tur, ci, boyut = 1, ci2) {
  if (fsAz()) return fsPatlat(x1, y1, tur, ci, boyut, undefined, ci2);
  if (FS.roket.length >= FS_ROKET_MAX) { const r = FS.roket.shift(); fsPatlat(r.x1, r.y1, r.tur, r.ci, r.boyut, undefined, r.ci2); }
  const mesafe = Math.hypot(x1 - x0, y1 - y0);
  FS.roket.push({ x0, y0, x1, y1, x: x0, y: y0, t: 0, T: Math.max(0.55, Math.min(0.9, mesafe / 520)), tur, ci, ci2, boyut, egri: (fsRast() - 0.5) * 36, hx: [x0], hy: [y0], acc: 0, duman: 0 });
  FS.sayim.roket++;
  return 1;
}

// Gecikmeli roket (efsane kutlama gibi dizi fişek): gecikme sn
function fsPlanla(gecikme, x0, y0, x1, y1, tur, ci, boyut = 1, ci2) {
  FS.plan.push({ t: gecikme, x0, y0, x1, y1, tur, ci, boyut, ci2 });
}

// Bölüm sonu kutlaması: i. atış, merkez (cx, cy) çevresinde farklı yerlerden kalkan roketlar. efsane: daha bol ve büyük.
function fsKutlamaAt(i, cx, cy, efsane = false, gec = 0) {
  const W = typeof game === "object" && game && game.W ? game.W : 800, H = typeof game === "object" && game && game.H ? game.H : 400;
  const kx = typeof game === "object" && game && game.camera ? game.camera.x : cx - W / 2, ky = typeof game === "object" && game && game.camera ? game.camera.y : cy - H / 2;
  const TUR = [["peony", "krizantem"], ["halka", "soguk"], ["crossette", "strobe"]];
  const RN = [[0, 7], [2, 5], [8, 4], [1, 6], [3, 9], [5, 0]];
  const yan = efsane ? [0.14, 0.32, 0.5, 0.68, 0.86] : [0.24, 0.5, 0.78];
  const adet = efsane ? 3 : 2;
  for (let k = 0; k < adet; k++) {
    const tur = TUR[(i + (efsane ? k : 0)) % 3][k % 2];
    const rn = RN[(i * 2 + k) % RN.length];
    const fx = yan[(i + k * 2 + (fsRast() * 2 | 0)) % yan.length];
    const x1 = kx + W * (fx + (fsRast() - 0.5) * 0.08), y1 = ky + H * (0.2 + 0.2 * fsRast());
    const x0 = x1 + (fsRast() - 0.5) * W * 0.3, y0 = ky + H + 12;
    fsPlanla(gec + k * 0.14 + (efsane ? 0.05 * k : 0), x0, y0, x1, y1, tur, efsane && k === 0 ? 2 : rn[0], efsane ? 1.3 : 1, efsane ? 7 : rn[1]);
  }
}

function fsTemizle() {
  for (const p of FS.parca) fsVer(p);
  FS.parca.length = 0; FS.roket.length = 0; FS.patlama.length = 0; FS.duman.length = 0; FS.catirti.length = 0; FS.flas.length = 0; FS.kv.length = 0; FS.plan.length = 0;
}
function fsAktif() { return FS.parca.length + FS.roket.length + FS.patlama.length + FS.duman.length + FS.catirti.length + FS.flas.length + FS.kv.length + FS.plan.length > 0; }

// Fizik adımı
function fsAdim(dt) {
  if (dt <= 0) return;
  const ol = fsOlcek();
  // 1) plan: gecikmesi dolan roketlar kalkar
  for (let i = FS.plan.length - 1; i >= 0; i--) {
    const q = FS.plan[i]; q.t -= dt;
    if (q.t <= 0) { FS.plan.splice(i, 1); fsRoketAt(q.x0, q.y0, q.x1, q.y1, q.tur, q.ci, q.boyut, q.ci2); }
  }
  // 2) roketlar: yavaşlayarak yükselir, kıvılcım ve duman bırakır
  for (let i = FS.roket.length - 1; i >= 0; i--) {
    const r = FS.roket[i]; r.t += dt;
    const u = Math.min(1, r.t / r.T), e = 1 - Math.pow(1 - u, 2.3);
    r.x = r.x0 + (r.x1 - r.x0) * e + r.egri * Math.sin(u * Math.PI * 0.9);
    r.y = r.y0 + (r.y1 - r.y0) * e;
    r.acc += dt;
    if (r.acc >= 0.02) { r.acc = 0; r.hx.push(r.x); r.hy.push(r.y); if (r.hx.length > 10) { r.hx.shift(); r.hy.shift(); } }
    if (FS.kv.length < FS_KV_MAX && u < 0.97) { // kuyruk kıvılcımı
      FS.kv.push({ x: r.x + (fsRast() - 0.5) * 2, y: r.y + 2, vx: (fsRast() - 0.5) * 34, vy: 22 + 40 * fsRast(), t: 0, omur: 0.35 + 0.35 * fsRast() });
    }
    r.duman -= dt;
    if (r.duman <= 0 && FS.duman.length < FS_DUMAN_MAX - 6 && u < 0.9) {
      r.duman = 0.09;
      FS.duman.push({ x: r.x, y: r.y + 4, vx: (fsRast() - 0.5) * 8, vy: -3, t: 0, omur: 0.9, r0: 8 * ol, r1: 20 * ol, k: 1 + (i & 1), rot: fsRast() * 6.283, soluk: 0.5 });
    }
    if (u >= 1) { FS.roket.splice(i, 1); fsPatlat(r.x1, r.y1, r.tur, r.ci, r.boyut, undefined, r.ci2); }
  }
  // 3) yıldız parçacıkları
  const L = FS.parca;
  for (let i = L.length - 1; i >= 0; i--) {
    const p = L[i];
    p.yas += dt;
    if (p.yas >= p.omur) { fsVer(L.splice(i, 1)[0]); continue; }
    if (p.az) continue;
    const s = Math.exp(-p.drag * dt);
    p.vx *= s; p.vy = p.vy * s + p.g * dt;
    p.x += p.vx * dt; p.y += p.vy * dt;
    p.acc += dt;
    if (p.acc >= p.ds) {
      p.acc -= p.ds;
      p.hx.push(p.x); p.hy.push(p.y);
      if (p.hx.length > p.K) { p.hx.shift(); p.hy.shift(); }
    }
    if (p.bol && p.yas >= p.bol && L.length < FS_MAX - 4) { // crossette: ikinci küçük patlama (dört kol)
      const a0 = Math.atan2(p.vy, p.vx) + 0.785, v = 85 * ol * p.boy;
      for (let k = 0; k < 4; k++) {
        const a = a0 + k * 1.5708;
        fsNokta(p.x, p.y, p.vx * 0.3 + Math.cos(a) * v, p.vy * 0.3 + Math.sin(a) * v, "crossette", p.ci, 0.75 + 0.15 * fsRast(), { cocuk: true, K: 4, drag: 2.4, ds: 0.022 });
      }
      p.bol = 0; p.yas = p.omur; // ana parçacık biter (sonraki turda silinir)
      FS.flas.length < FS_FLAS_MAX && FS.flas.push({ x: p.x, y: p.y, t: 0, omur: 0.2, ci: p.ci, r: 34 * ol });
    }
  }
  // 4) patlama sonrası çıtırtı pırıltıları
  for (let i = FS.patlama.length - 1; i >= 0; i--) {
    const b = FS.patlama[i]; b.t += dt;
    if (b.t > 3.6) { FS.patlama.splice(i, 1); continue; }
    while (b.catir > 0 && b.t >= b.sonraki && FS.catirti.length < FS_CATIRTI_MAX) {
      b.catir--; b.sonraki += 0.07 + 0.12 * fsRast();
      const a = fsRast() * 6.283, d = b.ol * 105 * (0.35 + 0.95 * fsRast());
      FS.catirti.push({ x: b.x + Math.cos(a) * d, y: b.y + Math.sin(a) * d * 0.9 + 12 * b.t * b.t, t: 0, omur: 0.14 + 0.16 * fsRast(), ci: fsRast() < 0.5 ? b.ci : 9 });
    }
  }
  for (let i = FS.catirti.length - 1; i >= 0; i--) { const c = FS.catirti[i]; c.t += dt; if (c.t >= c.omur) FS.catirti.splice(i, 1); }
  for (let i = FS.kv.length - 1; i >= 0; i--) {
    const k = FS.kv[i]; k.t += dt;
    if (k.t >= k.omur) { FS.kv.splice(i, 1); continue; }
    k.vy += 140 * dt; k.vx *= Math.exp(-3 * dt); k.x += k.vx * dt; k.y += k.vy * dt;
  }
  for (let i = FS.duman.length - 1; i >= 0; i--) {
    const d = FS.duman[i]; d.t += dt;
    if (d.t >= d.omur) { FS.duman.splice(i, 1); continue; }
    if (d.t > 0) { d.x += d.vx * dt; d.y += d.vy * dt; d.rot += 0.1 * dt; }
  }
  for (let i = FS.flas.length - 1; i >= 0; i--) { const f = FS.flas[i]; f.t += dt; if (f.t >= f.omur) FS.flas.splice(i, 1); }
}

// Sprite çizimi (renkli tuval ya da yedek: yumuşak daire)
function fsSpriteCiz(ctx, ad, ci, x, y, w, h, rot) {
  const c = fsBoya(ad, ci);
  if (c) {
    if (rot) { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.drawImage(c, -w / 2, -h / 2, w, h); ctx.restore(); }
    else ctx.drawImage(c, x - w / 2, y - h / 2, w, h);
    return;
  }
  ctx.fillStyle = FS_RENKLER[ci] ? fsRamp()[ci][3] : "#fff";
  ctx.beginPath(); ctx.arc(x, y, Math.max(0.6, Math.min(w, h) * 0.22), 0, 6.283); ctx.fill();
}

// Kare sonu: adım + çizim (ekleme karışımı). Dünya koordinatı.
function fsCiz(ctx, now = performance.now()) {
  const dt = FS.son ? Math.min(0.05, Math.max(0, (now - FS.son) / 1000)) : 0;
  FS.son = now;
  if (!fsAktif()) return;
  fsAdim(dt);
  const ol = fsOlcek(), rp = fsRamp(), L = FS.parca;
  ctx.save();
  // duman tülü (normal karışım, çok soluk)
  if (FS.duman.length) {
    for (const d of FS.duman) {
      if (d.t < 0) continue;
      const u = d.t / d.omur, r = d.r0 + (d.r1 - d.r0) * u;
      const a = Math.min(1, u * 4) * (1 - u) * (d.soluk ? 0.16 : 0.13);
      ctx.globalAlpha = a;
      const im = fsSprite("duman-" + d.k);
      if (im) { ctx.save(); ctx.translate(d.x, d.y); ctx.rotate(d.rot); ctx.drawImage(im, -r, -r, r * 2, r * 2); ctx.restore(); }
      else { ctx.fillStyle = "#aab4c8"; ctx.beginPath(); ctx.arc(d.x, d.y, r * 0.8, 0, 6.283); ctx.fill(); }
    }
  }
  ctx.globalCompositeOperation = "lighter";
  // ışık yayılımı
  for (const f of FS.flas) {
    const u = f.t / f.omur, a = (1 - u) * (1 - u);
    ctx.globalAlpha = 0.22 * a;
    fsSpriteCiz(ctx, "isik", f.ci, f.x, f.y, f.r * (1 + 0.6 * u), f.r * (1 + 0.6 * u));
    if (u < 0.45) { ctx.globalAlpha = 0.7 * (1 - u / 0.45); fsSpriteCiz(ctx, "patlak", f.ci, f.x, f.y, f.r * 0.9, f.r * 0.9, 0); }
  }
  // roket izi ve başı
  for (const r of FS.roket) {
    const n = r.hx.length;
    if (n > 1) {
      ctx.lineCap = "round"; ctx.strokeStyle = "#ffd9a0";
      const bol = [[0, 0.6, 0.28], [Math.max(0, n - 9), 1.0, 0.55], [Math.max(0, n - 5), 1.6, 0.9]];
      for (const [bas, w, a] of bol) {
        ctx.globalAlpha = a; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(r.hx[bas], r.hy[bas]);
        for (let j = bas + 1; j < n; j++) ctx.lineTo(r.hx[j], r.hy[j]);
        ctx.lineTo(r.x, r.y); ctx.stroke();
      }
    }
    ctx.globalAlpha = 1; fsSpriteCiz(ctx, "nokta", 2, r.x, r.y, 9, 9);
    ctx.globalAlpha = 0.8; fsSpriteCiz(ctx, "yildiz", 9, r.x, r.y, 12, 12, r.t * 6);
  }
  for (const k of FS.kv) {
    const u = k.t / k.omur;
    ctx.globalAlpha = 1 - u; // ince kıvılcım çizgisi (en/boy 8:1), uçuş yönünde
    fsSpriteCiz(ctx, "cizgi", 1, k.x, k.y, 12 * (1 - 0.4 * u), 1.5 * (1 - 0.4 * u), Math.atan2(k.vy, k.vx));
  }
  // yıldız izleri: (renk × solma kademesi × saydamlık) kovalarında tek yol
  const KOVA = FS.kova; KOVA.length = 0;
  for (let i = 0; i < L.length; i++) {
    const p = L[i], u = p.yas / p.omur;
    if (p.az || p.hx.length < 2) continue;
    const kad = Math.min(7, (u * 8) | 0);
    const sol = u < 0.55 ? 3 : u < 0.8 ? 2 : u < 0.93 ? 1 : 0; // saydamlık kademesi (4)
    if (p.tur === "strobe") continue;
    const key = (p.ci * 8 + kad) * 4 + sol;
    (KOVA[key] || (KOVA[key] = [])).push(p);
  }
  ctx.lineCap = "butt"; ctx.lineJoin = "round";
  for (const key in KOVA) {
    const B = KOVA[key];
    if (!B.length) continue;
    const sol = key & 3, kad = (key >> 2) & 7, ci = key >> 5;
    ctx.strokeStyle = rp[ci][kad];
    for (let kat = 0; kat < 2; kat++) {
      ctx.globalAlpha = (kat ? 0.95 : 0.4) * (0.25 + 0.25 * sol);
      ctx.lineWidth = kat ? 1.3 : 0.6; // CSS px (ctx dpr ile ölçekli): ince iz çizgisi 0,6-1,3 px
      ctx.beginPath();
      for (let i = 0; i < B.length; i++) {
        const p = B[i], n = p.hx.length, bas = kat ? Math.max(0, n - 3) : 0;
        ctx.moveTo(p.hx[bas], p.hy[bas]);
        for (let j = bas + 1; j < n; j++) ctx.lineTo(p.hx[j], p.hy[j]);
        ctx.lineTo(p.x, p.y);
      }
      ctx.stroke();
    }
  }
  // yıldız başları (titreme)
  for (let i = 0; i < L.length; i++) {
    const p = L[i], u = p.yas / p.omur;
    let a = u < 0.5 ? 1 : Math.max(0, 1 - (u - 0.5) / 0.5);
    if (p.tur === "strobe") a *= Math.sin(p.yas * p.frek + p.faz) > 0.35 ? 1 : 0.05;
    else a *= 0.7 + 0.3 * Math.sin(p.yas * p.frek + p.faz);
    if (a < 0.08) continue;
    const kad = Math.min(7, (u * 8) | 0);
    const s = (p.cocuk ? 3.5 : p.tur === "soguk" ? 4 : 4.5) * (u > 0.7 ? 1 - (u - 0.7) * 1.2 : 1); // yarı çap: çizim boyu ≤ 9 px (çekirdek ~3 px, ışıma ≤ 12 px)
    ctx.globalAlpha = a;
    const c = fsBoya("nokta", p.ci);
    if (c) ctx.drawImage(c, p.x - s, p.y - s, s * 2, s * 2);
    else { ctx.fillStyle = rp[p.ci][kad]; ctx.beginPath(); ctx.arc(p.x, p.y, s * 0.35, 0, 6.283); ctx.fill(); }
  }
  // çıtırtı pırıltıları
  for (const c of FS.catirti) {
    const u = c.t / c.omur, a = Math.sin(u * Math.PI), s = 7 + 4 * (1 - u); // ≤ 11 px
    ctx.globalAlpha = a; fsSpriteCiz(ctx, "catirti", c.ci, c.x, c.y, s, s);
    ctx.globalAlpha = a * 0.7; fsSpriteCiz(ctx, "parilti", 9, c.x, c.y, s, s, u * 1.5);
  }
  ctx.restore();
}

function fsSay() {
  const tur = {};
  for (const p of FS.parca) tur[p.tur] = (tur[p.tur] || 0) + 1;
  return { parca: FS.parca.length, roket: FS.roket.length, patlama: FS.patlama.length, duman: FS.duman.length, catirti: FS.catirti.length, flas: FS.flas.length, kv: FS.kv.length, plan: FS.plan.length, tur, maks: FS_MAX, sayim: FS.sayim };
}
