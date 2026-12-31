// Hayalet Avcıları C4 (YEREL-TAM C4 [DOĞRULA]): "Pet ile bot üst üste gezmez; hayaletler petlere de vurur; bütün petlerin 5 canı
// var. Timsah ve pet modelleri yeni." — çalışan oyunda denetim. Kod: www/game.js botPetAyir (her karede updateBot/petGuncelle'den
// sonra), www/pet.js petDarbeleri/petHasar, www/hayvan-3d.js (Meshy 3B pet ve timsah).
// Ölçütler: (a) her pet türünün canı 5, oyunda game.pet.can = maxCan = 5; (b) aynı noktaya konan bot ile pet botPetAyir'den sonra
// ayrılır (uzaklık ≥ b.r + p.r); (c) oyun akarken (kedi, köpek, kuş; 8 sn) bot ile petin gövdeleri karelerin en çok %5'inde değer;
// (d) pete değen hayalet canını 1, patron 2 düşürür; düşman mermisi de vurur; can bitince pet bayılır; (e) üç pet ve timsah
// Meshy 3B modelle çizilir (Hayvan3D.pet / timsah true döner); (f) sayfa hatası yok.
// Çalıştırma: node test/c4.test.mjs   (Playwright + Chromium; ağ gerekmez)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4', '.glb': 'model/gltf-binary', '.ogg': 'audio/ogg' };
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const sonuclar = [];
function sina(ad, fn) { try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); } }

