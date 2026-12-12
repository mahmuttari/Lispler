// WGL3 (7 Aralık 2026): GLTuval bayrak / yedek sınaması.
//   (a) bayraksız: game.ctx gerçek CanvasRenderingContext2D, GLTuval betiği yüklenmemiş, prototipler sarılmamış
//   (b) ?webgl=1 ama WebGL2 yok ya da yazılım (failIfMajorPerformanceCaveat) → 2D ile oynanır, hata yok; ?webgl=0 her şeyi ezer
//   (c) ?webgl=zorla → cephe etkin; oyun 🤖 ile ~25 sn hatasız oynar, sayaçlar makul
//   (d) bağlam kaybı benzetimi (WEBGL_lose_context): geri gelirse oyun sürer; gelmezse 2D'ye düşer; çökme yok
//   (e) ekran boyutu değişimi (arka tampon, görüntü alanı, katman tuvali)
//   (f) yeni kodda Math.random yok
// Çalıştırma: PLAYWRIGHT_MODULE=... CHROMIUM=... node test/wgl3.test.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const WWW = path.join(KOK, 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4', '.ogg': 'audio/ogg', '.glb': 'model/gltf-binary' };
const EK = ['deneme-guc.js', 'deneme-oto.js'];
const istekler = [];
const sunucu = http.createServer((q, r) => {
  const ad = decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html';
  istekler.push(ad);
  if (EK.includes(ad)) { r.writeHead(200, { 'content-type': 'text/javascript' }); return fs.createReadStream(path.join(KOK, 'araclar', ad)).pipe(r); }
  const f = path.join(WWW, ad);
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  if (ad === 'index.html') {
    const t = fs.readFileSync(f, 'utf8').replace('<script src="game.js"></script>', '<script src="game.js"></script>\n' + EK.map((e) => `<script src="${e}"></script>`).join('\n'));
    r.writeHead(200, { 'content-type': 'text/html' }); return r.end(t);
  }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const PORT = sunucu.address().port;
const sonuclar = [];
let basarisiz = 0;
function sina(ad, fn) {
  try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { basarisiz++; sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); }
}
const CHROMIUM = process.env.CHROMIUM || undefined;
const ARG = (process.env.GL_ARGS || '--enable-unsafe-swiftshader').split(' ').filter(Boolean);

async function sayfa(b, sorgu, ek = {}) {
  const hatalar = [];
  const p = await b.newPage({ viewport: ek.viewport || { width: 1333, height: 747 }, deviceScaleFactor: ek.dpr || 1.5, hasTouch: true });
  p.on('pageerror', (e) => hatalar.push(e.message));
  // ağ kesik (Firebase/reklam engellendi): bu kaynaklı yükleme hataları temel durumdur
  p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|Firebase SDK/.test(m.text())) hatalar.push('[console] ' + m.text()); });
  await p.addInitScript((betik) => {
    localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
    window.claude = { use: async () => null };
    if (betik) { try { (0, eval)(betik); } catch (_) { /* yok */ } }
  }, ek.baslangic || '');
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick|google-analytics/, (r) => r.abort());
  await p.goto(`http://127.0.0.1:${PORT}/index.html${sorgu}`, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGameParcali === 'function' && !!window.__denemeOtoRapor, null, { timeout: 60000 });
  return { p, hatalar };
}
async function botBaslat(p) {
  await p.waitForTimeout(1500);
  await p.mouse.click(300, 300);
  await p.evaluate(() => { for (const bt of document.querySelectorAll('button')) if (/🤖/.test(bt.textContent)) { bt.click(); break; } });
  await p.waitForFunction(() => typeof game !== 'undefined' && game.running && game.ctx && game.player, null, { timeout: 90000 });
}
const kareSay = (p) => p.evaluate(() => new Promise((r) => { let n = 0; const t0 = performance.now(); const tik = () => { n++; if (performance.now() - t0 < 2000) requestAnimationFrame(tik); else r(n); }; requestAnimationFrame(tik); }));

