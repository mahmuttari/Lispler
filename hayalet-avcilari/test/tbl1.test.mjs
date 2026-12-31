// TBL1 (8 Aralık 2026): zayıf tablet yavaşlığı. Kullanıcının tableti (Mali-G57, 800×1224) klasik bölümde nehir geçidi ekrana girince
// 2D'de 34 → 9 kare/sn'ye, ?webgl=1 ile her kare TAM EKRAN katman yüklemesine düşüyordu. Üç neden, üç sınama grubu:
//  A) gl-tuval.js: Path2D ile fill / stroke / clip ve yayılmayan filtre (brightness) yedek bölgesi tam ekran açılıyordu. Şimdi yolun
//     sınır kutusu izlenir. Her senaryo 2D ile eşdeğer çizilmeli VE yüklenen piksel sınırın altında kalmalı (eski cephe: 43 200 = tam ekran).
//     Bilinmeyen yol (SVG dizgisi) güvenli davranışta kalır (tam ekran, eşdeğer). Radyal degrade 256×1 rampayla çizilir: 80 farklı
//     alfalı parıltı doku belleğini büyütmez. Büyük boşaltma özeti (GLTuval.buyukAl) çağıran yeri verir.
//  B) gorsel.js desenKaynagi + yolculuk.js: nehir suyu deseni resim öğesinden (IMG) kuruluyordu; Chrome'da her dolgu çok pahalı
//     (masaüstünde kare 35 ms → 1,5 ms). Oyunda klasik bölüm nehrinde desen tuval kaynağından kurulmalı, görüntü aynı kalmalı.
//  C) kayit.js: 30 sn özetine "tuval +N" (ve Chromium'da yığın) eklenir.
//  D) game.js: hatanın düşürüp sakladığı çözünürlük kademesi (sürümsüz kayıt) yok sayılır; yeni kayıt sürüm 2 ile yazılır.
// Çalıştırma: PLAYWRIGHT_MODULE=... CHROMIUM=... node test/tbl1.test.mjs   (TBL1_GLTUVAL=<eski gl-tuval.js>: A grubunu eski cepheyle dene)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const WWW = path.join(KOK, 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const GLTUVAL = process.env.TBL1_GLTUVAL || '';
const SAYFA = `<!doctype html><meta charset=utf-8><body><script src="gl-tuval.js"></script><script>
function kaynaklar() {
  const mk = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); f(x, w, h); return c; };
  const R = {};
  R.a = mk(64, 48, (x, w, h) => { const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#f00'); g.addColorStop(0.5, 'rgba(0,255,0,0.6)'); g.addColorStop(1, 'rgba(0,0,255,0.2)'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.fillRect(4, 4, 10, 10); x.fillStyle = '#000'; x.fillRect(w - 14, h - 14, 10, 10); x.clearRect(20, 18, 14, 12); });
  R.b = mk(32, 32, (x) => { x.fillStyle = '#fa0'; x.beginPath(); x.arc(16, 16, 14, 0, 7); x.fill(); x.fillStyle = 'rgba(0,0,0,0.5)'; x.fillRect(0, 0, 32, 8); });
  return R;
}
const SEN = {};
SEN.p2dDolgu = (c, R) => { c.fillStyle = '#223'; c.fillRect(0, 0, 240, 180); c.save(); c.translate(20, 30); const y = new Path2D(); y.moveTo(30, 0); y.lineTo(60, 20); y.lineTo(50, 50); y.lineTo(10, 50); y.lineTo(0, 20); y.closePath(); c.fillStyle = '#e84'; c.fill(y); c.restore(); };
SEN.p2dCizgi = (c, R) => { c.fillStyle = '#334'; c.fillRect(0, 0, 240, 180); c.save(); c.scale(1.5, 1.5); const y = new Path2D(); y.moveTo(10, 10); y.lineTo(40, 60); y.lineTo(70, 20); y.lineTo(90, 55); c.lineWidth = 6; c.lineJoin = 'round'; c.lineCap = 'round'; c.strokeStyle = '#4ce'; c.stroke(y); c.restore(); };
SEN.p2dEgri = (c, R) => { c.fillStyle = '#2a2a3a'; c.fillRect(0, 0, 240, 180); const y = new Path2D(); y.moveTo(70, 20); y.bezierCurveTo(120, 20, 120, 70, 70, 100); y.quadraticCurveTo(20, 70, 70, 20); y.closePath(); c.fillStyle = 'rgba(240,120,60,0.6)'; c.fill(y); };
SEN.p2dYay = (c, R) => { c.fillStyle = '#1e2a1e'; c.fillRect(0, 0, 240, 180); const y = new Path2D(); y.arc(60, 60, 30, 0, Math.PI * 2); y.ellipse(150, 90, 40, 20, 0.4, 0, Math.PI * 2); c.fillStyle = '#6c6'; c.fill(y); };
SEN.p2dKirpDesen = (c, R) => { c.fillStyle = '#222'; c.fillRect(0, 0, 240, 180); c.save(); c.translate(-100, -20); c.scale(1.2, 1.2); const y = new Path2D(); y.moveTo(150, 30); y.lineTo(210, 50); y.lineTo(160, 80); y.lineTo(210, 110); y.lineTo(155, 150); y.lineTo(150, 30); y.closePath(); c.clip(y); const p = c.createPattern(R.a, 'repeat'); c.fillStyle = p; c.fillRect(0, 0, 400, 300); c.lineWidth = 8; c.strokeStyle = 'rgba(0,0,0,0.5)'; c.stroke(y); c.drawImage(R.b, 160, 60, 40, 40); c.restore(); };
SEN.p2dEkle = (c, R) => { c.fillStyle = '#333'; c.fillRect(0, 0, 240, 180); const a = new Path2D(); a.rect(0, 0, 30, 20); const b = new Path2D(); b.addPath(a, new DOMMatrix([1, 0, 0, 1, 40, 50])); b.addPath(a, new DOMMatrix([2, 0, 0, 2, 100, 90])); c.fillStyle = '#c4e'; c.fill(b); };
SEN.p2dSvg = (c, R) => { c.fillStyle = '#2b2b2b'; c.fillRect(0, 0, 240, 180); const y = new Path2D('M 30 30 L 120 40 L 80 120 Z'); c.fillStyle = '#e6c'; c.fill(y); c.save(); c.translate(90, 20); const k = new Path2D(y); c.lineWidth = 4; c.strokeStyle = '#6ce'; c.stroke(k); c.restore(); };
SEN.p2dYuvarlak = (c, R) => { c.fillStyle = '#1a1a2a'; c.fillRect(0, 0, 240, 180); const y = new Path2D(); y.roundRect(20, 20, 100, 60, 12); y.rect(140, 100, 60, 50); c.fillStyle = '#48a'; c.fill(y); c.lineWidth = 3; c.strokeStyle = '#cef'; c.stroke(y); };
SEN.filtreParlak = (c, R) => { c.fillStyle = '#444'; c.fillRect(0, 0, 240, 180); c.filter = 'brightness(0.78)'; c.drawImage(R.a, 40, 40, 96, 72); c.filter = 'none'; c.drawImage(R.b, 180, 120); };
// kırpma içinde kırpma: dış Path2D kutusu iç kutuyu daraltır; kırpma bittikten sonraki çizim etkilenmez
SEN.p2dKirpIcIce = (c, R) => { c.fillStyle = '#4a6'; c.fillRect(0, 0, 240, 180); c.save(); c.translate(30, 10); const dis = new Path2D(); dis.rect(0, 0, 90, 90); c.clip(dis); c.scale(2, 2); const ic = new Path2D(); ic.arc(30, 30, 25, 0, 7); c.clip(ic); c.fillStyle = '#18c'; c.fillRect(-50, -50, 300, 300); c.restore(); c.drawImage(R.b, 190, 130); };
// boş Path2D: hiçbir şey çizilmez, yükleme yok
SEN.p2dBos = (c, R) => { c.fillStyle = '#345'; c.fillRect(0, 0, 240, 180); const y = new Path2D(); c.fillStyle = '#f00'; c.fill(y); c.lineWidth = 5; c.stroke(y); c.drawImage(R.b, 100, 80); };
// alfası değişen parıltılar (her biri ayrı degrade): yerli çizilir
SEN.parilti = (c) => { c.fillStyle = '#223'; c.fillRect(0, 0, 240, 180); for (let i = 0; i < 12; i++) { const x = 30 + (i % 4) * 60, y = 30 + Math.floor(i / 4) * 55, r = 14 + i * 1.5; const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(255,255,255,' + (0.3 + i * 0.05).toFixed(3) + ')'); g.addColorStop(0.5, 'rgba(125,211,252,' + (0.2 + i * 0.04).toFixed(3) + ')'); g.addColorStop(1, 'rgba(125,211,252,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); } };
function karsilastir(ad) {
  const W = 240, H = 180, R = kaynaklar();
  const a = document.createElement('canvas'); a.width = W; a.height = H; const c2 = a.getContext('2d');
  SEN[ad](c2, R);
  const A = c2.getImageData(0, 0, W, H).data;
  const b = document.createElement('canvas'); b.width = W; b.height = H;
  const cg = GLTuval.kur(b, {});
  if (!cg) return { ad, hata: 'cephe yok: ' + GLTuval.neden };
  if (GLTuval.buyukAl) GLTuval.buyukAl();
  const R2 = kaynaklar();
  let hata = '';
  try { SEN[ad](cg, R2); cg.kareBitir(); } catch (e) { hata = String(e && e.stack || e); }
  const gl = cg._gl, G = new Uint8Array(W * H * 4); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, G);
  let iyi = 0, topl = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4, j = ((H - 1 - y) * W + x) * 4, al = A[i + 3];
    let m = 0;
    for (let k = 0; k < 4; k++) { const p = k < 3 ? Math.round(A[i + k] * al / 255) : al, q = G[j + k]; const f = Math.abs(p - q); topl += f; if (f > m) m = f; }
    if (m <= 8) iyi++;
  }
  const s = GLTuval.sayac;
  const out = { ad, pct: +(iyi / (W * H) * 100).toFixed(2), ort: +(topl / (W * H * 4)).toFixed(3), hata, yukl: s.yuklenenPx - s.dokuPx, bosaltma: s.bosaltma, yedek: s.yedekIslem, buyuk: GLTuval.buyukAl ? GLTuval.buyukAl() : null };
  cg.baglamiKaybet && cg.baglamiKaybet();
  return out;
}
// 80 karede her kare başka alfalı radyal parıltı: doku belleği büyümemeli (eski cephe: degrade başına S×S doku)
function pariltiBellek() {
  const b = document.createElement('canvas'); b.width = 240; b.height = 180;
  const cg = GLTuval.kur(b, {});
  if (!cg) return { hata: 'cephe yok' };
  let ilk = 0, enCok = 0, yuk = 0;
  for (let k = 0; k < 80; k++) {
    cg.fillStyle = '#223'; cg.fillRect(0, 0, 240, 180);
    const g = cg.createRadialGradient(120, 90, 0, 120, 90, 80); g.addColorStop(0, 'rgba(255,255,255,' + (0.2 + k * 0.01).toFixed(3) + ')'); g.addColorStop(1, 'rgba(255,255,255,0)');
    cg.fillStyle = g; cg.beginPath(); cg.arc(120, 90, 80, 0, Math.PI * 2); cg.fill();
    cg.kareBitir();
    const mb = cg._bayt; if (k === 0) ilk = mb; if (mb > enCok) enCok = mb; yuk += GLTuval.sayac.dokuPx;
  }
  cg.baglamiKaybet && cg.baglamiKaybet();
  return { ilk, enCok, karePx: Math.round(yuk / 80) };
}
</script>`;
// [en çok yüklenen katman pikseli (tuval 43 200 px), en az eşdeğer piksel yüzdesi]
const SINIR = {
  p2dDolgu: [6500, 99], p2dCizgi: [15500, 99], p2dEgri: [13000, 99], p2dYay: [19500, 99], p2dKirpDesen: [15500, 99], p2dEkle: [14500, 99],
  p2dSvg: [43200, 99], p2dYuvarlak: [36500, 99], filtreParlak: [11000, 99], p2dKirpIcIce: [15000, 99], p2dBos: [0, 99], parilti: [0, 98],
};
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4', '.ogg': 'audio/ogg', '.glb': 'model/gltf-binary' };
const EK = ['deneme-guc.js', 'deneme-oto.js'];
const sunucu = http.createServer((q, r) => {
  const u = new URL(q.url, 'http://x'), ad = decodeURIComponent(u.pathname).replace(/^\/+/, '') || 'index.html';
  if (ad === 'birim') { r.writeHead(200, { 'content-type': 'text/html' }); return r.end(SAYFA); }
  if (ad === 'favicon.ico') { r.writeHead(204); return r.end(); }
  if (EK.includes(ad)) { r.writeHead(200, { 'content-type': 'text/javascript' }); return fs.createReadStream(path.join(KOK, 'araclar', ad)).pipe(r); }
  if (ad === 'gl-tuval.js' && GLTUVAL) { r.writeHead(200, { 'content-type': 'text/javascript' }); return fs.createReadStream(GLTUVAL).pipe(r); }
  const f = path.join(WWW, ad);
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  if (ad === 'index.html') { const t = fs.readFileSync(f, 'utf8').replace('<script src="game.js"></script>', '<script src="game.js"></script>\n' + EK.map((e) => `<script src="${e}"></script>`).join('\n')); r.writeHead(200, { 'content-type': 'text/html' }); return r.end(t); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const PORT = sunucu.address().port;
const ARG = (process.env.GL_ARGS || '--enable-unsafe-swiftshader').split(' ').filter(Boolean);
let gecen = 0, toplam = 0;
const sina = (ad, kosul, ek) => { toplam++; if (kosul) gecen++; console.log(`${kosul ? '✓' : '✗'} ${ad}${ek ? ' — ' + ek : ''}`); };
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ARG });
const hatalar = [];

// ---------- A) cephe: Path2D sınır kutusu, filtre, radyal rampa, büyük boşaltma özeti ----------
{
  const p = await b.newPage({ viewport: { width: 400, height: 300 } });
  p.on('pageerror', (e) => hatalar.push('A: ' + e.message));
  await p.goto(`http://127.0.0.1:${PORT}/birim?webgl=zorla`, { waitUntil: 'load' });
  for (const ad of Object.keys(SINIR)) {
    const s = await p.evaluate((a) => karsilastir(a), ad), [px, pct] = SINIR[ad];
    sina(`A ${ad}: 2D ile eşdeğer, yüklenen katman ≤ ${px} px`, !s.hata && s.pct >= pct && s.ort <= 1.5 && s.yukl <= px,
      `pct=${s.pct} ort=${s.ort} yükl.px=${s.yukl} boşaltma=${s.bosaltma} yedek=${s.yedek}${s.hata ? ' HATA ' + s.hata.split('\n')[0] : ''}`);
    if (ad === 'p2dSvg') sina('A büyük boşaltma özeti çağıran yeri verir (bilinmeyen yol tam ekran kalır)', typeof s.buyuk === 'string' && /^büyük boşaltma \d+ \(ort \d+ px\): (fill|stroke) @ /.test(s.buyuk), String(s.buyuk).slice(0, 110));
    if (ad === 'p2dDolgu') sina('A küçük boşaltma özete girmez', s.buyuk === '', JSON.stringify(s.buyuk));
  }
  const pb = await p.evaluate(() => pariltiBellek());
  sina('A 80 farklı alfalı radyal parıltı: doku belleği büyümez, kare başı yükleme ≤ 256 px', !pb.hata && pb.enCok - pb.ilk <= 96 * 1024 + 1024 && pb.karePx <= 256, JSON.stringify(pb));
  const yol = await p.evaluate(() => {
    const y = new Path2D(), k = new Path2D(y), s = new Path2D('M0 0L5 5');
    return { ad: Path2D.name, ornek: y instanceof Path2D && k instanceof Path2D && s instanceof Path2D, kutu: !!window.__p2dKutu,
      bos: window.__p2dKutu ? window.__p2dKutu.al(y) : null, svg: window.__p2dKutu ? window.__p2dKutu.al(s) : 0,
      yay: (() => { const q = new Path2D(); q.arc(10, 20, 5, 0, 1); q.lineTo(NaN, 3); return window.__p2dKutu ? window.__p2dKutu.al(q) : null; })() };
  });
  sina('A Path2D sarmalayıcısı: ad ve instanceof korunur; boş yol [0,0,0,0], SVG yolu bilinmiyor (null), yay merkez ± yarıçap',
    GLTUVAL ? true : yol.ad === 'Path2D' && yol.ornek && yol.kutu && Array.isArray(yol.bos) && yol.bos.join() === '0,0,0,0' && yol.svg === null && Array.isArray(yol.yay) && yol.yay.join() === '5,15,15,25', JSON.stringify(yol));
  await p.close();
}

// ---------- B) oyun: klasik bölümde nehir deseni tuval kaynağından; C) kayıt özeti ----------
{
  const p = await b.newPage({ viewport: { width: 800, height: 1224 }, deviceScaleFactor: 1.5, hasTouch: true });
  p.on('pageerror', (e) => hatalar.push('B: ' + e.message));
  await p.addInitScript(() => {
    localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
    window.claude = { use: async () => null };
    localStorage.setItem('deneme-oto-ilerleme', JSON.stringify({ bolumTamam: 0, ulkeTamam: 0, olum: 0, oldurme: 0, takilma: 0, faz: 'klasik', ulke: 1, kalan: 5, rs: 777 }));
    // desen kaynakları: dolguda kullanılan desenin kaynağı resim öğesi mi tuval mi
    const D = window.__tbl1 = { kaynak: new WeakMap(), img: 0, tuval: 0 };
    const CP = CanvasRenderingContext2D.prototype, cp = CP.createPattern, fr = CP.fillRect;
    CP.createPattern = function (im) { const d = cp.apply(this, arguments); if (d) D.kaynak.set(d, im instanceof HTMLCanvasElement ? 'tuval' : 'img'); return d; };
    CP.fillRect = function () { const st = this.fillStyle; if (st instanceof CanvasPattern && typeof game !== 'undefined' && game && this.canvas === game.canvas) { if (D.kaynak.get(st) === 'tuval') D.tuval++; else D.img++; } return fr.apply(this, arguments); };
  });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick|google-analytics/, (r) => r.abort());
  await p.goto(`http://127.0.0.1:${PORT}/index.html?webgl=0`, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGameParcali === 'function' && !!window.__denemeOtoRapor, null, { timeout: 60000 });
  await p.waitForTimeout(1500);
  await p.mouse.click(400, 612);
  await p.evaluate(() => { for (const bt of document.querySelectorAll('button')) if (/🤖/.test(bt.textContent)) { bt.click(); break; } });
  await p.waitForFunction(() => typeof game !== 'undefined' && game.running && game.ctx && game.player && !game._yukle
    && game._yolculukDuzen && game._yolculukDuzen.zones.some((z) => z._gecitEgri), null, { timeout: 90000 });
  await p.waitForTimeout(4000);
  const s = await p.evaluate(async () => {
    _donguNo++; // oyun döngüsünü durdur
    const z = game._yolculukDuzen.zones.find((q) => q._gecitEgri);
    const cx = Math.max(0, Math.min(game.worldW - game.W, (z.gecitSol + z.gecitSag) / 2 - game.W / 2)), cy = Math.max(0, Math.min(game.worldH - game.H, game.worldH / 2 - game.H / 2));
    const kare1 = () => { game.camera.x = cx; game.camera.y = cy; render(); };
    for (let i = 0; i < 12; i++) { kare1(); await new Promise((r) => requestAnimationFrame(r)); }
    const D = window.__tbl1; D.img = 0; D.tuval = 0;
    const sure = [];
    for (let i = 0; i < 40; i++) { const t = performance.now(); kare1(); sure.push(performance.now() - t); await new Promise((r) => requestAnimationFrame(r)); }
    sure.sort((a, b2) => a - b2);
    // görüntü: aynı desen resimden ve tuval kopyasından (aynı dönüşüm) iki tuvale; fark olmamalı
    const im = yolculukNehirSuyu(), kop = desenKaynagi(im);
    const ciz = (kay) => { const c = document.createElement('canvas'); c.width = 300; c.height = 400; const x = c.getContext('2d'); x.scale(1.5, 1.5); const d = x.createPattern(kay, 'repeat'); d.setTransform(new DOMMatrix([0.5, 0, 0, 0.5, 3.2, 41.7])); x.fillStyle = d; x.fillRect(0, 0, 200, 267); return x.getImageData(0, 0, 300, 400).data; };
    const A = ciz(im), B = ciz(kop); let iyi = 0; for (let i = 0; i < A.length; i += 4) if (Math.abs(A[i] - B[i]) <= 3 && Math.abs(A[i + 1] - B[i + 1]) <= 3 && Math.abs(A[i + 2] - B[i + 2]) <= 3 && Math.abs(A[i + 3] - B[i + 3]) <= 3) iyi++;
    return { img: D.img, tuval: D.tuval, ortanca: +sure[20].toFixed(2), kaynakImg: im instanceof HTMLImageElement, kopTuval: kop instanceof HTMLCanvasElement, boy: [im.naturalWidth, kop.width, im.naturalHeight, kop.height],
      ayni: desenKaynagi(im) === kop, tuvalAyni: desenKaynagi(kop) === kop, pct: +(iyi / (A.length / 4) * 100).toFixed(2), nehir: yolculukNehirDesen(game.ctx, im) === yolculukNehirDesen(game.ctx, im) };
  });
  sina('B klasik bölüm nehir suyu resim öğesi (tema<n>-su): sınamanın kendisi', s.kaynakImg, JSON.stringify(s.boy));
  sina('B desenKaynagi: resim → aynı boyda tuval (önbellekli), tuval → kendisi', s.kopTuval && s.boy[0] === s.boy[1] && s.boy[2] === s.boy[3] && s.ayni && s.tuvalAyni);
  sina('B nehir ekrandayken ana tuvalde resim kaynaklı desen dolgusu yok, tuval kaynaklı var', s.img === 0 && s.tuval >= 40, `resim ${s.img}, tuval ${s.tuval} (40 kare)`);
  sina('B desen görüntüsü resim kaynağıyla aynı (pct ≥ 99,5; ±3)', s.pct >= 99.5, `pct=${s.pct}`);
  console.log(`  bilgi: nehir sahnesi çizim ortancası ${s.ortanca} ms (eski: masaüstünde ≈ 35 ms)`);
  // C) kayıt özeti: tuval sayacı
  const k = await p.evaluate(() => { const o = document.createElement; let n = 0; try { for (let i = 0; i < 3; i++) document.createElement('canvas'); n = 1; } catch (_) { n = 0; } return { n, sarili: !/\[native code\]/.test(Function.prototype.toString.call(o)), el: document.createElement('div').tagName, kanvas: document.createElement('canvas') instanceof HTMLCanvasElement }; });
  sina('C kayit.js tuval sayacı createElement davranışını bozmaz', k.n === 1 && k.sarili && k.el === 'DIV' && k.kanvas, JSON.stringify(k));
  // D) saklı çözünürlük kademesi: sürümsüz (eski) kayıt yok sayılır, sürüm 2 kayıt yüklenir, yeni kayıt sürümle yazılır
  const d = await p.evaluate(() => {
    const A = 'hayaletAvcilariCozKat', o = {};
    const dene = (kayit) => { localStorage.setItem(A, JSON.stringify(kayit)); COZ.kat = 1; COZ.sakli = false; cozSakliYukle(); return COZ.kat; };
    o.eski = dene({ kat: 0.75, t: Date.now() }); o.yeni = dene({ kat: 0.75, t: Date.now(), s: 2 });
    COZ.kat = 0.75; cozSakla(); o.yazilan = JSON.parse(localStorage.getItem(A)); COZ.kat = 1; COZ.sakli = false; localStorage.removeItem(A);
    return o;
  });
  sina('D saklı çözünürlük kademesi: sürümsüz kayıt yok sayılır, sürüm 2 yüklenir ve yazılır', d.eski === 1 && d.yeni === 0.75 && d.yazilan && d.yazilan.s === 2 && d.yazilan.kat === 0.75, JSON.stringify(d));
  await p.close();
}
sina('sayfa hatası yok', hatalar.length === 0, hatalar[0]);
await b.close(); sunucu.close();
console.log(`\nTBL1: ${gecen}/${toplam} geçti`);
process.exit(gecen === toplam ? 0 : 1);
