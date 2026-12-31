// Hayalet Avcıları — AYR1: ayrılan oyuncular sıralamada kalır, geri dönüş ve birincilik ödülü.
// Çalıştırma: node test/ayr1.test.mjs   (PLAYWRIGHT_MODULE ve CHROMIUM ortam değişkenleri)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const WWW = path.join(KOK, 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);

const TUR = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.webp': 'image/webp',
  '.m4a': 'audio/mp4',
  '.glb': 'model/gltf-binary',
};

const sonuclar = [];
async function sina(ad, fn) {
  try {
    await fn();
    sonuclar.push(`✓ ${ad}`);
  } catch (e) {
    sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`);
  }
}

const sunucu = http.createServer((req, res) => {
  let u = decodeURIComponent(req.url.split('?')[0]);
  if (u === '/') u = '/index.html';
  const dosya = path.join(WWW, u);
  if (!dosya.startsWith(WWW)) {
    res.writeHead(403);
    res.end();
    return;
  }
  fs.readFile(dosya, (e, d) => {
    if (e) {
      res.writeHead(404);
      res.end();
      return;
    }
    res.writeHead(200, { 'Content-Type': TUR[path.extname(dosya)] || 'application/octet-stream' });
    res.end(d);
  });
});
await new Promise((r) => sunucu.listen(0, '127.0.0.1', r));
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;

const b = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined });
const hatalar = [];

async function sayfaAc() {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => hatalar.push(e.stack || e.message));
  await p.addInitScript(() => {
    localStorage.setItem('hayaletAvcilariDil', 'tr');
    localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick|workers\.dev|oyundar\.net/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(
    () => typeof birincilikOdulu === 'function' && typeof turSiralamasi === 'function' && typeof geriDonusDenetle === 'function',
    { timeout: 20000 }
  );
  return p;
}

const p = await sayfaAc();

async function temizle() {
  await p.evaluate(() => {
    try {
      online.roomId = null;
      online.uid = null;
      online.mode = null;
      online.geriDonusAv = null;
      online.isHost = false;
      online.ortadanKatildi = false;
    } catch (_) {}
    try {
      game.running = false;
      game.totalCaught = 0;
    } catch (_) {}
    try {
      save.playerName = '';
      save.birincilik = { gun: '', adet: 0, odalar: [] };
      save.para = 0;
    } catch (_) {}
    try {
      localStorage.removeItem('hayaletAvcilariSonOda');
    } catch (_) {}
    const btn = document.getElementById('geri-don-btn');
    if (btn) {
      btn.style.display = 'none';
      delete btn.dataset.oda;
    }
    const kutu = document.getElementById('tur-siralama');
    if (kutu) kutu.style.display = 'none';
    const liste = document.getElementById('tur-siralama-liste');
    if (liste) liste.innerHTML = '';
  });
}

await sina('a) turSiralamasi ayrılan oyuncuyu sıralamada tutar', async () => {
  await temizle();
  await p.evaluate(() => {
    const ayrilanlar = {
      u3: { name: 'Giden', av: 9, t: 1 },
      u2: { name: 'Aynı', av: 1, t: 1 },
    };
    const oyuncular = {
      u1: { name: 'Ben', av: 6 },
      u2: { name: 'İki', av: 4 },
    };
    const s = turSiralamasi(oyuncular, 'u1', 6, 'Ben', ayrilanlar);
    if (s.length !== 3) throw new Error(`satır sayısı ${s.length}`);
    const u3 = s.find((x) => x.uid === 'u3');
    if (!u3 || u3.ayrildi !== true || u3.sira !== 1) throw new Error('u3 hatalı');
    const u2ler = s.filter((x) => x.uid === 'u2');
    if (u2ler.length !== 1) throw new Error('u2 yinelenmiş');
    if (u2ler[0].av !== 4 || u2ler[0].ayrildi) throw new Error('u2 hatalı');
    const ben = s.find((x) => x.ben);
    if (!ben || ben.sira !== 2) throw new Error('ben hatalı');
  });
});

await sina('b) turSiralamasiniGoster ayrıldı etiketini gösterir', async () => {
  await temizle();
  await p.evaluate(() => {
    const ayrilanlar = {
      u3: { name: 'Giden', av: 9, t: 1 },
      u2: { name: 'Aynı', av: 1, t: 1 },
    };
    const oyuncular = {
      u1: { name: 'Ben', av: 6 },
      u2: { name: 'İki', av: 4 },
    };
    const s = turSiralamasi(oyuncular, 'u1', 6, 'Ben', ayrilanlar);
    turSiralamasiniGoster(s);
    const kutu = document.getElementById('tur-siralama');
    if (kutu.style.display === 'none') throw new Error('kutu gizli');
    const ayr = document.querySelectorAll('#tur-siralama-liste span.ts-ayr');
    if (ayr.length !== 1) throw new Error(`ayr span ${ayr.length}`);
    if (!ayr[0].textContent.includes('(ayrıldı)')) throw new Error(`metin ${ayr[0].textContent}`);
  });
});

await sina('c) birincilikOdulu koşulları ve günlük/oda sınırı', async () => {
  await temizle();
  await p.evaluate(() => {
    const satir = (benAv, oteki) =>
      turSiralamasi({ u1: { name: 'A', av: benAv }, u2: { name: 'B', av: oteki } }, 'u1', benAv, 'A');
    const gun = '2026-12-11';

    const r1 = birincilikOdulu(satir(6, 3), 'ABCDEF', undefined, gun);
    if (!r1.ver) throw new Error('1 ver false');
    if (JSON.stringify(r1.kayit) !== JSON.stringify({ gun, adet: 1, odalar: ['ABCDEF'] })) {
      throw new Error(`1 kayit ${JSON.stringify(r1.kayit)}`);
    }

    const r2 = birincilikOdulu(satir(6, 3), 'ABCDEF', r1.kayit, gun);
    if (r2.ver) throw new Error('2 ver true');

    const r3 = birincilikOdulu(satir(4, 1), 'ABCDEF', undefined, gun);
    if (r3.ver) throw new Error('3 ver true');

    const yalniz = turSiralamasi({ u1: { name: 'A', av: 9 } }, 'u1', 9, 'A');
    const r4 = birincilikOdulu(yalniz, 'ABCDEF', undefined, gun);
    if (r4.ver) throw new Error('4 ver true');

    const r5 = birincilikOdulu(satir(7, 7), 'ABCDEF', undefined, gun);
    if (!r5.ver) throw new Error('5 ver false');

    let kayit6;
    for (const oda of ['A', 'B', 'C']) {
      const r = birincilikOdulu(satir(6, 3), oda, kayit6, gun);
      if (!r.ver) throw new Error(`6 ${oda} ver false`);
      kayit6 = r.kayit;
    }
    const r6d = birincilikOdulu(satir(6, 3), 'D', kayit6, gun);
    if (r6d.ver) throw new Error('6 4. oda ver true');
    const r6e = birincilikOdulu(satir(6, 3), 'D', kayit6, '2026-12-12');
    if (!r6e.ver || r6e.kayit.adet !== 1) throw new Error('6 ertesi gün hatalı');

    const r7 = birincilikOdulu(satir(5, 9), 'ABCDEF', undefined, gun);
    if (r7.ver) throw new Error('7 ver true');

    const r8a = birincilikOdulu(satir(6, 3), '', undefined, gun);
    if (r8a.ver) throw new Error('8 boş oda ver true');
    const r8b = birincilikOdulu(satir(6, 3), undefined, undefined, gun);
    if (r8b.ver) throw new Error('8 undefined oda ver true');

    let kayit9;
    for (let i = 0; i < 40; i++) {
      const g = `2026-03-${String(i + 1).padStart(2, '0')}`;
      const r = birincilikOdulu(satir(6, 3), `O${i}`, kayit9, g);
      if (!r.ver) throw new Error(`9 ${i} ver false`);
      kayit9 = r.kayit;
    }
    if (kayit9.odalar.length > 30) throw new Error(`9 odalar ${kayit9.odalar.length}`);
  });
});

await sina('d) sonOdaYaz/sonOdaOku/sonOdaSil', async () => {
  await temizle();
  await p.evaluate(() => {
    sonOdaYaz('ABCDEF');
    const o = sonOdaOku();
    if (!o || o.oda !== 'ABCDEF' || typeof o.t !== 'number') throw new Error('okuma hatalı');

    localStorage.setItem('hayaletAvcilariSonOda', JSON.stringify({ oda: 'ABCDEF', t: Date.now() - 11 * 60 * 1000 }));
    if (sonOdaOku() !== null) throw new Error('11 dakika null değil');

    localStorage.setItem('hayaletAvcilariSonOda', JSON.stringify({ oda: 'ABCDE', t: Date.now() }));
    if (sonOdaOku() !== null) throw new Error('5 harfli null değil');

    sonOdaSil();
    if (sonOdaOku() !== null) throw new Error('silme sonrası null değil');
  });
});

await sina('e) ayrilmaKaydi ad ve av sınırları', async () => {
  await temizle();
  await p.evaluate(() => {
    save.playerName = 'x'.repeat(60);
    game.totalCaught = 250000;
    const a = ayrilmaKaydi();
    if (a.name.length !== 50) throw new Error(`name ${a.name.length}`);
    if (a.av !== 100000) throw new Error(`av ${a.av}`);
    if (typeof a.t !== 'number') throw new Error('t sayı değil');

    game.totalCaught = -3;
    const b = ayrilmaKaydi();
    if (b.av !== 0) throw new Error(`negatif av ${b.av}`);
  });
});

await sina('f) geriDonusDenetle oyun sürüyorsa düğmeyi gösterir, lobide temizler', async () => {
  await temizle();
  await p.evaluate(async () => {
    sonOdaYaz('ABCDEF');
    online.roomId = null;
    online.uid = 'u1';
    rtdb.get = async (p) => (p === 'rooms/ABCDEF' ? { status: 'playing' } : null);
    await geriDonusDenetle(false);
    const btn = document.getElementById('geri-don-btn');
    if (btn.style.display === 'none') throw new Error('düğme gizli');
    if (btn.dataset.oda !== 'ABCDEF') throw new Error(`dataset ${btn.dataset.oda}`);

    rtdb.get = async () => ({ status: 'lobby' });
    await geriDonusDenetle(false);
    if (btn.style.display !== 'none') throw new Error('düğme gizlenmedi');
    if (sonOdaOku() !== null) throw new Error('sonOda silinmedi');
  });
});

await sina('g) joinRoom ayrılan avını geri yükler ve ayrilanlar kaydını siler', async () => {
  await temizle();
  await p.evaluate(async () => {
    save.playerName = 'Ben';
    window.onlineKimlik = async () => 'u1';
    try { onlineKimlik = window.onlineKimlik; } catch (_) {}
    window.enterLobby = () => {};
    try { enterLobby = window.enterLobby; } catch (_) {}

    const removePaths = [];
    const putPaths = [];
    const room = {
      name: 'Oda',
      hostUid: 'h1',
      status: 'playing',
      maxPlayers: 5,
      yj: ODA_SURUM,
      players: { h1: { name: 'Kurucu', av: 3 } },
      ayrilanlar: { u1: { name: 'Ben', av: 7, t: 1 } },
    };
    rtdb.get = async (p) => (p === 'rooms/ABCDEF' ? room : null);
    rtdb.put = async (p, body) => { putPaths.push(p); return body; };
    rtdb.patch = async () => true;
    rtdb.remove = async (p) => { removePaths.push(p); return null; };

    online.roomId = null;
    online.geriDonusAv = null;
    await joinRoom('ABCDEF');
    if (online.geriDonusAv !== 7) throw new Error(`geriDonusAv ${online.geriDonusAv}`);
    if (!removePaths.includes('rooms/ABCDEF/ayrilanlar/u1')) throw new Error('ayrilanlar remove yok');

    online.roomId = null;
    online.geriDonusAv = null;
    removePaths.length = 0;
    const room2 = {
      name: 'Oda',
      hostUid: 'h1',
      status: 'playing',
      maxPlayers: 5,
      yj: ODA_SURUM,
      players: { h1: { name: 'Kurucu', av: 3 } },
    };
    rtdb.get = async (p) => (p === 'rooms/ABCDEF' ? room2 : null);
    await joinRoom('ABCDEF');
    if (online.geriDonusAv !== null) throw new Error(`ayrilanlar yokken ${online.geriDonusAv}`);
    if (removePaths.some((x) => x.includes('ayrilanlar'))) throw new Error('gereksiz ayrilanlar remove');
  });
  await temizle();
});

await sina('h) Firebase kurallarında ayrilanlar düğümü ve doğrulamaları var', async () => {
  const adaylar = [
    path.join(WWW, 'firebase/database.rules.json'),
    path.join(KOK, 'firebase/database.rules.json'),
    path.join(KOK, 'www/firebase/database.rules.json'),
  ];
  const kuralYolu = adaylar.find((f) => fs.existsSync(f));
  assert.ok(kuralYolu, 'database.rules.json bulunamadı');
  const kurallar = JSON.parse(fs.readFileSync(kuralYolu, 'utf8'));
  const ayr = kurallar.rules?.rooms?.$roomId?.ayrilanlar;
  assert.ok(ayr, 'rules.rooms.$roomId.ayrilanlar yok');
  assert.ok(ayr['.write'] && ayr['.write'].includes('!newData.exists()') && ayr['.write'].includes('hostUid'), 'ayrilanlar .write host silmesi yok');
  const uidNode = ayr['$uid'];
  assert.ok(uidNode, 'ayrilanlar.$uid yok');
  assert.ok(uidNode['.write'] && uidNode['.write'].includes('auth.uid === $uid'), '$uid .write auth.uid === $uid yok');
  for (const alan of ['name', 'av', 't']) {
    assert.ok(uidNode[alan] && uidNode[alan]['.validate'], `${alan} doğrulaması yok`);
  }
  assert.ok(uidNode['$other'] && (uidNode['$other']['.validate'] === false || uidNode['$other']['.validate'] === 'false'), '$other false değil');
});

await sina('i) game.js kaynak denetimleri', async () => {
  const src = fs.readFileSync(path.join(WWW, 'game.js'), 'utf8');
  const say = (src.match(/ayrilmaKaydiHazirla\(true\)/g) || []).length;
  assert.ok(say >= 2, `ayrilmaKaydiHazirla(true) ${say} kez`);
  assert.ok(src.includes('birincilikOdulu(siralama'), 'birincilikOdulu(siralama yok');
  assert.ok(src.includes('save.para += BIRINCILIK_ODULU'), 'save.para += BIRINCILIK_ODULU yok');
  assert.ok(
    src.includes('ayrilanlar: null') || src.includes("ayrilanlar`, null"),
    'ayrilanlar temizliği yok'
  );

  function govdeAl(metin, ad) {
    const idx = metin.indexOf(`function ${ad}`);
    if (idx < 0) return '';
    const bas = metin.indexOf('{', idx);
    if (bas < 0) return '';
    let derinlik = 0;
    for (let i = bas; i < metin.length; i++) {
      const c = metin[i];
      if (c === '{') derinlik++;
      else if (c === '}') {
        derinlik--;
        if (derinlik === 0) return metin.slice(bas, i + 1);
      }
    }
    return metin.slice(bas);
  }

  const odadanCik = govdeAl(src, 'odadanCik');
  assert.ok(odadanCik.includes('ayrilanlar'), 'odadanCik gövdesinde ayrilanlar yok');

  const bas = src.indexOf('const SON_ODA_ANAHTARI');
  const son = src.indexOf('function startMpSync');
  assert.ok(bas >= 0 && son > bas, 'SON_ODA_ANAHTARI/startMpSync aralığı yok');
  assert.ok(!src.slice(bas, son).includes('Math.random'), 'geri dönüş aralığında Math.random var');

  const birincilik = govdeAl(src, 'birincilikOdulu');
  assert.ok(birincilik, 'birincilikOdulu gövdesi yok');
  assert.ok(!birincilik.includes('Math.random'), 'birincilikOdulu içinde Math.random var');
});

