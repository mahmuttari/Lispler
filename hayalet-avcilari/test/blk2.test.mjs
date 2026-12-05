// Hayalet Avcıları: BLK2 — derede sıçrayan balıklar çeşitli (6 tür) ve küçük (kodla sıçrar).
// Kullanıcı (29 Kasım 2026): "balıkları çeşitlendirelim neden aynı balık zıplasın ayrıca balıklar küçük olsun aşırı büyük olmuş".
// Kural: her sıçrama tohumlu bir tür seçer (balik-tur-1..6), art arda aynı tür olmaz; balık tek resimle çizilir ve uzun kenarı en çok
// 36 px'tir (avcı ~68 px); "az hareket"te balık yok; tür resmi yoksa eski an-balik karelerinden küçültülmüş yedek çizilir.
// Çalıştırma: node test/blk2.test.mjs   (Playwright + Chromium; ağ ve Firebase gerekmez)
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
const sayfa = async (azHareket) => {
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  if (azHareket) await p.emulateMedia({ reducedMotion: 'reduce' });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(() => {
    localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => ['balik-tur-1', 'balik-tur-6', 'an-balik-1', 'an-balik-6'].every((k) => typeof gorsel === 'function' && gorsel(k)), null, { timeout: 30000 });
  await p.evaluate(() => {
    window.__kur = (ulke = null) => {
      if (game.running) endGame(false);
      online.mode = null;
      startGame(ulke ? { tur: true, ulke: ulkeKodla(ulke).sira } : undefined);
      game.paused = true; game.player.invuln = 1e9;
      game.ghosts = []; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9;
      return game;
    };
    // Dere başında sn saniye boyunca dereyi çizer. Toplar: çizim kutuları (tür resmi / eski kare), doğan balıkların (bölge, tür) dizisi
    // (bas'a göre tekil, doğuş sırasıyla), yaşayan balık sayısı. yedek = true: tür resimleri geçici olarak yok sayılır.
    window.__balik = (ulke, sn, yedek = false) => new Promise((coz) => {
      __kur(ulke);
      const z = game._yolculukDuzen.zones[0], eg = z._gecitEgri;
      const y0 = (z._gecitDusmeler && z._gecitDusmeler[0] ? z._gecitDusmeler[0].y : game.worldH / 2) + 260;
      game.W = 600; game.H = 900; game.camera = { x: eg.merkez - 300, y: Math.max(0, y0 - 450) };
      const gizli = {};
      if (yedek) for (let n = 1; n <= 6; n++) { gizli[n] = GORSEL[`balik-tur-${n}`]; delete GORSEL[`balik-tur-${n}`]; }
      const cv = document.createElement('canvas'); cv.width = 600; cv.height = 900; const x = cv.getContext('2d');
      const ad = x.drawImage.bind(x); const tur = [], eski = [], gorulen = new Set(), dizi = []; let enCok = 0;
      x.drawImage = (im, ...a) => {
        if (im && im.src) {
          const boy = a.length >= 4 ? [a[a.length - 2], a[a.length - 1]] : [im.width, im.height];
          if (/balik-tur-\d/.test(im.src)) tur.push(boy);
          else if (/an-balik-\d/.test(im.src)) eski.push(boy);
        }
        return ad(im, ...a);
      };
      const bas = performance.now();
      const dongu = () => {
        yolculukGecitCiz(x);
        enCok = Math.max(enCok, (game.baliklar || []).length);
        for (const bl of game.baliklar || []) {
          const k = `${bl.z}|${bl.bas}`;
          if (!gorulen.has(k)) { gorulen.add(k); dizi.push([bl.z, bl.tur]); }
        }
        if (performance.now() - bas < sn * 1000) setTimeout(dongu, 50);
        else { for (const n in gizli) GORSEL[`balik-tur-${n}`] = gizli[n]; coz({ tur, eski, dizi, enCok }); }
      };
      dongu();
    });
  });
  return p;
};

try {
  const p = await sayfa(false);
  const A = await p.evaluate(() => __balik('JP', 32));
  const turler = [...new Set(A.dizi.map((d) => d[1]))];
  sina(`bir bölümde en az 4 farklı tür sıçrar (${A.dizi.length} sıçrama; türler: ${turler.map((t) => t + 1).sort().join(',')})`, () => { assert.ok(turler.length >= 4, `${turler.length} tür`); });
  sina('türler 1-6 aralığında', () => { for (const [, t] of A.dizi) assert.ok(Number.isInteger(t) && t >= 0 && t < 6, String(t)); });
  sina('art arda aynı tür yok (bölge başına)', () => {
    const son = {};
    for (const [z, t] of A.dizi) { assert.notEqual(son[z], t, `bölge ${z}: ${t + 1} art arda`); son[z] = t; }
  });
  const buyuk = Math.max(0, ...A.tur.map((q) => Math.max(q[0], q[1])));
  sina(`tür resmi çizilir ve uzun kenar ≤ 36 px (en büyük ${buyuk.toFixed(1)} px, ${A.tur.length} çizim)`, () => { assert.ok(A.tur.length >= 6, String(A.tur.length)); assert.ok(buyuk <= 36, String(buyuk)); assert.ok(buyuk >= 20, 'balık fazla küçük: ' + buyuk); });
  sina('tür resmi varken eski kare dizisi çizilmez', () => { assert.equal(A.eski.length, 0); });
  sina(`aynı anda en çok 2 balık (${A.enCok})`, () => { assert.ok(A.enCok >= 1 && A.enCok <= 2, String(A.enCok)); });
  // belirlenim: aynı harita yeniden kurulunca bölgenin n. sıçramasının türü aynı (zamanlamaya bağlı değil)
  const B = await p.evaluate(() => __balik('JP', 14));
  sina('tür dizisi belirlenimli (yeniden kurulumda aynı sıra)', () => {
    const ilk = (d) => { const s = {}; for (const [z, t] of d) (s[z] = s[z] || []).push(t); return s; };
    const a = ilk(A.dizi), c = ilk(B.dizi); let sinanan = 0;
    for (const z in c) { const n = Math.min(a[z] ? a[z].length : 0, c[z].length); assert.deepEqual(c[z].slice(0, n), a[z].slice(0, n), `bölge ${z}`); sinanan += n; }
    assert.ok(sinanan >= 2, `karşılaştırılan sıçrama ${sinanan}`);
  });
  const Y = await p.evaluate(() => __balik('JP', 12, true));
  const yb = Math.max(0, ...Y.eski.map((q) => Math.max(q[0], q[1])));
  sina(`tür resmi yokken eski kare yedeği küçültülmüş çizilir (${Y.eski.length} kare, en büyük ${yb.toFixed(1)} px)`, () => { assert.ok(Y.eski.length >= 6, String(Y.eski.length)); assert.equal(Y.tur.length, 0); assert.ok(yb <= 45, String(yb)); });
  await p.evaluate(() => endGame(false));
  await p.close();

  const p2 = await sayfa(true);
  const Z = await p2.evaluate(() => __balik('JP', 8));
  sina(`"az hareket" tercihinde balık yok (${Z.tur.length + Z.eski.length} çizim)`, () => { assert.equal(Z.tur.length + Z.eski.length, 0); assert.equal(Z.dizi.length, 0); });
  await p2.evaluate(() => endGame(false));
  await p2.close();
  sina('sayfa hatası yok', () => { assert.deepEqual(hatalar, []); });
} catch (e) {
  sonuclar.push(`✗ test kurulumu: ${e.message.split('\n')[0]}`);
} finally {
  await b.close(); sunucu.close();
}
console.log(sonuclar.join('\n'));
const kotu = sonuclar.filter((s) => s.startsWith('✗')).length;
console.log(`\n${sonuclar.length - kotu}/${sonuclar.length} geçti`);
process.exit(kotu ? 1 : 0);
