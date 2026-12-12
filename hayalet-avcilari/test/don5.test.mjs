// Hayalet Avcıları DON5 (YEREL-TAM E8 [AÇIK]: "Ülkelere özgü hareketli harita donatılarını artıralım"): bölge başına donatı
// 2-4'ten 3-5'e çıktı (ULKE_DONATI_BOLGE_ADET, www/ulke-canli-donati.js). Yeni resim yok (çeşit artışı ChatGPT ister); yerleşim
// kuralları (koridor, yuva, geçit, su, binme) aynı, don3 bunları sınar.
// Ölçütler (51 ülke, ülke bölümü): (a) bölge başına ortalama ≥ 3 ve eski [2,4] ayarından en az %25 fazla; (b) hiçbir bölge 2'nin
// altında değil; (c) donatılar birbirine binmez ve engellere girmez; (d) yerleşim süresi (ulkeDonatiKur) harita başına ortalama
// ≤ 12 ms ya da eski ayarın en çok 2,5 katı (bölüm geçişi takılmasın); (e) aynı ülke iki kurulumda aynı yerleşim; (f) sayfa hatası yok.
// Çalıştırma: node test/don5.test.mjs   (Playwright + Chromium; ağ gerekmez)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.m4a': 'audio/mp4' };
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
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(() => {
    localStorage.setItem('hayaletAvcilariDil', 'tr');
    localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof yolculukHaritaKur === 'function' && typeof ulkeDonatiKur === 'function');
  await p.evaluate(() => {
    window.__kur = (level = 1, tur = null) => {
      if (game.running) endGame(false);
      online.mode = null;
      startGame(tur ? { tur: true, ulke: ulkeKodla(tur).sira } : undefined);
      game.paused = true; game.ghosts = []; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9;
      game.player.invuln = 1e9; game.player.dead = false; game.player.dusus = null;
      game.level = tur ? ulkeKodla(tur).sira : level; buildWalls(); buildWaters(); buildHazards();
      game.ghosts = []; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9;
      return game;
    };
  });

  const kodlar = await p.evaluate(() => ULKELER.map((u) => u.kod));
  const olc = (adet) => p.evaluate(({ kodlar, adet }) => {
    const eski = ULKE_DONATI_BOLGE_ADET.slice(); ULKE_DONATI_BOLGE_ADET[0] = adet[0]; ULKE_DONATI_BOLGE_ADET[1] = adet[1];
    const asil = window.ulkeDonatiKur; let ms = 0, n = 0;
    window.ulkeDonatiKur = function () { const t = performance.now(); const r = asil.apply(this, arguments); ms += performance.now() - t; n++; return r; };
    const out = { bolgeler: [], sorun: [], imza: {} };
    const ac = (a, c, pay) => a.x < c.x + c.w + pay && a.x + a.w + pay > c.x && a.y < c.y + c.h + pay && a.y + a.h + pay > c.y;
    try {
      for (const k of kodlar) {
        __kur(1, k);
        const L = game._ulkeDonatilar || [], say = {};
        for (const q of L) say[q.bolge] = (say[q.bolge] || 0) + 1;
        for (let z = 1; z <= YOLCULUK_AYAR.zoneCount; z++) out.bolgeler.push(say[z] || 0);
        for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) if (ac(L[i].kutu, L[j].kutu, 0)) out.sorun.push(`${k} üst üste`);
        for (const q of L) if ([game.walls, game.waters, game.spikes, game.lavas].some((a) => a.some((o) => ac(q.kutu, o, 0)))) out.sorun.push(`${k} engel`);
        out.imza[k] = L.map((q) => `${q.n}:${Math.round(q.x)},${Math.round(q.y)}`).join(';');
      }
      if (game.running) endGame(false);
    } finally { window.ulkeDonatiKur = asil; ULKE_DONATI_BOLGE_ADET[0] = eski[0]; ULKE_DONATI_BOLGE_ADET[1] = eski[1]; }
    out.ms = n ? ms / n : 0; out.n = n;
    return out;
  }, { kodlar, adet });
  const simdi = await p.evaluate(() => ULKE_DONATI_BOLGE_ADET.slice());
  await olc([2, 4]); // ısınma (JIT, resim boyları)
  const eski = await olc([2, 4]);
  const yeni = await olc(simdi);
  const yeni2 = await olc(simdi);
  const ort = (a) => a.reduce((s, x) => s + x, 0) / a.length;
  const oE = ort(eski.bolgeler), oY = ort(yeni.bolgeler);
  sina(`(a) bölge başına ortalama ${oE.toFixed(2)} → ${oY.toFixed(2)} (ayar ${JSON.stringify(simdi)}, ${yeni.bolgeler.length} bölge)`, () => {
    assert.ok(oY >= 3, String(oY)); assert.ok(oY >= oE * 1.25, `${oY} / ${oE}`);
  });
  sina(`(b) en az ${Math.min(...yeni.bolgeler)} donatı (hiçbir bölge 2'nin altında değil)`, () => { assert.ok(Math.min(...yeni.bolgeler) >= 2); });
  sina(`(c) üst üste / engel sorunu yok (${yeni.sorun.length})`, () => { assert.deepEqual(yeni.sorun, []); });
  sina(`(d) yerleşim süresi harita başına ${eski.ms.toFixed(1)} → ${yeni.ms.toFixed(1)} ms (${yeni.n} harita)`, () => {
    assert.ok(yeni.ms <= 12 || yeni.ms <= eski.ms * 2.5, `${yeni.ms} / ${eski.ms}`);
  });
  sina('(e) aynı ülke iki kurulumda aynı yerleşim', () => { for (const k of kodlar) assert.equal(yeni.imza[k], yeni2.imza[k], k); });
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
