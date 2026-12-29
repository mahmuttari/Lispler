// Hayalet Avcıları GUL2 (4 Aralık 2026, "Bu ne saçma elinde oku tabanca gibi tutuyor"): Güllu'nun yayı tabanca gibi tutulmaz.
// Dinlenirken yay dikey, yüzü öne dönük, ok gizli; nişanda ve atışta yay dikey, ok görünür ve ileri bakar (Kinkin'in silahı kadar
// kalkık). Yön, kol eklemlerinin eksenlerinden bağımsız olarak karakter gövdesine göre kurulur (Meshy klipleri). Ok GLB'de ayrı
// 'ok' düğümüdür (araclar/blender/silah_karakter.py). Çalıştırma: node test/gul2.test.mjs   (Playwright + Chromium gerekir)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const sonuclar = [];
async function sina(ad, fn) {
  try { await fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); }
}

// 1) GLB: ok ayrı düğüm (üç parça: gövde, uç, tüy), yay ağları kökte
await sina("silah-k-gul.glb: 'ok' düğümünün çocukları ok_ahsap, ok_celik, ok_kirmizi; yay ve namlu_ucu kökte", () => {
  const d = fs.readFileSync(path.join(WWW, 'model', 'silah-k-gul.glb'));
  const n = d.readUInt32LE(12), j = JSON.parse(d.subarray(20, 20 + n).toString('utf8'));
  const ad = (i) => j.nodes[i].name;
  const ok = j.nodes.find((x) => x.name === 'ok');
  assert.ok(ok, 'ok düğümü yok');
  assert.deepEqual(ok.children.map(ad).sort(), ['ok_ahsap', 'ok_celik', 'ok_kirmizi']);
  const kok = j.scenes[0].nodes.map(ad);
  for (const a of ['ahsap', 'kontur', 'namlu_ucu', 'ok']) assert.ok(kok.includes(a), a + ' kökte değil');
});

