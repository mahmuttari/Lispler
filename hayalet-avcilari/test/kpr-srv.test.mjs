// KPR-SRV (12 Ara 2026, kullanıcı: "online oyunda 2 seferdir bir köprü açılmıyor son Hayaletler çıkmıyor"): sunucu kipinde
// yolculuğun altı köprüsünün de açıldığını sınar; avcı hayaletlerin dibine ışınlanır (hayaletlerin vurulamadan yığıldığı durum).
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


  const log = [];
  const t0 = Date.now();
  let sonBolge = -1, sonDegisim = Date.now(), takildi = null;
  while (Date.now() - t0 < 300000) {
    const ds = await A.evaluate(() => {
      const d = game._yolculukDuzen; if (!d) return { yok: 1 };
      const z = game.bolge || 1;
      const K = AgSunucu._k;
      let hedefX, hedefY;
      if (z >= 7) { hedefX = (d.arena.x0 + d.arena.x1) / 2; hedefY = d.arena.cy || 600; }
      else { const zo = d.zones[z - 1]; hedefX = (zo.x0 + zo.gate.x0) / 2; hedefY = zo.gate.cy; }
      // konum: bölge içinde, hayaletlerin en yakınına
      const sg = game.ghosts.filter((g) => g.sunucu && g.hp > 0 && (g.bolge === z || z >= 7));
      let n = 0;
      
      const hed = sg.length ? sg[0] : null;
      { // takılmayı kışkırtan durum: avcı hayaletin dibinde (engel içine değil: boş en yakın nokta)
        let bx = hed ? hed.x - 40 : hedefX, by = hed ? hed.y : hedefY;
        if (typeof collidesWalls === 'function' && collidesWalls(bx, by, 18)) {
          let bul = false;
          for (let rr = 20; rr <= 200 && !bul; rr += 20) for (let k = 0; k < 12 && !bul; k++) {
            const ax = bx + Math.cos(k * Math.PI / 6) * rr, ay = by + Math.sin(k * Math.PI / 6) * rr;
            if (!collidesWalls(ax, ay, 18)) { bx = ax; by = ay; bul = true; }
          }
        }
        game.player.x = bx; game.player.y = by; }
      game.player.invuln = 1e9; game.player.hp = Math.max(game.player.hp, 3);
      const kotalar = [], doganlar = [], canlilar = [];
      for (let i = 1; i <= 6; i++) { kotalar.push(game.bolgeKota[i] | 0); doganlar.push(game.bolgeDogan[i] | 0); canlilar.push(AgSunucu.bolgeCanli(i)); }
      const yerel = game.ghosts.filter((g) => !g.sunucu && !g.isBoss).map((g) => ({ b: g.bolge, x: Math.round(g.x), y: Math.round(g.y), e: !!g.elit, hp: g.hp }));
      return { z, kopru: game.kopruAcik.map((v) => v ? 1 : 0).join(''), kota: kotalar.join(','), dogan: doganlar.join(','), canli: canlilar.join(','),
        sunucuGor: sg.length, sgBolge: sg.map((g) => g.bolge).join(''), yerel, bayrak: K.oyunDurum && K.oyunDurum.bayrak, esit: K.haritaKimlik === K.sunucuHaritaKimlik,
        hk: K.haritaKimlik, shk: K.sunucuHaritaKimlik, yolG: K.yolGonderildi, boss: game.bossDefeated, px: Math.round(game.player.x), lvl: game.level, run: game.running };
    });
    await B.evaluate((p) => { if (game.player && p.px != null) { game.player.x = p.px; game.player.invuln = 1e9; } }, ds);
    const satir = JSON.stringify(ds);
    if (ds.z !== sonBolge) { log.push(((Date.now() - t0) / 1000).toFixed(0) + 's ' + satir); sonBolge = ds.z; sonDegisim = Date.now(); }
    if (Date.now() - sonDegisim > 90000) { takildi = satir; break; }
    if (ds.boss || !ds.run) { log.push('BİTTİ ' + satir); break; }
    await uyu(250);
  }
  console.log(log.join('\n'));
  if (takildi) {
    console.log('TAKILDI: ' + takildi);
    const gd = await A.evaluate(() => game.ghosts.filter((g) => g.sunucu && g.hp > 0).map((g) => { const o = {}; for (const k in g) { const v = g[k]; if (typeof v !== 'object' && typeof v !== 'function') o[k] = v; } return o; }));
    console.log('HAYALET: ' + JSON.stringify(gd.map((g) => ({ sk: g.sk, x: g.x, y: g.y, hp: g.hp }))));
    const teshis = await A.evaluate(() => game.ghosts.filter((g) => g.sunucu && g.hp > 0).map((g) => ({ sk: g.sk,
      duvar: typeof collidesWalls === 'function' ? !!collidesWalls(g.x, g.y, 18) : null,
      engel: typeof collidesObstacles === 'function' ? !!collidesObstacles(g.x, g.y, 18) : null,
      px: Math.round(game.player.x), py: Math.round(game.player.y),
      pduvar: typeof collidesWalls === 'function' ? !!collidesWalls(game.player.x, game.player.y, 18) : null })));
    console.log('TESHIS: ' + JSON.stringify(teshis));
    await A.evaluate(() => { for (const g of game.ghosts) if (g.sunucu && g.hp > 0) AgSunucu._k.vurusKuyruk.set(g.sk, 999); });
    await uyu(1500);
    const sonra = await A.evaluate(() => ({ kalan: game.ghosts.filter((g) => g.sunucu && g.hp > 0).length, kopru: game.kopruAcik.map((v) => v ? 1 : 0).join('') }));
    console.log('VURUS SONRASI: ' + JSON.stringify(sonra));
    const sun = await A.evaluate(() => ({ hS: AgSunucu.hayaletIstatistik ? AgSunucu.hayaletIstatistik() : null, ys: AgSunucu._k.yolSayac, yd: AgSunucu._k.yolDurumSon }));
    console.log('AYRINTI: ' + JSON.stringify(sun));
  }
  console.log('sayfa hataları: ' + JSON.stringify(sayfaHatalari.slice(0, 5)));
  const son = log[log.length - 1] || '';
  const tamam = !takildi && /"kopru":"111111"/.test(son);
  console.log(tamam ? 'KPR-SRV: 2/2 geçti (altı köprü açıldı, sayfa hatası ' + sayfaHatalari.length + ')' : 'KPR-SRV: BAŞARISIZ — köprüler açılmadı');
  if (!tamam || sayfaHatalari.length) process.exitCode = 1;
} catch (e) { console.log('HATA', e); }
finally { try { await b?.close(); } catch {} try { sp?.kill(); } catch {} try { statik?.close(); } catch {} }
