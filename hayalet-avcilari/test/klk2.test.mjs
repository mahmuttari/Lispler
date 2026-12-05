// Hayalet Avcıları: KLK2 — kalkanlı hayaletin kalkanı vuruldukça çatlar, hasarlı resme geçer, en sonunda parçalara ayrılıp saçılır;
// her engelleme kademesinin kendi sesi (3 sürüm) vardır (kullanıcı, 5 Aralık 2026).
// Çalıştırma: node test/klk2.test.mjs [--ekran <klasör>]   (Playwright + Chromium; ağ, Firebase ve emülatör gerekmez)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const WWW = path.join(KOK, 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const arg = process.argv.slice(2);
const ei = arg.indexOf('--ekran');
const EKRAN = ei >= 0 ? arg[ei + 1] : null;
if (EKRAN) fs.mkdirSync(EKRAN, { recursive: true });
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
async function sayfaAc(ek = {}) {
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, ...ek });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(() => {
    localStorage.setItem('hayaletAvcilariDil', 'tr');
    localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof elitKur === 'function' && !!gorsel('elit-kalkanli') && !!gorsel('elit-kalkan-h0') && !!gorsel('kalkan-parca-8'), null, { timeout: 20000 });
  await p.evaluate(() => {
    window.__kur = () => {
      if (game.running) endGame(false);
      online.mode = null;
      startGame();
      game.paused = true; game.ghosts = []; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9;
      game.player.invuln = 1e9; game.player.dead = false; game.player.dusus = null;
      game.level = 3; buildWalls(); buildWaters(); buildHazards();
      game.ghosts = []; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9; game.bot = null; game.bot2 = null; game.projectiles = [];
      game.player.range = 0;
      const px = game.player.x, py = game.player.y;
      const g = elitKur(Object.assign({ x: px + 110, y: py, r: 22, size: 40, speed: 0, hp: 50, maxHp: 50, nextSound: 1e12, bolge: 1 }), 'kalkanli', 3, 1);
      game.ghosts.push(g);
      g.frozenUntil = performance.now() + 1e9; g.elk.aci = Math.PI; g.elaci = Math.PI; elitKalkanParcaTemizle();
      return g;
    };
    // Çizimi kaydeden bağlam: hangi resim (adı), hangi bileşim kipi
    window.__tuval = () => {
      const c = document.createElement('canvas'); c.width = 4000; c.height = 3000; const ctx = c.getContext('2d');
      ctx.__resimler = []; ctx.__parlak = 0;
      const di = ctx.drawImage.bind(ctx), st = ctx.stroke.bind(ctx);
      ctx.drawImage = function (im) { ctx.__resimler.push(((im && im.src) || '').split('/').pop()); return di(...arguments); };
      ctx.stroke = function () { if (ctx.globalCompositeOperation === 'lighter') ctx.__parlak++; return st(...arguments); };
      return ctx;
    };
    window.__sesSay = () => {
      window.__ses = []; for (const ad of ['kalkanVurus1', 'kalkanVurus2', 'kalkanVurus3', 'kalkanVurus4', 'kalkanKirilma', 'hit', 'zirhDus']) {
        if (!window.__asilSes) window.__asilSes = {};
        if (!window.__asilSes[ad]) window.__asilSes[ad] = audio[ad];
        audio[ad] = function () { window.__ses.push(ad); return window.__asilSes[ad] && window.__asilSes[ad].apply(this, arguments); };
      }
    };
  });
  return p;
}

