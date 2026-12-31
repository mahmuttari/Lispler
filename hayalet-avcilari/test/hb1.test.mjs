// HB1: web'de sonraki bölüme geçince hayaletler çıkmıyordu (yalnız sayfa yenilenince düzeliyordu).
// Koşullar: tek kişilik (portala yürüyerek, ok tuşu basılı), ok tuşu portalın tersine basılı, bölüm yüklemesi bir adımda hata verip
// yarıda kalır, sekme gizlenip geri gelir, çevrimiçi kurucu benzetimi (Firebase yok) ve sunucu kipinde bölüm geçişinin ilk BOLUM iletisi.
// Bölüm 2'de 6 sn içinde hayalet doğmalı (game.ghosts.length > 0 ya da bolgeDogan[1] > 0).
// Çalıştırma: node test/hb1.test.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.m4a': 'audio/mp4', '.webp': 'image/webp' };
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
const hatalar = [], sonuc = [];
const ekle = (ad, ok) => sonuc.push([ad, !!ok]);

async function sayfa(ad, sorgu = '') {
  const p = await b.newPage({ viewport: { width: 844, height: 390 } });
  p.on('pageerror', (e) => hatalar.push(`${ad}: ${e.message}`));
  await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres + sorgu, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof gec1Guncelle === 'function');
  return p;
}
// Bölüm 1 hemen temizlenmiş sayılır: kutlama → (tek kişilik) portal → perde → bölüm 2
async function baslat(p, kurucu) {
  await p.evaluate((k) => {
    if (k) { online.mode = 'host'; online.uid = 'hb1'; online.cachedRoom = { yj: 4, players: {}, hostUid: 'hb1', status: 'playing', ayrilanlar: {} }; }
    else online.mode = null;
    startGame(); game.paused = false; game.bot = null;
    game.ghosts = []; game.bossSpawnTimer = 1e9; game.bossDefeated = true; game.spawnTimer = 0;
  }, kurucu);
}
async function bolum2Hayalet(p, sure = 20000) {
  try { await p.waitForFunction(() => game.level === 2 && !game._yukle, null, { timeout: sure }); } catch { return { bolum: false, hayalet: false }; }
  try {
    await p.waitForFunction(() => game.ghosts.length > 0 || (game.bolgeDogan && game.bolgeDogan[1] > 0), null, { timeout: 6000 });
    return { bolum: true, hayalet: true };
  } catch { return { bolum: true, hayalet: false }; }
}
const asamaBekle = (p, asama, sure = 15000) => p.waitForFunction((a) => !!game.gec1 && game.gec1.asama === a, asama, { timeout: sure }).then(() => true, () => false);
const gorunurluk = (p, gizli) => p.evaluate((g) => {
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => g });
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => (g ? 'hidden' : 'visible') });
  document.dispatchEvent(new Event('visibilitychange'));
  const durdu = game.paused;
  if (!g && game.paused) resumeGame();
  return durdu;
}, gizli);

