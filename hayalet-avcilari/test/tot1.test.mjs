// Hayalet Avcıları — TOT1: Süreli totem kuleler (totem.js): geliştirmeyle açılma eşikleri (8/16/24), HUD düğmeleri, dikme, süre, bekleme,
// ok/kalkan/şimşek etkileri, boss payı, duvara dikilmeme, az hareket, çevrimiçi (mevcut hit/mermi olayları), i18n, 390×844 TR ve 340 px AR HUD.
// Çalıştırma: node test/tot1.test.mjs   (TOT1_PNG=<klasör> verilirse ekran görüntüleri kaydedilir)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const PNG = process.env.TOT1_PNG || '/tmp/claude-0/-home-user/814d5ae9-595f-526b-863f-b830bf5007a1/scratchpad/tot1';
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4' };
const sonuclar = [];
function sina(ad, fn) {
  try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); }
}
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
const hatalar = [];

async function sayfa(en = 844, boy = 390, azHareket = false, dil = 'tr', karanlik = false) {
  const ctx = await b.newContext({ viewport: { width: en, height: boy }, hasTouch: true, reducedMotion: azHareket ? 'reduce' : 'no-preference', colorScheme: karanlik ? 'dark' : 'light' });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => hatalar.push(`${en}x${boy}: ${e.stack || e.message}`));
  await p.addInitScript((d) => {
    localStorage.setItem('hayaletAvcilariDil', d);
    localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  }, dil);
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof totemKullan === 'function' && !!GORSEL_LISTESI);
  await p.evaluate(() => {
    window.requestAnimationFrame = () => 0; // döngü elle sürülür: deterministik
    // Seçili karakterin toplam geliştirmesini ayarlar: hız, hasar, atış, menzil sırasıyla doldurulur (her biri ≤ 10)
    window.__sv = (toplam, hasar) => {
      const ck = save.selectedChar, u = save.upgradesByChar[ck];
      u.speed = u.damage = u.fireRate = u.range = 0;
      let kalan = toplam;
      if (hasar != null) { u.damage = Math.min(10, hasar); kalan -= u.damage; }
      for (const k of ['speed', 'fireRate', 'range', 'damage']) { const ekle = Math.min(10 - u[k], Math.max(0, kalan)); u[k] += ekle; kalan -= ekle; }
      return ck;
    };
    window.__sahne = (ek = {}) => {
      save.playerName = save.playerName || 'Deniz';
      window.__sv(ek.toplam ?? 40, ek.hasar);
      save.totemGorulen = {};
      startGame(); game.paused = false; game.running = true; game.spawnTimer = 1e9; game.bot = null; game.bossSpawnTimer = 1e9;
      game.walls = []; game.waters = []; game.spikes = []; game.lavas = [];
      game.ghosts = []; game.pickups = []; game.projectiles = []; game.enemyProjectiles = []; game.effects = []; game.particles = [];
      const P = game.player; P.dead = false; P.invuln = 1e9; P.hp = 99; P.maxHp = 99; P.range = 0; game.pet = null;
      P.facing = ek.facing ?? 0; P.x = game.worldW / 2; P.y = game.worldH / 2;
      game.camera.x = P.x - game.W / 2; game.camera.y = P.y - game.H / 2;
      window.__t = performance.now();
      return P;
    };
    window.__gh = (x, y, ek = {}) => { const g = Object.assign({ x, y, r: 22, speed: 0, hp: 5, maxHp: 5, size: 40 }, ek); game.ghosts.push(g); return g; };
    window.__ilerle = (sn, fn, dt = 1 / 60) => { const n = Math.round(sn / dt); for (let i = 0; i < n; i++) { window.__t += dt * 1000; update(dt, window.__t); if (fn) fn(i); } };
  });
  return p;
}

