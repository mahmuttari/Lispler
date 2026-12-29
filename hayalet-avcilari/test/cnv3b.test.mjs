// CNV3B: "Canavarım" ejderhasının 3B hali (canavar-3b.js). Sınanan: sahne açılır, dokununca okşanır, yem yer, büyüyünce biçim değişir,
// yumurtadan çıkar, ekran kapanınca kare çizmez, oyunda pet pişmiş kareyle basılır; model gelmezse 2B resim kalır; JS hatası yok.
// Çalıştırma: node test/cnv3b.test.mjs   (PLAYWRIGHT_MODULE ile)
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const { chromium } = await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs').href);
const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www'), T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.glb': 'model/gltf-binary' };
const sr = http.createServer((q, r) => { const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (!f.startsWith(WWW) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
await new Promise((r) => sr.listen(0, '127.0.0.1', r));
const b = await chromium.launch({ args: ['--use-gl=angle', '--ignore-gpu-blocklist', '--mute-audio'] }); let kotu = 0; const S = (ad, ok, ek = '') => { if (!ok) kotu++; console.log(ok ? '✓' : '✗', ad, ek); };
const ac = async (kes) => { const p = await (await b.newContext({ viewport: { width: 412, height: 915 }, hasTouch: true })).newPage(); p.hata = []; p.on('pageerror', (e) => p.hata.push(e.message)); await p.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.abort()); if (kes) await p.route(kes, (r) => r.abort());
  await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); }); await p.goto(`http://127.0.0.1:${sr.address().port}/index.html?sunucu=0`, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => typeof cnvEkranAc === 'function' && window.Canavar3B && typeof save !== 'undefined', null, { timeout: 60000 }); return p; };
const kur = (p, yem, gor = 1) => p.evaluate(([yem, gor]) => { save.playerName = 'Deneme'; save.para = 99999; save.canavar = { yum: 1, bolum: 3, cikti: 1, gor, yem }; save.pet = 'canavar'; cnvEkranAc(); }, [yem, gor]);
const bek = (p, f, ms = 40000) => p.waitForFunction(f, null, { timeout: ms }).then(() => true, () => false);
try {
  const p = await ac(); await kur(p, { a: 0, r: 9, k: 0 }); S('3B sahne açılır', await bek(p, () => !!document.querySelector('.cnv-sahne.uc3') && Canavar3B.aktif()));
  const k = await p.locator('.cnv-3b').boundingBox(); await p.mouse.click(k.x + k.width / 2, k.y + k.height * 0.35); S('başına dokununca okşanır', await bek(p, () => Canavar3B.ek.ey && Canavar3B.ek.ey.ad === 'oksa', 5000));
  await p.locator('.cnv-yem').nth(1).click(); S('yemi yer', await bek(p, () => Canavar3B.ek.ey && Canavar3B.ek.ey.ad === 'ye', 5000)); S('10. yemde genç rüzgâr biçimine geçer', await bek(p, () => Canavar3B.ek.kod === 'Gr'));
  await kur(p, { a: 0, r: 0, k: 0 }, 0); S('yumurtadan çıkar', await bek(p, () => Canavar3B.ek.ey && Canavar3B.ek.ey.ad === 'catla') && await bek(p, () => Canavar3B.ek.ey && Canavar3B.ek.ey.ad === 'sevin'));
  const n = await p.evaluate(async () => { cnvEkranKapat(); const w = (ms) => new Promise((r) => setTimeout(r, ms)); await w(300); const a = Canavar3B.sayac.kare; await w(600); return Canavar3B.sayac.kare - a; }); S('ekran kapanınca kare çizmez', n === 0, n);
  await p.evaluate(() => { save.canavar.yem = { a: 32, r: 0, k: 0 }; startGame(); }); S('oyunda pet 3B kareyle basılır', await bek(p, () => Canavar3B.sayac.basilan > 5)); S('sayfada JS hatası yok', !p.hata.length, p.hata.join(' | '));
  const y = await ac(/cnv-.*\.glb/); await kur(y, { a: 0, r: 0, k: 0 }); await y.waitForTimeout(1500); await y.locator('.cnv-yem').first().click(); await y.waitForTimeout(500);
  S('model gelmezse 2B resim kalır, yem yine verilir', await y.evaluate(() => !document.querySelector('.cnv-sahne.uc3') && !!document.querySelector('.cnv-resim') && save.canavar.yem.a === 1) && !y.hata.length, y.hata.join(' | '));
} finally { await b.close(); sr.close(); }
console.log(kotu ? `${kotu} sınama başarısız` : 'TAMAM'); process.exit(kotu ? 1 : 0);
