// HB4/HB5: patikalar yalnız yamadan gelir (www/zemin-katmani.js anaBinaPatikalariKur, www/harita-yama.js patikaEkle).
// Yamasız FR'de hb4 patikası yok; patikaEkle ile eklenen kurulur, suya giren reddedilir; yamaAl → sifirla → yamaUygula
// patikayı korur; bolum-1'de yok. Çalıştırma: node test/hb4.test.mjs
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
  // HB5: diskteki dosya yamaları yüklenmez (yamasız harita sınanır)
  await p.route('**/harita-yama/liste.json', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"anahtarlar":[]}' }));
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

  const fr = await olc('tur-FR');
  s(`FR: harita açıldı (${fr.anahtar})`, fr.anahtar === 'tur-FR');
  s(`FR: yamasız haritada hb4 patikası yok (${fr.adet})`, fr.adet === 0 && fr.ara === 0 && fr.sonra === 0);

  // HB5: patika yalnız yamadan gelir (patikaEkle); kod kendi seçmez
  const y = await p.evaluate(() => {
    const hb4 = () => ((game._zeminKatmani && game._zeminKatmani.patikalar) || []).filter((q) => q && q.hb4);
    const su = (x, y) => typeof collidesWaters === 'function' && collidesWaters(x, y, 0);
    const W = game.worldW, H = game.worldH;
    // geçerli hat: çevresi susuz 200 px'lik yatay parça (sabit tarama)
    let iyi = null;
    for (let yy = 150; yy < H - 150 && !iyi; yy += 50) {
      for (let xx = 150; xx < W - 400 && !iyi; xx += 50) {
        let temiz = true;
        for (let k = -20; k <= 220 && temiz; k += 10) if (su(xx + k, yy) || su(xx + k, yy - 14) || su(xx + k, yy + 14)) temiz = false;
        if (temiz) iyi = [[xx, yy], [xx + 100, yy], [xx + 200, yy]];
      }
    }
    // suya giren hat: bir gölün ortasına uzanır
    const gol = (game.waters || []).find((o) => o && !o.gecit && o.w > 40 && o.h > 40 && su(o.x + o.w / 2, o.y + o.h / 2));
    const kotu = gol ? [[Math.max(10, gol.x - 80), gol.y + gol.h / 2], [gol.x + gol.w / 2, gol.y + gol.h / 2]] : null;
    const eklendi = iyi ? HaritaYama.patikaEkle(iyi) === true : false;
    const L = hb4();
    const kuruldu = L.length === 1 && L[0].gen === 38 && L[0].patika === true && Array.isArray(L[0].ornekler) && L[0].ornekler.length > 1;
    const suda = L.some((yol) => (yol.ornekler || []).concat(yol.noktalar || []).some((q) => su(q.x, q.y)));
    let kotuRed = true, kotuAdet = L.length;
    if (kotu) { kotuRed = HaritaYama.patikaEkle(kotu) === false; kotuAdet = hb4().length; }
    const gecersizRed = HaritaYama.patikaEkle([[10, 10]]) === false && HaritaYama.sonRed === 'gecersiz';
    const yama = HaritaYama.yamaAl();
    const yamada = Array.isArray(yama.patikalar) && yama.patikalar.length === 1;
    HaritaYama.sifirla();
    const silindi = HaritaYama.patikalar().length === 0 && hb4().length === 0 && !('patikalar' in HaritaYama.yamaAl());
    const uygulandi = HaritaYama.yamaUygula(yama) === true;
    const P2 = HaritaYama.patikalar();
    const dondu = uygulandi && P2.length === 1 && hb4().length === 1 && JSON.stringify(P2[0].noktalar) === JSON.stringify(iyi);
    const silSonuc = HaritaYama.patikaSil(0) === true && HaritaYama.patikalar().length === 0 && hb4().length === 0;
    HaritaYama.sifirla();
    return { iyi: !!iyi, kotu: !!kotu, eklendi, kuruldu, suda, kotuRed, kotuAdet, gecersizRed, yamada, silindi, dondu, silSonuc };
  });
  s('FR: sınama için susuz hat bulundu', y.iyi);
  s('FR: patikaEkle geçerli patikayı kabul etti', y.eklendi);
  s('FR: eklenen patika kuruldu (gen 38, patika, hb4) ve ornekler dolu', y.kuruldu);
  s('FR: kurulan patika suya girmiyor', !y.suda);
  s(`FR: suya giren patika reddedildi ya da kurulmadı (göl ${y.kotu ? 'var' : 'yok'})`, y.kotuRed || y.kotuAdet === 1);
  s('FR: tek noktalı patika reddedildi (sonRed gecersiz)', y.gecersizRed);
  s('FR: yamaAl patikalar alanını yazdı', y.yamada);
  s('FR: sifirla patikaları sildi, boş alan yamaya yazılmıyor', y.silindi);
  s('FR: yamaAl → sifirla → yamaUygula patikayı korudu', y.dondu);
  s('FR: patikaSil patikayı kaldırdı', y.silSonuc);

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
