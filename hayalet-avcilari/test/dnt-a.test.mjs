// Hayalet Avcıları — DNT-A (12 Aralık 2026; kullanıcı: fable 5.2 ile bir denetim yap oyunda hata kalmasın, devam eden işi bozma).
// Fable 5.2 denetiminin A grubunda doğrulanıp düzeltilen bulgular. Her sınama senaryoyu kurar ve eski hatanın artık olmadığını gösterir.
// Altyapı azr1.test.mjs ile aynıdır. Çalıştırma: node test/dnt-a.test.mjs   (Playwright + Chromium gerekir; WebGL için swiftshader)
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
  try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { basarisiz++; sonuclar.push(`✗ ${ad}: ${String(e.message).split(String.fromCharCode(10))[0]}`); }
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
await p.waitForFunction(() => typeof startGame === 'function' && typeof marketAc === 'function' && typeof BulutKayit === 'object' &&
  typeof dugmeModSec === 'function' && typeof petHedefi === 'function' && typeof oyunEkraniniKapat === 'function');

// Oyun içi onay penceresi (oyunOnay) metninde parça görünene dek bekler; görünmezse false (sınama düşer, betik sürer)
async function onayBekle(parca) {
  try {
    await p.waitForFunction((s) => { const el = document.querySelector('.oyun-onay'); return !!el && el.textContent.includes(s); }, parca, { timeout: 5000 });
    return true;
  } catch (_) { return false; }
}

// DNT-A-1: market açıkken oyun endGame dışından biter
const t1 = await p.evaluate(() => {
  if (game.running) endGame(false);
  startGame();
  game.ghosts = []; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9;
  const r = {};
  save.para = 1000; game.runPara = 100;
  marketAc();
  r.acik1 = marketAcikMi(); r.paraAcik = save.para;
  oyunSonu(false, false, true); // arkadaş davetinin yolu (davetiKabulEt): endGame'den geçmez
  r.acik2 = marketAcikMi(); r.para2 = save.para;
  startGame();
  r.para3 = save.para;
  game.ghosts = []; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9;
  save.para = 2000; game.runPara = 50;
  online.mode = 'host';
  marketAc();
  r.acik4 = marketAcikMi();
  odaKapandi(); // oda kapandı: oyunSonu ve endGame'den geçmez
  online.mode = null;
  r.acik5 = marketAcikMi(); r.para5 = save.para;
  goToMenu();
  return r;
});
sina('1) market açıkken davetle oyun biterse emanet para kaybolmaz, market kapanır', () => {
  assert.equal(t1.acik1, true); assert.equal(t1.paraAcik, 1100);
  assert.equal(t1.acik2, false); assert.equal(t1.para2, 1100); assert.equal(t1.para3, 1100);
});
sina('1b) çevrimiçi market açıkken oda kapanırsa emanet para kaybolmaz, market kapanır', () => {
  assert.equal(t1.acik4, true); assert.equal(t1.acik5, false); assert.equal(t1.para5, 2050);
});

// DNT-A-5: istemcinin görsel roketi hayalete hasar vermez
const t5 = await p.evaluate(() => {
  startGame();
  game.ghosts = []; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9;
  const P = game.player;
  const deneme = (kip) => {
    const g = { x: P.x + 10, y: P.y, r: 22, hp: 50, maxHp: 50, size: 40 };
    game.ghosts.push(g);
    game.effects.push({ type: 'rocket', x: P.x, y: P.y, vx: 0, vy: 0, target: null, damage: 0, life: 0 });
    online.mode = kip;
    try { updateEffects(0.016); } finally { online.mode = null; }
    const hp = g.hp;
    const i = game.ghosts.indexOf(g); if (i >= 0) game.ghosts.splice(i, 1);
    return hp;
  };
  return { istemci: deneme('client'), tek: deneme(null) };
});
sina('5) istemcide roket sıçraması yerel hasar vermez (tek kişilikte verir)', () => {
  assert.equal(t5.istemci, 50);
  assert.ok(t5.tek < 50, String(t5.tek));
});

