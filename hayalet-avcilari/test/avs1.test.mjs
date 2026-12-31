// Hayalet Avcıları AVS1: avcı izi, ayak halesi ve araç boyası (avci-sus.js).
// Çalıştırma: node test/avs1.test.mjs   (ekran görüntüleri: AVS1_EKRAN klasörü)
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
const SS = process.env.AVS1_EKRAN || '';
if (SS) fs.mkdirSync(SS, { recursive: true });
const sonuclar = [], hatalar = [];
function ok(ad, kosul, ek = '') { sonuclar.push(`${kosul ? '✓' : '✗'} ${ad}${kosul ? '' : ' ' + ek}`); }
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
try {
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  p.on('pageerror', (e) => hatalar.push(e.message + ' @ ' + String(e.stack).split('\n').slice(1, 3).join(' ')));
  await p.addInitScript(() => {
    localStorage.setItem('hayaletAvcilariDil', 'tr');
    localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  // 1) Kayıt onarımı, satın alma, kilit
  const al = await p.evaluate(() => {
    save.sus = { iz: 'olmayan', hale: 5, al: null };
    const S = susKayit();
    const onarim = S.iz === '' && S.hale === '' && S.boya === '' && typeof S.al === 'object';
    save.para = 1000;
    const az = susSec('iz', 'kalp');
    save.para = 10000;
    const aldi = susSec('iz', 'kalp');
    const kalan = save.para;
    const cikar = susSec('iz', 'kalp'), tak = susSec('iz', 'kalp');
    save.koleksiyon = save.koleksiyon || {}; save.koleksiyon.s = {};
    const kilit = susSec('hale', 'altin');
    save.koleksiyon.s.hazine = 1;
    const seri = susSec('hale', 'altin');
    return { onarim, az, aldi, kalan, cikar, tak, kilit, seri, iz: save.sus.iz, hale: save.sus.hale, al: save.sus.al };
  });
  ok('bozuk kayıt onarılır', al.onarim, JSON.stringify(al));
  ok('para yetmezse alınmaz', al.az === 'para', JSON.stringify(al));
  ok('altınla alınır ve takılır', al.aldi === 'aldi' && al.kalan === 7000 && al.al['iz-kalp'] === 1, JSON.stringify(al));
  ok('tekrar dokununca çıkar, yine dokununca takılır', al.cikar === 'cikardi' && al.tak === 'kusandi' && al.iz === 'kalp', JSON.stringify(al));
  ok('seri ödülü süs seri bitmeden kilitli', al.kilit === 'kilit', JSON.stringify(al));
  ok('seri bitince seri süsü takılır', al.seri === 'kusandi' && al.hale === 'altin', JSON.stringify(al));

  // 2) İz parçacıkları: yürüyünce çıkar, durunca çıkmaz, araçta çıkmaz
  const iz = await p.evaluate(() => {
    if (game.running) endGame(false);
    online.mode = null; startGame(); game.paused = false; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9; game.ghosts = [];
    const P = game.player, say = () => _susPar.filter((x) => x.act).length;
    for (const x of _susPar) x.act = false;
    susGuncelle(0.016);
    for (let i = 0; i < 10; i++) { P.x += 25; susGuncelle(0.016); }
    const yurur = say();
    for (const x of _susPar) x.act = false;
    for (let i = 0; i < 10; i++) susGuncelle(0.016);
    const durur = say();
    game._aracIci = true;
    for (let i = 0; i < 10; i++) { P.x -= 25; susGuncelle(0.016); }
    const arac = say();
    game._aracIci = false;
    for (let i = 0; i < 100; i++) susGuncelle(0.02);
    const soner = say();
    save.sus.iz = ''; for (let i = 0; i < 10; i++) { P.x += 25; susGuncelle(0.016); }
    const yok = say();
    save.sus.iz = 'kalp';
    const c = document.createElement('canvas').getContext('2d');
    susZeminCiz(c);
    game.paused = true;
    return { yurur, durur, arac, soner, yok };
  });
  ok('yürüyünce iz parçacığı çıkar', iz.yurur >= 8, JSON.stringify(iz));
  ok('dururken iz çıkmaz', iz.durur === 0, JSON.stringify(iz));
  ok('araçtayken iz çıkmaz', iz.arac === 0, JSON.stringify(iz));
  ok('parçacıklar söner', iz.soner === 0, JSON.stringify(iz));
  ok('iz takılı değilse çıkmaz', iz.yok === 0, JSON.stringify(iz));

  // 3) Araç boyası: doygun gövde renkleri hedef tona döner; cam/stop/kontur değişmez; boyasız eski renk
  const boya = await p.evaluate(() => {
    class R { constructor(h, s, l) { this.h = h; this.s = s; this.l = l; } clone() { return new R(this.h, this.s, this.l); } copy(o) { this.h = o.h; this.s = o.s; this.l = o.l; return this; } getHSL(t) { t.h = this.h; t.s = this.s; t.l = this.l; return t; } setHSL(h, s, l) { this.h = h; this.s = s; this.l = l; return this; } }
    const mk = (name, h, s, l) => ({ name, userData: { taban: new R(h, s, l) } });
    const M = [mk('turuncu', 0.05, 0.95, 0.5), mk('turuncu_koyu', 0.04, 0.9, 0.27), mk('mavi', 0.58, 0.9, 0.45), mk('cam', 0.53, 0.9, 0.4), mk('stop', 0.0, 0.9, 0.45), mk('gri', 0.7, 0.1, 0.27)];
    save.sus.al['boya-pembe'] = 1; save.sus.boya = 'pembe';
    susAracBoya(M);
    const pembe = M.map((m) => +m.userData.taban.h.toFixed(3));
    save.sus.boya = '';
    susAracBoya(M);
    const eski = M.map((m) => +m.userData.taban.h.toFixed(3));
    save.sus.boya = 'mor'; // alınmamış boya uygulanmaz
    susAracBoya(M);
    const alinmamis = M.map((m) => +m.userData.taban.h.toFixed(3));
    save.sus.boya = '';
    return { pembe, eski, alinmamis };
  });
  ok('doygun gövde parçaları pembe tona boyanır', boya.pembe[0] === 0.92 && boya.pembe[1] === 0.92 && boya.pembe[2] === 0.92, JSON.stringify(boya));
  ok('cam, stop ve gri değişmez', boya.pembe[3] === 0.53 && boya.pembe[4] === 0 && boya.pembe[5] === 0.7, JSON.stringify(boya));
  ok('boya çıkarılınca özgün renk döner', JSON.stringify(boya.eski) === JSON.stringify([0.05, 0.04, 0.58, 0.53, 0, 0.7]), JSON.stringify(boya));
  ok('alınmamış boya uygulanmaz', JSON.stringify(boya.alinmamis) === JSON.stringify(boya.eski), JSON.stringify(boya));

  // 4) Panel ve menü düğmesi
  await p.evaluate(() => { if (game.running) endGame(false); document.querySelectorAll('.kol-bildirim').forEach((e) => e.remove()); showScreen('screen-menu'); save.para = 25000; });
  await p.waitForTimeout(300);
  const dugme = await p.evaluate(() => { const b = document.getElementById('menu-sus'); return !!b && b.offsetParent !== null; });
  ok('menüde Süsler düğmesi görünür', dugme);
  if (SS) await p.screenshot({ path: path.join(SS, 'menu.png') });
  await p.click('#menu-sus');
  await p.waitForTimeout(200);
  const panel = await p.evaluate(() => ({ kart: document.querySelectorAll('#sus-panel .sus-kart').length, resim: document.querySelectorAll('#sus-panel .sus-kart img').length }));
  ok('panel 6 iz kartı gösterir (resimli)', panel.kart === 6 && panel.resim === 6, JSON.stringify(panel));
  if (SS) await p.screenshot({ path: path.join(SS, 'panel-iz.png') });
  await p.evaluate(() => susSekmeSec('hale'));
  await p.evaluate(() => document.querySelector('#sus-panel .sus-kart').click());
  const hale = await p.evaluate(() => ({ hale: save.sus.hale, giyili: document.querySelectorAll('#sus-panel .sus-kart.giyili').length }));
  ok('panelden hale alınır ve takılır', hale.hale === 'pembe' && hale.giyili === 1, JSON.stringify(hale));
  if (SS) await p.screenshot({ path: path.join(SS, 'panel-hale.png') });
  await p.evaluate(() => susSekmeSec('boya'));
  if (SS) await p.screenshot({ path: path.join(SS, 'panel-boya.png') });
  await p.evaluate(() => susKapat());

  // 5) Oyunda görünüm
  if (SS) {
    await p.evaluate(() => {
      online.mode = null; startGame(); game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9; game.ghosts = [];
      save.sus.iz = 'kalp'; save.sus.hale = 'pembe';
      window.__yurut = setInterval(() => { game.player.x += 3 * Math.sin(performance.now() / 400); }, 16);
    });
    await p.waitForTimeout(1500);
    await p.screenshot({ path: path.join(SS, 'oyun.png') });
    await p.evaluate(() => clearInterval(window.__yurut));
  }
  ok('avci-sus.js Math.random kullanmaz', !fs.readFileSync(path.join(WWW, 'avci-sus.js'), 'utf8').includes('Math.random'));
  ok('sayfa hatası yok', hatalar.length === 0, hatalar.join(' | '));
} finally {
  await b.close(); sunucu.close();
}
console.log(sonuclar.join('\n'));
const bas = sonuclar.filter((x) => x.startsWith('✗')).length;
console.log(bas ? `\n${bas} sınama başarısız` : `\nHepsi geçti (${sonuclar.length})`);
process.exit(bas ? 1 : 0);
