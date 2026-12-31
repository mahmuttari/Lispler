// Hayalet Avcıları OLY1: ülkelere özel olaylar (hırsız maymunlar) — çevrimdışı sınama (Playwright + Chromium).
// Çalıştırma: node test/ulke-olaylari.test.mjs   (OLAY_EKRAN=<önek> verilirse ekran görüntüsü de alır)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const { chromium } = await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs').href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4' };
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const EKRAN = process.env.OLAY_EKRAN;
const sonuc = [], hatalar = [];
const sina = (ad, ok, ek = '') => { const s = `${ok ? '✓' : '✗'} ${ad}${ok ? '' : ' → ' + JSON.stringify(ek)}`; sonuc.push(s); console.log(s); };

const b = await chromium.launch(process.env.KANAL ? { channel: process.env.KANAL } : { executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
const p = await b.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: EKRAN ? 2 : 1 });
p.on('pageerror', (e) => hatalar.push(e.message));
await p.addInitScript(() => {
  localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
});
await p.route((u) => u.hostname !== '127.0.0.1', (r) => r.abort());
await p.goto(`http://127.0.0.1:${sunucu.address().port}/index.html`, { waitUntil: 'load' });
await p.waitForFunction(() => typeof startGame === 'function' && typeof ulkeOlayiBaslat === 'function');
await p.evaluate(() => {
  // Oyun duraklatılmış gibi durur, olay kareleri elle ilerletilir (paused bayrağı yalnız adım sırasında kalkar)
  // Aynı ülkede oyun yeniden kurulmaz (kurulum yavaş): olay durumu sıfırlanır, oyuncu yeni yere konur
  window.__kur = (kod, para = 400, yeni = false, orman = true) => {
    if (yeni || !game.running || !game.dunyaTuru || yolculukUlkeKodu() !== kod) { if (game.running) endGame(false); startGame({ tur: true, ulke: ulkeKodla(kod).sira }); }
    else ulo.walls = null;
    game.paused = true; game.ghosts = []; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9; game.player.invuln = 1e9;
    const A = YOLCULUK_AYAR; let yer = null;
    const or = game.walls.filter((w) => w.sus && ULO.orman.has(w.sus));
    for (let i = 0; i < 9000 && !yer; i++) {
      const x = 100 + Math.random() * (A.worldW - 200), y = 100 + Math.random() * (A.worldH - 200), u = Math.min(1e9, ...or.map((w) => Math.hypot(w.x + w.w / 2 - x, w.y + w.h / 2 - y)));
      if ((orman ? u < 330 || !or.length : u > 620) && uloBolge(x, y) && yolculukYuruyebilir(x, y, 40) && !(typeof caliIcinde === 'function' && caliIcinde(x, y))) yer = { x, y };
    }
    game.player.x = yer.x; game.player.y = yer.y; game.player.gizli = false; __kam();
    game.runPara = para; __adim(0.016);
  };
  window.__kam = () => { game.camera.x = game.player.x - game.W / 2; game.camera.y = game.player.y - game.H / 2; };
  window.__adim = (sn) => { for (let k = 0; k < sn; k += 1 / 60) { game.paused = false; ulkeOlaylariGuncelle(1 / 60); game.paused = true; } };
  window.__asama = () => (ulo.olay ? ulo.olay.asama : null);
  // Aşama gelene ya da süre bitene dek ilerlet
  window.__bekle = (as, azami, her) => { let s = 0; while (s < azami && !as.includes(__asama())) { __adim(1 / 60); if (her) her(); s += 1 / 60; } return +s.toFixed(2); };
  window.__cal = (para = 400) => { __kur('TH', para); for (let i = 0; i < 40 && !ulkeOlayiBaslat(); i++) __kur('TH', para); __bekle(['kacis'], 9); return __asama(); };
});
const e = (f, a) => p.evaluate(f, a);

await e(() => Olay3B.yukle('maymun')); await p.waitForFunction(() => Olay3B.hazirMi('maymun'), null, { timeout: 40000 });
await e(() => { window.__baslat = (para) => { __kur('TH', para); for (let i = 0; i < 40 && !ulkeOlayiBaslat(); i++) __kur('TH', para); return !!ulo.olay; }; });
let r = await e(() => { const c = { ok: 0, icte: 0, sure: [], toast: 0 }; const eski = showToast; window.showToast = () => c.toast++;
  for (let i = 0; i < 15; i++) { if (__baslat()) c.ok++; const o = ulo.olay;
    if (o.asama === 'cikis' && o.maymunlar.length === 3 && o.maymunlar.every((m) => game.walls.some((w) => ULO.orman.has(w.sus) && ((m.x - w.x - w.w / 2) / (w.w / 2)) ** 2 + ((m.y - w.y - w.h / 2) / (w.h / 2)) ** 2 < 1))) c.icte++;
    c.toast = 0; c.sure.push(__bekle(['saldiri'], 3)); } window.showToast = eski; return c; });
