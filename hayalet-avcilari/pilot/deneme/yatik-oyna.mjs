// Deneme oyununu üç görünümde oynatır: node oyna.mjs <www> <çıktı>
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const [WWW, CIKIS] = process.argv.slice(2); fs.mkdirSync(CIKIS, { recursive: true });
const { chromium } = await import('/opt/node22/lib/node_modules/playwright/index.mjs');
const TUR = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.m4a': 'audio/mp4', '.woff2': 'font/woff2' };
const s = http.createServer((q, r) => { const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } const t = TUR[path.extname(f)]; if (t) r.setHeader('Content-Type', t); fs.createReadStream(f).pipe(r); }).listen(0);
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const hata = []; p.on('pageerror', (e) => hata.push(e.message));
await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); });
await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
await p.goto(`http://127.0.0.1:${s.address().port}/index.html`);
await p.waitForFunction(() => typeof startGame === 'function' && typeof yatikKipSec === 'function', null, { timeout: 30000 });
await p.waitForTimeout(3000);
await p.evaluate(() => { startGame({ tur: true, ulke: ulkeKodla('TR').sira }); damagePlayer = () => {}; });
await p.waitForTimeout(4000);
const sonuc = [];
for (const kip of ['tepe', 'egik', 'izo']) {
  await p.evaluate((k) => { yatikKipSec(k); window.__k = []; let son = performance.now(); const f = (t) => { window.__k.push(t - son); son = t; if (window.__k.length < 400) requestAnimationFrame(f); }; requestAnimationFrame(f); }, kip);
  const bas = await p.evaluate(() => ({ x: game.player.x, y: game.player.y }));
  await p.keyboard.down('ArrowRight'); await p.waitForTimeout(1200); await p.keyboard.up('ArrowRight');
  await p.keyboard.down('ArrowUp'); await p.waitForTimeout(900); await p.keyboard.up('ArrowUp');
  await p.waitForTimeout(400);
  const r = await p.evaluate((bas) => { const k = window.__k.slice(5).sort((a, b) => a - b); return { kip: yatikKip(), dx: Math.round(game.player.x - bas.x), dy: Math.round(game.player.y - bas.y),
    medyan: Math.round(k[k.length >> 1] * 10) / 10, p95: Math.round(k[Math.floor(k.length * 0.95)] * 10) / 10 }; }, bas);
  sonuc.push(r);
  await p.screenshot({ path: path.join(CIKIS, `oyun-${kip}.png`) });
}
console.log(JSON.stringify({ sonuc, hata: hata.slice(0, 5) }, null, 1));
await b.close(); s.close();
