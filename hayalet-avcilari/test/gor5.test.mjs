// Hayalet Avcıları GOR5 (KAR1): ülkeye özel yardımcı bot ve hayaletler (51 ülke) + hayaletlerin çeşitli ölüm rengi — çevrimdışı sınama.
// Dünya Turu'nda ülkeye göre doğru bot ve hayalet resmi seçilir; resim yoksa genel resme düşülür; klasik mod aynıdır; ülke resimleri
// tembel yüklenir (bellekte en çok 3 ülke). Ölüm tonu hayalet kimliğinden tohumludur (Math.random yok; host ve istemci aynı).
// Çalıştırma: node test/gor5.test.mjs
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
const TURLER = ['hayalet-normal', 'hayalet-mini', 'hayalet-atici']; // MSH5: bot-<kod> ülke resimleri kaldırıldı (bot yalnız Meshy)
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
  await p.waitForFunction(() => typeof startGame === 'function' && typeof olumTonu === 'function' && typeof ulkeKarakterAnahtari === 'function');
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

  // 1) 51 ülke × (bot + 3 hayalet): dosya, liste girdisi, uzun kenar ≤ 160 px
  sina('51 ülkenin normal/mini/atıcı hayalet resmi var (dosya + liste), uzun kenar ≤ 160 px; bot-<kod> resmi kalmadı', () => {
    for (const k of kodlar) { const ad = `bot-${k.toLowerCase()}`; assert.ok(!fs.existsSync(path.join(WWW, 'gorsel', `${ad}.webp`)) && !liste[ad], ad); }
    const eksik = [], buyuk = [];
    for (const k of kodlar) for (const t of TURLER) {
      const ad = `${t}-${k.toLowerCase()}`;
      if (!fs.existsSync(path.join(WWW, 'gorsel', `${ad}.webp`)) || !liste[ad]) { eksik.push(ad); continue; }
      if (Math.max(...liste[ad]) > 160) buyuk.push(ad);
    }
    assert.deepEqual(eksik, [], `eksik: ${eksik.slice(0, 8).join(', ')}`);
    assert.deepEqual(buyuk, []);
  });

  // 2) Tembel yükleme anahtarları: ülkeye bağlı, açılışta yüklenmez; genel resimler etkilenmez
  const tembel = await p.evaluate(() => ({
    bot: _ulkeKoduBul('bot-tr'), normal: _ulkeKoduBul('hayalet-normal-jp'), mini: _ulkeKoduBul('hayalet-mini-ke'), atici: _ulkeKoduBul('hayalet-atici-ar'),
    genelBot: _ulkeKoduBul('bot'), genelH: _ulkeKoduBul('hayalet-normal'), genelA: _ulkeKoduBul('hayalet-atici'), boss: _ulkeKoduBul('boss-TR'),
    puf: _ulkeKoduBul('an-hayalet-puf-1'), yukluMu: !!GORSEL['hayalet-normal-jp'],
  }));
  sina('hayalet-<tür>-<kod> ülke resmi gibi tembel yüklenir (bot-<kod> artık ülke resmi değil); genel resimler etkilenmez', () => {
    assert.deepEqual([tembel.bot, tembel.normal, tembel.mini, tembel.atici], ['', 'JP', 'KE', 'AR']);
    assert.deepEqual([tembel.genelBot, tembel.genelH, tembel.genelA, tembel.puf], ['', '', '', '']);
    assert.equal(tembel.yukluMu, false);
  });

  // 3) Dünya Turu: ülkeye göre doğru resim (bot ve üç hayalet türü); her ülke kendi resmini seçer
  const secim = await p.evaluate(async (kodlar) => {
    const s = {};
    for (const k of ['TR', 'JP', 'BR']) {
      __kur(k);
      await __bekle(`hayalet-atici-${k.toLowerCase()}`);
      s[k] = {
        bot: ulkeKarakterAnahtari('bot'), normal: hayaletResmiAnahtari({ size: 40, maxHp: 1 }),
        mini: hayaletResmiAnahtari({ size: 24, maxHp: 1, fromBoss: true }), atici: hayaletResmiAnahtari({ size: 40, maxHp: 2, isShooter: true }),
        boss: hayaletResmiAnahtari({ size: 80, maxHp: 30, isBoss: true }),
      };
    }
    return s;
  });
  sina('Dünya Turu\'nda ülkeye göre hayalet resmi seçilir (bot: ülke resmi yok; boss genel kalır)', () => {
    for (const [k, v] of Object.entries(secim)) {
      const o = k.toLowerCase();
      assert.deepEqual([v.bot, v.normal, v.mini, v.atici, v.boss], [null, `hayalet-normal-${o}`, `hayalet-mini-${o}`, `hayalet-atici-${o}`, 'hayalet-boss']);
    }
  });

  // 4) Klasik mod aynı; resim listede yoksa genel resme düşer
  const klasik = await p.evaluate(async () => {
    __kur(null);
    const k = { bot: ulkeKarakterAnahtari('bot'), normal: hayaletResmiAnahtari({ size: 40, maxHp: 1 }), mini: hayaletResmiAnahtari({ size: 24, maxHp: 1, fromBoss: true }), atici: hayaletResmiAnahtari({ size: 40, maxHp: 2, isShooter: true }) };
    __kur('TR'); await __bekle('hayalet-normal-tr');
    const yedek = { b: GORSEL_LISTESI['bot-tr'], h: GORSEL_LISTESI['hayalet-normal-tr'] };
    delete GORSEL_LISTESI['bot-tr']; delete GORSEL_LISTESI['hayalet-normal-tr'];
    const d = { bot: ulkeKarakterAnahtari('bot'), normal: hayaletResmiAnahtari({ size: 40, maxHp: 1 }), atici: hayaletResmiAnahtari({ size: 40, maxHp: 2, isShooter: true }) };
    if (yedek.b) GORSEL_LISTESI['bot-tr'] = yedek.b;
    GORSEL_LISTESI['hayalet-normal-tr'] = yedek.h;
    return { k, d };
  });
  sina('klasik modda genel bot ve hayalet resmi (ülke resmi istenmez)', () => {
    assert.equal(klasik.k.bot, null);
    assert.deepEqual([klasik.k.normal, klasik.k.mini, klasik.k.atici], ['hayalet-normal', 'hayalet-mini', 'hayalet-atici']);
  });
  sina('ülke resmi listede yoksa genel resme düşer; öbür türler ülke resminde kalır', () => {
    assert.equal(klasik.d.bot, null);
    assert.equal(klasik.d.normal, 'hayalet-normal');
    assert.equal(klasik.d.atici, 'hayalet-atici-tr');
  });

  // 5) Bellek: yalnız son 3 ülkenin resimleri yüklü; ülke değişince eskisi bırakılır
  const bellek = await p.evaluate(async (kodlar) => {
    for (const k of ['TR', 'UA', 'PL', 'DE']) { __kur(k); await __bekle(`hayalet-normal-${k.toLowerCase()}`); }
    await new Promise((r) => setTimeout(r, 500)); // geç gelen yüklemeler yerleşsin
    const yuklu = kodlar.filter((k) => GORSEL[`hayalet-normal-${k.toLowerCase()}`]);
    return { yuklu, de: !!GORSEL['hayalet-normal-de'] && !!GORSEL['hayalet-atici-de'] };
  }, kodlar);
  sina('bellek bütçesi: ülke resimlerinden en çok 3 ülke yüklü, sonuncu (DE) yüklü; eskiler bırakılır', () => {
    assert.ok(bellek.yuklu.length <= 3, `yüklü ülkeler: ${bellek.yuklu}`);
    assert.equal(bellek.de, true);
    assert.ok(!bellek.yuklu.includes('TR'), `TR hâlâ yüklü: ${bellek.yuklu}`);
  });

  // 6) Çizim: ülke hayaleti (üç tür) ve ülke botu hatasız çizilir ve piksel basar
  const cizim = await p.evaluate(async () => {
    __kur('JP'); await __bekle('hayalet-normal-jp'); await __bekle('hayalet-mini-jp'); await __bekle('hayalet-atici-jp');
    const cv = document.createElement('canvas'); cv.width = 200; cv.height = 200; const c = cv.getContext('2d');
    const piksel = () => { const d = c.getImageData(0, 0, 200, 200).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 8) n++; return n; };
    const sonuc = {};
    const hayaletler = { normal: { x: 100, y: 100, size: 40, hp: 1, maxHp: 1, r: 22 }, mini: { x: 100, y: 100, size: 24, hp: 1, maxHp: 1, r: 14, fromBoss: true }, atici: { x: 100, y: 100, size: 40, hp: 2, maxHp: 2, r: 22, isShooter: true, fireRate: 2400, nextShot: performance.now() + 1000 } };
    for (const [t, g] of Object.entries(hayaletler)) { c.clearRect(0, 0, 200, 200); drawGhost(c, g); sonuc[t] = piksel(); }
    game.bot = { x: 100, y: 100, r: 18, hp: 10, maxHp: 10, walkTimer: 0, lastFire: 0, aimRaise: 0, shootRecoil: 0, hitFlash: 0 };
    c.clearRect(0, 0, 200, 200); drawBot(c, game.bot); sonuc.bot = piksel();
    sonuc.botResim = ulkeKarakterAnahtari('bot'); // MSH5: ülke botu için resim yok (Meshy)
    return sonuc;
  });
  sina('ülke hayaleti (normal, mini, atıcı) ve ülke botu hatasız çizilir', () => {
    for (const t of ['normal', 'mini', 'atici', 'bot']) assert.ok(cizim[t] > 200, `${t}: ${cizim[t]}`);
    assert.equal(cizim.botResim, null);
  });

  // 7) Ölüm tonu: çeşitli, tohumlu, host ve istemci aynı; boss sabit
  const ton = await p.evaluate(() => {
    const al = (o) => { const e = Object.assign({}, o); return olumTonu(e); };
    const kimlikler = Array.from({ length: 200 }, (_, i) => i + 1);
    const klasikTonlar = new Set(kimlikler.map((i) => al({ id: i, maxHp: 1, size: 40, ulke: null }).hex));
    const indeksler = new Set(kimlikler.map((i) => al({ id: i, maxHp: 1, size: 40, ulke: null }).ton));
    const trTonlar = new Set(kimlikler.map((i) => al({ id: i, maxHp: 1, size: 40, ulke: 'TR' }).hex));
    const jpIlk = al({ id: 5, maxHp: 1, size: 40, ulke: 'JP' }).hex, trIlk = al({ id: 5, maxHp: 1, size: 40, ulke: 'TR' }).hex;
    const ayniMi = [1, 2, 3, 77, 190].every((i) => al({ id: i, maxHp: 2, size: 40, ulke: 'KE' }).hex === al({ id: i, maxHp: 2, size: 40, ulke: 'KE' }).hex);
    const hostIstemci = [1, 2, 3, 77, 190].every((i) => al({ id: i, maxHp: 3, size: 40, ulke: 'BR' }).hex === al({ _idx: i, maxHp: 3, size: 40, ulke: 'BR' }).hex);
    // killGhost izi: ton girdileri (kimlik, atıcı, ülke) izde; ayrı iki hayalet ayrı ton
    __kur('TR');
    const hx = (i) => olumTonu({ id: i, maxHp: 1, size: 40, ulke: 'TR' }).hex;
    let id2 = 12; while (hx(id2) === hx(11)) id2++; // iki farklı tonlu hayalet (8 tonda çakışma olabilir)
    const g1 = { x: 100, y: 100, size: 40, hp: 0, maxHp: 1, r: 22, id: 11 }, g2 = { x: 140, y: 100, size: 40, hp: 0, maxHp: 1, r: 22, id: id2 };
    game.ghosts = [g1, g2]; game.effects = []; game.particles = [];
    killGhost(g1, 0); killGhost(g1 === game.ghosts[0] ? g2 : g2, game.ghosts.indexOf(g2));
    const izler = game.effects.filter((e) => e.type === 'ghostFade');
    const renkler = new Set(game.particles.map((q) => q.color));
    const izTon = izler.map((e) => ({ k: e.kimlik, u: e.ulke, hex: olumTonu(e).hex }));
    // boss: parçacıklar beyaz
    game.particles = []; spawnDeathParticles(10, 10, { id: 99, isBoss: true, maxHp: 30, size: 80 });
    const bossRenk = new Set(game.particles.map((q) => q.color));
    return { id2, klasikN: klasikTonlar.size, indeksN: indeksler.size, trN: trTonlar.size, ulkeFarki: jpIlk !== trIlk, ayniMi, hostIstemci, izTon, renkN: renkler.size, bossRenk: [...bossRenk] };
  });
  sina('ölüm tonu çeşitli (200 hayalette ≥ 7 farklı ton) ve ülkeye göre değişir', () => {
    assert.ok(ton.indeksN >= 7, `ton indeksi: ${ton.indeksN}`);
    assert.ok(ton.klasikN >= 7 && ton.trN >= 7, `${ton.klasikN} / ${ton.trN}`);
    assert.equal(ton.ulkeFarki, true);
  });
  sina('ölüm tonu deterministik; host (id) ve istemci (_idx) aynı tonu görür', () => { assert.equal(ton.ayniMi, true); assert.equal(ton.hostIstemci, true); });
  sina('killGhost izi ton girdisini (kimlik, ülke) taşır; iki hayalet farklı tonda ölür; parçacıklar renkli', () => {
    assert.equal(ton.izTon.length, 2);
    assert.deepEqual(ton.izTon.map((x) => [x.k, x.u]), [[11, 'TR'], [ton.id2, 'TR']]);
    assert.notEqual(ton.izTon[0].hex, ton.izTon[1].hex);
    assert.ok(ton.renkN >= 3, `parçacık renk sayısı: ${ton.renkN}`);
    assert.deepEqual(ton.bossRenk, ['#ffffff']);
  });

  // 8) Puf karesi ve ölüm pop'u ton rengiyle boyanır: farklı tonlu iki hayaletin puf'u farklı pikseller basar
  const puf = await p.evaluate(async () => {
    await __bekle('an-hayalet-puf-3'); await __bekle('efekt-olum-pop');
    const al = (id) => {
      const cv = document.createElement('canvas'); cv.width = 120; cv.height = 120; const c = cv.getContext('2d');
      const e = { type: 'ghostFade', x: 60, y: 60, size: 40, hp: 0, maxHp: 1, life: 0.5, maxLife: 1, kimlik: id, ulke: null, isShooter: false };
      const ok = olumAnimCiz(c, e, 0.45);
      const d = c.getImageData(0, 0, 120, 120).data; let r = 0, g = 0, bl = 0, n = 0;
      for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 40) { r += d[i]; g += d[i + 1]; bl += d[i + 2]; n++; }
      return { ok, n, ort: n ? [Math.round(r / n), Math.round(g / n), Math.round(bl / n)] : null, hex: olumTonu(e).hex };
    };
    const hepsi = [];
    for (let i = 1; i <= 40; i++) hepsi.push(al(i));
    const farkli = new Set(hepsi.map((x) => x.hex));
    const renkFarki = new Set(hepsi.map((x) => (x.ort || []).join(',')));
    return { var: !!gorsel('an-hayalet-puf-3'), ilk: hepsi[0], farkliTon: farkli.size, farkliRenk: renkFarki.size, hepsiCizdi: hepsi.every((x) => x.ok && x.n > 50) };
  });
  sina('puf karesi hayaletin tonunda boyanır (çok sayıda farklı ortalama renk)', () => {
    assert.equal(puf.var, true);
    assert.equal(puf.hepsiCizdi, true);
    assert.ok(puf.farkliRenk >= 6, `farklı ortalama renk: ${puf.farkliRenk}`);
  });

  sina('sayfada hata yok', () => { assert.deepEqual(hatalar, []); });
} finally {
  await b.close();
  await new Promise((r) => sunucu.close(r));
}
for (const s of sonuclar) console.log(s);
if (sonuclar.some((s) => s.startsWith('✗'))) process.exit(1);
