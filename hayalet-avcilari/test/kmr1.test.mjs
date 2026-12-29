// Hayalet Avcıları — KMR1: kamera geri çekildi (Brawl Stars benzeri çerçeve).
// Çalıştırma: node test/kmr1.test.mjs   (KMR1_PNG=<klasör> ile ekran görüntüleri)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const PNG = process.env.KMR1_PNG || null;
if (PNG) fs.mkdirSync(PNG, { recursive: true });
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4' };
const sonuclar = [];
async function sina(ad, fn) { try { await fn(); sonuclar.push('✓ ' + ad); } catch (e) { sonuclar.push('✗ ' + ad + ': ' + e.message.split('\n')[0]); } }
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
const hatalar = [];

async function sayfa(en, boy, dpr = 1) {
  const ctx = await b.newContext({ viewport: { width: en, height: boy }, deviceScaleFactor: dpr, hasTouch: true });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => hatalar.push(`${en}x${boy}: ${e.stack || e.message}`));
  await p.addInitScript(() => {
    localStorage.setItem('hayaletAvcilariDil', 'tr');
    localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof kameraGuncelle === 'function' && typeof engelOlcegi === 'function' && typeof useWeapon === 'function');
  await p.evaluate(() => {
    window.__kare = (n) => new Promise((res) => { let i = 0; const f = () => { if (++i >= n) return res(); requestAnimationFrame(f); }; requestAnimationFrame(f); });
    window.__basla = async () => {
      save.playerName = save.playerName || 'Deniz';
      startGame(); game.paused = false;
      await window.__kare(3);
    };
  });
  return p;
}

async function boyut(en, boy, dpr = 1) {
  const p = await sayfa(en, boy, dpr);
  await p.evaluate(() => window.__basla());
  return p;
}