const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4', '.glb': 'model/gltf-binary' };
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const hatalar = [];
try {
  const p = await b.newPage({ viewport: { width: 600, height: 400 } });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(`http://127.0.0.1:${sunucu.address().port}/index.html`, { waitUntil: 'load' });
  await p.waitForFunction(() => !!window.UcAvci && window.UcAvci.hazir === true, null, { timeout: 30000 });
  const r = await p.evaluate(async () => {
    const T = window.UcAvci._test, out = {};
    for (const k of ['gul', 'kinkin']) { T.rigAl(k, 0, ''); await T.avciGlbBekle(k); }
    await T.silahBekle();
    await new Promise((c) => setTimeout(c, 200));
    const olc = (k, poz, kare, nisan, dir) => {
      T.pozResmi(k, 0, '', dir, poz, kare, nisan, 128);
      const rig = T.rigAl(k, 0, '');
      rig.kok.updateMatrixWorld(true);
      const V = rig.kok.position.constructor, inv = rig.kok.matrixWorld.clone().invert();
      const yon = (v) => {
        const o = new V(0, 0, 0).applyMatrix4(rig.silahGrup.matrixWorld).applyMatrix4(inv);
        return new V(...v).applyMatrix4(rig.silahGrup.matrixWorld).applyMatrix4(inv).sub(o).normalize().toArray().map((x) => +x.toFixed(3));
      };
      const okD = rig.silahGrup.getObjectByName('ok');
      const kr = rig.silahGrup.userData.kiris, dn = (o, v) => new V(...v).applyMatrix4(o.matrixWorld);
      const ucK = kr ? kr.y + 2 * (kr.ip[0].position.y - kr.y) : 0; // tutulan nokta (iki ip parçasının birleştiği yer)
      const el = { kabza: dn(rig.elSag, [0, -10, 0]).distanceTo(dn(rig.silahGrup, [0, 0, 0])), kiris: dn(rig.elSol, [0, -10, 0]).distanceTo(dn(rig.silahGrup, [0, ucK, 0])), bukum: kr ? ucK - kr.y : 0 };
      return { ...el, ileri: yon([0, -1, 0]), yukari: yon([0, 0, 1]), ok: okD ? okD.visible : null, okRig: !!rig.silahOk, dunya: !!rig.silahDunya };
    };
    for (const dir of [0, 0.5, Math.PI / 2]) {
      out['idle' + dir.toFixed(1)] = olc('gul', 'idle', 0, false, dir);
      out['walk' + dir.toFixed(1)] = olc('gul', 'walk', 3, false, dir);
      out['shoot' + dir.toFixed(1)] = olc('gul', 'shoot', 1, true, dir);
      out['ger' + dir.toFixed(1)] = olc('gul', 'shoot', 0, true, dir); // OKA1: gerilmiş yay (rec 0,45)
      out['walkN' + dir.toFixed(1)] = olc('gul', 'walk', 3, true, dir);
    }
    // TPM2: atış karesinde Kinkin'in gövdesi geri yaslanır, eldeki silah da kalkar (Güllu'nun yayı dünyaya sabit). Nişan yönü
    // karşılaştırması gövde tepmesi kapalıyken yapılır; açıkken namlunun yaslanma kadar kalktığı ayrıca ölçülür.
    out.kinkinTepmeli = olc('kinkin', 'shoot', 1, true, Math.PI / 2);
    T.rigAl('kinkin', 0, '').tepYakin = true;
    out.kinkinShoot = olc('kinkin', 'shoot', 1, true, 1.6);
    T.rigAl('kinkin', 0, '').tepYakin = false;
    out.kinkinIdle = olc('kinkin', 'idle', 0, false, Math.PI / 2);
    return out;
  });
  const yakin = (a, b, tol, ad) => assert.ok(a.every((x, i) => Math.abs(x - b[i]) <= tol), `${ad}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);
  await sina('Güllu iskeletinde ok düğümü ve gövdeye göre tutuş kayıtlı; Kinkin tabancası değişmez (dünya tutuşu yok)', () => {
    assert.equal(r['idle0.0'].okRig, true); assert.equal(r['idle0.0'].dunya, true);
    assert.equal(r.kinkinShoot.dunya, false); assert.equal(r.kinkinShoot.ok, null);
  });
  await sina('dinlenirken ve hedefsiz yürürken ok gizli; yay dikey (yukarı ekseni +Y), namlu yatayın 0,12 rad üstünde ve sağa dönük', () => {
    for (const ad of ['idle0.0', 'idle0.5', 'idle1.6', 'walk0.0', 'walk1.6']) {
      const q = r[ad];
      assert.equal(q.ok, false, ad + ': ok görünüyor');
      assert.ok(q.yukari[1] > 0.95, ad + ': yay dikey değil ' + q.yukari);
      assert.ok(Math.abs(q.ileri[1] - Math.sin(0.12)) < 0.03, ad + ': namlu açısı ' + q.ileri);
      assert.ok(q.ileri[0] < -0.8, ad + ': namlu sağa dönük değil ' + q.ileri);
    }
  });
  await sina('nişanda ve gerilmiş yayda ok görünür, atış karesinde ok uçmuştur; ok ileri (0, sin 0,3, cos 0,3), yay en çok 0,75 rad yatık: her bakış yönünde (OKC1)', () => {
    for (const ad of ['shoot0.0', 'shoot0.5', 'shoot1.6', 'walkN0.0', 'walkN1.6']) {
      const q = r[ad];
      // OKA1: atış karesinde (rec 1) ok yaydan çıkmıştır (gizli); gerilmiş karede ve nişanda görünür
      assert.equal(q.ok, !ad.startsWith('shoot'), ad + ': ok görünürlüğü yanlış');
      if (ad.startsWith('shoot')) assert.equal(r['ger' + ad.slice(5)].ok, true, ad + ': gerilmiş karede ok görünmüyor');
      yakin(q.ileri, [0, Math.sin(0.3), Math.cos(0.3)], 0.03, ad + ' namlu');
      assert.ok(q.yukari[1] > Math.cos(0.3) * Math.cos(0.75), ad + ': yay fazla yatık ' + q.yukari);
    }
  });
  await sina('Güllu nişanda Kinkin\'in silahıyla aynı yere bakar (yalnız yükseklik açısı farklı)', () => { assert.ok(Math.abs(r['shoot1.6'].ileri[0] - r.kinkinShoot.ileri[0]) < 0.05); });
  await sina('OKC1: nişanda bir el yayın kabzasında, öteki el kirişte; gerilince kiriş geriye bükülür, bırakınca düzelir', () => {
    for (const ad of ['shoot0.0', 'shoot1.6', 'ger0.0', 'ger1.6', 'walkN0.0', 'walkN1.6']) {
      const q = r[ad];
      assert.ok(q.kabza < 1.5, ad + ': yay eli kabzadan uzak ' + q.kabza);
      assert.ok(q.kiris < (ad.startsWith('shoot') ? 14 : 2.5), ad + ': çeken el kirişten uzak ' + q.kiris);
      if (ad.startsWith('walkN')) assert.ok(q.bukum > 7, ad + ': kiriş gerilmemiş ' + q.bukum);
      if (ad.startsWith('shoot')) assert.ok(Math.abs(q.bukum) < 0.5, ad + ': bırakılan kiriş düz değil ' + q.bukum);
    }
  });
  await sina('TPM2: atışta Kinkin\'in namlusu gövde yaslanmasıyla kalkar (0,1-0,3 rad)', () => {
    const a = Math.atan2(r.kinkinShoot.ileri[2], r.kinkinShoot.ileri[1]), t = Math.atan2(r.kinkinTepmeli.ileri[2], r.kinkinTepmeli.ileri[1]);
    assert.ok(Math.abs(a - t) > 0.1 && Math.abs(a - t) < 0.3, `${a.toFixed(3)} / ${t.toFixed(3)}`);
  });
  await sina('Kinkin dinlenirken silahı eskisi gibi elle birlikte aşağı bakar', () => { assert.ok(r.kinkinIdle.ileri[1] < -0.5, String(r.kinkinIdle.ileri)); });
} finally {
  await b.close(); sunucu.close();
}
await sina('sayfa hatası yok', () => { assert.deepEqual(hatalar, []); });
let kalan = 0;
for (const s of sonuclar) { console.log(s); if (s.startsWith('✗')) kalan++; }
console.log(kalan ? `${kalan} sınama BAŞARISIZ` : `${sonuclar.length} sınama geçti`);
process.exit(kalan ? 1 : 0);
