// Hayalet Avcıları: SU2 — çevrimiçide öbür oyuncu suya düşünce en yeni gerçek görüntüye oturtulur (kayma yok).
// Klasik bölümde bir göl seçilir; öbür oyuncunun ara değerleme tamponu suya düşürülür, update() sonrası karada kalmalı.
// Suya izinli karakter (beti) ve ölü oyuncu düzeltilmez. Çalıştırma: node test/su2.test.mjs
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
  const p = await tarayici.newPage({ viewport: { width: 384, height: 711 }, deviceScaleFactor: 2.8125 });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(() => {
    localStorage.setItem('hayaletAvcilariDil', 'tr');
    localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof update === 'function' && typeof collidesWaters === 'function' && typeof CHARACTERS === 'object');
  await p.waitForTimeout(1500);

  // Kaynak denetimi
  const kaynak = fs.readFileSync(path.join(WWW, 'game.js'), 'utf8');
  sina('a) game.js SU2 ve collidesWaters(rp.x, rp.y, 6) içeriyor', () => {
    assert.ok(kaynak.includes('SU2'), 'SU2 işareti yok');
    assert.ok(kaynak.includes('collidesWaters(rp.x, rp.y, 6)'), 'su denetimi yok');
  });

  // Klasik bölümde göl ve kara noktası bul
  await p.evaluate(() => { online.mode = null; startGame(); });
  await p.waitForTimeout(3000);

  const göl = await p.evaluate(() => {
    const ws = (game && game.waters) || [];
    for (const w of ws) {
      if (w && w.gecit) continue;
      const cx = w.x + (w.w || 0) / 2;
      const cy = w.y + (w.h || 0) / 2;
      if (!collidesWaters(cx, cy, 6)) continue;
      // 200 px solunda kara noktası ara
      for (let d = 200; d <= 400; d += 10) {
        const kx = cx - d, ky = cy;
        if (!collidesWaters(kx, ky, 22)) return { cx, cy, kx, ky };
      }
    }
    return null;
  });
  sina('klasik bölümde göl ve kara noktası bulundu', () => { assert.ok(göl, 'göl/kara bulunamadı'); });

  if (göl) {
    // b) Öbür oyuncu tamponu suya düşürülür → karaya oturtulur
    const b = await p.evaluate(([cx, cy, kx, ky]) => {
      online.mode = 'client';
      online.roomId = null;
      const rp = {
        charKey: 'kinkin', costumeIdx: 0,
        x: cx, y: cy, dead: false,
        _gt: { t: [performance.now() - 50], x: [kx], y: [ky], vx: [0], vy: [0] }
      };
      online.remotePlayers = { u1: rp };
      let hata = null;
      try { update(0.016, performance.now()); } catch (e) { hata = e.message; }
      return {
        hata,
        suda: collidesWaters(rp.x, rp.y, 6),
        x: rp.x, y: rp.y, kx, ky
      };
    }, [göl.cx, göl.cy, göl.kx, göl.ky]);
    sina('b) suya düşen öbür oyuncu karaya oturtuldu', () => {
      assert.equal(b.hata, null, 'update hata: ' + b.hata);
      assert.equal(b.suda, false, 'rp hâlâ suda');
      assert.ok(Math.abs(b.x - b.kx) < 1, `rp.x=${b.x} kx=${b.kx}`);
    });

    // c) Suya izinli karakter (beti) düzeltilmez
    const c = await p.evaluate(([cx, cy]) => {
      online.mode = 'client';
      online.roomId = null;
      const rp = {
        charKey: 'beti', costumeIdx: 0,
        x: cx, y: cy, dead: false,
        _gt: { t: [performance.now() - 50], x: [cx], y: [cy], vx: [0], vy: [0] }
      };
      online.remotePlayers = { u1: rp };
      let hata = null;
      try { update(0.016, performance.now()); } catch (e) { hata = e.message; }
      return { hata, suda: collidesWaters(rp.x, rp.y, 6), x: rp.x, y: rp.y, cx, cy };
    }, [göl.cx, göl.cy]);
    sina('c) suya izinli karakter (beti) suda kalır', () => {
      assert.equal(c.hata, null, 'update hata: ' + c.hata);
      assert.equal(c.suda, true, 'beti sudan çıkarıldı');
    });

    // d) Ölü oyuncu düzeltilmez
    const d = await p.evaluate(([cx, cy]) => {
      online.mode = 'client';
      online.roomId = null;
      const rp = {
        charKey: 'kinkin', costumeIdx: 0,
        x: cx, y: cy, dead: true,
        _gt: { t: [performance.now() - 50], x: [cx], y: [cy], vx: [0], vy: [0] }
      };
      online.remotePlayers = { u1: rp };
      let hata = null;
      try { update(0.016, performance.now()); } catch (e) { hata = e.message; }
      return { hata, x: rp.x, y: rp.y, cx, cy };
    }, [göl.cx, göl.cy]);
    sina('d) ölü oyuncu suda kalabilir', () => {
      assert.equal(d.hata, null, 'update hata: ' + d.hata);
      assert.ok(Math.abs(d.x - d.cx) < 1, `rp.x=${d.x} cx=${d.cx}`);
    });
  }

  // f) Örnekleri de suda olan öbür oyuncu (uçan araç) düzeltilmez
  if (göl) {
    const f = await p.evaluate(([cx, cy]) => {
      online.mode = 'client';
      online.roomId = null;
      const rp = {
        charKey: 'kinkin', costumeIdx: 0,
        x: cx, y: cy, dead: false,
        _gt: { t: [performance.now() - 50], x: [cx], y: [cy], vx: [0], vy: [0] }
      };
      online.remotePlayers = { u1: rp };
      let hata = null;
      try { update(0.016, performance.now()); } catch (e) { hata = e.message; }
      return { hata, x: rp.x, y: rp.y, cx, cy };
    }, [göl.cx, göl.cy]);
    sina('f) örnekleri de suda olan öbür oyuncu (uçan araç) düzeltilmez', () => {
      assert.equal(f.hata, null, 'update hata: ' + f.hata);
      assert.ok(Math.abs(f.x - f.cx) < 2, `rp.x=${f.x} cx=${f.cx}`);
    });
  }

  // g) suya giren örnek dizisi (biri karada biri suda) düzeltilmez
  if (göl) {
    const g = await p.evaluate(([cx, cy, kx, ky]) => {
      online.mode = 'client';
      online.roomId = null;
      const now = performance.now();
      const rp = {
        charKey: 'kinkin', costumeIdx: 0,
        x: cx, y: cy, dead: false,
        _gt: { t: [now - 300, now - 150, now - 5], x: [kx, cx, kx], y: [ky, cy, ky], vx: [0, 0, 0], vy: [0, 0, 0] }
      };
      online.remotePlayers = { u1: rp };
      let hata = null;
      try { update(0.016, now); } catch (e) { hata = e.message; }
      return { hata, x: rp.x, y: rp.y, kx, ky };
    }, [göl.cx, göl.cy, göl.kx, göl.ky]);
    sina('g) suya giren örnek dizisi (biri karada biri suda) düzeltilmez', () => {
      assert.equal(g.hata, null, 'update hata: ' + g.hata);
      const d = Math.hypot(g.x - g.kx, g.y - g.ky);
      assert.ok(d > 3, `rp en yeni örneğe oturtulmuş: rp=(${g.x},${g.y}) k=(${g.kx},${g.ky})`);
    });
  }

  // e) Temizlik
  await p.evaluate(() => { online.mode = null; online.remotePlayers = {}; });
  sina('e) sayfa hatası yok', () => { assert.equal(hatalar.length, 0, hatalar.join(' | ')); });
} finally {
  await tarayici.close();
  sunucu.close();
}

console.log(sonuclar.join('\n'));
const basarisiz = sonuclar.filter((s) => s.startsWith('✗')).length;
console.log(`\n${sonuclar.length - basarisiz}/${sonuclar.length} geçti`);
process.exit(basarisiz ? 1 : 0);
