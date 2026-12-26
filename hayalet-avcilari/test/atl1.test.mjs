// ATL1 (7 Aralık 2026): avcı duruş atlası (araclar/avci_atlas.mjs, www/avci-atlas.js, www/gorsel/atlas) ve oyundaki okuyucusu.
//   a) bayrak KAPALI (varsayılan): atlas dizini/sayfası indirilmez, AVCI_ATLAS yok, canlı pişirme ve çizici eskisi gibi
//   b) ?atlas=0 localStorage'daki "1"i ezer; ?atlas=1 açar
//   c) piksel karşılaştırması: atlas karesi (gövde + silah katmanı) ↔ aynı kamerada canlı pişirilen tam kare (örneklem: avcı × silah × yön × duruş × nişan)
//      - ateş dışı duruşlarda fark eşiği; ateş duruşlarında gövde geri tepme SINIFI yaklaşıklığı için ayrı (gevşek) eşik; fark görüntüleri PNG (ATL1_FARK_KLASOR)
//   d) namlu ucu: atlas ↔ canlı (piksel)
//   e) adım bilgisi (ayak kilidi): atlas ↔ canlı
//   f) ?atlas=1 oyun 20 sn: hata yok, pişirme sayacı 0, çizici kurulmamış, avcı ve bot her karede çizilir, duruşlar (yürüme/ateş/dönme) değişir, mermi namludan çıkar
//   g) atlasta olmayan avcı/silah canlı pişirmeye düşer (çizici o zaman kurulur)
//   h) yeni kodda Math.random yok
// Çalıştırma: node test/atl1.test.mjs   (ortam: PLAYWRIGHT_MODULE, CHROMIUM; ATL1_FARK_KLASOR: fark PNG klasörü)
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WWW = path.join(KOK, 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const FARK_KLASOR = process.env.ATL1_FARK_KLASOR || path.join(os.tmpdir(), 'atl1-fark');
fs.mkdirSync(FARK_KLASOR, { recursive: true });
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4', '.ogg': 'audio/ogg', '.glb': 'model/gltf-binary' };
const istekler = []; // sunucuya gelen yollar
const sunucu = http.createServer((q, r) => {
  const yol = decodeURIComponent(new URL(q.url, 'http://x').pathname);
  istekler.push(yol);
  const f = path.join(WWW, yol.replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;
const sonuclar = [];
let dustu = 0;
function sina(ad, fn) {
  try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { dustu++; sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); }
}
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--autoplay-policy=no-user-gesture-required', '--enable-unsafe-swiftshader'] });

async function sayfaAc(sorgu, ek, onizlemeYok) {
  const hatalar = [];
  const p = await b.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2 });
  p.on('pageerror', (e) => hatalar.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::ERR|Firebase SDK/.test(m.text())) hatalar.push('konsol: ' + m.text()); });
  if (onizlemeYok) { // menü önizlemesi canlı 3D kalır (çizici kurar); oyun sınamasında bastırılır: gerçekten çizicisiz oyun denenir. Çağrılar da burada sayılır.
    await p.addInitScript(() => {
      let api = null;
      window.__atl = { ciz: {}, namluAtis: 0, namluAtisNull: 0, onizlemeBastirilan: 0 };
      const sarmala = (v, ad, fn) => { let gercek = v[ad]; Object.defineProperty(v, ad, { configurable: true, get() { return fn(gercek); }, set(f) { gercek = f; } }); };
      Object.defineProperty(window, 'UcAvci', { configurable: true, get() { return api; }, set(v) {
        api = v;
        if (!v || typeof v !== 'object') return;
        sarmala(v, 'ciz', (g) => (c, o) => {
          const k = (o && o.kimlik) || '?';
          if (String(k).indexOf('onizleme') === 0) { window.__atl.onizlemeBastirilan++; return false; }
          const r = g(c, o); const e = window.__atl.ciz[k] || (window.__atl.ciz[k] = { dogru: 0, yanlis: 0 }); r ? e.dogru++ : e.yanlis++; return r;
        });
        sarmala(v, 'namluAtis', (g) => (...a) => { const r = g(...a); if (r) window.__atl.namluAtis++; else window.__atl.namluAtisNull++; return r; });
      } });
    });
  }
  await p.addInitScript((ek) => {
    localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
    if (ek) for (const [k, v] of Object.entries(ek)) localStorage.setItem(k, v);
  }, ek || null);
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres + (sorgu || ''), { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGameParcali === 'function' && window.UcAvci && UcAvci.hazir === true && window.ONY1, null, { timeout: 60000 });
  return { p, hatalar };
}
const atlasIstek = (liste) => liste.filter((y) => /\/gorsel\/atlas\/|avci-atlas\.js/.test(y));

