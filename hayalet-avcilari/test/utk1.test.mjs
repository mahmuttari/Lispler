// Hayalet Avcıları — UTK1: boss giriş takı ülkeye göre değişir (kullanıcı: "Her ülkenin giriş tagı aynı çıkıyor. Giriş taglarını düzelt."; seçim "Ülkeye özgü 3B tak"). 3B tak gelene dek ortak taş tak ülke paletiyle boyanır; ülkenin kendi resmi (tak-arka-<kod>) varsa o kullanılır.
// Çalıştırma: node test/utk1.test.mjs   (PLAYWRIGHT_MODULE ve CHROMIUM ortam değişkenleri)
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
  await p.waitForFunction(() => typeof yolculukTakResmi === 'function' && typeof ulkeSirada === 'function' && typeof gorsel === 'function');
  await p.waitForFunction(() => !!gorsel('tak-arka') && !!gorsel('tak-on'), null, { timeout: 90000 });
  return { p, ctx, hatalar };
}

const { p, ctx, hatalar } = await sayfaAc();
const d = await p.evaluate(() => {
  const ornek = (c) => { // tuvalin ortasındaki taş bölgeden ortalama renk
    const x = c.getContext ? c.getContext('2d') : null; if (!x) return null;
    const v = x.getImageData(Math.floor(c.width * 0.2), Math.floor(c.height * 0.3), Math.floor(c.width * 0.6), Math.floor(c.height * 0.4)).data;
    let r = 0, g = 0, b = 0, n = 0;
    for (let i = 0; i < v.length; i += 4) if (v[i + 3] > 200) { r += v[i]; g += v[i + 1]; b += v[i + 2]; n++; }
    return n ? [Math.round(r / n), Math.round(g / n), Math.round(b / n), n] : null;
  };
  const sonuc = {};
  game.dunyaTuru = false;
  sonuc.normal = yolculukTakResmi('tak-arka') === gorsel('tak-arka');
  game.dunyaTuru = true;
  const kodlar = [];
  for (let n = 1; n <= 51; n++) kodlar.push(ulkeSirada(n).kod);
  const renk = {}, nesne = {};
  for (const kod of ['TR', 'FR', 'JP', 'BR', 'EG']) {
    game.level = kodlar.indexOf(kod) + 1;
    const a = yolculukTakResmi('tak-arka'), o = yolculukTakResmi('tak-on');
    nesne[kod] = { tuval: a instanceof HTMLCanvasElement && o instanceof HTMLCanvasElement, ayni: yolculukTakResmi('tak-arka') === a,
      w: a.width, h: a.height, temelW: gorsel('tak-arka').naturalWidth, temelH: gorsel('tak-arka').naturalHeight };
    renk[kod] = ornek(a);
  }
  // saydam kenar korunur: köşe pikseli temelde saydamsa boyalıda da saydam
  game.level = kodlar.indexOf('FR') + 1;
  const fr = yolculukTakResmi('tak-arka');
  const tc = document.createElement('canvas'); tc.width = fr.width; tc.height = fr.height;
  const tx = tc.getContext('2d'); tx.drawImage(gorsel('tak-arka'), 0, 0);
  const tv = tx.getImageData(0, 0, tc.width, tc.height).data, fv = fr.getContext('2d').getImageData(0, 0, fr.width, fr.height).data;
  let saydamUyumsuz = 0, saydamSayi = 0;
  for (let i = 3; i < tv.length; i += 4 * 7) { if (tv[i] === 0) { saydamSayi++; if (fv[i] !== 0) saydamUyumsuz++; } }
  // ülkenin kendi resmi varsa o kullanılır
  const sahte = document.createElement('canvas'); sahte.width = 258; sahte.height = 360;
  const eskiG = window.gorsel;
  GORSEL_LISTESI['tak-arka-fr'] = [258, 360];
  window.gorsel = (k) => (k === 'tak-arka-fr' ? sahte : eskiG(k));
  const ozel = yolculukTakResmi('tak-arka') === sahte;
  window.gorsel = eskiG; delete GORSEL_LISTESI['tak-arka-fr'];
  return { ...sonuc, nesne, renk, saydamUyumsuz, saydamSayi, ozel, kaynak: yolculukTakResmi.toString() };
});
await sina('a) normal oyunda ortak taş tak (resmin kendisi)', () => assert.ok(d.normal));
await sina('b) Dünya Turu: her ülkede boyalı tuval, ülke başına önbellekli, boy aynı', () => {
  for (const [kod, n] of Object.entries(d.nesne)) {
    assert.ok(n.tuval, `${kod}: tuval değil`); assert.ok(n.ayni, `${kod}: önbellek yok`);
    assert.equal(n.w, n.temelW, kod); assert.equal(n.h, n.temelH, kod);
  }
});
await sina('c) ülkelerin takları farklı renkte (5 ülkede en az 4 ayrı renk)', () => {
  const imza = Object.values(d.renk).map((r) => { assert.ok(r, 'renk yok'); return r.slice(0, 3).map((v) => Math.round(v / 12)).join(','); });
  assert.ok(new Set(imza).size >= 4, JSON.stringify(d.renk));
});
await sina('d) saydam kenarlar saydam kalır', () => { assert.ok(d.saydamSayi > 100, String(d.saydamSayi)); assert.equal(d.saydamUyumsuz, 0); });
await sina('e) ülkenin kendi 3B tak resmi (tak-arka-<kod>) varsa o çizilir', () => assert.ok(d.ozel));
await sina('f) yeni kodda Math.random yok; çizimde yolculukTakResmi kullanılır', () => {
  assert.ok(!d.kaynak.includes('Math.random'));
  const k = fs.readFileSync(path.join(WWW, 'yolculuk.js'), 'utf8');
  assert.ok(k.includes('yolculukTakResmi(TAK_RESIM.arka)') && k.includes('yolculukTakResmi(TAK_RESIM.on)'));
});
await sina('g) sayfa hatası yok', () => assert.deepEqual(hatalar, []));
await ctx.close();

for (const s of sonuclar) console.log(s);
await b.close();
sunucu.close();
const bas = sonuclar.filter(s => s.startsWith('✗')).length;
console.log(`utk1: ${sonuclar.length - bas}/${sonuclar.length}`);
if (bas) process.exit(1);