try {
  // a) Telefon yatay 844×390
  await sina('a) Telefon yatay 844×390: viewScale ≈ 844/913, eskiOlcek=1, W≈913, mantikW=844', async () => {
    const p = await boyut(844, 390);
    const r = await p.evaluate(() => ({ vs: game.viewScale, es: game.eskiOlcek, W: game.W, H: game.H, mW: game.mantikW, mH: game.mantikH }));
    assert.ok(Math.abs(r.vs - 844 / 913) < 1e-9, 'viewScale ' + r.vs);
    assert.equal(r.es, 1);
    assert.ok(Math.abs(r.W - 913) < 1e-6, 'W ' + r.W);
    assert.ok(Math.abs(r.H - 390 / (844 / 913)) < 1e-6, 'H ' + r.H);
    assert.ok(Math.abs(r.mW - 844) < 1e-6, 'mantikW ' + r.mW);
    assert.ok(Math.abs(r.mH - 390) < 1e-6, 'mantikH ' + r.mH);
    await p.context().close();
  });

  // b) Telefon dikey 390×844
  await sina('b) Telefon dikey 390×844: viewScale ≈ 844/913, mantikW=390, mantikH=844, H≈913', async () => {
    const p = await boyut(390, 844);
    const r = await p.evaluate(() => ({ vs: game.viewScale, mW: game.mantikW, mH: game.mantikH, H: game.H }));
    assert.ok(Math.abs(r.vs - 844 / 913) < 1e-9, 'viewScale ' + r.vs);
    assert.ok(Math.abs(r.mW - 390) < 1e-6, 'mantikW ' + r.mW);
    assert.ok(Math.abs(r.mH - 844) < 1e-6, 'mantikH ' + r.mH);
    assert.ok(Math.abs(r.H - 913) < 1e-6, 'H ' + r.H);
    await p.context().close();
  });

  // c) Tablet 1280×800
  await sina('c) Tablet 1280×800: eskiOlcek=1.35, viewScale ≈ min(1.35, 1280/913), mantikW ≈ 1280/1.35', async () => {
    const p = await boyut(1280, 800);
    const r = await p.evaluate(() => ({ vs: game.viewScale, es: game.eskiOlcek, mW: game.mantikW }));
    assert.equal(r.es, 1.35);
    assert.ok(Math.abs(r.vs - Math.min(1.35, 1280 / 913)) < 1e-9, 'viewScale ' + r.vs);
    assert.ok(Math.abs(r.mW - 1280 / 1.35) < 1e-6, 'mantikW ' + r.mW);
    await p.context().close();
  });

  // d) Büyük masaüstü 1920×1080
  await sina('d) Masaüstü 1920×1080: eskiOlcek=1.35, viewScale=1.35, W≈1920/1.35', async () => {
    const p = await boyut(1920, 1080);
    const r = await p.evaluate(() => ({ vs: game.viewScale, es: game.eskiOlcek, W: game.W }));
    assert.equal(r.es, 1.35);
    assert.ok(Math.abs(r.vs - 1.35) < 1e-9, 'viewScale ' + r.vs);
    assert.ok(Math.abs(r.W - 1920 / 1.35) < 1e-6, 'W ' + r.W);
    await p.context().close();
  });

  // e) Görünen alan hiçbir boyutta eskisinden küçük değil
  await sina('e) Görünen alan ≥ mantık görüşü (a–d)', async () => {
    for (const [en, boy] of [[844, 390], [390, 844], [1280, 800], [1920, 1080]]) {
      const p = await boyut(en, boy);
      const r = await p.evaluate(() => ({ W: game.W, H: game.H, mW: game.mantikW, mH: game.mantikH }));
      assert.ok(r.W >= r.mW - 1e-6, `${en}x${boy} W ${r.W} < mW ${r.mW}`);
      assert.ok(r.H >= r.mH - 1e-6, `${en}x${boy} H ${r.H} < mH ${r.mH}`);
      await p.context().close();
    }
  });

  // f) Mantık kamerası oyuncuyu ortalar
  await sina('f) 844×390: mantikKamera ve camera oyuncuyu ortalar', async () => {
    const p = await boyut(844, 390);
    const r = await p.evaluate(() => {
      const P = game.player;
      P.x = game.worldW / 2; P.y = game.worldH / 2;
      kameraGuncelle(0, true);
      return {
        px: P.x, py: P.y,
        mkx: game.mantikKamera.x, mky: game.mantikKamera.y,
        mW: game.mantikW, mH: game.mantikH,
        cx: game.camera.x, cy: game.camera.y,
        W: game.W, H: game.H,
        worldW: game.worldW, worldH: game.worldH,
      };
    });
    if (r.worldW > r.mW) assert.ok(Math.abs(r.mkx + r.mW / 2 - r.px) <= 1, 'mantikKamera.x ortalama ' + (r.mkx + r.mW / 2) + ' vs ' + r.px);
    if (r.worldW > r.W) assert.ok(Math.abs(r.cx + r.W / 2 - r.px) <= 1, 'camera.x ortalama ' + (r.cx + r.W / 2) + ' vs ' + r.px);
    else assert.ok(Math.abs(r.cx - (r.worldW - r.W) / 2) <= 1, 'camera.x ortalanmadı');
    await p.context().close();
  });

  // g) Dünya görüşten küçükse ortalanır
  await sina('g) Dünya görüşten küçükse camera.y ortalanır', async () => {
    const p = await boyut(844, 390);
    const r = await p.evaluate(() => {
      const eski = game.worldH;
      game.worldH = game.H - 200;
      kameraGuncelle(0, true);
      const cy = game.camera.y;
      const beklenen = (game.worldH - game.H) / 2;
      game.worldH = eski;
      return { cy, beklenen };
    });
    assert.ok(Math.abs(r.cy - r.beklenen) < 1e-6, 'camera.y ' + r.cy + ' vs ' + r.beklenen);
    await p.context().close();
  });

  // h) Engel önbellek ölçeği
  await sina('h) engelOlcegi: 844×390 dpr2 → 2; 1280×800 dpr1 → 1.35', async () => {
    const p1 = await boyut(844, 390, 2);
    const r1 = await p1.evaluate(() => engelOlcegi());
    assert.ok(Math.abs(r1 - 2) < 1e-9, 'dpr2 ' + r1);
    await p1.context().close();
    const p2 = await boyut(1280, 800, 1);
    const r2 = await p2.evaluate(() => engelOlcegi());
    assert.ok(Math.abs(r2 - 1.35) < 1e-9, 'tablet ' + r2);
    await p2.context().close();
  });

  // i) Yıldırım mantık görüşüyle
  await sina('i) Yıldırım: mantık görüşü içindeki hayalet vurulur, dışındaki vurulmaz', async () => {
    const p = await boyut(844, 390);
    const r = await p.evaluate(() => {
      const P = game.player;
      P.x = game.worldW / 2; P.y = game.worldH / 2;
      kameraGuncelle(0, true);
      game.ghosts.length = 0;
      const mk = game.mantikKamera, mW = game.mantikW, mH = game.mantikH;
      const icX = P.x + 300;
      const disX = mk.x + mW + 46; // KMR4: 913 birimde görünen pay her yanda ≈ 34 birim (844×390): mantık payının (40) dışındaki nokta artık ekranın da dışında
      const ic = { x: icX, y: P.y, hp: 999, maxHp: 999, size: 40, speed: 0, r: 22 };
      const dis = { x: disX, y: P.y, hp: 999, maxHp: 999, size: 40, speed: 0, r: 22 };
      game.ghosts.push(ic, dis);
      const disGorunur = disX < game.camera.x + game.W;
      if (online) online.mode = null;
      game.running = true; game.paused = false; P.dead = false;
      ensureAmmoStock(P.charKey).simsek = 1; // useWeapon stok yoksa hiçbir şey yapmadan döner
      useWeapon('simsek');
      return { icHp: ic.hp, disHp: dis.hp, disGorunur, icX, disX, camSag: game.camera.x + game.W, mkSag: mk.x + mW };
    });
    if (r.camSag - r.mkSag > 46) assert.ok(r.disGorunur, 'dış hayalet görünen alanda olmalı (disX ' + r.disX + ' < camSag ' + r.camSag + ')'); // KMR4: pay 46'dan darsa bu koşul kurulamaz
    assert.ok(r.icHp < 999, 'iç hayalet vurulmadı');
    assert.equal(r.disHp, 999, 'dış hayalet vurulmamalı');
    await p.context().close();
  });

  // j) Sayfa hatası yok
  await sina('j) Sayfa hatası yok', async () => {
    assert.equal(hatalar.length, 0, hatalar.slice(0, 2).join(' | '));
  });

  // k) Ekran görüntüleri
  if (PNG) {
    await sina('k) Ekran görüntüleri (844×390, 390×844, 1280×800)', async () => {
      for (const [en, boy] of [[844, 390], [390, 844], [1280, 800]]) {
        const p = await boyut(en, boy);
        await p.evaluate(() => {
          game.level = 1;
          for (let i = 0; i < 60; i++) update(1 / 60, performance.now());
        });
        await p.screenshot({ path: path.join(PNG, `kmr1-${en}x${boy}.png`) });
        await p.context().close();
      }
    });
  }
} finally {
  await b.close();
  sunucu.close();
}

for (const s of sonuclar) console.log(s);
const basarisiz = sonuclar.filter((s) => s.startsWith('✗')).length;
if (basarisiz) { console.log(basarisiz + ' sınama başarısız'); process.exitCode = 1; }
else console.log('Tüm sınamalar başarılı (' + sonuclar.length + ')');
