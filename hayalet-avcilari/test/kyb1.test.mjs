// Hayalet Avcıları: KYB1 — köprü ile ana yollar tam karşılıklı bağlanır (Bölüm 4 ekran görüntüsü).
// Kural: gelen yol köprüye eksen boyunca düz gelip köprü resminin sol ucunun içinde biter,
// giden yol sağ uçtan başlayıp ~100 birim eksende düz gider; yol köprüye yandan yanaşmaz, uçlar yolsuz kalmaz.
// KYB2: eksen geçit cy'si değil GÜVERTE MERKEZİDİR (cy + 30 − kemer/2: resmin ayak çizgisi; KOPRU_RESIM tablosundan
// testte bağımsız hesaplanır). Köprü ucunun 10 birim dışında yol bandı hem güverte merkezini hem kutu yüksekliğinin
// %80 çizgisini (alt kulelerin ışıklı kapısı / kule tabanı) kapsar; kapsama 6 birim payla sınanır.
// Çalıştırma: node test/kyb1.test.mjs   (Playwright + Chromium; ağ ve Firebase gerekmez)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg' };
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
    localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof zeminKatmaniKur === 'function' && typeof ulkeKodla === 'function');
  await p.evaluate(() => {
    window.__kur = (haritaNo) => {
      if (game.running) endGame(false);
      online.mode = null;
      if (typeof haritaNo === 'number') {
        startGame(); game.level = haritaNo;
        buildWalls(); buildWaters(); buildHazards();
      } else {
        startGame({ tur: true, ulke: ulkeKodla(haritaNo).sira });
      }
      zeminKatmaniKur();
      game.paused = true;
      game.ghosts = []; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9;
      return game;
    };
    // Her köprü için gelen/giden ana yolun ucundaki örnekleri ölç
    window.__kopruOlc = (haritaNo) => {
      const g0 = __kur(haritaNo);
      const d = g0._yolculukDuzen, yollar = g0._zeminKatmani.yollar.filter((y) => !y.patika && !y.dongu);
      const ak = yolculukKopruTabloAnahtari();
      return d.zones.map((z, i) => {
        const g = z.gate, K = yolculukKopruKutu(ak, (g.x0 + g.x1) / 2, g.cy);
        const gel = (yollar[i] && yollar[i].ornekler) || [], gid = (yollar[i + 1] && yollar[i + 1].ornekler) || [];
        const v = KOPRU_RESIM[ak], s = Math.min(1.2, Math.max(1, 46 / ((v[2] - v[1]) * v[0]))), hh = v[0] * s;
        const yc = g.cy + 30 - v[3] / 2; // güverte merkezi
        const y80 = yc - ((v[1] + v[2]) / 2) * hh + 0.8 * hh; // kutu üstü + %80 yükseklik
        const bant = (liste, x) => { // x'teki yol bandı [üst, alt]
          for (let j = 0; j + 1 < liste.length; j++) {
            const a = liste[j], c = liste[j + 1];
            if ((a.x - x) * (c.x - x) <= 0 && a.x !== c.x) { const t = (x - a.x) / (c.x - a.x); const y = a.y + (c.y - a.y) * t, w = a.w + (c.w - a.w) * t; return [y - 32 * w, y + 32 * w]; }
          }
          return null;
        };
        return { i, cy: yc, y80, bantGel: bant(gel, K.x - 10), bantGid: bant(gid, K.x + K.w + 10), K: { x: K.x, w: K.w }, gel: gel.map((o) => ({ x: o.x, y: o.y, w: o.w })), gid: gid.map((o) => ({ x: o.x, y: o.y, w: o.w })) };
      });
    };
  });

  const haritalar = [1, 2, 3, 4, 5, 6, 'TR', 'JP', 'BR'];
  for (const h of haritalar) {
    const ad = typeof h === 'number' ? `bölüm ${h}` : `Dünya Turu ${h}`;
    const kopruler = await p.evaluate((x) => __kopruOlc(x), h);
    sina(`${ad}: 6 köprü ölçüldü`, () => assert.equal(kopruler.length, 6));
    for (const k of kopruler) {
      const { K, cy } = k;
      sina(`${ad} köprü ${k.i + 1}: gelen yol köprü eksenine düz gelir, sol uca girer`, () => {
        assert.ok(k.gel.length > 1, 'gelen yol yok');
        const son = k.gel[k.gel.length - 1];
        assert.ok(son.x >= K.x - 5 && son.x <= K.x + 0.2 * K.w, `son x=${son.x.toFixed(0)} (K.x=${K.x.toFixed(0)}, w=${K.w.toFixed(0)})`);
        const bant = k.gel.filter((o) => o.x >= K.x - 100 && o.x <= K.x + 0.2 * K.w);
        assert.ok(bant.length >= 3, `bantta ${bant.length} örnek`);
        const sapma = Math.max(...bant.map((o) => Math.abs(o.y - cy)));
        assert.ok(sapma <= 10, `eksenden sapma ${sapma.toFixed(1)}`);
      });
      sina(`${ad} köprü ${k.i + 1}: giden yol sağ uçtan başlar, eksende düz gider`, () => {
        assert.ok(k.gid.length > 1, 'giden yol yok');
        const ilk = k.gid[0];
        assert.ok(ilk.x >= K.x + 0.8 * K.w && ilk.x <= K.x + K.w + 5, `ilk x=${ilk.x.toFixed(0)} (K.x=${K.x.toFixed(0)}, w=${K.w.toFixed(0)})`);
        const bant = k.gid.filter((o) => o.x >= K.x + 0.8 * K.w && o.x <= K.x + K.w + 100);
        assert.ok(bant.length >= 3, `bantta ${bant.length} örnek`);
        const sapma = Math.max(...bant.map((o) => Math.abs(o.y - cy)));
        assert.ok(sapma <= 10, `eksenden sapma ${sapma.toFixed(1)}`);
      });
      sina(`${ad} köprü ${k.i + 1}: köprü ucunun 10 birim dışında yol bandı güverte merkezini ve %80 çizgisini kapsar`, () => {
        for (const [yon, bant] of [['gelen', k.bantGel], ['giden', k.bantGid]]) {
          assert.ok(bant, `${yon} yol bandı yok`);
          assert.ok(bant[0] <= cy + 6 && bant[1] >= cy - 6, `${yon}: güverte merkezi ${cy.toFixed(0)} bantta değil [${bant.map((q) => q.toFixed(0))}]`);
          assert.ok(bant[1] >= k.y80 - 6, `${yon}: %80 çizgisi ${k.y80.toFixed(0)} bantta değil [${bant.map((q) => q.toFixed(0))}]`);
        }
      });
    }
  }
  sina('sayfa hatası yok', () => { assert.deepEqual(hatalar, []); });
} catch (e) {
  sonuclar.push(`✗ akış yarıda kaldı: ${e.message.split('\n')[0]}`);
} finally {
  await b.close();
  sunucu.close();
}
sonuclar.forEach((s) => console.log(s));
const kalan = sonuclar.filter((s) => s.startsWith('✗'));
assert.equal(kalan.length, 0, `${kalan.length} sınama başarısız`);
console.log(`TAMAM: ${sonuclar.length} sınama`);
