// Hayalet Avcıları ROB2: robotun yürüyüşü attığı adım kadar yol alır.
// Kullanıcı: "Robotun yürüyüşü çok tutarsız, attığı adım kadar yürümüyor."
// Kök neden: evre gidilen yoldan 16 px'te 1 artıyordu (model ölçüsüne bağlı değil; bacak genliği hıza bağlı, duruşta nötre dönmüyor).
// Şimdi: adım uzunluğu modelden (kalça yüksekliği 25,5 × 2·sin(genlik) × ölçek); genlik hıza bağlı değil; duruşta 0,15 sn'de nötr.
//  a) sabitler GLB ile örtüşür (kalça pivotu y = 25,5, taban y ≈ 0)
//  b) açık zeminde 0,35 / 0,7 / 1,0 joystick hızında evre/mesafe oranı aynıdır (= 1 / adım uzunluğu)
//  c) dururken evre ilerlemez; yürüme genliği 0,15 sn'de nötre iner
//  d) ayak kayması: basma evresinin orta bölümünde ayağın yere göre hızı gövde hızının %15'inden az
//  e) 3B: bacak düğümleri hızdan bağımsız aynı genlikte; adimK = 0 iken nötr
// Çalıştırma: node test/rob2.test.mjs   (Playwright + Chromium; 3B için swiftshader)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4', '.glb': 'model/gltf-binary' };
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;
const sonuclar = [];
function sina(ad, fn) {
  try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); }
}

// GLB'den ölçü (a)
const glb = fs.readFileSync(path.join(WWW, 'model', 'arac-robot.glb'));
const json = JSON.parse(glb.slice(20, 20 + glb.readUInt32LE(12)).toString('utf8'));
const dugum = (ad) => json.nodes.find((n) => n.name === ad);
let tabanY = Infinity;
for (const m of json.meshes) if (m.name && /^ayak_[sd]_/.test(m.name)) for (const p of m.primitives) tabanY = Math.min(tabanY, json.accessors[p.attributes.POSITION].min[1]);

