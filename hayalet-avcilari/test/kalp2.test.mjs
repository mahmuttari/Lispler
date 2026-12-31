// Hayalet Avcıları: KLP2 — çevrimiçi takım listesindeki kalpler yanıp sönmez.
// Liste 300 ms'de bir baştan yazılıyordu; bir bilgisayarda kalpler ara ara görünmüyordu. Kural: değişmeyen satırın öğeleri yerinde kalır, can değişince yalnız "bos" sınıfı değişir.
// Çalıştırma: node test/kalp2.test.mjs   (Playwright + Chromium; ağ ve Firebase gerekmez)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg' };
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;

const sonuclar = [];
function sina(ad, fn) {
  try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); }
}

const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
const hatalar = [];
try {
  const p = await b.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 1 });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof gorsel === 'function' && !!gorsel('kalp'), null, { timeout: 20000 });
  const o = await p.evaluate(() => {
    save.playerName = 'Kiki'; online.mode = 'host'; online.uid = 'ben';
    game.player = game.player || {}; Object.assign(game.player, { hp: 3, maxHp: 3, dead: false });
    online.remotePlayers = { u2: { name: 'A<b>&', hp: 3, maxHp: 3 }, u3: { name: 'Can', hp: 3, maxHp: 3 } };
    const el = document.getElementById('takim'); let z = performance.now() + 1e6;
    const ciz = () => takimCiz(z += 1000), img = () => [...el.querySelectorAll('img')], ayni = (a, c) => a.length === c.length && a.every((x, i) => x === c[i]);
    const say = (i) => [el.children[i].querySelectorAll('img:not(.bos)').length, el.children[i].querySelectorAll('img.bos').length, el.children[i].querySelector('span').getAttribute('aria-label')];
    const s = {}; ciz(); const ilk = img(); s.ilkSay = ilk.length;
    let degisim = 0; const g = new MutationObserver((l) => { degisim += l.length; }); g.observe(el, { childList: true, subtree: true, attributes: true, characterData: true });
    for (let i = 0; i < 10; i++) ciz(); degisim += g.takeRecords().length; g.disconnect(); s.bosaDegisim = degisim;
    online.remotePlayers.u2.hp = 1; ciz(); s.canAzaldi = say(1); s.canAyni = ayni(ilk, img());
    online.remotePlayers.u2.hp = 3; ciz(); s.canDoldu = say(1);
    online.remotePlayers.u2.name = 'X<i>&y'; ciz(); s.ad = el.children[1].querySelector('bdi').textContent; s.enjekte = el.querySelectorAll('i, b').length; s.adAyni = ayni(ilk, img());
    online.remotePlayers.u2.dead = true; ciz(); s.olu = [el.children[1].className, el.children[1].textContent.includes('👻'), el.children[1].querySelectorAll('img').length];
    online.remotePlayers.u2.dead = false; ciz(); s.dirildi = [el.children[1].className, ...say(1)];
    online.remotePlayers.u2.maxHp = 5; online.remotePlayers.u2.hp = 4; ciz(); s.canUst = say(1);
    delete online.remotePlayers.u2; ciz(); s.ayrildi = [el.children.length, el.children[1].querySelector('bdi').textContent, ...say(1)];
    online.mode = null; ciz(); s.kapandi = el.children.length; online.mode = 'host'; ciz(); s.yeniden = [el.children.length, ...say(0)];
    return s;
  });
  sina('değişiklik yokken listeye hiç dokunulmaz', () => { assert.equal(o.ilkSay, 9); assert.equal(o.bosaDegisim, 0); });
  sina('can değişince aynı resimler kalır, yalnız sönük olanlar değişir', () => { assert.deepEqual(o.canAzaldi, [1, 2, '1/3']); assert.equal(o.canAyni, true); assert.deepEqual(o.canDoldu, [3, 0, '3/3']); });
  sina('ad değişince resimler kalır, ad düz yazı olarak basılır', () => { assert.equal(o.ad, 'X<i>&y'); assert.equal(o.enjekte, 0); assert.equal(o.adAyni, true); });
  sina('ölen 👻 olur, dirilince kalpler döner', () => { assert.deepEqual(o.olu, ['takim-oyuncu olu', true, 0]); assert.deepEqual(o.dirildi, ['takim-oyuncu', 3, 0, '3/3']); });
  sina('en çok can değişince kalp sayısı uyar', () => assert.deepEqual(o.canUst, [4, 1, '4/5']));
  sina('oyuncu ayrılınca satırı gider, mod kapanınca liste boşalır, yeniden kurulur', () => { assert.deepEqual(o.ayrildi, [2, 'Can', 3, 0, '3/3']); assert.equal(o.kapandi, 0); assert.deepEqual(o.yeniden, [2, 3, 0, '3/3']); });
  sina('sayfa hatası yok', () => assert.deepEqual(hatalar, []));
} finally { await b.close(); sunucu.close(); }
console.log(sonuclar.join('\n'));
if (sonuclar.some((s) => s.startsWith('✗'))) process.exit(1);
