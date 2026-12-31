// Hayalet Avcıları CAM1: donmuş hayaletlerin cam gibi kırılarak ölmesi (yalnız GÖRÜNTÜ; ses çalmaz, oyun/ağ durumuna yazmaz).
// Kullanıcı: "Dondurulmuş hayaletler cam gibi kırılarak ölsün. Camın kırılma sesi gelsin. Yerlere kırılıp etrafa saçılma efektini kod ve yine resimlerle karışık bir şekilde yapalım."
// Tasarım (Fable): donuk tanımı (g.frozenUntil || 0) > now - pay; pay = 0 (tek kişi/kurucu), 250 ms (çevrimiçi istemci ve sunucu hayaleti).
// Katmanlar: 0) çatlama 0-80 ms (drawGhost + cam-kir-1), 1) kırılma kare dizisi cam-kir-1..4 (4 × 60 ms), 2) savrulan kırıklar cam-parca-1..6,
// 3) buz pırıltısı cam-pirilti (3 adet), 4) kıvılcım tozu (6 küçük kare), 5) yerde kırık öbeği cam-yer (zemin katmanı).
// Sarsıntı/parlama YOK. Az hareket: uçuş/dönme/kıvılcım yok; tek durağan kırık kare 300 ms'de solar, yer öbeği 1,5 sn kalır.
// Rastgelelik: modülün kendi tohumlu sayacı camRast() → aeRast(++_camTohum + 0.61). Math.random ve Date.now KULLANILMAZ.
// Çizimde yalnız drawImage, fillRect, save/restore/translate/rotate/scale/globalAlpha. Havuzlu; karede yeni nesne/dizgi kurulmaz.
const CAM_PARCA_MAX = 72;       // eşzamanlı savrulan kırık parça üst sınırı
const CAM_KAYIT_MAX = 10;       // eşzamanlı kırılma kaydı üst sınırı
const CAM_YER_MAX = 14;         // eşzamanlı yer öbeği üst sınırı
const CAM_TAM_ENCOK = 4;        // 250 ms pencerede "tam" kırılma sayısı
const CAM_PENCERE_MS = 250;     // tam bütçe penceresi
const CAM_CATLAK_MS = 80;       // çatlama anı süresi
const CAM_KARE_MS = 60;         // kırılma kare dizisi kare süresi
const CAM_YER_MS = 2600;        // yer öbeği ömrü
const CAM_G = 1500;             // px/sn² (sahte yükseklik için yerçekimi)
const CAM_KARE_OLCEK = 1.75;    // kare dizisi resminin buz kaplamasına (48s) oranı: CM01 kare 1'de blok resmin ≈ %57'si
const CAM_AZ_MS = 300;          // az hareket kipinde durağan kırık karenin solma süresi
const CAM = { parca: [], kayit: [], yer: [], havuz: [] }; // havuz: geri dönüşen parça nesneleri

let _camTohum = 0;
function camRast() { return typeof aeRast === "function" ? aeRast(++_camTohum + 0.61) : 0.5; } // CAM1

function camAz() { return typeof aeAzHareket === "function" && aeAzHareket(); } // CAM1

// Donuk mu: ölüm anında (g.frozenUntil || 0) > now - pay. g null/undefined güvenli.
function camDonukMu(g, now, pay = 0) { // CAM1
  if (!g) return false;
  const until = g.frozenUntil || 0;
  return until > now - pay;
}

function camResim(k) { return typeof gorsel === "function" ? gorsel(k) : null; } // CAM1
function camParAl() { const p = CAM.havuz.length ? CAM.havuz.pop() : {}; p.pir = 0; p.kiv = 0; p.renk = null; return p; } // CAM1: geri dönen nesnenin eski işaretleri silinir
function camParVer(p) { if (CAM.havuz.length < 96) CAM.havuz.push(p); } // CAM1

