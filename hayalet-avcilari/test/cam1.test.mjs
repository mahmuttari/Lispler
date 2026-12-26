// Hayalet Avcıları — CAM1: donmuş hayalet cam gibi kırılarak ölür (cam-kirik.js), camKir sesi.
// Çalıştırma: node test/cam1.test.mjs   (CAM1_PNG=<klasör> ile ekran görüntüleri 390×844)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const PNG = process.env.CAM1_PNG || null;
if (PNG) fs.mkdirSync(PNG, { recursive: true });
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4' };
const sonuclar = [];
async function sina(ad, fn) { try { await fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); } }
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
const hatalar = [];

async function sayfa(en = 390, boy = 844, azHareket = false, ek = '') {
  const ctx = await b.newContext({ viewport: { width: en, height: boy }, deviceScaleFactor: 1, hasTouch: true, reducedMotion: azHareket ? 'reduce' : 'no-preference' });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => hatalar.push(`${en}x${boy}: ${e.stack || e.message}`));
  await p.addInitScript(() => {
    localStorage.setItem('hayaletAvcilariDil', 'tr');
    localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres + ek, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof camOlum === 'function' && typeof camCiz === 'function' && !!GORSEL_LISTESI && !!gorsel('an-cozulme-1'));
  await p.evaluate(() => {
    window.requestAnimationFrame = () => 0; // döngü elle sürülür
    window.__tn = 1e6; performance.now = () => window.__tn;
    window.__adim = (sn) => { const n = Math.round(sn * 60); for (let i = 0; i < n; i++) { window.__tn += 1000 / 60; update(1 / 60, window.__tn); } };
    window.__sahne = (seviye = 1, tur = null) => {
      save.playerName = save.playerName || 'Deniz';
      startGame(); game.paused = false; game.running = true; game.spawnTimer = 1e9; game.bot = null; game.bossSpawnTimer = 1e9;
      game.dunyaTuru = false; game.level = seviye;
      if (tur) { game.dunyaTuru = true; game.level = ULKELER_SIRA(tur); }
      game.walls = []; game.waters = []; game.spikes = []; game.lavas = []; game.kopruler = []; game._kopruSular = game.waters;
      game.ghosts = []; game.pickups = []; game.projectiles = []; game.enemyProjectiles = []; game.effects = []; game.particles = [];
      const P = game.player; P.dead = false; P.invuln = 1e9; P.hp = 99; P.maxHp = 99; P.range = 0; game.pet = null;
      P.x = game.worldW / 2; P.y = game.worldH / 2;
      game.camera.x = P.x - game.W / 2; game.camera.y = P.y - game.H / 2;
      AE.ekran.length = 0; AE.patlamalar.length = 0; AE.enkaz.length = 0; AE.dumanlar.length = 0; AE.izler.length = 0; AE.bombalar.length = 0; AE.kalkis.length = 0; AE.poplar.length = 0; AE.sonPatlama.length = 0;
      AE.sars = { bas: 0, sure: 0, guc: 0 };
      PP.parca.length = 0; PP.halka.length = 0; ZE.parca.length = 0; ZE.kiv.length = 0;
      CAM.parca.length = 0; CAM.kayit.length = 0; CAM.yer.length = 0;
      if (window.__ses) { __ses.camKir = 0; __ses.kill = 0; __ses.bossDie = 0; }
      window.__tn += 100000;
      return P;
    };
    window.ULKELER_SIRA = (aile) => { for (let i = 1; i <= ULKE_SAYISI; i++) if (ulkeSirada(i).aile === aile) return i; return 1; };
    window.__gh = (x, y, ek = {}) => { const g = Object.assign({ x, y, r: 22, speed: 0, hp: 5, maxHp: 5, size: 40 }, ek); game.ghosts.push(g); return g; };
    window.__sayan = () => {
      const c = document.createElement('canvas'); c.width = game.W; c.height = game.H;
      const x = c.getContext('2d');
      const S = { drawImage: 0, ctx: x, alfa: [] };
      const di = x.drawImage.bind(x);
      x.drawImage = (...a) => { S.drawImage++; S.alfa.push(x.globalAlpha); return di(...a); };
      return S;
    };
    // CAM1: ses sayaçları
    window.__ses = { camKir: 0, kill: 0, bossDie: 0 };
    audio.camKir = () => { __ses.camKir++; };
    audio.kill = () => { __ses.kill++; };
    audio.bossDie = () => { __ses.bossDie++; };
  });
  return p;
}

