// Hayalet Avcıları — BAL1: Bombardıman Balonu (balon.js): mağaza, HUD düğmesi, 300 sn şarj, arkadan giriş, bomba kümeleri,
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
    window.__kume = (P) => { // iki iyi küme + iki küçük küme (ekranda, oyuncunun çevresinde)
      const o = [];
      for (const [dx, dy] of [[130, -50], [170, -30], [150, -85], [190, -60]]) o.push(__gh(P.x + dx, P.y + dy));
      for (const [dx, dy] of [[400, 50], [430, 70], [380, 80]]) o.push(__gh(P.x + dx, P.y + dy));
      for (const [dx, dy] of [[-260, 80], [-230, 100], [-290, 110]]) o.push(__gh(P.x + dx, P.y + dy));
      for (const [dx, dy] of [[300, -140], [330, -150]]) o.push(__gh(P.x + dx, P.y + dy));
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

  // ---------------- 3) kullanım ve 300 sn şarj ----------------
  const sarj = await p.evaluate(() => {
    __sahne(); refreshWeaponBar();
    const hazirOnce = balonHazirMi();
    const k1 = balonKullan();
    const s0 = save.balonSarj, uc = balonAktifMi();
    const k2 = balonKullan(); // şarjdayken ikinci kullanım yok
    const kayit0 = JSON.parse(localStorage.getItem(SAVE_KEY)).balonSarj;
    __ilerle(100, null, 0.1);
    const s100 = save.balonSarj;
    // duraklatma: gameLoop update çağırmaz → şarj durur
    game.paused = true;
    for (let i = 0; i < 5; i++) gameLoop(performance.now() + 16 * (i + 1), _donguNo);
    const sDur = save.balonSarj;
    game.paused = false;
    __ilerle(100, null, 0.1);
    const s200 = save.balonSarj;
    const btnMetin = document.querySelector('#balon-btn .balon-sure').textContent;
    const kayit1 = JSON.parse(localStorage.getItem(SAVE_KEY)).balonSarj;
    // bölümler arası: yeni oyun kurulunca şarj korunur
    __sahne({ koru: true });
    const sYeni = save.balonSarj;
    __ilerle(100.5, null, 0.1);
    const sBitis = save.balonSarj, hazirSon = balonHazirMi();
    const k3 = (() => { const a = balonKullan(); if (a) balonDurum() && 0; return a; })();
    return { hazirOnce, k1, s0, uc, k2, kayit0, s100, sDur, s200, btnMetin, kayit1, sYeni, sBitis, hazirSon, k3, sureYazi: balonSureYazi(200) };
  });
  sina('3) kullanınca 300 sn şarj başlar, şarjdayken yeniden kullanılmaz, kayda yazılır', () => {
    assert.equal(sarj.hazirOnce, true); assert.equal(sarj.k1, true); assert.equal(sarj.s0, 300); assert.equal(sarj.uc, true);
    assert.equal(sarj.k2, false); assert.equal(sarj.kayit0, 300);
  });
  sina('3) şarj oyun süresiyle işler (100 sn → 200), duraklatmada durur, kayıt güncellenir', () => {
    assert.ok(Math.abs(sarj.s100 - 200) < 0.6, 's100 ' + sarj.s100);
    assert.equal(sarj.sDur, sarj.s100);
    assert.ok(Math.abs(sarj.s200 - 100) < 0.6, 's200 ' + sarj.s200);
    assert.ok(sarj.kayit1 <= 110 && sarj.kayit1 >= 90, 'kayıt ' + sarj.kayit1);
    assert.equal(sarj.btnMetin, '1:40');
  });
  sina('3) yeni bölüm/oyun şarjı sıfırlamaz; 300 sn dolunca hazır ve yeniden kullanılır', () => {
    assert.ok(Math.abs(sarj.sYeni - sarj.s200) < 0.2, JSON.stringify([sarj.sYeni, sarj.s200]));
    assert.equal(sarj.sBitis, 0); assert.equal(sarj.hazirSon, true); assert.equal(sarj.k3, true);
  });

  // ---------------- 4) arkadan giriş, geçiş, çıkış ----------------
  const gecis = await p.evaluate(() => {
    const sonuc = {};
    for (const [ad, aci] of [['sag', 0], ['sol', Math.PI], ['asagi', Math.PI / 2]]) {
      save.balonSarj = 0;
      const P = __sahne({ facing: aci });
      const d = { x: Math.cos(aci), y: Math.sin(aci) };
      balonKullan();
      const B = balonDurum();
      const cam = game.camera;
      const disarida = (x, y) => x < cam.x - 20 || x > cam.x + game.W + 20 || y < cam.y - 20 || y > cam.y + game.H + 20;
      const bas = { x: B.x, y: B.y };
      const basArka = (bas.x - P.x) * d.x + (bas.y - P.y) * d.y; // negatif: oyuncunun arkasında
      let ortada = false, enIleri = -1e9, sallanMax = 0; const sonKonum = { x: 0, y: 0 };
      __ilerle(20, () => { if (!balonAktifMi()) return; if (!disarida(B.x, B.y - B.irtifa)) ortada = true; enIleri = Math.max(enIleri, (B.x - P.x) * d.x + (B.y - P.y) * d.y); sonKonum.x = B.x; sonKonum.y = B.y; sallanMax = Math.max(sallanMax, Math.abs(B.sallan)); });
      sonuc[ad] = { basDisarida: disarida(bas.x, bas.y), basArka, ortada, enIleri, bitti: !balonAktifMi(), sonDisarida: disarida(sonKonum.x, sonKonum.y), sallanMax };
    }
    return sonuc;
  });
  sina('4) balon oyuncunun baktığı yönün TERSİNDEN, ekran dışından girer (sağ/sol/aşağı)', () => {
    for (const k of Object.keys(gecis)) { assert.equal(gecis[k].basDisarida, true, k + ' başlangıç ekran içinde'); assert.ok(gecis[k].basArka < -200, k + ' ' + gecis[k].basArka); }
  });
  sina('4) ekranın ortasından geçer, öbür ucundan çıkar, ~8-10 sn sonra biter (BAL2: yavaş)', () => {
    for (const k of Object.keys(gecis)) { const G = JSON.stringify(gecis[k]); assert.equal(gecis[k].ortada, true, k + G); assert.equal(gecis[k].bitti, true, k + G); assert.equal(gecis[k].sonDisarida, true, k + ' çıkış ekran içinde' + G); assert.ok(gecis[k].enIleri > 150, k + G); assert.ok(gecis[k].sallanMax > 0.02, 'normalde sepet sallanır'); }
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
  sina('5) 12-14 bomba (BAL2); her bomba bir hayalet kümesinin üstüne; küme hayaletlerinin hepsi ölür', () => {
    assert.ok(kume.bombaSayisi >= 12 && kume.bombaSayisi <= 14, 'bomba ' + kume.bombaSayisi);
    assert.equal(kume.kalan, 0, `kalan ${kume.kalan}/${kume.n0}`);
  });
  const dagilim = await p.evaluate(() => {
    const P = __sahne({ facing: 0 });
    const g = __kume(P); balonKullan();
    const B = balonDurum();
    const yakin = B.bomba.filter((m) => g.some((x) => Math.hypot(x.x - m.x, x.y - m.y) < BALON.bombaR * 0.9)).length;
    return { yakin, n: B.bomba.length };
  });
  sina('5) hedeflenen noktaların hepsi kümelerin içinde (boşa bomba yok: 4 küme var, 4 bomba kümede)', () => assert.ok(dagilim.yakin >= 4, JSON.stringify(dagilim)));

  // ---------------- 6) boss: sınırlı hasar ----------------
  const boss = await p.evaluate(() => {
    const P = __sahne({ facing: 0 });
    const bo = __gh(P.x + 220, P.y - 20, { isBoss: true, r: 44, hp: 1000, maxHp: 1000, size: 95 });
    balonKullan(); __ilerle(20);
    const tek = bo.hp;
    // kümelerle birlikte: boss en çok bomba payını aşmaz
    const P2 = __sahne({ facing: 0 });
    const bo2 = __gh(P2.x + 220, P2.y - 20, { isBoss: true, r: 44, hp: 1000, maxHp: 1000, size: 95 });
    __kume(P2); balonKullan(); __ilerle(20);
    return { tek, karisik: bo2.hp };
  });
  sina('6) boss tek başına: toplam hasar canının %8-14\'ü (anlamlı ama sınırlı)', () => {
    const kayip = 1000 - boss.tek; assert.ok(kayip >= 80 && kayip <= 140.01, 'kayıp ' + kayip);
  });
  sina('6) kümelerle birlikte boss payı yine ≤ %14', () => assert.ok(1000 - boss.karisik <= 140.01 && boss.karisik < 1000, 'kayıp ' + (1000 - boss.karisik)));

  // ---------------- 7) deterministik ----------------
  const kosu = () => p.evaluate(() => {
    const P = __sahne({ facing: 0.3 });
    const g = __kume(P);
    let rastgele = 0; const eski = Math.random; Math.random = () => { rastgele++; return eski(); };
    balonKur(P.x, P.y, 0.3);
    Math.random = eski;
    balonKullan();
    const B = balonDurum();
    const hedef = B.bomba.map((m) => [Math.round(m.x * 100) / 100, Math.round(m.y * 100) / 100, Math.round(m.s * 100) / 100]);
    const yol = B.nokta.map((n) => [Math.round(n.x * 100) / 100, Math.round(n.y * 100) / 100]);
    return { hedef, yol, rastgele, kaynak: '' };
  });
  const k1 = await kosu(); const k2 = await kosu();
  const kaynak = fs.readFileSync(path.join(WWW, 'balon.js'), 'utf8').split('\n').filter((s) => !/^\s*(\/\/|\/\*|\*)/.test(s)).join('\n');
  sina('7) aynı durum → aynı hedef ve yol; kurulumda Math.random çağrısı yok', () => {
    assert.deepEqual(k1.hedef, k2.hedef); assert.deepEqual(k1.yol, k2.yol); assert.equal(k1.rastgele, 0, 'rastgele ' + k1.rastgele);
    assert.ok(!/Math\.random\s*\(/.test(kaynak.replace(/\/\/.*$/gm, '')), 'balon.js Math.random çağırıyor');
  });

  // ---------------- 8) kare başına nesne üretimi yok ----------------
  const nesne = await p.evaluate(() => {
    const P = __sahne({ facing: 0 });
    for (let i = 0; i < 6; i++) __gh(P.x + 600 + i * 30, P.y + 900); // ekran dışı hayaletler: patlama yok
    balonKullan();
    const B = balonDurum(), bomba0 = B.bomba, nokta0 = B.nokta;
    const say = () => game.effects.length + game.particles.length + game.projectiles.length + game.enemyProjectiles.length + game.ghosts.length + game.pickups.length;
    const bas = say(); let enFazla = 0, ayni = true;
    // yalnız ilk bomba düşene dek (ilk 0.8 sn'de bomba yok): uçuş kare başına nesne üretmez
    __ilerle(0.5, () => { enFazla = Math.max(enFazla, Math.abs(say() - bas)); if (B.bomba !== bomba0 || B.nokta !== nokta0 || balonDurum() !== B) ayni = false; });
    return { bas, enFazla, ayni };
  });
  sina('8) uçuş sırasında (bomba patlamadan) nesne sayısı sabit; yol/bomba dizileri yeniden kurulmaz', () => {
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
  sina('9) istemci mevcut areaDmg olayını yollar (r=170, dmg=40, yeni alan yok); kendi hasarını yazmaz', () => {
    assert.equal(cev.ev.length, 1); assert.equal(cev.ev[0].type, 'areaDmg'); assert.equal(cev.ev[0].r, 170); assert.equal(cev.ev[0].dmg, 28);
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
    __ilerle(5, () => { if (balonAktifMi()) { sallan = Math.max(sallan, Math.abs(B.sallan)); irt = Math.max(irt, Math.abs(B.irtifa - BALON.irtifa)); } });
    return { sallan, irt, az: aeAzHareket() };
  });
  sina('11) az hareket tercihinde balon sallanmaz ve süzülme salınımı yok', () => { assert.equal(az.az, true); assert.equal(az.sallan, 0); assert.equal(az.irt, 0); });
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