// DNT-A-12: pet belirmekte olan hayaleti hedeflemez
const t12 = await p.evaluate(() => {
  const P = game.player;
  game.ghosts = [{ x: P.x + 40, y: P.y, r: 22, hp: 3, maxHp: 3, size: 40, cikis: 0.5 }];
  const pet = { x: P.x, y: P.y, r: 14 };
  const r = { belirirken: petHedefi(pet) };
  game.ghosts[0].cikis = 0;
  r.sonra = petHedefi(pet) === game.ghosts[0];
  game.ghosts = [];
  return r;
});
sina('12) pet yuvadan belirmekte olan hayaleti hedeflemez, belirdikten sonra hedefler', () => {
  assert.equal(t12.belirirken, null); assert.equal(t12.sonra, true);
});

// DNT-A-8: reklamla devam penceresi açıkken davetle çıkılır
const t8 = await p.evaluate(() => {
  game.ghosts = [];
  game.devamBekliyor = true; game.paused = true; game._duraklamaBas = performance.now();
  document.getElementById('screen-tur-devam').classList.add('active');
  oyunSonu(false, false, true);
  oyunEkraniniKapat();
  const r = { devam: game.devamBekliyor, pencere: document.getElementById('screen-tur-devam').classList.contains('active'), bas: game._duraklamaBas };
  turDevamVazgec();
  r.ikinciBitis = document.getElementById('screen-gameover').classList.contains('active');
  goToMenu();
  return r;
});
sina('8) davetle çıkışta devam penceresi ve bayat duraklama temizlenir, oyun ikinci kez bitmez', () => {
  assert.equal(t8.devam, false); assert.equal(t8.pencere, false); assert.equal(t8.bas, 0); assert.equal(t8.ikinciBitis, false);
});

// DNT-A-4: Tekrar Oyna yüklenirken Menü'ye basılır
await p.evaluate(() => { startGame(); endGame(false); tekrarOyna(true); });
await p.waitForTimeout(40);
await p.evaluate(() => quitToMenu());
await p.waitForTimeout(2500);
const t4 = await p.evaluate(() => ({
  menu: document.getElementById('screen-menu').classList.contains('active'),
  oyun: document.getElementById('screen-game').classList.contains('active'),
  calisiyor: game.running, yukle: !!game._yukle,
}));
sina('4) yükleme sürerken menüye dönülürse oyun ekranı donuk açılmaz', () => {
  assert.equal(t4.menu, true); assert.equal(t4.oyun, false); assert.equal(t4.calisiyor, false); assert.equal(t4.yukle, false);
});

// DNT-A-10: düğme sürüklemesi sahne dışında bırakılır
const t10 = await p.evaluate(() => {
  dugmeModSec('ozel');
  dugmeDuzenAc();
  const kutu = document.querySelector('#dd-sahne .dd-kutu[data-oge=joy]');
  if (!kutu) { dugmeDuzenKapat(); dugmeSifirla(); return { yok: true }; }
  const o = { pointerId: 7, clientX: 200, clientY: 200, bubbles: true, cancelable: true, pointerType: 'touch' };
  kutu.dispatchEvent(new PointerEvent('pointerdown', o));
  const basladi = _ddSurukle !== null;
  document.getElementById('dd-sahne').dispatchEvent(new PointerEvent('pointermove', Object.assign({}, o, { clientX: 230 })));
  document.body.dispatchEvent(new PointerEvent('pointerup', Object.assign({}, o, { clientX: 230 })));
  const r = { basladi, bitti: _ddSurukle === null };
  dugmeDuzenKapat(); dugmeSifirla();
  return r;
});
sina('10) sürükleme sahne dışında bırakılınca biter (takılı kalmaz)', () => {
  assert.ok(!t10.yok, 'düzen sahnesi yok');
  assert.equal(t10.basladi, true); assert.equal(t10.bitti, true);
});

// DNT-A-13: kayıt satırında veritabanı yolları maskelenir
const t13 = await p.evaluate(() => {
  console.error('rtdb.get', 'accounts/ABC_D23', 'rooms/QWE123/players/uidGizli9', 'deneme');
  const l = window.oyunKaydi.liste();
  return l.length ? String(l[l.length - 1][3]) : '';
});
sina('13) console.error kaydında yedek kodu, oda kodu ve kimlik görünmez', () => {
  assert.ok(!t13.includes('ABC_D23') && !t13.includes('QWE123') && !t13.includes('uidGizli9'), t13);
  assert.ok(t13.includes('accounts/•') && t13.includes('rooms/•/players/•'), t13);
});