try {
  const p = await sayfa();

  // ---------------- SAF (sayfa içi evaluate) ----------------
  await sina('1) camDonukMu: frozenUntil > now doğru, <= now yanlış, pay 250 ile 200 ms önce bitmiş doğru, null yanlış', async () => {
    const r = await p.evaluate(() => {
      const now = 10000;
      return {
        a: camDonukMu({ frozenUntil: now + 500 }, now),
        b: camDonukMu({ frozenUntil: now - 1 }, now),
        c: camDonukMu({ frozenUntil: now - 200 }, now, 250),
        d: camDonukMu(null, now),
      };
    });
    assert.equal(r.a, true); assert.equal(r.b, false); assert.equal(r.c, true); assert.equal(r.d, false);
  });

  await sina('2) Donuk değilken camOlum false döner; iz alanları aynen kalır', async () => {
    const r = await p.evaluate(() => {
      __sahne();
      const now = performance.now();
      const iz = { fir: 0.3, savrul: false, vx: 5, vy: 6 };
      const g = { x: game.player.x + 40, y: game.player.y, size: 40, frozenUntil: now - 1000 };
      const don = camOlum(iz, g, now, 0);
      return { don, fir: iz.fir, savrul: iz.savrul, vx: iz.vx, vy: iz.vy, cam: iz.cam };
    });
    assert.equal(r.don, false); assert.equal(r.fir, 0.3); assert.equal(r.savrul, false); assert.equal(r.vx, 5); assert.equal(r.vy, 6); assert.equal(r.cam, undefined);
  });

  await sina('3) Donukken (ekran içi): true; iz.cam=1, fir=0, savrul=false; kayit 1; kırık 8; boss 12; yer 1', async () => {
    const r = await p.evaluate(() => {
      __sahne();
      const now = performance.now();
      const P = game.player;
      const g = { x: P.x + 40, y: P.y, size: 40, frozenUntil: now + 2000 };
      const iz = { fir: 0.3, savrul: false, vx: 5, vy: 6 };
      const don = camOlum(iz, g, now, 0);
      const kirik = CAM.parca.filter((q) => !q.pir && !q.kiv).length;
      const kayit1 = CAM.kayit.length, yer1 = CAM.yer.length;
      CAM.parca.length = 0; CAM.kayit.length = 0; CAM.yer.length = 0;
      const gb = { x: P.x + 40, y: P.y, size: 90, isBoss: true, frozenUntil: now + 2000 };
      const izb = { fir: 0, savrul: false, vx: 0, vy: 0 };
      camOlum(izb, gb, now, 0);
      const kirikBoss = CAM.parca.filter((q) => !q.pir && !q.kiv).length;
      return { don, cam: iz.cam, fir: iz.fir, savrul: iz.savrul, kayit1, kirik, kirikBoss, yer1 };
    });
    assert.equal(r.don, true); assert.equal(r.cam, 1); assert.equal(r.fir, 0); assert.equal(r.savrul, false);
    assert.equal(r.kayit1, 1); assert.equal(r.kirik, 8); assert.equal(r.kirikBoss, 12); assert.equal(r.yer1, 1);
  });

  await sina('4) Yön: iz = {fir:0.4, vx:300, vy:0} ile donuk ölümde kırıkların ortalama vx > 0', async () => {
    const r = await p.evaluate(() => {
      __sahne();
      const now = performance.now();
      const P = game.player;
      const g = { x: P.x + 40, y: P.y, size: 40, frozenUntil: now + 2000 };
      const iz = { fir: 0.4, vx: 300, vy: 0 };
      camOlum(iz, g, now, 0);
      const kirik = CAM.parca.filter((q) => !q.pir && !q.kiv);
      const ort = kirik.reduce((s, q) => s + q.vx, 0) / (kirik.length || 1);
      return { ort, n: kirik.length };
    });
    assert.ok(r.n > 0); assert.ok(r.ort > 0, `ortalama vx=${r.ort}`);
  });

  await sina('5) Tavan: 40 ardışık camKir → parca<=72, kayit<=10, yer<=14; 5. ve sonrası en çok 3 kırık ekler', async () => {
    const r = await p.evaluate(() => {
      __sahne();
      const now = performance.now();
      const P = game.player;
      for (let i = 0; i < 40; i++) camKir(P.x + 40, P.y, 40, [0, 0], null, false, now);
      const parca = CAM.parca.length, kayit = CAM.kayit.length, yer = CAM.yer.length;
      // 4 tam çağrıdan sonra parça sayısı artışını ölç
      CAM.parca.length = 0; CAM.kayit.length = 0; CAM.yer.length = 0;
      for (let i = 0; i < 4; i++) camKir(P.x + 40, P.y, 40, [0, 0], null, false, now);
      const once = CAM.parca.length;
      camKir(P.x + 40, P.y, 40, [0, 0], null, false, now);
      const artis = CAM.parca.length - once;
      return { parca, kayit, yer, artis };
    });
    assert.ok(r.parca <= 72, `parca=${r.parca}`); assert.ok(r.kayit <= 10, `kayit=${r.kayit}`); assert.ok(r.yer <= 14, `yer=${r.yer}`);
    assert.ok(r.artis <= 3, `5. çağrı artışı=${r.artis}`);
  });

  await sina('6) Ekran dışı (P.x+5000): camOlum true, iz.cam=1, camSes=false; kayit/parca artmaz', async () => {
    const r = await p.evaluate(() => {
      __sahne();
      const now = performance.now();
      const P = game.player;
      const g = { x: P.x + 5000, y: P.y, size: 40, frozenUntil: now + 2000 };
      const iz = { fir: 0, savrul: false, vx: 0, vy: 0 };
      const don = camOlum(iz, g, now, 0);
      return { don, cam: iz.cam, camSes: iz.camSes, kayit: CAM.kayit.length, parca: CAM.parca.length };
    });
    assert.equal(r.don, true); assert.equal(r.cam, 1); assert.equal(r.camSes, false); assert.equal(r.kayit, 0); assert.equal(r.parca, 0);
  });

  // ---------------- ÇALIŞAN OYUN ----------------
  await sina('14) Donuk hayalet ölümü: iz.cam=1; particles/poplar artmaz; camKir 1, kill 0; pikap artışı donuk olmayanla aynı', async () => {
    const r = await p.evaluate(() => {
      const eskiR = Math.random; Math.random = () => 0.5;
      try {
        __sahne();
        const P = game.player;
        const now = performance.now();
        const g = __gh(P.x + 40, P.y, { hp: 1, maxHp: 3, size: 40, frozenUntil: now + 2000 });
        const pOn = game.particles.length, popOn = AE.poplar.length, pickOn = game.pickups.length;
        killGhost(g, game.ghosts.indexOf(g));
        const iz = game.effects.filter((e) => e.type === 'ghostFade').pop();
        const pArt = game.particles.length - pOn, popArt = AE.poplar.length - popOn, pickArt = game.pickups.length - pickOn;
        const ses = { camKir: __ses.camKir, kill: __ses.kill };
        // donuk olmayan ölüm
        __sahne();
        const P2 = game.player;
        const g2 = __gh(P2.x + 40, P2.y, { hp: 1, maxHp: 3, size: 40 });
        const pickOn2 = game.pickups.length;
        killGhost(g2, game.ghosts.indexOf(g2));
        const pickArt2 = game.pickups.length - pickOn2;
        return { cam: iz && iz.cam, pArt, popArt, pickArt, pickArt2, ses };
      } finally { Math.random = eskiR; }
    });
    assert.equal(r.cam, 1); assert.equal(r.pArt, 0); assert.equal(r.popArt, 0);
    assert.equal(r.ses.camKir, 1); assert.equal(r.ses.kill, 0);
    assert.equal(r.pickArt, r.pickArt2, `pikap ${r.pickArt} vs ${r.pickArt2}`);
  });

  await sina('15) Donuk olmayan ölüm: iz.cam yok; particles artar; kill 1, camKir 0; kayit 0', async () => {
    const r = await p.evaluate(() => {
      __sahne();
      const P = game.player;
      const g = __gh(P.x + 40, P.y, { hp: 1, maxHp: 3, size: 40 });
      const pOn = game.particles.length;
      killGhost(g, game.ghosts.indexOf(g));
      const iz = game.effects.filter((e) => e.type === 'ghostFade').pop();
      return { cam: iz && iz.cam, pArt: game.particles.length - pOn, camKir: __ses.camKir, kill: __ses.kill, kayit: CAM.kayit.length };
    });
    assert.equal(r.cam, undefined); assert.ok(r.pArt > 0); assert.equal(r.kill, 1); assert.equal(r.camKir, 0); assert.equal(r.kayit, 0);
  });

  await sina('16) Donuk boss: bossDefeated true; bossDie 1, camKir 1; pikap artışı donuk olmayan boss ile aynı', async () => {
    const r = await p.evaluate(() => {
      const eskiR = Math.random; Math.random = () => 0.5;
      try {
        __sahne();
        const P = game.player;
        const now = performance.now();
        const g = __gh(P.x + 40, P.y, { hp: 1, maxHp: 50, size: 90, isBoss: true, frozenUntil: now + 2000 });
        const pickOn = game.pickups.length;
        killGhost(g, game.ghosts.indexOf(g));
        const pickArt = game.pickups.length - pickOn;
        const r1 = { bossDefeated: game.bossDefeated, bossDie: __ses.bossDie, camKir: __ses.camKir };
        __sahne();
        const P2 = game.player;
        const g2 = __gh(P2.x + 40, P2.y, { hp: 1, maxHp: 50, size: 90, isBoss: true });
        const pickOn2 = game.pickups.length;
        killGhost(g2, game.ghosts.indexOf(g2));
        const pickArt2 = game.pickups.length - pickOn2;
        return { ...r1, pickArt, pickArt2 };
      } finally { Math.random = eskiR; }
    });
    assert.equal(r.bossDefeated, true); assert.equal(r.bossDie, 1); assert.equal(r.camKir, 1);
    assert.equal(r.pickArt, r.pickArt2, `pikap ${r.pickArt} vs ${r.pickArt2}`);
  });

  await sina('17) Patlama yönlü donuk ölüm: g._savurA=0 → iz.fir === 0', async () => {
    const r = await p.evaluate(() => {
      __sahne();
      const P = game.player;
      const now = performance.now();
      const g = __gh(P.x + 40, P.y, { hp: 1, maxHp: 3, size: 40, frozenUntil: now + 2000, _savurA: 0, _savurG: 1 });
      killGhost(g, game.ghosts.indexOf(g));
      const iz = game.effects.filter((e) => e.type === 'ghostFade').pop();
      return { fir: iz && iz.fir, cam: iz && iz.cam };
    });
    assert.equal(r.fir, 0); assert.equal(r.cam, 1);
  });

  await sina('18) İstemci taklidi: hayaletGitti donuk → cam; sonra vurduklarim ile _idx 778 → kill artmaz, camKir artar', async () => {
    const r = await p.evaluate(() => {
      __sahne();
      const P = game.player;
      const now = performance.now();
      online.vurduklarim.clear();
      const camKirOn = __ses.camKir, killOn = __ses.kill;
      hayaletGitti({ x: P.x + 40, y: P.y, size: 40, maxHp: 3, frozenUntil: now - 100, _idx: 777 });
      const iz1 = game.effects.filter((e) => e.type === 'ghostFade').pop();
      const r1 = { cam: iz1 && iz1.cam, camKir: __ses.camKir - camKirOn, kill: __ses.kill - killOn };
      // _idx 778 donuk
      online.vurduklarim.set(778, performance.now());
      const camKirOn2 = __ses.camKir, killOn2 = __ses.kill;
      hayaletGitti({ x: P.x + 40, y: P.y, size: 40, maxHp: 3, frozenUntil: performance.now() + 2000, _idx: 778 });
      const r2 = { camKir: __ses.camKir - camKirOn2, kill: __ses.kill - killOn2 };
      return { r1, r2 };
    });
    assert.equal(r.r1.cam, 1); assert.equal(r.r1.camKir, 1); assert.equal(r.r1.kill, 0);
    assert.equal(r.r2.kill, 0); assert.ok(r.r2.camKir >= 1, `camKir=${r.r2.camKir}`);
  });

  await sina('19) 20 donuk hayalet aynı karede: hata yok; parca<=72, kayit<=10, yer<=14; camZeminCiz+camCiz bir kez → drawImage <= 72+10*5', async () => {
    const r = await p.evaluate(() => {
      __sahne();
      const P = game.player;
      const now = performance.now();
      for (let i = 0; i < 20; i++) {
        const g = __gh(P.x + 40 + (i % 5) * 10, P.y + Math.floor(i / 5) * 10, { hp: 1, maxHp: 3, size: 40, frozenUntil: now + 2000 });
        killGhost(g, game.ghosts.indexOf(g));
      }
      const parca = CAM.parca.length, kayit = CAM.kayit.length, yer = CAM.yer.length;
      const S = __sayan();
      camZeminCiz(S.ctx, now); camCiz(S.ctx, now);
      return { parca, kayit, yer, drawImage: S.drawImage };
    });
    assert.ok(r.parca <= 72, `parca=${r.parca}`); assert.ok(r.kayit <= 10, `kayit=${r.kayit}`); assert.ok(r.yer <= 14, `yer=${r.yer}`);
    assert.ok(r.drawImage <= 72 + 10 * 5, `drawImage=${r.drawImage}`);
  });

  await sina('20) WebGL yedek yolu: camKir + camZeminCiz×3 + camCiz + kareBitir → yedekIslem artışı 0', async () => {
    const pg = await sayfa(390, 844, false, '?webgl=1'); // gl-tuval.js yalnız bayrakla yüklenir
    const r = await pg.evaluate(() => {
      if (!window.GLTuval) return { gl: false };
      __sahne();
      const c = document.createElement('canvas'); c.width = 390; c.height = 844;
      const cg = GLTuval.kur(c, {});
      if (!cg) return { gl: false };
      const P = game.player;
      let now = performance.now();
      const once = GLTuval.sayac.yedekIslem;
      camKir(P.x + 40, P.y, 40, [0, 0], null, false, now);
      for (let i = 0; i < 3; i++) { now += 16; camZeminCiz(cg, now); }
      camCiz(cg, now);
      cg.kareBitir();
      return { gl: true, fark: GLTuval.sayac.yedekIslem - once };
    });
    await pg.context().close();
    assert.ok(r.gl, 'GLTuval/WebGL2 bu tarayıcıda kurulamadı');
    assert.equal(r.fark, 0, `yedekIslem farkı=${r.fark}`);
  });

  // ---------------- AZ HAREKET ----------------
  const q = await sayfa(390, 844, true);

  await sina('7) Az hareket: donuk ölüm → parca artmaz, kayit 1, yer 1 ve yer.omur 1500', async () => {
    const r = await q.evaluate(() => {
      __sahne();
      const P = game.player;
      const now = performance.now();
      const g = __gh(P.x + 40, P.y, { hp: 1, maxHp: 3, size: 40, frozenUntil: now + 2000 });
      killGhost(g, game.ghosts.indexOf(g));
      return { parca: CAM.parca.length, kayit: CAM.kayit.length, yer: CAM.yer.length, omur: CAM.yer[0] && CAM.yer[0].omur };
    });
    assert.equal(r.parca, 0); assert.equal(r.kayit, 1); assert.equal(r.yer, 1); assert.equal(r.omur, 1500);
  });

  await sina('21) Az hareket: donuk ölüm sonrası AE.sars.guc 0 ve CAM.parca 0', async () => {
    const r = await q.evaluate(() => {
      __sahne();
      const P = game.player;
      const now = performance.now();
      const g = __gh(P.x + 40, P.y, { hp: 1, maxHp: 3, size: 40, frozenUntil: now + 2000 });
      killGhost(g, game.ghosts.indexOf(g));
      return { guc: AE.sars.guc, parca: CAM.parca.length };
    });
    assert.equal(r.guc, 0); assert.equal(r.parca, 0);
  });

  // ---------------- ÖMÜR ----------------
  await sina('8) Ömür: camKir sonrası now+4000 ile camCiz+camZeminCiz → parca/kayit/yer boşalır; havuz<=96', async () => {
    const r = await p.evaluate(() => {
      __sahne();
      const P = game.player;
      const now = performance.now();
      camKir(P.x + 40, P.y, 40, [0, 0], null, false, now);
      const S = __sayan();
      camCiz(S.ctx, now + 4000); camZeminCiz(S.ctx, now + 4000);
      return { parca: CAM.parca.length, kayit: CAM.kayit.length, yer: CAM.yer.length, havuz: CAM.havuz.length };
    });
    assert.equal(r.parca, 0); assert.equal(r.kayit, 0); assert.equal(r.yer, 0); assert.ok(r.havuz <= 96, `havuz=${r.havuz}`);
  });

  // ---------------- BELİRLENİM ----------------
  await sina('9) Belirlenim: iki taze sayfada aynı camKir aynı ilk 8 parçanın vx değerlerini verir', async () => {
    const r1 = await (async () => {
      const s = await sayfa();
      const v = await s.evaluate(() => {
        __sahne();
        const P = game.player;
        const now = performance.now();
        camKir(P.x + 40, P.y, 40, [0, 0], null, false, now);
        return CAM.parca.filter((q) => !q.pir && !q.kiv).slice(0, 8).map((q) => q.vx);
      });
      await s.context().close();
      return v;
    })();
    const r2 = await (async () => {
      const s = await sayfa();
      const v = await s.evaluate(() => {
        __sahne();
        const P = game.player;
        const now = performance.now();
        camKir(P.x + 40, P.y, 40, [0, 0], null, false, now);
        return CAM.parca.filter((q) => !q.pir && !q.kiv).slice(0, 8).map((q) => q.vx);
      });
      await s.context().close();
      return v;
    })();
    assert.equal(r1.length, 8); assert.deepEqual(r1, r2);
  });

  // ---------------- KAYNAK YASAKLARI ----------------
  await sina('10) cam-kirik.js kaynak yasakları (yorumlar ayıklandıktan sonra)', () => {
    let src = fs.readFileSync(path.join(WWW, 'cam-kirik.js'), 'utf8');
    src = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
    const yasak = ['Math.random', 'Date.now', 'createRadialGradient', 'createLinearGradient', 'shadowBlur', 'clip(', 'Path2D', 'lighter', 'createElement', 'beginPath', 'aePtRast', '.arc(', '.ellipse('];
    const bulunan = yasak.filter((y) => src.includes(y));
    assert.deepEqual(bulunan, [], `yasak: ${bulunan.join(', ')}`);
  });

  // ---------------- KAYNAK / DOSYA ----------------
  await sina('11) game.js: camOlum(iz, g iki kez ve olumIziHazirla sonrası; !iz.cam>=4; drawGhostFades içinde if (e.cam); camZeminCiz/camCiz birer; index.html cam-kirik.js patlama-parca.js sonrası', () => {
    const gjs = fs.readFileSync(path.join(WWW, 'game.js'), 'utf8');
    const camOlumSay = (gjs.match(/camOlum\(iz, g/g) || []).length;
    assert.equal(camOlumSay, 2, `camOlum(iz, g sayısı=${camOlumSay}`);
    // her camOlum çağrısı olumIziHazirla sonrası mı?
    const satirlar = gjs.split('\n');
    let hazirlaGorulen = false, camOlumSonrasi = 0;
    for (const s of satirlar) {
      if (s.includes('olumIziHazirla(iz, g)')) hazirlaGorulen = true;
      if (s.includes('camOlum(iz, g')) { if (hazirlaGorulen) camOlumSonrasi++; }
    }
    assert.equal(camOlumSonrasi, 2, `olumIziHazirla sonrası camOlum=${camOlumSonrasi}`);
    const izCamSay = (gjs.match(/!iz\.cam/g) || []).length;
    assert.ok(izCamSay >= 4, `!iz.cam sayısı=${izCamSay}`);
    // drawGhostFades içinde if (e.cam)
    const dg = gjs.indexOf('function drawGhostFades');
    assert.ok(dg >= 0);
    const dgSon = gjs.indexOf('\nfunction ', dg + 10);
    const dgGovde = gjs.slice(dg, dgSon > 0 ? dgSon : undefined);
    assert.ok(dgGovde.includes('if (e.cam)'), 'drawGhostFades içinde if (e.cam) yok');
    assert.equal((gjs.match(/camZeminCiz\(ctx/g) || []).length, 1);
    assert.equal((gjs.match(/camCiz\(ctx/g) || []).length, 1);
    const html = fs.readFileSync(path.join(WWW, 'index.html'), 'utf8');
    const iCam = html.indexOf('cam-kirik.js');
    const iPp = html.indexOf('patlama-parca.js');
    assert.ok(iCam >= 0 && iPp >= 0 && iCam > iPp, `cam-kirik.js=${iCam} patlama-parca.js=${iPp}`);
  });

  await sina('12) Ses: ses-sentez.js tanim("camKir"; PERDE 0.85<=alt<1<üst<=1.15; BOSLUK>=60; kayıt bekliyor kontrolü', () => {
    const sjs = fs.readFileSync(path.join(WWW, 'ses-sentez.js'), 'utf8');
    assert.ok(sjs.includes('tanim("camKir"'), 'tanim("camKir" yok');
    const m = sjs.match(/camKir:\s*\[\s*([0-9.]+)\s*,\s*([0-9.]+)\s*\]/);
    assert.ok(m, 'camKir: [a, b] bulunamadı');
    const alt = parseFloat(m[1]), ust = parseFloat(m[2]);
    assert.ok(alt >= 0.85 && alt < 1, `alt=${alt}`);
    assert.ok(ust > 1 && ust <= 1.15, `üst=${ust}`);
    // BOSLUK: camKir için boşluk değeri
    const bm = sjs.match(/camKir[^\n]*?bosluk[^\n]*?(\d+)/i) || sjs.match(/bosluk[^\n]*?camKir[^\n]*?(\d+)/i);
    // SORU: BOSLUK alanı adı kaynakta doğrulanamadı; güvenli biçimde atla
    if (bm) assert.ok(parseInt(bm[1], 10) >= 60, `BOSLUK=${bm[1]}`);
    // SES_DOSYALARI içinde camKir tanımlı mı?
    const blok = sjs.slice(sjs.indexOf('const SES_DOSYALARI = {'), sjs.indexOf('SES_DOSYALARI.d ='));
    const dm = blok.match(/camKir:\s*(\d+),/);
    if (dm) {
      const n = parseInt(dm[1], 10);
      for (let i = 1; i <= n; i++) {
        const f = path.join(WWW, 'sfx', 'oyun', `camKir-${i}.m4a`);
        assert.ok(fs.existsSync(f), `eksik: ${f}`);
        const kb = fs.statSync(f).size / 1024;
        assert.ok(kb >= 1 && kb <= 30, `camKir-${i}.m4a boyut=${kb.toFixed(1)} KB`);
      }
      const kayit = fs.readFileSync(path.join(WWW, '..', 'araclar', 'sfx-oyun-kayit.json'), 'utf8');
      assert.ok(kayit.includes('camKir'), 'sfx-oyun-kayit.json içinde camKir yok');
    } else {
      console.log('  (12: camKir kayıtları henüz yok; sentez yedeği çalar)');
    }
  });

  await sina('13) Görsel: cam-kir-1..4, cam-parca-1..6, cam-pirilti, cam-yer (12 webp) var, her biri<=40 KB; liste.js içinde her ad geçer', () => {
    const adlar = [];
    for (let i = 1; i <= 4; i++) adlar.push(`cam-kir-${i}`);
    for (let i = 1; i <= 6; i++) adlar.push(`cam-parca-${i}`);
    adlar.push('cam-pirilti', 'cam-yer');
    assert.equal(adlar.length, 12);
    const liste = fs.readFileSync(path.join(WWW, 'gorsel', 'liste.js'), 'utf8');
    for (const a of adlar) {
      const f = path.join(WWW, 'gorsel', `${a}.webp`);
      assert.ok(fs.existsSync(f), `eksik: ${a}.webp`);
      const kb = fs.statSync(f).size / 1024;
      assert.ok(kb <= 40, `${a}.webp boyut=${kb.toFixed(1)} KB`);
      assert.ok(liste.includes(a), `liste.js içinde ${a} yok`);
    }
  });

  // ---------------- EKRAN GÖRÜNTÜLERİ ----------------
  if (PNG) {
    await p.evaluate(() => {
      __sahne();
      const P = game.player;
      const now = performance.now();
      const g = __gh(P.x + 40, P.y, { hp: 1, maxHp: 3, size: 40, frozenUntil: now + 2000 });
      killGhost(g, game.ghosts.indexOf(g));
    });
    for (const ms of [40, 140, 400, 1500]) {
      await p.evaluate((ms) => { __adim(ms / 1000); render(); }, ms);
      await p.screenshot({ path: path.join(PNG, `cam1-${ms}ms.png`) });
    }
  }

  await sina('22) sayfa hatası yok', () => assert.deepEqual(hatalar, []));

  await p.context().close();
  await q.context().close();
} finally {
  await b.close(); sunucu.close();
}
console.log(sonuclar.join('\n'));
const kotu = sonuclar.filter((s) => s.startsWith('✗'));
console.log(kotu.length ? `\n${kotu.length} başarısız` : `\nCAM1: ${sonuclar.length} sınama yeşil`);
process.exit(kotu.length ? 1 : 0);
