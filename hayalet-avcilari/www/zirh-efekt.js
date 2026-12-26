// Hayalet Avcıları ZIR2: zırhlı hayaletlerde demir sesi, kıvılcım ışıması ve canla birlikte dökülen zırh parçaları.
// gorsel.js'ten SONRA yüklenir (zirhKademesi, zirhParcalari, ZIRH_YER, HAYALET_KUTU oradan). Yalnız GÖRÜNTÜ ve ses:
// oyun durumuna, çarpışmaya, ağ paketine alan girmez; çevrimiçi istemci de gelen hp'den aynı parça sayısını bulur.
//
// Dökülme ölçütü (belirlenimli): kademenin parça listesi n parçadır (kademe 1: 1, 2: 3, 3: 4, 4: 4); görünen parça sayısı
//   v = ⌈ n × hp / maxHp ⌉  (hp > 0 iken en az 1; ölünce 0).
// Parçalar sondan düşer (göğüs, sağ omuz, sol omuz, alın en son). n = 4 için: hp oranı > 3/4 → 4, ≤ 3/4 → 3, ≤ 1/2 → 2,
// ≤ 1/4 → 1, ölümde 0 (son parça son can diliminde, ölümle gider). Düşüş her karede hp'den izlenir (zirhIzle): hangi yolla
// can azalırsa azalsın (mermi, yanık, patlama, çevrimiçi anlık görüntü) parça bir kez düşer.
// Rastgelelik: yalnız sabit tohumlu xorshift (yalnız görsel dağılım için).
const ZE_KIV_MAX = 24;        // eşzamanlı kıvılcım efekti
const ZE_PARCA_MAX = 16;      // eşzamanlı uçan zırh parçası
const ZE_KIV_SURE = 250;      // ms
const ZE_PARCA_SURE = 900;    // ms
const ZE_G = 900;             // px/sn² (parça yerçekimi)
const ZE_YOGUN = { kiv: 10, parca: 5 }; // kalabalıkta (≥40 hayalet) havuz sınırları
const ZE = { kiv: [], parca: [], tohum: 0x9e3779b1, sira: 0, sprite: null };

function zeRast() { // xorshift32, 0..1
  let x = ZE.tohum | 0;
  x ^= x << 13; x ^= x >>> 17; x ^= x << 5;
  ZE.tohum = x;
  return (x >>> 0) / 4294967296;
}
function zeAz() { return typeof aeAzHareket === "function" && aeAzHareket(); }
function zeKalabalik() {
  const lim = typeof ZIRH_COK_HAYALET === "number" ? ZIRH_COK_HAYALET : 40;
  return typeof game === "object" && !!game && Array.isArray(game.ghosts) && game.ghosts.length >= lim;
}
function zeEkranda(x, y, pay) {
  return typeof aeEkranda === "function" ? aeEkranda(x, y, pay) : true;
}

// ---- Parça sayısı (belirlenimli) ----
function zirhTumParcalar(g) {
  const k = zirhKademesi(g);
  return k ? zirhParcalari(k, false) : [];
}
function zirhGorunenSayi(g) {
  const n = zirhTumParcalar(g).length;
  if (!n) return 0;
  if (g.type === "ghostFade") return n; // solan iz: olduğu gibi (gerçek dağılma zirhOlum'da)
  const hp = g.hp, m = g.maxHp || 0;
  if (!(m > 0) || typeof hp !== "number") return n;
  if (hp <= 0) return 0;
  return Math.max(1, Math.min(n, Math.ceil((n * hp) / m - 1e-9)));
}
// gorsel.js zirhCiz kancası: çizilecek parça anahtarları (az kipte tek bindirme)
function zirhGorunenParcalar(g, k, az) {
  const v = zirhGorunenSayi(g);
  if (v <= 0) return [];
  if (az) return zirhParcalari(k, true);
  return zirhParcalari(k, false).slice(0, v);
}
// gorsel.js zirhCiz kancası: vurulan parça kısa süre ek parlar
function zirhParlak(g, anahtar, parlak) {
  if (g && g._zp === anahtar && g._zpT) {
    const d = performance.now() - g._zpT;
    if (d >= 0 && d < 160) return Math.max(parlak || 0, 1 - d / 160);
  }
  return parlak;
}

