// Hayalet Avcıları — AZR3 (kullanıcı "3 b": nadir zırhların Meshy modelleri avcının 3B gövdesinde): www/uc-avci-zirh.js GLB yükleyici
// ve yerleşimi, uc-avci.js zırhlı iskeletin GLB gelince yeniden kurulması. Altyapı azr2.test.mjs ile aynı.
// Çalıştırma: node test/azr3.test.mjs   (AZR3_CIKIS=<klasör> verilirse 12 avcının 09 zırhı önden ve yandan PNG yazılır)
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
  try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { basarisiz++; sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); }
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
await p.waitForFunction(() => window.UcAvci && UcAvci.hazir && UcAvci._test && UcAvci._test.zirhGlbBilgi && typeof avciZirhVer === 'function', null, { timeout: 60000 });
const AVCI = await p.evaluate(() => Object.keys(CHARACTERS));
// Meshy avcı modelleri (kostüm 1) yüklenir
await p.evaluate(async (l) => { for (const k of l) UcAvci._test.rigAl(k, 0, ''); await Promise.all(l.map((k) => UcAvci._test.avciGlbBekle(k))); }, AVCI);

// a) dosyalar ve tablo
const ADLAR = ['kinkin', 'veryi', 'kornet', 'mark', 'kent', 'ponko', 'gul', 'rani', 'beti', 'fanatik', 'silsen', 'sercin'];
const KIMLIK = ADLAR.flatMap((a) => [`${a}-09`, `${a}-10`]);
const dosyalar = KIMLIK.map((id) => {
  const f = path.join(WWW, 'model', `azirh-${id}.glb`);
  if (!fs.existsSync(f)) return { id, yok: true };
  const buf = fs.readFileSync(f);
  return { id, boy: buf.length, magic: buf.subarray(0, 4).toString('latin1') };
});
const tablo = await p.evaluate(() => {
  const T = UcAvci._test.zirhGlbTablo();
  return Object.keys(T).map((id) => { const tn = avciZirhTanim(id); return { id, ad: T[id], kademe: tn ? tn.kademe : null, avci: tn ? tn.avci : null }; });
});
sina('a) 24 GLB dosyası (100 KB–1,5 MB, glTF) ve tabloda 24 nadir kimlik', () => {
  for (const d of dosyalar) {
    assert.ok(!d.yok, `${d.id} dosyası yok`);
    assert.equal(d.magic, 'glTF', d.id);
    assert.ok(d.boy >= 100 * 1024 && d.boy <= 1.5 * 1024 * 1024, `${d.id} ${d.boy} bayt`);
  }
  assert.equal(tablo.length, 24);
  for (const s of tablo) {
    assert.ok(KIMLIK.includes(s.id), s.id);
    assert.equal(s.ad, 'azirh-' + s.id);
    assert.equal(s.kademe, 'nadir', s.id);
    assert.ok(s.avci && s.id.startsWith(s.avci + '-'), s.id);
  }
});

