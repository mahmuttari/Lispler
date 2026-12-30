// TTR1: ev (market) ünlü yapının çizilen kutusuna binmez ve ana yolun üstüne konmaz (51 ülke); yer yoksa hiç kurulmaz.
// Çalıştırma: node test/ttr1-yer.test.mjs   (PLAYWRIGHT_MODULE, CHROMIUM; ULKE=18,20 ile yalnız o ülkeler)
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
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--autoplay-policy=no-user-gesture-required'] });
const hatalar = [];
async function sayfaAc(genislik = 390, yukseklik = 844) {
  const p = await b.newPage({ viewport: { width: genislik, height: yukseklik }, deviceScaleFactor: 1 });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof hikayeSahneGoster === 'function' && typeof canliOnizlemeSayisi === 'function');
  return p;
}

try {
  const p = await sayfaAc(844, 390), sec = process.env.ULKE ? process.env.ULKE.split(',').map(Number) : [...Array(51)].map((_, i) => i + 1);
  let evli = 0; const evsiz = [];
  for (const ulke of sec) {
    const o = await p.evaluate((ulke) => {
      save.dunyaTuru = { acik: 51, damgalar: {}, bitti: 0 };
      startGame({ tur: true, ulke });
      const E = game.ev, kod = turUlkesi().kod, kes = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
      const r = { kod, ev: !!E, bin: [] };
      if (E) { const Z = game._yolculukDuzen.zones, F = { x: E.x + E.duvar.bicim[0].x, y: E.y + E.duvar.bicim[0].y, w: E.duvar.bicim[0].w, h: E.duvar.bicim[0].h }; r.yolda = yolculukEvYolda(F, yolculukAnaYol(Z[E.bolge - 1], E.bolge > 1 ? Z[E.bolge - 2].gate.cy : game.worldH / 2)); r.yer = [Math.round(E.x), Math.round(E.y), E.bolge, E.kademe, E.k]; }
      if (E) for (const w of game.walls) if (w.anahtar && w !== E.duvar) { const k = yolculukCizilenKutu(w, w.tur, kod); if (kes(E, k)) r.bin.push([w.anahtar, Math.round(k.x), Math.round(k.y)]); }
      if (game.hatira) { // hatıraya 40 px'ten yakın, başlangıçtan yürünen bir yer var mı
        const bas = yolculukBaslangic(), h = game.hatira, acik = game.kopruAcik; game.kopruAcik = acik.map(() => true);
        r.hatira = [[0, 0], [20, 0], [-20, 0], [0, 20], [0, -20]].some(([x, y]) => yolculukYuruyebilir(h.x + x, h.y + y, 18) && pikapAcikMi(h.x + x, h.y + y, true)) && yolculukYolVarMi(bas.x, bas.y, h.x, h.y); game.kopruAcik = acik;
      }
      return r;
    }, ulke);
    if (o.ev) evli++; else evsiz.push(o.kod);
    sina(`${ulke} ${o.kod}: hatıra var ve ulaşılıyor`, () => assert.equal(o.hatira, true));
    if (o.ev) sina(`${ulke} ${o.kod}: ev ana yolun üstünde değil`, () => assert.equal(o.yolda, false, JSON.stringify(o.yer)));
    sina(`${ulke} ${o.kod}: ev yapıya binmiyor`, () => assert.deepEqual(o.bin, []));
  }
  // ad73cccd'de 14 ülke evsizdi (yol ve yapı denetimi yokken bile); 3. kademe dördüne yer buldu. Bu ondan başka evsiz ülke olmamalı.
  const TABAN = ['UA', 'PL', 'FR', 'MA', 'SD', 'UZ', 'ID', 'PH', 'JP', 'RU'];
  sina(`evli ülke ${evli}/${sec.length}, evsiz: ${evsiz.join(' ') || 'yok'}`, () => assert.deepEqual(evsiz.filter((k) => !TABAN.includes(k)), []));
  sina('sayfa hatası yok', () => assert.deepEqual(hatalar, []));
} finally { await b.close(); sunucu.close(); }
console.log(sonuclar.join('\n'));
if (sonuclar.some((s) => s[0] === '✗')) process.exit(1);
