// Hayalet Avcıları VSL2 (YEREL-TAM B2): "Veryi silah takınca elinde hâlâ çekiç" — çalışan oyunda denetim.
// Bulgu: oyun yolu (oyunCiz) silah anahtarını pişmiş kare anahtarına katıyor, oyunda silah değişince elde yeni silah görünür.
// Önizleme yolu ise kimlik başına tek önbellek tutuyordu ve tazeleme koşulunda karakter/kostüm/silah yoktu: aynı tuvalde
// (tek önizleme kimliği) 50 ms içinde silah değişirse eski resim (çekiç) basılıyordu. Artık model anahtarı değişince tazelenir.
// Ölçütler: (a) aynı kimlikle aynı karede beş farklı silah anahtarı beş farklı resim verir (eskiden beşi de çekiç);
// (b) oyunda Veryi'ye envanter silahı takılınca 3D çizime o silahın anahtarı gider, çıkarılınca boş anahtar (kendi çekici);
// (c) sayfa hatası yok.
// Çalıştırma: node test/vsl2.test.mjs   (Playwright + Chromium; ağ gerekmez)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4', '.glb': 'model/gltf-binary', '.ogg': 'audio/ogg' };
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const sonuclar = [];
function sina(ad, fn) { try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); } }

const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
const hatalar = [];
try {
  const p = await b.newPage({ viewport: { width: 900, height: 500 }, deviceScaleFactor: 1 });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(() => {
    localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(`http://127.0.0.1:${sunucu.address().port}/index.html`, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && window.UcAvci && window.UcAvci.hazir, null, { timeout: 30000 });

  // (a) tek tuval, tek önizleme kimliği, aynı karede beş silah
  const a = await p.evaluate(async () => {
    const anahtarlar = ['', 'lazer', 'bazuka', 'pompali', 'baloncuk'];
    const c = document.createElement('canvas'); c.width = 900; c.height = 400; const cx = c.getContext('2d', { willReadFrequently: true });
    let ozet = [];
    for (let t = 0; t < 90; t++) {
      cx.clearRect(0, 0, 900, 400);
      anahtarlar.forEach((g, i) => drawCharacter(cx, 'veryi', 0, 90 + i * 180, 300, 260, 1, 0, 0, 0, g));
      await new Promise((r) => requestAnimationFrame(r));
    }
    ozet = anahtarlar.map((g, i) => { const d = cx.getImageData(i * 180, 0, 180, 400).data; let h = 0, n = 0;
      for (let k = 3; k < d.length; k += 4) if (d[k] > 30) { n++; h = (h * 31 + d[k - 3] * 7 + d[k - 2] * 3 + d[k - 1] + (k >> 2) % 180) | 0; } return n + ':' + h; });
    return ozet;
  });
  sina(`(a) aynı kimlikle aynı karede beş silah beş ayrı resim (${new Set(a).size}/5)`, () => { assert.equal(new Set(a).size, 5, JSON.stringify(a)); });

  // (b) oyunda takılan envanter silahı 3D çizime gider
  const bS = await p.evaluate(async () => {
    save.unlockedChars.veryi = true; save.selectedChar = 'veryi'; save.ownedGuns = save.ownedGuns || {};
    save.ownedGuns.lazer = true; save.ownedGuns.bazuka = true; equipGun('lazer'); startGame();
    for (let i = 0; i < 400 && !(game.running && !game._yukle); i++) await new Promise((r) => setTimeout(r, 50));
    const gorulen = [], asil = window.UcAvci.ciz;
    window.UcAvci.ciz = function (ctx, o) { if (o && o.kimlik === 'ben') gorulen.push(o.gunKey || ''); return asil.apply(this, arguments); };
    const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
    const al = async () => { gorulen.length = 0; await bekle(600); return [...new Set(gorulen)]; };
    const sonuc = { lazer: await al() };
    equipGun('bazuka'); sonuc.bazuka = await al();
    equipGun(''); sonuc.yok = await al();
    window.UcAvci.ciz = asil;
    return sonuc;
  });
  sina(`(b) oyunda Veryi: lazer→${bS.lazer}, bazuka→${bS.bazuka}, silahsız→"${bS.yok}" (kendi çekici)`, () => {
    assert.deepEqual(bS.lazer, ['lazer']); assert.deepEqual(bS.bazuka, ['bazuka']); assert.deepEqual(bS.yok, ['']);
  });
  sina('(c) sayfa hatası yok', () => { assert.deepEqual(hatalar, []); });
} catch (e) {
  sonuclar.push(`✗ akış yarıda kaldı: ${e.message.split('\n')[0]}`);
} finally {
  await b.close(); sunucu.close();
}
sonuclar.forEach((s) => console.log(s));
const kalan = sonuclar.filter((s) => s.startsWith('✗'));
assert.equal(kalan.length, 0, `${kalan.length} sınama başarısız`);
console.log(`TAMAM: ${sonuclar.length} sınama`);