// b) 12 avcı × 09: ver, giy, çiz, GLB'yi bekle, yeniden çiz
const bS = await p.evaluate(async (l) => {
  const cv = document.createElement('canvas'); cv.width = cv.height = 400;
  const c = cv.getContext('2d'), out = [];
  save.zirhByChar = {};
  const ciz = (ck) => drawCharacter(c, ck, 0, 200, 200, 70, 0, 0, 0, 0, '', false, 0.5, 'ben', null, false);
  for (const ck of l) {
    const id = `${ck}-09`;
    let hata = '';
    try {
      avciZirhVer(ck, id); avciZirhGiy(ck, id);
      ciz(ck);
      await UcAvci._test.zirhGlbBekle(id);
      ciz(ck);
    } catch (e) { hata = e.message; }
    const r = UcAvci._test.zirhRig(ck, id);
    const bilgi = UcAvci._test.zirhGlbBilgi(ck, id);
    const kayit = { ck, id, hata, durum: UcAvci._test.zirhGlbDurum(id), bilgi, ad: r ? r.ad : null, rigGlb: !!(r && r.glb), bant: null };
    // Göğüs bandı (bağımsız hesap): zırhsız iskeletin m_govde köşeleri, y kutu boyunun %30–%85'i, z'nin %2 ve %98'lik değeri
    try {
      if (bilgi && bilgi.govde) {
        const rig = UcAvci._test.rigAl(ck, 0, ''); rig.kok.updateMatrixWorld(true);
        const inv = rig.govde.matrixWorld.clone().invert(); const V = rig.govde.position.constructor;
        let m = null; rig.kok.traverse((n) => { if (n.isMesh && n.name === 'm_govde') m = n; });
        if (m) {
          const g = bilgi.govde, h = g[1][1] - g[0][1], ya = g[0][1] + 0.3 * h, yu = g[0][1] + 0.85 * h;
          const pos = m.geometry.attributes.position, M = inv.clone().multiply(m.matrixWorld), v = new V(), zs = [];
          for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i).applyMatrix4(M); if (v.y >= ya && v.y <= yu) zs.push(v.z); }
          if (zs.length >= 20) {
            zs.sort((a, b) => a - b);
            const n = zs.length, q = (x) => zs[Math.min(n - 1, Math.max(0, Math.floor(x * n)))];
            kayit.bant = [q(0.02), q(0.98)];
          } else kayit.bant = [g[0][2], g[1][2]];
        }
      }
    } catch (_) { kayit.bant = null; }
    out.push(kayit);
  }
  return out;
}, AVCI);
sina('b) 12 avcının 09 zırhı GLB ile takılır (avci_zirh_govde, hatasız)', () => {
  assert.equal(bS.length, AVCI.length);
  for (const s of bS) {
    assert.equal(s.hata, '', s.id);
    assert.equal(s.durum, 'hazir', s.id);
    assert.ok(s.bilgi && s.bilgi.glb === true, `${s.id}: ${JSON.stringify(s.bilgi && s.bilgi.glb)}`);
    assert.ok(s.ad && s.ad.includes('avci_zirh_govde'), `${s.id}: ${JSON.stringify(s.ad)}`);
    assert.ok(s.rigGlb, s.id);
  }
});

// c) yerleşim
sina('c) GLB zırh gövdeyi x ekseninde kapsar, önü göğüs önünün en az 0,5 önünde, arkası göğüs ortasının gerisinde; derinlik/genişlik ≤ 0,75; genişlik 1,15–1,6, boy 0,95–1,25, alt kenar en çok %12 aşağıda', () => {
  for (const { id, bilgi, bant } of bS) {
    assert.ok(bilgi && bilgi.zirh, id);
    assert.ok(Array.isArray(bant) && bant.every(Number.isFinite), `${id} göğüs bandı yok`);
    const [gn, gx] = bilgi.govde, [zn, zx] = bilgi.zirh, [arka, on] = bant;
    assert.ok(zn[0] <= gn[0] + 0.01 && zx[0] >= gx[0] - 0.01, `${id} x: ${zn[0]}..${zx[0]} / ${gn[0]}..${gx[0]}`);
    assert.ok(zx[2] >= on + 0.5, `${id} zırh önü ${zx[2].toFixed(2)} / göğüs önü ${on.toFixed(2)}`);
    assert.ok(zn[2] <= (on + arka) / 2, `${id} zırh arkası ${zn[2].toFixed(2)} / göğüs ortası ${((on + arka) / 2).toFixed(2)}`);
    const oran = (zx[2] - zn[2]) / (zx[0] - zn[0]);
    assert.ok(oran <= 0.75, `${id} derinlik/genişlik ${oran.toFixed(2)}`);
    const h = gx[1] - gn[1];
    const gen = (zx[0] - zn[0]) / (gx[0] - gn[0]), boy = (zx[1] - zn[1]) / h;
    assert.ok(gen >= 1.15 && gen <= 1.6, `${id} genişlik oranı ${gen.toFixed(2)}`);
    assert.ok(boy >= 0.95 && boy <= 1.25, `${id} boy oranı ${boy.toFixed(2)}`);
    assert.ok(gn[1] - zn[1] <= 0.12 * h + 0.01, `${id} alt kenar ${(gn[1] - zn[1]).toFixed(2)} / ${h.toFixed(2)}`);
  }
});

