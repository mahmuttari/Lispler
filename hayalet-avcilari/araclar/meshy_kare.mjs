// Hayalet Avcıları MSH5: avcıların DURAĞAN Meshy kareleri (kredisiz araç; Meshy'ye istek atmaz).
// Oyunun kendi UcAvci çizimini (Meshy GLB + imza silah GLB) headless Chromium'da çalıştırır; her (karakter, kostüm) modeli için oyun
// kamerasında varsayılan duruşta (bekleme, nişansız, bakış 0,5, şeffaf zemin) bir kare üretir, www/gorsel/meshy-<model>.webp olarak
// kaydeder (~256 px yükseklik), liste.js'e ve www/gorsel/meshy-kare.js'e (yerleşim ölçüleri) yazar.
// Bu bir MODELİN render'ıdır: elle ya da kodla çizim yapılmaz. 3D çizilemediğinde (model yükleniyor, 3D kapalı, WebGL yok)
// game.js drawCharacter bu kareyi (sola bakarken aynalı) çizer.
// Kullanım: node araclar/meshy_kare.mjs        (Playwright + Chromium + Pillow gerekir; ağ gerekmez)
// MSH6: ayrıca her model için kare tablosu (www/gorsel/meshy-atlas-<model>.webp; MESHY_ATLAS): 3D açılamayan cihazda avcı yürür,
// döner ve ateş eder (5 yön, sola bakışlar aynalı).
// Yeni model eklenince ya da kamera/ışık değişince yeniden çalıştırılır.
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const WWW = path.join(KOK, 'www');
const { chromium } = await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs').href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4', '.glb': 'model/gltf-binary' };
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 800, height: 600 } });
p.on('pageerror', (e) => console.log('SAYFA HATASI', e.message));
await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); });
await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
await p.goto(`http://127.0.0.1:${sunucu.address().port}/index.html`, { waitUntil: 'load' });
await p.waitForFunction(() => typeof startGame === 'function' && !!window.UcAvci && window.UcAvci.hazir === true, null, { timeout: 30000 });

const BOYUT = 512; // pişirme tuvali; kırpılan kare ~400 px yükseklikte, sonra 256'ya küçülür
const sonuc = await p.evaluate(async (BOYUT) => {
  const T = window.UcAvci._test;
  const kareler = {}, esleme = {};
  const karakterler = [...Object.keys(CHARACTERS), 'bot'];
  // Her (karakter, kostüm) çiftinin modeli; aynı modeli kullananlar tek kareyi paylaşır
  const isler = [];
  for (const k of karakterler) {
    const n = k === 'bot' ? 1 : (COSTUMES[k] || []).length;
    for (let i = 0; i < n; i++) { const m = T.modelAnahtar(k, i); esleme[`${k}|${i}`] = m; if (!isler.some((x) => x.m === m)) isler.push({ k, i, m }); }
  }
  // Önce bütün modelleri yükle (rigAl hazır değilken null döner ve yüklemeyi başlatır), sonra imza silah GLB'lerini bekle
  for (const { k, i } of isler) T.rigAl(k, i, '');
  await Promise.all(isler.map(({ k }) => T.avciGlbBekle(k)));
  for (const { k, i } of isler) if (!T.rigAl(k, i, '')) throw new Error('model yüklenemedi: ' + k + ' ' + i);
  await T.silahBekle();
  await new Promise((r) => setTimeout(r, 300));
  for (const { k, i, m } of isler) kareler[m] = T.meshyKare(k, i, BOYUT);
  // MSH6: WebGL'siz cihazlar için kare tablosu (5 yön × bekleme, 4 yürüme, atış); 256 px pişirme
  const atlaslar = {};
  for (const { k, i, m } of isler) atlaslar[m] = T.meshyAtlas(k, i, 256);
  return { kareler, esleme, atlaslar };
}, BOYUT);

const gecici = fs.mkdtempSync(path.join(os.tmpdir(), 'meshy-kare-'));
for (const [m, k] of Object.entries(sonuc.kareler)) {
  fs.writeFileSync(path.join(gecici, m + '.png'), Buffer.from(k.png.split(',')[1], 'base64'));
  delete k.png;
}
for (const [m, a] of Object.entries(sonuc.atlaslar)) {
  fs.writeFileSync(path.join(gecici, 'atlas-' + m + '.png'), Buffer.from(a.png.split(',')[1], 'base64'));
  delete a.png;
}
const girdi = path.join(gecici, 'girdi.json');
fs.writeFileSync(girdi, JSON.stringify(sonuc));
const r = spawnSync('python3', [path.join(KOK, 'araclar', 'meshy_kare_yaz.py'), girdi, gecici], { stdio: 'inherit' });
await b.close(); sunucu.close();
fs.rmSync(gecici, { recursive: true, force: true });
process.exit(r.status || 0);
