// Hayalet Avcıları: PRT3 3B bölüm geçiş portalı (Meshy modeli, portal-3d.js) — çevrimdışı sınama.
// Model yüklenir, sprite ve ölçüler geçerli; portal aşamasında sprite çizilir; Portal3D yokken eski kod yolu çizer; sayfa hatası yok.
// Çalıştırma: node test/prt3.test.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.m4a': 'audio/mp4', '.webp': 'image/webp', '.glb': 'model/gltf-binary' };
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

const b = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium',
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
const hatalar = [];

async function sayfa() {
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'no-preference' });
  const p = await c.newPage();
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(() => {
    localStorage.setItem('hayaletAvcilariDil', 'tr');
    localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof aePortalCiz === 'function');
  await p.evaluate(() => {
    const cv = document.createElement('canvas'); cv.width = 260; cv.height = 320;
    window.__cv = cv; window.__cx = cv.getContext('2d', { willReadFrequently: true });
    window.__durum = (asama, portalYas, ek, now) => ({ aktif: true, yolculuk: true, asama, portalX: 130 + game.camera.x, portalY: 160 + game.camera.y, portalBas: now - portalYas, portalAcik: portalYas > 400, wipeBas: ek < 0 ? 0 : now - ek * 600 });
    window.__ciz = (s, now) => { __cx.setTransform(1, 0, 0, 1, 0, 0); __cx.clearRect(0, 0, 260, 320); __cx.translate(-game.camera.x, -game.camera.y); aePortalCiz(__cx, s, now); __cx.setTransform(1, 0, 0, 1, 0, 0); return __cx.getImageData(0, 0, 260, 320).data; };
    window.__dolu = (a) => { let n = 0; for (let i = 3; i < a.length; i += 4) if (a[i] > 20) n++; return n; };
    if (game.running) endGame(false);
    online.mode = null; online.roomId = null;
    startGame(); game.paused = false; game.bot = null;
    game.ghosts = []; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9;
    game.camera.x = 0; game.camera.y = 0;
  });
  return { p, c };
}

