// Hayalet Avcıları HYV1: timsah ve petler (kedi, köpek, kuş) Meshy 3B modelleriyle çizilir (www/hayvan-3d.js, www/model/hayvan-<kod>.glb).
// Kullanıcı: "Timsah ve petler değişmemiş" (3B istendi). Sınanan: 4 model yüklenir, oyun çizimi 3B yolu kullanır, yön/evre değişince görüntü
// değişir, yürürken bacak ve kanat hareket eder, önbellek kare başına render yapmaz, çevrimiçi uzak pet ve timsah de 3B, WebGL'siz cihazda
// bugünkü 2B resim çizimi çalışır, sayfa hatası yok.
// Çalıştırma: node test/hyv1.test.mjs   (Playwright + Chromium, SwiftShader). HYV1_EKRAN=<klasör> verilirse oyun karesinden ekran görüntüleri yazar.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const WWW = path.join(KOK, 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.woff2': 'font/woff2', '.m4a': 'audio/mp4' };
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;
const EKRAN = process.env.HYV1_EKRAN;
if (EKRAN) fs.mkdirSync(EKRAN, { recursive: true });
const sonuclar = [];
async function sina(ad, fn) {
  try { await fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); }
}
const KODLAR = ['timsah', 'kedi', 'kopek', 'kus'];
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const hatalar = [];
async function sayfa(webglYok) {
  const p = await b.newPage({ viewport: { width: 390, height: 760 }, deviceScaleFactor: 1 });
  p.on('pageerror', (e) => hatalar.push(`${webglYok ? 'webglsiz' : '3d'}: ${e.message}`));
  await p.addInitScript((yok) => {
    localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
    if (yok) { const a = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...r) { return /webgl/i.test(String(t)) ? null : a.call(this, t, ...r); }; }
  }, webglYok);
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof petGuncelle === 'function' && typeof startGame === 'function' && typeof timsahCiz === 'function' && !!window.Hayvan3D);
  await p.evaluate(() => {
    window.__kur = (tur) => {
      save.ownedPets = { kedi: true, kopek: true, kus: true }; save.pet = tur;
      startGame(); game.paused = true; game.ghosts = []; game.spawnTimer = -1e9; game.bot = null; game.player.invuln = 1e9;
      return game.pet;
    };
    // oyundaki petResmi'ni boş bir tuvale çizer; kaç piksel dolu
    window.__dolu = (tur, durum) => {
      const cv = document.createElement('canvas'); cv.width = 120; cv.height = 100; const c = cv.getContext('2d'); c.translate(60, 60);
      petResmi(c, tur, 1.2, durum);
      const d = c.getImageData(0, 0, 120, 100).data; let n = 0, ozet = 0;
      for (let i = 3; i < d.length; i += 4) if (d[i] > 20) { n++; ozet = (ozet * 31 + d[i - 3] + d[i - 2] * 3 + d[i - 1] * 7) % 1000003; }
      return { n, ozet };
    };
  });
  return p;
}

