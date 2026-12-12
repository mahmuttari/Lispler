// Hayalet Avcıları BSS1: boss vuruş sesleri (vuruş başına nida + efekt, seçilen perde) sınamaları. Çalıştırma: node test/bss1.test.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const WWW = path.join(KOK, 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg' };
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;

const sonuclar = [];
async function sina(ad, fn) {
  try { await fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); }
}

// BSS1: 20 ses adı ve beklenen perde aralıkları
const TIZ = [1.14, 1.24], PES = [0.81, 0.88];
const SESLER = [
  { ad: 'bossDuz', perde: TIZ, nida: 'bossDuzNida' },
  { ad: 'bossBum', perde: PES, nida: 'bossBumNida' },
  { ad: 'bossKanca', perde: PES, nida: 'bossKancaNida' },
  { ad: 'bossVurus', perde: PES, nida: 'bossVurusNida' },
  { ad: 'bossYelpaze', perde: TIZ, nida: 'bossYelpazeNida' },
  { ad: 'bossHalka', perde: PES, nida: 'bossHalkaNida' },
  { ad: 'bossAtilis', perde: PES, nida: 'bossAtilisNida' },
  { ad: 'bossMeteor', perde: PES, nida: 'bossMeteorNida' },
  { ad: 'bossSarmal', perde: PES, nida: 'bossSarmalNida' },
  { ad: 'bossKalkan', perde: PES, nida: 'bossKalkanNida' },
];
const TUM_ADLAR = SESLER.flatMap((s) => [s.ad, s.nida]);
const PERDE_HARITASI = Object.fromEntries(SESLER.map((s) => [s.ad, s.perde]));

// ============ A) Durağan sınamalar (tarayıcısız) ============
await sina('(A1) www/sfx/oyun/<ad>-1.m4a: 20 dosyanın hepsi var, boyutu 1..30 KB', async () => {
  for (const ad of TUM_ADLAR) {
    const f = path.join(WWW, 'sfx', 'oyun', `${ad}-1.m4a`);
    assert.ok(fs.existsSync(f), `${ad}-1.m4a yok`);
    const boy = fs.statSync(f).size;
    assert.ok(boy >= 1024 && boy <= 30 * 1024, `${ad}-1.m4a boyut ${boy}`);
  }
});

await sina('(A2) araclar/sfx-oyun-kayit.json: 20 ad kayıtlı, surum_sayisi 1, kaynak BSS1, bas_sessizlik_ms < 30, 0.35 <= tepe <= 0.95', async () => {
  const f = path.join(KOK, 'araclar', 'sfx-oyun-kayit.json');
  assert.ok(fs.existsSync(f), 'kayıt dosyası yok');
  const j = JSON.parse(fs.readFileSync(f, 'utf8'));
  assert.ok(j.sesler, 'sesler alanı yok');
  for (const ad of TUM_ADLAR) {
    const k = j.sesler[ad];
    assert.ok(k, `${ad} kayıtlı değil`);
    assert.equal(k.surum_sayisi, 1, `${ad} surum_sayisi`);
    assert.ok(Array.isArray(k.surumler) && k.surumler[0], `${ad} surumler[0] yok`);
    assert.ok(String(k.surumler[0].kaynak || '').includes('BSS1'), `${ad} kaynak BSS1 içermeli`);
    const o = k.surumler[0].olcum; // ölçüm sürüm kaydında (araclar/sfx_oyun.py olc)
    assert.ok(o && o.bas_sessizlik_ms < 30, `${ad} bas_sessizlik_ms ${o && o.bas_sessizlik_ms}`);
    assert.ok(o.tepe >= 0.35 && o.tepe <= 0.95, `${ad} tepe ${o.tepe}`);
  }
});

