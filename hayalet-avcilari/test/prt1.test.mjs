// Hayalet Avcıları: PRT1 bölüm geçiş portalı (tamamen kodla çizilen animasyon) — çevrimdışı sınama.
// Portal resim (gecit-acik/gecit-kapali) çizmez; açılış, boşta ve girerken kareleri ilerler; az hareket tercihi
// yumuşak/durağan yola düşer; konum ve eşik değişmez; kare başı süre bütçesi aşılmaz.
// Çalıştırma: node test/prt1.test.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.m4a': 'audio/mp4', '.webp': 'image/webp' };
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;
const BUTCE_MS = Number(process.env.PRT1_BUTCE_MS || 0.5);

const sonuclar = [];
function sina(ad, fn) {
  try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); }
}

const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
const hatalar = [];

async function sayfa(azHareket) {
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: azHareket ? 'reduce' : 'no-preference' });
  const p = await c.newPage();
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(() => {
    localStorage.setItem('hayaletAvcilariDil', 'tr');
    localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof aePortalCiz === 'function');
  await p.evaluate(() => {
    // Küçük bir tuval: aePortalCiz(ctx, s, now) çiziminin piksel çıktısı ve süresi buradan ölçülür
    const cv = document.createElement('canvas'); cv.width = 260; cv.height = 320;
    window.__cv = cv; window.__cx = cv.getContext('2d', { willReadFrequently: true });
    window.__durum = (asama, portalYas, ek, now) => ({ aktif: true, yolculuk: true, asama, portalX: 130 + game.camera.x, portalY: 160 + game.camera.y, portalBas: now - portalYas, portalAcik: portalYas > 400, wipeBas: ek < 0 ? 0 : now - ek * 600 });
    window.__ciz = (s, now) => { __cx.setTransform(1, 0, 0, 1, 0, 0); __cx.clearRect(0, 0, 260, 320); __cx.translate(-game.camera.x, -game.camera.y); aePortalCiz(__cx, s, now); __cx.setTransform(1, 0, 0, 1, 0, 0); return __cx.getImageData(0, 0, 260, 320).data; };
    window.__fark = (a, c) => { let n = 0; for (let i = 3; i < a.length; i += 4) if (Math.abs(a[i] - c[i]) > 8 || Math.abs(a[i - 1] - c[i - 1]) > 24) n++; return n; };
    window.__dolu = (a) => { let n = 0; for (let i = 3; i < a.length; i += 4) if (a[i] > 20) n++; return n; };
    if (game.running) endGame(false);
    online.mode = null; online.roomId = null;
    startGame(); game.paused = false; game.bot = null;
    game.ghosts = []; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9;
    game.camera.x = 0; game.camera.y = 0;
  });
  return { p, c };
}