// DNT-A-15: okunamayan yerel kayıt yedeklenir
const t15 = await p.evaluate(() => {
  const ham = localStorage.getItem(SAVE_KEY);
  localStorage.removeItem(SAVE_KEY + '_bozuk');
  localStorage.setItem(SAVE_KEY, '{bozuk');
  const y = loadSave();
  const yedek = localStorage.getItem(SAVE_KEY + '_bozuk');
  if (ham === null) localStorage.removeItem(SAVE_KEY); else localStorage.setItem(SAVE_KEY, ham);
  localStorage.removeItem(SAVE_KEY + '_bozuk');
  return { yedek, para: y.para };
});
sina('15) bozuk yerel kayıt ezilmeden önce _bozuk anahtarına saklanır', () => {
  assert.equal(t15.yedek, '{bozuk'); assert.equal(t15.para, 0);
});

// Bulut kaydı: sahte Google kullanıcısı ve sahte bulut (ağ yok)
await p.evaluate(() => {
  if (game.running) quitToMenu();
  window.__bt = { bulut: null, yazilan: [] };
  window.__btEski = { k: BulutKayit._kullanici, oku: BulutKayit._arka.oku, yaz: BulutKayit._arka.yaz };
  BulutKayit._kullanici = () => ({ uid: 'u1', isAnonymous: false, providerData: [] });
  BulutKayit._arka.oku = async () => window.__bt.bulut;
  BulutKayit._arka.yaz = async (uid, yuk) => { window.__bt.yazilan.push(yuk); window.__bt.bulut = { save: yuk.save, updatedAt: yuk.updatedAt }; return true; };
  BulutKayit.hazir = true;
  window.__btDuz = () => { // bulut = yerel, eşit damga: arka plandaki eşitlemeler hiçbir şey yapmaz
    window.__bt.bulut = { save: JSON.stringify(save), updatedAt: 100 };
    BulutKayit.esitlemeYaz({ uid: 'u1', son: 100, oz: BulutKayit.ozet(save) });
  };
  window.__btDuz();
});

// DNT-A-9
const t9 = await p.evaluate(() => ({
  bos: BulutKayit.bosMu(JSON.parse(JSON.stringify(defaultSave))),
  iki: BulutKayit.bosMu({ unlockedChars: { kinkin: true, veryi: true } }),
  tek: BulutKayit.bosMu({ unlockedChars: { kinkin: true, veryi: false } }),
  dizi: BulutKayit.bosMu({ unlockedChars: ['kinkin'] }),
}));
sina('9) bosMu açık karakter nesnesini sayar', () => {
  assert.equal(t9.bos, true); assert.equal(t9.iki, false); assert.equal(t9.tek, true); assert.equal(t9.dizi, true);
});

// DNT-A-2: Buluttakini yükle sorusu iptal edilir
await p.evaluate(() => {
  save.para = 777;
  BulutKayit.esitlemeYaz({});
  window.__bt.yazilan = [];
  window.__bt.bulut = { save: JSON.stringify({ para: 99999, highestLevel: 9, playerName: 'Bulut', unlockedChars: { kinkin: true, veryi: true } }), updatedAt: 5000 };
  window.__es = BulutKayit.esitle('dnt2');
});
const s2a = await onayBekle('yüklensin');
if (s2a) await p.keyboard.press('Escape');
const s2b = await onayBekle('Emin');
if (s2b) await p.keyboard.press('Escape');
const t2 = await p.evaluate(async () => {
  await window.__es;
  const r = { yaz: window.__bt.yazilan.length, para: save.para, acik: !!document.querySelector('.oyun-onay') };
  window.__btDuz();
  return r;
});
sina('2) soru iptal edilince bulut ezilmez (ikinci açık onay istenir)', () => {
  assert.equal(s2a, true, 'ilk soru çıkmadı'); assert.equal(s2b, true, 'ikinci onay çıkmadı');
  assert.equal(t2.yaz, 0); assert.equal(t2.para, 777); assert.equal(t2.acik, false);
});

