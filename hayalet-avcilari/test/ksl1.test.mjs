// Hayalet Avcıları KSL1: hafif kasılmaların tespiti (kullanıcı, 7 Aralık 2026: "bazen hafif kasılmalar takılmalar oluyor bunları nasıl tespit").
// www/kayit.js: göreli kare eşiği (olağan karenin 3 katı, en az 25 ms) "kasılma" satırı + nedeni; çevrimiçinde durum aralığı, tampon boşalması,
// sıçrayan nesne ölçümü; T tuşu ve ⏸ menüsündeki "🐢 Az önce takıldı" son 5 sn'yi "işaret" satırına döker. Çalıştırma: node test/ksl1.test.mjs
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

const ks = fs.readFileSync(path.join(WWW, 'kayit.js'), 'utf8');
sina('işaret acil (oturumu gönderir), kasılma tek başına göndermez; özet ağ ölçümünü taşır', () => {
  assert.ok(/const ACIL = \{[^}]*"işaret": 1/.test(ks));
  assert.ok(!/"kasılma": 1/.test(ks));
  assert.ok(/agOzeti\(\) \+ durum\(\)/.test(ks));
  assert.ok(/if \(kasSay >= 3 \|\| ag\.sic >= 3\) sorunIsaretle\(\)/.test(ks));
});
sina('okuyucu yeni türleri sayar; 5 dilde çeviri var; Math.random yok', () => {
  assert.ok(/"işaret", "takılma", "kasılma"/.test(fs.readFileSync(path.join(KOK, 'araclar', 'kayit_oku.mjs'), 'utf8')));
  for (const d of ['en', 'es', 'ar', 'hi', 'zh']) { const s = fs.readFileSync(path.join(WWW, 'i18n', d + '.js'), 'utf8'); assert.ok(s.includes('"🐢 Az önce takıldı":') && s.includes('"🐢 Takılma işaretlendi, teşekkürler!":'), d); }
  assert.ok(!/Math\.random/.test(ks));
});