// ---- Kıvılcım sprite'ları (bir kez çizilir; karede yalnız drawImage) ----
function zeSprite() {
  if (ZE.sprite) return ZE.sprite;
  const mk = (b, f) => { const c = document.createElement("canvas"); c.width = c.height = b; f(c.getContext("2d"), b); return c; };
  const kivilcim = [5, 6, 7, 8].map((adet, vi) => mk(96, (x, b) => { // 5-8 sarı-beyaz kıvılcım çizgisi (sprite içinde sabit düzen)
    x.translate(b / 2, b / 2);
    x.lineCap = "round";
    let tohum = 0x1234567 + vi * 7919;
    const r = () => { tohum = (tohum * 1664525 + 1013904223) >>> 0; return tohum / 4294967296; };
    for (let i = 0; i < adet; i++) {
      const a = ((i + (r() - 0.5) * 0.7) / adet) * Math.PI * 2;
      const ic = 8 + r() * 6, dis = 30 + r() * 16;
      x.strokeStyle = "#fbbf24"; x.lineWidth = 4;
      x.beginPath(); x.moveTo(Math.cos(a) * ic, Math.sin(a) * ic); x.lineTo(Math.cos(a) * dis, Math.sin(a) * dis); x.stroke();
      x.strokeStyle = "#fffbe6"; x.lineWidth = 1.8;
      x.beginPath(); x.moveTo(Math.cos(a) * (ic + 2), Math.sin(a) * (ic + 2)); x.lineTo(Math.cos(a) * (dis - 3), Math.sin(a) * (dis - 3)); x.stroke();
    }
  }));
  const parlama = mk(64, (x, b) => {
    const gr = x.createRadialGradient(b / 2, b / 2, 0, b / 2, b / 2, b / 2);
    gr.addColorStop(0, "rgba(255,252,235,0.95)"); gr.addColorStop(0.35, "rgba(253,224,71,0.45)"); gr.addColorStop(1, "rgba(253,224,71,0)");
    x.fillStyle = gr; x.fillRect(0, 0, b, b);
  });
  const halka = mk(64, (x, b) => {
    x.strokeStyle = "rgba(255,244,200,0.95)"; x.lineWidth = 3;
    x.beginPath(); x.arc(b / 2, b / 2, b / 2 - 4, 0, Math.PI * 2); x.stroke();
  });
  ZE.sprite = { kivilcim, parlama, halka };
  return ZE.sprite;
}

// ---- Kıvılcım patlaması (vuruş noktasında) ----
function zirhKivilcim(x, y, buyuk) {
  if (!zeEkranda(x, y, 60)) return false;
  const az = zeAz(), kal = zeKalabalik();
  const sinir = kal ? ZE_YOGUN.kiv : ZE_KIV_MAX;
  while (ZE.kiv.length >= sinir) ZE.kiv.shift();
  ZE.kiv.push({ x, y, bas: performance.now(), buyuk: !!buyuk, az, kal, v: (zeRast() * 4) | 0, don: (zeRast() - 0.5) * 1.2 });
  return true;
}

// BOM2: hayalet patlamanın yarıçapındaysa merkezden dışa açı ve güç katsayısı { a, k }, değilse null. aePatlamaYonu son 700 ms'nin
// patlamalarına bakar (hasarla düşen parça); ölümde kurucunun hayaletItmeUygula'da yazdığı _savurA yedektir.
function zePatlamaAcisi(g) {
  let a, tur = "bomba";
  const y = typeof aePatlamaYonu === "function" ? aePatlamaYonu(g.x, g.y) : null;
  if (y) { a = y.aci; tur = y.tur; }
  else if (g.hp <= 0 && g._savurA !== undefined) { a = g._savurA; tur = g._savurTur || "bomba"; }
  if (a === undefined) return null;
  return { a, k: tur === "balon" ? 1.2 : tur === "roket" ? 0.85 : 1 };
}

