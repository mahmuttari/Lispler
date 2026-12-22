// Hayalet Avcıları KPR2: köprü ağızlarında huni yönlendirmesi, köşe takılması giderildi.
// Kullanıcı: "Köprü giriş çıkışları huni gibi olsun. Girerken istemsizce köprünün içine doğru yönlenilsin. Köşede takılınıp
// kalınıyor. Görsel olarak öyle olması gerekmiyor. Bunu yazılımla sağlayabilirsin."
// (Dosya adı kpr2-huni: test/kpr2.test.mjs dere sınaması olarak zaten var.)
// Sınama (gerçek update() + kopru.js işlevleri; oyun duraklatılır, kare kare yürütülür):
//  a) köprü eksenine 20/35/50° ile ağız köşesine yönelen oyuncu 2 sn içinde köprüye girer ve karşı uca geçer;
//     karşılaştırma: eski yürüyüş (huni kapalı, yalnız kayarakYuru) aynı yaklaşmalarda takılıyor
//  b) köprüden çıkarken de takılmaz
//  c) yanından paralel / dik geçen ya da uzaklaşan oyuncu saptırılmaz (yön sapması < 2°); kapalı köprüye huni çekmez
//  d) hiçbir karede suya ya da kuleye girilmez (çarpışma işlevi her karede doğrulanır)
//  e) bot da aynı durumlarda geçer (ışınlanmadan)
// Çalıştırma: node test/kpr2-huni.test.mjs   (Playwright + Chromium; ağ ve Firebase gerekmez)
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
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;
const sonuclar = [];
function sina(ad, fn) {
  try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); }
}
const GOSTER = process.env.KPR2_AYRINTI;

