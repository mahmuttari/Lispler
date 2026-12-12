// Hayalet Avcıları BOT4: yardımcı bot oyuncunun ardına yapışmaz, yanına açılır (kullanıcı, 5 Aralık 2026: "Bot biraz daha akıllı
// olsun. Bu tamamen elemanın arkasına takılıp gidiyor. Kendisi sağa sola gidebilir.").
// Sınama (açık alan, duvarsız): (a) oyuncu 12 sn düz yürürken bot çoğu zaman oyuncunun yanındadır (yürüyüş yönüne dik uzaklık
// ortalaması > 45 px), yalnız arkada kaldığı kareler az; (b) bot iki yanı da kullanır (sağ ve sol); (c) oyuncudan kopmaz
// (uzaklık hep < 340 px, ışınlanma yok); (d) oyuncunun önünde bir hayalet varken bot oyuncu-hayalet çizgisinin dışına çıkar
// (çizgiye dik uzaklık > 40 px); (e) duvara sıkışık dar koridorda eski davranışa döner, takılmaz; (f) sayfa hatası yok,
// botKanatNoktasi'nda Math.random yok.
// Çalıştırma: node test/bot4.test.mjs   (Playwright + Chromium; ağ ve Firebase gerekmez)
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
  await p.waitForFunction(() => typeof startGame === 'function' && typeof botKanatNoktasi === 'function', null, { timeout: 20000 });

  await p.evaluate(() => {
    window.__kur = () => {
      startGame();
      game.paused = true; game.ghosts = []; game.spawnTimer = -1e9; game.bossSpawnTimer = 1e9; game.enemyProjectiles = [];
      game.pickups = []; game.projectiles = []; game.effects = [];
      game.walls = []; game.waters = []; game.lavas = []; if (typeof kopruleriKur === 'function') kopruleriKur();
      const P = game.player; P.hp = 3; P.invuln = 1e9; P.dead = false; P.dusus = null; P.power = null;
      game.inputDir.x = 0; game.inputDir.y = 0; game._timsahSus = 1e9; game._timsahAra = 1e9;
      P.x = 800; P.y = 500;
      game.bot = { x: 700, y: 500, r: 18, hp: 6, maxHp: 6, walkTimer: 0, lastFire: 0, aimRaise: 0, shootRecoil: 0, hitFlash: 0, stuck: 0,
        sonMesafe: 1e9, ilerlemeSure: 0, kopru: null, kopruAsama: 0, isinlanma: 0 };
      game.bot2 = null;
      botIzgara();
    };
  });

  // a-c) oyuncu sağa doğru düz yürür (12 sn), hayalet yok (dünya 7200 x 1000: yürüyüş yönüne dik eksen y)
  const ac = await p.evaluate(() => {
    __kur();
    const P = game.player, B = game.bot;
    const r = { kare: 0, yanToplam: 0, arkada: 0, sag: 0, sol: 0, enUzak: 0, isinlanma: 0 };
    for (let z = 0; z < 12 * 60; z++) {
      game.ghosts = [];
      game.inputDir.x = 1; game.inputDir.y = 0; // sağa
      update(1 / 60, performance.now());
      if (z < 90) continue; // ilk 1,5 sn yerleşme
      const dx = B.x - P.x, dy = B.y - P.y, d = Math.hypot(dx, dy);
      r.kare++; r.yanToplam += Math.abs(dy);
      if (Math.abs(dy) < 30 && dx < 0) r.arkada++;
      if (dy > 30) r.sag++; if (dy < -30) r.sol++;
      r.enUzak = Math.max(r.enUzak, d);
    }
    r.isinlanma = B.isinlanma; r.yanOrt = r.yanToplam / r.kare;
    return r;
  });
  sina(`a) düz yürüyüşte bot oyuncunun yanında (yana uzaklık ort. ${ac.yanOrt.toFixed(0)} px, arkada kare ${ac.arkada}/${ac.kare})`, () => {
    assert.ok(ac.yanOrt > 45, JSON.stringify(ac));
    assert.ok(ac.arkada < ac.kare * 0.25, JSON.stringify(ac));
  });
  sina(`b) bot iki yanı da kullanır (sağ ${ac.sag}, sol ${ac.sol} kare)`, () => {
    assert.ok(ac.sag > 30 && ac.sol > 30, JSON.stringify(ac));
  });
  sina(`c) oyuncudan kopmaz (en uzak ${ac.enUzak.toFixed(0)} px, ışınlanma ${ac.isinlanma})`, () => {
    assert.ok(ac.enUzak < 340, JSON.stringify(ac));
    assert.equal(ac.isinlanma, 0);
  });

  // d) oyuncu durur, önünde (sağında) bir hayalet var: bot çizginin dışına çıkıp yandan ateş eder
  const d = await p.evaluate(() => {
    __kur();
    const P = game.player, B = game.bot;
    let dikToplam = 0, n = 0;
    for (let z = 0; z < 6 * 60; z++) {
      const g = { x: P.x + 230, y: P.y, r: 20, hp: 1e9, maxHp: 1e9, speed: 0, vx: 0, vy: 0, type: 'normal' };
      game.ghosts = [g];
      game.inputDir.x = 0; game.inputDir.y = 0;
      // update hayaleti hareket ettirebilir/öldürebilir: yalnız botu güncelle
      updateBot(1 / 60, performance.now());
      if (z < 120) continue;
      dikToplam += Math.abs(B.y - P.y); n++;
    }
    return { dikOrt: dikToplam / n, dp: Math.hypot(B.x - P.x, B.y - P.y) };
  });
  sina(`d) önde hayalet varken bot yandan sıkıştırır (çizgiye dik uzaklık ort. ${d.dikOrt.toFixed(0)} px)`, () => {
    assert.ok(d.dikOrt > 40, JSON.stringify(d));
    assert.ok(d.dp < 340, JSON.stringify(d));
  });

  // e) iki duvar arasında dar koridor (90 px): yanlara yer yok, bot eski davranışla izler, takılmaz
  const e = await p.evaluate(() => {
    __kur();
    game.walls = [engelOlustur({ x: 300, y: 400, w: 1100, h: 55 }, 'duvar', 0, 7), engelOlustur({ x: 300, y: 545, w: 1100, h: 55 }, 'duvar', 0, 8)];
    botIzgara();
    const P = game.player, B = game.bot;
    P.x = 500; P.y = 500; B.x = 400; B.y = 500;
    let enUzak = 0;
    for (let z = 0; z < 8 * 60; z++) {
      game.ghosts = [];
      game.inputDir.x = P.x < 1300 ? 1 : 0; game.inputDir.y = 0;
      update(1 / 60, performance.now());
      enUzak = Math.max(enUzak, Math.hypot(B.x - P.x, B.y - P.y));
    }
    return { enUzak, isinlanma: B.isinlanma, dp: Math.hypot(B.x - P.x, B.y - P.y) };
  });
  sina(`e) dar koridorda takılmadan izler (son uzaklık ${e.dp.toFixed(0)} px, ışınlanma ${e.isinlanma})`, () => {
    assert.ok(e.dp < 200, JSON.stringify(e));
    assert.ok(e.isinlanma <= 1, JSON.stringify(e));
  });

  const kod = await p.evaluate(() => botKanatNoktasi.toString());
  sina('f) sayfa hatası yok, botKanatNoktasi Math.random kullanmaz', () => {
    assert.deepEqual(hatalar, []);
    assert.equal(/Math\.random/.test(kod), false);
  });
} catch (e) {
  sonuclar.push(`✗ akış yarıda kaldı: ${e.stack.split('\n').slice(0, 3).join(' | ')}`);
} finally {
  await b.close(); sunucu.close();
}
console.log(sonuclar.join('\n'));
if (sonuclar.some((s) => s.startsWith('✗'))) process.exit(1);
