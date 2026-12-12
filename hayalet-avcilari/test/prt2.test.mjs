// PRT2: portala giren avcı (ok tuşu basılı kalsa da) bölüm yüklenene dek giriş noktasında kalır, öbür yandan çıkmaz.
// Kutlama → toplanabilir mıknatısı → portal → iris → bölüm → başlık kartı; eski harita ve çevrimiçi kurucu yolu korunur.
// Çalıştırma: node test/gec1.test.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.m4a': 'audio/mp4', '.webp': 'image/webp' };
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
const hatalar = [], sonuc = [];
try {
  const p = await b.newPage({ viewport: { width: 844, height: 390 } });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil','tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion','9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz','1'); });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof gec1Guncelle === 'function');
  await p.evaluate(() => {
    online.mode = null; startGame(); game.paused = false; game.bot = null;
    game.ghosts = []; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9; game.bossDefeated = true; game.spawnTimer = 0;
    window.__iz = [];
    setInterval(() => { const s = game.gec1; if (s) __iz.push({ a: s.asama, x: game.player.x, y: game.player.y, l: game.level, n: s.n, gx: s.girisX }); }, 30);
  });
  await p.waitForFunction(() => game.gec1 && game.gec1.asama === 'portal', null, { timeout: 8000 });
  await p.keyboard.down('ArrowRight');
  await p.waitForFunction(() => game.gec1 && game.gec1.asama === 'kart', null, { timeout: 10000 });
  await p.keyboard.up('ArrowRight');
  const iz = await p.evaluate(() => __iz);
  const kapan = iz.filter((r) => r.a === 'kapan' && r.l === r.n);
  const kayma = Math.max(...kapan.map((r) => Math.hypot(r.x - r.gx, 0)));
  const kart = iz.find((r) => r.a === 'kart');
  sonuc.push([`portala girince kapan aşaması örneklendi (${kapan.length})`, kapan.length >= 3]);
  sonuc.push([`ok tuşu basılıyken avcı giriş noktasında kalır (kayma ${kayma.toFixed(1)} px)`, kayma <= 2]);
  sonuc.push(['yeni bölüm başlangıcı bozulmaz (kart aşamasında seviye arttı)', !!kart && kart.l > kapan[0].l]);
  sonuc.push(['sayfa hatası yok', hatalar.length === 0]);
} finally { await b.close(); sunucu.close(); }
let k = 0; for (const [ad, ok] of sonuc) { console.log(`${ok ? '✓' : '✗'} ${ad}`); if (!ok) k++; }
if (hatalar.length) console.log(hatalar.join('\n'));
console.log(k ? `HATA: ${k} sınama` : `TAMAM: ${sonuc.length} sınama`); process.exit(k ? 1 : 0);
