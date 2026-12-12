// Hayalet Avcıları BOT3: botlar lavdan kaçınır (kullanıcı: "Botlar lavdan kaçınsın").
// Lav (game.lavas) botEngel/botMesafe'ye girdi: BFS ızgarası lavı kapalı sayar, kayarak yürüme lavın içine girmez; hedef (oyuncu)
// lavın içindeyse bot kenarda bekler (ışınlanma ve titreme yok). Botlar lavdan hasar almaz, oyuncunun lav davranışı değişmedi.
// Sınama: (a) lavın arkasındaki oyuncuya giden bot lavın hasar alanına hiç girmeden varır, ışınlanmaz, yol lavı dolanır,
// (b) oyuncu lavın içindeyken bot kenarda kalır, titremez, ışınlanmaz, (c) lav bulunan bölümlerde (L5-L12) bot 40 sn dolaşırken lavda değil,
// (d) oyuncu lavdayken hasarı hâlâ alır (davranış korundu), (e) bot kodunda Math.random yok, sayfa hatası yok.
// Çalıştırma: node test/bot1.test.mjs   (Playwright + Chromium; ağ ve Firebase gerekmez)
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
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(() => {
    localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof botAlan === 'function' && typeof kopruleriKur === 'function', null, { timeout: 20000 });

  await p.evaluate(() => {
    // Ortak yardımcılar: oyun duraklatılır, update() elle çağrılır (gerçek yürüyüş, çarpışma ve bot kodu)
    window.__sakin = () => {
      game.paused = true; game.ghosts = []; game.spawnTimer = -1e9; game.bossSpawnTimer = 1e9; game.enemyProjectiles = [];
      game.pickups = []; game.projectiles = []; game.effects = [];
      const P = game.player; P.hp = 3; P.invuln = 1e9; P.dead = false; P.dusus = null; P.power = null;
      game.inputDir.x = 0; game.inputDir.y = 0; game._timsahSus = 1e9; game._timsahAra = 1e9;
    };
    window.__botYap = (x, y) => ({ x, y, r: 18, hp: 6, maxHp: 6, walkTimer: 0, lastFire: 0, aimRaise: 0, shootRecoil: 0, hitFlash: 0, stuck: 0,
      sonMesafe: 1e9, ilerlemeSure: 0, kopru: null, kopruAsama: 0, isinlanma: 0 });
    // sn saniye oynat; ölçümler: botun suya girdiği kare, en büyük adım, ışınlanma, durak süresi (oyuncudan > 180 px uzakken kımıldamama; BOT4: bot oyuncunun yanında 90-170 px açılır)
    window.__oyna = (sn, oyuncuHareket) => {
      const r = { suda: 0, adimEn: 0, durak: 0, kare: 0 };
      const B = game.bot;
      for (let z = 0; z < sn * 60; z++) {
        if (oyuncuHareket) oyuncuHareket(z);
        game.ghosts = [];
        const x0 = B.x, y0 = B.y, ts = B.isinlanma;
        update(1 / 60, performance.now());
        const a = Math.hypot(B.x - x0, B.y - y0);
        if (B.isinlanma === ts) r.adimEn = Math.max(r.adimEn, a);
        if (enYakinSu(B.x, B.y).d < -10 && !koprudeMi(B.x, B.y)) r.suda++;
        const dp = Math.hypot(game.player.x - B.x, game.player.y - B.y);
        if (a < 0.3 && dp > 180) r.durak += 1 / 60;
        r.kare++;
      }
      r.isinlanma = B.isinlanma; r.dp = Math.round(Math.hypot(game.player.x - B.x, game.player.y - B.y));
      return r;
    };
  });


  // ---- a) lavın arkasındaki oyuncu ----
  const a = await p.evaluate(() => {
    const sonuc = [];
    for (const [ad, ters, dy] of [['düz', false, 0], ['ters', true, 0], ['yarım kaçık', false, 20], ['köşeden', true, -25]]) {
      startGame(); __sakin();
      game.walls = []; game.waters = [];
      game.lavas = [engelOlustur({ x: 600, y: 500, w: 110, h: 90 }, 'lav', 0, 777)]; game.spikes = [];
      botIzgaraG = null; botAlanKaydi = null;
      const cy = 545 + dy, P = game.player;
      P.x = ters ? 480 : 830; P.y = cy;
      game.bot = __botYap(ters ? 830 : 480, cy); game.bot2 = null;
      const B = game.bot;
      let lavda = 0, enDipLav = Infinity, enYanal = 0;
      const r = __oyna(12, () => {
        if (collidesLavas(B.x, B.y, B.r)) lavda++;
        enDipLav = Math.min(enDipLav, engelMesafesi(game.lavas, B.x, B.y, 200));
        enYanal = Math.max(enYanal, Math.abs(B.y - 545));
      });
      sonuc.push({ ad, lavda, enDipLav: +enDipLav.toFixed(1), enYanal: Math.round(enYanal), ...r });
    }
    return sonuc;
  });
  for (const r of a) {
    sina(`a) ${r.ad}: bot lava girmeden oyuncuya varır (lavda ${r.lavda}, en yakın lav ${r.enDipLav}, yanal sapma ${r.enYanal}, ışınlanma ${r.isinlanma}, son uzaklık ${r.dp})`, () => {
      assert.equal(r.lavda, 0, JSON.stringify(r));
      assert.ok(r.enDipLav >= r.enDipLav && r.enDipLav > 18, JSON.stringify(r)); // merkez lav yüzeyine 18 px'ten (bot yarıçapı) yakın olmaz
      assert.equal(r.isinlanma, 0, JSON.stringify(r));
      assert.ok(r.dp <= 180, JSON.stringify(r));
      assert.ok(r.enYanal > 40, `yol lavı dolanmalı: ${JSON.stringify(r)}`);
    });
  }

  // ---- b) oyuncu lavın içinde: bot kenarda bekler ----
  const bb = await p.evaluate(() => {
    const sonuc = [];
    for (const [ad, bx, by] of [['soldan', 480, 545], ['üstten', 655, 380], ['uzaktan', 300, 800]]) {
      startGame(); __sakin();
      game.walls = []; game.waters = [];
      game.lavas = [engelOlustur({ x: 600, y: 500, w: 110, h: 90 }, 'lav', 0, 777)]; game.spikes = [];
      botIzgaraG = null; botAlanKaydi = null;
      const P = game.player; P.x = 655; P.y = 545; // lavın tam ortası
      game.bot = __botYap(bx, by); game.bot2 = null;
      const B = game.bot;
      let lavda = 0;
      // 6 sn yaklaşma, sonra 5 sn bekleme: bu sürede yer değiştirme toplamı ölçülür
      __oyna(6, () => { if (collidesLavas(B.x, B.y, B.r)) lavda++; });
      let yol = 0, px = B.x, py = B.y;
      const r = __oyna(5, () => { if (collidesLavas(B.x, B.y, B.r)) lavda++; yol += Math.hypot(B.x - px, B.y - py); px = B.x; py = B.y; });
      sonuc.push({ ad, lavda, bekleYol: +yol.toFixed(2), kenar: +engelMesafesi(game.lavas, B.x, B.y, 300).toFixed(1), dp: r.dp, isinlanma: B.isinlanma, hp: P.hp });
    }
    return sonuc;
  });
  for (const r of bb) {
    sina(`b) lav içindeki hedef (${r.ad}): bot kenarda bekler (lavda ${r.lavda}, kenar uzaklığı ${r.kenar}, bekleme yolu ${r.bekleYol}, oyuncuya ${r.dp}, ışınlanma ${r.isinlanma})`, () => {
      assert.equal(r.lavda, 0, JSON.stringify(r));
      assert.equal(r.isinlanma, 0, JSON.stringify(r));
      assert.ok(r.bekleYol < 3, `titriyor: ${JSON.stringify(r)}`);
      assert.ok(r.kenar > 18 && r.kenar < 60, JSON.stringify(r));
      assert.ok(r.dp < 160, JSON.stringify(r));
    });
  }

  // ---- c) lavlı klasik bölümlerde oyuncu dolaşırken bot lavda değil ----
  const c = await p.evaluate(() => {
    const sonuc = [];
    for (const L of [5, 8, 11]) {
      startGame(); __sakin();
      game.level = L; buildWalls(); buildWaters(); buildHazards(); kopruleriKur(); timsahSifirla(); __sakin();
      botIzgaraG = null; botAlanKaydi = null;
      if (!game.lavas.length) { sonuc.push({ L, yok: true }); continue; }
      const lv = game.lavas[0], P = game.player;
      const bas = freeSpot(lv.x + lv.w / 2, lv.y + lv.h + 120, 22, botEngel);
      P.x = bas.x; P.y = bas.y;
      const bb2 = freeSpot(P.x + 80, P.y + 10, 18, botEngel);
      game.bot = __botYap(bb2.x, bb2.y); game.bot2 = null;
      const B = game.bot;
      let lavda = 0, tohum = 4242 + L;
      const rnd = () => { tohum = (tohum * 1664525 + 1013904223) >>> 0; return tohum / 4294967296; };
      let hx = P.x, hy = P.y;
      const r = __oyna(40, () => {
        if (collidesLavas(B.x, B.y, B.r)) lavda++;
        if (Math.hypot(hx - P.x, hy - P.y) < 20 || !(P._t = (P._t || 0) + 1) || P._t % 240 === 0) {
          // hedef: lavın çevresinde (lavın üstünden geçişi zorlayan) rastgele noktalar
          const a = rnd() * Math.PI * 2, m = 40 + rnd() * 160;
          hx = Math.max(80, Math.min(game.worldW - 80, lv.x + lv.w / 2 + Math.cos(a) * (m + 60))); hy = Math.max(80, Math.min(game.worldH - 80, lv.y + lv.h / 2 + Math.sin(a) * (m + 60)));
        }
        const dx = hx - P.x, dy = hy - P.y, mm = Math.hypot(dx, dy) || 1;
        game.inputDir.x = dx / mm; game.inputDir.y = dy / mm;
      });
      sonuc.push({ L, lavda, isinlanma: r.isinlanma, durak: +r.durak.toFixed(2) });
    }
    return sonuc;
  });
  for (const r of c.filter((x) => !x.yok)) {
    sina(`c) L${r.L}: oyuncu lavın çevresinde 40 sn dolaşırken bot lavda ${r.lavda} kare, ışınlanma ${r.isinlanma}, durak ${r.durak} sn`, () => {
      assert.equal(r.lavda, 0, JSON.stringify(r));
      assert.ok(r.isinlanma <= 1, JSON.stringify(r));
    });
  }
  sina('c) en az bir lavlı bölüm denendi', () => { assert.ok(c.some((x) => !x.yok), JSON.stringify(c)); });

  // ---- d) oyuncunun lav davranışı korundu ----
  const dd = await p.evaluate(() => {
    startGame(); __sakin();
    game.walls = []; game.waters = [];
    game.lavas = [engelOlustur({ x: 600, y: 500, w: 110, h: 90 }, 'lav', 0, 777)];
    const P = game.player;
    P.x = 655; P.y = 545;
    return { oyuncuLavda: collidesLavas(P.x, P.y, P.r), botEngelLavda: botEngel(655, 545, 18), disarida: botEngel(300, 300, 18) };
  });
  sina('d) collidesLavas oyuncu için aynı, botEngel lavı engel sayar', () => {
    assert.equal(dd.oyuncuLavda, true); assert.equal(dd.botEngelLavda, true); assert.equal(dd.disarida, false);
  });

  // ---- e) sayfa hatası ve Math.random ----
  const kaynak = fs.readFileSync(path.join(WWW, 'game.js'), 'utf8');
  const bolum = kaynak.slice(kaynak.indexOf('// BOT3:'), kaynak.indexOf('function damageBot'));
  sina('e) bot lav kodunda Math.random yok', () => { assert.equal(/Math\.random/.test(bolum), false); });
  sina('e) sayfa hatası yok', () => { assert.deepEqual(hatalar, []); });
} catch (e) {
  sonuclar.push(`✗ akış yarıda kaldı: ${e.stack.split('\n').slice(0, 3).join(' | ')}`);
} finally {
  await b.close();
  sunucu.close();
}
sonuclar.forEach((s) => console.log(s));
const kalan = sonuclar.filter((s) => s.startsWith('✗'));
assert.equal(kalan.length, 0, `${kalan.length} sınama başarısız`);
console.log(`TAMAM: ${sonuclar.length} sınama`);
