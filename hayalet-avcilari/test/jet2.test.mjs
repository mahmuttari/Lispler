// Hayalet Avcıları — JET2 (12 Aralık 2026, kullanıcı: "jetpack hala biçimsiz"): jet çanta YEN1'in yeni avcı modelleri ve KMR3'ün 55°
// kamerasıyla başı örtüyor, arkadan bakışta itici yerine askılı yüz görünüyordu. Düzeltme (www/arac.js): ARAC_JET_SIRT küçültüldü ve
// omuzdan bele indirildi (k 0.58 → 0.46, dy 6 → 0); çanta gövdesi avcının bakışıyla döner (govdeA = π/2 − aci3d).
// Ayar 12 avcı × 6 yön görüntüyle seçildi (oyunun kendi render() yolu). Altyapı arc6.test.mjs ile aynıdır.
// Çalıştırma: node test/jet2.test.mjs   (Playwright + Chromium gerekir; WebGL için swiftshader)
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
  try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { basarisiz++; sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); }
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
await p.waitForFunction(() => typeof startGame === 'function' && typeof aracKur === 'function' && typeof aracJetCiz === 'function');

// Avcı nişan (taret) yönüne bakar: aci3d = atan2(cos taretA, sin taretA). Altı bakış yönünde çantanın çizim çağrısı yakalanır.
const YON = [['asagi', 0], ['sag-asagi', Math.PI / 4], ['sag', Math.PI / 2], ['sag-yukari', 3 * Math.PI / 4], ['yukari', Math.PI], ['sol', -Math.PI / 2]];
const olc = await p.evaluate((YON) => {
  if (game.running) endGame(false);
  startGame(); game.level = 5; game.ghosts = []; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9;
  const T = aracKur(true, 'jet'); game.player.x = T.x; game.player.y = T.y; aracBin();
  const asil = window.aracGovdeCiz; let cagri = [];
  window.aracGovdeCiz = (c, TT, yuk, ek) => { cagri.push({ yuk, olcek: ek && ek.olcek, govdeA: ek && ek.govdeA }); };
  const cv = document.createElement('canvas').getContext('2d');
  const o = { yon: {} };
  for (const [ad, aci] of YON) {
    const ta = Math.atan2(Math.cos(aci), Math.sin(aci));
    T.govdeA = ta; T.taretA = ta; T.hedefA = ta; aracGuncelle(1 / 60); // hayalet yokken taret gövde yönüne döner (arc6 JET1 ile aynı)
    cagri = []; aracCiz(cv); aracUstCiz(cv);
    o.yon[ad] = { aci3d: game.player.aci3d, cagri: cagri.slice(), yukA: T.yukA || 0 };
  }
  window.aracGovdeCiz = asil;
  o.sirt = Object.assign({}, ARAC_JET_SIRT); o.olcek = ARAC_TURLERI.jet.olcek;
  aracIn(); return o;
}, YON);

const fark = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
sina('1) çanta küçük ve omuzdan bele: k 0.40–0.50, dy −4…4 (başı örtmez, ayağa düşmez)', () => {
  assert.ok(olc.sirt.k >= 0.4 && olc.sirt.k <= 0.5, JSON.stringify(olc.sirt));
  assert.ok(olc.sirt.dy >= -4 && olc.sirt.dy <= 4, JSON.stringify(olc.sirt));
});
sina('2) her bakışta çanta tam bir kez çizilir, ölçeği jet ölçeği × k', () => {
  for (const [ad] of YON) {
    const c = olc.yon[ad].cagri;
    assert.equal(c.length, 1, `${ad}: ${c.length} çağrı`);
    assert.ok(Math.abs(c[0].olcek - olc.olcek * olc.sirt.k) < 1e-9, `${ad}: ölçek ${c[0].olcek}`);
  }
});
sina('3) çanta gövdesi avcının bakışıyla döner: govdeA = π/2 − aci3d (aşağı π/2, sağ 0, yukarı −π/2, sol π)', () => {
  for (const [ad, aci] of YON) {
    const v = olc.yon[ad];
    assert.ok(fark(v.aci3d, aci) < 0.05, `${ad}: aci3d ${v.aci3d}`);
    assert.ok(fark(v.cagri[0].govdeA, Math.PI / 2 - v.aci3d) < 1e-6, `${ad}: govdeA ${v.cagri[0].govdeA}`);
  }
  assert.ok(fark(olc.yon.asagi.cagri[0].govdeA, Math.PI / 2) < 0.05 && fark(olc.yon.yukari.cagri[0].govdeA, -Math.PI / 2) < 0.05, 'aşağı/yukarı');
});
sina('4) çanta yüksekliği uçuş yüksekliği + dy (havada avcıyla birlikte)', () => {
  for (const [ad] of YON) {
    const v = olc.yon[ad];
    assert.ok(Math.abs(v.cagri[0].yuk - (v.yukA + olc.sirt.dy)) < 1e-6, `${ad}: yuk ${v.cagri[0].yuk} yukA ${v.yukA}`);
  }
});
sina('5) arac.js kodunda Math.random yok', () => {
  assert.ok(!/Math\.random/.test(fs.readFileSync(path.join(WWW, 'arac.js'), 'utf8').replace(/\/\/[^\n]*/g, '')));
});
sina('6) sayfa hatası yok', () => assert.equal(hatalar.length, 0, hatalar.slice(0, 2).join(' | ')));

await b.close(); sunucu.close();
for (const s of sonuclar) console.log(s);
console.log(basarisiz ? `JET2: ${sonuclar.length - basarisiz}/${sonuclar.length} — BAŞARISIZ` : `JET2: ${sonuclar.length}/${sonuclar.length} geçti`);
process.exit(basarisiz ? 1 : 0);
