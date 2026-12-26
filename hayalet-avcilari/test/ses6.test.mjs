// Hayalet Avcıları SES6 (5 Aralık 2026): kullanıcı "Tank atış sesi fena değil. Çeşitlendirelim, en az 10 çeşit ses efekti olsun.
// Atışlarda her zaman çeşitli ses efektleri olsun" dedi. Her araç silahı kendi ≥10 sürümlü ElevenLabs sesini çalar (tank topu 12),
// isabet, infilak, kalkan ve süper atış sesleri de ≥10 (infilak 6); torba aynı sürümü art arda çalmaz.
// TAK1: ilk yükleme geçişi her sesin yalnız 3 sürümünü alır, kalanı o ses ilk çalınınca gelir.
// Çalıştırma: node test/ses6.test.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const WWW = path.join(KOK, 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.m4a': 'audio/mp4', '.glb': 'model/gltf-binary' };
const istekler = [];
const sunucu = http.createServer((q, r) => {
  const yol = decodeURIComponent(new URL(q.url, 'http://x').pathname);
  if (yol.includes('/sfx/oyun/')) istekler.push(path.basename(yol));
  const f = path.join(WWW, yol.replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const sonuclar = [];
let basarisiz = 0;
function sina(ad, fn) { try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { basarisiz++; sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); } }

const SILAH = { tank: ['top', 'tankTop'], cip: ['uv', 'isinUv'], vakum: ['emme', 'isinEmme'], robot: ['yumruk', 'atisYumruk'], hover: ['su', 'atisSu'],
  motor: ['isik', 'atisIsik'], heli: ['isik', 'atisIsik'], zeplin: ['balon', 'atisBalon'], jet: ['plazma', 'atisPlazma'], hali: ['kure', 'atisKure'] };
const HEDEF = { tankTop: 12, tankPatlama: 12, aracAtis: 10, aracVurus: 10, aracInfilak: 6, yumrukVurus: 10,
  atisSu: 10, atisIsik: 10, atisBalon: 10, atisPlazma: 10, atisKure: 10, atisYumruk: 10, isinUv: 10, isinEmme: 10,
  kalkanVurus1: 10, kalkanVurus2: 10, kalkanVurus3: 10, kalkanVurus4: 10, kalkanKirilma: 10 };
for (const s of ['Enerji', 'Yildirim', 'Yay', 'Ok', 'Kristal', 'KristalYagmur', 'Sekme', 'SekmeBuyuk', 'Sok', 'SokBuyuk', 'Patla', 'PatlaBuyuk']) HEDEF['super' + s] = 10;

// ---------------- (a) dosyalar ve kayıt ----------------
const kayit = JSON.parse(fs.readFileSync(path.join(KOK, 'araclar', 'sfx-oyun-kayit.json'), 'utf8'));
sina(`${Object.keys(HEDEF).length} ses kümesinde hedef sürüm sayısı kadar dosya var (tank topu 12, öteki atışlar 10); istemler farklı`, () => {
  for (const [ad, n] of Object.entries(HEDEF)) {
    const e = kayit.sesler[ad];
    assert.ok(e && e.surum_sayisi >= n, `${ad}: kayıtta ${e && e.surum_sayisi} < ${n}`);
    for (let i = 1; i <= n; i++) {
      const f = path.join(WWW, 'sfx', 'oyun', `${ad}-${i}.m4a`);
      assert.ok(fs.existsSync(f), `dosya yok: ${ad}-${i}`);
      const bt = fs.statSync(f).size;
      assert.ok(bt >= 1500 && bt <= 40 * 1024, `${ad}-${i}: ${bt} bayt`);
    }
    const ist = e.surumler.map((s) => s.istem);
    assert.equal(new Set(ist).size, ist.length, `${ad}: tekrarlı istem`);
  }
});
sina('sessiz ya da geç başlayan sürüm yok: tepe ≥ 0,3, rms ≥ −32 dB, baştaki sessizlik ≤ 40 ms', () => {
  for (const ad of Object.keys(HEDEF)) kayit.sesler[ad].surumler.forEach((s, i) => {
    const o = s.olcum, G = `${ad}-${i + 1} ${JSON.stringify(o)}`;
    assert.ok(o && o.tepe >= 0.3, 'tepe ' + G);
    assert.ok(o.rms_db >= -32, 'rms ' + G);
    assert.ok(o.bas_sessizlik_ms <= 40, 'sessizlik ' + G);
  });
});
const ss = fs.readFileSync(path.join(WWW, 'ses-sentez.js'), 'utf8'), aj = fs.readFileSync(path.join(WWW, 'arac.js'), 'utf8');
sina('araç sesi eşlemesi ve tembel yükleme Math.random kullanmaz; arac.js sesi aracSilahSesAdi ile seçer', () => {
  const i = ss.indexOf('const ARAC_SILAH_SES'), blok = ss.slice(i, ss.indexOf('audio.silahSesAdi', i));
  assert.ok(i > 0 && !/Math\.random/.test(blok));
  const j = ss.indexOf('const ILK_SURUM'), blok2 = ss.slice(j, ss.indexOf('function dosyalariYukle', j));
  assert.ok(j > 0 && !/Math\.random/.test(blok2));
  assert.ok(/audio\.aracSilahSesAdi\(tr\.silah\)/.test(aj));
  assert.ok(/audio\.yumrukVurus/.test(aj));
});

// ---------------- (b) gerçek oyun ----------------
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--autoplay-policy=no-user-gesture-required', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const hatalar = [];
try {
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  p.on('pageerror', (e) => hatalar.push(e.stack || e.message));
  await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(`http://127.0.0.1:${sunucu.address().port}/index.html`, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof aracKur === 'function' && typeof audio.aracSesHazirla === 'function');
  const surum = await p.evaluate(() => window.SES_DOSYA_SURUM);
  sina('ses-sentez.js sürüm sayıları hedefle aynı (dosyası olmayan sürüm istenmez)', () => {
    for (const [ad, n] of Object.entries(HEDEF)) assert.equal(surum[ad], n, ad);
  });

  // ilk yükleme geçişi: her sesin en çok 3 sürümü
  await p.evaluate(() => { startGame({}); audio.init(); audio.enabled = true; });
  await p.evaluate(() => audio.sesIlkYukle());
  const ilk = await p.evaluate((adlar) => Object.fromEntries(adlar.map((a) => [a, audio.sesDosyaSayisi(a)])), Object.keys(HEDEF));
  const ilkIstek = istekler.length;
  sina('TAK1: ilk geçişte her ses en çok 3 sürüm yüklenir (araç silahları hiç yüklenmez); kuyruk eskisinin yarısından kısa', () => {
    for (const [a, n] of Object.entries(ilk)) {
      if (/^(atis|isin|yumruk)/.test(a)) assert.equal(n, 0, `${a}: ${n}`);
      else assert.ok(n >= 1 && n <= 3, `${a}: ${n}`);
    }
    const hepsi = Object.values(surum).reduce((x, y) => x + y, 0);
    assert.ok(ilkIstek < hepsi / 2, `ilk geçiş ${ilkIstek} dosya / toplam ${hepsi}`);
  });

  const bekle = (ms) => p.waitForTimeout(ms);
  const sonuc = {};
  for (const [tur, [silah, ses]] of Object.entries(SILAH)) {
    sonuc[tur] = await p.evaluate(async ([tur, ses]) => {
      const bek = (ms) => new Promise((r) => setTimeout(r, ms));
      game.paused = true; game.ghosts = []; game.player.dead = false; game.player.invuln = 1e9;
      if (aracTank) { aracTank.icinde = false; aracTank.durum = 'park'; }
      const T = aracKur(true, tur); game.player.x = T.x + 30; game.player.y = T.y + 10;
      const bindi = aracBin();
      const tr = aracTr(T);
      await audio.aracSesHazirla(tr.silah);
      await bek(150);
      audio.sesGunlugu = [];
      for (let i = 0; i < 12; i++) { aracAtesSes(T, tr, 0.6); await bek(300); } // 0,6 sn balon sesi MAKS_AYNI 3 sınırına takılmasın
      const log = audio.sesGunlugu.map((x) => ({ ad: x.ad, surum: x.surum, rate: x.rate }));
      audio.sesGunlugu = null;
      return { bindi, silah: tr.silah, yuklu: audio.sesDosyaSayisi(ses), log };
    }, [tur, ses]);
  }
  sina('10 aracın her biri kendi silah sesini çalar (tank → tankTop, cip → isinUv, robot → atisYumruk…); eski ortak aracAtis çalmaz', () => {
    for (const [tur, [silah, ses]] of Object.entries(SILAH)) {
      const s = sonuc[tur];
      assert.ok(s.bindi, `${tur} binilemedi`); assert.equal(s.silah, silah, tur);
      assert.ok(s.log.length >= 11, `${tur}: ${s.log.length} çalma`);
      for (const x of s.log) assert.equal(x.ad, ses, `${tur}: ${x.ad} çaldı`);
    }
  });
  const SEC = await p.evaluate(() => window.SES_SECIM || {}); // SLS2: tutarlı alt kümesi olan seslerde yalnız seçilenler çalar/yüklenir
  sina('her atışta ElevenLabs dosyası çalar; 10 atışta en az 8 ayrı sürüm (SLS2 seçimli seste seçilenlerin hepsi); art arda aynı sürüm yok; perde de oynar', () => {
    for (const tur of Object.keys(SILAH)) {
      const s = sonuc[tur].log.map((x) => x.surum);
      assert.ok(!s.includes(0), `${tur}: sentez çaldı ${s}`);
      const sec = SEC[SILAH[tur][1]];
      if (sec) assert.ok(new Set(s.slice(0, 10)).size === sec.length && s.every((n) => sec.includes(n)), `${tur}: ilk 10 atış ${s.slice(0, 10)} (seçim ${sec})`);
      else assert.ok(new Set(s.slice(0, 10)).size >= 8, `${tur}: ilk 10 atış ${s.slice(0, 10)}`);
      if (!sec || sec.length > 1) for (let i = 1; i < s.length; i++) assert.notEqual(s[i], s[i - 1], `${tur}: ${i}. atış aynı sürüm ${s}`); // SLS3: tek sürümlü atışta yalnız perde oynar
      const r = sonuc[tur].log.map((x) => x.rate);
      assert.ok(new Set(r.map((x) => x.toFixed(3))).size >= 6, `${tur}: perde ${r}`);
    }
  });
  sina('araca binince silahın bütün sürümleri yüklenir (tank 12, ötekiler 10; SLS2 seçimli seste seçilenler)', () => {
    for (const [tur, [, ses]] of Object.entries(SILAH)) assert.equal(sonuc[tur].yuklu, SEC[ses] ? SEC[ses].length : HEDEF[ses], `${tur}: ${sonuc[tur].yuklu}`);
  });

  // gerçek ateş yolu: aracAtes ve robot yumruğunun çarpması
  const yol = await p.evaluate(async () => {
    const bek = (ms) => new Promise((r) => setTimeout(r, ms));
    audio.sesGunlugu = [];
    if (aracTank) { aracTank.icinde = false; aracTank.durum = 'park'; }
    let T = aracKur(true, 'tank'); game.player.x = T.x + 30; game.player.y = T.y + 10; aracBin(); T.topT = 0;
    const atti = aracAtes();
    await bek(250);
    aracTank.icinde = false; aracTank.durum = 'park';
    T = aracKur(true, 'robot'); game.player.x = T.x + 30; game.player.y = T.y + 10; aracBin();
    await audio.aracSesHazirla('yumruk');
    aracYumrukVur({ x: T.x + 100, y: T.y, hasar: 1, x0: T.x, y0: T.y });
    await bek(200);
    aracYumrukVur({ x: T.x + 100, y: T.y, hasar: 1, x0: T.x, y0: T.y });
    const log = audio.sesGunlugu.map((x) => x.ad + ':' + x.surum); audio.sesGunlugu = null;
    return { atti, log };
  });
  sina('aracAtes() tank topunu çalar; robot yumruğu çarpınca kendi yumrukVurus sesi (art arda farklı sürüm)', () => {
    assert.ok(yol.atti, 'tank ateş etmedi');
    assert.ok(yol.log.some((x) => x.startsWith('tankTop:') && !x.endsWith(':0')), yol.log.join(' '));
    const y = yol.log.filter((x) => x.startsWith('yumrukVurus:'));
    assert.equal(y.length, 2, yol.log.join(' '));
    if ((SEC.yumrukVurus || []).length === 1) assert.equal(y[0], y[1]); else assert.notEqual(y[0], y[1]); // SLS3: tek sürüm
    assert.ok(!y.some((x) => x.endsWith(':0')), 'yumruk sentez çaldı');
  });

  // tembel tamamlama: ilk geçişte 3 sürümü olan ses ilk çalınınca bütün sürümleri gelir
  const tam = await p.evaluate(async () => {
    const once = audio.sesDosyaSayisi('superPatlaBuyuk');
    audio.superPatlaBuyuk();
    for (let i = 0; i < 100 && audio.sesDosyaSayisi('superPatlaBuyuk') < 10; i++) await new Promise((r) => setTimeout(r, 100));
    return { once, sonra: audio.sesDosyaSayisi('superPatlaBuyuk') };
  });
  sina('ilk geçişte 3 sürümü yüklenen ses (superPatlaBuyuk; SLS2 sonrası superPatla 3 seçili sürüm) ilk çalınınca 10 sürümün hepsi yüklenir', () => {
    assert.ok(tam.once <= 3, JSON.stringify(tam)); assert.equal(tam.sonra, 10, JSON.stringify(tam));
  });
} finally {
  await b.close();
  sunucu.close();
}
sina('sayfa hatası yok', () => assert.deepEqual(hatalar, []));
console.log(sonuclar.join('\n'));
console.log(basarisiz ? `BAŞARISIZ: ${basarisiz}` : `TAMAM: ${sonuclar.length} sınama`);
process.exit(basarisiz ? 1 : 0);