// ---------- a) bayrak kapalı ----------
{
  istekler.length = 0;
  const { p, hatalar } = await sayfaAc('');
  await p.waitForTimeout(2500);
  const d = await p.evaluate(() => ({ atlas: typeof window.AVCI_ATLAS, say: UcAvci._sayac(), renderVar: UcAvci._test.renderVar() }));
  sina('a) bayrak kapalı: atlas dosyası istenmez', () => assert.deepEqual(atlasIstek(istekler), []));
  sina('a) bayrak kapalı: AVCI_ATLAS yok, çizici kurulu, menü ısınması canlı pişirir', () => {
    assert.equal(d.atlas, 'undefined'); assert.equal(d.say.atlasAcik, false); assert.equal(d.renderVar, true); assert.ok(d.say.bake > 100, 'bake ' + d.say.bake);
  });
  sina('a) bayrak kapalı: sayfa hatası yok', () => assert.deepEqual(hatalar, []));
  await p.close();
}
// ---------- b) ?atlas=0 localStorage'ı ezer ----------
{
  istekler.length = 0;
  const { p } = await sayfaAc('?atlas=0', { hayaletAvcilariAtlas: '1' });
  await p.waitForTimeout(1500);
  const d = await p.evaluate(() => ({ atlas: UcAvci._sayac().atlasAcik, renderVar: UcAvci._test.renderVar() }));
  sina('b) ?atlas=0 localStorage "1"i ezer (atlas kapalı, çizici kurulu, dosya istenmez)', () => { assert.equal(d.atlas, false); assert.equal(d.renderVar, true); assert.deepEqual(atlasIstek(istekler), []); });
  await p.close();
}
{
  const { p } = await sayfaAc('', { hayaletAvcilariAtlas: '1' });
  const d = await p.evaluate(() => UcAvci._sayac().atlasAcik);
  sina('b) localStorage hayaletAvcilariAtlas="1" atlası açar', () => assert.equal(d, true));
  await p.close();
}

// ---------- atlas açık sayfa: c, d, e, g ----------
const { p: pa, hatalar: hataA } = await sayfaAc('?atlas=1');
await pa.waitForFunction(() => { const s = UcAvci._sayac(); return s.atlas && s.atlas.dizin === 2; }, null, { timeout: 30000 });
const dizin = await pa.evaluate(() => { const a = UcAvci._test.atlasNesne(); const d = a.dizin(); return { modeller: a.modeller(), d: { sinif: d.sinif, boyut: d.boyut } }; });
sina(`?atlas=1: dizin yüklendi (${dizin.modeller.join(', ')})`, () => assert.ok(dizin.modeller.includes('kinkin') && dizin.modeller.includes('bot')));

// Modelleri ve sayfaları yükle, canlı modeller de hazır olsun (karşılaştırma için)
const hazirla = (ornekModeller) => pa.evaluate(async (liste) => {
  const T = UcAvci._test;
  for (const [k, c, g] of liste) {
    const kk = T.karakterKutu(k, c);
    for (let i = 0; i < 300; i++) { const a = T.atlasKare(k, c, g, 0, 'idle', false, 0, kk.alt - kk.ust); if (a && a !== 1) break; await new Promise((r) => setTimeout(r, 100)); }
    T.rigAl(k, c, '');
    for (let i = 0; i < 300 && !T.modelHazir(k, c); i++) await new Promise((r) => setTimeout(r, 100));
    T.rigAl(k, c, g);
  }
  await T.silahBekle(); await new Promise((r) => setTimeout(r, 400));
  return true;
}, ornekModeller);
const MODELLER = [['kinkin', 0, ''], ['kinkin', 0, 'baloncuk'], ['kinkin', 0, 'bazuka'], ['kinkin', 0, 'lazer'], ['kinkin', 0, 'yesil'], ['kinkin', 0, 'pompali'], ['kinkin', 0, 'yildiz'], ['kinkin', 0, 'ejder'], ['kinkin', 0, 'gokkusagi'], ['kinkin', 3, ''], ['bot', 0, '']];
await hazirla(MODELLER);

