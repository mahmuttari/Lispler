// Hayalet Avcıları — UCS1 Dünya Turu geçişi: dünya haritasında uçak ve dikilen bayraklar (kullanıcı, 14 Aralık 2026: "Ülkeden
// ülkeye geçişleri bir dünya haritası üzerinden uçan uçakla yaptır, her gidilen ülkeye bir bayrak diktir, gerçek dünya haritası
// olsun, görselleri GPT yapsın."). Sınanan: (1) 51 ülkenin hepsinin konumu var, tur-dunya ve tur-bayrak listede ve diskte;
// (2) süre kısa sekmede ≥ 2,6 sn, okyanus aşırıda ≤ 4 sn; (3) yol büyük çember, iki ucu başkentlerde; (4) geçişte harita perdesi
// açılır, tuval boyanır, süre dolunca perde kapanır ve bitince() bir kez çağrılır; (5) harita resmi yoksa eski perde;
// (6) sayfa hatası yok. Ekran görüntüleri test/ekran/ucs1-*.png. Çalıştırma: node test/ucs1.test.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const WWW = path.join(KOK, 'www');
const EKRAN = path.join(KOK, 'test', 'ekran'); fs.mkdirSync(EKRAN, { recursive: true });
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4', '.glb': 'model/gltf-binary' };
const sonuclar = []; let basarisiz = 0;
async function sina(ad, fn) { try { await fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { basarisiz++; sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); } }
const sunucu = http.createServer((q, r) => {
  const yol = decodeURIComponent(new URL(q.url, 'http://x').pathname);
  const f = path.join(WWW, yol.replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const hatalar = [];
async function sayfa(gen, yuk, haritasiz) {
  const p = await b.newPage({ viewport: { width: gen, height: yuk }, deviceScaleFactor: 1, locale: 'tr-TR' });
  p.on('pageerror', (e) => hatalar.push(e.stack || e.message));
  await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  if (haritasiz) await p.route(/tur-dunya\.webp/, (r) => r.abort());
  await p.goto(`http://127.0.0.1:${sunucu.address().port}/index.html`, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof ucakGecisi === 'function' && typeof turUcusHazir === 'function');
  await p.waitForTimeout(2500);
  // İlk 20 ülke damgalı (bayraklar görünsün)
  await p.evaluate(() => { const k = turKaydi(); for (let i = 1; i <= 20; i++) k.damgalar[ulkeSirada(i).kod] = Date.now(); for (const kod of ['RU', 'JP', 'CN', 'KR']) k.damgalar[kod] = Date.now(); });
  return p;
}

const liste = fs.readFileSync(path.join(WWW, 'gorsel', 'liste.js'), 'utf8');
await sina('liste ve disk: tur-dunya 1536×768, tur-bayrak', () => {
  assert.match(liste, /"tur-dunya": \[ 1536, 768 \]/);
  assert.match(liste, /"tur-bayrak": \[ \d+, 192 \]/);
  for (const k of ['tur-dunya', 'tur-bayrak', 'tur-ucak-ust']) assert.ok(fs.existsSync(path.join(WWW, 'gorsel', k + '.webp')), k);
});

const p = await sayfa(1280, 800);
await sina('51 ülkenin konumu var, süreler 2,6–4 sn', async () => {
  const r = await p.evaluate(() => ({
    eksik: ULKELER.filter((u) => !ULKE_KONUM[u.kod]).map((u) => u.kod),
    sureler: ULKELER.slice(0, -1).map((u, i) => turUcusSuresi(u.kod, ULKELER[i + 1].kod)),
    kisa: turUcusSuresi('GB', 'FR'), uzun: turUcusSuresi('RU', 'CA'),
  }));
  assert.deepEqual(r.eksik, []);
  assert.ok(Math.min(...r.sureler) >= 2600 && Math.max(...r.sureler) <= 4000, JSON.stringify(r.sureler));
  assert.ok(r.kisa < 2900 && r.uzun > 3400, `${r.kisa} ${r.uzun}`);
});
await sina('yol büyük çember: uçlar başkentlerde, RU→CA kuzeye kıvrılır', async () => {
  const r = await p.evaluate(() => {
    const y = turUcusYolu('RU', 'CA', 1536, 768), a = turKonumXY('RU', 1536, 768), c = turKonumXY('CA', 1536, 768);
    return { bas: Math.hypot(y[0].x - a.x, y[0].y - a.y), son: Math.hypot(y.at(-1).x - c.x, y.at(-1).y - c.y), enKuzey: Math.min(...y.map((q) => q.y)), uclar: Math.min(a.y, c.y) };
  });
  assert.ok(r.bas < 0.01 && r.son < 0.01, JSON.stringify(r));
  assert.ok(r.enKuzey < r.uclar - 30, JSON.stringify(r));
});

for (const [a, c] of [['GB', 'FR'], ['TR', 'UA'], ['ZA', 'MZ'], ['JP', 'RU'], ['RU', 'CA'], ['CO', 'PE']]) {
  await sina(`geçiş ${a}→${c}: harita perdesi, tuval boyalı, süre sonunda kapanır, bitince bir kez`, async () => {
    const sure = await p.evaluate(([a, c]) => {
      window.__bitti = 0; ucakGecisi(ulkeKodla(a), ulkeKodla(c), () => window.__bitti++);
      return turUcusSuresi(a, c);
    }, [a, c]);
    await p.waitForTimeout(sure * 0.45);
    const t0 = Date.now(); // geniş sayfanın tam ekran görüntüsü uçuştan uzun sürüyor: tuvalin kendisi kaydedilir
    const d = await p.evaluate(() => {
      const el = document.getElementById('tur-gecis'), tv = el.querySelector('.tur-ucus-tuval');
      if (!tv) return { acik: el.classList.contains('active'), tuval: false };
      const x = tv.getContext('2d').getImageData(0, 0, tv.width, tv.height).data; let farkli = 0;
      for (let i = 0; i < x.length; i += 400) if (Math.abs(x[i] - 0x17) + Math.abs(x[i + 1] - 0x50) + Math.abs(x[i + 2] - 0x6e) > 30) farkli++;
      const kutu = el.querySelector('.tur-ucus-kutu').getBoundingClientRect();
      return { acik: el.classList.contains('active'), tuval: true, resim: tv.toDataURL('image/png'), farkli, oran: farkli / (x.length / 400), taşma: kutu.right > innerWidth || kutu.bottom > innerHeight };
    });
    const ekranMs = Date.now() - t0;
    if (d.resim) { fs.writeFileSync(path.join(EKRAN, `ucs1-${a}-${c}.png`), Buffer.from(d.resim.split(',')[1], 'base64')); delete d.resim; }
    assert.ok(d.acik && d.tuval, JSON.stringify(d));
    assert.ok(d.oran > 0.3, 'tuval boş: ' + JSON.stringify(d));
    assert.ok(!d.taşma, 'taşma');
    await p.waitForTimeout(Math.max(0, sure * 0.55 - ekranMs) + 400);
    const s = await p.evaluate(() => ({ acik: document.getElementById('tur-gecis').classList.contains('active'), bitti: window.__bitti }));
    assert.deepEqual(s, { acik: false, bitti: 1 });
  });
}
await p.close();

const dar = await sayfa(390, 760);
await sina('telefon dikey 390 px: taşma yok', async () => {
  await dar.evaluate(() => ucakGecisi(ulkeKodla('IN'), ulkeKodla('BD')));
  await dar.waitForTimeout(1600);
  const t = await dar.evaluate(() => { const k = document.querySelector('.tur-ucus-kutu').getBoundingClientRect(); return k.right <= innerWidth && k.bottom <= innerHeight && k.left >= 0; });
  await dar.screenshot({ path: path.join(EKRAN, 'ucs1-dar.png') });
  assert.ok(t);
});
await dar.close();

const yedek = await sayfa(1280, 800, true);
await sina('harita resmi yoksa eski perde', async () => {
  const r = await yedek.evaluate(() => { ucakGecisi(ulkeKodla('FR'), ulkeKodla('IT')); const el = document.getElementById('tur-gecis'); return { hazir: turUcusHazir(ulkeKodla('FR'), ulkeKodla('IT')), eski: !!el.querySelector('.tur-gecis-yol'), yeni: !!el.querySelector('.tur-ucus-tuval') }; });
  assert.deepEqual(r, { hazir: false, eski: true, yeni: false });
});
await yedek.close();

await sina('sayfa hatası yok', () => assert.deepEqual(hatalar, []));
await b.close(); sunucu.close();
console.log(sonuclar.join('\n'));
console.log(basarisiz ? `${basarisiz} sınama başarısız` : 'hepsi geçti');
process.exit(basarisiz ? 1 : 0);
