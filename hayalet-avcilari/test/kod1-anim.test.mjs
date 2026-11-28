// Hayalet Avcıları: KOD1 (parti 1) — K sınıfı animasyonlar kare dizisi yerine kare 1 + kod dönüşümü (28 Kasım 2026).
// (test/kod1.test.mjs başka bir işe aittir: göl, kalp, can çubuğu; bu dosya ona dokunmaz.)
// Anahtarlar: yuva-sis, yuva-duman, lav, elmas, zumrut, fare-bekle, gorunmez-parilti, mucevher-parilti, timsah-cik, timsah-dur
// (hikaye-fener DOM <img> ile oynar, animCiz'e uğramaz: tabloda kapalı:true). Çağıranların kullandığı çağrı çiftleri aynen
// kurulur (animDongu → animCiz / animGovdeCiz); zaman performance.now taklidiyle 60 kare/sn ilerletilir.
// Çalıştırma: node hayalet-avcilari/test/kod1-anim.test.mjs   (Playwright + Chromium; ağ gerekmez)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.m4a': 'audio/mp4', '.ogg': 'audio/ogg' };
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
async function sayfaAc(az) {
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, reducedMotion: az ? 'reduce' : 'no-preference' });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof animCiz === 'function' && typeof ANIM_KOD === 'object' && gorsel('an-lav-1') && gorsel('an-elmas-1') && gorsel('an-fare-bekle-1')
    && gorsel('an-yuva-sis-1') && gorsel('an-yuva-duman-1') && gorsel('an-zumrut-1') && gorsel('an-gorunmez-parilti-1') && gorsel('an-mucevher-parilti-1')
    && gorsel('an-timsah-cik-1') && gorsel('an-timsah-dur-1') && gorsel('an-hikaye-fener-1'), null, { timeout: 15000 });
  return p;
}

