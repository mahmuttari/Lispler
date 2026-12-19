// Hayalet Avcıları — NARA-AG (kullanıcı: "karakterler birbirlerinin diyaloglarını duymuyorlar online oyunda"): çevrimiçi oyunda
// karakter sözü öbür oyunculara gider (oyuncu kaydında nr = sıra × 64 + söz dizini). Altyapı nara1.test.mjs ile aynıdır;
// Firebase'e bağlanılmaz, uzak oyuncu kaydı uzakOyunculariGuncelle'ye elle verilir.
// Çalıştırma: node test/nara-ag.test.mjs   (Playwright + Chromium gerekir)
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
await p.waitForFunction(() => typeof startGame === 'function' && typeof naraAgDeger === 'function' && typeof naraUzakGeldi === 'function'
  && typeof uzakOyunculariGuncelle === 'function' && typeof naraSifirla === 'function' && window.NaraTest && typeof NARA_VERI !== 'undefined'
  && window.UcAvci && UcAvci.hazir, null, { timeout: 60000 });

const s = await p.evaluate(() => {
  const o = {};
  const asilCal = audio.playSample, asilAcik = audio.enabled, asilUid = online.uid, asilUzak = online.remotePlayers;
  const asilSes = save.karakterSes, asilYazi = save.karakterYazi;
  const eklenen = [];
  try {
    if (game.running) endGame(false);
    startGame(); game.ghosts = []; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9;
    const P = game.player;
    if (!NARA_VERI[P.charKey]) P.charKey = Object.keys(NARA_VERI)[0];
    const cal = [];
    audio.playSample = function (k, v) { cal.push({ k, v }); return true; };
    // a) naraTetikle sonrası ağ değeri artar
    const a0 = naraAgDeger();
    const son = NaraTest.tetikle('yaklasma', performance.now());
    const a1 = naraAgDeger();
    o.a = { a0, a1, i: son ? son.i : null };
    // b) ilk nr yalnız kaydedilir, ikinci farklı nr bir kez çalar
    naraSifirla(); cal.length = 0;
    const kar = NARA_VERI.ponko ? 'ponko' : Object.keys(NARA_VERI)[0];
    const liste = NARA_VERI[kar];
    for (const n of liste) { const k = 'nara:' + n.ses; if (!audio.samples[k]) { audio.samples[k] = {}; eklenen.push(k); } }
    audio.enabled = true; save.karakterSes = true; save.karakterYazi = true;
    online.uid = 'benim_uid'; online.remotePlayers = {};
    const oyuncular = (nr) => ({ diger_uid: { name: 'Arkadaş', charKey: kar, costumeIdx: 0, hp: 3, maxHp: 3, nr } });
    uzakOyunculariGuncelle(oyuncular(5 * 64 + 1));
    o.b = { ilk: cal.length };
    uzakOyunculariGuncelle(oyuncular(6 * 64 + 2));
    o.b.ikinci = cal.slice();
    o.b.beklenK = 'nara:' + liste[2].ses;
    o.b.beklenV = 0.9 * 0.7 * audio._v('sfx');
    const el = document.getElementById('karakter-soz');
    o.b.yazi = el ? el.textContent : '';
    o.b.gorunur = !!el && !el.hidden;
    o.b.ad = CHARACTERS[kar].name;
    o.b.soz = liste[2].yazi;
    uzakOyunculariGuncelle(oyuncular(6 * 64 + 2));
    o.b.ayni = cal.length;
    // c) karakterSes=false iken ses çalmaz (yazı yine görünür)
    save.karakterSes = false;
    uzakOyunculariGuncelle(oyuncular(7 * 64 + 3));
    o.c = { cal: cal.length, yazi: el ? el.textContent : '', bek: liste[3].yazi };
  } catch (e) {
    o.hata = String((e && e.stack) || e);
  } finally {
    audio.playSample = asilCal; audio.enabled = asilAcik;
    online.uid = asilUid; online.remotePlayers = asilUzak;
    save.karakterSes = asilSes; save.karakterYazi = asilYazi;
    for (const k of eklenen) delete audio.samples[k];
    naraSifirla();
    game.ghosts = [];
  }
  return o;
});

sina('a) naraTetikle sonrası naraAgDeger artar ve %64 söz dizinine eşittir', () => {
  assert.ok(!s.hata, s.hata);
  assert.ok(Number.isInteger(s.a.i), 'söz yok');
  assert.ok(s.a.a1 >= 0 && s.a.a1 <= 64000, `değer ${s.a.a1}`);
  assert.equal(s.a.a1 % 64, s.a.i, 'dizin');
  const bekSira = s.a.a0 < 0 ? 1 : (Math.floor(s.a.a0 / 64) + 1) % 1000;
  assert.equal(Math.floor(s.a.a1 / 64), bekSira, `sıra ${s.a.a0} → ${s.a.a1}`);
});
sina('b) ilk nr çalmaz; ikinci farklı nr bir kez %70 şiddetle çalar, yazıda avcı adı ve söz görünür', () => {
  assert.ok(!s.hata, s.hata);
  assert.equal(s.b.ilk, 0, 'ilk görülen değer çaldı');
  assert.equal(s.b.ikinci.length, 1, `çalma sayısı ${s.b.ikinci.length}`);
  assert.equal(s.b.ikinci[0].k, s.b.beklenK, 'ses anahtarı');
  assert.ok(Math.abs(s.b.ikinci[0].v - s.b.beklenV) < 1e-9, `düzey ${s.b.ikinci[0].v}`);
  assert.ok(s.b.gorunur, 'şerit görünmüyor');
  assert.ok(s.b.yazi.includes(s.b.ad), `avcı adı yok: ${s.b.yazi}`);
  assert.ok(s.b.yazi.includes(s.b.soz), 'söz yok');
  assert.equal(s.b.ayni, 1, 'aynı değer yeniden çaldı');
});
sina('c) karakterSes=false iken uzak söz sesi çalmaz', () => {
  assert.ok(!s.hata, s.hata);
  assert.equal(s.c.cal, 1, 'ses kapalıyken çaldı');
  assert.ok(s.c.yazi.includes(s.c.bek), 'yazı gösterilmedi');
});
sina('d) kurallar JSON olarak ayrışır ve nr satırı vardır', () => {
  const k = JSON.parse(fs.readFileSync(path.join(KOK, 'firebase', 'database.rules.json'), 'utf8'));
  const nr = k.rules.rooms.$roomId.players.$uid.nr;
  assert.ok(nr && /64000/.test(nr['.validate']) && /isNumber/.test(nr['.validate']), 'nr kuralı');
  const oyun = fs.readFileSync(path.join(WWW, 'game.js'), 'utf8');
  assert.ok(oyun.includes('naraGonder(); // NARA-AG'), 'naraGonder çağrısı');
  assert.ok(!/Math\.random/.test(fs.readFileSync(path.join(WWW, 'nara.js'), 'utf8').replace(/\/\/[^\n]*/g, '')), 'nara.js Math.random');
});
sina('e) sayfa hatası yok', () => assert.equal(hatalar.length, 0, hatalar.slice(0, 2).join(' | ')));

await b.close(); sunucu.close();
for (const x of sonuclar) console.log(x);
console.log(basarisiz ? `NARA-AG: ${sonuclar.length - basarisiz}/${sonuclar.length} — BAŞARISIZ` : `NARA-AG: ${sonuclar.length}/${sonuclar.length} geçti`);
process.exit(basarisiz ? 1 : 0);
