// ONY2 (7 Aralık 2026): çözünürlük koruması çizim KODU yavaşken de devreye girer (tuvali işlemcide boyanan zayıf tabletler).
// Saha kaydı: iki Android tablet (≈1300 × 750 CSS px, dpr 1,5) tek kişilikte de 6-8 kare/sn, kare = game.js kare işlevi 113-145 ms.
// Mantık (cozKarar'a yapay ölçüler verilir; süre değil sayım):
//   a) aralık 130 ms, çizim 100 ms: 3 pencerede bir kademe düşer (eski kural düşmezdi); neden "çizim kodu yavaş"
//   b) düşüşten sonra çizim kısaldıysa (100 → 60 ms) kademe tutunur ve cihazda saklanır; hâlâ yavaşsa bir kademe daha
//   c) kısalmadıysa (100 → 98 ms) kademe geri alınır, yol kilitlenir (bir daha düşmez)
//   d) kod yavaş ama çizim değil (aralık 130, çizim 20 ms: darboğaz update): düşmez
//   e) taban: dpr 1,5'te arka tampon dpr'si 0,75'in altına inmez; dpr 1'de 0,75
//   f) eski boyama yolu (aralık 45 ms, kod 1,5 ms) eskisi gibi düşer; tabanı eskisi gibi (dpr 1'in altına inmez)
//   g) saklı kademe yeni sayfada ilk oyunda yüklenir, oyun başında yukarı denenmez; 7 günden eskiyse yok sayılır
//   h) kayıt özetinde çözünürlük ve çizim süresi var; yeni kodda Math.random yok
// Uçtan uca (i): ana tuvale çizim piksel alanıyla orantılı yavaşlatılır (işlemci boyaması benzetimi); gerçek oyun döngüsünde
// koruma kademe düşürür, render() kısalır, kare hızı artar, kademe saklanır.
// Çalıştırma: node test/ony2.test.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const WWW = path.join(KOK, 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4', '.ogg': 'audio/ogg', '.glb': 'model/gltf-binary' };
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
const CHROMIUM = process.env.CHROMIUM || undefined;

async function sayfaAc(b, secenek = {}) {
  const hatalar = [];
  const p = await b.newPage({ viewport: secenek.viewport || { width: 1333, height: 747 }, deviceScaleFactor: secenek.dpr || 1.5 });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript((sakli) => {
    localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
    if (sakli && !localStorage.getItem('__ony2Kuruldu')) { localStorage.setItem('__ony2Kuruldu', '1'); localStorage.setItem('hayaletAvcilariCozKat', JSON.stringify({ kat: sakli.kat, t: Date.now() - sakli.gun * 86400000, s: 2 })); /* TBL1: sürüm 2 */ }
  }, secenek.sakli || null);
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof cozKarar === 'function' && typeof yolculukHaritaKur === 'function', null, { timeout: 30000 });
  return { p, hatalar };
}

