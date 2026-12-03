// Hayalet Avcıları: TAM İŞLEV SINAMASI (araclar/deneme-sinama.js). Denemeyi geçici klasöre derler, Playwright Chromium'da açar,
// window.__denemeSinama() ile oyunun bütün işlevlerini sınar; ❌ varsa kırmızı biter.
// Çalıştırma: node hayalet-avcilari/test/tam-sinama.test.mjs   (FILTRE=regex ile yalnız eşleşen maddeler)
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const t0 = Date.now();
const gecici = fs.mkdtempSync(path.join(os.tmpdir(), 'tam-sinama-'));
const DENEME = path.join(gecici, 'deneme');
execFileSync('python3', [path.join(KOK, 'araclar', 'deneme_hazirla.py'), DENEME, path.join(KOK, 'www')], { stdio: 'pipe' });

const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4', '.mp3': 'audio/mpeg' };
const sunucu = http.createServer((q, r) => {
  const f = path.join(DENEME, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(DENEME) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;

const sonuclar = [];
function sina(ad, fn) { try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); } }

const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
const p = await b.newPage({ viewport: { width: 844, height: 390 } });
await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); });
await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
let rapor = null;
try {
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof window.__denemeSinama === 'function' && typeof startGame === 'function', null, { timeout: 30000 });
  await p.waitForTimeout(1500);
  rapor = await p.evaluate((f) => window.__denemeSinama(f ? { filtre: f } : undefined), process.env.FILTRE || null);
} catch (e) { sonuclar.push('✗ düzenek çalışmadı: ' + e.message.split('\n')[0]); }

if (rapor) {
  rapor.maddeler.forEach((m, i) => console.log(`${{ gecti: '✅', kaldi: '❌', atlandi: '⏭' }[m.durum]} ${i + 1}. ${m.ad}${m.not ? ' — ' + m.not : ''}`));
  console.log(`\n${rapor.gecti}/${rapor.maddeler.length} geçti, ${rapor.kaldi} kaldı, ${rapor.atlandi} atlandı`);
  sina('sınama en az 40 madde içerir', () => { if (!process.env.FILTRE && rapor.maddeler.length < 40) throw new Error('madde sayısı ' + rapor.maddeler.length); });
  sina('hiçbir madde ❌ kalmadı', () => { if (rapor.kaldi) throw new Error(rapor.kaldi + ' madde kaldı: ' + rapor.maddeler.filter((m) => m.durum === 'kaldi').map((m) => m.ad).join(' | ')); });
  // Sınama sonrası kullanıcı kaydı eski haline döner
  const durum = await p.evaluate(() => ({ menu: document.getElementById('screen-menu').classList.contains('active'), dil: DIL, rtl: document.documentElement.dir }));
  sina('sınama sonunda menüde, dil tr, yön ltr', () => { if (!durum.menu || durum.dil !== 'tr' || durum.rtl === 'rtl') throw new Error(JSON.stringify(durum)); });
}
await b.close(); sunucu.close(); fs.rmSync(gecici, { recursive: true, force: true });
console.log(sonuclar.join('\n'));
console.log(`süre: ${Math.round((Date.now() - t0) / 1000)} sn`);
process.exit(sonuclar.some((s) => s.startsWith('✗')) ? 1 : 0);
