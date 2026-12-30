// Hayalet Avcıları: BOS2 — boss vuruşları (bumerang, kanca, yer vuruşu, yelpaze, halka, atılış, meteor, sarmal, kalkan).
// Çalıştırma: node test/bos2.test.mjs [--ekran <klasör>]   (Playwright + Chromium; ağ, Firebase ve emülatör gerekmez)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const arg = process.argv.slice(2);
const ei = arg.indexOf('--ekran');
const EKRAN = ei >= 0 ? arg[ei + 1] : null;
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

const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
const hatalar = [];
async function sayfaAc(dil = 'tr', w = 390, h = 844, ek = {}) {
  const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1, ...ek });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript((d) => {
    localStorage.setItem('hayaletAvcilariDil', d);
    localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  }, dil);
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
  });
  return p;
}

try {
  const p = await sayfaAc();

  await sina('(a) küçük / büyük boss ayrımı: bölüm 5\'in katı büyük; küçük boss dört vuruştan ikisini (tohumlu) alır', async () => {
    const r = await p.evaluate(() => {
      __kur(1); game.dunyaTuru = false;
      const buyuk = [1, 2, 3, 4, 5, 6, 10, 15].map((l) => bossBuyukMu(l));
      const a = bossKucukVurusSec('3|-'), c = bossKucukVurusSec('3|-');
      const hepsi = new Set(); for (let l = 1; l <= 12; l++) bossKucukVurusSec(l + '|-').forEach((x) => hepsi.add(x));
      const k = __boss(2), kListe = k.bs.liste, kBuyuk = k.bs.buyuk;
      const k5 = __boss(5);
      return { buyuk, a, c, hepsi: [...hepsi].sort(), kListe, kBuyuk, k5Buyuk: k5.bs.buyuk };
    });
    assert.deepEqual(r.buyuk, [false, false, false, false, true, false, true, true]);
    assert.deepEqual(r.a, r.c); assert.equal(new Set(r.a).size, 2);
    assert.equal(r.hepsi.length, 4, 'dört vuruşun hepsi bir yerde çıkar');
    assert.equal(r.kListe.length, 2); assert.equal(r.k5Buyuk, true); assert.equal(r.kBuyuk, false);
  });

  await sina('(b) her vuruş önce uyarı verir: uyarı bitmeden hasar yok; vuruşta içindeki isabet alır, kaçan almaz', async () => {
    const r = await p.evaluate(() => {
      __kur(3); const out = {};
      const dene = (ad, k, a, bb, ic, dis) => {
        bossSaldiriSifirla();
        const s = bsEkle(k, 500, 500, a, bb, 1, null, 0, 0);
        const sonuc = { uyari: 1, ic: 0, dis: 0 };
        for (let t = 0; t < s.d; t += 0.05) { s.t = t; if (bsVurduMu(s, ic[0], ic[1], 16)) sonuc.uyari = 0; }
        s.t = s.d + 0.02; s.hit = 0; sonuc.ic = bsVurduMu(s, ic[0], ic[1], 16) ? 1 : 0;
        s.t = s.d + 0.02; s.hit = 0; sonuc.dis = bsVurduMu(s, dis[0], dis[1], 16) ? 1 : 0;
        out[ad] = sonuc;
      };
      dene('vurus', BS_VURUS, 0, 62, [510, 500], [700, 500]);
      dene('halka', BS_HALKA, 0, 175, [600, 500], [800, 500]);
      dene('meteor', BS_METEOR, 0, 52, [500, 520], [500, 700]);
      dene('atilis', BS_ATILIS, 0, 300, [510, 500], [520, 620]); // şerit dışına yandan çıkıldı
      bossSaldiriSifirla();
      const kc = bsEkle(BS_KANCA, 500, 500, 0, 270, 0.8, null, 0, 0);
      let uyari = 1; for (let t = 0; t < 0.8; t += 0.05) { kc.t = t; if (bsVurduMu(kc, 600, 500, 16)) uyari = 0; }
      kc.t = 0.8 + 0.35; kc.hit = 0; const ic = bsVurduMu(kc, 600, 500, 16) ? 1 : 0;
      kc.t = 0.8 + 0.35; kc.hit = 0; const dis = bsVurduMu(kc, 600, 560, 16) ? 1 : 0;
      out.kanca = { uyari, ic, dis };
      return out;
    });
    for (const [ad, s] of Object.entries(r)) { assert.equal(s.uyari, 1, `${ad}: uyarıda hasar`); assert.equal(s.ic, 1, `${ad}: içindeki isabet almalı`); assert.equal(s.dis, 0, `${ad}: kaçan almamalı`); }
  });

  await sina('(c) bumerang: bir yana kıvrılıp boss\'a geri döner; iki ayakta da vurur, her ayağa bir kez', async () => {
    const r = await p.evaluate(() => {
      __kur(3); bossSaldiriSifirla();
      const s = bsEkle(BS_BUM, 500, 500, 0, 220, 0.8, null, 0, 0), o = { x: 0, y: 0 };
      s.t = s.d; bsBumKonum(s, o); const bas = { x: o.x, y: o.y };
      s.t = s.d + 1.0; bsBumKonum(s, o); const orta = { x: o.x, y: o.y };
      s.t = s.d + 2.0; bsBumKonum(s, o); const son = { x: o.x, y: o.y };
      s.t = s.d + 0.5; bsBumKonum(s, o); const yanGit = o.y - 500; s.t = s.d + 1.5; bsBumKonum(s, o); const yanDon = o.y - 500;
      s.hit = 0; s.t = s.d + 0.5; bsBumKonum(s, o);
      const b1 = bsVurduMu(s, o.x, o.y, 16); s.hit |= b1; const b1b = bsVurduMu(s, o.x, o.y, 16);
      s.t = s.d + 1.5; bsBumKonum(s, o); const b2 = bsVurduMu(s, o.x, o.y, 16);
      return { bas, orta, son, yanGit, yanDon, b1, b1b, b2 };
    });
    assert.ok(Math.hypot(r.bas.x - 500, r.bas.y - 500) < 1); assert.ok(Math.abs(r.orta.x - 720) < 1, 'en uzak nokta menzil');
    assert.ok(Math.hypot(r.son.x - 500, r.son.y - 500) < 1, 'geri dönüş boss\'a');
    assert.ok(r.yanGit * r.yanDon < 0, 'gidiş ve dönüş farklı yandan');
    assert.equal(r.b1, 1); assert.equal(r.b1b, 0, 'aynı ayağa ikinci vuruş yok'); assert.equal(r.b2, 2);
  });

  await sina('(d) kanca: yalnız tutarsa çeker (hasarsız); kaçan çekilmez; duvara doğru çekmez', async () => {
    const r = await p.evaluate(() => {
      const kos = (py, duvar) => {
        __kur(3); bossSaldiriSifirla(); BS.cek.kalan = 0;
        const asil = window.collidesWalls;
        if (duvar) window.collidesWalls = (x, y, rr) => x < duvar + rr;
        __oyuncu(600, py);
        bsEkle(BS_KANCA, 400, 600, 0, 300, 0.8, null, 0, 0.8 + 0.35); // zincir uzandı
        const x0 = game.player.x;
        for (let i = 0; i < 40; i++) bossSaldiriOyuncu(1 / 60);
        const hp = game.player.hp, x1 = game.player.x;
        window.collidesWalls = asil;
        return { cekilen: x0 - x1, hp };
      };
      return { tuttu: kos(600), kacti: kos(680), duvarli: kos(600, 540) };
    });
    assert.ok(r.tuttu.cekilen > 100 && r.tuttu.cekilen <= 131, `tutan: ${r.tuttu.cekilen}`);
    assert.equal(r.tuttu.hp, 99, 'kanca hasar vermez');
    assert.equal(r.kacti.cekilen, 0, 'yandan kaçan çekilmez');
    assert.ok(r.duvarli.cekilen < 110 && r.duvarli.cekilen >= 0, `duvar: ${r.duvarli.cekilen}`);
  });

  await sina('(e) büyük boss evreleri canın %100/66/33\'ünde döner; her evrede vuruşlar sırayla çıkar', async () => {
    const r = await p.evaluate(() => {
      const bo = __boss(5); const hed = { x: bo.x + 250, y: bo.y };
      const adim = (sn) => { for (let t = 0; t < sn; t += 0.1) { bossSaldiriHareket(bo, hed, 0.1, performance.now()); bossSaldiriAdim(0.1); } };
      const turler = () => { const k = []; for (const s of BS.havuz) if (s.k) k.push(s.k); return k; };
      const sonuc = {};
      for (const [ad, oran] of [['f0', 1], ['f1', 0.5], ['f2', 0.2]]) {
        bossSaldiriSifirla(); bo.hp = bo.maxHp * oran; bo.bs.mesgul = 0; bo.bs.tut = 0; bo.bk = 0; bo.bs.t = 0.05;
        adim(0.3);
        sonuc[ad] = { faz: bo.bs.faz, liste: bo.bs.liste.join(','), ilk: turler() };
      }
      return sonuc;
    });
    assert.equal(r.f0.faz, 0); assert.equal(r.f1.faz, 1); assert.equal(r.f2.faz, 2);
    assert.equal(r.f0.liste, 'halka,atilis,kancaK'); assert.equal(r.f1.liste, 'meteor,kalkan,atilis,kancaK'); assert.equal(r.f2.liste, 'sarmal,meteor,halka,kalkan');
    assert.deepEqual(r.f0.ilk, [5]); assert.equal(r.f1.ilk.filter((k) => k === 7).length, 4, 'meteor yağmuru dört meteor'); assert.deepEqual(r.f2.ilk, [8]);
  });

  await sina('(f) boss kalkanı: önden gelen mermi söner, arkadan geçer; haklar bitince kırılır ve boss şaşırır', async () => {
    const r = await p.evaluate(() => {
      const bo = __boss(5); const hed = { x: bo.x + 250, y: bo.y };
      bossSaldiriSifirla(); bo.bs.liste = ['kalkan']; bo.bs.n = 0; bo.bs.t = 0.01; bo.bs.mesgul = 0; bo.bs.tut = 0;
      bossSaldiriHareket(bo, hed, 0.1, performance.now());
      const kurulum = { bk: bo.bk, tel: bo.bkTel > 0 };
      const uyariKarar = bossKalkanKarar(bo, { x: bo.x + 60, y: bo.y });
      for (let i = 0; i < 10; i++) bossSaldiriHareket(bo, hed, 0.1, performance.now());
      const onden = bossKalkanKarar(bo, { x: bo.x + 60, y: bo.y }), arkadan = bossKalkanKarar(bo, { x: bo.x - 60, y: bo.y });
      for (let i = 0; i < 3; i++) { bo.hp -= 5; bossSaldiriHareket(bo, hed, 0.1, performance.now()); }
      return { kurulum, uyariKarar, onden, arkadan, bk: bo.bk, tut: bo.bs.tut };
    });
    assert.equal(r.kurulum.bk, 3); assert.ok(r.kurulum.tel); assert.equal(r.uyariKarar, false, 'uyarıda kalkan henüz süzmez');
    assert.equal(r.onden, true); assert.equal(r.arkadan, false); assert.equal(r.bk, 0); assert.ok(r.tut > 0.5, 'kırılınca şaşırır');
  });

  await sina('(g) atılış şeridi duvara girmez, yer yoksa seçilmez; yelpaze ve sarmal mermiyi uyarıdan sonra çıkarır', async () => {
    const r = await p.evaluate(() => {
      const bo = __boss(5, 800, 600); const hed = { x: 1100, y: 600 };
      bo.bs.liste = ['atilis']; bo.bs.n = 0; bo.bs.t = 0.01; bo.bs.mesgul = 0;
      const asil = window.collidesWalls; window.collidesWalls = (x) => x > 900;
      bossSaldiriSifirla(); bossSaldiriHareket(bo, hed, 0.1, performance.now());
      const duvarda = bossSaldiriEtkinSayi();
      window.collidesWalls = (x) => x > 1200;
      bo.bs.t = 0.01; bo.bs.mesgul = 0; bo.bs.tut = 0; bo.bs.n = 0;
      bossSaldiriHareket(bo, hed, 0.1, performance.now());
      const s = BS.havuz.find((q) => q.k === BS_ATILIS);
      const serit = s ? s.x + s.b : 0;
      window.collidesWalls = asil;
      bossSaldiriSifirla(); game.enemyProjectiles = [];
      bsEkle(BS_YELPAZE, 800, 600, 0, 0, 0.6, bo);
      for (let i = 0; i < 5; i++) bossSaldiriAdim(0.1);
      const once = game.enemyProjectiles.length; for (let i = 0; i < 3; i++) bossSaldiriAdim(0.1);
      const yelpaze = game.enemyProjectiles.length;
      bossSaldiriSifirla(); game.enemyProjectiles = [];
      bsEkle(BS_SARMAL, 800, 600, 0, 0, 0.9, bo);
      for (let i = 0; i < 8; i++) bossSaldiriAdim(0.1); const uyariSarmal = game.enemyProjectiles.length;
      for (let i = 0; i < 25; i++) bossSaldiriAdim(0.1);
      return { duvarda, serit, once, yelpaze, uyariSarmal, sarmal: game.enemyProjectiles.length };
    });
    assert.equal(r.duvarda, 0, 'yer yoksa atılış seçilmez'); assert.ok(r.serit > 800 && r.serit < 1200, `şerit sonu ${r.serit}`);
    assert.equal(r.once, 0, 'uyarı bitmeden mermi yok'); assert.equal(r.yelpaze, 3);
    assert.equal(r.uyariSarmal, 0); assert.ok(r.sarmal >= 30 && r.sarmal <= 40, `sarmal mermi ${r.sarmal}`);
  });

  await sina('(h) gerçek döngü: boss kendi vuruşunu çeker; uyarıda hasar yok, uyarıdan sonra hareketsiz oyuncu isabet alır', async () => {
    const r = await p.evaluate(() => {
      const bo = __boss(2, 900, 600); bo.bs.liste = ['vurus', 'vurus']; bo.bs.t = 0.1;
      __oyuncu(400, 600);
      let ilkHasar = -1, vurusYok = 0, ilkVurus = -1; game.paused = false;
      const hp0 = 5; game.player.hp = hp0; game.player.invuln = 0;
      for (let t = 0; t < 8; t += 1 / 60) {
        update(1 / 60, performance.now());
        const s = BS.havuz.find((q) => q.k === BS_VURUS);
        if (s && ilkVurus < 0) { ilkVurus = t; game.player.x = s.x; game.player.y = s.y; game.player.hp = hp0; game.player.invuln = 0; }
        if (s && s.t < s.d - 0.05 && game.player.hp < hp0) vurusYok = 1;
        if (s && s.t > s.d && game.player.hp < hp0 && ilkHasar < 0) { ilkHasar = t; break; }
      }
      game.paused = true;
      return { ilkVurus, ilkHasar, vurusYok };
    });
    assert.ok(r.ilkVurus >= 0, 'boss vuruş çekti'); assert.equal(r.vurusYok, 0, 'uyarıda hasar'); assert.ok(r.ilkHasar > r.ilkVurus + 0.5, 'uyarı süresi geçti, hasar var');
  });

  await sina('(i) çevrimiçi: kurucu paketi → istemci uygular, aynı vuruş aynı isabeti verir; iki kurucu çalışması birebir aynı', async () => {
    const r = await p.evaluate(() => {
      const kos = () => {
        const bo = __boss(5, 800, 600); const hed = { x: 1000, y: 600 };
        bossSaldiriSifirla(); BS.sonId = 0; bo.bs.liste = ['meteor', 'halka']; bo.bs.n = 0; bo.bs.t = 0.01; bo.bs.mesgul = 0; bo.bs.tut = 0; bo.bs.seed = '5|-';
        const kayit = [];
        for (let i = 0; i < 30; i++) { bossSaldiriHareket(bo, hed, 0.1, 0); bossSaldiriAdim(0.1); if (i % 5 === 0) kayit.push(JSON.stringify(bossSaldiriListe())); }
        return kayit;
      };
      const a = kos(), c = kos();
      const bo = __boss(5, 800, 600); bossSaldiriSifirla(); BS.sonId = 0;
      bsEkle(BS_VURUS, 700, 600, 0, 70, 0.9, bo, 0, 0); bsEkle(BS_METEOR, 900, 600, 0, 52, 1.0, bo, 0, 0);
      for (let i = 0; i < 10; i++) bossSaldiriAdim(0.102);
      const liste = JSON.parse(JSON.stringify(bossSaldiriListe()));
      const olc = () => BS.havuz.filter((q) => q.k).map((q) => ({ k: q.k, t: q.t, hit: bsVurduMu(q, q.x + 10, q.y, 16) }));
      const kurucu = olc();
      bossSaldiriSifirla(); bossSaldiriIstemciUygula(liste);
      const ist = olc();
      return { ayni: JSON.stringify(a) === JSON.stringify(c), n: a.length, kurucu, ist, bosMu: a.every((x) => x === '[]') };
    });
    assert.ok(r.ayni, 'aynı tohum, aynı dt, aynı dizi'); assert.equal(r.bosMu, false); assert.equal(r.kurucu.length, 2);
    assert.equal(r.kurucu.length, r.ist.length); assert.deepEqual(r.ist.map((x) => x.hit), r.kurucu.map((x) => x.hit));
    assert.ok(r.ist.every((x, i) => Math.abs(x.t - r.kurucu[i].t) < 0.011));
  });

  await sina('(j) eski istemci / eski kurucu: alansız ya da bozuk durum çökertmez; istemci kendi oyuncusuna isabeti yerelde uygular', async () => {
    const r = await p.evaluate(() => {
      __kur(3); const hatalarr = [];
      const dene = (f) => { try { f(); } catch (e) { hatalarr.push(e.message); } };
      bsEkle(BS_VURUS, 500, 500, 0, 60, 0.9, null, 0, 0);
      dene(() => bossSaldiriIstemciUygula(undefined)); const bosAlan = bossSaldiriEtkinSayi();
      dene(() => bossSaldiriIstemciUygula([null, 5, 'x', { k: 99 }, { k: 3 }, { k: 3, i: 1, x: NaN, y: 1, t: 0, d: 1 }]));
      const bozuk = bossSaldiriEtkinSayi();
      dene(() => bossSaldiriIstemciGhost({ isBoss: true }, { x: 1 })); dene(() => bossSaldiriPaketle({ isBoss: true, bk: 0 }, {}));
      dene(() => bossSaldiriIstemciUygula({ 0: { k: 3, i: 7, x: 500, y: 500, a: 0, b: 60, t: 0.95, d: 0.9, c: 0 } }));
      online.mode = 'client'; __oyuncu(505, 500); game.player.hp = 5; game.running = true;
      const hp0 = game.player.hp;
      dene(() => bossSaldiriOyuncu(0.016));
      online.mode = null;
      dene(() => { bossSaldiriAltCiz(game.ctx); bossSaldiriUstCiz(game.ctx); });
      return { hatalarr, bosAlan, bozuk, hasar: hp0 - game.player.hp };
    });
    assert.deepEqual(r.hatalarr, []); assert.equal(r.bosAlan, 0, 'eski kurucu: alan yok → liste boşalır'); assert.equal(r.bozuk, 0);
    assert.equal(r.hasar, 1, 'istemci yerelde isabet alır');
  });

  await sina('(k) hareketi azalt: sarsıntı ve uyarı nabzı yok; havuz sabit', async () => {
    await p.emulateMedia({ reducedMotion: 'reduce' });
    const r = await p.evaluate(() => {
      __kur(3); bossSaldiriSifirla();
      const sarsintiOnce = AE.sars.bas;
      bsEkle(BS_HALKA, 500, 500, 0, 150, 0.5, null, 0, 0.6);
      __oyuncu(2000, 2000);
      const uzunluk = BS.havuz.length; bossSaldiriOyuncu(0.016);
      const sarsinti = AE.sars.bas !== sarsintiOnce || aeSarsintiOfset().x !== 0;
      const ctx = game.ctx, s = BS.havuz.find((q) => q.k);
      const yakala = (t) => { const a = []; s.t = t; Object.defineProperty(ctx, 'globalAlpha', { configurable: true, get() { return 1; }, set(v) { a.push(Math.round(v * 1000)); } }); bsDaire(ctx, s, '#f00', bsAzHareket()); delete ctx.globalAlpha; return a; };
      s.fx = 1;
      const x1 = yakala(0.55), x2 = yakala(0.56); // vuruş evresi: nabız (sin) olsaydı alfalar oynardı
      return { sarsinti, az: bsAzHareket(), uzunluk: BS.havuz.length === uzunluk, x1, x2 };
    });
    await p.emulateMedia({ reducedMotion: 'no-preference' });
    assert.equal(r.az, true); assert.equal(r.sarsinti, false); assert.equal(r.uzunluk, true);
    assert.ok(r.x1.length > 2); assert.deepEqual(r.x1, r.x2, 'nabız yok: alfa sabit');
  });

  await sina('(l) boss kuralları değişmedi (can, hız, yarıçap, atış); ölünce vuruşlar söner', async () => {
    const r = await p.evaluate(() => {
      __kur(3); spawnBoss(); const bo = game.ghosts[0];
      const kural = { hp: bo.hp, r: bo.r, canShoot: bo.canShoot, speed: bo.speed };
      bossSaldiriSifirla(); bsEkle(BS_VURUS, 500, 500, 0, 60, 0.9, bo, 0, 0);
      killGhost(bo, 0);
      return { kural, kalan: bossSaldiriEtkinSayi(), hizBeklenen: Math.min(DENGE.bossHizTavan, (38 + 3 * 5) * HIZ_ORAN), hpBeklenen: bossHpHesapla(3, 1, !!game.bot) };
    });
    assert.equal(r.kural.hp, r.hpBeklenen); /* BOS5: yeni can formülü */ assert.equal(r.kural.r, 44); assert.equal(r.kural.canShoot, true); assert.equal(r.kural.speed, r.hizBeklenen); assert.equal(r.kalan, 0);
  });

  // =================== Ekran görüntüleri (390x844) ===================
  if (EKRAN) {
    fs.mkdirSync(EKRAN, { recursive: true });
    const cek = async (ad, kur) => {
      await p.evaluate(kur);
      await p.waitForTimeout(300);
      await p.screenshot({ path: path.join(EKRAN, `bos2-${ad}.png`) });
    };
    const ortak = `__kur(5); game.player.x = 600; game.player.y = 600; spawnBoss(); const bo = game.ghosts[0]; bo.x = 900; bo.y = 600; bo.speed = 0; bo.frozenUntil = performance.now() + 1e9; bo.hp = bo.maxHp = 1000; game.camera.x = 780 - game.W / 2; game.camera.y = 600 - game.H / 2; bossSaldiriSifirla(); game.player.invuln = 1e9; game.paused = true;`;
    await cek('halka', `${ortak} bsEkle(BS_HALKA, bo.x, bo.y, 0, 175, 1.3, null, 0, 0.75);`);
    await cek('atilis-kanca', `${ortak} bsEkle(BS_ATILIS, bo.x, bo.y, Math.PI, 300, 1.0, null, 0, 0.6); bsEkle(BS_KANCA, bo.x, bo.y - 90, Math.PI, 270, 0.8, null, 0, 0.5);`);
    await cek('bumerang-meteor', `${ortak} bsEkle(BS_BUM, bo.x, bo.y, Math.PI, 230, 0.8, null, 0, 0.5); for (let i = 0; i < 3; i++) bsEkle(BS_METEOR, 560 + i * 70, 520 + (i % 2) * 120, 0, 52, 1.0, null, 0, 0.35 + i * 0.1);`);
  }
  await p.close();
} finally {
  await b.close();
  sunucu.close();
}
console.log(sonuclar.join('\n'));
if (hatalar.length) console.log('Sayfa hataları:', hatalar.slice(0, 5));
const kotu = sonuclar.filter((s) => s.startsWith('✗')).length + (hatalar.length ? 1 : 0);
console.log(kotu ? `\n${kotu} SORUN` : `\nTAMAM (${sonuclar.length} sınama)`);
process.exit(kotu ? 1 : 0);
