// WGL1 (7 Aralık 2026): GLTuval ölçüm aracı. Oyunu deneme sayfasındaki gibi açar (deneme-guc.js + deneme-oto.js), 🤖 oynatıcıyı başlatır;
// her yapılandırma (tarayıcı kipi × CPU yavaşlatma × ekran × bayrak) için ayrı tarayıcı açar ve ölçer:
//   - oyun: ısınma sonrası N sn 🤖 ile oynarken render() (+ GL'de kareBitir + isteğe gl.finish) ms ortanca/p95, rAF aralığı ortanca/p95, 50/100 ms üstü kare, kare/sn
//   - sahne: aynı dondurulmuş sahnede render()'ı N kez koşar (her kare rAF ile bekler; GL'de gl.finish dahil)
//   node araclar/wgl_olc.mjs --webgl 0,zorla --cpu 4,6 --boyut tablet,telefon --kip gpu,s2d,yazilim --sn 60 --sahne 90 --tekrar 2 [--json cikti.json] [--debug]
//   --webgl: 0 (bayrak kapalı), 1, zorla ; --kip: gpu (varsayılan Chrome), s2d (2D tuval yazılımda, GL donanımda), yazilim (hepsi yazılımda)
//   --tarayici "<ek chrome argümanları>"  --vsyncyok (rAF'ı 60 Hz'e kilitleme)  --ilk 20 (ısınma sn)
// Ortam: PLAYWRIGHT_MODULE, CHROMIUM.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = (ad, v) => { const i = process.argv.indexOf('--' + ad); return i > 0 ? process.argv[i + 1] : v; };
const liste = (ad, v) => String(arg(ad, v)).split(',').filter(Boolean);
const WEBGLLER = liste('webgl', '0,zorla'), CPULER = liste('cpu', '4').map(Number), BOYUTLAR = liste('boyut', 'tablet'), KIPLER = liste('kip', 'gpu');
const SN = +arg('sn', 60), SAHNE_N = +arg('sahne', 0), TEKRAR = +arg('tekrar', 1), ILK = +arg('ilk', 20), WWW = path.resolve(KOK, arg('www', 'www'));
const EK_ARG = (arg('tarayici', '') || '').split(' ').filter(Boolean), VSYNCYOK = process.argv.includes('--vsyncyok'), DEBUG = process.argv.includes('--debug');
const FINISH = !process.argv.includes('--finishyok');
const ULKELER = liste('ulke', '');  // örn. --ulke 1,5,30: 🤖 bu Dünya Turu ülkesinden başlar (boşsa varsayılan ilerleme); --klasik: klasik bölümler
const JSON_CIKTI = arg('json', null);
const BOYUT = { tablet: [1333, 747, 1.5], telefon: [390, 844, 2] };
const KIP_ARG = { gpu: [], s2d: ['--disable-accelerated-2d-canvas'], yazilim: ['--disable-gpu', '--enable-unsafe-swiftshader'] };
const { chromium } = await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE || 'playwright').href);

const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.ogg': 'audio/ogg', '.m4a': 'audio/mp4', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml' };
const EK = ['deneme-guc.js', 'deneme-oto.js'];
const sunucu = http.createServer((q, r) => {
  const ad = decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html';
  if (EK.includes(ad)) { r.writeHead(200, { 'content-type': 'text/javascript' }); return fs.createReadStream(path.join(KOK, 'araclar', ad)).pipe(r); }
  const f = path.join(WWW, ad);
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  if (ad === 'index.html') {
    const t = fs.readFileSync(f, 'utf8').replace('<script src="game.js"></script>', '<script src="game.js"></script>\n' + EK.map((e) => `<script src="${e}"></script>`).join('\n'));
    r.writeHead(200, { 'content-type': 'text/html' }); return r.end(t);
  }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const PORT = sunucu.address().port;

const ort = (d) => { if (!d.length) return 0; const s = d.slice().sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; };
const yuzde = (d, q) => { if (!d.length) return 0; const s = d.slice().sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(s.length * q))]; };
const yv = (v) => Math.round(v * 100) / 100;

