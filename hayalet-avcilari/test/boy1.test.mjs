// BOY1: obje boyu avcıya göre sınırlanır (engeller.js OBJE_HEDEF_BOY + objeKutusuUydur tavanı).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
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

const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
const hatalar = [];
try {
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(() => {
    window.GORSEL_HEPSI = true; /* YUK1: bu test bütün resimleri açılışta yükler */ localStorage.setItem('hayaletAvcilariDil', 'tr');
    localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof objeKutusuUydur === 'function' && typeof GORSEL_LISTESI === 'object');

  // 1) Her anahtar, çok sayıda kutu boyutu: çizim yüksekliği <= hedef, idempotent, kutu içinde, merkez korunur
  const kutu = await p.evaluate(() => {
    const ulkeler = [...new Set(Object.keys(GORSEL_LISTESI).filter((k) => /^ulke-[A-Z]{2}-[12]$/.test(k)).map((k) => k.split('-')[1]))];
    const anahtarlar = [];
    for (let t = 0; t < 6; t++) for (const tur of ['obje1', 'obje2']) anahtarlar.push({ k: `tema${t + 1}-${tur}`, tur, tema: t });
    for (const u of ulkeler) for (const tur of ['obje1', 'obje2']) anahtarlar.push({ k: `ulke-${u}-${tur === 'obje1' ? 1 : 2}`, tur, tema: u });
    const boylar = [[60, 60], [80, 80], [100, 140], [120, 120], [150, 150], [180, 180], [200, 200], [60, 200], [200, 60], [250, 90], [80, 230], [220, 320], [320, 220], [140, 100], [90, 180]];
    const sonuc = { anahtar: anahtarlar.length, hedefsiz: [], asan: [], degisen: [], buyuyen: [], disarida: [], merkez: [], n: 0 };
    for (const { k, tur, tema } of anahtarlar) {
      const d = GORSEL_LISTESI[k];
      if (!d) { sonuc.hedefsiz.push(k); continue; }
      for (const [w, h] of boylar) {
        const ilk = { x: 400, y: 300, w, h };
        const o = objeKutusuUydur({ ...ilk }, tur, tema);
        const o2 = objeKutusuUydur({ x: o.x, y: o.y, w: o.w, h: o.h }, tur, tema);
        sonuc.n++;
        const s = Math.min(o.w * 1.15 / d[0], o.h * 1.15 / d[1]);
        const cizH = s * d[1];
        sonuc.cizH = sonuc.cizH || {};
        (sonuc.cizH[k] = sonuc.cizH[k] || []).push(cizH);
        if (o2.x !== o.x || o2.y !== o.y || o2.w !== o.w || o2.h !== o.h) sonuc.degisen.push(`${k} ${w}x${h}`);
        if (o.w > ilk.w || o.h > ilk.h) sonuc.buyuyen.push(`${k} ${w}x${h}`);
        if (o.x < ilk.x || o.y < ilk.y || o.x + o.w > ilk.x + ilk.w || o.y + o.h > ilk.y + ilk.h) sonuc.disarida.push(`${k} ${w}x${h}`);
        if (Math.abs((o.x + o.w / 2) - (ilk.x + ilk.w / 2)) > 1.5 || Math.abs((o.y + o.h / 2) - (ilk.y + ilk.h / 2)) > 1.5) sonuc.merkez.push(`${k} ${w}x${h}`);
      }
    }
    return sonuc;
  });
  const hedefler = JSON.parse(fs.readFileSync(path.join(KOK, 'www', 'engeller.js'), 'utf8').match(/const OBJE_HEDEF_BOY = (\{[\s\S]*?\n  \});/)[1].replace(/,(\s*\})/, '$1'));
  console.log(`anahtar ${kutu.anahtar}, ölçüm ${kutu.n}, tablo ${Object.keys(hedefler).length}`);
  sina('tablo GORSEL_LISTESI\'ndeki her obje anahtarını kapsar (114)', () => {
    assert.equal(Object.keys(hedefler).length, 114);
    assert.deepEqual(kutu.hedefsiz, []);
    for (const k of Object.keys(kutu.cizH)) assert.ok(hedefler[k] > 0, `${k} hedefsiz`);
  });
  sina('her anahtar için çizim yüksekliği <= hedef (+1)', () => {
    const kotu = [];
    for (const [k, l] of Object.entries(kutu.cizH)) for (const v of l) if (v > hedefler[k] + 1) kotu.push(`${k} ${v.toFixed(1)}>${hedefler[k]}`);
    assert.deepEqual(kotu.slice(0, 5), []);
  });
  sina('ikinci çağrı aynı sonucu verir (idempotent)', () => assert.deepEqual(kutu.degisen.slice(0, 5), []));
  sina('kutu yalnız küçülür ve eski kutunun içinde kalır', () => { assert.deepEqual(kutu.buyuyen.slice(0, 5), []); assert.deepEqual(kutu.disarida.slice(0, 5), []); });
  sina('merkez korunur', () => assert.deepEqual(kutu.merkez.slice(0, 5), []));

  // 2) Gerçek haritalar: 51 ülke + 12 klasik bölüm kurulur, çizim yüksekliği hedefte, sayfa hatası yok, Math.random çağrılmaz
  const harita = await p.evaluate(() => {
    const ulkeler = [...new Set(Object.keys(GORSEL_LISTESI).filter((k) => /^ulke-[A-Z]{2}-1$/.test(k)).map((k) => k.split('-')[1]))];
    // YAP-P: resim anahtarı oyunun tek yardımcısından (ünlü yapı kaydında `anahtar` alanı → yapı resmi)
    const anahtar = (o) => (typeof objeResimAnahtari === 'function' ? objeResimAnahtari(o, o.tur, o.tema) : (typeof o.tema === 'string' ? `ulke-${o.tema}-${o.tur === 'obje1' ? 1 : 2}` : `tema${o.tema + 1}-${o.tur}`));
    const gerceek = Math.random; let rnd = 0;
    Math.random = () => { rnd++; return gerceek(); };
    const hatalar = []; let toplam = 0; const asan = [];
    const olc = () => {
      for (const o of game.walls) {
        if (o.tur !== 'obje1' && o.tur !== 'obje2') continue;
        const k = anahtar(o), d = GORSEL_LISTESI[k]; if (!d) continue;
        toplam++;
        const cizH = Math.min(o.w * 1.15 / d[0], o.h * 1.15 / d[1]) * d[1];
        asan.push([k, cizH]);
      }
    };
    const kur = (level, kod) => {
      try {
        if (game.running) endGame(false);
        online.mode = null; startGame(kod ? { tur: true, ulke: ulkeKodla(kod).sira } : undefined);
        game.level = kod ? ulkeKodla(kod).sira : level;
        const r0 = rnd;
        buildWalls(); buildWaters(); buildHazards();
        game.paused = true; game.running = false;
        olc();
        return rnd - r0;
      } catch (e) { hatalar.push(`${kod || level}: ${e.message}`); return 0; }
    };
    let kurulumRnd = 0;
    for (const u of ulkeler) kurulumRnd += kur(0, u);
    for (let lv = 1; lv <= 12; lv++) kurulumRnd += kur(lv);
    Math.random = gerceek;
    return { ulke: ulkeler.length, toplam, hatalar, asan, kurulumRnd };
  });
  console.log(`harita: ${harita.ulke} ülke + 12 bölüm, ${harita.toplam} obje kutusu`);
  sina('51 ülke ve 12 klasik bölüm kuruldu, hata yok, obje kutusu çıktı', () => { assert.equal(harita.ulke, 51); assert.deepEqual(harita.hatalar, []); assert.ok(harita.toplam > 500, `obje ${harita.toplam}`); });
  sina('gerçek haritalarda hiçbir obje hedef boyu aşmaz', () => {
    // YAP-P: ünlü yapıların hedef boyu yapilar.js YAPI_HEDEF_BOY'dan (engeller.js tabloya yüklenirken katar)
    const ys = fs.existsSync(path.join(KOK, 'www', 'yapilar.js')) ? fs.readFileSync(path.join(KOK, 'www', 'yapilar.js'), 'utf8') : '';
    const yapiHedef = Object.fromEntries([...ys.slice(ys.indexOf('const YAPI_HEDEF_BOY')).matchAll(/"(yapi-[A-Z]{2}-\d)": (\d+)/g)].map((m) => [m[1], +m[2]]));
    const hedef = (k) => hedefler[k] ?? yapiHedef[k];
    const kotu = harita.asan.filter(([k, v]) => !(v <= hedef(k) + 1)).map(([k, v]) => `${k} ${v.toFixed(1)}>${hedef(k)}`);
    assert.deepEqual([...new Set(kotu)].slice(0, 5), []);
  });
  sina('harita kurulumunda (BOY1 tavanı dahil) Math.random çağrılmaz', () => assert.equal(harita.kurulumRnd, 0));
  sina('sayfa hatası yok', () => assert.deepEqual(hatalar, []));
} catch (e) {
  sonuclar.push(`✗ akış yarıda kaldı: ${e.message.split('\n')[0]}`);
} finally {
  for (const s of sonuclar) console.log(s);
  await b.close();
  sunucu.close();
  if (sonuclar.some((s) => s.startsWith('✗'))) process.exitCode = 1;
}
