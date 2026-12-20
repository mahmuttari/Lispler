// Hayalet Avcıları HRT1: Dostluk Haritası 50 kaotik yırtık parça — veri (A), çizim + defter (B), perde + uçuş + çip (C),
// oyun akışı (D), görsel bağlama (E). Şartname: HARITA-SARTNAME.md, ölçütler: SINAMA-PLANI.md.
// Çalıştırma: node test/hrt1.test.mjs [A|B|C|D|E …] [--ekran <klasör>]
// Not: "hayaletAvcilariHikayeSahnesiz" anahtarı bu dosyada konmaz (perde o anahtarla kapanır); yalnız D16 ve D4'ün perdesiz ölçümü koyar.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const WWW = path.join(KOK, 'www');
const args = process.argv.slice(2);
const ei = args.indexOf('--ekran');
const EKRAN = ei >= 0 ? args.splice(ei, 2)[1] : null;
if (EKRAN) fs.mkdirSync(EKRAN, { recursive: true });
const BOLUMLER = args.length ? args.map((a) => a.toUpperCase()) : ['A', 'B', 'C', 'D', 'E'];
const sonuclar = [];
function sina(ad, fn) {
  try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${String(e.message).split('\n').filter((l) => l.trim()).slice(0, 6).join(' ⏎ ').slice(0, 500)}`); }
}
async function sinaA(ad, fn) {
  try { await fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${String(e.message).split('\n')[0].slice(0, 400)}`); }
}
const uyari = [];

// ---------- ortak geometri (sınamanın kendi hesabı; üreticiden bağımsız) ----------
const BEKLENEN_SIRA = '0,26,5,8,39,46,22,29,15,23,13,24,28,19,43,32,3,18,16,27,48,45,34,42,7,11,35,21,14,30,41,10,2,33,25,37,9,40,20,49,4,6,38,47,31,44,12,36,17,1';
function veriOku() {
  const f = path.join(WWW, 'harita-veri.js');
  const src = fs.readFileSync(f, 'utf8');
  return { src, V: vm.runInNewContext(src + '\n;HARITA_VERI;') };
}
const cift = (d) => { const o = []; for (let i = 0; i < d.length; i += 2) o.push([d[i], d[i + 1]]); return o; };
const alan2 = (c) => { let s = 0; for (let k = 0; k < c.length; k++) { const a = c[k], b = c[(k + 1) % c.length]; s += a[0] * b[1] - b[0] * a[1]; } return Math.abs(s) / 2; };
function icinde(c, x, y) { // çift-tek kuralı
  let ic = false;
  for (let k = 0, j = c.length - 1; k < c.length; j = k++) {
    const xi = c[k][0], yi = c[k][1], xj = c[j][0], yj = c[j][1];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) ic = !ic;
  }
  return ic;
}
function cevreyeUzaklik(c, p) {
  let d = 1e9;
  for (let k = 0; k < c.length; k++) {
    const a = c[k], b = c[(k + 1) % c.length];
    const L2 = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2;
    let t = L2 ? ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / L2 : 0;
    t = Math.max(0, Math.min(1, t));
    d = Math.min(d, Math.hypot(p[0] - (a[0] + (b[0] - a[0]) * t), p[1] - (a[1] + (b[1] - a[1]) * t)));
  }
  return d;
}
const spearman = (a, b) => {
  const r = (v) => { const o = v.map((x, i) => [x, i]).sort((p, q) => p[0] - q[0]); const k = []; o.forEach(([, i], j) => { k[i] = j; }); return k; };
  const ra = r(a), rb = r(b), n = a.length; let d = 0;
  for (let i = 0; i < n; i++) d += (ra[i] - rb[i]) ** 2;
  return 1 - 6 * d / (n * (n * n - 1));
};
const fnv = (s) => { let h = 2166136261 >>> 0; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h.toString(16).padStart(8, '0'); };
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// =====================================================================================================================
// A. Veri ve üretici
// =====================================================================================================================
async function bolumA() {
  let V, src;
  try { ({ V, src } = veriOku()); } catch (e) { sonuclar.push(`✗ A0 www/harita-veri.js okunamadı: ${e.message.split('\n')[0]}`); return; }
  const P = (V.parca || []).map(cift);
  sina('A1 sayı ve biçim: 50 parça, tam sayı, uzay içinde; nokta/kutu/komsu/sira 50; nokta parçanın içinde; kutu gerçek sınır kutusu', () => {
    assert.equal(V.en, 2048); assert.equal(V.boy, 1366); assert.equal(V.tohum, 4);
    assert.equal(V.parca.length, 50);
    for (const a of ['nokta', 'kutu', 'komsu', 'sira']) assert.equal(V[a].length, 50, a);
    V.parca.forEach((d, i) => {
      assert.ok(d.length >= 6 && d.length % 2 === 0, `parça ${i} nokta sayısı`);
      for (let k = 0; k < d.length; k++) { assert.ok(Number.isInteger(d[k]), `parça ${i} tam sayı değil`); assert.ok(d[k] >= 0 && d[k] <= (k % 2 ? 1366 : 2048), `parça ${i} uzay dışı`); }
      const xs = P[i].map((q) => q[0]), ys = P[i].map((q) => q[1]);
      assert.deepEqual(Array.from(V.kutu[i]), [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], `kutu ${i}`);
      assert.ok(Number.isInteger(V.nokta[i][0]) && Number.isInteger(V.nokta[i][1]), `nokta ${i} tam sayı`);
      assert.ok(icinde(P[i], V.nokta[i][0], V.nokta[i][1]), `nokta ${i} parçasının dışında`);
    });
  });
  sina('A2 alan toplamı = 2048 × 1366 (fark < 4 birim²)', () => {
    const top = P.reduce((a, c) => a + alan2(c), 0);
    assert.ok(Math.abs(top - 2048 * 1366) < 4, `fark ${Math.abs(top - 2048 * 1366)}`);
  });
  sina('A3 kesişmez ve tam kaplar: 1024 × 683 piksel merkezinin her biri tam 1 parçada', () => {
    let bos = 0, cok = 0, n = 0;
    for (let y = 0; y < 683; y++) for (let x = 0; x < 1024; x++) {
      const X = (x + 0.25) * 2, Y = (y + 0.25) * 2; let c = 0;
      for (let i = 0; i < 50; i++) { const k = V.kutu[i]; if (X < k[0] || X > k[2] || Y < k[1] || Y > k[3]) continue; if (icinde(P[i], X, Y)) c++; }
      n++; if (c === 0) bos++; else if (c > 1) cok++;
    }
    assert.equal(n, 1024 * 683); assert.equal(bos, 0, `boş ${bos}`); assert.equal(cok, 0, `çakışan ${cok}`);
  });
  let ortakKenar = 0;
  sina('A4 ortak kenar gerçekten ortak: her komşu çiftte ≥ 2 ardışık nokta iki parçada da var ve sırası ters; komsu simetrik', () => {
    const anahtarlar = P.map((c) => { const m = new Map(); c.forEach((q, k) => m.set(q[0] + ',' + q[1], k)); return m; });
    for (let i = 0; i < 50; i++) {
      assert.deepEqual(Array.from(V.komsu[i]), [...new Set(V.komsu[i])].sort((a, b) => a - b), `komsu ${i} sıralı ve yinelemesiz`);
      for (const j of V.komsu[i]) {
        assert.ok(V.komsu[j].includes(i), `komsu simetrik değil ${i}-${j}`);
        if (j < i) continue;
        ortakKenar++;
        let bulundu = false;
        const c = P[i], n = c.length, m = P[j].length;
        for (let k = 0; k < n && !bulundu; k++) {
          const a = anahtarlar[j].get(c[k][0] + ',' + c[k][1]), b = anahtarlar[j].get(c[(k + 1) % n][0] + ',' + c[(k + 1) % n][1]);
          if (a !== undefined && b !== undefined && (b + 1) % m === a) bulundu = true; // i'de k→k+1, j'de ters yönde
        }
        assert.ok(bulundu, `ortak ardışık nokta yok ${i}-${j}`);
      }
    }
    assert.equal(ortakKenar, 125, `ortak kenar ${ortakKenar}`);
    assert.equal(P.reduce((a, c) => a + c.length, 0), 2134, 'toplam nokta');
  });
  await sinaA('A5 belirlenim: üretici iki kez aynı baytı verir, depodaki dosyayla aynı; ozet tutar; mulberry32(4)() = 0.9236361971125007', async () => {
    assert.equal(mulberry32(4)(), 0.9236361971125007);
    const yol = path.join(KOK, 'araclar', 'harita_uret.mjs');
    const m1 = await import(pathToFileURL(yol).href + '?a=1'), m2 = await import(pathToFileURL(yol).href + '?a=2');
    const c1 = m1.haritaUret(4), c2 = m2.haritaUret(4);
    assert.equal(c1.metin, c2.metin, 'iki koşu farklı');
    assert.ok(c1.metin === src, 'depodaki harita-veri.js üretici çıktısından farklı');
    const { ozet, ...gerisi } = V;
    assert.deepEqual(Object.keys(V), ['tohum', 'en', 'boy', 'parca', 'nokta', 'kutu', 'komsu', 'sira', 'bas', 'fener', 'ozet']);
    assert.equal(ozet, fnv(JSON.stringify(gerisi)), 'ozet');
    assert.equal(c1.olcum.kenarSayisi, 125); assert.equal(c1.olcum.nokta, 2134); assert.equal(c1.olcum.alanFark, 0); assert.equal(c1.olcum.komsuCift, 0);
    assert.equal(c1.olcum.tarama.sifir, 0); assert.equal(c1.olcum.tarama.cok, 0);
  });
  const olcu = {};
  sina('A6 kullanılabilir boy: alan / ortalama ∈ [0,5; 1,9] (beklenen 0,594–1,860); noktadan çevreye ≥ 30 px (beklenen en dar 35,0)', () => {
    const ort = 2048 * 1366 / 50, oran = P.map((c) => alan2(c) / ort);
    olcu.enKucuk = Math.min(...oran); olcu.enBuyuk = Math.max(...oran);
    olcu.enDar = Math.min(...P.map((c, i) => cevreyeUzaklik(c, V.nokta[i]) / 2));
    assert.ok(olcu.enKucuk >= 0.5 && olcu.enBuyuk <= 1.9, `${olcu.enKucuk}–${olcu.enBuyuk}`);
    assert.ok(Math.abs(olcu.enKucuk - 0.594) < 0.001 && Math.abs(olcu.enBuyuk - 1.860) < 0.001, `prototipten sapma ${olcu.enKucuk}–${olcu.enBuyuk}`);
    assert.ok(olcu.enDar >= 30, `en dar ${olcu.enDar}`);
    assert.ok(Math.abs(olcu.enDar - 35.0) < 0.6, `en dar prototipten sapıyor ${olcu.enDar}`); // nokta 0,5 px'e yuvarlandığı için ±0,5
  });
  sina('A7 çapa parçaları: sira[0] BAS (218, 262) içerir, ≥ 20 px; sira[49] FENER (843, 560) içerir, ≥ 46 px (beklenen 51,7 / 54,2)', () => {
    assert.deepEqual(Array.from(V.bas), [436, 524]); assert.deepEqual(Array.from(V.fener), [1686, 1120]);
    const b = V.sira[0], f = V.sira[49];
    assert.ok(icinde(P[b], 436, 524), 'BAS ilk parçada değil'); assert.ok(icinde(P[f], 1686, 1120), 'FENER son parçada değil');
    olcu.basIc = cevreyeUzaklik(P[b], [436, 524]) / 2; olcu.fenerIc = cevreyeUzaklik(P[f], [1686, 1120]) / 2;
    assert.ok(olcu.basIc >= 20, `bas ${olcu.basIc}`); assert.ok(olcu.fenerIc >= 46, `fener ${olcu.fenerIc}`);
    assert.ok(Math.abs(olcu.basIc - 51.73) < 0.05 && Math.abs(olcu.fenerIc - 54.23) < 0.05, `prototipten sapma ${olcu.basIc} / ${olcu.fenerIc}`);
  });
  sina('A8 kaotik sıra: permütasyon; art arda gelen iki parça komşu değil; Spearman |ρ| < 0,35 (beklenen 0,086 / −0,124); 25 parçada 5 ada', () => {
    assert.deepEqual([...V.sira].sort((a, b) => a - b), Array.from({ length: 50 }, (_, i) => i));
    let komsuCift = 0; for (let i = 1; i < 50; i++) if (V.komsu[V.sira[i - 1]].includes(V.sira[i])) komsuCift++;
    assert.equal(komsuCift, 0);
    const idx = V.sira.map((_, i) => i);
    olcu.rhoX = spearman(idx, V.sira.map((p) => V.nokta[p][0])); olcu.rhoY = spearman(idx, V.sira.map((p) => V.nokta[p][1]));
    assert.ok(Math.abs(olcu.rhoX) < 0.35 && Math.abs(olcu.rhoY) < 0.35, `ρ ${olcu.rhoX} / ${olcu.rhoY}`);
    assert.ok(Math.abs(olcu.rhoX - 0.086) < 0.002 && Math.abs(olcu.rhoY + 0.124) < 0.002, `ρ prototipten sapıyor ${olcu.rhoX} / ${olcu.rhoY}`);
    assert.equal(V.sira.join(','), BEKLENEN_SIRA, 'sira prototipten farklı');
    const sahip = new Set(V.sira.slice(0, 25)), gor = new Set(); let ada = 0;
    for (const p of sahip) { if (gor.has(p)) continue; ada++; const y = [p]; gor.add(p); while (y.length) { const q = y.pop(); for (const k of V.komsu[q]) if (sahip.has(k) && !gor.has(k)) { gor.add(k); y.push(k); } } }
    olcu.ada25 = ada; assert.equal(ada, 5, `ada ${ada}`);
  });
  sina('A9 taşınabilirlik: üretici kaynağında sin/cos/tan/atan/atan2/pow/hypot/random/exp/log geçmez', () => {
    const k = fs.readFileSync(path.join(KOK, 'araclar', 'harita_uret.mjs'), 'utf8');
    const m = k.match(/Math\.(sin|cos|tan|atan2?|pow|hypot|random|exp|log)\b/g);
    assert.equal(m, null, String(m));
  });
  sina('A10 boy: harita-veri.js ≤ 30 KB; başında "üretilen dosya, elle düzenleme" notu', () => {
    olcu.bayt = Buffer.byteLength(src); assert.ok(olcu.bayt <= 30 * 1024, `${olcu.bayt} bayt`);
    assert.match(src.split('\n')[0], /ÜRETİLEN DOSYA/); assert.match(src.split('\n')[0], /elle düzenleme/i);
  });
  sonuclar.push(`  · A ölçüleri: alan ${olcu.enKucuk?.toFixed(3)}–${olcu.enBuyuk?.toFixed(3)} (0,594–1,860) | en dar ${olcu.enDar?.toFixed(1)} (35,0) | fener ${olcu.fenerIc?.toFixed(1)} (54,2) | başlangıç ${olcu.basIc?.toFixed(1)} (51,7) | ortak kenar ${ortakKenar} (125) | ρ ${olcu.rhoX?.toFixed(3)} / ${olcu.rhoY?.toFixed(3)} (0,086 / −0,124) | 25'te ${olcu.ada25} ada (5) | ${olcu.bayt} bayt | ozet ${V.ozet}`);
}

// =====================================================================================================================
// Tarayıcı çatısı (B–E)
// =====================================================================================================================
let b = null, sunucu = null, adres = '';
const hatalar = [];
async function tarayiciAc() {
  if (b) return;
  const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
  const { chromium } = await import(pathToFileURL(PW).href);
  const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4' };
  sunucu = http.createServer((q, r) => {
    const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
    if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
  }).listen(0);
  adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;
  b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--autoplay-policy=no-user-gesture-required'] });
}
// secenek: { dil, dpr, az (azaltılmış hareket), yerel: { anahtar: değer } (localStorage), hazir: false → harita işlevleri beklenmez }
async function sayfaAc(genislik = 390, yukseklik = 740, secenek = {}) {
  await tarayiciAc();
  const p = await b.newPage({ viewport: { width: genislik, height: yukseklik }, deviceScaleFactor: secenek.dpr || 1, reducedMotion: secenek.az ? 'reduce' : 'no-preference' });
  p.on('pageerror', (e) => hatalar.push(`pageerror: ${e.message}`));
  p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::ERR|firebase|gstatic|googleapis|ERR_FAILED/i.test(m.text())) hatalar.push(`console.error: ${m.text().slice(0, 200)}`); });
  await p.addInitScript(({ DIL, YEREL }) => {
    localStorage.setItem('hayaletAvcilariDil', DIL); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    if (!sessionStorage.getItem('_hrtKuruldu')) { for (const [k, v] of Object.entries(YEREL)) localStorage.setItem(k, v); sessionStorage.setItem('_hrtKuruldu', '1'); }
  }, { DIL: secenek.dil || 'tr', YEREL: secenek.yerel || {} });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.route(/\/gorsel\/tur-dunya\.webp/, (r) => r.abort()); // UCS3 haritalı uçuş Devam bekler (ucs1 sınar); burada eski zamanlı perde
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof hikayeDefterCiz === 'function');
  if (secenek.hazir !== false) {
    await p.waitForFunction(() => typeof haritaDurum === 'function' && typeof HARITA_VERI === 'object', null, { timeout: 5000 });
    await p.waitForFunction(() => !!GORSEL['hikaye-harita'] && !!GORSEL['an-hikaye-parilti-6'], null, { timeout: 15000 });
    // açılış görselleri yüklenirken ana iş parçacığı doludur (zamanlayıcılar gecikir): yükleme durulana kadar beklenir
    await p.evaluate(async () => { let n = -1, sabit = 0; while (sabit < 4) { await new Promise((r) => setTimeout(r, 100)); const m = Object.keys(GORSEL).length; sabit = m === n ? sabit + 1 : 0; n = m; } });
  }
  return p;
}
const KAYIT = "save.dunyaTuru = { acik: 1, damgalar: {}, bitti: 0, hatiralar: {}, bilmeceler: {}, sahneler: {}, katilanlar: {}, gezgin: 'kinkin', rozet: 0 }; save.selectedChar = 'kinkin';";

