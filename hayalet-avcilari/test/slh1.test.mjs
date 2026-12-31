// Hayalet Avcıları SLH1: Blender'da modellenmiş beş temel silah (GLB) ve simgeleri — çevrimdışı sınama.
// Sınananlar: GLB dosyaları (boyut, üçgen sayısı), simge boyutları (liste.js), GLB'nin yüklenip ele bağlanması, yüklenemezse
// kod yedeği, sayfa hatası yok. Çalıştırma: node test/slh1.test.mjs   (SLH1_EKRAN=<klasör> verilirse ekran görüntüleri yazılır)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const WWW = path.join(KOK, 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const CHROMIUM = process.env.CHROMIUM || '/opt/pw-browsers/chromium';
const EKRAN = process.env.SLH1_EKRAN || '';
const SILAHLAR = ['baloncuk', 'lazer', 'yesil', 'pompali', 'bazuka'];
const sonuclar = [];
function sina(ad, fn) {
  try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); }
}

// 1) GLB dosyaları
let toplam = 0;
for (const ad of SILAHLAR) {
  const yol = path.join(WWW, 'model', `silah-${ad}.glb`);
  sina(`silah-${ad}.glb: geçerli GLB, ≤ 1500 üçgen, ≤ 120 KB`, () => {
    const b = fs.readFileSync(yol);
    toplam += b.length;
    assert.equal(b.toString('latin1', 0, 4), 'glTF');
    const jsonUzun = b.readUInt32LE(12);
    const j = JSON.parse(b.toString('utf8', 20, 20 + jsonUzun));
    let ucgen = 0;
    for (const m of j.meshes) for (const p of m.primitives) ucgen += j.accessors[p.indices].count / 3;
    assert.ok(ucgen > 200 && ucgen <= 1500, `üçgen=${ucgen}`);
    assert.ok(b.length <= 120 * 1024, `boyut=${b.length}`);
    assert.ok(!(j.extensionsUsed || []).includes('KHR_draco_mesh_compression'), 'Draco olmamalı');
  });
}
sina('beş GLB toplamı ≤ 400 KB', () => assert.ok(toplam <= 400 * 1024, `toplam=${toplam}`));

// 2) Simgeler: liste.js boyutları (silah-<ad>.webp en uzun kenar 160, bazuka 192) ve dosyalar
const liste = new Function(`${fs.readFileSync(path.join(WWW, 'gorsel', 'liste.js'), 'utf8')}; return GORSEL_LISTESI;`)();
for (const ad of SILAHLAR) {
  sina(`silah-${ad}.webp: dosya var, en uzun kenar ${ad === 'bazuka' ? 192 : 160}`, () => {
    const k = liste[`silah-${ad}`];
    assert.ok(k, 'liste.js girdisi yok');
    assert.equal(Math.max(...k), ad === 'bazuka' ? 192 : 160);
    assert.ok(fs.existsSync(path.join(WWW, 'gorsel', `silah-${ad}.webp`)));
  });
}
for (const ad of ['yildiz', 'ejder', 'gokkusagi', 'baloncuk']) {
  sina(`silah-${ad} girdisi liste.js'te duruyor`, () => assert.ok(liste[`silah-${ad}`]));
}

// 3) Tarayıcı
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4', '.glb': 'model/gltf-binary' };
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;

async function sayfaAc(b, glbEngelle) {
  const hatalar = [];
  const p = await b.newPage({ viewport: { width: 844, height: 390 } });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  if (glbEngelle) await p.route(/\/model\/silah-.*\.glb/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && !!window.UcAvci);
  await p.waitForFunction(() => window.UcAvci.hazir === true, null, { timeout: 15000 });
  return { p, hatalar };
}
const ciz = (p, gun, aci = 0) => p.evaluate(({ gun, aci }) => {
  const c = document.createElement('canvas'); c.width = 440; c.height = 480;
  const ctx = c.getContext('2d');
  const ok = UcAvci.ciz(ctx, { charKey: 'kinkin', costumeIdx: 0, x: 220, y: 340, size: 220, aci, aimRaise: 0.5, gunKey: gun, kimlik: `t-${gun}-${aci}`, onizleme: true });
  const d = ctx.getImageData(0, 0, 440, 480).data;
  let dolu = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 128) dolu++;
  return { ok, dolu, url: c.toDataURL('image/png') };
}, { gun, aci });

