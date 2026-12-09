// Hayalet Avcıları — POZ1: Karakterler menüsündeki 12 avcı kartında her avcının KENDİNE HAS duruş pozu.
// Çalıştırma: node test/poz1.test.mjs   (PLAYWRIGHT_MODULE ve CHROMIUM ortam değişkenleri)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const WWW = path.join(KOK, 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4' };
const sonuclar = [];
async function sina(ad, fn) { try { await fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); } }

// --- a) node: poz-tablo.js saf veri sınamaları ---
const { POZ_TABLO, POZ_SIRA, pozCanlilik } = await import(pathToFileURL(path.join(WWW, 'poz-tablo.js')).href);
const BEKLENEN = ['kinkin', 'veryi', 'kornet', 'mark', 'kent', 'ponko', 'gul', 'rani', 'beti', 'fanatik', 'silsen', 'sercin'];
const AVCI_EKLEM = ["kok", "kalca", "govde", "bas", "omuzSag", "kolSag", "dirsekSag", "elSag", "omuzSol", "kolSol", "dirsekSol", "elSol",
  "bacakSag", "dizSag", "bilekSag", "bacakSol", "dizSol", "bilekSol"];
const EKLEM_SET = new Set(AVCI_EKLEM.filter((a) => a !== 'kok'));

await sina('12 anahtar var', () => {
  assert.equal(POZ_SIRA.length, 12);
  for (const k of BEKLENEN) assert.ok(POZ_TABLO[k], `eksik: ${k}`);
});
await sina('kinkin klip:true', () => { assert.equal(POZ_TABLO.kinkin.klip, true); });
await sina('eklem adları AVCI_EKLEM içinde', () => {
  for (const k of BEKLENEN) {
    const p = POZ_TABLO[k];
    const eklemler = { ...(p.eklem || {}), ...(p.ek || {}) };
    for (const ad in eklemler) assert.ok(EKLEM_SET.has(ad), `${k}: geçersiz eklem ${ad}`);
  }
});
await sina('açılar |v| ≤ 2.9', () => {
  for (const k of BEKLENEN) {
    const p = POZ_TABLO[k];
    const eklemler = { ...(p.eklem || {}), ...(p.ek || {}) };
    for (const ad in eklemler) for (const v of eklemler[ad]) assert.ok(Math.abs(v) <= 2.9, `${k}.${ad}: ${v}`);
  }
});
await sina('"can" genliği ≤ 0.06, periyot 3–5', () => {
  for (const k of BEKLENEN) {
    const c = POZ_TABLO[k].can;
    if (!c) continue;
    assert.ok(c[2] <= 0.06, `${k}: genlik ${c[2]}`);
    assert.ok(c[3] >= 3 && c[3] <= 5, `${k}: periyot ${c[3]}`);
  }
});
await sina('klipsiz 11 karakter çifti en az 2 kanalda ≥ 0.35 rad fark', () => {
  const klipsiz = BEKLENEN.filter((k) => !POZ_TABLO[k].klip);
  assert.equal(klipsiz.length, 11);
  const vektor = (k) => { const v = []; for (const ad of EKLEM_SET) { const a = (POZ_TABLO[k].eklem || {})[ad] || [0, 0, 0]; v.push(a[0], a[1], a[2]); } return v; };
  for (let i = 0; i < klipsiz.length; i++) for (let j = i + 1; j < klipsiz.length; j++) {
    const a = vektor(klipsiz[i]), b = vektor(klipsiz[j]);
    let kanal = 0;
    for (let n = 0; n < a.length; n++) if (Math.abs(a[n] - b[n]) >= 0.35) kanal++;
    assert.ok(kanal >= 2, `${klipsiz[i]} vs ${klipsiz[j]}: ${kanal} kanal`);
  }
});
await sina('pozCanlilik aynı t → aynı değer, azHareket → 0', () => {
  const a = pozCanlilik('veryi', 1234, false), b = pozCanlilik('veryi', 1234, false);
  assert.deepEqual(a, b);
  const c = pozCanlilik('veryi', 1234, true);
  assert.equal(c.deger, 0);
});

// --- b–d) tarayıcı sınamaları ---
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
const hatalar = [];

