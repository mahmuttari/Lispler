// Hayalet Avcıları: deneme sayfasındaki 🧪 Sına / 🔬 Derin raporunun sayfanın veri deposuna ("sinama" koleksiyonu) yazılması.
// Sahte window.claude.use("db") ile: belge biçimi, zaman damgalı kimlik, boyut sınırı, derin sınama kaydı ve depo yokken sessiz atlama.
// Çalıştırma: node test/deneme-kayit.test.mjs   (Playwright + Chromium; deneme_hazirla.py ile geçici deneme derlenir)
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const gecici = fs.mkdtempSync(path.join(os.tmpdir(), 'deneme-kayit-'));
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
async function sayfa(depoVar) {
  const p = await b.newPage({ viewport: { width: 844, height: 390 } });
  p.on('pageerror', (e) => sonuclar.push('✗ sayfa hatası: ' + e.message.split('\n')[0]));
  await p.addInitScript((var_) => {
    localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    if (var_) {
      window.__yazilan = [];
      window.claude = { use: async (ad) => ad !== 'db' ? null : { collection: (k) => ({ doc: (id) => ({ set: async (v) => { window.__yazilan.push({ koleksiyon: k, id, belge: JSON.parse(JSON.stringify(v)) }); } }) }) } };
    }
  }, depoVar);
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof window.__denemeSinama === 'function' && typeof startGame === 'function', null, { timeout: 30000 });
  await p.waitForTimeout(1000);
  return p;
}
try {
  const p = await sayfa(true);
  const tam = await p.evaluate(() => window.__denemeSinama({ filtre: '^Açılış ekranı' }));
  const y = await p.evaluate(() => window.__yazilan);
  sina('tam sınama: tek belge, koleksiyon "sinama", kimlik "s" + zaman damgası', () => {
    assert.equal(y.length, 1); assert.equal(y[0].koleksiyon, 'sinama'); assert.match(y[0].id, /^s[0-9a-z]{6,}$/); assert.equal(tam.kaydedildi, true);
  });
  sina('belge: tür, süre, özet, madde adı/durum/not', () => {
    const d = y[0].belge; assert.equal(d.tur, 'tam'); assert.ok(d.sureMs >= 0 && d.zaman > 1e12);
    assert.equal(d.ozet.toplam, tam.maddeler.length); assert.equal(d.ozet.gecti, tam.gecti); assert.equal(d.ozet.kaldi, tam.kaldi);
    assert.equal(d.maddeler.length, tam.maddeler.length); assert.equal(d.maddeler[0].ad, tam.maddeler[0].ad); assert.equal(d.maddeler[0].durum, tam.maddeler[0].durum);
    assert.equal(typeof d.maddeler[0].not, 'string'); assert.ok(JSON.stringify(d).length <= 200000);
  });
  await p.waitForTimeout(5);
  await p.evaluate(() => window.__denemeSinama({ derinSadece: true, filtre: '^🔬 Ayarlar' }));
  const y2 = await p.evaluate(() => window.__yazilan);
  sina('derin sınama da aynı biçimde kaydedilir (tür "derin"), kimlik ayrı', () => {
    assert.equal(y2.length, 2); assert.equal(y2[1].belge.tur, 'derin'); assert.equal(y2[1].belge.filtre, '^🔬 Ayarlar'); assert.notEqual(y2[0].id, y2[1].id); assert.ok(y2[1].belge.maddeler[0].ad.startsWith('🔬'));
  });
  await p.close();

  const q = await sayfa(false);
  const bos = await q.evaluate(async () => { try { const s = await window.__denemeSinama({ filtre: '^Açılış ekranı' }); return { ok: true, gecti: s.gecti, kay: s.kaydedildi }; } catch (e) { return { ok: false, hata: String(e) }; } });
  sina('depo yokken sınama aynen çalışır, kayıt sessizce atlanır', () => { assert.equal(bos.ok, true, JSON.stringify(bos)); assert.equal(bos.kay, false); });
  await q.close();

  const r = await sayfa(false);
  await r.evaluate(() => { window.claude = { use: async () => { throw new Error('db yok'); } }; });
  const hata = await r.evaluate(async () => { try { const s = await window.__denemeSinama({ filtre: '^Açılış ekranı' }); return { ok: true, kay: s.kaydedildi }; } catch (e) { return { ok: false, hata: String(e) }; } });
  sina('db.use hata verse de sınama kırılmaz', () => { assert.equal(hata.ok, true, JSON.stringify(hata)); assert.equal(hata.kay, false); });
} catch (e) { sonuclar.push('✗ düzenek: ' + e.message.split('\n')[0]); }
await b.close(); sunucu.close(); fs.rmSync(gecici, { recursive: true, force: true });
console.log(sonuclar.join('\n'));
process.exit(sonuclar.some((s) => s.startsWith('✗')) ? 1 : 0);
