// Hayalet Avcıları: Kinkin zengin animasyon önizlemesi (önce / sonra).
// Solda eski kod animasyonu (bayrak kapalı), sağda Blender klipleri (bayrak açık); üç yönden (ön, 3/4, yan): boşta, yürü, koş, ateş, sevinç.
// Pişmiş duruşlar oyundaki yolla (modelPise) üretilir; yürüyüşte oyundaki ayak sabitleme kaydırması (adimBilgi) uygulanır, zemin çizgileri
// adım uzunluğuna göre kayar: ayak kayarsa ya da yere gömülürse burada görülür.
// Kullanım: node araclar/kinkin-onizleme.mjs <çıkış.mp4> [<temas-levhası.png>] [www dizini]
// Playwright + Chromium + ffmpeg gerekir (bulutta hazır); bu betik görsel çizmez, yalnız oyun modelinin pişmiş karelerini yan yana dizer.
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CIKIS = path.resolve(process.argv[2] || 'kinkin-once-sonra.mp4');
const LEVHA = path.resolve(process.argv[3] || CIKIS.replace(/\.mp4$/, '-levha.png'));
const WWW = path.resolve(process.argv[4] || path.join(KOK, 'www'));
const { chromium } = await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs').href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4' };
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1500, height: 400 } });
p.on('pageerror', (e) => console.log('SAYFA HATASI', e.message));
await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); });
await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
await p.goto('http://127.0.0.1:' + sunucu.address().port + '/index.html', { waitUntil: 'load' });
await p.waitForFunction(() => window.UcAvci && window.UcAvci.hazir === true, null, { timeout: 20000 });

// Parçalar: [ad, poz, kare sayısı, nişan, oynatma hızı (kare/sn), döngü sayısı, çubuk]
const PARCALAR = [
  ['Boşta', 'idle', 4, false, 2.5, 2.5],
  ['Yürü', 'walk', 8, false, 12, 4],
  ['Yürü (nişanda)', 'walk', 8, true, 12, 3],
  ['Koş', 'run', 8, false, 14, 4],
  ['Ateş', 'shoot', 2, true, 3, 5],
  ['Sevinç', 'ozel:sevinc', 8, false, 8, 3],
];
const YONLER = [['ön', 0], ['3/4', 2], ['yan', 4]];
const FPS = 24;
const kareDizin = fs.mkdtempSync(path.join(os.tmpdir(), 'kinkin-onizleme-'));

