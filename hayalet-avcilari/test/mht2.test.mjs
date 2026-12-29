// Hayalet Avcıları MHT2: çevrimiçi odada oyuncular ülke haritasında birbirini görür (küçük ve büyük harita).
// Firebase emülatöründe iki telefon boyu sayfa: kurucu Dünya Turu odası kurar, konuk kodla katılır.
// cd firebase && firebase emulators:exec --only database,auth --project demo-hayalet-avcilari "node ../test/mht2.test.mjs"
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), WWW = process.env.WWW || path.join(KOK, 'www'), EK = process.env.EK, FB = process.env.FB || path.join(KOK, 'firebase');
const { chromium } = await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs').href);
const DB = process.env.FIREBASE_DATABASE_EMULATOR_HOST || '127.0.0.1:9000', AUTH = process.env.FIREBASE_AUTH_EMULATOR_HOST || '127.0.0.1:9099', NS = 'hayalet-avcilari-default-rtdb', SDK = path.join(FB, 'node_modules', 'firebase');
const kr = await fetch(`http://${DB}/.settings/rules.json?ns=${NS}`, { method: 'PUT', headers: { Authorization: 'Bearer owner' }, body: fs.readFileSync(process.env.KURAL || path.join(FB, 'database.rules.json'), 'utf8') });
if (kr.status !== 200) throw new Error('kural yüklenemedi ' + await kr.text());
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.m4a': 'audio/mp4' };
const sr = http.createServer((q, r) => {
  const ad = decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html', f = [EK, WWW].filter(Boolean).map((k) => path.join(k, ad)).find((y) => fs.existsSync(y) && fs.statSync(y).isFile());
  if (!f || ad.includes('..')) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}); await new Promise((r) => sr.listen(0, '127.0.0.1', r));
