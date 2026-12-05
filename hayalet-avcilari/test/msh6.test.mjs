// Hayalet Avcıları MSH6: WebGL açılamayan cihazda (kullanıcının Android telefonundaki Claude uygulaması, 4 Aralık 2026: "yürümüyor ateş
// etmiyor ... dönmüyor") avcı ve bot Meshy modelinin KARE TABLOSUYLA (meshy-atlas-*.webp, MESHY_ATLAS) çizilir: bakış yönüne döner
// (5 yön, sol yarı aynalı), yürür (4 adım), ateş eder (atış karesi; mermi atış karesinin namlusundan). Sayfa WebGL'siz açılır
// (getContext('webgl'/'webgl2') null): 3D motoru açılamaz, nedeni window.__ucAvciHata'ya yazılır.
// Çalıştırma: node test/msh6.test.mjs   (Playwright + Chromium; ağ gerekmez)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const WWW = path.join(KOK, 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const CHROMIUM = process.env.CHROMIUM || '/opt/pw-browsers/chromium';
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4', '.glb': 'model/gltf-binary' };
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;
const sonuclar = [];
async function asina(ad, fn) {
  try { await fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); }
}
const oku = (...a) => fs.readFileSync(path.join(WWW, ...a), 'utf8');

await asina('her (karakter, kostüm) için kare tablosu var: 5 yön × 6 kare, resim dosyası diskte, atış karesinde namlu', async () => {
  const m = oku('gorsel', 'meshy-kare.js');
  const MESHY_ATLAS = new Function(m + '; return MESHY_ATLAS;')();
  const TUM = ['kinkin', 'veryi', 'kornet', 'mark', 'kent', 'ponko', 'gul', 'rani', 'beti', 'fanatik', 'silsen', 'sercin'];
  for (const k of TUM) for (let i = 0; i < 4; i++) {
    const a = MESHY_ATLAS[`${k}|${i}`];
    assert.ok(a, `${k}|${i} tablo yok`);
    assert.ok(fs.existsSync(path.join(WWW, 'gorsel', a[0] + '.webp')), a[0]);
    assert.equal(a[1].length, 5); for (const s of a[1]) { assert.equal(s.length, 6); assert.ok(s[5][7] > 0 && s[5][6] > 0); }
  }
  assert.ok(MESHY_ATLAS['bot|0']);
  assert.ok(new RegExp('"meshy-atlas-kinkin"').test(oku('gorsel', 'liste.js')), 'liste.js kaydı');
});

const b = await chromium.launch({ executablePath: CHROMIUM, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 390, height: 760 } });
const hatalar = [];
p.on('pageerror', (e) => hatalar.push(e.message));
await p.addInitScript(() => {
  localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
  const asil = HTMLCanvasElement.prototype.getContext; // telefondaki gibi: WebGL yok
  HTMLCanvasElement.prototype.getContext = function (tur, ...r) { return /webgl/i.test(String(tur)) ? null : asil.call(this, tur, ...r); };
});
await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
await p.goto(adres, { waitUntil: 'load' });
await p.waitForFunction(() => typeof startGame === 'function' && typeof meshyAtlasCiz === 'function', null, { timeout: 30000 });
await p.waitForTimeout(800);

await asina('WebGL yokken 3D motoru açılmaz, nedeni __ucAvciHata\'da', async () => {
  const d = await p.evaluate(() => ({ hazir: !!(window.UcAvci && UcAvci.hazir), hata: window.__ucAvciHata || null }));
  assert.equal(d.hazir, false); assert.ok(d.hata, 'neden yazılmadı');
});

