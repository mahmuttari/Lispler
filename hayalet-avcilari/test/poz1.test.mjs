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
const { POZ_TABLO, POZ_SIRA, pozCanlilik, pozKanalSinir, ORTAK_KANAL } = await import(pathToFileURL(path.join(WWW, 'poz-tablo.js')).href);
const BEKLENEN = ['kinkin', 'veryi', 'kornet', 'mark', 'kent', 'ponko', 'gul', 'rani', 'beti', 'fanatik', 'silsen', 'sercin'];
const AVCI_EKLEM = ["kok", "kalca", "govde", "bas", "omuzSag", "kolSag", "dirsekSag", "elSag", "omuzSol", "kolSol", "dirsekSol", "elSol",
  "bacakSag", "dizSag", "bilekSag", "bacakSol", "dizSol", "bilekSol"];
const EKLEM_SET = new Set(AVCI_EKLEM.filter((a) => a !== 'kok'));

await sina('12 anahtar var', () => {
  assert.equal(POZ_SIRA.length, 12);
  for (const k of BEKLENEN) assert.ok(POZ_TABLO[k], `eksik: ${k}`);
});
await sina('kinkin klip:true', () => { assert.equal(POZ_TABLO.kinkin.klip, true); });
await sina('eklem adları AVCI_EKLEM içinde (eklem/ek/jest/ORTAK_KANAL)', () => {
  for (const k of BEKLENEN) {
    const p = POZ_TABLO[k];
    const eklemler = { ...(p.eklem || {}), ...(p.ek || {}) };
    for (const ad in eklemler) assert.ok(EKLEM_SET.has(ad), `${k}: geçersiz eklem ${ad}`);
    if (p.jest) for (const [ad] of p.jest.kanallar) assert.ok(EKLEM_SET.has(ad), `${k}.jest: geçersiz eklem ${ad}`);
  }
  for (const c of ORTAK_KANAL) assert.ok(EKLEM_SET.has(c.eklem), `ORTAK_KANAL: geçersiz eklem ${c.eklem}`);
});
await sina('açılar |v| ≤ 2.9', () => {
  for (const k of BEKLENEN) {
    const p = POZ_TABLO[k];
    const eklemler = { ...(p.eklem || {}), ...(p.ek || {}) };
    for (const ad in eklemler) for (const v of eklemler[ad]) assert.ok(Math.abs(v) <= 2.9, `${k}.${ad}: ${v}`);
  }
});
await sina('silah alanı yalnız gul\'de: yayın sap ekseni (yerel z) çevresinde yarım tur [0, 0, ±π]', () => {
  for (const k of BEKLENEN) {
    const s = POZ_TABLO[k].silah;
    if (k === 'gul') {
      assert.ok(Array.isArray(s) && s.length === 3 && s.every(Number.isFinite), `gul silah üç sayılık dizi değil: ${JSON.stringify(s)}`);
      assert.ok(s[0] === 0 && s[1] === 0 && Math.abs(Math.abs(s[2]) - Math.PI) < 0.05, `gul silah yarım tur değil: ${JSON.stringify(s)}`);
    } else assert.equal(s, undefined, `${k}: silah alanı olmamalı`);
  }
});
await sina('don ∈ {0, 0.3}; yalnız kent ve fanatik 0.3', () => {
  for (const k of BEKLENEN) {
    const d = POZ_TABLO[k].don;
    assert.ok(d === 0 || d === 0.3, `${k}: don=${d}`);
    if (k === 'kent' || k === 'fanatik') assert.equal(d, 0.3, `${k}: don 0.3 olmalı`);
    else assert.equal(d, 0, `${k}: don 0 olmalı`);
  }
});
await sina('enerji sınırları (klipsiz 11 karakter + kinkin ek)', () => {
  const klipsiz = BEKLENEN.filter((k) => !POZ_TABLO[k].klip);
  for (const k of klipsiz) {
    const e = POZ_TABLO[k].eklem || {};
    const g = (ad, eks) => (e[ad] ? e[ad][eks === 'x' ? 0 : eks === 'y' ? 1 : 2] : 0);
    assert.ok(Math.abs(g('govde', 'x')) <= 0.12, `${k}.govde.x: ${g('govde', 'x')}`);
    assert.ok(Math.abs(g('govde', 'y')) <= 0.10, `${k}.govde.y: ${g('govde', 'y')}`);
    assert.ok(Math.abs(g('govde', 'z')) <= 0.10, `${k}.govde.z: ${g('govde', 'z')}`);
    assert.ok(Math.abs(g('bas', 'y')) <= 0.35, `${k}.bas.y: ${g('bas', 'y')}`);
    assert.ok(Math.abs(g('bas', 'x')) <= 0.15, `${k}.bas.x: ${g('bas', 'x')}`);
    assert.ok(Math.abs(g('bas', 'z')) <= 0.15, `${k}.bas.z: ${g('bas', 'z')}`);
    const dizSinir = k === 'beti' ? 0.8 : 0.45;
    assert.ok(g('dizSol', 'x') <= dizSinir, `${k}.dizSol.x: ${g('dizSol', 'x')}`);
    assert.ok(g('dizSag', 'x') <= dizSinir, `${k}.dizSag.x: ${g('dizSag', 'x')}`);
    if (k === 'fanatik') {
      assert.ok(Math.abs(g('bacakSag', 'z')) <= 0.35, `fanatik.bacakSag.z: ${g('bacakSag', 'z')}`);
      assert.ok(Math.abs(g('bacakSol', 'z')) <= 0.35, `fanatik.bacakSol.z: ${g('bacakSol', 'z')}`);
    }
  }
  // kinkin ek'inde govde/bas
  const ek = POZ_TABLO.kinkin.ek || {};
  const gk = (ad, eks) => (ek[ad] ? ek[ad][eks === 'x' ? 0 : eks === 'y' ? 1 : 2] : 0);
  assert.ok(Math.abs(gk('govde', 'x')) <= 0.12, `kinkin.govde.x: ${gk('govde', 'x')}`);
  assert.ok(Math.abs(gk('bas', 'y')) <= 0.35, `kinkin.bas.y: ${gk('bas', 'y')}`);
});
await sina('pozCanlilik belirlenimci, azHareket → [], bilinmeyen → []', () => {
  const a = pozCanlilik('veryi', 1234, false), b = pozCanlilik('veryi', 1234, false);
  assert.deepEqual(a, b);
  assert.deepEqual(pozCanlilik('veryi', 1234, true), []);
  assert.deepEqual(pozCanlilik('yok', 1234, false), []);
});
await sina('toplam sınır: |deger| ≤ 0.10 (el* ≤ 0.15), aynı eklem.eksen tek kez', () => {
  for (const k of BEKLENEN) {
    const sinir = pozKanalSinir(k);
    for (const kanal in sinir) {
      const esik = kanal.startsWith('el') ? 0.15 : 0.10;
      assert.ok(sinir[kanal] <= esik + 1e-9, `${k}.${kanal}: sınır ${sinir[kanal]} > ${esik}`);
    }
    // t = 0..120 sn, 0.1 sn adım
    for (let t = 0; t <= 120; t += 0.1) {
      const dizi = pozCanlilik(k, t * 1000, false);
      const gorulen = new Set();
      for (const { eklem, eksen, deger } of dizi) {
        const anahtar = eklem + '.' + eksen;
        assert.ok(!gorulen.has(anahtar), `${k} t=${t}: ${anahtar} iki kez`);
        gorulen.add(anahtar);
        const esik = eklem.startsWith('el') ? 0.15 : 0.10;
        assert.ok(Math.abs(deger) <= esik + 1e-9, `${k} t=${t} ${anahtar}: ${deger}`);
      }
    }
  }
});
await sina('jest pencere dışında 0 (rani, u ≥ D)', () => {
  // rani: ic 1.2, D 3.6, P 8; faz = POZ_SIRA.indexOf('rani') * 0.9 = 7 * 0.9 = 6.3
  // u = ((t + faz) mod P + P) mod P; u ≥ D olacak bir t bul
  const faz = POZ_SIRA.indexOf('rani') * 0.9;
  const P = 8, D = 3.6;
  let t = 0;
  for (; t < 100; t += 0.05) {
    const u = (((t + faz) % P) + P) % P;
    if (u >= D) break;
  }
  const dizi = pozCanlilik('rani', t * 1000, false);
  const elSolZ = dizi.find((x) => x.eklem === 'elSol' && x.eksen === 'z');
  // ortak kanallar elSol.z'ye yazmaz; jest pencerede değilse elSol.z hiç olmamalı ya da 0 olmalı
  if (elSolZ) assert.ok(Math.abs(elSolZ.deger) < 1e-9, `rani t=${t}: elSol.z=${elSolZ.deger}`);
});
await sina('klipsiz her çift en az 1 kanalda ≥ 0.35 rad fark', () => {
  const klipsiz = BEKLENEN.filter((k) => !POZ_TABLO[k].klip);
  assert.equal(klipsiz.length, 11);
  const vektor = (k) => { const v = []; for (const ad of EKLEM_SET) { const a = (POZ_TABLO[k].eklem || {})[ad] || [0, 0, 0]; v.push(a[0], a[1], a[2]); } return v; };
  for (let i = 0; i < klipsiz.length; i++) for (let j = i + 1; j < klipsiz.length; j++) {
    const a = vektor(klipsiz[i]), b = vektor(klipsiz[j]);
    let kanal = 0;
    for (let n = 0; n < a.length; n++) if (Math.abs(a[n] - b[n]) >= 0.35) kanal++;
    assert.ok(kanal >= 1, `${klipsiz[i]} vs ${klipsiz[j]}: ${kanal} kanal`);
  }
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
    // TRJ1: -0 / 0 farkı (1e-4 altı kayan nokta artığı yuvarlanınca -0) sızıntı sayılmaz; JSON -0'ı 0 yazar
    const nz = (o) => JSON.parse(JSON.stringify(o));
    assert.deepEqual(nz(sonra), nz(once), `${k}: sızıntı var`);
  }
});

