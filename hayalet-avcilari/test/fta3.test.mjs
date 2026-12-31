// Hayalet Avcıları FTA3: çevrimiçinde 📷 düğmesi oyuncu listesinin, başka düğmelerin, küçük haritanın ve bulma kartının üstüne binmez.
// Çalıştırma: node test/fta3.test.mjs [ekran klasörü]   (Playwright + Chromium; ağ gerekmez)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.m4a': 'audio/mp4', '.woff2': 'font/woff2' };
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const sonuclar = [], hatalar = [];
const ok = (ad, kosul, ek = '') => sonuclar.push(`${kosul ? '✓' : '✗'} ${ad}${kosul ? '' : ' ' + JSON.stringify(ek)}`);
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));

const EKRAN = process.argv[2];
for (const [dil, en, boy] of [['tr', 844, 390], ['tr', 390, 844], ['tr', 667, 375], ['tr', 360, 640], ['ar', 844, 390], ['ar', 390, 844], ['tr', 1280, 800]]) {
  const et = `${dil} ${en}x${boy}`, p = await b.newPage({ viewport: { width: en, height: boy }, hasTouch: true });
  p.on('pageerror', (e) => hatalar.push(`${et}: ${e.message}`));
  await p.addInitScript((d) => { localStorage.setItem('hayaletAvcilariDil', d); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); }, dil);
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(`http://127.0.0.1:${sunucu.address().port}/index.html`, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof ftaDugme === 'function' && typeof kolGoster === 'function');
  await p.evaluate(() => {
    localStorage.setItem(VERSION_KEY, APP_VERSION); save.playerName = 'Deneme1'; startGame(); game.ghosts = []; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9; game.player.invuln = 1e9;
    window.__olc = () => {
      ftaDugme(true); const f = document.getElementById('fta-btn'), x = f.offsetLeft, y = f.offsetTop, w = f.offsetWidth, h = f.offsetHeight;
      const binen = [...document.querySelectorAll('button:not(#fta-btn), .takim-oyuncu, .hud-sira > *, .hud-left > *, #uh-harita, #joystick, #yolculuk-hud, .kol-bildirim')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.height && e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && r.right > x && r.left < x + w && r.bottom > y && r.top < y + h; }).map((e) => e.id || e.className || e.tagName);
      return { x, y, w, h, binen, icerde: x >= 0 && y >= 0 && x + w <= innerWidth && y + h <= innerHeight, orta: Math.hypot(x + w / 2 - innerWidth / 2, y + h / 2 - innerHeight / 2), ozel: !!f.style.left };
    };
  });
  await bekle(500);
  const tek = await p.evaluate(() => { document.querySelectorAll('#bld-yigin > .kol-bildirim').forEach((e) => e.remove()); return __olc(); });
  ok(`${et}: tek kişilik oyunda alışılmış yerinde`, !tek.ozel && tek.icerde, tek);
  await p.evaluate(() => {
    online.mode = 'host'; online.uid = 'ben'; online.remotePlayers = Object.fromEntries([2, 3, 4].map((n) => ['u' + n, { name: 'Deneme' + n, hp: 3, maxHp: 3 }])); takimCiz(performance.now() + 1e6);
    let k = document.getElementById('uh-harita'); if (!k) { k = document.createElement('div'); k.id = 'uh-harita'; document.getElementById('screen-game').appendChild(k); }
    k.style.cssText = `position:fixed;left:${innerWidth > innerHeight ? 10 : 10}px;top:130px;width:144px;height:118px;background:#48f8;z-index:30`;
  });
  await bekle(1000); // bildirim yığını uzayan listenin altına iner (bildirim.js)
  const dort = await p.evaluate(() => { document.querySelectorAll('.kol-bildirim').forEach((e) => e.remove()); return __olc(); });
  ok(`${et}: dört oyuncuda hiçbir şeye binmez`, !dort.binen.length && dort.icerde && dort.orta > 95, dort);
  await p.evaluate(() => { __olc(); kolGoster({ id: KOL_SERILER[0].kartlar[0][0], yeni: true }, 0, 0); }); await bekle(380);
  const kart = await p.evaluate(() => __olc());
  ok(`${et}: bulma kartı gelince de binmez, düğme yerinden oynamaz`, !kart.binen.length && kart.x === dort.x && kart.y === dort.y, { dort, kart });
  if (EKRAN) await p.screenshot({ path: path.join(EKRAN, `fta3-${dil}-${en}.png`) });
  const el = await p.evaluate(({ x, y }) => { // oyuncunun sohbet düğmesini taşıdığı yer korunur, 📷 ondan kaçar
    const e = document.createElement('button'); e.id = 'dene-btn'; e.style.cssText = `position:fixed;left:${x}px;top:${y}px;width:56px;height:56px;z-index:45`; document.body.appendChild(e);
    const o = __olc(), r = e.getBoundingClientRect(); e.remove(); return { ...o, ayni: r.left === x && r.top === y };
  }, dort);
  ok(`${et}: taşınmış düğmenin yeri korunur, 📷 kenara çekilir`, el.ayni && !el.binen.length && el.icerde, el);
  await p.close();
}
ok('sayfa hatası yok', !hatalar.length, hatalar);
console.log(sonuclar.join('\n')); await b.close(); sunucu.close();
if (sonuclar.some((s) => s.startsWith('✗'))) process.exit(1);
