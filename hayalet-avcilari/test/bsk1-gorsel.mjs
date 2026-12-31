// BSK1: sembol/3B obje avcının önünde/arkasında dikdörtgen deliksiz çizilir (görsel denetim).
// Kullanım: node test/bsk1-gorsel.mjs [ULKE] [cikis-dizini]   (varsayılan PL, test/ekran)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const ULKE = (process.argv[2] || 'PL').toUpperCase();
const CIKIS = process.argv[3] || path.join(path.dirname(fileURLToPath(import.meta.url)), 'ekran');
fs.mkdirSync(CIKIS, { recursive: true });
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.m4a': 'audio/mp4', '.webp': 'image/webp', '.glb': 'model/gltf-binary' };
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^[/]+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html?duzenle=1`;
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: process.env.GPU ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] : [] });
const hatalar = [];
try {
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(() => {
    localStorage.setItem('hayaletAvcilariDil', 'tr');
    localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  });
  await p.route((u) => /gstatic|googleapis|firebase|googlesyndication|doubleclick/.test(u.href), (r) => r.abort());
  if (process.env.KES) { // ESK1: resmin ilk iki isteği bozulur (yeniden deneme sınaması)
    let n = 0;
    await p.route((u) => u.pathname.endsWith('/gorsel/' + process.env.KES + '.webp'), (r) => (++n <= Number(process.env.KESN || 2) ? r.abort() : r.continue()));
  }
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => !!window.HaritaDuzenle && window.HaritaDuzenle.hazir && !!window.HaritaYama, null, { timeout: 60000 });
  const bilgi = await p.evaluate(async (u) => {
    localStorage.removeItem('hyama:tur-' + u);
    await HaritaDuzenle.haritaAc('tur-' + u);
    await new Promise((c) => setTimeout(c, 3000));
    const L = (game._bsOgeler || []).filter((o) => o.bs !== 'bordur');
    return { adet: L.length, katmanli: typeof bsKatmanCiz === 'function', liste: L.map((o) => ({ g: o.gorsel, x: o.x, y: o.y, w: o.w, h: o.h })) };
  }, ULKE);
  console.log(JSON.stringify({ adet: bilgi.adet, katmanli: bilgi.katmanli }));
  await p.click('text=▶ Oyunda dene');
  await p.waitForTimeout(2500);
  let sec = bilgi.liste.slice(0, Number(process.env.ADET || 4));
  if (process.env.HEDEF) { const [hx, hy] = process.env.HEDEF.split(',').map(Number); sec = [{ g: 'hedef', x: hx, y: hy, w: 0, h: 0 }]; }
  for (const [i, o] of sec.entries()) {
    for (const [ad, dy] of [['arka', -o.h * 0.25], ['on', o.h * 0.5 + 25]]) {
      await p.evaluate(({ o, dy }) => {
        const P = game.player; P.x = o.x; P.y = o.y + dy; P.invuln = 99; game.paused = false;
        if (Array.isArray(game.ghosts)) game.ghosts.length = 0;
        if (typeof kameraAniKonumla === 'function') kameraAniKonumla();
      }, { o, dy });
      await p.waitForTimeout(3000);
      console.log(JSON.stringify(await p.evaluate((kes) => ({ kesYuklu: kes ? !!GORSEL[kes] : null, p: [game.player.x, game.player.y, game.player.dead, game.player.charKey, !!game.player.gizli], b: game.bot && [game.bot.x, game.bot.y], cam: [game.camera.x, game.camera.y], run: game.running, pau: game.paused, solma: (game._bsOgeler || []).filter((o) => o._solma !== undefined && o._solma !== 1).map((o) => [o.gorsel, o._solma]), cizilen: HaritaYama.bsCizilen, katmanli: HaritaYama._bsKatmanli, zoom: game.viewScale }), process.env.KES || '')));
      const f = path.join(CIKIS, `bsk1-${ULKE}-${i}-${o.g}-${ad}.png`);
      await p.screenshot({ path: f, timeout: 180000 });
      console.log(f);
    }
  }
} finally {
  await b.close(); sunucu.close();
}
console.log(hatalar.length ? 'SAYFA HATASI: ' + hatalar.slice(0, 3).join(' | ') : 'sayfa hatası yok');
