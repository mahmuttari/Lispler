// Hayalet Avcıları AVC1: avcı GLB modelleri (Kinkin pilot; AVCI_GLB listesi) — çevrimdışı sınama.
// Sınananlar: tek liste ve kostüm tablosunun güncelliği, GLB yüklenince rig'in GLB'den kurulması ve eklem adlarının eşleşmesi, kostüm düğümleri
// ve renkleri (her kostüm ayrı Meshy modeli: dokulu toon; MSH3), klip animasyonu, pişirme kare sayıları, dosya yokken kod iskeleti yedeği, geç gelen GLB'nin geçişi, konsol/sayfa hatası yok.
// Çalıştırma: node test/avci-glb.test.mjs   (Playwright + Chromium; ağ gerekmez)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const WWW = path.join(KOK, 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const CHROMIUM = process.env.CHROMIUM || '/opt/pw-browsers/chromium';
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4', '.glb': 'model/gltf-binary' };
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
const kaynak = fs.readFileSync(path.join(WWW, 'uc-avci.js'), 'utf8');
const glbJson = (ad) => { const b = fs.readFileSync(path.join(WWW, 'model', ad + '.glb')); return JSON.parse(b.toString('utf8', 20, 20 + b.readUInt32LE(12))); };

// 1) Kaynak: tek liste, kostüm tablosu
// MSH2: Kinkin'e ek 12 karakterin Meshy modeli (yalnız kostüm 1; öteki kostümler kod iskeleti)
const MESHY12 = ['veryi', 'kornet', 'mark', 'kent', 'ponko', 'gul', 'rani', 'beti', 'fanatik', 'silsen', 'sercin', 'bot'];
const TUM = ['kinkin', ...MESHY12];
// MSH3: kostüm 2/3'ü kendi Meshy modeli olan avcılar (avci-<kod>-<n>.glb); ötekilerin kostüm 2/3'ü kod iskeleti
// MSH4: silsen ve sercin dahil 12 avcının 2. ve 3. kostümü Meshy; bot'un öteki kostümleri Dünya Turu ülke botları (kod iskeleti)
const KOSTUMLU = TUM.filter((k) => k !== 'bot');
const KOSTUM_DOSYA = KOSTUMLU.flatMap((k) => [`${k}-2`, `${k}-3`]); // MSH4: silsen-3 ve sercin-3 de Meshy (24 kostüm)
const TUM_DOSYA = [...TUM, ...KOSTUM_DOSYA].sort();
sina('AVCI_GLB tek listede: kinkin + 12 Meshy karakteri', () => {
  const m = kaynak.match(/const AVCI_GLB = \{([^}]*)\};/);
  assert.ok(m, 'AVCI_GLB yok');
  assert.deepEqual([...m[1].matchAll(/(\w+)\s*:\s*true/g)].map((x) => x[1]), TUM);
  const k1 = kaynak.match(/const AVCI_GLB_YALNIZ_K1 = \{([^}]*)\};/);
  assert.ok(k1, 'AVCI_GLB_YALNIZ_K1 yok');
  assert.deepEqual([...k1[1].matchAll(/(\w+)\s*:\s*true/g)].map((x) => x[1]), MESHY12);
});
sina('12 Meshy GLB: tek malzeme ten_doku + kontur, yalnız baseColor, iskelet/animasyon yok, her biri ≤ 1,2 MB', () => {
  for (const k of MESHY12) {
    const j = glbJson('avci-' + k);
    assert.deepEqual(j.materials.map((m) => m.name).sort(), ['kontur', 'ten_doku'], k);
    const mt = j.materials.find((m) => m.name === 'ten_doku');
    assert.ok(mt.pbrMetallicRoughness.baseColorTexture && !mt.normalTexture, k);
    assert.ok(!j.skins && !j.animations, k);
    assert.ok(fs.statSync(path.join(WWW, 'model', `avci-${k}.glb`)).size <= 1.2 * 1024 * 1024, k);
  }
});
sina('AVCI_KOSTUM bloğu araclar/blender/avci_*.py KOSTUM sözlükleriyle güncel (avci_kostum_uret.py --kontrol)', () => {
  execFileSync('python3', [path.join(KOK, 'araclar', 'avci_kostum_uret.py'), '--kontrol'], { stdio: 'pipe' });
});
sina('AVCI_GLB_DOSYA: bot dışındaki 12 avcının kostüm 2/3\'ü kendi Meshy modeli (avci-<kod>-<n>, dosyalar mevcut)', () => {
  const m = kaynak.match(/const AVCI_GLB_DOSYA = \{(.*?)\};/s);
  assert.ok(m, 'AVCI_GLB_DOSYA yok');
  const ad = [...m[1].matchAll(/"(avci-[\w-]+)"/g)].map((x) => x[1]);
  assert.deepEqual(ad, KOSTUM_DOSYA.map((d) => 'avci-' + d));
  for (const d of ad) assert.ok(fs.existsSync(path.join(WWW, 'model', d + '.glb')), d);
});
sina('24 kostüm GLB: tek malzeme ten_doku + kontur, yalnız baseColor, iskelet/animasyon/kostüm düğümü yok, her biri ≤ 1,2 MB', () => {
  for (const d of KOSTUM_DOSYA) {
    const j = glbJson('avci-' + d);
    assert.deepEqual(j.materials.map((m) => m.name).sort(), ['kontur', 'ten_doku'], d);
    assert.ok(!j.skins && !j.animations, d);
    assert.ok(!j.nodes.some((n) => n.extras && n.extras.kostum !== undefined), d);
    assert.ok(fs.statSync(path.join(WWW, 'model', `avci-${d}.glb`)).size <= 1.2 * 1024 * 1024, d);
  }
});
sina('avci-kinkin.glb (Meshy): tek malzeme ten_doku, yalnız baseColor dokusu, iskelet ve animasyon yok, boyut ≤ 1,2 MB', () => {
  const j = glbJson('avci-kinkin');
  assert.deepEqual(j.materials.map((m) => m.name).sort(), ['kontur', 'ten_doku']);
  const mt = j.materials.find((m) => m.name === 'ten_doku');
  assert.ok(mt && mt.pbrMetallicRoughness.baseColorTexture && !mt.normalTexture && !mt.pbrMetallicRoughness.metallicRoughnessTexture);
  assert.ok(!j.skins && !j.animations);
  assert.ok(fs.statSync(path.join(WWW, 'model', 'avci-kinkin.glb')).size <= 1.2 * 1024 * 1024);
});

