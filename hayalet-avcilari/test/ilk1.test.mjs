// ILK1 (29 Aralık 2026): oyuncu ekranı görmeden hayalet doğmaz ve ateş edilmez — çevrimdışı sınama.
// 1) Eşzamanlı başlatmada (çevrimiçi yol) harita resimleri geç gelirse hayalet, resimler gelip en az ~1 sn görüldükten sonra doğar.
// 2) Kurucu, öbür oyuncu ekranını görene dek (hz: 0 → bölüm) doğumu bekletir; ses vermeyen oyuncu en çok ~6 sn beklenir.
// 3) Ekranı açılmamış çevrimiçi oyuncu ateş etmez, hasar almaz.
// Çalıştırma: node test/ilk1.test.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4' };
let tut = false; const bekleyen = [];
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  const ver = () => { r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); };
  if (tut && path.basename(f).startsWith('uh-')) bekleyen.push(ver); else ver();
}).listen(0);
let hata = 0;
const sina = (ad, k, ek = '') => { console.log(`${k ? '✓' : '✗'} ${ad}${k ? '' : ' ' + ek}`); if (!k) hata++; };
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
try {
  const p = await b.newPage({ viewport: { width: 844, height: 390 } });
  p.on('pageerror', (e) => { console.log('✗ sayfa hatası', e.message); hata++; });
  await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); localStorage.setItem('hayaletAvcilariIlkGoruntu', '1'); });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(`http://127.0.0.1:${sunucu.address().port}/index.html`, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && window.UlkeHarita);
  await p.waitForTimeout(1500);

  tut = true;
  await p.evaluate(() => startGame({ tur: true, ulke: 1 }));
  await p.waitForTimeout(4000);
  let d = await p.evaluate(() => ({ h: game.ghosts.length, atis: game.lastFire, hazir: UlkeHarita.resimHazir, sure: game.levelTimer }));
  sina('harita resimleri inmeden hayalet yok, atış yok (oyun kareleri ilerlerken)', !d.hazir && d.h === 0 && !d.atis && d.sure > 0, JSON.stringify(d));
  tut = false; bekleyen.splice(0).forEach((f) => f());
  await p.waitForFunction(() => UlkeHarita.resimHazir);
  const t0 = Date.now();
  await p.waitForFunction(() => game.ghosts.length > 0, null, { timeout: 20000 });
  sina('resimler gelince en az ~1 sn sonra hayalet doğar', Date.now() - t0 >= 900, `${Date.now() - t0} ms`);

  d = await p.evaluate(() => {
    const yedek = [online.mode, online.uid, online.cachedRoom], o = {}, ileri = (n) => { for (let i = 0; i < n; i++) ilkGoruntuGuncelle(0.05); };
    online.mode = 'host'; online.uid = 'a'; const k = { hz: 1 }; online.cachedRoom = { players: { a: { hz: 1 }, b: k } };
    ilkGoruntuBasla(true); ileri(1);
    const hp = game.player.hp; game.player.invuln = 0; damagePlayer(); o.hasarsiz = game.player.hp === hp;
    o.kendi = ilkGoruntuBekliyor(); ileri(30); o.gordu = !ilkGoruntuBekliyor();
    o.eskiHz = ilkGoruntuKilit(); k.hz = 0; ileri(1); o.sifir = ilkGoruntuKilit(); k.hz = 1; ileri(1); o.acildi = !ilkGoruntuKilit();
    online.cachedRoom.players.c = {}; o.sonradan = !ilkGoruntuKilit();
    ilkGoruntuBasla(true); ileri(30); window.__yedek = yedek; o.sessizBekle = ilkGoruntuKilit();
    game.paused = true; return o;
  });
  sina('ekranı açılmamış çevrimiçi oyuncu hasar almaz', d.hasarsiz && d.kendi);
  sina('kurucu öbür oyuncunun ekranını bekler, hazır olunca doğum açılır', d.gordu && d.eskiHz && d.sifir && d.acildi, JSON.stringify(d));
  sina('sonradan katılan oyuncu açılmış doğumu durdurmaz', d.sonradan);
  await p.waitForTimeout(6300);
  sina('ses vermeyen oyuncu en çok ~6 sn beklenir', await p.evaluate(() => { const a = !ilkGoruntuKilit(); [online.mode, online.uid, online.cachedRoom] = window.__yedek; return a; }) && d.sessizBekle);
} finally { await b.close(); sunucu.close(); }
console.log(hata ? `${hata} hata` : 'ILK1 tamam'); process.exit(hata ? 1 : 0);
