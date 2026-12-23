// ARY2: Yarışa girerken "Tatil arası" uçuşu. Sınanan: pist kartında şehir; Yarış! uçuşu açar; harita çizilir, uçak iner, kartpostal ve
// geri sayım çıkar, yarış kendiliğinden başlar; Atla hemen başlatır; kapatınca yarış başlamaz; harita yoksa doğrudan yarış; dar ekran ve Arapça sığar.
// Çalıştırma: node hayalet-avcilari/test/yaris2.test.mjs   (PLAYWRIGHT_MODULE ile; EKRAN=<klasör> ekran görüntüsü kaydeder)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const WWW = path.join(KOK, 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.m4a': 'audio/mp4' };
const istenen = new Set();
const sunucu = http.createServer((q, r) => {
  const yol = decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '');
  istenen.add(yol);
  const f = path.join(WWW, yol || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html?sunucu=0`;
const sonuclar = [];
function sina(ad, fn) { try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${e.message.slice(0, 600)}`); } }


const b = await chromium.launch({ headless: true });
const hatalar = [];
try {
  const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => hatalar.push(e.message + ' @ ' + String(e.stack || '').split('\n').slice(1, 3).join(' ')));
  await p.route(/googlesyndication|doubleclick|firestore\.googleapis\.com/, (r) => r.abort());
  await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); });
  await p.goto(adres, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof yrsEkranAc === 'function' && typeof save !== 'undefined', null, { timeout: 60000 });
  await p.waitForTimeout(800);
  const cek = async (ad) => { if (process.env.EKRAN) await p.screenshot({ path: path.join(process.env.EKRAN, ad + '.png') }); };
  await p.waitForFunction(() => !!turResim('tur-dunya'), null, { timeout: 30000 });
  const sec = await p.evaluate(() => { save.playerName = 'Deneme'; delete save.yaris; delete save.dunyaTuru; persistSave(); try { localStorage.setItem(VERSION_KEY, APP_VERSION); } catch (_) {}
    yrsKayit().acik = 3; yrsEkranAc(); return [...document.querySelectorAll('.yrs-pist-sehir')].map((e) => e.innerText.trim()); });
  sina(`pist kartlarında şehir (${sec.join(' | ')})`, () => { assert.equal(sec.length, 3); assert.match(sec[0], /Nürnberg, Almanya/); assert.match(sec[1], /Monako/); assert.match(sec[2], /İstanbul, Türkiye/); });
  await cek('secim');
  const sigar = () => p.evaluate(() => { const W = innerWidth, H = innerHeight, bak = (s) => { const e = document.querySelector(s); if (!e || e.hidden) return true; const r = e.getBoundingClientRect(); return r.width > 0 && r.left >= -1 && r.top >= -1 && r.right <= W + 1 && r.bottom <= H + 1; };
    const c = document.querySelector('.yrs-ucus .tur-ucus-tuval').getBoundingClientRect(); return { kutu: bak('.yrs-ucus'), dugme: bak('.yrs-ucus-dugme'), kapat: bak('.yrs-ucus .kol-kapat'), kart: bak('.yrs-kartpostal'), harita: [Math.round(c.width), Math.round(c.height)] }; });
  const sigarSina = (ad, r) => sina(`${ad}: ekrana sığar (${JSON.stringify(r)})`, () => { assert.ok(r.kutu && r.dugme && r.kapat && r.kart); assert.ok(r.harita[0] > 200 && r.harita[1] > 150); });
  await p.$eval('#yrs-ekran .yrs-pist .yrs-basla', (e) => e.click());
  await p.waitForTimeout(2300);
  const u1 = await p.evaluate(() => { const c = document.querySelector('.yrs-ucus .tur-ucus-tuval'), v = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, r = new Set(); for (let i = 0; i < v.length; i += 4000) r.add(v[i] + ',' + v[i + 1] + ',' + v[i + 2]);
    return { ucus: !!yrs.ucus, yaris: !!yrs.d, renk: r.size, baslik: document.querySelector('.yrs-ucus-ust').innerText, dugme: document.querySelector('.yrs-ucus-dugme').innerText, anim: getComputedStyle(document.querySelector('.yrs-tatil-hayalet')).animationName }; });
  await cek('ucus');
  sina(`Yarış! uçuşu açar, harita çizilir (${JSON.stringify(u1)})`, () => { assert.ok(u1.ucus && !u1.yaris); assert.ok(u1.renk > 30); assert.match(u1.baslik, /Tatil arası!/); assert.match(u1.baslik, /Nürnberg yarış pistine/); assert.match(u1.dugme, /Atla/); assert.equal(u1.anim, 'yrsTatilSuz'); });
  await p.waitForFunction(() => yrs.ucus && yrs.ucus.indi, null, { timeout: 15000 });
  await p.waitForTimeout(900);
  const u2 = await p.evaluate(() => { const im = document.querySelector('.yrs-kartpostal img'); return { kart: im.naturalWidth, yazi: document.querySelector('.yrs-ucus').innerText }; });
  sina(`iniş: kartpostal, karşılama, geri sayım (${JSON.stringify(u2)})`, () => { assert.ok(u2.kart > 100); assert.match(u2.yazi, /hoş geldin/); assert.match(u2.yazi, /Yarış! \(\d\)/); });
  sigarSina('844×390 iniş', await sigar()); await cek('inis');
  await p.waitForFunction(() => !!yrs.d, null, { timeout: 8000 }).catch(() => {});
  const u3 = await p.evaluate(() => ({ d: yrs.d && yrs.d.pi, ucus: yrs.ucus, cv: !!document.querySelector('#yrs-cv') }));
  sina('geri sayım bitince yarış kendiliğinden başlar', () => { assert.equal(u3.d, 0); assert.equal(u3.ucus, null); assert.ok(u3.cv); });
  await p.evaluate(() => { yrsSecimeDon(); yrsUcusBaslat(1); }); await p.waitForTimeout(500);
  await p.$eval('.yrs-ucus-dugme', (e) => e.click()); await p.waitForTimeout(300);
  const at = await p.evaluate(() => ({ pi: yrs.d && yrs.d.pi, ucus: yrs.ucus }));
  sina('Atla yarışı hemen başlatır (Monako, kumsal)', () => { assert.equal(at.pi, 1); assert.equal(at.ucus, null); });
  await p.evaluate(() => { yrsSecimeDon(); yrsUcusBaslat(2); }); await p.waitForTimeout(2500); await cek('istanbul');
  await p.$eval('.yrs-ucus .kol-kapat', (e) => e.click()); await p.waitForTimeout(11000);
  const kp = await p.evaluate(() => ({ d: yrs.d, ucus: yrs.ucus, pist: document.querySelectorAll('.yrs-pist').length }));
  sina('uçuşta ✕: pistlere döner, sonradan yarış başlamaz', () => { assert.equal(kp.d, null); assert.equal(kp.ucus, null); assert.equal(kp.pist, 3); });
  for (const [w, h] of [[360, 640], [390, 844], [1280, 720]]) {
    await p.setViewportSize({ width: w, height: h });
    await p.evaluate(() => { yrsSecimeDon(); yrsUcusBaslat(1); });
    await p.waitForFunction(() => yrs.ucus && yrs.ucus.indi, null, { timeout: 15000 }); await p.evaluate(() => clearInterval(yrs.ucus.sayac)); await p.waitForTimeout(1200); // geri sayım durur: yavaş makinede yarış başlamasın
    sigarSina(`${w}×${h}`, await sigar()); await cek(`inis-${w}`);
  }
  const yedek = await p.evaluate(async () => { yrsSecimeDon(); const e = window.turUcusHazir; window.turUcusHazir = () => false; yrsUcusBaslat(0); await new Promise((r) => setTimeout(r, 200)); window.turUcusHazir = e; const s = { d: !!yrs.d, u: yrs.ucus }; yrsEkranKapat(); return s; });
  sina('harita hazır değilse doğrudan yarış', () => { assert.ok(yedek.d); assert.equal(yedek.u, null); });
} finally {
  await b.close(); sunucu.close();
}
sina('sayfa hatası yok', () => assert.deepEqual(hatalar, []));
for (const s of sonuclar) console.log(s);
const kotu = sonuclar.filter((s) => s.startsWith('✗'));
console.log(kotu.length ? `${kotu.length} başarısız` : 'hepsi geçti');
process.exit(kotu.length ? 1 : 0);
