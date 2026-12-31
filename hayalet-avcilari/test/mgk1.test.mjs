// MGK1: mağaradan çıkan avcı takılı kalmaz (kullanıcı, 29 Ara 2026: "Mağaradan çıktım burada kilitlendi"; Almanya, Bölüm 4).
// Gerçek akış: ağızda dur, içeri gir, tünelden çık, sekiz yöne yürü. Çalıştırma: node test/mgk1.test.mjs   (WWW başka klasörü gösterir)
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const { chromium } = await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs').href);
const WWW = path.resolve(process.env.WWW || path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www'));
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.m4a': 'audio/mp4' };
const sr = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname));
  if (!f.startsWith(WWW) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
await new Promise((r) => sr.listen(0, '127.0.0.1', r));
const b = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), hata = [];
let kotu = 0; const S = (ad, ok, ek = '') => { if (!ok) kotu++; console.log(ok ? '✓' : '✗', ad, ek); };
try {
  const p = await (await b.newContext({ viewport: { width: 844, height: 390 } })).newPage(); p.on('pageerror', (e) => hata.push(e.message));
  await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(`http://127.0.0.1:${sr.address().port}/index.html?sunucu=0`, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof ulkeKodla === 'function' && document.readyState === 'complete', null, { timeout: 90000 });
  for (const kod of (process.env.MGK_ULKE || 'DE,DZ,UA').split(',')) {
    await p.evaluate((k) => { online.mode = null; if (game.running) endGame(false); startGame({ tur: true, ulke: ulkeKodla(k).sira }); }, kod);
    await p.waitForFunction(() => game.running && !game._yukle && !game._bykTut && _mag && _mag.oyuncu === game.player && _mag.agiz && _mag.anahtar === magaraAnahtar(), null, { timeout: 90000 });
    const o = await p.evaluate(() => {
      const P = game.player, adim = (sn) => { game.paused = false; for (let t = 0; t < sn; t += 1 / 60) { P.invuln = 9; P.hp = P.maxHp; game.ghosts = _mag.ic ? game.ghosts : []; update(1 / 60, performance.now()); } game.paused = true; };
      const n = _mag.agiz.nokta; game.inputDir.x = game.inputDir.y = 0; P.x = n.x; P.y = n.y; adim(2.2); if (!_mag.ic) return { girdi: false };
      const t = _mag.ic.tunel; P.x = t.x; P.y = t.y - 160; adim(3.4); P.x = t.x; P.y = t.y; adim(1.2); if (_mag.ic) return { girdi: true, cikti: false };
      const x = P.x, y = P.y, yol = [], uz = game.bot ? Math.round(Math.hypot(game.bot.x - x, game.bot.y - y)) : null;
      for (let i = 0; i < 8; i++) { P.x = x; P.y = y; const a = i * Math.PI / 4; game.inputDir.x = Math.cos(a); game.inputDir.y = Math.sin(a); adim(0.4); yol.push(Math.round(Math.hypot(P.x - x, P.y - y))); }
      game.inputDir.x = game.inputDir.y = 0;
      return { girdi: true, cikti: true, yol, uz, suda: collidesWaters(x, y, P.r), bolge: hangiBolge(x, y) === hangiBolge(n.x, n.y) };
    });
    S(`${kod}: mağaradan çıkan avcı yürüyebiliyor`, o.cikti && !o.suda && o.bolge && o.yol.filter((d) => d > 25).length >= 5, JSON.stringify(o));
  }
  // MGY1: iki ağız; birinden giren ötekinden çıkar, ikisinden de girilir; ağızlar yolun ve köprü başının dışında, aynı bölgede
  if (!process.env.MGK_TEK) for (const kod of ['DE', 'UA', 'RU', 'ID', 'klasik2']) {
    await p.evaluate((k) => { online.mode = null; if (game.running) endGame(false); if (k.startsWith('klasik')) { startGame(); game.level = +k.slice(6) - 1; nextLevel(); } else startGame({ tur: true, ulke: ulkeKodla(k).sira }); }, kod);
    await p.waitForFunction(() => game.running && !game._yukle && !game._bykTut && _mag && _mag.oyuncu === game.player && _mag.agiz && _mag.anahtar === magaraAnahtar(), null, { timeout: 90000 }).catch(() => {});
    const o = await p.evaluate(() => {
      const P = game.player, adim = (sn) => { game.paused = false; for (let t = 0; t < sn; t += 1 / 60) { P.invuln = 9; P.hp = P.maxHp; if (!_mag.ic) game.ghosts = []; update(1 / 60, performance.now()); } game.paused = true; };
      const A = _mag.agizlar || [], iz = [], yol = magaraYolNoktalari(); if (A.length !== 2) return { agiz: A.length, bolum: game.level };
      game.inputDir.x = game.inputDir.y = 0; P.x = A[0].nokta.x; P.y = A[0].nokta.y;
      for (let i = 0; i < 2; i++) { // çıktığı ağızdan uzaklaşıp geri dönerek yeniden girer
        P.y += 260; P.x += 200; adim(0.4); P.x = A[i].nokta.x; P.y = A[i].nokta.y; adim(2.2); if (!_mag.ic) { iz.push('girmedi'); break; }
        const t = _mag.ic.tunel; P.x = t.x; P.y = t.y - 160; adim(3.4); P.x = t.x; P.y = t.y; adim(1.2); if (_mag.ic) { iz.push('çıkmadı'); break; }
        iz.push(magaraYakinAgiz(_mag, P.x, P.y)); adim(2.5); if (_mag.ic) { iz.push('kendiliğinden girdi'); break; }
      }
      return { agiz: 2, iz, bolge: hangiBolge(A[0].x, A[0].y) === hangiBolge(A[1].x, A[1].y), tur: A.map((a) => a.tur), ara: Math.round(Math.hypot(A[0].x - A[1].x, A[0].y - A[1].y)), yol: A.map((a) => Math.round(magaraYolAra(yol, a.x - a.w / 2, a.y - a.h / 2 + 20, a.x + a.w / 2, a.y + a.h / 2 - 14))), serbest: A.map((a) => magaraAcikYon(a.nokta.x, a.nokta.y, 20)) };
    });
    S(`${kod}: birinden giren ötekinden çıkar, ikisinden de girilir`, o.agiz === 2 && o.iz.join() === '1,0' && o.bolge && o.yol.every((d) => d >= 0) && o.serbest.every((d) => d >= 6), JSON.stringify(o));
  }
  S('sayfa hatası yok', !hata.length, hata.slice(0, 3).join(' | '));
} catch (e) { kotu++; console.log('✗ HATA', e.message.slice(0, 400)); } finally { await b.close(); sr.close(); }
process.exit(kotu ? 1 : 0);
