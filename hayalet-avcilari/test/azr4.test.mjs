// Hayalet Avcıları — AZR4 (12 Aralık 2026, kullanıcı: "nadir eşyalar olsun bunlar 5 bölümde bir çıksın"; "nadir zırh + nadir silah + takı"):
// nadir silahlar ve takılar (www/avci-nadir.js). GUNS'taki nadir silahlar ve tabanları, normal sandık dışında kalmaları, nadir sandık
// dalları (tohumlu), pikaplar, dükkân kilidi, buz / fırtına / kuyruklu etkileri, takı kaydı ve etkileri, dikiş sayacı.
// Çalıştırma: node test/azr4.test.mjs   (Playwright + Chromium gerekir; WebGL için swiftshader)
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
await p.waitForFunction(() => typeof startGame === 'function' && typeof avciNadirSandikIcerik === 'function' && typeof nadirSilahVurus === 'function' && typeof AVCI_ZIRH_VERI !== 'undefined');

const NS = ['buzkristal', 'firtina', 'kuyruklu'];
const a = await p.evaluate((NS) => ({
  g: NS.map((k) => [!!(GUNS[k] && GUNS[k].nadir), GUNS[k] && GUNS[k].taban, silahTaban(k)]),
  tablo: sandikSilahTablosu().map(([k]) => k),
  listeler: SANDIK.normalSilahlar.concat(SANDIK.efsaneSilahlar),
  hns: NS.map((k) => HNS.silah[k].temel.dmgMul === GUNS[k].dmgMul && HNS.silah[k].temel.delayMul === GUNS[k].delayMul),
  eski: silahTaban('lazer'),
}), NS);
sina('a) GUNS: 3 nadir silah ve tabanları; HNS ile aynı; normal sandık silah tablosunda yoklar', () => {
  assert.deepEqual(a.g, [[true, 'lazer', 'lazer'], [true, 'baloncuk', 'baloncuk'], [true, 'bazuka', 'bazuka']]);
  for (const k of NS) { assert.ok(!a.tablo.includes(k), k); assert.ok(!a.listeler.includes(k), k); }
  assert.deepEqual(a.hns, [true, true, true]);
  assert.equal(a.eski, 'lazer');
});

const d = await p.evaluate(() => {
  if (game.running) endGame(false);
  save.selectedChar = 'kinkin';
  startGame();
  game.paused = true;
  game.ghosts = []; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9;
  save.ownedGuns = {}; save.takiByChar = {};
  const turler = new Set(); let ayni = true;
  for (let i = 0; i < 300; i++) {
    const x = avciNadirSandikIcerik('d' + i, 5), y = avciNadirSandikIcerik('d' + i, 5);
    if (JSON.stringify(x) !== JSON.stringify(y)) ayni = false;
    if (x.length !== 2 || x[1].tur !== 'elmas' || x[1].deger !== 3) ayni = false;
    turler.add(x[0].tur);
  }
  for (const k of HNS.silahSira) save.ownedGuns[k] = true;
  save.takiByChar = { kinkin: { sahip: Object.fromEntries(HNS.takiSira.map((i) => [i, true])), takili: null } };
  const dolu = new Set();
  for (let i = 0; i < 100; i++) dolu.add(avciNadirSandikIcerik('d' + i, 5)[0].tur);
  save.ownedGuns = {}; save.takiByChar = {};
  return { turler: [...turler].sort(), ayni, dolu: [...dolu] };
});
sina('b) nadir sandık içeriği tohumlu; üç dal da çıkıyor; hepsine sahipse zırh dalına dönüyor', () => {
  assert.ok(d.ayni, 'aynı tohum farklı içerik ya da biçim bozuk');
  assert.deepEqual(d.turler, ['azirh', 'nsilah', 'taki']);
  assert.deepEqual(d.dolu, ['azirh']);
});

