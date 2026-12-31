// Hayalet Avcıları — AZR1a (12 Aralık 2026, kullanıcı: "her karaktere en az 10 farklı zırh üret bu zırhlar eskiyip kırılana kadar
// karakteri atış hasarlarından korusun"): avcı zırhı çekirdeği (www/avci-zirh.js). Veri, kayıt temizleyici, ver/giy/çıkar, atış hasarını
// yutma (temas yutulmaz), kırılma ve olay, onarım bedeli, kayıt kalıcılığı. Altyapı jet2.test.mjs ile aynıdır.
// Çalıştırma: node test/azr1.test.mjs   (Playwright + Chromium gerekir; WebGL için swiftshader)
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
await p.waitForFunction(() => typeof startGame === 'function' && typeof avciZirhHasarYut === 'function' && typeof AVCI_ZIRH_VERI !== 'undefined');

// a) veri
const veri = await p.evaluate(() => {
  const avcilar = {}, ids = new Set();
  let tekrar = 0;
  for (const z of AVCI_ZIRH_VERI) {
    if (ids.has(z.id)) tekrar++;
    ids.add(z.id);
    const a = avcilar[z.avci] || (avcilar[z.avci] = { n: 0, siradan: 0, iyi: 0, nadir: 0 });
    a.n++; a[z.kademe] = (a[z.kademe] || 0) + 1;
  }
  return { toplam: AVCI_ZIRH_VERI.length, tekrar, avcilar, karakterler: Object.keys(CHARACTERS), liste: avciZirhListesi('kinkin').map((z) => z.id) };
});
sina('a) veri: 120 zırh, 12 avcı × 10, kademe 4/4/2, kimlikler benzersiz, avcılar CHARACTERS içinde', () => {
  assert.equal(veri.toplam, 120);
  assert.equal(veri.tekrar, 0);
  const avci = Object.keys(veri.avcilar);
  assert.equal(avci.length, 12);
  for (const a of avci) {
    assert.ok(veri.karakterler.includes(a), `${a} CHARACTERS'ta yok`);
    const s = veri.avcilar[a];
    assert.deepEqual([s.n, s.siradan, s.iyi, s.nadir], [10, 4, 4, 2], `${a}: ${JSON.stringify(s)}`);
  }
  assert.equal(veri.liste.length, 10);
  assert.deepEqual(veri.liste, veri.liste.slice().sort());
});

// b) kayıt temizleyici
const tem = await p.evaluate(() => {
  const s = { zirhByChar: {
    kinkin: { sahip: { 'kinkin-01': 2.6, 'kinkin-09': 99, 'kinkin-02': -4, 'kinkin-03': 'abc', 'veryi-01': 3, 'yok-99': 1 }, giyili: 'kinkin-02' },
    veryi: { sahip: { 'veryi-05': 5 }, giyili: 'veryi-05' },
    bilinmez: { sahip: { 'kinkin-01': 1 }, giyili: null },
    mark: 'bozuk',
  } };
  avciZirhKayitTemizle(s);
  const bozuk = [];
  for (const g of [null, 5, 'x', { zirhByChar: 5 }, { zirhByChar: null }, { zirhByChar: [1, 2] }, { zirhByChar: { kinkin: { sahip: [1], giyili: 7 } } }, { zirhByChar: { kinkin: null } }]) {
    try { avciZirhKayitTemizle(g); bozuk.push(g && typeof g === 'object' ? JSON.stringify(g.zirhByChar) : 'ok'); } catch (e) { bozuk.push('HATA ' + e.message); }
  }
  return { s: s.zirhByChar, bozuk };
});
sina('b) temizleyici: yabancı/bilinmeyen atılır, kalan sıkıştırılır, kırık giyili null, bozuk veride hata yok', () => {
  assert.deepEqual(tem.s.kinkin.sahip, { 'kinkin-01': 3, 'kinkin-09': 8, 'kinkin-02': 0, 'kinkin-03': 0 });
  assert.equal(tem.s.kinkin.giyili, null);
  assert.deepEqual(tem.s.veryi, { sahip: { 'veryi-05': 5 }, giyili: 'veryi-05' });
  assert.equal(tem.s.bilinmez, undefined);
  assert.equal(tem.s.mark, undefined);
  assert.ok(!tem.bozuk.some((x) => String(x).startsWith('HATA')), tem.bozuk.join(' | '));
  assert.equal(tem.bozuk[3], '{}'); assert.equal(tem.bozuk[4], '{}'); assert.equal(tem.bozuk[5], '{}');
  assert.equal(tem.bozuk[6], JSON.stringify({ kinkin: { sahip: {}, giyili: null } }));
});

