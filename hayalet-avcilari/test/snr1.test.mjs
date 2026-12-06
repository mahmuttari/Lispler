// Hayalet Avcıları SNR1 (YEREL-TAM A1, harita/obje kod iyileştirmesi): dünya kenarı şeridinin önbellek tuvali dilimlenir.
// Ölçüm (araclar/takilma_olc.mjs --iz, CPU 4×): oyundaki >100 ms görevlerin başında engel önbelleği vardı; en büyük tekil iş
// "sinir" engelleriydi: 14400×60 px tek tuval (bir kerede 22-38 ms, yavaş telefonda ~100-150 ms) ve mobil GPU doku sınırını
// (4096/8192) aşan boy. Artık uzun kenar 2048 px'lik dilimlerdir; dilim ısınmada (adım başına bir dilim) ya da ilk göründüğünde
// kurulur, yalnız görünen dilimler basılır.
// Ölçütler: (a) hiçbir engel önbellek tuvali 2048 px'i aşmaz (klasik ve Dünya Turu); (b) dilimler birleşince eski tek tuvalle
// piksel piksel aynı; (c) en pahalı tek dilim, eski tek tuvalin en çok yarısı kadar sürer; (d) bir karede yalnız görünen dilimler
// basılır; (e) sayfa hatası yok.
// Çalıştırma: node test/snr1.test.mjs   (Playwright + Chromium; ağ gerekmez)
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
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(() => {
    localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(`http://127.0.0.1:${sunucu.address().port}/index.html`, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof engelResmiTam === 'function', null, { timeout: 30000 });
  await p.waitForTimeout(2500);

  const r = await p.evaluate(async () => {
    const out = { enBuyuk: [0, ''], sinir: [], esit: [], tek: [], dilim: [], gorunen: null };
    const tara = (ad) => {
      for (const l of [game.walls, game.waters, game.spikes, game.lavas]) for (const o of l) {
        if (!o.bicim) continue;
        const R = engelResmi(o); if (!R) continue;
        if (R.parcali) {
          out.sinir.push(`${ad}:${o.tur}:${R.gw}x${R.gh}`);
          // dilimleri kur ve boylarını ölç
          const tam = engelResmiTam(o);
          for (const c of R.parcalar.values()) if (c) { const m = Math.max(c.width, c.height); if (m > out.enBuyuk[0]) out.enBuyuk = [m, `${ad}:${o.tur} dilim`]; }
          // (b) eski yol: aynı engelBoya tek tuvale
          const c = document.createElement('canvas'); c.width = R.gw; c.height = R.gh; const cx = c.getContext('2d'); cx.scale(R.s, R.s);
          const t0 = performance.now(); engelBoya(cx, o); cx.getImageData(0, 0, 1, 1); const tekMs = performance.now() - t0;
          const a = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, bb = tam.c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
          // İç piksel (iki tuvalde de tam opak) birebir aynı olmalı; kırpma kenarındaki yarı saydam pikseller büyük tuvalin yazılım,
          // dilimin GPU taramasında birkaç düzey farklı yumuşatılabilir (gözle aynı): onlar ayrıca sayılır.
          let fark = 0, kenar = 0, n = 0;
          for (let i = 0; i < a.length; i += 4) {
            n++; let m = 0; for (let k = 0; k < 4; k++) m = Math.max(m, Math.abs(a[i + k] - bb[i + k]));
            if (m <= 2) continue;
            if (a[i + 3] === 255 && bb[i + 3] === 255) fark++; else kenar++;
          }
          out.esit.push([`${ad}:${R.yatay ? 'yatay' : 'dikey'} ${R.gw}x${R.gh}`, fark, +(100 * kenar / n).toFixed(2), n]);
          // (c) tek dilimin süresi (yeniden kurulur)
          let enDilim = 0;
          for (const i of [...R.parcalar.keys()]) { R.parcalar.delete(i); const t = performance.now(); const d = ENGEL_TEST.sinirParca(o, R, i); if (d) d.getContext('2d').getImageData(0, 0, 1, 1); enDilim = Math.max(enDilim, performance.now() - t); }
          out.tek.push(+tekMs.toFixed(1)); out.dilim.push(+enDilim.toFixed(1));
        } else {
          const m = Math.max(R.c.width, R.c.height); if (m > out.enBuyuk[0]) out.enBuyuk = [m, `${ad}:${o.tur} ${R.c.width}x${R.c.height}`];
        }
      }
    };
    startGame(); await new Promise((res) => setTimeout(res, 1500)); game.paused = true; tara('klasik');
    // (d) bir karede basılan dilimler: kamera dünyanın ortasında, dilimler boşaltılmış
    const sinirlar = game.walls.filter((o) => o.tur === 'sinir' && engelResmi(o) && engelResmi(o).parcali);
    for (const o of sinirlar) engelResmi(o).parcalar.clear();
    game.camera.x = game.worldW / 2 - game.W / 2; game.camera.y = 0;
    const c = document.createElement('canvas'); c.width = game.W * 2; c.height = game.H * 2; const cx = c.getContext('2d'); cx.scale(2, 2); cx.translate(-game.camera.x, -game.camera.y);
    const ust = sinirlar.find((o) => engelResmi(o).yatay && o.y < game.worldH / 2);
    if (ust) { ENGEL_TEST.resimCiz(cx, ust); out.gorunen = { kurulan: engelResmi(ust).parcalar.size, toplam: Math.ceil(engelResmi(ust).gw / 2048), gorunurDunya: game.W }; }
    endGame(false);
    startGame({ tur: true, ulke: ulkeKodla('KE').sira }); await new Promise((res) => setTimeout(res, 1500)); game.paused = true; tara('tur-KE');
    endGame(false);
    return out;
  });
  sina(`(a) engel önbellek tuvalleri en çok 2048 px (en büyük ${r.enBuyuk[0]} px: ${r.enBuyuk[1]}; dilimli şerit: ${r.sinir.length})`, () => {
    assert.ok(r.sinir.length >= 2, JSON.stringify(r.sinir)); assert.ok(r.enBuyuk[0] <= 2048, JSON.stringify(r.enBuyuk));
  });
  sina(`(b) dilimler birleşince eski tek tuvalle aynı: iç piksel farkı ≤ yüz binde 1 (dilim dikişinde süzgeç), kenar yumuşatması ≤ %2 (${r.esit.map((e) => `${e[0]} iç ${e[1]}, kenar %${e[2]}`).join('; ')})`, () => {
    for (const e of r.esit) { assert.ok(e[1] <= e[3] * 1e-5, JSON.stringify(e)); assert.ok(e[2] <= 2, JSON.stringify(e)); }
  });
  const tekEn = Math.max(...r.tek), dilimEn = Math.max(...r.dilim);
  sina(`(c) en pahalı dilim ${dilimEn} ms, eski tek tuval ${tekEn} ms (en çok yarısı)`, () => { assert.ok(dilimEn <= tekEn * 0.5 + 1, `${dilimEn} / ${tekEn}`); });
  sina(`(d) bir karede yalnız görünen dilimler kurulur (${r.gorunen && r.gorunen.kurulan}/${r.gorunen && r.gorunen.toplam})`, () => {
    assert.ok(r.gorunen, 'üst kenar şeridi yok'); assert.ok(r.gorunen.kurulan >= 1 && r.gorunen.kurulan <= 3, JSON.stringify(r.gorunen));
  });
  sina('(e) sayfa hatası yok', () => { assert.deepEqual(hatalar, []); });
} catch (e) {
  sonuclar.push(`✗ akış yarıda kaldı: ${e.message.split('\n')[0]}`);
} finally {
  await b.close(); sunucu.close();
}
sonuclar.forEach((s) => console.log(s));
const kalan = sonuclar.filter((s) => s.startsWith('✗'));
assert.equal(kalan.length, 0, `${kalan.length} sınama başarısız`);
console.log(`TAMAM: ${sonuclar.length} sınama`);