async function sayfaAc(b, { engelle = false, tut = false } = {}) {
  const hatalar = [];
  let birak = () => {};
  const kapi = new Promise((r) => { birak = r; });
  const p = await b.newPage({ viewport: { width: 844, height: 390 } });
  p.on('pageerror', (e) => hatalar.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|Firebase SDK/.test(m.text())) hatalar.push(m.text()); });
  await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  if (engelle) await p.route(/\/model\/avci-.*\.glb/, (r) => r.abort());
  else if (tut) await p.route(/\/model\/avci-.*\.glb/, async (r) => { await kapi; r.continue().catch(() => {}); }); // GLB isteği birak() çağrılana dek tutulur
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && !!window.UcAvci && window.UcAvci.hazir === true, null, { timeout: 20000 });
  return { p, hatalar, birak };
}
const ciz = (p, kost) => p.evaluate((kost) => {
  const c = document.createElement('canvas'); c.width = 440; c.height = 480;
  const ctx = c.getContext('2d');
  const ok = UcAvci.ciz(ctx, { charKey: 'kinkin', costumeIdx: kost, x: 220, y: 340, size: 100, aci: 0, aimRaise: 0.5, kimlik: `g-${kost}`, onizleme: true });
  const d = ctx.getImageData(0, 0, 440, 480).data;
  let dolu = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 128) dolu++;
  return { ok, dolu };
}, kost);

