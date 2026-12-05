// Hayalet Avcıları — ATS2 (kullanıcı, 5 Aralık 2026: "araç atışları çok çabuk açılıp kapanıyor … bu açılış ve kapanışlar görsel olarak fark
// edilsin en az 3 sn, robotun atışını hala anlamadım ne yapıyor ne atıyor?"). Sınanan: (1) robot roket yumruk fırlatır: yumruk mermisi
// kolundan çıkar, hedefe uçar, çarpınca hasar verir, sonra kola döner; (2) her mermili silahın isabet halesi ≥3 sn görünür kalır, 4,5 sn'de
// söner, yerde iz kalır; (3) UV ve emme ışını kısa basışta bile ≥3 sn açık kalır, yavaş açılır, yavaş kapanır; araçtan inince hemen kapanır;
// (4) binince silahı anlatan bildirim çıkar. Ekran görüntüleri test/ekran/ats2-*.png. Çalıştırma: node test/ats2.test.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const WWW = path.join(KOK, 'www');
const EKRAN = path.join(KOK, 'test', 'ekran'); fs.mkdirSync(EKRAN, { recursive: true });
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4', '.glb': 'model/gltf-binary' };
const sonuclar = [];
let basarisiz = 0;
function sina(ad, fn) { try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { basarisiz++; sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); } }
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const hatalar = [];

