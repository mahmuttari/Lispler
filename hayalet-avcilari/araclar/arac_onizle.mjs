#!/usr/bin/env node
// Araç önizleme levhası (kredisiz): oyunun kendi 3B çizicisiyle (www/arac-3d.js, Arac3D.ciz) her aracı birkaç hareket evresinde çizer.
//   node araclar/arac_onizle.mjs [--cikis levha.png] [--turler heli,zeplin] [--olcek 1.6]
// Satır başına bir araç; sütunlar: evre 0, evre 1, evre 2 (pervaneA / etekFaz / adimFaz / tekerA ilerler), sonuncu "fark" (evreler arası
// değişen pikseller kırmızı: dönen pervane, titreyen alev, dalgalanan halı burada görünür). JSON özet stdout'a: tür başına çizildi mi, dolu
// piksel ve evreler arası fark oranı. Hareket düğümü bağlıyken fark > 0 olmalı.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WWW = path.join(KOK, 'www');
const arg = process.argv.slice(2);
const sec = (ad, v) => (arg.includes(ad) ? arg[arg.indexOf(ad) + 1] : v);
const CIKIS = path.resolve(sec('--cikis', path.join(process.env.SCRATCHPAD || '/tmp', 'arac-onizle.png')));
const OLCEK = Number(sec('--olcek', 1.6));
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4', '.glb': 'model/gltf-binary' };
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const hatalar = [];
try {
  const p = await (await b.newContext({ viewport: { width: 900, height: 500 } })).newPage();
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(`http://127.0.0.1:${sunucu.address().port}/index.html`, { waitUntil: 'load' });
  await p.waitForFunction(() => window.Arac3D && typeof ARAC_TURLERI === 'object', null, { timeout: 20000 });
  const turler = (sec('--turler', null) || '').split(',').filter(Boolean);
  const liste = turler.length ? turler : await p.evaluate(() => Object.keys(ARAC_TURLERI));
  await p.evaluate((l) => l.forEach((k) => Arac3D.yukle(k)), liste);
  await p.waitForFunction((l) => l.every((k) => Arac3D.modeller[k] && (Arac3D.modeller[k].hazir || Arac3D.modeller[k].hata)), liste, { timeout: 60000 }).catch(() => {});
  const sonuc = await p.evaluate(({ liste, OLCEK }) => {
    const H = 260, W = 260, EVRE = 3;
    const levha = document.createElement('canvas'); levha.width = W * (EVRE + 1) + 110; levha.height = H * liste.length;
    const L = levha.getContext('2d'); L.fillStyle = '#d4d4d4'; L.fillRect(0, 0, levha.width, levha.height);
    const ozet = {};
    liste.forEach((k, sira) => {
      const kare = [];
      for (let e = 0; e < EVRE; e++) {
        const c = document.createElement('canvas'); c.width = W; c.height = H; const ctx = c.getContext('2d');
        const ok = Arac3D.ciz(ctx, W / 2, H * 0.68, OLCEK, { govdeA: -0.45, taretA: -0.2, tekerA: e * 0.7, paletFaz: e * 0.5, pervaneA: e * 0.55, etekFaz: e * 1.3, adimFaz: e * 0.33, hiz: 80, yumrukT: e === 1 ? 0.17 : 0 }, k);
        kare.push({ c, ok, px: ctx.getImageData(0, 0, W, H).data });
        L.drawImage(c, 110 + e * W, sira * H);
      }
      // fark: evre 0 ile öteki evreler arasında belirgin değişen pikseller
      const f = document.createElement('canvas'); f.width = W; f.height = H; const fc = f.getContext('2d');
      const im = fc.createImageData(W, H); let dolu = 0, fark = 0;
      const a = kare[0].px;
      for (let i = 0; i < a.length; i += 4) {
        const doluMu = a[i + 3] > 10; if (doluMu) dolu++;
        let d = 0; for (let e = 1; e < EVRE; e++) { const q = kare[e].px; d = Math.max(d, Math.abs(a[i] - q[i]) + Math.abs(a[i + 1] - q[i + 1]) + Math.abs(a[i + 2] - q[i + 2]) + Math.abs(a[i + 3] - q[i + 3])); }
        if (d > 60) { fark++; im.data[i] = 220; im.data[i + 1] = 30; im.data[i + 2] = 30; im.data[i + 3] = 255; }
        else if (doluMu) { im.data[i] = im.data[i + 1] = im.data[i + 2] = 150; im.data[i + 3] = 255; }
      }
      fc.putImageData(im, 0, 0); L.drawImage(f, 110 + EVRE * W, sira * H);
      L.fillStyle = '#222'; L.font = 'bold 18px sans-serif'; L.fillText(k, 8, sira * H + 28);
      L.font = '13px sans-serif'; L.fillText(`fark %${(100 * fark / Math.max(1, dolu)).toFixed(1)}`, 8, sira * H + 50);
      const dg = Arac3D.modeller[k] && Arac3D.modeller[k].dugum;
      ozet[k] = { cizildi: kare.every((x) => x.ok), dolu, fark_orani: Math.round(1000 * fark / Math.max(1, dolu)) / 1000,
        dugum: dg ? { pervane: dg.pervane.map((n) => n.name), alev: dg.alev.length, yuzey: !!dg.yuzey, etek: !!dg.etek, taret: dg.taret && dg.taret.name, tekerlek: dg.tekS.length + dg.tekD.length, bacak: !!dg.bacakS } : null };
    });
    return { ozet, png: levha.toDataURL('image/png') };
  }, { liste, OLCEK });
  fs.mkdirSync(path.dirname(CIKIS), { recursive: true });
  fs.writeFileSync(CIKIS, Buffer.from(sonuc.png.split(',')[1], 'base64'));
  console.log(JSON.stringify({ levha: CIKIS, ozet: sonuc.ozet, sayfa_hatasi: hatalar }, null, 1));
} finally { await b.close(); sunucu.close(); }
