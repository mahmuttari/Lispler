// Hayalet Avcıları KLK1: kalkan totemi gerçek temasta hasarı yazdığı kadar azaltır — sv1-2 yarıya, sv3+ üçte bire.
// Emilen vuruştan sonra koruma 0,6 sn iken hayaletler daha sık vuruyordu: 17 sn'de totemsiz 13, kalkanla 8 can (%38).
// Kullanıcı (7 Aralık 2026): "kalkan totemi işe yaramıyor sanırım kontrol edelim" → onay: "Evet, 1,2 sn yap".
// Çalıştırma: node test/klk1.test.mjs   (Playwright + Chromium; PLAYWRIGHT_MODULE, CHROMIUM)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const PNG = process.env.TOT1_PNG || '/tmp/claude-0/-home-user/814d5ae9-595f-526b-863f-b830bf5007a1/scratchpad/tot1';
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4' };
const sonuclar = [];
function sina(ad, fn) {
  try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); }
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
    // Seçili karakterin toplam geliştirmesini ayarlar: hız, hasar, atış, menzil sırasıyla doldurulur (her biri ≤ 10)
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

const kontrol = (ad, ok, ek = '') => sonuclar.push(ok ? `✓ ${ad}` : `✗ ${ad} ${ek}`);
try {
  const p = await sayfa();
  const r = await p.evaluate(() => {
    const kos = (sv) => {
      const P = __sahne({ toplam: 40, hasar: 0 });
      save.totemSv = { ok: 1, kalkan: sv || 1, simsek: 1 };
      P.invuln = 0; P.hp = 99; P.maxHp = 99; P.damage = 0; P.fireDelay = 1e9;
      for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; __gh(P.x + Math.cos(a) * 260, P.y + Math.sin(a) * 260, { speed: 90, hp: 9999, maxHp: 9999 }); }
      if (sv) totemKullan('kalkan');
      const x0 = P.x, y0 = P.y;
      __ilerle(17, () => { P.x = x0; P.y = y0; });
      return 99 - P.hp;
    };
    return { yok: kos(0), sv1: kos(1), sv3: kos(3), sv5: kos(5) };
  });
  kontrol('totemsiz hayaletler vurur (temel ölçüm)', r.yok >= 10, JSON.stringify(r));
  kontrol('kalkan sv1: hasar yarıya iner (±1)', Math.abs(r.sv1 - r.yok / 2) <= 1, JSON.stringify(r));
  kontrol('kalkan sv3: hasar üçte bire iner (±1)', Math.abs(r.sv3 - r.yok / 3) <= 1, JSON.stringify(r));
  kontrol('kalkan sv5: en az sv3 kadar korur', r.sv5 <= r.sv3, JSON.stringify(r));
  const kod = fs.readFileSync(path.join(WWW, 'totem.js'), 'utf8');
  kontrol('emilen vuruşta koruma 1,2 sn (normal vuruşla aynı)', /invuln \|\| 0, 1\.2\)/.test(kod) && !/invuln \|\| 0, 0\.6\)/.test(kod));
  kontrol('sayfa hatası yok', hatalar.length === 0, hatalar.join(' | '));
} finally { await b.close(); sunucu.close(); }
console.log(sonuclar.join('\n'));
const k = sonuclar.filter((s) => s.startsWith('✗')).length;
console.log(k ? `\n${k} başarısız` : `\n${sonuclar.length}/${sonuclar.length} geçti`);
process.exit(k ? 1 : 0);
