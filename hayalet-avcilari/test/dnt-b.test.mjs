// Hayalet Avcıları — DNT-B (12 Aralık 2026, Fable 5.2 denetimi B grubu): çok oyunculu istemci (www/ag-sunucu.js) düzeltmeleri.
// 1 boss düz mermisi istemcide ilerler; 2 ping'e yanıt veren sunucu anlık hatada birkaç kez yeniden denenir (oda iki sunucuya bölünmesin);
// 7 isteyerek kapatmada yerel boss kurulmaz, kopmada kurulan yerel boss sunucunun boss'u gelince kalkar; 8 bölüm ortasında kurucu olan
// yolculuk kurulumunu yeniden yollamaz; 10 harita yeniden kurulurken HAYALET biti düşmez; 16 hiç yürümeyen oyuncu da AYAR yollar.
// Çalıştırma: node test/dnt-b.test.mjs   (Playwright + Chromium gerekir; WebGL için swiftshader)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const WWW = path.join(KOK, 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4', '.glb': 'model/gltf-binary' };
const sonuclar = [];
let basarisiz = 0;
function sina(ad, fn) {
  try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { basarisiz++; sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); }
}
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const hatalar = [];
const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true });
const p = await ctx.newPage();
p.on('pageerror', (e) => hatalar.push(e.stack || e.message));
await p.addInitScript(() => {
  localStorage.setItem('hayaletAvcilariDil', 'tr');
  localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
  localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
});
await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick|oyundar\.net|workers\.dev/, (r) => r.abort());
await p.goto(adres, { waitUntil: 'load' });
let hazir = true;
try {
  await p.waitForFunction(() => typeof startGame === 'function' && typeof freeSpot === 'function' && window.AgSunucu && AgSunucu._k
    && typeof AgSunucu.oyunKare === 'function' && window.Cekirdek && Cekirdek.protokol && Cekirdek.aradeger && Cekirdek.dunya, null, { timeout: 30000 });
} catch (e) { hazir = false; }
sina('0) ag-sunucu.js ve çekirdek yüklendi', () => assert.ok(hazir));

