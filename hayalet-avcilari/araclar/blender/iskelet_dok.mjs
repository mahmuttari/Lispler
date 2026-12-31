// Hayalet Avcıları: bir avcının iskelet ölçülerini (eklem konumları) JSON'a döker; anim_avci.py bunu girdi alır.
// Kullanım: node araclar/blender/iskelet_dok.mjs [avcı=kinkin] [çıkış=araclar/blender/veri/<avcı>-iskelet.json]
// Playwright + Chromium gerekir (bulutta hazır). Eklem adları sözleşmedir: kok, kalca, govde, bas, omuzSag/Sol, dirsekSag/Sol,
// elSag/Sol, bacakSag/Sol, dizSag/Sol (isteğe bağlı bilekSag/Sol). Birim ve eksenler three.js'in (Y yukarı, model +Z'ye bakar).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const WWW = path.join(KOK, 'www');
const avci = process.argv[2] || 'kinkin';
const cikis = process.argv[3] || path.join(KOK, 'araclar', 'blender', 'veri', `${avci}-iskelet.json`);
const { chromium } = await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs').href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4' };
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 844, height: 390 } });
await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); });
await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
await p.goto(`http://127.0.0.1:${sunucu.address().port}/index.html`, { waitUntil: 'load' });
await p.waitForFunction(() => window.UcAvci && window.UcAvci.hazir === true, null, { timeout: 20000 });
// GLB kipi: avcı AVCI_GLB listesindeyse iskelet GLB'den okunur (oyundaki iskelet o), değilse kod iskeleti
const glbKipi = await p.evaluate(async (ak) => { const u = window.UcAvci._test; if (!u.avciGlbDurum || !u.avciGlbDurum().liste.includes(ak)) return false; await u.avciGlbBekle(ak); return u.avciGlbDurum().yuklenen.includes(ak); }, avci);
console.log('iskelet kaynağı:', glbKipi ? 'GLB' : 'kod iskeleti');
const veri = await p.evaluate((ak) => {
  const rig = window.UcAvci._test.bosRig(ak, 0, '');
  const olc = window.UcAvci._test.rigAl(ak, 0, '');
  const SIRA = [['kok', null], ['kalca', 'kok'], ['govde', 'kalca'], ['bas', 'govde'],
    ['omuzSag', 'govde'], ['dirsekSag', 'omuzSag'], ['elSag', 'dirsekSag'], ['omuzSol', 'govde'], ['dirsekSol', 'omuzSol'], ['elSol', 'dirsekSol'],
    ['bacakSag', 'kalca'], ['dizSag', 'bacakSag'], ['bilekSag', 'dizSag'], ['bacakSol', 'kalca'], ['dizSol', 'bacakSol'], ['bilekSol', 'dizSol']];
  rig.kok.updateMatrixWorld(true);
  const dunya = (g) => { const v = g.getWorldPosition(new g.position.constructor()); return [v.x, v.y, v.z].map((n) => Math.round(n * 1000) / 1000); };
  const eklemler = [];
  for (const [ad, ebeveyn] of SIRA) {
    const g = rig[ad];
    if (!g) continue;
    const w = dunya(g);
    const wp = ebeveyn ? dunya(rig[ebeveyn]) : [0, 0, 0];
    eklemler.push({ ad, ebeveyn, donme: [g.rotation.x, g.rotation.y, g.rotation.z].map((n) => Math.round(n * 10000) / 10000), konum: [w[0] - wp[0], w[1] - wp[1], w[2] - wp[2]].map((n) => Math.round(n * 1000) / 1000), dunya: w });
  }
  const taban = (n) => (n ? dunya(n) : null);
  // ayak ölçüsü (bilekten topuk ve ayak ucu z ofseti): anim_avci.py ayak devrilme eksenlerini bundan alır; kontur ağları hariç
  let ayak = null;
  if (rig.bilekSag) {
    let mn = 1e9, mx = -1e9, mny = 1e9;
    rig.bilekSag.traverse((o) => { if (!o.isMesh || /kontur/i.test(o.name || '') || (o.material && o.material.side === 1 && o.material.isMeshBasicMaterial)) return; o.geometry.computeBoundingBox(); const bb = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld); mn = Math.min(mn, bb.min.z); mx = Math.max(mx, bb.max.z); mny = Math.min(mny, bb.min.y); });
    const bz = dunya(rig.bilekSag)[2];
    if (mn < 1e8) ayak = { topuk: Math.round((mn - bz) * 100) / 100, burun: Math.round((mx - bz) * 100) / 100, tabanY: Math.round(mny * 100) / 100 };
  }
  return {
    avci: ak, kaynak: window.UcAvci._test.avciGlbDurum && window.UcAvci._test.avciGlbDurum().yuklenen.includes(ak) ? 'glb' : 'kod', birim: 'three.js (Y yukarı, model +Z yönüne bakar; kok zeminde)',
    eklemler,
    bacakBoyu: olc.bacakBoyu, adimGenlik: olc.adimGenlik,
    ayak,
    tabanSag: taban(rig.tabanNokSag), tabanSol: taban(rig.tabanNokSol),
  };
}, avci);
fs.mkdirSync(path.dirname(cikis), { recursive: true });
fs.writeFileSync(cikis, JSON.stringify(veri, null, 1) + '\n');
console.log('yazıldı', cikis, veri.eklemler.length, 'eklem; bacakBoyu', veri.bacakBoyu, 'adimGenlik', veri.adimGenlik);
await b.close(); sunucu.close();
