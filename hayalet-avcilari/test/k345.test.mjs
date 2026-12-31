// K3 + K4 + K5: efsane eşya hemen etkili, Çağıran elit en çok 8 minik, uçan araç ve hoverkraft kilitli geçide girmez.
// Çalıştırma: node test/k345.test.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.m4a': 'audio/mp4', '.webp': 'image/webp' };
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
const hatalar = [], sonuc = [];
try {
  const p = await b.newPage({ viewport: { width: 844, height: 390 } });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof efsaneHemenUygula === 'function' && typeof elitHareket === 'function'
    && typeof aracSur === 'function' && typeof yolculukKapaliGecitSeridi === 'function');

  // ---- K3 ----
  const k3 = await p.evaluate(() => {
    online.mode = null;
    save.extraHeart = false; save.bot1 = false; save.extraBot = false; save.para = 1e7;
    startGame(); game.paused = true; game.ghosts = [];
    const P = game.player, s = {};
    s.max0 = P.maxHp; P.hp = 2;
    showShopTab('upgrades');
    const al = (ad) => {
      const it = [...document.querySelectorAll('#shop-content .shop-item')].find((e) => { const n = e.querySelector('.item-name'); return !!n && n.textContent.includes(ad); });
      const btn = it && it.querySelector('button');
      if (!btn || btn.disabled) return false;
      btn.click(); return true;
    };
    s.kalpTik = al('Fazladan Kalp');
    s.max1 = P.maxHp; s.hp1 = P.hp;
    game.level = 12; game.dunyaTuru = false; game.bot = null; game.bot2 = null;
    s.gerekliOnce = botGerekli();
    s.botTik = al('Yardımcı Bot');
    const b1 = game.bot; s.botVar = !!b1;
    s.ikinciTik = al('İkinci Bot');
    s.ayni = !!b1 && game.bot === b1;
    s.bot2 = !!game.bot2 && game.bot2 !== b1;
    return s;
  });
  sonuc.push([`K3: başlangıçta azami can 3 (${k3.max0})`, k3.max0 === 3]);
  sonuc.push([`K3: Fazladan Kalp alınınca azami can 4, can 2→3 (${k3.max1}, ${k3.hp1})`, k3.kalpTik && k3.max1 === 4 && k3.hp1 === 3]);
  sonuc.push(['K3: 12. bölümde botsuz oyuncuda bot gerekmiyordu', k3.gerekliOnce === false]);
  sonuc.push(['K3: Yardımcı Bot alınınca bot hemen geldi', k3.botTik && k3.botVar]);
  sonuc.push(['K3: İkinci Bot alınınca var olan bot aynı, ikinci bot yeni', k3.ikinciTik && k3.ayni && k3.bot2]);

  // ---- K4 ----
  const k4 = await p.evaluate(() => {
    online.mode = null; startGame(); game.paused = true; game.ghosts = [];
    const P = game.player, s = {};
    const kur = () => { const g = { x: P.x + 260, y: P.y, r: 22, hp: 3, maxHp: 3, speed: 50, size: 40 }; game.ghosts.push(g); elitKur(g, 'cagiran', game.level, 1, '-'); return g; };
    const g = kur();
    s.totem = game.ghosts.some((o) => o.totem && o.elSahip === g.id);
    let toplam = 0;
    for (let i = 0; i < 300; i++) {
      elitHareket(g, null, 0.5, performance.now(), 40);
      toplam += game.ghosts.filter((o) => o.ciragi && o.elSahip === g.id).length;
      game.ghosts = game.ghosts.filter((o) => !(o.ciragi && o.elSahip === g.id));
    }
    s.toplam = toplam; s.n = g.elk.n; s.elf = g.elf;
    const g2 = kur(); let tepe = 0;
    for (let i = 0; i < 80; i++) {
      elitHareket(g2, null, 0.5, performance.now(), 40);
      tepe = Math.max(tepe, game.ghosts.filter((o) => o.ciragi && o.elSahip === g2.id).length);
    }
    s.tepe = tepe;
    return s;
  });
  sonuc.push(['K4: Çağıran elitin totemi kuruldu', k4.totem]);
  sonuc.push([`K4: toplam çağrılan minik tam 8 (${k4.toplam}, sayaç ${k4.n})`, k4.toplam === 8 && k4.n === 8]);
  sonuc.push([`K4: sınır dolunca uyarı parıltısı söner (elf ${k4.elf})`, k4.elf === 0]);
  sonuc.push([`K4: aynı anda en çok 3 minik kuralı sürüyor (${k4.tepe})`, k4.tepe === 3]);

  // ---- K5 ----
  const k5 = await p.evaluate(() => {
    online.mode = null; startGame(); game.paused = true; game.ghosts = [];
    const s = {};
    s.yolculuk = yolculukAcik() && !!game._yolculukDuzen;
    const g = game._yolculukDuzen.zones[0].gate;
    game.kopruAcik = game.kopruAcik.map(() => false);
    s.seritIc = yolculukKapaliGecitSeridi((g.x0 + g.x1) / 2, 0);
    s.seritDis = !yolculukKapaliGecitSeridi(g.x0 - 120, 28);
    const yy = g.cy > 500 ? g.cy - 250 : g.cy + 250;
    const sur = (n, yon) => {
      game.inputDir.x = yon; game.inputDir.y = 0;
      let mx = -Infinity, mn = Infinity;
      for (let i = 0; i < n; i++) { aracSur(1 / 60, performance.now()); mx = Math.max(mx, aracTank.x); mn = Math.min(mn, aracTank.x); }
      game.inputDir.x = 0;
      return { mx, mn };
    };
    const hazirla = (tur, x) => {
      game._aracIci = false;
      if (!aracKur(true, tur)) return null;
      const T = aracTank, tr = ARAC_TURLERI[tur];
      T.x = x; T.y = yy;
      if (!tr.ucar) { for (let k = 0; k < 20 && !aracYuruyebilir(T.x, T.y, tr.r, tr); k++) T.x -= 10; }
      T.icinde = true; T.durum = 'surus'; T.vx = 0; T.vy = 0; T.hiz = 0; T.govdeA = 0; T.taretA = 0;
      game._aracIci = true;
      return T;
    };
    for (const tur of ['heli', 'hover']) {
      const tr = ARAC_TURLERI[tur], sinir = g.x0 - 6 - tr.r;
      game.kopruAcik[0] = false;
      if (!hazirla(tur, sinir - 30)) { s[tur] = null; continue; }
      const a = sur(150, 1);
      game.kopruAcik[0] = true;
      const c = sur(150, 1);
      s[tur] = { kapaliMx: a.mx, sinir, acikMx: c.mx };
    }
    game.kopruAcik[0] = false;
    const T = hazirla('heli', (g.x0 + g.x1) / 2);
    const x0 = T ? T.x : 0;
    if (T) sur(60, -1);
    s.cikis = T ? x0 - aracTank.x : 0;
    // Yer aracı (tank): şerit dışındaki noktalarda aracYuruyebilir sonucu şerit işlevinden bağımsız
    const tank = ARAC_TURLERI.tank, noktalar = [];
    for (let x = g.x0 - 320; x <= g.x0 - 60; x += 20) for (let y = 60; y <= 940; y += 40) noktalar.push([x, y]);
    const once = noktalar.map(([x, y]) => aracYuruyebilir(x, y, tank.r, tank));
    const asil = window.yolculukKapaliGecitSeridi;
    window.yolculukKapaliGecitSeridi = () => true;
    const sonra = noktalar.map(([x, y]) => aracYuruyebilir(x, y, tank.r, tank));
    window.yolculukKapaliGecitSeridi = asil;
    s.tankAyni = once.every((v, i) => v === sonra[i]);
    if (aracTank) aracTank.icinde = false;
    game._aracIci = false;
    return s;
  });
  sonuc.push(['K5: yolculuk haritası açık', k5.yolculuk]);
  sonuc.push(['K5: kilitli geçit şeridi doğru bulunur', k5.seritIc && k5.seritDis]);
  for (const tur of ['heli', 'hover']) {
    const v = k5[tur];
    sonuc.push([`K5: ${tur} kilitli geçidin şeridine girmez (${v ? Math.round(v.kapaliMx) + ' ≤ ' + Math.round(v.sinir) : 'kurulamadı'})`, !!v && v.kapaliMx <= v.sinir && v.kapaliMx > v.sinir - 15]);
    sonuc.push([`K5: ${tur} geçit açılınca şeride girer`, !!v && v.acikMx > v.sinir]);
  }
  sonuc.push([`K5: şeridin içindeki uçan araç dışarı çıkabilir (${Math.round(k5.cikis)} px)`, k5.cikis > 20]);
  sonuc.push(['K5: tankın şerit dışındaki aracYuruyebilir sonuçları değişmedi', k5.tankAyni]);
  sonuc.push(['sayfa hatası yok', hatalar.length === 0]);
} catch (e) {
  sonuc.push([`beklenmeyen hata: ${e.message}`, false]);
} finally { await b.close(); sunucu.close(); }
let k = 0; for (const [ad, ok] of sonuc) { console.log(`${ok ? '✓' : '✗'} ${ad}`); if (!ok) k++; }
if (hatalar.length) console.log(hatalar.join('\n'));
console.log(k ? `HATA: ${k} sınama` : `TAMAM: ${sonuc.length} sınama`); process.exit(k ? 1 : 0);
