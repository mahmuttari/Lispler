// Hayalet Avcıları — ARC6: araç türleri (10 tür: tank, cip, vakum, robot, hover, motor, heli, zeplin, jet, hali): tablo, binme/inme, hız sırası,
// silahların hasarı ve boss çarpanı, tükenme kuralı, engel geçişleri (hover su/lav, robot diken, uçanlar her şey), uçan aracın inişi,
// tohumlu tür seçimi (yalnız ARAC_HAZIR), 3B (cip ve vakum GLB'si, düğümler), MODEL_PAKET, i18n. Altyapı arc1.test.mjs ile aynıdır.
// Çalıştırma: node test/arc6.test.mjs   (Playwright + Chromium gerekir; WebGL için swiftshader)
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

async function sayfa(en = 844, boy = 390, azHareket = false, dil = 'tr') {
  const ctx = await b.newContext({ viewport: { width: en, height: boy }, hasTouch: true, reducedMotion: azHareket ? 'reduce' : 'no-preference' });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => hatalar.push(`${en}x${boy}: ${e.stack || e.message}`));
  await p.addInitScript((d) => {
    localStorage.setItem('hayaletAvcilariDil', d);
    localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  }, dil);
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && !!GORSEL_LISTESI && typeof aracKur === 'function');
  await p.waitForFunction(() => window.Arac3D && window.Arac3D.modelHazir, null, { timeout: 15000 }).catch(() => {});
  await p.evaluate(() => {
    window.requestAnimationFrame = () => 0; // döngü elle sürülür: deterministik
    window.__sahne = (ek = {}) => {
      save.playerName = save.playerName || 'Deniz';
      startGame(); game.paused = false; game.running = true; game.spawnTimer = 1e9; game.bot = null; game.bossSpawnTimer = 1e9;
      game.walls = []; game.waters = []; game.spikes = []; game.lavas = [];
      game.ghosts = []; game.pickups = []; game.projectiles = []; game.enemyProjectiles = []; game.effects = []; game.particles = [];
      const P = game.player; P.dead = false; P.invuln = 0; P.hp = ek.hp ?? 5; P.maxHp = 5; game.pet = null;
      P.x = game.worldW / 2; P.y = game.worldH / 2;
      game.camera.x = P.x - game.W / 2; game.camera.y = P.y - game.H / 2;
      window.__t = performance.now();
      return P;
    };
    window.__gh = (x, y, ek = {}) => { const g = Object.assign({ x, y, r: 22, speed: 0, hp: 5, maxHp: 5, size: 40 }, ek); game.ghosts.push(g); return g; };
    window.__ilerle = (sn, fn, dt = 1 / 60) => { const n = Math.round(sn / dt); for (let i = 0; i < n; i++) { window.__t += dt * 1000; update(dt, window.__t); if (fn) fn(i); } };
    // tankı oyuncunun yanına koyar ve oyuncuyu bindirir
    window.__bin = () => { const T = aracKur(true); game.player.x = T.x + 30; game.player.y = T.y + 10; return aracBin(); };
    // ARC6: verilen türden aracı oyuncunun yanına koyar ve bindirir (modeli hazır olmasa da: test kancası); açık meydanın ortasına taşır
    window.__bin6 = (tur) => { const T = aracKur(true, tur); game.player.x = T.x + 30; game.player.y = T.y + 10; const b = aracBin(); return b ? T : null; };
    window.__orta = (T) => { const P = game.player; T.x = P.x = game.worldW / 2; T.y = P.y = game.worldH / 2; T.govdeA = 0; T.taretA = 0; T.hiz = 0; T.vx = 0; T.vy = 0; };
  });
  return p;
}


const TURLER = ['tank', 'cip', 'vakum', 'robot', 'hover', 'motor', 'heli', 'zeplin', 'jet', 'hali'];
const UCAR = ['heli', 'zeplin', 'jet', 'hali'];

