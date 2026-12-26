// Hayalet Avcıları GOR1: tek kişilik günlük görevler ve çevrimiçi takım görevleri (gorevler.js).
// Çalıştırma: node test/gor1.test.mjs   (ekran görüntüleri: GOR1_EKRAN klasörü)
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
const SS = process.env.GOR1_EKRAN || '';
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
  await p.waitForFunction(() => typeof gorevOlay === 'function' && typeof save === 'object' && typeof killGhost === 'function');
  await p.evaluate(() => { window.__sifirla = () => { save.gorev = {}; save.para = 0; save.elmas = 0; gorKayit(); }; });

  // 1) Günün görevleri: 3 farklı tür, tarihten belirlenimli
  const gun = await p.evaluate(() => {
    const a = gorGunGorevleri('2026-12-19'), a2 = gorGunGorevleri('2026-12-19'), c = gorGunGorevleri('2026-12-20');
    const turler = new Set();
    for (let i = 0; i < 60; i++) { const d = new Date(2026, 0, 1 + i); gorGunGorevleri(gorGun(d)).forEach((x) => turler.add(x.id)); }
    return { a, ayni: JSON.stringify(a) === JSON.stringify(a2), farkli: JSON.stringify(a) !== JSON.stringify(c), tek: new Set(a.map((x) => x.id)).size, turler: turler.size };
  });
  ok('her gün 3 farklı görev', gun.a.length === 3 && gun.tek === 3, JSON.stringify(gun.a));
  ok('aynı gün aynı görevler, başka gün başka', gun.ayni && gun.farkli, JSON.stringify(gun));
  ok('60 günde bütün görev türleri çıkar', gun.turler === 6, String(gun.turler));

  // 2) İlerleme, ödül alma ve üçünü bitirme ek elması
  const al = await p.evaluate(() => {
    __sifirla();
    const g = save.gorev, liste = gorGunGorevleri(g.gun);
    const erken = gorevAl(0);
    for (const x of liste) gorevOlay(x.id, x.n);
    const para0 = save.para;
    const a0 = gorevAl(0), tekrar = gorevAl(0);
    const para1 = save.para;
    gorevAl(1); gorevAl(2);
    return { erken, a0, tekrar, odul0: para1 - para0, beklenen: liste[0].odul, toplam: save.para, beklenenToplam: liste.reduce((a, x) => a + x.odul, 0), elmas: save.elmas, b: g.b };
  });
  ok('bitmeyen görevin ödülü alınmaz', al.erken === false, JSON.stringify(al));
  ok('bitince ödül bir kez alınır', al.a0 === true && al.tekrar === false && al.odul0 === al.beklenen, JSON.stringify(al));
  ok('üç görev alınınca +5 elmas', al.toplam === al.beklenenToplam && al.elmas === 5 && al.b, JSON.stringify(al));
  const yeniGun = await p.evaluate(() => { save.gorev.gun = '2000-01-01'; const g = gorKayit(); return { i: Object.keys(g.i).length, al: Object.keys(g.al).length, b: g.b }; });
  ok('yeni günde görevler sıfırlanır', yeniGun.i === 0 && yeniGun.al === 0 && !yeniGun.b, JSON.stringify(yeniGun));

  // 3) Oyun içi kancalar: yoklama (yakala, bölüm), killGhost (boss, elit), kart
  const kanca = await p.evaluate(() => {
    __sifirla();
    if (game.running) endGame(false);
    online.mode = null; startGame(); game.paused = true; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9;
    gorYokla();
    game.totalCaught += 7; game.level += 2; gorYokla();
    const boss = { x: game.player.x + 100, y: game.player.y, r: 44, speed: 0, hp: 0, maxHp: 50, size: 80, isBoss: true };
    game.ghosts = [boss]; killGhost(boss, 0);
    const elit = { x: game.player.x + 100, y: game.player.y, r: 22, speed: 0, hp: 0, maxHp: 5, size: 40, elit: 'kalkanli' };
    game.ghosts = [elit]; killGhost(elit, 0);
    kolKartVer('ayicik');
    gorYokla();
    const i = { ...save.gorev.i };
    endGame(false);
    return i;
  });
  ok('yakalanan hayalet sayılır', kanca.yakala >= 7, JSON.stringify(kanca));
  ok('geçilen bölüm sayılır', kanca.bolum === 2, JSON.stringify(kanca));
  ok('boss ve elit sayılır', kanca.boss === 1 && kanca.elit === 1, JSON.stringify(kanca));
  ok('bulunan kart sayılır', kanca.kart >= 1, JSON.stringify(kanca));

  // 4) Takım görevi: çevrimiçi, 2 avcı → hedef 100; uzak avcının eski sayısı taban; tamamlanınca ödül ve "takim" görevi
  const takim = await p.evaluate(() => {
    __sifirla();
    if (game.running) endGame(false);
    online.mode = null; startGame(); game.paused = true; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9;
    gorYokla(); // yeni oyun algılandı
    online.mode = 'host'; online.roomId = 'TEST1';
    gorevUzakAv('u2', 30); // önceki oyundan kalan sayı: taban
    gorYokla();
    const hedef = gorTakim.hedef;
    gorevUzakAv('u2', 0); // uzak avcı yeni oyuna başladı (sayı düştü)
    gorevUzakAv('u2', 40); game.totalCaught += 30; gorYokla();
    const yari = { n: gorTakimToplam(), yari: gorTakim.yari, bitti: gorTakim.bitti };
    const para0 = save.para;
    gorevUzakAv('u2', 60); game.totalCaught += 20; gorYokla();
    const sonra = { n: gorTakimToplam(), bitti: gorTakim.bitti, para: save.para - para0, takim: save.gorev.i.takim || 0, tk: save.gorev.tk };
    const boss = { x: game.player.x + 100, y: game.player.y, r: 44, speed: 0, hp: 0, maxHp: 50, size: 80, isBoss: true };
    const para1 = save.para;
    game.ghosts = [boss]; killGhost(boss, 0);
    const bossOdul = save.para - para1;
    online.mode = null; online.roomId = null;
    endGame(false);
    return { hedef, yari, sonra, bossOdul };
  });
  ok('takım hedefi 50 × avcı sayısı', takim.hedef === 100, JSON.stringify(takim));
  ok('yarıda bildirim, bitmedi', takim.yari.n === 70 && takim.yari.yari && !takim.yari.bitti, JSON.stringify(takim.yari));
  ok('takım görevi tamamlanınca 1000 altın ve görev ilerlemesi', takim.sonra.bitti && takim.sonra.para >= 1000 && takim.sonra.takim >= 1 && takim.sonra.tk >= 1, JSON.stringify(takim.sonra));
  ok('takım bossu: odada boss yenilince 500 altın (ve kart/görev)', takim.bossOdul >= 500, JSON.stringify(takim));
  const tekBasina = await p.evaluate(() => {
    __sifirla();
    if (game.running) endGame(false);
    online.mode = null; startGame(); game.paused = true; gorYokla();
    online.mode = 'host'; online.roomId = 'TEST2'; game.totalCaught += 200; gorYokla();
    const r = { hedef: gorTakim.hedef, bitti: gorTakim.bitti };
    online.mode = null; online.roomId = null; endGame(false);
    return r;
  });
  ok('tek avcıyla takım görevi yok', tekBasina.hedef === 0 && !tekBasina.bitti, JSON.stringify(tekBasina));

  // 5) Panel ve menü rozeti
  await p.evaluate(() => { __sifirla(); const l = gorGunGorevleri(save.gorev.gun); gorevOlay(l[0].id, l[0].n); gorevOlay(l[1].id, 1); showScreen('screen-menu'); gorRozetGuncelle(); });
  const rozet = await p.evaluate(() => { const r = document.getElementById('menu-gorev-rozet'); return { m: r.textContent, g: r.style.display !== 'none' }; });
  ok('menüde alınacak ödül rozeti', rozet.g && rozet.m === '1', JSON.stringify(rozet));
  if (SS) await p.screenshot({ path: `${SS}/menu.png` });
  await p.evaluate(() => gorevlerAc());
  const panel = await p.evaluate(() => ({ satir: document.querySelectorAll('#gorev-panel .gorev-satir:not(.seri-satir)').length, al: document.querySelectorAll('#gorev-panel .gorev-al').length }));
  ok('panelde 3 günlük + 2 takım görevi, 1 "Al" düğmesi', panel.satir === 5 && panel.al === 1, JSON.stringify(panel));
  if (SS) await p.screenshot({ path: `${SS}/panel.png` });
  await p.click('#gorev-panel .gorev-al', { force: true });
  const sonra = await p.evaluate(() => ({ al: document.querySelectorAll('#gorev-panel .gorev-al').length, tik: document.querySelectorAll('#gorev-panel .gorev-tik').length, rozet: document.getElementById('menu-gorev-rozet').style.display }));
  ok('"Al"a dokununca ödül alınır, panel yenilenir', sonra.al === 0 && sonra.tik === 1 && sonra.rozet === 'none', JSON.stringify(sonra));
  await p.evaluate(() => gorevlerKapat());
  ok('panel kapanır', await p.evaluate(() => !document.getElementById('gorev-panel').classList.contains('acik')));
  const kaynak = fs.readFileSync(path.join(WWW, 'gorevler.js'), 'utf8');
  ok('gorevler.js: Math.random yok', !/Math\.random/.test(kaynak));
  ok('sayfa hatası yok', hatalar.length === 0, hatalar.join(' | '));
} finally { await b.close(); sunucu.close(); }
console.log(sonuclar.join('\n'));
if (sonuclar.some((s) => s.startsWith('✗'))) process.exit(1);
