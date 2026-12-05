// Hayalet Avcıları: BEC2 — boss vuruş ödülü ve süreli (bulunan) silahın gerçek döngüde bitmesi.
// Çalıştırma: node test/bec2.test.mjs [--ekran <klasör>]   (Playwright + Chromium; ağ, Firebase ve emülatör gerekmez)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const arg = process.argv.slice(2);
const ei = arg.indexOf('--ekran');
const EKRAN = ei >= 0 ? arg[ei + 1] : null;
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg' };
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;

const sonuclar = [];
async function sina(ad, fn) {
  try { await fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); }
}

const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
const hatalar = [];
async function sayfaAc(dil = 'tr', w = 390, h = 844, ek = {}) {
  const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1, ...ek });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript((d) => {
    localStorage.setItem('hayaletAvcilariDil', d);
    localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  }, dil);
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof elitKur === 'function' && typeof nisanBasla === 'function' && !!gorsel('elit-kalkanli'), null, { timeout: 20000 });
  await p.evaluate(() => {
    // Sahne: duraklatılmış, hayaletsiz, ölümsüz oyuncu; oyun döngüsü çalışır (paused=false verilince)
    window.__kur = (level = 3) => {
      if (game.running) endGame(false);
      online.mode = null;
      startGame();
      game.paused = true; game.ghosts = []; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9;
      game.player.invuln = 1e9; game.player.dead = false; game.player.dusus = null;
      game.level = level; buildWalls(); buildWaters(); buildHazards();
      game.ghosts = []; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9;
      return game;
    };
    window.__donat = (g) => { g.frozenUntil = performance.now() + 1e9; return g; };
    window.__hayalet = (x, y, ek = {}) => { const g = Object.assign({ x, y, r: 22, size: 40, speed: 0, hp: 5, maxHp: 5, nextSound: 1e12 }, ek); game.ghosts.push(g); return g; };
  });
  return p;
}

