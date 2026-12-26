// Hayalet Avcıları — NARA1 (karar K12): avcı coşku naraları. Kullanıcı: "Her karakter hikayede arasına katıldığı ülke dilinde
// coşku cümleleri kullansın, her karaktere özgü ses ... hayaletlerle karşılaştıkça o ülkenin kendi kültüründe olacak."
// Altyapı sur1.test.mjs ile aynıdır. Çalıştırma: node test/nara1.test.mjs   (Playwright + Chromium gerekir)
// Zaman naraGuncelle'ye elle verilen now/dt ile ilerletilir (gerçek bekleme yok).
// NARA2: baş üstü balon yerine sol kenar şeridi (#karakter-soz), ayarlar (karakterSes/karakterYazi), iddia/zafer/baslangic türleri.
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
const sonuclar = [];
let basarisiz = 0;
function sina(ad, fn) {
  try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { basarisiz++; sonuclar.push(`✗ ${ad}: ${String(e.message).split('\n')[0]}`); }
}
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const hatalar = [];
const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true });
const p = await ctx.newPage();
p.on('pageerror', (e) => hatalar.push(e.stack || e.message));
await p.addInitScript(() => {
  localStorage.setItem('hayaletAvcilariDil', 'tr');
  localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
  localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
});
await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
await p.goto(adres, { waitUntil: 'load' });
await p.waitForFunction(() => typeof startGame === 'function' && typeof naraGuncelle === 'function' && typeof naraOlum === 'function' && typeof naraBolum === 'function'
  && typeof naraSifirla === 'function' && window.NaraTest && typeof NARA_VERI !== 'undefined' && window.UcAvci && UcAvci.hazir, null, { timeout: 60000 });

const veri = await p.evaluate(() => JSON.parse(JSON.stringify(NARA_VERI)));