const c = await p.evaluate(() => {
  const P = game.player, ix = Object.keys(GUNS).indexOf('firtina'), tx = HNS.takiSira.indexOf('miknatis');
  collectPickup({ kind: 'nsilah', value: ix, x: P.x, y: P.y });
  collectPickup({ kind: 'taki', value: tx, x: P.x, y: P.y });
  showShopTab('guns');
  const btn = (k) => { const e = document.querySelector(`.shop-item[data-gun="${k}"] button`); return e ? [e.disabled, e.textContent] : null; };
  return { sahip: !!save.ownedGuns.firtina, taki: !!(save.takiByChar.kinkin && save.takiByChar.kinkin.sahip.miknatis),
    kuy: btn('kuyruklu'), fir: btn('firtina'), degerli: degerliToplama('nsilah') && degerliToplama('taki'),
    kademe: [sandikKademe('nsilah', ix), sandikKademe('taki', tx)] };
});
sina('c) nadir silah pikabı ownedGuns, takı pikabı avcının kaydına; dükkânda satın alınamaz (kilitli), sahip olunan takılabilir', () => {
  assert.ok(c.sahip); assert.ok(c.taki);
  assert.ok(c.kuy && c.kuy[0] === true && c.kuy[1].includes('🔒'), JSON.stringify(c.kuy));
  assert.ok(c.fir && !c.fir[1].includes('🔒'), JSON.stringify(c.fir));
  assert.ok(c.degerli);
  assert.deepEqual(c.kademe, ['destansi', 'destansi']);
});

const e = await p.evaluate(() => {
  const P = game.player, now = performance.now();
  const yap = (dx) => ({ x: P.x + 80 + dx, y: P.y, hp: 10, maxHp: 10, r: 22, size: 40, speed: 50 });
  const r = {};
  let g = yap(0), g2 = yap(100), g3 = yap(220); game.ghosts = [g, g2, g3];
  nadirSilahVurus({ gun: 'firtina', dmg: 4, vx: 1, vy: 0 }, g, now, 4);
  r.firtina = [g.hp, g2.hp, g3.hp];
  g = yap(0); g2 = yap(40); g3 = yap(200); game.ghosts = [g, g2, g3];
  nadirSilahVurus({ gun: 'kuyruklu', dmg: 4, vx: 1, vy: 0 }, g, now, 4);
  r.kuyruklu = [g.hp, g2.hp, g3.hp];
  g = yap(0); game.ghosts = [g];
  nadirSilahVurus({ gun: 'buzkristal', dmg: 4, vx: 1, vy: 0 }, g, now, 4);
  r.buz = (g._buzYavasSon || 0) - now;
  const gs = yap(0); gs.sunucu = true;
  nadirSilahVurus({ gun: 'buzkristal', dmg: 4 }, gs, now, 4);
  r.buzSunucu = gs._buzYavasSon || 0;
  game.ghosts = [];
  return r;
});
sina('d) fırtına en yakın başka hayalete %50 zincir; kuyruklu 60 px alana %50; buz 1,5 sn yavaşlatır (sunucu hayaletinde değil)', () => {
  assert.deepEqual(e.firtina, [10, 8, 10]);
  assert.deepEqual(e.kuyruklu, [10, 8, 10]);
  assert.ok(Math.abs(e.buz - 1500) < 5, String(e.buz));
  assert.equal(e.buzSunucu, 0);
});

