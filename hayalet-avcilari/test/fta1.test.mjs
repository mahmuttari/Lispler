// FTA1: Fotoğraf avı (tek oyuncu, tarayıcıda). Sınanan: nadir hayalet çıkar, 📷 düğmesi görünür; ortadaki hayaletin fotoğrafı
// 3 yıldız ve ilk ödülü (+30) verir, kayda girer; aynı hayalet yeniden çekilince az ödül; mermi değerse kaçar; süre bitince
// gider ve düğme kaybolur; albüm 24 kart gösterir, sayı doğrudur; görseller ve sesler iner; sayfada JS hatası yok.
// Çalıştırma: node hayalet-avcilari/test/fta1.test.mjs   (PLAYWRIGHT_MODULE ile)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const WWW = path.join(KOK, 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.m4a': 'audio/mp4' };
const istenen = new Set();
const sunucu = http.createServer((q, r) => {
  const yol = decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '');
  istenen.add(yol);
  const f = path.join(WWW, yol || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html?sunucu=0`;
const sonuclar = [];
function sina(ad, fn) { try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); } }

const b = await chromium.launch({ headless: true });
const hatalar = [];
try {
  const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => hatalar.push(e.message + ' @ ' + String(e.stack || '').split('\n').slice(1, 3).join(' ')));
  await p.route(/googlesyndication|doubleclick|firestore\.googleapis\.com/, (r) => r.abort());
  await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); });
  await p.goto(adres, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof ftaKare === 'function' && typeof save !== 'undefined', null, { timeout: 60000 });
  await p.waitForTimeout(800);
  const menu = await p.evaluate(() => !!document.getElementById('menu-fta'));
  sina('menüde 📸 Fotoğraflar düğmesi var', () => assert.ok(menu));
  await p.evaluate(() => { save.playerName = 'Deneme'; delete save.fotoAvi; persistSave(); try { localStorage.setItem(VERSION_KEY, APP_VERSION); } catch (_) {} startGame(); });
  await p.waitForFunction(() => game.running && game.player, null, { timeout: 30000 });
  await p.evaluate(() => { window.__koru = setInterval(() => { if (game.player) { game.player.invuln = 2; game.player.hp = game.player.maxHp || 3; } game.ghosts = []; game.spawnTimer = 1e9; }, 50); });

  // Kendiliğinden çıkış: sayaç kurulur, zamanı gelince hayalet ve düğme çıkar
  await p.waitForFunction(() => fta.bolum > 0, null, { timeout: 10000 });
  // Hayalet resmi inmeden çıkmaz (açılışta resim sırası uzun; gerçek oyunda çıkış en erken 18. saniyede)
  await p.waitForFunction(() => Object.keys(fta.resim).length === 24 && Object.values(fta.resim).every((r) => r.complete && r.naturalWidth), null, { timeout: 90000 });
  await p.evaluate(() => { fta.sayildi = false; fta.an = 0; ftaKayit().n = 1; });
  await p.waitForFunction(() => fta.h && !fta.h.kacis, null, { timeout: 5000 });
  const c1 = await p.evaluate(() => ({ no: fta.h.no, btn: getComputedStyle(document.getElementById('fta-btn')).display, sx: fta.h.x - game.camera.x, sy: fta.h.y - game.camera.y, W: game.W, H: game.H }));
  sina(`nadir hayalet ekranda çıkar (${c1.no}) ve 📷 düğmesi görünür`, () => {
    assert.ok(c1.no >= 1 && c1.no <= 24); assert.equal(c1.btn, 'block'); assert.ok(c1.sx > 0 && c1.sx < c1.W && c1.sy > 0 && c1.sy < c1.H);
  });

  // Hayaleti ekranın tam ortasına getir, düğmeye dokun
  await p.evaluate(() => { fta.h.no = 3; const h = fta.h; h.x0 = game.camera.x + game.W / 2; h.y0 = game.camera.y + game.H / 2; h.dogus = performance.now() - 50; game.runPara = 0; game.projectiles = []; });
  await p.waitForTimeout(60);
  const bb = await p.locator('#fta-btn').boundingBox();
  await p.touchscreen.tap(bb.x + bb.width / 2, bb.y + bb.height / 2);
  await p.waitForTimeout(200);
  const c2 = await p.evaluate(() => ({ kayit: save.fotoAvi && save.fotoAvi.f[3], para: game.runPara, foto: !!document.getElementById('fta-foto'), metin: (document.getElementById('fta-foto') || {}).textContent, btn: getComputedStyle(document.getElementById('fta-btn')).display, depo: JSON.parse(localStorage.getItem(SAVE_KEY)).fotoAvi }));
  sina(`ortadaki hayaletin fotoğrafı 3 yıldız ve +30 verir, kayda ve depoya girer (${c2.metin})`, () => {
    assert.equal(c2.kayit, 3); assert.equal(c2.para, 30); assert.ok(c2.foto); assert.match(c2.metin, /Yeni fotoğraf/); assert.equal(c2.btn, 'none'); assert.equal(c2.depo.f[3], 3);
  });

  // Aynı hayalet köşede: 1 yıldız, kayıt düşmez, +5
  await p.waitForTimeout(800);
  await p.evaluate(() => { fta.h = null; fta.sayildi = false; fta.an = 0; ftaKayit().n = 1; });
  await p.waitForFunction(() => fta.h && !fta.h.kacis, null, { timeout: 5000 });
  const c3 = await p.evaluate(() => { fta.h.no = 3; fta.h.x0 = game.camera.x + 30; fta.h.y0 = game.camera.y + 30; fta.h.dogus = performance.now(); game.runPara = 0; game.projectiles = []; fta.sonCek = 0; ftaKare(0.016, performance.now()); const s = ftaCek(); return { s, kayit: save.fotoAvi.f[3], para: game.runPara }; });
  sina('aynı hayaletin kenardaki fotoğrafı 1 yıldız ve +5, en iyi yıldız korunur', () => { assert.equal(c3.s.yildiz, 1); assert.equal(c3.para, 5); assert.equal(c3.kayit, 3); });

  // Mermi değerse kaçar
  await p.waitForTimeout(800);
  await p.evaluate(() => { fta.h = null; fta.sayildi = false; fta.an = 0; ftaKayit().n = 1; });
  await p.waitForFunction(() => fta.h && !fta.h.kacis, null, { timeout: 5000 });
  await p.evaluate(() => { game.projectiles.push({ x: fta.h.x, y: fta.h.y, vx: 0, vy: 0, life: 1, dmg: 0 }); });
  await p.waitForTimeout(300);
  const c4 = await p.evaluate(() => ({ kacis: !!(fta.h && fta.h.kacis) || !fta.h, btn: getComputedStyle(document.getElementById('fta-btn')).display }));
  sina('mermi değen hayalet kaçar, düğme kaybolur', () => { assert.ok(c4.kacis); assert.equal(c4.btn, 'none'); });

  // Süre bitince gider
  await p.waitForTimeout(800);
  await p.evaluate(() => { fta.h = null; fta.sayildi = false; fta.an = 0; ftaKayit().n = 1; game.projectiles = []; });
  await p.waitForFunction(() => fta.h && !fta.h.kacis, null, { timeout: 5000 });
  await p.evaluate(() => { fta.h.bitis = performance.now() + 200; });
  await p.waitForTimeout(1300);
  const c5 = await p.evaluate(() => ({ h: fta.h, btn: getComputedStyle(document.getElementById('fta-btn')).display, sayildi: fta.sayildi, n: save.fotoAvi.n }));
  sina('süre bitince hayalet gider, aynı bölümde yenisi gelmez, sıradaki 2-3 bölüm sonra', () => { assert.equal(c5.h, null); assert.equal(c5.btn, 'none'); assert.equal(c5.sayildi, true); assert.ok(c5.n === 2 || c5.n === 3, String(c5.n)); });

  // Albüm
  await p.evaluate(() => { game.running = false; ftaAlbumAc(); });
  const c6 = await p.evaluate(() => { const el = document.getElementById('fta-album'); return { acik: el.classList.contains('acik'), kart: el.querySelectorAll('.fta-kart').length, var: el.querySelectorAll('.fta-kart.var').length, say: el.querySelector('.kol-album-say').textContent }; });
  sina(`albüm 24 kart gösterir, 1 fotoğraf (${c6.say})`, () => { assert.ok(c6.acik); assert.equal(c6.kart, 24); assert.equal(c6.var, 1); assert.equal(c6.say, '1/24'); });
  await p.waitForTimeout(600);
  const gorseller = await p.evaluate(async () => {
    const yuk = (s) => new Promise((c) => { const i = new Image(); i.onload = () => c(i.naturalWidth); i.onerror = () => c(0); i.src = s; });
    const l = []; for (let i = 1; i <= 24; i++) l.push(await yuk(ftaYol(i)));
    l.push(await yuk('gorsel/fta/fta-kamera.webp')); l.push(await yuk('gorsel/fta/fta-cerceve.webp'));
    return l;
  });
  sina('24 hayalet, kamera ve çerçeve görselleri iner', () => assert.ok(gorseller.every((w) => w > 0), JSON.stringify(gorseller)));
  // Albüm ödülü: 23 fotoğraf varken 24.'yü (3 yıldız, öbürleri de 3) çekince büyük ödül ve usta ödülü bir kez
  await p.evaluate(() => { ftaAlbumKapat(); const f = {}; for (let i = 1; i <= 23; i++) f[i] = 3; save.fotoAvi = { f }; save.para = 1000; save.elmas = 10; startGame(); });
  await p.waitForFunction(() => game.running && game.player, null, { timeout: 30000 });
  await p.evaluate(() => { fta.h = null; fta.sayildi = false; fta.an = 0; ftaKayit().n = 1; });
  await p.waitForFunction(() => fta.h && !fta.h.kacis, null, { timeout: 5000 });
  const c7 = await p.evaluate(() => { fta.h.no = 24; fta.h.x0 = game.camera.x + game.W / 2; fta.h.y0 = game.camera.y + game.H / 2; fta.sonCek = 0; game.projectiles = []; ftaKare(0.016, performance.now()); const s = ftaCek(); return { s, para: save.para, elmas: save.elmas, t: save.fotoAvi.t, u: save.fotoAvi.u }; });
  await p.waitForTimeout(3300);
  const c8 = await p.evaluate(() => { const el = document.getElementById('fta-kutlama'); return el && el.textContent; });
  sina(`albüm tamamlanınca büyük ödül: +25.000 💰 +300 💎, hepsi 3 yıldız +200 💎, kutlama (${(c8 || '').slice(0, 40)})`, () => {
    assert.equal(c7.s.yildiz, 3); assert.equal(c7.para, 26000); assert.equal(c7.elmas, 510); assert.equal(c7.t, 1); assert.equal(c7.u, 1); assert.match(c8 || '', /ALBÜM TAMAM/); assert.match(c8, /USTA/);
  });
  await p.evaluate(() => { document.getElementById('fta-kutlama').querySelector('button').click(); fta.h = null; fta.sayildi = false; fta.an = 0; ftaKayit().n = 1; });
  await p.waitForFunction(() => fta.h && !fta.h.kacis, null, { timeout: 5000 });
  const c9 = await p.evaluate(() => { fta.h.no = 5; fta.h.x0 = game.camera.x + game.W / 2; fta.h.y0 = game.camera.y + game.H / 2; fta.sonCek = 0; game.projectiles = []; ftaKare(0.016, performance.now()); ftaCek(); return { para: save.para, elmas: save.elmas }; });
  sina('ödül ikinci kez verilmez', () => { assert.equal(c9.para, 26000); assert.equal(c9.elmas, 510); });
  const sesler = ['ftaBelir', 'ftaCek', 'ftaYeni', 'ftaKac'].filter((s) => !fs.existsSync(path.join(WWW, 'sfx', 'oyun', s + '-1.m4a')));
  sina('ses dosyaları var', () => assert.deepEqual(sesler, []));
  await p.evaluate(() => { try { render(); } catch (e) { if (game.running) throw e; } });
  sina('sayfada JS hatası yok', () => assert.deepEqual(hatalar, [], JSON.stringify(hatalar).slice(0, 400)));
} catch (e) {
  sonuclar.push('✗ akış: ' + e.message.split('\n')[0]);
  sonuclar.push('  hatalar: ' + hatalar.slice(0, 3).join(' | '));
} finally {
  await b.close(); sunucu.close();
}
console.log(sonuclar.join('\n'));
const kalan = sonuclar.filter((s) => s.startsWith('✗')).length;
console.log(kalan ? `${kalan} başarısız` : 'hepsi geçti');
process.exit(kalan ? 1 : 0);
