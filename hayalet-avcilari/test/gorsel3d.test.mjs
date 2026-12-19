// Hayalet Avcıları (MSH5 sonrası): avcı bakış yönü ve durağan Meshy karesi — çevrimdışı sınama.
// Eski k3-*/kar-*/kart-* kare yolu (karakter3dKare/karakter3dCiz), 2D kod çizimi ve kodla silah kaldırıldı. Kalanlar: 3D çizilemezse
// drawCharacter durağan Meshy karesini basar; sola bakarken (bakisSol) yatay aynalanır; oyun döngüsünde bakış yönü ateşte hedefe,
// yürürken hareket yönüne bakar. Çalıştırma: node test/gorsel3d.test.mjs (Playwright + Chromium)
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

// Diskteki görsel listesi: sahte kareler koymadan önce gerçek resimlerin yüklenmesi beklenir (namlu alevi kareleri dahil)
const LISTE = JSON.parse(fs.readFileSync(path.join(WWW, 'gorsel', 'liste.js'), 'utf8').match(/= (\{.*\});/)[1]);

const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
const hatalar = [];
const p = await b.newPage({ viewport: { width: 844, height: 390 } });
p.on('pageerror', (e) => hatalar.push(e.message));
await p.addInitScript(() => { window.GORSEL_HEPSI = true; /* YUK1: bu test bütün resimleri açılışta yükler */ localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); });
await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
await p.goto(adres, { waitUntil: 'load' });
await p.waitForFunction(() => typeof meshyKareCiz === 'function' && typeof startGame === 'function');
await p.waitForFunction((n) => Object.keys(GORSEL).length === n, Object.keys(LISTE).length, { timeout: 30000 });
// Bu sınama durağan Meshy karesi yolunu doğrular; canlı 3D avcı katmanı (uc-avci.test.mjs) kapatılır.
await p.evaluate(() => { if (window.UcAvci && typeof UcAvci.kapat === 'function') UcAvci.kapat(); });
try {
  // 1) 3D yokken drawCharacter durağan Meshy karesini basar; sola bakarken (bakisSol) yatay aynalanır, sağa bakarken aynalanmaz
  const bakis = await p.evaluate(() => {
    const ciz = (bakisSol) => {
      const c = document.createElement('canvas'); c.width = c.height = 240; const x = c.getContext('2d');
      const scaleler = []; const asilScale = x.scale.bind(x);
      x.scale = (a, b) => { scaleler.push([a, b]); return asilScale(a, b); };
      const kaynaklar = []; const asil = x.drawImage.bind(x);
      x.drawImage = (im, ...a) => { kaynaklar.push(im && (im.src || im.__kaynak) ? (im.src || im.__kaynak).split('/').pop() : 'tuval'); return asil(im, ...a); };
      x.save(); drawCharacter(x, 'kinkin', 0, 120, 150, 70, 0, 0, 0, 0, '', bakisSol); x.restore();
      return { scaleler, kaynaklar };
    };
    return { sola: ciz(true), saga: ciz(false) };
  });
  const aynaladi = (r) => r.scaleler.some((s) => s[0] === -1 && s[1] === 1);
  sina('bakisSol true iken Meshy durağan karesi yatay aynalı (scale(-1, 1)) çizilir; kaynak meshy-kinkin (GL4: kare tablosu yok)', () => {
    assert.equal(aynaladi(bakis.sola), true);
    assert.deepEqual(bakis.sola.kaynaklar, ['meshy-kinkin.webp']); // GL4: durağan kare
  });
  sina('bakisSol false iken scale(-1, 1) yapılmaz', () => { assert.equal(aynaladi(bakis.saga), false); assert.deepEqual(bakis.saga.kaynaklar, ['meshy-kinkin.webp']); });

  // 2) Oyun döngüsü: bakış yönü ateşte hedefe, yürürken hareket yönüne bakar; dikey yürüyüş son yönü bozmaz (titreme yok)
  const dongu = await p.evaluate(() => {
    const o = {};
    startGame(); game.paused = true;
    game.spawnTimer = 1e9; game.bot = null; game.ghosts = []; game.player.invuln = 0;
    game.camera.x = game.player.x - game.W / 2; game.camera.y = game.player.y - game.H / 2;
    const adim = () => { for (let i = 0; i < 3; i++) update(1 / 30, performance.now()); };
    const hayaletKoy = (dx) => { // oyuncunun belirttiği yanına dayanıklı bir hayalet koy
      game.ghosts = [{ x: game.player.x + dx, y: game.player.y, r: 22, speed: 0, hp: 999, maxHp: 999, size: 40 }];
      game.lastFire = 1e9; // bu sinamada atış yapılmaz
      adim();
    };
    hayaletKoy(-150); o.hedefSol = game.player.bakisSol;
    hayaletKoy(150); o.hedefSag = game.player.bakisSol;
    game.ghosts = []; game.player.bakisSol = false;
    game.inputDir.x = -1; game.inputDir.y = 0; adim();
    o.solaYurudu = game.player.bakisSol;
    game.inputDir.x = 0; game.inputDir.y = -1; adim();
    o.dikeyYuruyus = game.player.bakisSol;
    game.inputDir.x = 0; game.inputDir.y = 0;
    return o;
  });
  sina('oyun döngüsü: soldaki hayalete bakınca sola, sağdakine sağa döner', () => {
    assert.equal(dongu.hedefSol, true);
    assert.equal(dongu.hedefSag, false);
  });
  sina('sola yürüyünce sola bakar; dikey yürüyüş bakış yönünü değiştirmez (son yön korunur)', () => {
    assert.equal(dongu.solaYurudu, true);
    assert.equal(dongu.dikeyYuruyus, true);
  });

  sina('sayfa hatası yok', () => { assert.deepEqual(hatalar, []); });
} catch (e) {
  sonuclar.push(`✗ akış yarıda kaldı: ${e.message.split('\n')[0]}`);
} finally {
  await b.close();
  sunucu.close();
}
sonuclar.forEach((s) => console.log(s));
const kalan = sonuclar.filter((s) => s.startsWith('✗'));
assert.equal(kalan.length, 0, `${kalan.length} sınama başarısız`);
console.log(`TAMAM: ${sonuclar.length} sınama`);
