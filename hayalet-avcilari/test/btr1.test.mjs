// Hayalet Avcıları — BTR1: 3B boss kükreme (ofke satırı + ölçek) ve yenilgi animasyonu.
// Çalıştırma: node test/btr1.test.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4' };
const sonuclar = [];
async function sina(ad, fn) { try { await fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); } }

function crc32(buf) {
  let c, crc = 0xffffffff;
  for (let n = 0; n < buf.length; n++) {
    c = (crc ^ buf[n]) & 0xff;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crc = (crc >>> 8) ^ c;
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function chunk(tip, veri) {
  const uz = Buffer.alloc(4); uz.writeUInt32BE(veri.length, 0);
  const t = Buffer.from(tip, 'ascii');
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(Buffer.concat([t, veri])), 0);
  return Buffer.concat([uz, t, veri, crc]);
}
function pngYap(gen, yuk, renkFn) {
  const ham = Buffer.alloc((gen * 4 + 1) * yuk);
  for (let y = 0; y < yuk; y++) {
    ham[y * (gen * 4 + 1)] = 0;
    for (let x = 0; x < gen; x++) {
      const o = y * (gen * 4 + 1) + 1 + x * 4;
      const c = renkFn(x, y);
      ham[o] = c[0]; ham[o + 1] = c[1]; ham[o + 2] = c[2]; ham[o + 3] = 255;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(gen, 0); ihdr.writeUInt32BE(yuk, 4);
  ihdr[8] = 8; ihdr[9] = 6;
  const idat = zlib.deflateSync(ham);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', idat), chunk('IEND', Buffer.alloc(0))]);
}
// boss ZZ sayfası: 8·32 × 3·32; satır: normal [200,40,40], ofke [250,150,20], aci [240,200,220]
const BOSS_PNG = pngYap(8 * 32, 3 * 32, (x, y) => {
  const r = Math.floor(y / 32);
  return [[200, 40, 40], [250, 150, 20], [240, 200, 220]][r] || [0, 0, 0];
});

const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
const hatalar = [];

async function sayfa() {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => hatalar.push(e.stack || e.message));
  await p.addInitScript(() => {
    localStorage.setItem('hayaletAvcilariDil', 'tr');
    localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.route('**/gorsel/boss3d-ZZ.webp', (r) => r.fulfill({ status: 200, contentType: 'image/png', body: BOSS_PNG }));
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof hayaletResmiCiz === 'function' && typeof olumAnimCiz === 'function');
  await p.evaluate(() => {
    window.requestAnimationFrame = () => 0;
    window.__tn = 1e6; performance.now = () => window.__tn;
    BOSS3D.ZZ = { hucre: 32, yon: 8, satir: ["normal", "ofke", "aci"], capaX: 16, capaY: 30, boy: 28, en: 20, yukselim: 47.3 };
    save.playerName = save.playerName || 'Deniz';
    startGame(); game.paused = false; game.running = true;
    game.dunyaTuru = false;
    game.player.x = 900; game.player.y = 500;
    game.player.dead = false;
  });
  await p.waitForFunction(() => boss3dHazirMi('ZZ') === true, { timeout: 5000 });
  return p;
}

try {
  const p = await sayfa();

  await sina('a) Kükreme: sarj 0.8 → ofke satırı rengi [250,150,20]', async () => {
    const r = await p.evaluate(() => {
      const c = document.createElement('canvas'); c.width = 200; c.height = 200;
      const x = c.getContext('2d');
      x.fillStyle = '#000'; x.fillRect(0, 0, 200, 200);
      const g = { isBoss: true, x: 500, y: 500 };
      x.save(); x.translate(100, 100);
      hayaletResmiCiz(x, g, 1, '#dc2626', false, { sarj: 0.8, byuz: { kare: 'bekle', fx: 1 } }, 'ZZ');
      x.restore();
      // Şarj ışıması (hayaletSarjCiz) gövdenin ortasını örtebilir: tek nokta yerine ofke rengindeki piksel sayısı
      const d = x.getImageData(0, 0, 200, 200).data;
      let ofke = 0, normal = 0;
      for (let i = 0; i < d.length; i += 4) {
        if (Math.abs(d[i] - 250) <= 4 && Math.abs(d[i + 1] - 150) <= 4 && Math.abs(d[i + 2] - 20) <= 4) ofke++;
        if (Math.abs(d[i] - 200) <= 4 && Math.abs(d[i + 1] - 40) <= 4 && Math.abs(d[i + 2] - 40) <= 4) normal++;
      }
      return { ofke, normal };
    });
    assert.ok(r.ofke > 300 && r.normal === 0, `ofke=${r.ofke} normal=${r.normal}`);
  });

  await sina('b) Kükreme ölçeği: sarj 0.8 çizimi sarj 0 çiziminden %5–%12 büyük', async () => {
    const r = await p.evaluate(() => {
      function kutu(an) {
        const c = document.createElement('canvas'); c.width = 300; c.height = 300;
        const x = c.getContext('2d');
        x.fillStyle = '#000'; x.fillRect(0, 0, 300, 300);
        const g = { isBoss: true, x: 500, y: 500 };
        x.save(); x.translate(150, 150);
        hayaletResmiCiz(x, g, 1, '#dc2626', false, an, 'ZZ');
        x.restore();
        const d = x.getImageData(0, 0, 300, 300).data;
        let ymin = 300, ymax = -1;
        for (let yy = 0; yy < 300; yy++) for (let xx = 0; xx < 300; xx++) {
          const i = (yy * 300 + xx) * 4; // zemin opak siyah: çizilen = siyahtan ayrışan piksel (yalnız boss rengi; şarj ışıması yarı saydam)
          if (d[i] + d[i + 1] + d[i + 2] > 150) { if (yy < ymin) ymin = yy; if (yy > ymax) ymax = yy; }
        }
        return ymax - ymin;
      }
      const h0 = kutu({ sarj: 0, byuz: { kare: 'bekle', fx: 1 } });
      const h1 = kutu({ sarj: 0.8, byuz: { kare: 'bekle', fx: 1 } });
      return { h0, h1 };
    });
    const oran = r.h1 / r.h0;
    assert.ok(oran >= 1.05 && oran <= 1.12, `oran=${oran.toFixed(3)} h0=${r.h0} h1=${r.h1}`);
  });

  await sina('c) sarj 0 iken satır normal [200,40,40]', async () => {
    const r = await p.evaluate(() => {
      const c = document.createElement('canvas'); c.width = 200; c.height = 200;
      const x = c.getContext('2d');
      x.fillStyle = '#000'; x.fillRect(0, 0, 200, 200);
      const g = { isBoss: true, x: 500, y: 500 };
      x.save(); x.translate(100, 100);
      hayaletResmiCiz(x, g, 1, '#dc2626', false, { sarj: 0, byuz: { kare: 'bekle', fx: 1 } }, 'ZZ');
      x.restore();
      const py = 100 + 23 - 0.5 * 32 * (64 / 28);
      const d = x.getImageData(100, Math.round(py), 1, 1).data;
      return { r: d[0], g: d[1], b: d[2] };
    });
    assert.ok(Math.abs(r.r - 200) <= 4 && Math.abs(r.g - 40) <= 4 && Math.abs(r.b - 40) <= 4, `rgb=${r.r},${r.g},${r.b}`);
  });

  await sina('d) Yenilgi: olumAnimCiz true, aci rengi bulunur; k=0.9 opak piksel < k=0.3', async () => {
    const r = await p.evaluate(() => {
      game.dunyaTuru = true;
      window.turUlkesi = () => ({ kod: 'ZZ' });
      function ciz(k) {
        const c = document.createElement('canvas'); c.width = 300; c.height = 300;
        const x = c.getContext('2d');
        x.fillStyle = '#000'; x.fillRect(0, 0, 300, 300);
        const ok = olumAnimCiz(x, { x: 150, y: 150, size: 40, isBoss: true }, k);
        const d = x.getImageData(0, 0, 300, 300).data;
        let opak = 0, aciVar = false;
        for (let i = 0; i < d.length; i += 4) {
          if (d[i] + d[i + 1] + d[i + 2] > 150) opak++; // zemin opak siyah: çizilen piksel
          if (Math.abs(d[i] - 240) <= 4 && Math.abs(d[i + 1] - 200) <= 4 && Math.abs(d[i + 2] - 220) <= 4) aciVar = true;
        }
        return { ok, opak, aciVar };
      }
      const a = ciz(0.3);
      const b2 = ciz(0.9);
      return { a, b2 };
    });
    assert.equal(r.a.ok, true);
    assert.equal(r.a.aciVar, true);
    assert.ok(r.b2.opak < r.a.opak, `k0.3=${r.a.opak} k0.9=${r.b2.opak}`);
  });

  await sina('e) Yenilgi k=0.05: beyaz parlama (en parlak piksel acı renginden ve k=0.3 çiziminden belirgin parlak)', async () => {
    const r = await p.evaluate(() => {
      game.dunyaTuru = true;
      window.turUlkesi = () => ({ kod: 'ZZ' });
      const c = document.createElement('canvas'); c.width = 300; c.height = 300;
      const x = c.getContext('2d');
      x.fillStyle = '#000'; x.fillRect(0, 0, 300, 300);
      // Beyaz kopya (1 − k/0,15)·0,8 alfayla acı satırının üstüne biner: k=0,05'te ≈ 0,53 → en parlak pikselin en düşük kanalı
      // acı rengindeki 200'den belirgin yukarı (≈ 229) ve k=0,3'teki (parlamasız) çizimden en az 20 fazla
      const enParlak = (k) => {
        x.fillStyle = '#000'; x.fillRect(0, 0, 300, 300);
        olumAnimCiz(x, { x: 150, y: 150, size: 40, isBoss: true }, k);
        const d = x.getImageData(0, 0, 300, 300).data;
        let en = 0;
        for (let i = 0; i < d.length; i += 4) { const m = Math.min(d[i], d[i + 1], d[i + 2]); if (m > en) en = m; }
        return en;
      };
      return { k05: enParlak(0.05), k30: enParlak(0.3) };
    });
    assert.ok(r.k05 >= 222 && r.k05 - r.k30 >= 20, `k0.05=${r.k05} k0.3=${r.k30}`);
  });

  await sina('f) Kayıt yoksa (YY) boss3dYenilgiCiz false, hata yok', async () => {
    const r = await p.evaluate(() => {
      game.dunyaTuru = true;
      window.turUlkesi = () => ({ kod: 'YY' });
      const c = document.createElement('canvas'); c.width = 100; c.height = 100;
      const x = c.getContext('2d');
      const ok = boss3dYenilgiCiz(x, { x: 50, y: 50, size: 40, isBoss: true }, 0.3);
      return ok;
    });
    assert.equal(r, false);
  });

  await sina('g) Sayfa hatası yok', async () => {
    assert.equal(hatalar.length, 0, hatalar.join('\n'));
  });
} finally {
  await b.close();
  sunucu.close();
}
for (const s of sonuclar) console.log(s);
if (sonuclar.some((s) => s.startsWith('✗'))) process.exitCode = 1;
