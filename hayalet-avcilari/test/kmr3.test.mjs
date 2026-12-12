// Hayalet Avcıları — KMR3: kart/önizleme açısı (47,29°) ile oyun kamerası (55°) ayrıştı.
// Çalıştırma: node test/kmr3.test.mjs   (KMR3_PNG=<klasör> ile ekran görüntüleri)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const WWW = path.join(KOK, 'www');
const PNG = process.env.KMR3_PNG || null;
if (PNG) fs.mkdirSync(PNG, { recursive: true });
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4' };
const sonuclar = [];
async function sina(ad, fn) { try { await fn(); sonuclar.push('✓ ' + ad); } catch (e) { sonuclar.push('✗ ' + ad + ': ' + e.message.split('\n')[0]); } }
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
const hatalar = [];

async function sayfa(en, boy, dpr = 1, sorgu = '') {
  const ctx = await b.newContext({ viewport: { width: en, height: boy }, deviceScaleFactor: dpr, hasTouch: true });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => hatalar.push(`${en}x${boy}${sorgu}: ${e.stack || e.message}`));
  await p.addInitScript(() => {
    localStorage.setItem('hayaletAvcilariDil', 'tr');
    localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick|workers\.dev|oyundar\.net/, (r) => r.abort());
  await p.goto(adres + sorgu, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof kameraGuncelle === 'function' && typeof engelOlcegi === 'function' && typeof useWeapon === 'function');
  await p.evaluate(() => {
    window.__kare = (n) => new Promise((res) => { let i = 0; const f = () => { if (++i >= n) return res(); requestAnimationFrame(f); }; requestAnimationFrame(f); });
    window.__basla = async () => {
      save.playerName = save.playerName || 'Deniz';
      startGame(); game.paused = false;
      await window.__kare(3);
    };
  });
  return p;
}

async function boyut(en, boy, dpr = 1, sorgu = '') {
  const p = await sayfa(en, boy, dpr, sorgu);
  await p.evaluate(() => window.__basla());
  return p;
}

// UcAvci hazır olana kadar bekle (model yüklemesi uzun sürebilir).
async function hazirBekle(p) {
  await p.waitForFunction(() => window.UcAvci && window.UcAvci.hazir, null, { timeout: 60000 });
}