// Sayfa içi yardımcılar (her sayfaya bir kez kurulur)
async function yardimciKur(p) {
  await p.evaluate(() => {
    window.HRT = {
      // siralar: damgalı rota sıraları; bilmeceler: { "1": 1, … }
      kayit(siralar, bilmeceler, ek) {
        const d = {}; let enb = 0;
        for (const n of siralar) { d[ulkeSirada(n).kod] = 1000 + n; enb = Math.max(enb, n); }
        save.dunyaTuru = Object.assign({ acik: Math.min(51, enb + 1), damgalar: d, bitti: 0, hatiralar: {}, bilmeceler: bilmeceler || {}, sahneler: {}, katilanlar: {}, gezgin: 'kinkin', rozet: 0 }, ek || {});
        save.selectedChar = 'kinkin';
        return save.dunyaTuru;
      },
      gorulen(dizi) { if (dizi == null) localStorage.removeItem('hayaletAvcilariHaritaGorulen'); else localStorage.setItem('hayaletAvcilariHaritaGorulen', dizi.join(',')); },
      hepsiGoruldu() { this.gorulen(Array.from({ length: 50 }, (_, i) => i + 1)); },
      bekle(ms) { return new Promise((r) => setTimeout(r, ms)); },
      // tuvalde (x, y) pikseli [r, g, b, a]
      piksel(cv, x, y) { return Array.from(cv.getContext('2d').getImageData(Math.round(x), Math.round(y), 1, 1).data); },
      // parça kimliği i'nin p noktasının (2048 uzayı) tuvaldeki yeri (duruş uygulanmış)
      yer(cv, i, pt) {
        const s = cv.width / 2048, n = HARITA_VERI.nokta[i], d = haritaParcaDurus(i), a = d.aci * Math.PI / 180;
        const x = (pt[0] - n[0]) * s, y = (pt[1] - n[1]) * s;
        return [n[0] * s + x * Math.cos(a) - y * Math.sin(a) + d.dx * cv.width, n[1] * s + x * Math.sin(a) + y * Math.cos(a) + d.dy * cv.width];
      },
      durumYalniz(parcaKimlikleri, canli) { // yalnız verilen parça kimlikleri sahip
        const d = haritaDurum(this.kayit([]));
        for (const o of d.parcalar) { o.sahip = parcaKimlikleri.includes(o.parca); o.canli = !!canli; }
        d.acik = parcaKimlikleri.length; return d;
      },
      ham(cv) { const v = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let b = ''; for (let i = 0; i < v.length; i += 8192) b += String.fromCharCode.apply(null, v.subarray(i, i + 8192)); return { w: cv.width, h: cv.height, d: btoa(b) }; },
      ozet(cv) { const v = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let h = 2166136261 >>> 0; for (let i = 0; i < v.length; i++) { h ^= v[i]; h = Math.imul(h, 16777619) >>> 0; } return h; },
      defterAc() { openDunyaTuru(); turSekmesi('defter'); return document.getElementById('tur-defter'); },
      kutu(sec) { const e = typeof sec === 'string' ? document.querySelector(sec) : sec; if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height, sag: r.right, alt: r.bottom, gorunur: getComputedStyle(e).display !== 'none' && r.width > 0 }; },
    };
  });
}
const GORUNUMLER = [[390, 740, 'tr'], [340, 740, 'ar'], [820, 1180, 'tr'], [740, 390, 'tr']];
const medyan = (d) => { const s = [...d].sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; };

async function bolumB() {
  const p = await sayfaAc(390, 740);
  await yardimciKur(p);

  const b1 = await p.evaluate(() => {
    const bos = haritaDurum({ damgalar: {}, bilmeceler: {} });
    const iki = haritaDurum({ damgalar: { [ulkeSirada(1).kod]: 5, [ulkeSirada(2).kod]: 6 }, bilmeceler: {} });
    const son = haritaDurum({ damgalar: { [ulkeSirada(1).kod]: 5, [ulkeSirada(51).kod]: 6 }, bilmeceler: {} });
    const bil = haritaDurum({ damgalar: {}, bilmeceler: { 1: 1 } });
    const varsayilan = (HRT.kayit([3]), haritaDurum());
    return {
      bosN: bos.parcalar.length, bosSahip: bos.parcalar.filter((o) => o.sahip).length, bosFener: bos.fener, bosAcik: bos.acik,
      siralar: bos.parcalar.map((o) => o.sira).join(','), parcaTamam: bos.parcalar.every((o) => o.parca === HARITA_VERI.sira[o.sira - 1]),
      ikiSahip: iki.parcalar.filter((o) => o.sahip).map((o) => o.sira).join(','), ikiAcik: iki.acik, ikiFener: iki.fener,
      sonFener: son.fener, sonAcik: son.acik, sonSahip: son.parcalar.filter((o) => o.sahip).length,
      bilCanli: bil.parcalar.filter((o) => o.canli).map((o) => o.sira).join(','), bilSahip: bil.parcalar.filter((o) => o.sahip).length,
      vars: varsayilan.parcalar.filter((o) => o.sahip).map((o) => o.sira).join(','), sabitler: [HARITA_PARCA_SAYISI, HARITA_PERDE_MS, HARITA_UCUS_MS],
    };
  });
  sina('B1 haritaDurum: boş kayıt 50 öğe / sahip 0 / fener yok; {TR, UA} → sıra 1 ve 2; 51. ülke → fener, sayı değişmez; bilmece 1 → sıra 1–5 canlı', () => {
    assert.equal(b1.bosN, 50); assert.equal(b1.bosSahip, 0); assert.equal(b1.bosFener, false); assert.equal(b1.bosAcik, 0);
    assert.equal(b1.siralar, Array.from({ length: 50 }, (_, i) => i + 1).join(',')); assert.equal(b1.parcaTamam, true);
    assert.equal(b1.ikiSahip, '1,2'); assert.equal(b1.ikiAcik, 2); assert.equal(b1.ikiFener, false);
    assert.equal(b1.sonFener, true); assert.equal(b1.sonAcik, 1); assert.equal(b1.sonSahip, 1);
    assert.equal(b1.bilCanli, '1,2,3,4,5'); assert.equal(b1.bilSahip, 0);
    assert.equal(b1.vars, '3'); assert.deepEqual(b1.sabitler, [50, 2400, 700]);
  });

  const b3 = await p.evaluate(() => {
    const o = {};
    localStorage.setItem('hayaletAvcilariHaritaGorulen', 'x,,99,-1,3,3,abc'); o.bozuk = haritaGorulen();
    localStorage.setItem('hayaletAvcilariHaritaGorulen', '7, 2,50,0,51,2.5'); o.karisik = haritaGorulen();
    localStorage.removeItem('hayaletAvcilariHaritaGorulen'); o.yok = haritaGorulen();
    haritaGorulduYaz([5, 1]); haritaGorulduYaz([9, 5]); o.yaz = haritaGorulen(); o.ham = localStorage.getItem('hayaletAvcilariHaritaGorulen');
    const g = Storage.prototype.getItem, s = Storage.prototype.setItem;
    Storage.prototype.getItem = () => { throw new Error('kapalı'); }; Storage.prototype.setItem = () => { throw new Error('kapalı'); };
    try { o.hataOku = haritaGorulen(); haritaGorulduYaz([4]); o.hataYaz = 'tamam'; } catch (e) { o.cokme = e.message; }
    Storage.prototype.getItem = g; Storage.prototype.setItem = s;
    localStorage.removeItem('hayaletAvcilariHaritaGorulen');
    return o;
  });
  sina('B3 görüldü izi: "x,,99,-1,3,3,abc" → [3]; anahtar yokken []; yaz-oku tutar; localStorage hata verirse çökmez', () => {
    assert.deepEqual(b3.bozuk, [3]); assert.deepEqual(b3.karisik, [2, 7, 50]); assert.deepEqual(b3.yok, []);
    assert.deepEqual(b3.yaz, [1, 5, 9]); assert.equal(b3.ham, '1,5,9');
    assert.equal(b3.cokme, undefined); assert.deepEqual(b3.hataOku, []); assert.equal(b3.hataYaz, 'tamam');
  });

  const b4 = await p.evaluate(async () => {
    HRT.kayit([1, 2, 3, 4, 5, 6, 7, 51], { 1: 1, 2: 1, 3: 1, 4: 1 }); HRT.hepsiGoruldu();
    const el = HRT.defterAc(); await HRT.bekle(80);
    const h = el.querySelector('.defter-harita'), im = h && h.querySelector('img.harita-silik'), cv = h && h.querySelector('canvas.harita-tuval');
    return { harita: !!h, src: im ? im.getAttribute('src') : '', ilkImg: h && h.querySelector('img') === im, cv: !!cv, cvW: cv ? cv.width : 0, cvOran: cv ? cv.width / cv.height : 0,
      fener: !!(h && h.querySelector('.defter-fener')), fenerResim: !!(h && h.querySelector('.defter-fener .defter-fener-resim')),
      parca: h && h.getAttribute('data-parca'), acik: h && h.getAttribute('data-acik'), cozulen: h && h.getAttribute('data-cozulen'), toplam: h && h.getAttribute('data-toplam'),
      izgara: el.querySelectorAll('.harita-izgara, .harita-parca').length, bolumler: el.querySelectorAll('.defter-bolum').length,
      opakNokta: cv ? HRT.piksel(cv, ...HRT.yer(cv, HARITA_VERI.sira[0], HARITA_VERI.nokta[HARITA_VERI.sira[0]]))[3] : -1,
      silikOpak: im ? Number(getComputedStyle(im).opacity) : -1 };
  });
  sina('B4 defter DOM: img.harita-silik (hikaye-harita.webp) + canvas.harita-tuval + .defter-fener; data-parca 50, data-acik = damga (51. hariç); ızgara yok; bilmece verisi aynı', () => {
    assert.equal(b4.harita, true); assert.match(b4.src, /hikaye-harita\.webp$/); assert.equal(b4.ilkImg, true); assert.equal(b4.cv, true);
    assert.ok(b4.cvW > 100, `tuval eni ${b4.cvW}`); assert.ok(Math.abs(b4.cvOran - 1.5) < 0.02, `oran ${b4.cvOran}`);
    assert.equal(b4.fener, true); assert.equal(b4.fenerResim, true);
    assert.equal(b4.parca, '50'); assert.equal(b4.acik, '7'); assert.equal(b4.cozulen, '4'); assert.equal(b4.toplam, '10');
    assert.equal(b4.izgara, 0); assert.ok(b4.bolumler >= 4); assert.equal(b4.opakNokta, 255);
    assert.ok(b4.silikOpak > 0.15 && b4.silikOpak < 0.45, `soluk iz opaklığı ${b4.silikOpak}`);
  });

  const b5 = await p.evaluate(() => {
    const o = {}, cv = document.createElement('canvas');
    const k = HRT.kayit(Array.from({ length: 25 }, (_, i) => i + 1));
    const s0 = haritaCizimSayaci;
    o.dondu = haritaTuvalCiz(cv, haritaDurum(k), { en: 1040, dpr: 1 }); o.sayac = haritaCizimSayaci - s0; o.boy = [cv.width, cv.height];
    o.sahipAlfa = []; o.digerAlfa = [];
    for (const d of haritaDurum(k).parcalar) { const a = HRT.piksel(cv, ...HRT.yer(cv, d.parca, HARITA_VERI.nokta[d.parca]))[3]; (d.sahip ? o.sahipAlfa : o.digerAlfa).push(a); }
    haritaTuvalCiz(cv, haritaDurum(HRT.kayit([])), { en: 1040, dpr: 1 });
    const v = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let top = 0; for (let i = 3; i < v.length; i += 4) top += v[i]; o.bosToplam = top;
    haritaTuvalCiz(cv, haritaDurum(HRT.kayit(Array.from({ length: 50 }, (_, i) => i + 1))), { en: 1040, dpr: 1 });
    const rng = mulberry32(12345), w = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let opak = 0;
    for (let i = 0; i < 2000; i++) { const x = Math.floor(rng() * cv.width), y = Math.floor(rng() * cv.height); if (w[(y * cv.width + x) * 4 + 3] === 255) opak++; }
    o.opak = opak;
    // haric: verilen sıra çizilmez
    haritaTuvalCiz(cv, haritaDurum(HRT.kayit([1, 2, 3])), { en: 1040, dpr: 1, haric: [2] });
    o.haric = [1, 2, 3].map((n) => { const i = HARITA_VERI.sira[n - 1]; return HRT.piksel(cv, ...HRT.yer(cv, i, HARITA_VERI.nokta[i]))[3]; });
    return o;
  });
  sina('B5 parça doğru yerde: sahip parçaların noktasında alfa 255, olmayanlarda 0; 0 parça → alfa toplamı 0; 50 parça → 2000 noktanın ≥ %99\'u opak', () => {
    assert.equal(b5.dondu, true); assert.equal(b5.sayac, 1); assert.deepEqual(b5.boy, [1040, 694]);
    assert.equal(b5.sahipAlfa.length, 25); assert.ok(b5.sahipAlfa.every((a) => a === 255), `sahip alfa ${b5.sahipAlfa}`);
    assert.ok(b5.digerAlfa.every((a) => a === 0), `sahip olmayan alfa ${b5.digerAlfa}`);
    assert.equal(b5.bosToplam, 0); assert.ok(b5.opak >= 1980, `opak ${b5.opak}/2000`); assert.deepEqual(b5.haric, [255, 0, 255]);
  });

  const b6 = await p.evaluate(() => {
    const cv = document.createElement('canvas'), sizan = [];
    for (const i of [0, 1, 5, 9, 14, 22, 27, 33, 41, 49]) {
      haritaTuvalCiz(cv, HRT.durumYalniz([i]), { en: 359, dpr: 1 });
      const s = cv.width / 2048, k = HARITA_VERI.kutu[i], x0 = k[0] * s - 14, y0 = k[1] * s - 14, x1 = k[2] * s + 14, y1 = k[3] * s + 14;
      const v = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let dis = 0, ic = 0;
      for (let y = 0; y < cv.height; y++) for (let x = 0; x < cv.width; x++) { const a = v[(y * cv.width + x) * 4 + 3]; if (x < x0 || x > x1 || y < y0 || y > y1) { if (a) dis++; } else if (a === 255) ic++; }
      if (dis || !ic) sizan.push(`${i}: dış ${dis}, iç opak ${ic}`);
    }
    return sizan;
  });
  sina('B6 maske sızmaz: tek parça sahipken kutunun 14 px dışında alfa 0 (10 parça, 359 px kart)', () => { assert.deepEqual(b6, []); });

  const b7 = await p.evaluate(() => {
    const cv = document.createElement('canvas'), im = gorsel('hikaye-harita'), ref = document.createElement('canvas');
    ref.width = 1024; ref.height = 683; const rx = ref.getContext('2d'); rx.drawImage(im, 0, 0, 1024, 683);
    const kimlikler = [0, 1, 5, 9, 14, 22, 27, 33, 41, 49], o = [];
    haritaTuvalCiz(cv, HRT.durumYalniz(kimlikler), { en: 1040, dpr: 1 });
    for (const i of kimlikler) {
      // 1024 → 1040 yeniden örnekleme keskin ayrıntıda (dalga köpüğü, rota noktası) komşu pikselle karışır: resimde ±1 px komşuluktaki en yakın renk (tam noktada parça 41'de 40, ±1 px'te en çok 6 ölçüldü)
      const n = HARITA_VERI.nokta[i], a = HRT.piksel(cv, ...HRT.yer(cv, i, n)); let fark = 999;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const r = rx.getImageData(Math.round(n[0] / 2) + dx, Math.round(n[1] / 2) + dy, 1, 1).data; fark = Math.min(fark, Math.max(Math.abs(a[0] - r[0]), Math.abs(a[1] - r[1]), Math.abs(a[2] - r[2]))); }
      o.push({ i, fark, alfa: a[3] });
    }
    return o;
  });
  sina('B7 içerik doğru: parça merkezindeki renk H10\'un aynı noktasıyla (±1 px) ΔRGB ≤ 24 (10 parça)', () => {
    for (const o of b7) { assert.equal(o.alfa, 255, `parça ${o.i}`); assert.ok(o.fark <= 24, `parça ${o.i} fark ${o.fark}`); }
  });

  const b8 = await p.evaluate(() => {
    const cv = document.createElement('canvas'), o = [];
    for (const canli of [true, false]) for (const i of [5, 22, 33]) {
      haritaTuvalCiz(cv, HRT.durumYalniz([i], canli), { en: 1040, dpr: 1 });
      const d = HARITA_VERI.parca[i], hedef = canli ? [0xff, 0xd1, 0x66] : [0xf4, 0xea, 0xd2];
      // çerçevede olmayan üç sınır noktası; ±1 px komşulukta en iyi eşleşme
      let sayi = 0, enKotu = 0;
      for (let k = 0; k < d.length && sayi < 3; k += 2 * Math.max(1, Math.floor(d.length / 14))) {
        const pt = [d[k], d[k + 1]]; if (pt[0] < 40 || pt[0] > 2008 || pt[1] < 40 || pt[1] > 1326) continue;
        const [x, y] = HRT.yer(cv, i, pt); let en = 999;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const c = HRT.piksel(cv, x + dx, y + dy); if (c[3] < 250) continue; en = Math.min(en, Math.max(Math.abs(c[0] - hedef[0]), Math.abs(c[1] - hedef[1]), Math.abs(c[2] - hedef[2]))); }
        enKotu = Math.max(enKotu, en); sayi++;
      }
      o.push({ i, canli, sayi, enKotu });
    }
    return o;
  });
  sina('B8 altın kenar: canlı parçanın sınırında #ffd166 ± 30, canlı olmayanda #f4ead2 ± 30', () => {
    for (const o of b8) { assert.equal(o.sayi, 3, `parça ${o.i} örnek sayısı`); assert.ok(o.enKotu <= 30, `parça ${o.i} canlı=${o.canli} fark ${o.enKotu}`); }
  });

  // B9 RTL + B10 taşma (4 görünüm)
  const ozetler = {}, tasmalar = [];
  for (const [gen, yuk, dil] of GORUNUMLER) {
    const q = gen === 390 ? p : await sayfaAc(gen, yuk, { dil });
    if (q !== p) await yardimciKur(q);
    const r = await q.evaluate(async () => {
      // ZMT2: tuval yazılım taramasına sabitlenir. Chrome aynı sayfada bile tuvali GPU ya da yazılımla tarayabilir; 2048 px harita
      // resminin 359 px'e küçültülmesi ikisinde %12 farklı çıkar (ölçüldü). Aynı kipte tr ile ar birebir aynıdır.
      const cv = document.createElement('canvas'); cv.getContext('2d', { willReadFrequently: true });
      haritaTuvalCiz(cv, haritaDurum(HRT.kayit([1, 2, 3, 4, 5, 6, 7, 20, 33, 50], { 1: 1 })), { en: 359, dpr: 1 });
      const ozet = HRT.ozet(cv), ham = HRT.ham(cv);
      HRT.kayit([1, 2, 3, 4, 5, 6, 7], { 1: 1, 2: 1 }); HRT.hepsiGoruldu();
      const el = HRT.defterAc(); await HRT.bekle(120);
      const h = el.querySelector('.defter-harita'), im = h.querySelector('.harita-silik'), f = h.querySelector('.defter-fener');
      const hk = HRT.kutu(h), dk = HRT.kutu(el), fk = HRT.kutu(f), tk = HRT.kutu(h.querySelector('canvas.harita-tuval'));
      return { ozet, ham, yon: getComputedStyle(h).direction, belgeYon: getComputedStyle(document.documentElement).direction, donusum: getComputedStyle(im).transform,
        fenerSol: fk.x - hk.x, fenerSag: hk.sag - fk.sag, fenerAlt: hk.alt - fk.alt, fenerEn: fk.w / hk.w,
        tasma: document.documentElement.scrollWidth - document.documentElement.clientWidth, icte: hk.x >= dk.x - 1 && hk.sag <= dk.sag + 1, oran: hk.w / hk.h, tuvalUyar: Math.abs(tk.w - hk.w) <= 3 && Math.abs(tk.h - hk.h) <= 3, en: hk.w };
    });
    ozetler[dil + gen] = r;
    tasmalar.push(`${gen}×${yuk} ${dil}: taşma ${r.tasma}, içte ${r.icte}, oran ${r.oran.toFixed(3)}, tuval ${r.tuvalUyar}`);
    if (EKRAN && gen !== 390) await q.screenshot({ path: path.join(EKRAN, `B10-defter-${gen}-${dil}.png`) });
    if (q !== p) await q.close();
  }
  // ZMT2: fark çıkarsa tanı için farklı kanal değeri oranı ve en büyük fark yazılır (ölçüt birebir aynılıktır)
  const b9 = (() => {
    const a = ozetler.tr390 && ozetler.tr390.ham, b = ozetler.ar340 && ozetler.ar340.ham;
    if (!a || !b || a.w !== b.w || a.h !== b.h) return { oran: 1, enBuyuk: 255, boy: [a && a.w, a && a.h, b && b.w, b && b.h] };
    const x = Buffer.from(a.d, 'base64'), y = Buffer.from(b.d, 'base64'); let n = 0, m = 0;
    for (let i = 0; i < x.length; i++) { const f = Math.abs(x[i] - y[i]); if (f) { n++; if (f > m) m = f; } }
    return { oran: n / x.length, enBuyuk: m };
  })();
  sina(`B9 RTL: ar tuvali tr ile piksel piksel aynı (yazılım taraması; farklı kanal değeri binde ${(b9.oran * 1000).toFixed(2)}, en büyük fark ${b9.enBuyuk}); .defter-harita direction ltr; soluk resim aynalanmamış; fener bugünkü yerinde (satır sonu)`, () => {
    const tr = ozetler.tr390, ar = ozetler.ar340;
    assert.equal(ar.belgeYon, 'rtl'); assert.equal(ar.ozet, tr.ozet, `tuval farklı: ${JSON.stringify(b9)}`); assert.equal(ar.yon, 'ltr'); assert.equal(tr.yon, 'ltr');
    assert.equal(ar.donusum, 'none'); assert.equal(tr.donusum, 'none');
    assert.ok(tr.fenerSag > 4 && tr.fenerSag < 9 && tr.fenerSol > 100, `tr fener sağda değil: sol ${tr.fenerSol} sağ ${tr.fenerSag}`);
    assert.ok(ar.fenerSol > 4 && ar.fenerSol < 9 && ar.fenerSag > 100, `ar fener solda değil: sol ${ar.fenerSol} sağ ${ar.fenerSag}`);
    assert.ok(Math.abs(tr.fenerEn - 0.22) < 0.01 && Math.abs(ar.fenerEn - 0.22) < 0.01); assert.ok(tr.fenerAlt > 4 && tr.fenerAlt < 9);
  });
  sina(`B10 taşma: 4 görünümde yatay taşma 0, harita defter kutusunun içinde (${tasmalar.join(' | ')})`, () => {
    for (const r of Object.values(ozetler)) { assert.equal(r.tasma, 0); assert.equal(r.icte, true); assert.ok(Math.abs(r.oran - 1.5) < 0.02); assert.equal(r.tuvalUyar, true); }
  });

  const b12 = await p.evaluate(() => {
    const cv = document.createElement('canvas'), d = haritaDurum(HRT.kayit(Array.from({ length: 50 }, (_, i) => i + 1), { 1: 1, 2: 1 })), s = [];
    for (let i = 0; i < 3; i++) haritaTuvalCiz(cv, d, { en: 1040, dpr: 1 });
    for (let i = 0; i < 7; i++) { const t0 = performance.now(); haritaTuvalCiz(cv, d, { en: 1040, dpr: 1 }); cv.getContext('2d').getImageData(0, 0, 1, 1); s.push(performance.now() - t0); }
    return s;
  });
  sina(`B12 başarım: 50 parça 1040 × 694, 7 koşu medyanı ≤ 40 ms (ölçülen ${medyan(b12).toFixed(1)} ms; ${b12.map((x) => x.toFixed(0)).join(', ')})`, () => {
    if (b12.some((x) => x > 80)) uyari.push(`B12: 80 ms'yi geçen koşu var (${b12.map((x) => x.toFixed(0)).join(', ')})`);
    assert.ok(medyan(b12) <= 40, `medyan ${medyan(b12).toFixed(1)} ms`);
  });

  // B13 görülmemiş parça defterde yağar
  const b13 = await p.evaluate(async () => {
    HRT.kayit([1, 2, 3, 4, 5]); HRT.gorulen(null);
    const el = HRT.defterAc(); const o = { ucanEnCok: 0 };
    const t0 = performance.now();
    while (performance.now() - t0 < 2600) { o.ucanEnCok = Math.max(o.ucanEnCok, el.querySelectorAll('.harita-ucan').length); if (performance.now() - t0 > 300 && !el.querySelector('.harita-ucan') && haritaGorulen().length >= 5) break; await HRT.bekle(16); }
    o.sure = performance.now() - t0; o.iz = haritaGorulen(); o.kalan = el.querySelectorAll('.harita-ucan').length;
    const cv = el.querySelector('canvas.harita-tuval'); o.opak = [1, 2, 3, 4, 5].map((n) => { const i = HARITA_VERI.sira[n - 1]; return HRT.piksel(cv, ...HRT.yer(cv, i, HARITA_VERI.nokta[i]))[3]; });
    turSekmesi('rota'); await HRT.bekle(50); const el2 = HRT.defterAc(); o.ikinci = 0;
    for (let i = 0; i < 25; i++) { o.ikinci = Math.max(o.ikinci, el2.querySelectorAll('.harita-ucan').length); await HRT.bekle(16); }
    return o;
  });
  sina(`B13 görülmemiş parça defterde: 5 parça yağar (${Math.round(b13.sure)} ms), iz 5 sırayı içerir; ikinci açılışta uçan öğe oluşmaz`, () => {
    assert.ok(b13.ucanEnCok >= 1, 'uçan öğe görülmedi'); assert.deepEqual(b13.iz, [1, 2, 3, 4, 5]); assert.equal(b13.kalan, 0);
    assert.deepEqual(b13.opak, [255, 255, 255, 255, 255]); assert.equal(b13.ikinci, 0); assert.ok(b13.sure <= 2400, `süre ${b13.sure}`);
  });

  // B11 yedek + B2 kayıt şeması (defter akışından sonra)
  const b11 = await p.evaluate(async () => {
    const o = {};
    HRT.kayit([1, 2, 3]); HRT.hepsiGoruldu();
    const once = Object.keys(save.dunyaTuru).join(',');
    HRT.defterAc(); await HRT.bekle(60);
    o.anahtarlar = [once, Object.keys(save.dunyaTuru).join(',')]; o.kayitMetni = /harita/i.test(JSON.stringify(save));
    o.temizle = JSON.stringify(turKaydiniTemizle({ acik: 3, damgalar: { TR: 5, QQ: 1 }, bitti: 0, hatiralar: { TR: 7 }, harita: [1, 2], haritaGorulen: '1' }));
    o.temizleEski = JSON.stringify(turKaydiniTemizle({ acik: 2, damgalar: { TR: 5 }, harita: 1 }));
    delete GORSEL['hikaye-harita'];
    hikayeDefterCiz(); await HRT.bekle(60);
    const el = document.getElementById('tur-defter');
    o.harita = !!el.querySelector('.defter-harita'); o.bolumler = el.querySelectorAll('.defter-bolum').length; o.tuval = el.querySelectorAll('canvas.harita-tuval').length;
    try { o.perde = haritaPerdeAc({ yeni: 4 }); } catch (e) { o.perdeHata = e.message; }
    o.perdeAcik = document.getElementById('tur-harita').classList.contains('active');
    o.cv = haritaTuvalCiz(document.createElement('canvas'), haritaDurum(), { en: 300, dpr: 1 });
    o.parcaTuvali = haritaParcaTuvali(0, 1);
    return o;
  });
  sina('B11 yedek: H10 yokken defterde harita bölümü yok, öbür bölümler var, haritaPerdeAc sessizce döner', () => {
    assert.equal(b11.harita, false); assert.ok(b11.bolumler >= 3); assert.equal(b11.tuval, 0);
    assert.equal(b11.perdeHata, undefined); assert.equal(b11.perde, false); assert.equal(b11.perdeAcik, false); assert.equal(b11.cv, false); assert.equal(b11.parcaTuvali, null);
  });
  sina('B2 kayıt şeması değişmedi: save.dunyaTuru anahtarları aynı, kayıt metninde "harita" yok, turKaydiniTemizle çıktısı HRT1 öncesiyle aynı', () => {
    assert.equal(b11.anahtarlar[0], b11.anahtarlar[1]); assert.equal(b11.anahtarlar[1], 'acik,damgalar,bitti,hatiralar,bilmeceler,sahneler,katilanlar,gezgin,rozet');
    assert.equal(b11.kayitMetni, false);
    assert.equal(b11.temizle, '{"acik":3,"damgalar":{"TR":5},"bitti":0,"hatiralar":{"TR":7},"bilmeceler":{},"sahneler":{},"katilanlar":{},"gezgin":"","rozet":0}');
    assert.equal(b11.temizleEski, '{"acik":2,"damgalar":{"TR":5},"bitti":0}');
  });
  await p.close();

  // Görsel kanıt: G1 (çapa parçaları), G2 (defter 0/7/25/50), G12 (altın kenar)
  if (EKRAN) {
    const g = await sayfaAc(390, 740, { dpr: 2 });
    await yardimciKur(g);
    const cek = async (ad, siralar, bilmece) => {
      await g.evaluate(async ({ siralar, bilmece }) => { HRT.kayit(siralar, bilmece || {}); HRT.hepsiGoruldu(); HRT.defterAc(); await HRT.bekle(150); document.querySelector('.defter-harita').scrollIntoView({ block: 'start' }); await HRT.bekle(50); }, { siralar, bilmece });
      const h = await g.$('.defter-harita'); await h.screenshot({ path: path.join(EKRAN, ad) });
    };
    const N = (n) => Array.from({ length: n }, (_, i) => i + 1);
    await cek('G1-yalniz-ilk-parca.png', [1]); await cek('G1-yalniz-son-parca.png', [50]);
    await cek('G2-defter-00.png', []); await cek('G2-defter-07.png', N(7)); await cek('G2-defter-25.png', N(25)); await cek('G2-defter-50.png', N(50));
    await cek('G12-altin-kenar-5.png', N(12), { 1: 1 });
    await g.evaluate(async () => { HRT.kayit(Array.from({ length: 25 }, (_, i) => i + 1), { 1: 1 }); HRT.defterAc(); await HRT.bekle(150); window.scrollTo(0, 0); });
    await g.screenshot({ path: path.join(EKRAN, 'G2-defter-ekran-390.png') });
    await g.close();
  }
}

