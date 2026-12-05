// Hayalet Avcıları — ARC8: WebGL'siz cihazda araçlar (4 Aralık 2026, "araçlara binme görüntülerini kontrol et"): 3D çizilemezse
// araç mavi kare yedek çizimi yerine kendi modelinden 16 yönde işlenmiş kare tablosuyla (gorsel/arac-kare.webp,
// araclar/arac_kare.mjs) çizilir; taretli araçta taret ayrı katmandır ve nişan yönüne döner; tablo açılışta yüklenmez (tembel).
// Çalıştırma: node test/arc8.test.mjs   (Playwright + Chromium gerekir)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const WWW = path.join(KOK, 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const sonuclar = [];
let basarisiz = 0;
async function sina(ad, fn) {
  try { await fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { basarisiz++; sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); }
}

// 1) Veri: her hazır araç türü için 16 gövde karesi; taret katmanı varsa 16 taret karesi; kareler tablonun içinde
const ctx = {};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(WWW, 'gorsel', 'arac-kare.js'), 'utf8') + ';this.ARAC_KARE = ARAC_KARE;', ctx);
vm.runInContext(fs.readFileSync(path.join(WWW, 'gorsel', 'liste.js'), 'utf8') + ';this.GORSEL_LISTESI = GORSEL_LISTESI;', ctx);
const aracJs = fs.readFileSync(path.join(WWW, 'arac.js'), 'utf8');
const hazir = JSON.parse(aracJs.match(/const ARAC_HAZIR = (\[[^\]]*\])/)[1].replace(/'/g, '"'));
await sina('arac-kare.js: her hazır araç türü 16 yönlü, kareler tablonun (liste.js boyutu) içinde', () => {
  const K = ctx.ARAC_KARE, [tw, th] = ctx.GORSEL_LISTESI['arac-kare'];
  assert.ok(K && K.F > 0 && K.Fh === Math.round(K.F * 1.25), 'F / Fh');
  assert.ok(fs.existsSync(path.join(WWW, 'gorsel', 'arac-kare.webp')), 'webp yok');
  for (const kod of hazir) {
    const k = K.k[kod];
    assert.ok(k && k.g && k.g.length === 16, kod + ': gövde 16 kare değil');
    if (k.t) assert.equal(k.t.length, 16, kod + ': taret 16 kare değil');
    for (const f of [...k.g, ...(k.t || [])]) {
      assert.ok(f[0] >= 0 && f[1] >= 0 && f[0] + f[2] <= tw && f[1] + f[3] <= th, kod + ': kare tablo dışında ' + f);
      assert.ok(f[4] >= 0 && f[5] >= 0 && f[4] + f[2] <= K.F && f[5] + f[3] <= K.Fh, kod + ': tam kare dışında ' + f);
    }
  }
  assert.ok(K.k.tank.t, 'tankın tareti ayrı katman olmalı (nişan yönüne döner)');
});
await sina('index.html arac-kare.js betiğini gorsel.js\'ten önce yükler', () => {
  const h = fs.readFileSync(path.join(WWW, 'index.html'), 'utf8');
  const a = h.indexOf('src="gorsel/arac-kare.js"'), g = h.indexOf('src="gorsel.js"');
  assert.ok(a > 0 && a < g);
});

// 2) Tarayıcı: WebGL yok
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4', '.glb': 'model/gltf-binary' };
const istekler = [];
const sunucu = http.createServer((q, r) => {
  const yol = decodeURIComponent(new URL(q.url, 'http://x').pathname);
  istekler.push(yol);
  const f = path.join(WWW, yol.replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
const hatalar = [];
try {
  const p = await b.newPage({ viewport: { width: 844, height: 390 } });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(() => {
    localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
    const a = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (t, ...r) { return /webgl/i.test(String(t)) ? null : a.call(this, t, ...r); };
  });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(`http://127.0.0.1:${sunucu.address().port}/index.html`, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof aracKur === 'function');
  await p.waitForTimeout(1500);
  await sina('kare tablosu açılışta yüklenmez (yalnız 3D çizilemeyince istenir)', async () => {
    assert.ok(!istekler.some((y) => y.endsWith('/arac-kare.webp')), 'açılışta istendi');
    assert.equal(await p.evaluate(() => !!(window.Arac3D && window.Arac3D.hazir)), false, 'WebGL kapalıyken Arac3D hazır olmamalı');
  });
  const sonuc = await p.evaluate(async () => {
    startGame(); game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9; game.ghosts = [];
    const ctx = document.createElement('canvas').getContext('2d');
    const T = aracKur(true, 'tank');
    T.govdeA = 0; T.taretA = Math.PI; // gövde sağa, taret sola
    let yedek = 0; const eski = window.aracYedekCiz;
    window.aracYedekCiz = function (...a) { yedek++; return eski.apply(this, a); };
    aracGovdeCiz(ctx, T, 0);                       // ilk çağrı tabloyu ister
    const ilkYedek = yedek;
    const t0 = performance.now();
    while (!gorsel('arac-kare') && performance.now() - t0 < 10000) await new Promise((r) => setTimeout(r, 50));
    const cizimler = [], d = ctx.drawImage;
    ctx.drawImage = function (im, ...a) { if (im && /arac-kare\.webp/.test(im.src || '')) cizimler.push(a.slice(0, 4)); return d.call(this, im, ...a); };
    yedek = 0;
    aracGovdeCiz(ctx, T, 0);
    const sonraYedek = yedek;
    window.aracYedekCiz = eski;
    return { ilkYedek, sonraYedek, cizimler, yuklu: !!gorsel('arac-kare') };
  });
  await sina('tablo yüklenene kadar eski yedek çizim, yüklenince yalnız kare tablosu (mavi kare yok)', () => {
    assert.equal(sonuc.ilkYedek, 1, 'ilk karede yedek çizilmeli');
    assert.ok(sonuc.yuklu, 'tablo yüklenmedi');
    assert.equal(sonuc.sonraYedek, 0, 'tablo varken mavi kare çizildi');
  });
  await sina('tank: gövde karesi gövde yönünden, taret karesi nişan yönünden seçilir', () => {
    const K = ctx.ARAC_KARE.k.tank;
    assert.equal(sonuc.cizimler.length, 2, 'iki katman çizilmeli');
    const j = (x) => JSON.stringify(x);
    assert.equal(j(sonuc.cizimler[0]), j(K.g[0].slice(0, 4)), 'gövde 0 rad karesi');
    assert.equal(j(sonuc.cizimler[1]), j(K.t[8].slice(0, 4)), 'taret π rad karesi');
  });
  await sina('10 araç türü binilmiş ve park hâlinde hatasız çizilir', async () => {
    const r = await p.evaluate(() => {
      const c = document.createElement('canvas').getContext('2d'), olmayan = [];
      for (const kod of ARAC_HAZIR) {
        const T = aracKur(true, kod);
        let yedek = 0; const eski = window.aracYedekCiz; window.aracYedekCiz = () => { yedek++; };
        aracGovdeCiz(c, T, 0);
        window.aracYedekCiz = eski;
        if (yedek) olmayan.push(kod);
      }
      return olmayan;
    });
    assert.deepEqual(r, []);
  });
  await sina('sayfa hatası yok', () => assert.deepEqual(hatalar, []));
} finally {
  await b.close(); sunucu.close();
}
console.log(sonuclar.join('\n'));
if (basarisiz) { console.log(`${basarisiz} sınama BAŞARISIZ`); process.exit(1); }
console.log(`Hepsi geçti (${sonuclar.length})`);
