// Hayalet Avcıları — BAL5 (28 Aralık 2026): balon 90 sn'de şarj olur, doğrudan düşmana gider, bombaları hedefi izler, bütün ekrana ulaşır.
// Çalıştırma: node test/bal5.test.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';
const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const { chromium } = await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs').href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp' };
const sonuclar = [];
const sina = (ad, fn) => { try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); } };
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
const hatalar = [];
try {
  for (const [en, boy] of [[844, 390], [390, 844]]) {
    const E = `${en}x${boy} `;
    const p = await (await b.newContext({ viewport: { width: en, height: boy }, hasTouch: true })).newPage();
    p.on('pageerror', (e) => hatalar.push(E + e.message));
    await p.addInitScript(() => {
      localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
    });
    await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
    await p.goto(`http://127.0.0.1:${sunucu.address().port}/index.html`, { waitUntil: 'load' });
    await p.waitForFunction(() => typeof startGame === 'function' && typeof balonKullan === 'function' && !!GORSEL_LISTESI);
    const o = await p.evaluate(() => {
      window.requestAnimationFrame = () => 0;
      let T = performance.now();
      const sahne = () => {
        save.balon = true; save.balonSarj = 0; startGame(); game.paused = false; game.running = true; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9; game.bot = null; game.pet = null;
        game.walls = []; game.waters = []; game.spikes = []; game.lavas = []; game.ev = null; game.kopruler = []; game.ghosts = []; game.projectiles = []; game.enemyProjectiles = [];
        const P = game.player; P.dead = false; P.invuln = 1e9; P.range = 0; P.x = game.worldW / 2; P.y = game.worldH / 2; kameraAniKonumla(); return P;
      };
      const gh = (x, y, e = {}) => { const g = Object.assign({ x, y, r: 22, speed: 0, hp: 5, maxHp: 5, size: 40 }, e); game.ghosts.push(g); return g; };
      const ilerle = (sn, fn) => { for (let i = 0; i < sn * 60; i++) { T += 1000 / 60; update(1 / 60, T); if (fn && fn(i) === false) break; } };
      const c = {};
      { // ekranın dört köşesindeki hayaletler: üst yarı da vurulur
        sahne(); const k = game.camera, m = 70;
        const gs = [[k.x + m, k.y + m], [k.x + game.W - m, k.y + m], [k.x + m, k.y + game.H - m], [k.x + game.W - m, k.y + game.H - m]].map(([x, y]) => gh(x, y));
        balonKullan(); ilerle(12); c.kose = gs.filter((g) => g.hp > 0).length;
      }
      { // doğrudan hücum: ilk 0,8 sn'de hedefe yaklaşır; ilk bomba 1,5 sn içinde
        const P = sahne(); const g = gh(P.x + 300, P.y + 60, { hp: 9999, maxHp: 9999 });
        balonKullan(); const B = balonDurum(), d0 = Math.hypot(B.x - g.x, B.y - g.y); ilerle(0.8); c.yaklas = d0 - Math.hypot(B.x - g.x, B.y - g.y);
        let t = 0.8; ilerle(3, () => { t += 1 / 60; return B.say < 1; }); c.ilkBomba = t;
      }
      { // güdüm: hedef bomba havadayken 300 px/sn kaçar, bomba yine 60 px içine düşer; ölürse yakındakine döner
        const P = sahne(); const g = gh(P.x + 120, P.y, { hp: 9999, maxHp: 9999 }); balonKullan(); const B = balonDurum();
        let on = 0, d = null; ilerle(4, () => { if (B.say > 0) g.x += 5; if (on === 1 && B.bomba[0].durum === 2) { d = Math.hypot(B.bomba[0].x - g.x, B.bomba[0].y - g.y); return false; } on = B.bomba[0].durum; }); c.gudum = d;
        const P2 = sahne(); const a = gh(P2.x + 120, P2.y), y = gh(P2.x + 230, P2.y + 10, { hp: 9999, maxHp: 9999 });
        const bm = { x: a.x, y: a.y, t: 0.1, g: a }; a.hp = 0; balonBombaGudum(bm); c.don = bm.g === y && Math.hypot(bm.x - y.x, bm.y - y.y) < 1;
      }
      { // boss önceliği: dağınık iki hayalet yerine boss
        const P = sahne(); gh(P.x - 150, P.y); gh(P.x, P.y + 120); const bo = gh(P.x + 250, P.y, { isBoss: true, r: 44, hp: 1000, maxHp: 1000 });
        const B = balonKur(P.x, P.y, 0); balonHedefSec(B); c.boss = B.hg === bo;
      }
      { // bina içindeki nokta: iniş serbest noktaya kayar, hayalet patlama alanında kalır
        const P = sahne(); game.ev = { x: P.x + 100, y: P.y - 60, w: 120, h: 120 }; const ok = balonInisNokta(P.x + 235, P.y); c.bina = ok && !balonYasakMi(_balonIn.x, _balonIn.y) && Math.hypot(_balonIn.x - P.x - 235, _balonIn.y - P.y) <= 90; game.ev = null;
      }
      { sahne(); const P = game.player; gh(P.x + 120, P.y, { hp: 9999, maxHp: 9999 }); balonKullan(); ilerle(1.2); render(); c.cizildi = true; }
      c.sarj = BALON.sarj; c.metin = !!T && /90 saniyede/.test((openShop(), showShopTab('upgrades'), document.getElementById('shop-content').textContent));
      return c;
    });
    sina(E + 'ekranın dört köşesindeki hayaletler vurulur (üst yarı dahil)', () => assert.equal(o.kose, 0));
    sina(E + 'balon hedefe doğru gider, ilk bomba 1,5 sn içinde atılır', () => { assert.ok(o.yaklas > 40, 'yaklaşma ' + o.yaklas); assert.ok(o.ilkBomba <= 1.5, 'ilk ' + o.ilkBomba); });
    sina(E + 'bomba kaçan hedefi izler; hedef ölürse yakındakine döner', () => { assert.ok(o.gudum !== null && o.gudum <= 60, 'uzaklık ' + o.gudum); assert.equal(o.don, true); });
    sina(E + 'boss önceliklidir', () => assert.equal(o.boss, true));
    sina(E + 'bina yanındaki hedefte iniş noktası binadan uzak, hayalete 90 px içinde', () => assert.equal(o.bina, true));
    sina(E + 'şarj 90 sn, mağaza metni güncel, çizim hatasız', () => { assert.equal(o.sarj, 90); assert.equal(o.metin, true); assert.equal(o.cizildi, true); });
    await p.context().close();
  }
  sina('sayfa hatası yok', () => assert.deepEqual(hatalar, []));
} finally { await b.close(); sunucu.close(); }
console.log(sonuclar.join('\n'));
process.exit(sonuclar.some((s) => s.startsWith('✗')) ? 1 : 0);
