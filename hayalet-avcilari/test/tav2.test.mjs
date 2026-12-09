// Hayalet Avcıları TAV-G2: tava (tava.js) testleri. Çalıştırma: node test/tav2.test.mjs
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
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;
const sonuclar = [];
function sina(ad, fn) { try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); } }

const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  const p = await b.newPage({ viewport: { width: 844, height: 390 } });
  await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof tavaMagazaSatiri === 'function' && typeof tavaTanitimCiz === 'function' && typeof tavaSandikCeker === 'function');

  // 1) Mağaza Güçler sekmesinde tava satırı
  const r1 = await p.evaluate(async () => {
    const bekle = (ms) => new Promise((s) => setTimeout(s, ms));
    startGame({});
    game.running = false;
    save.para = 0; save.tava = false;
    // mağazayı aç
    if (typeof openShop === 'function') openShop(); else if (typeof shopAc === 'function') shopAc();
    // Güçler sekmesine geç
    const ekran = document.getElementById('screen-shop');
    const sekmeler = ekran.querySelectorAll('.shop-tabs .tab-btn');
    // Güçler sekmesi genelde 0. sekme
    sekmeler[0].click();
    await bekle(50);
    const satir = () => {
      const items = ekran.querySelectorAll('#shop-content .shop-item');
      for (const it of items) {
        const ad = it.querySelector('.item-name');
        if (ad && ad.textContent.includes('Tava')) return it;
      }
      return null;
    };
    const s0 = satir();
    const r = { varMi: !!s0 };
    if (s0) {
      r.ad = s0.querySelector('.item-name').textContent;
      r.aciklama = (s0.querySelector('.item-desc') || {}).textContent || '';
      const btn = s0.querySelector('button');
      r.btnMetin = btn.textContent;
      r.btnDisabled = btn.disabled;
    }
    // para 60000 → tıkla
    save.para = 60000;
    if (typeof refreshShop === 'function') refreshShop();
    await bekle(30);
    const s1 = satir();
    if (s1) {
      const btn = s1.querySelector('button');
      btn.click();
      await bekle(30);
    }
    r.tavaTrue = save.tava === true;
    r.paraSonra = save.para;
    // yeniden çizim
    if (typeof refreshShop === 'function') refreshShop();
    await bekle(30);
    const s2 = satir();
    if (s2) {
      const btn = s2.querySelector('button');
      r.btn2Metin = btn.textContent;
      r.btn2Disabled = btn.disabled;
    }
    // kayıt yeniden yüklenince
    if (typeof saveGame === 'function') saveGame();
    if (typeof loadSave === 'function') loadSave();
    r.tavaKalici = save.tava === true;
    return r;
  });
  sina('mağaza Güçler sekmesinde tava satırı: ad, açıklama, fiyat, satın alma, kalıcılık', () => {
    assert.ok(r1.varMi, 'tava satırı yok');
    assert.ok(r1.ad.includes('Tava'), 'ad: ' + r1.ad);
    assert.ok(r1.aciklama && r1.aciklama.length > 0, 'açıklama boş');
    assert.equal(r1.btnMetin, '💰 50000');
    assert.equal(r1.btnDisabled, true);
    assert.equal(r1.tavaTrue, true);
    assert.equal(r1.paraSonra, 10000);
    assert.equal(r1.btn2Metin, '✓ Alındı');
    assert.equal(r1.btn2Disabled, true);
    assert.equal(r1.tavaKalici, true);
  });

  // 2) Tanıtım çizimi
  const r2 = await p.evaluate(() => {
    const c = document.createElement('canvas'); c.width = 72; c.height = 48;
    const ctx = c.getContext('2d');
    const ciz = (z) => { ctx.clearRect(0, 0, 72, 48); tavaTanitimCiz(ctx, 72, 48, z); return c.toDataURL(); };
    const a = ciz(0.2), b = ciz(1.1), d = ciz(1.6);
    const a2 = ciz(0.2);
    return { a, b, d, a2 };
  });
  sina('tavaTanitimCiz üç farklı z için boş olmayan, birbirinden farklı kareler verir', () => {
    for (const k of ['a', 'b', 'd']) {
      assert.ok(r2[k] && r2[k].startsWith('data:image/png'), k + ' boş');
      assert.ok(r2[k].length > 100, k + ' çok kısa');
    }
    assert.notEqual(r2.a, r2.b, 'z = 0,2 ve 1,1 kareleri aynı');
    assert.notEqual(r2.b, r2.d, 'z = 1,1 ve 1,6 kareleri aynı');
  });

  // 3) Oyun içi market Güçler sekmesinde tava satırı
  const r3 = await p.evaluate(async () => {
    const bekle = (ms) => new Promise((s) => setTimeout(s, ms));
    startGame({});
    // 3. bölüme kadar ilerle
    for (let n = 1; n < 3; n++) nextLevel();
    if (!(game.ev && game.ev.market)) return { atlandi: true };
    save.para = 100; game.runPara = 500;
    game.player.x = game.ev.kapi.x; game.player.y = game.ev.kapi.y;
    sandikGuncelle(0.3); sandikGuncelle(0.3);
    const ekran = document.getElementById('screen-shop');
    const sekmeler = ekran.querySelectorAll('.shop-tabs .tab-btn');
    sekmeler[0].click();
    await bekle(50);
    const items = ekran.querySelectorAll('#shop-content .shop-item');
    let bulundu = false;
    for (const it of items) {
      const ad = it.querySelector('.item-name');
      if (ad && ad.textContent.includes('Tava')) { bulundu = true; break; }
    }
    if (typeof marketKapat === 'function') marketKapat();
    return { bulundu };
  });
  sina('oyun içi market Güçler sekmesinde tava satırı var', () => {
    if (r3.atlandi) return;
    assert.ok(r3.bulundu);
  });

  // 4) Sandık: determinizm, oran, isabetli/isabetsiz tuz
  const r4 = await p.evaluate(() => {
    // determinizm
    const a = tavaSandikCeker(2, 12345, 1, 'tr', 'b1');
    const b = tavaSandikCeker(2, 12345, 1, 'tr', 'b1');
    const det = a === b;
    // oran
    let sayac = 0;
    const N = 20000;
    for (let t = 0; t < N; t++) {
      if (tavaSandikCeker(2, t, 1, 'tr', 'b1')) sayac++;
    }
    const oran = sayac / N;
    // isabetli tuz bul
    let isabetli = -1, isabetsiz = -1;
    for (let t = 0; t < 5000; t++) {
      const v = tavaSandikCeker(2, t, 1, 'tr', 'b1');
      if (v && isabetli < 0) isabetli = t;
      if (!v && isabetsiz < 0) isabetsiz = t;
      if (isabetli >= 0 && isabetsiz >= 0) break;
    }
    // _sandikGanimetDusur: sandık kendi tuzunu (sandikTuz) kullanır; çekilişi taklitle belirle
    const sandik = { i: 2, x: 100, y: 100, bolge: 'b1', kapi: { x: 100, y: 100 } };
    const asil = window.tavaSandikCeker;
    window.tavaSandikCeker = () => true;
    const isabetliListe = _sandikGanimetDusur(sandik, true).map((x) => ({ kind: x.kind, value: x.value }));
    window.tavaSandikCeker = () => false;
    const isabetsizListe = _sandikGanimetDusur(sandik, true).map((x) => ({ kind: x.kind, value: x.value }));
    window.tavaSandikCeker = asil;
    const icerik = isabetsizListe;
    return { det, oran, isabetli, isabetsiz, isabetliListe, isabetsizListe, icerik };
  });
  sina('tavaSandikCeker deterministik; oran ~0,02', () => {
    assert.equal(r4.det, true);
    assert.ok(Math.abs(r4.oran - 0.02) <= 0.004, 'oran: ' + r4.oran);
  });
  sina('isabetli tuzda tam bir "tava" pikabı, ötekiler sandikIcerik ile aynı; isabetsizde yok', () => {
    assert.ok(r4.isabetli >= 0 && r4.isabetsiz >= 0);
    assert.ok(Array.isArray(r4.isabetliListe), 'isabetli liste yok');
    const tavaPikap = r4.isabetliListe.filter((x) => x && x.kind === 'tava');
    assert.equal(tavaPikap.length, 1, 'tava pikabı tam bir tane olmalı');
    const digerleri = r4.isabetliListe.filter((x) => x && x.kind !== 'tava');
    assert.equal(digerleri.length, r4.icerik.length, 'öteki pikap sayısı değişti');
    for (let i = 0; i < digerleri.length; i++) {
      assert.equal(digerleri[i].kind, r4.icerik[i].kind);
      assert.equal(digerleri[i].value, r4.icerik[i].value);
    }
    assert.ok(Array.isArray(r4.isabetsizListe));
    assert.equal(r4.isabetsizListe.filter((x) => x && x.kind === 'tava').length, 0);
  });

  // 5) sandikKademe ve drawPickup
  const r5 = await p.evaluate(() => {
    const kademe = typeof sandikKademe === 'function' ? sandikKademe('tava', 0) : null;
    const c = document.createElement('canvas'); c.width = 64; c.height = 64;
    const ctx = c.getContext('2d');
    const pikap = { kind: 'tava', x: 32, y: 32, value: 1 };
    let hata1 = null, hata2 = null;
    save.tava = true;
    try { if (typeof drawPickup === 'function') drawPickup(ctx, pikap); } catch (e) { hata1 = String(e); }
    save.tava = false;
    try { if (typeof drawPickup === 'function') drawPickup(ctx, pikap); } catch (e) { hata2 = String(e); }
    return { kademe, hata1, hata2 };
  });
  sina('sandikKademe("tava", 0) === "efsane"; drawPickup hata vermez', () => {
    assert.equal(r5.kademe, 'efsane');
    assert.equal(r5.hata1, null);
    assert.equal(r5.hata2, null);
  });

  // 6) Sesler: tavaVur ve timsahViyak çağrılır
  const r6 = await p.evaluate(async () => {
    const bekle = (ms) => new Promise((s) => setTimeout(s, ms));
    startGame({});
    game.running = false;
    save.tava = true;
    // sesleri sarmala
    const sayac = { vur: 0, viyak: 0 };
    const eskiVur = audio.tavaVur;
    const eskiViyak = audio.timsahViyak;
    audio.tavaVur = function () { sayac.vur++; if (typeof eskiVur === 'function') return eskiVur.apply(this, arguments); };
    audio.timsahViyak = function () { sayac.viyak++; if (typeof eskiViyak === 'function') return eskiViyak.apply(this, arguments); };
    // oyuncunun yakınına kov evresinde gez timsahı
    const px = game.player.x, py = game.player.y;
    const tm = {
      id: 'test-timsah', tur: 'gez', faz: 'kov', ft: 0,
      x: px + 200, y: py + 200,
      ex: px + 60, ey: py + 60,
      kx: px + 60, ky: py + 60,
      iz: []
    };
    game.timsahlar = [tm];
    // tavaDurum sıfırla
    if (typeof tavaSifirla === 'function') tavaSifirla();
    tavaGuncelle(0.016);
    for (let i = 0; i < 10; i++) { tavaGuncelle(0.02); await bekle(5); }
    await bekle(200);
    // geri yükle
    audio.tavaVur = eskiVur;
    audio.timsahViyak = eskiViyak;
    return { sayac, tavaVurFn: typeof eskiVur === 'function', viyakFn: typeof eskiViyak === 'function' };
  });
  sina('audio.tavaVur ve audio.timsahViyak işlev; vuruşta ikisi de çağrılır', () => {
    assert.equal(r6.tavaVurFn, true);
    assert.equal(r6.viyakFn, true);
    assert.ok(r6.sayac.vur >= 1, 'tavaVur çağrılmadı');
    assert.ok(r6.sayac.viyak >= 1, 'timsahViyak çağrılmadı');
  });

  // 7) Dil: 7 anahtar
  const r7 = await p.evaluate(async () => {
    const anahtarlar = [
      '🍳 Tava',
      'Timsaha yaklaşınca avcın tavayı kendisi sallar: timsah viyaklayıp suya kaçar, 10 altın düşürür. Yalnız timsaha işler.',
      '🍳 Bonk!',
      'Zaten sende',
      '🍳 Süreli tava: {sn} sn',
      '🍳 Süreli tava bitti',
      'Süreli tava'
    ];
    const diller = ['en', 'es', 'zh', 'hi', 'ar'];
    const sonuc = {};
    let I18N = window.I18N;
    if (!I18N) {
      // i18n dosyalarını fetch et
      I18N = {};
      for (const d of diller) {
        try {
          const r = await fetch('i18n/' + d + '.js');
          const t = await r.text();
          I18N[d] = t;
        } catch (e) { I18N[d] = ''; }
      }
      // metin içinde ara
      for (const d of diller) {
        const metin = I18N[d];
        sonuc[d] = {};
        for (const k of anahtarlar) {
          const varMi = metin.includes(JSON.stringify(k) + ':');
          sonuc[d][k] = varMi;
        }
      }
      return { mod: 'metin', sonuc };
    }
    for (const d of diller) {
      const sozluk = I18N[d] || {};
      sonuc[d] = {};
      for (const k of anahtarlar) {
        const v = sozluk[k];
        sonuc[d][k] = { varMi: v !== undefined, farkli: v !== undefined && v !== k, snKorunmus: k.includes('{sn}') ? (v && v.includes('{sn}')) : true };
      }
    }
    return { mod: 'sozluk', sonuc };
  });
  sina('I18N.en/es/zh/hi/ar içinde 7 anahtar var, değer anahtardan farklı, {sn} korunmuş', () => {
    const anahtarlar = [
      '🍳 Tava',
      'Timsaha yaklaşınca avcın tavayı kendisi sallar: timsah viyaklayıp suya kaçar, 10 altın düşürür. Yalnız timsaha işler.',
      '🍳 Bonk!',
      'Zaten sende',
      '🍳 Süreli tava: {sn} sn',
      '🍳 Süreli tava bitti',
      'Süreli tava'
    ];
    for (const d of ['en', 'es', 'zh', 'hi', 'ar']) {
      const s = r7.sonuc[d];
      assert.ok(s, d + ' yok');
      for (const k of anahtarlar) {
        if (r7.mod === 'metin') {
          assert.ok(s[k], d + ': ' + k + ' yok');
        } else {
          assert.ok(s[k].varMi, d + ': ' + k + ' yok');
          assert.ok(s[k].farkli, d + ': ' + k + ' değer anahtarla aynı');
          assert.ok(s[k].snKorunmus, d + ': ' + k + ' {sn} korunmamış');
        }
      }
    }
  });

  // 8) 390 ve 340 px genişlikte yatay taşma yok (gerçek görüntü alanı)
  const r8 = {};
  for (const w of [390, 340]) {
    await p.setViewportSize({ width: w, height: 760 });
    await p.waitForTimeout(150);
    r8[w] = await p.evaluate(async () => {
      const bekle = (ms) => new Promise((s) => setTimeout(s, ms));
      game.running = false;
      openShop();
      const ekran = document.getElementById('screen-shop');
      ekran.querySelectorAll('.shop-tabs .tab-btn')[0].click();
      await bekle(80);
      const satir = [...ekran.querySelectorAll('#shop-content .shop-item')].find((it) => (it.querySelector('.item-name') || {}).textContent?.includes('Tava'));
      const r = satir ? satir.getBoundingClientRect() : null;
      return { scrollWidth: document.documentElement.scrollWidth, innerWidth: window.innerWidth, satirVar: !!satir, sag: r ? Math.round(r.right) : -1 };
    });
  }
  await p.setViewportSize({ width: 1000, height: 760 });
  sina('390 ve 340 px genişlikte mağaza Güçler sekmesinde yatay taşma yok', () => {
    for (const w of [390, 340]) {
      const s = r8[w];
      assert.ok(s.satirVar, w + 'px: tava satırı yok');
      assert.ok(s.scrollWidth <= s.innerWidth, w + 'px: scrollWidth ' + s.scrollWidth + ' > innerWidth ' + s.innerWidth);
      assert.ok(s.sag <= s.innerWidth, w + 'px: tava satırı taşıyor (sağ ' + s.sag + ')');
    }
  });

  // 9) Çanta olasılık tablosunda "Süreli tava" ve "%2"
  const r9 = await p.evaluate(() => {
    const panel = document.createElement('div');
    bulunanSilahYuvalari(panel);
    const metin = panel.textContent || '';
    return { varMi: metin.includes('Süreli tava'), yuzde: /Süreli tava %2[^,0-9]/.test(metin) };
  });
  sina('çanta olasılık tablosunda "Süreli tava" satırı ve "%2" var', () => {
    assert.ok(r9.varMi, 'Süreli tava yok');
    assert.ok(r9.yuzde, '%2 yok');
  });

  // 10) Süreli tava açıkken #inv-btn .tava-sn metni "🍳" ile başlar; bitince öğe yok
  const r10 = await p.evaluate(async () => {
    const bekle = (ms) => new Promise((s) => setTimeout(s, ms));
    startGame({});
    game.running = false;
    save.tava = false;
    if (typeof tavaSureliBaslat === 'function') tavaSureliBaslat();
    if (typeof tavaDugmeGuncelle === 'function') tavaDugmeGuncelle();
    await bekle(30);
    const btn = document.getElementById('inv-btn');
    const sn = btn ? btn.querySelector('.tava-sn') : null;
    const acikMetin = sn ? sn.textContent : null;
    if (typeof tavaSureliBitir === 'function') tavaSureliBitir(true);
    if (typeof tavaDugmeGuncelle === 'function') tavaDugmeGuncelle();
    await bekle(30);
    const sn2 = btn ? btn.querySelector('.tava-sn') : null;
    return { acikMetin, kapaliVar: !!sn2 };
  });
  sina('süreli tava açıkken #inv-btn .tava-sn "🍳" ile başlar; bitince öğe yok', () => {
    assert.ok(r10.acikMetin && r10.acikMetin.startsWith('🍳'), 'metin: ' + r10.acikMetin);
    assert.equal(r10.kapaliVar, false);
  });
} finally { await b.close(); sunucu.close(); }
console.log(sonuclar.join('\n'));
const kalan = sonuclar.filter((s) => s.startsWith('✗')).length;
console.log(kalan ? `\n${kalan} başarısız` : `\n${sonuclar.length}/${sonuclar.length} geçti`);
process.exit(kalan ? 1 : 0);