await sina('(A3) www/ses-sentez.js: tanim, SES_DOSYALARI, PERDE ve BOSLUK satırları BSS1 için doğru', async () => {
  const src = fs.readFileSync(path.join(WWW, 'ses-sentez.js'), 'utf8');
  // BOSLUK değerleri yalnız "const BOSLUK = { ... };" nesnesinin içinden okunur (SES_DOSYALARI'ndaki "<ad>: 1" karışmasın)
  const bBas = src.indexOf('const BOSLUK = {');
  const boslukBlok = src.slice(bBas, src.indexOf('};', bBas));
  const boslukDegeri = (ad) => {
    const m = boslukBlok.match(new RegExp(`\\b${ad}:\\s*(\\d+)\\b`));
    return m ? Number(m[1]) : null;
  };
  for (const s of SESLER) {
    for (const ad of [s.ad, s.nida]) {
      assert.ok(new RegExp(`tanim\\(\\s*["']${ad}["']`).test(src), `tanim("${ad}") yok`);
      assert.ok(new RegExp(`\\b${ad}: 1\\b`).test(src), `SES_DOSYALARI "${ad}: 1" yok`);
      const perdeRe = new RegExp(`\\b${ad}:\\s*\\[\\s*([\\d.]+)\\s*,\\s*([\\d.]+)\\s*\\]`);
      const pm = src.match(perdeRe);
      assert.ok(pm, `PERDE "${ad}: [a, b]" yok`);
      assert.equal(Number(pm[1]), s.perde[0], `${ad} PERDE alt`);
      assert.equal(Number(pm[2]), s.perde[1], `${ad} PERDE üst`);
    }
    const b = boslukDegeri(s.ad);
    assert.ok(b !== null, `${s.ad} BOSLUK yok`);
    if (s.ad === 'bossMeteor') assert.ok(b >= 400, `bossMeteor BOSLUK ${b} >= 400`);
    else assert.ok(b > 0, `${s.ad} BOSLUK ${b} > 0`);
    const bn = boslukDegeri(s.nida);
    assert.ok(bn !== null, `${s.nida} BOSLUK yok`);
    if (s.nida === 'bossDuzNida') assert.ok(bn >= 3000, `bossDuzNida BOSLUK ${bn} >= 3000`);
    else assert.ok(bn >= 300, `${s.nida} BOSLUK ${bn} >= 300`);
  }
});

await sina('(A4) www/boss-saldiri.js: bsAtisSes/audio.hit yok, Math.random yok, BS_SES tam olarak beklenen dizi', async () => {
  const src = fs.readFileSync(path.join(WWW, 'boss-saldiri.js'), 'utf8');
  assert.ok(!/bsAtisSes/.test(src), 'bsAtisSes hâlâ var');
  assert.ok(!/audio\.hit/.test(src), 'audio.hit hâlâ var');
  assert.ok(!/Math\.random\(/.test(src), 'Math.random var');
  const m = src.match(/const\s+BS_SES\s*=\s*(\[[^\]]*\])/);
  assert.ok(m, 'BS_SES dizisi yok');
  const dizi = JSON.parse(m[1].replace(/'/g, '"'));
  assert.deepEqual(dizi, ['', 'bossBum', 'bossKanca', 'bossVurus', 'bossYelpaze', 'bossHalka', 'bossAtilis', 'bossMeteor', 'bossSarmal']);
});

await sina('(A5) www/game.js: audio.bossDuz() ve audio.bossDuzNida() geçer; audio.bossAtis() geçmez', async () => {
  const src = fs.readFileSync(path.join(WWW, 'game.js'), 'utf8');
  assert.ok(/audio\.bossDuz\(\)/.test(src), 'audio.bossDuz() yok');
  assert.ok(/audio\.bossDuzNida\(\)/.test(src), 'audio.bossDuzNida() yok');
  assert.ok(!/audio\.bossAtis\(\)/.test(src), 'audio.bossAtis() hâlâ var');
});

// ============ B) Tarayıcı sınamaları ============
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium',
  args: ['--autoplay-policy=no-user-gesture-required'],
});
const hatalar = [];
const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
p.on('pageerror', (e) => hatalar.push(e.message));
await p.addInitScript(() => {
  localStorage.setItem('hayaletAvcilariDil', 'tr');
  localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
  localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
});
await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
await p.goto(adres, { waitUntil: 'load' });
await p.waitForFunction(() => typeof startGame === 'function' && typeof bossSaldiriKur === 'function' && !!gorsel('elit-kalkanli'), null, { timeout: 20000 });

