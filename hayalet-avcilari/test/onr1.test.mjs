// KOY3 + ONR1 (29 Ara 2026): köyde biriken malzemenin işareti (yapının üstünde ve menüde) ve 🔧 Onarım Merkezi (zırhlar + botlar).
// Çalıştırma: node hayalet-avcilari/test/onr1.test.mjs   (PLAYWRIGHT_MODULE, CHROMIUM; ONR1_EKRAN=<klasör> ekran görüntüsü yazar)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const EKRAN = process.env.ONR1_EKRAN;
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.m4a': 'audio/mp4' };
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const sonuclar = [], hatalar = [];
function sina(ad, fn) { try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${String(e.message).slice(0, 400)}`); } }
const b = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
try {
  const ctx = await b.newContext({ viewport: { width: 412, height: 780 }, hasTouch: true, deviceScaleFactor: EKRAN ? 2 : 1 });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); });
  await p.goto(`http://127.0.0.1:${sunucu.address().port}/index.html?sunucu=0`, { waitUntil: 'load', timeout: 150000 });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof onrListe === 'function');
  const cek = async (ad) => { if (EKRAN) { await p.waitForTimeout(700); await p.screenshot({ path: path.join(EKRAN, ad + '.png') }); } };
  const gor = (id) => p.evaluate((i) => { const e = document.getElementById(i); return { yazi: e.textContent, acik: getComputedStyle(e).display !== 'none', anim: e.getAnimations().length, renk: getComputedStyle(e).backgroundColor }; }, id);

  // Boş köy, sağlam eşya: işaret yok
  await p.evaluate(() => { localStorage.setItem(VERSION_KEY, APP_VERSION); save.playerName = 'Deneme'; save.para = 100000; delete save.koy; delete save.canavar; save.zirhByChar = {}; save.bot1 = false; save.extraBot = false; goToMenu(); });
  let k = await gor('menu-koy-isaret'), o = await gor('menu-onarim-rozet');
  sina('boş köyde ve sağlam eşyada menüde işaret yok', () => { assert.ok(!k.acik); assert.ok(!o.acik); });

  // Köy
  await p.evaluate(() => { koyKayit().y = { ev: 2, firin: 1, kuyu: 1, degirmen: 1, demirci: 1, bahce: 3, cesme: 0, kule: 0 }; save.koy.son = ''; persistSave(); goToMenu(); });
  k = await gor('menu-koy-isaret');
  sina(`menüdeki köyde bekleyen malzemeler, hareketli (${k.yazi})`, () => { assert.ok(k.acik); assert.equal(k.yazi, '💰💎'); assert.ok(k.anim >= 1); });
  await p.evaluate(() => koyEkranAc());
  const balon = () => p.evaluate(() => { const s = document.querySelector('.koy-sahne').getBoundingClientRect(); return [...document.querySelectorAll('#koy-ekran .koy-urun')].map((e) => { const r = e.getBoundingClientRect(); return { k: e.dataset.k, y: e.textContent, ic: r.left >= s.left && r.right <= s.right && r.top >= s.top - 1, anim: e.getAnimations().length }; }); });
  let bl = await balon();
  sina(`yalnız ürün biriktiren yapıda balon: ev 800 💰, kuyu 5 💎, bahçe 750 💰 (${JSON.stringify(bl)})`, () => {
    assert.deepEqual(bl.map((x) => x.k), ['ev', 'kuyu', 'bahce']); assert.deepEqual(bl.map((x) => x.y), ['💰800', '💎5', '💰750']);
    for (const x of bl) { assert.ok(x.ic, x.k + ' sahnenin dışına taşıyor'); assert.ok(x.anim >= 1); }
  });
  await cek('koy');
  const once = await p.evaluate(() => [save.para, save.elmas || 0]);
  await p.evaluate(() => document.querySelector('.koy-urun[data-k="kuyu"]').click());
  const sonra = await p.evaluate(() => [save.para, save.elmas || 0, document.querySelectorAll('.koy-ucan').length]);
  bl = await balon(); k = await gor('menu-koy-isaret');
  sina('balona dokununca hepsi toplanır, balonlar ve menü işareti kaybolur', () => { assert.equal(sonra[0] - once[0], 1550); assert.equal(sonra[1] - once[1], 5); assert.equal(sonra[2], 3); assert.equal(bl.length, 0); assert.ok(!k.acik); });
  await p.evaluate(() => { save.koy.son = '2000-01-01'; save.canavar = { yum: 1, bolum: 3, cikti: 1, gor: 1, yem: { a: 0, r: 0, k: 0 } }; koyEkranYaz(); });
  bl = await balon();
  sina('ertesi gün işaret geri gelir; canavarı olana bahçe 🍓 gösterir', () => { assert.equal(bl.length, 3); assert.equal(bl[2].y, '🍓3'); });
  await p.evaluate(() => koyEkranKapat());

  // Onarım
  const kur = await p.evaluate(() => {
    const [a, c] = Object.keys(CHARACTERS).filter((x) => avciZirhListesi(x).length); const A = avciZirhListesi(a), C = avciZirhListesi(c);
    save.zirhByChar = { [a]: { sahip: { [A[0].id]: avciZirhAzami(A[0]) - 1, [A[1].id]: avciZirhAzami(A[1]) }, giyili: A[0].id } };
    window.__z = { a, c, A: A[0].id, C: C[0].id }; save.selectedChar = a; save.para = 100000; goToMenu(); return window.__z;
  });
  o = await gor('menu-onarim-rozet');
  sina(`yıpranmış tek zırh: turuncu 1 (${JSON.stringify(o)})`, () => { assert.ok(o.acik); assert.equal(o.yazi, '1'); assert.equal(o.renk, 'rgb(245, 158, 11)'); assert.ok(o.anim >= 1); });
  await p.evaluate(() => { const z = window.__z; save.zirhByChar[z.c] = { sahip: { [z.C]: 0 }, giyili: null }; save.bot1 = true; save.extraBot = true; save.botDayan = { b1: 0, b2: 40 }; goToMenu(); });
  o = await gor('menu-onarim-rozet');
  sina('kırık zırh ve bozuk bot eklenince kırmızı 4', () => { assert.equal(o.yazi, '4'); assert.equal(o.renk, 'rgb(239, 68, 68)'); });
  await p.evaluate(() => { save.koy.son = ''; goToMenu(); });
  await cek('menu');
  await p.tap('#menu-onarim');
  await p.waitForTimeout(300);
  const e1 = await p.evaluate(() => ({ acik: document.getElementById('onr-ekran').classList.contains('acik'), satir: [...document.querySelectorAll('.onr-satir')].map((x) => [x.classList.contains('kirik'), x.innerText.replace(/\s+/g, ' ')]), l: onr.liste.map((x) => [x.tur, x.kirik, x.bedel]), beklenen: [botTamirBedeli('b1'), botTamirBedeli('b2'), avciZirhOnarimBedeli(__z.a, __z.A), avciZirhOnarimBedeli(__z.c, __z.C)].reduce((a, c) => a + c, 0), tasma: document.querySelector('.onr-kutu').scrollWidth - document.querySelector('.onr-kutu').clientWidth }));
  sina(`merkez açılır: iki tür tek listede, kırıklar üstte (${JSON.stringify(e1.satir)})`, () => { assert.ok(e1.acik); assert.equal(e1.satir.length, 4); assert.deepEqual(e1.satir.map((x) => x[0]), [true, true, false, false]); assert.equal(e1.tasma, 0); });
  await cek('merkez');
  const r1 = await p.evaluate(() => { const once = save.para, bd = onr.liste[0].bedel; document.querySelector('.onr-satir button').click(); return { fark: once - save.para, bd, kalan: onr.liste.length, bot: save.botDayan.b1 }; });
  sina(`tek onarım: bedel düşer, satır kalkar (${JSON.stringify(r1)})`, () => { assert.equal(r1.fark, r1.bd); assert.equal(r1.kalan, 3); assert.equal(r1.bot, 100); });
  const r2 = await p.evaluate(() => { const top = onrListe().reduce((a, x) => a + x.bedel, 0); save.para = top - 1; onrEkranYaz(); const yok = onrHepsi(), dis = document.querySelector('.onr-hepsi').disabled, n1 = onrListe().length; save.para = top; const var_ = onrHepsi(); const y = JSON.parse(localStorage.getItem(SAVE_KEY)); return { yok, dis, n1, var_, para: save.para, n: onrListe().length, kayit: y.botDayan, yazi: document.querySelector('.onr-bas').innerText }; });
  o = await gor('menu-onarim-rozet');
  sina(`hepsini onar: para yetmezse hiçbiri, yeterse hepsi; rozet kalkar (${JSON.stringify(r2)})`, () => { assert.equal(r2.yok, false); assert.ok(r2.dis); assert.equal(r2.n1, 3); assert.equal(r2.var_, true); assert.equal(r2.para, 0); assert.equal(r2.n, 0); assert.equal(r2.kayit.b2, 100); assert.match(r2.yazi, /sağlam/); assert.ok(!o.acik); });
  sina('sayfa hatası yok', () => assert.deepEqual(hatalar, []));
} catch (e) { sonuclar.push(`✗ akış yarıda kaldı: ${e.message.split('\n')[0]}`); } finally { await b.close(); sunucu.close(); }
console.log(sonuclar.join('\n'));
const kalan = sonuclar.filter((s) => s.startsWith('✗'));
console.log(kalan.length ? `${kalan.length} sınama başarısız` : `TAMAM: ${sonuclar.length} sınama`);
if (kalan.length) process.exit(1);
