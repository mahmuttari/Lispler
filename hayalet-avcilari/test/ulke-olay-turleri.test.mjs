// Hayalet Avcıları OLY3: 51 ülkenin olayları, her biri üç oyuncu davranışıyla oynatılır — çevrimdışı sınama (Playwright + Chromium).
// Çalıştırma: node test/ulke-olay-turleri.test.mjs [KOD ...]   (OLAY_EKRAN=<önek> verilirse ekran görüntüsü de alır)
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
const secim = process.argv.slice(2), kodlar = (await e(() => ULKELER.map((k) => k.kod))).filter((k) => k !== 'TH' && (!secim.length || secim.includes(k)));
p.setDefaultTimeout(60000);
await e(() => {
  // Bir olayı baştan sona oynatır. davranis: 'dur' | 'topla' (eşyaya, kaçana, kutuya koşar) | 'boss'
  window.__oyna = (kod, davranis) => {
    const c = { basladi: false, sure: 0, enAzPara: 400, sebep: '' }, q = document.createElement('canvas').getContext('2d'); let deneme = 0;
    for (; deneme < 60 && !c.basladi; deneme++) { __kur(kod, 400, false, null); c.basladi = ulkeOlayiBaslat(); }
    c.deneme = deneme; if (!c.basladi) return c;
    game.player.hp = Math.max(1, game.player.maxHp - 3); c.hp = game.player.hp; game.player.invuln = 0;
    for (let i = 0; i < 5; i++) { const a = i * 1.26; game.ghosts.push({ x: game.player.x + Math.cos(a) * 130, y: game.player.y + Math.sin(a) * 110, hp: 3, maxHp: 3, r: 16, cikis: 0 }); }
    const o = ulo.olay, G = game.ghosts.slice(), x0 = G.map((g) => [g.x, g.y]); let donan = 0, hiz = 1, yol = 0;
    while (ulo.olay && c.sure < 40) {
      const p = game.player; let h = null;
      if (davranis === 'topla') {
        const es = (o.esyalar || []).filter((k) => k.z <= 0); h = es.sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0]
          || (o.asama !== 'bitis' && (o.m && o.isleyici === ULO.turler.odul && o.m || o.hirsiz || o.hazine || o.kutular && o.kutular[o.dogru] || o.canlilar && ULO.olaylar[kod].yol !== 'ucus' && o.isleyici === ULO.turler.yagmur && o.canlilar.find((m) => !m.alindi && !m.kalkti) || o.verildi === undefined && o.x !== undefined && (o.isleyici === ULO.turler.buyu || ULO.olaylar[kod].hava === 'gokkusagi') && o)) || null;
        if (h && o.kopru && !c.karsi) { const [q, r] = o.uc; if (Math.hypot(q.x - p.x, q.y - p.y) < 8) c.bas = 1; if (Math.hypot(r.x - p.x, r.y - p.y) < 8) c.karsi = 1; h = c.bas ? r : q; } // önce köprüden geç
        if (!h && o.kopru && c.bas) h = o.uc[1]; // köprünün üstünde kalma
        if (o.is === 'goster' && !o.vardi) h = Math.hypot(o.m.x - p.x, o.m.y - p.y) > 70 ? o.m : null; // hazinenin yerini bilmez, hayvanı izler
        if (h && o.is === 'goster') { const d = Math.hypot(h.x - p.x, h.y - p.y) || 1, y = c.govde || (c.govde = {}); y.x = p.x; y.y = p.y; if (d > 4) uloAdim(y, (h.x - p.x) / d * p.speed, (h.y - p.y) / d * p.speed, 1 / 60, 0); p.x = y.x; p.y = y.y; } // oyuncu engelin çevresinden dolanır
        else if (h) { const d = Math.hypot(h.x - p.x, h.y - p.y) || 1, a = Math.min(d, p.speed * uloHizCarpani() / 60), X = p.x + (h.x - p.x) / d * a, Y = p.y + (h.y - p.y) / d * a; if (yolculukYuruyebilir(X, Y, 14)) { p.x = X; p.y = Y; } else if (yolculukYuruyebilir(X, p.y, 14)) p.x = X; else if (yolculukYuruyebilir(p.x, Y, 14)) p.y = Y; yol += a; __kam(); }
      }
      if (davranis === 'boss' && c.sure > 2 && !c.boss) { c.boss = 1; game.ghosts.push({ isBoss: true, x: 0, y: 0, r: 20, hp: 1 }); }
      __adim(1 / 60); c.sure += 1 / 60; if (!uloZemin(p.x, p.y, 0) && !(typeof koprudeMi === 'function' && koprudeMi(p.x, p.y))) c.takildi = 1;
      if (Math.round(c.sure * 60) % 6 === 0) { ulkeOlaylariCiz(q, 'arka'); ulkeOlaylariCiz(q, 'on'); }
      c.enAzPara = Math.min(c.enAzPara, game.runPara); donan = Math.max(donan, G.filter((g) => (g.frozenUntil || 0) > performance.now()).length); hiz = Math.max(hiz, uloHizCarpani());
      if (o.kopru) c.kopru = 1;
    }
    c.sure = +c.sure.toFixed(1); c.kazanc = game.runPara - 400; c.can = game.player.hp - c.hp; c.kalkan = game.player.invuln > 0; c.donan = donan; c.hiz = hiz; c.itilen = G.filter((g, i) => Math.hypot(g.x - x0[i][0], g.y - x0[i][1]) > 20).length; c.hata = ulo.hata; c.kalanKopru = (game.kopruler || []).filter((k) => k.gecici).length; ulo.hata = false; game.ghosts = []; return c;
  };
});
const pay = {};
for (const kod of kodlar) {
  const t0 = Date.now(); await e((k) => { ulo.walls = null; __kur(k, 400, false, null); }, kod);
  await e(() => { ulo.walls = game.walls; ulo.olay = null; ulo.sayi = 0; ulo.bekle = 1e9; }); let hazir = true;
  try { await p.waitForFunction(() => { game.paused = false; ulkeOlaylariGuncelle(0); game.paused = true; return uloModelHazir(uloTanim()); }, null, { timeout: 20000, polling: 100 }); } catch { hazir = false; }
  const T = await e((k) => ULO.olaylar[k], kod); let l = [];
  for (const d of ['topla', 'topla', 'topla', 'dur', 'boss']) l.push(await e(([k, d]) => { window.__s = Olay3B.sayac.eksik; const r = __oyna(k, d); r.eksik = Olay3B.sayac.eksik - window.__s; return r; }, [kod, d]));
  const [a, b2, c2, dur, boss] = l, us = [a, b2, c2], en = (k) => Math.max(...us.map((x) => x[k])), hirsiz = T.tur === 'hirsiz'; const s = [];
  if (!hazir) s.push('model hazır değil'); if (l.some((x) => !x.basladi)) s.push('başlamadı'); if (l.some((x) => x.sure > 26)) s.push('bitmedi'); if (l.some((x) => x.hata)) s.push('hata'); if (l.some((x) => x.eksik)) s.push('eksik kare'); if (l.some((x) => x.takildi)) s.push('oyuncu engelde kaldı'); if (l.some((x) => x.kalanKopru)) s.push('köprü kaldı');
  if (!hirsiz && l.some((x) => x.enAzPara < 400)) s.push('altın azaldı'); if (boss.sure > 5) s.push('boss gelince kapanmadı');
  const kazanir = T.dusen === 'kalp' || T.etki === 'can' ? en('can') > 0 : T.dusen === 'kalkan' || T.etki === 'kalkan' ? us.some((x) => x.kalkan) : hirsiz ? true : T.is === 'korkut' ? en('donan') > 0 : en('kazanc') > 0; if (!kazanir) s.push('ödül yok');
  if (['don', 'uyku', 'dans', 'yavas'].includes(T.etki) && !dur.donan) s.push('hayalet durmadı'); if (T.etki === 'koku' && !dur.itilen) s.push('hayalet itilmedi'); if ((T.etki === 'hiz' || T.hava === 'gokkusagi') && en('hiz') < 1.3) s.push('hızlanmadı');
  sina(`${kod} ${T.tur}${T.is || T.etki || T.hava || T.yol ? ' ' + (T.is || T.etki || T.hava || T.yol) : ''}`, !s.length, { s, l }); console.log(`   deneme ${l.map((x) => x.deneme)} süre ${l.map((x) => x.sure)} altın ${l.map((x) => x.kazanc)} can ${l.map((x) => x.can)} donan ${l.map((x) => x.donan)}${us.some((x) => x.kopru) ? ' köprülü' : ''} (${Date.now() - t0} ms)`);
}
if (kodlar.includes('CA')) { // Kunduz: göl kıyısında köprü kurulur, üstünden yürünür, sonunda kalkar
  await e(() => __kur('CA', 400, false, null)); await p.waitForFunction(() => { game.paused = false; ulkeOlaylariGuncelle(0); game.paused = true; return uloModelHazir(uloTanim()); }, null, { timeout: 20000 });
  const k = await e(() => { const c = { kuruldu: 0, gecildi: 0, oncesi: 0, kaldi: 0, n: 0 };
    for (let i = 0; i < 400 && c.n < 5; i++) { __kur('CA', 400, false, null); if (!uloGecitliKopru()) continue; ulo.golBekle = 0; if (!ulkeOlayiBaslat()) continue; const o = ulo.olay; c.n++; if (!o.kopru) continue; c.kuruldu++;
      const k = o.kopru, x = k.yatay ? (k.a + k.b) / 2 : k.c, y = k.yatay ? k.c : (k.a + k.b) / 2; let s = 0, g = 0; game.kopruler.splice(game.kopruler.indexOf(k), 1); if (!yolculukYuruyebilir(x, y, 14)) c.oncesi++; game.kopruler.push(k);
      while (ulo.olay && s < 40) { __adim(1 / 60); s += 1 / 60; if (yolculukYuruyebilir(x, y, 14)) g = 1; } c.gecildi += g; c.kaldi += game.kopruler.filter((q) => q.gecici).length; }
    return c; });
  sina('kunduz göle geçici köprü kurar, üstünden geçilir, sonunda kalkar', k.n === 5 && k.kuruldu === 5 && k.gecildi === 5 && k.oncesi === 5 && !k.kaldi, k);
}
const r = await e(() => { const y = []; for (const k in ULO.olaylar) for (const a of ['basla', 'caldi', 'geri', 'kacti', 'atlatti']) if (ULO.olaylar[k][a]) y.push(ULO.olaylar[k][a]); return [...new Set(y), '🎉 Yakaladın!', '🎁 Gizli altını buldun!', '🎉 Doğru seçim!', '💨 Boş çıktı! Bir dahaki sefere.'].map((m) => ['en', 'es', 'zh', 'hi', 'ar'].filter((d) => !I18N[d][m]).map((d) => d + ' ' + m)).flat(); });
sina('bütün yazılar beş dile çevrili', r.length === 0, r);
sina('sayfa hatası yok', hatalar.length === 0, hatalar.slice(0, 3));
await b.close(); sunucu.close();
const kotu = sonuc.filter((s) => s.startsWith('✗')).length; console.log(`${sonuc.length - kotu}/${sonuc.length}`); process.exit(kotu ? 1 : 0);
