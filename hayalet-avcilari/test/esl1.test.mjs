// Hayalet Avcıları — ESL1: otomatik bulut kayıt eşitlemesi.
// Çalıştırma: node test/esl1.test.mjs   (PLAYWRIGHT_MODULE ve CHROMIUM ortam değişkenleri)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';
const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const WWW = path.join(KOK, 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4', '.glb': 'model/gltf-binary' };
const sonuclar = [];
async function sina(ad, fn) { try { await fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); } }
const sunucu = http.createServer((req, res) => {
  let u = decodeURIComponent(req.url.split('?')[0]);
  if (u === '/') u = '/index.html';
  const dosya = path.join(WWW, u);
  if (!dosya.startsWith(WWW)) { res.writeHead(403); res.end(); return; }
  fs.readFile(dosya, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'Content-Type': TUR[path.extname(dosya)] || 'application/octet-stream' }); res.end(d); });
});
await new Promise((r) => sunucu.listen(0, '127.0.0.1', r));
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined });

const BULUT = {};
let yazmaSayisi = 0;
const tumSayfalar = [];

async function bekle(kosul, ms) {
  const bitis = Date.now() + ms;
  while (Date.now() < bitis) {
    if (await kosul()) return true;
    await new Promise((r) => setTimeout(r, 50));
  }
  return false;
}

function govdeBul(kaynak, ad) {
  const i = kaynak.indexOf('function ' + ad);
  if (i < 0) return '';
  const j = kaynak.indexOf('{', i);
  if (j < 0) return '';
  let derinlik = 0;
  for (let k = j; k < kaynak.length; k++) {
    const c = kaynak[k];
    if (c === '{') derinlik++;
    else if (c === '}') {
      derinlik--;
      if (derinlik === 0) return kaynak.slice(j + 1, k);
    }
  }
  return '';
}

async function sayfaAc(onceKayit, esitleme) {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  const p = await ctx.newPage();
  const hatalar = [];
  p.on('pageerror', (e) => hatalar.push(e.stack || e.message));
  await p.addInitScript(({ onceKayit, esitleme }) => {
    localStorage.setItem('hayaletAvcilariDil', 'tr');
    localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
    if (onceKayit !== undefined && onceKayit !== null) {
      localStorage.setItem('hayaletAvcilariSave_v1', JSON.stringify(onceKayit));
    }
    if (esitleme !== undefined && esitleme !== null) {
      localStorage.setItem('hayaletAvcilariBulutEsitleme', JSON.stringify(esitleme));
    }
  }, { onceKayit, esitleme });
  await ctx.exposeFunction('__bulutOku', (uid) => BULUT[uid] ? JSON.parse(JSON.stringify(BULUT[uid])) : null);
  await ctx.exposeFunction('__bulutYaz', (uid, payload) => {
    BULUT[uid] = { save: payload.save, updatedAt: payload.updatedAt };
    yazmaSayisi++;
    return true;
  });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick|workers\.dev|oyundar\.net/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof BulutKayit === 'object' && typeof persistSave === 'function' && typeof save === 'object');
  const kayit = { p, ctx, hatalar };
  tumSayfalar.push(kayit);
  return kayit;
}

async function bagla(p, uid = 'u1') {
  await p.evaluate((uid) => {
    BulutKayit._arka = {
      oku: (u) => window.__bulutOku(u),
      yaz: (u, pl) => window.__bulutYaz(u, pl),
      dinle: () => () => {}
    };
    BulutKayit._kullanici = () => ({ uid, isAnonymous: false });
    BulutKayit.oturumDegisti({ uid, isAnonymous: false });
  }, uid);
  try {
    await p.waitForFunction(() => BulutKayit.hazir === true, null, { timeout: 1500 });
  } catch (_) {}
  await p.waitForTimeout(300);
}

