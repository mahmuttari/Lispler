// AUR2 (4 Aralık 2026): güç imza halkası katmanlı canlanır (yalnız dönen sabit resim değil).
// Sınanır: iki kat resim (ana + ters dönen ışıltı), zamanla görüntü değişir, açılışta küçük başlar, son 2 sn'de
// yanıp söner, az harekette tek sabit resim. Çalıştırma: node test/aur2.test.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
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
function sina(ad, kosul, ayrinti) { sonuclar.push(kosul ? `✓ ${ad}` : `✗ ${ad}: ${JSON.stringify(ayrinti)}`); }

const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
const hatalar = [];
try {
  const p = await b.newPage({ viewport: { width: 844, height: 390 } });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof aeGucAuraCiz === 'function' && typeof gorsel === 'function');
  await p.evaluate(() => gorsel('guc-imza-gul'));
  await p.waitForFunction(() => !!gorsel('guc-imza-gul'), null, { timeout: 30000 });

  const r = await p.evaluate(() => {
    const T0 = 100000, sure = 12000, guc = { type: 'gul', expires: T0 + sure, duration: sure };
    const imza = gorsel('guc-imza-gul');
    // Bir anı 260×260 tuvale çizer; imza resminin kaç kez basıldığını ve piksel özetini döndürür
    function an(sn, az = false) {
      const eski = window.aeAzHareket;
      if (az) window.aeAzHareket = () => true;
      const cv = document.createElement('canvas'); cv.width = 260; cv.height = 260;
      const c = cv.getContext('2d'); let resim = 0;
      const di = c.drawImage.bind(c); c.drawImage = (im, ...a) => { if (im === imza) resim++; return di(im, ...a); };
      const now = T0 + sn * 1000; // yalnız halka (aeGucImzaCiz'in karaktere özgü izi ayrı ve zamanla oynar)
      try { aeGucImzaHalkaCiz(c, imza, { x: 130, y: 136 }, guc, aeGucRengi('gul'), 1, now / 1000, now); } finally { window.aeAzHareket = eski; }
      const d = c.getImageData(0, 0, 260, 260).data; let dolu = 0, top = 0, minX = 260, maxX = 0;
      for (let i = 3; i < d.length; i += 4) if (d[i] > 20) { dolu++; top += d[i]; const x = ((i - 3) / 4) % 260; if (x < minX) minX = x; if (x > maxX) maxX = x; }
      return { resim, dolu, top, gen: maxX - minX, d };
    }
    function fark(a, b) { let n = 0; for (let i = 0; i < a.d.length; i += 4) if (Math.abs(a.d[i + 3] - b.d[i + 3]) > 30) n++; return n; }
    const a05 = an(0.05), a1 = an(1), a13 = an(1.3), a6 = an(6);
    // parlaklık oynaması: [bas, bas+2) sn aralığında 40 örneğin (en büyük − en küçük) / en büyük
    const oyna = (bas) => { const v = []; for (let i = 0; i < 40; i++) v.push(an(bas + i * 0.05).top); return (Math.max(...v) - Math.min(...v)) / Math.max(...v); };
    const az1 = an(1, true), az6 = an(6, true);
    return {
      katman: a1.resim, katmanAz: az1.resim,
      degisim: fark(a1, a13), degisimAz: fark(az1, az6),
      acilisGen: a05.gen, normalGen: a6.gen,
      sonFark: oyna(10), ortaFark: oyna(5),
    };
  });
  sina('iki resim katmanı (ana halka + ters dönen ışıltı)', r.katman >= 2, r);
  sina('0,3 sn içinde görüntü belirgin değişir (yalnız dönen sabit resim değil)', r.degisim > 1500, r);
  sina('açılışta küçük başlar, sonra tam boya oturur', r.acilisGen < r.normalGen * 0.75, r);
  sina('son 2 sn yanıp söner (parlaklık oynaması ortadakinden büyük)', r.sonFark > 0.3 && r.sonFark > r.ortaFark * 1.5, r);
  sina('az harekette tek sabit resim, zamanla değişmez', r.katmanAz === 1 && r.degisimAz === 0, r);
  sina('sayfa hatası yok', hatalar.length === 0, hatalar);
} finally {
  await b.close(); sunucu.close();
}
for (const s of sonuclar) console.log(s);
const kotu = sonuclar.filter((s) => s.startsWith('✗')).length;
console.log(kotu ? `${kotu} sınama BAŞARISIZ` : `Hepsi geçti (${sonuclar.length})`);
process.exit(kotu ? 1 : 0);