// Kırılma kaydı: kare dizisi + (bütçeye göre) parça/pırıltı/kıvılcım + yer öbeği ekler.
function camKir(x, y, boyut, yon, ton, boss, now) { // CAM1
  const s = (boyut || 40) / 40;
  const az = camAz();
  // kayıt havuzu
  let kayit;
  if (CAM.kayit.length >= CAM_KAYIT_MAX) kayit = CAM.kayit.shift();
  else kayit = {};
  kayit.x = x; kayit.y = y; kayit.s = s; kayit.bas = now; kayit.boss = !!boss; kayit.az = az;
  kayit.yonX = yon ? yon[0] : 0; kayit.yonY = yon ? yon[1] : 0;
  kayit.ton = ton || null;
  // bütçe: son CAM_PENCERE_MS içindeki kırılma sayısı
  let sonPencere = 0;
  for (let i = 0; i < CAM.kayit.length; i++) {
    const k = CAM.kayit[i];
    if (k && now - k.bas < CAM_PENCERE_MS) sonPencere++;
  }
  const tam = !az && sonPencere < CAM_TAM_ENCOK;
  kayit.tam = tam;
  CAM.kayit.push(kayit);

  // yer öbeği (zemin katmanı)
  let yer;
  if (CAM.yer.length >= CAM_YER_MAX) yer = CAM.yer.shift();
  else yer = {};
  yer.x = x; yer.y = y; yer.s = s; yer.bas = now; yer.omur = az ? 1500 : CAM_YER_MS;
  CAM.yer.push(yer);

  if (az) return; // az hareket: uçuş/dönme/kıvılcım yok (durağan kareyi camCiz çizer)

  // savrulan kırıklar (hafif kırılmada 3 parça, pırıltı ve kıvılcım yok)
  const parcaSay = !tam ? 3 : boss ? 12 : 8;
  const ilkIdx = (camRast() * 6) | 0;
  for (let i = 0; i < parcaSay; i++) {
    if (CAM.parca.length >= CAM_PARCA_MAX) { const eski = CAM.parca.shift(); if (eski) camParVer(eski); }
    const p = camParAl();
    const idx = ((ilkIdx + i) % 6) + 1;
    const im = camResim("cam-parca-" + idx);
    p.im = im || null; p.idx = idx;
    p.bas = now; p.son = now;
    p.omur = 1100 + 400 * camRast();
    p.sz = (7 + 8 * camRast()) * s;
    p.rot = camRast() * 6.283;
    p.don = (camRast() < 0.5 ? -1 : 1) * (4 + 8 * camRast());
    p.sek = 0; p.sekMax = 1;
    // yön eğilimi: yon + rastgele sapma, +140 px/sn
    const a = camRast() * 6.283;
    const egX = (yon ? yon[0] : 0) * 140 + Math.cos(a) * 90;
    const egY = (yon ? yon[1] : 0) * 140 + Math.sin(a) * 90;
    p.x = x; p.y = y; p.z = 4 * s;
    p.vx = egX; p.vy = egY;
    p.vz = 260 + 220 * camRast();
    CAM.parca.push(p);
  }
  if (!tam) return; // CAM1: hafif kırılma
  // buz pırıltısı
  const pirSay = boss ? 4 : 3;
  for (let i = 0; i < pirSay; i++) {
    if (CAM.parca.length >= CAM_PARCA_MAX) { const eski = CAM.parca.shift(); if (eski) camParVer(eski); }
    const p = camParAl();
    p.im = camResim("cam-pirilti"); p.idx = 0;
    p.bas = now; p.son = now; p.omur = 350;
    p.sz = (10 + 8 * camRast()) * s;
    p.rot = camRast() * 6.283; p.don = (camRast() < 0.5 ? -1 : 1) * 6;
    p.sek = 0; p.sekMax = 0;
    const a = camRast() * 6.283, d = 14 * s;
    p.x = x + Math.cos(a) * d; p.y = y + Math.sin(a) * d; p.z = 0;
    p.vx = 0; p.vy = 0; p.vz = 0;
    p.pir = 1; // pırıltı işareti
    CAM.parca.push(p);
  }
  // kıvılcım tozu (yalnız fillRect)
  for (let i = 0; i < 6; i++) {
    if (CAM.parca.length >= CAM_PARCA_MAX) { const eski = CAM.parca.shift(); if (eski) camParVer(eski); }
    const p = camParAl();
    p.im = null; p.idx = 0;
    p.bas = now; p.son = now; p.omur = 350;
    p.sz = (2 + 2 * camRast()) * s;
    p.rot = camRast() * 6.283; p.don = (camRast() < 0.5 ? -1 : 1) * 8;
    p.sek = 0; p.sekMax = 0;
    const a = camRast() * 6.283, d = 10 * s;
    p.x = x + Math.cos(a) * d; p.y = y + Math.sin(a) * d; p.z = 0;
    p.vx = Math.cos(a) * 60; p.vy = Math.sin(a) * 60; p.vz = 0;
    p.kiv = 1; // kıvılcım işareti
    p.renk = (i % 3 === 0 && ton && ton.hex) ? ton.hex : (i % 2 === 0 ? "#ffffff" : "#bfe8ff");
    CAM.parca.push(p);
  }
}

