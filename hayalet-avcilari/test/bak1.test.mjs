// Hayalet Avcıları BAK1: yardımcı bot ateş ettiği yöne döner (kullanıcı, 4 Aralık 2026: "Bot atış yaptığı yöne dönmüyor").
// Kök neden: updateBot ve drawBot botun bakışını her zaman oyuncuya kuruyordu; mermi ise en yakın hayalete gidiyordu.
// Düzeltme: updateBot tek bir bakış açısı (b.bakisAci) hesaplar: hedef varken hedefe; hedef kaybolunca silah inene kadar
// (aimRaise > 0,4) son hedef yönünde, sonra oyuncuya. drawBot (3D çizim), yürüme adımı ve namlu ucu bu açıyı kullanır.
// Sınanan: (a) hedef soldayken (oyuncu sağda) bakış hedefe, mermi botun sol yanından çıkar; (b) drawBot 3D modele aynı açıyı
// verir; (c) hedef yukarıda / aşağıda; (d) hedef ölünce silah inene kadar yön korunur, sonra oyuncuya döner; (e) gerçek
// update() döngüsünde hareket eden hayalete dönük kalır; (f) sayfa hatası yok.
// Çalıştırma: node test/bak1.test.mjs   (Playwright + Chromium; ağ ve Firebase gerekmez)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4', '.glb': 'model/gltf-binary' };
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
const acıFark = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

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
  await p.waitForFunction(() => typeof startGame === 'function' && typeof updateBot === 'function' && typeof drawBot === 'function', null, { timeout: 20000 });

  await p.evaluate(() => {
    window.__kur = () => {
      startGame();
      game.paused = true; game.ghosts = []; game.spawnTimer = -1e9; game.bossSpawnTimer = 1e9; game.enemyProjectiles = [];
      game.pickups = []; game.projectiles = []; game.effects = [];
      const P = game.player; P.hp = 3; P.invuln = 1e9; P.dead = false; P.dusus = null; P.power = null;
      game.inputDir.x = 0; game.inputDir.y = 0; game._timsahSus = 1e9; game._timsahAra = 1e9;
      const B = game.bot || (game.bot = yeniBot({ x: P.x + 60, y: P.y + 10 }));
      B.hp = 99; B.walkTimer = 0; B.aimRaise = 0; B.hedefAci = null; B.bakisAci = null;
      return B;
    };
    // Bot sabit durur: oyuncu yakında (yürümez), hayalet verilen konumda; n kare updateBot
    window.__durum = (gx, gy, oyuncuDx, oyuncuDy, n = 20) => {
      const B = __kur(), P = game.player;
      P.x = B.x + oyuncuDx; P.y = B.y + oyuncuDy;
      game.ghosts = gx === null ? [] : [{ x: B.x + gx, y: B.y + gy, hp: 99, maxHp: 99, size: 40, speed: 0 }];
      let mermi = null;
      const bx = B.x, by = B.y; // BOT4: bot artık yana açılır; bu sınama yalnız bakışı ölçer, bot her kare yerine konur
      for (let i = 0; i < n; i++) {
        B.x = bx; B.y = by;
        game.projectiles.length = 0;
        B.lastFire = -1e9;
        updateBot(1 / 60, performance.now() + 5000 + i * 800);
        const m = game.projectiles.find((q) => q.charKey === 'bot');
        if (m) mermi = { dx: m.x - B.x, dy: m.y - B.y, vx: m.vx, vy: m.vy };
      }
      return { aci: B.bakisAci, aim: B.aimRaise, mermi };
    };
  });

  // ---- a) hedef solda, oyuncu sağda ----
  const a = await p.evaluate(() => __durum(-130, 0, 70, 0));
  sina('a) hedef solda, oyuncu sağda: bot hedefe (sola) bakar', () => {
    assert.ok(Number.isFinite(a.aci), 'bakisAci yok');
    assert.ok(acıFark(a.aci, -Math.PI / 2) < 0.05, `açı ${a.aci.toFixed(3)} (beklenen -π/2)`);
  });
  sina('a) mermi sola gider ve botun sol yanından (namludan) çıkar', () => {
    assert.ok(a.mermi, 'mermi doğmadı');
    assert.ok(a.mermi.vx < 0, `vx ${a.mermi.vx}`);
    assert.ok(a.mermi.dx < -5, `namlu ucu botun solunda değil: dx ${a.mermi.dx.toFixed(1)}`);
  });

  // ---- b) drawBot 3D modele aynı açıyı verir ----
  const hazir = await p.waitForFunction(() => window.UcAvci && window.UcAvci.hazir, null, { timeout: 30000 }).then(() => true, () => false);
  const bCiz = await p.evaluate(() => {
    const B = game.bot, alinan = [];
    const asil = window.ucCizOlc;
    window.ucCizOlc = (ctx, o) => { if (o && o.charKey === 'bot') alinan.push(o.aci); return asil(ctx, o); };
    try {
      const c = document.createElement('canvas').getContext('2d');
      drawBot(c, B);
    } finally { window.ucCizOlc = asil; }
    return { alinan, beklenen: B.bakisAci };
  });
  sina('b) drawBot: 3D bot modeli hedef yönünde çizilir', () => {
    assert.ok(hazir, '3D (UcAvci) hazır olmadı');
    assert.ok(bCiz.alinan.length > 0, 'ucCizOlc bot için çağrılmadı');
    assert.ok(acıFark(bCiz.alinan[0], bCiz.beklenen) < 1e-9, `çizim ${bCiz.alinan[0]} ≠ ${bCiz.beklenen}`);
    assert.ok(acıFark(bCiz.alinan[0], -Math.PI / 2) < 0.05, `çizim açısı ${bCiz.alinan[0]}`);
  });

  // ---- c) hedef yukarıda / aşağıda, oyuncu ters yanda ----
  const yukari = await p.evaluate(() => __durum(0, -130, 0, 70));
  const asagi = await p.evaluate(() => __durum(0, 130, 0, -70));
  sina('c) hedef yukarıda: yukarı bakar, mermi yukarı', () => {
    assert.ok(acıFark(yukari.aci, Math.PI) < 0.05, `açı ${yukari.aci}`);
    assert.ok(yukari.mermi && yukari.mermi.vy < 0, 'mermi yukarı gitmedi');
  });
  sina('c) hedef aşağıda: aşağı bakar, mermi aşağı', () => {
    assert.ok(acıFark(asagi.aci, 0) < 0.05, `açı ${asagi.aci}`);
    assert.ok(asagi.mermi && asagi.mermi.vy > 0, 'mermi aşağı gitmedi');
  });

  // ---- d) hedef ölünce: silah inene kadar son yön, sonra oyuncu ----
  const d = await p.evaluate(() => {
    __durum(-130, 0, 70, 0);
    const B = game.bot, kayit = [];
    game.ghosts = [];
    const bx = B.x, by = B.y;
    for (let i = 0; i < 40; i++) { B.x = bx; B.y = by; updateBot(1 / 60, performance.now() + 90000 + i * 17); kayit.push({ aim: B.aimRaise, aci: B.bakisAci }); }
    return kayit;
  });
  sina('d) hedef kaybolunca silah inerken son hedef yönü korunur', () => {
    const inerken = d.filter((k) => k.aim > 0.4);
    assert.ok(inerken.length > 0, 'silah hemen indi');
    assert.ok(inerken.every((k) => acıFark(k.aci, -Math.PI / 2) < 0.05), 'silah inerken yön değişti');
  });
  sina('d) silah inince yine oyuncuya (sağa) bakar', () => {
    const son = d[d.length - 1];
    assert.ok(son.aim <= 0.4, `aimRaise ${son.aim}`);
    assert.ok(acıFark(son.aci, Math.PI / 2) < 0.05, `açı ${son.aci}`);
  });

  // ---- e) gerçek update() döngüsü: hareket eden hayalete dönük ----
  const e = await p.evaluate(() => {
    const B = __kur(), P = game.player;
    P.x = B.x + 70; P.y = B.y;
    const g = { x: B.x - 140, y: B.y - 60, hp: 999, maxHp: 999, size: 40, speed: 40 };
    game.ghosts = [g];
    const fark = [];
    let mermiSol = 0, mermi = 0;
    for (let i = 0; i < 90; i++) {
      game.spawnTimer = -1e9; g.hp = 999;
      if (!game.ghosts.includes(g)) game.ghosts.push(g);
      const once = game.projectiles.length;
      update(1 / 60, performance.now() + i * 17);
      for (const q of game.projectiles.slice(once)) if (q.charKey === 'bot') { mermi++; if (q.vx < 0) mermiSol++; }
      const hedefAci = Math.atan2(g.x - B.x, g.y - B.y);
      if (Number.isFinite(B.bakisAci)) fark.push(Math.abs(Math.atan2(Math.sin(B.bakisAci - hedefAci), Math.cos(B.bakisAci - hedefAci))));
    }
    return { enCok: Math.max(...fark), kare: fark.length, mermi, mermiSol };
  });
  sina('e) gerçek döngü: bot hareket eden hayalete dönük kalır (≤ 0,1 rad)', () => {
    assert.ok(e.kare > 60, `ölçülen kare ${e.kare}`);
    assert.ok(e.enCok < 0.1, `en büyük sapma ${e.enCok.toFixed(3)} rad`);
  });
  sina('e) gerçek döngü: mermiler hayalete (sola) gider', () => {
    assert.ok(e.mermi > 0, 'bot ateş etmedi');
    assert.equal(e.mermiSol, e.mermi);
  });

  sina('f) sayfa hatası yok', () => assert.deepEqual(hatalar, []));
} finally {
  await b.close();
  sunucu.close();
}

console.log(sonuclar.join('\n'));
const kotu = sonuclar.filter((s) => s.startsWith('✗'));
console.log(kotu.length ? `\nBAŞARISIZ: ${kotu.length}` : `\nTAMAM: ${sonuclar.length} sınama`);
process.exit(kotu.length ? 1 : 0);
