// Hayalet Avcıları — ULK2 ülke kutlama kartı (kullanıcı, 5 Aralık 2026: "her ülke sonunda o ülkeye özel bir kutlama görseli de olsun;
// havai fişeğin hemen sonrasında bir cümle bravo"; "Kutlama kartları devam etsin"). Sınanan: (1) 51 ülkenin her birinin kartı
// (kutlama-<KOD>.webp, 512×512) listede ve diskte, bravo sözcüğü var; (2) kart ülkeyle birlikte tembel yüklenir (başka ülkenin kartı
// indirilmez); (3) ülke bitince kart açılır: resim, bravo, oyun dilinde cümle, köşede damga; uçak kart kapanınca (TUR_KART_MS) kalkar;
// (4) resim yoksa eski damga perdesi (TUR_DAMGA_MS); (5) TR 390 px açık ve AR 340 px'te taşma yok, çevrilmemiş anahtar yok.
// Ekran görüntüleri test/ekran/ulk2-*.png. Çalıştırma: node test/ulk2.test.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const WWW = path.join(KOK, 'www');
const EKRAN = path.join(KOK, 'test', 'ekran'); fs.mkdirSync(EKRAN, { recursive: true });
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4', '.glb': 'model/gltf-binary' };
const sonuclar = [];
let basarisiz = 0;
function sina(ad, fn) { try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { basarisiz++; sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); } }
const istenen = [];
const sunucu = http.createServer((q, r) => {
  const yol = decodeURIComponent(new URL(q.url, 'http://x').pathname);
  if (/\/kutlama-[A-Z]{2}\.webp$/.test(yol)) istenen.push(yol.split('/').pop());
  const f = path.join(WWW, yol.replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const hatalar = [];

async function sayfa(dil, gen, koyu) {
  const p = await b.newPage({ viewport: { width: gen, height: 760 }, deviceScaleFactor: 1, colorScheme: koyu ? 'dark' : 'light' });
  p.on('pageerror', (e) => hatalar.push(dil + ': ' + (e.stack || e.message)));
  await p.addInitScript((dil) => { localStorage.setItem('hayaletAvcilariDil', dil); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); }, dil);
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(`http://127.0.0.1:${sunucu.address().port}/index.html`, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof turUlkesiBitti === 'function');
  await p.waitForTimeout(2500);
  return p;
}
// Ülkeyi başlat, kartının yüklenmesini bekle, ülkeyi bitir; kart anındaki ölçüler
const kartAni = (p, sira) => p.evaluate(async (sira) => {
  const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
  save.dunyaTuru = { acik: sira + 1, damgalar: {}, bitti: 0 };
  startGame({ tur: true, ulke: sira }); game.player.invuln = 1e9;
  const u = ulkeSirada(sira);
  for (let i = 0; i < 100 && !kutlamaKartSrc(u); i++) await bekle(100);
  turUlkesiBitti();
  await bekle(900); // açılış animasyonları bitsin
  const el = document.getElementById('tur-damga'), kart = el.querySelector('.tur-kutlama-kart');
  const kutu = (s) => { const e = el.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right), Math.round(r.top), Math.round(r.bottom)]; };
  return { kod: u.kod, ad: u.ad, aktif: el.classList.contains('active'), kart: !!kart, resim: !!(kart && kart.querySelector('img').complete && kart.querySelector('img').naturalWidth === 512),
    bravo: kart ? kart.querySelector('.tur-kutlama-bravo').textContent : '', cumle: kart ? kart.querySelector('.tur-kutlama-cumle').textContent : '',
    damga: !!el.querySelector('.tur-kutlama-damga .damga-svg'), kutuKart: kutu('.tur-kutlama-kart'), kutuCumle: kutu('.tur-kutlama-cumle'), kutuBravo: kutu('.tur-kutlama-bravo'),
    bekleMs: game._turBekleMs, gen: innerWidth, tasma: document.documentElement.scrollWidth > innerWidth };
}, sira);

