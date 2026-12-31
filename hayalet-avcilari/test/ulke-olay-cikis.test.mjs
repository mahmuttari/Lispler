// Hayalet Avcıları OLY4: canlıların çıktığı yerler (orman, dağ, su, ekran dışı) mantıklı mı — çevrimdışı sınama (Playwright + Chromium).
// Çalıştırma: node test/ulke-olay-cikis.test.mjs [KOD ...]   (OLAY_EKRAN=<önek> verilirse ekran görüntüsü de alır)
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
    for (let i = 0; i < 60000 && !yer; i++) {
      const x = 100 + Math.random() * (A.worldW - 200), y = 100 + Math.random() * (A.worldH - 200), u = Math.min(1e9, ...or.map((w) => Math.hypot(w.x + w.w / 2 - x, w.y + w.h / 2 - y)));
      if ((orman === null || (orman ? u < 330 || !or.length : u > 620)) && uloBolge(x, y) && yolculukYuruyebilir(x, y, i < 9000 ? 40 : 22) && !(typeof caliIcinde === 'function' && caliIcinde(x, y))) yer = { x, y };
    }
    if (!yer) { const A2 = YOLCULUK_AYAR, s = [0, 0, 0, 0, 0, 0]; for (let i = 0; i < 3000; i++) { const x = Math.random() * A2.worldW, y = Math.random() * A2.worldH; s[0] += !!uloBolge(x, y); s[1] += collidesWalls(x, y, 22); s[2] += collidesSpikes(x, y, 22); s[3] += collidesLavas(x, y, 22); s[4] += collidesWaters(x, y, 22); s[5] += typeof caliIcinde === 'function' && !!caliIcinde(x, y); }
      throw new Error('yer yok ' + JSON.stringify({ kod, ulke: yolculukUlkeKodu(), s, duvar: game.walls.length, su: (game.waters || []).length, W: A2.worldW, H: A2.worldH, tur: game.dunyaTuru })); }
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
const secim = process.argv.slice(2);
p.setDefaultTimeout(60000);
const kodlar = (await e(() => Object.keys(ULO.olaylar).filter((k) => ULO.olaylar[k].nere || ULO.olaylar[k].tur === 'suru' || k === 'TH'))).filter((k) => !secim.length || secim.includes(k));
for (const kod of kodlar) {
  const r = await e((kod) => {
    const T = ULO.olaylar[kod], izin = T.nere || (T.tur === 'suru' ? ['kenar'] : ['orman']), c = { say: {}, kotu: [], deneme: 0, n: 0 };
    const disarda = (x, y) => { const k = game.camera; return x <= k.x || x >= k.x + game.W || y <= k.y || y >= k.y + game.H; };
    const icinde = (x, y, kume) => game.walls.some((w) => w.sus && kume.has(w.sus) && x >= w.x - 2 && x <= w.x + w.w + 2 && y >= w.y - 2 && y <= w.y + w.h + 2);
    const uygun = (t, x, y) => t === 'su' ? !!collidesWaters(x, y, 1) && !collidesWalls(x, y, 1) && (UlkeHarita.suMu(x, y) || game.waters.some((w) => !w.gecit && !w.deniz && engelCarpisir([w], x, y, 1))) : t === 'orman' ? icinde(x, y, ULO.orman) : t === 'dag' ? icinde(x, y, ULO_DAG) : disarda(x, y);
    for (let i = 0; i < 240 && c.n < 24; i++) {
      __kur(kod, 400, i === 0, null); c.deneme++; if (!ulkeOlayiBaslat()) continue;
      const o = ulo.olay; let t, x, y, son = true; c.n++;
      if (o.maymunlar) { const q = o.maymunlar[0].q; t = q.tur || 'orman'; x = q.ix; y = q.iy; son = !collidesWaters(q.x, q.y, 1) && !collidesWalls(q.x, q.y, 1); }
      else if (o.uc && o.canlilar) { const m = o.canlilar[0]; t = o.uc[0]; x = m.x0; y = o.y; son = uygun(o.uc[1], m.x0 + m.yon * o.uz, o.y); }
      else if (o.giris) { t = o.giris.tur; x = o.giris.ix; y = o.giris.iy; son = !collidesWaters(o.x, o.y, 1) && !collidesWalls(o.x, o.y, 1); }
      else { t = 'kopru'; c.say[t] = (c.say[t] || 0) + 1; { if (o.isleyici && o.isleyici.iptal) o.isleyici.iptal(o); if (o.kapat) o.kapat(o); ulo.olay = null; } continue; }
      c.say[t] = (c.say[t] || 0) + 1;
      if (!uygun(t, x, y) || !son || !(izin.includes(t) || t === 'kenar')) c.kotu.push([t, Math.round(x), Math.round(y), son]);
      { if (o.isleyici && o.isleyici.iptal) o.isleyici.iptal(o); if (o.kapat) o.kapat(o); ulo.olay = null; }
    }
    return c;
  }, kod);
  sina(`${kod} ${r.n} çıkış, ${r.deneme} deneme: ${JSON.stringify(r.say)}`, r.n >= 8 && !r.kotu.length, r.kotu.slice(0, 4));
}
// Yerdeki canlı kulübe, sandık, taş, yuva gibi süslerin tabanına basmaz (haritanın kendi listelerinden bağımsız hesap)
const yuruyen = (await e(() => Object.keys(ULO.olaylar).filter((k) => ['hirsiz', 'suru', 'odul'].includes(ULO.olaylar[k].tur) || ULO.olaylar[k].nere && ULO.olaylar[k].nere[0] !== 'gok'))).filter((k) => !secim.length || secim.includes(k));
for (const kod of yuruyen) {
  const r = await e((kod) => {
    const c = { kare: 0, ustte: 0, olay: 0, yol: 0, dur: 0 };
    for (let i = 0; i < 160 && c.olay < 8; i++) {
      __kur(kod, 400, i === 0, null); if (!ulkeOlayiBaslat()) continue; c.olay++;
      const K = [...(game._yolculukDonatilar || []).filter((p) => p.tur !== 'yaprak' && p.tur !== 'orumcek').map((p) => [p.x, p.y, p.w, p.h]), ...(game._ulkeDonatilar || []).map((p) => [p.x, p.y, p.b.gw, p.b.gh]), ...(game.yuvalar || []).map((p) => [p.x, p.y, p.r * 2, p.r * 2])];
      const o = ulo.olay; let once = null;
      for (let s = 0; s < 540 && ulo.olay; s++) {
        __adim(1 / 60); const gir = o.giris && o.giris.k < 1;
        for (const m of o.maymunlar || o.canlilar || (o.m ? [o.m] : [])) {
          if (gir || m.k < 1 || m.kalkti || o.canlilar && (m.yol === undefined || m.yol < 40 || m.yol > o.uz - 40)) continue;
          c.kare++; if (K.some(([x, y, w, h]) => Math.abs(m.x - x) < w * 0.34 && m.y > y + h * 0.2 && m.y < y + h * 0.5)) c.ustte++;
        }
        const h = o.asama === 'kacis' && o.hirsiz; if (h && !h.gul) { if (once) { c.yol++; if (Math.hypot(h.x - once[0], h.y - once[1]) < 0.3) c.dur++; } once = [h.x, h.y]; } else once = null;
      }
      ulo.olay = null;
    }
    return c;
  }, kod);
  sina(`${kod} süslerin üstüne basmaz (${r.olay} olay, ${r.kare} kare, takılma ${r.dur}/${r.yol})`, r.olay >= 4 && !r.ustte && r.dur <= r.yol * 0.15, r);
}
sina('sayfa hatası yok', !hatalar.length, hatalar.slice(0, 3));
await b.close(); sunucu.close();
console.log(`${sonuc.filter((s) => s[0] === '✓').length}/${sonuc.length}`);
process.exit(sonuc.some((s) => s[0] !== '✓') ? 1 : 0);