// ------------------------------------------------------------------ 3B'li sayfa
const p = await sayfa(false);
await sina('WebGL açılır, Hayvan3D hazır', async () => {
  assert.equal(await p.evaluate(() => window.Hayvan3D.hazir), true);
});
await sina('4 model yüklenir; timsah/kedi/köpek iskeletli (4 bacak, kuyruk), timsahın çenesi, kuş iskeletsiz', async () => {
  const bil = await p.evaluate(async () => {
    const H = window.Hayvan3D; KODLAR_ = ['timsah', 'kedi', 'kopek', 'kus']; KODLAR_.forEach((k) => H.yukle(k));
    await new Promise((c, r) => { const t0 = Date.now(), t = setInterval(() => { if (KODLAR_.every((k) => H.hazirMi(k))) { clearInterval(t); c(); } else if (Date.now() - t0 > 30000) { clearInterval(t); r(new Error('model yüklenmedi')); } }, 100); });
    const o = {}; for (const k of KODLAR_) o[k] = H.bilgi(k); return o;
  });
  for (const k of ['timsah', 'kedi', 'kopek']) { assert.equal(bil[k].bacak.length, 4, `${k} bacak`); assert.ok(bil[k].kuyruk >= 3, `${k} kuyruk`); assert.ok(bil[k].kemik >= 30); }
  assert.equal(bil.timsah.cene, true); assert.equal(bil.kus.kus, true); assert.equal(bil.kus.kemik, 0);
});
await sina('GLB boyutları: her biri < 400 KB, ≤ 4200 üçgen', async () => {
  for (const k of KODLAR) {
    const f = path.join(WWW, 'model', `hayvan-${k}.glb`), buf = fs.readFileSync(f);
    assert.ok(buf.length < 400 * 1024, `${k} KB`);
    const json = JSON.parse(buf.subarray(20, 20 + buf.readUInt32LE(12)).toString('utf8'));
    let uc = 0; for (const m of json.meshes) for (const pr of m.primitives) uc += json.accessors[pr.indices].count / 3;
    assert.ok(uc <= 4200, `${k} üçgen ${uc}`);
  }
});
await sina('oyun çizimi (petCiz/render) 3B yolunu kullanır: üç pet için basılan kare sayacı artar', async () => {
  const r = await p.evaluate(() => {
    const o = {};
    for (const tur of ['kedi', 'kopek', 'kus']) {
      __kur(tur); const once = window.Hayvan3D.sayac.basilan;
      game.pet.yurume = 0.3; game.pet.saldiri = 0; render();
      o[tur] = window.Hayvan3D.sayac.basilan - once;
    }
    return o;
  });
  for (const k of ['kedi', 'kopek', 'kus']) assert.ok(r[k] >= 1, `${k} 3B kare basılmadı (${r[k]})`);
});
await sina('yürürken bacak hareketi: farklı evrelerde pet görüntüsü farklı (kedi, köpek); kuşta kanat evresi farklı', async () => {
  const r = await p.evaluate(() => {
    const o = {};
    for (const k of ['kedi', 'kopek', 'kus']) for (let e = 0; e < 8; e++) window.Hayvan3D.kare(k, 0, e, 0); // bütçe sınırı yok: önce hepsini pişir
    for (const tur of ['kedi', 'kopek']) { const a = new Set(); for (let e = 0; e < 8; e++) a.add(__dolu(tur, { yurume: (e / 8) * 2 * Math.PI / 16 + 0.001 }).ozet); o[tur] = a.size; }
    const a = new Set(); for (let e = 0; e < 8; e++) a.add(__dolu('kus', { kanat: (e / 8) * 2 * Math.PI / 22 + 0.001 }).ozet); o.kus = a.size;
    return o;
  });
  assert.ok(r.kedi >= 6 && r.kopek >= 6 && r.kus >= 5, JSON.stringify(r));
});
await sina('bacak kemikleri gerçekten döner: kedi evre 0 ve evre 2 karelerinde alt yarı pikselleri farklı', async () => {
  const fark = await p.evaluate(() => {
    const H = window.Hayvan3D, A = H.kare('kedi', 0, 0, 0), B = H.kare('kedi', 0, 2, 0);
    const oku = (cv) => cv.getContext('2d').getImageData(0, cv.height * 0.7, cv.width, cv.height * 0.3).data;
    const x = oku(A), y = oku(B); let n = 0; for (let i = 0; i < x.length; i += 4) if (Math.abs(x[i] - y[i]) + Math.abs(x[i + 3] - y[i + 3]) > 40) n++;
    return n;
  });
  assert.ok(fark > 150, `alt yarı fark ${fark}`);
});
await sina('timsah yön değişince görüntü değişir: 16 yönün hepsi farklı; ağız açılınca değişir', async () => {
  const r = await p.evaluate(() => {
    const H = window.Hayvan3D, imza = (cv) => { const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let h = 0; for (let i = 0; i < d.length; i += 4) h = (h * 31 + d[i] + d[i + 1] * 3 + d[i + 3] * 7) % 1000003; return h; };
    const yon = new Set(); for (let y = 0; y < 16; y++) yon.add(imza(H.kare('timsah', y, 0, 0)));
    return { yon: yon.size, agiz: imza(H.kare('timsah', 0, 0, 0)) !== imza(H.kare('timsah', 0, 0, 1)), evre: imza(H.kare('timsah', 0, 0, 0)) !== imza(H.kare('timsah', 0, 3, 0)) };
  });
  assert.equal(r.yon, 16); assert.equal(r.agiz, true); assert.equal(r.evre, true);
});
await sina('oyun içi timsah (gezinti, atılış, uzak oyuncunun timsahı) 3B yolunu kullanır', async () => {
  const r = await p.evaluate(() => {
    __kur(''); const H = window.Hayvan3D, o = {}, pl = game.player;
    const say = () => H.sayac.basilan;
    let s0 = say();
    game.timsahlar = [{ id: 99, tur: 'gez', x: pl.x - 80, y: pl.y, a: 0, t: 5, faz: 'kov', ft: 0.3, kx: pl.x - 40, ky: pl.y + 30, ex: pl.x - 80, ey: pl.y, yol: 20, iz: [] }];
    render(); o.gezinti = say() - s0; s0 = say();
    game.timsahlar = [{ id: 98, tur: 'saldiri', x: pl.x + 50, y: pl.y + 20, a: Math.PI, t: TIMSAH.uyari + 0.15, isirdi: true }];
    render(); o.atilis = say() - s0; s0 = say();
    game.timsahlar = [{ id: 97, tur: 'sus', x: pl.x + 50, y: pl.y + 20, a: 0, t: 1 }];
    render(); o.sus2B = say() - s0; game.timsahlar = [];
    const uz = uzakTimsahlariAl('g100,100,50,2000,140,120,2,300;a200,200,300,1300');
    o.uzakSay = uz.length; s0 = say(); const cv = document.createElement('canvas'); cv.width = 400; cv.height = 400; const c = cv.getContext('2d');
    for (const tm of uz) { tm.t = tm.t0; tm.ft = tm.ft0 || 0; timsahCiz(c, tm); }
    o.uzak = say() - s0;
    return o;
  });
  assert.ok(r.gezinti >= 1, 'gezinti'); assert.ok(r.atilis >= 1, 'atılış'); assert.equal(r.sus2B, 0, 'süs gözleri 2B kalır'); assert.equal(r.uzakSay, 2); assert.ok(r.uzak >= 2, `uzak ${r.uzak}`);
});
await sina('çevrimiçi uzak pet (uzakPetleriCiz) 3B yolunu kullanır', async () => {
  const n = await p.evaluate(() => {
    const eski = [online.mode, online.remotePlayers]; const s0 = window.Hayvan3D.sayac.basilan;
    online.mode = 'host'; online.remotePlayers = { u1: { pet: 'kedi', petX: 100, petY: 100, petYon: -1, petYurume: 0.4 }, u2: { pet: 'kus', petX: 200, petY: 100, petYon: 1, petKanat: 0.2 } };
    const cv = document.createElement('canvas'); cv.width = 400; cv.height = 300; const c = cv.getContext('2d');
    uzakPetleriCiz(c, false); uzakPetleriCiz(c, true);
    online.mode = eski[0]; online.remotePlayers = eski[1];
    return window.Hayvan3D.sayac.basilan - s0;
  });
  assert.equal(n, 2);
});
await sina('önbellek: durağan yürüyüşte yeni kare pişmez (kare başına render yok), kare sayısı sınırlı', async () => {
  const r = await p.evaluate(async () => {
    const H = window.Hayvan3D; __kur('kopek');
    for (let i = 0; i < 40; i++) { game.pet.yurume = i * 0.05; render(); await new Promise((c) => requestAnimationFrame(c)); }
    const once = H.sayac.pisen;
    for (let i = 0; i < 200; i++) { game.pet.yurume = i * 0.05; render(); }
    return { yeni: H.sayac.pisen - once, boyut: H.onbellekBoyut('kopek') };
  });
  assert.equal(r.yeni, 0, `sıcak önbellekte ${r.yeni} yeni render`); assert.ok(r.boyut <= 150 && r.boyut >= 8, `boyut ${r.boyut}`);
});
await sina('çizim süresi: 200 render() (pet yürüyor + timsah kovalıyor) kare başına < 25 ms (SwiftShader)', async () => {
  const ms = await p.evaluate(async () => {
    __kur('kedi'); const pl = game.player;
    game.timsahlar = [{ id: 96, tur: 'gez', x: pl.x - 80, y: pl.y, a: 0, t: 5, faz: 'kov', ft: 0.3, kx: pl.x - 60, ky: pl.y + 30, ex: pl.x - 80, ey: pl.y, yol: 0, iz: [] }];
    for (let i = 0; i < 60; i++) { game.pet.yurume = i * 0.07; game.timsahlar[0].yol = i * 5; game.timsahlar[0].a = i * 0.2; render(); await new Promise((c) => requestAnimationFrame(c)); }
    const t0 = performance.now(); for (let i = 0; i < 200; i++) { game.pet.yurume = i * 0.07; game.timsahlar[0].yol = i * 5; render(); }
    game.timsahlar = []; return (performance.now() - t0) / 200;
  });
  assert.ok(ms < 25, `${ms.toFixed(1)} ms`);
});

