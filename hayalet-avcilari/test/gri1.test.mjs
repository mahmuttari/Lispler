// Hayalet Avcıları GRI1: ekranlardaki "⬅ Geri" düğmesi sol üstte sabit (sağdan sola dillerde sağ üstte); kaydırmadan görünür,
// başlıkla çakışmaz, tıklanabilir. ⏸ menüsündeki ikincil düğmeler yerinde kalır.
// Kullanıcı (7 Aralık 2026): "geri tuşu altta kalıyor ekranlarda girdiğin yerden çıkamıyorsun sol üste koy".
// Çalıştırma: node test/gri1.test.mjs   (Playwright + Chromium; PLAYWRIGHT_MODULE, CHROMIUM)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.m4a': 'audio/mp4' };
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;
const sonuclar = [];
const sina = (ad, ok, ek = '') => sonuclar.push(ok ? `✓ ${ad}` : `✗ ${ad} ${ek}`);

const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
const hatalar = [];
async function sayfa(dil, en, boy) {
  const p = await b.newPage({ viewport: { width: en, height: boy }, hasTouch: true });
  p.on('pageerror', (e) => hatalar.push(`${dil}: ${e.message}`));
  await p.addInitScript((d) => { localStorage.setItem('hayaletAvcilariDil', d); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); }, dil);
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof showScreen === 'function');
  await p.evaluate(() => { localStorage.setItem(VERSION_KEY, APP_VERSION); save.playerName = save.playerName || 'Deniz'; goToMenu(); });
  return p;
}
const olc = (p, id) => p.evaluate((id) => {
  showScreen(id);
  const e = document.getElementById(id);
  const g = e.querySelector('.menu-content > .btn-geri[data-ui-simge="ui-geri"], .welcome-content > .btn-geri[data-ui-simge="ui-geri"]');
  if (!g || getComputedStyle(g).display === 'none') return null;
  const r = g.getBoundingClientRect();
  const ust = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
  const baslik = e.querySelector('.menu-content h1, .menu-content h2, .welcome-content h1, .welcome-content h2');
  const br = baslik && baslik.offsetParent ? baslik.getBoundingClientRect() : null;
  const cakisir = br ? !(br.top >= r.bottom || br.bottom <= r.top || br.left >= r.right || br.right <= r.left) : false;
  return { top: r.top, left: r.left, right: r.right, bottom: r.bottom, en: innerWidth, boy: innerHeight, tiklanir: !!ust && (ust === g || g.contains(ust)), cakisir, pos: getComputedStyle(g).position };
}, id);

try {
  const p = await sayfa('tr', 390, 700);
  const ekranlar = await p.evaluate(() => [...document.querySelectorAll('.screen')].filter((s) => s.querySelector('.menu-content > .btn-geri[data-ui-simge="ui-geri"], .welcome-content > .btn-geri[data-ui-simge="ui-geri"]')).map((s) => s.id));
  sina('Geri düğmeli en az 8 ekran var', ekranlar.length >= 8, ekranlar.join(','));
  for (const id of ekranlar) {
    const o = await olc(p, id);
    if (!o) { sina(`${id}: düğme gizli (atlandı)`, true); continue; }
    sina(`${id}: sol üstte sabit`, o.pos === 'fixed' && o.top < 40 && o.left < 40, JSON.stringify(o));
    sina(`${id}: tıklanabilir ve başlıkla çakışmaz`, o.tiklanir && !o.cakisir, JSON.stringify(o));
  }
  // Uzun ekran (şampiyonlar) kaydırılsa da düğme yerinde
  await p.evaluate(() => showScreen('screen-leaderboard'));
  const kay = await p.evaluate(() => { const m = document.querySelector('#screen-leaderboard .menu-content'); m.scrollTop = 99999; return document.querySelector('#screen-leaderboard .menu-content > .btn-geri').getBoundingClientRect().top; });
  sina('kaydırınca da üstte kalır', kay < 40, String(kay));
  // Tıklayınca menüye döner
  await p.evaluate(() => showScreen('screen-characters'));
  await p.click('#screen-characters .menu-content > .btn-geri');
  sina('Geri tıklanınca ana menüye döner', await p.evaluate(() => document.getElementById('screen-menu').classList.contains('active')));
  // ⏸ menüsündeki ikincil düğmeler sabitlenmez
  const dur = await p.evaluate(() => [...document.querySelectorAll('#screen-pause .btn-geri')].map((d) => getComputedStyle(d).position));
  sina('⏸ menüsü düğmeleri yerinde', dur.length > 0 && dur.every((x) => x !== 'fixed'), dur.join(','));
  await p.close();
  // Sağdan sola: sağ üst
  const a = await sayfa('ar', 390, 700);
  const o = await olc(a, 'screen-characters');
  sina('sağdan sola dilde sağ üstte', o && o.top < 40 && o.en - o.right < 40, JSON.stringify(o));
  await a.close();
  // Yatay telefon
  const y = await sayfa('tr', 800, 360);
  const oy = await olc(y, 'screen-shop');
  sina('yatay telefonda sol üstte, tıklanabilir', oy && oy.top < 40 && oy.left < 40 && oy.tiklanir, JSON.stringify(oy));
  await y.close();
  sina('sayfa hatası yok', hatalar.length === 0, hatalar.join(' | '));
} finally { await b.close(); sunucu.close(); }
console.log(sonuclar.join('\n'));
const k = sonuclar.filter((s) => s.startsWith('✗')).length;
console.log(k ? `\n${k} başarısız` : `\n${sonuclar.length}/${sonuclar.length} geçti`);
process.exit(k ? 1 : 0);
