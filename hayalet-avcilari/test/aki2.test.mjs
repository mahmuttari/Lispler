// Hayalet Avcıları AKI2: oyuncunun avcısı canlı çizilir (akıcı yürüyüş), dururken poza yumuşak geçer.
// Çalıştırma: node test/aki2.test.mjs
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
  await p.waitForFunction(() => window.UcAvci && window.UcAvci.hazir && typeof startGame === 'function', null, { timeout: 60000 });
  await p.evaluate(() => { online.mode = null; startGame(); game.spawnTimer = 1e9; });
  await p.waitForTimeout(3000);
  await p.evaluate(() => { for (const g of game.ghosts || []) g.hp = 0; game.ghosts = []; });
  // yürü
  await p.evaluate(() => { game.inputDir.x = 1; game.inputDir.y = 0; });
  await p.waitForTimeout(1200);
  const yur = await p.evaluate(() => window.UcAvci.aki2());
  ok('yürürken avcı her karede canlı çizilir', yur.canli > 30 && !yur.poz, JSON.stringify(yur));
  if (process.env.AKI2_GORUNTU) for (let i = 0; i < 6; i++) { await p.screenshot({ path: `${process.env.AKI2_GORUNTU}-yuru${i}.png`, clip: { x: 95, y: 322, width: 200, height: 200 } }); await p.waitForTimeout(60); }
  // dur
  await p.evaluate(() => { game.inputDir.x = 0; game.inputDir.y = 0; });
  await p.waitForTimeout(1000);
  const dur1 = await p.evaluate(() => window.UcAvci.aki2());
  ok('1 sn duruşta henüz poz yok', !dur1.poz, JSON.stringify(dur1));
  await p.waitForTimeout(2000);
  const dur2 = await p.evaluate(() => window.UcAvci.aki2());
  ok('2,5 sn sonra poz ve yumuşak geçiş', dur2.poz && dur2.tur === 'poz', JSON.stringify(dur2));
  if (process.env.AKI2_GORUNTU) await p.screenshot({ path: `${process.env.AKI2_GORUNTU}-poz.png`, clip: { x: 95, y: 322, width: 200, height: 200 } });
  await p.evaluate(() => { game.inputDir.x = -1; });
  await p.waitForTimeout(150);
  const kalk = await p.evaluate(() => window.UcAvci.aki2());
  ok('yürümeye başlayınca poz biter, geçiş sürer', !kalk.poz && kalk.gecis, JSON.stringify(kalk));
  await p.evaluate(() => { localStorage.setItem('hayaletAvcilariCanliBen', '0'); game.inputDir.x = 0; });
  const once = await p.evaluate(() => window.UcAvci.aki2().canli);
  await p.waitForTimeout(500);
  ok('kapatılınca pişmiş yola döner', (await p.evaluate(() => window.UcAvci.aki2().canli)) === once);
  await p.evaluate(() => { localStorage.removeItem('hayaletAvcilariCanliBen'); endGame(false); });
  ok('uc-avci.js Math.random yok', !/Math\.random/.test(fs.readFileSync(path.join(WWW, 'uc-avci.js'), 'utf8')));
} catch (e) { ok('sınama tamamlandı', false, e.stack); } finally { await b.close(); sunucu.close(); }
ok('sayfa hatası yok', !hatalar.length, hatalar.slice(0, 3).join(' | '));
console.log(sonuclar.join('\n'));
const k = sonuclar.filter((s) => s.startsWith('✗')).length;
console.log(`\n${sonuclar.length - k}/${sonuclar.length} geçti`);
process.exit(k ? 1 : 0);
