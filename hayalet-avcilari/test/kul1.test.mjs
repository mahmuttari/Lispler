// Hayalet Avcıları KUL1: ileri bölümlerde binilen mitralyöz kulesi (kule.js).
// Çalıştırma: node test/kul1.test.mjs   (ekran görüntüleri: KUL1_EKRAN klasörü)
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
const SS = process.env.KUL1_EKRAN || '';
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
      const S = kuleDurum(); for (const k of S.kuleler) k.tip = 'mitralyoz'; // KUL3: bu sınama Mitralyöz tipini ölçer (öbür tipler kul3)
      return S;
    };
    window.__adim = (sn, dt = 1 / 60) => { game.paused = false; for (let t = 0; t < sn; t += dt) kuleGuncelle(dt); game.paused = true; };
  });

  // 1) Kule sayısı bölüme göre, yer belirlenimli ve engelsiz
  const say = await p.evaluate(() => {
    const r = {};
    for (const lv of [1, 9, 10, 24, 25, 40]) r[lv] = __bas(lv).kuleler.length;
    const a = __bas(12).kuleler.map((k) => [Math.round(k.x), Math.round(k.y)]);
    const b = __bas(12).kuleler.map((k) => [Math.round(k.x), Math.round(k.y)]);
    const engel = __bas(30).kuleler.some((k) => totemEngelli(k.x, k.y, KULE.YER));
    return { r, ayni: JSON.stringify(a) === JSON.stringify(b), engel };
  });
  ok('9. bölüme kadar kule yok', say.r[1] === 0 && say.r[9] === 0, JSON.stringify(say.r));
  ok('10. bölümden 1, 25. bölümden 2 kule', say.r[10] === 1 && say.r[24] === 1 && say.r[25] === 2 && say.r[40] === 2, JSON.stringify(say.r));
  ok('kule yeri her seferinde aynı', say.ayni, JSON.stringify(say));
  ok('kule duvar/su/lav üstünde değil', !say.engel);

  // 2) Binme, ateş, hasar
  const bin = await p.evaluate(() => {
    const S = __bas(12), k = S.kuleler[0], P = game.player;
    P.x = k.x + 200; P.y = k.y; __adim(0.1);
    const uzakBinik = k.binik;
    P.x = k.x + 10; P.y = k.y; __adim(0.05);
    const binik = k.binik;
    const g = { x: k.x + 250, y: k.y, r: 22, speed: 0, hp: 500, maxHp: 500, size: 40 };
    game.ghosts = [g];
    __adim(1);
    const hasar = 500 - g.hp, atis = k.atis;
    const uzakGh = { x: k.x + 900, y: k.y, r: 22, speed: 0, hp: 500, maxHp: 500, size: 40 };
    game.ghosts = [uzakGh]; const atis0 = k.atis; __adim(0.5);
    return { uzakBinik, binik, hasar, atis, menzilDisi: k.atis - atis0, binikFn: kuleBinik() };
  });
  ok('uzaktayken binilmez', bin.uzakBinik === false, JSON.stringify(bin));
  ok('kulenin üstüne çıkınca binilir', bin.binik && bin.binikFn, JSON.stringify(bin));
  ok('binikken hızlı ateş eder (1 sn ≥ 10 atış)', bin.atis >= 10, JSON.stringify(bin));
  ok('hayalet hasar alır', bin.hasar >= 10, JSON.stringify(bin));
  ok('menzil dışına ateş etmez', bin.menzilDisi === 0, JSON.stringify(bin));

  // 3) Zayıf hayaletler hızla ölür
  const temiz = await p.evaluate(() => {
    const S = __bas(12), k = S.kuleler[0], P = game.player;
    P.x = k.x; P.y = k.y;
    game.ghosts = [];
    // ENG1: kule engel arkasındaki hayalete ateş etmez; altı hayalet kulenin görebildiği yerlere konur
    for (let i = 0; i < 60 && game.ghosts.length < 6; i++) {
      const g = { x: k.x + 150 + (i % 6) * 30, y: k.y - 60 + (i % 6) * 20 - Math.floor(i / 6) * 15, r: 22, speed: 0, hp: 3, maxHp: 3, size: 40 };
      if (typeof kuleYolAcik !== 'function' || kuleYolAcik(k, g)) game.ghosts.push(g);
    }
    if (game.ghosts.length < 6) return 'yer yok';
    __adim(2);
    return game.ghosts.filter((g) => g.hp > 0).length;
  });
  ok('6 hayalet 2 sn içinde temizlenir', temiz === 0, String(temiz));

  // 4) Isınma, soğuma, yeniden binme
  const isi = await p.evaluate(() => {
    const S = __bas(12), k = S.kuleler[0], P = game.player;
    P.x = k.x; P.y = k.y;
    game.ghosts = [{ x: k.x + 200, y: k.y, r: 22, speed: 0, hp: 1e9, maxHp: 1e9, size: 40 }];
    __adim(KULE.SURE - 1);
    const once = { binik: k.binik, isi: k.isi };
    __adim(1.5);
    const sonra = { binik: k.binik, bekle: k.bekle };
    __adim(3);
    const beklerken = k.binik;
    __adim(KULE.BEKLEME);
    return { once, sonra, beklerken, yeniden: k.binik, isi: k.isi };
  });
  ok('ısınmadan önce ateş sürer', isi.once.binik && isi.once.isi > 0.8, JSON.stringify(isi));
  ok('ısınınca avcı iner, soğuma başlar', !isi.sonra.binik && isi.sonra.bekle > 20, JSON.stringify(isi));
  ok('soğurken yeniden binilmez', isi.beklerken === false, JSON.stringify(isi));
  ok('soğuyunca yeniden binilir', isi.yeniden === true && isi.isi < 0.5, JSON.stringify(isi));

  // 5) Boss tavanı ve inme
  const boss = await p.evaluate(() => {
    const S = __bas(12), k = S.kuleler[0], P = game.player;
    P.x = k.x; P.y = k.y;
    const b = { x: k.x + 200, y: k.y, r: 44, speed: 0, hp: 1000, maxHp: 1000, size: 80, isBoss: true };
    game.ghosts = [b];
    __adim(5);
    const oran = (1000 - b.hp) / 1000;
    P.x = k.x + 300; __adim(0.1);
    const indi = !k.binik;
    __adim(3);
    return { oran, indi, isi: k.isi };
  });
  ok('boss hasarı binişte en çok %8', boss.oran > 0.05 && boss.oran <= 0.08 + 1e-6, JSON.stringify(boss));
  ok('uzaklaşınca avcı iner', boss.indi, JSON.stringify(boss));
  ok('inince ısı yavaşça düşer', boss.isi < 0.6, JSON.stringify(boss));

  // 6) Bölüm değişince kule yeniden kurulur; çizim hata vermez
  const cizim = await p.evaluate(async () => {
    const S = __bas(12), k = S.kuleler[0], P = game.player;
    P.x = k.x; P.y = k.y;
    game.ghosts = [{ x: k.x + 180, y: k.y - 90, r: 22, speed: 0, hp: 1e6, maxHp: 1e6, size: 40 }];
    __adim(0.5);
    const c = document.createElement('canvas').getContext('2d');
    kuleZeminCiz(c); kuleUstCiz(c);
    game.level = 5; const yok = kuleDurum().kuleler.length;
    game.level = 12; kuleDurum();
    return { yok, resim: ['kule-taban', 'kule-namlu', 'kule-mermi', 'kule-simge'].every((x) => typeof GORSEL_LISTESI === 'object' && GORSEL_LISTESI[x]) };
  });
  ok('bölüm değişince kuleler yeniden kurulur', cizim.yok === 0, JSON.stringify(cizim));
  ok('kule resimleri listede', cizim.resim, JSON.stringify(cizim));

  // 7) Ekran görüntüsü: kule, binik avcı ve hayaletler
  if (SS) {
    await p.evaluate(() => {
      const S = __bas(12), k = S.kuleler[0], P = game.player;
      P.x = k.x; P.y = k.y + 4;
      game.ghosts = [];
      for (let i = 0; i < 4; i++) game.ghosts.push({ x: k.x + 120 + i * 40, y: k.y - 160 + i * 50, r: 22, speed: 0, hp: 1e6, maxHp: 1e6, size: 40, type: 'normal' });
      __adim(1.2);
      game.paused = false;
    });
    await p.waitForTimeout(400);
    await p.evaluate(() => { game.paused = true; });
    await p.screenshot({ path: path.join(SS, 'kule-binik.png') });
    await p.evaluate(() => { const k = kuleDurum().kuleler[0]; game.player.x = k.x - 160; game.ghosts = []; k.binik = false; k.bekle = 0; k.isi = 0; game.paused = false; });
    await p.waitForTimeout(500);
    await p.screenshot({ path: path.join(SS, 'kule-bos.png') });
  }
  ok('kule.js Math.random kullanmaz', !fs.readFileSync(path.join(WWW, 'kule.js'), 'utf8').includes('Math.random'));
  ok('sayfa hatası yok', hatalar.length === 0, hatalar.join(' | '));
} finally {
  await b.close(); sunucu.close();
}
console.log(sonuclar.join('\n'));
const bas = sonuclar.filter((x) => x.startsWith('✗')).length;
console.log(bas ? `\n${bas} sınama başarısız` : `\nHepsi geçti (${sonuclar.length})`);
process.exit(bas ? 1 : 0);