// Sayfa içi yardımcılar: perde ve oyun
async function yardimciKur2(p) {
  await yardimciKur(p);
  await p.evaluate(() => {
    Object.assign(HRT, {
      perde() { return document.getElementById('tur-harita'); },
      acik() { return this.perde().classList.contains('active'); },
      kart() { return this.perde().querySelector('.harita-kart'); },
      ucanlar() { return Array.from(document.querySelectorAll('.harita-ucan')); },
      // rota sırası n'in parça noktasının ekrandaki yeri (kart içinde, duruş uygulanmış)
      hedef(n) { const k = this.kart().getBoundingClientRect(), i = HARITA_VERI.sira[n - 1], d = haritaParcaDurus(i), nk = HARITA_VERI.nokta[i]; return [k.left + nk[0] / 2048 * k.width + d.dx * k.width, k.top + nk[1] / 1366 * k.height + d.dy * k.width]; },
      tuvalAlfa(n) { const cv = this.kart() && this.kart().querySelector('canvas.harita-tuval'); if (!cv || !cv.width) return -1; const i = HARITA_VERI.sira[n - 1]; return this.piksel(cv, ...this.yer(cv, i, HARITA_VERI.nokta[i]))[3]; },
      async bekleKosul(fn, sure) { const t0 = performance.now(); while (performance.now() - t0 < sure) { if (fn()) return performance.now() - t0; await this.bekle(8); } return -1; },
      // Dünya Turu'nu sahnesiz başlatır (bütün ülkelerin sahnesi görülmüş sayılır; anahtar konmaz)
      oyun(ulke, siralar, bilmeceler) {
        const sah = {}; for (let n = 1; n <= 51; n++) sah[ulkeSirada(n).kod] = 1;
        this.kayit(siralar || [], bilmeceler || {}, { sahneler: sah, acik: 51 });
        startGame({ tur: true, ulke }); game.player.invuln = 1e9; game.bossSpawnTimer = 1e9;
      },
      kesisim(a, b) { if (!a || !b) return 0; const w = Math.min(a.sag, b.sag) - Math.max(a.x, b.x), h = Math.min(a.alt, b.alt) - Math.max(a.y, b.y); return w > 0 && h > 0 ? w * h : 0; },
    });
  });
}

