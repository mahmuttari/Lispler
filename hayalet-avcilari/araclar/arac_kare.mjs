// Hayalet Avcıları ARC8: WebGL'siz cihaz için araç kare tablosu (kredisiz araç; ağ gerekmez).
// Oyunun kendi Arac3D çizimini (www/model/arac-<kod>.glb, three.js) headless Chromium'da çalıştırır; her araç türü için 16 gövde
// yönünde (taret gövdeyle aynı yönde) oyun kamerasıyla bir kare üretir, kırpar ve araclar/arac_kare_yaz.py ile tek bir kare tablosuna
// (www/gorsel/arac-kare.webp) ve yerleşim ölçülerine (www/gorsel/arac-kare.js → ARAC_KARE) yazar.
// Bu bir MODELİN render'ıdır: elle ya da kodla çizim yapılmaz. 3D çizilemediğinde (WebGL yok, model yüklenemedi) arac.js bu kareyi basar.
// Kullanım: node araclar/arac_kare.mjs        (Playwright + Chromium + Pillow gerekir)
// Model, kamera ya da ışık değişince yeniden çalıştırılır.
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const WWW = path.join(KOK, 'www');
const { chromium } = await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs').href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4', '.mp3': 'audio/mpeg', '.glb': 'model/gltf-binary' };
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 800, height: 600 } });
p.on('pageerror', (e) => console.log('SAYFA HATASI', e.message));
await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); });
await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
await p.goto(`http://127.0.0.1:${sunucu.address().port}/index.html`, { waitUntil: 'load' });
await p.waitForFunction(() => typeof ARAC_HAZIR !== 'undefined' && !!window.Arac3D && window.Arac3D.hazir === true, null, { timeout: 30000 });

const F = Number(process.env.ARAC_KARE_F || 240); // tam kare genişliği (px): Arac3D'nin 2·YARI model birimlik tuvali bu genişliğe basılır
const YON = 16;
const sonuc = await p.evaluate(async ([F, YON]) => {
  const A = window.Arac3D, YARI = 50, KAM_Y = 18, olc = F / (2 * YARI), Fh = Math.round(F * 1.25);
  const SAKIN = { tekerA: 0, paletFaz: 0, kararma: 0, kizil: 0, taretOf: null, geriTepme: 0, adimFaz: 0, yumrukT: 0, pervaneA: 0.6, etekFaz: 0, hiz: 0 };
  // Tek kare: tam tuval (kenar × 1,25 kenar) sol üstü = (cx − kenar/2, cy − yuks/2 − KAM_Y·0,6·1,25·olcek) → (0, 0); boşsa null
  const kare = (kod, d) => {
    const c = document.createElement('canvas'); c.width = F; c.height = Fh;
    const x = c.getContext('2d');
    if (!A.ciz(x, F / 2, Fh / 2 + KAM_Y * 0.6 * 1.25 * olc, olc, Object.assign({}, SAKIN, d), kod)) throw new Error('çizilmedi: ' + kod);
    const v = x.getImageData(0, 0, F, Fh).data;
    let x0 = F, y0 = Fh, x1 = -1, y1 = -1;
    for (let yy = 0; yy < Fh; yy++) for (let xx = 0; xx < F; xx++) if (v[(yy * F + xx) * 4 + 3] > 6) { if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; if (yy < y0) y0 = yy; if (yy > y1) y1 = yy; }
    if (x1 < 0) return null;
    x0 = Math.max(0, x0 - 1); y0 = Math.max(0, y0 - 1); x1 = Math.min(F - 1, x1 + 1); y1 = Math.min(Fh - 1, y1 + 1);
    const w = x1 - x0 + 1, h = y1 - y0 + 1, k = document.createElement('canvas'); k.width = w; k.height = h;
    k.getContext('2d').drawImage(c, x0, y0, w, h, 0, 0, w, h);
    return { png: k.toDataURL('image/png'), ox: x0, oy: y0, w, h };
  };
  const kareler = {};
  for (const kod of ARAC_HAZIR) {
    A.yukle(kod);
    const t0 = performance.now();
    while (!A.hazirMi(kod)) { if (performance.now() - t0 > 30000) throw new Error('model yüklenmedi: ' + kod); await new Promise((r) => setTimeout(r, 50)); }
    const M = A.modeller[kod], tr = ARAC_TURLERI[kod] || {};
    // Taret ayrı dönen araçta iki katman: gövde (taretsiz) ve taret (gövdesiz; gövde taretle aynı yöndeyken). Yoksa tek katman.
    const ayri = !!(M && M.dugum && M.dugum.taret) && tr.silahDon !== false;
    const g = [], t = [];
    for (let i = 0; i < YON; i++) {
      const a = i * 2 * Math.PI / YON;
      const kg = kare(kod, { govdeA: a, taretA: a, taretYok: ayri, govdeYok: false, sil: tr.silahDon !== false });
      if (!kg) throw new Error('boş kare: ' + kod + ' ' + i);
      g.push(kg);
      if (ayri) t.push(kare(kod, { govdeA: a, taretA: a, taretYok: false, govdeYok: true, sil: true }));
    }
    kareler[kod] = { g, t: ayri && t.every(Boolean) ? t : null };
  }
  return { F, Fh, kareler };
}, [F, YON]);
await b.close(); sunucu.close();

const gecici = fs.mkdtempSync(path.join(os.tmpdir(), 'arac-kare-'));
const girdi = { F: sonuc.F, Fh: sonuc.Fh, kareler: {} };
const yaz = (ad, k) => { fs.writeFileSync(path.join(gecici, ad), Buffer.from(k.png.split(',')[1], 'base64')); return { png: ad, ox: k.ox, oy: k.oy, w: k.w, h: k.h }; };
for (const [kod, { g, t }] of Object.entries(sonuc.kareler)) {
  girdi.kareler[kod] = { g: g.map((k, i) => yaz(`${kod}-g${i}.png`, k)), t: t ? t.map((k, i) => yaz(`${kod}-t${i}.png`, k)) : null };
}
fs.writeFileSync(path.join(gecici, 'girdi.json'), JSON.stringify(girdi));
const r = spawnSync('python3', [path.join(KOK, 'araclar', 'arac_kare_yaz.py'), path.join(gecici, 'girdi.json'), gecici], { stdio: 'inherit' });
fs.rmSync(gecici, { recursive: true, force: true });
process.exit(r.status || 0);