await p.evaluate(() => {
  // Sahne: duraklatılmış, hayaletsiz, ölümsüz oyuncu; oyun döngüsü çalışır (paused=false verilince)
  window.__kur = (level = 3) => {
    if (game.running) endGame(false);
    online.mode = null;
    startGame();
    game.paused = true; game.ghosts = []; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9;
    game.player.invuln = 1e9; game.player.dead = false; game.player.dusus = null;
    game.level = level; buildWalls(); buildWaters(); buildHazards();
    game.ghosts = []; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9;
    return game;
  };
  window.__boss = (lv = 3, x = 800, y = 600) => {
    __kur(lv); game.player.x = 400; game.player.y = 600; spawnBoss();
    const bo = game.ghosts[0]; bo.x = x; bo.y = y; bo.speed = 0; bo.hp = bo.maxHp = 1000; bo.nextShot = 1e12; return bo;
  };
  window.__oyuncu = (x, y) => { game.player.x = x; game.player.y = y; game.player.invuln = 0; game.player.dead = false; game.player.hp = 99; game.player.invisibleUntil = 0; };
  // BSS1: 20 adın her biri için audio[ad]'ı sar; asıl çalma gerekmez
  window.__ses = [];
  window.__asilAudio = {};
  for (const ad of ['bossDuz','bossBum','bossKanca','bossVurus','bossYelpaze','bossHalka','bossAtilis','bossMeteor','bossSarmal','bossKalkan','bossDuzNida','bossBumNida','bossKancaNida','bossVurusNida','bossYelpazeNida','bossHalkaNida','bossAtilisNida','bossMeteorNida','bossSarmalNida','bossKalkanNida']) {
    window.__asilAudio[ad] = audio[ad];
    audio[ad] = function () { window.__ses.push(ad); return true; };
  }
  window.__sesTemizle = () => { window.__ses.length = 0; };
});

// B) 6: her vuruş için nida + efekt
await sina('(B6) her vuruşta nida tam bir kez, efekt tam bir kez (meteor 1..5); en az 6 vuruş sınandı', async () => {
  const r = await p.evaluate(() => {
    const bo = __boss(3, 800, 600);
    // boss ve oyuncuyu kameranın içine koy
    game.camera.x = bo.x - game.W / 2; game.camera.y = bo.y - game.H / 2;
    __oyuncu(bo.x + 200, bo.y);
    game.player.hp = 9999; game.player.invuln = 1e9;
    const hedef = { x: game.player.x, y: game.player.y };
    const vuruslar = [
      { ad: 'bum', nida: 'bossBumNida', efekt: 'bossBum', max: 1 },
      { ad: 'kanca', nida: 'bossKancaNida', efekt: 'bossKanca', max: 1 },
      { ad: 'vurus', nida: 'bossVurusNida', efekt: 'bossVurus', max: 1 },
      { ad: 'yelpaze', nida: 'bossYelpazeNida', efekt: 'bossYelpaze', max: 1 },
      { ad: 'halka', nida: 'bossHalkaNida', efekt: 'bossHalka', max: 1 },
      { ad: 'atilis', nida: 'bossAtilisNida', efekt: 'bossAtilis', max: 1 },
      { ad: 'meteor', nida: 'bossMeteorNida', efekt: 'bossMeteor', max: 5 },
    ];
    const sonuc = { sinira: 0, atlanan: [], detay: [] };
    for (const v of vuruslar) {
      // atılış boss'u kaydırır: her vuruştan önce boss, hedef ve kamera başlangıç yerine
      bo.x = 800; bo.y = 600; hedef.x = bo.x + 200; hedef.y = bo.y;
      game.camera.x = bo.x - game.W / 2; game.camera.y = bo.y - game.H / 2;
      bossSaldiriSifirla(); __sesTemizle();
      let s = bsAtesle(bo, v.ad, hedef);
      if (!s) {
        // yer yok: konum değiştirip bir kez yeniden dene
        bo.x += 120; bo.y += 80; hedef.x = bo.x + 200; hedef.y = bo.y;
        game.camera.x = bo.x - game.W / 2; game.camera.y = bo.y - game.H / 2;
        s = bsAtesle(bo, v.ad, hedef);
      }
      if (!s) { sonuc.atlanan.push(v.ad); continue; }
      sonuc.sinira++;
      const nidaSay = __ses.filter((x) => x === v.nida).length;
      const efektHemen = __ses.filter((x) => x === v.efekt).length;
      if (nidaSay !== 1) throw new Error(`${v.ad}: nida ${nidaSay} (1 olmalı)`);
      if (efektHemen !== 0) throw new Error(`${v.ad}: efekt hemen çaldı (${efektHemen})`);
      for (let t = 0; t < 3; t += 0.1) { bossSaldiriAdim(0.1); bossSaldiriOyuncu(0.1); }
      const efektSay = __ses.filter((x) => x === v.efekt).length;
      if (v.ad === 'meteor') {
        if (efektSay < 1 || efektSay > 5) throw new Error(`meteor efekt ${efektSay} (1..5)`);
      } else if (efektSay !== 1) throw new Error(`${v.ad}: efekt ${efektSay} (1 olmalı)`);
      sonuc.detay.push({ ad: v.ad, nida: nidaSay, efekt: efektSay });
    }
    return sonuc;
  });
  assert.ok(r.sinira >= 6, `sınanan vuruş ${r.sinira} < 6 (atlanan: ${r.atlanan.join(',')})`);
});

