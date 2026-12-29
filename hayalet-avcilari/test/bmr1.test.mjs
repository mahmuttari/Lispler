// Hayalet Avcıları BMR1: bumerang, keskin pervane, fırıldak testere (pervane.js) ve boss bumerangı.
// Çalıştırma: node test/bmr1.test.mjs   (BMR1_EKRAN=klasör → görüntü alır)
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
const SS = process.env.BMR1_EKRAN || '';
if (SS) fs.mkdirSync(SS, { recursive: true });
const hatalar = []; let kirik = 0, say = 0;
function ok(ad, kosul, ek = '') { say++; if (!kosul) kirik++; console.log(`${kosul ? '✓' : '✗'} ${ad}${kosul ? '' : ' ' + JSON.stringify(ek)}`); }
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
try {
  const p = await b.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: SS ? 2 : 1 });
  p.on('pageerror', (e) => hatalar.push(e.message + ' @ ' + String(e.stack).split('\n').slice(1, 3).join(' ')));
  await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(`http://127.0.0.1:${sunucu.address().port}/index.html?sunucu=0`, { waitUntil: 'load', timeout: 120000 });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof pervaneIlerle === 'function' && gorsel('silah-bumerang') && gorsel('bmr-boss') && gorsel('bmr-iz'), null, { timeout: 60000 });
  await p.evaluate(() => {
    window.__kur = (gun, char = 'kinkin') => {
      if (game.running) endGame(false);
      online.mode = null; online.remotePlayers = {}; save.hikayeGoruldu = true; save.selectedChar = char; save.unlockedChars[char] = true; save.ownedGuns = save.ownedGuns || {}; if (gun) save.ownedGuns[gun] = true; save.equippedGun = gun || '';
      startGame(); game.paused = true; game.ghosts = []; game.projectiles = []; game.enemyProjectiles = []; game.effects = []; game.spawnTimer = game.bossSpawnTimer = 1e9;
      const P = game.player; P.invuln = 1e9; P.dead = false; P.power = null; P.gun = gun || ''; P.damage = 1; P.fireDelay = 1e9; P.lastFire = performance.now() + 1e9; game.bot = game.bot2 = null;
      game.walls = []; window.__duvar = null; P.x = game.camera.x + 180; P.y = game.camera.y + 190;
      if (!window.__cw) { window.__cw = collidesWalls; window.collidesWalls = collidesWalls = (x, y, r) => !!(__duvar && x + r > __duvar.x && x - r < __duvar.x + __duvar.w && y + r > __duvar.y && y - r < __duvar.y + __duvar.h); }
      return P;
    };
    window.__h = (dx, dy, ek) => { const g = Object.assign({ x: game.player.x + dx, y: game.player.y + dy, r: 22, size: 40, speed: 0, hp: 50, maxHp: 50, nextSound: 1e12, frozenUntil: performance.now() + 1e9 }, ek); game.ghosts.push(g); return g; };
    window.__at = (g) => { fireProjectile(g); return game.projectiles[game.projectiles.length - 1]; };
    // yalnız mermi adımı: yolu ve vuruş sayısını yazar
    window.__uc = (q, enCok = 400, her) => {
      const yol = []; let n = 0;
      for (; n < enCok && game.projectiles.includes(q); n++) { if (pervaneIlerle(q, 1 / 60, performance.now())) { game.projectiles.splice(game.projectiles.indexOf(q), 1); break; } yol.push([q.x, q.y, q.prv.faz]); if (her) her(n, q); }
      return { yol, n, bitti: !game.projectiles.includes(q), son: Math.hypot(q.x - game.player.x, q.y - game.player.y) };
    };
  });

  const bum = await p.evaluate(() => {
    const P = __kur('bumerang'), g = __h(200, 0), q = __at(g), r = __uc(q);
    return { hasar: 50 - g.hp, n: r.n, son: r.son, bitti: r.bitti, ileri: Math.max(...r.yol.map((a) => a[0] - P.x)), yan: Math.max(...r.yol.map((a) => a[1] - P.y)) - Math.min(...r.yol.map((a) => a[1] - P.y)), adim: Math.max(...r.yol.slice(1).map((a, i) => Math.hypot(a[0] - r.yol[i][0], a[1] - r.yol[i][1]))), efekt: game.effects.some((e) => e.type === 'prvParilti') };
  });
  ok(`bumerang: gidiş + dönüş iki vuruş (toplam ${bum.hasar.toFixed(2)}), ${(bum.n / 60).toFixed(2)} sn'de eline döner`, Math.abs(bum.hasar - 2.2) < 1e-6 && bum.bitti && bum.son < 60 && bum.n < 150 && bum.efekt, bum);
  ok(`bumerang: yolu kavislidir (yana ${bum.yan.toFixed(0)} px) ve sıçramasızdır (karede en çok ${bum.adim.toFixed(0)} px)`, bum.yan > 60 && bum.adim < 32, bum);
  const kay = await p.evaluate(() => { const P = __kur('bumerang'), g = __h(200, 0), q = __at(g); const r = __uc(q, 400, () => { P.x += 2; P.y += 1.5; }); return { son: r.son, bitti: r.bitti, n: r.n }; });
  ok('bumerang: avcı yürürken de o anki eline döner', kay.bitti && kay.son < 60, kay);
  const yuruyen = await p.evaluate(() => { __kur('bumerang'); const g = __h(240, 0), q = __at(g); __uc(q, 400, () => { g.x -= 1.4; g.y += 0.8; }); return 50 - g.hp; });
  ok('bumerang: avcıya yürüyen hayalete de iki kez vurur', Math.abs(yuruyen - 2.2) < 1e-6, yuruyen);
  const prv = await p.evaluate(() => { __kur('pervane'); const g = [__h(150, 0), __h(230, 90), __h(320, 10), __h(400, 90)], q = __at(g[0]), r = __uc(q); return { h: g.map((a) => 50 - a.hp), son: r.son, bitti: r.bitti, n: r.n }; });
  ok('pervane: üç hayalete birer kez vurur, dördüncüye vurmaz, eline döner', prv.h.filter((x) => Math.abs(x - 1.7) < 1e-6).length === 3 && prv.h[3] === 0 && prv.bitti && prv.son < 60, prv);
  const tek = await p.evaluate(() => { __kur('pervane'); const g = __h(150, 0), r = __uc(__at(g)); return { h: 50 - g.hp, bitti: r.bitti, son: r.son }; });
  ok('pervane: tek hayalette bir vuruş ve dönüş', Math.abs(tek.h - 1.7) < 1e-6 && tek.bitti && tek.son < 60, tek);
  const tst = await p.evaluate(() => { __kur('testere'); const g = __h(180, 0), y = __h(210, 30), u = __h(330, 0), r = __uc(__at(g)); return { h: 50 - g.hp, y: 50 - y.hp, u: 50 - u.hp, hava: r.yol.filter((a) => a[2] === 'havada').length, bitti: r.bitti, son: r.son }; });
  ok(`testere: hedefin yerinde ${(tst.hava / 60).toFixed(2)} sn döner, 5 kez vurur (${tst.h.toFixed(2)}), yanındakine de vurur, uzaktakine vurmaz`, Math.abs(tst.h - 2.9) < 1e-6 && tst.y > 1 && tst.u === 0 && tst.hava > 55 && tst.hava < 75 && tst.bitti && tst.son < 60, tst);
  const cok = await p.evaluate(() => { __kur('testere'); const g = __h(180, 0, { hp: 1e6, maxHp: 1e6 }); for (let k = 0; k < 6; k++) __at(g); return game.projectiles.filter((q) => q.prv.faz !== 'don').length; });
  ok('testere: havada en çok üç tane', cok === 3, cok);

  const duv = await p.evaluate(() => {
    const o = {};
    for (const k of ['bumerang', 'pervane', 'testere']) {
      const P = __kur(k); __duvar = { x: P.x + 100, y: P.y - 200, w: 30, h: 400 };
      const g = __h(200, 0), q = __at(g); let icinde = 0; const r = __uc(q, 400, (n, m) => { if (collidesWalls(m.x, m.y, SBT.mermiDuvarYaricap)) icinde++; });
      o[k] = { hasar: 50 - g.hp, icinde, bitti: r.bitti, son: r.son };
    }
    return o;
  });
  for (const k in duv) ok(`${k}: engelin arkasına vurmaz, içinden geçmez, eline döner`, duv[k].hasar === 0 && duv[k].icinde === 0 && duv[k].bitti && duv[k].son < 60, duv[k]);
  const yanD = await p.evaluate(() => { const o = []; for (const y of [-1, 1]) { const P = __kur('bumerang'); __duvar = { x: P.x + 20, y: P.y + (y > 0 ? 45 : -145), w: 300, h: 100 }; const g = __h(200, 0); for (let k = 0; k < 2; k++) __uc(__at(g)); o.push(50 - g.hp); } return o; });
  ok('bumerang: bir yanda engel varsa öbür yandan kavislenir (iki atış da vurur)', yanD.every((x) => x > 4), yanD);

  const net = await p.evaluate(() => {
    const o = {};
    // konuk: hasar yalnız "hit" olayıyla; sunucuya düz mermi bildirilmez
    __kur('bumerang'); let bildir = 0; const eski = window.AgSunucu; window.AgSunucu = Object.assign({}, eski || {}, { atesBildir: () => { bildir++; } });
    online.mode = 'client'; online.uid = 'ben'; online.pendingEvents = []; online.vurduklarim = online.vurduklarim || new Map();
    const g = __h(200, 0, { _idx: 3 }); __uc(__at(g)); o.can = g.hp; o.olay = online.pendingEvents.filter((e) => e.type === 'hit').map((e) => e.dmg); o.bildir = bildir; online.mode = null; window.AgSunucu = eski;
    // öbür oyuncunun atışı: hasarsız, aynı yol, onun eline döner
    const P = __kur(''); const h = __h(260, 40); online.remotePlayers = { u1: { x: P.x + 60, y: P.y + 40, charKey: 'kinkin', gun: 'pervane', costumeIdx: 0 } };
    online.mode = 'host'; uzaktakiAtislar(1 / 60, performance.now()); online.mode = null;
    const q = game.projectiles[0]; o.gorsel = !!(q && q.gorsel && q.prv && q.prv.uid === 'u1'); const r = q ? __uc(q) : {}; o.uHasar = 50 - h.hp; o.uSon = q ? Math.hypot(q.x - (P.x + 60), q.y - (P.y + 40)) : -1; o.uBitti = r.bitti; online.remotePlayers = {};
    return o;
  });
  ok('çevrimiçi konuk: iki "hit" olayı, yerelde can düşmez, sunucuya düz mermi gitmez', net.can === 50 && net.olay.length === 2 && net.bildir === 0, net);
  ok('öbür oyuncunun pervanesi: yalnız görüntü, onun eline döner', net.gorsel && net.uHasar === 0 && net.uBitti && net.uSon < 60, net);
  const mer = await p.evaluate(() => { const P = __kur('bumerang'), g = __h(220, 0); for (let i = 0; i < 2; i++) game.enemyProjectiles.push({ x: g.x + 14, y: g.y - 8, vx: 0, vy: 0, life: 9 }); __uc(__at(g)); return { k: game.enemyProjectiles.length, h: 50 - g.hp }; });
  ok('havada bir düşman mermisini keser, atış sürer', mer.k === 1 && Math.abs(mer.h - 2.2) < 1e-6, mer);

  const dukkan = await p.evaluate(() => {
    if (game.running) endGame(false); const K = ['bumerang', 'pervane', 'testere'];
    const o = { sira: Object.keys(GUNS).slice(-3).join(), sandik: SANDIK.normalSilahlar.concat(SANDIK.efsaneSilahlar).some((k) => K.includes(k)), ses: K.map((k) => audio.silahSesAdi(k)), fiyat: K.map((k) => GUNS[k].cost), simge: K.map((k) => /silah-/.test(gunIconUrl(k))) };
    for (const k of K) delete save.ownedGuns[k]; save.para = 5000; currentShopTab = 'guns'; refreshShop();
    const dug = (k) => document.querySelector(`.shop-item[data-gun="${k}"] button`); o.ucuz = !dug('bumerang').disabled; o.pahali = dug('pervane').disabled; dug('bumerang').click(); o.para = save.para; o.takili = equippedGun(); o.kayit = !!loadSave().ownedGuns.bumerang; return o;
  });
  ok('dükkân: satın alınır, takılır, kaydedilir; sandıktan çıkmaz; sıra numaraları bozulmaz', dukkan.sira === 'bumerang,pervane,testere' && !dukkan.sandik && dukkan.ucuz && dukkan.pahali && dukkan.para === 0 && dukkan.takili === 'bumerang' && dukkan.kayit && dukkan.simge.every(Boolean), dukkan);
  ok('sesler: her silahın kendi sesi ve dosyası var', dukkan.ses.join() === 'fireBumerang,firePervane,fireTestere' && ['fireBumerang', 'firePervane', 'fireTestere', 'bumerangYakala', 'pervaneSek', 'testereDon'].every((a) => fs.existsSync(path.join(WWW, 'sfx/oyun', a + '-1.m4a'))), dukkan);

  const YAL = process.env.BMR1_YALNIZ || ''; // yalnız bir silahın görüntüsü: bumerang | pervane | testere | boss
  if (SS) {
    // kare kare görüntü: silah başına fırlatma, uçuş, dönüş; sonra boss bumerangı
    for (const [k, c] of [['bumerang', 'kinkin'], ['pervane', 'beti'], ['testere', 'mark']]) {
      if (YAL && YAL !== k) continue;
      await p.evaluate(async ([k, c]) => {
        __kur(k, c); game.walls = []; for (const [x, y] of [[190, 0], [270, 70], [330, -50]]) __h(x, y);
        for (let i = 0; i < 40; i++) { game.player.aimRaise = 1; game.player.aci3d = Math.PI / 2; render(); await new Promise((r) => setTimeout(r, 60)); }
        window.__q = __at(game.ghosts[0]);
      }, [k, c]);
      for (let i = 0; i < 9; i++) {
        await p.evaluate(() => { for (let j = 0; j < 9 && game.projectiles.includes(__q); j++) { if (pervaneIlerle(__q, 1 / 60, performance.now())) game.projectiles.length = 0; } game.player.shootRecoil = Math.max(0, game.player.shootRecoil - 0.45); game.player.aimRaise = 1; game.particles = []; render(); });
        await p.screenshot({ path: path.join(SS, `${k}-${i}.png`), clip: { x: 60, y: 40, width: 560, height: 320 } });
      }
    }
    if (!YAL || YAL === 'boss') await p.evaluate(() => { __kur(''); const P = game.player; window.__b = __h(330, 0, { isBoss: true, r: 40, size: 90, hp: 500, maxHp: 500 }); bsEkle(BS_BUM, __b.x, __b.y, Math.PI, 260, 0.8, __b); });
    if (!YAL || YAL === 'boss') for (let i = 0; i < 9; i++) {
      await p.evaluate((i) => { for (let j = 0; j < 14; j++) for (const s of BS.havuz) if (s.k === BS_BUM) s.t = (i * 14 + j) / 14 * 0.29; render(); }, i);
      await p.screenshot({ path: path.join(SS, `boss-${i}.png`), clip: { x: 60, y: 40, width: 620, height: 320 } });
    }
  }
  ok('sayfa hatası yok', hatalar.length === 0, hatalar.slice(0, 3));
} finally { await b.close(); sunucu.close(); }
console.log(`${say - kirik}/${say} geçti`); process.exit(kirik ? 1 : 0);
