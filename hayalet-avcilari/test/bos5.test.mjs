// Hayalet Avcıları: BOS5 — boss canı, evre kalkanları (%66/%33), öfke (%25) ve hasar sınırı.
// Çalıştırma: node test/bos5.test.mjs   (Playwright + Chromium; ağ, Firebase ve emülatör gerekmez)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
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
async function sayfaAc(dil = 'tr', w = 390, h = 844) {
  const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript((d) => {
    localStorage.setItem('hayaletAvcilariDil', d);
    localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  }, dil);
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof bossHasarSinirla === 'function' && typeof bossSaldiriKur === 'function', null, { timeout: 20000 });
  await p.evaluate(() => {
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
    window.__boss = (lv = 3, x = 800, y = 600) => {
      __kur(lv); game.player.x = 400; game.player.y = 600; spawnBoss();
      const bo = game.ghosts[0]; bo.x = x; bo.y = y; bo.speed = 0; bo.hp = bo.maxHp = 1000; bo.nextShot = 1e12; return bo;
    };
  });
  return p;
}

const HIT = 0.6;
// Tipik oyuncu profili (Kinkin imza silahı, isabet %60): [bölüm, hasar sv, atış sv, silah, bot]; bot yalnız ilk 5 bölümde (bedava)
const GUN = { none: { d: 1, n: 1 }, baloncuk: { d: 0.65, n: 1 }, yesil: { d: 1, n: 2 }, yildiz: { d: 0.65, n: 1, x: 1.1 }, gokk: { d: 0.9, n: 1 } };
const PROFIL = [[1, 0, 0, 'none', 1], [5, 2, 2, 'baloncuk', 1], [10, 4, 4, 'yesil', 0], [20, 6, 6, 'yildiz', 0], [30, 8, 8, 'gokk', 0]];
function dps([L, ud, uf, gun, bot]) {
  const g = GUN[gun], delay = (600 - 450 * uf / 10) * g.d;
  const oyuncu = (1000 / delay) * (1 + ud) * g.n * HIT * (g.x || 1);
  const bt = bot ? (1000 / 750) * (1 + Math.floor(L / 5)) * HIT * 0.7 : 0; // bot: 750 ms aralık, menzil/arama payı %70
  return oyuncu + bt;
}
const KALKAN_KAYBI = 2 * 3 * 0.8; // iki evre kalkanı × 3 sn × %80: oyuncu vurmaya devam ederse kaybedilen tam hasar süresi
const BANT = { 1: [35, 45], 5: [45, 65], 10: [55, 70], 20: [70, 90], 30: [70, 90] };

