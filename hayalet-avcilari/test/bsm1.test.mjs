// Hayalet Avcıları — BSM1: boss atışları 3B sayfayla (küre + meteor taşı).
// Çalıştırma: node test/bsm1.test.mjs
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

// Bağımlılıksız PNG üretici (RGBA, 8 bit)
function pngYap(gen, yuk) {
  const ham = Buffer.alloc((gen * 4 + 1) * yuk);
  for (let y = 0; y < yuk; y++) {
    ham[y * (gen * 4 + 1)] = 0;
    for (let x = 0; x < gen; x++) {
      const o = y * (gen * 4 + 1) + 1 + x * 4;
      const c = gen_renk(x, y);
      ham[o] = c[0]; ham[o + 1] = c[1]; ham[o + 2] = c[2]; ham[o + 3] = 255;
    }
  }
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
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(gen, 0); ihdr.writeUInt32BE(yuk, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const idat = zlib.deflateSync(ham);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', idat), chunk('IEND', Buffer.alloc(0))]);
}
let gen_renk = () => [0, 0, 0];
// atış sayfası: 16·32 × 2·32, hücre 32; satır r, sütun c → [20+c*14, 200-r*120, 60+r*100]
const ATIS_PNG = pngYap(16 * 32, 2 * 32);
// boss sayfası: 8·32 × 3·32, hücre 32; satır: normal/ofke/aci
const BOSS_PNG = (() => {
  const w = 8 * 32, h = 3 * 32;
  const ham = Buffer.alloc((w * 4 + 1) * h);
  const renkler = [[200, 40, 40], [250, 150, 20], [240, 200, 220]];
  for (let y = 0; y < h; y++) {
    ham[y * (w * 4 + 1)] = 0;
    const r = Math.floor(y / 32);
    const c = renkler[r] || [0, 0, 0];
    for (let x = 0; x < w; x++) {
      const o = y * (w * 4 + 1) + 1 + x * 4;
      ham[o] = c[0]; ham[o + 1] = c[1]; ham[o + 2] = c[2]; ham[o + 3] = 255;
    }
  }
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
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; ihdr[9] = 6;
  const idat = zlib.deflateSync(ham);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', idat), chunk('IEND', Buffer.alloc(0))]);
})();
// atış PNG için renk fonksiyonu
function atisRenk(x, y) {
  const c = Math.floor(x / 32), r = Math.floor(y / 32);
  return [20 + c * 14, 200 - r * 120, 60 + r * 100];
}
const ATIS_PNG2 = (() => {
  const w = 16 * 32, h = 2 * 32;
  const ham = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) {
    ham[y * (w * 4 + 1)] = 0;
    for (let x = 0; x < w; x++) {
      const o = y * (w * 4 + 1) + 1 + x * 4;
      const c = atisRenk(x, y);
      ham[o] = c[0]; ham[o + 1] = c[1]; ham[o + 2] = c[2]; ham[o + 3] = 255;
    }
  }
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
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; ihdr[9] = 6;
  const idat = zlib.deflateSync(ham);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', idat), chunk('IEND', Buffer.alloc(0))]);
})();

const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
const hatalar = [];