// c) piksel karşılaştırması
const ornek = [];
for (const [k, c, g] of MODELLER) {
  const dirler = g === '' ? [0, 3, 5, 8, 11, 13, 15] : [1, 4, 8, 12];
  for (const d of dirler) {
    for (const [poz, kare, ni] of [['idle', 0, false], ['idle', 2, true], ['walk', 1, false], ['walk', 5, true], ['shoot', 0, true], ['shoot', 1, true]]) {
      if (g !== '' && poz === 'idle' && d !== 8) continue;
      ornek.push({ k, c, g, d, poz, kare, ni });
    }
  }
}
ornek.push({ k: 'kinkin', c: 0, g: '', d: 4, poz: 'ozel:sevinc', kare: 3, ni: false }, { k: 'kinkin', c: 0, g: 'bazuka', d: 10, poz: 'ozel:sevinc', kare: 6, ni: false });
const kars = await pa.evaluate(async ({ ornek, sinif }) => {
  const T = UcAvci._test, W = 288, O = (W - 160) / 2, out = [], gor = [];
  const bos = () => { const c = document.createElement('canvas'); c.width = c.height = W; return c; };
  for (const o of ornek) {
    const kk = T.karakterKutu(o.k, o.c), kkBoy = kk.alt - kk.ust;
    const a = T.atlasKare(o.k, o.c, o.g, o.d, o.poz, o.ni, o.kare, kkBoy, 0.7);
    if (!a || a === 1) { out.push({ ...o, hata: 'atlas kaydı yok: ' + a }); continue; }
    // gövde referansı: ateşte atlasın gövde katmanı gibi geri tepme SINIFI temsil gücüyle (araç aynı yolu izler); öbür duruşlarda güç etkisiz
    const gucu = typeof tepmeGucu === 'function' ? tepmeGucu(o.g) : 0.25, rep = sinif[Math.max(0, sinif.findIndex((x) => gucu <= x[0]))][1];
    const gv = T.katmanPise(o.k, o.c, 'baloncuk', o.d, o.poz, o.kare, o.ni, { katman: 'govde', tepGuc: o.poz === 'shoot' ? rep : undefined });
    const tam = T.katmanPise(o.k, o.c, o.g, o.d, o.poz, o.kare, o.ni, { katman: 'tam', zoom: gv.zoom });
    const A = bos(), ac = A.getContext('2d'), L = bos(), lc = L.getContext('2d');
    ac.fillStyle = lc.fillStyle = '#6b8'; ac.fillRect(0, 0, W, W); lc.fillRect(0, 0, W, W); // karşılaştırma düz zemin üstünde (görünen fark; şeffaf kenarların ham rengi sayılmaz)
    ac.drawImage(a.gBmp, a.gx, a.gy, a.gw, a.gh, a.gox + O, a.goy + O, a.gw, a.gh);
    if (a.sBmp) ac.drawImage(a.sBmp, a.sx, a.sy, a.sw, a.sh, a.sox + O, a.soy + O, a.sw, a.sh);
    if (tam.canvas) lc.drawImage(tam.canvas, tam.ox + O, tam.oy + O);
    const x = ac.getImageData(0, 0, W, W).data, y = lc.getImageData(0, 0, W, W).data;
    let n = 0, buyuk = 0, top = 0;
    for (let i = 0; i < x.length; i += 4) {
      const m = Math.max(Math.abs(x[i] - y[i]), Math.abs(x[i + 1] - y[i + 1]), Math.abs(x[i + 2] - y[i + 2]));
      if (m < 3 && x[i] === 0x66 && x[i + 1] === 0xbb && x[i + 2] === 0x88 && y[i] === 0x66 && y[i + 1] === 0xbb && y[i + 2] === 0x88) continue; // iki tarafta da boş zemin
      n++;
      if (m > 40) buyuk++; top += m;
    }
    // namlu ucu ve taban noktaları (atlas ↔ canlı), piksel (kare tuvali)
    const namluFark = Math.hypot(a.namluX0 - tam.namlu.x, a.namluY0 - tam.namlu.y);
    const tabanFark = Math.max(Math.hypot(a.tabanSag.x - gv.tabanSag.x, a.tabanSag.y - gv.tabanSag.y), Math.hypot(a.tabanSol.x - gv.tabanSol.x, a.tabanSol.y - gv.tabanSol.y));
    // ekran ölçeği: atlas (gövde silahsız ölçülür, silah satırındaki çarpanla canlıya getirilir) ↔ canlı yol (silahlı sınır kutusu); 1 = aynı boy
    const canli = T.canliPise(o.k, o.c, o.g, o.d, o.poz, o.kare, o.ni, 160);
    const olcekOran = (a.olcek * gv.zoom) / (canli.olcek * canli.zoom);
    const r = { ...o, n, oran: n ? buyuk / n : 0, ort: n ? top / n : 0, namluFark, tabanFark, izFark: Math.abs(a.izH - gv.izH) / gv.izH, olcekFark: Math.abs(olcekOran - 1) };
    out.push(r);
    // fark görüntüsü: [atlas | canlı | fark x4]; yalnız ilk 40 örnek ve oranı en kötü olanlar için sonra seçilir
    const F = document.createElement('canvas'); F.width = W * 3; F.height = W; const fc = F.getContext('2d');
    fc.drawImage(A, 0, 0); fc.drawImage(L, W, 0);
    const di = fc.createImageData(W, W);
    for (let i = 0; i < x.length; i += 4) { const m = Math.min(255, 4 * Math.max(Math.abs(x[i] - y[i]), Math.abs(x[i + 1] - y[i + 1]), Math.abs(x[i + 2] - y[i + 2]))); di.data[i] = di.data[i + 1] = di.data[i + 2] = m; di.data[i + 3] = 255; }
    fc.putImageData(di, 2 * W, 0);
    gor.push([r.oran, F.toDataURL('image/png'), `${o.k}-${o.c}-${o.g || 'imza'}-d${o.d}-${o.poz.replace(':', '')}${o.kare}${o.ni ? 'N' : ''}`, o.poz === 'shoot']);
  }
  gor.sort((p, q) => q[0] - p[0]);
  return { out, gor: [...gor.filter((g) => !g[3]).slice(0, 12), ...gor.filter((g) => g[3]).slice(0, 12)] };
}, { ornek, sinif: dizin.d.sinif });
const yaz = (ad, url) => fs.writeFileSync(path.join(FARK_KLASOR, ad + '.png'), Buffer.from(url.split(',')[1], 'base64'));
kars.gor.forEach(([oran, url, ad], i) => yaz(`fark-${String(i).padStart(2, '0')}-${ad}-${(oran * 100).toFixed(1)}`, url));
const ateksiz = kars.out.filter((r) => !r.hata && r.poz !== 'shoot'), ates = kars.out.filter((r) => !r.hata && r.poz === 'shoot');
const enKotu = (l, ad) => l.reduce((a, r) => (r[ad] > a[ad] ? r : a), l[0]);
const ozet = (l) => `${l.length} örnek, >40 fark oranı en çok %${(100 * enKotu(l, 'oran').oran).toFixed(2)}, ortalama fark en çok ${enKotu(l, 'ort').ort.toFixed(2)}`;
console.log('piksel: ateş dışı', ozet(ateksiz), '| ateş', ozet(ates));
console.log('namlu farkı en çok', enKotu(kars.out.filter((r) => !r.hata), 'namluFark').namluFark.toFixed(2), 'px; taban noktası farkı en çok', enKotu(kars.out.filter((r) => !r.hata), 'tabanFark').tabanFark.toFixed(2), 'px; ölçek yüksekliği farkı en çok %', (100 * enKotu(kars.out.filter((r) => !r.hata), 'izFark').izFark).toFixed(3));
sina('c) örneklemin hepsinde atlas kaydı var', () => assert.deepEqual(kars.out.filter((r) => r.hata), []));
{
  const ort = (l) => l.reduce((a, r) => a + r.ort, 0) / Math.max(1, l.length);
  const med = (l, ad) => { const d = l.map((r) => r[ad]).sort((a, b) => a - b); return d[Math.floor(d.length / 2)]; };
  console.log(`ortalama fark: ateş dışı ${ort(ateksiz).toFixed(2)} (ortanca >40 oranı %${(100 * med(ateksiz, 'oran')).toFixed(2)}), ateş ${ort(ates).toFixed(2)} (%${(100 * med(ates, 'oran')).toFixed(2)}); silaha göre:`,
    [...new Set(ateksiz.map((r) => r.g || 'imza'))].map((g) => `${g} ${ort(ateksiz.filter((r) => (r.g || 'imza') === g)).toFixed(1)}`).join(', '));
}
// Eşikler ölçümden: WebP q85 kayıplı sıkıştırma (kenarlarda ±8-14 seviye) + kenar yumuşatma; katman birleşiminin kendisi kayıpsız denemede ortalama 0,1 fark verir (araclar/avci_atlas.mjs gerekçesi)
sina(`c) ateş dışı duruşlar canlı kareyle aynı (>40 fark oranı ≤ %7, ortalama ≤ 16): ${ozet(ateksiz)}`, () => {
  assert.ok(enKotu(ateksiz, 'oran').oran <= 0.07, 'oran ' + enKotu(ateksiz, 'oran').oran + ' ' + JSON.stringify(enKotu(ateksiz, 'oran')));
  assert.ok(enKotu(ateksiz, 'ort').ort <= 16, 'ort ' + enKotu(ateksiz, 'ort').ort);
});
sina(`c) ateş duruşları (gövde tepme sınıfı yaklaşıklığı): ${ozet(ates)}`, () => {
  assert.ok(enKotu(ates, 'oran').oran <= 0.16, 'oran ' + enKotu(ates, 'oran').oran); assert.ok(enKotu(ates, 'ort').ort <= 24, 'ort ' + enKotu(ates, 'ort').ort);
});
sina('d) namlu ucu atlas ↔ canlı: en çok 1,5 px', () => assert.ok(enKotu(kars.out.filter((r) => !r.hata), 'namluFark').namluFark <= 1.5));
sina(`e) ekran ölçeği (silahlı canlı yol ↔ atlas çarpanı): en çok %${(100 * enKotu(kars.out.filter((r) => !r.hata), 'olcekFark').olcekFark).toFixed(2)} fark (sınır %2,5; ateşte sınıf yaklaşıklığı dahil)`, () => assert.ok(enKotu(kars.out.filter((r) => !r.hata), 'olcekFark').olcekFark <= 0.025));
sina('e) ayak taban noktaları atlas ↔ canlı: en çok 0,25 px; ölçek yüksekliği aynı', () => {
  assert.ok(enKotu(kars.out.filter((r) => !r.hata), 'tabanFark').tabanFark <= 0.25, 'taban ' + enKotu(kars.out.filter((r) => !r.hata), 'tabanFark').tabanFark);
  assert.ok(enKotu(kars.out.filter((r) => !r.hata), 'izFark').izFark <= 0.003);
});

