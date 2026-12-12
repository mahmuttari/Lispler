// Hayalet Avcıları — POZ2: Güllü ("gul") için pozu modele pişmiş, iskeletsiz Meshy modelleri.
// Çalıştırma: node test/poz2.test.mjs   (PLAYWRIGHT_MODULE ve CHROMIUM ortam değişkenleri)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const WWW = path.join(KOK, 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4', '.glb': 'model/gltf-binary' };
const sonuclar = [];
async function sina(ad, fn) { try { await fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); } }

// ---- a) Node tarafı sınamaları ----
await sina('a1) POZ_TABLO.gul.model === true; öteki karakterlerde model alanı yalnız pozlu GLB varsa (POZ3)', async () => {
  const mod = await import(pathToFileURL(path.join(WWW, 'poz-tablo.js')).href);
  const POZ_TABLO = mod.POZ_TABLO || (mod.default && mod.default.POZ_TABLO);
  const POZ_SIRA = mod.POZ_SIRA || (mod.default && mod.default.POZ_SIRA);
  assert.ok(POZ_TABLO, 'POZ_TABLO yok');
  assert.ok(POZ_SIRA, 'POZ_SIRA yok');
  assert.equal(POZ_TABLO.gul.model, true, 'gul.model true değil');
  for (const k of POZ_SIRA) {
    if (k === 'gul') continue;
    const t = POZ_TABLO[k];
    assert.ok(t, `POZ_TABLO[${k}] yok`);
    // POZ3: seçilen avcıların da pozlu kart modeli var; model alanı yalnız en az bir avci-<k>[-n]-poz.glb dosyası olan karakterde
    const dosyaVar = fs.readdirSync(path.join(WWW, 'model')).some((f) => new RegExp('^avci-' + k + '(-[23])?-poz\\.glb$').test(f));
    if (dosyaVar) assert.equal(t.model, true, `${k}: pozlu GLB var ama model true değil`);
    else assert.ok(!('model' in t), `${k} için model alanı var (olmamalı)`);
  }
});

await sina('a2) Üç GLB dosyası geçerli, ≤2.5MB, düğüm/malzeme/görsel ve POSITION aralığı doğru', async () => {
  const dosyalar = ['avci-gul-poz.glb', 'avci-gul-2-poz.glb', 'avci-gul-3-poz.glb'];
  for (const ad of dosyalar) {
    const yol = path.join(WWW, 'model', ad);
    assert.ok(fs.existsSync(yol), `${ad} yok`);
    const buf = fs.readFileSync(yol);
    assert.ok(buf.length <= 2.5 * 1024 * 1024, `${ad} boyut ${buf.length} > 2.5MB`);
    // GLB başlığı
    assert.equal(buf.toString('ascii', 0, 4), 'glTF', `${ad} sihirli bayt yanlış`);
    const surum = buf.readUInt32LE(4);
    const toplam = buf.readUInt32LE(8);
    assert.equal(surum, 2, `${ad} sürüm ${surum}`);
    assert.equal(toplam, buf.length, `${ad} toplam uzunluk ${toplam} ≠ ${buf.length}`);
    // İlk parça JSON olmalı
    const parcaUzunluk = buf.readUInt32LE(12);
    const parcaTur = buf.toString('ascii', 16, 20);
    assert.equal(parcaTur, 'JSON', `${ad} ilk parça JSON değil`);
    const json = JSON.parse(buf.toString('utf8', 20, 20 + parcaUzunluk));
    // Düğümler
    const dugumler = json.nodes || [];
    const kok = dugumler.find((d) => d.name === 'poz_kok');
    assert.ok(kok, `${ad} poz_kok düğümü yok`);
    const cocukAdlari = (kok.children || []).map((i) => dugumler[i] && dugumler[i].name);
    assert.ok(cocukAdlari.includes('m_poz'), `${ad} m_poz çocuk yok`);
    assert.ok(cocukAdlari.includes('kontur_poz'), `${ad} kontur_poz çocuk yok`);
    // Malzemeler
    const malzAdlari = (json.materials || []).map((m) => m.name || '');
    assert.ok(malzAdlari.some((n) => n.includes('ten_doku')), `${ad} ten_doku malzemesi yok`);
    assert.ok(malzAdlari.some((n) => n.includes('kontur')), `${ad} kontur malzemesi yok`);
    // Görseller
    assert.equal((json.images || []).length, 1, `${ad} images.length ${(json.images || []).length} ≠ 1`);
    assert.equal(json.images[0].mimeType, 'image/jpeg', `${ad} mimeType ${json.images[0].mimeType}`);
    // m_poz ağının POSITION erişimcisi
    const mPozIdx = kok.children[cocukAdlari.indexOf('m_poz')];
    const mPoz = dugumler[mPozIdx];
    assert.ok(mPoz && mPoz.mesh != null, `${ad} m_poz mesh yok`);
    const mesh = json.meshes[mPoz.mesh];
    const prim = mesh.primitives[0];
    const posAcc = json.accessors[prim.attributes.POSITION];
    assert.ok(posAcc.min && posAcc.max, `${ad} POSITION min/max yok`);
    const minY = posAcc.min[1], maxY = posAcc.max[1];
    assert.ok(minY >= -1.5 && minY <= 1.5, `${ad} POSITION min[1]=${minY} ∉ [-1.5,1.5]`);
    assert.ok(maxY >= 96 && maxY <= 100, `${ad} POSITION max[1]=${maxY} ∉ [96,100]`);
  }
});

