// Hayalet Avcıları MGR1: mağaralar (magara.js + game.js kancaları).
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
  await p.goto(adres, { waitUntil: 'load' });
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

  // 1) Hangi bölümler
  const bs = await p.evaluate(() => [1, 2, 3, 4, 5, 6, 9, 12, 13].filter((n) => MAGARA_TEST.bolumSayisi(n)));
  ok('mağara bölümleri 3, 6, 9, 12', JSON.stringify(bs) === '[3,6,9,12]', JSON.stringify(bs));

  // 2) Ağız kurulur, yeri belirlenimli; mağarasız bölümde yok
  const agiz = await p.evaluate(() => {
    __bas(2); __adim(0.05); const yok = MAGARA_TEST.durum().agiz;
    __bas(3); __adim(0.05); const a = MAGARA_TEST.durum().agiz;
    __bas(3); __adim(0.05); const b = MAGARA_TEST.durum().agiz;
    return { yok, a: a && [Math.round(a.x), Math.round(a.y), a.tur], b: b && [Math.round(b.x), Math.round(b.y)] };
  });
  ok('2. bölümde mağara yok', agiz.yok === null, JSON.stringify(agiz));
  ok('3. bölümde mağara ağzı var', !!agiz.a, JSON.stringify(agiz));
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
    const lv1 = game.levelTimer; __adim(2); const lv2 = game.levelTimer;
    return { yarim: !!yarim, ic: !!ic, w: game.worldW, disW, ayniDuvar: game.walls === disDuvar, sakli: ic && ic.disari.walls === disDuvar && ic.disari.sandiklar === disSandik,
      icDuvarda, lvDurur: lv1 === lv2, bossDurur: game.bossSpawnTimer === disBoss, disLv, lv1 };
  });
  ok('ağızda 0,6 sn durmak yetmez', gir.yarim === false, JSON.stringify(gir));
  ok('ağızda durunca mağaraya girilir', gir.ic && gir.w === 1920, JSON.stringify(gir));
  ok('dış dünya saklanır (duvar, sandıklar)', gir.sakli && !gir.ayniDuvar, JSON.stringify(gir));
  ok('avcı mağarada duvar içinde değil', gir.icDuvarda === false, JSON.stringify(gir));
  ok('mağaradayken bölüm sayacı ve boss sayacı bekler', gir.lvDurur && gir.bossDurur, JSON.stringify(gir));

  if (SS) { await p.evaluate(() => { __adim(1.5); document.querySelectorAll('#toast,.toast').forEach((e) => { e.style.visibility = 'hidden'; }); __git(game.player.x, game.player.y - 250); __adim(0.8); render(); }); await p.screenshot({ path: path.join(SS, '2-ic.png') }); }

  // 4) Dalgalar, bekçi, temizlik
  const dalga = await p.evaluate(() => {
    const ic = MAGARA_TEST.durum().ic, gorulen = new Set(); let bekci = false, enCok = 0, disari = 0;
    const O = ic.O;
    __adim(45, () => {
      game.player.hp = game.player.maxHp;
      for (const g of game.ghosts) {
        if (g.magaraBekci) bekci = true;
        if (((g.x - O.cx) / O.rx) ** 2 + ((g.y - O.cy) / O.ry) ** 2 > 1.15) disari++;
        if (!g._say) { g._say = 1; gorulen.add(g); }
        g._yas = (g._yas || 0) + 1;
        if (g._yas > 20) g.hp = 0; // 1/3 sn sonra vurulmuş say
      }
      enCok = Math.max(enCok, game.ghosts.length);
    });
    return { temiz: ic.temiz, sandik: !!ic.sandik, toplam: gorulen.size, bekci, enCok, dalga: ic.dalga, disari };
  });
  ok('üç dalga ve bekçi gelir, mağara temizlenir', dalga.temiz && dalga.bekci && dalga.toplam >= 3 + 5 + 7 + 1, JSON.stringify(dalga));
  ok('hazine sandığı belirir', dalga.sandik, JSON.stringify(dalga));
  ok('hayaletler oval içinde doğar', dalga.disari === 0, JSON.stringify(dalga));

  // 5) Hazine yığını, sandık, çıkış
  const cik = await p.evaluate(() => {
    const S = MAGARA_TEST.durum(), ic = S.ic;
    const para0 = game.runPara, elmas0 = game.runElmas, h = ic.hazineler[0]; __git(h.x, h.y); __adim(1.5);
    const yigin = h.kirik, pikap1 = game.runPara - para0 + game.pickups.length;
    __git(ic.sandik.x, ic.sandik.y + 10); __adim(1.5);
    const acik = ic.sandik.acik, cikis = ic.cikisAcik; __adim(3); const pikap2 = game.runPara - para0 + (game.runElmas - elmas0) * 100 + game.pickups.length;
    __git(ic.tunel.x, ic.tunel.y); __adim(1.2);
    const dis = MAGARA_TEST.durum();
    return { yigin, pikap1, acik, cikis, pikap2, disarida: !dis.ic, w: game.worldW, temiz: dis.temiz, uzak: Math.hypot(game.player.x - dis.agiz.nokta.x, game.player.y - dis.agiz.nokta.y) };
  });
  ok('hazine yığınına dokununca kırılır, para düşer', cik.yigin && cik.pikap1 > 0, JSON.stringify(cik));
  ok('sandık açılır, ganimet düşer, çıkış açılır', cik.acik && cik.cikis && cik.pikap2 > cik.pikap1, JSON.stringify(cik));
  ok('tünelden dışarı çıkılır, dünya geri gelir', cik.disarida && cik.w !== 1920, JSON.stringify(cik));
  ok('çıkışta avcı ağzın önünde, mağara temiz', cik.temiz && cik.uzak < 120, JSON.stringify(cik));

  const tekrar = await p.evaluate(() => { const a = MAGARA_TEST.durum().agiz; __git(a.nokta.x + 200, a.nokta.y + 200); __adim(0.2); __git(a.nokta.x, a.nokta.y); __adim(2.5); return !!MAGARA_TEST.durum().ic; });
  ok('temizlenen mağaraya yeniden girilmez', tekrar === false);

  // 6) Erken çıkış ve yeni oyun
  const erken = await p.evaluate(() => {
    __bas(6); __adim(0.05); const S = MAGARA_TEST.durum(), a = S.agiz;
    __git(a.nokta.x, a.nokta.y); __adim(2);
    const icerde = !!MAGARA_TEST.durum().ic, ic = MAGARA_TEST.durum().ic;
    __git(ic.tunel.x, ic.tunel.y - 200); __adim(3.2); __git(ic.tunel.x, ic.tunel.y); __adim(1.2);
    const cikti = !MAGARA_TEST.durum().ic, temiz = MAGARA_TEST.durum().temiz;
    __git(a.nokta.x + 200, a.nokta.y + 200); __adim(0.2); __git(a.nokta.x, a.nokta.y); __adim(2); const yeniden = !!MAGARA_TEST.durum().ic;
    __bas(1); __adim(0.05);
    return { icerde, cikti, temiz, yeniden, yeniOyunDisarida: !MAGARA_TEST.durum().ic && game.worldW !== 1920 };
  });
  ok('erken çıkılabilir, mağara temiz sayılmaz ve yeniden girilir', erken.icerde && erken.cikti && !erken.temiz && erken.yeniden, JSON.stringify(erken));
  ok('yeni oyun mağaradan dış dünyada başlar', erken.yeniOyunDisarida, JSON.stringify(erken));

  // 7) Çevrimiçinde hiçbir şey yok
  const cev = await p.evaluate(() => {
    __bas(3); online.mode = 'host'; const once = MAGARA_TEST.durum();
    magaraGuncelle(0.1); const sonra = MAGARA_TEST.durum();
    online.mode = null;
    return { ayni: once === sonra, kapali: once === null || !once.agiz || once === sonra };
  });
  ok('çevrimiçinde mağara kurulmaz/güncellenmez', cev.ayni, JSON.stringify(cev));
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
