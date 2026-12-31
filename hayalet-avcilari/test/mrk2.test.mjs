// Hayalet Avcıları MRK2: market binası her ülkeye ve her klasik temaya özel ChatGPT resmi ("pr-market-<kod>"; 6 tema + 51 ülke = 57).
// Kullanıcı (7 Aralık 2026): "market yapılarını chatgpt ile her ülkeye özel üret markette silahlar bombalar vs görünür görkemli bir görünüm olsun".
// Resim varsa evin yerine bina çizilir (evden 1,15 kat yüksek, kapısı evin kapı noktasında, tabela çatının üstünde); resim yoksa eski ev + tabela.
// Çalıştırma: node test/mrk2.test.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const WWW = path.join(KOK, 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4', '.glb': 'model/gltf-binary' };
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;
const sonuclar = [];
function sina(ad, fn) { try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); } }


const istem = fs.readFileSync(path.join(KOK, 'gorsel', 'CHATGPT-ISTEMI-MARKET.md'), 'utf8');
const liste = fs.readFileSync(path.join(WWW, 'gorsel', 'liste.js'), 'utf8');
const ulkeler = fs.readFileSync(path.join(WWW, 'ulkeler.js'), 'utf8');
const kodlar = [...ulkeler.matchAll(/U\("([A-Z]{2})", "[A-Z]+"/g)].map((m) => m[1]);
const anahtarlar = ['tema1', 'tema2', 'tema3', 'tema4', 'tema5', 'tema6', ...kodlar];
sina('istem dosyası 57 binayı (6 tema + 51 ülke) 10 paftada keser', () => {
  assert.equal(kodlar.length, 51);
  for (const a of anahtarlar) assert.ok(istem.includes('`pr-market-' + a + '`'), a);
  assert.equal((istem.match(/^### MK\d\d/gm) || []).length, 10);
  assert.ok(/BLASTERS/.test(istem) && /BOMBS/.test(istem) && /never realistic weapons/.test(istem));
});
sina('kesilen market resimleri listede ve dosyada (57)', () => {
  const var_ = anahtarlar.filter((a) => liste.includes('"pr-market-' + a + '"'));
  assert.equal(var_.length, 57, 'eksik: ' + anahtarlar.filter((a) => !var_.includes(a)).join(','));
  for (const a of var_) assert.ok(fs.existsSync(path.join(WWW, 'gorsel', 'pr-market-' + a + '.webp')), a);
});

const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  const p = await b.newPage({ viewport: { width: 844, height: 390 } });
  const hatalar = []; p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof marketAc === 'function' && typeof startGame === 'function' && typeof GORSEL_LISTESI === 'object');
  const r = await p.evaluate(async () => {
    const bekle = (ms) => new Promise((s) => setTimeout(s, ms));
    const o = {};
    startGame({}); nextLevel(); nextLevel();
    const ev = game.ev;
    o.ev = !!ev; o.market = !!(ev && ev.market); o.k = ev && ev.marketK;
    // resmin yüklenmesini bekle
    for (let i = 0; i < 50 && !gorsel('pr-market-' + ev.marketK); i++) await bekle(100);
    // sahte bağlamla çiz: hangi resim, nereye
    const ciz = () => { const kayit = { resim: [], yazi: [] }; const ctx = new Proxy({}, { get: (t, k) => {
      if (k === 'drawImage') return (im, x, y, w, h) => kayit.resim.push({ src: im.src || '', x, y, w, h });
      if (k === 'fillText') return (s) => kayit.yazi.push(s);
      if (k === 'measureText') return () => ({ width: 80 });
      if (k === 'createRadialGradient') return () => ({ addColorStop() {} });
      return t[k] !== undefined ? t[k] : () => {};
    }, set: (t, k, v) => { t[k] = v; return true; } });
    const cam = { x: ev.x - 200, y: ev.y - 200 };
    evCiz(ctx, 'arka', cam, 2000, 2000, null, 1000); evCiz(ctx, 'on', cam, 2000, 2000, null, 1000);
    return kayit; };
    const k1 = ciz();
    o.cizilen = k1.resim.map((x) => x.src.split('/').pop());
    const m = k1.resim.find((x) => /pr-market-/.test(x.src));
    if (m) { o.kapiHizali = Math.abs(m.x + m.w / 2 - ev.kapi.x) < 0.5; o.tabanHizali = Math.abs(m.y + m.h - (ev.y + ev.h)) < 0.5; o.yukseklik = +(m.h / ev.h).toFixed(2); }
    o.tabela = k1.yazi.some((s) => /MARKET/.test(s));
    // resim yoksa: eski ev + tabela
    const eskiG = window.gorsel; window.gorsel = (a) => (/^pr-market-/.test(a) ? null : eskiG(a));
    const k2 = ciz(); window.gorsel = eskiG;
    o.yedek = k2.resim.map((x) => x.src.split('/').pop()); o.yedekTabela = k2.yazi.some((s) => /MARKET/.test(s));
    // market olmayan bölümde ev resmi değişmez
    nextLevel(); o.l4market = !!(game.ev && game.ev.market);
    return o;
  });
  sina('3. bölümde market tema3 binasıyla çizilir', () => { assert.ok(r.ev && r.market); assert.equal(r.k, 'tema3'); assert.ok(r.cizilen.some((s) => s.startsWith('pr-market-tema3')), JSON.stringify(r.cizilen)); });
  sina('bina: kapı evin kapı noktasında, taban evin tabanında, 1,15 kat yüksek; tabela var', () => { assert.ok(r.kapiHizali && r.tabanHizali, JSON.stringify(r)); assert.equal(r.yukseklik, 1.15); assert.ok(r.tabela); });
  sina('resim yoksa eski ev resmi ve tabela', () => { assert.ok(r.yedek.some((s) => s.startsWith('pr-ev-')) && !r.yedek.some((s) => s.startsWith('pr-market-')), JSON.stringify(r.yedek)); assert.ok(r.yedekTabela); });
  sina('4. bölümde market yok', () => assert.equal(r.l4market, false));
  // Dünya Turu: ülke kodu anahtar olur
  const u = await p.evaluate(() => { const eski = window.turUlkesi; window.turUlkesi = () => ({ kod: 'JP' }); const a = marketAnahtari(); window.turUlkesi = eski; return a; });
  sina('Dünya Turu\'nda anahtar ülke kodu (JP)', () => assert.equal(u, 'JP'));
  sina('sayfa hatası yok', () => assert.deepEqual(hatalar, []));
} finally { await b.close(); sunucu.close(); }
console.log(sonuclar.join('\n'));
const k = sonuclar.filter((s) => s.startsWith('✗')).length;
console.log(k ? `\n${k} başarısız` : `\n${sonuclar.length}/${sonuclar.length} geçti`);
process.exit(k ? 1 : 0);
