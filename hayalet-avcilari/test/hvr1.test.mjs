// Hayalet Avcıları HVR1 (5 Aralık 2026): kullanıcı "Hovercraft namlusu kendi üzerine dönüp ateş edebiliyor. Dönüş açısını kendi
// üzerine dönemeyecek şekilde kısıtla." Su topu baş tarafta: taret gövdeye göre en çok ±90° döner, dönüş yay içinde ilerler.
// Çalıştırma: node test/hvr1.test.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const WWW = path.join(KOK, 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.m4a': 'audio/mp4', '.glb': 'model/gltf-binary' };
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const sonuclar = [];
let basarisiz = 0;
function sina(ad, fn) { try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { basarisiz++; sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); } }
const DER = (r) => Math.round(r * 180 / Math.PI);

const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
const hatalar = [];
try {
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  p.on('pageerror', (e) => hatalar.push(e.stack || e.message));
  await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(`http://127.0.0.1:${sunucu.address().port}/index.html`, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof aracKur === 'function');
  await p.evaluate(() => {
    window.requestAnimationFrame = () => 0; // döngü elle sürülür
    window.__sahne = (tur) => {
      startGame(); game.paused = false; game.running = true; game.spawnTimer = 1e9; game.bot = null; game.bot2 = null; game.bossSpawnTimer = 1e9;
      game.walls = game.walls.slice(0, 4); game.waters = []; game.spikes = []; game.lavas = [];
      game.ghosts = []; game.pickups = []; game.projectiles = []; game.enemyProjectiles = []; game.effects = []; game.particles = []; game.pet = null;
      const P = game.player; P.dead = false; P.invuln = 1e9; P.hp = 5; P.maxHp = 5; P.x = game.worldW / 2; P.y = game.worldH / 2;
      if (aracTank) { aracTank.icinde = false; aracTank.durum = 'park'; }
      const T = aracKur(true, tur); P.x = T.x + 30; P.y = T.y + 10; aracBin();
      T.x = P.x = game.worldW / 2; T.y = P.y = game.worldH / 2; T.govdeA = 0; T.taretA = 0; T.hiz = 0; T.vx = 0; T.vy = 0; P.range = 0;
      window.__t = performance.now();
      return T;
    };
    window.__gh = (aci, uz) => { const T = aracTank; const g = { x: T.x + Math.cos(aci) * uz, y: T.y + Math.sin(aci) * uz, r: 22, speed: 0, hp: 9999, maxHp: 9999, size: 40 }; game.ghosts.push(g); return g; };
    window.__kos = (sn, cb) => { let enRel = 0; for (let i = 0; i < Math.round(sn * 60); i++) { if (cb) cb(i); __t += 1000 / 60; update(1 / 60, __t); const T = aracTank; enRel = Math.max(enRel, Math.abs(aracAciFark(T.govdeA, T.taretA))); } return enRel; };
    // mermi yönleri: aracFx'teki su mermilerinin hızı
    window.__mermiler = () => (aracFx.kabuk || []).map((m) => Math.atan2(m.vy, m.vx));
  });

  // 1) hayalet tam arkada: taret ±90°'yi geçmez, kendiliğinden ateş etmez
  const arka = await p.evaluate(() => {
    const T = __sahne('hover'); const g = __gh(Math.PI, 200);
    const once = (aracFx.kabuk || []).length;
    const enRel = __kos(3);
    return { enRel, rel: aracAciFark(T.govdeA, T.taretA), hasar: 9999 - g.hp, mermi: (aracFx.kabuk || []).length - once };
  });
  sina(`arkadaki hayalete taret ±90°'yi geçmez (en çok ${DER(arka.enRel)}°) ve kendiliğinden ateş etmez`, () => {
    assert.ok(arka.enRel <= Math.PI / 2 + 1e-6, `${DER(arka.enRel)}°`);
    assert.ok(Math.abs(Math.abs(arka.rel) - Math.PI / 2) < 0.02, `yayın ucunda beklemeli: ${DER(arka.rel)}°`);
    assert.equal(arka.mermi, 0, 'otomatik atış'); assert.equal(arka.hasar, 0, 'arkadaki hayalet vuruldu');
  });

  // 2) elle ateş: hayalet arkada olsa da mermi yayın içinden çıkar (gövdenin üstünden geriye gitmez)
  const elle = await p.evaluate(() => {
    const T = __sahne('hover'); __gh(Math.PI * 0.9, 200);
    const yonler = [];
    aracAtesBasili = true;
    __kos(2.5, () => { for (const m of aracFx.kabuk || []) if (!m.__g) { m.__g = 1; yonler.push(aracAciFark(T.govdeA, Math.atan2(m.vy, m.vx))); } });
    aracAtesBasili = false;
    return { yonler };
  });
  sina(`elle ateşte bütün su mermileri baş yayından çıkar (${elle.yonler.length} mermi, en geniş ${DER(Math.max(0, ...elle.yonler.map(Math.abs)))}°)`, () => {
    assert.ok(elle.yonler.length >= 3, `mermi ${elle.yonler.length}`);
    for (const y of elle.yonler) assert.ok(Math.abs(y) <= Math.PI / 2 + 0.05, `${DER(y)}°`);
  });

  // 3) yandaki hayalet (70°): taret döner, hizalanır, vurur
  const yan = await p.evaluate(() => {
    const T = __sahne('hover'); const g = __gh(70 * Math.PI / 180, 200);
    __kos(3);
    return { rel: aracAciFark(T.govdeA, T.taretA), hasar: 9999 - g.hp };
  });
  sina(`70°'deki hayalete döner (${DER(yan.rel)}°) ve vurur`, () => {
    assert.ok(Math.abs(yan.rel - 70 * Math.PI / 180) < 0.1, `${DER(yan.rel)}°`); assert.ok(yan.hasar > 0, 'hasar yok');
  });

  // 4) hayalet sağ arkadan sol arkaya geçer: taret arkadan dolaşmaz, yay içinde süpürür
  const gecis = await p.evaluate(() => {
    const T = __sahne('hover'); const g = __gh(100 * Math.PI / 180, 200);
    __kos(1.5);
    const a = aracAciFark(T.govdeA, T.taretA);
    g.x = T.x + Math.cos(-100 * Math.PI / 180) * 200; g.y = T.y + Math.sin(-100 * Math.PI / 180) * 200;
    let enRel = 0, arkadan = false, onceki = a;
    __kos(1.5, () => { const r = aracAciFark(T.govdeA, T.taretA); if (Math.abs(r - onceki) > 1) arkadan = true; onceki = r; enRel = Math.max(enRel, Math.abs(r)); });
    return { a, son: aracAciFark(T.govdeA, T.taretA), enRel, arkadan };
  });
  sina(`sağ arkadan sol arkaya geçen hayalette taret önden süpürür (${DER(gecis.a)}° → ${DER(gecis.son)}°), arkadan dolaşmaz`, () => {
    assert.ok(gecis.a > 1.5 && gecis.son < -1.5, JSON.stringify(gecis)); assert.ok(!gecis.arkadan); assert.ok(gecis.enRel <= Math.PI / 2 + 1e-6);
  });

  // 5) gövde dönerken (sürüş) taret yay içinde kalır
  const surus = await p.evaluate(() => {
    const T = __sahne('hover'); __gh(Math.PI, 260);
    window.aracSurusGirdisi = null;
    let enRel = 0;
    for (let i = 0; i < 180; i++) { T.govdeA += 0.05; __t += 1000 / 60; update(1 / 60, __t); enRel = Math.max(enRel, Math.abs(aracAciFark(T.govdeA, T.taretA))); }
    return { enRel };
  });
  sina(`gövde döndükçe taret gövdeye göre ±90° içinde kalır (en çok ${DER(surus.enRel)}°)`, () => {
    assert.ok(surus.enRel <= Math.PI / 2 + 0.06, `${DER(surus.enRel)}°`);
  });

  // 6) tank etkilenmez: arkadaki hayalete 180° döner ve vurur
  const tank = await p.evaluate(() => {
    const T = __sahne('tank'); const g = __gh(Math.PI, 200);
    __kos(3);
    return { rel: aracAciFark(T.govdeA, T.taretA), hasar: 9999 - g.hp };
  });
  sina(`tankın tareti sınırsız kalır: arkadaki hayalete döner (${DER(tank.rel)}°) ve vurur`, () => {
    assert.ok(Math.abs(Math.abs(tank.rel) - Math.PI) < 0.1, `${DER(tank.rel)}°`); assert.ok(tank.hasar > 0);
  });
} finally {
  await b.close();
  sunucu.close();
}
sina('sayfa hatası yok', () => assert.deepEqual(hatalar, []));
console.log(sonuclar.join('\n'));
console.log(basarisiz ? `BAŞARISIZ: ${basarisiz}` : `TAMAM: ${sonuclar.length} sınama`);
process.exit(basarisiz ? 1 : 0);
