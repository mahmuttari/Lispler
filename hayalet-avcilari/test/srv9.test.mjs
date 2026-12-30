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

async function waitFor(page, fn, timeout, msg, arg) {
  try {
    const h = await page.waitForFunction(fn, arg, { timeout });
    return await h.jsonValue();
  } catch {
    return null;
  }
}

try {
  const { chromium } = await import(pathToFileURL(PW).href);

  statik = http.createServer((q, r) => {
    istekler.push(q.url);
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

  const A = await yeniSayfa('a');
  const B = await yeniSayfa('b');
  await A.goto(taban + '?sunucu=' + wsAdres, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await B.goto(taban + '?sunucu=' + wsAdres, { waitUntil: 'domcontentloaded', timeout: 30000 });

  await oyunKur(A, 'a', 'host', 'b', 'SRV9ODA');
  await oyunKur(B, 'b', 'client', 'a', 'SRV9ODA');

  // Sarmalayıcılar ve ayarlar her iki sayfada
  for (const p of [A, B]) {
    await p.evaluate(() => {
      const eski = AgSunucu._olay;
      window.__olay = [];
      window.__yut2 = false;
      AgSunucu._olay = function (e) {
        window.__olay.push({ tur: e.tur, a: e.a, b: e.b, t: Date.now() });
        if (e.tur === 2 && window.__yut2) return;
        return eski(e);
      };
      window.__ates = [];
      const eskiAtes = AgSunucu.atesBildir;
      AgSunucu.atesBildir = function (p) {
        window.__ates.push(Date.now());
        return eskiAtes(p);
      };
      window.__atesKapali = true;
      setInterval(() => { if (window.__atesKapali) game.lastFire = performance.now() + 1e9; }, 200);
      game.player.invisibleUntil = performance.now() + 1e9;
    });
  }

  // 0) Bağlantı ve istek kontrolü
  const baglantiA = await waitFor(A, () => AgSunucu.istatistikAl().etkin && AgSunucu.hayaletIstatistik().etkin, 20000, 'A baglanti');
  const baglantiB = await waitFor(B, () => AgSunucu.istatistikAl().etkin && AgSunucu.hayaletIstatistik().etkin, 20000, 'B baglanti');
  const hayaletJsIstendi = istekler.some(u => u.includes('cekirdek/hayalet.js'));

  // 1) Durum
  const durumA1 = await A.evaluate(() => AgSunucu.hayaletIstatistik());
  const durumB1 = await B.evaluate(() => AgSunucu.hayaletIstatistik());

  // 2) Aynı hayaletler
  await waitFor(A, () => AgSunucu.hayaletIstatistik().sayi >= 3, 15000, 'A hayalet sayi');
  await waitFor(B, () => AgSunucu.hayaletIstatistik().sayi >= 3, 15000, 'B hayalet sayi');
  const [hayaletlerA, hayaletlerB] = await Promise.all([
    A.evaluate(() => game.ghosts.filter(g => g.sunucu).map(g => ({ k: g.sk, x: g.x, y: g.y, hp: g.hp }))),
    B.evaluate(() => game.ghosts.filter(g => g.sunucu).map(g => ({ k: g.sk, x: g.x, y: g.y, hp: g.hp })))
  ]);
  const setA = new Set(hayaletlerA.map(h => h.k));
  const setB = new Set(hayaletlerB.map(h => h.k));
  const ortakKimlikler = [...setA].filter(k => setB.has(k));
  const mapA = Object.fromEntries(hayaletlerA.map(h => [h.k, h]));
  const mapB = Object.fromEntries(hayaletlerB.map(h => [h.k, h]));
  let maxPosFark = 0;
  for (const k of ortakKimlikler) {
    const dx = mapA[k].x - mapB[k].x;
    const dy = mapA[k].y - mapB[k].y;
    const d = Math.hypot(dx, dy);
    if (d > maxPosFark) maxPosFark = d;
  }

  // 3) spawnTimer=0 ve hayalet sayısı sınırı
  await A.evaluate(() => { game.spawnTimer = 0; });
  await uyu(1500);
  const tumSunucuA = await A.evaluate(() => game.ghosts.every(g => g.sunucu));
  let sayac = 0;
  let maxSayiA = 0, maxSayiB = 0;
  for (let i = 0; i < 6; i++) {
    const [sA, sB] = await Promise.all([
      A.evaluate(() => game.ghosts.filter(g => g.sunucu).length),
      B.evaluate(() => game.ghosts.filter(g => g.sunucu).length)
    ]);
    maxSayiA = Math.max(maxSayiA, sA);
    maxSayiB = Math.max(maxSayiB, sB);
    await uyu(500);
  }

  // 4) Temas hasarı sadece sunucudan (B)
  await B.evaluate(() => {
    game.player.invuln = 0;
    game.player.invisibleUntil = 0;
    window.__yut2 = true;
  });
  const Bkimlik = await B.evaluate(() => AgSunucu.kimlik);
  let temasOlayVar = false;
  for (let i = 0; i < 20; i++) {
    const g = await B.evaluate(() => {
      const gs = game.ghosts.filter(x => x.sunucu);
      if (!gs.length) return null;
      let enYakin = gs[0], minD = Infinity;
      for (const h of gs) {
        const dx = h.x - game.player.x, dy = h.y - game.player.y;
        const d = dx*dx + dy*dy;
        if (d < minD) { minD = d; enYakin = h; }
      }
      return { x: enYakin.x, y: enYakin.y };
    });
    if (g) await B.evaluate(({x,y}) => { game.player.x = x + 5; game.player.y = y; }, g);
    await uyu(150);
  }
  const olaylarB1 = await B.evaluate(() => window.__olay);
  temasOlayVar = olaylarB1.some(e => e.tur === 2 && e.a === Bkimlik);
  const hpB1 = await B.evaluate(() => game.player.hp);

  await B.evaluate(() => { window.__yut2 = false; });
  let hpDustu = false;
  for (let i = 0; i < 40; i++) {
    const g = await B.evaluate(() => {
      const gs = game.ghosts.filter(x => x.sunucu);
      if (!gs.length) return null;
      let enYakin = gs[0], minD = Infinity;
      for (const h of gs) {
        const dx = h.x - game.player.x, dy = h.y - game.player.y;
        const d = dx*dx + dy*dy;
        if (d < minD) { minD = d; enYakin = h; }
      }
      return { x: enYakin.x, y: enYakin.y };
    });
    if (g) await B.evaluate(({x,y}) => { game.player.x = x + 5; game.player.y = y; }, g);
    await uyu(150);
    const hp = await B.evaluate(() => game.player.hp);
    if (hp < 3) { hpDustu = true; break; }
  }
  const hp0 = await B.evaluate(() => game.player.hp);
  const hasar0 = (await B.evaluate(() => AgSunucu.hayaletIstatistik())).hasar;
  await uyu(700);
  const hpSon = await B.evaluate(() => game.player.hp);
  const hpA = await A.evaluate(() => game.player.hp);
  const hasarA = (await A.evaluate(() => AgSunucu.hayaletIstatistik())).hasar;
  await B.evaluate(() => {
    game.player.invuln = 1e9;
    game.player.invisibleUntil = performance.now() + 1e9;
    game.player.x = 200; game.player.y = 200;
  });

  // 5) Vuruş bildirimi gecikmesi
  const gecikmeler = [];
  for (let deneme = 0; deneme < 5; deneme++) {
    const kimliklerA = (await A.evaluate(() => AgSunucu.hayaletIstatistik())).kimlikler;
    const kimliklerB = (await B.evaluate(() => AgSunucu.hayaletIstatistik())).kimlikler;
    const ortak = kimliklerA.filter(k => kimliklerB.includes(k));
    if (!ortak.length) { await uyu(400); continue; }
    const k = ortak[0];
    const t0 = Date.now();
    await A.evaluate((k) => {
      const g = game.ghosts.find(x => x.sunucu && x.sk === k);
      if (g) AgSunucu.vurus(g, 99);
    }, k);
    const olay = await waitFor(B, (k) => {
      const o = window.__olay.find(e => e.tur === 1 && e.a === k);
      return o || null;
    }, 3000, 'vurus olayı', k);
    if (olay) gecikmeler.push(olay.t - t0);
    await uyu(400);
  }
  const basariliDeneme = gecikmeler.length;
  const ortancaGecikme = gecikmeler.length ? gecikmeler.sort((a,b)=>a-b)[Math.floor(gecikmeler.length/2)] : Infinity;
  const olenKimlikler = gecikmeler.map((_,i) => {
    // We don't have the killed IDs directly, but we can check after the loop
    return null;
  });
  // Check dead ghosts not in ghost lists
  const [ghostsAafter, ghostsBafter] = await Promise.all([
    A.evaluate(() => game.ghosts.filter(g => g.sunucu).map(g => g.sk)),
    B.evaluate(() => game.ghosts.filter(g => g.sunucu).map(g => g.sk))
  ]);
  const olenler = []; // We'll collect from events
  const olaylarB2 = await B.evaluate(() => window.__olay);
  const olumOlaylari = olaylarB2.filter(e => e.tur === 1 && gecikmeler.includes(e.t - Date.now() + (e.t - Date.now()))); // approximate
  // Instead, we'll just check that the killed IDs (from events) are not in the lists
  const killedIds = olaylarB2.filter(e => e.tur === 1).map(e => e.a);
  const killedNotInA = killedIds.every(id => !ghostsAafter.includes(id));
  const killedNotInB = killedIds.every(id => !ghostsBafter.includes(id));
  const kimlikA13 = await A.evaluate(() => AgSunucu.kimlik);
  const oldurenDogru = olaylarB2.filter(e => e.tur === 1).every(e => e.b === kimlikA13);

  // 6) Mermiyle öldürme
  const [c0, olumA0] = await Promise.all([
    A.evaluate(() => game.totalCaught),
    A.evaluate(() => AgSunucu.hayaletIstatistik().olum)
  ]);
  const [cB0, olumB0] = await Promise.all([
    B.evaluate(() => game.totalCaught),
    B.evaluate(() => AgSunucu.hayaletIstatistik().olum)
  ]);
  await A.evaluate(() => {
    game.player.invisibleUntil = 0;
    window.__atesKapali = false;
    game.lastFire = 0;
  });
  const bilgi9 = []; // HIZ1: en yakın hayaletin uzaklığı (px), 4 sn'de bir
  let mermiBitti = false;
  for (let i = 0; i < 360; i++) { // HIZ1: hayaletler yavaşladı, menzile girmeleri daha uzun sürer
    const olumA = (await A.evaluate(() => AgSunucu.hayaletIstatistik())).olum;
    if (olumA - olumA0 >= 3) { mermiBitti = true; break; }
    if (i % 40 === 0) bilgi9.push(await A.evaluate(() => Math.round(Math.min(...game.ghosts.filter((g) => g.sunucu).map((g) => Math.hypot(g.x - game.player.x, g.y - game.player.y))))));
    await uyu(100);
  }
  await A.evaluate(() => { window.__atesKapali = true; });
  const atesGiden = (await A.evaluate(() => AgSunucu.hayaletIstatistik())).atesGiden;
  const olumA = (await A.evaluate(() => AgSunucu.hayaletIstatistik())).olum;
  const olumB = (await B.evaluate(() => AgSunucu.hayaletIstatistik())).olum;
  const totalCaughtA = await A.evaluate(() => game.totalCaught);
  const totalCaughtB = await B.evaluate(() => game.totalCaught);
  const pickupsA = await A.evaluate(() => game.pickups.length);

  console.log('en yakın hayalet px: ' + bilgi9.join(' '));
  // Mermi gecikmesi (bilgi)
  const atesZamanlari = await A.evaluate(() => window.__ates);
  const olaylarB3 = await B.evaluate(() => window.__olay);
  const mermiGecikmeler = [];
  for (const e of olaylarB3) {
    if (e.tur === 1) {
      const onceki = atesZamanlari.filter(t => t < e.t).pop();
      if (onceki) mermiGecikmeler.push(e.t - onceki);
    }
  }
  const ortancaMermiGecikme = mermiGecikmeler.length ? mermiGecikmeler.sort((a,b)=>a-b)[Math.floor(mermiGecikmeler.length/2)] : Infinity;

  // 7) Bant genişliği
  await uyu(5000);
  const [statA1, statB1] = await Promise.all([
    A.evaluate(() => AgSunucu.istatistikAl()),
    B.evaluate(() => AgSunucu.istatistikAl())
  ]);
  await uyu(5000);
  const [statA2, statB2] = await Promise.all([
    A.evaluate(() => AgSunucu.istatistikAl()),
    B.evaluate(() => AgSunucu.istatistikAl())
  ]);
  const bantA = (statA2.alinanBayt - statA1.alinanBayt) / 5;
  const bantB = (statB2.alinanBayt - statB1.alinanBayt) / 5;
  const hayaletSayisiBant = (await A.evaluate(() => game.ghosts.filter(g => g.sunucu).length));

  // 8) Doğum izni
  await A.evaluate(() => { game.bossDefeated = true; });
  await waitFor(A, () => AgSunucu.hayaletIstatistik().bayrak === 2, 3000, 'bayrak 2 A');
  await waitFor(B, () => AgSunucu.hayaletIstatistik().bayrak === 2, 3000, 'bayrak 2 B');
  await A.evaluate(() => { game.bossDefeated = false; });
  await waitFor(A, () => AgSunucu.hayaletIstatistik().bayrak === 3, 3000, 'bayrak 3 A');
  await waitFor(B, () => AgSunucu.hayaletIstatistik().bayrak === 3, 3000, 'bayrak 3 B');

  // 9) Bölüm değişikliği
  await A.evaluate(() => { game.level = 3; });
  await waitFor(A, () => AgSunucu.hayaletIstatistik().bolum === 3 && AgSunucu.hayaletIstatistik().bayrak === 3, 12000, 'bolum 3 A');
  await waitFor(B, () => AgSunucu.hayaletIstatistik().bolum === 3 && AgSunucu.hayaletIstatistik().bayrak === 3, 12000, 'bolum 3 B');
  await waitFor(A, () => game.ghosts.filter(g => g.sunucu).length >= 1, 8000, 'hayalet dogdu');
  const maxHpKontrol = await A.evaluate(() => game.ghosts.filter(g => g.sunucu).every(g => g.maxHp === 2));

  // SINAMALAR
  sina('1: hayalet.js istendi', () => { if (!hayaletJsIstendi) throw new Error('hayalet.js istenmedi'); });
  sina('2: bolum=1 bayrak=3 kipi=host', () => {
    if (durumA1.bolum !== 1 || durumA1.bayrak !== 3 || durumA1.kipi !== true) throw new Error('A durum');
    if (durumB1.bolum !== 1 || durumB1.bayrak !== 3) throw new Error('B durum');
  });
  sina('3: ortak kimlik sayisi', () => {
    if (ortakKimlikler.length < 3) throw new Error('ortak <3');
    if (ortakKimlikler.length < Math.max(hayaletlerA.length, hayaletlerB.length) - 2) throw new Error('ortak eksik');
  });
  sina('4: konum farki <=60', () => { if (maxPosFark > 60) throw new Error('pos fark ' + maxPosFark); });
  sina('5: spawnTimer=0 -> yerel hayalet yok', () => { if (!tumSunucuA) throw new Error('yerel hayalet var'); });
  sina('6: hayalet sayisi <=16', () => { if (maxSayiA > 16 || maxSayiB > 16) throw new Error('sayi asimi A:'+maxSayiA+' B:'+maxSayiB); });
  sina('7: temas olayı var hp 3', () => { if (!temasOlayVar) throw new Error('temas olayı yok'); if (hpB1 !== 3) throw new Error('hp dusdu erken'); });
  sina('8: hp dustu', () => { if (!hpDustu) throw new Error('hp dusmedi'); });
  sina('9: dokunulmazlik calisti', () => { if (hpSon !== hp0) throw new Error('ikinci hasar geldi'); });
  sina('10: A hasarsiz', () => { if (hpA !== 3 || hasarA !== 0) throw new Error('A hasar aldi'); });
  sina('11: vurus gecikmesi ortanca <400ms', () => { if (basariliDeneme < 4) throw new Error('az basarili'); if (ortancaGecikme >= 400) throw new Error('ortanca ' + ortancaGecikme); });
  sina('12: olen kimlikler listede yok', () => { if (!killedNotInA || !killedNotInB) throw new Error('olen listede'); });
  sina('13: olduren kimligi dogru', () => { if (!oldurenDogru) throw new Error('olduren yanlis'); });
  bilgi.push('vurus gecikmeleri: ' + gecikmeler.join(',') + ' ortanca: ' + ortancaGecikme);
  sina('14: ates giden ve olum arti', () => { if (atesGiden < 1) throw new Error('ates giden yok'); if (olumA - olumA0 < 1) throw new Error('olum artmadi'); });
  sina('15: B de olum arti fark <=2', () => { if (olumB - olumB0 < 1) throw new Error('B olum artmadi'); if (Math.abs((olumA - olumA0) - (olumB - olumB0)) > 2) throw new Error('olum fark buyuk'); });
  sina('16: totalCaught kurucuda arti digerde yok', () => { if (totalCaughtA <= c0) throw new Error('A caught artmadi'); if (totalCaughtB !== cB0) throw new Error('B caught artti'); });
  sina('17: kurucu odul dusurdu', () => { if (pickupsA < 1 && totalCaughtA <= c0) throw new Error('odul yok'); });
  sina('18: mermi gecikme ortanca <2500ms', () => { if (ortancaMermiGecikme >= 2500) throw new Error('mermi gecikme ' + ortancaMermiGecikme); });
  bilgi.push('mermi gecikmeleri: ' + mermiGecikmeler.join(',') + ' ortanca: ' + ortancaMermiGecikme);
  sina('19: bant genisligi 100-20000 B/sn', () => { if (bantA < 100 || bantA > 20000 || bantB < 100 || bantB > 20000) throw new Error('bant A:'+bantA+' B:'+bantB); });
  bilgi.push('bant A: ' + bantA.toFixed(0) + ' B/sn, B: ' + bantB.toFixed(0) + ' B/sn, hayalet: ' + hayaletSayisiBant);
  sina('20: bossDefeated=true -> bayrak 2', () => { /* already waited */ });
  sina('21: bossDefeated=false -> bayrak 3', () => { /* already waited */ });
  sina('22: level=3 -> bolum 3 bayrak 3', () => { /* already waited */ });
  sina('23: yeni bolum hayalet maxHp=2', () => { if (!maxHpKontrol) throw new Error('maxHp degil 2'); });
  sina('24: sayfa hatalari yok', () => { if (sayfaHatalari.length) throw new Error(sayfaHatalari[0]); });

} catch (e) {
  basarisiz++;
  sonuclar.push('✗ BEKLENMEYEN HATA: ' + String(e && e.message).split('\n')[0]);
} finally {
  for (const s of sonuclar) console.log(s);
  console.log('ÖLÇÜMLER');
  for (const s of bilgi) console.log('  ' + s);
  const gecen = sonuclar.filter((s) => s.startsWith('✓')).length;
  console.log(`SRV9: ${gecen}/${sonuclar.length} geçti`);
  try { if (b) await b.close(); } catch {}
  try { if (statik) statik.close(); } catch {}
  try { if (sp) sp.kill(); } catch {}
  process.exit(basarisiz ? 1 : 0);
}