try {
  const p = await sayfaAc();

  // =================== A) BOSS VURUŞ ÖDÜLÜ ===================
  const bossKur = (hp = 40) => p.evaluate((hp) => {
    __kur(3);
    game.pickups = [];
    const b = __hayalet(game.player.x + 300, game.player.y, { r: 44, hp, maxHp: hp, isBoss: true, size: 95 });
    return { hp: b.hp };
  }, hp);
  const paralar = () => p.evaluate(() => game.pickups.filter((q) => q.kind === 'para').map((q) => ({ x: Math.round(q.x), y: Math.round(q.y), v: q.value })));

  await sina('(f1) boss canının her %20\'sinde iki para (3 + bölüm); azıcık hasar ödül vermez', async () => {
    await bossKur(40);
    await p.evaluate(() => { const b = game.ghosts[0]; bossVurusOdulu(); b.hp -= 7; bossVurusOdulu(); });
    assert.equal((await paralar()).length, 0, '%17,5 hasar ödül vermemeli');
    await p.evaluate(() => { game.ghosts[0].hp -= 1; bossVurusOdulu(); }); // toplam 8 = %20
    const k = await paralar();
    assert.equal(k.length, 2); assert.ok(k.every((q) => q.v === 3 + 3));
  });
  await sina('(f2) boss başına en çok 4 damlama (8 para); ölüm ödülü ayrıca durur; can geri gelince çiftlik yok', async () => {
    await bossKur(100);
    const r = await p.evaluate(() => {
      const b = game.ghosts[0];
      for (let i = 0; i < 19; i++) { b.hp -= 5; bossVurusOdulu(); } // 100 → 5
      const once = game.pickups.filter((q) => q.kind === 'para').length;
      b.hp = 100; bossVurusOdulu(); for (let i = 0; i < 10; i++) { b.hp -= 5; bossVurusOdulu(); } // iyileşip yine vurulsa
      const sonra = game.pickups.filter((q) => q.kind === 'para').length;
      return { once, sonra, sayi: b._vurusSayi };
    });
    assert.equal(r.once, 8); assert.equal(r.sonra, 8, 'tavan aşılmaz'); assert.equal(r.sayi, 4);
    const olum = await p.evaluate(() => { const b = game.ghosts[0]; game.pickups = []; b.hp = 0; killGhost(b, 0); return game.pickups.filter((q) => q.kind === 'para').length; });
    assert.equal(olum, 6, 'ölüm ödülü aynı (6 para)');
  });
  await sina('(f3) deterministik: aynı hasar dizisi aynı yerleri verir (Math.random yok); yalnız para türü', async () => {
    const al = async () => { await bossKur(40); await p.evaluate(() => { const b = game.ghosts[0]; b.x = 500; b.y = 400; bossVurusOdulu(); for (let i = 0; i < 4; i++) { b.hp -= 8; bossVurusOdulu(); } }); return p.evaluate(() => game.pickups.map((q) => [q.kind, Math.round(q.x), Math.round(q.y), q.value])); };
    const a = await al(), b = await al();
    assert.deepEqual(a, b); assert.equal(a.length, 8, JSON.stringify([a, b])); assert.ok(a.every((q) => q[0] === 'para'));
    assert.equal(new Set(a.map((q) => q[1] + ',' + q[2])).size, 8, 'yerler farklı');
  });
  await sina('(f4) oyun döngüsünde: tek kişilikte ve kurucuda düşer, çevrimiçi istemcide düşmez (yalnız kurucu üretir)', async () => {
    for (const mod of [null, 'host', 'client']) {
      await bossKur(40);
      await p.evaluate((mod) => { online.mode = mod; online.remotePlayers = {}; game.paused = false; game.ghosts[0].hp = 40; game.pickups = []; }, mod);
      await p.waitForTimeout(150);
      await p.evaluate(() => { game.ghosts[0].hp = 24; }); // %40 hasar → 2 damlama
      await p.waitForTimeout(400);
      // yalnız boss vuruş ödülü sayılır (değer 3 + bölüm): boss'un çağırdığı 1 canlı yardımcıları bot ya da oto-atış öldürürse onların rastgele parası karışmasın
      const n = await p.evaluate(() => { const c = game.pickups.filter((q) => q.kind === 'para' && q.value === 3 + (game.level || 1)).length; game.paused = true; online.mode = null; return c; });
      if (mod === 'client') assert.equal(n, 0, 'istemci üretmemeli'); else assert.equal(n, 4, `${mod}: ${n}`);
    }
  });

  // =================== B) SÜRELİ (BULUNAN) SİLAH ===================
  await sina('(g1) gerçek oyun döngüsünde bulunan silah süresi dolunca biter; bitince takılı silaha döner; 🎒 düğmesinde kalan süre görünür', async () => {
    await p.evaluate(() => {
      __kur(3); game.paused = false; save.ownedGuns = {}; save.equippedGun = '';
      save.bulunanSilah = { baloncuk: 1 };
      sureliSilahBaslat('baloncuk'); game.sureliSilah.kalan = 1.2;
    });
    await p.waitForTimeout(300);
    const ara = await p.evaluate(() => { const y = document.querySelector('#inv-btn .sureli-sn'); return { gun: game.player.gun, yazi: y ? y.textContent : null, halka: !!document.querySelector('#inv-btn .sureli-halka'), kalan: game.sureliSilah && game.sureliSilah.kalan }; });
    assert.equal(ara.gun, 'baloncuk'); assert.ok(ara.halka); assert.match(ara.yazi, /^⏳ [12]$/); assert.ok(ara.kalan < 1.2);
    await p.waitForTimeout(1600);
    const son = await p.evaluate(() => ({ s: game.sureliSilah, gun: game.player.gun, eq: equippedGun(), halka: !!document.querySelector('#inv-btn .sureli-halka'), stok: save.bulunanSilah.baloncuk || 0 }));
    assert.equal(son.s, null); assert.equal(son.gun, son.eq); assert.equal(son.halka, false); assert.equal(son.stok, 0, 'bir kez kullanılır');
  });
  await sina('(g2) sandıktan çıkan ek silah (bomba vb.) tek kullanımlık stoktur, süreli değildir; bulunan GUNS çantaya girer ve süreli', async () => {
    const r = await p.evaluate(() => {
      __kur(3); save.ownedGuns = {}; save.bulunanSilah = {};
      const stok = ensureAmmoStock(game.player.charKey); stok.bomba = 0;
      sandikPikapTopla({ kind: 'esya', value: Object.keys(WEAPONS).indexOf('bomba'), x: 0, y: 0 });
      const esyaStok = stok.bomba;
      sandikPikapTopla({ kind: 'silah', value: Object.keys(GUNS).indexOf('lazer'), x: 0, y: 0 });
      return { esyaStok, sureliVar: !!game.sureliSilah, canta: Object.assign({}, save.bulunanSilah), sure: sandikSilahSure(Object.keys(save.bulunanSilah)[0]), sahip: Object.assign({}, save.ownedGuns) };
    });
    assert.equal(r.esyaStok, 1); assert.equal(r.sureliVar, false, 'toplamak süreyi başlatmaz; çantadan başlatılır');
    assert.equal(Object.values(r.canta).reduce((a, b) => a + b, 0), 1); assert.ok(r.sure >= 30 && r.sure <= 45); assert.deepEqual(r.sahip, {}, 'kayıtta sahip olunmaz');
  });
  await p.close();
} finally {
  await b.close();
  sunucu.close();
}
console.log(sonuclar.join('\n'));
if (hatalar.length) console.log('Sayfa hataları:', hatalar.slice(0, 5));
const kotu = sonuclar.filter((s) => s.startsWith('✗')).length + (hatalar.length ? 1 : 0);
console.log(kotu ? `\n${kotu} SORUN` : `\nTAMAM (${sonuclar.length} sınama)`);
process.exit(kotu ? 1 : 0);
