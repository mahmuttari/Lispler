// Hayalet Avcıları — EFR1: süper atışta avcının efor nidası (ElevenLabs, 12 avcı × kısa/büyük).
// Çalıştırma: node test/efr1.test.mjs   (PLAYWRIGHT_MODULE ve CHROMIUM ortam değişkenleri)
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
const KARAKTER = ['kinkin', 'veryi', 'kornet', 'mark', 'kent', 'ponko', 'gul', 'rani', 'beti', 'fanatik', 'silsen', 'sercin'];
const AD = (k) => 'efor' + k[0].toUpperCase() + k.slice(1);
const ADLAR = KARAKTER.flatMap((k) => [AD(k), AD(k) + 'Buyuk']);
const sunucu = http.createServer((req, res) => {
  let u = decodeURIComponent(req.url.split('?')[0]);
  if (u === '/') u = '/index.html';
  const dosya = path.join(WWW, u);
  if (!dosya.startsWith(WWW)) { res.writeHead(403); res.end(); return; }
  fs.readFile(dosya, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'Content-Type': TUR[path.extname(dosya)] || 'application/octet-stream' }); res.end(d); });
});
await new Promise((r) => sunucu.listen(0, '127.0.0.1', r));
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--autoplay-policy=no-user-gesture-required'] });
async function sayfaAc() {
  const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 1 });
  const p = await ctx.newPage();
  const hatalar = [];
  p.on('pageerror', (e) => hatalar.push(e.stack || e.message));
  await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick|workers\.dev|oyundar\.net/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof eforSes === 'function' && typeof audio === 'object' && audio);
  // audio.<ad> çağrılarını say (gerçek ses çalmadan): her ad için [carp, aralik] kaydı
  await p.evaluate((adlar) => { window.__efor = []; for (const ad of adlar) audio[ad] = (carp, aralik) => { window.__efor.push({ ad, carp, aralik }); return true; }; eforSifirla(); }, ADLAR);
  return { p, ctx, hatalar };
}
const TUM_HATALAR = [];

await sina('a) kaynak: tanim satırları, EFOR_SES, game.js çağrısı, Math.random yok', async () => {
  const sentez = fs.readFileSync(path.join(WWW, 'ses-sentez.js'), 'utf8');
  for (const ad of ADLAR) {
    const re = new RegExp('^\\s*tanim\\("' + ad + '",\\s*[\\d.]+', 'm');
    assert.ok(re.test(sentez), `tanim satırı yok: ${ad}`);
  }
  const sup = fs.readFileSync(path.join(WWW, 'super-atis.js'), 'utf8');
  for (const k of KARAKTER) assert.ok(sup.includes(`${k}: "efor`), `EFOR_SES anahtarı yok: ${k}`);
  const oyun = fs.readFileSync(path.join(WWW, 'game.js'), 'utf8');
  const satirlar = oyun.split('\n');
  const i = satirlar.findIndex((s) => s.includes('superSes(sup)'));
  assert.ok(i >= 0, 'superSes(sup) satırı yok');
  assert.ok(satirlar[i + 1].includes('eforSes(game.player.charKey, sup)'), 'eforSes çağrısı superSes altında değil');
  const blokBas = sup.indexOf('// EFR1');
  const blokSon = sup.indexOf('function eforSifirla');
  assert.ok(blokBas >= 0 && blokSon > blokBas, 'EFR1 bloğu bulunamadı');
  assert.ok(!sup.slice(blokBas, blokSon).includes('Math.random'), 'EFR1 bloğunda Math.random var');
});

await sina('b) dosyalar: 24 m4a + kayıt json', async () => {
  const kayit = JSON.parse(fs.readFileSync(path.join(KOK, 'araclar', 'sfx-oyun-kayit.json'), 'utf8'));
  for (const ad of ADLAR) {
    const f = path.join(WWW, 'sfx', 'oyun', `${ad}-1.m4a`);
    assert.ok(fs.existsSync(f), `dosya yok: ${ad}-1.m4a`);
    const boy = fs.statSync(f).size;
    assert.ok(boy >= 1000 && boy <= 30720, `boyut aralık dışı: ${ad} ${boy}`);
    const k = kayit.sesler[ad];
    assert.ok(k, `kayıt yok: ${ad}`);
    assert.equal(k.grup, 'c', `grup c değil: ${ad}`);
    assert.equal(k.surum_sayisi, 1, `sürüm sayısı 1 değil: ${ad}`);
    const sure = k.surumler[0].olcum.sure;
    if (ad.endsWith('Buyuk')) assert.ok(sure >= 0.40 && sure <= 1.15, `Buyuk süre aralık dışı: ${ad} ${sure}`);
    else assert.ok(sure >= 0.15 && sure <= 0.75, `kısa süre aralık dışı: ${ad} ${sure}`);
  }
});

await sina('c) kademe eşlemesi', async () => {
  const { p, ctx, hatalar } = await sayfaAc();
  TUM_HATALAR.push(...hatalar);
  for (const k of KARAKTER) {
    const r = await p.evaluate((k) => {
      const out = [];
      eforSifirla(); out.push(eforSes(k, { kademe: 1 }, 1000)); out.push(window.__efor.at(-1));
      eforSifirla(); out.push(eforSes(k, { kademe: 2 }, 1000)); out.push(window.__efor.at(-1));
      eforSifirla(); out.push(eforSes(k, { kademe: 3 }, 1000)); out.push(window.__efor.at(-1));
      return out;
    }, k);
    const ADk = AD(k);
    assert.equal(r[0], true, `k1 true değil: ${k}`);
    assert.equal(r[1].ad, ADk, `k1 ad: ${k}`);
    assert.equal(r[1].carp, 0.865, `k1 carp: ${k}`);
    assert.deepEqual(r[1].aralik, [0.97, 1.03], `k1 aralik: ${k}`);
    assert.equal(r[2], true, `k2 true değil: ${k}`);
    assert.equal(r[3].ad, ADk, `k2 ad: ${k}`);
    assert.equal(r[3].carp, 1, `k2 carp: ${k}`);
    assert.deepEqual(r[3].aralik, [0.97, 1.03], `k2 aralik: ${k}`);
    assert.equal(r[4], true, `k3 true değil: ${k}`);
    assert.equal(r[5].ad, ADk + 'Buyuk', `k3 ad: ${k}`);
    assert.equal(r[5].carp, 1, `k3 carp: ${k}`);
    assert.deepEqual(r[5].aralik, [0.97, 1.03], `k3 aralik: ${k}`);
  }
  await ctx.close();
});

