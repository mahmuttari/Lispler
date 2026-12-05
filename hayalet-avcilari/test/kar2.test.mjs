// Hayalet Avcıları KAR2: ülkeye özel elit hayaletler (küçük boss'lar; 51 ülke × 8 tür = 408 resim) — çevrimdışı sınama.
// Dünya Turu'nda ülkenin elit resmi seçilir (elit-kalkanli-tr); klasik oyunda ve resim listede yoksa genel resim; totem, bölünenin
// küçüğü, kalkan ve işaret bindirmeleri genel kalır; ülke elitleri tembel yüklenir. Çalıştırma: node test/kar2.test.mjs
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
const ELITLER = ['kalkanli', 'isinlanan', 'bolunen', 'cagiran', 'atilgan', 'ayna', 'golge', 'sifaci'];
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
  await p.waitForFunction(() => typeof startGame === 'function' && typeof elitResimAnahtari === 'function' && typeof ulkeKodla === 'function');
  await p.evaluate(() => {
    window.__kur = (tur = null) => {
      if (game.running) endGame(false);
      online.mode = null;
      startGame(tur ? { tur: true, ulke: ulkeKodla(tur).sira } : undefined);
      game.paused = true; game.ghosts = []; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9;
      game.player.invuln = 1e9; game.player.dead = false; game.player.dusus = null;
      game.level = tur ? ulkeKodla(tur).sira : 1; buildWalls(); buildWaters(); buildHazards();
      game.ghosts = []; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9;
      return game;
    };
    window.__bekle = async (k) => { for (let i = 0; i < 100; i++) { if (gorsel(k)) return true; await new Promise((r) => setTimeout(r, 50)); } return false; };
  });

  const kodlar = await p.evaluate(() => ULKELER.map((u) => u.kod));
  assert.equal(kodlar.length, 51);
  const liste = await p.evaluate(() => GORSEL_LISTESI);

  // 1) 51 ülke × 8 elit: dosya, liste girdisi, uzun kenar ≤ 192 px
  sina('51 ülkenin sekiz elit resmi var (408; dosya + liste), uzun kenar ≤ 192 px', () => {
    const eksik = [], buyuk = [];
    for (const k of kodlar) for (const t of ELITLER) {
      const ad = `elit-${t}-${k.toLowerCase()}`;
      if (!fs.existsSync(path.join(WWW, 'gorsel', `${ad}.webp`)) || !liste[ad]) { eksik.push(ad); continue; }
      if (Math.max(...liste[ad]) > 192) buyuk.push(ad);
    }
    assert.deepEqual(eksik, [], `eksik: ${eksik.slice(0, 8).join(', ')}`);
    assert.deepEqual(buyuk, []);
  });

  // 2) Tembel yükleme anahtarları: ülkeye bağlı; genel elit resimleri ve yardımcılar etkilenmez
  const tembel = await p.evaluate(() => ({
    a: _ulkeKoduBul('elit-kalkanli-tr'), b: _ulkeKoduBul('elit-sifaci-jp'), c: _ulkeKoduBul('elit-isinlanan-ke'),
    genel: ['elit-kalkanli', 'elit-sifaci', 'elit-totem', 'elit-bolunen-mini', 'elit-kalkan', 'elit-isaret'].map(_ulkeKoduBul),
    yukluMu: !!GORSEL['elit-kalkanli-jp'],
  }));
  sina('elit-<tür>-<kod> ülke resmi gibi tembel yüklenir; genel elit resimleri, totem, kalkan ve işaret etkilenmez', () => {
    assert.deepEqual([tembel.a, tembel.b, tembel.c], ['TR', 'JP', 'KE']);
    assert.deepEqual(tembel.genel, ['', '', '', '', '', '']);
    assert.equal(tembel.yukluMu, false);
  });

  // 3) Dünya Turu'nda TR: elit kalkanlı → elit-kalkanli-tr; klasik oyunda elit-kalkanli
  const secim = await p.evaluate(async () => {
    const s = {};
    for (const k of ['TR', 'JP', 'BR']) {
      __kur(k);
      await __bekle(`elit-kalkanli-${k.toLowerCase()}`);
      await __bekle(`elit-sifaci-${k.toLowerCase()}`);
      s[k] = {};
      for (const t of ['kalkanli', 'isinlanan', 'bolunen', 'cagiran', 'atilgan', 'ayna', 'golge', 'sifaci', 'totem', 'mini']) s[k][t] = elitResimAnahtari({ elit: t });
      s[k].hayalet = hayaletResmiAnahtari({ elit: 'kalkanli', size: 52, maxHp: 6 });
    }
    __kur(null);
    s.klasik = {};
    for (const t of ['kalkanli', 'sifaci', 'totem', 'mini']) s.klasik[t] = elitResimAnahtari({ elit: t });
    s.klasikHayalet = hayaletResmiAnahtari({ elit: 'kalkanli', size: 52, maxHp: 6 });
    return s;
  });
  sina('Dünya Turu\'nda elit resmi ülkeye göre seçilir (TR: elit-kalkanli-tr); totem ve bölünenin küçüğü genel kalır', () => {
    assert.equal(secim.TR.kalkanli, 'elit-kalkanli-tr');
    for (const k of ['TR', 'JP', 'BR']) {
      const o = k.toLowerCase();
      for (const t of ['kalkanli', 'isinlanan', 'bolunen', 'cagiran', 'atilgan', 'ayna', 'golge', 'sifaci']) {
        // tembel yükleme: yüklenmemiş türler geçici olarak genel resimle gelebilir; yüklü olanlar ülkeye özel olmalı
        assert.ok([`elit-${t}-${o}`, `elit-${t}`].includes(secim[k][t]), `${k} ${t}: ${secim[k][t]}`);
      }
      assert.equal(secim[k].kalkanli, `elit-kalkanli-${o}`);
      assert.equal(secim[k].sifaci, `elit-sifaci-${o}`);
      assert.equal(secim[k].totem, 'elit-totem');
      assert.equal(secim[k].mini, 'elit-bolunen-mini');
      assert.equal(secim[k].hayalet, `elit-kalkanli-${o}`);
    }
  });
  sina('klasik oyunda genel elit resmi (ülke resmi istenmez)', () => {
    assert.deepEqual(secim.klasik, { kalkanli: 'elit-kalkanli', sifaci: 'elit-sifaci', totem: 'elit-totem', mini: 'elit-bolunen-mini' });
    assert.equal(secim.klasikHayalet, 'elit-kalkanli');
  });

  // 4) Resim listeden silinince genel resme düşer; öbür türler ülke resminde kalır
  const dusus = await p.evaluate(async () => {
    __kur('TR'); await __bekle('elit-kalkanli-tr'); await __bekle('elit-ayna-tr');
    const yedek = GORSEL_LISTESI['elit-kalkanli-tr'];
    delete GORSEL_LISTESI['elit-kalkanli-tr'];
    const d = { kalkanli: elitResimAnahtari({ elit: 'kalkanli' }), ayna: elitResimAnahtari({ elit: 'ayna' }) };
    GORSEL_LISTESI['elit-kalkanli-tr'] = yedek;
    return d;
  });
  sina('ülke elit resmi listede yoksa genel resme düşer', () => {
    assert.equal(dusus.kalkanli, 'elit-kalkanli');
    assert.equal(dusus.ayna, 'elit-ayna-tr');
  });

  // 5) Bellek: yalnız son 3 ülkenin resimleri yüklü
  const bellek = await p.evaluate(async (kodlar) => {
    for (const k of ['TR', 'UA', 'PL', 'DE']) { __kur(k); await __bekle(`elit-kalkanli-${k.toLowerCase()}`); }
    await new Promise((r) => setTimeout(r, 500));
    const yuklu = kodlar.filter((k) => GORSEL[`elit-kalkanli-${k.toLowerCase()}`]);
    return { yuklu, de: !!GORSEL['elit-ayna-de'] || !!GORSEL['elit-kalkanli-de'] };
  }, kodlar);
  sina('bellek bütçesi: elit resimlerinden en çok 3 ülke yüklü, sonuncu (DE) yüklü', () => {
    assert.ok(bellek.yuklu.length <= 3, `yüklü ülkeler: ${bellek.yuklu}`);
    assert.equal(bellek.de, true);
    assert.ok(!bellek.yuklu.includes('TR'));
  });

  // 6) Çizim: ülke elit hayaleti (kalkan ve işaret bindirmeleriyle) hatasız çizilir ve piksel basar
  const cizim = await p.evaluate(async () => {
    __kur('JP'); await __bekle('elit-kalkanli-jp'); await __bekle('elit-isinlanan-jp');
    const c = document.createElement('canvas'); c.width = c.height = 200; const x = c.getContext('2d');
    const say = () => { const d = x.getImageData(0, 0, 200, 200).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 40) n++; return n; };
    const o = {};
    for (const t of ['kalkanli', 'isinlanan']) {
      x.clearRect(0, 0, 200, 200); x.save(); x.translate(100, 110);
      const g = { elit: t, x: 100, y: 110, hp: 6, maxHp: 6, size: 52, __dogus: -1e9, r: 26 };
      o[t] = { ok: hayaletResmiCiz(x, g, 1, '#a78bfa', false, null, null), n: say() }; x.restore();
    }
    o.kalkanBindirme = !!gorsel('elit-kalkan'); o.isaretBindirme = !!gorsel('elit-isaret');
    return o;
  });
  sina('ülke elit hayaleti çizilir; kalkan ve işaret bindirmeleri genel resimle çalışır', () => {
    assert.equal(cizim.kalkanli.ok, true); assert.ok(cizim.kalkanli.n > 500, String(cizim.kalkanli.n));
    assert.equal(cizim.isinlanan.ok, true); assert.ok(cizim.isinlanan.n > 500, String(cizim.isinlanan.n));
    assert.equal(cizim.kalkanBindirme, true); assert.equal(cizim.isaretBindirme, true);
  });

  sina('sayfada hata yok', () => { assert.deepEqual(hatalar, []); });
} finally {
  await b.close();
  await new Promise((r) => sunucu.close(r));
}
for (const s of sonuclar) console.log(s);
if (sonuclar.some((s) => s.startsWith('✗'))) process.exit(1);
