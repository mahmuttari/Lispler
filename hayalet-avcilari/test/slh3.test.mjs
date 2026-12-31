// Hayalet Avcıları SLH3: silah başına süper atış (olasılık, 3 kademe, hasar çarpanı, 6 süper türü), 3 kademeli efekt sprite'ları ve 12 ses.
// Sınananlar: 20 silahın olasılığı tanımlı ve karışık, kademe dağılımı (tohumlu çok sayıda zar), çarpanlar ve DPS artışı ≤ %15 (en kötü durum),
// gerçek atışta çarpanlı hasar, ağ olay alanları aynı, 12 farklı ses (dosya, süre), sprite'lar yüklü ve kademe başına çizim, parçacık sınırı,
// "az hareket", davranışlar (zincir, sekme, şok), sayfa hatası yok.
// Çalıştırma: node test/slh3.test.mjs   (KONTAK=<klasör> ile 3 kademeyi gösteren kontak sayfası PNG'si de yazılır)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const WWW = path.join(KOK, 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const CHROMIUM = process.env.CHROMIUM || '/opt/pw-browsers/chromium';
const KARAKTER = 'kinkin veryi kornet mark kent ponko gul rani beti fanatik silsen sercin'.split(' ');
const SILAH = 'baloncuk lazer yesil pompali bazuka yildiz ejder gokkusagi bumerang pervane testere'.split(' '); // BMR1: son üçü
const HEPSI = [...KARAKTER, ...SILAH];
const SES = 'superEnerji superYildirim superYay superOk superKristal superKristalYagmur superSekme superSekmeBuyuk superSok superSokBuyuk superPatla superPatlaBuyuk'.split(' ');
const sonuclar = [];
function sina(ad, fn) {
  try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); }
}

// 1) Dosyalar: ses ve sprite
const oyunMetni = fs.readFileSync(path.join(WWW, 'game.js'), 'utf8');
const superMetni = fs.readFileSync(path.join(WWW, 'super-atis.js'), 'utf8');
const sesMetni = fs.readFileSync(path.join(WWW, 'ses-sentez.js'), 'utf8');
const kayit = JSON.parse(fs.readFileSync(path.join(KOK, 'araclar', 'sfx-oyun-kayit.json'), 'utf8'));
sina('12 FARKLI süper atış sesi: dosya var, kayıtta, süre ≤ 1,25 sn, boyutlar farklı', () => {
  assert.equal(new Set(SES).size, 12);
  const boyutlar = new Set();
  for (const ad of SES) {
    const f = path.join(WWW, 'sfx', 'oyun', `${ad}-1.m4a`);
    assert.ok(fs.existsSync(f), `${ad} dosyası yok`);
    boyutlar.add(fs.statSync(f).size);
    const o = kayit.sesler[ad].surumler[0].olcum;
    assert.ok(o.sure > 0.3 && o.sure <= 1.25, `${ad} süre=${o.sure}`);
    assert.ok(o.tepe >= 0.6 && o.tepe <= 0.78, `${ad} tepe=${o.tepe}`);
    assert.ok(new RegExp(`\\b${ad}: \\d+\\b`).test(sesMetni), `SES_DOSYALARI ${ad}`); // SES6: süper atışlar artık 10 sürüm
    assert.ok(new RegExp(`tanim\\("${ad}"`).test(sesMetni), `sentez yedeği ${ad}`);
    assert.ok(new RegExp(`\\b${ad}: [0-9.]+`).test(sesMetni), `SES_HACIM ${ad}`);
  }
  assert.ok(boyutlar.size >= 11, `farklı boyut=${boyutlar.size}`);
});
sina('kademe 3 sesleri kademe 1-2 seslerinden daha gür (SES_HACIM) ve her tür 3 kademeyi kapsar', () => {
  const hacim = (ad) => Number(new RegExp(`\\b${ad}: ([0-9.]+)`).exec(sesMetni.slice(sesMetni.indexOf('const SES_HACIM')))[1]);
  for (const [k, b] of [['superEnerji', 'superYildirim'], ['superYay', 'superOk'], ['superKristal', 'superKristalYagmur'], ['superSekme', 'superSekmeBuyuk'], ['superSok', 'superSokBuyuk'], ['superPatla', 'superPatlaBuyuk']]) assert.ok(hacim(b) > hacim(k), `${b} > ${k}`);
});
const SPRITE = [];
for (const k of [1, 2, 3]) for (const ad of ['isik', 'halka', 'yildiz', 'parca1', 'parca2', 'iz']) SPRITE.push(`super-t${k}-${ad}`);
sina('18 sprite (kademe başına 6) dosyası var, liste.js\'te, küçük', () => {
  const liste = new Function(`${fs.readFileSync(path.join(WWW, 'gorsel', 'liste.js'), 'utf8')}; return GORSEL_LISTESI;`)();
  let toplam = 0;
  for (const ad of SPRITE) {
    const f = path.join(WWW, 'gorsel', `${ad}.webp`);
    assert.ok(fs.existsSync(f), ad); assert.ok(liste[ad], `liste ${ad}`);
    toplam += fs.statSync(f).size;
  }
  assert.ok(toplam < 120 * 1024, `toplam=${toplam}`);
});
sina('çevrimiçi olay alanları aynı: hit {gi,dmg,by}, mermi {gi,by}; süper kodu ağa dokunmaz', () => {
  assert.ok(/type: "hit", gi: g\._idx, dmg, by: online\.uid/.test(oyunMetni));
  assert.ok(/type: "mermi", gi: p\._idx, by: online\.uid/.test(oyunMetni));
  assert.ok(!/pendingEvents|rtdb|online\.(uid|mode)/.test(superMetni), 'super-atis.js ağa dokunmamalı');
  assert.ok(!/Math\.random/.test(superMetni), 'Math.random yok');
});

