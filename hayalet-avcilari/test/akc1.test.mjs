// Hayalet Avcıları: AKC1 — kare tempo ayarı (frame pacing).
// Sorun: ≈144 Hz ekranda kareler 1 / 2 vsync aralığında dönüyordu (ortalama 10 ms, sarsıntılı görüntü). Çözüm: ekranın
// yenileme aralığı rAF'ten ölçülür; kaçan kare oranı yükselirse her 2. rAF'te çizilir (72 Hz), kaynak boluyorsa bekleme
// süresi (histerezis) sonunda geri çıkılır; dt ritimdeyken periyottur.
// Gerçek ekran gerekmez: sahte rAF saati + sanal performance.now (6,94 ms aralıkla zaman damgası, değişken iş) enjekte edilir.
// Çalıştırma: node test/akc1.test.mjs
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

const sonuclar = [];
function sina(ad, fn) {
  try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); }
}

const tarayici = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
const hatalar = [];
try {
  const p = await tarayici.newPage({ viewport: { width: 844, height: 390 } });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.route(/gstatic\.com|googleapis|firebase/, (r) => r.abort());
  await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); });
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof gameLoop === 'function' && typeof window.__kareTempo === 'function');

  // ---- 1) Mantık: saf işlev düzeyi, sanal saat (oyun açılmadan) ----
  // senaryo: vsync aralığı, iş modeli (kare sırası → ms), süre (ms); her senaryoda tempo durumu sıfırdan başlar.
  const mantik = await p.evaluate(() => {
    function sifirla() {
      KT.n = 0; KT.i = 0; KT.cbSay = 0; KT.sonCb = 0; KT.taban = 0; KT.bolen = 1; KT.sayac = 0; KT.sonCizim = 0; KT.atla = true;
      KT.pBas = 0; KT.pKare = 0; KT.pKacan = 0; KT.pIs.length = 0; KT.rahat = 0; KT.bekle = 4; KT.yukselme = 0; KT.sonYukselme = -1e9;
      KT.sonCare = 0; KT.borc = 0; KT.toplamCb = 0; KT.toplamCizim = 0;
    }
    // Tarayıcı modeli: callback vsync'e bağlı; iş vsync'i aşarsa sonraki callback ondan sonraki vsync'tedir.
    function kos(vs, isFn, sureMs, kancaFn) {
      sifirla();
      let V = vs, k = 0, kare = 0;
      const aralik = []; // çizilen kareler arası (ms)
      let son = 0;
      const bolenGecmis = [];
      while (V < sureMs) {
        if (kancaFn) kancaFn(V, k);
        const ciz = kareTempoKarar(V);
        let is = 0.05; // atlanan callback ≈ 0
        if (ciz) {
          is = isFn(V, kare++);
          kareTempoKaydi(V, is);
          if (son) aralik.push(V - son);
          son = V;
        }
        bolenGecmis.push(KT.bolen);
        k++;
        // sonraki callback: V + vs ya da iş uzarsa sonraki vsync
        const bitis = V + is;
        let sonraki = V + vs;
        while (sonraki < bitis - 1e-9) sonraki += vs;
        V = sonraki;
      }
      const std = (a) => { const m = a.reduce((x, y) => x + y, 0) / a.length; return Math.sqrt(a.reduce((x, y) => x + (y - m) * (y - m), 0) / a.length); };
      return { durum: window.__kareTempo(), aralik, bolenGecmis, std: std(aralik.slice(-120)) };
    }
    const sonuc = {};
    const V144 = 1000 / 144, V120 = 1000 / 120, V60 = 1000 / 60;
    // A: 144 Hz, iş dönüşümlü 5 / 9 ms (kare 1 vsync'e bir sığıyor bir sığmıyor): 72'ye kilitlenmeli
    sonuc.a = kos(V144, (v, n) => (n % 2 ? 9 : 5), 6000);
    // B: 144 Hz, hafif iş (2 ms): bölen 1 kalmalı
    sonuc.b = kos(V144, () => 2, 6000);
    // C: 120 Hz, iş 6 / 10 ms dönüşümlü: bölen 2 (60 Hz)
    sonuc.c = kos(V120, (v, n) => (n % 2 ? 10 : 6), 6000);
    // D: 60 Hz, nadir takılma (kareler %3 oranda 20 ms): kilit yok
    sonuc.d = kos(V60, (v, n) => (n % 33 === 0 ? 20 : 6), 8000);
    // E: 60 Hz, iş sürekli 25 ms (aygıt yetmiyor): son çare 30 fps'e inebilir, ama 144 Hz kuralı gibi sessizce değil
    sonuc.e = kos(V60, () => 25, 8000);
    // F: 144 Hz: önce ağır (9 ms), sonra (t > 8 sn) çok hafif (1 ms): kilit açılmalı (histerezis sonrası)
    sonuc.f = kos(V144, (v, n) => (v < 8000 ? (n % 2 ? 9 : 5) : 1), 20000);
    // G: 144 Hz: ağır → hafif → ağır (histerezis, titreşim olmasın): bölen değişim sayısı sınırlı
    sonuc.g = kos(V144, (v, n) => (v < 5000 ? 9 : v < 12000 ? 1 : 9), 30000);
    // H: dt: ritimdeyken periyot, gerçek takılmada ölçülen
    sifirla();
    KT.taban = V144; KT.bolen = 2; KT.atla = false;
    const dtR = [];
    for (let i = 0; i < 100; i++) dtR.push(kareTempoDt((2 * V144 + (i % 2 ? 0.4 : -0.4)) / 1000));
    const dtTakilma = kareTempoDt(0.12); // 120 ms takılma: ölçülen, 0,05'e kenetli
    const dtEksi = kareTempoDt(-0.2);
    sonuc.h = { dtR, dtTakilma, dtEksi, per: 2 * V144 / 1000 };
    return sonuc;
  });
  const ort = (a) => a.reduce((x, y) => x + y, 0) / a.length;
  sina('A) 144 Hz sarsıntılı iş: taban ≈ 6,94 ms ölçülür', () => assert.ok(Math.abs(mantik.a.durum.taban - 6.94) < 0.4, JSON.stringify(mantik.a.durum)));
  sina('A) 144 Hz sarsıntılı iş: 2. rAF\'e kilitlenir (72 Hz)', () => assert.equal(mantik.a.durum.bolen, 2, JSON.stringify(mantik.a.durum)));
  sina('A) kilitten sonra kare aralığı düzgün (std < 0,5 ms) ve ≈ 13,9 ms', () => {
    assert.ok(mantik.a.std < 0.5, 'std ' + mantik.a.std);
    assert.ok(Math.abs(ort(mantik.a.aralik.slice(-120)) - 13.89) < 0.6, 'ort ' + ort(mantik.a.aralik.slice(-120)));
  });
  sina('A) kilit 1-2 sn içinde (pencere ~1 sn) devreye girer', () => {
    const ilk = mantik.a.bolenGecmis.findIndex((b) => b === 2);
    assert.ok(ilk > 0 && ilk < 144 * 3, 'ilk kilit çağrısı ' + ilk);
  });
  sina('B) hafif iş: bölen 1 kalır', () => assert.equal(mantik.b.durum.bolen, 1, JSON.stringify(mantik.b.durum)));
  sina('B) hafif iş: her rAF çizilir (çizim ≈ çağrı)', () => assert.ok(mantik.b.durum.cizim >= mantik.b.durum.cagri - 2, JSON.stringify(mantik.b.durum)));
  sina('C) 120 Hz: taban ≈ 8,33; bölen 2 (60 Hz)', () => {
    assert.ok(Math.abs(mantik.c.durum.taban - 8.33) < 0.4, JSON.stringify(mantik.c.durum));
    assert.equal(mantik.c.durum.bolen, 2);
    assert.ok(mantik.c.durum.hz > 55, 'hz ' + mantik.c.durum.hz);
  });
  sina('D) 60 Hz nadir takılma: kilit yok (30 fps\'e düşülmez)', () => assert.equal(mantik.d.durum.bolen, 1, JSON.stringify(mantik.d.durum)));
  sina('E) 60 Hz, aygıt gerçekten yetmiyor: 30 fps yalnız son çare (bölen ≤ 2)', () => {
    assert.ok(mantik.e.durum.bolen <= 2, JSON.stringify(mantik.e.durum));
    assert.equal(mantik.e.durum.enBolen, 1, 'normal hedef 60 Hz: en büyük bölen 1');
  });
  sina('F) iş hafifleyince histerezis sonunda kilit açılır (72 → 144)', () => {
    assert.equal(mantik.f.durum.bolen, 1, JSON.stringify(mantik.f.durum));
    assert.ok(mantik.f.durum.yukselme >= 1, JSON.stringify(mantik.f.durum));
    const kilit = mantik.f.bolenGecmis.findIndex((b) => b === 2);
    assert.ok(kilit >= 0, 'önce kilitlenmeliydi');
  });
  sina('G) ağır-hafif-ağır: geçiş sayısı sınırlı (titreşim yok), son durumda 72 Hz', () => {
    let gecis = 0;
    for (let i = 1; i < mantik.g.bolenGecmis.length; i++) if (mantik.g.bolenGecmis[i] !== mantik.g.bolenGecmis[i - 1]) gecis++;
    assert.ok(gecis <= 6, 'geçiş ' + gecis);
    assert.equal(mantik.g.durum.bolen, 2, JSON.stringify(mantik.g.durum));
  });
  sina('H) dt: ritimdeyken periyoda çok yakın ve sabit', () => {
    const son = mantik.h.dtR.slice(20);
    for (const d of son) assert.ok(Math.abs(d - mantik.h.per) < 0.1 * mantik.h.per + 1e-9, `${d} ≠ ${mantik.h.per}`);
    assert.ok(Math.max(...son) - Math.min(...son) < 0.25 * mantik.h.per);
    // ortalama dt, ölçülen ortalamaya yakınsar (oyun saati duvar saatinden kaymaz)
    assert.ok(Math.abs(ort(mantik.h.dtR) - mantik.h.per) < 0.02 * mantik.h.per, 'ort dt ' + ort(mantik.h.dtR));
  });
  sina('H) dt: gerçek takılmada ölçülen (0,05\'e kenetli), eksi dt yok', () => {
    assert.equal(mantik.h.dtTakilma, 0.05);
    assert.equal(mantik.h.dtEksi, 0);
  });

  // ---- 2) Bütünleşik: gerçek gameLoop, sahte rAF saati + sanal performance.now (144 Hz) ----
  const butun = await p.evaluate(() => {
    const gercekRaf = window.requestAnimationFrame.bind(window);
    const gercekNow = performance.now.bind(performance);
    const VS = 1000 / 144;
    let T = 1000, V = 1000;
    let kuyruk = [];
    window.requestAnimationFrame = (f) => { kuyruk.push(f); return kuyruk.length; };
    performance.now = () => T;
    const asilUpdate = window.update, asilRender = window.render;
    const dtler = [], isler = [];
    let kare = 0;
    window.update = (dt, now) => { dtler.push(dt); return asilUpdate(dt, now); };
    // her çizilen karede sanal iş: dönüşümlü 5 / 9 ms
    window.render = () => { const is = (kare++ % 2) ? 9 : 5; T += is; isler.push(is); return asilRender(); };
    try {
      save.playerName = 'Kiki';
      startGame();
      game.paused = false;
      const t0 = T;
      const cizimZamani = [];
      const asilKaydi = window.kareTempoKaydi;
      for (let n = 0; n < 144 * 8; n++) {
        const f = kuyruk; kuyruk = [];
        T = Math.max(T, V);
        for (const fn of f) fn(V);
        // sonraki vsync: iş bitiminden sonraki ilk vsync
        let sonraki = V + VS;
        while (sonraki < T - 1e-9) sonraki += VS;
        V = sonraki;
      }
      const durum = window.__kareTempo();
      return { dtler, durum, gecenSure: (T - t0) / 1000, kare };
    } finally {
      window.update = asilUpdate; window.render = asilRender;
      performance.now = gercekNow;
      window.requestAnimationFrame = gercekRaf;
      game.running = false;
    }
  });
  sina('Bütünleşik: gerçek döngü 144 Hz sarsıntılı işte 72 Hz\'e kilitlenir', () => assert.equal(butun.durum.bolen, 2, JSON.stringify(butun.durum)));
  sina('Bütünleşik: kilitten sonra update dt sabit ≈ 13,9 ms', () => {
    const son = butun.dtler.slice(-200);
    assert.ok(Math.max(...son) - Math.min(...son) < 0.003, `dt aralığı ${Math.min(...son)}..${Math.max(...son)}`);
    assert.ok(Math.abs(ort(son) - 2 / 144) < 0.0006, 'ort ' + ort(son));
  });
  sina('Bütünleşik: oyun saati duvar saatinden kaymaz (toplam dt ≈ geçen süre, %2)', () => {
    const topl = butun.dtler.reduce((a, b) => a + b, 0);
    assert.ok(Math.abs(topl - butun.gecenSure) / butun.gecenSure < 0.02, `dt toplamı ${topl.toFixed(3)} sn, geçen ${butun.gecenSure.toFixed(3)} sn`);
  });
  sina('sayfa hatası yok', () => assert.deepEqual(hatalar, []));
} finally {
  await tarayici.close();
  sunucu.close();
}
console.log(sonuclar.join('\n'));
if (sonuclar.some((s) => s.startsWith('✗'))) process.exit(1);