const b1 = await chromium.launch({ executablePath: CHROMIUM, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  const { p, hatalar } = await sayfaAc(b1, false);
  // NML2 (MSH5'e uyarlandı): avcı yalnız Meshy GLB'sidir, kod iskeleti yok. Model gelmeden UcAvci.ciz false döner (oyun o arada
  // durağan Meshy karesini çizer) ve yükleme başlar; model gelince rig kurulur, silah GLB'si de o zaman istenir.
  const modelOnce = await p.evaluate(() => !!window.UcAvci._test.modelSay('kinkin', 0, 'baloncuk'));
  const ilk = modelOnce ? null : await ciz(p, 'baloncuk');
  await p.waitForFunction(() => !!window.UcAvci._test.modelSay('kinkin', 0, 'baloncuk'), null, { timeout: 30000 });
  const ikinci = await ciz(p, 'baloncuk');
  sina(`Meshy modeli gelmeden çizim yok (ciz=${ilk && ilk.ok}), gelince çizim dolu (dolu=${ikinci.dolu})`, () => {
    if (ilk) assert.equal(ilk.ok, false);
    assert.ok(ikinci.ok !== false && ikinci.dolu > 500, `dolu=${ikinci.dolu}`);
  });
  const yuk = await p.waitForFunction(() => window.UcAvci._test.glbDurum().yuklenen.includes('baloncuk'), null, { timeout: 15000 }).then(() => true, () => false);
  sina('baloncuk GLB yüklenir ve iskelete uygulanır', () => assert.ok(yuk));
  for (const gun of SILAHLAR) {
    await ciz(p, gun);
    await p.waitForFunction((g) => window.UcAvci._test.glbDurum().yuklenen.includes(g), gun, { timeout: 15000 }).catch(() => {});
  }
  const durum = await p.evaluate(() => window.UcAvci._test.glbDurum());
  sina('beş GLB de yüklendi, yedekte kalan yok', () => {
    assert.deepEqual([...durum.yuklenen].sort(), [...SILAHLAR].sort());
    assert.equal(durum.yedek.length, 0);
    assert.ok(durum.uygulanan >= 5, `uygulanan=${durum.uygulanan}`);
  });
  const parca = await p.evaluate((g) => g.map((k) => { const m = window.UcAvci._test.modelSay('kinkin', 0, k); return [k, m.parca, m.ucgen]; }), SILAHLAR);
  const yeni = {};
  for (const gun of [...SILAHLAR, 'yildiz', 'ejder', 'gokkusagi']) {
    const r = await ciz(p, gun, 1.2);
    yeni[gun] = r;
    sina(`${gun}: GLB sonrası çizim dolu`, () => assert.ok(r.ok !== false && r.dolu > 500, `dolu=${r.dolu}`));
  }
  if (EKRAN) {
    fs.mkdirSync(EKRAN, { recursive: true });
    for (const [gun, r] of Object.entries(yeni)) fs.writeFileSync(path.join(EKRAN, `el-${gun}.png`), Buffer.from(r.url.split(',')[1], 'base64'));
  }
  sina('sayfa hatası yok (GLB yükleme)', () => assert.deepEqual(hatalar, []));

  // GLB yüklenemezse kod yedeği
  const y = await sayfaAc(b1, true);
  await y.p.waitForFunction(() => !!window.UcAvci._test.modelSay('kinkin', 0, 'pompali'), null, { timeout: 30000 }); // NML2: Meshy modeli
  const r = await ciz(y.p, 'pompali');
  await y.p.waitForFunction(() => window.UcAvci._test.glbDurum().yedek.includes('pompali'), null, { timeout: 15000 }).catch(() => {});
  const d2 = await y.p.evaluate(() => window.UcAvci._test.glbDurum());
  const r2 = await ciz(y.p, 'pompali', 0.6);
  sina('GLB yüklenemezse: yedek işaretlenir, çizim kod silahıyla sürer', () => {
    assert.ok(d2.yedek.includes('pompali'), JSON.stringify(d2));
    assert.equal(d2.yuklenen.length, 0);
    assert.ok(r.dolu > 500 && r2.dolu > 500, `dolu=${r.dolu}/${r2.dolu}`);
  });
  const yedekParca = await y.p.evaluate((g) => g.map((k) => [k, window.UcAvci._test.modelSay('kinkin', 0, k).ucgen]), SILAHLAR);
  sina('GLB silahlı iskelet kod yedeğinden farklı model (üçgen sayısı değişir)', () => {
    for (const [k, , ucgen] of parca) {
      const eski = yedekParca.find((e) => e[0] === k)[1];
      assert.ok(ucgen !== eski, `${k}: GLB=${ucgen} yedek=${eski}`);
    }
  });
  sina('sayfa hatası yok (GLB yedeği)', () => assert.deepEqual(y.hatalar.filter((m) => !/Failed to fetch|aborted|net::/i.test(m)), []));
} finally {
  await b1.close();
  sunucu.close();
}
console.log(sonuclar.join('\n'));
const hata = sonuclar.filter((s) => s.startsWith('✗')).length;
console.log(hata ? `\n${hata} sınama BAŞARISIZ` : `\nHepsi geçti (${sonuclar.length})`);
process.exit(hata ? 1 : 0);