// game.effects'teki cam izi için: ilk CAM_CATLAK_MS boyunca drawGhost tam alfa, sonra hiçbir şey (kırılmayı camCiz çizer).
function camIzCiz(ctx, e, now) { // CAM1
  if (!e) return;
  const t = now - (e.camBas || 0);
  if (t < 0 || t >= CAM_CATLAK_MS) return;
  if (typeof drawGhost === "function") {
    ctx.save();
    drawGhost(ctx, e);
    ctx.restore();
  }
  const s0 = (e.size || 40) / 40;
  // CAM1: ölmeden önceki buz kaplaması (son donma karesi) sürer; çatlak blok onun üstüne biner
  if (typeof animHazir === "function" && typeof animCiz === "function" && animHazir("donma")) {
    ctx.save(); ctx.translate(e.x, e.y);
    animCiz(ctx, "donma", animHazir("donma"), -24 * s0, -30 * s0, 48 * s0, 52 * s0);
    ctx.restore();
  }
  // üstünde çatlamış buz bloğu
  const im = camResim("cam-kir-1");
  if (im) {
    const s = (e.size || 40) / 40, b = 48 * CAM_KARE_OLCEK * s;
    ctx.drawImage(im, e.x - b / 2, e.y - 4 * s - b / 2, b, b);
  }
}

// Yer öbekleri (zemin katmanı; varlıkların altında). Ölenleri siler.
function camZeminCiz(ctx, now) { // CAM1
  const Y = CAM.yer;
  if (!Y.length) return;
  const im = camResim("cam-yer");
  ctx.save();
  for (let i = Y.length - 1; i >= 0; i--) {
    const y = Y[i], t = now - y.bas;
    if (t >= y.omur) { Y.splice(i, 1); continue; }
    if (t < 0) continue;
    const k = t / y.omur;
    const sonSol = y.omur - 900;
    ctx.globalAlpha = t > sonSol ? Math.max(0, (y.omur - t) / 900) : 1;
    const b = 40 * y.s; // CAM1: cam-yer oval (160 × 78): en 40s, boy orana göre
    if (im) { const h = b * im.height / im.width; ctx.drawImage(im, y.x - b / 2, y.y - h / 2, b, h); }
    else { ctx.fillStyle = "#bfe8ff"; ctx.fillRect(y.x - b / 2, y.y - b / 4, b, b / 2); }
  }
  ctx.restore();
}

