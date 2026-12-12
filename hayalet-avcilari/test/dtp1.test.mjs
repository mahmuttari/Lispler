// Hayalet Avcıları — DTP1: karakter detay panelindeki önizleme kartlar gibi pozlu (envanter silahı takılıysa silahlı eski görünüm).
// Çalıştırma: node test/dtp1.test.mjs   (PLAYWRIGHT_MODULE ve CHROMIUM ortam değişkenleri)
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
async function sayfaAc() {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  const p = await ctx.newPage();
  const hatalar = [];
  p.on('pageerror', (e) => hatalar.push(e.stack || e.message));
  await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick|workers\.dev|oyundar\.net/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof karakterDetayAc === 'function' && typeof drawCharacter === 'function' && typeof showScreen === 'function');
  // drawCharacter çağrılarından yalnız detay paneli tuvalindekileri kaydet
  await p.evaluate(() => {
    window.__detay = [];
    const asil = window.drawCharacter;
    window.drawCharacter = function (...a) {
      const c = a[0] && a[0].canvas;
      if (c && c.closest && c.closest('.char-detay-onizleme')) window.__detay.push({ key: a[1], geri: a[9], silah: a[10], ozel: a[14] });
      return asil.apply(this, a);
    };
  });
  return { p, ctx, hatalar };
}

await sina('a) kaynak: detay paneli poz:true & silah:true, gorsel.js pozlu mantığı, kart çağrısı hâlâ pozlu', async () => {
  const game = fs.readFileSync(path.join(WWW, 'game.js'), 'utf8');
  const gorsel = fs.readFileSync(path.join(WWW, 'gorsel.js'), 'utf8');
  const detaySatir = game.split('\n').find((l) => l.includes('.char-detay-onizleme') && l.includes('canliOnizleme'));
  assert.ok(detaySatir, 'game.js: .char-detay-onizleme canliOnizleme satırı bulunamadı');
  assert.ok(/poz\s*:\s*true/.test(detaySatir), 'detay satırında poz: true yok');
  assert.ok(/silah\s*:\s*true/.test(detaySatir), 'detay satırında silah: true yok');
  assert.ok(detaySatir.includes('DTP1'), 'detay satırında DTP1 yok');
  assert.ok(gorsel.includes('const pozlu = o.poz && !silah'), 'gorsel.js: pozlu tanımı yok');
  assert.ok(gorsel.includes('pozlu ? "poz" : null'), 'gorsel.js: pozlu ? "poz" : null yok');
  const kartSatir = game.split('\n').find((l) => l.includes('canliOnizleme') && l.includes('yalniz3d: true')); // kart çağrısı game.js'te
  assert.ok(kartSatir, 'game.js: kart canliOnizleme satırı (yalniz3d: true) bulunamadı');
  assert.ok(/poz\s*:\s*true/.test(kartSatir), 'kart satırında poz: true yok');
  assert.ok(/atis\s*:\s*false/.test(kartSatir), 'kart satırında atis: false yok');
});

await sina('b) silah takılı değil: detay önizleme pozlu, silahsız, geri tepme yok', async () => {
  const { p, ctx, hatalar } = await sayfaAc();
  try {
    await p.evaluate(() => { save.equippedGun = ""; showScreen("screen-characters"); karakterDetayAc("gul"); });
    await p.waitForFunction(() => window.__detay.length >= 3, null, { timeout: 15000 });
    const son = await p.evaluate(() => window.__detay.slice(-3));
    for (const k of son) {
      assert.equal(k.key, 'gul', 'key gul değil');
      assert.equal(k.ozel, 'poz', 'ozel "poz" değil');
      assert.ok(!k.silah, 'silah boş değil');
      assert.equal(k.geri, 0, 'geri tepme 0 değil');
    }
    assert.deepEqual(hatalar, [], 'sayfa hatası var');
  } finally { await ctx.close(); }
});

await sina('c) silah takılı: detay önizleme silahlı eski görünüm (ozel null)', async () => {
  const { p, ctx, hatalar } = await sayfaAc();
  try {
    const g = await p.evaluate(() => {
      const g = Object.keys(GUNS)[0];
      save.ownedGuns = save.ownedGuns || {};
      save.ownedGuns[g] = true;
      save.equippedGun = g;
      return g;
    });
    await p.evaluate(() => { showScreen("screen-characters"); karakterDetayAc("gul"); });
    await p.evaluate(() => { window.__detay.length = 0; });
    await p.waitForFunction(() => window.__detay.length >= 3, null, { timeout: 15000 });
    const son = await p.evaluate(() => window.__detay.slice(-3));
    for (const k of son) {
      assert.equal(k.ozel, null, 'ozel null değil');
      assert.equal(k.silah, g, 'silah anahtarı eşleşmiyor');
    }
    assert.deepEqual(hatalar, [], 'sayfa hatası var');
  } finally { await ctx.close(); }
});

await sina('d) başka karakter (kinkin), silah takılı değil: pozlu', async () => {
  const { p, ctx, hatalar } = await sayfaAc();
  try {
    await p.evaluate(() => { save.equippedGun = ""; showScreen("screen-characters"); karakterDetayAc("kinkin"); });
    await p.waitForFunction(() => window.__detay.length >= 3, null, { timeout: 15000 });
    const son = await p.evaluate(() => window.__detay.slice(-3));
    for (const k of son) {
      assert.equal(k.key, 'kinkin', 'key kinkin değil');
      assert.equal(k.ozel, 'poz', 'ozel "poz" değil');
      assert.ok(!k.silah, 'silah boş değil');
    }
    assert.deepEqual(hatalar, [], 'sayfa hatası var');
  } finally { await ctx.close(); }
});

await sina('e) sayfa hatası yok (b, c, d)', async () => {
  const { p, ctx, hatalar } = await sayfaAc();
  try {
    await p.evaluate(() => { save.equippedGun = ""; showScreen("screen-characters"); karakterDetayAc("gul"); });
    await p.waitForFunction(() => window.__detay.length >= 3, null, { timeout: 15000 });
    assert.deepEqual(hatalar, [], 'sayfa hatası var');
  } finally { await ctx.close(); }
});

for (const s of sonuclar) console.log(s);
await b.close();
sunucu.close();
const bas = sonuclar.filter(s => s.startsWith('✗')).length;
console.log(`dtp1: ${sonuclar.length - bas}/${sonuclar.length}`);
if (bas) process.exit(1);