try {
  // ---------------- 1) açılma eşikleri ----------------
  const p = await sayfa();
  const esik = await p.evaluate(() => {
    const o = {};
    for (const n of [0, 7, 8, 15, 16, 23, 24, 40]) { __sv(n); o[n] = ['ok', 'kalkan', 'simsek'].map((t) => totemAcikMi(t, save.selectedChar)); }
    return { o, denge: DENGE.totem.esik, bekleme: DENGE.totem.bekleme };
  });
  sina('1) eşikler: 7 → hepsi kilitli, 8 → ok, 16 → +kalkan, 24 → +şimşek', () => {
    assert.deepEqual(esik.o[0], [false, false, false]); assert.deepEqual(esik.o[7], [false, false, false]);
    assert.deepEqual(esik.o[8], [true, false, false]); assert.deepEqual(esik.o[15], [true, false, false]);
    assert.deepEqual(esik.o[16], [true, true, false]); assert.deepEqual(esik.o[23], [true, true, false]);
    assert.deepEqual(esik.o[24], [true, true, true]); assert.deepEqual(esik.o[40], [true, true, true]);
    assert.deepEqual(esik.denge, { ok: 8, kalkan: 16, simsek: 24 }); assert.equal(esik.bekleme, 75);
  });
  // kilitliyken kullanılamaz; satın alma gerekmez (para 0)
  const kilit = await p.evaluate(() => {
    save.para = 0; __sahne({ toplam: 7 }); const a = totemKullan('ok'); const b = totemKullan('simsek');
    return { a, b, durum: !!totemDurum().t.ok };
  });
  sina('1) 7 toplamda totem dikilemez (kilitli)', () => { assert.equal(kilit.a, false); assert.equal(kilit.b, false); assert.equal(kilit.durum, false); });
  const para0 = await p.evaluate(() => { save.para = 0; __sahne({ toplam: 8 }); return { ok: totemKullan('ok'), para: save.para }; });
  sina('1) 7 toplamda kilitli; 8 toplamda para harcamadan dikilir', () => { assert.equal(para0.ok, true); assert.equal(para0.para, 0); });

  // ---------------- 2) HUD düğmeleri yalnız açık totemler ----------------
  const hud = await p.evaluate(() => {
    const goster = () => ['ok', 'kalkan', 'simsek'].map((t) => getComputedStyle(document.getElementById('totem-' + t)).display !== 'none');
    const o = {};
    for (const n of [7, 8, 16, 24]) { __sahne({ toplam: n }); refreshWeaponBar(); totemDugmeYaz(true); o[n] = goster(); }
    __sahne({ toplam: 24 }); refreshWeaponBar(); totemDugmeYaz(true);
    const r = ['ok', 'kalkan', 'simsek'].map((t) => { const q = document.getElementById('totem-' + t).getBoundingClientRect(); return { l: q.left, t: q.top, w: q.width, h: q.height, ad: document.getElementById('totem-' + t).getAttribute('aria-label') }; });
    return { o, r, W: innerWidth, H: innerHeight };
  });
  sina('2) düğmeler: 7 → yok, 8 → ok, 16 → ok+kalkan, 24 → üçü', () => {
    assert.deepEqual(hud.o[7], [false, false, false]); assert.deepEqual(hud.o[8], [true, false, false]);
    assert.deepEqual(hud.o[16], [true, true, false]); assert.deepEqual(hud.o[24], [true, true, true]);
  });
  sina('2) düğmeler ≥ 44 px, ekranda, adlı (844×390)', () => {
    for (const r of hud.r) { assert.ok(r.w >= 44 && r.h >= 44, JSON.stringify(r)); assert.ok(r.l >= 0 && r.t >= 0 && r.l + r.w <= hud.W && r.t + r.h <= hud.H, JSON.stringify(r)); assert.ok(r.ad); }
  });

  // ---------------- 3) dikme, süre, bekleme ----------------
  const dik = await p.evaluate(() => {
    const P = __sahne({ toplam: 40 }); const S = () => totemDurum();
    const o = {};
    o.ilk = ['ok', 'kalkan', 'simsek'].map((t) => totemKullan(t));
    o.konum = ['ok', 'kalkan', 'simsek'].map((t) => { const x = S().t[t]; return Math.hypot(x.x - P.x, x.y - P.y); });
    o.ikinci = totemKullan('ok'); // aynı türden aynı anda 1
    o.sureler = ['ok', 'kalkan', 'simsek'].map((t) => S().t[t].sure);
    o.bekle0 = ['ok', 'kalkan', 'simsek'].map((t) => S().bekle[t]);
    __ilerle(14.9);
    o.t149 = ['ok', 'kalkan', 'simsek'].map((t) => !!S().t[t]);   // şimşek 15 sn: hâlâ var
    __ilerle(0.3);
    o.t152 = ['ok', 'kalkan', 'simsek'].map((t) => !!S().t[t]);   // şimşek bitti
    __ilerle(2.9);
    o.t181 = ['ok', 'kalkan', 'simsek'].map((t) => !!S().t[t]);   // kalkan 18 sn bitti
    __ilerle(3.9);
    o.t221 = ['ok', 'kalkan', 'simsek'].map((t) => !!S().t[t]);   // ok 22 sn bitti
    o.bekle22 = S().bekle.ok;
    o.erken = totemKullan('ok'); // hâlâ beklemede
    __ilerle(75 - 22.2 - 0.1);
    o.hala = totemKullan('ok');
    __ilerle(0.5);
    o.yeniden = totemKullan('ok');
    return o;
  });
  sina('3) üçü de oyuncunun durduğu yere dikilir; aynı türden ikincisi dikilmez', () => {
    assert.deepEqual(dik.ilk, [true, true, true]); dik.konum.forEach((d) => assert.ok(d < 1, String(d))); assert.equal(dik.ikinci, false);
  });
  sina('3) süreler 22 / 18 / 15 sn; bekleme dikildiği anda 75 sn başlar', () => {
    assert.deepEqual(dik.sureler, [22, 18, 15]); dik.bekle0.forEach((v) => assert.equal(v, 75));
  });
  sina('3) süre bitince kalkar: 14,9 sn hepsi var; 15,2 şimşek yok; 18,1 kalkan yok; 22,0 ok yok', () => {
    assert.deepEqual(dik.t149, [true, true, true]); assert.deepEqual(dik.t152, [true, true, false]);
    assert.deepEqual(dik.t181, [true, false, false]); assert.deepEqual(dik.t221, [false, false, false]);
  });
  sina('3) bekleme 75 sn işler: 22 sn sonra hâlâ beklemede (~53 sn), 75. sn\'den önce dikilmez, sonra dikilir', () => {
    assert.ok(Math.abs(dik.bekle22 - (75 - 22.2 - 0.1 + 0.1 - 0.1)) < 3 || dik.bekle22 > 50, String(dik.bekle22));
    assert.equal(dik.erken, false); assert.equal(dik.hala, false); assert.equal(dik.yeniden, true);
  });

  // ---------------- 4) ok totemi ----------------
  const ok = await p.evaluate(() => {
    const P = __sahne({ toplam: 40, hasar: 0 }); totemKullan('ok'); const T = totemDurum().t.ok;
    const yakin = __gh(T.x + 150, T.y, { hp: 3, maxHp: 3 }); const uzak = __gh(T.x + 330, T.y, { hp: 3, maxHp: 3 });
    const sira = [];
    let ilkOk = -1;
    __ilerle(4, (i) => { if (ilkOk < 0 && totemDurum().oklar.some((o) => o.act)) ilkOk = i / 60; });
    const o = { yakinOldu: game.ghosts.indexOf(yakin) < 0, uzakHp: uzak.hp, ilkOk };
    // hasar seviyesi ölçeği
    o.hasar0 = (__sv(24, 0), totemHasarDegeri('ok', save.selectedChar)); o.hasar10 = (__sv(24, 10), totemHasarDegeri('ok', save.selectedChar));
    // atış aralığı 0,6 sn: dev hayalette 6 sn'de ~10 ok
    __sahne({ toplam: 24, hasar: 0 }); totemKullan('ok'); const T2 = totemDurum().t.ok;
    const dev = __gh(T2.x + 100, T2.y, { hp: 1e6, maxHp: 1e6, r: 22 }); let atis = 0, onceki = false;
    __ilerle(6.1, () => { const a = totemDurum().oklar.some((q) => q.act); if (a && !onceki) atis++; onceki = a; });
    o.kayip = 1e6 - dev.hp;
    return o;
  });
  sina('4) ok totemi menzildeki hayaleti öldürür, menzil dışına (330 px) dokunmaz', () => { assert.equal(ok.yakinOldu, true); assert.equal(ok.uzakHp, 3); assert.ok(ok.ilkOk >= 0.3 && ok.ilkOk < 1.2, String(ok.ilkOk)); });
  sina('4) hasar karakterin hasar seviyesiyle ölçeklenir (sv0 < sv10); 6 sn\'de ~9-10 ok hasarı', () => {
    assert.ok(ok.hasar10 > ok.hasar0 + 1, `${ok.hasar0} ${ok.hasar10}`);
    assert.ok(ok.kayip >= 8 * ok.hasar0 && ok.kayip <= 11 * ok.hasar0, `${ok.kayip} (ok başı ${ok.hasar0})`);
  });

  // ---------------- 5) kalkan totemi ----------------
  const kal = await p.evaluate(() => {
    const P = __sahne({ toplam: 40 }); totemKullan('kalkan'); const T = totemDurum().t.kalkan;
    const o = {};
    // mermi: aura dışından içine; öteki aura dışında kalır
    game.enemyProjectiles.push({ x: T.x + 300, y: T.y, vx: -240, vy: 0, life: 3 });
    game.enemyProjectiles.push({ x: T.x + 300, y: T.y + 400, vx: -240, vy: 0, life: 3 });
    P.x = T.x + 400; P.y = T.y + 400; // oyuncu mermi hattından uzak
    __ilerle(1.2);
    o.mermiKalan = game.enemyProjectiles.filter((q) => Math.abs(q.y - T.y) < 50).length; o.disKalan = game.enemyProjectiles.filter((q) => q.y > T.y + 300).length;
    // hasar azaltma: aurada 4 vuruştan 2 can
    P.x = T.x + 30; P.y = T.y + 20; P.hp = 50; P.invuln = 0;
    for (let i = 0; i < 4; i++) { damagePlayer(); P.invuln = 0; }
    o.iceri = 50 - P.hp;
    P.x = T.x + 400; P.y = T.y; P.hp = 50;
    for (let i = 0; i < 4; i++) { damagePlayer(); P.invuln = 0; }
    o.disari = 50 - P.hp;
    // yavaşlatma: iki aynı hayalet, biri aurada, öbürü dışarıda; oyuncuya doğru yürürler
    game.ghosts = []; game.enemyProjectiles = [];
    P.x = T.x - 700; P.y = T.y; P.invuln = 1e9;
    const A = __gh(T.x - 60, T.y, { speed: 100, hp: 99, maxHp: 99 }); const Bg = __gh(T.x - 60, T.y + 600, { speed: 100, hp: 99, maxHp: 99 });
    o.carpA = totemYavasla(A); o.carpB = totemYavasla(Bg);
    const a0 = { x: A.x, y: A.y }, b0 = { x: Bg.x, y: Bg.y };
    __ilerle(0.4);
    o.yolA = Math.hypot(A.x - a0.x, A.y - a0.y); o.yolB = Math.hypot(Bg.x - b0.x, Bg.y - b0.y);
    return o;
  });
  sina('5) kalkan: aura içindeki düşman mermisi söner, dışındaki sürer', () => { assert.equal(kal.mermiKalan, 0); assert.equal(kal.disKalan, 1); });
  sina('5) kalkan: aurada 4 vuruştan 2 can (hasar yarıya iner), dışarıda 4', () => { assert.equal(kal.iceri, 2); assert.equal(kal.disari, 4); });
  sina('5) kalkan: aura içindeki hayalet %30 yavaş (çarpan 0,7; yol oranı ~0,7)', () => {
    assert.ok(Math.abs(kal.carpA - 0.7) < 1e-9 && kal.carpB === 1, JSON.stringify([kal.carpA, kal.carpB]));
    const oran = kal.yolA / kal.yolB; assert.ok(oran > 0.6 && oran < 0.8, `oran ${oran} (${kal.yolA}/${kal.yolB})`);
  });

  // ---------------- 6) şimşek ----------------
  const sim = await p.evaluate(() => {
    const P = __sahne({ toplam: 40, hasar: 0 }); totemKullan('simsek'); const T = totemDurum().t.simsek;
    const a = __gh(T.x + 100, T.y, { hp: 50, maxHp: 50 }), b2 = __gh(T.x + 190, T.y + 20, { hp: 50, maxHp: 50 }), c = __gh(T.x + 270, T.y - 10, { hp: 50, maxHp: 50 });
    const d = __gh(T.x + 255, T.y + 130, { hp: 50, maxHp: 50 });  // zincir 170'in içinde ama 4. hedef: vurulmaz
    const uzak = __gh(T.x + 700, T.y, { hp: 50, maxHp: 50 });
    __ilerle(0.8);
    const bir = { a: 50 - a.hp, b: 50 - b2.hp, c: 50 - c.hp, d: 50 - d.hp, uzak: 50 - uzak.hp, cizgi: totemDurum().simsekler.some((s) => s.act) };
    __ilerle(1.3); // 1,2 sn aralık: ikinci çarpma (ilk 0,6'da)
    const iki = { a: 50 - a.hp };
    return { bir, iki, dmg: totemHasarDegeri('simsek', save.selectedChar) };
  });
  sina('6) şimşek: zincir 3 hayalete vurur (4. ve menzil dışı değil), çizgi çizilir', () => {
    assert.ok(sim.bir.a > 0 && sim.bir.b > 0 && sim.bir.c > 0, JSON.stringify(sim.bir)); assert.equal(sim.bir.d, 0); assert.equal(sim.bir.uzak, 0); assert.equal(sim.bir.cizgi, true);
  });
  sina('6) şimşek her 1,2 sn\'de bir: ilk çarpma 0,6 sn\'de, ikincisi 1,8 sn\'de', () => { assert.ok(Math.abs(sim.iki.a - 2 * sim.dmg) < 1e-6, `${sim.iki.a} ${sim.dmg}`); });

  // ---------------- 7) boss payı ----------------
  const bos = await p.evaluate(() => {
    const o = {};
    for (const tur of ['ok', 'simsek']) {
      const P = __sahne({ toplam: 40, hasar: 10 }); totemKullan(tur); const T = totemDurum().t[tur];
      const bo = __gh(T.x + 90, T.y, { isBoss: true, r: 44, hp: 1000, maxHp: 1000, size: 90 });
      __ilerle(24);
      o[tur] = 1000 - bo.hp;
    }
    return o;
  });
  sina('7) boss: bir totem ömründe toplam hasar boss canının ≤ %10\'u (ok ve şimşek)', () => {
    assert.ok(bos.ok > 50 && bos.ok <= 100.01, String(bos.ok)); assert.ok(bos.simsek > 20 && bos.simsek <= 100.01, String(bos.simsek));
  });

  // ---------------- 8) duvara dikilmez ----------------
  const duvar = await p.evaluate(() => {
    const P = __sahne({ toplam: 40 }); const o = {};
    game.walls = [{ x: P.x - 60, y: P.y - 60, w: 120, h: 120 }];
    o.icerde = collidesWalls(P.x, P.y, DENGE.totem.yer);
    o.ok = totemKullan('ok'); const T = totemDurum().t.ok;
    o.carpiyor = T ? collidesWalls(T.x, T.y, DENGE.totem.yer) : null; o.uzak = T ? Math.hypot(T.x - P.x, T.y - P.y) : null;
    // duvara yakın ama içinde değil: yer aynı kalır
    game.walls = [{ x: P.x + 200, y: P.y - 60, w: 100, h: 120 }]; const k = totemKullan('kalkan'); const T2 = totemDurum().t.kalkan;
    o.yakin = Math.hypot(T2.x - P.x, T2.y - P.y);
    return o;
  });
  sina('8) duvarın içinde durulsa da totem duvara değmeyen en yakın boş yere dikilir', () => {
    assert.equal(duvar.icerde, true); assert.equal(duvar.ok, true); assert.equal(duvar.carpiyor, false); assert.ok(duvar.uzak > 30, String(duvar.uzak)); assert.equal(duvar.yakin, 0);
  });

  // ---------------- 9) çevrimiçi: yeni olay/alan yok ----------------
  const cev = await p.evaluate(() => {
    const P = __sahne({ toplam: 40, hasar: 0 }); totemKullan('ok'); totemKullan('kalkan'); totemKullan('simsek');
    const T = totemDurum().t;
    const g = __gh(T.ok.x + 120, T.ok.y, { hp: 4, maxHp: 4 }); g._idx = 7;
    game.enemyProjectiles.push({ x: T.kalkan.x + 100, y: T.kalkan.y, vx: 0, vy: 0, life: 3, _idx: 41 });
    const eskiMod = online.mode, eskiEv = online.pendingEvents;
    online.mode = 'client'; online.pendingEvents = []; online.uid = 'u1'; online.vurduklarim = new Map(); online.vuranlar = new Set();
    __ilerle(2.5);
    const ev = online.pendingEvents.slice(); const hp = g.hp; const mermi = game.enemyProjectiles.length;
    online.mode = eskiMod; online.pendingEvents = eskiEv;
    return { ev, hp, mermi };
  });
  sina('9) istemci: hasar mevcut "hit" olayıyla (gi, dmg, by), söndürülen mermi mevcut "mermi" olayıyla; yeni tür/alan yok; kendi hasarını yazmaz', () => {
    const turler = [...new Set(cev.ev.map((e) => e.type))].sort(); assert.deepEqual(turler, ['hit', 'mermi']);
    for (const e of cev.ev) { const izinli = e.type === 'hit' ? ['by', 'dmg', 'gi', 'type'] : ['by', 'gi', 'type']; assert.deepEqual(Object.keys(e).sort(), izinli); }
    assert.ok(cev.ev.some((e) => e.type === 'hit' && e.gi === 7 && e.dmg > 0)); assert.ok(cev.ev.some((e) => e.type === 'mermi' && e.gi === 41));
    assert.equal(cev.hp, 4); assert.equal(cev.mermi, 0);
  });
  const kural = JSON.parse(fs.readFileSync(path.join(WWW, '..', 'firebase', 'database.rules.json'), 'utf8'));
  sina('9) Firebase kuralı değişmedi gerekmez: totem alanı/olayı kurallarda yok', () => {
    assert.ok(!JSON.stringify(kural).toLowerCase().includes('totem'));
  });

  // ---------------- 10) Math.random yok ----------------
  const kaynak = fs.readFileSync(path.join(WWW, 'totem.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
  sina('10) totem.js kodunda Math.random yok', () => assert.ok(!/Math\.random/.test(kaynak)));
  const rnd = await p.evaluate(() => {
    // SES6: bildirim sesinin sürümünü ve perdesini ses-sentez.js rastgele seçer (yalnız yerelde duyulur, eşzamanlamaya girmez); sayılmaz
    const P = __sahne({ toplam: 40 }); const eski = Math.random; let say = 0; Math.random = () => { if (!/ses-sentez\.js/.test(new Error().stack || '')) say++; return 0.5; };
    game.walls = [{ x: P.x - 60, y: P.y - 60, w: 120, h: 120 }];
    totemKullan('ok'); totemKullan('kalkan'); totemKullan('simsek');
    const ctx = game.ctx;
    for (let i = 0; i < 60; i++) { totemGuncelle(1 / 60); totemZeminCiz(ctx); totemUstCiz(ctx); }
    Math.random = eski; return say;
  });
  sina('10) dikme + güncelleme + çizim sırasında Math.random çağrısı yok', () => assert.equal(rnd, 0));

  // ---------------- 11) i18n ----------------
  const dil = await p.evaluate(async () => {
    const anahtarlar = ['Ok Totemi', 'Kalkan Totemi', 'Şimşek Totemi', 'Yakındaki hayaletlere ok atar.', 'Düşman mermilerini söndürür, hasarı azaltır, hayaletleri yavaşlatır.', 'Zincir şimşekle 3 hayalete vurur.',
      '🗿 {ad} için yeni totem: {totem}!', '⏳ {ad} {sn} sonra hazır', '✓ Açık', '🔒 Toplam geliştirme {n}', '🗿 <b>Totem Kuleler</b>', 'Geliştirdikçe açılır; savaşta düğmeyle dikilir, süre bitince söner.', '🗿 Totem Kuleler'];
    return { anahtarlar };
  });
  const eksik = [];
  for (const l of ['en', 'es', 'zh', 'hi', 'ar']) {
    const s = fs.readFileSync(path.join(WWW, 'i18n', l + '.js'), 'utf8');
    for (const k of dil.anahtarlar) {
      const m = s.match(new RegExp('^  ' + JSON.stringify(k).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ': (".*"),$', 'm'));
      if (!m) { eksik.push(`${l}: ${k}`); continue; }
      const deger = JSON.parse(m[1]);
      for (const yt of k.match(/\{\w+\}/g) || []) if (!deger.includes(yt)) eksik.push(`${l}: yer tutucu ${yt} yok: ${k}`);
    }
  }
  sina('11) yeni metinler 5 dilde var ve yer tutucular korunmuş', () => assert.deepEqual(eksik, []));

  // ---------------- 12) açılış bildirimi bir kez ----------------
  const bil = await p.evaluate(() => {
    __sahne({ toplam: 7 }); save.totemGorulen = {};
    const toast = []; const eski = window.showToast; window.showToast = (m) => toast.push(m);
    const ck = save.selectedChar;
    save.upgradesByChar[ck].speed = 8 - save.upgradesByChar[ck].damage - save.upgradesByChar[ck].fireRate - save.upgradesByChar[ck].range;
    const a = totemAcilisKontrol(ck); const b2 = totemAcilisKontrol(ck);
    window.showToast = eski;
    return { a, b2, toast, kayit: save.totemGorulen[ck] };
  });
  sina('12) yeni totem açılınca bir kez bildirim (ikinci kontrol sessiz), kayda yazılır', () => { assert.equal(bil.a, true); assert.equal(bil.b2, false); assert.equal(bil.toast.length, 1); assert.match(bil.toast[0], /Ok Totemi/); assert.equal(bil.kayit, 1); });

  // ---------------- 13) karakter ekranı ve geliştirme menüsü: kilit + koşul ----------------
  const ekr = await p.evaluate(() => {
    __sv(10); const ck = save.selectedChar; save.unlockedChars[ck] = true;
    openCharacters(); karakterDetayAc(ck);
    const satirlar = () => [...document.querySelectorAll('#character-detail .totem-satir')].map((e) => ({ tur: e.dataset.totem, acik: e.classList.contains('acik'), durum: e.querySelector('.totem-durum').textContent.trim() }));
    const k1 = satirlar();
    __sv(16); karakterDetayCiz(); const k2 = satirlar();
    openShop(); showShopTab('upgrades');
    const dukkan = [...document.querySelectorAll('#shop-content .totem-satir')].map((e) => e.querySelector('.totem-durum').textContent.trim());
    return { k1, k2, dukkan };
  });
  sina('13) karakter ekranında koşul yazılı: 10 → "Toplam geliştirme 8" açık, 16/24 kilitli', () => {
    assert.equal(ekr.k1.length, 3); assert.equal(ekr.k1[0].acik, true); assert.equal(ekr.k1[1].acik, false); assert.match(ekr.k1[1].durum, /Toplam geliştirme 16/); assert.match(ekr.k1[2].durum, /Toplam geliştirme 24/);
    assert.deepEqual(ekr.k2.map((x) => x.acik), [true, true, false]);
  });
  sina('13) geliştirme (mağaza) menüsünde de üç satır, kilit ve koşulla', () => { assert.equal(ekr.dukkan.length, 3); assert.match(ekr.dukkan[2], /Toplam geliştirme 24/); });

  // ---------------- 14) görseller (ekran görüntüsü) ----------------
  await p.evaluate(() => { typeof closeShop === 'function' && closeShop(); });
  await p.evaluate(() => {
    const P = __sahne({ toplam: 40, hasar: 6 }); refreshWeaponBar(); P.invuln = 1e9;
    P.x -= 150;
    totemKullan('kalkan'); P.x += 160; totemKullan('ok'); P.x += 160; totemKullan('simsek'); P.x -= 160;
    const T = totemDurum().t;
    for (const [dx, dy] of [[-250, -60], [-230, 20], [-280, 90], [90, -150], [140, -120], [330, 60], [360, 100], [380, 20]]) __gh(P.x + dx, P.y + dy, { hp: 40, maxHp: 40, speed: 22 });
    game.enemyProjectiles.push({ x: T.kalkan.x - 200, y: T.kalkan.y - 20, vx: 60, vy: 0, life: 9 });
    game.camera.x = P.x - game.W / 2; game.camera.y = P.y - game.H / 2;
  });
  await p.waitForTimeout(700);
  await p.evaluate(() => { __ilerle(1.35, null, 1 / 60); render(); });
  await p.screenshot({ path: path.join(PNG, 'tot1-uc-totem.png') });
  await p.evaluate(() => { __ilerle(1.15); render(); });
  await p.screenshot({ path: path.join(PNG, 'tot1-uc-totem-2.png') });
  const gorselVar = await p.evaluate(() => ['totem-ok', 'totem-kalkan', 'totem-simsek', 'totem-ok-mermi', 'totem-aura', 'totem-kivilcim'].map((k) => !!gorsel(k)));
  sina('14) totem resimleri yüklü (ChatGPT paftası TT01)', () => assert.deepEqual(gorselVar, [true, true, true, true, true, true]));
  await p.evaluate(() => { __sv(10); const ck = save.selectedChar; save.unlockedChars[ck] = true; openCharacters(); karakterDetayAc(ck); const e = document.querySelector('#character-detail .char-totem'); e && e.scrollIntoView({ block: 'center' }); });
  await p.waitForTimeout(500);
  await p.screenshot({ path: path.join(PNG, 'tot1-karakter-8.png') });
  await p.evaluate(() => { __sv(30); karakterDetayCiz(); const e = document.querySelector('#character-detail .char-totem'); e && e.scrollIntoView({ block: 'center' }); });
  await p.waitForTimeout(300);
  await p.screenshot({ path: path.join(PNG, 'tot1-karakter-30.png') });
  await p.evaluate(() => { openShop(); showShopTab('upgrades'); const e = document.querySelector('#shop-content .totem-kutu'); e && e.scrollIntoView({ block: 'center' }); });
  await p.waitForTimeout(400);
  await p.screenshot({ path: path.join(PNG, 'tot1-gelistirme-menusu.png') });
  await p.context().close();

  // ---------------- 15) az hareket: sade ----------------
  const pa = await sayfa(844, 390, true);
  const az = await pa.evaluate(() => {
    const P = __sahne({ toplam: 40 }); totemKullan('ok'); totemKullan('simsek'); const T = totemDurum().t.ok;
    __ilerle(0.1);
    const o = totemOran(T, true), kalan = [];
    __gh(P.x + 100, P.y, { hp: 99, maxHp: 99 }); __ilerle(1);
    const orn = totemOran(T, aeAzHareket());
    render();
    return { az: aeAzHareket(), e: orn.e, a: orn.a, tepkiEtki: T.tepki, normalE: totemOran({ t: 0.1, sure: 22 }, false).e };
  });
  sina('15) az hareket: totem yükselme animasyonsuz tam boyda, sönme yanıp sönmeden, çizim hatasız', () => {
    assert.equal(az.az, true); assert.equal(az.e, 1); assert.equal(az.a, 1); assert.ok(az.normalE < 1, 'normal kipte yükselme var');
  });
  await pa.context().close();

  // ---------------- 16) 390×844 TR açık tema: düğmeler, çakışma, taşma ----------------
  async function hudDene(en, boy, dil, karanlik, ad) {
    const pg = await sayfa(en, boy, false, dil, karanlik);
    const s = await pg.evaluate(() => {
      save.balon = true; save.balonSarj = 100; const P = __sahne({ toplam: 40 });
      const st = ensureAmmoStock(save.selectedChar); Object.keys(WEAPONS).forEach((k) => { st[k] = 3; });
      refreshWeaponBar(); totemDugmeYaz(true); balonDugmeYaz(true);
      __ilerle(0.2); totemKullan('ok'); __ilerle(0.2);
      const r = (e) => { const q = e.getBoundingClientRect(); return { l: q.left, t: q.top, w: q.width, h: q.height }; };
      const dugmeler = ['totem-ok', 'totem-kalkan', 'totem-simsek'].map((i) => ({ id: i, r: r(document.getElementById(i)) }));
      const digerleri = [...document.querySelectorAll('#weapon-bar > *'), document.getElementById('inv-btn'), document.getElementById('balon-btn'), document.getElementById('joystick'), document.getElementById('pause-btn'), document.getElementById('power-bar')]
        .filter((e) => e && e.offsetParent !== null).map((e) => ({ id: e.id || e.className, r: r(e) }));
      const kes = [];
      const daire = (a, b2) => { const ax = a.l + a.w / 2, ay = a.t + a.h / 2, bx = b2.l + b2.w / 2, by = b2.t + b2.h / 2; return Math.hypot(ax - bx, ay - by) < a.w / 2 + b2.w / 2 - 2; };
      for (const d of dugmeler) {
        for (const o of digerleri) if (o.r.w > 0 && (o.id === 'joystick' ? false : daire(d.r, o.r))) kes.push(d.id + '×' + o.id);
      }
      for (let i = 0; i < dugmeler.length; i++) for (let j = i + 1; j < dugmeler.length; j++) if (daire(dugmeler[i].r, dugmeler[j].r)) kes.push(dugmeler[i].id + '×' + dugmeler[j].id);
      // joystick dikdörtgen kesişimi
      const jy = digerleri.find((x) => x.id === 'joystick');
      if (jy) for (const d of dugmeler) { const a = d.r, q = jy.r; if (a.l < q.l + q.w && a.l + a.w > q.l && a.t < q.t + q.h && a.t + a.h > q.t) kes.push(d.id + '×joystick'); }
      const ust = [...document.querySelectorAll('.hud-sira, #hud, .hud-ust')].filter((e) => e.offsetParent !== null).map((e) => ({ id: e.id || e.className, r: r(e) }));
      for (const d of dugmeler) for (const u of ust) { const a = d.r, q = u.r; if (a.l < q.l + q.w && a.l + a.w > q.l && a.t < q.t + q.h && a.t + a.h > q.t) kes.push(d.id + '×' + u.id); }
      return { dugmeler, kes, W: innerWidth, H: innerHeight, dir: document.documentElement.dir, tasma: document.documentElement.scrollWidth > innerWidth + 1, sure: [...document.querySelectorAll('.totem-btn .totem-sure')].map((e) => e.textContent) };
    });
    await pg.evaluate(() => render());
    await pg.screenshot({ path: path.join(PNG, `tot1-hud-${ad}.png`) });
    await pg.context().close();
    return s;
  }
  for (const [en, boy, dil, kar, ad] of [[390, 844, 'tr', false, '390x844-tr'], [340, 700, 'ar', true, '340-ar-koyu'], [844, 390, 'tr', false, '844x390-tr'], [340, 600, 'tr', false, '340x600-tr']]) {
    const s = await hudDene(en, boy, dil, kar, ad);
    sina(`16) ${ad}: üç düğme ≥ 44 px ve ekranda; yay/balon/joystick/üst HUD ile çakışma yok; yatay taşma yok${dil === 'ar' ? '; dir=rtl' : ''}`, () => {
      for (const d of s.dugmeler) { assert.ok(d.r.w >= 44 && d.r.h >= 44, JSON.stringify(d)); assert.ok(d.r.l >= 0 && d.r.t >= 0 && d.r.l + d.r.w <= s.W && d.r.t + d.r.h <= s.H, JSON.stringify(d)); }
      assert.deepEqual(s.kes, [], JSON.stringify(s.kes)); assert.equal(s.tasma, false);
      if (dil === 'ar') assert.equal(s.dir, 'rtl');
    });
  }

  sina('17) sayfa hatası yok', () => assert.deepEqual(hatalar, []));
} finally {
  await b.close(); sunucu.close();
}
console.log(sonuclar.join('\n'));
process.exit(sonuclar.some((s) => s.startsWith('✗')) ? 1 : 0);
