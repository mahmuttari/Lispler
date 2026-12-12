// Hayalet Avcıları: Dünya Turu müzik sürümleri (iki sürüm / ülke) — muzik.js seçim ve önbellek kuralları.
// Kural: girişte iki sürümden biri çalar; ilk seçim rastgele, aynı ülkeye sonraki girişte diğeri; son çalınan ülke
// başına localStorage'da (depo yoksa da çalışır). Önbellek anahtarı kod + sürüm. Sıradaki ülke önceden çözülürken
// sürüm o anda seçilip saklanır, sonraki başlatma aynı sürümü ve aynı önbellek kaydını kullanır. Eski tek sürümlü
// biçim eskisi gibi çalışır.
// Çalıştırma: node hayalet-avcilari/test/muzik-surum.test.mjs   (Playwright + Chromium; ağ gerekmez)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const WWW = path.join(KOK, 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.ogg': 'audio/ogg' };
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;

const sonuclar = [];
async function sina(ad, fn) {
  try { await fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); }
}

const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--autoplay-policy=no-user-gesture-required'] });
const hatalar = [];
try {
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(() => { window.MUZIK_TAM_KAPALI = true; /* MUZ2: tam parça muz2.test.mjs'te */ localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForTimeout(300);

  // Rotanın ilk iki ülkesi; ses dosyaları gerçek (çözülebilen) dosyalardır, sürümler yalnız adres bakımından ayrılır
  const k = await p.evaluate(() => {
    const kod = [ulkeSirada(1).kod, ulkeSirada(2).kod, ulkeSirada(3).kod];
    const gercek = window.ULKE_MUZIKLERI[kod[0]];
    const tek = gercek.surumler ? gercek.surumler[0] : gercek;
    window.__ham = JSON.parse(JSON.stringify(window.ULKE_MUZIKLERI));
    // kod[0], kod[1]: iki sürümlü (aynı ses, farklı adres: ?s=1, ?s=2); kod[2]: eski tek sürümlü biçim
    const surumlu = () => ({ surumler: [1, 2].map((n) => ({ ...tek, dongu: `${tek.dongu}?s=${n}`, giris: `${tek.giris}?s=${n}` })) });
    window.ULKE_MUZIKLERI[kod[0]] = surumlu();
    window.ULKE_MUZIKLERI[kod[1]] = surumlu();
    window.ULKE_MUZIKLERI[kod[2]] = { ...tek };
    audio.init();
    return kod;
  });
  const [A, B2, C] = k;
  const temiz = () => p.evaluate(() => { localStorage.removeItem('hayaletAvcilariMuzikSurum'); muzik.secili.clear(); muzik.onbellek.clear(); turMuzigiSondur(0); });

  await sina('ardışık girişler: ilk rastgele (1 ya da 2), sonra diğeri, sonra yine ilki', async () => {
    await temiz();
    const d = await p.evaluate((kod) => [muzikSurumSec(kod), muzikSurumSec(kod), muzikSurumSec(kod), muzikSurumSec(kod)], A);
    assert.ok(d[0] === 1 || d[0] === 2, String(d));
    assert.deepEqual(d, [d[0], 3 - d[0], d[0], 3 - d[0]]);
  });
  await sina('ilk seçim rastgele: 40 temiz denemede iki sürüm de görülür', async () => {
    const goruldu = await p.evaluate((kod) => { const s = new Set(); for (let i = 0; i < 40; i++) { localStorage.removeItem('hayaletAvcilariMuzikSurum'); s.add(muzikSurumSec(kod)); } return [...s].sort(); }, A);
    assert.deepEqual(goruldu, [1, 2]);
  });
  await sina('son çalınan ülke başına localStorage\'da; ülkeler birbirini etkilemez', async () => {
    await temiz();
    const r = await p.evaluate(([a, c]) => { const x = muzikSurumSec(a); const y = muzikSurumSec(c); return { x, y, kayit: JSON.parse(localStorage.getItem('hayaletAvcilariMuzikSurum')) }; }, [A, B2]);
    assert.equal(r.kayit[A], r.x); assert.equal(r.kayit[B2], r.y);
    const sonra = await p.evaluate((a) => muzikSurumSec(a), A);
    assert.equal(sonra, 3 - r.x);
  });
  await sina('localStorage okunamaz/yazılamazsa seçim hata atmaz ve geçerli sürüm döner', async () => {
    await temiz();
    const r = await p.evaluate((kod) => {
      const g = Storage.prototype.getItem, s = Storage.prototype.setItem;
      Storage.prototype.getItem = () => { throw new Error('kapalı'); };
      Storage.prototype.setItem = () => { throw new Error('kapalı'); };
      try { return [muzikSurumSec(kod), muzikSurumSec(kod)]; } finally { Storage.prototype.getItem = g; Storage.prototype.setItem = s; }
    }, A);
    assert.ok(r.every((v) => v === 1 || v === 2), String(r));
  });
  await sina('eski tek sürümlü biçim: sürüm 0, önbellek anahtarı yalnız kod', async () => {
    await temiz();
    const r = await p.evaluate((c) => ({ s: muzikSurumSec(c), a: muzikAnahtar(c, muzikSurumSec(c)), n: muzikSurumSayisi(c) }), C);
    assert.deepEqual(r, { s: 0, a: C, n: 0 });
  });

  const bekle = (kod) => p.waitForFunction((x) => { const d = muzikDurumu(); return d.calan && d.kod === x; }, kod, { timeout: 15000, polling: 50 });
  await sina('turMuzigiBaslat sürümlü ülkede sırayla iki sürümü çalar; önbellek anahtarı kod + sürüm', async () => {
    await temiz();
    await p.evaluate((kod) => turMuzigiBaslat(kod, { giris: false }), A);
    await bekle(A);
    const d1 = await p.evaluate(() => ({ ...muzikDurumu(), anahtarlar: [...muzik.onbellek.keys()] }));
    assert.ok(d1.surum === 1 || d1.surum === 2);
    assert.deepEqual(d1.anahtarlar, [`${A}-${d1.surum}`]);
    await p.evaluate(() => turMuzigiSondur(0));
    await p.evaluate((kod) => turMuzigiBaslat(kod, { giris: false }), A);
    await bekle(A);
    const d2 = await p.evaluate(() => ({ ...muzikDurumu(), anahtarlar: [...muzik.onbellek.keys()] }));
    assert.equal(d2.surum, 3 - d1.surum);
    assert.ok(d2.anahtarlar.includes(`${A}-${d2.surum}`));
  });
  await sina('eski biçimli ülke eskisi gibi çalar (sürüm 0, anahtar = kod, teaser ve döngü)', async () => {
    await temiz();
    await p.evaluate((kod) => turMuzigiBaslat(kod), C);
    await bekle(C);
    const d = await p.evaluate(() => ({ ...muzikDurumu(), anahtarlar: [...muzik.onbellek.keys()] }));
    assert.equal(d.surum, 0); assert.deepEqual(d.anahtarlar, [C]); assert.equal(d.calan, 'giris');
  });
  await sina('sıradaki ülke önceden çözülürken sürüm seçilir, saklanır ve başlatmada aynı sürüm + aynı önbellek kaydı kullanılır', async () => {
    await temiz();
    // A başlar; 5 sn sonra sıradaki ülkenin (B2) teaser'ı çözülür
    await p.evaluate((kod) => turMuzigiBaslat(kod, { giris: false }), A);
    await bekle(A);
    await p.waitForFunction((x) => muzik.secili.has(x), B2, { timeout: 9000, polling: 100 });
    const on = await p.evaluate((x) => {
      const s = muzik.secili.get(x);
      const kayit = muzik.onbellek.get(`${x}-${s}`);
      return { s, var: !!(kayit && kayit.giris), soz: (window.__soz = kayit && kayit.giris && kayit.giris.soz) ? true : false, yazili: JSON.parse(localStorage.getItem('hayaletAvcilariMuzikSurum'))[x] };
    }, B2);
    assert.ok(on.var && on.soz, 'ön çözme önbelleğe seçilen sürümün anahtarıyla girmedi');
    assert.equal(on.yazili, on.s);
    await p.evaluate((x) => turMuzigiBaslat(x), B2);
    await bekle(B2);
    const son = await p.evaluate((x) => {
      const d = muzikDurumu(); const kayit = muzik.onbellek.get(`${x}-${d.surum}`);
      return { surum: d.surum, ayni: !!(kayit && kayit.giris && kayit.giris.soz === window.__soz), secili: muzik.secili.has(x), yazili: JSON.parse(localStorage.getItem('hayaletAvcilariMuzikSurum'))[x] };
    }, B2);
    assert.equal(son.surum, on.s);
    assert.ok(son.ayni, 'başlatma önbellekteki aynı çözümü kullanmadı');
    assert.equal(son.secili, false);
    assert.equal(son.yazili, on.s);
  });
  await sina('sürüm bölüm içinde değişmez (döngüye geçişte aynı sürüm)', async () => {
    const d = await p.evaluate(() => muzikDurumu());
    await p.waitForTimeout(600);
    const d2 = await p.evaluate(() => muzikDurumu());
    assert.equal(d2.surum, d.surum);
  });
  await sina('sayfa hatası yok', () => { assert.deepEqual(hatalar, []); });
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