// DNT-A-15b: bulutta bozuk (null) kayıt
const t15b = await p.evaluate(async () => {
  save.para = 777;
  BulutKayit.esitlemeYaz({ uid: 'u1', son: 1000, oz: BulutKayit.ozet(save) });
  window.__bt.yazilan = [];
  window.__bt.bulut = { save: 'null', updatedAt: 5000 };
  await BulutKayit.esitle('dnt15');
  const son = window.__bt.yazilan[window.__bt.yazilan.length - 1];
  const r = { para: save.para, yaz: window.__bt.yazilan.length, sonPara: son ? JSON.parse(son.save).para : null };
  window.__btDuz();
  return r;
});
sina('15b) bulutta bozuk kayıt yerel kaydı silmez, yerel kayıt buluta yazılır', () => {
  assert.equal(t15b.para, 777); assert.equal(t15b.yaz, 1); assert.equal(t15b.sonPara, 777);
});

// DNT-A-7: lobideyken başka cihazdan yeni kayıt gelir
const t7 = await p.evaluate(async () => {
  BulutKayit.esitlemeYaz({ uid: 'u1', son: 1000, oz: BulutKayit.ozet(save) });
  window.__bt.yazilan = [];
  window.__bt.bulut = { save: JSON.stringify(Object.assign({}, save, { para: 424242 })), updatedAt: 5000 };
  online.roomId = 'TESTAA';
  try { await BulutKayit.esitle('dnt7'); } finally { online.roomId = null; }
  const r = { para: save.para, ertelendi: BulutKayit.ertelendi, yaz: window.__bt.yazilan.length };
  window.__btDuz();
  return r;
});
sina('7) odadayken bulut kaydı uygulanmaz, ertelenir', () => {
  assert.equal(t7.para, 777); assert.equal(t7.ertelendi, true); assert.equal(t7.yaz, 0);
});

// DNT-A-3: iki cihaz da değişmiş (bulut son eşitlemeden yeni, yerel kirli)
const t3 = await p.evaluate(async () => {
  BulutKayit.esitlemeYaz({ uid: 'u1', son: 1000, oz: 'eski' });
  save.guncellenme = Date.now();
  window.__bt.yazilan = [];
  window.__bt.bulut = { save: JSON.stringify(Object.assign({}, save, { para: 31337 })), updatedAt: 5000 };
  game.running = true;
  try { await BulutKayit.esitle('dnt3'); } finally { game.running = false; }
  const r = { yaz: window.__bt.yazilan.length, ertelendi: BulutKayit.ertelendi, para: save.para };
  window.__btDuz();
  return r;
});
sina('3) çakışmada yerel kayıt öbür cihazın bulut kaydını sessizce ezmez', () => {
  assert.equal(t3.yaz, 0); assert.equal(t3.ertelendi, true); assert.equal(t3.para, 777);
});

// DNT-A-6: girişliyken Sıfırla
await p.evaluate(() => {
  save.para = 5555; save.highestLevel = 7; save.playerName = 'Deneme';
  window.__btDuz();
  window.__bt.yazilan = [];
  window.__rs = resetData();
});
const s6 = await onayBekle('silinsin');
if (s6) await p.evaluate(() => document.querySelector('.oyun-onay .btn-play').click());
const t6 = await p.evaluate(async () => {
  await window.__rs;
  await BulutKayit.esitle('dnt6');
  const son = window.__bt.yazilan[window.__bt.yazilan.length - 1];
  return { para: save.para, ad: save.playerName, yaz: window.__bt.yazilan.length, sonPara: son ? JSON.parse(son.save).para : null };
});
sina('6) girişliyken sıfırlama buluta yazılır, eski bulut geri gelmez', () => {
  assert.equal(s6, true, 'sıfırlama sorusu çıkmadı');
  assert.equal(t6.para, 0); assert.equal(t6.ad, ''); assert.ok(t6.yaz >= 1, String(t6.yaz)); assert.equal(t6.sonPara, 0);
});

await p.evaluate(() => {
  BulutKayit._kullanici = window.__btEski.k; BulutKayit._arka.oku = window.__btEski.oku; BulutKayit._arka.yaz = window.__btEski.yaz;
  localStorage.removeItem('hayaletAvcilariBulutEsitleme');
});

sina('sayfa hatası yok', () => assert.equal(hatalar.length, 0, hatalar.slice(0, 2).join(' | ')));

await b.close(); sunucu.close();
for (const s of sonuclar) console.log(s);
console.log(`DNT-A: ${sonuclar.length - basarisiz}/${sonuclar.length} geçti`);
process.exit(basarisiz ? 1 : 0);