await asina('drawCharacter: açıya göre doğru satır ve ayna; yürürken 4 adım; ateşte atış karesi', async () => {
  const r = await p.evaluate(async () => {
    await new Promise((res) => { const im = gorsel('meshy-atlas-kinkin'); if (im && im.complete) return res(); setTimeout(res, 1500); });
    const kayit = []; const asil = window.meshyAtlasKare;
    window.meshyAtlasKare = (...a) => { const x = asil(...a); if (x) { const sat = MESHY_ATLAS['kinkin|0'][1]; let si = -1, su = -1; sat.forEach((s, i) => s.forEach((k, j) => { if (k === x.k) { si = i; su = j; } })); kayit.push([si, su, x.aynala]); } return x; };
    const cv = document.createElement('canvas'); cv.width = 200; cv.height = 200; const c = cv.getContext('2d');
    const ciz = (aci, wp, rec) => { kayit.length = 0; drawCharacter(c, 'kinkin', 0, 100, 120, 70, 0, wp, 0, rec, '', null, aci); return kayit[kayit.length - 1]; };
    const o = {
      asagi: ciz(0, 0, 0), sag: ciz(Math.PI / 2, 0, 0), yukari: ciz(Math.PI, 0, 0), sol: ciz(-Math.PI / 2, 0, 0), solAsagi: ciz(-Math.PI / 4, 0, 0),
      ates: ciz(Math.PI / 2, 0, 1), adim: [0.01, 0.14, 0.27, 0.40].map((wp) => ciz(Math.PI / 2, wp, 0)[1]),
    };
    // dolu piksel: gerçekten bir şey çizildi
    c.clearRect(0, 0, 200, 200); drawCharacter(c, 'kinkin', 0, 100, 120, 70, 0, 0, 0, 0, '', null, 0);
    const v = c.getImageData(0, 0, 200, 200).data; let dolu = 0; for (let i = 3; i < v.length; i += 4) if (v[i] > 40) dolu++;
    window.meshyAtlasKare = asil;
    return { ...o, dolu };
  });
  assert.deepEqual(r.asagi, [0, 0, false]); assert.deepEqual(r.sag, [2, 0, false]); assert.deepEqual(r.yukari, [4, 0, false]);
  assert.deepEqual(r.sol, [2, 0, true]); assert.equal(r.solAsagi[2], true);
  assert.equal(r.ates[1], 5);
  assert.ok(new Set(r.adim).size >= 3 && r.adim.every((s) => s >= 1 && s <= 4), 'yürüme adımları: ' + r.adim);
  assert.ok(r.dolu > 800, 'çizilen piksel az: ' + r.dolu);
});

await asina('oyunda (WebGL yok): oyuncu yürür, sağa/sola döner, ateş eder; bot da tablodan çizilir; mermi atış karesinin namlusundan', async () => {
  await p.evaluate(() => startGame({}));
  await p.waitForFunction(() => typeof game !== 'undefined' && !!game && !!game.player && !!game.ghosts, null, { timeout: 20000 });
  await p.waitForTimeout(1500);
  await p.evaluate(() => {
    window.__msh6 = { kareler: [], bot: 0 }; const asil = window.meshyAtlasCiz;
    window.meshyAtlasCiz = (ctx, ck, i, s, d) => { const r = asil(ctx, ck, i, s, d); if (r) { if (ck === 'bot') window.__msh6.bot++; else { const x = meshyAtlasKare(ck, i, d); window.__msh6.kareler.push([x.aynala, (d.rec || 0) > 0.05 ? 'ates' : (d.walkPhase || 0) > 0 ? 'yuru' : 'dur']); } } return r; };
  });
  const x0 = await p.evaluate(() => game.player.x);
  await p.keyboard.down('d'); await p.waitForTimeout(1500); await p.keyboard.up('d');
  const x1 = await p.evaluate(() => game.player.x);
  await p.keyboard.down('a'); await p.waitForTimeout(1500); await p.keyboard.up('a');
  // hayalet oyuncunun önüne: kendiliğinden nişan ve ateş
  await p.evaluate(() => { const h = game.ghosts && game.ghosts[0]; if (h) { h.x = game.player.x + 90; h.y = game.player.y; } });
  await p.waitForTimeout(2500);
  const r = await p.evaluate(() => {
    const k = window.__msh6.kareler;
    const n = atisNoktasi({ kimlik: 'ben', charKey: game.player.charKey, costumeIdx: game.player.costumeIdx, size: 70, x: 0, y: 0, aci3d: Math.PI / 2, bakisSol: false });
    return { yuru: k.filter((a) => a[1] === 'yuru').length, ates: k.filter((a) => a[1] === 'ates').length, sag: k.filter((a) => !a[0]).length, sol: k.filter((a) => a[0]).length, bot: window.__msh6.bot, toplam: k.length, n };
  });
  assert.ok(x1 > x0 + 30, `oyuncu yürümedi (${x0} → ${x1})`);
  assert.ok(r.toplam > 30, 'oyunda tablo çizimi yok: ' + JSON.stringify(r));
  assert.ok(r.yuru > 5, 'yürüme karesi yok: ' + JSON.stringify(r));
  assert.ok(r.sag > 3 && r.sol > 3, 'dönüş yok: ' + JSON.stringify(r));
  assert.ok(r.ates > 0, 'ateş karesi yok: ' + JSON.stringify(r));
  assert.ok(r.bot > 0, 'bot tablodan çizilmedi');
  assert.ok(r.n && r.n.x > 15 && r.n.y < 0, 'namlu noktası: ' + JSON.stringify(r.n));
});

await asina('sayfa hatası yok', async () => { assert.deepEqual(hatalar, []); });
await b.close(); sunucu.close();
for (const s of sonuclar) console.log(s);
const kalan = sonuclar.filter((s) => s.startsWith('✗')).length;
console.log(`${sonuclar.length - kalan} ✓ / ${kalan} ✗`);
process.exit(kalan ? 1 : 0);