// e) adım bilgisi atlas ↔ canlı (aynı avcı: canlı yol bayrak kapalı sayfada hesaplanır)
const adimA = await pa.evaluate(() => { const U = UcAvci; const o = []; for (const [d, n] of [[2, false], [6, true], [11, false]]) { const b = U.adimBilgi('kinkin', 0, '', 70, d, n); o.push(b && { ex: b.ex, ey: b.ey, sh: [...b.sh[0], ...b.sh[1]] }); } return o; });
{
  const { p } = await sayfaAc('');
  const adimL = await p.evaluate(async () => {
    const U = UcAvci, T = U._test; T.rigAl('kinkin', 0, ''); for (let i = 0; i < 300 && !T.modelHazir('kinkin', 0); i++) await new Promise((r) => setTimeout(r, 100));
    const o = []; for (const [d, n] of [[2, false], [6, true], [11, false]]) { const b = U.adimBilgi('kinkin', 0, '', 70, d, n); o.push(b && { ex: b.ex, ey: b.ey, sh: [...b.sh[0], ...b.sh[1]] }); } return o;
  });
  await p.close();
  const kb = adimA.map((a, i) => (a && adimL[i] ? { ex: Math.abs(a.ex - adimL[i].ex), ey: Math.abs(a.ey - adimL[i].ey), sh: Math.max(...a.sh.map((v, j) => Math.abs(v - adimL[i].sh[j]))), uz: Math.hypot(adimL[i].ex, adimL[i].ey) } : null));
  console.log('adım bilgisi farkı (px, 70 boyutunda):', JSON.stringify(kb.map((k) => k && { ex: +k.ex.toFixed(2), ey: +k.ey.toFixed(2), sh: +k.sh.toFixed(2), uz: +k.uz.toFixed(1) })));
  sina('e) adım bilgisi (ayak kilidi) atlas ↔ canlı: adım vektörü farkı ≤ %6, kayma tablosu ≤ 1,2 px', () => {
    for (const k of kb) { assert.ok(k, 'adım bilgisi yok'); assert.ok(Math.max(k.ex, k.ey) <= 0.06 * k.uz + 0.3, 'ex/ey ' + JSON.stringify(k)); assert.ok(k.sh <= 1.2, 'sh ' + k.sh); }
  });
}

