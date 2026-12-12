// Hayalet Avcıları ZIR1: hayalet boyu kademeyle büyümez; dayanıklılık zırh emareleriyle (kademe 0-4, maxHp'den türer) anlatılır.
// Zırh parçaları ChatGPT resmiyle (ZR01) hayaletin gövdesine bindirilir; resim yoksa yalnız parçalar atlanır.
// Çalıştırma: node test/zir1.test.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.m4a': 'audio/mp4' };
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;

const SS = process.env.ZIR1_EKRAN || '/tmp/claude-0/-home-user/814d5ae9-595f-526b-863f-b830bf5007a1/scratchpad/zir1';
fs.mkdirSync(SS, { recursive: true });
const sonuclar = [];
const hatalar = [];
function ok(ad, kosul, ek = '') { sonuclar.push(`${kosul ? '✓' : '✗'} ${ad}${kosul ? '' : ' ' + ek}`); }
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
try {
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(() => {
    localStorage.setItem('hayaletAvcilariDil', 'tr');
    localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof zirhKademesi === 'function');
  await p.evaluate(() => {
    window.__kur = (tur = null) => {
      if (game.running) endGame(false);
      online.mode = null;
      startGame(tur ? { tur: true, ulke: ulkeKodla(tur).sira } : undefined);
      game.paused = true; game.ghosts = []; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9;
      game.player.invuln = 1e9; game.player.dead = false; game.player.dusus = null;
      game.level = tur ? ulkeKodla(tur).sira : 1; buildWalls(); buildWaters(); buildHazards();
      game.ghosts = []; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9;
      return game;
    };
    window.__bekle = async (k) => { for (let i = 0; i < 100; i++) { if (gorsel(k)) return true; await new Promise((r) => setTimeout(r, 50)); } return false; };
    window.__kayit = [];
    const orj = CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage = function (im, ...a) {
      if (im && im.src && /zirh-/.test(im.src)) window.__kayit.push(im.src.split('/').pop().replace('.webp', ''));
      return orj.call(this, im, ...a);
    };
    window.__ciz = (g) => {
      window.__kayit = [];
      const c = document.createElement('canvas'); c.width = 200; c.height = 200;
      const x = c.getContext('2d'); x.translate(100, 100);
      drawGhost(x, g);
      return window.__kayit.slice();
    };
    window.__g = (m, ek = {}) => Object.assign({ x: 0, y: 0, r: 22, size: 40, hp: m, maxHp: m, speed: 50, __faz: 0.3, __dogus: -1e6 }, ek);
  });
  for (const k of ['zirh-alin', 'zirh-omuz-sol', 'zirh-omuz-sag', 'zirh-gogus', 'zirh-gogus-kemer']) ok(`resim yüklü: ${k}`, await p.evaluate((k) => window.__bekle(k), k));

  // 1) Boy sabit, kademe doğru: bölüm 1, 6, 12, 24
  const beklenen = { 1: 0, 6: 1, 12: 2, 24: 4 };
  for (const L of [1, 6, 12, 24]) {
    const r = await p.evaluate((L) => {
      __kur(); game.level = L; game.ghosts = [];
      for (let i = 0; i < 12; i++) spawnGhost();
      return { sizes: [...new Set(game.ghosts.map((g) => g.size))], kad: [...new Set(game.ghosts.filter((g) => !g.isShooter).map((g) => zirhKademesi(g)))] };
    }, L);
    ok(`bölüm ${L}: size sabit 40`, r.sizes.length === 1 && r.sizes[0] === 40, JSON.stringify(r));
    ok(`bölüm ${L}: kademe ${beklenen[L]}`, r.kad.length === 1 && r.kad[0] === beklenen[L], JSON.stringify(r));
  }
  const esik = await p.evaluate(() => [1, 2, 3, 4, 5, 6, 7, 8, 12].map((m) => zirhKademesi(__g(m))));
  ok('maxHp → kademe eşikleri 0,1,1,2,2,3,3,4,4', JSON.stringify(esik) === '[0,1,1,2,2,3,3,4,4]', JSON.stringify(esik));
  const dis = await p.evaluate(() => [zirhKademesi(__g(9, { isBoss: true, size: 95 })), zirhKademesi(__g(9, { elit: 'kalkanli', size: 52 })), zirhKademesi(__g(9, { fromBoss: true, size: 26 })), zirhKademesi(__g(9, { size: 26 })), zirhKademesi(__g(9, { elit: 'totem', size: 44 }))]);
  ok('boss, elit, minyon, mini, totem zırhsız', dis.every((v) => v === 0), JSON.stringify(dis));

  // 2) Çizim
  const c0 = await p.evaluate(() => __ciz(__g(1)));
  ok('kademe 0: zirh çizilmez', c0.length === 0, JSON.stringify(c0));
  const c3 = await p.evaluate(() => __ciz(__g(6)));
  ok('kademe 3: zirh parçaları çizilir', c3.includes('zirh-alin') && c3.includes('zirh-omuz-sol') && c3.includes('zirh-omuz-sag') && c3.includes('zirh-gogus') && c3.length === 4, JSON.stringify(c3));
  const c4 = await p.evaluate(() => __ciz(__g(9)));
  ok('kademe 4: kemerli göğüs, en çok 4 çizim', c4.includes('zirh-gogus-kemer') && !c4.includes('zirh-gogus') && c4.length <= 4, JSON.stringify(c4));
  const c1 = await p.evaluate(() => __ciz(__g(2)));
  ok('kademe 1: yalnız alın', JSON.stringify(c1) === '["zirh-alin"]', JSON.stringify(c1));
  const cat = await p.evaluate(() => __ciz(__g(6, { isShooter: true })));
  ok('atıcı hayalette de zırh', cat.length === 4, JSON.stringify(cat));
  const cv = await p.evaluate(() => { const g = __g(9); g.hp = 8; hayaletAnim(g, performance.now()); g.hp = 4; return __ciz(g).length; });
  ok('vurulmuş hayalette zırh çizimi hatasız', cv >= 3);
  // 3) Dünya Turu ülke hayaleti
  await p.evaluate(() => __kur('TR'));
  ok('TR ülke hayalet resmi yüklü', await p.evaluate(() => window.__bekle('hayalet-normal-tr')));
  const ct = await p.evaluate(() => ({ anahtar: hayaletResmiAnahtari(__g(6)), kayit: __ciz(__g(6)) }));
  ok('Dünya Turu ülke hayaletinde de çizilir', /hayalet-normal-tr/.test(ct.anahtar) && ct.kayit.length === 4, JSON.stringify(ct));
  // 4) Az kip ve kalabalık
  const az = await p.evaluate(() => {
    __kur(); game.ghosts = Array.from({ length: 40 }, () => __g(9)); const a = __ciz(__g(9)); const b2 = __ciz(__g(6)); const c = __ciz(__g(2));
    game.ghosts = []; return [a, b2, c];
  });
  ok('≥40 hayalette en çok 1 ek çizim', az.every((l) => l.length <= 1) && az[0].length === 1, JSON.stringify(az));
  await p.emulateMedia({ reducedMotion: 'reduce' });
  const az2 = await p.evaluate(() => { __kur(); return __ciz(__g(9)); });
  await p.emulateMedia({ reducedMotion: 'no-preference' });
  ok('az hareket kipinde en çok 1 ek çizim', az2.length === 1, JSON.stringify(az2));
  // 5) Resim silinince
  const sil = await p.evaluate(() => {
    __kur(); const yedek = { ...GORSEL }; delete GORSEL['zirh-gogus']; delete GORSEL['zirh-omuz-sol'];
    let hata = null, l = []; try { l = __ciz(__g(6)); } catch (e) { hata = e.message; }
    for (const k of ['zirh-alin', 'zirh-omuz-sol', 'zirh-omuz-sag', 'zirh-gogus', 'zirh-gogus-kemer']) delete GORSEL[k];
    let h2 = null, l2 = []; try { l2 = __ciz(__g(9)); } catch (e) { h2 = e.message; }
    Object.assign(GORSEL, yedek); return { hata, l, h2, l2 };
  });
  ok('parça resmi yokken hata yok, eksikler atlanır', !sil.hata && !sil.h2 && sil.l.length === 2 && sil.l2.length === 0, JSON.stringify(sil));
  // 6) Ölüm izi
  const olum = await p.evaluate(() => {
    __kur(); const g = __g(9, { x: 100, y: 100, id: 'z1' }); game.ghosts.push(g);
    let hata = null; try { killGhost(g, 0); } catch (e) { hata = e.message; }
    const iz = game.effects.find((e) => e.type === 'ghostFade');
    let l = []; try { l = iz ? __ciz(iz) : null; } catch (e) { hata = e.message; }
    return { hata, zirh: iz && iz.zirh, l };
  });
  ok('ölüm izi kademeyi taşır, çizim hatasız', !olum.hata && olum.zirh === 4 && olum.l && olum.l.length >= 1, JSON.stringify(olum));
  // 7) Math.random yok
  const kaynak = fs.readFileSync(path.join(WWW, 'gorsel.js'), 'utf8');
  const blok = kaynak.slice(kaynak.indexOf('// ZIR1: zırh emareleri'), kaynak.indexOf('// Ölen hayaletin "puf"'));
  ok('zırh kodunda Math.random yok', blok.length > 500 && !/Math\.random/.test(blok));

  // 8) Ekran görüntüleri 390 × 844: kademe 0-4 (maxHp 1, 2, 4, 6, 8), sütunlar normal ve atıcı
  for (const [ad, tur] of [['klasik', null], ['tr', 'TR']]) {
    await p.evaluate((t) => __kur(t), tur);
    if (tur) await p.evaluate(() => window.__bekle('hayalet-normal-tr'));
    await p.evaluate(() => {
      const c = document.createElement('canvas'); c.id = 'zirh-sahne'; c.width = 780; c.height = 1688;
      c.style.cssText = 'position:fixed;left:0;top:0;width:390px;height:844px;z-index:99999';
      document.body.appendChild(c);
      const x = c.getContext('2d'); x.scale(2, 2);
      x.fillStyle = '#3b5a3b'; x.fillRect(0, 0, 390, 844);
      [1, 2, 4, 6, 8].forEach((m, i) => {
        [[0, {}], [1, { isShooter: true }]].forEach(([sat, ek]) => {
          x.save(); x.translate(100 + sat * 190, 90 + i * 160); x.scale(2.4, 2.4);
          drawGhost(x, __g(m, ek));
          x.restore();
          x.fillStyle = '#fff'; x.font = '13px sans-serif'; x.fillText(`kademe ${zirhKademesi(__g(m, ek))}`, 60 + sat * 190, 168 + i * 160);
        });
      });
    });
    await p.locator('#zirh-sahne').screenshot({ path: `${SS}/kademe-${ad}.png` });
    await p.evaluate(() => document.getElementById('zirh-sahne').remove());
  }
  ok('sayfa hatası yok', hatalar.length === 0, hatalar.join(' | '));
} finally { await b.close(); sunucu.close(); }
console.log(sonuclar.join('\n'));
if (sonuclar.some((s) => s.startsWith('✗'))) process.exit(1);