// Sayfada çalışır: 3 sn'lik çizimi (60 kare/sn) çağıranların çift düzeniyle yürütür ve drawImage / dönüşüm / pırıltı kaydını döndürür.
const OLC = async (p) => p.evaluate(() => {
  const AD = ['yuva-sis', 'yuva-duman', 'lav', 'elmas', 'zumrut', 'fare-bekle', 'gorunmez-parilti', 'mucevher-parilti', 'timsah-cik', 'timsah-dur'];
  let T = 5000; const gercekNow = performance.now.bind(performance);
  performance.now = () => T;
  const tuval = () => {
    const c = document.createElement('canvas'); c.width = 300; c.height = 300; const x = c.getContext('2d');
    const k = { cizim: [], yildiz: 0, noktalar: new Set() };
    const d = x.drawImage.bind(x);
    x.drawImage = (im, ...a) => { const m = x.getTransform(); k.cizim.push({ src: im && im.src ? im.src.split('/').pop() : 'tuval', m: [m.a, m.b, m.c, m.d, m.e, m.f].map((v) => v.toFixed(3)).join(','), ga: x.globalAlpha.toFixed(3), op: x.globalCompositeOperation }); return d(im, ...a); };
    const mv = x.moveTo.bind(x); x.moveTo = (a, b2) => { k.noktalar.add(`${a.toFixed(2)},${b2.toFixed(2)}`); return mv(a, b2); };
    const fi = x.fill.bind(x); x.fill = (...a) => { k.yildiz++; return fi(...a); };
    return { x, k };
  };
  // anahtara göre çağıran düzeni (yolculuk.js, engeller.js, game.js, yuva-canlilar.js, anim-ek.js'tekiyle aynı çiftler)
  const cagir = (ad, ctx, t, faz = 0, olcek = 0) => {
    const sn = t / 1000 + faz;
    if (ad === 'yuva-sis') animCiz(ctx, ad, animDongu(ad, sn, 3), 100, 100, 64, 64, false, olcek);
    else if (ad === 'yuva-duman') animCiz(ctx, ad, animDongu(ad, sn, 4), 100, 100, 26, 26, false, olcek);
    else if (ad === 'lav') animCiz(ctx, ad, animDongu(ad, sn, 4), 20, 20, 120, 90);
    else if (ad === 'elmas' || ad === 'zumrut') animGovdeCiz(ctx, ad, animDongu(ad, sn, 5), 100, 100, 20, 24, false);
    else if (ad === 'fare-bekle') animCiz(ctx, ad, animDongu(ad, sn, 3), 100, 100, 22, 16);
    else if (ad === 'gorunmez-parilti') animCiz(ctx, ad, animDongu(ad, sn, 6), 40, 40, 112, 112);
    else if (ad === 'mucevher-parilti') { // game.js: 1,6 sn döngüde ilk 0,4 sn'de n kare
      const dongu = ((sn / 1.6) % 1 + 1) % 1, n = animHazir(ad);
      if (dongu < 0.25) animCiz(ctx, ad, 1 + Math.min(n - 1, Math.floor((dongu / 0.25) * n)), 100, 100, 28, 28);
    } else animCiz(ctx, ad, 1 + (Math.floor(sn * 8) % Math.max(1, animHazir(ad))), 100, 100, 96, 48, true); // timsah.js: 1 + ... % cik
  };
  const kos = (ad, faz = 0) => { const { x, k } = tuval(); for (let i = 0; i < 180; i++) { T = 5000 + i * (1000 / 60); cagir(ad, x, T, faz); } return k; };
  const ozet = (k) => ({
    n: k.cizim.length, src: [...new Set(k.cizim.map((c) => c.src))], donusum: new Set(k.cizim.map((c) => `${c.m}|${c.ga}|${c.op}`)).size,
    ops: [...new Set(k.cizim.map((c) => c.op))], yildiz: k.yildiz, nokta: k.noktalar.size,
  });
  const o = { tablo: {}, kod: {}, az: {}, kapali: {}, faz: {}, olcek: {}, sozlesme: {}, fener: {} };
  const az = !!animAzHareket();
  o.azKip = az;
  for (const ad of AD) o.tablo[ad] = { var: !!ANIM_KOD[ad], kapali: !!ANIM_KOD[ad].kapali, n: ANIM_KOD[ad].n, kare: ANIM_KOD[ad].kare || 1, hazir: animHazir(ad) };
  for (const ad of AD) o.kod[ad] = ozet(kos(ad));
  // kapali: eski kare dizisi
  for (const ad of AD) { ANIM_KOD[ad].kapali = true; o.kapali[ad] = ozet(kos(ad)); o.tablo[ad].hazirEski = animHazir(ad); delete ANIM_KOD[ad].kapali; }
  // faz: iki örnek aynı anda farklı dönüşüm verir (her örnek kendi fazında)
  for (const ad of ['yuva-sis', 'yuva-duman', 'lav', 'fare-bekle', 'gorunmez-parilti']) {
    const a = tuval(), c = tuval(); T = 7345; cagir(ad, a.x, T, 0); cagir(ad, c.x, T, 0.9);
    o.faz[ad] = a.k.cizim.map((v) => v.m + '|' + v.ga).join(';') !== c.k.cizim.map((v) => v.m + '|' + v.ga).join(';');
  }
  // olcek > 0: önbellekli küçük kopya yolu bozulmaz (kopya tuvalinden çizilir, hata yok)
  { const { x, k } = tuval(); let hata = null; try { for (let i = 0; i < 30; i++) { T = 9000 + i * 16; cagir('yuva-sis', x, T, 0, 1); cagir('yuva-duman', x, T, 0, 1); } } catch (e) { hata = e.message; }
    o.olcek = { hata, n: k.cizim.length, tuval: k.cizim.filter((c) => c.src === 'tuval').length }; }
  // sözleşme: yardımcı kare silinince; eksik kare 1; çift olmayan çağrı; bayat çift
  { const { x, k } = tuval();
    const yedek = {}; for (const i of [2, 3]) { yedek[i] = GORSEL['an-yuva-sis-' + i]; delete GORSEL['an-yuva-sis-' + i]; }
    o.sozlesme.kare23Yok = animHazir('yuva-sis');
    for (const i of [2, 3]) GORSEL['an-yuva-sis-' + i] = yedek[i];
    const k1 = GORSEL['an-lav-1']; delete GORSEL['an-lav-1'];
    o.sozlesme.kare1Yok = { hazir: animHazir('lav'), dongu: animDongu('lav', 1, 4), ciz: animCiz(x, 'lav', 1, 0, 0, 50, 50), bir: animBirKez('lav', 0.5) };
    GORSEL['an-lav-1'] = k1;
    o.sozlesme.ciftsiz = animCiz(x, 'fare-bekle', 2, 10, 10, 22, 16);          // animDongu olmadan
    animDongu('fare-bekle', 3, 3); T += 200; o.sozlesme.bayat = animCiz(x, 'fare-bekle', 1, 10, 10, 22, 16); // bayat çift: yeni faz türetilir
    o.sozlesme.sifirKare = animCiz(x, 'fare-bekle', 0, 10, 10, 22, 16);        // 0 = hazır değil
    o.sozlesme.dongu = [0, 0.4, 0.8, 1.2].map((s) => animDongu('lav', s, 4));
    o.sozlesme.birKez = [0, 0.5, 0.99].map((s) => animBirKez('yuva-duman', s));
  }
  // renkli kare: tabloda yazan kare boyanır, istenen numara yok sayılır
  o.sozlesme.renkli = !!(aeRenkliKare('mucevher-parilti', 3, '#ef4444'));
  { const { x, k } = tuval(); aeKareCiz(x, 'mucevher-parilti', 0.6, 100, 100, 28, '#ef4444'); aeKareCiz(x, 'mucevher-parilti', 0.6, 100, 100, 28, null);
    o.sozlesme.aeKare = k.cizim.map((c) => c.src); }
  // hikaye-fener: kapalı, kare dizisi sürer (DOM <img> yolu)
  { const { x, k } = tuval(); const n = animHazir('hikaye-fener'); const kareler = [1, 2, 3, 4, 5, 6].map((i) => animCiz(x, 'hikaye-fener', i, 0, 0, 40, 60));
    o.fener = { kapali: !!ANIM_KOD['hikaye-fener'].kapali, n, tumKareler: kareler.every(Boolean), kaynak: [...new Set(k.cizim.map((c) => c.src))].sort() }; }
  performance.now = gercekNow;
  return o;
});

