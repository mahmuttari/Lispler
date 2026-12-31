// Hayalet Avcıları KOL1: toplanabilir kartlar, seriler, seri ödülleri ve albüm ekranı (koleksiyon.js).
// Çalıştırma: node test/kol1.test.mjs   (ekran görüntüleri: KOL1_EKRAN klasörü)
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
const SS = process.env.KOL1_EKRAN || '';
if (SS) fs.mkdirSync(SS, { recursive: true });
const sonuclar = [], hatalar = [];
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
  await p.waitForFunction(() => typeof kolKartVer === 'function' && typeof save === 'object' && typeof killGhost === 'function');
  await p.evaluate(() => { window.__sifirla = (r = 12345) => { save.koleksiyon = { r }; save.para = 0; save.elmas = 0; kolKayit(); }; });

  // 1) Kayıt kurulumu ve bozuk verinin onarımı
  const onarim = await p.evaluate(() => {
    save.koleksiyon = { k: { ayicik: 2, yok: 5, kek: -1, robot: 'x' }, s: ['oyuncak', 'oyuncak', 'sahte'], r: 'bozuk', y: -3 };
    const k = kolKayit();
    return { k: k.k, s: k.s, r: Number.isFinite(k.r) && k.r > 0, y: k.y };
  });
  ok('bozuk kayıt onarılır', JSON.stringify(onarim.k) === '{"ayicik":2}' && JSON.stringify(onarim.s) === '["oyuncak"]' && onarim.r && onarim.y === 0, JSON.stringify(onarim));
  ok('36 kart, 6 seri', await p.evaluate(() => kolKartlar.length === 36 && KOL_SERILER.length === 6 && new Set(kolKartlar.map((k) => k.id)).size === 36));
  ok('seri ödülleri 5.000 … 50.000', await p.evaluate(() => KOL_SERILER[0].odul === 5000 && KOL_SERILER[5].odul === 50000 && KOL_SERILER.every((s, i, a) => i === 0 || s.odul > a[i - 1].odul)));

  // 2) Yeni kart, tekrar kart, seri tamamlama
  const ver = await p.evaluate(() => {
    __sifirla();
    const y = kolKartVer('ayicik', 100, 100);
    const t = kolKartVer('ayicik', 100, 100);
    const paraTekrar = save.para;
    let son = null;
    for (const id of ['yoyo', 'ucurtma', 'robot', 'tren']) son = kolKartVer(id);
    const paraOnce = save.para;
    son = kolKartVer('balon');
    const paraSeri = save.para - paraOnce;
    const yine = kolKartVer('balon');
    return { y, t, paraTekrar, son, paraSeri, s: save.koleksiyon.s, yine, yeniSay: save.koleksiyon.y };
  });
  ok('yeni kart albüme girer', ver.y.yeni && ver.y.altin === 0, JSON.stringify(ver.y));
  ok('tekrar kart altına döner (25 × seri sırası)', !ver.t.yeni && ver.t.altin === 25 && ver.paraTekrar === 25, JSON.stringify(ver.t));
  ok('seri tamamlanınca 5.000 altın', ver.son.seri === 'oyuncak' && ver.paraSeri === 5000 && JSON.stringify(ver.s) === '["oyuncak"]', JSON.stringify(ver));
  ok('seri ödülü bir kez verilir', ver.yine.seri === null && !ver.yine.yeni, JSON.stringify(ver.yine));
  ok('yeni görülmemiş kart sayısı', ver.yeniSay === 6, String(ver.yeniSay));

  // 3) Bütün albüm: toplam seri ödülü ve elmas
  const hepsi = await p.evaluate(() => {
    __sifirla();
    let elmasAn = 0;
    for (const k of kolKartlar) { const s = kolKartVer(k.id); if (s.hepsi) elmasAn++; }
    const para = save.para, elmas = save.elmas;
    kolKartVer('tac');
    return { para, elmas, elmasAn, s: save.koleksiyon.s.length, h: save.koleksiyon.h, elmas2: save.elmas };
  });
  ok('altı seri ödülünün toplamı 130.000 altın', hepsi.para === 130000 && hepsi.s === 6, JSON.stringify(hepsi));
  ok('bütün albüm 200 elmas, bir kez', hepsi.elmas === 200 && hepsi.elmasAn === 1 && hepsi.elmas2 === 200 && hepsi.h, JSON.stringify(hepsi));
  {
    await p.waitForTimeout(1100); const n = await p.evaluate(() => document.querySelectorAll('.kol-kutlama').length);
    ok('seri kutlaması ekranda', n >= 1, String(n));
  }

  // 4) Düşüş kuralları
  const dusus = await p.evaluate(() => {
    __sifirla(777);
    game.level = 1;
    let boss = 0; for (let i = 0; i < 2000; i++) if (kolOlum({ isBoss: true, x: 0, y: 0 }, false)) boss++;
    let baskasi = 0; for (let i = 0; i < 2000; i++) if (kolOlum({ x: 0, y: 0 }, false)) baskasi++;
    let benim = 0; const N = 20000; for (let i = 0; i < N; i++) if (kolOlum({ x: 0, y: 0 }, true)) benim++;
    let elit = 0; for (let i = 0; i < 2000; i++) if (kolOlum({ x: 0, y: 0, elit: 'kalkanli' }, true)) elit++;
    return { boss: boss / 2000, baskasi, oran: benim / N, elit: elit / 2000 };
  });
  ok('boss yarı yarıya kart bırakır (KOL3)', dusus.boss > 0.44 && dusus.boss < 0.56, JSON.stringify(dusus));
  ok('başkasının vurduğu normal hayaletten kart yok', dusus.baskasi === 0, JSON.stringify(dusus));
  ok('kendi vuruşunda kart oranı ≈ %0,5 (KOL3)', dusus.oran > 0.003 && dusus.oran < 0.0075, JSON.stringify(dusus));
  ok('elitte kart oranı ≈ %6 (KOL3)', dusus.elit > 0.04 && dusus.elit < 0.08, JSON.stringify(dusus));
  // Seri seyrekliği ve eksik kart eğilimi
  const dagilim = await p.evaluate(() => {
    __sifirla(4242);
    const say = [0, 0, 0, 0, 0, 0]; const N = 20000;
    for (let i = 0; i < N; i++) say[kolKartBul(kolKartSec()).seri]++;
    // eksik kart eğilimi: seride 5 kart varken eksik olanın çıkma oranı (yeniden çekmesiz 1/6)
    __sifirla(99); for (const id of ['ayicik', 'yoyo', 'ucurtma', 'robot', 'tren']) save.koleksiyon.k[id] = 1;
    let balon = 0, oyuncak = 0;
    for (let i = 0; i < N; i++) { const id = kolKartSec(); const k = kolKartBul(id); if (k.seri === 0) { oyuncak++; if (id === 'balon') balon++; } }
    return { pay: say.map((n) => n / N), eksik: balon / oyuncak };
  });
  ok('nadir seri seyrek düşer (hazine ≈ %5, oyuncak ≈ %30)', dagilim.pay[5] > 0.035 && dagilim.pay[5] < 0.065 && dagilim.pay[0] > 0.27 && dagilim.pay[0] < 0.33, JSON.stringify(dagilim.pay));
  ok('eksik kart daha sık çıkar (> 1/6)', dagilim.eksik > 0.35, String(dagilim.eksik));
  const belirli = await p.evaluate(() => {
    const dizi = (r) => { __sifirla(r); return Array.from({ length: 30 }, () => kolKartSec()).join(','); };
    return dizi(5) === dizi(5) && dizi(5) !== dizi(6);
  });
  ok('üreteç belirlenimli (aynı tohum aynı dizi)', belirli);

  // 5) Oyun kancası: killGhost boss → kart
  const kanca = await p.evaluate(() => {
    if (game.running) endGame(false);
    online.mode = null; startGame(); game.paused = true; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9;
    __sifirla(31); KOL.BOSS_OLAS = 1; // kanca sınaması: boss kesin kart bıraksın
    const g = { x: game.player.x + 100, y: game.player.y, r: 44, speed: 0, hp: 0, maxHp: 50, size: 80, isBoss: true };
    game.ghosts = [g];
    killGhost(g, 0);
    const say = () => Object.values(save.koleksiyon.k).reduce((a, b) => a + b, 0);
    const r = { yerde: kolYerdekiler.length, albumOnce: say() };
    // KOL2: kart yerde ışıldar; düşüş bitmeden alınmaz, sonra avcı yaklaşınca süzülüp toplanır
    const o = kolYerdekiler[0], P = game.player;
    P.x = o.x + 300; P.y = o.y; game.paused = false;
    for (let i = 0; i < 60; i++) kolGuncelle(1 / 60);
    r.uzakta = kolYerdekiler.length;
    const c = document.createElement('canvas').getContext('2d'); let ciz = null;
    try { kolYerCiz(c); ciz = true; } catch (e) { ciz = e.message; }
    r.ciz = ciz;
    P.x = o.x + 70;
    for (let i = 0; i < 60 && kolYerdekiler.length; i++) kolGuncelle(1 / 60);
    r.toplandi = kolYerdekiler.length === 0; r.albumSonra = say(); r.patlama = kolPatlamalar.length > 0;
    // yerde kalan kart oyun bitince albüme eklenir
    const g2 = { x: P.x + 400, y: P.y, r: 44, speed: 0, hp: 0, maxHp: 50, size: 80, isBoss: true };
    game.ghosts = [g2]; killGhost(g2, 0);
    r.ikinciYerde = kolYerdekiler.length;
    game.paused = true;
    endGame(false);
    r.bitince = say(); r.bitinceYerde = kolYerdekiler.length;
    return r;
  });
  ok('KOL2: boss kartı yere düşer, albüme hemen girmez', kanca.yerde === 1 && kanca.albumOnce === 0, JSON.stringify(kanca));
  ok('KOL2: uzaktayken toplanmaz', kanca.uzakta === 1, JSON.stringify(kanca));
  ok('KOL2: yerdeki kart hatasız çizilir', kanca.ciz === true, String(kanca.ciz));
  ok('KOL2: avcı yaklaşınca kart toplanır, yıldız patlaması', kanca.toplandi && kanca.albumSonra === 1 && kanca.patlama, JSON.stringify(kanca));
  ok('KOL2: oyun bitince yerde kalan kart albüme eklenir', kanca.ikinciYerde === 1 && kanca.bitince === 2 && kanca.bitinceYerde === 0, JSON.stringify(kanca));

  // 6) Albüm ekranı ve menü rozeti
  await p.waitForTimeout(1100);
  await p.evaluate(() => { document.querySelectorAll('.kol-kutlama,.kol-bildirim').forEach((e) => e.remove()); __sifirla(8); for (const id of ['ayicik', 'yoyo', 'kek', 'roket', 'tac', 'kedi', 'panda']) kolKartVer(id); kolKartVer('ayicik'); document.querySelectorAll('.kol-kutlama,.kol-bildirim').forEach((e) => e.remove()); showScreen('screen-menu'); kolRozetGuncelle(); });
  const rozet = await p.evaluate(() => { const r = document.getElementById('menu-album-rozet'); return { metin: r.textContent, gorunur: r.style.display !== 'none' }; });
  ok('menüde yeni kart rozeti', rozet.gorunur && rozet.metin === '7', JSON.stringify(rozet));
  if (SS) await p.screenshot({ path: `${SS}/menu.png` });
  await p.evaluate(() => albumAc());
  const album = await p.evaluate(() => ({
    kart: document.querySelectorAll('#kol-album .kol-kart').length, var: document.querySelectorAll('#kol-album .kol-kart.var').length,
    seri: document.querySelectorAll('#kol-album .kol-seri').length, adet: document.querySelector('#kol-album .kol-adet')?.textContent,
    rozet: document.getElementById('menu-album-rozet').style.display, y: save.koleksiyon.y,
  }));
  ok('albümde 36 yuva, 7 kart, 6 seri', album.kart === 36 && album.var === 7 && album.seri === 6, JSON.stringify(album));
  ok('tekrar kart sayısı gösterilir', album.adet === '×2', JSON.stringify(album));
  const tasma = await p.evaluate(() => { for (const id of ['kaplumbaga', 'baykus']) if (kolKartBul(id)) kolKartVer(id); albumAc();
    const bad = []; for (const sr of document.querySelectorAll('#kol-album .kol-kartlar')) { const r = sr.getBoundingClientRect();
      for (const k of sr.children) { const kr = k.getBoundingClientRect(); if (kr.right > r.right + 1) bad.push(k.textContent.trim()); } } return bad; });
  ok('KOL3: uzun adlı kart (Kaplumbağa) satırdan taşmaz', tasma.length === 0, JSON.stringify(tasma));
  ok('albüm açılınca rozet sıfırlanır', album.rozet === 'none' && album.y === 0, JSON.stringify(album));
  if (SS) await p.screenshot({ path: `${SS}/album.png` });
  await p.evaluate(() => albumKapat());
  ok('albüm kapanır', await p.evaluate(() => !document.getElementById('kol-album').classList.contains('acik')));
  if (SS) {
    await p.evaluate(() => { document.querySelectorAll('.kol-kutlama,.kol-bildirim').forEach((e) => e.remove()); save.koleksiyon.k = {}; kolKartVer('kedi'); });
    await p.waitForTimeout(700);
    await p.screenshot({ path: `${SS}/bildirim.png` });
    await p.evaluate(() => { for (const id of ['kopek', 'tilki', 'panda', 'baykus']) save.koleksiyon.k[id] = 1; save.koleksiyon.s = save.koleksiyon.s.filter((s) => s !== 'hayvan'); kolKartVer('kaplumbaga'); });
    await p.waitForTimeout(1700);
    await p.screenshot({ path: `${SS}/seri.png` });
  }
  // 7) Math.random yok; kalıcı kayıt
  const kaynak = fs.readFileSync(path.join(WWW, 'koleksiyon.js'), 'utf8');
  ok('koleksiyon.js: Math.random yok', !/Math\.random/.test(kaynak));
  ok('kayıt localStorage\'a yazılır', await p.evaluate(() => { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); return !!(s.koleksiyon && s.koleksiyon.k && s.koleksiyon.k.kedi); }));
  ok('sayfa hatası yok', hatalar.length === 0, hatalar.join(' | '));
} finally { await b.close(); sunucu.close(); }
console.log(sonuclar.join('\n'));
if (sonuclar.some((s) => s.startsWith('✗'))) process.exit(1);