const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const hatalar = [];
try {
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(() => {
    localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof aracSur === 'function' && typeof ARAC_ROBOT_YURUYUS !== 'undefined' && !!window.Arac3D && window.Arac3D.hazir === true, null, { timeout: 30000 });

  const sab = await p.evaluate(() => ({ ...ARAC_ROBOT_YURUYUS, adimPx: aracRobotAdimPx(ARAC_TURLERI.robot.olcek), olcek: ARAC_TURLERI.robot.olcek }));
  sina('a) sabitler GLB ile örtüşür: kalça pivotu y = bacak_s düğümü, taban y ≈ 0', () => {
    assert.equal(dugum('bacak_s').translation[1], sab.kalca); assert.equal(dugum('bacak_d').translation[1], sab.kalca);
    assert.ok(Math.abs(tabanY) < 1, `taban y = ${tabanY}`);
    assert.ok(Math.abs(sab.adimPx - 2 * sab.kalca * Math.sin(sab.genlik) * sab.olcek) < 1e-9);
  });

  // (b) ve (c): açık zeminde sürüş
  const sur = await p.evaluate(() => {
    if (game.running) endGame(false);
    online.mode = null;
    startGame(); game.paused = true; game.ghosts = []; game.spawnTimer = -1e9; game.bossSpawnTimer = 1e9;
    game.walls = []; game.waters = []; game.spikes = []; game.lavas = []; game.kopruler = []; game._kopruSular = game.waters;
    const r = {};
    for (const mag of [0.35, 0.7, 1.0]) {
      aracKur(true, 'robot'); const T = aracTank;
      T.x = 600; T.y = 600; T.govdeA = 0; T.taretA = 0; T.hiz = 0; T.durum = 'park'; game.player.x = T.x; game.player.y = T.y; aracBin();
      game.inputDir = { x: mag, y: 0 };
      let z = 0, x100 = null, f100 = 0, x400 = null, f400 = 0;
      while (z++ < 60 * 40 && T.x < 1100) {
        aracSur(1 / 60, 0);
        if (x100 === null && T.x - 600 >= 100) { x100 = T.x; f100 = T.adimFaz; }
        if (x400 === null && T.x - 600 >= 400) { x400 = T.x; f400 = T.adimFaz; break; }
      }
      r['m' + mag] = { oran: (f400 - f100) / (x400 - x100), hiz: T.hiz, sure: z / 60 };
      // dur: hız sıfır, girdi yok
      game.inputDir = { x: 0, y: 0 }; T.hiz = 0;
      const f0 = T.adimFaz, k0 = T.yuruK; const k = [];
      for (let i = 0; i < 12; i++) { aracSur(1 / 60, 0); k.push(+T.yuruK.toFixed(3)); }
      r['dur' + mag] = { f0, f1: T.adimFaz, k0, k };
      aracIn(); aracSifirla();
    }
    return r;
  });
  const beklenen = 1 / sab.adimPx;
  sina(`b) evre/mesafe oranı hızdan bağımsız = 1 / ${sab.adimPx.toFixed(2)} px (üç hız)`, () => {
    for (const m of ['m0.35', 'm0.7', 'm1']) assert.ok(Math.abs(sur[m].oran - beklenen) / beklenen < 0.005, `${m}: ${sur[m].oran} beklenen ${beklenen}`);
    const h = ['m0.35', 'm0.7', 'm1'].map((m) => sur[m].hiz); assert.ok(h[0] < h[1] && h[1] < h[2], 'hızlar farklı olmalı: ' + h);
  });
  sina('c) dururken evre ilerlemez; yürüme genliği 0,15 sn (9 kare) içinde 0', () => {
    for (const m of ['dur0.35', 'dur0.7', 'dur1']) {
      const d = sur[m]; assert.equal(d.f1, d.f0, `${m}: evre ilerledi`); assert.equal(d.k0, 1);
      assert.ok(d.k[8] <= 0.01 && d.k[9] === 0, `${m}: ${d.k.join(',')}`);
    }
  });

  // (d) saf bacak işlevi: ayak kayması ve nötr
  const saf = await p.evaluate(() => {
    const A = Arac3D, G = ARAC_ROBOT_YURUYUS, adimPx = aracRobotAdimPx(ARAC_TURLERI.robot.olcek), ol = ARAC_TURLERI.robot.olcek;
    const ayak = (faz) => G.kalca * Math.sin(A.robotBacak(faz, 1, G.genlik, G.kaldir).s) * ol; // sol ayağın gövdeye göre ileri konumu (px)
    // gövde faz başına adimPx ilerler; sol bacağın basma evresi: faz ∈ (0.5, 1.5) (kosinüs < 0); orta %60 = (0.7, 1.3)
    let enKayma = 0, genis = 0, enAz = 1e9, enCok = -1e9;
    for (let f = 0.7; f <= 1.3; f += 0.005) {
      const h = (ayak(f + 0.0025) - ayak(f - 0.0025)) / 0.005; // ayağın gövdeye göre faz başına hızı (px)
      enKayma = Math.max(enKayma, Math.abs(h + adimPx) / adimPx); // yere göre hız / gövde hızı
    }
    for (let f = 0; f <= 4; f += 0.01) { const a = ayak(f); enAz = Math.min(enAz, a); enCok = Math.max(enCok, a); }
    const notr = A.robotBacak(0.37, 0, G.genlik, G.kaldir), tam = A.robotBacak(0.5, 1, G.genlik, G.kaldir);
    return { enKayma, ayakAralik: enCok - enAz, adimPx, notr, tam, genlikRad: tam.s };
  });
  sina(`d) ayak kayması: basma evresinin orta %60'ında ayağın yere göre hızı gövde hızının %15'inden az (ölçülen ${(saf.enKayma * 100).toFixed(1)}%)`, () => {
    assert.ok(saf.enKayma < 0.15, `kayma ${saf.enKayma}`);
  });
  sina('d) bir adımda ayağın ileri-geri yolu = bir adımda gidilen yol (2·L·sin(genlik)·ölçek)', () => {
    assert.ok(Math.abs(saf.ayakAralik - saf.adimPx) / saf.adimPx < 0.01, `${saf.ayakAralik} / ${saf.adimPx}`);
  });
  sina('d) adimK = 0 iken bacaklar ve kaldırma nötr; adimK = 1 tam genlik', () => {
    assert.deepEqual([saf.notr.s, saf.notr.d, saf.notr.ks, saf.notr.kd].map((v) => Math.abs(v)), [0, 0, 0, 0]);
    assert.ok(Math.abs(saf.tam.s - saf.genlikRad) < 1e-9 && Math.abs(saf.tam.s - 0.55) < 1e-9, JSON.stringify(saf.tam));
  });

  // (e) 3B düğümler
  const uc = await p.evaluate(async () => {
    Arac3D.yukle('robot');
    for (let i = 0; i < 200 && !Arac3D.hazirMi('robot'); i++) await new Promise((r) => setTimeout(r, 100));
    if (!Arac3D.hazirMi('robot')) return { yok: true };
    const ctx = document.createElement('canvas').getContext('2d'), M = Arac3D.modeller.robot, D = M.dugum, G = ARAC_ROBOT_YURUYUS;
    const oku = (d) => { Arac3D.ciz(ctx, 100, 100, 1.3, Object.assign({ govdeA: 0, taretA: 0, sil: false, adimGen: G.genlik, adimKaldir: G.kaldir }, d), 'robot'); return { s: D.bacakS.rotation.z, d: D.bacakD.rotation.z, ys: D.bacakS.position.y - D.bacakSy, yd: D.bacakD.position.y - D.bacakDy }; };
    return { yok: false, hizDusuk: oku({ adimFaz: 0.5, adimK: 1, hiz: 3 }), hizYuksek: oku({ adimFaz: 0.5, adimK: 1, hiz: 85 }), notr: oku({ adimFaz: 0.5, adimK: 0, hiz: 0 }), orta: oku({ adimFaz: 0, adimK: 1, hiz: 40 }), kalca: D.bacakSy };
  });
  sina('e) 3B bacak düğümleri: hızdan bağımsız aynı genlik (0,55 rad); adimK = 0 nötr; ortada bacaklar ayrılmış (kaldırma)', () => {
    assert.equal(uc.yok, false);
    assert.ok(Math.abs(uc.hizDusuk.s - 0.55) < 1e-6 && Math.abs(uc.hizYuksek.s - 0.55) < 1e-6, JSON.stringify([uc.hizDusuk, uc.hizYuksek]));
    assert.equal(Math.abs(uc.notr.s) + Math.abs(uc.notr.d) + Math.abs(uc.notr.ys) + Math.abs(uc.notr.yd), 0);
    assert.ok(uc.orta.s === 0 && uc.orta.d === 0 && Math.abs(uc.orta.ys - 2) < 1e-6 && uc.orta.yd === 0, JSON.stringify(uc.orta));
    assert.equal(uc.kalca, sab.kalca);
  });
  sina('sayfa hatası yok', () => assert.deepEqual(hatalar, []));
} finally {
  await b.close(); sunucu.close();
  console.log(sonuclar.join('\n'));
  const kotu = sonuclar.filter((s) => s.startsWith('✗')).length;
  console.log(kotu ? `\n${kotu} sınama BAŞARISIZ` : `\n${sonuclar.length} sınama geçti`);
  if (kotu) process.exitCode = 1;
}