// ---------- (a) bayraksız ----------
{
  istekler.length = 0;
  const b = await chromium.launch({ executablePath: CHROMIUM, args: ARG });
  const { p, hatalar } = await sayfa(b, '');
  await botBaslat(p);
  await p.waitForTimeout(3000);
  const r = await p.evaluate(() => ({
    gercek: game.ctx instanceof CanvasRenderingContext2D, gl: typeof window.GLTuval, kare: typeof game.ctx.kareBitir,
    yerli: /\[native code\]/.test(CanvasRenderingContext2D.prototype.fillRect.toString()) && /\[native code\]/.test(CanvasRenderingContext2D.prototype.drawImage.toString()),
    getContext: /\[native code\]/.test(HTMLCanvasElement.prototype.getContext.toString()),
    genislik: /\[native code\]/.test(Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype, 'width').set.toString()),
    sw: !!Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype, 'width').set,
  }));
  sina('a1 bayraksız: game.ctx gerçek CanvasRenderingContext2D', () => assert.equal(r.gercek, true));
  sina('a2 GLTuval betiği yüklenmemiş (nesne yok, indirilmedi)', () => { assert.equal(r.gl, 'undefined'); assert.ok(!istekler.includes('gl-tuval.js')); });
  sina('a3 cephe yok (kareBitir tanımsız)', () => assert.equal(r.kare, 'undefined'));
  sina('a4 prototipler sarılmamış (fillRect, drawImage, getContext, width atayıcısı yerli)', () => { assert.ok(r.yerli); assert.ok(r.getContext); assert.ok(r.genislik); });
  console.log('(a) hatalar:', JSON.stringify(hatalar).slice(0, 600));
  sina('a5 bayraksız oyun hatasız', () => assert.deepEqual(hatalar, []));
  await p.close();
  // ?webgl=0 her şeyi ezer (localStorage bayrağı açık olsa da)
  istekler.length = 0;
  const q = await b.newPage();
  await q.addInitScript(() => { localStorage.setItem('hayaletAvcilariWebgl', '1'); localStorage.setItem('hayaletAvcilariDil', 'tr'); });
  await q.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await q.goto(`http://127.0.0.1:${PORT}/index.html?webgl=0`, { waitUntil: 'load' });
  sina('a6 ?webgl=0 localStorage bayrağını ezer (betik yüklenmez)', () => assert.ok(!istekler.includes('gl-tuval.js')));
  const q2 = await b.newPage();
  await q2.addInitScript(() => { localStorage.setItem('hayaletAvcilariWebgl', '1'); });
  await q2.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  istekler.length = 0;
  await q2.goto(`http://127.0.0.1:${PORT}/index.html`, { waitUntil: 'load' });
  sina('a7 localStorage hayaletAvcilariWebgl=1 bayrağı betiği yükler', () => assert.ok(istekler.includes('gl-tuval.js')));
  await b.close();
}

// ---------- (b) WebGL yok / yazılım ----------
{
  // yazılım GL: failIfMajorPerformanceCaveat bağlam açmaz (yazılım çizici); gerçek GPU'lu makinede başsız yazılım kipi (--disable-gpu)
  const b = await chromium.launch({ executablePath: CHROMIUM, args: ['--disable-gpu', '--enable-unsafe-swiftshader'] });
  const { p, hatalar } = await sayfa(b, '?webgl=1');
  const cizici = await p.evaluate(() => { const g = document.createElement('canvas').getContext('webgl2'); if (!g) return 'yok'; const e = g.getExtension('WEBGL_debug_renderer_info'); return e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : '?'; });
  await botBaslat(p);
  await p.waitForTimeout(6000);
  const r = await p.evaluate(() => ({ gercek: game.ctx instanceof CanvasRenderingContext2D, neden: GLTuval.neden, yerli: /\[native code\]/.test(CanvasRenderingContext2D.prototype.fillRect.toString()) }));
  console.log('(b1) yazılım kipi çizici:', cizici, '| neden:', r.neden);
  sina('b1 ?webgl=1 + yazılım GL: 2D bağlam, neden kayıtlı', () => { assert.equal(r.gercek, true); assert.ok(r.neden); });
  sina('b2 yedek durumda prototipler geri alınmış', () => assert.ok(r.yerli));
  sina('b3 yedek 2D ile oyun hatasız oynanır', () => assert.deepEqual(hatalar, []));
  const n = await kareSay(p);
  sina('b4 yedek 2D ile kare çiziliyor', () => assert.ok(n > 5, 'kare ' + n));
  await p.close();
  // WebGL2 hiç yok
  const { p: p2, hatalar: h2 } = await sayfa(b, '?webgl=1', { baslangic: `const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t) { if (/webgl/.test(t)) return null; return g.apply(this, arguments); };` });
  await botBaslat(p2);
  await p2.waitForTimeout(4000);
  const r2 = await p2.evaluate(() => ({ gercek: game.ctx instanceof CanvasRenderingContext2D, neden: GLTuval.neden }));
  sina('b5 WebGL2 yok: 2D ile açılır, neden "webgl2-yok-ya-da-yazilim"', () => { assert.equal(r2.gercek, true); assert.equal(r2.neden, 'webgl2-yok-ya-da-yazilim'); });
  sina('b6 WebGL2 yok: hata yok', () => assert.deepEqual(h2.filter((m) => !/webgl|WebGL/i.test(m)), []));
  // GL bağlamı tuvale alındıktan sonra cephe kurulumu çökerse (burada: createSampler atar): tuval taze 2D'ye çevrilir, oyun açılır
  const { p: p3, hatalar: h3 } = await sayfa(b, '?webgl=zorla', { baslangic: `WebGL2RenderingContext.prototype.createSampler = function () { throw new Error('sahte örnekleyici hatası'); };` });
  await botBaslat(p3);
  await p3.waitForTimeout(4000);
  const r3 = await p3.evaluate(() => ({ gercek: game.ctx instanceof CanvasRenderingContext2D, neden: GLTuval.neden, baglanti: document.getElementById('game-canvas') === game.canvas, istenen: GLTuval.istenen(), run: game.running }));
  const n3 = await kareSay(p3);
  sina('b7 cephe kurulumu çökerse: oyun taze 2D tuvalle açılır, neden "kurulum", bayrak kapanır', () => { assert.equal(r3.gercek, true); assert.match(r3.neden, /^kurulum/); assert.equal(r3.baglanti, true); assert.equal(r3.istenen, false); assert.ok(r3.run); assert.ok(n3 > 5, 'kare ' + n3); });
  sina('b8 kurulum çökmesinde sayfa hatası yok', () => assert.deepEqual(h3.filter((m) => !/sahte örnekleyici|GLTuval/.test(m)), []));
  await b.close();
}