try {
  // a) Varsayılan 844×390: açılar ve kısalma
  await sina('a) varsayılan açılar: aci=55, kartAci≈47.2906, kisalma≈0.8192', async () => {
    const p = await boyut(844, 390);
    await hazirBekle(p);
    const v = await p.evaluate(() => ({
      aci: window.UcAvci._test.aci(),
      kartAci: window.UcAvci._test.kartAci(),
      kisalma: window.UcAvci._test.kisalma(),
      kameraAci: window.KAMERA_ACI_DERECE,
      simdi: window.UcAvci._test.kameraAciSimdi(),
    }));
    assert.ok(Math.abs(v.aci - 55) < 1e-9, `aci=${v.aci}`);
    assert.ok(Math.abs(v.kartAci - 47.2906) < 1e-3, `kartAci=${v.kartAci}`);
    assert.ok(Math.abs(v.kisalma - 0.8192) < 1e-3, `kisalma=${v.kisalma}`);
    assert.equal(v.kameraAci, 55);
    assert.ok(Math.abs(v.simdi - 55) < 1e-9, `kameraAciSimdi=${v.simdi}`);
    if (PNG) await p.screenshot({ path: path.join(PNG, 'a-varsayilan.png') });
    await p.context().close();
  });

  // b) yerdenEkranAci ↔ ekranDunyaAci gidiş-dönüşü (72 örnek)
  await sina('b) yerdenEkranAci/ekranDunyaAci gidiş-dönüşü < 0.5°', async () => {
    const p = await boyut(844, 390);
    await hazirBekle(p);
    const farklar = await p.evaluate(() => {
      const t = window.UcAvci._test;
      const out = [];
      for (let i = 0; i < 72; i++) {
        const y = (i / 72) * Math.PI * 2;
        const e = t.yerdenEkranAci(y);
        if (e === null) { out.push(null); continue; }
        const geri = t.ekranDunyaAci(e);
        let d = Math.abs(geri - y) % (Math.PI * 2);
        if (d > Math.PI) d = Math.PI * 2 - d;
        out.push(d * 180 / Math.PI);
      }
      return out;
    });
    for (let i = 0; i < farklar.length; i++) {
      assert.notEqual(farklar[i], null, `yerdenEkranAci null döndü (i=${i})`);
      assert.ok(farklar[i] < 0.5, `i=${i} fark=${farklar[i]}°`);
    }
    await p.context().close();
  });

  // c) dirAl: 16 yön eşlemesi
  await sina('c) dirAl: 0→0, 30→1, 90→4, 150→7, 180→8, 270→12', async () => {
    const p = await boyut(844, 390);
    await hazirBekle(p);
    const v = await p.evaluate(() => {
      const t = window.UcAvci._test;
      const r = (d) => t.dirAl(d * Math.PI / 180);
      return { a: r(0), b: r(30), c: r(90), d: r(150), e: r(180), f: r(270) };
    });
    assert.equal(v.a, 0); assert.equal(v.b, 1); assert.equal(v.c, 4);
    assert.equal(v.d, 7); assert.equal(v.e, 8); assert.equal(v.f, 12);
    await p.context().close();
  });

  // d) ?aci=47 sorgusu oyun açısını kart açısına çeker
  await sina('d) ?aci=47: aci≈47.2906, kisalma≈0.7348, KAMERA_ACI_DERECE≈47.29', async () => {
    const p = await boyut(844, 390, 1, '?aci=47');
    await hazirBekle(p);
    const v = await p.evaluate(() => ({
      aci: window.UcAvci._test.aci(),
      kisalma: window.UcAvci._test.kisalma(),
      kameraAci: window.KAMERA_ACI_DERECE,
    }));
    assert.ok(Math.abs(v.aci - 47.2906) < 1e-3, `aci=${v.aci}`);
    assert.ok(Math.abs(v.kisalma - 0.7348) < 1e-3, `kisalma=${v.kisalma}`);
    assert.ok(Math.abs(v.kameraAci - 47.29) < 1e-2, `KAMERA_ACI_DERECE=${v.kameraAci}`);
    if (PNG) await p.screenshot({ path: path.join(PNG, 'd-aci47.png') });
    await p.context().close();
  });

  // e) Önizleme çizimi kamerayı geçici olarak değiştirir, sonra 55'e döner (3 kez)
  await sina('e) önizleme sonrası kamera 55°\'ye döner (3 kez)', async () => {
    const p = await boyut(844, 390);
    await hazirBekle(p);
    const v = await p.evaluate(async () => {
      const t = window.UcAvci._test;
      const once = t.yerdenEkranAci(0.7);
      const simdiOnce = t.kameraAciSimdi();
      const sonuc = [];
      for (let i = 0; i < 3; i++) {
        const cv = document.createElement('canvas');
        cv.width = 80; cv.height = 90;
        const ctx = cv.getContext('2d');
        drawCharacter(ctx, 'kinkin', 0, 40, 60, 80);
        const simdi = t.kameraAciSimdi();
        const sonra = t.yerdenEkranAci(0.7);
        sonuc.push({ simdi, sonra, once });
      }
      return { once, simdiOnce, sonuc };
    });
    assert.ok(Math.abs(v.simdiOnce - 55) < 1e-9, `başlangıç kameraAciSimdi=${v.simdiOnce}`);
    for (let i = 0; i < v.sonuc.length; i++) {
      const s = v.sonuc[i];
      assert.ok(Math.abs(s.simdi - 55) < 1e-9, `tur ${i}: kameraAciSimdi=${s.simdi}`);
      assert.ok(Math.abs(s.sonra - v.once) < 1e-9, `tur ${i}: yerdenEkranAci farkı=${s.sonra - v.once}`);
    }
    await p.context().close();
  });

  // f) Mantık görüşü kameradan bağımsız: 844×390, W≈1050
  await sina('f) mantık görüşü: mantikW=844, mantikH=390, W≈1050 (varsayılan ve ?aci=47)', async () => {
    for (const sorgu of ['', '?aci=47']) {
      const p = await boyut(844, 390, 1, sorgu);
      await hazirBekle(p);
      await p.evaluate(() => window.__kare(3));
      const v = await p.evaluate(() => ({ mw: game.mantikW, mh: game.mantikH, W: game.W }));
      assert.equal(v.mw, 844, `${sorgu} mantikW=${v.mw}`);
      assert.equal(v.mh, 390, `${sorgu} mantikH=${v.mh}`);
      assert.ok(Math.abs(v.W - 1050) < 1e-6, `${sorgu} W=${v.W}`);
      await p.context().close();
    }
  });

  // g) Node tarafı: kameraAciDerece() ve boss3d-veri.json
  await sina('g) kameraAciDerece()=55; boss3d-veri.json 52 kayıt; yukselim 25/55', async () => {
    const mod = await import(pathToFileURL(path.join(KOK, 'araclar', 'kamera_aci.mjs')).href);
    assert.equal(mod.kameraAciDerece(), 55);
    const veri = JSON.parse(fs.readFileSync(path.join(KOK, 'araclar', 'boss3d-veri.json'), 'utf8'));
    const kodlar = Object.keys(veri);
    assert.equal(kodlar.length, 52, `kayıt sayısı=${kodlar.length}`);
    const GENIS_SAPKA = new Set(['BR', 'CO', 'KR', 'MX', 'PH', 'US', 'VN']);
    for (const kod of kodlar) {
      const k = veri[kod];
      const beklenen = GENIS_SAPKA.has(kod) ? 25 : 55;
      assert.ok(Math.abs(k.yukselim - beklenen) < 0.01, `${kod} yukselim=${k.yukselim} (beklenen ${beklenen})`);
    }
  });

  // h) Araç metinleri: sabit 47.3 yok, --yukselim var; boss_kare kameraAciDerece kullanıyor
  await sina('h) boss_atis_kare.mjs: 47.3 yok, --yukselim var; boss_kare.mjs: kameraAciDerece var', async () => {
    const atis = fs.readFileSync(path.join(KOK, 'araclar', 'boss_atis_kare.mjs'), 'utf8');
    assert.ok(!atis.includes('47.3'), 'boss_atis_kare.mjs içinde 47.3 geçiyor');
    assert.ok(atis.includes('--yukselim'), 'boss_atis_kare.mjs içinde --yukselim yok');
    const kare = fs.readFileSync(path.join(KOK, 'araclar', 'boss_kare.mjs'), 'utf8');
    assert.ok(kare.includes('kameraAciDerece'), 'boss_kare.mjs içinde kameraAciDerece yok');
  });

  // i) arac-3d.js: kamera açısı pencereden, ARAC_E0 var, sabit (0,100,72) yok
  await sina('i) arac-3d.js: KAMERA_ACI_DERECE||55, ARAC_E0 var, position.set(0,100,72) yok', async () => {
    const s = fs.readFileSync(path.join(WWW, 'arac-3d.js'), 'utf8');
    assert.ok(s.includes('window.KAMERA_ACI_DERECE || 55'), 'KAMERA_ACI_DERECE || 55 yok');
    assert.ok(s.includes('ARAC_E0'), 'ARAC_E0 yok');
    assert.ok(!s.includes('position.set(0, 100, 72)'), 'sabit position.set(0, 100, 72) hâlâ var');
  });

  // j) Kaynak taraması: KMR3 satırlarında Math.random yok
  await sina('j) KMR3 geçen satırlarda Math.random yok', async () => {
    for (const dosya of ['www/uc-avci.js', 'www/arac-3d.js']) {
      const satirlar = fs.readFileSync(path.join(KOK, dosya), 'utf8').split('\n');
      for (let i = 0; i < satirlar.length; i++) {
        if (satirlar[i].includes('KMR3')) {
          assert.ok(!satirlar[i].includes('Math.random'), `${dosya}:${i + 1} KMR3 satırında Math.random var`);
        }
      }
    }
    const ka = fs.readFileSync(path.join(KOK, 'araclar', 'kamera_aci.mjs'), 'utf8');
    assert.ok(!ka.includes('Math.random'), 'kamera_aci.mjs içinde Math.random var');
  });

  // k) Sayfa hatası yok
  await sina('k) sayfa hatası yok', async () => {
    assert.deepEqual(hatalar, [], hatalar.join('\n'));
  });
} finally {
  await b.close();
  sunucu.close();
}

const gecen = sonuclar.filter((s) => s.startsWith('✓')).length;
for (const s of sonuclar) console.log(s);
console.log(`kmr3: ${gecen}/${sonuclar.length}`);
if (gecen !== sonuclar.length) process.exit(1);
