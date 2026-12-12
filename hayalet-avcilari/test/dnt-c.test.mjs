// Hayalet Avcıları — DNT-C (12 Aralık 2026, Fable 5.2 denetimi, C grubu): doğrulanıp düzeltilen bulguların sınamaları.
// 1 killGhost dizide olmayan hayalette sondaki hayaleti silmez (Çağıran ölünce totemi vurulsa da); 2 ctx.roundRect yokken araç çubuğu ve
// yedek tank hata atmaz; 3 araçtayken portala kendiliğinden yürüyüş ilerler; 4 mağaza kapalıyken Tava tanıtımı çizilmez; 5 duraklat ve
// menüye dönüşte araç sesi susar; 7 bölüm geçişinde etkin totemler silinir (bekleme kalır); 8 köprüden düşme timsahının kimliği var.
// Çalıştırma: node test/dnt-c.test.mjs   (Playwright + Chromium gerekir; altyapı azr1.test.mjs ile aynı)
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
await p.waitForFunction(() => typeof startGame === 'function' && typeof aracKur === 'function' && typeof totemVur === 'function' && typeof suyaDus === 'function' && typeof elitKur === 'function');

// 4) mağaza kapalıyken Tava tanıtımı çizilmez
const tava = await p.evaluate(async () => {
  const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
  window.__tavaSay = 0;
  if (typeof tavaTanitimCiz === 'function') {
    const asil = tavaTanitimCiz;
    tavaTanitimCiz = function (...a) { window.__tavaSay++; return asil.apply(this, a); };
  }
  openShop();
  await bekle(500);
  const acikken = window.__tavaSay;
  const tuval = !!document.querySelector('#shop-content canvas');
  showScreen('screen-menu');
  await bekle(150);
  window.__tavaSay = 0;
  await bekle(600);
  return { acikken, tuval, kapali: window.__tavaSay };
});
sina('4) Tava tanıtımı mağaza açıkken çizilir, mağaza kapanınca (tuval DOM’da kalsa da) çizilmez', () => {
  assert.equal(tava.tuval, true, 'tava tuvali yok');
  assert.ok(tava.acikken > 0, String(tava.acikken));
  assert.equal(tava.kapali, 0);
});

// 2) ctx.roundRect yokken araç çubuğu ve yedek tank
const rr = await p.evaluate(() => {
  const cv = document.createElement('canvas'); cv.width = 200; cv.height = 200;
  const c = cv.getContext('2d');
  Object.defineProperty(c, 'roundRect', { value: undefined, configurable: true });
  const T = { tur: 'tank', x: 100, y: 120, govdeA: 0, taretA: 0, geriT: 0, hp: 50, maxHp: 100, seviye: 0, icinde: true, bindi: true };
  const r = {};
  try { aracCubukCiz(c, T, performance.now()); r.cubuk = 'ok'; } catch (e) { r.cubuk = e.message; }
  try { aracYedekCiz(c, T, 0); r.yedek = 'ok'; } catch (e) { r.yedek = e.message; }
  return r;
});
sina('2) roundRect olmayan bağlamda aracCubukCiz ve aracYedekCiz hata atmaz', () => {
  assert.equal(rr.cubuk, 'ok'); assert.equal(rr.yedek, 'ok');
});

