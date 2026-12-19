// YUK1: ülkeye özel görseller (ulke-, pr-ulke-, yapi-) açılışta yüklenmez; Dünya Turu'nda ülke belli olunca yalnız o ülkeninkiler
// yüklenir. Çalıştırma: node test/yuk1.test.mjs   (Playwright + Chromium; ağ gerekmez)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4' };
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;
const LISTE = JSON.parse(fs.readFileSync(path.join(WWW, 'gorsel', 'liste.js'), 'utf8').match(/= (\{.*\});/)[1]);
const ULKE_RE = /^(?:pr-)?ulke-|^yapi-/;
const ulkeAnahtarlari = (kod) => Object.keys(LISTE).filter((k) => ULKE_RE.test(k) && (k.startsWith('pr-') ? k.split('-')[2] : k.split('-')[1]) === kod).sort();
const bayt = (ks) => ks.reduce((t, k) => t + fs.statSync(path.join(WWW, 'gorsel', k + '.webp')).size, 0);

const sonuclar = [];
const sina = (ad, ok, ek = '') => { sonuclar.push(`${ok ? '✓' : '✗'} ${ad}${ek ? ' ' + ek : ''}`); if (!ok) process.exitCode = 1; };
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
const hatalar = [];
async function sayfaAc(hepsi = false) {
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  p.on('pageerror', (e) => hatalar.push(e.message));
  p.istek = [];
  p.on('request', (q) => { const m = q.url().match(/\/gorsel\/([^/]+)\.webp$/); if (m) p.istek.push(decodeURIComponent(m[1])); });
  await p.addInitScript((hepsi) => {
    localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
    if (hepsi) window.GORSEL_HEPSI = true;
  }, hepsi);
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof gorsel === 'function');
  await p.waitForTimeout(2500);
  return p;
}
const bellek = (p) => p.evaluate(() => { let n = 0, bayt = 0; for (const k of Object.keys(GORSEL)) { const im = GORSEL[k]; if (im.naturalWidth > 0) { n++; bayt += im.naturalWidth * im.naturalHeight * 4; } } return { n, bayt }; });
const ulkeIstek = (p) => p.istek.filter((k) => ULKE_RE.test(k));
const ilgili = (a, b2) => JSON.stringify([...new Set(a)].sort()) === JSON.stringify([...new Set(b2)].sort());

