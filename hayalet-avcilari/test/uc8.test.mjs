// Hayalet Avcıları UC8: kendiliğinden kapanmış 3D'nin yeniden açılması ve ısınmanın yavaşlık sayılmaması.
// UC3K'dan beri 3D yalnız oyuncunun Ayarlar düğmesiyle kapanır (ayar3dKaynak "oyuncu"); kaynağı bilinmeyen ayar3d:false
// açılır, yavaşlık 3D'yi kapatmaz, hafif kipe geçirir. Çalıştırma: node test/uc8.test.mjs (Playwright + Chromium; SwiftShader)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4' };
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;
const SAVE = 'hayaletAvcilariSave_v1';
const sonuclar = [];
function sina(ad, fn) {
  try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); }
}
const CHROMIUM = process.env.CHROMIUM || '/opt/pw-browsers/chromium';

async function sayfaAc(b, kayit) {
  const hatalar = [];
  const p = await b.newPage({ viewport: { width: 844, height: 390 } });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(({ save, anahtar }) => {
    localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariCanliBen', '0'); /* AKI2: pişmiş sprite yolu ölçülür */
    localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
    if (save && !localStorage.getItem(anahtar)) localStorage.setItem(anahtar, JSON.stringify(save));
  }, { save: kayit || null, anahtar: SAVE });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && !!window.UcAvci);
  return { p, hatalar };
}