try {
  const p = await sayfa();

  // ---------------- 1) tablo ----------------
  const tablo = await p.evaluate(() => ({
    kodlar: Object.keys(ARAC_TURLERI), hazir: ARAC_HAZIR.slice(),
    satir: Object.fromEntries(Object.entries(ARAC_TURLERI).map(([k, t]) => [k, { hp: t.hp, hiz: t.hiz, ucar: !!t.ucar, silah: t.silah, model: t.model, r: t.r, kod: t.kod }])),
    tankAyni: { hp: ARAC_TURLERI.tank.hp === ARAC.HP, hiz: ARAC_TURLERI.tank.hiz === ARAC.HIZ, ivme: ARAC_TURLERI.tank.ivme === ARAC.IVME, r: ARAC_TURLERI.tank.r === ARAC.R, olcek: ARAC_TURLERI.tank.olcek === ARAC.OLCEK, vurus: ARAC_TURLERI.tank.vurus === ARAC.VURUS },
  }));
  sina('1) ARAC_TURLERI: 10 tür, her birinin kodu, modeli, hp ve hızı var; tankın değerleri ARAC ile aynı', () => {
    assert.deepEqual(tablo.kodlar.slice().sort(), TURLER.slice().sort());
    for (const k of TURLER) { const s = tablo.satir[k]; assert.equal(s.kod, k); assert.equal(s.model, 'arac-' + k); assert.ok(s.hp > 0 && s.hiz > 0 && s.r > 0 && s.silah, k); }
    assert.deepEqual(Object.values(tablo.tankAyni), [true, true, true, true, true, true]);
  });
  sina('1) uçanlar: heli, zeplin, jet, hali; ARAC_HAZIR yalnız modeli var olan türler (10 türün hepsi)', () => {
    assert.deepEqual(TURLER.filter((k) => tablo.satir[k].ucar).sort(), UCAR.slice().sort());
    assert.deepEqual(tablo.hazir, ['tank', 'cip', 'vakum', 'robot', 'hover', 'motor', 'heli', 'zeplin', 'jet', 'hali']);
    for (const k of tablo.hazir) assert.ok(fs.existsSync(path.join(WWW, 'model', `arac-${k}.glb`)), k);
  });
  sina('1) dayanım sırası: jet/motor en düşük, zeplin en yüksek; hız: motor en hızlı, zeplin en yavaş', () => {
    const hp = (k) => tablo.satir[k].hp, hz = (k) => tablo.satir[k].hiz;
    assert.ok(TURLER.every((k) => hp('zeplin') >= hp(k)) && TURLER.every((k) => hp('motor') <= hp(k)));
    assert.ok(TURLER.every((k) => hz('motor') >= hz(k)) && TURLER.every((k) => hz('zeplin') <= hz(k)));
    assert.ok(hz('cip') >= 145 * 0.55 && hz('motor') >= 185 * 0.55);
  });

  // ---------------- 2) tohumlu tür seçimi ----------------
  const sec = await p.evaluate(() => {
    const say = {}; let disarda = 0, ucanErken = 0, tutarsiz = 0;
    for (let tohum = 1; tohum <= 2000; tohum++) for (let sv = 2; sv <= 12; sv++) {
      const k = aracTurSec(tohum * 7919, sv);
      say[k] = (say[k] || 0) + 1;
      if (!ARAC_HAZIR.includes(k)) disarda++;
      if (sv < 4 && ARAC_TURLERI[k].ucar) ucanErken++;
      if (aracTurSec(tohum * 7919, sv) !== k) tutarsiz++;
    }
    // gerçek akış: aracKur() tür seçer (zorlamadan)
    __sahne(); const gercek = {};
    for (let s = 1; s <= 600; s++) { game.aracTohum = s * 104729; game.aracSonSeviye = 0; game.level = 6; const T = aracKur(); if (T) gercek[T.tur] = (gercek[T.tur] || 0) + 1; }
    // ARAC_HAZIR'a uçan tür eklenirse 4. bölümden önce çıkmaz
    const eski = ARAC_HAZIR.slice(); ARAC_HAZIR.push('heli', 'jet');
    let erkenUcan = 0, geciUcan = 0;
    for (let tohum = 1; tohum <= 500; tohum++) { if (['heli', 'jet'].includes(aracTurSec(tohum * 31, 3))) erkenUcan++; if (['heli', 'jet'].includes(aracTurSec(tohum * 31, 6))) geciUcan++; }
    ARAC_HAZIR.length = 0; ARAC_HAZIR.push(...eski);
    return { say, disarda, ucanErken, tutarsiz, gercek, erkenUcan, geciUcan };
  });
  sina('2) tür seçimi yalnız ARAC_HAZIR\'dan, tohumlu (aynı tohum aynı tür), her hazır tür çıkar', () => {
    assert.equal(sec.disarda, 0); assert.equal(sec.tutarsiz, 0);
    for (const k of tablo.hazir) assert.ok(sec.say[k] > 22000 / tablo.hazir.length * 0.6 - 1, `${k} ${sec.say[k]}`);
    assert.deepEqual(Object.keys(sec.gercek).sort(), tablo.hazir.slice().sort());
  });
  sina('2) uçan türler (listeye eklenirse) 4. bölümden önce çıkmaz', () => { assert.equal(sec.ucanErken, 0); assert.equal(sec.erkenUcan, 0); assert.ok(sec.geciUcan > 100, `geç ${sec.geciUcan}`); });

  // ---------------- 3) binme / inme (her tür) ----------------
  const bin = await p.evaluate((turler) => {
    const r = {};
    for (const k of turler) {
      const P = __sahne(); const menzil = P.range, yar = P.r;
      const T = aracKur(true, k);
      if (!T) { r[k] = { yok: true }; continue; }
      P.x = T.x + 400; P.y = T.y; const uzak = aracBin();
      P.x = T.x + 30; P.y = T.y + 10; const bindi = aracBin();
      const ic = { ici: game._aracIci, range: P.range, tur: T.tur, hp: T.hp, maxHp: T.maxHp, rr: P.r };
      __ilerle(0.2);
      const indi = aracIn();
      const d = Math.hypot(P.x - T.x, P.y - T.y);
      r[k] = { yok: false, uzak, bindi, ic, indi, d, range: P.range === menzil, yar: P.r === yar, durum: T.durum, yurunebilir: aracYuruyebilir(P.x, P.y, P.r), maxHp: ARAC_TURLERI[k].hp };
    }
    return r;
  }, TURLER);
  sina('3) her türde: uzaktan binilmez, yakından binilir (silah susar, dayanım türün hp\'si), inince oyuncu yürünebilir yerde ve eski yarıçap/menzil geri gelir', () => {
    for (const k of TURLER) {
      const b = bin[k]; assert.equal(b.yok, false, k); assert.equal(b.uzak, false, k); assert.equal(b.bindi, true, k);
      assert.equal(b.ic.ici, true, k); assert.equal(b.ic.range, 0, k); assert.equal(b.ic.tur, k); assert.equal(b.ic.maxHp, b.maxHp, k);
      assert.equal(b.indi, true, k); assert.equal(b.range, true, k); assert.equal(b.yar, true, k); assert.equal(b.durum, 'park', k);
      assert.ok(b.yurunebilir, `${k} yürünemez yerde indi`);
      if (!UCAR.includes(k)) assert.ok(b.d > 20, `${k} aracın içinde indi ${b.d}`);
    }
  });

  // ---------------- 4) hız sırası ----------------
  const hiz = await p.evaluate((turler) => {
    const r = {};
    for (const k of turler) {
      __sahne(); const T = __bin6(k); __orta(T);
      game.inputDir = { x: 1, y: 0 }; let en = 0; const x0 = T.x; __ilerle(3, () => { en = Math.max(en, T.hiz); });
      r[k] = { en, yol: T.x - x0, tr: ARAC_TURLERI[k].hiz }; game.inputDir = { x: 0, y: 0 };
    }
    return r;
  }, TURLER);
  sina('4) en yüksek hız tablodaki değeri aşmaz ve hız sırası: zeplin < vakum < robot < tank < hali < heli < hover < cip < jet < motor', () => {
    for (const k of TURLER) { assert.ok(hiz[k].en <= hiz[k].tr + 1, `${k} ${hiz[k].en} > ${hiz[k].tr}`); assert.ok(hiz[k].yol > 30, `${k} yol ${hiz[k].yol}`); }
    const sira = ['zeplin', 'vakum', 'robot', 'tank', 'hali', 'heli', 'hover', 'cip', 'jet', 'motor'];
    for (let i = 1; i < sira.length; i++) assert.ok(hiz[sira[i - 1]].en < hiz[sira[i]].en, `${sira[i - 1]} (${hiz[sira[i - 1]].en}) < ${sira[i]} (${hiz[sira[i]].en})`);
  });
  sina('4) hoverkraft kaygan: girdi kesilince tankın tersine uzun süre kayar', async () => {});
  const kayma = await p.evaluate(() => {
    const r = {};
    for (const k of ['tank', 'hover', 'hali']) {
      __sahne(); const T = __bin6(k); __orta(T);
      game.inputDir = { x: 1, y: 0 }; __ilerle(2.5); game.inputDir = { x: 0, y: 0 }; const x1 = T.x; __ilerle(0.6); r[k] = T.x - x1;
    }
    return r;
  });
  sina('4) kayma: hover ve halı girdi kesilince tanktan çok kayar', () => { assert.ok(kayma.hover > kayma.tank * 1.3, JSON.stringify(kayma)); assert.ok(kayma.hali > kayma.tank, JSON.stringify(kayma)); });

  // ---------------- 5) silahlar: hasar, boss çarpanı ----------------
  const silah = await p.evaluate((turler) => {
    const r = {};
    for (const k of turler) {
      __sahne(); game.player.damage = 1; const T = __bin6(k); __orta(T);
      // hedefler: aracın önünde, türün menzilinde; uçan/yer farkı yok. Zeplin ve robot için yakın/orta mesafe
      const uz = k === 'robot' ? 70 : k === 'vakum' ? 130 : k === 'cip' ? 150 : 200;
      const g = __gh(T.x + uz, T.y, { hp: 9999, maxHp: 9999, r: 22 });
      game.player.range = 0;
      aracAtesBasili = true; __ilerle(k === 'zeplin' ? 3.5 : 2.2); aracAtesBasili = false;
      r[k] = { hasar: 9999 - g.hp, mermi: aracFx.kabuk.length };
    }
    return r;
  }, TURLER);
  sina('5) her türün silahı hayalete hasar verir (tank top, cip UV, vakum emme, robot yumruk, hover su, motor/heli ışık, zeplin balon, jet plazma, halı küre)', () => {
    for (const k of TURLER) assert.ok(silah[k].hasar > 2, `${k} hasar ${silah[k].hasar}`);
  });
  const boss = await p.evaluate((turler) => {
    const r = {};
    for (const k of turler) {
      __sahne(); game.player.damage = 1; const T = __bin6(k); __orta(T); game.player.range = 0;
      // iki özdeş hedef aracın önünde yan yana (merkez çizgisinin iki yanında 6 px): biri boss
      const uz = k === 'robot' ? 70 : k === 'vakum' ? 130 : k === 'cip' ? 150 : 200;
      const a = __gh(T.x + uz, T.y - 6, { hp: 99999, maxHp: 99999, r: 18 }), b = __gh(T.x + uz, T.y + 6, { hp: 99999, maxHp: 99999, r: 18, isBoss: true });
      T.hedef = null; T.taretA = 0;
      const tr = ARAC_TURLERI[k];
      if (tr.silah === 'uv' || tr.silah === 'emme') { for (let i = 0; i < 6; i++) { aracSurekliGuncelle(0.2, T, tr, true, performance.now() + 1e6 + i); } }
      else if (tr.silah === 'yumruk') { aracYumruk(T, tr); for (let i = 0; i < 20; i++) aracKabuklariGuncelle(1 / 60); } // ATS2: roket yumruk önce uçar, sonra vurur
      else if (tr.silah === 'balon') { aracKabukPatla({ x: T.x + uz, y: T.y, tip: 'balon', hasar: tr.mermi.taban + tr.mermi.carpan, alan: tr.mermi.alan, tamAlan: true, alanCarpan: 1 }, null); }
      else { const m = tr.mermi, h = m.taban + m.carpan; aracKabukPatla({ x: a.x, y: a.y, tip: m.tip, hasar: h, alan: m.alan, alanCarpan: m.alanCarpan == null ? 0.6 : m.alanCarpan }, a); aracKabukPatla({ x: b.x, y: b.y, tip: m.tip, hasar: h, alan: m.alan, alanCarpan: m.alanCarpan == null ? 0.6 : m.alanCarpan }, b); }
      r[k] = { normal: 99999 - a.hp, boss: 99999 - b.hp };
    }
    return r;
  }, TURLER);
  sina('5) her silahta boss çarpanı: aynı atış boss\'a ×0,5 (bossHasarSinirla)', () => {
    for (const k of TURLER) { assert.ok(boss[k].normal > 0, `${k} normal ${boss[k].normal}`); assert.ok(Math.abs(boss[k].boss - boss[k].normal * 0.5) < Math.max(0.02, boss[k].normal * 0.12), `${k} boss ${boss[k].boss} normal ${boss[k].normal}`); }
  });
  const ozel = await p.evaluate(() => {
    const r = {};
    // UV: konideki yavaşlar, dışındaki etkilenmez
    __sahne(); let T = __bin6('cip'); __orta(T); game.player.range = 0;
    const ic = __gh(T.x + 150, T.y, { hp: 9999, maxHp: 9999 }), dis = __gh(T.x + 150, T.y + 120, { hp: 9999, maxHp: 9999 });
    aracAtesBasili = true; __ilerle(1); aracAtesBasili = false;
    r.uv = { ic: 9999 - ic.hp, dis: 9999 - dis.hp, yavas: (ic._aracYavasSon || 0) > 0, disYavas: (dis._aracYavasSon || 0) > 0 };
    // vakum: konideki hayalet ağza çekilir, zayıfı yutulur, güçlüsü yutulmaz
    __sahne(); T = __bin6('vakum'); __orta(T); game.player.range = 0;
    const zayif = __gh(T.x + 190, T.y, { hp: 3, maxHp: 3, r: 18 }), guclu = __gh(T.x + 150, T.y - 10, { hp: 5000, maxHp: 5000, r: 18 });
    const mesafe0 = guclu.x - T.x; const n0 = game.ghosts.length;
    aracAtesBasili = true; __ilerle(2.5); aracAtesBasili = false;
    r.emme = { zayifOldu: game.ghosts.indexOf(zayif) < 0, gucluKaldi: game.ghosts.indexOf(guclu) >= 0, gucluYaklasti: mesafe0 - (guclu.x - T.x), n0, n1: game.ghosts.length };
    // robot: şok dalgası yakındakini iter ve vurur, uzaktakine dokunmaz; bekleme ~1,1 sn
    __sahne(); T = __bin6('robot'); __orta(T); game.player.range = 0;
    const yak = __gh(T.x + 70, T.y, { hp: 9999, maxHp: 9999, r: 20 }), uzak = __gh(T.x + 400, T.y, { hp: 9999, maxHp: 9999, r: 20 });
    T.topT = 0; const ilk = aracAtes(); const hemen = aracAtes(); const bekle = T.topT; __ilerle(0.3);
    r.yumruk = { ilk, hemen, bekle, yak: 9999 - yak.hp, uzak: 9999 - uzak.hp, itildi: yak.x - (T.x + 70) };
    // hover su topu: hızlı mermi; zeplin balonu hedef bölgeye düşer (uçuş sırasında araya giren hayaleti vurmaz)
    __sahne(); T = __bin6('zeplin'); __orta(T); game.player.range = 0;
    const onde = __gh(T.x + 100, T.y, { hp: 9999, maxHp: 9999, r: 18 }), hedef = __gh(T.x + 300, T.y, { hp: 9999, maxHp: 9999, r: 18 });
    T.hedef = hedef; T.topT = 0; aracBalonAt(T, ARAC_TURLERI.zeplin); __ilerle(0.4); const aradaki = 9999 - onde.hp; const ucuyor = aracFx.kabuk.some((k) => k.tip === 'balon');
    __ilerle(0.8); r.balon = { aradaki, ucuyor, hedef: 9999 - hedef.hp, onde: 9999 - onde.hp };
    return r;
  });
  sina('5) cip UV ışını: konideki hayalet hasar alır ve yavaşlar, dışındaki etkilenmez', () => { assert.ok(ozel.uv.ic > 5, JSON.stringify(ozel.uv)); assert.equal(ozel.uv.dis, 0); assert.ok(ozel.uv.yavas); assert.ok(!ozel.uv.disYavas); });
  sina('5) vakum: koni içindeki hayalet ağza çekilir, zayıf hayalet yutulur (ölür), güçlü yutulmaz ama hasar alır', () => {
    assert.ok(ozel.emme.zayifOldu, JSON.stringify(ozel.emme)); assert.ok(ozel.emme.gucluKaldi); assert.ok(ozel.emme.gucluYaklasti > 15, `yaklaşma ${ozel.emme.gucluYaklasti}`);
  });
  sina('5) robot yumruğu: yakındaki hayalet vurulur ve itilir, uzaktaki etkilenmez; ~1,1 sn bekleme', () => {
    assert.equal(ozel.yumruk.ilk, true); assert.equal(ozel.yumruk.hemen, false); assert.ok(ozel.yumruk.bekle > 0.8 && ozel.yumruk.bekle <= 1.1, `bekleme ${ozel.yumruk.bekle}`);
    assert.ok(ozel.yumruk.yak > 10, `yak ${ozel.yumruk.yak}`); assert.equal(ozel.yumruk.uzak, 0); assert.ok(ozel.yumruk.itildi > 5, `itme ${ozel.yumruk.itildi}`);
  });
  sina('5) zeplin balonu: uçarken araya giren hayalete değmez, hedef bölgede geniş alan hasarı verir', () => { assert.ok(ozel.balon.ucuyor); assert.equal(ozel.balon.aradaki, 0); assert.ok(ozel.balon.hedef > 9, JSON.stringify(ozel.balon)); });

  // ---------------- 6) tükenme kuralı ----------------
  const tuken = await p.evaluate((turler) => {
    const r = {};
    for (const k of turler) {
      __sahne(); const T = __bin6(k); __orta(T); game.player.range = 0;
      const h0 = T.hp; __ilerle(30);                                // isabetsiz dayanım sabit
      const sabit = T.hp === h0;
      T.hp = T.maxHp * (ARAC.ATES_ESIK + 0.05); __ilerle(15); const dumanda = T.hp === T.maxHp * (ARAC.ATES_ESIK + 0.05) && T.durum !== 'patliyor';
      T.hp = T.maxHp * (ARAC.ATES_ESIK - 0.01); let patlama = -1; __ilerle(ARAC.YANMA_SURE + 3, (i) => { if (patlama < 0 && T.durum === 'patliyor') patlama = (i + 1) / 60; });
      r[k] = { sabit, dumanda, patlama };
    }
    return r;
  }, TURLER);
  sina('6) her türde isabetsiz dayanım sabit; ateş eşiğinin altı ~YANMA_SURE sn\'de patlar, üstü kendiliğinden tükenmez', () => {
    for (const k of TURLER) {
      assert.ok(tuken[k].sabit, `${k} sabit değil`); assert.ok(tuken[k].dumanda, `${k} eşik üstü azaldı`);
      assert.ok(tuken[k].patlama > 0 && tuken[k].patlama < 10.5 && tuken[k].patlama > 3, `${k} patlama ${tuken[k].patlama}`);
    }
  });
  const hasarYe = await p.evaluate((turler) => {
    const r = {};
    for (const k of turler) { __sahne(); const T = __bin6(k); const h = T.hp; damagePlayer(); r[k] = { dusus: h - T.hp, vurus: ARAC_TURLERI[k].vurus, kalp: game.player.hp }; }
    return r;
  }, TURLER);
  sina('6) hayalet vuruşu aracın dayanımından düşer (VURUŞ), oyuncunun kalbi azalmaz', () => { for (const k of TURLER) { assert.equal(hasarYe[k].dusus, hasarYe[k].vurus, k); assert.equal(hasarYe[k].kalp, 5, k); } });

  // ---------------- 7) engeller ----------------
  const gecis = await p.evaluate((turler) => {
    const r = {};
    const dene = (k, kur) => {
      __sahne(); const T = __bin6(k); __orta(T); const cx = game.worldW / 2, cy = game.worldH / 2;
      kur(cx, cy); game.inputDir = { x: 1, y: 0 }; T.vx = 0; __ilerle(k === 'zeplin' || k === 'robot' ? 9 : 5); const ileri = T.x - cx, ic = (typeof collidesLavas === 'function') && (collidesLavas(T.x, T.y, 2) || collidesWaters(T.x, T.y, 2) || collidesWalls(T.x, T.y, 2));
      game.inputDir = { x: 0, y: 0 }; game.lavas = []; game.waters = []; game.walls = []; game.spikes = []; game._kopruSular = game.waters; game.kopruler = [];
      return { ileri, ic };
    };
    const serit = (cx, cy) => ({ x: cx + 100, y: cy - 400, w: 120, h: 800 });
    for (const k of turler) {
      r[k] = {
        lav: dene(k, (cx, cy) => { game.lavas = [serit(cx, cy)]; }),
        su: dene(k, (cx, cy) => { game.waters = [serit(cx, cy)]; game.kopruler = []; game._kopruSular = game.waters; }),
        duvar: dene(k, (cx, cy) => { game.walls = [serit(cx, cy)]; }),
        diken: dene(k, (cx, cy) => { game.spikes = [serit(cx, cy)]; }),
      };
    }
    return r;
  }, TURLER);
  const gecti = (o) => o.ileri > 260;      // 120 px şerit, 100 px önünde: geçti = şeridin ötesinde
  sina('7) yer araçları (tank, cip, vakum, motor) lav, su, duvar ve dikeni geçemez; şeridin önünde durur', () => {
    for (const k of ['tank', 'cip', 'vakum', 'motor']) for (const e of ['lav', 'su', 'duvar', 'diken']) { assert.ok(!gecti(gecis[k][e]), `${k} ${e} geçti ${gecis[k][e].ileri}`); assert.ok(!gecis[k][e].ic, `${k} ${e} içinde`); }
  });
  sina('7) hoverkraft su ve lavın üstünden geçer, duvarı ve dikeni geçemez', () => {
    assert.ok(gecti(gecis.hover.su), `su ${gecis.hover.su.ileri}`); assert.ok(gecti(gecis.hover.lav), `lav ${gecis.hover.lav.ileri}`);
    assert.ok(!gecti(gecis.hover.duvar)); assert.ok(!gecti(gecis.hover.diken));
  });
  sina('7) robot dikeni geçer; lav, su ve duvarı geçemez', () => {
    assert.ok(gecti(gecis.robot.diken), `diken ${gecis.robot.diken.ileri}`);
    for (const e of ['lav', 'su', 'duvar']) assert.ok(!gecti(gecis.robot[e]), `robot ${e}`);
  });
  sina('7) uçan araçlar (heli, zeplin, jet, halı) duvar, su, lav ve dikenin üstünden geçer', () => {
    for (const k of UCAR) for (const e of ['lav', 'su', 'duvar', 'diken']) assert.ok(gecti(gecis[k][e]), `${k} ${e} ${gecis[k][e].ileri}`);
  });
  const tehlike = await p.evaluate(() => {
    const r = {};
    // robot dikenin ortasında dururken oyuncu donmaz; hover lavın ortasında hasar almaz; tank (kural dışı konum) için normal
    for (const [k, engel] of [['robot', 'spikes'], ['hover', 'lavas'], ['heli', 'lavas'], ['heli', 'spikes']]) {
      const P = __sahne(); const T = __bin6(k); __orta(T);
      game[engel] = [{ x: T.x - 60, y: T.y - 60, w: 120, h: 120 }];
      P.invuln = 0; P.frozenUntil = 0; const hp0 = P.hp, th0 = T.hp;
      __ilerle(2);
      r[k + '/' + engel] = { donma: (P.frozenUntil || 0) > 0, oyuncuHp: P.hp, hp0, aracHp: T.hp, th0 };
    }
    // karşılaştırma: aynı konumda yaya oyuncu (araçsız) lavdan hasar alır
    const P = __sahne(); game.lavas = [{ x: P.x - 60, y: P.y - 60, w: 120, h: 120 }]; P.invuln = 0; const h = P.hp; __ilerle(1); r.yaya = { hp: P.hp, h };
    return r;
  });
  sina('7) tehlike bağışıklığı: robot dikenden donmaz, hover/heli lavdan ve dikenden hasar almaz (ne oyuncu ne araç); yaya lavdan hasar alır', () => {
    for (const k of Object.keys(tehlike)) { if (k === 'yaya') continue; assert.equal(tehlike[k].donma, false, k); assert.equal(tehlike[k].oyuncuHp, tehlike[k].hp0, k); assert.equal(tehlike[k].aracHp, tehlike[k].th0, k); }
    assert.ok(tehlike.yaya.hp < tehlike.yaya.h);
  });

  // ---------------- 8) uçuş: iniş kuralı ----------------
  const ucus = await p.evaluate(() => {
    const r = {};
    for (const k of ['heli', 'zeplin', 'jet', 'hali']) {
      const P = __sahne(); const T = __bin6(k); __orta(T);
      __ilerle(1.5); const yuk = T.yukA;
      // yürünemez yer: duvar, su, lav altında inemez
      const sonuc = {};
      for (const [ad, kur] of [['duvar', () => { game.walls = [{ x: T.x - 80, y: T.y - 80, w: 160, h: 160 }]; }], ['su', () => { game.waters = [{ x: T.x - 80, y: T.y - 80, w: 160, h: 160 }]; game._kopruSular = game.waters; game.kopruler = []; }], ['lav', () => { game.lavas = [{ x: T.x - 80, y: T.y - 80, w: 160, h: 160 }]; }]]) {
        game.walls = []; game.waters = []; game.lavas = []; kur();
        sonuc[ad] = { indi: aracIn(), icinde: T.icinde, ici: game._aracIci };
      }
      game.walls = []; game.waters = []; game.lavas = []; game._kopruSular = game.waters;
      const toast = document.getElementById('toast') ? document.getElementById('toast').textContent : '';
      const acik = aracIn(); const px = P.x, py = P.y, tx = T.x, ty = T.y;
      r[k] = { yuk, sonuc, acik, yer: Math.hypot(px - tx, py - ty), yurunebilir: aracYuruyebilir(px, py, P.r), durum: T.durum };
    }
    // hoverkraft: çevresi tamamen su ise inemez (suyun ortasında); karada iner
    const P = __sahne(); const T = __bin6('hover'); __orta(T);
    game.waters = [{ x: T.x - 400, y: T.y - 400, w: 800, h: 800 }]; game._kopruSular = game.waters; game.kopruler = [];
    const suda = aracIn(); game.waters = []; game._kopruSular = game.waters;
    const karada = aracIn();
    r.hover = { suda, karada };
    return r;
  });
  sina('8) uçan araç biniliyken yükselir; yürünemez yerin (duvar/su/lav) üstünde inilemez, yürünebilir yerde iner ve oyuncu o noktada yürünebilir yerde', () => {
    for (const k of UCAR) {
      assert.ok(ucus[k].yuk > 20, `${k} yükselti ${ucus[k].yuk}`);
      for (const e of ['duvar', 'su', 'lav']) { assert.equal(ucus[k].sonuc[e].indi, false, `${k} ${e}`); assert.equal(ucus[k].sonuc[e].icinde, true, `${k} ${e} içinde`); assert.equal(ucus[k].sonuc[e].ici, true); }
      assert.equal(ucus[k].acik, true, k); assert.equal(ucus[k].durum, 'park'); assert.ok(ucus[k].yurunebilir, `${k} oyuncu yürünemez yerde`);
    }
  });
  sina('8) hoverkraft suyun ortasında inemez, karada iner', () => { assert.equal(ucus.hover.suda, false); assert.equal(ucus.hover.karada, true); });
  const ucGolge = await p.evaluate(() => {
    const r = {};
    for (const k of ['heli', 'tank']) {
      const P = __sahne(); const T = __bin6(k); __orta(T); __ilerle(1.5); game.camera.x = P.x - game.W / 2; game.camera.y = P.y - game.H / 2;
      const log = []; const ctx = game.ctx; const o = { ellipse: ctx.ellipse.bind(ctx) };
      r[k] = { yuk: T.yukA, ust: typeof aracUstCiz === 'function' };
    }
    return r;
  });
  sina('8) uçan aracın yükseltisi var, yer aracınınki 0', () => { assert.ok(ucGolge.heli.yuk > 20); assert.equal(ucGolge.tank.yuk, 0); });

  // ---------------- 9) çizim (tüm türler, tüm evreler) ----------------
  const cizim = await p.evaluate((turler) => {
    const hata = [];
    const olc = [];
    for (const k of turler) {
      try {
        __sahne(); const T = __bin6(k); __orta(T);
        __gh(T.x + 140, T.y, { hp: 9999, maxHp: 9999 }); __gh(T.x + 90, T.y + 30, { hp: 9999, maxHp: 9999 });
        game.camera.x = T.x - game.W / 2; game.camera.y = T.y - game.H / 2;
        game.inputDir = { x: 1, y: 0 }; aracAtesBasili = true;
        for (const hp of [1, 0.25, 0.1]) { T.hp = T.maxHp * hp; __ilerle(0.4); render(); }
        game.inputDir = { x: 0, y: 0 }; aracAtesBasili = false; T.hp = T.maxHp; __ilerle(0.2); render();
        aracIn(); render();
        T.hp = 0.1; __ilerle(0.6); render();      // infilak
      } catch (e) { hata.push(k + ': ' + e.message); }
    }
    return { hata };
  }, TURLER);
  sina('9) 10 türde de çizim hatasız (sürüş, atış, duman, ateş, iniş, infilak; modeli olmayan türler yedek çizimle)', () => assert.deepEqual(cizim.hata, []));

  // ---------------- 10) 3B: cip ve vakum GLB\'si ----------------
  await p.evaluate(() => { Arac3D.yukle('cip'); Arac3D.yukle('vakum'); Arac3D.yukle('robot'); Arac3D.yukle('hover'); Arac3D.yukle('motor'); });
  await p.waitForFunction(() => Arac3D.hazirMi('cip') && Arac3D.hazirMi('vakum') && Arac3D.hazirMi('robot') && Arac3D.hazirMi('hover') && Arac3D.hazirMi('motor'), null, { timeout: 20000 }).catch(() => {});
  const gd = await p.evaluate(() => {
    const r = {};
    for (const k of ['tank', 'cip', 'vakum', 'robot', 'hover', 'motor']) {
      const M = Arac3D.modeller[k]; if (!M || !M.hazir) { r[k] = { hazir: false }; continue; }
      const d = M.dugum;
      const c = document.createElement('canvas'); c.width = c.height = 300; const ctx = c.getContext('2d');
      const ciz = Arac3D.ciz(ctx, 150, 170, 1.3, { govdeA: -0.4, taretA: 0.3, tekerA: 1, paletFaz: 0, kararma: 0, kizil: 0, adimFaz: 0.5, hiz: 80, yumrukT: 0.2, sil: k !== 'robot' }, k);
      const px = ctx.getImageData(0, 0, 300, 300).data; let dolu = 0; for (let i = 3; i < px.length; i += 4) if (px[i] > 10) dolu++;
      r[k] = { hazir: true, silah: !!d.taret, namlu: !!d.namluUcu, egzoz: !!d.egzoz, tekS: d.tekS.length, tekD: d.tekD.length, pervane: d.pervane.length, etek: !!d.etek, bacak: !!(d.bacakS && d.bacakD), kol: !!(d.kolS && d.kolD), ciz, dolu, ikon: !!Arac3D.ikon(k) };
    }
    return r;
  });
  sina('10) tank, cip, vakum, robot, hover ve motor GLB\'si yüklenir; silah/taret, namlu_ucu, egzoz ve tekerlek düğümleri adıyla bulunur; çizim boş değil; ikon üretilir', () => {
    for (const k of ['tank', 'cip', 'vakum']) { const g = gd[k]; assert.ok(g.hazir, `${k} yüklenmedi`); assert.ok(g.silah && g.namlu && g.egzoz, k); assert.ok(g.tekS >= 2 && g.tekD >= 2, `${k} tekerlek ${g.tekS}/${g.tekD}`); assert.ok(g.ciz && g.dolu > 2500, `${k} çizim ${g.dolu}`); assert.ok(g.ikon, k); }
    assert.ok(gd.hover.hazir && gd.hover.pervane >= 1 && gd.hover.etek && gd.hover.silah && gd.hover.namlu && gd.hover.ciz && gd.hover.dolu > 2500, JSON.stringify(gd.hover));
    assert.ok(gd.motor.hazir && gd.motor.tekS >= 3 && gd.motor.silah && gd.motor.namlu && gd.motor.egzoz && gd.motor.ciz && gd.motor.dolu > 2500, JSON.stringify(gd.motor));
    assert.ok(gd.robot.hazir && gd.robot.bacak && gd.robot.kol && gd.robot.ciz && gd.robot.dolu > 2500, JSON.stringify(gd.robot));
  });
  // ---------------- 10b) 3B: uçan dörtlü (heli, zeplin, jet, halı) ----------------
  await p.evaluate(() => { for (const k of ['heli', 'zeplin', 'jet', 'hali']) Arac3D.yukle(k); });
  await p.waitForFunction(() => ['heli', 'zeplin', 'jet', 'hali'].every((k) => Arac3D.hazirMi(k)), null, { timeout: 30000 }).catch(() => {});
  const gu = await p.evaluate(() => {
    const r = {};
    for (const k of ['heli', 'zeplin', 'jet', 'hali']) {
      const M = Arac3D.modeller[k]; if (!M || !M.hazir) { r[k] = { hazir: false }; continue; }
      const d = M.dugum;
      const kare = (faz) => { const c = document.createElement('canvas'); c.width = c.height = 260; const x = c.getContext('2d');
        Arac3D.ciz(x, 130, 170, 1.6, { govdeA: -0.45, pervaneA: faz, etekFaz: faz * 2 }, k); return x.getImageData(0, 0, 260, 260).data; };
      const a = kare(0), b2 = kare(0.6); let dolu = 0, fark = 0;
      for (let i = 0; i < a.length; i += 4) { if (a[i + 3] > 10) dolu++; if (Math.abs(a[i] - b2[i]) + Math.abs(a[i + 1] - b2[i + 1]) + Math.abs(a[i + 2] - b2[i + 2]) + Math.abs(a[i + 3] - b2[i + 3]) > 60) fark++; }
      let doku = false; M.kok.traverse((n) => { if (n.isMesh && n.material && n.material.map) doku = true; });
      r[k] = { hazir: true, pervane: d.pervane.map((n) => n.name).sort(), alev: d.alev.length, yuzey: !!d.yuzey, silah: !!d.taret, namlu: !!d.namluUcu, dolu, fark: fark / Math.max(1, dolu), doku };
    }
    return r;
  });
  sina('10b) uçan dörtlü yüklenir; yalnız denetim düğümleri döner (heli: pervane + pervane_kuyruk; zeplin: pervane_s/d + kuyruk; malzeme alt ağları dönmez); jette 2 alev, halıda dalga yüzeyi ve kilim dokusu; evreler arası hareket görünür', () => {
    for (const k of ['heli', 'zeplin', 'jet', 'hali']) { const g = gu[k]; assert.ok(g.hazir && g.silah && g.namlu && g.dolu > 2500, `${k} ${JSON.stringify(g)}`); }
    assert.deepEqual(gu.heli.pervane, ['pervane', 'pervane_kuyruk']);
    assert.deepEqual(gu.zeplin.pervane, ['pervane_d', 'pervane_kuyruk', 'pervane_s']);
    assert.ok(gu.heli.fark > 0.2, `heli rotoru dönmüyor ${gu.heli.fark}`);
    assert.ok(gu.zeplin.fark > 0.01, `zeplin pervaneleri dönmüyor ${gu.zeplin.fark}`);
    assert.equal(gu.jet.alev, 2);
    assert.ok(gu.hali.yuzey && gu.hali.doku && gu.hali.fark > 0.05, `halı ${JSON.stringify(gu.hali)}`);
  });
  sina('10) 3B: model dosyaları ≤ 640 KB ve sözleşme düğümleri (kök adı = tür kodu, silah, namlu_ucu)', () => {
    for (const k of TURLER) {
      const f = path.join(WWW, 'model', `arac-${k}.glb`), buf = fs.readFileSync(f); assert.ok(buf.length <= 640 * 1024, `${k} ${buf.length}`);
      const jl = buf.readUInt32LE(12), j = JSON.parse(buf.slice(20, 20 + jl).toString());
      const adlar = j.nodes.map((n) => n.name); assert.ok(adlar.includes(k), `${k} kök adı`); assert.ok(adlar.includes('namlu_ucu') && (adlar.includes('silah') || adlar.includes('taret')), `${k} düğümler`);
    }
  });

  // ---------------- JET1: jet çanta sırtta ----------------
  const jet1 = await p.evaluate(() => {
    if (game.running) endGame(false);
    startGame(); game.level = 5; game.ghosts = []; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9;
    const T = aracKur(true, 'jet'); game.player.x = T.x; game.player.y = T.y; aracBin();
    const o = {};
    const asil = window.aracGovdeCiz; let cagri = [];
    window.aracGovdeCiz = (ctx, TT, yuk, ek) => { cagri.push({ yuk, olcek: ek && ek.olcek }); };
    const cv = document.createElement('canvas').getContext('2d');
    for (const [ad, a] of [['asagi', Math.PI / 2], ['yukari', -Math.PI / 2], ['sag', 0], ['sol', Math.PI]]) {
      T.govdeA = a; T.taretA = a; T.hedefA = a; aracGuncelle(1 / 60);
      const s = aracJetSirt(game.player);
      cagri = []; aracCiz(cv); const alt = cagri.length; cagri = []; aracUstCiz(cv); const ust = cagri.length;
      o[ad] = { aci3d: game.player.aci3d, onde: s.onde, dx: s.dx, alt, ust, walk: game.player.walkTimer || 0 };
    }
    window.aracGovdeCiz = asil;
    o.sirt = Object.assign({}, ARAC_JET_SIRT); o.olcek = ARAC_TURLERI.jet.olcek;
    aracIn(); return o;
  });
  sina('JET1: jet çantada avcı nişan yönüne bakar; çanta sırtta (bakışın tersine kayar), arkası dönükse önde, yoksa arkada bir kez çizilir; havada yürümez', () => {
    const y = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))) < 0.05;
    assert.ok(y(jet1.asagi.aci3d, 0) && y(jet1.yukari.aci3d, Math.PI) && y(jet1.sag.aci3d, Math.PI / 2) && y(jet1.sol.aci3d, -Math.PI / 2), JSON.stringify(jet1));
    assert.ok(jet1.yukari.onde && !jet1.asagi.onde && !jet1.sag.onde && !jet1.sol.onde, 'önde/arkada');
    for (const k of ['asagi', 'yukari', 'sag', 'sol']) assert.equal(jet1[k].alt + jet1[k].ust, 1, `${k}: çanta ${jet1[k].alt}+${jet1[k].ust} kez çizildi`);
    assert.equal(jet1.yukari.ust, 1); assert.equal(jet1.asagi.alt, 1);
    assert.ok(jet1.sag.dx < 0 && jet1.sol.dx > 0, 'sağa bakarken çanta solda (sırtta)');
    assert.ok(jet1.sirt.dy <= 12 && jet1.sirt.k <= 0.6, `çanta başın üstünde değil: ${JSON.stringify(jet1.sirt)}`);
    for (const k of ['asagi', 'yukari', 'sag', 'sol']) assert.equal(jet1[k].walk, 0, `${k}: havada yürüyor`);
  });

  // ---------------- 11) kod ve metinler ----------------
  const temiz = (ad) => fs.readFileSync(path.join(WWW, ad), 'utf8').replace(/\/\/[^\n]*/g, '');
  sina('11) arac.js ve arac-3d.js kodunda Math.random yok', () => { assert.ok(!/Math\.random/.test(temiz('arac.js'))); assert.ok(!/Math\.random/.test(temiz('arac-3d.js'))); });
  sina('11) arac.js\'teki bütün t("…") anahtarları 5 dilde tanımlı (tür adları dahil)', () => {
    const anahtarlar = [...fs.readFileSync(path.join(WWW, 'arac.js'), 'utf8').matchAll(/\bt\("([^"]+)"\)/g)].map((m) => m[1]);
    for (const ad of ['Işık Cipi', 'Vakum Kamyonu', 'Yürüyen Robot', 'Hoverkraft', 'Sepetli Motor', 'Helikopter', 'Zeplin', 'Jet Çanta', 'Uçan Halı', 'Burada inemezsin', 'Araç yanıyor!']) assert.ok(anahtarlar.includes(ad), `t("${ad}") yok`);
    for (const d of ['en', 'es', 'zh', 'hi', 'ar']) { const s = fs.readFileSync(path.join(WWW, 'i18n', `${d}.js`), 'utf8'); for (const a of anahtarlar) assert.ok(s.includes(`"${a}":`), `${d}: ${a}`); }
  });
  sina('11) game.js kancaları (ARC1 sınırı korunur: ≤ 14 satır)', () => {
    const ark = fs.readFileSync(path.join(WWW, 'game.js'), 'utf8').split('\n').filter((s) => /ARC1|aracKur|aracGuncelle|aracHasarYut|aracZeminCiz|aracCiz|aracUstCiz|_aracIci/.test(s));
    assert.ok(ark.length <= 14, `kanca sayısı ${ark.length}`);
  });
} finally {
  await b.close(); sunucu.close();
}
sina('12) sayfa hatası yok', () => assert.deepEqual(hatalar, []));
console.log(sonuclar.join('\n'));
console.log(basarisiz ? `\n${basarisiz} BAŞARISIZ` : `\nHEPSİ GEÇTİ (${sonuclar.length})`);
process.exit(basarisiz ? 1 : 0);
