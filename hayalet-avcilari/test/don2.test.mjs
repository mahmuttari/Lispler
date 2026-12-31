// Hayalet Avcıları DON2: oyun içi hafif takılmaların geri gelmemesi (kullanıcı, 1 Aralık 2026: "Oyunda hafif donma var").
// Süre ölçmez (sınama makinesi yüklüyken süre oynar); takılmayı doğuran İŞİN kendisini sayar:
//  1) HUD: değişmeyen sayaçlar DOM'a yeniden yazılmaz (eskiden her karede 4 yazım: her karede biçim + yerleşim).
//  2) Elit bandı ve elle nişan halkası: biçim sayfası oyun ortasında eklenmez, bant eşzamanlı yerleşim zorlamaz.
//  3) Nehir: kıyı yolları ve kenar şeritleri nehir ekrana girmeden hazırdır; ilk görünüşte yeni tuval kurulmaz.
//  4) hangiBolge kare başına düzen kurmaz ve eski tanımla aynı sonucu verir.
// Çalıştırma: node test/don2.test.mjs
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
function sina(ad, fn) { try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); } }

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
  await p.waitForFunction(() => typeof startGame === 'function' && typeof yolculukHaritaKur === 'function' && typeof elitBanner === 'function');

  // ---- 2) biçim sayfaları sayfa açılırken hazır ----
  const acilis = await p.evaluate(() => ({
    elitStil: !!document.getElementById('elit-bant-stil'), elitBant: !!document.getElementById('elit-bant'),
    nisan: !!document.getElementById('nisan-halka'),
    nisanGizli: getComputedStyle(document.getElementById('nisan-halka') || document.body).display === 'none',
    bantGorunmez: +getComputedStyle(document.getElementById('elit-bant') || document.body).opacity === 0,
  }));
  sina('elit bandının ve nişan halkasının biçimi sayfa açılırken kurulu (oyun ortasında eklenmez), ikisi de gizli', () => {
    assert.deepEqual(acilis, { elitStil: true, elitBant: true, nisan: true, nisanGizli: true, bantGorunmez: true });
  });

  // Oyun: hayalet doğmaz, oyuncu durur; gerçek oyun döngüsü (requestAnimationFrame) çalışır
  await p.evaluate(() => {
    online.mode = null; startGame();
    game.ghosts = []; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9; game.player.invuln = 1e9;
    window.yolculukSpawnGuncelle = () => {}; // doğum yok: bölge ilerlemez, bildirim çıkmaz
    window.__kareSay = 0;
    const og = window.gameLoop; window.gameLoop = function (a, c) { window.__kareSay++; game.ghosts.length = 0; return og(a, c); };
  });
  await p.waitForTimeout(1500); // bildirimler, açılış animasyonları otursun

  // ---- 1) HUD ----
  const hud = async (yuru) => p.evaluate(async (yuru) => {
    const liste = new Map();
    const kok = document.getElementById('screen-game');
    const mo = new MutationObserver((l) => { for (const m of l) { const t = m.target.nodeType === 3 ? m.target.parentNode : m.target; const k = (t.id || t.className || t.tagName) + ':' + m.type; liste.set(k, (liste.get(k) || 0) + 1); } });
    mo.observe(kok, { subtree: true, childList: true, attributes: true, characterData: true });
    const k0 = window.__kareSay;
    game.inputDir.x = yuru ? 1 : 0; game.inputDir.y = 0;
    await new Promise((r) => { const f = () => (window.__kareSay - k0 >= 90 ? r() : requestAnimationFrame(f)); requestAnimationFrame(f); });
    game.inputDir.x = 0;
    mo.disconnect();
    let top = 0; for (const v of liste.values()) top += v;
    return { kare: window.__kareSay - k0, top, liste: [...liste.entries()] };
  }, yuru);
  const dur = await hud(false);
  console.log('HUD (duran oyuncu):', JSON.stringify(dur));
  sina('duran oyuncuda 90 karede HUD DOM\'una en çok 4 yazım (eskiden kare başına 4)', () => {
    assert.ok(dur.kare >= 90, 'kare ' + dur.kare);
    assert.ok(dur.top <= 4, `${dur.top} yazım: ${JSON.stringify(dur.liste)}`);
  });
  const yur = await hud(true);
  console.log('HUD (yürüyen oyuncu):', JSON.stringify(yur));
  sina('yürüyen oyuncuda sayaç metinleri yeniden yazılmaz; konum işareti karelerin en çok yarısında kıpırdar', () => {
    for (const [k] of yur.liste) assert.ok(!/^(level-num|ghost-count|run-para|boss-status)/.test(k), 'gereksiz yazım: ' + k);
    assert.ok(yur.top <= yur.kare, `${yur.top} yazım / ${yur.kare} kare`); // işaret: style + data-sol, yazılan karede 2 değişiklik
  });
  const sayac = await p.evaluate(async () => {
    game.runPara += 7; game.totalCaught += 2;
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    return { para: document.getElementById('run-para').textContent, av: document.getElementById('ghost-count').textContent, bolum: document.getElementById('level-num').textContent, beklenen: [String(game.runPara), String(game.totalCaught), String(game.level)] };
  });
  sina('sayaç değişince HUD aynı karede güncellenir', () => { assert.deepEqual([sayac.para, sayac.av, sayac.bolum], sayac.beklenen); });

  // ---- 2) elit bandı oyun içinde ----
  const bant = await p.evaluate(async () => {
    const stil0 = document.querySelectorAll('style, link[rel=stylesheet]').length;
    const P = HTMLElement.prototype; const d = Object.getOwnPropertyDescriptor(P, 'offsetWidth'); let zorla = 0;
    Object.defineProperty(P, 'offsetWidth', { configurable: true, get() { zorla++; return d.get.call(this); } });
    const tur = Object.keys(ELIT_TUR).find((k) => !ELIT_TUR[k].yardimci);
    elitBanner(tur);
    Object.defineProperty(P, 'offsetWidth', d);
    const el = document.getElementById('elit-bant');
    const hemen = el.classList.contains('show');
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    return { stilEklendi: document.querySelectorAll('style, link[rel=stylesheet]').length - stil0, zorla, hemen, sonra: el.classList.contains('show'), yazi: el.textContent.length > 3 };
  });
  sina('elit bandı: biçim sayfası eklemez, yerleşim zorlamaz, bir sonraki karede görünür', () => {
    assert.equal(bant.stilEklendi, 0); assert.equal(bant.zorla, 0); assert.equal(bant.sonra, true); assert.equal(bant.yazi, true);
  });

  // ---- 3) nehir parçaları önceden ----
  await p.waitForFunction(() => game._yolculukDuzen && game._yolculukDuzen._gecitOnBitti === true, null, { timeout: 15000 }).catch(() => {});
  const nehir = await p.evaluate(() => {
    const d = game._yolculukDuzen;
    const k = yolculukKenarAnahtari(), im = k && gorsel(k);
    const cam = game.camera, W = game.W;
    const gorunen = d.zones.filter((z) => !(z.gecitSag < cam.x || z.gecitSol > cam.x + W)).length;
    const r = { bitti: !!d._gecitOnBitti, resim: !!im, gorunen, yol: d.zones.filter((z) => z._gecitYol && z._gecitSus).length, serit: d.zones.filter((z) => z._gecitSerit).length, n: d.zones.length };
    // ilk görünüş: kamera ilk nehre gider; o karede nehir çizimi yeni tuval kurmaz
    const ce = document.createElement.bind(document); let tuval = 0, say = false; const kim = [];
    document.createElement = function (t) { if (say && String(t).toLowerCase() === 'canvas') { tuval++; kim.push((new Error().stack || '').split('\n').slice(2, 5).map((s) => s.trim().split(' ')[1]).join('<')); } return ce(t); };
    const g = d.zones[0].gate; game.paused = true;
    game.player.x = g.x0 - 60; game.player.y = g.cy; game.camera.x = game.player.x - game.W / 2; game.camera.y = game.player.y - game.H / 2;
    say = true; game.ctx.save(); game.ctx.translate(-game.camera.x, -game.camera.y); yolculukGecitCiz(game.ctx); game.ctx.restore(); say = false;
    document.createElement = ce;
    r.ilkTuval = tuval; r.kim = kim;
    return r;
  });
  console.log('nehir:', JSON.stringify(nehir));
  sina('nehirler ekrana girmeden 6 bölgenin kıyı yolları, süsleri ve (kenar resmi varsa) şeritleri hazır', () => {
    assert.equal(nehir.gorunen, 0, 'başlangıçta nehir görünmemeli (sınama varsayımı)');
    assert.equal(nehir.bitti, true); assert.equal(nehir.yol, nehir.n);
    if (nehir.resim) assert.equal(nehir.serit, nehir.n);
  });
  sina('nehrin ilk göründüğü karede nehir çizimi yeni tuval kurmaz', () => { assert.equal(nehir.ilkTuval, 0); });

  // ---- 4) hangiBolge ----
  const hb = await p.evaluate(() => {
    const d = yolculukDuzeni(), A = YOLCULUK_AYAR;
    const eski = (x) => { if (x < d.start.x1) return 0; if (x >= d.arena.x0) return 7; return Math.max(1, Math.min(A.zoneCount, 1 + Math.floor((x - d.start.x1) / A.zoneW))); };
    let fark = 0;
    for (let x = -50; x <= A.worldW + 50; x += 7.5) if (hangiBolge(x) !== eski(x)) fark++;
    for (const z of d.zones) for (const x of [z.x0 - 0.001, z.x0, z.x1 - 0.001, z.x1]) if (hangiBolge(x) !== eski(x)) fark++;
    const asil = window.yolculukDuzeni; let cagri = 0; window.yolculukDuzeni = function () { cagri++; return asil(); };
    for (let i = 0; i < 100; i++) hangiBolge(i * 70);
    window.yolculukDuzeni = asil;
    return { fark, cagri };
  });
  sina('hangiBolge eski tanımla aynı sonucu verir ve düzeni yeniden kurmaz', () => { assert.deepEqual(hb, { fark: 0, cagri: 0 }); });

  sina('sayfa hatası yok', () => assert.deepEqual(hatalar, []));
} catch (e) {
  sonuclar.push(`✗ akış yarıda kaldı: ${e.message.split('\n')[0]}`);
} finally {
  await b.close(); sunucu.close();
}
for (const s of sonuclar) console.log(s);
const basarisiz = sonuclar.filter((s) => s.startsWith('✗')).length;
if (basarisiz) { console.log(`${basarisiz} başarısız`); process.exit(1); }
console.log(`Tümü geçti (${sonuclar.length})`);
