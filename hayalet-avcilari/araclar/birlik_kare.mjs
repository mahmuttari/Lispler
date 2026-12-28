// BRL2 (28 Ara 2026): yardımcı birliğin 3B kare sayfaları. Gövdeler Meshy modeli (iskeletli GLB, kendi hareketleriyle); silahlar
// ChatGPT'nin silah görünüşlerinden (gorsel/meshy-girdi/brl-<silah>) kabartılan 3B gövdeler (biçim ve boya görselin kendisi).
// headless Chromium + three.js; kod şekil çizmez, modeli fotoğraflar.
// Kullanım: node araclar/birlik_kare.mjs <glb klasörü> <tur|hepsi> [--bak <png>]  (--bak: hareketlerin zaman şeridi)
// Çıktı: kart görselleri <tur>-3b-{dur,nisan,atis}.webp ve
// www/gorsel/birlik/<tur>-3b.webp (8 yön satır × 16 kare sütun, HUCRE px; yön 0 = sağ, saat yönünde 45°)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const { chromium } = await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href);
const [glbKlasor, istek, ...ek] = process.argv.slice(2);
const bak = ek.includes('--bak') ? ek[ek.indexOf('--bak') + 1] : null;
const TURLER = istek === 'hepsi' ? ['okcu', 'mizrak', 'buz', 'top'] : [istek];
const ACI = 36; // derece: oyun kamerasından (55) yatık; tepeden bakınca başlıklar yüzü ve silahı örtüyordu
const TIP = { '.html': 'text/html', '.js': 'text/javascript', '.glb': 'model/gltf-binary', '.jpg': 'image/jpeg', '.webp': 'image/webp' };
const sunucu = http.createServer((q, r) => {
  const y = decodeURIComponent(new URL(q.url, 'http://x').pathname);
  if (y === '/s.html') { r.writeHead(200, { 'content-type': 'text/html' }); return r.end('<!doctype html><script type="module" src="/araclar/birlik_kare_sayfa.js"></script>'); }
  const f = y.startsWith('/glb/') ? path.join(glbKlasor, y.slice(5)) : path.join(KOK, y);
  if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TIP[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
await new Promise((t) => sunucu.once('listening', t));
const tar = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  const s = await tar.newPage();
  s.on('console', (m) => console.log('[sayfa]', m.text())); s.on('pageerror', (e) => console.log('[HATA]', e.message));
  await s.goto(`http://127.0.0.1:${sunucu.address().port}/s.html`);
  await s.waitForFunction('window.hazir', null, { timeout: 120000 });
  for (const tur of TURLER) {
    const veri = await s.evaluate(([t, a, b]) => window.ciz(t, a, b), [tur, ACI, !!bak]);
    const png = bak ? bak.replace(/\.png$/, `-${tur}.png`) : path.join(glbKlasor, tur + '-3b.png');
    fs.writeFileSync(png, Buffer.from(veri.split(',')[1], 'base64'));
    if (!bak) {
      const c = path.join(KOK, 'www/gorsel/birlik', tur + '-3b.webp');
      const p = spawnSync('python', ['-c', 'import sys;from PIL import Image;im=Image.open(sys.argv[1]);im.save(sys.argv[2],quality=90,alpha_quality=95,method=6)\nfor ad,s in (("dur",8),("nisan",10),("atis",11)): im.crop((s*256+28,256+28,s*256+228,256+228)).save(sys.argv[2].replace("-3b.webp","-3b-"+ad+".webp"),quality=90,method=6)', png, c], { encoding: 'utf8' });
      if (p.status) throw new Error(p.stderr);
      console.log(tur, fs.statSync(c).size);
    }
  }
} finally { await tar.close(); sunucu.close(); }
