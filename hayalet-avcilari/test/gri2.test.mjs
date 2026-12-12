// Hayalet Avcıları GRI2: Geri her zaman görünür — ekranlar menüdeki gerçek açılış işlevleriyle (openCharacters …) açılır, içerik dolu ve
// kaydırılmışken düğme sol üstte; lobide "Odadan Ayrıl" sol üstte; pencerelerde çıkış pencerenin altına yapışık;
// eski WebView için fiziksel left kuralı ve :has() yedeği (gri-ust sınıfı). GRI3: oyundaki marketin "▶ Oyuna dön" düğmesi de sol üstte
// (kullanıcı: "eğer yapmadıysan oyundaki market binası da aynı şekilde").
// Kullanıcı (7 Aralık 2026): "geri tuşu her zaman görünür olsun karakterlerde de görünmüyor şu anda hep Aşağıda kalıyor bütün sayfalarda düzeltelim".
// Çalıştırma: node test/gri2.test.mjs   (Playwright + Chromium; PLAYWRIGHT_MODULE, CHROMIUM)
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

const css = fs.readFileSync(path.join(WWW, 'style.css'), 'utf8');
const blok = css.slice(css.indexOf('/* GRI1/GRI2'), css.indexOf('/* Hesap ekranının panel açılış'));
sina('fiziksel left kuralı var (mantıksal konum desteklemeyen WebView)', /left: calc\(10px \+ var\(--sol\)\)/.test(blok) && !/inset-inline-start/.test(blok));
const olc = (p) => p.evaluate(() => {
  const sc = [...document.querySelectorAll('.screen.active')].pop();
  const g = sc.querySelector('.menu-content > .btn-geri[data-ui-simge="ui-geri"], .welcome-content > .btn-geri[data-ui-simge="ui-geri"], #screen-lobby .menu-content > .btn-geri');
  if (!g) return { ekran: sc.id, yok: true };
  const m = g.parentElement; m.scrollTop = 99999;
  const r = g.getBoundingClientRect();
  const ust = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
  return { ekran: sc.id, top: Math.round(r.top), left: Math.round(r.left), gorunur: r.width > 40 && r.height > 30, tiklanir: !!ust && (ust === g || g.contains(ust)), sinif: m.classList.contains('gri-ust') || sc.id === 'screen-lobby' };
});
try {
  const p = await sayfa('tr', 390, 640);
  await p.evaluate(() => { save.para = 99999; save.zumrut = 999; });
  for (const f of ['openCharacters', 'openShop', 'openLeaderboard', 'openAccount', 'openFriends', 'openDunyaTuru', 'openOnline', 'openName']) {
    await p.evaluate(() => goToMenu()); await p.waitForTimeout(250);
    await p.evaluate((f) => window[f](), f); await p.waitForTimeout(500);
    const o = await olc(p);
    sina(`${f}: Geri sol üstte, görünür, tıklanır (kaydırılmışken)`, !o.yok && o.top < 40 && o.left < 40 && o.gorunur && o.tiklanir && o.sinif, JSON.stringify(o));
  }
  await p.evaluate(() => { goToMenu(); openCharacters(); });
  await p.waitForTimeout(400);
  const kartSayisi = await p.evaluate(() => document.querySelectorAll('#character-list > *').length);
  sina('karakter ekranı dolu iken de', kartSayisi > 0, String(kartSayisi));
  await p.click('#screen-characters .menu-content > .btn-geri');
  sina('karakterlerde Geri ana menüye döndürür', await p.evaluate(() => document.getElementById('screen-menu').classList.contains('active')));
  // Lobi: Odadan Ayrıl sol üstte
  await p.evaluate(() => showScreen('screen-lobby')); await p.waitForTimeout(300);
  const l = await olc(p);
  sina('lobide "Odadan Ayrıl" sol üstte', l.top < 40 && l.left < 40 && l.tiklanir, JSON.stringify(l));
  // Pencere: davet listesi uzunken Geri görünür (altta yapışık)
  await p.evaluate(() => { showScreen('screen-menu'); const d = document.getElementById('screen-davet'); d.classList.add('active'); const li = document.getElementById('davet-liste'); li.innerHTML = Array.from({ length: 40 }, (_, i) => `<div style="height:44px">Arkadaş ${i}</div>`).join(''); });
  const m = await p.evaluate(() => { const g = document.querySelector('#screen-davet .btn-geri'); const r = g.getBoundingClientRect(); const ust = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { bottom: Math.round(r.bottom), boy: innerHeight, tiklanir: !!ust && (ust === g || g.contains(ust)) }; });
  sina('uzun davet penceresinde Geri ekranda ve tıklanır', m.bottom <= m.boy && m.tiklanir, JSON.stringify(m));
  await p.evaluate(() => document.getElementById('screen-davet').classList.remove('active'));
  // GRI3: oyundaki market — "▶ Oyuna dön" sol üstte, kaydırılmışken de; tıklayınca oyuna döner
  await p.evaluate(() => { startGame({}); nextLevel(); nextLevel(); game.player.x = game.ev.kapi.x; game.player.y = game.ev.kapi.y; sandikGuncelle(0.3); sandikGuncelle(0.3); });
  await p.waitForTimeout(400);
  const mk = await p.evaluate(() => { const e = document.getElementById('screen-shop'); const m = e.querySelector('.menu-content'); m.scrollTop = 99999; const d = e.querySelector('.market-don'); const r = d.getBoundingClientRect(); const ust = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { acik: marketAcikMi(), top: Math.round(r.top), left: Math.round(r.left), tiklanir: !!ust && (ust === d || d.contains(ust)) }; });
  sina('marketteki "Oyuna dön" sol üstte ve tıklanır', mk.acik && mk.top < 40 && mk.left < 40 && mk.tiklanir, JSON.stringify(mk));
  await p.click('#screen-shop .market-don');
  sina('"Oyuna dön" marketi kapatır', await p.evaluate(() => !marketAcikMi() && !game.paused));
  await p.close();
  sina('sayfa hatası yok', hatalar.length === 0, hatalar.join(' | '));
} finally { await b.close(); sunucu.close(); }
console.log(sonuclar.join('\n'));
const k = sonuclar.filter((s) => s.startsWith('✗')).length;
console.log(k ? `\n${k} başarısız` : `\n${sonuclar.length}/${sonuclar.length} geçti`);
process.exit(k ? 1 : 0);
