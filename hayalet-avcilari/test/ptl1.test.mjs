// Hayalet Avcıları — PTL1: bomba, füze ve patlama efektleri (PATLAMA-SARTNAME.md).
// Madde numaraları şartnamenin "Test" listesindeki gibidir; bu dosyada 1 ve 2 (parça A: www/anim-ek.js) vardır,
// 3-10 (parça B: game.js) aynı düzene eklenir. Çalıştırma: node test/ptl1.test.mjs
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
  await p.waitForFunction(() => typeof startGame === 'function' && typeof aePatlamaEkle === 'function' && typeof animHazir === 'function' && animHazir('patlama') > 0 && animHazir('duman') > 0 && !!gorsel('esya-bomba'));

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
  sina('1) tek bomba patlaması: patlama 1, enkaz 10, duman ≤ 4, iz 1; kare dizisi 2r boyutunda', () => {
    assert.equal(bir.bomba.patlama, 1); assert.equal(bir.bomba.enkaz, 10);
    assert.ok(bir.bomba.duman >= 1 && bir.bomba.duman <= 4, JSON.stringify(bir.bomba)); assert.equal(bir.bomba.iz, 1);
    assert.deepEqual(bir.kare, [400]);
  });
  sina('1) füze patlaması: enkaz 6, duman 2, iz 1', () => {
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
  sina('1) 5 patlama: tam katmanlı en çok 3, enkaz ≤ 30, duman ≤ 12, iz ≤ 4', () => {
    assert.equal(bes.sayac.patlama, 3, JSON.stringify(bes.sayac));
    assert.ok(bes.sayac.enkaz <= 30 && bes.sayac.duman <= 12 && bes.sayac.iz <= 4, JSON.stringify(bes.sayac));
    assert.equal(bes.sayac.iz, 4);
  });
  sina('1) kare başı en çok 54 çizim çağrısı (5 patlama + füze namlu parlaması)', () => {
    assert.ok(bes.enCok.cagri > 20, `sahne boş görünüyor: ${JSON.stringify(bes.anlar)}`);
    assert.ok(bes.enCok.cagri <= 54, `${bes.enCok.cagri} çağrı (${bes.enCok.an} ms): ${JSON.stringify(bes.anlar)}`);
  });

  const halka = await p.evaluate(() => {
    __hazir();
    const t0 = performance.now(), P = game.player;
    aePatlamaEkle(P.x, P.y, 200, 'bomba', true, t0);
    const yar = (dt) => { const S = __sayan(); aePatlamaCiz(S.ctx, t0 + dt); return Math.max(0, ...S.yaricaplar.filter((r) => r > 1)); };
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
    const k5900 = an(5900);   // iz son saniyede
    const k6100 = an(6100);   // iz de bitti
    return { k1500, k5900, k6100 };
  });
  sina('1) süre bitince temizlenir: 1,5 sn\'de enkaz/duman/halka/kare yok, iz 6 sn\'de silinir', () => {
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
  sina('1) pt-iz / pt-enkaz resimleri varsa çizilir, yoksa kod çizimi (resim sayısı artar)', () => {
    assert.equal(pt.iz, pt.once.iz + 1, JSON.stringify(pt));
    assert.ok(pt.enkaz >= pt.once.enkaz + 10, JSON.stringify(pt));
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
    assert.equal(az.erken.drawImage, 0, JSON.stringify(az.erken)); // parlama (drawImage) yok
    assert.equal(az.kalkis, 0);
  });
  sina('2) az hareket: aeItmeDonusum null, kayıt tutulmaz', () => {
    assert.equal(az.don, null); assert.ok(!az.itme);
  });
  sina('2) az hareket: kare dizisi, halka ve iz kalır; duman tek ve yükselmez', () => {
    assert.equal(az.kare, true);
    assert.equal(az.sayac.iz, 1); assert.equal(az.sayac.patlama, 1);
    assert.equal(az.erken.sayac, 2, JSON.stringify(az.erken)); // halka (stroke) + iz (fill)
    assert.equal(az.duman, 1); assert.equal(az.yuk, 0);
  });
  sina('2) az hareket: bomba uçuşta dönmez, füze ölçeklenmez/yalpalamaz', () => {
    assert.equal(az.rotUcus, 0); assert.equal(az.roketScale, 0);
  });

  sina('sayfada hata yok', () => { assert.deepEqual(hatalar, []); });
} finally {
  await b.close();
  sunucu.close();
}
console.log(sonuclar.join('\n'));
if (sonuclar.some((s) => s.startsWith('✗'))) process.exitCode = 1;