await sina('d) bilinmeyen karakter / sup yok', async () => {
  const { p, ctx, hatalar } = await sayfaAc();
  TUM_HATALAR.push(...hatalar);
  const r = await p.evaluate(() => {
    eforSifirla();
    const a = eforSes('yok', { kademe: 2 }, 1000);
    const c = eforSes('kinkin', null, 1000);
    return { a, c, n: window.__efor.length };
  });
  assert.equal(r.a, false);
  assert.equal(r.c, false);
  assert.equal(r.n, 0);
  await ctx.close();
});

await sina('e) ortak ara 250 ms', async () => {
  const { p, ctx, hatalar } = await sayfaAc();
  TUM_HATALAR.push(...hatalar);
  const r = await p.evaluate(() => {
    eforSifirla();
    const a = eforSes('kinkin', { kademe: 1 }, 1000);
    const c = eforSes('gul', { kademe: 1 }, 1200);
    const d = eforSes('gul', { kademe: 1 }, 1250);
    return { a, c, d };
  });
  assert.equal(r.a, true);
  assert.equal(r.c, false);
  assert.equal(r.d, true);
  await ctx.close();
});

await sina('f) eşzamanlılık en çok 2', async () => {
  const { p, ctx, hatalar } = await sayfaAc();
  TUM_HATALAR.push(...hatalar);
  const r = await p.evaluate(() => {
    eforSifirla();
    const a = eforSes('kinkin', { kademe: 3 }, 1000);
    const c = eforSes('gul', { kademe: 3 }, 1300);
    const d = eforSes('veryi', { kademe: 1 }, 1600);
    const e = eforSes('veryi', { kademe: 1 }, 2150);
    return { a, c, d, e };
  });
  assert.equal(r.a, true);
  assert.equal(r.c, true);
  assert.equal(r.d, false);
  assert.equal(r.e, true);
  await ctx.close();
});

await sina('g) audio false dönerse zaman kaydı değişmez', async () => {
  const { p, ctx, hatalar } = await sayfaAc();
  TUM_HATALAR.push(...hatalar);
  const r = await p.evaluate(() => {
    eforSifirla();
    const eski = audio.eforKinkin;
    audio.eforKinkin = () => false;
    const a = eforSes('kinkin', { kademe: 1 }, 1000);
    audio.eforKinkin = eski;
    const c = eforSes('gul', { kademe: 1 }, 1010);
    return { a, c };
  });
  assert.equal(r.a, false);
  assert.equal(r.c, true);
  await ctx.close();
});

await sina('h) hacim efekt sesinden kısık', async () => {
  const sentez = fs.readFileSync(path.join(WWW, 'ses-sentez.js'), 'utf8');
  const mE = sentez.match(/superEnerji:\s*(0\.\d+)/); // SES_HACIM (BOSLUK'taki ms değeri değil)
  const mY = sentez.match(/superYildirim:\s*(0\.\d+)/);
  assert.ok(mE && mY, 'superEnerji/superYildirim hacmi bulunamadı');
  const superEnerji = parseFloat(mE[1]);
  const superYildirim = parseFloat(mY[1]);
  const efrSatirlari = sentez.split('\n').filter((s) => s.includes('// EFR1') || /efor\w+:\s*0\.(52|60)/.test(s));
  assert.ok(efrSatirlari.some((s) => s.includes('0.52')), 'EFR1 0.52 yok');
  assert.ok(efrSatirlari.some((s) => s.includes('0.60')), 'EFR1 0.60 yok');
  assert.ok(0.52 * 0.865 < superEnerji, 'kademe1 hacmi superEnerji altında değil');
  assert.ok(0.52 < superEnerji, 'kademe2 hacmi superEnerji altında değil');
  assert.ok(0.60 < superYildirim, 'kademe3 hacmi superYildirim altında değil');
});

await sina('i) gerçek motor yolu: 24 audio fonksiyonu', async () => {
  const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 1 });
  const p = await ctx.newPage();
  const hatalar = [];
  p.on('pageerror', (e) => hatalar.push(e.stack || e.message));
  await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick|workers\.dev|oyundar\.net/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof eforSes === 'function' && typeof audio === 'object' && audio);
  const eksik = await p.evaluate((adlar) => adlar.filter((ad) => typeof audio[ad] !== 'function'), ADLAR);
  assert.deepEqual(eksik, [], `eksik audio fonksiyonları: ${eksik.join(',')}`);
  TUM_HATALAR.push(...hatalar);
  await ctx.close();
});

await sina('j) sayfa hatası yok', async () => {
  assert.deepEqual(TUM_HATALAR, [], `sayfa hataları: ${TUM_HATALAR.join(' | ')}`);
});

for (const s of sonuclar) console.log(s);
await b.close();
sunucu.close();
const bas = sonuclar.filter((s) => s.startsWith('✗')).length;
console.log(`efr1: ${sonuclar.length - bas}/${sonuclar.length}`);
if (bas) process.exit(1);
