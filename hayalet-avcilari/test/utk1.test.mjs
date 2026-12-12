// Hayalet Avcıları — UTK1: boss giriş takı ülkeye göre değişir (kullanıcı: "Her ülkenin giriş tagı aynı çıkıyor. Giriş taglarını düzelt."; seçim "Ülkeye özgü 3B tak").
// Çalıştırma: node test/utk1.test.mjs   (PLAYWRIGHT_MODULE ve CHROMIUM ortam değişkenleri)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';
const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const WWW = path.join(KOK, 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4', '.glb': 'model/gltf-binary' };
const sonuclar = [];
async function sina(ad, fn) { try { await fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); } }
const sunucu = http.createServer((req, res) => {
  let u = decodeURIComponent(req.url.split('?')[0]);
  if (u === '/') u = '/index.html';
  const dosya = path.join(WWW, u);
  if (!dosya.startsWith(WWW)) { res.writeHead(403); res.end(); return; }
  fs.readFile(dosya, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'Content-Type': TUR[path.extname(dosya)] || 'application/octet-stream' }); res.end(d); });
});
await new Promise((r) => sunucu.listen(0, '127.0.0.1', r));
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined });
async function sayfaAc() {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  const p = await ctx.newPage();
  const hatalar = [];
  p.on('pageerror', (e) => hatalar.push(e.stack || e.message));
  await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick|workers\.dev|oyundar\.net/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof ulkeKodla === 'function' && typeof ulkeSirada === 'function' &&
    typeof yolculukTakResmi === 'function' && typeof yolculukTakTanim === 'function' && typeof yolculukTakYer === 'function' &&
    typeof yolculukKopruKutu === 'function' && typeof yolculukKopruTabloAnahtari === 'function' &&
    typeof yolculukYuruyebilir === 'function' && typeof render === 'function' && typeof gorsel === 'function' &&
    typeof gorselUlkeHazirla === 'function' && typeof _ulkeKoduBul === 'function' && typeof TAK_ULKE !== 'undefined');
  await p.waitForFunction(() => !!gorsel('tak-arka') && !!gorsel('tak-on'), null, { timeout: 90000 });
  return { p, ctx, hatalar };
}

const { p, ctx, hatalar } = await sayfaAc();

await p.evaluate(() => {
  window.__utkKur = (KOD) => {
    if (game.running) endGame(false);
    online.mode = null;
    startGame({ tur: true, ulke: ulkeKodla(KOD).sira });
    game.paused = true;
    game.ghosts = []; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9;
    game.player.invuln = 1e9; game.player.dead = false; game.player.dusus = null; game.player.gizli = false;
    return game;
  };
});

await sina('a) normal oyunda ortak taş tak (resmin kendisi)', async () => {
  const r = await p.evaluate(() => {
    if (game.running) endGame(false);
    online.mode = null;
    startGame();
    game.paused = true;
    game.dunyaTuru = false;
    return yolculukTakResmi('tak-arka') === gorsel('tak-arka') && yolculukTakResmi('tak-on') === gorsel('tak-on');
  });
  assert.ok(r);
});

await sina('b) Dünya Turu: her ülkede boyalı tuval, ülke başına önbellekli, boy aynı', async () => {
  const r = await p.evaluate(() => {
    const kodlar = [];
    for (let n = 1; n <= 51; n++) kodlar.push(ulkeSirada(n).kod);
    const nesne = {};
    for (const kod of ['TR', 'FR', 'JP', 'BR', 'EG']) {
      game.level = kodlar.indexOf(kod) + 1;
      game.dunyaTuru = true;
      const a = yolculukTakResmi('tak-arka'), o = yolculukTakResmi('tak-on');
      nesne[kod] = { tuval: a instanceof HTMLCanvasElement && o instanceof HTMLCanvasElement, ayni: yolculukTakResmi('tak-arka') === a,
        w: a.width, h: a.height, temelW: gorsel('tak-arka').naturalWidth, temelH: gorsel('tak-arka').naturalHeight };
    }
    return nesne;
  });
  for (const [kod, n] of Object.entries(r)) {
    assert.ok(n.tuval, `${kod}: tuval değil`); assert.ok(n.ayni, `${kod}: önbellek yok`);
    assert.equal(n.w, n.temelW, kod); assert.equal(n.h, n.temelH, kod);
  }
});

