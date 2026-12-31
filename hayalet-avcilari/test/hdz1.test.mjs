// HDZ1: harita yaması (www/harita-yama.js). Dünya Turu TR: nesneler, taşı/sil/ekle, localStorage ve dosya yaması,
// yamasız harita birebir aynı, kilitli tür, katalog, klasik anahtar. Çalıştırma: node test/hdz1.test.mjs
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
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html?ulkeharita=0`; // ULK1: düzenleyici ve yamaları eski düz haritalara aittir
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
const hatalar = [], sonuc = [];
const s = (ad, ok) => sonuc.push([ad, !!ok]);

async function hazirBekle(p) {
  await p.waitForFunction(() => typeof startGame === 'function' && !!window.HaritaYama && typeof ulkeSirada === 'function' && typeof haritaYamaAnahtari === 'function', null, { timeout: 20000 });
}
async function sayfaAc(rotalar, istekler) {
  const p = await b.newPage({ viewport: { width: 844, height: 390 } });
  p.on('pageerror', (e) => hatalar.push(e.message));
  if (istekler) p.on('request', (r) => { if (r.url().includes('harita-yama/')) istekler.push(r.url()); });
  await p.addInitScript(() => {
    localStorage.setItem('hayaletAvcilariDil', 'tr');
    localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
    window.__trBaslat = () => {
      online.mode = null;
      const enCok = typeof ULKE_SAYISI === 'number' ? ULKE_SAYISI : 60;
      let n = 1;
      while (n < enCok && ulkeSirada(n).kod !== 'TR') n++;
      startGame({ tur: true, ulke: n });
      game.paused = true; game.bot = null;
      return haritaYamaAnahtari();
    };
    window.__anlik = () => ({
      say: [game.walls.length, game.waters.length, game.spikes.length, game.lavas.length, (game.yuvalar || []).length, (game.sandiklar || []).length, (game._yolculukDonatilar || []).length, game.ev ? 1 : 0],
      ilk: HaritaYama.nesneler().slice(0, 20).map((n) => [n.tur, String(n.kimlik), Math.round(n.x * 100), Math.round(n.y * 100)]),
      duvar: game.walls.slice(0, 20).map((o) => [o.x, o.y, o.w, o.h]),
    });
    window.__carpar = (n) => {
      if (!n) return false;
      const r = game.player.r;
      for (let y = n.y - n.h / 2; y <= n.y + n.h / 2; y += 6) for (let x = n.x - n.w / 2; x <= n.x + n.w / 2; x += 6) if (collidesWalls(x, y, r)) return true;
      return false;
    };
  });
  await p.route((u) => /gstatic|googleapis|firebase|googlesyndication|doubleclick/.test(u.href), (r) => r.abort());
  for (const [parca, govde] of rotalar || []) {
    await p.route((u) => u.href.includes(parca), (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(govde) }));
  }
  await p.goto(adres, { waitUntil: 'load' });
  await hazirBekle(p);
  return p;
}

try {
  const istek1 = [];
  const p = await sayfaAc(null, istek1);

  // 1) yamasız harita birebir aynı; anahtar; nesneler çok türlü ve dolu
  const r1 = await p.evaluate(() => {
    localStorage.removeItem('hyama:tur-TR');
    HaritaYama.devreDisi = true; __trBaslat(); const a = __anlik();
    HaritaYama.devreDisi = false; const anahtar = __trBaslat(); const c = __anlik();
    const L = HaritaYama.nesneler();
    return { ayni: JSON.stringify(a) === JSON.stringify(c), anahtar, adet: L.length, turler: [...new Set(L.map((n) => n.tur))], duvarSay: L.filter((n) => n.tur === 'duvar').length, duvar0: L.some((n) => n.tur === 'duvar' && n.kimlik === 0) };
  });
  s('yama yokken harita önceki ile birebir aynı (sayılar ve ilk 20 nesne)', r1.ayni);
  s(`Dünya Turu TR anahtarı tur-TR (${r1.anahtar})`, r1.anahtar === 'tur-TR');
  s(`nesneler() dolu ve çok türlü (${r1.adet} nesne, ${r1.turler.length} tür)`, r1.adet >= 40 && r1.turler.length >= 8 && ['duvar', 'su', 'yuva', 'kopru', 'sinir', 'dogus'].every((t) => r1.turler.includes(t)));

  // 2) kilitli tür taşınamaz, silinemez
  const r2 = await p.evaluate(() => {
    const sinir0 = HaritaYama.nesneler().find((n) => n.tur === 'sinir');
    const a = HaritaYama.tasi('sinir', sinir0.kimlik, 1000, 500);
    const c = HaritaYama.tasi('kopru', 0, 1000, 500);
    const d = HaritaYama.sil('kopru', 0);
    const sonra = HaritaYama.nesneler().find((n) => n.tur === 'sinir' && n.kimlik === sinir0.kimlik);
    return { a, c, d, ayni: !!sonra && sonra.x === sinir0.x && sonra.y === sinir0.y, bos: HaritaYama.yamaAl().tasi.length === 0 && HaritaYama.yamaAl().sil.length === 0 };
  });
  s('kilitli tür (sınır, köprü) taşınamaz ve silinemez', !r2.a && !r2.c && !r2.d && r2.ayni && r2.bos);

  // 3) taşı, sil, ekle
  const r3 = await p.evaluate(() => {
    const duvarlar = HaritaYama.nesneler().filter((n) => n.tur === 'duvar' && !n.kilitli);
    const d1 = duvarlar[0], d2 = duvarlar[1];
    let tasindi = false;
    for (const [dx, dy] of [[60, 0], [-60, 0], [0, 60], [0, -60], [90, 90], [-90, -90], [40, -40]]) {
      if (HaritaYama.tasi('duvar', d1.kimlik, d1.x + dx, d1.y + dy)) { tasindi = true; break; }
    }
    const d1y = HaritaYama.nesneler().find((n) => n.tur === 'duvar' && n.kimlik === d1.kimlik);
    const silindi = HaritaYama.sil('duvar', d2.kimlik);
    const d2yok = !HaritaYama.nesneler().some((n) => n.tur === 'duvar' && n.kimlik === d2.kimlik);
    const r = game.player.r;
    const bos = (cx, cy) => { for (let y = cy - 90; y <= cy + 90; y += 10) for (let x = cx - 90; x <= cx + 90; x += 10) if (collidesWalls(x, y, r)) return false; return true; };
    let yer = null;
    ara: for (const z of game._yolculukDuzen.zones) {
      for (let y = 220; y <= 780; y += 40) for (let x = z.x0 + 220; x <= z.gate.x0 - 260; x += 40) if (bos(x, y)) { yer = { x, y }; break ara; }
    }
    const grup = HaritaYama.katalog('TR').find((g) => g.ulke === 'TR' && g.grup === 'Ülke objeleri');
    const oge = grup && grup.ogeler[0];
    const e = yer && oge ? HaritaYama.ekle(oge.tur, oge.katalog, yer.x, yer.y, 1) : null;
    const n = e && HaritaYama.nesneler().find((q) => q.tur === e.tur && String(q.kimlik) === String(e.kimlik));
    const yama = HaritaYama.yamaAl();
    localStorage.setItem('hyama:tur-TR', JSON.stringify(yama));
    return {
      tasindi, d1: d1y && { k: d1.kimlik, x: d1y.x, y: d1y.y, oncex: d1.x, oncey: d1.y }, silindi, d2yok, d2k: d2.kimlik, yer: !!yer,
      ekle: e, carpar: __carpar(n), yamaTasi: yama.tasi.some((t) => t.tur === 'duvar' && t.kimlik === d1.kimlik), yamaSil: yama.sil.length, yamaEkle: yama.ekle.length,
    };
  });
  s('bir engel taşındı ve yeni yerinde', r3.tasindi && r3.d1 && (r3.d1.x !== r3.d1.oncex || r3.d1.y !== r3.d1.oncey));
  s('taşıma yamaAl() içinde görünür', r3.yamaTasi);
  s('silinen engel artık yok', r3.silindi && r3.d2yok && r3.yamaSil === 1);
  s('katalogdaki TR ülke objesi eklendi', r3.yer && !!r3.ekle && r3.yamaEkle === 1);
  s('eklenen obje çarpışır (avcı yarıçapıyla içinden geçemez)', r3.carpar);

  // 4) katalog
  const r4 = await p.evaluate(async () => {
    const G = HaritaYama.katalog('TR');
    const ozel = G.filter((g) => g.ulke === 'TR' && g.ogeler.length);
    const oge = ozel[0] && ozel[0].ogeler[0];
    let dolu = 0;
    for (let i = 0; i < 30 && oge; i++) {
      const c = document.createElement('canvas'); c.width = c.height = 64;
      const x = c.getContext('2d'); oge.onizle(x, 64, 64);
      const v = x.getImageData(0, 0, 64, 64).data;
      dolu = 0; for (let k = 3; k < v.length; k += 4) if (v[k] > 0) dolu++;
      if (dolu > 0) break;
      await new Promise((r) => setTimeout(r, 100));
    }
    return { ozel: ozel.length, dolu, gruplar: G.length };
  });
  s(`katalog('TR') içinde Türkiye'ye özgü grup var (${r4.ozel})`, r4.ozel >= 1);
  s(`onizle boş olmayan çizer (${r4.dolu} piksel)`, r4.dolu > 0);

  // 5) klasik bölüm 1 anahtarı
  const r5 = await p.evaluate(() => { online.mode = null; startGame(); game.paused = true; return haritaYamaAnahtari(); });
  s(`klasik bölüm 1 anahtarı bolum-1 (${r5})`, r5 === 'bolum-1');

  // 6) sayfayı yenile, localStorage yamasıyla aynı bölümü kur
  await p.reload({ waitUntil: 'load' });
  await hazirBekle(p);
  const r6 = await p.evaluate(({ d1, d2k, ek }) => {
    const anahtar = __trBaslat();
    const L = HaritaYama.nesneler();
    const d1n = d1 && L.find((n) => n.tur === 'duvar' && n.kimlik === d1.k);
    const en = ek && L.find((n) => n.tur === ek.tur && String(n.kimlik) === String(ek.kimlik));
    return {
      anahtar, kaynak: HaritaYama.kaynak(), d1: d1n && { x: d1n.x, y: d1n.y },
      d2var: L.some((n) => n.tur === 'duvar' && n.kimlik === d2k), ekVar: !!en, carpar: __carpar(en),
    };
  }, { d1: r3.d1, d2k: r3.d2k, ek: r3.ekle });
  s('yenilenen sayfada yerel yama uygulandı', r6.anahtar === 'tur-TR' && r6.kaynak === 'yerel');
  s('taşınan engel yeni yerinde (aynı kimlik)', !!r6.d1 && !!r3.d1 && Math.abs(r6.d1.x - r3.d1.x) < 0.5 && Math.abs(r6.d1.y - r3.d1.y) < 0.5);
  s('silinen engel yeniden kurulumda da yok', !r6.d2var);
  s('eklenen obje yeniden kurulumda var ve çarpışır', r6.ekVar && r6.carpar);
  s(`yalnız liste.json ve listedeki yamalar istendi (${istek1.length})`, istek1.length >= 1 && istek1.some((u) => u.includes('harita-yama/liste.json')) && istek1.every((u) => /harita-yama\/(liste|tur-[A-Z]{2}(-\d+)?|bolum-\d+)\.json/.test(u)));

  // 7) dosya yaması
  const p2 = await sayfaAc([
    ['harita-yama/liste.json', { anahtarlar: ['tur-TR'] }],
    ['harita-yama/tur-TR.json', { surum: 1, anahtar: 'tur-TR', tasi: [], sil: [{ tur: 'duvar', kimlik: 0 }, { tur: 'kopru', kimlik: 0 }, { tur: 'yok', kimlik: 1 }], ekle: [] }],
  ]);
  const r7 = await p2.evaluate(async () => {
    await HaritaYama.onden('tur-TR');
    __trBaslat();
    const L = HaritaYama.nesneler();
    return { duvar0: L.some((n) => n.tur === 'duvar' && n.kimlik === 0), duvarSay: L.filter((n) => n.tur === 'duvar').length, kopruSay: L.filter((n) => n.tur === 'kopru').length, kaynak: HaritaYama.kaynak() };
  });
  s(`dosya yaması uygulandı (${r7.kaynak})`, r7.kaynak === 'dosya' && r1.duvar0 && !r7.duvar0 && r7.duvarSay === r1.duvarSay - 1);
  s('dosya yamasında kilitli ve geçersiz tür atlandı', r7.kopruSay >= 1);

  s('sayfa hatası yok', hatalar.length === 0);
} catch (e) {
  s('sınama çalıştı: ' + (e && e.message), false);
} finally { await b.close(); sunucu.close(); }
let k = 0; for (const [ad, ok] of sonuc) { console.log(`${ok ? '✓' : '✗'} ${ad}`); if (!ok) k++; }
if (hatalar.length) console.log(hatalar.join('\n'));
console.log(k ? `HATA: ${k} sınama` : `TAMAM: ${sonuc.length} sınama`); process.exit(k ? 1 : 0);
