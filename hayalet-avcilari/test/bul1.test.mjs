// Hayalet Avcıları — BUL1 bulmacalar: bulma, dört tür, ödül, 3 hata = 1 hak, süreli hak yenilenmesi.
// Çalıştırma: node test/bul1.test.mjs   (Playwright + Chromium gerekir)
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
let basarisiz = 0;
function sina(ad, fn) {
  try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { basarisiz++; sonuclar.push(`✗ ${ad}: ${String(e.message).split('\n')[0]}`); }
}
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const hatalar = [];
const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true });
const p = await ctx.newPage();
p.on('pageerror', (e) => hatalar.push(e.stack || e.message));
await p.addInitScript(() => {
  localStorage.setItem('hayaletAvcilariDil', 'tr');
  localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
  localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
});
await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
await p.goto(adres, { waitUntil: 'load' });
await p.waitForFunction(() => typeof bulmacaAc === 'function' && typeof startGame === 'function', null, { timeout: 60000 });
const s = await p.evaluate(async () => {
  const o = {}; const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
  try {
    save.bulmaca = null; save.para = 0;
    const k = bulKayit(); k.gunZarf = bulGun(); // BUL3: günün zarfı bu sınamanın sayılarını değiştirmesin
    o.kalp0 = k.kalp;
    // bulma: oyun başına en çok 1
    bulmacaOyunBasi(); let n = 0; for (let i = 0; i < 2000; i++) bulmacaAvSans(null); o.bulunan = k.liste.length;
    k.liste = [];
    // yapboz çöz
    for (const tur of ['yapboz', 'kaydir', 'desen', 'golge']) bulmacaEkle(null, tur, 'kolay');
    bulmacaAc();
    o.satir = document.querySelectorAll('#bulmaca-panel .bul-satir').length;
    o.rozet = document.getElementById('menu-bulmaca-rozet').textContent;
    // yapboz
    bulBasla(0); let a = _bulAktif;
    for (let p = 0; p < a.n * a.n; p++) { document.querySelector(`[data-parca="${p}"]`).click(); document.querySelector(`[data-yuva="${p}"]`).click(); }
    o.yapbozPara = save.para; o.kalanListe1 = bulKayit().liste.length;
    // kaydırmalı: çözülmüş diziyi zorla ve son hamleyi yap
    bulBasla(0); a = _bulAktif; o.kaydirTur = a.b.tur;
    const nn = a.n; a.d = [...Array(nn * nn).keys()]; const bos = nn * nn - 1; a.d[bos] = bos - 1; a.d[bos - 1] = bos; a.ciz(document.getElementById('bul-alan'));
    document.querySelector(`[data-k="${bos}"]`).click();
    o.kaydirPara = save.para;
    // desen
    bulBasla(0); a = _bulAktif; o.desenTur = a.b.tur;
    while (_bulAktif === a) { const x = a.turlar[a.tur]; document.querySelector(`[data-s="${x.secenek.indexOf(x.dogru)}"]`).click(); }
    o.desenPara = save.para;
    // gölge: önce 3 yanlış (1 hak gider), sonra doğru
    bulBasla(0); a = _bulAktif; o.golgeTur = a.b.tur;
    for (let j = 0; j < 3; j++) { a.ciz(document.getElementById('bul-alan')); const x = a.turlar[a.tur]; const yi = x.secenek.findIndex((s) => s !== x.dogru); document.querySelector(`[data-s="${yi}"]`).click(); }
    o.kalpSonra = bulKayit().kalp;
    while (_bulAktif === a) { const x = a.turlar[a.tur]; document.querySelector(`[data-s="${x.secenek.indexOf(x.dogru)}"]`).click(); }
    o.golgePara = save.para; o.cozulen = bulKayit().cozulen;
    // haklar biter: 6 hata daha → 0 kalp, bekleme 1 sa; sonra 2 sa
    bulmacaEkle(null, 'desen', 'orta'); bulBasla(0); a = _bulAktif;
    for (let j = 0; j < 6 && _bulAktif; j++) { a.ciz(document.getElementById('bul-alan')); const x = a.turlar[a.tur]; const yi = x.secenek.findIndex((s) => s !== x.dogru); document.querySelector(`[data-s="${yi}"]`).click(); }
    o.kalpBitti = bulKayit().kalp; o.aktifKapandi = _bulAktif === null; o.dugmeKapali = document.querySelector('#bulmaca-panel .bul-satir button').disabled;
    o.kalan1 = Math.round(bulKalanMs(bulKayit()) / 60000);
    window.__bulZamanKaydir = 3600e3 + 1000; o.kalpGeldi = bulKayit().kalp; o.kademe = bulKayit().kademe;
    // tek kalp de gidince bekleme 2 sa
    bulBasla(0); a = _bulAktif;
    for (let j = 0; j < 3 && _bulAktif; j++) { a.ciz(document.getElementById('bul-alan')); const x = a.turlar[a.tur]; const yi = x.secenek.findIndex((s) => s !== x.dogru); document.querySelector(`[data-s="${yi}"]`).click(); }
    o.kalan2 = Math.round(bulKalanMs(bulKayit()) / 60000);
    o.listeKaldi = bulKayit().liste.length;
    bulmacaKapat(); window.__bulZamanKaydir = 0;
  } catch (e) { o.hata = String(e && e.stack || e); }
  return o;
});
console.log(JSON.stringify(s));
sina('a) oyun başına en çok bir bulmaca bulunur', () => { assert.equal(s.hata, undefined, s.hata); assert.equal(s.bulunan, 1); assert.equal(s.kalp0, 3); });
sina('b) liste ve menü sayacı', () => { assert.equal(s.satir, 4); assert.equal(s.rozet, '4'); });
sina('c) yapboz çözülünce 150 para, listeden düşer', () => { assert.equal(s.yapbozPara, 150); assert.equal(s.kalanListe1, 3); });
sina('d) kaydırmalı, desen, gölge çözülür', () => { assert.equal(s.kaydirTur, 'kaydir'); assert.equal(s.kaydirPara, 300); assert.equal(s.desenTur, 'desen'); assert.equal(s.desenPara, 450); assert.equal(s.golgeTur, 'golge'); assert.equal(s.golgePara, 600); assert.equal(s.cozulen, 4); });
sina('e) 3 hata 1 hak götürür', () => assert.equal(s.kalpSonra, 2));
sina('f) haklar bitince bulmaca kapanır, listede kalır, düğme kapalı', () => { assert.equal(s.kalpBitti, 0); assert.ok(s.aktifKapandi); assert.ok(s.dugmeKapali); assert.equal(s.listeKaldi, 1); });
sina('g) ilk yeni hak 1 saat, sonraki 2 saat sonra', () => { assert.equal(s.kalan1, 60); assert.equal(s.kalpGeldi, 1); assert.equal(s.kademe, 1); assert.equal(s.kalan2, 120); });
const tg = await p.evaluate(async () => {
  const o = { cozuldu: [], yanlis: [] };
  try {
    save.bulmaca = null; save.para = 0; bulKayit().gunZarf = bulGun();
    for (const z of ['kolay', 'orta', 'zor']) for (let k = 0; k < 4; k++) {
      bulmacaEkle(null, 'tangram', z); bulmacaAc(); bulBasla(bulKayit().liste.length - 1);
      const a = _bulAktif;
      o.yanlis.push(a.kontrol());
      // dokunma döndürür
      const d = document.querySelector('[data-tp="0"]'), r = d.getBoundingClientRect(), r0 = a.parca[0].rot;
      d.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: r.left + 2, clientY: r.top + 2, pointerId: 1 }));
      d.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, clientX: r.left + 2, clientY: r.top + 2, pointerId: 1 }));
      o.dondu = (o.dondu || 0) + (a.parca[0].rot !== r0 || a.parca[0].ayna ? 1 : 0);
      for (const p of a.parca) { const c = a.cozum.find((x) => x.ad === p.ad); Object.assign(p, { rot: c.rot, ayna: c.ayna, x: c.x, y: c.y }); }
      a.yerlestir(a.parca[0]);
      o.cozuldu.push(_bulAktif === null);
    }
    o.para = save.para; bulmacaKapat();
  } catch (e) { o.hata = String(e && e.stack || e); }
  return o;
});
console.log(JSON.stringify(tg));
sina('h2) tangram: karışık hâl çözüm sayılmaz, dokununca döner, doğru yerleşim çözülür (3 zorluk × 4)', () => {
  assert.equal(tg.hata, undefined, tg.hata); assert.ok(tg.yanlis.every((x) => x === false)); assert.equal(tg.dondu, 12);
  assert.ok(tg.cozuldu.every(Boolean), JSON.stringify(tg.cozuldu)); assert.equal(tg.para, 4 * 150 + 4 * 300 + 4 * 500);
});
sina('h) sayfa hatası yok', () => assert.equal(hatalar.length, 0, hatalar.slice(0, 2).join(' | ')));
await b.close(); sunucu.close();
for (const x of sonuclar) console.log(x);
console.log(basarisiz ? `BUL1: ${sonuclar.length - basarisiz}/${sonuclar.length} — BAŞARISIZ` : `BUL1: ${sonuclar.length}/${sonuclar.length} geçti`);
process.exit(basarisiz ? 1 : 0);