const b = await chromium.launch({ executablePath: CHROMIUM, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  // a) ayar3d:false, kaynağı yok (eski sürümün başarım koruması yazmış olabilir) → açılışta yeniden açılır
  const A = await sayfaAc(b, { ayar3d: false });
  await A.p.waitForFunction(() => window.UcAvci.hazir === true, null, { timeout: 15000 });
  const aDurus = await A.p.evaluate((anahtar) => {
    const kayit = JSON.parse(localStorage.getItem(anahtar));
    return { sav: save.ayar3d, kaynak: save.ayar3dKaynak, kayit3d: kayit.ayar3d };
  }, SAVE);
  await A.p.evaluate(() => { startGame(); game.player.invuln = 1e9; });
  await A.p.waitForTimeout(400);
  const aOyun = await A.p.evaluate(() => ({ hazir: UcAvci.hazir, destek: UcAvci.destek() }));
  sina('a) kaynağı bilinmeyen ayar3d:false yeniden açılır (save ve kayıt true, kaynak oyuncu değil)', () => {
    assert.equal(aDurus.sav, true);
    assert.notEqual(aDurus.kaynak, 'oyuncu');
    assert.equal(aDurus.kayit3d, true);
  });
  sina('a) oyun başlayınca 3D yine çizer (UcAvci.hazir true)', () => {
    assert.equal(aOyun.hazir, true);
    assert.equal(aOyun.destek, true);
  });
  sina('a) sayfa hatası yok', () => { assert.deepEqual(A.hatalar, []); });

  // b) GL4: kapatma ayarı kaldırıldı; oyuncunun eskiden kapattığı kayıt (ayar3dKaynak "oyuncu") da açılır
  await A.p.evaluate((anahtar) => {
    const kayit = JSON.parse(localStorage.getItem(anahtar));
    kayit.ayar3d = false; kayit.ayar3dKaynak = 'oyuncu';
    localStorage.setItem(anahtar, JSON.stringify(kayit));
  }, SAVE);
  await A.p.reload({ waitUntil: 'load' });
  await A.p.waitForFunction(() => !!window.UcAvci && window.UcAvci.hazir === true, null, { timeout: 15000 });
  const bDurus = await A.p.evaluate((anahtar) => {
    const kayit = JSON.parse(localStorage.getItem(anahtar));
    return { sav: save.ayar3d, kaynak: save.ayar3dKaynak, kayit3d: kayit.ayar3d, kayitKaynak: kayit.ayar3dKaynak };
  }, SAVE);
  await A.p.evaluate(() => startGame());
  await A.p.waitForTimeout(300);
  const bOyun = await A.p.evaluate(() => ({ hazir: UcAvci.hazir, destek: UcAvci.destek() }));
  sina('b) GL4: oyuncunun eskiden kapattığı 3D de açılır (save ve kayıt true, kaynak sıfır)', () => {
    assert.equal(bDurus.sav, true);
    assert.notEqual(bDurus.kaynak, 'oyuncu');
    assert.equal(bDurus.kayit3d, true);
    assert.equal(bOyun.hazir, true);
    assert.equal(bOyun.destek, true);
  });
  sina('b) sayfa hatası yok', () => { assert.deepEqual(A.hatalar, []); });

  // c) Isınma sürerken yavaş kareler hafif kipe bile geçirmez; 20 sn sonra hafif kipe geçirir (3D kapanmaz, olay yok)
  const C = await sayfaAc(b, null);
  await C.p.waitForFunction(() => window.UcAvci.hazir === true, null, { timeout: 15000 });
  // NML2: MSH5'ten beri ısınma kuyruğu Meshy modeli gelmeden kurulmaz (avciModelHazir); önce model beklenir
  await C.p.waitForFunction(() => !!window.UcAvci._test.modelSay('kinkin', 0, ''), null, { timeout: 30000 });
  const c = await C.p.evaluate(() => {
    let olay = 0;
    window.addEventListener('uc-avci-yavas', () => { olay++; });
    const cv = document.createElement('canvas'); cv.width = 200; cv.height = 240;
    const ctx = cv.getContext('2d');
    // Benzersiz silah anahtarı: önbellekte yok → ısınma kuyruğu kesin dolar.
    UcAvci.ciz(ctx, { charKey: 'kinkin', costumeIdx: 0, gunKey: 'uc8-test', x: 100, y: 140, size: 80, aci: 0, kimlik: 'ben' });
    const kalan0 = UcAvci._sayac().isinmaKalan;
    // DNT-D-4: yavaşlık yalnız oyun sürerken ölçülür; döngü başlatılmadan oyun karesi benzetilir (sonda geri alınır)
    const run0 = game.running, yuk0 = game._yukle;
    game.running = true; game._yukle = null;
    for (let i = 0; i < 30; i++) { UcAvci.sureEkle(30); UcAvci.kareBitti(60); }
    const isinmaSonrasi = { hazir: UcAvci.hazir, destek: UcAvci.destek(), hafif: UcAvci._sayac().hafif };
    UcAvci._test.ilkOyunCiz(performance.now() - 21000);
    for (let i = 0; i < 30; i++) { UcAvci.sureEkle(30); UcAvci.kareBitti(60); }
    game.running = run0; game._yukle = yuk0;
    return { kalan0, isinmaSonrasi, hazir: UcAvci.hazir, destek: UcAvci.destek(), hafif: UcAvci._sayac().hafif, sav: save.ayar3d, olay };
  });
  sina('c) ısınma kuyruğu doluyken yavaş kareler 3D\'yi kapatmaz, hafif kipe de geçirmez', () => {
    assert.ok(c.kalan0 > 0, `kuyruk=${c.kalan0}`);
    assert.equal(c.isinmaSonrasi.hazir, true);
    assert.equal(c.isinmaSonrasi.destek, true);
    assert.equal(c.isinmaSonrasi.hafif, false);
  });
  sina('c) 20 sn sonra aynı yavaş kareler hafif kipe geçirir; 3D açık, save.ayar3d true, olay yok', () => {
    assert.equal(c.hazir, true);
    assert.equal(c.destek, true);
    assert.equal(c.hafif, true);
    assert.equal(c.sav, true);
    assert.equal(c.olay, 0);
  });
  sina('c) sayfa hatası yok', () => { assert.deepEqual(C.hatalar, []); });
} catch (e) {
  sonuclar.push(`✗ akış yarıda kaldı: ${e.message.split('\n')[0]}`);
} finally {
  await b.close();
  sunucu.close();
}
sonuclar.forEach((s) => console.log(s));
const kalan = sonuclar.filter((s) => s.startsWith('✗'));
assert.equal(kalan.length, 0, `${kalan.length} sınama başarısız`);
console.log(`TAMAM: ${sonuclar.length} sınama`);
