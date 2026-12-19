// Hayalet Avcıları TAK1: "Hafif donarak oynamaya başladı" (kullanıcı, 29 Kasım 2026) — kare sıçramalarının 3D dışı kökleri.
// Ölçüm (S/tak1/KOK-NEDEN.md; 390×844, CPU 6x): bugünkü sürümde oyun ortasındaki yeni uzun kareler
//   K1 FIX4 yol alanı: hücrenin duvarlı olup olmadığı tembel hesaplanıyor; ızgara İLK kurulduğunda ve köprü açılınca BAŞTAN
//      kuruluyordu (bütün hücreler soğuk). O karedeki BFS ~2600 collidesWalls yapıyordu (~20 ms; 24 sn'de 6 kez). Düzeltme:
//      köprü değişince eski ızgara taşınır, yalnız o köprünün kutusu sıfırlanır; ızgara bölüm kurulurken avcının çevresinde
//      (hayaletIzgaraHazirla) bir kez dolar. Hücre değerleri aynıdır, yalnız hesaplandıkları an değişir.
//   K2 ünlü yapılar (YAP-P) ve YUK1: ülkenin resimleri bölüm başında yükleniyor, gelince "gorsel-yuklendi" bütün engel ve
//      zemin önbelleğini siliyor; büyük yapı önbellekleri oyun ortasında yeniden kuruluyordu (5-11 sn'de 24 tuval / 5,3 MP,
//      eski sürümde 9 / 1,0 MP). Düzeltme: sonraki ülkenin resimleri damga ve uçak geçişinde yüklenir; "gorsel-yuklendi"
//      olayı yüklenen ülkeleri bildirir, engel ve zemin dinleyicileri başka ülkenin resmi için önbelleği silmez; menüden
//      başlatılan turda seçili ülkenin resimleri tur ekranında (openDunyaTuru, turUlkeSec) yüklenir.
// Ölçütler: (1) bölüm başında avcı çevresinde soğuk hücre yok ve değerler tembel hesapla aynı, (2) köprü açılınca taşınan
// ızgara tembel hesapla birebir aynı ve yalnız köprü kutusu soğuk, (3) hayalet yolları eski (baştan kurulum) ve yeni
// ızgarayla birebir aynı, (4) BFS'deki soğuk hücre çağrıları en az 2,5 kat azalır ve hiçbir BFS tam soğuk pencereye
// (eskide ~2600-4200 hücre) girmez: tek BFS en çok 1200 hücre (avcı ilerledikçe ve köprü açılınca yeni bölgenin kenarı),
// (5) geçiş başlarken sonraki ülke yüklenmeye başlar, (6) yeni bölüm başladıktan sonra "gorsel-yuklendi" ile önbellek silinmez,
// (7) geçişte gelen sonraki ülkenin resimleri şimdiki haritanın engel/zemin önbelleğini silmez (olay ayrıntısında ülke kodu),
// (8) menüden başlatılan turda tur ekranı seçili ülkeyi önceden yükler, "Başla"dan sonra önbellek silinmez.
// Çalıştırma: node test/tak1.test.mjs   (Playwright + Chromium; ağ ve Firebase gerekmez; ~1 dk)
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
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(() => {
    localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof hayaletAlan === 'function' && typeof turUlkesiBitti === 'function', null, { timeout: 20000 });

  // ---- K1: yol ızgarası bölüm başında dolar, köprü açılınca taşınır ----
  const k1 = await p.evaluate(() => {
    online.mode = null;
    startGame({ tur: true, ulke: ulkeKodla('ES').sira });
    game.paused = true; game.ghosts = []; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9;
    const sonuc = { islev: typeof hayaletIzgaraHazirla === 'function' && typeof HYOL_YARICAPLAR === 'object', pencereSoguk: {}, esit: true, kopruEsit: true, kopruSoguk: {}, kopruYeniSurum: true };
    if (!sonuc.islev) return sonuc;
    const hx = Math.floor(game.player.x / HYOL_HUC);
    const ayni = (G, r) => { for (let c = 0; c < G.kapali.length; c++) { if (G.kapali[c] < 0) continue; const ix = c % G.nx, iy = Math.floor(c / G.nx);
      if (G.kapali[c] !== (collidesWalls((ix + 0.5) * HYOL_HUC, (iy + 0.5) * HYOL_HUC, r) ? 1 : 0)) return { r, ix, iy }; } return null; };
    for (const r of [22, 14, 44]) {
      const G = hayaletIzgaralar.get(r);
      if (!G) { sonuc.pencereSoguk[r] = 'yok'; continue; }
      let n = 0;
      for (let ix = Math.max(0, hx - HYOL_MENZIL); ix <= Math.min(G.nx - 1, hx + HYOL_MENZIL); ix++) for (let iy = 0; iy < G.ny; iy++) if (G.kapali[iy * G.nx + ix] < 0) n++;
      sonuc.pencereSoguk[r] = n;
      const f = ayni(G, r); if (f) { sonuc.esit = false; sonuc.ilkFark = f; }
    }
    // Köprü açılır: ızgara yeni sürümle taşınır; bütün hücreleri doldur ve tembel hesapla karşılaştır
    const once = {}; for (const r of [22, 14, 44]) { const G = hayaletIzgara(r); for (let c = 0; c < G.kapali.length; c++) if (G.kapali[c] < 0) hayaletHucreKapali(G, r, c % G.nx, Math.floor(c / G.nx)); once[r] = G.surum; }
    const ilkAcik = game.kopruAcik.slice();
    game.kopruAcik[0] = true;
    for (const r of [22, 14, 44]) {
      const G = hayaletIzgara(r);
      if (G.surum === once[r]) sonuc.kopruYeniSurum = false;
      sonuc.kopruSoguk[r] = G.soguk;
      const f = ayni(G, r); if (f) { sonuc.kopruEsit = false; sonuc.kopruFark = f; }
      for (let c = 0; c < G.kapali.length; c++) if (G.kapali[c] < 0) hayaletHucreKapali(G, r, c % G.nx, Math.floor(c / G.nx));
      const f2 = ayni(G, r); if (f2) { sonuc.kopruEsit = false; sonuc.kopruFark = f2; }
    }
    game.kopruAcik = ilkAcik;
    sonuc.hucre = hayaletIzgara(22).nx * hayaletIzgara(22).ny;
    return sonuc;
  });
  sina('hayaletIzgaraHazirla ve HYOL_YARICAPLAR var', () => assert.ok(k1.islev));
  sina('bölüm başında avcının BFS penceresinde soğuk hücre yok (3 yarıçap), değerler tembel hesapla aynı', () => {
    assert.deepEqual(Object.values(k1.pencereSoguk), [0, 0, 0], JSON.stringify(k1.pencereSoguk));
    assert.ok(k1.esit, JSON.stringify(k1.ilkFark));
  });
  sina('köprü açılınca ızgara taşınır: yeni sürüm, değerler birebir aynı, yalnız köprü kutusu soğuk', () => {
    assert.ok(k1.kopruYeniSurum, 'sürüm artmadı');
    assert.ok(k1.kopruEsit, JSON.stringify(k1.kopruFark));
    for (const r of [22, 14, 44]) assert.ok(k1.kopruSoguk[r] > 0 && k1.kopruSoguk[r] < k1.hucre / 20, `r=${r}: ${k1.kopruSoguk[r]} / ${k1.hucre}`);
  });

  // (3) ve (4): kovalama benzetimi. A = eski davranış (ızgara ilk BFS'de ve köprü açılınca baştan kurulur), B = yeni
  // (bölüm başında hazırlanır, köprüde taşınır). Yollar ve BFS içindeki collidesWalls (soğuk hücre) sayısı karşılaştırılır.
  const k2 = await p.evaluate(() => {
    const ilkAlan = window.hayaletAlan, ilkCarp = window.collidesWalls;
    let bfsIcinde = false, sogukCagri = 0, bfsSay = 0, enCokTek = 0;
    window.hayaletAlan = function (...a) { const s0 = sogukCagri; bfsIcinde = true; bfsSay++; try { return ilkAlan.apply(this, a); } finally { bfsIcinde = false; enCokTek = Math.max(enCokTek, sogukCagri - s0); } };
    window.collidesWalls = function (...a) { if (bfsIcinde) sogukCagri++; return ilkCarp.apply(this, a); };
    const mr = Math.random, ilkAcik = game.kopruAcik.slice();
    const kos = (yeni) => {
      // freeSpot ve kayarak adım rastgele sayı kullanabilir: her koşu aynı tohumla
      let a0 = 12345; Math.random = () => { a0 = (a0 + 0x6D2B79F5) | 0; let t = Math.imul(a0 ^ (a0 >>> 15), 1 | a0); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
      game.kopruAcik = ilkAcik.slice();
      hayaletIzgaralar.clear(); hayaletAlanlar.length = 0;
      sogukCagri = 0; bfsSay = 0; enCokTek = 0;
      if (yeni) hayaletIzgaraHazirla();
      const P = game.player, bas = { x: P.x, y: P.y };
      const ghosts = [];
      // Hayaletler her 150 karede avcının 450-750 px önüne yeniden konur (yeni doğan hayalet gibi); avcı sağa ilerler
      const diz = () => {
        ghosts.length = 0;
        for (let i = 0; i < 9; i++) ghosts.push({ x: Math.min(game.worldW - 60, P.x + 450 + (i % 3) * 150), y: 120 + Math.floor(i / 3) * 330, r: [14, 22, 44][i % 3], speed: 90 });
        for (const g of ghosts) { const s = freeSpot(g.x, g.y, g.r); g.x = s.x; g.y = s.y; }
      };
      diz();
      const izler = [];
      for (let k = 0; k < 900; k++) {
        const now = 1e6 + k * 1000 / 60;
        const a = Math.floor(k / 90) % 4;
        P.x = Math.max(60, Math.min(game.worldW - 60, P.x + [2.5, 0.5, 2.5, 0.5][a])); P.y = Math.max(80, Math.min(game.worldH - 80, P.y + [0, 1.5, 0, -1.5][a]));
        if (collidesWalls(P.x, P.y, 22)) { const s = freeSpot(P.x, P.y, 22); P.x = s.x; P.y = s.y; }
        if (k > 0 && k % 150 === 0) diz();
        if (k === 450) { game.kopruAcik[0] = true; if (!yeni) hayaletIzgaralar.clear(); } // köprü açılır (eski: baştan kurulum)
        for (const g of ghosts) hayaletHareket(g, P.x, P.y, true, g.speed, 1 / 60, now, false);
        if (k % 30 === 0) izler.push(ghosts.map((g) => `${g.x.toFixed(6)},${g.y.toFixed(6)},${g._suzul ? 1 : 0}`).join(';'));
      }
      P.x = bas.x; P.y = bas.y; Math.random = mr; game.kopruAcik = ilkAcik.slice();
      return { iz: izler.join('|'), soguk: sogukCagri, bfs: bfsSay, enCokTek };
    };
    const A = kos(false), A2 = kos(false), B = kos(true);
    window.hayaletAlan = ilkAlan; window.collidesWalls = ilkCarp;
    hayaletIzgaralar.clear(); hayaletAlanlar.length = 0; hayaletIzgaraHazirla();
    return { ayniA: A.iz === A2.iz, ayniAB: A.iz === B.iz, A: { ...A, iz: undefined }, B: { ...B, iz: undefined } };
  });
  sina('benzetim belirlenimli (eski davranışla iki koşu aynı)', () => assert.ok(k2.ayniA));
  sina('hayalet yolları eski ve yeni ızgarayla birebir aynı (davranış değişmez)', () => assert.ok(k2.ayniAB));
  sina('eski davranışta BFS soğuk hücreye girer (ölçüt duyarlı: tek BFS > 1500 hücre)', () => assert.ok(k2.A.soguk > 3000 && k2.A.enCokTek > 1500 && k2.A.bfs > 20, JSON.stringify(k2.A)));
  sina('yeni ızgarada BFS soğuk hücre çağrısı en az 2,5 kat az, tam soğuk pencere yok (tek BFS en çok 1200 hücre)', () => {
    assert.ok(k2.B.soguk * 2.5 <= k2.A.soguk, JSON.stringify({ A: k2.A, B: k2.B }));
    assert.ok(k2.B.enCokTek <= 1200, JSON.stringify(k2.B));
  });

  // ---- K2: sonraki ülkenin resimleri geçişte yüklenir ----
  await p.evaluate(() => { game.paused = false; game.player.invuln = 1e9; });
  // ES'nin bütün resimleri gelsin ve onların olayı (150 ms sessizlik) geçsin: geçişte yalnız MA olayı kalsın
  await p.waitForFunction(() => typeof _ulkeYuklu !== 'undefined' && _ulkeYuklu.includes('ES') &&
    Object.keys(GORSEL_LISTESI).filter((k) => /^(?:pr-)?ulke-ES-|^yapi-ES-/.test(k)).every((k) => GORSEL[k]), null, { timeout: 15000 });
  await p.waitForTimeout(600);
  const g1 = await p.evaluate(() => {
    window.__gy = []; window.__sil = 0;
    window.addEventListener('gorsel-yuklendi', (e) => __gy.push({ t: performance.now(), lv: game.level, u: e.detail && e.detail.ulkeler }));
    const s = window.engelOnbellegiSil; window.engelOnbellegiSil = (...a) => { __sil++; return s(...a); };
    const onceMA = _ulkeYuklu.includes('MA');
    game.ghosts = []; game.bossDefeated = true;
    turUlkesiBitti();
    return { onceMA, sonraMA: _ulkeYuklu.includes('MA'), lv: game.level };
  });
  sina('geçiş başlarken sonraki ülke (MA) yüklenmeye başlar', () => {
    assert.equal(g1.onceMA, false); assert.equal(g1.sonraMA, true); assert.equal(g1.lv, 8);
  });
  // UCS3: haritalı uçuş inince "Devam" bekler; oyuncu gibi basılır
  await p.waitForFunction(() => { const dv = document.querySelector('#tur-gecis .tur-ucus-devam'); if (dv && !dv.hidden) dv.click(); return game.level === 9 && !game._turGeciste; }, null, { timeout: 20000, polling: 100 });
  const basT = await p.evaluate(() => { window.__basT = performance.now(); window.__silBas = __sil; return __basT; });
  await p.waitForTimeout(2500);
  const g2 = await p.evaluate(() => ({ sonra: __gy.filter((e) => e.t > __basT).length, once: __gy.filter((e) => e.t <= __basT && e.lv === 8).length,
    sil: __sil - __silBas, silGecis: __silBas, olaylar: __gy.map((e) => `${e.lv}:${(e.u || []).join('+')}`).join(' '), maHazir: Object.keys(GORSEL).filter((k) => /^(?:pr-)?ulke-MA-|^yapi-MA-/.test(k)).length }));
  // Olayın ayrıntısı: şimdiki ülke (MA), ülkesiz resim ("") ya da ayrıntısız olay önbelleği eskisi gibi siler; başka ülke silmez
  const g3 = await p.evaluate(() => {
    const say = (detail) => { const s0 = __sil; window.dispatchEvent(detail === undefined ? new Event('gorsel-yuklendi') : new CustomEvent('gorsel-yuklendi', { detail })); return __sil - s0; };
    return { simdiki: say({ ulkeler: ['MA'] }), ulkesiz: say({ ulkeler: [''] }), karisik: say({ ulkeler: ['JP', ''] }), ayrintisiz: say(undefined), baska: say({ ulkeler: ['JP'] }), baskaIki: say({ ulkeler: ['JP', 'ES'] }) };
  });
  sina('MA resimleri geçişte geldi ("gorsel-yuklendi" bölüm 8 sürerken)', () => { assert.ok(g2.once >= 1 && g2.maHazir > 0, JSON.stringify(g2)); });
  sina('yeni bölüm başladıktan sonra önbellek silinmez (gorsel-yuklendi 0, engelOnbellegiSil 0)', () => {
    assert.equal(g2.sonra, 0, JSON.stringify(g2)); assert.equal(g2.sil, 0, JSON.stringify(g2));
  });
  sina('geçişte sonraki ülkenin resimleri şimdiki haritanın önbelleğini silmez (engelOnbellegiSil 0)', () => {
    assert.equal(g2.silGecis, 0, JSON.stringify(g2));
  });
  sina('şimdiki ülke, ülkesiz resim ve ayrıntısız olay önbelleği eskisi gibi siler; yalnız başka ülke silmez', () => {
    assert.deepEqual(g3, { simdiki: 1, ulkesiz: 1, karisik: 1, ayrintisiz: 1, baska: 0, baskaIki: 0 }, JSON.stringify(g3));
  });
  void basT;

  // ---- K2c: menüden başlatılan tur — tur ekranı seçili ülkeyi önceden yükler ----
  const m1 = await p.evaluate(() => {
    if (game.running) endGame(false);
    const k = turKaydi(), kod = ulkeSirada(k.acik).kod;
    if (_ulkeYuklu.includes(kod)) gorselUlkeBirak(kod); // önceki bölümden yüklü kalmasın: ölçüt tur ekranının isteğini görsün
    const once = _ulkeYuklu.includes(kod);
    openDunyaTuru();
    return { kod, once, sonra: _ulkeYuklu.includes(kod) };
  });
  sina('tur ekranı açılınca seçili ülke yüklenmeye başlar', () => { assert.equal(m1.once, false, JSON.stringify(m1)); assert.equal(m1.sonra, true, JSON.stringify(m1)); });
  await p.waitForFunction((kod) => Object.keys(GORSEL_LISTESI).filter((k) => new RegExp(`^(?:pr-)?ulke-${kod}-|^yapi-${kod}-`).test(k)).every((k) => GORSEL[k]), m1.kod, { timeout: 15000 });
  await p.waitForTimeout(600);
  const m2 = await p.evaluate(() => { window.__basM = performance.now(); window.__silM = __sil; dunyaTuruBaslat(); return { lv: game.level }; });
  await p.waitForTimeout(2500);
  const m3 = await p.evaluate(() => { const kod = turUlkesi() && turUlkesi().kod, son = __gy.filter((e) => e.t > __basM);
    return { kod, gyBizim: son.filter((e) => !e.u || e.u.includes(kod) || e.u.includes('')).length, gyBaska: son.length, sil: __sil - __silM }; });
  sina('menüden "Başla" sonrası şimdiki ülkenin resmi gelmez, önbellek silinmez (engelOnbellegiSil 0)', () => {
    assert.equal(m3.kod, m1.kod, JSON.stringify(m3)); assert.equal(m3.gyBizim, 0, JSON.stringify(m3)); assert.equal(m3.sil, 0, JSON.stringify(m3));
  });
  void m2;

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