// c) ver / giy / çıkar
const vgc = await p.evaluate(() => {
  save.zirhByChar = {};
  const r = {};
  r.yeni = avciZirhVer('kinkin', 'kinkin-05');
  r.zaten = avciZirhVer('kinkin', 'kinkin-05');
  r.yabanci = avciZirhVer('kinkin', 'veryi-01');
  r.gecersiz = avciZirhVer('kinkin', 'yok');
  r.giy = avciZirhGiy('kinkin', 'kinkin-05');
  r.giyYok = avciZirhGiy('kinkin', 'kinkin-06');
  const g = avciZirhGiyili('kinkin');
  r.giyili = g && { id: g.tanim.id, kalan: g.kalan, azami: g.azami };
  r.anahtar = avciZirhGorunumAnahtari('kinkin');
  save.zirhByChar.kinkin.sahip['kinkin-05'] = 2;
  r.onar = avciZirhVer('kinkin', 'kinkin-05');
  r.onarKalan = save.zirhByChar.kinkin.sahip['kinkin-05'];
  r.cikar = avciZirhCikar('kinkin');
  r.cikti = avciZirhGiyili('kinkin');
  r.anahtar2 = avciZirhGorunumAnahtari('kinkin');
  return r;
});
sina('c) ver/giy/çıkar: yeni, zaten, onarildi, null; giyili bilgisi ve görünüm anahtarı', () => {
  assert.equal(vgc.yeni, 'yeni'); assert.equal(vgc.zaten, 'zaten');
  assert.equal(vgc.yabanci, null); assert.equal(vgc.gecersiz, null);
  assert.equal(vgc.giy, true); assert.equal(vgc.giyYok, false);
  assert.deepEqual(vgc.giyili, { id: 'kinkin-05', kalan: 5, azami: 5 });
  assert.equal(vgc.anahtar, 'kinkin-05');
  assert.equal(vgc.onar, 'onarildi'); assert.equal(vgc.onarKalan, 5);
  assert.equal(vgc.cikar, true); assert.equal(vgc.cikti, null); assert.equal(vgc.anahtar2, '');
});

// d-g) oyun içinde vuruşlar (tek evaluate: araya oyun karesi girmez)
const vur = await p.evaluate(() => {
  if (game.running) endGame(false);
  save.selectedChar = 'kinkin';
  startGame();
  game.ghosts = []; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9; game.enemyProjectiles = [];
  const P = game.player, ck = P.charKey, r = { ck };
  save.zirhByChar = {};
  avciZirhVer(ck, 'kinkin-05'); avciZirhGiy(ck, 'kinkin-05');
  P.maxHp = 3; P.hp = 3; P.invuln = 0;
  damagePlayer('mermi');
  r.d = { hp: P.hp, kalan: save.zirhByChar[ck].sahip['kinkin-05'], inv: P.invuln };
  updateHUD();
  const hud = document.querySelector('#lives .avci-zirh-hud');
  r.hud = hud ? { dolu: hud.querySelectorAll('i.dolu').length, toplam: hud.querySelectorAll('i').length } : null;
  P.invuln = 0;
  damagePlayer();
  r.e = { hp: P.hp, kalan: save.zirhByChar[ck].sahip['kinkin-05'] };
  avciZirhCikar(ck);
  P.invuln = 0; P.hp = 3;
  damagePlayer('mermi');
  r.f = { hp: P.hp, kalan: save.zirhByChar[ck].sahip['kinkin-05'] };
  updateHUD();
  r.hudYok = !document.querySelector('#lives .avci-zirh-hud');
  avciZirhVer(ck, 'kinkin-01'); avciZirhGiy(ck, 'kinkin-01');
  save.zirhByChar[ck].sahip['kinkin-01'] = 1;
  let olay = 0;
  const dinle = () => { olay++; };
  document.addEventListener('avcizirh', dinle);
  P.invuln = 0; P.hp = 3;
  damagePlayer('mermi');
  r.g = { hp: P.hp, giyili: save.zirhByChar[ck].giyili, kalan: save.zirhByChar[ck].sahip['kinkin-01'], olay };
  document.removeEventListener('avcizirh', dinle);
  r.g.tekrarGiy = avciZirhGiy(ck, 'kinkin-01');
  P.invuln = 0;
  damagePlayer('mermi');
  r.g.sonraHp = P.hp;
  P.invuln = 99; P.hp = 3;
  return r;
});
sina('d) giyili zırhla atış: can değişmez, dayanım 1 azalır, dokunulmazlık başlar; HUD noktaları', () => {
  assert.equal(vur.ck, 'kinkin');
  assert.equal(vur.d.hp, 3); assert.equal(vur.d.kalan, 4); assert.ok(vur.d.inv > 0, String(vur.d.inv));
  assert.deepEqual(vur.hud, { dolu: 4, toplam: 5 });
});
sina('e) temas hasarı (parametresiz): can 1 azalır, zırh değişmez', () => {
  assert.equal(vur.e.hp, 2); assert.equal(vur.e.kalan, 4);
});
sina('f) zırh yokken atış eskisi gibi can düşürür; HUD göstergesi yok', () => {
  assert.equal(vur.f.hp, 2); assert.equal(vur.f.kalan, 4); assert.equal(vur.hudYok, true);
});
sina('g) son dayanımda kırılır: giyili null, kalan 0, avcizirh olayı; kırık giyilemez, sonraki atış can düşürür', () => {
  assert.equal(vur.g.hp, 3); assert.equal(vur.g.giyili, null); assert.equal(vur.g.kalan, 0);
  assert.ok(vur.g.olay >= 1, String(vur.g.olay));
  assert.equal(vur.g.tekrarGiy, false); assert.equal(vur.g.sonraHp, 2);
});