try {
  // ---- Normal hareket ----
  const p = await sayfaAc(false);
  const r = await OLC(p);
  sina('hareket açık: az hareket kapalı', () => assert.equal(r.azKip, false));

  const KOD = ['yuva-sis', 'yuva-duman', 'lav', 'elmas', 'zumrut', 'fare-bekle', 'gorunmez-parilti', 'mucevher-parilti'];
  for (const ad of KOD) {
    sina(`${ad}: tabloda, açık, hazır = n (${r.tablo[ad].n})`, () => { assert.ok(r.tablo[ad].var); assert.equal(r.tablo[ad].kapali, false); assert.equal(r.tablo[ad].hazir, r.tablo[ad].n); assert.ok(r.tablo[ad].n >= 3); });
    sina(`${ad}: 3 sn çizimde yalnız tabloda yazan kare (an-${ad}-${r.tablo[ad].kare}) drawImage'a gider`, () => { assert.deepEqual(r.kod[ad].src, [`an-${ad}-${r.tablo[ad].kare}.webp`], JSON.stringify(r.kod[ad].src)); assert.ok(r.kod[ad].n > 0); });
    sina(`${ad}: eski kare dizisi (kapali) birden çok kare çizer`, () => { assert.ok(r.kapali[ad].src.length >= 2, JSON.stringify(r.kapali[ad].src)); assert.equal(r.tablo[ad].hazirEski, r.tablo[ad].n); });
  }
  for (const ad of ['yuva-sis', 'yuva-duman', 'lav', 'fare-bekle', 'gorunmez-parilti', 'mucevher-parilti']) {
    sina(`${ad}: dönüşüm zamanla değişir (${r.kod[ad].donusum} ayrı durum)`, () => assert.ok(r.kod[ad].donusum >= 8, String(r.kod[ad].donusum)));
  }
  for (const ad of ['elmas', 'zumrut']) {
    sina(`${ad}: kare 1 sabit (tek dönüşüm), pırıltı gezer (${r.kod[ad].nokta} konum, ${r.kod[ad].yildiz} yıldız)`, () => { assert.equal(r.kod[ad].donusum, 1); assert.ok(r.kod[ad].yildiz > 10); assert.ok(r.kod[ad].nokta >= 8); });
  }
  sina('yuva-duman: iki kopya (kare başına 2 drawImage)', () => assert.equal(r.kod['yuva-duman'].n, 360));
  sina('lav: kare 1 + parlama nabzı (lighter, 2 drawImage); göl kıpırdamaz', () => { assert.equal(r.kod.lav.n, 360); assert.ok(r.kod.lav.ops.includes('lighter')); });
  sina('mucevher-parilti: kare numarası zarfı (3 kare = 3 ayrı ölçek) + dönme', () => assert.ok(r.kod['mucevher-parilti'].donusum >= 10));
  for (const ad of ['timsah-cik', 'timsah-dur']) {
    sina(`${ad}: sabit (tek kare, tek dönüşüm)`, () => { assert.equal(r.tablo[ad].n, 1); assert.deepEqual(r.kod[ad].src, [`an-${ad}-${r.tablo[ad].kare}.webp`]); assert.equal(r.kod[ad].donusum, 1); assert.equal(r.kod[ad].n, 180); });
  }
  sina('faz: iki örnek aynı anda farklı dönüşümde (her örnek kendi fazında)', () => assert.deepEqual(Object.values(r.faz), [true, true, true, true, true], JSON.stringify(r.faz)));
  sina('olcek > 0: önbellekli küçük kopya yolu çalışır (kopya tuvalinden çizilir, hata yok)', () => { assert.equal(r.olcek.hata, null); assert.ok(r.olcek.tuval > 0, JSON.stringify(r.olcek)); });
  sina('sözleşme: 2-3. kareler yokken animHazir yine n; 1. kare yokken 0 / 0 / false / 0', () => {
    assert.equal(r.sozlesme.kare23Yok, 3); assert.deepEqual(r.sozlesme.kare1Yok, { hazir: 0, dongu: 0, ciz: false, bir: 0 });
  });
  sina('sözleşme: çiftsiz ve bayat çağrı çizer; kare 0 çizmez; animDongu 1..n; animBirKez 1..n', () => {
    assert.equal(r.sozlesme.ciftsiz, true); assert.equal(r.sozlesme.bayat, true); assert.equal(r.sozlesme.sifirKare, false);
    assert.ok(r.sozlesme.dongu.every((k) => k >= 1 && k <= 3), String(r.sozlesme.dongu));
    assert.deepEqual(r.sozlesme.birKez, [1, 2, 3]);
  });
  sina('aeRenkliKare / aeKareCiz: tablodaki kare, istenen numara yok sayılır', () => { assert.equal(r.sozlesme.renkli, true); assert.ok(r.sozlesme.aeKare.length >= 2 && r.sozlesme.aeKare.every((s) => s === 'tuval' || s === 'an-mucevher-parilti-2.webp'), JSON.stringify(r.sozlesme.aeKare)); });
  sina('hikaye-fener: kapali (DOM <img> yolu), 6 kare dizisi sürer', () => { assert.equal(r.fener.kapali, true); assert.equal(r.fener.n, 6); assert.ok(r.fener.tumKareler); assert.equal(r.fener.kaynak.length, 6); });
  await p.close();

  // ---- Az hareket: dönüşüm yok, kare 1 sabit ----
  const pa = await sayfaAc(true);
  const ra = await OLC(pa);
  sina('az hareket: tercih okunuyor', () => assert.equal(ra.azKip, true));
  for (const ad of ['yuva-sis', 'yuva-duman', 'lav', 'elmas', 'zumrut', 'fare-bekle', 'gorunmez-parilti', 'mucevher-parilti', 'timsah-cik', 'timsah-dur']) {
    sina(`${ad}: az hareket → kare 1, tek dönüşüm, parlama/pırıltı yok`, () => {
      assert.deepEqual(ra.kod[ad].src, [`an-${ad}-${ra.tablo[ad].kare}.webp`]); assert.equal(ra.kod[ad].donusum, 1, String(ra.kod[ad].donusum)); assert.equal(ra.kod[ad].yildiz, 0); assert.ok(!ra.kod[ad].ops.includes('lighter'));
    });
  }
  sina('az hareket: duman ve lav kare başına tek drawImage', () => { assert.equal(ra.kod['yuva-duman'].n, 180); assert.equal(ra.kod.lav.n, 180); });
  await pa.close();

  sina('sayfa hatası yok', () => assert.deepEqual(hatalar, []));
} finally {
  await b.close(); sunucu.close();
}
console.log(sonuclar.join('\n'));
const kirmizi = sonuclar.filter((s) => s.startsWith('✗')).length;
console.log(kirmizi ? `\n✗ ${kirmizi} / ${sonuclar.length} sınama başarısız` : `\n✓ ${sonuclar.length} / ${sonuclar.length} sınama geçti`);
process.exit(kirmizi ? 1 : 0);
