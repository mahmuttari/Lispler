// Hayalet Avcıları SLS1: her silahın kendi atış sesi (en az 10 sürüm), ortak "vurj" katmanı yok, art arda aynı sürüm yok.
// Kök neden (5 Aralık 2026): 12 karakterin ana silahı ve 3 efsane silah ortak "fire" kümesini çalıyordu (hışırtılı/tıslamalı sürümler),
// "yildiz" silahı altın-yıldız toplama sesine yönleniyordu, fireBazuka'nın 3-10. sürümleri timsah sıçraması istemiyle üretilmişti.
// Çalıştırma: node test/sls1.test.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const WWW = path.join(KOK, 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.m4a': 'audio/mp4' };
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
const oku = (f) => fs.readFileSync(path.join(WWW, f), 'utf8');

// Atış kaynakları: anahtar (karakter ya da envanter silahı) → ses kümesi adı
const KARAKTER = { kinkin: 'fireKinkin', veryi: 'fireVeryi', kornet: 'fireKornet', mark: 'fireMark', kent: 'fireKent', ponko: 'firePonko', gul: 'fireGul', rani: 'fireRani', beti: 'fireBeti', fanatik: 'fireFanatik', silsen: 'fireSilsen', sercin: 'fireSercin' };
const ENVANTER = { baloncuk: 'fireBaloncuk', lazer: 'fireLazer', yesil: 'fireYesil', pompali: 'firePompali', bazuka: 'fireBazuka', yildiz: 'fireYildiz', ejder: 'fireEjder', gokkusagi: 'fireGokkusagi' };
const KUMELER = [...new Set([...Object.values(KARAKTER), ...Object.values(ENVANTER)])];

// ---------------- (a) dosyalar ve ölçümler ----------------
const kayit = JSON.parse(fs.readFileSync(path.join(KOK, 'araclar', 'sfx-oyun-kayit.json'), 'utf8'));
sina(`20 silah kümesinin her birinde en az 10 sürüm; dosya var, 1,2-12 KB; istemler birbirinden farklı`, () => {
  assert.equal(KUMELER.length, 20);
  for (const ad of KUMELER) {
    const e = kayit.sesler[ad];
    assert.ok(e && e.surum_sayisi >= 10, `${ad}: kayıtta ${e && e.surum_sayisi}`);
    for (let n = 1; n <= e.surum_sayisi; n++) {
      const f = path.join(WWW, 'sfx', 'oyun', `${ad}-${n}.m4a`);
      assert.ok(fs.existsSync(f), `dosya yok: ${ad}-${n}`);
      const bt = fs.statSync(f).size;
      assert.ok(bt >= 1200 && bt <= 12 * 1024, `${ad}-${n}: ${bt} bayt`);
    }
    const ist = e.surumler.map((s) => s.istem);
    assert.equal(new Set(ist).size, ist.length, `${ad}: tekrarlı istem`);
  }
});
sina('süre 0,15-0,70 sn (kısa; sık ateşte yormaz); tepe 0,30-0,85; rms −26 ile −11 dB arası, küme ortalaması −21..−14 (düzey eşit)', () => {
  for (const ad of KUMELER) kayit.sesler[ad].surumler.forEach((s, i) => {
    const o = s.olcum, G = `${ad}-${i + 1} ${JSON.stringify(o)}`;
    assert.ok(o, 'ölçüm yok ' + G);
    assert.ok(o.sure >= 0.15 && o.sure <= 0.70, 'süre ' + G);
    assert.ok(o.tepe >= 0.30 && o.tepe <= 0.85, 'tepe ' + G);
    assert.ok(o.rms_db >= -26 && o.rms_db <= -11, 'rms ' + G);
  });
  for (const ad of KUMELER) { const r = kayit.sesler[ad].surumler.map((s) => s.olcum.rms_db); const ort = r.reduce((x, y) => x + y, 0) / r.length; assert.ok(ort >= -21 && ort <= -14, `${ad} rms ortalaması ${ort.toFixed(1)}`); }
});
sina('tıslamalı/hışırtılı/tiz sürüm yok: spektral düzlük ≤ 0,50, ağırlık merkezi ≤ 4,2 kHz, baskın ≤ 6,5 kHz', () => {
  for (const ad of KUMELER) kayit.sesler[ad].surumler.forEach((s, i) => {
    const o = s.olcum, G = `${ad}-${i + 1} ${JSON.stringify(o)}`;
    assert.ok(o.duzluk != null && o.merkez_hz != null, 'düzlük/merkez ölçümü yok ' + G);
    assert.ok(o.duzluk <= 0.50, 'düzlük ' + G);
    assert.ok(o.merkez_hz <= 4200, 'merkez ' + G);
    assert.ok(o.baskin_hz <= 6500, 'baskın ' + G);
  });
});
sina('her kümenin 10 sürümü gerçekten farklı tonda: ağırlık merkezi ya da düzlük açısından en az 5 ayrı öbek', () => {
  for (const ad of KUMELER) {
    const oz = kayit.sesler[ad].surumler.map((s) => s.olcum);
    const oben = new Set(oz.map((o) => `${Math.round(Math.log2(Math.max(o.merkez_hz, 60)) * 3)}|${o.duzluk > 0.2 ? 1 : 0}`));
    assert.ok(oben.size >= 5, `${ad}: ${oben.size} öbek`);
  }
});

