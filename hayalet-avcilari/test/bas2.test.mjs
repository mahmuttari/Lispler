// Hayalet Avcıları BAS2: OYNA ve bölüm geçişi ana iş parçacığını uzun tutmaz — çevrimdışı sınama.
// 1) Bölüm düzeni (duvar, su, diken, lav, yuva, köprü, süs, sandık, ev, zemin katmanı...) eskisiyle birebir aynı: klasik temalar
//    bölüm 1-10 ve Dünya Turu TR/KE/JP için özetler test/fixtures/bas2-duzen.json'da (BAS2 öncesi koddan alındı).
// 2) Parçalı yol (startGameParcali / nextLevelParcali) eşzamanlı yolla aynı düzeni verir; startGame dönünce durum hazırdır.
// 3) Parçalı yolda hiçbir adım ve hiçbir görev eşiği aşmaz. EŞİK: bu ortamda yazılım GL (yavaş) olduğundan 80 ms; amaç ~50 ms,
//    bu makinede ölçülen tipik değerler tek adım 12-24 ms, görev 18-26 ms (eskiden tek görev 140-290 ms).
// Çalıştırma: node test/bas2.test.mjs   (özet dosyasını yenilemek için BAS2_YAZ=1)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const WWW = path.join(KOK, 'www');
const FIX = path.join(KOK, 'test', 'fixtures', 'bas2-duzen.json');
const ESIK_MS = 80;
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

// Sayfada çalışan özet işlevi (sayfa betiğine yazılır)
const OZET = `
  window.__ozet = () => {
    const fnv = (str) => { let h = 0x811c9dc5; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16); };
    const goruldu = new WeakSet();
    const rep = function (k, v) {
      if (typeof v === 'function') return undefined;
      // Çalışma anı durumu düzen sayılmaz: önbellekler ve çizim/güncelleme döngüsünün nesneye yazdığı alanlar (sönme _solma*, ses _sesVerildi,
      // animasyon _anim*, kıyı _komsu/_dalgalar, yuva doğuş anı _dogumAn). Bunlar yalnız bir kare çizilmişse vardır: eşzamanlı yolda hiç kare
      // çizilmez, parçalı yolda yükleme bitince ilk kare çizilebilir; düzen (konum, boyut, tohum, _gecit*/_sablon*) iki yolda aynıdır.
      // TAK2: zemin lekesinin hazır tuvali _tv/_tvIm (zemin-katmani.js) yüklemedeki ısınma çiziminde yazılır; balık sıçrama
      // durumu _balikSon/_balikN (yolculuk.js) kamera yüklemede bölüm başına oturunca güncellemede yazılabilir. Nehir geçidinin
      // çizim önbellekleri (_gecitYol, kıyı yolları, süs, şerit, desen; yolculukGecitOnHazirla) de yükleme karelerinde
      // kurulabilir; düzen alanları _gecitEgri/_gecitDilimler/_gecitDusmeler sınanmaya devam eder.
      // Canlı animasyon ayar önbelleği _caCfg (canli-anim.js) ve donatı sallanma evresi _faz/_hz (yolculuk.js, konumdan türer) da ilk çizimde yazılır.
      // MRK1: 3 bölümde bir ev markettir (market.js evi yerleştirdikten sonra işaretler); yerleşim aynı kalır, işaretler düzen değildir.
      if (typeof k === 'string' && (/^_(resim|olcek|isinma|onbellek|tuval|cizim|solma|sesVerildi|anim|komsu|dalgalar|dogumAn|caCfg|balik|market)/.test(k) || k === 'market' || k === '_faz' || k === '_hz' || k === '_tv' || k === '_tvIm' || /^_gecit(Yol|SolBank|SagBank|Orta|Sus|On|OnBitti|Serit|Grad|GradAnahtar|NehirDesen)$/.test(k))) return undefined;
      if (v && typeof v === 'object') {
        if (typeof HTMLElement !== 'undefined' && (v instanceof HTMLElement || v instanceof Node)) return undefined;
        if (v instanceof Map) return [...v];
        if (v instanceof Set) return [...v];
        if (goruldu.has(v)) return '[ref]';
        goruldu.add(v);
      }
      return v;
    };
    const o = { w: game.walls, wa: game.waters, sp: game.spikes, la: game.lavas, yu: game.yuvalar, kp: game.kopruler, du: game._yolculukDuzen, don: game._yolculukDonatilar, sa: game.sandiklar, ev: game.ev, zk: game._zeminKatmani, p: game.player && [game.player.x, game.player.y], W: [game.worldW, game.worldH], bk: game.bolgeKota };
    const parcalar = {};
    for (const k in o) { let str; try { str = JSON.stringify(o[k], rep); } catch (e) { str = 'HATA ' + e.message; } parcalar[k] = fnv(String(str)) + ':' + String(str).length; }
    return parcalar;
  };
`;

