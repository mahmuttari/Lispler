// TTR1: hikâye sahnesinde ▶ ve avcı her telefon boyunda görünür (yatayda ▶ kutunun altında kalıyordu).
// Çalıştırma: node test/ttr1-hikaye.test.mjs   (PLAYWRIGHT_MODULE, CHROMIUM; EKRAN=klasör verilirse görüntü yazar)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4' };
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;
const sonuclar = [];
function sina(ad, fn) {
  try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); }
}
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--autoplay-policy=no-user-gesture-required'] });
const hatalar = [];
async function sayfaAc(genislik = 390, yukseklik = 844) {
  const p = await b.newPage({ viewport: { width: genislik, height: yukseklik }, deviceScaleFactor: 1 });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof hikayeSahneGoster === 'function' && typeof canliOnizlemeSayisi === 'function');
  return p;
}

const KISA = 'Sandığın içinden eski bir harita çıktı.', UZUN = 'Haritanın parçaları elli bir ülkeye dağılmış; her birini bir hayalet saklıyor, ama hepsi kötü değil, bazıları yalnızca yardım bekliyor. '.repeat(3);
try {
  const p = await sayfaAc(844, 390);
  await p.emulateMedia({ reducedMotion: 'reduce' }); // yazı bir kerede tam gelir
  for (const [w, h] of [[844, 390], [667, 375], [932, 430], [740, 360], [568, 320], [390, 844], [360, 640], [1280, 720]]) {
    await p.setViewportSize({ width: w, height: h });
    for (const [ad, arka, m] of [['resimli', 'hikaye-acilis', KISA], ['resimsiz', '', KISA], ['resimli uzun', 'hikaye-acilis', UZUN]]) for (const yon of ['ltr', 'rtl']) {
      const o = await p.evaluate(async ([arka, m, yon]) => {
        document.documentElement.dir = yon;
        if (_sahne) hikayeSahneKapat();
        hikayeSahneGoster([{ k: 'gezgin', m }], { arka });
        await new Promise((r) => setTimeout(r, 250));
        const kut = (s) => { const e = document.querySelector('#hikaye-sahne ' + s); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, x2: r.right, y2: r.bottom }; };
        const d = kut('.hikaye-ileri'), e = document.elementFromPoint((d.x + d.x2) / 2, (d.y + d.y2) / 2), k = document.querySelector('#hikaye-sahne .hikaye-kutu');
        return { d, a: kut('.hikaye-sahne-avci.bas'), k: kut('.hikaye-kutu'), r: kut('.hikaye-resim'), ust: !!e && !!e.closest('.hikaye-ileri'), tasma: k.scrollHeight - k.clientHeight };
      }, [arka, m, yon]);
      if (process.env.EKRAN && yon === 'ltr') await p.screenshot({ path: path.join(process.env.EKRAN, `ttr1-${w}x${h}-${ad.replace(' ', '-')}.png`) });
      const icinde = (r) => r.y >= o.k.y - 1 && r.y2 <= o.k.y2 + 1 && r.x >= -1 && r.x2 <= w + 1 && r.y2 <= h + 1;
      sina(`${w}x${h} ${yon} ${ad}: ▶ görünür ve tıklanır`, () => assert.ok(o.ust && icinde(o.d), JSON.stringify(o)));
      if (m === KISA) sina(`${w}x${h} ${yon} ${ad}: avcının tamamı görünür, kaydırma yok`, () => assert.ok(icinde(o.a) && o.tasma <= 1, JSON.stringify(o)));
      if (arka) sina(`${w}x${h} ${yon} ${ad}: resim geldi`, () => assert.ok(o.r && o.r.x2 - o.r.x > 100, JSON.stringify(o.r)));
    }
  }
  // Ülke kutlama kartı: resim, bravo, cümle ve damga ekranda; damga yazıya binmez
  await p.evaluate(async () => { document.documentElement.dir = 'ltr'; if (_sahne) hikayeSahneKapat(); for (let i = 0; i < 100 && !(kutlamaKartSrc(ulkeKodla('BR')) && kutlamaKartSrc(ulkeKodla('TR'))); i++) { kutlamaKartSrc(ulkeKodla('BR')); await new Promise((r) => setTimeout(r, 100)); } });
  for (const [w, h] of [[844, 390], [667, 375], [932, 430], [740, 360], [568, 320], [390, 844], [360, 640], [1280, 720]]) for (const kod of ['TR', 'BR']) {
    await p.setViewportSize({ width: w, height: h });
    const o = await p.evaluate(async (kod) => {
      const u = ulkeKodla(kod), kartli = damgaGoster(u); await new Promise((r) => setTimeout(r, 1300));
      const kut = (s) => { const e = document.querySelector('#tur-damga ' + s); if (!e) return null; const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round); };
      return { kartli, kart: kut('.tur-kutlama-kart'), resim: kut('.tur-kutlama-resim'), bravo: kut('.tur-kutlama-bravo'), cumle: kut('.tur-kutlama-cumle'), damga: kut('.tur-damga-kutu') };
    }, kod);
    if (process.env.EKRAN) await p.screenshot({ path: path.join(process.env.EKRAN, `ttr1-kart-${w}x${h}-${kod}.png`) });
    sina(`${w}x${h} ${kod} kutlama kartı: hepsi ekranda`, () => { assert.ok(o.kartli, 'kart resmi gelmedi'); for (const k of ['kart', 'resim', 'bravo', 'cumle', 'damga']) assert.ok(o[k] && o[k][0] >= 0 && o[k][1] >= 0 && o[k][2] <= w && o[k][3] <= h, k + ' ' + JSON.stringify(o)); });
    sina(`${w}x${h} ${kod} kutlama kartı: damga yazıya binmez`, () => { for (const k of ['bravo', 'cumle']) assert.ok(o.damga[2] <= o[k][0] || o.damga[0] >= o[k][2] || o.damga[3] <= o[k][1] + 4 || o.damga[1] >= o[k][3], k + ' ' + JSON.stringify(o)); });
  }
  sina('sayfa hatası yok', () => assert.deepEqual(hatalar, []));
} finally { await b.close(); sunucu.close(); }
console.log(sonuclar.join('\n'));
if (sonuclar.some((s) => s[0] === '✗')) process.exit(1);
