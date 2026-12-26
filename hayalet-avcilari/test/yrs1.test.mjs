// Hayalet Avcıları YRS1: yarasalar kanat çırpar (gökteki sürü, yuva yarasası, menü yarasası).
// Çalıştırma: node test/yrs1.test.mjs   (Playwright + Chromium; ağ gerekmez)
// Şerit kaydı için: YRS_SERIT=<klasör> node test/yrs1.test.mjs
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
const SERIT = process.env.YRS_SERIT || '';

const sonuclar = [];
function sina(ad, fn) {
  try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); }
}
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
const hatalar = [];

async function sayfa(az) {
  const p = await b.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 1 });
  if (az) await p.emulateMedia({ reducedMotion: 'reduce' });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(() => {
    localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof yarasaKanatCiz === 'function' && typeof gorsel === 'function');
  await p.waitForFunction(() => !!gorsel('an-yarasa-2'), null, { timeout: 15000 });
  await p.evaluate(() => {
    // YRS2: belirlenimci başlangıç (rastgele süzülme evresine denk gelip kanat az oynamasın): süzülmesiz evre, kanat 0
    window.__duzle = (bt, uc) => {
      if (uc === 'max') { bt.kanatHiz = HAVA.yarasaKanat[1] * 1.06; bt.hiz = HAVA.yarasaHiz[1] * 1.18; }
      if (uc === 'min') { bt.kanatHiz = HAVA.yarasaKanat[0] * 0.94; bt.hiz = HAVA.yarasaHiz[0] * 0.82; }
      bt.faz = (-Math.PI / 2 - bt.kanatHiz) / 0.45; bt.kanat = 0; return bt;
    };
    // n kare üretir: her karede bir yarasa çizilir. tur: 'gok' | 'yuva'. Dönüş: parmak izleri + şerit PNG (2x büyütülmüş)
    window.__sirala = (tur, n, dt) => {
      const HW = 120, HH = 80;
      const sc = document.createElement('canvas'); sc.width = HW * n; sc.height = HH;
      const sx = sc.getContext('2d'); sx.fillStyle = '#1b1530'; sx.fillRect(0, 0, sc.width, sc.height);
      const k = document.createElement('canvas'); k.width = HW; k.height = HH; const kx = k.getContext('2d');
      let bat, c;
      startGame(); game.paused = true; game.ghosts = []; game.spawnTimer = 1e9;
      if (tur === 'gok') {
        while (game.level < 2) nextLevel();
        game.paused = true; game.ghosts = []; havaKur();
        game.camera.x = Math.max(0, game.player.x - game.W / 2); game.camera.y = Math.max(0, game.player.y - game.H / 2);
        game.hava.suruSayac = 1e9; yarasaSurusu(); bat = __duzle(game.hava.yarasalar[0]);
      } else {
        const yv = game.yuvalar[0]; const st = yuvaCanliDurum(yv, 0);
        c = st.critterlar.find((q) => q.tur === 'yarasa'); c.alfa = 1; c.ox = 0; c.oy = 0; c.olcek = 3; c.durum = 'bekle';
      }
      const izler = [];
      for (let i = 0; i < n; i++) {
        kx.setTransform(1, 0, 0, 1, 0, 0); kx.clearRect(0, 0, HW, HH);
        kx.translate(HW / 2, HH / 2);
        if (tur === 'gok') {
          havaGuncelle(dt);
          yarasaCiz(kx, { x: 0, y: 0, yon: 1, boy: 1.6, kanat: bat.kanat, kanatGen: bat.kanatGen });
        } else {
          YC.zaman += dt; const x0 = c.x, y0 = c.y; c.x = 0; c.y = 0;
          yuvaCanliYarasaCiz(kx, c); c.x = x0; c.y = y0;
        }
        const d = kx.getImageData(0, 0, HW, HH).data; let h = 0, ty = 0, tn = 0;
        for (let q = 0; q < d.length; q += 4) {
          if (d[q + 3] > 40) { h = (h * 31 + d[q] + d[q + 1] * 3 + d[q + 3]) | 0; ty += ((q / 4) / HW) | 0; tn++; }
        }
        izler.push({ h, agirlikY: tn ? ty / tn : 0, alan: tn });
        sx.drawImage(k, 0, 0, HW, HH, i * HW, 0, HW, HH);
      }
      const buyuk = document.createElement('canvas'); buyuk.width = HW * n * 2; buyuk.height = HH * 2;
      const bx = buyuk.getContext('2d'); bx.imageSmoothingEnabled = false;
      bx.drawImage(sc, 0, 0, HW * n, HH, 0, 0, HW * n * 2, HH * 2);
      return { izler, png: buyuk.toDataURL('image/png') };
    };
    window.__hz = (uc) => { // 1 sn'de kaç tam çırpış döngüsü (uc: 'max' en hızlı, 'min' en yavaş yarasa)
      startGame(); game.paused = true; game.ghosts = []; while (game.level < 2) nextLevel(); game.paused = true; havaKur();
      game.hava.suruSayac = 1e9; yarasaSurusu(); const bt = __duzle(game.hava.yarasalar[0], uc), k0 = bt.kanat;
      for (let i = 0; i < 60; i++) havaGuncelle(1 / 60);
      return (bt.kanat - k0) / 6.2832;
    };
  });
  return p;
}
const benzersiz = (r) => new Set(r.izler.map((i) => i.h)).size;