const s = await p.evaluate(() => {
  const o = {};
  const asilCal = audio.playSample, asilAcik = audio.enabled;
  let P = null, asilKar = null;
  try {
    if (game.running) endGame(false);
    startGame(); game.level = 5; game.ghosts = []; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9;
    P = game.player;
    if (!NARA_VERI[P.charKey]) P.charKey = Object.keys(NARA_VERI)[0];
    asilKar = P.charKey;
    const D = NaraTest.durum;
    o.yakin = NARA.YAKIN;
    const hay = (dx, dy, ek) => Object.assign({ x: P.x + dx, y: P.y + dy, r: 30, hp: 10, maxHp: 10, size: 60, speed: 0 }, ek || {});
    const ozet = (n) => (n ? { an: n.an, t: n.t, yazi: n.yazi, i: n.i } : null);
    const cal = [];
    audio.playSample = function (k, v) { cal.push({ k, v }); return false; };
    // b) 6 sn kuralı
    naraSifirla();
    const t0 = performance.now();
    o.t0 = t0;
    naraGuncelle(1 / 60, t0);
    game.ghosts = [hay(900, 0)];
    naraGuncelle(1 / 60, t0 + 1000);
    o.uzak = ozet(D.son);
    game.ghosts = [hay(200, 0)];
    naraGuncelle(1 / 60, t0 + 3000);
    o.erken = ozet(D.son);
    game.ghosts = [];
    naraGuncelle(1 / 60, t0 + 3100);
    game.ghosts = [hay(0, 200)];
    naraGuncelle(1 / 60, t0 + 9200);
    // NARA2: şerit DOM durumu ve beklenen söz/anlam
    const sEl = document.getElementById('karakter-soz');
    const serit = () => {
      if (!sEl) return null;
      const sz = sEl.querySelector('.ks-soz'), an = sEl.querySelector('.ks-anlam');
      return { gorunur: !sEl.hidden && sEl.classList.contains('acik'), soz: sz ? sz.textContent : null, sozDir: sz ? sz.getAttribute('dir') : null, anlam: an ? an.textContent : null, anlamGizli: an ? an.hidden : null };
    };
    const bekle = () => { const n = NARA_VERI[D.son.kar][D.son.i]; const a = n.anlam || {}; return { yazi: n.yazi, anlam: a[DIL] || a.tr, gizli: n.dil === DIL }; };
    o.b = { son: ozet(D.son), serit: D.serit && { sure: D.serit.sure, t: D.serit.t, yazi: D.serit.yazi }, dom: serit(), bek: D.son && bekle(), t: t0 + 9200 };
    NaraTest.seritGuncelle(t0 + 9200 + 2500); o.b.dom25 = serit();
    NaraTest.seritGuncelle(t0 + 9200 + 2700); o.b.dom27 = serit(); o.b.serit27 = D.serit;
    // c) 7 sn dolmadan ikinci tetik yok; dolunca var
    game.ghosts = [];
    naraGuncelle(1 / 60, t0 + 9300);
    game.ghosts = [hay(-200, 0)];
    naraGuncelle(1 / 60, t0 + 15300);
    o.c1 = ozet(D.son);
    game.ghosts = [];
    naraGuncelle(1 / 60, t0 + 15400);
    game.ghosts = [hay(150, 150)];
    naraGuncelle(1 / 60, t0 + 22000);
    o.c2 = ozet(D.son);
    // d) 20 seçim
    naraSifirla();
    o.d = [];
    for (let i = 0; i < 20; i++) { const r = NaraTest.sec('yaklasma'); o.d.push(r ? { i: r.i, an: r.an } : null); }
    // e) elit ve boss
    naraSifirla();
    const t1 = t0 + 40000;
    o.t1 = t1;
    game.ghosts = [hay(2000, 0, { elit: true })];
    naraGuncelle(1 / 60, t1);
    o.e1 = ozet(D.son);
    naraGuncelle(1 / 60, t1 + 8000);
    o.e2 = ozet(D.son);
    game.ghosts.push(hay(-2500, 0, { isBoss: true }));
    naraGuncelle(1 / 60, t1 + 16000);
    o.e3 = ozet(D.son);
    game.ghosts = [];
    // f) ses kapalı: ses yok, şerit var, hata yok (NARA2)
    naraSifirla(); cal.length = 0;
    audio.enabled = false;
    let hata = null;
    try { NaraTest.tetikle('yaklasma', t0 + 60000); } catch (e) { hata = String((e && e.stack) || e); }
    o.f = { hata, kapaliCal: cal.length, kapaliSerit: !!D.serit && serit().gorunur };
    audio.enabled = true; cal.length = 0;
    naraSifirla();
    NaraTest.tetikle('elit', t0 + 70000);
    o.f.acik = cal.slice();
    o.f.beklenenV = 0.9 * audio._v('sfx');
    // NARA2 j) Kinkin (Türkçe söz) Türkçe oyunda anlam satırı gizli
    const kinKar = NARA_VERI.kinkin ? 'kinkin' : Object.keys(NARA_VERI).find((k) => NARA_VERI[k].every((n) => n.dil === 'tr'));
    o.j = { kinKar: kinKar || null, dil: DIL };
    if (kinKar) {
      P.charKey = kinKar; naraSifirla();
      NaraTest.tetikle('yaklasma', t0 + 71000);
      o.j.dom = serit(); o.j.bek = D.son && bekle();
      P.charKey = asilKar;
    }
    // NARA2 k) karakterYazi=false → şerit yok (ses çalar); karakterSes=false → ses yok (şerit var)
    const asilYazi = save.karakterYazi, asilSes = save.karakterSes;
    naraSifirla(); cal.length = 0;
    save.karakterYazi = false; save.karakterSes = true;
    const sonK = NaraTest.tetikle('yaklasma', t0 + 72000);
    o.k = { yaziTetik: !!sonK, yaziSerit: D.serit, yaziDom: serit().gorunur, yaziCal: cal.length };
    save.karakterYazi = true; save.karakterSes = false;
    naraSifirla(); cal.length = 0;
    NaraTest.tetikle('yaklasma', t0 + 73000);
    o.k.sesCal = cal.length; o.k.sesSerit = !!D.serit && serit().gorunur;
    save.karakterYazi = asilYazi; save.karakterSes = asilSes;
    // NARA2 l) iddia: 4 sn içinde 3 yakalama; yavaş yakalamada her 7.
    naraSifirla();
    const ta = t0 + 90000;
    const k1 = naraOlum(hay(50, 0), ta), k2 = naraOlum(hay(50, 0), ta + 500);
    naraOlum(hay(50, 0), ta + 1000);
    o.l = { k1: !!k1, k2: !!k2, son: ozet(D.son), ta };
    naraSifirla();
    o.l.yedi = [];
    for (let i = 1; i <= 7; i++) { const r = naraOlum(hay(50, 0), ta + 20000 + i * 5000); o.l.yedi.push(r ? r.an : null); }
    // NARA2 m) zafer: elit/boss yakalama; bekleme 3,5 sn
    naraSifirla();
    const tz = t0 + 200000;
    NaraTest.tetikle('yaklasma', tz);
    const z1 = naraOlum(hay(50, 0, { elit: true }), tz + 2000);
    naraOlum(hay(50, 0, { isBoss: true }), tz + 3600);
    o.m = { z1: !!z1, son: ozet(D.son), tz };
    // NARA2 n) baslangic: naraBolum + 1,2 sn, bölüm başına bir kez
    naraSifirla();
    game.ghosts = [];
    const tb = t0 + 300000;
    naraBolum(tb);
    naraGuncelle(1 / 60, tb + 1100);
    o.n = { erken: ozet(D.son), tb };
    naraGuncelle(1 / 60, tb + 1250);
    o.n.son = ozet(D.son);
    naraGuncelle(1 / 60, tb + 20000);
    o.n.bir = ozet(D.son);
    // NARA2 o) ayarlar panelinde iki düğme
    const bs = document.getElementById('btn-karakter-ses'), by = document.getElementById('btn-karakter-yazi');
    o.o = { var: !!(bs && by), etiket: [...document.querySelectorAll('.vol-name')].map((e) => e.textContent.trim()) };
    if (bs && by && typeof window.persistSave === 'function') {
      const asilPS = window.persistSave;
      let ps = 0;
      window.persistSave = function () { ps++; return asilPS.apply(this, arguments); };
      try {
        o.o.s0 = save.karakterSes !== false; o.o.y0 = save.karakterYazi !== false;
        bs.click(); o.o.ses1 = save.karakterSes; o.o.sesAria = bs.getAttribute('aria-pressed'); o.o.sesYazi = bs.textContent.trim();
        bs.click(); o.o.ses2 = save.karakterSes;
        by.click(); o.o.yazi1 = save.karakterYazi; o.o.yaziAria = by.getAttribute('aria-pressed');
        by.click(); o.o.yazi2 = save.karakterYazi;
        o.o.ps = ps;
      } finally { window.persistSave = asilPS; }
    }
    // i) yeni oyun durumu sıfırlar
    naraSifirla();
    NaraTest.tetikle('yaklasma', t0 + 80000);
    o.i1 = !!D.son;
    startGame(); game.ghosts = []; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9;
    o.i2 = D.son === null && D.serit === null;
  } catch (e) {
    o.hata = String((e && e.stack) || e);
  } finally {
    audio.playSample = asilCal; audio.enabled = asilAcik;
    if (P && asilKar) P.charKey = asilKar;
    game.ghosts = [];
  }
  return o;
});

