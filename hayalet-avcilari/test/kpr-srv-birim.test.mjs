import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

// KPR-SRV birim sınaması: sunucusuz; AgSunucu.hayaletKipi/bolgeCanli sahteyle değiştirilir, yolculukBolgeGuncelle(dt) doğrudan çağrılır.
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

const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4' };
let statik = null;
let b = null;
const sayfaHatalari = [];

try {
  const { chromium } = await import(pathToFileURL(PW).href);

  statik = http.createServer((q, r) => {
    const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
    if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' });
    fs.createReadStream(f).pipe(r);
  }).listen(0);
  await new Promise((r) => statik.once('listening', r));
  const taban = `http://127.0.0.1:${statik.address().port}/index.html`;

  b = await chromium.launch({ executablePath: CHROMIUM });
  const p = await b.newPage({ viewport: { width: 844, height: 390 } });
  p.on('pageerror', (e) => sayfaHatalari.push(e.message));
  await p.addInitScript(() => {
    localStorage.setItem('hayaletAvcilariDil', 'tr');
    localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(taban, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof yolculukBolgeGuncelle === 'function', null, { timeout: 30000 });
  await p.evaluate(() => {
    window.submitOnlineScore = () => {};
    if (game.running) endGame(false);
    online.mode = null;
    startGame(); game.paused = true; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9; game.bot = null;
  });
  await p.waitForFunction(() => game._yolculukDuzen && game.bolgeTemiz && game.bolgeKota && Array.isArray(game.kopruAcik), null, { timeout: 30000 });

  // Bütün durumlar tek evaluate içinde (çizim sahte durumu görmez), sonunda eski hâle döner
  const s = await p.evaluate(() => {
    const yeniAg = !window.AgSunucu;
    const ag = window.AgSunucu || (window.AgSunucu = {});
    const eskiKip = ag.hayaletKipi, eskiCanli = ag.bolgeCanli, eskiVurus = ag.vurus;
    const cagri = [];
    ag.vurus = (g, h) => { cagri.push([g.id, h]); };
    const eskiOnline = { mode: online.mode, cachedRoom: online.cachedRoom, _yjYok: online._yjYok };
    const sahte = {};
    ag.hayaletKipi = () => true;
    ag.bolgeCanli = (z) => sahte[z] || 0;
    const kur = (mod) => {
      online.mode = mod; online.cachedRoom = { hostUid: 'a', players: {}, yj: true }; online._yjYok = false;
      for (let z = 1; z <= 6; z++) { game.bolgeTemiz[z] = false; game.bolgeDogan[z] = 0; }
      game.kopruAcik = game.kopruAcik.map(() => false);
      game._kopruAnim = {}; game._kilitAcilis = {};
      game.bolgeDogan[1] = game.bolgeKota[1];
      game.ghosts = []; game._kprSrv = null; game.bolge = 1;
      for (const k in sahte) delete sahte[k];
      sahte[1] = 2;
    };
    let t = 0;
    const ilerlet = (sn, her) => {
      const n = Math.round(sn / 0.25);
      for (let i = 0; i < n; i++) { yolculukBolgeGuncelle(0.25); t += 0.25; if (her) her(t); }
    };
    const hayalet = (id) => ({ sunucu: true, bolge: 1, hp: 100, id, isBoss: false, x: 900, y: 500 });
    const out = {};
    try {
      // (a) görünen hayalet yok: 10 sn
      kur('host'); t = 0;
      ilerlet(9); out.a9 = game.kopruAcik[0];
      ilerlet(2); out.a11 = game.kopruAcik[0];
      // (b) görünen hayalet, hp her 5 sn düşer: 40 sn kapalı
      kur('host'); t = 0;
      const g = hayalet('kpr1'); game.ghosts = [g];
      let acildi = false;
      ilerlet(40, (tt) => { if (tt % 5 === 0) g.hp -= 1; if (game.kopruAcik[0]) acildi = true; });
      out.b40 = acildi; out.bHp = g.hp;
      // (c) hp düşmüyor: 20 sn
      kur('host'); t = 0;
      game.ghosts = [hayalet('kpr2')];
      ilerlet(19.5); out.c19 = game.kopruAcik[0];
      ilerlet(1); out.c20 = game.kopruAcik[0];
      // (d) konuk: hiç açılmaz
      kur('client'); t = 0;
      ilerlet(60); out.d60 = game.kopruAcik[0];
      // (f) zorla açılışta görünen 2 sunucu hayaleti vurusla silinir; ilerleme varken hiç çağrılmaz
      kur('host'); t = 0;
      game.ghosts = [hayalet('kpr3'), hayalet('kpr4')];
      cagri.length = 0;
      ilerlet(21); out.fAcik = game.kopruAcik[0]; out.fCagri = cagri.slice();
      kur('host'); t = 0;
      const g2 = hayalet('kpr5'); game.ghosts = [g2];
      cagri.length = 0;
      ilerlet(40, (tt) => { if (tt % 5 === 0) g2.hp -= 1; });
      out.gCagri = cagri.length; out.gAcik = game.kopruAcik[0];
      // çevrimdışı sunucusuz: eskisi gibi hemen açılır
      kur(null); t = 0;
      ilerlet(0.25); out.cevrimdisi = game.kopruAcik[0];
    } catch (e) { out.hata = String((e && e.message) || e); }
    finally {
      if (eskiKip === undefined) delete ag.hayaletKipi; else ag.hayaletKipi = eskiKip;
      if (eskiCanli === undefined) delete ag.bolgeCanli; else ag.bolgeCanli = eskiCanli;
      if (eskiVurus === undefined) delete ag.vurus; else ag.vurus = eskiVurus;
      if (yeniAg) delete window.AgSunucu;
      online.mode = eskiOnline.mode; online.cachedRoom = eskiOnline.cachedRoom; online._yjYok = eskiOnline._yjYok;
      game.ghosts = []; game._kprSrv = null;
    }
    return out;
  });
  bilgi.push('sonuç: ' + JSON.stringify(s));

  sina('çalıştırma hatası yok', () => { if (s.hata) throw new Error(s.hata); });
  sina('(a) görünen hayalet yok: 9 sn kapalı, 11 sn açık', () => {
    if (s.a9) throw new Error('9 sn sonra açıldı');
    if (!s.a11) throw new Error('11 sn sonra açılmadı');
  });
  sina('(b) hp her 5 sn düşerken 40 sn kapalı', () => {
    if (s.b40) throw new Error('ilerleme varken açıldı');
    if (s.bHp !== 92) throw new Error('hp beklenmedik: ' + s.bHp);
  });
  sina('(c) hp düşmüyor: 19,5 sn kapalı, 20,5 sn açık', () => {
    if (s.c19) throw new Error('20 sn dolmadan açıldı');
    if (!s.c20) throw new Error('20 sn sonra açılmadı');
  });
  sina('(d) konukta hiç açılmaz', () => { if (s.d60) throw new Error('konukta açıldı'); });
  sina('(f) zorla açılışta görünen 2 sunucu hayaleti 250 hasarla vurulur; ilerleme varken vurulmaz', () => {
    if (!s.fAcik) throw new Error('zorla açılmadı');
    if (!Array.isArray(s.fCagri) || s.fCagri.length !== 2) throw new Error('vurus çağrı sayısı: ' + JSON.stringify(s.fCagri));
    if (s.fCagri.some((c) => c[1] !== 250)) throw new Error('hasar 250 değil: ' + JSON.stringify(s.fCagri));
    if (new Set(s.fCagri.map((c) => c[0])).size !== 2) throw new Error('aynı hayalet iki kez: ' + JSON.stringify(s.fCagri));
    if (s.gAcik) throw new Error('ilerleme varken açıldı');
    if (s.gCagri !== 0) throw new Error('ilerleme varken vurus çağrıldı: ' + s.gCagri);
  });
  sina('çevrimdışı sunucusuz yolculuk aynı (hemen açılır)', () => { if (!s.cevrimdisi) throw new Error('açılmadı'); });
  sina('(e) sayfa hatası 0', () => { if (sayfaHatalari.length) throw new Error(sayfaHatalari.join(' | ')); });
} catch (e) {
  basarisiz++;
  sonuclar.push('✗ çalıştırma: ' + String(e.message).split('\n')[0]);
} finally {
  try { if (b) await b.close(); } catch (e) {}
  try { if (statik) statik.close(); } catch (e) {}
  for (const s of sonuclar) console.log(s);
  if (bilgi.length) console.log(bilgi.join('\n'));
  console.log(basarisiz === 0 ? 'TÜMÜ GEÇTİ' : basarisiz + ' BAŞARISIZ');
  process.exit(basarisiz === 0 ? 0 : 1);
}
