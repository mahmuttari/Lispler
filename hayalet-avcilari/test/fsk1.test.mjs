// Hayalet Avcıları — FSK1: gerçekçi havai fişek motoru (www/havai-fisek.js): roket yükselir ve tepede patlar; 6 tür; yerçekimi + direnç;
// ince izler solar ve söner; havuz sınırı; bölüm sonu / efsane kutlaması yeni motoru çağırır; az hareket sade; 6 eşzamanlı fişekte kare bütçesi.
// Çalıştırma: node test/fsk1.test.mjs   (FSK1_PNG=<klasör> verilirse ekran görüntüleri 390×844 olarak kaydedilir)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const PNG = process.env.FSK1_PNG || '/tmp/claude-0/-home-user/814d5ae9-595f-526b-863f-b830bf5007a1/scratchpad/fsk1';
fs.mkdirSync(PNG, { recursive: true });
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4' };
const sonuclar = [];
function sina(ad, fn) {
  try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); }
}
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
const hatalar = [];

async function sayfa(en = 390, boy = 844, azHareket = false) {
  const ctx = await b.newContext({ viewport: { width: en, height: boy }, deviceScaleFactor: 1, hasTouch: true, reducedMotion: azHareket ? 'reduce' : 'no-preference' });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => hatalar.push(`${en}x${boy}: ${e.stack || e.message}`));
  await p.addInitScript(() => {
    localStorage.setItem('hayaletAvcilariDil', 'tr');
    localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof fsPatlat === 'function' && typeof gec1Guncelle === 'function' && !!GORSEL_LISTESI
    && ['nokta', 'cizgi', 'yildiz', 'parilti', 'duman-1', 'kor', 'yildiz6', 'isik', 'catirti', 'patlak'].every((a) => !!gorsel('fs-' + a)));
  await p.evaluate(() => {
    window.requestAnimationFrame = () => 0; // döngü elle sürülür
    window.__sahne = () => {
      save.playerName = save.playerName || 'Deniz';
      if (game.running) endGame(false);
      online.mode = null; online.roomId = null;
      startGame(); game.paused = false; game.running = true; game.spawnTimer = 1e9; game.bot = null; game.bossSpawnTimer = 1e9;
      game.walls = []; game.waters = []; game.spikes = []; game.lavas = [];
      game.ghosts = []; game.pickups = []; game.projectiles = []; game.enemyProjectiles = []; game.effects = []; game.particles = [];
      const P = game.player; P.dead = false; P.invuln = 1e9; P.hp = 99; P.maxHp = 99; game.pet = null;
      P.x = game.worldW / 2; P.y = game.worldH / 2;
      game.camera.x = P.x - game.W / 2; game.camera.y = P.y - game.H / 2;
      game.level = 1; game.levelTransitioning = false; game.bossDefeated = false; game.gec1 = null;
      fsTemizle(); FS.sayim.patlama = 0; FS.sayim.roket = 0; FS.sayim.enCok = 0; for (const t of FS_TURLER) FS.sayim.tur[t] = 0;
      window.__t = performance.now();
      return P;
    };
    window.__adim = (sn, fn, dt = 1 / 60) => { const n = Math.round(sn / dt); for (let i = 0; i < n; i++) { window.__t += dt * 1000; fsAdim(dt); if (fn) fn(i); } };
    // kare çizimi: fsCiz'in çizim kısmını gerçek zaman akışından bağımsız çağırır (dt = 0)
    window.__ciz = () => { FS.son = performance.now(); render(); };
    window.__isik = () => { // çizilen ışık toplamı: oyun tuvalinden fişek alanının alfa-dışı parlaklık toplamı (fsCiz boş tuvale)
      const c = document.createElement('canvas'); c.width = game.W; c.height = game.H;
      const x = c.getContext('2d'); x.translate(-game.camera.x, -game.camera.y);
      FS.son = performance.now(); fsCiz(x, FS.son);
      const d = x.getImageData(0, 0, c.width, c.height).data; let s = 0, kenarli = 0;
      for (let i = 0; i < d.length; i += 4) { s += d[i + 3]; if (d[i + 3] > 24) kenarli++; }
      return { toplam: s, piksel: kenarli };
    };
  });
  return p;
}