const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
const hatalar = [];
try {
  const p = await b.newPage({ viewport: { width: 900, height: 500 }, deviceScaleFactor: 1 });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(() => {
    localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(`http://127.0.0.1:${sunucu.address().port}/index.html`, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof botPetAyir === 'function' && window.Hayvan3D && window.Hayvan3D.hazir, null, { timeout: 30000 });

  const r = await p.evaluate(async () => {
    const bekle = (ms) => new Promise((res) => setTimeout(res, ms));
    const out = { canlar: {}, oyunCan: {}, ayrilma: {}, ust: {}, hasar: {}, model: {} };
    for (const k of Object.keys(PETLER)) out.canlar[k] = PETLER[k].can;
    save.ownedPets = save.ownedPets || {};
    for (const tur of Object.keys(PETLER)) {
      save.ownedPets[tur] = true; save.pet = tur;
      startGame();
      for (let i = 0; i < 400 && !(game.running && !game._yukle); i++) await bekle(50);
      const pt = game.pet, bt = game.bot;
      out.oyunCan[tur] = pt ? [pt.can, pt.maxCan] : null;
      if (!pt || !bt) { out.ayrilma[tur] = 'pet ya da bot yok'; endGame(false); continue; }
      // (b) aynı noktaya koy, botPetAyir birkaç kare
      pt.saldiriyor = false; bt.x = pt.x + 0.5; bt.y = pt.y;
      for (let i = 0; i < 12; i++) botPetAyir();
      out.ayrilma[tur] = [+Math.hypot(pt.x - bt.x, pt.y - bt.y).toFixed(1), bt.r + pt.r];
      // (c) oyun akarken üst üste kare oranı (hayaletler temizlenir ki pet saldırıya kilitlenmesin; bot ve pet oyuncuyu izler)
      game.player.invuln = 1e9; let n = 0, ust = 0; const t0 = performance.now();
      while (performance.now() - t0 < 8000) {
        await new Promise((res) => requestAnimationFrame(res));
        if (game.pet.baygin > 0) continue;
        n++; if (Math.hypot(game.pet.x - game.bot.x, game.pet.y - game.bot.y) < game.bot.r + game.pet.r) ust++;
        // oyuncuyu sağa sola yürüt: bot ve pet peşinden gelip yan yana gezer
        const faz = Math.floor((performance.now() - t0) / 1500) % 2;
        keys['d'] = faz === 0; keys['a'] = faz === 1;
      }
      keys['d'] = keys['a'] = false;
      out.ust[tur] = [ust, n];
      // (d) hayalet ve mermi hasarı
      game.paused = true;
      const P = game.pet; P.koruma = 0; P.baygin = 0; P.can = P.maxCan;
      const sahte = { x: P.x, y: P.y, r: 20, frozenUntil: 0 };
      const eskiG = game.ghosts; game.ghosts = [sahte];
      petDarbeleri(performance.now()); const h1 = P.can;
      P.koruma = 0; sahte.isBoss = true; petDarbeleri(performance.now()); const h2 = P.can;
      game.ghosts = []; P.koruma = 0; game.enemyProjectiles = [{ x: P.x, y: P.y }];
      petDarbeleri(performance.now()); const h3 = P.can, mermiKalan = game.enemyProjectiles.length;
      P.koruma = 0; P.can = 1; game.ghosts = [sahte]; sahte.isBoss = false; petDarbeleri(performance.now());
      out.hasar[tur] = { tek: 5 - h1, patron: h1 - h2, mermi: h2 - h3, mermiKalan, baygin: P.baygin > 0 };
      game.ghosts = eskiG;
      // (e) 3B model
      const c = document.createElement('canvas'); c.width = 200; c.height = 200; const cx = c.getContext('2d');
      cx.translate(100, 120); let ok = false;
      for (let i = 0; i < 100 && !ok; i++) { ok = window.Hayvan3D.pet(cx, tur, 1, { yurume: 0, saldiri: 0, kanat: 0 }); if (!ok) await bekle(50); }
      out.model[tur] = ok;
      endGame(false);
    }
    const c = document.createElement('canvas'); c.width = 300; c.height = 300; const cx = c.getContext('2d'); let ok = false;
    for (let i = 0; i < 200 && !ok; i++) { ok = window.Hayvan3D.timsah(cx, 150, 150, 0, { adim: 0, agiz: 0, atil: 0 }); if (!ok) await bekle(50); }
    out.model.timsah = ok;
    return out;
  });
  sina(`(a) bütün petlerin canı 5 (${JSON.stringify(r.canlar)}; oyunda ${JSON.stringify(r.oyunCan)})`, () => {
    for (const [k, v] of Object.entries(r.canlar)) assert.equal(v, 5, k);
    for (const [k, v] of Object.entries(r.oyunCan)) assert.deepEqual(v, [5, 5], k);
  });
  sina(`(b) aynı noktadaki bot ile pet ayrılır (${JSON.stringify(r.ayrilma)})`, () => {
    for (const [k, v] of Object.entries(r.ayrilma)) { assert.ok(Array.isArray(v), `${k}: ${v}`); assert.ok(v[0] >= v[1] - 0.5, `${k}: ${v}`); }
  });
  sina(`(c) oyun akarken bot ile pet gövdeleri karelerin en çok %5'inde değer (${JSON.stringify(r.ust)})`, () => {
    for (const [k, [u, n]] of Object.entries(r.ust)) { assert.ok(n > 100, `${k}: ${n} kare`); assert.ok(u <= n * 0.05, `${k}: ${u}/${n}`); }
  });
  sina(`(d) hayalet 1, patron 2, mermi 1 can düşürür; mermi silinir; can bitince bayılır (${JSON.stringify(r.hasar)})`, () => {
    for (const [k, h] of Object.entries(r.hasar)) assert.deepEqual(h, { tek: 1, patron: 2, mermi: 1, mermiKalan: 0, baygin: true }, k);
  });
  sina(`(e) petler ve timsah Meshy 3B modelle çizilir (${JSON.stringify(r.model)})`, () => {
    for (const k of ['kedi', 'kopek', 'kus', 'timsah']) assert.equal(r.model[k], true, k);
  });
  sina('(f) sayfa hatası yok', () => { assert.deepEqual(hatalar, []); });
} catch (e) {
  sonuclar.push(`✗ akış yarıda kaldı: ${e.message.split('\n')[0]}`);
} finally {
  await b.close(); sunucu.close();
}
sonuclar.forEach((s) => console.log(s));
const kalan = sonuclar.filter((s) => s.startsWith('✗'));
assert.equal(kalan.length, 0, `${kalan.length} sınama başarısız`);
console.log(`TAMAM: ${sonuclar.length} sınama`);
