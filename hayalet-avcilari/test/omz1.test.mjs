// Hayalet Avcıları OMZ1: bazuka omuzda taşınır. 12 avcıda beklerken, nişanda, atarken ve yürürken dayanak omuzun üstünde kalır, arka el
// kabzada, ön el borunun altındaki tutma yerindedir; boru başın içinden geçmez, namlu bakılan yöndedir. Kornet'in kısa sol kolu yetişmez (öteki mağaza silahlarını tek elle tutar).
// Çalıştırma: node test/omz1.test.mjs (Playwright + Chromium; OMZ1_AVCI=kinkin,mark ile parça parça)
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const { chromium } = await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs').href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.glb': 'model/gltf-binary' };
const sunucu = http.createServer((q, r) => { const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html'); if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
await new Promise((c) => sunucu.listen(0, '127.0.0.1', c));
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
let kaldi = 0; const ok = (ad, k, ek) => { console.log(`${k ? '✓' : '✗'} ${ad}${k ? '' : ': ' + ek}`); if (!k) kaldi++; };
const hata = [], AVCI = (process.env.OMZ1_AVCI || 'kinkin,veryi,kornet,mark,kent,ponko,gul,rani,beti,fanatik,silsen,sercin').split(',');
try {
  const p = await b.newPage({ viewport: { width: 600, height: 400 } }); p.on('pageerror', (e) => hata.push(e.message));
  await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(`http://127.0.0.1:${sunucu.address().port}/index.html`, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await p.waitForFunction(() => window.UcAvci && window.UcAvci.hazir === true, null, { timeout: 90000 });
  for (const k of AVCI) {
    const r = await p.evaluate(async (k) => {
      const T = window.UcAvci._test, G = 'bazuka';
      T.rigAl(k, 0, G); await T.avciGlbBekle(k); T.rigAl(k, 0, G); await T.silahBekle(); await new Promise((c) => setTimeout(c, 200));
      const olc = (poz, kare, nisan) => {
        T.pozResmi(k, 0, G, 4, poz, kare, nisan, 96);
        const rig = T.rigAl(k, 0, G); rig.kok.updateMatrixWorld(true);
        const V = rig.kok.position.constructor, inv = rig.kok.matrixWorld.clone().invert(), n = (o, v) => new V(...v).applyMatrix4(o.matrixWorld).applyMatrix4(inv), g = rig.silahGrup;
        const sol = n(rig.elSol, [0, -10, 0]), day = n(g, [0, 8, -9.5]), om = n(rig.omuzSag, [0, 0, 0]), uc = n(rig.namlu, [0, 0, 0]).sub(n(g, [0, 0, 0]));
        let on = 1e9; for (let y = -14; y <= -4; y += 0.5) on = Math.min(on, sol.distanceTo(n(g, [0, y, -12])));
        return { kabza: n(rig.elSag, [0, -10, 0]).distanceTo(n(g, [0, -1.5, -12])), on, ust: day.y - om.y, yan: Math.abs(day.x - om.x), aci: Math.atan2(uc.x, uc.z) };
      };
      return { bekle: olc('idle', 0, false), nisan: olc('idle', 0, true), atis: olc('shoot', 1, true), y0: olc('walk', 0, false), y2: olc('walk', 2, false), y4: olc('walk', 4, true), y6: olc('walk', 6, false) };
    }, k);
    const on = k === 'kornet' ? 99 : k === 'kent' ? 10 : 2, v = Object.values(r);
    ok(`${k}: arka el hep kabzada`, v.every((x) => x.kabza < 2), JSON.stringify(r));
    if (on < 99) ok(`${k}: ön el borunun altında`, v.every((x) => x.on < on), JSON.stringify(r));
    ok(`${k}: dayanak omuzun üstünde, namlu bakılan yönde`, v.every((x) => x.ust > 2 && x.ust < 6 && x.yan < 11 && Math.abs(x.aci) < 0.1), JSON.stringify(r));
    // IKE1: lazer, baloncuk, pompalı, yeşil her duruşta iki elle; ön el gövdenin altında, namlu bakılan yönde
    if (k !== 'kornet') for (const [gun, z] of [['lazer', -2], ['baloncuk', -4], ['pompali', -4], ['yesil', -1]]) {
      const q = await p.evaluate(async ([k, G, z]) => {
        const T = window.UcAvci._test;
        T.rigAl(k, 0, G); await T.silahBekle(); await new Promise((c) => setTimeout(c, 120));
        return [['idle', 0, false], ['idle', 0, true], ['shoot', 1, true], ['walk', 2, false], ['walk', 4, true]].map(([poz, kare, nisan]) => {
          T.pozResmi(k, 0, G, 4, poz, kare, nisan, 96);
          const rig = T.rigAl(k, 0, G); rig.kok.updateMatrixWorld(true);
          const V = rig.kok.position.constructor, inv = rig.kok.matrixWorld.clone().invert(), n = (o, v) => new V(...v).applyMatrix4(o.matrixWorld).applyMatrix4(inv), g = rig.silahGrup;
          const sol = n(rig.elSol, [0, -10, 0]), uc = n(rig.namlu, [0, 0, 0]).sub(n(g, [0, 0, 0]));
          let on = 1e9; for (let y = -16; y <= -5; y += 0.5) on = Math.min(on, sol.distanceTo(n(g, [0, y, z])));
          return { on: +on.toFixed(1), aci: +Math.atan2(uc.x, uc.z).toFixed(2) };
        });
      }, [k, gun, z]);
      ok(`${k}, ${gun}: ön el silahta, namlu bakılan yönde`, q.every((x) => x.on < (k === 'kent' ? 5 : 2) && Math.abs(x.aci) < 0.1), JSON.stringify(q));
    }
  }
} finally { await b.close(); sunucu.close(); }
ok('sayfa hatası yok', hata.length === 0, hata.join(' | '));
console.log(kaldi ? `${kaldi} sınama KALDI` : 'tamam'); process.exit(kaldi ? 1 : 0);
