// TBL1 (8 Aralık 2026): zayıf tablet ölçümü. Oyunu tablet boyutunda (800×1224, dpr 1,5) açar, 🤖 ile klasik/tur bölümüne girer,
// döngüyü durdurur ve seçilen SAHNEYİ (kamera nehir geçidinde / nehirsiz düzlükte) N kare çizer. Her kare rAF ile beklenir:
//   çizim ms (render + GL'de kareBitir), rAF aralığı (tüm boru hattı; --vsyncyok ile ekran yenilemesine kilitlenmez),
//   GL'de kare başı yedek / boşaltma / yüklenen piksel, 2D'de oluşturulan tuval sayısı ve JS yığını.
// node araclar/tbl1_olc.mjs --webgl 0,zorla --sahne nehir,duz --cpu 1,4 --kip gpu,s2d --kare 240 [--vsyncyok] [--faz klasik --ulke 1]
//   [--degis gl-tuval.js=<dosya>,yolculuk.js=<dosya>]  (önce/sonra karşılaştırması: www'deki dosya yerine başka dosya sunulur)
//   [--profil] (CDP işlemci profili: en sıcak işlevler, yerli çağrılar çağıranıyla)  [--yama <dosya.js>] (ölçümden önce sayfada çalıştırılacak deneme kodu)
//   [--coz 0.5]  (çözünürlük katı: tuval küçültülür; tabletteki 600×918 için 0.5)   [--json cikti.json]   [--dokum] (gldebug yedek dökümü)
// Ortam: PLAYWRIGHT_MODULE, CHROMIUM.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), WWW = path.join(KOK, 'www');
const arg = (ad, v) => { const i = process.argv.indexOf('--' + ad); return i > 0 ? process.argv[i + 1] : v; };
const liste = (ad, v) => String(arg(ad, v)).split(',').filter(Boolean);
const WEBGLLER = liste('webgl', '0,zorla'), SAHNELER = liste('sahne', 'nehir,duz'), CPULER = liste('cpu', '1').map(Number), KIPLER = liste('kip', 'gpu');
const KARE = +arg('kare', 240), FAZ = arg('faz', 'klasik'), ULKE = +arg('ulke', 1), COZ = +arg('coz', 0);
const PROFIL = process.argv.includes('--profil'), VSYNCYOK = process.argv.includes('--vsyncyok'), DOKUM = process.argv.includes('--dokum'), JSON_CIKTI = arg('json', null);
const YAMA = arg('yama', null) ? fs.readFileSync(arg('yama', null), 'utf8') : ''; // ölçümden önce sayfada çalıştırılacak deneme kodu
const DEGIS = Object.fromEntries(liste('degis', '').map((s) => { const i = s.indexOf('='); return [s.slice(0, i), s.slice(i + 1)]; }));
const KIP_ARG = { gpu: [], s2d: ['--disable-accelerated-2d-canvas'], yazilim: ['--disable-gpu', '--enable-unsafe-swiftshader'] };
const { chromium } = await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE || 'playwright').href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4', '.ogg': 'audio/ogg', '.glb': 'model/gltf-binary' };
const EK = ['deneme-guc.js', 'deneme-oto.js'];
const sunucu = http.createServer((q, r) => {
  const ad = decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html';
  if (ad === 'favicon.ico') { r.writeHead(204); return r.end(); }
  if (EK.includes(ad)) { r.writeHead(200, { 'content-type': 'text/javascript' }); return fs.createReadStream(path.join(KOK, 'araclar', ad)).pipe(r); }
  if (DEGIS[ad]) { r.writeHead(200, { 'content-type': 'text/javascript' }); return fs.createReadStream(DEGIS[ad]).pipe(r); }
  const f = path.join(WWW, ad);
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  if (ad === 'index.html') { const t = fs.readFileSync(f, 'utf8').replace('<script src="game.js"></script>', '<script src="game.js"></script>\n' + EK.map((e) => `<script src="${e}"></script>`).join('\n')); r.writeHead(200, { 'content-type': 'text/html' }); return r.end(t); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const PORT = sunucu.address().port;
const yv = (v) => Math.round(v * 100) / 100;
const ort = (d) => { if (!d.length) return 0; const s = d.slice().sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; };
const yuzde = (d, q) => { if (!d.length) return 0; const s = d.slice().sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(s.length * q))]; };

async function kos(yap) {
  const args = ['--autoplay-policy=no-user-gesture-required', ...KIP_ARG[yap.kip]];
  if (VSYNCYOK) args.push('--disable-gpu-vsync', '--disable-frame-rate-limit');
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args });
  try {
    const p = await b.newPage({ viewport: { width: 800, height: 1224 }, deviceScaleFactor: 1.5, hasTouch: true });
    const hatalar = []; p.on('pageerror', (e) => hatalar.push(e.message)); p.on('console', (m) => { if (m.text().startsWith('BILGI')) console.log(m.text().slice(0, 1200)); });
    await p.addInitScript(([ilr, coz]) => {
      localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
      if (coz) localStorage.setItem('hayaletAvcilariCozKat', JSON.stringify({ kat: coz, t: Date.now(), s: 2 })); else localStorage.removeItem('hayaletAvcilariCozKat');
      window.claude = { use: async () => null };
      localStorage.setItem('deneme-oto-ilerleme', JSON.stringify(Object.assign({ bolumTamam: 0, ulkeTamam: 0, olum: 0, oldurme: 0, takilma: 0 }, ilr)));
      // oluşturulan tuvaller (2D'nin zamanla kötüleşmesi için gösterge)
      const T = window.__tuvalSay = { n: 0 }; const asil = Document.prototype.createElement;
      Document.prototype.createElement = function (ad, s) { const el = asil.call(this, ad, s); if (typeof ad === 'string' && ad.toLowerCase() === 'canvas') T.n++; return el; };
    }, [{ faz: FAZ, ulke: ULKE, kalan: 5, rs: 777 }, COZ]);
    await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick|google-analytics/, (r) => r.abort());
    await p.goto(`http://127.0.0.1:${PORT}/index.html?webgl=${yap.webgl}${DOKUM ? '&gldebug=1' : ''}`, { waitUntil: 'load' });
    await p.waitForFunction(() => typeof startGameParcali === 'function' && !!window.__denemeOtoRapor, null, { timeout: 60000 });
    await p.waitForTimeout(1500);
    await p.mouse.click(400, 612);
    await p.evaluate(() => { for (const bt of document.querySelectorAll('button')) if (/🤖/.test(bt.textContent)) { bt.click(); break; } });
    await p.waitForFunction(() => typeof game !== 'undefined' && game.running && game.ctx && game.player && !game._yukle
      && game._yolculukDuzen && game._yolculukDuzen.zones.some((z) => z._gecitEgri), null, { timeout: 90000 });
    await p.waitForTimeout(4000);
    const cdp = await p.context().newCDPSession(p);
    if (yap.cpu > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: yap.cpu });
    if (PROFIL) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 200 }); await cdp.send('Profiler.start'); }
    const s = await p.evaluate(async ([sahne, n, dokum, yama]) => {
      _donguNo++; // oyun döngüsünü durdur
      if (yama) (0, eval)(yama);
      const c = game.ctx, gl = c.kareBitir ? c._gl : null;
      const zs = game._yolculukDuzen.zones.filter((q) => q._gecitEgri), z = zs[0];
      const sinirla = (x) => Math.max(0, Math.min(game.worldW - game.W, x));
      if (sahne === 'nehir') game.camera.x = sinirla((z.gecitSol + z.gecitSag) / 2 - game.W / 2);
      else { // nehirsiz: hiçbir geçidin görünmediği ilk kamera konumu
        let x = 0; for (; x < game.worldW - game.W; x += 40) if (!zs.some((q) => !(q.gecitSag < x - 20 || q.gecitSol > x + game.W + 20))) break;
        game.camera.x = sinirla(x);
      }
      game.camera.y = Math.max(0, Math.min(game.worldH - game.H, game.worldH / 2 - game.H / 2));
      const cx = game.camera.x, cy = game.camera.y;
      const nehirGorunur = zs.some((q) => !(q.gecitSag < cx || q.gecitSol > cx + game.W));
      const kare1 = () => { game.camera.x = cx; game.camera.y = cy; render(); if (c.kareBitir) c.kareBitir(); };
      for (let i = 0; i < 40; i++) { kare1(); await new Promise((r) => requestAnimationFrame(r)); } // ısınma (önbellekler)
      if (window.GLTuval) for (const k in GLTuval.yedekDokum) delete GLTuval.yedekDokum[k];
      const t0 = window.GLTuval && GLTuval.son ? Object.assign({}, GLTuval.toplam) : null, tuval0 = window.__tuvalSay.n;
      const rs = [], aralik = []; let on = performance.now();
      for (let i = 0; i < n; i++) {
        const t = performance.now(); kare1(); rs.push(performance.now() - t);
        await new Promise((r) => requestAnimationFrame(r));
        const t2 = performance.now(); aralik.push(t2 - on); on = t2;
      }
      const o = { rs, aralik, nehirGorunur, tuval: [game.canvas.width, game.canvas.height], cizici: c.kareBitir ? 'webgl' : '2d', yeniTuval: window.__tuvalSay.n - tuval0,
        yigin: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : 0, dunya: [game.worldW, game.worldH], gecit: [Math.round(z.gecitSol), Math.round(z.gecitSag)] };
      if (t0) { const t = GLTuval.toplam, k = (t.kare - t0.kare) || 1; o.gl = {}; for (const a of ['dortgen', 'cizim', 'yedekIslem', 'bosaltma', 'yuklenenPx', 'dokuPx']) o.gl[a] = Math.round(((t[a] || 0) - (t0[a] || 0)) / k * 10) / 10; }
      if (dokum && window.GLTuval) o.dokum = Object.entries(GLTuval.yedekDokum).sort((a, b2) => b2[1] - a[1]).slice(0, 14).map(([k, v]) => [Math.round(v / n * 10) / 10, k]);
      void gl; return o;
    }, [yap.sahne, KARE, DOKUM, YAMA]);
    let profil = null;
    if (PROFIL) { // en sıcak işlevler (öz süre)
      const { profile } = await cdp.send('Profiler.stop'), say = new Map(), dt = profile.timeDeltas, ad = new Map();
      // yerli çağrılar (fillRect, drawImage...) çağıran oyun işleviyle birlikte adlandırılır
      const ust = new Map(), dugum = new Map(); for (const nd of profile.nodes) { dugum.set(nd.id, nd); for (const c of nd.children || []) ust.set(c, nd.id); }
      const adi = (nd) => (nd.callFrame.functionName || '(adsız)') + ' ' + nd.callFrame.url.split('/').pop() + ':' + (nd.callFrame.lineNumber + 1);
      for (const nd of profile.nodes) {
        let a = adi(nd);
        if (!nd.callFrame.url && ust.has(nd.id)) { const u = dugum.get(ust.get(nd.id)); if (u && u.callFrame.url) { a += ' ← ' + adi(u); const u2 = dugum.get(ust.get(u.id)); if (u2 && u2.callFrame.url) a += ' ← ' + adi(u2); } }
        ad.set(nd.id, a);
      }
      profile.samples.forEach((id, i) => say.set(ad.get(id), (say.get(ad.get(id)) || 0) + (dt[i] || 0)));
      const top = [...say.values()].reduce((a, x) => a + x, 0);
      profil = [...say.entries()].sort((a, c) => c[1] - a[1]).slice(0, 22).map(([k, v]) => [yv(v / top * 100), k]);
    }
    return { ...yap, profil, cizici: s.cizici, tuval: s.tuval.join('x'), nehir: s.nehirGorunur, cizim_ort: yv(ort(s.rs)), cizim_p95: yv(yuzde(s.rs, 0.95)), raf_ort: yv(ort(s.aralik)), raf_p95: yv(yuzde(s.aralik, 0.95)),
      kareSn: yv(1000 / (s.aralik.reduce((a, x) => a + x, 0) / s.aralik.length)), gl: s.gl || null, yeniTuval: s.yeniTuval, yiginMB: s.yigin, dokum: s.dokum || null, hatalar: hatalar.slice(0, 3) };
  } finally { await b.close(); }
}

