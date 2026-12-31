// Hayalet Avcıları KLT1 sınaması (YEREL-TAM H3 [DOĞRULA]): "Köprü açıldı uyarısı güzel; kilit açıldığında görsel çıkıyor;
// kilitli kartlar ve köprü görseli ChatGPT'den" — çalışan oyunda denetim. Kod: www/yolculuk.js yolculukKopruAc / yolculukKilitAcilisCiz,
// www/game.js showBanner.
// Ölçütler: (a) kilit-acik, kilit, kopru-acik ChatGPT resimleri yüklü (emoji yedeğe düşülmez); (b) köprü açılınca şeritte köprü resmi
// (img) ve "Köprü açıldı!" metni görünür, 1,9 sn sonra kapanır; (c) kilit açılma görseli kilit-acik resmiyle çizilir, büyüyüp söner,
// 1,4 sn sonra listeden düşer; (d) aynı köprü ikinci kez açılmaz (tek uyarı); (e) sayfa hatası yok.
// Çalıştırma: node test/klt1.test.mjs   (Playwright + Chromium; ağ gerekmez)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4', '.glb': 'model/gltf-binary', '.ogg': 'audio/ogg' };
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const sonuclar = [];
function sina(ad, fn) { try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); } }

const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
const hatalar = [];
try {
  const p = await b.newPage({ viewport: { width: 900, height: 500 }, deviceScaleFactor: 1 });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(() => {
    localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(`http://127.0.0.1:${sunucu.address().port}/index.html`, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof yolculukKopruAc === 'function', null, { timeout: 30000 });
  await p.waitForTimeout(1500);
  const r = await p.evaluate(async () => {
    const bekle = (ms) => new Promise((res) => setTimeout(res, ms));
    const out = {};
    out.resim = ['kilit-acik', 'kilit', 'kopru-acik'].map((k) => { const im = gorsel(k); return [k, !!(im && im.naturalWidth > 0)]; });
    startGame();
    for (let i = 0; i < 200 && !(game.running && !game._yukle); i++) await bekle(50);
    await bekle(400);
    const i = game.kopruAcik.findIndex((a) => !a);
    out.kopruSay = game.kopruAcik.length; out.i = i;
    const cizilen = []; const asil = window.gorselKutuya;
    window.gorselKutuya = function (ctx, k) { if (k === 'kilit-acik') cizilen.push([performance.now(), arguments[4]]); return asil.apply(this, arguments); };
    const t0 = performance.now();
    out.ilk = yolculukKopruAc(i);
    const el = document.getElementById('bnr-serit');
    out.serit = { acik: el.classList.contains('show'), img: !!el.querySelector('img.ui-simge'), src: (el.querySelector('img') || {}).src || '', metin: el.querySelector('.bnr-metin').textContent };
    out.ikinci = yolculukKopruAc(i);
    await bekle(700); out.ortaListede = !!(game._kilitAcilis && game._kilitAcilis[i]);
    await bekle(1000); out.sonListede = !!(game._kilitAcilis && game._kilitAcilis[i]);
    await bekle(500); out.seritKapandi = !el.classList.contains('show');
    window.gorselKutuya = asil;
    out.ciz = cizilen.map(([t, w]) => [Math.round(t - t0), Math.round(w)]);
    endGame(false);
    return out;
  });
  sina(`(a) ChatGPT resimleri yüklü: ${r.resim.map((x) => x.join('=')).join(', ')}`, () => { for (const [k, v] of r.resim) assert.ok(v, k); });
  sina(`(b) şerit: açık=${r.serit.acik}, resim=${r.serit.img} (${r.serit.src.split('/').pop().slice(0, 40)}), "${r.serit.metin}", kapandı=${r.seritKapandi}`, () => {
    assert.ok(r.ilk); assert.ok(r.serit.acik); assert.ok(r.serit.img); assert.match(r.serit.metin, /Köprü açıldı/); assert.ok(r.seritKapandi);
  });
  const boylar = r.ciz.map((c) => c[1]);
  sina(`(c) kilit görseli ${r.ciz.length} karede kilit-acik resmiyle çizildi (ilk ${r.ciz[0] && r.ciz[0][0]} ms, son ${r.ciz.length && r.ciz[r.ciz.length - 1][0]} ms; boy ${Math.min(...boylar)}→${Math.max(...boylar)} px), 0,7 sn'de listede=${r.ortaListede}, 1,7 sn'de=${r.sonListede}`, () => {
    assert.ok(r.ciz.length >= 10, String(r.ciz.length)); assert.ok(Math.max(...boylar) > Math.min(...boylar)); assert.ok(r.ciz[r.ciz.length - 1][0] <= 1500);
    assert.ok(r.ortaListede); assert.ok(!r.sonListede);
  });
  sina(`(d) aynı köprü ikinci kez açılmaz (ikinci çağrı ${r.ikinci})`, () => { assert.equal(r.ikinci, false); });
  sina('(e) sayfa hatası yok', () => { assert.deepEqual(hatalar, []); });
} catch (e) {
  sonuclar.push(`✗ akış yarıda kaldı: ${e.message.split('\n')[0]}`);
} finally {
  await b.close(); sunucu.close();
}
sonuclar.forEach((s) => console.log(s));
const kalan = sonuclar.filter((s) => s.startsWith('✗'));
assert.equal(kalan.length, 0, `${kalan.length} sınama başarısız`);
console.log(`TAMAM: ${sonuclar.length} sınama`);