sina('a) NARA_VERI: 12 avcı × 20–25 söz; ≥4 yaklasma, ≥2 elit, iddia/zafer/baslangic var; her ses dosyası diskte', () => {
  const k = Object.keys(veri);
  assert.equal(k.length, 12, `avcı sayısı ${k.length}`);
  const TURLER = ['yaklasma', 'elit', 'iddia', 'zafer', 'baslangic'];
  for (const ch of k) {
    const l = veri[ch];
    assert.ok(l.length === 20 || l.length === 25, `${ch}: ${l.length} söz`);
    const say = (an) => l.filter((n) => n.an === an).length;
    assert.ok(say('yaklasma') >= 4, `${ch}: yaklasma ${say('yaklasma')}`);
    assert.ok(say('elit') >= 2, `${ch}: elit ${say('elit')}`);
    for (const an of ['iddia', 'zafer', 'baslangic']) assert.ok(say(an) >= 1, `${ch}: ${an} yok`);
    assert.equal(TURLER.reduce((t, an) => t + say(an), 0), l.length, `${ch}: bilinmeyen an`);
    for (const n of l) {
      assert.ok(typeof n.yazi === 'string' && n.yazi.trim(), `${ch}: yazı boş`);
      assert.ok(typeof n.dil === 'string' && n.dil, `${ch}: dil yok`);
      for (const d of ['tr', 'en', 'es', 'zh', 'hi', 'ar']) assert.ok(n.anlam && typeof n.anlam[d] === 'string' && n.anlam[d].trim(), `${ch}: anlam.${d} yok`);
      assert.ok(typeof n.ses === 'string' && n.ses.startsWith('sfx/nara/') && n.ses.endsWith('.m4a'), `${ch}: ses yolu ${n.ses}`);
      assert.ok(fs.existsSync(path.join(WWW, n.ses)), `${ch}: ${n.ses} yok`);
    }
  }
});
sina('b) 6 sn yakında hayalet yokken 200 px\'e giren hayalet yaklasma narası tetikler; şerit 2,6 sn', () => {
  assert.ok(!s.hata, s.hata);
  assert.equal(s.yakin, 300, 'NARA.YAKIN');
  assert.equal(s.uzak, null, 'uzaktaki hayalet nara attırdı');
  assert.equal(s.erken, null, '6 sn dolmadan nara');
  assert.ok(s.b.son, 'nara yok');
  assert.equal(s.b.son.an, 'yaklasma');
  assert.equal(s.b.son.t, s.b.t);
  assert.ok(s.b.serit, 'şerit yok');
  assert.equal(s.b.serit.sure, 2.6);
  assert.equal(s.b.serit.yazi, s.b.son.yazi);
  assert.ok(s.b.dom && s.b.dom.gorunur, 'şerit görünmüyor');
  assert.equal(s.b.dom.soz, s.b.bek.yazi, 'özgün söz');
  assert.equal(s.b.dom.sozDir, 'auto', 'söz yönü');
  assert.equal(s.b.dom.anlam, s.b.bek.anlam, 'aktif dildeki anlam');
  assert.equal(s.b.dom.anlamGizli, s.b.bek.gizli, 'anlam satırı görünürlüğü');
  assert.ok(s.b.dom25 && s.b.dom25.gorunur, '2,5 sn dolmadan gizlendi');
  assert.ok(s.b.dom27 && !s.b.dom27.gorunur && s.b.serit27 === null, '2,6 sn sonra hâlâ görünür');
});
sina('c) 7 sn dolmadan ikinci tetik yok, dolunca var', () => {
  assert.ok(!s.hata, s.hata);
  assert.ok(s.c1 && s.c1.t === s.b.t, `erken ikinci nara: ${JSON.stringify(s.c1)}`);
  assert.ok(s.c2 && s.c2.t === s.t0 + 22000 && s.c2.an === 'yaklasma', `7 sn sonra nara yok: ${JSON.stringify(s.c2)}`);
});
sina('d) art arda 20 seçimde aynı nara son 2 içinde tekrar etmez', () => {
  assert.ok(!s.hata, s.hata);
  assert.equal(s.d.length, 20);
  for (let i = 0; i < 20; i++) {
    const v = s.d[i];
    assert.ok(v && Number.isInteger(v.i), `${i}: seçim yok`);
    assert.equal(v.an, 'yaklasma', `${i}: an`);
    if (i >= 1) assert.notEqual(v.i, s.d[i - 1].i, `${i}: bir önceki tekrar`);
    if (i >= 2) assert.notEqual(v.i, s.d[i - 2].i, `${i}: iki önceki tekrar`);
  }
});
sina('e) yeni elit ya da boss → elit narası; aynı hayalet için bir kez', () => {
  assert.ok(!s.hata, s.hata);
  assert.ok(s.e1 && s.e1.an === 'elit' && s.e1.t === s.t1, `elit: ${JSON.stringify(s.e1)}`);
  assert.ok(s.e2 && s.e2.t === s.t1, `aynı elit ikinci kez: ${JSON.stringify(s.e2)}`);
  assert.ok(s.e3 && s.e3.an === 'elit' && s.e3.t === s.t1 + 16000, `boss: ${JSON.stringify(s.e3)}`);
});
sina('f) ses kapalıyken ses çalmaz, hata yok, şerit görünür; açıkken 0,9 × sfx ile çalar', () => {
  assert.ok(!s.hata, s.hata);
  assert.equal(s.f.hata, null, s.f.hata);
  assert.equal(s.f.kapaliCal, 0, 'ses kapalıyken çaldı');
  assert.ok(s.f.kapaliSerit, 'şerit yok');
  assert.equal(s.f.acik.length, 1, `açık ses çağrısı ${s.f.acik.length}`);
  assert.ok(String(s.f.acik[0].k).startsWith('nara:sfx/nara/'), `anahtar ${s.f.acik[0].k}`);
  assert.ok(Math.abs(s.f.acik[0].v - s.f.beklenenV) < 1e-9, `düzey ${s.f.acik[0].v}`);
});
sina('g) nara.js\'de Math.random yok; index.html ve game.js bağlantıları yerinde', () => {
  assert.ok(!/Math\.random/.test(fs.readFileSync(path.join(WWW, 'nara.js'), 'utf8').replace(/\/\/[^\n]*/g, '')), 'nara.js');
  const html = fs.readFileSync(path.join(WWW, 'index.html'), 'utf8').replace(/\r\n/g, '\n');
  assert.ok(html.indexOf('<script src="arac.js"></script>\n<script src="nara-veri.js"></script>\n<script src="nara.js"></script>') >= 0, 'index.html betik sırası');
  const oyun = fs.readFileSync(path.join(WWW, 'game.js'), 'utf8');
  assert.ok(oyun.includes('naraGuncelle(dt, now); // NARA1'), 'update');
  assert.ok(!/naraCiz/.test(oyun) && !/naraCiz/.test(fs.readFileSync(path.join(WWW, 'nara.js'), 'utf8')), 'baş üstü balon kaldırılmadı');
  assert.ok(oyun.includes('naraOlum(g, performance.now()); // NARA2'), 'killGhost');
  assert.ok(oyun.includes('naraBolum(performance.now()); // NARA2'), 'nextLevel/startGame');
  assert.equal(html.split('id="karakter-soz"').length, 2, 'şerit öğesi bir kez');
  assert.ok(oyun.includes('naraSifirla(); // NARA1'), 'startGame');
});
sina('j) Kinkin sözünde Türkçe oyunda anlam satırı gizli', () => {
  assert.ok(!s.hata, s.hata);
  assert.ok(s.j.kinKar, 'Türkçe sözlü avcı yok');
  assert.equal(s.j.dil, 'tr');
  assert.ok(s.j.dom && s.j.dom.gorunur, 'şerit yok');
  assert.equal(s.j.dom.soz, s.j.bek.yazi, 'özgün söz');
  assert.equal(s.j.dom.anlamGizli, true, 'anlam satırı görünür');
});
sina('k) karakterYazi=false iken şerit görünmez; karakterSes=false iken ses çalmaz', () => {
  assert.ok(!s.hata, s.hata);
  assert.equal(s.k.yaziTetik, true, 'tetik işlemedi');
  assert.equal(s.k.yaziSerit, null, 'şerit durumu');
  assert.equal(s.k.yaziDom, false, 'şerit görünür');
  assert.equal(s.k.yaziCal, 1, 'yazı kapalıyken ses çalmadı');
  assert.equal(s.k.sesCal, 0, 'ses kapalıyken çaldı');
  assert.equal(s.k.sesSerit, true, 'ses kapalıyken şerit yok');
});
sina('l) iddia: 4 sn içinde 3 yakalama; yavaş yakalamada her 7.', () => {
  assert.ok(!s.hata, s.hata);
  assert.equal(s.l.k1, false, 'ilk yakalamada söz');
  assert.equal(s.l.k2, false, 'ikinci yakalamada söz');
  assert.ok(s.l.son && s.l.son.an === 'iddia' && s.l.son.t === s.l.ta + 1000, `iddia: ${JSON.stringify(s.l.son)}`);
  assert.deepEqual(s.l.yedi, [null, null, null, null, null, null, 'iddia']);
});
sina('m) zafer: elit/boss yakalama; bekleme 3,5 sn', () => {
  assert.ok(!s.hata, s.hata);
  assert.equal(s.m.z1, false, '3,5 sn dolmadan zafer');
  assert.ok(s.m.son && s.m.son.an === 'zafer' && s.m.son.t === s.m.tz + 3600, `zafer: ${JSON.stringify(s.m.son)}`);
});
sina('n) baslangic: naraBolum + 1,2 sn, bölüm başına bir kez', () => {
  assert.ok(!s.hata, s.hata);
  assert.equal(s.n.erken, null, '1,2 sn dolmadan söz');
  assert.ok(s.n.son && s.n.son.an === 'baslangic' && s.n.son.t === s.n.tb + 1250, `baslangic: ${JSON.stringify(s.n.son)}`);
  assert.ok(s.n.bir && s.n.bir.t === s.n.son.t, 'ikinci kez söz');
});
sina('o) ayarlarda iki ayrı düğme; tıklayınca save alanı değişir, persistSave çağrılır; etiketlerde "nara" yok', () => {
  assert.ok(!s.hata, s.hata);
  assert.ok(s.o.var, 'düğmeler yok');
  assert.ok(s.o.etiket.includes('🗣️ Karakter sesleri') && s.o.etiket.includes('💬 Karakter yazıları'), `etiketler: ${s.o.etiket.join(', ')}`);
  assert.ok(!s.o.etiket.some((x) => /nara/i.test(x)), 'etikette nara');
  assert.ok(typeof s.o.ps === 'number', 'persistSave bulunamadı');
  assert.equal(s.o.ses1, !s.o.s0, 'ses ilk tık');
  assert.equal(s.o.sesAria, String(!s.o.s0), 'ses aria-pressed');
  assert.equal(s.o.sesYazi, s.o.s0 ? 'Kapalı' : 'Açık', 'ses düğme yazısı');
  assert.equal(s.o.ses2, s.o.s0, 'ses ikinci tık');
  assert.equal(s.o.yazi1, !s.o.y0, 'yazı ilk tık');
  assert.equal(s.o.yaziAria, String(!s.o.y0), 'yazı aria-pressed');
  assert.equal(s.o.yazi2, s.o.y0, 'yazı ikinci tık');
  assert.equal(s.o.ps, 4, `persistSave ${s.o.ps}`);
});
sina('h) sayfa hatası yok', () => assert.equal(hatalar.length, 0, hatalar.slice(0, 2).join(' | ')));
sina('i) yeni oyun başlangıcında nara durumu sıfırlanır', () => {
  assert.ok(!s.hata, s.hata);
  assert.equal(s.i1, true, 'tetik olmadı');
  assert.equal(s.i2, true, 'startGame durumu sıfırlamadı');
});

await b.close(); sunucu.close();
for (const x of sonuclar) console.log(x);
console.log(basarisiz ? `NARA1: ${sonuclar.length - basarisiz}/${sonuclar.length} — BAŞARISIZ` : `NARA1: ${sonuclar.length}/${sonuclar.length} geçti`);
process.exit(basarisiz ? 1 : 0);