// B) 7: sarmal
await sina('(B7) sarmal: nida 1 kez, 3 sn sonunda bossSarmal 8..13 arası', async () => {
  const r = await p.evaluate(() => {
    const bo = __boss(3, 800, 600);
    game.camera.x = bo.x - game.W / 2; game.camera.y = bo.y - game.H / 2;
    __oyuncu(bo.x + 200, bo.y); game.player.hp = 9999; game.player.invuln = 1e9;
    const hedef = { x: game.player.x, y: game.player.y };
    bossSaldiriSifirla(); __sesTemizle();
    const s = bsAtesle(bo, 'sarmal', hedef);
    if (!s) throw new Error('sarmal atılamadı');
    const nida = __ses.filter((x) => x === 'bossSarmalNida').length;
    for (let t = 0; t < 3; t += 0.1) { bossSaldiriAdim(0.1); bossSaldiriOyuncu(0.1); }
    const efekt = __ses.filter((x) => x === 'bossSarmal').length;
    return { nida, efekt };
  });
  assert.equal(r.nida, 1, `sarmal nida ${r.nida}`);
  assert.ok(r.efekt >= 8 && r.efekt <= 13, `sarmal efekt ${r.efekt} (8..13)`);
});

// B) 8: ekran dışı sessiz
await sina('(B8) ekran dışı: boss ve vuruş ekran dışında → ses yok; boss ekranda, vuruş uzakta → yalnız nida', async () => {
  const r = await p.evaluate(() => {
    const bo = __boss(3, 800, 600);
    __oyuncu(bo.x + 200, bo.y); game.player.hp = 9999; game.player.invuln = 1e9;
    // 1) kamera 3000 px uzakta: ne boss ne vuruş yeri ekranda
    game.camera.x = bo.x + 3000; game.camera.y = bo.y + 3000;
    bossSaldiriSifirla(); __sesTemizle();
    if (!bsAtesle(bo, 'vurus', { x: bo.x + 200, y: bo.y })) throw new Error('vurus atılamadı');
    for (let t = 0; t < 3; t += 0.1) { bossSaldiriAdim(0.1); bossSaldiriOyuncu(0.1); }
    const uzak = __ses.slice();
    // 2) boss ekranda, vuruş yeri ekran dışında (uzak hedef dünya kenarına kıstırılır)
    game.camera.x = bo.x - game.W / 2; game.camera.y = bo.y - game.H / 2;
    bossSaldiriSifirla(); __sesTemizle();
    if (!bsAtesle(bo, 'vurus', { x: bo.x + 3000, y: bo.y + 3000 })) throw new Error('vurus atılamadı (2)');
    for (let t = 0; t < 3; t += 0.1) { bossSaldiriAdim(0.1); bossSaldiriOyuncu(0.1); }
    return { uzak, yarim: __ses.slice() };
  });
  assert.deepEqual(r.uzak, [], `ekran dışı ses: ${r.uzak.join(',')}`);
  assert.deepEqual(r.yarim, ['bossVurusNida'], `boss ekranda, vuruş uzakta: ${r.yarim.join(',')}`);
});

