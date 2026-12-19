// Hayalet Avcıları KYT1: oyun içi kayıt (www/kayit.js). Hatalar, süreçler, takılmalar cihazda tutulur; 📋 Kayıtlar penceresi.
// Çalıştırma: node test/kyt1.test.mjs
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

const html = fs.readFileSync(path.join(WWW, 'index.html'), 'utf8');
sina('kayit.js ilk betiklerden (head) ve iki 📋 Kayıtlar düğmesi', () => {
  assert.ok(html.indexOf('<script src="kayit.js"></script>') > 0 && html.indexOf('kayit.js') < html.indexOf('</head>'));
  assert.equal((html.match(/onclick="kayitlariAc\(\)"/g) || []).length, 2);
});
sina('5 dilde çeviri anahtarları', () => {
  for (const d of ['en', 'es', 'zh', 'hi', 'ar']) {
    const s = fs.readFileSync(path.join(WWW, 'i18n', d + '.js'), 'utf8');
    for (const k of ['📋 Kayıtlar', '📋 Kayıtlar kopyalandı', '📤 Paylaş', '🗑 Temizle']) assert.ok(s.includes(JSON.stringify(k) + ':'), d + ': ' + k);
  }
});
sina('Math.random yok, bildirimler (showToast) kayda girmez', () => {
  const k = fs.readFileSync(path.join(WWW, 'kayit.js'), 'utf8');
  assert.ok(!/Math\.random/.test(k)); assert.ok(!/sar\("showToast"/.test(k));
});

const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  const p = await b.newPage({ viewport: { width: 844, height: 390 } });
  await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => window.oyunKaydi && typeof startGame === 'function' && startGame.__kayit);
  const r = await p.evaluate(async () => {
    const bekle = (ms) => new Promise((s) => setTimeout(s, ms));
    setTimeout(() => { throw new Error('KYT1 deneme hatası'); }, 0);
    Promise.reject(new Error('KYT1 söz reddi'));
    console.error('KYT1 konsol hatası');
    showToast('📋 Kopyalandı: ABC-D23');
    startGame();
    await bekle(400);
    // takılma: oyun sürerken 300 ms ana iş parçacığı meşgul
    game.paused = false; await bekle(100); const t0 = performance.now(); while (performance.now() - t0 < 300) {} await bekle(200);
    game.running = false;
    kayitlariAc();
    const ta = document.getElementById('kayit-metin');
    return { metin: ta.value, gorunur: document.getElementById('kayit-pencere').style.display, kopyalaYazi: document.getElementById('kayit-kopyala').textContent };
  });
  await p.waitForTimeout(2500); // localStorage'a yazılma (2 sn)
  await p.reload({ waitUntil: 'load' });
  await p.waitForFunction(() => window.oyunKaydi);
  const sonra = await p.evaluate(() => { DIL = 'en'; kayitlariAc(); return { metin: oyunKaydi.metin(), baslik: document.getElementById('kayit-baslik').textContent }; });
  sina('oturum ve yükleme süreci yazıldı', () => { assert.match(r.metin, /\[süreç\] oturum başladı/); assert.match(r.metin, /\[süreç\] oyun yüklendi — sürüm \d/); });
  sina('yakalanmamış hata, söz reddi ve console.error yazıldı', () => {
    assert.match(r.metin, /\[hata\] (Uncaught Error: )?KYT1 deneme hatası/); assert.match(r.metin, /\[hata\] söz reddi: Error: KYT1 söz reddi/); assert.match(r.metin, /\[hata\] KYT1 konsol hatası/);
  });
  sina('oyun başı ve ekran geçişi yazıldı', () => { assert.match(r.metin, /\[süreç\] oyun başlıyor/); assert.match(r.metin, /\[ekran\] /); });
  sina('300 ms kare takılma olarak yazıldı (bölüm bağlamıyla)', () => assert.match(r.metin, /\[takılma\] \d{3} ms kare \(bölüm 1/));
  sina('yedek kodu içeren bildirim kayda girmedi', () => assert.ok(!r.metin.includes('ABC-D23')));
  sina('pencere açıldı, düğmeler yazılı', () => { assert.equal(r.gorunur, 'flex'); assert.equal(r.kopyalaYazi, '📋 Kopyala'); });
  sina('yeniden açılışta önceki oturum korunur, yeni oturum ayrı başlar; İngilizce başlık', () => {
    assert.ok(sonra.metin.includes('KYT1 deneme hatası'), 'eski kayıt yok');
    assert.ok((sonra.metin.match(/—— oturum /g) || []).length >= 2, 'oturum ayrımı yok');
    assert.equal(sonra.baslik, '📋 Logs');
  });
} finally { await b.close(); sunucu.close(); }
console.log(sonuclar.join('\n'));
if (sonuclar.some((s) => s.startsWith('✗'))) process.exit(1);
