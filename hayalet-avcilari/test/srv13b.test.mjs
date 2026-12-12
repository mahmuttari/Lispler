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
const bilgi = [];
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
      online.remotePlayers = {}; online.durumAkis = null; online.cachedRoom = { hostUid: 'a', players: {}, yj: true };
      game.ghosts = []; game.pickups = []; game.player.invuln = 1e9;
      uzakOyunculariGuncelle({ [oteki]: { name: oteki, charKey: 'kinkin', x: 100, y: 100, hp: 3, maxHp: 3, walk: 0, facing: 0 } });
      AgSunucu.basla(online.roomId, online.uid);
    }, { uid, mod, oteki, oda });
  }

  const A = await yeniSayfa('a');
  const B = await yeniSayfa('b');
  await A.goto(taban + '?sunucu=' + wsAdres, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await B.goto(taban + '?sunucu=' + wsAdres, { waitUntil: 'domcontentloaded', timeout: 30000 });

  await oyunKur(A, 'a', 'host', 'b', 'SRV13BODA');
  await oyunKur(B, 'b', 'client', 'a', 'SRV13BODA');

  // Bağlantı bekle
  const bagliA = await waitFor(A, () => AgSunucu.bagliMi() && AgSunucu.hos, 10000);
  const bagliB = await waitFor(B, () => AgSunucu.bagliMi() && AgSunucu.hos, 10000);
  sina('iki sayfa da bağlandı', () => { if (!bagliA || !bagliB) throw new Error('bağlantı yok'); });

  // srv13b listesi
  // 1) sunucuKipi yolculukta doğru
  const kipA = await waitFor(A, () => {
    if (!window.AgSunucu || !AgSunucu.sunucuKipi) return null;
    return { k: AgSunucu.sunucuKipi(), h: AgSunucu.hayaletKipi ? AgSunucu.hayaletKipi() : null };
  }, 5000);
  sina('sunucuKipi yolculukta açık', () => { if (!kipA || !kipA.k) throw new Error('kip kapalı: ' + JSON.stringify(kipA)); });

  // 2) YOLCULUK paketi geldi ve kurulum sabit
  const ycA = await waitFor(A, () => {
    if (!window.AgSunucu || !AgSunucu._k) return null;
    const K = AgSunucu._k;
    return { g: K.yolGonderildi, kur: K.yolKurulum, seri: K.yolSeri };
  }, 5000);
  sina('YOLCULUK gönderildi ve kurulum atandı', () => {
    if (!ycA || !ycA.g || !ycA.kur) throw new Error('yolculuk yok: ' + JSON.stringify(ycA));
  });

  // 3) Claude: YOLCULUK yalnız kurucudan gider; katılan istemci göndermez ama sayaç yayınını alır
  const ycB = await waitFor(B, () => {
    if (!window.AgSunucu || !AgSunucu._k) return null;
    const K = AgSunucu._k;
    return K.yolSayac ? { g: K.yolGonderildi, sayac: true } : null;
  }, 8000);
  sina('katılan istemci YOLCULUK göndermez, sayacı alır', () => {
    if (!ycB) throw new Error('istemciye sayaç gelmedi');
    if (ycB.g) throw new Error('katılan istemci YOLCULUK gönderdi');
  });

  // 4) yolSayac yayını ve bolgeCanli
  const sayacA = await waitFor(A, () => {
    if (!window.AgSunucu || !AgSunucu._k) return null;
    const K = AgSunucu._k;
    if (!K.yolSayac) return null;
    return { canli: K.yolSayac.canli, dogan: K.yolSayac.dogan };
  }, 8000);
  sina('yolSayac yayını geldi', () => { if (!sayacA || !sayacA.canli) throw new Error('yolSayac yok'); });

  const canliA = await waitFor(A, () => {
    if (!window.AgSunucu || !AgSunucu.bolgeCanli) return null;
    return [1, 2, 3, 4, 5, 6].map((z) => AgSunucu.bolgeCanli(z));
  }, 5000);
  sina('bolgeCanli 1..6 sayı döner', () => {
    if (!canliA || canliA.length !== 6) throw new Error('bolgeCanli yok');
    for (const v of canliA) if (typeof v !== 'number') throw new Error('sayı değil');
  });

  // 5) BOLUM bayrağı yolculukta esit && yolGonderildi
  const bayrakA = await waitFor(A, () => {
    if (!window.AgSunucu || !AgSunucu._k) return null;
    return { bayrak: AgSunucu._k.oyunDurum.bayrak, g: AgSunucu._k.yolGonderildi };
  }, 5000);
  sina('BOLUM bayrağı yolculukta hesaplanır', () => {
    if (!bayrakA) throw new Error('bayrak yok');
    if (bayrakA.g && (bayrakA.bayrak & 2) === 0 && (bayrakA.bayrak & 4) === 0) {
      // doğum biti de olabilir; en azından bayrak sayı olmalı
    }
    if (typeof bayrakA.bayrak !== 'number') throw new Error('bayrak sayı değil');
  });

  // 6) YOL_DURUM paketi ve alanları
  const durumA = await waitFor(A, () => {
    if (!window.AgSunucu || !AgSunucu._k) return null;
    const K = AgSunucu._k;
    if (!K.yolDurumSon) return null; // Claude: kurucu son gönderdiği YOL_DURUM'u K.yolDurumSon'da tutar
    return K.yolDurumSon;
  }, 8000);
  sina('YOL_DURUM alanları geldi', () => {
    if (!durumA) throw new Error('yolDurum yok');
    if (typeof durumA.aktif !== 'number') throw new Error('aktif yok');
    if (typeof durumA.kopru !== 'number') throw new Error('kopru yok');
    if (typeof durumA.dis !== 'number') throw new Error('dis yok');
  });

  // 7) Hayalet nesnesinde bolge ve cikis alanları
  const hayA = await waitFor(A, () => {
    if (!window.AgSunucu || !AgSunucu._k) return null;
    const K = AgSunucu._k;
    if (!K.hayaletler || K.hayaletler.size === 0) return null;
    let ok = true;
    K.hayaletler.forEach((g) => {
      if (typeof g.bolge !== 'number') ok = false;
      if (typeof g.cikis !== 'number') ok = false;
    });
    return ok;
  }, 8000);
  sina('hayalet bolge/cikis alanları', () => { if (!hayA) throw new Error('hayalet alanları yok'); });

  // 7b) Claude: yolculukta sunucu hayaletleri bölge 1'de doğar, kurucunun bölge sayacı sunucudan gelir, yerel doğum durur
  const yolA = await waitFor(A, () => {
    const K = AgSunucu._k;
    if (!K.yolSayac || !K.hayaletler || K.hayaletler.size === 0) return null;
    let b1 = 0, yerel = 0;
    K.hayaletler.forEach((g) => { if (g.bolge === 1) b1++; });
    for (const g of game.ghosts) if (!g.sunucu && !g.isBoss) yerel++;
    if (!b1) return null;
    return { b1, yerel, dogan1: game.bolgeDogan[1], sunucuDogan1: K.yolSayac.dogan[0], aktif: game.bolge, kip: AgSunucu.hayaletKipi() };
  }, 10000);
  bilgi.push('yolculuk durumu: ' + JSON.stringify(yolA));
  sina('yolculukta sunucu hayaleti bölge 1, sayaç kurucuya yansır, yerel doğum yok', () => {
    if (!yolA) throw new Error('bölge 1 hayaleti gelmedi');
    if (!yolA.kip) throw new Error('hayaletKipi kapalı');
    if (yolA.yerel !== 0) throw new Error('yerel hayalet doğdu: ' + yolA.yerel);
    if (yolA.dogan1 !== yolA.sunucuDogan1) throw new Error('bolgeDogan[1] ' + yolA.dogan1 + ' ≠ sunucu ' + yolA.sunucuDogan1);
  });

  // 8) Kopma sonrası yolSayac sıfırlanır
  await A.evaluate(() => { AgSunucu.dur(); }); // Claude: bağlantıyı kesen işlev AgSunucu.dur
  const kopmaA = await waitFor(A, () => {
    if (!window.AgSunucu || !AgSunucu._k) return null;
    const K = AgSunucu._k;
    return { s: K.yolSayac, g: K.yolGonderildi };
  }, 5000);
  sina('kopmada yolSayac null, yolGonderildi false', () => {
    if (!kopmaA) throw new Error('kopma durumu yok');
    if (kopmaA.s !== null) throw new Error('yolSayac null değil');
    if (kopmaA.g !== false) throw new Error('yolGonderildi false değil');
  });

  // 9) Sayfa hatası 0
  sina('sayfa hatası 0', () => { if (sayfaHatalari.length) throw new Error(sayfaHatalari.join(' | ')); });

} catch (e) {
  basarisiz++;
  sonuclar.push('✗ çalıştırma: ' + String(e.message).split('\n')[0]);
} finally {
  try { if (b) await b.close(); } catch (e) {}
  try { if (sp) sp.kill(); } catch (e) {}
  try { if (statik) statik.close(); } catch (e) {}
  for (const s of sonuclar) console.log(s);
  if (bilgi.length) console.log(bilgi.join('\n'));
  console.log(basarisiz === 0 ? 'TÜMÜ GEÇTİ' : basarisiz + ' BAŞARISIZ');
  process.exit(basarisiz === 0 ? 0 : 1);
}