async function bolumC() {
  // ---------- C1, C2, C15: kart boyu ve uçuş (4 görünüm) ----------
  for (const [gen, yuk, dil] of GORUNUMLER) {
    const p = await sayfaAc(gen, yuk, { dil });
    await yardimciKur2(p);
    const r = await p.evaluate(async () => {
      const o = {};
      HRT.kayit([1, 2]); HRT.hepsiGoruldu();
      const s0 = haritaCizimSayaci, t0 = performance.now();
      o.dondu = haritaPerdeAc({ yeni: 3 });
      o.acik = HRT.acik();
      const k = HRT.kutu(HRT.kart()); o.kart = k; o.vw = innerWidth; o.vh = innerHeight;
      o.acik0 = HRT.kart().getAttribute('data-acik'); o.parca = HRT.kart().getAttribute('data-parca'); o.etiket = HRT.kart().getAttribute('aria-label');
      o.sayac = (HRT.kart().querySelector('.harita-sayac') || {}).textContent;
      o.duranAlfa0 = [HRT.tuvalAlfa(1), HRT.tuvalAlfa(2), HRT.tuvalAlfa(3)];
      await HRT.bekleKosul(() => performance.now() - t0 >= 100, 400);
      const u = HRT.ucanlar(); o.ucan100 = u.length;
      if (u[0]) { const b = u[0].getBoundingClientRect(), h = HRT.hedef(3); o.uzak100 = Math.hypot(b.left + b.width / 2 - h[0], b.top + b.height / 2 - h[1]); o.sira = u[0].getAttribute('data-sira'); }
      o.sayacUcus = haritaCizimSayaci - s0;
      await HRT.bekleKosul(() => performance.now() - t0 >= 550, 800); o.sayacUcusSon = haritaCizimSayaci - s0;
      await HRT.bekleKosul(() => performance.now() - t0 >= HARITA_UCUS_MS + 150, 1500);
      o.ucanSon = HRT.ucanlar().length; o.alfaSon = HRT.tuvalAlfa(3); o.acik1 = HRT.kart().getAttribute('data-acik'); o.sayacSon = haritaCizimSayaci - s0;
      o.sayacMetin = (HRT.kart().querySelector('.harita-sayac') || {}).textContent;
      o.tasma = document.documentElement.scrollWidth - document.documentElement.clientWidth;
      o.iz = haritaGorulen().includes(3);
      // kapanış süresi
      o.kapandi = await HRT.bekleKosul(() => !HRT.acik(), 3200); o.kapanis = performance.now() - t0;
      o.tuvalKaldi = Array.from(document.querySelectorAll('#tur-harita canvas')).filter((c) => c.width > 0).length;
      return o;
    });
    const bek = Math.max(200, Math.min(0.92 * r.vw, 520, (r.vh - 230) * 1.5));
    sina(`C1 kart boyu ${gen}×${yuk} ${dil}: ${r.kart.w.toFixed(1)} × ${r.kart.h.toFixed(1)} (beklenen ${bek.toFixed(1)}), oran 3:2`, () => {
      assert.equal(r.dondu, true); assert.equal(r.acik, true);
      assert.ok(Math.abs(r.kart.w - bek) <= 1, `en ${r.kart.w}`); assert.ok(r.kart.w >= 200);
      assert.ok(Math.abs(r.kart.w / r.kart.h - 1.5) <= 0.015, `oran ${r.kart.w / r.kart.h}`);
    });
    sina(`C2 uçup yerine oturur ${gen}×${yuk} ${dil}: 100 ms'de uçan öğe hedefe ${Math.round(r.uzak100 || 0)} px uzak; ${700 + 150} ms'de yerinde, data-acik ${r.acik0} → ${r.acik1}`, () => {
      assert.deepEqual(r.duranAlfa0, [255, 255, 0], 'açılışta duran parçalar');
      assert.equal(r.ucan100, 1); assert.equal(r.sira, '3'); assert.ok(r.uzak100 > 40, `uzaklık ${r.uzak100}`);
      assert.equal(r.ucanSon, 0); assert.equal(r.alfaSon, 255); assert.equal(r.acik0, '2'); assert.equal(r.acik1, '3'); assert.equal(r.parca, '50'); assert.equal(r.iz, true);
      assert.match(r.sayacMetin, /3\/50/);
    });
    if (gen === 390) {
      sina(`C3 süre: otomatik perde ${Math.round(r.kapanis)} ms'de kapanır (2400 ± 150), kapanınca tuval kalmaz`, () => {
        assert.ok(r.kapandi >= 0, 'kapanmadı'); assert.ok(Math.abs(r.kapanis - 2400) <= 150, `kapanış ${r.kapanis}`); assert.ok(r.kapanis <= 2500); assert.equal(r.tuvalKaldi, 0);
      });
      sina(`C6 tuval yeniden çizilmez: bir gösterimde ${r.sayacSon} çizim (≤ 2), uçuş sırasında artış yok (${r.sayacUcus} → ${r.sayacUcusSon})`, () => {
        assert.ok(r.sayacSon <= 2 && r.sayacSon >= 1, `sayaç ${r.sayacSon}`); assert.equal(r.sayacUcus, 1); assert.equal(r.sayacUcusSon, 1);
      });
      sina('C14a erişilebilirlik: kartta aria-label, sayaç "3/50" yönünde', () => { assert.equal(r.etiket, 'Dostluk Haritası'); });
    } else {
      sina(`C15 ${gen}×${yuk} ${dil}: kart ekranın içinde, ≥ 200 px${gen === 820 ? ', ≤ 520 px' : ''}, yatay taşma yok`, () => {
        assert.ok(r.kart.x >= 0 && r.kart.sag <= r.vw + 0.5 && r.kart.y >= 0 && r.kart.alt <= r.vh + 0.5, JSON.stringify(r.kart));
        assert.ok(r.kart.w >= 200 && r.kart.w <= 520.5); assert.equal(r.tasma, 0);
      });
    }
    // Görsel kanıt G8 (perde, üç görünüm) ve G3 (uçuş film şeridi)
    if (EKRAN && gen !== 390) {
      await p.evaluate(async () => { HRT.kayit(Array.from({ length: 17 }, (_, i) => i + 1), { 1: 1 }); HRT.hepsiGoruldu(); haritaPerdeAc({ yeni: 18 }); await HRT.bekle(HARITA_UCUS_MS + 200); });
      await p.screenshot({ path: path.join(EKRAN, `G8-perde-${gen}x${yuk}-${dil}.png`) });
      await p.evaluate(() => haritaPerdeTemizle());
    }
    await p.close();
  }

  const p = await sayfaAc(390, 740);
  await yardimciKur2(p);

  // ---------- C4 dokununca geçer ----------
  await p.evaluate(() => { HRT.kayit([1, 2]); HRT.hepsiGoruldu(); haritaPerdeAc({ yeni: 3 }); });
  await p.waitForTimeout(150);
  const c4a = await p.evaluate(() => { const e = document.elementFromPoint(8, 8), pr = HRT.perde(); const k = HRT.kutu(HRT.kart()); return { perdeMi: e === pr || pr.contains(e), kx: k.x + k.w / 2, ky: k.y + k.h / 2, pe: getComputedStyle(pr).pointerEvents, kpe: getComputedStyle(HRT.kart()).pointerEvents }; });
  await p.mouse.click(8, 8); await p.waitForTimeout(120);
  const c4b = await p.evaluate(() => HRT.acik());
  const c4c = await p.evaluate(async ({ x, y }) => { const t0 = performance.now(); document.elementFromPoint(x, y).dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: x, clientY: y })); const s = await HRT.bekleKosul(() => !HRT.acik(), 600); return { sure: s, hedefKart: true }; }, { x: c4a.kx, y: c4a.ky });
  sina(`C4 dokununca geçer: karta dokunuştan ${Math.round(c4c.sure)} ms sonra kapalı (≤ 100); kart dışı dokunuş oyuna geçer ve perdeyi kapatmaz`, () => {
    assert.equal(c4a.perdeMi, false, 'kart dışı nokta perdenin'); assert.equal(c4a.pe, 'none'); assert.equal(c4a.kpe, 'auto'); assert.equal(c4b, true, 'kart dışı dokunuş kapattı');
    assert.ok(c4c.sure >= 0 && c4c.sure <= 100, `süre ${c4c.sure}`);
  });

  // ---------- C5 damga ve uçakla geçim ----------
  const c5 = await p.evaluate(async () => {
    const o = {}, u = ulkeSirada(3), dm = document.getElementById('tur-damga'), gc = document.getElementById('tur-gecis'), hr = HRT.perde();
    HRT.oyun(3, [1, 2]); HRT.hepsiGoruldu(); await HRT.bekle(900); // bölüm kurulumu (zemin, engel resimleri) bitsin: süre ölçümleri onu saymasın
    haritaPerdeAc({ yeni: 3 }); await HRT.bekle(60);
    damgaGoster(u); o.a = { harita: HRT.acik(), damga: dm.classList.contains('active'), icerik: !!dm.querySelector('.tur-damga-kutu .damga-svg') };
    o.damgaKapanis = await HRT.bekleKosul(() => !dm.classList.contains('active'), 3500); o.kartli = !!dm.querySelector('.tur-kutlama-kart'); // ULK2: kutlama kartı 2,8 sn
    // ters sıra (istemci): önce damga, sonra perde
    const t0 = performance.now(); damgaGoster(u); haritaPerdeAc({ yeni: 3 });
    o.b = { harita: HRT.acik(), damga: dm.classList.contains('active'), once: !!(hr.compareDocumentPosition(dm) & Node.DOCUMENT_POSITION_FOLLOWING) };
    await HRT.bekle(300); o.ucan300 = HRT.ucanlar().length; o.damga300 = dm.classList.contains('active'); o.harita300 = HRT.acik();
    const s = await HRT.bekleKosul(() => HRT.ucanlar().length > 0, 2000); o.ucusBas = s < 0 ? -1 : performance.now() - t0;
    o.damgaKapanis2 = dm.classList.contains('active');
    await HRT.bekleKosul(() => HRT.ucanlar().length === 0 && HRT.tuvalAlfa(3) === 255, 1500); o.indi = HRT.tuvalAlfa(3);
    ucakGecisi(u, ulkeSirada(4)); o.c = { harita: HRT.acik(), gecis: gc.classList.contains('active') };
    await HRT.bekle(TUR_UCAK_MS + 100);
    turPerdeleriniKapat();
    o.sabit = [TUR_DAMGA_MS, TUR_BEKLE_MS, TUR_UCAK_MS, TUR_KART_MS];
    return o;
  });
  sina(`C5 damga ve uçakla geçim: perde açıkken damga → perde kapalı; önce damga sonra perde → ikisi açık, uçuş ${Math.round(c5.ucusBas)} ms'de (≥ 900); uçak açılınca perde kapalı; kutlama kartı 2800 ms (kartsız damga 900)`, () => {
    assert.deepEqual(c5.a, { harita: false, damga: true, icerik: true }); assert.ok(c5.kartli, 'kutlama kartı yok'); assert.ok(Math.abs(c5.damgaKapanis - 2800) <= 150, `kart süresi ${c5.damgaKapanis}`);
    assert.deepEqual(c5.b, { harita: true, damga: true, once: true }); assert.equal(c5.ucan300, 0); assert.equal(c5.damga300, true); assert.equal(c5.harita300, true);
    assert.ok(c5.ucusBas >= 900 && c5.ucusBas <= 1150, `uçuş başlangıcı ${c5.ucusBas}`); assert.equal(c5.indi, 255);
    assert.deepEqual(c5.c, { harita: false, gecis: true }); assert.deepEqual(c5.sabit, [900, 1800, 1500, 2800]);
  });

  // ---------- C8 toplu yağış (elle açılan perde: süre sınırı yok; otomatik perdede yağış olmaz, C8b) ----------
  const c8 = await p.evaluate(async () => {
    const o = { enCok: 0, sonSira: null };
    HRT.kayit(Array.from({ length: 20 }, (_, i) => i + 1)); HRT.gorulen(null);
    const s0 = haritaCizimSayaci;
    haritaPerdeAc({ yeni: 21, elle: true });
    o.duran0 = [1, 5, 20, 21].map((n) => HRT.tuvalAlfa(n)); o.sayac0 = HRT.kart().querySelector('.harita-sayac').textContent.trim();
    let ilk = -1, son = -1; const t0 = performance.now(); const gorulen = new Set();
    while (performance.now() - t0 < 3200) {
      const u = HRT.ucanlar();
      if (u.length) { if (ilk < 0) ilk = performance.now() - t0; son = performance.now() - t0; o.enCok = Math.max(o.enCok, u.length); o.sonSira = u[u.length - 1].getAttribute('data-sira'); u.forEach((e) => gorulen.add(e.getAttribute('data-sira'))); }
      else if (ilk >= 0 && performance.now() - t0 - son > 120) break;
      await HRT.bekle(8);
    }
    o.sure = son - ilk; o.farkli = gorulen.size; o.iz = haritaGorulen(); o.acik = HRT.acik();
    o.duran1 = [1, 5, 20, 21].map((n) => HRT.tuvalAlfa(n)); o.dataAcik = HRT.kart() && HRT.kart().getAttribute('data-acik'); o.sayac = haritaCizimSayaci - s0; o.sayac1 = HRT.kart() ? HRT.kart().querySelector('.harita-sayac').textContent.trim() : '(perde kapandı)';
    haritaPerdeTemizle();
    return o;
  });
  sina(`C8 toplu yağış: 20 görülmemiş + yeni parça ${Math.round(c8.sure)} ms'de (≤ 2300); aynı anda en çok ${c8.enCok} uçan (≤ 10); iz 21 sıra; en yeni parça en son iner`, () => {
    assert.deepEqual(c8.duran0, [0, 0, 0, 0], 'yağacak parçalar açılışta tuvalde'); assert.equal(c8.farkli, 21, `uçan farklı parça ${c8.farkli}`);
    assert.ok(c8.sure <= 2300, `süre ${c8.sure}`); assert.ok(c8.enCok <= 10 && c8.enCok >= 2, `aynı anda ${c8.enCok}`);
    assert.equal(c8.sonSira, '21'); assert.deepEqual(c8.iz, Array.from({ length: 21 }, (_, i) => i + 1));
    assert.deepEqual(c8.duran1, [255, 255, 255, 255]); assert.equal(c8.dataAcik, '21'); assert.match(c8.sayac0, /20\/50$/, 'yağış başında sayaç sahip olunan sayıyı göstermeli'); assert.match(c8.sayac1, /21\/50$/); assert.ok(c8.sayac <= 2, `çizim ${c8.sayac}`);
  });

  // ---------- C8b otomatik (süreli) perdede göç: görülmemişler yerinde, yalnız yeni parça uçar ----------
  const c8b = await p.evaluate(async () => {
    const o = { ucan: new Set() };
    HRT.kayit(Array.from({ length: 20 }, (_, i) => i + 1)); HRT.gorulen(null);
    const t0 = performance.now(); haritaPerdeAc({ yeni: 21 });
    o.duran0 = [1, 5, 20, 21].map((n) => HRT.tuvalAlfa(n)); o.iz0 = haritaGorulen().length;
    o.indi = await HRT.bekleKosul(() => { HRT.ucanlar().forEach((e) => o.ucan.add(e.getAttribute('data-sira'))); return HRT.ucanlar().length === 0 && HRT.tuvalAlfa(21) === 255; }, 1500);
    o.ucan = [...o.ucan].join(','); o.iz = haritaGorulen().length; o.acik = HRT.acik(); o.gecen = performance.now() - t0;
    haritaPerdeTemizle(); return o;
  });
  sina(`C8b otomatik perdede göç: 20 görülmemiş parça açılışta yerinde ve görüldü yazılı, yalnız yeni parça (21) uçar, ${Math.round(c8b.indi)} ms'de iner (≤ ${700 + 150})`, () => {
    assert.deepEqual(c8b.duran0, [255, 255, 255, 0]); assert.equal(c8b.iz0, 20); assert.equal(c8b.ucan, '21');
    assert.ok(c8b.indi >= 0 && c8b.indi <= 850, `iniş ${c8b.indi}`); assert.equal(c8b.iz, 21); assert.equal(c8b.acik, true);
  });

  // ---------- C10 çip davranışı ----------
  const c10 = await p.evaluate(async () => {
    const o = {}, cip = document.getElementById('harita-cip');
    HRT.oyun(3, [1, 2]); HRT.hepsiGoruldu(); await HRT.bekle(200);
    const acKapa = async () => { cip.click(); await HRT.bekle(30); const a = HRT.acik(); haritaPerdeTemizle(); if (game.paused && !document.getElementById('screen-pause').classList.contains('active') && !game.devamBekliyor && !document.querySelector('.hikaye-perde.active')) { /* temizle sürdürmeli */ } return a; };
    const lt0 = game.levelTimer;
    cip.click(); await HRT.bekle(40);
    o.acik = HRT.acik(); o.durdu = game.paused; o.elle = HRT.perde().classList.contains('elle'); o.kapat = HRT.kutu('#tur-harita .harita-kapat'); o.perdePe = getComputedStyle(HRT.perde()).pointerEvents;
    await HRT.bekle(400); o.acik400 = HRT.acik();
    await HRT.bekle(2400); o.acik2800 = HRT.acik(); // elle açılan perde süreyle kapanmaz
    const kp = HRT.perde().querySelector('.harita-kapat'); kp.click(); await HRT.bekle(40);
    const tKapat = performance.now(); o.kapali = !HRT.acik(); o.surdu = game.paused === false; await HRT.bekle(300); o.ltFark = game.levelTimer - lt0; o.ltBeklenen = (performance.now() - tKapat) / 1000; // duraklamasız geçen gerçek süre
    // her yere dokununca kapanır
    cip.click(); await HRT.bekle(40); HRT.perde().dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: 5, clientY: 5 })); await HRT.bekle(40); o.heryer = !HRT.acik() && game.paused === false;
    // etkisiz durumlar
    o.etkisiz = {};
    game.gec1 = { aktif: false, asama: 'x' }; o.etkisiz.kutlama = await acKapa(); game.gec1 = null;
    game.levelTransitioning = true; o.etkisiz.gecis = await acKapa(); game.levelTransitioning = false;
    game._turGeciste = true; o.etkisiz.turGecis = await acKapa(); game._turGeciste = false;
    pauseGame(); o.etkisiz.duraklat = await acKapa(); resumeGame();
    hikayeSahneGoster([{ k: 'anlatici', m: 'Deneme.' }], {}); o.etkisiz.sahne = await acKapa(); o.sahneDuruyor = !!document.querySelector('#hikaye-sahne.active'); hikayeSahneKapat();
    hikayeBilmeceAc(1); o.etkisiz.bilmece = await acKapa(); o.bilmeceDuruyor = !!document.querySelector('#hikaye-bilmece.active'); hikayeBilmeceKapat(false);
    game.devamBekliyor = true; game.paused = true; document.getElementById('screen-tur-devam').classList.add('active'); o.etkisiz.devam = await acKapa(); document.getElementById('screen-tur-devam').classList.remove('active'); game.devamBekliyor = false; game.paused = false;
    o.sonDurum = game.paused;
    // çevrimiçi: durmaz
    online.mode = 'host'; cip.click(); await HRT.bekle(40); o.host = { acik: HRT.acik(), durdu: game.paused }; haritaPerdeKapat(); online.mode = null;
    return o;
  });
  sina(`C10 çip davranışı: tek kişilikte açınca durur, kapatınca sürer (2,8 sn duraklı perdeden sonra levelTimer farkı ${c10.ltFark.toFixed(3)} sn, duraklamasız geçen ${c10.ltBeklenen.toFixed(3)} sn; fazlası ≤ 0,1 sn); etkisiz durumlar; kurucuda durmaz`, () => {
    assert.equal(c10.acik, true); assert.equal(c10.durdu, true); assert.equal(c10.elle, true); assert.equal(c10.perdePe, 'auto'); assert.equal(c10.acik400, true); assert.equal(c10.acik2800, true);
    assert.equal(c10.kapali, true); assert.equal(c10.surdu, true); assert.ok(c10.ltFark >= 0 && c10.ltFark - c10.ltBeklenen <= 0.1, `levelTimer farkı ${c10.ltFark}, beklenen ${c10.ltBeklenen}`); assert.equal(c10.heryer, true);
    assert.deepEqual(c10.etkisiz, { kutlama: false, gecis: false, turGecis: false, duraklat: false, sahne: false, bilmece: false, devam: false });
    assert.equal(c10.sahneDuruyor, true); assert.equal(c10.bilmeceDuruyor, true); assert.equal(c10.sonDurum, false);
    assert.deepEqual(c10.host, { acik: true, durdu: false });
  });
  sina('C14b ✕ düğmesi ≥ 44 × 44 px', () => { assert.ok(c10.kapat && c10.kapat.w >= 44 && c10.kapat.h >= 44, JSON.stringify(c10.kapat)); });

  // ---------- C11 zorla kapanış ----------
  const c11 = await p.evaluate(async () => {
    const o = {}, cip = document.getElementById('harita-cip');
    const durum = () => ({ acik: HRT.acik(), tuval: Array.from(document.querySelectorAll('#tur-harita canvas')).filter((c) => c.width > 0).length, elle: HRT.perde().classList.contains('elle') });
    HRT.oyun(3, [1, 2]); HRT.hepsiGoruldu(); await HRT.bekle(150); cip.click(); await HRT.bekle(40); o.acildi1 = HRT.acik() && game.paused;
    quitToMenu(); o.menu = durum();
    HRT.oyun(3, [1, 2]); await HRT.bekle(150); cip.click(); await HRT.bekle(40); o.acildi2 = HRT.acik() && game.paused;
    HRT.oyun(4, [1, 2, 3]); o.yeni = durum(); o.yeniPaused = game.paused; await HRT.bekle(300); o.yeniSurer = game.levelTimer > 0;
    cip.click(); await HRT.bekle(40); o.acildi3 = HRT.acik() && game.paused;
    oyunSonu(false, false, true); o.son = durum();
    let acildi = false; const t0 = performance.now(); while (performance.now() - t0 < 3000) { if (HRT.acik()) acildi = true; await HRT.bekle(50); } o.yenidenAcildi = acildi;
    document.getElementById('screen-gameover').classList.remove('active');
    return o;
  });
  sina('C11 zorla kapanış: elle açık (duraklı) perdeyle quitToMenu / startGame / oyunSonu → perde kapalı, tuval yok, yeni oyun sürüyor, 3 sn içinde yeniden açılmaz', () => {
    assert.equal(c11.acildi1, true); assert.equal(c11.acildi2, true); assert.equal(c11.acildi3, true);
    for (const a of ['menu', 'yeni', 'son']) assert.deepEqual(c11[a], { acik: false, tuval: 0, elle: false }, a);
    assert.equal(c11.yeniPaused, false); assert.equal(c11.yeniSurer, true); assert.equal(c11.yenidenAcildi, false);
  });

  // ---------- C12 sızıntı ----------
  const c12 = await p.evaluate(async () => {
    const o = { tuvalEnCok: 0 };
    HRT.kayit([1, 2, 3, 4, 5]); HRT.hepsiGoruldu(); HRT.defterAc(); await HRT.bekle(100);
    for (let i = 0; i < 20; i++) { haritaPerdeAc({ yeni: i % 2 ? 6 : undefined }); await HRT.bekle(i % 5 === 0 ? 120 : 20); o.tuvalEnCok = Math.max(o.tuvalEnCok, document.querySelectorAll('canvas.harita-tuval').length); haritaPerdeKapat(); }
    o.tuvalSon = document.querySelectorAll('canvas.harita-tuval').length; o.perdeTuval = document.querySelectorAll('#tur-harita canvas').length;
    const s = haritaCizimSayaci; await HRT.bekle(1000); o.sayacFark = haritaCizimSayaci - s; o.ucan = HRT.ucanlar().length; o.acik = HRT.acik();
    return o;
  });
  sina(`C12 sızıntı: 20 aç-kapa → canvas.harita-tuval en çok ${c12.tuvalEnCok} (≤ 2); kapalıyken 1 sn çizim yok; uçan öğe 0`, () => {
    assert.ok(c12.tuvalEnCok <= 2); assert.ok(c12.tuvalSon <= 1); assert.equal(c12.perdeTuval, 0); assert.equal(c12.sayacFark, 0); assert.equal(c12.ucan, 0); assert.equal(c12.acik, false);
  });

  // ---------- C14 kontrast ve sayaç yönü ----------
  const c14 = await p.evaluate(async () => {
    HRT.kayit(Array.from({ length: 12 }, (_, i) => i + 1)); HRT.hepsiGoruldu(); haritaPerdeAc({});
    const s = HRT.kart().querySelector('.harita-sayac'), cs = getComputedStyle(s);
    const o = { renk: cs.color, zemin: cs.backgroundColor, metin: s.textContent, bidi: cs.unicodeBidi, ikon: !!s.querySelector('img.harita-sayac-ikon') || /🗺️/.test(s.textContent), kutu: HRT.kutu(s), kart: HRT.kutu(HRT.kart()) };
    haritaPerdeKapat(); return o;
  });
  const lum = (c) => { const m = c.match(/[\d.]+/g).map(Number); const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return { L: 0.2126 * f(m[0]) + 0.7152 * f(m[1]) + 0.0722 * f(m[2]), a: m[3] === undefined ? 1 : m[3] }; };
  sina('C14c sayaç: kontrast ≥ 4,5:1, "12/50" yönünde, unicode-bidi isolate', () => {
    const a = lum(c14.renk), z = lum(c14.zemin); assert.ok(z.a >= 0.85, `sayaç zemini saydam (${c14.zemin})`);
    const k = (Math.max(a.L, z.L) + 0.05) / (Math.min(a.L, z.L) + 0.05); assert.ok(k >= 4.5, `kontrast ${k.toFixed(2)}`);
    assert.match(c14.metin, /12\/50/); assert.match(c14.bidi, /isolate/); assert.equal(c14.ikon, true);
  });
  await p.close();

  // ---------- C9 çip yerleşimi (390 tr, 340 ar, tablet; takım listesi doluyken de) ----------
  for (const [gen, yuk, dil] of GORUNUMLER.slice(0, 3)) {
    const q = await sayfaAc(gen, yuk, { dil, dpr: EKRAN ? 2 : 1 });
    await yardimciKur2(q);
    const olc = async (takim) => q.evaluate(async (takim) => {
      const cip = document.getElementById('harita-cip'), tk = document.getElementById('takim');
      if (takim) tk.innerHTML = ['👑 Defne', 'Kıvanç', 'Ali'].map((a) => `<div class="takim-oyuncu"><bdi>${a}</bdi> <span>❤️❤️❤️</span></div>`).join(''); else tk.innerHTML = '';
      showToast(t('🗺️ Harita parçası! {n}/{toplam}', { n: 12, toplam: 50 })); await HRT.bekle(350);
      const c = HRT.kutu(cip), son = getComputedStyle(cip, '::after');
      const o = { cip: c, sayi: cip.querySelector('.harita-cip-sayi').textContent, etiket: cip.getAttribute('aria-label'), pe: getComputedStyle(cip).pointerEvents, kesisim: {} };
      // dokunma alanı: öğe + ::after (mutlak konumlu, öğeye göre)
      const aw = parseFloat(son.width) || 0, ah = parseFloat(son.height) || 0;
      o.dokunma = { w: Math.max(c.w, aw), h: Math.max(c.h, ah) };
      for (const s of ['#yolculuk-hud', '.pause-btn', '#takim', '#power-bar', '.hud-left', '#toast', '.coin', '.score']) { const k = HRT.kutu(s); o.kesisim[s] = k && k.gorunur ? HRT.kesisim(c, k) : 0; }
      // dokunma alanının ortasından dokunuş çipe gider; duraklat düğmesinin ortası çipe gitmez
      const e = document.elementFromPoint(c.x + c.w / 2, c.y + c.h / 2); o.vurus = e === cip || cip.contains(e);
      const pb = HRT.kutu('.pause-btn'), e2 = document.elementFromPoint(pb.x + pb.w / 2, pb.y + pb.h / 2); o.duraklatVurus = !(e2 === cip || cip.contains(e2));
      o.tasma = document.documentElement.scrollWidth - document.documentElement.clientWidth;
      o.tuval = HRT.kutu(cip.querySelector('canvas'));
      return o;
    }, takim);
    await q.evaluate(async () => { HRT.oyun(13, Array.from({ length: 12 }, (_, i) => i + 1)); HRT.hepsiGoruldu(); await HRT.bekle(400); });
    const r1 = await olc(false);
    if (EKRAN) await q.screenshot({ path: path.join(EKRAN, `G7-cip-${gen}-${dil}.png`), clip: { x: 0, y: 0, width: gen, height: 240 } });
    const r2 = await olc(true);
    if (EKRAN) await q.screenshot({ path: path.join(EKRAN, `G7-cip-${gen}-${dil}-takim.png`), clip: { x: 0, y: 0, width: gen, height: 240 } });
    const klasik = await q.evaluate(async () => { quitToMenu(); startGame(); await HRT.bekle(100); const d = getComputedStyle(document.getElementById('harita-cip')).display; quitToMenu(); return d; });
    for (const [ad, r] of [['', r1], [' (takım listesi dolu)', r2]]) {
      sina(`C9 çip yerleşimi ${gen} ${dil}${ad}: ${r.cip.w.toFixed(0)} × ${r.cip.h.toFixed(0)} px, dokunma ${r.dokunma.w.toFixed(0)} × ${r.dokunma.h.toFixed(0)}, sayı ${r.sayi}; HUD öğeleriyle kesişim 0`, () => {
        assert.equal(r.cip.gorunur, true); assert.ok(r.cip.w <= 62.5, `en ${r.cip.w}`); assert.ok(r.cip.h >= 30 && r.cip.h <= 36, `yükseklik ${r.cip.h}`);
        assert.ok(r.dokunma.w >= 44 && r.dokunma.h >= 44, JSON.stringify(r.dokunma)); assert.equal(r.pe, 'auto'); assert.equal(r.vurus, true); assert.equal(r.duraklatVurus, true);
        for (const [s, a] of Object.entries(r.kesisim)) assert.equal(a, 0, `${s} ile kesişim ${a}`);
        assert.equal(r.sayi, '12'); assert.equal(r.tasma, 0); assert.ok(r.tuval.w >= 22 && r.tuval.w <= 30 && r.tuval.h >= 15 && r.tuval.h <= 21, JSON.stringify(r.tuval)); // HUD küçültmesi (92fca67): dar ekranda 24 × 16
      });
    }
    sina(`C9 klasik oyunda çip gizli (${gen} ${dil})`, () => { assert.equal(klasik, 'none'); });
    await q.close();
  }

  // ---------- C7 az hareket ----------
  const pa = await sayfaAc(390, 740, { az: true, dpr: EKRAN ? 2 : 1 });
  await yardimciKur2(pa);
  const c7 = await pa.evaluate(async () => {
    const o = { ucan: 0, sars: false };
    HRT.kayit([1, 2]); HRT.hepsiGoruldu();
    o.az = animAzHareket();
    const t0 = performance.now(); haritaPerdeAc({ yeni: 3 });
    o.yerinde = await HRT.bekleKosul(() => { o.ucan = Math.max(o.ucan, HRT.ucanlar().length); return HRT.tuvalAlfa(3) === 255; }, 600);
    const pr = document.querySelector('#tur-harita .harita-parilti'); o.parilti = !!pr; const src0 = pr ? pr.getAttribute('src') : '';
    const t1 = performance.now(); while (performance.now() - t1 < 500) { o.ucan = Math.max(o.ucan, HRT.ucanlar().length); if (HRT.kart() && (HRT.kart().classList.contains('sars') || HRT.perde().classList.contains('sars'))) o.sars = true; await HRT.bekle(16); }
    const pr2 = document.querySelector('#tur-harita .harita-parilti'); o.srcSabit = !pr2 || pr2.getAttribute('src') === src0;
    o.acikVeri = HRT.kart() && HRT.kart().getAttribute('data-acik');
    haritaPerdeTemizle();
    // yağış tek adım (yağış yalnız elle açılan perdede ve defterde olur)
    HRT.kayit(Array.from({ length: 20 }, (_, i) => i + 1)); HRT.gorulen(null); let u2 = 0;
    haritaPerdeAc({ elle: true });
    o.yagis = await HRT.bekleKosul(() => { u2 = Math.max(u2, HRT.ucanlar().length); return [1, 7, 13, 20].every((n) => HRT.tuvalAlfa(n) === 255); }, 800);
    o.ucanYagis = u2; await HRT.bekle(120); o.iz = haritaGorulen().length;
    return o;
  });
  if (EKRAN) { await pa.evaluate(async () => { haritaPerdeTemizle(); HRT.kayit(Array.from({ length: 9 }, (_, i) => i + 1)); HRT.hepsiGoruldu(); haritaPerdeAc({ yeni: 10 }); await HRT.bekle(20); }); await pa.screenshot({ path: path.join(EKRAN, 'G9-az-hareket-acilis.png') }); await pa.waitForTimeout(300); await pa.screenshot({ path: path.join(EKRAN, 'G9-az-hareket-300ms.png') }); }
  sina(`C7 az hareket: uçan öğe yok, parça ${Math.round(c7.yerinde)} ms'de yerinde (≤ 250), sarsıntı yok, A03 karesi sabit, yağış tek adım (${Math.round(c7.yagis)} ms)`, () => {
    assert.equal(c7.az, true); assert.equal(c7.ucan, 0); assert.ok(c7.yerinde >= 0 && c7.yerinde <= 250, `yerinde ${c7.yerinde}`); assert.equal(c7.sars, false); assert.equal(c7.srcSabit, true); assert.equal(c7.acikVeri, '3');
    assert.equal(c7.ucanYagis, 0); assert.ok(c7.yagis >= 0 && c7.yagis <= 250, `yağış ${c7.yagis}`); assert.equal(c7.iz, 20);
  });
  await pa.close();

  // ---------- C13 çeviri ----------
  const TURKCE = /[ğışĞİŞ]/;
  const cev = {};
  for (const dil of ['tr', 'en', 'es', 'zh', 'hi', 'ar']) {
    const q = await sayfaAc(390, 740, { dil });
    await yardimciKur2(q);
    cev[dil] = await q.evaluate(async () => { HRT.oyun(3, [1, 2]); await HRT.bekle(150); const o = { etiket: document.getElementById('harita-cip').getAttribute('aria-label'), parca: t('🗺️ Harita parçası! {n}/{toplam}', { n: 3, toplam: 50 }), tamam: t('🗺️ Dostluk Haritası tamamlandı!') }; quitToMenu(); return o; });
    await q.close();
  }
  sina('C13 çeviri: 6 dilde çip etiketi ve iki bildirim çevrilmiş, Türkçeye özgü harf yok, {n}/{toplam} dolu', () => {
    assert.equal(cev.tr.etiket, 'Dostluk Haritası'); assert.equal(cev.tr.parca, '🗺️ Harita parçası! 3/50');
    for (const dil of ['en', 'es', 'zh', 'hi', 'ar']) {
      const c = cev[dil];
      for (const a of ['etiket', 'parca', 'tamam']) { assert.ok(c[a] && c[a] !== cev.tr[a], `${dil} ${a} çevrilmemiş: ${c[a]}`); assert.ok(!TURKCE.test(c[a]), `${dil} ${a}: ${c[a]}`); }
      assert.ok(c.parca.includes('3/50') || (c.parca.includes('3') && c.parca.includes('50')), `${dil}: ${c.parca}`); assert.ok(!/[{}]/.test(c.parca)); assert.ok(c.parca.includes('🗺️') && c.tamam.includes('🗺️'), `${dil} emoji`);
    }
  });
  sina('C13 anahtarlar.mjs: harita.js taranıyor, 3 yeni anahtar listede ve 5 sözlükte var', () => {
    const cikti = JSON.parse(String(spawnSync(process.execPath, [path.join(KOK, 'araclar', 'anahtarlar.mjs')], { encoding: 'utf8' }).stdout));
    for (const a of ['🗺️ Harita parçası! {n}/{toplam}', '🗺️ Dostluk Haritası tamamlandı!', 'Dostluk Haritası']) {
      assert.ok(cikti.includes(a), `anahtarlar.mjs çıktısında yok: ${a}`);
      for (const dil of ['en', 'es', 'zh', 'hi', 'ar']) { const s = fs.readFileSync(path.join(WWW, 'i18n', `${dil}.js`), 'utf8'); assert.ok(s.includes(JSON.stringify(a) + ':'), `${dil}.js: ${a}`); assert.ok(!/\\u0[0-9a-f]{3}/i.test(s.split('\n').filter((l) => l.includes('Harita')).join('\n')), `${dil}.js \\u kaçışı`); }
    }
  });

  // ---------- Görsel kanıt: G3 film şeridi, G10 yağış ortası, G11 fener ----------
  if (EKRAN) {
    const g = await sayfaAc(390, 740, { dpr: 2 });
    await yardimciKur2(g);
    // sanal saat: zamanlayıcılar clock.runFor ile, WAAPI animasyonları currentTime ile aynı ana getirilir (kare kare, gerçek süreden bağımsız)
    await g.clock.install(); await g.clock.pauseAt(Date.now() + 1000);
    await g.evaluate(() => { HRT.kayit(Array.from({ length: 11 }, (_, i) => i + 1)); HRT.hepsiGoruldu(); haritaPerdeAc({ yeni: 12 }); document.getAnimations().forEach((a) => a.pause()); });
    const kutu = await g.evaluate(() => { const k = HRT.kutu(HRT.kart()); return { x: 0, y: Math.max(0, k.y - 150), width: innerWidth, height: k.h + 230 }; });
    for (let k = 0; k <= 10; k++) {
      if (k) await g.clock.runFor(80);
      await g.evaluate((ms) => { document.getAnimations().forEach((a) => { a.pause(); try { a.currentTime = Math.min(ms, 699); } catch (_) {} }); }, k * 80);
      await g.screenshot({ path: path.join(EKRAN, `G3-ucus-${String(k * 80).padStart(3, '0')}ms.png`), clip: kutu });
    }
    await g.clock.runFor(400); await g.screenshot({ path: path.join(EKRAN, 'G3-ucus-son.png'), clip: kutu });
    await g.clock.resume();
    await g.evaluate(() => { haritaPerdeTemizle(); HRT.kayit(Array.from({ length: 20 }, (_, i) => i + 1)); HRT.gorulen(null); haritaPerdeAc({ elle: true }); });
    await g.waitForTimeout(650); await g.screenshot({ path: path.join(EKRAN, 'G10-goc-yagisi-ortasi.png') });
    await g.evaluate(async () => { haritaPerdeTemizle(); HRT.kayit(Array.from({ length: 51 }, (_, i) => i + 1), { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1, 7: 1, 8: 1, 9: 1, 10: 1 }); HRT.hepsiGoruldu(); haritaPerdeAc({ yeni: 51 }); await HRT.bekle(450); });
    await g.screenshot({ path: path.join(EKRAN, 'G11-fener-tam-harita.png') });
    await g.close();
  }
}

