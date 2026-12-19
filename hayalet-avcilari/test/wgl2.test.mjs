// WGL2 (7 Aralık 2026): GLTuval gerçek sahne eşdeğerliği. Oyun ?webgl=zorla ile açılır; sahne (🤖 ya da elle kurulan) bir süre oynar, sonra
// döngü durdurulur, performance.now/Date.now sabitlenir, Math.random tohumlu sahteyle değiştirilir (her çizimden önce aynı tohum) ve AYNI oyun
// durumu iki kez çizilir: bir kez gerçek 2D bağlamlı aynı boyutta tuvale (game.ctx geçici değiştirilir), bir kez cepheyle. Piksel farkı ölçülür
// (önceden çarpılmış RGBA); 2D, GL ve fark görüntüleri PNG olarak WGL_CIKTI klasörüne yazılır.
// Sahneler: oyun başı, klasik savaş, boss, Dünya Turu ülkeleri (5, 30); telefon (390×844 dpr 2) ve tablet (1333×747 dpr 1,5).
// Eşik (ölçülerek ayarlandı): piksellerin ≥ %97'si kanal başına ±8 içinde VE ortalama mutlak fark ≤ 2 (dönmüş sprite kenarlarında 2D yumuşatma yapar, cephe yapmaz).
// Çalıştırma: PLAYWRIGHT_MODULE=... CHROMIUM=... WGL_CIKTI=<klasör> node test/wgl2.test.mjs [sahne-adı-parçası]
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const WWW = path.join(KOK, 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const CIKTI = process.env.WGL_CIKTI || '';
const SUZ = process.argv[2] || '';
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4', '.ogg': 'audio/ogg', '.glb': 'model/gltf-binary' };
const EK = ['deneme-guc.js', 'deneme-oto.js'];
const sunucu = http.createServer((q, r) => {
  const ad = decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html';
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
const ARG = (process.env.GL_ARGS || '--enable-unsafe-swiftshader').split(' ').filter(Boolean);
const EKRANLAR = { tablet: [1333, 747, 1.5], telefon: [390, 844, 2] };
const SAHNELER = [
  { ad: 'basla', kur: 'basla', bekle: 2500 },
  { ad: 'savas', kur: 'bot', ilr: { faz: 'klasik', ulke: 1, kalan: 5, rs: 777 }, bekle: 18000 },
  { ad: 'boss', kur: 'boss', bekle: 3500 },
  { ad: 'tur5', kur: 'bot', ilr: { faz: 'tur', ulke: 5, kalan: 5, rs: 4242 }, bekle: 16000 },
  { ad: 'tur30', kur: 'bot', ilr: { faz: 'tur', ulke: 30, kalan: 5, rs: 99 }, bekle: 16000 },
];
const ESIK = [97, 2];
let gecen = 0, toplam = 0;
const tablo = [];

const b = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ARG });
for (const [ekAd, [G, Y, DPR]] of Object.entries(EKRANLAR)) {
  for (const S of SAHNELER) {
    const ad = `${ekAd}-${S.ad}`;
    if (SUZ && !ad.includes(SUZ)) continue;
    const hatalar = [];
    const p = await b.newPage({ viewport: { width: G, height: Y }, deviceScaleFactor: DPR, hasTouch: true });
    p.on('pageerror', (e) => hatalar.push(e.message));
    await p.addInitScript((ilr) => {
      localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
      window.claude = { use: async () => null };
      if (ilr) localStorage.setItem('deneme-oto-ilerleme', JSON.stringify(Object.assign({ bolumTamam: 0, ulkeTamam: 0, olum: 0, oldurme: 0, takilma: 0 }, ilr)));
    }, S.ilr || null);
    await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick|google-analytics/, (r) => r.abort());
    await p.goto(`http://127.0.0.1:${PORT}/index.html?webgl=zorla`, { waitUntil: 'load' });
    await p.waitForFunction(() => typeof startGameParcali === 'function' && !!window.__denemeOtoRapor, null, { timeout: 60000 });
    await p.waitForTimeout(1500);
    await p.mouse.click(G / 2, Y / 2);
    if (S.kur === 'bot') {
      await p.evaluate(() => { for (const bt of document.querySelectorAll('button')) if (/🤖/.test(bt.textContent)) { bt.click(); break; } });
    } else {
      await p.evaluate((k) => {
        const hazir = () => {
          if (k === 'basla') { startGameParcali(); return; }
          if (k === 'boss') { startGame(); game.paused = false; game.level = 10; buildWalls(); buildWaters(); buildHazards(); game.ghosts = []; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9; game.player.invuln = 1e9; spawnBoss(); for (let i = 0; i < 6; i++) spawnGhost(); }
        };
        hazir();
      }, S.kur);
    }
    try { await p.waitForFunction(() => typeof game !== 'undefined' && game.running && game.ctx && game.player && !game._yukle, null, { timeout: 90000 }); }
    catch (e) { console.log('✗', ad, 'oyun başlamadı'); await p.close(); toplam++; continue; }
    await p.waitForTimeout(S.bekle);
    const s = await p.evaluate(async () => {
      _donguNo++; // oyun döngüsünü durdur
      const cephe = game.ctx;
      if (!cephe.kareBitir) return { hata: 'cephe yok: ' + (window.GLTuval && GLTuval.neden) };
      const T = performance.now(), D = Date.now(); performance.now = () => T; Date.now = () => D;
      const tohum = (s0) => { let x = s0 >>> 0; return () => { x = (Math.imul(x, 1664525) + 1013904223) >>> 0; return x / 4294967296; }; };
      const W = game.canvas.width, H = game.canvas.height;
      const c2 = document.createElement('canvas'); c2.width = W; c2.height = H; const ctx2 = c2.getContext('2d');
      const bas = [cephe._a, cephe._b, cephe._c, cephe._d, cephe._e, cephe._f];
      const ciz2 = () => { game.ctx = ctx2; ctx2.setTransform(...bas); Math.random = tohum(31337); try { render(); } finally { game.ctx = cephe; } };
      const cizG = () => { Math.random = tohum(31337); render(); cephe.kareBitir(); };
      // ısınma: önbellekler kurulsun, görüntüler yüklensin
      ciz2(); cizG(); await new Promise((r) => setTimeout(r, 600)); ciz2(); cizG();
      ciz2();
      const A = ctx2.getImageData(0, 0, W, H).data;
      GLTuval.sayac && 0;
      cizG();
      const sayac = GLTuval.sayac; // kareBitir sayacı: yalnız bu kare
      const gl = cephe._gl, G = new Uint8Array(W * H * 4); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, G);
      let iyi = 0, topl = 0, mx = 0; const d2 = new Uint8ClampedArray(W * H * 4), gl2 = new Uint8ClampedArray(W * H * 4), fark = new Uint8ClampedArray(W * H * 4);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const i = (y * W + x) * 4, j = ((H - 1 - y) * W + x) * 4, al = A[i + 3];
        let m = 0;
        for (let k = 0; k < 4; k++) {
          const p = k < 3 ? Math.round(A[i + k] * al / 255) : al, q = G[j + k];
          d2[i + k] = p; gl2[i + k] = q; const f = Math.abs(p - q); topl += f; if (f > m) m = f;
        }
        d2[i + 3] = 255; gl2[i + 3] = 255;
        if (m <= 8) iyi++; if (m > mx) mx = m;
        const v = Math.min(255, m * 6); fark[i] = v; fark[i + 1] = v; fark[i + 2] = v; fark[i + 3] = 255;
      }
      const png = (arr) => { const c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d').putImageData(new ImageData(arr, W, H), 0, 0); return c.toDataURL('image/png'); };
      return { W, H, pct: +(iyi / (W * H) * 100).toFixed(2), ort: +(topl / (W * H * 4)).toFixed(3), max: mx, sayac, mb: GLTuval.bellekMB(), png: { d2: png(d2), gl: png(gl2), fark: png(fark) } };
    });
    toplam++;
    if (s.hata) { console.log('✗', ad, s.hata); await p.close(); continue; }
    const tamam = s.pct >= ESIK[0] && s.ort <= ESIK[1] && hatalar.length === 0;
    if (tamam) gecen++;
    tablo.push({ ad, W: s.W, H: s.H, pct: s.pct, ort: s.ort, max: s.max, yedek: s.sayac.yedekIslem, bosaltma: s.sayac.bosaltma, dortgen: s.sayac.dortgen, cizim: s.sayac.cizim, yuk: s.sayac.yuklenenPx, mb: s.mb });
    console.log(`${tamam ? '✓' : '✗'} ${ad.padEnd(16)} ${s.W}x${s.H} pct=${s.pct} ort=${s.ort} max=${s.max} | yedek ${s.sayac.yedekIslem} boşaltma ${s.sayac.bosaltma} dörtgen ${s.sayac.dortgen} çizim ${s.sayac.cizim} yükl.px ${s.sayac.yuklenenPx} | doku ${s.mb} MB${hatalar.length ? ' | HATA ' + hatalar[0].slice(0, 120) : ''}`);
    if (CIKTI) for (const k of ['d2', 'gl', 'fark']) fs.writeFileSync(path.join(CIKTI, `wgl2-${ad}-${k}.png`), Buffer.from(s.png[k].split(',')[1], 'base64'));
    await p.close();
  }
}
await b.close(); sunucu.close();
console.log(`\n${gecen}/${toplam} geçti (eşik: pct ≥ ${ESIK[0]}, ort ≤ ${ESIK[1]})`);
process.exit(gecen === toplam ? 0 : 1);
