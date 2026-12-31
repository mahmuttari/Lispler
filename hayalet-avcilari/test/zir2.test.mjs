// Hayalet Avcıları ZIR2: zırhlı hayalete demir sesi (zirh x12, zirhDus x3), vuruş kıvılcımı ve canla dökülen zırh parçaları.
// Çalıştırma: node test/zir2.test.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const WWW = path.join(KOK, 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.m4a': 'audio/mp4' };
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;
const SS = process.env.ZIR2_EKRAN || '/tmp/claude-0/-home-user/814d5ae9-595f-526b-863f-b830bf5007a1/scratchpad/zir2';
fs.mkdirSync(SS, { recursive: true });
const sonuclar = [], hatalar = [];
function ok(ad, kosul, ek = '') { sonuclar.push(`${kosul ? '✓' : '✗'} ${ad}${kosul ? '' : ' ' + ek}`); }

// 1) dosyalar
const kayit = JSON.parse(fs.readFileSync(path.join(KOK, 'araclar', 'sfx-oyun-kayit.json'), 'utf8'));
let dosyaOk = true, kayitOk = true, boyutOk = true;
for (const [ad, n] of [['zirh', 12], ['zirhDus', 10]]) {
  const e = kayit.sesler[ad];
  if (!e || e.surum_sayisi !== n) { kayitOk = false; continue; }
  for (let i = 1; i <= n; i++) {
    const f = path.join(WWW, 'sfx', 'oyun', `${ad}-${i}.m4a`);
    if (!fs.existsSync(f)) { dosyaOk = false; continue; }
    const bt = fs.statSync(f).size; if (bt < 1000 || bt > 30 * 1024) boyutOk = false;
    const o = e.surumler[i - 1].olcum;
    if (!o || !e.surumler[i - 1].istem || o.sure > 0.55 || o.baskin_hz > 9000) kayitOk = false;
  }
}
ok('15 ses dosyası diskte', dosyaOk);
ok('15 ses kayıtta (istem, ölçüm: süre ≤ 0,55 sn, baskın frekans ≤ 9 kHz)', kayitOk);
ok('dosya boyutları 1..30 KB', boyutOk);
ok('zirh-efekt.js: Math.random yok', !/Math\.random/.test(fs.readFileSync(path.join(WWW, 'zirh-efekt.js'), 'utf8')));
const ss = fs.readFileSync(path.join(WWW, 'ses-sentez.js'), 'utf8');
ok('SES_DOSYALARI zirh 12, zirhDus 10; sürüm döngüsü 3 ile sınırlı değil', /zirh: 12, zirhDus: 10/.test(ss) && !/for \(let n = 1; n <= 3; n\+\+\)/.test(ss));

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
  await p.waitForFunction(() => typeof startGame === 'function' && typeof zirhGorunenSayi === 'function');
  await p.evaluate(() => {
    window.__kur = () => {
      if (game.running) endGame(false);
      online.mode = null;
      startGame();
      game.paused = true; game.ghosts = []; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9;
      game.player.invuln = 1e9; game.player.dead = false; game.player.dusus = null;
      game.level = 1; buildWalls(); buildWaters(); buildHazards();
      game.ghosts = []; game.projectiles = []; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9;
      ZE.kiv.length = 0; ZE.parca.length = 0;
      return game;
    };
    window.__say = { zirh: 0, hit: 0, zirhDus: 0 };
    for (const k of Object.keys(window.__say)) { const o = audio[k]; audio[k] = function (...a) { window.__say[k]++; return o ? o.apply(this, a) : false; }; }
    window.__g = (m, ek = {}) => Object.assign({ x: 200, y: 300, r: 22, size: 40, hp: m, maxHp: m, speed: 0, __faz: 0.3, __dogus: -1e6, _idx: 1, cikis: 0 }, ek);
    window.__vur = (g, dmg = 1) => { // gerçek çarpışma yolu: hayaletin üstüne mermi, update
      game.projectiles.push({ x: g.x, y: g.y, vx: 0, vy: 0, life: 1, dmg, pierce: 0, oyuncuMermisi: true, charKey: 'kinkin' });
      game.paused = false; update(0.016, performance.now()); game.paused = true;
    };
    window.__tuval = () => { const c = document.createElement('canvas'); c.width = c.height = 50; return c.getContext('2d'); };
  });
  for (const k of ['zirh-alin', 'zirh-omuz-sol', 'zirh-omuz-sag', 'zirh-gogus', 'zirh-gogus-kemer']) await p.evaluate((k) => new Promise((r) => { const t = () => (gorsel(k) ? r(1) : setTimeout(t, 50)); t(); }), k);

  // 2) parça sayısı eşikleri (belirlenimli)
  const es = await p.evaluate(() => {
    const m = (maxHp, hp) => zirhGorunenSayi(__g(maxHp, { hp }));
    return { k4: [8, 7, 6, 5, 4, 3, 2, 1, 0].map((h) => m(8, h)), k3: [6, 5, 4, 3, 2, 1, 0].map((h) => m(6, h)), k2: [4, 3, 2, 1, 0].map((h) => m(4, h)), k1: [2, 1, 0].map((h) => m(2, h)), k0: m(1, 1) };
  });
  ok('kademe 4 (maxHp 8): hp 8..0 → 4,4,3,3,2,2,1,1,0', JSON.stringify(es.k4) === '[4,4,3,3,2,2,1,1,0]', JSON.stringify(es.k4));
  ok('kademe 3 (maxHp 6): 4,4,3,2,2,1,0', JSON.stringify(es.k3) === '[4,4,3,2,2,1,0]', JSON.stringify(es.k3));
  ok('kademe 2 (maxHp 4): 3,3,2,1,0', JSON.stringify(es.k2) === '[3,3,2,1,0]', JSON.stringify(es.k2));
  ok('kademe 1 ve 0', JSON.stringify(es.k1) === '[1,1,0]' && es.k0 === 0, JSON.stringify(es));
  const ist = await p.evaluate(() => [zirhGorunenSayi(__g(8, { hp: 4, _idx: 5 })), zirhGorunenSayi(__g(8, { hp: 4, _idx: 9, x: 10 }))]);
  ok('aynı hp/maxHp → aynı sayı (konum ve kimlikten bağımsız; istemci de aynısını bulur)', ist[0] === ist[1] && ist[0] === 2, JSON.stringify(ist));

  // 3) vuruşta ses: ZRH2'den beri zırhlı da zırhsız da → hit (tiz demir sesi kaldırıldı)
  const v1 = await p.evaluate(() => { __kur(); const g = __g(8); game.ghosts.push(g); __say.zirh = __say.hit = 0; __vur(g); return { s: { ...__say }, kiv: ZE.kiv.length, hp: g.hp }; });
  ok('zırhlı hayalete vuruş (ZRH2): yumuşak hit bir kez, tiz audio.zirh yok', v1.s.zirh === 0 && v1.s.hit === 1 && v1.hp === 7, JSON.stringify(v1));
  ok('vuruşta kıvılcım efekti başladı', v1.kiv === 1, JSON.stringify(v1));
  const v2 = await p.evaluate(() => { __kur(); const n = __g(1, { hp: 3 }); n.maxHp = 1; game.ghosts.push(n); __say.zirh = __say.hit = 0; __vur(n, 1); return { s: { ...__say }, kad: zirhKademesi(n), hp: n.hp }; });
  ok('zırhsız hayalete vuruş: audio.hit aynen, zirh yok', v2.s.hit === 1 && v2.s.zirh === 0 && v2.kad === 0, JSON.stringify(v2));
  await p.evaluate(() => { __kur(); const g = __g(8); game.ghosts.push(g); __vur(g); });
  await p.waitForTimeout(40);
  const dur = await p.evaluate(() => { zirhEfektCiz(__tuval()); return ZE.kiv.length; });
  await p.waitForTimeout(320);
  const bit = await p.evaluate(() => { zirhEfektCiz(__tuval()); return ZE.kiv.length; });
  ok('kıvılcım ≈0,25 sn sonra havuzdan düşer', dur === 1 && bit === 0, `${dur} → ${bit}`);

  // 4) dökülme: kademe 4, maxHp 8; her adımda 1 parça + 1 zirhDus; hp 8→6→4→2→ölüm
  const dok = await p.evaluate(() => {
    __kur(); const g = __g(8); game.ghosts.push(g);
    const x = __tuval(); zirhEfektCiz(x); __say.zirhDus = 0;
    const adim = [];
    for (const dmg of [2, 2, 2]) { __vur(g, dmg); zirhEfektCiz(x); adim.push({ hp: g.hp, gor: zirhGorunenSayi(g), parca: ZE.parca.length, dus: __say.zirhDus }); }
    __vur(g, 5);
    zirhEfektCiz(x);
    adim.push({ olu: !game.ghosts.includes(g), parca: ZE.parca.length, dus: __say.zirhDus });
    return adim;
  });
  ok('hp 6 → 3 parça, 1 uçan parça, 1 zirhDus', dok[0].gor === 3 && dok[0].parca === 1 && dok[0].dus === 1, JSON.stringify(dok[0]));
  ok('hp 4 → 2 parça, 2 uçan, 2 zirhDus', dok[1].gor === 2 && dok[1].parca === 2 && dok[1].dus === 2, JSON.stringify(dok[1]));
  ok('hp 2 → 1 parça, 3 uçan, 3 zirhDus', dok[2].gor === 1 && dok[2].parca === 3 && dok[2].dus === 3, JSON.stringify(dok[2]));
  ok('ölümde son parça düşer: 4 uçan, toplam 4 zirhDus (çift düşme yok)', dok[3].olu && dok[3].parca === 4 && dok[3].dus === 4, JSON.stringify(dok[3]));
  await p.waitForTimeout(1000);
  const solan = await p.evaluate(() => { zirhEfektCiz(__tuval()); return ZE.parca.length; });
  ok('uçan parçalar ≈0,9 sn sonra havuzdan düşer', solan === 0, String(solan));

  // 5) hasarsız hayalet doğrudan ölür: 4 parça dağılır, ikinci çağrıda tekrar düşmez
  const olum = await p.evaluate(() => {
    __kur(); const g = __g(8); game.ghosts.push(g); zirhEfektCiz(__tuval());
    __say.zirhDus = 0; killGhost(g, 0); const a = ZE.parca.length; zirhOlum(g); return { a, b: ZE.parca.length, dus: __say.zirhDus };
  });
  ok('ölümde 4 parça dağılır, ikinci kez düşmez', olum.a === 4 && olum.b === 4 && olum.dus === 1, JSON.stringify(olum));

  // 6) çevrimiçi istemci: yalnız hp değişir (anlık görüntü), aynı düşüş izlenir
  const ist2 = await p.evaluate(() => {
    __kur(); const g = __g(8); game.ghosts.push(g); const x = __tuval();
    zirhEfektCiz(x); __say.zirhDus = 0; g.hp = 3; zirhEfektCiz(x); zirhEfektCiz(x);
    return { gor: zirhGorunenSayi(g), parca: ZE.parca.length, dus: __say.zirhDus };
  });
  ok('hp dışarıdan düşünce (istemci) 2 parça düşer, ses bir kez', ist2.gor === 2 && ist2.parca === 2 && ist2.dus === 1, JSON.stringify(ist2));

  // 7) kalabalık ve az hareket
  const kal = await p.evaluate(() => {
    __kur(); const x = __tuval();
    for (let i = 0; i < 45; i++) game.ghosts.push(__g(8, { _idx: 100 + i, x: 150 + (i % 9) * 10, y: 250 + Math.floor(i / 9) * 10 }));
    zirhEfektCiz(x);
    for (const g of game.ghosts) g.hp = 1;
    for (let i = 0; i < 40; i++) zirhVurus(game.ghosts[i], game.ghosts[i].x, game.ghosts[i].y);
    zirhEfektCiz(x);
    return { kiv: ZE.kiv.length, parca: ZE.parca.length };
  });
  ok('≥40 hayalette havuzlar küçülür (kıvılcım ≤ 10, parça ≤ 5)', kal.kiv <= 10 && kal.parca <= 5 && kal.kiv > 0, JSON.stringify(kal));
  const fazla = await p.evaluate(() => { __kur(); for (let i = 0; i < 60; i++) zirhKivilcim(200, 300, false); for (let i = 0; i < 60; i++) zirhParcaFirlat(__g(8), 'zirh-alin', false); return { k: ZE.kiv.length, p: ZE.parca.length }; });
  ok('normal kipte havuz sınırı: kıvılcım ≤ 24, parça ≤ 16', fazla.k <= 24 && fazla.p <= 16 && fazla.k >= 20 && fazla.p >= 10, JSON.stringify(fazla));
  await p.emulateMedia({ reducedMotion: 'reduce' });
  const az = await p.evaluate(() => { __kur(); const g = __g(8); game.ghosts.push(g); const x = __tuval(); zirhEfektCiz(x); __vur(g); g.hp = 2; zirhEfektCiz(x); return { kiv: ZE.kiv.length, az: ZE.kiv[0] && ZE.kiv[0].az, parca: ZE.parca.length }; });
  await p.emulateMedia({ reducedMotion: 'no-preference' });
  ok('az hareket kipinde tek küçük parlama, uçan parça yok', az.az === true && az.parca === 0 && az.kiv >= 1, JSON.stringify(az));

  // 8) görünür parçalar çizimde (gorsel.js kancası)
  const cz = await p.evaluate(() => {
    __kur(); const kayitl = [];
    const orj = CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage = function (im, ...a) { if (im && im.src && /zirh-/.test(im.src)) kayitl.push(im.src.split('/').pop().replace('.webp', '')); return orj.call(this, im, ...a); };
    const c = document.createElement('canvas'); c.width = c.height = 200; const x = c.getContext('2d'); x.translate(100, 100);
    const out = [];
    for (const hp of [8, 5, 3, 1]) { kayitl.length = 0; drawGhost(x, __g(8, { x: 0, y: 0, hp })); out.push(kayitl.length); }
    CanvasRenderingContext2D.prototype.drawImage = orj;
    return out;
  });
  ok('drawGhost: hp 8,5,3,1 → 4,3,2,1 parça çizilir', JSON.stringify(cz) === '[4,3,2,1]', JSON.stringify(cz));

  // 9) ekran görüntüsü: vuruş kıvılcımı ve uçan parça anı (2x)
  await p.evaluate(() => {
    __kur();
    const c = document.createElement('canvas'); c.id = 'zirh2-sahne'; c.width = 780; c.height = 600;
    c.style.cssText = 'position:fixed;left:0;top:0;width:390px;height:300px;z-index:99999'; document.body.appendChild(c);
    window.__sx = c.getContext('2d');
    const g = __g(8, { x: 130, y: 120 }); game.ghosts.push(g); window.__sg = g;
    game.camera.x = 0; game.camera.y = 0;
  });
  async function kare(ad) {
    await p.evaluate(() => {
      const x = __sx; x.setTransform(2, 0, 0, 2, 0, 0); x.fillStyle = '#3b5a3b'; x.fillRect(0, 0, 390, 300);
      x.translate(130, 120); x.scale(2, 2); x.translate(-130, -120);
      drawGhost(x, __sg); zirhEfektCiz(x);
    });
    await p.locator('#zirh2-sahne').screenshot({ path: `${SS}/${ad}.png` });
  }
  await p.evaluate(() => { zirhEfektCiz(__sx); zirhVurus(__sg, 130, 108); });
  await p.waitForTimeout(60); await kare('1-vurus-kivilcimi');
  await p.evaluate(() => { __sg.hp = 6; zirhEfektCiz(__tuval()); });
  await p.waitForTimeout(150); await kare('2-ucan-parca');
  await p.evaluate(() => { __sg.hp = 4; zirhEfektCiz(__tuval()); });
  await p.waitForTimeout(200); await kare('3-iki-parca-dustu');
  ok('sayfa hatası yok', hatalar.length === 0, hatalar.join(' | '));
} finally { await b.close(); sunucu.close(); }
console.log(sonuclar.join('\n'));
if (sonuclar.some((s) => s.startsWith('✗'))) process.exit(1);