async function kos(yap) {
  const [G, Y, DPR] = BOYUT[yap.boyut];
  const args = ['--autoplay-policy=no-user-gesture-required', ...KIP_ARG[yap.kip], ...EK_ARG];
  if (VSYNCYOK) args.push('--disable-gpu-vsync', '--disable-frame-rate-limit');
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args });
  const p = await b.newPage({ viewport: { width: G, height: Y }, deviceScaleFactor: DPR, hasTouch: true });
  const hatalar = [];
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript((ilr) => {
    if (ilr) localStorage.setItem('deneme-oto-ilerleme', JSON.stringify(Object.assign({ bolumTamam: 0, ulkeTamam: 0, olum: 0, oldurme: 0, takilma: 0 }, ilr)));
    localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
    localStorage.removeItem('hayaletAvcilariCozKat');
    window.__kayitlar = [];
    window.claude = { use: async () => null };
  }, yap.ulke ? { faz: yap.ulke === 'klasik' ? 'klasik' : 'tur', ulke: +yap.ulke || 1, kalan: 6, rs: 1000 + (+yap.ulke || 0) } : null);
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick|google-analytics/, (r) => r.abort());
  await p.goto(`http://127.0.0.1:${PORT}/index.html?webgl=${yap.webgl}${DEBUG ? '&gldebug=1' : ''}`, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGameParcali === 'function' && !!window.__denemeOtoRapor, null, { timeout: 60000 });
  await p.waitForTimeout(2000);
  const cdp = await p.context().newCDPSession(p);
  if (yap.cpu > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: yap.cpu });
  await p.mouse.click(G / 2, Y / 2);
  await p.evaluate(() => { for (const bt of document.querySelectorAll('button')) if (/🤖/.test(bt.textContent)) { bt.click(); break; } });
  await p.waitForFunction(() => typeof game !== 'undefined' && game.running && game.ctx, null, { timeout: 90000 });
  const bilgi = await p.evaluate(() => {
    const c = document.createElement('canvas'), g = c.getContext('webgl2'); let gpu = '?';
    if (g) { const e = g.getExtension('WEBGL_debug_renderer_info'); gpu = e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'bilinmiyor'; }
    return { gpu, cizici: game.ctx.kareBitir ? 'webgl' : '2d', neden: window.GLTuval ? GLTuval.neden : '', tuval: [game.canvas.width, game.canvas.height] };
  });
  await p.waitForTimeout(ILK * 1000);
  // ölçüm kancaları
  await p.evaluate((finish) => {
    const O = window.__olc = { r: [], raf: [], sy0: window.GLTuval ? JSON.parse(JSON.stringify(GLTuval.toplam)) : null, t0: performance.now(), n: 0 };
    const asil = window.render;
    window.render = function () { const t = performance.now(); asil.apply(this, arguments); O.r.push(performance.now() - t); };
    const c = game.ctx;
    if (c.kareBitir) { const o = c.kareBitir.bind(c); c.kareBitir = function () { const t = performance.now(); o(); if (finish) c._gl.finish(); const d = performance.now() - t; if (O.r.length) O.r[O.r.length - 1] += d; }; }
    let on = 0; const tik = (t) => { if (on) O.raf.push(t - on); on = t; O.n++; if (!O.dur) requestAnimationFrame(tik); };
    requestAnimationFrame(tik);
  }, FINISH);
  await p.waitForTimeout(SN * 1000);
  const oyun = await p.evaluate(() => {
    const O = window.__olc; O.dur = true; const sure = (performance.now() - O.t0) / 1000;
    const r = { r: O.r, raf: O.raf, sure, sayac: null, yedek: null };
    if (window.GLTuval && GLTuval.son) {
      const t = GLTuval.toplam, s0 = O.sy0 || {}, d = {}; for (const k in t) d[k] = t[k] - (s0[k] || 0);
      r.sayac = d; r.yedek = GLTuval.yedekDokum; r.bellekMB = GLTuval.bellekMB();
    }
    return r;
  });
  const o = {
    ...yap, ...bilgi, render_ort: yv(ort(oyun.r)), render_p95: yv(yuzde(oyun.r, 0.95)), raf_ort: yv(ort(oyun.raf)), raf_p95: yv(yuzde(oyun.raf, 0.95)),
    a50: oyun.raf.filter((x) => x > 50).length, a100: oyun.raf.filter((x) => x > 100).length, kareSn: yv(oyun.raf.length / oyun.sure), kare: oyun.raf.length, hatalar: hatalar.slice(0, 5)
  };
  if (oyun.sayac && oyun.sayac.kare) { const n = oyun.sayac.kare; o.kareBasi = {}; for (const k in oyun.sayac) if (k !== 'kare' && k !== 'dokuBellekMB' && k !== 'dokuSayisi') o.kareBasi[k] = yv(oyun.sayac[k] / n); o.dokuBellekMB = oyun.bellekMB; }
  if (DEBUG && oyun.yedek) { const n = oyun.sayac ? oyun.sayac.kare : 1; o.yedekDokum = Object.entries(oyun.yedek).sort((a, c) => c[1] - a[1]).slice(0, 40).map(([k, v]) => [k, yv(v / n)]); }
  // dondurulmuş sahne
  if (SAHNE_N > 0) {
    const s = await p.evaluate(async ([n, finish]) => {
      _donguNo++; // oyun döngüsünü durdur
      const gl = game.ctx._gl, rs = [], aralik = [];
      await new Promise((r) => requestAnimationFrame(r));
      const asil = window.render;
      let on = performance.now();
      for (let i = 0; i < n; i++) {
        const t = performance.now(); asil(); if (game.ctx.kareBitir) { game.ctx.kareBitir(); if (finish && gl) gl.finish(); }
        rs.push(performance.now() - t);
        await new Promise((r) => requestAnimationFrame(r));
        const t2 = performance.now(); aralik.push(t2 - on); on = t2;
      }
      return { rs, aralik };
    }, [SAHNE_N, FINISH]);
    o.sahne = { render_ort: yv(ort(s.rs)), render_p95: yv(yuzde(s.rs, 0.95)), raf_ort: yv(ort(s.aralik)), raf_p95: yv(yuzde(s.aralik, 0.95)) };
  }
  await b.close();
  return o;
}

