// Hayalet Avcıları ATK1 (YEREL-TAM D4): "atış toplarının kuyruğu gidiş yönünün tersine döner ve ışıltı bırakır". Eskiden yalnız
// büyü topunun kuyruğu vardı; yuvarlanan top ve parabol (balçık) kuyruksuzdu, hiçbirinde ışıltı yoktu. Artık üçü de ortak
// atisKuyruk (www/hayalet-atis.js) ile çizilir.
// Ölçütler (her tür için, gerçek mermi adımıyla atisMermiAdim): (a) kuyruk oluşur (≥4 nokta) ve bütün noktaları başın gerisindedir
// (gidiş yönüne izdüşümü < 0; parabolde yatay); (b) yön değişince (top seker, büyü döner) kuyruk birkaç karede yeni yönün tersine
// döner; (c) ekranda kuyruk pikselleri topun gerisinde, önünde kuyruk yok; (d) ışıltı çizilir; az harekette kuyruk ≤3 nokta, ışıltı
// yok; (e) yeni kodda Math.random yok; (f) sayfa hatası yok.
// Çalıştırma: node test/atk1.test.mjs   (Playwright + Chromium; ağ gerekmez)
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

// (e) durağan denetim
const kaynak = fs.readFileSync(path.join(WWW, 'hayalet-atis.js'), 'utf8');
const kuyrukKod = kaynak.slice(kaynak.indexOf('const ATIS_KUYRUK'), kaynak.indexOf('function atisCiz('));
sina('(e) atisKuyruk ve ATIS_KUYRUK\'ta Math.random yok', () => { assert.ok(kuyrukKod.length > 500); assert.ok(!/Math\.random/.test(kuyrukKod)); });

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
  await p.waitForFunction(() => typeof startGame === 'function' && typeof atisKuyruk === 'function', null, { timeout: 30000 });

  const r = await p.evaluate(async () => {
    startGame();
    for (let i = 0; i < 400 && !(game.running && !game._yukle); i++) await new Promise((res) => setTimeout(res, 50));
    game.paused = true; game.bot = null; game.bot2 = null; game.pet = null; game.player.invuln = 1e9;
    const W = 400, H = 300, c = document.createElement('canvas'); c.width = W; c.height = H;
    const cx = c.getContext('2d', { willReadFrequently: true });
    const bas = (p) => p.tur === ATIS_TUR.parabol ? { x: p.x, y: p.y - atisYukseklik(p) - 8 } : { x: p.x, y: p.y };
    const ciz = (p) => {
      const h = bas(p);
      cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, W, H);
      cx.setTransform(1, 0, 0, 1, W / 2 - h.x, H / 2 - h.y);
      if (p.tur === ATIS_TUR.parabol) atisUstCiz(cx); else atisCiz(cx, p);
    };
    // başın gerisi / önü piksel sayısı (topun kendisi: 22 px yarıçap dışı)
    const pikselSay = (ux, uy) => {
      const d = cx.getImageData(0, 0, W, H).data; let geri = 0, ileri = 0;
      for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) {
        if (d[(y * W + x) * 4 + 3] < 20) continue;
        const rx = x - W / 2, ry = y - H / 2; if (Math.hypot(rx, ry) < 22) continue;
        const iz = rx * ux + ry * uy; if (iz < -8) geri++; else if (iz > 8) ileri++;
      }
      return [geri, ileri];
    };
    const out = {};
    const merkez = { x: game.worldW / 2, y: game.worldH / 2 };
    for (const [ad, T] of [['top', 'top'], ['buyu', 'buyu'], ['parabol', 'parabol']]) {
      for (const [yonAd, ux, uy] of [['sag', 1, 0], ['solUst', -0.6, -0.8]]) {
        const g = { x: merkez.x, y: merkez.y };
        game.player.x = g.x + ux * 900; game.player.y = g.y + uy * 900; // büyü topu oyuncuya döner: oyuncu gidiş yönünde
        game.enemyProjectiles = [];
        // duvarsız düzlük: çarpışma ve sekme yalnız sınamanın istediği gibi
        const eskiDuvar = game.walls; game.walls = [];
        atisAt(g, { x: g.x + ux * 300, y: g.y + uy * 300 }, T, performance.now());
        const m = game.enemyProjectiles[0];
        let isilti = 0, now = performance.now();
        const adimAt = (n) => { for (let i = 0; i < n; i++) { now += 1000 / 60; atisMermiAdim(m, 1 / 60, now); ciz(m); } };
        adimAt(ad === 'parabol' ? 24 : 30);
        const h = bas(m), iz = m._izK || [];
        const yonX = ad === 'parabol' ? Math.sign(ux) : m.vx, yonY = ad === 'parabol' ? 0 : m.vy, yl = Math.hypot(yonX, yonY) || 1;
        const izdusum = iz.slice(0, -1).map((q) => +(((q.x - h.x) * yonX + (q.y - h.y) * yonY) / yl).toFixed(1));
        const pk = pikselSay(yonX / yl, yonY / yl);
        isilti = atisKuyruk(cx, m, h.x, h.y, ATIS_KUYRUK[ad]);
        const sonuc = { nokta: iz.length, izdusum: Math.max(...izdusum), piksel: pk, isilti };
        // (b) yön değişimi: top ve büyüde hız ters çevrilir (seke / dönüş), kuyruk yeni yönün tersine döner
        if (ad !== 'parabol') {
          if (ad === 'buyu') { game.player.x = m.x - ux * 900; game.player.y = m.y - uy * 900; }
          m.vx = -m.vx; m.vy = -m.vy;
          adimAt(ad === 'buyu' ? 45 : 20);
          const h2 = bas(m), iz2 = m._izK, l2 = Math.hypot(m.vx, m.vy) || 1;
          sonuc.donus = Math.max(...iz2.slice(0, -1).map((q) => ((q.x - h2.x) * m.vx + (q.y - h2.y) * m.vy) / l2));
          sonuc.donus = +sonuc.donus.toFixed(1);
        }
        out[`${ad}-${yonAd}`] = sonuc;
        game.walls = eskiDuvar;
      }
    }
    // (d) az hareket: kısa kuyruk, ışıltı yok
    const eskiAz = window.aeAzHareket; window.aeAzHareket = () => true;
    game.enemyProjectiles = []; const eskiDuvar = game.walls; game.walls = [];
    atisAt(merkez, { x: merkez.x + 300, y: merkez.y }, 'top', performance.now());
    const m = game.enemyProjectiles[0]; let isi = 0;
    for (let i = 0; i < 30; i++) { atisMermiAdim(m, 1 / 60, performance.now()); isi += atisKuyruk(cx, m, m.x, m.y, ATIS_KUYRUK.top); }
    out.az = { nokta: m._izK.length, isilti: isi };
    window.aeAzHareket = eskiAz; game.walls = eskiDuvar; game.enemyProjectiles = [];
    endGame(false);
    return out;
  });
  const turler = Object.keys(r).filter((k) => k !== 'az');
  sina(`(a) üç türde kuyruk oluşur ve bütün noktaları başın gerisinde (${turler.map((k) => `${k}: ${r[k].nokta} nokta, en ileri ${r[k].izdusum}`).join('; ')})`, () => {
    for (const k of turler) { assert.ok(r[k].nokta >= 4, `${k}: ${r[k].nokta}`); assert.ok(r[k].izdusum < 0, `${k}: ${r[k].izdusum}`); }
  });
  sina(`(b) yön değişince kuyruk yeni yönün tersine döner (${turler.filter((k) => 'donus' in r[k]).map((k) => `${k}: ${r[k].donus}`).join('; ')})`, () => {
    const d = turler.filter((k) => 'donus' in r[k]); assert.ok(d.length === 4);
    for (const k of d) assert.ok(r[k].donus < 0, `${k}: ${r[k].donus}`);
  });
  sina(`(c) ekranda kuyruk topun gerisinde, önünde değil (geri/ileri piksel: ${turler.map((k) => `${k} ${r[k].piksel.join('/')}`).join('; ')})`, () => {
    for (const k of turler) { const [g, i] = r[k].piksel; assert.ok(g >= 40, `${k}: geri ${g}`); assert.ok(i <= g * 0.15, `${k}: ${g}/${i}`); }
  });
  sina(`(d) ışıltı çizilir (${turler.map((k) => `${k} ${r[k].isilti}`).join(', ')}); az harekette ${r.az.nokta} nokta, ${r.az.isilti} ışıltı`, () => {
    for (const k of turler) assert.ok(r[k].isilti >= 1, k);
    assert.ok(r.az.nokta <= 3); assert.equal(r.az.isilti, 0);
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