// ---- Uçan parça ----
function zirhParcaFirlat(g, anahtar, buyukKivilcim) {
  const yer = ZIRH_YER[anahtar];
  const im = typeof gorsel === "function" ? gorsel(anahtar) : null;
  if (!yer || !im) return false;
  const kutu = HAYALET_KUTU.normal, s = (g.size || 40) / 40;
  const w = kutu[2] * s, h = kutu[3] * s;
  const pw = yer[2] * w, ph = pw * (im.naturalHeight || im.height) / (im.naturalWidth || im.width);
  const x0 = g.x + (kutu[0] + yer[0] * kutu[2]) * s, y0 = g.y + (kutu[1] + yer[1] * kutu[3]) * s;
  if (buyukKivilcim) zirhKivilcim(x0, y0, true);
  if (zeAz() || !zeEkranda(x0, y0, 80)) return false; // az hareketli kipte parça uçmaz; yalnız kıvılcım parlaması
  const sinir = zeKalabalik() ? ZE_YOGUN.parca : ZE_PARCA_MAX;
  while (ZE.parca.length >= sinir) ZE.parca.shift();
  const yon = anahtar === "zirh-omuz-sol" ? -1 : anahtar === "zirh-omuz-sag" ? 1 : (zeRast() < 0.5 ? -1 : 1);
  const yer0 = y0 + 26 * s + zeRast() * 8; // parçanın düşeceği zemin çizgisi (hayaletin ayağı hizası)
  const p = {
    im, pw, ph, x: x0, yz: yer0, z: Math.max(0, yer0 - y0), vx: yon * (70 + zeRast() * 70), vy: 0, vz: 170 + zeRast() * 110,
    rot: 0, vrot: yon * (6 + zeRast() * 8), bas: performance.now(), sek: 0,
  };
  // BOM2: patlamayla dökülen / dağılan parça merkezden dışa, daha güçlü ve yüksek fırlar (yeni ağ alanı yok: istemci de son patlama kaydından alır)
  const pa = zePatlamaAcisi(g);
  if (pa) {
    const hiz = (280 + zeRast() * 160) * pa.k;
    p.vx = Math.cos(pa.a) * hiz; p.vy = Math.sin(pa.a) * hiz * 0.7; p.vz = 330 + zeRast() * 170;
    p.vrot = (Math.cos(pa.a) >= 0 ? 1 : -1) * (9 + zeRast() * 9); p.pat = true;
  }
  ZE.parca.push(p);
  return true;
}

// Her karede hp'den görünen parça sayısını izler: azaldıysa düşen parçalar kopar (bir kez), zirhDus bir kez çalar.
function zirhIzle() {
  if (typeof game !== "object" || !game || !Array.isArray(game.ghosts)) return 0;
  let dusen = 0;
  for (const g of game.ghosts) {
    if (!zirhKademesi(g)) continue;
    const v = zirhGorunenSayi(g);
    if (g._zg === undefined) { g._zg = v; continue; } // ilk görülüş: kayıtsız (anlık görüntüden gelen hasarlı hayalet)
    if (v < g._zg) {
      const tum = zirhTumParcalar(g);
      for (let i = v; i < g._zg && i < tum.length; i++) { zirhParcaFirlat(g, tum[i], true); dusen++; }
      if (typeof audio === "object" && audio && typeof audio.zirhDus === "function" && zeEkranda(g.x, g.y, 40)) audio.zirhDus();
    }
    g._zg = v;
  }
  return dusen;
}

// Ölüm: kalan parçalar dağılarak düşer (killGhost ve hayaletGitti çağırır); bir hayalet için bir kez
function zirhOlum(g, iz) {
  if (!g || g._zOlu) return 0;
  const tum = zirhTumParcalar(g);
  if (!tum.length) return 0;
  g._zOlu = true;
  const kalan = g._zg === undefined ? tum.length : Math.min(tum.length, g._zg);
  g._zg = 0;
  if (iz) iz.zirhDagildi = true;
  let n = 0;
  for (let i = 0; i < kalan; i++) { zirhParcaFirlat(g, tum[i], i === 0); n++; }
  if (kalan > 0 && typeof audio === "object" && audio && typeof audio.zirhDus === "function" && zeEkranda(g.x, g.y, 40)) audio.zirhDus();
  return n;
}

// Mermi zırhlı hayalete vurdu: kıvılcım + vurulan parça parlaması + yumuşak vuruş sesi (ZRH2: demir sesi kaldırıldı).
// oldu=true: öldürücü vuruş (yalnız kıvılcım; ses ölüm sesiyle gelir). Zırhlıysa true döner (çağıran audio.hit çalmaz).
function zirhVurus(g, x, y, oldu) {
  if (!g || !zirhKademesi(g)) return false;
  const tum = zirhTumParcalar(g);
  const v = oldu ? Math.max(1, g._zg === undefined ? tum.length : g._zg) : zirhGorunenSayi(g);
  if (!oldu && v <= 0) return false;
  ZE.sira++;
  const secilen = tum[(ZE.sira * 7 + (g._idx | 0)) % Math.max(1, Math.min(v, tum.length))];
  g._zp = secilen; g._zpT = performance.now();
  zirhKivilcim(Number.isFinite(x) ? x : g.x, Number.isFinite(y) ? y : g.y, false);
  if (!oldu) {
    // ZRH2 (9 Aralık 2026, kullanıcı: "tiz demir vuruş seslerini çıkaralım çok baskınlar"): zırh vuruşu artık öbür hayaletler gibi
    // yumuşak "pok" (audio.hit) çalar; metalik audio.zirh (enerjinin %87'si 2 kHz üstü) çalınmaz. Kıvılcım görüntüsü kalır.
    if (typeof audio === "object" && audio && typeof audio.hit === "function") audio.hit();
  }
  return true;
}

