// TBL1 (8 Aralık 2026): 2D kipte RESİM kaynaklı desen dolgularını (createPattern(IMG) → fillRect / fill) tarar. Chrome'da bu dolgular
// hızlandırılmış tuvalde çok pahalıdır (nehir geçidi karesi 35 ms). 🤖 bot tablet boyutunda (800×1224, dpr 1,5) oynar; her pencerede
// kare sayısı ve en çok süre tutan çağıran yerler (kare başı çağrı, kare başı ms, kaynak @ dosya:satır) yazılır.
// node araclar/tbl1_desen_tara.mjs [faz=klasik|tur] [ulke] [bekleSn] [pencereSn]     ESKI=<klasör>: aynı adlı dosyalar www yerine oradan sunulur
// Ortam: PLAYWRIGHT_MODULE, CHROMIUM.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), WWW = path.join(KOK, 'www');
const { chromium } = await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE || 'playwright').href);
const FAZ = process.argv[2] || 'klasik', ULKE = Number(process.argv[3] || 1), BEKLE = Number(process.argv[4] || 25);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4', '.ogg': 'audio/ogg', '.glb': 'model/gltf-binary' };
const EK = ['deneme-guc.js', 'deneme-oto.js'];
const sunucu = http.createServer((q, r) => {
  const ad = decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html';
  if (ad === 'favicon.ico') { r.writeHead(204); return r.end(); }
  if (EK.includes(ad)) { r.writeHead(200, { 'content-type': 'text/javascript' }); return fs.createReadStream(path.join(KOK, 'araclar', ad)).pipe(r); }
  if (process.env.ESKI && fs.existsSync(path.join(process.env.ESKI, ad))) { r.writeHead(200, { 'content-type': 'text/javascript' }); return fs.createReadStream(path.join(process.env.ESKI, ad)).pipe(r); }
  const f = path.join(WWW, ad);
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  if (ad === 'index.html') { const t = fs.readFileSync(f, 'utf8').replace('<script src="game.js"></script>', '<script src="game.js"></script>\n' + EK.map((e) => `<script src="${e}"></script>`).join('\n')); r.writeHead(200, { 'content-type': 'text/html' }); return r.end(t); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const PORT = sunucu.address().port;
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 800, height: 1224 }, deviceScaleFactor: 1.5, hasTouch: true });
const hatalar = []; p.on('pageerror', (e) => hatalar.push(e.message));
await p.addInitScript((ilr) => {
  localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  window.claude = { use: async () => null };
  localStorage.setItem('deneme-oto-ilerleme', JSON.stringify(Object.assign({ bolumTamam: 0, ulkeTamam: 0, olum: 0, oldurme: 0, takilma: 0 }, ilr)));
  window.__desen = { kaynak: new WeakMap(), say: {}, ms: {}, kare: 0 };
  const CP = CanvasRenderingContext2D.prototype;
  const _cp = CP.createPattern;
  CP.createPattern = function (img, rep) {
    const d = _cp.call(this, img, rep);
    if (d) {
      let tur;
      if (typeof HTMLCanvasElement !== 'undefined' && img instanceof HTMLCanvasElement) tur = 'tuval';
      else if (typeof HTMLImageElement !== 'undefined' && img instanceof HTMLImageElement) { const s = String(img.src || ''); const par = s.split('?')[0].split('#')[0].split('/').pop() || s; tur = 'IMG:' + par; }
      else tur = 'diger';
      window.__desen.kaynak.set(d, tur);
    }
    return d;
  };
  const _fr = CP.fillRect, _fl = CP.fill;
  const _cagiran = () => {
    const st = new Error().stack || '';
    const satirlar = st.split('\n');
    const bulunan = [];
    for (const s of satirlar) {
      const m = s.match(/([\w-]+\.js):(\d+)/);
      if (m) { bulunan.push(m[1] + ':' + m[2]); if (bulunan.length >= 2) break; }
    }
    return bulunan.join(' < ');
  };
  const _olc = (ctx, fn, args) => {
    const fs = ctx.fillStyle;
    if (fs && typeof CanvasPattern !== 'undefined' && fs instanceof CanvasPattern) {
      const tur = window.__desen.kaynak.get(fs);
      if (tur && tur !== 'tuval') {
        const cag = _cagiran();
        const t0 = performance.now();
        const r = fn.apply(ctx, args);
        const dt = performance.now() - t0;
        const k = tur + ' @ ' + cag;
        window.__desen.say[k] = (window.__desen.say[k] || 0) + 1;
        window.__desen.ms[k] = (window.__desen.ms[k] || 0) + dt;
        return r;
      }
    }
    return fn.apply(ctx, args);
  };
  CP.fillRect = function () { return _olc(this, _fr, arguments); };
  CP.fill = function () { return _olc(this, _fl, arguments); };
  const _kare = () => { window.__desen.kare++; requestAnimationFrame(_kare); };
  requestAnimationFrame(_kare);
}, { faz: FAZ, ulke: ULKE, kalan: 5, rs: 777 });
await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick|google-analytics/, (r) => r.abort());
await p.goto(`http://127.0.0.1:${PORT}/index.html?webgl=0`, { waitUntil: 'load' });
await p.waitForFunction(() => typeof startGameParcali === 'function' && !!window.__denemeOtoRapor, null, { timeout: 60000 });
await p.waitForTimeout(1500);
await p.mouse.click(400, 612);
await p.evaluate(() => { for (const bt of document.querySelectorAll('button')) if (/🤖/.test(bt.textContent)) { bt.click(); break; } });
await p.waitForFunction(() => typeof game !== 'undefined' && game.running && game.ctx && game.player && !game._yukle, null, { timeout: 90000 });
await p.waitForTimeout(5000);
const PENCERE = Number(process.argv[5] || 30);
for (let i = 0; i < Math.ceil(BEKLE / PENCERE); i++) {
await p.evaluate(() => { window.__desen.say = {}; window.__desen.ms = {}; window.__desen.kare = 0; });
await p.waitForTimeout(PENCERE * 1000);
const s = await p.evaluate(() => {
  const kare = window.__desen.kare || 1;
  const say = window.__desen.say, ms = window.__desen.ms;
  const lav = (game.lavas || []).length;
  const d = Object.keys(ms).sort((a, b) => ms[b] - ms[a]).slice(0, 10).map((k) => [say[k] || 0, ms[k] || 0, k]);
  return { kare, level: game.level, lav, hay: (game.ghosts || []).length, d };
});
console.log(JSON.stringify({ pencere: i, kare: s.kare, level: s.level, lav: s.lav, hay: s.hay }));
for (const [c, m, k] of s.d) console.log((c / s.kare).toFixed(1).padStart(6), (m / s.kare).toFixed(2).padStart(8), ' ', k);
}
if (hatalar.length) console.log('HATA', hatalar.slice(0, 3));
await b.close(); sunucu.close();