async function sayfaAc(b) {
  const p = await b.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 1 });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(() => {
    localStorage.setItem('hayaletAvcilariDil', 'tr');
    localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof startGameParcali === 'function' && typeof yolculukHaritaKur === 'function');
  await p.waitForTimeout(2500);
  await p.evaluate(OZET);
  return p;
}

const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
const hatalar = [];
try {
  // ---- (3) soğuk başlangıç: sayfa yeni açıldı, ilk OYNA ----
  const p0 = await sayfaAc(b);
  const soguk = await p0.evaluate(async () => {
    // BAS3: gerçek oyunda OYNA bir dokunuştur; belgenin yakalama dinleyicisi (game.js "ilk etkileşimde audio başlat") ses
    // bağlamını tıklama görevinde açar, bölüm kurulumu başlamadan. Sınama da önce o tıklamayı yapar; yoksa AudioContext
    // kurulumu (~100 ms) müzik adımına düşüyor, cihazda hiç olmayan bir gecikme ölçülüyordu.
    document.body.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 300));
    startGameParcali();
    while (game._yukle) await new Promise((r) => setTimeout(r, 5));
    const o = game._yukleOlcum;
    return { adim: o.enUzunAdim, gorev: o.enUzunGorev, n: o.adim, walls: game.walls.length, running: game.running };
  });
  sina(`soğuk OYNA: bölüm kuruldu (${soguk.walls} duvar, ${soguk.n} adım)`, () => { assert.ok(soguk.running && soguk.walls > 10 && soguk.n >= 15, JSON.stringify(soguk)); });
  sina(`soğuk OYNA: en uzun adım ${Math.round(soguk.adim)} ms, en uzun görev ${Math.round(soguk.gorev)} ms (eşik ${ESIK_MS})`, () => {
    assert.ok(soguk.adim < ESIK_MS && soguk.gorev < ESIK_MS, JSON.stringify(soguk));
  });
  await p0.close();

  // ---- (1)(2)(3) düzen özeti ve parçalı yol ----
  const p = await sayfaAc(b);
  const sonuc = await p.evaluate(async () => {
    const out = { esz: {}, par: {}, olc: {}, anlik: null };
    const dene = (ad, secenek, n) => {
      if (game.running) endGame(false);
      save.sandikSayac = 7;
      startGame(secenek); game.paused = true;
      if (ad === 'klasik') out.anlik = { walls: game.walls.length, player: !!game.player, zemin: !!game._zeminKatmani, running: game.running };
      out.esz[ad + ' L' + game.level] = window.__ozet();
      for (let i = 1; i < n; i++) { nextLevel(); game.paused = true; out.esz[ad + ' L' + game.level] = window.__ozet(); }
    };
    // GZD3: Dünya Turu haritalarının yaması (HDZ1) ağdan gelir; eşzamanlı yol beklemez. Karşılaştırma yarışa bağlı kalmasın diye
    // üç ülkenin yaması önce parçalı yolla ısıtılır (yama önbelleğe girer), sonra iki yol aynı veriden kurulur.
    for (const kod of ['TR', 'KE', 'JP']) { if (game.running) endGame(false); startGameParcali({ tur: true, ulke: ulkeKodla(kod).sira }); while (game._yukle) await new Promise((r) => setTimeout(r, 4)); await new Promise((r) => setTimeout(r, 300)); }
    dene('klasik', undefined, 10);
    for (const kod of ['TR', 'KE', 'JP']) { const u = ulkeKodla(kod); dene('tur-' + kod, { tur: true, ulke: u.sira }, 2); }
    // parçalı: klasik L1-L3 (başlat + iki geçiş) ve TR turu
    const bekle = async () => { while (game._yukle) await new Promise((r) => setTimeout(r, 4)); };
    let enAdim = 0, enGorev = 0;
    const olc = () => { const o = game._yukleOlcum; if (o) { enAdim = Math.max(enAdim, o.enUzunAdim); enGorev = Math.max(enGorev, o.enUzunGorev); } };
    if (game.running) endGame(false);
    save.sandikSayac = 7;
    startGameParcali(); await bekle(); olc(); game.paused = true;
    out.par['klasik L' + game.level] = window.__ozet();
    for (let i = 1; i < 3; i++) { nextLevelParcali(); await bekle(); olc(); game.paused = true; out.par['klasik L' + game.level] = window.__ozet(); }
    if (game.running) endGame(false);
    save.sandikSayac = 7;
    startGameParcali({ tur: true, ulke: ulkeKodla('TR').sira }); await bekle(); olc(); game.paused = true;
    out.par['tur-TR L' + game.level] = window.__ozet();
    out.olc = { enAdim, enGorev };
    return out;
  });
  if (process.env.BAS2_YAZ) fs.writeFileSync(FIX, JSON.stringify(sonuc.esz, null, 1));
  const beklenen = JSON.parse(fs.readFileSync(FIX, 'utf8'));
  sina(`düzen özeti eskisiyle aynı (${Object.keys(beklenen).length} senaryo: klasik L1-10, TR/KE/JP turu)`, () => {
    assert.deepEqual(Object.keys(sonuc.esz), Object.keys(beklenen));
    for (const k of Object.keys(beklenen)) assert.deepEqual(sonuc.esz[k], beklenen[k], k);
  });
  sina('startGame dönünce durum hazır (duvar, oyuncu, zemin katmanı)', () => { const a = sonuc.anlik; assert.ok(a.running && a.walls > 10 && a.player && a.zemin, JSON.stringify(a)); });
  sina('parçalı yol eşzamanlı yolla aynı düzeni verir (başlat, 2 geçiş, tur)', () => {
    for (const k of Object.keys(sonuc.par)) assert.deepEqual(sonuc.par[k], beklenen[k], k);
    assert.equal(Object.keys(sonuc.par).length, 4);
  });
  sina(`ılık: en uzun adım ${Math.round(sonuc.olc.enAdim)} ms, en uzun görev ${Math.round(sonuc.olc.enGorev)} ms (eşik ${ESIK_MS})`, () => {
    assert.ok(sonuc.olc.enAdim < ESIK_MS && sonuc.olc.enGorev < ESIK_MS, JSON.stringify(sonuc.olc));
  });

  // ---- yükleme sürerken kare ilerlemez, ikinci OYNA yok sayılır ----
  const kontrol = await p.evaluate(async () => {
    if (game.running) endGame(false);
    startGameParcali(); startGameParcali();
    const yuk = game._yukle;
    while (game._yukle) await new Promise((r) => setTimeout(r, 4));
    return { yuk, sonra: game._yukle, running: game.running };
  });
  sina('yükleme sürerken bayrak açık, bitince kapanır; ikinci dokunuş sorun çıkarmaz', () => { assert.ok(kontrol.yuk === true && kontrol.sonra === false && kontrol.running, JSON.stringify(kontrol)); });
  sina('sayfa hatası yok', () => assert.deepEqual(hatalar, []));
} finally {
  await b.close(); sunucu.close();
}
console.log(sonuclar.join('\n'));
const kalan = sonuclar.filter((s) => s.startsWith('✗')).length;
console.log(kalan ? `${kalan} sınama başarısız` : `TAMAM: ${sonuclar.length} sınama`);
process.exitCode = kalan ? 1 : 0;