// ---- Çizim (dünya koordinatı; hayaletlerden sonra) ----
function zirhEfektCiz(ctx, simdi) {
  zirhIzle();
  const now = simdi == null ? performance.now() : simdi;
  if (!ZE.kiv.length && !ZE.parca.length) return;
  const sp = zeSprite();
  // uçan parçalar
  for (let i = ZE.parca.length - 1; i >= 0; i--) {
    const p = ZE.parca[i];
    const t = now - p.bas;
    if (t >= ZE_PARCA_SURE) { ZE.parca.splice(i, 1); continue; }
    const dt = Math.min(0.05, Math.max(0, (p.son != null ? now - p.son : 0) / 1000));
    p.son = now;
    p.x += p.vx * dt; if (p.vy) p.yz += p.vy * dt; p.vz -= ZE_G * dt; p.z += p.vz * dt; p.rot += p.vrot * dt;
    if (p.z <= 0) { // yere değdi: sek (üç sekmeden sonra durur)
      p.z = 0;
      if (p.sek < 3 && p.vz < -40) { p.vz = -p.vz * 0.42; p.vx *= 0.7; if (p.vy) p.vy *= 0.7; p.vrot *= 0.6; p.sek++; } else { p.vz = 0; p.vx *= 0.8; p.vrot *= 0.5; }
    }
    const k = t / ZE_PARCA_SURE;
    ctx.save();
    ctx.globalAlpha *= k > 0.6 ? Math.max(0, (1 - k) / 0.4) : 1;
    ctx.translate(p.x, p.yz - p.z);
    ctx.rotate(p.rot);
    ctx.drawImage(p.im, -p.pw / 2, -p.ph / 2, p.pw, p.ph);
    if (t < 140) { // kopma anında kısa beyaz parlama
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha *= (1 - t / 140) * 0.7;
      ctx.drawImage(p.im, -p.pw / 2, -p.ph / 2, p.pw, p.ph);
    }
    ctx.restore();
  }
  // kıvılcımlar
  for (let i = ZE.kiv.length - 1; i >= 0; i--) {
    const e = ZE.kiv[i];
    const k = (now - e.bas) / ZE_KIV_SURE;
    if (k >= 1) { ZE.kiv.splice(i, 1); continue; }
    if (k < 0) continue;
    const buy = e.buyuk ? 1.4 : 1;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const fade = 1 - k;
    if (e.az) { // hareketi azalt: tek küçük parlama
      const r = 11 * buy;
      ctx.globalAlpha = fade * 0.8;
      ctx.drawImage(sp.parlama, e.x - r, e.y - r, r * 2, r * 2);
    } else {
      const r = (10 + 16 * k) * buy;
      ctx.globalAlpha = Math.min(1, fade * 1.2) * 0.85;
      ctx.drawImage(sp.parlama, e.x - r, e.y - r, r * 2, r * 2);
      const boy = (0.35 + 0.8 * Math.sqrt(k)) * buy * (e.kal ? 0.8 : 1);
      ctx.translate(e.x, e.y); ctx.rotate(e.don);
      ctx.globalAlpha = fade * fade * 1.1 > 1 ? 1 : fade * fade * 1.1;
      ctx.drawImage(sp.kivilcim[e.v], -48 * boy, -48 * boy, 96 * boy, 96 * boy);
      if (!e.kal) { // küçük parlama halkası (kalabalıkta çizilmez)
        const hr = (6 + 22 * k) * buy;
        ctx.rotate(-e.don);
        ctx.globalAlpha = fade * 0.7;
        ctx.drawImage(sp.halka, -hr, -hr, hr * 2, hr * 2);
      }
    }
    ctx.restore();
  }
}
