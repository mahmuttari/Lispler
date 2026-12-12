// Hayalet Avcıları — NARA1 (karar K12): avcı coşku naraları. Kullanıcı: "Her karakter hikayede arasına katıldığı ülke dilinde
// coşku cümleleri kullansın, her karaktere özgü ses ... hayaletlerle karşılaştıkça o ülkenin kendi kültüründe olacak."
// Altyapı sur1.test.mjs ile aynıdır. Çalıştırma: node test/nara1.test.mjs   (Playwright + Chromium gerekir)
// Zaman naraGuncelle'ye elle verilen now/dt ile ilerletilir (gerçek bekleme yok).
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
await p.waitForFunction(() => typeof startGame === 'function' && typeof naraGuncelle === 'function' && typeof naraCiz === 'function'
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
    o.b = { son: ozet(D.son), balon: D.balon && { sure: D.balon.sure, t: D.balon.t, yazi: D.balon.yazi }, t: t0 + 9200 };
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
    // f) ses kapalı: ses yok, balon var, hata yok
    naraSifirla(); cal.length = 0;
    audio.enabled = false;
    let hata = null;
    try { NaraTest.tetikle('yaklasma', t0 + 60000); } catch (e) { hata = String((e && e.stack) || e); }
    o.f = { hata, kapaliCal: cal.length, kapaliBalon: !!D.balon };
    const cv = document.createElement('canvas'); cv.width = cv.height = 400;
    const c2 = cv.getContext('2d');
    const yaz = [];
    const ft = c2.fillText.bind(c2);
    c2.fillText = (m, x, y) => { yaz.push({ m, dir: c2.direction, font: c2.font }); ft(m, x, y); };
    if (D.balon) {
      naraCiz(c2, D.balon.t + 500); o.f.ciz = yaz.slice(); o.f.yazi = D.balon.yazi;
      yaz.length = 0; naraCiz(c2, D.balon.t + 1700); o.f.cizSonra = yaz.length;
    }
    const rtlKar = Object.keys(NARA_VERI).find((k) => NARA_VERI[k].some((n) => /[\u0600-\u06FF]/.test(n.yazi)));
    if (rtlKar) {
      P.charKey = rtlKar; naraSifirla();
      NaraTest.tetikle('yaklasma', t0 + 61000);
      yaz.length = 0;
      if (D.balon) naraCiz(c2, D.balon.t + 300);
      o.f.rtl = { yazi: D.balon && D.balon.yazi, ciz: yaz.slice() };
      P.charKey = asilKar;
    }
    audio.enabled = true; cal.length = 0;
    naraSifirla();
    NaraTest.tetikle('elit', t0 + 70000);
    o.f.acik = cal.slice();
    o.f.beklenenV = 0.9 * audio._v('sfx');
    // i) yeni oyun durumu sıfırlar
    naraSifirla();
    NaraTest.tetikle('yaklasma', t0 + 80000);
    o.i1 = !!D.son;
    startGame(); game.ghosts = []; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9;
    o.i2 = D.son === null && D.balon === null;
  } catch (e) {
    o.hata = String((e && e.stack) || e);
  } finally {
    audio.playSample = asilCal; audio.enabled = asilAcik;
    if (P && asilKar) P.charKey = asilKar;
    game.ghosts = [];
  }
  return o;
});

