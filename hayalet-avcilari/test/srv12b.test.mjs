// Hayalet Avcıları SRV12b (S3b): sunucu düzeninde atış türleri tarayıcıda — oda sunucusu (node) + iki sekme; parabol, büyü,
// top, dinamit sunucudan gelir, istemci çizer, hasar kararı sunucuda. Sınamayı EVREN yazdı (srv11 kalıbı), Claude yerleştirdi.
// Çalıştırma: node test/srv12b.test.mjs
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

  await oyunKur(A, 'a', 'host', 'b', 'SRV12ODA');
  await oyunKur(B, 'b', 'client', 'a', 'SRV12ODA');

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
      window.__boom = 0;
      const eskiPush = game.effects.push;
      game.effects.push = function (ef) {
        if (ef && ef.type === 'boom') window.__boom++;
        return eskiPush.apply(this, arguments);
      };
      game.player.invisibleUntil = performance.now() + 1e9;
    });
  }

  // 1) Bağlantı
  const baglantiA = await waitFor(A, () => AgSunucu.istatistikAl().etkin && AgSunucu.hayaletIstatistik().etkin, 20000, 'A baglanti');
  const baglantiB = await waitFor(B, () => AgSunucu.istatistikAl().etkin && AgSunucu.hayaletIstatistik().etkin, 20000, 'B baglanti');

  // 2) Bölüm 9, iki oyuncu görünür ve ortada; tür başına gelen > 0
  await A.evaluate(() => {
    game.level = 9;
    game.player.invisibleUntil = 0;
    game.player.invuln = 1e9;
    game.player.x = 400; game.player.y = 200;
  });
  await B.evaluate(() => {
    game.level = 9;
    game.player.invisibleUntil = 0;
    game.player.invuln = 1e9;
    game.player.x = 400; game.player.y = 200;
  });

  const turKumA = { 2: new Set(), 3: new Set(), 4: new Set(), 5: new Set() };
  const turKumB = { 2: new Set(), 3: new Set(), 4: new Set(), 5: new Set() };
  const baslangic2 = Date.now();
  let sure2 = 0;
  let tumTurVar = false;
  while (Date.now() - baslangic2 < 120000) {
    const [dA, dB] = await Promise.all([
      A.evaluate(() => AgSunucu.dmermiIstatistik()),
      B.evaluate(() => AgSunucu.dmermiIstatistik())
    ]);
    for (const t of [2, 3, 4, 5]) {
      if (dA.gelenTur[t] > 0) turKumA[t].add(t);
      if (dB.gelenTur[t] > 0) turKumB[t].add(t);
    }
    const hepsi = [2, 3, 4, 5].every((t) => dA.gelenTur[t] > 0 && dB.gelenTur[t] > 0);
    if (hepsi) { tumTurVar = true; sure2 = Date.now() - baslangic2; break; }
    await uyu(2000);
  }
  if (!tumTurVar) sure2 = Date.now() - baslangic2;
  bilgi.push('madde 2 süre: ' + sure2 + ' ms');

  // 3) tür başına iki sayfada ortak sk
  const skKumA = { 2: new Set(), 3: new Set(), 4: new Set(), 5: new Set() };
  const skKumB = { 2: new Set(), 3: new Set(), 4: new Set(), 5: new Set() };
  const baslangic3 = Date.now();
  while (Date.now() - baslangic3 < 30000) {
    const [mA, mB] = await Promise.all([
      A.evaluate(() => game.enemyProjectiles.filter((m) => m.sunucu && m.tur).map((m) => ({ sk: m.sk, tur: m.tur }))),
      B.evaluate(() => game.enemyProjectiles.filter((m) => m.sunucu && m.tur).map((m) => ({ sk: m.sk, tur: m.tur })))
    ]);
    for (const m of mA) if (skKumA[m.tur]) skKumA[m.tur].add(m.sk);
    for (const m of mB) if (skKumB[m.tur]) skKumB[m.tur].add(m.sk);
    const hepsi = [2, 3, 4, 5].every((t) => {
      for (const sk of skKumA[t]) if (skKumB[t].has(sk)) return true;
      return false;
    });
    if (hepsi) break;
    await uyu(500);
  }
  const ortakTur = {};
  for (const t of [2, 3, 4, 5]) {
    ortakTur[t] = 0;
    for (const sk of skKumA[t]) if (skKumB[t].has(sk)) { ortakTur[t] = 1; break; }
  }

  // 4) parabol: _tx, _ty sonlu, T === 1.25, _pf artıyor
  let parabolOk = false;
  let parabolPfArtti = false;
  const baslangic4 = Date.now();
  while (Date.now() - baslangic4 < 30000) {
    const m = await B.evaluate(() => {
      const x = game.enemyProjectiles.find((q) => q.sunucu && q.tur === 2);
      return x ? { sk: x.sk, _tx: x._tx, _ty: x._ty, T: x.T, _pf: x._pf } : null;
    });
    if (m && Number.isFinite(m._tx) && Number.isFinite(m._ty) && m.T === 1.25) {
      parabolOk = true;
      await uyu(300);
      const m2 = await B.evaluate((sk) => {
        const x = game.enemyProjectiles.find((q) => q.sunucu && q.sk === sk);
        return x ? { _pf: x._pf } : null;
      }, m.sk);
      if (m2 && m2._pf > m._pf) parabolPfArtti = true;
      break;
    }
    await uyu(300);
  }

  // 5) büyü ya da top: aynı sk konumu 300 ms'de >= 15 px (HIZ1: büyü 83 px/sn)
  let hareketOk = false;
  const baslangic5 = Date.now();
  while (Date.now() - baslangic5 < 30000) {
    const m = await B.evaluate(() => {
      const x = game.enemyProjectiles.find((q) => q.sunucu && (q.tur === 3 || q.tur === 4));
      return x ? { sk: x.sk, x: x.x, y: x.y } : null;
    });
    if (m) {
      await uyu(300);
      const m2 = await B.evaluate((sk) => {
        const x = game.enemyProjectiles.find((q) => q.sunucu && q.sk === sk);
        return x ? { x: x.x, y: x.y } : null;
      }, m.sk);
      if (m2) {
        const d = Math.hypot(m2.x - m.x, m2.y - m.y);
        if (d >= 15) { hareketOk = true; break; }
      }
    }
    await uyu(300);
  }

  // 6) dinamit: _fr artıyor; sk düştüğünde boom
  let dinamitFrArtti = false;
  let dinamitBoom = false;
  const baslangic6 = Date.now();
  while (Date.now() - baslangic6 < 60000) {
    const m = await B.evaluate(() => {
      const x = game.enemyProjectiles.find((q) => q.sunucu && q.tur === 5);
      return x ? { sk: x.sk, _fr: x._fr } : null;
    });
    if (m) {
      await uyu(300);
      const m2 = await B.evaluate((sk) => {
        const x = game.enemyProjectiles.find((q) => q.sunucu && q.sk === sk);
        return x ? { _fr: x._fr } : null;
      }, m.sk);
      if (m2 && m2._fr > m._fr) dinamitFrArtti = true;
      const boomOnce = await B.evaluate(() => window.__boom);
      const dustu = await waitFor(B, (sk) => !game.enemyProjectiles.some((q) => q.sunucu && q.sk === sk), 5000, 'dinamit dustu', m.sk);
      if (dustu) {
        await uyu(300);
        const boomSonra = await B.evaluate(() => window.__boom);
        if (boomSonra > boomOnce) dinamitBoom = true;
      }
      if (dinamitFrArtti && dinamitBoom) break;
    }
    await uyu(300);
  }

  // 7) hasar yalnız sunucudan
  await B.evaluate(() => { game.player.invuln = 0; window.__hasar = 0; window.__olay = []; });
  const hasarArtti = await waitFor(B, () => window.__hasar > 0, 20000, 'B hasar');
  const hasarTut = await B.evaluate(() => {
    const sayac = window.__hasar;
    const olaylar = window.__olay.filter((o) => o.tur === 2 && o.a === AgSunucu.kimlik).length;
    return { sayac, olaylar };
  });
  await B.evaluate(() => { window.__yut2 = true; window.__hasar = 0; });
  await uyu(8000);
  const hasarYutulmus = await B.evaluate(() => window.__hasar);
  await B.evaluate(() => { window.__yut2 = false; });

  // 8) top vuruşu
  let topSk = null;
  const baslangic8 = Date.now();
  while (Date.now() - baslangic8 < 60000) {
    const m = await A.evaluate(() => {
      const x = game.enemyProjectiles.find((q) => q.sunucu && q.tur === 4 && q.hp >= 2); // SRV12 (Claude): henüz vurulmamış top
      return x ? { sk: x.sk } : null;
    });
    if (m) { topSk = m.sk; break; }
    await uyu(500);
  }
  let topTuket1 = null;
  let topHpA = null;
  let topHpB = null;
  let topTuket2 = null;
  let topSilindiB = false;
  if (topSk !== null) {
    const r1 = await A.evaluate((sk) => {
      const x = game.enemyProjectiles.find((q) => q.sunucu && q.sk === sk);
      if (!x) return null;
      const r = atisOyuncuMermisi(x, {});
      return { r, hp: x.hp };
    }, topSk);
    if (r1) { topTuket1 = r1.r; topHpA = r1.hp; }
    // SRV12 (Claude): B'deki can, sunucunun güncellemesi gelince 1'e iner; ilk okumada eski değer (2) olabilir
    topHpB = await waitFor(B, (sk) => {
      const x = game.enemyProjectiles.find((q) => q.sunucu && q.sk === sk);
      return x && x.hp === 1 ? 1 : null;
    }, 3000, 'top hp B', topSk);
    if (topHpB === null) topHpB = await B.evaluate((sk) => { const x = game.enemyProjectiles.find((q) => q.sunucu && q.sk === sk); return x ? x.hp : 'yok'; }, topSk);
    topTuket2 = await A.evaluate((sk) => {
      const x = game.enemyProjectiles.find((q) => q.sunucu && q.sk === sk);
      if (!x) return null;
      return atisOyuncuMermisi(x, {});
    }, topSk);
    await A.evaluate((sk) => {
      const x = game.enemyProjectiles.find((q) => q.sunucu && q.sk === sk);
      if (!x) return;
      mermiBitti(x);
      const i = game.enemyProjectiles.indexOf(x);
      if (i >= 0) game.enemyProjectiles.splice(i, 1);
    }, topSk);
    topSilindiB = await waitFor(B, (sk) => !game.enemyProjectiles.some((q) => q.sunucu && q.sk === sk), 1500, 'top silindi B', topSk);
  }

  // 9) dinamit erken
  let dinSk = null;
  const baslangic9 = Date.now();
  while (Date.now() - baslangic9 < 60000) {
    const m = await A.evaluate(() => {
      const x = game.enemyProjectiles.find((q) => q.sunucu && q.tur === 5);
      return x ? { sk: x.sk } : null;
    });
    if (m) { dinSk = m.sk; break; }
    await uyu(500);
  }
  let dinTuket = null;
  let dinYokA = false;
  let dinYokB = false;
  if (dinSk !== null) {
    dinTuket = await A.evaluate((sk) => {
      const x = game.enemyProjectiles.find((q) => q.sunucu && q.sk === sk);
      if (!x) return null;
      return atisOyuncuMermisi(x, {});
    }, dinSk);
    dinYokA = await waitFor(A, (sk) => !game.enemyProjectiles.some((q) => q.sunucu && q.sk === sk), 1500, 'din yok A', dinSk);
    dinYokB = await waitFor(B, (sk) => !game.enemyProjectiles.some((q) => q.sunucu && q.sk === sk), 1500, 'din yok B', dinSk);
  }

  // 10) kurucuda yerel üretim yok
  const yerelMermiA = await A.evaluate(() => game.enemyProjectiles.filter((m) => !m.sunucu).length);

  // 11) bölüm 1 -> mermi 0
  await A.evaluate(() => { game.level = 1; });
  const dmA11 = await waitFor(A, () => AgSunucu.dmermiIstatistik().sayi === 0, 3000, 'A mermi 0');
  const dmB11 = await waitFor(B, () => AgSunucu.dmermiIstatistik().sayi === 0, 3000, 'B mermi 0');

  // 12) bant
  await A.evaluate(() => { game.level = 9; });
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

  // 13) sunucu öldür
  try { sp.kill(); } catch {}
  await uyu(3000);
  const kalanMermiA = await A.evaluate(() => game.enemyProjectiles.filter((m) => m.sunucu).length);
  const kalanMermiB = await B.evaluate(() => game.enemyProjectiles.filter((m) => m.sunucu).length);
  const kalanHayaletA = await A.evaluate(() => game.ghosts.filter((g) => g.sunucu).length);
  const kalanHayaletB = await B.evaluate(() => game.ghosts.filter((g) => g.sunucu).length);

  // SINAMALAR
  sina('1: iki sayfa bagli, hayaletIstatistik etkin', () => {
    if (!baglantiA || !baglantiB) throw new Error('baglanti yok');
  });
  sina('2: bolum 9 tum turler iki sayfada gelen > 0', () => {
    if (!tumTurVar) throw new Error('sure ' + sure2 + ' ms');
  });
  sina('3: tur basina iki sayfada ortak sk', () => {
    for (const t of [2, 3, 4, 5]) if (!ortakTur[t]) throw new Error('tur ' + t + ' ortak yok');
  });
  sina('4: parabol _tx/_ty sonlu, T=1.25, _pf artiyor', () => {
    if (!parabolOk) throw new Error('parabol yok');
    if (!parabolPfArtti) throw new Error('_pf artmadi');
  });
  sina('5: buyu/top 300ms >= 15px', () => { if (!hareketOk) throw new Error('hareket yok'); });
  sina('6: dinamit _fr artiyor ve boom', () => {
    if (!dinamitFrArtti) throw new Error('_fr artmadi');
    if (!dinamitBoom) throw new Error('boom yok');
  });
  sina('7: hasar sunucu olayiyla, yutulunca artmaz', () => {
    if (!hasarArtti) throw new Error('hasar artmadi');
    if (hasarTut.sayac > hasarTut.olaylar) throw new Error('sayac ' + hasarTut.sayac + ' > olay ' + hasarTut.olaylar);
    if (hasarTut.olaylar < 1) throw new Error('tur 2 olay yok');
    if (hasarYutulmus !== 0) throw new Error('yutulan hasar ' + hasarYutulmus);
  });
  sina('8: top vurusu tuket, hp=1, ikinci false, silinince B de yok', () => {
    if (topSk === null) throw new Error('top yok');
    if (topTuket1 !== 'tuket') throw new Error('ilk ' + topTuket1);
    if (topHpA !== 1) throw new Error('hpA ' + topHpA);
    if (topHpB !== 1) throw new Error('hpB ' + topHpB);
    if (topTuket2 !== false) throw new Error('ikinci ' + topTuket2);
    if (!topSilindiB) throw new Error('B de hala var');
  });
  sina('9: dinamit erken tuket, iki sayfada yok', () => {
    if (dinSk === null) throw new Error('dinamit yok');
    if (dinTuket !== 'tuket') throw new Error('tuket ' + dinTuket);
    if (!dinYokA) throw new Error('A de hala var');
    if (!dinYokB) throw new Error('B de hala var');
  });
  sina('10: kurucuda yerel mermi yok', () => {
    if (yerelMermiA !== 0) throw new Error('yerel mermi ' + yerelMermiA);
  });
  sina('11: bolum 1 mermi 0', () => {
    if (dmA11 === null || dmB11 === null) throw new Error('sayi sifira inmedi');
  });
  sina('12: bant <=6KB/sn/oyuncu', () => {
    if (bantA > 6000 || bantB > 6000) throw new Error('bant A:' + bantA.toFixed(0) + ' B:' + bantB.toFixed(0));
  });
  bilgi.push('bant A: ' + bantA.toFixed(0) + ' B/sn, B: ' + bantB.toFixed(0) + ' B/sn');
  sina('13: sunucu olunce temizlik', () => {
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
  console.log(`SRV12B: ${gecen}/${sonuclar.length} geçti`);
  try { if (b) await b.close(); } catch {}
  try { if (statik) statik.close(); } catch {}
  try { if (sp) sp.kill(); } catch {}
  process.exit(basarisiz ? 1 : 0);
}