try {
  // ---- Normal hareket ----
  const { p, c } = await sayfa(false);
  const tr = await p.evaluate(() => {
    const out = {};
    // 1) Portal resmi çizilmez: drawImage ile gecit-* resmi ve gorsel('gecit-*') çağrısı yok
    const gorselAnahtarlari = [];
    const eskiGorsel = window.gorsel;
    window.gorsel = function (k) { gorselAnahtarlari.push(k); return eskiGorsel.apply(this, arguments); };
    const resimler = [];
    const eskiDraw = CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage = function (im) { if (im instanceof HTMLImageElement) resimler.push(im.src); return eskiDraw.apply(this, arguments); };
    const t0 = 100000;
    for (const [asama, yas, ek] of [['portal', 100, -1], ['portal', 600, -1], ['portal', 3000, -1], ['kapan', 3000, 0.4], ['fadeKapan', 3000, 0.8]]) __ciz(__durum(asama, yas, ek, t0), t0);
    // oyun içi tam kare de çizilsin (gec1DunyaCiz yolu)
    game.gec1 = { aktif: true, asama: 'portal', yolculuk: true, portalX: game.player.x + 140, portalY: game.player.y, portalBas: performance.now() - 1500, portalAcik: true, otoBas: 1e15, wipeBas: 0, wipeX: 0, wipeY: 0, kartBas: 0, mod: 'iris', bas: 0, online: false };
    render();
    out.gorselAnahtarlari = gorselAnahtarlari.filter((k) => /gecit/.test(String(k)));
    out.resimler = resimler.filter((s) => /gecit/.test(s));
    CanvasRenderingContext2D.prototype.drawImage = eskiDraw; window.gorsel = eskiGorsel;
    game.gec1 = null;

    // 2) Animasyon zamanla ilerler
    const a = Uint8ClampedArray.from(__ciz(__durum('portal', 3000, -1, t0), t0));
    const bb = Uint8ClampedArray.from(__ciz(__durum('portal', 3000, -1, t0 + 130), t0 + 130));
    out.ilerleme = __fark(a, bb);
    // açılış kareleri birbirinden ve boşta karesinden farklı; ölçek büyür
    const k1 = __dolu(__ciz(__durum('portal', 120, -1, t0), t0));
    const k2 = __dolu(__ciz(__durum('portal', 500, -1, t0), t0));
    const k3 = __dolu(__ciz(__durum('portal', 3000, -1, t0), t0));
    out.acilis = [k1, k2, k3];
    // girerken: ışık patlaması boşta karesinden belirgin farklı
    const g1 = Uint8ClampedArray.from(__ciz(__durum('kapan', 3000, 0.5, t0), t0));
    const g0 = Uint8ClampedArray.from(__ciz(__durum('portal', 3000, -1, t0), t0));
    out.girerken = __fark(g0, g1);

    // 3) Konum alanları çizimle değişmez
    const s = __durum('kapan', 3000, 0.5, t0); const kopya = JSON.stringify(s);
    __ciz(s, t0); out.alanlar = JSON.stringify(s) === kopya;

    // 4) Ekran dışı: hiçbir şey çizilmez
    const d = __durum('portal', 3000, -1, t0); d.portalX = game.camera.x + game.W + 2000;
    out.disarida = __dolu(__ciz(d, t0));

    // 5) Tema rengi: farklı temalar farklı ton
    const eskiLvl = game.level;
    const tonlar = [];
    for (let l = 1; l <= 6; l++) { game.level = l; tonlar.push(prtTon()); }
    game.level = eskiLvl; out.tonlar = tonlar;

    // 6) Süre bütçesi: kare başı ortalama (ısınma sonrası), boşta ve girerken
    const olc = (asama, ek) => {
      for (let i = 0; i < 40; i++) aePortalCiz(__cx, __durum(asama, 3000, ek, t0 + i * 16), t0 + i * 16);
      const n = 600, bas = performance.now();
      for (let i = 0; i < n; i++) { const now = t0 + i * 16; __cx.clearRect(0, 0, 260, 320); aePortalCiz(__cx, __durum(asama, 3000 + i * 16, ek < 0 ? -1 : (i % 37) / 37, now), now); }
      return (performance.now() - bas) / n;
    };
    __cx.setTransform(1, 0, 0, 1, 0, 0);
    out.msBosta = olc('portal', -1); out.msGirerken = olc('kapan', 0.5);
    return out;
  });
  await c.close();
  sina('portal resim çizmez: gecit-* resmi ne istenir ne drawImage edilir', () => {
    assert.deepEqual(tr.gorselAnahtarlari, []);
    assert.deepEqual(tr.resimler, []);
  });
  sina('animasyon zamanla ilerler (boşta kareleri farklı)', () => assert.ok(tr.ilerleme > 40, `fark ${tr.ilerleme}`));
  sina('açılışta portal büyür (ölçek artar)', () => assert.ok(tr.acilis[0] < tr.acilis[1] && tr.acilis[1] <= tr.acilis[2] * 1.4 && tr.acilis[2] > 3000, JSON.stringify(tr.acilis)));
  sina('girerken ışık patlaması boşta karesinden belirgin farklıdır', () => assert.ok(tr.girerken > 300, `fark ${tr.girerken}`));
  sina('çizim portal konum/eşik alanlarını değiştirmez', () => assert.equal(tr.alanlar, true));
  sina('ekran dışındaki portal çizilmez (kırpma)', () => assert.equal(tr.disarida, 0));
  sina('portal rengi temaya göre değişir (en az 4 farklı ton)', () => assert.ok(new Set(tr.tonlar).size >= 4, JSON.stringify(tr.tonlar)));
  sina(`kare başı süre bütçesi ≤ ${BUTCE_MS} ms (boşta ${tr.msBosta.toFixed(3)}, girerken ${tr.msGirerken.toFixed(3)})`, () => {
    assert.ok(tr.msBosta <= BUTCE_MS && tr.msGirerken <= BUTCE_MS, `${tr.msBosta} / ${tr.msGirerken}`);
  });
  console.log(`PERF boşta=${tr.msBosta.toFixed(3)}ms girerken=${tr.msGirerken.toFixed(3)}ms`);

  // ---- Az hareket tercihi ----
  const az = await sayfa(true);
  const r = await az.p.evaluate(() => {
    const t0 = 100000, out = {};
    out.az = aeAzHareket();
    const a = Uint8ClampedArray.from(__ciz(__durum('portal', 3000, -1, t0), t0));
    const bb = Uint8ClampedArray.from(__ciz(__durum('portal', 3000, -1, t0 + 130), t0 + 130));
    out.kare = __fark(a, bb);
    // girerken parlak ışın yok: piksel sayısı boşta karesine yakın (ışın/patlama çizilmez)
    const g = __dolu(__ciz(__durum('kapan', 3000, 0.5, t0), t0)), i = __dolu(__ciz(__durum('portal', 3000, -1, t0), t0));
    out.patlama = g / i;
    // açılışta genişleyen parlama halkası yok: 200 ms'deki doluluk ölçekle orantılı kalır (halka taşması yok)
    out.acilisTasma = __dolu(__ciz(__durum('portal', 250, -1, t0), t0)) / i;
    // avcı portala çekilirken dönmez: yalnız küçülür (ctx.rotate çağrılmaz)
    const P = { x: 100, y: 100, dead: false };
    game.gec1 = { aktif: true, yolculuk: true, asama: 'kapan', portalX: 140, portalY: 100, wipeBas: performance.now() - 300 };
    let dondu = false; const ctxSahte = { save() {}, translate() {}, scale() {}, rotate() { dondu = true; }, globalAlpha: 1 };
    out.oyuncuDonusu = aePortalOyuncu(ctxSahte, P, performance.now());
    out.dondu = dondu;
    game.gec1 = null;
    return out;
  });
  await az.c.close();
  sina('az hareket tercihi algılanır', () => assert.equal(r.az, true));
  sina('az hareket: boşta kareleri neredeyse durağan (yavaş)', () => assert.ok(r.kare < tr.ilerleme * 0.25, `fark ${r.kare} / normal ${tr.ilerleme}`));
  sina('az hareket: girerken ışık patlaması çizilmez (doluluk ≈ boşta)', () => assert.ok(r.patlama < 1.3, `oran ${r.patlama}`));
  sina('az hareket: avcı portala çekilirken dönmez, yalnız küçülür', () => { assert.equal(r.oyuncuDonusu, true); assert.equal(r.dondu, false); });

  // ---- Oyun akışı: portal fazları ve geçiş zamanlaması bozulmadan çalışır ----
  const ak = await sayfa(false);
  const sonuc = await ak.p.evaluate(async () => {
    game.ghosts = []; game.pickups = []; game.player.invuln = 1e9; game.player.dead = false; game.level = 1; game.bossDefeated = true;
    const fazlar = [];
    const t0 = performance.now();
    await new Promise((res) => {
      const dng = setInterval(() => {
        const g = game.gec1;
        if (g && fazlar[fazlar.length - 1] !== g.asama) fazlar.push(g.asama);
        if (g && g.asama === 'portal') g.otoBas = Math.min(g.otoBas, performance.now());
        if (game.level === 2 || performance.now() - t0 > 15000) { clearInterval(dng); res(); }
      }, 30);
    });
    return { fazlar, level: game.level };
  });
  await ak.c.close();
  sina('akış: kutlama → portal → kapan → bölüm 2 (geçiş çalışır)', () => {
    assert.ok(sonuc.fazlar.includes('kutlama') && sonuc.fazlar.includes('portal') && sonuc.fazlar.includes('kapan'), JSON.stringify(sonuc.fazlar));
    assert.equal(sonuc.level, 2);
  });
} finally {
  await b.close();
  sunucu.close();
}

sina('sayfa hatası yok', () => assert.deepEqual(hatalar, []));
console.log(sonuclar.join('\n'));
const kotu = sonuclar.filter((s) => s.startsWith('✗'));
console.log(`\n${sonuclar.length - kotu.length}/${sonuclar.length} geçti`);
process.exit(kotu.length ? 1 : 0);
