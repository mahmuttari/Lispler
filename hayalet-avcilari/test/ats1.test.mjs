// Hayalet Avcıları — ATS1: 10 aracın atışları nerede patlıyor? (kullanıcı, 5 Aralık 2026: "Robotun atışı kendi üstünde patlıyor,
// bu araçların hepsini denememiz gerek"). Her türde hareketsiz bir hayalet aracın dört yanına (sağ, alt, sol, üst) sırayla konur,
// ateş edilir; ilk isabet izi (şok halkası ya da vuruş parlaması) hedefin yanında olmalı, aracın kendi ortasında olmamalı ve hayalet
// hasar almalı. Sonra her tür için isabet anının ekran görüntüsü test/ekran/ats1-<tür>.png'ye yazılır (gözle bakmak için).
// Altyapı arc6.test.mjs ile aynı (döngü elle sürülür). Çalıştırma: node test/ats1.test.mjs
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
const TURLER = ['tank', 'cip', 'vakum', 'robot', 'hover', 'motor', 'heli', 'zeplin', 'jet', 'hali'];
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
  await p.waitForTimeout(4000); // görseller ve araç modelleri
  await p.evaluate(() => {
    window.requestAnimationFrame = () => 0; // döngü elle sürülür
    window.__sahne = () => {
      save.playerName = save.playerName || 'Deniz';
      startGame(); game.paused = false; game.running = true; game.spawnTimer = 1e9; game.bot = null; game.bossSpawnTimer = 1e9;
      game.walls = game.walls.slice(0, 4); game.waters = []; game.spikes = []; game.lavas = [];
      game.ghosts = []; game.pickups = []; game.projectiles = []; game.enemyProjectiles = []; game.effects = []; game.particles = []; game.pet = null;
      const P = game.player; P.dead = false; P.invuln = 0; P.hp = 5; P.maxHp = 5;
      P.x = game.worldW / 2; P.y = game.worldH / 2;
      window.__t = performance.now();
    };
    window.__gh = (x, y) => { const g = { x, y, r: 22, speed: 0, hp: 9999, maxHp: 9999, size: 40 }; game.ghosts.push(g); return g; };
    window.__bin = (tur) => {
      const T = aracKur(true, tur); game.player.x = T.x + 30; game.player.y = T.y + 10; if (!aracBin()) return null;
      const P = game.player; T.x = P.x = game.worldW / 2; T.y = P.y = game.worldH / 2; T.govdeA = 0; T.taretA = 0; T.hiz = 0; T.vx = 0; T.vy = 0;
      game.player.range = 0; return T;
    };
    // isabet izleri: yeni şok halkası ve vuruş parlamaları (namlu ağzı ve araç dumanı sayılmaz)
    window.__izler = () => [...aracFx.sok.filter((s) => !s.namlu), ...aracFx.ates.filter((a) => a.tur === 'vurus')];
    window.__dene = (tur, aci, sure) => {
      __sahne(); const T = __bin(tur); if (!T) return { yok: true };
      const tr = aracTr(T), uz = Math.min(200, tr.menzil * 0.7);
      const g = __gh(T.x + Math.cos(aci) * uz, T.y + Math.sin(aci) * uz);
      if (tr.taretSinir) T.govdeA = T.taretA = aci; // HVR1: sınırlı taretli araç (hover) arkasına ateş etmez; oyuncu gövdeyi hedefe çevirir
      // önce nişan: taret (robotta gövde) hedefe dönsün; oyuncu ateşe nişanlıyken basar
      for (let i = 0; i < 60; i++) { T.topT = Math.max(T.topT, 0.5); __t += 1000 / 60; update(1 / 60, __t); }
      T.topT = 0;
      const gorulen = new Set(window.__izler()); let ilk = null;
      aracAtesBasili = true;
      const n = Math.round(sure * 60);
      for (let i = 0; i < n && !ilk; i++) {
        __t += 1000 / 60; update(1 / 60, __t);
        for (const iz of window.__izler()) if (!gorulen.has(iz)) { ilk = { x: iz.x, y: iz.y, sn: (i + 1) / 60, gx: g.x, gy: g.y }; break; } // hedefin o anki yeri (vuruş iter)
      }
      aracAtesBasili = false;
      for (let i = 0; i < 30; i++) { __t += 1000 / 60; update(1 / 60, __t); }
      return { uz, ilk, araca: ilk ? Math.hypot(ilk.x - T.x, ilk.y - T.y) : null, hedefe: ilk ? Math.hypot(ilk.x - ilk.gx, ilk.y - ilk.gy) : null, gSon: Math.round(Math.hypot(g.x - T.x, g.y - T.y)), dusus: [], hasar: 9999 - g.hp, r: tr.r, hp: T.hp, maxHp: T.maxHp };
    };
  });
  const ACILAR = [0, Math.PI / 2, Math.PI, -Math.PI / 2];
  const olc = await p.evaluate(([turler, acilar]) => {
    const r = {};
    for (const k of turler) r[k] = acilar.map((a) => __dene(k, a, k === 'zeplin' ? 4 : 2.5));
    return r;
  }, [TURLER, ACILAR]);
  for (const k of TURLER) console.log(k, JSON.stringify(olc[k].map((o) => ({ araca: o.araca && Math.round(o.araca), hedefe: o.hedefe && Math.round(o.hedefe), uz: Math.round(o.uz), hasar: Math.round(o.hasar), sn: o.ilk && o.ilk.sn, gSon: o.gSon, hp: Math.round(o.hp) + "/" + o.maxHp }))));
  const YON = ['sağ', 'alt', 'sol', 'üst'];
  for (const k of TURLER) {
    sina(`${k}: dört yönde de ateş eder, hayalet hasar alır`, () => olc[k].forEach((o, i) => { assert.ok(!o.yok, 'binilemedi'); assert.ok(o.hasar > 0, `${YON[i]}: hasar yok`); }));
    if (k === 'cip' || k === 'vakum') continue; // sürekli ışın: isabet izi bırakmaz (hasarı yukarıda)
    sina(`${k}: ilk isabet hedefin yanında, aracın üstünde değil (dört yön)`, () => olc[k].forEach((o, i) => {
      assert.ok(o.ilk, `${YON[i]}: isabet izi yok`);
      assert.ok(o.hedefe <= Math.max(45, o.uz * 0.35), `${YON[i]}: hedefe ${Math.round(o.hedefe)} px uzak`);
      assert.ok(o.araca >= o.uz * 0.6, `${YON[i]}: aracın ${Math.round(o.araca)} px yakınında patladı (hedef ${Math.round(o.uz)} px)`);
    }));
    }
  for (const k of TURLER) {
    sina(`${k}: kendi atışı aracın dayanımını düşürmez`, () => olc[k].forEach((o, i) => assert.equal(o.hp, o.maxHp, YON[i])));
  }
  // ekran görüntüleri: isabet anı, araç ve hayalet karede (gözle bakmak için)
  for (const k of TURLER) {
    await p.evaluate((k) => {
      __sahne(); const T = __bin(k); const tr = aracTr(T), uz = Math.min(170, tr.menzil * 0.7);
      // gerçek hayalet (spawnGhost: resmi ve türü olan), hareketsiz ve dayanıklı, aracın sağ üstünde
      for (const [fx, fy] of [[0.6, -0.8], [0.9, -0.35]]) { const n = game.ghosts.length; spawnGhost(); const g = game.ghosts[n] || __gh(0, 0); Object.assign(g, { x: T.x + uz * fx, y: T.y + uz * fy, speed: 0, hp: 9999, maxHp: 9999, cikis: 0 }); }
      const gorulen = new Set(__izler()); aracAtesBasili = true;
      for (let i = 0; i < 300; i++) { __t += 1000 / 60; update(1 / 60, __t); if (__izler().some((iz) => !gorulen.has(iz))) { for (let j = 0; j < 4; j++) { __t += 1000 / 60; update(1 / 60, __t); } break; } }
      aracAtesBasili = false;
      game.camera.x = Math.max(0, Math.min(game.worldW - game.W, T.x - game.W / 2)); game.camera.y = Math.max(0, Math.min(game.worldH - game.H, T.y - game.H / 2));
      render();
    }, k);
    await p.screenshot({ path: path.join(EKRAN, `ats1-${k}.png`) });
  }
} finally {
  await b.close(); sunucu.close();
}
sina('sayfa hatası yok', () => assert.deepEqual(hatalar, []));
for (const s of sonuclar) console.log(s);
console.log(basarisiz ? `KALDI: ${basarisiz}` : `TAMAM: ${sonuclar.length} sınama`);
if (basarisiz) process.exitCode = 1;