sina('üç maymun ormanın içinden, haber vermeden, 1 sn dolmadan fırlar', r.ok === 15 && r.icte === 15 && r.toast === 0 && Math.max(...r.sure) < 1, r);
// Kaçınılabilirlik: 0,5 sn sonra tepki verip uzaklaşan oyuncu kurtulur
r = await e(() => { let kurtulan = 0, n = 60; for (let i = 0; i < n; i++) { __baslat(); const p = game.player; let s = 0;
  while (ulo.olay && (ulo.olay.asama === 'cikis' || ulo.olay.asama === 'saldiri') && s < 8) { __adim(1 / 30); s += 1 / 30;
    if (s > 0.5 && ulo.olay && ulo.olay.asama !== 'bitis') { let en = null, ep = -1e9; const M = ulo.olay.maymunlar;
      for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8; let u = 0; while (u < 90 && uloYurunur(p.x + Math.cos(a) * (u + 15), p.y + Math.sin(a) * (u + 15), uloBolge(p.x, p.y))) u += 15; if (u < 15) continue;
        const q = Math.min(...M.map((m) => Math.hypot(p.x + Math.cos(a) * 60 - m.x, p.y + Math.sin(a) * 60 - m.y))) + u * 0.7; if (q > ep) { ep = q; en = a; } }
      if (en !== null) { const x = p.x + Math.cos(en) * p.speed / 30, y = p.y + Math.sin(en) * p.speed / 30; if (uloYurunur(x, y, uloBolge(p.x, p.y))) { p.x = x; p.y = y; } } } }
  if (game.runPara >= 400) kurtulan++; } return { kurtulan, n }; });
sina('ortaya çıkınca uzaklaşan oyuncu altınını kaptırmaz (60\'ta en az 51)', r.kurtulan >= 51, r); console.log('  kaçabilen', r.kurtulan + '/' + r.n);
r = await e(() => { let n = 0; for (let i = 0; i < 6; i++) { __kur('TH', 400, false, false); if (ulkeOlayiBaslat()) n++; } return n; });
sina('yakında orman yoksa çıkmaz', r === 0, r);

const miktarlar = [];
for (let i = 0; i < 12; i++) miktarlar.push(await e(() => { const as = __cal(400); return { as, kalan: game.runPara, cal: ulo.olay && ulo.olay.calinan }; }));
sina('duran oyuncudan 50-100 altın çalınır, toplam korunur', miktarlar.every((m) => m.as === 'kacis' && m.cal >= 50 && m.cal <= 100 && m.kalan + m.cal === 400), miktarlar);

r = await e(() => { const as = __cal(60); return { as, kalan: game.runPara, cal: ulo.olay && ulo.olay.calinan }; });
sina('az altında en çok yarısı alınır', r.cal === 30 && r.kalan === 30, r);
r = await e(() => { __kur('TH', 19); return { ok: ulkeOlayiBaslat(), para: game.runPara }; });
sina('20 altının altında olay gelmez', !r.ok && r.para === 19, r);

r = await e(() => { __cal(400); __adim(0.8); const h = ulo.olay.hirsiz; game.player.x = h.x; game.player.y = h.y; __adim(0.1); return { para: game.runPara, as: __asama() }; });
sina('yakalayınca altın 10 hediyeyle döner', r.para === 410, r);
r = await e(() => { __cal(400); const c = ulo.olay.calinan; __adim(9.6); return { para: game.runPara, c, as: __asama() }; });
sina('yakalanmazsa altınla gider', r.para === 400 - r.c && r.as !== 'kacis', r);

// Kovalama: oyuncu gerçek hızıyla düz koşarsa çoğu kez yetişir
r = await e(() => { let y = 0, sure = []; for (let i = 0; i < 20; i++) { __cal(400); let s = 0;
  while (__asama() === 'kacis' && s < 10) { const h = ulo.olay.hirsiz, q = game.player, d = Math.hypot(h.x - q.x, h.y - q.y) || 1, a = q.speed / 60, X = q.x + (h.x - q.x) / d * a, Y = q.y + (h.y - q.y) / d * a;
    if (yolculukYuruyebilir(X, Y, 16)) { q.x = X; q.y = Y; } else if (yolculukYuruyebilir(X, q.y, 16)) q.x = X; else if (yolculukYuruyebilir(q.x, Y, 16)) q.y = Y; __kam(); __adim(1 / 60); s += 1 / 60; }
  if (game.runPara === 410) { y++; sure.push(+s.toFixed(1)); } } return { y, sure }; });
