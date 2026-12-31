// Hayalet Avcıları — TOT4: Firebase `tt` alanıyla uzak totem görselleri, kodlama/ayrıştırma, gönderme, çizim ve dosya denetimleri.
// Çalıştırma: node test/tot4.test.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4' };
const sonuclar = [];
async function sina(ad, fn) {
  try { await fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); }
}
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
const hatalar = [];

async function sayfa(en = 844, boy = 390, azHareket = false, dil = 'tr', karanlik = false) {
  const ctx = await b.newContext({ viewport: { width: en, height: boy }, hasTouch: true, reducedMotion: azHareket ? 'reduce' : 'no-preference', colorScheme: karanlik ? 'dark' : 'light' });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => hatalar.push(`${en}x${boy}: ${e.stack || e.message}`));
  await p.addInitScript((d) => {
    localStorage.setItem('hayaletAvcilariDil', d);
    localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  }, dil);
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof totemKullan === 'function' && !!GORSEL_LISTESI);
  await p.evaluate(() => {
    window.requestAnimationFrame = () => 0; // döngü elle sürülür: deterministik
    window.__sv = (toplam, hasar) => {
      const ck = save.selectedChar, u = save.upgradesByChar[ck];
      u.speed = u.damage = u.fireRate = u.range = 0;
      let kalan = toplam;
      if (hasar != null) { u.damage = Math.min(10, hasar); kalan -= u.damage; }
      for (const k of ['speed', 'fireRate', 'range', 'damage']) { const ekle = Math.min(10 - u[k], Math.max(0, kalan)); u[k] += ekle; kalan -= ekle; }
      return ck;
    };
    window.__sahne = (ek = {}) => {
      save.playerName = save.playerName || 'Deniz';
      window.__sv(ek.toplam ?? 40, ek.hasar);
      save.totemGorulen = {};
      startGame(); game.paused = false; game.running = true; game.spawnTimer = 1e9; game.bot = null; game.bossSpawnTimer = 1e9;
      game.walls = []; game.waters = []; game.spikes = []; game.lavas = [];
      game.ghosts = []; game.pickups = []; game.projectiles = []; game.enemyProjectiles = []; game.effects = []; game.particles = [];
      const P = game.player; P.dead = false; P.invuln = 1e9; P.hp = 99; P.maxHp = 99; P.range = 0; game.pet = null;
      P.facing = ek.facing ?? 0; P.x = game.worldW / 2; P.y = game.worldH / 2;
      game.camera.x = P.x - game.W / 2; game.camera.y = P.y - game.H / 2;
      window.__t = performance.now();
      return P;
    };
    window.__gh = (x, y, ek = {}) => { const g = Object.assign({ x, y, r: 22, speed: 0, hp: 5, maxHp: 5, size: 40 }, ek); game.ghosts.push(g); return g; };
    window.__ilerle = (sn, fn, dt = 1 / 60) => { const n = Math.round(sn / dt); for (let i = 0; i < n; i++) { window.__t += dt * 1000; update(dt, window.__t); if (fn) fn(i); } };
  });
  return p;
}