if (EKRAN) {
  for (const tur of ['timsah', 'kedi', 'kopek', 'kus']) {
    await p.evaluate(async (tur) => {
      __kur(tur === 'timsah' ? 'kedi' : tur); const pl = game.player; game.timsahlar = [];
      if (tur === 'timsah') { game.pet = null; game.timsahlar = [{ id: 95, tur: 'gez', x: pl.x + 120, y: pl.y, a: Math.PI * 0.85, t: 5, faz: 'kov', ft: 0.3, kx: pl.x + 70, ky: pl.y + 18, ex: pl.x + 120, ey: pl.y, yol: 30, iz: [] }]; }
      else { game.pet.x = pl.x + 55; game.pet.y = pl.y + 22; game.pet.yurume = 0.12; game.pet.kanat = 0.02; game.pet.koruma = 0; }
      for (let i = 0; i < 12; i++) { render(); await new Promise((c) => requestAnimationFrame(c)); }
    }, tur);
    const kutu = await p.evaluate(() => { const r = document.getElementById('game').getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; }).catch(() => null);
    const clip = kutu ? { x: Math.max(0, kutu.x + kutu.w / 2 - 110), y: Math.max(0, kutu.y + kutu.h / 2 - 90), width: 220, height: 180 } : { x: 85, y: 290, width: 220, height: 180 };
    await p.screenshot({ path: path.join(EKRAN, `hyv1-${tur}.png`), clip });
  }
}

