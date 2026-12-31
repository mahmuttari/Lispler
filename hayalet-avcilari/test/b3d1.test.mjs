// B3D1: 3B boss sprite sayfası (boss-3d.js) sınaması.
// Çalıştırma: node test/b3d1.test.mjs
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

// ---- bağımlılıksız PNG üretimi (8·64 × 3·64 RGBA) ----
function crc32(buf) {
  let c, crc = 0xffffffff;
  for (let n = 0; n < buf.length; n++) {
    c = (crc ^ buf[n]) & 0xff;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crc = (crc >>> 8) ^ c;
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function parca(tur, veri) {
  const uz = Buffer.alloc(4); uz.writeUInt32BE(veri.length, 0);
  const t = Buffer.from(tur, 'ascii');
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(Buffer.concat([t, veri])), 0);
  return Buffer.concat([uz, t, veri, crc]);
}
function pngUret() {
  const HUCRE = 64, SUT = 8, SAT = 3;
  const W = HUCRE * SUT, H = HUCRE * SAT;
  // renk tablosu: hücre (satır r, sütun c) sol yarısı A(r,c), sağ yarısı B(r,c)
  const A = [], B = [];
  for (let r = 0; r < SAT; r++) {
    A.push([]); B.push([]);
    for (let c = 0; c < SUT; c++) {
      A[r].push([40 + r * 60, 20 + c * 25, 200 - r * 40]);
      B[r].push([200 - r * 50, 180 - c * 20, 30 + r * 70]);
    }
  }
  const satirlar = [];
  for (let y = 0; y < H; y++) {
    const satir = Buffer.alloc(1 + W * 4);
    satir[0] = 0; // filtre yok
    const r = Math.floor(y / HUCRE);
    for (let x = 0; x < W; x++) {
      const c = Math.floor(x / HUCRE);
      const sol = (x % HUCRE) < HUCRE / 2;
      const renk = sol ? A[r][c] : B[r][c];
      const o = 1 + x * 4;
      satir[o] = renk[0]; satir[o + 1] = renk[1]; satir[o + 2] = renk[2]; satir[o + 3] = 255;
    }
    satirlar.push(satir);
  }
  const ham = Buffer.concat(satirlar);
  const sık = zlib.deflateSync(ham);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return { png: Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), parca('IHDR', ihdr), parca('IDAT', sık), parca('IEND', Buffer.alloc(0))]), A, B, HUCRE };
}
const { png: ZZ_PNG, A: ZZ_A, B: ZZ_B, HUCRE: ZZ_HUCRE } = pngUret();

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
  p.on('pageerror', (e) => hatalar.push(e.stack || e.message));
  await p.addInitScript(() => {
    localStorage.setItem('hayaletAvcilariDil', 'tr');
    localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.route('**/gorsel/boss3d-ZZ.webp', (r) => r.fulfill({ status: 200, contentType: 'image/png', body: ZZ_PNG }));
  await p.goto(adres + ek, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof boss3dCiz === 'function' && typeof boss3dHazirMi === 'function');
  // ZZ kaydını sayfa yüklendikten sonra ekle (boss-3d-veri.js ezmiş olabilir)
  await p.evaluate(() => {
    window.BOSS3D = Object.assign(window.BOSS3D || {}, { ZZ: { hucre: 64, yon: 8, satir: ["normal", "ofke", "aci"], capaX: 32, capaY: 60, boy: 56, en: 40, yukselim: 47.3 } });
  });
  return p;
}

try {
  const p = await sayfa();

  await sina('a) boss3dHazirMi(ZZ) önce false, resim yüklenince true', async () => {
    const ilk = await p.evaluate(() => boss3dHazirMi('ZZ'));
    assert.equal(ilk, false);
    await p.waitForFunction(() => boss3dHazirMi('ZZ'), null, { timeout: 5000 });
    const son = await p.evaluate(() => boss3dHazirMi('ZZ'));
    assert.equal(son, true);
  });

  await sina('b) boss3dYon: alt 0, sağ 2, üst 4, sol 6, çapraz 1', async () => {
    const r = await p.evaluate(() => {
      const yap = (px, py) => {
        game.player = { x: px, y: py, dead: false };
        const g = { isBoss: true, x: 500, y: 500 };
        return boss3dYon(g);
      };
      return { alt: yap(500, 800), sag: yap(800, 500), ust: yap(500, 200), sol: yap(200, 500), capraz: yap(800, 800) };
    });
    assert.equal(r.alt, 0); assert.equal(r.sag, 2); assert.equal(r.ust, 4); assert.equal(r.sol, 6); assert.equal(r.capraz, 1);
  });

  await sina('c) titreme: 25° sapmada yön kalır, 40° sapmada değişir', async () => {
    const r = await p.evaluate(() => {
      // 2. yön merkezi = π/2 (sağ). 25° sapma → hâlâ 2; 40° sapma → değişir.
      const g1 = { isBoss: true, x: 500, y: 500, __b3dYon: 2 };
      const aci1 = Math.PI / 2 + 25 * Math.PI / 180;
      game.player = { x: 500 + Math.sin(aci1) * 300, y: 500 + Math.cos(aci1) * 300, dead: false };
      const y1 = boss3dYon(g1);
      const g2 = { isBoss: true, x: 500, y: 500, __b3dYon: 2 };
      const aci2 = Math.PI / 2 + 40 * Math.PI / 180;
      game.player = { x: 500 + Math.sin(aci2) * 300, y: 500 + Math.cos(aci2) * 300, dead: false };
      const y2 = boss3dYon(g2);
      return { y1, y2 };
    });
    assert.equal(r.y1, 2);
    assert.notEqual(r.y2, 2);
  });

  await sina('d) çizim: hayaletResmiCiz true; yön 2 normal satır sol/sağ yarı renkleri', async () => {
    const r = await p.evaluate(() => {
      game.player = { x: 800, y: 500, dead: false };
      const g = { isBoss: true, x: 500, y: 500 };
      const c = document.createElement('canvas'); c.width = 400; c.height = 400;
      const ctx = c.getContext('2d');
      ctx.translate(200, 200);
      const an = {};
      const ok = hayaletResmiCiz(ctx, g, 2, '#dc2626', false, an, 'ZZ');
      const k = 64 * 2 / 56;
      const y = 200 + 23 * 2 - 0.5 * 64 * k;
      const solX = Math.round(200 - 0.25 * 64 * k);
      const sagX = Math.round(200 + 0.25 * 64 * k);
      const sol = Array.from(ctx.getImageData(solX, Math.round(y), 1, 1).data);
      const sag = Array.from(ctx.getImageData(sagX, Math.round(y), 1, 1).data);
      return { ok, sol, sag };
    });
    assert.equal(r.ok, true);
    // yön 2, satır 0 (normal): A[0][2] sol, B[0][2] sağ
    assert.deepEqual(r.sol.slice(0, 3), ZZ_A[0][2]);
    assert.deepEqual(r.sag.slice(0, 3), ZZ_B[0][2]);
  });

  await sina('e) satır: aci → aci satırı, ofke → ofke satırı', async () => {
    const r = await p.evaluate(() => {
      game.player = { x: 800, y: 500, dead: false };
      const ciz = (byuz) => {
        const g = { isBoss: true, x: 500, y: 500 };
        const c = document.createElement('canvas'); c.width = 400; c.height = 400;
        const ctx = c.getContext('2d');
        ctx.translate(200, 200);
        hayaletResmiCiz(ctx, g, 2, '#dc2626', false, { byuz }, 'ZZ');
        const k = 64 * 2 / 56;
        const y = 200 + 23 * 2 - 0.5 * 64 * k;
        const solX = Math.round(200 - 0.25 * 64 * k);
        return Array.from(ctx.getImageData(solX, Math.round(y), 1, 1).data).slice(0, 3);
      };
      return { aci: ciz({ kare: 'aci', fx: 1 }), ofke: ciz({ kare: 'ofke' }) };
    });
    assert.deepEqual(r.aci, ZZ_A[2][2]);
    assert.deepEqual(r.ofke, ZZ_A[1][2]);
  });

  await sina('f) aynalama geri alınır: fx=-1 ile sol/sağ yarılar aynı yerde', async () => {
    const r = await p.evaluate(() => {
      game.player = { x: 800, y: 500, dead: false };
      const g = { isBoss: true, x: 500, y: 500 };
      const c = document.createElement('canvas'); c.width = 400; c.height = 400;
      const ctx = c.getContext('2d');
      ctx.translate(200, 200);
      ctx.scale(-1, 1);
      hayaletResmiCiz(ctx, g, 2, '#dc2626', false, { byuz: { kare: 'normal', fx: -1 } }, 'ZZ');
      const k = 64 * 2 / 56;
      const y = 200 + 23 * 2 - 0.5 * 64 * k;
      const solX = Math.round(200 - 0.25 * 64 * k);
      const sagX = Math.round(200 + 0.25 * 64 * k);
      const sol = Array.from(ctx.getImageData(solX, Math.round(y), 1, 1).data).slice(0, 3);
      const sag = Array.from(ctx.getImageData(sagX, Math.round(y), 1, 1).data).slice(0, 3);
      return { sol, sag };
    });
    assert.deepEqual(r.sol, ZZ_A[0][2]);
    assert.deepEqual(r.sag, ZZ_B[0][2]);
  });

  await sina('g) ?boss3d=0: hazır false, çiz false', async () => {
    const p2 = await sayfa('?boss3d=0');
    const r = await p2.evaluate(() => {
      window.BOSS3D = Object.assign(window.BOSS3D || {}, { ZZ: { hucre: 64, yon: 8, satir: ["normal", "ofke", "aci"], capaX: 32, capaY: 60, boy: 56, en: 40, yukselim: 47.3 } });
      const g = { isBoss: true, x: 500, y: 500 };
      const c = document.createElement('canvas'); c.width = 100; c.height = 100;
      const ctx = c.getContext('2d');
      return { hazir: boss3dHazirMi('ZZ'), ciz: boss3dCiz(ctx, g, 2, false, {}, 'ZZ') };
    });
    assert.equal(r.hazir, false);
    assert.equal(r.ciz, false);
    await p2.context().close();
  });

  await sina('h) kayıt yoksa (YY) çiz false; hayaletResmiCiz 2B yola düşer, hata fırlatmaz', async () => {
    const r = await p.evaluate(() => {
      const g = { isBoss: true, x: 500, y: 500 };
      const c = document.createElement('canvas'); c.width = 100; c.height = 100;
      const ctx = c.getContext('2d');
      const ciz = boss3dCiz(ctx, g, 2, false, {}, 'YY');
      let resim = null, hata = null;
      try { resim = hayaletResmiCiz(ctx, g, 2, '#dc2626', false, {}, 'YY'); } catch (e) { hata = e.message; }
      return { ciz, resim, hata };
    });
    assert.equal(r.ciz, false);
    assert.equal(r.hata, null);
    assert.equal(r.resim, false);
  });

  await sina('i) boss-3d.js metninde Math.random geçmez', async () => {
    const metin = fs.readFileSync(path.join(WWW, 'boss-3d.js'), 'utf8');
    assert.equal(metin.includes('Math.random'), false);
  });

  await sina('j) sayfa hatası yok', async () => {
    assert.deepEqual(hatalar, []);
  });
} finally {
  await b.close();
  sunucu.close();
}

for (const s of sonuclar) console.log(s);
const basarisiz = sonuclar.filter((s) => s.startsWith('✗')).length;
if (basarisiz) { console.log(`${basarisiz} sınama başarısız`); process.exitCode = 1; }
