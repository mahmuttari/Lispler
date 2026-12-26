// HTP1 Hayalet Topu. Sınanan: normal açılışta maç açılmaz, resimleri inmez; tek başına + 3 robot maçı baştan sona; klavye ile çekme, yakalama, atma;
// yapay gecikmeyle 2 ve 4 sekme aynı skoru görür, top zıplamaz; hakem sekmesi kapanınca maç sürer; dış sunucuya oyun verisi gitmez.
// Çalıştırma: node test/htp1.test.mjs  (PLAYWRIGHT_MODULE, CHROMIUM; HTP_CIK: ekran görüntüsü klasörü)
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import assert from 'node:assert/strict'; import { fileURLToPath, pathToFileURL } from 'node:url';
const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const { chromium } = await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs').href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.m4a': 'audio/mp4' };
const sv = http.createServer((q, r) => { const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html'); if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
const kok = `http://127.0.0.1:${sv.address().port}/index.html?sunucu=0`, CIK = process.env.HTP_CIK || ''; let hata = 0;
const sina = (ad, fn) => { try { fn(); console.log('✓ ' + ad); } catch (e) { hata++; console.log('✗ ' + ad + ': ' + e.message.slice(0, 300)); } };
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--disable-background-timer-throttling', '--disable-renderer-backgrounding'] }); const hatalar = [];
const ctx = await b.newContext({ viewport: { width: 844, height: 492 } });
await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.abort());
await ctx.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); });
const ac = async (ek) => { const p = await ctx.newPage(); p.on('pageerror', (e) => hatalar.push(e.message)); await p.goto(kok + ek, { waitUntil: 'load', timeout: 90000 }); return p; };
const durum = (p) => p.evaluate(() => { const m = htp.m, g = m && m.v.g; return m && { skor: g && [g.a, g.b], kalan: g && g.kalan, olay: g && g.o, son: g && g.son, d: !!m.d, o: { ...m.olcum }, robot: Object.values(m.oy).filter((o) => o.robot).length }; });
const p0 = await ac(''); const yok = await p0.evaluate(() => !htp.m && !document.getElementById('htp-ekran') && !performance.getEntriesByType('resource').some((r) => r.name.includes('/htp/'))); sina('normal açılışta maç yok, maç resimleri inmez', () => assert.ok(yok)); await p0.close();
// tek başına
let p = await ac('&htp=1&hsure=25'); await p.waitForFunction(() => window.htp === undefined ? typeof htp !== 'undefined' && htp.m && htp.m.v.g : true, null, { timeout: 60000 });
await p.evaluate(() => { const m = htp.m; m.d.ara = 0; m.d.top.x = 420; m.d.top.y = m.oy[0].y; });
await p.keyboard.down('Space'); const yak = await p.waitForFunction(() => htp.m.v.g.k === '0', null, { timeout: 8000 }).then(() => true, () => false);
if (CIK) await p.screenshot({ path: CIK + '/htp-tasi.png' }); await p.keyboard.up('Space'); const at = await p.evaluate(() => new Promise((r) => { let en = 0, x = htp.m.v.x, n = 0; const f = () => { en = Math.max(en, Math.abs(htp.m.v.x - x)); if (++n > 40) r(en); else requestAnimationFrame(f); }; f(); }));
sina(`Boşluk basılıyken hayalet çekilip yakalanır, bırakınca atılır (yol ${Math.round(at)} px)`, () => { assert.ok(yak); assert.ok(at > 80); });
if (CIK) for (let i = 0; i < 4; i++) { await p.waitForTimeout(1500); await p.screenshot({ path: `${CIK}/htp-mac${i}.png` }); }
await p.waitForFunction(() => htp.m.bitti, null, { timeout: 90000 }); const son = await durum(p); if (CIK) await p.screenshot({ path: CIK + '/htp-son.png' });
sina(`maç biter, sonuç ve ödül görünür (${son.skor})`, () => assert.equal(son.son, 1)); await p.close();
// sekmeler
for (const [n, gec, oyna] of [[2, 60, 30], [4, 60, 30], [4, 150, 80]]) {
  const s = []; for (let i = 0; i < n; i++) s.push(await ac(`&htp=1&oto=1&hoda=T${n}${gec}&hn=${n}&hben=${i}&gecikme=${gec}&oyna=${oyna}`));
  await s[0].waitForTimeout(3000); for (const q of s) await q.evaluate(() => { Object.assign(htp.m.olcum, { kare: 0, zip: 0, ek: 0, sx: null }); }); await s[0].waitForTimeout(20000);
  const d = await Promise.all(s.map(durum)); console.log(`  ${n} sekme, ${gec}+${oyna} ms:`, JSON.stringify(d.map((x) => ({ skor: x.skor, olay: x.olay, kare: x.o.kare, zip: x.o.zip, ek: Math.round(x.o.ek), robot: x.robot }))));
  sina(`${n} sekme, ${gec}+${oyna} ms: herkes bağlı, olay sayısı yakın, zıplama < 2 / 20 sn`, () => { for (const x of d) { assert.equal(x.robot, 4 - n); assert.ok(Math.abs(x.olay - d[0].olay) <= 3); assert.ok(x.o.zip < 2, 'zip ' + x.o.zip); } });
  if (n === 4 && gec === 60) { if (CIK) await s[1].screenshot({ path: CIK + '/htp-sekme.png' }); await s[0].close(); await s[1].waitForTimeout(8000); const e = await Promise.all(s.slice(1).map(durum));
    sina(`hakem kapanınca tek yeni hakem maçı sürdürür (${JSON.stringify(e.map((x) => [x.d, x.kalan | 0, x.skor]))})`, () => { assert.equal(e.filter((x) => x.d).length, 1); for (const x of e) { assert.ok(x.kalan < d[0].kalan - 3); assert.ok(x.skor[0] >= d[0].skor[0]); } }); s.shift(); }
  for (const q of s) await q.close();
}
sina('sayfa hatası yok', () => assert.deepEqual(hatalar, [])); console.log(hata ? `${hata} HATA` : 'TAMAM'); await b.close(); sv.close(); process.exit(hata ? 1 : 0);
