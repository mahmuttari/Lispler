// Hayalet Avcıları: KLK1 — kalkanlı hayaletin kalkanı 5 engellemede parçalanır (kullanıcı, 4 Aralık 2026: "Kalkanı 5 atışta parçalansın").
// Çalıştırma: node test/klk1.test.mjs   (Playwright + Chromium; ağ, Firebase ve emülatör gerekmez)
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
      // Yardımcı bot sınama hayaletlerine ateş ederdi (kalkanı yandan geçen, şimşek hasarına eklenen mermi): bu sınamalarda bot yok
      game.bot = null; game.bot2 = null; game.projectiles = [];
      return game;
    };
    window.__donat = (g) => { g.frozenUntil = performance.now() + 1e9; return g; };
    window.__hayalet = (x, y, ek = {}) => { const g = Object.assign({ x, y, r: 22, size: 40, speed: 0, hp: 5, maxHp: 5, nextSound: 1e12 }, ek); game.ghosts.push(g); return g; };
  });
  return p;
}

try {
  const p = await sayfaAc();
  const vur = (g, n, onden = true) => p.evaluate(async ({ n, onden }) => {
    const g = game.ghosts[0];
    for (let i = 0; i < n; i++) {
      const px = onden ? g.x - 70 : g.x + 70; // kalkan batıya (oyuncuya) bakar
      game.projectiles.push({ x: px, y: g.y, vx: onden ? 480 : -480, vy: 0, life: 1, dmg: 1, oyuncuMermisi: true, charKey: 'kinkin' });
      await new Promise((r) => setTimeout(r, 260));
    }
    return { hp: g.hp, kv: g.kalkanVur || 0, karar: elitMermiKarar(g, { x: g.x - 30, y: g.y }, 0).k };
  }, { n, onden });
  const kur = () => p.evaluate(() => {
    __kur(3); game.paused = false; game.player.range = 0; // oyuncu kendiliğinden ateş etmez: yalnız sınamanın mermileri
    const px = game.player.x, py = game.player.y;
    const g = elitKur(__hayalet(px + 110, py, { bolge: 1 }), 'kalkanli', 3, 1);
    __donat(g); g.hp = g.maxHp = 50; g.elk.aci = Math.PI; g.elaci = Math.PI; // kalkan oyuncuya bakar
    return g.hp;
  });
  await sina('(a) ilk 4 önden atış söner, hasar yok; kalkan sayacı 4, kalkan hâlâ engeller', async () => {
    const hp0 = await kur();
    const r = await vur(null, 4);
    assert.equal(r.hp, hp0, 'kalkan arkasındaki hayalet hasar aldı ' + JSON.stringify(r));
    assert.equal(r.kv, 4, 'kv ' + JSON.stringify(r)); assert.equal(r.karar, 'blok');
  });
  await sina('(b) 5. atış kalkanı parçalar (parçacık + kalkanKirilma sesi; KLK2: zirhDus yerine); sonra önden gelen mermi hasar verir', async () => {
    const r0 = await p.evaluate(() => { window.__ses = 0; const a = audio.kalkanKirilma; audio.kalkanKirilma = function () { window.__ses++; return a && a.apply(this, arguments); }; return game.particles.length; });
    const r = await vur(null, 1);
    assert.equal(r.kv, 5); assert.equal(r.karar, '', 'kırık kalkan hâlâ engelliyor');
    const ses = await p.evaluate(() => window.__ses); assert.equal(ses, 1, 'kırılma sesi');
    const hp1 = r.hp, r2 = await vur(null, 2);
    assert.ok(r2.hp < hp1, `kırık kalkandan sonra önden hasar yok (${hp1} → ${r2.hp})`);
    assert.equal(r2.kv, 5, 'sayaç 5te kalmalı'); void r0;
  });
  await sina('(c) arkadan vuruş sayacı artırmaz; yeni kalkanlı hayalet sıfırdan başlar', async () => {
    await kur();
    const r = await vur(null, 3, false);
    assert.equal(r.kv, 0); assert.ok(r.hp < 50);
  });
  await sina('(d) çizim: kalkan her engellemede soluklaşır, kırılınca çizilmez', async () => {
    const r = await p.evaluate(() => {
      const g = game.ghosts[0]; const c = document.createElement('canvas'); c.width = 4000; c.height = 3000; const ctx = c.getContext('2d');
      const say = (kv) => { g.kalkanVur = kv; g._kalkanSars = 0; let n = 0, alfa = []; const asil = ctx.drawImage.bind(ctx), asilArc = ctx.arc.bind(ctx);
        ctx.drawImage = function () { n++; alfa.push(ctx.globalAlpha); return asil(...arguments); }; ctx.arc = function () { n++; alfa.push(ctx.globalAlpha); return asilArc(...arguments); };
        elitUstCiz(ctx); ctx.drawImage = asil; ctx.arc = asilArc; return { n, a: alfa.length ? Math.min(...alfa) : null }; };
      return { k0: say(0), k3: say(3), k5: say(5) };
    });
    assert.ok(r.k0.n > 0 && r.k3.n > 0, 'kalkan çizilmedi'); assert.ok(r.k3.a < r.k0.a, `soluklaşma yok ${r.k0.a} ${r.k3.a}`);
    assert.equal(r.k5.n, 0, 'kırık kalkan çizildi');
  });
  await sina('(e) çevrimiçi: kurucu sayacı ey ile paketler; istemci kırılmayı uygular, kural alanı değişmez', async () => {
    const r = await p.evaluate(() => {
      const g = game.ghosts[0]; g.kalkanVur = 5; g.elaci = 0; const o = {}; elitPaketle(g, o);
      const k = { x: 0, y: 0 }; elitIstemciUygula(k, { el: o.el, ef: o.ef, ex: o.ex, ey: 3 }); const ara = k.kalkanVur;
      const n0 = game.particles.length + elitKalkanParcaSay(); elitIstemciUygula(k, { el: o.el, ef: o.ef, ex: o.ex, ey: 5 });
      return { o, ara, son: k.kalkanVur, parca: game.particles.length + elitKalkanParcaSay() - n0, karar: elitMermiKarar(k, { x: 30, y: 0 }, 0).k, anahtar: Object.keys(o).sort().join(',') };
    });
    assert.equal(r.o.ey, 5); assert.equal(r.ara, 3); assert.equal(r.son, 5); assert.ok(r.parca >= 10, 'istemcide kırılma parçacığı yok');
    assert.equal(r.karar, ''); assert.ok(/^(ef,el,ex,ey)$/.test(r.anahtar), r.anahtar);
  });
  await sina('(f) sayfa hatası yok', async () => { assert.deepEqual(hatalar, []); });
} finally {
  await b.close(); sunucu.close();
  for (const s of sonuclar) console.log(s);
  const k = sonuclar.filter((s) => s.startsWith('✗')).length;
  console.log(k ? `KALDI: ${k}` : `TAMAM: ${sonuclar.length} sınama`);
  if (k) process.exitCode = 1;
}
