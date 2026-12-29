// Hayalet Avcıları NML1: mermi ve namlu alevi silahın görünen namlu ucundan çıkar — çevrimdışı sınama.
// Sınananlar (Playwright + Chromium, SwiftShader):
//  1) 3D avcı, GLB yüklü: beş temel + üç efsane silah × 8 yön: ilk mermi konumu ile görünen namlu ucunun (Blender'daki namlu
//     ağzı → modelin ekran izdüşümü) ekran farkı ≤ 6 px; namlu alevi aynı noktada; çizilen namlu ucu (UcAvci.namlu) ile de ≤ 6 px
//  2) GLB yüklenemezse (kod yedeği): aynı silahlar × 4 yön; görünen uç = silah geometrisinin namlu hattındaki en uç noktası
//  3) karakter imza silahları (12 karakter) ve bot × 4 yön; uzak oyuncunun görsel mermisi
//  4) 3D kapalı (MSH5): durağan Meshy karesi; mermi doğum noktası avcı karesinin üstünde
//  5) gerçek oyun döngüsü: hedef verilince ilk çizilen mermi namlu ucunda; ekran görüntüleri (NML1_EKRAN=<klasör>)
//  6) GLB'lerde 'namlu_ucu' düğümü; sayfa hatası yok
// Çalıştırma: node test/nml1.test.mjs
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
const EKRAN = process.env.NML1_EKRAN || '';
const TOL = 6; // px (ekran)
const SURE = Number(process.env.NML1_SURE) || 1; // yoğun bilgisayarda bekleme sınırlarını çarpar (ölçütler değişmez)
const sonuclar = [];
const bolum = (n) => !process.env.NML1_BOLUM || process.env.NML1_BOLUM.split(',').includes(String(n));
function sina(ad, fn) {
  try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); }
  if (process.env.NML1_RAPOR) console.log(sonuclar[sonuclar.length - 1]);
}

// Blender betiklerindeki namlu ağzı (araclar/blender/silah_*.py → O.namlu_ucu); model uzayı (x, y, z) → oyun yerel [0, -x, z]
const BLENDER_UC = { baloncuk: [22.7, 3], lazer: [34, 4], yesil: [29.05, 3.4], pompali: [29.05, 4.2], bazuka: [39.45, 0] };
const TEMEL = { baloncuk: 'baloncuk', lazer: 'lazer', yesil: 'yesil', pompali: 'pompali', bazuka: 'bazuka', yildiz: 'baloncuk', ejder: 'pompali', gokkusagi: 'lazer' };
const SILAHLAR = Object.keys(TEMEL);
const KARAKTERLER = process.env.NML1_AVCI ? process.env.NML1_AVCI.split(',') : ['kinkin', 'veryi', 'mark', 'kornet', 'kent', 'ponko', 'gul', 'rani', 'beti', 'fanatik', 'silsen', 'sercin'];

// 0) GLB dosyalarında 'namlu_ucu' düğümü ve konumu
for (const [ad, [x, z]] of Object.entries(BLENDER_UC)) {
  sina(`silah-${ad}.glb: 'namlu_ucu' düğümü Blender namlu ağzında`, () => {
    const b = fs.readFileSync(path.join(WWW, 'model', `silah-${ad}.glb`));
    const j = JSON.parse(b.toString('utf8', 20, 20 + b.readUInt32LE(12)));
    const d = j.nodes.find((n) => n.name === 'namlu_ucu');
    assert.ok(d, 'düğüm yok');
    assert.ok(Math.abs(d.translation[0] - x) < 0.01 && Math.abs(d.translation[1] - z) < 0.01 && Math.abs(d.translation[2]) < 0.01, JSON.stringify(d.translation));
  });
}

const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4', '.glb': 'model/gltf-binary' };
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;
const LISTE = JSON.parse(fs.readFileSync(path.join(WWW, 'gorsel', 'liste.js'), 'utf8').match(/= (\{.*\});/)[1]);

