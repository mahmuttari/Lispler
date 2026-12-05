// Hayalet Avcıları UC3K: 3D avcılar oyuncu kapatmadıkça 2D yedeğe düşmez.
// Yavaşlıkta 3D kapanmaz, "hafif kip"e geçer (yalnız pişmiş duruşlar; eksik duruşa en yakın pişmiş duruş, yeni pişirme
// kare dışında ya da bütçeyle). save.ayar3d yalnız oyuncunun Ayarlar düğmesiyle değişir; eski sürümlerin kendiliğinden
// yazdığı ayar3d:false (kaynağı bilinmeyen) açılışta yeniden açılır. WebGL yoksa 2D yol bugünkü gibi çalışır.
// Çalıştırma: node test/uc3k.test.mjs (Playwright + Chromium; SwiftShader). Ekran kanıtları: UC3K_EKRAN klasörü.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const EKRAN = process.env.UC3K_EKRAN || '';
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4' };
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;
const SAVE = 'hayaletAvcilariSave_v1';
const sonuclar = [];
function sina(ad, fn) {
  try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); }
}
const CHROMIUM = process.env.CHROMIUM || '/opt/pw-browsers/chromium';

// kayit: sayfa ilk açılırken localStorage'a konan kayıt (yeniden yüklemede üzerine yazılmaz).
// webglYok: getContext('webgl*') null döner (WebGL'siz cihaz benzetimi).
async function sayfaAc(b, { kayit = null, webglYok = false } = {}) {
  const hatalar = [];
  const p = await b.newPage({ viewport: { width: 844, height: 390 } });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(({ save, anahtar, webglYok }) => {
    localStorage.setItem('hayaletAvcilariDil', 'tr');
    localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
    if (save && !localStorage.getItem(anahtar)) localStorage.setItem(anahtar, JSON.stringify(save));
    if (webglYok) {
      const asil = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (tur, ...ek) {
        if (/webgl/i.test(String(tur))) return null;
        return asil.call(this, tur, ...ek);
      };
    }
    // Sayaçlar: yedeğe giriş (MSH5: 3D çizilemeyince basılan durağan Meshy karesi, meshyKareCiz) ve gösterilen bildirimler.
    window.__uc3k = { yedek: 0, botYedek: 0, bildirim: [], yavasOlay: 0, ucTrue: 0 };
    window.addEventListener('uc-avci-yavas', () => { window.__uc3k.yavasOlay++; });
    document.addEventListener('DOMContentLoaded', () => {
      const sar = (ad, fn) => {
        const asil = window[ad];
        if (typeof asil !== 'function') return;
        window[ad] = function (...a) { fn(a); return asil.apply(this, a); };
      };
      sar('meshyKareCiz', (a) => { window.__uc3k.yedek++; if (a[1] === 'bot') window.__uc3k.botYedek++; });
      sar('meshyAtlasCiz', (a) => { window.__uc3k.yedek++; if (a[1] === 'bot') window.__uc3k.botYedek++; }); // MSH6: 3D yoksa önce kare tablosu
      sar('showToast', (a) => { window.__uc3k.bildirim.push(String(a[0])); });
    });
  }, { save: kayit, anahtar: SAVE, webglYok });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && !!window.UcAvci);
  return { p, hatalar };
}

// MSH5: kod iskeleti yedeği yok; avcı ancak Meshy GLB'si yüklenince 3D çizilir. Hemen çizen sınamalar için bütün modeller önce yüklenir.
const modelleriYukle = (p) => p.evaluate(async () => {
  const T = window.UcAvci._test;
  const isler = [];
  for (const k of [...Object.keys(CHARACTERS), 'bot']) for (let i = 0; i < (k === 'bot' ? 1 : COSTUMES[k].length); i++) isler.push([k, i]);
  for (const [k, i] of isler) T.rigAl(k, i, '');
  await Promise.all(isler.map(([k]) => T.avciGlbBekle(k)));
  await T.silahBekle();
});

// UcAvci.ciz'in true döndüğü çağrıları sayar (3D tuvalden basılan avcı).
const ucSay = () => {
  const asil = UcAvci.ciz;
  if (asil.__uc3k) return;
  const sar = function (...a) { const r = asil.apply(this, a); if (r) window.__uc3k.ucTrue++; return r; };
  sar.__uc3k = true;
  UcAvci.ciz = sar;
};

