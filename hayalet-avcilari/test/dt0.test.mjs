// Hayalet Avcıları: DT0 — oyun döngüsünde eksi dt olmaz.
// startGame lastFrame'i performance.now() ile kurar; rAF'in verdiği kare zamanı bundan ESKİ olabilir. O zaman
// (now − lastFrame) eksi çıkar, update'e eksi dt gider ve efekt süreleri geri sarılır (PTL2b'de bulundu).
// Çalıştırma: node test/dt0.test.mjs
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

const tarayici = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
const hatalar = [];
try {
  const p = await tarayici.newPage({ viewport: { width: 844, height: 390 } });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.route(/gstatic\.com|googleapis|firebase/, (r) => r.abort());
  await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); });
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof gameLoop === 'function');
  const r = await p.evaluate(async () => {
    save.playerName = 'Kiki';
    startGame();
    game.paused = false;
    const dtler = [];
    const asil = window.update;
    window.update = (dt, now) => { dtler.push(dt); return asil(dt, now); };
    // rAF'in vereceği kare zamanı lastFrame'den eski olsun: lastFrame'i 200 ms ileri al
    game.lastFrame = performance.now() + 200;
    const e = { type: 'efsane', x: 0, y: 0, life: 0.5, maxLife: 0.5 };
    game.effects.push(e);
    await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(ok, 30))));
    window.update = asil;
    return { dtler, life: e.life, icinde: game.effects.includes(e) };
  });
  sina('kare zamanı lastFrame\'den eskiyken update\'e eksi dt gitmez', () => {
    assert.ok(r.dtler.length > 0, 'update çağrılmadı');
    assert.ok(r.dtler.every((d) => d >= 0), JSON.stringify(r.dtler));
  });
  sina('efekt süresi geri sarılmaz', () => assert.ok(!r.icinde || r.life <= 0.5, `life ${r.life}`));
  sina('sayfa hatası yok', () => assert.deepEqual(hatalar, []));
} finally {
  await tarayici.close();
  sunucu.close();
}
for (const s of sonuclar) console.log(s);
const kirmizi = sonuclar.filter((s) => s.startsWith('✗')).length;
console.log(kirmizi ? `DT0: ${kirmizi} sınama başarısız` : `TAMAM: ${sonuclar.length} sınama`);
process.exit(kirmizi ? 1 : 0);
