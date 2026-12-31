// Hayalet Avcıları — IZ2 (BAL3'te yumuşatıldı): bombanın düştüğü yerde 10 sn kalan, zamanla soğuyan soluk iz (kızgın → kızıl → koyu yanık → silinir; alfa <= 0,45).
// Çalıştırma: node test/iz2.test.mjs   (IZ2_PNG=<klasör> verilirse 0,5 / 10 / 40 sn anları PNG olarak kaydedilir)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4' };
const sonuclar = [];
function sina(ad, fn) {
  try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); }
}

const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
const hatalar = [];
try {
  const p = await b.newPage({ viewport: { width: 844, height: 390 } });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof aePatlamaEkle === 'function' && !!gorsel('esya-bomba'));

  await p.evaluate(() => {
    window.__sahne = () => {
      startGame(); game.paused = false; game.running = true; game.spawnTimer = 1e9; game.bot = null;
      game.walls = []; game.waters = []; game.spikes = []; game.lavas = [];
      game.ghosts = []; game.pickups = []; game.projectiles = []; game.enemyProjectiles = []; game.effects = []; game.particles = [];
      const P = game.player; P.dead = false; P.invuln = 1e9; P.hp = 99; P.maxHp = 99; P.range = 0; game.pet = null;
      game.camera.x = P.x - game.W / 2; game.camera.y = P.y - game.H / 2;
      AE.ekran.length = 0; AE.patlamalar.length = 0; AE.enkaz.length = 0; AE.dumanlar.length = 0; AE.izler.length = 0; AE.bombalar.length = 0; AE.kalkis.length = 0;
      AE.sars = { bas: 0, sure: 0, guc: 0 };
      animEfektleri.length = 0;
      window.__t = performance.now();
      return P;
    };
    window.__gh = (x, y, ek = {}) => { const g = Object.assign({ x, y, r: 22, speed: 0, hp: 100, maxHp: 100, size: 40 }, ek); game.ghosts.push(g); return g; };
    window.__ilerle = (sn, fn) => { const n = Math.round(sn * 60); for (let i = 0; i < n; i++) { window.__t += 1000 / 60; update(1 / 60, window.__t); if (fn) fn(i); } };
    // Çizim çağrılarını sayan bağlam
    window.__sayan = () => {
      const c = document.createElement('canvas'); c.width = game.W; c.height = game.H;
      const x = c.getContext('2d');
      const S = { drawImage: 0, fill: 0, stroke: 0, lighter: 0, grad: 0, ctx: x };
      for (const ad of ['drawImage', 'fill', 'stroke']) { const o = x[ad].bind(x); x[ad] = (...a) => { S[ad]++; if (x.globalCompositeOperation === 'lighter' && ad === 'drawImage') S.lighter++; return o(...a); }; }
      for (const ad of ['createRadialGradient', 'createLinearGradient']) { const o = x[ad].bind(x); x[ad] = (...a) => { S.grad++; return o(...a); }; }
      return S;
    };
  });


  const r = await p.evaluate(() => {
    const P = __sahne(), t0 = window.__t, x = P.x + 80, y = P.y;
    aePatlamaEkle(x, y, 200, 'bomba', false, t0);
    const olc = (sn) => { const S = __sayan(); let kor = 0; const fr = S.ctx.fillRect.bind(S.ctx); S.ctx.fillRect = (...a) => { kor++; return fr(...a); }; S.ctx.translate(-game.camera.x, -game.camera.y); aePatlamaZeminCiz(S.ctx, t0 + sn * 1000); return { iz: AE.izler.length, img: S.drawImage, fill: S.fill, kor, grad: S.grad }; };
    const o = { a05: olc(0.5), a10: olc(2.5), a24: olc(3.5), a40: olc(6), a59: olc(9.5) };
    const ikinci = olc(5); o.grad2 = ikinci.grad;
    o.a61 = olc(10.5);
    // Az hareket: soğuma yine görünür (nabız/titreşim yok)
    AE.izler.length = 0; aePatlamaEkle(x, y, 200, 'bomba', false, t0);
    const eski = window.aeAzHareket; window.aeAzHareket = () => true;
    try { o.az = olc(3); } finally { window.aeAzHareket = eski; }
    // Çok bomba: üst sınır
    AE.izler.length = 0; for (let i = 0; i < 25; i++) aePatlamaEkle(x + i * 5, y, 200, 'bomba', false, t0);
    o.sinir = AE.izler.length;
    return o;
  });
  sina('iz 10 sn boyunca kalır, 10,5. sn\'de silinir', () => { assert.equal(r.a59.iz, 1); assert.equal(r.a61.iz, 0); });
  sina('ilk anlarda kızgın ışıma + korlar (sprite ve noktalar çizilir)', () => { assert.ok(r.a05.img >= 4, JSON.stringify(r.a05)); assert.ok(r.a05.kor >= 5, JSON.stringify(r.a05)); }); // img: çatlak leke (BAL2) + yumuşak yanık + 2 ışıma sprite'ı
  sina('soğudukça ışıma ve korlar azalır', () => { assert.ok(r.a10.kor < r.a05.kor, JSON.stringify([r.a05, r.a10])); assert.ok(r.a24.img >= 1); });
  sina('4 sn sonra yalnız koyu yanık + çatlak leke kalır (ışıma yok)', () => { assert.equal(r.a40.img, 2); assert.equal(r.a40.kor, 0); assert.equal(r.a40.fill, 0); assert.equal(r.a59.img, 2); });
  sina('karede gradyan üretilmez (sprite önbellekli)', () => assert.equal(r.grad2, 0));
  sina('az harekette de soğuma görünür (çatlak leke + yanık resmi, kor yok, renkli dolgu)', () => { assert.equal(r.az.img, 2); assert.equal(r.az.kor, 0); assert.equal(r.az.fill, 1, JSON.stringify(r.az)); });
  sina('iz sayısı sınırlı (en çok 12; yakın izler tazelenir)', () => assert.ok(r.sinir <= 12 && r.sinir >= 1, String(r.sinir)));
  if (process.env.IZ2_PNG) {
    fs.mkdirSync(process.env.IZ2_PNG, { recursive: true });
    await p.setViewportSize({ width: 390, height: 844 });
    for (const sn of [0.5, 3, 7]) {
      await p.evaluate((sn) => { const P = __sahne(); AE.izler.length = 0; aePatlamaEkle(P.x, P.y - 120, 200, 'bomba', false, window.__t - sn * 1000); render(); }, sn);
      await p.waitForTimeout(150);
      await p.screenshot({ path: path.join(process.env.IZ2_PNG, `iz2-${String(sn).replace('.', '')}.png`) });
    }
  }
} finally {
  await b.close(); sunucu.close();
}
if (hatalar.length) sonuclar.push('✗ sayfa hatası: ' + hatalar.slice(0, 3).join(' | ')); else sonuclar.push('✓ sayfa hatası yok');
console.log(sonuclar.join('\n'));
if (sonuclar.some((s) => s.startsWith('✗'))) { console.error('AssertionError: başarısız sınama var'); process.exit(1); }