// d) zirhBirak (LRU sökümü) sonrası aynı şablon yeniden kullanılabilir
const dS = await p.evaluate(() => {
  const cv = document.createElement('canvas'); cv.width = cv.height = 400;
  let hata = '';
  try {
    for (const ck of Object.keys(CHARACTERS)) UcAvci._test.rigAl(ck, 0, '@' + ck + '-09'); // en çok 6 zırhlı iskelet: kinkin'inki sökülür
    avciZirhGiy('kinkin', 'kinkin-09');
    drawCharacter(cv.getContext('2d'), 'kinkin', 0, 200, 200, 70, 0, 0, 0, 0, '', false, 0.5, 'ben', null, false);
  } catch (e) { hata = e.message; }
  return { hata, bilgi: UcAvci._test.zirhGlbBilgi('kinkin', 'kinkin-09') };
});
sina('d) söküm sonrası ikinci giydirmede geometri sağlam', () => {
  assert.equal(dS.hata, '');
  assert.ok(dS.bilgi && dS.bilgi.glb === true, JSON.stringify(dS.bilgi && dS.bilgi.glb));
  assert.ok(dS.bilgi.kose > 0, String(dS.bilgi.kose));
});

// e) yükleme hatası: kod yedeği
const eS = await p.evaluate(async () => {
  const T = UcAvci._test.zirhGlbTablo();
  T['kinkin-05'] = 'azirh-yok-sinama';
  try {
    await UcAvci._test.zirhGlbBekle('kinkin-05');
    const durum = UcAvci._test.zirhGlbDurum('kinkin-05');
    const bilgi = UcAvci._test.zirhGlbBilgi('kinkin', 'kinkin-05');
    const r = UcAvci._test.zirhRig('kinkin', 'kinkin-05');
    return { durum, glb: bilgi ? bilgi.glb : null, ad: r ? r.ad : null };
  } finally { delete T['kinkin-05']; }
});
sina('e) GLB yüklenemezse durum "hata", zırh kodla kurulur', () => {
  assert.equal(eS.durum, 'hata');
  assert.equal(eS.glb, false);
  assert.ok(eS.ad && eS.ad.includes('avci_zirh_govde'), JSON.stringify(eS.ad));
});

// isteğe bağlı görüntüler (GLB yüklendikten sonra)
const CIKIS = process.env.AZR3_CIKIS;
let yazilan = 0;
if (CIKIS) {
  fs.mkdirSync(CIKIS, { recursive: true });
  for (const ck of AVCI) for (const [ad, dir] of [['on', 0], ['yan', 4]]) {
    const png = await p.evaluate(([c, dr]) => UcAvci._test.pozResmi(c, 0, '@' + c + '-09', dr, 'idle', 0, false, 320).png, [ck, dir]);
    fs.writeFileSync(path.join(CIKIS, `azr3-${ck}-09-${ad}.png`), Buffer.from(png.split(',')[1], 'base64'));
    yazilan++;
  }
}
sina(`g) görüntüler (${CIKIS ? yazilan + ' PNG' : 'AZR3_CIKIS yok, atlandı'})`, () => { if (CIKIS) assert.equal(yazilan, AVCI.length * 2); });

sina('f) uc-avci-zirh.js kodunda Math.random yok', () => {
  assert.ok(!fs.readFileSync(path.join(WWW, 'uc-avci-zirh.js'), 'utf8').includes('Math.random'));
});
sina('f) sayfa hatası yok', () => assert.equal(hatalar.length, 0, hatalar.slice(0, 2).join(' | ')));

await b.close(); sunucu.close();
for (const s of sonuclar) console.log(s);
console.log(basarisiz ? `AZR3: ${sonuclar.length - basarisiz}/${sonuclar.length} — BAŞARISIZ` : `AZR3: ${sonuclar.length}/${sonuclar.length} geçti`);
process.exit(basarisiz ? 1 : 0);
