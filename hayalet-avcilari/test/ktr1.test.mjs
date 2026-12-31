// KTR1/KTR2: karakter hareketi (yumuşak kalkış-duruş, gövde dönüşü, hedef tutma, dönmeden ateş yok) ve araç (binme atlayışı, dönüş, frenleme). 22 Ara 2026.
import assert from 'node:assert/strict'; import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const WWW = process.env.WWW || path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
let kaldi = 0; const sina = (ad, f) => { try { f(); console.log('✓ ' + ad); } catch (e) { kaldi++; console.log('✗ ' + ad + '\n   ' + e.message); } };
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp' };
const srv = http.createServer((q, r) => { const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html'); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
let pw; for (const y of ['playwright', 'file:///C:/dev/pw/node_modules/playwright/index.mjs']) { try { pw = await import(y); break; } catch { /* sıradaki */ } }
const b = await (pw.chromium || pw.default.chromium).launch(); const p = await b.newPage({ viewport: { width: 844, height: 390 }, hasTouch: true }); const hata = []; p.on('pageerror', (e) => hata.push(e.message));
await p.route(/googlesyndication|doubleclick|firestore\.googleapis\.com|gstatic/, (r) => r.abort());
await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); });
await p.goto(`http://127.0.0.1:${srv.address().port}/index.html?sunucu=0`); await p.waitForTimeout(2500);
await p.evaluate(async () => {
  save.playerName = 'D'; localStorage.setItem(VERSION_KEY, APP_VERSION); startGame(); await new Promise((r) => setTimeout(r, 6000));
  window.requestAnimationFrame = () => 0; await new Promise((r) => setTimeout(r, 200));
  const P = game.player, bos = (x, y, r) => !collidesWalls(x, y, r) && !kopruluSuCarpar(x, y, r);
  let yer = null; for (let y = 150; y < game.worldH - 150 && !yer; y += 40) for (let x = 300; x < game.worldW - 300; x += 40) { let ok = true; for (let i = -5; i <= 5 && ok; i++) for (let j = -3; j <= 3; j++) if (!bos(x + i * 35, y + j * 35, 24)) { ok = false; break; } if (ok) { yer = { x, y }; break; } }
  window.S = { yer, now: performance.now(), dt: 1 / 60, git() { P.x = yer.x; P.y = yer.y; game._girdi = null; P._govdeAci = undefined; },
    kare() { S.now += 1000 / 60; game.ghosts = game.ghosts.filter((g) => g.__t); for (const g of game.ghosts) { g.x = g.__x; g.y = g.__y; g.hp = 9999; } game.spawnTimer = 1e9; P.invuln = 9; game.bot = game.bot2 = null; update(1 / 60, S.now); },
    hayalet(x, y) { const g = { x: yer.x + x, y: yer.y + y, __x: yer.x + x, __y: yer.y + y, __t: 1, r: 18, size: 44, speed: 0, hp: 9999, maxHp: 9999, nextSound: 1e12 }; game.ghosts.push(g); return g; } };
});
// gerçek girdi: dokunmatik çubuk (pointer olayları) ve klavye
const kutu = await p.locator('#joystick').boundingBox(); const m = { x: kutu.x + kutu.width / 2, y: kutu.y + kutu.height / 2 };
const olc = () => p.evaluate(() => { S.git(); const h = []; for (let i = 0; i < 10; i++) { const x = game.player.x; S.kare(); h.push(Math.round((game.player.x - x) * 60)); } return h; });
const dur = () => p.evaluate(() => { const h = []; for (let i = 0; i < 8; i++) { const x = game.player.x; S.kare(); h.push(Math.round((game.player.x - x) * 60)); } return h; });
const cdp = await p.context().newCDPSession(p);
await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [m] }); await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: m.x + 120, y: m.y }] });
const dok = await olc(); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); const dokDur = await dur();
await p.keyboard.down('ArrowRight'); const kla = await olc(); await p.keyboard.up('ArrowRight'); const klaDur = await dur();
console.log('dokunmatik', dok, dokDur, 'klavye', kla, klaDur);
for (const [ad, h, d] of [['dokunmatik', dok, dokDur], ['klavye', kla, klaDur]]) sina(`${ad}: ilk kare tam hız değil, 7 karede tam hız, bırakınca en çok 5 karede durur`, () => {
  const tam = Math.max(...h); assert.ok(tam > 100); assert.ok(h[0] > 0 && h[0] < tam * 0.6, h[0]); assert.ok(h[6] >= tam - 1); for (let i = 1; i < h.length; i++) assert.ok(h[i] >= h[i - 1] - 1); assert.equal(d[5], 0); assert.ok(d[0] < tam); });

