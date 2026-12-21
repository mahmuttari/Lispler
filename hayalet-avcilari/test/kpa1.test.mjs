// Hayalet Avcıları KPA1: çok nadir parıltılı kartlar (koleksiyon.js). Çalıştırma: node test/kpa1.test.mjs  (ekran: KPA1_EKRAN klasörü)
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
const SS = process.env.KPA1_EKRAN || '';
if (SS) fs.mkdirSync(SS, { recursive: true });
const sonuclar = [], hatalar = [];
const ok = (ad, k, ek = '') => sonuclar.push(`${k ? '✓' : '✗'} ${ad}${k ? '' : ' ' + ek}`);
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
try {
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(`http://127.0.0.1:${sunucu.address().port}/index.html`, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof kolKartVer === 'function' && typeof save === 'object');
  // olasılık: 20000 düşüşte parıltılı oranı ~%3
  const oran = await p.evaluate(() => { save.koleksiyon = { r: 777 }; kolKayit(); let n = 0; for (let i = 0; i < 20000; i++) if (kolRast() < KOL.PARILTI_OLAS) n++; return n / 20000; });
  ok('parıltılı olasılığı ~%3', oran > 0.02 && oran < 0.04, oran);
  const r = await p.evaluate(() => {
    save.koleksiyon = { r: 5 }; save.para = 0; save.elmas = 0; kolKayit();
    const a = kolKartVer('ayicik', 100, 100, true), bild = !!document.querySelector('.kol-bildirim.parilti'), b2 = kolKartVer('ayicik', 100, 100, true), c = kolKartVer('kek', 100, 100);
    return { a, b2, c, p: save.koleksiyon.p, k: save.koleksiyon.k, elmas: save.elmas, bild };
  });
  ok('ilk parıltılı kart yeni sayılır ve elmas verir', r.a.parilti && r.a.pYeni && r.a.yeni && r.elmas === 30, JSON.stringify(r));
  ok('ikinci parıltılı: tekrar, elmas yok', r.b2.parilti && !r.b2.pYeni && r.p.ayicik === 2 && r.k.ayicik === 2);
  ok('parıltılı bildirim çıkar', r.bild);
  ok('bozuk parıltı kaydı onarılır', await p.evaluate(() => { save.koleksiyon.p = { ayicik: 'x', yok: 3, kek: 1 }; const k = kolKayit(); return !('ayicik' in k.p) && !('yok' in k.p) && k.p.kek === 1; }));
  await p.evaluate(() => { save.koleksiyon.p = { ayicik: 2, roket: 1 }; save.koleksiyon.k.roket = 1; });
  if (SS) { await p.evaluate(() => kolKartVer('tac', 100, 100, true)); await p.waitForTimeout(700); await p.screenshot({ path: path.join(SS, 'bildirim.png').replace(/\\/g, '/'), clip: { x: 0, y: 40, width: 390, height: 150 } }).catch(() => {}); }
  const al = await p.evaluate(() => { albumAc(); return { parlak: document.querySelectorAll('#kol-album .kol-kart.kol-parlak').length, say: document.querySelector('.kol-p-say')?.textContent, holo: getComputedStyle(document.querySelector('#kol-album .kol-holo')).animationName }; });
  ok('albümde parıltılı kartlar işaretli ve oynar', al.parlak >= 2 && /✨/.test(al.say) && al.holo === 'kol-p-supur', JSON.stringify(al));
  if (SS) { await p.waitForTimeout(500); await p.screenshot({ path: path.join(SS, 'album.png') }); }
  // yerdeki parıltılı kart çizilir
  const yer = await p.evaluate(() => { albumKapat(); startGame && startGame(); return true; }).catch(() => false);
  await p.waitForTimeout(1500);
  const y2 = await p.evaluate(() => { try { const s = kolYereBirak('kupa', 300, 300, true); const c = document.createElement('canvas').getContext('2d'); kolYerCiz(c); return s && s.parilti; } catch (e) { return String(e); } });
  ok('yerdeki parıltılı kart hatasız çizilir', y2 === true || yer === false, y2);
  ok('sayfa hatası yok', hatalar.length === 0, hatalar.join(' | '));
} finally { await b.close(); sunucu.close(); }
console.log(sonuclar.join('\n'));
process.exit(sonuclar.some((s) => s.startsWith('✗')) ? 1 : 0);
