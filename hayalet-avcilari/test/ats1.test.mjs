// Hayalet Avcıları — ATS1: hayalet atış şekilleri (www/hayalet-atis.js): bölüme göre tür açılması, parabol / büyü / yuvarlanan top / dinamit,
// oyuncu mermisi etkileşimi, Kalkan Totemi, çevrimiçi paketleme (kural dosyasında YENİ ALAN YOK), belirlenimlilik, az hareket, sayfa hatası.
// Çalıştırma: node test/ats1.test.mjs   (ATS1_PNG=<klasör> verilirse ekran görüntüleri o klasöre kaydedilir)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const WWW = path.join(KOK, 'www');
const PNG = process.env.ATS1_PNG || '/tmp/claude-0/-home-user/814d5ae9-595f-526b-863f-b830bf5007a1/scratchpad/ats1';
fs.mkdirSync(PNG, { recursive: true });
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4' };
const sonuclar = [];
async function sina(ad, fn) {
  try { await fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); }
}
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
const hatalar = [];

async function sayfa(en = 844, boy = 390, azHareket = false, dil = 'tr', karanlik = false) {
  const ctx = await b.newContext({ viewport: { width: en, height: boy }, hasTouch: true, reducedMotion: azHareket ? 'reduce' : 'no-preference', colorScheme: karanlik ? 'dark' : 'light' });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => hatalar.push(`${en}x${boy}: ${e.stack || e.message}`));
  await p.addInitScript((d) => {
    localStorage.setItem('hayaletAvcilariDil', d);
    localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  }, dil);
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof atisAt === 'function' && !!GORSEL_LISTESI);
  await p.evaluate(() => {
    window.requestAnimationFrame = () => 0; // döngü elle sürülür: deterministik
    window.__sahne = (ek = {}) => {
      save.playerName = save.playerName || 'Deniz';
      startGame(); game.paused = false; game.running = true; game.spawnTimer = 1e9; game.bot = null; game.bossSpawnTimer = 1e9;
      game.level = ek.level ?? 9;
      game.walls = []; game.waters = []; game.spikes = []; game.lavas = [];
      game.ghosts = []; game.pickups = []; game.projectiles = []; game.enemyProjectiles = []; game.effects = []; game.particles = [];
      const P = game.player; P.dead = false; P.invuln = 0; P.hp = 99; P.maxHp = 99; P.range = 0; game.pet = null; game.lastFire = 1e12;
      P.x = game.worldW / 2; P.y = game.worldH / 2;
      game.camera.x = P.x - game.W / 2; game.camera.y = P.y - game.H / 2;
      window.__t = performance.now();
      return P;
    };
    // Atıcı: kendiliğinden bir kez atar (fireRate büyük), hareketsiz
    window.__atici = (dx, dy, tur) => {
      const P = game.player, g = { x: P.x + dx, y: P.y + dy, r: 22, speed: 0, hp: 9, maxHp: 9, size: 40, isShooter: true, canShoot: true, fireRate: 1e9, nextShot: 0, atisTur: tur };
      game.ghosts.push(g); return g;
    };
    window.__dinamitci = (dx, dy) => {
      const P = game.player, g = { x: P.x + dx, y: P.y + dy, r: 22, speed: 0, hp: 9, maxHp: 9, size: 40, _din: true, _dinBekle: 0 };
      game.ghosts.push(g); return g;
    };
    window.__ilerle = (sn, fn, dt = 1 / 60) => { const n = Math.round(sn / dt); for (let i = 0; i < n; i++) { window.__t += dt * 1000; update(dt, window.__t); if (fn) fn(i); } };
    window.__oyuncuMermisi = (x, y) => game.projectiles.push({ x, y, vx: 0, vy: 0, life: 1, dmg: 1, charKey: 'kinkin', oyuncuMermisi: true });
  });
  return p;
}

