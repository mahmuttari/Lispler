// Hayalet Avcıları — DNT-D (12 Aralık 2026): Fable 5.2 denetiminin D grubu düzeltmelerinin sınaması.
// Çalıştırma: node test/dnt-d.test.mjs   (Playwright + Chromium; WebGL için swiftshader)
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
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^[/]+/, '') || 'index.html');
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
await p.route(/gstatic[.]com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
await p.goto(adres, { waitUntil: 'load' });
await p.waitForFunction(() => typeof startGame === 'function' && typeof aeSimsekVur === 'function' && typeof gorselKucuk === 'function' && typeof hostOl === 'function' && typeof zeminKatmaniTest === 'object');

// D1-16: gorselKucuk önbelleği 7. boyutta tümden silinmez
const r16 = await p.evaluate(() => {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  c.getContext('2d').fillRect(10, 10, 20, 20);
  const e = {};
  for (let s = 10; s <= 16; s++) e[s] = gorselKucuk(c, s, s, 1);
  return gorselKucuk(c, 11, 11, 1) === e[11];
});
sina('D1-16) gorselKucuk: yalnız en eski boyut düşer, öteki kopyalar kalır', () => assert.equal(r16, true));

// D1-6: şimşekler 40 ms arayla
const r6 = await p.evaluate(() => {
  const t0 = performance.now();
  aeSimsekVur({ x: 10, y: 10 }, 3);
  const e = AE.efektler[AE.efektler.length - 1];
  return { tur: e.tur, fark: e.bas - t0 };
});
sina('D1-6) aeSimsekVur: sıradaki yıldırımın başlangıcı gecikir', () => { assert.equal(r6.tur, 'simsek'); assert.ok(r6.fark >= 110, String(r6.fark)); });

// D1-10: önizleme döngüsü hata sonrası sürer
const r10 = await p.evaluate(async () => {
  if (_onizlemeAzHareket) return { atla: true };
  const el = document.createElement('div');
  el.style.cssText = 'position:absolute;left:0;top:0;width:80px;height:80px;z-index:99';
  document.body.appendChild(el);
  const asil = window.drawCharacter; let n = 0;
  window.drawCharacter = () => { n++; throw new Error('dnt-d deneme'); };
  try { canliOnizleme(el, 'kinkin', 0, { atis: false }); } catch (_) { /* az hareket */ }
  await new Promise((r) => setTimeout(r, 400));
  const n1 = n;
  await new Promise((r) => setTimeout(r, 400));
  const n2 = n;
  window.drawCharacter = asil; canliOnizlemeTemizle(el); el.remove();
  return { n1, n2 };
});
sina('D1-10) canliOnizlemeDongu: çizim hatası döngüyü durdurmaz', () => { if (r10.atla) return; assert.ok(r10.n1 > 0 && r10.n2 > r10.n1, JSON.stringify(r10)); });

// D1-1: önizleme durum kayıtları sınırlı
const r1 = await p.evaluate(async () => {
  const U = window.UcAvci;
  if (!U || !U.hazir || !U._test || !U._test.durumSay) return { atla: 'uc' };
  const c0 = document.createElement('canvas'); c0.width = 64; c0.height = 72;
  U.ciz(c0.getContext('2d'), { charKey: 'kinkin', costumeIdx: 0, size: 60, x: 32, y: 40, kimlik: 'onizleme-dntd-x' });
  await Promise.race([U._test.avciGlbBekle('kinkin'), new Promise((r) => setTimeout(r, 10000))]);
  if (!U._test.modelHazir('kinkin', 0)) return { atla: 'model' };
  for (let i = 0; i < 140; i++) {
    const c = document.createElement('canvas'); c.width = 64; c.height = 72;
    U.ciz(c.getContext('2d'), { charKey: 'kinkin', costumeIdx: 0, size: 60, x: 32, y: 40, kimlik: 'onizleme-dntd-' + i });
  }
  return { say: U._test.durumSay() };
});
sina('D1-1) tek seferlik önizlemeler durum kaydını sınırsız büyütmez', () => { if (r1.atla) return; assert.ok(r1.say <= 96, String(r1.say)); });

await p.evaluate(() => {
  save.selectedChar = 'kinkin';
  startGame();
  game.ghosts = []; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9; game.enemyProjectiles = []; game.player.invuln = 1e9;
});

// D1-5 ve D1-4: hafif kip geri döner; oyun dışı 3D süresi sayılmaz
const r45 = await p.evaluate(() => {
  const U = window.UcAvci;
  if (!U || !U.hazir || !U._test) return { atla: true };
  U._test.ilkOyunCiz(0);
  for (let i = 0; i < 12; i++) { U.sureEkle(80); U.kareBitti(100); }
  const hafifOldu = U._sayac().hafif;
  let n = 0;
  while (U._sayac().hafif && n < 400) { U.kareBitti(10); n++; }
  const dondu = !U._sayac().hafif;
  game.running = false; U.sureEkle(1e6); game.running = true;
  for (let i = 0; i < 12; i++) U.kareBitti(50);
  return { hafifOldu, dondu, sonra: U._sayac().hafif };
});
sina('D1-5) hafif kip, kareler hızlanınca kademeli kapanır', () => { if (r45.atla) return; assert.equal(r45.hafifOldu, true); assert.equal(r45.dondu, true); });
sina('D1-4) menüde biriken 3D süresi ilk oyun karesinde hafif kipi tetiklemez', () => { if (r45.atla) return; assert.equal(r45.sonra, false); });

// D2-1: kurucu devri bölge sayaçlarını kurar
const r21 = await p.evaluate(() => {
  const g = game;
  if (!Array.isArray(g.kopruAcik) || !g.bolgeTemiz || !g._yolculukDuzen) return { atla: true };
  const eskiOda = online.cachedRoom;
  g.kopruAcik = [true, true, true, false, false, false];
  for (let z = 1; z <= 6; z++) { g.bolgeTemiz[z] = false; g.bolgeDogan[z] = 0; }
  g.ghosts = [{ x: g._yolculukDuzen.zones[3].x0 + 50, y: 500, hp: 1, maxHp: 1, size: 40, _idx: 7 }];
  online.mode = 'client'; online.roomId = null; online.cachedRoom = { yj: 3 };
  try { hostOl(); } finally { online.mode = null; online.cachedRoom = eskiOda; }
  const r = { t: [1, 2, 3, 4].map((z) => g.bolgeTemiz[z]), dogan1: g.bolgeDogan[1], kota1: g.bolgeKota[1], gb: g.ghosts[0].bolge };
  g.ghosts = [];
  return r;
});
sina('D2-1) hostOl: açık köprülü bölgeler temiz, kota dolu; devralınan hayalete bölge', () => {
  if (r21.atla) return;
  assert.deepEqual(r21.t, [true, true, true, false]);
  assert.equal(r21.dogan1, r21.kota1); assert.equal(r21.gb, 4);
});

// D2-3: tak resmi yokken ayaklar görünür
const r23 = await p.evaluate(() => {
  const d = game._yolculukDuzen, t = d && yolculukTakYer(d);
  if (!t) return { atla: true };
  const asil = window.gorsel;
  window.gorsel = (k) => (String(k).indexOf('tak-') === 0 ? null : asil(k));
  const cam = game.camera, W = game.W, H = game.H;
  game.camera = { x: t.cx - 200, y: t.cy - 200 }; game.W = 400; game.H = 400;
  const c = document.createElement('canvas'); c.width = c.height = 400;
  const x = c.getContext('2d'); x.translate(-game.camera.x, -game.camera.y);
  try { yolculukTemaParcalariCiz(x, 'arka'); } finally { window.gorsel = asil; game.camera = cam; game.W = W; game.H = H; }
  const px = Math.round(t.arka.x - (t.cx - 200)), py = Math.round(t.arka.y - 40 - (t.cy - 200));
  return { alfa: c.getContext('2d').getImageData(px, py, 1, 1).data[3] };
});
sina('D2-3) tak resmi yokken katı ayaklar yedek çizimle görünür', () => { if (r23.atla) return; assert.ok(r23.alfa > 0, String(r23.alfa)); });

// D2-4: tuval kurulamayınca her karede yeniden denenmez
const r24 = await p.evaluate(() => {
  const orig = document.createElement; let n = 0;
  document.createElement = function (t, ...a) { const el = orig.call(document, t, ...a); if (String(t).toLowerCase() === 'canvas') { n++; el.getContext = () => null; } return el; };
  const o = { x: 0, y: 0, w: 50, h: 50, tur: 'diken', tema: 0, tohum: 1, bicim: [{ t: 'e', x: 25, y: 25, rx: 20, ry: 20 }] };
  let a, c, n1;
  try { a = engelResmi(o); n1 = n; c = engelResmi(o); } finally { document.createElement = orig; }
  return { a: a === null, c: c === null, n1, n2: n };
});
sina('D2-4) engelResmi: başarısız tuval denemesi hatırlanır', () => { assert.equal(r24.a, true); assert.equal(r24.c, true); assert.equal(r24.n1, 1); assert.equal(r24.n2, 1); });

// D2-9: boss ölünce bulut yerinden atlamaz
const r29 = await p.evaluate(() => {
  game.ghosts = []; havaKur();
  const bl = havaBulutDogur(); bl.boss = true; bl.sayac = 99; bl.x = game.camera.x + game.W / 2;
  bl.y = game.camera.y + 0.3 * game.H; const y0 = bl.y;
  havaGuncelle(0.016);
  return { fark: Math.abs(bl.y - y0), boss: bl.boss };
});
sina('D2-9) bulut boss kipinden gezgine geçerken zıplamaz', () => { assert.ok(r29.fark < 3, String(r29.fark)); assert.equal(r29.boss, false); });

// D1-9: dikey köprü ekseni
const r9 = await p.evaluate(() => {
  const k = zeminKatmaniTest.kopruYakin;
  if (typeof k !== 'function') return { yok: true };
  const eski = game.kopruler;
  game.kopruler = [{ yatay: false, a: 100, b: 300, c: 500 }];
  const r = { ic: k(500, 200), dis: k(200, 500) };
  game.kopruler = eski;
  return r;
});
sina('D1-9) kopruYakin dikey köprüde ekseni doğru alır', () => { assert.ok(!r9.yok); assert.equal(r9.ic, true); assert.equal(r9.dis, false); });

// D2-2: gizli sekmede ses kaynağı başlatılmaz
const r22 = await p.evaluate(() => {
  audio.enabled = true; audio.init();
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
  audio.sesGunlugu = [];
  let s;
  try { s = [audio.click(), audio.hit(), audio.pickup(), audio.gem()]; } finally { delete document.hidden; }
  const gunluk = audio.sesGunlugu.length;
  audio.sesGunlugu = null;
  return { s, gunluk, ctx: !!audio.ctx };
});
sina('D2-2) sekme gizliyken efektler kuyruğa girmez', () => { if (!r22.ctx) return; assert.deepEqual(r22.s, [false, false, false, false]); assert.equal(r22.gunluk, 0); });

// D2-8: yol açarken kaldırılan süsün resmi de kalkar
const r28 = await p.evaluate(() => {
  if (!game._yolculukDuzen) return { atla: true };
  const bicim = [{ t: 'k', x: 0, y: 0, w: 200, h: 1000, rr: 0 }];
  game.walls.push({ x: 1000, y: 0, w: 200, h: 1000, donati: true, aile: 'yama', derinlik: 0, tohum: 1, bicim, carpisma: bicim.map((q) => ({ ...q })) });
  game._yolculukDonatilar = (game._yolculukDonatilar || []).concat([{ tur: 'fici', x: 1100, y: 500, w: 200, h: 1000, bolge: 1 }]);
  yolculukYoluGarantile();
  return { duvar: game.walls.some((o) => o.x === 1000 && o.w === 200 && o.donati), resim: game._yolculukDonatilar.some((q) => q.x === 1100 && q.w === 200) };
});
sina('D2-8) yolculukYoluGarantile: süs kutusuyla birlikte resmi de kalkar', () => { if (r28.atla) return; assert.equal(r28.duvar, false); assert.equal(r28.resim, false); });

sina('sayfa hatası yok', () => assert.equal(hatalar.length, 0, hatalar.slice(0, 2).join(' | ')));

await b.close(); sunucu.close();
for (const s of sonuclar) console.log(s);
console.log(basarisiz ? `DNT-D: ${sonuclar.length - basarisiz}/${sonuclar.length} — BAŞARISIZ` : `DNT-D: ${sonuclar.length}/${sonuclar.length} geçti`);
process.exit(basarisiz ? 1 : 0);