try {
  const p = await sayfaAc();
  await sina('(a) kademe resmi ey (kalkanVur) ile değişir: 0→h0, 1-2→h1, 3→h2, 4→h3, 5→kırık (çizilmez)', async () => {
    await p.evaluate(() => __kur());
    const r = await p.evaluate(() => {
      const g = game.ghosts[0], ctx = __tuval(), o = [];
      for (let kv = 0; kv <= 5; kv++) {
        g.kalkanVur = kv; g._kKad = undefined; g._kKadOnce = undefined; g._kalkanSars = 0;
        ctx.__resimler.length = 0; elitUstCiz(ctx);
        o.push(ctx.__resimler.filter((a) => /^elit-kalkan/.test(a)).join(','));
      }
      return o;
    });
    assert.deepEqual(r, ['elit-kalkan-h0.webp', 'elit-kalkan-h1.webp', 'elit-kalkan-h1.webp', 'elit-kalkan-h2.webp', 'elit-kalkan-h3.webp', ''], JSON.stringify(r));
  });
  await sina('(b) kademe değişince 140 ms çapraz geçiş (eski + yeni resim), sonra yalnız yeni; kodla çatlak parıltısı kademeyle artar', async () => {
    const r = await p.evaluate(() => {
      const g = game.ghosts[0], ctx = __tuval(); const o = {};
      g.kalkanVur = 0; g._kKad = undefined; g._kKadOnce = undefined; elitUstCiz(ctx);
      g.kalkanVur = 3; g._kalkanSars = 0; ctx.__resimler.length = 0; elitUstCiz(ctx); o.gecis = ctx.__resimler.filter((a) => /^elit-kalkan-h/.test(a));
      g._kKadT = performance.now() - 500; ctx.__resimler.length = 0; elitUstCiz(ctx); o.sonra = ctx.__resimler.filter((a) => /^elit-kalkan-h/.test(a));
      const parlak = (kv) => { g.kalkanVur = kv; ctx.__parlak = 0; elitUstCiz(ctx); return ctx.__parlak; };
      o.p0 = parlak(0); o.p1 = parlak(1); o.p4 = parlak(4); return o;
    });
    assert.deepEqual(r.gecis, ['elit-kalkan-h0.webp', 'elit-kalkan-h2.webp'], JSON.stringify(r.gecis));
    assert.deepEqual(r.sonra, ['elit-kalkan-h2.webp']);
    assert.equal(r.p0, 0); assert.ok(r.p1 >= 1 && r.p4 > r.p1, JSON.stringify(r));
  });
  await sina('(c) 5. engellemede 8 resimli parça oluşur, saçılır (hareket, dönme, alçalma, solma), ~1,4 sn sonra hepsi silinir', async () => {
    await p.evaluate(() => __kur());
    const r = await p.evaluate(() => {
      const g = game.ghosts[0], ctx = __tuval(), o = {}; game.paused = false;
      for (let i = 0; i < 4; i++) elitKalkanVurus(g);
      o.once = elitKalkanParcaSay(); const n0 = game.particles.length;
      elitKalkanVurus(g); o.sonra = elitKalkanParcaSay(); o.kirinti = game.particles.length - n0;
      const t0 = performance.now(), ilk = _elitKalkanParca.map((q) => ({ x: q.x, y: q.y, r: q.r }));
      let t = t0;
      for (let i = 0; i < 12; i++) { t += 50; elitKalkanParcaCiz(ctx, t); }
      o.hareket = Math.min(..._elitKalkanParca.map((q, i) => Math.hypot(q.x - ilk[i].x, q.y - ilk[i].y)));
      o.donme = _elitKalkanParca.filter((q, i) => Math.abs(q.r - ilk[i].r) > 0.5).length;
      o.cizilen = ctx.__resimler.filter((a) => /^kalkan-parca-/.test(a)).length;
      o.resimler = new Set(_elitKalkanParca.map((q) => q.im.src.split('/').pop())).size;
      for (let i = 0; i < 12; i++) { t += 50; elitKalkanParcaCiz(ctx, t); } o.ort = elitKalkanParcaSay();
      for (let i = 0; i < 40; i++) { t += 50; elitKalkanParcaCiz(ctx, t); } o.son = elitKalkanParcaSay();
      return o;
    });
    assert.equal(r.once, 0, 'kırılmadan parça olmamalı'); assert.equal(r.sonra, 8); assert.ok(r.kirinti >= 6, 'küçük kırıntılar: ' + r.kirinti);
    assert.ok(r.hareket > 25, 'parçalar saçılmadı ' + r.hareket); assert.ok(r.donme >= 6, 'dönme ' + r.donme);
    assert.equal(r.resimler, 8, 'sekiz ayrı parça resmi'); assert.ok(r.cizilen >= 8 * 10, 'çizim ' + r.cizilen);
    assert.ok(r.ort > 0 && r.ort <= 8, 'ortada parçalar sürüyor ' + r.ort); assert.equal(r.son, 0, 'parçalar temizlenmedi');
  });
  await sina('(d) havuz sınırlı: üst üste kırılan kalkanlarda en çok 24 parça; duraklatılınca parçalar donar', async () => {
    await p.evaluate(() => __kur());
    const r = await p.evaluate(() => {
      const g = game.ghosts[0], ctx = __tuval(), o = {};
      for (let k = 0; k < 6; k++) { g.kalkanVur = 0; for (let i = 0; i < 5; i++) elitKalkanVurus(g); }
      o.say = elitKalkanParcaSay();
      game.paused = true; const x0 = _elitKalkanParca[0].x, y0 = _elitKalkanParca[0].y;
      elitKalkanParcaCiz(ctx, performance.now() + 500); o.donuk = _elitKalkanParca[0].x === x0 && _elitKalkanParca[0].y === y0;
      elitKalkanParcaTemizle(); o.bos = elitKalkanParcaSay(); return o;
    });
    assert.ok(r.say <= 24 && r.say >= 16, 'havuz ' + r.say); assert.ok(r.donuk, 'duraklatılınca ilerledi'); assert.equal(r.bos, 0);
  });
  await sina('(e) sesler doğru kademede: 1-4. engelleme kalkanVurus1..4, 5. kalkanKirilma; her engellemede tek ses; genel hit/zirhDus çalmaz', async () => {
    await p.evaluate(() => { __kur(); __sesSay(); game.paused = false; });
    await p.evaluate(async () => {
      const g = game.ghosts[0];
      for (let i = 0; i < 6; i++) {
        game.projectiles.push({ x: g.x - 70, y: g.y, vx: 480, vy: 0, life: 1, dmg: 1, oyuncuMermisi: true, charKey: 'kinkin' });
        await new Promise((r) => setTimeout(r, 260));
      }
    });
    const ses = await p.evaluate(() => window.__ses.filter((a) => a !== 'hit'));
    assert.deepEqual(ses.slice(0, 5), ['kalkanVurus1', 'kalkanVurus2', 'kalkanVurus3', 'kalkanVurus4', 'kalkanKirilma'], JSON.stringify(ses));
    assert.ok(!ses.includes('zirhDus'), 'eski zirhDus çalmamalı');
    const hit = await p.evaluate(() => window.__ses.slice(0, 5).filter((a) => a === 'hit').length); assert.equal(hit, 0, 'engellenen atışta genel hit sesi çaldı');
  });
  await sina('(f) çevrimiçi istemci: kurucudan gelen ey artışı kademe sesi + kıvılcım verir; ey=5 kırılma sesi + parça', async () => {
    const r = await p.evaluate(() => {
      __kur(); __sesSay(); const k = { x: 0, y: 0 }, o = { el: 1, ef: 0, ex: 0 };
      elitIstemciUygula(k, { ...o, ey: 2 }); elitIstemciUygula(k, { ...o, ey: 4 }); const parcaOnce = elitKalkanParcaSay();
      elitIstemciUygula(k, { ...o, ey: 5 });
      return { ses: window.__ses.slice(), parcaOnce, parca: elitKalkanParcaSay() };
    });
    assert.deepEqual(r.ses, ['kalkanVurus2', 'kalkanVurus4', 'kalkanKirilma'], JSON.stringify(r)); assert.equal(r.parcaOnce, 0); assert.equal(r.parca, 8);
  });
  await sina('(g) resimsiz yedek: hasar/parça resmi yoksa bugünkü 16 parçacık + eski kalkan resmi/daire çalışır, parça havuzu boş', async () => {
    const r = await p.evaluate(() => {
      __kur(); const asil = window.gorsel; window.gorsel = (k) => (/^(elit-kalkan-h|kalkan-parca-)/.test(k) ? null : asil(k));
      try {
        const g = game.ghosts[0], ctx = __tuval(), o = {};
        g.kalkanVur = 2; g._kKad = undefined; ctx.__resimler.length = 0; elitUstCiz(ctx); o.yedekResim = ctx.__resimler.filter((a) => /^elit-kalkan/.test(a));
        g.kalkanVur = 4; const n0 = game.particles.length; elitKalkanVurus(g); o.parcacik = game.particles.length - n0; o.havuz = elitKalkanParcaSay();
        return o;
      } finally { window.gorsel = asil; }
    });
    assert.deepEqual(r.yedekResim, ['elit-kalkan.webp'], JSON.stringify(r)); assert.ok(r.parcacik >= 16, 'yedek parçacık ' + r.parcacik); assert.equal(r.havuz, 0);
  });
  await p.close();

  // azaltılmış hareket
  const pa = await sayfaAc({ reducedMotion: 'reduce' });
  await sina('(h) azaltılmış harekette saçılma sade: parçalar yerinde belirir (hız, dönme, yerçekimi yok), kısa sürede solar; daha az kıvılcım', async () => {
    const r = await pa.evaluate(() => {
      __kur(); const g = game.ghosts[0], ctx = __tuval(), o = {}; game.paused = false;
      const n0 = game.particles.length; elitKalkanVurus(g); o.kivilcim = game.particles.length - n0;
      for (let i = 0; i < 3; i++) elitKalkanVurus(g);
      const n1 = game.particles.length; elitKalkanVurus(g); o.kirinti = game.particles.length - n1;
      o.say = elitKalkanParcaSay(); o.hareketsiz = _elitKalkanParca.every((q) => q.vx === 0 && q.vy === 0 && q.vr === 0 && q.g === 0);
      const ilk = _elitKalkanParca.map((q) => [q.x, q.y]); let t = performance.now();
      for (let i = 0; i < 6; i++) { t += 50; elitKalkanParcaCiz(ctx, t); }
      o.yerinde = _elitKalkanParca.every((q, i) => q.x === ilk[i][0] && q.y === ilk[i][1]);
      for (let i = 0; i < 20; i++) { t += 50; elitKalkanParcaCiz(ctx, t); } o.son = elitKalkanParcaSay();
      return o;
    });
    assert.equal(r.say, 8); assert.ok(r.hareketsiz && r.yerinde, JSON.stringify(r)); assert.equal(r.son, 0); assert.ok(r.kivilcim <= 3 && r.kirinti <= 3, JSON.stringify(r));
  });
  await pa.close();

  // ses dosyaları: 5 kademe × 10 sürüm (SES6; KLK2'de 3'tü) dosyada, kayıtta ve ses katmanında
  const ss = fs.readFileSync(path.join(WWW, 'ses-sentez.js'), 'utf8');
  const kayit = JSON.parse(fs.readFileSync(path.join(KOK, 'araclar', 'sfx-oyun-kayit.json'), 'utf8'));
  await sina('(i) 50 ses: 5 kademe × 10 sürüm dosyada (1..30 KB), kayıtta istemle, SES_DOSYALARI/SES_HACIM/sentez yedeğinde', async () => {
    for (const ad of ['kalkanVurus1', 'kalkanVurus2', 'kalkanVurus3', 'kalkanVurus4', 'kalkanKirilma']) {
      assert.ok(new RegExp(`${ad}: 10[,\\s]`).test(ss.slice(ss.indexOf('const SES_DOSYALARI'))), `${ad}: SES_DOSYALARI 10 sürüm`);
      assert.ok(new RegExp(`${ad}: 0\\.\\d+`).test(ss.slice(ss.indexOf('const SES_HACIM'))), `${ad}: SES_HACIM`);
      assert.ok(ss.includes(ad === 'kalkanKirilma' ? 'tanim("kalkanKirilma"' : 'tanim("kalkanVurus" + kd'), `${ad}: sentez yedeği`);
      const e = kayit.sesler[ad]; assert.ok(e && e.surum_sayisi === 10, `${ad}: kayıt`);
      const istemler = new Set();
      for (let n = 1; n <= 10; n++) {
        const f = path.join(WWW, 'sfx', 'oyun', `${ad}-${n}.m4a`); assert.ok(fs.existsSync(f), `dosya yok ${ad}-${n}`);
        const bt = fs.statSync(f).size; assert.ok(bt > 1000 && bt <= 30 * 1024, `${ad}-${n}: ${bt} bayt`);
        assert.ok(e.surumler[n - 1].istem); istemler.add(e.surumler[n - 1].istem);
      }
      assert.equal(istemler.size, 10, `${ad}: istemler farklı olmalı`);
    }
  });
  await sina('(j) sayfa hatası yok', async () => { assert.deepEqual(hatalar, []); });

  // ekran görüntüleri (isteğe bağlı): 5 kademe yan yana + saçılma kareleri; ayrıca oyunun kendi tuvalinde kırılma anı
  if (EKRAN) {
    const pe = await sayfaAc();
    await pe.evaluate(() => {
      __kur(); game.paused = false;
      const d = document.createElement('canvas'); d.id = 'klk2-onizle'; d.width = 760; d.height = 330; d.style.cssText = 'position:fixed;left:0;top:0;z-index:9999;background:#35524a;width:760px;height:330px';
      document.body.appendChild(d); window.__d = d;
    });
    await pe.setViewportSize({ width: 800, height: 400 });
    await pe.evaluate(async () => {
      const ctx = window.__d.getContext('2d'), g0 = game.ghosts[0];
      ctx.fillStyle = '#35524a'; ctx.fillRect(0, 0, 760, 330);
      // üst satır: 5 kademe (0-4) + kırık; kalkan dik açıyla (elaci = π: sola bakar) çizilir, hayalet gövdesi referans olsun diye gorsel
      const eski = game.ghosts; const kopyalar = [];
      for (let kv = 0; kv <= 4; kv++) {
        const g = Object.assign({}, g0, { x: 60 + kv * 140 + 36, y: 60, elaci: Math.PI, kalkanVur: kv, _kKad: undefined, _kKadOnce: undefined, _kalkanSars: kv === 2 ? performance.now() - 60 : 0 });
        gorselKutuya(ctx, 'elit-kalkanli', g.x - 40, g.y - 46, 80, 80); kopyalar.push(g);
      }
      game.ghosts = kopyalar;
      ctx.save(); elitUstCiz(ctx); ctx.restore();
      game.ghosts = eski;
      // alt satır: kırılma sonrası 0, 120, 300, 600, 900 ms
      elitKalkanParcaTemizle();
      const g = Object.assign({}, g0, { x: 400, y: 200, elaci: Math.PI, kalkanVur: 4 }); game.ghosts = [g];
      const bx = g.x - 36, by = g.y - 2; elitKalkanParcalariAc(g, bx, by, Math.PI);
      const hepsi = _elitKalkanParca.map((q) => Object.assign({}, q)); elitKalkanParcaTemizle();
      const kareler = [0, 0.12, 0.3, 0.6, 0.9];
      kareler.forEach((sn, k) => {
        _elitKalkanParca.length = 0; hepsi.forEach((q) => _elitKalkanParca.push(Object.assign({}, q)));
        const tmp = document.createElement('canvas').getContext('2d'); let tt = performance.now(); elitKalkanParcaCiz(tmp, tt);
        for (let a = 0; a < Math.round(sn / 0.02); a++) { tt += 20; elitKalkanParcaCiz(tmp, tt); }
        const dx = 90 + k * 140 - bx, dy = 245 - by;
        ctx.save(); ctx.translate(dx, dy); elitKalkanParcaCiz(ctx, tt); ctx.restore();
      });
      elitKalkanParcaTemizle(); game.ghosts = eski;
    });
    await pe.screenshot({ path: path.join(EKRAN, 'klk2-kademeler.png'), clip: { x: 0, y: 0, width: 760, height: 330 } });
    await pe.close();
  }
} finally {
  await b.close(); sunucu.close();
  for (const s of sonuclar) console.log(s);
  const k = sonuclar.filter((s) => s.startsWith('✗')).length;
  console.log(k ? `KALDI: ${k}` : `TAMAM: ${sonuclar.length} sınama`);
  if (k) process.exitCode = 1;
}
