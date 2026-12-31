// Hayalet Avcıları — SUR1 (12 Aralık 2026, kullanıcı: "2 a"): açık araçlarda (uçan halı, sepetli motor, ışık cipi) avcı aracın üstünde
// OTURARAK görünür; kapalı araçlar (tank, vakum, robot, hover, heli, zeplin) ve jet çanta (JET1/JET2) değişmez.
// Altyapı jet2.test.mjs ile aynıdır. Çalıştırma: node test/sur1.test.mjs   (Playwright + Chromium gerekir; WebGL için swiftshader)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const WWW = path.join(KOK, 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4', '.glb': 'model/gltf-binary' };
const sonuclar = [];
let basarisiz = 0;
function sina(ad, fn) {
  try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { basarisiz++; sonuclar.push(`✗ ${ad}: ${String(e.message).split('\n')[0]}`); }
}
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const hatalar = [];
const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true });
const p = await ctx.newPage();
p.on('pageerror', (e) => hatalar.push(e.stack || e.message));
await p.addInitScript(() => {
  localStorage.setItem('hayaletAvcilariDil', 'tr');
  localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
  localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
});
await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
await p.goto(adres, { waitUntil: 'load' });
await p.waitForFunction(() => typeof startGame === 'function' && typeof aracKur === 'function' && typeof aracBinici === 'function'
  && typeof aracSalinim === 'function' && window.UcAvci && UcAvci.hazir && UcAvci._test && typeof UcAvci._test.oturOlc === 'function', null, { timeout: 60000 });

// SUR2: cipte sürücü yine gizli (kapalı türler gibi sınanır)
const ACIK = ['hali', 'motor'];
const KAPALI = ['tank', 'cip', 'vakum', 'robot', 'hover', 'heli', 'zeplin', 'jet'];
const olc = await p.evaluate(({ ACIK, KAPALI }) => {
  const o = { tanim: {}, tur: {}, kapali: {} };
  for (const k of Object.keys(ARAC_TURLERI)) o.tanim[k] = ARAC_TURLERI[k].binici ? Object.assign({}, ARAC_TURLERI[k].binici) : null;
  if (game.running) endGame(false);
  startGame(); game.level = 5; game.ghosts = []; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9;
  const cv = document.createElement('canvas').getContext('2d');
  const asil = window.aracGovdeCiz;
  let sayac = [];
  window.aracGovdeCiz = function (c, T, yuk, ek) { sayac.push({ yuk, olcek: ek && ek.olcek }); };
  const ciz = (f) => { sayac = []; f(cv); return sayac.length; };
  const bin = (kod) => { const T = aracKur(true, kod); game.player.x = T.x; game.player.y = T.y; const bb = aracBin(); kameraAniKonumla(); return { T, bb }; };
  try {
    for (const kod of KAPALI) {
      if (kod === 'jet') continue;
      const { bb } = bin(kod); aracGuncelle(1 / 60, performance.now());
      o.kapali[kod] = { bindi: bb, gorunur: aracOyuncuGorunur(), binici: aracBinici() };
    }
    const YON = [0, Math.PI / 4, Math.PI / 2, 3 * Math.PI / 4, Math.PI, -Math.PI / 2];
    for (const kod of ACIK) {
      const { T, bb } = bin(kod);
      const tr = ARAC_TURLERI[kod], bi = tr.binici;
      for (let i = 0; i < 40; i++) aracGuncelle(1 / 60, performance.now());
      const now = performance.now();
      const r = { bindi: bb, gorunur: aracOyuncuGorunur(), binici: !!aracBinici(), ucar: !!tr.ucar, yuk: aracOyuncuYuk(now),
        bek: (T.yukA || 0) + aracSalinim(T, tr, now) + bi.dy, sal: aracSalinim(T, tr, now), yon: [] };
      for (const a of YON) {
        T.govdeA = a; T.taretA = a + 0.6; T.hedefA = a;
        aracGuncelle(1 / 60, performance.now());
        const P = game.player, ba = bi.bakis === 'taret' ? T.taretA : T.govdeA;
        r.yon.push({ px: P.x, py: P.y, ex: T.x + Math.cos(T.govdeA) * bi.ileri, ey: T.y + Math.sin(T.govdeA) * bi.ileri,
          aci3d: P.aci3d, eaci: Math.atan2(Math.cos(ba), Math.sin(ba)), govdeAci: Math.atan2(Math.cos(T.govdeA), Math.sin(T.govdeA)),
          sol: P.bakisSol, esol: Math.cos(ba) < 0 });
      }
      kameraAniKonumla();
      r.icAlt = ciz(aracCiz); r.icUst = ciz(aracUstCiz);
      if (kod === 'hali') {
        r.inildi = aracIn();
        if (!r.inildi) { aracOyuncuyuGeriVer(false); T.durum = 'park'; }
        kameraAniKonumla();
        r.parkAlt = ciz(aracCiz); r.parkUst = ciz(aracUstCiz);
      }
      o.tur[kod] = r;
    }
    const { T: J } = bin('jet');
    aracGuncelle(1 / 60, performance.now());
    sayac = []; aracCiz(cv); aracUstCiz(cv);
    o.jet = { cagri: sayac.map((s) => s.olcek), olcek: ARAC_TURLERI.jet.olcek, k: ARAC_JET_SIRT.k, binici: aracBinici(),
      gorunur: aracOyuncuGorunur(), yuk: aracOyuncuYuk(), yukA: J.yukA || 0 };
    aracIn();
  } finally { window.aracGovdeCiz = asil; }
  return o;
}, { ACIK, KAPALI });