await sina('b2) pozda silahQ: 11 karakterde ≈ [0,0,0,1], gul\'de tablodaki yerel dönüş', async () => {
  for (const k of BEKLENEN) {
    let r = null; const t0 = Date.now();
    while (!r && Date.now() - t0 < 60000) { r = await p.evaluate((kk) => window.UcAvci.pozOlc(kk, 0, 1000, true), k); if (!r) await new Promise((res) => setTimeout(res, 200)); }
    assert.ok(r, `${k}: null`);
    if (r.silahQ === null) continue; // silah grubu yok
    const [x, y, z, w] = r.silahQ;
    if (k === 'gul') { // yalnız z çevresinde dönüş: q = [0, 0, sin(θ/2), cos(θ/2)] (q ile -q aynı dönüş)
      const th = POZ_TABLO.gul.silah[2], qz = Math.sin(th / 2), qw = Math.cos(th / 2);
      assert.ok(Math.abs(x) <= 1e-3 && Math.abs(y) <= 1e-3 && Math.abs(Math.abs(z * qz + w * qw) - 1) <= 1e-3, `gul: silahQ=[${r.silahQ}]`);
      continue;
    }
    assert.ok(Math.abs(x) <= 1e-3 && Math.abs(y) <= 1e-3 && Math.abs(z) <= 1e-3 && Math.abs(w - 1) <= 1e-3,
      `${k}: silahQ=[${r.silahQ}]`);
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
await sina('e) kaynak: POZ1 satırlarında Math.random yok, poz-tablo.js\'te Date yok, gorsel.js ozel3d "poz", game.js poz: true yalnız kart satırında', () => {
  const poz = fs.readFileSync(path.join(WWW, 'poz-tablo.js'), 'utf8');
  const uc = fs.readFileSync(path.join(WWW, 'uc-avci.js'), 'utf8');
  const gorsel = fs.readFileSync(path.join(WWW, 'gorsel.js'), 'utf8');
  const game = fs.readFileSync(path.join(WWW, 'game.js'), 'utf8');
  for (const satir of poz.split('\n')) if (satir.includes('// POZ1')) assert.ok(!satir.includes('Math.random'), 'poz-tablo Math.random');
  for (const satir of uc.split('\n')) if (satir.includes('// POZ1')) assert.ok(!satir.includes('Math.random'), 'uc-avci Math.random');
  assert.ok(!poz.includes('Date'), 'poz-tablo.js Date içermemeli');
  assert.ok(gorsel.includes('pozlu ? "poz" : null'), 'gorsel.js ozel3d "poz" aktarımı yok'); // DTP1: o.poz && !silah
  const gameSatirlari = game.split('\n');
  let sayac = 0;
  for (const s of gameSatirlari) if (s.includes('poz: true')) { sayac++; assert.ok(s.includes('canliOnizleme'), 'poz: true yalnız önizleme çağrısında'); }
  assert.equal(sayac, 3, `game.js poz: true sayısı: ${sayac}`); // kart + DTP1 detay paneli + PZM1 menü kürsüsü
});

await b.close();
sunucu.close();
for (const s of sonuclar) console.log(s);
const kotu = sonuclar.filter((s) => s.startsWith('✗'));
if (kotu.length) { console.error(`\n${kotu.length} sınama başarısız`); process.exit(1); }
console.log(`\n${sonuclar.length} sınama geçti`);