async function sayfa(en = 390, boy = 844) {
  const ctx = await b.newContext({ viewport: { width: en, height: boy }, deviceScaleFactor: 1, hasTouch: true });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => hatalar.push(`${en}x${boy}: ${e.stack || e.message}`));
  await p.addInitScript(() => {
    localStorage.setItem('hayaletAvcilariDil', 'tr');
    localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => window.UcAvci && window.UcAvci.hazir);
  return p;
}

const p = await sayfa();

await sina('b) her karakter için poz ≠ önce, sonra önce ile birebir aynı (sızıntı yok)', async () => {
  for (const k of BEKLENEN) {
    // modeller eşzamansız yüklenir: pozOlc null döndükçe bekle (en çok 60 sn)
    const bekle = async (pozAcik) => {
      const t0 = Date.now();
      for (;;) {
        const r = await p.evaluate(([kk, pp]) => window.UcAvci.pozOlc(kk, 0, 1000, pp), [k, pozAcik]);
        if (r) return r;
        if (Date.now() - t0 > 60000) throw new Error(`${k}: model yüklenmedi`);
        await new Promise((res) => setTimeout(res, 200));
      }
    };
    await bekle(false); // ısınma: yeni kurulan iskeletin ilk çizimi (klip kalça ölçüsü vb.) sonrakilerden farklı olabilir; poz öncesinden kalan davranış
    const once = await bekle(false);
    const poz = await bekle(true);
    assert.notDeepEqual(poz.eklem, once.eklem, `${k}: poz önce ile aynı`);
    const sonra = await bekle(false);
    assert.deepEqual(sonra, once, `${k}: sızıntı var`);
  }
});

await sina('c) poz açıkken ayaklar yere oturur: |ayakAltY| < 1.5', async () => {
  for (const k of BEKLENEN) {
    let r = null; const t0 = Date.now();
    while (!r && Date.now() - t0 < 60000) { r = await p.evaluate((kk) => window.UcAvci.pozOlc(kk, 0, 1000, true), k); if (!r) await new Promise((res) => setTimeout(res, 200)); } // model eşzamansız yüklenir
    assert.ok(r, `${k}: null`);
    assert.ok(Math.abs(r.ayakAltY) < 1.5, `${k}: ayakAltY=${r.ayakAltY}`);
  }
});

await sina('d) Karakterler ekranı açılır, 12 kart tuvali çizilir, sayfa hatası yok', async () => {
  await p.evaluate(() => { if (typeof refreshCharacters === 'function') refreshCharacters(); });
  await new Promise((res) => setTimeout(res, 1500));
  const kart = await p.evaluate(() => document.querySelectorAll('.char-card canvas.canli-onizleme').length);
  assert.ok(kart >= 12, `kart tuvali: ${kart}`);
  assert.equal(hatalar.length, 0, hatalar.join(' | '));
});

// --- e) kaynak sınamaları ---
await sina('e) kaynak: POZ1 satırlarında Math.random yok, gorsel.js ozel3d "poz", game.js poz: true yalnız kart satırında', () => {
  const poz = fs.readFileSync(path.join(WWW, 'poz-tablo.js'), 'utf8');
  const uc = fs.readFileSync(path.join(WWW, 'uc-avci.js'), 'utf8');
  const gorsel = fs.readFileSync(path.join(WWW, 'gorsel.js'), 'utf8');
  const game = fs.readFileSync(path.join(WWW, 'game.js'), 'utf8');
  for (const satir of poz.split('\n')) if (satir.includes('// POZ1')) assert.ok(!satir.includes('Math.random'), 'poz-tablo Math.random');
  for (const satir of uc.split('\n')) if (satir.includes('// POZ1')) assert.ok(!satir.includes('Math.random'), 'uc-avci Math.random');
  assert.ok(gorsel.includes('o.poz ? "poz" : null'), 'gorsel.js ozel3d "poz" aktarımı yok');
  const gameSatirlari = game.split('\n');
  let sayac = 0;
  for (const s of gameSatirlari) if (s.includes('poz: true')) sayac++;
  assert.equal(sayac, 1, `game.js poz: true sayısı: ${sayac}`);
});

await b.close();
sunucu.close();
for (const s of sonuclar) console.log(s);
const kotu = sonuclar.filter((s) => s.startsWith('✗'));
if (kotu.length) { console.error(`\n${kotu.length} sınama başarısız`); process.exit(1); }
console.log(`\n${sonuclar.length} sınama geçti`);
