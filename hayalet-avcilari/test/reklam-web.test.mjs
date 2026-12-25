// Hayalet Avcıları GL4 web reklamı: Capacitor eklentisi yokken reklam-web.js (AdSense H5 Games Ad Placement API)
// reklam.js'e AdMob arayüzünü verir. Sahte adsbygoogle.js (googlesyndication isteği yakalanır) adConfig/adBreak
// çağrılarını kaydeder ve reklamı "izlenmiş" sayar.
// a) betik doğru yayıncı kimliğiyle yüklenir, reklam.hazir ve ödüllü reklam hazır olur
// b) ödüllü reklam: +10 zümrüt, reklam boyunca ses kısılır (reklamSesi true → false)
// c) geçiş reklamı: adBreak type "next", ardından ödüllü reklam yeniden hazırlanır
// d) betik yüklenemezse (reklam engelleyici) reklam kapalı, hata yok
// e) Android'de (Capacitor yerel platform) web bağdaştırıcısı kurulmaz
// f) CRZ1 onay: seçimden önce Google isteği yok; Reddet → reklam yok, oyun başlar, seçim kalıcı; Kabul → betik çocuk etiketiyle gelir;
//    🔒 Gizlilik'ten iki yönde değişir; düğmeler aynı boyda; altı dilde çevrili ve ekrana sığar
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

async function ac({ engel = false, yerel = false, onay = 'kabul', dil = 'tr', w = 844, h = 390, baglam = b } = {}) {
  const hatalar = [];
  const istekler = [];
  const p = await baglam.newPage({ viewport: { width: w, height: h } });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.route(/gstatic\.com|googleapis|firebase|doubleclick/, (r) => r.abort());
  await p.route(/googlesyndication/, (r) => { istekler.push(r.request().url()); return engel ? r.abort() : r.fulfill({ status: 200, contentType: 'text/javascript', body: SAHTE }); });
  await p.addInitScript(({ yerel, onay, dil }) => {
    localStorage.setItem('hayaletAvcilariDil', dil);
    if (onay) localStorage.setItem('hayaletReklamOnay', JSON.stringify({ v: 1, s: onay, z: 1 }));
    localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
    localStorage.setItem('hayaletReklamWebSina', '1');
    if (yerel) window.Capacitor = { isNativePlatform: () => true, Plugins: {} };
  }, { yerel, onay, dil });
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

// f) CRZ1
{
  const { p, hatalar, istekler } = await ac({ onay: null });
  const f0 = await p.evaluate(() => { const [k, r] = [...document.querySelectorAll('#cerez-onay button')].map((x) => { const q = x.getBoundingClientRect(), c = getComputedStyle(x); return [Math.round(q.width), Math.round(q.height), c.backgroundColor, c.color, c.fontSize].join(); }); return { k, r, hazir: reklam.hazir, betik: !!document.querySelector('script[src*=googlesyndication]') }; });
  sina('f1) seçimden önce Google isteği yok; iki düğme aynı görünürlükte', () => { assert.equal(istekler.length, 0); assert.equal(f0.betik, false); assert.equal(f0.hazir, false); assert.ok(f0.k); assert.equal(f0.k, f0.r); });
  await p.click('#cerez-onay [data-s=ret]'); await p.waitForTimeout(300);
  const f1 = await p.evaluate(() => { save.playerName = 'Kiki'; showScreen('screen-menu'); refreshMenu(); const btn = getComputedStyle(document.getElementById('btn-reklam-gizlilik')).display; startGame(); return { btn, kosar: game.running, acik: !!document.getElementById('cerez-onay'), hazir: reklam.hazir, s: JSON.parse(localStorage.getItem('hayaletReklamOnay')).s }; });
  sina('f2) Reddet: Google isteği yok, reklam kapalı, oyun başlar, Gizlilik düğmesi görünür', () => { assert.equal(istekler.length, 0); assert.deepEqual([f1.hazir, f1.kosar, f1.acik, f1.s], [false, true, false, 'ret']); assert.notEqual(f1.btn, 'none'); });
  await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(900);
  const f2 = await p.evaluate(() => !!document.getElementById('cerez-onay'));
  sina('f3) ret kalıcı: yenileyince yeniden sorulmaz, istek yok', () => { assert.equal(f2, false); assert.equal(istekler.length, 0); });
  await p.evaluate(() => { reklamGizlilikSecenekleri(); }); await p.click('#cerez-onay [data-s=kabul]'); await p.waitForTimeout(700);
  const f3 = await p.evaluate(() => { const s = document.querySelector('script[src*=googlesyndication]'); return { hazir: reklam.hazir, cocuk: s && s.getAttribute('data-tag-for-child-directed-treatment') }; });
  sina('f4) Gizlilik → Kabul et: betik çocuk etiketiyle yüklenir, reklam hazır', () => { assert.equal(istekler.length, 1); assert.deepEqual(f3, { hazir: true, cocuk: '1' }); });
  await p.evaluate(() => { document.cookie = '__gads=x; path=/'; reklamGizlilikSecenekleri(); });
  await Promise.all([p.waitForNavigation({ waitUntil: 'load' }), p.click('#cerez-onay [data-s=ret]')]); await p.waitForTimeout(900);
  const f4 = await p.evaluate(() => ({ hazir: reklam.hazir, cerez: document.cookie, betik: !!document.querySelector('script[src*=googlesyndication]') }));
  sina('f5) Gizlilik → Reddet: reklam ve çerez kalkar, yeni istek yok', () => { assert.equal(istekler.length, 1); assert.deepEqual(f4, { hazir: false, cerez: '', betik: false }); });
  sina('f) sayfa hatası yok', () => assert.deepEqual(hatalar, []));
  await p.close();
  const kotu = [];
  for (const [i, dil] of ['tr', 'en', 'es', 'zh', 'hi', 'ar'].entries()) {
    const { p } = await ac({ onay: null, dil, ...(i % 2 ? { w: 360, h: 640 } : { w: 740, h: 360 }) });
    const x = await p.evaluate(() => { const k = document.querySelector('.cerez-kutu'), q = k.getBoundingClientRect(); return { yazi: k.innerText, sigar: q.left >= 0 && q.right <= innerWidth && q.top >= 0 && q.bottom <= innerHeight, dugme: [...k.querySelectorAll('button')].every((b) => b.getBoundingClientRect().bottom <= innerHeight && b.scrollWidth <= b.clientWidth + 1) }; });
    if (!x.sigar || !x.dugme || (dil !== 'tr' && /[ğışĞİŞ]|Reddet|Kabul/.test(x.yazi))) kotu.push(dil + JSON.stringify(x));
    if (process.env.EKRAN) await p.screenshot({ path: path.join(process.env.EKRAN, `cerez-${dil}.png`) });
    await p.close();
  }
  sina('f6) altı dilde çevrili, telefonda sığar, düğmeler görünür', () => assert.deepEqual(kotu, []));
}

await b.close(); sunucu.close();
console.log(sonuclar.join('\n'));
const kalan = sonuclar.filter((s) => s.startsWith('✗')).length;
console.log(kalan ? `${kalan} sınama başarısız` : 'tüm sınamalar geçti');
process.exit(kalan ? 1 : 0);
