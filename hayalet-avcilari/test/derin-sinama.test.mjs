// Hayalet Avcıları: DERİN SINAMA (araclar/deneme-sinama.js → D() maddeleri, 🔬 Derin). Her derin madde bir matris sınar
// (karakter × oyun, kostüm, silah, ayar, dil × ekran, bölüm, ülke, boss, mağaza, totem, hikâye, kayıt göçü…).
// Denemeyi geçici klasöre derler, Playwright Chromium'da açar. Dil × ekran maddesi 6 dil × 2 genişlikte (340, 390 px) sayfa
// yeniden yüklenerek koşar. ❌ varsa her madde ve "kalan" öğeleri yazdırılır, kırmızı biter.
// Çalıştırma: node hayalet-avcilari/test/derin-sinama.test.mjs   (FILTRE=regex ile yalnız eşleşen derin maddeler; DILLER=tr,ar)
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
const gecici = fs.mkdtempSync(path.join(os.tmpdir(), 'derin-sinama-'));
const DENEME = path.join(gecici, 'deneme');
execFileSync('python3', [path.join(KOK, 'araclar', 'deneme_hazirla.py'), DENEME, path.join(KOK, 'www')], { stdio: 'pipe' });

const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg' };
const sunucu = http.createServer((q, r) => {
  const f = path.join(DENEME, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(DENEME) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;

const sonuclar = [];
function sina(ad, fn) { try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); } }
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });

async function oturum(dil, genislik, yukseklik) {
  const p = await b.newPage({ viewport: { width: genislik, height: yukseklik } });
  await p.addInitScript((d) => { localStorage.setItem('hayaletAvcilariDil', d); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); }, dil);
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof window.__denemeSinama === 'function' && typeof startGame === 'function', null, { timeout: 30000 });
  await p.waitForTimeout(1500);
  return p;
}
function yazdir(rapor, onek = '') {
  rapor.maddeler.forEach((m, i) => console.log(`${{ gecti: '✅', kaldi: '❌', atlandi: '⏭' }[m.durum]} ${onek}${i + 1}. ${m.ad}${m.not ? ' — ' + m.not : ''}`));
  console.log(`   ${rapor.gecti}/${rapor.maddeler.length} geçti, ${rapor.kaldi} kaldı, ${rapor.atlandi} atlandı\n`);
}

// 1) dil × ekran dışındaki bütün derin maddeler (tr, 844×390)
const diller = (process.env.DILLER || 'tr,en,es,zh,hi,ar').split(',');
let filtre = process.env.FILTRE || null;
try {
  const p = await oturum('tr', 844, 390);
  const sayi = await p.evaluate(() => window.__denemeSinamaDerinSayisi());
  sina('derin sınama en az 15 madde içerir', () => { if (!filtre && sayi < 15) throw new Error('madde sayısı ' + sayi); });
  const f = filtre || '^🔬 (?!Diller)';
  const rapor = await p.evaluate((f2) => window.__denemeSinama({ derinSadece: true, filtre: f2 }), f);
  yazdir(rapor);
  sina('derin maddeler ❌ kalmadı', () => { if (rapor.kaldi) throw new Error(rapor.kaldi + ' madde kaldı: ' + rapor.maddeler.filter((m) => m.durum === 'kaldi').map((m) => m.ad.slice(0, 60)).join(' | ')); });
  const durum = await p.evaluate(() => ({ menu: document.getElementById('screen-menu').classList.contains('active'), dil: DIL, rtl: document.documentElement.dir }));
  sina('sınama sonunda menüde, dil tr, yön ltr', () => { if (!durum.menu || durum.dil !== 'tr' || durum.rtl === 'rtl') throw new Error(JSON.stringify(durum)); });
  await p.close();
} catch (e) { sonuclar.push('✗ düzenek çalışmadı: ' + e.message.split('\n')[0]); }

// 2) dil × ekran: her dil × 340/390 px için sayfa yeniden yüklenir
if (!filtre || /Diller/i.test(filtre)) {
  for (const dil of diller) for (const gen of [340, 390]) {
    try {
      const p = await oturum(dil, gen, 780);
      const rapor = await p.evaluate(() => window.__denemeSinama({ derinSadece: true, filtre: '^🔬 Diller' }));
      console.log(`--- dil ${dil}, ${gen} px`); yazdir(rapor);
      sina(`dil ${dil} @${gen}px: ekranlar temiz`, () => { if (rapor.kaldi) throw new Error(rapor.maddeler.filter((m) => m.durum === 'kaldi').map((m) => m.not.slice(0, 600)).join(' | ')); });
      await p.close();
    } catch (e) { sonuclar.push(`✗ dil ${dil} @${gen}: düzenek çalışmadı: ` + e.message.split('\n')[0]); }
  }
}
await b.close(); sunucu.close(); fs.rmSync(gecici, { recursive: true, force: true });
console.log(sonuclar.join('\n'));
console.log(`süre: ${Math.round((Date.now() - t0) / 1000)} sn`);
process.exit(sonuclar.some((s) => s.startsWith('✗')) ? 1 : 0);