const AVCI = ['kinkin', 'gul', 'fanatik'];
for (const ch of AVCI) await p.waitForFunction((c) => !!UcAvci._test.rigAl(c, 0, ''), ch, { timeout: 120000 });
const poz = await p.evaluate((AVCI) => {
  const o = {};
  for (const ch of AVCI) for (const tur of ['otur', 'oturAta']) {
    const k = ch + '/' + tur;
    try {
      const m = UcAvci._test.oturOlc(ch, 0, tur);
      const r = UcAvci._test.pozResmi(ch, 0, '', 4, 'ozel:' + tur, 0, false, 160);
      const cv = document.createElement('canvas'); cv.width = cv.height = 200;
      const ciz = UcAvci.ciz(cv.getContext('2d'), { charKey: ch, costumeIdx: 0, x: 100, y: 100, size: 70, aci: 0.5, kimlik: 'sur1-' + k, ozel: tur });
      o[k] = { m, png: !!(r && r.png), ciz };
    } catch (e) { o[k] = { hata: String((e && e.stack) || e) }; }
  }
  return o;
}, AVCI);

// SUR2: aynı rig üzerinde sırayla oturAta → otur → olağan çizim; oturAta'da ellerin omuzlara göre yeri (kök çerçevesi: ileri +Z, yukarı +Y)
const surme = await p.evaluate((AVCI) => {
  const o = {};
  for (const ch of AVCI) {
    try {
      const r = UcAvci._test.oturSilahOlc(ch, 0);
      o[ch] = r || { hata: 'ölçüm yok' };
    } catch (e) { o[ch] = { hata: String((e && e.stack) || e) }; }
  }
  return o;
}, AVCI);
// SUR2: cip ve tank modellerinin 'cam' malzemeleri; tankınki ham GLB rengiyle karşılaştırılır
await p.waitForFunction(() => !!window.Arac3D && Arac3D.hazir, null, { timeout: 60000 });
await p.evaluate(() => { Arac3D.yukle('tank'); Arac3D.yukle('cip'); });
await p.waitForFunction(() => Arac3D.hazirMi('tank') && Arac3D.hazirMi('cip'), null, { timeout: 60000 });
const cam = await p.evaluate(async () => {
  try {
    const renk = (c) => [c.r, c.g, c.b];
    const bul = (kod) => Arac3D.modeller[kod].dugum.hepsi.filter((m) => m.name === 'cam');
    const { GLTFLoader } = await import(new URL('lib/GLTFLoader.js', location.href).href);
    const gltf = await new Promise((coz, red) => new GLTFLoader().load(new URL('model/arac-tank.glb', location.href).href, coz, undefined, red));
    let ham = null;
    gltf.scene.traverse((n) => { if (!ham && n.isMesh && n.material && n.material.name === 'cam') ham = renk(n.material.color); });
    return { cip: bul('cip').map((m) => ({ renk: renk(m.userData.taban), em: renk(m.userData.emTaban) })), tank: bul('tank').map((m) => renk(m.userData.taban)), ham };
  } catch (e) { return { hata: String((e && e.stack) || e) }; }
});

