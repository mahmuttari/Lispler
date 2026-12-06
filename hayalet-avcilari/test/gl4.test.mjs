// Hayalet Avcıları GL4: oyun yalnız WebGL2 ile açılır. WebGL2 yoksa (gerçek cihaz, navigator.webdriver false)
// gl2-denetim.js tam ekran "Bu cihaz desteklenmiyor" katmanını dile göre gösterir ve dokunuşların oyuna inmesini önler.
// WebGL2 varsa ya da tarayıcı otomasyondaysa katman çıkmaz.
// Çalıştırma: node test/gl4.test.mjs (Playwright + Chromium).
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
const sonuclar = [];
function sina(ad, fn) {
  try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); }
}
const CHROMIUM = process.env.CHROMIUM || '/opt/pw-browsers/chromium';
const b = await chromium.launch({ executablePath: fs.existsSync(CHROMIUM) ? CHROMIUM : undefined });

// gl2Yok: getContext('webgl2') null; gercek: navigator.webdriver false (gerçek cihaz benzetimi)
async function ac({ dil = 'tr', gl2Yok = false, gercek = true } = {}) {
  const hatalar = [];
  const p = await b.newPage({ viewport: { width: 844, height: 390 } });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.addInitScript(({ dil, gl2Yok, gercek }) => {
    if (dil) localStorage.setItem('hayaletAvcilariDil', dil);
    localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
    if (gercek) Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false, configurable: true });
    if (gl2Yok) {
      const asil = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (tur, ...r) { return /^webgl/.test(tur) ? null : asil.call(this, tur, ...r); };
    }
  }, { dil, gl2Yok, gercek });
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForTimeout(400);
  const durum = await p.evaluate(() => {
    const k = document.getElementById('gl2-yok');
    let ulasti = 0;
    document.body.addEventListener('click', () => { ulasti++; });
    document.body.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    return {
      katman: !!k, baslik: k ? k.querySelector('h1').textContent : '', yon: k ? k.dir : '',
      tam: k ? (k.getBoundingClientRect().width >= innerWidth && k.getBoundingClientRect().height >= innerHeight) : false,
      gl2Var: window.GL2_VAR, gl2Yok: window.GL2_YOK, ulasti,
    };
  });
  await p.close();
  return { ...durum, hatalar };
}

const yokTr = await ac({ gl2Yok: true });
sina('a) WebGL2 yok (gerçek cihaz): tam ekran Türkçe "desteklenmiyor" katmanı', () => {
  assert.equal(yokTr.katman, true);
  assert.equal(yokTr.tam, true);
  assert.equal(yokTr.baslik, 'Bu cihaz desteklenmiyor');
  assert.equal(yokTr.gl2Var, false);
  assert.equal(yokTr.gl2Yok, true);
});
sina('a) dokunuş oyuna inmez (yakalama dinleyicisi tıklamayı durdurur)', () => { assert.equal(yokTr.ulasti, 0); });

const yokEn = await ac({ dil: 'en', gl2Yok: true });
sina('b) İngilizce dilde İngilizce başlık', () => { assert.equal(yokEn.baslik, "This device isn't supported"); });
const yokAr = await ac({ dil: 'ar', gl2Yok: true });
sina('b) Arapçada sağdan sola', () => { assert.equal(yokAr.katman, true); assert.equal(yokAr.yon, 'rtl'); });

const var2 = await ac({});
sina('c) WebGL2 varsa katman yok, oyun açılır, hata yok', () => {
  assert.equal(var2.katman, false);
  assert.equal(var2.gl2Var, true);
  assert.equal(var2.gl2Yok, false);
  assert.equal(var2.ulasti, 1);
  assert.deepEqual(var2.hatalar, []);
});

const otomasyon = await ac({ gl2Yok: true, gercek: false });
sina('d) otomasyon tarayıcısı (webdriver) WebGL2 olmasa da katmanı görmez', () => {
  assert.equal(otomasyon.katman, false);
  assert.equal(otomasyon.gl2Yok, false);
});

await b.close(); sunucu.close();
console.log(sonuclar.join('\n'));
const kalan = sonuclar.filter((s) => s.startsWith('✗')).length;
console.log(kalan ? `${kalan} sınama başarısız` : 'tüm sınamalar geçti');
process.exit(kalan ? 1 : 0);