// B) 9: kalkan (kurucu)
await sina('(B9) kalkan: nida 1 kez, hemen efekt yok; 1 sn hareket sonunda bossKalkan tam 1 kez', async () => {
  const r = await p.evaluate(() => {
    const bo = __boss(3, 800, 600);
    game.camera.x = bo.x - game.W / 2; game.camera.y = bo.y - game.H / 2;
    __oyuncu(bo.x + 200, bo.y); game.player.hp = 9999; game.player.invuln = 1e9;
    const hedef = { x: game.player.x, y: game.player.y };
    bossSaldiriSifirla(); __sesTemizle();
    const s = bsAtesle(bo, 'kalkan', hedef);
    if (!s) throw new Error('kalkan atılamadı');
    const nida = __ses.filter((x) => x === 'bossKalkanNida').length;
    const hemen = __ses.filter((x) => x === 'bossKalkan').length;
    for (let t = 0; t < 1; t += 0.1) bossSaldiriHareket(bo, hedef, 0.1, performance.now());
    const efekt = __ses.filter((x) => x === 'bossKalkan').length;
    return { nida, hemen, efekt };
  });
  assert.equal(r.nida, 1, `kalkan nida ${r.nida}`);
  assert.equal(r.hemen, 0, `kalkan hemen efekt ${r.hemen}`);
  assert.equal(r.efekt, 1, `kalkan efekt ${r.efekt}`);
});

// B) 10: istemci
await sina('(B10) istemci: vuruş nidası ilk görünce, efekt vuruş anında; kalkan geçişi nida/efekt', async () => {
  const r = await p.evaluate(() => {
    const bo = __boss(3, 800, 600);
    game.camera.x = bo.x - game.W / 2; game.camera.y = bo.y - game.H / 2;
    __oyuncu(bo.x + 200, bo.y); game.player.hp = 9999; game.player.invuln = 1e9;
    online.mode = 'client';
    try {
      bossSaldiriSifirla(); __sesTemizle();
      const ekranX = bo.x + 100, ekranY = bo.y;
      const nesne = { k: 3, i: 9001, x: ekranX, y: ekranY, a: 0, b: 60, t: 0, d: 0.9, c: 0 };
      bossSaldiriIstemciUygula([nesne]);
      bossSaldiriOyuncu(0.016);
      const nida = __ses.filter((x) => x === 'bossVurusNida').length;
      bossSaldiriIstemciUygula([{ ...nesne, t: 1.0 }]);
      bossSaldiriOyuncu(0.016);
      const efekt = __ses.filter((x) => x === 'bossVurus').length;
      // kalkan geçişi
      bo.bk = 0; bo.bkTel = 0;
      __sesTemizle();
      bossSaldiriIstemciGhost(bo, { bk: 7, ba: 0 });
      const kNida = __ses.filter((x) => x === 'bossKalkanNida').length;
      const kEfekt0 = __ses.filter((x) => x === 'bossKalkan').length;
      bossSaldiriIstemciGhost(bo, { bk: 3, ba: 0 });
      const kEfekt1 = __ses.filter((x) => x === 'bossKalkan').length;
      bossSaldiriIstemciGhost(bo, { bk: 3, ba: 0 });
      const kNida2 = __ses.filter((x) => x === 'bossKalkanNida').length;
      const kEfekt2 = __ses.filter((x) => x === 'bossKalkan').length;
      return { nida, efekt, kNida, kEfekt0, kEfekt1, kNida2, kEfekt2 };
    } finally { online.mode = null; }
  });
  assert.equal(r.nida, 1, `istemci vuruş nida ${r.nida}`);
  assert.equal(r.efekt, 1, `istemci vuruş efekt ${r.efekt}`);
  assert.equal(r.kNida, 1, `kalkan nida ${r.kNida}`);
  assert.equal(r.kEfekt0, 0, `kalkan hemen efekt ${r.kEfekt0}`);
  assert.equal(r.kEfekt1, 1, `kalkan efekt ${r.kEfekt1}`);
  assert.equal(r.kNida2, 1, `kalkan nida yinelenince ${r.kNida2}`);
  assert.equal(r.kEfekt2, 1, `kalkan efekt yinelenince ${r.kEfekt2}`);
});