await sina('c) ülkelerin takları farklı renkte (5 ülkede en az 4 ayrı renk)', async () => {
  const r = await p.evaluate(() => {
    const ornek = (c) => {
      const x = c.getContext ? c.getContext('2d') : null; if (!x) return null;
      const v = x.getImageData(Math.floor(c.width * 0.2), Math.floor(c.height * 0.3), Math.floor(c.width * 0.6), Math.floor(c.height * 0.4)).data;
      let r = 0, g = 0, b = 0, n = 0;
      for (let i = 0; i < v.length; i += 4) if (v[i + 3] > 200) { r += v[i]; g += v[i + 1]; b += v[i + 2]; n++; }
      return n ? [Math.round(r / n), Math.round(g / n), Math.round(b / n), n] : null;
    };
    const kodlar = [];
    for (let n = 1; n <= 51; n++) kodlar.push(ulkeSirada(n).kod);
    const renk = {};
    for (const kod of ['TR', 'FR', 'JP', 'BR', 'EG']) {
      game.level = kodlar.indexOf(kod) + 1;
      game.dunyaTuru = true;
      renk[kod] = ornek(yolculukTakResmi('tak-arka'));
    }
    return renk;
  });
  const imza = Object.values(r).map((x) => { assert.ok(x, 'renk yok'); return x.slice(0, 3).map((v) => Math.round(v / 12)).join(','); });
  assert.ok(new Set(imza).size >= 4, JSON.stringify(r));
});

await sina('d) saydam kenarlar saydam kalır', async () => {
  const r = await p.evaluate(() => {
    const kodlar = [];
    for (let n = 1; n <= 51; n++) kodlar.push(ulkeSirada(n).kod);
    game.level = kodlar.indexOf('FR') + 1;
    game.dunyaTuru = true;
    const fr = yolculukTakResmi('tak-arka');
    const tc = document.createElement('canvas'); tc.width = fr.width; tc.height = fr.height;
    const tx = tc.getContext('2d'); tx.drawImage(gorsel('tak-arka'), 0, 0);
    const tv = tx.getImageData(0, 0, tc.width, tc.height).data, fv = fr.getContext('2d').getImageData(0, 0, fr.width, fr.height).data;
    let saydamUyumsuz = 0, saydamSayi = 0;
    for (let i = 3; i < tv.length; i += 4 * 7) { if (tv[i] === 0) { saydamSayi++; if (fv[i] !== 0) saydamUyumsuz++; } }
    return { saydamUyumsuz, saydamSayi };
  });
  assert.ok(r.saydamSayi > 100, String(r.saydamSayi)); assert.equal(r.saydamUyumsuz, 0);
});

