// PIS1: 3D avcı poz pişirmesi oyun karesinin dışında (menü, perde, başlık kartı); görünüm değişmez.
// Sayım tabanlı (süre değil): oyuncu + bot, bölüm 1. Eski sürüm (git HEAD'deki uc-avci.js) aynı senaryoyla ölçülür ve
// karşılaştırılır; pişmiş karelerin pikselleri eskisiyle birebir sınanır. Çalıştırma: node test/pis1.test.mjs
// Çıktı: test/ekran yerine konsol; ayrıntı PIS1_CIKTI ortam değişkenindeki dosyaya (varsa) JSON olarak yazılır.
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
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4' };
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
const CHROMIUM = process.env.CHROMIUM || '/opt/pw-browsers/chromium';
// Karşılaştırma için PIS1'den önceki sürüm (sabit commit; HEAD değil: PIS1 commit edilince kendisiyle karşılaşmasın).
// Git deposu olmayan kopyada PIS1_ESKI o sürümün dosyasını verir (git show 5576531:hayalet-avcilari/www/uc-avci.js).
const TABAN = '5576531b337b7919de6f7e0f43c102ee340fc598';
const ESKI = process.env.PIS1_ESKI ? fs.readFileSync(process.env.PIS1_ESKI, 'utf8')
  : execFileSync('git', ['show', `${TABAN}:./www/uc-avci.js`], { cwd: KOK, encoding: 'utf8', maxBuffer: 1 << 26 });
assert.ok(!ESKI.includes('menuIsinma'), 'taban sürüm PIS1 öncesi olmalı');

async function sayfaAc(b, eski) {
  const hatalar = [];
  const p = await b.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2 });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  if (eski) await p.route(/\/uc-avci\.js(\?|$)/, (r) => r.fulfill({ contentType: 'text/javascript', body: ESKI }));
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && window.UcAvci && UcAvci.hazir === true, null, { timeout: 20000 });
  // Oyun içi pişirmeyi (oyuncu ve bot çizimi sırasında artan pişirme sayısı) her iki sürümde aynı yoldan say.
  await p.evaluate(() => {
    const asil = UcAvci.ciz;
    window.__pis = { oyunBake: 0 };
    UcAvci.ciz = function (ctx, o) {
      const b0 = UcAvci._sayac().bake;
      const v = asil.call(this, ctx, o);
      if (/^(ben|bot)$/.test((o && o.kimlik) || '')) window.__pis.oyunBake += UcAvci._sayac().bake - b0;
      return v;
    };
    // Oyuncu yürür, durur, döner; ölmez; boss gelmez (bölüm kendiliğinden bitmez).
    const yonler = [[1, 0], [0, 1], [-1, 0], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0, 0]];
    let yi = 0;
    window.__pisSur = () => {
      if (!game.player) return;
      const y = yonler[yi++ % yonler.length]; game.inputDir.x = y[0]; game.inputDir.y = y[1];
      game.player.invuln = 1e9; game.player.hp = game.player.maxHp;
      if (!game.levelTransitioning) game.bossSpawnTimer = 1e9;
    };
    setInterval(() => window.__pisSur(), 1000);
  });
  return { p, hatalar };
}
const bekle = (p, ms) => p.evaluate((ms) => new Promise((coz) => setTimeout(coz, ms)), ms);
const sayac = (p) => p.evaluate(() => ({ ...UcAvci._sayac(), oyunBakeSar: window.__pis.oyunBake, level: game.level, bot: !!game.bot }));

