// Hayalet Avcıları — BAL1: Bombardıman Balonu (balon.js): mağaza, HUD düğmesi, 90 sn şarj (BAL5), arkadan giriş, bomba kümeleri,
// boss tavanı, determinizm, az hareket, kare başına nesne üretimi yok, çevrimiçi olay.
// Çalıştırma: node test/bal1.test.mjs   (BAL1_PNG=<klasör> verilirse ekran görüntüleri kaydedilir)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const PNG = process.env.BAL1_PNG || '/tmp/claude-0/-home-user/814d5ae9-595f-526b-863f-b830bf5007a1/scratchpad';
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

async function sayfa(en = 844, boy = 390, azHareket = false, dil = 'tr') {
  const ctx = await b.newContext({ viewport: { width: en, height: boy }, hasTouch: true, reducedMotion: azHareket ? 'reduce' : 'no-preference' });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => hatalar.push(`${en}x${boy}: ${e.stack || e.message}`));
  await p.addInitScript((d) => {
    localStorage.setItem('hayaletAvcilariDil', d);
    localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  }, dil);
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof balonKullan === 'function' && !!GORSEL_LISTESI);
  await p.evaluate(() => {
    window.requestAnimationFrame = () => 0; // döngü elle sürülür: deterministik
    window.__sahne = (ek = {}) => {
      save.playerName = save.playerName || 'Deniz';
      save.balon = ek.balon ?? true; if (!ek.koru) save.balonSarj = 0;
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
    window.__sabit = null; // BAL3: savrulan hayaletler yarım saniyede ilk yerlerine döner (gerçek oyunda oyuncuya yürürler)
    { const _il = window.__ilerle; window.__ilerle = (sn, fn, dt) => _il(sn, (i) => { if (window.__sabit && i % 30 === 0) for (const [g, x, y] of window.__sabit) if (g.hp > 0 && Math.hypot(g.x - x, g.y - y) > 50) { g.x = x; g.y = y; } if (fn) fn(i); }, dt); }
    window.__kume = (P) => { // BAL3: balon yalnız menzildeki (200 px) ve pencerenin ulaşılabilir (alt) bölgesindeki hayaletlere atar: kümeler orada
      const o = [];
      for (const [dx, dy] of [[110, 60], [150, 80], [130, 100], [165, 70]]) o.push(__gh(P.x + dx, P.y + dy));
      for (const [dx, dy] of [[-120, 90], [-150, 110], [-100, 120]]) o.push(__gh(P.x + dx, P.y + dy));
      for (const [dx, dy] of [[20, 140], [50, 150], [-10, 150]]) o.push(__gh(P.x + dx, P.y + dy));
      return o;
    };
  });
  return p;
}