// B) 11: gerçek çalma ve perde
await sina('(B11) gerçek çalma: bossDuz rate Tiz, bossVurus rate Pes, en az 3 kayıt, bossDuz en az 2 farklı rate', async () => {
  const r = await p.evaluate(async () => {
    // sarmalanmamış asıl fonksiyonları geri koy
    for (const ad of Object.keys(window.__asilAudio)) audio[ad] = window.__asilAudio[ad];
    audio.enabled = true;
    audio.init();
    const bekle = async (ad, ms) => {
      const t0 = performance.now();
      while (performance.now() - t0 < ms) {
        if (audio.sesHazirMi && audio.sesHazirMi(ad)) return true;
        await new Promise((r) => setTimeout(r, 50));
      }
      return false;
    };
    const h1 = await bekle('bossDuz', 10000);
    const h2 = await bekle('bossVurus', 10000);
    if (!h1 || !h2) return { hazir: false };
    audio.sesGunlugu = [];
    for (let i = 0; i < 5; i++) { audio.bossDuz(); await new Promise((r) => setTimeout(r, 150)); }
    for (let i = 0; i < 5; i++) { audio.bossVurus(); await new Promise((r) => setTimeout(r, 150)); }
    const kayit = audio.sesGunlugu.slice();
    return { hazir: true, kayit };
  });
  assert.ok(r.hazir, 'sesler hazır olmadı');
  const duz = r.kayit.filter((k) => k.ad === 'bossDuz');
  const vurus = r.kayit.filter((k) => k.ad === 'bossVurus');
  assert.ok(duz.length >= 3, `bossDuz kayıt ${duz.length}`);
  assert.ok(vurus.length >= 3, `bossVurus kayıt ${vurus.length}`);
  for (const k of duz) assert.ok(k.rate >= TIZ[0] && k.rate <= TIZ[1], `bossDuz rate ${k.rate}`);
  for (const k of vurus) assert.ok(k.rate >= PES[0] && k.rate <= PES[1], `bossVurus rate ${k.rate}`);
  const farkli = new Set(duz.map((k) => k.rate.toFixed(4)));
  assert.ok(farkli.size >= 2, `bossDuz farklı rate ${farkli.size}`);
});

// B) 12: sayfa hatası yok
await sina('(B12) sayfa hatası yok', async () => {
  assert.deepEqual(hatalar, []);
});

await p.close();
await b.close();
sunucu.close();
console.log(sonuclar.join('\n'));
if (hatalar.length) console.log('Sayfa hataları:', hatalar.slice(0, 5));
const kotu = sonuclar.filter((s) => s.startsWith('✗')).length + (hatalar.length ? 1 : 0);
console.log(kotu ? `\n${kotu} SORUN` : `\nTAMAM (${sonuclar.length} sınama)`);
process.exitCode = kotu ? 1 : 0;
