// ZYN1: pencere boyutu değişince harita önbellekleri silinmemeli (aynı ölçekte aynı tuval nesneleri kalmalı) ve çözünürlük
// kademesi değişince eski ölçekteki zemin parçası yenisi kurulana dek yedek olarak çizilmeli, sonra bırakılmalı.
// Çalıştırma: node test/zyn1.test.mjs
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

const tarayici = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
const hatalar = [];
try {
  const p = await tarayici.newPage({ viewport: { width: 384, height: 726 }, deviceScaleFactor: 2.8125 });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(() => {
    localStorage.setItem('hayaletAvcilariDil', 'tr');
    localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof zeminParcaOzet === 'function' && typeof zeminKatmaniSayac === 'function' && typeof engelOlcegi === 'function' && typeof resizeCanvas === 'function');
  await p.waitForTimeout(1500);

  await p.evaluate(() => { online.mode = null; startGame(); });
  await p.waitForTimeout(4000);
  await p.evaluate(() => { game.player.invuln = 1e9; });

  // Görünür hücrelerin geçerli ölçekteki zemin tuval nesnelerini ve engel resimlerini sakla
  const sakla = () => p.evaluate(() => {
    const PARCA = 512;
    const s = engelOlcegi();
    const x0 = Math.floor(game.camera.x / PARCA), x1 = Math.floor((game.camera.x + game.W) / PARCA);
    const y0 = Math.floor(game.camera.y / PARCA), y1 = Math.floor((game.camera.y + game.H) / PARCA);
    const zemin = [];
    const m = game._zeminParcalari;
    for (let cx = x0; cx <= x1; cx++) for (let cy = y0; cy <= y1; cy++) {
      const k = cx + '|' + cy + '|' + s;
      if (m && m.has(k)) zemin.push({ k, tv: m.get(k) });
    }
    const engeller = [];
    for (const liste of [game.walls, game.waters, game.koprular, game.dekorlar]) {
      if (!Array.isArray(liste)) continue;
      for (const o of liste) if (o && o._resim) engeller.push(o._resim);
    }
    window.__z1 = { zemin, engeller, s, atilan: zeminKatmaniSayac().atilan, h: game.canvas.height };
    return { zeminSay: zemin.length, engelSay: engeller.length, s, atilan: window.__z1.atilan, h: window.__z1.h };
  });

  const denetle = () => p.evaluate(() => {
    const z = window.__z1;
    const m = game._zeminParcalari;
    const zeminSorun = [];
    for (const { k, tv } of z.zemin) {
      const su = m && m.get(k);
      if (su !== tv) zeminSorun.push('nesne-degisti:' + k);
      else if (!(tv && tv.width > 0)) zeminSorun.push('genislik:' + k);
    }
    const engelSorun = [];
    let i = 0;
    for (const liste of [game.walls, game.waters, game.koprular, game.dekorlar]) {
      if (!Array.isArray(liste)) continue;
      for (const o of liste) if (o && o._resim) {
        if (i < z.engeller.length && o._resim !== z.engeller[i]) engelSorun.push('engel-degisti:' + i);
        i++;
      }
    }
    return { zeminSorun, engelSorun, h: game.canvas.height, hOnce: z.h };
  });

  // a) 384x726 -> 384x741
  const a1 = await sakla();
  await p.setViewportSize({ width: 384, height: 741 });
  await p.waitForTimeout(1500);
  const a2 = await denetle();
  sina('a) boyut değişince zemin tuvalleri aynı nesne ve dolu kalır', () => {
    assert.ok(a1.zeminSay > 0, 'zemin hücresi yok');
    assert.deepEqual(a2.zeminSorun, []);
  });
  sina('a) boyut değişince engel resimleri aynı nesne kalır', () => {
    assert.deepEqual(a2.engelSorun, []);
  });
  sina('a) tuval yüksekliği değişti', () => {
    assert.notEqual(a2.h, a2.hOnce);
  });

  // b) geri 384x726
  const b1 = await sakla();
  await p.setViewportSize({ width: 384, height: 726 });
  await p.waitForTimeout(1500);
  const b2 = await denetle();
  sina('b) geri dönünce zemin tuvalleri aynı nesne ve dolu kalır', () => {
    assert.ok(b1.zeminSay > 0, 'zemin hücresi yok');
    assert.deepEqual(b2.zeminSorun, []);
  });
  sina('b) geri dönünce engel resimleri aynı nesne kalır', () => {
    assert.deepEqual(b2.engelSorun, []);
  });

  // c) kademe değişimi: COZ.kat = 0.75; resizeCanvas(); 40 kare boyunca boşluk yok
  const c1 = await p.evaluate(async () => {
    COZ.kat = 0.75;
    resizeCanvas();
    const PARCA = 512;
    let bosluk = 0;
    const kare = () => new Promise((r) => requestAnimationFrame(r));
    for (let i = 0; i < 40; i++) {
      const s = engelOlcegi();
      const m = game._zeminParcalari;
      const x0 = Math.floor(game.camera.x / PARCA), x1 = Math.floor((game.camera.x + game.W) / PARCA);
      const y0 = Math.floor(game.camera.y / PARCA), y1 = Math.floor((game.camera.y + game.H) / PARCA);
      for (let cx = x0; cx <= x1; cx++) for (let cy = y0; cy <= y1; cy++) {
        if (cx < 0 || cy < 0 || cx * PARCA > game.worldW || cy * PARCA > game.worldH) continue; // KMR1: görüş dünyadan büyük olabilir; dünya dışı hücrede çizilecek zemin yok
        const k = cx + '|' + cy + '|' + s;
        const tv = m && m.get(k);
        if (tv && tv.width > 0) continue;
        // aynı hücrenin başka ölçekte DOLU tuvali var mı?
        let yedek = false;
        if (m) for (const [kk, vv] of m) {
          const pp = kk.split('|');
          if (+pp[0] === cx && +pp[1] === cy && vv && vv.width > 0) { yedek = true; break; }
        }
        if (!yedek) bosluk++;
      }
      await kare();
    }
    return { bosluk };
  });
  sina('c) kademe değişiminde 40 kare boyunca boşluk yok', () => {
    assert.equal(c1.bosluk, 0);
  });

  await p.waitForTimeout(4000);
  const c2 = await p.evaluate(() => {
    const PARCA = 512;
    const s = engelOlcegi();
    const m = game._zeminParcalari;
    const x0 = Math.floor(game.camera.x / PARCA), x1 = Math.floor((game.camera.x + game.W) / PARCA);
    const y0 = Math.floor(game.camera.y / PARCA), y1 = Math.floor((game.camera.y + game.H) / PARCA);
    let eksik = 0, yabanci = 0;
    for (let cx = x0; cx <= x1; cx++) for (let cy = y0; cy <= y1; cy++) {
      if (cx < 0 || cy < 0 || cx * PARCA > game.worldW || cy * PARCA > game.worldH) continue; // KMR1: dünya dışı hücre sayılmaz
      const k = cx + '|' + cy + '|' + s;
      const tv = m && m.get(k);
      if (!tv) eksik++;
      if (m) for (const kk of m.keys()) {
        const pp = kk.split('|');
        if (+pp[0] === cx && +pp[1] === cy && +pp[2] !== s) yabanci++;
      }
    }
    return { eksik, yabanci };
  });
  sina('c) 4 sn sonra görünür hücrelerin geçerli ölçek anahtarı var', () => {
    assert.equal(c2.eksik, 0);
  });
  sina('c) 4 sn sonra görünür hücrelerde başka ölçekte parça kalmadı', () => {
    assert.equal(c2.yabanci, 0);
  });

  // d) kaynak denetimi
  const gameJs = fs.readFileSync(path.join(WWW, 'game.js'), 'utf8');
  const zeminJs = fs.readFileSync(path.join(WWW, 'zemin-katmani.js'), 'utf8');
  sina('d) resizeCanvas gövdesinde oyunTuvalleriniBirak() yok', () => {
    const i = gameJs.indexOf('function resizeCanvas');
    assert.ok(i >= 0, 'resizeCanvas bulunamadı');
    // gövde: bir sonraki "\nfunction " veya dosya sonuna kadar
    let j = gameJs.indexOf('\nfunction ', i + 1);
    if (j < 0) j = gameJs.length;
    const govde = gameJs.slice(i, j);
    assert.ok(!govde.includes('oyunTuvalleriniBirak()'), 'resizeCanvas gövdesinde oyunTuvalleriniBirak() var');
  });
  sina('d) cozKarar satırını izleyen 3 satırda oyunTuvalleriniBirak yok', () => {
    const satirlar = gameJs.split('\n');
    const idx = satirlar.findIndex((s) => s.includes('cozKarar(now, kareMs, cizMs)) {'));
    assert.ok(idx >= 0, 'cozKarar satırı bulunamadı');
    const sonraki = satirlar.slice(idx + 1, idx + 4).join('\n');
    assert.ok(!sonraki.includes('oyunTuvalleriniBirak'), 'cozKarar sonrası oyunTuvalleriniBirak var');
  });
  sina('d) zemin-katmani.js eskiOlcekleriBirak tanımlı', () => {
    assert.ok(zeminJs.includes('function eskiOlcekleriBirak'));
  });

  // e) sayfa hatası yok
  sina('e) sayfa hatası yok', () => {
    assert.deepEqual(hatalar, []);
  });
} finally {
  await tarayici.close();
  sunucu.close();
}

console.log(sonuclar.join('\n'));
const basarisiz = sonuclar.filter((s) => s.startsWith('✗')).length;
console.log(`\n${sonuclar.length - basarisiz}/${sonuclar.length} geçti`);
process.exit(basarisiz ? 1 : 0);
