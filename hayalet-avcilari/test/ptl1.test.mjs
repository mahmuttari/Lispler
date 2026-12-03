// Hayalet Avcıları — PTL1: bomba, füze ve patlama efektleri (PATLAMA-SARTNAME.md).
// Madde numaraları şartnamenin "Test" listesindeki gibidir: 1-2 parça A (www/anim-ek.js), 3-10 parça B (www/game.js). Çalıştırma: node test/ptl1.test.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4' };
const sonuclar = [];
function sina(ad, fn) {
  try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); }
}

// ---- Saf sınama: aeItmeBasla / aeItmeDonusum (tarayıcısız; sahte hayalet nesnesi) ----
{
  const ort = { window: { matchMedia: () => ({ matches: ort.az }) }, performance: { now: () => 0 }, az: false };
  vm.createContext(ort);
  vm.runInContext(fs.readFileSync(path.join(WWW, 'anim-ek.js'), 'utf8'), ort);
  const yakin = (a, b, ad) => assert.ok(Math.abs(a - b) < 1e-9, `${ad}: ${a} != ${b}`);
  sina('itme: başlangıçta 1,25 × 0,85, tam parıltı, yön eksende', () => {
    const g = {};
    ort.aeItmeBasla(g, 1, 0, 1, 1000);
    const d = ort.aeItmeDonusum(g, 1000);
    yakin(d.sx, 1.25, 'sx'); yakin(d.sy, 0.85, 'sy'); yakin(d.aci, 0, 'aci'); yakin(d.parla, 1, 'parla');
  });
  sina('itme: ez-uzat 1\'e iner, parıltı 80 ms\'de biter', () => {
    const g = {};
    ort.aeItmeBasla(g, 0, 2, 1, 1000); // yön normalleştirilir: aşağı
    const a = { ...ort.aeItmeDonusum(g, 1040) };
    yakin(a.parla, 0.5, 'parla 40 ms'); yakin(a.aci, Math.PI / 2, 'aci');
    assert.ok(a.sx > 1 && a.sx < 1.25 && a.sy < 1 && a.sy > 0.85, JSON.stringify(a));
    yakin(ort.aeItmeDonusum(g, 1080).parla, 0, 'parla 80 ms');
    assert.ok(ort.aeItmeDonusum(g, 1200).sx < a.sx, 'ez-uzat azalmıyor');
  });
  sina('itme: süre bitince null döner ve kayıt silinir', () => {
    const g = {};
    ort.aeItmeBasla(g, 1, 0, 1, 1000);
    assert.equal(ort.aeItmeDonusum(g, 1249) !== null, true);
    assert.equal(ort.aeItmeDonusum(g, 1250), null);
    assert.equal(g._aeItme, null);
    assert.equal(ort.aeItmeDonusum(g, 1100), null); // silindi: geri gelmez
  });
  sina('itme: güç 0,5 → yarı genlik; yön yoksa açı 0; boş hayalet güvenli', () => {
    const g = {};
    ort.aeItmeBasla(g, 0, 0, 0.5, 0);
    const d = ort.aeItmeDonusum(g, 0);
    yakin(d.sx, 1.125, 'sx'); yakin(d.sy, 0.925, 'sy'); yakin(d.aci, 0, 'aci');
    assert.equal(ort.aeItmeDonusum(null, 0), null);
    assert.equal(ort.aeItmeDonusum({}, 0), null);
    assert.doesNotThrow(() => ort.aeItmeBasla(null, 1, 0, 1, 0));
  });
  sina('itme: az harekette kayıt tutulmaz, dönüşüm null', () => {
    ort.az = true;
    const g = { _aeItme: { ac: 0, guc: 1, bas: 0 } };
    assert.equal(ort.aeItmeDonusum(g, 10), null);
    ort.aeItmeBasla(g, 1, 0, 1, 0);
    assert.equal(g._aeItme, null);
    assert.equal(ort.aeItmeDonusum(g, 0), null);
    ort.az = false;
  });
}

