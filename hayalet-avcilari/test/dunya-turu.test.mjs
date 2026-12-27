// Hayalet Avcıları: Dünya Turu (3.14.0) — kayıt, kip kancaları, akış ve istemci damgası (çevrimdışı).
// Kayıt: save.dunyaTuru {acik, damgalar, bitti}; eski ya da yeni sürümün yedeği temizlenerek açılır (bilinmeyen kod
// atılır, acik 1–51); damgaBas ilk damgada +3 💎 ve TOD1 harita parçası ödülünü (n. ülkede 100+20n 💰, ceil(n/10) 💎; 51.: 3000 💰 + 15 💎) verir ve acik = max(acik, sıra + 1).
// Tasarım: docs/superpowers/specs/2026-10-24-hayalet-ulkeler-design.md §3, §6, §9.
// Çalıştırma: node hayalet-avcilari/test/dunya-turu.test.mjs   (Playwright + Chromium; ağ ve Firebase gerekmez)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.m4a': 'audio/mp4', '.ogg': 'audio/ogg' };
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

const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--autoplay-policy=no-user-gesture-required'] });
const hatalar = [];
async function sayfaAc(dil = 'tr', genislik = 390) {
  const p = await b.newPage({ viewport: { width: genislik, height: 844 }, deviceScaleFactor: 1 });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript((dil) => { localStorage.setItem('hayaletAvcilariDil', dil); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); }, dil);
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  // UCS3: dünya haritalı uçuş "Devam"a basılana dek bekler (test/ucs1.test.mjs sınar); bu sınama eski zamanlı perdeyi ölçer
  await p.route(/\/gorsel\/tur-dunya\.webp/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForTimeout(300);
  return p;
}
const kopya = (p, fn, arg) => p.evaluate(fn, arg);

