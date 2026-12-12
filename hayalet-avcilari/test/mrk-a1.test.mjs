// MRK-A1: market kapısından açılan mağazada iki farklı satılık araç (en az 500 altın); aynı markette aynı iki tür; para yetmezse
// düğme kapalı; satın alınca para düşer ve sahnede o türde araç olur; menüden açılan mağazada araç bölümü yok.
// Çalıştırma: node test/mrk-a1.test.mjs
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
try {
  const p = await b.newPage({ viewport: { width: 844, height: 390 } });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil','tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion','9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz','1'); });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof marketAc === 'function' && typeof aracSatinKur === 'function');
  const kurulum = await p.evaluate(() => {
    online.mode = null; startGame(); nextLevel(); nextLevel();
    game.paused = false; game.player.invuln = 999;
    if (game.ev && !game.ev.market) { game.ev.market = true; game.ev.marketK = marketAnahtari(); }
    return { seviye: game.level, ev: !!game.ev };
  });
  sonuc.push([`3. bölümde market evi var (bölüm ${kurulum.seviye})`, kurulum.ev && kurulum.seviye === 3]);
  const kartlar = () => [...document.querySelectorAll('#shop-content .shop-item[data-arac]')].map((e) => ({ kod: e.dataset.arac, fiyat: Number(e.dataset.fiyat), kapali: e.querySelector('button').disabled, yazi: e.querySelector('button').textContent }));
  const ilk = await p.evaluate((f) => { save.para = 5000; game.runPara = 0; marketAc(); return eval(f)(); }, `(${kartlar})`);
  sonuc.push([`market kapısından açılınca 2 araç kartı (${ilk.map((k) => k.kod).join(', ')})`, ilk.length === 2]);
  sonuc.push(['iki araç farklı türde', ilk.length === 2 && ilk[0].kod !== ilk[1].kod]);
  sonuc.push([`fiyatlar en az 500 (${ilk.map((k) => k.fiyat).join(', ')})`, ilk.length > 0 && ilk.every((k) => k.fiyat >= 500 && k.fiyat <= 2000)]);
  const ikinci = await p.evaluate((f) => { marketKapat(); marketAc(); return eval(f)(); }, `(${kartlar})`);
  sonuc.push(['aynı bölümde yeniden açınca aynı iki tür', JSON.stringify(ikinci.map((k) => k.kod)) === JSON.stringify(ilk.map((k) => k.kod))]);
  const yetmez = await p.evaluate((f) => { save.para = 100; refreshShop(); const r = eval(f)(); save.para = 5000; refreshShop(); return r; }, `(${kartlar})`);
  sonuc.push(['para yetmezken düğmeler kapalı', yetmez.length === 2 && yetmez.every((k) => k.kapali)]);
  const alim = await p.evaluate(() => {
    const kart = document.querySelector('#shop-content .shop-item[data-arac]');
    const kod = kart.dataset.arac, fiyat = Number(kart.dataset.fiyat);
    const once = save.para + (game.runPara || 0);
    kart.querySelector('button').click();
    const sonra = save.para + (game.runPara || 0);
    return { kod, fiyat, fark: once - sonra, tur: aracTank ? aracTank.tur : null, kapandi: !document.getElementById('screen-shop').classList.contains('active') };
  });
  sonuc.push([`satın alınca para düşer (${alim.fark} = ${alim.fiyat})`, alim.fark === alim.fiyat]);
  sonuc.push([`sahnede o türde araç var (${alim.tur})`, alim.tur === alim.kod]);
  sonuc.push(['satın alınca mağaza kapanır', alim.kapandi]);
  const tekrar = await p.evaluate((a) => { marketAc(); const e = document.querySelector(`#shop-content .shop-item[data-arac="${a}"] button`); const r = e ? { kapali: e.disabled, yazi: e.textContent } : null; marketKapat(); return r; }, alim.kod);
  sonuc.push(['aynı markette alınan araç "Alındı"', !!tekrar && tekrar.kapali && /Alındı/.test(tekrar.yazi)]);
  const menu = await p.evaluate(() => { quitToMenu(); openShop(); return document.querySelectorAll('#shop-content .shop-item[data-arac]').length; });
  sonuc.push(['menüden açılan mağazada araç bölümü yok', menu === 0]);
  sonuc.push(['sayfa hatası yok', hatalar.length === 0]);
} finally { await b.close(); sunucu.close(); }
let k = 0; for (const [ad, ok] of sonuc) { console.log(`${ok ? '✓' : '✗'} ${ad}`); if (!ok) k++; }
if (hatalar.length) console.log(hatalar.join('\n'));
console.log(k ? `HATA: ${k} sınama` : `TAMAM: ${sonuc.length} sınama`); process.exit(k ? 1 : 0);
