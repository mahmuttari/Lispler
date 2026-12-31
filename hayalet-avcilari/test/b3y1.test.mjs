// B3Y1: 3B boss yüz ifadesi satır seçimi ve geçişi sınaması.
// Çalıştırma: node test/b3y1.test.mjs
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
async function sina(ad, fn) { try { await fn(); sonuclar.push(`TAMAM ${ad}`); } catch (e) { sonuclar.push(`HATA ${ad}: ${e.message.split('\n')[0]}`); } }

// ---- bağımlılıksız PNG üretimi ----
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
// Her satır için tek düz renk (sütun fark etmez) — satır başına ayrı renk
function pngUret(satirRenkleri) {
  const HUCRE = 64, SUT = 8, SAT = satirRenkleri.length;
  const W = HUCRE * SUT, H = HUCRE * SAT;
  const satirlar = [];
  for (let y = 0; y < H; y++) {
    const satir = Buffer.alloc(1 + W * 4);
    satir[0] = 0;
    const r = Math.floor(y / HUCRE);
    const renk = satirRenkleri[r];
    for (let x = 0; x < W; x++) {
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
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), parca('IHDR', ihdr), parca('IDAT', sık), parca('IEND', Buffer.alloc(0))]);
}
// 5 satırlı ZZ: bekle, kovala, kirp, aci, ofke
const ZZ_RENK = [[220, 40, 40], [40, 200, 40], [40, 40, 220], [220, 200, 40], [200, 40, 200]];
const ZZ_PNG = pngUret(ZZ_RENK);
// 3 satırlı ZZ3: normal, ofke, aci
const ZZ3_RENK = [[30, 30, 30], [240, 120, 20], [20, 240, 240]];
const ZZ3_PNG = pngUret(ZZ3_RENK);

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
  await p.route('**/gorsel/boss3d-ZZ.webp', (r) => r.fulfill({ status: 200, contentType: 'image/png', body: ZZ_PNG }));
  await p.route('**/gorsel/boss3d-ZZ3.webp', (r) => r.fulfill({ status: 200, contentType: 'image/png', body: ZZ3_PNG }));
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof boss3dCiz === 'function' && typeof boss3dHazirMi === 'function' && typeof boss3dSatir === 'function');
  await p.evaluate(() => {
    window.BOSS3D = Object.assign(window.BOSS3D || {}, {
      ZZ: { hucre: 64, yon: 8, satir: ["bekle", "kovala", "kirp", "aci", "ofke"], capaX: 32, capaY: 60, boy: 56, en: 40, yukselim: 47.3 },
      ZZ3: { hucre: 64, yon: 8, satir: ["normal", "ofke", "aci"], capaX: 32, capaY: 60, boy: 56, en: 40, yukselim: 47.3 }
    });
  });
  return p;
}

// Orta pikseli oku (yön 0, satır a) — boss3dCiz ile çiz
async function ortaPiksel(p, kod, byuz, ekstra) {
  return await p.evaluate(({ kod, byuz, ekstra }) => {
    game.player = { x: 500, y: 800, dead: false }; // aşağı yön (0)
    const g = { isBoss: true, x: 500, y: 500 };
    const c = document.createElement('canvas'); c.width = 400; c.height = 400;
    const ctx = c.getContext('2d');
    ctx.translate(200, 200);
    const an = Object.assign({ byuz }, ekstra || {});
    const ok = boss3dCiz(ctx, g, 2, false, an, kod);
    if (!ok) return { ok: false };
    // boss3dCiz içindeki konum: x = -capaX*k, y = 23*s - capaY*k, w=h=hucre*k
    const veri = BOSS3D[kod];
    const s = 2;
    const H = 64 * s * 1.0;
    const k = H / veri.boy;
    const capaX = veri.capaX, capaY = veri.capaY;
    const x = -capaX * k;
    const y = 23 * s - capaY * k;
    const w = veri.hucre * k;
    const h = veri.hucre * k;
    const px = Math.round(200 + x + w / 2);
    const py = Math.round(200 + y + h / 2);
    const d = Array.from(ctx.getImageData(px, py, 1, 1).data);
    return { ok: true, px: d.slice(0, 3), sonSatir: B3D.sonSatir };
  }, { kod, byuz, ekstra });
}

function yakin(a, b, tol) {
  for (let i = 0; i < 3; i++) if (Math.abs(a[i] - b[i]) > tol) return false;
  return true;
}

