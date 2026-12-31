// B3D1 (10 Aralık 2026): kullanıcı: 'Büyük Bosları da 3d ye çevirelim tamamını atışları da 3d olsun'
// Boss'lar 3B modelden fırınlanmış 8 yönlü sprite sayfasıyla çizilir (www/boss-3d-veri.js + gorsel/boss3d-<kod>.webp).
// Sayfa yoksa bugünkü 2B çizim aynen kalır (hayaletResmiCiz false döner).

// B3D1: önbellek (sınama okuyabilsin)
const B3D = { resim: {}, beyaz: {}, buz: {}, hata: {}, istek: {} }; // istek: resim istendi (yüklenirken her karede yeniden açılmasın)

// B3D1: URL'de boss3d=0 varsa kapalı (bir kez hesapla)
let _b3dKapali = null;
function boss3dKapali() {
  if (_b3dKapali === null) {
    try {
      const u = new URLSearchParams(location.search);
      _b3dKapali = u.get("boss3d") === "0";
    } catch (e) { _b3dKapali = false; }
  }
  return _b3dKapali;
}

// B3D1: sayfa resmini önyükle (kod başına bir kez; hata olursa bir daha deneme)
function boss3dOnyukle(kod) {
  if (boss3dKapali()) return;
  if (typeof BOSS3D !== "object" || !BOSS3D || !BOSS3D[kod]) return;
  if (B3D.resim[kod] || B3D.hata[kod] || B3D.istek[kod]) return;
  B3D.istek[kod] = true;
  const im = new Image();
  im.decoding = "async";
  im.onload = () => {
    if (typeof im.decode === "function") {
      im.decode().then(() => { B3D.resim[kod] = im; }).catch(() => { B3D.resim[kod] = im; });
    } else {
      B3D.resim[kod] = im;
    }
  };
  im.onerror = () => { B3D.hata[kod] = true; };
  im.src = `gorsel/boss3d-${kod}.webp`;
}

// B3D1: hazır mı? Değilse önyüklemeyi tetikler ve false döner
function boss3dHazirMi(kod) {
  if (boss3dKapali()) return false;
  if (typeof BOSS3D !== "object" || !BOSS3D || !BOSS3D[kod]) return false;
  const im = B3D.resim[kod];
  if (im && im.complete && im.naturalWidth > 0) return true;
  boss3dOnyukle(kod);
  return false;
}

// B3D1: önyükleme döngüsü (kapalıysa hiç kurma)
if (!boss3dKapali()) {
  setInterval(() => {
    if (typeof game !== "object" || !game || !game.running) return;
    let kod = "klasik";
    if (game.dunyaTuru && typeof turUlkesi === "function") {
      const u = turUlkesi();
      if (u && u.kod) kod = u.kod;
    }
    boss3dOnyukle(kod);
  }, 1500);
}

// B3D1: renk kopyası (beyaz vuruş parlaması / buz donmuş); bir kez kurulup önbellekte
function boss3dKopya(kod, renk, tur) {
  const onb = tur === "beyaz" ? B3D.beyaz : B3D.buz;
  if (onb[kod]) return onb[kod];
  const im = B3D.resim[kod];
  if (!im) return null;
  const w = im.naturalWidth || im.width, h = im.naturalHeight || im.height;
  if (!w || !h) return null;
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const x = c.getContext("2d");
  x.drawImage(im, 0, 0);
  x.globalCompositeOperation = "source-atop";
  x.fillStyle = renk;
  x.fillRect(0, 0, w, h);
  onb[kod] = c;
  return c;
}