const sonuclar = [];
for (const kip of KIPLER) for (const cpu of CPULER) for (const sahne of SAHNELER) for (const webgl of WEBGLLER) {
  const yap = { kip, cpu, sahne, webgl };
  try {
    const o = await kos(yap); sonuclar.push(o);
    console.log(`kip=${kip} cpu=${cpu}x sahne=${sahne} webgl=${webgl} (${o.cizici}, ${o.tuval}, nehir ${o.nehir ? 'var' : 'yok'}): çizim ${o.cizim_ort}/${o.cizim_p95} ms, rAF ${o.raf_ort}/${o.raf_p95} ms, ${o.kareSn} kare/sn`
      + (o.gl ? ` | gl: dörtgen ${o.gl.dortgen}, çizim ${o.gl.cizim}, yedek ${o.gl.yedekIslem}, boşaltma ${o.gl.bosaltma}, yükl.px ${o.gl.yuklenenPx}` : '') + ` | yeni tuval ${o.yeniTuval}, yığın ${o.yiginMB} MB` + (o.hatalar.length ? ' HATA ' + o.hatalar[0] : ''));
    if (o.profil) for (const [v, k] of o.profil) console.log('     %', String(v).padStart(5), k);
    if (o.dokum) for (const [v, k] of o.dokum) console.log('    ', String(v).padStart(5), k);
  } catch (e) { console.log('HATA', JSON.stringify(yap), e.message.split('\n')[0]); }
}
if (JSON_CIKTI) fs.writeFileSync(JSON_CIKTI, JSON.stringify(sonuclar, null, 1));
sunucu.close();
