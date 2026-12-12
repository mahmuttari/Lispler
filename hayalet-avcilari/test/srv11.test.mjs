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

  await oyunKur(A, 'a', 'host', 'b', 'SRV11ODA');
  await oyunKur(B, 'b', 'client', 'a', 'SRV11ODA');

  // Sarmalayıcılar ve ayarlar her iki sayfada
  for (const p of [A, B]) {
    await p.evaluate(() => {
      const eski = AgSunucu._olay;
      window.__olay = [];
      window.__yut2 = false;
      AgSunucu._olay = function (e) {
        window.__olay.push({ tur: e.tur, a: e.a, b: e.b, t: Date.now() });
        if (e.tur === 2 && window.__yut2) return;
        return eski(e);
      };
      window.__hasar = 0;
      const eskiHasar = window.damagePlayer;
      window.damagePlayer = function () {
        window.__hasar++;
        return eskiHasar.apply(this, arguments);
      };
      window.__ates = [];
      const eskiAtes = AgSunucu.atesBildir;
      AgSunucu.atesBildir = function (p) {
        window.__ates.push(Date.now());
        return eskiAtes(p);
      };
      window.__atesKapali = true;
      setInterval(() => { if (window.__atesKapali) game.lastFire = performance.now() + 1e9; }, 200);
      game.player.invisibleUntil = performance.now() + 1e9;
    });
  }

  // 0) Bağlantı
  const baglantiA = await waitFor(A, () => AgSunucu.istatistikAl().etkin && AgSunucu.hayaletIstatistik().etkin, 20000, 'A baglanti');
  const baglantiB = await waitFor(B, () => AgSunucu.istatistikAl().etkin && AgSunucu.hayaletIstatistik().etkin, 20000, 'B baglanti');

  // 1) Görüş boyutu
  const dmA1 = await A.evaluate(() => AgSunucu.dmermiIstatistik());
  const dmB1 = await B.evaluate(() => AgSunucu.dmermiIstatistik());

  // 2) Bölüm 1'de 6 sn atıcı yok
  await uyu(6000);
  const aticiA2 = await A.evaluate(() => game.ghosts.filter(g => g.sunucu && g.isShooter).length);
  const aticiB2 = await B.evaluate(() => game.ghosts.filter(g => g.sunucu && g.isShooter).length);
  const dmA2 = await A.evaluate(() => AgSunucu.dmermiIstatistik());
  const dmB2 = await B.evaluate(() => AgSunucu.dmermiIstatistik());

  // 3) Bölüm 5 -> atıcılar
  await A.evaluate(() => { game.level = 5; });
  await waitFor(A, () => game.ghosts.some(g => g.sunucu && g.isShooter), 25000, 'A atici');
  await waitFor(B, () => game.ghosts.some(g => g.sunucu && g.isShooter), 25000, 'B atici');
  const aticiSkA = await A.evaluate(() => game.ghosts.filter(g => g.sunucu && g.isShooter).map(g => g.sk));
  const aticiSkB = await B.evaluate(() => game.ghosts.filter(g => g.sunucu && g.isShooter).map(g => g.sk));
  const aticiOrtak = aticiSkA.filter(k => aticiSkB.indexOf(k) >= 0);

  // 4) Kurucuda yerel üretim yok
  const yerelHayaletA = await A.evaluate(() => game.ghosts.filter(g => !g.sunucu).length);
  const yerelMermiA = await A.evaluate(() => game.enemyProjectiles.filter(m => !m.sunucu).length);

  // 5) Oyuncuları görünür yap, atıcı yakınına ışınla
  await A.evaluate(() => {
    game.player.invisibleUntil = 0;
    const s = game.ghosts.find(g => g.sunucu && g.isShooter);
    if (s) { game.player.x = s.x + 300; game.player.y = s.y; }
  });
  await B.evaluate(() => {
    game.player.invisibleUntil = 0;
    const s = game.ghosts.find(g => g.sunucu && g.isShooter);
    if (s) { game.player.x = s.x + 300; game.player.y = s.y; }
  });
  // SRV12: atıcı türleri karıştığı için (bölüm 5: düz, parabol, büyü) gelen yoksa başka bir atıcının yanına yeniden ışınlanır
  for (let deneme = 0; deneme < 3; deneme++) {
    const tamam = await waitFor(A, () => AgSunucu.dmermiIstatistik().gelen > 0, 8000, 'A gelen');
    const tamamB = await waitFor(B, () => AgSunucu.dmermiIstatistik().gelen > 0, 4000, 'B gelen');
    if (tamam && tamamB) break;
    for (const sayfa of [A, B]) await sayfa.evaluate((d) => {
      const at = game.ghosts.filter(g => g.sunucu && g.isShooter);
      const s = at[(d + 1) % Math.max(1, at.length)];
      if (s) { game.player.x = s.x + 300; game.player.y = s.y; }
    }, deneme);
  }
  const dmA5 = await A.evaluate(() => AgSunucu.dmermiIstatistik());
  const dmB5 = await B.evaluate(() => AgSunucu.dmermiIstatistik());
  const mermiOrtak = dmA5.kimlikler.filter(k => dmB5.kimlikler.indexOf(k) >= 0);

  // 6) B'de mermi ilerliyor
  let mermiHareket = 0;
  // SRV12: türler karışık geldiği için düz (tur 0) bir sunucu mermisi seçilir
  // SRV12: dinamit (tur 5) yere konunca durur; öteki türler (düz, parabol, büyü, top) uçar
  const ucanB = await waitFor(B, () => { const m = game.enemyProjectiles.find(x => x.sunucu && x.tur !== 5); return m ? { sk: m.sk } : null; }, 15000, 'B ucan mermi');
  const mermiSk = ucanB ? ucanB.sk : null;
  if (mermiSk !== null) {
    const p1 = await B.evaluate((sk) => {
      const m = game.enemyProjectiles.find(x => x.sunucu && x.sk === sk);
      return m ? { x: m.x, y: m.y } : null;
    }, mermiSk);
    await uyu(300);
    const p2 = await B.evaluate((sk) => {
      const m = game.enemyProjectiles.find(x => x.sunucu && x.sk === sk);
      return m ? { x: m.x, y: m.y } : null;
    }, mermiSk);
    if (p1 && p2) mermiHareket = Math.hypot(p2.x - p1.x, p2.y - p1.y);
  }

  // 7) Hasar yalnız sunucu olayıyla
  await B.evaluate(() => { game.player.invuln = 0; window.__hasar = 0; window.__olay = []; });
  const hasarArtti = await waitFor(B, () => window.__hasar > 0, 15000, 'B hasar');
  const olayTur2 = await B.evaluate(() => window.__olay.some(o => o.tur === 2 && o.a === AgSunucu.kimlik));
  await B.evaluate(() => { window.__yut2 = true; window.__hasar = 0; });
  await uyu(5000);
  const hasarYutulmus = await B.evaluate(() => window.__hasar);
  await B.evaluate(() => { window.__yut2 = false; });

  // 8) Vurulan mermi (SRV12: A'da vurulabilir bir sunucu mermisi görünene dek beklenir)
  await waitFor(A, () => game.enemyProjectiles.some(x => x.sunucu && x.tur !== 5), 15000, 'A mermi');
  const vurSk = await A.evaluate(() => {
    const m = game.enemyProjectiles.find(x => x.sunucu && x.tur !== 5);
    if (!m) return null;
    const sk = m.sk;
    AgSunucu.dmermiVur(m);
    const i = game.enemyProjectiles.indexOf(m);
    if (i >= 0) game.enemyProjectiles.splice(i, 1);
    return sk;
  });
  let vurulmusB = true;
  if (vurSk !== null) {
    await uyu(1500);
    vurulmusB = await B.evaluate((sk) => !game.enemyProjectiles.some(x => x.sunucu && x.sk === sk), vurSk);
  }

  // 9) Bölüm 1 -> mermi 0
  await A.evaluate(() => { game.level = 1; });
  await waitFor(A, () => AgSunucu.dmermiIstatistik().sayi === 0, 3000, 'A mermi 0');
  await waitFor(B, () => AgSunucu.dmermiIstatistik().sayi === 0, 3000, 'B mermi 0');
  const dmA9 = await A.evaluate(() => AgSunucu.dmermiIstatistik());
  const dmB9 = await B.evaluate(() => AgSunucu.dmermiIstatistik());

  // 10) Bant
  await A.evaluate(() => { game.level = 5; });
  await waitFor(A, () => game.ghosts.some(g => g.sunucu && g.isShooter), 25000, 'A atici bant');
  await uyu(1000);
  const [statA1, statB1] = await Promise.all([
    A.evaluate(() => AgSunucu.istatistikAl()),
    B.evaluate(() => AgSunucu.istatistikAl())
  ]);
  await uyu(10000);
  const [statA2, statB2] = await Promise.all([
    A.evaluate(() => AgSunucu.istatistikAl()),
    B.evaluate(() => AgSunucu.istatistikAl())
  ]);
  const bantA = (statA2.alinanBayt - statA1.alinanBayt) / 10;
  const bantB = (statB2.alinanBayt - statB1.alinanBayt) / 10;

  // 11) Sunucu öldür
  try { sp.kill(); } catch {}
  await uyu(3000);
  const kalanMermiA = await A.evaluate(() => game.enemyProjectiles.filter(m => m.sunucu).length);
  const kalanMermiB = await B.evaluate(() => game.enemyProjectiles.filter(m => m.sunucu).length);
  const kalanHayaletA = await A.evaluate(() => game.ghosts.filter(g => g.sunucu).length);
  const kalanHayaletB = await B.evaluate(() => game.ghosts.filter(g => g.sunucu).length);

  // SINAMALAR
  sina('1: iki sayfa bagli, gorus 844x390', () => {
    if (!baglantiA || !baglantiB) throw new Error('baglanti yok');
    if (dmA1.gorusW !== 844 || dmA1.gorusH !== 390) throw new Error('A gorus ' + dmA1.gorusW + 'x' + dmA1.gorusH);
    if (dmB1.gorusW !== 844 || dmB1.gorusH !== 390) throw new Error('B gorus ' + dmB1.gorusW + 'x' + dmB1.gorusH);
  });
  sina('2: bolum 1 atici yok gelen 0', () => {
    if (aticiA2 !== 0 || aticiB2 !== 0) throw new Error('atici var A:' + aticiA2 + ' B:' + aticiB2);
    if (dmA2.gelen !== 0 || dmB2.gelen !== 0) throw new Error('gelen ' + dmA2.gelen + '/' + dmB2.gelen);
  });
  sina('3: bolum 5 atici ve ortak sk', () => {
    if (aticiSkA.length < 1 || aticiSkB.length < 1) throw new Error('atici yok');
    if (aticiOrtak.length < 1) throw new Error('ortak sk yok');
  });
  sina('4: kurucuda yerel uretim yok', () => {
    if (yerelHayaletA !== 0) throw new Error('yerel hayalet ' + yerelHayaletA);
    if (yerelMermiA !== 0) throw new Error('yerel mermi ' + yerelMermiA);
  });
  sina('5: gelen mermi ve ortak sk', () => {
    if (dmA5.gelen <= 0 || dmB5.gelen <= 0) throw new Error('gelen ' + dmA5.gelen + '/' + dmB5.gelen);
    if (mermiOrtak.length < 1) throw new Error('ortak sk yok');
  });
  sina('6: mermi ilerliyor >=40px', () => { if (mermiHareket < 40) throw new Error('hareket ' + mermiHareket.toFixed(1)); });
  sina('7: hasar sunucu olayiyla', () => {
    if (!hasarArtti) throw new Error('hasar artmadi');
    if (!olayTur2) throw new Error('tur 2 yok');
    if (hasarYutulmus !== 0) throw new Error('yutulan hasar ' + hasarYutulmus);
  });
  sina('8: vurulan mermi B de yok', () => {
    if (vurSk === null) throw new Error('mermi yok');
    if (!vurulmusB) throw new Error('B de hala var');
  });
  sina('9: bolum 1 mermi 0', () => {
    if (dmA9.sayi !== 0 || dmB9.sayi !== 0) throw new Error('sayi ' + dmA9.sayi + '/' + dmB9.sayi);
  });
  sina('10: bant <=6KB/sn/oyuncu', () => {
    if (bantA > 6000 || bantB > 6000) throw new Error('bant A:' + bantA.toFixed(0) + ' B:' + bantB.toFixed(0));
  });
  bilgi.push('bant A: ' + bantA.toFixed(0) + ' B/sn, B: ' + bantB.toFixed(0) + ' B/sn');
  sina('11: sunucu olunce temizlik', () => {
    if (kalanMermiA !== 0 || kalanMermiB !== 0) throw new Error('mermi A:' + kalanMermiA + ' B:' + kalanMermiB);
    if (kalanHayaletA !== 0 || kalanHayaletB !== 0) throw new Error('hayalet A:' + kalanHayaletA + ' B:' + kalanHayaletB);
    if (sayfaHatalari.length) throw new Error(sayfaHatalari[0]);
  });

} catch (e) {
  basarisiz++;
  sonuclar.push('✗ BEKLENMEYEN HATA: ' + String(e && e.message).split('\n')[0]);
} finally {
  for (const s of sonuclar) console.log(s);
  console.log('ÖLÇÜMLER');
  for (const s of bilgi) console.log('  ' + s);
  const gecen = sonuclar.filter((s) => s.startsWith('✓')).length;
  console.log(`SRV11: ${gecen}/${sonuclar.length} geçti`);
  try { if (b) await b.close(); } catch {}
  try { if (statik) statik.close(); } catch {}
  try { if (sp) sp.kill(); } catch {}
  process.exit(basarisiz ? 1 : 0);
}