try {
  const p = await sayfaAc();

  // --- 1) Kayıt ---
  const taze = await kopya(p, () => JSON.parse(JSON.stringify(save.dunyaTuru)));
  sina('taze kayıtta varsayılan Dünya Turu kaydı', () => { assert.deepEqual(taze, { acik: 1, damgalar: {}, bitti: 0 }); });
  const temiz = await kopya(p, () => [turKaydiniTemizle({ acik: 99, damgalar: { FR: 5, XX: 5, DE: 'x' }, bitti: 'a' }), turKaydiniTemizle(undefined)]);
  sina('kayıt temizleme: acik 1–51, bilinmeyen kod ve bozuk damga atılır', () => {
    assert.deepEqual(temiz[0], { acik: 51, damgalar: { FR: 5 }, bitti: 0 });
    assert.deepEqual(temiz[1], { acik: 1, damgalar: {}, bitti: 0 });
  });
  // Eski sürümün yedeği (dunyaTuru yok) ve yeni sürümün yedeği (bilinmeyen ülke kodu) sayfa yeniden yüklenince
  const eski = await (async () => {
    await p.evaluate(() => localStorage.setItem(SAVE_KEY, JSON.stringify({ playerName: 'Eski', para: 5 })));
    await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(300);
    return kopya(p, () => ({ tur: save.dunyaTuru, para: save.para }));
  })();
  const yeni = await (async () => {
    await p.evaluate(() => localStorage.setItem(SAVE_KEY, JSON.stringify({ playerName: 'Yeni', dunyaTuru: { acik: 3, damgalar: { TR: 1, ZZ: 2 }, bitti: 0 } })));
    await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(300);
    return kopya(p, () => save.dunyaTuru);
  })();
  sina('eski yedek: Dünya Turu varsayılanı, öteki alanlar korunur', () => { assert.deepEqual(eski.tur, { acik: 1, damgalar: {}, bitti: 0 }); assert.equal(eski.para, 5); });
  sina('yeni sürümün yedeği: bilinmeyen kod atılır', () => { assert.deepEqual(yeni, { acik: 3, damgalar: { TR: 1 }, bitti: 0 }); });

  const d = await kopya(p, () => {
    save.dunyaTuru = { acik: 1, damgalar: {}, bitti: 0 }; save.elmas = 10;
    const a = damgaBas('FR'); const e1 = save.elmas; const k1 = JSON.parse(JSON.stringify(save.dunyaTuru));
    const ikinci = damgaBas('FR'); const e2 = save.elmas;
    const ar = damgaBas('AR'); const acik = save.dunyaTuru.acik;
    const once = JSON.stringify(save.dunyaTuru);
    const xx = damgaBas('XX');
    const kayitli = JSON.parse(localStorage.getItem(SAVE_KEY)).dunyaTuru;
    return { a, e1, k1, ikinci, e2, ar, acik, xx, ayni: once === JSON.stringify(save.dunyaTuru), kayitli };
  });
  sina('ilk damga +3 💎, acik = sıra + 1', () => {
    assert.deepEqual(d.a, { yeni: true, odul: { para: 220, elmas: 4 } }); assert.equal(d.e1, 14); // TOD1: FR 6. ülke
    assert.equal(typeof d.k1.damgalar.FR, 'number'); assert.equal(d.k1.acik, 7);
  });
  sina('aynı ülkenin ikinci damgası ödül vermez', () => { assert.deepEqual(d.ikinci, { yeni: false, odul: null }); assert.equal(d.e2, 14); });
  sina('51. ülkede acik 51\'de kalır', () => { assert.deepEqual(d.ar, { yeni: true, odul: { para: 3000, elmas: 18 } }); assert.equal(d.acik, 51); }); // TOD1: fener
  sina('bilinmeyen kod kaydı değiştirmez', () => { assert.deepEqual(d.xx, { yeni: false, odul: null }); assert.ok(d.ayni); });
  sina('damga kalıcı (localStorage)', () => { assert.ok(d.kayitli && d.kayitli.damgalar.FR && d.kayitli.damgalar.AR); });

  // --- 2) Kip kancaları: tema ülkeden, harita normal oyunun aynı bölümüyle aynı, engellerde ülke kodu ---
  const k = await kopya(p, () => {
    save.playerName = 'Defne'; persistSave();
    startGame({ tur: true, ulke: 6 }); game.player.invuln = 1e9;
    const bas = { tur: game.dunyaTuru, level: game.level, tema: getTheme().name };
    // OBJ1: obje1/obje2 kutusu ülkenin resim oranına uydurulur (merkez ve alan korunur); bu yüzden
    // Dünya Turu'nda ülke resmi, normal oyunda tema resmi seçilir ve yalnız obje kutularının en-boyu değişir.
    // Haritanın aynılığı için objelerde merkezi, diğer engellerde tam kutuyu karşılaştır.
    const kutular = () => [game.walls, game.waters, game.spikes, game.lavas].flat()
      .map((o) => (o.tur === 'obje1' || o.tur === 'obje2') ? ['obje', Math.round((o.x + o.w / 2) / 2) * 2, Math.round((o.y + o.h / 2) / 2) * 2]
        : [o.x, o.y, o.w, o.h, o.tur]);
    online.mode = 'host';
    game.dunyaTuru = true; game.level = 6; buildWalls(); buildWaters(); buildHazards();
    const turKutular = kutular();
    const temalar = [...new Set([game.walls, game.waters, game.spikes, game.lavas].flat().map((o) => o.tema))];
    // Yedek ressam ve ızgara: Fransa'nın (K ailesi) ressamları ve zemini geçici olarak kaldırılır
    const K = ULKE_AILELERI.K, asil = { duvar: K.duvar, su: K.su, zemin: K.zemin, o1: ULKE_OBJELERI.eyfelKulesi, o2: ULKE_OBJELERI.lavantaTarlasi };
    delete K.duvar; delete K.su; delete K.zemin; delete ULKE_OBJELERI.eyfelKulesi; delete ULKE_OBJELERI.lavantaTarlasi;
    // Aileler artık ChatGPT zemin dokusu (aile-K-zemin) de taşıyor; "ressam yok → ızgara" yedek yolunu sınamak için
    // doku da geçici olarak kaldırılır (doku varken zeminin çizilmesi ayrıca aşağıda sınanır)
    const zeminResmi = GORSEL['aile-K-zemin']; delete GORSEL['aile-K-zemin'];
    let resimHatasi = null;
    try { for (const o of [game.walls, game.waters, game.spikes, game.lavas].flat()) engelResmi(o); } catch (e) { resimHatasi = e.message; }
    game.dunyaTuru = false; buildWalls(); buildWaters(); buildHazards();
    const normalKutular = kutular();
    online.mode = null;
    game.dunyaTuru = true; game.level = 6;
    const zemin = turZeminCiz(game.ctx);
    if (zeminResmi) GORSEL['aile-K-zemin'] = zeminResmi;
    Object.assign(K, { duvar: asil.duvar, su: asil.su, zemin: asil.zemin });
    Object.assign(ULKE_OBJELERI, { eyfelKulesi: asil.o1, lavantaTarlasi: asil.o2 });
    for (const a of ['duvar', 'su', 'zemin']) if (!K[a]) delete K[a];
    for (const o of ['eyfelKulesi', 'lavantaTarlasi']) if (!ULKE_OBJELERI[o]) delete ULKE_OBJELERI[o];
    const zeminAile = turZeminCiz(game.ctx);   // ressam yokken bile aile zemin dokusuyla çizilir
    endGame(false);
    startGame();
    const normal = { tur: game.dunyaTuru, level: game.level, tema: getTheme().name, ulke: turUlkesi() };
    endGame(false);
    return { bas, turKutular, normalKutular, temalar, resimHatasi, zemin, zeminAile, zeminResimVar: !!zeminResmi, normal };
  });
  sina('startGame({tur, ulke}): Dünya Turu, bölüm = ülke sırası, tema ülkeden', () => {
    assert.deepEqual(k.bas, { tur: true, level: 6, tema: 'Fransa' });
  });
  sina('engellerde ülke kodu; harita normal oyunun aynı bölümüyle aynı', () => {
    assert.deepEqual(k.temalar, ['FR'], JSON.stringify(k.temalar));
    assert.ok(k.turKutular.length > 10, String(k.turKutular.length));
    assert.deepEqual(k.turKutular, k.normalKutular, JSON.stringify({ a: k.turKutular.length, b: k.normalKutular.length, fark: k.turKutular.map((x, i) => JSON.stringify(x) === JSON.stringify(k.normalKutular[i]) ? null : [i, x, k.normalKutular[i]]).filter(Boolean).slice(0, 3) }));
  });
  sina('ressamı eksik ülkede engel resmi hata vermez (yedek ressam)', () => { assert.equal(k.resimHatasi, null); });
  sina('zemin ressamı ve zemin dokusu yokken turZeminCiz false (ızgara çizilir)', () => { assert.equal(k.zemin, false); });
  // Ailelerin ChatGPT zemin dokusu (aile-<X>-zemin): ülke ressamı olmasa da zemin dokudan çizilir
  sina('zemin ressamı yokken aile zemin dokusu çizilir (aile-K-zemin)', () => { assert.ok(k.zeminResimVar); assert.equal(k.zeminAile, true); });
  sina('startGame(): normal oyun, bölüm 1, Mor Şato', () => { assert.deepEqual(k.normal, { tur: false, level: 1, tema: 'Mor Şato', ulke: null }); });

  // --- 3) Ekran: ana menü düğmesi, rota kartları, seçim, pasaport ---
  const e = await kopya(p, () => {
    goToMenu();
    const menu = [...document.querySelectorAll('#screen-menu button')];
    const turDugme = menu.findIndex((b) => (b.getAttribute('onclick') || '').includes('openDunyaTuru')), online = menu.findIndex((b) => (b.getAttribute('onclick') || '').includes('openOnline'));
    save.dunyaTuru = { acik: 7, damgalar: { TR: 1, UA: 1 }, bitti: 0 }; persistSave();
    openDunyaTuru();
    // DHS1: ülkeler liste yerine dünya haritasında; altta yalnız seçili ülkenin kartı (#tur-secili) durur
    const say = (s) => ULKELER.filter((u) => turDurumu(u, turKaydi()) === s).length, panel = document.getElementById('tur-secili');
    const secili = () => [+panel.dataset.sira], tuval = document.querySelector('#tur-harita-sec canvas'), kutu = tuval.getBoundingClientRect();
    const r = {
      turDugme, online, aktif: document.getElementById('screen-dunya-turu').classList.contains('active'),
      sayi: ULKELER.length, yakinda: document.querySelectorAll('#tur-yakinda-kart .tur-kart.yakinda').length,
      damgali: say('damgali'), acik: say('acik'), kilitli: say('kilitli'),
      sayac: document.getElementById('tur-sayac').textContent.trim(), harita: [Math.round(kutu.width), Math.round(kutu.height)],
      ilkSecili: secili(), enKisa: Math.min(...[panel, ...document.querySelectorAll('#tur-harita-sec .th-dugme, #tur-onceki, #tur-sonraki')].map((k) => k.getBoundingClientRect().height)),
      ad: (turUlkeSec(6), panel.querySelector('bdi').textContent),
      durum: [1, 3, 20].map((n) => turDurumu(ulkeSirada(n), turKaydi())),
    };
    turUlkeSec(7); turUlkeSec(20); r.kilitliSonra = secili();
    turUlkeSec(3); r.acikSonra = secili();
    turSekmesi('pasaport');
    const gorunur = (id) => getComputedStyle(document.getElementById(id)).display !== 'none';
    r.pasaport = { gorunur: gorunur('tur-pasaport'), liste: gorunur('tur-liste'), damga: document.querySelectorAll('#tur-pasaport .damga:not(.bos)').length,
      bos: document.querySelectorAll('#tur-pasaport .damga.bos').length };
    turSekmesi('rota');
    r.rotaGeri = gorunur('tur-liste') && !gorunur('tur-pasaport');
    return r;
  });
  // TAK4: küçük resimler boşta, toBlob ile üretilir (açılış eşzamanlı PNG kodlamasıyla ~0,5 sn donuyordu): kart önce yer tutucu,
  // resim gelince <img> olur. Açılış süresi ve resmin gelişi ayrı ölçülür.
  e.trResim = await p.evaluate(async () => {
    openDunyaTuru(); turUlkeSec(1);
    const kart1 = () => document.querySelector('#tur-secili[data-sira="1"]');
    for (let i = 0; i < 200; i++) { const im = kart1() && kart1().querySelector('img.tur-resim'); if (im && im.src) return im.src; await new Promise((r) => setTimeout(r, 50)); }
    return 'yok: ' + ((kart1() && kart1().innerHTML.slice(0, 200)) || document.querySelectorAll('.tur-kart').length);
  });
  e.acilisMs = await p.evaluate(() => { goToMenu(); const t = performance.now(); openDunyaTuru(); return performance.now() - t; });
  sina('ana menüde 🌍 Dünya Turu düğmesi Online Oyna\'nın üstünde', () => { assert.ok(e.turDugme >= 0 && e.turDugme < e.online, `${e.turDugme} / ${e.online}`); });
  sina('Dünya Turu ekranı: 51 ülke + 1 Yakında kartı (2 damgalı, 5 açık, 44 kilitli), dünya haritası, sayaç 🛂 2/51', () => {
    assert.ok(e.aktif);
    for (const [ad, v, bek] of [['sayi', e.sayi, 51], ['yakinda', e.yakinda, 1], ['damgali', e.damgali, 2], ['acik', e.acik, 5], ['kilitli', e.kilitli, 44]])
      assert.equal(v, bek, `${ad}=${v} (beklenen ${bek}); sayaç ${e.sayac}, durum ${JSON.stringify(e.durum)}`);
    assert.ok(e.harita[0] >= 250 && e.harita[1] >= 150, `harita tuvali ${e.harita}`);
    assert.equal(e.sayac, '🛂 2/51', `sayaç ${e.sayac}`);
    // Durum simgesi artık metin değil, kart sınıfıyla (damgalı/açık/kilitli) belirlenir
    assert.deepEqual(e.durum, ['damgali', 'acik', 'kilitli'], JSON.stringify(e.durum));
  });
  sina('kartlarda ad <bdi> içinde, ressamı olan ülkede küçük resim, dokunma hedefi ≥ 44 px', () => {
    assert.equal(e.ad, 'Fransa'); assert.ok(/^(blob:|data:image\/png)/.test(e.trResim), 'resim: ' + String(e.trResim).slice(0, 160)); assert.ok(e.acilisMs < 120, `açılış ${e.acilisMs} ms`); assert.ok(e.enKisa >= 44, String(e.enKisa));
  });
  sina('varsayılan seçili kart en ileri açık ülke (7); kilitli kart seçilmez, açık kart seçilir', () => {
    assert.deepEqual(e.ilkSecili, [7]); assert.deepEqual(e.kilitliSonra, [7]); assert.deepEqual(e.acikSonra, [3]);
  });
  sina('pasaport: 51 yuva (2 damga, 49 soluk boş çerçeve); sekmeler arası geçiş', () => {
    assert.deepEqual(e.pasaport, { gorunur: true, liste: false, damga: 2, bos: 49 }); assert.ok(e.rotaGeri);
  });

  // --- 3b) "Yakında" önizlemesi: oynanamayan kart, modal, tur bitince banner, yer tutucu/resim ---
  const yak = await kopya(p, () => {
    const gorunur = (id) => getComputedStyle(document.getElementById(id)).display !== 'none';
    const png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';
    save.dunyaTuru = { acik: 7, damgalar: {}, bitti: 0 }; persistSave();
    delete GORSEL['yakinda-pamukkale'];
    openDunyaTuru();
    const kart = document.querySelector('#tur-yakinda-kart .tur-kart.yakinda');
    const r = {
      var: !!kart, ad: kart.querySelector('bdi').textContent, alt: kart.querySelector('img') ? kart.querySelector('img').getAttribute('alt') : null,
      yukseklik: kart.getBoundingClientRect().height, aria: kart.getAttribute('aria-label'), img: !!kart.querySelector('img'),
      bos: !!kart.querySelector('.tur-resim.bos'), siraYok: !kart.dataset.sira, banner: gorunur('tur-yakinda-banner'),
    };
    const level = game.level, running = game.running;
    kart.click();
    r.acik = { perde: gorunur('tur-yakinda-perde'), baslik: document.querySelector('#tur-yakinda-perde .tur-yakinda-baslik')?.textContent,
      aciklama: document.querySelector('#tur-yakinda-perde .tur-yakinda-aciklama')?.textContent,
      buyukBos: !!document.querySelector('#tur-yakinda-perde .tur-yakinda-buyuk.bos') };
    r.oyun = game.level === level && game.running === running;
    turYakindaKapat();
    r.kapali = !gorunur('tur-yakinda-perde');
    save.dunyaTuru = { acik: 7, damgalar: {}, bitti: Date.now() }; persistSave();
    openDunyaTuru();
    r.bannerBitti = gorunur('tur-yakinda-banner');
    r.bannerMetin = document.getElementById('tur-yakinda-banner').textContent;
    GORSEL['yakinda-pamukkale'] = { complete: true, naturalWidth: 1, src: png };
    save.dunyaTuru.bitti = 0; openDunyaTuru(); // DHS1: tur bitince kart yerine üstteki banner görünür
    r.resimSrc = (document.querySelector('#tur-yakinda-kart .tur-kart.yakinda img') || {}).src;
    r.resimAlt = (document.querySelector('#tur-yakinda-kart .tur-kart.yakinda img') || {}).getAttribute?.('alt') ?? null;
    save.dunyaTuru.bitti = Date.now(); openDunyaTuru();
    r.bannerResim = !!document.querySelector('#tur-yakinda-banner img');
    delete GORSEL['yakinda-pamukkale'];
    return r;
  });
  sina('rota listesinde oynanamayan "🔜 Yakında: Pamukkale" kartı; alt="", aria-label, ≥44 px', () => {
    assert.ok(yak.var && yak.siraYok); assert.equal(yak.ad, 'Yakında: Pamukkale');
    assert.equal(yak.alt, null); assert.equal(yak.aria, 'Yakında: Pamukkale'); assert.ok(yak.yukseklik >= 44, String(yak.yukseklik));
    assert.equal(yak.img, false); assert.ok(yak.bos); assert.equal(yak.banner, false);
  });
  sina('karta dokunmak oyunu başlatmaz; modal başlık+açıklama ile açılır, Kapat gizler', () => {
    assert.ok(yak.oyun);
    assert.deepEqual(yak.acik, { perde: true, baslik: 'Yakında: Pamukkale', aciklama: 'Bembeyaz traverten havuzları ve turkuaz sular', buyukBos: true });
    assert.ok(yak.kapali);
  });
  sina('tur bitince rota sekmesinin üstünde banner görünür', () => {
    assert.ok(yak.bannerBitti); assert.match(yak.bannerMetin, /Turu bitirdin! Sıradaki dünya yakında:/);
    assert.match(yak.bannerMetin, /Yakında: Pamukkale/);
  });
  sina('GORSEL "yakinda-pamukkale" varsa kart ve banner resmi kullanır', () => {
    assert.match(yak.resimSrc, /^data:image\/png/); assert.ok(yak.bannerResim); assert.equal(yak.resimAlt, '');
  });

  // Arapça 340 px: yatay taşma yok, kart hedefi korunur
  const par = await sayfaAc('ar', 340);
  const rtl = await kopya(par, () => {
    save.dunyaTuru = { acik: 51, damgalar: {}, bitti: Date.now() }; persistSave();
    openDunyaTuru();
    const liste = document.getElementById('tur-liste'), bnr = document.getElementById('tur-yakinda-banner');
    return { dir: document.documentElement.dir, listeTasma: liste.scrollWidth - liste.clientWidth,
      govde: document.documentElement.scrollWidth - window.innerWidth, bannerTasma: bnr.scrollWidth - bnr.clientWidth,
      kart: (save.dunyaTuru.bitti = 0, openDunyaTuru(), document.querySelector('#tur-yakinda-kart .tur-kart.yakinda').getBoundingClientRect().height) };
  });
  await par.close();
  sina('Arapça 340 px: RTL, yatay taşma yok, "Yakında" kartı ≥ 44 px', () => {
    assert.equal(rtl.dir, 'rtl'); assert.ok(rtl.listeTasma <= 1, String(rtl.listeTasma));
    assert.ok(rtl.govde <= 1, String(rtl.govde)); assert.ok(rtl.bannerTasma <= 1, String(rtl.bannerTasma)); assert.ok(rtl.kart >= 44);
  });

  // --- 4) Ülke bitince: damga, uçak geçişi, sıradaki ülke ---
  const g1 = await kopya(p, () => {
    window._asil = { pgsBolum, submitOnlineScore, pgsOyunBitti, reklamOyunBitti, damgaBas, nextLevel };
    window._sahte = { pgsBolum: 0, submit: 0, pgsBitti: 0, reklam: [] };
    window.pgsBolum = () => { _sahte.pgsBolum++; };
    window.submitOnlineScore = () => { _sahte.submit++; };
    window.pgsOyunBitti = () => { _sahte.pgsBitti++; };
    window.reklamOyunBitti = (b) => { _sahte.reklam.push(b); };
    save.dunyaTuru = { acik: 7, damgalar: { TR: 1, UA: 1 }, bitti: 0 }; save.elmas = 10; persistSave();
    turUlkeSec(6); dunyaTuruBaslat(); game.player.invuln = 1e9;
    const r = { tur: game.dunyaTuru, level: game.level, tanitim: document.getElementById('toast').textContent };
    game.bossDefeated = true; game.ghosts = [];
    return r;
  });
  const perdeler = () => kopya(p, () => ({ damga: document.getElementById('tur-damga').classList.contains('active'), gecis: document.getElementById('tur-gecis').classList.contains('active') }));
  // Ülke bittiği ilk karede damga basılır (ilk kare yüklü makinede geç gelebilir: sabit süre değil, damga beklenir)
  await p.waitForFunction(() => typeof save.dunyaTuru.damgalar.FR === 'number', null, { timeout: 5000, polling: 20 });
  const g2 = await kopya(p, () => ({ fr: typeof save.dunyaTuru.damgalar.FR === 'number', elmas: save.elmas, level: game.level, toast: document.getElementById('toast').textContent }));
  const g2p = await perdeler();
  // ULK2: her ülkenin kutlama kartı var; kart TUR_KART_MS (2,8 sn) açık kalır, sonra uçak
  await p.waitForTimeout(3000);
  const g3p = await perdeler();
  await p.waitForTimeout(1600);
  const g4 = await kopya(p, () => ({ level: game.level, tema: getTheme().name, toast: document.getElementById('toast').textContent, pgsBolum: _sahte.pgsBolum, acik: save.dunyaTuru.acik }));
  const g4p = await perdeler();
  sina('▶ Başla seçili ülkeden Dünya Turu açar; girişte tanıtım satırı', () => {
    assert.deepEqual(g1, { tur: true, level: 6, tanitim: '✈️ 6. Fransa — Eyfel Kulesi ve lavanta tarlası' });
  });
  sina('ülke bitince damga: FR damgası, +3 💎, bildirim, damga perdesi', () => {
    assert.ok(g2.fr); assert.equal(g2.elmas, 14); assert.equal(g2.level, 6); // TOD1: +3 damga +1 harita
    assert.equal(g2.toast, '🛂 Fransa damgası! +220 💰 +4 💎'); assert.deepEqual(g2p, { damga: true, gecis: false });
  });
  sina('kutlama kartından (2,8 sn) sonra uçak geçişi perdesi', () => { assert.deepEqual(g3p, { damga: false, gecis: true }); });
  sina('~4,6 sn sonra sıradaki ülke: bölüm 7 İtalya, tanıtım bildirimi, perdeler gizli, pgsBolum yok', () => {
    assert.deepEqual(g4, { level: 7, tema: 'İtalya', toast: '✈️ 7. İtalya — Kolezyum ve gondollu kanal iskelesi', pgsBolum: 0, acik: 7 });
    assert.deepEqual(g4p, { damga: false, gecis: false });
  });

  // --- 5) Yenilgi: skor listelerine ve rekora yazılmaz; tamamlanma ödülü bu oyunda geçilen ülke başına 50; Tekrar Oyna ---
  const y = await kopya(p, () => {
    const lb = JSON.stringify(loadLeaderboard()), hl = save.highestLevel;
    game.runPara = 0; game.runElmas = 0; game.runZumrut = 0;
    endGame(false);
    const r = { lb: lb === JSON.stringify(loadLeaderboard()), hlOnce: hl, hlSonra: save.highestLevel, submit: _sahte.submit, pgsBitti: _sahte.pgsBitti,
      acik: save.dunyaTuru.acik, sira: document.getElementById('gameover-rank').textContent, para: (document.getElementById('final-para').dataset.son ?? document.getElementById('final-para').textContent),
      reklam: _sahte.reklam.slice(-1)[0] };
    tekrarOyna();
    r.tekrar = { level: game.level, tur: game.dunyaTuru, running: game.running };
    return r;
  });
  sina('yenilgi: Şampiyonlar, buluta skor ve Play Games yok; highestLevel aynı; sıra satırı boş', () => {
    assert.ok(y.lb); assert.equal(y.hlSonra, y.hlOnce); assert.ok(y.hlOnce < 7, `highestLevel ${y.hlOnce}`);
    assert.equal(y.submit, 0); assert.equal(y.pgsBitti, 0); assert.equal(y.sira, '');
  });
  sina('yenilgi: ulaşılan ülke açık kalır; tamamlanma ödülü geçilen 1 ülke × 50; reklam kutlamasız', () => {
    assert.ok(y.acik >= 7); assert.equal(y.para, '50'); assert.equal(y.reklam && y.reklam.kutlama, false);
  });
  sina('🔁 Tekrar Oyna Dünya Turu\'nu kalınan ülkeden açar', () => { assert.deepEqual(y.tekrar, { level: 7, tur: true, running: true }); });

  // --- 6) 51. ülke: dünya turu tamamlandı ---
  await kopya(p, () => {
    endGame(false);
    save.dunyaTuru = { acik: 51, damgalar: {}, bitti: 0 }; _sahte.reklam = [];
    startGame({ tur: true, ulke: 51 }); game.player.invuln = 1e9; game.bossDefeated = true; game.ghosts = [];
  });
  await p.waitForFunction(() => typeof save.dunyaTuru.damgalar.AR === 'number', null, { timeout: 5000, polling: 20 });
  await p.waitForTimeout(3200); // ULK2: kutlama kartı 2,8 sn
  const s = await kopya(p, () => {
    const r = { ar: typeof save.dunyaTuru.damgalar.AR === 'number', bitti: save.dunyaTuru.bitti, baslik: document.getElementById('gameover-title').textContent,
      reklam: _sahte.reklam.map((b) => b.kutlama), turBitti: game.turBitti, running: game.running,
      perde: [...document.querySelectorAll('.tur-perde')].some((x) => x.classList.contains('active')) };
    tekrarOyna();
    r.tekrarEkran = document.getElementById('screen-dunya-turu').classList.contains('active');
    return r;
  });
  sina('51. ülke bitince: AR damgası, bitti zamanı, "🌍 Dünya turu tamamlandı!", reklam kutlamalı', () => {
    assert.ok(s.ar); assert.ok(s.bitti > 0); assert.equal(s.baslik, '🌍 Dünya turu tamamlandı!');
    assert.deepEqual(s.reklam, [true]); assert.equal(s.turBitti, true); assert.equal(s.running, false); assert.equal(s.perde, false);
  });
  sina('tur bittikten sonra 🔁 Tekrar Oyna Dünya Turu ekranını açar', () => { assert.ok(s.tekrarEkran); });

  // --- 7) Review Focus 4: geçiş sırasında yenilgi ve hızlı yeniden başlatma; çift tetikleme ---
  await kopya(p, () => {
    save.dunyaTuru = { acik: 7, damgalar: {}, bitti: 0 }; save.elmas = 10;
    startGame({ tur: true, ulke: 6 }); game.player.invuln = 1e9; game.bossDefeated = true; game.ghosts = [];
  });
  await p.waitForFunction(() => typeof save.dunyaTuru.damgalar.FR === 'number', null, { timeout: 5000, polling: 20 });
  await p.waitForTimeout(500);
  await kopya(p, () => { game.runElmas = 0; endGame(false); tekrarOyna(); game.player.invuln = 1e9; });
  await p.waitForTimeout(1800);
  const rf1 = await perdeler();
  await p.waitForTimeout(2200);
  const rf2 = await kopya(p, () => ({ level: game.level, running: game.running, elmas: save.elmas, fr: typeof save.dunyaTuru.damgalar.FR === 'number' }));
  const rf2p = await perdeler();
  sina('geçiş sırasında yenilgi + Tekrar Oyna: eski geçiş iptal, yeni oyun 6\'da kalır, perde yok, tek damga', () => {
    assert.deepEqual(rf1, { damga: false, gecis: false }); assert.deepEqual(rf2p, { damga: false, gecis: false });
    assert.deepEqual(rf2, { level: 6, running: true, elmas: 14, fr: true }); // TOD1: +3 damga +1 harita (FR 6. ülke)
  });
  // Review Focus 4'ün duraklatma dalı (3.14.1): damga ya da uçak sırasında duraklatılan oyunda geçiş ilerlemez (bölüm
  // duraklatma ekranının arkasında değişmez); devam edince sürer
  const duraklat = (asama) => kopya(p, async (asama) => {
    const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
    endGame(false);
    save.dunyaTuru = { acik: 7, damgalar: {}, bitti: 0 };
    startGame({ tur: true, ulke: 6 }); game.player.invuln = 1e9;
    turUlkesiBitti();
    await bekle(asama === 'ucak' ? TUR_KART_MS + 300 : 300);
    const perde = document.getElementById(asama === 'ucak' ? 'tur-gecis' : 'tur-damga').classList.contains('active');
    pauseGame();
    await bekle(TUR_KART_MS + TUR_UCAK_MS + 600);
    const durakta = game.level;
    resumeGame();
    await bekle(TUR_KART_MS + TUR_UCAK_MS + 600);
    const r = { perde, durakta, devamda: game.level };
    endGame(false);
    return r;
  }, asama);
  const dDamga = await duraklat('damga'), dUcak = await duraklat('ucak');
  sina('damga sırasında duraklatma: geçiş durur (bölüm 6), devamda 7. ülke', () => { assert.deepEqual(dDamga, { perde: true, durakta: 6, devamda: 7 }); });
  sina('uçak sırasında duraklatma: bölüm duraklatma ekranının arkasında değişmez (6), devamda 7. ülke', () => {
    assert.deepEqual(dUcak, { perde: true, durakta: 6, devamda: 7 });
  });

  await kopya(p, () => {
    endGame(false);
    save.dunyaTuru = { acik: 7, damgalar: {}, bitti: 0 };
    startGame({ tur: true, ulke: 6 }); game.player.invuln = 1e9;
    window._sayac = { damga: 0, sonraki: 0 };
    window.damgaBas = (kod) => { _sayac.damga++; return _asil.damgaBas(kod); };
    window.nextLevel = () => { _sayac.sonraki++; return _asil.nextLevel(); };
    turUlkesiBitti(); turUlkesiBitti();
  });
  await p.waitForTimeout(4700); // kart 2,8 sn + uçak 1,5 sn
  const ik = await kopya(p, () => {
    const r = { ..._sayac, level: game.level };
    window.damgaBas = _asil.damgaBas; window.nextLevel = _asil.nextLevel;
    return r;
  });
  sina('turUlkesiBitti iki kez: tek damga, tek nextLevel', () => { assert.deepEqual(ik, { damga: 1, sonraki: 1, level: 7 }); });

  // --- 8) Boss duyurusu ve istemcinin bölüm bildirimi ---
  const bo = await kopya(p, () => {
    endGame(false);
    startGame({ tur: true, ulke: 6 }); game.player.invuln = 1e9;
    spawnBoss();
    const tur = document.getElementById('toast').textContent;
    clientApplyLevel(7);
    const istemci = document.getElementById('toast').textContent;
    endGame(false);
    startGame(); game.player.invuln = 1e9; spawnBoss();
    const normal = document.getElementById('toast').textContent;
    endGame(false);
    return { tur, istemci, normal };
  });
  sina('Dünya Turu bossu: "👻 Bereli hayalet geldi!"; normal oyunda bugünkü duyuru', () => {
    assert.equal(bo.tur, '👻 Bereli hayalet geldi!'); assert.equal(bo.normal, '👑 BÖLÜM 1 BOSS!');
  });
  sina('istemcinin bölüm bildirimi Dünya Turu\'nda tanıtım satırı', () => { assert.equal(bo.istemci, '✈️ 7. İtalya — Kolezyum ve gondollu kanal iskelesi'); });
  await kopya(p, () => Object.assign(window, _asil));

  // --- 9) Çevrimiçi istemci (ağsız; durumGeldi doğrudan): ortadan katılma, karışık sürüm, oda ülkesi, müzik ---
  const ist = await kopya(p, async () => {
    const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
    audio.init();
    save.dunyaTuru = { acik: 1, damgalar: {}, bitti: 0 }; persistSave();
    const bos = (lvl) => ({ lvl, g: [], e: [], p: [], bd: 0, bt: 0, lt: 0 });
    const damgalar = () => Object.keys(save.dunyaTuru.damgalar).sort();
    let tamam = 0; const _toast = window.showToast;
    window.showToast = (m) => { if (String(m).includes('Dünya turu tamamlandı')) tamam++; return _toast(m); };
    startGame({ tur: true, ulke: 3 }); game.player.invuln = 1e9;          // oda 3. ülkede kurulmuş, kurucu 7'ye gelmiş
    online.mode = 'client'; online.turSonUlke = null;
    durumGeldi(bos(7));
    const ilk = { level: game.level, damgalar: damgalar() };
    durumGeldi(bos(8));
    const ikinci = { level: game.level, damgalar: damgalar() };
    let muzik = null;
    for (let i = 0; i < 40 && !(muzik && muzik.kod); i++) { await bekle(100); muzik = muzikDurumu(); }
    for (const lvl of [51, 52, 53, 54]) durumGeldi(bos(lvl));
    const karisik = { level: game.level, ulke: turUlkesi().kod, ar: !!save.dunyaTuru.damgalar.AR, damgalar: damgalar(), tamam };
    window.showToast = _toast;
    online.mode = null;
    const para = save.para; endGame(false); karisik.odul = save.para - para; turMuzigiSondur(0);
    return { ilk, ikinci, muzik: muzik && muzik.kod, karisik, oda: [turOdaUlkesi({ tur: true, level: 999 }), turOdaUlkesi({ tur: true, level: 3 }), turOdaUlkesi({ level: 3 }), turOdaUlkesi(null)].map((u) => u && u.kod) };
  });
  sina('ortadan katılma: ilk durumda (7) damga yok; 8 gelince yalnız 7. ülkenin (IT) damgası', () => {
    assert.deepEqual(ist.ilk, { level: 7, damgalar: [] }); assert.deepEqual(ist.ikinci, { level: 8, damgalar: ['IT'] });
  });
  sina('yeni ülke uygulanınca ülkenin müziği çalar (ES)', () => { assert.equal(ist.muzik, 'ES'); });
  // Bölüm haritanın tohumudur: eski sürümlü kurucu 52, 53… bölümü oynarken istemci de aynı bölümde kalır (aynı harita;
  // 3.14.1, 51'de kalınca duvarlar ayrışıyordu); ülke, tema ve engeller AR, ödül 51. ülkede sınırlı (7–51 = 45 ülke)
  sina('karışık sürüm: 51, 52, 53, 54 → AR damgası bir kez, "tamamlandı" bir kez, bölüm kurucuyla (54), ülke AR, ödül 45 ülke', () => {
    assert.deepEqual(ist.karisik, { level: 54, ulke: 'AR', ar: true, damgalar: ['AR', 'IT'], tamam: 1, odul: 45 * 50 });
  });
  sina('turOdaUlkesi: level 999 → AR, 3 → PL; tur alanı olmayan oda ve boş oda → null', () => { assert.deepEqual(ist.oda, ['AR', 'PL', null, null]); });

  // İstemcide geçiş (3.14.1): kurucu ülkeyi bitirince (st.lt 0 → 1) istemci de damgayı basar, 1,8 sn sonra uçak ve
  // sıradaki ülkenin müziği; bölüm kurucunun durumuyla değişir, damga ve müzik ikinci kez başlamaz
  const gecis = await kopya(p, async () => {
    const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
    audio.init();
    save.dunyaTuru = { acik: 7, damgalar: {}, bitti: 0 }; persistSave();
    const bos = (lvl, lt = 0) => ({ lvl, g: [], e: [], p: [], bd: lt, bt: 0, lt });
    const damgaToast = [], caldi = [], _t = window.showToast, _b = window.turMuzigiBaslat;
    window.showToast = (m) => { if (String(m).includes('damgası')) damgaToast.push(String(m)); return _t(m); };
    window.turMuzigiBaslat = (kod, o) => { caldi.push(kod); return _b(kod, o); };
    startGame({ tur: true, ulke: 7 }); game.player.invuln = 1e9;
    online.mode = 'client'; online.turSonUlke = null;
    durumGeldi(bos(7));
    caldi.length = 0;
    durumGeldi(bos(7, 1));
    const damgada = { perde: document.getElementById('tur-damga').classList.contains('active'), damgalar: Object.keys(save.dunyaTuru.damgalar) };
    await bekle(TUR_KART_MS + 300);
    const ucakta = { perde: document.getElementById('tur-gecis').classList.contains('active'), muzik: muzik.kod };
    durumGeldi(bos(8));
    await bekle(300);
    const sonra = { level: game.level, damgaToast: damgaToast.length, caldi: [...caldi] };
    // Geçişin ortasında kurucu ayrılır, bu istemci host olur: tur takılmaz, sıradaki ülkeye geçer, damga tekrarlanmaz
    durumGeldi(bos(8, 1));
    hostOl(); game.bossDefeated = true; game.ghosts = [];
    const hostBas = performance.now();
    while (game.level === 8 && performance.now() - hostBas < 8000) await bekle(100);
    const hostta = { level: game.level, damgaToast: damgaToast.length, damgalar: Object.keys(save.dunyaTuru.damgalar).sort() };
    window.showToast = _t; window.turMuzigiBaslat = _b;
    online.mode = null; endGame(false); turMuzigiSondur(0);
    return { damgada, ucakta, sonra, hostta };
  });
  sina('istemcide geçiş: lt 0→1 damga (IT), 1,8 sn sonra uçak ve ES müziği; 8 gelince damga ve müzik tekrarlanmaz', () => {
    assert.deepEqual(gecis, {
      damgada: { perde: true, damgalar: ['IT'] },
      ucakta: { perde: true, muzik: 'ES' },
      sonra: { level: 8, damgaToast: 1, caldi: ['ES'] },
      hostta: { level: 9, damgaToast: 2, damgalar: ['ES', 'IT'] },
    }, JSON.stringify(gecis));
  });

  // Ortadan katılma, oyunun kendi yolundan (startMpGameClient): oda 3. ülkede (PL) kurulmuş, kurucu 7'de (IT). Ek spec §3:
  // ortadan katılana teaser çalınmaz; Görev 6: geçilmeyen ülkenin ödülü yok (son inceleme bulgusu)
  const orta = await kopya(p, async () => {
    const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
    audio.init();
    save.dunyaTuru = { acik: 1, damgalar: {}, bitti: 0 }; persistSave();
    const caldi = [], tanitim = [], _b = window.turMuzigiBaslat, _t = window.showToast;
    window.turMuzigiBaslat = (kod, o = {}) => { caldi.push(kod + (o.giris === false ? ' teaser\'sız' : ' teaser\'lı')); return _b(kod, o); };
    window.showToast = (m) => { if (String(m).startsWith('✈️')) tanitim.push(String(m).split(' — ')[0]); return _t(m); };
    online.roomId = 'DENEME'; online.isHost = false; online.uid = 'ben';
    online.cachedRoom = { tur: true, level: 3, status: 'playing', hostUid: 'kurucu', players: {} };
    online.ortadanKatildi = true;
    startMpGameClient(); game.player.invuln = 1e9;
    durumGeldi({ lvl: 7, g: [], e: [], p: [], bd: 0, bt: 0, lt: 0 });
    await bekle(300);
    stopMpSync(); online.mode = null; online.roomId = null; online.cachedRoom = null; online.uid = null;
    const para = save.para;
    oyunSonu(false, false, true);
    const odul = save.para - para;
    window.turMuzigiBaslat = _b; window.showToast = _t;
    turMuzigiSondur(0); document.getElementById('screen-gameover').classList.remove('active');
    return { caldi, tanitim, odul };
  });
  sina('ortadan katılan (oda PL, kurucu IT): yalnız IT döngüsü teaser\'sız, yalnız İtalya tanıtımı, ülke geçmeden ödül 0', () => {
    assert.deepEqual(orta, { caldi: ['IT teaser\'sız'], tanitim: ['✈️ 7. İtalya'], odul: 0 }, JSON.stringify(orta));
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
