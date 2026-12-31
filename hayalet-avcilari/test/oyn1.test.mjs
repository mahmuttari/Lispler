// Hayalet Avcıları OYN1: çevrimiçi istemci yeni bölümü karelere bölerek ve ısıtarak kurar (kullanıcı, 6 Aralık 2026 çevrimiçi
// deneme: "oyunda ağırlaşmalar oluyor, ekranda harita aniden yükleniyor").
// 1) clientApplyLevelParcali eşzamanlı clientApplyLevel ile aynı haritayı kurar; hiçbir görev eşiği aşmaz
// 2) uzaktaki oyuncuların avcısı yüklemede önden çizilir (ilkCizimIsitAdim)
// 3) yeni oyun (startGame) süren parçalı yüklemeyi iptal eder; durum iletisi parçalı yolu kullanır
// Çalıştırma: node test/oyn1.test.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const WWW = path.join(KOK, 'www');
const ESIK_MS = 80; // bas2 ile aynı (yazılım GL)
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4', '.glb': 'model/gltf-binary' };
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const sonuclar = [], hatalar = [];
function sina(ad, fn) { try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); } }

const kaynak = fs.readFileSync(path.join(WWW, 'game.js'), 'utf8');
sina('durum iletisi bölüm farkında parçalı yolu çağırır', () => {
  assert.match(kaynak, /st\.lvl !== game\.level\) clientApplyLevelParcali\(st\.lvl\)/);
  assert.match(fs.readFileSync(path.join(WWW, 'dunya-turu.js'), 'utf8'), /clientApplyLevelParcali\(lvl\)/);
});

const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  const p = await b.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 1 });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(() => {
    localStorage.setItem('hayaletAvcilariDil', 'tr');
    localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(`http://127.0.0.1:${sunucu.address().port}/index.html`, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof clientApplyLevelParcali === 'function');
  await p.waitForTimeout(2500);
  const r = await p.evaluate(async () => {
    const bekle = (ms) => new Promise((s) => setTimeout(s, ms));
    const rep = (k, v) => (typeof k === 'string' && k[0] === '_' ? undefined : v);
    const ozet = () => JSON.stringify([game.walls, game.waters, game.spikes, game.lavas], rep);
    const sonuc = {};
    // 1) eşzamanlı ve parçalı aynı harita
    // çevrimiçide yolculuk haritası yok (klasik harita): iki kurulum da aynı kipte, startGame'den sonra istemci kipine geçilerek
    startGame(); { const m = online.mode; online.mode = 'client'; clientApplyLevel(3); online.mode = m; } const A = ozet();
    startGame();
    // 2) uzak oyuncu ısıtması: çevrimiçi istemci gibi
    const eskiMod = online.mode, eskiUzak = online.remotePlayers;
    online.mode = 'client'; online.remotePlayers = { uzak1: { charKey: 'veryi', costumeIdx: 0, x: 500, y: 500, gun: '' } };
    const cizilen = []; const eskiCiz = window.drawCharacter;
    window.drawCharacter = function (...a) { cizilen.push(a[13]); return eskiCiz.apply(this, a); };
    for (let i = 0; i < 100 && !(window.UcAvci && UcAvci.hazir); i++) await bekle(100);
    clientApplyLevelParcali(3);
    sonuc.hemen = { level: game.level, yukle: game._yukle };
    for (let i = 0; i < 300 && game._yukle; i++) await bekle(20);
    window.drawCharacter = eskiCiz; online.mode = eskiMod; online.remotePlayers = eskiUzak;
    sonuc.bitti = !game._yukle; sonuc.esit = ozet() === A; if (!sonuc.esit) { const Bz = JSON.parse(ozet()), Az = JSON.parse(A); sonuc.fark = Az.map((x, i) => (JSON.stringify(x) === JSON.stringify(Bz[i]) ? 'aynı' : `${x.length}/${Bz[i].length} ` + String(JSON.stringify(x.find((e, j) => JSON.stringify(e) !== JSON.stringify(Bz[i][j])))).slice(0, 200) + ' ≠ ' + String(JSON.stringify(Bz[i].find((e, j) => JSON.stringify(e) !== JSON.stringify(x[j])))).slice(0, 200))); } sonuc.olcum = game._yukleOlcum; sonuc.uzakCizildi = cizilen.includes('uzak1');
    sonuc.ucHazir = !!(window.UcAvci && UcAvci.hazir);
    // 3) yeni oyun süren yüklemeyi iptal eder
    startGame(); const B = ozet();
    clientApplyLevelParcali(4); startGame();
    sonuc.iptalHemen = { yukle: game._yukle, level: game.level };
    await bekle(1500);
    sonuc.iptalSonra = { level: game.level, esit: ozet() === B };
    game.running = false;
    return sonuc;
  });
  sina('parçalı kurulum hemen bölümü değiştirir ve yükleme bayrağını açar', () => { assert.equal(r.hemen.level, 3); assert.equal(r.hemen.yukle, true); });
  sina('parçalı kurulum biter ve eşzamanlı kurulumla aynı haritayı verir', () => { assert.ok(r.bitti, 'bitmedi'); assert.ok(r.esit, 'harita farklı ' + JSON.stringify(r.fark)); });
  sina(`hiçbir görev ${ESIK_MS} ms'yi aşmaz`, () => { assert.ok(r.olcum && r.olcum.adim > 3, JSON.stringify(r.olcum)); assert.ok(r.olcum.enUzunGorev < ESIK_MS, JSON.stringify(r.olcum)); });
  sina('uzaktaki oyuncunun avcısı yüklemede önden çizildi', () => { assert.ok(r.ucHazir, '3D avcı hazır değil'); assert.ok(r.uzakCizildi); });
  sina('startGame süren parçalı yüklemeyi iptal eder', () => {
    assert.deepEqual(r.iptalHemen, { yukle: false, level: 1 });
    assert.equal(r.iptalSonra.level, 1); assert.ok(r.iptalSonra.esit, 'eski yükleme haritayı değiştirdi');
  });
  sina('sayfa hatası yok', () => assert.deepEqual(hatalar, []));
} finally { await b.close(); sunucu.close(); }
console.log(sonuclar.join('\n'));
if (sonuclar.some((s) => s.startsWith('✗'))) process.exit(1);
