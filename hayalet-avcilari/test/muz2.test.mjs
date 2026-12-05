// Hayalet Avcıları MUZ2 (5 Aralık 2026, kullanıcı: "Tamamı çalsın"): oyun müziği ~30 sn'lik döngü yerine parçanın tamamını
// çalar. Sürümün tam parçası (ULKE_MUZIKLERI … tam, www/muzik/<KOD>-<n>-tam.ogg) varsa baştan sona akıtılır
// (HTMLAudioElement + createMediaElementSource), biterken 1 sn çapraz geçişle ülkenin öteki sürümüne geçilir (KL'de dört
// sürüm sırayla); dosya yoksa ya da açılmazsa eski yol (giriş + döngü) çalar.
// Sınananlar: (a) TR, MN, KL tam parçayı baştan, tek kaynakla, açılışla çalar; (b) bitişte öteki sürüme geçer, geçişte
// iki kaynak üst üste yalnız ~1 sn kalır, son çalınan sürüm yazılır; KL sırası 2→3; (c) tam parça yoksa eski yola düşer,
// bozuk adres bir daha denenmez; (d) arka plana geçince durur, dönünce kaldığı yerden sürer; (e) ses kapatılınca ya da
// başka müzik başlayınca tam parça durur ve bırakılır; (f) yüklenirken söndürülen parça bozuk sayılmaz; (g) yeni kodda
// Math.random yok; tam parçaların toplamı bütçede; sayfa hatası yok.
// Çalıştırma: node test/muz2.test.mjs   (Playwright + Chromium; ağ gerekmez)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const WWW = path.join(KOK, 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.ogg': 'audio/ogg', '.m4a': 'audio/mp4' };
// Medya öğesi aralık (Range) ister: 206 yanıtı verilmezse Chromium sona atlayamaz
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  const boy = fs.statSync(f).size, tur = TUR[path.extname(f)] || 'application/octet-stream';
  const m = /bytes=(\d*)-(\d*)/.exec(q.headers.range || '');
  if (m) {
    const bas = m[1] ? +m[1] : 0, son = m[2] ? Math.min(+m[2], boy - 1) : boy - 1;
    r.writeHead(206, { 'content-type': tur, 'accept-ranges': 'bytes', 'content-range': `bytes ${bas}-${son}/${boy}`, 'content-length': son - bas + 1 });
    return fs.createReadStream(f, { start: bas, end: son }).pipe(r);
  }
  r.writeHead(200, { 'content-type': tur, 'accept-ranges': 'bytes', 'content-length': boy }); fs.createReadStream(f).pipe(r);
}).listen(0);
const sonuclar = [];
let basarisiz = 0;
async function sina(ad, fn) { try { await fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { basarisiz++; sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); } }

