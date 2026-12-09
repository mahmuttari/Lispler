// Hayalet Avcıları TAV-B4: tava tanıtımında 3B timsah ve Meshy tava resmi (esya-tava) testleri. Çalıştırma: node test/tav3.test.mjs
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
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;
const sonuclar = [];
function sina(ad, fn) { try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); } }

const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  const p = await b.newPage({ viewport: { width: 844, height: 390 } });
  const sayfaHatalari = [];
  p.on('pageerror', (e) => sayfaHatalari.push(String(e && e.message ? e.message : e)));
  await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load', timeout: 30000 });
  await p.waitForFunction(() => typeof tavaTanitimCiz === 'function' && typeof tavaSekilCiz === 'function', null, { timeout: 30000 });

  // 1) GORSEL_LISTESI["esya-tava"] tanımı
  const r1 = await p.evaluate(() => {
    const L = (typeof GORSEL_LISTESI !== 'undefined') ? GORSEL_LISTESI : (window.GORSEL_LISTESI || null);
    if (!L) return { varMi: false };
    const g = L['esya-tava'];
    if (!g) return { varMi: false };
    return { varMi: true, gen: g[0], yuk: g[1], tipG: typeof g[0], tipY: typeof g[1] };
  });
  sina('GORSEL_LISTESI["esya-tava"] tanımlı ve [genişlik, yükseklik] sayı', () => {
    assert.equal(r1.varMi, true, 'kayıt yok');
    assert.equal(r1.tipG, 'number', 'genişlik sayı değil');
    assert.equal(r1.tipY, 'number', 'yükseklik sayı değil');
  });
  sina('esya-tava yatay resim (gen > yük), yük <= 128, gen <= 256', () => {
    assert.ok(r1.gen > r1.yuk, `gen=${r1.gen} yük=${r1.yuk}`);
    assert.ok(r1.yuk <= 128, `yük=${r1.yuk}`);
    assert.ok(r1.gen <= 256, `gen=${r1.gen}`);
  });

  // 2) gorsel("esya-tava") 6 saniye içinde yüklenir
  const r2 = await p.evaluate(async () => {
    const bekle = (ms) => new Promise((s) => setTimeout(s, ms));
    const bas = Date.now();
    let son = null;
    while (Date.now() - bas < 6000) {
      try {
        const im = (typeof gorsel === 'function') ? gorsel('esya-tava') : null;
        if (im) {
          son = im;
          if (im.naturalWidth > 0) return { ok: true, nw: im.naturalWidth, nh: im.naturalHeight, sure: Date.now() - bas };
        }
      } catch (e) { /* yut */ }
      await bekle(100);
    }
    return { ok: false, nw: son ? son.naturalWidth : -1, sure: Date.now() - bas };
  });
  sina('gorsel("esya-tava") 6 sn içinde yüklendi (naturalWidth > 0)', () => {
    assert.equal(r2.ok, true, `naturalWidth=${r2.nw}, süre=${r2.sure}ms`);
  });

  // 3) tavaSekilCiz eşya resmini kullanır
  const r3 = await p.evaluate(() => {
    const kayit = [];
    const asil = window.gorselKutuya;
    let sonuc = { kayit: kayit, hata: null };
    try {
      window.gorselKutuya = function (...a) { kayit.push(a[1]); return asil.apply(this, a); };
      const c = document.createElement('canvas');
      c.width = 200; c.height = 100;
      const ctx = c.getContext('2d');
      try { tavaSekilCiz(ctx, 1); } catch (e) { sonuc.hata = String(e && e.message ? e.message : e); }
    } finally {
      if (asil === undefined) { try { delete window.gorselKutuya; } catch (e) { window.gorselKutuya = undefined; } }
      else window.gorselKutuya = asil;
    }
    return sonuc;
  });
  sina('tavaSekilCiz gorselKutuya ile "esya-tava" ister', () => {
    assert.equal(r3.hata, null, 'hata: ' + r3.hata);
    assert.ok(r3.kayit.includes('esya-tava'), 'kayıt: ' + JSON.stringify(r3.kayit));
  });

  // 4) TAV-B4 3B yol
  const r4 = await p.evaluate(() => {
    const asilH3 = window.Hayvan3D;
    const cagri = [];
    const sonuc = { z05: null, z102: null, z13: null, z22: null, hata: null };
    try {
      window.Hayvan3D = {
        hazir: true,
        timsah: (ctx, x, y, a, d) => {
          cagri.push({ a: a, adim: d.adim, agiz: d.agiz, olcek: d.olcek, atil: d.atil });
          return true;
        }
      };
      const c = document.createElement('canvas');
      c.width = 72; c.height = 48;
      const ctx = c.getContext('2d');
      const calistir = (z) => {
        cagri.length = 0;
        try { tavaTanitimCiz(ctx, 72, 48, z); } catch (e) { sonuc.hata = String(e && e.message ? e.message : e); }
        return cagri.map((x) => ({ a: x.a, adim: x.adim, agiz: x.agiz, olcek: x.olcek, atil: x.atil }));
      };
      sonuc.z05 = calistir(0.5);
      sonuc.z102 = calistir(1.02);
      sonuc.z13 = calistir(1.3);
      sonuc.z22 = calistir(2.2);
    } finally {
      if (asilH3 === undefined) { try { delete window.Hayvan3D; } catch (e) { window.Hayvan3D = undefined; } }
      else window.Hayvan3D = asilH3;
    }
    return sonuc;
  });
  sina('z=0.5: tek çağrı, a=π, ölçek≈(0.34*72)/96, ağız 0.5|1, adım>0, atıl=0', () => {
    assert.equal(r4.hata, null, 'hata: ' + r4.hata);
    assert.equal(r4.z05.length, 1, 'çağrı sayısı: ' + r4.z05.length);
    const k = r4.z05[0];
    assert.equal(k.a, Math.PI, 'a=' + k.a);
    const beklenen = (0.34 * 72) / 96;
    assert.ok(Math.abs(k.olcek - beklenen) < 1e-9, `ölçek=${k.olcek} beklenen=${beklenen}`);
    assert.ok(k.agiz === 0.5 || k.agiz === 1, 'ağız=' + k.agiz);
    assert.ok(k.adim > 0, 'adım=' + k.adim);
    assert.equal(k.atil, 0, 'atıl=' + k.atil);
  });
  sina('z=1.02: a=π, ağız=1', () => {
    assert.ok(r4.z102.length >= 1, 'çağrı yok');
    const k = r4.z102[0];
    assert.equal(k.a, Math.PI, 'a=' + k.a);
    assert.equal(k.agiz, 1, 'ağız=' + k.agiz);
  });
  sina('z=1.3: a=0, ağız=0.5, adım>0', () => {
    assert.ok(r4.z13.length >= 1, 'çağrı yok');
    const k = r4.z13[0];
    assert.equal(k.a, 0, 'a=' + k.a);
    assert.equal(k.agiz, 0.5, 'ağız=' + k.agiz);
    assert.ok(k.adim > 0, 'adım=' + k.adim);
  });
  sina('z=2.2: timsah suya girmiş, çağrı yok', () => {
    assert.equal(r4.z22.length, 0, 'çağrı sayısı: ' + r4.z22.length);
  });

  // 5) Az hareket: adim === 0
  const r5 = await p.evaluate(() => {
    const asilH3 = window.Hayvan3D;
    const asilAz = window.aeAzHareket;
    const cagri = [];
    const sonuc = { cagri: cagri, hata: null };
    try {
      window.aeAzHareket = () => true;
      window.Hayvan3D = {
        hazir: true,
        timsah: (ctx, x, y, a, d) => { cagri.push({ a: a, adim: d.adim, agiz: d.agiz, olcek: d.olcek, atil: d.atil }); return true; }
      };
      const c = document.createElement('canvas');
      c.width = 72; c.height = 48;
      const ctx = c.getContext('2d');
      try { tavaTanitimCiz(ctx, 72, 48, 0.5); } catch (e) { sonuc.hata = String(e && e.message ? e.message : e); }
    } finally {
      if (asilH3 === undefined) { try { delete window.Hayvan3D; } catch (e) { window.Hayvan3D = undefined; } }
      else window.Hayvan3D = asilH3;
      if (asilAz === undefined) { try { delete window.aeAzHareket; } catch (e) { window.aeAzHareket = undefined; } }
      else window.aeAzHareket = asilAz;
    }
    return sonuc;
  });
  sina('az hareket açıkken z=0.5 çağrısında adım === 0', () => {
    assert.equal(r5.hata, null, 'hata: ' + r5.hata);
    assert.ok(r5.cagri.length >= 1, 'çağrı yok');
    assert.equal(r5.cagri[0].adim, 0, 'adım=' + r5.cagri[0].adim);
  });

  // 6) Yedek yol: 3B false → animHazir 0 → timsahKafa
  const r6 = await p.evaluate(() => {
    const asilH3 = window.Hayvan3D;
    const asilAnim = window.animHazir;
    const asilKafa = window.timsahKafa;
    let kafaSayaci = 0;
    const sonuc = { kafaSayaci: 0, hata: null };
    try {
      window.Hayvan3D = {
        hazir: true,
        timsah: () => false
      };
      window.animHazir = () => 0;
      window.timsahKafa = function (...a) {
        kafaSayaci++;
        if (typeof asilKafa === 'function') return asilKafa.apply(this, a);
        return undefined;
      };
      const c = document.createElement('canvas');
      c.width = 72; c.height = 48;
      const ctx = c.getContext('2d');
      try { tavaTanitimCiz(ctx, 72, 48, 0.5); } catch (e) { sonuc.hata = String(e && e.message ? e.message : e); }
    } finally {
      if (asilH3 === undefined) { try { delete window.Hayvan3D; } catch (e) { window.Hayvan3D = undefined; } }
      else window.Hayvan3D = asilH3;
      if (asilAnim === undefined) { try { delete window.animHazir; } catch (e) { window.animHazir = undefined; } }
      else window.animHazir = asilAnim;
      if (asilKafa === undefined) { try { delete window.timsahKafa; } catch (e) { window.timsahKafa = undefined; } }
      else window.timsahKafa = asilKafa;
    }
    sonuc.kafaSayaci = kafaSayaci;
    return sonuc;
  });
  sina('yedek yol: 3B false + animHazir=0 → timsahKafa en az bir kez çağrılır', () => {
    assert.equal(r6.hata, null, 'hata: ' + r6.hata);
    assert.ok(r6.kafaSayaci >= 1, 'kafaSayaci=' + r6.kafaSayaci);
  });

  // 7) Sayfa hatası yok
  sina('hiçbir aşamada pageerror oluşmadı', () => {
    assert.equal(sayfaHatalari.length, 0, 'hatalar: ' + sayfaHatalari.join(' | '));
  });

  // 8) Durağan kaynak denetimi
  const kaynak = fs.readFileSync(path.join(WWW, 'tava-cizim.js'), 'utf8');
  sina('www/tava-cizim.js içinde "Math.random" geçmez', () => {
    assert.equal(kaynak.includes('Math.random'), false, 'Math.random bulundu');
  });
  sina('www/tava-cizim.js içinde "TAV-B4" etiketi geçer', () => {
    assert.ok(kaynak.includes('TAV-B4'), 'TAV-B4 etiketi yok');
  });
} finally { await b.close(); sunucu.close(); }
console.log(sonuclar.join('\n'));
const kalan = sonuclar.filter((s) => s.startsWith('✗')).length;
console.log(kalan ? `\n${kalan} başarısız` : `\n${sonuclar.length}/${sonuclar.length} geçti`);
process.exit(kalan ? 1 : 0);