const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const hatalar = [];
try {
  const p = await b.newPage({ viewport: { width: 844, height: 390 } });
  p.on('pageerror', (e) => hatalar.push(String(e)));
  await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => window.oyunKaydi && document.getElementById('btn-takildi'));
  const r1 = await p.evaluate(async () => {
    const bekle = (ms) => new Promise((s) => setTimeout(s, ms));
    const mesgul = (ms) => { const t0 = performance.now(); while (performance.now() - t0 < ms) {} };
    startGame({});
    await bekle(2500); // olağan kare süresi otursun
    const once = oyunKaydi.liste().length;
    await new Promise((s) => requestAnimationFrame(() => { mesgul(95); s(); }));
    await bekle(800);
    const yeni = () => oyunKaydi.liste().slice(once).map((s) => s[2] + '|' + s[3]);
    const kasilma = yeni().filter((s) => s.startsWith('kasılma|'));
    await new Promise((s) => requestAnimationFrame(() => { mesgul(260); s(); }));
    await bekle(800);
    const takilma = yeni().filter((s) => s.startsWith('takılma|'));
    return { kasilma, takilma };
  });
  sina('95 ms kare "kasılma" olarak, olağan kare süresi ve bağlamla yazılır', () => {
    assert.ok(r1.kasilma.length >= 1, JSON.stringify(r1));
    assert.match(r1.kasilma[0], /kasılma\|\d+ ms kare \(olağan [\d.]+ ms\) \(bölüm/);
  });
  sina('260 ms kare "takılma" olarak yazılır, uzun kare ölçerin nedeni eklenir', () => {
    assert.ok(r1.takilma.length >= 1, JSON.stringify(r1));
    assert.match(r1.takilma[0], /takılma\|\d+ ms kare \(bölüm .*\) — /);
  });

  await p.keyboard.press('t');
  await p.waitForTimeout(300);
  const r2 = await p.evaluate(() => ({ son: oyunKaydi.liste().filter((s) => s[2] === 'işaret').map((s) => s[3]), toast: document.body.innerText.includes('Takılma işaretlendi') }));
  sina('T tuşu son 5 sn dökümünü "işaret" satırına yazar, oyuncuya teşekkür eder', () => {
    assert.equal(r2.son.length, 1, JSON.stringify(r2));
    assert.match(r2.son[0], /oyuncu takılma işaretledi \(T tuşu\), son 5 sn: kasılan kare [1-9]\d* \[−[\d.]+ sn \d+ ms/);
    assert.ok(r2.toast);
  });

  // çevrimiçi istemci: durum aralığı ve sıçrayan nesne
  const r3 = await p.evaluate(async () => {
    const bekle = (ms) => new Promise((s) => setTimeout(s, ms));
    await bekle(1100);
    game.paused = true; // oyun mantığı durur; ölçüm oyun sürerken (running) yapılır
    online.uid = 'BenimUid0000000000000000000a'; online.roomId = 'K7PQ2X'; online.mode = 'client'; online.ayriliyor = false;
    online.cachedRoom = { hostUid: 'KurucuUid000000000000000000b', players: {} };
    const g = { _idx: 9001, x: 300, y: 300, hp: 1, maxHp: 1, size: 40 };
    game.ghosts = [g];
    let kos = true;
    (function yuru() { if (!kos) return; g.x += 2; requestAnimationFrame(yuru); })();
    for (let i = 0; i < 6; i++) { durumGeldi(null); await bekle(100); }
    await bekle(450); durumGeldi(null);
    await bekle(300);
    g.x += 90; // sıçrama
    await bekle(300);
    kos = false;
    const ok = oyunKaydi.isaretle('sınama');
    const son = oyunKaydi.liste().filter((s) => s[2] === 'işaret').map((s) => s[3]).pop();
    online.mode = null; online.roomId = null; game.ghosts = []; game.running = false;
    return { ok, son };
  });
  sina('istemcide işaret durum aralığını ve sıçramayı gösterir', () => {
    assert.ok(r3.ok, JSON.stringify(r3));
    const m = /durum aralığı en uzun (\d+) ms/.exec(r3.son); assert.ok(m && +m[1] >= 400, r3.son);
    assert.match(r3.son, /sıçrama [1-9]\d* \(en büyük (8\d|9\d|1\d\d) px\)/);
  });

  const r4 = await p.evaluate(async () => {
    const bekle = (ms) => new Promise((s) => setTimeout(s, ms));
    await bekle(1100);
    startGame({}); await bekle(300);
    pauseGame(); await bekle(200);
    const d = document.getElementById('btn-takildi');
    const gorunur = !!d && d.offsetParent !== null, yazi = d.textContent, sira = d.nextElementSibling && d.nextElementSibling.textContent;
    d.click();
    const son = oyunKaydi.liste().filter((s) => s[2] === 'işaret').map((s) => s[3]).pop();
    return { gorunur, yazi, sira, son, kapali: d.disabled };
  });
  sina('⏸ menüsünde "🐢 Az önce takıldı" Kayıtlar\'ın üstünde; basınca menü öncesi işaretlenir', () => {
    assert.ok(r4.gorunur, JSON.stringify(r4)); assert.equal(r4.yazi, '🐢 Az önce takıldı'); assert.equal(r4.sira, '📋 Kayıtlar');
    assert.match(r4.son, /\(duraklat menüsü\)/); assert.ok(r4.kapali);
  });
  sina('sayfa hatası yok', () => assert.deepEqual(hatalar, []));
} finally { await b.close(); sunucu.close(); }
console.log(sonuclar.join('\n'));
const kalan = sonuclar.filter((s) => s.startsWith('✗')).length;
console.log(kalan ? `\n${kalan} başarısız` : `\n${sonuclar.length}/${sonuclar.length} geçti`);
process.exit(kalan ? 1 : 0);
