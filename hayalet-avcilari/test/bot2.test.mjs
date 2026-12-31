// Hayalet Avcıları BOT2: yardımcı botun yol bulması (kullanıcı: "Bot bazen takılıyor köprünün oralarda, bazı sıkışık yerlerde").
// Kök neden: bot oyuncuya (ya da köprü ara hedefine) dümdüz yürüyüp duvarda kayıyordu; çıkmaz köşede, duvar arkasında ve köprü
// girişinde takılıyordu. Üstelik köprü ara hedefi varken ilerleme sayacı her kare sıfırlandığı için ışınlanma kurtarması köprü
// çevresinde HİÇ çalışmıyordu. Düzeltme: botEngel'e göre tembel ızgara + oyuncudan BFS uzaklık alanı (hayalet yolunun örneği),
// takılınca önce alan yenilenir, sonra ışınlanma (her durumda).
// Sınama: (a) suyun öbür yanındaki oyuncuya köprüden ışınlanmadan ulaşır (klasik göl köprüsü + Dünya Turu ülkeleri),
// (b) U biçimli duvar cebinden çıkar, (c) dar geçitten (~50 px) geçer, (d) oyuncu 60 sn dolaşırken takılma toplamı küçük ve
// ışınlanma <= 1, (e) BFS süresi ölçümü, (f) sayfa hatası yok, Math.random yok.
// Çalıştırma: node test/bot2.test.mjs   (Playwright + Chromium; ağ ve Firebase gerekmez)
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

  // ---- a1) klasik bölümlerde göl + köprü: oyuncu gölün öbür yanında ----
  const a1 = await p.evaluate(() => {
    const sonuc = [];
    for (const L of [1, 3, 6, 9, 12, 15]) {
      for (const ters of [false, true]) {
        startGame(); __sakin();
        game.level = L; buildWalls(); buildWaters(); buildHazards(); kopruleriKur(); timsahSifirla(); __sakin();
        // Göl ve köprüsü kontrollü: duvarsız alanda 220x150 göl (kopru.test ile aynı kurulum)
        game.walls = []; game.waters = [engelOlustur({ x: 600, y: 500, w: 220, h: 150 }, 'su', 0, 1000 + L)]; kopruleriKur();
        const k = game.kopruler[0];
        if (!k) { sonuc.push({ L, ters, yok: true }); continue; }
        const [u0, u1] = kopruUclari(k);
        const yon = k.yatay ? [1, 0] : [0, 1];
        const bas = ters ? u1 : u0, son = ters ? u0 : u1, ik = ters ? -1 : 1;
        const P = game.player; P.x = son.x + yon[0] * ik * 110; P.y = son.y + yon[1] * ik * 110;
        game.bot = __botYap(bas.x - yon[0] * ik * 110, bas.y - yon[1] * ik * 110);
        game.bot2 = null;
        const r = __oyna(14);
        sonuc.push({ L, ters, yatay: k.yatay, ...r });
      }
    }
    return sonuc;
  });
  sina(`a1) klasik göl köprüsü: bot karşı yakadaki oyuncuya ışınlanmadan ulaşır, suya girmez (${a1.filter((x) => !x.yok).length} deneme)`, () => {
    const gecerli = a1.filter((x) => !x.yok);
    assert.ok(gecerli.length >= 8, `köprülü bölüm az: ${gecerli.length}`);
    for (const r of gecerli) {
      assert.equal(r.isinlanma, 0, JSON.stringify(r));
      assert.equal(r.suda, 0, JSON.stringify(r));
      assert.ok(r.dp <= 180, JSON.stringify(r));
      assert.ok(r.adimEn < 10, JSON.stringify(r));
    }
  });

  // ---- a2) Dünya Turu ülkelerinde gerçek haritada göl köprüsü ----
  const a2 = await p.evaluate(() => {
    const sonuc = [];
    for (let sira = 2; sira <= Math.min(ULKE_SAYISI, 22); sira += 2) {
      online.mode = null;
      startGame({ tur: true, ulke: sira }); __sakin();
      const kodu = turUlkesi().kod;
      if (game.kopruAcik) game.kopruAcik = new Array(game._yolculukDuzen.zones.length).fill(true);
      const kopruler = (koprulerHazir() || []).filter((_, i) => i % 2 === 0).slice(0, 3);
      for (const k of kopruler) {
        const [u0, u1] = kopruUclari(k);
        const yon = k.yatay ? [1, 0] : [0, 1];
        const P = game.player;
        const yer = freeSpot(u1.x + yon[0] * 100, u1.y + yon[1] * 100, 22, (x, y, r) => collidesWalls(x, y, r) || collidesWaters(x, y, r));
        const bot = freeSpot(u0.x - yon[0] * 100, u0.y - yon[1] * 100, 18, botEngel);
        P.x = yer.x; P.y = yer.y;
        game.bot = __botYap(bot.x, bot.y); game.bot2 = null;
        const r = __oyna(16);
        sonuc.push({ kodu, sira, ...r });
      }
    }
    return sonuc;
  });
  sina(`a2) Dünya Turu (yolculuk) haritalarında nehir köprüsü: ışınlanmadan karşıya geçer (${a2.filter((x) => !x.atla).length} deneme: ${[...new Set(a2.filter((x) => !x.atla).map((x) => x.kodu))].join(',')})`, () => {
    const gecerli = a2.filter((x) => !x.atla);
    assert.ok(gecerli.length >= 3, `deneme az: ${JSON.stringify(a2)}`);
    for (const r of gecerli) {
      assert.equal(r.isinlanma, 0, JSON.stringify(r));
      assert.equal(r.suda, 0, JSON.stringify(r));
      assert.ok(r.dp <= 180, JSON.stringify(r));
    }
  });

  // ---- b) U biçimli duvar cebi, c) dar geçit ----
  const bc = await p.evaluate(() => {
    const duvar = (x, y, w, h, t) => engelOlustur({ x, y, w, h }, 'duvar', 0, t);
    const sonuc = {};
    for (const bicim of ['sag', 'sol', 'alt']) {
      startGame(); __sakin(); game.waters = []; kopruleriKur();
      // U: taban + iki kol; açıklık 'bicim' yönünde. Cep içi 220 px; bot cebin dibinde, oyuncu tabanın arkasında.
      let walls, bot, oyuncu;
      if (bicim === 'sag') { walls = [duvar(500, 400, 60, 340, 1), duvar(500, 400, 320, 60, 2), duvar(500, 680, 320, 60, 3)]; bot = [700, 570]; oyuncu = [380, 570]; }
      else if (bicim === 'sol') { walls = [duvar(760, 400, 60, 340, 4), duvar(500, 400, 320, 60, 5), duvar(500, 680, 320, 60, 6)]; bot = [600, 570]; oyuncu = [900, 570]; }
      else { walls = [duvar(500, 400, 320, 60, 7), duvar(500, 400, 60, 340, 8), duvar(760, 400, 60, 340, 9)]; bot = [660, 450 + 40]; oyuncu = [660, 340]; }
      game.walls = walls;
      const ib = freeSpot(bot[0], bot[1], 18, botEngel);
      const P = game.player; const po = freeSpot(oyuncu[0], oyuncu[1], 22);
      P.x = po.x; P.y = po.y;
      game.bot = __botYap(ib.x, ib.y); game.bot2 = null;
      const gorus0 = botGorus(botIzgara(), ib.x, ib.y, P.x, P.y);
      const r = __oyna(14);
      sonuc[bicim] = { ...r, gorus0, ic: Math.round(ib.x) + ',' + Math.round(ib.y) };
    }
    // c) dar geçit: iki duvar arası ~50 px (r=18 bot sığar), bot soldan, oyuncu sağdan; düz ve eğik yol
    for (const [ad, bot, oyuncu] of [['duz', [450, 550], [960, 550]], ['egik', [480, 400], [940, 720]]]) {
      startGame(); __sakin(); game.waters = []; kopruleriKur();
      game.walls = [duvar(600, 300, 100, 500, 11), duvar(750, 300, 100, 500, 12)];
      let acik = 0; // 600+100 .. 750 arası: botun sığabildiği en geniş yatay boşluk
      for (let x = 690; x <= 760; x += 2) if (!collidesWalls(x, 550, 18)) acik++;
      const ib = freeSpot(bot[0], bot[1], 18, botEngel), P = game.player, po = freeSpot(oyuncu[0], oyuncu[1], 22);
      P.x = po.x; P.y = po.y; game.bot = __botYap(ib.x, ib.y); game.bot2 = null;
      const r = __oyna(14);
      sonuc[ad] = { ...r, sigdi: acik > 0 };
    }
    return sonuc;
  });
  for (const bicim of ['sag', 'sol', 'alt']) {
    sina(`b) U cebi (${bicim}): bot dışarı yol bulur, oyuncuya ışınlanmadan ulaşır ${JSON.stringify(bc[bicim])}`, () => {
      assert.equal(bc[bicim].isinlanma, 0); assert.ok(bc[bicim].dp <= 180); assert.ok(bc[bicim].adimEn < 10);
    });
  }
  for (const ad of ['duz', 'egik']) {
    sina(`c) dar geçit (${ad}): bot geçer, ışınlanmaz ${JSON.stringify(bc[ad])}`, () => {
      assert.equal(bc[ad].sigdi, true, 'ön koşul: geçit botun sığacağı genişlikte değil');
      assert.equal(bc[ad].isinlanma, 0); assert.ok(bc[ad].dp <= 180);
    });
  }

  // ---- d) oyuncu 60 sn dolaşırken takılma ve ışınlanma ----
  const d = await p.evaluate(() => {
    const sonuc = [];
    // Sözde rastgele (tohumlu LCG; Math.random yok): oyuncu görüş içindeki rastgele noktalara tam hızla yürür
    for (const [ad, kur] of [
      ['DT-6', () => { online.mode = null; startGame({ tur: true, ulke: 6 }); }],
      ['DT-14', () => { online.mode = null; startGame({ tur: true, ulke: 14 }); }],
      ['L8', () => { startGame(); game.level = 8; buildWalls(); buildWaters(); buildHazards(); kopruleriKur(); }],
    ]) {
      kur(); __sakin();
      let tohum = 12345 + ad.length * 977;
      const rnd = () => { tohum = (tohum * 1664525 + 1013904223) >>> 0; return tohum / 4294967296; };
      const P = game.player;
      const bas = freeSpot(game.worldW / 2, game.worldH / 2, 22);
      P.x = bas.x; P.y = bas.y;
      const bb = freeSpot(P.x + 80, P.y + 10, 18, botEngel);
      game.bot = __botYap(bb.x, bb.y); game.bot2 = null;
      let hx = P.x, hy = P.y, hedefSay = 0;
      const G = () => botIzgara();
      const r = __oyna(60, () => {
        const uz = Math.hypot(hx - P.x, hy - P.y);
        if (uz < 20 || (hedefSay && P._tikSay > 120)) {
          hedefSay = 0; P._tikSay = 0;
          for (let i = 0; i < 20; i++) {
            const a = rnd() * Math.PI * 2, m = 150 + rnd() * 350;
            const x = Math.max(80, Math.min(game.worldW - 80, P.x + Math.cos(a) * m)), y = Math.max(80, Math.min(game.worldH - 80, P.y + Math.sin(a) * m));
            if (!botGorus(G(), P.x, P.y, x, y) || suCizgisiKesiyor(P.x, P.y, x, y)) continue;
            hx = x; hy = y; hedefSay = 1; break;
          }
        }
        P._tikSay = (P._tikSay || 0) + 1;
        const dx = hx - P.x, dy = hy - P.y, m = Math.hypot(dx, dy) || 1;
        game.inputDir.x = hedefSay ? dx / m : 0; game.inputDir.y = hedefSay ? dy / m : 0;
      });
      sonuc.push({ ad, ...r, durak: +r.durak.toFixed(2) });
    }
    return sonuc;
  });
  for (const r of d) {
    sina(`d) oyuncu 60 sn dolaşırken (${r.ad}): durak ${r.durak} sn, ışınlanma ${r.isinlanma}`, () => {
      assert.ok(r.isinlanma <= 1, JSON.stringify(r));
      assert.ok(r.durak <= 4, JSON.stringify(r));
      assert.equal(r.suda, 0, JSON.stringify(r));
    });
  }

  // ---- e) BFS süresi ve ızgara ısıtma ----
  const e = await p.evaluate(() => {
    online.mode = null;
    startGame({ tur: true, ulke: 6 }); __sakin();
    const P = game.player, G = botIzgara();
    // ısıtılmış: bölüm kurulurken pencere dolmuş olmalı (soğuk hücre kalmamış)
    const hx = Math.floor(P.x / BOT_HUC), hy = Math.floor(P.y / BOT_HUC);
    let soguk = 0, toplam = 0;
    for (let iy = Math.max(0, hy - BOT_MENZIL); iy <= Math.min(G.ny - 1, hy + BOT_MENZIL); iy++) {
      for (let ix = Math.max(0, hx - BOT_MENZIL); ix <= Math.min(G.nx - 1, hx + BOT_MENZIL); ix++) { toplam++; if (G.kapali[iy * G.nx + ix] < 0) soguk++; }
    }
    const sureler = [];
    for (let i = 0; i < 300; i++) {
      botAlanKaydi = null;
      const t0 = performance.now();
      botAlan(G, P.x + (i % 20) * 20, P.y + Math.floor(i / 20) * 20, 1e6 + i * 1000);
      sureler.push(performance.now() - t0);
    }
    sureler.sort((a, b) => a - b);
    const kareler = [];
    game.bot = __botYap(P.x + 200, P.y + 50);
    for (let i = 0; i < 200; i++) { const t0 = performance.now(); game.inputDir.x = 1; update(1 / 60, performance.now()); kareler.push(performance.now() - t0); }
    game.inputDir.x = 0;
    kareler.sort((a, b) => a - b);
    return { soguk, toplam, ort: sureler.reduce((a, c) => a + c, 0) / sureler.length, medyan: sureler[150], p95: sureler[285], en: sureler[299],
      kareP95: kareler[190], kareEn: kareler[199] };
  });
  sonuclar.push(`i BFS (warm, 101x101 pencere) ort ${e.ort.toFixed(2)} ms, medyan ${e.medyan.toFixed(2)}, p95 ${e.p95.toFixed(2)}, en ${e.en.toFixed(2)}; ısıtma sonrası soğuk hücre ${e.soguk}/${e.toplam}; update() kare p95 ${e.kareP95.toFixed(2)} ms, en ${e.kareEn.toFixed(2)}`);
  sina('e) ısıtma: bölüm kurulduktan sonra BFS penceresinde soğuk hücre yok', () => { assert.equal(e.soguk, 0, `${e.soguk}/${e.toplam}`); });
  sina('e) tek BFS ortalama <= 2 ms, en kötü <= 8 ms (CI payıyla)', () => { assert.ok(e.ort <= 2, `ort ${e.ort}`); assert.ok(e.en <= 8, `en ${e.en}`); });

  // ---- f) sayfa hatası ve Math.random ----
  const kaynak = fs.readFileSync(path.join(WWW, 'game.js'), 'utf8');
  const bolum = kaynak.slice(kaynak.indexOf('// ====== BOT2: yol bulma'), kaynak.indexOf('function damageBot'));
  sina('f) bot yol kodunda Math.random yok', () => { assert.equal(/Math\.random/.test(bolum), false); });
  sina('f) sayfa hatası yok', () => { assert.deepEqual(hatalar, []); });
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