async function sayfa(ek = '') {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => hatalar.push(`${ek}: ${e.stack || e.message}`));
  await p.addInitScript(() => {
    localStorage.setItem('hayaletAvcilariDil', 'tr');
    localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.route('**/gorsel/boss3d-atis.webp', (r) => r.fulfill({ status: 200, contentType: 'image/png', body: ATIS_PNG2 }));
  await p.route('**/gorsel/boss3d-ZZ.webp', (r) => r.fulfill({ status: 200, contentType: 'image/png', body: BOSS_PNG }));
  await p.goto(adres + ek, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof drawEnemyProjectile === 'function' && typeof boss3dAtisHazir === 'function');
  await p.evaluate(() => {
    window.requestAnimationFrame = () => 0;
    window.__tn = 1e6; performance.now = () => window.__tn;
    BOSS3D_ATIS.hucre = 32;
    BOSS3D.ZZ = { hucre: 32, yon: 8, satir: ["normal", "ofke", "aci"], capaX: 16, capaY: 30, boy: 28, en: 20, yukselim: 47.3 };
  });
  return p;
}

try {
  const p = await sayfa();

  await sina('a) boss3dAtisHazir() resim yüklenince true', async () => {
    await p.waitForFunction(() => boss3dAtisHazir() === true, { timeout: 5000 });
  });

  await sina('b) drawEnemyProjectile boss mermisi küre renginde (G 200±3, R 20..250, opak)', async () => {
    const r = await p.evaluate(() => {
      const c = document.createElement('canvas'); c.width = 200; c.height = 200;
      const x = c.getContext('2d');
      x.fillStyle = '#000'; x.fillRect(0, 0, 200, 200);
      drawEnemyProjectile(x, { x: 100, y: 100, vx: 1, vy: 0, isBoss: true, id: 3 });
      const d = x.getImageData(100, 100, 1, 1).data;
      return { r: d[0], g: d[1], b: d[2], a: d[3] };
    });
    assert.ok(Math.abs(r.g - 200) <= 3, `G=${r.g}`);
    assert.ok(r.r >= 20 && r.r <= 250, `R=${r.r}`);
    assert.equal(r.a, 255);
  });

  await sina('c) p.isBoss false ise boss3dAtisCiz çağrılmaz', async () => {
    const r = await p.evaluate(() => {
      let say = 0;
      const eski = window.boss3dAtisCiz;
      window.boss3dAtisCiz = (...a) => { say++; return eski(...a); };
      const c = document.createElement('canvas'); c.width = 100; c.height = 100;
      const x = c.getContext('2d');
      drawEnemyProjectile(x, { x: 50, y: 50, vx: 1, vy: 0, isBoss: false, id: 1 });
      window.boss3dAtisCiz = eski;
      return say;
    });
    assert.equal(r, 0);
  });

  await sina('d) bumerang resmi inmemişse bsBumResim küreye düşer: merkez pikseli küre renginde (G 200±3)', async () => {
    const r = await p.evaluate(() => {
      const c = document.createElement('canvas'); c.width = 200; c.height = 200;
      const x = c.getContext('2d');
      x.fillStyle = '#000'; x.fillRect(0, 0, 200, 200);
      x.save(); x.translate(100, 100);
      const eskiP = window.pervaneResimCiz; window.pervaneResimCiz = () => false; // BMR1: resim yokmuş gibi
      bsBumResim(x, 0, 40, '#f00');
      window.pervaneResimCiz = eskiP;
      x.restore();
      const d = x.getImageData(100, 100, 1, 1).data;
      return { g: d[1], a: d[3] };
    });
    assert.ok(Math.abs(r.g - 200) <= 3, `G=${r.g}`);
    assert.equal(r.a, 255);
  });

  await sina('e) Meteor: pencere dışı false, içi true, kaya rengi (G 80±3)', async () => {
    const r = await p.evaluate(() => {
      const c = document.createElement('canvas'); c.width = 400; c.height = 400;
      const x = c.getContext('2d');
      x.fillStyle = '#000'; x.fillRect(0, 0, 400, 400);
      const s0 = { k: BS_METEOR, x: 100, y: 150, b: 40, d: 1.0, t: 0.3, id: 1 };
      const a = boss3dMeteorCiz(x, s0, false);
      const s1 = { k: BS_METEOR, x: 100, y: 150, b: 40, d: 1.0, t: 0.8, id: 1 };
      x.save(); x.translate(0, 200);
      const b2 = boss3dMeteorCiz(x, s1, false);
      x.restore();
      const s2 = { k: BS_METEOR, x: 100, y: 150, b: 40, d: 1.0, t: 1.05, id: 1 };
      const c2 = boss3dMeteorCiz(x, s2, false);
      // taş merkezi
      const u = 1 - 0.2 / 0.45;
      const u2 = u * u;
      const bx = 170, by = -150;
      const hx = 100, hy = 144;
      const tx = bx + (hx - bx) * u2;
      const ty = by + (hy - by) * u2;
      const d = x.getImageData(Math.round(tx), Math.round(ty + 200), 1, 1).data;
      return { a, b2, c2, g: d[1], r: d[0], bl: d[2] };
    });
    assert.equal(r.a, false);
    assert.equal(r.b2, true);
    assert.equal(r.c2, false);
    assert.ok(Math.abs(r.g - 80) <= 3, `G=${r.g} R=${r.r} B=${r.bl}`);
  });

  await sina('f) ?boss3d=0 ile boss3dAtisHazir false, boss mermisi hata vermez', async () => {
    const p2 = await sayfa('?boss3d=0');
    const r = await p2.evaluate(() => {
      const h = boss3dAtisHazir();
      const c = document.createElement('canvas'); c.width = 100; c.height = 100;
      const x = c.getContext('2d');
      drawEnemyProjectile(x, { x: 50, y: 50, vx: 1, vy: 0, isBoss: true, id: 1 });
      return h;
    });
    assert.equal(r, false);
    await p2.context().close();
  });

  await sina('g) boss-3d.js metninde Math.random yok', async () => {
    const m = fs.readFileSync(path.join(WWW, 'boss-3d.js'), 'utf8');
    assert.ok(!m.includes('Math.random'));
  });

  await sina('h) Sayfa hatası yok', async () => {
    assert.equal(hatalar.length, 0, hatalar.join('\n'));
  });
} finally {
  await b.close();
  sunucu.close();
}
for (const s of sonuclar) console.log(s);
if (sonuclar.some((s) => s.startsWith('✗'))) process.exitCode = 1;
