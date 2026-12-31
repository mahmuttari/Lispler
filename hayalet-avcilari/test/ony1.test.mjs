// ONY1 (7 Aralık 2026): avcı duruşları bölüm yüklenirken pişer; oyun ortasında ısınma pişirmesi kalmaz.
// Senaryo: sayfa açılır, menüde beklenmeden (ısınma daha başlamadan) ▶ parçalı başlatılır; oyuncu yürür, durur, döner.
//   a) yükleme bitince ısınma kuyruğu boştur, yükleme pişirmesi > 0, gösterge kapanmıştır
//   b) oyunun ilk 6 saniyesinde yeni pişirme (oyun karesi + boş zaman) olmaz; eski kodda (ONY1 adımı kapalı) olur
//   c) süre sınırı: tavan 0 ms iken adım hemen biter, kalan duruşlar eskisi gibi kuyrukta kalır (oyun yine başlar)
//   d) eşzamanlı sarmalayıcı (startGame) adımı atlar: kuyruk dokunulmadan kalır, çağrı uzun sürmez
//   e) yarıda bırakılan yükleme göstergeyi açık bırakmaz
//   f) yeni kodda Math.random yok
// Çalıştırma: node test/ony1.test.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const WWW = path.join(KOK, 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4', '.ogg': 'audio/ogg', '.glb': 'model/gltf-binary' };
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
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--autoplay-policy=no-user-gesture-required', '--enable-unsafe-swiftshader'] });

async function sayfaAc() {
  const hatalar = [];
  const p = await b.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2 });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGameParcali === 'function' && window.UcAvci && UcAvci.hazir === true && window.ONY1, null, { timeout: 30000 });
  return { p, hatalar };
}
// Oyuncu yürür, durur, döner; ölmez; boss gelmez
const surucu = (p) => p.evaluate(() => {
  const yonler = [[1, 0], [0, 1], [-1, 0], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0, 0]];
  let yi = 0;
  setInterval(() => {
    if (!game.player) return;
    const y = yonler[yi++ % yonler.length]; game.inputDir.x = y[0]; game.inputDir.y = y[1];
    game.player.invuln = 1e9; game.player.hp = game.player.maxHp;
    if (!game.levelTransitioning) game.bossSpawnTimer = 1e9;
  }, 700);
});
const sayac = (p) => p.evaluate(() => ({ ...UcAvci._sayac(), ony: window.ONY1.son && { ...window.ONY1.son }, yukle: !!game._yukle, kosuyor: !!game.running,
  gosterge: !!document.querySelector('#ony1-yukleme.acik') }));
// Avcı modeli (GLB) inip ısınma kuyruğu kurulana dek menüde beklenir; kuyruk doluyken hemen başlatılır (menü ısınması bitmeden)
async function kuyrukDolsun(p) {
  await p.waitForFunction(() => UcAvci._sayac().isinmaKalan > 300, null, { timeout: 30000 });
}
async function basla(p, ayar) {
  await p.evaluate((ayar) => { Object.assign(window.ONY1, ayar || {}); window.ONY1.son = null; startGameParcali(); }, ayar || null);
  await p.waitForFunction(() => game.running && !game._yukle, null, { timeout: 60000 });
}

// ---------- a, b: yeni kod ----------
{
  const { p, hatalar } = await sayfaAc();
  await kuyrukDolsun(p);
  const once = await sayac(p);
  await basla(p, { tavanMs: 60000 });
  await surucu(p);
  const s0 = await sayac(p);
  sina(`a) yükleme bitince ısınma kuyruğu boş (önce ${once.isinmaKalan}, sonra ${s0.isinmaKalan}; yüklemede ${s0.yuklemeBake} duruş, ${s0.ony && s0.ony.ms} ms)`, () => {
    assert.ok(once.isinmaKalan > 300, 'başlangıçta kuyruk dolu olmalı');
    assert.equal(s0.isinmaKalan, 0);
    assert.ok(s0.yuklemeBake >= 300, 'yükleme pişirmesi: ' + s0.yuklemeBake);
    assert.ok(s0.ony && s0.ony.ilk > 300 && s0.ony.kalan === 0 && s0.ony.tavan === false, JSON.stringify(s0.ony));
  });
  sina('a) gösterge yükleme bitince kapalı', () => assert.equal(s0.gosterge, false));
  await p.waitForTimeout(6000);
  const s1 = await sayac(p);
  sina(`b) oyunun ilk 6 saniyesinde yeni pişirme yok (oyun karesi ${s1.oyunBake - s0.oyunBake}, boş zaman ${s1.bostaBake - s0.bostaBake}, toplam ${s1.bake - s0.bake})`, () => {
    assert.equal(s1.bake - s0.bake, 0);
    assert.equal(s1.isinmaKalan, 0);
  });
  sina('sayfa hatası yok (yeni)', () => assert.deepEqual(hatalar, []));
  await p.close();
}

