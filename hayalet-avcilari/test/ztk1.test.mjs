// Hayalet Avcıları ZTK1: boss giriş takı (Meshy 3B, iki kare) son köprünün karşısında; ayaklar katı, ortasından geçilir.
// Çalıştırma: node test/ztk1.test.mjs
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
  await p.waitForFunction(() => typeof startGame === 'function' && typeof yolculukArenaKapiKutu === 'function' &&
    typeof yolculukGecitEgri === 'function' && typeof yolculukKopruKutu === 'function' &&
    typeof yolculukYuruyebilir === 'function' && typeof yolculukYolVarMi === 'function' && typeof render === 'function' &&
    typeof yolculukTakYer === 'function' && typeof yolculukTakCarpisir === 'function' &&
    typeof yolculukArenaKapida === 'function' && typeof collidesWalls === 'function');

  await p.evaluate(() => {
    window.__kur = (level = 1, tur = null) => {
      if (game.running) endGame(false);
      online.mode = null;
      startGame(tur ? { tur: true, ulke: ulkeKodla(tur).sira } : undefined);
      game.paused = true;
      if (!tur) { game.level = level; buildWalls(); buildWaters(); buildHazards(); }
      game.ghosts = []; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9;
      game.player.invuln = 1e9; game.player.dead = false; game.player.dusus = null; game.player.gizli = false;
      return game;
    };
  });

  // (a) görsel listesi ve yükleme
  const gorselBilgi = await p.evaluate(() => {
    const a = GORSEL_LISTESI['tak-arka'], o = GORSEL_LISTESI['tak-on'];
    return { a, o, w: TAK_RESIM.w, h: TAK_RESIM.h };
  });
  sina('(a) GORSEL_LISTESI tak-arka/tak-on 258x360 ve TAK_RESIM ile aynı', () => {
    assert.deepEqual(gorselBilgi.a, [258, 360]);
    assert.deepEqual(gorselBilgi.o, [258, 360]);
    assert.equal(gorselBilgi.w, 258);
    assert.equal(gorselBilgi.h, 360);
  });
  await p.waitForFunction(() => !!gorsel('tak-arka') && !!gorsel('tak-on'), null, { timeout: 90000 });
  const yuklendi = await p.evaluate(() => ({ a: !!gorsel('tak-arka'), o: !!gorsel('tak-on') }));
  sina('(a) tak-arka ve tak-on yüklendi', () => {
    assert.equal(yuklendi.a, true);
    assert.equal(yuklendi.o, true);
  });

  // (b) yerleşim: belirlenim, cy hizası, köprü sağı, arena sağı
  const geo = await p.evaluate(() => {
    const out = {};
    for (const lv of [1, 4, 9]) {
      __kur(lv);
      const d = game._yolculukDuzen;
      const g = d.zones[d.zones.length - 1].gate;
      const t1 = yolculukTakYer(d), t2 = yolculukTakYer(d);
      delete d._tak;
      const t3 = yolculukTakYer(d);
      const K = yolculukKopruKutu(yolculukKopruTabloAnahtari(), (g.x0 + g.x1) / 2, g.cy);
      out['lv' + lv] = {
        t1, t2, t3,
        gcy: g.cy,
        kopruSag: K.x + K.w,
        arenaX1: d.arena.x1,
      };
    }
    return out;
  });
  for (const lv of ['lv1', 'lv4', 'lv9']) {
    sina(`(b) ${lv}: tak yeri belirlenimli, cy hizalı, köprünün ve arenanın sağında`, () => {
      const q = geo[lv];
      assert.deepEqual(q.t2, q.t1, `${lv}: iki çağrı farklı`);
      assert.deepEqual(q.t3, q.t1, `${lv}: önbellek silindikten sonra farklı`);
      assert.ok(Math.abs(q.t1.cy - q.gcy) < 1e-6, `${lv}: cy farkı ${q.t1.cy - q.gcy}`);
      assert.ok(q.t1.arka.x - q.t1.arka.rx > q.kopruSag, `${lv}: uzak ayak sol kenarı ${q.t1.arka.x - q.t1.arka.rx} köprü sağı ${q.kopruSag}`);
      assert.ok(q.t1.x + q.t1.w <= q.arenaX1, `${lv}: tak sağı ${q.t1.x + q.t1.w} arena sağı ${q.arenaX1}`);
    });
  }

  // (c) ayaklar katı
  const kati = await p.evaluate(() => {
    const out = {};
    for (const lv of [1, 4, 9]) {
      __kur(lv);
      const d = game._yolculukDuzen, t = yolculukTakYer(d);
      out['lv' + lv] = {
        arkaYuru: yolculukYuruyebilir(t.arka.x, t.arka.y, 22),
        onYuru: yolculukYuruyebilir(t.on.x, t.on.y, 22),
        arkaDuvar: collidesWalls(t.arka.x, t.arka.y, 5),
      };
    }
    return out;
  });
  for (const lv of ['lv1', 'lv4', 'lv9']) {
    sina(`(c) ${lv}: takın iki ayağı da katı`, () => {
      const q = kati[lv];
      assert.equal(q.arkaYuru, false, `${lv}: uzak ayak yürünebilir`);
      assert.equal(q.onYuru, false, `${lv}: yakın ayak yürünebilir`);
      assert.equal(q.arkaDuvar, true, `${lv}: collidesWalls uzak ayağı görmedi`);
    });
  }

  // (d) ortasından geçilir
  const gecit = await p.evaluate(() => {
    const out = {};
    for (const lv of [1, 4, 9]) {
      __kur(lv);
      const d = game._yolculukDuzen, g = d.zones[d.zones.length - 1].gate, t = yolculukTakYer(d);
      game.kopruAcik = new Array(d.zones.length).fill(true); game._kopruAnim = {};
      const noktalar = [];
      const x0 = g.x1 + 10, x1 = t.on.x + 120;
      for (let i = 0; i < 40; i++) {
        const x = x0 + (x1 - x0) * i / 39;
        noktalar.push({ x, ok: yolculukYuruyebilir(x, g.cy, 22) });
      }
      const orta = yolculukYuruyebilir(t.cx, g.cy, 22);
      out['lv' + lv] = { noktalar, orta };
    }
    return out;
  });
  for (const lv of ['lv1', 'lv4', 'lv9']) {
    sina(`(d) ${lv}: takın ortasından geçilir`, () => {
      const q = gecit[lv];
      const kotu = q.noktalar.filter((n) => !n.ok);
      assert.equal(kotu.length, 0, `${lv}: ${kotu.length} nokta kapalı (ilk x=${kotu[0] && kotu[0].x})`);
      assert.equal(q.orta, true, `${lv}: orta nokta yürünebilir değil`);
    });
  }

  // (e) arena kapısı sınaması takı da kapsar
  const kapida = await p.evaluate(() => {
    __kur(1);
    const d = game._yolculukDuzen, t = yolculukTakYer(d), g = d.zones[d.zones.length - 1].gate;
    return {
      arka: yolculukArenaKapida(d, t.arka.x - 5, t.arka.y - 5, 10, 10),
      on: yolculukArenaKapida(d, t.on.x - 5, t.on.y - 5, 10, 10),
      orta: yolculukArenaKapida(d, t.cx - 5, g.cy - 5, 10, 10),
    };
  });
  sina('(e) arena kapısı sınaması takın ayaklarına ve ortasına değer', () => {
    assert.equal(kapida.arka, true);
    assert.equal(kapida.on, true);
    assert.equal(kapida.orta, true);
  });

  // (f) Dünya Turu'nda da tak yerleşir
  const tur = await p.evaluate(() => {
    __kur(1);
    game.dunyaTuru = true;
    const d = game._yolculukDuzen;
    delete d._tak;
    const t = yolculukTakYer(d);
    const g = d.zones[d.zones.length - 1].gate;
    const K = yolculukKopruKutu(yolculukKopruTabloAnahtari(), (g.x0 + g.x1) / 2, g.cy);
    const sonuc = { t, kopruSag: K.x + K.w };
    game.dunyaTuru = false;
    return sonuc;
  });
  sina('(f) Dünya Turu\'nda tak yerleşir ve köprünün sağında kalır', () => {
    assert.ok(tur.t, 'yolculukTakYer null');
    assert.ok(tur.t.arka.x - tur.t.arka.rx > tur.kopruSag, `uzak ayak sol kenarı ${tur.t.arka.x - tur.t.arka.rx} köprü sağı ${tur.kopruSag}`);
  });

  // (g) kaynak sınaması
  sina('(g) kaynakta ZTK1 var, TAK_RESIM diliminde Math.random yok', () => {
    const src = fs.readFileSync(path.join(WWW, 'yolculuk.js'), 'utf8');
    assert.ok(src.includes('ZTK1'), 'ZTK1 geçmiyor');
    const i = src.indexOf('const TAK_RESIM');
    assert.ok(i >= 0, 'const TAK_RESIM bulunamadı');
    const dilim = src.slice(i, i + 4000);
    assert.ok(!dilim.includes('Math.random'), 'TAK_RESIM diliminde Math.random var');
  });

  sina('(h) sayfa hatası yok', () => { assert.deepEqual(hatalar, []); });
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