await sina('e) yolculukTakTanim: normal TAK_RESIM; TR/JP ülke; tablo dışı TAK_RESIM', async () => {
  const r = await p.evaluate(() => {
    if (game.running) endGame(false);
    online.mode = null;
    startGame();
    game.paused = true;
    game.dunyaTuru = false;
    const normal = yolculukTakTanim() === TAK_RESIM;
    const ulkeler = {};
    for (const kod of ['TR', 'JP']) {
      window.__utkKur(kod);
      const a = yolculukTakTanim(), b = yolculukTakTanim();
      ulkeler[kod] = { ulke: a.ulke, arka: a.arka, w: a.w, h: a.h, ayni: a === b, veri: TAK_ULKE[kod] };
    }
    const kodlar = [];
    for (let n = 1; n <= 51; n++) kodlar.push(ulkeSirada(n).kod);
    const eksik = kodlar.filter((k) => !TAK_ULKE[k]);
    // 51 ülkenin hepsi tabloda: "tablo dışı" yolu, bir ülke geçici olarak tablodan çıkarılarak sınanır.
    const dis = kodlar.find((k) => k !== 'TR' && k !== 'JP');
    const sakla = TAK_ULKE[dis];
    delete TAK_ULKE[dis];
    let disSonuc;
    try { window.__utkKur(dis); disSonuc = yolculukTakTanim() === TAK_RESIM; } finally { TAK_ULKE[dis] = sakla; }
    const geriSonuc = yolculukTakTanim().ulke === dis;
    return { normal, ulkeler, dis, disSonuc, geriSonuc, eksik, toplam: Object.keys(TAK_ULKE).length };
  });
  assert.ok(r.normal);
  for (const kod of ['TR', 'JP']) {
    const u = r.ulkeler[kod];
    assert.equal(u.ulke, kod); assert.equal(u.arka, `tak-${kod}-arka`); assert.equal(u.w, u.veri.w); assert.equal(u.h, u.veri.h); assert.ok(u.ayni);
  }
  assert.deepEqual(r.eksik, [], 'tak tablosunda eksik ülke'); assert.equal(r.toplam, 51);
  assert.ok(r.dis); assert.ok(r.disSonuc, 'tablo dışı ülke ortak taka dönmeli'); assert.ok(r.geriSonuc, 'tabloya geri konan ülke kendi takını almalı');
});

await sina('f) her TAK_ULKE ülkesi: yer, önbellek, köprü sağı, katı ayaklar, geçit', async () => {
  const kodlar = await p.evaluate(() => Object.keys(TAK_ULKE));
  for (const KOD of kodlar) {
    const r = await p.evaluate((KOD) => {
      window.__utkKur(KOD);
      const d = game._yolculukDuzen;
      const t1 = yolculukTakYer(d);
      const t2 = yolculukTakYer(d);
      delete d._tak;
      const t3 = yolculukTakYer(d);
      const temiz = (t) => { const { tanim, ...q } = t; return q; };
      const g = d.zones[d.zones.length - 1];
      const K = yolculukKopruKutu(yolculukKopruTabloAnahtari(), (g.x0 + g.x1) / 2, g.cy);
      const arkaSag = t1.arka.x - t1.arka.rx > K.x + K.w;
      const arkaKati = yolculukYuruyebilir(t1.arka.x, t1.arka.y, 22) === false;
      const onKati = yolculukYuruyebilir(t1.on.x, t1.on.y, 22) === false;
      game.kopruAcik = new Array(d.zones.length).fill(true);
      game._kopruAnim = {};
      let gecit = true;
      const x0 = g.x1 + 10, x1 = t1.on.x + 120;
      for (let i = 0; i < 40; i++) {
        const x = x0 + (x1 - x0) * i / 39;
        if (!yolculukYuruyebilir(x, g.cy, 22)) { gecit = false; break; }
      }
      const orta = yolculukYuruyebilir(t1.cx, g.cy, 22);
      return { w: t1.w, ayni: t1 === t2, tekrar: JSON.stringify(temiz(t1)) === JSON.stringify(temiz(t3)), arkaSag, arkaKati, onKati, gecit, orta };
    }, KOD);
    assert.equal(r.w, await p.evaluate((KOD) => TAK_ULKE[KOD].w, KOD), KOD);
    assert.ok(r.ayni, `${KOD}: önbellek`); assert.ok(r.tekrar, `${KOD}: yeniden hesap`); assert.ok(r.arkaSag, `${KOD}: köprü sağı`);
    assert.ok(r.arkaKati, `${KOD}: arka katı`); assert.ok(r.onKati, `${KOD}: on katı`); assert.ok(r.gecit, `${KOD}: geçit`); assert.ok(r.orta, `${KOD}: orta`);
  }
});

