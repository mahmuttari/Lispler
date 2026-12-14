// HB4: ana binalara patika (www/zemin-katmani.js, anaBinaPatikalariKur). Düzenleyicide FR ve JP: hb4 patikası var,
// suya girmiyor, ornekler dolu, iki kez çağrılınca sayı değişmiyor; bolum-1'de yok. Çalıştırma: node test/hb4.test.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.m4a': 'audio/mp4', '.webp': 'image/webp' };
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^[/]+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html?duzenle=1`;
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
const hatalar = [], sonuc = [];
const s = (ad, ok) => sonuc.push([ad, !!ok]);

try {
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(() => {
    localStorage.setItem('hayaletAvcilariDil', 'tr');
    localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  });
  await p.route((u) => /gstatic|googleapis|firebase|googlesyndication|doubleclick/.test(u.href), (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => !!window.HaritaDuzenle && window.HaritaDuzenle.hazir && !!window.HaritaYama && typeof window.anaBinaPatikalariKur === 'function', null, { timeout: 30000 });

  const olc = (a) => p.evaluate(async (a) => {
    localStorage.removeItem('hyama:' + a);
    await HaritaDuzenle.haritaAc(a);
    const hb4 = () => ((game._zeminKatmani && game._zeminKatmani.patikalar) || []).filter((q) => q && q.hb4);
    const L = hb4();
    const su = (q) => typeof collidesWaters === 'function' && collidesWaters(q.x, q.y, 0);
    const suda = L.some((yol) => (yol.ornekler || []).concat(yol.noktalar || []).some(su));
    const dolu = L.every((yol) => Array.isArray(yol.ornekler) && yol.ornekler.length > 1);
    const bicim = L.every((yol) => yol.gen === 38 && yol.patika === true && Array.isArray(yol.noktalar) && yol.noktalar.length >= 4 && yol.noktalar.length <= 6);
    const imza = JSON.stringify(L.map((yol) => yol.noktalar));
    anaBinaPatikalariKur();
    const ara = hb4().length;
    anaBinaPatikalariKur();
    const L2 = hb4();
    return { anahtar: HaritaYama.anahtar(), adet: L.length, suda, dolu, bicim, ara, sonra: L2.length, ayni: imza === JSON.stringify(L2.map((yol) => yol.noktalar)) };
  }, a);

  for (const kod of ['FR', 'JP']) {
    const r = await olc('tur-' + kod);
    s(`${kod}: harita açıldı (${r.anahtar})`, r.anahtar === 'tur-' + kod);
    s(`${kod}: hb4 işaretli en az 1 patika var (${r.adet})`, r.adet >= 1 && r.adet <= 16);
    s(`${kod}: hiçbir hb4 patikası suya girmiyor`, !r.suda);
    s(`${kod}: her patikanın ornekler alanı dolu`, r.dolu);
    s(`${kod}: patika biçimi (gen 38, patika, 4-6 nokta)`, r.bicim);
    s(`${kod}: iki kez çağrılınca sayı değişmiyor (${r.adet} → ${r.ara} → ${r.sonra})`, r.ara === r.adet && r.sonra === r.adet && r.ayni);
  }

  const k = await olc('bolum-1');
  s(`bolum-1: hb4 patikası yok (${k.adet})`, k.anahtar === 'bolum-1' && k.adet === 0 && k.sonra === 0);

  let rastgele = false;
  for (const ad of ['zemin-katmani.js', 'harita-yama.js', 'harita-duzenle.js']) {
    if (/Math\.random\s*\(/.test(fs.readFileSync(path.join(WWW, ad), 'utf8'))) rastgele = true;
  }
  s('kaynakta Math.random çağrısı yok', !rastgele);
  s('sayfa hatası yok', hatalar.length === 0);
} catch (e) {
  s('sınama çalıştı: ' + (e && e.message), false);
} finally { await b.close(); sunucu.close(); }
let k = 0; for (const [ad, ok] of sonuc) { console.log(`${ok ? '✓' : '✗'} ${ad}`); if (!ok) k++; }
if (hatalar.length) console.log(hatalar.join('\n'));
console.log(k ? `HATA: ${k} sınama` : `TAMAM: ${sonuc.length} sınama`); process.exit(k ? 1 : 0);