const fark = (a, c) => Math.abs(Math.atan2(Math.sin(a - c), Math.cos(a - c)));
const enCok = (x, y) => { let m = 0; for (let i = 0; i < 3; i++) m = Math.max(m, Math.abs(x[i] - y[i])); return m; };

sina('a) halı ve motor binici tanımı geçerli; cipte (SUR2), kapalı türlerde ve jette yok', () => {
  for (const k of ACIK) {
    const t = olc.tanim[k];
    assert.ok(t, k);
    assert.ok(t.poz === 'otur' || t.poz === 'oturAta', `${k} poz ${t.poz}`);
    assert.ok(Number.isFinite(t.dy) && Number.isFinite(t.ileri), `${k} sayı`);
    assert.ok(t.bakis === 'govde' || t.bakis === 'taret', `${k} bakış ${t.bakis}`);
  }
  assert.equal(olc.tanim.motor.poz, 'oturAta');
  assert.equal(olc.tanim.hali.bakis, 'taret');
  assert.equal(olc.tanim.motor.bakis, 'govde');
  assert.ok(olc.kapali.cip, 'cip sınanmadı'); // SUR2: cipte aracOyuncuGorunur false (aşağıdaki döngü)
  for (const k of KAPALI) assert.equal(olc.tanim[k], null, k);
  for (const k of Object.keys(olc.kapali)) {
    const v = olc.kapali[k];
    assert.ok(v.bindi, `${k} binilemedi`);
    assert.equal(v.gorunur, false, `${k} avcı görünmemeli`);
    assert.equal(v.binici, null, `${k} binici`);
  }
});
sina('b) binicide aracOyuncuGorunur true, aracOyuncuYuk = yukA + salınım + dy (uçmayanlarda salınım 0)', () => {
  for (const k of ACIK) {
    const r = olc.tur[k];
    assert.ok(r.bindi && r.gorunur && r.binici, `${k}: ${JSON.stringify({ b: r.bindi, g: r.gorunur, bi: r.binici })}`);
    assert.ok(Math.abs(r.yuk - r.bek) < 1e-9, `${k}: yuk ${r.yuk} beklenen ${r.bek}`);
    if (!r.ucar) assert.equal(r.sal, 0, `${k} salınım`);
  }
});
sina('c) oyuncu konumu araç + ileri kayması; bakış gövde/taret kuralına uyar (6 yön)', () => {
  for (const k of ACIK) {
    let tarettenAyri = false;
    for (const y of olc.tur[k].yon) {
      assert.ok(Math.abs(y.px - y.ex) < 1e-6 && Math.abs(y.py - y.ey) < 1e-6, `${k}: konum ${y.px},${y.py} / ${y.ex},${y.ey}`);
      assert.ok(fark(y.aci3d, y.eaci) < 1e-6, `${k}: aci3d ${y.aci3d} / ${y.eaci}`);
      assert.equal(y.sol, y.esol, `${k}: bakisSol`);
      if (fark(y.aci3d, y.govdeAci) > 0.1) tarettenAyri = true;
    }
    if (olc.tanim[k].bakis === 'taret') assert.ok(tarettenAyri, `${k}: taret bakışı gövdeden ayrılmalı`);
  }
});
sina('d) içindeyken gövde aracCiz\'de bir kez, aracUstCiz\'de hiç; park halindeki halı üst katmanda', () => {
  for (const k of ACIK) {
    const r = olc.tur[k];
    assert.equal(r.icAlt, 1, `${k} aracCiz ${r.icAlt}`);
    assert.equal(r.icUst, 0, `${k} aracUstCiz ${r.icUst}`);
  }
  assert.equal(olc.tur.hali.parkAlt, 0, 'park halı aracCiz');
  assert.equal(olc.tur.hali.parkUst, 1, 'park halı aracUstCiz');
});
sina('e) otur/oturAta: üç avcıda çizim hatasız, uyluk alt noktası orijinde (±2), sonra iskelet eski açılarda', () => {
  for (const k of Object.keys(poz)) {
    const v = poz[k];
    assert.ok(!v.hata, `${k}: ${v.hata}`);
    assert.ok(v.m, `${k}: ölçüm yok`);
    assert.ok(v.png, `${k}: pişmiş resim yok`);
    assert.equal(v.ciz, true, `${k}: UcAvci.ciz`);
    assert.ok(Math.abs(v.m.otur.uylukAlt) <= 2, `${k}: uyluk alt ${v.m.otur.uylukAlt}`);
    assert.ok(enCok(v.m.otur.bacakSag, v.m.once.bacakSag) > 0.3, `${k}: bacak oturuşa geçmedi`);
    for (const ad of Object.keys(v.m.once)) {
      if (ad === 'kalcaY') { assert.ok(Math.abs(v.m.once.kalcaY - v.m.sonra.kalcaY) < 1e-4, `${k}: kalça y`); continue; }
      if (!v.m.once[ad]) continue;
      assert.ok(enCok(v.m.once[ad], v.m.sonra[ad]) < 1e-4, `${k}: ${ad} eski açıya dönmedi`);
    }
  }
});
sina('f) jet değişmedi: çanta bir kez, ölçek jet × 0,46, binici yok, yükseklik yalnız yukA', () => {
  const j = olc.jet;
  assert.equal(j.cagri.length, 1, `çağrı ${j.cagri.length}`);
  assert.ok(Math.abs(j.k - 0.46) < 1e-9, `k ${j.k}`);
  assert.ok(Math.abs(j.cagri[0] - j.olcek * 0.46) < 1e-9, `ölçek ${j.cagri[0]}`);
  assert.equal(j.binici, null);
  assert.equal(j.gorunur, true);
  assert.ok(Math.abs(j.yuk - j.yukA) < 1e-9, `yuk ${j.yuk} yukA ${j.yukA}`);
});
sina('g) arac.js ve uc-avci.js kodunda Math.random yok', () => {
  for (const ad of ['arac.js', 'uc-avci.js']) {
    assert.ok(!/Math\.random/.test(fs.readFileSync(path.join(WWW, ad), 'utf8').replace(/\/\/[^\n]*/g, '')), ad);
  }
});
sina('h) sayfa hatası yok', () => assert.equal(hatalar.length, 0, hatalar.slice(0, 2).join(' | ')));
sina('i) SUR2: halı ve motor binici ölçeği 0,85', () => {
  for (const k of ACIK) assert.equal(olc.tanim[k].olcek, 0.85, k);
});
sina('j) SUR2: oturAta iken silah gizli; otur ve olağan çizimde görünür (aynı rig, sırayla)', () => {
  for (const ch of AVCI) {
    const v = surme[ch];
    assert.ok(!v.hata, `${ch}: ${v.hata}`);
    assert.ok(v.silah, `${ch}: silah grubu yok`);
    assert.equal(v.ata, false, `${ch}: oturAta silah`);
    assert.equal(v.otur, true, `${ch}: otur silah`);
    assert.equal(v.olagan, true, `${ch}: olağan silah`);
  }
});
sina('k) SUR2: oturAta iken iki el omuzlarından önde ve aşağıda (gidonda)', () => {
  for (const ch of AVCI) {
    const v = surme[ch];
    assert.ok(!v.hata, `${ch}: ${v.hata}`);
    for (const e of v.el) {
      assert.ok(e.ez > e.sz, `${ch} el${e.ad}: önde değil (${e.ez} / ${e.sz})`);
      assert.ok(e.ey < e.sy, `${ch} el${e.ad}: aşağıda değil (${e.ey} / ${e.sy})`);
    }
  }
});
sina('l) SUR2: cip camı koyu füme (parlaklık < 0,2, ışıma ≈ 0); tank camı değişmedi', () => {
  assert.ok(!cam.hata, cam.hata);
  assert.ok(cam.cip.length > 0, 'cipte cam malzemesi yok');
  for (const m of cam.cip) {
    assert.ok(Math.max(m.renk[0], m.renk[1], m.renk[2]) < 0.2, `cip cam renk ${m.renk}`);
    assert.ok(m.em[0] + m.em[1] + m.em[2] < 1e-3, `cip cam ışıma ${m.em}`);
  }
  assert.equal(cam.tank.length > 0, !!cam.ham, 'tank cam malzemesi');
  for (const r of cam.tank) assert.ok(enCok(r, cam.ham) < 1e-6, `tank cam ${r} / ${cam.ham}`);
});

await b.close(); sunucu.close();
for (const s of sonuclar) console.log(s);
console.log(basarisiz ? `SUR1: ${sonuclar.length - basarisiz}/${sonuclar.length} — BAŞARISIZ` : `SUR1: ${sonuclar.length}/${sonuclar.length} geçti`);
process.exit(basarisiz ? 1 : 0);