// ---------- (c) webgl=zorla, (d) kayıp, (e) boyut ----------
{
  const b = await chromium.launch({ executablePath: CHROMIUM, args: ARG });
  const { p, hatalar } = await sayfa(b, '?webgl=zorla');
  await botBaslat(p);
  await p.waitForTimeout(33000);
  const r = await p.evaluate(() => ({
    kayit: (window.oyunKaydi ? window.oyunKaydi.liste() : []).map((x) => x[3]).filter((m) => /^ekran kartı:/.test(m)), bilgi: window.GL2_BILGI,
    cephe: typeof game.ctx.kareBitir, gercek: game.ctx instanceof CanvasRenderingContext2D, sayac: GLTuval.sayac, toplam: GLTuval.toplam, mb: GLTuval.bellekMB(),
    kayip: game.ctx._kayip, tuval: [game.canvas.width, game.canvas.height], gl: [game.ctx._gl.drawingBufferWidth, game.ctx._gl.drawingBufferHeight], oto: window.__denemeOtoRapor(),
  }));
  console.log('(c) kayıt:', JSON.stringify(r.kayit), JSON.stringify(r.bilgi));
  console.log('(c) sayaç (son kare):', JSON.stringify(r.sayac), '| toplam kare:', r.toplam.kare, '| doku MB:', r.mb, '| öldürme:', r.oto.oldurme);
  sina('c1 cephe etkin (kareBitir var, game.ctx gerçek 2D değil)', () => { assert.equal(r.cephe, 'function'); assert.equal(r.gercek, false); });
  sina('c7 kayıt: oturum özetinde ekran kartı satırı (çizici webgl) ve GL2_BILGI', () => { assert.ok(r.bilgi && typeof r.bilgi === 'object'); assert.equal(r.kayit.length, 1, JSON.stringify(r.kayit)); assert.match(r.kayit[0], /çizici: webgl/); assert.match(r.kayit[0], /yazılım GL: (evet|hayır)/); });
  sina('c2 oyun 25 sn hatasız', () => assert.deepEqual(hatalar, []));
  sina('c3 kare çiziliyor ve dörtgenler basılıyor', () => { assert.ok(r.toplam.kare > 100, 'kare ' + r.toplam.kare); assert.ok(r.sayac.dortgen > 20, 'dörtgen ' + r.sayac.dortgen); });
  sina('c4 toplu çizim: çizim çağrısı dörtgen sayısını aşmaz', () => assert.ok(r.sayac.cizim <= r.sayac.dortgen + 1, JSON.stringify(r.sayac)));
  sina('c5 arka tampon = görüntü alanı', () => assert.deepEqual(r.tuval, r.gl));
  sina('c6 bellek makul (< 700 MB doku)', () => assert.ok(r.mb < 700, r.mb + ' MB'));
  // (e) boyut değişimi
  await p.setViewportSize({ width: 900, height: 500 });
  await p.waitForTimeout(1500);
  const e1 = await p.evaluate(() => ({ tuval: [game.canvas.width, game.canvas.height], gl: [game.ctx._gl.drawingBufferWidth, game.ctx._gl.drawingBufferHeight], W: game.ctx._W, H: game.ctx._H, kare: GLTuval.toplam.kare, lyr: game.ctx._lyrC ? [game.ctx._lyrC.width, game.ctx._lyrC.height] : null }));
  await p.setViewportSize({ width: 600, height: 900 });
  await p.waitForTimeout(1500);
  const e2 = await p.evaluate(() => ({ tuval: [game.canvas.width, game.canvas.height], W: game.ctx._W, H: game.ctx._H, kare: GLTuval.toplam.kare, lyr: game.ctx._lyrC ? [game.ctx._lyrC.width, game.ctx._lyrC.height] : null, say: GLTuval.sayac }));
  sina('e1 boyut değişimi: görüntü alanı ve katman tuvali yeni boyutta', () => { assert.deepEqual(e1.tuval, e1.gl); assert.equal(e1.W, e1.tuval[0]); assert.equal(e1.H, e1.tuval[1]); if (e1.lyr) assert.deepEqual(e1.lyr, e1.tuval); });
  sina('e2 ikinci boyut (dikey): sürer', () => { assert.equal(e2.W, e2.tuval[0]); assert.equal(e2.H, e2.tuval[1]); assert.ok(e2.kare > e1.kare); assert.ok(e2.say.dortgen > 5); if (e2.lyr) assert.deepEqual(e2.lyr, e2.tuval); });
  console.log('(e) hatalar:', JSON.stringify(hatalar).slice(0, 900));
  sina('e3 boyut değişimlerinde hata yok', () => assert.deepEqual(hatalar, []));
  await p.setViewportSize({ width: 1333, height: 747 });
  await p.waitForTimeout(1000);
  // (d1) kayıp → geri gelir
  const k1 = await p.evaluate(() => game.ctx.baglamiKaybet());
  await p.waitForTimeout(800);
  const kayip = await p.evaluate(() => ({ kayip: game.ctx._kayip, run: game.running }));
  const nk = await kareSay(p);
  await p.evaluate(() => game.ctx.baglamiGetir());
  await p.waitForTimeout(1500);
  const sonra = await p.evaluate(async () => { const t0 = GLTuval.toplam.kare; await new Promise((r) => setTimeout(r, 1500)); return { kayip: game.ctx._kayip, kare: GLTuval.toplam.kare - t0, dortgen: GLTuval.sayac.dortgen, hala: game.ctx instanceof CanvasRenderingContext2D, run: game.running }; });
  sina('d1 bağlam kaybında oyun çökmez, rAF sürer', () => { assert.ok(k1, 'WEBGL_lose_context yok'); assert.equal(kayip.kayip, true); assert.ok(kayip.run); assert.ok(nk > 5); });
  sina('d2 bağlam dönünce cephe yeniden kurulur ve çizer', () => { assert.equal(sonra.kayip, false); assert.ok(sonra.kare > 20, 'kare ' + sonra.kare); assert.ok(sonra.dortgen > 5); assert.equal(sonra.hala, false); });
  sina('d3 kayıp/dönüşte hata yok', () => assert.deepEqual(hatalar, []));
  // (d2) kayıp, dönmez → 2D'ye düşer
  await p.evaluate(() => game.ctx.baglamiKaybet());
  await p.waitForTimeout(6500);
  const dus = await p.evaluate(() => ({ gercek: game.ctx instanceof CanvasRenderingContext2D, neden: GLTuval.istenen(), run: game.running, canvasBagli: document.body.contains(game.canvas), esit: document.getElementById('game-canvas') === game.canvas }));
  const nd = await kareSay(p);
  await p.waitForTimeout(3000);
  const dus2 = await p.evaluate(() => ({ oto: window.__denemeOtoRapor(), gercek: game.ctx instanceof CanvasRenderingContext2D, yerli: /\[native code\]/.test(CanvasRenderingContext2D.prototype.fillRect.toString()) }));
  sina('d4 dönmeyen bağlam: oyun taze 2D tuvale geçer, bayrak kapanır', () => { assert.equal(dus.gercek, true); assert.equal(dus.neden, false); assert.ok(dus.run); assert.ok(dus.canvasBagli && dus.esit); });
  sina('d5 düşüşten sonra oyun hatasız sürer, prototipler geri alınır', () => { assert.ok(nd > 5, 'kare ' + nd); assert.equal(dus2.yerli, true); assert.deepEqual(hatalar, []); });
  await b.close();
}

// ---------- (f) Math.random ----------
{
  const dosyalar = ['www/gl-tuval.js', 'test/wgl1.test.mjs', 'test/wgl2.test.mjs', 'test/wgl3.test.mjs', 'araclar/wgl_olc.mjs'];
  for (const d of dosyalar) {
    const f = path.join(KOK, d);
    if (!fs.existsSync(f)) continue;
    const t = fs.readFileSync(f, 'utf8').split('\n').filter((s) => !/^\s*(\/\/|\*|\/\*)/.test(s) && !/sina\(|dosyalar|Math\.random yok|Math\.random\)/.test(s));
    sina('f ' + d + ' Math.random içermez', () => assert.ok(!t.some((s) => /Math\.random\s*\(/.test(s))));
  }
}
sunucu.close();
console.log(sonuclar.join('\n'));
console.log(`\n${sonuclar.length - basarisiz}/${sonuclar.length} geçti`);
process.exit(basarisiz ? 1 : 0);
