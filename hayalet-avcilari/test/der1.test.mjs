// DER1 (8 Aralık 2026): WebGL cephesinde (gl-tuval.js) yolculuk nehri (dere) görünmeli.
// Hata: yolculuk.js nehir suyunu ctx.clip(Path2D) içinde desenle doldurur. Cephe Path2D kırpmasını gizli katmanda BİRİM dönüşümle
// uyguluyordu (kamera ötelemesi ve dpr ölçeği unutuluyordu): kırpma yanlış yere düşüyor, telefonda ?webgl=1 ile dere suyu hiç görünmüyordu.
// Sınama: Dünya Turu bölümü 🤖 ile açılır (?webgl=zorla), döngü durdurulur, kamera bir nehir geçidine konur; aynı durum gerçek 2D tuvale ve
// cepheye çizilir. (a) 2D çiziminde nehir Path2D kırpmasıyla çizilmiş olmalı, (b) nehir şeridi (geçidin ekrandaki sütunu) ve (c) tüm kare 2D ile eşdeğer olmalı.
// Eski cephe: şerit pct belirgin düşer (su yok).
// Çalıştırma: PLAYWRIGHT_MODULE=... CHROMIUM=... node test/der1.test.mjs   (DER1_GLTUVAL=<dosya>: başka bir gl-tuval.js ile dene)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const WWW = path.join(KOK, 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const GLTUVAL = process.env.DER1_GLTUVAL || '';
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4', '.ogg': 'audio/ogg', '.glb': 'model/gltf-binary' };
const EK = ['deneme-guc.js', 'deneme-oto.js'];
const sunucu = http.createServer((q, r) => {
  const ad = decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html';
  if (ad === 'favicon.ico') { r.writeHead(204); return r.end(); }
  if (EK.includes(ad)) { r.writeHead(200, { 'content-type': 'text/javascript' }); return fs.createReadStream(path.join(KOK, 'araclar', ad)).pipe(r); }
  if (ad === 'gl-tuval.js' && GLTUVAL) { r.writeHead(200, { 'content-type': 'text/javascript' }); return fs.createReadStream(GLTUVAL).pipe(r); }
  const f = path.join(WWW, ad);
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  if (ad === 'index.html') {
    const t = fs.readFileSync(f, 'utf8').replace('<script src="game.js"></script>', '<script src="game.js"></script>\n' + EK.map((e) => `<script src="${e}"></script>`).join('\n'));
    r.writeHead(200, { 'content-type': 'text/html' }); return r.end(t);
  }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const PORT = sunucu.address().port;
const ARG = (process.env.GL_ARGS || '--enable-unsafe-swiftshader').split(' ').filter(Boolean);
const ESIK = { serit: 97, kare: 97, ort: 2 };

let gecen = 0, toplam = 0;
const sina = (ad, kosul, ek) => { toplam++; if (kosul) gecen++; console.log(`${kosul ? '✓' : '✗'} ${ad}${ek ? ' — ' + ek : ''}`); };

const b = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ARG });
const hatalar = [];
const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true });
p.on('pageerror', (e) => hatalar.push(e.message));
await p.addInitScript(() => {
  localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  window.claude = { use: async () => null };
  localStorage.setItem('deneme-oto-ilerleme', JSON.stringify({ bolumTamam: 0, ulkeTamam: 0, olum: 0, oldurme: 0, takilma: 0, faz: 'tur', ulke: 8, kalan: 5, rs: 808 }));
});
await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick|google-analytics/, (r) => r.abort());
await p.goto(`http://127.0.0.1:${PORT}/index.html?webgl=zorla`, { waitUntil: 'load' });
await p.waitForFunction(() => typeof startGameParcali === 'function' && !!window.__denemeOtoRapor, null, { timeout: 60000 });
await p.waitForTimeout(1500);
await p.mouse.click(195, 422);
await p.evaluate(() => { for (const bt of document.querySelectorAll('button')) if (/🤖/.test(bt.textContent)) { bt.click(); break; } });
await p.waitForFunction(() => typeof game !== 'undefined' && game.running && game.ctx && game.player && !game._yukle
  && game._yolculukDuzen && game._yolculukDuzen.zones.some((z) => z._gecitEgri), null, { timeout: 90000 });
await p.waitForTimeout(4000);

