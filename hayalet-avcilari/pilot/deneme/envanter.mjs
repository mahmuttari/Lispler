// Türkiye bölümünde çizilen bütün resim anahtarları (kamera haritayı gezer): node envanter.mjs <www>
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const [WWW] = process.argv.slice(2);
const { chromium } = await import('/opt/node22/lib/node_modules/playwright/index.mjs');
const TUR = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.m4a': 'audio/mp4', '.woff2': 'font/woff2' };
const s = http.createServer((q, r) => { const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } const t = TUR[path.extname(f)]; if (t) r.setHeader('Content-Type', t); fs.createReadStream(f).pipe(r); }).listen(0);
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 1 });
await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); });
await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
await p.goto(`http://127.0.0.1:${s.address().port}/index.html`);
await p.waitForFunction(() => typeof startGame === 'function', null, { timeout: 30000 });
await p.waitForTimeout(2000);
const r = await p.evaluate(async () => {
  startGame({ tur: true, ulke: ulkeKodla('TR').sira }); damagePlayer = () => {};
  await new Promise((ok) => setTimeout(ok, 4000));
  game.paused = true;
  const istenen = new Map();
  const asil = window.gorsel;
  window.gorsel = function (k, ...a) { const v = asil.call(this, k, ...a); if (typeof k === 'string') istenen.set(k, (istenen.get(k) || 0) + 1); return v; };
  if (window.engelOnbellegiSil) engelOnbellegiSil(); if (window.zeminKatmaniSil) zeminKatmaniSil(); if (window.engelSuOnbellegiSil) engelSuOnbellegiSil();
  for (const o of game.walls) { try { const k = window.objeResimAnahtari && objeResimAnahtari(o); if (k) istenen.set('OBJE:' + k, 1); } catch (_) {} }
  for (let x = 0; x < game.worldW; x += 300) for (let y = 0; y < game.worldH; y += 200) {
    game.camera.x = x - game.W / 2; game.camera.y = y - game.H / 2; game.player.x = x; game.player.y = y;
    window.render && render(); for (let i = 0; i < 6; i++) render();
  }
  window.gorsel = asil;
  const duvarTur = {}; for (const o of game.walls) { const k = (o.anahtar || o.tur || '?') + (o.donati ? ' (donati)' : ''); duvarTur[k] = (duvarTur[k] || 0) + 1; }
  const donati = {}; for (const q of game._yolculukDonatilar || []) donati[q.tur] = (donati[q.tur] || 0) + 1;
  return { dunya: [game.worldW, game.worldH], aile: turUlkesi() && turUlkesi().aile, duvar: duvarTur, donati,
    su: (game.waters || []).length, diken: (game.spikes || []).length, lav: (game.lavas || []).length,
    sandik: (game.sandiklar || []).length, ev: game.ev ? game.ev.k : null, anahtarlar: [...istenen.keys()].sort() };
});
console.log(JSON.stringify(r, null, 1));
await b.close(); s.close();