if (hazir) {
  await p.evaluate(() => {
    if (game.running) endGame(false);
    save.selectedChar = 'kinkin';
    startGame();
    game.paused = true; // update çalışmasın: AgSunucu yalnız sınamanın çağrılarıyla işlesin
    game.ghosts = []; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9; game.enemyProjectiles = [];
    const AG = AgSunucu, K = AG._k;
    window.__dnt = {
      sifirla() {
        AG.durum = 'kapali'; AG.hos = null; AG.kimlik = 0;
        K.tampon = null; K.deger = null; K.degerZaman = -1;
        K.oyunDurum = { bolum: 0, bayrak: 0 };
        K.hayaletler.clear(); K.olenler.clear(); K.vurusKuyruk.clear();
        if (K.dmermiler) K.dmermiler.clear();
        K.boss = null; K.bossIstek = false; K.bossDuyuru = undefined;
        online.mode = null; online.cachedRoom = null;
        game.ghosts = []; game.enemyProjectiles = []; game.bossDefeated = false;
      },
      bagla() { AG.durum = 'bagli'; AG.hos = { kip: 2, tickHz: 30, kimlik: 1, surum: 8 }; AG.kimlik = 1; },
      yakala() {
        const m = [], eski = AG.gonder;
        AG.gonder = (u) => { m.push(u); return true; };
        return { m, turler: () => m.map((u) => u[0]), bitir() { AG.gonder = eski; } };
      },
    };
  });

  // 1) boss düz mermisi (DMERMI tür 1)
  const t1 = await p.evaluate(() => {
    const AG = AgSunucu, K = AG._k, D = window.__dnt, r = {};
    D.sifirla(); D.bagla(); online.mode = 'client';
    K.oyunDurum = { bolum: (game.level | 0) || 1, bayrak: 2 };
    const y = freeSpot(game.player.x, game.player.y, 14);
    AG._dmermi({ tick: 1, olcek: 5, liste: [{ kimlik: 901, tur: 1, sahip: 5, x: y.x, y: y.y, a: 0, b: 280, omur: 3 }] });
    const m = K.dmermiler.get(901);
    r.var = !!m;
    if (m) {
      r.tur = m.tur === undefined ? 'yok' : m.tur; r.isBoss = m.isBoss;
      const x0 = m.x, l0 = m.life;
      AG.oyunKare(performance.now(), 0.01);
      r.dx = m.x - x0; r.dl = l0 - m.life; r.listede = game.enemyProjectiles.indexOf(m) >= 0;
    }
    D.sifirla();
    return r;
  });
  sina('1) boss düz mermisi tür alanı almaz, isBoss kalır ve her karede ilerler, ömrü düşer', () => {
    assert.equal(t1.var, true);
    assert.equal(t1.tur, 'yok');
    assert.equal(t1.isBoss, true);
    assert.equal(t1.listede, true);
    assert.ok(t1.dx > 2 && t1.dx < 3.5, String(t1.dx));
    assert.ok(Math.abs(t1.dl - 0.01) < 1e-6, String(t1.dl));
  });

  // 2) oto seçimde ilk aday (tr) anlık hatada hemen bırakılmaz
  const t2 = await p.evaluate(async () => {
    const AG = AgSunucu, K = AG._k, r = {};
    window.__dnt.sifirla();
    const eskiWS = window.WebSocket, eskiFetch = window.fetch, eskiSecim = AG.secim;
    const wsler = [];
    window.WebSocket = class { constructor(u) { this.url = u; this.readyState = 0; wsler.push(this); } send() {} close() { this.readyState = 3; } };
    window.fetch = () => Promise.resolve({});
    const bekle = async (kosul) => { for (let i = 0; i < 150 && !kosul(); i++) await new Promise((c) => setTimeout(c, 20)); };
    try {
      AG.secim = '';
      AG.basla('DNTB2', 'uid-dnt');
      await bekle(() => wsler.length >= 1);
      r.sira = K.adaylar.map((a) => a.ad);
      r.ilk = wsler[0] ? wsler[0].url : '';
      wsler[0].readyState = 3; wsler[0].onclose();
      r.sonra = { indeks: K.adayIndeks, durum: AG.durum, hata: K.adaylar[0].hata };
      K.adaylar[0].hata = 3; // denemeler tükendi sayılır
      await bekle(() => wsler.length >= 2);
      wsler[1].readyState = 3; wsler[1].onclose();
      r.gecis = { indeks: K.adayIndeks, ad: K.adaylar[K.adayIndeks] && K.adaylar[K.adayIndeks].ad, ws: wsler.length, url: wsler[wsler.length - 1].url };
    } finally {
      AG.dur();
      window.WebSocket = eskiWS; window.fetch = eskiFetch; AG.secim = eskiSecim;
    }
    return r;
  });
  sina('2) ilk aday tr; ilk hatada aynı sunucu yeniden denenir, denemeler tükenince cf\'ye geçilir', () => {
    assert.deepEqual(t2.sira, ['tr', 'cf', 'ev']);
    assert.ok(t2.ilk.includes('oda-tr'), t2.ilk);
    assert.deepEqual(t2.sonra, { indeks: 0, durum: 'bekliyor', hata: 1 });
    assert.equal(t2.gecis.indeks, 1); assert.equal(t2.gecis.ad, 'cf');
    assert.ok(t2.gecis.url.includes('workers.dev'), t2.gecis.url);
  });

  // 7) yerel boss
  const t7 = await p.evaluate(() => {
    const AG = AgSunucu, K = AG._k, D = window.__dnt, r = {};
    const bossSay = () => game.ghosts.filter((g) => g.isBoss).length;
    D.sifirla(); D.bagla(); online.mode = 'host'; K.bossIstek = true;
    AG.dur();
    r.dur = bossSay();
    D.sifirla(); D.bagla(); online.mode = 'host'; K.bossIstek = true;
    AG.hos = null; AG.durum = 'baglaniyor'; // ws.onclose sırası: hos önce düşer
    AG._koptu();
    r.kopma = bossSay();
    let yerel = game.ghosts.find((g) => g.isBoss);
    if (!yerel) { yerel = { isBoss: true, x: game.player.x + 200, y: game.player.y, r: 44, size: 95, hp: 50, maxHp: 50 }; game.ghosts.push(yerel); }
    D.bagla(); online.mode = 'client';
    K.oyunDurum = { bolum: (game.level | 0) || 1, bayrak: 2 };
    const m = new Map([[777, { tur: 2, x: yerel.x + 10, y: yerel.y, bayrak: 1, can: 40 }]]);
    K.tampon = { degerle() { return m; }, ekle() {} };
    AG.oyunKare(performance.now(), 0.016);
    const bs = game.ghosts.filter((g) => g.isBoss);
    r.sonra = { sayi: bs.length, sunucu: bs.every((g) => g.sunucu === true), yerelKaldi: game.ghosts.indexOf(yerel) >= 0 };
    D.sifirla();
    return r;
  });
  sina('7b) AG.dur (tur sonu / odadan çıkış) yerel boss kurmaz', () => assert.equal(t7.dur, 0));
  sina('7) gerçek kopmada yerel boss eskisi gibi kurulur', () => assert.equal(t7.kopma, 1));
  sina('7a) sunucunun boss\'u gelince yerel boss kalkar, tek boss (sunucunun) kalır', () => {
    assert.deepEqual(t7.sonra, { sayi: 1, sunucu: true, yerelKaldi: false });
  });

  // 8) bölüm ortasında kurucu olan YOLCULUK yollamaz
  const t8 = await p.evaluate(() => {
    const AG = AgSunucu, K = AG._k, D = window.__dnt, YOL = Cekirdek.protokol.TUR.YOLCULUK, r = {};
    D.sifirla(); D.bagla(); online.mode = 'host'; online.cachedRoom = { yj: 3 };
    K.oyunDurum = { bolum: (game.level | 0) || 1, bayrak: 6 };
    K.yolSayac = { dogan: [3, 0, 0, 0, 0, 0, 0], canli: [2, 0, 0, 0, 0, 0, 0] };
    K.yolDuzen = null; K.yolGonderildi = false; K.yolGorulen = game._yolculukDuzen;
    let y = D.yakala();
    AG.oyunKare(performance.now(), 0.016);
    y.bitir();
    r.devir = { yolculuk: y.turler().filter((t) => t === YOL).length, gonderildi: K.yolGonderildi };
    K.yolDuzen = null; K.yolGonderildi = false; K.yolGorulen = null;
    y = D.yakala();
    AG.oyunKare(performance.now() + 20, 0.016);
    y.bitir();
    r.bastan = y.turler().filter((t) => t === YOL).length;
    K.yolDuzen = null; K.yolGonderildi = false; K.yolSayac = null; K.yolGorulen = null; K.yolKurulum = 0;
    D.sifirla();
    return r;
  });
  sina('8) konukken görülen bölümde kurucu olunca YOLCULUK yollanmaz (sunucu sayaçları silinmez); bölüm başında yine yollanır', () => {
    assert.deepEqual(t8.devir, { yolculuk: 0, gonderildi: true });
    assert.equal(t8.bastan, 1);
  });

  // 10) harita eşit değilken HAYALET biti
  const t10 = await p.evaluate(() => {
    const AG = AgSunucu, K = AG._k, D = window.__dnt, P = Cekirdek.protokol, r = {};
    const kos = (hk, sk, ob) => {
      D.sifirla(); D.bagla(); online.mode = 'host';
      K.haritaKimlik = hk; K.sunucuHaritaKimlik = sk; K.bolumZaman = -1e9; K._sonWalls = game.walls; K._sonWaters = game.waters; // HB1: harita şimdiki duvar dizisinden kurulmuş sayılır
      K.oyunDurum = { bolum: (game.level | 0) || 1, bayrak: ob };
      const y = D.yakala();
      AG.oyunKare(performance.now(), 0.016);
      y.bitir();
      const u = y.m.find((q) => q[0] === P.TUR.BOLUM);
      return u ? P.bolumOku(u).bayrak : -1;
    };
    r.kurulurken = kos(5, 7, 3);
    r.haritasiz = kos(0, 0, 3);
    r.esit = kos(7, 7, 2);
    K.haritaKimlik = 0; K.sunucuHaritaKimlik = 0; K.bolumZaman = -1e9;
    D.sifirla();
    return r;
  });
  sina('10) harita yeniden kurulurken BOLUM bayrağı 2 (hayaletler kalır, doğum bekler); haritasız 0, eşitken 3', () => {
    assert.equal(t10.kurulurken, 2);
    assert.equal(t10.haritasiz, 0);
    assert.equal(t10.esit, 3);
  });

  // 16) hiç yürümeyen oyuncu da AYAR yollar
  const t16 = await p.evaluate(() => {
    const AG = AgSunucu, K = AG._k, D = window.__dnt, P = Cekirdek.protokol, r = {};
    D.sifirla();
    AG.hos = { kip: 2, tickHz: 30, kimlik: 1, surum: 8 };
    AG._hosgeldin(AG.hos);
    D.bagla();
    K.izgara = Cekirdek.dunya.izgaraOlustur(1600, 1200, 8);
    K.haritaIs = null;
    const simdi = performance.now();
    K.haritaImzaZaman = simdi;
    const oyuncu = { x: 300, y: 300, r: 22, speed: 192, dead: false, waterImmune: false };
    const y = D.yakala();
    r.etkin = AG.hareketEtkin();
    AG.yuru(oyuncu, 0, 0, -1, 0, simdi);
    AG.yuru(oyuncu, 0, 0, -1, 0, simdi + 16);
    y.bitir();
    const ayarlar = y.m.filter((u) => u[0] === P.TUR.AYAR).map((u) => P.ayarOku(u));
    r.sayi = ayarlar.length; r.hiz = ayarlar.length ? ayarlar[0].hiz : -1;
    AG.hos = null; AG.durum = 'kapali';
    AG._koptu();
    K.izgara = null; K.sonAyarHiz = -1; K.sonAyarBayrak = -1; K.ilkKonum = true; K.haritaImzaZaman = -1e9;
    D.sifirla();
    return r;
  });
  sina('16) duran oyuncu bağlanınca bir kez AYAR yollar (taban hız), ikinci karede yinelemez', () => {
    assert.equal(t16.etkin, true);
    assert.equal(t16.sayi, 1);
    assert.equal(t16.hiz, 192);
  });
}

sina('z) sayfa hatası yok', () => assert.equal(hatalar.length, 0, hatalar.slice(0, 2).join(' | ')));

await b.close(); sunucu.close();
for (const s of sonuclar) console.log(s);
console.log(`DNT-B: ${sonuclar.length - basarisiz}/${sonuclar.length} geçti`);
process.exit(basarisiz ? 1 : 0);