// Pişmiş kareler: aynı çağrı eski ve yeni sürümde aynı pikselleri vermeli (her çizim ayrı kare, saat sabit).
async function kareOzetleri(p) {
  return p.evaluate(async () => {
    const W = 240, H = 260, ozet = [];
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const ctx = c.getContext('2d');
    const fnv = (d) => { let h = 0x811c9dc5; for (let i = 0; i < d.length; i++) { h ^= d[i]; h = Math.imul(h, 16777619); } return (h >>> 0).toString(16); };
    let i = 0;
    for (const [ch, size] of [['kinkin', 70], ['bot', 62]]) for (const dir of [0, 3, 7, 12]) {
      for (const [poz, kare, nisan] of [['walk', 2, false], ['walk', 5, true], ['idle', 1, false], ['idle', 3, true], ['shoot', 0, true], ['shoot', 1, true]]) {
        UcAvci.kareBitti(5); // yeni kare: eski sürümün kare bütçesi yakın resme düşmesin
        await new Promise((coz) => setTimeout(coz, 40));
        const o = { charKey: ch, costumeIdx: 0, x: 120, y: 170, size, aci: dir / 16 * Math.PI * 2, kimlik: `pis-${i++}` };
        if (poz === 'walk') { o.yuruyor = true; o.walkPhase = kare * (Math.PI * 2 / 12) / 8 + 1e-4; }
        if (nisan) o.aimRaise = 1;
        if (poz === 'shoot') o.shootRecoil = kare ? 1 : 0.45;
        // Boşta karesi saatten gelir (400 ms'lik dilimler): dilimin başına denk gelene kadar bekle, sonra hemen çiz.
        if (poz === 'idle') {
          const dilim = () => { const t = performance.now() % 1600; return Math.floor(t / 400) === kare && t % 400 < 300; };
          while (!dilim()) await new Promise((coz) => setTimeout(coz, 4));
        }
        ctx.clearRect(0, 0, W, H);
        UcAvci.ciz(ctx, o);
        const n = UcAvci.namlu(o.kimlik);
        ozet.push(`${ch}|${dir}|${poz}|${kare}|${nisan ? 1 : 0}=${fnv(ctx.getImageData(0, 0, W, H).data)}@${n ? n.x.toFixed(3) + ',' + n.y.toFixed(3) : '-'}`);
      }
    }
    return ozet;
  });
}