// h) onarım
const on = await p.evaluate(() => {
  const ck = 'kinkin', d = save.zirhByChar[ck], r = {};
  d.sahip['kinkin-01'] = 1;
  r.bedel1 = avciZirhOnarimBedeli(ck, 'kinkin-01');
  avciZirhVer(ck, 'kinkin-09'); d.sahip['kinkin-09'] = 5;
  r.bedelNadir = avciZirhOnarimBedeli(ck, 'kinkin-09');
  r.yabanci = avciZirhOnarimBedeli(ck, 'veryi-01');
  save.para = 150;
  r.yetmez = avciZirhOnar(ck, 'kinkin-01'); r.para1 = save.para; r.kalan1 = d.sahip['kinkin-01'];
  save.para = 1000;
  r.yeter = avciZirhOnar(ck, 'kinkin-01'); r.para2 = save.para; r.kalan2 = d.sahip['kinkin-01'];
  r.bedelSonra = avciZirhOnarimBedeli(ck, 'kinkin-01');
  r.tamOnar = avciZirhOnar(ck, 'kinkin-01');
  return r;
});
sina('h) onarım bedeli formülü; altın yetmezse false, yeterse düşer ve tama döner', () => {
  assert.equal(on.bedel1, Math.ceil(400 * 0.75 * 2 / 3));
  assert.equal(on.bedelNadir, Math.ceil(15000 * 0.75 * 3 / 8));
  assert.equal(on.yabanci, 0);
  assert.equal(on.yetmez, false); assert.equal(on.para1, 150); assert.equal(on.kalan1, 1);
  assert.equal(on.yeter, true); assert.equal(on.para2, 1000 - on.bedel1); assert.equal(on.kalan2, 3);
  assert.equal(on.bedelSonra, 0); assert.equal(on.tamOnar, false);
});

// i) kayıt kalıcılığı
const yk = await p.evaluate(() => {
  save.zirhByChar.kinkin.giyili = 'kinkin-01';
  persistSave();
  const y = loadSave();
  return { ilk: JSON.parse(JSON.stringify(save.zirhByChar)), yeni: y.zirhByChar };
});
sina('i) kaydet + loadSave sonrası zirhByChar korunur', () => {
  assert.deepEqual(yk.yeni, yk.ilk);
  assert.equal(yk.yeni.kinkin.giyili, 'kinkin-01');
});

sina('j) avci-zirh.js kodunda Math.random yok', () => {
  assert.ok(!/Math\.random/.test(fs.readFileSync(path.join(WWW, 'avci-zirh.js'), 'utf8').replace(/\/\/[^\n]*/g, '').replace(/\/\*[\s\S]*?\*\//g, '')));
});
sina('k) sayfa hatası yok', () => assert.equal(hatalar.length, 0, hatalar.slice(0, 2).join(' | ')));

await b.close(); sunucu.close();
for (const s of sonuclar) console.log(s);
console.log(basarisiz ? `AZR1: ${sonuclar.length - basarisiz}/${sonuclar.length} — BAŞARISIZ` : `AZR1: ${sonuclar.length}/${sonuclar.length} geçti`);
process.exit(basarisiz ? 1 : 0);