sina('kovalayan oyuncu en az 20\'de 14 yakalar', r.y >= 14, r);
console.log('  yakalama', r.y + '/20', 'süreler', r.sure.join(' '));

// Hırsız her zaman yürünebilir yerde ve aynı bölgede
r = await e(() => { let kotu = 0, n = 0; for (let i = 0; i < 8; i++) { __cal(400); const bl = hangiBolge(game.player.x, game.player.y); while (__asama() === 'kacis') { const h = ulo.olay.hirsiz; n++; if (!yolculukYuruyebilir(h.x, h.y, 12) || hangiBolge(h.x, h.y) !== bl) kotu++; __adim(1 / 60); } } return { kotu, n }; });
sina('hırsız yürünebilir yerde ve aynı bölgede kalır', r.kotu === 0 && r.n > 500, r);

for (const [ad, kod] of [['boss belirirse', 'game.ghosts.push({ isBoss: true, x: 0, y: 0, r: 20, hp: 1 })'], ['boss yenildiyse', 'game.bossDefeated = true'], ['bölüm geçişinde', 'game.levelTransitioning = true'], ['oyuncu ölürse', 'game.player.dead = true'], ['araca binince', 'game._aracIci = {}']]) {
  r = await e((k) => { __cal(400); (0, eval)(k); __adim(0.1); const c = { para: game.runPara, as: __asama() }; const yeni = ulkeOlayiBaslat(); game.ghosts = []; game.bossDefeated = false; game.levelTransitioning = false; game.player.dead = false; game._aracIci = null; return { ...c, yeni }; }, kod);
  sina(`${ad} altın iade edilir, yeni olay başlamaz`, r.para === 400 && r.as !== 'kacis' && !r.yeni, r);
}
r = await e(() => { __baslat(); __bekle(['saldiri'], 3); game.player.gizli = true; __adim(6); const s = { para: game.runPara, as: __asama() }; game.player.gizli = false; return s; });
sina('çalıya saklanan oyuncudan çalınmaz', r.para === 400 && r.as !== 'kacis', r);

r = await e(() => { __baslat(); ulo.walls = null; ulo.olay = null; let baslama = 0, on = null, ara = []; let s = 0, son = 0; while (s < 420) { __adim(0.05); s += 0.05; const a = __asama(); if (a === 'cikis' && on !== 'cikis') { baslama++; ara.push(+s.toFixed(0)); } on = a; } return { baslama, ara }; });
sina('ülke başına en çok 2, ilki 25-45 sn, arası en az 60 sn', r.baslama === 2 && r.ara[0] >= 24 && r.ara[0] <= 47 && r.ara[1] - r.ara[0] >= 60, r);
r = await e(() => ULKELER.filter((k) => !ULO.olaylar[k.kod] || !ULO.turler[ULO.olaylar[k.kod].tur]).map((k) => k.kod));
sina('51 ülkenin hepsinin olayı var (oynanışları ulke-olay-turleri.test.mjs)', r.length === 0 && (await e(() => Object.keys(ULO.olaylar).length)) === 51, r);
r = await e(() => { if (game.running) endGame(false); startGame(); game.runPara = 400; game.paused = false; const x = ulkeOlayiBaslat(); game.paused = true; return x; });
sina('klasik kipte gelmez', !r, r);
r = await e(() => { __cal(400); __kur('TH', 300, true); return { para: game.runPara, as: __asama() }; });
sina('yeni oyunda eski olay temizlenir', r.para === 300 && r.as === null, r);
r = await e(() => { __kur('TH'); game.player.gizli = false; online.mode = null; const eski = window.fetch; return Object.values(ULO.olaylar.TH).filter((m) => /[🐒]/u.test(String(m))).map((m) => ['en', 'es', 'zh', 'hi', 'ar'].filter((d) => !I18N[d][m])).flat(); });
sina('iletiler beş dile çevrili', r.length === 0, r);

if (EKRAN) {
  for (const [ad, sn] of [['1-icte', 0.2], ['2-firlama', 0.42], ['3-kacis', -1]]) {
    if (sn > 0) await e((s) => { __baslat(); __adim(s); }, sn); else await e(() => { __cal(400); __adim(0.8); });
    await p.waitForTimeout(500); await p.screenshot({ path: `${EKRAN}-${ad}.png` });
  }
}
sina('sayfa hatası yok', hatalar.length === 0, hatalar.slice(0, 3));
await b.close(); sunucu.close();
const kotu = sonuc.filter((s) => s.startsWith('✗')).length; console.log(`${sonuc.length - kotu}/${sonuc.length}`); process.exit(kotu ? 1 : 0);