const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
const hatalar = [];
try {
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(() => {
    localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof kopruAdimi === 'function' && typeof kopruHuniYonu === 'function', null, { timeout: 20000 });

  await p.evaluate(() => {
    window.__yeniAdim = window.kopruAdimi;
    window.__huni = (acik) => { window.kopruAdimi = acik ? window.__yeniAdim : (o, dx, dy, e, m) => kayarakYuru(o, dx, dy, e, m); };
    window.__sakin = () => {
      game.paused = true; game.ghosts = []; game.spawnTimer = -1e9; game.bossSpawnTimer = 1e9; game.enemyProjectiles = [];
      game.pickups = []; game.projectiles = []; game.effects = []; game.bot = null; game.bot2 = null;
      const P = game.player; P.hp = 3; P.invuln = 1e9; P.dead = false; P.dusus = null; P.power = null; P.waterImmune = false;
      game.inputDir.x = 0; game.inputDir.y = 0; game._girdi = null; /* KTR1: her deneme durgun başlar */ game._timsahSus = 1e9; game._timsahAra = 1e9;
    };
    // Duvarsız alanda tek göl ve köprüsü (kopru.test / bot2.test ile aynı kurulum)
    window.__gol = (L, dikey) => {
      startGame(); __sakin();
      game.level = L; buildWalls(); buildWaters(); buildHazards(); timsahSifirla(); __sakin();
      game.walls = [];
      game.waters = [engelOlustur(dikey ? { x: 700, y: 400, w: 150, h: 220 } : { x: 600, y: 500, w: 220, h: 150 }, 'su', 0, 1000 + L)];
      kopruleriKur(); __sakin();
      return game.kopruler[0];
    };
    // Gerçek yürüyüşteki engel: suya ya da kuleye girdi mi
    window.__ihlal = (x, y, r) => collidesWalls(x, y, r) || kopruluSuCarpar(x, y, r) || kopruYanEngel(x, y, r);
    // Bir yaklaşma: köprünün 'bas' ağzına, eksenden aci derece ve ağız köşesine (yanal ym) bakan çizgide, mesafe px uzaktan;
    // girdi sabit (aci yönünde) köprüye girene dek, sonra eksen boyunca karşı uca.
    window.__yaklas = (k, ters, aci, taraf, ym, mesafe, sure) => {
      const uc = kopruUclari(k), bas = ters ? uc[1] : uc[0], son = ters ? uc[0] : uc[1];
      const ik = ters ? -1 : 1;
      const ax = k.yatay ? [ik, 0] : [0, ik], yn = k.yatay ? [0, 1] : [1, 0];
      const rad = aci * Math.PI / 180;
      const kx = bas.x + yn[0] * taraf * ym, ky = bas.y + yn[1] * taraf * ym;
      const bx = kx - ax[0] * mesafe + yn[0] * taraf * mesafe * Math.tan(rad), by = ky - ax[1] * mesafe + yn[1] * taraf * mesafe * Math.tan(rad);
      const P = game.player; P.x = bx; P.y = by;
      if (__ihlal(bx, by, P.r) || collidesWaters(bx, by, P.r)) return { gecersiz: true, girdiZ: null, bitisZ: null, ihlal: 0, iz: [] };
      const girdi = [Math.cos(rad) * ax[0] - Math.sin(rad) * taraf * yn[0], Math.cos(rad) * ax[1] - Math.sin(rad) * taraf * yn[1]];
      let girdiZ = null, bitisZ = null, ihlal = 0;
      const iz = [];
      for (let z = 0; z < sure * 60; z++) {
        if (koprudeMi(P.x, P.y) && girdiZ === null) girdiZ = z / 60;
        const dx = girdiZ === null ? girdi[0] : ax[0], dy = girdiZ === null ? girdi[1] : ax[1];
        game.inputDir.x = dx; game.inputDir.y = dy;
        game.ghosts = [];
        update(1 / 60, performance.now());
        if (__ihlal(P.x, P.y, P.r)) ihlal++;
        if (z % 4 === 0) iz.push([Math.round(P.x), Math.round(P.y)]);
        if ((P.x - son.x) * ax[0] + (P.y - son.y) * ax[1] > 40 && bitisZ === null) { bitisZ = z / 60; break; }
      }
      game.inputDir.x = 0; game.inputDir.y = 0; game._girdi = null; /* KTR1: her deneme durgun başlar */
      return { girdiZ, bitisZ, ihlal, iz, konum: [Math.round(P.x), Math.round(P.y)] };
    };
  });

  const KOMBO = [];
  for (const L of [1, 3]) for (const dikey of [false, true]) for (const ters of [false, true]) for (const taraf of [1, -1]) for (const aci of [20, 35, 50]) KOMBO.push({ L, dikey, ters, taraf, aci });
  const kos = (huni) => p.evaluate(({ KOMBO, huni }) => {
    __huni(huni);
    const sonuc = [];
    for (const c of KOMBO) {
      const k = __gol(c.L, c.dikey);
      if (!k) continue;
      const r = __yaklas(k, c.ters, c.aci, c.taraf, 34, 110, 7);
      sonuc.push({ ...c, yatay: k.yatay, ...r });
    }
    __huni(true);
    return sonuc;
  }, { KOMBO, huni });
  const eski = await kos(false), yeni = await kos(true);
  const ozet = (a) => `${a.filter((r) => r.girdiZ !== null && r.girdiZ <= 2).length}/${a.length} köprüye 2 sn içinde girdi, ${a.filter((r) => r.bitisZ !== null).length}/${a.length} karşı uca geçti`;
  sonuclar.push(`i eski (huni kapalı): ${ozet(eski)}`);
  sonuclar.push(`i yeni (huni açık):  ${ozet(yeni)}`);
  if (GOSTER) for (const r of yeni.filter((x) => x.girdiZ === null || x.girdiZ > 2 || x.bitisZ === null || x.ihlal)) console.log('YENİ SORUNLU', JSON.stringify({ ...r, iz: r.iz.slice(0, 40) }));
  sina('a) eski yürüyüşte köprü ağzı köşesine yönelen yaklaşmaların çoğu takılıyor (karşılaştırma: >= %30 başarısız)', () => {
    const basarisiz = eski.filter((r) => r.girdiZ === null || r.girdiZ > 2).length;
    assert.ok(basarisiz >= eski.length * 0.3, `eski takılma: ${basarisiz}/${eski.length}`);
  });
  for (const aci of [20, 35, 50]) {
    sina(`a) ${aci}° yaklaşma: 2 sn içinde köprüye girer ve karşı uca geçer (huni açık; ${yeni.filter((r) => r.aci === aci).length} deneme)`, () => {
      for (const r of yeni.filter((x) => x.aci === aci)) {
        assert.ok(r.girdiZ !== null && r.girdiZ <= 2, `girmedi: ${JSON.stringify({ ...r, iz: undefined })}`);
        assert.ok(r.bitisZ !== null, `karşı uca geçmedi: ${JSON.stringify({ ...r, iz: undefined })}`);
      }
    });
  }
  // Dağınık kıyı (LAV3a): köprünün yanındaki kara ağızdan 40 px'ten derine girebiliyor; huni o cebe kadar uzanmalı
  const kiyi = await p.evaluate(() => {
    const o = [];
    for (const L of [1, 3]) for (const dikey of [false, true]) {
      const k = __gol(L, dikey); if (!k) continue;
      for (const g of kopruAgizlari(k, game.player.r)) o.push(kopruKiyiDerinligi(k, g));
    }
    return o;
  });
  sina(`a) dağınık kıyı: en derin kara cebi ${Math.max(...kiyi)} px (40 px'ten derin cepler de yukarıdaki yaklaşmalarda geçildi)`, () => {
    assert.ok(Math.max(...kiyi) > 40, `kıyı derinlikleri ${kiyi.join(',')}`);
  });
  sina('d) hiçbir karede suya ya da kuleye girilmez (yeni, bütün yaklaşmalar)', () => {
    assert.equal(yeni.reduce((s, r) => s + r.ihlal, 0), 0);
  });

  // ---- b) köprüden çıkış: şeridin içinden, çıkış ağzına çapraz yürüyen oyuncu köşede takılmaz ----
  await p.evaluate(() => {
    // Oyuncu köprünün orta çizgisinde (yanal ym), çıkış ağzına mesafe px kala; girdi aci derece çapraz; karşı yakada 60 px ileri geçince çıktı
    window.__cik = (k, ters, aci, taraf, ym, mesafe, sure) => {
      const uc = kopruUclari(k), son = ters ? uc[0] : uc[1];
      const ik = ters ? -1 : 1;
      const ax = k.yatay ? [ik, 0] : [0, ik], yn = k.yatay ? [0, 1] : [1, 0];
      const rad = aci * Math.PI / 180;
      const P = game.player;
      P.x = son.x - ax[0] * mesafe + yn[0] * taraf * ym; P.y = son.y - ax[1] * mesafe + yn[1] * taraf * ym;
      game.inputDir.x = Math.cos(rad) * ax[0] + Math.sin(rad) * taraf * yn[0];
      game.inputDir.y = Math.cos(rad) * ax[1] + Math.sin(rad) * taraf * yn[1];
      let cikisZ = null, ihlal = 0;
      for (let z = 0; z < sure * 60; z++) {
        game.ghosts = [];
        update(1 / 60, performance.now());
        if (__ihlal(P.x, P.y, P.r)) ihlal++;
        if ((P.x - son.x) * ax[0] + (P.y - son.y) * ax[1] > 60) { cikisZ = z / 60; break; }
      }
      game.inputDir.x = 0; game.inputDir.y = 0; game._girdi = null; /* KTR1: her deneme durgun başlar */
      return { cikisZ, ihlal, konum: [Math.round(P.x), Math.round(P.y)] };
    };
  });
  const cikis = (huni) => p.evaluate(({ huni }) => {
    __huni(huni);
    const sonuc = [];
    for (const L of [1, 3]) for (const dikey of [false, true]) for (const ters of [false, true]) for (const taraf of [1, -1]) for (const aci of [20, 35, 50]) {
      const k = __gol(L, dikey);
      if (!k) continue;
      sonuc.push({ L, dikey, ters, taraf, aci, ...__cik(k, ters, aci, taraf, 8, 70, 3) });
    }
    __huni(true);
    return sonuc;
  }, { huni });
  const cEski = await cikis(false), cYeni = await cikis(true);
  sonuclar.push(`i çıkış eski: ${cEski.filter((r) => r.cikisZ !== null && r.cikisZ <= 2).length}/${cEski.length}, yeni: ${cYeni.filter((r) => r.cikisZ !== null && r.cikisZ <= 2).length}/${cYeni.length} (2 sn içinde çıkış ağzının 60 px ötesine)`);
  if (GOSTER) for (const r of cYeni.filter((x) => x.cikisZ === null || x.cikisZ > 2 || x.ihlal)) console.log('ÇIKIŞ SORUNLU', JSON.stringify(r));
  sina('b) köprüden çapraz çıkan oyuncu 2 sn içinde çıkış ağzını geçer, takılmaz (20/35/50°, her yön)', () => {
    for (const r of cYeni) assert.ok(r.cikisZ !== null && r.cikisZ <= 2, JSON.stringify(r));
  });
  sina('b) çıkışta da suya ya da kuleye girilmez', () => { assert.equal(cYeni.reduce((s, r) => s + r.ihlal, 0), 0); });
  sina('b) çıkış yürüyüşü eskisinden kötü değil', () => {
    const iyi = (a) => a.filter((r) => r.cikisZ !== null && r.cikisZ <= 2).length;
    assert.ok(iyi(cYeni) >= iyi(cEski), `${iyi(cYeni)} < ${iyi(cEski)}`);
  });

  // ---- c) köprüye yönelmeyen oyuncuya hiçbir etki yok ----
  const c = await p.evaluate(() => {
    const sonuc = { enSapma: 0, deneme: 0, paralelSapma: 0, paralelYanal: 0, dikSapma: 0, kapaliEtki: 0, kapaliDeneme: 0, immuneFark: 0 };
    const aciFark = (ax1, ay1, ax2, ay2) => Math.abs(Math.atan2(ax1 * ay2 - ay1 * ax2, ax1 * ax2 + ay1 * ay2)) * 180 / Math.PI;
    // c1) ızgara: köprüye doğru bileşeni <= 0,2 olan her adım hiç bükülmez (çıkış bölgesi dışında)
    for (const dikey of [false, true]) {
      const k = __gol(3, dikey); if (!k) continue;
      const P = game.player;
      for (const g of kopruAgizlari(k, P.r)) {
        const ax = k.yatay ? 1 : 0, ay = k.yatay ? 0 : 1;
        for (let d = 0; d <= 130; d += 10) for (let e = -150; e <= 150; e += 10) {
          const s = g.sm + g.dis * d;
          P.x = k.yatay ? s : k.c + e; P.y = k.yatay ? k.c + e : s;
          for (let a = 0; a < 360; a += 15) {
            const hx = Math.cos(a * Math.PI / 180), hy = Math.sin(a * Math.PI / 180);
            const cosIcerI = -(hx * ax + hy * ay) * g.dis; // köprüye doğru
            if (cosIcerI > 0.2) continue;
            const [bx, by] = kopruHuniYonu(P, hx * 3, hy * 3);
            sonuc.deneme++;
            sonuc.enSapma = Math.max(sonuc.enSapma, aciFark(hx, hy, bx, by));
          }
        }
      }
    }
    // c2) paralel geçiş: eksene paralel, huni dışında (yanal 110 px) bütün köprü boyunca yürür; yön ve yanal konum değişmez
    {
      const k = __gol(1, false), P = game.player;
      const uc = kopruUclari(k), ax = k.yatay ? [1, 0] : [0, 1], yn = k.yatay ? [0, 1] : [1, 0];
      P.x = uc[0].x - ax[0] * 150 + yn[0] * 170; P.y = uc[0].y - ax[1] * 150 + yn[1] * 170;
      const y0 = k.yatay ? P.y : P.x;
      for (let z = 0; z < 240; z++) {
        game.inputDir.x = ax[0]; game.inputDir.y = ax[1]; game.ghosts = [];
        const [bx, by] = kopruHuniYonu(P, ax[0] * 3, ax[1] * 3);
        sonuc.paralelSapma = Math.max(sonuc.paralelSapma, aciFark(ax[0], ax[1], bx, by));
        update(1 / 60, performance.now());
        sonuc.paralelYanal = Math.max(sonuc.paralelYanal, Math.abs((k.yatay ? P.y : P.x) - y0));
      }
      game.inputDir.x = 0; game.inputDir.y = 0; game._girdi = null; /* KTR1: her deneme durgun başlar */
    }
    // c3) dik geçiş: ağzın 40 px önünde, eksene dik yürür (yanal -120 .. +120); yön değişmez
    {
      const k = __gol(1, false), P = game.player;
      const uc = kopruUclari(k), ax = k.yatay ? [1, 0] : [0, 1], yn = k.yatay ? [0, 1] : [1, 0];
      P.x = uc[0].x - ax[0] * 40 - yn[0] * 120; P.y = uc[0].y - ax[1] * 40 - yn[1] * 120;
      for (let z = 0; z < 200; z++) {
        game.inputDir.x = yn[0]; game.inputDir.y = yn[1]; game.ghosts = [];
        const [bx, by] = kopruHuniYonu(P, yn[0] * 3, yn[1] * 3);
        sonuc.dikSapma = Math.max(sonuc.dikSapma, aciFark(yn[0], yn[1], bx, by));
        update(1 / 60, performance.now());
      }
      game.inputDir.x = 0; game.inputDir.y = 0; game._girdi = null; /* KTR1: her deneme durgun başlar */
    }
    // c4) kapalı yolculuk köprüsüne huni çekmez; su bağışık oyuncuda büküm yok (yürüyüş eskisiyle aynı)
    online.mode = null;
    startGame({ tur: true, ulke: 2 }); __sakin();
    const kk = (koprulerHazir() || []).filter((q) => q.su && q.su.gecit);
    if (kk.length) {
      game.kopruAcik = new Array(game._yolculukDuzen.zones.length).fill(false);
      const P = game.player;
      for (const q of kk.slice(0, 2)) for (const g of kopruAgizlari(q, P.r)) {
        P.x = q.yatay ? g.sm + g.dis * 60 : q.c + 40; P.y = q.yatay ? q.c + 40 : g.sm + g.dis * 60;
        const ax = q.yatay ? 1 : 0, ay = q.yatay ? 0 : 1;
        const [, , et] = kopruHuniYonu(P, -g.dis * ax * 3 + (q.yatay ? 0 : 1.2), -g.dis * ay * 3 + (q.yatay ? 1.2 : 0));
        sonuc.kapaliDeneme++; if (et > 0) sonuc.kapaliEtki++;
      }
    }
    return sonuc;
  });
  sina(`c) köprüye yönelmeyen adım bükülmez (${c.deneme} adım, en büyük sapma ${c.enSapma.toFixed(3)}°)`, () => { assert.ok(c.deneme > 1000); assert.ok(c.enSapma < 2, `sapma ${c.enSapma}`); });
  sina(`c) köprü boyunca paralel yürüyüş (huni dışı, yanal 170 px) saptırılmaz (sapma ${c.paralelSapma.toFixed(3)}°, yanal kayma ${c.paralelYanal.toFixed(2)} px)`, () => { assert.ok(c.paralelSapma < 2); assert.ok(c.paralelYanal < 1); });
  sina(`c) ağzın önünden dik geçen oyuncu saptırılmaz (sapma ${c.dikSapma.toFixed(3)}°)`, () => { assert.ok(c.dikSapma < 2); });
  sina(`c) kapalı yolculuk köprüsüne huni çekmez (${c.kapaliDeneme} deneme, ${c.kapaliEtki} etki)`, () => { assert.equal(c.kapaliEtki, 0); });

  // ---- c') su bağışık oyuncu: huni yok, yürüyüş eskisiyle birebir; seyirci kipi değişmez ----
  const imm = await p.evaluate(() => {
    const iz = (huni) => {
      __huni(huni);
      const k = __gol(1, false), P = game.player; P.waterImmune = true;
      const uc = kopruUclari(k);
      P.x = uc[0].x - 110 + 0; P.y = uc[0].y + 34 + 110 * Math.tan(0.6);
      const sonuc = [];
      for (let z = 0; z < 180; z++) {
        game.inputDir.x = Math.cos(0.6); game.inputDir.y = -Math.sin(0.6); game.ghosts = [];
        update(1 / 60, performance.now()); sonuc.push([P.x, P.y]);
      }
      game.inputDir.x = 0; game.inputDir.y = 0; game._girdi = null; /* KTR1: her deneme durgun başlar */ P.waterImmune = false; __huni(true);
      return sonuc;
    };
    const a = iz(false), b2 = iz(true);
    let fark = 0; for (let i = 0; i < a.length; i++) fark = Math.max(fark, Math.hypot(a[i][0] - b2[i][0], a[i][1] - b2[i][1]));
    // seyirci: hayalet kipinde konum duvarsız uçar (huni karışmaz)
    __gol(1, false); const P = game.player; P.dead = true; const k = game.kopruler[0], uc = kopruUclari(k);
    P.x = uc[0].x - 80; P.y = uc[0].y + 40; game.inputDir.x = 1; game.inputDir.y = -0.3;
    const y0 = P.y; for (let z = 0; z < 30; z++) { game.ghosts = []; update(1 / 60, performance.now()); }
    const seyirci = { dy: P.y - y0, dx: P.x - (uc[0].x - 80) };
    P.dead = false; game.inputDir.x = 0; game.inputDir.y = 0; game._girdi = null; /* KTR1: her deneme durgun başlar */
    return { fark, seyirci };
  });
  sina(`su bağışık oyuncu (waterImmune): yürüyüş huni açıkken eskisiyle aynı (en büyük fark ${imm.fark.toFixed(4)} px)`, () => { assert.ok(imm.fark < 1e-6); });
  sina('seyirci (spectator): yönü bozulmaz (oran dy/dx = -0,3)', () => { assert.ok(Math.abs(imm.seyirci.dy / imm.seyirci.dx + 0.3) < 0.02, JSON.stringify(imm.seyirci)); });

  // ---- yolculuk (Dünya Turu) geçit köprüsü: kule köşelerinden köprüye girer ve çıkar ----
  const gecit = await p.evaluate(() => {
    const sonuc = [];
    for (const huni of [false, true]) {
      __huni(huni);
      for (const ulke of [2, 6]) {
        online.mode = null; startGame({ tur: true, ulke }); __sakin();
        game.kopruAcik = new Array(game._yolculukDuzen.zones.length).fill(true);
        const gk = (koprulerHazir() || []).filter((q) => q.su && q.su.gecit).slice(0, 2);
        for (const k of gk) for (const aci of [20, 35]) for (const taraf of [1, -1]) { // 50°: kule yanağının üstünden (kule dikdörtgeni) geçen çizgi ağza değil kule üst yüzüne varır; huninin işi değil
          game.walls = []; // yalnız köprü, kule ve su sınanır (çevredeki süs duvarları yaklaşmayı kesmesin)
          const P = game.player; P.hp = 3; P.invuln = 1e9; P.dusus = null;
          // Çizgi, kule dış kenarında (ağız) orta çizgiden 55 px yanalda kesişir: kule yanağının köşesi
          const off = k.a - kopruAgizlari(k, P.r)[0].sm;
          const r = __yaklas(k, false, aci, taraf, 55 - off * Math.tan(aci * Math.PI / 180), 110 + off, 8);
          if (r.gecersiz) continue;
          sonuc.push({ huni, ulke, aci, taraf, girdiZ: r.girdiZ, bitisZ: r.bitisZ, ihlal: r.ihlal });
        }
      }
    }
    __huni(true);
    return sonuc;
  });
  const gE = gecit.filter((r) => !r.huni), gY = gecit.filter((r) => r.huni);
  sonuclar.push(`i geçit köprüsü eski: ${gE.filter((r) => r.girdiZ !== null && r.girdiZ <= 2.5).length}/${gE.length} girdi, yeni: ${gY.filter((r) => r.girdiZ !== null && r.girdiZ <= 2.5).length}/${gY.length} girdi`);
  if (GOSTER) for (const r of gY.filter((x) => x.girdiZ === null || x.girdiZ > 2.5 || x.bitisZ === null)) console.log('GEÇİT SORUNLU', JSON.stringify(r));
  sina('geçit köprüsü: kule köşesine yönelen yaklaşmaların hepsi 2,5 sn içinde köprüye girer ve karşıya geçer; kuleye girilmez', () => {
    assert.ok(gY.length >= 6, `deneme az: ${gY.length}`);
    for (const r of gY) { assert.ok(r.girdiZ !== null && r.girdiZ <= 2.5 && r.bitisZ !== null, JSON.stringify(r)); assert.equal(r.ihlal, 0, JSON.stringify(r)); }
  });
  sina('geçit köprüsü: yeni yürüyüş eskisinden kötü değil', () => {
    const iyi = (a) => a.filter((r) => r.girdiZ !== null && r.girdiZ <= 2.5 && r.bitisZ !== null).length;
    assert.ok(iyi(gY) >= iyi(gE));
  });

  // ---- e) bot: ağza çapraz yaklaşırken de ışınlanmadan karşıya geçer, suya girmez ----
  const bot = await p.evaluate(() => {
    window.__botYap = (x, y) => ({ x, y, r: 18, hp: 6, maxHp: 6, walkTimer: 0, lastFire: 0, aimRaise: 0, shootRecoil: 0, hitFlash: 0, stuck: 0,
      sonMesafe: 1e9, ilerlemeSure: 0, kopru: null, kopruAsama: 0, isinlanma: 0 });
    const sonuc = [];
    for (const L of [1, 3]) for (const dikey of [false, true]) for (const ters of [false, true]) for (const yan of [70, -110]) {
      const k = __gol(L, dikey);
      if (!k) continue;
      const uc = kopruUclari(k), bas = ters ? uc[1] : uc[0], son = ters ? uc[0] : uc[1], ik = ters ? -1 : 1;
      const ax = k.yatay ? [ik, 0] : [0, ik], yn = k.yatay ? [0, 1] : [1, 0];
      const P = game.player; P.x = son.x + ax[0] * 110; P.y = son.y + ax[1] * 110;
      game.bot = __botYap(bas.x - ax[0] * 110 + yn[0] * yan, bas.y - ax[1] * 110 + yn[1] * yan); game.bot2 = null;
      const B = game.bot; let suda = 0, adimEn = 0, ihlal = 0;
      for (let z = 0; z < 16 * 60; z++) {
        game.ghosts = []; const x0 = B.x, y0 = B.y, ts = B.isinlanma;
        update(1 / 60, performance.now());
        if (B.isinlanma === ts) adimEn = Math.max(adimEn, Math.hypot(B.x - x0, B.y - y0));
        if (enYakinSu(B.x, B.y).d < -10 && !koprudeMi(B.x, B.y)) suda++;
        if (botEngel(B.x, B.y, B.r)) ihlal++;
      }
      sonuc.push({ L, dikey, ters, yan, isinlanma: B.isinlanma, suda, ihlal, adimEn, dp: Math.round(Math.hypot(P.x - B.x, P.y - B.y)) });
    }
    game.bot = null;
    return sonuc;
  });
  sina(`e) bot ağza çapraz yaklaşırken ışınlanmadan karşıya geçer, suya girmez (${bot.length} deneme)`, () => {
    assert.ok(bot.length >= 12, `deneme az: ${bot.length}`);
    for (const r of bot) { assert.equal(r.isinlanma, 0, JSON.stringify(r)); assert.equal(r.suda, 0, JSON.stringify(r)); assert.ok(r.dp <= 110, JSON.stringify(r)); assert.ok(r.adimEn < 10, JSON.stringify(r)); }
  });

  // ---- f) sayfa hatası; Math.random yok ----
  const kaynak = fs.readFileSync(path.join(WWW, 'kopru.js'), 'utf8');
  const huniKod = kaynak.slice(kaynak.indexOf('KPR2: köprü ağızlarında huni'), kaynak.indexOf('function kopruUclari'));
  sina('f) huni kodunda Math.random ve performance.now yok (belirleyici, dt\'den bağımsız)', () => { assert.equal(/Math\.random|performance\.now|Date\.now/.test(huniKod), false); });
  sina('f) sayfa hatası yok', () => { assert.deepEqual(hatalar, []); });
} catch (e) {
  sonuclar.push(`✗ akış yarıda kaldı: ${e.stack.split('\n').slice(0, 3).join(' | ')}`);
} finally {
  await b.close();
  sunucu.close();
}
sonuclar.forEach((s) => console.log(s));
const kalan = sonuclar.filter((s) => s.startsWith('✗'));
assert.equal(kalan.length, 0, `${kalan.length} sınama başarısız`);
console.log(`TAMAM: ${sonuclar.length} sınama`);
