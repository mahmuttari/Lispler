// Hayalet Avcıları DON4: eksen etrafında dönen donatılar ('eks'): parça KENDİ ekseni etrafında döner (yatay silindir makara, düşey eksenli
// çark/kepçe), ekran düzleminde döndürülmez; Blender kare dizisi zamandan oynatılır. Kareler yoksa eski tek resim SABİT çizilir.
// Çalıştırma: node test/don4.test.mjs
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
function sina(ad, fn) { try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); } }

const EKS = ['UA-1', 'MA-2', 'GB-2', 'YE-2']; // yanlış eksenli bulunup düzeltilen donatılar (denetim: gorsel/DONATI-SARTNAME.md, DON4)

const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
const hatalar = [];
try {
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(() => {
    localStorage.setItem('hayaletAvcilariDil', 'tr');
    localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof yolculukHaritaKur === 'function' && typeof ulkeDonatiKur === 'function' && typeof ulkeDonatiKareler === 'function');
  await p.evaluate(() => {
    window.__kur = (tur) => {
      if (game.running) endGame(false);
      online.mode = null;
      startGame({ tur: true, ulke: ulkeKodla(tur).sira });
      game.paused = true; game.ghosts = []; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9;
      game.player.invuln = 1e9; game.player.dead = false; game.player.dusus = null;
      game.level = ulkeKodla(tur).sira; buildWalls(); buildWaters(); buildHazards();
      game.ghosts = []; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9;
      return game;
    };
  });

  // 1) Veri: tam dört donatının türü 'eks'; kare sayısı ve simetri tanımlı; kareler dosya olarak ve listede var, parça boyunda
  const V = await p.evaluate(() => ({ veri: ULKE_DONATI_VERI, liste: GORSEL_LISTESI }));
  const eksVeri = [];
  for (const [k, v] of Object.entries(V.veri)) v.forEach((g, i) => { if (g[1] === 'eks') eksVeri.push({ id: `${k}-${i + 1}`, k, n: i + 1, kare: g[3], sim: g[4] }); });
  sina("türü 'eks' olanlar tam olarak yanlış eksenli bulunan dört donatıdır (kuyu makarası, çömlek çarkı, rüzgâr ölçer, taraça makarası)", () => {
    assert.deepEqual(eksVeri.map((e) => e.id).sort(), [...EKS].sort());
  });
  sina("'eks' donatıların kare sayısı 8-12, simetri 1 ya da 3; her kare dosyası ve liste girdisi var, parçayla aynı boyda; fazladan kare yok", () => {
    for (const e of eksVeri) {
      assert.ok(e.kare >= 8 && e.kare <= 12, `${e.id}: ${e.kare}`);
      assert.ok([1, 3].includes(e.sim), `${e.id}: sim ${e.sim}`);
      const pa = V.liste[`donati-${e.k.toLowerCase()}-${e.n}-parca`];
      for (let i = 0; i < e.kare; i++) {
        const a = `donati-${e.k.toLowerCase()}-${e.n}-parca-k${i}`;
        assert.ok(fs.existsSync(path.join(WWW, 'gorsel', `${a}.webp`)), `dosya ${a}`);
        assert.deepEqual(V.liste[a], pa, `boyut ${a}`);
      }
      assert.ok(!V.liste[`donati-${e.k.toLowerCase()}-${e.n}-parca-k${e.kare}`], `${e.id}: fazla kare`);
    }
  });
  sina('kare dizisi parça başına ≤ 75 KB (bütçe; hedef 60 KB)', () => {
    for (const e of eksVeri) {
      let t = 0; for (let i = 0; i < e.kare; i++) t += fs.statSync(path.join(WWW, 'gorsel', `donati-${e.k.toLowerCase()}-${e.n}-parca-k${i}.webp`)).size;
      assert.ok(t <= 75 * 1024, `${e.id}: ${t}`);
    }
  });
  sina("doğru eksenli (yüzü bize dönük) 'don' donatılar aynen kaldı: 31 adet, hiçbirinin kare alanı yok", () => {
    let don = 0;
    for (const [k, v] of Object.entries(V.veri)) v.forEach((g, i) => { if (g[1] === 'don') { don++; assert.equal(g.length, 3, `${k}-${i + 1}`); } });
    assert.equal(don, 31);
  });
  sina('kare anahtarları ülke resmi gibi tembel yüklenir', () => { /* aşağıdaki sayfa denetiminde */ });
  const tembel = await p.evaluate(() => ({ a: _ulkeKoduBul('donati-ua-1-parca-k3'), b: _ulkeKoduBul('donati-gb-2-parca-k0'), yuklu: !!GORSEL['donati-ua-1-parca-k0'] }));
  sina('donati-<kod>-<n>-parca-k<i> tembeldir (ülke kodu bulunur, açılışta yüklü değil)', () => { assert.equal(tembel.a, 'UA'); assert.equal(tembel.b, 'GB'); assert.equal(tembel.yuklu, false); });

  // 2) Her 'eks' donatı için çizim denemesi
  const sonuc = await p.evaluate(async (ids) => {
    const out = {};
    for (const id of ids) {
      const [kod, n] = id.split('-');
      __kur(kod);
      gorselUlkeHazirla(kod); await new Promise((r) => setTimeout(r, 1500));
      const L = (game._ulkeDonatilar || []).filter((o) => o.tip === 'eks' && o.n === +n);
      if (!L.length) { out[id] = { yok: true }; continue; }
      const q = L[0], kd = ulkeDonatiKareler(q);
      const cv = document.createElement('canvas'); cv.width = 390; cv.height = 844; const c = cv.getContext('2d');
      let donme = 0, say = 0; const rot = c.rotate.bind(c); c.rotate = (...a) => { donme++; return rot(...a); };
      const asil = c.drawImage.bind(c); c.drawImage = (...a) => { say++; return asil(...a); };
      const kayit = []; const gk = window.gorselKucuk; window.gorselKucuk = (im, ...r) => { kayit.push(im); return gk(im, ...r); };
      const pnow = performance.now.bind(performance); let T = 0; performance.now = () => T * 1000;
      game._ulkeDonatilar = [q]; game.camera.x = q.x - 195; game.camera.y = q.y - 420; game.W = 390; game.H = 844;
      const pim = gorsel(`donati-${kod.toLowerCase()}-${n}-parca`);
      const ciz = (t) => { T = t; kayit.length = 0; c.save(); c.translate(-game.camera.x, -game.camera.y); ulkeDonatiCiz(c, 'arka'); ulkeDonatiCiz(c, 'on'); c.restore(); return kayit.map((im) => (kd ? kd.indexOf(im) : -1)).find((i) => i >= 0) ?? (kayit.includes(pim) ? 'statik' : null); };
      // kare dizisi zamanla oynar: ince adımlarla bütün kareler görülür, art arda kareler komşudur (döngüsel), bir kare en çok bir adım atlar
      const seri = []; for (let t = 0; t < 40; t += 0.02) seri.push(ciz(t));
      const goruldu = new Set(seri); const adim = [];
      for (let i = 1; i < seri.length; i++) { const d = (seri[i] - seri[i - 1] + q.eksN) % q.eksN; adim.push(d); }
      const hep = adim.every((d) => d === 0 || d === 1) || adim.every((d) => d === 0 || d === q.eksN - 1);
      const donusVar = seri.some((x, i) => i && x !== seri[i - 1]);
      const sarildi = adim.some((d, i) => (d === 1 && seri[i + 1] === 0) || (d === q.eksN - 1 && seri[i + 1] === q.eksN - 1));
      const donmeEks = donme;
      // az hareket: zamandan bağımsız tek kare
      const azO = window.yolculukAzHareket; window.yolculukAzHareket = () => true; const az1 = ciz(1), az2 = ciz(55.5); window.yolculukAzHareket = azO;
      // kareler yok: eski tek resim SABİT çizilir (zamanla değişmez), hata yok
      const gy = window.gorsel; delete q._kare;
      window.gorsel = (k) => (/-parca-k\d+$/.test(k) ? null : gy(k));
      const s1 = ciz(1), s2 = ciz(9.7), s3 = ciz(23.1), drawStatik = say;
      window.gorsel = gy;
      window.gorselKucuk = gk; performance.now = pnow;
      out[id] = { seri: [...new Set(seri)].join(), adim: [...new Set(adim)].join(), kare: q.eksN, sim: q.eksSim, uniq: goruldu.size, hep, donusVar, sarildi, donmeEks, az: az1 === az2, s: [s1, s2, s3], drawStatik, kdVar: !!kd };
    }
    return out;
  }, EKS);
  for (const id of EKS) {
    const o = sonuc[id];
    sina(`${id}: tür 'eks' donatı çizim denemesinde bulundu (ülke haritasında bölgelere düştü)`, () => { assert.ok(o && !o.yok, 'haritada yok'); assert.ok(o.kdVar, 'kare dizisi yüklenmedi'); });
    if (!o || o.yok) continue;
    sina(`${id}: kare zamanla değişir, bütün kareler görülür, döngüsel (n-1 → 0) ve her adım en çok 1 kare`, () => {
      assert.ok(o.donusVar, 'kare değişmiyor: ' + o.seri); assert.equal(o.uniq, o.kare, `${o.uniq}/${o.kare}`); assert.ok(o.hep, 'kareler komşu değil: ' + o.adim); assert.ok(o.sarildi, 'döngü kapanmıyor');
    });
    sina(`${id}: ekran düzleminde döndürme (ctx.rotate) uygulanmaz`, () => { assert.equal(o.donmeEks, 0); });
    sina(`${id}: az hareket açıkken zamandan bağımsız`, () => { assert.ok(o.az); });
    sina(`${id}: kareler silinince eski tek resim SABİT çizilir (zamanla değişmez), 2 drawImage`, () => {
      assert.deepEqual(o.s, ['statik', 'statik', 'statik']); assert.ok(o.drawStatik >= 6);
    });
  }

  // 3) 'don' donatılar hâlâ ekran düzleminde döner (doğru eksenli olanlar aynen)
  const don = await p.evaluate(async () => {
    __kur('TR'); gorselUlkeHazirla('TR'); await new Promise((r) => setTimeout(r, 1200));
    const q = (game._ulkeDonatilar || []).find((o) => o.tip === 'don');
    const a = ulkeDonatiHareket(q, 1, false).a, bb = ulkeDonatiHareket(q, 6, false).a;
    return { var: !!q, a, bb };
  });
  sina("'don' donatı (Su değirmeni) hâlâ döner", () => { assert.ok(don.var); assert.notEqual(don.a, don.bb); });

  // 4) Math.random yok
  sina('Math.random yok (oyun kodu, veri, Blender betikleri)', () => {
    for (const f of ['www/ulke-canli-donati.js', 'www/ulke-canli-donati-veri.js', 'araclar/donati_kare_ekle.py', ...fs.readdirSync(path.join(WWW, '..', 'araclar', 'blender')).filter((x) => x.endsWith('.py')).map((x) => `araclar/blender/${x}`)]) {
      assert.ok(!/Math\.random\s*\(/.test(fs.readFileSync(path.join(WWW, '..', f), 'utf8')), f);
    }
  });
  sina('sayfada hata yok', () => { assert.deepEqual(hatalar, []); });
} finally {
  await b.close();
  await new Promise((r) => sunucu.close(r));
}
for (const s of sonuclar) console.log(s);
if (sonuclar.some((s) => s.startsWith('✗'))) process.exit(1);
