// Hayalet Avcıları ATS1 duruşları: her avcı kendi silahıyla hedefe bakarak atar. Atış karesinde namlu hedef yönündedir, iki elli silahta ön el
// silahtadır, sapanda çeken el kesededir, savrulan silahlarda kurulu ve atış duruşu belirgin farklıdır; mağaza silahı iki elle tutulur (ayrıntı omz1).
// Çalıştırma: node test/atd1.test.mjs (Playwright + Chromium)
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const { chromium } = await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs').href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.glb': 'model/gltf-binary' };
const sunucu = http.createServer((q, r) => { const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html'); if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
let kaldi = 0; const ok = (ad, k, ek) => { console.log(`${k ? '✓' : '✗'} ${ad}${k ? '' : ': ' + ek}`); if (!k) kaldi++; };
const hata = [];
try {
  const p = await b.newPage({ viewport: { width: 600, height: 400 } }); p.on('pageerror', (e) => hata.push(e.message));
  await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(`http://127.0.0.1:${sunucu.address().port}/index.html`, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await p.waitForFunction(() => window.UcAvci && window.UcAvci.hazir === true, null, { timeout: 90000 });
  const r = await p.evaluate(async () => {
    const T = window.UcAvci._test, out = {};
    for (const k of ['kinkin', 'veryi', 'kornet', 'mark', 'kent', 'ponko', 'gul', 'rani', 'beti', 'fanatik', 'silsen', 'sercin']) {
      T.rigAl(k, 0, ''); await T.avciGlbBekle(k); T.rigAl(k, 0, ''); await T.silahBekle(); await new Promise((c) => setTimeout(c, 100));
      const olc = (kare, gun = '') => {
        T.pozResmi(k, 0, gun, 4, kare === null ? 'idle' : 'shoot', kare || 0, true, 96);
        const rig = T.rigAl(k, 0, gun); rig.kok.updateMatrixWorld(true);
        const V = rig.kok.position.constructor, inv = rig.kok.matrixWorld.clone().invert(), n = (o, v) => new V(...v).applyMatrix4(o.matrixWorld).applyMatrix4(inv);
        const el = n(rig.silahGrup, [0, 0, 0]), uc = rig.namlu.getWorldPosition(new V()).applyMatrix4(inv), y = uc.clone().sub(el);
        const sg = rig.silahGrup, bos = n(rig.elSol, [0, -10, 0]), deri = sg.getObjectByName('deri');
        const eksen = n(sg, [0, -20, 0]).sub(el).normalize(), fark = bos.clone().sub(el), boy = fark.dot(eksen);
        return { yan: Math.atan2(y.x, y.z), yuk: Math.atan2(y.y, Math.hypot(y.x, y.z)), on: uc.z, boy, silaha: fark.addScaledVector(eksen, -boy).length(), kese: deri ? n(deri, [6, 0, 0]).distanceTo(bos) : null };
      };
      out[k] = { kur: olc(null), at: olc(1) };
    }
    T.rigAl('kinkin', 0, 'lazer'); await T.silahBekle(); await new Promise((c) => setTimeout(c, 200)); T.pozResmi('kinkin', 0, 'lazer', 4, 'idle', 0, true, 96);
    const m = T.rigAl('kinkin', 0, 'lazer'); { const V = m.kok.position.constructor; m.kok.updateMatrixWorld(true); out.magaza = new V(0, -10, 0).applyMatrix4(m.elSol.matrixWorld).distanceTo(new V(0, -15, -2).applyMatrix4(m.silahGrup.matrixWorld)); }
    return out;
  });
  const { magaza, ...av } = r;
  for (const [k, x] of Object.entries(av)) ok(`${k}: atışta namlu önde ve hedef yönünde`, x.at.on > 15 && (k === 'rani' || Math.abs(x.at.yan) < 0.12), JSON.stringify(x.at));
  for (const k of ['kinkin', 'mark']) ok(`${k}: ön el silahın gövdesinde`, av[k].kur.boy > 10 && av[k].kur.silaha < 4 && av[k].at.silaha < 4, JSON.stringify(av[k]));
  ok('rani: çeken el kesede, bırakınca ayrılır', av.rani.kur.kese < 3 && av.rani.at.kese > 8, JSON.stringify(av.rani));
  for (const k of ['veryi', 'fanatik', 'kornet', 'beti', 'silsen', 'sercin']) ok(`${k}: kurulu duruştan savurur`, av[k].kur.yuk - av[k].at.yuk > 0.6 || av[k].at.on - av[k].kur.on > 20, JSON.stringify(av[k]));
  ok('kent: hançeri öne saplar', av.kent.at.on - av.kent.kur.on > 8, JSON.stringify(av.kent));
  ok('mağaza silahı iki elle tutulur (IKE1)', magaza < 2, String(magaza));
} finally { await b.close(); sunucu.close(); }
ok('sayfa hatası yok', hata.length === 0, hata.join(' | '));
console.log(kaldi ? `${kaldi} sınama KALDI` : 'tamam'); process.exit(kaldi ? 1 : 0);