// ---------- mantık ----------
{
  const b = await chromium.launch({ executablePath: CHROMIUM, args: ['--enable-unsafe-swiftshader'] });
  const { p, hatalar } = await sayfaAc(b);
  const r = await p.evaluate(() => {
    const out = {};
    const sifirla = () => { COZ.kat = 1; COZ.dusme = 0; COZ.kodDusme = 0; COZ.geriAlma = 0; COZ.kodKilit = false; COZ.deneme = null; COZ.kodYavas = 0; COZ.yavas = 0; COZ.bekle = 0; COZ.sonCb = 0; COZ.sakli = false; COZ.sonNeden = ''; cozPencereSifirla(0); localStorage.removeItem('hayaletAvcilariCozKat'); };
    // aralik ms'de bir kare; isMs kod, cizMs çizim; sure ms boyunca. Dönüş: kaç kez "kademe değişti" dedi; son zaman out.t
    let T = 1000;
    const kos = (aralik, isMs, cizMs, sure) => { let n = 0; const son = T + sure; for (; T < son; T += aralik) if (cozKarar(T, isMs, cizMs)) n++; return n; };
    // a
    sifirla(); T = 1000;
    out.a = { n: kos(130, 110, 100, 4800), kat: COZ.kat, neden: COZ.sonNeden, kodDusme: COZ.kodDusme, deneme: !!COZ.deneme };
    // b: bekleme (5 sn) + 3 ölçüm penceresi, çizim 60 ms'ye indi (aralık 85 ms: hâlâ yavaş)
    const nb = kos(85, 70, 60, 5200 + 5000);
    out.b = { n: nb, kat: COZ.kat, sakli: JSON.parse(localStorage.getItem('hayaletAvcilariCozKat') || 'null'), kilit: COZ.kodKilit, bayrak: COZ.sakli, neden: COZ.sonNeden };
    // b2: hâlâ yavaş (aralık 85, çizim 60): bir kademe daha (0,625), tabana kadar
    const nb2 = kos(85, 70, 60, 5000);
    out.b2 = { n: nb2, kat: COZ.kat };
    kos(60, 50, 40, 5200 + 5000); // 0,625 tutunur (60 → 40)
    kos(60, 50, 40, 6000); kos(45, 40, 30, 5200 + 5000); // 0,5'e iner ve tutunur
    const tabanda = COZ.kat;
    const nb3 = kos(45, 40, 30, 12000); // tabanda: daha aşağısı yok
    out.b3 = { tabanda, sonra: COZ.kat, n: nb3, kodTaban: cozKodTabanKat(), dpr: cizimDpr() };
    // c: kısalmadı → geri al + kilit
    sifirla(); T = 1000;
    kos(130, 110, 100, 4800);
    const dustu = COZ.kat;
    const nc = kos(128, 108, 98, 5200 + 5000);
    out.c = { dustu, n: nc, kat: COZ.kat, kilit: COZ.kodKilit, geri: COZ.geriAlma, neden: COZ.sonNeden };
    out.c2 = { n: kos(130, 110, 100, 15000), kat: COZ.kat };
    // d: darboğaz update (çizim kısa)
    sifirla(); T = 1000;
    out.d = { n: kos(130, 110, 20, 15000), kat: COZ.kat };
    // f: eski boyama yolu
    sifirla(); T = 1000;
    out.f = { n: kos(45, 1.5, 1, 4800), kat: COZ.kat, neden: COZ.sonNeden, taban: cozTabanKat() };
    kos(45, 1.5, 1, 40000);
    out.f2 = { kat: COZ.kat };
    // eski iki bağımsız değişkenli çağrı (sınamalar, eski yol) bozulmaz
    sifirla(); T = 1000; let n2 = 0; for (; T < 5800; T += 130) if (cozKarar(T, 110)) n2++;
    out.iki = { n: n2, kat: COZ.kat };
    sifirla();
    return out;
  });
  sina(`a) çizim kodu yavaşken bir kademe düşer (kat ${r.a.kat}; "${r.a.neden}")`, () => {
    assert.equal(r.a.n, 1); assert.equal(r.a.kat, 0.75); assert.equal(r.a.kodDusme, 1); assert.equal(r.a.deneme, true); assert.match(r.a.neden, /çizim kodu yavaş/);
  });
  sina(`b) çizim kısaldıysa kademe tutunur ve saklanır ("${r.b.neden}")`, () => {
    assert.equal(r.b.n, 0); assert.equal(r.b.kat, 0.75); assert.equal(r.b.kilit, false); assert.equal(r.b.bayrak, true);
    assert.ok(r.b.sakli && r.b.sakli.kat === 0.75, JSON.stringify(r.b.sakli));
  });
  sina(`b) hâlâ yavaşsa bir kademe daha (kat ${r.b2.kat})`, () => { assert.equal(r.b2.n, 1); assert.equal(r.b2.kat, 0.625); });
  sina(`e) taban: dpr 1,5'te kat ${r.b3.kodTaban}, arka tampon dpr'si ${r.b3.dpr}; daha aşağı inmez`, () => {
    assert.equal(r.b3.kodTaban, 0.5); assert.equal(r.b3.tabanda, 0.5); assert.equal(r.b3.sonra, 0.5); assert.equal(r.b3.n, 0); assert.ok(Math.abs(r.b3.dpr - 0.75) < 1e-9);
  });
  sina(`c) çizim kısalmadıysa geri alınır ve yol kilitlenir ("${r.c.neden}")`, () => {
    assert.equal(r.c.dustu, 0.75); assert.equal(r.c.n, 1); assert.equal(r.c.kat, 1); assert.equal(r.c.kilit, true); assert.equal(r.c.geri, 1);
    assert.equal(r.c2.n, 0); assert.equal(r.c2.kat, 1);
  });
  sina('d) darboğaz çizim değilse (update yavaş) düşmez', () => { assert.equal(r.d.n, 0); assert.equal(r.d.kat, 1); });
  sina(`f) eski boyama yolu eskisi gibi (kat ${r.f.kat}, taban ${r.f.taban}; sonunda ${r.f2.kat})`, () => {
    assert.equal(r.f.n, 1); assert.equal(r.f.kat, 0.75); assert.ok(!/çizim kodu/.test(r.f.neden)); assert.ok(r.f2.kat >= r.f.taban - 1e-9);
  });
  sina('f) çizim süresi verilmeyen eski çağrı biçimi yeni yolu tetiklemez', () => { assert.equal(r.iki.n, 0); assert.equal(r.iki.kat, 1); });
  sina('sayfa hatası yok (mantık)', () => assert.deepEqual(hatalar, []));
  await p.close();

  // e) dpr 1
  {
    const { p: p1 } = await sayfaAc(b, { viewport: { width: 812, height: 375 }, dpr: 1 });
    const t1 = await p1.evaluate(() => ({ kod: cozKodTabanKat(), boya: cozTabanKat() }));
    sina(`e) dpr 1'de çizim kodu yolunun tabanı ${t1.kod} (boyama yolu ${t1.boya})`, () => { assert.equal(t1.kod, 0.75); assert.equal(t1.boya, 1); });
    await p1.close();
  }
  // g) saklı kademe
  for (const [gun, bekle] of [[1, 0.625], [8, 1]]) {
    const { p: p2, hatalar: h2 } = await sayfaAc(b, { sakli: { kat: 0.625, gun } });
    const g = await p2.evaluate(() => {
      startGame();
      const ilk = __cozunurluk();
      quitToMenu(); startGame();
      const iki = __cozunurluk();
      return { ilk: ilk.kat, sakli: ilk.sakli, iki: iki.kat, tuval: ilk.tuval, w: innerWidth };
    });
    sina(`g) ${gun} günlük saklı kademe: ilk oyun kat ${g.ilk}, ikinci oyun ${g.iki} (tuval ${g.tuval})`, () => {
      assert.equal(g.ilk, bekle); assert.equal(g.iki, bekle); assert.equal(g.sakli, bekle !== 1);
      assert.equal(g.tuval[0], Math.floor(g.w * 1.5 * bekle));
    });
    sina(`sayfa hatası yok (saklı ${gun} gün)`, () => assert.deepEqual(h2, []));
    await p2.close();
  }
  await b.close();
}