try {
  const p = await sayfa();
  await p.waitForFunction(() => boss3dHazirMi('ZZ') && boss3dHazirMi('ZZ3'), null, { timeout: 5000 });

  await sina('a) 5 satırlı ZZ: her ifade kendi satır rengini verir', async () => {
    const ifadeler = ['bekle', 'kovala', 'kirp', 'aci', 'ofke'];
    for (let i = 0; i < ifadeler.length; i++) {
      const r = await ortaPiksel(p, 'ZZ', { kare: ifadeler[i], onceki: null, k: 1, fx: 1 });
      assert.equal(r.ok, true);
      assert.ok(yakin(r.px, ZZ_RENK[i], 4), `${ifadeler[i]}: ${r.px} != ${ZZ_RENK[i]}`);
      assert.equal(r.sonSatir.a, i);
      assert.equal(r.sonSatir.onceki, null);
    }
  });

  await sina('b) geçiş: aci/onceki=bekle k=0.5 → orta renk, sonSatir {a:3,onceki:0,k:0.5}', async () => {
    const r = await ortaPiksel(p, 'ZZ', { kare: 'aci', onceki: 'bekle', k: 0.5, fx: 1 });
    assert.equal(r.ok, true);
    const beklenen = [0, 1, 2].map((i) => Math.round((ZZ_RENK[0][i] + ZZ_RENK[3][i]) / 2));
    assert.ok(yakin(r.px, beklenen, 12), `${r.px} != ${beklenen}`);
    assert.deepEqual(r.sonSatir, { a: 3, onceki: 0, k: 0.5 });
  });

  await sina('c) k=1 iken onceki verilse bile yalnız yeni satır; sonSatir.onceki null', async () => {
    const r = await ortaPiksel(p, 'ZZ', { kare: 'aci', onceki: 'bekle', k: 1, fx: 1 });
    assert.equal(r.ok, true);
    assert.ok(yakin(r.px, ZZ_RENK[3], 4), `${r.px} != ${ZZ_RENK[3]}`);
    assert.equal(r.sonSatir.onceki, null);
    assert.equal(r.sonSatir.a, 3);
  });

  await sina('d) 3 satırlı eski veri: kovala→normal, kirp→normal, aci→aci, ofke→ofke', async () => {
    const bekle = await ortaPiksel(p, 'ZZ3', { kare: 'kovala', onceki: null, k: 1, fx: 1 });
    assert.ok(yakin(bekle.px, ZZ3_RENK[0], 4), `kovala: ${bekle.px} != ${ZZ3_RENK[0]}`);
    const kirp = await ortaPiksel(p, 'ZZ3', { kare: 'kirp', onceki: null, k: 1, fx: 1 });
    assert.ok(yakin(kirp.px, ZZ3_RENK[0], 4), `kirp: ${kirp.px} != ${ZZ3_RENK[0]}`);
    const aci = await ortaPiksel(p, 'ZZ3', { kare: 'aci', onceki: null, k: 1, fx: 1 });
    assert.ok(yakin(aci.px, ZZ3_RENK[2], 4), `aci: ${aci.px} != ${ZZ3_RENK[2]}`);
    const ofke = await ortaPiksel(p, 'ZZ3', { kare: 'ofke', onceki: null, k: 1, fx: 1 });
    assert.ok(yakin(ofke.px, ZZ3_RENK[1], 4), `ofke: ${ofke.px} != ${ZZ3_RENK[1]}`);
  });

  await sina('e) kükreme: sarj>0 → sonSatir.a === 4 (ofke)', async () => {
    const r = await ortaPiksel(p, 'ZZ', { kare: 'kirp', fx: 1 }, { sarj: 0.8 });
    assert.equal(r.ok, true);
    assert.equal(r.sonSatir.a, 4);
    assert.equal(r.sonSatir.onceki, null);
    assert.equal(r.sonSatir.k, 1);
  });

  await sina('f) gerçek veri: BOSS3D.klasik.satir 5 satırlı', async () => {
    const satir = await p.evaluate(() => BOSS3D.klasik && BOSS3D.klasik.satir);
    assert.deepEqual(satir, ["bekle", "kovala", "kirp", "aci", "ofke"]);
  });

  await sina('g) sayfa hatası yok', async () => {
    assert.deepEqual(hatalar, []);
  });
} finally {
  await b.close();
  sunucu.close();
}

for (const s of sonuclar) console.log(s);
const basarili = sonuclar.filter((s) => s.startsWith('TAMAM')).length;
console.log(`b3y1: ${basarili}/${sonuclar.length}`);
if (basarili !== sonuclar.length) process.exitCode = 1;