const tarayici = await chromium.launch({ executablePath: CHROMIUM, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const rapor = {};
try {
  // 1) Eski sürüm: oyun hemen başlar (eskiden ısınma oyunun ilk karesiyle başlıyordu); ilk 10 sn'deki pişirme
  const E = await sayfaAc(tarayici, true);
  await E.p.evaluate(() => { startGame(); window.__pisSur(); });
  await bekle(E.p, 10000);
  rapor.eski10 = await sayac(E.p);
  await E.p.close();

  // 2) Yeni sürüm: seçili avcı ve bot menüde ısınır; oyun başlayınca ilk 10 sn'de oyun karelerinde pişirme
  //    (ısınma dahil hepsi) eskisinin %20'sini geçmez.
  const Y = await sayfaAc(tarayici, false);
  await Y.p.waitForFunction(() => UcAvci._sayac().isinmaKalan === 0 && !UcAvci._sayac().isinmaCalisiyor && UcAvci._sayac().bake > 0, null, { timeout: 60000, polling: 250 });
  rapor.menu = await sayac(Y.p);
  await Y.p.evaluate(() => { startGame(); window.__pisSur(); });
  await bekle(Y.p, 10000);
  rapor.yeni10 = await sayac(Y.p);
  const yeniToplam10 = rapor.yeni10.bake - rapor.menu.bake;
  sina(`menüde ısınan avcı + bot (${rapor.menu.bake} duruş): ilk 10 sn oyunda pişirme ${yeniToplam10} (isteğe bağlı ${rapor.yeni10.oyunBakeSar}) ≤ eskisinin %20'si (eski ${rapor.eski10.bake}, isteğe bağlı ${rapor.eski10.oyunBakeSar})`, () => {
    assert.ok(rapor.eski10.oyunBakeSar >= 20 && rapor.eski10.bake >= 100, `eski ölçüm anlamsız: ${rapor.eski10.bake}/${rapor.eski10.oyunBakeSar}`);
    assert.ok(rapor.menu.bake >= 832, `menü pişirmesi=${rapor.menu.bake}`);
    assert.ok(rapor.yeni10.bot, 'bot yok');
    assert.ok(yeniToplam10 <= rapor.eski10.bake * 0.2, `yeni toplam=${yeniToplam10} eski=${rapor.eski10.bake}`);
    assert.ok(rapor.yeni10.oyunBakeSar <= rapor.eski10.oyunBakeSar * 0.2, `yeni=${rapor.yeni10.oyunBakeSar} eski=${rapor.eski10.oyunBakeSar}`);
    assert.equal(rapor.yeni10.oyunBake, rapor.yeni10.oyunBakeSar, 'iç sayaç ile dış sayım uyuşmuyor');
  });

  // 3) Isınma bitince 60 sn oyunda pişirme 0, tahliye 0
  await Y.p.waitForFunction(() => UcAvci._sayac().isinmaKalan === 0 && !UcAvci._sayac().isinmaCalisiyor, null, { timeout: 60000, polling: 250 });
  rapor.isinmaSonu = await sayac(Y.p);
  await bekle(Y.p, 60000);
  rapor.yeni60 = await sayac(Y.p);
  sina(`ısınma sonrası 60 sn: pişirme 0, tahliye 0 (pişirme ${rapor.yeni60.bake - rapor.isinmaSonu.bake}, tahliye ${rapor.yeni60.tahliye - rapor.isinmaSonu.tahliye})`, () => {
    assert.equal(rapor.yeni60.level, 1, 'bölüm değişti');
    assert.equal(rapor.yeni60.bake - rapor.isinmaSonu.bake, 0);
    assert.equal(rapor.yeni60.tahliye - rapor.isinmaSonu.tahliye, 0);
    assert.equal(rapor.yeni60.tahliye, 0, `oyunun başından beri tahliye=${rapor.yeni60.tahliye}`);
  });
  sina(`önbellek ısınma kümesini tutar ve ≤ 64 MB (${(rapor.yeni60.onbellekBayt / 1048576).toFixed(1)} MB, sınır ${(rapor.yeni60.onbellekSinir / 1048576).toFixed(1)} MB)`, () => {
    assert.ok(rapor.yeni60.onbellekSay >= 832, `duruş=${rapor.yeni60.onbellekSay}`);
    assert.ok(rapor.yeni60.onbellekBayt <= 64 * 1048576);
    assert.ok(rapor.yeni60.onbellekBayt <= rapor.yeni60.onbellekSinir);
  });

  // 4) Gerçek bölüm geçişi (kutlama, perde, kart) ve 2. bölümde 10 sn: aynı avcı yeniden pişirilmez
  await Y.p.evaluate(() => { game.ghosts = []; game.bossDefeated = true; });
  await Y.p.waitForFunction(() => game.level === 2 && !game.gec1, null, { timeout: 30000, polling: 200 });
  rapor.gecisSonu = await sayac(Y.p);
  await bekle(Y.p, 10000);
  rapor.bolum2 = await sayac(Y.p);
  const yeniAnahtar = rapor.bolum2.onbellekSay - rapor.yeni60.onbellekSay;
  const gecisBake = rapor.bolum2.bake - rapor.yeni60.bake;
  sina(`2. bölüm: aynı avcıya yeniden pişirme 0 (geçiş + 10 sn pişirme ${gecisBake}, hepsi yeni duruş: ${yeniAnahtar}; tahliye ${rapor.bolum2.tahliye})`, () => {
    assert.equal(rapor.bolum2.level, 2);
    assert.equal(rapor.bolum2.tahliye, 0);
    assert.equal(gecisBake, yeniAnahtar, 'önbellekte olan bir duruş yeniden pişirildi');
    assert.equal(rapor.bolum2.bake - rapor.gecisSonu.bake, 0, '2. bölüm oynanışında pişirme');
  });

  // 5) Yeni oyun (menüden yeniden başlama): önbellek korunur, pişirme 0
  await Y.p.evaluate(() => { game.running = false; startGame(); window.__pisSur(); });
  await bekle(Y.p, 5000);
  rapor.yeniOyun = await sayac(Y.p);
  sina(`yeni oyunda aynı avcıya pişirme 0 (${rapor.yeniOyun.bake - rapor.bolum2.bake})`, () => {
    assert.equal(rapor.yeniOyun.bake - rapor.bolum2.bake, 0);
    assert.equal(rapor.yeniOyun.tahliye, 0);
  });

  // 6) Pişmiş kareler eskisiyle piksel piksel aynı (yeni: menü ısınmasından, varsayılan kutuyla pişmiş; eski: taze
  //    sayfada isteğe bağlı pişen). Kutu (karakterKodKutusu) ilk ölçümde yüklenen resme göre sayfadan sayfaya
  //    değişebildiği için iki sayfada aynı değere sabitlenir.
  const E2 = await sayfaAc(tarayici, true);
  const kutuSabitle = () => { _karKutu['kinkin|0'] = { ust: -45, alt: 50 }; _karKutu['bot|0'] = { ust: -46, alt: 50 }; game.running = false; };
  await Y.p.evaluate(kutuSabitle);
  await E2.p.evaluate(kutuSabitle);
  const s0 = await sayac(Y.p), b0 = s0.bake;
  const kY = await kareOzetleri(Y.p);
  const s1 = await sayac(Y.p), b1 = s1.bake;
  // Yeni sayfanın sürümü (dosya koşu sırasında değişmediyse sayaçlar vardır) ve kutu düzeltme yolunun sınandığı
  const kutuDuzelt = s1.kutuDuzelt - s0.kutuDuzelt;
  const kE = await kareOzetleri(E2.p);
  // 3D2 (c5a9f58, 1 Aralık 2026): bot modeli bilerek yeniden kuruldu; MSH1 (Aralık 2026): Kinkin de Meshy GLB modeline geçti.
  // İki model de taban sürümden bilerek farklı olduğundan piksel eşitliği aranmaz (farklı sayısı bilgi olarak yazılır);
  // önbellekle canlı çizimin aynı yere bastığı uc-avci.test.mjs'te (kırpma konumu ±2 px, namlu ≤ 3 px) sınanır.
  const farkli = kY.slice(0, 24).filter((v, i) => v !== kE[i]);
  rapor.kare = { say: kY.length, farkli, eski: kE.filter((v, i) => v !== kY[i]), yeniPisirme: b1 - b0 };
  sina(`pişmiş kareler önbellekten basılır (${kY.length} duruş; eski modelden farklı ${farkli.length}, bilgi; ${kutuDuzelt} kutu düzeltmeli)`, () => {
    assert.equal(kY.length, 48);
    assert.equal(b1 - b0, 0, `yeni sürüm ${b1 - b0} duruş pişirdi`);
    assert.ok(Number.isFinite(s1.kutuDuzelt), 'yeni sayfa yeni sürümü yüklememiş');
    assert.ok(kutuDuzelt > 0, `menüde varsayılan kutuyla pişmiş duruş basılmadı (düzeltme=${kutuDuzelt})`);
  });

  // 7) Bilgi: menüde hiç beklemeden oyuna girilirse (ısınma oyun karelerinde sürer) ilk 10 sn
  const H = await sayfaAc(tarayici, false);
  rapor.hemenMenu = await sayac(H.p);
  await H.p.evaluate(() => { startGame(); window.__pisSur(); });
  await bekle(H.p, 10000);
  rapor.hemen10 = await sayac(H.p);
  sina('her yeni sayfa yeni sürümü yükledi (koşu sırasında dosya değişmedi)', () => {
    for (const r of [rapor.menu, rapor.yeni10, rapor.hemenMenu, rapor.hemen10]) assert.ok(Number.isFinite(r.tahliye), 'eski sürüm yüklenmiş');
  });
  sonuclar.push(`ℹ menüde beklemeden: ilk 10 sn oyunda pişirme ${rapor.hemen10.bake - rapor.hemenMenu.bake} (isteğe bağlı ${rapor.hemen10.oyunBakeSar}, ısınma ${rapor.hemen10.isinmaBake - rapor.hemenMenu.isinmaBake}), tahliye ${rapor.hemen10.tahliye}; eski ${rapor.eski10.bake} (isteğe bağlı ${rapor.eski10.oyunBakeSar})`);

  // 8) Çevrimiçi (online.mode = "client"): yerel avcı + 3 uzak oyuncu (farklı avcı), oyun karesi elle sürülür.
  //    30 sn ısınmadan sonra 30 sn'de tahliye 0 (uzak oyuncular son 5 sn'de çizildikçe korunur; menüde ısınmış bot grubu
  //    çevrimiçinde korunmaz, ısınma süresinde bir kez boşalır).
  await Y.p.close(); await E2.p.close(); await H.p.close(); // arka plandaki sayfalar sahnenin karelerini kısmasın
  const C = await sayfaAc(tarayici, false);
  await C.p.waitForFunction(() => UcAvci._sayac().isinmaKalan === 0 && !UcAvci._sayac().isinmaCalisiyor && UcAvci._sayac().bake > 0, null, { timeout: 60000, polling: 250 });
  const cevrimSahne = (sn) => C.p.evaluate(async (sn) => {
    online.mode = 'client';
    game.running = true; game.paused = false; game.gec1 = null; game.levelTransitioning = false;
    const c = document.createElement('canvas'); c.width = 844; c.height = 390; const ctx = c.getContext('2d');
    const uzak = [['u1', 'veryi'], ['u2', 'gul'], ['u3', 'kent']];
    const t0 = window.__cevrimT0 || (window.__cevrimT0 = performance.now()), bas = performance.now();
    let kareSay = 0;
    await new Promise((coz) => {
      const kare = () => {
        const kb = performance.now(), t = (kb - t0) / 1000;
        drawCharacter(ctx, 'kinkin', 0, 150, 200, 70, 0, (t % 4) < 3 ? t : 0, (t % 3) < 2 ? 1 : 0, (t % 1) < 0.15 ? 1 : 0, '', null, t * 0.9, 'ben');
        uzak.forEach(([uid, ch], i) => {
          const tt = t + i * 1.7;
          drawCharacter(ctx, ch, 0, 300 + i * 150, 200, 70, 0, (tt % 5) < 3.5 ? tt : 0, (tt % 4) < 2.5 ? 1 : 0, (tt % 1.3) < 0.15 ? 1 : 0, '',
            null, Math.sin(tt * 0.35) * Math.PI * 1.2 + i, uid, null, false);
        });
        UcAvci.kareBitti(performance.now() - kb);
        kareSay++;
        if (performance.now() - bas >= sn * 1000) return coz();
        requestAnimationFrame(kare);
      };
      requestAnimationFrame(kare);
    });
    return { ...UcAvci._sayac(), kareSay };
  }, sn);
  rapor.cevrim0 = await sayac(C.p);
  rapor.cevrimIsinma = await cevrimSahne(30);
  rapor.cevrim30 = await cevrimSahne(30);
  await C.p.evaluate(() => { game.running = false; online.mode = null; });
  const cevrimTahliye = rapor.cevrim30.tahliye - rapor.cevrimIsinma.tahliye;
  const cevrimKare = rapor.cevrimIsinma.kareSay + rapor.cevrim30.kareSay;
  sina(`çevrimiçi 3 uzak oyuncu: ısınma sonrası 30 sn tahliye 0 (tahliye ${cevrimTahliye}, pişirme ${rapor.cevrim30.bake - rapor.cevrimIsinma.bake}; ısınmada pişirme ${rapor.cevrimIsinma.bake - rapor.cevrim0.bake}, tahliye ${rapor.cevrimIsinma.tahliye - rapor.cevrim0.tahliye}; ${(rapor.cevrim30.onbellekBayt / 1048576).toFixed(1)} MB; ${cevrimKare} kare)`, () => {
    assert.ok(cevrimKare >= 600, `sahne yeterince kare koşmadı: ${cevrimKare}`);
    assert.ok(rapor.cevrimIsinma.bake - rapor.cevrim0.bake >= 100, 'uzak oyuncular pişmedi');
    assert.equal(cevrimTahliye, 0);
    assert.ok(rapor.cevrim30.onbellekBayt <= 64 * 1048576);
  });

  sina('sayfa hatası yok', () => { assert.deepEqual([...E.hatalar, ...Y.hatalar, ...E2.hatalar, ...H.hatalar, ...C.hatalar], []); });
} finally {
  await tarayici.close();
  sunucu.close();
}
if (process.env.PIS1_CIKTI) fs.writeFileSync(process.env.PIS1_CIKTI, JSON.stringify(rapor, null, 1));
console.log(sonuclar.join('\n'));
const kirmizi = sonuclar.filter((s) => s.startsWith('✗')).length;
const sinama = sonuclar.filter((s) => !s.startsWith('ℹ')).length;
console.log(kirmizi ? `PIS1: ${kirmizi} / ${sinama} sınama başarısız` : `PIS1: ${sinama} / ${sinama} sınama geçti`);
process.exit(kirmizi ? 1 : 0);
