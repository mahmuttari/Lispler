// Hayalet Avcıları ARC9 (4 Aralık 2026, "Bu araç köprünün çok kıyına çıkabiliyor düzeltelim, helikopteri timsah ısıramasın"):
// (1) yerdeki araç yatay geçit köprüsünde merkez çizgisinin en az ARAC_KOPRU_KUZEY px güneyinde kalır (köprü resmi ayak
//     çizgisine göre aşağıda çizilir; kuzey yarıdaki araç suyun üstünde görünüyordu); köprü ağzı hunisi aracı
//     ARAC_KOPRU_ORTA'ya yöneltir: kıyıdan düz (orta çizgide ya da kuzeyden) sürülen araç takılmadan karşıya geçer.
// (2) oyuncu uçan araçtayken timsah ısırmaz, kıyıda pusu kurmaz, gezintiye çıkmaz; yerdeki araçta kural değişmez.
// Çalıştırma: node test/arc9.test.mjs   (Playwright + Chromium gerekir)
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
    localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof aracYuruyebilir === 'function' &&
    typeof timsahGuncelle === 'function' && typeof koprudeki === 'function');

  // (1) Köprü kenarı
  const k1 = await p.evaluate(() => {
    if (game.running) endGame(false);
    online.mode = null;
    startGame(); game.paused = true; game.ghosts = []; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9;
    game.level = 1; buildWalls(); buildWaters(); buildHazards();
    const k = game.kopruler.find((q) => q.su && q.su.gecit && q.yatay);
    game.kopruAcik = new Array(game._yolculukDuzen.zones.length).fill(true); game._kopruAnim = {};
    const r = { var: !!k, kuzey: ARAC_KOPRU_KUZEY, orta: ARAC_KOPRU_ORTA };
    if (!k) return r;
    const orta = (k.a + k.b) / 2, T = ARAC_TURLERI;
    const yer = (kod, dy) => aracYuruyebilir(orta, k.c + dy, T[kod].r, T[kod]);
    r.motorKuzey20 = yer('motor', -20); r.motorMerkez = yer('motor', 0); r.motor5 = yer('motor', 5); r.motor6 = yer('motor', 6);
    r.motorGuney20 = yer('motor', 20); r.tankMerkez = yer('tank', 0); r.tankOrta = yer('tank', ARAC_KOPRU_ORTA);
    r.hepsiOrta = ARAC_HAZIR.filter((kod) => !T[kod].ucar && !yer(kod, ARAC_KOPRU_ORTA));
    r.heliKuzey20 = yer('heli', -20);
    // Yaya oyuncu kuralı değişmez: kuzey yarıda da yürür
    r.yayaKuzey20 = aracOyuncuYuruyebilir(orta, k.c - 20, 22);
    // Ortadan kuzeye adım adım sürülen motorun vardığı en kuzey nokta
    let y = k.c + 20; while (yer('motor', y - 1 - k.c)) y -= 1;
    r.motorEnKuzey = y - k.c;
    // Köprü boyunca (merkez çizgisinde ve güney yarıda) geçiş açık
    const satir = (kod, dy) => { for (let x = k.a + 2; x <= k.b - 2; x += 4) if (!aracYuruyebilir(x, k.c + dy, T[kod].r, T[kod])) return x; return null; };
    r.motorGecis = satir('motor', ARAC_KOPRU_ORTA); r.tankGecis = satir('tank', ARAC_KOPRU_ORTA);
    return r;
  });
  sina('(1a) seviye 1 yolculuğunda yatay geçit köprüsü var; ARAC_KOPRU_KUZEY = 6, ARAC_KOPRU_ORTA = 12', () => {
  assert.equal(k1.var, true); assert.equal(k1.kuzey, 6); assert.equal(k1.orta, 12);
});
  sina('(1b) motor merkez çizgisine ve kuzey kenara çıkamaz; merkezin 6 px güneyinden itibaren çıkar', () => {
    assert.equal(k1.motorKuzey20, false); assert.equal(k1.motorMerkez, false); assert.equal(k1.motor5, false);
    assert.equal(k1.motor6, true); assert.equal(k1.motorGuney20, true);
  });
  sina('(1c) adım adım kuzeye sürülen motor merkezin 6 px güneyinde durur', () => { assert.equal(k1.motorEnKuzey, 6); });
  sina('(1d) tank da merkeze çıkamaz; bütün yer araçları huni hedefinde (ORTA) durabilir', () => {
    assert.equal(k1.tankMerkez, false); assert.equal(k1.tankOrta, true); assert.deepEqual(k1.hepsiOrta, []);
  });
  sina('(1e) uçan araç (helikopter) ve yaya oyuncu için kural değişmez', () => { assert.equal(k1.heliKuzey20, true); assert.equal(k1.yayaKuzey20, true); });
  sina('(1f) motor ve tank köprü boyunca huni hedefinde geçebilir', () => { assert.equal(k1.motorGecis, null); assert.equal(k1.tankGecis, null); });

  // (1g) Sürüş: kıyıdan doğuya düz sürülen yer aracı (orta çizgide ve kuzeyden) köprüden karşıya geçer; köprüde hep sınırın güneyinde
  const k1g = await p.evaluate(() => {
    const k = game.kopruler.find((q) => q.su && q.su.gecit && q.yatay);
    const sonuc = {};
    for (const kod of ARAC_HAZIR.filter((q) => !ARAC_TURLERI[q].ucar && ARAC_TURLERI[q].engel.su)) {
      for (const dy of [0, -24, 18]) {
        aracKur(true, kod);
        const T = aracTank;
        let x0 = k.a - 150;
        // kıyıda araç sığan bir başlangıç ara
        while (x0 > k.a - 400 && !aracYuruyebilir(x0, k.c + dy, ARAC_TURLERI[kod].r, ARAC_TURLERI[kod])) x0 -= 10;
        T.x = x0; T.y = k.c + dy; T.govdeA = 0; T.taretA = 0; T.hiz = 0; T.vx = T.vy = 0;
        game.player.x = T.x; game.player.y = T.y; T.durum = 'park';
        aracBin();
        game.inputDir = { x: 1, y: 0 };
        let enKuzey = 1e9, sure = 0;
        while (sure < 12 && T.x < k.b + 60) {
          aracSur(1 / 60, 0); sure += 1 / 60;
          if (koprudeMi(T.x, T.y, ARAC_TURLERI[kod].r) && T.x > k.a && T.x < k.b) enKuzey = Math.min(enKuzey, T.y - k.c);
        }
        game.inputDir = { x: 0, y: 0 };
        sonuc[kod + '@' + dy] = { gecti: T.x >= k.b + 60, sure: +sure.toFixed(2), enKuzey: +enKuzey.toFixed(1), x: Math.round(T.x - k.a), y: Math.round(T.y - k.c) };
        aracIn(); aracSifirla();
      }
    }
    return sonuc;
  });
  sina('(1g) kıyıdan düz sürülen yer aracı (orta çizgide, kuzeyden, güneyden) köprüden geçer; köprüde sınırın kuzeyine çıkmaz', () => {
    assert.ok(Object.keys(k1g).length >= 12, 'sürüş denemesi az: ' + Object.keys(k1g).join(','));
    const kotu = Object.entries(k1g).filter(([, v]) => !v.gecti || v.enKuzey < 6);
    assert.deepEqual(kotu, []);
  });

  // (2) Uçan araçta timsah
  const k2 = await p.evaluate(() => {
    const r = {}, gercek = Math.random;
    const kur = () => {
      if (game.running) endGame(false);
      startGame(); game.paused = true; game.ghosts = []; game.spawnTimer = -1e9;
      game.player.hp = 3; game.player.invuln = 0; game.player.dead = false;
      timsahSifirla(); game._timsahSus = 1e9; game._timsahGez = 1e9;
      return game.waters.find((o) => !o.gecit) || game.waters[0];
    };
    const kiyi = (o, bosluk) => {
      const rr = game.player.r;
      for (let yon = 0; yon < 32; yon++) {
        const a = (yon / 32) * Math.PI * 2;
        let x = o.x + o.w / 2, y = o.y + o.h / 2;
        for (let i = 0; i < 400; i++) {
          x += Math.cos(a) * 2; y += Math.sin(a) * 2;
          if (suUzakligi(o, x, y) - rr >= bosluk) {
            if (!collidesWalls(x, y, rr) && !collidesWaters(x, y, rr) && !koprudeMi(x, y)) return { x, y, a };
            break;
          }
        }
      }
      return null;
    };
    const ilerlet = (sn, adim = 0.05) => { for (let z = 0; z < sn; z += adim) timsahGuncelle(adim); };
    const araca = (kod) => { aracTank = kod ? { tur: kod, icinde: true, x: game.player.x, y: game.player.y } : null; };
    try {
      Math.random = () => 0;
      // Isırık: yayada ve yerdeki araçta ısırır, uçan araçta ısırmaz
      for (const kod of [null, 'motor', 'heli', 'zeplin', 'jet', 'hali']) {
        const o = kur(); const k = kiyi(o, 20); game.player.x = k.x; game.player.y = k.y;
        araca(kod);
        timsahSaldirt(o, k.x, k.y);
        ilerlet(TIMSAH.uyari + TIMSAH.atilma + 0.2);
        r['isir_' + (kod || 'yaya')] = game.player.hp;
      }
      // Gez timsahı yakaladığı yerde de ısırmaz
      { const o = kur(); const k = kiyi(o, 20); game.player.x = k.x; game.player.y = k.y; araca('heli');
        r.gezIsir = timsahIsirir({ tur: 'gez', x: k.x, y: k.y, kx: k.x, ky: k.y }, 40); araca(null);
        r.gezIsirYaya = timsahIsirir({ tur: 'gez', x: k.x, y: k.y, kx: k.x, ky: k.y }, 40); }
      // Kıyı pusu: helikopterde kıyıda beklemek saldırı doğurmaz; inince doğar
      { const o = kur(); const k = kiyi(o, 30); game.player.x = k.x; game.player.y = k.y; araca('heli');
        ilerlet(TIMSAH.bekleme + 1);
        r.pusuHeli = game.timsahlar.filter((tm) => tm.tur === 'saldiri').length; r.kiyiHeli = game._timsahKiyi;
        araca(null); ilerlet(TIMSAH.bekleme + 0.3);
        r.pusuYaya = game.timsahlar.filter((tm) => tm.tur === 'saldiri').length; }
      // Gezinti: helikopterdeyken kıyıda gez timsahı doğmaz
      { const o = kur(); const k = kiyi(o, 30); game.player.x = k.x; game.player.y = k.y; araca('heli');
        game._timsahGez = 0; game._timsahAra = 0; game.camera = { x: k.x - 400, y: k.y - 400 }; game.W = 800; game.H = 800;
        ilerlet(0.2);
        r.gezHeli = game.timsahlar.filter((tm) => tm.tur === 'gez').length; }
    } finally { Math.random = gercek; aracTank = null; }
    return r;
  });
  sina('(2a) yaya ve yerdeki araçtaki (motor) oyuncuyu timsah ısırır', () => { assert.equal(k2.isir_yaya, 2); assert.equal(k2.isir_motor, 2); });
  sina('(2b) helikopter, zeplin, jet ve halıdaki oyuncuyu timsah ısıramaz', () => {
    for (const kod of ['heli', 'zeplin', 'jet', 'hali']) assert.equal(k2['isir_' + kod], 3, kod);
  });
  sina('(2c) gez timsahı da uçan araçtakini ısıramaz (yayayı ısırır)', () => { assert.equal(k2.gezIsir, false); assert.equal(k2.gezIsirYaya, true); });
  sina('(2d) helikopterde kıyıda beklemek pusu doğurmaz; inince doğar', () => {
    assert.equal(k2.pusuHeli, 0); assert.equal(k2.kiyiHeli, 0); assert.equal(k2.pusuYaya, 1);
  });
  sina('(2e) helikopterdeyken gez timsahı çıkmaz', () => { assert.equal(k2.gezHeli, 0); });
} finally {
  await b.close(); sunucu.close();
}
sina('sayfa hatası yok', () => { assert.deepEqual(hatalar, []); });
let kalan = 0;
for (const s of sonuclar) { console.log(s); if (s.startsWith('✗')) kalan++; }
console.log(kalan ? `${kalan} sınama BAŞARISIZ` : `${sonuclar.length} sınama geçti`);
process.exit(kalan ? 1 : 0);