const sonuclar = [];
for (let t = 0; t < TEKRAR; t++) {
  for (const ulke of (ULKELER.length ? ULKELER : [''])) for (const kip of KIPLER) for (const boyut of BOYUTLAR) for (const cpu of CPULER) for (const webgl of WEBGLLER) {
    const yap = { tekrar: t + 1, kip, boyut, cpu, webgl, ulke };
    try {
      const o = await kos(yap); sonuclar.push(o);
      console.log(`[${t + 1}] ${ulke ? 'ülke=' + ulke + ' ' : ''}kip=${kip} boyut=${boyut} cpu=${cpu}x webgl=${webgl} (${o.cizici}, ${o.tuval.join('x')}): render ${o.render_ort}/${o.render_p95} ms, rAF ${o.raf_ort}/${o.raf_p95} ms, >50:${o.a50} >100:${o.a100}, ${o.kareSn} kare/sn` + (o.sahne ? ` | sahne render ${o.sahne.render_ort}/${o.sahne.render_p95} rAF ${o.sahne.raf_ort}/${o.sahne.raf_p95}` : '') + (o.hatalar.length ? ' HATA ' + o.hatalar[0] : ''));
      if (o.kareBasi) console.log('    kare başı', JSON.stringify(o.kareBasi), 'doku MB', o.dokuBellekMB);
      if (o.yedekDokum) for (const [k, v] of o.yedekDokum) console.log('    yedek', v, k);
    } catch (e) { console.log('HATA', JSON.stringify(yap), e.message.split('\n')[0]); }
  }
}
if (JSON_CIKTI) fs.writeFileSync(JSON_CIKTI, JSON.stringify(sonuclar, null, 1));
sunucu.close();