await sina('a) karar tablosu', async () => {
  const P = await sayfaAc();
  const r = await P.p.evaluate(() => {
    const B = BulutKayit;
    const dolu = { para: 500, elmas: 7, highestLevel: 5, playerName: 'Deneme', soundEnabled: true };
    const bos = {};
    const bulutDolu = { save: dolu, updatedAt: 100 };
    const bulutBos = { save: {}, updatedAt: 100 };
    const uid = 'u1';
    const ozDolu = B.ozet(dolu);
    const c = {};
    c.a1 = B.karar({ yerel: bos, bulut: null, esitleme: {}, uid });
    c.a2 = B.karar({ yerel: dolu, bulut: null, esitleme: {}, uid });
    c.b1 = B.karar({ yerel: bos, bulut: bulutDolu, esitleme: {}, uid });
    c.b2 = B.karar({ yerel: dolu, bulut: { save: dolu, updatedAt: 100 }, esitleme: {}, uid });
    c.b3 = B.karar({ yerel: dolu, bulut: bulutBos, esitleme: {}, uid });
    c.b4 = B.karar({ yerel: dolu, bulut: { save: { para: 1 }, updatedAt: 100 }, esitleme: {}, uid });
    c.c1 = B.karar({ yerel: dolu, bulut: { save: { para: 1 }, updatedAt: 200 }, esitleme: { uid, son: 100, oz: ozDolu }, uid });
    c.c2 = B.karar({ yerel: dolu, bulut: { save: { para: 1 }, updatedAt: 100 }, esitleme: { uid, son: 100, oz: ozDolu }, uid });
    c.d1 = B.karar({ yerel: dolu, bulut: { save: { para: 1 }, updatedAt: 100 }, esitleme: { uid, son: 200, oz: 'farkli' }, uid });
    c.e1 = B.karar({ yerel: { ...dolu, guncellenme: 400 }, bulut: { save: { para: 1 }, updatedAt: 300 }, esitleme: { uid, son: 100, oz: 'farkli' }, uid });
    c.e2 = B.karar({ yerel: { ...dolu, guncellenme: 200 }, bulut: { save: { para: 1 }, updatedAt: 300 }, esitleme: { uid, son: 100, oz: 'farkli' }, uid });
    c.f1 = B.karar({ yerel: bos, bulut: bulutDolu, esitleme: { uid, son: 200, oz: 'farkli' }, uid });
    return c;
  });
  assert.equal(r.a1, 'bekle');
  assert.equal(r.a2, 'yaz');
  assert.equal(r.b1, 'cek');
  assert.equal(r.b2, 'cek');
  assert.equal(r.b3, 'yaz');
  assert.equal(r.b4, 'sor');
  assert.equal(r.c1, 'cek');
  assert.equal(r.c2, 'bekle');
  assert.equal(r.d1, 'yaz');
  assert.equal(r.e1, 'yaz');
  assert.equal(r.e2, 'cek');
  assert.equal(r.f1, 'cek');
  await P.ctx.close();
});

let A;
let B;
await sina('b) İlk cihaz yükler', async () => {
  A = await sayfaAc({ para: 500, elmas: 7, highestLevel: 5, playerName: 'Deneme', soundEnabled: true });
  await bagla(A.p);
  const ok = await bekle(() => BULUT.u1 && JSON.parse(BULUT.u1.save).para === 500, 3000);
  assert.ok(ok, 'bulut kaydı oluşmadı');
  assert.equal(JSON.parse(BULUT.u1.save).para, 500);
  assert.equal(typeof BULUT.u1.updatedAt, 'number');
});

await sina('c) İkinci cihaz çeker', async () => {
  B = await sayfaAc();
  await bagla(B.p);
  await B.p.waitForFunction(() => save.para === 500 && save.highestLevel === 5);
  await B.p.waitForFunction(() => {
    const el = document.querySelector('#toast');
    return el && el.textContent.includes('☁ En son kaydın yüklendi');
  }, null, { timeout: 3000 });
});

await sina('d) Gecikmeli otomatik yazma', async () => {
  await A.p.evaluate(() => { save.para = 900; persistSave(); });
  await A.p.waitForTimeout(1000);
  assert.equal(JSON.parse(BULUT.u1.save).para, 500);
  const ok = await bekle(() => BULUT.u1 && JSON.parse(BULUT.u1.save).para === 900, 5000);
  assert.ok(ok, 'bulut 900 olmadı');
});

await sina('e) Öbür cihaz güncellenir', async () => {
  await B.p.evaluate(async () => { await BulutKayit.esitle('one'); });
  await B.p.waitForFunction(() => save.para === 900);
});

await sina('f) Cihaz alanları korunur', async () => {
  await B.p.evaluate((updatedAt) => {
    save.soundEnabled = false;
    persistSave();
    BulutKayit.isaretle('u1', updatedAt);
  }, BULUT.u1.updatedAt);
  await A.p.evaluate(() => {
    save.para = 1000;
    persistSave();
    BulutKayit.hemenYaz();
  });
  const ok = await bekle(() => BULUT.u1 && JSON.parse(BULUT.u1.save).para === 1000, 5000);
  assert.ok(ok, 'bulut 1000 olmadı');
  await B.p.evaluate(async () => { await BulutKayit.esitle('one'); });
  await B.p.waitForFunction(() => save.para === 1000 && save.soundEnabled === false);
});