const r = await p.evaluate(() => {
  const P = game.player, o = {}, fark = (a, c) => Math.abs(Math.atan2(Math.sin(a - c), Math.cos(a - c)));
  // dönüş süresi ve pürüzsüzlüğü
  let a = 0, n = 0, once = 9, artan = 0; while (fark(Math.PI, a) > 0.05 && n < 60) { const ad = donusAdim(Math.PI - a, 1 / 60); if (Math.abs(ad) > once + 1e-6) artan++; once = Math.abs(ad); a += ad; n++; } o.don = { n, artan };
  // dönmeden ateş yok
  const atisAci = []; const asil = window.fireProjectile; fireProjectile = function (h) { atisAci.push(fark(Math.atan2(h.x - P.x, h.y - P.y), P._govdeAci)); return asil(h); };
  S.git(); game.ghosts = []; for (let i = 0; i < 30; i++) S.kare(); P._govdeAci = Math.PI / 2; P.aci3d = Math.PI / 2; game.lastFire = 0; S.hayalet(-120, 0); let bek = 0; while (!atisAci.length && bek < 60) { S.kare(); bek++; } o.ilk = { bek, aci: atisAci[0] };
  // tek hedefte atış hızı: 10 sn'deki atış = süre / aralık
  atisAci.length = 0; for (let i = 0; i < 600; i++) S.kare(); o.atis = { n: atisAci.length, beklenen: 10000 / P.tepAyar.aralik };
  // hedef tutma: neredeyse eşit uzaklıktaki iki hayalet yer değiştirerek yaklaşır
  game.ghosts = []; game._atisHedef = null; const h1 = S.hayalet(-120, 0), h2 = S.hayalet(120, 0); let deg = 0, son = null;
  for (let i = 0; i < 300; i++) { const s = Math.sin(i / 10) * 8; h1.__x = S.yer.x - 120 - s; h2.__x = S.yer.x + 120 - s; S.kare(); if (son && game._atisHedef !== son) deg++; son = game._atisHedef; } o.degisim = deg;
  h1.__x = S.yer.x - 150; h2.__x = S.yer.x + 150; game._atisHedef = h1; h2.__x = S.yer.x + 60; S.kare(); S.kare(); o.yakinaGec = game._atisHedef === h2;
  fireProjectile = asil; game.ghosts = [];
  // araçlar
  o.arac = {};
  for (const kod of Object.keys(ARAC_TURLERI)) {
    const tr = ARAC_TURLERI[kod]; aracSifirla(); aracKur(true, kod, { x: S.yer.x, y: S.yer.y, a: 0 }); const T = aracTank; P.x = T.x - 60; P.y = T.y; const x0 = P.x;
    aracBin(); const g0 = aracGecisPoz(), y = []; for (let i = 0; i < 25; i++) { S.kare(); const g = aracGecisPoz(); if (g) y.push(g.x); }
    let enBuyuk = 0; for (let i = 1; i < y.length; i++) enBuyuk = Math.max(enBuyuk, Math.abs(y[i] - y[i - 1]));
    T.x = S.yer.x; T.y = S.yer.y; T.govdeA = 0; T.donV = 0; game.inputDir.x = -1; let i = 0; for (; i < 300 && Math.abs(aracAciFark(T.govdeA, Math.PI)) > 0.1; i++) S.kare(); const ters = i / 60;
    T.x = S.yer.x; T.y = S.yer.y; T.hiz = tr.hiz; if (tr.kayma) { T.vx = -tr.hiz; T.vy = 0; } game.inputDir.x = 0; for (i = 0; i < 300 && T.hiz > 5; i++) S.kare(); const durus = i / 60;
    const indi = aracIn(), c0 = aracGecisPoz(); for (i = 0; i < 25; i++) S.kare();
    o.arac[kod] = { bas: Math.round(Math.abs(g0.x - x0)), kare: y.length, enBuyuk: Math.round(enBuyuk), ters, durus, indi, inis: !!c0, bitti: aracGecisPoz() === null };
  }
  aracSifirla(); return o;
});
await b.close(); srv.close(); console.log(JSON.stringify(r));
sina('180° gövde dönüşü 0,2-0,4 sn, hedefe yaklaşırken yavaşlar', () => { assert.ok(r.don.n >= 12 && r.don.n <= 24, r.don.n); assert.equal(r.don.artan, 0); });
sina('arkadaki hayalete ilk mermi gövde döndükten sonra, en çok 0,25 sn içinde çıkar', () => { assert.ok(r.ilk.aci < 0.5, r.ilk.aci); assert.ok(r.ilk.bek >= 3 && r.ilk.bek <= 15, r.ilk.bek); });
sina('tek hedefte atış hızı düşmedi', () => assert.ok(r.atis.n >= r.atis.beklenen * 0.9, JSON.stringify(r.atis)));
sina('eşit uzaklıkta iki hayalet arasında gidip gelmez; dibe girene geçer', () => { assert.ok(r.degisim <= 1, r.degisim); assert.equal(r.yakinaGec, true); });
sina('10 araçta binme ve inme atlayışı; tek karede sıçrama yok', () => { for (const [k, a] of Object.entries(r.arac)) { assert.ok(a.bas <= 1, k); assert.ok(a.kare >= 15, k); assert.ok(a.enBuyuk <= 9, k + a.enBuyuk); assert.ok(a.indi && a.inis && a.bitti, k); } });
sina('araçlar geri dönüşü 1,5 sn, durmayı 1 sn içinde bitirir', () => { for (const [k, a] of Object.entries(r.arac)) { assert.ok(a.ters <= 1.55, k + a.ters); assert.ok(a.durus <= 1, k + a.durus); } });
sina('sayfa hatası yok', () => assert.deepEqual(hata, []));
console.log(kaldi ? kaldi + ' KALDI' : 'HEPSİ GEÇTİ'); process.exit(kaldi ? 1 : 0);