try {
  { // 1) Tek kişilik: portala yürüyerek, ok tuşu basılı
    const p = await sayfa('tek');
    await baslat(p, false);
    ekle('tek kişilik: portal açıldı', await asamaBekle(p, 'portal', 10000));
    await p.keyboard.down('ArrowRight');
    await asamaBekle(p, 'kapan');
    await p.keyboard.up('ArrowRight');
    const r = await bolum2Hayalet(p);
    ekle('tek kişilik: portala yürüyerek girildi, bölüm 2 yüklendi', r.bolum);
    ekle('tek kişilik: bölüm 2\'de 6 sn içinde hayalet doğdu', r.hayalet);
    ekle('tek kişilik: geçiş kilidi kalktı (game.gec1 boş)', await p.evaluate(() => game.gec1 === null));
    await p.close();
  }
  { // 2) Ok tuşu portalın tersine basılı: otomatik yürüyüş girdiyi yok sayar
    const p = await sayfa('ters');
    await baslat(p, false);
    await asamaBekle(p, 'portal', 10000);
    await p.keyboard.down('ArrowLeft');
    const girdi = await asamaBekle(p, 'kapan', 15000);
    await p.keyboard.up('ArrowLeft');
    ekle('ters ok tuşu basılıyken de avcı portala girer', girdi);
    const r = await bolum2Hayalet(p);
    ekle('ters ok tuşu: bölüm 2\'de 6 sn içinde hayalet doğdu', r.bolum && r.hayalet);
    await p.close();
  }
  { // 3) Bölüm yüklemesinin bir adımı hata verir (yarıda kalan parçalı yükleme)
    const p = await sayfa('hata');
    await baslat(p, false);
    await p.evaluate(() => { const asil = window.havaKur; window.havaKur = function () { window.havaKur = asil; throw new Error('HB1 sınama: bölüm yüklemesi yarıda kesildi'); }; });
    const r = await bolum2Hayalet(p);
    ekle('yükleme hatasında bölüm 2 yine oynanır', r.bolum);
    ekle('yükleme hatasında bölüm 2\'de 6 sn içinde hayalet doğdu', r.hayalet);
    ekle('yükleme hatasında doğum kapıları açık (bossDefeated false, geçiş bitti)', await p.evaluate(() => !game.bossDefeated && !game.levelTransitioning));
    await p.close();
  }
  { // 4) Perde kapanırken sekme gizlenir, sonra geri gelir
    const p = await sayfa('sekme');
    await baslat(p, false);
    await asamaBekle(p, 'kapan', 15000);
    const durdu = await gorunurluk(p, true);
    await p.waitForTimeout(800);
    await gorunurluk(p, false);
    ekle('sekme gizlenince tek kişilik oyun duraklar', durdu);
    const r = await bolum2Hayalet(p);
    ekle('sekme geri gelince bölüm 2\'de 6 sn içinde hayalet doğdu', r.bolum && r.hayalet);
    await p.close();
  }
  { // 5) Çevrimiçi kurucu benzetimi (Firebase yok, sunucuya bağlı değil): 1,8 sn sonra nextLevel
    const p = await sayfa('kurucu');
    await baslat(p, true);
    const r = await bolum2Hayalet(p);
    ekle('çevrimiçi kurucu: bölüm 2 kuruldu', r.bolum);
    ekle('çevrimiçi kurucu: bölüm 2\'de 6 sn içinde hayalet doğdu', r.hayalet);
    await p.close();
  }
  { // 6) Sunucu kipi: yeni bölümün ilk BOLUM iletisi yeni harita ve yolculuk hazır olmadan doğumu açmaz
    const p = await sayfa('sunucu', '?sunucu=yerel');
    const r = await p.evaluate(() => {
      const AG = window.AgSunucu, C = window.Cekirdek;
      if (!AG || !AG._k || typeof AG.oyunKare !== 'function' || !C || !C.protokol || typeof C.protokol.bolumYaz !== 'function' || typeof C.protokol.yolculukYaz !== 'function') return { atlandi: true };
      online.mode = 'host'; online.uid = 'hb1'; online.cachedRoom = { yj: 4, players: {}, hostUid: 'hb1', status: 'playing', ayrilanlar: {} };
      startGame(); game.paused = true; game.ghosts = [];
      const K = AG._k, P = C.protokol, kayit = [];
      const eB = P.bolumYaz, eY = P.yolculukYaz;
      const sB = (o) => { kayit.push({ t: 'b', bolum: o.bolum, bayrak: o.bayrak }); return eB(o); };
      const sY = (o) => { kayit.push({ t: 'y', kurulum: o.kurulum }); return eY(o); };
      try { P.bolumYaz = sB; P.yolculukYaz = sY; } catch (e) { return { atlandi: true }; }
      if (P.bolumYaz !== sB || P.yolculukYaz !== sY) return { atlandi: true };
      AG.gonder = () => true; AG.durum = 'bagli'; AG.hos = { kip: 2, tickHz: 30, kimlik: 1 };
      K._sonWalls = game.walls; K._sonWaters = game.waters; K.haritaIs = null; K.haritaKimlik = 777; K.sunucuHaritaKimlik = 777;
      K.yolDuzen = game._yolculukDuzen; K.yolGonderildi = true; K.yolKurulum = 5; K.oyunDurum = { bolum: 1, bayrak: 7 }; K.bolumZaman = -1e9;
      const t0 = performance.now() + 10000;
      AG.oyunKare(t0, 0.016);
      K.yolSayac = { dogan: [9, 9, 9, 9, 9, 9], canli: [3, 0, 0, 0, 0, 0] };
      nextLevel();
      AG.oyunKare(t0 + 1000, 0.016);
      AG.oyunKare(t0 + 1400, 0.016);
      const b2 = kayit.filter((k) => k.t === 'b' && k.bolum === 2);
      return { atlandi: false, b2, yeniKurulum: kayit.some((k) => k.t === 'y' && k.kurulum !== 5), sayacSifir: K.yolSayac === null };
    });
    if (r.atlandi) ekle('sunucu kipi sınaması (atlandı: AgSunucu bu sayfada yüklü değil)', true);
    else {
      ekle('sunucu kipi: yeni bölüm sunucuya bildirildi', r.b2.length > 0);
      ekle(`sunucu kipi: ilk BOLUM iletisi doğumu açmaz (bayrak ${r.b2.map((k) => k.bayrak).join(',')})`, r.b2.length > 0 && r.b2.every((k) => !(k.bayrak & 1)));
      ekle('sunucu kipi: yeni bölümün yolculuk kurulumu gönderildi', r.yeniKurulum);
      ekle('sunucu kipi: eski bölümün yolculuk sayaçları bırakıldı', r.sayacSifir);
    }
    await p.close();
  }
  ekle('sayfa hatası yok', hatalar.length === 0);
} finally { await b.close(); sunucu.close(); }

let k = 0;
for (const [ad, ok] of sonuc) { console.log(`${ok ? '✓' : '✗'} ${ad}`); if (!ok) k++; }
if (hatalar.length) console.log(hatalar.join('\n'));
console.log(k ? `HATA: ${k} sınama` : `TAMAM: ${sonuc.length} sınama`);
process.exit(k ? 1 : 0);
