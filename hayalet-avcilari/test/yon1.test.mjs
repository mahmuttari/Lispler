// Hayalet Avcıları: YON1 "bu yöne git" ipucu — çevrimdışı sınama (+ ekran görüntüleri).
// Ekranda hayalet yokken 3 sn sonra hedef yönünde ok + göz atan hayalet; ekranda hayalet, duraklatma, boss arenası, hedefe yürüme, az hareket.
// Çalıştırma: node test/yon1.test.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.m4a': 'audio/mp4', '.webp': 'image/webp' };
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;

const SHOT = process.env.YON1_SHOT_DIR || '/tmp/claude-0/-home-user/814d5ae9-595f-526b-863f-b830bf5007a1/scratchpad';
const sonuclar = [];
function sina(ad, fn) {
  try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); }
}

const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
const hatalar = [];
try {
  const p = await b.newPage({ viewport: { width: 844, height: 390 } });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(() => {
    localStorage.setItem('hayaletAvcilariDil', 'tr');
    localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof yon1Guncelle === 'function');

  await p.evaluate(() => {
    window.__kur = (eskiHarita) => {
      if (game.running) endGame(false);
      if (window.__eskiYolculuk === undefined) window.__eskiYolculuk = window.yolculukAcik;
      window.yolculukAcik = eskiHarita ? () => false : window.__eskiYolculuk;
      online.mode = null; online.roomId = null;
      startGame();
      game.paused = false; game.bot = null; game.menude = false;
      game.ghosts = []; game.pickups = []; game.projectiles = []; game.enemyProjectiles = []; game.effects = []; game.particles = [];
      game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9;
      game.player.invuln = 1e9; game.player.dead = false; game.player.hp = 3;
      game.levelTransitioning = false; game.bossDefeated = false; game.gec1 = null; game._arenaBossDurum = 0; game.yon1 = null;
    };
    // Kamerayı oyuncuya kilitle; hayalet (oyuncuya göre konum) ekle
    window.__yer = (x, y) => { game.player.x = x; game.player.y = y; game.camera.x = x - game.W / 2; game.camera.y = y - game.H / 2; };
    window.__hay = (dx, dy) => { game.ghosts = [{ x: game.player.x + dx, y: game.player.y + dy, hp: 5, maxHp: 5, size: 40, r: 18, speed: 0, cikis: 0 }]; };
    window.__adim = (sn, dt = 0.05) => { for (let t = 0; t < sn - 1e-9; t += dt) yon1Guncelle(dt); return game.yon1; };
    window.__acisapma = (y) => {
      const d = Math.atan2(y.hy - game.player.y, y.hx - game.player.x);
      let f = Math.abs(y.aci - d) * 180 / Math.PI; if (f > 180) f = 360 - f; return f;
    };
    window.__okYonu = () => Math.atan2(game.yon1.okY - (game.player.y - game.camera.y), game.yon1.okX - (game.player.x - game.camera.x));
  });

  // 1) Hayalet ekran dışında: 3 sn'den önce yok, sonra ok + göz atan hayalet, yön ±15°
  let r = await p.evaluate(() => {
    __kur(true); __yer(game.worldW / 2, game.worldH / 2); __hay(900, -250);
    const y1 = __adim(2.8); const once = { g: y1.gorunur, p: y1.perde };
    const y2 = __adim(0.5);
    return { once, g: y2.gorunur, p: y2.perde, tur: y2.tur, hata: __acisapma(y2), okHata: Math.abs(__okYonu() - y2.aci) };
  });
  sina('ekranda hayalet yokken ilk 3 sn ipucu yok', () => { assert.equal(r.once.g, false); assert.equal(r.once.p, false); });
  sina('3 sn sonra ok görünür ve hayalet göz atar', () => { assert.equal(r.g, true); assert.equal(r.p, true); assert.equal(r.tur, 'hayalet'); });
  sina('ok en yakın hayaletin yönünü (±15°) gösterir', () => { assert.ok(r.hata < 15, String(r.hata)); assert.ok(r.okHata < 0.01, String(r.okHata)); });

  // 2) Göz atma 7 sn'de bir tekrarlar
  r = await p.evaluate(() => {
    const ilk = __adim(3.0).perde; // saat ≈ 3,5: göz atma bitti
    const arada = __adim(0.8).perde;
    const tekrar = __adim(3.0).perde; // saat ≈ 7,3: yeni göz atma
    return { ilk, arada, tekrar };
  });
  sina('göz atma biter, ~7 sn sonra yeniden başlar', () => { assert.equal(r.ilk, false); assert.equal(r.arada, false); assert.equal(r.tekrar, true); });

  // 3) Ekranda hayalet belirince söner
  r = await p.evaluate(() => { __hay(120, 0); yon1Guncelle(0.05); const y = game.yon1; return { g: y.gorunur, p: y.perde, bosta: y.bosta }; });
  sina('ekranda hayalet varsa ipucu kapanır ve sayaç sıfırlanır', () => { assert.equal(r.g, false); assert.equal(r.p, false); assert.equal(r.bosta, 0); });

  // 4) Oyuncu hedefe doğru yürürse susar
  r = await p.evaluate(() => {
    __yer(game.worldW / 2, game.worldH / 2); __hay(900, 0);
    __adim(3.5);
    const acikti = game.yon1.gorunur;
    for (let i = 0; i < 40; i++) { __yer(game.player.x + 9, game.player.y); yon1Guncelle(0.05); } // 2 sn, 180 px/sn
    return { acikti, g: game.yon1.gorunur, bosta: game.yon1.bosta };
  });
  sina('hedefe yürürken ipucu susar (mesafe azalıyor)', () => { assert.equal(r.acikti, true); assert.equal(r.g, false); assert.ok(r.bosta < 3, String(r.bosta)); });
  r = await p.evaluate(() => { // ters yöne yürürse ipucu sürer
    __yer(game.worldW / 2, game.worldH / 2); __hay(900, 0); __adim(1);
    for (let i = 0; i < 100; i++) { __yer(game.player.x - 9, game.player.y); __hay(900, 0); yon1Guncelle(0.05); }
    return game.yon1.gorunur;
  });
  sina('hedeften uzaklaşırken ipucu sürer', () => assert.equal(r, true));

  // 5) Duraklatma, boss arenası geri sayımı, bölüm geçişi, menü: ipucu yok
  r = await p.evaluate(() => {
    const o = {};
    __yer(game.worldW / 2, game.worldH / 2); __hay(900, 0);
    game.paused = true; __adim(5); o.durak = game.yon1.gorunur; game.paused = false;
    game._arenaBossDurum = 1; __adim(5); o.boss = game.yon1.gorunur; game._arenaBossDurum = 0;
    game.levelTransitioning = true; __adim(5); o.gecis = game.yon1.gorunur; game.levelTransitioning = false;
    game.menude = true; __adim(5); o.menu = game.yon1.gorunur; game.menude = false;
    __adim(3.2); o.geri = game.yon1.gorunur;
    return o;
  });
  sina('duraklatmada ipucu yok', () => assert.equal(r.durak, false));
  sina('boss arenası geri sayımında ipucu yok', () => assert.equal(r.boss, false));
  sina('bölüm geçişinde ve menüde ipucu yok', () => { assert.equal(r.gecis, false); assert.equal(r.menu, false); });
  sina('engel kalkınca 3 sn sonra ipucu geri gelir', () => assert.equal(r.geri, true));

  // 6) Yolculuk: hayalet kalmadı, köprü açık → sıradaki geçide yönelir (±15°)
  r = await p.evaluate(() => {
    __kur(false);
    const z = game._yolculukDuzen.zones[0];
    game.kopruAcik[0] = true;
    __yer(z.x0 + 120, z.gate.cy);
    game.ghosts = [];
    const y = __adim(3.4);
    const g = z.gate;
    return { g: y.gorunur, tur: y.tur, hata: __acisapma(y), hx: y.hx, gx: (g.x0 + g.x1) / 2 };
  });
  sina('hayalet kalmayınca sıradaki geçide ok çıkar (±15°)', () => { assert.equal(r.g, true); assert.equal(r.tur, 'gecit'); assert.equal(r.hx, r.gx); assert.ok(r.hata < 15); });
  r = await p.evaluate(() => { // geçidin önündeyken (hedef ekranda) ipucu yok
    const g = game._yolculukDuzen.zones[0].gate; __yer(g.x0 - 150, g.cy); __adim(4); return game.yon1.gorunur;
  });
  sina('geçit ekrandaysa ipucu yok', () => assert.equal(r, false));
  r = await p.evaluate(() => { // etkin bölgede (köprü kapalı) hayalet kalmadıysa doğum sürer: ipucu yok
    game.kopruAcik[0] = false; const z = game._yolculukDuzen.zones[0]; __yer(z.x0 + 120, z.gate.cy); game.ghosts = []; __adim(4); return game.yon1.gorunur;
  });
  sina('etkin bölgede doğum beklenirken ipucu yok', () => assert.equal(r, false));
  r = await p.evaluate(() => { // arena
    for (let i = 0; i < 6; i++) game.kopruAcik[i] = true;
    __yer(YOLCULUK_AYAR.startW + 6 * YOLCULUK_AYAR.zoneW + 300, 500); game.ghosts = []; __adim(4); return game.yon1.gorunur;
  });
  sina('arenada ipucu yok', () => assert.equal(r, false));

  // 7) Az hareket: ok sabit, hayalet ve iz yok
  await p.emulateMedia({ reducedMotion: 'reduce' });
  r = await p.evaluate(() => {
    __kur(true); __yer(game.worldW / 2, game.worldH / 2); __hay(0, 900);
    const y = __adim(3.6);
    return { g: y.gorunur, p: y.perde, iz: y.iz.some((q) => q.omur > 0) };
  });
  sina('az harekette ok sabit durur; göz atan hayalet ve ışıltı yok', () => { assert.equal(r.g, true); assert.equal(r.p, false); assert.equal(r.iz, false); });
  await p.emulateMedia({ reducedMotion: 'no-preference' });

  // 8) Bellek: durum nesnesi ve ışıltı havuzu yeniden kurulmaz
  r = await p.evaluate(() => {
    __kur(true); __yer(game.worldW / 2, game.worldH / 2); __hay(900, 0);
    __adim(3.5); const y0 = game.yon1, iz0 = y0.iz, q0 = y0.iz[0];
    __adim(5);
    return game.yon1 === y0 && game.yon1.iz === iz0 && game.yon1.iz[0] === q0 && iz0.length === YON1.isilti;
  });
  sina('durum nesnesi ve ışıltı havuzu yeniden kurulmaz', () => assert.equal(r, true));

  // 9) Ekran görüntüleri: üç boyutta, ok + göz atan hayalet
  for (const [w, h, ad, yon] of [[390, 844, 'yon1-390x844', [900, -300]], [340, 740, 'yon1-340x740', [-900, 250]], [844, 390, 'yon1-844x390', [900, 120]]]) {
    await p.setViewportSize({ width: w, height: h });
    await p.waitForTimeout(300);
    await p.evaluate(([dx, dy]) => {
      __kur(true); __yer(game.worldW / 2, game.worldH / 2); __hay(dx, dy);
      __adim(3.0 + 3.2 * 0.45); // göz atmanın ortası (el sallıyor)
    }, yon);
    const g = await p.evaluate(() => ({ g: game.yon1.gorunur, ox: game.yon1.okX, oy: game.yon1.okY, W: game.W, H: game.H, tasma: document.documentElement.scrollWidth > innerWidth }));
    await p.screenshot({ path: `${SHOT}/${ad}.png` });
    sina(`${ad}: ipucu görünür, ok ekran içinde, yatay taşma yok`, () => {
      assert.equal(g.g, true);
      assert.ok(g.ox >= 0 && g.ox <= g.W && g.oy >= 0 && g.oy <= g.H, `${g.ox},${g.oy}`);
      assert.equal(g.tasma, false);
    });
  }
} finally {
  await b.close();
  sunucu.close();
}
sina('hiç sayfa hatası yok', () => assert.deepEqual(hatalar, []));
for (const s of sonuclar) console.log(s);
const basarisiz = sonuclar.filter((s) => s.startsWith('✗'));
if (basarisiz.length) { console.error(`\n${basarisiz.length} sınama başarısız`); process.exit(1); }
console.log(`\n${sonuclar.length} sınama geçti`);