const [dh, dp] = DB.split(':'), EMU = `;(function(){var o=firebase.initializeApp;firebase.initializeApp=function(c,n){var a=o.call(this,c,n);a.database().useEmulator(${JSON.stringify(dh)},${+dp});a.auth().useEmulator(${JSON.stringify('http://' + AUTH)},{disableWarnings:true});return a;};})();`;
const b = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--disable-renderer-backgrounding', '--disable-background-timer-throttling', '--disable-backgrounding-occluded-windows', '--mute-audio'] });
let kotu = 0; const S = (ad, ok, ek = '') => { if (!ok) kotu++; console.log(ok ? '✓' : '✗', ad, ek); };
const ac = async (ad) => {
  const c = await b.newContext({ viewport: { width: 384, height: 670 }, deviceScaleFactor: process.env.CEKIM ? 2 : 1, hasTouch: true }), p = await c.newPage(); p.hata = []; p.on('pageerror', (e) => p.hata.push(e.message));
  await p.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => { const m = r.request().url().match(/firebasejs\/[^/]+\/(firebase-[a-z-]+\.js)/); if (!m) return r.abort(); return r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(path.join(SDK, m[1]), 'utf8') + (m[1] === 'firebase-app-compat.js' ? EMU : '') }); });
  await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); });
  await p.goto(`http://127.0.0.1:${sr.address().port}/index.html?sunucu=0&htp=0`, { waitUntil: 'load', timeout: 60000 });
  await p.evaluate((ad) => { save.playerName = ad; save.dunyaTuru = { acik: 51, damgalar: {}, bitti: false }; save.hikayeGoruldu = true; persistSave(); try { localStorage.setItem(VERSION_KEY, APP_VERSION); } catch (_) { /* yok */ } setInterval(() => { if (game.player && !game.player.dead) { game.player.invuln = 2; game.player.hp = 3; } }, 100); }, ad);
  return p;
};
const oku = (p, sec) => p.evaluate((sec) => { const k = document.querySelector(sec), r = k.getBoundingClientRect(); return [...k.querySelectorAll('.uh-ark')].map((e) => { const q = e.getBoundingClientRect(), a = e.firstChild, aq = a.getBoundingClientRect(); return { x: (q.x + q.width / 2 - r.x - k.clientLeft) / k.clientWidth, y: (q.y + q.height / 2 - r.y - k.clientTop) / k.clientHeight, gor: getComputedStyle(e).display !== 'none', ad: a.textContent, adGor: getComputedStyle(a).display !== 'none', renk: e.style.background, op: e.style.opacity, icinde: aq.left >= r.left - 8 && aq.right <= r.right + 8 }; }); }, sec);
const yer = (p) => p.evaluate(() => ({ x: game.player.x / game.worldW, y: game.player.y / game.worldH }));
const yakin = (a, c) => a && Math.abs(a.x - c.x) < 0.02 && Math.abs(a.y - c.y) < 0.03, B = '#uh-perde > div', K = '#uh-harita';
try {
  const A = await ac('Kurucu'), C = await ac('<b>Ali</b>');
  const oda = await A.evaluate(async () => { let n = 1; while (n < 60 && ulkeSirada(n).kod !== 'TR') n++; await openOnline(); openCreateRoom(); odaKipiSec('tur'); odaUlkesiSec(n); await submitCreateRoom(); return online.roomId; });
  await C.evaluate(async (k) => { await openOnline(); await openRoomList(); document.getElementById('room-code-input').value = k; kodlaKatil(); }, oda);
  await C.waitForFunction(() => online.cachedRoom && online.cachedRoom.players[online.uid], null, { timeout: 20000 }); await C.evaluate(() => toggleReady());
  await A.waitForFunction(() => document.getElementById('lobby-start-btn').style.display !== 'none', null, { timeout: 20000 }); await A.evaluate(() => startMpGame());
  for (const p of [A, C]) await p.waitForFunction((k) => game.running && document.querySelector(k) && document.querySelector(k + ' .uh-ark'), K, { timeout: 60000 });
  await A.waitForTimeout(5000);
  S('ikisi de öbürünü görüyor', (await oku(A, K)).length === 1 && (await oku(C, K)).length === 1);
  await C.evaluate(() => { const g = game._yolculukDuzen.zones[2].gate; game.player.x = g.x0 - 260; game.player.y = g.cy; }); await A.waitForTimeout(1500);
  let u = (await oku(A, K))[0], g = await yer(C); S('konuğun yeri kurucunun haritasında doğru', yakin(u, g), `${u.x.toFixed(3)},${u.y.toFixed(3)} gerçek ${g.x.toFixed(3)},${g.y.toFixed(3)}`);
  let v = (await oku(C, K))[0]; g = await yer(A); S('kurucunun yeri konuğun haritasında doğru', yakin(v, g), `${v.x.toFixed(3)} gerçek ${g.x.toFixed(3)}`);
  S('küçük boyda ad gizli', !u.adGor); if (process.env.CEKIM) await A.screenshot({ path: 'ark-1.png' });
  const k = await A.evaluate((k) => { const r = document.querySelector(k).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, K);
  await A.touchscreen.tap(...k); await A.waitForTimeout(700); u = (await oku(A, B))[0]; g = await yer(C);
  S('büyük haritada adıyla görünüyor, ad HTML sayılmıyor', u && u.gor && u.adGor && u.ad === '<b>Ali</b>'.slice(0, 10) && u.icinde && yakin(u, g), u && u.ad); if (process.env.CEKIM) await A.screenshot({ path: 'ark-2.png' });
  await C.evaluate(() => { game.player.y -= 200; }); await A.waitForTimeout(900); const u2 = (await oku(A, B))[0]; S('büyük harita açıkken nokta ilerliyor', u.y - u2.y > 0.02, `${u.y.toFixed(3)} → ${u2.y.toFixed(3)}`);
  await A.waitForTimeout(3600); await A.mouse.move(...k); for (let i = 0; i < 5; i++) await A.mouse.wheel(0, -200); await A.waitForTimeout(400);
  S('kutu büyütülünce ad görünüyor', (await oku(A, K))[0].adGor); if (process.env.CEKIM) await A.screenshot({ path: 'ark-3.png' });
  await A.evaluate(() => { window.oyuncuMagarada = () => true; }); await C.evaluate(() => { game.player.y += 60; }); await A.waitForTimeout(900); S('mağaradaki oyuncu soluk', (await oku(A, K))[0].op === '0.4');
  await C.evaluate(() => leaveRoom ? leaveRoom() : null).catch(() => {}); const gitti = await A.waitForFunction((k) => !document.querySelector(k + ' .uh-ark'), K, { timeout: 15000 }).then(() => 1, () => 0); S('odadan çıkan haritadan silindi', gitti);
  S('sayfa hatası yok', !A.hata.length && !C.hata.length, [...A.hata, ...C.hata].slice(0, 3).join(' | '));
} catch (e) { kotu++; console.log('✗ HATA', e.message.slice(0, 500)); } finally { await b.close(); sr.close(); }
process.exit(kotu ? 1 : 0);
