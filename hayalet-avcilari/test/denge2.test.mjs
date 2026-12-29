// Hayalet Avcıları: DNG2 — denge2.test.mjs — çevrimdışı sınama.
// Güç süreleri, çarpanlar, Veryi/Ponko/Rani/Fanatik/Mıknatıs, hız eğrisi/tavan, hayalet hızı tavanı,
// erken bölümler, güç yıldızı olasılığı, eski/yeni kayıt, ucuz basamaklar sınanır.
// Çalıştırma: node hayalet-avcilari/test/denge2.test.mjs   (Playwright + Chromium; Firebase gerekmez)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4' };
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;
const sonuclar = [];
function sina(ad, fn) {
  try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); }
}
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
const hatalar = [];
try {
  const p = await b.newPage({ viewport: { width: 844, height: 390 } });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(() => {
    localStorage.setItem('hayaletAvcilariDil', 'tr');
    localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
    const kayit = [];
    window.__admob = kayit;
    window.__dinle = {};
    window.__olay = (ad) => (window.__dinle[ad] || []).forEach((fn) => fn());
    const cagri = (ad, sonuc) => async (arg) => {
      kayit.push({ ad, arg: arg === undefined ? null : JSON.parse(JSON.stringify(arg)) });
      return sonuc;
    };
    const onay = { status: 'NOT_REQUIRED', isConsentFormAvailable: false, canRequestAds: true, privacyOptionsRequirementStatus: 'NOT_REQUIRED' };
    window.Capacitor = { Plugins: { AdMob: {
      initialize: cagri('initialize'),
      requestConsentInfo: cagri('requestConsentInfo', onay),
      showConsentForm: cagri('showConsentForm', onay),
      addListener: (olay, fn) => {
        kayit.push({ ad: 'addListener', arg: olay });
        (window.__dinle[olay] = window.__dinle[olay] || []).push(fn);
        return Promise.resolve({ remove: async () => {} });
      },
      prepareInterstitial: cagri('prepareInterstitial'),
      prepareRewardVideoAd: cagri('prepareRewardVideoAd'),
      showInterstitial: cagri('showInterstitial'),
      showRewardVideoAd: cagri('showRewardVideoAd'),
      showPrivacyOptionsForm: cagri('showPrivacyOptionsForm'),
    } } };
  });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof turPerdeleriniKapat === 'function' && typeof fireProjectile === 'function');
  await p.evaluate(() => {
    window.__sahne = () => {
      startGame(); game.paused = true; game.ghosts = []; game.pickups = []; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9;
      game.walls = []; game.player.x = 800; game.player.y = 700; game.player.invuln = 1e9; game.bot = null;
      game.camera.x = game.player.x - game.W / 2; game.camera.y = game.player.y - game.H / 2;
    };
    window.__hayalet = (x, y, hp = 3, ek = {}) => { const g = { x, y, r: 22, speed: 60, hp, maxHp: hp, size: 40, ...ek }; game.ghosts.push(g); return g; };
    window.__ilerle = (sn, now) => { for (let t = 0; t < sn; t += 1 / 30) update(1 / 30, (now || performance.now()) + t * 1000); };
  });

  // 1. güç süreleri
  {
    const r = await p.evaluate(() => {
      const beklenen = { kinkin:10000, veryi:10000, kornet:12000, mark:15000, kent:6000, ponko:10000, gul:12000, rani:12000, beti:10000, fanatik:8000, silsen:10000, sercin:12000 };
      const hatalar = [];
      for (const [k, v] of Object.entries(beklenen)) {
        const d = CHAR_POWERS[k]?.duration;
        if (d !== v) hatalar.push(`${k}: ${d} !== ${v}`);
        if (d > 15000) hatalar.push(`${k} > 15000`);
      }
      return hatalar;
    });
    sina('güç süreleri', () => assert.deepEqual(r, []));
  }

  // 2. güç çarpanları sınırda
  {
    const r = await p.evaluate(() => ({
      gucHiz: DENGE.gucHiz, gucHasar: DENGE.gucHasar, gucAtis: DENGE.gucAtis
    }));
    sina('güç çarpanları sınırda', () => {
      assert.equal(r.gucHiz, 1.25); // HIZ1
      assert.equal(r.gucHasar, 2);
      assert.equal(r.gucAtis, 1.75);
      assert.ok(r.gucHiz <= 1.5);
      assert.ok(r.gucHasar <= 2);
      assert.ok(r.gucAtis <= 1.8);
    });
  }

  // 3. Veryi gücü mermi hasarını 2 katına çıkarır
  {
    const r = await p.evaluate(() => {
      __sahne();
      const P = game.player;
      P.gun = ''; P.damage = 10;
      P.power = { type: 'veryi', expires: performance.now() + 1e7 };
      game.projectiles = [];
      fireProjectile({ x: P.x + 100, y: P.y });
      const dmg1 = game.projectiles[0]?.dmg;
      P.gun = 'bazuka';
      game.projectiles = [];
      fireProjectile({ x: P.x + 100, y: P.y });
      const dmg2 = game.projectiles[0]?.dmg;
      return { dmg1, dmg2 };
    });
    sina('Veryi gücü mermi hasarını 2 katına çıkarır', () => {
      assert.equal(r.dmg1, 20);
      assert.equal(r.dmg2, 40);
    });
  }

  // 4. Ponko gücü gecikmeyi 1,75'e böler
  {
    const r = await p.evaluate(() => {
      __sahne();
      const P = game.player;
      P.gun = ''; P.damage = 10; P.range = 1000; P.fireDelay = 700;
      P.power = { type: 'ponko', expires: performance.now() + 1e7 };
      __hayalet(P.x + 100, P.y, 1000, { speed: 0 });
      game.projectiles = []; game.lastFire = 0;
      update(1/60, 1e9); // ilk atış
      const c1 = game.projectiles.length;
      update(1/60, 1e9 + 390); // 390 ms sonra
      const c2 = game.projectiles.length;
      update(1/60, 1e9 + 410); // 410 ms sonra
      const c3 = game.projectiles.length;
      return { c1, c2, c3 };
    });
    sina('Ponko gücü gecikmeyi 1,75\'e böler', () => {
      assert.equal(r.c1, 1);
      assert.equal(r.c2, 1);
      assert.equal(r.c3, 2);
    });
  }

  // 5. Veryi: can 1-8 için atış sayısı oranı
  {
    const gucHasar = await p.evaluate(() => DENGE.gucHasar);
    const oranlar = [];
    for (let can = 1; can <= 8; can++) {
      const taban = Math.ceil(can / 2);
      const guc = Math.ceil(can / (2 * gucHasar));
      oranlar.push(taban / guc);
    }
    const ort = oranlar.reduce((a,b)=>a+b,0)/oranlar.length;
    const max = Math.max(...oranlar);
    sina('Veryi: can 1-8 için atış sayısı oranı', () => {
      assert.ok(ort <= 1.8);
      assert.ok(max <= 2.0);
    });
  }

  // 6. hız eğrisi
  {
    const r = await p.evaluate(() => {
      const beklenen = [106, 109.2, 112.4, 115.0, 117.7, 119.8, 121.9, 123.5, 125.1, 126.1, 127.2] /* HIZ1 */;
      const sonuc = [];
      for (let sv = 0; sv <= 10; sv++) {
        save.upgradesByChar.kinkin.speed = sv;
        const s = computeStats('kinkin').speed * 60;
        sonuc.push(Math.round(s * 10) / 10);
      }
      save.upgradesByChar.kinkin.speed = 0;
      return { sonuc, beklenen };
    });
    sina('hız eğrisi', () => {
      for (let i = 0; i <= 10; i++) {
        assert.ok(Math.abs(r.sonuc[i] - r.beklenen[i]) <= 0.1, `sv${i}: ${r.sonuc[i]} vs ${r.beklenen[i]}`);
      }
      // kesin artan
      for (let i = 1; i <= 10; i++) assert.ok(r.sonuc[i] > r.sonuc[i-1]);
      // azalan getiri
      for (let i = 2; i <= 10; i++) {
        const fark = r.sonuc[i] - r.sonuc[i-1];
        const onceki = r.sonuc[i-1] - r.sonuc[i-2];
        assert.ok(fark <= onceki + 0.15);
      }
    });
  }

  // 7. hız yükseltmesinin toplamı
  {
    const r = await p.evaluate(() => {
      const oranlar = [];
      for (const k of Object.keys(CHARACTERS)) {
        const eski = save.upgradesByChar[k];
        save.upgradesByChar[k] = { speed: 0, damage: 0, fireRate: 0, range: 0 };
        const s0 = computeStats(k).speed * 60;
        save.upgradesByChar[k].speed = 10;
        const s10 = computeStats(k).speed * 60;
        oranlar.push(s10 / s0);
        save.upgradesByChar[k] = eski;
      }
      return oranlar;
    });
    sina('hız yükseltmesinin toplamı', () => {
      for (const o of r) {
        assert.ok(Math.abs(o - 1.20) <= 0.005, `oran ${o}`); // HIZ1
        assert.ok(o <= 1.25);
      }
    });
  }

  // 8. geçici hız ve bileşik tavan
  {
    const r = await p.evaluate(() => {
      const orj = save.upgradesByChar.kinkin.speed;
      const sonuclar = {};
      for (const sv of [0, 5, 10]) {
        save.upgradesByChar.kinkin.speed = sv;
        __sahne();
        const P = game.player;
        P.power = { type: 'kinkin', expires: performance.now() + 1e7 };
        game.inputDir.x = 1; game.inputDir.y = 0;
        P.x = 800; P.y = 300; // y=700'de nehir var; yürüme sınaması açık zeminde yapılır
        for (let i = 0; i < 60; i++) update(1/60, performance.now() + i * 1000/60);
        sonuclar[`sv${sv}`] = P.x - 800;
      }
      // güç kapalı sv10
      save.upgradesByChar.kinkin.speed = 10;
      __sahne();
      const P2 = game.player;
      P2.power = null;
      game.inputDir.x = 1; game.inputDir.y = 0;
      P2.x = 800; P2.y = 300;
      for (let i = 0; i < 60; i++) update(1/60, performance.now() + i * 1000/60);
      sonuclar.sv10kapali = P2.x - 800;
      save.upgradesByChar.kinkin.speed = orj;
      return sonuclar;
    });
    const tavan = 148.4; // HIZ1: 106 × 1,4
    sina('geçici hız ve bileşik tavan', () => {
      const m = JSON.stringify(r);
      assert.ok(Math.abs(r.sv0 - 132.5) <= 132.5 * 0.02, 'sv0 ' + m);
      assert.ok(Math.abs(r.sv5 - tavan) <= tavan * 0.02, 'sv5 ' + m);
      assert.ok(Math.abs(r.sv10 - tavan) <= tavan * 0.02, 'sv10 ' + m);
      assert.ok(Math.abs(r.sv10kapali - 127.2) <= 127.2 * 0.02, 'sv10 güçsüz ' + m);
      // hiçbir durumda taban × 1,4 tavanı aşılmaz
      for (const v of Object.values(r)) assert.ok(v <= tavan * 1.02, 'tavan aşıldı ' + m);
    });
  }

  // 9. hayalet hızı tavanı
  {
    const r = await p.evaluate(() => {
      game.level = 40;
      game.ghosts = [];
      for (let i = 0; i < 50; i++) spawnGhost();
      const hizlar = game.ghosts.map(g => g.speed);
      const max = Math.max(...hizlar);
      const min = Math.min(...hizlar);
      // boss
      game.ghosts = [];
      spawnBoss();
      const boss = game.ghosts.find(g => g.isBoss);
      const bossHiz = boss?.speed;
      // minyon
      game.ghosts = [];
      if (boss) spawnBossMinion(boss);
      const minyon = game.ghosts.find(g => g.fromBoss);
      const minyonHiz = minyon?.speed;
      // kinkin sv0 hızı
      const kinkinHiz = computeStats('kinkin').speed * 60;
      return { hizlar, max: max / HIZ_ORAN, min: min / HIZ_ORAN, bossHiz: bossHiz / HIZ_ORAN, minyonHiz: minyonHiz / HIZ_ORAN, kinkinHiz: kinkinHiz / HIZ_ORAN }; // HIZ1: eski ölçekte
    });
    sina('hayalet hızı tavanı', () => {
      assert.ok(r.max <= 150.0001);
      assert.ok(r.max >= 130);
      assert.ok(Math.abs(r.bossHiz - 150) < 1e-6);
      assert.ok(Math.abs(r.minyonHiz - 165) < 1e-6);
      assert.ok(r.kinkinHiz > 150 && r.kinkinHiz > 165);
    });
  }

  // 10. erken bölümler değişmedi
  {
    const r = await p.evaluate(() => {
      const sonuc = {};
      for (let L = 1; L <= 5; L++) {
        game.level = L;
        game.ghosts = [];
        for (let i = 0; i < 40; i++) spawnGhost();
        const hizlar = game.ghosts.map(g => g.speed / HIZ_ORAN); // HIZ1: eski ölçekte
        sonuc[`L${L}`] = { min: Math.min(...hizlar), max: Math.max(...hizlar) };
      }
      return sonuc;
    });
    sina('erken bölümler değişmedi', () => {
      // L1: [32,52] -> max ≤ 52, min ≥ 32 (ateş eden yok)
      assert.ok(r.L1.max <= 52 + 1e-6, JSON.stringify(r));
      assert.ok(r.L1.min >= 32 - 1e-6, JSON.stringify(r));
      // L2: [30,50]
      assert.ok(r.L2.max <= 50 + 1e-6, JSON.stringify(r));
      assert.ok(r.L2.min >= 30 - 1e-6, JSON.stringify(r));
      // L3: [26,46]
      assert.ok(r.L3.max <= 46 + 1e-6, JSON.stringify(r));
      assert.ok(r.L3.min >= 26 * 0.7 - 1e-6, JSON.stringify(r)); // ATS1: L3-4'te az atıcı (×0,7)
      // L4: [44,64]
      assert.ok(r.L4.max <= 64 + 1e-6, JSON.stringify(r));
      assert.ok(r.L4.min >= 44 * 0.7 - 1e-6, JSON.stringify(r));
      // L5: [80,100] (ateş eden ×0.7 olabilir, en az 80*0.7=56, ama en büyük ≥ 80)
      assert.ok(r.L5.max <= 100 + 1e-6, JSON.stringify(r));
      assert.ok(r.L5.max >= 80, JSON.stringify(r));
    });
  }

  // 11. güç yıldızı olasılığı
  {
    const r = await p.evaluate(() => {
      const orj = Math.random;
      const sonuc = {};
      // normal hayalet, güç kapalı, gucBitis çok eski
      __sahne();
      delete game.gucBitis;
      game.pickups = [];
      Math.random = () => 0.03;
      const g1 = __hayalet(800, 700, 1, { speed: 0 });
      killGhost(g1, 0);
      sonuc.p03 = game.pickups.some(p => p.kind === 'guc');
      game.pickups = [];
      Math.random = () => 0.02;
      const g2 = __hayalet(800, 700, 1, { speed: 0 });
      killGhost(g2, 0);
      sonuc.p02 = game.pickups.some(p => p.kind === 'guc');
      Math.random = orj;
      return sonuc;
    });
    sina('güç yıldızı olasılığı', () => {
      assert.equal(r.p03, false);
      assert.equal(r.p02, true);
    });
  }

  // 12. güç bitince 20 sn yıldız yok (+ boss her durumda 1 yıldız)
  {
    const r = await p.evaluate(async () => {
      const orj = Math.random;
      const sonuc = {};
      // güç bitince 20 sn yıldız yok
      __sahne();
      const P = game.player;
      P.power = { type: 'kinkin', expires: performance.now() + 30 };
      game.pickups = [];
      // 80 ms bekle
      await new Promise(r => setTimeout(r, 80));
      getActivePower(); // gücü temizler, game.gucBitis yazar
      Math.random = () => 0;
      const g1 = __hayalet(800, 700, 1, { speed: 0 });
      killGhost(g1, 0);
      sonuc.yildizYok = game.pickups.some(p => p.kind === 'guc');
      game.pickups = [];
      // 21 sn geçmiş gibi yap
      game.gucBitis -= 21000;
      const g2 = __hayalet(800, 700, 1, { speed: 0 });
      killGhost(g2, 0);
      sonuc.yildizVar = game.pickups.some(p => p.kind === 'guc');
      // boss her durumda 1 yıldız (gucBitis taze iken bile)
      game.pickups = [];
      game.gucBitis = performance.now(); // taze
      const boss = __hayalet(800, 700, 5, { isBoss: true, r: 44, size: 80, speed: 0 });
      killGhost(boss, 0);
      sonuc.bossYildiz = game.pickups.filter(p => p.kind === 'guc').length;
      Math.random = orj;
      return sonuc;
    });
    sina('güç bitince 20 sn yıldız yok', () => {
      assert.equal(r.yildizYok, false);
      assert.equal(r.yildizVar, true);
      assert.equal(r.bossYildiz, 1);
    });
  }

  // 13. mıknatıs yarıçapı
  {
    const r = await p.evaluate(() => {
      __sahne();
      const P = game.player;
      P.power = { type: 'mark', expires: performance.now() + 1e7 };
      P.range = 0; game.pet = null; game.bot = null;
      game.pickups = [
        { x: P.x + 500, y: P.y, kind: 'para', value: 5, life: 12 },
        { x: P.x + 700, y: P.y, kind: 'para', value: 5, life: 12 }
      ];
      __ilerle(0.5, performance.now());
      const p1 = game.pickups.find(p => p.x < P.x + 500); // 500 px'teki yaklaştıysa x azalmış ya da toplanıp yok olmuş
      const p2 = game.pickups.find(p => p.x === P.x + 700); // 700 px'teki aynen kalmalı
      return { p1Var: !!p1, p2Var: !!p2, p1x: p1?.x, p2x: p2?.x };
    });
    sina('mıknatıs yarıçapı', () => {
      // 500 px'teki ya yok olmuş ya da x küçülmüş
      assert.ok(!r.p1Var || r.p1x < 800 + 500);
      // 700 px'teki aynen kalmış
      assert.ok(r.p2Var && r.p2x === 800 + 700);
    });
  }

  // 14. Rani en çok 2 can ve Fanatik darbe aralığı
  {
    const r = await p.evaluate(() => {
      // Rani
      __sahne();
      const P = game.player;
      P.maxHp = 10; P.hp = 1;
      P.power = { type: 'rani', expires: performance.now() + 1e7 };
      game.healTimer = 0;
      __ilerle(12, performance.now());
      const raniHp = P.hp;
      const raniDarbe = Math.floor(CHAR_POWERS.rani.duration / 5000);
      // Fanatik
      __sahne();
      const Q = game.player;
      Q.power = { type: 'fanatik', expires: performance.now() + 1e7 };
      Q.damage = 1; Q.range = 0; game.pet = null;
      const g = __hayalet(Q.x + 50, Q.y, 1e6, { speed: 0 });
      game.pulseTimer = 0;
      const t0 = performance.now();
      for (let i = 0; i < 240; i++) { g.x = Q.x + 50; g.y = Q.y; update(1 / 30, t0 + i * 33.3); } // itme efekti uzaklaştırmasın: her adımda geri koy
      const fanatikDarbe = 1e6 - g.hp;
      return { raniHp, raniDarbe, fanatikDarbe };
    });
    sina('Rani en çok 2 can ve Fanatik darbe aralığı', () => {
      assert.equal(r.raniHp, 3); // 1 + 2 = 3
      assert.equal(r.raniDarbe, 2);
      assert.ok(r.fanatikDarbe >= 9 && r.fanatikDarbe <= 11); // 10 ± 1
    });
  }

  // 15. eski kayıt göçü
  {
    const c2 = await b.newContext({ viewport: { width: 844, height: 390 } });
    const p2 = await c2.newPage();
    await p2.addInitScript(() => {
      localStorage.setItem('hayaletAvcilariDil', 'tr');
      localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
      localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
      if (!sessionStorage.getItem('__tohum')) {
        sessionStorage.setItem('__tohum', '1');
        localStorage.setItem('hayaletAvcilariSave_v1', JSON.stringify({
          para: 1000, selectedChar: 'kinkin', unlockedChars: { kinkin: true },
          upgradesByChar: { kinkin: { speed: 10, damage: 0, fireRate: 0, range: 0 } },
          ownedPets: { kedi: true }, extraBot: true, _charUpgradesIsolated: true
        }));
      }
    });
    await p2.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
    await p2.goto(adres, { waitUntil: 'load' });
    await p2.waitForFunction(() => typeof startGame === 'function');
    const r1 = await p2.evaluate(() => ({
      para: save.para,
      speed: save.upgradesByChar.kinkin.speed,
      kedi: save.ownedPets.kedi,
      extraBot: save.extraBot,
      dengeSurum: save.dengeSurum,
      bot1: save.bot1
    }));
    sina('eski kayıt göçü (ilk yükleme)', () => {
      assert.equal(r1.para, 25375);
      assert.equal(r1.speed, 10);
      assert.equal(r1.kedi, true);
      assert.equal(r1.extraBot, true);
      assert.equal(r1.dengeSurum, 3); assert.equal(r1.bot1, true); // kurucu oyuncu hakkı
    });
    await p2.reload();
    await p2.waitForFunction(() => typeof startGame === 'function');
    const r2 = await p2.evaluate(() => ({ para: save.para, dengeSurum: save.dengeSurum }));
    sina('eski kayıt göçü (yeniden yükleme)', () => {
      assert.equal(r2.para, 25375);
      assert.equal(r2.dengeSurum, 3);
    });
    await c2.close();
  }

  // 15b. hız iadesi: Kinkin sv5 (775) + Veryi sv3 (175) = 950; yarım değer yukarı
  {
    const c4 = await b.newContext({ viewport: { width: 844, height: 390 } });
    const p4 = await c4.newPage();
    await p4.addInitScript(() => {
      localStorage.setItem('hayaletAvcilariDil', 'tr');
      localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
      localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
      if (!sessionStorage.getItem('__tohum')) {
        sessionStorage.setItem('__tohum', '1');
        localStorage.setItem('hayaletAvcilariSave_v1', JSON.stringify({
          para: 0, selectedChar: 'kinkin', unlockedChars: { kinkin: true, veryi: true }, _charUpgradesIsolated: true,
          upgradesByChar: { kinkin: { speed: 5, damage: 2, fireRate: 0, range: 0 }, veryi: { speed: 3, damage: 0, fireRate: 0, range: 0 } },
        }));
      }
    });
    await p4.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
    await p4.goto(adres, { waitUntil: 'load' });
    await p4.waitForFunction(() => typeof startGame === 'function');
    const r4 = await p4.evaluate(() => ({ para: save.para, kHiz: save.upgradesByChar.kinkin.speed, kHasar: save.upgradesByChar.kinkin.damage, vHiz: save.upgradesByChar.veryi.speed, iade: dengeIadeMiktari }));
    sina('hız iadesi: sv5 → 775, sv3 → 175; seviyeler düşmez', () => {
      assert.equal(r4.para, 950); assert.equal(r4.iade, 950);
      assert.equal(r4.kHiz, 5); assert.equal(r4.kHasar, 2); assert.equal(r4.vHiz, 3);
    });
    await c4.close();
  }

  // 16. yeni kayıt
  {
    const c3 = await b.newContext({ viewport: { width: 844, height: 390 } });
    const p3 = await c3.newPage();
    await p3.addInitScript(() => {
      localStorage.setItem('hayaletAvcilariDil', 'tr');
      localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
      localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
    });
    await p3.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
    await p3.goto(adres, { waitUntil: 'load' });
    await p3.waitForFunction(() => typeof startGame === 'function');
    const r = await p3.evaluate(() => ({
      para: save.para,
      dengeSurum: save.dengeSurum, bot1: save.bot1,
      speed: save.upgradesByChar.kinkin.speed
    }));
    sina('yeni kayıt', () => {
      assert.equal(r.para, 0);
      assert.equal(r.dengeSurum, 3); assert.equal(r.bot1, false);
      assert.equal(r.speed, 0);
    });
    await c3.close();
  }

  // 15c. sürüm 2 (deneme) kaydı: hız iadesi İKİNCİ KEZ yapılmaz, bot hakkı verilir, sürüm 3 olur
  {
    const c5 = await b.newContext({ viewport: { width: 844, height: 390 } });
    const p5 = await c5.newPage();
    await p5.addInitScript(() => {
      localStorage.setItem('hayaletAvcilariDil', 'tr');
      localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
      localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
      if (!sessionStorage.getItem('__tohum')) {
        sessionStorage.setItem('__tohum', '1');
        localStorage.setItem('hayaletAvcilariSave_v1', JSON.stringify({
          para: 500, dengeSurum: 2, selectedChar: 'kinkin', unlockedChars: { kinkin: true }, _charUpgradesIsolated: true,
          upgradesByChar: { kinkin: { speed: 10, damage: 0, fireRate: 0, range: 0 } },
        }));
      }
    });
    await p5.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
    await p5.goto(adres, { waitUntil: 'load' });
    await p5.waitForFunction(() => typeof startGame === 'function');
    const r5 = await p5.evaluate(() => ({ para: save.para, bot1: save.bot1, surum: save.dengeSurum, iade: dengeIadeMiktari }));
    sina('sürüm 2 kaydı: iade yinelenmez, bot1 = true, dengeSurum 3', () => {
      assert.equal(r5.para, 500); assert.equal(r5.iade, 0); assert.equal(r5.bot1, true); assert.equal(r5.surum, 3);
    });
    await c5.close();
  }

  // 18. deneme botu (K1-A): ilk 5 bölüm herkese; 6. bölümden itibaren yalnız bot1 olana; Dünya Turu'nda her zaman; çevrimiçinde yok
  {
    const r = await p.evaluate(async () => {
      const o = {};
      save.bot1 = false; save.extraBot = false;
      startGame(); game.paused = true; o.l1 = !!game.bot; // __sahne botu siler; gerçek başlangıç sınanır
      game.level = 5; spawnBot(); o.l5 = !!game.bot;
      game.level = 6; spawnBot(); o.l6 = !!game.bot;
      // 6. bölüme geçişte bir kez bildirim
      game.level = 5; nextLevel(); o.gecis = { level: game.level, bot: !!game.bot };
      await new Promise((r) => setTimeout(r, 2300)); // bölüm bildirimi 1,8 sn; botun ayrılma bildirimi 2 sn sonra gelir
      o.toast = document.getElementById('toast').textContent;
      save.bot1 = true; game.level = 6; spawnBot(); o.l6bot1 = !!game.bot;
      save.bot1 = false; game.dunyaTuru = true; game.level = 12; spawnBot(); o.tur = !!game.bot; game.dunyaTuru = false;
      // ikinci bot: yalnız extraBot && bot1
      save.extraBot = true; save.bot1 = false; game.level = 1; spawnBot(); o.ikiBot1yok = !!game.bot2;
      save.bot1 = true; spawnBot(); o.ikiBot1var = !!game.bot2;
      save.extraBot = false; save.bot1 = false;
      online.mode = 'host'; game.level = 1; spawnBot(); o.cevrimici = !!game.bot; online.mode = null;
      return o;
    });
    sina('deneme botu: L1 ve L5 var, L6 botsuz yok, bot1 ile var', () => {
      assert.equal(r.l1, true); assert.equal(r.l5, true); assert.equal(r.l6, false); assert.equal(r.l6bot1, true);
    });
    sina('6. bölüme botsuz geçince bir kez bildirim; Dünya Turu\'nda bot her zaman var; çevrimiçinde yok', () => {
      assert.equal(r.gecis.level, 6); assert.equal(r.gecis.bot, false);
      assert.ok(r.toast.includes('Bot burada ayrılıyor'), r.toast);
      assert.equal(r.tur, true); assert.equal(r.cevrimici, false);
    });
    sina('ikinci bot: bot1 yokken doğmaz, bot1 ile doğar', () => { assert.equal(r.ikiBot1yok, false); assert.equal(r.ikiBot1var, true); });
  }

  // 15. pet ve bot fiyatları, güç sırası; 16. mağaza satırları; 17. emek alt/üst sınırı
  {
    const r = await p.evaluate(() => {
      const o = { cost: Object.fromEntries(Object.keys(PETLER).map((k) => [k, PETLER[k].cost])), dps: Object.fromEntries(Object.keys(PETLER).map((k) => [k, PETLER[k].hasar / PETLER[k].ara])) };
      o.bot1Fiyat = DENGE.bot1Fiyat; o.botDeneme = DENGE.botDeneme;
      const satir = (ad) => [...document.querySelectorAll('#shop-content .shop-item')].find((e) => e.textContent.includes(ad));
      save.para = 1e7; save.bot1 = false; save.extraBot = false; online.mode = null;
      openShop(); showShopTab('upgrades');
      const b1 = satir('Yardımcı Bot'), b2 = satir('İkinci Bot');
      o.sira = [...document.querySelectorAll('#shop-content .shop-item')].indexOf(b1) < [...document.querySelectorAll('#shop-content .shop-item')].indexOf(b2);
      o.b1 = { metin: b1.querySelector('button').textContent.trim(), kapali: b1.querySelector('button').disabled };
      o.b2kapali = { metin: b2.querySelector('button').textContent.trim(), kapali: b2.querySelector('button').disabled };
      save.bot1 = true; refreshShop();
      o.b2acik = { metin: satir('İkinci Bot').querySelector('button').textContent.trim(), kapali: satir('İkinci Bot').querySelector('button').disabled };
      o.b1alindi = satir('Yardımcı Bot').querySelector('button').textContent.trim();
      save.bot1 = false; save.para = 0; goToMenu();
      return o;
    });
    sina('pet fiyatları güç sırasında (12000 < 30000 < 60000; hasar/sn artar)', () => {
      assert.deepEqual([r.cost.kedi, r.cost.kopek, r.cost.kus], [12000, 30000, 60000]);
      assert.ok(r.dps.kedi < r.dps.kopek && r.dps.kopek < r.dps.kus, JSON.stringify(r.dps));
    });
    sina('bot fiyatları ve mağaza satırları: Yardımcı Bot 60000, İkinci Bot 250000 ve bot1 yokken kapalı', () => {
      assert.equal(r.bot1Fiyat, 60000); assert.equal(r.botDeneme, 5); assert.equal(r.sira, true);
      assert.ok(r.b1.metin.includes('60000') && !r.b1.kapali, JSON.stringify(r.b1));
      assert.ok(r.b2kapali.kapali && r.b2kapali.metin.includes('Önce Yardımcı Bot'), JSON.stringify(r.b2kapali));
      assert.ok(!r.b2acik.kapali && r.b2acik.metin.includes('250000'), JSON.stringify(r.b2acik));
      assert.ok(r.b1alindi.includes('Alındı'), r.b1alindi);
    });
    // 17. emek: fiyat / (💰/dk) ≥ alt sınır; İkinci Bot medyana ≤ 40 sa
    const dk = (f, gelir) => f / gelir;
    sina('emek alt ve üst sınırı (medyan 150, üst çeyrek 250, usta 1600 💰/dk)', () => {
      assert.ok(dk(r.cost.kedi, 150) >= 60);
      assert.ok(dk(r.cost.kus, 150) >= 300 && dk(r.cost.kus, 250) >= 180);
      assert.ok(dk(r.bot1Fiyat, 150) >= 300);
      assert.ok(dk(250000, 1600) >= 120 && dk(250000, 150) <= 2400);
    });
  }

  // 17. ucuz basamaklar aynı
  {
    const r = await p.evaluate(() => ({
      speed: UPGRADES.speed.costs,
      damage: UPGRADES.damage.costs,
      fireRate: UPGRADES.fireRate.costs,
      range: UPGRADES.range.costs
    }));
    sina('ucuz basamaklar aynı', () => {
      assert.deepEqual(r.speed, [50,100,200,400,800,1600,3200,6400,12000,24000]);
      assert.deepEqual(r.damage, [75,150,300,600,1200,2400,4800,9600,18000,36000]);
      assert.deepEqual(r.fireRate, [60,120,240,480,960,1920,3840,7680,15000,30000]);
      assert.deepEqual(r.range, [50,100,200,400,800,1600,3200,6400,12000,24000]);
    });
  }

  // sayfa hatası yok
  sina('sayfa hatası yok', () => assert.equal(hatalar.length, 0, hatalar.join(' | ')));

} catch (e) {
  sonuclar.push(`✗ akış yarıda kaldı: ${e.message.split('\n')[0]}`);
} finally {
  await b.close();
  sunucu.close();
  console.log(sonuclar.join('\n'));
  const kalan = sonuclar.filter(s => s.startsWith('✗'));
  process.exitCode = kalan.length ? 1 : 0;
}
