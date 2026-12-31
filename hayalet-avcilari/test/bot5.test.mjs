// Hayalet Avcıları BOT5: botlar sakin hareket etsin, birbirine girmesin (kullanıcı, 5 Aralık 2026: "Botlar çok ani deli deli hareket
// ediyor daha sakin hareketlerindeki geçişler daha sakin olsun ve birbirlerine girişmesinler").
// Sahne (açık alan, iki bot): oyuncu 1,5 sn'de bir yön değiştirerek zikzak yürür, 2 sn'de bir başka yerde hayalet belirir (hedef
// değişimi). Ölçülenler: (a) botun karelik ivmesi (95. yüzdelik ve en büyük), (b) hızlıyken yönün tek karede 60°'den fazla döndüğü
// kare sayısı, (c) bakış açısının karelik dönüşü (≤ 9 rad/sn), (d) iki bot arası en kısa uzaklık ve 40 px'ten yakın kare sayısı,
// (e) botlar oyuncudan kopmaz (ışınlanma yok), (f) sayfa hatası yok. ESKI=1 ile önceki commit'in game.js'i ölçülür (karşılaştırma,
// sınama yapılmaz). Çalıştırma: node test/bot5.test.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const WWW = path.join(KOK, 'www');
const ESKI = process.env.ESKI ? execFileSync('git', ['show', `${process.env.ESKI === '1' ? 'HEAD' : process.env.ESKI}:hayalet-avcilari/www/game.js`], { cwd: KOK, maxBuffer: 1 << 26 }) : null;
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4' };
const sunucu = http.createServer((q, r) => {
  const yol = decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html';
  if (ESKI && yol === 'game.js') { r.writeHead(200, { 'content-type': 'text/javascript' }); return r.end(ESKI); }
  const f = path.join(WWW, yol);
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const sonuclar = [];
let basarisiz = 0;
function sina(ad, fn) { try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { basarisiz++; sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); } }

const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
const hatalar = [];
let o;
try {
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(() => {
    localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(`http://127.0.0.1:${sunucu.address().port}/index.html`, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof updateBot === 'function', null, { timeout: 20000 });

  o = await p.evaluate(() => {
    startGame();
    game.paused = true; game.ghosts = []; game.spawnTimer = -1e9; game.bossSpawnTimer = 1e9; game.enemyProjectiles = [];
    game.pickups = []; game.projectiles = []; game.effects = [];
    game.walls = []; game.waters = []; game.lavas = []; if (typeof kopruleriKur === 'function') kopruleriKur();
    const P = game.player; P.hp = 3; P.invuln = 1e9; P.dead = false; P.x = 1500; P.y = 500;
    const yeni = (x, y) => ({ x, y, r: 18, hp: 6, maxHp: 6, walkTimer: 0, lastFire: 0, aimRaise: 0, shootRecoil: 0, hitFlash: 0, stuck: 0,
      sonMesafe: 1e9, ilerlemeSure: 0, kopru: null, kopruAsama: 0, isinlanma: 0 });
    game.bot = yeni(1440, 510); game.bot2 = yeni(1560, 510);
    botIzgara();
    const dt = 1 / 60, YON = [[1, 0], [0.7, 0.7], [1, 0], [0.7, -0.7], [-1, 0], [0, 1], [1, 0], [0, -1], [0.7, 0.7], [-0.7, 0.7]];
    const HAY = [null, [200, -60], [-150, 120], null, [120, 160], [260, 0], [-200, -100], null];
    const r = { ivme: [[], []], yonSicrama: [0, 0], enBakis: 0, enYakin: 1e9, yakinKare: 0, enUzak: 0, kare: 0 };
    const onc = [null, null];
    let t = performance.now() + 1e5, g = null;
    for (let z = 0; z < 16 * 60; z++) {
      const sn = z * dt;
      const yn = YON[Math.floor(sn / 1.5) % YON.length];
      P.x += yn[0] * P.speed * dt; P.y = Math.max(150, Math.min(game.worldH - 150, P.y + yn[1] * P.speed * dt));
      const hy = HAY[Math.floor(sn / 2) % HAY.length];
      if (!hy) g = null;
      else if (!g || g._k !== hy) g = { x: P.x + hy[0], y: P.y + hy[1], r: 20, hp: 1e9, maxHp: 1e9, speed: 0, vx: 0, vy: 0, type: 'normal', _k: hy };
      game.ghosts = g ? [g] : [];
      t += 1000 / 60;
      const bakis0 = [game.bot.bakisAci, game.bot2.bakisAci];
      updateBot(dt, t); updateBot(dt, t, game.bot2);
      game.projectiles = [];
      if (z < 60) { onc[0] = onc[1] = null; continue; }
      r.kare++;
      [game.bot, game.bot2].forEach((B, i) => {
        if (Number.isFinite(bakis0[i]) && Number.isFinite(B.bakisAci)) r.enBakis = Math.max(r.enBakis, Math.abs(Math.atan2(Math.sin(B.bakisAci - bakis0[i]), Math.cos(B.bakisAci - bakis0[i]))));
        const v = onc[i] ? { x: (B.x - onc[i].x) / dt, y: (B.y - onc[i].y) / dt } : null;
        if (v && onc[i].v) {
          r.ivme[i].push(Math.hypot(v.x - onc[i].v.x, v.y - onc[i].v.y) / dt);
          const h0 = Math.hypot(onc[i].v.x, onc[i].v.y), h1 = Math.hypot(v.x, v.y);
          if (h0 > 40 && h1 > 40 && (v.x * onc[i].v.x + v.y * onc[i].v.y) / (h0 * h1) < 0.5) r.yonSicrama[i]++;
        }
        onc[i] = { x: B.x, y: B.y, v };
        r.enUzak = Math.max(r.enUzak, Math.hypot(B.x - P.x, B.y - P.y));
      });
      const bb = Math.hypot(game.bot.x - game.bot2.x, game.bot.y - game.bot2.y);
      r.enYakin = Math.min(r.enYakin, bb); if (bb < 40) r.yakinKare++;
    }
    const yuzde = (a, q) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length * q)] || 0; };
    return { ivme95: r.ivme.map((a) => Math.round(yuzde(a, 0.95))), ivmeEn: r.ivme.map((a) => Math.round(Math.max(...a))), yonSicrama: r.yonSicrama,
      enBakis: r.enBakis, enYakin: Math.round(r.enYakin), yakinKare: r.yakinKare, kare: r.kare, enUzak: Math.round(r.enUzak),
      isinlanma: game.bot.isinlanma + game.bot2.isinlanma, hiz: P.speed };
  });
} finally {
  await b.close();
  sunucu.close();
}
console.log(JSON.stringify(o));
if (ESKI) { console.log('ESKI ölçüm (sınama yapılmadı)'); process.exit(0); }
sina(`a) ivme yumuşak: 95. yüzdelik ${o.ivme95.join(' / ')} px/sn², en çok ${o.ivmeEn.join(' / ')} (oyuncu hızı ${o.hiz} px/sn)`, () => {
  for (const v of o.ivme95) assert.ok(v <= o.hiz * 6, `${v}`);
  for (const v of o.ivmeEn) assert.ok(v <= o.hiz * 25, `${v}`);
});
sina(`b) hızlıyken tek karede 60°'den fazla yön dönmesi yok (${o.yonSicrama.join(' / ')} kare)`, () => { for (const v of o.yonSicrama) assert.ok(v <= 2, `${v}`); });
sina(`c) bakış karede en çok ${(o.enBakis * 60).toFixed(1)} rad/sn döner (≤ 9)`, () => assert.ok(o.enBakis <= 9 / 60 + 1e-6, `${o.enBakis}`));
sina(`d) iki bot birbirine girmez: en kısa uzaklık ${o.enYakin} px, 40 px'ten yakın ${o.yakinKare}/${o.kare} kare`, () => {
  assert.ok(o.enYakin >= 36, `${o.enYakin}`); assert.equal(o.yakinKare, 0);
});
sina(`e) botlar oyuncudan kopmaz (en uzak ${o.enUzak} px, ışınlanma ${o.isinlanma})`, () => { assert.ok(o.enUzak < 340); assert.equal(o.isinlanma, 0); });
sina('f) sayfa hatası yok', () => assert.deepEqual(hatalar, []));
console.log(sonuclar.join('\n'));
console.log(basarisiz ? `BAŞARISIZ: ${basarisiz}` : `TAMAM: ${sonuclar.length} sınama`);
process.exit(basarisiz ? 1 : 0);
