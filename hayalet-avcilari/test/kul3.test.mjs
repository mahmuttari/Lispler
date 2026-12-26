// Hayalet Avcıları KUL3 + YSG2: dört kule tipi (kule.js) ve Yetenek Süresi geliştirmesi (game.js).
// Çalıştırma: node test/kul3.test.mjs   (ekran görüntüleri: KUL3_EKRAN klasörü)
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
const SS = process.env.KUL3_EKRAN || '';
if (SS) fs.mkdirSync(SS, { recursive: true });
const sonuclar = [], hatalar = [];
function ok(ad, kosul, ek = '') { sonuclar.push(`${kosul ? '✓' : '✗'} ${ad}${kosul ? '' : ' ' + ek}`); }
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
try {
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  p.on('pageerror', (e) => hatalar.push(e.message + ' @ ' + String(e.stack).split('\n').slice(1, 3).join(' ')));
  await p.addInitScript(() => {
    localStorage.setItem('hayaletAvcilariDil', 'tr');
    localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load', timeout: 90000 });
  await p.evaluate(() => {
    window.__ham = (lv) => { if (game.running) endGame(false); online.mode = null; startGame(); game.paused = true; game.level = lv; game.ghosts = []; return kuleDurum().kuleler.map((k) => k.tip); };
    window.__bas = (tip) => { __ham(12); game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9; const k = kuleDurum().kuleler[0]; k.tip = tip; k.aci = 0; return k; };
    window.__adim = (sn, dt = 1 / 60) => { game.paused = false; for (let t = 0; t < sn; t += dt) kuleGuncelle(dt); game.paused = true; };
  });

  // 1) Tipler: belirlenimli, bölümden bölüme değişir, iki kuleli bölümde farklı
  const tip = await p.evaluate(() => {
    const r = {}; for (let lv = 10; lv <= 60; lv++) r[lv] = __ham(lv);
    return { r, ayni: JSON.stringify(__ham(31)) === JSON.stringify(__ham(31)) };
  });
  const L = Object.values(tip.r);
  ok('art arda bölümlerde tip değişir', L.slice(1).every((x, i) => x[0] !== L[i][0]), JSON.stringify(tip.r));
  ok('iki kulenin tipi farklı', L.filter((x) => x.length === 2).length === 36 && L.every((x) => x[0] !== x[1]), JSON.stringify(tip.r));
  ok('dört tip de çıkar, aynı bölüm hep aynı', new Set(L.flat()).size === 4 && tip.ayni);

  // 2) Atış davranışları
  const d = await p.evaluate(() => {
    const gh = (x, y, ek = {}) => ({ x, y, r: 22, speed: 0, hp: 1e6, maxHp: 1e6, size: 40, ...ek });
    const c = (tip, kur, sn) => { const k = __bas(tip), P = game.player; P.x = k.x; P.y = k.y; game.ghosts = kur(k); __adim(sn); return { k, g: game.ghosts, vur: game.ghosts.map((g) => +(g.maxHp - g.hp).toFixed(2)) }; };
    const top = c('top', (k) => [gh(k.x + 200, k.y), gh(k.x + 260, k.y + 30), gh(k.x + 200, k.y + 300)], 4);
    const r = { hasar: game.player.damage, top: { atis: top.k.atis, vur: top.vur, savruldu: top.g.map((g) => !!g.itme) } };
    const sacma = c('sacma', (k) => [gh(k.x + 110, k.y - 14), gh(k.x + 105, k.y - 14 + 38), gh(k.x + 105, k.y - 14 - 38), gh(k.x + 300, k.y - 14)], 2);
    r.sacma = { atis: sacma.k.atis, vur: sacma.vur };
    const buz = c('buz', (k) => [gh(k.x + 120, k.y - 14), gh(k.x + 200, k.y + 10), gh(k.x - 200, k.y)], 2);
    const an = performance.now();
    r.buz = { atis: buz.k.atis, vur: buz.vur, yavas: buz.g.map((g) => (g._kuleBuzSon || 0) > an), bilgi: totemKalkanBilgi() };
    game.player.x += 300; __adim(1); r.buz.sonra = totemKalkanBilgi();
    r.boss = {};
    for (const t of ['top', 'sacma', 'buz']) { const b = c(t, (k) => [gh(k.x + 100, k.y - 14, { hp: 30, maxHp: 30, isBoss: true })], 8.5); r.boss[t] = (30 - b.g[0].hp) / 30; }
    // istemci: hasar "hit", dağıtma "areaDmg" olayıyla
    const k = __bas('top'); game.player.x = k.x; game.player.y = k.y; game.ghosts = [gh(k.x + 200, k.y, { _idx: 3 })];
    online.mode = 'client'; online.uid = 'BEN'; online.pendingEvents = []; __adim(1); online.mode = null;
    r.olay = online.pendingEvents.map((e) => ({ type: e.type, r: e.r, dmg: e.dmg })); online.pendingEvents = [];
    return r;
  });
  ok('Top 1,5 sn aralıkla atar (4 sn: 3 atış)', d.top.atis === 3, JSON.stringify(d.top));
  ok('Top düştüğü yerdeki iki hayalete vurur, uzaktakine vurmaz, dağıtır', d.top.vur[0] > 0 && d.top.vur[1] > 0 && d.top.vur[2] === 0 && d.top.savruldu[0] && d.top.savruldu[1], JSON.stringify(d.top));
  ok('Saçma yakındaki kalabalığa birlikte vurur, menzil dışına vurmaz', d.sacma.vur.slice(0, 3).every((v) => v > 0) && d.sacma.vur[3] === 0, JSON.stringify(d.sacma));
  ok('Buz koni içindekileri yavaşlatır, arkadakini yavaşlatmaz', d.buz.yavas[0] && d.buz.yavas[1] && !d.buz.yavas[2] && d.buz.vur[0] > 0, JSON.stringify(d.buz));
  ok('Buz az hasar verir (Saçmanın yarısından az)', d.buz.vur[0] < d.sacma.vur[0] / 2, JSON.stringify(d));
  ok('Buz ateş ederken sunucuya yavaşlatma bilgisi gider, inince biter', d.buz.bilgi && d.buz.bilgi.aura === 280 && d.buz.sonra === null, JSON.stringify(d.buz));
  ok('boss tavanı her tipte %8', Object.values(d.boss).every((v) => v > 0 && v <= 0.08 + 1e-6), JSON.stringify(d.boss));
  ok('istemci: vuruş ve dağıtma olayları gider', d.olay.some((e) => e.type === 'hit') && d.olay.some((e) => e.type === 'areaDmg' && e.r === 200 && e.dmg < 0.1), JSON.stringify(d.olay));

  // 3) Buz kulesi gerçek hayalet hareketini yavaşlatır
  const hareket = await p.evaluate(async () => {
    const olc = async (buz) => {
      const k = __bas('mitralyoz'), P = game.player; P.x = k.x + 400; P.y = k.y; P.invuln = 1e9;
      spawnGhost(); const g = game.ghosts[0]; game.ghosts = [g]; Object.assign(g, { x: k.x + 120, y: k.y, cikis: 0, speed: 60, hp: 1e9, maxHp: 1e9, _yumusakBas: 0, elit: null, _suzul: null });
      if (buz) g._kuleBuzSon = 1e12;
      const x0 = g.x, y0 = g.y; for (let i = 0; i < 60; i++) { game.paused = false; update(1 / 60, performance.now()); } game.paused = true;
      return Math.hypot(g.x - x0, g.y - y0);
    };
    return { normal: await olc(false), buz: await olc(true) };
  });
  ok('Buz yavaşlatması yarı hız', hareket.normal > 20 && Math.abs(hareket.buz / hareket.normal - 0.5) < 0.12, JSON.stringify(hareket));

  // 4) Resimler, gösterge
  const ek = await p.evaluate(() => {
    const ad = ['top', 'sacma', 'buz'].flatMap((x) => [`kule-${x}-namlu`, `kule-${x}-namlu-sicak`, `kule-${x}-simge`]).concat(['kule-gulle', 'kule-buz-puf', 'gel-yetenek']);
    const eksik = ad.filter((x) => !GORSEL_LISTESI[x]);
    const k = __bas('buz'); game.player.x = k.x; game.player.y = k.y; __adim(0.1);
    const c = document.createElement('canvas').getContext('2d'); kuleZeminCiz(c); kuleUstCiz(c);
    return { eksik, ad: yetenekSureleri(performance.now()).find((y) => y.k === 'kule').ad };
  });
  ok('yeni resimler listede', ek.eksik.length === 0, JSON.stringify(ek));
  ok('göstergede tipin adı', ek.ad === 'Buz Kulesi', JSON.stringify(ek));

  // 5) YSG2: Yetenek Süresi geliştirmesi
  const y = await p.evaluate(() => {
    const r = {}; const sil = JSON.stringify(save);
    const olc = () => {
      __bas('mitralyoz'); const st = ensureAmmoStock(game.player.charKey); st.gorunmez = st.kasirga = st.dondurma = 3;
      game.ghosts = [{ x: 0, y: 0, r: 22, speed: 0, hp: 9, maxHp: 9, size: 40 }];
      game.paused = false; const n = performance.now(); useWeapon('gorunmez'); useWeapon('kasirga'); useWeapon('dondurma'); activatePower(game.player.charKey); game.paused = true;
      const yv = (v) => Math.round((v - n) / 100) / 10;
      return { gor: yv(game.player.invisibleUntil), kas: yv(game.player.kasirgaUntil), don: yv(game.ghosts[0].frozenUntil), guc: yv(game.player.power.expires) / (CHAR_POWERS[game.player.charKey].duration / 1000),
        halka: yetenekSureleri(performance.now()).map((x) => [x.k, x.sure]) };
    };
    save.yetenekSv = 0; r.sifir = olc();
    save.para = 41000; const alis = [];
    for (let i = 0; i < 6; i++) {
      showScreen('shop'); showShopTab('upgrades');
      const b = document.querySelector('.yetenek-gel button'); if (!b) { alis.push('düğme yok'); break; }
      alis.push([b.textContent, b.disabled]); if (!b.disabled) b.click();
    }
    r.alis = alis; r.para = save.para; r.sv = save.yetenekSv;
    r.bes = olc();
    persistSave(); r.kayit = loadSave().yetenekSv;
    save.yetenekSv = 99; r.tavan = yetenekCarpani(); save.yetenekSv = 'x'; r.bozuk = yetenekCarpani();
    // istemci dondurması: ağda en çok 5 sn'lik iki olay
    save.yetenekSv = 5; __bas('mitralyoz'); online.mode = 'client'; online.uid = 'BEN'; online.pendingEvents = [];
    dondurYolla({ type: 'freezeAll', by: 'BEN' }, 7500);
    dondurBekleyenGonder(performance.now() + 2000); const ara = online.pendingEvents.length;
    dondurBekleyenGonder(performance.now() + 2600);
    r.don = { ara, olay: online.pendingEvents.map((e) => e.duration) }; online.mode = null; online.pendingEvents = [];
    Object.assign(save, JSON.parse(sil));
    return r;
  });
  const yak = (a, b) => a >= b && a < b + 0.6; // yüklü bilgisayarda ölçüm birkaç yüz ms kayar
  ok('geliştirmesiz süreler 5, 8, 5 sn', yak(y.sifir.gor, 5) && yak(y.sifir.kas, 8) && yak(y.sifir.don, 5) && Math.abs(y.sifir.guc - 1) < 0.05, JSON.stringify(y.sifir));
  ok('5. seviyede 7,5, 12, 7,5 sn, karakter gücü +%50', yak(y.bes.gor, 7.5) && yak(y.bes.kas, 12) && yak(y.bes.don, 7.5) && Math.abs(y.bes.guc - 1.5) < 0.05, JSON.stringify(y.bes));
  ok('gösterge halkasının tam süresi uzar', JSON.stringify(y.bes.halka.filter((x) => x[0] === 'kasirga')) === '[["kasirga",12000]]', JSON.stringify(y.bes.halka));
  ok('fiyatlar 500, 1500, 4000, 10000, 25000, sonra MAX', JSON.stringify(y.alis) === JSON.stringify([['💰 500', false], ['💰 1500', false], ['💰 4000', false], ['💰 10000', false], ['💰 25000', false], ['MAX', true]]) && y.para === 0 && y.sv === 5, JSON.stringify([y.alis, y.para, y.sv]));
  ok('kayıtta kalır; bozuk ya da aşırı değer sınırlanır', y.kayit === 5 && y.tavan === 1.5 && y.bozuk === 1, JSON.stringify([y.kayit, y.tavan, y.bozuk]));
  ok('istemci dondurması iki olayla 7,5 sn', y.don.ara === 1 && JSON.stringify(y.don.olay) === '[5000,5000]', JSON.stringify(y.don));

  // 6) Çeviriler
  const cev = fs.readFileSync(path.join(WWW, 'i18n', 'en.js'), 'utf8').split('\n').filter((x) => x.includes('// KUL3 + YSG2')).map((x) => x.trim().match(/^"([^"]+)"/)[1]);
  for (const dil of ['en', 'es', 'ar', 'hi', 'zh']) { const s = fs.readFileSync(path.join(WWW, 'i18n', dil + '.js'), 'utf8'); ok(`${dil}: yeni metinler çevrili`, cev.length === 12 && cev.every((x) => s.includes(`"${x}":`))); }

  // 7) Ekran görüntüleri
  if (SS) {
    for (const tp of ['mitralyoz', 'top', 'sacma', 'buz']) {
      await p.evaluate((tp) => {
        const k = __bas(tp), P = game.player; P.x = k.x; P.y = k.y + 4; game.ghosts = [];
        for (let i = 0; i < 5; i++) { spawnGhost(); }
        game.ghosts.forEach((g, i) => Object.assign(g, { x: k.x + 95 + (i % 3) * 28, y: k.y - 110 + i * 48, cikis: 0, speed: 4, hp: 1e6, maxHp: 1e6 }));
        game.spawnTimer = 1e9; { const tb = document.getElementById('toast'); if (tb) tb.classList.remove('show'); } game.paused = false;
      }, tp);
      await p.waitForTimeout(1750);
      await p.evaluate(() => { game.paused = true; });
      await p.screenshot({ path: path.join(SS, `kul3-${tp}.png`) });
    }
    await p.evaluate(() => { endGame(false); save.para = 5000; save.yetenekSv = 1; showScreen('shop'); showShopTab('upgrades'); });
    await p.waitForTimeout(500);
    await p.evaluate(() => document.querySelector('.yetenek-gel')?.scrollIntoView({ block: 'center' }));
    await p.waitForTimeout(300);
    await p.screenshot({ path: path.join(SS, 'kul3-magaza.png') });
  }
  ok('kule.js Math.random kullanmaz', !fs.readFileSync(path.join(WWW, 'kule.js'), 'utf8').includes('Math.random'));
  ok('sayfa hatası yok', hatalar.length === 0, hatalar.join(' | '));
} finally {
  await b.close(); sunucu.close();
}
console.log(sonuclar.join('\n'));
const bas = sonuclar.filter((x) => x.startsWith('✗')).length;
console.log(bas ? `\n${bas} sınama başarısız` : `\nHepsi geçti (${sonuclar.length})`);
process.exit(bas ? 1 : 0);