try {
  // ---- Açılış (yeni) ----
  const p = await sayfaAc();
  const ac = { toplam: p.istek.length, ulke: ulkeIstek(p).length, bayt: bayt([...new Set(p.istek)]) };
  const acBellek = await bellek(p);
  sina('açılışta ülke resmi isteği 0', ac.ulke === 0, `(toplam ${ac.toplam} istek, ${ac.bayt} bayt, çözülmüş ${acBellek.n} resim / ${acBellek.bayt} bayt)`);
  sina('açılışta GORSEL\'de ülke anahtarı yok, liste bozulmadı', await p.evaluate(() => Object.keys(GORSEL).every((k) => !/^(?:pr-)?ulke-|^yapi-/.test(k)) && Object.keys(GORSEL_LISTESI).length > 1000));

  // Klasik bölüm: hiçbiri yüklenmez
  await p.evaluate(() => { startGame(); game.paused = true; for (let i = 0; i < 10; i++) render(); });
  await p.waitForTimeout(1200);
  sina('klasik bölümde ülke resmi isteği 0', ulkeIstek(p).length === 0, `(${ulkeIstek(p).length})`);

  // ---- TR turu ----
  const tr = ulkeAnahtarlari('TR');
  const once = await p.evaluate(() => { startGame({ tur: true, ulke: ulkeKodla('TR').sira }); game.paused = true; for (let i = 0; i < 10; i++) render(); return { ilk: gorsel('ulke-TR-1'), oyun: game.dunyaTuru, kod: turUlkesi().kod }; });
  sina('TR turu başladı, resim gelmeden gorsel() null', once.oyun && once.kod === 'TR' && once.ilk === null);
  await p.waitForFunction((n) => Object.keys(GORSEL).filter((k) => /^(?:pr-)?ulke-TR-|^yapi-TR-/.test(k)).length === n, tr.length, { timeout: 10000 });
  await p.waitForTimeout(400);
  sina('TR turunda yalnız TR anahtarları istenir', ilgili(ulkeIstek(p), tr) && tr.length >= 2, `(${ulkeIstek(p).length} istek, ${tr.length} TR anahtarı)`);

  // Resim gelince obje resimli çizilir (yedek kod çizimi yerine)
  const ciz = await p.evaluate(async () => {
    const tema = 'TR', tur = 'obje1';
    const o = { x: game.player.x + 40, y: game.player.y - 150, w: 120, h: 150 };
    objeKutusuUydur(o, tur, tema); engelOlustur(o, tur, tema, 1234); game.walls.push(o);
    const im = GORSEL['ulke-TR-1'];
    const od = CanvasRenderingContext2D.prototype.drawImage; let say = 0;
    CanvasRenderingContext2D.prototype.drawImage = function (a, ...r) { if (a === im) say++; return od.call(this, a, ...r); };
    try { engelOnbellegiSil(); engelResmi(o); } finally { CanvasRenderingContext2D.prototype.drawImage = od; }
    return { say, var: !!im };
  });
  sina('resim gelince obje resimli çizilir', ciz.var && ciz.say > 0, `(drawImage ${ciz.say})`);

  // ---- Ülke değişimi ----
  const onceSay = p.istek.length;
  await p.evaluate(() => { startGame({ tur: true, ulke: ulkeKodla('DE').sira }); game.paused = true; for (let i = 0; i < 10; i++) render(); });
  const de = ulkeAnahtarlari('DE');
  await p.waitForFunction((n) => Object.keys(GORSEL).filter((k) => /^(?:pr-)?ulke-DE-|^yapi-DE-/.test(k)).length === n, de.length, { timeout: 10000 });
  const yeni = p.istek.slice(onceSay).filter((k) => ULKE_RE.test(k));
  sina('ülke değişince yenisi yüklenir (yalnız DE istenir)', ilgili(yeni, de) && de.length >= 2, `(${yeni.length})`);

  // Bellek sınırı: en çok 3 ülke; en eskisi bırakılır
  for (const kod of ['JP', 'FR']) {
    await p.evaluate((kod) => { startGame({ tur: true, ulke: ulkeKodla(kod).sira }); game.paused = true; for (let i = 0; i < 5; i++) render(); }, kod);
    await p.waitForFunction((n) => Object.keys(GORSEL).filter((k) => new RegExp(`^(?:pr-)?ulke-${n[0]}-|^yapi-${n[0]}-`).test(k)).length === n[1], [kod, ulkeAnahtarlari(kod).length], { timeout: 10000 });
  }
  const kalan = await p.evaluate(() => [...new Set(Object.keys(GORSEL).filter((k) => /^(?:pr-)?ulke-|^yapi-/.test(k)).map((k) => (k.startsWith('pr-') ? k.split('-')[2] : k.split('-')[1])))].sort());
  sina('en çok 3 ülke bellekte (TR, DE bırakılan sırayla: TR gitti)', JSON.stringify(kalan) === JSON.stringify(['DE', 'FR', 'JP']), JSON.stringify(kalan));
  // Bırakılan ülke yeniden istenirse yeniden yüklenir
  await p.evaluate(() => { startGame({ tur: true, ulke: ulkeKodla('TR').sira }); game.paused = true; for (let i = 0; i < 5; i++) render(); });
  await p.waitForFunction(() => !!gorsel('ulke-TR-1'), null, { timeout: 10000 });
  sina('bırakılan ülke yeniden istenince yüklenir', true);

  // Parçalı canlı obje (pr-ulke-PL-2-*): bütün parçalar ülkeyle birlikte istenir ve hazırlanır
  const s1 = p.istek.length, pl = ulkeAnahtarlari('PL');
  await p.evaluate(() => { startGame({ tur: true, ulke: ulkeKodla('PL').sira }); game.paused = true; for (let i = 0; i < 5; i++) render(); });
  await p.waitForFunction((ks) => ks.every((k) => !!gorsel(k)), pl, { timeout: 10000 });
  sina('parçalı obje (pr-ulke-PL-*) ülkeyle birlikte yüklenir', pl.some((k) => k.startsWith('pr-ulke-PL-')) && ilgili(p.istek.slice(s1).filter((k) => ULKE_RE.test(k)), pl) && await p.evaluate(() => objeParcaHazir('ulke-PL-2') !== null), `(${pl.length} anahtar)`);

  // Harita kurulunca ülke yüklemesi başlar (startGame; çizim döngüsü beklenmez)
  const s3 = p.istek.length;
  await p.evaluate(() => { startGame({ tur: true, ulke: ulkeKodla('ES').sira }); game.paused = true; });
  await p.waitForFunction((n) => Object.keys(GORSEL).filter((k) => /^(?:pr-)?ulke-ES-|^yapi-ES-/.test(k)).length === n, ulkeAnahtarlari('ES').length, { timeout: 10000 });
  sina('harita kurulunca ülke yüklemesi başlar (startGame ile)', ilgili(p.istek.slice(s3).filter((k) => ULKE_RE.test(k)), ulkeAnahtarlari('ES')));

  // Klasik bölüme dönüş: yeni istek yok
  const s2 = p.istek.length;
  await p.evaluate(() => { startGame(); game.paused = true; for (let i = 0; i < 10; i++) render(); });
  await p.waitForTimeout(800);
  sina('klasik bölüme dönünce yeni ülke isteği yok', p.istek.slice(s2).filter((k) => ULKE_RE.test(k)).length === 0);

  // Belirlenim: harita kurulumu yükleme durumuna bakmaz (yüklü / yüklü değil aynı duvarlar)
  const harita = (pp) => pp.evaluate(() => { startGame({ tur: true, ulke: ulkeKodla('IT').sira }); game.paused = true; return JSON.stringify([game.walls.map((o) => [o.x, o.y, o.w, o.h, o.tur]), game.waters && game.waters.map((o) => [o.x, o.y, o.w, o.h])]); });
  const hA = await harita(p); // IT henüz yüklü değil
  await p.waitForFunction(() => !!gorsel('ulke-IT-1'), null, { timeout: 10000 });
  const hB = await harita(p); // IT yüklü
  const pH = await sayfaAc(true);
  const hC = await harita(pH);
  sina('harita kurulumu belirlenimli (yüklü olmadan = yüklü = eski hepsi-yüklü yol)', hA === hB && hB === hC && hA.length > 100);

  // ---- Eski yol (önce) ve ölçüm ----
  const onceAc = { toplam: pH.istek.length, ulke: ulkeIstek(pH).length, bayt: bayt([...new Set(pH.istek)]) };
  await pH.waitForFunction((n) => Object.keys(GORSEL).length === n, Object.keys(LISTE).length, { timeout: 20000 });
  const onceBellek = await (async () => { const pp = await sayfaAc(true); const m = await bellek(pp); await pp.close(); return m; })();
  sina('GORSEL_HEPSI: eski yol hepsini yükler', onceAc.ulke === Object.keys(LISTE).filter((k) => ULKE_RE.test(k)).length, `(${onceAc.ulke})`);
  sonuclar.push(`ÖLÇÜM açılış isteği: önce ${onceAc.toplam} istek / ${onceAc.bayt} bayt (ülke ${onceAc.ulke}); sonra ${ac.toplam} istek / ${ac.bayt} bayt (ülke ${ac.ulke})`);
  sonuclar.push(`ÖLÇÜM açılış sonrası çözülmüş resim: önce ${onceBellek.n} resim / ${(onceBellek.bayt / 1048576).toFixed(1)} MB; sonra ${acBellek.n} resim / ${(acBellek.bayt / 1048576).toFixed(1)} MB`);
  const trM = await p.evaluate(() => { let n = 0, bayt = 0; for (const k of Object.keys(GORSEL)) if (/^(?:pr-)?ulke-|^yapi-/.test(k)) { n++; bayt += GORSEL[k].naturalWidth * GORSEL[k].naturalHeight * 4; } return { n, bayt }; });
  sonuclar.push(`ÖLÇÜM 3 ülke yüklüyken ülke resimleri: ${trM.n} resim / ${(trM.bayt / 1048576).toFixed(1)} MB`);
} finally {
  sina('sayfa hatası yok', hatalar.length === 0, hatalar.slice(0, 3).join(' | '));
  console.log(sonuclar.join('\n'));
  await b.close(); sunucu.close();
  console.log(process.exitCode ? 'YUK1: KIRMIZI' : 'YUK1: ✓ hepsi geçti');
}