// Sayfa içi yardımcılar: oyun akışı
async function yardimciKur3(p) {
  await yardimciKur2(p);
  await p.evaluate(() => {
    Object.assign(HRT, {
      perdeSayaci: 0, toastlar: [],
      izle() { // perde açılışlarını ve bildirimleri sayar (bir kez kurulur)
        if (this._izleniyor) return; this._izleniyor = true;
        const _ht = window.haritaTopla; window.haritaTopla = function () { HRT.toplamaZamani = performance.now(); return _ht.apply(this, arguments); };
        const pr = this.perde(); let acikti = pr.classList.contains('active');
        new MutationObserver(() => { const a = pr.classList.contains('active'); if (a && !acikti) { this.perdeSayaci++; this.perdeZamani = performance.now(); } if (!a && acikti) this.perdeKapanis = performance.now(); acikti = a; }).observe(pr, { attributes: true, attributeFilter: ['class'] });
        const _t = window.showToast; window.showToast = (m) => { this.toastlar.push(String(m)); const r = _t(m); if (/Harita parçası/.test(String(m))) this.toastDom = document.getElementById('toast').textContent; return r; }; // ekrandaki metin hemen alınır: oyunun sonraki bildirimi (bot tanıtımı gibi) üstüne yazabilir
      },
      // oyuncunun yanına boss koyar (öldürmez); sabit durur
      boss(dx, dy) { const g = { x: game.player.x + (dx == null ? 150 : dx), y: game.player.y + (dy || 0), r: 44, speed: 0, hp: 1, maxHp: 1, size: 60, isBoss: true, nextSound: 1e12 }; game.ghosts.push(g); return g; },
      bekci() { const g = { x: Math.min(game.worldW - 80, game.player.x + 900), y: game.player.y, r: 22, speed: 0, hp: 1e9, maxHp: 1e9, size: 40, nextSound: 1e12, bekci: true }; game.ghosts.push(g); return g; },
      bossOldur(dx, dy) { const g = this.boss(dx, dy); killGhost(g, game.ghosts.indexOf(g)); return { x: g.x, y: g.y }; },
      temizle() { game.ghosts = []; game.spawnTimer = 1e9; },
      async kare(n) { for (let i = 0; i < (n || 2); i++) await new Promise((r) => requestAnimationFrame(r)); },
      async bolumBitsin(seviye, sure) { return this.bekleKosul(() => game.level === seviye && !game.levelTransitioning && !game.gec1 && !game._turGeciste, sure || 9000); },
      sahipSayisi() { return haritaDurum().acik; },
      cipSayi() { return document.querySelector('#harita-cip .harita-cip-sayi').textContent; },
      bos(lvl, ek) { return Object.assign({ lvl, g: [], e: [], p: [], bd: 0, bt: 0, lt: 0 }, ek || {}); },
      // SND3 (0e1c64d, bilerek): yolculuk haritasında boss ölünce 3 sandık düşer ve bölüm SANDIK.bossAnSure'lik (1,8 sn) "ganimet
      // anı"ndan sonra biter (game.js › update, game.bossGanimetBitis); kutlama (game.gec1) da harita perdesi de o kadar gecikir.
      // HRT1 bu sınamaları SND3'ten önceki tabanda (5e72942) yazdı: boss ölümünden sayılan 1-2 sn'lik pencereler ganimet anında
      // bitiyordu (D4 1 sn'lik beklemenin sonundan saydı, D9/D10 uçan parçayı hiç görmedi). Süreler artık kutlamanın başından sayılır.
      async kutlamaBekle() { return this.bekleKosul(() => !!game.gec1, 1000 + (typeof SANDIK === 'object' ? SANDIK.bossAnSure * 1000 : 0)); },
    });
    HRT.izle();
  });
}

