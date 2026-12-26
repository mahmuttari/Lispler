// ULK-AD1: Dünya Turu'nda HUD'da ülke adı görünür; dil değişince çevrilir; klasik oyunda yok; 340 px'te taşma yok.
// Çalıştırma: node test/ulk-ad1.test.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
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

async function sayfa(dil, en, boy) {
  const p = await b.newPage({ viewport: { width: en, height: boy } });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript((d) => { localStorage.setItem('hayaletAvcilariDil', d); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); }, dil);
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof updateHUD === 'function' && typeof ulkeSirada === 'function');
  return p;
}
const hudOku = (p) => p.evaluate(() => { updateHUD(); const e = document.getElementById('hud-ulke'); return e ? { t: e.textContent, g: getComputedStyle(e).display !== 'none' } : { t: '', g: false }; });

try {
  const p = await sayfa('tr', 844, 390);
  await p.evaluate(() => { online.mode = null; startGame({ tur: true, ulke: 1 }); game.paused = true; });
  const u1 = await p.evaluate(() => ulkeSirada(1).ad);
  let h = await hudOku(p);
  sonuc.push([`ülke 1 adı HUD'da görünür (${h.t})`, h.g && h.t.includes(u1)]);
  await p.evaluate(() => { nextLevel(); });
  const u2 = await p.evaluate(() => ulkeSirada(2).ad);
  h = await hudOku(p);
  sonuc.push([`sonraki ülkeye geçince ad yenilenir (${h.t})`, h.g && h.t.includes(u2) && !h.t.includes(u1 + ' ') ]);
  await p.evaluate(() => { game.running = false; online.mode = null; startGame(); game.paused = true; });
  h = await hudOku(p);
  sonuc.push(['klasik oyunda ülke adı yok', !h.g && h.t === '']);
  await p.close();

  const pe = await sayfa('en', 844, 390);
  await pe.evaluate(() => { online.mode = null; startGame({ tur: true, ulke: 2 }); game.paused = true; });
  h = await hudOku(pe);
  sonuc.push([`dil en: İngilizce ad (${h.t})`, h.g && h.t.includes('Ukraine') && !h.t.includes('Ukrayna')]);
  await pe.close();

  const pd = await sayfa('tr', 340, 700);
  const uzun = await pd.evaluate(() => { let en = 1, b = 0; for (let i = 1; i <= ULKE_SAYISI; i++) { const a = ulkeSirada(i).ad.length; if (a > b) { b = a; en = i; } } return en; });
  await pd.evaluate((n) => { online.mode = null; startGame({ tur: true, ulke: n }); game.paused = true; }, uzun);
  h = await hudOku(pd);
  const olcu = await pd.evaluate(() => { const e = document.getElementById('hud-ulke').getBoundingClientRect(); return { sag: e.right, sw: document.documentElement.scrollWidth }; });
  sonuc.push([`340 px'te yatay taşma yok (sağ ${Math.round(olcu.sag)}, sw ${olcu.sw})`, h.g && olcu.sag <= 340 && olcu.sw <= 340]);
  await pd.close();
  sonuc.push(['sayfa hatası yok', hatalar.length === 0]);
} catch (e) {
  sonuc.push(['sınama hatasız çalıştı: ' + e.message, false]);
} finally { await b.close(); sunucu.close(); }
let k = 0; for (const [ad, ok] of sonuc) { console.log(`${ok ? '✓' : '✗'} ${ad}`); if (!ok) k++; }
if (hatalar.length) console.log(hatalar.join('\n'));
console.log(k ? `HATA: ${k} sınama` : `TAMAM: ${sonuc.length} sınama`); process.exit(k ? 1 : 0);
