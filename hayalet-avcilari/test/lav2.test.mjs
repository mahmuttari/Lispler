// Hayalet Avcıları: LAV2 — akıcı hibrit ateş kuyusu, kaotik lav biçimi, dağınık lale bahçesi sınırı.
// Denetler: lav biçimi tohumla deterministik ve düzensiz; hasar alanı eskisinin makul katı içinde ve görünen biçimle aynı;
// hasar alanında oyuncuyu hapseden cep yok; kare karışımı alfa değerleri geçerli ve sürekli; hareketi azalt (sabit, parçacıksız);
// resim yokken kod lavı çalışır; lale bahçesinde ~%30 düzenli seçimi deterministik.
// Çalıştırma: node hayalet-avcilari/test/lav2.test.mjs   (Playwright + Chromium; ağ gerekmez)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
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
function sina(ad, fn) {
  try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); }
}
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
const hatalar = [];
try {
  const p = await b.newPage({ viewport: { width: 844, height: 390 } });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await p.waitForFunction(() => typeof engelOlustur === 'function' && typeof animHazir === 'function' && animHazir('lav') >= 3, null, { timeout: 90000 });
  await p.evaluate(() => { save.playerName = 'Kiki'; persistSave(); startGame(); game.paused = true; });

  // ---- biçim: 60 lav, tohum konuma bağlı ----
  const veri = await p.evaluate(() => {
    const W = 110, H = 90, PAY = 7, OYUNCU = 22;
    const alan = (P, adim = 2) => ENGEL.bicimAlani(P, W, H, adim);
    // hasar alanı: oyuncu merkezinin lava değip hasar aldığı bölge (carpisma uzaklığı < OYUNCU); 3 px ızgara, kutunun çevresi 30 px geniş
    const hasar = (P) => { let n = 0; for (let y = -30; y < H + 30; y += 3) for (let x = -30; x < W + 30; x += 3) if (engelUzaklik(P, x, y) < OYUNCU) n++; return n * 9; };
    // cep: hasar vermeyen ama kutunun dışına ulaşamayan nokta (oyuncuyu hapseden girinti); ızgara doldurma
    const cepSay = (P) => {
      const x0 = -50, y0 = -50, nx = 70, ny = 63, g = 3, serbest = new Uint8Array(nx * ny);
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) serbest[j * nx + i] = engelUzaklik(P, x0 + i * g, y0 + j * g) >= OYUNCU ? 1 : 0;
      const gor = new Uint8Array(nx * ny), kuyruk = [0]; gor[0] = 1;
      while (kuyruk.length) {
        const k = kuyruk.pop(), i = k % nx, j = (k / nx) | 0;
        for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const ii = i + a, jj = j + c;
          if (ii < 0 || jj < 0 || ii >= nx || jj >= ny || gor[jj * nx + ii] || !serbest[jj * nx + ii]) continue;
          gor[jj * nx + ii] = 1; kuyruk.push(jj * nx + ii);
        }
      }
      let cep = 0; for (let k = 0; k < nx * ny; k++) if (serbest[k] && !gor[k]) cep++;
      return cep;
    };
    const profil = (P) => {
      const rs = [];
      for (let k = 0; k < 90; k++) { const t = k / 90 * Math.PI * 2; let d = 0; while (d < 80 && engelUzaklik(P, W / 2 + Math.cos(t) * d, H / 2 + Math.sin(t) * d) < 0) d++; rs.push(d); }
      const m = rs.reduce((a, c) => a + c) / rs.length;
      return { cv: Math.sqrt(rs.reduce((a, c) => a + (c - m) ** 2, 0) / rs.length) / m, puruz: rs.reduce((a, c, i) => a + Math.abs(c - rs[(i + 1) % rs.length]), 0) / m };
    };
    const out = [];
    for (let i = 0; i < 60; i++) {
      const kutu = { x: 100 + i * 37, y: 200 + i * 11, w: W, h: H };
      const th = engelTohumu(3 + (i % 5), 'lav', i, kutu);
      const o = engelOlustur({ ...kutu }, 'lav', i % 6, th);
      const o2 = engelOlustur({ ...kutu }, 'lav', i % 6, th); // aynı girdi → aynı biçim
      const eski = ENGEL.bicimGol(W, H, engelRastgele(th), PAY);
      const kutuIci = o.bicim.every((q) => q.t === 'd' ? q.x - q.r >= PAY - 0.01 && q.x + q.r <= W - PAY + 0.01 && q.y - q.r >= PAY - 0.01 && q.y + q.r <= H - PAY + 0.01
        : q.x - q.rx >= PAY - 0.01 && q.x + q.rx <= W - PAY + 0.01 && q.y - q.ry >= PAY - 0.01 && q.y + q.ry <= H - PAY + 0.01);
      out.push({
        ayni: JSON.stringify(o.bicim) === JSON.stringify(o2.bicim), tohum: th, parca: o.bicim.length,
        alanOran: alan(o.bicim) / alan(eski), hasarOran: hasar(o.carpisma) / hasar(eski), cep: cepSay(o.carpisma),
        carpismaAyni: o.carpisma.length === o.bicim.length && o.carpisma.every((q, k) => q === o.bicim[k] || JSON.stringify(q) === JSON.stringify(o.bicim[k])),
        pr: profil(o.bicim), eskiPr: profil(eski), kutuIci, imza: JSON.stringify(o.bicim),
      });
    }
    return out;
  });
  sina('lav biçimi tohumla deterministik (aynı girdi aynı biçim)', () => { assert.ok(veri.every((v) => v.ayni)); });
  sina('farklı tohum farklı biçim (60 lavda en az 55 ayrı biçim)', () => { assert.ok(new Set(veri.map((v) => v.imza)).size >= 55, String(new Set(veri.map((v) => v.imza)).size)); });
  sina('lav kenarı düzensiz: çok parçalı, yarıçap varyansı eşik üstünde, eski düzenli göle göre daha pürüzlü', () => {
    assert.ok(veri.every((v) => v.parca >= 9), `parça: ${Math.min(...veri.map((v) => v.parca))}`);
    assert.ok(veri.every((v) => v.pr.cv > 0.05), `cv: ${Math.min(...veri.map((v) => v.pr.cv)).toFixed(3)}`);
    const ort = (f) => veri.reduce((a, v) => a + f(v), 0) / veri.length;
    assert.ok(ort((v) => v.pr.puruz) > ort((v) => v.eskiPr.puruz) * 1.15, `pürüz ${ort((v) => v.pr.puruz).toFixed(2)} / eski ${ort((v) => v.eskiPr.puruz).toFixed(2)}`);
  });
  sina('biçim kutunun içinde (kıyı payı korunur: kenar resmi tuvale sığar)', () => { assert.ok(veri.every((v) => v.kutuIci)); });
  sina('lav alanı eskisinin 0,70–1,10 katı (hiçbir lavda belirgin büyümez)', () => {
    const en = Math.max(...veri.map((v) => v.alanOran)), az = Math.min(...veri.map((v) => v.alanOran));
    assert.ok(en <= 1.1 && az >= 0.7, `alan oranı ${az.toFixed(2)}–${en.toFixed(2)}`);
  });
  sina('hasar alanı (oyuncu yarıçapıyla) eskisinin en çok 1,15 katı; ortalaması eskisinden büyük değil', () => {
    const en = Math.max(...veri.map((v) => v.hasarOran)), ort = veri.reduce((a, v) => a + v.hasarOran, 0) / veri.length;
    assert.ok(en <= 1.15 && ort <= 1.0, `hasar oranı enÇok ${en.toFixed(2)}, ortalama ${ort.toFixed(2)}`);
  });
  sina('görünen lav ile hasar veren alan aynı biçim (çarpışma = biçim)', () => { assert.ok(veri.every((v) => v.carpismaAyni)); });
  sina('oyuncuyu hapseden cep yok: hasar vermeyen her nokta kutunun dışından ulaşılır', () => { assert.ok(veri.every((v) => v.cep === 0), `cep: ${veri.filter((v) => v.cep).length} lavda`); });

  // ---- kare karışımı ----
  const kr = await p.evaluate(() => {
    const o = [];
    for (let u = 0; u < 12; u += 0.013) o.push([u, ENGEL.lavKarisim(u, 3)]);
    for (const n of [3, 4]) for (const u of [0, 0.5, 2.999, 3, 7.25, -0.5]) o.push([u, ENGEL.lavKarisim(u, n), n]);
    return o;
  });
  sina('kare karışımı: kare dizinleri aralıkta, alfa [0,1]', () => {
    for (const [u, k, n = 3] of kr) {
      assert.ok(k.i0 >= 0 && k.i0 < n && k.i1 >= 0 && k.i1 < n && k.i1 === (k.i0 + 1) % n, `u=${u} ${JSON.stringify(k)}`);
      assert.ok(k.alfa >= 0 && k.alfa <= 1 && Number.isFinite(k.alfa), `u=${u} alfa ${k.alfa}`);
    }
  });
  sina('kare karışımı sürekli: sonraki kare alfa 1\'e varırken taban kareye geçince alfa 0; art arda değerler sıçramaz', () => {
    const d = kr.filter((x) => x.length === 2);
    for (let i = 1; i < d.length; i++) {
      const a = d[i - 1][1], c = d[i][1];
      // görünen sonuç = taban kare i0 + alfa × sonraki: geçişte (alfa ~1 → 0) taban kare bir ilerler, görüntü aynı kalır
      const kare = (k, hedef) => (k.i0 === hedef ? 1 - k.alfa : 0) + (k.i1 === hedef ? k.alfa : 0);
      for (let h = 0; h < 3; h++) assert.ok(Math.abs(kare(a, h) - kare(c, h)) < 0.12, `u=${d[i][0].toFixed(3)} kare ${h}: ${kare(a, h).toFixed(2)} → ${kare(c, h).toFixed(2)}`);
    }
  });

  // ---- çizim: hibrit, hareketi azalt, yedek ----
  const cizim = await p.evaluate(async () => {
    const kutu = { x: 40, y: 40, w: 110, h: 90 }, th = engelTohumu(4, 'lav', 0, kutu);
    const o = engelOlustur({ ...kutu }, 'lav', 0, th);
    const piksel = (fn) => { const cv = document.createElement('canvas'); cv.width = 220; cv.height = 190; const x = cv.getContext('2d'); fn(x); const d = x.getImageData(0, 0, 220, 190).data; let ozet = 0, say = 0; for (let i = 0; i < d.length; i += 4) { ozet = (ozet * 31 + d[i] + d[i + 1] * 7 + d[i + 2] * 13 + d[i + 3]) >>> 0; if (d[i + 3] > 8) say++; } return { ozet, say }; };
    const bekle = (ms) => new Promise((t) => setTimeout(t, ms));
    const ciz = (x) => lavCanli(x, o.x, o.y, o.w, o.h, o.bicim);
    const hareketli = [piksel(ciz)]; await bekle(350); hareketli.push(piksel(ciz));
    const yedekler = {};
    const sakla = ['an-lav-1', 'an-lav-2', 'an-lav-3'].map((k) => [k, GORSEL[k]]);
    sakla.forEach(([k]) => delete GORSEL[k]);
    const yedek = piksel(ciz);
    sakla.forEach(([k, im]) => { GORSEL[k] = im; });
    return { hareketli, yedek, faz: o.bicim.__lavFaz, yedekler };
  });
  sina('hibrit lav çizilir ve zamanla değişir (akış, kabarcık, parçacık)', () => {
    assert.ok(cizim.hareketli[0].say > 3000, `piksel ${cizim.hareketli[0].say}`);
    assert.notEqual(cizim.hareketli[0].ozet, cizim.hareketli[1].ozet);
    assert.ok(Number.isFinite(cizim.faz) && cizim.faz > 0, `faz ${cizim.faz}`);
  });
  sina('resim yüklenemezse eski kod lavı yedek çizer', () => { assert.ok(cizim.yedek.say > 500, `piksel ${cizim.yedek.say}`); });

  await p.emulateMedia({ reducedMotion: 'reduce' });
  const az = await p.evaluate(async () => {
    const kutu = { x: 40, y: 40, w: 110, h: 90 }, o = engelOlustur({ ...kutu }, 'lav', 0, engelTohumu(4, 'lav', 1, kutu));
    const piksel = (fn) => { const cv = document.createElement('canvas'); cv.width = 220; cv.height = 190; const x = cv.getContext('2d'); fn(x); const d = x.getImageData(0, 0, 220, 190).data; let ozet = 0; for (let i = 0; i < d.length; i += 4) ozet = (ozet * 31 + d[i] + d[i + 1] * 7 + d[i + 2] * 13 + d[i + 3]) >>> 0; return ozet; };
    const a = piksel((x) => lavCanli(x, o.x, o.y, o.w, o.h, o.bicim));
    await new Promise((t) => setTimeout(t, 500));
    return { a, c: piksel((x) => lavCanli(x, o.x, o.y, o.w, o.h, o.bicim)), azMi: animAzHareket() };
  });
  sina('hareketi azalt: lav sabit (kare 1, akış ve parçacık yok)', () => { assert.equal(az.azMi, true); assert.equal(az.a, az.c); });
  await p.emulateMedia({ reducedMotion: 'no-preference' });

  // ---- lale bahçesi: ~%30 düzenli ----
  const lale = await p.evaluate(() => {
    const tohumlar = []; for (let i = 0; i < 4000; i++) tohumlar.push(engelTohumu(1 + (i % 9), 'obje2', i, { x: 50 + i * 3, y: 70 + (i * 7) % 900, w: 120 + (i % 5) * 10, h: 90 }));
    const a = tohumlar.map((t) => ENGEL.duzenliMi(t)), c = tohumlar.map((t) => ENGEL.duzenliMi(t));
    const kutu = { x: 60, y: 60, w: 150, h: 100 }, th = engelTohumu(2, 'obje2', 3, kutu), o = engelOlustur({ ...kutu }, 'obje2', 'TR', th);
    return { oran: a.filter(Boolean).length / a.length, ayni: a.every((v, i) => v === c[i]), tohumBicimde: o.bicim.tohum === th, farkli: new Set(a).size === 2 };
  });
  sina('lale bahçesi: yaklaşık %30 nesne düzenli kalır, seçim tohumdan deterministik', () => {
    assert.ok(lale.oran > 0.26 && lale.oran < 0.34, `oran ${lale.oran}`);
    assert.ok(lale.ayni && lale.farkli && lale.tohumBicimde);
  });
  const laleResim = await p.evaluate(async () => {
    window.gorselUlkeHazirla && gorselUlkeHazirla('TR');
    for (let i = 0; i < 400 && !gorsel('ulke-TR-2'); i++) await new Promise((t) => setTimeout(t, 100));
    const out = { resim: !!gorsel('ulke-TR-2'), duz: [], dag: [], hata: null };
    try {
      for (let i = 0; i < 40 && (out.duz.length < 2 || out.dag.length < 2); i++) {
        const kutu = { x: 60 + i * 11, y: 60, w: 150, h: 100 }, th = engelTohumu(2, 'obje2', i, kutu), o = engelOlustur({ ...kutu }, 'obje2', 'TR', th);
        const R = engelResmi(o); if (!R) continue;
        const d = R.c.getContext('2d').getImageData(0, 0, R.c.width, R.c.height).data; let h = 0; for (let k = 0; k < d.length; k += 4) h = (Math.imul(h, 31) + d[k] + d[k + 1] * 7 + d[k + 3]) >>> 0;
        const kopya = engelOlustur({ ...kutu }, 'obje2', 'TR', th); engelResmi(kopya);
        const d2 = kopya._resim.c.getContext('2d').getImageData(0, 0, R.c.width, R.c.height).data; let h2 = 0; for (let k = 0; k < d2.length; k += 4) h2 = (Math.imul(h2, 31) + d2[k] + d2[k + 1] * 7 + d2[k + 3]) >>> 0;
        (ENGEL.duzenliMi(th) ? out.duz : out.dag).push({ h, h2, n: o.carpisma.length });
      }
    } catch (e) { out.hata = e.message; }
    return out;
  });
  sina('lale bahçesi resmi (ve yedek kod çizimi) hatasız çizilir; aynı tohum aynı resmi verir', () => {
    assert.equal(laleResim.hata, null);
    assert.ok(laleResim.dag.length >= 1 && laleResim.duz.length >= 1, JSON.stringify([laleResim.dag.length, laleResim.duz.length]));
    for (const v of [...laleResim.duz, ...laleResim.dag]) assert.equal(v.h, v.h2);
  });

  sina('sayfa hatası yok', () => { assert.deepEqual(hatalar, []); });
} catch (e) {
  sonuclar.push(`✗ akış yarıda kaldı: ${e.message.split('\n')[0]}`);
} finally {
  await b.close();
  sunucu.close();
}
sonuclar.forEach((s) => console.log(s));
const kalan = sonuclar.filter((s) => s.startsWith('✗'));
assert.equal(kalan.length, 0, `${kalan.length} sınama başarısız`);
console.log(`TAMAM: ${sonuclar.length} sınama`);