try {
  const { p, c } = await sayfa();
  // 1) Model yüklenir
  const yuk = await p.evaluate(async () => {
    const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
    const t0 = performance.now();
    while (!window.Portal3D && performance.now() - t0 < 5000) await bekle(50);
    if (!window.Portal3D) return { yok: true };
    Portal3D.hazirla();
    while (!Portal3D.hazir() && !Portal3D.hata && performance.now() - t0 < 20000) await bekle(100);
    const sp = Portal3D.sprite(), o = Portal3D.olcu();
    let dolu = 0;
    if (sp) { const d = sp.getContext('2d').getImageData(0, 0, sp.width, sp.height).data; for (let i = 3; i < d.length; i += 4) if (d[i] > 20) dolu++; }
    return { yok: false, hazir: Portal3D.hazir(), hata: !!Portal3D.hata, w: sp ? sp.width : 0, h: sp ? sp.height : 0, dolu, o: o ? Object.assign({}, o) : null, sure: Math.round(performance.now() - t0) };
  });
  sina(`Portal3D modeli 20 sn içinde yüklenir (${yuk.sure} ms)`, () => {
    assert.equal(yuk.yok, false, 'Portal3D yok');
    assert.equal(yuk.hata, false, 'yükleme hatası');
    assert.equal(yuk.hazir, true, 'hazir() false');
  });
  sina('sprite boyutu > 0 ve boş değil', () => {
    assert.ok(yuk.w > 0 && yuk.h > 0, `${yuk.w}x${yuk.h}`);
    assert.ok(yuk.dolu > 1000, `dolu piksel ${yuk.dolu}`);
  });
  sina('olcu() alanları sonlu', () => {
    assert.ok(yuk.o, 'olcu yok');
    for (const a of ['ayakX', 'ayakY', 'aynaX', 'aynaY', 'aynaRX', 'aynaRY', 'w', 'h']) assert.ok(Number.isFinite(yuk.o[a]), a);
    assert.ok(yuk.o.aynaRX > 0 && yuk.o.aynaRY > 0, 'ayna yarıçapı');
    assert.ok(yuk.o.aynaY < yuk.o.ayakY, 'ayna ayağın üstünde');
  });

  // 2) Portal aşamasında sprite çizilir, portal bölgesi dolu
  const cz = await p.evaluate(() => {
    const sp = Portal3D.sprite();
    let kullanildi = 0, gecit = 0;
    const eski = CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage = function (im) {
      if (sp && im === sp) kullanildi++;
      if (im instanceof HTMLImageElement && /gecit/.test(im.src)) gecit++;
      return eski.apply(this, arguments);
    };
    const t0 = 100000;
    let bosta = 0, girerken = 0, hata = null;
    try {
      bosta = __dolu(__ciz(__durum('portal', 3000, -1, t0), t0));
      girerken = __dolu(__ciz(__durum('kapan', 3000, 0.5, t0), t0));
      // oyun içi tam kare de çizilsin (gec1DunyaCiz yolu)
      game.gec1 = { aktif: true, asama: 'portal', yolculuk: true, portalX: game.player.x + 140, portalY: game.player.y, portalBas: performance.now() - 1500, portalAcik: true, otoBas: 1e15, wipeBas: 0, wipeX: 0, wipeY: 0, kartBas: 0, mod: 'iris', bas: 0, online: false };
      render();
    } catch (e) { hata = String((e && e.message) || e); }
    game.gec1 = null;
    CanvasRenderingContext2D.prototype.drawImage = eski;
    // Avcı ayna merkezine çekilir
    const P = { x: 100, y: 100, dead: false };
    let son = null;
    game.gec1 = { aktif: true, yolculuk: true, asama: 'kapan', portalX: 140, portalY: 100, wipeBas: performance.now() - 2000 };
    const sahte = { save() {}, translate(x, y) { if (!son) son = [x, y]; }, scale() {}, rotate() {}, globalAlpha: 1 };
    aePortalOyuncu(sahte, P, performance.now());
    game.gec1 = null;
    return { kullanildi, gecit, bosta, girerken, hata, cekim: son };
  });
  sina('portal aşamasında Portal3D sprite drawImage ile çizilir', () => {
    assert.equal(cz.hata, null);
    assert.ok(cz.kullanildi >= 2, `çağrı ${cz.kullanildi}`);
  });
  sina('portal bölgesinde boş olmayan piksel var (boşta ve girerken)', () => {
    assert.ok(cz.bosta > 2000 && cz.girerken > 2000, `${cz.bosta} / ${cz.girerken}`);
  });
  sina('gecit-* resmi kullanılmaz', () => assert.equal(cz.gecit, 0));
  sina('avcı ayna merkezine çekilir (portal noktasının üstünde)', () => {
    assert.ok(cz.cekim, 'translate yok');
    assert.ok(Math.abs(cz.cekim[0] - 140) < 40 && cz.cekim[1] < 95, JSON.stringify(cz.cekim));
  });

  // 3) Portal3D yok / hazır değil: eski kod yolu çizer
  const ey = await p.evaluate(() => {
    const yedek = window.Portal3D, sp = yedek && yedek.sprite();
    let spCiz = 0, hata = null, dolu = 0, dolu2 = 0, istek = 0;
    const eskiD = CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage = function (im) { if (sp && im === sp) spCiz++; return eskiD.apply(this, arguments); };
    try {
      window.Portal3D = undefined;
      dolu = __dolu(__ciz(__durum('portal', 3000, -1, 100000), 100000));
      window.Portal3D = { hazir: () => false, hazirla() { istek++; }, sprite: () => null, olcu: () => null, hata: false };
      dolu2 = __dolu(__ciz(__durum('kapan', 3000, 0.5, 100000), 100000));
    } catch (e) { hata = String((e && e.message) || e); }
    window.Portal3D = yedek;
    CanvasRenderingContext2D.prototype.drawImage = eskiD;
    return { dolu, dolu2, spCiz, hata, istek };
  });
  sina('Portal3D yokken eski kod yolu çizer (piksel dolu, hata yok)', () => {
    assert.equal(ey.hata, null);
    assert.ok(ey.dolu > 2000, `dolu ${ey.dolu}`);
    assert.equal(ey.spCiz, 0);
  });
  sina('Portal3D hazır değilken hazirla() istenir ve eski yol çizer', () => {
    assert.ok(ey.istek > 0, 'hazirla çağrılmadı');
    assert.ok(ey.dolu2 > 2000, `dolu ${ey.dolu2}`);
  });
  await c.close();
} finally {
  await b.close();
  sunucu.close();
}

sina('sayfa hatası yok', () => assert.deepEqual(hatalar, []));
console.log(sonuclar.join('\n'));
const kotu = sonuclar.filter((s) => s.startsWith('✗'));
console.log(kotu.length ? `\nHATA: ${kotu.length} sınama` : `\nTAMAM: ${sonuclar.length} sınama`);
process.exit(kotu.length ? 1 : 0);