const b = await chromium.launch({ executablePath: CHROMIUM, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
let b2 = null;
try {
  // ---- a) Yavaşlık benzetimi: 3D kapanmaz, hafif kipe geçer; kayıt bozulmaz, bildirim yok, 2D yedeğe düşülmez ----
  const A = await sayfaAc(b);
  await A.p.waitForFunction(() => window.UcAvci.hazir === true, null, { timeout: 15000 });
  await modelleriYukle(A.p);
  await A.p.evaluate(ucSay);
  // a0) Normal kipte de: çevrimiçi 4. ve sonraki oyuncu (sadeceOnbellek) önbellekte duruşu yokken 2D'ye düşmez.
  const a0 = await A.p.evaluate(() => {
    const cv = document.createElement('canvas'); cv.width = 240; cv.height = 260;
    const ctx = cv.getContext('2d');
    const once = window.__uc3k.yedek, uc0 = window.__uc3k.ucTrue;
    drawCharacter(ctx, 'silsen', 1, 120, 180, 70, 0, 0, 0, 0, '', null, 1.1, 'uzak-a0', null, true);
    return { hafif: UcAvci._sayac().hafif, yedek: window.__uc3k.yedek - once, uc: window.__uc3k.ucTrue - uc0 };
  });
  sina('a0) normal kipte önbelleksiz çevrimiçi 4. oyuncu (sadeceOnbellek) 3D çizilir, 2D yedeğe girilmez', () => {
    assert.notEqual(a0.hafif, true);
    assert.equal(a0.yedek, 0, `yedek=${a0.yedek}`);
    assert.equal(a0.uc, 1, `ucTrue=${a0.uc}`);
  });
  const a = await A.p.evaluate((anahtar) => {
    const cv = document.createElement('canvas'); cv.width = 240; cv.height = 260;
    const ctx = cv.getContext('2d');
    const dolu = () => { const d = ctx.getImageData(0, 0, 240, 260).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 128) n++; return n; };
    // Oyuncu avcısı bir kez görünsün (ilk görünüş pişer), sonra ısınma süresi bitmiş sayılsın.
    drawCharacter(ctx, 'kinkin', 0, 120, 180, 80, 0, 0, 0, 0, '', null, 0.6, 'ben');
    UcAvci._test.ilkOyunCiz(performance.now() - 21000);
    const bas = { yedek: window.__uc3k.yedek };
    for (let i = 0; i < 30; i++) { UcAvci.sureEkle(30); UcAvci.kareBitti(60); }
    const s1 = UcAvci._sayac();
    const sonra = {
      hazir: UcAvci.hazir, destek: UcAvci.destek(), hafif: s1.hafif, aralik: s1.hafifAralik,
      sav: save.ayar3d, kayit: (JSON.parse(localStorage.getItem(anahtar) || '{}')).ayar3d,
      bildirim: window.__uc3k.bildirim.filter((m) => /3D/.test(m)), yavasOlay: window.__uc3k.yavasOlay,
    };
    // Hafif kipte eksik duruşlar: aynı grubun bilinmeyen yönleri/duruşları kare içinde pişirilmez, en yakın pişmiş basılır.
    const bake0 = UcAvci._sayac().oyunBake;
    let minDolu = Infinity;
    for (let k = 0; k < 24; k++) {
      ctx.clearRect(0, 0, 240, 260);
      drawCharacter(ctx, 'kinkin', 0, 120, 180, 80, 0, k % 2 ? 0.3 + k * 0.05 : 0, k % 3 ? 1 : 0, k % 4 ? 0 : 0.6, '', null, k * 0.27, 'ben');
      minDolu = Math.min(minDolu, dolu());
      UcAvci.kareBitti(10);
    }
    const eksikDurus = { oyunBake: UcAvci._sayac().oyunBake - bake0, minDolu };
    // İlk kez görülen grup (önbellekte hiç duruşu yok): bir kez pişer, 2D'ye düşmez.
    const bake1 = UcAvci._sayac().oyunBake;
    ctx.clearRect(0, 0, 240, 260);
    drawCharacter(ctx, 'veryi', 1, 120, 180, 80, 0, 0, 0, 0, 'uc3k-yeni', null, 1.2, 'ben');
    const ilkGorunus = { oyunBake: UcAvci._sayac().oyunBake - bake1, dolu: dolu() };
    // Çevrimiçi 4. ve sonraki oyuncu (sadeceOnbellek) önbellekte hiç duruşu yokken de 3D çizilir.
    ctx.clearRect(0, 0, 240, 260);
    drawCharacter(ctx, 'mark', 2, 120, 180, 70, 0, 0, 0, 0, '', null, 2.1, 'uzak-uc3k', null, true);
    const uzak = { dolu: dolu() };
    // Bot: hafif kipte bilinmeyen yön de 3D'den.
    ctx.clearRect(0, 0, 240, 260);
    const botCiz = UcAvci.ciz(ctx, { charKey: 'bot', costumeIdx: 0, x: 120, y: 180, size: 70, aci: 2.9, yuruyor: true, walkPhase: 0.37, kimlik: 'bot' });
    const bot = { ciz: botCiz, dolu: dolu() };
    // Hafif kipte de yavaş: 3D yine açık, pişirme bütçesi düşer (aralık büyür).
    for (let i = 0; i < 40; i++) { UcAvci.sureEkle(30); UcAvci.kareBitti(60); }
    const s2 = UcAvci._sayac();
    const dahaYavas = { hazir: UcAvci.hazir, destek: UcAvci.destek(), hafif: s2.hafif, aralik: s2.hafifAralik };
    return { bas, sonra, eksikDurus, ilkGorunus, uzak, bot, dahaYavas, yedekSon: window.__uc3k.yedek - bas.yedek,
      botYedek: window.__uc3k.botYedek };
  }, SAVE);
  sina('a) yavaş karelerde 3D kapanmaz (hazir, destek true) ve hafif kipe geçer', () => {
    assert.equal(a.sonra.hazir, true);
    assert.equal(a.sonra.destek, true);
    assert.equal(a.sonra.hafif, true);
  });
  sina('a) otomatik geçiş kaydı bozmaz (save.ayar3d ve kayıt true), bildirim ve uc-avci-yavas olayı yok', () => {
    assert.equal(a.sonra.sav, true);
    assert.notEqual(a.sonra.kayit, false);
    assert.deepEqual(a.sonra.bildirim, []);
    assert.equal(a.sonra.yavasOlay, 0);
  });
  sina('a) hafif kipte eksik duruş kare içinde pişirilmez, en yakın pişmiş duruş basılır (her karede dolu)', () => {
    assert.equal(a.eksikDurus.oyunBake, 0, `oyunBake=${a.eksikDurus.oyunBake}`);
    assert.ok(a.eksikDurus.minDolu > 150, `en az dolu=${a.eksikDurus.minDolu}`);
  });
  sina('a) hafif kipte ilk kez görülen avcı bir kez pişer ve 3D çizilir', () => {
    assert.ok(a.ilkGorunus.oyunBake <= 1, `oyunBake=${a.ilkGorunus.oyunBake}`);
    assert.ok(a.ilkGorunus.dolu > 150, `dolu=${a.ilkGorunus.dolu}`);
  });
  sina('a) çevrimiçi 4. oyuncu (sadeceOnbellek) önbelleksizken de 3D çizilir', () => {
    assert.ok(a.uzak.dolu > 150, `dolu=${a.uzak.dolu}`);
  });
  sina('a) bot hafif kipte bilinmeyen yönde de 3D çizilir', () => {
    assert.equal(a.bot.ciz, true);
    assert.ok(a.bot.dolu > 150, `dolu=${a.bot.dolu}`);
  });
  sina('a) hafif kipte de yavaşsa 3D açık kalır, pişirme bütçesi düşer', () => {
    assert.equal(a.dahaYavas.hazir, true);
    assert.equal(a.dahaYavas.destek, true);
    assert.equal(a.dahaYavas.hafif, true);
    assert.ok(a.dahaYavas.aralik > a.sonra.aralik, `aralık ${a.sonra.aralik} → ${a.dahaYavas.aralik}`);
  });
  sina('a) hafif kipteki çizimlerin hiçbiri yedeğe (durağan Meshy karesi) girmez', () => {
    assert.equal(a.yedekSon, 0, `yedek=${a.yedekSon}`);
    assert.equal(a.botYedek, 0, `bot yedek=${a.botYedek}`);
  });

  // a2) Gerçek oyun döngüsü: eşik sıfırlanınca her pencere "yavaş" sayılır; oyun, oyuncu ve bot 3D'de kalır.
  const a2 = await A.p.evaluate(async (anahtar) => {
    const ayar0 = { ...UcAvci.ayar };
    window.__uc3k.yedek = 0; window.__uc3k.botYedek = 0; window.__uc3k.bildirim.length = 0;
    startGame();
    game.spawnTimer = 1e9; game.player.invuln = 1e9; game.player.hp = game.player.maxHp;
    UcAvci._test.ilkOyunCiz(performance.now() - 21000);
    UcAvci.ayar.esikMs = 0; UcAvci.ayar.payEsik = 0; UcAvci.ayar.enAz = 3;
    const t0 = performance.now();
    await new Promise((coz) => {
      const yuru = () => {
        const t = performance.now() - t0;
        game.inputDir.x = Math.cos(t / 400); game.inputDir.y = Math.sin(t / 400);
        if (t > 2500) return coz();
        requestAnimationFrame(yuru);
      };
      requestAnimationFrame(yuru);
    });
    const s = UcAvci._sayac();
    const sonuc = { hazir: UcAvci.hazir, destek: UcAvci.destek(), hafif: s.hafif, calisiyor: game.running,
      sav: save.ayar3d, kayit: (JSON.parse(localStorage.getItem(anahtar) || '{}')).ayar3d,
      yedek: window.__uc3k.yedek, botYedek: window.__uc3k.botYedek, bot: !!(game.bots && game.bots.length) || !!game.bot,
      bildirim: window.__uc3k.bildirim.filter((m) => /3D/.test(m)) };
    Object.assign(UcAvci.ayar, ayar0);
    game.inputDir.x = 0; game.inputDir.y = 0;
    return sonuc;
  }, SAVE);
  if (EKRAN) await A.p.screenshot({ path: path.join(EKRAN, 'oyun-hafif.png') });
  sina('a2) oyunda sürekli yavaşlıkta 3D açık, hafif kipte; kayıt true, bildirim yok', () => {
    assert.equal(a2.calisiyor, true);
    assert.equal(a2.hazir, true);
    assert.equal(a2.destek, true);
    assert.equal(a2.hafif, true);
    assert.equal(a2.sav, true);
    assert.notEqual(a2.kayit, false);
    assert.deepEqual(a2.bildirim, []);
  });
  sina('a2) oyun karelerinde oyuncu ve bot 2D yedeğe hiç düşmez', () => {
    assert.equal(a2.yedek, 0, `yedek=${a2.yedek}`);
    assert.equal(a2.botYedek, 0, `bot yedek=${a2.botYedek}`);
  });

  // ---- e) Hafif kipte görünüm: avcı 3D tuvalinden basılır, pikselleri 2D yedek resimden farklı ----
  const e = await A.p.evaluate(() => {
    game.running = false;
    const W = 240, H = 260;
    const cizim = (iki) => {
      const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
      const ctx = cv.getContext('2d');
      const h = UcAvci.hazir;
      if (iki) UcAvci.hazir = false; // yalnız bu çizim için 2D yol (modül kapatılmaz)
      const once = window.__uc3k.yedek, uc0 = window.__uc3k.ucTrue;
      try { drawCharacter(ctx, 'kinkin', 0, 120, 190, 90, 0, 0, 0, 0, '', null, 0.5, 'ben'); }
      finally { UcAvci.hazir = h; }
      return { cv, yedek: window.__uc3k.yedek - once, uc: window.__uc3k.ucTrue - uc0, veri: ctx.getImageData(0, 0, W, H).data, url: cv.toDataURL('image/png') };
    };
    const u = cizim(false), d = cizim(true);
    let fark = 0, dolu = 0;
    for (let i = 0; i < u.veri.length; i += 4) {
      if (u.veri[i + 3] > 128 || d.veri[i + 3] > 128) {
        dolu++;
        const df = Math.abs(u.veri[i] - d.veri[i]) + Math.abs(u.veri[i + 1] - d.veri[i + 1]) + Math.abs(u.veri[i + 2] - d.veri[i + 2]) + Math.abs(u.veri[i + 3] - d.veri[i + 3]);
        if (df > 80) fark++;
      }
    }
    return { hafif: UcAvci._sayac().hafif, ucYedek: u.yedek, ucTrue: u.uc, ikiYedek: d.yedek, fark, dolu, ucUrl: u.url, ikiUrl: d.url,
      k3: typeof meshyKare === 'function' && !!meshyKare('kinkin', 0) };
  }).catch((err) => ({ hata: String(err && err.message) }));
  if (EKRAN && e.ucUrl) {
    fs.writeFileSync(path.join(EKRAN, 'hafif-3d.png'), Buffer.from(e.ucUrl.split(',')[1], 'base64'));
    fs.writeFileSync(path.join(EKRAN, 'yedek-2d.png'), Buffer.from(e.ikiUrl.split(',')[1], 'base64'));
  }
  sina('e) hafif kipte avcı 3D tuvalinden basılır (UcAvci.ciz true, 2D yedeğe girilmez)', () => {
    assert.equal(e.hata, undefined);
    assert.equal(e.hafif, true);
    assert.ok(e.ucTrue >= 1, `ucTrue=${e.ucTrue}`);
    assert.equal(e.ucYedek, 0);
  });
  sina('e) sayaç sağlaması: 3D kapatılınca durağan Meshy karesi basılır, yedek sayacı artar (meshy-kinkin yüklü)', () => {
    assert.equal(e.k3, true, 'meshy-kinkin karesi yüklenmedi');
    assert.ok(e.ikiYedek >= 1, `ikiYedek=${e.ikiYedek}`);
  });
  sina('e) hafif kipteki 3D görüntü ve durağan Meshy karesi dolu çizilir (aynı model, farklı duruş/açı)', () => {
    assert.ok(e.dolu > 500, `dolu=${e.dolu}`);
  });
  sina('a/e) sayfa hatası yok', () => { assert.deepEqual(A.hatalar, []); });

  // ---- f) Takılma: oyun karesinde pişirme sıçraması yok. Oyun avcısında (ben, bot, çevrimiçi) normal kipte de kare
  //      bütçesi: son kare yavaşsa (pişirme karenin 16 ms'lik payına sığmıyorsa) eksik duruş kare içinde pişmez, en yakın
  //      pişmiş duruş basılır ve duruş boş zamanda (requestIdleCallback) pişer. Hızlı karede bugünkü gibi kare içinde pişer.
  //      Aynı yönde duruş değiştirilir ('ben' kimliğinde açı yumuşatılır; senkron çizimlerde yön değişmez).
  const F = await sayfaAc(b);
  await F.p.waitForFunction(() => window.UcAvci.hazir === true, null, { timeout: 15000 });
  await modelleriYukle(F.p);
  await F.p.evaluate(ucSay);
  const f1 = await F.p.evaluate(() => {
    const cv = document.createElement('canvas'); cv.width = 240; cv.height = 260;
    const ctx = cv.getContext('2d');
    const dolu = () => { const d = ctx.getImageData(0, 0, 240, 260).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 128) n++; return n; };
    const sy = () => UcAvci._sayac();
    // İlk görünüş (grubun hiç duruşu yok): bir kez pişer (boşta duruş).
    drawCharacter(ctx, 'kinkin', 0, 120, 180, 80, 0, 0, 0, 0, 'uc3k-f', null, 0.6, 'ben');
    UcAvci.kareBitti(40); // yavaş kare: 40 ms + pişirme > 16 ms
    const b0 = sy().oyunBake, y0 = window.__uc3k.yedek;
    ctx.clearRect(0, 0, 240, 260);
    drawCharacter(ctx, 'kinkin', 0, 120, 180, 80, 0, 0.5, 0, 0, 'uc3k-f', null, 0.6, 'ben'); // yürüme: önbellekte yok
    const yavas = { oyunBake: sy().oyunBake - b0, dolu: dolu(), yedek: window.__uc3k.yedek - y0, hafif: sy().hafif };
    const olculenTahmin = sy().pisirmeTahmin;
    // SLH4: bütçe mantığı makine hızından bağımsız sınanır: SwiftShader'da Meshy modelinin pişirmesi ~10-15 ms ölçülür,
    // 2 ms'lik kareyle 16 ms'lik bütçeyi sınırda aşar. Tahmin 6 ms'ye sabitlenir (hızlı cihaz); yavaş kare dalı yukarıda sınandı.
    UcAvci._test.tahminAyarla(6);
    UcAvci.kareBitti(2); // hızlı kare
    const b1 = sy().oyunBake;
    ctx.clearRect(0, 0, 240, 260);
    drawCharacter(ctx, 'kinkin', 0, 120, 180, 80, 0, 0, 1, 1, 'uc3k-f', null, 0.6, 'ben'); // ateş: önbellekte yok
    const hizli = { oyunBake: sy().oyunBake - b1, dolu: dolu() };
    return { yavas, hizli, tahmin: olculenTahmin };
  });
  sina('f) normal kipte yavaş karede eksik duruş kare içinde pişmez; en yakın 3D duruş basılır', () => {
    assert.equal(f1.yavas.hafif, false);
    assert.equal(f1.yavas.oyunBake, 0, `oyunBake=${f1.yavas.oyunBake}`);
    assert.ok(f1.yavas.dolu > 150, `dolu=${f1.yavas.dolu}`);
    assert.equal(f1.yavas.yedek, 0);
  });
  sina('f) hızlı karede eksik duruş bugünkü gibi kare içinde pişer', () => {
    assert.equal(f1.hizli.oyunBake, 1, `oyunBake=${f1.hizli.oyunBake} (tahmin ${f1.tahmin} ms)`);
    assert.ok(f1.hizli.dolu > 150, `dolu=${f1.hizli.dolu}`);
  });
  // f2) Oyun sürerken (game.running) eksik duruşlar oyun karesinde değil boş zamanda pişer. Belirlenimci olsun diye
  //     oyun döngüsü durdurulur (_donguNo), kareleri bu sınama sürer: her karede avcı çizilir, kare 30 ms bildirilir.
  const f2 = await F.p.evaluate(async () => {
    startGame();
    game.spawnTimer = 1e9; game.player.invuln = 1e9; game.player.hp = game.player.maxHp;
    _donguNo++; // oyun döngüsü durur, game.running true kalır
    UcAvci._test.ilkOyunCiz(performance.now() - 21000);
    const cv = document.createElement('canvas'); cv.width = 240; cv.height = 260;
    const ctx = cv.getContext('2d');
    const s0 = UcAvci._sayac();
    const t0 = performance.now();
    let kare = 0;
    await new Promise((coz) => {
      const d = () => {
        const t = performance.now() - t0;
        ctx.clearRect(0, 0, 240, 260);
        drawCharacter(ctx, 'mark', 1, 120, 180, 80, 0, (kare % 8) * 0.07 + 0.01, 1, 0, 'uc3k-f2', null, 0.6 + t / 900, 'ben');
        UcAvci.kareBitti(30); kare++;
        const s = UcAvci._sayac();
        if (t > 4000 || ((s.bostaBake || 0) - (s0.bostaBake || 0) >= 3 && t > 500)) return coz();
        requestAnimationFrame(d);
      };
      requestAnimationFrame(d);
    });
    const s1 = UcAvci._sayac();
    game.running = false;
    return { oyunDisi: false, bosta: (s1.bostaBake || 0) - (s0.bostaBake || 0), oyun: s1.oyunBake - s0.oyunBake, kare,
      hafif: s1.hafif, ric: typeof requestIdleCallback === 'function' };
  });
  sina('f2) oyunda eksik duruşlar boş zamanda pişer (requestIdleCallback); oyun karesinde yalnız ilk görünüş pişer', () => {
    assert.equal(f2.ric, true);
    assert.ok(f2.bosta >= 1, `boşta pişirme=${f2.bosta} (${f2.kare} kare)`);
    assert.ok(f2.oyun <= 1, `oyun karesinde pişirme=${f2.oyun}`);
  });
  sina('f) sayfa hatası yok', () => { assert.deepEqual(F.hatalar, []); });

  // ---- b) Eski kayıt: kendiliğinden kapanmış 3D (ayar3d:false, ayar3dSifir:1, kaynak yok) açılışta açık ----
  const B = await sayfaAc(b, { kayit: { ayar3d: false, ayar3dSifir: 1, playerName: 'Kiki' } });
  await B.p.waitForFunction(() => window.UcAvci.hazir === true, null, { timeout: 15000 }).catch(() => {});
  await B.p.waitForTimeout(500);
  const bDurus = await B.p.evaluate((anahtar) => ({ sav: save.ayar3d, hazir: UcAvci.hazir, destek: UcAvci.destek(),
    kayit: (JSON.parse(localStorage.getItem(anahtar) || '{}')).ayar3d, btn: (document.getElementById('btn-ayar3d') || {}).textContent }), SAVE);
  await B.p.reload({ waitUntil: 'load' });
  await B.p.waitForFunction(() => typeof startGame === 'function' && !!window.UcAvci, null, { timeout: 15000 });
  await B.p.waitForTimeout(800);
  const bYeniden = await B.p.evaluate(() => ({ sav: save.ayar3d, hazir: UcAvci.hazir }));
  sina('b) eski kayıt {ayar3d:false, ayar3dSifir:1}: açılışta 3D açık, kayıt true, düğme "Açık"', () => {
    assert.equal(bDurus.sav, true);
    assert.equal(bDurus.hazir, true);
    assert.equal(bDurus.destek, true);
    assert.equal(bDurus.kayit, true);
    assert.equal(bDurus.btn, 'Açık');
  });
  sina('b) yeniden yüklemede de açık', () => {
    assert.equal(bYeniden.sav, true);
    assert.equal(bYeniden.hazir, true);
  });
  sina('b) sayfa hatası yok', () => { assert.deepEqual(B.hatalar, []); });

  // ---- c) Oyuncu düğmeyle kapatırsa kapalı kalır; yeniden yüklemede de kapalı; açarsa açık kalır ----
  const C = await sayfaAc(b, { kayit: { playerName: 'Kiki' } });
  await C.p.waitForFunction(() => window.UcAvci.hazir === true, null, { timeout: 15000 });
  const cKapat = await C.p.evaluate((anahtar) => {
    toggle3d(false);
    const k = JSON.parse(localStorage.getItem(anahtar));
    return { sav: save.ayar3d, kaynak: save.ayar3dKaynak, hazir: UcAvci.hazir, kayit: k.ayar3d, kayitKaynak: k.ayar3dKaynak };
  }, SAVE);
  await C.p.reload({ waitUntil: 'load' });
  await C.p.waitForFunction(() => typeof startGame === 'function' && !!window.UcAvci, null, { timeout: 15000 });
  await C.p.waitForTimeout(1500);
  const cYeniden = await C.p.evaluate((anahtar) => {
    const cv = document.createElement('canvas'); cv.width = 200; cv.height = 220;
    const once = window.__uc3k.yedek;
    drawCharacter(cv.getContext('2d'), 'kinkin', 0, 100, 140, 80, 0, 0, 0, 0, '', null, 0.6, 'ben');
    return { sav: save.ayar3d, hazir: UcAvci.hazir, kayit: JSON.parse(localStorage.getItem(anahtar)).ayar3d,
      btn: (document.getElementById('btn-ayar3d') || {}).textContent, yedek: window.__uc3k.yedek - once };
  }, SAVE);
  const cAc = await C.p.evaluate((anahtar) => {
    toggle3d(true);
    const k = JSON.parse(localStorage.getItem(anahtar));
    return { sav: save.ayar3d, hazir: UcAvci.hazir, kayit: k.ayar3d, kaynak: k.ayar3dKaynak };
  }, SAVE);
  await C.p.reload({ waitUntil: 'load' });
  await C.p.waitForFunction(() => typeof startGame === 'function' && !!window.UcAvci, null, { timeout: 15000 });
  await C.p.waitForFunction(() => window.UcAvci.hazir === true, null, { timeout: 15000 }).catch(() => {});
  const cAcYeniden = await C.p.evaluate(() => ({ sav: save.ayar3d, hazir: UcAvci.hazir }));
  sina('c) oyuncu kapatınca save.ayar3d false, kaynak "oyuncu", 3D kapalı (kayıtta da)', () => {
    assert.equal(cKapat.sav, false);
    assert.equal(cKapat.kaynak, 'oyuncu');
    assert.equal(cKapat.hazir, false);
    assert.equal(cKapat.kayit, false);
    assert.equal(cKapat.kayitKaynak, 'oyuncu');
  });
  sina('c) yeniden yüklemede de kapalı (2D çizim, düğme "Kapalı")', () => {
    assert.equal(cYeniden.sav, false);
    assert.equal(cYeniden.hazir, false);
    assert.equal(cYeniden.kayit, false);
    assert.equal(cYeniden.btn, 'Kapalı');
    assert.ok(cYeniden.yedek >= 1, `yedek=${cYeniden.yedek}`);
  });
  sina('c) oyuncu yeniden açınca açık ve yeniden yüklemede açık kalır', () => {
    assert.equal(cAc.sav, true);
    assert.equal(cAc.hazir, true);
    assert.equal(cAc.kayit, true);
    assert.equal(cAc.kaynak, 'oyuncu');
    assert.equal(cAcYeniden.sav, true);
    assert.equal(cAcYeniden.hazir, true);
  });
  sina('c) sayfa hatası yok', () => { assert.deepEqual(C.hatalar, []); });

  // ---- d) WebGL yok: 2D yol bugünkü gibi; kayıt değişmez, bildirim yok, sayfa hatası yok ----
  b2 = await chromium.launch({ executablePath: CHROMIUM });
  const D = await sayfaAc(b2, { kayit: { playerName: 'Kiki' }, webglYok: true });
  await D.p.waitForTimeout(1500);
  const d = await D.p.evaluate(async (anahtar) => {
    const cv = document.createElement('canvas'); cv.width = 200; cv.height = 220;
    const x = cv.getContext('2d');
    drawCharacter(x, 'kinkin', 0, 100, 140, 80, 0, 0, 0, 0);
    const v = x.getImageData(0, 0, 200, 220).data; let dolu = 0;
    for (let i = 3; i < v.length; i += 4) if (v[i] > 0) dolu++;
    startGame();
    game.spawnTimer = 1e9; game.player.invuln = 1e9;
    await new Promise((coz) => setTimeout(coz, 1200));
    return { hazir: !!UcAvci.hazir, destek: !!(UcAvci.destek && UcAvci.destek()), dolu, calisiyor: game.running,
      sav: save.ayar3d, kayit: (JSON.parse(localStorage.getItem(anahtar) || '{}')).ayar3d,
      bildirim: window.__uc3k.bildirim.filter((m) => /3D/.test(m)) };
  }, SAVE);
  sina('d) WebGL yokken 3D kapalı, drawCharacter 2D çizer, oyun sürer', () => {
    assert.equal(d.hazir, false);
    assert.equal(d.destek, false);
    assert.ok(d.dolu > 100, `dolu=${d.dolu}`);
    assert.equal(d.calisiyor, true);
  });
  sina('d) WebGL yokken kayıt değişmez (ayar3d false yazılmaz), bildirim yok', () => {
    assert.notEqual(d.sav, false);
    assert.notEqual(d.kayit, false);
    assert.deepEqual(d.bildirim, []);
  });
  sina('d) WebGL yokken sayfa hatası yok', () => { assert.deepEqual(D.hatalar, []); });
} catch (e) {
  sonuclar.push(`✗ akış yarıda kaldı: ${e.message.split('\n')[0]}`);
} finally {
  await b.close();
  if (b2) await b2.close();
  sunucu.close();
}
sonuclar.forEach((s) => console.log(s));
const kalan = sonuclar.filter((s) => s.startsWith('✗'));
assert.equal(kalan.length, 0, `${kalan.length} sınama başarısız`);
console.log(`TAMAM: ${sonuclar.length} sınama`);
