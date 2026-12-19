// Hayalet Avcıları: KYL1 — menüdeki kayan yıldızın kodla çizilen, animasyonlu kuyruğu.
// Kuyruk yalnız CSS'tir (kare başına JS yok): .kayan-iz + pseudo öğeleri, yıldızla aynı 9 sn döngüsü.
// Çalıştırma: node test/kyl1.test.mjs   (Playwright + Chromium; Firebase gerekmez)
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
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
const hatalar = [];
async function sayfa(azHareket) {
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: azHareket ? 'reduce' : 'no-preference' });
  const p = await c.newPage();
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(() => {
    localStorage.setItem('hayaletAvcilariDil', 'tr');
    localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function');
  await p.evaluate(() => { localStorage.setItem(VERSION_KEY, APP_VERSION); save.playerName = save.playerName || 'Deniz'; goToMenu(); });
  await p.waitForTimeout(300);
  return p;
}
const bilgi = () => {
  const k = document.getElementById('dekor-kayan');
  const iz = k.querySelector('.kayan-iz');
  const g = (e, ps) => { const s = getComputedStyle(e, ps); return { ad: s.animationName, durum: s.animationPlayState, sure: s.animationDuration }; };
  return {
    var: !!iz,
    yildiz: g(k), kuyruk: g(iz), isik: g(iz, '::before'), p1: g(k.querySelector('.kayan-p')), p2: g([...k.querySelectorAll('.kayan-p')].pop()),
    opaklik: getComputedStyle(k).opacity,
  };
};
try {
  let p = await sayfa(false);
  const o = await p.evaluate(bilgi);
  sina('kuyruk öğesi var ve yıldızla aynı 9 sn döngüde animasyonlu', () => {
    assert.equal(o.var, true);
    assert.equal(o.yildiz.ad, 'kylYol'); assert.equal(o.kuyruk.ad, 'kylBoy'); assert.equal(o.kuyruk.sure, '9s');
    assert.equal(o.p1.ad, 'kylParca'); assert.equal(o.p2.ad, 'kylParca'); // MEN7: pırıltı bulutları yerine parça resimleri
    assert.equal(o.kuyruk.durum, 'running');
  });
  // dekor-durgun: bütün kuyruk katmanları durur
  await p.evaluate(() => menuDekorDurum(false));
  const d = await p.evaluate(bilgi);
  sina('dekor-durgun iken yıldız ve kuyruk animasyonları duraklar', () => {
    for (const k of ['yildiz', 'kuyruk', 'p1', 'p2']) assert.equal(d[k].durum, 'paused', k);
  });
  await p.evaluate(() => menuDekorDurum(true));
  const g2 = await p.evaluate(bilgi);
  sina('menü yeniden açılınca animasyonlar sürer', () => assert.equal(g2.kuyruk.durum, 'running'));
  await p.context().close();

  p = await sayfa(true);
  const r = await p.evaluate(bilgi);
  sina('azaltılmış harekette yıldız ve kuyruk animasyonsuz ve görünmez', () => {
    for (const k of ['yildiz', 'kuyruk', 'p1', 'p2']) assert.equal(r[k].ad, 'none', k);
    assert.equal(r.opaklik, '0');
  });
  await p.context().close();
} finally {
  await b.close(); sunucu.close();
}
console.log(sonuclar.join('\n'));
sina('sayfa hatası yok', () => assert.deepEqual(hatalar, []));
console.log(sonuclar[sonuclar.length - 1]);
if (sonuclar.some((s) => s.startsWith('✗'))) process.exit(1);
