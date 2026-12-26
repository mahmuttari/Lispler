// Hayalet Avcıları: GPU1 — kare başına boyama bütçesi, ana tuvalin arka tamponu ve çözünürlük koruması.
// Saha: Android (dpr 2,81; 384×711) telefonda klasik oyun 35-80 ms kare veriyordu, update+render 1-2 ms. Bu sınama boyama
// yükünü süreyle değil SAYIYLA ölçer (yazılım boyayan sınama makinesinde süre gürültülüdür):
//  - arka tampon dpr'si en çok 2; oyun yeniden başlayınca / boş "resize" olayında arka tampon yeniden kurulmaz;
//  - kare başına boyanan piksel ≤ 5,5 ekran (bugün bölgede ≈3,6, geçitte ≈4,6), aynı karede değişen önbellek tuvali ana tuvale basılmaz, getImageData yok;
//  - eski bölümün önbellek tuvalleri bırakılırken belleği geri verilir (boyut 0);
//  - çözünürlük koruması: boyama yetişmezse kademe düşer, kod yavaşsa ya da kare hızlıysa düşmez, dpr 1'in altına inmez.
// Çalıştırma: node test/gpu1.test.mjs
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
  const p = await tarayici.newPage({ viewport: { width: 384, height: 711 }, deviceScaleFactor: 2.8125 });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(() => {
    localStorage.setItem('hayaletAvcilariDil', 'tr');
    localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
    // ---- ölçüm kancaları (sayfa betiklerinden önce) ----
    const S = window.__G = { acik: false, kare: 0, k: null, boyutAtama: 0 };
    S.yeni = () => ({ px: 0, di: 0, kirliPx: 0, kirli: [], gid: 0, golge: 0, filtre: 0 });
    const P = CanvasRenderingContext2D.prototype;
    const ana = () => { try { return game.canvas; } catch (_) { return null; } };
    const alan = (ctx, x, y, w, h) => { // aygıt pikselinde, tuvale kırpılmış sınır kutusu
      const m = ctx.getTransform(), c = ctx.canvas, xs = [x, x + w, x, x + w], ys = [y, y, y + h, y + h];
      let a = 1e9, b = -1e9, cc = 1e9, d = -1e9;
      for (let i = 0; i < 4; i++) { const X = m.a * xs[i] + m.c * ys[i] + m.e, Y = m.b * xs[i] + m.d * ys[i] + m.f; a = Math.min(a, X); b = Math.max(b, X); cc = Math.min(cc, Y); d = Math.max(d, Y); }
      return Math.max(0, Math.min(c.width, b) - Math.max(0, a)) * Math.max(0, Math.min(c.height, d) - Math.max(0, cc));
    };
    const sar = (ad, fn) => { const o = P[ad]; P[ad] = function (...a) { if (S.acik) { try { fn(this, a); } catch (_) { /* ölçüm çizimi bozmasın */ } } return o.apply(this, a); }; };
    const durum = (ctx) => { if (ctx.shadowBlur > 0 && !/, 0\)$/.test(ctx.shadowColor)) S.k.golge++; if (ctx.filter && ctx.filter !== 'none') S.k.filtre++; };
    sar('drawImage', (ctx, a) => {
      const s = a[0];
      if (ctx.canvas !== ana()) { ctx.canvas.__kirli = S.kare; return; }
      const nw = s.naturalWidth || s.width, nh = s.naturalHeight || s.height;
      const [dx, dy, dw, dh] = a.length >= 9 ? [a[5], a[6], a[7], a[8]] : a.length >= 5 ? [a[1], a[2], a[3], a[4]] : [a[1], a[2], nw, nh];
      const px = alan(ctx, dx, dy, dw, dh);
      S.k.di++; S.k.px += px; durum(ctx);
      if (s instanceof HTMLCanvasElement && s.__kirli === S.kare) { S.k.kirliPx += s.width * s.height; S.k.kirli.push(s.width + 'x' + s.height); }
    });
    sar('fillRect', (ctx, a) => { if (ctx.canvas !== ana()) { ctx.canvas.__kirli = S.kare; return; } S.k.px += alan(ctx, a[0], a[1], a[2], a[3]); durum(ctx); });
    for (const ad of ['fill', 'stroke', 'fillText', 'strokeText', 'clearRect', 'putImageData', 'strokeRect']) sar(ad, (ctx) => { if (ctx.canvas !== ana()) ctx.canvas.__kirli = S.kare; else durum(ctx); });
    sar('getImageData', (ctx, a) => { if (ctx.canvas === ana() || Math.abs(a[2] * a[3]) >= 65536) S.k.gid++; }); // küçük sprite kutusu ölçümü (ilk görünüşte bir kez) sayılmaz
    for (const pr of ['width', 'height']) {
      const d = Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype, pr);
      Object.defineProperty(HTMLCanvasElement.prototype, pr, { get: d.get, set(v) { if (this === ana()) S.boyutAtama++; else this.__kirli = S.kare; return d.set.call(this, v); } });
    }
  });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof yolculukHaritaKur === 'function' && typeof cozKarar === 'function');
  await p.waitForTimeout(1500);

  // ---- 1) Klasik oyun: kare başına boyama bütçesi (bölge ortası ve geçit) ----
  const butce = await p.evaluate(async () => {
    const S = window.__G;
    online.mode = null; startGame();
    await new Promise((r) => setTimeout(r, 2500));
    const out = { tuval: [game.canvas.width, game.canvas.height], ic: [innerWidth, innerHeight], yerler: [] };
    const zs = game._yolculukDuzen.zones;
    const yerler = [];
    for (const i of [0, 3, 6]) { const z = zs[i]; if (!z) continue; yerler.push({ ad: 'bölge ' + (i + 1), x: (z.x0 + (z.gate ? z.gate.x0 : z.x1)) / 2 }); if (z.gate) yerler.push({ ad: 'geçit ' + (i + 1), x: z.gate.x0 }); }
    for (const q of yerler) {
      game.player.x = q.x; game.player.y = game.worldH / 2; game.player.invuln = 1e9; game.player.dead = false; game.player.hp = game.player.maxHp || 3;
      await new Promise((r) => setTimeout(r, 1200)); // önbellekler bu görünümde ısınsın
      game.player.x = q.x; game.player.y = game.worldH / 2;
      const kareler = [];
      await new Promise((bitti) => {
        let n = 0;
        const adim = () => { if (n > 0) kareler.push(S.k); if (n >= 45) { S.acik = false; return bitti(); } S.kare++; S.k = S.yeni(); S.acik = true; n++; requestAnimationFrame(adim); };
        requestAnimationFrame(adim);
      });
      const ekran = game.canvas.width * game.canvas.height, sirali = (f) => kareler.map(f).sort((a, b) => a - b);
      const ort = (f) => { const a = sirali(f); return a[Math.floor(a.length / 2)]; };
      out.yerler.push({ ad: q.ad, pxOrt: +(ort((k) => k.px) / ekran).toFixed(2), pxEnCok: +(Math.max(...kareler.map((k) => k.px)) / ekran).toFixed(2),
        di: ort((k) => k.di), kirliOrt: +(ort((k) => k.kirliPx) / ekran).toFixed(3), kirliKare: kareler.filter((k) => k.kirliPx > 0.25 * ekran).length,
        kirliOrnek: [...new Set(kareler.flatMap((k) => k.kirli))].slice(0, 6), gid: kareler.reduce((a, k) => a + k.gid, 0),
        golge: ort((k) => k.golge), filtre: Math.max(...kareler.map((k) => k.filtre)), kare: kareler.length });
    }
    return out;
  });
  console.log(JSON.stringify(butce));
  sina('arka tampon dpr üst sınırı 2 (dpr 2,81 ekranda 768×1422)', () => {
    assert.ok(butce.tuval[0] <= butce.ic[0] * 2 && butce.tuval[1] <= butce.ic[1] * 2, `tuval ${butce.tuval}`);
    assert.deepEqual(butce.tuval, [768, 1422]);
  });
  for (const y of butce.yerler) {
    sina(`${y.ad}: kare başına boyanan piksel ≤ 5,5 ekran (ortanca ${y.pxOrt}, en çok ${y.pxEnCok}; ${y.di} drawImage)`, () => {
      assert.ok(y.pxOrt <= 5.5, `ortanca ${y.pxOrt} ekran`); assert.ok(y.pxEnCok <= 7, `en çok ${y.pxEnCok} ekran`);
    });
    sina(`${y.ad}: aynı karede değişen büyük önbellek tuvali basılmıyor (doku yeniden yüklemesi yok)`, () => {
      assert.ok(y.kirliOrt <= 0.05, `ortanca ${y.kirliOrt} ekran; ${y.kirliOrnek}`);
      assert.ok(y.kirliKare <= 4, `${y.kirliKare}/${y.kare} karede > 0,25 ekranlık değişmiş tuval: ${y.kirliOrnek}`);
    });
    sina(`${y.ad}: kare döngüsünde ana tuvalden ya da büyük tuvalden getImageData, tuval süzgeci ve gölge bulanıklığı yok`, () => {
      assert.equal(y.gid, 0, `${y.gid} getImageData`); assert.equal(y.filtre, 0); assert.ok(y.golge <= 2, `gölgeli ${y.golge} çizim`);
    });
  }

  // ---- 2) Arka tampon korunur; eski önbellek tuvallerinin belleği geri verilir ----
  const tampon = await p.evaluate(async () => {
    const S = window.__G;
    const parcalar = [...game._zeminParcalari.values()].filter(Boolean);
    const engeller = []; for (const l of [game.walls, game.waters, game.spikes, game.lavas]) for (const o of l) if (o._resim && o._resim.c) engeller.push(o._resim.c);
    const once = S.boyutAtama;
    window.dispatchEvent(new Event('resize'));
    const bosOlay = S.boyutAtama - once;
    endGame(false);
    startGame();
    const yeniden = S.boyutAtama - once - bosOlay;
    const out = { bosOlay, yeniden, parca: parcalar.length, parcaDolu: parcalar.filter((c) => c.width > 0).length, engel: engeller.length, engelDolu: engeller.filter((c) => c.width > 0).length,
      tuval: [game.canvas.width, game.canvas.height], donusum: game.ctx.getTransform().a, vs: game.viewScale || 1 }; // KMR1: ctx dönüşümü = dpr × viewScale
    await new Promise((r) => setTimeout(r, 800));
    // yeni oyun çiziliyor mu (bırakılmış tuvale çizim hatası olmamalı)
    let hata = ''; try { render(); } catch (e) { hata = e.message; }
    out.hata = hata; out.yeniParca = [...game._zeminParcalari.values()].filter((c) => c && c.width > 0).length;
    return out;
  });
  console.log(JSON.stringify(tampon));
  sina('boş "resize" olayı ve yeniden başlatma ana tuvalin arka tamponunu yeniden kurmaz', () => {
    assert.equal(tampon.bosOlay, 0, `resize olayında ${tampon.bosOlay} atama`); assert.equal(tampon.yeniden, 0, `startGame'de ${tampon.yeniden} atama`);
    assert.deepEqual(tampon.tuval, [768, 1422]); assert.ok(Math.abs(tampon.donusum - 2 * tampon.vs) < 1e-4, `dönüşüm ${tampon.donusum} ≠ 2 × ${tampon.vs}`);
  });
  sina('eski bölümün zemin parçaları ve engel resimleri bırakılırken belleği geri verilir', () => {
    assert.ok(tampon.parca >= 4 && tampon.engel >= 4, `ölçülecek önbellek yok (${tampon.parca} parça, ${tampon.engel} engel)`);
    assert.equal(tampon.parcaDolu, 0, `${tampon.parcaDolu}/${tampon.parca} zemin parçası hâlâ dolu`);
    assert.equal(tampon.engelDolu, 0, `${tampon.engelDolu}/${tampon.engel} engel resmi hâlâ dolu`);
    assert.equal(tampon.hata, ''); assert.ok(tampon.yeniParca >= 1, 'yeni oyunun zemin parçaları kurulmadı');
  });

  // ---- 3) Çözünürlük koruması: sanal saatle karar mantığı ----
  const coz = await p.evaluate(async () => {
    const sifirla = () => { COZ.kat = 1; COZ.sonCb = 0; COZ.pBas = 0; COZ.ara.length = 0; COZ.is.length = 0; COZ.yavas = 0; COZ.bekle = 0; COZ.dusme = 0; };
    const kos = (aralik, isMs, sure, bas = 1000) => { let t = bas, n = 0; for (; t < bas + sure; t += aralik) if (cozKarar(t, isMs)) n++; return n; };
    const out = {};
    sifirla(); out.hizli = { n: kos(8.33, 1.5, 20000), kat: COZ.kat };            // 120 Hz, akıcı
    sifirla(); out.altmis = { n: kos(16.7, 6, 20000), kat: COZ.kat };             // 60 Hz
    sifirla(); out.kodYavas = { n: kos(45, 30, 20000), kat: COZ.kat };            // kod yavaş: çözünürlük işe yaramaz
    sifirla(); const ilk = kos(45, 1.5, 4000); out.kisa = { n: ilk, kat: COZ.kat }; // 4 sn yavaş: henüz düşmez (3 pencere = 4,5 sn)
    sifirla(); out.yavas5 = { n: kos(45, 1.5, 5200), kat: COZ.kat };              // 5 sn boyama yavaş: bir kademe
    out.bekleme = { n: kos(45, 1.5, 4000, 1000 + 5200 + 45), kat: COZ.kat };      // hemen ardından 4 sn: bekleme süresi, düşmez
    sifirla(); out.uzun = { n: kos(45, 1.5, 60000), kat: COZ.kat, dpr: cizimDpr(), taban: cozTabanKat() }; // hep yavaş: tabana iner, altına inmez
    sifirla(); kos(45, 1.5, 3200); kos(8.33, 1.5, 2000, 1000 + 3200 + 8); out.toparlandi = { n: kos(45, 1.5, 3200, 7000), kat: COZ.kat }; // araya hızlı pencere girdi: sayaç sıfırlanır
    sifirla(); kos(45, 1.5, 3200); cozKarar(1000 + 3200 + 400, 1.5); out.duraklama = { n: kos(45, 1.5, 3200, 5000), kat: COZ.kat }; // duraklama: baştan
    // Uygulama: kademe düşünce tuval ve önbellek ölçeği birlikte iner; yeni oyunda bir kademe geri denenir
    sifirla(); COZ.kat = 0.75; resizeCanvas();
    out.uygula = { tuval: [game.canvas.width, game.canvas.height], olcek: engelOlcegi(), a: game.ctx.getTransform().a, W: game.W, H: game.H, vs: game.viewScale || 1 }; // KMR1
    let hata = ''; try { render(); render(); } catch (e) { hata = e.message; }
    out.uygula.hata = hata;
    COZ.dusme = 1; endGame(false); startGame();
    out.geri = { kat: COZ.kat, tuval: [game.canvas.width, game.canvas.height] };
    COZ.kat = 0.75; COZ.dusme = 3; endGame(false); startGame();
    out.kalici = { kat: COZ.kat };
    sifirla(); endGame(false);
    return out;
  });
  console.log(JSON.stringify(coz));
  sina('akıcı kare (120 Hz, 60 Hz) çözünürlüğü düşürmez', () => { assert.equal(coz.hizli.kat, 1); assert.equal(coz.altmis.kat, 1); });
  sina('kod yavaşken (update+render aralığın ≥ %40\'ı) çözünürlük düşmez', () => { assert.equal(coz.kodYavas.kat, 1); assert.equal(coz.kodYavas.n, 0); });
  sina('boyama 4 sn yavaşsa beklenir, ≈5 sn yavaşsa bir kademe düşülür (dpr 2 → 1,5)', () => {
    assert.equal(coz.kisa.kat, 1); assert.equal(coz.yavas5.n, 1); assert.equal(coz.yavas5.kat, 0.75);
  });
  sina('kademe değişince 5 sn beklenir (önbellekler kurulurken yeniden düşülmez)', () => { assert.equal(coz.bekleme.n, 0); assert.equal(coz.bekleme.kat, 0.75); });
  sina('sürekli yavaşlıkta en çok dpr 1\'e inilir', () => { assert.equal(coz.uzun.kat, 0.5); assert.equal(coz.uzun.dpr, 1); assert.equal(coz.uzun.n, 3); });
  sina('araya hızlı pencere ya da duraklama girerse sayaç baştan başlar', () => { assert.equal(coz.toparlandi.kat, 1); assert.equal(coz.duraklama.kat, 1); });
  sina('kademe uygulanınca tuval ve önbellek ölçeği birlikte iner, görüş alanı değişmez, çizim hatasız', () => {
    assert.deepEqual(coz.uygula.tuval, [576, 1066]); assert.equal(coz.uygula.olcek, 1.5); assert.ok(Math.abs(coz.uygula.a - 1.5 * coz.uygula.vs) < 1e-4); // KMR1: dönüşüm = dpr × viewScale
    assert.ok(Math.abs(coz.uygula.W - 384 / coz.uygula.vs) < 1e-6); assert.ok(Math.abs(coz.uygula.H - 711 / coz.uygula.vs) < 1e-6); assert.equal(coz.uygula.hata, ''); // KMR1: görüş = pencere / viewScale; kademe değişince değişmez
  });
  sina('yeni oyunda bir kademe geri denenir; oturumda 3 düşüşten sonra yükseltilmez', () => {
    assert.equal(coz.geri.kat, 1); assert.deepEqual(coz.geri.tuval, [768, 1422]); assert.equal(coz.kalici.kat, 0.75);
  });
  sina('sayfa hatası yok', () => assert.deepEqual(hatalar, []));
} finally {
  await tarayici.close();
  sunucu.close();
}
console.log(sonuclar.join('\n'));
if (sonuclar.some((s) => s.startsWith('✗'))) process.exit(1);