try {
  const p = await sayfa();

  await sina('a) totemKodla: metin/imza, kalan süre, ölü ve totemsiz durum', async () => {
    const r = await p.evaluate(() => {
      __sahne();
      totemKullan('ok');
      totemKullan('kalkan');
      const k1 = totemKodla();
      __ilerle(1);
      const k2 = totemKodla();
      game.player.dead = 1;
      const k3 = totemKodla();
      game.player.dead = 0;
      __sahne();
      const k4 = totemKodla();
      return { k1, k2, k3, k4 };
    });
    const p1 = r.k1.metin.split(';');
    assert.equal(p1.length, 2);
    assert.ok(p1[0].startsWith('o,'));
    assert.ok(p1[1].startsWith('k,'));
    for (const par of p1) {
      const alan = par.split(',');
      assert.equal(alan.length, 6);
      for (let i = 1; i < 6; i++) assert.ok(Number.isInteger(Number(alan[i])));
    }
    const imzaP = r.k1.imza.split(';');
    assert.equal(imzaP.length, 2);
    for (const par of imzaP) assert.equal(par.split(',').length, 5);
    assert.equal(r.k2.imza, r.k1.imza);
    assert.notEqual(r.k2.metin, r.k1.metin);
    const kalan = (m) => m.split(';').map((s) => Number(s.split(',')[5]));
    const k1k = kalan(r.k1.metin), k2k = kalan(r.k2.metin);
    for (let i = 0; i < k1k.length; i++) {
      const fark = k1k[i] - k2k[i];
      assert.ok(fark >= 8 && fark <= 12, `kalan fark ${fark}`);
    }
    assert.equal(r.k3.metin, '');
    assert.equal(r.k4.metin, '');
  });

  await sina('b) totemAyristir: alanlar, imza koruma, _g koruma, geçersizler, en çok 3', async () => {
    const r = await p.evaluate(() => {
      const m = 'o,100,200,3,120,90;k,300,400,9,150,150';
      const a = totemAyristir(m, [], 1000);
      const b = totemAyristir(m, a, 5000);
      a[0]._g = { x: 1 };
      const c = totemAyristir(m, a, 5000);
      const invalid = [
        totemAyristir('', [], 0),
        totemAyristir(null, [], 0),
        totemAyristir(undefined, [], 0),
        totemAyristir('z,1,2,3,4,5', [], 0),
        totemAyristir('o,a,b,1,1,1', [], 0),
        totemAyristir('o,1,2', [], 0)
      ];
      const bes = totemAyristir('o,1,2,1,10,10;o,3,4,1,10,10;o,5,6,1,10,10;o,7,8,1,10,10;o,9,10,1,10,10', [], 0);
      return { a, b, c, invalid, bes };
    });
    assert.equal(r.a.length, 2);
    assert.deepEqual(
      { tur: r.a[0].tur, x: r.a[0].x, y: r.a[0].y, sv: r.a[0].sv, sure: r.a[0].sure, bitis: r.a[0].bitis },
      { tur: 'ok', x: 100, y: 200, sv: 3, sure: 12, bitis: 10000 }
    );
    assert.equal(r.a[1].tur, 'kalkan');
    assert.equal(r.a[1].sv, 5);
    assert.equal(r.a[1].bitis, 16000);
    assert.equal(r.b[0].bitis, r.a[0].bitis);
    assert.equal(r.c[0]._g.x, 1);
    for (const inv of r.invalid) assert.deepEqual(inv, []);
    assert.equal(r.bes.length, 3);
  });

  await sina('c) totemleriGonder: Firebase yaması, imza değişmezliği, bitince boş tt', async () => {
    const r1 = await p.evaluate(async () => {
      __sahne();
      online.roomId = 'ODA234';
      online.uid = 'u1';
      window.__yamalar = [];
      rtdb.patch = async (yol, veri) => { window.__yamalar.push({ yol, veri: JSON.parse(JSON.stringify(veri)) }); return true; };
      totemKullan('ok');
      await totemleriGonder();
      await totemleriGonder();
      return { len: window.__yamalar.length, yol: window.__yamalar[0]?.yol, veri: window.__yamalar[0]?.veri, kod: totemKodla().metin };
    });
    assert.equal(r1.len, 1);
    assert.equal(r1.yol, 'rooms/ODA234/players/u1');
    assert.equal(r1.veri.tt, r1.kod);
    assert.ok(r1.veri.tt.startsWith('o,'));
    const r2 = await p.evaluate(async () => {
      __ilerle(1);
      await totemleriGonder();
      return window.__yamalar.length;
    });
    assert.equal(r2, 1);
    const r3 = await p.evaluate(async () => {
      const sure = totemDurum().t.ok.sure;
      __ilerle(sure + 2);
      await totemleriGonder();
      return { len: window.__yamalar.length, son: window.__yamalar[window.__yamalar.length - 1] };
    });
    assert.ok(r3.len >= 2);
    assert.equal(r3.son.veri.tt, '');
    await p.evaluate(() => { online.roomId = null; online.uid = null; });
  });

  await sina('d) Uzak totem çizilir: yalnız süresi dolmamış kalkan, _g/aura/t', async () => {
    const r = await p.evaluate(() => {
      __sahne();
      const P = game.player;
      const asil = totemTekCiz;
      window.__cizilen = [];
      totemTekCiz = function (ctx, tt, tur, az) { window.__cizilen.push(tur); return asil(ctx, tt, tur, az); };
      online.mode = 'client';
      online.remotePlayers = {
        u2: { totemler: totemAyristir(`k,${Math.round(P.x + 40)},${Math.round(P.y)},3,120,100`, [], performance.now()) },
        u3: { totemler: totemAyristir(`o,${Math.round(P.x - 40)},${Math.round(P.y)},2,120,0`, [], performance.now() - 50) }
      };
      const c = document.createElement('canvas');
      c.width = 400; c.height = 300;
      totemZeminCiz(c.getContext('2d'));
      const u2 = online.remotePlayers.u2.totemler[0];
      const u3 = online.remotePlayers.u3.totemler[0];
      const sonuc = { cizilen: window.__cizilen.slice(), u2: { _g: !!u2._g, aura: u2._g?.aura, t: u2._g?.t }, u3: { _g: !!u3._g } };
      totemTekCiz = asil;
      online.mode = null;
      online.remotePlayers = {};
      return sonuc;
    });
    assert.deepEqual(r.cizilen, ['kalkan']);
    assert.equal(r.u2._g, true);
    assert.ok(r.u2.aura > 0);
    assert.ok(r.u2.t >= 0);
    assert.equal(r.u3._g, false);
  });

  await sina('e) Uzak totem hasar/etki vermez: hayalet hp sabit, kendi totemi yok', async () => {
    const r = await p.evaluate(() => {
      __sahne();
      const P = game.player;
      online.mode = 'client';
      online.remotePlayers = { u2: { totemler: totemAyristir(`k,${Math.round(P.x + 40)},${Math.round(P.y)},3,120,100`, [], performance.now()) } };
      const g = __gh(P.x + 40, P.y);
      const hpOnce = g.hp;
      __ilerle(1);
      const hpSonra = g.hp;
      const durum = totemDurum();
      const sonuc = { hpOnce, hpSonra, ok: !!durum.t.ok, kalkan: !!durum.t.kalkan, simsek: !!durum.t.simsek };
      online.mode = null;
      online.remotePlayers = {};
      return sonuc;
    });
    assert.equal(r.hpOnce, 5);
    assert.equal(r.hpSonra, 5);
    assert.equal(r.ok, false);
    assert.equal(r.kalkan, false);
    assert.equal(r.simsek, false);
  });

  await sina('f) Dosya denetimleri: game.js, ag-sunucu.js, kurallar, totem.js başlığı', async () => {
    const gameJs = fs.readFileSync(path.join(WWW, 'game.js'), 'utf8');
    assert.ok(gameJs.includes('rp.totemler = totemAyristir(np.tt, rp.totemler, simdi)'));
    assert.ok(gameJs.includes('totemleriGonder();'));
    const ag = fs.readFileSync(path.join(WWW, 'ag-sunucu.js'), 'utf8');
    assert.ok(!ag.includes('kurucu && typeof totemKalkanBilgi'));
    assert.ok(ag.includes("if (typeof totemKalkanBilgi === 'function')"));
    const kuralYolu = path.join(WWW, '..', 'firebase', 'database.rules.json');
    const kurallar = JSON.parse(fs.readFileSync(kuralYolu, 'utf8'));
    const v = kurallar.rules.rooms.$roomId.players.$uid.tt['.validate'];
    assert.ok(typeof v === 'string' && v.includes('120'));
    const totem = fs.readFileSync(path.join(WWW, 'totem.js'), 'utf8');
    assert.ok(!totem.includes('Totemi yalnız dikeni görür'));
    assert.ok(totem.includes('TOT4'));
  });

  await sina('g) Yeni fonksiyonlarda Math.random yok', async () => {
    const totem = fs.readFileSync(path.join(WWW, 'totem.js'), 'utf8');
    const adlar = ['totemKodla', 'totemAyristir', 'totemTekCiz', 'uzakTotemleriCiz'];
    for (const ad of adlar) {
      const idx = totem.indexOf(`function ${ad}`);
      assert.ok(idx >= 0, `${ad} bulunamadı`);
      const sonraki = totem.indexOf('\nfunction ', idx + 1);
      const bitis = sonraki === -1 ? Math.min(totem.length, idx + 2500) : Math.min(sonraki, idx + 2500);
      const govde = totem.slice(idx, bitis);
      assert.ok(!govde.includes('Math.random'), `${ad} içinde Math.random var`);
    }
    const gameJs = fs.readFileSync(path.join(WWW, 'game.js'), 'utf8');
    const idx = gameJs.indexOf('async function totemleriGonder');
    assert.ok(idx >= 0);
    const sonraki = gameJs.indexOf('\nfunction ', idx + 1);
    const bitis = sonraki === -1 ? gameJs.length : sonraki;
    const govde = gameJs.slice(idx, bitis);
    assert.ok(!govde.includes('Math.random'));
  });

  await sina('h) sayfa hatası yok', () => assert.deepEqual(hatalar, []));
} finally {
  await b.close(); sunucu.close();
}
console.log(sonuclar.join('\n'));
process.exit(sonuclar.some((s) => s.startsWith('✗')) ? 1 : 0);
