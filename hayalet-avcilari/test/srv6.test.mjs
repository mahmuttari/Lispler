import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WWW = path.join(KOK, 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const CHROMIUM = process.env.CHROMIUM || undefined;

const sonuclar = [];
const bilgi = [];
let basarisiz = 0;
function sina(ad, fn) {
  try { fn(); sonuclar.push('✓ ' + ad); }
  catch (e) { basarisiz++; sonuclar.push('✗ ' + ad + ': ' + String(e.message).split('\n')[0]); }
}
const uyu = (ms) => new Promise((r) => setTimeout(r, ms));

const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4' };
const istekler = [];
let statik = null;
let sp = null;
let b = null;
const sayfaHatalari = [];

try {
  const { chromium } = await import(pathToFileURL(PW).href);

  statik = http.createServer((q, r) => {
    // SUR-UYUM sürüm denetimi dosyaları HEAD ile yoklar (gövde inmez); 1e yalnız gerçek indirmeleri (GET) sayar
    if (q.method !== 'HEAD') istekler.push(q.url);
    const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
    if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' });
    fs.createReadStream(f).pipe(r);
  }).listen(0);
  await new Promise((r) => statik.once('listening', r));

  sp = spawn(process.execPath, [path.join(KOK, 'sunucu/node-sunucu.mjs'), '--port', '0'], { stdio: ['ignore', 'pipe', 'inherit'] });
  const port = await new Promise((coz) => sp.stdout.once('data', (d) => coz(JSON.parse(String(d).split('\n')[0]).dinliyor)));
  const taban = `http://127.0.0.1:${statik.address().port}/index.html`;
  const wsAdres = 'ws://127.0.0.1:' + port;

  b = await chromium.launch({ executablePath: CHROMIUM, args: ['--disable-renderer-backgrounding', '--disable-background-timer-throttling', '--disable-backgrounding-occluded-windows'] });

  async function yeniSayfa(uid) {
    const p = await b.newPage({ viewport: { width: 844, height: 390 } });
    p.on('pageerror', (e) => sayfaHatalari.push(uid + ': ' + e.message));
    await p.addInitScript(() => {
      localStorage.setItem('hayaletAvcilariDil', 'tr');
      localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
      localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
    });
    await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
    return p;
  }

  async function oyunKur(p, uid, mod, oteki, oda) {
    await p.waitForFunction(() => typeof startGame === 'function' && typeof durumGeldi === 'function');
    await p.evaluate(({ uid, mod, oteki, oda }) => {
      window.submitOnlineScore = () => {};
      if (game.running) endGame(false);
      online.mode = null;
      startGame(); game.paused = false; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9; game.bot = null;
      online.mode = mod; online.uid = uid; online.roomId = oda; online.pendingEvents = []; online.vurduklarim = new Map();
      online.remotePlayers = {}; online.durumAkis = null; online.cachedRoom = { hostUid: 'a', players: {} };
      game.ghosts = []; game.pickups = []; game.player.invuln = 1e9;
      uzakOyunculariGuncelle({ [oteki]: { name: oteki, charKey: 'kinkin', x: 100, y: 100, hp: 3, maxHp: 3, walk: 0, facing: 0 } });
      AgSunucu.basla(online.roomId, online.uid);
    }, { uid, mod, oteki, oda });
  }

  const durumAl = (p) => p.evaluate(() => ({
    st: AgSunucu.istatistikAl(),
    ben: { x: game.player.x, y: game.player.y },
    uzak: Object.values(online.remotePlayers).map((r) => ({ uid: r.uid, x: r.x, y: r.y })),
    w: game.worldW, h: game.worldH, lvl: game.level, run: game.running, paused: game.paused,
  }));

  const sunucuDurum = async () => (await fetch(`http://127.0.0.1:${port}/durum`)).json();

  // ---- 1. Bayraksiz sayfa ----
  const bayraksizBas = istekler.length;
  const P0 = await yeniSayfa('bayraksiz');
  await P0.goto(taban, { waitUntil: 'load' });
  await P0.waitForFunction(() => typeof startGame === 'function');
  await P0.evaluate(() => {
    window.submitOnlineScore = () => {};
    if (game.running) endGame(false);
    startGame(); game.paused = false; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9; game.bot = null;
    game.ghosts = []; game.pickups = []; game.player.invuln = 1e9;
  });
  const bayraksizIstekler = istekler.slice(bayraksizBas);
  await uyu(2000); // açılış (parçalı kurulum) bitsin: ilk saniyede oyuncu tam hızda yürümez
  const p0Bas = await P0.evaluate(() => ({ x: game.player.x, ag: typeof window.AgSunucu }));
  await P0.evaluate(() => { game.inputDir.x = 1; game.inputDir.y = 0; });
  await uyu(1000);
  await P0.evaluate(() => { game.inputDir.x = 0; game.inputDir.y = 0; });
  await uyu(100);
  const p0Son = await P0.evaluate(() => ({ x: game.player.x, run: game.running }));

  const s0Bas = istekler.length;
  const P0b = await yeniSayfa('sunucu0');
  await P0b.goto(taban + '?sunucu=0', { waitUntil: 'load' });
  await P0b.waitForFunction(() => typeof startGame === 'function');
  await P0b.evaluate(() => {
    window.submitOnlineScore = () => {};
    if (game.running) endGame(false);
    startGame(); game.paused = false; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9; game.bot = null;
    game.ghosts = []; game.pickups = []; game.player.invuln = 1e9;
  });
  const s0Istekler = istekler.slice(s0Bas);
  const s0Ag = await P0b.evaluate(() => typeof window.AgSunucu);
  const s0Run = await P0b.evaluate(() => game.running);

  await P0.close(); await P0b.close(); // ölçüm sayfaları yalnız kalsın (dört oyun sayfası birden kare düşürüyordu)

  // ---- 2. Bayrakli iki sayfa ----
  const A = await yeniSayfa('a');
  await A.goto(taban + '?sunucu=' + wsAdres, { waitUntil: 'load' });
  await oyunKur(A, 'a', 'host', 'b', 'SRV6ODA');
  const B = await yeniSayfa('b');
  await B.goto(taban + '?sunucu=' + wsAdres, { waitUntil: 'load' });
  await oyunKur(B, 'b', 'client', 'a', 'SRV6ODA');

  await A.waitForFunction(() => {
    const s = AgSunucu.istatistikAl();
    return s.etkin && s.haritaKimlik !== 0 && s.haritaKimlik === s.sunucuHaritaKimlik;
  }, null, { timeout: 15000 });
  await B.waitForFunction(() => {
    const s = AgSunucu.istatistikAl();
    return s.etkin && s.haritaKimlik !== 0 && s.haritaKimlik === s.sunucuHaritaKimlik;
  }, null, { timeout: 15000 });
  await uyu(300);

  const dA = await durumAl(A);
  const dB = await durumAl(B);
  const dSunucu = await sunucuDurum();

  // ---- 3. Hareket ----
  const aBas3 = await A.evaluate(() => ({ x: game.player.x, y: game.player.y }));
  await A.evaluate(() => { game.inputDir.x = 1; game.inputDir.y = 0; });
  await uyu(1500);
  await A.evaluate(() => { game.inputDir.x = 0; game.inputDir.y = 0; });
  await uyu(700);
  const aSon3 = await durumAl(A);
  const bSon3 = await durumAl(B);

  // ---- 4. Gecikme ----
  const gecikmeler = [];
  for (let i = 0; i < 5; i++) {
    const yon = i % 2 === 0 ? 1 : -1;
    await A.evaluate(() => { game.inputDir.x = 0; game.inputDir.y = 0; });
    await uyu(600);
    const baslangicX = await B.evaluate(() => {
      const r = online.remotePlayers.a;
      return r ? r.x : null;
    });
    const t0 = await A.evaluate((yon) => {
      game.inputDir.x = yon; game.inputDir.y = 0;
      return Date.now();
    }, yon);
    const t1 = await B.evaluate(({ baslangicX }) => new Promise((coz) => {
      const bas = Date.now();
      function dongu() {
        const r = online.remotePlayers.a;
        if (r && baslangicX !== null && Math.abs(r.x - baslangicX) > 2) return coz(Date.now());
        if (Date.now() - bas > 5000) return coz(null);
        requestAnimationFrame(dongu);
      }
      requestAnimationFrame(dongu);
    }), { baslangicX });
    if (t1 !== null) gecikmeler.push(t1 - t0);
    await A.evaluate(() => { game.inputDir.x = 0; game.inputDir.y = 0; });
  }
  const gecikmelerSirali = [...gecikmeler].sort((a, b) => a - b);
  const ortanca = gecikmelerSirali.length ? gecikmelerSirali[Math.floor(gecikmelerSirali.length / 2)] : null;

  // ---- 5. Duvar ----
  await A.evaluate(() => { game.inputDir.x = -1; game.inputDir.y = 0; });
  await uyu(4000);
  await A.evaluate(() => { game.inputDir.x = 0; game.inputDir.y = 0; });
  await uyu(700);
  const aSon5 = await durumAl(A);
  const bSon5 = await durumAl(B);

  // ---- 6. Dis yer degistirme (isinlanma) ----
  const isinlaOnce = await A.evaluate(() => AgSunucu.istatistikAl().isinla);
  const hedef6 = await A.evaluate(() => {
    game.player.x += 300;
    return { x: game.player.x, y: game.player.y };
  });
  await uyu(800);
  const aSon6 = await durumAl(A);
  const bSon6 = await durumAl(B);
  const isinlaSonra = aSon6.st.isinla;

  // ---- 7. Kopma / yeniden baglanma ----
  await A.evaluate(() => { game.player.x = 250; game.player.y = 500; }); // doğma noktası: sağında engel yok (ölçüm haritadaki engele takılmasın)
  await uyu(400);
  const kopmaOnce = await A.evaluate(() => AgSunucu.istatistikAl());
  await A.evaluate(() => { AgSunucu._k.ws.close(); });
  await uyu(150);
  const kopukDurum = await A.evaluate(() => AgSunucu.istatistikAl());
  const kopukKonumOnce = await A.evaluate(() => ({ x: game.player.x, y: game.player.y }));
  await A.evaluate(() => { game.inputDir.x = 1; game.inputDir.y = 0; });
  await uyu(600);
  await A.evaluate(() => { game.inputDir.x = 0; game.inputDir.y = 0; });
  const kopukKonumSonra = await A.evaluate(() => ({ x: game.player.x, y: game.player.y }));
  await A.waitForFunction(() => {
    const s = AgSunucu.istatistikAl();
    return s.durum === 'bagli' && s.etkin;
  }, null, { timeout: 15000 });
  await uyu(800);
  const aSon7 = await durumAl(A);
  const bSon7 = await durumAl(B);

  // ---- 8. Surum uyumsuzlugu ----
  const C = await yeniSayfa('c');
  await C.goto(taban + '?sunucu=' + wsAdres, { waitUntil: 'load' });
  await C.waitForFunction(() => typeof startGame === 'function' && typeof durumGeldi === 'function');
  await C.evaluate(() => {
    window.submitOnlineScore = () => {};
    if (game.running) endGame(false);
    online.mode = null;
    startGame(); game.paused = false; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9; game.bot = null;
    online.mode = 'client'; online.uid = 'c'; online.roomId = 'SRV6ODA'; online.pendingEvents = []; online.vurduklarim = new Map();
    online.remotePlayers = {}; online.durumAkis = null; online.cachedRoom = { hostUid: 'a', players: {} };
    game.ghosts = []; game.pickups = []; game.player.invuln = 1e9;
    const orig = Cekirdek.protokol.katilYaz;
    Cekirdek.protokol.katilYaz = function (...args) {
      const r = orig.apply(this, args);
      if (r && r.length > 1) r[1] = 1;
      return r;
    };
    AgSunucu.basla(online.roomId, online.uid);
  });
  await C.waitForFunction(() => {
    const s = AgSunucu.istatistikAl();
    return s.durum === 'uyumsuz' || s.red >= 1;
  }, null, { timeout: 15000 });
  await uyu(300);
  const cBas8 = await C.evaluate(() => ({ x: game.player.x }));
  await C.evaluate(() => { game.inputDir.x = 1; game.inputDir.y = 0; });
  await uyu(1000);
  await C.evaluate(() => { game.inputDir.x = 0; game.inputDir.y = 0; });
  const cSon8 = await C.evaluate(() => ({ x: game.player.x, st: AgSunucu.istatistikAl() }));

  // ---- 9. Gecersiz oda adi ----
  const cGecersiz = await C.evaluate(() => {
    AgSunucu.dur();
    AgSunucu.basla('gecersiz ad!', 'c');
    return AgSunucu.istatistikAl();
  });

  // ---- 10. Bant genisligi ----
  const bantBas = await A.evaluate(() => AgSunucu.istatistikAl());
  const bantBasB = await B.evaluate(() => AgSunucu.istatistikAl());
  const bantT0 = Date.now();
  let yonIdx = 0;
  const yonler = [[1, 0], [0, 1], [-1, 0], [0, -1]];
  while (Date.now() - bantT0 < 5000) {
    const y = yonler[yonIdx % 4];
    await A.evaluate((y) => { game.inputDir.x = y[0]; game.inputDir.y = y[1]; }, y);
    yonIdx++;
    await uyu(250);
  }
  await A.evaluate(() => { game.inputDir.x = 0; game.inputDir.y = 0; });
  const bantSon = await A.evaluate(() => AgSunucu.istatistikAl());
  const bantSonB = await B.evaluate(() => AgSunucu.istatistikAl());
  const gecenSn = (Date.now() - bantT0) / 1000;
  const alinanA = (bantSon.alinanBayt - bantBas.alinanBayt) / gecenSn;
  const gonderilenA = (bantSon.gonderilenBayt - bantBas.gonderilenBayt) / gecenSn;
  const alinanB = (bantSonB.alinanBayt - bantBasB.alinanBayt) / gecenSn;
  const gonderilenB = (bantSonB.gonderilenBayt - bantBasB.gonderilenBayt) / gecenSn;

  // ---- SINAMALAR ----
  sina('1a bayraksiz (BAY1: varsayilan oto): ag-sunucu.js ve cekirdek modulleri yuklenir', () => {
    if (!bayraksizIstekler.some((u) => /ag-sunucu\.js/.test(u))) throw new Error('ag-sunucu.js istenmedi');
    if (!bayraksizIstekler.some((u) => /cekirdek\/protokol\.js/.test(u))) throw new Error('cekirdek/protokol.js istenmedi');
  });
  sina('1b bayraksiz: cekirdek/sabitler.js yuklenir', () => {
    if (!bayraksizIstekler.some((u) => /cekirdek\/sabitler\.js/.test(u))) throw new Error('sabitler.js istenmedi');
  });
  sina('1c bayraksiz (BAY1): AgSunucu tanimli, tek oyunculuda oyun yine calisir', () => {
    if (p0Bas.ag === 'undefined') throw new Error('AgSunucu tanimsiz');
  });
  sina('1d bayraksiz: oyun baslar ve yurur (hiz olcumu srv2 icinde; burada yuk altinda acilis karesi dusebilir)', () => {
    if (!p0Son.run) throw new Error('oyun calismiyor');
    const d = p0Son.x - p0Bas.x;
    if (d < 60 || d > 230) throw new Error('yurume ' + d.toFixed(1) + ' px');
  });
  sina('1e ?sunucu=0: ag istegi yok, AgSunucu yok, oyun calisir', () => {
    if (s0Istekler.some((u) => /ag-sunucu\.js/.test(u))) throw new Error('ag-sunucu.js istendi');
    if (s0Ag !== 'undefined') throw new Error('AgSunucu tanimli');
    if (!s0Run) throw new Error('oyun calismiyor');
  });

  sina('2a iki sayfa bagli ve etkin', () => {
    if (dA.st.durum !== 'bagli') throw new Error('A durum ' + dA.st.durum);
    if (dB.st.durum !== 'bagli') throw new Error('B durum ' + dB.st.durum);
    if (!dA.st.etkin) throw new Error('A etkin degil');
    if (!dB.st.etkin) throw new Error('B etkin degil');
  });
  sina('2b harita kimlikleri esit ve sunucununkiyle ayni', () => {
    if (dA.st.haritaKimlik === 0) throw new Error('A harita 0');
    if (dA.st.haritaKimlik !== dB.st.haritaKimlik) throw new Error('A/B harita farkli');
    if (dA.st.haritaKimlik !== dA.st.sunucuHaritaKimlik) throw new Error('A sunucu harita farkli');
    if (dB.st.haritaKimlik !== dB.st.sunucuHaritaKimlik) throw new Error('B sunucu harita farkli');
  });
  sina('2c sunucu odasi: 2 oyuncu, harita 1 (SRV8: OYUN kipinde hayalet sunucuda dogar)', () => {
    const oda = dSunucu.odalar && dSunucu.odalar.SRV6ODA;
    if (!oda) throw new Error('oda yok');
    if (oda.oyuncu !== 2) throw new Error('oyuncu ' + oda.oyuncu);

    if (!oda.istatistik || oda.istatistik.harita !== 1) throw new Error('harita ' + (oda.istatistik && oda.istatistik.harita));
  });

  sina('3a A yolu 159 px (106 px/sn × 1,5 sn) ± %15', () => {
    const d = aSon3.ben.x - aBas3.x;
    const alt = 159 * 0.85, ust = 159 * 1.15;
    if (d < alt || d > ust) throw new Error('yol ' + d.toFixed(1) + ' px');
  });
  sina('3b B gordugu A ile A arasi < 12 px', () => {
    const r = bSon3.uzak.find((u) => u.uid === 'a');
    if (!r) throw new Error('B uzak a yok');
    const d = Math.hypot(r.x - aSon3.ben.x, r.y - aSon3.ben.y);
    if (d >= 12) throw new Error('fark ' + d.toFixed(1));
  });
  sina('3c A oturtma 0', () => {
    if (aSon3.st.oturtma !== 0) throw new Error('oturtma ' + aSon3.st.oturtma);
  });

  sina('4 gecikme ortanca < 400 ms', () => {
    if (gecikmeler.length < 5) throw new Error('olcum ' + gecikmeler.length);
    if (ortanca === null || ortanca >= 400) throw new Error('ortanca ' + ortanca);
  });

  sina('5a duvar: A.x 20..250', () => {
    if (!(aSon5.ben.x > 20 && aSon5.ben.x < 250)) throw new Error('A.x ' + aSon5.ben.x.toFixed(1));
  });
  sina('5b duvar: B gordugu A < 12 px', () => {
    const r = bSon5.uzak.find((u) => u.uid === 'a');
    if (!r) throw new Error('B uzak a yok');
    const d = Math.hypot(r.x - aSon5.ben.x, r.y - aSon5.ben.y);
    if (d >= 12) throw new Error('fark ' + d.toFixed(1));
  });
  sina('5c duvar: oturtma 0, enBuyukSapma < 40', () => {
    if (aSon5.st.oturtma !== 0) throw new Error('oturtma ' + aSon5.st.oturtma);
    if (!(aSon5.st.enBuyukSapma < 40)) throw new Error('enBuyukSapma ' + aSon5.st.enBuyukSapma);
  });

  sina('6a isinlanma: A hedefte kalir', () => {
    const d = Math.abs(aSon6.ben.x - hedef6.x);
    if (d >= 5) throw new Error('fark ' + d.toFixed(1));
  });
  sina('6b isinlanma: B gordugu A hedefe < 12 px', () => {
    const r = bSon6.uzak.find((u) => u.uid === 'a');
    if (!r) throw new Error('B uzak a yok');
    const d = Math.hypot(r.x - hedef6.x, r.y - hedef6.y);
    if (d >= 12) throw new Error('fark ' + d.toFixed(1));
  });
  sina('6c isinlanma: isinla sayaci artti', () => {
    if (!(isinlaSonra > isinlaOnce)) throw new Error(isinlaOnce + ' -> ' + isinlaSonra);
  });

  sina('7a kopma: 150 ms sonra etkin false', () => {
    if (kopukDurum.etkin !== false) throw new Error('etkin ' + kopukDurum.etkin);
  });
  sina('7b kopma: oyun kendi yurume koduna doner (> 60 px)', () => {
    const d = Math.hypot(kopukKonumSonra.x - kopukKonumOnce.x, kopukKonumSonra.y - kopukKonumOnce.y);
    if (d <= 60) throw new Error('yol ' + d.toFixed(1));
  });
  sina('7c yeniden baglanma: bagli ve etkin', () => {
    if (aSon7.st.durum !== 'bagli') throw new Error('durum ' + aSon7.st.durum);
    if (!aSon7.st.etkin) throw new Error('etkin degil');
  });
  sina('7d kopma 1, baglanma 2', () => {
    if (aSon7.st.kopma !== 1) throw new Error('kopma ' + aSon7.st.kopma);
    if (aSon7.st.baglanma !== 2) throw new Error('baglanma ' + aSon7.st.baglanma);
  });
  sina('7e yeniden baglanma sonrasi B gordugu A < 12 px', () => {
    const r = bSon7.uzak.find((u) => u.uid === 'a');
    if (!r) throw new Error('B uzak a yok');
    const d = Math.hypot(r.x - aSon7.ben.x, r.y - aSon7.ben.y);
    if (d >= 12) throw new Error('fark ' + d.toFixed(1));
  });

  sina('8a surum uyumsuzlugu: durum uyumsuz, red >= 1, etkin false', () => {
    if (cSon8.st.durum !== 'uyumsuz') throw new Error('durum ' + cSon8.st.durum);
    if (!(cSon8.st.red >= 1)) throw new Error('red ' + cSon8.st.red);
    if (cSon8.st.etkin !== false) throw new Error('etkin ' + cSon8.st.etkin);
  });
  sina('8b surum uyumsuzlugu: oyuncu yine de yurur (> 83 px)', () => {
    const d = cSon8.x - cBas8.x;
    if (d <= 83) throw new Error('yol ' + d.toFixed(1));
  });

  sina('9 gecersiz oda adi: durum kapali, sonHata oda adi', () => {
    if (cGecersiz.durum !== 'kapali') throw new Error('durum ' + cGecersiz.durum);
    if (!cGecersiz.sonHata || !/oda adi/i.test(cGecersiz.sonHata)) throw new Error('sonHata ' + cGecersiz.sonHata);
  });

  sina('10 bant genisligi: alinan < 6000 B/sn', () => {
    if (!(alinanA < 6000)) throw new Error('A alinan ' + alinanA.toFixed(0));
    if (!(alinanB < 6000)) throw new Error('B alinan ' + alinanB.toFixed(0));
  });
  sina('10 bant genisligi: gonderilen < 6000 B/sn', () => {
    if (!(gonderilenA < 6000)) throw new Error('A gonderilen ' + gonderilenA.toFixed(0));
    if (!(gonderilenB < 6000)) throw new Error('B gonderilen ' + gonderilenB.toFixed(0));
  });

  sina('11 sayfa hatasi yok', () => {
    if (sayfaHatalari.length) throw new Error(sayfaHatalari[0]);
  });

  bilgi.push('harita: hucre=' + dA.st.hucre + ' haritaMs=' + dA.st.haritaMs + ' haritaBayt=' + dA.st.haritaBayt);
  bilgi.push('ping ortalama: ' + dA.st.pingOrt + ' ms');
  bilgi.push('aradegerleme gecikmesi (gecikme): ' + dA.st.gecikme);
  bilgi.push('gecikme olcumleri: ' + gecikmeler.map((g) => g + 'ms').join(', ') + ' ortanca=' + ortanca + 'ms');
  bilgi.push('bant genisligi A: alinan=' + alinanA.toFixed(0) + ' B/sn gonderilen=' + gonderilenA.toFixed(0) + ' B/sn');
  bilgi.push('bant genisligi B: alinan=' + alinanB.toFixed(0) + ' B/sn gonderilen=' + gonderilenB.toFixed(0) + ' B/sn');

  await P0.close();
  await P0b.close();
  await A.close();
  await B.close();
  await C.close();
} catch (e) {
  basarisiz++;
  sonuclar.push('✗ BEKLENMEYEN HATA: ' + String(e && e.message).split('\n')[0]);
} finally {
  for (const s of sonuclar) console.log(s);
  console.log('ÖLÇÜMLER');
  for (const s of bilgi) console.log('  ' + s);
  const gecen = sonuclar.filter((s) => s.startsWith('✓')).length;
  console.log(`SRV6: ${gecen}/${sonuclar.length} geçti`);
  try { if (b) await b.close(); } catch {}
  try { if (statik) statik.close(); } catch {}
  try { if (sp) sp.kill(); } catch {}
  process.exit(basarisiz ? 1 : 0);
}
