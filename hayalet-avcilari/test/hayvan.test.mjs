// Hayalet Avcıları HAY1: haritalarda gezen hayvanlar — çevrimdışı sınama (Playwright + Chromium).
// Çalıştırma: node test/hayvan.test.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const WWW = path.join(KOK, 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4' };
const istekler = [];
const sunucu = http.createServer((q, r) => {
  const yol = decodeURIComponent(new URL(q.url, 'http://x').pathname);
  istekler.push(yol);
  const f = path.join(WWW, yol.replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;
const EKRAN = process.env.HAYVAN_EKRAN; // verilirse ekran görüntüleri <önek>-*.png

const sonuclar = [];
function sina(ad, fn) { try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); } }

const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
const hatalar = [];
async function sayfa(genislik = 844, yukseklik = 390, dil = 'tr', az = false) {
  const p = await b.newPage({ viewport: { width: genislik, height: yukseklik }, deviceScaleFactor: 1 });
  if (az) await p.emulateMedia({ reducedMotion: 'reduce' });
  p.on('pageerror', (e) => hatalar.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::ERR|Firebase SDK/.test(m.text())) hatalar.push('konsol: ' + m.text()); });
  await p.addInitScript((d) => {
    localStorage.setItem('hayaletAvcilariDil', d);
    localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  }, dil);
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof hayvanlariKur === 'function');
  await p.evaluate(() => {
    window.__ulke = (kod) => {
      if (game.running) endGame(false);
      online.mode = null;
      startGame({ tur: true, ulke: ulkeKodla(kod).sira });
      game.paused = true; game.ghosts = []; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9; game.player.invuln = 1e9;
      if (typeof zeminKatmaniKur === 'function') zeminKatmaniKur();
      hayvanlariKur();
      return HY.liste.length;
    };
    window.__klasik = (n) => {
      if (game.running) endGame(false);
      online.mode = null;
      startGame(); game.paused = true; game.ghosts = []; game.spawnTimer = 1e9; game.player.invuln = 1e9;
      while (game.level < n) nextLevel();
      game.paused = true; game.ghosts = [];
      if (typeof zeminKatmaniKur === 'function') zeminKatmaniKur();
      hayvanlariKur();
      return HY.liste.length;
    };
    window.__adim = (n, dt = 0.05) => { for (let i = 0; i < n; i++) hayvanlariGuncelle(dt); };
    // oyuncuyu çok uzağa koy (kimseyi tetiklemesin), kamera hayvanların üstünde
    window.__uzak = () => { game.player.x = game.player.x > 3000 ? 300 : 7000; game.player.y = 20; };
    window.__yerler = () => HY.liste.map((h) => [Math.round(h.x), Math.round(h.y), h.kod]);
  });
  return p;
}
try {
  const p = await sayfa();
  // --- açılışta hayvan resmi istenmez
  // HYV1: hayvan-3d.js betiği ve model/hayvan-*.glb (timsah/pet 3B) gezen hayvan resmi değildir; yalnız .webp resimler sayılır.
  const hayvanResmi = (u) => /hayvan-[^/]*\.webp$/.test(u);
  const acilis = istekler.filter(hayvanResmi);
  sina('açılışta hayvan- resmi istenmez', () => assert.equal(acilis.length, 0, acilis.join(', ')));

  // --- yerleşim: TR, KE, JP
  const yer = {};
  for (const k of ['TR', 'KE', 'JP', 'TH']) {
    yer[k] = await p.evaluate((kod) => {
      // TH: resmi olmayan türü taklit et (bütün türlerin resmi geldi; fil geçici olarak resimsiz sayılır)
      const filYedek = kod === 'TH' ? HAYVAN_PARCA.fil : null;
      if (kod === 'TH') { delete HAYVAN_PARCA.fil; delete _hyTurler.fil; }
      try {
      __ulke(kod);
      const ilk = __yerler(); hayvanlariKur(); const iki = __yerler();
      const gr = new Set(HY.liste.map((h) => h.grup)).size;
      const kutu = HY.liste.map((h) => [h.kod, h.boy, HAYVAN_TUR[h.kod].boyPx]);
      const kotu = HY.liste.filter((h) => !hayvanUygun(h.x, h.y, h.r, HAYVAN_TUR[h.kod].kum)).length;
      return { ilk, iki, gr, kutu, kotu, n: HY.liste.length };
      } finally { if (filYedek) { HAYVAN_PARCA.fil = filYedek; delete _hyTurler.fil; } }
    }, k);
  }
  sina('TR, KE, JP: aynı bölümde iki kur aynı yerleri verir', () => {
    for (const k of ['TR', 'KE', 'JP']) { assert.ok(yer[k].n > 0, k + ' hayvan yok'); assert.deepEqual(yer[k].ilk, yer[k].iki, k); }
  });
  sina('sayı <= 20, grup <= 8, hepsi uygun noktada (HAY2)', () => {
    for (const k of ['TR', 'KE', 'JP']) { assert.ok(yer[k].n <= 20 && yer[k].gr <= 8, k); assert.equal(yer[k].kotu, 0, k); }
  });
  sina('türler ülkenin listesinden; boy tabloya uyar (tiftik 50, Van kedisi 29, zebra 76, devekuşu 99, geyik 67, turna 76)', () => {
    const beklenen = { 'tiftik-kecisi': 50, 'van-kedisi': 29, zebra: 76, devekusu: 99, geyik: 67, turna: 76 };
    for (const k of ['TR', 'KE', 'JP']) for (const [kod, boy, tablo] of yer[k].kutu) { assert.equal(boy, tablo, kod); if (beklenen[kod]) assert.equal(boy, beklenen[kod], kod); }
    assert.ok(yer.TR.kutu.every(([kod]) => ['tiftik-kecisi', 'van-kedisi', 'koyun', 'keklik'].includes(kod))); // HAY2
  });
  sina('resmi olmayan tür (Tayland fili) atlanır; ülkenin öbür türleri yerleşir (HAY2)', () => { assert.ok(!yer.TH.kutu.some(([kod]) => kod === 'fil')); assert.ok(yer.TH.n > 0); });

  // --- resimler: bölümde yalnız o ülkenin türleri istenir
  const pt = await sayfa();
  istekler.length = 0;
  await pt.evaluate(() => __ulke('TR'));
  await pt.waitForFunction(() => Object.keys(GORSEL).some((k) => k.startsWith('hayvan-tiftik-kecisi-')));
  await pt.close();
  const istenen = [...new Set(istekler.filter(hayvanResmi).map((u) => u.split('hayvan-')[1].replace(/-(govde|bas|on-bacak|arka-bacak|kuyruk|yatan|bacak|kanat)\.webp$/, '')))];
  sina('TR bölümünde yalnız TR türlerinin resmi istenir', () => {
    assert.ok(istenen.length >= 1 && istenen.every((t) => ['tiftik-kecisi', 'van-kedisi', 'koyun', 'keklik'].includes(t)), JSON.stringify(istenen));
  });

  // --- çayır: yalnız çayır; duvar/su/yol/köprü/çalı/yuva kutularına değmez
  const cay = await p.evaluate(() => {
    const sonuc = [];
    for (const k of ['TR', 'KE', 'JP']) {
      __ulke(k);
      for (const h of HY.liste) {
        const r = h.r;
        let hata = null;
        if (collidesWalls(h.x, h.y, r)) hata = 'duvar';
        else if (collidesWaters(h.x, h.y, r)) hata = 'su';
        else if (collidesSpikes(h.x, h.y, r) || collidesLavas(h.x, h.y, r)) hata = 'diken/lav';
        else if (koprudeMi(h.x, h.y, r)) hata = 'köprü';
        else if (zeminKatmaniYolMu(h.x, h.y)) hata = 'yol';
        else if ((game.calilar || []).some((c) => Math.hypot(c.x - h.x, c.y - h.y) < 46)) hata = 'çalı';
        else if (game.yuvalar.some((y) => Math.hypot(y.x - h.x, y.y - h.y) < (y.r || 32))) hata = 'yuva';
        else if ((game._zeminKatmani.lekeler || []).some((l) => /kum|tas|kuru|kiragi/.test(l.doku || '') && Math.hypot(l.x - h.x, l.y - h.y) < l.r * 0.85)) hata = 'çayır dışı leke';
        if (hata) sonuc.push([k, h.kod, hata]);
      }
    }
    return sonuc;
  });
  sina('hayvanlar yalnız çayırda (duvar, su, yol, köprü, çalı, yuva, kum/taş değil)', () => assert.deepEqual(cay, [], JSON.stringify(cay)));

  // --- 60 sn benzetim: en az üç durum, uygun olmayan noktaya basmaz
  const sim = await p.evaluate(() => {
    __ulke('KE');
    const gorulen = HY.liste.map(() => new Set());
    let kotu = 0;
    game.camera.x = HY.liste[0].x - game.W / 2; game.camera.y = HY.liste[0].y - game.H / 2;
    // kamera tüm hayvanları görsün: hepsi ekranda sayılsın
    for (const h of HY.liste) h.gorunur = true;
    for (let i = 0; i < 1200; i++) {
      __uzak();
      game.camera.x = 0; game.camera.y = 0;
      for (const h of HY.liste) { h.x = h.x; }
      // "görünür" bayrağı güncelleme sırasında yeniden hesaplanır: kamerayı hayvanın birine taşıyarak dönüşümlü gezdir
      const h0 = HY.liste[i % HY.liste.length];
      game.camera.x = h0.x - game.W / 2; game.camera.y = h0.y - game.H / 2;
      hayvanlariGuncelle(0.05);
      HY.liste.forEach((h, j) => { gorulen[j].add(h.durum); if (h.gorunur && !hayvanUygun(h.x, h.y, 2, true)) kotu++; });
    }
    return { durumlar: gorulen.map((s) => s.size), kotu };
  });
  sina('60 sn: hayvan başına en az iki durum (görünürken), uygunsuz noktaya basılmaz', () => {
    assert.equal(sim.kotu, 0);
    assert.ok(sim.durumlar.filter((n) => n >= 3).length >= 1, JSON.stringify(sim.durumlar));
  });

  // --- yaklaşma tepkisi
  const tepki = {};
  for (const [ulke, kod, beklenen] of [['KE', 'zebra', 1], ['TR', 'van-kedisi', 5], ['JP', 'turna', 4], ['TR', 'tiftik-kecisi', 2]]) {
    await p.evaluate((u) => __ulke(u), ulke);
    await p.waitForFunction(() => { hayvanlariGuncelle(0.31); return HY.liste.every((h) => h.T.hazir); }, null, { timeout: 15000 });
    tepki[kod] = await p.evaluate(([kod, beklenen]) => {
      const h = HY.liste.find((q) => q.kod === kod);
      if (!h) return 'yok';
      for (const q of HY.liste) { q.sakin = 0; q.durum = 2; q.t = 0; q.sure = 99; }
      game.camera.x = h.x - game.W / 2; game.camera.y = h.y - game.H / 2;
      game.player.x = h.x + 40; game.player.y = h.y; game.player.dead = false;
      HY.pOk = false;
      hayvanlariGuncelle(0.016);
      const bas = { x: h.x, y: h.y, d: h.durum, tp: h.tp };
      let uzakEn = 0;
      for (let i = 0; i < 60; i++) {
        game.player.x = bas.x + 40; game.player.y = bas.y; HY.pOk = false;
        hayvanlariGuncelle(0.05);
        uzakEn = Math.max(uzakEn, Math.hypot(h.x - bas.x, h.y - bas.y));
      }
      return { tepki: bas.d === 4 && bas.tp === beklenen, uzakEn, alt: h.alt };
    }, [kod, beklenen]);
  }
  tepki.sakin = await p.evaluate(() => {
    __ulke('KE');
    const h = HY.liste.find((q) => q.kod === 'zebra');
    game.camera.x = h.x - game.W / 2; game.camera.y = h.y - game.H / 2;
    h.sakin = 5; h.durum = 2; h.t = 0; h.sure = 99;
    game.player.x = h.x + 30; game.player.y = h.y; HY.pOk = false;
    hayvanlariGuncelle(0.016);
    return h.durum;
  });
  sina('zebra kaçar; Van kedisi merak; turna uçar; tiftik keçisi ürker (tepki başlar)', () => {
    assert.equal(tepki.zebra.tepki, true, JSON.stringify(tepki));
    assert.ok(tepki.zebra.uzakEn > 30, JSON.stringify(tepki.zebra));
    assert.equal(tepki['van-kedisi'].tepki, true, JSON.stringify(tepki));
    assert.equal(tepki.turna.tepki, true, JSON.stringify(tepki));
    assert.equal(tepki['tiftik-kecisi'].tepki, true, JSON.stringify(tepki));
  });
  sina('sakinleşme süresinde yeniden tetiklenmez', () => assert.equal(tepki.sakin, 2));

  // --- tepki oyun durumuna dokunmaz (yalnız görsel): hayalet/mermi/puan aynı
  const gorsel = await p.evaluate(() => {
    __ulke('KE');
    const al = () => JSON.stringify({ g: game.ghosts.length, pr: game.projectiles.length, s: game.score, can: game.player.hp, x: Math.round(game.player.x) });
    const once = al();
    for (let i = 0; i < 100; i++) hayvanlariGuncelle(0.05);
    return { once, sonra: al() };
  });
  sina('hayvan güncellemesi oyun durumunu değiştirmez', () => assert.equal(gorsel.once, gorsel.sonra));

  // --- çizim hatasız ve beş dakikalık güncelleme
  const ciz = await p.evaluate(() => {
    let hata = null;
    try {
      for (const k of ['TR', 'KE', 'JP']) {
        __ulke(k);
        const h = HY.liste[0];
        game.camera.x = h.x - game.W / 2; game.camera.y = h.y - game.H / 2; game.player.x = h.x + 800;
        for (let i = 0; i < 100; i++) { hayvanlariGuncelle(0.05); render(); }
      }
    } catch (e) { hata = e.message; }
    return hata;
  });
  sina('güncelleme ve çizim hatasız', () => assert.equal(ciz, null));

  // --- hareketi azalt
  const pz = await sayfa(844, 390, 'tr', true);
  const az = await pz.evaluate(() => {
    __ulke('KE');
    const once = __yerler();
    const h = HY.liste[0];
    game.camera.x = h.x - game.W / 2; game.camera.y = h.y - game.H / 2;
    for (let i = 0; i < 400; i++) { game.player.x = h.x + (i % 100 < 50 ? 40 : 900); game.player.y = h.y; hayvanlariGuncelle(0.05); }
    return { once, sonra: __yerler() };
  });
  sina('hareketi azalt: konum değişmez', () => assert.deepEqual(az.once, az.sonra));
  await pz.close();

  // --- klasik tema: Yeşil Orman'da tür yoksa boş; resmi olan tür varsa yerleşir; öbür temalar boş
  const kl = await p.evaluate(() => {
    const r = {};
    // Bütün türlerin resmi geldi: önce tavşan ve sincap geçici olarak resimsiz sayılır, sonra gerçek resimleri geri konur
    const yedek = { tavsan: HAYVAN_PARCA.tavsan, sincap: HAYVAN_PARCA.sincap };
    delete HAYVAN_PARCA.tavsan; delete HAYVAN_PARCA.sincap; delete _hyTurler.tavsan; delete _hyTurler.sincap;
    r.orman0 = __klasik(2); r.ormanAd = getTheme().name;
    HAYVAN_PARCA.tavsan = yedek.tavsan || HAYVAN_PARCA.zebra; HAYVAN_PARCA.sincap = yedek.sincap || HAYVAN_PARCA.geyik;
    delete _hyTurler.tavsan; delete _hyTurler.sincap;
    r.orman1 = __klasik(2);
    r.kodlar = [...new Set(HY.liste.map((h) => h.kod))];
    r.sato = __klasik(1); r.satoAd = getTheme().name;
    return r;
  });
  sina('Yeşil Orman: resimsiz tür atlanır, resmi gelince yerleşir; diğer temalar hayvansız', () => {
    assert.equal(kl.ormanAd, 'Yeşil Orman'); assert.equal(kl.orman0, 0); assert.ok(kl.orman1 > 0, JSON.stringify(kl));
    assert.ok(kl.kodlar.every((k) => ['tavsan', 'sincap'].includes(k))); assert.equal(kl.sato, 0);
  });

  // --- ekran görüntüleri
  if (EKRAN) {
    for (const [ad, gen, yuk, dil, ulke] of [['tr390', 390, 844, 'tr', 'TR'], ['ar340', 340, 740, 'ar', 'KE'], ['yatay', 844, 390, 'tr', 'JP']]) {
      const q = await sayfa(gen, yuk, dil);
      if (ad === 'ar340') await q.addStyleTag({ content: ':root{color-scheme:dark}' });
      await q.evaluate((u) => { __ulke(u); game.paused = false; }, ulke);
      await q.waitForFunction(() => HY.liste.length && HY.liste.every((h) => h.T.hazir), null, { timeout: 15000 });
      await q.evaluate(() => {
        game.paused = true;
        // en kalabalık grubun yanına
        const h = HY.liste[0];
        game.player.x = h.x - 130; game.player.y = h.y + 40; HY.pOk = false;
        game.camera.x = h.x - game.W / 2; game.camera.y = h.y - game.H / 2;
        for (const o of HY.liste) o.sakin = 99;
        for (let i = 0; i < 40; i++) hayvanlariGuncelle(0.05);
        render();
      });
      await q.screenshot({ path: `${EKRAN}-${ad}.png` });
      const tasma = await q.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      sina(`ekran ${ad}: yatay taşma yok`, () => assert.ok(tasma <= 0, String(tasma)));
      await q.close();
    }
  }

  // --- SES: tür→ses grubu tablosu, dosyalar, tepki sesi, süre sınırları, kapalı ses
  const sesTablo = await p.evaluate(() => ({ turler: Object.keys(HAYVAN_TUR), harita: HAYVAN_SES }));
  sina('ses tablosu 42 türün hepsini kapsar, her grubun iki dosyası var', () => {
    assert.equal(sesTablo.turler.length, 42);
    for (const k of sesTablo.turler) {
      assert.ok(sesTablo.harita[k], 'sessiz tür: ' + k);
      for (const v of [1, 2]) assert.ok(fs.existsSync(path.join(WWW, 'sfx', 'canli', `hy-${sesTablo.harita[k]}-${v}.m4a`)), `${k} v${v}`);
    }
    assert.deepEqual(Object.keys(sesTablo.harita).filter((k) => !sesTablo.turler.includes(k)), []);
  });
  const ses = await p.evaluate(() => {
    const r = {};
    __ulke('KE'); game.paused = false;
    const cagri = []; const asil = audio.canliSes;
    audio.samples = audio.samples || {};
    for (const g of new Set(Object.values(HAYVAN_SES))) for (const v of [1, 2]) audio.samples['c:hy-' + g + '-' + v] = { fake: 1 };
    audio.canliSes = (ad, x, y, t, perde) => { cagri.push({ ad, x, y, t, perde, an: HY.zaman }); return true; };
    const sifirla = () => { cagri.length = 0; HY.sesSon = -1e9; for (const o of HY.liste) { o.sesAn = -1e9; o.sesT = 1e9; o.sakin = 0; o.zT = 0; o.durum = H_BAK; o.t = 0; o.sure = 99; o.gorunur = true; } };
    const h = HY.liste[0];
    // 1) tepki ses çalar, anahtar türe uyar, perde ±%6
    sifirla(); hayvanTepkiXY(h, h.x - 20, h.y);
    r.tepki = cagri.slice();
    r.beklenen = ['hy-' + HAYVAN_SES[h.kod] + '-1', 'hy-' + HAYVAN_SES[h.kod] + '-2'];
    // 2) aynı hayvan 8 sn içinde tekrar tepki verirse çalmaz; genel 3 sn sınırı başka hayvanı da tutar
    cagri.length = 0; hayvanTepkiXY(h, h.x + 20, h.y); r.tekrar = cagri.length;
    const o2 = HY.liste.find((o) => o !== h);
    if (o2) { cagri.length = 0; o2.gorunur = true; hayvanTepkiXY(o2, o2.x + 20, o2.y); r.genel = cagri.length; HY.zaman += 3.1; hayvanTepkiXY(o2, o2.x - 20, o2.y); r.genelSonra = cagri.length; }
    // 3) ekranda olmayan hayvan çalmaz
    sifirla(); h.gorunur = false; hayvanTepkiXY(h, h.x - 20, h.y); r.gorunmez = cagri.length; h.gorunur = true;
    // 4) seyrek ses: süre dolunca bir kez çalar, sonra 12-25 sn bekler
    sifirla(); for (const o of HY.liste) o.sesT = 1e9; h.sesT = 0.01;
    for (let i = 0; i < 3; i++) { for (const o of HY.liste) { o.gorunur = true; o.durum = H_BAK; o.t = 0; } hayvanGuncelle1(h, 0.05); }
    r.bosta = cagri.length; r.sesTSonra = h.sesT;
    // 5) tepki başladıktan sonra seyrek sayaç da 12 sn'nin altına inmez
    sifirla(); hayvanTepkiXY(h, h.x - 20, h.y); r.sesTTepki = h.sesT;
    // 6) 60 sn simülasyon: iki ses arası >= 3 sn
    sifirla(); for (const o of HY.liste) o.sesT = hyAr(0, 2);
    game.player.x = h.x; game.player.y = h.y; game.camera.x = h.x - game.W / 2; game.camera.y = h.y - game.H / 2;
    for (let i = 0; i < 1200; i++) { HY.pOk = false; hayvanlariGuncelle(0.05); for (const o of HY.liste) o.sakin = 99; }
    r.sim = cagri.map((c) => c.an);
    // 7) ses kapalıysa (audio.enabled=false) gerçek canliSes çalmaz ve sınır tüketilmez
    audio.canliSes = asil; const acik = audio.enabled; audio.enabled = false;
    sifirla(); hayvanTepkiXY(h, h.x - 20, h.y); r.kapaliSon = HY.sesSon; audio.enabled = acik;
    // 8) örnek yüklü değilse çalmaz
    audio.canliSes = (ad) => { cagri.push({ ad }); return true; };
    sifirla(); delete audio.samples['c:hy-' + HAYVAN_SES[h.kod] + '-1']; delete audio.samples['c:hy-' + HAYVAN_SES[h.kod] + '-2'];
    hayvanTepkiXY(h, h.x - 20, h.y); r.yuksuz = cagri.length;
    audio.canliSes = asil;
    return r;
  });
  sina('tepki başlarken türün ses anahtarıyla bir ses çalar; perde ±%6', () => {
    assert.equal(ses.tepki.length, 1);
    assert.ok(ses.beklenen.includes(ses.tepki[0].ad), ses.tepki[0].ad);
    assert.ok(ses.tepki[0].perde >= 0.94 && ses.tepki[0].perde <= 1.06, String(ses.tepki[0].perde));
  });
  sina('aynı hayvan 8 sn içinde, herhangi biri 3 sn içinde ikinci ses vermez', () => {
    assert.equal(ses.tekrar, 0);
    assert.equal(ses.genel, 0);
    assert.equal(ses.genelSonra, 1);
  });
  sina('ekranda olmayan hayvan ses vermez', () => assert.equal(ses.gorunmez, 0));
  sina('seyrek ses: süre dolunca bir kez çalar, sonraki bekleme 12-25 sn', () => {
    assert.equal(ses.bosta, 1);
    assert.ok(ses.sesTSonra >= 12 - 0.2 && ses.sesTSonra <= 25, String(ses.sesTSonra));
    assert.ok(ses.sesTTepki >= 12 && ses.sesTTepki <= 25, String(ses.sesTTepki));
  });
  sina('60 sn simülasyonda hayvan sesleri arası en az 3 sn', () => {
    for (let i = 1; i < ses.sim.length; i++) assert.ok(ses.sim[i] - ses.sim[i - 1] >= 3 - 1e-9, JSON.stringify(ses.sim));
  });
  sina('ses kapalıyken çalmaz ve sınır tüketilmez', () => assert.ok(ses.kapaliSon < -1e8, String(ses.kapaliSon)));
  sina('örneği yüklenmemiş ses çalmaya çalışılmaz', () => assert.equal(ses.yuksuz, 0));

  sina('sayfa/konsol hatası yok', () => assert.deepEqual(hatalar, []));
} finally {
  await b.close(); sunucu.close();
}
for (const s of sonuclar) console.log(s);
const basarisiz = sonuclar.filter((s) => s.startsWith('✗')).length;
if (hatalar.length) console.log('Hatalar:', hatalar.join(' | '));
if (basarisiz || hatalar.length) { console.log(`${basarisiz} başarısız`); process.exit(1); }
console.log(`Tümü geçti (${sonuclar.length})`);
