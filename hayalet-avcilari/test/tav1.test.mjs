// Hayalet Avcıları TAV1: tava — timsaha yaklaşınca avcın tavayı kendisi sallar; timsah viyaklayıp suya kaçar,
// 10 altın düşürür. Yalnız timsaha işler. Süreli tava, kıyı yasağı, bekleme, alınamaz pikap kuralları.
// Çalıştırma: node test/tav1.test.mjs   (Playwright + Chromium; ağ ve Firebase gerekmez)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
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

const sonuclar = [];
function sina(ad, fn) {
  try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); }
}

const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
const hatalar = [];
try {
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(() => {
    localStorage.setItem('hayaletAvcilariDil', 'tr');
    localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof timsahGuncelle === 'function' && typeof startGame === 'function');
  await p.waitForFunction(() => typeof animHazir === 'function' && animHazir('timsah') === 6, null, { timeout: 15000 });
  await p.waitForFunction(() => typeof tavaGuncelle === 'function', null, { timeout: 15000 });

  await p.evaluate(() => {
    // Düz, duvarsız bir sahne: ortada 300×300 göl, çevresi kara
    window.__sahne = () => {
      if (game.running) endGame(false);
      startGame(); game.paused = true; game.running = false; game.ghosts = []; game.spawnTimer = -1e9;
      const o = { x: Math.round(game.worldW / 2 - 150), y: Math.round(game.worldH / 2 - 150), w: 300, h: 300, carpisma: [{ t: 'k', x: 0, y: 0, w: 300, h: 300, rr: 0 }] };
      o.bicim = o.carpisma.map((q) => ({ ...q }));
      game.waters = [o]; game.walls = []; game.kopruler = []; game._kopruSular = game.waters;
      timsahSifirla();
      game._timsahSus = 1e9; game._timsahGez = 1e9; game._timsahAra = 0;
      const pl = game.player; pl.hp = 3; pl.invuln = 0; pl.dead = false; pl.dusus = null; pl.invisibleUntil = 0;
      return o;
    };
    window.__oyuncuyaKoy = (x, y) => {
      game.player.x = x; game.player.y = y;
      game.camera.x = x - game.W / 2; game.camera.y = y - game.H / 2;
    };
    // Gölün doğusunda, kıyıdan d px ötede oyuncu; timsah doğurulur
    window.__dogur = (o, d, dy = 0) => {
      const x = o.x + o.w + d, y = o.y + o.h / 2 + dy;
      __oyuncuyaKoy(x, y);
      return timsahGezdir(o, x, y);
    };
    // TAV1: her adımda önce tavaGuncelle, sonra timsahGuncelle
    window.__ilerlet = (sn, adim = 1 / 60) => {
      for (let z = 0; z < sn; z += adim) { tavaGuncelle(adim); timsahGuncelle(adim); }
    };
    window.__kovaya = (tm) => { for (let i = 0; i < 600 && tm.faz !== 'kov'; i++) { tavaGuncelle(1 / 60); timsahGuncelle(1 / 60); } return tm.faz === 'kov'; };
    window.__vurana = (tm, sn = 1) => {
      for (let z = 0; z < sn; z += 1 / 60) {
        const once = timsahKonum(tm);
        tavaGuncelle(1 / 60);
        if (tm.tava) { const sonra = timsahKonum(tm); return { faz: tm.faz, fark: Math.hypot(sonra.x - once.x, sonra.y - once.y) }; }
        timsahGuncelle(1 / 60);
      }
      return null;
    };
    window.__sudan = (x, y) => Math.min(...game.waters.map((w) => suUzakligi(w, x, y)));
    // TAV1 yardımcıları
    window.__tavaSifirla = () => { save.tava = false; game.sureliTava = null; tavaSifirla(); };
    window.__tavaAc = () => { save.tava = true; game.sureliTava = null; tavaSifirla(); };
    window.__altinToplam = () => (game.tava && game.tava.altin ? game.tava.altin.reduce((s, a) => s + (a.value || 0), 0) : 0);
    window.__timsahKonumFark = (tm, x, y) => { const k = timsahKonum(tm); return Math.hypot(k.x - x, k.y - y); };
  });

  // 1) tava yokken kov evresindeki timsah 90 px'te vurulmaz
  const r1 = await p.evaluate(() => {
    const o = __sahne(); __tavaSifirla();
    const tm = __dogur(o, 200);
    if (!__kovaya(tm)) return { hata: 'kov evresine geçilemedi' };
    // oyuncuyu timsahın 90 px yanına koy
    const k = timsahKonum(tm);
    __oyuncuyaKoy(k.x + 90, k.y);
    __ilerlet(0.5);
    return { tava: tm.tava, altin: game.tava.altin.length, faz: tm.faz };
  });
  sina('1 tava yokken kov evresindeki timsah 90 px\'te vurulmaz', () => {
    assert.ok(!r1.hata, r1.hata);
    assert.equal(r1.tava, undefined, 'tm.tava tanımsız olmalı');
    assert.equal(r1.altin, 0, 'altın düşmemeli');
  });

  // 2) save.tava = true: kov evresinde erişimde → tm.tava true, faz "don", 10 altın, toplam 10; 3 sn sonra can aynı, timsah listeden çıkar
  const r2 = await p.evaluate(() => {
    const o = __sahne(); __tavaAc();
    const tm = __dogur(o, 200);
    if (!__kovaya(tm)) return { hata: 'kov evresine geçilemedi' };
    const k = timsahKonum(tm);
    __oyuncuyaKoy(k.x + 90, k.y);
    const canOnce = game.player.hp;
    const v = __vurana(tm, 0.2);
    const vuruldu = tm.tava === true;
    const faz = v ? v.faz : null;
    const altin = game.tava.altin.length;
    const toplam = __altinToplam();
    __ilerlet(3);
    const canSonra = game.player.hp;
    const listede = game.timsahlar.includes(tm);
    return { vuruldu, faz, altin, toplam, canOnce, canSonra, listede };
  });
  sina('2 save.tava=true: erişimde vurulur, faz "don", 10 altın (toplam 10)', () => {
    assert.ok(!r2.hata, r2.hata);
    assert.equal(r2.vuruldu, true, 'tm.tava true olmalı');
    assert.equal(r2.faz, 'don', 'faz don olmalı');
    assert.equal(r2.altin, 10, 'altın sayısı 10');
    assert.equal(r2.toplam, 10, 'altın değer toplamı 10');
  });
  sina('2 3 sn sonra can aynı, timsah listeden çıkar', () => {
    assert.equal(r2.canSonra, r2.canOnce, 'can değişmemeli');
    assert.equal(r2.listede, false, 'timsah listeden çıkmalı');
  });

  // 3) altınların iniş noktaları suda değil; oyuncu üstlerine konup ilerletilince runPara 10 artar; pickups'a eklenmez
  const r3 = await p.evaluate(() => {
    const o = __sahne(); __tavaAc();
    const tm = __dogur(o, 200);
    if (!__kovaya(tm)) return { hata: 'kov evresine geçilemedi' };
    const k = timsahKonum(tm);
    __oyuncuyaKoy(k.x + 90, k.y);
    __ilerlet(0.2);
    const altinlar = game.tava.altin.slice();
    const sudan = altinlar.map((a) => __sudan(a.hx, a.hy));
    const paraOnce = game.runPara;
    const pikapOnce = game.pickups.length;
    // oyuncuyu altınların üstüne koy
    __ilerlet(0.8);
    for (const a of altinlar) { __oyuncuyaKoy(a.hx, a.hy); __ilerlet(0.05); }
    const paraSonra = game.runPara;
    const pikapSonra = game.pickups.length;
    return { sudan, paraOnce, paraSonra, pikapOnce, pikapSonra, altinSay: altinlar.length };
  });
  sina('3 altınların iniş noktaları suda değil', () => {
    assert.ok(!r3.hata, r3.hata);
    assert.equal(r3.altinSay, 10, '10 altın olmalı');
    for (const d of r3.sudan) assert.ok(d >= 0, `altın suda: ${d}`);
  });
  sina('3 oyuncu üstlerine konup ilerletilince runPara 10 artar, pickups değişmez', () => {
    assert.equal(r3.paraSonra - r3.paraOnce, 10, 'runPara 10 artmalı');
    assert.equal(r3.pikapSonra, r3.pikapOnce, 'pickups değişmemeli');
  });

  // 4) cik evresinde vuruş: faz "gir"; vuruştan hemen önce ve sonra timsahKonum farkı < 6 px
  const r4 = await p.evaluate(() => {
    const o = __sahne(); __tavaAc();
    const tm = __dogur(o, 200);
    // cik evresine kadar ilerlet
    for (let i = 0; i < 600 && tm.faz !== 'cik'; i++) { tavaGuncelle(1 / 60); timsahGuncelle(1 / 60); }
    if (tm.faz !== 'cik') return { hata: 'cik evresine geçilemedi: ' + tm.faz };
    const k = timsahKonum(tm);
    __oyuncuyaKoy(k.x + 90, k.y);
    const v = __vurana(tm, 0.2);
    return { faz: v ? v.faz : tm.faz, tava: tm.tava, fark: v ? v.fark : 999 };
  });
  sina('4 cik evresinde vuruş: faz "gir", konum farkı < 6 px', () => {
    assert.ok(!r4.hata, r4.hata);
    assert.equal(r4.tava, true, 'vurulmalı');
    assert.equal(r4.faz, 'gir', 'faz gir olmalı');
    assert.ok(r4.fark < 6, `konum farkı ${r4.fark}`);
  });

  // 5) kıyı saldırısı (timsahSaldirt) atılışta vurulur: isirdi true, can düşmez, konum farkı < 6 px, 10 altın
  const r5 = await p.evaluate(() => {
    const o = __sahne(); __tavaAc();
    // oyuncuyu kıyıya yakın koy
    const px = o.x + o.w + 60, py = o.y + o.h / 2;
    __oyuncuyaKoy(px, py);
    const tm = timsahSaldirt(o, px, py);
    if (!tm) return { hata: 'timsahSaldirt null' };
    const canOnce = game.player.hp;
    // atılış sonuna kadar ilerlet
    const v = __vurana(tm, 10);
    const canSonra = game.player.hp;
    const altin = game.tava.altin.length;
    const fark = v ? v.fark : 999;
    return { tava: tm.tava, isirdi: tm.isirdi, canOnce, canSonra, fark, altin };
  });
  sina('5 kıyı saldırısı atılışta vurulur: isirdi true, can düşmez, konum farkı < 6 px, 10 altın', () => {
    assert.ok(!r5.hata, r5.hata);
    assert.equal(r5.tava, true, 'vurulmalı');
    assert.equal(r5.isirdi, true, 'isirdi true olmalı');
    assert.equal(r5.canSonra, r5.canOnce, 'can düşmemeli');
    assert.ok(r5.fark < 6, `konum farkı ${r5.fark}`);
    assert.equal(r5.altin, 10, '10 altın');
  });

  // 6) vurulmaz: gez "bekle"; tur "sus" ve "bos"; faz "don"/"gir"/"bat"; aynı timsah ikinci kez (altın yine 10)
  const r6 = await p.evaluate(() => {
    const o = __sahne(); __tavaAc();
    const sonuc = {};
    // gez "bekle"
    {
      const tm = __dogur(o, 200);
      // bekle fazında tut
      const k = timsahKonum(tm);
      __oyuncuyaKoy(k.x + 90, k.y);
      __ilerlet(0.1);
      sonuc.bekle = { faz: tm.faz, tava: tm.tava };
    }
    // tur "sus" elle eklenmiş
    {
      __sahne(); __tavaAc();
      const tm = { tur: 'sus', x: o.x + o.w / 2, y: o.y + o.h / 2, kx: o.x + o.w / 2, ky: o.y + o.h / 2, ex: o.x + o.w / 2, ey: o.y + o.h / 2, iz: [], ft: 0, t: 0, yol: 0, a: 0, faz: 'bekle' };
      game.timsahlar.push(tm);
      __oyuncuyaKoy(tm.kx + 90, tm.ky);
      __ilerlet(0.1);
      sonuc.sus = { tava: tm.tava };
    }
    // tur "bos" elle eklenmiş
    {
      __sahne(); __tavaAc();
      const tm = { tur: 'bos', x: o.x + o.w / 2, y: o.y + o.h / 2, kx: o.x + o.w / 2, ky: o.y + o.h / 2, ex: o.x + o.w / 2, ey: o.y + o.h / 2, iz: [], ft: 0, t: 0, yol: 0, a: 0, faz: 'bekle' };
      game.timsahlar.push(tm);
      __oyuncuyaKoy(tm.kx + 90, tm.ky);
      __ilerlet(0.1);
      sonuc.bos = { tava: tm.tava };
    }
    // faz "don"
    {
      __sahne(); __tavaAc();
      const tm = __dogur(o, 200);
      if (__kovaya(tm)) {
        tm.faz = 'don'; tm.ft = 0;
        const k = timsahKonum(tm);
        __oyuncuyaKoy(k.x + 90, k.y);
        __ilerlet(0.1);
        sonuc.don = { tava: tm.tava };
      }
    }
    // faz "gir"
    {
      __sahne(); __tavaAc();
      const tm = __dogur(o, 200);
      if (__kovaya(tm)) {
        tm.faz = 'gir'; tm.ft = 0;
        const k = timsahKonum(tm);
        __oyuncuyaKoy(k.x + 90, k.y);
        __ilerlet(0.1);
        sonuc.gir = { tava: tm.tava };
      }
    }
    // faz "bat"
    {
      __sahne(); __tavaAc();
      const tm = __dogur(o, 200);
      if (__kovaya(tm)) {
        tm.faz = 'bat'; tm.ft = 0;
        const k = timsahKonum(tm);
        __oyuncuyaKoy(k.x + 90, k.y);
        __ilerlet(0.1);
        sonuc.bat = { tava: tm.tava };
      }
    }
    // aynı timsah ikinci kez
    {
      const o = __sahne(); __tavaAc();
      const tm = __dogur(o, 200);
      if (__kovaya(tm)) {
        const k = timsahKonum(tm);
        __oyuncuyaKoy(k.x + 90, k.y);
        let vurus = 0; const asilVur = window.tavaVur;
        window.tavaVur = function (t) { vurus++; return asilVur(t); };
        __ilerlet(0.2);
        const ilk = vurus, ilkAltin = game.tava.altin.length;
        // aynı timsaha yeniden yaklaş (kaçarken): ikinci vuruş olmamalı
        for (let i = 0; i < 40 && game.timsahlar.includes(tm); i++) {
          const k2 = timsahKonum(tm);
          __oyuncuyaKoy(k2.x + 30, k2.y);
          __ilerlet(1 / 60);
        }
        window.tavaVur = asilVur;
        sonuc.ikinci = { ilk, ilkAltin, son: vurus };
      }
    }
    return sonuc;
  });
  sina('6 vurulmaz: gez "bekle"', () => {
    assert.ok(r6.bekle, 'bekle yok');
    assert.equal(r6.bekle.tava, undefined, 'bekle fazında vurulmamalı');
  });
  sina('6 vurulmaz: tur "sus" ve "bos"', () => {
    assert.equal(r6.sus.tava, undefined, 'sus vurulmamalı');
    assert.equal(r6.bos.tava, undefined, 'bos vurulmamalı');
  });
  sina('6 vurulmaz: faz "don"/"gir"/"bat"', () => {
    assert.equal(r6.don.tava, undefined, 'don vurulmamalı');
    assert.equal(r6.gir.tava, undefined, 'gir vurulmamalı');
    assert.equal(r6.bat.tava, undefined, 'bat vurulmamalı');
  });
  sina('6 aynı timsah ikinci kez: altın yine 10', () => {
    assert.ok(r6.ikinci, 'ikinci yok');
    assert.equal(r6.ikinci.ilk, 1, 'ilk yaklaşmada bir vuruş');
    assert.equal(r6.ikinci.ilkAltin, 10, 'ilk vuruş 10 altın');
    assert.equal(r6.ikinci.son, 1, 'kaçan timsaha ikinci vuruş olmamalı');
  });

  // 7) kıyı yasağı: vuruştan sonra aynı gölde timsahGezdir ve timsahSaldirt null; 19,9 sn sonra hâlâ null; 20,1 sn sonra timsah döner;
  //    ikinci bir gölde hemen doğar; o.gecit = true olan suda 500 px ötede yasak yok, 300 px'te var (tavaKiyiYasak doğrudan)
  const r7 = await p.evaluate(() => {
    const o = __sahne(); __tavaAc();
    const tm = __dogur(o, 200);
    if (!__kovaya(tm)) return { hata: 'kov evresine geçilemedi' };
    const k = timsahKonum(tm);
    __oyuncuyaKoy(k.x + 90, k.y);
    __vurana(tm, 0.2);
    const vuruldu = tm.tava === true;
    __oyuncuyaKoy(o.x + o.w + 2000, o.y + o.h / 2); // ikinci timsaha tava sallanmasın
    // aynı gölde gezdir/saldırt
    const px = o.x + o.w + 60, py = o.y + o.h / 2;
    const g1 = timsahGezdir(o, px, py);
    const s1 = timsahSaldirt(o, px, py);
    // vuruştan 19,9 sn sonra
    for (let i = 0; i < Math.round(19.9 * 60) - 1; i++) tavaGuncelle(1 / 60);
    const g2 = timsahGezdir(o, px, py);
    const s2 = timsahSaldirt(o, px, py);
    // vuruştan 20,1 sn sonra
    for (let i = 0; i < 12; i++) tavaGuncelle(1 / 60);
    game.timsahlar.length = 0;
    const g3 = timsahGezdir(o, px, py);
    // ikinci göl
    const o2 = { x: o.x + 800, y: o.y, w: 300, h: 300, carpisma: [{ t: 'k', x: 0, y: 0, w: 300, h: 300, rr: 0 }] };
    o2.bicim = o2.carpisma.map((q) => ({ ...q }));
    game.waters.push(o2);
    const g4 = timsahGezdir(o2, o2.x + o2.w + 60, o2.y + o2.h / 2);
    // gecit testi
    const o3 = { x: o.x + 1600, y: o.y, w: 300, h: 300, gecit: true, carpisma: [{ t: 'k', x: 0, y: 0, w: 300, h: 300, rr: 0 }] };
    o3.bicim = o3.carpisma.map((q) => ({ ...q }));
    game.waters.push(o3);
    game.tava.korku.push({ su: o3, x: o3.x + o3.w, y: o3.y + o3.h / 2, kalan: 20 });
    const yasak500 = tavaKiyiYasak(o3, o3.x + o3.w + 500, o3.y + o3.h / 2);
    const yasak300 = tavaKiyiYasak(o3, o3.x + o3.w + 300, o3.y + o3.h / 2);
    return { vuruldu, g1: g1 === null, s1: s1 === null, g2: g2 === null, s2: s2 === null, g3: g3 !== null, g4: g4 !== null, yasak500, yasak300 };
  });
  sina('7 vuruştan sonra aynı gölde gezdir/saldırt null', () => {
    assert.ok(!r7.hata, r7.hata);
    assert.equal(r7.vuruldu, true, 'vurulmalı');
    assert.equal(r7.g1, true, 'gezdir null olmalı');
    assert.equal(r7.s1, true, 'saldırt null olmalı');
  });
  sina('7 19,9 sn sonra hâlâ null', () => {
    assert.equal(r7.g2, true, '19.9 sn sonra gezdir null');
    assert.equal(r7.s2, true, '19.9 sn sonra saldırt null');
  });
  sina('7 20,1 sn sonra timsah döner', () => {
    assert.equal(r7.g3, true, '20.1 sn sonra gezdir döner');
  });
  sina('7 ikinci gölde hemen doğar', () => {
    assert.equal(r7.g4, true, 'ikinci gölde doğar');
  });
  sina('7 gecit: 500 px ötede yasak yok, 300 px\'te var', () => {
    assert.equal(r7.yasak500, false, '500 px ötede yasak olmamalı');
    assert.equal(r7.yasak300, true, '300 px ötede yasak olmalı');
  });

  // 8) yalnız timsah: oyuncunun 50 px yanına hayalet konup tavaGuncelle 60 kez çalışınca hayaletin hp'si değişmez;
  //    timsahın üstüne game.projectiles'a mermi konup tavaGuncelle + timsahGuncelle çalışınca tm.tava tanımsız ve faz değişmedi (save.tava = false iken)
  const r8 = await p.evaluate(() => {
    const o = __sahne(); __tavaSifirla();
    const tm = __dogur(o, 200);
    if (!__kovaya(tm)) return { hata: 'kov evresine geçilemedi' };
    const k = timsahKonum(tm);
    __oyuncuyaKoy(k.x + 90, k.y);
    // hayalet
    const gh = { x: game.player.x + 50, y: game.player.y, hp: 5, maxHp: 5, r: 14, tur: 'normal', kind: 'ghost' };
    game.ghosts.push(gh);
    for (let i = 0; i < 60; i++) tavaGuncelle(1 / 60);
    const ghHp = gh.hp;
    // mermi
    const fazOnce = tm.faz;
    game.projectiles.push({ x: tm.kx, y: tm.ky, vx: 0, vy: 0, r: 4, hasar: 1, kind: 'mermi' });
    tavaGuncelle(1 / 60); timsahGuncelle(1 / 60);
    return { ghHp, tava: tm.tava, fazOnce, fazSonra: tm.faz };
  });
  sina('8 hayaletin hp\'si değişmez', () => {
    assert.ok(!r8.hata, r8.hata);
    assert.equal(r8.ghHp, 5, 'hayalet hp değişmemeli');
  });
  sina('8 mermi timsahı tavalamaz, faz değişmez', () => {
    assert.equal(r8.tava, undefined, 'tm.tava tanımsız olmalı');
    assert.equal(r8.fazSonra, r8.fazOnce, 'faz değişmemeli');
  });

  // 9) bekleme: erişimde iki vurulabilir timsah (elle eklenmiş) → ilk karede yalnız biri; 0,5 sn sonra öteki
  const r9 = await p.evaluate(() => {
    const o = __sahne(); __tavaAc();
    const px = o.x + o.w + 60, py = o.y + o.h / 2;
    __oyuncuyaKoy(px, py);
    const tm1 = { tur: 'gez', x: o.x + o.w / 2, y: o.y + o.h / 2, kx: px - 90, ky: py, ex: o.x + o.w / 2, ey: o.y + o.h / 2, iz: [], ft: 0, t: 0, yol: 0, a: 0, faz: 'kov' };
    const tm2 = { tur: 'gez', x: o.x + o.w / 2, y: o.y + o.h / 2, kx: px - 90, ky: py + 10, ex: o.x + o.w / 2, ey: o.y + o.h / 2, iz: [], ft: 0, t: 0, yol: 0, a: 0, faz: 'kov' };
    game.timsahlar.push(tm1, tm2);
    tavaGuncelle(1 / 60);
    const ilk = { t1: tm1.tava === true, t2: tm2.tava === true };
    // 0.5 sn ilerlet
    for (let i = 0; i < 32; i++) tavaGuncelle(1 / 60);
    const son = { t1: tm1.tava === true, t2: tm2.tava === true };
    return { ilk, son };
  });
  sina('9 bekleme: ilk karede yalnız biri', () => {
    const adet = (r9.ilk.t1 ? 1 : 0) + (r9.ilk.t2 ? 1 : 0);
    assert.equal(adet, 1, `ilk karede ${adet} vuruldu`);
  });
  sina('9 0,5 sn sonra öteki', () => {
    assert.equal(r9.son.t1, true, 't1 vurulmalı');
    assert.equal(r9.son.t2, true, 't2 vurulmalı');
  });

  // 10) sallamaz: oyuncu ölü; game.devamBekliyor; game.evPerde; p.dusus; aracTank = { icinde: true } (sonra eski değerlere dön)
  const r10 = await p.evaluate(() => {
    const o = __sahne(); __tavaAc();
    const tm = __dogur(o, 200);
    if (!__kovaya(tm)) return { hata: 'kov evresine geçilemedi' };
    const k = timsahKonum(tm);
    __oyuncuyaKoy(k.x + 90, k.y);
    const pl = game.player;
    const eski = { dead: pl.dead, devam: game.devamBekliyor, evPerde: game.evPerde, dusus: pl.dusus, aracTank: aracTank };
    const sonuc = {};
    // ölü
    pl.dead = true;
    sonuc.olu = tavaSallayabilir();
    pl.dead = eski.dead;
    // devamBekliyor
    game.devamBekliyor = true;
    sonuc.devam = tavaSallayabilir();
    game.devamBekliyor = eski.devam;
    // evPerde
    game.evPerde = true;
    sonuc.evPerde = tavaSallayabilir();
    game.evPerde = eski.evPerde;
    // dusus
    pl.dusus = { t: 0 };
    sonuc.dusus = tavaSallayabilir();
    pl.dusus = eski.dusus;
    // aracTank
    aracTank = { icinde: true };
    sonuc.aracTank = tavaSallayabilir();
    aracTank = eski.aracTank;
    // geri yükle
    pl.dead = eski.dead; game.devamBekliyor = eski.devam; game.evPerde = eski.evPerde; pl.dusus = eski.dusus; aracTank = eski.aracTank;
    return sonuc;
  });
  sina('10 sallamaz: oyuncu ölü', () => { assert.ok(!r10.hata, r10.hata); assert.equal(r10.olu, false, 'ölüyken sallamamalı'); });
  sina('10 sallamaz: game.devamBekliyor', () => { assert.equal(r10.devam, false, 'devamBekliyor'); });
  sina('10 sallamaz: game.evPerde', () => { assert.equal(r10.evPerde, false, 'evPerde'); });
  sina('10 sallamaz: p.dusus', () => { assert.equal(r10.dusus, false, 'dusus'); });
  sina('10 sallamaz: aracTank.icinde', () => { assert.equal(r10.aracTank, false, 'aracTank'); });

  // 11) süreli: tavaSureliBaslat() true, tavaVar() true, 89 sn sonra açık, 91 sn sonra game.sureliTava null;
  //     oyuncu ölüyken süre akmaz; save.tava = true iken tavaSureliBaslat() false; startGame() sonrası game.sureliTava null
  const r11 = await p.evaluate(() => {
    const o = __sahne(); __tavaSifirla();
    const basladi = tavaSureliBaslat();
    const varMi = tavaVar();
    // 89 sn
    for (let i = 0; i < 89 * 60; i++) tavaGuncelle(1 / 60);
    const acik89 = game.sureliTava !== null;
    // 2 sn daha (91)
    for (let i = 0; i < 2 * 60; i++) tavaGuncelle(1 / 60);
    const son91 = game.sureliTava;
    // ölüyken süre akmaz
    __tavaSifirla();
    tavaSureliBaslat();
    const kalanOnce = game.sureliTava ? game.sureliTava.kalan : 0;
    game.player.dead = true;
    for (let i = 0; i < 60; i++) tavaGuncelle(1 / 60);
    const kalanSonra = game.sureliTava ? game.sureliTava.kalan : 0;
    game.player.dead = false;
    // save.tava = true iken başlatma false
    save.tava = true;
    const ikinci = tavaSureliBaslat();
    save.tava = false;
    // startGame sonrası null
    startGame();
    const startSonra = game.sureliTava;
    return { basladi, varMi, acik89, son91, kalanOnce, kalanSonra, ikinci, startSonra };
  });
  sina('11 tavaSureliBaslat() true, tavaVar() true', () => {
    assert.equal(r11.basladi, true, 'başlatma true');
    assert.equal(r11.varMi, true, 'tavaVar true');
  });
  sina('11 89 sn sonra açık, 91 sn sonra null', () => {
    assert.equal(r11.acik89, true, '89 sn sonra açık olmalı');
    assert.equal(r11.son91, null, '91 sn sonra null olmalı');
  });
  sina('11 oyuncu ölüyken süre akmaz', () => {
    assert.equal(r11.kalanSonra, r11.kalanOnce, 'süre akmamalı');
  });
  sina('11 save.tava = true iken tavaSureliBaslat() false', () => {
    assert.equal(r11.ikinci, false, 'kalıcı sahiplikte başlatma false');
  });
  sina('11 startGame() sonrası game.sureliTava null', () => {
    assert.equal(r11.startSonra, null, 'startGame sonrası null');
  });

  // 12) alınamaz kuralı: pikapAlinamaz({kind:"silah", value: lazer indisi}) sahipken true, değilken false;
  //     {kind:"tava"} save.tava ile true. Gerçek döngü: sahip olunan silah pikabı üstüne konup update 30 kez → pikap hâlâ pickups'ta,
  //     konumu değişmedi, save.bulunanSilah boş, runPara aynı; sahip olunmayan silah pikabı alınır. gec1Miknatis(1/60) alınamaz pikabı toplamaz.
  const r12 = await p.evaluate(() => {
    const o = __sahne(); __tavaSifirla();
    const anahtarlar = Object.keys(GUNS);
    // lazer anahtarı yoksa sahip olunmayan ilk silahı kullan
    const lazerAnahtar = anahtarlar.find((k) => /lazer/i.test(k)) || anahtarlar[0];
    const lazerIndis = anahtarlar.indexOf(lazerAnahtar);
    // sahipken
    save.ownedGuns = save.ownedGuns || {};
    save.ownedGuns[lazerAnahtar] = true;
    const sahipken = pikapAlinamaz({ kind: 'silah', value: lazerIndis });
    // değilken
    delete save.ownedGuns[lazerAnahtar];
    const degilken = pikapAlinamaz({ kind: 'silah', value: lazerIndis });
    // tava
    save.tava = true;
    const tavaTrue = pikapAlinamaz({ kind: 'tava' });
    save.tava = false;
    const tavaFalse = pikapAlinamaz({ kind: 'tava' });
    // gerçek döngü: sahip olunan silah pikabı
    save.ownedGuns[lazerAnahtar] = true;
    const px = game.player.x, py = game.player.y;
    const pk = { kind: 'silah', value: lazerIndis, x: px, y: py, x0: px, y0: py, t: 0 };
    game.pickups.push(pk);
    const paraOnce = game.runPara;
    const bulunanOnce = save.bulunanSilah;
    for (let i = 0; i < 30; i++) update(1 / 60, performance.now());
    const halaVar = game.pickups.includes(pk);
    const konumAyni = pk.x === px && pk.y === py;
    const bulunanSonra = save.bulunanSilah;
    const paraSonra = game.runPara;
    // sahip olunmayan silah pikabı
    delete save.ownedGuns[lazerAnahtar];
    const pk2 = { kind: 'silah', value: lazerIndis, x: px, y: py, x0: px, y0: py, t: 0 };
    game.pickups.push(pk2);
    for (let i = 0; i < 30; i++) update(1 / 60, performance.now());
    const pk2Alindi = !game.pickups.includes(pk2);
    // gec1Miknatis
    save.ownedGuns[lazerAnahtar] = true;
    const pk3 = { kind: 'silah', value: lazerIndis, x: px + 10, y: py, x0: px + 10, y0: py, t: 0 };
    game.pickups.push(pk3);
    if (typeof gec1Miknatis === 'function') gec1Miknatis(1 / 60);
    const pk3Alindi = !game.pickups.includes(pk3);
    return { sahipken, degilken, tavaTrue, tavaFalse, halaVar, konumAyni, bulunanOnce, bulunanSonra, paraOnce, paraSonra, pk2Alindi, pk3Alindi };
  });
  sina('12 pikapAlinamaz: sahipken true, değilken false', () => {
    assert.equal(r12.sahipken, true, 'sahipken true');
    assert.equal(r12.degilken, false, 'değilken false');
  });
  sina('12 pikapAlinamaz: tava save.tava ile true', () => {
    assert.equal(r12.tavaTrue, true, 'save.tava true iken true');
    assert.equal(r12.tavaFalse, false, 'save.tava false iken false');
  });
  sina('12 gerçek döngü: sahip olunan silah pikabı alınmaz', () => {
    assert.equal(r12.halaVar, true, 'pikap pickups\'ta kalmalı');
    assert.equal(r12.konumAyni, true, 'konum değişmemeli');
    assert.equal(r12.bulunanSonra, r12.bulunanOnce, 'save.bulunanSilah değişmemeli');
    assert.equal(r12.paraSonra, r12.paraOnce, 'runPara değişmemeli');
  });
  sina('12 sahip olunmayan silah pikabı alınır', () => {
    assert.equal(r12.pk2Alindi, true, 'alınmalı');
  });
  sina('12 gec1Miknatis alınamaz pikabı toplamaz', () => {
    assert.equal(r12.pk3Alindi, false, 'miknatis alınamaz pikabı toplamamalı');
  });

  // 13) çevrimiçi: rp.timsahlar içindeki (online.remotePlayers) timsaha vurulmaz; online.mode = "client" taklidinde altınlar game.tava.altin'da kalır
  const r13 = await p.evaluate(() => {
    const o = __sahne(); __tavaAc();
    const eskiMode = online.mode, eskiRp = online.remotePlayers;
    try {
      // uzak oyuncunun timsahı yalnız online.remotePlayers[*].timsahlar'da durur (game.timsahlar'da değil)
      online.mode = 'host';
      const px = game.player.x, py = game.player.y;
      const uzak = { id: 'u1', tur: 'gez', faz: 'kov', ft: 0, x: px + 40, y: py, kx: px + 40, ky: py, ex: px + 40, ey: py, iz: [] };
      online.remotePlayers = { u: { timsahlar: [uzak] } };
      for (let i = 0; i < 30; i++) tavaGuncelle(1 / 60);
      const uzakVuruldu = uzak.tava === true;
      online.remotePlayers = eskiRp;
      // istemci: kendi timsahına vurunca altınlar game.tava.altin'da, game.pickups'a bir şey eklenmez
      const tm = __dogur(o, 200);
      if (!tm || !__kovaya(tm)) return { hata: 'kov evresine geçilemedi', uzakVuruldu };
      online.mode = 'client';
      const once = game.pickups.length;
      const k = timsahKonum(tm);
      __oyuncuyaKoy(k.x + 90, k.y);
      tavaGuncelle(1 / 60);
      return { uzakVuruldu, vuruldu: tm.tava === true, altinClient: game.tava.altin.length, pickupFark: game.pickups.length - once };
    } finally { online.mode = eskiMode; online.remotePlayers = eskiRp; }
  });
  sina('13 çevrimiçi: uzak timsah vurulmaz', () => {
    assert.ok(!r13.hata, r13.hata);
    assert.equal(r13.uzakVuruldu, false, 'uzak timsah vurulmamalı');
  });
  sina('13 client modunda altınlar game.tava.altin\'da kalır', () => {
    assert.ok(!r13.hata, r13.hata);
    assert.equal(r13.vuruldu, true, 'istemcide kendi timsahı vurulmalı');
    assert.equal(r13.altinClient, 10, 'altınlar game.tava.altin içinde olmalı');
    assert.equal(r13.pickupFark, 0, 'game.pickups içine eklenmemeli');
  });

  // 14) kaynak: fetch ile tava.js ve tava-cizim.js metninde "Math.random" geçmez
  const r14 = await p.evaluate(async () => {
    const metinler = {};
    for (const ad of ['tava.js', 'tava-cizim.js']) {
      try {
        const r = await fetch(ad);
        metinler[ad] = await r.text();
      } catch (e) { metinler[ad] = ''; }
    }
    return metinler;
  });
  sina('14 kaynak: tava.js ve tava-cizim.js\'de Math.random yok', () => {
    for (const [ad, metin] of Object.entries(r14)) {
      assert.ok(metin.length > 0, `${ad} okunamadı`);
      assert.ok(!metin.includes('Math.random'), `${ad} içinde Math.random var`);
    }
  });

  // Sonuçlar
  for (const s of sonuclar) console.log(s);
  if (hatalar.length) {
    console.log('✗ sayfa hatası:');
    for (const h of hatalar) console.log('  ' + h);
  }
  const basarisiz = sonuclar.filter((s) => s.startsWith('✗')).length;
  console.log(`\n${sonuclar.length - basarisiz}/${sonuclar.length} geçti`);
  if (basarisiz > 0 || hatalar.length > 0) process.exitCode = 1;
} finally {
  await b.close();
  sunucu.close();
}
if (sonuclar.some((s) => s.startsWith('✗')) || hatalar.length) process.exit(1);
