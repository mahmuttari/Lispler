// Hayalet Avcıları AVS2: süsler ve binik kule çevrimiçi arkadaşa (oyuncu kaydının "sb" alanı; avci-sus.js, kule.js).
// Çalıştırma: node test/avs2.test.mjs   (ekran görüntüleri: AVS2_EKRAN klasörü)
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
const SS = process.env.AVS2_EKRAN || '';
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
  await p.evaluate(() => {
    window.__bas = (lv) => {
      if (game.running) endGame(false);
      online.mode = null; startGame(); game.paused = true; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9;
      game.level = lv; game.ghosts = [];
      const S = kuleDurum(); for (const k of S.kuleler) k.tip = 'mitralyoz'; // KUL3
      return S;
    };
  });

  // 1) Kodlama: süs ve binik kule
  const kod = await p.evaluate(() => {
    const S = __bas(12), k = S.kuleler[0], P = game.player;
    save.sus = { iz: 'kalp', hale: 'mor', boya: '', al: { 'iz-kalp': 1, 'hale-mor': 1 } };
    const bos = susKodla();
    P.x = k.x; P.y = k.y; game.paused = false; kuleGuncelle(1 / 60); game.paused = true;
    k.aci = -1.57;
    const binik = susKodla();
    save.sus.al = {};
    const sahipsiz = susKodla();
    return { bos, binik, sahipsiz };
  });
  ok('takılı süsler kodlanır, kule yok', /^kalp\|mor\|\|\|\d+\|\d+$/.test(kod.bos), kod.bos);
  ok('binik kule sırası ve açısı kodlanır', /^kalp\|mor\|0\|-1(5[0-9]|6[0-9])\|\d+\|\d+$/.test(kod.binik), kod.binik);
  ok('satın alınmamış süs gönderilmez', kod.sahipsiz.startsWith('||'), kod.sahipsiz);

  // MZA1: öbür oyuncunun menzili ve atış aralığı ayrıştırılır (bozuk değer yok sayılır)
  const mza = await p.evaluate(() => { const r = (sb) => { const rp = {}; susUzakGeldi(rp, sb); return [rp.atisMz, rp.atisAh]; }; return [r('|||'), r('||||525|210'), r('||||99999|-5')]; });
  ok('MZA1: menzil ve atış aralığı okunur', JSON.stringify(mza) === '[[0,0],[525,210],[0,0]]', JSON.stringify(mza));
  // 2) Uzak kaydı ayrıştırma (bozuk değerler yok sayılır)
  const ayr = await p.evaluate(() => {
    const r = (sb) => { const rp = {}; susUzakGeldi(rp, sb); return [rp.susIz, rp.susHale, rp.kuleI, rp.kuleA]; };
    return { iyi: r('yildiz|altin|1|-150'), bozuk: r('xx|yy|9|abc'), sayi: r(5), uzun: r('kalp|'.repeat(20)), eski: r(undefined) };
  });
  ok('geçerli kayıt okunur', JSON.stringify(ayr.iyi) === JSON.stringify(['yildiz', 'altin', 1, -1.5]), JSON.stringify(ayr.iyi));
  ok('bilinmeyen kod ve bozuk kule yok sayılır', JSON.stringify(ayr.bozuk) === JSON.stringify(['', '', -1, 0]), JSON.stringify(ayr.bozuk));
  ok('sayı, aşırı uzun ve eski sürüm (alan yok) zararsız', [ayr.sayi, ayr.uzun, ayr.eski].every((x) => x[0] === '' && x[2] === -1));

  // 3) Arkadaşın halesi/izi çizilir, kuleyi arkadaş kullanınca namlu döner, ben binemem
  const uzak = await p.evaluate(() => {
    const S = __bas(12), k = S.kuleler[0], P = game.player;
    save.sus = { iz: '', hale: '', boya: '', al: {} };
    P.x = k.x + 300; P.y = k.y;
    online.mode = 'guest';
    const rp = { x: k.x, y: k.y, dead: false };
    susUzakGeldi(rp, 'nota|pembe|0|157');
    online.remotePlayers = { arkadas: rp };
    k.aci = 0;
    game.paused = false;
    for (let i = 0; i < 60; i++) { kuleGuncelle(1 / 60); susGuncelle(1 / 60); rp.x += i % 2 ? 1.2 : -1.2; rp.y += 0.4; }
    const parca = _susPar.filter((q) => q.act && q.tur === 'nota').length;
    let haleCizildi = false;
    const c = document.createElement('canvas').getContext('2d');
    const eski = window.gorselKutuya; window.gorselKutuya = (ctx, ad) => { if (ad === 'avs-hale-pembe') haleCizildi = true; return true; };
    susZeminCiz(c); window.gorselKutuya = eski;
    const mermi = S.mermiler.some((m) => m.act);
    P.x = k.x; P.y = k.y; kuleGuncelle(1 / 60);
    const benBinemem = !k.binik;
    game.paused = true; online.mode = null; online.remotePlayers = {};
    return { aci: k.aci, uzak: k.uzak, parca, haleCizildi, mermi, benBinemem };
  });
  ok('arkadaşın kulesi namlusunu onun açısına çevirir', Math.abs(uzak.aci - 1.57) < 0.1 && uzak.uzak, JSON.stringify(uzak));
  ok('arkadaşın kulesinde görsel atış var', uzak.mermi);
  ok('arkadaşın binik olduğu kuleye ben binemem', uzak.benBinemem);
  ok('arkadaşın izi parçacık üretir', uzak.parca > 0, String(uzak.parca));
  ok('arkadaşın halesi çizilir', uzak.haleCizildi);

  // 4) Gönderim yalnız değişince ve çevrimiçiyken
  const gon = await p.evaluate(async () => {
    const yazilan = [];
    const eski = rtdb.patch; rtdb.patch = async (yol, v) => { yazilan.push(v.sb); return true; };
    __bas(5); online.roomId = "ODA"; online.uid = "BEN";
    save.sus = { iz: 'kar', hale: '', boya: '', al: { 'iz-kar': 1 } };
    await susGonder(); await new Promise((r) => setTimeout(r, 300)); await susGonder();
    rtdb.patch = eski; online.roomId = null; online.uid = null;
    return yazilan;
  });
  ok('sb yalnız değişince bir kez yazılır', gon.length === 1 && /^kar\|\|\|\|\d+\|\d+$/.test(gon[0]), JSON.stringify(gon));
  ok('kod Math.random kullanmaz', !/Math\.random/.test(fs.readFileSync(path.join(WWW, 'avci-sus.js'), 'utf8') + fs.readFileSync(path.join(WWW, 'kule.js'), 'utf8')));
} catch (e) { ok('sınama tamamlandı', false, e.stack); } finally { await b.close(); sunucu.close(); }
ok('sayfa hatası yok', !hatalar.length, hatalar.slice(0, 3).join(' | '));
console.log(sonuclar.join('\n'));
const k = sonuclar.filter((s) => s.startsWith('✗')).length;
console.log(`\n${sonuclar.length - k}/${sonuclar.length} geçti`);
process.exit(k ? 1 : 0);