// g) atlasta olmayan avcı canlı pişirmeye düşer
{
  const g = await pa.evaluate(async () => {
    const U = UcAvci, T = U._test;
    const once = { r: T.renderVar(), s: U._sayac() };
    const kornetAtlas = T.atlasKare('kornet', 0, '', 0, 'idle', false, 0, 86);
    const silahYok = T.atlasKare('kinkin', 0, 'olmayansilah', 0, 'idle', false, 0, 86);
    const cv = document.createElement('canvas'); cv.width = cv.height = 200; const ctx = cv.getContext('2d');
    let ciz = false;
    for (let i = 0; i < 300 && !ciz; i++) { ciz = U.ciz(ctx, { charKey: 'kornet', costumeIdx: 0, x: 100, y: 100, size: 70, aci: 0.5, kimlik: 'atl1-yedek', gunKey: '' }); await new Promise((r) => setTimeout(r, 100)); }
    return { kornetAtlas, silahYok, ciz, renderSonra: T.renderVar(), yedek: U._sayac().atlasYedek, oncekiRender: once.r };
  });
  sina(`g) atlasta olmayan avcı (kornet) ve silah canlı pişirmeye düşer (çizici kuruldu: ${g.renderSonra}, yedek kare ${g.yedek})`, () => {
    assert.equal(g.kornetAtlas, 0); assert.equal(g.silahYok, 0); assert.equal(g.ciz, true); assert.equal(g.renderSonra, true); assert.ok(g.yedek >= 1);
  });
}
sina('atlas açık sayfa: hata yok (karşılaştırma)', () => assert.deepEqual(hataA, []));
await pa.close();