// ---- Sunucu ----
const sunucu = http.createServer((req, res) => {
  let u = decodeURIComponent(req.url.split('?')[0]);
  if (u === '/') u = '/index.html';
  const dosya = path.join(WWW, u);
  if (!dosya.startsWith(WWW)) { res.writeHead(403); res.end(); return; }
  fs.readFile(dosya, (e, d) => {
    if (e) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': TUR[path.extname(dosya)] || 'application/octet-stream' });
    res.end(d);
  });
});
await new Promise((r) => sunucu.listen(0, '127.0.0.1', r));
const port = sunucu.address().port;
const adres = `http://127.0.0.1:${port}/index.html`;

// ---- Tarayıcı ----
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined });

async function sayfaAc(en, boy, kurulum) {
  const ctx = await b.newContext({ viewport: { width: en, height: boy }, deviceScaleFactor: 1, hasTouch: true });
  const p = await ctx.newPage();
  const hatalar = [];
  p.on('pageerror', (e) => hatalar.push(`${en}x${boy}: ${e.stack || e.message}`));
  await p.addInitScript(() => {
    localStorage.setItem('hayaletAvcilariDil', 'tr');
    localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  if (kurulum) await kurulum(p);
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => window.UcAvci && window.UcAvci.hazir);
  return { p, ctx, hatalar };
}

// Kart yardımcısı: konumlu div ekler ve canliOnizleme çağırır
async function kart(p, ck, ci, poz) {
  await p.evaluate(([ckk, cii, pp]) => {
    // önizleme offsetParent'ı null olan öğeyi çizmez (position:fixed öğede hep null): sabit kabın içinde mutlak konumlu öğe
    const kap = document.createElement('div');
    kap.style.cssText = 'position:fixed;left:0;top:0;width:400px;height:600px;z-index:99999;';
    const el = document.createElement('div');
    el.id = 'test-kart';
    el.style.cssText = 'position:absolute;inset:0;';
    kap.appendChild(el);
    document.body.appendChild(kap);
    window.canliOnizleme(el, ckk, cii, { atis: false, yalniz3d: true, olcek: 1.2, ayak: 0.56, poz: pp });
  }, [ck, ci, poz]);
}

// Koşul doğru olana dek 200 ms aralıkla dene (en çok 60 sn)
async function bekle(fn, ms = 60000) {
  const t0 = Date.now();
  for (;;) {
    if (await fn()) return;
    if (Date.now() - t0 > ms) throw new Error('bekle zaman aşımı');
    await new Promise((r) => setTimeout(r, 200));
  }
}

// Tuval piksel analizi
async function tuvalAnaliz(p) {
  return await p.evaluate(() => {
    const el = document.getElementById('test-kart');
    const c = el && el.querySelector('canvas');
    if (!c) return null;
    const ctx = c.getContext('2d');
    const w = c.width, h = c.height;
    const img = ctx.getImageData(0, 0, w, h).data;
    let opak = 0;
    let minY = h, maxY = -1;
    let ustOpak = 0, altOpak = 0;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const a = img[(y * w + x) * 4 + 3];
        if (a > 40) {
          opak++;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
          if (y < 2) ustOpak++;
          if (y >= h - 2) altOpak++;
        }
      }
    }
    return { w, h, opak, minY, maxY, ustOpak, altOpak };
  });
}

// b1) Her kostüm için pozlu model çizilir
for (const c of [0, 1, 2]) {
  await sina(`b1) kostüm ${c}: pozlu model hazır, çiziliyor, tuvalde yeterli opak piksel, kırpılma yok`, async () => {
    const { p, ctx } = await sayfaAc(800, 900);
    try {
      await kart(p, 'gul', c, true);
      await bekle(async () => (await p.evaluate((cc) => window.UcAvci.pozModelDurum('gul', cc), c)) === 'hazir');
      await new Promise((r) => setTimeout(r, 1000));
      // son çizilen nesne menünün başka önizlemesi olabilir: pozlu modelin çizim sayacı artmalı
      const n0 = await p.evaluate(() => window.UcAvci.pozModelCizimSay());
      await new Promise((r) => setTimeout(r, 1000));
      const n1 = await p.evaluate(() => window.UcAvci.pozModelCizimSay());
      assert.ok(n1 > n0, `pozlu model çizilmiyor (sayaç ${n0} -> ${n1})`);
      const a = await tuvalAnaliz(p);
      assert.ok(a, 'tuval yok');
      assert.ok(a.opak > 3000, `opak piksel ${a.opak} ≤ 3000`);
      const yuk = a.maxY - a.minY + 1;
      const oran = yuk / a.h;
      assert.ok(oran >= 0.5 && oran <= 0.98, `kutu yüksekliği oranı ${oran.toFixed(3)} ∉ [0.5,0.98]`);
      assert.equal(a.ustOpak, 0, `üst 2 satırda ${a.ustOpak} opak piksel`);
      assert.equal(a.altOpak, 0, `alt 2 satırda ${a.altOpak} opak piksel`);
    } finally { await ctx.close(); }
  });
}