try {
  const p = await sayfaAc();

  await sina('(a) hp formülü: tablo noktaları, çok oyunculu / bot ölçeği, 30 sonrası artış, bölümle artar', async () => {
    const r = await p.evaluate(() => ({
      t: [1, 5, 10, 20, 30].map((l) => bossHpHesapla(l, 1, false)), eski: [1, 5, 10, 20, 30].map((l) => 8 + l * 4),
      iki: bossHpHesapla(10, 2, false), bot: bossHpHesapla(10, 1, true), bot3: bossHpHesapla(3, 1, true), ort: bossHpHesapla(15, 1, false),
      s31: bossHpHesapla(31, 1, false), s40: bossHpHesapla(40, 1, false),
      dizi: Array.from({ length: 40 }, (_, i) => bossHpHesapla(i + 1, 1, false)),
    }));
    assert.deepEqual(r.t, [55, 300, 850, 1600, 2030]);
    r.t.forEach((v, i) => assert.ok(v >= 4 * r.eski[i], 'eski formülden en az 4 kat'));
    assert.equal(r.iki, Math.round(850 * 1.75)); assert.equal(r.bot, Math.round(850 * 1.12));
    assert.equal(r.bot3, 178, 'bölüm 3, botDeneme içinde: bot artışı yok'); // 55 + (300-55)/2 = 177,5 → 178
    assert.equal(r.ort, 1225); assert.equal(r.s31, 2055); assert.equal(r.s40, 2280);
    for (let i = 1; i < r.dizi.length; i++) assert.ok(r.dizi[i] > r.dizi[i - 1], 'can bölümle artar');
  });

  await sina('(b) hedef öldürme süreleri bantlarda (hesaplanan DPS, kalkan kaybı dahil); eski formül 10 sn altı', async () => {
    const hp = await p.evaluate(() => [1, 5, 10, 20, 30].map((l) => bossHpHesapla(l, 1, false)));
    const satir = [];
    PROFIL.forEach((pr, i) => {
      const d = dps(pr), sn = hp[i] / d + KALKAN_KAYBI, eski = (8 + pr[0] * 4) / d;
      satir.push(`   L${pr[0]}: DPS ${d.toFixed(2)}  eski ${eski.toFixed(1)} sn  yeni ${sn.toFixed(1)} sn (hp ${hp[i]})`);
      const [a, c] = BANT[pr[0]];
      assert.ok(sn >= a && sn <= c, `bölüm ${pr[0]}: ${sn.toFixed(1)} sn bant ${a}-${c} dışında`);
      assert.ok(eski < 10, 'eski boss 10 sn altında ölüyordu');
    });
    console.log(satir.join('\n'));
  });

  await sina('(c) evre kalkanı: %66 ve %33\'te açılır, 3 sn sonra kapanır, minyon çağırır, hasarı %80 azaltır', async () => {
    const r = await p.evaluate(() => {
      const bo = __boss(3); bo.hp = bo.maxHp = 1000; const o = {};
      const minyon = () => game.ghosts.filter((g) => g.fromBoss).length;
      bo.hp = 700; bossEvreAdim(0.016); o.k0 = bo.kalkan || 0; // %70: henüz yok
      bo.hp = 650; bossEvreAdim(0.016); o.k1 = bo.kalkan; o.min1 = minyon();
      o.azalmis = bossHasarSinirla(bo, 10); // 10 × 0,2
      bossEvreAdim(1.5); o.yari = bo.kalkan; bossEvreAdim(1.6); o.bitti = bo.kalkan;
      o.normal = bossHasarSinirla(bo, 10);
      bossEvreAdim(0.016); o.tekrar = bo.kalkan; // %65: aynı eşik ikinci kez açmaz
      bo.hp = 320; bossEvreAdim(0.016); o.k2 = bo.kalkan;
      bossEvreAdim(3.1); o.k2son = bo.kalkan;
      bo.hp = 100; bossEvreAdim(0.016); o.k3 = bo.kalkan || 0; // üçüncü evre yok
      return o;
    });
    assert.equal(r.k0, 0); assert.ok(r.k1 > 2.9 && r.k1 <= 3); assert.ok(r.min1 >= 3, 'minyon dalgası ' + r.min1);
    assert.ok(Math.abs(r.azalmis - 2) < 1e-9, String(r.azalmis)); assert.ok(r.yari > 1.4 && r.yari < 1.6);
    assert.equal(r.bitti, 0); assert.equal(r.normal, 10); assert.equal(r.tekrar, 0);
    assert.ok(r.k2 > 2.9); assert.equal(r.k2son, 0); assert.equal(r.k3, 0);
  });

  await sina('(d) gerçek oyun döngüsünde (update) kalkan açılır ve dt ile akar', async () => {
    const r = await p.evaluate(() => {
      const bo = __boss(3); bo.hp = 600; // %60: ilk eşik aşılmış
      game.paused = false;
      update(1 / 60, performance.now());
      const acik = bo.kalkan;
      for (let i = 0; i < 60; i++) update(1 / 60, performance.now());
      const yarim = bo.kalkan; // ~1 sn sonra
      game.paused = true;
      const bekle = bo.kalkan; // duraklatmada update çağrılmaz (oyun döngüsü atlar): süre sabit
      return { acik, yarim, bekle, ayni: bo.kalkan === bekle, dbg: [game.ghosts.indexOf(bo), bo.hp, bo.maxHp, game.running, JSON.stringify(bo.ev), game.ghosts.length] };
    });
    assert.ok(r.yarim > 1.9 && r.yarim < 2.1, 'kalkan ~1 sn sonra ~2 sn kalmalı: ' + r.yarim);
    assert.ok(r.acik > 2.9 && r.acik <= 3, 'oyun döngüsünde kalkan açıldı: ' + r.acik); assert.ok(r.ayni);
  });

  await sina('(e) tek vuruş tavanı: maxHp\'nin %6\'sı; boss olmayana dokunmaz; kalkanda tavan da azalır', async () => {
    const r = await p.evaluate(() => {
      const bo = __boss(3); bo.hp = bo.maxHp = 1000; bo.kalkan = 0;
      const o = { buyuk: bossHasarSinirla(bo, 500), kucuk: bossHasarSinirla(bo, 20), sifir: bossHasarSinirla(bo, 0) };
      o.normal = bossHasarSinirla({ isBoss: false, hp: 10, maxHp: 10 }, 500);
      bo.kalkan = 2; o.kalkanTavan = bossHasarSinirla(bo, 500);
      return o;
    });
    assert.equal(r.buyuk, 60); assert.equal(r.kucuk, 20); assert.equal(r.sifir, 0); assert.equal(r.normal, 500);
    assert.ok(Math.abs(r.kalkanTavan - 12) < 1e-9, String(r.kalkanTavan));
  });

  await sina('(f) host "hit" olayı (istemci vuruşu) boss\'ta ortak sınırdan geçer', async () => {
    const r = await p.evaluate(() => {
      const bo = __boss(3); bo.hp = bo.maxHp = 1000; bo.kalkan = 0; bo.id = 77; const o = {};
      applyHostEvent({ type: 'hit', gi: 77, dmg: 400 }); o.olay = 1000 - bo.hp; // 60
      bo.hp = 1000; bo.kalkan = 2; applyHostEvent({ type: 'hit', gi: 77, dmg: 10 }); o.olayKalkan = 1000 - bo.hp;
      return o;
    });
    assert.equal(r.olay, 60); assert.ok(Math.abs(r.olayKalkan - 2) < 1e-9, String(r.olayKalkan));
  });

  await sina('(g) öfke: %25 altında bir kez hız ve atış artar; sınırlı', async () => {
    const r = await p.evaluate(() => {
      const bo = __boss(12); bo.hp = bo.maxHp = 1000; bo.speed = 120 * HIZ_ORAN; bo.fireRate = 2000; bo.kalkan = 0;
      bo.ev = [true, true]; bo.hp = 300; bossEvreAdim(0.016); const once = { ofke: !!bo.ofke };
      bo.hp = 240; bossEvreAdim(0.016); const sonra = { hiz: bo.speed, ates: bo.fireRate, ofke: !!bo.ofke };
      bo.hp = 100; bossEvreAdim(0.016); const tekrar = { hiz: bo.speed, ates: bo.fireRate };
      const y = __boss(30); y.hp = y.maxHp = 1000; y.speed = 150 * HIZ_ORAN; y.fireRate = 1200; y.ev = [true, true]; y.hp = 100; bossEvreAdim(0.016);
      return { once, sonra, tekrar, yuksek: { hiz: y.speed, ates: y.fireRate }, tavan: DENGE.bossHizTavan, oran: HIZ_ORAN };
    });
    assert.equal(r.once.ofke, false); assert.equal(r.sonra.ofke, true);
    assert.ok(Math.abs(r.sonra.hiz - 138 * r.oran) < 1e-9); assert.ok(Math.abs(r.sonra.ates - 1600) < 1e-9);
    assert.deepEqual(r.tekrar, { hiz: r.sonra.hiz, ates: r.sonra.ates }, 'ikinci kez artmaz');
    assert.ok(r.yuksek.hiz <= r.tavan * 1.15 + 1e-9); assert.ok(r.yuksek.ates >= 1100);
  });

  await sina('(h) süper ve araç kaynakları: süper çarpan tavanı 1,5; araç ×0,5; sonra tek vuruş tavanı', async () => {
    const r = await p.evaluate(() => {
      const bo = __boss(3); bo.hp = bo.maxHp = 10000; bo.kalkan = 0; // tavan 600
      return {
        tavan: [DENGE.bossSuperTavan, DENGE.bossAracCarpan],
        s3: bossHasarSinirla(bo, 30, 'super', 3), s2: bossHasarSinirla(bo, 20, 'super', 2), s15: bossHasarSinirla(bo, 15, 'super', 1.5), s1: bossHasarSinirla(bo, 10, 'super', 1),
        arac: bossHasarSinirla(bo, 40, 'arac'), aracBuyuk: bossHasarSinirla(bo, 5000, 'arac'), norm: bossHasarSinirla(bo, 40),
        carp: [bossSuperCarpan(1.5), bossSuperCarpan(2), bossSuperCarpan(3)],
      };
    });
    assert.deepEqual(r.tavan, [1.5, 0.5]);
    assert.equal(r.s3, 15); assert.equal(r.s2, 15); assert.equal(r.s15, 15); assert.equal(r.s1, 10);
    assert.equal(r.arac, 20); assert.equal(r.aracBuyuk, 600); assert.equal(r.norm, 40); assert.deepEqual(r.carp, [1.5, 1.5, 1.5]);
  });

  await sina('(i) spawnBoss yeni canı kullanır; çok oyunculuda (kurucu) ve botlu tek kişilikte artar', async () => {
    const r = await p.evaluate(() => {
      __kur(10); game.bot = null; spawnBoss(); const tek = game.ghosts[0].maxHp;
      __kur(10); game.bot = null; online.mode = 'host'; online.remotePlayers = { a: { x: 1, y: 1, dead: false }, b: { x: 2, y: 2, dead: false } };
      spawnBoss(); const uc = game.ghosts[0].maxHp; online.mode = null; online.remotePlayers = {};
      __kur(10); game.bot = { hp: 6 }; spawnBoss(); const botlu = game.ghosts[0].maxHp; game.bot = null;
      return { tek, uc, botlu };
    });
    assert.equal(r.tek, 850); assert.equal(r.uc, Math.round(850 * 2.5)); assert.equal(r.botlu, Math.round(850 * 1.12));
  });

  await sina('(j) yeni kodda Math.random yok; sayfa hatası yok', async () => {
    const kod = fs.readFileSync(path.join(WWW, 'boss-evre.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    assert.ok(!/Math\.random/.test(kod));
    assert.deepEqual(hatalar, []);
  });
  await p.close();
} finally {
  await b.close();
  sunucu.close();
}
console.log(sonuclar.join('\n'));
const kotu = sonuclar.filter((s) => s.startsWith('✗')).length;
console.log(kotu ? `\n${kotu} SORUN` : `\nTAMAM (${sonuclar.length} sınama)`);
process.exit(kotu ? 1 : 0);