const b = await chromium.launch({ executablePath: CHROMIUM, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  // 2) GLB yüklenir, rig GLB'den
  const A = await sayfaAc(b);
  // GLB'ler avcı ilk çizildiğinde (iskelet kurulurken) istenir: önce her birinin rig'i istenir, sonra yüklenmeleri beklenir
  // MSH3: yalnız çizilen kostümün modeli yüklenir; önce yalnız kostüm 1 istenir, kostüm dosyaları istenmemiş olmalı
  const yalnizK1 = await A.p.evaluate(async (t) => { for (const k of t) window.UcAvci._test.rigAl(k, 0, ''); await Promise.all(t.map((k) => window.UcAvci._test.avciGlbBekle(k))); return window.UcAvci._test.avciGlbDurum().yuklenen; }, TUM);
  sina('yalnız çizilen kostümün modeli yüklenir (kostüm 1 istenince kostüm dosyaları yüklenmez)', () => assert.deepEqual([...yalnizK1].sort(), [...TUM].sort()));
  await A.p.evaluate((t) => { for (const k of t) for (const c of [1, 2]) window.UcAvci._test.rigAl(k, c, ''); return Promise.all(t.map((k) => window.UcAvci._test.avciGlbBekle(k))); }, TUM);
  const durum = await A.p.evaluate(() => { const d = window.UcAvci._test.avciGlbDurum(); delete d.kostumTablo; return d; });
  const sirali = (d) => ({ ...d, yuklenen: [...d.yuklenen].sort(), yedek: [...d.yedek].sort(), bekleyen: [...d.bekleyen].sort() });
delete durum.dosya;
sina('GLB yüklenir (13 avcı ve 24 kostüm modeli yüklenen, yedek yok)', () => assert.deepEqual(sirali(durum), { liste: TUM, yuklenen: TUM_DOSYA, yedek: [], bekleyen: [] }, JSON.stringify(sirali(durum))));
  const rigBilgi = await A.p.evaluate(() => {
    const rig = window.UcAvci._test.rigAl('kinkin', 0, '');
    const alanlar = ['kok', 'kalca', 'govde', 'bas', 'omuzSag', 'kolSag', 'dirsekSag', 'elSag', 'omuzSol', 'kolSol', 'dirsekSol', 'elSol',
      'bacakSag', 'dizSag', 'bilekSag', 'bacakSol', 'dizSol', 'bilekSol'];
    const ad = {}; for (const a of alanlar) ad[a] = rig[a] && rig[a].name;
    const goz = rig.gozler.map((g) => g.name);
    const gizliMesh = []; let mesh = 0, toon = 0, kontur = 0, dokulu = 0;
    rig.kok.traverse((n) => { if (n.isMesh) { mesh++; if (n.material.isMeshToonMaterial) toon++; if (n.userData.malAd === 'ten_doku' && n.material.map) dokulu++; if (n.userData.malAd === 'kontur') { kontur++; if (!n.material.isMeshBasicMaterial) gizliMesh.push(n.name); } } });
    let silahElde = false; for (let n = rig.silahGrup; n; n = n.parent) if (n === rig.elSag) silahElde = true;
    return { glb: rig.glb, dokulu, ad, goz, klip: !!rig.klip, mesh, toon, kontur, konturHata: gizliMesh, silahElde, namlu: !!rig.namlu,
      taban: !!(rig.tabanNokSag && rig.tabanNokSag.parent === rig.bilekSag && rig.tabanNokSol.parent === rig.bilekSol), kalca0: rig.klipKalca0 && rig.klipKalca0.y, bacakBoyu: rig.bacakBoyu };
  });
  sina('rig GLB\'den kurulur (rig.glb) ve zengin klip açık', () => { assert.equal(rigBilgi.glb, true); assert.equal(rigBilgi.klip, true); });
  sina('eklem adları rig alanlarına eşlenir (alan adı = düğüm adı), gözler goz_sag/goz_sol', () => {
    for (const [a, n] of Object.entries(rigBilgi.ad)) assert.equal(n, a, `${a} -> ${n}`);
    assert.deepEqual(rigBilgi.goz, ['goz_sag', 'goz_sol']);
  });
  sina('malzemeler toon, kontur ağları düz koyu malzeme; silah elSag altında, namlu ve taban düğümleri var', () => {
    // Meshy modeli: 15 sert parça (m_<eklem>) + 15 kontur kabuğu; ten malzemesi dokulu (baseColor map korunur)
    assert.ok(rigBilgi.mesh >= 28 && rigBilgi.toon >= 14 && rigBilgi.kontur >= 14, JSON.stringify(rigBilgi));
    assert.ok(rigBilgi.dokulu >= 14, 'ten_doku haritası: ' + rigBilgi.dokulu);
    assert.deepEqual(rigBilgi.konturHata, []);
    assert.equal(rigBilgi.silahElde, true); assert.equal(rigBilgi.namlu, true); assert.equal(rigBilgi.taban, true);
    assert.ok(rigBilgi.kalca0 > 25 && rigBilgi.kalca0 < 55, `kalca0=${rigBilgi.kalca0}`); // GLB'nin kendi kalça yüksekliği (zemin ofseti klipBagla'da ayarlanır)
    assert.ok(rigBilgi.bacakBoyu > 20 && rigBilgi.bacakBoyu < 60, `bacakBoyu=${rigBilgi.bacakBoyu}`);
  });

  // 3) kostüm: düğümler ve renk
  const kost = await A.p.evaluate(() => {
    const tablo = window.UcAvci._test.avciGlbDurum().kostumTablo.kinkin;
    const o = {};
    for (const k of [0, 1, 2]) {
      const rig = window.UcAvci._test.rigAl('kinkin', k, '');
      const g = { gorunen: [], gizli: [], ust: new Set(), sac: new Set() };
      rig.kok.traverse((n) => {
        if (n.userData.kostum !== undefined) (n.visible ? g.gorunen : g.gizli).push(n.name);
        if (n.isMesh && n.userData.malAd === 'ust') g.ust.add('#' + n.material.color.getHexString());
        if (n.isMesh && n.userData.malAd === 'sac') g.sac.add('#' + n.material.color.getHexString());
      });
      g.ust = [...g.ust]; g.sac = [...g.sac]; o[k] = g;
    }
    const dosyalar = [0, 1, 2].map((k) => {
      const rig = window.UcAvci._test.rigAl('kinkin', k, '');
      const ad = {}; let mesh = 0;
      for (const a of ['kok', 'kalca', 'govde', 'bas', 'kolSag', 'dirsekSol', 'dizSag', 'bilekSol']) ad[a] = rig[a] && rig[a].name;
      rig.kok.traverse((n) => { if (n.isMesh) mesh++; });
      let dosya = null; rig.kok.traverse((n) => { if (!dosya && n.isMesh && n.geometry) dosya = n.geometry.uuid; });
      return { glb: rig.glb, ad, mesh, dosya };
    });
    return { o, tablo, dosyalar: [dosyalar[0], dosyalar[1], dosyalar[2]] };
  });
  sina('üç kostümde de kostüm düğümü yok, ust/sac malzemesi yok (her kostüm kendi dokulu Meshy modeli)', () => {
    for (const k of [0, 1, 2]) { assert.equal(kost.o[k].gorunen.length + kost.o[k].gizli.length, 0, k); assert.equal(kost.o[k].ust.length, 0, k); }
  });
  sina('kostüm 2 ve 3 rig\'i kendi GLB\'sinden (kostüm 1\'den ayrı şablon), eklem adları eşleşir', () => {
    assert.equal(kost.dosyalar[0].glb, true); assert.equal(kost.dosyalar[1].glb, true);
    assert.notEqual(kost.dosyalar[0].dosya, kost.dosyalar[1].dosya);
    for (const d of kost.dosyalar) for (const [a, n] of Object.entries(d.ad)) assert.equal(n, a);
  });

  // 4) animasyon: klip, ayak yerde, çizim dolu, kare sayıları
  const ayak = await A.p.evaluate(() => ['idle', 'walk', 'run'].map((poz) => { const k = window.UcAvci._test.klipAyak('kinkin', poz, 2); return [poz, k.sag.y, k.sol.y]; }));
  sina('klip çalışır: idle/walk karesinde taban düğümleri yere yakın (|y| ≤ 12), koşu karesi sonlu', () => {
    for (const [poz, a, c] of ayak) { assert.ok(Number.isFinite(a) && Number.isFinite(c), poz); if (poz !== 'run') assert.ok(Math.abs(a) <= 12 && Math.abs(c) <= 12, `${poz}: ${a}/${c}`); }
  });
  const cizimler = [];
  for (const k of [0, 1, 2]) cizimler.push(await ciz(A.p, k));
  sina('GLB ile üç kostümde çizim dolu', () => { for (const c of cizimler) assert.ok(c.ok !== false && c.dolu > 800, JSON.stringify(c)); });
  const kare = await A.p.evaluate(() => Object.fromEntries(['idle', 'walk', 'run', 'shoot', 'ozel:sevinc'].map((p) => [p, window.UcAvci._test.kareSay(p).length])));
  sina('pişmiş kare sayıları aynı (idle 4, walk 8, run 8, shoot 2, ozel 8)', () => assert.deepEqual(kare, { idle: 4, walk: 8, run: 8, shoot: 2, 'ozel:sevinc': 8 }));
  const oyunda = await A.p.evaluate(() => { startGame(); game.player.invuln = 1e9; return true; });
  await A.p.waitForTimeout(1500);
  const oyunDurum = await A.p.evaluate(() => ({ glb: window.UcAvci._test.rigAl('kinkin', 0, '').glb, bake: window.UcAvci._sayac().bake }));
  sina('oyun içinde (startGame) GLB rig ile pişirme sürer', () => { assert.ok(oyunda); assert.equal(oyunDurum.glb, true); assert.ok(oyunDurum.bake > 0); });
  // MSH2: 12 karakter kostüm 1'de Meshy GLB rig'i, öteki kostümde (bot: ülke botu) kod iskeleti; çizim dolu
  const m12 = await A.p.evaluate((liste) => liste.map((k) => {
    const rig = window.UcAvci._test.rigAl(k, 0, '');
    let dokulu = 0, kontur = 0, ad = true;
    rig.kok.traverse((n) => { if (n.isMesh && n.userData.malAd === 'ten_doku' && n.material.map && n.material.isMeshToonMaterial) dokulu++; if (n.isMesh && n.userData.malAd === 'kontur') kontur++; });
    for (const a of ['kalca', 'govde', 'bas', 'elSag', 'elSol', 'dizSag', 'bilekSol']) if (!rig[a] || rig[a].name !== a) ad = false;
    let silahElde = false; for (let n = rig.silahGrup; n; n = n.parent) if (n === rig.elSag) silahElde = true;
    const r2 = window.UcAvci._test.rigAl(k, 1, '');
    const c = document.createElement('canvas'); c.width = 440; c.height = 480;
    const ctx = c.getContext('2d');
    const ok = UcAvci.ciz(ctx, { charKey: k, costumeIdx: 0, x: 220, y: 340, size: 100, aci: 0, aimRaise: 0.5, kimlik: `m12-${k}`, onizleme: true });
    const d = ctx.getImageData(0, 0, 440, 480).data; let dolu = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 128) dolu++;
    return { k, glb: !!rig.glb, klip: !!rig.klip, dokulu, kontur, ad, silahElde, taban: !!(rig.tabanNokSag && rig.tabanNokSol), k2glb: !!r2.glb, ok, dolu };
  }), MESHY12);
  sina('12 Meshy karakteri: kostüm 1 rig GLB\'den, dokulu toon parçalar, eklem adları, silah elSag altında, taban düğümleri', () => {
    for (const r of m12) {
      assert.ok(r.glb && r.ad && r.silahElde && r.taban, JSON.stringify(r)); // zengin klip (ZENGIN_ANIM) yalnız Kinkin'de; ötekiler kod animasyonuyla oynar
      assert.ok(r.dokulu >= 14 && r.kontur >= 14, JSON.stringify(r));
    }
  });
  sina('kostüm 2: bot dışındakiler kendi Meshy modeli, bot\'ta ülke botu kod iskeletinde', () => { for (const r of m12) assert.equal(r.k2glb, KOSTUMLU.includes(r.k), r.k); });
  sina('12 Meshy karakteri: kostüm 1 çizimi dolu', () => { for (const r of m12) assert.ok(r.ok !== false && r.dolu > 800, JSON.stringify(r)); });
  const ayak12 = await A.p.evaluate((liste) => liste.map((k) => { try { const a = window.UcAvci._test.klipAyak(k, 'idle', 2); return [k, a.sag.y, a.sol.y]; } catch (e) { return [k, String(e.message), null]; } }), MESHY12);
  sina('12 Meshy karakteri: duruş karesinde ayaklar yerde (|y| ≤ 12)', () => { for (const [k, a, c] of ayak12) assert.ok(Math.abs(a) <= 12 && Math.abs(c) <= 12, `${k}: ${a}/${c}`); });
  sina('sayfa/konsol hatası yok (GLB)', () => assert.deepEqual(A.hatalar, []));

  // 5) dosya yok: kod iskeleti yedeği
  const Y = await sayfaAc(b, { engelle: true });
  await Y.p.evaluate(() => { for (const c of [0, 1, 2]) window.UcAvci._test.rigAl('kinkin', c, ''); return window.UcAvci._test.avciGlbBekle('kinkin'); });
  const yedek = await Y.p.evaluate(() => { const d = window.UcAvci._test.avciGlbDurum(); const rig = window.UcAvci._test.rigAl('kinkin', 0, ''); return { yedek: d.yedek, yuklenen: d.yuklenen, glb: !!rig.glb, klip: !!rig.klip, bas: !!rig.bas && !!rig.dirsekSag }; });
  const yc = [];
  for (const k of [0, 1, 2]) yc.push(await ciz(Y.p, k));
  const yKare = await Y.p.evaluate(() => Object.fromEntries(['idle', 'walk', 'run', 'shoot', 'ozel:sevinc'].map((p) => [p, window.UcAvci._test.kareSay(p).length])));
  sina('GLB dosyası yokken: yedek işaretlenir, rig kod iskeleti (glb yok, klip çalışır), çizim dolu, kare sayıları aynı', () => {
    assert.ok(['kinkin', 'kinkin-2', 'kinkin-3'].every((k) => yedek.yedek.includes(k)), yedek.yedek.join()); assert.deepEqual(yedek.yuklenen, []);
    assert.equal(yedek.glb, false); assert.equal(yedek.klip, true); assert.equal(yedek.bas, true);
    for (const c of yc) assert.ok(c.dolu > 800, JSON.stringify(c));
    assert.deepEqual(yKare, kare);
  });
  sina('GLB dosyası yokken sayfa hatası yok', () => assert.deepEqual(Y.hatalar.filter((m) => !/aborted|net::/i.test(m)), []));

  // 6) geç gelen GLB: önce kod yedeği çizilir, sonra rig ve pişmiş duruşlar GLB'ye geçer
  const G = await sayfaAc(b, { tut: true });
  const once = await G.p.evaluate(() => { for (const c of [1, 2]) window.UcAvci._test.rigAl('kinkin', c, ''); const rig = window.UcAvci._test.rigAl('kinkin', 0, ''); return { glb: !!rig.glb, bekleyen: window.UcAvci._test.avciGlbDurum().bekleyen }; });
  const c0 = await ciz(G.p, 0);
  const onbellekOnce = await G.p.evaluate(() => window.UcAvci._sayac().onbellekSay);
  G.birak();
  await G.p.evaluate(() => window.UcAvci._test.avciGlbBekle('kinkin'));
  const sonra = await G.p.evaluate(() => { const rig = window.UcAvci._test.rigAl('kinkin', 0, ''); return { glb: !!rig.glb, onbellek: window.UcAvci._sayac().onbellekSay }; });
  const c1 = await ciz(G.p, 0);
  sina('geç gelen GLB: önce kod yedeği (çizim dolu), gelince rig GLB olur ve eski pişmiş duruşlar atılır', () => {
    assert.equal(once.glb, false, JSON.stringify(once)); assert.ok(['kinkin', 'kinkin-2', 'kinkin-3'].every((k) => once.bekleyen.includes(k)), once.bekleyen.join());
    assert.ok(c0.dolu > 800 && c1.dolu > 800, `${c0.dolu}/${c1.dolu}`);
    assert.ok(onbellekOnce > 0 && sonra.onbellek < onbellekOnce, `${onbellekOnce} -> ${sonra.onbellek}`);
    assert.equal(sonra.glb, true, JSON.stringify(sonra));
  });
  sina('geç gelen GLB: sayfa hatası yok', () => assert.deepEqual(G.hatalar, []));
} finally {
  await b.close();
  sunucu.close();
}
console.log(sonuclar.join('\n'));
const hata = sonuclar.filter((s) => s.startsWith('✗')).length;
console.log(`${sonuclar.length - hata} ✓ / ${hata} ✗`);
process.exit(hata ? 1 : 0);
