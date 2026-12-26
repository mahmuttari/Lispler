// DRE2: durum yazımı (rooms/<oda>/state) geçici ya da kural dışı bir nedenle düşünce yolculuk / sandık / ald alanları odada kalıcı
// kapanmaz. Şikâyet (20 Ara 2026): "Dere kayboluyor." Eskiden her başarısız yazım _sdYok, _yjYok, _aldYok bayraklarını açıyor,
// yolculukAcik() kurucuda false oluyor, dere ve köprüler sayfa yenilenene dek gidiyordu.
// Emülatör gerekmez: rtdb.patch yerine kuralı taklit eden sahte yazıcı konur. Çalıştırma: node test/dre2.test.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4' };
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const sonuclar = [];
function sina(ad, fn) { try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); } }
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
const hatalar = [];
try {
  const p = await b.newPage({ viewport: { width: 844, height: 390 } });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(`http://127.0.0.1:${sunucu.address().port}/index.html`, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof durumuGonder === 'function');
  await p.evaluate(() => {
    window.submitOnlineScore = () => {};
    // kural: verilen sahte yazıcıyla bir durum yazımı dener; bayrakları ve yazım dökümünü döndürür
    window.__dene = async (kural, hazirla) => {
      if (game.running) endGame(false);
      online.mode = null; startGame(); game.paused = true; game.spawnTimer = 1e9;
      online.mode = 'host'; online.roomId = 'DRE2XX'; online.uid = 'u1'; online.cachedRoom = { hostUid: 'u1', yj: 1, sv: 4 };
      online._yjYok = false; online._sdYok = false; online._sdNadirYok = false; online._aldYok = false; online._elYok = false; online._bsYok = false;
      game._alindi = [1, 2];
      if (hazirla) hazirla();
      const eski = rtdb.patch, yazim = [];
      rtdb.patch = async (yol, g) => {
        if (!yol.endsWith('/state')) return g;
        const s = kural(g, yazim.length);
        yazim.push({ kp: 'kp' in g, sd: 'sd' in g ? g.sd : null, ald: !!g.ald, oldu: s === true });
        if (s === true) return g;
        online.lastError = s; return null;
      };
      let yolOnce = yolculukAcik();
      try { await durumuGonder(); } finally { rtdb.patch = eski; }
      const r = { yj: !!online._yjYok, sd: !!online._sdYok, sdNadir: !!online._sdNadirYok, ald: !!online._aldYok, el: !!online._elYok, yolOnce, yolSonra: yolculukAcik(), yazim };
      online.mode = null; online.roomId = null;
      return r;
    };
  });
  const IZIN = 'PERMISSION_DENIED: Permission denied';

  // 1) Bağlantı hatası: yedekler denenmez, hiçbir bayrak açılmaz, dere yerinde
  const ag = await p.evaluate(() => __dene(() => 'Error: network timeout'));
  console.log('ağ', JSON.stringify(ag));
  sina('bağlantı hatasında bayrak açılmaz, yolculuk (dere) açık kalır', () => {
    assert.equal(ag.yolOnce, true); assert.equal(ag.yolSonra, true);
    assert.deepEqual([ag.yj, ag.sd, ag.sdNadir, ag.ald, ag.el], [false, false, false, false, false]);
    assert.ok(ag.yazim.every((y) => y.kp), 'yolculuk alanları gövdeden çıkarıldı');
  });

  // 2) Geçici kural reddi (ilk yazım reddedilir, sonrakiler geçer: kurucu devri yarışı, oturum yenilenmesi): bayrak açılmaz
  const gecici = await p.evaluate((IZIN) => __dene((g, n) => (n === 0 ? IZIN : true)), IZIN);
  console.log('geçici', JSON.stringify(gecici));
  sina('geçici kural reddinde bayrak açılmaz, yolculuk (dere) açık kalır', () => {
    assert.equal(gecici.yolSonra, true);
    assert.deepEqual([gecici.yj, gecici.sd, gecici.sdNadir, gecici.ald], [false, false, false, false]);
  });

  // 3) Her yazım reddediliyor (oda kapanmış, yetki yok): bayrak açılmaz
  const hep = await p.evaluate((IZIN) => __dene(() => IZIN), IZIN);
  sina('her yazım reddedilirse bayrak açılmaz (alanların suçu değil)', () => {
    assert.equal(hep.yolSonra, true);
    assert.deepEqual([hep.yj, hep.sd, hep.sdNadir, hep.ald], [false, false, false, false]);
  });

  // 4) Kural yolculuk alanlarını gerçekten bilmiyor (alanlı her yazım reddedilir, alansız geçer): yalnız yolculuk kapanır
  const eskiKural = await p.evaluate((IZIN) => __dene((g) => ('kp' in g ? IZIN : true)), IZIN);
  console.log('eski kural', JSON.stringify(eskiKural));
  sina('kural yolculuk alanlarını gerçekten bilmiyorsa (eski kural) yolculuk kapanır: eski davranış korunur', () => {
    assert.equal(eskiKural.yj, true); assert.equal(eskiKural.yolSonra, false);
    assert.equal(eskiKural.ald, false, 'ald gereksiz kapandı');
    assert.ok(eskiKural.yazim.some((y) => y.oldu && !y.kp), 'alansız yazım geçmedi');
  });

  sina('sayfa hatası yok', () => { assert.deepEqual(hatalar, []); });
} finally { await b.close(); sunucu.close(); }
console.log(sonuclar.join('\n'));
if (sonuclar.some((s) => s.startsWith('✗'))) process.exit(1);
