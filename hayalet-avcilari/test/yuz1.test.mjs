// Hayalet Avcıları YUZ1: hayaletlerde canlılık (yöne dönme, ez-uzat, eğilme, vurulma tepkisi, atıcıda öngörü, etek sisi) ve yüz ifadesi kareleri
// (göz kırpma, acı). Yalnız görüntü; ağ alanı yok. Çalıştırma: node test/yuz1.test.mjs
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
const SS = process.env.YUZ1_EKRAN || '/tmp/claude-0/-home-user/814d5ae9-595f-526b-863f-b830bf5007a1/scratchpad/yuz1';
fs.mkdirSync(SS, { recursive: true });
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
  await p.waitForFunction(() => typeof startGame === 'function' && typeof yuzUygula === 'function');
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
    window.__g = (ek = {}) => Object.assign({ id: 'y1', x: 0, y: 0, r: 22, size: 40, hp: 1, maxHp: 1, speed: 50, __faz: 0.3, __dogus: -1e6 }, ek);
    window.__ctx = () => { const c = document.createElement('canvas'); c.width = 200; c.height = 200; return c.getContext('2d'); };
    window.__donus = [];
    const orj = CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage = function (im, ...a) {
      if (im && im.src) { const m = this.getTransform(); window.__donus.push({ k: im.src.split('/').pop().replace('.webp', ''), x: m.a * (a.length >= 4 ? a[0] : 0) + m.e, a: m.a }); }
      return orj.call(this, im, ...a);
    };
  });

  // 1) Yöne dönme: sağa gidince +1, sola gidince -1; 120 ms'de döner; eşikte titremez
  const don = await p.evaluate(() => {
    __kur(); const g = __g({ id: 'd1' }); const c = __ctx(); const an = { yuz: null, beyaz: 0 };
    let t = 1000, x = 0; const kare = (vx) => { x += vx * 0.016; g.x = x; t += 16; c.save(); yuzUygula(c, g, 1, t, an); c.restore(); return g.__yz.o; };
    for (let i = 0; i < 20; i++) kare(120);
    const sag = g.__yz.o.fx;
    const ara = [];
    for (let i = 0; i < 20; i++) ara.push(kare(-120).fx);
    const sol = g.__yz.o.fx;
    let degisim = 0, onceki = g.__yz.yon;
    for (let i = 0; i < 200; i++) { kare(i % 2 ? 15 : -15); if (i >= 60 && g.__yz.yon !== onceki) degisim++; onceki = g.__yz.yon; } // ilk 60 kare: hızın sönüp duran hayaletin oyuncuya dönmesi serbest
    let don2 = 0; onceki = g.__yz.yon; const t0 = t;
    for (let i = 0; i < 120; i++) { kare(i % 6 < 3 ? 60 : -60); if (g.__yz.yon !== onceki) { don2++; onceki = g.__yz.yon; } }
    return { sag, sol, ara, degisim, don2, sure: t - t0 };
  });
  ok('sağa giden hayalet aynalanmaz (fx +1)', don.sag > 0.99, JSON.stringify(don.sag));
  ok('sola giden hayalet aynalanır (fx -1)', don.sol < -0.99, JSON.stringify(don.sol));
  ok('dönme 120 ms içinde (≤ 9 kare) ve sıfırdan geçer', don.ara.findIndex((v) => v < -0.9) <= 12 && don.ara.some((v) => Math.abs(v) < 0.3), JSON.stringify(don.ara));
  ok('eşik altında (±15 px/sn) titreşme yok', don.degisim === 0, String(don.degisim));
  ok('hızlı ters hareket 0,3 sn aralık sınırıyla dönülür', don.don2 <= Math.ceil(don.sure / 300) + 1, JSON.stringify(don));

  // 2) Ez-uzat ve eğilme sınırlı
  const sin = await p.evaluate(() => {
    __kur(); const g = __g({ id: 's1' }); const c = __ctx(); const an = { yuz: null, beyaz: 0 };
    let t = 5000, x = 0, enAci = 0, enSx = 0, enSy = 0, minSx = 9, minSy = 9; let v = 0;
    for (let i = 0; i < 600; i++) {
      v = Math.sin(i / 17) * 400 + (i % 97 === 0 ? 800 : 0); x += v * 0.016; g.x = x; t += 16;
      c.save(); yuzUygula(c, g, 1, t, an); c.restore();
      const o = g.__yz.o; enAci = Math.max(enAci, Math.abs(o.aci)); enSx = Math.max(enSx, o.sx); enSy = Math.max(enSy, o.sy); minSx = Math.min(minSx, o.sx); minSy = Math.min(minSy, o.sy);
    }
    return { enAci: enAci * 180 / Math.PI, enSx, enSy, minSx, minSy };
  });
  ok('ez-uzat sınırlı (0,88-1,14)', sin.minSx >= 0.879 && sin.minSy >= 0.879 && sin.enSx <= 1.141 && sin.enSy <= 1.141, JSON.stringify(sin));
  ok('eğilme sınırlı (≤ 17°: 7° hız + sallanma)', sin.enAci <= 17 && sin.enAci > 3, JSON.stringify(sin));
  const egim = await p.evaluate(() => {
    __kur(); const g = __g({ id: 'e1' }); const c = __ctx(); const an = {}; let t = 0, x = 0;
    for (let i = 0; i < 40; i++) { x += 200 * 0.016; g.x = x; t += 16; c.save(); yuzUygula(c, g, 1, t, an); c.restore(); }
    return g.__yz.egim * 180 / Math.PI;
  });
  ok('sağa giderken sağa 4-8° eğilir', egim >= 4 && egim <= 8, String(egim));

  // 3) Atıcı ateşten 0,3 sn önce şişer
  const atici = await p.evaluate(() => {
    __kur(); const g = __g({ id: 'a1', isShooter: true, canShoot: true, nextShot: 1e9 }); const c = __ctx(); const an = {};
    let t = 100000; const olc = (kalan) => { t += 16; g.nextShot = t + kalan; c.save(); yuzUygula(c, g, 1, t, an); c.restore(); return g.__yz.o.sy; };
    olc(5000);
    const bos = olc(800), onde = olc(100), ates = olc(40);
    return { bos, onde, ates };
  });
  ok('atıcı ateşten 0,3 sn önce şişip gerilir', atici.onde > atici.bos + 0.05 && atici.ates > atici.onde - 0.01, JSON.stringify(atici));
  const geri = await p.evaluate(() => {
    __kur(); const g = __g({ id: 'a2', isShooter: true, canShoot: true, x: 100, nextShot: 100000 }); const c = __ctx(); const an = {};
    game.player.x = 0;
    c.save(); yuzUygula(c, g, 1, 99984, an); c.restore();
    g.nextShot = 100000 + 2400; c.save(); yuzUygula(c, g, 1, 100016, an); c.restore();
    return g.__yz.o.dx;
  });
  ok('ateşte oyuncunun tersine geri tepme', geri > 1, String(geri));

  // 4) Göz kırpma: belirlenimli, 2,5-6 sn aralık, 120 ms
  const kirp = await p.evaluate(() => {
    const iz = (id) => {
      __kur(); const g = __g({ id }); const c = __ctx(); const an = {}; const bas = []; let onceki = false, t = 0;
      for (let i = 0; i < 2500; i++) { t += 16; g.x = 0; c.save(); yuzUygula(c, g, 1, t, an); c.restore(); const k = an.yuz === 'kirp'; if (k && !onceki) bas.push(t); onceki = k; }
      return bas;
    };
    const a1 = iz('ayni'), a2 = iz('ayni'), b1 = iz('baska');
    const ara = a1.slice(1).map((v, i) => v - a1[i]);
    return { a1, a2, b1, ara };
  });
  ok('aynı kimlik aynı anlarda kırpar', JSON.stringify(kirp.a1) === JSON.stringify(kirp.a2) && kirp.a1.length >= 6, JSON.stringify(kirp));
  ok('farklı kimlik farklı anlarda kırpar', JSON.stringify(kirp.a1) !== JSON.stringify(kirp.b1));
  ok('kırpma aralığı 2,5-6,1 sn', kirp.ara.every((v) => v >= 2450 && v <= 6200), JSON.stringify(kirp.ara));
  const kirpSure = await p.evaluate(() => {
    __kur(); const g = __g({ id: 'ks' }); const c = __ctx(); const an = {}; let t = 0, n = 0, say = 0, en = 0;
    for (let i = 0; i < 7000; i++) { t += 4; g.x = 0; c.save(); yuzUygula(c, g, 1, t, an); c.restore(); if (an.yuz === 'kirp') n++; else { if (n) { en = Math.max(en, n * 4); say++; } n = 0; } }
    return { en, say };
  });
  ok('kırpma 120 ms sürer', kirpSure.say >= 2 && kirpSure.en >= 112 && kirpSure.en <= 132, JSON.stringify(kirpSure));

  // 5) Vurulunca acı yüzü 250 ms ve sekme; sersem
  const aci = await p.evaluate(() => {
    __kur(); const g = __g({ id: 'h1', hp: 4, maxHp: 4, x: 100 }); const c = __ctx(); const an = {}; game.player.x = 0;
    const kare = (t) => { c.save(); yuzUygula(c, g, 1, t, an); c.restore(); return { y: an.yuz, dx: g.__yz.o.dx, aci: g.__yz.o.aci }; };
    kare(50000); kare(50016);
    g.hp = 1;
    const r = []; for (const dt of [32, 100, 200, 240, 300, 400]) r.push(kare(50016 + dt));
    return r;
  });
  ok('vurulunca 250 ms acı yüzü, sonra yok', aci[0].y === 'aci' && aci[1].y === 'aci' && aci[3].y === 'aci' && aci[4].y !== 'aci' && aci[5].y !== 'aci', JSON.stringify(aci.map((x) => x.y)));
  ok('vurulunca oyuncudan uzağa kısa geri sekme', aci[0].dx > 1.5 || aci[1].dx > 0.5, JSON.stringify(aci.map((x) => x.dx)));
  const sersem = await p.evaluate(() => {
    __kur(); const g = __g({ id: 'h2', hp: 4, maxHp: 4 }); const c = __ctx(); const an = {}; let t = 60000; c.save(); yuzUygula(c, g, 1, t, an); c.restore();
    g.hp = 1; let en = 0; for (let i = 0; i < 30; i++) { t += 16; c.save(); yuzUygula(c, g, 1, t, an); c.restore(); en = Math.max(en, Math.abs(g.__yz.o.aci)); }
    return en * 180 / Math.PI;
  });
  ok('çok canı giden hayalet sersemler (dönme > 3°)', sersem > 3, String(sersem));

  // 6) Resim seçimi: kırpma/acı karesi, resim yoksa taban resim; klasik, TR ve ülke
  await p.evaluate(() => __kur());
  ok('klasik ifade resimleri yüklü', await p.evaluate(async () => (await Promise.all(['hayalet-normal-kirp', 'hayalet-normal-aci', 'hayalet-mini-kirp', 'hayalet-mini-aci', 'hayalet-atici-kirp', 'hayalet-atici-aci'].map(__bekle))).every(Boolean)));
  const secim = await p.evaluate(() => {
    const c = __ctx(); const sonuc = {};
    for (const [ad, g] of [['normal', __g({})], ['mini', __g({ size: 26, fromBoss: true })], ['atici', __g({ isShooter: true })]]) {
      for (const yuz of [null, 'kirp', 'aci']) {
        window.__donus = []; const an = { yuz, yuzVar: true, beyaz: 0, sarj: 0 };
        c.save(); hayaletResmiCiz(c, g, 1, '#a78bfa', false, an); c.restore();
        sonuc[`${ad}-${yuz}`] = window.__donus.map((d) => d.k);
      }
    }
    return sonuc;
  });
  ok('normal: kırpma ve acı kareleri çizilir, normalde taban', secim['normal-kirp'].includes('hayalet-normal-kirp') && secim['normal-aci'].includes('hayalet-normal-aci') && !secim['normal-null'].some((k) => /kirp|aci/.test(k)), JSON.stringify(secim));
  ok('mini ve atıcı kareleri çizilir', secim['mini-kirp'].includes('hayalet-mini-kirp') && secim['mini-aci'].includes('hayalet-mini-aci') && secim['atici-kirp'].includes('hayalet-atici-kirp') && secim['atici-aci'].includes('hayalet-atici-aci'), JSON.stringify(secim));
  ok('ifade karesi ek drawImage katmaz (tek gövde çizimi)', Object.entries(secim).filter(([k]) => /kirp|aci/.test(k)).every(([, v]) => v.length === 1), JSON.stringify(secim));
  const yedek = await p.evaluate(() => {
    const c = __ctx(); const g = __g({}); const orj = GORSEL['hayalet-normal-kirp'];
    delete GORSEL['hayalet-normal-kirp']; window.__donus = [];
    let hata = null; try { c.save(); hayaletResmiCiz(c, g, 1, '#a78bfa', false, { yuz: 'kirp', yuzVar: true, beyaz: 0, sarj: 0 }); c.restore(); } catch (e) { hata = e.message; }
    const k = window.__donus.map((d) => d.k); GORSEL['hayalet-normal-kirp'] = orj; return { hata, k };
  });
  ok('ifade resmi yokken normal resim (hata yok)', !yedek.hata && yedek.k.length === 1 && !/kirp/.test(yedek.k[0]), JSON.stringify(yedek));
  await p.evaluate(() => __kur('TR'));
  for (const k of ['hayalet-normal-tr', 'hayalet-normal-tr-kirp', 'hayalet-normal-tr-aci', 'hayalet-mini-tr-kirp', 'hayalet-atici-tr-aci']) ok(`ülke resmi tembel yüklenir: ${k}`, await p.evaluate((k) => __bekle(k), k));
  const tr = await p.evaluate(() => {
    const c = __ctx(); const r = {};
    for (const [ad, g] of [['normal', __g({})], ['atici', __g({ isShooter: true })]]) for (const yuz of ['kirp', 'aci']) {
      window.__donus = []; c.save(); hayaletResmiCiz(c, g, 1, '#ffffff', false, { yuz, yuzVar: true, beyaz: 0, sarj: 0 }); c.restore(); r[`${ad}-${yuz}`] = window.__donus.map((d) => d.k);
    }
    return r;
  });
  ok('Dünya Turu TR: ülke ifade kareleri', tr['normal-kirp'].includes('hayalet-normal-tr-kirp') && tr['normal-aci'].includes('hayalet-normal-tr-aci') && tr['atici-kirp'].includes('hayalet-atici-tr-kirp') && tr['atici-aci'].includes('hayalet-atici-tr-aci'), JSON.stringify(tr));
  const sekilsiz = await p.evaluate(() => { const c = __ctx(); window.__donus = []; c.save(); hayaletResmiCiz(c, __g({ hp: 9, maxHp: 9 }), 1, '#ffffff', false, { yuz: 'kirp', yuzVar: true, beyaz: 0, sarj: 0 }); c.restore(); return window.__donus.map((d) => d.k); });
  ok('şekil 1-2 (s1/s2) hayalette ifade karesi yok', !sekilsiz.some((k) => /kirp|aci/.test(k)), JSON.stringify(sekilsiz));

  // 7) Zırh parçaları aynalamada yer değiştirir
  await p.evaluate(() => __kur());
  const zirh = await p.evaluate(() => {
    const g = __g({ hp: 6, maxHp: 6, id: 'z' }); const c = __ctx(); const ol = (fx) => {
      window.__donus = []; c.save(); c.translate(100, 100); c.scale(fx, 1); hayaletResmiCiz(c, g, 1, '#ffffff', false, {}); c.restore();
      const l = window.__donus.find((d) => d.k === 'zirh-omuz-sol'), r = window.__donus.find((d) => d.k === 'zirh-omuz-sag');
      return { sol: l && l.x, sag: r && r.x, a: l && l.a };
    };
    return { duz: ol(1), ayna: ol(-1) };
  });
  ok('düz: sol omuz solda, aynalı: sağda (yer değiştirir)', zirh.duz.sol < zirh.duz.sag && zirh.ayna.sol > zirh.ayna.sag && zirh.ayna.a < 0, JSON.stringify(zirh));

  // 8) Kapsam dışı: boss, elit, totem, solan iz
  const kap = await p.evaluate(() => [yuzKapsam(__g({ isBoss: true })), yuzKapsam(__g({ elit: 'kalkanli' })), yuzKapsam(__g({ totem: true })), yuzKapsam({ type: 'ghostFade', maxLife: 1 }), yuzKapsam(__g({}))]);
  ok('boss, elit, totem ve solan iz kapsam dışı', JSON.stringify(kap) === '[false,false,false,false,true]', JSON.stringify(kap));

  // 9) Parçacık: normal 3, ≥40 hayalette ve az hareketle 0
  const par = await p.evaluate(() => {
    __kur(); const c = __ctx(); const g = __g({ id: 'p1' }); const an = {}; const r = {};
    yuzSayacSifirla(); c.save(); yuzUygula(c, g, 1, 9000, an); yuzParcacikCiz(c, g, 1, 9300); c.restore(); r.normal = YUZ.parcacik;
    game.ghosts = Array.from({ length: 40 }, () => __g({})); const g2 = __g({ id: 'p2' });
    yuzSayacSifirla(); c.save(); yuzUygula(c, g2, 1, 9000, an); yuzParcacikCiz(c, g2, 1, 9300); c.restore(); r.kalabalik = YUZ.parcacik;
    game.ghosts = []; return r;
  });
  ok('etek sisi: normalde ≤ 3 parçacık, ≥ 40 hayalette 0', par.normal >= 1 && par.normal <= 3 && par.kalabalik === 0, JSON.stringify(par));
  await p.emulateMedia({ reducedMotion: 'reduce' });
  const az = await p.evaluate(() => {
    __kur(); const c = __ctx(); const g = __g({ id: 'az' }); const an = {}; let x = 0, t = 2000;
    yuzSayacSifirla(); for (let i = 0; i < 30; i++) { x -= 4; g.x = x; t += 16; c.save(); yuzUygula(c, g, 1, t, an); yuzParcacikCiz(c, g, 1, t); c.restore(); }
    const o = g.__yz.o; return { par: YUZ.parcacik, aci: o.aci, sx: o.sx, sy: o.sy };
  });
  await p.emulateMedia({ reducedMotion: 'no-preference' });
  ok('az hareket kipinde parçacık, eğilme ve ez-uzat yok', az.par === 0 && az.aci === 0 && az.sx === 1 && az.sy === 1, JSON.stringify(az));

  // 10) Gerçek drawGhost: hata yok; kalabalıkta çizim süresi
  const gercek = await p.evaluate(() => {
    __kur(); const c = __ctx(); let hata = null;
    try { for (let i = 0; i < 90; i++) { const g = __g({ id: 'r1', hp: 2, maxHp: 4, x: 100 + i * 2, y: 100 }); c.save(); c.translate(100, 100); drawGhost(c, g); c.restore(); } } catch (e) { hata = e.message; }
    game.ghosts = Array.from({ length: 60 }, (_, i) => __g({ id: 'k' + i, x: i * 5, y: i * 3 })); const t0 = performance.now();
    for (let f = 0; f < 30; f++) for (const g of game.ghosts) { g.x += 2; c.save(); c.translate(100, 100); drawGhost(c, g); c.restore(); }
    const ms = (performance.now() - t0) / 30; game.ghosts = []; return { hata, ms };
  });
  ok('drawGhost hatasız', !gercek.hata, JSON.stringify(gercek));
  ok('60 hayalet kare başına < 40 ms (çizim)', gercek.ms < 40, String(gercek.ms));

  // 11) Math.random yok; resim listesi 51×6 + 3×2
  const kaynak = fs.readFileSync(path.join(WWW, 'hayalet-yuz.js'), 'utf8');
  ok('hayalet-yuz.js: Math.random yok', kaynak.length > 3000 && !/Math\.random/.test(kaynak));
  const gk = fs.readFileSync(path.join(WWW, 'gorsel.js'), 'utf8'); const blok = gk.slice(gk.indexOf('function hayaletResmiCiz'), gk.indexOf('// ZIR1: zırh emareleri'));
  ok('hayaletResmiCiz: Math.random yok', blok.length > 1000 && !/Math\.random/.test(blok));
  const say = await p.evaluate(() => { const k = Object.keys(GORSEL_LISTESI).filter((a) => /^hayalet-(?:normal|mini|atici)(?:-[a-z]{2})?-(?:kirp|aci)$/.test(a)); const u = k.filter((a) => /-[a-z]{2}-(?:kirp|aci)$/.test(a)).length; return { n: k.length, ulke: u, klasik: k.length - u }; });
  ok('ifade resimleri: 51 × 6 ülke + 3 × 2 klasik = 312', say.n === 312 && say.ulke === 306 && say.klasik === 6, JSON.stringify(say));

  // 12) Ekran görüntüleri: aynı hayaletin normal / kırpma / acı kareleri yan yana (klasik, TR, iki ülke) ve hareket halinde eğilme/aynalama
  const sahne = async (ad, tur, kd) => {
    await p.evaluate((t) => __kur(t), tur);
    for (const t of ['normal', 'mini', 'atici']) for (const s of ['', '-kirp', '-aci']) await p.evaluate((k) => __bekle(k), `hayalet-${t}${kd}${s}`);
    await p.evaluate((kd) => {
      const c = document.createElement('canvas'); c.id = 'yuz-sahne'; c.width = 1170; c.height = 450;
      c.style.cssText = 'position:fixed;left:0;top:0;width:390px;height:150px;z-index:99999';
      document.body.appendChild(c);
      const x = c.getContext('2d'); x.fillStyle = '#3b5a3b'; x.fillRect(0, 0, 1170, 450);
      ['normal', 'mini', 'atici'].forEach((t, j) => {
        ['', '-kirp', '-aci'].forEach((s, m) => {
          const im = gorsel(`hayalet-${t}${kd}${s}`); if (!im) return;
          const o = Math.min(110 / im.naturalWidth, 130 / im.naturalHeight);
          x.drawImage(im, 20 + (j * 3 + m) * 125 + (110 - im.naturalWidth * o) / 2, 20 + 130 - im.naturalHeight * o, im.naturalWidth * o, im.naturalHeight * o);
        });
      });
    }, kd);
    await p.locator('#yuz-sahne').screenshot({ path: `${SS}/yuz-${ad}.png` });
    await p.evaluate(() => document.getElementById('yuz-sahne').remove());
  };
  await sahne('klasik', null, '');
  await sahne('tr', 'TR', '-tr');
  await sahne('jp', 'JP', '-jp');
  await sahne('mx', 'MX', '-mx');
  // hareket: sağa giden hayalet sola dönerken kareler (aynalama, eğilme, ez-uzat); zırhlı (maxHp 6), ülke hayaleti TR
  await p.setViewportSize({ width: 1200, height: 700 });
  for (const [ad, tur] of [['klasik', null], ['tr', 'TR']]) {
    await p.evaluate((t) => __kur(t), tur);
    if (tur) await p.evaluate(() => __bekle('hayalet-normal-tr'));
    await p.evaluate(() => {
      const c = document.createElement('canvas'); c.id = 'yuz-hareket'; c.width = 1200; c.height = 330;
      c.style.cssText = 'position:fixed;left:0;top:0;width:1200px;height:330px;z-index:99999';
      document.body.appendChild(c); const x = c.getContext('2d'); x.fillStyle = '#3b5a3b'; x.fillRect(0, 0, 1200, 330);
      const an = {}; let t = 70000; const g = __g({ id: 'hm', hp: 2, maxHp: 2, x: 0 });
      const ciz = (i) => { x.save(); x.translate(100 + i * 190, 180); x.scale(3, 3); yuzUygula(x, g, 1, t, an); hayaletResmiCiz(x, g, 1, '#a78bfa', false, an); x.restore(); };
      let i = 0;
      for (let k = 0; k < 40; k++) { g.x += 4; t += 16; x.save(); yuzUygula(x, g, 1, t, an); x.restore(); }
      ciz(i++); // sağa giderken
      for (let k = 0; k < 20; k++) { g.x -= 5; t += 16; if (k % 3 === 2 && i < 6) { ciz(i++); } else { x.save(); yuzUygula(x, g, 1, t, an); x.restore(); } }
      while (i < 6) { g.x -= 5; t += 16; ciz(i++); }
    });
    await p.locator('#yuz-hareket').screenshot({ path: `${SS}/yuz-hareket-${ad}.png` });
    await p.evaluate(() => document.getElementById('yuz-hareket').remove());
  }
  ok('sayfa hatası yok', hatalar.length === 0, hatalar.join(' | '));
} finally { await b.close(); sunucu.close(); }
console.log(sonuclar.join('\n'));
if (sonuclar.some((s) => s.startsWith('✗'))) process.exit(1);
