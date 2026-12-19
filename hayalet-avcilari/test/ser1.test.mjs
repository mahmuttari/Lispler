// Hayalet Avcıları SER1: günlük seri ödülü (gorevler.js) ve PZM1 pozlu kürsü/hikâye.
// Çalıştırma: node test/ser1.test.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.m4a': 'audio/mp4' };
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;
const sonuclar = [], hatalar = [];
function ok(ad, kosul, ek = '') { sonuclar.push(`${kosul ? '✓' : '✗'} ${ad}${kosul ? '' : ' ' + ek}`); }
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
try {
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  p.on('pageerror', (e) => hatalar.push(e.message + ' @ ' + String(e.stack).split('\n').slice(1, 3).join(' ')));
  await p.addInitScript(() => {
    localStorage.setItem('hayaletAvcilariDil', 'tr');
    localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof seriOyna === 'function' && typeof save === 'object');
  const r = await p.evaluate(() => {
    const g = (y, m, d) => new Date(y, m - 1, d, 12);
    save.gunSeri = { son: 'bozuk', n: -3 }; const onar = seriKayit();
    const o = { onar: onar.son === '' && onar.n === 0 };
    save.para = 0; save.elmas = 0;
    const a1 = seriOyna(g(2026, 12, 30)), ayni = seriOyna(g(2026, 12, 30));
    const a2 = seriOyna(g(2026, 12, 31)), a3 = seriOyna(g(2027, 1, 1)); // yıl dönümü üst üste sayılır
    o.ilk = a1 && a1.n === 1 && a1.odul.a === 500; o.ayniGun = ayni === null; o.uc = a3 && a3.n === 3; o.yil = a2 && a2.n === 2;
    o.para = save.para === 500 + 1000 + 1500;
    for (let d = 2; d <= 5; d++) seriOyna(g(2027, 1, d));
    o.yedi = save.gunSeri.n === 7 && save.elmas === 20;
    const sekiz = seriOyna(g(2027, 1, 6)); o.dongu = sekiz.n === 8 && sekiz.odul.a === 500;
    const kopuk = seriOyna(g(2027, 1, 8)); o.kopuk = kopuk.n === 1 && save.gunSeri.en === 8;
    o.bildirim = !!document.querySelector('.seri-bildirim .seri-yol');
    // panel
    save.gunSeri = { son: gorGun(new Date(Date.now() - 864e5)), n: 4, en: 6 };
    gorevlerAc();
    const pn = document.querySelector('#gorev-panel .seri-satir');
    o.panel = !!pn && pn.textContent.includes('4') && !!pn.querySelector('.seri-gun.siradaki');
    gorevlerKapat();
    // oyun başlayınca bugün sayılır
    if (game.running) endGame(false);
    online.mode = null; startGame(); game.paused = true; game.spawnTimer = 1e9;
    return o;
  });
  await p.waitForTimeout(1500);
  const bas = await p.evaluate(() => { const s = save.gunSeri; endGame(false); return s.son === gorGun() && s.n === 5; });
  for (const [k, v] of Object.entries(r)) ok('seri: ' + k, v, JSON.stringify(r));
  ok('seri: oyun başlayınca bugün sayılır, dünden sürer', bas);
  const poz = await p.evaluate(() => {
    const src = String(refreshMenu) + String(hikayeSahneYuvasi);
    return /poz: true/.test(String(refreshMenu)) && /poz: true/.test(String(hikayeSahneYuvasi));
  });
  ok('kürsü ve hikâye sahnesi pozlu', poz);
  ok('gorevler.js Math.random yok', !/Math\.random/.test(fs.readFileSync(path.join(WWW, 'gorevler.js'), 'utf8')));
} catch (e) { ok('sınama tamamlandı', false, e.stack); } finally { await b.close(); sunucu.close(); }
ok('sayfa hatası yok', !hatalar.length, hatalar.slice(0, 3).join(' | '));
console.log(sonuclar.join('\n'));
const k = sonuclar.filter((s) => s.startsWith('✗')).length;
console.log(`\n${sonuclar.length - k}/${sonuclar.length} geçti`);
process.exit(k ? 1 : 0);