// ---------- f) ?atlas=1 oyun ----------
{
  const OYUN_MS = Number(process.env.ATL1_OYUN_MS || 22000);
  istekler.length = 0;
  const { p, hatalar } = await sayfaAc('?atlas=1', null, true);
  const once = await p.evaluate(() => ({ say: UcAvci._sayac(), render: UcAvci._test.renderVar() }));
  // kuruluş: avcı + bot atlas sayfaları inene dek beklenmez; yükleme göstergesi bunu bekler
  await p.evaluate(() => { window.__atl.poz = new Set(); window.__atl.dir = new Set(); window.__atl.kare = new Set(); window.ONY1.tavanMs = 20000; });
  const t0 = Date.now();
  await p.evaluate(() => { startGameParcali(); });
  await p.waitForFunction(() => game.running && !game._yukle, null, { timeout: 60000 });
  const yuklemeMs = Date.now() - t0;
  await p.evaluate(() => {
    const yonler = [[1, 0], [0, 1], [-1, 0], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0, 0]];
    let yi = 0;
    setInterval(() => {
      if (!game.player) return;
      const y = yonler[yi++ % yonler.length]; game.inputDir.x = y[0]; game.inputDir.y = y[1];
      game.player.invuln = 1e9; game.player.hp = game.player.maxHp;
      if (!game.levelTransitioning) game.bossSpawnTimer = 1e9;
    }, 700);
    // atış: hedef avcının sağında; mermi doğum noktası ↔ atlastan okunan namlu ucu (UcAvci.namluAtis); atış anı geri tepme ve nişan elle verilir (betikli sınama)
    window.__atl.mermiFark = [];
    setInterval(() => {
      const pl = game.player; if (!pl || pl.dead) return;
      const hedef = { x: pl.x + 150 * Math.cos(game.time || 0), y: pl.y + 150 * Math.sin(game.time || 0) };
      const once = game.projectiles.length;
      try { fireProjectile(hedef); } catch (e) { window.__atl.atisHata = String(e.message); }
      pl.shootRecoil = 1; pl.aimRaise = 1;
      setTimeout(() => { pl.shootRecoil = 0; pl.aimRaise = 0; }, 160);
      if (game.projectiles.length > once) { const m = game.projectiles[game.projectiles.length - 1]; const n = UcAvci.namluYerel && UcAvci.namluYerel('ben'); window.__atl.mermiFark.push([m.x - pl.x, m.y - pl.y, n ? n.x : null, n ? n.y : null]); }
    }, 900);
    setInterval(() => { const a = UcAvci.ayaklar('ben'); if (a) { window.__atl.poz.add(a.poz); window.__atl.kare.add(a.kare); } const d = UcAvci._test.aciOku('ben'); if (d !== null) window.__atl.dir.add(UcAvci._test.dirAl(d)); }, 40);
  });
  await p.waitForTimeout(OYUN_MS);
  const son = await p.evaluate(() => ({ say: UcAvci._sayac(), render: UcAvci._test.renderVar(), atl: { ...window.__atl, poz: [...window.__atl.poz], dir: [...window.__atl.dir], kare: [...window.__atl.kare] }, kosuyor: !!game.running, mermi: (game.bullets || []).length, olu: !!(game.player && game.player.dead) }));
  const s = son.say;
  console.log(`oyun: yükleme ${yuklemeMs} ms, atlastan ${s.atlasCiz} çizim, yedek ${s.atlasYedek}, bake ${s.bake}, render ${s.render}, indirilen ${JSON.stringify(s.atlas)}; çizim ${JSON.stringify(son.atl.ciz)}; poz ${son.atl.poz}; yön sayısı ${son.atl.dir.length}; namluAtis ${son.atl.namluAtis}/${son.atl.namluAtisNull}`);
  sina('f) oyun çalışıyor, sayfa hatası yok', () => { assert.equal(son.kosuyor, true); assert.deepEqual(hatalar, []); });
  sina(`f) pişirme sayacı 0 (bake, oyun, boş zaman, ısınma, yükleme) ve çizici kurulmamış (neden: ${s.rendererNeden}; bastırılan önizleme çağrısı ${son.atl.onizlemeBastirilan})`, () => {
    assert.equal(s.bake, 0); assert.equal(s.oyunBake, 0); assert.equal(s.bostaBake, 0); assert.equal(s.isinmaBake, 0); assert.equal(s.yuklemeBake, 0);
    assert.equal(son.render, false); assert.equal(s.renderer, false); assert.equal(s.rendererNeden, null); assert.equal(s.render, 0);
  });
  sina('f) kareler atlastan basıldı, canlı pişirmeye düşen yok', () => { assert.ok(s.atlasCiz > 300, 'atlasCiz ' + s.atlasCiz); assert.equal(s.atlasYedek, 0); });
  sina('f) avcı ve bot çizildi: UcAvci.ciz yanlış dönen kare yalnız yüklenirken (ilk saniyeler) olur', () => {
    for (const k of ['ben', 'bot']) { const e = son.atl.ciz[k]; assert.ok(e && e.dogru > 200, k + ' ' + JSON.stringify(e)); assert.ok(e.yanlis <= 0.02 * (e.dogru + e.yanlis) + 3, k + ' yanlış ' + e.yanlis + '/' + e.dogru); }
  });
  sina('f) duruşlar değişiyor: yürüme ve bekleme/ateş ve ≥ 4 yön', () => { assert.ok(son.atl.poz.includes('walk') && son.atl.poz.includes('idle'), 'poz ' + son.atl.poz); assert.ok(son.atl.dir.length >= 4, 'yön ' + son.atl.dir.length); assert.ok(son.atl.kare.length >= 3); });
  sina('f) atış: namlu atlastan okunur (namluAtis dolu döner), ateş duruşu çizildi, mermi namlu ucundan doğar (avcı merkezinden 2-120 px)', () => {
    assert.ok(!son.atl.atisHata, String(son.atl.atisHata)); assert.ok(son.atl.namluAtis > 3, 'namluAtis ' + son.atl.namluAtis + '/' + son.atl.namluAtisNull);
    assert.ok(son.atl.poz.includes('shoot'), 'poz ' + son.atl.poz);
    assert.ok(son.atl.mermiFark.length >= 3, 'mermi ' + son.atl.mermiFark.length);
    for (const [mx, my] of son.atl.mermiFark) assert.ok(Math.hypot(mx, my) >= 2 && Math.hypot(mx, my) <= 120, 'mermi doğum noktası avcı merkezinden ' + Math.hypot(mx, my).toFixed(1));
  });
  sina('f) yükleme göstergesi: atlas sayfaları yüklenirken oyun başlamaz (tavan 20 sn içinde)', () => assert.ok(yuklemeMs < 20000, 'yükleme ' + yuklemeMs));
  await p.close();
}

