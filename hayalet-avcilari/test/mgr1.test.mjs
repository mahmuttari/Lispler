// Hayalet Avcıları MGR1 + MGR2: mağaralar (magara.js + game.js kancaları); MGR2: küçük odalar ve dar dehlizler.
// Çalıştırma: node test/mgr1.test.mjs   (ekran görüntüleri: MGR1_EKRAN klasörü)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.m4a': 'audio/mp4' };
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;
const SS = process.env.MGR1_EKRAN || '';
if (SS) fs.mkdirSync(SS, { recursive: true });
const sonuclar = [], hatalar = [];
function ok(ad, kosul, ek = '') { sonuclar.push(`${kosul ? '✓' : '✗'} ${ad}${kosul ? '' : ' ' + ek}`); }
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
try {
  const p = await b.newPage({ viewport: { width: 844, height: 390 } });
  p.on('pageerror', (e) => hatalar.push(e.message + ' @ ' + String(e.stack).split('\n').slice(1, 3).join(' ')));
  await p.addInitScript(() => {
    localStorage.setItem('hayaletAvcilariDil', 'tr');
    localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load', timeout: 150000 }); // binlerce resim önden iner
  await p.waitForTimeout(1500);
  await p.evaluate(() => {
    window.__bas = (lv) => {
      if (game.running) endGame(false);
      online.mode = null; startGame(); game.paused = true;
      game.level = lv; game.ghosts = []; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9;
      return MAGARA_TEST.durum();
    };
    // gerçek update() karesi (kancalarla birlikte); yalnız eşzamanlı döngü, RAF araya girmez
    window.__adim = (sn, her) => {
      game.paused = false;
      const dt = 1 / 60;
      for (let t = 0; t < sn; t += dt) { if (her) her(); update(dt, performance.now()); }
      game.paused = true;
    };
    window.__git = (x, y) => { game.player.x = x; game.player.y = y; };
  });

  const MAGARA_W = await p.evaluate(() => MAGARA_TEST.MAGARA.C * MAGARA_TEST.MAGARA.NX);
  // 1) Hangi bölümler
  const bs = await p.evaluate(() => [1, 2, 3, 4, 5, 6, 9, 12, 13].filter((n) => MAGARA_TEST.bolumSayisi(n)));
  ok('mağara bölümleri iki bölümde bir: 2, 4, 6, 12 (MGR7)', JSON.stringify(bs) === '[2,4,6,12]', JSON.stringify(bs));

  // 2) Ağız kurulur, yeri belirlenimli; mağarasız bölümde yok
  const agiz = await p.evaluate(() => {
    __bas(3); __adim(0.05); const yok = MAGARA_TEST.durum().agiz;
    __bas(4); __adim(0.05); const a = MAGARA_TEST.durum().agiz;
    __bas(4); __adim(0.05); const b = MAGARA_TEST.durum().agiz;
    return { yok, a: a && [Math.round(a.x), Math.round(a.y), a.tur], b: b && [Math.round(b.x), Math.round(b.y)] };
  });
  ok('2. bölümde mağara yok', agiz.yok === null, JSON.stringify(agiz));
  ok('4. bölümde mağara ağzı var', !!agiz.a, JSON.stringify(agiz));
  ok('ağız yeri her seferinde aynı', agiz.a && agiz.b && agiz.a[0] === agiz.b[0] && agiz.a[1] === agiz.b[1], JSON.stringify(agiz));

  if (SS) {
    await p.evaluate(() => { const a = MAGARA_TEST.durum().agiz; __git(a.nokta.x, a.nokta.y + 120); __adim(0.3); render(); });
    await p.screenshot({ path: path.join(SS, '1-agiz.png') });
  }

  // 3) Giriş: dış dünya bekler, iç dünyaya geçilir
  const gir = await p.evaluate(() => {
    const S = MAGARA_TEST.durum(), a = S.agiz;
    const disW = game.worldW, disDuvar = game.walls, disSandik = game.sandiklar, disLv = game.levelTimer, disBoss = game.bossSpawnTimer;
    __git(a.nokta.x, a.nokta.y); __adim(0.6);
    const yarim = MAGARA_TEST.durum().ic;
    __adim(1.4);
    const ic = MAGARA_TEST.durum().ic, P = game.player;
    const icDuvarda = collidesWalls(P.x, P.y, P.r);
    const uzakUyur = game.ghosts.length > 0 && game.ghosts.filter((g) => Math.hypot(g.x - P.x, g.y - P.y) > 700).every((g) => g.speed === 0 && g._magUyku);
    const lv1 = game.levelTimer; __adim(2); const lv2 = game.levelTimer;
    return { yarim: !!yarim, ic: !!ic, w: game.worldW, disW, ayniDuvar: game.walls === disDuvar, sakli: ic && ic.disari.walls === disDuvar && ic.disari.sandiklar === disSandik,
      uzakUyur, icW: MAGARA_TEST.MAGARA.C * MAGARA_TEST.MAGARA.NX, icDuvarda, lvDurur: lv1 === lv2, bossDurur: game.bossSpawnTimer === disBoss, disLv, lv1 };
  });
  ok('ağızda 0,6 sn durmak yetmez', gir.yarim === false, JSON.stringify(gir));
  ok('ağızda durunca mağaraya girilir', gir.ic && gir.w === gir.icW && gir.w !== gir.disW, JSON.stringify(gir));
  ok('dış dünya saklanır (duvar, sandıklar)', gir.sakli && !gir.ayniDuvar, JSON.stringify(gir));
  ok('avcı mağarada duvar içinde değil', gir.icDuvarda === false, JSON.stringify(gir));
  ok('mağaradayken bölüm sayacı ve boss sayacı bekler', gir.lvDurur && gir.bossDurur, JSON.stringify(gir));

  if (SS) { await p.evaluate(() => { __adim(1.5); document.querySelectorAll('#toast,.toast').forEach((e) => { e.style.visibility = 'hidden'; }); const Y = MAGARA_TEST.durum().ic.Y, k = Y.koridorlar[0], A = Y.odalar[k.a], B = Y.odalar[k.b]; __git(((A.x + A.w / 2 + B.x + B.w / 2) / 2) * Y.C, ((A.y + A.h / 2 + B.y + B.h / 2) / 2) * Y.C); if (collidesWalls(game.player.x, game.player.y, game.player.r)) { const s = freeSpot(game.player.x, game.player.y, game.player.r); __git(s.x, s.y); } __adim(0.8); render(); }); await p.screenshot({ path: path.join(SS, '2-ic.png') }); }

  if (SS) {
    const url = await p.evaluate(() => MAGARA_TEST.durum().ic.tuval.toDataURL('image/png'));
    fs.writeFileSync(path.join(SS, '4-yerlesim.png'), Buffer.from(url.split(',')[1], 'base64'));
    await p.waitForTimeout(1500);
    const url2 = await p.evaluate(() => { // tüm harita süsleriyle (sis yok)
      const ic = MAGARA_TEST.durum().ic, Y = ic.Y, t = document.createElement('canvas'); t.width = Y.W / 2; t.height = Y.H / 2;
      const c = t.getContext('2d'); c.scale(0.5, 0.5); c.drawImage(ic.tuval, 0, 0, Y.W, Y.H);
      magaraSusCiz(c, ic); magaraKayaCiz(c, false); magaraKayaCiz(c, true);
      return t.toDataURL('image/png');
    });
    fs.writeFileSync(path.join(SS, '5-harita.png'), Buffer.from(url2.split(',')[1], 'base64'));
  }
  // 4) Yerleşim: belirlenimli, ulaşılır, dar; duvarlar kayayı tam kaplar
  const yer = await p.evaluate(() => {
    const rnd = (k) => { let h = 2166136261; const s = 'sinama|' + k; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0; return h / 4294967296; };
    const A = MAGARA_TEST.yerlesim(rnd), B = MAGARA_TEST.yerlesim(rnd), Y = MAGARA_TEST.durum().ic.Y;
    const ayni = A.hucre.length === B.hucre.length && A.hucre.every((v, i) => v === B.hucre[i]);
    const ulasilir = Y.odalar.every((o) => o.uzak >= 0);
    let yurunur = 0; for (const v of Y.hucre) yurunur += v;
    const enBuyuk = Math.max(...Y.odalar.map((o) => o.w * o.h));
    const D = MAGARA_TEST.duvarlarIzgara(Y);
    let hata = 0;
    for (let y = 0; y < Y.ny; y++) for (let x = 0; x < Y.nx; x++) {
      const px = (x + 0.5) * Y.C, py = (y + 0.5) * Y.C;
      const icinde = D.some((r) => px > r.x && px < r.x + r.w && py > r.y && py < r.y + r.h);
      if (icinde !== (Y.hucre[y * Y.nx + x] === 0)) hata++;
    }
    return { ayni, oda: Y.odalar.length, ulasilir, oran: yurunur / Y.hucre.length, enBuyuk, hata, duvar: D.length };
  });
  ok('yerleşim belirlenimli', yer.ayni, JSON.stringify(yer));
  ok('en az 6 oda, hepsi başlangıçtan yürünerek ulaşılır', yer.oda >= 6 && yer.ulasilir, JSON.stringify(yer));
  ok('dehlizler dar: yürünür alan %35 altı, oda 6x5 hücreyi geçmez', yer.oran < 0.35 && yer.enBuyuk <= 30, JSON.stringify(yer));
  ok('duvar kutuları kaya hücrelerini tam kaplar', yer.hata === 0, JSON.stringify(yer));

  const sus = await p.evaluate(() => {
    const ic = MAGARA_TEST.durum().ic, say = (f) => ic.suslar.filter(f).length;
    const dikili = ic.kayalar.filter((k) => k.sus), duvarda = dikili.filter((k) => game.walls.includes(k.duvar)).length;
    const turlu = new Set(ic.suslar.map((s) => s.sus).concat(dikili.map((k) => k.sus)));
    const P = game.player, yol = dikili.every((k) => true);
    return { ag: say((s) => s.kose), sarkit: say((s) => s.sarkit), dehliz: ic.dehlizler.length, dikili: dikili.length, duvarda, cesit: turlu.size, tur: ic.tur };
  });
  ok('süsler kurulur: örümcek ağı, sarkıt, dehliz, dikit/türe özgü süs', sus.ag > 0 && sus.sarkit > 0 && sus.dehliz > 0 && sus.dikili > 0 && sus.duvarda === sus.dikili, JSON.stringify(sus));
  const susBolum = await p.evaluate(() => {
    const ic = MAGARA_TEST.durum().ic, Y = ic.Y, L0 = game.level, imza = () => JSON.stringify(MAGARA_TEST.suslar(Y, ic.tur, ic.hazineler, []).duz.map((s) => [Math.round(s.x), Math.round(s.y)]));
    const a = imza(), b = imza(); game.level = 15; const c = imza(); game.level = L0;
    return { ayni: a === b, farkli: a !== c };
  });
  ok('süsler belirlenimli ve bölüme göre değişir', susBolum.ayni && susBolum.farkli, JSON.stringify(susBolum));

  const sis = await p.evaluate(() => {
    const ic = MAGARA_TEST.durum().ic, Y = ic.Y, P = game.player, C = Y.C;
    render();
    const al = (x, y) => ic.sis.v.data[(Math.floor(y / C) * Y.nx + Math.floor(x / C)) * 4 + 3];
    const uzakOda = Y.odalar[Y.son], ux = (uzakOda.x + uzakOda.w / 2) * C, uy = (uzakOda.y + uzakOda.h / 2) * C;
    const yakin = al(P.x, P.y), uzak = al(ux, uy), x0 = P.x, y0 = P.y;
    __git(ux, uy); __adim(0.1, () => { game.player.hp = game.player.maxHp; }); render();
    const simdi = al(ux, uy), eski = al(x0, y0);
    __git(x0, y0); __adim(0.1); render();
    return { yakin, uzak, simdi, eski };
  });
  ok('karanlık: görülmemiş yer kapkara, avcının çevresi aydınlık, gezilen yer loş', sis.uzak === 255 && sis.yakin === 0 && sis.simdi === 0 && sis.eski > 60 && sis.eski < 255, JSON.stringify(sis));

  const simetri = await p.evaluate(() => {
    const ic = MAGARA_TEST.durum().ic, Y = ic.Y, C = Y.C, a = MAGARA_TEST.suslar(Y, ic.tur, ic.hazineler, []), b = MAGARA_TEST.suslar(Y, ic.tur, ic.hazineler, []);
    let bozuk = 0; // her odadaki dikili süsler odanın dikey eksenine göre ayna çiftleri olmalı
    Y.odalar.forEach((o) => {
      const ex = (o.x + o.w / 2) * C, ic2 = a.dikili.filter((d) => d.x > o.x * C && d.x < (o.x + o.w) * C && d.y > o.y * C && d.y < (o.y + o.h) * C);
      for (const d of ic2) if (!ic2.some((e) => e.sus === d.sus && Math.abs(e.y - d.y) < 1 && Math.abs((e.x - ex) + (d.x - ex)) < 1)) bozuk++;
    });
    return { bozuk, ayni: JSON.stringify(a) === JSON.stringify(b), dikili: a.dikili.length };
  });
  ok('süsler kurallı: odalarda ayna simetrisi, aynı mağarada hep aynı yer', simetri.bozuk === 0 && simetri.ayni && simetri.dikili > 0, JSON.stringify(simetri));

  // 5) Uyuyan odalar: odaya girince o oda uyanır, uzak oda uyur
  const uyku = await p.evaluate(() => {
    const ic = MAGARA_TEST.durum().ic, Y = ic.Y;
    const duvarda = game.ghosts.filter((g) => collidesWalls(g.x, g.y, g.r)).length;
    const odalar = [...new Set(game.ghosts.filter((g) => !g.magaraBekci).map((g) => g.oda))];
    const hedef = odalar[0], R = Y.odalar[hedef];
    const uzak = odalar.filter((i) => i !== hedef).sort((a, b) => Math.hypot(Y.odalar[b].x - R.x, Y.odalar[b].y - R.y) - Math.hypot(Y.odalar[a].x - R.x, Y.odalar[a].y - R.y))[0];
    __git((R.x + R.w / 2) * Y.C, (R.y + R.h / 2) * Y.C);
    __adim(0.2, () => { game.player.hp = game.player.maxHp; });
    const o = game.ghosts.filter((g) => g.oda === hedef), u = game.ghosts.filter((g) => g.oda === uzak);
    return { duvarda, n: game.ghosts.length, uyandi: o.length > 0 && o.every((g) => g.speed > 0), uzakUyur: u.length > 0 && u.every((g) => g.speed === 0) };
  });
  ok('girişte uzak odalardaki hayaletler uyur', gir.uzakUyur, JSON.stringify(gir));
  ok('hayaletler duvar içinde değil', uyku.duvarda === 0, JSON.stringify(uyku));
  ok('odaya girince o oda uyanır, uzak oda uyumaya devam eder', uyku.uyandi && uyku.uzakUyur, JSON.stringify(uyku));

  if (SS) {
    await p.evaluate(() => { document.querySelectorAll('#toast,.toast,[class*=seri],[id*=seri],[class*=popup],[id*=popup]').forEach((e) => { e.style.visibility = 'hidden'; }); __adim(0.5, () => { game.player.hp = game.player.maxHp; }); render(); });
    await p.screenshot({ path: path.join(SS, '3-oda.png') });
  }
  // 6) Oda oda temizlik, bekçi, sandık
  const dalga = await p.evaluate(() => {
    const ic = MAGARA_TEST.durum().ic, Y = ic.Y, gorulen = new Set(); let bekci = false;
    const sira = Y.odalar.map((o, i) => i).filter((i) => i !== Y.son).concat([Y.son]);
    for (const i of sira) {
      const o = Y.odalar[i];
      __git((o.x + (i === Y.son ? 0.8 : o.w / 2)) * Y.C, (o.y + o.h / 2) * Y.C + 1); // bekçi odasında sandığın (orta) uzağında dur
      __adim(1.2, () => {
        game.player.hp = game.player.maxHp;
        for (const g of game.ghosts) {
          if (g._magUyku) continue;
          if (g.magaraBekci) bekci = true;
          gorulen.add(g);
          g._yas = (g._yas || 0) + 1;
          if (g._yas > 20) g.hp = 0; // uyandıktan 1/3 sn sonra vurulmuş say
        }
      });
    }
    const dehliz0 = ic.dehlizler.reduce((t, d) => t + d.kalan, 0);
    __adim(30, () => { // dehlizlerin ek hayaletleri tükenene kadar
      game.player.hp = game.player.maxHp;
      for (const g of game.ghosts) { if (g._magUyku) continue; gorulen.add(g); g._yas = (g._yas || 0) + 1; if (g._yas > 20) g.hp = 0; }
    });
    return { dehliz: ic.dehlizler.length, dehliz0, dehlizSon: ic.dehlizler.reduce((t, d) => t + d.kalan, 0), temiz: ic.temiz, sandik: !!ic.sandik, toplam: gorulen.size, bekci, oda: Y.odalar.length, kalan: game.ghosts.length };
  });
  ok('bütün odalar ve bekçi temizlenince mağara temiz', dalga.temiz && dalga.bekci && dalga.toplam >= (dalga.oda - 2) * 2 + 1, JSON.stringify(dalga));
  ok('hazine sandığı belirir', dalga.sandik, JSON.stringify(dalga));
  ok('dehlizler var ve ek hayaletleri çıkıp tükenir', dalga.dehliz > 0 && dalga.dehlizSon === 0 && dalga.toplam > (dalga.oda - 2) * 2 + 1, JSON.stringify(dalga));

  // 7) Hazine yığını, sandık, bekçi odasındaki çıkış
  const cik = await p.evaluate(() => {
    const S = MAGARA_TEST.durum(), ic = S.ic;
    const para0 = game.runPara, elmas0 = game.runElmas, h = ic.hazineler[0]; h.kirik = false; game.pickups = []; __git(h.x, h.y); __adim(0.1); // oda gezisinde kırılmış olabilir: yeniden kur __adim(1.5);
    const yigin = h.kirik, pikap1 = game.runPara - para0 + game.pickups.length;
    __git(ic.sandik.x, ic.sandik.y + 10); __adim(1.5);
    const acik = ic.sandik.acik, cikis = ic.cikisAcik; __adim(3); const pikap2 = game.runPara - para0 + (game.runElmas - elmas0) * 100 + game.pickups.length;
    const c2 = !!ic.cikis2; __git(ic.cikis2.x, ic.cikis2.y); __adim(1.2);
    const dis = MAGARA_TEST.durum();
    return { c2, P: [Math.round(game.player.x), Math.round(game.player.y)], N: [Math.round(magaraCikisAgzi(dis).nokta.x), Math.round(magaraCikisAgzi(dis).nokta.y)], girdigi: Math.round(Math.hypot(game.player.x - dis.agizlar[dis.giris].nokta.x, game.player.y - dis.agizlar[dis.giris].nokta.y)), yigin, pikap1, acik, cikis, pikap2, disarida: !dis.ic, w: game.worldW, temiz: dis.temiz, uzak: Math.hypot(game.player.x - magaraCikisAgzi(dis).nokta.x, game.player.y - magaraCikisAgzi(dis).nokta.y) };
  });
  ok('hazine yığınına dokununca kırılır, para düşer', cik.yigin && cik.pikap1 > 0, JSON.stringify(cik));
  ok('sandık açılır, ganimet düşer, çıkış açılır', cik.acik && cik.cikis && cik.pikap2 > cik.pikap1, JSON.stringify(cik));
  ok('bekçi odasındaki çıkıştan dışarı çıkılır, dünya geri gelir', cik.c2 && cik.disarida && cik.w !== MAGARA_W, JSON.stringify(cik));
  ok('çıkışta avcı öbür ağzın önünde, mağara temiz', cik.temiz && cik.uzak < 120 && cik.girdigi > 250, JSON.stringify(cik));

  const tekrar = await p.evaluate(() => { const a = MAGARA_TEST.durum().agiz; __git(a.nokta.x + 200, a.nokta.y + 200); __adim(0.2); __git(a.nokta.x, a.nokta.y); __adim(2.5); return !!MAGARA_TEST.durum().ic; });
  ok('temizlenen mağaraya yeniden girilmez', tekrar === false);

  // 8) Erken çıkış (tünelden) ve yeni oyun
  const erken = await p.evaluate(() => {
    __bas(6); __adim(0.05); const S = MAGARA_TEST.durum(), a = S.agiz;
    __git(a.nokta.x, a.nokta.y); __adim(2);
    const icerde = !!MAGARA_TEST.durum().ic, ic = MAGARA_TEST.durum().ic;
    __git(ic.tunel.x, ic.tunel.y - 150); __adim(3.2); __git(ic.tunel.x, ic.tunel.y); __adim(1.2);
    const cikti = !MAGARA_TEST.durum().ic, temiz = MAGARA_TEST.durum().temiz;
    __git(a.nokta.x + 200, a.nokta.y + 200); __adim(0.2); __git(a.nokta.x, a.nokta.y); __adim(2); const yeniden = !!MAGARA_TEST.durum().ic;
    __bas(1); __adim(0.05);
    return { icerde, cikti, temiz, yeniden, yeniOyunDisarida: !MAGARA_TEST.durum().ic && game.worldW !== MAGARA_TEST.MAGARA.C * MAGARA_TEST.MAGARA.NX };
  });
  ok('erken çıkılabilir, mağara temiz sayılmaz ve yeniden girilir', erken.icerde && erken.cikti && !erken.temiz && erken.yeniden, JSON.stringify(erken));
  ok('yeni oyun mağaradan dış dünyada başlar', erken.yeniOyunDisarida, JSON.stringify(erken));

  // 8b) MGR5: yürüyen böcekler ve mağara hayvanları; MGB1: ezilmez, dokununca bilgi kartı
  const can = await p.evaluate(() => {
    __bas(6); __adim(0.05); const a = MAGARA_TEST.durum().agiz;
    __git(a.nokta.x, a.nokta.y); __adim(2);
    const ic = MAGARA_TEST.durum().ic, Y = ic.Y;
    const birlesim = new Set(); for (const t of ['kristal', 'buz', 'lav', 'maden', 'orman']) MAGARA_TEST.canliHavuz(t).forEach((n) => birlesim.add(n));
    const adet = ic.canlilar.length, cesit = new Set(ic.canlilar.map((c) => c.tip)).size, ilk = ic.canlilar.map((c) => [c.x, c.y]);
    __git(ic.tunel.x, ic.tunel.y - 30); __adim(4);
    const yurur = (x, y) => { const ix = Math.floor(x / Y.C), iy = Math.floor(y / Y.C); return Y.hucre[iy * Y.nx + ix] === 1; };
    const icerde = ic.canlilar.every((c) => yurur(c.x, c.y));
    const kipirdadi = ic.canlilar.filter((c, i) => ilk[i] && Math.hypot(c.x - ilk[i][0], c.y - ilk[i][1]) > 20).length;
    let basilan = 0;
    for (const c of ic.canlilar.filter((c) => c.cevik <= 0.15).slice(0, 4)) {
      for (let k = 0; k < 40; k++) { __git(c.x - 40 + k * 2, c.y); __adim(1 / 60); if (c.temas) { basilan++; break; } }
    }
    return { adet, cesit, birlesim: birlesim.size, icerde, kipirdadi, basilan, sonra: ic.canlilar.length };
  });
  ok('mağarada en az 22 canlı, en az 20 çeşit; tüm mağaralarda 24 çeşit', can.adet >= 22 && can.cesit >= 20 && can.birlesim >= 24, JSON.stringify(can));
  ok('canlılar yürür ve hep yürünür zeminde kalır', can.icerde && can.kipirdadi >= can.adet / 3, JSON.stringify(can));
  ok('üstüne basılan canlı ezilmez, hiçbiri eksilmez', can.basilan >= 1 && can.sonra === can.adet, JSON.stringify(can));
  const bil = await p.evaluate(() => {
    const ic = MAGARA_TEST.durum().ic, c = ic.canlilar[0], bos = magaraDokun(-500, -500, 1);
    const once = [game.score, game.coins, game.player.hp, game.ghostsCaught].join();
    const v = game.viewScale || 1; game.camera.x = c.x - 200 / v; game.camera.y = c.y - 150 / v; const tip = c.tip;
    game.paused = false; game.canvas.dispatchEvent(new PointerEvent('pointerdown', { clientX: 200, clientY: 150, bubbles: true })); game.paused = true;
    const el = document.getElementById('mag-bilgi');
    const r = { bos, acik: !!el && el.classList.contains('show'), dogru: !!el && Number(el.dataset.tip) === tip, selam: c.selam > 0, ayni: once === [game.score, game.coins, game.player.hp, game.ghostsCaught].join(),
      tam: Object.keys(MAGARA_TEST.CANLI).every((n) => MAGARA_BILGI[n] && MAGARA_BILGI[n][1].length > 20 && MAGARA_BILGI_KAYNAK[n]),
      ceviri: Object.values(MAGARA_BILGI).flat().every((m) => ['en', 'es', 'zh', 'hi', 'ar'].every((d) => I18N[d][m])) };
    magaraBilgiKapat(); r.kapandi = !el.classList.contains('show'); return r;
  });
  ok('MGB1: canlıya dokununca doğru bilgi kartı açılır, canlı zıplar, puan ve can değişmez; 24 bilgi 5 dile çevrili', !bil.bos && bil.acik && bil.dogru && bil.selam && bil.ayni && bil.tam && bil.ceviri && bil.kapandi, JSON.stringify(bil));

  // 9) Çevrimiçinde hiçbir şey yok
  const cev = await p.evaluate(() => {
    __bas(4); online.mode = 'host'; const once = MAGARA_TEST.durum();
    magaraGuncelle(0.1); const sonra = MAGARA_TEST.durum();
    online.mode = null;
    return { ayni: once === sonra, kapali: once === null || !once.agiz || once === sonra };
  });
  ok('çevrimiçinde mağara kurulmaz/güncellenmez', cev.ayni, JSON.stringify(cev));
  // 10) MGR7: duyuru, kenar işareti, çubuk simgesi
  const m7 = await p.evaluate(() => {
    const yaz = []; const eski = window.showToast; window.showToast = (m) => { yaz.push(String(m)); };
    __bas(4); __adim(0.5); const erken = yaz.some((m) => /gizli bir mağara/.test(m));
    __adim(2.5); const duyuru = yaz.filter((m) => /gizli bir mağara/.test(m)).length;
    __adim(3); const birKez = yaz.filter((m) => /gizli bir mağara/.test(m)).length;
    __bas(3); yaz.length = 0; __adim(3); const yok = yaz.some((m) => /gizli bir mağara/.test(m));
    window.showToast = eski;
    __bas(4); __adim(0.1);
    const S = MAGARA_TEST.durum(), cv = document.querySelector('canvas'), ctx = cv.getContext('2d');
    const ciz = () => { MAGARA_TEST.kenarSifirla(); game.paused = false; magaraKenarCiz(ctx); game.paused = true; return MAGARA_TEST.kenar(); };
    const uzak = ciz();
    __git(S.agiz.nokta.x, S.agiz.nokta.y + 120); __adim(0.3); const yakin = ciz();
    const cubuk = document.getElementById('yc-cubuk') || document.createElement('div');
    const pct = (x) => x / game.worldW * 100;
    magaraCubukGuncelle(cubuk, pct); const el = cubuk.querySelector('.yc-magara');
    const cub = el ? { sol: parseFloat(el.style.left), resim: !!el.dataset.k } : null;
    const gercek = !!document.querySelector('#yc-cubuk .yc-magara');
    S.temiz = true; magaraCubukGuncelle(cubuk, pct); const kalkti = !cubuk.querySelector('.yc-magara'); const bitince = ciz();
    return { erken, duyuru, birKez, yok, uzak, yakin, W: game.W, cub, ax: pct(S.agiz.x), gercek, kalkti, bitince };
  });
  ok('MGR7: mağaralı bölümde birkaç sn sonra bir kez "gizli bir mağara var" yazısı; mağarasız bölümde yok', !m7.erken && m7.duyuru === 1 && m7.birKez === 1 && !m7.yok, JSON.stringify(m7));
  ok('MGR7: ağız ekran dışındayken sağ kenarda işaret, ağız görününce yok', m7.uzak && m7.uzak.x > m7.W / 2 && Math.abs(m7.uzak.aci) < 1.2 && !m7.yakin, JSON.stringify([m7.uzak, m7.yakin]));
  ok('MGR7: çubukta ağzın yerinde mağara simgesi (ağız resmiyle), oyunun çubuğunda da', m7.cub && Math.abs(m7.cub.sol - m7.ax) < 1 && m7.cub.resim && m7.gercek, JSON.stringify(m7.cub) + ' gercek=' + m7.gercek);
  ok('MGR7: mağara bitince simge ve kenar işareti kalkar', m7.kalkti && !m7.bitince, JSON.stringify([m7.kalkti, m7.bitince]));
  const kod = fs.readFileSync(path.join(WWW, 'magara.js'), 'utf8');
  ok('kod Math.random kullanmaz', !/Math\.random/.test(kod));
} finally {
  await b.close(); sunucu.close();
}
ok('sayfa hatası yok', hatalar.length === 0, hatalar.slice(0, 3).join(' | '));
console.log(sonuclar.join('\n'));
const bas = sonuclar.filter((s) => s.startsWith('✓')).length;
console.log(`\nMGR1: ${bas}/${sonuclar.length}`);
process.exit(bas === sonuclar.length ? 0 : 1);
