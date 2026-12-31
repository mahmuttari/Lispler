// Hayalet Avcıları — BYK2 (31 Aralık 2026): Dünya Turu uçuş kartında "Devam"a basılmadan beklenirse oyun kartın arkasında başlamaz.
// Eskiden 60 sn'lik güvenlik kuralı yükleme bitmişken de işliyor, kart açıkken oyunu sürdürüyordu: görmeyen oyuncu vurulup ölüyordu.
// Sınanan: (1) bölüm hazır, süre dolmuş: kare ilerlemez, hayalet doğmaz, can gitmez, kart ve Devam yerinde; (2) Devam'a basınca kart
// kapanır, oyun sürer, bitince() bir kez; (3) yükleme gerçekten takılırsa süre dolunca kart da kapanır ve oyun sürer; (4) uçuşsuz perde
// takılırsa kalkar; (5) sayfa hatası yok. Çalıştırma: PLAYWRIGHT_MODULE=... CHROMIUM=... node test/byk2.test.mjs
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';
const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const { chromium } = await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs').href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4', '.glb': 'model/gltf-binary', '.svg': 'image/svg+xml' };
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
let kalan = 0; const hata = [];
const sina = async (ad, fn) => { try { await fn(); console.log('✓', ad); } catch (e) { kalan++; console.log('✗', ad + ':', e.message.split('\n')[0]); } };
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--mute-audio'] });
const p = await b.newPage({ viewport: { width: 844, height: 390 }, locale: 'tr-TR' });
p.on('pageerror', (e) => hata.push(e.stack || e.message));
await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); });
await p.route((u) => u.hostname !== '127.0.0.1' && !/^(data|blob):/.test(u.protocol), (r) => r.abort());
await p.goto(`http://127.0.0.1:${sunucu.address().port}/index.html?sunucu=0`, { waitUntil: 'load', timeout: 120000 });
await p.waitForFunction(() => typeof ucakGecisi === 'function' && typeof startGame === 'function');
const durum = () => p.evaluate(() => { const q = document.getElementById('tur-gecis'), d = q.querySelector('.tur-ucus-devam'); return { kart: q.classList.contains('active'), devam: !!d && !d.hidden, tut: !!game._bykTut, lv: game.level, hayalet: game.ghosts.length, can: game.player.hp, bitti: window.__bitti }; });
const uc = async (i, takili) => { // i. ülkeden sonrakine uçuş; takili: yükleme hiç hazır olmaz
  await p.evaluate(() => { window.__kendi = window.__kendi || bykKendiDurum; bykKendiDurum = window.__kendi; startGame({ tur: true, ulke: 1 }); });
  await p.waitForFunction(() => game.running && !game._yukle, null, { timeout: 120000 }); await p.waitForTimeout(3000);
  await p.evaluate(([i, takili]) => { window.__bitti = 0; if (takili) bykKendiDurum = () => ({ hazir: false, oran: 0.4 }); ucakGecisi(ulkeSirada(i), ulkeSirada(i + 1), () => { window.__bitti++; }); }, [i, takili]);
};
await uc(1, false);
await p.waitForFunction(() => { const d = document.querySelector('#tur-gecis .tur-ucus-devam'); return d && !d.hidden; }, null, { timeout: 90000 });
await sina('Devam beklerken 60 sn dolsa da oyun kartın arkasında başlamaz', async () => {
  const once = await durum(); await p.evaluate(() => { BYK.bas -= 120000; }); await p.waitForTimeout(12000); const s = await durum();
  assert.deepEqual(s, { ...once, kart: true, devam: true, tut: true, hayalet: 0, bitti: 0 }, JSON.stringify(s));
});
await sina('Devam\'a basınca kart kapanır, oyun sürer', async () => {
  await p.evaluate(() => document.querySelector('#tur-gecis .tur-ucus-devam').click()); await p.waitForTimeout(1500); const s = await durum();
  assert.equal(s.kart, false); assert.equal(s.tut, false); assert.equal(s.lv, 2); assert.equal(s.bitti, 1);
});
await uc(1, true); await p.waitForTimeout(8000);
await sina('yükleme sürerken kart bekler; takılırsa süre dolunca kart da kapanır', async () => {
  const a = await durum(); assert.equal(a.kart, true); assert.equal(a.devam, false); assert.equal(a.tut, true);
  await p.evaluate(() => { BYK.bas -= 120000; }); await p.waitForTimeout(1500); const s = await durum();
  assert.equal(s.kart, false, 'kart açık kaldı'); assert.equal(s.tut, false); assert.equal(s.bitti, 1, 'bitince ' + s.bitti);
});
await sina('uçuşsuz perde takılırsa süre dolunca kalkar', async () => {
  await p.evaluate(() => { bykBaslat(game.level, {}); }); await p.waitForTimeout(1000);
  assert.equal(await p.evaluate(() => document.getElementById('bolum-yukle').classList.contains('acik')), true);
  await p.evaluate(() => { BYK.bas -= 120000; }); await p.waitForTimeout(800);
  assert.deepEqual(await p.evaluate(() => [document.getElementById('bolum-yukle').classList.contains('acik'), !!game._bykTut]), [false, false]);
});
await sina('sayfa hatası yok', async () => assert.deepEqual(hata, []));
await b.close(); sunucu.close(); console.log(kalan ? `KALDI: ${kalan}` : 'TAMAM'); process.exit(kalan ? 1 : 0);