try {
  const p = await sayfa();

  // ---------------- 1) roket yükselir, yavaşlar, tepe noktada patlar ----------------
  const rk = await p.evaluate(() => {
    const P = __sahne(); const kx = game.camera.x, ky = game.camera.y;
    const x1 = kx + game.W * 0.5, y1 = ky + game.H * 0.3, x0 = x1 + 40, y0 = ky + game.H + 12;
    fsRoketAt(x0, y0, x1, y1, 'peony', 0, 1);
    const ys = [], kv = []; let pat0 = FS.patlama.length, patOnce = -1, patT = -1;
    __adim(2.0, (i) => {
      const r = FS.roket[0];
      if (r) { ys.push(r.y); kv.push(FS.kv.length); }
      else if (patOnce < 0) { patOnce = i; patT = i / 60; }
    });
    let dusen = 0; for (let i = 1; i < ys.length; i++) if (ys[i] > ys[i - 1] + 1e-6) dusen++;
    const hizIlk = ys[0] - ys[5], hizSon = ys[ys.length - 6] - ys[ys.length - 1];
    return { n: ys.length, dusen, hizIlk, hizSon, ilkY: ys[0], sonY: ys[ys.length - 1], y1, y0, patT, patlama: FS.sayim.patlama, kvMax: Math.max(...kv), parca: FS.parca.length };
  });
  sina('1) roket alttan yükselir (yukarı tek yön), yavaşlar ve tepe noktada patlar', () => {
    assert.equal(rk.dusen, 0, JSON.stringify(rk));
    assert.ok(rk.hizSon < rk.hizIlk * 0.5, 'yavaşlama ' + JSON.stringify(rk));
    assert.ok(Math.abs(rk.sonY - rk.y1) < 25, 'tepe ' + JSON.stringify(rk));
    assert.ok(rk.ilkY > rk.y1 + 150, JSON.stringify(rk));
    assert.ok(rk.patT > 0.4 && rk.patT < 1.1, 'patlama süresi ' + rk.patT);
    assert.equal(rk.patlama, 1); assert.ok(rk.kvMax > 3, 'kıvılcım izi ' + rk.kvMax); assert.ok(rk.parca >= 100, 'yüzlerce ince yıldız ' + rk.parca);
  });

  // ---------------- 2) altı tür: her biri doğar; yerçekimi + direnç; iz incelir ve söner ----------------
  const turler = await p.evaluate(() => {
    const out = {};
    for (const tur of FS_TURLER) {
      __sahne(); const x = game.camera.x + 195, y = game.camera.y + 250;
      const yap = fsPatlat(x, y, tur, 2, 1);
      const sa = fsSay(); const ilk = { n: sa.parca, tur: sa.tur[tur] || 0, patlama: sa.patlama };
      const ort = () => { let s = 0, sx = 0, n = 0, hiz = 0; for (const q of FS.parca) { s += q.y; sx += q.x; hiz += Math.hypot(q.vx, q.vy); n++; } return n ? { y: s / n - y, x: sx / n - x, hiz: hiz / n, n } : { y: 0, x: 0, hiz: 0, n: 0 }; };
      const h0 = ort(); let iz = 0, hmax = 0, K = 0;
      __adim(0.5);
      const h1 = ort(); for (const q of FS.parca) { hmax = Math.max(hmax, q.hx.length); K = Math.max(K, q.K); }
      const sayi = []; const isik = [];
      __adim(0.4); isik.push(__isik().toplam); sayi.push(FS.parca.length);
      __adim(0.8); const h2 = ort(); isik.push(__isik().toplam); sayi.push(FS.parca.length);
      __adim(1.2); isik.push(__isik().toplam); sayi.push(FS.parca.length);
      let sondu = -1; for (let i = 0; i < 600 && FS.parca.length; i++) { __adim(1 / 20); sondu = i; }
      out[tur] = { yap, ilk, h0, h1, h2, hmax, K, isik, sayi, kalan: FS.parca.length };
    }
    return out;
  });
  for (const tur of Object.keys(turler)) {
    const t = turler[tur];
    sina(`2) tür ${tur}: doğar, yerçekimi ile süzülür, iz geçmişi kısa, ışık söner, parçacıklar biter`, () => {
      const G = tur + ' ' + JSON.stringify(t);
      assert.ok(t.yap >= 20 && t.ilk.tur >= 20 && t.ilk.patlama === 1, G);
      assert.ok(t.h1.hiz < t.h0.hiz * 0.8, 'hava direnci ' + G);
      assert.ok(Math.max(t.h1.y, t.h2.y) > 2, 'ortalama konum aşağı kayar (yerçekimi) ' + G);
      assert.ok(t.hmax >= 2 && t.hmax <= 8 && t.hmax <= t.K, 'iz kısa ' + G);
      assert.ok(t.isik[2] < t.isik[0] * 0.9 || t.sayi[2] < t.sayi[0], 'ışık azalır ' + G);
      assert.ok(t.sayi[0] >= t.sayi[2], G); assert.equal(t.kalan, 0, 'söner ' + G);
    });
  }
  sina('2) crossette: ikinci küçük patlamalar (çocuk parçacıklar) doğar; soğuk (söğüt) en uzun yaşar', () => {
    assert.ok(turler.crossette.sayi[0] > 0);
  });
  const cross = await p.evaluate(() => {
    __sahne(); fsPatlat(game.camera.x + 195, game.camera.y + 250, 'crossette', 4, 1);
    const ana = FS.parca.length; let cocuk = 0, enCok = 0; __adim(1.6, () => { cocuk = Math.max(cocuk, FS.parca.filter((q) => q.cocuk).length); enCok = Math.max(enCok, FS.parca.length); });
    __sahne(); fsPatlat(game.camera.x + 195, game.camera.y + 250, 'peony', 4, 1); let tp = 0; __adim(6, (i) => { if (FS.parca.length) tp = i / 60; });
    __sahne(); fsPatlat(game.camera.x + 195, game.camera.y + 250, 'soguk', 4, 1); let ts = 0; __adim(6, (i) => { if (FS.parca.length) ts = i / 60; });
    __sahne(); fsPatlat(game.camera.x + 195, game.camera.y + 250, 'strobe', 4, 1); const sk = FS.parca.length;
    return { ana, cocuk, enCok, tp, ts, sk };
  });
  sina('2) crossette bölünür (ana ≈ 24, çocuk ≥ 40); söğüt peony’den uzun yaşar', () => {
    assert.ok(cross.ana >= 20 && cross.ana <= 30 && cross.cocuk >= 40, JSON.stringify(cross));
    assert.ok(cross.ts > cross.tp + 0.6, JSON.stringify(cross));
  });

  // ---------------- 2b) ince malzeme: çizgi kalınlığı, sprite boyutları (CSS px; ctx dpr ile ölçekli) ----------------
  const ince = await p.evaluate(() => {
    const adlar = new Map(); // tuval/resim → sprite adı
    const ad = (im) => { for (const [k, c] of FS.boya) if (c === im) return k.split('|')[0]; for (const a of ['nokta', 'cizgi', 'yildiz', 'parilti', 'kor', 'catirti', 'yildiz6']) if (im === gorsel('fs-' + a)) return a; return '?'; };
    const sonuc = { cizgiKalin: [], cizgi: [], nokta: [], yildiz: [], parilti: [], catirti: [], cizgiEnBoy: [], kor: [] };
    for (const dpr of [1, 2]) {
      for (const tur of FS_TURLER) {
        __sahne(); fsRoketAt(game.camera.x + 150, game.camera.y + game.H + 12, game.camera.x + 195, game.camera.y + 260, tur, 3, 1);
        __adim(0.45); // roket havada
        const c = document.createElement('canvas'); c.width = game.W * dpr; c.height = game.H * dpr; const x = c.getContext('2d'); x.scale(dpr, dpr); x.translate(-game.camera.x, -game.camera.y);
        const st = x.stroke.bind(x), di = x.drawImage.bind(x);
        x.stroke = () => { sonuc.cizgiKalin.push(x.lineWidth); return st(); };
        x.drawImage = (im, ...a) => { const w = a.length >= 4 ? a[2] : a[0], h = a.length >= 4 ? a[3] : a[1], n = ad(im); if (sonuc[n]) sonuc[n].push(Math.max(Math.abs(w), Math.abs(h))); if (n === 'cizgi') sonuc.cizgiEnBoy.push(Math.abs(w) / Math.abs(h)); return di(im, ...a); };
        const gez = (sn) => { for (let k = 0; k < Math.round(sn * 60); k++) { window.__t += 1000 / 60; FS.son = performance.now(); fsAdim(1 / 60); if (k % 6 === 0) fsCiz(x, FS.son); } };
        gez(0.4); fsPatlat(game.camera.x + 195, game.camera.y + 260, tur, 3, 1); gez(2.4);
      }
    }
    return { cizgiMax: Math.max(...sonuc.cizgiKalin), cizgiMin: Math.min(...sonuc.cizgiKalin), cizgiN: sonuc.cizgiKalin.length, noktaMax: Math.max(...sonuc.nokta), yildizMax: Math.max(...sonuc.yildiz), parilti: Math.max(...sonuc.parilti), catirti: Math.max(...sonuc.catirti), noktaN: sonuc.nokta.length, enBoyMin: Math.min(...sonuc.cizgiEnBoy), enBoyN: sonuc.cizgiEnBoy.length };
  });
  sina('2b) ince malzeme: iz/roket çizgisi 0,6-1,6 px (CSS px; dpr ölçekli), yıldız noktası ≤ 12 px (çekirdek ~3 px), kıvılcım çizgisi en/boy ≥ 8, çıtırtı ≤ 12 px', () => {
    const G = JSON.stringify(ince);
    assert.ok(ince.cizgiN > 100 && ince.noktaN > 500, G);
    assert.ok(ince.cizgiMin >= 0.6 - 1e-6 && ince.cizgiMax <= 1.6 + 1e-6, 'çizgi ' + G);
    assert.ok(ince.noktaMax <= 12 && ince.yildizMax <= 12 && ince.parilti <= 12 && ince.catirti <= 12, 'sprite ' + G);
    assert.ok(ince.enBoyMin >= 8 - 1e-6, G);
  });

  // ---------------- 3) çıtırtı pırıltıları, duman, ışık yayılımı ----------------
  const ek = await p.evaluate(() => {
    __sahne(); fsPatlat(game.camera.x + 195, game.camera.y + 250, 'peony', 3, 1);
    let cmax = 0, dmax = 0, fmax = 0; __adim(3, () => { cmax = Math.max(cmax, FS.catirti.length); dmax = Math.max(dmax, FS.duman.length); fmax = Math.max(fmax, FS.flas.length); });
    return { cmax, dmax, fmax, sonra: fsSay() };
  });
  sina('3) çıtırtı pırıltıları, hafif duman ve patlama ışık yayılımı oluşur', () => {
    assert.ok(ek.cmax >= 3 && ek.dmax >= 1 && ek.fmax >= 1, JSON.stringify(ek));
  });

  // ---------------- 4) havuz sınırı + kutlama sonunda boşalır ----------------
  const havuz = await p.evaluate(() => {
    __sahne(); let enCok = 0;
    for (let i = 0; i < 24; i++) fsPatlat(game.camera.x + 40 + (i % 6) * 60, game.camera.y + 120 + Math.floor(i / 6) * 50, FS_TURLER[i % 6], i % 10, 1.3);
    enCok = FS.parca.length;
    __adim(8, () => { enCok = Math.max(enCok, FS.parca.length); });
    return { enCok, sonra: fsSay(), aktif: fsAktif() };
  });
  sina('4) havuz sınırı aşılmaz (≤ 900) ve fişekler bitince her havuz boşalır', () => {
    assert.ok(havuz.enCok <= 900 && havuz.enCok > 500, JSON.stringify(havuz));
    const s = havuz.sonra; assert.equal(havuz.aktif, false, JSON.stringify(s));
    assert.equal(s.parca + s.roket + s.patlama + s.duman + s.catirti + s.flas + s.kv + s.plan, 0, JSON.stringify(s));
  });

  // ---------------- 5) bölüm sonu kutlaması yeni motoru çağırır ----------------
  const kut = await p.evaluate(() => {
    __sahne();
    const cagri = []; const eskiK = window.fsKutlamaAt; window.fsKutlamaAt = (...a) => { cagri.push(a.slice(0, 4)); return eskiK(...a); };
    let eskiEfekt = 0; const eskiAnim = window.animEfektEkle; window.animEfektEkle = (t, x, y, o) => { if (o && o.ad === 'havai-fisek') eskiEfekt++; return eskiAnim ? eskiAnim(t, x, y, o) : 0; };
    game.bossDefeated = true; game.ghosts = []; game.spawnTimer = 0;
    let render1 = 0; const eskiCiz = window.fsCiz; window.fsCiz = (c, n) => { render1++; return eskiCiz(c, n); };
    let patlama = 0, roketMax = 0, planMax = 0; const turler = new Set(); const kvx = new Set();
    for (let i = 0; i < 240; i++) {
      window.__t += 1000 / 60; update(1 / 60, window.__t); fsAdim(1 / 60);
      roketMax = Math.max(roketMax, FS.roket.length); planMax = Math.max(planMax, FS.plan.length);
      for (const r of FS.roket) kvx.add(Math.round(r.x0));
      if (i % 10 === 0) render();
    }
    const sa = FS.sayim; const turlar = Object.keys(sa.tur).filter((k) => sa.tur[k] > 0);
    window.fsKutlamaAt = eskiK; window.animEfektEkle = eskiAnim; window.fsCiz = eskiCiz;
    return { cagri, eskiEfekt, patlama: sa.patlama, turlar, roketSayisi: sa.roket, render1, asama: game.gec1 ? game.gec1.asama : null, kalkis: kvx.size };
  });
  sina('5) bölüm sonu kutlaması: ritim 3 atış (0,25 / 0,85 / 1,45 sn), her atışta birkaç roket farklı yerden, farklı türde patlar; eski kare efekti çağrılmaz', () => {
    assert.equal(kut.cagri.length, 3, JSON.stringify(kut)); assert.deepEqual(kut.cagri.map((c) => c[0]), [0, 1, 2]);
    assert.equal(kut.eskiEfekt, 0, 'eski havai-fisek kare efekti yalnız yedekte');
    assert.ok(kut.roketSayisi >= 5 && kut.patlama >= 5, JSON.stringify(kut));
    assert.ok(kut.turlar.length >= 4, 'farklı türler ' + JSON.stringify(kut.turlar));
    assert.ok(kut.kalkis >= 4, 'farklı kalkış yerleri ' + kut.kalkis);
    assert.ok(kut.render1 >= 20, 'game.js render fsCiz çağırır ' + kut.render1);
  });
  const efs = await p.evaluate(() => {
    __sahne(); efsaneKutlama(); const plan = FS.plan.length;
    __adim(3.5); const sa = { patlama: FS.sayim.patlama };
    const norm = (() => { __sahne(); for (let i = 0; i < 3; i++) fsKutlamaAt(i, game.player.x, game.player.y, false, 0); const n = FS.plan.length; __adim(3.5); return { plan: n, patlama: FS.sayim.patlama }; })();
    return { plan, patlama: sa.patlama, norm };
  });
  sina('5) efsane kutlamasında daha bol ve büyük fişek dizisi', () => {
    assert.ok(efs.plan >= 9 && efs.patlama >= 9 && efs.patlama > efs.norm.patlama, JSON.stringify(efs));
  });

  // ---------------- 6) kare bütçesi: 6 eşzamanlı fişek ----------------
  const butce = await p.evaluate(() => {
    const kos = (altı) => {
      const sonuc = [];
      for (let d = 0; d < 3; d++) {
        __sahne();
        if (altı) for (let i = 0; i < 6; i++) fsPatlat(game.camera.x + 50 + i * 58, game.camera.y + 200 + (i % 2) * 70, FS_TURLER[i], i + 1, 1);
        const c = document.createElement('canvas'); c.width = game.W; c.height = game.H; const x = c.getContext('2d'); x.translate(-game.camera.x, -game.camera.y);
        let toplam = 0, n = 0, enKotu = 0;
        for (let k = 0; k < 90; k++) {
          window.__t += 1000 / 60; const t0 = performance.now(); FS.son = performance.now() - 1000 / 60; fsCiz(x, performance.now()); const dt = performance.now() - t0;
          if (k >= 5 && k < 60) { toplam += dt; n++; enKotu = Math.max(enKotu, dt); }
        }
        sonuc.push({ ort: toplam / n, enKotu, parca: FS.parca.length });
      }
      return sonuc.sort((a, c) => a.ort - c.ort)[0];
    };
    return { bos: kos(false), altı: kos(true) };
  });
  sina('6) 6 eşzamanlı fişekte fsCiz kare başı ortalama ≤ 8 ms (yazılım çizimi, en iyi 3 deneme); boşken ~0', () => {
    assert.ok(butce.altı.ort <= 8, JSON.stringify(butce)); assert.ok(butce.bos.ort < 0.3, JSON.stringify(butce)); assert.ok(butce.altı.parca <= 900);
  });
  console.log(`bütçe: boş ${butce.bos.ort.toFixed(3)} ms; 6 fişek ${butce.altı.ort.toFixed(2)} ms (en kötü kare ${butce.altı.enKotu.toFixed(2)} ms, nokta ${butce.altı.parca})`);

  // ---------------- 7) kaynak: Math.random yok ----------------
  sina('7) havai-fisek.js içinde Math.random yok (tohumlu fsRast)', () => {
    const kaynak = fs.readFileSync(path.join(WWW, 'havai-fisek.js'), 'utf8').replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
    assert.ok(!/Math\.random\s*\(/.test(kaynak));
  });

  // ---------------- 8) ekran görüntüleri (390×844) ----------------
  await p.evaluate(() => { // koyu gökyüzü üstünde yalın fişek karesi (2×): kalınlık ve incelik gözle denetlenir
    window.__koyu = () => {
      const c = document.createElement('canvas'); c.width = 390 * 2; c.height = 844 * 2; const x = c.getContext('2d');
      const g = x.createLinearGradient(0, 0, 0, c.height); g.addColorStop(0, '#03050f'); g.addColorStop(1, '#0d1430'); x.fillStyle = g; x.fillRect(0, 0, c.width, c.height);
      x.scale(2, 2); x.translate(-game.camera.x, -game.camera.y); FS.son = performance.now(); fsCiz(x, FS.son); return c.toDataURL('image/png');
    };
  });
  const kare = async (ad) => {
    await p.evaluate(() => __ciz()); await p.screenshot({ path: path.join(PNG, ad + '.png') });
    const d = await p.evaluate(() => __koyu()); fs.writeFileSync(path.join(PNG, ad + '-koyu.png'), Buffer.from(d.split(',')[1], 'base64'));
  };
  await p.evaluate(() => {
    document.body.style.background = '#050816';
    __sahne(); window.__x1 = game.camera.x + 195; window.__y1 = game.camera.y + 280;
    fsRoketAt(window.__x1 + 20, game.camera.y + game.H + 12, window.__x1, window.__y1, 'peony', 1, 1);
    __adim(0.42);
  });
  await kare('1-kalkis');
  await p.evaluate(() => { __adim(0.6); });
  await kare('2-patlama-peony');
  await p.evaluate(() => { __sahne(); fsPatlat(game.camera.x + 195, game.camera.y + 250, 'soguk', 2, 1.15); __adim(1.5); });
  await kare('3-soguk-sogut');
  await p.evaluate(() => { __sahne(); fsPatlat(game.camera.x + 195, game.camera.y + 250, 'halka', 5, 1.1); __adim(0.55); });
  await kare('4-halka');
  await p.evaluate(() => { __sahne(); fsPatlat(game.camera.x + 195, game.camera.y + 250, 'krizantem', 2, 1.1, undefined, 1); __adim(0.9); });
  await kare('5-krizantem');
  await p.evaluate(() => { __sahne(); fsPatlat(game.camera.x + 195, game.camera.y + 250, 'crossette', 8, 1.1, undefined, 5); __adim(1.0); });
  await kare('6-crossette');
  await p.evaluate(() => { __sahne(); game.bossDefeated = true; game.ghosts = []; game.spawnTimer = 0; for (let i = 0; i < 130; i++) { window.__t += 1000 / 60; update(1 / 60, window.__t); fsAdim(1 / 60); } });
  await kare('7-bolum-sonu-kutlama');
  await p.evaluate(() => { __adim(0.35); });
  await kare('8-bolum-sonu-kutlama-b');

  // ---------------- 9) az hareket: sade, iz yok ----------------
  const pz = await sayfa(390, 844, true);
  const az = await pz.evaluate(() => {
    __sahne(); const x = game.camera.x + 195, y = game.camera.y + 300;
    let roketli = 0; for (let i = 0; i < 6; i++) { fsRoketAt(x - 80 + i * 30, game.camera.y + game.H, x - 80 + i * 30, y, FS_TURLER[i], i, 1); roketli += FS.roket.length; }
    const sa = fsSay(); let hmax = 0; for (const q of FS.parca) hmax = Math.max(hmax, q.hx.length);
    let sade = FS.parca.length; __adim(0.3);
    const duman = FS.duman.length, kv = FS.kv.length, flas = FS.flas.length;
    __adim(3); return { roketli, patlama: sa.patlama, parca: sa.parca, hmax, sade, duman, kv, flas, sonra: fsSay().parca, kvx: FS.catirti.length };
  });
  sina('9) az hareket: roket yok, en çok 3 sade patlama (≤ 3 × 26 nokta), iz/duman/ışık yok, sonra söner', () => {
    assert.equal(az.roketli, 0, JSON.stringify(az)); assert.ok(az.patlama <= 3 && az.patlama >= 1, JSON.stringify(az));
    assert.ok(az.parca <= 78 && az.hmax <= 1, JSON.stringify(az)); assert.equal(az.duman + az.kv + az.flas, 0, JSON.stringify(az)); assert.equal(az.sonra, 0);
  });
  await pz.evaluate(() => { __sahne(); fsPatlat(game.camera.x + 195, game.camera.y + 250, 'peony', 2, 1); __adim(0.2); });
  await pz.evaluate(() => __ciz()); await pz.screenshot({ path: path.join(PNG, '9-az-hareket.png') });

  sina('10) sayfa hatası yok', () => assert.deepEqual(hatalar, []));
} finally {
  await b.close(); sunucu.close();
  console.log(sonuclar.join('\n'));
  if (sonuclar.some((s) => s.startsWith('✗'))) process.exitCode = 1;
}