const sonuc = await p.evaluate(async ({ PARCALAR, YONLER, FPS }) => {
  const T = window.UcAvci._test;
  const SREF = 0.7, KK = { ust: -40, alt: 46 }, BOYUT = 192, M = 2.9;
  const yukle = (png) => new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.src = png; });
  const onb = { 0: {}, 1: {} };
  const adim = {};
  for (const acik of [0, 1]) {
    T.zenginAnim('kinkin', !!acik);
    for (const [, poz, n, nisan] of PARCALAR) {
      for (const [, d] of YONLER) {
        for (let k = 0; k < n; k++) {
          const r = T.pozResmi('kinkin', 0, '', d, poz, k, nisan, BOYUT);
          onb[acik][`${poz}|${nisan ? 1 : 0}|${d}|${k}`] = { r, img: await yukle(r.png) };
        }
        if (poz === 'walk') adim[`${acik}|${nisan ? 1 : 0}|${d}`] = window.UcAvci.adimBilgi('kinkin', 0, '', 70, d, nisan);
      }
    }
  }
  const W = 1500, H = 360, YER = 300;
  const tuval = document.createElement('canvas'); tuval.width = W; tuval.height = H;
  const c = tuval.getContext('2d');
  function sprite(acik, poz, nisan, d, k, cx, kaydir) {
    const o = onb[acik][`${poz}|${nisan ? 1 : 0}|${d}|${k}`];
    const { r, img } = o;
    const ol = r.olcek * M;
    let dx = cx - r.ayakX * ol, dy = YER - r.altPx * ol;
    if (poz === 'walk') { // oyundaki ayak sabitleme kaydırması (kare tam: fark 0; yalnız destek ayağı hizası)
      const b2 = adim[`${acik}|${nisan ? 1 : 0}|${d}`];
      const ft = k >= 6 || k < 2 ? 0 : 1;
      dx += b2.sh[ft][k * 2] * M;
      dy += b2.sh[ft][k * 2 + 1] * M;
    }
    c.drawImage(img, dx, dy, r.boyut * ol, r.boyut * ol);
    // taban noktaları (sol-sağ ayak): küçük işaretler
    for (const [t, renk] of [[r.tabanSag, '#ff5470'], [r.tabanSol, '#54d1ff']]) {
      if (!t) continue;
      c.fillStyle = renk; c.fillRect(dx + t.x * ol - 2, dy + t.y * ol - 2, 4, 4);
    }
    return { dx, dy };
  }
  function zemin(cx, gen, kayma) {
    c.strokeStyle = '#4b5568'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(cx - gen / 2, YER); c.lineTo(cx + gen / 2, YER); c.stroke();
    c.strokeStyle = '#6b7690';
    for (let i = -6; i <= 6; i++) {
      const x = cx + ((i * 38 + kayma) % 456) - 0;
      if (x < cx - gen / 2 || x > cx + gen / 2) continue;
      c.beginPath(); c.moveTo(x, YER); c.lineTo(x, YER + 9); c.stroke();
    }
  }
  const kareler = [];
  const levhaTuval = document.createElement('canvas');
  function sahneCiz(parca, t) {
    const [ad, poz, n, nisan, hiz] = parca;
    const k = Math.floor(t * hiz) % n;
    const kf = Math.floor(t * hiz);
    c.fillStyle = '#1f2430'; c.fillRect(0, 0, W, H);
    c.fillStyle = '#e8ecf4'; c.font = '600 22px sans-serif'; c.textAlign = 'left';
    c.fillText(ad + '  (kare ' + (k + 1) + '/' + n + ')', 20, 32);
    c.font = '15px sans-serif'; c.fillStyle = '#9aa4b8';
    c.fillText('ÖNCE: eski kod animasyonu', 20, 58);
    c.textAlign = 'right'; c.fillText('SONRA: Blender klibi', W - 20, 58);
    c.textAlign = 'center';
    c.strokeStyle = '#3b4253'; c.beginPath(); c.moveTo(W / 2, 70); c.lineTo(W / 2, H - 10); c.stroke();
    YONLER.forEach(([yad, d], i) => {
      for (const acik of [0, 1]) {
        const cx = acik * (W / 2) + (i + 0.5) * (W / 6);
        let kayma = 0;
        if (poz === 'walk') {
          const b2 = adim[`${acik}|${nisan ? 1 : 0}|${d}`];
          // zemin, adım vektörünün tersine kayar; bir devir = 2 adım = cevrim piksel
          kayma = -(kf / n) * b2.cevrim * M * (b2.ex / (b2.uz || 1));
        } else if (poz === 'run') {
          const b2 = adim[`${acik}|0|${d}`] || adim[`${acik}|1|${d}`];
          if (b2) kayma = -(kf / n) * b2.cevrim * M * 1.25 * (b2.ex / (b2.uz || 1));
        }
        zemin(cx, W / 6 - 16, kayma);
        sprite(acik, poz, nisan, d, k, cx);
        c.fillStyle = '#8791a6'; c.font = '13px sans-serif'; c.fillText(yad, cx, H - 8);
      }
    });
  }
  const bilgi = [];
  let toplam = 0;
  for (const parca of PARCALAR) {
    const [, , n, , hiz, dongu] = parca;
    const sure = (n / hiz) * dongu;
    const kn = Math.round(sure * FPS);
    bilgi.push({ ad: parca[0], kn });
    for (let i = 0; i < kn; i++) {
      sahneCiz(parca, i / FPS);
      kareler.push(tuval.toDataURL('image/png'));
      toplam++;
    }
  }
  // temas levhası: her parça için iki satır (önce/sonra), 3/4 yön; sütunlar kareler
  const TH = 150, TW = 128;
  levhaTuval.width = 8 * TW + 120; levhaTuval.height = PARCALAR.length * 2 * TH + 10;
  const lc = levhaTuval.getContext('2d');
  lc.fillStyle = '#1f2430'; lc.fillRect(0, 0, levhaTuval.width, levhaTuval.height);
  PARCALAR.forEach(([ad, poz, n, nisan], pi) => {
    for (const acik of [0, 1]) {
      const y0 = (pi * 2 + acik) * TH;
      lc.fillStyle = acik ? '#2a3550' : '#2a2f3a'; lc.fillRect(0, y0, levhaTuval.width, TH - 2);
      lc.fillStyle = '#e8ecf4'; lc.font = '13px sans-serif'; lc.textAlign = 'left';
      lc.fillText(ad, 6, y0 + 20); lc.fillStyle = acik ? '#7fd1ff' : '#b0b7c6'; lc.fillText(acik ? 'sonra' : 'önce', 6, y0 + 38);
      for (let k = 0; k < n; k++) {
        const o = onb[acik][`${poz}|${nisan ? 1 : 0}|2|${k}`];
        const ol = o.r.olcek * 1.85;
        const cx = 120 + k * TW + TW / 2, yer = y0 + TH - 22;
        lc.strokeStyle = '#4b5568'; lc.beginPath(); lc.moveTo(cx - 54, yer); lc.lineTo(cx + 54, yer); lc.stroke();
        lc.drawImage(o.img, cx - o.r.ayakX * ol, yer - o.r.altPx * ol, o.r.boyut * ol, o.r.boyut * ol);
        lc.fillStyle = '#8791a6'; lc.fillText(String(k), cx - 3, y0 + TH - 6);
      }
    }
  });
  return { kareler, levha: levhaTuval.toDataURL('image/png'), bilgi, toplam };
}, { PARCALAR, YONLER, FPS });

sonuc.kareler.forEach((d, i) => fs.writeFileSync(path.join(kareDizin, `k${String(i).padStart(5, '0')}.png`), Buffer.from(d.split(',')[1], 'base64')));
fs.writeFileSync(LEVHA, Buffer.from(sonuc.levha.split(',')[1], 'base64'));
fs.mkdirSync(path.dirname(CIKIS), { recursive: true });
const ff = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(kareDizin, 'k%05d.png'), '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', CIKIS]);
console.log(ff.status === 0 ? 'video ' + CIKIS : 'ffmpeg hatası ' + ff.stderr);
console.log('levha', LEVHA, '| kare', sonuc.toplam, '| süre', (sonuc.toplam / FPS).toFixed(1), 'sn', JSON.stringify(sonuc.bilgi));
fs.rmSync(kareDizin, { recursive: true, force: true });
await b.close(); sunucu.close();