async function bolumD() {
  let p = await sayfaAc(390, 740, { dpr: EKRAN ? 2 : 1 });
  await yardimciKur3(p);

  // ---------- D1 boss düşürür, D2 toplama, D18 hatıra ----------
  const d1 = await p.evaluate(async () => {
    const o = {};
    HRT.oyun(3, []); await HRT.kare(3);
    o.yeni = game.haritaYeni; o.basta = game.haritaParca; o.cip0 = HRT.cipSayi();
    HRT.bekci();
    const olum = HRT.bossOldur(150, 0); await HRT.kare(2);
    const h = game.haritaParca;
    o.var = !!h; if (h) { o.uzak = Math.hypot(h.x - olum.x, h.y - olum.y); o.bosta = hikayeYerBosta(h.x, h.y); o.tur = h.tur; o.sira = h.sira; }
    o.pickup = game.pickups.some((q) => /harita|parca|isik/i.test(String(q.kind))); o.pickupSayi = game.pickups.length;
    o.bd = game.bossDefeated;
    return o;
  });
  sina(`D1 boss düşürür: nesne boss'un öldüğü yere ${d1.uzak == null ? '?' : d1.uzak.toFixed(0)} px (≤ 120), boş yerde, game.pickups'ta yok`, () => {
    assert.equal(d1.yeni, true); assert.equal(d1.basta, null); assert.equal(d1.cip0, '00'); assert.equal(d1.bd, true);
    assert.equal(d1.var, true); assert.ok(d1.uzak <= 120, `uzaklık ${d1.uzak}`); assert.equal(d1.bosta, true); assert.equal(d1.tur, 'parca'); assert.equal(d1.sira, 3);
    assert.equal(d1.pickup, false); assert.ok(d1.pickupSayi >= 6, 'boss ganimeti düşmedi');
  });
  if (EKRAN) { await p.waitForTimeout(500); await p.screenshot({ path: path.join(EKRAN, 'G6-dunyada-parca-ve-ganimet.png') }); }
  const d2 = await p.evaluate(async () => {
    const o = {}, cip = document.getElementById('harita-cip');
    // önce hatıra (D18): parça yerde dururken hatıra ayrı toplanır
    const hk = game.hatira ? game.hatira.kod : null; o.hatiraVar = !!game.hatira;
    if (game.hatira) { const e0 = new Set(animEfektleri); /* dizi boyu işaret olamaz: süresi biten eski efektler diziden çıkınca yeni efektin sırası kayar */ game.player.x = game.hatira.x; game.player.y = game.hatira.y; await HRT.bekleKosul(() => !game.hatira, 1500); o.hatiraToast = HRT.toastlar[HRT.toastlar.length - 1]; o.hatiraKayit = !!hikayeKayit().hatiralar[hk]; o.hatiraEfekt = animEfektleri.some((e) => !e0.has(e) && e.ad === 'hikaye-parilti'); o.parcaDuruyor = !!game.haritaParca; o.hatiraBitti = game.hatira === null; }
    const h = game.haritaParca, e1 = new Set(animEfektleri), t0 = HRT.toastlar.length, ps0 = HRT.perdeSayaci;
    game.player.x = h.x; game.player.y = h.y; let zipla = false; cip.addEventListener('animationstart', () => { zipla = true; }, { once: true });
    const s = await HRT.bekleKosul(() => { if (cip.classList.contains('zipla')) zipla = true; return !game.haritaParca; }, 800);
    for (let i = 0; i < 6; i++) { if (cip.classList.contains('zipla')) zipla = true; await HRT.bekle(16); }
    o.toplandi = s >= 0; o.zipla = zipla; o.toast = HRT.toastlar.slice(t0).join(' | '); o.toastEl = HRT.toastDom || ''; o.efekt = animEfektleri.some((e) => !e1.has(e) && e.ad === 'hikaye-parilti');
    o.cip = HRT.cipSayi(); o.toplandiBayrak = game.haritaToplandi; o.sahip = HRT.sahipSayisi();
    await HRT.bekle(1000); o.perde = HRT.perdeSayaci - ps0; o.acik = HRT.acik(); o.ziplaBitti = !cip.classList.contains('zipla');
    o.anahtarlar = Object.keys(save.dunyaTuru).join(',');
    return o;
  });
  sina('D2 toplama: bildirim "1/50", çip zıplar ve 01 olur, nesne yok olur; 1 sn içinde perde açılmaz; damga basılmadan sahiplik değişmez', () => {
    assert.equal(d2.toplandi, true, 'toplanmadı'); assert.match(d2.toast, /1\/50/); assert.match(d2.toast, /🗺️/); assert.match(d2.toastEl, /1\/50/); assert.equal(d2.zipla, true, 'çip zıplamadı'); assert.equal(d2.ziplaBitti, true, 'zıplama sınıfı kalktı değil');
    assert.equal(d2.cip, '01'); assert.equal(d2.toplandiBayrak, true, 'haritaToplandi'); assert.equal(d2.sahip, 0); assert.equal(d2.efekt, true, 'A03 efekti yok'); assert.equal(d2.perde, 0); assert.equal(d2.acik, false, 'perde açık');
  });
  sina('D18 hatıra bozulmadı: aynı bölümde hatıra ve parça ayrı toplanır; hatıra bildirimi, kaydı ve A03 efekti aynı', () => {
    assert.equal(d2.hatiraVar, true); assert.match(d2.hatiraToast, /^🎁 Hatıra: /); assert.equal(d2.hatiraKayit, true); assert.equal(d2.hatiraEfekt, true); assert.equal(d2.parcaDuruyor, true); assert.equal(d2.hatiraBitti, true);
  });

  // ---------- D3 bölüm temizlenince görünür ----------
  const d3p = p.evaluate(async () => {
    const o = {}; const ps0 = HRT.perdeSayaci;
    HRT.temizle();
    await HRT.kutlamaBekle(); const t0 = performance.now(); o.kutlama = game.gec1 && game.gec1.asama;
    await HRT.bekleKosul(() => HRT.acik(), 1500); o.perdeAcilis = HRT.perdeZamani - game.gec1.bas; const bas = game.gec1.bas;
    await HRT.bekleKosul(() => HRT.ucanlar().length > 0, 300); const u = HRT.ucanlar()[0]; o.ucanSira = u ? u.getAttribute('data-sira') : null; o.ucanParca = u ? HARITA_VERI.sira[Number(o.ucanSira) - 1] : null;
    o.banner = document.getElementById('gec1-banner').classList.contains('show'); o.kartKutu = HRT.kutu(HRT.kart()); o.bannerKutu = HRT.kutu('#gec1-banner'); o.toastKutu = HRT.kutu('#toast');
    o.damga = await HRT.bekleKosul(() => document.getElementById('tur-damga').classList.contains('active'), 3500); o.damgaAni = performance.now() - bas;
    o.perdeDamgada = HRT.acik(); o.perdeSuresi = HRT.perdeKapanis - HRT.perdeZamani; o.sahip3 = haritaDurum().parcalar[2].sahip; o.sahip = HRT.sahipSayisi(); o.perde = HRT.perdeSayaci - ps0; o.cip = HRT.cipSayi();
    return o;
  });
  if (EKRAN) { await p.waitForFunction(() => HRT.acik() && HRT.ucanlar().length === 0 && HRT.tuvalAlfa(3) === 255, null, { timeout: 4000 }).catch(() => {}); await p.screenshot({ path: path.join(EKRAN, 'G4-kutlama-ani-perde.png') }); }
  const d3 = await d3p;
  sina(`D3 bölüm temizlenince görünür: perde ${Math.round(d3.perdeAcilis)} ms'de (250–600), uçan parça sıra 3 = sira[2]; damga (${Math.round(d3.damgaAni)} ms) açılınca perde kapalı; perde ${Math.round(d3.perdeSuresi)} ms göründü; sonra sıra 3 sahip`, () => {
    assert.equal(d3.kutlama, 'kutlama'); assert.ok(d3.perdeAcilis >= 249 && d3.perdeAcilis <= 600, `perde açılışı ${d3.perdeAcilis}`); // 250 ms; performance.now 0,1 ms yuvarlaması için 1 ms pay
    assert.equal(d3.ucanSira, '3'); assert.equal(d3.ucanParca, 5);
    assert.ok(d3.damga >= 0, 'damga açılmadı'); assert.equal(d3.perdeDamgada, false); assert.equal(d3.sahip3, true); assert.equal(d3.sahip, 1); assert.equal(d3.perde, 1); assert.equal(d3.cip, '01');
    assert.ok(d3.perdeSuresi >= 1500 && d3.perdeSuresi <= 2100, `perde süresi ${d3.perdeSuresi} (≈ 1,9 sn)`);
    assert.equal(HRT_kesisim(d3.kartKutu, d3.bannerKutu), 0, 'kart kutlama şeridini örtüyor');
  });
  const d3b = await p.evaluate(async () => { const s = await HRT.bolumBitsin(4, 9000); return { s, level: game.level, yeni: game.haritaYeni, parca: game.haritaParca, toplandi: game.haritaToplandi, acik: HRT.acik(), anahtarlar: Object.keys(save.dunyaTuru).join(','), kayit: /harita/i.test(JSON.stringify(save)) }; });
  sina('D19a yeni bölüm başında perde açılmaz, durum sıfırlanır (haritaYeni true, nesne yok); B2 kayıt şeması akıştan sonra aynı', () => {
    assert.ok(d3b.s >= 0, 'sıradaki bölüme geçilmedi'); assert.equal(d3b.level, 4); assert.equal(d3b.yeni, true); assert.equal(d3b.parca, null); assert.equal(d3b.toplandi, false); assert.equal(d3b.acik, false);
    assert.equal(d3b.anahtarlar, 'acik,damgalar,bitti,hatiralar,bilmeceler,sahneler,katilanlar,gezgin,rozet'); assert.equal(d3b.kayit, false);
  });

  // ---------- D5 kaçırılamaz + D6 bölüm başına tam 1 parça (ülke 4 → 6 art arda; 3. ülke yukarıda) ----------
  const d6 = await p.evaluate(async () => {
    const o = { adimlar: [] };
    for (const ulke of [4, 5, 6]) {
      const a = { ulke, sahip0: HRT.sahipSayisi(), perde0: HRT.perdeSayaci, nesne: 0 };
      HRT.bekci(); HRT.bossOldur(140, 0); await HRT.kare(2);
      const ilk = game.haritaParca; if (ilk) a.nesne++;
      if (ulke === 4) { // çift tetikleme: 30 ms sonra ikinci boss ölümü
        await HRT.bekle(30); HRT.bossOldur(-140, 0); await HRT.kare(2); a.ayniNesne = game.haritaParca === ilk; a.nesneKonum = game.haritaParca && Math.round(game.haritaParca.x) === Math.round(ilk.x);
      }
      if (ulke === 5) { game.player.x = ilk.x; game.player.y = ilk.y; await HRT.bekleKosul(() => !game.haritaParca, 600); HRT.bossOldur(140, 0); await HRT.kare(2); a.toplandiktanSonra = game.haritaParca; }
      const t0 = performance.now(); HRT.temizle();
      await HRT.kutlamaBekle(); const tk = performance.now();
      if (ulke !== 5) { await HRT.bekleKosul(() => !game.haritaParca && game.haritaToplandi, 1200); a.gelis = game.haritaToplandi ? HRT.toplamaZamani - game.gec1.bas : -1; a.perdeSonra = await HRT.bekleKosul(() => HRT.acik(), 800); }
      let nesneSay = new Set(); const izle = setInterval(() => { if (game.haritaParca) nesneSay.add(game.haritaParca); }, 30);
      a.gecti = await HRT.bolumBitsin(ulke + 1, 9000); clearInterval(izle);
      a.sonradanNesne = nesneSay.size; a.sahip1 = HRT.sahipSayisi(); a.perde = HRT.perdeSayaci - a.perde0; a.sahipSira = haritaDurum().parcalar[ulke - 1].sahip;
      o.adimlar.push(a);
    }
    o.iz = haritaGorulen();
    return o;
  });
  sina(`D5 kaçırılamaz: dokunulmayan nesne bölüm temizlenince ${d6.adimlar.map((a) => a.gelis == null ? '—' : Math.round(a.gelis)).join(' / ')} ms'de oyuncuya gelir (≤ 400), sonra perde açılır`, () => {
    for (const a of d6.adimlar.filter((x) => x.ulke !== 5)) { assert.ok(a.gelis >= 0 && a.gelis <= 400, `ülke ${a.ulke}: geliş ${a.gelis}`); assert.ok(a.perdeSonra >= 0, `ülke ${a.ulke}: perde açılmadı`); }
  });
  sina('D6 bölüm başına tam 1 parça: ülke 4 → 6 her birinde tam 1 nesne, tam 1 perde, sahip + 1; çift boss ölümünde ikinci nesne yok', () => {
    for (const a of d6.adimlar) { assert.ok(a.gecti >= 0, `ülke ${a.ulke} bitmedi`); assert.equal(a.nesne, 1, `ülke ${a.ulke} nesne`); assert.equal(a.perde, 1, `ülke ${a.ulke} perde ${a.perde}`); assert.equal(a.sahip1 - a.sahip0, 1, `ülke ${a.ulke} sahip`); assert.equal(a.sahipSira, true); }
    assert.equal(d6.adimlar[0].ayniNesne, true); assert.equal(d6.adimlar[1].toplandiktanSonra, null);
    assert.deepEqual(d6.iz.filter((n) => n >= 3 && n <= 6), [3, 4, 5, 6]);
  });

  // ---------- D7 yeniden oynama, D8 ölüm, D11 klasik ----------
  const d7 = await p.evaluate(async () => {
    const o = {};
    HRT.oyun(2, [1, 2, 3]); HRT.hepsiGoruldu(); await HRT.kare(3); const ps0 = HRT.perdeSayaci, t0 = HRT.toastlar.length;
    o.yeni = game.haritaYeni; o.cip0 = HRT.cipSayi(); HRT.bekci(); HRT.bossOldur(150, 0); await HRT.kare(3); o.nesne = game.haritaParca;
    HRT.temizle(); await HRT.kutlamaBekle(); await HRT.bekle(2400); o.perde = HRT.perdeSayaci - ps0; o.cip1 = HRT.cipSayi(); o.toast = HRT.toastlar.slice(t0).filter((m) => /Harita parçası/.test(m)).length;
    quitToMenu();
    // D8 ölüm
    HRT.oyun(4, [1, 2, 3]); await HRT.kare(3); HRT.bekci(); const olum = HRT.bossOldur(150, 0); await HRT.kare(2);
    game.player.x = game.haritaParca.x; game.player.y = game.haritaParca.y; await HRT.bekleKosul(() => game.haritaToplandi, 600); o.cipToplandi = HRT.cipSayi();
    endGame(false); o.olumSahip = HRT.sahipSayisi(); o.olumDamga = !!turKaydi().damgalar[ulkeSirada(4).kod];
    document.getElementById('screen-gameover').classList.remove('active');
    HRT.oyun(4, [1, 2, 3]); await HRT.kare(3); o.yeniden = { yeni: game.haritaYeni, cip: HRT.cipSayi(), toplandi: game.haritaToplandi }; HRT.bekci(); HRT.bossOldur(150, 0); await HRT.kare(2); o.yenidenNesne = !!game.haritaParca;
    quitToMenu();
    // D11 klasik oyun
    const ps1 = HRT.perdeSayaci; startGame(); game.player.invuln = 1e9; game.bossSpawnTimer = 1e9; await HRT.kare(3);
    HRT.bekci(); HRT.bossOldur(150, 0); await HRT.kare(3); o.klasik = { nesne: game.haritaParca || null, cip: getComputedStyle(document.getElementById('harita-cip')).display, yeni: !!game.haritaYeni };
    HRT.temizle(); await HRT.kutlamaBekle(); await HRT.bekle(900); o.klasik.perde = HRT.perdeSayaci - ps1; o.klasik.acik = HRT.acik();
    quitToMenu();
    return o;
  });
  sina('D7 yeniden oynama: damgalı ülkede nesne yok, perde yok, bildirim yok, çip sayısı sabit', () => {
    assert.equal(d7.yeni, false); assert.equal(d7.nesne, null); assert.equal(d7.perde, 0); assert.equal(d7.cip0, '03'); assert.equal(d7.cip1, '03'); assert.equal(d7.toast, 0);
  });
  sina('D8 ölüm: nesne toplandıktan sonra endGame(false) → sahip sayısı değişmedi; aynı ülke yeniden başlayınca boss yine düşürür', () => {
    assert.equal(d7.cipToplandi, '04'); assert.equal(d7.olumSahip, 3); assert.equal(d7.olumDamga, false);
    assert.deepEqual(d7.yeniden, { yeni: true, cip: '03', toplandi: false }); assert.equal(d7.yenidenNesne, true);
  });
  sina('D11 klasik oyun: boss ölür → nesne yok, çip gizli, perde yok', () => { assert.deepEqual(d7.klasik, { nesne: null, cip: 'none', yeni: false, perde: 0, acik: false }); });

  // ---------- D9 50. ve 51. ülke ----------
  const N = (n) => Array.from({ length: n }, (_, i) => i + 1);
  const d9 = await p.evaluate(async (N49) => {
    const o = {};
    HRT.oyun(50, N49); HRT.hepsiGoruldu(); await HRT.kare(3); const t0 = HRT.toastlar.length;
    HRT.bekci(); HRT.bossOldur(150, 0); await HRT.kare(2); o.tur50 = game.haritaParca && game.haritaParca.tur;
    HRT.temizle(); await HRT.kutlamaBekle(); await HRT.bekleKosul(() => HRT.ucanlar().length > 0, 2000); const u = HRT.ucanlar()[0]; o.ucanSira = u && u.getAttribute('data-sira');
    await HRT.bolumBitsin(51, 9000); o.tamam = HRT.toastlar.slice(t0).filter((m) => /Dostluk Haritası tamamlandı/.test(m)).length; o.sahip50 = HRT.sahipSayisi(); o.level = game.level;
    // 51. ülke: ışık
    const ps0 = HRT.perdeSayaci, t1 = HRT.toastlar.length; o.yeni51 = game.haritaYeni;
    HRT.bekci(); HRT.bossOldur(150, 0); await HRT.kare(2); o.tur51 = game.haritaParca && game.haritaParca.tur;
    HRT.temizle(); await HRT.kutlamaBekle(); await HRT.bekleKosul(() => HRT.acik(), 2000);
    let ucan = 0; const tb = performance.now(); while (performance.now() - tb < 700) { ucan = Math.max(ucan, HRT.ucanlar().length); await HRT.bekle(16); }
    o.p51 = { acik: HRT.acik(), fener: !!HRT.kart() && HRT.kart().classList.contains('fener'), dataAcik: HRT.kart() && HRT.kart().getAttribute('data-acik'), ucan, parilti: !!document.querySelector('#tur-harita .harita-parilti') };
    o.parcaToast = HRT.toastlar.slice(t1).filter((m) => /Harita parçası/.test(m)).length;
    await HRT.bekleKosul(() => !game.running, 6000); await HRT.bekle(100);
    o.son = { running: game.running, turBitti: game.turBitti, bitti: turKaydi().bitti > 0, gameover: document.getElementById('screen-gameover').classList.contains('active'), perde: HRT.acik(), fenerDurum: haritaDurum().fener, sahip: HRT.sahipSayisi(), perdeSayisi: HRT.perdeSayaci - ps0, tamam: HRT.toastlar.slice(t0).filter((m) => /Dostluk Haritası tamamlandı/.test(m)).length };
    document.getElementById('screen-gameover').classList.remove('active');
    return o;
  }, N(49));
  sina('D9 50. ülke: uçan parça sıra 50 = sira[49], "tamamlandı" bildirimi tam 1 kez', () => { assert.equal(d9.tur50, 'parca'); assert.equal(d9.ucanSira, '50'); assert.equal(d9.tamam, 1); assert.equal(d9.sahip50, 50); assert.equal(d9.level, 51); });
  sina('D9 51. ülke: nesne ışık, perde tam haritayla ve fener sınıfıyla açılır, uçan parça yok; tur tamamlanır ve oyun sonu gelir, perde kapalı', () => {
    assert.equal(d9.yeni51, true); assert.equal(d9.tur51, 'isik'); assert.deepEqual(d9.p51, { acik: true, fener: true, dataAcik: '50', ucan: 0, parilti: true }); assert.equal(d9.parcaToast, 0);
    assert.deepEqual(d9.son, { running: false, turBitti: true, bitti: true, gameover: true, perde: false, fenerDurum: true, sahip: 50, perdeSayisi: 1, tamam: 1 });
  });

  // ---------- D10 göç ----------
  const d10 = await p.evaluate(async (N20) => {
    const o = {};
    HRT.oyun(21, N20); HRT.gorulen(null); await HRT.kare(3); o.cip = HRT.cipSayi();
    document.getElementById('harita-cip').click(); const gor = new Set(); const t0 = performance.now();
    while (performance.now() - t0 < 2600) { HRT.ucanlar().forEach((e) => gor.add(e.getAttribute('data-sira'))); await HRT.bekle(12); }
    o.yagan = gor.size; o.iz = haritaGorulen().length; o.durdu = game.paused; haritaPerdeKapat(); o.surdu = !game.paused;
    HRT.bekci(); HRT.bossOldur(150, 0); await HRT.kare(2); HRT.temizle(); await HRT.kutlamaBekle(); const gor2 = new Set(); const t1 = performance.now();
    while (performance.now() - t1 < 2000) { HRT.ucanlar().forEach((e) => gor2.add(e.getAttribute('data-sira'))); await HRT.bekle(12); }
    o.yeniUcan = [...gor2].join(','); await HRT.bolumBitsin(22, 9000); o.sahip = HRT.sahipSayisi();
    quitToMenu(); return o;
  }, N(20));
  sina('D10 göç: 20 damgalı kayıt, iz boş → çip 20; ilk elle açılışta 20 parça yağar; sonraki yeni bölümde yalnız yeni parça (21) uçar', () => {
    assert.equal(d10.cip, '20'); assert.equal(d10.yagan, 20); assert.equal(d10.iz, 20); assert.equal(d10.durdu, true); assert.equal(d10.surdu, true); assert.equal(d10.yeniUcan, '21'); assert.equal(d10.sahip, 21);
  });

  // ---------- D10b göç, otomatik perde: bölüm sonunda yeni parça damgadan önce iner ----------
  const d10b = await p.evaluate(async (N21) => {
    const o = {}, dm = document.getElementById('tur-damga');
    HRT.oyun(22, N21); HRT.gorulen(null); await HRT.kare(3); const ps0 = HRT.perdeSayaci;
    HRT.bekci(); HRT.bossOldur(150, 0); await HRT.kare(2); HRT.temizle();
    await HRT.kutlamaBekle(); await HRT.bekleKosul(() => HRT.acik(), 2500);
    o.duran = [1, 10, 21, 22].map((n) => HRT.tuvalAlfa(n)); o.iz0 = haritaGorulen().length;
    const gor = new Set(); o.indi = -1; const t0 = performance.now();
    while (performance.now() - t0 < 3000) {
      HRT.ucanlar().forEach((e) => gor.add(e.getAttribute('data-sira')));
      if (o.indi < 0 && HRT.acik() && HRT.ucanlar().length === 0 && HRT.tuvalAlfa(22) === 255) o.indi = performance.now() - t0;
      if (dm.classList.contains('active')) break;
      await HRT.bekle(8);
    }
    o.damga = dm.classList.contains('active'); o.ucan = [...gor].join(','); o.iz = haritaGorulen().length; o.perde = HRT.perdeSayaci - ps0;
    await HRT.bolumBitsin(23, 9000); o.sahip = HRT.sahipSayisi(); quitToMenu(); return o;
  }, N(21));
  sina(`D10b göç otomatik perdede: 21 görülmemiş parça yerinde çizilir, yalnız yeni parça (22) uçar ve damga açılmadan iner (${Math.round(d10b.indi)} ms)`, () => {
    assert.deepEqual(d10b.duran, [255, 255, 255, 0]); assert.equal(d10b.iz0, 21); assert.equal(d10b.ucan, '22'); assert.ok(d10b.indi >= 0, 'yeni parça damgadan önce inmedi');
    assert.equal(d10b.damga, true); assert.equal(d10b.iz, 22); assert.equal(d10b.perde, 1); assert.equal(d10b.sahip, 22);
  });

  // ---------- D12 çevrimiçi kurucu ----------
  const d12 = await p.evaluate(async () => {
    const o = {};
    online.mode = 'host'; online.roomId = null;
    HRT.oyun(7, [1, 2]); HRT.hepsiGoruldu(); await HRT.kare(3); const ps0 = HRT.perdeSayaci;
    // ağa giden durum: rtdb.patch yakalanır (kurucunun gönderdiği nesnenin alan adları)
    const giden = []; const _patch = rtdb.patch; rtdb.patch = async (yol, g) => { giden.push([yol, JSON.parse(JSON.stringify(g))]); return true; };
    online.roomId = 'HRTSINAMA'; online.uid = online.uid || 'u1';
    HRT.bekci(); await durumuGonder(); const once = Object.keys(giden[giden.length - 1][1]).sort().join(',');
    HRT.bossOldur(150, 0); await HRT.kare(2); o.nesne = !!game.haritaParca; o.pickup = game.pickups.some((q) => /harita|parca|isik/i.test(String(q.kind)));
    await durumuGonder(); const sonra = giden[giden.length - 1][1];
    o.alanlar = Object.keys(sonra).sort().join(','); o.onceAlanlar = once; o.agda = /harita|parca|isik/i.test(JSON.stringify(giden)); o.olaylar = /harita/i.test(JSON.stringify(online.pendingEvents || []));
    o.yabanci = Object.keys(sonra).filter((k) => !['g', 'e', 'lvl', 'bd', 'bt', 'lt', 'kp', 'bz', 'ab', 'aw', 'sd', 'p', 'ald'].includes(k));
    rtdb.patch = _patch; online.roomId = null;
    HRT.temizle(); await HRT.kutlamaBekle(); o.kutlamaSure = game.gec1 && game.gec1.kutlamaSure;
    const kb = game.gec1.bas; await HRT.bekleKosul(() => HRT.acik(), 1500); await HRT.bekleKosul(() => !HRT.acik(), 3000); o.perdeSuresi = HRT.perdeKapanis - HRT.perdeZamani; o.perdeBas = HRT.perdeZamani - kb; o.perdeSon = HRT.perdeKapanis - kb;
    await HRT.bolumBitsin(8, 9000); o.sahip = HRT.sahipSayisi(); o.perde = HRT.perdeSayaci - ps0;
    online.mode = null; quitToMenu(); return o;
  });
  sina(`D12 çevrimiçi kurucu: nesne yerel (pickups, olaylar ve giden durumda yok; alanlar ${d12.alanlar}), perde ${Math.round(d12.perdeSuresi)} ms (1000–1500; kutlamadan ${Math.round(d12.perdeBas)} → ${Math.round(d12.perdeSon)} ms), sahip + 1`, () => {
    assert.equal(d12.nesne, true); assert.equal(d12.pickup, false); assert.equal(d12.agda, false); assert.equal(d12.olaylar, false); assert.deepEqual(d12.yabanci, [], `yeni ağ alanı: ${d12.alanlar}`); assert.equal(d12.kutlamaSure, 1600);
    assert.ok(d12.perdeSuresi >= 1000 && d12.perdeSuresi <= 1500, `perde süresi ${d12.perdeSuresi}`); assert.equal(d12.sahip, 3); assert.equal(d12.perde, 1);
  });

  // ---------- D13 istemci, D14 ortadan katılan, D15 kurucu devri ----------
  const d13p = p.evaluate(async () => {
    const o = {}, dm = document.getElementById('tur-damga'), gc = document.getElementById('tur-gecis');
    HRT.oyun(7, [1, 2]); HRT.hepsiGoruldu();
    online.mode = 'client'; online.turSonUlke = null; game.ghosts = [];
    durumGeldi(HRT.bos(7)); await HRT.kare(2);
    const bx = game.player.x + 160, by = game.player.y;
    durumGeldi(HRT.bos(7, { g: [{ i: 901, x: bx, y: by, hp: 5, maxHp: 5, size: 60, isBoss: 1 }] })); await HRT.kare(2); o.bossVar = game.ghosts.some((g) => g.isBoss);
    const ps0 = HRT.perdeSayaci;
    durumGeldi(HRT.bos(7, { bd: 1 })); await HRT.kare(2);
    const h = game.haritaParca; o.nesne = !!h; if (h) { o.uzak = Math.hypot(h.x - bx, h.y - by); o.bosta = hikayeYerBosta(h.x, h.y); }
    durumGeldi(HRT.bos(7, { bd: 1 })); await HRT.kare(2); o.ayni = game.haritaParca === h;
    const t0 = performance.now(); durumGeldi(HRT.bos(7, { bd: 1, lt: 1 }));
    o.damgaHemen = dm.classList.contains('active'); o.sahipHemen = haritaDurum().parcalar[6].sahip;
    o.perdeAcilis = await HRT.bekleKosul(() => HRT.acik(), 1500); o.ikisi = HRT.acik() && dm.classList.contains('active'); o.duran7 = HRT.tuvalAlfa(7);
    const s = await HRT.bekleKosul(() => HRT.ucanlar().length > 0, 2500); o.ucusBas = s < 0 ? -1 : performance.now() - t0; o.ucanSira = HRT.ucanlar()[0] && HRT.ucanlar()[0].getAttribute('data-sira');
    // parça uçak perdesi açılmadan yerine inmeli (yoksa istemci parçanın oturduğunu hiç görmez)
    await HRT.bekleKosul(() => gc.classList.contains('active') || (HRT.ucanlar().length === 0 && HRT.tuvalAlfa(7) === 255), 2500); o.inisAni = gc.classList.contains('active') ? -1 : performance.now() - t0;
    await HRT.bekleKosul(() => gc.classList.contains('active'), 3000); o.ucakAni = performance.now() - t0; o.perdeUcakta = HRT.acik();
    o.sahip = HRT.sahipSayisi(); o.perde = HRT.perdeSayaci - ps0; o.cip = HRT.cipSayi();
    durumGeldi(HRT.bos(8)); await HRT.kare(3); await HRT.bekleKosul(() => !game._istemciBolumYukle, 4000); /* OYN1: istemci bölümü karelere bölerek kurar */ o.level = game.level; o.yeni8 = game.haritaYeni; o.nesne8 = game.haritaParca;
    // boss eski listede değil → oyuncunun 80 px üstü (boş yerde)
    durumGeldi(HRT.bos(8, { bd: 1 })); await HRT.kare(2); const h2 = game.haritaParca; o.ustte = h2 ? { dx: Math.abs(h2.x - game.player.x), dy: game.player.y - h2.y, bosta: hikayeYerBosta(h2.x, h2.y), uzak: Math.hypot(h2.x - game.player.x, h2.y - (game.player.y - 80)) } : null;
    // ölü istemci: nesne kutlamada kendiliğinden toplanır
    game.player.dead = true; durumGeldi(HRT.bos(8, { bd: 1, lt: 1 })); o.oluToplama = await HRT.bekleKosul(() => game.haritaToplandi && !game.haritaParca, 1200); game.player.dead = false;
    await HRT.bekle(200); o.sahip8 = HRT.sahipSayisi();
    // D15 kurucu devri: geçişin ortasında hostOl
    const ps1 = HRT.perdeSayaci; const nesneler = new Set(); const iz = setInterval(() => { if (game.haritaParca) nesneler.add(game.haritaParca); }, 20);
    hostOl(); game.bossDefeated = true; game.ghosts = [];
    const hb = performance.now(); while (game.level === 8 && performance.now() - hb < 8000) await HRT.bekle(100);
    await HRT.bekle(600); clearInterval(iz);
    o.devir = { level: game.level, nesne: nesneler.size, perde: HRT.perdeSayaci - ps1, sahip: HRT.sahipSayisi() };
    if (typeof stopMpSync === 'function') stopMpSync(); online.mode = null; quitToMenu();
    // D14 ortadan katılan: ilk durumda bd = 1
    HRT.kayit([1, 2], {}, { acik: 51 }); { const sah = {}; for (let n = 1; n <= 51; n++) sah[ulkeSirada(n).kod] = 1; save.dunyaTuru.sahneler = sah; }
    online.mode = 'client'; online.turSonUlke = null; startGame({ tur: true, ulke: 9, ortadan: true }); game.player.invuln = 1e9;
    durumGeldi(HRT.bos(9, { bd: 1 })); await HRT.kare(3); o.ortadan = { nesne: !!game.haritaParca, yeni: game.haritaYeni };
    online.mode = null; endGame(false); o.ortadan.sahipAlinmadi = HRT.sahipSayisi(); document.getElementById('screen-gameover').classList.remove('active');
    online.mode = 'client'; online.turSonUlke = null; startGame({ tur: true, ulke: 9, ortadan: true }); game.player.invuln = 1e9;
    durumGeldi(HRT.bos(9, { bd: 1 })); await HRT.kare(2); durumGeldi(HRT.bos(9, { bd: 1, lt: 1 })); await HRT.bekle(700); o.ortadan.sahipAlindi = HRT.sahipSayisi(); o.ortadan.sira9 = haritaDurum().parcalar[8].sahip;
    turPerdeleriniKapat(); online.mode = null; quitToMenu();
    return o;
  });
  if (EKRAN) {
    await p.waitForFunction(() => HRT.acik() && document.getElementById('tur-damga').classList.contains('active'), null, { timeout: 6000 }).catch(() => {});
    await p.waitForTimeout(250); await p.screenshot({ path: path.join(EKRAN, 'G5-istemci-damga-ustte.png') });
    await p.waitForFunction(() => HRT.acik() && !document.getElementById('tur-damga').classList.contains('active') && HRT.ucanlar().length > 0, null, { timeout: 3000 }).catch(() => {});
    await p.waitForTimeout(250); await p.screenshot({ path: path.join(EKRAN, 'G5-istemci-damga-kalkti-ucus.png') });
  }
  const d13 = await d13p;
  sina(`D13 çevrimiçi istemci: bd 0 → 1 → nesne eski boss'un yerinde (${d13.uzak == null ? '?' : d13.uzak.toFixed(0)} px); lt → damga ve perde birlikte, uçuş ${Math.round(d13.ucusBas)} ms'de (≥ 900), iniş ${Math.round(d13.inisAni)} ms'de uçaktan önce; uçak (${Math.round(d13.ucakAni)} ms) açılınca perde kapalı; parça istemcinin damgasıyla sahip`, () => {
    assert.equal(d13.bossVar, true); assert.equal(d13.nesne, true); assert.ok(d13.uzak <= 120, `uzaklık ${d13.uzak}`); assert.equal(d13.bosta, true); assert.equal(d13.ayni, true);
    assert.equal(d13.damgaHemen, true); assert.equal(d13.sahipHemen, true); assert.ok(d13.perdeAcilis >= 0, 'perde açılmadı'); assert.equal(d13.ikisi, true); assert.equal(d13.duran7, 0, 'uçacak parça açılışta tuvalde');
    assert.ok(d13.ucusBas >= 900, `uçuş başlangıcı ${d13.ucusBas}`); assert.ok(d13.inisAni > 0 && d13.inisAni < d13.ucakAni, `parça uçaktan önce inmedi: iniş ${d13.inisAni}, uçak ${d13.ucakAni}`); assert.equal(d13.ucanSira, '7'); assert.equal(d13.perdeUcakta, false); assert.equal(d13.sahip, 3); assert.equal(d13.perde, 1); assert.equal(d13.cip, '03');
    assert.equal(d13.level, 8); assert.equal(d13.yeni8, true); assert.equal(d13.nesne8, null);
  });
  sina('D13 istemci: boss eski listede yoksa nesne oyuncunun 80 px üstünde ve boş yerde; ölü istemcide nesne kutlamada kendiliğinden toplanır', () => {
    assert.ok(d13.ustte, 'nesne doğmadı'); assert.equal(d13.ustte.bosta, true); assert.ok(d13.ustte.uzak <= 120, `80 px üstünden uzaklık ${d13.ustte.uzak}`);
    assert.ok(d13.oluToplama >= 0 && d13.oluToplama <= 700, `ölü istemci toplama ${d13.oluToplama}`); assert.equal(d13.sahip8, 4);
  });
  sina('D15 kurucu devri: geçişin ortasında hostOl → ikinci nesne ve ikinci perde oluşmaz, tur ilerler', () => { assert.equal(d13.devir.level, 9); assert.equal(d13.devir.nesne, 0); assert.equal(d13.devir.perde, 0); assert.equal(d13.devir.sahip, 4); });
  sina('D14 ortadan katılan: ilk durumda bd = 1 → nesne doğar; damga alınmazsa parça alınmaz, alınırsa alınır', () => {
    assert.equal(d13.ortadan.nesne, true); assert.equal(d13.ortadan.yeni, true); assert.equal(d13.ortadan.sahipAlinmadi, 2); assert.equal(d13.ortadan.sahipAlindi, 3); assert.equal(d13.ortadan.sira9, true);
  });

  // ---------- D17 yolculuk, ev, sandık ----------
  const d17 = await p.evaluate(async () => {
    const o = {};
    HRT.oyun(12, [1, 2]); HRT.hepsiGoruldu(); await HRT.kare(3);
    o.yolculuk = typeof yolculukAcik === 'function' && yolculukAcik(); o.ev = !!game.ev;
    const d = typeof yolculukDuzeni === 'function' ? yolculukDuzeni() : null; const arena = d && d.zones ? d.zones[d.zones.length - 1] : null;
    if (arena) { game.player.x = (arena.x0 + arena.x1) / 2; game.player.y = game.worldH / 2; if (typeof ensurePlayerSafe === 'function') ensurePlayerSafe(); if (typeof kameraAniKonumla === 'function') kameraAniKonumla(); }
    HRT.bekci(); const olum = HRT.bossOldur(120, 0); await HRT.kare(3); const h = game.haritaParca;
    o.nesne = !!h; if (h) { o.bosta = hikayeYerBosta(h.x, h.y); o.dunyada = h.x > 30 && h.x < game.worldW - 30 && h.y > 30 && h.y < game.worldH - 30; o.arenada = !arena || (h.x >= arena.x0 && h.x <= arena.x1); }
    // süreli silah sayacı: otomatik perde oyunu durdurmaz
    // önce perdesiz başvuru ölçümü (yük altında kare süresi uzar, oyun saati gerçek saatten yavaş akar), sonra perde açıkken aynı süre
    game.sureliSilah = { k: 'x', kalan: 30, sure: 30, onceki: '' }; await HRT.bekle(500); o.kalanBasvuru = 30 - game.sureliSilah.kalan;
    const k0 = game.sureliSilah.kalan;
    haritaPerdeAc({ yeni: 12 }); await HRT.bekle(500); o.kalanFark = game.sureliSilah ? k0 - game.sureliSilah.kalan : -1; o.paused = game.paused; haritaPerdeTemizle(); game.sureliSilah = null;
    // ev perdesi açıkken çip ve nesne hata vermez
    game.evPerde = { kalan: 0.3, sure: 0.3 }; await HRT.bekle(150); haritaCipGuncelle(); o.cip = HRT.cipSayi(); game.evPerde = null;
    quitToMenu(); return o;
  });
  sina(`D17 yolculuk, ev, sandık: yolculuk kipinde nesne arenada ve yürünebilir yerde; perde süreli silah sayacını durdurmaz (0,5 sn'de ${d17.kalanFark.toFixed(2)} sn; perdesiz ${d17.kalanBasvuru.toFixed(2)} sn)`, () => {
    assert.equal(d17.yolculuk, true); assert.equal(d17.nesne, true); assert.equal(d17.bosta, true); assert.equal(d17.dunyada, true); assert.equal(d17.arenada, true);
    assert.equal(d17.paused, false); assert.ok(d17.kalanBasvuru > 0.05, `başvuru ${d17.kalanBasvuru}`); assert.ok(d17.kalanFark >= d17.kalanBasvuru * 0.6 && d17.kalanFark < 0.7, `sayaç farkı ${d17.kalanFark} (perdesiz ${d17.kalanBasvuru})`); assert.equal(d17.cip, '02');
  });

  // ---------- D19 bölüm başı zinciri (anahtar yok: sahneler açılır) ----------
  const d19 = await p.evaluate(async () => {
    const o = { sira: [] }; const ps0 = HRT.perdeSayaci;
    const _sg = window.hikayeSahneGoster; window.hikayeSahneGoster = function (satirlar, sec) { o.sira.push(sec && sec.katilan ? 'katılış' : 'sahne'); return _sg.apply(this, arguments); };
    const hat = {}; for (let n = 1; n <= 5; n++) hat[ulkeSirada(n).kod] = 1;
    HRT.kayit([1, 2, 3, 4, 5, 6], {}, { hatiralar: hat, acik: 7 });
    startGame({ tur: true, ulke: 7 }); game.player.invuln = 1e9; game.bossSpawnTimer = 1e9;
    const kod = turUlkesi().kod; o.yeni = game.haritaYeni;
    for (let i = 0; i < 400; i++) {
      await HRT.bekle(25);
      const bil = document.querySelector('#hikaye-bilmece.active'), sah = document.querySelector('#hikaye-sahne.active');
      if (bil) { o.sira.push('bilmece'); hikayeBilmeceKapat(true); continue; }
      if (sah) { hikayeSahneIleri(); hikayeSahneIleri(); continue; }
      if (hikayeKayit().sahneler[kod]) break;
    }
    window.hikayeSahneGoster = _sg; o.sahneYazildi = hikayeKayit().sahneler[kod]; o.perde = HRT.perdeSayaci - ps0; o.paused = game.paused; o.katildi = Object.keys(hikayeKayit().katilanlar).length;
    quitToMenu(); return o;
  });
  sina(`D19 bölüm başı zinciri: bilmece → katılış/sahne sırası (${d19.sira.join(' → ')}), sahneler[kod] yazılır, perde açılmaz`, () => {
    assert.deepEqual(d19.sira, ['bilmece', 'katılış', 'sahne']); assert.equal(d19.sahneYazildi, 1); assert.equal(d19.perde, 0); assert.equal(d19.paused, false); assert.equal(d19.yeni, true); assert.ok(d19.katildi >= 1);
  });

  // ---------- C11b bekleyen otomatik perde zamanlayıcısı menüye dönünce açmaz ----------
  const c11b = await p.evaluate(async () => {
    const o = {}; const ps0 = HRT.perdeSayaci;
    HRT.oyun(3, [1, 2]); HRT.hepsiGoruldu(); await HRT.kare(3); HRT.bekci(); HRT.bossOldur(150, 0); await HRT.kare(2); HRT.temizle();
    await HRT.kutlamaBekle(); await HRT.bekle(60); quitToMenu();
    await HRT.bekle(3000); o.menu = HRT.perdeSayaci - ps0; o.acik = HRT.acik();
    HRT.oyun(3, [1, 2]); await HRT.kare(3); HRT.bekci(); HRT.bossOldur(150, 0); await HRT.kare(2); HRT.temizle();
    await HRT.kutlamaBekle(); await HRT.bekle(60); const ps1 = HRT.perdeSayaci; HRT.oyun(5, [1, 2]);
    await HRT.bekle(2500); o.yeniOyun = HRT.perdeSayaci - ps1; o.yeniNesne = game.haritaParca; o.yeniToplandi = game.haritaToplandi; quitToMenu();
    return o;
  });
  sina('C11b bekleyen otomatik perde: kutlama başında menüye dönülür ya da yeni oyun başlarsa perde sonradan açılmaz', () => { assert.equal(c11b.menu, 0); assert.equal(c11b.acik, false); assert.equal(c11b.yeniOyun, 0); assert.equal(c11b.yeniNesne, null); assert.equal(c11b.yeniToplandi, false); });

  // ---------- D21 kare maliyeti ----------
  const d21 = await p.evaluate(async () => {
    const olc = async (hazirla) => {
      HRT.oyun(3, [1, 2]); HRT.hepsiGoruldu(); await HRT.kare(5); HRT.bekci(); await hazirla();
      const kos = async () => { const a = []; let once = performance.now(); const t0 = once; while (once - t0 < 3000 / 8) { await new Promise((r) => requestAnimationFrame(r)); const s = performance.now(); a.push(s - once); once = s; } a.sort((x, y) => x - y); return a[Math.floor(a.length / 2)]; };
      // kare süresi yerine işin kendisi: update + render süresi (rAF aralığı 16,7 ms'ye kilitlendiği için ayırt etmez)
      // performance.now() 0,1 ms'ye yuvarlanır (≈ 1 ms'lik işte %9): her örnek 5 kare birlikte ölçülüp bölünür (çözünürlük 0,02 ms)
      const is = () => { const a = []; for (let i = 0; i < 8; i++) { const s = performance.now(); for (let j = 0; j < 5; j++) { update(1 / 60, performance.now()); render(); game.ctx.getImageData(0, 0, 1, 1); } a.push((performance.now() - s) / 5); } a.sort((x, y) => x - y); return a[Math.floor(a.length / 2)]; };
      await kos(); for (let i = 0; i < 2; i++) is();
      const m = []; for (let i = 0; i < 7; i++) m.push(is()); m.sort((x, y) => x - y);
      const r = { ms: m[3], dag: m.map((x) => +x.toFixed(2)), nesne: !!game.haritaParca, perde: HRT.acik() };
      haritaPerdeTemizle(); quitToMenu(); return r;
    };
    const yalin1 = await olc(async () => { game.paused = true; });
    const dolu1 = await olc(async () => { HRT.bossOldur(150, 0); game.pickups = []; await HRT.kare(2); haritaPerdeAc({ yeni: 3 }); await HRT.bekle(HARITA_UCUS_MS + 100); game.paused = true; });
    const yalin2 = await olc(async () => { game.paused = true; });
    const dolu2 = await olc(async () => { HRT.bossOldur(150, 0); game.pickups = []; await HRT.kare(2); haritaPerdeAc({ yeni: 3 }); await HRT.bekle(HARITA_UCUS_MS + 100); game.paused = true; });
    return { yalin: Math.min(yalin1.ms, yalin2.ms), dolu: Math.min(dolu1.ms, dolu2.ms), dag: [yalin1.dag, dolu1.dag, yalin2.dag, dolu2.dag], nesne: dolu1.nesne && dolu2.nesne, perde: dolu1.perde && dolu2.perde };
  });
  sina(`D21 kare maliyeti: nesne yerde + perde açık ${d21.dolu.toFixed(2)} ms / haritasız ${d21.yalin.toFixed(2)} ms = ${(d21.dolu / d21.yalin).toFixed(3)} (≤ 1,10)`, () => {
    assert.equal(d21.nesne, true); assert.equal(d21.perde, true); assert.ok(d21.dolu <= d21.yalin * 1.10, `oran ${(d21.dolu / d21.yalin).toFixed(3)} (${JSON.stringify(d21.dag)})`);
  });
  await p.close();

  // ---------- D16 sınama anahtarı + D4 zaman eklenmez ----------
  p = await sayfaAc(390, 740);
  await yardimciKur3(p);
  const d16 = await p.evaluate(async () => {
    const o = {};
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
    save.dunyaTuru = { acik: 5, damgalar: {}, bitti: 0 }; startGame({ tur: true, ulke: 3 }); game.player.invuln = 1e9; game.bossSpawnTimer = 1e9; await HRT.kare(3);
    const ps0 = HRT.perdeSayaci; o.cipGorunur = getComputedStyle(document.getElementById('harita-cip')).display !== 'none'; o.cip0 = HRT.cipSayi();
    HRT.bekci(); HRT.bossOldur(150, 0); await HRT.kare(2); o.nesne = !!game.haritaParca;
    game.player.x = game.haritaParca.x; game.player.y = game.haritaParca.y; await HRT.bekleKosul(() => game.haritaToplandi, 600); o.cip1 = HRT.cipSayi();
    document.getElementById('harita-cip').click(); await HRT.bekle(60); o.elle = HRT.acik(); o.paused = game.paused;
    HRT.temizle(); await HRT.bolumBitsin(4, 9000); o.perde = HRT.perdeSayaci - ps0; o.sahip = HRT.sahipSayisi();
    // kısayol: boss öldürme işlevi çağrılmadan
    game.bossDefeated = true; game.ghosts = []; await HRT.bolumBitsin(5, 9000); o.kisayol = { level: game.level, sahip: HRT.sahipSayisi(), perde: HRT.perdeSayaci - ps0, cip: HRT.cipSayi() };
    quitToMenu(); return o;
  });
  sina('D16 sınama anahtarı: hayaletAvcilariHikayeSahnesiz = "1" → perde hiç açılmaz, nesne ve çip çalışır; game.bossDefeated = true kısayolunda hata yok', () => {
    assert.equal(d16.cipGorunur, true); assert.equal(d16.cip0, '00'); assert.equal(d16.nesne, true); assert.equal(d16.cip1, '01'); assert.equal(d16.elle, false); assert.equal(d16.paused, false); assert.equal(d16.perde, 0); assert.equal(d16.sahip, 1);
    assert.deepEqual(d16.kisayol, { level: 5, sahip: 2, perde: 0, cip: '02' });
  });
  const d4 = await p.evaluate(async () => {
    const kos = async (perdeli, ulke) => {
      if (perdeli) localStorage.removeItem('hayaletAvcilariHikayeSahnesiz'); else localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
      HRT.oyun(ulke, []); HRT.hepsiGoruldu(); await HRT.kare(3); const ps0 = HRT.perdeSayaci; HRT.bekci(); HRT.bossOldur(150, 0); await HRT.kare(2); HRT.temizle();
      await HRT.kutlamaBekle(); const t0 = performance.now();
      await HRT.bekleKosul(() => game.level === ulke + 1, 9000); const s = performance.now() - t0; const pr = HRT.perdeSayaci - ps0; quitToMenu(); return { s, pr };
    };
    const a = [], b = [], pa = [], pb = [];
    for (let i = 0; i < 3; i++) { const x = await kos(true, 3 + i); a.push(x.s); pa.push(x.pr); const y = await kos(false, 3 + i); b.push(y.s); pb.push(y.pr); }
    localStorage.removeItem('hayaletAvcilariHikayeSahnesiz');
    return { a, b, pa, pb };
  });
  sina(`D4 zaman eklenmez: "bölüm temiz" → nextLevel perdeli ${Math.round(medyan(d4.a))} ms, perdesiz ${Math.round(medyan(d4.b))} ms, fark ${Math.round(medyan(d4.a) - medyan(d4.b))} ms (≤ 100; koşular ${d4.a.map(Math.round)} / ${d4.b.map(Math.round)})`, () => {
    assert.deepEqual(d4.pa, [1, 1, 1]); assert.deepEqual(d4.pb, [0, 0, 0]);
    // tek yönlü: perde süre EKLEMEMELİ (perdesiz koşu yük altında dalgalanır; perdeli koşunun kısa çıkması kusur değildir)
    assert.ok(medyan(d4.a) - medyan(d4.b) <= 100, `fark ${medyan(d4.a) - medyan(d4.b)}`); assert.ok(Math.abs(medyan(d4.a) - 6800) <= 450, `perdeli geçiş ${medyan(d4.a)} ms (kutlama 2200 + kart 2800 + uçak 1500 + bölüm yüklemesi ~300)`);
  });
  await p.close();
}
const HRT_kesisim = (a, b) => { if (!a || !b || !b.gorunur) return 0; const w = Math.min(a.sag, b.sag) - Math.max(a.x, b.x), h = Math.min(a.alt, b.alt) - Math.max(a.y, b.y); return w > 0 && h > 0 ? w * h : 0; };

