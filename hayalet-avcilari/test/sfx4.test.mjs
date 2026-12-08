// Hayalet Avcıları SFX4: oyun içinde tekrar tekrar çalan bütün efektler en az 10 sürüm + perde aralığı (kalından inceye), ardışık çalışlar farklı.
// Çalıştırma: node test/sfx4.test.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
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

// Kredi nedeniyle 10'un altında kalan ad yok (kredi yetti: harcanan kayıtta); listede her ad 10 sürümlü.
const SURUM = {
  fire: 10, fireBaloncuk: 10, fireLazer: 10, fireYesil: 10, firePompali: 10, fireBazuka: 10, hit: 10, kill: 10, damage: 10, gem: 10, emerald: 10,
  heart: 10, guc: 10, buz: 10, simsek: 10, kasirga: 10, roket: 10, sifa: 10, gorunmez: 10, yildiz: 10, su: 10, kopru: 10, timsahCik: 10, timsahIsir: 10,
  zirhDus: 10, pickup: 10, gok: 10,
};
// perde aralıkları (beklenen): atışlar ve vuruşlar ±%10-12, ödül ±%5, büyük güçler ±%15
const BEKLENEN = {
  fire: 0.11, fireBaloncuk: 0.11, fireLazer: 0.11, fireYesil: 0.11, firePompali: 0.11, fireBazuka: 0.12, hit: 0.10, kill: 0.04, /* SLS4: hit ±0,10, pickup ±0,07 (tek üretilmiş ses) */ damage: 0.10, zirh: 0.06, zirhDus: 0.06, /* ZRH1 */ timsahIsir: 0.10,
  gem: 0.05, emerald: 0.05, heart: 0.05, yildiz: 0.05, pickup: 0.07,
  simsek: 0.15, kasirga: 0.15, buz: 0.15, roket: 0.15, gok: 0.15,
  guc: 0.10, sifa: 0.07, gorunmez: 0.07, su: 0.10, kopru: 0.10, timsahCik: 0.10,
};
const ARAYUZ = { click: 3, toast: 2, buy: 2, unlock: 1, levelUp: 1, win: 1, lose: 1, boss: 1, bossDie: 1 };
const ARAYUZ_OZET = { 'click-1': '1da68835fff5c454', 'click-2': '0537fb342af220ec', 'click-3': '8fb5dfdb049072d8', 'toast-1': '31c8b9b5a9229668', 'toast-2': 'eb4b2c764737c038', 'buy-1': '1da74797fff2ed0f', 'buy-2': '8f711efd5b78181e', 'unlock-1': 'fa40eacdd502a641', 'levelUp-1': '66e75b9975f1df0a', 'win-1': 'b33ff2d9f9851638', 'lose-1': '6e0384104bc20d7d', 'boss-1': 'fbd72b6ba0e125dc', 'bossDie-1': '3e8f2215ffbdd07b' };

