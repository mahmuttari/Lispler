// Hayalet Avcıları BMR2: boss atışlarının görünüşü (boss-atis.js); süre, yol, hasar ve isabet alanı değişmez.
// Çalıştırma: node test/bmr2.test.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.m4a': 'audio/mp4' };
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const hatalar = []; let kirik = 0, say = 0;
function ok(ad, kosul, ek = '') { say++; if (!kosul) kirik++; console.log(`${kosul ? '✓' : '✗'} ${ad}${kosul ? '' : ' ' + JSON.stringify(ek)}`); }
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
try {
  const p = await b.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 1 });
  p.on('pageerror', (e) => hatalar.push(e.message + ' @ ' + String(e.stack).split('\n').slice(1, 3).join(' ')));
  await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(`http://127.0.0.1:${sunucu.address().port}/index.html?sunucu=0`, { waitUntil: 'load', timeout: 120000 });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof bsaHazirla === 'function' && gorsel('bmr-parilti'), null, { timeout: 60000 });
  const hazir = await p.evaluate(async () => {
    save.hikayeGoruldu = true; startGame(); game.paused = true; game.bot = game.bot2 = null; game.ghosts = []; window.__u = '-'; window.elitUlke = elitUlke = () => __u;
    for (const a of BSA_SIRA) bsaResim(a); bsaHazirla();
    for (let i = 0; i < 200 && !BSA_SIRA.concat(BSA_PARCA).every((a) => gorsel('bsa-' + a)); i++) await new Promise((r) => setTimeout(r, 100));
    return BSA_SIRA.concat(BSA_PARCA).filter((a) => !gorsel('bsa-' + a));
  });
  ok('16 atış resmi iner', hazir.length === 0, hazir);
  const ulk = await p.evaluate(() => {
    const kim = []; for (let n = 1; n <= ULKE_SAYISI; n++) { const u = ulkeSirada(n); game.dunyaTuru = true; if (!bossBuyukMu(n) && bossKucukVurusSec(`${n}|${u.kod}`).includes('bum')) { __u = u.kod; game.level = n; kim.push([u.kod, bsaTemaAdi(), !!BSA_ULKE[u.kod]]); } }
    game.dunyaTuru = false; __u = '-'; const disi = new Set(); for (let n = 1; n <= 24; n++) { game.level = n; disi.add(bsaTemaAdi()); } game.level = 1; return { kim, disi: disi.size };
  });
  ok(`bumerang atan ${ulk.kim.length} ülke boss'unun hepsi listede, art arda ikisi aynı değil, sekiz çeşit de kullanılıyor`, ulk.kim.length === 20 && ulk.kim.every((a) => a[2]) && ulk.kim.every((a, i) => !i || a[1] !== ulk.kim[i - 1][1]) && new Set(ulk.kim.map((a) => a[1])).size === 8 && ulk.disi === 8, ulk);
  const ciz = await p.evaluate(() => {
    const P = game.player, C = CanvasRenderingContext2D.prototype, D = C.drawImage, o = {}; let n = 0, ad = new Set();
    C.drawImage = function (im, ...r) { const m = /bsa-([a-z-]+)/.exec(im.src || ''); if (m) { n++; ad.add(m[1]); } return D.call(this, im, ...r); };
    const T = { bum: BS_BUM, kanca: BS_KANCA, vurus: BS_VURUS, halka: BS_HALKA, atilis: BS_ATILIS, yelpaze: BS_YELPAZE, sarmal: BS_SARMAL };
    for (const k in T) { BS.havuz.forEach(bsBosalt); const s = bsEkle(T[k], P.x + 100, P.y, Math.PI, 160, 0.8, null); ad = new Set(); let enCok = 0, bozuk = 0;
      for (let t = 0.05; t < bsToplam(s); t += 0.05) { s.t = t; const once = JSON.stringify(s); n = 0; render(); enCok = Math.max(enCok, n); if (JSON.stringify(s) !== once) bozuk++; }
      o[k] = { ad: [...ad].join(), enCok, bozuk }; }
    BS.havuz.forEach(bsBosalt); C.drawImage = D; return o;
  });
  const bek = { bum: 'buz,uyari', kanca: 'kanca,uyari,halka-zincir', vurus: 'yarik', halka: 'sok,uyari', atilis: 'ruzgar,uyari', yelpaze: 'bicak,uyari', sarmal: 'girdap,uyari' };
  for (const k in bek) ok(`${k}: kendi resimleriyle çizilir, vuruş kaydına dokunmaz, karede en çok ${ciz[k].enCok} resim`, bek[k].split(',').every((a) => ciz[k].ad.split(',').includes(a)) && ciz[k].bozuk === 0 && ciz[k].enCok <= 32, ciz[k]);
  const mer = await p.evaluate(() => [280, 250, 150].map((v) => bsaMermiTur({ isBoss: true, vx: Math.round(v * 0.6), vy: Math.round(v * 0.8) })).concat(bsaMermiTur({ isBoss: false, vx: 250, vy: 0 })));
  ok('mermi türü hızdan okunur: düz atış eski topu, yelpaze bıçağı, sarmal girdabı', mer.join('|') === '|bicak|girdap|', mer);
  const sayi = await p.evaluate(() => { let h = 0; const s = { k: BS_BUM, d: 0.8, a: 1.1, b: 200, x: 500, y: 500, hit: 0 }; for (let t = 0; t < 3; t += 0.02) for (let x = 250; x <= 750; x += 25) for (let y = 250; y <= 750; y += 25) { s.t = t; if (bsVurduMu(s, x, y, 16)) h++; } return { h, ac: BS_AC.join(), son: BS_SON.join(), uy: BS_UYARI.join() }; });
  ok('isabet alanı ve süreler eskisiyle aynı', sayi.h === 277 && sayi.ac === '0,2,0.4,0.18,0,0.2,0.45,0.15,2.4' && sayi.son === '0,0.1,0.3,0.35,0.25,0.3,0.7,0.3,0.2' && sayi.uy === '0,0.8,0.8,0.9,0.6,1.3,1,1,0.9', sayi);
  ok('sayfa hatası yok', hatalar.length === 0, hatalar.slice(0, 3));
} finally { await b.close(); sunucu.close(); }
console.log(`${say - kirik}/${say} geçti`); process.exit(kirik ? 1 : 0);