await sina('g) belirlenim resimden bağımsız: TR yeri resimler silinince aynı', async () => {
  const r = await p.evaluate(() => {
    window.__utkKur('TR');
    const d = game._yolculukDuzen;
    const t1 = yolculukTakYer(d);
    const temiz = (t) => { const { tanim, ...q } = t; return q; };
    const a = GORSEL['tak-TR-arka'], o = GORSEL['tak-TR-on'];
    delete GORSEL['tak-TR-arka']; delete GORSEL['tak-TR-on'];
    delete d._tak;
    const t2 = yolculukTakYer(d);
    GORSEL['tak-TR-arka'] = a; GORSEL['tak-TR-on'] = o;
    return { ayni: JSON.stringify(temiz(t1)) === JSON.stringify(temiz(t2)), t1: temiz(t1), t2: temiz(t2) };
  });
  assert.ok(r.ayni, JSON.stringify(r));
});

await sina('h) çizim: TR ülke resimleri çizilir, ortak tak ve boyalı tuval çizilmez', async () => {
  await p.evaluate(() => gorselUlkeHazirla('TR'));
  await p.waitForFunction(() => !!gorsel('tak-TR-arka') && !!gorsel('tak-TR-on'), null, { timeout: 90000 });
  const r = await p.evaluate(() => {
    window.__utkKur('TR');
    const d = game._yolculukDuzen;
    const t = yolculukTakYer(d);
    const g = d.zones[d.zones.length - 1];
    game.player.x = t.cx; game.player.y = g.cy;
    const W = game.W || 360, H = game.H || 640;
    if (game.camera) { game.camera.x = t.cx - W / 2; game.camera.y = g.cy - H / 2; }
    for (const k of Object.keys(game)) if (k.startsWith('cam') && game[k] && typeof game[k] === 'object') {
      if ('x' in game[k]) game[k].x = t.cx - W / 2;
      if ('y' in game[k]) game[k].y = g.cy - H / 2;
    }
    const kayit = { src: [], kaynak: [] };
    const proto = CanvasRenderingContext2D.prototype;
    const eski = proto.drawImage;
    proto.drawImage = function (im, ...a) {
      if (im && im.src) kayit.src.push(im.src);
      if (im && im.dataset && im.dataset.kaynak) kayit.kaynak.push(im.dataset.kaynak);
      return eski.call(this, im, ...a);
    };
    try { render(); } finally { proto.drawImage = eski; }
    return kayit;
  });
  const src = r.src.map((s) => s.split('/').pop());
  assert.ok(src.includes('tak-TR-arka.webp'), JSON.stringify(src));
  assert.ok(src.includes('tak-TR-on.webp'), JSON.stringify(src));
  assert.ok(!src.includes('tak-arka.webp'), JSON.stringify(src));
  assert.equal(r.kaynak.filter((k) => k.includes('tak-')).length, 0, JSON.stringify(r.kaynak));
});

await sina('i) resim yüklenmemişken çizilmez: TR arka silinince hiçbiri çizilmez', async () => {
  const r = await p.evaluate(() => {
    window.__utkKur('TR');
    const d = game._yolculukDuzen;
    const t = yolculukTakYer(d);
    const g = d.zones[d.zones.length - 1];
    game.player.x = t.cx; game.player.y = g.cy;
    const W = game.W || 360, H = game.H || 640;
    if (game.camera) { game.camera.x = t.cx - W / 2; game.camera.y = g.cy - H / 2; }
    const a = GORSEL['tak-TR-arka'];
    delete GORSEL['tak-TR-arka'];
    const kayit = { src: [], kaynak: [] };
    const proto = CanvasRenderingContext2D.prototype;
    const eski = proto.drawImage;
    proto.drawImage = function (im, ...a) {
      if (im && im.src) kayit.src.push(im.src);
      if (im && im.dataset && im.dataset.kaynak) kayit.kaynak.push(im.dataset.kaynak);
      return eski.call(this, im, ...a);
    };
    try { render(); } finally { proto.drawImage = eski; GORSEL['tak-TR-arka'] = a; }
    return kayit;
  });
  const src = r.src.map((s) => s.split('/').pop());
  assert.ok(!src.some((s) => s.includes('tak-TR')), JSON.stringify(src));
  assert.ok(!src.includes('tak-arka.webp'), JSON.stringify(src));
  assert.equal(r.kaynak.filter((k) => k.includes('tak-')).length, 0, JSON.stringify(r.kaynak));
});

