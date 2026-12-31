// Hayalet Avcıları DON3: ülkeye özel hareketli donatılar (51 ülke × 3 donatı = 306 resim) — çevrimdışı sınama.
// Yerleşim tohumludur (Math.random yok, her cihazda aynı), çarpışmasızdır, yolu/yuvayı/geçidi kapatmaz; ekran dışı çizilmez;
// az harekette hareket durur; resim yoksa çizilmez. Çalıştırma: node test/don3.test.mjs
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
  await p.waitForFunction(() => typeof startGame === 'function' && typeof yolculukHaritaKur === 'function' && typeof ulkeDonatiKur === 'function');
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

  const tumKodlar = await p.evaluate(() => ULKELER.map((u) => u.kod));
  assert.equal(tumKodlar.length, 51);
  const kodlar = process.env.DON3_KOD ? process.env.DON3_KOD.split(',') : tumKodlar; // geliştirme: DON3_KOD=TR,UA yalnız o ülkeleri sınar

  // 1) 51 ülke × 3 donatı × (gövde + parça): dosya, liste girdisi, bağlantı noktası, veri tablosu
  const L = await p.evaluate(() => ({ liste: GORSEL_LISTESI, bag: DONATI_PARCA, veri: ULKE_DONATI_VERI }));
  sina('51 ülkenin 3 donatısının gövde ve parça resmi var (dosya, liste, bağlantı noktası, veri)', () => {
    const eksik = [];
    for (const k of kodlar) {
      const v = L.veri[k];
      if (!v || v.length !== 3) { eksik.push(`${k}: veri`); continue; }
      for (let n = 1; n <= 3; n++) {
        if (!L.bag[`${k.toLowerCase()}-${n}`]) eksik.push(`${k}-${n}: bağlantı`);
        for (const ad of ['govde', 'parca']) {
          const a = `donati-${k.toLowerCase()}-${n}-${ad}`;
          if (!fs.existsSync(path.join(WWW, 'gorsel', `${a}.webp`)) || !L.liste[a]) eksik.push(a);
        }
      }
    }
    assert.deepEqual(eksik, [], `eksik: ${eksik.slice(0, 8).join(', ')}`);
  });
  sina('donatı resimleri görünür boyda 2-3× net (gövde + parça birleşik yüksekliği = boy × 3)', () => {
    const MF = { don: 0.5, eks: 0.5, sal: 0, yal: 1, bob: 0.5, yuk: 1, dus: 0, kay: 0.5 };
    for (const k of kodlar) L.veri[k].forEach((v, i) => {
      const g = L.liste[`donati-${k.toLowerCase()}-${i + 1}-govde`], pr = L.liste[`donati-${k.toLowerCase()}-${i + 1}-parca`], bag = L.bag[`${k.toLowerCase()}-${i + 1}`];
      const y0 = bag[1] * g[1] - MF[v[1]] * pr[1], H = Math.max(g[1], y0 + pr[1]) - Math.min(0, y0);
      assert.ok(Math.abs(H - v[2] * 3) <= 3, `${k}-${i + 1}: ${H} / ${v[2] * 3}`);
    });
  });

  // 2) Tembel yükleme: ülkeye bağlı, açılışta yüklenmez; genel donatı resimleri etkilenmez
  const tembel = await p.evaluate(() => ({ kod: _ulkeKoduBul('donati-tr-1-govde'), kod2: _ulkeKoduBul('donati-jp-3-parca'), genel: _ulkeKoduBul('donati-fici'), yukluMu: !!GORSEL['donati-jp-1-govde'] }));
  sina('donati-<kod>-<n>-govde|parca ülke resmi gibi tembel yüklenir; donati-fici etkilenmez', () => {
    assert.equal(tembel.kod, 'TR'); assert.equal(tembel.kod2, 'JP'); assert.equal(tembel.genel, ''); assert.equal(tembel.yukluMu, false);
  });

  // 3) Her ülke: her bölgede ≥ 2 donatı; yürüme yolunu, yuvayı, geçidi, suyu, duvarı kapatmaz; bütün kutular harita içinde
  const harita = await p.evaluate((kodlar) => {
    const cikti = [];
    for (const k of kodlar) {
      __kur(1, k);
      const d = game._yolculukDuzen, A = YOLCULUK_AYAR, L = game._ulkeDonatilar || [];
      const bolge = {}; for (const q of L) bolge[q.bolge] = (bolge[q.bolge] || 0) + 1;
      const ac = (a, c, pay) => a.x < c.x + c.w + pay && a.x + a.w + pay > c.x && a.y < c.y + c.h + pay && a.y + a.h + pay > c.y;
      const sorun = [];
      for (const q of L) {
        const z = d.zones[q.bolge - 1], K = q.kutu, oncekiCy = q.bolge === 1 ? A.worldH / 2 : d.zones[q.bolge - 2].gate.cy;
        if (yolculukYasakKutu(K.x, K.y, K.w, K.h, d, z, oncekiCy)) sorun.push(`koridor ${q.bolge}`);
        if (yolculukMeydanda(q.x, q.y, z, K.w, K.h)) sorun.push(`meydan ${q.bolge}`);
        if (game.yuvalar.some((y) => { const g = yolculukYuvaAgzi(y); return Math.hypot(g.x - q.x, g.y - q.y) < 90 || Math.hypot(y.x - q.x, y.y - q.y) < 80; })) sorun.push(`yuva ${q.bolge}`);
        if ([game.walls, game.waters, game.spikes, game.lavas].some((a) => a.some((o) => ac(K, o, 0)))) sorun.push(`engel ${q.bolge}`);
        if (d.zones.some((zz) => K.x < zz.gate.x1 + 100 && K.x + K.w > zz.gate.x0 - 100 && K.y < zz.gate.bridgeY1 + 100 && K.y + K.h > zz.gate.bridgeY0 - 100)) sorun.push(`gecit ${q.bolge}`);
        if (K.x < 0 || K.y < 0 || K.x + K.w > A.worldW || K.y + K.h > A.worldH) sorun.push(`harita ${q.bolge}`);
      }
      // üst üste binme (kendi aralarında)
      for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) if (ac(L[i].kutu, L[j].kutu, 0)) sorun.push(`ust-uste ${i}/${j}`);
      // yolun açık kalması: başlangıçtan arenaya (köprüler açık) ve ulaşılır yuva sayısı
      const acik = game.kopruAcik.slice(); game.kopruAcik = new Array(A.zoneCount).fill(true);
      const bas = yolculukBaslangic(), yol = yolculukYolVarMi(bas.x, bas.y, A.worldW - A.startW, A.worldH / 2);
      game.kopruAcik = acik;
      cikti.push({ k, bolge, toplam: L.length, sorun, yol, ulasilir: game.yuvalar.filter((y) => y.ulasilir).length, tipler: [...new Set(L.map((q) => q.n))] });
    }
    return cikti;
  }, kodlar);
  sina('her ülkede her bölgeye ≥ 2 donatı düşer (6 bölge)', () => {
    const az = harita.filter((s) => [1, 2, 3, 4, 5, 6].some((i) => (s.bolge[i] || 0) < 2));
    assert.ok(az.length === 0, 'az: ' + az.map((s) => `${s.k}:${JSON.stringify(s.bolge)}`).join(' | '));
  });
  sina('donatılar yürüme koridorunu, yuvayı, geçidi, suyu ve duvarı kapatmaz; birbirine binmez', () => {
    const hatali = harita.filter((s) => s.sorun.length);
    assert.ok(hatali.length === 0, hatali.map((s) => `${s.k}: ${s.sorun.slice(0, 3)}`).join(' | '));
  });
  sina('başlangıçtan arenaya yol açık ve yuvaların çoğu ulaşılır; ülkenin 3 donatısı da kullanılır', () => {
    assert.ok(harita.every((s) => s.yol), harita.filter((s) => !s.yol).map((s) => s.k).join());
    assert.ok(harita.every((s) => s.ulasilir >= 20), harita.filter((s) => s.ulasilir < 20).map((s) => `${s.k}:${s.ulasilir}`).join());
    assert.ok(harita.every((s) => s.tipler.length === 3), harita.filter((s) => s.tipler.length !== 3).map((s) => s.k).join());
  });

  // 4) Belirlenim: iki kurulumda aynı yerleşim, faz ve tür (çevrimiçinde her cihaz aynı görür)
  const iki = await p.evaluate((ks) => {
    const al = (k) => { __kur(1, k); return (game._ulkeDonatilar || []).map((q) => [q.n, Math.round(q.x), Math.round(q.y), q.bolge, q.faz.toFixed(5), q.yon].join(':')).join('|'); };
    return ks.map((k) => [al(k), al(k)]);
  }, process.env.DON3_KOD ? kodlar.slice(0, 3) : ['TR', 'JP', 'KE', 'AR', 'US', 'IN']);
  sina('aynı ülke iki kurulumda aynı donatı yerleşimini verir', () => { for (const [a, c] of iki) { assert.ok(a.length > 0); assert.equal(a, c); } });
  const yuklu = await p.evaluate(async () => {
    __kur(1, 'TR'); const once = (game._ulkeDonatilar || []).map((q) => [q.n, Math.round(q.x), Math.round(q.y)].join(':')).join('|');
    gorselUlkeHazirla('TR'); await new Promise((r) => setTimeout(r, 800));
    __kur(1, 'TR'); const sonra = (game._ulkeDonatilar || []).map((q) => [q.n, Math.round(q.x), Math.round(q.y)].join(':')).join('|');
    return { once, sonra, resim: !!GORSEL['donati-tr-1-govde'] };
  });
  sina('resim yüklendikten sonra da aynı yerleşim (belirlenim yüklemeden bağımsız)', () => { assert.ok(yuklu.resim); assert.equal(yuklu.once, yuklu.sonra); });

  // 5) Çizim: ekran dışı çizilmez; görünür donatı başına ≤ 2 drawImage; resim yoksa hiç çizilmez; az harekette hareket durur
  const cizim = await p.evaluate(async (ks) => {
    __kur(1, ks);
    gorselUlkeHazirla(ks); await new Promise((r) => setTimeout(r, 1200));
    const cv = document.createElement('canvas'); cv.width = 390; cv.height = 844; const c = cv.getContext('2d');
    let say = 0; const asil = c.drawImage.bind(c); c.drawImage = (...a) => { say++; return asil(...a); };
    const sahne = (cx, cy) => { game.camera.x = cx; game.camera.y = cy; game.W = 390; game.H = 844; say = 0; c.save(); c.translate(-cx, -cy); ulkeDonatiCiz(c, 'arka'); ulkeDonatiCiz(c, 'on'); c.restore(); return say; };
    const L = game._ulkeDonatilar, q = L[0];
    const gorunur = (cx, cy) => L.filter((o) => !(o.kutu.x + o.kutu.w < cx || o.kutu.x > cx + 390 || o.kutu.y + o.kutu.h < cy || o.kutu.y > cy + 844)).length;
    // 1) donatı çevresi
    const cx = q.x - 195, cy = q.y - 420, n1 = gorunur(cx, cy), ciz1 = sahne(cx, cy);
    // 2) ekran dışı: dünyanın dışında bir kamera
    const dis = sahne(-5000, -5000);
    // 3) resim yok
    const yedek = window.gorsel; window.gorsel = () => null; const yok = sahne(cx, cy); window.gorsel = yedek;
    // 4) az hareket: açı ve ofset zamandan bağımsız
    const sabit = L.every((o) => { const a = ulkeDonatiHareket(o, 1, true), ax = [a.x, a.y, a.a, a.al, a.ol].join(); const b = ulkeDonatiHareket(o, 77.7, true); return ax === [b.x, b.y, b.a, b.al, b.ol].join(); });
    const oynar = L.some((o) => { const a = ulkeDonatiHareket(o, 1, false), ax = [a.x, a.y, a.a, a.al].join(); const b = ulkeDonatiHareket(o, 2.3, false); return ax !== [b.x, b.y, b.a, b.al].join(); });
    // 5) bütün hareket türleri sonlu sayı verir; açılar sınırlı (don hariç)
    const sayilar = L.every((o) => { const h = ulkeDonatiHareket(o, 12.3, false); return [h.x, h.y, h.a, h.al, h.ol].every(Number.isFinite) && (o.tip === 'don' || Math.abs(h.a) < 0.3); });
    return { n1, ciz1, dis, yok, sabit, oynar, sayilar, toplam: L.length };
  }, kodlar[0]);
  sina('görünür donatı başına en çok 2 drawImage (gövde + parça)', () => { assert.ok(cizim.n1 >= 1); assert.ok(cizim.ciz1 >= cizim.n1 && cizim.ciz1 <= cizim.n1 * 2, `${cizim.ciz1} / ${cizim.n1}`); });
  sina('ekran dışındaki donatılar çizilmez', () => { assert.equal(cizim.dis, 0); });
  sina('resim yoksa donatı hiç çizilmez (kod yedeği yok)', () => { assert.equal(cizim.yok, 0); });
  sina('az hareket açıkken hareket durur; kapalıyken oynar', () => { assert.ok(cizim.sabit); assert.ok(cizim.oynar); });
  sina('hareket sayıları sonlu, sallanma açıları sınırlı', () => { assert.ok(cizim.sayilar); });

  // 6) Klasik mod (Dünya Turu dışı): donatı yok
  const klasik = await p.evaluate(() => { __kur(3); return (game._ulkeDonatilar || []).length; });
  sina('klasik modda ülke donatısı yok', () => { assert.equal(klasik, 0); });

  sina('sayfada hata yok', () => { assert.deepEqual(hatalar, []); });
} finally {
  await b.close();
  await new Promise((r) => sunucu.close(r));
}
for (const s of sonuclar) console.log(s);
if (sonuclar.some((s) => s.startsWith('✗'))) process.exit(1);