// ---------------- (b) kaynak denetimi ----------------
const ss = oku('ses-sentez.js'), gj = oku('game.js');
const blok = (ad) => { const i = ss.indexOf('const ' + ad + ' = '); return ss.slice(i, ss.indexOf('};', i) + 2); };
const degerlendir = (ad) => new Function('return ' + blok(ad).replace(/^const \w+ = /, '').replace(/;$/, ''))();
const SECIM = degerlendir('SES_SECIM'), BOSLUK = degerlendir('BOSLUK'), MAKS = degerlendir('MAKS_AYNI'), PERDE = degerlendir('PERDE'), HACIM = degerlendir('SES_HACIM');
sina('ortak "fire" kümesi yalnız yumuşak 3 sürüme indi (hışırtılı sürümler çalmaz)', () => {
  assert.deepEqual(SECIM.fire, [3, 4, 8]);
});
sina('game.js atışta mermiyle aynı silahın anahtarını verir (SLS2: game.player.gun, yoksa karakter; ortak sese düşmez)', () => {
  assert.ok(/audio\.fire\(game\.player\.gun \|\| game\.player\.charKey\)/.test(gj));
  assert.ok(!/else audio\.fire\(\);\s*\n\s*if \(sup/.test(gj));
});
sina('ses-sentez.js: 12 karakter + 8 envanter silahı kendi kümesine eşlenir; efsane silahlar da; tembel yükleme var', () => {
  for (const [k, v] of Object.entries({ ...KARAKTER, ...ENVANTER })) assert.ok(new RegExp(`\\b${k}: "${v}"`).test(ss), `${k} → ${v}`);
  assert.ok(/audio\.silahHazirla = /.test(ss) && /SES_DOSYALARI\.d = /.test(ss));
  assert.ok(/FIRE_VARYANT\[gunKey\] \|\| \(SES_TARIFLERI\[gunKey\]/.test(ss), 'eşleme önce gelmeli (yildiz altın sesine düşüyordu)');
});
sina('BOSLUK (45 ms, fire*) ve MAKS_AYNI sınırı bütün silah kümelerinde var; perde ±%8-12', () => {
  assert.ok(/ad\.indexOf\("fire"\) === 0 \? 45/.test(ss));
  for (const ad of KUMELER) {
    assert.ok(MAKS[ad] >= 3 && MAKS[ad] <= 6, `MAKS_AYNI ${ad}`);
    assert.ok(PERDE[ad] && PERDE[ad][1] - PERDE[ad][0] <= 0.25, `PERDE ${ad}`);
    assert.ok(HACIM[ad] >= 0.4 && HACIM[ad] <= 0.6, `SES_HACIM ${ad}`);
  }
});
sina('Math.random oyun mantığına eklenmedi (silah sesi eşlemesi ve yükleme rastgelelik kullanmaz)', () => {
  assert.ok(!/Math\.random/.test(blok('FIRE_VARYANT')));
});

// ---------------- (c) gerçek atış: her silah kendi kümesinden çalar ----------------
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--autoplay-policy=no-user-gesture-required'] });
const hatalar = [];
try {
  const p = await b.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 1 });
  p.on('pageerror', (e) => hatalar.push(e.stack || e.message));
  await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof audio.silahHazirla === 'function');
  await p.evaluate(() => startGame({}));
  await p.waitForFunction(() => game && game.player, null, { timeout: 20000 });
  await p.evaluate(() => audio.init());
  await p.waitForFunction(() => audio.sesHazirSayisi() === window.SES_ADLARI.length, null, { timeout: 90000 });

  // tembel yükleme: açılışta karakterin silahı yüklenir, öteki karakterlerinki henüz yüklenmemiş olabilir
  const tembel = await p.evaluate(async () => {
    const ilk = game.player.charKey;
    await audio.silahHazirla(ilk);
    return { ilk, secim: (window.SES_SECIM[audio.silahSesAdi(ilk)] || []).length || 10, yuklu: audio.sesDosyaSayisi(audio.silahSesAdi(ilk)), baska: audio.sesDosyaSayisi(audio.silahSesAdi(ilk === 'sercin' ? 'kinkin' : 'sercin')) };
  });
  sina('silah seçilince yalnız o silahın seçili sürümleri yüklenir (SLS2: tutarlı 3-5 sürüm; tembel); diğerleri açılışta yüklenmez', () => {
    assert.equal(tembel.yuklu, tembel.secim, JSON.stringify(tembel));
    assert.equal(tembel.baska, 0, JSON.stringify(tembel));
  });

  const gercek = await p.evaluate(async ({ karakter, envanter }) => {
    game.paused = true; audio.enabled = true;
    const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
    const cagri = [];
    for (const k of Object.keys(audio)) if (typeof audio[k] === 'function' && /^(fire|hAtis|bossAtis|aracAtis|super|hit|kill|pickup)/.test(k)) { const o = audio[k]; audio[k] = function () { cagri.push(k); return o.apply(this, arguments); }; }
    window.superKarar = () => null; // süper atış ayrı ses; bu sınama yalnız normal atış
    const P = game.player; const sonuc = {};
    const kaynaklar = [...Object.entries(karakter).map(([k, v]) => ['', k, v]), ...Object.entries(envanter).map(([k, v]) => [k, 'kinkin', v])];
    for (const [gun, ck, beklenen] of kaynaklar) {
      P.charKey = ck; P.gun = gun; save.equippedGun = gun; save.ownedGuns = save.ownedGuns || {}; if (gun) save.ownedGuns[gun] = true;
      await audio.silahHazirla(gun || ck);
      await bekle(200);
      audio.sesGunlugu = []; cagri.length = 0;
      for (let i = 0; i < 12; i++) {
        await bekle(150);
        game.ghosts = [{ x: P.x + 150, y: P.y, r: 22, speed: 0, hp: 9999, maxHp: 9999, size: 40 }];
        fireProjectile(game.ghosts[0]);
      }
      sonuc[gun || ck] = { beklenen, secim: window.SES_SECIM[beklenen] || Array.from({ length: 10 }, (_, i) => i + 1), log: audio.sesGunlugu.map((x) => ({ ad: x.ad, surum: x.surum, rate: x.rate })), cagri: cagri.slice() };
    }
    return sonuc;
  }, { karakter: KARAKTER, envanter: ENVANTER });

  sina('20 atış kaynağı (12 karakter + 8 envanter silahı) 12 atışta yalnız kendi kümesinden çalar; ortak "fire" bir kez bile çalmaz', () => {
    assert.equal(Object.keys(gercek).length, 20);
    for (const [k, v] of Object.entries(gercek)) {
      assert.ok(v.log.length >= 11, `${k}: ${v.log.length} çalma`);
      for (const x of v.log) assert.equal(x.ad, v.beklenen, `${k}: ${x.ad} çaldı (beklenen ${v.beklenen})`);
      assert.ok(v.cagri.every((c) => c === 'fire'), `${k}: atışta başka ses çağrısı ${v.cagri}`);
    }
  });
  sina('her atışta ElevenLabs dosyası çalar (sentez yedeği değil); bir torbada seçili sürümlerin hepsi gelir, seçilmeyen çalmaz; art arda aynı sürüm yok', () => {
    for (const [k, v] of Object.entries(gercek)) {
      const s = v.log.map((x) => x.surum);
      assert.ok(!s.includes(0), `${k}: sentez çaldı ${s}`);
      const sec = v.secim; // SLS2: yalnız tutarlı alt küme çalar
      assert.ok(new Set(s.slice(0, sec.length)).size === sec.length, `${k}: ilk ${sec.length} atış ${s.slice(0, sec.length)}`);
      assert.ok(s.every((n) => sec.includes(n)), `${k}: seçilmeyen sürüm çaldı ${s} (seçim ${sec})`);
      if (sec.length > 1) for (let i = 1; i < s.length; i++) assert.notEqual(s[i], s[i - 1], `${k}: ${i}. atış aynı sürüm ${s}`); // SLS3: tek sürümde yalnız perde
    }
  });
  sina('art arda iki atışın perdesi de farklı (perde oynaması korunur)', () => {
    // ZRH1: ton yürüyüşünün en küçük adımı (normalize 0,05) silah aralığında [0,92, 1,08] ≈ 0,0074 perde farkı eder; eski > 0,01 eşiği ara sıra kalıyordu
    for (const [k, v] of Object.entries(gercek)) for (let i = 1; i < v.log.length; i++) assert.ok(Math.abs(v.log[i].rate - v.log[i - 1].rate) > 0.005, `${k} ${i}: ${Math.abs(v.log[i].rate - v.log[i - 1].rate).toFixed(4)}`);
  });

  // yoğun ateş: BOSLUK ve MAKS_AYNI sınırı korunur
  const yogun = await p.evaluate(async () => {
    const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
    audio.sesGunlugu = [];
    let en = 0, cagri = 0;
    for (let i = 0; i < 60; i++) { audio.fire('ejder'); cagri++; en = Math.max(en, audio.sesAktif('fireEjder')); await bekle(10); }
    await bekle(800);
    return { en, calan: audio.sesGunlugu.length, cagri };
  });
  sina('yoğun ateşte (60 çağrı / 10 ms) 45 ms ara ve aynı anda en çok 5 ses; üst üste yığılma yok', () => {
    assert.ok(yogun.en <= 5, `aynı anda ${yogun.en}`);
    assert.ok(yogun.calan < yogun.cagri / 2, `çalan ${yogun.calan} / ${yogun.cagri}`);
  });

  // "yildiz" silahı altın-yıldız toplama sesine yönlenmez
  const yildiz = await p.evaluate(() => ({ silah: audio.silahSesAdi('yildiz'), toplama: audio.silahSesAdi('') }));
  sina('"yildiz" silahı fireYildiz çalar (toplama sesi "yildiz" değil); anahtarsız çağrı genel yedeği kullanır', () => {
    assert.equal(yildiz.silah, 'fireYildiz');
    assert.equal(yildiz.toplama, 'fire');
  });
} finally {
  await b.close();
  sunucu.close();
}
sina('sayfa hatası yok', () => assert.deepEqual(hatalar, []));
console.log(sonuclar.join('\n'));
if (sonuclar.some((s) => s.startsWith('✗'))) { console.log('\nBAŞARISIZ'); process.exit(1); }
console.log(`\n${sonuclar.length} sınama geçti`);
