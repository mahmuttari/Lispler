// Hayalet Avcıları MEN5: ana menüde 🌍 Dünya Turu en üstte, OYNA ile aynı genişlikte; Şampiyonlar tam sıra.
// Ölçülenler: Dünya Turu OYNA'nın üstünde, genişlikleri eşit, istatistik/isim/sahne ile kesişmez, düğme sütunu kaymaz,
// odak sırası = görsel sıra, Dünya Turu düğmesi ≥ 40 px (MEN6: düğmeler ekran yüksekliğiyle küçülür), yatay taşma yok.
// Çalıştırma: node test/men5.test.mjs   (isteğe bağlı: MEN5_EKRAN=<klasör> ekran görüntüsü yazar)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4' };
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html?kasaba=0`; // KSB1: kasaba öncesi hap düğmeli düzen (?kasaba=0)
const EKRAN = process.env.MEN5_EKRAN;
const sonuclar = [];
function sina(ad, fn) { try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); } }
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
const hatalar = [];

function olc() {
  const k = (s) => { const e = document.querySelector(s); const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height }; };
  const sira = [...document.querySelectorAll('#screen-menu .menu-content button:not([hidden]):not([tabindex="-1"])')]
    .filter((e) => e.getBoundingClientRect().width > 0).sort((a, c) => (a.compareDocumentPosition(c) & 4 ? -1 : 1)).map((e) => (e.getAttribute('onclick') || '').replace(/\(.*$/, ''));
  const gorsel = [...document.querySelectorAll('#screen-menu .menu-content button')].filter((e) => e.getBoundingClientRect().width > 0 && e.tabIndex >= 0)
    .map((e) => ({ id: (e.getAttribute('onclick') || '').replace(/\(.*$/, ''), y: Math.round(e.getBoundingClientRect().top), x: Math.round(e.getBoundingClientRect().left) }));
  const m = document.querySelector('#screen-menu .menu-content'), sag = document.querySelector('#screen-menu .menu-sag');
  return {
    tur: k('#screen-menu .btn-tur'), oyna: { ...k('#screen-menu .btn-play'), w: document.querySelector('#screen-menu .btn-play').offsetWidth }, // OYNA nefes animasyonu ölçeklenir: düzen genişliği
    st: k('#character-stats'), ad: k('#character-name'), sahne: k('#screen-menu .hunter-sahne'),
    samp: k('#screen-menu .btn-genis'), kar: k('#screen-menu .menu-buttons > .btn'), online: k('#screen-menu .btn-online'),
    domSira: [...document.querySelectorAll('#screen-menu .menu-sag button')].map((e) => (e.getAttribute('onclick') || '').replace(/\(.*$/, '')),
    gorsel, kayma: m.scrollHeight - m.clientHeight, sagKayma: sag.scrollHeight - sag.clientHeight, tasma: document.documentElement.scrollWidth - innerWidth,
    rtl: getComputedStyle(document.documentElement).direction, ih: innerHeight,
  };
}
const kesisir = (a, c) => a.x < c.r - 0.5 && c.x < a.r - 0.5 && a.y < c.b - 0.5 && c.y < a.b - 0.5;

try {
  const boyutlar = [['tr', 390, 844, 'acik'], ['tr', 360, 640, 'acik'], ['ar', 340, 740, 'koyu'], ['tr', 844, 390, 'acik'], ['tr', 820, 1180, 'acik'], ['tr', 384, 711, 'acik'], ['tr', 384, 600, 'acik']];
  for (const [dil, en, boy] of boyutlar) {
    const p = await b.newPage({ viewport: { width: en, height: boy }, hasTouch: true });
    p.on('pageerror', (e) => hatalar.push(`${dil} ${en}×${boy}: ${e.message}`));
    await p.addInitScript((d) => {
      localStorage.setItem('hayaletAvcilariDil', d);
      localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
      localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
    }, dil);
    await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
    await p.goto(adres, { waitUntil: 'load' });
    await p.waitForFunction(() => typeof startGame === 'function');
    await p.evaluate(() => { localStorage.setItem(VERSION_KEY, APP_VERSION); save.playerName = 'Mahmut'; save.para = 11806; goToMenu(); });
    await p.waitForTimeout(1500);
    const o = await p.evaluate(olc);
    const et = `${dil} ${en}×${boy}`;
    if (EKRAN) await p.screenshot({ path: path.join(EKRAN, `men5-${dil}-${en}x${boy}.png`) });
    const yatay = en > boy;
    sina(`Dünya Turu OYNA'nın hemen üstünde (${et})`, () => {
      assert.ok(o.tur.b <= o.oyna.y + 0.5, `tur alt ${o.tur.b}, oyna üst ${o.oyna.y}`);
      assert.ok(o.oyna.y - o.tur.b < 24, `aralık ${o.oyna.y - o.tur.b}`);
      assert.ok(o.tur.y < o.kar.y && o.tur.y < o.samp.y && o.tur.y < o.online.y);
    });
    sina(`Dünya Turu genişliği OYNA ile aynı (${et})`, () => {
      assert.ok(Math.abs(o.tur.w - o.oyna.w) <= 1, `${o.tur.w} / ${o.oyna.w}`);
      assert.ok(Math.abs(o.tur.x - o.oyna.x) <= o.oyna.w * 0.03, 'x'); // nefes ölçeği en çok ~%3
    });
    sina(`Dünya Turu ≥ 44 px; istatistik, isim ve sahneyle kesişmez (${et})`, () => {
      assert.ok(o.tur.h >= 43.5, String(o.tur.h));
      for (const [ad, c] of [['st', o.st], ['ad', o.ad], ['sahne', o.sahne]]) assert.ok(!kesisir(o.tur, c), `kesişiyor: ${ad} ${JSON.stringify(c)} tur ${JSON.stringify(o.tur)}`);
      assert.ok(o.st.w > 0 && o.st.h > 0);
    });
    sina(`Şampiyonlar tam sıra, Karakterler/Mağaza altında; boşluk yok (${et})`, () => {
      assert.ok(Math.abs(o.samp.w - o.oyna.w) <= 1 && o.samp.y >= o.kar.b - 0.5);
      assert.ok(!kesisir(o.online, o.samp), `Online Şampiyonlar'la kesişiyor ${JSON.stringify(o.online)}`);
      assert.ok(o.online.b <= o.ih, 'Online ekran dışında');
    });
    sina(`DOM sırası = görsel sıra: Dünya Turu, OYNA, Karakterler, Mağaza, Şampiyonlar, Online (${et})`, () => {
      assert.deepEqual(o.domSira.slice(0, 6), ['openDunyaTuru', 'startGameParcali', 'openCharacters', 'openShop', 'openLeaderboard', 'openOnline']);
      const ys = o.gorsel.map((g) => g.y); for (let i = 1; i < ys.length; i++) assert.ok(ys[i] >= ys[i - 1] - 1, `${o.gorsel[i].id}`);
    });
    sina(`kayma ve yatay taşma yok (${et})`, () => {
      assert.equal(o.tasma, 0); assert.ok(o.kayma <= 1, `kayma ${o.kayma}`); assert.ok(o.sagKayma <= 1, `sütun kayması ${o.sagKayma}`);
    });
    if (dil === 'ar') sina('Arapça sağdan sola', () => { assert.equal(o.rtl, 'rtl'); });
    if (yatay) sina(`yatay: düğme sütunu sağda (${et})`, () => { assert.ok(o.tur.x > o.sahne.r - 2); });
    await p.close();
  }
  // OYNA varsayılan birincil eylem: ilk odak Dünya Turu değil, görsel sıra tab ile yürür
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function');
  await p.evaluate(() => { localStorage.setItem(VERSION_KEY, APP_VERSION); save.playerName = 'Mahmut'; goToMenu(); });
  await p.waitForTimeout(800);
  const tab = await p.evaluate(() => {
    const t = document.querySelector('#screen-menu .btn-tur'), o = document.querySelector('#screen-menu .btn-play');
    t.focus(); const a = document.activeElement === t; return { a, turTab: t.tabIndex, oynaTab: o.tabIndex, turAd: t.textContent.trim() };
  });
  sina('Dünya Turu ve OYNA klavyeyle odaklanır (tabIndex ≥ 0)', () => { assert.ok(tab.a && tab.turTab >= 0 && tab.oynaTab >= 0); });
  sina('etiket değişmedi: 🌍 Dünya Turu', () => { assert.match(tab.turAd, /Dünya Turu/); });
  await p.close();
  sina('sayfa hatası yok', () => assert.equal(hatalar.length, 0, hatalar.join('; ')));
} finally {
  await b.close(); sunucu.close();
}
console.log(sonuclar.join('\n'));
if (sonuclar.some((s) => s.startsWith('✗'))) process.exit(1);