async function bolumE() {
  const H13 = ['harita-parca-1', 'harita-parca-2', 'harita-parca-3', 'ikon-harita', 'harita-isik'];
  const liste = JSON.parse(fs.readFileSync(path.join(WWW, 'gorsel', 'liste.js'), 'utf8').match(/= (\{.*\});/)[1]);
  sina('E1 liste.js: harita-parca-1…3, ikon-harita, harita-isik var; en büyük kenar ≤ 128; dosyalar yerinde', () => {
    for (const k of H13) { assert.ok(liste[k], `listede yok: ${k}`); assert.ok(Math.max(...liste[k]) <= 128 && Math.max(...liste[k]) >= 96, `${k} boyu ${liste[k]}`); assert.ok(fs.existsSync(path.join(WWW, 'gorsel', `${k}.webp`)), `${k}.webp`); }
  });
  const p = await sayfaAc(390, 740, { dpr: EKRAN ? 2 : 1 });
  await yardimciKur3(p);
  await p.waitForFunction((H13) => H13.every((k) => !!GORSEL[k]), H13, { timeout: 8000 }).catch(() => {});
  const e = await p.evaluate(async (H13) => {
    const o = { yuklu: H13.filter((k) => !!gorsel(k)).length, tembel: H13.map((k) => _ulkeKoduBul(k)).join('') };
    // nesne çizimi: drawImage'e giden kaynak (resim mi, yedek tuval mi)
    const cizilen = async (ulke, siralar) => {
      HRT.oyun(ulke, siralar); HRT.hepsiGoruldu(); await HRT.kare(3); HRT.bekci(); HRT.bossOldur(150, 0); await HRT.bekle(450);
      const kaynak = []; const sahte = { save() {}, restore() {}, translate() {}, scale() {}, rotate() {}, beginPath() {}, arc() {}, fill() {}, set globalAlpha(v) {}, get globalAlpha() { return 1; }, drawImage(k) { kaynak.push(k); } };
      const vekil = new Proxy(sahte, { get: (h, a) => (a in h ? h[a] : () => {}), set: () => true });
      haritaDunyaCiz(vekil); const tur = game.haritaParca.tur, sira = game.haritaParca.sira; quitToMenu();
      return { tur, sira, kaynak: kaynak.map((k) => (k instanceof HTMLImageElement ? k.src.replace(/^.*\//, '') : k instanceof HTMLCanvasElement ? 'tuval' : '?')) };
    };
    o.parca = await cizilen(3, [1, 2]); o.isik = await cizilen(51, Array.from({ length: 50 }, (_, i) => i + 1));
    HRT.kayit([1, 2, 3]); haritaPerdeAc({}); o.sayacIkon = !!document.querySelector('#tur-harita .harita-sayac img.harita-sayac-ikon'); haritaPerdeTemizle();
    // yedek: resimler silinince 🗺️ / 🔥
    for (const k of H13) delete GORSEL[k];
    o.parcaYedek = await cizilen(3, [1, 2]); o.isikYedek = await cizilen(51, Array.from({ length: 50 }, (_, i) => i + 1));
    HRT.kayit([1, 2, 3]); haritaPerdeAc({}); const sy = document.querySelector('#tur-harita .harita-sayac'); o.sayacYedek = { ikon: !!sy.querySelector('img'), emoji: /🗺️/.test(sy.textContent) }; haritaPerdeTemizle();
    // çip yedeği: H10 da yokken ikon / emoji
    const h10 = GORSEL['hikaye-harita']; delete GORSEL['hikaye-harita'];
    HRT.oyun(3, [1, 2]); await HRT.kare(3); haritaCipGuncelle(); const cv = document.querySelector('#harita-cip canvas'); const v = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let dolu = 0; for (let i = 3; i < v.length; i += 4) if (v[i] > 40) dolu++;
    o.cipYedek = { dolu, sayi: HRT.cipSayi(), gorunur: getComputedStyle(document.getElementById('harita-cip')).display !== 'none' };
    HRT.bekci(); HRT.bossOldur(150, 0); await HRT.kare(2); HRT.temizle(); await HRT.bolumBitsin(4, 9000); o.yedekAkis = { level: game.level, sahip: HRT.sahipSayisi() };
    GORSEL['hikaye-harita'] = h10; quitToMenu();
    return o;
  }, H13);
  sina('E2 açılışta yüklenir (ülkeye özel değil); nesne ve sayaç resmi kullanır: parça harita-parca-(1 + sıra % 3), ışık harita-isik', () => {
    assert.equal(e.yuklu, 5); assert.equal(e.tembel, '');
    assert.equal(e.parca.tur, 'parca'); assert.ok(e.parca.kaynak.includes(`harita-parca-${1 + 3 % 3}.webp`), `parça kaynağı ${e.parca.kaynak}`);
    assert.equal(e.isik.tur, 'isik'); assert.ok(e.isik.kaynak.includes('harita-isik.webp'), `ışık kaynağı ${e.isik.kaynak}`); assert.equal(e.sayacIkon, true);
  });
  sina('E3 yedek: resimler silinince nesne 🗺️ / 🔥 tuvaliyle, sayaç emojiyle, çip simgeyle hatasız çalışır; H10 yokken de bölüm biter ve damga alınır', () => {
    assert.ok(e.parcaYedek.kaynak.length >= 2 && e.parcaYedek.kaynak.every((k) => k === 'tuval' || /hatira-parilti/.test(k)), `parça yedeği ${e.parcaYedek.kaynak}`);
    assert.ok(e.isikYedek.kaynak.length >= 2 && e.isikYedek.kaynak.every((k) => k === 'tuval' || /hatira-parilti/.test(k)), `ışık yedeği ${e.isikYedek.kaynak}`);
    assert.deepEqual(e.sayacYedek, { ikon: false, emoji: true }); assert.ok(e.cipYedek.dolu > 100, `çip tuvali boş (${e.cipYedek.dolu})`); assert.equal(e.cipYedek.sayi, '02'); assert.equal(e.cipYedek.gorunur, true);
    assert.deepEqual(e.yedekAkis, { level: 4, sahip: 3 });
  });
  if (EKRAN) {
    await p.evaluate(async () => { for (const k of ['harita-parca-1', 'harita-parca-2', 'harita-parca-3', 'harita-isik']) delete GORSEL[k]; HRT.oyun(3, [1, 2]); HRT.hepsiGoruldu(); await HRT.kare(3); HRT.bekci(); HRT.bossOldur(150, 0); await HRT.bekle(600); });
    await p.screenshot({ path: path.join(EKRAN, 'G6-dunyada-parca-yedek-emoji.png') });
  }
  await p.close();
  sina('E4 SND3 anahtarları duruyor: liste.js farkı yalnız 5 ekleme (taban kopyasına göre)', () => {
    const taban = process.env.HRT_TABAN_LISTE;
    if (!taban || !fs.existsSync(taban)) { uyari.push('E4: HRT_TABAN_LISTE verilmedi, liste karşılaştırması atlandı'); return; }
    const eski = JSON.parse(fs.readFileSync(taban, 'utf8').match(/= (\{.*\});/)[1]);
    const eklenen = Object.keys(liste).filter((k) => !(k in eski)), silinen = Object.keys(eski).filter((k) => !(k in liste)), degisen = Object.keys(eski).filter((k) => k in liste && String(eski[k]) !== String(liste[k]));
    assert.deepEqual(eklenen.sort(), [...H13].sort()); assert.deepEqual(silinen, []); assert.deepEqual(degisen, []);
  });
}


// Hata ayıklama: HRT_DENEME=<dosya.js> → dosyanın içeriği sayfada (yardımcılar kurulu) async işlev gövdesi olarak koşar, sonucu basılır
if (process.env.HRT_DENEME) {
  const p = await sayfaAc(Number(process.env.HRT_EN) || 390, 740, { dil: process.env.HRT_DIL || 'tr' });
  await yardimciKur3(p);
  const govde = fs.readFileSync(process.env.HRT_DENEME, 'utf8');
  console.log(JSON.stringify(await p.evaluate(`(async () => { ${govde} })()`), null, 1));
  if (process.env.HRT_RESIM) await p.screenshot({ path: process.env.HRT_RESIM });
  console.log(hatalar.join('\n'));
  await b.close(); sunucu.close(); process.exit(0);
}
try {
  if (BOLUMLER.includes('A')) await bolumA();
  if (BOLUMLER.includes('B') && typeof bolumB === 'function') await bolumB();
  if (BOLUMLER.includes('C') && typeof bolumC === 'function') await bolumC();
  if (BOLUMLER.includes('D') && typeof bolumD === 'function') await bolumD();
  if (BOLUMLER.includes('E') && typeof bolumE === 'function') await bolumE();
  if (b) sina('D20 sayfa hatası yok (pageerror ve console.error boş)', () => { assert.deepEqual(hatalar, []); });
} catch (e) {
  sonuclar.push(`✗ beklenmedik hata: ${e.stack || e.message}`);
} finally {
  if (b) await b.close();
  if (sunucu) sunucu.close();
}

console.log(sonuclar.join('\n'));
if (uyari.length) console.log('\nUyarılar:\n' + uyari.map((u) => '  ! ' + u).join('\n'));
const kotu = sonuclar.filter((s) => s.startsWith('✗'));
console.log(kotu.length ? `\n${kotu.length} sınama başarısız.` : `\nTüm sınamalar geçti (${sonuclar.filter((s) => s.startsWith('✓')).length}).`);
process.exit(kotu.length ? 1 : 0);
