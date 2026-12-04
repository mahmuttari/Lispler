// Hayalet Avcıları: KOD1 (parti 1 ve 2) — K sınıfı animasyonlar kare dizisi yerine kare 1 + kod dönüşümü (28 Kasım 2026).
// (test/kod1.test.mjs başka bir işe aittir: göl, kalp, can çubuğu; bu dosya ona dokunmaz.)
// Anahtarlar: yuva-sis, yuva-duman, lav, elmas, zumrut, fare-bekle, gorunmez-parilti, mucevher-parilti, timsah-cik, timsah-dur
// Parti 2 (oyunun yüzü): hayalet-suzul (göz kırpma karesi kalır), boss-bekle, mermi-enerji, mermi-baloncuk, mermi-yildiz, roket,
// guc-aura, efsane-aura. (hikaye-fener DOM <img> ile oynar, animCiz'e uğramaz: tabloda kapalı:true). Çağıranların kullandığı çağrı çiftleri aynen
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
    && gorsel('an-timsah-cik-1') && gorsel('an-timsah-dur-1') && gorsel('an-hikaye-fener-1')
    && gorsel('an-hayalet-suzul-1') && gorsel('an-hayalet-suzul-4') && gorsel('an-boss-bekle-1') && gorsel('an-mermi-enerji-1') && gorsel('an-mermi-baloncuk-1') && gorsel('an-mermi-yildiz-1')
    && gorsel('an-roket-1') && gorsel('an-guc-aura-1') && gorsel('an-efsane-aura-1') && gorsel('hayalet-normal') && gorsel('hayalet-boss'), null, { timeout: 20000 });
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
    x.drawImage = (im, ...a) => { const m = x.getTransform(); k.cizim.push({ src: im && (im.src || im.__kaynak) ? (im.src || im.__kaynak).split('/').pop() : 'tuval', m: [m.a, m.b, m.c, m.d, m.e, m.f].map((v) => v.toFixed(3)).join(','), ga: x.globalAlpha.toFixed(3), op: x.globalCompositeOperation }); return d(im, ...a); };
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
  for (const ad of AD) { const eskiK = ANIM_KOD[ad].kapali; ANIM_KOD[ad].kapali = true; o.kapali[ad] = ozet(kos(ad)); o.tablo[ad].hazirEski = animHazir(ad); if (eskiK) ANIM_KOD[ad].kapali = true; else delete ANIM_KOD[ad].kapali; }
  // faz: iki örnek aynı anda farklı dönüşüm verir (her örnek kendi fazında)
  for (const ad of ['yuva-sis', 'yuva-duman', 'fare-bekle', 'gorunmez-parilti']) {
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
    const k1 = GORSEL['an-fare-bekle-1']; delete GORSEL['an-fare-bekle-1'];
    o.sozlesme.kare1Yok = { hazir: animHazir('fare-bekle'), dongu: animDongu('fare-bekle', 1, 4), ciz: animCiz(x, 'fare-bekle', 1, 0, 0, 50, 50), bir: animBirKez('fare-bekle', 0.5) };
    GORSEL['an-fare-bekle-1'] = k1;
    o.sozlesme.ciftsiz = animCiz(x, 'fare-bekle', 2, 10, 10, 22, 16);          // animDongu olmadan
    animDongu('fare-bekle', 3, 3); T += 200; o.sozlesme.bayat = animCiz(x, 'fare-bekle', 1, 10, 10, 22, 16); // bayat çift: yeni faz türetilir
    o.sozlesme.sifirKare = animCiz(x, 'fare-bekle', 0, 10, 10, 22, 16);        // 0 = hazır değil
    o.sozlesme.dongu = [0, 0.4, 0.8, 1.2].map((s) => animDongu('fare-bekle', s, 4));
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

// ---- Parti 2 ölçümü: bütün tuvallerdeki drawImage (kopya tuvalleri dahil) prototipten izlenir ----
const OLC2 = async (p) => p.evaluate(() => {
  const AD = ['hayalet-suzul', 'boss-bekle', 'mermi-enerji', 'mermi-baloncuk', 'mermi-yildiz', 'roket', 'guc-aura', 'efsane-aura'];
  const gercekNow = performance.now.bind(performance); let T = 5000; performance.now = () => T;
  const P = CanvasRenderingContext2D.prototype, asil = P.drawImage;
  let kayit = null;
  P.drawImage = function (im, ...a) {
    if (kayit) { const m = this.getTransform(); kayit.push({ src: im && (im.src || im.__kaynak) ? (im.src || im.__kaynak).split('/').pop() : 'tuval', m: [m.a, m.b, m.c, m.d, m.e, m.f].map((v) => v.toFixed(3)).join(','), ga: this.globalAlpha.toFixed(3), t: T }); }
    return asil.call(this, im, ...a);
  };
  const tuval = () => { const c = document.createElement('canvas'); c.width = 300; c.height = 300; return c.getContext('2d'); };
  // çağıran düzeni: hayaletResmiCiz (game.js drawGhost), aeMermiKareCiz (game.js drawProjectile), aeGucAuraCiz, game.js efsane-aura / yıldız mermi
  const cagir = (ad, x, faz = 0, ek = {}) => {
    x.save(); x.translate(150, 150);
    if (ad === 'hayalet-suzul') hayaletResmiCiz(x, { size: 40, __faz: faz }, 1, ek.renk || '#a78bfa', false, ek.an || null);
    else if (ad === 'boss-bekle') hayaletResmiCiz(x, { isBoss: true, size: 60, __faz: faz }, 1, '#dc2626', !!ek.donmus, ek.an || null);
    else if (ad === 'mermi-enerji') aeMermiKareCiz(x, { charKey: 'zzz' }, 0);
    else if (ad === 'mermi-baloncuk') aeMermiKareCiz(x, { gun: 'baloncuk', x: 0 }, 0);
    else if (ad === 'roket') aeMermiKareCiz(x, { gun: 'bazuka' }, 0);
    else if (ad === 'mermi-yildiz') { const k = animDongu(ad, T / 1000 + faz, 10); animCiz(x, ad, k, -14, -14, 28, 28); }
    else if (ad === 'efsane-aura') { const k = animDongu(ad, T / 1000 + faz, 10); animCiz(x, ad, k, -46, -24, 92, 56); }
    else if (ad === 'guc-aura') aeGucAuraCiz(x, { x: 0, y: 0 }, { type: 'zzz', expires: T + 1e7 }, T);
    x.restore();
  };
  const kos = (ad, kare = 180, faz = 0, ek = {}) => { const x = tuval(); kayit = []; for (let i = 0; i < kare; i++) { T = 5000 + i * (1000 / 60); cagir(ad, x, faz, ek); } const k = kayit; kayit = null; return k; };
  const ozet = (k) => ({
    n: k.length, imgs: [...new Set(k.filter((c) => c.src !== 'tuval').map((c) => c.src))].sort(), tuval: k.filter((c) => c.src === 'tuval').length,
    donusum: new Set(k.map((c) => `${c.m}|${c.ga}`)).size,
  });
  const o = { tablo: {}, kod: {}, kapali: {}, az: {}, faz: {}, kirp: {}, hizala: {}, kutu: {}, renkli: {}, aeKare: {} };
  o.azKip = !!animAzHareket();
  for (const ad of AD) o.tablo[ad] = { var: !!ANIM_KOD[ad], kapali: !!ANIM_KOD[ad].kapali, n: ANIM_KOD[ad].n, kare: ANIM_KOD[ad].kare || 1, hazir: animHazir(ad) };
  // hayalet 20 sn (çok kırpma), ötekiler 3 sn
  for (const ad of AD) o.kod[ad] = ozet(kos(ad, ad === 'hayalet-suzul' ? 1200 : 180));
  for (const ad of AD) { ANIM_KOD[ad].kapali = true; o.kapali[ad] = ozet(kos(ad)); delete ANIM_KOD[ad].kapali; }
  o.kapaliAura = [...new Set(Object.keys(_aeRenkKare).filter((x) => x.startsWith('guc-aura|')).map((x) => x.split('|').slice(0, 2).join('|') + '|'))].sort(); // boyalı kare önbelleği: kapali yolda 1, 2, 3 (K yolunda yalnız 1)
  o.tabloSonra = AD.every((ad) => !ANIM_KOD[ad].kapali);
  if (!o.azKip) {
    // faz: iki hayalet aynı anda farklı dönüşümde
    { const a = tuval(), c = tuval(); kayit = []; T = 7345; cagir('hayalet-suzul', a, 0); const m1 = kayit.map((v) => v.m).join(); kayit = []; cagir('hayalet-suzul', c, 0.4); const m2 = kayit.map((v) => v.m).join(); kayit = null; o.faz.suzul = m1 !== m2; }
    // göz kırpma: 20 sn, 60 kare/sn; kırpma karesinin başlangıçları ve süreleri
    { const k = kos('hayalet-suzul', 1200); const kare4 = k.filter((c) => c.src === 'an-hayalet-suzul-4.webp').map((c) => c.t);
      const olay = []; for (const t of kare4.filter((v) => v >= 5100)) { const s = olay[olay.length - 1]; if (s && t - s.son < 100) s.son = t; else olay.push({ bas: t, son: t }); } // kayıt başında yarım kalan kırpma sayılmaz
      o.kirp = { sayi: kare4.length, olay: olay.length, aralik: olay.slice(1).map((v, i) => (v.bas - olay[i].bas) / 1000), sure: olay.map((v) => (v.son - v.bas) / 1000 + 1 / 60) }; }
    // renkli (can kademesi) hayalet de kırpar: önbellekte yalnız 1. ve 4. kare boyanır
    { for (const k of Object.keys(_gorselRenk)) if (k.startsWith('an-hayalet-suzul-')) delete _gorselRenk[k];
      kos('hayalet-suzul', 600, 0, { renk: '#fda4af' }); const kk = Object.keys(_gorselRenk).filter((x) => x.startsWith('an-hayalet-suzul-')).map((x) => x.split('|')[0]).sort(); o.renkli.suzul = [...new Set(kk)]; }
    // vurulma parlaması kopyası gövdeyle aynı dönüşümde (gövde: Image, parlama: boyalı kopya tuvali)
    { const x = tuval(); for (const ad of ['hayalet-suzul', 'boss-bekle']) { let esit = 0, top = 0; T = 5000; cagir(ad, x, 0.3, { an: { beyaz: 1, sarj: 0 } }); /* ısınma: boyalı kopyalar kurulur */ for (let i = 0; i < 90; i++) { T = 5000 + i * 17; kayit = []; cagir(ad, x, 0.3, { an: { beyaz: 1, sarj: 0 } }); const k2 = kayit; kayit = null;
          const g = k2.filter((c) => c.src === 'tuval'); const govde = k2.filter((c) => c.src !== 'tuval');
          // gövde Image (1 çizim); parlama kopyası ve hale kopya tuvali: sonuncusu parlama
          if (govde.length && g.length) { top++; if (g[g.length - 1].m === govde[govde.length - 1].m) esit++; } }
        o.hizala[ad] = { top, esit }; } }
    // kutu: hayalet yerinde ve boyunda kalır (alt kenar, yatay orta, boy)
    { const kutu = (ad, kod) => { const c = document.createElement('canvas'); c.width = 200; c.height = 200; const x = c.getContext('2d', { willReadFrequently: true });
        const r = { alt: [], orta: [], boy: [] };
        for (let i = 0; i < 100; i++) { T = 5000 + i * 23; x.clearRect(0, 0, 200, 200); x.save(); x.translate(100, 110); if (ad === 'hayalet-suzul') hayaletResmiCiz(x, { size: 40, __faz: 0 }, 1, '#a78bfa', false, null); else hayaletResmiCiz(x, { isBoss: true, size: 60, __faz: 0 }, 1, '#dc2626', false, null); x.restore();
          const d = x.getImageData(0, 0, 200, 200).data; let a0 = 200, a1 = -1, l0 = 200, l1 = -1;
          for (let yy = 0; yy < 200; yy++) for (let xx = 0; xx < 200; xx++) if (d[(yy * 200 + xx) * 4 + 3] > 200) { if (yy < a0) a0 = yy; if (yy > a1) a1 = yy; if (xx < l0) l0 = xx; if (xx > l1) l1 = xx; }
          r.alt.push(a1); r.orta.push((l0 + l1) / 2); r.boy.push(a1 - a0); }
        return r; };
      for (const ad of ['hayalet-suzul', 'boss-bekle']) {
        const yeni = kutu(ad); ANIM_KOD[ad].kapali = true; const eski = kutu(ad); delete ANIM_KOD[ad].kapali;
        const ap = (a) => [Math.min(...a), Math.max(...a)];
        o.kutu[ad] = { yeni: { alt: ap(yeni.alt), orta: ap(yeni.orta), boy: ap(yeni.boy) }, eski: { alt: ap(eski.alt), orta: ap(eski.orta), boy: ap(eski.boy) } };
      } }
    // aeKareCiz: K sınıfı anahtarda (ham) kopya yoluyla bozulmaz; guc-aura renkli kare iki yolda: ham (tabloda yazan kare) ve gömülü (kopya)
    { const ham = aeRenkliKare('guc-aura', 2, '#ef4444', true), gomulu = aeRenkliKare('guc-aura', 2, '#ef4444'); o.aeKare = { ham: !!ham, gomulu: !!gomulu, ayri: ham !== gomulu, boyut: ham && gomulu ? ham.width === gomulu.width && ham.height === gomulu.height : false }; }
  }
  performance.now = gercekNow; P.drawImage = asil;
  return o;
});

try {
  // ---- Normal hareket ----
  const p = await sayfaAc(false);
  const r = await OLC(p);
  sina('hareket açık: az hareket kapalı', () => assert.equal(r.azKip, false));

  const KOD = ['yuva-sis', 'yuva-duman', 'elmas', 'zumrut', 'fare-bekle', 'gorunmez-parilti', 'mucevher-parilti'];
  for (const ad of KOD) {
    sina(`${ad}: tabloda, açık, hazır = n (${r.tablo[ad].n})`, () => { assert.ok(r.tablo[ad].var); assert.equal(r.tablo[ad].kapali, false); assert.equal(r.tablo[ad].hazir, r.tablo[ad].n); assert.ok(r.tablo[ad].n >= 3); });
    sina(`${ad}: 3 sn çizimde yalnız tabloda yazan kare (an-${ad}-${r.tablo[ad].kare}) drawImage'a gider`, () => { assert.deepEqual(r.kod[ad].src, [`an-${ad}-${r.tablo[ad].kare}.webp`], JSON.stringify(r.kod[ad].src)); assert.ok(r.kod[ad].n > 0); });
    sina(`${ad}: eski kare dizisi (kapali) birden çok kare çizer`, () => { assert.ok(r.kapali[ad].src.length >= 2, JSON.stringify(r.kapali[ad].src)); assert.equal(r.tablo[ad].hazirEski, r.tablo[ad].n); });
  }
  for (const ad of ['yuva-sis', 'yuva-duman', 'fare-bekle', 'gorunmez-parilti', 'mucevher-parilti']) {
    sina(`${ad}: dönüşüm zamanla değişir (${r.kod[ad].donusum} ayrı durum)`, () => assert.ok(r.kod[ad].donusum >= 8, String(r.kod[ad].donusum)));
  }
  for (const ad of ['elmas', 'zumrut']) {
    sina(`${ad}: kare 1 sabit (tek dönüşüm), pırıltı gezer (${r.kod[ad].nokta} konum, ${r.kod[ad].yildiz} yıldız)`, () => { assert.equal(r.kod[ad].donusum, 1); assert.ok(r.kod[ad].yildiz > 10); assert.ok(r.kod[ad].nokta >= 8); });
  }
  sina('yuva-duman: iki kopya (kare başına 2 drawImage)', () => assert.equal(r.kod['yuva-duman'].n, 360));
  // Kullanıcı (29 Kasım): "Lav kuyusu hareketsiz" → lav kod dönüşümünden çıkarıldı, kaynayan kare dizisi oynar
  sina('lav: kapali — kaynayan kare dizisi oynar (3 kare)', () => { assert.equal(r.tablo.lav.kapali, true); assert.equal(r.tablo.lav.hazir, 3); assert.ok(r.kod.lav.src.length >= 3, JSON.stringify(r.kod.lav.src)); });
  sina('mucevher-parilti: kare numarası zarfı (3 kare = 3 ayrı ölçek) + dönme', () => assert.ok(r.kod['mucevher-parilti'].donusum >= 10));
  for (const ad of ['timsah-cik', 'timsah-dur']) {
    sina(`${ad}: sabit (tek kare, tek dönüşüm)`, () => { assert.equal(r.tablo[ad].n, 1); assert.deepEqual(r.kod[ad].src, [`an-${ad}-${r.tablo[ad].kare}.webp`]); assert.equal(r.kod[ad].donusum, 1); assert.equal(r.kod[ad].n, 180); });
  }
  sina('faz: iki örnek aynı anda farklı dönüşümde (her örnek kendi fazında)', () => assert.deepEqual(Object.values(r.faz), [true, true, true, true], JSON.stringify(r.faz)));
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
  // ---- Parti 2: oyunun yüzü ----
  const r2 = await OLC2(p);
  const P2 = ['hayalet-suzul', 'boss-bekle', 'mermi-enerji', 'mermi-baloncuk', 'mermi-yildiz', 'roket', 'guc-aura', 'efsane-aura'];
  for (const ad of P2) {
    const beklenen = ad === 'hayalet-suzul' ? [`an-${ad}-1.webp`, `an-${ad}-4.webp`] : [`an-${ad}-1.webp`];
    sina(`${ad}: tabloda, açık, hazır = n (${r2.tablo[ad].n})`, () => { assert.ok(r2.tablo[ad].var); assert.equal(r2.tablo[ad].kapali, false); assert.equal(r2.tablo[ad].hazir, r2.tablo[ad].n); assert.ok(r2.tablo[ad].n >= 3); });
    sina(`${ad}: çizimde yalnız tablodaki kare(ler) drawImage'a gider (${beklenen.map((b) => b.replace('an-' + ad + '-', '').replace('.webp', '')).join(', ')})`, () => { assert.deepEqual(r2.kod[ad].imgs, beklenen, JSON.stringify(r2.kod[ad].imgs)); assert.ok(r2.kod[ad].n > 0); });
    sina(`${ad}: dönüşüm zamanla değişir (${r2.kod[ad].donusum} ayrı durum)`, () => assert.ok(r2.kod[ad].donusum >= 8, String(r2.kod[ad].donusum)));
    sina(`${ad}: kapali ile eski kare dizisi (birden çok kare)`, () => { if (ad === 'guc-aura') assert.deepEqual(r2.kapaliAura, ['guc-aura|1|', 'guc-aura|2|', 'guc-aura|3|'].map((x) => x), JSON.stringify(r2.kapaliAura)); else assert.ok(r2.kapali[ad].imgs.length >= 2, JSON.stringify(r2.kapali[ad].imgs)); });
  }
  sina('parti 2: kapali bayrakları test sonunda geri alındı', () => assert.equal(r2.tabloSonra, true));
  sina('hayalet-suzul: göz kırpma 4 sn\'lik dilimlerde, aralık 3–5 sn, süre ~0,12 sn', () => {
    const k = r2.kirp; assert.ok(k.olay >= 4, JSON.stringify(k));
    assert.ok(k.aralik.every((a) => a > 2.95 && a < 5.05), String(k.aralik));
    assert.ok(k.sure.every((d) => d >= 0.09 && d <= 0.16), String(k.sure));
  });
  sina('hayalet-suzul: renkli (can kademesi) hayalet yalnız 1. ve 4. kareyi boyar', () => assert.deepEqual(r2.renkli.suzul, ['an-hayalet-suzul-1', 'an-hayalet-suzul-4'], JSON.stringify(r2.renkli.suzul)));
  sina('hayalet-suzul: iki hayalet aynı anda farklı dönüşümde (kendi fazında)', () => assert.equal(r2.faz.suzul, true));
  for (const ad of ['hayalet-suzul', 'boss-bekle']) {
    sina(`${ad}: vurulma parlaması kopyası gövdeyle aynı dönüşümde (${r2.hizala[ad].esit}/${r2.hizala[ad].top})`, () => { assert.ok(r2.hizala[ad].top >= 80); assert.equal(r2.hizala[ad].esit, r2.hizala[ad].top); });
    sina(`${ad}: yerinde ve boyunda kalır (alt kenar, orta, boy eski çizime göre)`, () => {
      const y = r2.kutu[ad].yeni, e = r2.kutu[ad].eski;
      const sapma = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
      assert.ok(sapma(y.alt, e.alt) <= 3.5, `alt ${JSON.stringify(y.alt)} / ${JSON.stringify(e.alt)}`);
      assert.ok(sapma(y.orta, e.orta) <= 1.5, `orta ${JSON.stringify(y.orta)} / ${JSON.stringify(e.orta)}`);
      assert.ok(sapma(y.boy, e.boy) <= 5, `boy ${JSON.stringify(y.boy)} / ${JSON.stringify(e.boy)}`);
    });
  }
  sina('boss-bekle: kırmızı hale kopya tuvalinden çizilir (kare başına gövdeden önce)', () => assert.ok(r2.kod['boss-bekle'].tuval >= 150, String(r2.kod['boss-bekle'].tuval)));
  for (const ad of ['mermi-yildiz', 'roket']) sina(`${ad}: kuyruk/alev kesiti kopya tuvalinden çizilir`, () => assert.ok(r2.kod[ad].tuval >= 150, String(r2.kod[ad].tuval)));
  sina('guc-aura: ölçek ve alfa nabzı kopyaya gömülür (çağıran drawImage tek tuvali çizer, kare 1)', () => assert.ok(r2.kod['guc-aura'].tuval >= 150 && r2.kod['guc-aura'].imgs.length === 1));
  sina('aeRenkliKare: ham kare ile gömülü kopya ayrı, aynı boyda', () => { assert.equal(r2.aeKare.ham, true); assert.equal(r2.aeKare.gomulu, true); assert.equal(r2.aeKare.ayri, true); assert.equal(r2.aeKare.boyut, true); });
  await p.close();

  // ---- Az hareket: dönüşüm yok, kare 1 sabit ----
  const pa = await sayfaAc(true);
  const ra = await OLC(pa);
  sina('az hareket: tercih okunuyor', () => assert.equal(ra.azKip, true));
  for (const ad of ['yuva-sis', 'yuva-duman', 'elmas', 'zumrut', 'fare-bekle', 'gorunmez-parilti', 'mucevher-parilti', 'timsah-cik', 'timsah-dur']) {
    sina(`${ad}: az hareket → kare 1, tek dönüşüm, parlama/pırıltı yok`, () => {
      assert.deepEqual(ra.kod[ad].src, [`an-${ad}-${ra.tablo[ad].kare}.webp`]); assert.equal(ra.kod[ad].donusum, 1, String(ra.kod[ad].donusum)); assert.equal(ra.kod[ad].yildiz, 0); assert.ok(!ra.kod[ad].ops.includes('lighter'));
    });
  }
  sina('az hareket: duman kare başına tek drawImage', () => assert.equal(ra.kod['yuva-duman'].n, 180));
  const ra2 = await OLC2(pa);
  for (const ad of P2) {
    sina(`${ad}: az hareket → yalnız tablodaki 1. kare, dönüşüm yok (kırpma da yok)`, () => {
      assert.ok(ra2.kod[ad].imgs.every((s) => s === `an-${ad}-1.webp`), JSON.stringify(ra2.kod[ad].imgs));
      if (ad !== 'guc-aura') { assert.deepEqual(ra2.kod[ad].imgs, [`an-${ad}-1.webp`]); assert.equal(ra2.kod[ad].donusum, 1, String(ra2.kod[ad].donusum)); assert.equal(ra2.kod[ad].tuval, 0); }
    });
  }
  await pa.close();

  sina('sayfa hatası yok', () => assert.deepEqual(hatalar, []));
} finally {
  await b.close(); sunucu.close();
}
console.log(sonuclar.join('\n'));
const kirmizi = sonuclar.filter((s) => s.startsWith('✗')).length;
console.log(kirmizi ? `\n✗ ${kirmizi} / ${sonuclar.length} sınama başarısız` : `\n✓ ${sonuclar.length} / ${sonuclar.length} sınama geçti`);
process.exit(kirmizi ? 1 : 0);