const f = await p.evaluate(() => {
  const P = game.player, r = {};
  save.takiByChar = { kinkin: { sahip: { sans: true, ruzgar: true }, takili: 'sans' } };
  let a0 = game.runPara; collectPickup({ kind: 'para', value: 7, x: P.x, y: P.y }); r.altinTakili = game.runPara - a0;
  P.charKey = 'veryi'; r.baskaAvci = avciTakiCarpan('altin'); P.charKey = 'kinkin';
  save.takiByChar.kinkin.takili = null;
  a0 = game.runPara; collectPickup({ kind: 'para', value: 7, x: P.x, y: P.y }); r.altinYok = game.runPara - a0;
  const x0 = P.x, y0 = P.y;
  const olc = () => { P.x = x0; P.y = y0; P.frozenUntil = 0; game.inputDir.x = 1; game.inputDir.y = 0; update(0.02, performance.now()); game.inputDir.x = 0; return P.x - x0; };
  r.hiz0 = olc();
  save.takiByChar.kinkin.takili = 'ruzgar';
  r.hiz1 = olc();
  r.hizCarpan = avciTakiCarpan('hiz');
  save.takiByChar.kinkin.takili = null; P.x = x0; P.y = y0;
  return r;
});
sina('e) takı etkisi yalnız takılıyken ve o avcıda: altın +%10 (yukarı), hız +%6', () => {
  assert.equal(f.altinTakili, 8); assert.equal(f.altinYok, 7); assert.equal(f.baskaAvci, 1);
  assert.equal(f.hizCarpan, 1.06);
  assert.ok(f.hiz0 > 0, String(f.hiz0));
  assert.ok(Math.abs(f.hiz1 / f.hiz0 - 1.06) < 0.01, `${f.hiz1} / ${f.hiz0}`);
});

const g = await p.evaluate(() => {
  const P = game.player, ck = P.charKey;
  const z = avciZirhListesi(ck).find((q) => q.kademe === 'nadir');
  const dene = (dikis) => {
    save.zirhByChar = {}; avciZirhVer(ck, z.id); avciZirhGiy(ck, z.id);
    save.takiByChar = { [ck]: { sahip: { dikis: true }, takili: dikis ? 'dikis' : null } };
    game._dikisSay = 0;
    const yut = [];
    for (let i = 0; i < 4; i++) { P.invuln = 0; yut.push(avciZirhHasarYut('mermi')); }
    return [save.zirhByChar[ck].sahip[z.id], yut.every(Boolean)];
  };
  const r = { azami: avciZirhAzami(z), ile: dene(true), siz: dene(false) };
  save.zirhByChar = {}; save.takiByChar = {};
  return r;
});
sina('f) Usta Dikiş: 4. atış vuruşunda dayanım korunur (vuruş yine yutulur)', () => {
  assert.deepEqual(g.ile, [g.azami - 3, true]);
  assert.deepEqual(g.siz, [g.azami - 4, true]);
});

const h = await p.evaluate(() => {
  const a1 = { takiByChar: { kinkin: { sahip: { sans: true, yok: true, ruzgar: 'evet' }, takili: 'yok' }, bilinmez: { sahip: { sans: true } }, veryi: 'x' } };
  const b1 = { takiByChar: [1, 2] };
  const c1 = { takiByChar: { kinkin: { sahip: { nisan: true }, takili: 'nisan' } } };
  avciTakiKayitTemizle(a1); avciTakiKayitTemizle(b1); avciTakiKayitTemizle(c1);
  return [a1.takiByChar, b1.takiByChar, c1.takiByChar];
});
sina('g) bozuk takiByChar düzelir (bilinmeyen avcı/takı atılır, takılı yalnız sahip olunan)', () => {
  assert.deepEqual(h[0], { kinkin: { sahip: { sans: true }, takili: null } });
  assert.deepEqual(h[1], {});
  assert.deepEqual(h[2], { kinkin: { sahip: { nisan: true }, takili: 'nisan' } });
});

sina('h) avci-nadir.js kodunda Math.random yok', () => {
  assert.ok(!fs.readFileSync(path.join(WWW, 'avci-nadir.js'), 'utf8').includes('Math.random'));
});
sina('i) sayfa hatası yok', () => assert.equal(hatalar.length, 0, hatalar.slice(0, 2).join(' | ')));

await b.close(); sunucu.close();
for (const s of sonuclar) console.log(s);
console.log(basarisiz ? `AZR4: ${sonuclar.length - basarisiz}/${sonuclar.length} — BAŞARISIZ` : `AZR4: ${sonuclar.length}/${sonuclar.length} geçti`);
process.exit(basarisiz ? 1 : 0);
