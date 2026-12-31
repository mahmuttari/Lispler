// Hayalet Avcıları: ISL1 ıslatma sınaması (soak test) — uzun oturumda bellek sızıntısı, kare süresi kayması ve birikim hatası.
// Yöntem, oyun sınama becerilerinden alındı (donchitos/soak-test: başlangıç ölçümü, ara denetim noktaları, bellek eğilimi, durum
// birikimi; playableintelligence/game-qa: kare bütçesi). Bu oyuna uyarlandı.
// Oyunu deneme sayfasının otomatik pilotu (araclar/deneme-oto.js) oynar: bölüm bitirir, ölünce yeniden başlar, güçleri toplar.
// Ölçüm: ısınmadan (T+30 sn) sonra her 15 sn yığın (performance.memory), DOM düğümü, oyun dizileri (parçacık, mermi, hayalet) ve
// kare süresi; sonda eğilim. Çalıştırma: node test/islatma.test.mjs   (ISL_SURE_SN=150 değiştirilebilir)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const OTO = path.join(WWW, '..', 'araclar', 'deneme-oto.js');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const SURE = Number(process.env.ISL_SURE_SN || 150) * 1000;
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg', '.glb': 'model/gltf-binary', '.svg': 'image/svg+xml' };
const sunucu = http.createServer((q, r) => {
  if (q.url.startsWith('/deneme-oto.js')) { r.writeHead(200, { 'content-type': 'text/javascript' }); return fs.createReadStream(OTO).pipe(r); }
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const sonuclar = [];
async function sina(ad, fn) { try { await fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); } }

const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-precise-memory-info', '--js-flags=--expose-gc'] });
const hatalar = [];
try {
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, locale: 'tr-TR' });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(() => {
    localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(`http://127.0.0.1:${sunucu.address().port}/index.html`, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function', null, { timeout: 30000 });
  await p.addScriptTag({ url: '/deneme-oto.js' });
  await p.waitForFunction(() => typeof window.__denemeOtoRapor === 'function', null, { timeout: 15000 });
  await p.evaluate(() => {
    window.__kare = []; let son = performance.now();
    const olc = (t) => { window.__kare.push(t - son); son = t; if (window.__kare.length > 4000) window.__kare.splice(0, 2000); requestAnimationFrame(olc); };
    requestAnimationFrame(olc);
    window.__bolum = new Set(); setInterval(() => { if (game.running) window.__bolum.add(game.level); }, 500);
    for (const bt of document.querySelectorAll('button')) if (/🤖/.test(bt.textContent)) { bt.click(); break; }
  });
  await p.waitForFunction(() => window.__denemeOto && window.__denemeOto(), null, { timeout: 5000 });
  const olcum = () => p.evaluate(() => {
    if (window.gc) window.gc();
    const k = window.__kare.slice(-300).filter((x) => x > 0 && x < 1000).sort((a, b) => a - b);
    return {
      t: Math.round(performance.now() / 1000), yigin: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null,
      dom: document.getElementsByTagName('*').length, tuval: document.getElementsByTagName('canvas').length,
      parcacik: (game.particles || []).length, mermi: (game.projectiles || []).length, dmermi: (game.enemyProjectiles || []).length, hayalet: (game.ghosts || []).length,
      medyan: k.length ? Math.round(k[k.length >> 1] * 10) / 10 : null, p95: k.length ? Math.round(k[Math.floor(k.length * 0.95)] * 10) / 10 : null,
      oldurme: window.__denemeOtoRapor().oldurme, olum: window.__denemeOtoRapor().olum, bolum: window.__bolum.size,
    };
  });
  await p.waitForTimeout(30000); // ısınma: modeller, görseller, ilk pişirmeler
  const seri = [await olcum()];
  const bas = Date.now();
  while (Date.now() - bas < SURE) { await p.waitForTimeout(15000); seri.push(await olcum()); }
  for (const s of seri) console.log(JSON.stringify(s));
  const ilk = seri[0], son = seri[seri.length - 1];
  const enCok = (k) => Math.max(...seri.map((s) => s[k]));
  await sina(`bellek: yığın ${ilk.yigin} → ${son.yigin} MB (en çok ×1,5 + 25 MB)`, async () => {
    if (ilk.yigin == null) return; // performance.memory yoksa ölçülmez
    assert.ok(son.yigin <= ilk.yigin * 1.5 + 25, `yığın büyüdü ${ilk.yigin} → ${son.yigin}`);
    const ikinciYari = seri.slice(Math.floor(seri.length / 2));
    const surekliArtis = ikinciYari.every((s, i) => i === 0 || s.yigin > ikinciYari[i - 1].yigin + 2);
    assert.ok(!surekliArtis || ikinciYari.length < 4, 'ikinci yarıda yığın her ölçümde arttı (sızıntı eğilimi)');
  });
  await sina(`DOM düğümü ${ilk.dom} → ${son.dom}, tuval ${ilk.tuval} → ${son.tuval}: birikmez`, async () => {
    assert.ok(son.dom <= ilk.dom * 1.2 + 40, `DOM büyüdü ${ilk.dom} → ${son.dom}`); assert.ok(son.tuval <= ilk.tuval + 3, `tuval birikti ${ilk.tuval} → ${son.tuval}`);
  });
  await sina(`oyun dizileri sınırlı (en çok parçacık ${enCok('parcacik')}, mermi ${enCok('mermi')}, düşman mermisi ${enCok('dmermi')}, hayalet ${enCok('hayalet')})`, async () => {
    assert.ok(enCok('parcacik') < 1500); assert.ok(enCok('mermi') < 400); assert.ok(enCok('dmermi') < 400); assert.ok(enCok('hayalet') < 200);
  });
  await sina(`kare süresi kaymaz: medyan ${ilk.medyan} → ${son.medyan} ms (en çok ×1,6 + 8 ms)`, async () => {
    if (ilk.medyan == null || son.medyan == null) throw new Error('kare ölçülemedi');
    assert.ok(son.medyan <= ilk.medyan * 1.6 + 8, `kare süresi kaydı ${ilk.medyan} → ${son.medyan}`);
  });
  await sina(`oturum sürdü ve oynandı (öldürme ${son.oldurme}, ölüm ${son.olum}, bölüm ${son.bolum}; sayfa hatası yok)`, async () => { assert.ok(son.t - ilk.t >= SURE / 1000 - 5); assert.ok(son.oldurme > ilk.oldurme + 10, 'oyun ilerlemedi'); assert.deepEqual(hatalar, [], [...new Set(hatalar)].slice(0, 3).join(' | ')); });
} finally {
  await b.close(); sunucu.close();
  for (const s of sonuclar) console.log(s);
  const k = sonuclar.filter((s) => s.startsWith('✗')).length;
  console.log(k ? `KALDI: ${k}` : `TAMAM: ${sonuclar.length} sınama`);
  if (k) process.exitCode = 1;
}
