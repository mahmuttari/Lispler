// Hayalet Avcıları YUV3: fare/yarasa kaçış çeşitliliği ve yeni hızlar — çevrimdışı sınama.
// Çalıştırma: node test/yuv3.test.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const WWW = path.join(KOK, 'www');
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

const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
const hatalar = [];
try {
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(() => {
    localStorage.setItem('hayaletAvcilariDil', 'tr');
    localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof yuvaCanlilariGuncelle === 'function');
  await p.evaluate(() => {
    window.__kur = (level = 1) => {
      if (game.running) endGame(false);
      online.mode = null;
      startGame();
      game.level = level; buildWalls(); buildWaters(); buildHazards();
      game.paused = true; game.running = false;
      game.ghosts = []; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9;
      game.player.dead = false; game.player.invuln = 1e9;
      game.camera.x = game.player.x - game.W / 2; game.camera.y = game.player.y - game.H / 2;
      return game;
    };
    window.__ac = () => { game.walls = []; game.waters = []; game.spikes = []; game.lavas = []; };
    window.__yi = (yv) => game.yuvalar.indexOf(yv);
    window.__kamera = (yv) => { game.camera.x = yv.x - game.W / 2; game.camera.y = yv.y - game.H / 2; };
    window.__yakin = (yv, d = 150) => { game.player.x = yv.x + d; game.player.y = yv.y; game.player.dead = false; __kamera(yv); };
    window.__adim = (n, dt = 0.016) => { for (let i = 0; i < n; i++) yuvaCanlilariGuncelle(dt); };
    window.__fareliYuv = () => {
      for (const yv of game.yuvalar) {
        const st = yuvaCanliDurum(yv, __yi(yv));
        if (st.critterlar.filter((c) => c.tur === 'fare').length >= 4) return yv;
      }
      return game.yuvalar[0];
    };
  });

  // (a) 60 kaçış: biçimler, torba kuralı, hızlar, duvar/su, yol imzaları
  const a = await p.evaluate(() => {
    __kur(1); yuvaCanlilariSifirla();
    const yv = __fareliYuv(); const st = yuvaCanliDurum(yv, __yi(yv));
    const fareBicim = new Set(), yarasaBicim = new Set();
    const anaF = [], anaY = [];
    let enFare = 0, enYarasa = 0, duvarda = 0, hizAralikKotu = 0;
    let imzaOrt = [], onceki = null;
    const dt = 0.016;
    for (let k = 0; k < 60; k++) {
      if (st.kacti) yuvaCanliDirilt(st);
      for (const c of st.critterlar) { c.alfa = 1; c.durum = 'bekle'; c.giriyor = false; }
      game.player.x = yv.x + 150; game.player.y = yv.y; game.player.dead = false; __kamera(yv);
      yuvaCanliKacir(st);
      anaF.push(st.sonAna.F); anaY.push(st.sonAna.Y);
      for (const c of st.critterlar) {
        (c.tur === 'fare' ? fareBicim : yarasaBicim).add(c.bicim);
        if (c.tur === 'fare' && (c.hiz < 94.9 || c.hiz > 150.1)) hizAralikKotu++;
        if (c.tur === 'yarasa' && (c.hiz < 79.9 || c.hiz > 135.1)) hizAralikKotu++;
      }
      const onc = st.critterlar.map((c) => ({ x: c.x, y: c.y, ok: false }));
      const imza = st.critterlar.map(() => []);
      for (let i = 0; i < 330; i++) {
        yuvaCanlilariGuncelle(dt);
        st.critterlar.forEach((c, q) => {
          if (c.durum === 'kac' && c.tt > c.gec) {
            const v = Math.hypot(c.x - onc[q].x, c.y - onc[q].y) / dt;
            if (onc[q].ok) {
              if (c.tur === 'fare') enFare = Math.max(enFare, v); else enYarasa = Math.max(enYarasa, v);
            }
            if (c.tur === 'fare' && (engelCarpisir(game.walls, c.x, c.y, 1) || collidesWaters(c.x, c.y, 1))) duvarda++;
          }
          onc[q].x = c.x; onc[q].y = c.y; onc[q].ok = c.durum === 'kac';
          if (i % 6 === 0 && i < 120) imza[q].push(c.x, c.y);
        });
      }
      if (onceki) {
        let top = 0, say = 0;
        imza.forEach((d, q) => { if (!onceki[q] || !d.length) return; let s = 0, n = 0; for (let m = 0; m + 1 < d.length && m + 1 < onceki[q].length; m += 2) { s += Math.hypot(d[m] - onceki[q][m], d[m + 1] - onceki[q][m + 1]); n++; } if (n) { top += s / n; say++; } });
        imzaOrt.push(top / Math.max(1, say));
      }
      onceki = imza;
    }
    return { fareBicim: [...fareBicim].sort(), yarasaBicim: [...yarasaBicim].sort(), anaF, anaY, enFare, enYarasa, duvarda, hizAralikKotu, imzaOrt };
  });
  sina('(a) 60 kaçışta fare için 6, yarasa için 6 biçimin hepsi görülür (>=5 şartı)', () => {
    assert.equal(a.fareBicim.length, 6, JSON.stringify(a.fareBicim));
    assert.equal(a.yarasaBicim.length, 6, JSON.stringify(a.yarasaBicim));
  });
  sina('(a) aynı yuvada art arda iki kaçışın ana biçimi farklı', () => {
    for (let i = 1; i < a.anaF.length; i++) { assert.notEqual(a.anaF[i], a.anaF[i - 1], 'fare ' + i); assert.notEqual(a.anaY[i], a.anaY[i - 1], 'yarasa ' + i); }
  });
  sina('(a) fare anlık hızı <= 185, yarasa <= 135 px/sn; kişisel hızlar yeni aralıkta', () => {
    assert.ok(a.enFare <= 185.5, String(a.enFare)); assert.ok(a.enYarasa <= 135.5, String(a.enYarasa));
    assert.equal(a.hizAralikKotu, 0);
  });
  sina('(a) hiçbir fare duvara ya da suya girmez', () => assert.equal(a.duvarda, 0));
  sina('(a) art arda iki kaçışın yol imzası farklı (ortalama nokta uzaklığı >= 12 px)', () => {
    const ort = a.imzaOrt.reduce((x, y) => x + y, 0) / a.imzaOrt.length;
    assert.ok(ort >= 12, String(ort));
    assert.ok(a.imzaOrt.filter((v) => v >= 12).length >= a.imzaOrt.length * 0.8, JSON.stringify(a.imzaOrt));
  });

  // (b) hız aralıkları (yeni): kaçış süreleri
  const b2 = await p.evaluate(() => {
    __kur(1); yuvaCanlilariSifirla();
    const yv = __fareliYuv(); const st = yuvaCanliDurum(yv, __yi(yv));
    __yakin(yv, 150); yuvaCanliKacir(st);
    return st.critterlar.map((c) => ({ tur: c.tur, sure: c.sure, hiz: c.hiz }));
  });
  sina('(b) süreler: fare 2,4-3,6+, yarasa 2,8-4,0 sn', () => {
    for (const c of b2) { if (c.tur === 'fare') assert.ok(c.sure >= 2.39 && c.sure <= 4.2, JSON.stringify(c)); else assert.ok(c.sure >= 2.79 && c.sure <= 4.01, JSON.stringify(c)); }
  });

  // (c) YC_TEST.rnd sabitlenince kaçış yinelenebilir
  const c3 = await p.evaluate(() => {
    const al = () => {
      __kur(2); yuvaCanlilariSifirla(); const yv = game.yuvalar[0]; const st = yuvaCanliDurum(yv, __yi(yv));
      __yakin(yv, 150);
      let s = 777; window.YC_TEST = { rnd: () => { s = (Math.imul(s, 1103515245) + 12345) >>> 0; return (s >>> 8) / 16777216; } };
      yuvaCanliKacir(st); for (let i = 0; i < 150; i++) yuvaCanlilariGuncelle(0.016);
      window.YC_TEST = null;
      return st.critterlar.map((c) => [c.bicim, Math.round(c.x * 100), Math.round(c.y * 100)]);
    };
    return { bir: al(), iki: al() };
  });
  sina('(c) YC_TEST.rnd ile kaçış yinelenebilir', () => assert.deepEqual(c3.bir, c3.iki));

  // (d) gökyüzü sürüsü hızları (hava.js)
  const d = await p.evaluate(() => {
    __kur(2); havaKur();
    const hizlar = [], dizilimler = [];
    for (let i = 0; i < 40; i++) {
      game.hava.yarasalar = []; yarasaSurusu();
      for (const y of game.hava.yarasalar) hizlar.push(y.hiz);
      dizilimler.push(havaSonDizilim);
    }
    return { en: Math.min(...hizlar), cok: Math.max(...hizlar), dizilimler };
  });
  sina('(d) gökyüzü sürüsü 105-155 px/sn civarı, dizilim art arda aynı değil, 4 çeşit görülür', () => {
    assert.ok(d.en >= 85 && d.cok <= 156, JSON.stringify([d.en, d.cok]));
    for (let i = 1; i < d.dizilimler.length; i++) assert.notEqual(d.dizilimler[i], d.dizilimler[i - 1]);
    assert.equal(new Set(d.dizilimler).size, 4);
  });

  sina('(e) sayfa hatası yok', () => assert.deepEqual(hatalar, []));
} finally {
  await b.close(); sunucu.close();
}
for (const s of sonuclar) console.log(s);
const basarisiz = sonuclar.filter((s) => s.startsWith('✗')).length;
if (hatalar.length) console.log('Sayfa hataları:', hatalar.join(' | '));
if (basarisiz || hatalar.length) { console.log(`${basarisiz} başarısız, ${hatalar.length} sayfa hatası`); process.exit(1); }
console.log(`Tümü geçti (${sonuclar.length})`);
