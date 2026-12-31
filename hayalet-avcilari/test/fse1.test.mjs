// Hayalet Avcıları FSE1: fare ses çeşitleri (10 cik + 10 kaçış, torba seçimi) — çevrimdışı sınama.
// Çalıştırma: node test/fse1.test.mjs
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
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;

const sonuclar = [];
function sina(ad, fn) {
  try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); }
}

// (a) 10+10 dosya var, boş değil
sina('fare-cik-1..10 ve fare-kac-1..10 dosyaları var ve boş değil', () => {
  for (const t of ['cik', 'kac']) for (let i = 1; i <= 10; i++) {
    const f = path.join(WWW, 'sfx', 'canli', `fare-${t}-${i}.m4a`);
    assert.ok(fs.existsSync(f), f);
    assert.ok(fs.statSync(f).size > 3000, f);
  }
});

const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
const hatalar = [];
try {
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(() => {
    localStorage.setItem('hayaletAvcilariDil', 'tr');
    localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof audio === 'object' && typeof FARE_VARYANT === 'object');

  await p.evaluate(() => {
    // Sahte AudioContext: çalınan arabellekleri ve perdeleri kaydeder
    window.__cal = [];
    const sahteCtx = {
      currentTime: 0, destination: {},
      createGain() { return { gain: { setValueAtTime() {} }, connect(n) { return n; } }; },
      createStereoPanner() { return { pan: { setValueAtTime() {} }, connect(n) { return n; } }; },
      createBufferSource() {
        return { buffer: null, playbackRate: { value: 1 }, connect(n) { return n; }, start() { window.__cal.push({ ad: this.buffer && this.buffer.ad, perde: this.playbackRate.value }); }, stop() {}, disconnect() {} };
      },
    };
    window.__sahte = () => {
      audio.ctx = sahteCtx; audio.enabled = true;
      audio.samples = {};
      for (const ad of CANLI_SESLERI) audio.samples['c:' + ad] = { ad };
      game.running = true; game.paused = false; game.menude = false;
      game.player = { x: 100, y: 100, dead: false };
      game.W = 390; game.H = 844; game.camera = { x: 0, y: 0 };
      audio._canliSon = {}; audio._canliAktif = 0; window.__cal.length = 0;
    };
    window.__cal1 = (ad, anahtar, perde) => { audio._canliSon = {}; audio._canliAktif = 0; return audio.canliSes(ad, 100, 100, 0.55, perde == null ? 1 : perde, anahtar); };
  });

  // (b) 20 çeşit sesin kayıt listesinde olduğu
  const liste = await p.evaluate(() => CANLI_SESLERI.filter((a) => /^fare-(cik|kac)-\d+$/.test(a)).length);
  sina('CANLI_SESLERI 20 fare sürümünü yükler', () => assert.equal(liste, 20));

  // (c) art arda aynı sürüm yok; her 10 çalışta 10 sürümün hepsi; iki yuvanın torbası ayrı
  for (const tur of ['fare-cik', 'fare-kac']) {
    const r = await p.evaluate((tur) => {
      __sahte();
      const A = {}, B = {};
      const dizi = [], diziB = [];
      for (let i = 0; i < 200; i++) {
        __cal1(tur, A); dizi.push(__cal.at(-1).ad);
        __cal1(tur, B); diziB.push(__cal.at(-1).ad);
      }
      return { dizi, diziB };
    }, tur);
    sina(`${tur}: art arda aynı sürüm yok (200 çalma)`, () => {
      for (const d of [r.dizi, r.diziB]) for (let i = 1; i < d.length; i++) assert.notEqual(d[i], d[i - 1], `i=${i}`);
    });
    sina(`${tur}: her 10 çalmada 10 sürümün hepsi çalar`, () => {
      for (const d of [r.dizi, r.diziB]) for (let k = 0; k < 20; k++) {
        const kume = new Set(d.slice(k * 10, k * 10 + 10));
        assert.equal(kume.size, 10, `torba ${k}: ${[...kume].join(',')}`);
      }
      assert.ok(r.dizi.every((a) => a.startsWith(tur + '-')));
    });
    sina(`${tur}: iki yuva aynı diziyi izlemez`, () => assert.notDeepEqual(r.dizi, r.diziB));
  }

  // (d) anahtarsız çağrı ortak torbayı kullanır; "fare-cik" ve "fare-kac" torbaları bağımsızdır
  const ortak = await p.evaluate(() => {
    __sahte();
    const d = [];
    for (let i = 0; i < 30; i++) { __cal1('fare-cik', null); d.push(__cal.at(-1).ad); }
    return d;
  });
  sina('anahtarsız çağrı da art arda tekrar etmez ve her 10\'da 10 çeşit verir', () => {
    for (let i = 1; i < ortak.length; i++) assert.notEqual(ortak[i], ortak[i - 1]);
    for (let k = 0; k < 3; k++) assert.equal(new Set(ortak.slice(k * 10, k * 10 + 10)).size, 10);
  });

  // (e) perde ±%7 sınırında kalır ve çalışırken uygulanır; hız sınırı korunur
  const perde = await p.evaluate(() => {
    __sahte();
    const yv = {};
    __cal1('fare-kac', yv, 1.07); __cal1('fare-kac', yv, 0.93);
    const s = __cal.map((c) => c.perde);
    __sahte();
    const a = audio.canliSes('fare-cik', 100, 100, 0.55, 1, yv); // ilk çalar
    const b2 = audio.canliSes('fare-cik', 100, 100, 0.55, 1, yv); // 450 ms içinde reddedilir
    const kalan = Array.from({ length: 10 }, () => 0);
    return { s, a, b2, cal: __cal.length };
  });
  sina('perde uygulanır, 450 ms hız sınırı sürer ve reddedilen çalma torbadan düşmez', () => {
    assert.deepEqual(perde.s, [1.07, 0.93]);
    assert.equal(perde.a, true); assert.equal(perde.b2, false); assert.equal(perde.cal, 1);
  });
  const yanmaz = await p.evaluate(() => {
    __sahte();
    const yv = {};
    const d = [];
    for (let i = 0; i < 10; i++) {
      __cal1('fare-cik', yv); d.push(__cal.at(-1).ad);
      audio.canliSes('fare-cik', 100, 100, 0.55, 1, yv); // hız sınırında reddedilir (sıra yanmamalı)
    }
    return d;
  });
  sina('hız sınırıyla reddedilen çağrılar sırayı tüketmez (10 çalmada 10 çeşit)', () => assert.equal(new Set(yanmaz).size, 10));

  // (f) sessiz / duraklatılmış / menüde: çalmaz ve torba ilerlemez
  const sessiz = await p.evaluate(() => {
    __sahte();
    const yv = {};
    audio.enabled = false; const k1 = __cal1('fare-cik', yv);
    audio.enabled = true; game.paused = true; const k2 = __cal1('fare-kac', yv);
    game.paused = false; game.running = false; const k3 = __cal1('fare-cik', yv);
    game.running = true; game.menude = true; const k4 = __cal1('fare-kac', yv);
    game.menude = false; audio.ctx = null; const k5 = __cal1('fare-cik', yv);
    const calan = __cal.length;
    __sahte();
    // torba hiç dokunulmadıysa ilk çalan, yeni yuvada kapalıyken seçilecek olanla aynıdır
    return { k: [k1, k2, k3, k4, k5], calan };
  });
  sina('sessiz / duraklatılmış / menüde / bağlamsız: çalmaz', () => {
    assert.deepEqual(sessiz.k, [false, false, false, false, false]);
    assert.equal(sessiz.calan, 0);
  });
  const sessizTorba = await p.evaluate(() => {
    __sahte();
    const yv = {};
    __cal1('fare-cik', yv); const ilk = __cal.at(-1).ad;
    // aynı yuva, kapalıyken 5 deneme sonra açılınca sıra kaymamış olmalı: yeni yuvanın ilki tesadüfen aynı olabilir, bu yüzden torbayı doğrudan sorgula
    audio.enabled = false; for (let i = 0; i < 5; i++) __cal1('fare-cik', yv);
    audio.enabled = true;
    const kap = audio._fareTorba.get(yv)['fare-cik'];
    return { kalan: kap.torba.length, ilk };
  });
  sina('sessizken torba tüketilmez (1 çalma sonrası torbada 9 kalır)', () => assert.equal(sessizTorba.kalan, 9));

  // (g) yedek: sürümler yüklenmediyse eski dosya çalar; kısmen yüklüyse yalnız yüklüler
  const yedek = await p.evaluate(() => {
    __sahte();
    for (let i = 1; i <= 10; i++) { delete audio.samples['c:fare-cik-' + i]; delete audio.samples['c:fare-kac-' + i]; }
    const yv = {};
    __cal1('fare-cik', yv); __cal1('fare-kac', yv);
    const a = __cal.map((c) => c.ad);
    __sahte();
    for (let i = 1; i <= 10; i++) if (i !== 4 && i !== 7) delete audio.samples['c:fare-cik-' + i];
    const kismi = [];
    for (let i = 0; i < 6; i++) { __cal1('fare-cik', yv); kismi.push(__cal.at(-1).ad); }
    return { a, kismi };
  });
  sina('sürüm yoksa eski fare-cik / fare-kac çalar; kısmen yüklüyse yalnız yüklüler çalar', () => {
    assert.deepEqual(yedek.a, ['fare-cik', 'fare-kac']);
    for (const ad of yedek.kismi) assert.ok(ad === 'fare-cik-4' || ad === 'fare-cik-7', ad);
  });

  // (h) yuva canlılarının kaçışı ve cik sesi gerçekten anahtar + ±%7 perde ile çağırır
  const baglanti = await p.evaluate(() => {
    const kaynak = yuvaCanlilariUrkut.toString() + yuvaCanlilariGuncelle.toString() + yuvaCanliKacir.toString();
    return { kac: /canliSes\("fare-kac"[^)]*-0\.07, 0\.07\)[^)]*\)/.test(kaynak), cik: /canliSes\("fare-cik"[^;]*-0\.07, 0\.07\), yv\)/.test(kaynak) };
  });
  sina('yuva-canlilar: kaçış ve cik çağrıları yuva anahtarı ve ±%7 perde ile', () => { assert.ok(baglanti.kac); assert.ok(baglanti.cik); });

  sina('sayfa hatası yok', () => assert.deepEqual(hatalar, []));
} finally {
  await b.close(); sunucu.close();
}
for (const s of sonuclar) console.log(s);
const basarisiz = sonuclar.filter((s) => s.startsWith('✗')).length;
if (hatalar.length) console.log('Sayfa hataları:', hatalar.join(' | '));
if (basarisiz || hatalar.length) { console.log(`${basarisiz} başarısız, ${hatalar.length} sayfa hatası`); process.exit(1); }
console.log(`Tümü geçti (${sonuclar.length})`);