await sina('j) gorsel.js: _ulkeKoduBul tak-<KOD>-arka|on', async () => {
  const r = await p.evaluate(() => ({
    tr: _ulkeKoduBul('tak-TR-arka'), jp: _ulkeKoduBul('tak-JP-on'),
    arka: _ulkeKoduBul('tak-arka'), on: _ulkeKoduBul('tak-on'),
  }));
  assert.equal(r.tr, 'TR'); assert.equal(r.jp, 'JP'); assert.equal(r.arka, ''); assert.equal(r.on, '');
});

await sina('k) veri bütünlüğü: dosyalar, GORSEL_LISTESI, kutular, index sırası', async () => {
  const kod = fs.readFileSync(path.join(WWW, 'tak-ulke-veri.js'), 'utf8');
  const TAK_ULKE = vm.runInNewContext(kod + '\nTAK_ULKE', {});
  const liste = await p.evaluate(() => Object.keys(GORSEL_LISTESI));
  for (const KOD of Object.keys(TAK_ULKE)) {
    assert.ok(fs.existsSync(path.join(WWW, 'gorsel', `tak-${KOD}-arka.webp`)), `${KOD} arka dosya`);
    assert.ok(fs.existsSync(path.join(WWW, 'gorsel', `tak-${KOD}-on.webp`)), `${KOD} on dosya`);
    assert.ok(liste.includes(`tak-${KOD}-arka`), `${KOD} arka liste`);
    assert.ok(liste.includes(`tak-${KOD}-on`), `${KOD} on liste`);
    for (const alan of ['arkaKutular', 'onKutular']) {
      const kutular = TAK_ULKE[KOD][alan];
      assert.ok(Array.isArray(kutular) && kutular.length > 0, `${KOD} ${alan} boş`);
      for (const kutu of kutular) {
        assert.ok(Array.isArray(kutu) && kutu.length === 4, `${KOD} ${alan} kutu`);
        const [x, y, bw, bh] = kutu;
        assert.ok(x >= 0 && y >= 0 && x + bw <= TAK_ULKE[KOD].w && y + bh <= TAK_ULKE[KOD].h, `${KOD} ${alan} ${kutu}`);
      }
    }
  }
  const html = fs.readFileSync(path.join(WWW, 'index.html'), 'utf8');
  const p1 = html.indexOf('<script src="tak-ulke-veri.js"></script>');
  const p2 = html.indexOf('<script src="yolculuk.js"></script>');
  assert.ok(p1 >= 0 && p2 >= 0 && p1 < p2, 'index sırası');
});

await sina('l) kaynak: Math.random yok; UTK1 var', async () => {
  const r = await p.evaluate(() => ({ tanim: yolculukTakTanim.toString(), resmi: yolculukTakResmi.toString() }));
  assert.ok(!r.tanim.includes('Math.random')); assert.ok(!r.resmi.includes('Math.random'));
  const yol = fs.readFileSync(path.join(WWW, 'yolculuk.js'), 'utf8');
  assert.ok(yol.includes('UTK1'));
});

await sina('m) sayfa hatası yok', () => assert.deepEqual(hatalar, []));

await ctx.close();
for (const s of sonuclar) console.log(s);
await b.close();
sunucu.close();
const bas = sonuclar.filter((s) => s.startsWith('✗')).length;
console.log(`utk1: ${sonuclar.length - bas}/${sonuclar.length}`);
if (bas) process.exit(1);