// ---------- b (karşılaştırma), c: adım kapalı / süre sınırı 0 → eski davranış ----------
{
  const { p, hatalar } = await sayfaAc();
  await kuyrukDolsun(p);
  await basla(p, { tavanMs: 0 });
  await surucu(p);
  const s0 = await sayac(p);
  sina(`c) süre sınırı 0: adım hemen biter, duruşlar kuyrukta kalır (kalan ${s0.isinmaKalan}, sınır işareti ${s0.ony && s0.ony.tavan})`, () => {
    assert.ok(s0.isinmaKalan > 250, 'kalan: ' + s0.isinmaKalan);
    assert.ok(s0.ony && s0.ony.tavan === true && s0.ony.ms < 400, JSON.stringify(s0.ony));
    assert.equal(s0.kosuyor, true);
  });
  await p.waitForTimeout(6000);
  const s1 = await sayac(p);
  sina(`b) karşılaştırma: adım olmadan aynı 6 saniyede oyun içinde ${s1.bake - s0.bake} pişirme olur`, () => assert.ok(s1.bake - s0.bake >= 5, 'pişirme: ' + (s1.bake - s0.bake)));
  sina('sayfa hatası yok (sınır 0)', () => assert.deepEqual(hatalar, []));
  await p.close();
}

// ---------- d: eşzamanlı sarmalayıcı, e: yarıda bırakılan yükleme ----------
{
  const { p, hatalar } = await sayfaAc();
  await kuyrukDolsun(p);
  const d = await p.evaluate(() => {
    window.ONY1.son = null; window.ONY1.tavanMs = 60000;
    const k0 = UcAvci._sayac().yuklemeBake, t0 = performance.now();
    startGame();
    return { ms: performance.now() - t0, yukleme: UcAvci._sayac().yuklemeBake - k0, son: window.ONY1.son, kalan: UcAvci._sayac().isinmaKalan, kosuyor: game.running };
  });
  sina(`d) eşzamanlı startGame adımı atlar (yükleme pişirmesi ${d.yukleme}, kuyrukta ${d.kalan})`, () => {
    assert.equal(d.yukleme, 0); assert.equal(d.son, null); assert.ok(d.kalan > 250); assert.equal(d.kosuyor, true);
  });
  // e) yükleme sürerken (gösterge açıkken) menüye dönülür: gösterge kendiliğinden kapanır
  const e = await p.evaluate(async () => {
    quitToMenu();
    await new Promise((r) => setTimeout(r, 300));
    window.ONY1.son = null; window.ONY1.tavanMs = 60000; window.ONY1.gostergeMs = 0; window.ONY1.dilimMs = 1;
    startGameParcali();
    const bas = performance.now();
    let acildi = false;
    while (performance.now() - bas < 20000) {
      if (document.querySelector('#ony1-yukleme.acik')) { acildi = true; break; }
      if (game.running && !game._yukle) break;
      await new Promise((r) => setTimeout(r, 5));
    }
    const yukluyken = !!game._yukle;
    if (acildi) quitToMenu();
    await new Promise((r) => setTimeout(r, 1500));
    return { acildi, yukluyken, acikKaldi: !!document.querySelector('#ony1-yukleme.acik'), kosuyor: !!game.running, yukle: !!game._yukle };
  });
  sina(`e) yarıda bırakılan yükleme göstergeyi açık bırakmaz (gösterge açıldı: ${e.acildi})`, () => {
    assert.equal(e.acildi, true, 'gösterge hiç açılmadı'); assert.equal(e.yukluyken, true);
    assert.equal(e.acikKaldi, false); assert.equal(e.kosuyor, false);
  });
  sina('sayfa hatası yok (d, e)', () => assert.deepEqual(hatalar, []));
  await p.close();
}

// ---------- f: kaynak denetimi ----------
{
  const g = fs.readFileSync(path.join(WWW, 'game.js'), 'utf8'), u = fs.readFileSync(path.join(WWW, 'uc-avci.js'), 'utf8');
  const parca = (t, bas, son) => { const i = t.indexOf(bas); assert.ok(i >= 0, bas); const j = t.indexOf(son, i); assert.ok(j > i, son); return t.slice(i, j); };
  sina('f) yeni kodda Math.random yok', () => {
    assert.ok(!/Math\.random/.test(parca(g, '// ONY1 (7 Aralık 2026', 'let _isitTuval = null;')));
    assert.ok(!/Math\.random/.test(parca(u, '// ONY1 (7 Aralık 2026', 'function isinmaDongu()')));
  });
  sina('f) üç parçalı kurulum da adımı çağırır (yeni oyun, sonraki bölüm, çevrimiçi konuk)', () => assert.equal((g.match(/yield\* avciTamIsitAdim\(\);/g) || []).length, 3));
}

await b.close(); sunucu.close();
console.log(sonuclar.join('\n'));
const kalan = sonuclar.filter((s) => s.startsWith('✗')).length;
console.log(kalan ? `\n${kalan} sınama başarısız` : '\nONY1: hepsi geçti');
process.exit(kalan ? 1 : 0);