await sina('g) En yeni kazanır (çakışma)', async () => {
  await B.p.evaluate(() => { save.para = 1500; persistSave(); });
  await B.p.evaluate(async () => { await BulutKayit.esitle('one'); });
  const ok = await bekle(() => BULUT.u1 && JSON.parse(BULUT.u1.save).para === 1500, 5000);
  assert.ok(ok, 'bulut 1500 olmadı');
  await A.p.evaluate(async () => { await BulutKayit.esitle('one'); });
  await A.p.waitForFunction(() => save.para === 1500);
});

await sina('h) Oyun sırasında ertelenir', async () => {
  await B.p.evaluate(() => { game.running = true; });
  await A.p.evaluate(() => {
    save.para = 2000;
    persistSave();
    BulutKayit.hemenYaz();
  });
  const ok = await bekle(() => BULUT.u1 && JSON.parse(BULUT.u1.save).para === 2000, 5000);
  assert.ok(ok, 'bulut 2000 olmadı');
  await B.p.evaluate(async () => { await BulutKayit.esitle('one'); });
  await B.p.waitForFunction(() => save.para === 1500 && BulutKayit.ertelendi === true && BulutKayit.durum === 'ertelendi');
  await B.p.evaluate(() => { game.running = false; });
  await B.p.waitForFunction(() => save.para === 2000, null, { timeout: 7000 });
});

await sina('i) Farklı kayıtta soru', async () => {
  const D = await sayfaAc({ para: 50, highestLevel: 2, playerName: 'Diger' });
  await bagla(D.p);
  await D.p.waitForSelector('.oyun-onay', { state: 'visible', timeout: 5000 });
  const metin = await D.p.locator('.oyun-onay').textContent();
  assert.ok(metin.includes('bulut kaydı'), 'onay metni bulut kaydı içermiyor');
  await D.p.locator('.oyun-onay .btn-play').click();
  const bulutPara = JSON.parse(BULUT.u1.save).para;
  await D.p.waitForFunction((p) => save.para === p, bulutPara);
  await D.ctx.close();
});

await sina('j) Boş kayıt buluta yazılmaz', async () => {
  const oncekiYazma = yazmaSayisi;
  const E = await sayfaAc(undefined, { uid: 'u1', son: 1, oz: 'x' });
  await bagla(E.p);
  await E.p.waitForFunction(() => save.para === 2000);
  assert.equal(JSON.parse(BULUT.u1.save).para, 2000);
  assert.equal(yazmaSayisi, oncekiYazma);
  await E.ctx.close();
});

await sina('k) Durum satırı', async () => {
  await A.p.evaluate(() => {
    try { showScreen('screen-account'); } catch (_) {}
    BulutKayit.durumGuncelle();
  });
  await A.p.waitForFunction(() => {
    const el = document.querySelector('#bulut-durum');
    return el && el.textContent.startsWith('☁ Otomatik eşitleme açık');
  }, null, { timeout: 3000 });
});

await sina('l) Kaynak dosya denetimleri', async () => {
  const bulutJs = fs.readFileSync(path.join(WWW, 'bulut-kayit.js'), 'utf8');
  assert.ok(!bulutJs.includes('Math.random'), 'bulut-kayit.js Math.random içeriyor');
  const indexHtml = fs.readFileSync(path.join(WWW, 'index.html'), 'utf8');
  const iGame = indexHtml.indexOf('game.js');
  const iBulut = indexHtml.indexOf('bulut-kayit.js');
  assert.ok(iGame >= 0, 'index.html game.js içermiyor');
  assert.ok(iBulut >= 0, 'index.html bulut-kayit.js içermiyor');
  assert.ok(iBulut > iGame, 'bulut-kayit.js game.js sonrasında değil');
  const gameJs = fs.readFileSync(path.join(WWW, 'game.js'), 'utf8');
  const govde = govdeBul(gameJs, 'persistSave');
  assert.ok(govde.includes('BulutKayit.kaydedildi'), 'persistSave içinde BulutKayit.kaydedildi yok');
});

await sina('m) Hiçbir sayfada sayfa hatası yok', async () => {
  const hatalar = tumSayfalar.flatMap((s) => s.hatalar);
  assert.deepEqual(hatalar, []);
});

for (const s of tumSayfalar) {
  try { await s.ctx.close(); } catch (_) {}
}
for (const s of sonuclar) console.log(s);
await b.close();
sunucu.close();
const bas = sonuclar.filter(s => s.startsWith('✗')).length;
console.log(`esl1: ${sonuclar.length - bas}/${sonuclar.length}`);
if (bas) process.exit(1);