sina('a) NARA_VERI: 12 avcı × 8 nara; her birinde ≥4 yaklasma, ≥2 elit; her ses dosyası diskte', () => {
  const k = Object.keys(veri);
  assert.equal(k.length, 12, `avcı sayısı ${k.length}`);
  for (const ch of k) {
    const l = veri[ch];
    assert.equal(l.length, 8, `${ch}: ${l.length} nara`);
    const y = l.filter((n) => n.an === 'yaklasma').length, e = l.filter((n) => n.an === 'elit').length;
    assert.ok(y >= 4, `${ch}: yaklasma ${y}`);
    assert.ok(e >= 2, `${ch}: elit ${e}`);
    assert.equal(y + e, 8, `${ch}: bilinmeyen an`);
    for (const n of l) {
      assert.ok(typeof n.yazi === 'string' && n.yazi.trim(), `${ch}: yazı boş`);
      assert.ok(typeof n.ses === 'string' && n.ses.startsWith('sfx/nara/') && n.ses.endsWith('.m4a'), `${ch}: ses yolu ${n.ses}`);
      assert.ok(fs.existsSync(path.join(WWW, n.ses)), `${ch}: ${n.ses} yok`);
    }
  }
});
sina('b) 6 sn yakında hayalet yokken 200 px\'e giren hayalet yaklasma narası tetikler; balon 1,6 sn', () => {
  assert.ok(!s.hata, s.hata);
  assert.equal(s.yakin, 300, 'NARA.YAKIN');
  assert.equal(s.uzak, null, 'uzaktaki hayalet nara attırdı');
  assert.equal(s.erken, null, '6 sn dolmadan nara');
  assert.ok(s.b.son, 'nara yok');
  assert.equal(s.b.son.an, 'yaklasma');
  assert.equal(s.b.son.t, s.b.t);
  assert.ok(s.b.balon, 'balon yok');
  assert.equal(s.b.balon.sure, 1.6);
  assert.equal(s.b.balon.yazi, s.b.son.yazi);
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
sina('f) ses kapalıyken ses çalmaz, hata yok, balon çizilir; açıkken 0,9 × sfx ile çalar; Arapça yazıda rtl', () => {
  assert.ok(!s.hata, s.hata);
  assert.equal(s.f.hata, null, s.f.hata);
  assert.equal(s.f.kapaliCal, 0, 'ses kapalıyken çaldı');
  assert.ok(s.f.kapaliBalon, 'balon yok');
  assert.ok(s.f.ciz && s.f.ciz.length === 1 && s.f.ciz[0].m === s.f.yazi, `balon yazısı: ${JSON.stringify(s.f.ciz)}`);
  assert.ok(/15px/.test(s.f.ciz[0].font), `yazı tipi ${s.f.ciz[0].font}`);
  assert.equal(s.f.cizSonra, 0, '1,6 sn sonra çizildi');
  if (s.f.rtl) {
    assert.equal(s.f.rtl.ciz.length, 1, 'rtl balon çizilmedi');
    const ar = /[\u0600-\u06FF]/.test(s.f.rtl.yazi);
    assert.equal(s.f.rtl.ciz[0].dir, ar ? 'rtl' : 'ltr', `yön ${s.f.rtl.ciz[0].dir}`);
  }
  assert.equal(s.f.acik.length, 1, `açık ses çağrısı ${s.f.acik.length}`);
  assert.ok(String(s.f.acik[0].k).startsWith('nara:sfx/nara/'), `anahtar ${s.f.acik[0].k}`);
  assert.ok(Math.abs(s.f.acik[0].v - s.f.beklenenV) < 1e-9, `düzey ${s.f.acik[0].v}`);
});
sina('g) nara.js\'de Math.random yok; index.html ve game.js bağlantıları yerinde', () => {
  assert.ok(!/Math\.random/.test(fs.readFileSync(path.join(WWW, 'nara.js'), 'utf8').replace(/\/\/[^\n]*/g, '')), 'nara.js');
  const html = fs.readFileSync(path.join(WWW, 'index.html'), 'utf8');
  assert.ok(html.indexOf('<script src="arac.js"></script>\n<script src="nara-veri.js"></script>\n<script src="nara.js"></script>') >= 0, 'index.html betik sırası');
  const oyun = fs.readFileSync(path.join(WWW, 'game.js'), 'utf8');
  assert.ok(oyun.includes('naraGuncelle(dt, now); // NARA1'), 'update');
  assert.ok(oyun.includes('naraCiz(ctx, performance.now()); // NARA1'), 'render');
  assert.ok(oyun.includes('naraSifirla(); // NARA1'), 'startGame');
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