// B3D1: yön seçimi (8 yön; 0 = aşağı, 2 = sağ, 4 = yukarı, 6 = sol). Rastgelelik yok.
function boss3dYon(g) {
  let hedef = null;
  if (typeof game === "object" && game && game.player && !game.player.dead
    && typeof game.player.x === "number" && typeof game.player.y === "number") {
    hedef = game.player;
  }
  let dx, dy;
  if (hedef) {
    dx = hedef.x - g.x;
    dy = hedef.y - g.y;
  } else if (typeof g.__b3dvx === "number" || typeof g.__b3dvy === "number") {
    dx = g.__b3dvx || 0;
    dy = g.__b3dvy || 0;
  } else {
    dx = 0; dy = 1;
  }
  // bir sonraki çağrı için hareket yönünü sakla
  if (typeof g.x === "number" && typeof g.y === "number") {
    if (typeof g.__b3dpx === "number" && typeof g.__b3dpy === "number") {
      g.__b3dvx = g.x - g.__b3dpx;
      g.__b3dvy = g.y - g.__b3dpy;
    }
    g.__b3dpx = g.x;
    g.__b3dpy = g.y;
  }
  const aci = Math.atan2(dx, dy); // 0 = aşağı, π/2 = sağ
  const ham = ((Math.round(aci / (Math.PI / 4)) % 8) + 8) % 8;
  const onceki = g.__b3dYon;
  if (typeof onceki !== "number") {
    g.__b3dYon = ham;
    return ham;
  }
  if (ham === onceki) return onceki;
  // titremesin: önceki yön merkezinden sapma 30.5°'den büyükse değiştir
  const merkez = onceki * (Math.PI / 4);
  let fark = Math.abs(aci - merkez);
  while (fark > Math.PI) fark = Math.abs(fark - Math.PI * 2);
  if (fark > (22.5 + 8) * Math.PI / 180) {
    g.__b3dYon = ham;
    return ham;
  }
  return onceki;
}

// B3Y1: ad → satır indeksi (5 satırlı yeni / 3 satırlı eski veri uyumlu)
function boss3dSatirIdx(veri, ad) {
  if (!veri || !veri.satir) return 0;
  const i = veri.satir.indexOf(ad);
  if (i >= 0) return i;
  // B3Y1: yedek eşleme (eski 3 satırlı veri: normal/ofke/aci)
  let yedek = null;
  if (ad === "bekle" || ad === "kovala" || ad === "kirp") yedek = "normal";
  else if (ad === "aci") yedek = "aci";
  else if (ad === "ofke") yedek = "ofke";
  if (yedek) {
    const j = veri.satir.indexOf(yedek);
    if (j >= 0) return j;
  }
  return 0;
}

// B3Y1: satır seçimi — { a, onceki, k } döndürür (2B geçiş mantığıyla uyumlu)
function boss3dSatir(g, an, veri) {
  if (!an || !an.byuz) {
    return { a: boss3dSatirIdx(veri, "bekle"), onceki: null, k: 1 };
  }
  const byuz = an.byuz;
  const a = boss3dSatirIdx(veri, byuz.kare);
  if (byuz.onceki) {
    const oi = boss3dSatirIdx(veri, byuz.onceki);
    if (oi !== a && byuz.k < 1) {
      const k = (typeof byuz.k === "number") ? Math.max(0, byuz.k) : 1;
      return { a, onceki: oi, k };
    }
  }
  return { a, onceki: null, k: 1 };
}