try {
  const p = await sayfa(false);
  const gok = await p.evaluate(() => __sirala('gok', 8, 1 / 60));
  const yuva = await p.evaluate(() => __sirala('yuva', 8, 1 / 60));
  if (SERIT) {
    fs.writeFileSync(path.join(SERIT, 'yrs1-gok.png'), Buffer.from(gok.png.split(',')[1], 'base64'));
    fs.writeFileSync(path.join(SERIT, 'yrs1-yuva.png'), Buffer.from(yuva.png.split(',')[1], 'base64'));
  }
  sina('(a) gökteki yarasa: 8 ardışık karede kanat duruşu değişiyor (>=4 farklı görüntü)', () => assert.ok(benzersiz(gok) >= 4, JSON.stringify(gok.izler)));
  sina('(b) yuva yarasası: 8 ardışık karede kanat duruşu değişiyor (>=4 farklı görüntü)', () => assert.ok(benzersiz(yuva) >= 4, JSON.stringify(yuva.izler)));
  const oynak = (r) => { const a = r.izler.map((i) => i.alan); return (Math.max(...a) - Math.min(...a)) / Math.max(...a); };
  sina('(c) gökte kanat açıklığı belirgin değişiyor (kaplanan alan >=%8 oynar)', () => assert.ok(oynak(gok) >= 0.08, JSON.stringify(gok.izler)));
  const hz = await p.evaluate(() => __hz('min')), hzMax = await p.evaluate(() => __hz('max'));
  sina('(d) gökte çırpış sıklığı uçuşta 4-17 Hz (en yavaş ve en hızlı yarasa; YRS2)', () => assert.ok(hz >= 4 && hzMax <= 17 && hz <= hzMax, `min=${hz} max=${hzMax}`));
  await p.close();

  const q = await sayfa(true);
  const gokAz = await q.evaluate(() => __sirala('gok', 8, 1 / 60));
  const yuvaAz = await q.evaluate(() => __sirala('yuva', 8, 1 / 60));
  const hzAz = await q.evaluate(() => __hz('max'));
  sina('(e) az hareket: gökte çırpış sıklığı <=2 Hz ve normalden çok yavaş', () => assert.ok(hzAz > 0 && hzAz <= 2 && hzAz < hz / 4, `az=${hzAz} normal=${hz}`));
  sina('(f) az hareket: 8 karede (0,13 sn) kanat açıklığı titremez (alan oynaması normalin yarısından az)', () => {
    assert.ok(oynak(gokAz) < oynak(gok) / 2, `${oynak(gokAz)} / ${oynak(gok)}`); assert.ok(oynak(yuvaAz) < oynak(yuva) / 2, `${oynak(yuvaAz)} / ${oynak(yuva)}`);
  });
  await q.close();

  const m = await sayfa(false);
  const menu = await m.evaluate(async () => {
    showScreen('screen-menu'); await new Promise((r) => setTimeout(r, 300));
    const e = document.getElementById('dekor-yarasa');
    const sol = e && e.querySelector('.yar-sol');
    if (!sol) return { yok: true, html: e ? e.innerHTML.slice(0, 80) : 'öğe yok' };
    const ornek = new Set();
    for (let i = 0; i < 12; i++) { ornek.add(getComputedStyle(sol).transform); await new Promise((r) => setTimeout(r, 23)); }
    return { sure: getComputedStyle(sol).animationDuration, farkli: ornek.size, ornek: [...ornek].slice(0, 3), parca: e.querySelectorAll('img').length };
  });
  sina('(g) menü yarasası üç parçalı, kanat dönüşü zamanla değişiyor, 0.32 sn döngü (MEN7)', () => {
    assert.ok(!menu.yok, JSON.stringify(menu)); assert.equal(menu.parca, 3); assert.ok(menu.farkli >= 3, JSON.stringify(menu)); assert.equal(menu.sure, '0.32s');
  });
  await m.close();
  const ma = await sayfa(true);
  const menuAz = await ma.evaluate(async () => { showScreen('screen-menu'); await new Promise((r) => setTimeout(r, 300)); const s = document.querySelector('#dekor-yarasa .yar-sol'); return s ? getComputedStyle(s).animationDuration : null; });
  sina('(h) menü yarasası az harekette yavaş çırpar (1.6 sn)', () => assert.equal(menuAz, '1.6s'));
  await ma.close();
  sina('(i) sayfa hatası yok', () => assert.deepEqual(hatalar, []));
} finally {
  await b.close(); sunucu.close();
}
for (const s of sonuclar) console.log(s);
const basarisiz = sonuclar.filter((s) => s.startsWith('✗')).length;
if (hatalar.length) console.log('Sayfa hataları:', hatalar.join(' | '));
if (basarisiz || hatalar.length) { console.log(`${basarisiz} başarısız, ${hatalar.length} sayfa hatası`); process.exit(1); }
console.log(`Tümü geçti (${sonuclar.length})`);