// 2) Tarayıcı
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4', '.glb': 'model/gltf-binary' };
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;

const b = await chromium.launch({ executablePath: CHROMIUM, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  const hatalar = [];
  const p = await b.newPage({ viewport: { width: 844, height: 390 } });
  p.on('pageerror', (e) => hatalar.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::|Firebase SDK/i.test(m.text())) hatalar.push(m.text()); });
  await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof superKarar === 'function');
  await p.evaluate(() => { startGame(); game.running = false; game.player.invuln = 1e9; });

  // Profil
  const pr = await p.evaluate(() => JSON.parse(JSON.stringify(SUPER_PROFIL)));
  sina('23 silahın (12 imza + 11 envanter) süper profili tanımlı', () => assert.deepEqual(Object.keys(pr).sort(), [...HEPSI].sort()));
  sina('olasılıklar %4-%15 arası ve karışık (en az 12 farklı oran)', () => {
    for (const k of HEPSI) assert.ok(pr[k].p >= 0.04 && pr[k].p <= 0.15, `${k}=${pr[k].p}`);
    assert.ok(new Set(HEPSI.map((k) => pr[k].p)).size >= 12);
  });
  sina('hızlı ateş eden silahta düşük, yavaşta yüksek (fanatik < bazuka; baloncuk < pompalı)', () => {
    assert.ok(pr.fanatik.p < pr.veryi.p && pr.fanatik.p < pr.bazuka.p); assert.ok(pr.baloncuk.p < pr.pompali.p); assert.ok(pr.yildiz.p < pr.bazuka.p);
  });
  sina('kademe olasılıkları: toplam 1, kademe 1 en sık, 3 en nadir; kademe dağılımı silaha göre değişir', () => {
    for (const k of HEPSI) {
      const q = pr[k].q;
      assert.ok(Math.abs(q[0] + q[1] + q[2] - 1) < 1e-9, k);
      assert.ok(q[0] > q[1] && q[1] > q[2], k);
    }
    assert.ok(new Set(HEPSI.map((k) => pr[k].q.join())).size >= 10);
  });
  sina('çarpanlar kademe arttıkça artar; kademe 3 ≥ 2,2×; en az 5 farklı süper tür dağılmış', () => {
    for (const k of HEPSI) { const m = pr[k].m; assert.ok(m[0] > 1 && m[1] > m[0] && m[2] > m[1] && m[2] >= 2.2, k); }
    const turler = new Set(HEPSI.map((k) => pr[k].tur));
    assert.ok(turler.size >= 6, [...turler].join());
    for (const t of turler) assert.ok(HEPSI.filter((k) => pr[k].tur === t).length >= 3, t);
  });
  const sesEsleme = await p.evaluate(() => Object.fromEntries(Object.entries(SUPER_SES)));
  sina('SUPER_SES: 6 tür, hepsi 12 sesten biri, 12 sesin hepsi kullanılıyor', () => {
    assert.equal(Object.keys(sesEsleme).length, 6);
    assert.deepEqual([...new Set(Object.values(sesEsleme).flat())].sort(), [...SES].sort());
    for (const v of Object.values(sesEsleme)) assert.notEqual(v[2], v[0]);
  });

  // DPS dengesi
  const dps = await p.evaluate(() => Object.fromEntries(Object.keys(SUPER_PROFIL).map((k) => [k, [superDpsArtisi(k, false), superDpsArtisi(k, true)]])));
  sina('ortalama DPS artışı silah başına ≤ %15 (ana hedef ve en kötü durum: ikinci hedefler hep var)', () => {
    for (const k of HEPSI) { assert.ok(dps[k][0] > 0.02 && dps[k][1] <= 0.15, `${k}: ${dps[k]}`); assert.ok(dps[k][0] <= dps[k][1] + 1e-12); }
  });

  // İstatistik: tohumlu zar
  const ist = await p.evaluate(() => {
    window.SUPER_ACIK = true;
    superTohumla(20261203);
    const N = 200000, o = {};
    for (const k of Object.keys(SUPER_PROFIL)) {
      let s = 0; const kad = [0, 0, 0]; let hasar = 0;
      for (let i = 0; i < N; i++) { const r = superKarar(k); if (r) { s++; kad[r.kademe - 1]++; hasar += r.carpan - 1; } }
      o[k] = { oran: s / N, kad: kad.map((x) => x / Math.max(1, s)), dps: hasar / N };
    }
    return o;
  });
  sina('süper oranı 200 bin zarda tanımlı olasılığa ±%0,6 uyar', () => { for (const k of HEPSI) assert.ok(Math.abs(ist[k].oran - pr[k].p) < 0.006, `${k}: ${ist[k].oran} / ${pr[k].p}`); });
  sina('kademe dağılımı tanımlıya ±%3 uyar (bazuka dahil)', () => { for (const k of HEPSI) for (let i = 0; i < 3; i++) assert.ok(Math.abs(ist[k].kad[i] - pr[k].q[i]) < 0.03, `${k} k${i + 1}: ${ist[k].kad[i]} / ${pr[k].q[i]}`); });
  sina('ölçülen DPS artışı (yalnız çarpan) hesaplananla uyuşur ve ≤ %15', () => { for (const k of HEPSI) { assert.ok(Math.abs(ist[k].dps - dps[k][0]) < 0.006, `${k}: ${ist[k].dps} / ${dps[k][0]}`); assert.ok(ist[k].dps <= 0.15, k); } });
  const ayri = await p.evaluate(() => { superTohumla(1); const a = []; for (let i = 0; i < 5; i++) a.push(superRnd()); superTohumla(1); const c = []; for (let i = 0; i < 5; i++) c.push(superRnd()); return [a, c]; });
  sina('zar tohumludur (aynı tohum aynı dizi, 0-1 arası)', () => { assert.deepEqual(ayri[0], ayri[1]); assert.ok(ayri[0].every((x) => x >= 0 && x < 1)); });

  // Gerçek atış: çarpanlı hasar ve alanlar
  const atis = await p.evaluate(() => {
    const o = {};
    superTohumla(777);
    for (const k of Object.keys(SUPER_PROFIL)) {
      const gun = ['baloncuk', 'lazer', 'yesil', 'pompali', 'bazuka', 'yildiz', 'ejder', 'gokkusagi'].includes(k);
      game.player.charKey = gun ? 'kinkin' : k; game.player.gun = gun ? k : ''; game.player.damage = 1; game.player.dead = false;
      let bulunan = null, sayi = 0;
      for (let i = 0; i < 4000 && !bulunan; i++) {
        game.projectiles.length = 0; game.shotCount = 0; sayi++;
        fireProjectile({ x: game.player.x + 150, y: game.player.y });
        const pr = game.projectiles.slice();
        if (pr.some((q) => q.sup)) bulunan = pr;
      }
      game.projectiles.length = 0;
      if (!bulunan) { o[k] = null; continue; }
      const q0 = bulunan[0];
      o[k] = { kademe: q0.sup, tur: q0.supTur, carpan: q0.supCarpan, hepsiSup: bulunan.every((q) => q.sup === q0.sup), pierce: q0.pierce,
        toplamOran: bulunan.reduce((s, q) => s + q.dmg, 0) / q0.supCarpan, mermiOran: q0.dmg / q0.supCarpan, dmgMul: gun ? GUNS[k].dmgMul * (GUNS[k].pay || 1) : 1, gun, adet: bulunan.length, sayi };
    }
    return o;
  });
  sina('gerçek atışta süper çıkar; kademe/tür/çarpan alanları var; bütün mermiler aynı kademe', () => {
    for (const k of HEPSI) {
      const a = atis[k]; assert.ok(a, `${k}: süper çıkmadı`);
      assert.equal(a.tur, pr[k].tur, k); assert.equal(a.carpan, pr[k].m[a.kademe - 1], k); assert.ok(a.hepsiSup, k);
    }
  });
  sina('süper atışta mermi başına hasar = süpersiz hasar × çarpan (taban hasarla karşılaştırma)', () => {
    for (const k of HEPSI) {
      const a = atis[k];
      if (a.gun) assert.ok(Math.abs(a.mermiOran - a.dmgMul) < 1e-9, `${k}: ${a.mermiOran} / ${a.dmgMul}`);   // envanter silahı: mermi başına hasar × çarpan
      else assert.ok(Math.abs(a.toplamOran - 1) < 1e-9, `${k}: Σ=${a.toplamOran}`);                          // imza atışı: Σ pay = 1, çarpanla büyür
    }
  });
  sina('delen süper ok bir hayalet daha deler (pierce +1)', () => { for (const k of HEPSI.filter((x) => pr[x].tur === 'delen')) assert.ok(atis[k].pierce >= 1, k); });

  // DLN1: delip geçen mermi ilk vuruşta avcı→hedef doğrultusuna döner (namlu merkezden kaymış olsa da arkadaki hayalete gider)
  const dln = await p.evaluate(() => {
    const o = {}, asil = window.superKarar;
    for (const k of Object.keys(SUPER_PROFIL).filter((x) => SUPER_PROFIL[x].tur === 'delen')) {
      const gun = !!GUNS[k];
      game.player.charKey = gun ? 'kinkin' : k; game.player.gun = gun ? k : ''; game.projectiles.length = 0; game.shotCount = 0;
      window.superKarar = (a) => ({ kademe: 1, carpan: SUPER_PROFIL[k].m[0], tur: 'delen', anahtar: a });
      fireProjectile({ x: game.player.x + 150, y: game.player.y });
      const q = game.projectiles[0], once = Math.atan2(q.vy, q.vx), hiz0 = Math.hypot(q.vx, q.vy);
      delenYonu(q); const sonra = Math.atan2(q.vy, q.vx), hiz1 = Math.hypot(q.vx, q.vy);
      const vx = q.vx; delenYonu(q); // ikinci çağrı değiştirmez
      o[k] = { once, sonra, hiz0, hiz1, ikinci: q.vx === vx };
    }
    const h = { vx: 3, vy: 4, mAci: 0, homing: true }; delenYonu(h); o.gudumlu = h.vx === 3 && h.vy === 4;
    window.superKarar = asil; game.projectiles.length = 0;
    return o;
  });
  sina('DLN1: delen mermi vuruştan sonra avcı→hedef doğrultusunda, hızı aynı, bir kez döner; güdümlü mermi kendi yolunda kalır', () => {
    const k = Object.keys(dln).filter((x) => x !== 'gudumlu'); assert.ok(k.length >= 3, k.join());
    for (const x of k) { const d = dln[x]; assert.ok(Math.abs(d.sonra) < 0.12, `${x}: ${d.once} → ${d.sonra}`); assert.ok(Math.abs(d.hiz1 - d.hiz0) < 1e-6, x); assert.ok(d.ikinci, x); }
    assert.ok(dln.gudumlu, 'güdümlü mermi döndü');
  });

  // Davranışlar
  const dav = await p.evaluate(() => {
    const yap = (x, y) => ({ x, y, r: 16, hp: 1000, cikis: 0, id: Math.floor(Math.random() * 1e9) });
    const o = {};
    game.player.charKey = 'kinkin'; game.player.gun = '';
    // zincir
    game.ghosts.length = 0; const a = yap(300, 300), c = yap(360, 300), d = yap(420, 320), uzak = yap(900, 900);
    game.ghosts.push(a, c, d, uzak);
    const ps = { x: 300, y: 300, vx: 500, vy: 0, dmg: 3, supCarpan: 3, sup: 3, supTur: 'zincir', supAnahtar: 'kinkin', hits: [] };
    SUPER_EFEKT.length = 0;
    superVurus(ps, a, performance.now());
    o.zincir = { c: 1000 - c.hp, d: 1000 - d.hp, uzak: 1000 - uzak.hp, a: 1000 - a.hp, sim: SUPER_EFEKT.filter((e) => e.tur === 'sim').length };
    // sekme
    game.ghosts.length = 0; const s1 = yap(300, 300), s2 = yap(380, 300); game.ghosts.push(s1, s2); game.projectiles.length = 0;
    superVurus({ x: 300, y: 300, vx: 500, vy: 0, dmg: 2.8, supCarpan: 2.8, sup: 3, supTur: 'sekme', supAnahtar: 'ponko', charKey: 'ponko', hits: [] }, s1, performance.now());
    const bp = game.projectiles[0];
    o.sekme = bp ? { dmg: bp.dmg, kalan: bp.supSekme, hedefeDogru: bp.vx > 0, hits: bp.hits.includes(s1) } : null;
    // şok: yalnız geri itme, hasarsız
    game.ghosts.length = 0; const k1 = yap(300, 300), k2 = yap(340, 300); game.ghosts.push(k1, k2);
    superVurus({ x: 300, y: 300, vx: 500, vy: 0, dmg: 2.6, supCarpan: 2.6, sup: 3, supTur: 'sok', supAnahtar: 'veryi', hits: [] }, k1, performance.now());
    o.sok = { hp: k2.hp, itildi: k2.x > 340 };
    game.ghosts.length = 0; game.projectiles.length = 0;
    return o;
  });
  sina('zincir: yakın hayaletlere 0,4 × temel hasar (kademe 3: 3 ark), uzağa gitmez, ana hedefe dokunmaz, şimşek çizgisi var', () => {
    assert.ok(Math.abs(dav.zincir.c - 0.4) < 1e-9 && Math.abs(dav.zincir.d - 0.4) < 1e-9, JSON.stringify(dav.zincir));
    assert.equal(dav.zincir.uzak, 0); assert.equal(dav.zincir.a, 0); assert.ok(dav.zincir.sim >= 2);
  });
  sina('sekme: ikinci hayalete süpersiz (temel) hasarlı yeni mermi, ilk hedefi yok sayar, kademe 3\'te 2 sekme', () => {
    assert.ok(dav.sekme && Math.abs(dav.sekme.dmg - 1) < 1e-9 && dav.sekme.kalan === 1 && dav.sekme.hedefeDogru && dav.sekme.hits);
  });
  sina('şok dalgası: komşuyu geri iter, hasar vermez', () => { assert.equal(dav.sok.hp, 1000); assert.ok(dav.sok.itildi); });

  const boss = await p.evaluate(() => {
    const g = { isBoss: true, x: 300, y: 300, r: 30, hp: 1000, cikis: 0 }, n = { x: 300, y: 300, r: 16, hp: 1000, cikis: 0 };
    const q = { sup: 3, supCarpan: 3, dmg: 3 };
    return { boss: superVurusHasari(q, g), normal: superVurusHasari(q, n), k1: superBossCarpan(1.4, g), tavan: superBossTavan(),
      tum: Object.values(SUPER_PROFIL).every((pr) => pr.m.every((m) => superBossCarpan(m, g) <= 1.5 + 1e-12)) };
  });
  sina('boss\'a süper çarpanı ≤ 1,5× (kademe 3 dahil); normal hayalette tam çarpan', () => {
    assert.ok(Math.abs(boss.boss - 1.5) < 1e-9, `boss=${boss.boss}`); assert.equal(boss.normal, 3); assert.equal(boss.k1, 1.4); assert.ok(boss.tavan <= 1.5 && boss.tum);
  });

  // Sprite yükleme ve kademe başına çizim
  await p.waitForFunction((adlar) => adlar.every((a) => !!gorsel(a)), SPRITE, { timeout: 20000 }).catch(() => {});
  const cizim = await p.evaluate((adlar) => {
    const yuklu = adlar.filter((a) => !!gorsel(a)).length;
    const c = document.createElement('canvas'); c.width = 200; c.height = 200; const ctx = c.getContext('2d');
    const sayim = {};
    for (const k of [1, 2, 3]) {
      SUPER_EFEKT.length = 0;
      const t0 = performance.now();
      superVurusEfekti(100, 100, k, 'patlama', 'yesil', 0, t0);
      const turler = {}; for (const e of SUPER_EFEKT) turler[e.tur] = (turler[e.tur] || 0) + 1;
      superEfektleriCiz(ctx, t0 + 120);
      const px = ctx.getImageData(0, 0, 200, 200).data; let dolu = 0; for (let i = 3; i < px.length; i += 4) if (px[i] > 20) dolu++;
      sayim[k] = { toplam: SUPER_EFEKT.length, turler, dolu, adlar: [...new Set(SUPER_EFEKT.map((e) => (e.ad ? e.ad : e.tur)))] };
      ctx.clearRect(0, 0, 200, 200);
    }
    return { yuklu, sayim };
  }, SPRITE);
  sina('18 sprite yüklendi (gorsel())', () => assert.equal(cizim.yuklu, 18));
  sina('her kademe çizer; kademe arttıkça parça ve çizilen alan artar (3 > 2 > 1)', () => {
    const s = cizim.sayim;
    for (const k of [1, 2, 3]) assert.ok(s[k].dolu > 200, `kademe ${k} dolu=${s[k].dolu}`);
    assert.ok(s[3].toplam > s[2].toplam && s[2].toplam > s[1].toplam, JSON.stringify([s[1].toplam, s[2].toplam, s[3].toplam]));
    assert.ok(s[3].dolu > s[2].dolu && s[2].dolu > s[1].dolu, JSON.stringify([s[1].dolu, s[2].dolu, s[3].dolu]));
    assert.ok((s[3].turler.halka || 0) >= 2 && (s[1].turler.halka || 0) === 1);
  });
  const sinir = await p.evaluate(() => {
    SUPER_EFEKT.length = 0; let en = 0;
    for (let i = 0; i < 60; i++) { superVurusEfekti(100 + i, 100, 3, 'patlama', 'yesil', 0, performance.now()); en = Math.max(en, SUPER_EFEKT.length); }
    const s = SUPER_PARCA_SINIR; SUPER_EFEKT.length = 0; return { en, s };
  });
  sina('parçacık sınırı: 60 kademe-3 patlamada bile ≤ 48 parça', () => { assert.equal(sinir.s, 48); assert.ok(sinir.en <= 48, `en=${sinir.en}`); });

  // Mermi çizimi (ışık, iz, ölçek)
  const mermi = await p.evaluate(() => {
    const c = document.createElement('canvas'); c.width = 200; c.height = 120; const ctx = c.getContext('2d');
    const r = {};
    for (const k of [1, 2, 3]) {
      ctx.clearRect(0, 0, 200, 120);
      superMermiCiz(ctx, { x: 100, y: 60, vx: 480, vy: 0, sup: k, supAnahtar: 'kornet' });
      const px = ctx.getImageData(0, 0, 200, 120).data; let dolu = 0; for (let i = 3; i < px.length; i += 4) if (px[i] > 20) dolu++;
      r[k] = { dolu, olcek: superMermiOlcek({ sup: k }) };
    }
    return r;
  });
  sina('süper mermi: kademe büyüdükçe ışık/iz alanı ve boyut artar', () => {
    assert.ok(mermi[3].dolu > mermi[2].dolu && mermi[2].dolu > mermi[1].dolu, JSON.stringify(mermi));
    assert.ok(mermi[1].olcek > 1 && mermi[2].olcek > mermi[1].olcek && mermi[3].olcek > mermi[2].olcek);
  });

  // Ses çağrıları
  const sesler = await p.evaluate((adlar) => adlar.every((a) => typeof audio[a] === 'function'), SES);
  sina('audio.<süper ses> işlevleri 12 sesin hepsi için tanımlı', () => assert.ok(sesler));

  // Az hareket
  await p.emulateMedia({ reducedMotion: 'reduce' });
  const az = await p.evaluate(() => { SUPER_EFEKT.length = 0; superVurusEfekti(100, 100, 3, 'patlama', 'yesil', 0, performance.now()); const n = SUPER_EFEKT.length; SUPER_EFEKT.length = 0; return n; });
  sina('"az hareket"te kademe 3 vuruşu yalnız sade ışık + halka (≤ 2 parça)', () => assert.ok(az <= 2, `az=${az}`));
  await p.emulateMedia({ reducedMotion: 'no-preference' });

  // Kontak sayfası (isteğe bağlı)
  if (process.env.KONTAK) {
    fs.mkdirSync(process.env.KONTAK, { recursive: true });
    const veri = await p.evaluate(() => {
      const silahlar = ['veryi', 'gul', 'kornet', 'kinkin', 'ponko', 'ejder'], kareler = [0.04, 0.12, 0.24, 0.42];
      const W = 150, H = 120, sut = 4 * 3, c = document.createElement('canvas');
      c.width = W * sut; c.height = H * silahlar.length; const ctx = c.getContext('2d');
      ctx.fillStyle = '#2b3a2a'; ctx.fillRect(0, 0, c.width, c.height);
      silahlar.forEach((s, r) => {
        for (let kd = 1; kd <= 3; kd++) kareler.forEach((t, ci) => {
          const x0 = ((kd - 1) * 4 + ci) * W, y0 = r * H;
          ctx.save(); ctx.beginPath(); ctx.rect(x0, y0, W, H); ctx.clip(); ctx.translate(x0, y0);
          ctx.fillStyle = (r + kd + ci) % 2 ? '#324532' : '#2b3a2a'; ctx.fillRect(0, 0, W, H);
          const t0 = 1e6; SUPER_EFEKT.length = 0;
          const tur = SUPER_PROFIL[s].tur;
          if (ci === 0) { superMermiCiz(ctx, { x: W * 0.55, y: H / 2, vx: 480, vy: 0, sup: kd, supAnahtar: s }); }
          else {
            superVurusEfekti(W / 2, H / 2, kd, tur, s, 0, t0);
            if (tur === 'zincir') superSimsekEkle(W / 2, H / 2, W / 2 + 55, H / 2 - 25, kd, s, t0);
            superEfektleriCiz(ctx, t0 + t * 1000);
          }
          ctx.restore();
        });
      });
      SUPER_EFEKT.length = 0;
      ctx.fillStyle = '#fff'; ctx.font = '12px sans-serif';
      silahlar.forEach((s, r) => ctx.fillText(s + ' · ' + SUPER_PROFIL[s].tur, 4, r * H + 12));
      for (let kd = 1; kd <= 3; kd++) ctx.fillText('KADEME ' + kd, (kd - 1) * 4 * W + W * 1.6, 12);
      return c.toDataURL('image/png');
    });
    fs.writeFileSync(path.join(process.env.KONTAK, 'kontak-super.png'), Buffer.from(veri.split(',')[1], 'base64'));
  }

  sina('sayfa hatası yok', () => assert.deepEqual(hatalar, [], hatalar.join(' | ').slice(0, 300)));
} finally {
  await b.close();
  sunucu.close();
}
console.log(sonuclar.join('\n'));
const hata = sonuclar.filter((s) => s.startsWith('✗')).length;
console.log(hata ? `\n${hata} sınama BAŞARISIZ` : `\nHepsi geçti (${sonuclar.length})`);
process.exit(hata ? 1 : 0);
