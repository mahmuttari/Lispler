// Hayalet Avcıları MNH1: ana menünün dört hayaleti. Sekiz ekran boyunda (kısa tarayıcı pencereleri dahil): hayaletler, yarasa, avcının
// kaidesi/lambası, sayaçlar, isim ve düğmeler birbirine binmez, sahnenin dışına taşmaz; pozlar öyküye göre değişir; oyun açılınca durur;
// saklanan hayalet dokununca siner ve geri gelir; az harekette sabit durur.
// Çalıştırma: node test/mnh1.test.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WWW = process.env.WWW || path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const { chromium } = await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs').href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4' };
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;
const sonuclar = [], hatalar = [];
function sina(ad, fn) { try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); } }
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
async function ac(dil, en, boy, ek = {}) {
  const p = await b.newPage({ viewport: { width: en, height: boy }, hasTouch: true, ...ek });
  p.on('pageerror', (e) => hatalar.push(`${dil} ${en}×${boy}: ${e.message}`));
  await p.addInitScript((d) => {
    localStorage.setItem('hayaletAvcilariDil', d); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  }, dil);
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function');
  await p.evaluate(() => { localStorage.setItem(VERSION_KEY, APP_VERSION); save.playerName = 'MAhoooo'; save.para = 182121; save.elmas = 2859; save.zumrut = 2150; save.kupa = 11; goToMenu(); });
  await p.waitForFunction(() => [...document.querySelectorAll('.mh-poz')].length === 24 && [...document.querySelectorAll('.mh-poz')].every((i) => i.complete && i.naturalWidth > 0));
  await p.waitForTimeout(400);
  return p;
}
// Yarasanın bütün turu ve süzülme animasyonu ileri sarılarak ölçülür (18 sn beklenmez)
function olc() {
  const k = (ad, e) => { const r = e.getBoundingClientRect(); return { ad, x: r.left, y: r.top, r: r.right, b: r.bottom }; };
  const gor = (e) => e && e.getBoundingClientRect().width > 0 && getComputedStyle(e).visibility !== 'hidden';
  const sah = document.querySelector('.hunter-sahne').getBoundingClientRect(), kesis = [], disari = [], yarasa = document.getElementById('dekor-yarasa');
  const hay = [...document.querySelectorAll('.dekor-hayalet, #dekor-bakan')].filter(gor), orta = sah.left + sah.width / 2;
  const sabit = [k('kaide', document.getElementById('hunter-kaide')), { ad: 'lamba', x: orta - sah.height * 0.14, r: orta + sah.height * 0.14, y: sah.top, b: sah.top + sah.height * 0.25 },
    ...[...document.querySelectorAll('#screen-menu .resource, #screen-menu .player-tag, #screen-menu .character-name, #screen-menu .character-stats, #screen-menu .btn')].filter(gor).map((e) => k(e.className, e))];
  const uc = yarasa.getAnimations().find((a) => a.animationName === 'mhYarasa'); if (uc) uc.pause();
  for (let t = 0; t < 18000; t += 300) {
    if (uc) uc.currentTime = t;
    const hareketli = hay.map((e) => k(e.id || e.className, e));
    if (gor(yarasa) && +getComputedStyle(yarasa).opacity > 0.05) hareketli.push(k('yarasa', yarasa));
    hareketli.forEach((a, i) => {
      if (a.x < sah.left - 0.5 || a.r > sah.right + 0.5 || a.y < sah.top - 0.5 || a.b > sah.bottom + 0.5) disari.push(`${a.ad} t=${t}`);
      for (const c of [...hareketli.slice(i + 1), ...sabit]) if (a.x < c.r - 0.5 && c.x < a.r - 0.5 && a.y < c.b - 0.5 && c.y < a.b - 0.5) kesis.push(`${a.ad} × ${c.ad} t=${t}`);
    });
  }
  if (uc) uc.play();
  const yol = k('kayan-yol', document.getElementById('kayan-yol')); // yıldız yalnız bu aralıkta çizilir
  for (const a of hay.map((e) => k(e.id || e.className, e))) if (a.x < yol.r && yol.x < a.r) kesis.push(`${a.ad} × yıldız yolu`);
  return { hay: hay.length, boy: Math.round(hay[0].getBoundingClientRect().width), H: Math.round(sah.height), kesis: [...new Set(kesis)], disari, yarasa: gor(yarasa) };
}
try {
  const EKRAN = [['tr', 412, 780], ['tr', 360, 640], ['tr', 412, 690], ['tr', 390, 664], ['tr', 360, 560], ['ar', 340, 740], ['en', 844, 390], ['tr', 1280, 800]];
  for (let i = 0; i < EKRAN.length; i += 2) await Promise.all(EKRAN.slice(i, i + 2).map(async ([dil, en, boy]) => {
    const p = await ac(dil, en, boy), o = await p.evaluate(olc), et = `${dil} ${en}×${boy}, sahne ${o.H}, ${o.hay} hayalet ${o.boy} px, yarasa ${o.yarasa ? 'var' : 'yok'}`;
    sina(`hiçbir süs üst üste binmez (${et})`, () => assert.deepEqual(o.kesis, []));
    sina(`süsler sahnede kalır, kesilmez (${et})`, () => { assert.deepEqual(o.disari, []); assert.ok(o.hay >= 2 && o.boy >= 44); });
    await p.close();
  }));
  const p = await ac('tr', 412, 780);
  const gorulen = await p.evaluate(async () => {
    const s = { ceee: new Set(), fener: new Set(), uyku: new Set(), bakan: new Set() };
    for (let i = 0; i < 100; i++) { for (const h of _menuHayalet.liste) s[h.ad].add(h.poz); await new Promise((r) => setTimeout(r, 200)); }
    return Object.fromEntries(Object.entries(s).map(([k, v]) => [k, v.size]));
  });
  sina('20 saniyede her hayalet en az 5 ayrı poz oynar', () => { for (const [k, n] of Object.entries(gorulen)) assert.ok(n >= 5, `${k} ${n}`); });
  const dok = await p.evaluate(async () => {
    const e = document.getElementById('dekor-bakan'), h = _menuHayalet.liste[3], bek = (ms) => new Promise((r) => setTimeout(r, ms));
    e.click(); const a = h.poz; await bek(1000); const c = h.poz; await bek(9500); return { a, c, gizli: e.classList.contains('gizli'), donus: !h.bekle && !!h.saat };
  });
  sina('saklanan hayalet dokununca ürker (6), siner (1), sonra oyuna döner', () => assert.deepEqual(dok, { a: 6, c: 1, gizli: false, donus: true }));
  const dur = await p.evaluate(async () => {
    startGame(); await new Promise((r) => setTimeout(r, 300));
    const saat = _menuHayalet.liste.map((h) => h.saat); quitToMenu(); await new Promise((r) => setTimeout(r, 100));
    return { saat, donus: _menuHayalet.liste.every((h) => h.saat) };
  });
  sina('oyun açılınca zamanlayıcılar durur, menüde sürer', () => { assert.deepEqual(dur.saat, [0, 0, 0, 0]); assert.equal(dur.donus, true); });
  await p.close();
  const q = await ac('tr', 390, 844, { reducedMotion: 'reduce' });
  const az = await q.evaluate(() => _menuHayalet.liste.map((h) => h.saat));
  sina('az hareket tercihinde hayaletler sakin durur', () => assert.deepEqual(az, [0, 0, 0, 0]));
  sina('sayfa hatası yok', () => assert.deepEqual(hatalar, []));
} catch (e) { sonuclar.push(`✗ akış yarıda kaldı: ${e.message.split('\n')[0]}`); } finally { await b.close(); sunucu.close(); }
sonuclar.forEach((s) => console.log(s));
if (sonuclar.some((s) => s.startsWith('✗'))) process.exitCode = 1;
