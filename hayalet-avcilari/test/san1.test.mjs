// Hayalet Avcıları: SAN1 — sandık/ev açılma efektleri (10 kodlu efekt, belirlenimli seçim, havuz, az hareket, performans).
// Çalıştırma: node test/san1.test.mjs   (SAN1_PNG=<klasör> verilirse efekt ortası ekran görüntüleri kaydedilir)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg' };
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;
const sonuclar = [];
async function sina(ad, fn) {
  try { await fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); }
}
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
const hatalar = [];
try {
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(() => {
    localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof gorsel === 'function' && !!gorsel('ui-can-cubugu') && typeof sandikGanimet === 'function' && typeof sandikEfektBaslat === 'function', null, { timeout: 20000 });

  await p.evaluate(() => {
    window.__sahne = () => {
      startGame(); _donguNo++; game.ghosts = []; game.spawnTimer = 1e9; game.player.invuln = 1e9;
      SEF.liste.length = 0; SEF.son = -1; SEF.say = 0;
      return game.sandiklar.length;
    };
    window.__sayan = () => {
      const c = document.createElement('canvas'); c.width = game.W; c.height = game.H;
      const x = c.getContext('2d');
      const S = { drawImage: 0, fill: 0, stroke: 0, grad: 0, fillRect: 0, ctx: x };
      for (const ad of ['drawImage', 'fill', 'stroke', 'fillRect']) { const o = x[ad].bind(x); x[ad] = (...a) => { S[ad]++; return o(...a); }; }
      for (const ad of ['createRadialGradient', 'createLinearGradient']) { const o = x[ad].bind(x); x[ad] = (...a) => { S.grad++; return o(...a); }; }
      return S;
    };
  });

  await sina('SAN1 (1) dosya yüklü: 10 ad, 10 çizici, Math.random yok', async () => {
    const r = await p.evaluate(() => ({ n: SEF.adlar.length, c: SEF_CIZ.length, h: typeof sandikEfektBaslat }));
    assert.equal(r.n, 10); assert.equal(r.c, 10); assert.equal(r.h, 'function');
    const kod = fs.readFileSync(path.join(WWW, 'sandik-efekt.js'), 'utf8').replace(/\/\/.*$/gm, '');
    assert.ok(!/Math\.random/.test(kod), 'Math.random kullanılmış');
  });

  await sina('SAN1 (2) 10 efektin her biri hatasız çizilir (normal ve nadir) ve süresi bitince havuza döner; parçacık ≤ 60', async () => {
    const r = await p.evaluate(() => {
      __sahne(); const S = __sayan(), sonuc = [];
      const P = game.player; game.camera.x = P.x - game.W / 2; game.camera.y = P.y - game.H / 2;
      for (let tur = 0; tur < 10; tur++) for (const rut of [0, 3]) {
        SEF.liste.length = 0;
        const t0 = 1000;
        const e = sandikEfektBaslat(P.x, P.y, tur, rut, 'x' + tur, 1, t0);
        const d0 = S.drawImage + S.fill + S.stroke + S.fillRect;
        for (let k = 0; k <= 20; k++) sandikEfektCiz(S.ctx, t0 + k * e.sure * 1000 / 20 * 0.99);
        const cizim = S.drawImage + S.fill + S.stroke + S.fillRect - d0;
        const n = e.n, sure = e.sure;
        sandikEfektCiz(S.ctx, t0 + sure * 1000 + 5);
        sonuc.push({ tur, rut, cizim, n, kalan: SEF.liste.length, sure });
      }
      return { sonuc, havuz: SEF.havuz.length };
    });
    for (const s of r.sonuc) {
      assert.ok(s.cizim > 5, `tür ${s.tur} rut ${s.rut}: çizim ${s.cizim}`);
      assert.ok(s.n <= 60, `tür ${s.tur}: parçacık ${s.n}`);
      assert.equal(s.kalan, 0, `tür ${s.tur}: havuzdan düşmedi`);
      assert.ok(s.sure >= 0.9 && s.sure <= 2.3, `tür ${s.tur}: süre ${s.sure}`);
    }
    assert.ok(r.havuz >= 1 && r.havuz <= 3, `havuz ${r.havuz}`);
  });

  await sina('SAN1 (3) tohum: 200 tohumda 10 türün hepsi ≥ %4; aynı tohum aynı tür; aynı bölümde 6 sandık hep farklı', async () => {
    const r = await p.evaluate(() => {
      const say = new Array(10).fill(0), N = 200;
      for (let t = 0; t < N; t++) say[sandikEfektTuru(t % 6, 'tuz' + t, 1 + (t % 7), ['TR', 'DE', 'JP', '-'][t % 4])]++;
      const a = sandikEfektTuru(1, 'ABC', 4, 'TR'), b = sandikEfektTuru(1, 'ABC', 4, 'TR');
      let ayri = true;
      for (let t = 0; t < 100; t++) { const set = new Set([0, 1, 2, 3, 4, 5].map((i) => sandikEfektTuru(i, 'q' + t, 3, 'FR'))); if (set.size !== 6) ayri = false; }
      return { say, a, b, ayri };
    });
    r.say.forEach((n, i) => assert.ok(n / 200 >= 0.04, `tür ${i}: %${(n / 2).toFixed(1)} (${r.say.join(',')})`));
    assert.equal(r.a, r.b); assert.ok(r.ayri, 'aynı bölümde tekrar var');
  });

  await sina('SAN1 (4) gerçek sandikAc: efekt başlar; art arda aynı tür gelmez; yinelenmez; ev de efekt alır', async () => {
    const r = await p.evaluate(() => {
      __sahne(); const S = __sayan();
      const s0 = game.sandiklar[0];
      game.camera.x = s0.x - game.W / 2; game.camera.y = s0.y - game.H / 2;
      const once = SEF.liste.length;
      sandikAc(0); sandiklariCiz(S.ctx, 'on');
      const t1 = SEF.liste.length ? SEF.liste[SEF.liste.length - 1].tur : -1, bas1 = SEF.say;
      SEF.son = sandikEfektTuru(1, sandikTuz(), game.level || 1, yolculukUlkeKodu()); // ikinci sandığın doğal türüne eşit
      const beklenen = SEF.son;
      sandikAc(1); sandiklariCiz(S.ctx, 'on');
      const t2 = SEF.liste[SEF.liste.length - 1].tur;
      sandiklariCiz(S.ctx, 'on');
      const ev = !!game.ev; let evSay = 0;
      if (game.ev) { const n0 = SEF.say; evAc(); sandiklariCiz(S.ctx, 'on'); evSay = SEF.say - n0; }
      return { once, t1, bas1, t2, beklenen, say: SEF.say, ev, evSay, kalan: SEF.liste.length };
    });
    assert.equal(r.once, 0); assert.ok(r.t1 >= 0 && r.bas1 === 1, 'sandikAc efekt başlatmadı');
    assert.notEqual(r.t2, r.beklenen, 'art arda aynı tür');
    assert.equal(r.say, 2 + (r.ev ? 1 : 0), 'yinelenen başlatma');
    if (r.ev) assert.equal(r.evSay, 1, 'ev efekt almadı');
    assert.ok(r.kalan <= 3);
  });

  await sina('SAN1 (5) belirlenimli: aynı tohum aynı tür/konum/parçacık; çevrimiçi ilk eşitlemede (eski açılış) efekt oynamaz', async () => {
    const r = await p.evaluate(() => {
      __sahne(); const S = __sayan();
      const s0 = game.sandiklar[0];
      game.camera.x = s0.x - game.W / 2; game.camera.y = s0.y - game.H / 2;
      const tur = () => { const e = sandikEfektAc(s0, null, performance.now()); return [e.tur, e.rut, e.x, e.y, Array.from(e.r.slice(0, 8)).join()].join('|'); };
      SEF.son = -1; const a = tur(); SEF.son = -1; const c = tur();
      __sahne(); sandikDurumUygula(2); sandiklariCiz(S.ctx, 'on');
      return { a, c, eski: SEF.say, acik: game.sandiklar[1].acik };
    });
    assert.equal(r.a, r.c); assert.ok(r.acik); assert.equal(r.eski, 0, 'eşitlemede eski sandık efekt oynadı');
  });

  await sina('SAN1 (6) aynı anda en çok 3 efekt; ekran dışı çizilmez', async () => {
    const r = await p.evaluate(() => {
      __sahne(); const S = __sayan(), P = game.player;
      game.camera.x = P.x - game.W / 2; game.camera.y = P.y - game.H / 2;
      for (let i = 0; i < 6; i++) sandikEfektBaslat(P.x + i * 5, P.y, i, 0, 't' + i, 1, 1000);
      const bes = SEF.liste.length;
      SEF.liste.length = 0;
      sandikEfektBaslat(P.x + 5000, P.y + 5000, 2, 0, 'u', 1, 1000);
      const d0 = S.drawImage + S.fill + S.fillRect + S.stroke; sandikEfektCiz(S.ctx, 1500);
      return { bes, uzak: S.drawImage + S.fill + S.fillRect + S.stroke - d0 };
    });
    assert.equal(r.bes, 3); assert.equal(r.uzak, 0, 'ekran dışı çizildi');
  });

  await sina('SAN1 (7) performans: karede gradyan yaratılmaz; nadir sürüm büyür; az hareket: 1 drawImage + 1 halka', async () => {
    const r = await p.evaluate(() => {
      __sahne(); const S = __sayan(), P = game.player;
      game.camera.x = P.x - game.W / 2; game.camera.y = P.y - game.H / 2;
      let gradMax = 0, dmax = 0;
      for (let tur = 0; tur < 10; tur++) {
        SEF.liste.length = 0; const e = sandikEfektBaslat(P.x, P.y, tur, 3, 'p', 1, 0);
        for (let k = 1; k < 20; k++) { const g0 = S.grad, d0 = S.drawImage; sandikEfektCiz(S.ctx, k * e.sure * 50); gradMax = Math.max(gradMax, S.grad - g0); dmax = Math.max(dmax, S.drawImage - d0); }
      }
      const u0 = sandikEfektBaslat(P.x, P.y, 0, 0, 'a', 1, 0).u, u3 = sandikEfektBaslat(P.x, P.y, 0, 3, 'a', 1, 0).u;
      const n0 = sandikEfektBaslat(P.x, P.y, 2, 0, 'a', 1, 0).n, n3 = sandikEfektBaslat(P.x, P.y, 2, 3, 'a', 1, 0).n;
      const eskiAz = window.aeAzHareket; window.aeAzHareket = () => true;
      SEF.liste.length = 0; const e = sandikEfektBaslat(P.x, P.y, 5, 3, 'a', 1, 0);
      const S2 = __sayan(); sandikEfektCiz(S2.ctx, 300);
      window.aeAzHareket = eskiAz;
      return { gradMax, dmax, u0, u3, n0, n3, az: [S2.drawImage, S2.stroke, S2.fill + S2.fillRect, S2.grad], azSure: e.sure };
    });
    assert.equal(r.gradMax, 0, 'karede gradyan yaratıldı'); assert.ok(r.dmax <= 80, `kare başına drawImage ${r.dmax}`);
    assert.ok(r.u3 > r.u0 && r.n3 > r.n0, 'nadir sürüm büyümedi');
    assert.deepEqual(r.az, [1, 1, 0, 0], `az hareket ${r.az}`); assert.ok(r.azSure <= 0.8);
  });

  if (process.env.SAN1_PNG) {
    await sina('SAN1 (8) ekran görüntüleri (390×844, efekt ortası)', async () => {
      fs.mkdirSync(process.env.SAN1_PNG, { recursive: true });
      for (const tur of [0, 1, 2, 4, 5, 7, 8, 9, 3, 6]) {
        await p.evaluate((tur) => {
          __sahne(); const s0 = game.sandiklar[0], P = game.player;
          P.x = s0.x; P.y = s0.y + 90; game.camera.x = s0.x - game.W / 2; game.camera.y = s0.y - game.H / 2 - 60;
          sandikAc(0); SEF.liste.length = 0;
          const e = sandikEfektBaslat(s0.x, s0.y - 16, tur, 2, 'g' + tur, 1.2, performance.now());
          e.bas = performance.now() - e.sure * 450; render();
        }, tur);
        await p.screenshot({ path: path.join(process.env.SAN1_PNG, `efekt-${tur}.png`) });
      }
    });
  }

  await sina('sayfa hatası yok', async () => { assert.deepEqual(hatalar, []); });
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
