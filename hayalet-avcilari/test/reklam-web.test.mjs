// Hayalet Avcıları GL4 web reklamı: Capacitor eklentisi yokken reklam-web.js (AdSense H5 Games Ad Placement API)
// reklam.js'e AdMob arayüzünü verir. Sahte adsbygoogle.js (googlesyndication isteği yakalanır) adConfig/adBreak
// çağrılarını kaydeder ve reklamı "izlenmiş" sayar.
// a) betik doğru yayıncı kimliğiyle yüklenir, reklam.hazir ve ödüllü reklam hazır olur
// b) ödüllü reklam: +10 zümrüt, reklam boyunca ses kısılır (reklamSesi true → false)
// c) geçiş reklamı: adBreak type "next", ardından ödüllü reklam yeniden hazırlanır
// d) betik yüklenemezse (reklam engelleyici) reklam kapalı, hata yok
// e) Android'de (Capacitor yerel platform) web bağdaştırıcısı kurulmaz
// Çalıştırma: node test/reklam-web.test.mjs (Playwright + Chromium; ağ gerekmez)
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

// Sahte adsbygoogle.js: kuyruktaki ve sonra gelen çağrıları işler
const SAHTE = `(function(){
  const q = window.adsbygoogle || []; window.__adCagri = window.__adCagri || [];
  function isle(o){
    window.__adCagri.push(o.type || (o.onReady ? 'config' : 'diger'));
    if (o.onReady) { setTimeout(o.onReady, 0); return; }
    if (o.type === 'next') { setTimeout(() => { o.beforeAd && o.beforeAd(); setTimeout(() => { o.afterAd && o.afterAd(); o.adBreakDone && o.adBreakDone({ breakStatus: 'viewed' }); }, 30); }, 0); return; }
    if (o.type === 'reward') { setTimeout(() => o.beforeReward(() => { o.beforeAd && o.beforeAd(); setTimeout(() => { o.adViewed && o.adViewed(); o.afterAd && o.afterAd(); o.adBreakDone && o.adBreakDone({ breakStatus: 'viewed' }); }, 30); }), 0); }
  }
  window.adsbygoogle = { push: isle }; q.forEach(isle);
})();`;

async function ac({ engel = false, yerel = false } = {}) {
  const hatalar = [];
  const istekler = [];
  const p = await b.newPage({ viewport: { width: 844, height: 390 } });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.route(/gstatic\.com|googleapis|firebase|doubleclick/, (r) => r.abort());
  await p.route(/googlesyndication/, (r) => { istekler.push(r.request().url()); return engel ? r.abort() : r.fulfill({ status: 200, contentType: 'text/javascript', body: SAHTE }); });
  await p.addInitScript(({ yerel }) => {
    localStorage.setItem('hayaletAvcilariDil', 'tr');
    localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
    localStorage.setItem('hayaletReklamWebSina', '1');
    if (yerel) window.Capacitor = { isNativePlatform: () => true, Plugins: {} };
  }, { yerel });
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof reklam !== 'undefined', null, { timeout: 15000 });
  await p.waitForTimeout(600);
  return { p, hatalar, istekler };
}

// a–c
{
  const { p, hatalar, istekler } = await ac();
  const bas = await p.evaluate(() => ({ web: !!window.ReklamWeb, hazir: reklam.hazir, odullu: reklam.odulluYuklu, cagri: window.__adCagri.slice() }));
  sina('a) adsbygoogle yayıncı kimliğiyle yüklenir; reklam hazır, ödüllü reklam hazır', () => {
    assert.equal(bas.web, true);
    assert.ok(istekler.some((u) => u.includes('client=ca-pub-2417242373034448')), istekler.join(','));
    assert.equal(bas.hazir, true);
    assert.equal(bas.odullu, true);
    assert.ok(bas.cagri.includes('config') && bas.cagri.includes('reward'), bas.cagri.join(','));
  });
  const odul = await p.evaluate(async () => {
    const ses = []; const asil = window.reklamSesi; window.reklamSesi = (k) => { ses.push(k); asil(k); };
    const z0 = save.zumrut || 0;
    reklam.odulKullanildi = false; reklam.cevrimiciSonuc = false;
    await odulluIzle('zumrut');
    await new Promise((r) => setTimeout(r, 300));
    return { fark: (save.zumrut || 0) - z0, ses, kullanildi: reklam.odulKullanildi, yeniden: reklam.odulluYuklu };
  });
  sina('b) ödüllü reklam izlenince +10 zümrüt; reklam boyunca ses kısılır ve geri gelir; yeni reklam hazırlanır', () => {
    assert.equal(odul.fark, 10);
    assert.equal(odul.kullanildi, true);
    assert.deepEqual(odul.ses, [true, false]);
    assert.equal(odul.yeniden, true);
  });
  const gecis = await p.evaluate(async () => {
    const ad = admobPlugin(); const olay = [];
    ad.addListener('interstitialAdDismissed', () => olay.push('kapandi'));
    window.__adCagri.length = 0;
    await ad.showInterstitial();
    await new Promise((r) => setTimeout(r, 300));
    return { olay, cagri: window.__adCagri.slice(), odullu: reklam.odulluYuklu };
  });
  sina('c) geçiş reklamı adBreak "next" ile gösterilir, kapanış olayı gelir, ödüllü reklam yeniden hazırlanır', () => {
    assert.equal(gecis.cagri[0], 'next');
    assert.ok(gecis.olay.includes('kapandi'));
    assert.ok(gecis.cagri.includes('reward'), gecis.cagri.join(','));
    assert.equal(gecis.odullu, true);
  });
  sina('a–c) sayfa hatası yok', () => assert.deepEqual(hatalar, []));
  await p.close();
}
// d
{
  const { p, hatalar } = await ac({ engel: true });
  await p.waitForTimeout(300);
  const d = await p.evaluate(() => ({ hazir: reklam.hazir, btn: getComputedStyle(document.getElementById('btn-reklam-odul')).display }));
  sina('d) betik engellenirse reklam kapalı, ödül düğmesi gizli, hata yok', () => {
    assert.equal(d.hazir, false);
    assert.equal(d.btn, 'none');
    assert.deepEqual(hatalar, []);
  });
  await p.close();
}
// e
{
  const { p, istekler } = await ac({ yerel: true });
  const e = await p.evaluate(() => ({ web: !!window.ReklamWeb }));
  sina('e) Android uygulamasında (Capacitor yerel) web reklamı kurulmaz', () => {
    assert.equal(e.web, false);
    assert.equal(istekler.length, 0);
  });
  await p.close();
}

await b.close(); sunucu.close();
console.log(sonuclar.join('\n'));
const kalan = sonuclar.filter((s) => s.startsWith('✗')).length;
console.log(kalan ? `${kalan} sınama başarısız` : 'tüm sınamalar geçti');
process.exit(kalan ? 1 : 0);