// ---------- f2) menü önizlemesi açıkken: çizici yalnız önizleme için kurulur, pişirme yok ----------
{
  const { p, hatalar } = await sayfaAc('?atlas=1');
  await p.waitForTimeout(2500);
  await p.evaluate(() => { window.ONY1.tavanMs = 20000; startGameParcali(); });
  await p.waitForFunction(() => game.running && !game._yukle, null, { timeout: 60000 });
  await p.waitForTimeout(5000);
  const s = await p.evaluate(() => UcAvci._sayac());
  sina(`f2) önizleme açıkken oyun: pişirme 0, canlı yedek 0, çizici varsa nedeni yalnız önizleme (neden: ${s.rendererNeden}, atlastan ${s.atlasCiz} çizim)`, () => {
    assert.equal(s.bake, 0); assert.equal(s.oyunBake, 0); assert.equal(s.atlasYedek, 0); assert.ok(s.atlasCiz > 100);
    assert.ok(s.rendererNeden === null || s.rendererNeden === 'onizleme', String(s.rendererNeden)); assert.deepEqual(hatalar, []);
  });
  await p.close();
}

// ---------- h) Math.random ----------
{
  const dosyalar = ['www/avci-atlas.js', 'araclar/avci_atlas.mjs', 'araclar/avci_atlas_paketle.py']; // sınama dosyası kendisi aranmaz
  const bul = dosyalar.filter((f) => fs.readFileSync(path.join(KOK, f), 'utf8').includes('Math.' + 'random'));
  const fark = spawnSync('git', ['diff', '-U0', '--', 'www/uc-avci.js'], { cwd: KOK, encoding: 'utf8' }).stdout || '';
  const ekler = fark.split('\n').filter((l) => l.startsWith('+') && !l.startsWith('+++') && l.includes('Math.' + 'random'));
  sina('h) yeni kodda Math.random yok', () => { assert.deepEqual(bul, []); assert.deepEqual(ekler, []); });
}

await b.close(); sunucu.close();
console.log('\n' + sonuclar.join('\n'));
const gecen = sonuclar.filter((s) => s.startsWith('✓')).length;
console.log(`\natl1: ${gecen}/${sonuclar.length} geçti`);
process.exit(dustu ? 1 : 0);