// 1) Çağıran ölünce totemi vurulsa da sondaki hayalet silinmez
const k1 = await p.evaluate(() => {
  save.selectedChar = 'kinkin';
  startGame();
  game.ghosts = []; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9; game.enemyProjectiles = [];
  const P = game.player;
  const c = { x: P.x + 200, y: P.y, r: 22, size: 40, speed: 50, hp: 3, maxHp: 3, nextSound: 1e15 };
  game.ghosts.push(c);
  elitKur(c, 'cagiran', 1, 0, '-');
  const totem = game.ghosts.find((o) => o.totem);
  const son = { x: P.x + 420, y: P.y, r: 22, size: 40, speed: 0, hp: 5, maxHp: 5, nextSound: 1e15 };
  game.ghosts.push(son);
  const r = { totemVardi: !!totem };
  if (totem) totem.hp = 1;
  c.hp = 0; killGhost(c, game.ghosts.indexOf(c));
  const caught0 = game.totalCaught;
  const tt = { bossOran: 0, bossTavan: 0.1, vurus: 0 };
  r.ver = totem ? totemVur(tt, totem, 5) : -1;
  r.totemVarMi = game.ghosts.includes(totem);
  r.sonVar = game.ghosts.includes(son);
  r.caughtDelta = game.totalCaught - caught0;
  killGhost({ x: 0, y: 0, hp: 0, maxHp: 1, size: 40, r: 22 }, -1);
  r.sonVar2 = game.ghosts.includes(son);
  r.caught2 = game.totalCaught - caught0;
  game.ghosts = []; P.invuln = 99;
  return r;
});
sina('1) Çağıran ölünce totemine gelen vuruş etkisiz; sondaki hayalet silinmez, yakalama sayılmaz; killGhost(…, -1) etkisiz', () => {
  assert.equal(k1.totemVardi, true);
  assert.equal(k1.totemVarMi, false);
  assert.equal(k1.ver, 0);
  assert.equal(k1.sonVar, true);
  assert.equal(k1.caughtDelta, 0);
  assert.equal(k1.sonVar2, true);
  assert.equal(k1.caught2, 0);
});

// 8) köprüden düşme timsahının kimliği
const dus = await p.evaluate(() => {
  const P = game.player;
  game.timsahlar = []; game._timsahSular = game.waters;
  const once = timsahDizisi().imza;
  suyaDus({ yatay: true, a: P.x - 50, b: P.x + 50, c: P.y });
  const tm = game.timsahlar[game.timsahlar.length - 1];
  const r = { once, id: tm && tm.id, imza: timsahDizisi().imza };
  P.dusus = null; game.timsahlar = []; P.invuln = 99;
  return r;
});
sina('8) suyaDus timsahı kimlik alır; timsahDizisi imzası boş listeden farklı', () => {
  assert.equal(typeof dus.id, 'number');
  assert.ok(dus.id > 0, String(dus.id));
  assert.notEqual(dus.imza, '');
  assert.notEqual(dus.imza, dus.once);
});

// 7) bölüm geçişinde etkin totemler silinir
const tot = await p.evaluate(() => {
  game.ghosts = [];
  const P = game.player;
  const S = totemDurum();
  S.t.ok = { tur: 'ok', x: P.x, y: P.y, t: 0, sure: 20, sv: 1, menzil: 220, aura: 0, hedef: 0, hasarEk: 0, emme: 0, yenile: false, yenSay: 0, bossTavan: 0.1, sayac: 0, tepki: 0, bossOran: 0, vurus: 0, tohum: 1 };
  S.bekle.ok = 50;
  S.oklar[0].act = true; S.oklar[0].tt = S.t.ok;
  S.simsekler[0].act = true;
  nextLevel();
  const S2 = totemDurum();
  const r = { ayni: S2 === S, ok: S2.t.ok, okAct: S2.oklar.some((o) => o.act), sim: S2.simsekler.some((s) => s.act), bekle: S2.bekle.ok };
  game.ghosts = []; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9; P.invuln = 99;
  return r;
});
sina('7) nextLevel sonrası etkin totem ve havadaki ok/şimşek silinir, bekleme korunur', () => {
  assert.equal(tot.ayni, true);
  assert.equal(tot.ok, null);
  assert.equal(tot.okAct, false);
  assert.equal(tot.sim, false);
  assert.equal(tot.bekle, 50);
});