// b2) Tembel yükleme: poz kapalıyken istek yok
await sina('b2) poz kapalı: durum "istenmedi", çizili değil, hiç /-poz.glb/ isteği yok', async () => {
  const { p, ctx } = await sayfaAc(800, 900);
  try {
    const istekler = [];
    p.on('request', (r) => istekler.push(r.url()));
    await kart(p, 'gul', 0, false);
    await new Promise((r) => setTimeout(r, 4000));
    const durum = await p.evaluate(() => window.UcAvci.pozModelDurum('gul', 0));
    assert.equal(durum, 'istenmedi', `durum ${durum}`);
    const sayac = await p.evaluate(() => window.UcAvci.pozModelCizimSay());
    assert.equal(sayac, 0, `pozlu model ${sayac} kez çizildi` + '');
    const pozIstek = istekler.filter((u) => /-poz\.glb/.test(u));
    assert.equal(pozIstek.length, 0, `poz isteği: ${pozIstek.join(', ')}`);
  } finally { await ctx.close(); }
});

// b3) Pozlu modeli kapalı karakter: POZ4'ten beri 12 avcının hepsinde model var; bayrağı
// sayfada kapatıp "model yok" yolunun (iskelet pozu) hâlâ çalıştığına bakılır.
await sina('b3) model bayrağı kapalı (kinkin): durum null, çizili değil', async () => {
  const { p, ctx } = await sayfaAc(800, 900);
  try {
    await p.evaluate(() => { window.UcAvci.pozTablo.kinkin.model = false; });
    await kart(p, 'kinkin', 0, true);
    await new Promise((r) => setTimeout(r, 4000));
    const durum = await p.evaluate(() => window.UcAvci.pozModelDurum('kinkin', 0));
    assert.equal(durum, null, `durum ${durum}`);
    const sayac = await p.evaluate(() => window.UcAvci.pozModelCizimSay());
    assert.equal(sayac, 0, `pozlu model ${sayac} kez çizildi` + '');
  } finally { await ctx.close(); }
});

// b4) Yedek: dosya 404 -> iskelet yedeği çizilir
await sina('b4) 404 yedeği: durum "yok", çizili değil, tuvalde iskelet yedeği (>3000 opak)', async () => {
  const { p, ctx } = await sayfaAc(800, 900, async (pp) => {
    await pp.route(/avci-gul-poz\.glb/, (r) => r.fulfill({ status: 404, body: '' }));
  });
  try {
    await kart(p, 'gul', 0, true);
    await bekle(async () => (await p.evaluate(() => window.UcAvci.pozModelDurum('gul', 0))) === 'yok');
    await new Promise((r) => setTimeout(r, 1000));
    const sayac = await p.evaluate(() => window.UcAvci.pozModelCizimSay());
    assert.equal(sayac, 0, `pozlu model ${sayac} kez çizildi` + ' (yedeğe düşmeliydi)');
    const a = await tuvalAnaliz(p);
    assert.ok(a, 'tuval yok');
    assert.ok(a.opak > 3000, `opak piksel ${a.opak} ≤ 3000 (iskelet yedeği çizilmiyor)`);
  } finally { await ctx.close(); }
});

// b5) İskelet ölçümü bozulmadı
await sina('b5) pozOlc("gul",0,1000,true) null değil ve eklem alanı var', async () => {
  const { p, ctx } = await sayfaAc(800, 900);
  try {
    let olcum = null;
    await bekle(async () => {
      olcum = await p.evaluate(() => window.UcAvci.pozOlc('gul', 0, 1000, true));
      return olcum != null;
    });
    assert.ok(olcum, 'pozOlc null');
    assert.ok('eklem' in olcum, 'eklem alanı yok');
  } finally { await ctx.close(); }
});

// b6) Sayfa hatası yok
await sina('b6) hiç pageerror yok', async () => {
  const { p, ctx, hatalar } = await sayfaAc(800, 900);
  try {
    await kart(p, 'gul', 0, true);
    await bekle(async () => (await p.evaluate(() => window.UcAvci.pozModelDurum('gul', 0))) === 'hazir');
    await new Promise((r) => setTimeout(r, 1000));
    assert.equal(hatalar.length, 0, `hatalar: ${hatalar.join(' | ')}`);
  } finally { await ctx.close(); }
});

await b.close();
sunucu.close();
for (const s of sonuclar) console.log(s);
const kotu = sonuclar.filter((s) => s.startsWith('✗'));
if (kotu.length) { console.error(`\n${kotu.length} sınama başarısız`); process.exitCode = 1; }
else console.log(`\n${sonuclar.length} sınama geçti`);
