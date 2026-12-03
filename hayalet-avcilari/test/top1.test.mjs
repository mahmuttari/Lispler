// Hayalet Avcıları: TOP1 — para/elmas/zümrüt toplama efekti küçük parçalardan (tek parça toplama-halka kare resmi bırakıldı).
// Denetler: halka karesi eklenmez, birden çok parça (ışıma + 5-8 parça + 1-2 pırıltı) üretilir, parçalar süre sonunda temizlenir,
// toplam parçacık ≤ 60 (çok altın), az harekette yalnız kısa ışıma, elmas/zümrüt renkleri, resim yokken kod yedeği hatasız,
// kalp/güç eski yolda kalır. Çalıştırma: node hayalet-avcilari/test/top1.test.mjs   (Playwright + Chromium; ağ gerekmez)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.m4a': 'audio/mp4' };
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;
const sonuclar = [];
function sina(ad, fn) { try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${String(e.message).split('\n')[0]}`); } }
const ok = (c, m) => { if (!c) throw new Error(m || 'koşul sağlanmadı'); };
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
const hatalar = [];
try {
  const p = await b.newPage({ viewport: { width: 844, height: 390 } });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await p.waitForFunction(() => typeof toplamaEfekti === 'function' && typeof animTopParcalar !== 'undefined' && typeof animHazir === 'function', null, { timeout: 90000 });
  await p.waitForFunction(() => !!gorsel('tp-altin-1') && !!gorsel('tp-isima-1') && !!gorsel('tp-parilti-1') && !!gorsel('tp-kivilcim-1'), null, { timeout: 90000 }).catch(() => {});

  const r = await p.evaluate(() => {
    const o = {}, cv = document.createElement('canvas'); cv.width = cv.height = 200; const c = cv.getContext('2d');
    animEfektleri.length = 0; animTopParcalar.length = 0;
    toplamaEfekti({ kind: 'para', x: 100, y: 100 });
    o.halka = animEfektleri.filter((e) => e.ad === 'toplama-halka').length; o.efektSayi = animEfektleri.length;
    o.parca = animTopParcalar.length;
    o.sayim = { isima: animTopParcalar.filter((e) => e.tur === 'isima').length, parca: animTopParcalar.filter((e) => e.tur === 'parca').length, parilti: animTopParcalar.filter((e) => e.tur === 'parilti').length };
    o.maxAlfa = Math.max(...animTopParcalar.map((e) => e.alfa));
    const t0 = animTopParcalar[0].bas;
    o.sureMax = Math.max(...animTopParcalar.map((e) => e.sure + (e.bas - t0) / 1000));
    o.sureMin = Math.min(...animTopParcalar.map((e) => e.sure));
    const pc = animTopParcalar.filter((e) => e.tur === 'parca');
    o.yonler = new Set(pc.map((e) => Math.round(Math.atan2(e.vy, e.vx) * 4))).size;
    o.hizlar = new Set(pc.map((e) => Math.round(Math.hypot(e.vx, e.vy)))).size;
    animEfektleriCiz(c, t0 + 120); o.ortada = animTopParcalar.length;
    animEfektleriCiz(c, t0 + 2000); o.sonra = animTopParcalar.length;
    animTopParcalar.length = 0; toplamaEfekti({ kind: 'elmas', x: 50, y: 50 }); const e1 = animTopParcalar.map((e) => e.renk);
    animTopParcalar.length = 0; toplamaEfekti({ kind: 'zumrut', x: 50, y: 50 }); const e2 = animTopParcalar.map((e) => e.renk);
    o.renk = { elmas: e1.every((x) => x === TOPLA_RENK.elmas), zumrut: e2.every((x) => x === TOPLA_RENK.zumrut) };
    animTopParcalar.length = 0; toplamaEfekti({ kind: 'elmas', x: 100, y: 100 });
    try { animEfektleriCiz(c, animTopParcalar[0].bas + 100); o.cizim = true; } catch (e) { o.cizim = String(e); }
    const eskiGorsel = window.gorsel; window.gorsel = () => null;
    animTopParcalar.length = 0; toplamaEfekti({ kind: 'para', x: 100, y: 100 });
    try { animEfektleriCiz(c, animTopParcalar[0].bas + 100); o.yedek = true; } catch (e) { o.yedek = String(e); }
    window.gorsel = eskiGorsel;
    animTopParcalar.length = 0; for (let i = 0; i < 40; i++) toplamaEfekti({ kind: 'para', x: i * 5, y: 50 });
    o.tavan = animTopParcalar.length;
    animTopParcalar.length = 0;
    return o;
  });
  await p.emulateMedia({ reducedMotion: 'reduce' });
  const az = await p.evaluate(() => {
    animTopParcalar.length = 0; toplamaEfekti({ kind: 'para', x: 10, y: 10 });
    const o = { say: animTopParcalar.length, tur: animTopParcalar[0] && animTopParcalar[0].tur, sure: animTopParcalar[0] && animTopParcalar[0].sure };
    animTopParcalar.length = 0; return o;
  });
  await p.emulateMedia({ reducedMotion: 'no-preference' });
  const kalp = await p.evaluate(() => { animEfektleri.length = 0; toplamaEfekti({ kind: 'kalp', x: 1, y: 1 }); const o = animEfektleri.map((e) => e.tur + ':' + (e.ad || '')); animEfektleri.length = 0; return o; });

  sina('para toplanınca tek "toplama-halka" karesi eklenmez', () => { ok(r.halka === 0 && r.efektSayi === 0, JSON.stringify([r.halka, r.efektSayi])); });
  sina('birden çok parça: 1 ışıma + 5-8 parça + 1-2 pırıltı', () => {
    ok(r.sayim.isima === 1 && r.sayim.parca >= 5 && r.sayim.parca <= 8 && r.sayim.parilti >= 1 && r.sayim.parilti <= 2, JSON.stringify(r.sayim));
    ok(r.parca >= 7 && r.parca <= 11, String(r.parca));
  });
  sina('parçalar farklı yönlere ve hızlarda saçılır', () => { ok(r.yonler >= 4 && r.hizlar >= 4, JSON.stringify([r.yonler, r.hizlar])); });
  sina('yumuşak: saydamlık ≤ 0,85, süre 0,3-0,6 sn (gecikme dahil)', () => { ok(r.maxAlfa <= 0.85 && r.sureMin >= 0.3 && r.sureMax <= 0.6, JSON.stringify([r.maxAlfa, r.sureMin, r.sureMax])); });
  sina('parçalar süre sonunda temizlenir', () => { ok(r.ortada > 0 && r.sonra === 0, JSON.stringify([r.ortada, r.sonra])); });
  sina('elmas mavi, zümrüt yeşil tonlu', () => { ok(r.renk.elmas && r.renk.zumrut, JSON.stringify(r.renk)); });
  sina('çizim hatasız; resim yokken yedek noktalar hatasız', () => { ok(r.cizim === true && r.yedek === true, JSON.stringify([r.cizim, r.yedek])); });
  sina('çok altın aynı anda toplanınca parçacık ≤ 60', () => { ok(r.tavan <= 60, String(r.tavan)); });
  sina('az hareket: yalnız kısa yumuşak ışıma', () => { ok(az.say === 1 && az.tur === 'isima' && az.sure <= 0.3, JSON.stringify(az)); });
  sina('kalp toplama eski yolda kalır', () => { ok(kalp.length === 1 && !kalp[0].includes('toplama-halka'), JSON.stringify(kalp)); });
  sina('sayfa hatası yok', () => { ok(hatalar.length === 0, hatalar.join(' | ')); });
} finally { await b.close(); sunucu.close(); }
console.log(sonuclar.join('\n'));
if (sonuclar.some((s) => s.startsWith('✗'))) process.exit(1);