// ------------------------------------------------------------------ WebGL'siz sayfa: 2B yedek aynen çalışır
const q = await sayfa(true);
await sina('WebGL yokken Hayvan3D hazır değil, çizimler false döner', async () => {
  const r = await q.evaluate(() => ({ hazir: window.Hayvan3D.hazir, hata: window.__hayvan3dHata, pet: window.Hayvan3D.pet(document.createElement('canvas').getContext('2d'), 'kedi', 1, {}), tm: window.Hayvan3D.timsah(document.createElement('canvas').getContext('2d'), 0, 0, 0, {}) }));
  assert.equal(r.hazir, false); assert.ok(r.hata.length > 0); assert.equal(r.pet, false); assert.equal(r.tm, false);
});
await sina('WebGL yokken pet ve timsah bugünkü 2B resim çizimiyle çizilir (boş değil), sayfa hatasız', async () => {
  await q.waitForFunction(() => typeof animHazir === 'function' && animHazir('timsah-yuru') && animHazir('pet-kedi') !== undefined, null, { timeout: 15000 }).catch(() => {});
  await q.waitForTimeout(1500);
  const r = await q.evaluate(() => {
    const o = { dolu: {} };
    for (const tur of ['kedi', 'kopek', 'kus']) o.dolu[tur] = __dolu(tur, { yurume: 0.3, kanat: 0.1 }).n;
    __kur('kopek'); const pl = game.player; game.pet.yurume = 0.3;
    game.timsahlar = [{ id: 94, tur: 'gez', x: pl.x - 80, y: pl.y, a: 0, t: 5, faz: 'kov', ft: 0.3, kx: pl.x - 40, ky: pl.y + 30, ex: pl.x - 80, ey: pl.y, yol: 20, iz: [] }];
    const s0 = window.Hayvan3D.sayac.basilan; let hata = null;
    try { render(); } catch (e) { hata = e.message; }
    o.hata = hata; o.basilan = window.Hayvan3D.sayac.basilan - s0;
    const cv = document.createElement('canvas'); cv.width = 200; cv.height = 200; const c = cv.getContext('2d'); c.translate(100 - game.timsahlar[0].kx, 100 - game.timsahlar[0].ky);
    timsahCiz(c, game.timsahlar[0]); const d = c.getImageData(0, 0, 200, 200).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 20) n++;
    o.timsahDolu = n; return o;
  });
  assert.equal(r.hata, null); assert.equal(r.basilan, 0);
  for (const k of ['kedi', 'kopek', 'kus']) assert.ok(r.dolu[k] > 200, `${k} 2B boş (${r.dolu[k]})`);
  assert.ok(r.timsahDolu > 100, `timsah 2B boş (${r.timsahDolu})`);
});
await sina('3B ve 2B çizim farklı: aynı pet iki sayfada farklı pikseller verir', async () => {
  const a = await p.evaluate(() => __dolu('kedi', { yurume: 0.3 }).ozet), c = await q.evaluate(() => __dolu('kedi', { yurume: 0.3 }).ozet);
  assert.notEqual(a, c);
});
await sina('sayfa hatası yok', async () => { assert.deepEqual(hatalar, []); });

await b.close(); sunucu.close();
console.log(sonuclar.join('\n'));
const kalan = sonuclar.filter((s) => s.startsWith('✗')).length;
console.log(`\n${sonuclar.length - kalan}/${sonuclar.length} geçti`);
process.exit(kalan ? 1 : 0);