const s = await p.evaluate(async () => {
  _donguNo++; // oyun döngüsünü durdur
  const cephe = game.ctx;
  if (!cephe.kareBitir) return { hata: 'cephe yok: ' + (window.GLTuval && GLTuval.neden) };
  const z = game._yolculukDuzen.zones.find((q) => q._gecitEgri);
  // kamera: geçidin ortası ekranın ortasına, dikeyde dünyanın ortası
  game.camera.x = Math.max(0, Math.min(game.worldW - game.W, (z.gecitSol + z.gecitSag) / 2 - game.W / 2));
  game.camera.y = Math.max(0, Math.min(game.worldH - game.H, game.worldH / 2 - game.H / 2));
  const T = performance.now(), D = Date.now(); performance.now = () => T; Date.now = () => D;
  const tohum = (s0) => { let x = s0 >>> 0; return () => { x = (Math.imul(x, 1664525) + 1013904223) >>> 0; return x / 4294967296; }; };
  const W = game.canvas.width, H = game.canvas.height;
  const c2 = document.createElement('canvas'); c2.width = W; c2.height = H; const ctx2 = c2.getContext('2d');
  const bas = [cephe._a, cephe._b, cephe._c, cephe._d, cephe._e, cephe._f];
  // sınamanın kendisi: 2D çiziminde nehrin Path2D kırpması gerçekten çağrılıyor mu (yolculuk.js yolculukGecitCiz)
  let p2dKirp = 0; const asilClip = ctx2.clip.bind(ctx2); ctx2.clip = (a, b2) => { if (a instanceof Path2D) p2dKirp++; return b2 === undefined ? (a === undefined ? asilClip() : asilClip(a)) : asilClip(a, b2); };
  const ciz2 = () => { game.ctx = ctx2; ctx2.setTransform(...bas); Math.random = tohum(4242); try { render(); } finally { game.ctx = cephe; } };
  const cizG = () => { Math.random = tohum(4242); render(); cephe.kareBitir(); };
  // ısınma: nehir suyu deseni, kıyı şeritleri ve önbellekler hazırlansın (yolculukGecitOnHazirla çağrı başına bir parça yapar)
  for (let i = 0; i < 8; i++) { ciz2(); cizG(); await new Promise((r) => setTimeout(r, 250)); }
  p2dKirp = 0; ciz2(); const kirpSayisi = p2dKirp;
  const A = ctx2.getImageData(0, 0, W, H).data;
  cizG();
  const gl = cephe._gl, G = new Uint8Array(W * H * 4); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, G);
  // nehir şeridi: geçidin ekrandaki sütununun ortası (cihaz pikseli; kıyı şeritleri hariç), üst/alt arayüzden uzak
  const sx = W / game.W, gx0 = Math.max(0, Math.floor((z.gecitSol - game.camera.x) * sx)), gx1 = Math.min(W, Math.ceil((z.gecitSag - game.camera.x) * sx));
  const orta = (gx0 + gx1) / 2, yari = Math.max(4, (gx1 - gx0) * 0.2), sx0 = Math.floor(orta - yari), sx1 = Math.ceil(orta + yari);
  const y0 = Math.floor(H * 0.25), y1 = Math.floor(H * 0.85);
  let iyi = 0, topl = 0, n = 0, sIyi = 0, sN = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4, j = ((H - 1 - y) * W + x) * 4, al = A[i + 3];
    let m = 0;
    for (let k = 0; k < 4; k++) { const pp = k < 3 ? Math.round(A[i + k] * al / 255) : al, q = G[j + k]; const f = Math.abs(pp - q); topl += f; if (f > m) m = f; }
    n++; if (m <= 8) iyi++;
    if (x >= sx0 && x < sx1 && y >= y0 && y < y1) {
      sN++; if (m <= 8) sIyi++;
    }
  }
  return { W, H, gx0, gx1, kare: +(iyi / n * 100).toFixed(2), ort: +(topl / (n * 4)).toFixed(3), serit: sN ? +(sIyi / sN * 100).toFixed(2) : 0, sN,
    kirpSayisi, yedek: GLTuval.sayac.yedekIslem };
});
if (s.hata) { sina('cephe kuruldu', false, s.hata); }
else {
  sina('nehir geçidi ekranda', s.gx1 - s.gx0 > 20 && s.sN > 1000, `şerit x ${s.gx0}-${s.gx1} (${s.sN} px)`);
  sina('nehir suyu Path2D kırpmasıyla çizildi (sınamanın kendisi)', s.kirpSayisi >= 1, `${s.kirpSayisi} kez`);
  sina(`nehir şeridi 2D ile eşdeğer: WebGL'de su görünür (pct ≥ ${ESIK.serit})`, s.serit >= ESIK.serit, `pct=${s.serit}`);
  sina(`tüm kare 2D ile eşdeğer (pct ≥ ${ESIK.kare}, ort ≤ ${ESIK.ort})`, s.kare >= ESIK.kare && s.ort <= ESIK.ort, `pct=${s.kare} ort=${s.ort} yedek ${s.yedek}`);
}
sina('sayfa hatası yok', hatalar.length === 0, hatalar[0]);
await b.close(); sunucu.close();
console.log(`\nDER1: ${gecen}/${toplam} geçti`);
process.exit(gecen === toplam ? 0 : 1);
