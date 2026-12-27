// Hayalet Avcıları YUV4: ülkeye özel hayalet yuvaları (51 ülke × 4 resim) — çevrimdışı sınama.
// Dünya Turu'nda bir bölgenin yuvaları ülkenin 4 türünden FARKLI türlere dağıtılır (tohumlu, Math.random yok); resim listede yoksa
// eski genel türlere düşülür; klasik mod değişmez. Çalıştırma: node test/yuv4.test.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.m4a': 'audio/mp4' };
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;

const sonuclar = [];
function sina(ad, fn) {
  try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); }
}
const GENEL = ['mezarlik', 'izbe', 'kuyu', 'magara', 'kovuk', 'kripta'];
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
const hatalar = [];
try {
  const p = await b.newPage({ viewport: { width: 844, height: 390 } });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(() => {
    localStorage.setItem('hayaletAvcilariDil', 'tr');
    localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof yolculukHaritaKur === 'function' && typeof yolculukYuvaTurleri === 'function');
  await p.evaluate(() => {
    window.__kur = (level = 1, tur = null) => {
      if (game.running) endGame(false);
      online.mode = null;
      startGame(tur ? { tur: true, ulke: ulkeKodla(tur).sira } : undefined);
      game.paused = true; game.ghosts = []; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9;
      game.player.invuln = 1e9; game.player.dead = false; game.player.dusus = null;
      game.level = tur ? ulkeKodla(tur).sira : level; buildWalls(); buildWaters(); buildHazards();
      game.ghosts = []; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9;
      return game;
    };
  });

  const kodlar = await p.evaluate(() => ULKELER.map((u) => u.kod));
  assert.equal(kodlar.length, 51);

  // 1) 51 ülke × 4 resim: dosya, liste girdisi, boyut (uzun kenar 256 px; mevcut yuva-*.webp ile aynı ölçek kuralı)
  const liste = await p.evaluate(() => GORSEL_LISTESI);
  sina('51 ülkenin 4 yuva resmi var (dosya + liste), uzun kenar ≤ 256 px', () => {
    const eksik = [], buyuk = [];
    for (const k of kodlar) for (let n = 1; n <= 4; n++) {
      const ad = `yuva-${k.toLowerCase()}-${n}`;
      if (!fs.existsSync(path.join(WWW, 'gorsel', `${ad}.webp`)) || !liste[ad]) { eksik.push(ad); continue; }
      if (Math.max(...liste[ad]) > 256) buyuk.push(ad);
    }
    assert.deepEqual(eksik, [], `eksik: ${eksik.slice(0, 8).join(', ')}`);
    assert.deepEqual(buyuk, []);
  });

  // 2) yuva resimleri ülkeye bağlı tembel yüklenir (açılışta yüklenmez)
  const tembel = await p.evaluate(() => ({ kod: _ulkeKoduBul('yuva-tr-1'), eski: _ulkeKoduBul('yuva-izbe'), sis: _ulkeKoduBul('yuva-sis'), yukluMu: !!GORSEL['yuva-jp-2'] }));
  sina('yuva-<kod>-<n> ülke resmi gibi tembel yüklenir; genel yuva resimleri etkilenmez', () => {
    assert.equal(tembel.kod, 'TR'); assert.equal(tembel.eski, ''); assert.equal(tembel.sis, ''); assert.equal(tembel.yukluMu, false);
  });

  // 3) Dünya Turu: her ülkede her bölgenin yuvaları farklı türde ve yalnız o ülkenin 4 türünden
  const turSonuc = await p.evaluate((kodlar) => {
    const cikti = [];
    for (const k of kodlar) {
      __kur(1, k);
      const bolgeler = {};
      for (const y of game.yuvalar) (bolgeler[y.bolge] || (bolgeler[y.bolge] = [])).push(y.tur);
      cikti.push({ k, bolgeler, toplam: game.yuvalar.length });
    }
    return cikti;
  }, kodlar);
  sina('Dünya Turu: bölgedeki yuvalar farklı türde ve yalnız ülkenin kendi türleri', () => {
    const hatali = [];
    for (const { k, bolgeler } of turSonuc) {
      const onek = k.toLowerCase() + '-';
      for (const [bolge, turler] of Object.entries(bolgeler)) {
        if (turler.some((t) => !t.startsWith(onek) || !/^[a-z]{2}-[1-4]$/.test(t))) hatali.push(`${k}/${bolge}: ${turler}`);
        else if (new Set(turler).size !== Math.min(turler.length, 4)) hatali.push(`${k}/${bolge} tekrar: ${turler}`);
      }
    }
    assert.deepEqual(hatali, [], hatali.slice(0, 3).join(' | '));
    // ULK1: ülke biçimli haritada dar bölgeye 4 yuva sığmayabilir; hiçbir bölge yuvasız kalmaz
    const az = turSonuc.filter((s) => s.toplam < 18 || [1, 2, 3, 4, 5, 6, 7].some((b) => !(s.bolgeler[b] || []).length));
    assert.equal(az.length, 0, 'yuva sayısı beklenenden az: ' + JSON.stringify(az.slice(0, 3)));
  });
  sina('Dünya Turu: bir ülkede 4 türün hepsi kullanılır', () => {
    for (const { k, bolgeler } of turSonuc) {
      const hepsi = new Set(Object.values(bolgeler).flat());
      assert.equal(hepsi.size, 4, `${k}: ${[...hepsi]}`);
    }
  });

  // 4) Belirlenim: iki kurulumda aynı yer ve tür (Math.random yok; çevrimiçi aynılık)
  const iki = await p.evaluate(() => {
    const al = (k) => { __kur(1, k); return game.yuvalar.map((y) => [Math.round(y.x), Math.round(y.y), y.tur, y.bolge].join(':')).join('|'); };
    return ['TR', 'JP', 'KE', 'AR'].map((k) => [al(k), al(k)]);
  });
  sina('aynı ülke iki kurulumda aynı yuva türlerini verir', () => { for (const [a, c] of iki) assert.equal(a, c); });

  // 5) Resim listede yoksa eski genel türlere düşülür; klasik mod değişmez
  const dusus = await p.evaluate(() => {
    const yedek = {}; for (let n = 1; n <= 4; n++) { yedek[`yuva-tr-${n}`] = GORSEL_LISTESI[`yuva-tr-${n}`]; delete GORSEL_LISTESI[`yuva-tr-${n}`]; }
    __kur(1, 'TR'); const eksik = [...new Set(game.yuvalar.map((y) => y.tur))];
    // yalnız 2 resim varsa havuz 2 türdür
    GORSEL_LISTESI['yuva-tr-2'] = yedek['yuva-tr-2']; GORSEL_LISTESI['yuva-tr-4'] = yedek['yuva-tr-4'];
    __kur(1, 'TR'); const iki = [...new Set(game.yuvalar.map((y) => y.tur))].sort();
    for (let n = 1; n <= 4; n++) GORSEL_LISTESI[`yuva-tr-${n}`] = yedek[`yuva-tr-${n}`];
    __kur(3); const klasik = [...new Set((game.yuvalar || []).map((y) => y.tur))];
    return { eksik, iki, klasik, klasikAcik: yolculukAcik() };
  });
  sina('resim yoksa eski genel türler; klasik modda ülke türü yok', () => {
    assert.ok(dusus.eksik.length > 0 && dusus.eksik.every((t) => GENEL.includes(t)), String(dusus.eksik));
    assert.deepEqual(dusus.iki, ['tr-2', 'tr-4']);
    assert.ok(dusus.klasik.every((t) => GENEL.includes(t)), String(dusus.klasik));
  });

  // 6) Çizim: ülke türü resimsiz (yedek kod çizimi) ve resimli hatasız çizilir
  const cizim = await p.evaluate(async () => {
    __kur(1, 'TR');
    const yv0 = game.yuvalar[0]; game.camera.x = yv0.x - 400; game.camera.y = yv0.y - 180; game.W = 844; game.H = 390;
    const cv = document.createElement('canvas'); cv.width = 844; cv.height = 390; const c = cv.getContext('2d');
    const piksel = () => { const d = c.getImageData(0, 0, 844, 390).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 8) n++; return n; };
    c.save(); c.translate(-game.camera.x, -game.camera.y); yolculukYuvalariCiz(c); c.restore();
    const yedek = piksel();
    await new Promise((coz) => { const im = new Image(); im.onload = () => { for (let n = 1; n <= 4; n++) GORSEL[`yuva-tr-${n}`] = im; coz(); }; im.src = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='; });
    c.clearRect(0, 0, 844, 390); c.save(); c.translate(-game.camera.x, -game.camera.y); yolculukYuvalariCiz(c); c.restore();
    return { yedek, resimli: piksel() };
  });
  sina('ülke yuvası yedek çizimle ve resimle hatasız çizilir', () => { assert.ok(cizim.yedek > 0); assert.ok(cizim.resimli > 0); });

  sina('sayfada hata yok', () => { assert.deepEqual(hatalar, []); });
} finally {
  await b.close();
  await new Promise((r) => sunucu.close(r));
}
for (const s of sonuclar) console.log(s);
if (sonuclar.some((s) => s.startsWith('✗'))) process.exit(1);