try {
  // (1) dosyalar ve sözlük
  const liste = fs.readFileSync(path.join(WWW, 'gorsel', 'liste.js'), 'utf8');
  const kodlar = [...fs.readFileSync(path.join(WWW, 'ulkeler.js'), 'utf8').matchAll(/\bU\("([A-Z]{2})"/g)].map((m) => m[1]);
  const dt = fs.readFileSync(path.join(WWW, 'dunya-turu.js'), 'utf8');
  sina(`(1) ${kodlar.length} ülkenin kartı listede ve diskte (512×512), bravo sözcüğü var`, () => {
    assert.equal(kodlar.length, 51);
    for (const k of kodlar) {
      assert.ok(liste.includes(`"kutlama-${k}": [ 512, 512 ]`) || liste.includes(`"kutlama-${k}": [512, 512]`), k + ' listede yok');
      assert.ok(fs.existsSync(path.join(WWW, 'gorsel', `kutlama-${k}.webp`)), k + ' dosyası yok');
      assert.ok(new RegExp(`\\b${k}: "[^"]+"`).test(dt), k + ' bravo yok');
    }
  });

  const p = await sayfa('tr', 390, false);
  const tr = await kartAni(p, 1);
  await p.screenshot({ path: path.join(EKRAN, 'ulk2-tr-390.png') });
  sina(`(2) kart ülkeyle tembel yüklenir: istenen ${JSON.stringify([...new Set(istenen)])}`, () => {
    const u = [...new Set(istenen)];
    assert.ok(u.includes('kutlama-TR.webp'));
    assert.ok(u.length <= 2, 'başka ülkelerin kartı da indirildi'); // TR + sıradaki (UA) ön yüklemesi
  });
  sina(`(3) TR kartı: ${tr.bravo} / "${tr.cumle}", damga köşede, uçak ${tr.bekleMs} ms sonra`, () => {
    assert.ok(tr.aktif && tr.kart && tr.resim && tr.damga, JSON.stringify(tr));
    assert.equal(tr.bravo, 'Aferin!'); assert.equal(tr.cumle, 'Türkiye hayaletlerden kurtuldu!');
    assert.equal(tr.bekleMs, 2800);
    assert.ok(!tr.tasma && tr.kutuKart[0] >= 0 && tr.kutuKart[1] <= tr.gen, JSON.stringify(tr.kutuKart));
  });
  const zaman = await p.evaluate(async () => {
    const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
    const d = document.getElementById('tur-damga'), g = document.getElementById('tur-gecis');
    await bekle(1100); const a = { kart: d.classList.contains('active'), ucak: g.classList.contains('active') }; // 2,0 sn
    await bekle(1000); const c = { kart: d.classList.contains('active'), ucak: g.classList.contains('active') }; // 3,0 sn
    return { a, c };
  });
  sina(`(3b) 2 sn'de kart açık, uçak yok; 3 sn'de kart kapalı, uçak yolda: ${JSON.stringify(zaman)}`, () => {
    assert.deepEqual(zaman.a, { kart: true, ucak: false }); assert.deepEqual(zaman.c, { kart: false, ucak: true });
  });
  const yedek = await p.evaluate(async () => {
    endGame(false);
    save.dunyaTuru = { acik: 4, damgalar: {}, bitti: 0 };
    startGame({ tur: true, ulke: 3 }); game.player.invuln = 1e9;
    const u = ulkeSirada(3); delete GORSEL['kutlama-' + u.kod]; const _g = window.turGorselSrc; window.turGorselSrc = (k) => (k.startsWith('kutlama-') ? '' : _g(k));
    const kart = damgaGoster(u); const el = document.getElementById('tur-damga');
    const r = { kart, eski: !!el.querySelector(':scope > .tur-damga-kutu .damga-svg'), yeniKart: !!el.querySelector('.tur-kutlama-kart') };
    window.turGorselSrc = _g; endGame(false); return r;
  });
  sina('(4) resim yoksa eski damga perdesi açılır', () => assert.deepEqual(yedek, { kart: false, eski: true, yeniKart: false }));
  await p.close();

  const pa = await sayfa('ar', 340, true);
  const ar = await kartAni(pa, 7); // 7. ülke, arapça arayüzde
  await pa.screenshot({ path: path.join(EKRAN, 'ulk2-ar-340.png') });
  sina(`(5) AR 340 px koyu: "${ar.cumle}" taşmaz, anahtar çevrili`, () => {
    assert.ok(ar.kart && ar.resim, JSON.stringify(ar));
    assert.ok(!ar.cumle.includes('hayaletlerden'), 'çevrilmemiş: ' + ar.cumle);
    assert.ok(!ar.tasma && ar.kutuKart[0] >= 0 && ar.kutuKart[1] <= ar.gen && ar.kutuCumle[1] <= ar.gen, JSON.stringify(ar));
  });
  await pa.close();
  sina('sayfa hatası yok', () => assert.deepEqual(hatalar, []));
} finally {
  await b.close(); sunucu.close();
}
console.log(sonuclar.join('\n'));
if (basarisiz) { console.log(`KALDI: ${basarisiz}`); process.exit(1); }
console.log(`TAMAM: ${sonuclar.length} sınama`);
