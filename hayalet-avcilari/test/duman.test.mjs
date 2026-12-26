// Hayalet Avcıları: DMN1 duman sınaması (smoke test) — "yükle, boşta bekle, rastgele girdi" aşamaları ve YAVAŞ MODEL aşaması.
// Yöntem, oyun sınama becerilerinden alındı (abagames/smoke-testing-web-games: yükleme/boşta/girdi aşamaları, konsol hatasında
// kalır; playableintelligence/game-qa: oyun döngüsü ilerliyor mu; openai/game-playtest: telefon görünümü). Yerelde bu oyuna uyarlandı.
// Yavaş model aşaması, 20:32 raporundaki "Cannot read properties of null (reading 'klip')" türünden YARIŞ hatalarını yakalar:
// avcı GLB'leri 3,5 sn geç gelirken her karakterle oyun başlatılır ve hemen yürünür (hızlı makinede model hazır olduğu için görünmez).
// Çalıştırma: node test/duman.test.mjs   (Playwright + Chromium; ağ gerekmez)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg', '.glb': 'model/gltf-binary', '.svg': 'image/svg+xml' };
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;

const sonuclar = [];
async function sina(ad, fn) { try { await fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); } }
// Tohumlu rastgelelik (Math.random yok): her koşu aynı dokunuş dizisi
let tohum = 20261204;
const rnd = () => { tohum = (tohum + 0x6D2B79F5) | 0; let t = tohum; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
async function sayfaAc({ w = 390, h = 844, yavasMs = 0, dil = 'tr' } = {}) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true, locale: 'tr-TR' });
  const p = await ctx.newPage();
  const hata = { sayfa: [], konsol: [] };
  p.on('pageerror', (e) => hata.sayfa.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error' && !/net::ERR|Failed to load resource|favicon|Firebase SDK yüklenmedi/i.test(m.text())) hata.konsol.push(m.text().slice(0, 200)); });
  await p.addInitScript((d) => {
    localStorage.setItem('hayaletAvcilariDil', d);
    localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  }, dil);
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  if (yavasMs) await p.route(/\/model\/avci-[^/]*\.glb$/, async (r) => { await new Promise((c) => setTimeout(c, yavasMs)); await r.continue(); });
  return { p, ctx, hata };
}