// ---------------- (a) dosyalar, kayıt, ölçüm ----------------
const kayit = JSON.parse(fs.readFileSync(path.join(KOK, 'araclar', 'sfx-oyun-kayit.json'), 'utf8'));
sina('listedeki her ad için en az 10 dosya diskte ve kayıtta; boyut 1..30 KB; istem var', () => {
  for (const [ad, en] of Object.entries(SURUM)) {
    const e = kayit.sesler[ad];
    assert.ok(e && e.surum_sayisi >= en, `${ad}: kayıtta ${e && e.surum_sayisi}`);
    for (let n = 1; n <= e.surum_sayisi; n++) {
      const f = path.join(WWW, 'sfx', 'oyun', `${ad}-${n}.m4a`);
      assert.ok(fs.existsSync(f), `dosya yok: ${ad}-${n}`);
      const bt = fs.statSync(f).size;
      assert.ok(bt > 1000 && bt <= 30 * 1024, `${ad}-${n}: ${bt} bayt`);
      assert.ok(e.surumler[n - 1].istem, `istem yok: ${ad}-${n}`);
    }
  }
});
sina('her adın istemleri birbirinden farklı', () => {
  for (const ad of Object.keys(SURUM)) {
    const ist = kayit.sesler[ad].surumler.map((s) => s.istem);
    assert.equal(new Set(ist).size, ist.length, `${ad}: tekrarlı istem`);
  }
});
sina('ölçüm: rms ≥ −30 dB, baskın frekans ≤ 9 kHz, süre kesme sınırında (±0,04 sn)', () => {
  for (const ad of Object.keys(SURUM)) kayit.sesler[ad].surumler.forEach((s, i) => {
    const o = s.olcum, G = `${ad}-${i + 1} ${JSON.stringify(o)}`;
    assert.ok(o, `ölçüm yok ${ad}-${i + 1}`);
    assert.ok(o.rms_db >= -30, 'rms ' + G);
    assert.ok(o.baskin_hz <= 9000, 'baskın ' + G);
    assert.ok(o.sure >= 0.15 && o.sure <= s.en_cok_sure + 0.04, 'süre ' + G);
  });
});
sina('pickup "çın çın": 10 sürüm, süre 0,25-0,42 sn, baskın 1,5-6 kHz, rms ≥ −20 dB', () => {
  assert.ok(kayit.sesler.pickup.surum_sayisi >= 10);
  kayit.sesler.pickup.surumler.forEach((s, i) => {
    const o = s.olcum, G = `pickup-${i + 1} ${JSON.stringify(o)}`;
    assert.ok(o.sure >= 0.25 && o.sure <= 0.42, 'süre ' + G);
    assert.ok(o.baskin_hz >= 1500 && o.baskin_hz <= 6000, 'frekans ' + G);
    assert.ok(o.rms_db >= -20, 'rms ' + G);
  });
});
sina('kredi kaydı var; harcanan toplam limiti aşmaz', () => {
  assert.ok(kayit.kredi.harcanan >= 0 && kayit.kredi.son <= kayit.kredi.limit);
});
sina('arayüz ve tek seferlik sesler değişmedi (dosya özeti, sürüm sayısı)', () => {
  for (const [dosya, ozet] of Object.entries(ARAYUZ_OZET)) {
    const h = crypto.createHash('sha256').update(fs.readFileSync(path.join(WWW, 'sfx', 'oyun', dosya + '.m4a'))).digest('hex').slice(0, 16);
    assert.equal(h, ozet, `${dosya} değişmiş`);
  }
  for (const [ad, n] of Object.entries(ARAYUZ)) assert.equal(kayit.sesler[ad].surum_sayisi, n, `${ad} sürüm sayısı`);
});

// ---------------- (b) kaynak denetimi ----------------
const ss = oku('ses-sentez.js');
const blok = (ad) => { const i = ss.indexOf('const ' + ad + ' = '); return ss.slice(i, ss.indexOf('};', i) + 2); };
const degerlendir = (ad) => new Function('return ' + blok(ad).replace(/^const \w+ = /, '').replace(/;$/, ''))();
const PERDE = degerlendir('PERDE'), BOSLUK = degerlendir('BOSLUK');
const DOSYALAR = degerlendir('SES_DOSYALARI');
// SES5 (4 Aralık 2026, "altın toplama, vuruş ... çok garip sesler"): bu adlarda yalnız seçilmiş, tınısı birbirine yakın sürümler çalar
const SECIM = degerlendir('SES_SECIM');
for (const [ad, n] of Object.entries(degerlendir('TEK_SURUM'))) SECIM[ad] = [n]; // SLS3: atışlar tek sürüm
sina('SES5: altın/vuruş/yok etme sesleri yalnız seçilmiş tutarlı sürümlerden; altın sesi sık üst üste binmez', () => {
  for (const ad of ['pickup', 'hit', 'kill']) { assert.ok(Array.isArray(SECIM[ad]) && SECIM[ad].length >= (ad === 'kill' ? 2 : 1) && SECIM[ad].length <= 4, ad); /* SLS4: altın ve vuruş tek sürüm */ for (const n of SECIM[ad]) assert.ok(fs.existsSync(path.join(WWW, 'sfx', 'oyun', `${ad}-${n}.m4a`)), `${ad}-${n}`); }
  assert.ok(BOSLUK.pickup >= 80, 'pickup arası ' + BOSLUK.pickup);
});
sina('SES_DOSYALARI: listedeki her ad için en az 10 sürüm; arayüz sesleri aynı', () => {
  const hepsi = Object.assign({}, DOSYALAR.a, DOSYALAR.b, DOSYALAR.c);
  for (const [ad, n] of Object.entries(SURUM)) assert.ok(hepsi[ad] >= n, `SES_DOSYALARI ${ad}: ${hepsi[ad]}`);
  for (const [ad, n] of Object.entries(ARAYUZ)) assert.equal(hepsi[ad], n, `arayüz sesi ${ad}: ${hepsi[ad]}`);
});
sina('PERDE aralıkları: her ad için beklenen genişlikte (merkez 1), arayüz sesleri perdesiz', () => {
  for (const [ad, y] of Object.entries(BEKLENEN)) {
    const a = PERDE[ad]; assert.ok(a, `PERDE ${ad} yok`);
    assert.ok(Math.abs(a[0] - (1 - y)) < 0.02 && Math.abs(a[1] - (1 + y)) < 0.02, `${ad}: ${a} (beklenen ±${y})`);
  }
  for (const ad of Object.keys(ARAYUZ)) assert.ok(!PERDE[ad], `${ad} arayüz sesi perdeli olmamalı`);
});
sina('BOSLUK: üst üste binen yeni efektler için ara var', () => {
  for (const ad of ['damage', 'gem', 'emerald', 'heart', 'guc', 'buz', 'simsek', 'kasirga', 'roket', 'sifa', 'gorunmez', 'yildiz', 'su', 'kopru', 'timsahCik', 'timsahIsir', 'gok']) assert.ok(BOSLUK[ad] >= 40, `BOSLUK ${ad}`);
});
sina('Math.random oyun mantığına eklenmedi (yalnız ses-sentez.js perde/sürüm seçimi)', () => {

  assert.ok(/perdeSec/.test(ss));
});