async function sayfaAc(b, { canliBen = false, glbEngelle = false, gorselHepsi = false, uc3d = true, viewport = { width: 844, height: 390 }, olcek = 1 } = {}) {
  const hatalar = [];
  const ctx = await b.newContext({ viewport, deviceScaleFactor: olcek });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript((hepsi) => {
    if (hepsi) window.GORSEL_HEPSI = true;
    localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariCanliBen', '0'); /* AKI2: pişmiş sprite yolu ölçülür */ localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  }, gorselHepsi);
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  if (glbEngelle) await p.route(/\/model\/silah-.*\.glb/, (r) => r.abort());
  p.setDefaultTimeout(30000 * SURE);
  await p.goto(adres, { waitUntil: 'load', timeout: 60000 * SURE });
  await p.waitForFunction(() => typeof startGame === 'function' && !!window.UcAvci);
  if (canliBen) await p.evaluate(() => localStorage.setItem('hayaletAvcilariCanliBen', '1'));
  // bütün resimler (binlerce) yerine ölçülen 12 avcının durağan karesi beklenir
  if (gorselHepsi) await p.waitForFunction((K) => K.every((k) => !!meshyKare(k, 0)), KARAKTERLER, { timeout: 60000 * SURE });
  if (uc3d) await p.waitForFunction(() => window.UcAvci.hazir === true, null, { timeout: 15000 * SURE });
  // MSH5: iskelet yalnız Meshy GLB'den kurulur; ölçümden önce bütün avcı modelleri ve silahları inmiş olmalı (yoksa rig null)
  if (uc3d) await p.evaluate(async (K) => { const T = UcAvci._test; for (const k of K) { T.rigAl(k, 0, ''); await T.avciGlbBekle(k); T.rigAl(k, 0, ''); } await T.silahBekle(); }, [...KARAKTERLER, 'bot']);
  if (!uc3d) await p.evaluate(() => { if (window.UcAvci && typeof UcAvci.kapat === 'function') UcAvci.kapat(); });
  await p.evaluate(() => { startGame(); });
  await p.evaluate(() => {
    game._sonDt = 0.016; // atış anında geri tepme 0,9 (kare 1)
    game.running = false; // döngü durur: sınama kareleri elle çizilir ve ateş edilir
    game.player.invuln = 1e9; game.walls = []; /* ENG1: engel arkasındaki hedefte mermi gövdeden çıkar; burada yalnız namlu ucu ölçülür */
    window.__sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    // oyuncunun duvarsız boş bir noktası (mermi duvara düşüp kaymasın)
    const bos = (x, y) => !collidesWalls(x, y, 70);
    let yer = { x: game.player.x, y: game.player.y };
    outer: for (let r = 0; r < 600; r += 40) for (let a = 0; a < 6.3; a += 0.5) {
      const x = game.player.x + Math.cos(a) * r, y = game.player.y + Math.sin(a) * r;
      if (bos(x, y)) { yer = { x, y }; break outer; }
    }
    window.__yer = yer;
    // sahte kamera: ölçek 1,4 ve kaydırma (ekran = 1,4 · dünya − ofset)
    const cv = document.createElement('canvas'); cv.width = 900; cv.height = 700;
    window.__cv = cv; window.__ctx = cv.getContext('2d');
    window.__T = (x, y) => ({ x: x * 1.4 - (yer.x * 1.4 - 450), y: y * 1.4 - (yer.y * 1.4 - 350) });
    window.__alev = null;
    window.namluAlevi = (c, s, rec, x) => { const m = c.getTransform(); const q = m.transformPoint(new DOMPoint(x, 0)); window.__alev = { x: q.x, y: q.y, rec }; };
    window.__kare = (o) => {
      const c = __ctx; c.setTransform(1.4, 0, 0, 1.4, -(yer.x * 1.4 - 450), -(yer.y * 1.4 - 350)); c.clearRect(-2000, -2000, 5000, 5000);
      window.__alev = null;
      // Bot oyunda drawBot → ucCizOlc ile robot olarak çizilir; drawCharacter 'bot' anahtarını tanımaz (CHARACTERS'ta yok).
      if (o.charKey === 'bot') {
        const s = (o.size || 62) / 100;
        c.save(); c.translate(o.x, o.y);
        ucCizOlc(c, { charKey: 'bot', costumeIdx: 0, x: 0, y: 0, size: o.size || 62, aci: o.aci === undefined ? null : o.aci,
          yuruyor: false, walkPhase: 0, aimRaise: o.aim, nisan: o.aim > 0.4, shootRecoil: o.rec, kimlik: o.kimlik || 'bot' });
        ucNamluAlevi(c, o.kimlik || 'bot', s, o.rec);
        c.restore();
        return;
      }
      drawCharacter(c, o.charKey, o.costumeIdx || 0, o.x, o.y, o.size || 70, o.faceDir || 0, 0, o.aim, o.rec, o.gunKey || '', !!o.sol, o.aci === undefined ? null : o.aci, o.kimlik === undefined ? null : o.kimlik, null, false);
    };
    window.__tamam = (a, b2) => Math.hypot(a.x - b2.x, a.y - b2.y);
  });
  return { p, hatalar, ctx };
}

// Sayfa içi: bir 3D atış durumu (oyuncu / bot / uzak oyuncu). Döner: ekran konumları (px).
const SAYFA_3D = `
window.__vur3d = async (o) => {
  const { kimlik, charKey, gunKey, k, rol } = o;
  const aci = k / 16 * Math.PI * 2;
  const x = __yer.x, y = __yer.y;
  const dir = k % 16;
  const sRef = (rol === 'bot' ? 62 : 70) / 100;
  const boyut = rol === 'bot' ? 62 : 70;
  const kare = (aim, rec) => __kare({ charKey, gunKey, x, y, aci, aim, rec, kimlik, size: boyut });
  // yerleş: açı otursun ve ateş duruşu pişsin
  let n = null;
  // NML2: süreye bağlı bekleme (eskiden 100 × 12 ms ≈ 1,2 sn): yavaş makinede SwiftShader ateş duruşunu boş zamanda daha geç pişirir
  const __son = performance.now() + 10000;
  for (let i = 0; performance.now() < __son; i++) {
    kare(1, 0.9);
    await __sleep(12);
    n = UcAvci.namluAtis(kimlik, aci);
    if (i > 14 && n && n.tam) break;
  }
  if (!n || !n.tam) return { hata: 'ateş duruşu önbellekte yok' };
  // ateş
  game.projectiles.length = 0;
  game.shotCount = 0;
  const hedefDx = Math.sin(aci) * 120, hedefDy = Math.cos(aci) * 120;
  if (rol === 'oyuncu') {
    game.player.x = x; game.player.y = y; game.player.charKey = charKey; game.player.costumeIdx = 0; game.player.gun = gunKey || '';
    game.player.walkTimer = 0; game.player.dead = false;
    fireProjectile({ x: x + hedefDx, y: y + hedefDy });
  } else if (rol === 'bot') {
    // BAK1: bot nişanda hedefine bakar: hayaleti botun k yönüne koy (menzilde), oyuncu ters yanda
    const b = game.bot || (game.bot = yeniBot({ x, y }));
    b.x = x; b.y = y; b.lastFire = -1e9; b.walkTimer = 0; b.hp = 99; b.bakisAci = null; // BOT5: bakış yumuşak döner; yön değişince baştan
    game.player.x = x - Math.sin(aci) * 200; game.player.y = y - Math.cos(aci) * 200;
    game.ghosts = [{ x: x + hedefDx, y: y + hedefDy, hp: 9, maxHp: 9, size: 40 }];
    updateBot(0.0001, performance.now() + 5000);
  } else {
    online.remotePlayers = { [kimlik]: { x, y, charKey, costumeIdx: 0, hp: 3, maxHp: 3, aimRaise: 1, recoil: 0, bakisSol: false, aci3d: aci, yurume: 0, name: 'u' } };
    game.ghosts = [{ x: x + hedefDx, y: y + hedefDy, hp: 9, maxHp: 9, size: 40 }];
    uzaktakiAtislar(0.0001, performance.now() + 5000);
  }
  const ps = game.projectiles.filter((p) => p.yeni);
  if (!ps.length) return { hata: 'mermi doğmadı' };
  const sp = { x: ps.reduce((a, p) => a + p.x, 0) / ps.length, y: ps.reduce((a, p) => a + p.y, 0) / ps.length };
  // ateşten sonraki kare: atış duruşu çizilir
  kare(1, rol === 'oyuncu' || rol === 'bot' ? 0.9 : 1);
  const namluEkran = UcAvci.namlu(kimlik);
  const alev = __alev;
  // görünen namlu ucu: modelin ekran izdüşümü
  const ol = UcAvci._test.namluOlc(charKey, 0, gunKey || '', dir, 'shoot', true, o.gercek || null, sRef);
  const ucDunya = { x: x + ol.gercekYerel.x, y: y + ol.gercekYerel.y };
  const S = (q) => __T(q.x, q.y);
  return {
    spawn: S(sp), uc: S(ucDunya), namlu: namluEkran, alev, merkez: S({ x, y }),
    spawnUc: __tamam(S(sp), S(ucDunya)), spawnNamlu: namluEkran ? __tamam(S(sp), namluEkran) : null,
    alevFark: alev ? __tamam(alev, S(sp)) : null, adet: ps.length,
    namluNokta: __tamam(S({ x: x + ol.namluYerelOyun.x, y: y + ol.namluYerelOyun.y }), S(ucDunya)),
  };
};`;

function ozet(liste) { return liste.map((r) => `${r.ad}:${r.fark.toFixed(1)}`).join(' '); }
function dogrula(ad, kayitlar, { alev = true } = {}) {
  sina(`${ad}: mermi ↔ görünen namlu ucu ≤ ${TOL} px (${kayitlar.length} durum)`, () => {
    const kotu = kayitlar.filter((r) => r.hata || r.spawnUc > TOL);
    assert.equal(kotu.length, 0, kotu.map((r) => `${r.ad}${r.hata ? ' ' + r.hata : ' ' + r.spawnUc.toFixed(1)}`).join(', '));
  });
  sina(`${ad}: mermi ↔ çizilen namlu ucu (UcAvci.namlu) ≤ ${TOL} px`, () => {
    const kotu = kayitlar.filter((r) => !r.hata && !(r.spawnNamlu <= TOL));
    assert.equal(kotu.length, 0, kotu.map((r) => `${r.ad} ${r.spawnNamlu && r.spawnNamlu.toFixed(1)}`).join(', '));
  });
  if (alev) {
    sina(`${ad}: namlu alevi mermiyle aynı noktada (≤ ${TOL} px)`, () => {
      const kotu = kayitlar.filter((r) => !r.hata && !(r.alevFark !== null && r.alevFark <= TOL));
      assert.equal(kotu.length, 0, kotu.map((r) => `${r.ad} ${r.alevFark && r.alevFark.toFixed(1)}`).join(', '));
    });
  }
}

const b1 = await chromium.launch({ executablePath: CHROMIUM, args: process.env.NML1_GPU ? ['--use-angle=d3d11'] : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const tumHatalar = [];
try {
  // ---- 1) GLB yüklü ----
  if (bolum(1)) {
    const { p, hatalar } = await sayfaAc(b1);
    await p.evaluate(SAYFA_3D);
    // NML2: MSH5'ten beri rig yalnız Meshy GLB'den kurulur; model gelene dek modelSay null döner (yüklemeyi başlatır): beklenir
    await p.waitForFunction((S) => S.every((g) => UcAvci._test.modelSay('kinkin', 0, g)), SILAHLAR, { timeout: 30000 * SURE });
    await p.waitForFunction(() => window.UcAvci._test.glbDurum().yuklenen.length >= 5, null, { timeout: 20000 * SURE });
    const durum = await p.evaluate(() => UcAvci._test.glbDurum());
    sina('beş GLB de yüklendi (yedekte kalan yok)', () => { assert.equal(durum.yuklenen.length, 5); assert.equal(durum.yedek.length, 0); });
    const kayit = [];
    for (const g of SILAHLAR) {
      const t = TEMEL[g];
      const gercek = [0, -BLENDER_UC[t][0], BLENDER_UC[t][1]];
      for (let k = 0; k < 16; k += 2) {
        const r = await p.evaluate((o) => __vur3d(o), { kimlik: 'ben', charKey: 'kinkin', gunKey: g, k, rol: 'oyuncu', gercek });
        kayit.push({ ad: `${g}/${k}`, ...r });
      }
    }
    dogrula('GLB silahlar (8 silah × 8 yön)', kayit);
    // namlu noktası = Blender namlu ağzı (aynı projeksiyonda)
    sina('GLB: namlu noktası Blender namlu ağzıyla örtüşür (≤ 1 px)', () => {
      const kotu = kayit.filter((r) => !(r.namluNokta <= 1));
      assert.equal(kotu.length, 0, kotu.map((r) => `${r.ad} ${r.namluNokta && r.namluNokta.toFixed(2)}`).join(', '));
    });
    if (EKRAN) {
      fs.mkdirSync(EKRAN, { recursive: true });
      for (const g of ['baloncuk', 'lazer', 'bazuka', 'yildiz']) {
        const r = await p.evaluate((o) => __vur3d(o), { kimlik: 'ben', charKey: 'kinkin', gunKey: g, k: 4, rol: 'oyuncu', gercek: [0, -BLENDER_UC[TEMEL[g]][0], BLENDER_UC[TEMEL[g]][1]] });
        const url = await p.evaluate((r) => {
          const c = __ctx; c.setTransform(1, 0, 0, 1, 0, 0);
          c.fillStyle = '#fde047'; c.strokeStyle = '#1b1030'; c.lineWidth = 2;
          c.beginPath(); c.arc(r.spawn.x, r.spawn.y, 6, 0, 7); c.fill(); c.stroke();
          return __cv.toDataURL('image/png');
        }, r);
        fs.writeFileSync(path.join(EKRAN, `el-${g}-glb.png`), Buffer.from(url.split(',')[1], 'base64'));
      }
    }
    tumHatalar.push(...hatalar);
    await p.context().close();
  }
  // ---- 2) kod yedeği (GLB yüklenemez) ----
  if (bolum(2)) {
    const { p, hatalar } = await sayfaAc(b1, { glbEngelle: true });
    await p.evaluate(SAYFA_3D);
    const kayit = [];
    for (const g of SILAHLAR) {
      for (let k = 0; k < 16; k += 4) {
        const r = await p.evaluate((o) => __vur3d(o), { kimlik: 'ben', charKey: 'kinkin', gunKey: g, k, rol: 'oyuncu' });
        kayit.push({ ad: `${g}/${k}`, ...r });
      }
    }
    const d2 = await p.evaluate(() => UcAvci._test.glbDurum());
    sina('GLB engelli: silahlar kod yedeğinde', () => assert.equal(d2.yuklenen.length, 0));
    dogrula('kod yedeği silahlar (8 silah × 4 yön)', kayit);
    // ---- 3) karakter imza silahları, bot, uzak oyuncu ----
    const kk = [];
    for (const c of KARAKTERLER) {
      for (let k = 0; k < 16; k += 4) {
        const r = await p.evaluate((o) => __vur3d(o), { kimlik: 'ben', charKey: c, gunKey: '', k, rol: 'oyuncu' });
        kk.push({ ad: `${c}/${k}`, ...r });
      }
    }
    dogrula('karakter imza silahları (12 karakter × 4 yön)', kk);
    const bot = [];
    for (let k = 0; k < 16; k += 4) {
      const r = await p.evaluate((o) => __vur3d(o), { kimlik: 'bot', charKey: 'bot', gunKey: '', k, rol: 'bot' });
      bot.push({ ad: `bot/${k}`, ...r });
    }
    dogrula('bot silahı (4 yön)', bot);
    const uzak = [];
    for (const c of ['kinkin', 'ponko', 'kornet']) for (let k = 0; k < 16; k += 4) {
      const r = await p.evaluate((o) => __vur3d(o), { kimlik: 'u1', charKey: c, gunKey: '', k, rol: 'uzak' });
      uzak.push({ ad: `${c}/${k}`, ...r });
    }
    dogrula('uzak oyuncunun görsel mermisi (3 karakter × 4 yön)', uzak);
    tumHatalar.push(...hatalar);
    await p.context().close();
  }
  // ---- 4) 3D kapalı (MSH5): durağan Meshy karesi; mermi doğum noktası karenin (avcının) üstünde ----
  // Kodla silah çizimi kalmadı: silah, karenin içindeki Meshy imza silahıdır (bekleme duruşunda aşağıda tutulur). Mermi doğum noktası 3D
  // yoldakiyle aynı atış duruşunun namlu ucudur (meshyKareNamlu); bu yüzden avcıdan birkaç on px öndedir. Sınananlar: avcı karesine yakın
  // (≤ 45 ekran px), bakış yönünde (sağda sağ, solda sol) ve sola bakışta tam aynalı.
  if (bolum(4)) {
    const { p, hatalar } = await sayfaAc(b1, { uc3d: false, gorselHepsi: true });
    const sonuc = await p.evaluate(async () => {
      const W = 900, H = 700;
      const x = __yer.x, y = __yer.y;
      const sonuc = {};
      const durumlar = [];
      for (const c of ['kinkin', 'veryi', 'mark', 'kornet', 'kent', 'ponko', 'gul', 'rani', 'beti', 'fanatik', 'silsen', 'sercin']) for (const sol of [false, true]) durumlar.push([c, '', sol]);
      for (const [charKey, gunKey, sol] of durumlar) {
        __kare({ charKey, gunKey, x, y, aim: 1, rec: 0.9, sol, aci: undefined, kimlik: undefined });
        const A = __ctx.getImageData(0, 0, W, H).data;
        const pk = [];
        for (let i = 0; i < A.length; i += 4) if (A[i + 3] > 40) { const q = i / 4; pk.push([q % W, Math.floor(q / W)]); }
        game.projectiles.length = 0; game.shotCount = 0;
        game.player.x = x; game.player.y = y; game.player.charKey = charKey; game.player.costumeIdx = 0; game.player.gun = gunKey; game.player.walkTimer = 0; game.player.dead = false;
        fireProjectile({ x: x + (sol ? -100 : 100), y: y + 5 });
        const ps = game.projectiles.filter((p) => p.yeni);
        const sp = __T(ps.reduce((a, p) => a + p.x, 0) / ps.length, ps.reduce((a, p) => a + p.y, 0) / ps.length);
        let enYakin = Infinity, sagUc = -Infinity, solUc = Infinity;
        for (const [px, py] of pk) { const d = Math.hypot(px - sp.x, py - sp.y); if (d < enYakin) enYakin = d; if (px > sagUc) sagUc = px; if (px < solUc) solUc = px; }
        sonuc[`${charKey}|${sol ? 'sol' : 'sag'}`] = { piksel: pk.length, enYakin, spx: sp.x };
      }
      return sonuc;
    });
    const hepsi = Object.entries(sonuc);
    sina(`3D kapalı: ${hepsi.length} (karakter × yön) için durağan Meshy karesi çizildi`, () => assert.ok(hepsi.every(([, r]) => r.piksel > 500), hepsi.filter(([, r]) => r.piksel <= 500).map(([a]) => a).join(', ')));
    sina('3D kapalı: mermi doğum noktası avcı karesine yakın (en yakın piksel ≤ 45 ekran px)', () => {
      const kotu = hepsi.filter(([, r]) => r.enYakin > 45);
      assert.equal(kotu.length, 0, kotu.map(([a, r]) => `${a} ${r.enYakin.toFixed(1)}`).join(', '));
    });
    sina('3D kapalı: mermi bakış yönünde çıkar; sola bakışta sağın tam aynası', () => {
      const yonHata = [];
      for (const [a, r] of hepsi) { const sol = a.endsWith('|sol'); if (sol ? r.spx >= 450 : r.spx <= 450) yonHata.push(a); }
      assert.deepEqual(yonHata, []);
      const aynaHata = hepsi.filter(([a, r]) => a.endsWith('|sag')).filter(([a, r]) => Math.abs((r.spx - 450) + (sonuc[a.replace('|sag', '|sol')].spx - 450)) > 0.6).map(([a]) => a);
      assert.deepEqual(aynaHata, []);
    });
    if (process.env.NML1_RAPOR) console.log(JSON.stringify(sonuc, null, 1));
    tumHatalar.push(...hatalar);
    await p.context().close();
  }
  // ---- 5) gerçek oyun döngüsü (390×844): ilk çizilen mermi namlu ucunda; ekran görüntüleri ----
  if (bolum(5)) {
    const { p, hatalar } = await sayfaAc(b1, { viewport: { width: 390, height: 844 }, olcek: 2 });
    await p.waitForFunction(() => window.UcAvci._test.glbDurum().yuklenen.length >= 0);
    await p.evaluate(() => { for (const g of ['baloncuk', 'lazer', 'yesil', 'bazuka', 'pompali']) UcAvci._test.modelSay('kinkin', 0, g); });
    await p.waitForFunction(() => window.UcAvci._test.glbDurum().yuklenen.length >= 5, null, { timeout: 20000 * SURE });
    await p.evaluate(() => {
      window.__hedef = null; window.__kayit = null; window.__dondur = false;
      const eskiHedef = window.nearestGhost;
      window.nearestGhost = (r) => window.__hedef || eskiHedef(r);
      const eskiCiz = window.drawProjectile;
      window.drawProjectile = (ctx, pr) => {
        if (pr.oyuncuMermisi && !pr.__gordu && window.__hedef) {
          pr.__gordu = true;
          const T = ctx.getTransform();
          const sp = T.transformPoint(new DOMPoint(pr.x, pr.y));
          const dpr = window.devicePixelRatio || 1;
          window.__kayit = { dt: game._sonDt || 0, sp: { x: sp.x, y: sp.y }, dpr, wx: pr.x, wy: pr.y, yeni: !!pr.yeni, kare: 1, /* NML3: yeni atışın ilk karesi kare hızından bağımsız tam tepmeyle (kare 1) çizilir */ T: { a: T.a, b: T.b, c: T.c, d: T.d, e: T.e, f: T.f } };
          queueMicrotask(() => { window.__kayit.namlu = UcAvci.namlu('ben'); }); // aynı karede oyuncu da çizildikten sonra
          if (window.__dondur) game.running = false; // bu karede dur: tuval ilk karedeki durumda kalır
        }
        return eskiCiz(ctx, pr);
      };
      game.player.fireDelay = 100;
    });
    await p.evaluate(() => { game.running = true; game.lastFire = 0; requestAnimationFrame((z) => gameLoop(z, _donguNo)); });
    await p.waitForTimeout(600);
    const kayit = [];
    const ekranlar = [['baloncuk', 6], ['lazer', 2], ['bazuka', 10], ['pompali', 14]];
    for (const g of ['baloncuk', 'lazer', 'yesil', 'pompali', 'bazuka']) {
      for (const k of [2, 6, 10, 14]) {
        const dondur = !!EKRAN && ekranlar.some(([a, kk]) => a === g && kk === k);
        const r = await p.evaluate(async ({ g, k, dondur }) => {
          const aci = k / 16 * Math.PI * 2;
          game.projectiles.length = 0; window.__kayit = null; window.__dondur = false;
          game.player.gun = g; game.player.charKey = 'kinkin'; game.player.costumeIdx = 0; game.player.dead = false; game.ghosts = [];
          game.player.invuln = 0; // yanıp sönme yok: namlu çizildiği karede okunur
          game.player.fireDelay = 100; game.lastFire = performance.now() + 1e9; // hedef verilene kadar ateş yok
          window.__hedef = null;
          // açı otursun (hedefsiz: model aci3d'ye döner), ateş duruşları pişsin
          game.player.aci3d = aci;
          for (let i = 0; i < 200; i++) { // açı otursun (yavaş karelerde de)
            await new Promise((r) => requestAnimationFrame(r));
            const a0 = UcAvci._test.aciOku('ben');
            if (a0 !== null && Math.abs(Math.atan2(Math.sin(aci - a0), Math.cos(aci - a0))) < 0.02) break;
          }
          // ısınmanın atış duruşu adımı (16 yön) eşzamanlı yapılır; swiftshader'da ısınma saniyelerce sürer
          UcAvci._test.atisIsit('kinkin', 0, g, 0.7);
          if (dondur) window.__dondur = true;
          window.__hedef = { x: game.player.x + Math.sin(aci) * 130, y: game.player.y + Math.cos(aci) * 130 };
          game.lastFire = 0;
          for (let i = 0; i < 80 && !(window.__kayit && window.__kayit.namlu !== undefined); i++) await __sleep(25);
          const kay = window.__kayit;
          window.__hedef = null; game.lastFire = performance.now() + 1e9;
          if (!kay) return { hata: 'mermi çizilmedi' };
          const gerekir = { baloncuk: [22.7, 3], lazer: [34, 4], yesil: [29.05, 3.4], pompali: [29.05, 4.2], bazuka: [39.45, 0] }[g];
          const dir = k % 16;
          const ol = UcAvci._test.namluOlc('kinkin', 0, g, dir, 'shoot', true, [0, -gerekir[0], gerekir[1]], 0.7, kay.kare);
          const T = new DOMMatrix([kay.T.a, kay.T.b, kay.T.c, kay.T.d, kay.T.e, kay.T.f]);
          const uc = T.transformPoint(new DOMPoint(game.player.x + ol.gercekYerel.x, game.player.y + ol.gercekYerel.y));
          const namlu = kay.namlu;
          const pe = { x: game.player.x, y: game.player.y };
          const pEkran = T.transformPoint(new DOMPoint(pe.x, pe.y));
          return {
            spawnUc: Math.hypot(kay.sp.x - uc.x, kay.sp.y - uc.y) / kay.dpr, // CSS px
            spawnNamlu: namlu ? Math.hypot(kay.sp.x - namlu.x, kay.sp.y - namlu.y) / kay.dpr : null,
            merkezUzak: Math.hypot(kay.sp.x - pEkran.x, kay.sp.y - pEkran.y) / kay.dpr, yeni: kay.yeni, dt: kay.dt, kare: kay.kare,
            dbg: { sp: kay.sp, uc, namlu, loc: ol.gercekYerel, nloc: ol.namluYerelOyun, aci: game.player.aci3d, k, w: [kay.wx, kay.wy], pl: pe },
            oyuncuEkran: { x: pEkran.x / kay.dpr, y: pEkran.y / kay.dpr }, mermiEkran: { x: kay.sp.x / kay.dpr, y: kay.sp.y / kay.dpr },
          };
        }, { g, k, dondur });
        kayit.push({ ad: `${g}/${k}`, ...r });
        if (dondur && !r.hata && EKRAN) {
          fs.mkdirSync(EKRAN, { recursive: true });
          const mx = r.mermiEkran.x, my = r.mermiEkran.y, px = r.oyuncuEkran.x, py = r.oyuncuEkran.y;
          const cx = (mx + px) / 2, cy = (my + py) / 2;
          const clip = { x: Math.max(0, Math.min(390 - 160, cx - 80)), y: Math.max(0, Math.min(844 - 160, cy - 80)), width: 160, height: 160 };
          await p.screenshot({ path: path.join(EKRAN, `ates-${g}.png`), clip });
          await p.screenshot({ path: path.join(EKRAN, `ates-${g}-tam.png`) });
          await p.evaluate(() => { window.__dondur = false; game.running = true; requestAnimationFrame((z) => gameLoop(z, _donguNo)); });
        }
      }
    }
    sina(`gerçek döngü: ilk çizilen mermi görünen namlu ucunda (5 silah × 4 yön, ≤ ${TOL} px)`, () => {
      const kotu = kayit.filter((r) => r.hata || r.spawnUc > TOL);
      assert.equal(kotu.length, 0, kotu.map((r) => `${r.ad}${r.hata ? ' ' + r.hata : ' ' + r.spawnUc.toFixed(1)}`).join(', '));
    });
    // Çizilen duruş atıştan sonraki karenin geri tepmesine (1 − dt·6) göre seçilir; yavaş karede kare 0'dır.
    // NML2: zayıf makinede (SwiftShader) her kare oyunun dt tavanında (50 ms, < 20 fps) kalır; çizilen duruş o zaman hep kare 0'dır ve
    // UcAvci.namlu bir sonraki yavaş karenin duruşunu okur: bu karşılaştırma kare hızına bağlıdır. Tüm kareler tavandaysa ✓ verilmez,
    // açıkça "atlandı" yazılır; mermi ↔ görünen namlu ucu sınaması (yukarıda) her makinede sıkı kalır.
    const yavas = kayit.filter((r) => !r.hata).every((r) => (r.dt || 0) >= 0.049);
    if (yavas) sonuclar.push(`– gerçek döngü: çizilen namlu ucu karşılaştırması ATLANDI (tüm kareler 50 ms dt tavanında, < 20 fps; kare hızına bağlı ölçüm)`);
    else sina(`gerçek döngü: ilk çizilen mermi çizilen namlu ucunda (UcAvci.namlu; ortanca ≤ ${TOL} px)`, () => {
      const d = kayit.filter((r) => !r.hata).map((r) => r.spawnNamlu).sort((x, y) => x - y);
      assert.ok(d.length === kayit.length && d[Math.floor(d.length / 2)] <= TOL, `ortanca=${d[Math.floor(d.length / 2)]}; ` +
        kayit.filter((r) => !r.hata).map((r) => `${r.ad}:${r.spawnNamlu && r.spawnNamlu.toFixed(1)} dt=${Math.round((r.dt || 0) * 1000)}ms kare=${r.kare}`).join(', '));
    });
    // Eşik 4 px (eskiden 10, sonra 6): Meshy Kinkin'in (MSH1) kolu kısa; kameraya doğru nişanda (yön 14) namlu perspektifle gövdeye
    // yaklaşır; en kısa silah baloncukta 5,4 px ölçüldü (TPM2/TPM3 gövde tepmesiyle; mermi görünen uçta: uc = 0,0). Mermi yine görünen
    // namlu ucundadır (üstteki ≤ 6 px sınaması); bu sınama yalnız gövde merkezindeki yedek noktayı (≈ 0 px) ayıklar.
    sina('gerçek döngü: mermi karakter merkezinden değil namludan çıkar (ilk karede merkezden > 4 px)', () => {
      const kotu = kayit.filter((r) => !r.hata && !(r.merkezUzak > 4) && !(Math.hypot(r.dbg.uc.x / 2 - r.oyuncuEkran.x, r.dbg.uc.y / 2 - r.oyuncuEkran.y) <= 4)) /* kameraya doğru nişanda görünen ucun kendisi de merkeze bu kadar yakınsa sayılmaz (olcek 2) */;
      assert.equal(kotu.length, 0, kotu.map((r) => `${r.ad} merkez=${r.merkezUzak && r.merkezUzak.toFixed(1)}`).join(', '));
    });
    if (process.env.NML1_RAPOR) console.log(JSON.stringify(kayit[0].dbg), kayit.map((r) => `${r.ad} uc=${r.spawnUc && r.spawnUc.toFixed(1)} namlu=${r.spawnNamlu && r.spawnNamlu.toFixed(1)} merkez=${r.merkezUzak && r.merkezUzak.toFixed(1)}`).join('\n'));
    tumHatalar.push(...hatalar);
    await p.context().close();
  }
  // ---- 6) ATS1: 12 avcı kendi silahıyla gerçek oyun döngüsünde; mermi doğduğu karede çizilen namlunun ucunda. İki çizim yolu da ölçülür ----
  if (bolum(6)) for (const canli of process.env.NML1_YOL ? [process.env.NML1_YOL === "canli"] : [false, true]) {
    const { p, hatalar } = await sayfaAc(b1, { canliBen: canli });
    const kayit = await p.evaluate(async (K) => {
      const bekle = () => new Promise((c) => requestAnimationFrame(c)); const cikti = [];
      let hedef = null, kay = null; const eskiHedef = window.nearestGhost, eskiCiz = window.drawProjectile;
      window.nearestGhost = (r) => hedef || eskiHedef(r);
      window.drawProjectile = (c, pr) => {
        if (pr.oyuncuMermisi && !pr.__gordu && hedef) {
          pr.__gordu = true; const k = kay = { T: c.getTransform(), x: pr.x, y: pr.y, dt: game._sonDt || 0 };
          queueMicrotask(() => { k.namlu = UcAvci.namlu('ben'); const a = UcAvci.ayaklar && UcAvci.ayaklar('ben'); k.not = 'yon=' + (UcAvci._test.aciOku('ben') - game.player.aci3d).toFixed(3) + ' m=' + k.x.toFixed(0) + ',' + k.y.toFixed(0) + ' ' + JSON.stringify(UcAvci.namluYerel('ben')) + (a ? 'tam=' + a.tam + ' ' + a.poz + a.kare : '') + ' ' + UcAvci._test.atisSay(game.player.charKey, 0, ''); }); // çizim karesi biter bitmez: sonraki karenin duruşu okunmasın
        }
        return eskiCiz(c, pr);
      };
      game.running = true; game.lastFire = performance.now() + 1e9; requestAnimationFrame((z) => gameLoop(z, _donguNo));
      for (const ch of K) for (const k of [2, 6, 10, 14]) {
        const aci = k / 16 * Math.PI * 2, P = game.player;
        hedef = null; kay = null; game.projectiles.length = 0; game.ghosts = []; P.gun = ''; P.charKey = ch; P.costumeIdx = 0; P.dead = false; P.hp = P.maxHp || 3; P.fireDelay = 100; P.invuln = 0; /* dokunulmaz avcı yanıp söner: çizilmediği karede eski namlu okunur */ P.aci3d = aci; game.lastFire = performance.now() + 1e9;
        for (let i = 0; i < 90; i++) { await bekle(); const a0 = UcAvci._test.aciOku('ben'); if (i > 20 && a0 !== null && Math.abs(Math.atan2(Math.sin(aci - a0), Math.cos(aci - a0))) < 0.02) break; }
        if (k === 2) for (let i = 0; i < 1200; i++) { await bekle(); if (i > 30 && UcAvci._test.atisSay(ch, 0, '') >= 16 && (i > 90 || UcAvci._sayac().isinmaKalan === 0)) break; }
        hedef = { x: P.x + Math.sin(aci) * 130, y: P.y + Math.cos(aci) * 130 }; game.lastFire = 0;
        for (let i = 0; i < 160 && !(kay && kay.namlu !== undefined); i++) await new Promise((c) => setTimeout(c, 25));
        if (!kay) { cikti.push({ ad: ch + '/' + k, hata: 'mermi çizilmedi' }); continue; }
        const d = window.devicePixelRatio || 1, m = kay.T.transformPoint(new DOMPoint(kay.x, kay.y)), o = kay.T.transformPoint(new DOMPoint(P.x, P.y));
        cikti.push({ ad: ch + '/' + k, fark: kay.namlu ? Math.hypot(m.x - kay.namlu.x, m.y - kay.namlu.y) / d : null, merkez: Math.hypot(m.x - o.x, m.y - o.y) / d, dt: kay.dt, not: kay.not });
      }
      return cikti;
    }, KARAKTERLER);
    const yol = canli ? 'canlı çizim (bilgisayar)' : 'hazır duruş (telefon)';
    if (process.env.NML1_RAPOR) console.log(yol, kayit.map((r) => `${r.ad} fark=${r.fark && r.fark.toFixed(1)} merkez=${r.merkez && r.merkez.toFixed(1)} dt=${Math.round((r.dt || 0) * 1000)} ${r.not}`).join('\n'));
    for (const ch of KARAKTERLER) sina(`${yol}: ${ch} mermisi kendi silahının ucundan çıkar (4 yön, ≤ ${TOL} px)`, () => {
      const kotu = kayit.filter((r) => r.ad.startsWith(ch + '/') && !(r.fark !== null && r.fark <= TOL));
      assert.equal(kotu.length, 0, kotu.map((r) => `${r.ad} ${r.hata || (r.fark === null ? 'namlu yok' : r.fark.toFixed(1))} dt=${Math.round((r.dt || 0) * 1000)}`).join(', '));
    });
    tumHatalar.push(...hatalar);
    await p.context().close();
  }
} catch (e) { sonuclar.push('✗ YARIDA KALDI: ' + String(e && e.stack || e).slice(0, 400));
} finally {
  await b1.close();
  sunucu.close();
}
sina('sayfa hatası yok', () => assert.deepEqual(tumHatalar, []));
console.log(sonuclar.join('\n'));
const hata = sonuclar.filter((s) => s.startsWith('✗')).length;
console.log(hata ? `\n${hata} sınama BAŞARISIZ` : `\nHepsi geçti (${sonuclar.length})`);
process.exit(hata ? 1 : 0);