// 3) araçtayken portala kendiliğinden yürüyüş
const portal = await p.evaluate(() => {
  game.ghosts = [];
  const P = game.player;
  let T = aracKur(true);
  if (!T) {
    aracTank = { tur: 'tank', x: P.x, y: P.y, govdeA: 0, taretA: 0, hiz: 0, hp: 100, maxHp: 100, durum: 'park', icinde: false, bindi: false, tekerA: 0, paletFaz: 0, topT: 0, vurusT: 0, geriT: 0, kararma: 0, ilkDuman: false, uyar15: false, dumanT: 0, egzozT: 0, izMesafe: 0, hedef: null, vurusParla: 0, seviye: 0, vx: 0, vy: 0, adimFaz: 0, yuruK: 0, pervaneA: 0, etekFaz: 0, yukA: 0, yumrukT: 0, isinAktif: false, isinFade: 0, tikT: 0, sesT: 0, hedefA: 0 };
    T = aracTank;
  }
  T.x = P.x; T.y = P.y; T.durum = 'park';
  const bindi = aracBin();
  let simdi = performance.now();
  game.gec1 = { aktif: true, asama: 'portal', mod: 'iris', online: false, istemci: false, dunya: false, yolculuk: true, bas: simdi - 5000, kutlamaSure: 2200, n: game.level, para0: 0, elmas0: 0,
    portalX: Math.min(game.worldW - 60, P.x + 140), portalY: P.y, portalBas: simdi - 1000, portalAcik: true, otoBas: simdi - 10, wipeX: 0, wipeY: 0, wipeBas: 0, kartBas: 0, fisekIdx: 3, sonYazi: 0, baslik: '', tema: '' };
  let kare = 0;
  for (; kare < 150 && game.gec1 && game.gec1.asama === 'portal'; kare++) {
    simdi += 16;
    aracGuncelle(0.016, simdi);
    gec1Guncelle(0.016, simdi);
  }
  const r = { bindi, ici: !!game._aracIci, asama: game.gec1 && game.gec1.asama, kare };
  game.gec1 = null;
  aracSifirla();
  P.invuln = 99;
  return r;
});
sina('3) araçtaki oyuncu portala kendiliğinden yürür, geçiş kapanma evresine geçer', () => {
  assert.equal(portal.bindi, true);
  assert.equal(portal.ici, true);
  assert.ok(portal.asama === 'kapan' || portal.asama === 'fadeKapan', `${portal.asama} (${portal.kare} kare)`);
});

// 5) duraklat ve menüye dönüşte araç sesi
const ses = await p.evaluate(() => {
  const sahte = () => ({ gain: { gain: { setTargetAtTime() {} } }, src: { context: { currentTime: 0 }, stop() {} } });
  const r = {};
  aracSes.rolanti = sahte(); aracSes.yuru = sahte();
  pauseGame();
  r.duraklat = aracSes.rolanti === null && aracSes.yuru === null;
  resumeGame();
  aracSes.rolanti = sahte(); aracSes.palet = sahte();
  document.body.classList.add('arac-icinde');
  quitToMenu();
  r.cik = aracSes.rolanti === null && aracSes.palet === null;
  r.sinif = document.body.classList.contains('arac-icinde');
  return r;
});
sina('5) pauseGame ve quitToMenu araç ses döngülerini durdurur, arac-icinde sınıfı kalkar', () => {
  assert.equal(ses.duraklat, true);
  assert.equal(ses.cik, true);
  assert.equal(ses.sinif, false);
});

sina('9) sayfa hatası yok', () => assert.equal(hatalar.length, 0, hatalar.slice(0, 2).join(' | ')));

await b.close(); sunucu.close();
for (const s of sonuclar) console.log(s);
console.log(basarisiz ? `DNT-C: ${sonuclar.length - basarisiz}/${sonuclar.length} — BAŞARISIZ` : `DNT-C: ${sonuclar.length}/${sonuclar.length} geçti`);
process.exit(basarisiz ? 1 : 0);