// ---------- h: kaynak ----------
{
  const g = fs.readFileSync(path.join(WWW, 'game.js'), 'utf8'), k = fs.readFileSync(path.join(WWW, 'kayit.js'), 'utf8');
  const i = g.indexOf('// ONY2 (7 Aralık 2026; saha kayıtları'), j = g.indexOf('function cozOyunBasi()');
  sina('h) yeni kodda Math.random yok', () => { assert.ok(i > 0 && j > i); assert.ok(!/Math\.random/.test(g.slice(i, j))); });
  sina('h) kayıt özetinde çözünürlük ve çizim süresi', () => assert.ok(/cozOzeti\(\) \+ (bellekOzeti\(\) \+ )?(glOzeti\(\) \+ )?agOzeti\(\)/.test(k) && /" · çöz "/.test(k)));
}

// ---------- i: uçtan uca, işlemcide boyanan tuval benzetimi ----------
// Ana tuvale her drawImage, hedefin cihaz pikseli alanıyla orantılı süre bekler (işlemci boyaması gibi: 13 ns/piksel; tam
// çözünürlükte kare başına ≈ 100 ms). Gerçek oyun döngüsü, gerçek cozKarar, gerçek resizeCanvas ve önbellek yeniden kurulumu çalışır.
{
  const b = await chromium.launch({ executablePath: CHROMIUM, args: ['--autoplay-policy=no-user-gesture-required', '--enable-unsafe-swiftshader'] });
  const { p, hatalar } = await sayfaAc(b);
  await p.evaluate(() => {
    const P = CanvasRenderingContext2D.prototype, asil = P.drawImage;
    P.drawImage = function (...a) {
      const r = asil.apply(this, a);
      if (this.canvas === game.canvas) {
        const s = a[0], w = a.length >= 9 ? a[7] : a.length >= 5 ? a[3] : s.width, h = a.length >= 9 ? a[8] : a.length >= 5 ? a[4] : s.height;
        const m = this.getTransform(), alan = Math.min(Math.abs(w * h * (m.a * m.d - m.b * m.c)), this.canvas.width * this.canvas.height);
        const son = performance.now() + alan * 13e-6;
        while (performance.now() < son);
      }
      return r;
    };
    startGameParcali();
    setInterval(() => { if (!game.player) return; game.player.invuln = 1e9; game.player.hp = game.player.maxHp; if (!game.levelTransitioning) game.bossSpawnTimer = 1e9; const a = performance.now() / 1500; game.inputDir.x = Math.cos(a); game.inputDir.y = Math.sin(a); }, 300);
  });
  await p.waitForFunction(() => game.running && !game._yukle, null, { timeout: 120000 });
  const olc = (sn) => p.evaluate((sn) => new Promise((coz) => {
    const c = [], bas = performance.now(); let n = 0, son = bas;
    (function kare(t) { n++; c.push(COZ.sonCiz || 0); son = t; if (t - bas < sn * 1000) requestAnimationFrame(kare); else { c.sort((x, y) => x - y); coz({ kareSn: Math.round(n / ((son - bas) / 1000) * 10) / 10, ciz: Math.round(c[Math.floor(c.length / 2)]), ...__cozunurluk() }); } })(bas);
  }), sn);
  const once = await olc(2.5);
  // kademe başına ≈ 4,5 sn yavaş pencere + 5 sn bekleme + 4,5 sn sınama; tabana (0,5) kadar en çok 3 kademe
  await p.waitForFunction(() => COZ.kodDusme > 0 && !COZ.deneme && (COZ.kat <= cozKodTabanKat() + 1e-9 || COZ.sonCb - COZ.bekle > 12000), null, { timeout: 150000, polling: 500 }).catch(() => {});
  await p.waitForFunction(() => !COZ.deneme && COZ.sonCb > COZ.bekle, null, { timeout: 30000, polling: 500 }).catch(() => {});
  const sonra = await olc(2.5);
  const sakli = await p.evaluate(() => JSON.parse(localStorage.getItem('hayaletAvcilariCozKat') || 'null'));
  console.log(`   uçtan uca (işlemci boyaması benzetimi, 1333×747 dpr 1,5): önce kat ${once.kat} tuval ${once.tuval} çizim ${once.ciz} ms ${once.kareSn} kare/sn → sonra kat ${sonra.kat} tuval ${sonra.tuval} çizim ${sonra.ciz} ms ${sonra.kareSn} kare/sn (${sonra.neden})`);
  sina(`i) işlemcide boyanan tuvalde koruma kademe düşürür, çizim kısalır, kare hızı artar (çizim ${once.ciz} → ${sonra.ciz} ms; kare/sn ${once.kareSn} → ${sonra.kareSn}; kat ${sonra.kat})`, () => {
    assert.ok(once.ciz >= 50, 'benzetim yavaş değil: ' + once.ciz);
    assert.ok(sonra.kodDusme >= 1 && sonra.kat < 1 && sonra.geriAlma === 0, JSON.stringify(sonra));
    assert.ok(sonra.ciz <= once.ciz * 0.7, `çizim ${once.ciz} → ${sonra.ciz}`);
    assert.ok(sonra.kareSn >= once.kareSn * 1.3, `kare/sn ${once.kareSn} → ${sonra.kareSn}`);
    assert.ok(sakli && sakli.kat === sonra.kat, JSON.stringify(sakli));
  });
  sina('sayfa hatası yok (uçtan uca)', () => assert.deepEqual(hatalar, []));
  await b.close();
}

sunucu.close();
console.log(sonuclar.join('\n'));
const kalan = sonuclar.filter((s) => s.startsWith('✗')).length;
console.log(kalan ? `\n${kalan} sınama başarısız` : '\nONY2: hepsi geçti');
process.exit(kalan ? 1 : 0);