try {
  const p = await sayfa();
  if (process.env.ATS1_DBG) { // hata ayıklama: ATS1_DBG='(() => {...})()' tek ifade çalıştırılır
    console.log(JSON.stringify(await p.evaluate(process.env.ATS1_DBG)), hatalar); await b.close(); sunucu.close(); process.exit(0);
  }

  // ---------------- 1) açılma ve belirlenimlilik ----------------
  const ac = await p.evaluate(() => {
    const o = { normal: {}, bolge: {}, tur: {} };
    for (const L of [1, 2, 3, 4, 5, 6, 7, 8, 9, 14]) o.normal[L] = Object.entries(atisAcik(L, 0)).filter(([, v]) => v).map(([k]) => k);
    for (const B of [1, 2, 3, 4, 5]) o.bolge[B] = Object.entries(atisAcik(1, B)).filter(([, v]) => v).map(([k]) => k);
    for (const L of [1, 2, 3, 5, 7, 9]) { const s = new Set(); for (let id = 1; id <= 300; id++) s.add(atisTuru(id, L, 0)); o.tur[L] = [...s].sort(); }
    o.bolgeTur = (() => { const s = new Set(); for (let id = 1; id <= 300; id++) s.add(atisTuru(id, 1, 3)); return [...s].sort(); })();
    o.ayni = Array.from({ length: 50 }, (_, i) => atisTuru(i + 1, 7, 0)).join() === Array.from({ length: 50 }, (_, i) => atisTuru(i + 1, 7, 0)).join();
    o.farkliBolum = Array.from({ length: 80 }, (_, i) => atisTuru(i + 1, 7, 0) !== atisTuru(i + 1, 9, 0)).some(Boolean);
    let din = 0; for (let id = 1; id <= 1000; id++) if (atisDinamitci(id, 9, 0)) din++;
    o.din = din;
    o.dinL8 = (() => { let n = 0; for (let id = 1; id <= 300; id++) if (atisDinamitci(id, 8, 0)) n++; return n; })();
    o.dinBolge4 = (() => { let n = 0; for (let id = 1; id <= 300; id++) if (atisDinamitci(id, 1, 4)) n++; return n; })();
    o.dinBolge5 = (() => { let n = 0; for (let id = 1; id <= 300; id++) if (atisDinamitci(id, 1, 5)) n++; return n; })();
    return o;
  });
  await sina('1) açılma: L1-2 yalnız düz; L3+ parabol; L5+ büyü; L7+ top; L9+ dinamit (DENGE.atis.esik)', () => {
    assert.deepEqual(ac.normal[1], []); assert.deepEqual(ac.normal[2], []);
    assert.deepEqual(ac.normal[3], ['parabol']); assert.deepEqual(ac.normal[4], ['parabol']);
    assert.deepEqual(ac.normal[5], ['parabol', 'buyu']); assert.deepEqual(ac.normal[7], ['parabol', 'buyu', 'top']);
    assert.deepEqual(ac.normal[8], ['parabol', 'buyu', 'top']); assert.deepEqual(ac.normal[9], ['parabol', 'buyu', 'top', 'dinamit']);
  });
  await sina('1b) Yolculuk bölgesi: 2+ parabol, 3+ büyü, 4+ top, 5+ dinamit', () => {
    assert.deepEqual(ac.bolge[1], []); assert.deepEqual(ac.bolge[2], ['parabol']); assert.deepEqual(ac.bolge[3], ['parabol', 'buyu']);
    assert.deepEqual(ac.bolge[4], ['parabol', 'buyu', 'top']); assert.deepEqual(ac.bolge[5], ['parabol', 'buyu', 'top', 'dinamit']);
    assert.deepEqual(ac.bolgeTur, ['buyu', 'duz', 'parabol']);
    assert.equal(ac.dinBolge4, 0); assert.ok(ac.dinBolge5 > 0);
  });
  await sina('1c) atıcı türleri: L1-2 hep düz; L3 düz+parabol; L5 +büyü; L7 +top (dinamit atıcı türü değil)', () => {
    assert.deepEqual(ac.tur[1], ['duz']); assert.deepEqual(ac.tur[2], ['duz']); assert.deepEqual(ac.tur[3], ['duz', 'parabol']);
    assert.deepEqual(ac.tur[5], ['buyu', 'duz', 'parabol']); assert.deepEqual(ac.tur[7], ['buyu', 'duz', 'parabol', 'top']); assert.deepEqual(ac.tur[9], ['buyu', 'duz', 'parabol', 'top']);
  });
  await sina('1d) aynı tohum aynı tür; bölüm değişince dağılım değişir; dinamitçi yüzde ≈ 15, L8\'de yok', () => {
    assert.equal(ac.ayni, true); assert.equal(ac.farkliBolum, true);
    assert.ok(ac.din > 110 && ac.din < 190, `din ${ac.din}`); assert.equal(ac.dinL8, 0);
  });
  await sina('1e) yeni dosyada Math.random yok', () => {
    const kod = fs.readFileSync(path.join(WWW, 'hayalet-atis.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    assert.ok(!/Math\.random/.test(kod));
  });

  // ---------------- 2) parabol ----------------
  const pb = await p.evaluate(() => {
    const P = __sahne({ level: 3 }); __atici(260, -40, 'parabol');
    const iz = []; const hp0 = P.hp;
    __ilerle(0.1);
    const q0 = game.enemyProjectiles[0];
    const ilk = q0 ? { tur: q0.tur, tx: q0.tx, ty: q0.ty, sx: q0.sx } : null;
    const hedef = { x: P.x, y: P.y };
    __ilerle(1.6, () => { const q = game.enemyProjectiles.find((e) => e.tur === 2); if (q) iz.push({ x: q.x, y: q.y, z: atisYukseklik(q), u: q.t / q.T }); });
    const bitti = game.enemyProjectiles.filter((e) => e.tur === 2).length;
    return { ilk, hedef, iz, bitti, hpFark: hp0 - P.hp, leke: atisDurum().efekt.length, tepe: DENGE.atis.parabol.tepe };
  });
  await sina('2) parabol: oyuncunun yerine atılır; yay yüksekliği tepeye çıkıp iner; izdüşüm düzgün ilerler', () => {
    assert.equal(pb.ilk.tur, 2); assert.ok(Math.abs(pb.ilk.tx - pb.hedef.x) < 2); assert.ok(pb.iz.length > 40);
    const zmax = Math.max(...pb.iz.map((i) => i.z)); assert.ok(Math.abs(zmax - pb.tepe) / pb.tepe < 0.08, `zmax ${zmax}`);
    for (let i = 1; i < pb.iz.length; i++) assert.ok(pb.iz[i].x <= pb.iz[i - 1].x + 1e-6, 'x tekdüze (hedef solda)');
    const orta = pb.iz.find((i) => i.u > 0.48 && i.u < 0.52); assert.ok(orta && orta.z > pb.tepe * 0.95);
    assert.equal(pb.bitti, 0);
  });
  await sina('2b) parabol: yere değince alan hasarı (1) ve sıçrama lekesi; yerinde duran oyuncu vurulur', () => {
    assert.equal(pb.hpFark, 1); assert.ok(pb.leke >= 1);
  });
  const pb2 = await p.evaluate(() => {
    const P = __sahne({ level: 3 }); __atici(260, 0, 'parabol');
    __ilerle(0.1); const hp0 = P.hp;
    P.x -= 160; // kaçış: halka yarıçapı 40
    __ilerle(1.6);
    const hpFark = hp0 - P.hp;
    // duvarın üstünden geçer
    const P2 = __sahne({ level: 3 }); game.walls = [{ x: P2.x + 100, y: P2.y - 300, w: 60, h: 600 }]; __atici(260, 0, 'parabol');
    __ilerle(0.1); let duvardaVar = false;
    __ilerle(0.6, () => { const e = game.enemyProjectiles.find((m) => m.tur === 2); if (e && e.x > P2.x + 90 && e.x < P2.x + 170) duvardaVar = true; });
    return { hpFark, duvardaVar };
  });
  await sina('2c) parabol: kaçan oyuncu hasar almaz; havadaki top duvarın üstünden geçer', () => { assert.equal(pb2.hpFark, 0); assert.equal(pb2.duvardaVar, true); });
  const pb3 = await p.evaluate(() => {
    __sahne({ level: 3 }); __atici(260, 0, 'parabol'); __ilerle(0.1);
    const e = game.enemyProjectiles[0]; __oyuncuMermisi(e.x, e.y); __ilerle(0.05);
    return { hala: game.enemyProjectiles.some((m) => m.tur === 2) };
  });
  await sina('2d) parabol: oyuncu mermisi havadaki topu vuramaz (üstten geçer)', () => assert.equal(pb3.hala, true));
  const pb4 = await p.evaluate(() => {
    const out = {};
    __sahne({ level: 3 }); __atici(260, 0, 'parabol'); __ilerle(0.1);
    const say = { n: 0 }; const orijinal = window.gorselKutuya;
    window.gorselKutuya = function (ctx, k, ...r) { if (k === 'atis-hedef') say.n++; return orijinal.call(this, ctx, k, ...r); };
    render(); out.erken = say.n; say.n = 0;
    __ilerle(0.9); render(); out.gec = say.n;
    window.gorselKutuya = orijinal;
    return out;
  });
  await sina('2e) parabol: hedef halkası uçuşun son 0,6 sn\'sinde görünür (erken yok, geç var)', () => { assert.equal(pb4.erken, 0); assert.ok(pb4.gec >= 1, JSON.stringify(pb4)); });

  // ---------------- 3) büyü ----------------
  const by = await p.evaluate(() => {
    const P = __sahne({ level: 5 }); __atici(300, 0, 'buyu'); __ilerle(0.05);
    const e = () => game.enemyProjectiles.find((m) => m.tur === 3);
    const aciKaydi = []; let onceki = null, yok = -1;
    for (let i = 0; i < 200 && e(); i++) { // oyuncu yukarı kaçar: güdüm eğriyi büker ama dönüş hızı sınırlı
      P.y -= 1.6; P.x -= 0.4; __ilerle(1 / 60);
      const q = e(); if (!q) { yok = (i + 1) / 60; break; }
      const a = Math.atan2(q.vy, q.vx);
      if (onceki !== null) { let d = a - onceki; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; aciKaydi.push(Math.abs(d) * 60); }
      onceki = a;
    }
    return { maxDonus: Math.max(...aciKaydi), yok: yok + 0.05, donus: DENGE.atis.buyu.donus };
  });
  await sina('3) büyü: güdümlü ama dönüş hızı sınırlı (≤ DENGE donus), 2,5 sn ömür sonunda söner', () => {
    assert.ok(by.maxDonus <= by.donus + 0.05, `max dönüş ${by.maxDonus}`); assert.ok(by.maxDonus > 0.2, 'güdüm var');
    assert.ok(by.yok > 2.3 && by.yok < 2.7, `ömür ${by.yok}`);
  });
  const by2 = await p.evaluate(() => {
    __sahne({ level: 5 }); __atici(300, 0, 'buyu'); __ilerle(0.05);
    const e = game.enemyProjectiles.find((m) => m.tur === 3); __oyuncuMermisi(e.x, e.y); __ilerle(0.03);
    const sondu = !game.enemyProjectiles.some((m) => m.tur === 3);
    const P = __sahne({ level: 5 }); __atici(200, 0, 'buyu'); const hp0 = P.hp; __ilerle(1.6);
    return { sondu, hpFark: hp0 - P.hp };
  });
  await sina('3b) büyü: oyuncu mermisi söndürür; değerse 1 hasar', () => { assert.equal(by2.sondu, true); assert.equal(by2.hpFark, 1); });

  // ---------------- 4) yuvarlanan top ----------------
  const tp = await p.evaluate(() => {
    const P = __sahne({ level: 7 });
    game.walls = [{ x: P.x - 300, y: P.y - 900, w: 40, h: 1800 }, { x: P.x + 260, y: P.y - 900, w: 40, h: 1800 }];
    __atici(-150, 0, 'top');
    __ilerle(0.05); const e = () => game.enemyProjectiles.find((m) => m.tur === 4);
    const ilk = e() && { vx: e().vx, hp: e().hp };
    let son = 0;
    P.invuln = 1e9; P.y += 400; // topun yolundan çek (hasar yok)
    __ilerle(8, () => { const q = e(); if (q) son = q.seke; });
    return { ilk, seke: son, kaldi: !!e(), azami: DENGE.atis.top.seke };
  });
  await sina('4) top: düz yuvarlanır, duvardan en çok 2 kez seker, sonra ufalanır', () => {
    assert.ok(tp.ilk.vx !== 0); assert.equal(tp.ilk.hp, 2); assert.equal(tp.seke, tp.azami, `seke ${tp.seke}`); assert.equal(tp.kaldi, false);
  });
  const tp2 = await p.evaluate(() => {
    __sahne({ level: 7 }); __atici(300, 0, 'top'); __ilerle(0.05);
    const e = game.enemyProjectiles.find((m) => m.tur === 4);
    __oyuncuMermisi(e.x, e.y); __ilerle(0.02); const bir = game.enemyProjectiles.find((m) => m.tur === 4);
    const hp1 = bir ? bir.hp : null;
    const e2 = game.enemyProjectiles.find((m) => m.tur === 4); __oyuncuMermisi(e2.x, e2.y); __ilerle(0.02);
    return { hp1, kirildi: !game.enemyProjectiles.some((m) => m.tur === 4) };
  });
  await sina('4b) top: oyuncu mermisi 2 vuruşta kırar (ilk vuruşta kalır)', () => { assert.equal(tp2.hp1, 1); assert.equal(tp2.kirildi, true); });
  const tp3 = await p.evaluate(() => {
    const P = __sahne({ level: 7 }); __atici(250, 0, 'top'); const hp0 = P.hp; __ilerle(2);
    const a = { hasar: hp0 - P.hp, kaldi: game.enemyProjectiles.some((m) => m.tur === 4) };
    const P2 = __sahne({ level: 7 }); __atici(250, 0, 'top'); const hp1 = P2.hp; __ilerle(0.05); P2.y += 200; __ilerle(2);
    return { a, kacan: hp1 - P2.hp };
  });
  await sina('4c) top: çarparsa 1 hasar ve ufalanır; yoldan çekilen oyuncuya hasar yok', () => { assert.equal(tp3.a.hasar, 1); assert.equal(tp3.a.kaldi, false); assert.equal(tp3.kacan, 0); });

  // ---------------- 5) dinamit ----------------
  const dn = await p.evaluate(() => {
    const P = __sahne({ level: 9 });
    const g = __dinamitci(250, 0);
    __ilerle(0.1); const d = game.enemyProjectiles.find((m) => m.tur === 5);
    const out = { var: !!d, konum: d && Math.hypot(d.x - g.x, d.y - g.y) };
    let patSay = 0; const eskiPat = window.aePatlamaEkle; window.aePatlamaEkle = function (...a) { patSay++; return eskiPat.apply(this, a); };
    __ilerle(1.0); out.sayi = game.enemyProjectiles.filter((m) => m.tur === 5).length; // en çok 1 aktif
    P.x -= 400; P.invuln = 1e9; // yarıçapın dışında
    let patZaman = -1; const t0 = window.__t;
    __ilerle(1.2, () => { if (patZaman < 0 && d.pat > 0) patZaman = (window.__t - t0) / 1000 + 1.1; });
    out.patZaman = patZaman; out.hayaletHp = g.hp;
    window.aePatlamaEkle = eskiPat; out.bomba = patSay; out.iz = AE.izler ? AE.izler.length : -1;
    __ilerle(0.4); out.sonra = game.enemyProjectiles.filter((m) => m.tur === 5).length;
    return out;
  });
  await sina('5) dinamit: hayalet giderken bırakır, en çok 1 aktif, ≈1,8 sn sonra patlar (BOM1 patlaması + IZ2 izi), hayalete zarar vermez', () => {
    assert.equal(dn.var, true); assert.ok(dn.konum < 2); assert.equal(dn.sayi, 1);
    assert.ok(dn.patZaman > 1.7 && dn.patZaman < 2.0, `patlama ${dn.patZaman}`); assert.equal(dn.hayaletHp, 9);
    assert.ok(dn.bomba >= 1 && dn.iz >= 1, JSON.stringify(dn)); assert.equal(dn.sonra, 0);
  });
  const dn2 = await p.evaluate(() => {
    const kur = (dx) => { const P = __sahne({ level: 9 }); const g = __dinamitci(dx, 0); __ilerle(0.05); return { P, g, d: game.enemyProjectiles.find((m) => m.tur === 5) }; };
    const o = {};
    let k = kur(30); k.P.x = k.d.x; k.P.y = k.d.y; let hp0 = k.P.hp; __ilerle(2.2); o.icinde = hp0 - k.P.hp; // dinamitin yanında durur: vurulur
    k = kur(30); hp0 = k.P.hp; k.P.x = k.d.x + 300; __ilerle(2.2); o.disinda = hp0 - k.P.hp; // kaçar: vurulmaz
    k = kur(100); k.P.x = k.d.x + 40; k.g.x += 400; hp0 = k.P.hp; const gh0 = k.g.hp; __ilerle(2.2); o.yaricap = hp0 - k.P.hp; o.hayalet = gh0 - k.g.hp;
    return o;
  });
  await sina('5b) dinamit: yarıçap 70 içinde kalan oyuncu 1 hasar alır, kaçan almaz; hayalet zarar görmez', () => { assert.equal(dn2.icinde, 1); assert.equal(dn2.disinda, 0); assert.equal(dn2.yaricap, 1); assert.equal(dn2.hayalet, 0); });
  const dn3 = await p.evaluate(() => {
    const P = __sahne({ level: 9 }); __dinamitci(250, 0);
    __ilerle(0.05); const d = game.enemyProjectiles.find((m) => m.tur === 5);
    const komsu = { x: d.x + 30, y: d.y, r: 22, speed: 0, hp: 9, maxHp: 9, size: 40 }; game.ghosts.push(komsu);
    P.x -= 500; P.invuln = 1e9; __oyuncuMermisi(d.x, d.y); __ilerle(0.03);
    return { erken: d.pat > 0, t: d.t, komsuHp: komsu.hp, mermi: game.projectiles.length };
  });
  await sina('5c) oyuncu mermisi dinamiti erken patlatır (hayaletlere zarar verebilir)', () => { assert.equal(dn3.erken, true); assert.ok(dn3.t < 0.5); assert.ok(dn3.komsuHp < 9, `komşu ${dn3.komsuHp}`); assert.equal(dn3.mermi, 0); });

  // ---------------- 6) Kalkan Totemi ----------------
  const ka = await p.evaluate(() => {
    const out = {};
    const P = __sahne({ level: 9 });
    const ck = save.selectedChar, u = save.upgradesByChar[ck]; u.speed = u.damage = u.fireRate = u.range = 10; save.totemGorulen = {};
    totemKullan('kalkan'); __ilerle(0.2);
    const S = totemDurum().t.kalkan; out.var = !!S;
    for (const [tur, ad] of [[2, 'parabol'], [3, 'buyu'], [4, 'top']]) {
      game.enemyProjectiles = [];
      game.enemyProjectiles.push({ x: S.x + 60, y: S.y, vx: 0, vy: 0, life: 5, isBoss: false, tur, t: 0.3, T: 1.25, sx: S.x + 60, sy: S.y, tx: S.x + 60, ty: S.y, hp: 2, seke: 0 });
      __ilerle(0.1); out[ad] = game.enemyProjectiles.length;
    }
    game.enemyProjectiles = [];
    const d = { x: S.x + 50, y: S.y, vx: 0, vy: 0, life: 99, isBoss: false, tur: 5, t: 0, pat: 0 }; game.enemyProjectiles.push(d);
    P.x = S.x + 50; P.y = S.y; P.invuln = 0; const hp0 = P.hp; __ilerle(0.2);
    out.dinamit = game.enemyProjectiles.length; out.dinamitHasar = hp0 - P.hp;
    return out;
  });
  await sina('6) Kalkan Totemi: parabol, büyü ve topu söndürür; aurada dinamit söner (patlamaz, hasar vermez)', () => {
    assert.equal(ka.var, true); assert.equal(ka.parabol, 0); assert.equal(ka.buyu, 0); assert.equal(ka.top, 0);
    assert.equal(ka.dinamit, 0); assert.equal(ka.dinamitHasar, 0);
  });

  // ---------------- 7) çevrimiçi paketleme ----------------
  const kural = JSON.parse(fs.readFileSync(path.join(KOK, 'firebase', 'database.rules.json'), 'utf8'));
  const eKural = kural.rules.rooms.$roomId.state.e.$i;
  const izinli = Object.keys(eKural).filter((k) => !k.startsWith('$')).sort();
  const pk = await p.evaluate(async () => {
    const P = __sahne({ level: 9 });
    online.mode = 'host'; online.uid = 'h'; online.roomId = 'ABC234'; online.remotePlayers = {};
    const gonderilen = []; rtdb.patch = async (yol, govde) => { gonderilen.push(JSON.parse(JSON.stringify(govde))); return true; };
    __atici(260, 0, 'parabol'); __atici(0, 250, 'buyu'); __atici(-250, 0, 'top'); __dinamitci(0, -200);
    __ilerle(0.4);
    await durumuGonder();
    const e = gonderilen[0].e;
    const tipler = e.map((o) => Math.floor(o.isBoss)).sort();
    const par = game.enemyProjectiles.find((m) => m.tur === 2);
    online.mode = null; online.roomId = null;
    return { e, tipler, par: { x: par.x, y: par.y, tx: par.tx, ty: par.ty } };
  });
  await sina('7) paketleme: e öğesinde yalnız i,x,y,vx,vy,isBoss; hepsi sayı; kural dosyası yeni alan içermez ve değişmedi', () => {
    assert.deepEqual(izinli, ['i', 'isBoss', 'vx', 'vy', 'x', 'y']); assert.equal(eKural.$other['.validate'], false);
    for (const o of pk.e) { assert.deepEqual(Object.keys(o).sort(), izinli); for (const v of Object.values(o)) assert.equal(typeof v, 'number'); }
    assert.equal(execSync('git status --porcelain firebase/', { cwd: KOK }).toString().trim(), '');
  });
  await sina('7b) paketleme: dört tür tür koduyla gider (isBoss 2.xx parabol, 3 büyü, 4.h top, 5.xx dinamit)', () => { assert.deepEqual(pk.tipler, [2, 3, 4, 5]); });
  const ist = await p.evaluate((pk) => {
    const P = __sahne({ level: 9 });
    online.mode = 'client'; online.uid = 'ben'; online.roomId = 'ABC234'; online.cachedRoom = { hostUid: 'h', players: { h: { lastSeen: 1 } }, yj: 1 };
    durumGeldi({ g: [], e: pk.e, lvl: 9, bd: 0, bt: 0, lt: 0, p: [] });
    const L = game.enemyProjectiles, par = L.find((m) => m.tur === 2);
    const o = { turler: L.map((m) => m.tur).sort(), boss: L.some((m) => m.isBoss), parTx: par._tx, parTy: par._ty, top: L.find((m) => m.tur === 4).hp, beklenen: { tx: pk.par.tx, ty: pk.par.ty } };
    P.x = par._tx; P.y = par._ty; P.invuln = 0; const hp0 = P.hp;
    for (let i = 0; i < 90; i++) { window.__t += 1000 / 60; atisGuncelle(1 / 60, window.__t); }
    o.istemciHasar = hp0 - P.hp; o.indi = par._indi;
    L.length = 0; const dd = { _idx: 77, x: P.x, y: P.y, vx: 0, vy: 0, life: 1, tur: 5, pat: 0.1, _fr: 0.95 }; L.push(dd); P.invuln = 0; const hp1 = P.hp;
    atisGuncelle(1 / 60, window.__t); o.dinHasar = hp1 - P.hp;
    render();
    online.mode = null; online.cachedRoom = null; online.roomId = null;
    return o;
  }, pk);
  await sina('7c) istemci: tür ve hedef paketten doğru çözülür (kurucuyla ±4 px), boss mermisi sanılmaz; iniş ve patlama hasarı yerelde kendi oyuncusuna', () => {
    assert.deepEqual(ist.turler, [2, 3, 4, 5]); assert.equal(ist.boss, false);
    assert.ok(Math.abs(ist.parTx - ist.beklenen.tx) < 4 && Math.abs(ist.parTy - ist.beklenen.ty) < 4, JSON.stringify(ist));
    assert.equal(ist.top, 2); assert.equal(ist.indi, true); assert.equal(ist.istemciHasar, 1); assert.equal(ist.dinHasar, 1);
  });
  const ist2 = await p.evaluate(() => {
    const P = __sahne({ level: 9 }); online.mode = 'client'; online.uid = 'u1'; online.pendingEvents = [];
    const top = { _idx: 5, x: P.x + 100, y: P.y, vx: 0, vy: 0, life: 1, tur: 4, hp: 2 }; game.enemyProjectiles.push(top);
    __oyuncuMermisi(top.x, top.y); update(1 / 60, window.__t += 16);
    const bir = { ev: online.pendingEvents.length, kalir: game.enemyProjectiles.includes(top), vuran: online.vuranlar.has(5) };
    __oyuncuMermisi(top.x, top.y); update(1 / 60, window.__t += 16);
    const iki = { ev: online.pendingEvents.length, kalir: game.enemyProjectiles.includes(top), vuran: online.vuranlar.has(5) };
    online.mode = 'host'; online.pendingEvents = []; game.enemyProjectiles = [];
    const h = { id: 9, x: 0, y: 0, vx: 0, vy: 0, life: 5, tur: 4, hp: 2, isBoss: false }; game.enemyProjectiles.push(h);
    applyHostEvent({ type: 'mermi', gi: 9, by: 'u1' }); const k1 = game.enemyProjectiles.length;
    applyHostEvent({ type: 'mermi', gi: 9, by: 'u1' }); const k2 = game.enemyProjectiles.length;
    game.enemyProjectiles = [];
    const dm = { id: 10, x: P.x + 900, y: P.y, vx: 0, vy: 0, life: 99, tur: 5, t: 0.2, pat: 0, isBoss: false }; game.enemyProjectiles.push(dm);
    applyHostEvent({ type: 'mermi', gi: 10, by: 'u1' }); const dpat = dm.pat > 0;
    online.mode = null;
    return { bir, iki, k1, k2, dpat };
  });
  await sina('7d) istemci vuruşları: top ilk vuruşta kalır ve olay gider, ikincisinde gizlenir; kurucuda iki olay topu kırar, dinamit olayla erken patlar', () => {
    assert.equal(ist2.bir.ev, 1); assert.equal(ist2.bir.kalir, true); assert.equal(ist2.bir.vuran, false);
    assert.equal(ist2.iki.ev, 2); assert.equal(ist2.iki.vuran, true);
    assert.equal(ist2.k1, 1); assert.equal(ist2.k2, 0); assert.equal(ist2.dpat, true);
  });

  // ---------------- 8) az hareket ve kalabalık ----------------
  const pa = await sayfa(844, 390, true);
  const az = await pa.evaluate(() => {
    const P = __sahne({ level: 9 }); __atici(260, 0, 'top'); __atici(-260, 0, 'buyu'); __atici(0, 260, 'parabol'); __dinamitci(0, -250);
    P.invuln = 1e9; game.particles = []; __ilerle(1.2);
    const parcacik = game.particles.length;
    render();
    return { az: aeAzHareket(), parcacik, mermi: game.enemyProjectiles.length };
  });
  await sina('8) az hareket: toz/kıvılcım parçacığı üretilmez, çizim hatasız', () => { assert.equal(az.az, true); assert.ok(az.parcacik < 25, `parçacık ${az.parcacik}`); assert.ok(az.mermi >= 3); });
  await pa.context().close();
  const pn = await sayfa(844, 390, false);
  const kalab = await pn.evaluate(() => {
    const P = __sahne({ level: 9 }); P.invuln = 1e9;
    for (let i = 0; i < 20; i++) game.enemyProjectiles.push({ x: P.x + 80 + i * 6, y: P.y + 30, vx: 0, vy: 0, life: 5, isBoss: false, tur: 4, hp: 2, seke: 0, id: 500 + i });
    game.particles = []; __ilerle(0.5);
    return { toz: game.particles.length, kalabalik: atisKalabalik() };
  });
  const havuz = await pn.evaluate(() => {
    __sahne({ level: 7 }); const g = __atici(200, 0, 'top');
    for (let i = 0; i < DENGE.atis.tavan.top; i++) game.enemyProjectiles.push({ x: game.player.x - 700, y: game.player.y + 300, vx: 0, vy: 0, life: 9, tur: 4, hp: 2, seke: 0, donus: 0 });
    const n0 = game.enemyProjectiles.length; __ilerle(0.2);
    return { n0, n1: game.enemyProjectiles.length, ertelendi: g.nextShot > window.__t };
  });
  await sina('8b) kalabalıkta (>14 mermi) toz durur; tür havuzu dolunca yeni atış yapılmaz, ertelenir', () => {
    assert.equal(kalab.kalabalik, true); assert.equal(kalab.toz, 0);
    assert.equal(havuz.n1, havuz.n0); assert.equal(havuz.ertelendi, true);
  });
  await pn.context().close();

  // ---------------- 9) ekran görüntüleri (390×844) ----------------
  const pe = await sayfa(390, 844, false);
  async function kare(ad, hazirla, sn) {
    await pe.evaluate(hazirla);
    await pe.evaluate((sn) => { __ilerle(sn); render(); }, sn);
    await pe.screenshot({ path: path.join(PNG, `ats1-${ad}.png`) });
  }
  await kare('parabol-havada', () => { const P = __sahne({ level: 3 }); P.invuln = 1e9; __atici(150, -120, 'parabol'); }, 0.62);
  await kare('parabol-hedef-halkasi', () => { const P = __sahne({ level: 3 }); P.invuln = 1e9; __atici(150, -120, 'parabol'); }, 0.98);
  await kare('parabol-sicrama', () => { const P = __sahne({ level: 3 }); P.invuln = 1e9; __atici(150, -120, 'parabol'); }, 1.4);
  await kare('buyu', () => { const P = __sahne({ level: 5 }); P.invuln = 1e9; __atici(150, 0, 'buyu'); }, 0.6);
  await kare('top', () => { const P = __sahne({ level: 7 }); P.invuln = 1e9; __atici(-150, 80, 'top'); }, 0.5);
  await kare('dinamit-geri-sayim', () => { const P = __sahne({ level: 9 }); P.invuln = 1e9; __dinamitci(110, -60); }, 1.0);
  await kare('dinamit-patlama', () => { const P = __sahne({ level: 9 }); P.invuln = 1e9; __dinamitci(110, -60); }, 1.95);
  await kare('hepsi', () => { const P = __sahne({ level: 9 }); P.invuln = 1e9; __atici(150, -120, 'parabol'); __atici(-150, -100, 'buyu'); __atici(-140, 90, 'top'); __dinamitci(90, 100); }, 0.95);
  await pe.context().close();

  await sina('9) sayfa hatası yok', () => assert.deepEqual(hatalar, []));
} finally {
  await b.close(); sunucu.close();
}
console.log(sonuclar.join('\n'));
process.exit(sonuclar.some((s) => s.startsWith('✗')) ? 1 : 0);
