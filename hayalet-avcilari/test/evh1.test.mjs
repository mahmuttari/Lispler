// Hayalet Avcıları EVH1: ülke geçişinde ev yeri aranırken oyun donmaz, evin yeri de değişmez (kurucu ve konuk haritayı ayrı kurar).
// YER, hızlandırmadan önceki kodla (d38e1e50) ölçüldü: [x, y, bölge, kademe], null = o ülkede eve yer yok. Harita bilerek değişirse yeniden ölçülür.
// Çalıştırma: node test/evh1.test.mjs   (Playwright + Chromium; ağ gerekmez)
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

const YER = {1: [2133.846, 1460, 3, 0], 2: null, 5: [4716.755, 6573.069, 2, 1], 7: [2070.288, 525.907, 2, 2], 14: [2395.96, 506.939, 3, 0], 27: [6632.95, 5974.596, 5, 0], 36: [2462.854, 4551.487, 4, 3], 37: [5515.841, 3000, 1, 3], 39: null, 43: null, 49: [3174.138, 5533.423, 6, 3], 51: [1083.478, 3001.128, 5, 0]};
const p = await b.newPage({ viewport: { width: 844, height: 390 } });
p.on('pageerror', (e) => hatalar.push(e.message));
await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); });
await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
await p.goto(`http://127.0.0.1:${sunucu.address().port}/index.html`, { waitUntil: 'load' });
await p.waitForFunction(() => typeof startGame === 'function' && typeof yolculukEvKur === 'function');
await p.evaluate(() => {
  window.__say = 0; let ic = false; const y = window.yolculukYuruyebilir, e = window.yolculukEvKur;
  window.yolculukYuruyebilir = function (...a) { if (ic) __say++; return y(...a); };
  window.yolculukEvKur = function (...a) { ic = true; try { return e.apply(this, a); } finally { ic = false; } };
});
for (const [n, yer] of Object.entries(YER)) {
  const o = await p.evaluate((n) => { __say = 0; startGame({ tur: true, ulke: n }); const e = game.ev, y = (v) => Math.round(v * 1000) / 1000; return { ev: e ? [y(e.x), y(e.y), e.bolge, e.kademe] : null, duvar: game.walls.filter((w) => w.ev).length, say: __say, hucre: Math.ceil(game.worldW / 40) * Math.ceil(game.worldH / 40) }; }, +n);
  ok(`${n}. ülke: evin yeri aynı, duvarı tek`, JSON.stringify(o.ev) === JSON.stringify(yer) && o.duvar === (yer ? 1 : 0), { beklenen: yer, ...o });
  ok(`${n}. ülke: haritanın her noktası en çok iki kez denetlenir`, o.say < o.hucre * 2 + 2000, o);
}
ok('sayfa hatası yok', !hatalar.length, hatalar);
console.log(sonuclar.join('\n')); await b.close(); sunucu.close();
if (sonuclar.some((s) => s.startsWith('✗'))) process.exit(1);