await sina('j) i18n dosyalarında AYR1 anahtarları var', async () => {
  const anahtarlar = ['ayrıldı', '↩ Yarım kalan oyuna dön', '🎁 Birincilik ödülü: +{n} 💰'];
  for (const dil of ['en', 'es', 'zh', 'hi', 'ar']) {
    const dosya = path.join(WWW, 'i18n', `${dil}.js`);
    const s = fs.readFileSync(dosya, 'utf8');
    for (const anahtar of anahtarlar) {
      assert.ok(s.includes(anahtar), `${dil}.js içinde "${anahtar}" yok`);
    }
  }
});

await sina('j2) ayrılan kaydı oyun başında gerçekten yazılır, sonra yalnız onDisconnect tazelenir; kural odada olmayanı reddeder', async () => {
  await temizle();
  const r = await p.evaluate(() => {
    const puts = [], sets = [];
    const eskiDb = window.fbDb;
    const sahte = () => ({ ref: (yol) => ({ onDisconnect: () => ({ set: () => { sets.push(yol); return Promise.resolve(); }, cancel: () => Promise.resolve() }) }) });
    window.fbDb = sahte; try { fbDb = sahte; } catch (_) {}
    rtdb.put = async (yol) => { puts.push(yol); return true; };
    online.roomId = 'ABCDEF'; online.uid = 'u1'; online.mode = 'client';
    game.running = true; game.totalCaught = 3;
    _ayrHazirAv = -1;
    const say = () => ({ puts: puts.length, sets: sets.length });
    ayrilmaKaydiHazirla(); const a = say();          // ilk çağrı: gerçek yazım + onDisconnect
    ayrilmaKaydiHazirla(); const b = say();          // 2 sn içinde, av aynı: hiçbir şey
    game.totalCaught = 4; _ayrHazirZaman = -1e9;
    ayrilmaKaydiHazirla(); const c = say();          // av değişti: yalnız onDisconnect
    ayrilmaKaydiHazirla(true); const d = say();      // zorla: gerçek yazım + onDisconnect
    game.running = false; online.mode = null; online.roomId = null; online.uid = null;
    window.fbDb = eskiDb; try { fbDb = eskiDb; } catch (_) {}
    return { a, b, c, d, yol: puts[0] };
  });
  assert.deepEqual(r.a, { puts: 1, sets: 1 }, 'ilk çağrı');
  assert.deepEqual(r.b, { puts: 1, sets: 1 }, 'kısıtlı çağrı');
  assert.deepEqual(r.c, { puts: 1, sets: 2 }, 'av değişince');
  assert.deepEqual(r.d, { puts: 2, sets: 3 }, 'zorla');
  assert.equal(r.yol, 'rooms/ABCDEF/ayrilanlar/u1');
  const kurallar = JSON.parse(fs.readFileSync(path.join(KOK, 'firebase/database.rules.json'), 'utf8'));
  const w = kurallar.rules.rooms.$roomId.ayrilanlar.$uid['.write'];
  assert.ok(w.includes("child('players').child($uid).exists()") && w.includes('data.exists()'), `kural odada olmayanı reddetmiyor: ${w}`);
  const src = fs.readFileSync(path.join(WWW, 'game.js'), 'utf8');
  assert.ok(!/rtdb\.remove\(`rooms\/\$\{online\.roomId\}\/ayrilanlar/.test(src), 'kaydimiTazele hâlâ ayrılan kaydını siliyor (yazımla yarışır)');
});

await sina('k) sayfa hatası yok', async () => {
  assert.equal(hatalar.length, 0, hatalar.join('\n'));
});

const basarili = sonuclar.filter((s) => s.startsWith('✓')).length;
const toplam = sonuclar.length;
console.log(sonuclar.join('\n'));
console.log(`ayr1: ${basarili}/${toplam}`);

await b.close();
await new Promise((r) => sunucu.close(r));
if (basarili !== toplam) process.exit(1);