try {
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  p.on('pageerror', (e) => hatalar.push(e.stack || e.message));
  await p.addInitScript(() => {
    window.GORSEL_HEPSI = true;
    localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(`http://127.0.0.1:${sunucu.address().port}/index.html`, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof aracKur === 'function');
  await p.waitForFunction(() => window.Arac3D && window.Arac3D.modelHazir, null, { timeout: 30000 }).catch(() => {});
  await p.waitForTimeout(4000);
  await p.evaluate(() => {
    window.requestAnimationFrame = () => 0;
    window.__sahne = () => {
      save.playerName = save.playerName || 'Deniz';
      startGame(); game.paused = false; game.running = true; game.spawnTimer = 1e9; game.bot = null; game.bossSpawnTimer = 1e9;
      game.walls = game.walls.slice(0, 4); game.waters = []; game.spikes = []; game.lavas = [];
      game.ghosts = []; game.pickups = []; game.projectiles = []; game.enemyProjectiles = []; game.effects = []; game.particles = []; game.pet = null;
      const P = game.player; P.dead = false; P.invuln = 0; P.hp = 5; P.maxHp = 5; P.x = game.worldW / 2; P.y = game.worldH / 2;
      window.__t = performance.now();
    };
    window.__gh = (x, y) => { const g = { x, y, r: 22, speed: 0, hp: 9999, maxHp: 9999, size: 40 }; game.ghosts.push(g); return g; };
    window.__bin = (tur) => {
      const T = aracKur(true, tur); game.player.x = T.x + 30; game.player.y = T.y + 10; if (!aracBin()) return null;
      const P = game.player; T.x = P.x = game.worldW / 2; T.y = P.y = game.worldH / 2; T.govdeA = 0; T.taretA = 0; T.hiz = 0; T.vx = 0; T.vy = 0;
      game.player.range = 0; return T;
    };
    window.__ilerle = (sn) => { const n = Math.round(sn * 60); for (let i = 0; i < n; i++) { __t += 1000 / 60; update(1 / 60, __t); } };
  });

  // (1) robot roket yumruğu
  const yum = await p.evaluate(() => {
    __sahne(); const T = __bin('robot'); const toast = document.getElementById('toast').textContent;
    const g = __gh(T.x + 110, T.y);
    T.topT = 0; aracAtes();
    const k = aracFx.kabuk.find((q) => q.tip === 'yumruk');
    const o = { toast, var: !!k, hasar0: 9999 - g.hp, kol: k ? Math.round(Math.hypot(k.x - T.x, k.y - T.y)) : null };
    __ilerle(3 / 60); o.ucusta = aracFx.kabuk.some((q) => q.tip === 'yumruk' && !q.geri); o.orta = k ? Math.round(Math.hypot(k.x - T.x, k.y - T.y)) : null; o.hasarOrta = 9999 - g.hp;
    __ilerle(0.25); o.hasar = 9999 - g.hp; o.geri = aracFx.kabuk.some((q) => q.tip === 'yumruk' && q.geri); o.hale = aracFx.hale.length;
    __ilerle(0.4); o.bitti = !aracFx.kabuk.some((q) => q.tip === 'yumruk');
    return o;
  });
  console.log('yumruk', JSON.stringify(yum));
  sina('robot: binince "Roket yumruk" bildirimi çıkar', () => assert.match(yum.toast, /Roket yumruk/));
  sina('robot: ateşte yumruk mermisi kolundan çıkar (hasar henüz yok)', () => { assert.ok(yum.var); assert.equal(yum.hasar0, 0); assert.ok(yum.kol < 60, `kol ${yum.kol}`); });
  sina('robot: yumruk hedefe doğru uçar (yolun ortasında)', () => { assert.ok(yum.ucusta); assert.ok(yum.orta > yum.kol + 10 && yum.orta < 110, `orta ${yum.orta}`); });
  sina('robot: çarpınca hayalet hasar alır, iz kalır, yumruk kola döner ve kaybolur', () => { assert.ok(yum.hasar > 5, `hasar ${yum.hasar}`); assert.ok(yum.geri); assert.ok(yum.hale >= 1); assert.ok(yum.bitti); });

  // (2) mermili silahlarda isabet halesi ≥3 sn
  const MERMI = ['tank', 'robot', 'hover', 'motor', 'heli', 'zeplin', 'jet', 'hali'];
  const hale = await p.evaluate((turler) => {
    const r = {};
    for (const k of turler) {
      __sahne(); const T = __bin(k); const tr = aracTr(T), uz = Math.min(200, tr.menzil * 0.6);
      __gh(T.x + uz, T.y);
      aracFx.hale.length = 0; aracAtesBasili = true; let sn = null;
      for (let i = 0; i < 300 && sn == null; i++) { __t += 1000 / 60; update(1 / 60, __t); if (aracFx.hale.length) sn = i; }
      aracAtesBasili = false;
      game.ghosts.length = 0;                         // yeni isabet olmasın
      const ilk = aracFx.hale[0];
      __ilerle(3.0); const kaldi3 = aracFx.hale.includes(ilk), yanik3 = aracFx.yanik.some((e) => e.kucuk);
      __ilerle(1.6); r[k] = { sn, kaldi3, yanik3, bitti: aracFx.hale.length === 0, renk: ilk && ilk.renk.join(',') };
    }
    return r;
  }, MERMI);
  console.log('hale', JSON.stringify(hale));
  for (const k of MERMI) sina(`${k}: isabet halesi 3 sn sonra hâlâ görünür, 4,6 sn'de söner; yerde iz kalır`, () => {
    const o = hale[k]; assert.ok(o.sn != null, 'isabet yok'); assert.ok(o.kaldi3, '3 sn dolmadan söndü'); assert.ok(o.yanik3, 'iz yok'); assert.ok(o.bitti, 'sönmedi');
  });

  // (3) UV ve emme ışını: kısa basış ≥3 sn açık, yavaş açılış ve kapanış, inince kapanır
  const isin = await p.evaluate(() => {
    const r = {};
    for (const k of ['cip', 'vakum']) {
      __sahne(); const T = __bin(k);
      aracAtesBasili = true; __ilerle(1 / 60); aracAtesBasili = false;
      const o = {};
      __ilerle(0.25); o.f025 = +T.isinFade.toFixed(2);
      __ilerle(2.2); o.acik25 = T.isinAktif; o.f25 = +T.isinFade.toFixed(2);
      __ilerle(0.75); o.acik33 = T.isinAktif; o.f33 = +T.isinFade.toFixed(2);
      __ilerle(1.2); o.f45 = +T.isinFade.toFixed(2);
      aracAtesBasili = true; __ilerle(0.5); aracAtesBasili = false; o.yeniden = T.isinAktif;
      aracIn(); __ilerle(1 / 60); o.inince = T.isinAktif;
      r[k] = o;
    }
    return r;
  });
  console.log('isin', JSON.stringify(isin));
  for (const k of ['cip', 'vakum']) sina(`${k}: ışın yavaş açılır, kısa basışta 3 sn açık kalır, yavaşça kapanır, inince kapanır`, () => {
    const o = isin[k];
    assert.ok(o.f025 > 0.2 && o.f025 < 0.7, `açılış ${o.f025}`);
    assert.ok(o.acik25 && o.f25 === 1, `2,5 sn: ${o.acik25} ${o.f25}`);
    assert.ok(!o.acik33 && o.f33 > 0.2 && o.f33 < 0.9, `kapanış ${o.acik33} ${o.f33}`);
    assert.equal(o.f45, 0); assert.ok(o.yeniden); assert.equal(o.inince, false);
  });

  // ekran görüntüleri: robot yumruğu uçarken, isabetten 2 sn sonra hale; UV ışını açılırken
  const kare = async (ad, fn) => { await p.evaluate(fn); await p.screenshot({ path: path.join(EKRAN, `ats2-${ad}.png`) }); };
  const kamera = () => { const T = aracTank; game.camera.x = Math.max(0, Math.min(game.worldW - game.W, T.x - game.W / 2)); game.camera.y = Math.max(0, Math.min(game.worldH - game.H, T.y - game.H / 2)); render(); };
  await p.evaluate(`window.__kamera = ${kamera.toString()}`);
  await kare('robot-ucus', () => { __sahne(); const T = __bin('robot'); const n = game.ghosts.length; spawnGhost(); const g = game.ghosts[n] || __gh(0, 0); Object.assign(g, { x: T.x + 120, y: T.y - 40, speed: 0, hp: 9999, maxHp: 9999, cikis: 0 }); T.topT = 0; aracAtes(); __ilerle(4 / 60); __kamera(); });
  await kare('robot-iz', () => { __ilerle(1.8); __kamera(); });
  await kare('tank-iz', () => { __sahne(); const T = __bin('tank'); __gh(T.x + 180, T.y); aracAtesBasili = true; __ilerle(0.6); aracAtesBasili = false; game.ghosts.length = 0; __ilerle(2); __kamera(); });
  await kare('uv-acilis', () => { __sahne(); const T = __bin('cip'); aracAtesBasili = true; __ilerle(1 / 60); aracAtesBasili = false; __ilerle(0.25); __kamera(); });
} finally {
  await b.close(); sunucu.close();
}
sina('sayfa hatası yok', () => assert.deepEqual(hatalar, []));
for (const s of sonuclar) console.log(s);
console.log(basarisiz ? `KALDI: ${basarisiz}` : `TAMAM: ${sonuclar.length} sınama`);
if (basarisiz) process.exitCode = 1;
