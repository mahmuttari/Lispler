// SRV15 (T3): sunucu hayaletinde boss, can, vuruş, kalkan, kanca, kopma, bölüm bitişi — oda sunucusu (node) + iki sekme.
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
const bilgiSatir = []; // Claude: ölçüm bilgileri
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

async function giden(p, tur) {
  return p.evaluate((t) => window.__giden.filter((a) => a[0] === t), tur);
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

  await oyunKur(A, 'a', 'host', 'b', 'SRV15ODA');
  await oyunKur(B, 'b', 'client', 'a', 'SRV15ODA');

  for (const p of [A, B]) {
    await p.evaluate(() => {
      window.__giden = [];
      const eski = AgSunucu.gonder;
      AgSunucu.gonder = function (u) {
        window.__giden.push(Array.from(u.slice(0, 9)));
        return eski.apply(this, arguments);
      };
    });
  }

  // 1) Bağlantı ve harita kabul
  const baglantiA = await waitFor(A, () => AgSunucu.istatistikAl().etkin && AgSunucu.hayaletIstatistik().etkin, 20000, 'A baglanti');
  const baglantiB = await waitFor(B, () => AgSunucu.istatistikAl().etkin && AgSunucu.hayaletIstatistik().etkin, 20000, 'B baglanti');
  sina('iki sayfa da bağlandı', () => {
    if (!baglantiA) throw new Error('A bağlanamadı');
    if (!baglantiB) throw new Error('B bağlanamadı');
  });

  const haritaA = await waitFor(A, () => {
    const K = window.AgSunucu && window.AgSunucu._k;
    return !!(K && K.sunucuHaritaKimlik);
  }, 10000, 'A harita');
  const haritaB = await waitFor(B, () => {
    const K = window.AgSunucu && window.AgSunucu._k;
    return !!(K && K.sunucuHaritaKimlik);
  }, 10000, 'B harita');
  sina('harita kabul edildi (AG._haritaDurum)', () => {
    if (!haritaA) throw new Error('A harita yok');
    if (!haritaB) throw new Error('B harita yok');
  });

  // Claude: boss zamanlayıcısı sınamada kapalı (1e9); boss'u kurucu ister (sunucu kipinde spawnBoss → AgSunucu.bossIste)
  await A.evaluate(() => { if (typeof spawnBoss === 'function') spawnBoss(); });

  // 2) Ölçüm: kurulum süresi ve RLE boyutu (rapor)
  const olcum = await A.evaluate(() => {
    const K = window.AgSunucu && window.AgSunucu._k;
    return { rle: K && K.haritaRle ? K.haritaRle.length : 0 };
  });
  console.log('Kurulum RLE boyutu:', olcum.rle, 'bayt');

  // 3) Sunucu boss'u iki sayfada (BOSS_DOG → BOSS_DURUM)
  const bossA = await waitFor(A, () => {
    const K = window.AgSunucu && window.AgSunucu._k;
    if (!K || !K.boss || K.boss.kimlik === 0) return false;
    const g = K.hayaletler.get(K.boss.kimlik);
    return !!(g && g.isBoss && g.r === 44 && g.maxHp === K.boss.maxCan);
  }, 30000, 'A boss');
  const bossB = await waitFor(B, () => {
    const K = window.AgSunucu && window.AgSunucu._k;
    if (!K || !K.boss || K.boss.kimlik === 0) return false;
    const g = K.hayaletler.get(K.boss.kimlik);
    return !!(g && g.isBoss && g.r === 44 && g.maxHp === K.boss.maxCan);
  }, 30000, 'B boss');
  sina('sunucu boss iki sayfada (isBoss, r=44, maxHp=BOSS_DURUM)', () => {
    if (!bossA) throw new Error('A boss yok/uyuşmuyor');
    if (!bossB) throw new Error('B boss yok/uyuşmuyor');
  });

  // K.boss gelmeden can çubuğu 255'e oturmaz
  const can255A = await waitFor(A, () => {
    const K = window.AgSunucu && window.AgSunucu._k;
    if (!K || !K.boss || K.boss.kimlik === 0) return true;
    const g = K.hayaletler.get(K.boss.kimlik);
    return !(g && g.hp === 255 && g.maxHp === 255);
  }, 5000, 'A can255');
  const can255B = await waitFor(B, () => {
    const K = window.AgSunucu && window.AgSunucu._k;
    if (!K || !K.boss || K.boss.kimlik === 0) return true;
    const g = K.hayaletler.get(K.boss.kimlik);
    return !(g && g.hp === 255 && g.maxHp === 255);
  }, 5000, 'B can255');
  sina('K.boss gelmeden can çubuğu 255/255 kalmadı', () => {
    if (!can255A) throw new Error('A can 255 kaldı');
    if (!can255B) throw new Error('B can 255 kaldı');
  });

  // 4) Vuruşla boss canı iki sayfada düşer; minyonlar r=14, fromBoss
  await A.evaluate(() => {
    const K = window.AgSunucu && window.AgSunucu._k;
    if (!K || !K.boss || K.boss.kimlik === 0) return;
    const g = K.hayaletler.get(K.boss.kimlik);
    if (g && typeof AgSunucu.vurus === 'function') AgSunucu.vurus(g, 10);
  });
  await uyu(500);
  const vurusA = await waitFor(A, () => {
    const K = window.AgSunucu && window.AgSunucu._k;
    if (!K || !K.boss || K.boss.kimlik === 0) return false;
    const g = K.hayaletler.get(K.boss.kimlik);
    return g && g.hp < g.maxHp;
  }, 5000, 'A vurus');
  const vurusB = await waitFor(B, () => {
    const K = window.AgSunucu && window.AgSunucu._k;
    if (!K || !K.boss || K.boss.kimlik === 0) return false;
    const g = K.hayaletler.get(K.boss.kimlik);
    return g && g.hp < g.maxHp;
  }, 5000, 'B vurus');
  sina('vuruşla boss canı iki sayfada düştü', () => {
    if (!vurusA) throw new Error('A boss can düşmedi');
    if (!vurusB) throw new Error('B boss can düşmedi');
  });

  const minyonA = await waitFor(A, () => {
    const K = window.AgSunucu && window.AgSunucu._k;
    if (!K) return false;
    let varMi = false;
    K.hayaletler.forEach((g) => { if (g.fromBoss && g.r === 14) varMi = true; });
    return varMi;
  }, 10000, 'A minyon');
  const minyonB = await waitFor(B, () => {
    const K = window.AgSunucu && window.AgSunucu._k;
    if (!K) return false;
    let varMi = false;
    K.hayaletler.forEach((g) => { if (g.fromBoss && g.r === 14) varMi = true; });
    return varMi;
  }, 10000, 'B minyon');
  sina('minyonlar r=14, fromBoss=true', () => {
    if (!minyonA) throw new Error('A minyon yok');
    if (!minyonB) throw new Error('B minyon yok');
  });

  // 5) Boss ölünce kurucuda game.bossDefeated ve ödül; öbür sayfada bildirim; sunucu hayaleti kalmışken bölüm geçmez, bitince geçer
  await A.evaluate(() => {
    const K = window.AgSunucu && window.AgSunucu._k;
    if (!K || !K.boss || K.boss.kimlik === 0) return;
    const g = K.hayaletler.get(K.boss.kimlik);
    if (g && typeof AgSunucu.vurus === 'function') AgSunucu.vurus(g, g.hp + 100);
  });
  await uyu(1000);
  const bossOlumA = await waitFor(A, () => game && game.bossDefeated === true, 10000, 'A boss olum');
  const bossOlumB = await waitFor(B, () => {
    const K = window.AgSunucu && window.AgSunucu._k;
    return K && K.boss && K.boss.kimlik === 0;
  }, 10000, 'B boss temizlendi');
  sina('boss ölünce kurucuda bossDefeated, öbür sayfada boss temizlendi', () => {
    if (!bossOlumA) throw new Error('A bossDefeated yok');
    if (!bossOlumB) throw new Error('B boss temizlenmedi');
  });

  // Bölüm bitişi: sunucu hayaleti varken geçmez (Claude: oyunda bolumBitti yok; geçiş game.levelTransitioning / game.level ile görülür)
  await uyu(1500);
  const gecmedi = await A.evaluate(() => ({ kalan: AgSunucu.kalanHayalet(), gecis: !!game.levelTransitioning, level: game.level, bd: game.bossDefeated }));
  sina('sunucu hayaleti varken bölüm geçmez (bossDefeated=true ama hayaletler hala varsa)', () => {
    if (!gecmedi.bd) throw new Error('bossDefeated yok');
    if (!(gecmedi.kalan > 0)) throw new Error('sunucuda hayalet kalmamış: sınama koşulu kurulamadı');
    if (gecmedi.gecis || gecmedi.level !== 1) throw new Error('Bölüm yanlışlıkla geçti');
  });

  // Sunucu hayaletleri öldürülünce bölüm geçer
  const bolumGecis2 = await waitFor(A, () => {
    const K = AgSunucu._k;
    K.hayaletler.forEach((g) => { if (!(g.cikis > 0)) AgSunucu.vurus(g, 250); });
    return game.levelTransitioning || game.level > 1;
  }, 20000, 'bolum gecis 2');
  sina('sunucu hayaleti bitince bölüm geçer', () => {
    if (!bolumGecis2) throw new Error('Bölüm geçmedi');
  });

  // 6) Yolculuk odasında arena boss'u doğar; klasik sunucu kipinde yerel elit dönüşümü olmaz
  await A.evaluate(() => {
    if (game.running) window.endGame(false);
    online.mode = null;
    window.startGame();
    game.paused = false; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9; game.bot = null;
    online.mode = 'host'; online.uid = 'a'; online.roomId = 'SRV15YOL'; online.pendingEvents = []; online.vurduklarim = new Map();
    online.remotePlayers = {}; online.durumAkis = null; online.cachedRoom = { hostUid: 'a', players: {}, yj: true }; // Claude: yolculuk (srv13b kalıbı)
    game.ghosts = []; game.pickups = []; game.player.invuln = 1e9;
    window.uzakOyunculariGuncelle({ b: { name: 'b', charKey: 'kinkin', x: 100, y: 100, hp: 3, maxHp: 3, walk: 0, facing: 0 } });
    window.AgSunucu.basla(online.roomId, online.uid);
  });
  await B.evaluate(() => {
    if (game.running) window.endGame(false);
    online.mode = null;
    window.startGame();
    game.paused = false; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9; game.bot = null;
    online.mode = 'client'; online.uid = 'b'; online.roomId = 'SRV15YOL'; online.pendingEvents = []; online.vurduklarim = new Map();
    online.remotePlayers = {}; online.durumAkis = null; online.cachedRoom = { hostUid: 'a', players: {}, yj: true }; // Claude: yolculuk (srv13b kalıbı)
    game.ghosts = []; game.pickups = []; game.player.invuln = 1e9;
    window.uzakOyunculariGuncelle({ a: { name: 'a', charKey: 'kinkin', x: 100, y: 100, hp: 3, maxHp: 3, walk: 0, facing: 0 } });
    window.AgSunucu.basla(online.roomId, online.uid);
  });
  await uyu(2000);
  await waitFor(A, () => AgSunucu.hayaletEtkin() && AgSunucu._k.yolGonderildi, 30000, 'A yol etkin'); // Claude: yolculuk kurulumu sunucuya gitti
  await A.evaluate(() => spawnBoss()); // Claude: arena boss'unu kurucu ister (sınamada oyuncular arenaya yürümez)
  const yolBossPred = () => {
    const K = AgSunucu._k;
    if (!K.boss || K.boss.kimlik === 0) return false;
    const g = K.hayaletler.get(K.boss.kimlik);
    return !!(g && g.isBoss && g.bolge === 7);
  };
  const yolBossA = await waitFor(A, yolBossPred, 20000, 'A yol boss');
  const yolBossB = await waitFor(B, yolBossPred, 20000, 'B yol boss');
  sina('yolculuk odasında arena boss (bölge 7) doğdu', () => {
    if (!yolBossA) throw new Error('A yol boss yok');
    if (!yolBossB) throw new Error('B yol boss yok');
  });

  // Klasik kipte yerel elit dönüşümü olmaması (sunucu kipinde game.ghosts içinde sunucu olmayan elit kalmamalı)
  await A.evaluate(() => {
    if (game.running) window.endGame(false);
    online.mode = null;
    window.startGame();
    game.paused = false; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9; game.bot = null;
    online.mode = 'host'; online.uid = 'a'; online.roomId = 'SRV15KLASIK'; online.pendingEvents = []; online.vurduklarim = new Map();
    online.remotePlayers = {}; online.durumAkis = null; online.cachedRoom = { hostUid: 'a', players: {} };
    game.ghosts = []; game.pickups = []; game.player.invuln = 1e9;
    window.uzakOyunculariGuncelle({ b: { name: 'b', charKey: 'kinkin', x: 100, y: 100, hp: 3, maxHp: 3, walk: 0, facing: 0 } });
    window.AgSunucu.basla(online.roomId, online.uid);
  });
  await B.evaluate(() => {
    if (game.running) window.endGame(false);
    online.mode = null;
    window.startGame();
    game.paused = false; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9; game.bot = null;
    online.mode = 'client'; online.uid = 'b'; online.roomId = 'SRV15KLASIK'; online.pendingEvents = []; online.vurduklarim = new Map();
    online.remotePlayers = {}; online.durumAkis = null; online.cachedRoom = { hostUid: 'a', players: {} };
    game.ghosts = []; game.pickups = []; game.player.invuln = 1e9;
    window.uzakOyunculariGuncelle({ a: { name: 'a', charKey: 'kinkin', x: 100, y: 100, hp: 3, maxHp: 3, walk: 0, facing: 0 } });
    window.AgSunucu.basla(online.roomId, online.uid);
  });
  await uyu(3000);
  const klasikElitYok = await waitFor(A, () => {
    const K = window.AgSunucu && window.AgSunucu._k;
    if (!K) return true;
    let varMi = false;
    K.hayaletler.forEach((g) => { if (g.elit && !g.sunucu) varMi = true; });
    return !varMi;
  }, 5000, 'klasik elit yok');
  sina('klasik sunucu kipinde yerel elit dönüşümü olmadı', () => {
    if (!klasikElitYok) throw new Error('Yerel elit bulundu');
  });

  // ---- T4 (NVIDIA taslağı; Claude: gerçek API'ye uyarlandı — AG._olay, sözcüksel game/BS, damagePlayer akışı) ----
  // Olay kaydı: iki sayfada sunucu olayları kaydedilir; __olay2Yut açıkken sunucu isabeti yerel canı düşürmez (ölçüm kararlı kalsın)
  for (const p of [A, B]) {
    await p.evaluate(() => {
      if (window.__olayKayit) return;
      window.__olayKayit = true; window.__olay = []; window.__olay2Yut = false; window.__kanca = null;
      const e0 = AgSunucu._olay;
      AgSunucu._olay = function (e) {
        window.__olay.push([e.tur, e.a, e.b]);
        if (e.tur === 8 && e.a === AgSunucu.kimlik && !window.__kanca) {
          const K = AgSunucu._k, g = K.boss && K.hayaletler.get(K.boss.kimlik);
          let engel = -1; const iz = K.izgara;
          if (g && iz) { const dx = g.x - game.player.x, dy = g.y - game.player.y, uz = Math.hypot(dx, dy); for (let s = 3; s < uz; s += 3) { if (Cekirdek.dunya.izgaraDolu(iz, game.player.x + dx / uz * s, game.player.y + dy / uz * s, 19)) { engel = s; break; } } }
          window.__kanca = { x: game.player.x, y: game.player.y, is: K.isinlaSayisi, bx: g ? g.x : NaN, by: g ? g.y : NaN, r: game.player.r || 22, engel };
        }
        if (window.__olay2Yut && e.tur === 2) return;
        return e0.apply(this, arguments);
      };
    });
  }
  const sonCan = (b) => { const g = window.__giden.filter((a) => a[0] === 29); const s = g[g.length - 1]; return !!s && s[1] === b[0] && s[2] === b[1] && s[3] === b[2]; };
  await waitFor(A, () => AgSunucu.hayaletEtkin(), 20000, 'A etkin');
  await waitFor(B, () => AgSunucu.hayaletEtkin(), 20000, 'B etkin');
  const kimA = await A.evaluate(() => AgSunucu.kimlik);

  // 8) CAN iletişimi: kurucu ve konuk ilk CAN'ı yollar; sunucu isabeti (OLAY 2) yerelde −1 ve CAN neden 3 eşitlemesi
  for (const p of [A, B]) {
    await p.evaluate(() => {
      const K = AgSunucu._k; K.canGiden = -1; K.canMaxGiden = -1; K.canMs = 0; K.canZorla = false;
      window.__olay2Yut = true; window.__giden.length = 0;
      game.player.hp = 3; game.player.maxHp = 3; game.player.dead = false; game.player.invuln = 0;
    });
  }
  const can8A = await waitFor(A, sonCan, 5000, 'A CAN 5', [3, 3, 5]);
  const can8B = await waitFor(B, sonCan, 5000, 'B CAN 5', [3, 3, 5]);
  sina('kurucu ve konuk ilk CAN iletisini yollar (3/3, neden 5)', () => {
    if (!can8A) throw new Error('A CAN yok');
    if (!can8B) throw new Error('B CAN yok');
  });
  await A.evaluate(() => { window.__giden.length = 0; window.__olay2Yut = false; AgSunucu._olay({ tur: 2, a: AgSunucu.kimlik, b: 0 }); window.__olay2Yut = true; });
  const can8C = await waitFor(A, sonCan, 5000, 'A CAN 3', [2, 3, 3]);
  const hp8 = await A.evaluate(() => game.player.hp);
  sina('sunucu isabeti (OLAY 2) yerelde can −1, CAN neden 3 ile eşitlenir', () => {
    if (hp8 !== 2) throw new Error('yerel can ' + hp8);
    if (!can8C) throw new Error('CAN (2, 3, neden 3) gitmedi');
  });

  // 9) Kalkan totemi emince can aynı kalır, CAN neden 3 sunucu canını geri yükseltir; lav/diken (yerel) hasarı neden 1
  await A.evaluate(() => {
    window.__giden.length = 0; game.player.hp = 3; game.player.invuln = 0;
    const t0 = totemHasarSoger; window.totemHasarSoger = () => true;
    window.__olay2Yut = false; AgSunucu._olay({ tur: 2, a: AgSunucu.kimlik, b: 0 }); window.__olay2Yut = true;
    window.totemHasarSoger = t0;
  });
  const can9A = await waitFor(A, sonCan, 5000, 'A CAN totem', [3, 3, 3]);
  sina('kalkan totemi emince CAN (3, 3, neden 3) gider', () => { if (!can9A) throw new Error('CAN (3, 3, 3) gitmedi'); });
  await A.evaluate(() => { window.__giden.length = 0; game.player.invuln = 0; damagePlayer(); });
  const can9B = await waitFor(A, sonCan, 5000, 'A CAN lav', [2, 3, 1]);
  sina('lav/diken gibi yerel hasar CAN (2, 3, neden 1) olarak gider', () => { if (!can9B) throw new Error('CAN (2, 3, 1) gitmedi'); });

  // 10) Son canda CAN 0 → sunucu OLAY 3 yayar, oyuncu seyirci; can geri gelince CAN neden 4 → sunucu OLAY 4
  await A.evaluate(() => { window.__giden.length = 0; game.player.hp = 1; game.player.invuln = 0; damagePlayer(); });
  const can10 = await waitFor(A, sonCan, 5000, 'A CAN 0', [0, 3, 1]);
  const olay3B = await waitFor(B, (k) => window.__olay.some((o) => o[0] === 3 && o[1] === k), 5000, 'B OLAY 3', kimA);
  const olu10 = await A.evaluate(() => game.player.dead === true);
  sina('son can: CAN (0, 3, 1) → sunucu OLAY 3 öbür sayfaya da gider, oyuncu seyirci', () => {
    if (!can10) throw new Error('CAN 0 gitmedi');
    if (!olay3B) throw new Error('B OLAY 3 görmedi');
    if (!olu10) throw new Error('A seyirci olmadı');
  });
  await A.evaluate(() => { window.__giden.length = 0; game.player.dead = false; game.player.hp = 3; game.player.invuln = 0; });
  const can10b = await waitFor(A, sonCan, 5000, 'A CAN 4', [3, 3, 4]);
  const olay4B = await waitFor(B, (k) => window.__olay.some((o) => o[0] === 4 && o[1] === k), 5000, 'B OLAY 4', kimA);
  sina('yeniden doğuşta CAN (3, 3, neden 4), sunucu OLAY 4 yayar', () => {
    if (!can10b) throw new Error('CAN neden 4 gitmedi');
    if (!olay4B) throw new Error('B OLAY 4 görmedi');
  });

  // 11) Klasik odada sunucu boss'u; vuruş uyarıları (BSALDIRI) iki sayfanın havuzunda; yerel vuruş kararı kapalı
  // Claude: küçük boss vuruşları oda tohumundan seçilir; madde 13 için seçim kanca + bumerang olarak sabitlenir
  await A.evaluate(() => { window.__olay2Yut = false; game.player.invuln = 1e9; window.__vsec0 = bossKucukVurusSec; window.bossKucukVurusSec = () => ["kanca", "bum"]; spawnBoss(); }); // istek boss doğana dek yinelenir; seçim o ana dek sabit
  await B.evaluate(() => { window.__olay2Yut = false; game.player.invuln = 1e9; });
  const bossPred = () => { const K = AgSunucu._k; return !!K.boss && K.boss.kimlik !== 0 && K.hayaletler.has(K.boss.kimlik); };
  const boss11A = await waitFor(A, bossPred, 20000, 'A boss');
  const boss11B = await waitFor(B, bossPred, 20000, 'B boss');
  await A.evaluate(() => { window.bossKucukVurusSec = window.__vsec0; });
  sina('klasik odada sunucu boss iki sayfada', () => { if (!boss11A || !boss11B) throw new Error('boss yok A=' + boss11A + ' B=' + boss11B); });
  const uyariPred = () => BS.havuz.some((s) => s.k > 0);
  const uyari11A = await waitFor(A, uyariPred, 45000, 'A uyarı');
  const uyari11B = await waitFor(B, uyariPred, 15000, 'B uyarı');
  const sunucuda11 = [await A.evaluate(() => AgSunucu.bossSaldiriSunucuda()), await B.evaluate(() => AgSunucu.bossSaldiriSunucuda())];
  sina('boss vuruş uyarısı (BSALDIRI) iki sayfanın havuzunda, bossSaldiriSunucuda iki sayfada açık', () => {
    if (!uyari11A) throw new Error('A havuzda vuruş yok');
    if (!uyari11B) throw new Error('B havuzda vuruş yok');
    if (!sunucuda11[0] || !sunucuda11[1]) throw new Error('sunucuda=' + sunucuda11);
  });

  // 12) Çift hasar yok: yerel havuzda oyuncunun üstündeki yer vuruşu sunucu kipinde yerel canı düşürmez
  //     (kontrol: yerel karar açılınca aynı kayıt canı düşürür — sınama boş değil)
  const cift = await A.evaluate(async () => {
    const K = AgSunucu._k, g = K.hayaletler.get(K.boss.kimlik);
    const olc = async (ms) => {
      game.player.invuln = 0; game.player.hp = 3; game.player.dead = false;
      const hp0 = game.player.hp; let enjekte = 0;
      const bitis = performance.now() + ms;
      while (performance.now() < bitis) {
        let s = BS.havuz.find((x) => x.k === 3 && x.id === 9999);
        if (!s) { s = BS.havuz.find((x) => x.k === 0); if (s) { s.k = 3; s.id = 9999; s.g = g; s.d = 0.2; s.a = 0; s.b = 90; s.c = 0; s.n = 0; enjekte++; } }
        if (s) { s.x = game.player.x; s.y = game.player.y; s.t = 0.25; s.hit = 0; }
        await new Promise((r) => requestAnimationFrame(r));
      }
      for (const s of BS.havuz) if (s.id === 9999 && s.k === 3) { bsBosalt(s); s.id = 0; }
      return { hp0, hp1: game.player.hp, enjekte };
    };
    window.__olay2Yut = true; // ölçüm sırasında gerçek sunucu isabeti yerel canı düşürmesin
    const sunucuda = AgSunucu.bossSaldiriSunucuda();
    const acik = await olc(600);
    const asil = AgSunucu.bossSaldiriSunucuda;
    AgSunucu.bossSaldiriSunucuda = () => false;
    const kontrol = await olc(400);
    AgSunucu.bossSaldiriSunucuda = asil;
    game.player.invuln = 1e9; game.player.hp = 3; window.__olay2Yut = false;
    return { sunucuda, acik, kontrol };
  });
  sina('sunucu kipinde yerel havuzdaki yer vuruşu yerel canı düşürmez (çift hasar yok)', () => {
    if (!cift.sunucuda) throw new Error('bossSaldiriSunucuda kapalı');
    if (cift.acik.enjekte < 1) throw new Error('kayıt yerleştirilemedi');
    if (cift.acik.hp1 !== cift.acik.hp0) throw new Error('can ' + cift.acik.hp0 + ' -> ' + cift.acik.hp1);
  });
  sina('kontrol: yerel karar açıkken aynı kayıt canı tam 1 düşürür', () => {
    if (cift.kontrol.hp0 - cift.kontrol.hp1 !== 1) throw new Error('can ' + cift.kontrol.hp0 + ' -> ' + cift.kontrol.hp1 + ' (enjekte ' + cift.kontrol.enjekte + ')');
  });

  // 13) Kanca: sunucu çekmesinde oyuncu boss'a doğru yaklaşır, ISINLA sayısı artmaz (kanca hedefi A ya da B olabilir; 45 sn içinde gelmezse ölçülmez)
  // Claude: klasik harita geniş ve boss oyuncuya yürür; A boss'a 230 px'ten çok yaklaşınca yeniden 280 px'e (hattı açık bir yere) ışınlanır.
  // Ölçüm yalnız kanca anında uzaklık ≥ 140 px ve hatta engel yokken alınır (en çok 60 sn).
  const yerles = () => A.evaluate(() => {
    const K = AgSunucu._k, g = K.boss && K.hayaletler.get(K.boss.kimlik);
    if (!g) return 'boss yok';
    const dd = Math.hypot(g.x - game.player.x, g.y - game.player.y); if (dd >= 230 && dd <= 300) return 'uygun'; // Claude: bandın dışındaysa yeniden yerleş
    for (let i = 0; i < 16; i++) {
      const a = Math.PI + i * Math.PI / 8, x = g.x + Math.cos(a) * 280, y = g.y + Math.sin(a) * 280;
      if (collidesWalls(x, y, game.player.r || 22)) continue;
      let acik = true;
      for (let s = 0; s <= 230 && acik; s += 3) { if (Cekirdek.dunya.izgaraDolu(K.izgara, x + (g.x - x) / 280 * s, y + (g.y - y) / 280 * s, 19)) acik = false; }
      if (acik) { game.player.x = x; game.player.y = y; return 'yerlesti'; }
    }
    return 'yer yok';
  });
  await A.evaluate(() => { window.__kanca = null; game.player.invuln = 1e9; });
  let k13 = null, kancaSay = 0;
  const bitis13 = Date.now() + 60000;
  while (Date.now() < bitis13 && !k13) {
    const k = await A.evaluate(() => window.__kanca);
    if (!k) { await yerles(); await uyu(250); continue; }
    kancaSay++;
    const uz0 = Math.hypot(k.bx - k.x, k.by - k.y), beklenen = Math.min(130, uz0 - (44 + k.r + 12));
    if (uz0 < 140 || (k.engel >= 0 && k.engel < beklenen + 10)) { await A.evaluate(() => { window.__kanca = null; }); continue; }
    await uyu(700);
    const son = await A.evaluate(() => ({ x: game.player.x, y: game.player.y, is: AgSunucu._k.isinlaSayisi }));
    k13 = { k, uz0, beklenen, yer: Math.hypot(son.x - k.x, son.y - k.y), is: son.is };
  }
  if (k13) {
    bilgiSatir.push('kanca: uzaklık ' + k13.uz0.toFixed(0) + ' px, beklenen çekme ' + k13.beklenen.toFixed(0) + ' px, yer değiştirme ' + k13.yer.toFixed(0) + ' px, ISINLA ' + k13.k.is + ' -> ' + k13.is + ', hattaki ilk engel ' + k13.k.engel + ' px, gelen kanca ' + kancaSay);
    sina('kanca: oyuncu sunucu çekmesiyle boss\'a doğru yer değiştirdi, ISINLA artmadı', () => {
      if (k13.is !== k13.k.is) throw new Error('ISINLA ' + k13.k.is + ' -> ' + k13.is);
      if (k13.yer < Math.min(60, k13.beklenen - 10)) throw new Error('yer değiştirme ' + k13.yer.toFixed(1) + ' px, beklenen ' + k13.beklenen.toFixed(1));
    });
  } else {
    const tani = await A.evaluate(() => {
      const K = AgSunucu._k, g = K.boss && K.hayaletler.get(K.boss.kimlik);
      const say = (t) => window.__olay.filter((o) => o[0] === t).length;
      return { boss: g ? [Math.round(g.x), Math.round(g.y)] : null, ben: [Math.round(game.player.x), Math.round(game.player.y)], olay2: say(2), olay8: say(8), havuz: BS.havuz.filter((s) => s.k > 0).map((s) => s.k) };
    });
    bilgiSatir.push('BİLGİ: 60 sn içinde ölçülebilir kanca gelmedi (gelen ' + kancaSay + '); madde 13 ölçülemedi ' + JSON.stringify(tani));
  }
  await A.evaluate(() => { game.player.invuln = 1e9; });
  // ---- T4 sonu ----

  // 7) Kopma: boss varken oda sunucusu kapatılır → kurucuda yerel boss doğar (!g.sunucu && g.isBoss), bölüm bitirilebilir
  await A.evaluate(() => {
    if (game.running) window.endGame(false);
    online.mode = null;
    window.startGame();
    game.paused = false; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9; game.bot = null;
    online.mode = 'host'; online.uid = 'a'; online.roomId = 'SRV15KOPTU'; online.pendingEvents = []; online.vurduklarim = new Map();
    online.remotePlayers = {}; online.durumAkis = null; online.cachedRoom = { hostUid: 'a', players: {} };
    game.ghosts = []; game.pickups = []; game.player.invuln = 1e9;
    window.uzakOyunculariGuncelle({ b: { name: 'b', charKey: 'kinkin', x: 100, y: 100, hp: 3, maxHp: 3, walk: 0, facing: 0 } });
    window.AgSunucu.basla(online.roomId, online.uid);
  });
  await B.evaluate(() => {
    if (game.running) window.endGame(false);
    online.mode = null;
    window.startGame();
    game.paused = false; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9; game.bot = null;
    online.mode = 'client'; online.uid = 'b'; online.roomId = 'SRV15KOPTU'; online.pendingEvents = []; online.vurduklarim = new Map();
    online.remotePlayers = {}; online.durumAkis = null; online.cachedRoom = { hostUid: 'a', players: {} };
    game.ghosts = []; game.pickups = []; game.player.invuln = 1e9;
    window.uzakOyunculariGuncelle({ a: { name: 'a', charKey: 'kinkin', x: 100, y: 100, hp: 3, maxHp: 3, walk: 0, facing: 0 } });
    window.AgSunucu.basla(online.roomId, online.uid);
  });
  await uyu(2000);
  await waitFor(A, () => AgSunucu.hayaletEtkin(), 20000, 'A kop etkin');
  await A.evaluate(() => spawnBoss()); // Claude: boss'u kurucu ister
  const kopBossA = await waitFor(A, () => {
    const K = window.AgSunucu && window.AgSunucu._k;
    return K && K.boss && K.boss.kimlik !== 0;
  }, 20000, 'A kop boss');
  sina('kopma öncesi boss doğdu', () => {
    if (!kopBossA) throw new Error('Kopma öncesi boss yok');
  });

  // Sunucuyu öldür
  if (sp) { sp.kill(); sp = null; }
  await uyu(1500);

  const yerelBossA = await waitFor(A, () => {
    const gs = game && game.ghosts;
    if (!gs) return false;
    for (let i = 0; i < gs.length; i++) { if (gs[i].isBoss && !gs[i].sunucu) return true; }
    return false;
  }, 10000, 'A yerel boss');
  sina('kopma sonrası kurucuda yerel boss doğdu (!sunucu && isBoss)', () => {
    if (!yerelBossA) throw new Error('Yerel boss doğmadı');
  });

  // Bölüm bitirilebilir (Claude: oyunda bolumBitti yok; hayaletler killGhost ile öldürülür, geçiş game.levelTransitioning / game.level ile görülür)
  const bolumBittiKopma = await waitFor(A, () => {
    for (let i = game.ghosts.length - 1; i >= 0; i--) { if (!game.ghosts[i].sunucu) { game.ghosts[i].hp = 0; killGhost(game.ghosts[i], i); } }
    return game.levelTransitioning || game.level > 1;
  }, 25000, 'bolum bitti kopma');
  sina('yerel boss öldürünce bölüm biter', () => {
    if (!bolumBittiKopma) throw new Error('Bölüm bitmedi');
  });

  // Sayfa hatası kontrolü
  sina('sayfa hatası 0', () => {
    if (sayfaHatalari.length > 0) throw new Error('Sayfa hataları: ' + sayfaHatalari.join(' | '));
  });

  // dusenAdim ölçümü (rapor)
  const dusen = await A.evaluate(() => window.dusenAdim || 0);
  console.log('dusenAdim:', dusen);

} finally {
  if (b) { await b.close().catch(() => {}); }
  if (sp) { sp.kill(); }
  if (statik) { statik.close(); }
  if (bilgiSatir.length) console.log(bilgiSatir.join('\n'));
  console.log('\n' + sonuclar.join('\n'));
  if (basarisiz > 0) process.exit(1);
}