// B3D1: 3B boss sayfasından çiz. Hazır değilse false (çağıran 2B çizer).
function boss3dCiz(ctx, g, s, donmus, an, ulkeKod) {
  const kod = ulkeKod || "klasik";
  if (!boss3dHazirMi(kod)) return false;
  const veri = BOSS3D[kod];
  const im = B3D.resim[kod];
  if (!veri || !im) return false;

  // aynalamayı geri al (bossYuzUygula dikey eksende aynalar; 3B sayfada yön sütunla verilir)
  if (an && an.byuz && an.byuz.fx === -1) ctx.scale(-1, 1);

  const hucre = veri.hucre;
  const yon = boss3dYon(g);
  // BTR1: kükreme — sarj > 0 ise "ofke" satırı + ölçek/titreme dönüşümü
  // B3Y1: kükreme dalı aynen; geçiş yok, sonSatir { a: ofkeIdx, onceki: null, k: 1 }
  let satir, oncekiSatir = null, gecisK = 1;
  if (an && an.sarj > 0) {
    satir = boss3dSatirIdx(veri, "ofke");
    B3D.sonSatir = { a: satir, onceki: null, k: 1 };
    const kk = Math.min(1, an.sarj);
    const azH = (typeof animAzHareket === "function" && animAzHareket());
    const tit = azH ? 0 : Math.sin(performance.now() * 0.09) * 1.6 * s * kk;
    ctx.save();
    ctx.translate(tit, 23 * s);
    ctx.scale(1 + 0.10 * kk, 1 + 0.10 * kk);
    ctx.translate(0, -23 * s);
  } else {
    const sec = boss3dSatir(g, an, veri);
    satir = sec.a;
    oncekiSatir = sec.onceki;
    gecisK = sec.k;
    B3D.sonSatir = { a: satir, onceki: oncekiSatir, k: gecisK };
  }
  const sx = yon * hucre;
  const sy = satir * hucre;

  const H = (ulkeKod ? 70 : 64) * s * 1.0;
  const k = H / veri.boy;
  const capaX = typeof veri.capaX === "number" ? veri.capaX : hucre / 2;
  const capaY = typeof veri.capaY === "number" ? veri.capaY : hucre;
  const x = -capaX * k;
  const y = 23 * s - capaY * k;
  const w = hucre * k;
  const h = hucre * k;

  // B3Y1: geçiş — önceki satır tam opak altta, yeni satır k ile üstte
  if (oncekiSatir !== null) {
    ctx.drawImage(im, sx, oncekiSatir * hucre, hucre, hucre, x, y, w, h);
    ctx.save();
    ctx.globalAlpha *= gecisK;
    ctx.drawImage(im, sx, sy, hucre, hucre, x, y, w, h);
    ctx.restore();
  } else {
    ctx.drawImage(im, sx, sy, hucre, hucre, x, y, w, h);
  }

  // donmuş: buz kopyası üstüne
  if (donmus) {
    const buz = boss3dKopya(kod, "#bae6fd", "buz");
    if (buz) {
      ctx.save();
      ctx.globalAlpha *= 0.55;
      ctx.drawImage(buz, sx, sy, hucre, hucre, x, y, w, h);
      ctx.restore();
    }
  }

  // vuruş parlaması: beyaz kopya
  if (an && an.beyaz > 0) {
    const beyaz = boss3dKopya(kod, "#ffffff", "beyaz");
    if (beyaz) {
      ctx.save();
      ctx.globalAlpha *= an.beyaz * 0.75;
      ctx.drawImage(beyaz, sx, sy, hucre, hucre, x, y, w, h);
      ctx.restore();
    }
  }

  if (typeof hayaletSarjCiz === "function") hayaletSarjCiz(ctx, s, an ? an.sarj : 0, true);
  if (an && an.sarj > 0) ctx.restore();
  B3D.sonYon = yon;
  return true;
}

// BSM1 (10 Aralık 2026): boss atışları 3B sayfayla (küre + meteor taşı)
const BOSS3D_ATIS = { hucre: 128, kare: 16, satir: ["kure", "kaya"] };

// BSM1: atış sayfasını önyükle (B3D önbelleğini "__atis" anahtarıyla kullan)
function boss3dAtisHazir() {
  if (boss3dKapali()) return false;
  const im = B3D.resim["__atis"];
  if (im && im.complete && im.naturalWidth > 0) return true;
  if (B3D.hata["__atis"] || B3D.istek["__atis"]) return false;
  B3D.istek["__atis"] = true;
  const g = new Image();
  g.decoding = "async";
  g.onload = () => {
    if (typeof g.decode === "function") {
      g.decode().then(() => { B3D.resim["__atis"] = g; }).catch(() => { B3D.resim["__atis"] = g; });
    } else {
      B3D.resim["__atis"] = g;
    }
  };
  g.onerror = () => { B3D.hata["__atis"] = true; };
  g.src = "gorsel/boss3d-atis.webp";
  return false;
}

// BSM1: atış sayfasından tek kare çiz (çağıran translate etmiş olur)
function boss3dAtisKare(ctx, satir, kare, boy) {
  if (!boss3dAtisHazir()) return false;
  const im = B3D.resim["__atis"];
  if (!im) return false;
  const h = BOSS3D_ATIS.hucre;
  const c = ((kare % BOSS3D_ATIS.kare) + BOSS3D_ATIS.kare) % BOSS3D_ATIS.kare;
  const sx = c * h, sy = satir * h;
  ctx.drawImage(im, sx, sy, h, h, -boy / 2, -boy / 2, boy, boy);
  return true;
}