const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--autoplay-policy=no-user-gesture-required'] });
const hatalar = [], uyarilar = [];
try {
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  p.on('pageerror', (e) => hatalar.push(e.message));
  p.on('console', (m) => { if (m.type() === 'warning' && /müziği çalınamadı/.test(m.text())) uyarilar.push(m.text()); });
  await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(`http://127.0.0.1:${sunucu.address().port}/index.html`, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof turMuzigiBaslat === 'function' && typeof muzikTamCal === 'function' && window.ULKE_MUZIKLERI);
  await p.evaluate(() => {
    audio.enabled = true; audio.init();
    window.__surumYaz = (kod, s) => { const v = JSON.parse(localStorage.getItem(MUZIK_SURUM_ANAHTAR) || '{}'); v[kod] = s; localStorage.setItem(MUZIK_SURUM_ANAHTAR, JSON.stringify(v)); };
    window.__sonSurum = (kod) => JSON.parse(localStorage.getItem(MUZIK_SURUM_ANAHTAR) || '{}')[kod];
  });
  const calarken = (kod, enAz = 0.4) => p.waitForFunction(([k, e]) => { const d = muzikDurumu(); return d.calan === 'tam' && d.kod === k && d.tamZaman > e && d.tamSure > 0; }, [kod, enAz], { timeout: 15000, polling: 50 });
  const durum = () => p.evaluate(() => ({ ...muzikDurumu(), kaynakKazanc: muzik.tam ? muzik.tam.kazanc.gain.value : null }));

  // a) TR, MN, KL tam parçayı baştan çalar
  for (const kod of ['TR', 'MN', 'KL']) {
    await sina(`a) ${kod} parçanın tamamını baştan çalar (tek kaynak, açılışla, sürümün -tam.ogg dosyası)`, async () => {
      await p.evaluate((k) => { turMuzigiSondur(0); turMuzigiBaslat(k); }, kod);
      await calarken(kod);
      await p.waitForTimeout(800);
      const d = await durum();
      assert.ok(d.surum >= 1, `sürüm ${d.surum}`);
      assert.equal(d.tam, `muzik/${kod}-${d.surum}-tam.ogg`);
      assert.ok(d.tamSure > 100, `süre ${d.tamSure}`);
      assert.ok(d.tamZaman > 0.5 && d.tamZaman < 4, `zaman ${d.tamZaman}`);
      assert.equal(d.kaynak, 1, `kaynak ${d.kaynak}`);
      assert.ok(d.kaynakKazanc > 0.95, `açılış bitmedi: ${d.kaynakKazanc}`);
      assert.equal(d.loopStart, null);
    });
  }

  // b) bitişte öteki sürüme çapraz geçiş
  await sina('b) TR biterken öteki sürüme 1 sn çapraz geçişle geçer; geçişte en çok 2 kaynak, sonra 1; son sürüm yazılır', async () => {
    await p.evaluate(() => { turMuzigiSondur(0); __surumYaz('TR', 2); turMuzigiBaslat('TR'); });
    await calarken('TR');
    const s1 = (await durum()).surum;
    assert.equal(s1, 1);
    const r = await p.evaluate(async () => {
      const el = muzik.tam.el; el.currentTime = el.duration - 2.5;
      const enKaynak = { n: 0 }, t0 = performance.now();
      while (performance.now() - t0 < 6000) {
        enKaynak.n = Math.max(enKaynak.n, muzik.kaynaklar.size);
        const d = muzikDurumu();
        if (d.surum === 2 && d.tamZaman > 0.2 && muzik.kaynaklar.size === 1) break;
        await new Promise((r) => setTimeout(r, 30));
      }
      await new Promise((r) => setTimeout(r, 400));
      return { d: muzikDurumu(), en: enKaynak.n, son: __sonSurum('TR') };
    });
    assert.equal(r.d.calan, 'tam'); assert.equal(r.d.kod, 'TR'); assert.equal(r.d.surum, 2, JSON.stringify(r.d));
    assert.equal(r.d.tam, 'muzik/TR-2-tam.ogg');
    assert.ok(r.d.tamZaman < 4, `yeni parça baştan başlamadı: ${r.d.tamZaman}`);
    assert.equal(r.en, 2); assert.equal(r.d.kaynak, 1);
    assert.equal(r.son, 2);
  });
  await sina('b) KL dört sürümü sırayla çalar (2 → 3)', async () => {
    await p.evaluate(() => { turMuzigiSondur(0); __surumYaz('KL', 1); turMuzigiBaslat('KL'); });
    await calarken('KL');
    assert.equal((await durum()).surum, 2);
    await p.evaluate(() => { const el = muzik.tam.el; el.currentTime = el.duration - 2; });
    await p.waitForFunction(() => muzikDurumu().surum === 3 && muzikDurumu().calan === 'tam' && muzikDurumu().tamZaman > 0.2, null, { timeout: 8000, polling: 50 });
    assert.equal((await durum()).tam, 'muzik/KL-3-tam.ogg');
  });

  // c) tam parça yoksa eski yol
  await sina('c) tam parça açılamazsa eski yola (giriş + döngü) düşer; bozuk adres bir daha denenmez', async () => {
    const r = await p.evaluate(async () => {
      turMuzigiSondur(0);
      const eski = ULKE_MUZIKLERI.TR.surumler.map((g) => g.tam);
      ULKE_MUZIKLERI.TR.surumler.forEach((g, i) => { g.tam = `muzik/YOK-${i + 1}-tam.ogg`; });
      try {
        turMuzigiBaslat('TR', { giris: false });
        const t0 = performance.now();
        while (performance.now() - t0 < 8000 && muzikDurumu().calan !== 'dongu') await new Promise((r) => setTimeout(r, 50));
        const d1 = muzikDurumu();
        const bozuk = [...muzik.tamBozuk];
        turMuzigiSondur(0); turMuzigiBaslat('TR', { giris: false });
        await new Promise((r) => setTimeout(r, 50));
        const d2 = muzikDurumu(), tam2 = !!muzik.tam;
        return { d1, bozuk, d2, tam2 };
      } finally { ULKE_MUZIKLERI.TR.surumler.forEach((g, i) => { g.tam = eski[i]; }); }
    });
    assert.equal(r.d1.calan, 'dongu', JSON.stringify(r.d1)); assert.ok(r.d1.loopEnd > r.d1.loopStart);
    assert.ok(r.bozuk.some((u) => u.startsWith('muzik/YOK-')), String(r.bozuk));
    assert.equal(r.tam2, false, 'bozuk adres yeniden denendi');
    await p.evaluate(() => turMuzigiSondur(0));
  });
  await sina('c) MUZIK_TAM_KAPALI eski yolu zorlar', async () => {
    const d = await p.evaluate(async () => {
      window.MUZIK_TAM_KAPALI = true;
      try { turMuzigiSondur(0); turMuzigiBaslat('MN', { giris: false }); await new Promise((r) => setTimeout(r, 50)); return { tam: !!muzik.tam }; }
      finally { window.MUZIK_TAM_KAPALI = false; turMuzigiSondur(0); }
    });
    assert.equal(d.tam, false);
  });

  // d) arka plan
  await sina('d) arka plana geçince tam parça durur, dönünce kaldığı yerden sürer', async () => {
    await p.evaluate(() => { turMuzigiSondur(0); turMuzigiBaslat('MN'); });
    await calarken('MN', 1);
    const r = await p.evaluate(async () => {
      const gizli = (v) => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => v }); document.dispatchEvent(new Event('visibilitychange')); };
      gizli(true);
      await new Promise((r) => setTimeout(r, 100));
      const a = muzikDurumu();
      await new Promise((r) => setTimeout(r, 1000));
      const b2 = muzikDurumu();
      gizli(false);
      await new Promise((r) => setTimeout(r, 1200));
      const c = muzikDurumu();
      delete document.hidden;
      return { a, b: b2, c };
    });
    assert.equal(r.a.tamDurdu, true);
    assert.ok(Math.abs(r.b.tamZaman - r.a.tamZaman) < 0.05, `gizliyken ilerledi: ${r.a.tamZaman} → ${r.b.tamZaman}`);
    assert.equal(r.c.tamDurdu, false); assert.equal(r.c.calan, 'tam');
    assert.ok(r.c.tamZaman > r.b.tamZaman + 0.5 && r.c.tamZaman < r.b.tamZaman + 3, `sürmedi: ${r.b.tamZaman} → ${r.c.tamZaman}`);
  });

  // e) ses kapatma ve başka müzik
  await sina('e) ses kapatılınca (toggleSound) tam parça söner ve bırakılır; açılınca yeniden çalar', async () => {
    await p.evaluate(() => { turMuzigiSondur(0); turMuzigiBaslat('MN'); });
    await calarken('MN');
    const r = await p.evaluate(async () => {
      const el = muzik.tam.el;
      toggleSound(); // kapat
      await new Promise((r) => setTimeout(r, 500));
      const kapali = { kaynak: muzik.kaynaklar.size, durdu: el.paused, src: el.getAttribute('src'), calan: muzikDurumu().calan };
      toggleSound(); // aç (menü ekranında MN döner)
      return kapali;
    });
    assert.deepEqual(r, { kaynak: 0, durdu: true, src: null, calan: null });
    await calarken('MN', 0.2);
  });
  await sina('e) başka müzik başlayınca önceki tam parça 0,05 sn\'de bırakılır (iki müzik üst üste sürmez)', async () => {
    await p.evaluate(() => { turMuzigiSondur(0); turMuzigiBaslat('TR'); });
    await calarken('TR');
    const r = await p.evaluate(async () => {
      const el = muzik.tam.el;
      turMuzigiBaslat('KL');
      await new Promise((r) => setTimeout(r, 300));
      return { eskiDurdu: el.paused, kaynakTam: [...muzik.kaynaklar].filter((k) => k.tam).length };
    });
    assert.equal(r.eskiDurdu, true); assert.ok(r.kaynakTam <= 1, `${r.kaynakTam}`);
    await calarken('KL');
    assert.equal((await durum()).kaynak, 1);
  });

  // f) yüklenirken söndürme
  await sina('f) yüklenirken söndürülen tam parça bozuk sayılmaz (6 sn bekleme dolsa da)', async () => {
    const r = await p.evaluate(async () => {
      turMuzigiSondur(0); muzik.tamBozuk.clear();
      turMuzigiBaslat('MN'); turMuzigiSondur(0);
      await new Promise((r) => setTimeout(r, MUZIK_TAM_BEKLE + 600));
      return { bozuk: [...muzik.tamBozuk], kaynak: muzik.kaynaklar.size, calan: muzikDurumu().calan };
    });
    assert.deepEqual(r, { bozuk: [], kaynak: 0, calan: null });
  });

  // g) kod ve boyut
  const kod = await p.evaluate(() => [muzikTamCal, muzikTamKaynagi, muzikTamHazirla, muzikTamVar, muzikDonguCal, muzikKaynakKis, muzikSurumYaz].map((f) => f.toString()).join('\n'));
  await sina('g) tam parça kodunda Math.random yok', () => { assert.equal(/Math\.random/.test(kod), false); });
  await sina('g) ulke-muzikleri.js\'teki her tam adresin dosyası var; tam parçaların toplamı ≤ 12 MB', async () => {
    const adresler = await p.evaluate(() => Object.values(ULKE_MUZIKLERI).flatMap((e) => (e.surumler || [e]).map((g) => g.tam).filter(Boolean)));
    assert.ok(adresler.length >= 8, String(adresler.length));
    for (const a of adresler) assert.ok(fs.existsSync(path.join(WWW, a)), a);
    const dir = path.join(WWW, 'muzik');
    const toplam = fs.readdirSync(dir).filter((f) => f.endsWith('-tam.ogg')).reduce((t, f) => t + fs.statSync(path.join(dir, f)).size, 0);
    assert.ok(toplam <= 12 * 1048576, `${(toplam / 1048576).toFixed(2)} MB`);
  });
  await sina('g) beklenmeyen müzik uyarısı yok (yalnız YOK-*-tam.ogg sınaması)', () => {
    assert.ok(uyarilar.every((u) => /YOK-\d-tam/.test(u)), uyarilar.join(' | '));
  });
} catch (e) {
  basarisiz++; sonuclar.push(`✗ akış yarıda kaldı: ${e.stack.split('\n').slice(0, 3).join(' | ')}`);
} finally {
  await b.close();
  sunucu.close();
}
await sina('sayfa hatası yok', () => assert.deepEqual(hatalar, []));
console.log(sonuclar.join('\n'));
console.log(basarisiz ? `BAŞARISIZ: ${basarisiz}` : `TAMAM: ${sonuclar.length} sınama`);
process.exit(basarisiz ? 1 : 0);
