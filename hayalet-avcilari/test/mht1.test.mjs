// Hayalet Avcıları MHT1: küçük ülke haritası parmakla taşınır, büyür, küçülür; gerçek dokunma olaylarıyla (CDP), çevrimdışı.
// Çalıştırma: node test/mht1.test.mjs   (Playwright + Chromium; WWW başka klasörü, EK üstüne binen klasörü gösterir)
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const { chromium } = await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs').href);
const WWW = process.env.WWW || path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www'), EK = process.env.EK;
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.m4a': 'audio/mp4' };
const sr = http.createServer((q, r) => {
  const ad = decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html', f = [EK, WWW].filter(Boolean).map((k) => path.join(k, ad)).find((y) => fs.existsSync(y) && fs.statSync(y).isFile());
  if (!f || ad.includes('..')) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
await new Promise((r) => sr.listen(0, '127.0.0.1', r)); const PORT = sr.address().port;
const b = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}); let kotu = 0; const S = (ad, ok, ek = '') => { if (!ok) kotu++; console.log(ok ? '✓' : '✗', ad, ek); };
try {
  const cx = await b.newContext({ viewport: { width: 384, height: 670 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  const p = await cx.newPage(), hata = []; p.on('pageerror', (e) => hata.push(e.message));
  await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  const ac = async (kod) => {
    await p.goto(`http://127.0.0.1:${PORT}/index.html?sunucu=0`, { waitUntil: 'load', timeout: 60000 });
    await p.waitForFunction(() => typeof startGame === 'function' && typeof ulkeKodla === 'function');
    await p.evaluate((k) => { online.mode = null; startGame({ tur: true, ulke: ulkeKodla(k).sira }); }, kod);
    await p.waitForFunction(() => { const k = document.getElementById('uh-harita'); if (game.player) { game.player.invuln = 1e9; game.player.lives = 3; } return k && k.style.display === 'block' && k.style.backgroundImage; }, null, { timeout: 60000 });
  };
  await ac('TR'); await p.waitForTimeout(3600);
  const kutu = () => p.evaluate(() => { const r = document.getElementById('uh-harita').getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
  const cdp = await cx.newCDPSession(p), D = async (type, ...n) => { await cdp.send('Input.dispatchTouchEvent', { type, touchPoints: n.map(([id, x, y]) => ({ id, x, y })) }); await p.waitForTimeout(25); };
  const yaz = (k) => Object.values(k).map((v) => Math.round(v)).join(',');
  const git = async (A, B, n = 8) => { await D('touchStart', ...A); for (let i = 1; i <= n; i++) await D('touchMove', ...A.map((a, j) => [a[0], a[1] + (B[j][1] - a[1]) * i / n, a[2] + (B[j][2] - a[2]) * i / n])); await D('touchEnd'); await p.waitForTimeout(200); };
  const k0 = await kutu(); S('ilk yer eskisi gibi', Math.abs(k0.x - 10) < 1 && Math.abs(k0.y - 130) < 1 && Math.abs(k0.w - 172) < 1, yaz(k0));
 
  let m = [k0.x + 60, k0.y + 30]; await git([[1, ...m]], [[1, m[0] + 120, m[1] + 150]]);
  const k1 = await kutu(); S('tek parmakla taşındı', Math.abs(k1.x - k0.x - 120) < 2 && Math.abs(k1.y - k0.y - 150) < 2 && Math.abs(k1.w - k0.w) < 1, yaz(k1));
  S('taşıma büyük haritayı açmadı', await p.evaluate(() => !(document.getElementById('uh-perde')?.style.opacity === '1' && document.getElementById('uh-perde').style.display === 'flex')));
  let o = [k1.x + k1.w / 2, k1.y + k1.h / 2]; await git([[1, o[0] - 25, o[1]], [2, o[0] + 25, o[1]]], [[1, o[0] - 50, o[1]], [2, o[0] + 50, o[1]]]);
  const k2 = await kutu(); S('iki parmakla büyüdü', Math.abs(k2.w / k1.w - 2) < 0.05, yaz(k2));
  o = [k2.x + k2.w / 2, k2.y + k2.h / 2]; await git([[1, o[0] - 90, o[1]], [2, o[0] + 90, o[1]]], [[1, o[0] - 15, o[1]], [2, o[0] + 15, o[1]]]);
  const k3 = await kutu(); S('iki parmakla küçüldü, alt sınırda durdu', Math.abs(k3.w - 84) < 1, yaz(k3));
  o = [k3.x + k3.w / 2, k3.y + k3.h / 2]; await D('touchStart', [1, ...o]); await D('touchStart', [1, ...o], [2, o[0] + 70, o[1]]);
  for (let i = 1; i <= 6; i++) await D('touchMove', [1, ...o], [2, o[0] + 70 + i * 10, o[1]]); await D('touchEnd'); await p.waitForTimeout(150);
  const k4 = await kutu(); S('ikinci parmak kutunun dışına basınca da büyüdü', k4.w > k3.w * 1.6, yaz(k4));
  const j = await p.evaluate(() => { const r = document.getElementById('joystick')?.getBoundingClientRect() || [...document.querySelectorAll('[id*=joy],[id*=stick]')].map((e) => e.getBoundingClientRect()).find((r) => r.width > 60); return [r.x + r.width / 2, r.y + r.height / 2]; });
  o = [k4.x + k4.w / 2, k4.y + k4.h / 2]; await D('touchStart', [1, ...j]); await D('touchMove', [1, j[0] + 40, j[1]]); await D('touchStart', [1, j[0] + 40, j[1]], [2, ...o]);
  for (let i = 1; i <= 5; i++) await D('touchMove', [1, j[0] + 40, j[1]], [2, o[0] - i * 8, o[1] - i * 12]);
  const g = await p.evaluate(() => game.inputDir.x), k5 = await kutu(); await D('touchEnd'); await p.waitForTimeout(100);
  S('koşarken taşınır, joystick bozulmaz', g > 0.5 && Math.abs(k5.w - k4.w) < 1 && Math.abs(k5.y - k4.y + 60) < 3, `yön ${g.toFixed(2)} kutu ${yaz(k5)}`);
  await git([[1, k5.x + 20, k5.y + 20]], [[1, -300, -300]]); const k6 = await kutu(); S('ekrandan taşmaz', k6.x >= 7.9 && k6.y >= 7.9, yaz(k6));
  await git([[1, k6.x + 20, k6.y + 20]], [[1, k6.x + 100, k6.y + 220]]); const k7 = await kutu();
  await D('touchStart', [1, k7.x + 40, k7.y + 20]); await D('touchEnd'); await p.waitForTimeout(400);
  S('kısa dokunuş büyük haritayı açtı', await p.evaluate(() => document.getElementById('uh-perde').style.display === 'flex')); await p.waitForTimeout(2900);
  await p.setViewportSize({ width: 760, height: 340 }); await p.waitForTimeout(500); const k8 = await kutu(); S('yan çevirince ekranda kaldı', k8.x + k8.w <= 760 && k8.y + k8.h <= 340, yaz(k8));
  await p.setViewportSize({ width: 384, height: 670 }); await p.waitForTimeout(400);
  await ac('TR'); await p.waitForTimeout(400); const k9 = await kutu(); S('yeniden açınca yeri ve boyu hatırlandı', ['x', 'y', 'w'].every((a) => Math.abs(k9[a] - k7[a]) < 2), yaz(k9));
  await ac('JP'); await p.waitForTimeout(400); const ka = await kutu(); S('başka ülkede de ekranda', ka.x + ka.w <= 384 && ka.y + ka.h <= 670 && ka.w > 20, yaz(ka));
  S('sayfa hatası yok', !hata.length, hata.slice(0, 3).join(' | '));
} catch (e) { kotu++; console.log('✗ HATA', e.message.slice(0, 400)); } finally { await b.close(); sr.close(); }
process.exit(kotu ? 1 : 0);