// BSM1: boss atış küresi (drawEnemyProjectile'dan p.isBoss için)
function boss3dAtisCiz(ctx, p, boy) {
  if (!boss3dAtisHazir()) return false;
  // yumuşak kırmızı ışıma
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  const gr = ctx.createRadialGradient(0, 0, 0, 0, 0, boy * 0.62);
  gr.addColorStop(0, "rgba(255,80,40,0.55)");
  gr.addColorStop(1, "rgba(255,80,40,0)");
  ctx.fillStyle = gr;
  ctx.beginPath(); ctx.arc(0, 0, boy * 0.62, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // küre satırı; kendi ekseninde döner (uçuş yönüne döndürme yok)
  let kare = Math.floor(((performance.now() / 1000) * 14 + (p.id || 0) * 3.7) % 16);
  if (kare < 0) kare += 16;
  return boss3dAtisKare(ctx, 0, kare, boy);
}

// BSM1: düşen 3B meteor taşı (BS_METEOR öğesi)
function boss3dMeteorCiz(ctx, s, az) {
  const DUS = 0.45;
  const u = 1 - (s.d - s.t) / DUS;
  if (!(u >= 0 && u <= 1)) return false;
  if (!boss3dAtisHazir()) return false;
  const u2 = u * u;
  const bx = s.x + 70, by = s.y - 300;
  const hx = s.x, hy = s.y - 6;
  const x = bx + (hx - bx) * u2;
  const y = by + (hy - by) * u2;
  const boy = s.b * (0.9 + 0.5 * u);
  // yerde gölge
  ctx.save();
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.beginPath();
  ctx.ellipse(s.x, s.y, s.b * 0.5 * u, s.b * 0.18 * u, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // arkasında ateş izi
  if (!az) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (let i = 1; i <= 3; i++) {
      const f = i / 4;
      const ix = x + (bx - x) * f;
      const iy = y + (by - y) * f;
      const ir = boy * (0.35 - 0.08 * i);
      ctx.fillStyle = `rgba(255,140,40,${0.35 - 0.09 * i})`;
      ctx.beginPath(); ctx.arc(ix, iy, Math.max(1, ir), 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
  // taş
  ctx.save();
  ctx.translate(x, y);
  let kare = az ? 0 : Math.floor((s.t * 20 + (s.id || 0) * 5) % 16);
  if (kare < 0) kare += 16;
  const ok = boss3dAtisKare(ctx, 1, kare, boy);
  ctx.restore();
  return ok;
}

// BTR1 (10 Aralık 2026): 3B boss yenilgisi (olumAnimCiz başında çağrılır)
function boss3dYenilgiCiz(ctx, e, k) {
  let kod = "klasik";
  if (typeof game === "object" && game && game.dunyaTuru && typeof turUlkesi === "function") {
    const u = turUlkesi();
    if (u && u.kod) kod = u.kod;
  }
  if (!boss3dHazirMi(kod)) return false;
  const veri = BOSS3D[kod];
  const im = B3D.resim[kod];
  if (!veri || !im) return false;
  const s = (e.size || 40) / 40;
  const hucre = veri.hucre;
  const satirIdx = veri.satir ? veri.satir.indexOf("aci") : -1;
  const sy = (satirIdx >= 0 ? satirIdx : 0) * hucre;
  const yon = (typeof e.__b3dYon === "number" ? e.__b3dYon : (typeof B3D.sonYon === "number" ? B3D.sonYon : 0));
  const yonIdx = ((yon + Math.floor(k * 12)) % 8 + 8) % 8;
  const sx = yonIdx * hucre;
  const H = (kod !== "klasik" ? 70 : 64) * s;
  const k2 = H / veri.boy;
  const capaX = typeof veri.capaX === "number" ? veri.capaX : hucre / 2;
  const capaY = typeof veri.capaY === "number" ? veri.capaY : hucre;
  const x = -capaX * k2;
  const y = 23 * s - capaY * k2;
  const w = hucre * k2;
  const h = hucre * k2;
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.translate(0, -18 * s * k);
  ctx.translate(0, 23 * s);
  ctx.scale(1 - 0.55 * k * k, 1 - 0.55 * k * k);
  ctx.translate(0, -23 * s);
  if (k > 0.6) ctx.globalAlpha *= (1 - k) / 0.4;
  ctx.drawImage(im, sx, sy, hucre, hucre, x, y, w, h);
  if (k < 0.15) {
    const beyaz = boss3dKopya(kod, "#ffffff", "beyaz");
    if (beyaz) {
      ctx.save();
      ctx.globalAlpha *= (1 - k / 0.15) * 0.8;
      ctx.drawImage(beyaz, sx, sy, hucre, hucre, x, y, w, h);
      ctx.restore();
    }
  }
  ctx.restore();
  return true;
}