// ---- Tarayıcı sınamaları ----
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
const hatalar = [];
try {
  const p = await b.newPage({ viewport: { width: 844, height: 390 } });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof aePatlamaEkle === 'function' && typeof animHazir === 'function' && !!gorsel('esya-bomba'));

  await p.evaluate(() => {
    window.__hazir = () => {
      startGame(); game.paused = true; game.running = false; game.spawnTimer = 1e9; game.bot = null;
      game.ghosts = []; game.pickups = []; game.projectiles = []; game.enemyProjectiles = []; game.effects = []; game.particles = [];
      game.camera.x = game.player.x - game.W / 2; game.camera.y = game.player.y - game.H / 2;
      AE.efektler.length = 0; AE.ekran.length = 0; AE.sars = { bas: 0, sure: 0, guc: 0 };
      AE.patlamalar.length = 0; AE.enkaz.length = 0; AE.dumanlar.length = 0; AE.izler.length = 0; AE.bombalar.length = 0; AE.kalkis.length = 0;
      animEfektleri.length = 0;
      return game;
    };
    // Çizim çağrılarını sayan tuval bağlamı: sayac = piksel basan çağrılar; yaricaplar = arc yarıçapları
    window.__sayan = () => {
      const c = document.createElement('canvas'); c.width = game.W; c.height = game.H;
      const x = c.getContext('2d');
      const S = { sayac: 0, drawImage: 0, rotate: 0, scale: 0, yaricaplar: [], ctx: x };
      for (const ad of ['drawImage', 'fill', 'stroke', 'fillRect', 'strokeRect', 'fillText']) {
        const o = x[ad].bind(x);
        x[ad] = (...a) => { S.sayac++; if (ad === 'drawImage') S.drawImage++; return o(...a); };
      }
      const ar = x.arc.bind(x); x.arc = (a, b2, r, ...d) => { S.yaricaplar.push(r); return ar(a, b2, r, ...d); };
      const ro = x.rotate.bind(x); x.rotate = (a) => { S.rotate++; return ro(a); };
      const sc = x.scale.bind(x); x.scale = (a, b2) => { S.scale++; return sc(a, b2); };
      return S;
    };
    // Bir çizimin boyadığı piksel sayısı (dünya koordinatları, kamera ötelemesi uygulanır)
    window.__piksel = (ciz) => {
      const c = document.createElement('canvas'); c.width = game.W; c.height = game.H;
      const x = c.getContext('2d', { willReadFrequently: true });
      x.translate(-game.camera.x, -game.camera.y);
      ciz(x);
      const d = x.getImageData(0, 0, c.width, c.height).data; let n = 0;
      for (let i = 3; i < d.length; i += 4) if (d[i] > 8) n++;
      return n;
    };
  });

  // ---- 1) A, çizim sayımı: efektler elle tetiklenir, çizim çağrıları sayılır, süre bitince temizlenir ----
  const bir = await p.evaluate(() => {
    __hazir();
    const t0 = performance.now(), P = game.player;
    aePatlamaEkle(P.x, P.y, 200, 'bomba', true, t0);
    const bomba = aePatlamaSayac();
    const kare = animEfektleri.filter((e) => e.ad === 'patlama').map((e) => e.boyut);
    AE.patlamalar.length = 0; AE.enkaz.length = 0; AE.dumanlar.length = 0; AE.izler.length = 0;
    aePatlamaEkle(P.x, P.y, 110, 'roket', true, t0);
    const roket = aePatlamaSayac();
    return { bomba, roket, kare };
  });
  sina('1) tek bomba patlaması: patlama 1, parçacık 20 (12 kor + 8 yıldız; BOM2: 10 toprak kırıntısı yerine resimli zemin parçaları ppPatlat\'ta), duman ≤ 4, iz 1; eski resim karesi (animEfektEkle) YOK', () => {
    assert.equal(bir.bomba.patlama, 1); assert.equal(bir.bomba.enkaz, 20);
    assert.ok(bir.bomba.duman >= 1 && bir.bomba.duman <= 4, JSON.stringify(bir.bomba)); assert.equal(bir.bomba.iz, 1);
    assert.deepEqual(bir.kare, []);
  });
  sina('1) füze patlaması: parçacık 6 (6 kor; BOM2: toprak yerine resimli parça), duman 2, iz 1', () => {
    assert.equal(bir.roket.enkaz, 6); assert.equal(bir.roket.duman, 2); assert.equal(bir.roket.iz, 1); assert.equal(bir.roket.patlama, 1);
  });

  const bes = await p.evaluate(() => {
    __hazir();
    const t0 = performance.now(), P = game.player;
    for (let i = 0; i < 5; i++) aePatlamaEkle(P.x + (i - 2) * 40, P.y + (i % 2) * 30, i % 2 ? 110 : 200, i % 2 ? 'roket' : 'bomba', true, t0 + i * 20);
    aeRoketKalkis(P.x, P.y, 0, t0 + 90);
    const sayac = aePatlamaSayac();
    // Kare başına çizim çağrıları: sahnenin değişik anlarında en çoğu
    const enCok = { cagri: 0, an: 0 }, anlar = {};
    for (const dt of [30, 60, 100, 160, 250, 400, 600, 800, 1000]) {
      const S = __sayan();
      aePatlamaZeminCiz(S.ctx, t0 + dt); aePatlamaCiz(S.ctx, t0 + dt);
      anlar[dt] = S.sayac;
      if (S.sayac > enCok.cagri) { enCok.cagri = S.sayac; enCok.an = dt; }
    }
    return { sayac, enCok, anlar };
  });
  sina('1) 5 patlama: tam katmanlı en çok 3, parçacık ≤ 90, duman ≤ 16, iz ≤ 12 (IZ2/BAL2/BAL3)', () => {
    assert.equal(bes.sayac.patlama, 3, JSON.stringify(bes.sayac));
    assert.ok(bes.sayac.enkaz <= 90 && bes.sayac.duman <= 16 && bes.sayac.iz <= 12, JSON.stringify(bes.sayac));
    assert.ok(bes.sayac.iz >= 1, JSON.stringify(bes.sayac)); // BAL3: yakın izler tazelenir, birikmez
  });
  sina('1) kare başı en çok 100 çizim çağrısı (BAL2: 74 → 100; 5 patlama + füze namlu parlaması; kare dizisi/halka/yıldız/çatlak resimleri tek drawImage, bütçe testi 10 kare süresini ayrıca ölçer)', () => {
    assert.ok(bes.enCok.cagri > 20, `sahne boş görünüyor: ${JSON.stringify(bes.anlar)}`);
    assert.ok(bes.enCok.cagri <= 100, `${bes.enCok.cagri} çağrı (${bes.enCok.an} ms): ${JSON.stringify(bes.anlar)}`);
  });

  const halka = await p.evaluate(() => {
    __hazir();
    const t0 = performance.now(), P = game.player;
    aePatlamaEkle(P.x, P.y, 200, 'bomba', true, t0);
    // BAL2: halka ChatGPT resmi (ptl-sok): yarıçap = çizilen genişlik / AE_SOK_CAP
    const yar = (dt) => { const S = __sayan(); const di = S.ctx.drawImage.bind(S.ctx); let w = 0; const sok = gorsel('ptl-sok'); S.ctx.drawImage = (im, ...a) => { if (im === sok) w = a[2]; return di(im, ...a); }; aePatlamaCiz(S.ctx, t0 + dt); return w / AE_SOK_CAP; };
    return { basta: yar(20), ortada: yar(150), sonda: yar(440) };
  });
  sina('1) şok halkası yarıçapı 0 → oyun yarıçapı (200)', () => {
    assert.ok(halka.basta < halka.ortada && halka.ortada < halka.sonda, JSON.stringify(halka));
    assert.ok(Math.abs(halka.sonda - 200) < 3, JSON.stringify(halka));
  });

  const bombaUcus = await p.evaluate(() => {
    __hazir();
    const t0 = performance.now(), P = game.player;
    const x0 = P.x, y0 = P.y, x1 = P.x + 200, y1 = P.y;
    const don = aeBombaAt(x0, y0, x1, y1, 0.40, 0.20, t0);
    const say = [aePatlamaSayac().bomba];
    const ciz = (dt) => { const S = __sayan(); aeBombalariCiz(S.ctx, t0 + dt); return S; };
    // Uçuşun ortasında bomba yer çizgisinden yukarıda (z > 60) çizilir
    const orta = __piksel((c) => aeBombalariCiz(c, t0 + 200));
    const yerAlti = __piksel((c) => { c.save(); c.beginPath(); c.rect(P.x - 400, y0 - 40, 800, 400); c.clip(); aeBombalariCiz(c, t0 + 200); c.restore(); });
    const fitil = __piksel((c) => aeBombalariCiz(c, t0 + 500));
    const rotUcus = ciz(200).rotate, rotFitil = ciz(500).rotate;
    ciz(700); say.push(aePatlamaSayac().bomba);
    return { don, say, beklenen: t0 + 600, orta, yerAlti, fitil, rotUcus, rotFitil };
  });
  sina('1) aeBombaAt: patlamaAni = bas + 0,60 sn; süre bitince kayıt silinir', () => {
    assert.ok(Math.abs(bombaUcus.don.patlamaAni - bombaUcus.beklenen) < 1e-6, JSON.stringify(bombaUcus));
    assert.deepEqual(bombaUcus.say, [1, 0]);
  });
  sina('1) bomba uçuşta yerden yukarıda çizilir (yay), fitilde yerde çizilir; uçuşta döner, fitilde dönmez', () => {
    assert.ok(bombaUcus.orta > 200, String(bombaUcus.orta));
    assert.ok(bombaUcus.yerAlti < bombaUcus.orta, `gölge dışında yerde bomba var: ${JSON.stringify(bombaUcus)}`);
    assert.ok(bombaUcus.fitil > 200, String(bombaUcus.fitil));
    assert.ok(bombaUcus.rotUcus >= 1 && bombaUcus.rotFitil === 0, JSON.stringify(bombaUcus));
  });

  const temiz = await p.evaluate(() => {
    __hazir();
    const t0 = performance.now(), P = game.player;
    aePatlamaEkle(P.x, P.y, 200, 'bomba', true, t0);
    aeRoketKalkis(P.x, P.y, 0, t0);
    const c = document.createElement('canvas').getContext('2d');
    const an = (dt) => { aePatlamaZeminCiz(c, t0 + dt); aePatlamaCiz(c, t0 + dt); animEfektleriCiz(c, t0 + dt); return { ...aePatlamaSayac(), kalkis: AE.kalkis.length, kare: animEfektleri.length }; };
    const k1500 = an(1500);   // tam katman bitti, iz kalır
    const k5900 = an(9500);   // iz son saniyede (BAL3: 10 sn)
    const k6100 = an(10500);  // iz de bitti
    return { k1500, k5900, k6100 };
  });
  sina('1) süre bitince temizlenir: 1,5 sn\'de enkaz/duman/halka/kare yok, iz 10 sn\'de silinir (BAL3)', () => {
    const a = temiz.k1500;
    assert.deepEqual([a.patlama, a.enkaz, a.duman, a.kalkis, a.kare], [0, 0, 0, 0, 0], JSON.stringify(a));
    assert.equal(a.iz, 1); assert.equal(temiz.k5900.iz, 1);
    assert.equal(temiz.k6100.iz, 0, JSON.stringify(temiz));
  });

  const ekran = await p.evaluate(() => {
    __hazir();
    const t0 = performance.now(), P = game.player;
    // izleyen oyuncu: ekran parlaması ve sarsıntı yok; kendi: var
    aePatlamaEkle(P.x, P.y, 200, 'bomba', false, t0);
    const izleyen = { parlama: AE.ekran.length, sars: AE.sars.sure };
    aePatlamaEkle(P.x, P.y, 200, 'bomba', true, t0);
    const kendi = { parlama: AE.ekran.length, sars: AE.sars.sure };
    AE.ekran.length = 0; AE.sars = { bas: 0, sure: 0, guc: 0 };
    aePatlamaEkle(P.x, P.y, 110, 'roket', true, t0);
    const roket = { parlama: AE.ekran.length, sars: AE.sars.sure, guc: AE.sars.guc };
    // ekran dışı patlama: yalnız iz kaydedilir
    __hazir();
    aePatlamaEkle(P.x + 5000, P.y, 200, 'bomba', false, t0);
    return { izleyen, kendi, roket, disarida: aePatlamaSayac() };
  });
  sina('1) kendi=false: ekran parlaması ve sarsıntı yok; kendi bomba: parlama + sarsıntı; füze: sarsıntı (0,15; 3), parlama yok', () => {
    assert.deepEqual(ekran.izleyen, { parlama: 0, sars: 0 });
    assert.equal(ekran.kendi.parlama, 1); assert.equal(ekran.kendi.sars, 250);
    assert.deepEqual(ekran.roket, { parlama: 0, sars: 150, guc: 3 });
  });
  sina('1) ekran dışı patlama: çizim katmanı yok, yalnız iz kaydedilir', () => {
    assert.deepEqual(ekran.disarida, { patlama: 0, enkaz: 0, duman: 0, iz: 1, bomba: 0 });
  });

  const roketCiz = await p.evaluate(() => {
    __hazir();
    const e = { x: game.player.x, y: game.player.y, vx: 700, vy: 0 };
    const S = __sayan(); aeRoketCiz(S.ctx, e);
    return { scale: S.scale };
  });
  const kivilcim = await p.evaluate(() => {
    __hazir();
    const e = { x: 100, y: 100, vx: 700, vy: 0 };
    const t0 = performance.now();
    for (let i = 0; i < 10; i++) aeRoketGuncelle(e, 0.016, t0 + i * 16);   // 160 ms: 40 ms'lik duman (4) + 60 ms'lik kıvılcım (3)
    return AE.efektler.filter((x) => x.tur === 'kivilcim').length;
  });
  sina('1) füze: kalkışta ölçekle belirir (scale çağrısı), her 60 ms\'de bir kıvılcım', () => {
    assert.ok(roketCiz.scale >= 1, JSON.stringify(roketCiz));
    assert.ok(kivilcim >= 2 && kivilcim <= 3, String(kivilcim));
  });

  // İsteğe bağlı Z51 parçaları gelince (pt-*) kod çiziminin yerine resim çizilir
  const pt = await p.evaluate(async () => {
    __hazir();
    const cv = document.createElement('canvas'); cv.width = cv.height = 8;
    const x = cv.getContext('2d'); x.fillStyle = '#f00'; x.fillRect(0, 0, 8, 8);
    const url = cv.toDataURL();
    const yukle = (ad) => new Promise((ok) => { const im = new Image(); im.onload = () => { GORSEL[ad] = im; ok(); }; im.src = url; });
    const once = { iz: 0, enkaz: 0 };
    const t0 = performance.now(), P = game.player;
    aePatlamaEkle(P.x, P.y, 200, 'bomba', false, t0);
    let S = __sayan(); aePatlamaZeminCiz(S.ctx, t0 + 100); once.iz = S.drawImage;
    S = __sayan(); aePatlamaCiz(S.ctx, t0 + 300); once.enkaz = S.drawImage;
    await Promise.all(['pt-iz', 'pt-enkaz-1', 'pt-enkaz-2'].map(yukle));
    S = __sayan(); aePatlamaZeminCiz(S.ctx, t0 + 100); const iz = S.drawImage;
    S = __sayan(); aePatlamaCiz(S.ctx, t0 + 300); const enkaz = S.drawImage;
    for (const ad of ['pt-iz', 'pt-enkaz-1', 'pt-enkaz-2']) delete GORSEL[ad];
    return { once, iz, enkaz };
  });
  sina('1) pt-iz / pt-enkaz resimleri yüklense bile patlama kodla çizilir (resim sayısı değişmez; BOM1)', () => {
    assert.equal(pt.iz, pt.once.iz, JSON.stringify(pt));
    assert.equal(pt.enkaz, pt.once.enkaz, JSON.stringify(pt));
  });

  // ---- 2) A, az hareket: sarsıntı, parlama ve enkaz 0; kare dizisi ve iz kalır ----
  await p.emulateMedia({ reducedMotion: 'reduce' });
  const az = await p.evaluate(() => {
    __hazir();
    const t0 = performance.now(), P = game.player;
    aePatlamaEkle(P.x, P.y, 200, 'bomba', true, t0);
    const sayac = aePatlamaSayac();
    const ofset = aeSarsintiOfset(t0 + 10);
    const g = { x: 0, y: 0 };
    aeItmeBasla(g, 1, 0, 1, t0);
    const don = aeItmeDonusum(g, t0 + 10);
    aeRoketKalkis(P.x, P.y, 0, t0);
    // t0 + 30: halka + iz var; yerel parlama (drawImage) yok, duman henüz belirmedi
    let S = __sayan(); aePatlamaZeminCiz(S.ctx, t0 + 30); aePatlamaCiz(S.ctx, t0 + 30);
    const erken = { sayac: S.sayac, drawImage: S.drawImage };
    // Duman tek parça ve yükselmez
    const duman = AE.dumanlar.length, yuk = AE.dumanlar[0] && AE.dumanlar[0].yuk;
    // Bomba uçuşu dönmez, nabız yok
    aeBombaAt(P.x, P.y, P.x + 150, P.y, 0.4, 0.2, t0);
    S = __sayan(); aeBombalariCiz(S.ctx, t0 + 200); const rotUcus = S.rotate;
    S = __sayan(); aeBombalariCiz(S.ctx, t0 + 500);
    const e = { x: P.x, y: P.y, vx: 700, vy: 0 };
    S = __sayan(); aeRoketCiz(S.ctx, e); const roketScale = S.scale;
    const kare = animEfektleri.some((x) => x.ad === 'patlama');
    return { sayac, ofset, don, itme: g._aeItme, kalkis: AE.kalkis.length, parlama: AE.ekran.length, sars: AE.sars.sure, erken, duman, yuk, rotUcus, roketScale, kare };
  });
  await p.emulateMedia({ reducedMotion: 'no-preference' });
  sina('2) az hareket: enkaz 0, sarsıntı ve ekran parlaması 0, yerel parlama çizilmez', () => {
    assert.equal(az.sayac.enkaz, 0); assert.equal(az.sars, 0); assert.equal(az.parlama, 0);
    assert.deepEqual(az.ofset, { x: 0, y: 0 });
    assert.equal(az.erken.drawImage, 3, JSON.stringify(az.erken)); // BAL2/BAL3: tek durağan kare + çatlak leke + yumuşak yanık; ekleme parlaması (lighter) yok
    assert.equal(az.kalkis, 0);
  });
  sina('2) az hareket: aeItmeDonusum null, kayıt tutulmaz', () => {
    assert.equal(az.don, null); assert.ok(!az.itme);
  });
  sina('2) az hareket: yalnız sade halka ve iz kalır; resim karesi, duman ve kor yok', () => {
    assert.equal(az.kare, false);
    assert.equal(az.sayac.iz, 1); assert.equal(az.sayac.patlama, 1);
    assert.equal(az.erken.sayac, 5, JSON.stringify(az.erken)); // halka (stroke) + iz (fill) + IZ2 soğuma dolgusu (fill) + tek kare + çatlak (drawImage)
    assert.equal(az.duman, 0); assert.equal(az.sayac.enkaz, 0);
  });
  sina('2) az hareket: bomba uçuşta dönmez, füze ölçeklenmez/yalpalamaz', () => {
    assert.equal(az.rotUcus, 0); assert.equal(az.roketScale, 0);
  });

  // ======== Parça B (game.js): maddeler 3-10 ========
  const sahneKur = () => {
    window.__sahne = () => {
      startGame(); game.paused = false; game.running = true; game.spawnTimer = 1e9; game.bot = null;
      game.walls = []; game.waters = []; game.spikes = []; game.lavas = [];
      game.ghosts = []; game.pickups = []; game.projectiles = []; game.enemyProjectiles = []; game.effects = []; game.particles = [];
      const P = game.player; P.dead = false; P.invuln = 1e9; P.hp = 99; P.maxHp = 99;
      P.range = 0; game.pet = null; // avcının kendi atışı hayaletlere vurmasın
      game.camera.x = P.x - game.W / 2; game.camera.y = P.y - game.H / 2;
      AE.ekran.length = 0; AE.patlamalar.length = 0; AE.enkaz.length = 0; AE.dumanlar.length = 0; AE.izler.length = 0; AE.bombalar.length = 0;
      animEfektleri.length = 0;
      const stok = ensureAmmoStock(P.charKey); for (const k in WEAPONS) stok[k] = 5;
      window.__t = performance.now();
      return P;
    };
    window.__gh = (x, y, ek = {}) => { const g = Object.assign({ x, y, r: 22, speed: 0, hp: 100, maxHp: 100, size: 40 }, ek); game.ghosts.push(g); return g; };
    window.__ilerle = (sn) => { const n = Math.round(sn * 60); for (let i = 0; i < n; i++) { window.__t += 1000 / 60; update(1 / 60, window.__t); } };
  };
  await p.evaluate(sahneKur);

  // ---- 3) bomba: ilk 0,3 sn hasar yok ve game.effects'te "bomba"; 0,7 sn'de patlamış ----
  const uc = await p.evaluate(() => {
    const P = __sahne(); const g = __gh(P.x + 100, P.y);
    useWeapon('bomba');
    const stok = ensureAmmoStock(P.charKey).bomba;
    __ilerle(0.3);
    const once = { hp: g.hp, bomba: game.effects.some((e) => e.type === 'bomba'), patlama: animEfektleri.some((e) => e.ad === 'patlama'), ucuyor: AE.bombalar.length };
    __ilerle(0.4);
    return { stok, once, hp: g.hp, bomba: game.effects.some((e) => e.type === 'bomba'), patlama: animEfektleri.some((e) => e.ad === 'patlama'), iz: AE.izler.length };
  });
  sina('3) bomba: stok hemen düşer; 0,3 sn\'de hasar yok, effects\'te bomba; 0,7 sn\'de patlamış (hasar, iz; resim karesi yok)', () => {
    assert.equal(uc.stok, 4);
    assert.deepEqual(uc.once, { hp: 100, bomba: true, patlama: false, ucuyor: 1 }, JSON.stringify(uc));
    assert.equal(uc.hp, 90); assert.equal(uc.bomba, false); assert.equal(uc.patlama, false); assert.equal(uc.iz, 1);
  });

  // ---- 4) hedef seçimi ----
  const hedef = await p.evaluate(() => {
    const P = __sahne();
    __gh(P.x + 30, P.y); // dipte tek hayalet
    for (const [dx, dy] of [[230, -20], [250, 10], [235, 40]]) __gh(P.x + dx, P.y + dy); // 3'lü küme
    const kume = bombaHedefSec(P.x, P.y);
    __sahne(); __gh(P.x + 30, P.y);
    for (const [dx, dy] of [[320, -20], [335, 10], [325, 40]]) __gh(P.x + dx, P.y + dy); // menzil (260) dışı küme
    const disari = bombaHedefSec(P.x, P.y);
    __sahne();
    const bos = bombaHedefSec(P.x, P.y, 0);
    game.walls.push({ x: P.x + 100, y: P.y - 300, w: 100, h: 600 }); // bakış yönündeki nokta duvarın içinde
    const duvar = bombaHedefSec(P.x, P.y, 0);
    return { P: { x: P.x, y: P.y }, kume, disari, bos, duvar, duvarIci: collidesWalls(duvar.x, duvar.y, 10) };
  });
  sina('4) hedef: 3\'lü küme (230-250 px) tek dipteki hayalete tercih edilir', () => {
    assert.ok(Math.hypot(hedef.kume.x - (hedef.P.x + 238), hedef.kume.y - hedef.P.y) < 30, JSON.stringify(hedef.kume));
  });
  sina('4) hedef: menzil dışı kümede merkez oyuncudan en çok 260 px', () => {
    assert.ok(Math.hypot(hedef.disari.x - hedef.P.x, hedef.disari.y - hedef.P.y) <= 260, JSON.stringify(hedef.disari));
  });
  sina('4) hedef: hayalet yoksa bakış yönünde 140 px; duvar içindeyse geri çekilir', () => {
    assert.ok(Math.abs(hedef.bos.x - (hedef.P.x + 140)) < 1 && Math.abs(hedef.bos.y - hedef.P.y) < 1, JSON.stringify(hedef.bos));
    assert.equal(hedef.duvarIci, false); assert.ok(hedef.duvar.x < hedef.P.x + 100, JSON.stringify(hedef.duvar));
  });

  // ---- 5) hasar aynı: bomba r = 200'de tam 10; füze 25 + çevre 12 ----
  const hasar = await p.evaluate(() => {
    const P = __sahne();
    const cx = P.x + 130;
    const gs = [50, 150, 195, 205, 300].map((d) => __gh(cx + d, P.y)); // oyuncuya değmeyen sıra; merkez doğrudan kurulur
    game.effects.push({ type: 'bomba', x0: P.x, y0: P.y, x1: cx, y1: P.y, life: 0.01, izle: false });
    __ilerle(0.1);
    const bomba = gs.map((g) => 100 - g.hp);
    // füze
    __sahne();
    const ana = __gh(P.x + 300, P.y), yan = __gh(P.x + 360, P.y), uzak = __gh(P.x + 300, P.y + 150);
    useWeapon('roket');
    __ilerle(1.2);
    return { bomba, roket: { ana: 100 - ana.hp, yan: 100 - yan.hp, uzak: 100 - uzak.hp } };
  });
  sina('5) bomba: r = 200 içindeki her hayalet tam 10 kaybeder, dışındaki 0', () => {
    assert.deepEqual(hasar.bomba, [10, 10, 10, 0, 0], JSON.stringify(hasar));
  });
  sina('5) füze: ana hedef 25, 110 px içindeki çevre 12, dışı 0', () => {
    assert.deepEqual(hasar.roket, { ana: 25, yan: 12, uzak: 0 }, JSON.stringify(hasar));
  });

  // ---- 6) itme: merkeze 20 px'te 120-145 px, 190 px'te 75-95 px; boss ×0,25 (BOM1: belirgin savrulma) ----
  const itme = await p.evaluate(() => {
    const ol = (ek, d) => {
      const P = __sahne();
      const cx = P.x + 100, cy = P.y;
      const g = __gh(cx + d, cy, ek);
      hayaletItmeUygula(cx, cy, 200, 'bomba');
      __ilerle(0.65);
      return Math.hypot(g.x - (cx + d), g.y - cy) + (g.x < cx + d ? -2 * Math.abs(g.x - (cx + d)) : 0);
    };
    return { yakin: ol({}, 20), uzak: ol({}, 190), boss: ol({ r: 44, isBoss: true, hp: 1000, maxHp: 1000, size: 80 }, 20), kucuk: ol({ r: 14, size: 28 }, 20) };
  });
  sina('6) itme: merkeze 20 px\'teki 120-145 px, 190 px\'teki 75-95 px uzaklaşır', () => {
    assert.ok(itme.yakin >= 120 && itme.yakin <= 145, JSON.stringify(itme));
    assert.ok(itme.uzak >= 75 && itme.uzak <= 95, JSON.stringify(itme));
  });
  sina('6) itme: boss ×0,25 (±%15), küçük hayalet ×1,25 (±%15)', () => {
    assert.ok(Math.abs(itme.boss / itme.yakin - 0.25) <= 0.25 * 0.15, JSON.stringify(itme));
    assert.ok(Math.abs(itme.kucuk / itme.yakin - 1.25) <= 1.25 * 0.15, JSON.stringify(itme));
  });

  // ---- 6b) ölmek üzere olan hayalet itilmez; ölüm izi merkezden dışa savrulur ----
  const olum = await p.evaluate(() => {
    const P = __sahne(); const cx = P.x + 100, cy = P.y;
    const g = __gh(cx + 40, cy, { hp: 10, maxHp: 10 });
    g.hp -= 10; // bomba hasarı işlendi
    hayaletItmeUygula(cx, cy, 200, 'bomba');
    const itme = !!g.itme;
    __ilerle(0.1);
    const iz = game.effects.find((e) => e.type === 'ghostFade');
    return { itme, kaldi: game.ghosts.length, savrul: !!(iz && iz.savrul), vx: iz && Math.round(iz.vx) };
  });
  sina('6b) ölen hayalet itilmez, ölüm izi dışa savrulur', () => {
    assert.equal(olum.itme, false); assert.equal(olum.kaldi, 0); assert.equal(olum.savrul, true, JSON.stringify(olum)); assert.ok(olum.vx > 200, JSON.stringify(olum));
  });

  // ---- 7) duvar: itme duvara girmez; donmuş hayalet yer değiştirmez; itme hasar vermez ----
  const duvarT = await p.evaluate(() => {
    const P = __sahne(); const cx = P.x + 100, cy = P.y;
    const g = __gh(cx + 30, cy);
    game.walls.push({ x: cx + 30 + 22 + 20, y: cy - 200, w: 40, h: 400 });
    hayaletItmeUygula(cx, cy, 200, 'bomba');
    let ici = 0, enSag = -1e9;
    for (let i = 0; i < 60; i++) { __ilerle(1 / 60); if (collidesWalls(g.x, g.y, g.r)) ici++; enSag = Math.max(enSag, g.x); }
    const hpDuvar = g.hp, yol = g.x - (cx + 30);
    __sahne(); const f = __gh(P.x + 130, P.y); f.frozenUntil = 1e12;
    hayaletItmeUygula(P.x + 100, P.y, 200, 'bomba'); __ilerle(0.7);
    const donmus = Math.hypot(f.x - (P.x + 130), f.y - P.y);
    __sahne(); const k = __gh(P.x + 130, P.y); k.kasirgaYorunge = { a: 0, r: 60 };
    hayaletItmeUygula(P.x + 100, P.y, 200, 'bomba');
    return { ici, enSag, sinir: cx + 30 + 22 + 20 - 22, hpDuvar, yol, donmus, kasirga: !!k.itme };
  });
  sina('7) duvarın dibine itilen hayalet hiçbir karede duvarın içinde değil, kenarda durur, hasar almaz', () => {
    assert.equal(duvarT.ici, 0, JSON.stringify(duvarT));
    assert.ok(duvarT.enSag <= duvarT.sinir + 0.5 && duvarT.yol > 5, JSON.stringify(duvarT));
    assert.equal(duvarT.hpDuvar, 100, JSON.stringify(duvarT));
  });
  sina('7) donmuş ve kasırgadaki hayalet itilmez', () => {
    assert.equal(duvarT.donmus, 0, JSON.stringify(duvarT)); assert.equal(duvarT.kasirga, false, JSON.stringify(duvarT));
  });

  // ---- 8) dönüş: 2 sn sonra yapay zekâya döner (oyuncuya yaklaşır), g.itme boş ----
  const don = await p.evaluate(() => {
    const P = __sahne();
    const g = __gh(P.x + 250, P.y, { speed: 60 });
    hayaletItmeUygula(P.x + 230, P.y, 200, 'bomba');
    __ilerle(0.7);
    const d1 = Math.hypot(g.x - P.x, g.y - P.y), itme1 = !!g.itme;
    __ilerle(2);
    return { d0: 250, d1, d2: Math.hypot(g.x - P.x, g.y - P.y), itme1, itme2: !!g.itme, kacis: g._kacisT || 0, detour: g.detourTime || 0 };
  });
  sina('8) itme bitince hayalet oyuncuya yaklaşır, g.itme boş, takılma yok', () => {
    assert.ok(don.d1 > don.d0 + 80 && don.itme1 === false, JSON.stringify(don));
    assert.ok(don.d2 < don.d1 - 20, JSON.stringify(don));
    assert.equal(don.itme2, false); assert.equal(don.kacis, 0); assert.equal(don.detour, 0);
  });

  // ---- 9) çevrimiçi (iki sayfa): istemci bomba atar, kurucu hasarı ve itmeyi işler, gc bit 2 görsel oynatır ----
  const yeniSayfa = async () => {
    const q = await b.newPage({ viewport: { width: 844, height: 390 } });
    q.on('pageerror', (e) => hatalar.push(e.message));
    await q.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); });
    await q.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
    await q.goto(adres, { waitUntil: 'load' });
    await q.waitForFunction(() => typeof startGame === 'function' && typeof aePatlamaEkle === 'function');
    await q.evaluate(sahneKur);
    return q;
  };
  const pc = await yeniSayfa(), ph = await yeniSayfa();
  try {
    const ist = await pc.evaluate(async () => {
      const P = __sahne();
      Object.assign(online, { mode: 'client', uid: 'istemci_1', roomId: 'oda1' });
      window.__gc = []; rtdb.patch = async (yol, govde) => { window.__gc.push(govde); return govde; };
      _sonGc = -1; _gcBeklet = 0; _gcYolda = false;
      const g = __gh(P.x + 100, P.y); g._idx = 0;
      useWeapon('bomba');
      await gucuGonder();
      const gc = window.__gc.map((x) => x.gc);
      const adim = (sn) => { const n = Math.round(sn * 60); for (let i = 0; i < n; i++) updateEffects(1 / 60); };
      adim(0.3); const erken = online.pendingEvents.length;
      adim(0.4);
      return { gc, erken, olaylar: JSON.parse(JSON.stringify(online.pendingEvents)), hedef: { x: P.x + 100, y: P.y }, P: { x: P.x, y: P.y }, kendiHp: g.hp };
    });
    sina('9) istemci: bomba patlama anında tek areaDmg yollar (izinli alanlar), gc bit 2 yükselir', () => {
      assert.equal(ist.erken, 0, JSON.stringify(ist));
      assert.equal(ist.olaylar.length, 1, JSON.stringify(ist.olaylar));
      const ev = ist.olaylar[0];
      assert.equal(ev.type, 'areaDmg'); assert.equal(ev.r, 200); assert.equal(ev.dmg, 10); assert.equal(ev.by, 'istemci_1');
      for (const k of Object.keys(ev)) assert.ok(['type', 'by', 'x', 'y', 'r', 'dmg', 'gi', 'pi', 'duration'].includes(k), k);
      assert.ok(ist.gc.length >= 1 && (ist.gc[0] & 4) === 4, JSON.stringify(ist.gc));
      assert.equal(ist.kendiHp, 100); // istemci kendi tarafında hasar işlemez
    });
    const kur = await ph.evaluate((ist) => {
      const P = __sahne();
      Object.assign(online, { mode: 'host', uid: 'kurucu', roomId: 'oda1' });
      online.remotePlayers = { istemci_1: { x: P.x, y: P.y, facing: 0 } };
      const g = __gh(P.x + 120, P.y); g._idx = 0;
      const pet = __gh(P.x + 130, P.y + 10);
      const ev = Object.assign({}, ist.olaylar[0], { x: P.x + 100, y: P.y });
      applyHostEvent(ev);
      const hp = g.hp, itme = !!g.itme;
      // hasar + itme: itmeyi adım adım yürüt
      let yol = 0; const x0 = g.x;
      for (let i = 0; i < 40; i++) hayaletItmeAdim(g, 1 / 60);
      yol = g.x - x0;
      // pet vuruşu (r 90) itmez
      pet.hp = 100; pet.itme = null; applyHostEvent({ type: 'areaDmg', x: P.x + 130, y: P.y + 10, r: 90, dmg: 2, by: 'istemci_1' });
      // gc bit 2: kurucu görsel oynatır (izle: kendi değil)
      const rp = online.remotePlayers.istemci_1;
      uzakGucGuncelle(rp, {}, 4, performance.now());
      const izle = game.effects.filter((e) => e.type === 'bomba' && e.izle).length;
      const hp1 = g.hp;
      for (let i = 0; i < 42; i++) updateEffects(1 / 60);
      return { hp, itme, yol, petItme: !!pet.itme, izle, hp1, hp2: g.hp, kare: animEfektleri.some((e) => e.ad === 'patlama'), parlama: AE.ekran.length };
    }, ist);
    sina('9) kurucu: areaDmg hayalete 10 hasar verir ve iter; pet vuruşu (r 90) itmez', () => {
      assert.equal(kur.hp, 90); assert.equal(kur.itme, true); assert.ok(kur.yol > 20, JSON.stringify(kur)); assert.equal(kur.petItme, false);
    });
    sina('9) kurucu: gc bit 2 yükselen kenarda bomba görseli oynar (hasar yok, ekran parlaması yok)', () => {
      assert.equal(kur.izle, 1, JSON.stringify(kur));
      assert.equal(kur.hp2, kur.hp1); assert.equal(kur.kare, false); assert.equal(kur.parlama, 0);
    });
  } finally { await pc.close(); await ph.close(); }

  // ---- 10) bütçe: 3 patlama + 30 hayalet sahnesinde 120 karelik ortalama kare süresi ----
  const butce = await p.evaluate(() => {
    const kos = (patlamali) => {
      const P = __sahne();
      for (let i = 0; i < 30; i++) __gh(P.x - 300 + (i % 10) * 60, P.y - 120 + Math.floor(i / 10) * 90, { speed: 20 });
      game.ghosts.forEach((g) => { g.hp = 1e6; g.maxHp = 1e6; });
      let toplam = 0;
      for (let f = 0; f < 120; f++) {
        if (patlamali && f % 20 === 0) for (let k = 0; k < 3; k++) {
          const x = P.x + (k - 1) * 120, y = P.y - 20 + k * 20;
          aePatlamaEkle(x, y, 200, 'bomba', false, performance.now()); hayaletItmeUygula(x, y, 200, 'bomba');
        }
        const t0 = performance.now();
        window.__t += 1000 / 60; update(1 / 60, window.__t); render();
        toplam += performance.now() - t0;
      }
      return toplam / 120;
    };
    const a = [], b2 = [];
    for (let i = 0; i < 3; i++) { a.push(kos(false)); b2.push(kos(true)); }
    return { bos: Math.min(...a), patlamali: Math.min(...b2) };
  });
  sina('10) bütçe: 3 patlama + 30 hayalet, 120 karelik ortalama ≤ patlamasız + 2 ms', () => {
    assert.ok(butce.patlamali <= butce.bos + 2, JSON.stringify(butce));
  });
  console.log(`bütçe: patlamasız ${butce.bos.toFixed(2)} ms, patlamalı ${butce.patlamali.toFixed(2)} ms (kare başı ortalama, en iyi 3 deneme)`);

  sina('sayfada hata yok', () => { assert.deepEqual(hatalar, []); });
} finally {
  await b.close();
  sunucu.close();
}
console.log(sonuclar.join('\n'));
if (sonuclar.some((s) => s.startsWith('✗'))) process.exitCode = 1;