try {
  // ---------------- 1) mağaza: fiyat ve satın alma ----------------
  const p = await sayfa();
  const dukkan = await p.evaluate(() => {
    save.balon = false; save.balonSarj = 0; save.para = DENGE.balonFiyat - 1;
    openShop(); showShopTab('upgrades');
    const bul = () => [...document.querySelectorAll('#shop-content .shop-item')].find((e) => /Bombardıman Balonu/.test(e.textContent));
    const ik = bul(); const d0 = ik.querySelector('button');
    const once = { metin: d0.textContent.trim(), kapali: d0.disabled, para: save.para };
    save.para = DENGE.balonFiyat; refreshShop();
    const d1 = bul().querySelector('button');
    const yeter = { metin: d1.textContent.trim(), kapali: d1.disabled };
    d1.click();
    const sonra = { balon: save.balon, para: save.para, sarj: save.balonSarj, metin: bul().querySelector('button').textContent.trim() };
    const digerleri = [...document.querySelectorAll('#shop-content .shop-item button')].map((x) => x.textContent).filter((m) => /💰/.test(m)).map((m) => parseInt(m.replace(/\D/g, ''), 10));
    return { once, yeter, sonra, fiyat: DENGE.balonFiyat, enPahali: Math.max(...digerleri.filter((n) => n !== DENGE.balonFiyat), 250000), ad: bul().querySelector('.item-name').textContent };
  });
  sina('1) mağazada 400000 💰, mağazanın en pahalısı (> İkinci Bot 250000); yetmeyince kapalı', () => {
    assert.equal(dukkan.fiyat, 400000); assert.ok(dukkan.fiyat > dukkan.enPahali);
    assert.match(dukkan.once.metin, /400000/); assert.equal(dukkan.once.kapali, true);
    assert.equal(dukkan.yeter.kapali, false);
  });
  sina('1) satın alınca para düşer, kalıcı alındı, şarj 0 (hemen hazır)', () => {
    assert.equal(dukkan.sonra.balon, true); assert.equal(dukkan.sonra.para, 0); assert.equal(dukkan.sonra.sarj, 0);
    assert.match(dukkan.sonra.metin, /Alındı/);
  });
  await p.waitForTimeout(2500);
  await p.evaluate(() => { const e = [...document.querySelectorAll('#shop-content .shop-item')].find((x) => /Bombardıman Balonu/.test(x.textContent)); e.scrollIntoView({ block: 'center' }); });
  await p.waitForTimeout(300);
  await p.screenshot({ path: path.join(PNG, 'bal1-magaza.png') });

  // ---------------- 2) HUD düğmesi yalnız satın alınınca ----------------
  const dugme = await p.evaluate(() => {
    __sahne({ balon: false });
    refreshWeaponBar();
    const el = document.getElementById('balon-btn');
    const yok = getComputedStyle(el).display;
    save.balon = true; refreshWeaponBar();
    const r = el.getBoundingClientRect();
    return { yok, var: getComputedStyle(el).display, hazir: el.classList.contains('hazir'), r: { l: r.left, t: r.top, w: r.width, h: r.height }, W: innerWidth, H: innerHeight, ad: el.getAttribute('aria-label') };
  });
  sina('2) düğme satın alınmadan gizli, alınınca görünür ve hazır', () => {
    assert.equal(dukkan.sonra.balon, true); assert.equal(dugme.yok, 'none'); assert.notEqual(dugme.var, 'none'); assert.equal(dugme.hazir, true);
  });
  sina('2) düğme ekran içinde ve ≥ 44 px', () => {
    const r = dugme.r;
    assert.ok(r.w >= 44 && r.h >= 44, JSON.stringify(r)); assert.ok(r.l >= 0 && r.t >= 0 && r.l + r.w <= dugme.W && r.t + r.h <= dugme.H, JSON.stringify(r));
    assert.ok(dugme.ad);
  });
  // düğme silah çubuğu ve ana düğmeyle çakışmaz
  const cakisma = await p.evaluate(() => {
    const st = game.player.charKey; const stok = ensureAmmoStock(st); Object.keys(WEAPONS).forEach((k) => { stok[k] = 3; }); save.silahSecim = [];
    refreshWeaponBar();
    const daire = (e) => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, r: Math.min(r.width, r.height) / 2 }; };
    const a = daire(document.getElementById('balon-btn'));
    const kes = (c) => Math.hypot(a.x - c.x, a.y - c.y) < a.r + 4 + c.r; // yuvarlak düğmeler; şarj halkası 4 px dışarıda
    const diger = [...document.querySelectorAll('#weapon-bar > *'), document.getElementById('inv-btn'), document.querySelector('.joystick')].filter(Boolean);
    return diger.filter((e) => e.offsetParent !== null && kes(daire(e))).map((e) => e.className);
  });
  sina('2) düğme silah yayı, ana düğme ve joystick ile çakışmaz (844×390)', () => assert.deepEqual(cakisma, [], JSON.stringify(cakisma)));

  // ---------------- 3) kullanım ve 90 sn şarj (BAL5) ----------------
  const sarj = await p.evaluate(() => {
    __sahne(); refreshWeaponBar();
    const hazirOnce = balonHazirMi();
    const k1 = balonKullan();
    const s0 = save.balonSarj, uc = balonAktifMi();
    const k2 = balonKullan(); // şarjdayken ikinci kullanım yok
    const kayit0 = JSON.parse(localStorage.getItem(SAVE_KEY)).balonSarj;
    __ilerle(30, null, 0.1);
    const s100 = save.balonSarj;
    // duraklatma: gameLoop update çağırmaz → şarj durur
    game.paused = true;
    for (let i = 0; i < 5; i++) gameLoop(performance.now() + 16 * (i + 1), _donguNo);
    const sDur = save.balonSarj;
    game.paused = false;
    __ilerle(30, null, 0.1);
    const s200 = save.balonSarj;
    const btnMetin = document.querySelector('#balon-btn .balon-sure').textContent;
    const kayit1 = JSON.parse(localStorage.getItem(SAVE_KEY)).balonSarj;
    // bölümler arası: yeni oyun kurulunca şarj korunur
    __sahne({ koru: true });
    const sYeni = save.balonSarj;
    __ilerle(30.5, null, 0.1);
    const sBitis = save.balonSarj, hazirSon = balonHazirMi();
    const k3 = (() => { const a = balonKullan(); if (a) balonDurum() && 0; return a; })();
    return { hazirOnce, k1, s0, uc, k2, kayit0, s100, sDur, s200, btnMetin, kayit1, sYeni, sBitis, hazirSon, k3, sureYazi: balonSureYazi(200) };
  });
  sina('3) kullanınca 90 sn şarj başlar, şarjdayken yeniden kullanılmaz, kayda yazılır', () => {
    assert.equal(sarj.hazirOnce, true); assert.equal(sarj.k1, true); assert.equal(sarj.s0, 90); assert.equal(sarj.uc, true);
    assert.equal(sarj.k2, false); assert.equal(sarj.kayit0, 90);
  });
  sina('3) şarj oyun süresiyle işler (30 sn → 60), duraklatmada durur, kayıt güncellenir', () => {
    assert.ok(Math.abs(sarj.s100 - 60) < 0.6, 's100 ' + sarj.s100);
    assert.equal(sarj.sDur, sarj.s100);
    assert.ok(Math.abs(sarj.s200 - 30) < 0.6, 's200 ' + sarj.s200);
    assert.ok(sarj.kayit1 <= 40 && sarj.kayit1 >= 25, 'kayıt ' + sarj.kayit1);
    assert.match(sarj.btnMetin, /^0:3[01]$/); // kayan toplama payı
  });
  sina('3) yeni bölüm/oyun şarjı sıfırlamaz; 90 sn dolunca hazır ve yeniden kullanılır', () => {
    assert.ok(Math.abs(sarj.sYeni - sarj.s200) < 0.2, JSON.stringify([sarj.sYeni, sarj.s200]));
    assert.equal(sarj.sBitis, 0); assert.equal(sarj.hazirSon, true); assert.equal(sarj.k3, true);
  });

  // ---------------- 4) BAL3: oyuncunun yakınında belirir, yerinde solar (ayrıntılı sınama: bal3.test.mjs) ----------------
  const gecis = await p.evaluate(() => {
    const sonuc = {};
    for (const [ad, aci] of [['sag', 0], ['sol', Math.PI], ['asagi', Math.PI / 2]]) {
      save.balonSarj = 0;
      const P = __sahne({ facing: aci }); __kume(P);
      balonKullan();
      const B = balonDurum();
      const cam = game.camera;
      const ekranda = (x, y) => x > cam.x && x < cam.x + game.W && y > cam.y && y < cam.y + game.H;
      const bas = { mesafe: Math.hypot(B.x - P.x, B.y - P.y), alfa: B.alfa, ekranda: ekranda(B.x, B.y - B.irtifa) };
      let hep = true, sallanMax = 0, t = 0;
      __ilerle(20, () => { if (!balonAktifMi()) return; t += 1 / 60; if (!ekranda(B.x, B.y - B.irtifa)) hep = false; sallanMax = Math.max(sallanMax, Math.abs(B.sallan)); });
      sonuc[ad] = { bas, hep, bitti: !balonAktifMi(), sallanMax, sure: t };
    }
    return sonuc;
  });
  sina('4) balon oyuncunun YAKININDA belirir (ekran dışından değil): mesafe <= 200, ekranda, alfa 0\'dan başlar', () => {
    for (const k of Object.keys(gecis)) { const G = k + JSON.stringify(gecis[k]); assert.ok(gecis[k].bas.mesafe <= 200.5 && gecis[k].bas.ekranda && gecis[k].bas.alfa < 0.05, G); }
  });
  sina('4) uçuş boyunca ekranda kalır, 7-16 sn sonra biter, sepet sallanır', () => {
    for (const k of Object.keys(gecis)) { const G = k + JSON.stringify(gecis[k]); assert.equal(gecis[k].hep, true, G); assert.equal(gecis[k].bitti, true, G); assert.ok(gecis[k].sure >= 7 && gecis[k].sure <= 16, G); assert.ok(gecis[k].sallanMax > 0.02, 'normalde sepet sallanır'); }
  });

  // ---------------- 5) bombalar kümelere düşer, normal hayaletler ölür ----------------
  const kume = await p.evaluate(() => {
    const P = __sahne({ facing: 0 });
    const g = __kume(P); const n0 = g.length;
    balonKullan();
    const B = balonDurum();
    const hedefler = B.bomba.map((m) => ({ x: Math.round(m.x), y: Math.round(m.y) }));
    __ilerle(20);
    return { n0, hedefler, kalan: game.ghosts.filter((x) => x.hp > 0).length, toplam: game.ghosts.length, bombaSayisi: hedefler.length };
  });
  sina('5) planlı 12-14 bomba (BAL2); bombalar hayalet kümelerine düşer; küme hayaletlerinin hepsi ölür (ölünce kalan bombalar iptal: BAL3)', () => {
    assert.ok(kume.bombaSayisi >= 12 && kume.bombaSayisi <= 14, 'bomba ' + kume.bombaSayisi);
    assert.equal(kume.kalan, 0, `kalan ${kume.kalan}/${kume.n0}`);
  });
  const dagilim = await p.evaluate(() => {
    const P = __sahne({ facing: 0 });
    for (const [dx, dy] of [[110, 60], [150, 80], [130, 100], [165, 70], [-120, 90], [-150, 110], [-100, 120], [20, 140], [50, 150]]) __gh(P.x + dx, P.y + dy, { hp: 400, maxHp: 400 });
    window.__sabit = game.ghosts.map((g) => [g, g.x, g.y]);
    balonKullan(); const B = balonDurum(); const on = B.bomba.map(() => 0); let yakin = 0, en = 0, say = 0;
    __ilerle(16, () => { B.bomba.forEach((m, i) => { if (on[i] === 0 && m.durum === 1) { say++; const d = Math.min(...game.ghosts.map((g) => Math.hypot(g.x - m.x, g.y - m.y))); en = Math.max(en, d); if (d <= 57) yakin++; } on[i] = m.durum; }); });
    window.__sabit = null;
    return { yakin, say, en };
  });
  sina('5) bombaların hepsi hayaletlerin yanına düşer (en yakın hayalete <= 40 + bombaR x 0,1) ve en az 6 bomba atılır', () => assert.ok(dagilim.say >= 6 && dagilim.yakin === dagilim.say, JSON.stringify(dagilim)));

  // ---------------- 6) boss: sınırlı hasar ----------------
  const boss = await p.evaluate(() => {
    const P = __sahne({ facing: 0 });
    const bo = __gh(P.x + 120, P.y + 90, { isBoss: true, r: 44, hp: 1000, maxHp: 1000, size: 95 });
    balonKullan(); __ilerle(20);
    const tek = bo.hp;
    // kümelerle birlikte: boss en çok bomba payını aşmaz
    const P2 = __sahne({ facing: 0 });
    const bo2 = __gh(P2.x + 120, P2.y + 90, { isBoss: true, r: 44, hp: 1000, maxHp: 1000, size: 95 });
    __kume(P2); balonKullan(); __ilerle(20);
    return { tek, karisik: bo2.hp };
  });
  sina('6) boss tek başına: toplam hasar canının %20-30\'u (BAL5) (anlamlı ama sınırlı)', () => {
    const kayip = 1000 - boss.tek; assert.ok(kayip >= 200 && kayip <= 300.01, 'kayıp ' + kayip);
  });
  sina('6) kümelerle birlikte boss payı yine ≤ %30', () => assert.ok(1000 - boss.karisik <= 300.01 && boss.karisik < 1000, 'kayıp ' + (1000 - boss.karisik)));

  // ---------------- 7) deterministik ----------------
  const kosu = () => p.evaluate(() => {
    const P = __sahne({ facing: 0.3 });
    const g = __kume(P);
    let rastgele = 0; const eski = Math.random; Math.random = () => { rastgele++; return eski(); };
    balonKur(P.x, P.y, 0.3);
    Math.random = eski;
    balonKullan();
    const B = balonDurum(); const hedef = []; const on = B.bomba.map(() => 0);
    __ilerle(16, () => { B.bomba.forEach((m, i) => { if (on[i] === 0 && m.durum === 1) hedef.push([Math.round(m.x * 100) / 100, Math.round(m.y * 100) / 100]); on[i] = m.durum; }); });
    return { hedef, yol: hedef.length, rastgele, kaynak: '', kalan: game.ghosts.filter((x) => x.hp > 0).length, plan: B.bomba.length, W: game.W, H: game.H };
  });
  const k1 = await kosu(); const k2 = await kosu();
  const kaynak = fs.readFileSync(path.join(WWW, 'balon.js'), 'utf8').split('\n').filter((s) => !/^\s*(\/\/|\/\*|\*)/.test(s)).join('\n');
  sina('7) aynı durum → aynı bomba noktaları; kurulumda Math.random çağrısı yok', () => {
    // KMR1/KMR2: görüş 1050 birime açıldı; balon daha iyi noktadan atar, küme 2 bombada bitebilir (kalan bombalar BAL3 ile iptal)
    assert.ok(k1.hedef.length >= 3 || (k1.hedef.length >= 2 && k1.kalan === 0), JSON.stringify({ yol: k1.yol, kalan: k1.kalan, plan: k1.plan, W: k1.W, H: k1.H })); assert.deepEqual(k1.hedef, k2.hedef); assert.equal(k1.rastgele, 0, 'rastgele ' + k1.rastgele);
    assert.ok(!/Math\.random\s*\(/.test(kaynak.replace(/\/\/.*$/gm, '')), 'balon.js Math.random çağırıyor');
  });

  // ---------------- 8) kare başına nesne üretimi yok ----------------
  const nesne = await p.evaluate(() => {
    const P = __sahne({ facing: 0 });
    for (let i = 0; i < 6; i++) __gh(P.x + 600 + i * 30, P.y + 900); // ekran dışı hayaletler: patlama yok
    balonKullan();
    const B = balonDurum(), bomba0 = B.bomba;
    const say = () => game.effects.length + game.particles.length + game.projectiles.length + game.enemyProjectiles.length + game.ghosts.length + game.pickups.length;
    const bas = say(); let enFazla = 0, ayni = true;
    // yalnız ilk bomba düşene dek (ilk 0.8 sn'de bomba yok): uçuş kare başına nesne üretmez
    __ilerle(0.5, () => { enFazla = Math.max(enFazla, Math.abs(say() - bas)); if (B.bomba !== bomba0 || balonDurum() !== B) ayni = false; });
    return { bas, enFazla, ayni };
  });
  sina('8) uçuş sırasında (bomba patlamadan) nesne sayısı sabit; bomba dizisi yeniden kurulmaz', () => {
    assert.equal(nesne.enFazla, 0, JSON.stringify(nesne)); assert.equal(nesne.ayni, true, 'dizi yeniden kuruldu');
  });

  // ---------------- 9) çevrimiçi: istemci olayı, kurucu boss tavanı ----------------
  const cev = await p.evaluate(() => {
    const P = __sahne({ facing: 0 });
    const g = __gh(P.x + 100, P.y); const eskiMod = online.mode, eskiEv = online.pendingEvents;
    online.mode = 'client'; online.pendingEvents = []; online.uid = 'u1'; online.vurduklarim = new Map();
    balonBombaPatlat({ x: g.x, y: g.y, s: 1 });
    const ev = online.pendingEvents.slice(); const hpIstemci = g.hp;
    online.mode = eskiMod; online.pendingEvents = eskiEv;
    // kurucu: gelen balon bombası olayı
    game.ghosts = [];
    const n = __gh(P.x + 100, P.y, { hp: 5, maxHp: 5 }); const bo = __gh(P.x + 105, P.y, { isBoss: true, r: 44, hp: 1000, maxHp: 1000 });
    applyHostEvent(ev[0]);
    return { ev, hpIstemci, normalOldu: game.ghosts.indexOf(n) < 0 || n.hp <= 0, bossKayip: 1000 - bo.hp, tavan: 1000 * BALON.bossOran / BALON.bomba };
  });
  sina('9) istemci mevcut areaDmg olayını yollar (r=170, dmg=45, yeni alan yok); kendi hasarını yazmaz', () => {
    assert.equal(cev.ev.length, 1); assert.equal(cev.ev[0].type, 'areaDmg'); assert.equal(cev.ev[0].r, 170); assert.equal(cev.ev[0].dmg, 45);
    assert.deepEqual(Object.keys(cev.ev[0]).sort(), ['by', 'dmg', 'r', 'type', 'x', 'y']); assert.equal(cev.hpIstemci, 5);
  });
  sina('9) kurucu olayı uygular: normal hayalet ölür, boss payı bomba başına tavanlı', () => {
    assert.equal(cev.normalOldu, true); assert.ok(Math.abs(cev.bossKayip - cev.tavan) < 0.01, `${cev.bossKayip} ${cev.tavan}`);
  });

  // ---------------- 10) görüntüler ----------------
  await p.evaluate(() => {
    const P = __sahne({ facing: 0 }); __kume(P); P.maxHp = 3; P.hp = 3; updateHUD(); refreshWeaponBar();
  });
  await p.waitForTimeout(900); // ekran geçiş solması bitsin
  await p.evaluate(() => { balonKullan(); __ilerle(2.1); render(); });
  await p.screenshot({ path: path.join(PNG, 'bal1-balon-bomba.png') });
  await p.evaluate(() => { __ilerle(0.55); render(); });
  await p.screenshot({ path: path.join(PNG, 'bal1-balon-patlama.png') });
  await p.evaluate(() => { __ilerle(8); __ilerle(60, null, 0.1); render(); });
  await p.screenshot({ path: path.join(PNG, 'bal1-hud-sarj.png'), clip: { x: 520, y: 150, width: 324, height: 240 } });
  const gorselVar = await p.evaluate(() => ['balon-govde', 'balon-sepet', 'balon-pervane', 'balon-bomba', 'balon-simge'].map((k) => !!gorsel(k)));
  sina('10) balon parça resimleri yüklü (ChatGPT paftası)', () => assert.deepEqual(gorselVar, [true, true, true, true, true]));
  await p.context().close();

  // ---------------- 11) az hareket ----------------
  const pa = await sayfa(844, 390, true);
  const az = await pa.evaluate(() => {
    save.balon = true; save.balonSarj = 0; const P = __sahne({ facing: 0 }); __kume(P); balonKullan();
    const B = balonDurum(); let sallan = 0, irt = 0;
    __ilerle(5, () => { if (balonAktifMi()) { sallan = Math.max(sallan, Math.abs(B.sallan)); irt = Math.max(irt, Math.abs(B.irtifa - B.irtBaz - B.ek)); } });
    return { sallan, irt, az: aeAzHareket() };
  });
  sina('11) az hareket tercihinde balon sallanmaz ve süzülme salınımı yok', () => { assert.equal(az.az, true); assert.equal(az.sallan, 0); assert.ok(az.irt < 1e-9, String(az.irt)); });
  await pa.context().close();

  // ---------------- 12) dar telefon, Arapça: düğme ekranda, sayfa hatasız ----------------
  const pd = await sayfa(340, 700, false, 'ar');
  const dar = await pd.evaluate(() => {
    __sahne({ koru: true }); save.balonSarj = 120; refreshWeaponBar();
    const el = document.getElementById('balon-btn'), r = el.getBoundingClientRect();
    const sepet = [...document.querySelectorAll('#weapon-bar > *'), document.getElementById('inv-btn')].filter(Boolean).filter((e) => e.offsetParent !== null);
    const kes = sepet.filter((c) => { const q = c.getBoundingClientRect(); return Math.hypot(r.left + r.width / 2 - q.left - q.width / 2, r.top + r.height / 2 - q.top - q.height / 2) < r.width / 2 + 4 + q.width / 2; }).length;
    return { r: { l: r.left, t: r.top, w: r.width, h: r.height }, W: innerWidth, H: innerHeight, dir: document.documentElement.dir, kes, yazi: el.querySelector('.balon-sure').textContent, tasma: document.documentElement.scrollWidth > innerWidth + 1 };
  });
  await pd.evaluate(() => render());
  await pd.screenshot({ path: path.join(PNG, 'bal1-hud-ar-340.png') });
  sina('12) AR 340 px: düğme ekranda, yay düğmeleriyle çakışmaz, yatay taşma yok, şarj yazısı var', () => {
    assert.equal(dar.dir, 'rtl'); assert.ok(dar.r.l >= 0 && dar.r.l + dar.r.w <= dar.W && dar.r.t >= 0 && dar.r.t + dar.r.h <= dar.H, JSON.stringify(dar.r));
    assert.equal(dar.kes, 0, JSON.stringify(dar)); assert.equal(dar.tasma, false); assert.equal(dar.yazi, '2:00');
  });
  await pd.context().close();

  sina('13) sayfa hatası yok', () => assert.deepEqual(hatalar, []));
} finally {
  await b.close(); sunucu.close();
}
console.log(sonuclar.join('\n'));
process.exit(sonuclar.some((s) => s.startsWith('✗')) ? 1 : 0);