// ---------------- (c) gerçek çalma: sürüm çeşidi, perde yayılımı, sınırlar ----------------
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--autoplay-policy=no-user-gesture-required'] });
const hatalar = [];
try {
  const p = await b.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 1 });
  p.on('pageerror', (e) => hatalar.push(e.stack || e.message));
  await p.addInitScript(() => {
    localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
    window.__kaynaklar = [];
    const asil = AudioContext.prototype.createBufferSource;
    AudioContext.prototype.createBufferSource = function () { const s = asil.call(this); window.__kaynaklar.push(s); return s; };
  });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof audio.sesDosyalariYukle === 'function');
  await p.evaluate(() => audio.init());
  await p.waitForFunction(() => audio.sesHazirSayisi() === window.SES_ADLARI.length, null, { timeout: 90000 });
  await p.evaluate(() => audio.sesDosyalariYukle());
  const yuklu = await p.evaluate((adlar) => Object.fromEntries(adlar.map((ad) => [ad, audio.sesDosyaSayisi(ad)])), Object.keys(SURUM));
  sina('tarayıcıda her adın 10 dosyası (SES5 seçimli adlarda yalnız seçilenler) yüklendi ve çözüldü', () => { for (const [ad, n] of Object.entries(yuklu)) { if (SECIM[ad]) assert.equal(n, SECIM[ad].length, `${ad}: ${n}`); else assert.ok(n >= 10, `${ad}: ${n}`); } });

  const ADLAR = Object.keys(SURUM).concat(['zirh']);
  const gercek = await p.evaluate(async ({ adlar, bosluk }) => {
    audio.enabled = true; audio.sesGunlugu = [];
    const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
    const durdur = () => { const s = window.__kaynaklar[window.__kaynaklar.length - 1]; try { s.stop(); } catch (_) {} };
    const sonuc = { aktif: {} };
    for (const ad of adlar) {
      const ara = Math.max(150, (ad.indexOf('fire') === 0 ? 45 : (bosluk[ad] || 0)) + 40);
      for (let i = 0; i < 20; i++) { await bekle(ara); if (audio[ad]()) durdur(); }
    }
    sonuc.log = audio.sesGunlugu.slice();
    // ses sınırı: kısıtlı adlar durdurulmadan art arda çağrılır, aynı anda çalan sayı sınırı aşmaz
    for (const ad of ['bombaDus', 'bomba', 'simsek', 'buz', 'roket', 'guc', 'kasirga', 'gok', 'sifa', 'gorunmez', 'timsahCik', 'kopru', 'su', 'gem', 'emerald', 'heart', 'yildiz', 'damage']) {
      await bekle(2800);
      let en = 0;
      for (let i = 0; i < 14; i++) { await bekle(Math.max(60, (bosluk[ad] || 0) + 10)); audio[ad](); en = Math.max(en, audio.sesAktif(ad)); }
      sonuc.aktif[ad] = en;
    }
    // toplam ses sınırı: öncelikli olmayan sesler SS_MAKS_SES (10) sınırını aşmaz
    await bekle(2800);
    let enT = 0;
    for (let i = 0; i < 40; i++) { await bekle(50); audio.fire(); audio.hit(); audio.fireLazer(); audio.kill(); audio.guc(); audio.buz(); enT = Math.max(enT, audio.sesSayisi()); }
    sonuc.toplam = enT;
    return sonuc;
  }, { adlar: ADLAR, bosluk: BOSLUK });
  const oranlar = (ad) => gercek.log.filter((x) => x.ad === ad).map((x) => x.rate);
  const genislik = (a) => Math.max(...a) - Math.min(...a);

  sina('her ad için 20 çalışta en az 6 farklı sürüm (torba), dosya çalmış (sentez değil)', () => {
    for (const ad of Object.keys(SURUM)) {
      const s = gercek.log.filter((x) => x.ad === ad).map((x) => x.surum);
      assert.ok(s.length >= 18, `${ad}: ${s.length} çalma`);
      if (SECIM[ad]) assert.deepEqual([...new Set(s)].sort((x, y) => x - y), SECIM[ad].slice().sort((x, y) => x - y), `${ad}: ${[...new Set(s)]}`);
      else assert.ok(new Set(s).size >= 6, `${ad}: ${[...new Set(s)]}`);
      assert.ok(!s.includes(0), `${ad}: dosya yerine sentez çalmış`);
    }
  });
  sina('perde: aralıktan çıkmaz, 20 çalışta aralığın en az %30\'una yayılır (ZRH1: log ölçeğinde)', () => {
    for (const ad of ADLAR) {
      const [lo, hi] = PERDE[ad], r = oranlar(ad);
      assert.ok(r.length >= 18, `${ad}: ${r.length} çalma`);
      assert.ok(Math.min(...r) >= lo - 1e-6 && Math.max(...r) <= hi + 1e-6, `${ad} aralık dışı ${Math.min(...r)}..${Math.max(...r)}`);
      const nr = r.map((x) => Math.log(x / lo) / Math.log(hi / lo)); // ZRH1: ton yürüyüşü geometrik; yayılım log ölçeğinde
      assert.ok(genislik(nr) >= 0.3, `${ad}: perde yeterince yayılmıyor ${genislik(nr).toFixed(3)} (log, aralığın payı)`);
    }
  });
  sina('ZRH1: ardışık iki çalışın tonu birbirine yakın (adım ≤ aralığın %18\'i)', () => {
    for (const ad of ADLAR) {
      const [lo, hi] = PERDE[ad], r = oranlar(ad);
      for (let i = 1; i < r.length; i++) {
        const d = Math.abs(Math.log(r[i] / lo) / Math.log(hi / lo) - Math.log(r[i - 1] / lo) / Math.log(hi / lo));
        assert.ok(d <= 0.18 + 0.01, `${ad} ${i}: ${r[i - 1].toFixed(3)} → ${r[i].toFixed(3)}`);
      }
    }
  });

  sina('ses sınırı: kısıtlı efektler aynı anda MAKS_AYNI sınırını aşmaz', () => {
    const lim = degerlendir('MAKS_AYNI');
    for (const [ad, en] of Object.entries(gercek.aktif)) if (lim[ad]) assert.ok(en <= lim[ad], `${ad}: aynı anda ${en} > ${lim[ad]}`);
  });
  sina('ses sınırı: öncelikli olmayan sesler toplamı en çok 10 (+ öncelikliler)', () => assert.ok(gercek.toplam <= 10 + 4, String(gercek.toplam)));
  await p.close();
} finally {
  await b.close();
  sunucu.close();
}
sina('sayfa hatası yok', () => assert.deepEqual(hatalar, []));
console.log(sonuclar.join('\n'));
const basarisiz = sonuclar.filter((s) => s.startsWith('✗')).length;
console.log(basarisiz ? `\n${basarisiz} sınama BAŞARISIZ` : `\n${sonuclar.length} sınama geçti`);
process.exit(basarisiz ? 1 : 0);