try {
  // ---- 1) yükleme + boşta ----
  const { p, ctx, hata } = await sayfaAc();
  const bas = Date.now();
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof game === 'object', null, { timeout: 30000 });
  const yuklemeMs = Date.now() - bas;
  await p.waitForTimeout(3000);
  await sina('yükleme: sayfa 30 sn içinde açılır, boşta 3 sn hata yok', async () => {
    assert.ok(yuklemeMs < 30000, `yükleme ${yuklemeMs} ms`);
    assert.deepEqual(hata.sayfa, [], hata.sayfa.join(' | ')); assert.deepEqual(hata.konsol, [], hata.konsol.join(' | '));
  });
  await sina('menü: ana ekran görünür, düğmeler yazılı ya da simgeli', async () => {
    const r = await p.evaluate(() => { const ekr = document.querySelector('.screen.active'); const bos = [...(ekr || document).querySelectorAll('button')].filter((x) => x.offsetParent && !x.textContent.trim() && !x.getAttribute('aria-label') && !x.querySelector('img,canvas,svg')); return { id: ekr && ekr.id, bos: bos.length }; });
    assert.ok(r.id, 'etkin ekran yok'); assert.equal(r.bos, 0, `${r.bos} boş düğme`);
  });

  // ---- 2) oyun + rastgele girdi (dokunuş, joystick sürükleme, klavye) ----
  await p.evaluate(() => { startGame(); });
  await p.waitForFunction(() => game.running && game.player, null, { timeout: 15000 });
  const x0 = await p.evaluate(() => [game.player.x, game.player.y, performance.now()]);
  const W = 390, H = 844;
  for (let i = 0; i < 40; i++) {
    const tur = rnd();
    if (tur < 0.45) { // joystick: sol alt çeyrekte sürükle
      const sx = 60 + rnd() * 80, sy = H - 200 + rnd() * 80;
      await p.mouse.move(sx, sy); await p.mouse.down(); await p.mouse.move(sx + (rnd() - 0.5) * 120, sy + (rnd() - 0.5) * 120, { steps: 4 }); await p.waitForTimeout(120 + rnd() * 200); await p.mouse.up();
    } else if (tur < 0.7) { // oyun alanına dokunuş (üst çubuk dışı)
      await p.touchscreen.tap(30 + rnd() * (W - 60), 120 + rnd() * (H - 360));
    } else { // klavye
      const k = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'KeyW', 'KeyA'][Math.floor(rnd() * 7)];
      await p.keyboard.down(k); await p.waitForTimeout(80 + rnd() * 250); await p.keyboard.up(k);
    }
    await p.waitForTimeout(60);
    if (await p.evaluate(() => !game.running || game.paused)) { await p.evaluate(() => { if (game.paused && typeof togglePause === 'function') togglePause(); if (!game.running) startGame(); }); }
  }
  const x1 = await p.evaluate(() => [game.player ? game.player.x : 0, game.player ? game.player.y : 0, performance.now(), game.running]);
  await sina('rastgele girdi (40 eylem): sayfa ve konsol hatası yok', async () => { assert.deepEqual(hata.sayfa, [], hata.sayfa.join(' | ')); assert.deepEqual(hata.konsol, [], hata.konsol.join(' | ')); });
  await sina('oyun döngüsü ilerledi ve oyuncu girdiyle yer değiştirdi', async () => {
    assert.ok(x1[2] > x0[2]); assert.ok(Math.hypot(x1[0] - x0[0], x1[1] - x0[1]) > 20 || !x1[3], `yer değişmedi ${JSON.stringify([x0, x1])}`);
  });
  await ctx.close();

  // ---- 3) yavaş model: her karakter, model gelmeden oyun + yürüyüş ----
  const y = await sayfaAc({ w: 384, h: 711, yavasMs: 3500 });
  await y.p.goto(adres, { waitUntil: 'load' });
  await y.p.waitForFunction(() => typeof startGame === 'function' && typeof CHARACTERS === 'object', null, { timeout: 30000 });
  const sonuc = await y.p.evaluate(async () => {
    const bekle = (ms) => new Promise((c) => setTimeout(c, ms));
    const out = [];
    for (const ck of Object.keys(CHARACTERS)) {
      for (const kos of [0, 1]) {
        if (!COSTUMES[ck] || !COSTUMES[ck][kos]) continue;
        if (game.running) endGame(false);
        save.unlockedChars[ck] = true; save.selectedChar = ck;
        save.selectedCostume = save.selectedCostume || {}; save.selectedCostume[ck] = kos;
        save.unlockedCostumes = save.unlockedCostumes || {}; save.unlockedCostumes[ck] = [...new Set([0, kos, ...(save.unlockedCostumes[ck] || [])])];
        startGame(); game.player.invuln = 1e9; game.spawnTimer = 1e9; game.ghosts = [];
        // NML2: TAK2'den beri bölüm başında yükleme evresi var (game._yukle; oyuncu yürümez). Yavaş makinede 450 ms'nin çoğunu
        // yiyordu; yürüyüş yükleme bitince ölçülür (model gecikmesi 3,5 sn: ölçüm yine model gelmeden yapılır).
        for (let i = 0; i < 60 && game._yukle; i++) await bekle(50);
        const x = game.player.x; game.inputDir.x = 1; game.inputDir.y = 0;
        // NML2: 450 ms oyun zamanı (levelTimer) yürünür; yavaş makinede kareler 50 ms dt tavanında kalınca oyun zamanı duvar
        // saatinden yavaş akar (450 ms duvar saatinde 8-15 px'de kalıyordu). Duvar saati üst sınırı 3 sn.
        const lt0 = game.levelTimer || 0, t0 = performance.now();
        while ((game.levelTimer || 0) - lt0 < 0.45 && performance.now() - t0 < 3000) await bekle(20);
        game.inputDir.x = 0;
        out.push({ ck, kos, yol: Math.round(game.player.x - x), kosuyor: game.running });
      }
    }
    if (game.running) endGame(false);
    return out;
  });
  await y.p.waitForTimeout(4000); // geç gelen modeller yerleşirken de hata çıkmamalı
  await sina(`yavaş model (GLB 3,5 sn gecikmeli, 384×711): ${sonuc.length} karakter-kostüm başlar ve yürür, hata yok`, async () => {
    assert.deepEqual(y.hata.sayfa, [], [...new Set(y.hata.sayfa)].join(' | ')); assert.deepEqual(y.hata.konsol, [], [...new Set(y.hata.konsol)].join(' | '));
    const kalan = sonuc.filter((s) => !(s.yol > 15) || !s.kosuyor);
    assert.deepEqual(kalan, [], 'yürümeyen: ' + JSON.stringify(kalan.slice(0, 4)));
  });
  await y.ctx.close();
} finally {
  await b.close(); sunucu.close();
  for (const s of sonuclar) console.log(s);
  const k = sonuclar.filter((s) => s.startsWith('✗')).length;
  console.log(k ? `KALDI: ${k}` : `TAMAM: ${sonuclar.length} sınama`);
  if (k) process.exitCode = 1;
}
