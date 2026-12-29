// Hayalet Avcıları DNZ1: denizlerde 3B yunus, köpek balığı, balina, fok; köpük, dalga ve sesler. Çevrimdışı.
// Çalıştırma: node test/dnz1.test.mjs   (Playwright + Chromium; WWW başka klasörü, EK üstüne binen klasörü gösterir)
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const { chromium } = await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs').href);
const WWW = process.env.WWW || path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www'), EK = process.env.EK;
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.m4a': 'audio/mp4', '.glb': 'model/gltf-binary' };
const sr = http.createServer((q, r) => {
  const ad = decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html', f = [EK, WWW].filter(Boolean).map((k) => path.join(k, ad)).find((y) => fs.existsSync(y) && fs.statSync(y).isFile());
  if (!f || ad.includes('..')) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
await new Promise((r) => sr.listen(0, '127.0.0.1', r)); const PORT = sr.address().port;
const b = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--use-gl=angle', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
let kotu = 0; const S = (ad, ok, ek = '') => { if (!ok) kotu++; console.log(ok ? '✓' : '✗', ad, ek); };
try {
  const ac = async (kod, ek = '', kes = null) => {
    const cx = await b.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }), p = await cx.newPage(); p.hata = []; p.eksik = [];
    p.on('pageerror', (e) => p.hata.push(e.message)); p.on('response', (r) => r.status() >= 400 && /dc-|dnz|deniz/.test(r.url()) && p.eksik.push(r.url()));
    await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); });
    await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort()); if (kes) await p.route(kes, (r) => r.abort());
    await p.goto(`http://127.0.0.1:${PORT}/index.html?sunucu=0${ek}`, { waitUntil: 'load', timeout: 90000 }); await p.waitForFunction(() => typeof startGame === 'function' && typeof ulkeKodla === 'function');
    await p.evaluate((k) => { online.mode = null; save.hikayeGoruldu = true; startGame({ tur: true, ulke: ulkeKodla(k).sira }); game.player.invuln = 1e9; }, kod);
    await p.waitForFunction(() => UlkeHarita.resimHazir, null, { timeout: 60000 }); p.kapat = () => cx.close(); return p;
  };
  const p = await ac('TR'); await p.waitForFunction(() => DenizCanlilari.hazir && DenizCanlilari.liste.length, null, { timeout: 60000 }).catch(() => {});
  const o = await p.evaluate(async () => { const D = DenizCanlilari, w = (ms) => new Promise((r) => setTimeout(r, ms)); try { audio.init && audio.init(); } catch (_) {} audio.enabled = true; const say = {}; for (const c of D.liste) say[c.k] = (say[c.k] || 0) + 1;
    let hedef = null; Object.defineProperty(game, 'camera', { configurable: true, get: () => ({ x: Math.max(0, hedef ? hedef.x - game.W / 2 : 0), y: Math.max(0, hedef ? hedef.y - game.H / 2 : 0) }), set() {} });
    const enAz = {}, ilk = D.liste.map((c) => [c.x, c.y]); for (const k of ['yunus', 'kopekbaligi', 'balina', 'fok']) { hedef = D.liste.find((c) => c.k === k && !c.lider); if (!hedef) continue; if (k === 'yunus') hedef.saat = 7 + hedef.f * 5 - 0.5; if (k === 'balina') hedef.saat = (15 + hedef.f * 5) * 0.14; let a = 1e9; for (let i = 0; i < 22; i++) { await w(100); a = Math.min(a, D._t.acik(hedef.x, hedef.y)); } enAz[k] = +a.toFixed(1); }
    return { say, enAz, yol: D.liste.filter((c, i) => Math.hypot(c.x - ilk[i][0], c.y - ilk[i][1]) > 5).length, n: D.liste.length, calinan: D.calinan, ses: audio.ctx && audio.ctx.state }; });
  S('dört tür de denizde', ['yunus', 'kopekbaligi', 'balina', 'fok'].every((k) => o.say[k] > 0), JSON.stringify(o.say));
  S('hiçbiri karaya çıkmıyor', Object.values(o.enAz).length === 4 && Object.values(o.enAz).every((v) => v > 0), JSON.stringify(o.enAz));
  S('yüzüyorlar', o.yol > 0, `${o.yol}/${o.n}`); S('sesler çalıyor', Object.keys(o.calinan).length >= 3, JSON.stringify(o.calinan) + ' ' + o.ses);
  // DNZ2: hızlandırılmış 90 sn: gövde kıyı payına girmez, gruplar oynar, geminin ardında iz çizilir
  const z = await p.evaluate(async () => { game.paused = true; const D = DenizCanlilari, T = D._t, U = UlkeHarita, r = { pay: 1e9, oyun: {}, zip: 0 }; const ilk = D.liste.map((c) => T.acikBoy(c, c.x, c.y, c.yon)); r.basta = Math.round(Math.min(...ilk));
    for (let i = 0; i < 3600; i++) { T.adim(1 / 40); if (i < 400) continue; for (const c of D.liste) { r.pay = Math.min(r.pay, T.acikBoy(c, c.x, c.y, c.yon)); if (c.zip && !c._z) r.zip++; c._z = !!c.zip; r.oyun[c.G.mod] = 1; } }
    const g = U.gemiYer(0, U.gemiAn()); Object.defineProperty(game, 'camera', { configurable: true, get: () => ({ x: Math.max(0, g.x - game.W / 2), y: Math.max(0, g.y - game.H / 2) }), set() {} }); await new Promise((r) => setTimeout(r, 1200)); r.iz = D.gemi; r.pay = Math.round(r.pay); r.oyun = Object.keys(r.oyun); return r; });
  S('gövde kıyı köpüğüne girmiyor', z.pay > -34, JSON.stringify([z.basta, z.pay])); S('gruplar oynuyor ve atlıyor', ['kovala', 'birlikte'].every((m) => z.oyun.includes(m)) && z.zip > 10, z.oyun.join(',') + ' ' + z.zip); S('geminin ardında dalga izi', z.iz > 0, String(z.iz));
  S('sayfa hatası yok', !p.hata.length, p.hata.join(' | ')); S('eksik dosya yok', !p.eksik.length, p.eksik.join(' ')); if (process.env.RESIM) await p.screenshot({ path: process.env.RESIM }); await p.kapat();
  const q = await ac('TR', '&denizcanli=0'); await q.waitForTimeout(1500); S('kapatılınca eski deniz', await q.evaluate(() => !DenizCanlilari.hazir && !DenizCanlilari.liste.length) && !q.hata.length, q.hata.join(' | ')); await q.kapat();
  const e = await ac('TR', '', /dc-.*\.glb/); await e.waitForTimeout(2500); S('modeller inmezse oyun sürüyor', await e.evaluate(() => !DenizCanlilari.hazir && game.running) && !e.hata.length, e.hata.join(' | ')); await e.kapat();
} catch (h) { kotu++; console.log('✗ düştü', h.message); }
await b.close(); sr.close(); console.log(kotu ? `DÜŞEN ${kotu}` : 'TAMAM'); process.exit(kotu ? 1 : 0);
