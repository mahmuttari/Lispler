// Hayalet Avcıları ZEM-T: zemin parçası kurulumu oyun karesini takmaz — çevrimdışı sınama.
// Kök neden (29 Kasım 2026 ölçümü): parça kurulumu bölünmeden oyun karesinde yapılıyordu (Dünya Turu 8, dpr 2: 1x'te parça
// başına medyan 28 ms, 6x'te 136 ms; ekrandakiler hazırken bile çevre halkasından her karede bir parça).
// Beklenen: çevre parçaları adım adım (kare bütçesiyle) kurulur, çizim eskisiyle piksel piksel aynıdır, kamera haritayı
// gezerken ekranda eksik parça kalmaz, zemin silinince yarım kurulum atılır.
// Çalıştırma: node test/zemt.test.mjs (Playwright + Chromium)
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

const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
const hatalar = [];
try {
  // Telefon gibi: dpr 2 (zemin ölçeği 2, parça 1024 x 1024 piksel)
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(() => {
    localStorage.setItem('hayaletAvcilariDil', 'tr');
    localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof zeminKatmaniKur === 'function');

  // Dünya Turu 8 (yolculuk haritası 7200 x 1000); oyun döngüsü duraklatılır, kareler elle sürülür
  await p.evaluate(() => {
    startGame({ tur: true, ulke: 8 });
    game.paused = true; game.ghosts = []; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9; game.player.invuln = 1e9;
  });
  await p.waitForTimeout(5000); // ülkenin resimleri gelsin (gorsel-yuklendi önbelleği bir kez siler)

  const api = await p.evaluate(() => ({
    sayac: typeof window.zeminKatmaniSayac === 'function',
    test: !!(window.zeminKatmaniTest && typeof window.zeminKatmaniTest.kur === 'function' && typeof window.zeminKatmaniTest.adimliKur === 'function'),
  }));
  sina('sayaç ve sınama kancası var (zeminKatmaniSayac, zeminKatmaniTest.kur/adimliKur)', () => {
    assert.equal(api.sayac, true); assert.equal(api.test, true);
  });

  // 1) Adım adım kurulan parça, tek seferde kurulanla piksel piksel aynı
  const esit = api.test ? await p.evaluate(() => {
    const s = engelOlcegi() || 1, P = 512;
    const ozet = (cv) => {
      const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data;
      let h1 = 0x811c9dc5 >>> 0, dolu = 0;
      for (let i = 0; i < d.length; i++) { h1 = Math.imul(h1 ^ d[i], 16777619) >>> 0; }
      for (let i = 3; i < d.length; i += 4) if (d[i]) dolu++;
      return { h: h1, dolu, w: cv.width, hh: cv.height, d };
    };
    // ZMT2: aynı çizim komutları, tuvalin GPU ya da yazılım taramasında (Chrome okuma zamanına göre seçer) kenar yumuşatmasında
    // birkaç düzey farklı çıkabilir. Ölçüldü (Windows, 6 Aralık 2026): her parça hemen okununca altısı da tek seferde kurulanla
    // binde 1,2-2,4 kanal değeri farklı; okunmadan bırakınca yalnız biri binde 0,9. Mantık hatası (tohum/sıra) bütün benekleri
    // kaydırır, on binlerce değer değişir. Bu yüzden: ya özet aynı ya da farklı kanal değeri ≤ binde 5.
    const fark = (a, b) => { if (a.d.length !== b.d.length) return 1; let n = 0; for (let i = 0; i < a.d.length; i++) if (a.d[i] !== b.d[i]) n++; return n / a.d.length; };
    const sonuc = [];
    const nx = Math.ceil(game.worldW / P), ny = Math.ceil(game.worldH / P);
    const liste = [[0, 0], [1, 1], [3, 0], [6, 1], [9, 0], [Math.min(nx - 1, 13), Math.min(ny - 1, 1)]];
    // Önce bütün adımlı parçalar kurulur (ortak "test" katmanı her parçada yeniden kullanılır), sonra karşılaştırılır:
    // önceki parçanın bindirdiği katman sonradan temizlense de parça değişmemeli
    const adimli = liste.map(([cx, cy]) => zeminKatmaniTest.adimliKur(cx, cy, s));
    liste.forEach(([cx, cy], i) => {
      const a = zeminKatmaniTest.kur(cx, cy, s), bb = adimli[i];
      if (!a || !bb) { sonuc.push({ cx, cy, yok: true }); return; }
      const oa = ozet(a), ob = ozet(bb);
      const oran = oa.h === ob.h && oa.w === ob.w && oa.hh === ob.hh ? 0 : fark(oa, ob);
      sonuc.push({ cx, cy, ayni: oran <= 0.005, oran: +(oran * 1000).toFixed(2), dolu: oa.dolu, adim: bb._adim || 0 });
    });
    return sonuc;
  }) : [];
  sina(`adım adım kurulan parça tek seferde kurulanla aynı (6 parça; tarama yumuşatma farkı ≤ binde 5: ${esit.map((e) => e.oran).join(', ')})`, () => {
    assert.equal(esit.length, 6, JSON.stringify(esit));
    for (const e of esit) assert.equal(e.ayni, true, JSON.stringify(e));
    assert.ok(esit.some((e) => e.dolu > 1000), `boyalı parça yok: ${JSON.stringify(esit)}`);
  });
  sina('parça birden çok adımda kurulur (yol ve bindirme bölünmüş)', () => {
    assert.ok(esit.length && esit.every((e) => e.adim >= 4), JSON.stringify(esit));
  });

  // 2) Oyun içinde kamera haritayı gezer: çevre parçaları kare bütçesiyle kurulur, ekranda eksik parça kalmaz
  const gez = api.test ? await p.evaluate(() => {
    const s = engelOlcegi() || 1;
    // Tek seferlik kurulumun süresi (karşılaştırma tabanı): 6 parça, medyan
    const taban = [];
    for (const [cx, cy] of [[2, 0], [4, 1], [5, 0], [7, 1], [8, 0], [10, 1]]) {
      const t0 = performance.now(); zeminKatmaniTest.kur(cx, cy, s); taban.push(performance.now() - t0);
    }
    taban.sort((a, b) => a - b);
    const tabanMedyan = (taban[2] + taban[3]) / 2;
    zeminKatmaniTest.oyunIci = true; // oyun döngüsü duraklatılmış olsa da oyun içi bütçesi kullanılsın
    zeminKatmaniSil();
    const cv = document.createElement('canvas'); cv.width = game.W; cv.height = game.H; const c = cv.getContext('2d');
    const P = 512, cam = game.camera;
    cam.x = 0; cam.y = Math.max(0, (game.worldH - game.H) / 2);
    const s0 = { ...zeminKatmaniSayac() };
    // İlk görünüş: ekrandaki parçalar karede birer birer kurulur (kamera kıpırdamadan, en çok 10 kare)
    const gorunenTamam = () => {
      const x0 = Math.floor(cam.x / P), x1 = Math.floor((cam.x + game.W) / P), y0 = Math.floor(cam.y / P), y1 = Math.floor((cam.y + game.H) / P);
      for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) if (!game._zeminParcalari.has(cx + '|' + cy + '|' + s)) return false;
      return true;
    };
    for (let i = 0; i < 10 && (i === 0 || !gorunenTamam()); i++) zeminKatmaniCiz(c);
    const s1 = { ...zeminKatmaniSayac() };
    let eksikKare = 0, kare = 0;
    while (cam.x + game.W < game.worldW) {
      cam.x = Math.min(game.worldW - game.W, cam.x + 6); // ~6 birim/kare (koşan avcıdan hızlı)
      zeminKatmaniCiz(c);
      kare++;
      const x0 = Math.floor(cam.x / P), x1 = Math.floor((cam.x + game.W) / P), y0 = Math.floor(cam.y / P), y1 = Math.floor((cam.y + game.H) / P);
      let eksik = false;
      for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) if (!game._zeminParcalari.has(cx + '|' + cy + '|' + s)) eksik = true;
      if (eksik) eksikKare++;
    }
    const s2 = { ...zeminKatmaniSayac() };
    zeminKatmaniTest.oyunIci = false;
    return { tabanMedyan, kare, eksikKare, ilkSenkron: s1.senkron - s0.senkron, yolSenkron: s2.senkron - s1.senkron,
      arkaBiten: s2.arkaBiten - s1.arkaBiten, tekKarede: s2.tekKarede - s1.tekKarede, enUzunArkaMs: s2.enUzunArkaMs,
      parca: game._zeminParcalari.size };
  }) : null;
  if (gez) console.log(`gezinti: taban parça ${gez.tabanMedyan.toFixed(1)} ms, karede en uzun çevre kurulumu ${gez.enUzunArkaMs.toFixed(1)} ms, ${gez.arkaBiten} parça (${gez.tekKarede} tek karede)`);
  sina('oyunda gezerken çevre parçaları adım adım kurulur, sonradan ekrana giren parça kare içinde tek seferde kurulmaz', () => {
    assert.ok(gez, 'sınama kancası yok');
    assert.ok(gez.arkaBiten >= 20, JSON.stringify(gez));
    assert.equal(gez.yolSenkron, 0, JSON.stringify(gez));
  });
  // Eskiden her çevre parçası tek karede baştan sona kuruluyordu (tekKarede = arkaBiten); şimdi en çok dörtte biri
  // (yalnız boyası çok az olan, harita kenarındaki küçük parçalar) tek karede biter
  // ZMT2: bu ölçüt bir parçanın kare bütçesinden (oyunda 3 ms) pahalı olduğunu varsayar (ölçüldüğü makinede 28 ms). Parçanın
  // tamamı bütçeden ucuzsa (GPU'lu tuval: çizim komutları kaydedilir, tarama sonra) bütçe döngüsü onu doğru olarak tek karede
  // bitirir; o zaman asıl amaç denetlenir: karede çevre kurulumu bütçeyi bir adımdan fazla aşmaz (≤ 6 ms).
  const ucuz = gez && gez.tabanMedyan < 3;
  sina(ucuz ? `oyunda çevre kurulumu karede ≤ 6 ms (parça bütçeden ucuz: ${gez.tabanMedyan.toFixed(1)} ms; ${gez.tekKarede}/${gez.arkaBiten} tek karede, en uzun ${gez.enUzunArkaMs.toFixed(1)} ms)`
    : 'oyunda çevre parçalarının en çok dörtte biri tek karede baştan sona kurulur', () => {
    assert.ok(gez, 'sınama kancası yok');
    if (ucuz) assert.ok(gez.enUzunArkaMs <= 6, JSON.stringify(gez));
    else assert.ok(gez.tekKarede <= Math.max(2, gez.arkaBiten * 0.25), JSON.stringify(gez));
  });
  sina('kamera haritayı gezerken hiçbir karede ekranda eksik parça kalmaz', () => {
    assert.ok(gez, 'sınama kancası yok');
    assert.equal(gez.eksikKare, 0, JSON.stringify(gez));
  });

  // 3) Oyun dışında (duraklatma, geçiş) çevre hızla tamamlanır: 40 karede bütün halka hazır
  const disarda = api.test ? await p.evaluate(() => {
    zeminKatmaniTest.oyunIci = false;
    zeminKatmaniSil();
    const s = engelOlcegi() || 1, P = 512, cam = game.camera;
    cam.x = 2000; cam.y = Math.max(0, (game.worldH - game.H) / 2);
    const cv = document.createElement('canvas'); cv.width = game.W; cv.height = game.H; const c = cv.getContext('2d');
    for (let i = 0; i < 40; i++) zeminKatmaniCiz(c);
    const x0 = Math.floor(cam.x / P), x1 = Math.floor((cam.x + game.W) / P), y0 = Math.floor(cam.y / P), y1 = Math.floor((cam.y + game.H) / P);
    let eksik = 0, beklenen = 0;
    for (let cy = y0 - 1; cy <= y1 + 1; cy++) for (let cx = x0 - 1; cx <= x1 + 1; cx++) {
      if (cx < 0 || cy < 0 || cx * P > game.worldW || cy * P > game.worldH) continue;
      beklenen++; if (!game._zeminParcalari.has(cx + '|' + cy + '|' + s)) eksik++;
    }
    return { eksik, beklenen };
  }) : null;
  sina('oyun dışında 40 karede görünüm çevresi tamamlanır', () => {
    assert.ok(disarda && disarda.beklenen > 0, JSON.stringify(disarda));
    assert.equal(disarda.eksik, 0, JSON.stringify(disarda));
  });

  // 4) Zemin silinince yarım kurulum atılır; sonra kurulan parça yine eskisiyle aynı
  const sil = api.test ? await p.evaluate(() => {
    const s = engelOlcegi() || 1, P = 512, cam = game.camera;
    zeminKatmaniTest.oyunIci = true;
    zeminKatmaniSil();
    cam.x = 3000; cam.y = Math.max(0, (game.worldH - game.H) / 2);
    const cv = document.createElement('canvas'); cv.width = game.W; cv.height = game.H; const c = cv.getContext('2d');
    // Ekrandakiler karede birer kurulur; sonra çevreden bir parça başlar ve yarım kalır (en çok 30 kare)
    for (let i = 0; i < 30 && !zeminKatmaniSayac().arkaSuruyor; i++) zeminKatmaniCiz(c);
    const once = { ...zeminKatmaniSayac() };
    const yarim = !!once.arkaSuruyor;
    zeminKatmaniSil();
    const bos = game._zeminParcalari.size;
    for (let i = 0; i < 400; i++) zeminKatmaniCiz(c);
    const sonra = { ...zeminKatmaniSayac() };
    zeminKatmaniTest.oyunIci = false;
    // Çevreden bir parça: önbellektekiyle tek seferde kurulan aynı mı
    const x1 = Math.floor((cam.x + game.W) / P) + 1, y = Math.floor(cam.y / P);
    const ozet = (cv2) => { const d = cv2.getContext('2d').getImageData(0, 0, cv2.width, cv2.height).data; let h = 0x811c9dc5 >>> 0; for (let i = 0; i < d.length; i++) h = Math.imul(h ^ d[i], 16777619) >>> 0; return h; };
    const onb = game._zeminParcalari.get(x1 + '|' + y + '|' + s);
    const ayni = onb ? ozet(onb) === ozet(zeminKatmaniTest.kur(x1, y, s)) : null;
    return { yarim, bos, iptal: sonra.iptal - once.iptal, ayni };
  }) : null;
  sina('zemin silinince yarım kalan çevre kurulumu atılır, sonra kurulan parça eskisiyle aynı', () => {
    assert.ok(sil, 'sınama kancası yok');
    assert.equal(sil.yarim, true, JSON.stringify(sil));
    assert.equal(sil.bos, 0, JSON.stringify(sil));
    assert.ok(sil.iptal >= 1, JSON.stringify(sil));
    assert.equal(sil.ayni, true, JSON.stringify(sil));
  });

  // 5) Klasik haritada da (Bölüm 5) adım adım kurulum eskisiyle aynı
  const klasik = api.test ? await p.evaluate(() => {
    endGame(false); online.mode = null;
    startGame(); game.level = 5; buildWalls(); buildWaters(); buildHazards(); zeminKatmaniKur();
    game.paused = true; game.ghosts = []; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9;
    const s = engelOlcegi() || 1;
    const ozet = (cv) => { const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let h = 0x811c9dc5 >>> 0; for (let i = 0; i < d.length; i++) h = Math.imul(h ^ d[i], 16777619) >>> 0; return h; };
    const r = [];
    for (const [cx, cy] of [[0, 0], [1, 1], [2, 2], [1, 3]]) {
      const a = zeminKatmaniTest.kur(cx, cy, s), bb = zeminKatmaniTest.adimliKur(cx, cy, s);
      r.push(!!a && !!bb && ozet(a) === ozet(bb));
    }
    return r;
  }) : [];
  sina('klasik haritada (Bölüm 5) adım adım kurulum eskisiyle piksel piksel aynı', () => {
    assert.equal(klasik.length, 4); assert.ok(klasik.every(Boolean), JSON.stringify(klasik));
  });

  sina('sayfa hatası yok', () => { assert.deepEqual(hatalar, []); });
} catch (e) {
  sonuclar.push(`✗ akış yarıda kaldı: ${e.message.split('\n')[0]}`);
} finally {
  await b.close();
  sunucu.close();
}
for (const s of sonuclar) console.log(s);
const kotu = sonuclar.filter((s) => s.startsWith('✗')).length;
console.log(kotu ? `KALAN: ${kotu} sınama` : `TAMAM: ${sonuclar.length} sınama`);
process.exit(kotu ? 1 : 0);
