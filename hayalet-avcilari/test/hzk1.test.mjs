// HZK1: sunucu kipinin çarpışma ızgarası hızlı kurucuyla da bayt bayt aynı çıkar, aynı bölümde yeniden kurulurken (köprü açıldı)
// eski ızgara yerinde kalır (hareket sunucuda sürer), bölüm değişince bırakılır.
// Şikâyet (20 Ara 2026): "Online oyunda ışınlanma var", "donma", "sayfa yenilenmezse hayaletler çıkmıyor". Canlı ölçüm: harita
// kurulumu 780-960 ms (4 kat yavaş işlemcide 4 sn, kare dilimleriyle 16-20 sn); o sürede hareket sunucuya gitmiyor, hayalet doğmuyordu.
// Emülatör ve sunucu gerekmez. Çalıştırma: node test/hzk1.test.mjs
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
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html?sunucu=yerel`;
const sonuclar = [];
function sina(ad, fn) { try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); } }
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--disable-renderer-backgrounding', '--disable-background-timer-throttling', '--disable-backgrounding-occluded-windows'] });
const hatalar = [];
try {
  const p = await b.newPage({ viewport: { width: 844, height: 390 } });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && window.AgSunucu && AgSunucu.haritaDenetle);
  await p.evaluate(() => {
    window.submitOnlineScore = () => {};
    // Haritayı baştan sona kurar; hizli=false eski kurucuyu zorlar. Dönüş: ızgara, kimlik, süre, güvence sayısı
    window.__kur = (hizli) => {
      const K = AgSunucu._k;
      AgSunucu.durumSifirla();
      K.haritaHizliYok = !hizli; K.haritaHizliHata = '';
      let t = 1e6, tur = 0;
      AgSunucu.haritaDenetle(t);
      while (K.haritaIs && tur < 200000) { t += 16; tur++; AgSunucu.haritaDenetle(t); }
      return { veri: K.izgara ? K.izgara.veri : null, kimlik: K.haritaKimlik, ms: K.haritaMs, blok: K.haritaBlok, tur, hizliYok: !!K.haritaHizliYok, hata: K.haritaHizliHata || '' };
    };
    window.__karsilastir = (ad) => {
      const y = __kur(false), yv = y.veri.slice(), h = __kur(true);
      let fark = 0, ilk = -1; const say = [0, 0, 0, 0, 0];
      for (let i = 0; i < yv.length; i++) { if (yv[i] !== h.veri[i]) { fark++; if (ilk < 0) ilk = i; } for (let k = 0; k < 5; k++) if (yv[i] & (1 << k)) say[k]++; }
      return { ad, W: game.worldW, H: game.worldH, hucre: yv.length, fark, ilk, ayniKimlik: y.kimlik === h.kimlik && y.kimlik !== 0, yavasMs: Math.round(y.ms), hizliMs: Math.round(h.ms), hizliKullanildi: !!(h.blok && h.blok.hizli) && !h.hizliYok, denetim: h.blok ? h.blok.denetim : 0, hata: h.hata, ince: h.blok && h.blok.ince, yavasInce: y.blok && y.blok.ince, bit: say };
    };
    window.__bolum = (sec) => { if (game.running) endGame(false); online.mode = null; startGame(sec); game.paused = true; game.spawnTimer = 1e9; };
  });

  // 1) Hızlı kurucu, eski kurucuyla bayt bayt aynı ızgarayı verir: yolculuk bölümleri, köprü açıkken, Dünya Turu ülkeleri
  const durumlar = [];
  for (const lvl of [1, 2, 3, 5, 8]) {
    durumlar.push(await p.evaluate((lvl) => { __bolum(); if (lvl > 1) { game.level = lvl; if (typeof buildWalls === 'function') { /* bölüm kurulumu startGame içinde */ } } return __karsilastir('bölüm ' + game.level); }, lvl));
  }
  durumlar.push(await p.evaluate(() => { __bolum(); for (let i = 0; i < 3; i++) yolculukKopruAc(i); return __karsilastir('bölüm 1, üç köprü açık'); }));
  for (const ulke of [1, 7, 23]) durumlar.push(await p.evaluate((ulke) => { __bolum({ tur: true, ulke }); return __karsilastir('tur ülke ' + ulke); }, ulke));
  for (const d of durumlar) {
    console.log(JSON.stringify(d));
    sina(`${d.ad}: hızlı kurucu eski kurucuyla aynı ızgara (${d.hucre} hücre, fark ${d.fark}), güvence ${d.denetim} örnek, ${d.yavasMs} ms → ${d.hizliMs} ms`, () => {
      assert.equal(d.fark, 0, `ilk fark ${d.ilk}`);
      assert.ok(d.ayniKimlik, 'kimlik farklı');
      assert.ok(d.hizliKullanildi, `hızlı yol kullanılmadı: ${d.hata}`);
      assert.ok(d.denetim >= 50, `güvence örneği az: ${d.denetim}`);
      assert.equal(d.ince, d.yavasInce);
      assert.ok(d.bit[0] > 100, 'ızgarada duvar yok');
    });
  }
  const y1 = durumlar[0];
  sina(`bölüm 1'de hızlı kurucu en az 3 kat hızlı (${y1.yavasMs} ms → ${y1.hizliMs} ms)`, () => { assert.ok(y1.hizliMs * 3 <= y1.yavasMs, `${y1.yavasMs} → ${y1.hizliMs}`); });
  sina('bölüm 1 yolculuk haritasında su (dere) ızgarada var', () => { assert.ok(y1.bit[1] > 1000, `su hücresi ${y1.bit[1]}`); });

  // 2) Aynı bölümde yeniden kurulum (köprü açıldı): eski ızgara kurulum boyunca yerinde, bitince yenisi; köprü şeridi açılır
  const kopru = await p.evaluate(() => {
    __bolum(); __kur(true);
    const K = AgSunucu._k, eski = K.izgara, eskiKimlik = K.haritaKimlik;
    const g = game._yolculukDuzen.zones[0].gate, kx = (g.x0 + g.x1) / 2, ky = (g.bridgeY0 + g.bridgeY1) / 2;
    const dolu = (iz) => (iz.veri[Math.floor(ky / iz.hucre) * iz.sutun + Math.floor(kx / iz.hucre)] & 3) !== 0;
    const once = dolu(eski);
    yolculukKopruAc(0);
    // KPF1: köprü açılışı artık yamadır (kpf1.test.mjs); burada tam yeniden kurulum sınanır
    K.haritaTemel = '';
    let t = 2e6, bosKare = 0, kare = 0, kimlikSifir = 0;
    AgSunucu.haritaDenetle(t);
    const basladi = !!K.haritaIs;
    while (K.haritaIs && kare < 100000) { if (!K.izgara) bosKare++; if (!K.haritaKimlik) kimlikSifir++; t += 16; kare++; AgSunucu.haritaDenetle(t); }
    return { once, sonra: dolu(K.izgara), basladi, bosKare, kimlikSifir, kare, degisti: K.izgara !== eski && K.haritaKimlik !== eskiKimlik, seviye: K.haritaSeviye };
  });
  console.log('köprü', JSON.stringify(kopru));
  sina(`köprü açılınca harita yeniden kurulur, eski ızgara kurulum boyunca yerinde (${kopru.kare} karede ızgarasız kare ${kopru.bosKare})`, () => {
    assert.ok(kopru.basladi, 'yeniden kurulum başlamadı');
    assert.equal(kopru.bosKare, 0); assert.equal(kopru.kimlikSifir, 0);
    assert.ok(kopru.degisti, 'yeni ızgara gelmedi');
    assert.ok(kopru.once && !kopru.sonra, `köprü şeridi: önce ${kopru.once}, sonra ${kopru.sonra}`);
  });

  // 3) Bölüm değişince eski ızgara bırakılır (yanlış haritada yürünmez)
  const bolum = await p.evaluate(() => {
    __bolum(); __kur(true);
    const K = AgSunucu._k;
    game.level = 2; // imza değişir; seviye farklı
    let t = 3e6; AgSunucu.haritaDenetle(t);
    const ilk = { is: !!K.haritaIs, izgara: !!K.izgara, kimlik: K.haritaKimlik };
    while (K.haritaIs) { t += 16; AgSunucu.haritaDenetle(t); }
    return { ilk, son: !!K.izgara, seviye: K.haritaSeviye };
  });
  sina('bölüm değişince eski ızgara hemen bırakılır, yenisi kurulur', () => {
    assert.ok(bolum.ilk.is); assert.equal(bolum.ilk.izgara, false); assert.equal(bolum.ilk.kimlik, 0); assert.ok(bolum.son); assert.equal(bolum.seviye, 2);
  });

  // 4) Güvence: hızlı yol oyunun çarpışmasından saparsa kapanır, harita eski kurucuyla (doğru) kurulur
  const guvence = await p.evaluate(() => {
    __bolum();
    const dogru = __kur(false), dv = dogru.veri.slice();
    const asil = window.engelUzaklik;
    window.engelUzaklik = function (P, x, y) { return asil(P, x, y) + 9; }; // hızlı yolun gördüğü uzaklık bozuk (oyunun çarpışması kendi iç işlevini kullanır)
    let h;
    try { h = __kur(true); } finally { window.engelUzaklik = asil; }
    let fark = 0; for (let i = 0; i < dv.length; i++) if (dv[i] !== h.veri[i]) fark++;
    const r = { fark, hizliYok: h.hizliYok, hata: h.hata, hizli: h.blok && h.blok.hizli };
    AgSunucu._k.haritaHizliYok = false;
    return r;
  });
  console.log('güvence', JSON.stringify(guvence));
  sina(`hızlı yol saparsa kapanır ve eski kurucu doğru ızgarayı verir (${guvence.hata})`, () => {
    assert.ok(guvence.hizliYok, 'hızlı yol kapanmadı'); assert.equal(guvence.fark, 0); assert.equal(guvence.hizli, false);
  });
  sina('sayfa hatası yok', () => { assert.deepEqual(hatalar, []); });
} finally { await b.close(); sunucu.close(); }
console.log(sonuclar.join('\n'));
if (sonuclar.some((s) => s.startsWith('✗'))) process.exit(1);