// Fizik adımı + katman 1-4 çizimi; ölenleri havuza döndürür.
function camCiz(ctx, now) { // CAM1
  const L = CAM.parca, K = CAM.kayit;
  // 1) fizik adımı
  for (let i = L.length - 1; i >= 0; i--) {
    const p = L[i], t = now - p.bas;
    if (t >= p.omur) { camParVer(L.splice(i, 1)[0]); continue; }
    if (t < 0) continue;
    if (p.pir || p.kiv) {
      const dt = Math.min(0.05, Math.max(0, (now - p.son) / 1000));
      p.son = now;
      p.rot += p.don * dt;
      if (p.kiv) { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.9; p.vy *= 0.9; }
      continue;
    }
    const dt = Math.min(0.05, Math.max(0, (now - p.son) / 1000));
    p.son = now;
    p.x += p.vx * dt; p.y += p.vy * dt; p.vz -= CAM_G * dt; p.z += p.vz * dt; p.rot += p.don * dt;
    if (p.z <= 0) {
      p.z = 0;
      if (p.sek < p.sekMax && p.vz < -60) { p.vz = -p.vz * 0.45; p.vx *= 0.6; p.vy *= 0.6; p.don *= 0.6; p.sek++; }
      else { p.vz = 0; p.vx *= 0.82; p.vy *= 0.82; p.don *= 0.5; }
    }
  }
  // 2) kayıtları temizle (kare dizisi bittiyse)
  for (let i = K.length - 1; i >= 0; i--) {
    const k = K[i];
    if (!k) { K.splice(i, 1); continue; }
    const sure = k.az ? CAM_AZ_MS : CAM_CATLAK_MS + 4 * CAM_KARE_MS;
    if (now - k.bas >= sure) K.splice(i, 1);
  }
  // 3) kırılma kare dizisi (kayıtlar)
  ctx.save();
  for (let i = 0; i < K.length; i++) {
    const k = K[i], t = now - k.bas;
    if (t < 0) continue;
    const s = k.s;
    let kare, alfa = 1;
    if (k.az) { kare = 1; alfa = Math.max(0, 1 - t / CAM_AZ_MS); } // CAM1: az hareket: tek durağan kırık kare solar
    else {
      if (t < CAM_CATLAK_MS) continue; // çatlamayı camIzCiz çizer
      kare = Math.min(3, ((t - CAM_CATLAK_MS) / CAM_KARE_MS) | 0);
    }
    const im = camResim("cam-kir-" + (kare + 1));
    ctx.globalAlpha = alfa;
    if (im) {
      const b = 48 * CAM_KARE_OLCEK * s; // kare hücresi: ortadaki blok buz kaplamasını (48s × 52s, merkez y - 4s) örter
      ctx.drawImage(im, k.x - b / 2, k.y - 4 * s - b / 2, b, b);
    } else {
      // yedek: an-cozulme-1..3 (buz kaplamasının kutusuyla aynı)
      const yim = camResim("an-cozulme-" + (Math.min(2, kare) + 1));
      if (yim) ctx.drawImage(yim, k.x - 24 * s, k.y - 30 * s, 48 * s, 52 * s);
    }
  }
  // 4) parçalar (kırıklar, pırıltı, kıvılcım)
  for (let i = 0; i < L.length; i++) {
    const p = L[i], t = now - p.bas, k = t / p.omur;
    if (t < 0) continue;
    if (p.kiv) {
      ctx.globalAlpha = Math.max(0, 1 - k);
      ctx.fillStyle = p.renk || "#ffffff";
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillRect(-p.sz / 2, -p.sz / 2, p.sz, p.sz);
      ctx.restore();
      continue;
    }
    if (p.pir) {
      const sc = 0.4 + 1.2 * k;
      ctx.globalAlpha = Math.max(0, 1 - k) * 0.9;
      if (p.im) {
        const w = p.sz * sc, h = w;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.drawImage(p.im, -w / 2, -h / 2, w, h);
        ctx.restore();
      } else {
        ctx.fillStyle = "#e0f2fe";
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillRect(-p.sz * sc / 2, -p.sz * sc / 2, p.sz * sc, p.sz * sc);
        ctx.restore();
      }
      continue;
    }
    // savrulan kırık
    const sonSol = p.omur - 400;
    ctx.globalAlpha = t > sonSol ? Math.max(0, (p.omur - t) / 400) : 1;
    const w = p.sz, h = p.im ? w * p.im.height / p.im.width : w; // CAM1: kıymık resimleri kare değil, oran korunur
    if (p.im) {
      ctx.save();
      ctx.translate(p.x, p.y - p.z);
      ctx.rotate(p.rot);
      ctx.drawImage(p.im, -w / 2, -h / 2, w, h);
      ctx.restore();
    } else {
      ctx.fillStyle = "#bfe8ff";
      ctx.save();
      ctx.translate(p.x, p.y - p.z);
      ctx.rotate(p.rot);
      ctx.fillRect(-w / 2, -h / 2, w, h);
      ctx.restore();
    }
  }
  ctx.restore();
}

// Donuk hayalet ölümü: donuk değilse false döner ve iz'e DOKUNMAZ.
function camOlum(iz, g, now, pay = 0) { // CAM1
  if (!iz || !g) return false;
  if (!camDonukMu(g, now, pay)) return false;
  // yön: iz.savrul ya da iz.fir varken (iz.vx, iz.vy) normalleştirilmiş, yoksa (0, 0)
  let yonX = 0, yonY = 0;
  if (iz.savrul || iz.fir) {
    const vx = iz.vx || 0, vy = iz.vy || 0;
    const m = Math.sqrt(vx * vx + vy * vy);
    if (m > 0.0001) { yonX = vx / m; yonY = vy / m; }
  }
  iz.cam = 1;
  iz.camBas = now;
  iz.fir = 0;
  iz.savrul = false;
  iz.vx = 0; iz.vy = 0;
  iz.frozenUntil = now + CAM_CATLAK_MS + 40; // CAM1: çatlama anında drawGhost hayaleti buz tonunda çizer
  iz.camSes = typeof gorunurPencereDisi === "function" ? !gorunurPencereDisi(g.x, g.y) : true;
  if (iz.camSes) {
    const ton = typeof olumTonu === "function" ? olumTonu(g) : null;
    camKir(g.x, g.y, g.size || 40, [yonX, yonY], ton, !!g.isBoss, now);
  }
  return true;
}

function camSayac() { // CAM1
  return { parca: CAM.parca.length, kayit: CAM.kayit.length, yer: CAM.yer.length, havuz: CAM.havuz.length };
}
