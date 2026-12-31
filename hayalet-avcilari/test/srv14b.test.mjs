// SRV14 (T4): itme, donma, kasırga, totem iletileri tarayıcıda — oda sunucusu (node) + iki sekme, klasik kip.
// Hayalet Avcıları SRV14b: sunucu hayaletlerinde itme, donma, kasırga ve totem — oda sunucusu (node) + iki sekme.
// Çalıştırma: node test/srv14b.test.mjs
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

  await oyunKur(A, 'a', 'host', 'b', 'SRV14ODA');
  await oyunKur(B, 'b', 'client', 'a', 'SRV14ODA');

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

  // 1) Bağlantı
  const baglantiA = await waitFor(A, () => AgSunucu.istatistikAl().etkin && AgSunucu.hayaletIstatistik().etkin, 20000, 'A baglanti');
  const baglantiB = await waitFor(B, () => AgSunucu.istatistikAl().etkin && AgSunucu.hayaletIstatistik().etkin, 20000, 'B baglanti');
  sina('iki sayfa da bağlandı', () => {
    if (!baglantiA) throw new Error('A bağlanamadı');
    if (!baglantiB) throw new Error('B bağlanamadı');
  });

  // 2) Sunucu hayaletleri iki sayfada
  const hayA = await waitFor(A, () => {
    const K = window.AgSunucu && window.AgSunucu._k;
    return !!(K && K.hayaletler && K.hayaletler.size > 0);
  }, 30000, 'A hayalet');
  const hayB = await waitFor(B, () => {
    const K = window.AgSunucu && window.AgSunucu._k;
    return !!(K && K.hayaletler && K.hayaletler.size > 0);
  }, 30000, 'B hayalet');
  sina('sunucu hayaletleri iki sayfada', () => {
    if (!hayA) throw new Error('A hayalet yok');
    if (!hayB) throw new Error('B hayalet yok');
  });

  // 3) Kurucuda bomba ITME yollar, sunucu hayaleti yerelde itilmez
  let itmeSonuc = null;
  try {
    itmeSonuc = await A.evaluate(() => {
      const K = window.AgSunucu && window.AgSunucu._k;
      if (!K || !K.hayaletler || K.hayaletler.size === 0) return { hata: 'hayalet yok' };
      let g = null;
      K.hayaletler.forEach((v) => { if (!g && v && v.sunucu) g = v; });
      if (!g) return { hata: 'sunucu hayaleti yok' };
      if (typeof hayaletItmeUygula !== 'function') return { hata: 'hayaletItmeUygula yok' };
      hayaletItmeUygula(g.x + 10, g.y, 120, 'bomba', null);
      return { ok: true, itme: g.itme === undefined ? null : g.itme };
    });
  } catch (e) { itmeSonuc = { hata: String(e.message) }; }
  await uyu(300);
  const itmeA = await giden(A, 24);
  sina('kurucuda bomba ITME yollar, sunucu hayaleti yerelde itilmez', () => {
    if (!itmeSonuc || itmeSonuc.hata) throw new Error(itmeSonuc ? itmeSonuc.hata : 'değerlendirme hatası');
    if (!itmeA || itmeA.length < 1) throw new Error('ITME yok');
    if (itmeSonuc.itme !== null && itmeSonuc.itme !== undefined) throw new Error('yerelde itme var');
  });

  // 4) Katılımcı ITME yollamaz
  let itmeBOncesi = (await giden(B, 24)).length;
  try {
    await B.evaluate(() => {
      const K = window.AgSunucu && window.AgSunucu._k;
      if (!K || !K.hayaletler || K.hayaletler.size === 0) return;
      let g = null;
      K.hayaletler.forEach((v) => { if (!g && v && v.sunucu) g = v; });
      if (!g) return;
      if (typeof hayaletItmeUygula === 'function') hayaletItmeUygula(g.x + 10, g.y, 120, 'bomba', null);
    });
  } catch {}
  await uyu(300);
  const itmeB = await giden(B, 24);
  sina('katılımcı ITME yollamaz', () => {
    if (itmeB && itmeB.length > itmeBOncesi) throw new Error('B ITME yolladı');
  });

  // 5) Kurucu donmayı DONDUR ile bildirir
  let skDon = null;
  try {
    skDon = await A.evaluate(() => {
      const K = window.AgSunucu && window.AgSunucu._k;
      if (!K || !K.hayaletler || K.hayaletler.size === 0) return null;
      let g = null;
      K.hayaletler.forEach((v) => { if (!g && v && v.sunucu) g = v; });
      if (!g) return null;
      g.frozenUntil = performance.now() + 2500;
      return g.sk;
    });
  } catch {}
  let donA = null;
  if (skDon !== null && skDon !== undefined) {
    const bas = Date.now();
    while (Date.now() - bas < 3000) {
      const liste = await giden(A, 25);
      const bul = liste.find((u) => (u[1] | (u[2] << 8)) === skDon);
      if (bul) { donA = bul; break; }
      await uyu(100);
    }
  }
  sina('kurucu donmayı DONDUR ile bildirir', () => {
    if (skDon === null || skDon === undefined) throw new Error('hayalet seçilemedi');
    if (!donA) throw new Error('DONDUR yok');
  });
  let donSayi = 0;
  if (skDon !== null && skDon !== undefined) {
    await uyu(1000);
    const liste = await giden(A, 25);
    donSayi = liste.filter((u) => (u[1] | (u[2] << 8)) === skDon).length;
  }
  sina('kurucu donmayı DONDUR ile bildirir (yankı yok)', () => {
    if (skDon === null || skDon === undefined) throw new Error('hayalet seçilemedi');
    if (donSayi > 2) throw new Error('çok fazla DONDUR: ' + donSayi);
  });

  // 6) DONUK biti katılımcıya ulaşır
  let donB = null;
  if (skDon !== null && skDon !== undefined) {
    const bas = Date.now();
    while (Date.now() - bas < 4000) {
      donB = await B.evaluate((sk) => {
        const K = window.AgSunucu && window.AgSunucu._k;
        if (!K || !K.hayaletler) return null;
        const g = K.hayaletler.get(sk);
        if (!g) return null;
        if (g.frozenUntil > performance.now()) return { sk: g.sk, frozenUntil: g.frozenUntil };
        return null;
      }, skDon);
      if (donB) break;
      await uyu(100);
    }
  }
  sina('DONUK biti katılımcıya ulaşır', () => {
    if (skDon === null || skDon === undefined) throw new Error('hayalet seçilemedi');
    if (!donB) throw new Error('B donma görmedi');
  });

  // 7) Kurucunun kasırgası AYAR 16 yollar
  // SRV8'den beri bağlandıktan sonra hiç yürümemiş oyuncu AYAR yollamaz (hiz < 0 ve sonAyarHiz < 0): önce kısa bir yürüme (Claude)
  for (const p of [A, B]) {
    await p.evaluate(() => { game.inputDir.x = 1; game.inputDir.y = 0; });
    await uyu(400);
    await p.evaluate(() => { game.inputDir.x = 0; game.inputDir.y = 0; });
  }
  await uyu(200);
  try {
    await A.evaluate(() => {
      if (typeof game !== 'undefined' && game.player) game.player.kasirgaUntil = performance.now() + 5000;
    });
  } catch {}
  let kasirgaA = null;
  {
    const bas = Date.now();
    while (Date.now() - bas < 3000) {
      const liste = await giden(A, 11);
      const bul = liste.find((u) => (u[3] & 16) !== 0);
      if (bul) { kasirgaA = bul; break; }
      await uyu(100);
    }
  }
  sina('kurucunun kasırgası AYAR 16 yollar', () => {
    if (!kasirgaA) throw new Error('AYAR 16 yok');
  });

  // 8) Katılımcının kasırgası AYAR 16 yollamaz
  try {
    await B.evaluate(() => {
      if (typeof game !== 'undefined' && game.player) game.player.kasirgaUntil = performance.now() + 5000;
    });
  } catch {}
  await uyu(2000);
  const ayarB = await giden(B, 11);
  sina('katılımcının kasırgası AYAR 16 yollamaz', () => {
    const bul = ayarB.find((u) => (u[3] & 16) !== 0);
    if (bul) throw new Error('B AYAR 16 yolladı');
  });

  // 9) Kalkan totemi TOTEM yollar, kalkınca sure 0
  try {
    await A.evaluate(() => {
      window.totemKalkanBilgi = () => ({ x: 400, y: 200, aura: 140, kalan: 10 });
    });
  } catch {}
  let totemAktif = null;
  {
    const bas = Date.now();
    while (Date.now() - bas < 3000) {
      const liste = await giden(A, 26);
      const bul = liste.find((u) => (u[1] | (u[2] << 8)) === 400 && (u[5] | (u[6] << 8)) === 140);
      if (bul) { totemAktif = bul; break; }
      await uyu(100);
    }
  }
  sina('kalkan totemi TOTEM yollar', () => {
    if (!totemAktif) throw new Error('TOTEM aktif yok');
  });
  try {
    await A.evaluate(() => { window.totemKalkanBilgi = () => null; });
  } catch {}
  let totemSifir = null;
  {
    const bas = Date.now();
    while (Date.now() - bas < 3000) {
      const liste = await giden(A, 26);
      const bul = liste.find((u) => u[1] === 0 && u[2] === 0 && u[3] === 0 && u[4] === 0 && u[5] === 0 && u[6] === 0 && u[7] === 0 && u[8] === 0);
      if (bul) { totemSifir = bul; break; }
      await uyu(100);
    }
  }
  sina('kalkan totemi kalkınca sure 0', () => {
    if (!totemSifir) throw new Error('TOTEM sıfır yok');
  });

  // 10) Sayfa hatası 0
  sina('sayfa hatası 0', () => {
    if (sayfaHatalari.length > 0) throw new Error(sayfaHatalari[0]);
  });

} catch (e) {
  basarisiz++;
  sonuclar.push('✗ genel: ' + String(e.message).split('\n')[0]);
} finally {
  for (const s of sonuclar) console.log(s);
  if (basarisiz === 0) console.log('TÜMÜ GEÇTİ');
  try { if (b) await b.close(); } catch {}
  try { if (sp) sp.kill(); } catch {}
  try { if (statik) statik.close(); } catch {}
  process.exit(basarisiz ? 1 : 0);
}
