// Hayalet Avcıları — TOT3: Totem seviyeleri (1-5; oyun parasıyla): yükseltme, seviye etkileri, kayıt göçü, arayüz, dikili totemde seviye göstergesi, yerleşim, Math.random, i18n.
// Çalıştırma: node test/tot3.test.mjs   (TOT3_PNG=<klasör> verilirse ekran görüntüleri oraya kaydedilir)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const PNG = process.env.TOT3_PNG || '/tmp/claude-0/-home-user/814d5ae9-595f-526b-863f-b830bf5007a1/scratchpad/tot3';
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
      game.camera.x = P.x - game.W / 2; game.camera.y = P.y - game.H / 2 - 60;
      window.__t = performance.now();
      return P;
    };
    window.__gh = (x, y, ek = {}) => { const g = Object.assign({ x, y, r: 22, speed: 0, hp: 5, maxHp: 5, size: 40 }, ek); game.ghosts.push(g); return g; };
    window.__ilerle = (sn, fn, dt = 1 / 60) => { const n = Math.round(sn / dt); for (let i = 0; i < n; i++) { window.__t += dt * 1000; update(dt, window.__t); if (fn) fn(i); } };
  });
  return p;
}

try {
  fs.mkdirSync(PNG, { recursive: true });
  const p = await sayfa();

  // ---------------- 1) yükseltme: para düşer, seviye artar; yetersiz para, kilit, tavan ----------------
  const yk = await p.evaluate(() => {
    const o = {};
    __sahne({ toplam: 40 });
    o.varsayilan = JSON.stringify(save.totemSv);
    save.para = 2000; const r1 = totemYukselt('ok'); o.a = { r1, para: save.para, sv: save.totemSv.ok };
    save.para = 4999; const r2 = totemYukselt('ok'); o.b = { r2, para: save.para, sv: save.totemSv.ok }; // 5000 gerek
    const bi = totemYukseltBilgi('ok'); o.eksik = bi.eksik;
    save.para = 1e9; const gidis = [];
    for (let i = 0; i < 6; i++) { gidis.push(totemYukselt('ok')); }
    o.c = { gidis, sv: save.totemSv.ok, para: save.para };
    __sv(7); save.para = 1e9; save.totemSv.kalkan = 1; o.kilit = { r: totemYukselt('kalkan'), sv: save.totemSv.kalkan, para: save.para };
    __sv(16); save.para = 3000; o.kalkan = { r: totemYukselt('kalkan'), sv: save.totemSv.kalkan, para: save.para };
    o.maliyet = JSON.stringify(DENGE.totem.sv.maliyet);
    return o;
  });
  sina('1) varsayılan seviye 1/1/1', () => assert.equal(yk.varsayilan, '{"ok":1,"kalkan":1,"simsek":1}'));
  sina('1) yükseltme parayı düşürür (2000 → 0) ve seviyeyi 2 yapar', () => assert.deepEqual(yk.a, { r1: true, para: 0, sv: 2 }));
  sina('1) yetersiz parada (4999/5000) olmaz; eksik miktar 1', () => { assert.deepEqual(yk.b, { r2: false, para: 4999, sv: 2 }); assert.equal(yk.eksik, 1); });
  sina('1) en çok seviye 5 (4 yükseltme sonrası durur); 5000+12000+25000 düşer', () => { assert.deepEqual(yk.c.gidis, [true, true, true, false, false, false]); assert.equal(yk.c.sv, 5); assert.equal(1e9 - yk.c.para, 5000 + 12000 + 25000); });
  sina('1) açılmamış totem (toplam 7) yükseltilemez, para düşmez', () => assert.deepEqual(yk.kilit, { r: false, sv: 1, para: 1e9 }));
  sina('1) kalkan açılınca (toplam 16) 3000 💰 ile sv2; maliyet tablosu', () => { assert.deepEqual(yk.kalkan, { r: true, sv: 2, para: 0 }); assert.equal(yk.maliyet, '{"ok":[2000,5000,12000,25000],"kalkan":[3000,7500,18000,36000],"simsek":[4000,10000,24000,48000]}'); });

  // ---------------- 2) seviye etkileri ----------------
  const et = await p.evaluate(() => {
    const o = {};
    __sahne({ toplam: 40, hasar: 0 });
    o.param = {};
    for (const tur of ['ok', 'kalkan', 'simsek']) o.param[tur] = [1, 2, 3, 4, 5].map((s) => totemParam(tur, s));
    o.hasar = { ok: [1, 5].map((s) => totemHasarDegeri('ok', null, s)), simsek: [1, 5].map((s) => totemHasarDegeri('simsek', null, s)) };
    // dikilen totem seviye 5 değerlerini taşır
    save.totemSv = { ok: 5, kalkan: 5, simsek: 5 }; save.para = 0;
    const P = game.player; P.invuln = 0;
    totemKullan('ok'); totemKullan('kalkan'); totemKullan('simsek');
    const S = totemDurum(); const t5 = S.t;
    o.dikili = { ok: { sv: t5.ok.sv, sure: t5.ok.sure, menzil: t5.ok.menzil }, kalkan: { sv: t5.kalkan.sv, sure: t5.kalkan.sure, aura: t5.kalkan.aura }, simsek: { sure: t5.simsek.sure, hedef: t5.simsek.hedef }, bekle: { ...S.bekle }, bekleMax: { ...S.bekleMax } };
    // yükseltme dikili totemi değiştirmez
    save.totemSv.ok = 1; o.snapshot = t5.ok.sv;
    save.totemSv.ok = 5;
    return o;
  });
  sina('2) süre +%15/seviye (ok 22 → 22·1,6 = 35,2)', () => { assert.ok(Math.abs(et.param.ok[0].sure - 22) < 1e-9); assert.ok(Math.abs(et.param.ok[1].sure - 25.3) < 1e-9); assert.ok(Math.abs(et.param.ok[4].sure - 35.2) < 1e-9); assert.ok(Math.abs(et.param.kalkan[4].sure - 28.8) < 1e-9); });
  sina('2) ok ve şimşek hasarı +1/seviye (sv5 = sv1 + 4)', () => { assert.ok(Math.abs(et.hasar.ok[1] - et.hasar.ok[0] - 4) < 1e-9); assert.ok(Math.abs(et.hasar.simsek[1] - et.hasar.simsek[0] - 4) < 1e-9); });
  sina('2) menzil/aura +%8/seviye (ok 220 → 290,4; aura 140 → 184,8)', () => { assert.ok(Math.abs(et.param.ok[4].menzil - 220 * 1.32) < 1e-9); assert.ok(Math.abs(et.param.kalkan[4].aura - 140 * 1.32) < 1e-9); assert.ok(Math.abs(et.param.simsek[4].menzil - 260 * 1.32) < 1e-9); });
  sina('2) bekleme −6 sn/seviye: 75, 69, 63, 57, 51', () => assert.deepEqual(et.param.ok.map((x) => x.bekleme), [75, 69, 63, 57, 51]));
  sina('2) şimşek hedef sayısı 3,3,4,4,5', () => assert.deepEqual(et.param.simsek.map((x) => x.hedef), [3, 3, 4, 4, 5]));
  sina('2) kalkan emme: sv1-2 yarım, sv3+ 2/3; yenileme yalnız sv5', () => { assert.deepEqual(et.param.kalkan.map((x) => Math.round(x.emme * 1000) / 1000), [0.5, 0.5, 0.667, 0.667, 0.667]); assert.deepEqual(et.param.kalkan.map((x) => x.yenile), [false, false, false, false, true]); });
  sina('2) boss tavanı 0,10 → 0,14', () => assert.deepEqual(et.param.ok.map((x) => x.bossOran), [0.10, 0.11, 0.12, 0.13, 0.14]));
  sina('2) dikili totem sv5 değerlerini taşır (süre, menzil, aura, hedef, bekleme 51)', () => {
    assert.equal(et.dikili.ok.sv, 5); assert.ok(Math.abs(et.dikili.ok.sure - 35.2) < 1e-9); assert.ok(Math.abs(et.dikili.ok.menzil - 290.4) < 1e-9);
    assert.ok(Math.abs(et.dikili.kalkan.aura - 184.8) < 1e-9); assert.equal(et.dikili.simsek.hedef, 5);
    assert.deepEqual(et.dikili.bekle, { ok: 51, kalkan: 51, simsek: 51 }); assert.deepEqual(et.dikili.bekleMax, { ok: 51, kalkan: 51, simsek: 51 });
  });
  sina('2) sonradan yükseltme dikili totemin seviyesini değiştirmez', () => assert.equal(et.snapshot, 5));

  // şimşek zinciri: sv3 → 4, sv5 → 5 hedef; hasar ve boss tavanı
  const zn = await p.evaluate(() => {
    const o = {};
    for (const [sv, n] of [[1, 3], [3, 4], [5, 5]]) {
      __sahne({ toplam: 40 }); save.totemSv.simsek = sv;
      const P = game.player; totemKullan('simsek'); const tt = totemDurum().t.simsek;
      const gs = []; for (let i = 0; i < 7; i++) gs.push(__gh(tt.x + 40 + i * 30, tt.y - 10, { hp: 100, maxHp: 100 }));
      tt.sayac = 5; tt.t = 1; __ilerle(0.05);
      o['n' + sv] = { vurulan: gs.filter((g) => g.hp < 100).length, hedef: n, hasar: 100 - Math.min(...gs.map((g) => g.hp)) };
    }
    // boss tavanı: ok sv5 → en çok %14
    __sahne({ toplam: 40 }); save.totemSv.ok = 5; totemKullan('ok'); const tt = totemDurum().t.ok;
    const boss = __gh(tt.x + 60, tt.y, { hp: 1000, maxHp: 1000, isBoss: true });
    let top = 0; for (let i = 0; i < 40; i++) top += totemVur(tt, boss, 50);
    o.boss = { top, hp: boss.hp };
    __sahne({ toplam: 40 }); save.totemSv.ok = 1; totemKullan('ok'); const t1 = totemDurum().t.ok; const b1 = __gh(t1.x + 60, t1.y, { hp: 1000, maxHp: 1000, isBoss: true });
    let top1 = 0; for (let i = 0; i < 40; i++) top1 += totemVur(t1, b1, 50);
    o.boss1 = top1;
    return o;
  });
  sina('2) şimşek hedef sayısı: sv1 3, sv3 4, sv5 5 hayalet vurur', () => { assert.equal(zn.n1.vurulan, 3); assert.equal(zn.n3.vurulan, 4); assert.equal(zn.n5.vurulan, 5); });
  sina('2) boss tavanı: sv1 en çok 100 (%10), sv5 en çok 140 (%14)', () => { assert.ok(Math.abs(zn.boss1 - 100) < 1e-6, String(zn.boss1)); assert.ok(Math.abs(zn.boss.top - 140) < 1e-6, String(zn.boss.top)); });

  // ok menzili ve hasarı gerçekten kullanılır
  const ok = await p.evaluate(() => {
    const o = {};
    for (const sv of [1, 5]) {
      __sahne({ toplam: 40, hasar: 0 }); save.totemSv.ok = sv; totemKullan('ok'); const tt = totemDurum().t.ok;
      const yak = __gh(tt.x + 250, tt.y, { hp: 1000, maxHp: 1000 }); // sv1 menzil 220 dışında, sv5 (290) içinde
      __ilerle(3);
      o['sv' + sv] = 1000 - yak.hp;
    }
    return o;
  });
  sina('2) ok: sv1 menzil dışı hedefe vurmaz; sv5 (290 px) vurur, hasar ≥ 2', () => { assert.equal(ok.sv1, 0); assert.ok(ok.sv5 >= 2 * 3, String(ok.sv5)); });

  // kalkan: emme oranı ve sv5 can yenileme
  const ka = await p.evaluate(() => {
    const o = {};
    for (const sv of [1, 3, 5]) {
      __sahne({ toplam: 40 }); save.totemSv.kalkan = sv; const P = game.player; P.invuln = 0; P.maxHp = 10; P.hp = 5;
      totemKullan('kalkan'); P.invuln = 0;
      let emilen = 0; const hp0 = P.hp;
      for (let i = 0; i < 9; i++) { P.invuln = 0; const once = P.hp; damagePlayer(1); if (P.hp === once) emilen++; }
      o['emme' + sv] = emilen;
      // yenileme
      P.hp = 5; P.invuln = 1e9; const tt = totemDurum().t.kalkan; tt.t = 1; const h0 = P.hp;
      __ilerle(10.5);
      o['yen' + sv] = P.hp - h0;
    }
    return o;
  });
  sina('2) kalkan emme: 9 vuruşta sv1 4 (her ikinci), sv3 6 (3\'te 2), sv5 6', () => { assert.ok(ka.emme1 >= 4 && ka.emme1 <= 5, String(ka.emme1)); assert.equal(ka.emme3, 6); assert.equal(ka.emme5, 6); });
  sina('2) kalkan sv5: aura içinde 10 sn\'de 1 can yenilenir; sv1 ve sv3 yenilemez', () => { assert.equal(ka.yen5, 1); assert.equal(ka.yen1, 0); assert.equal(ka.yen3, 0); });

  // ---------------- 3) kayıt göçü ----------------
  const goc = await p.evaluate(() => {
    const o = {}; const ham = localStorage.getItem(SAVE_KEY); const base = JSON.parse(ham || '{}');
    const dene = (ek) => { const d = Object.assign({}, base); delete d.totemSv; Object.assign(d, ek); localStorage.setItem(SAVE_KEY, JSON.stringify(d)); return loadSave().totemSv; };
    o.yok = dene({});
    o.bozuk = dene({ totemSv: { ok: 'x', kalkan: 99, simsek: -4 } });
    o.ondalik = dene({ totemSv: { ok: 3.9, kalkan: null, simsek: 2 } });
    o.nesneDegil = dene({ totemSv: 'abc' });
    o.ekAlan = Object.keys(dene({ totemSv: { ok: 2, kalkan: 2, simsek: 2, hile: 9 } }));
    localStorage.setItem(SAVE_KEY, ham);
    return o;
  });
  sina('3) alan yoksa varsayılan 1/1/1', () => assert.deepEqual(goc.yok, { ok: 1, kalkan: 1, simsek: 1 }));
  sina('3) bozuk değerler temizlenir (1..5 tam sayı)', () => { assert.deepEqual(goc.bozuk, { ok: 1, kalkan: 5, simsek: 1 }); assert.deepEqual(goc.ondalik, { ok: 3, kalkan: 1, simsek: 2 }); assert.deepEqual(goc.nesneDegil, { ok: 1, kalkan: 1, simsek: 1 }); assert.deepEqual(goc.ekAlan, ['ok', 'kalkan', 'simsek']); });
  const gerial = await p.evaluate(() => {
    __sahne({ toplam: 40 }); save.totemSv = { ok: 1, kalkan: 1, simsek: 1 }; save.para = 1e6; totemYukselt('ok'); totemYukselt('ok'); totemYukselt('simsek');
    const eski = JSON.parse(JSON.stringify(save.totemSv));
    const yeni = loadSave(); // localStorage'dan geri yükleme
    // hesap kodu yedeği yolu: JSON.stringify(save) → ayrıştır → loadSave birleştirmesi
    const kopya = JSON.parse(JSON.stringify(save)); localStorage.setItem(SAVE_KEY, JSON.stringify(kopya));
    return { eski, yeni: yeni.totemSv, bulut: loadSave().totemSv };
  });
  sina('3) kayıt geri yüklenince (yerel ve bulut/hesap kodu yedeği) seviye kalır', () => { assert.deepEqual(gerial.eski, { ok: 3, kalkan: 1, simsek: 2 }); assert.deepEqual(gerial.yeni, gerial.eski); assert.deepEqual(gerial.bulut, gerial.eski); });

  // ---------------- 4) arayüz: seviye, maliyet, fark, düğme ----------------
  const ui = await p.evaluate(() => {
    const o = {};
    __sahne({ toplam: 40 }); save.totemSv = { ok: 1, kalkan: 5, simsek: 2 }; save.para = 2500; const ck = save.selectedChar; save.unlockedChars[ck] = true;
    openShop(); showShopTab('upgrades');
    const sat = [...document.querySelectorAll('#shop-content .totem-satir')];
    o.dukkan = sat.map((e) => ({ yildiz: e.querySelectorAll('.totem-yildiz .dolu').length, bos: e.querySelectorAll('.totem-yildiz .bos').length, fark: (e.querySelector('.totem-fark') || {}).textContent, dugme: (e.querySelector('.totem-gelistir') || {}).textContent, pasif: e.querySelector('.totem-gelistir') ? e.querySelector('.totem-gelistir').disabled : null, eksik: (e.querySelector('.totem-eksik') || {}).textContent, aria: (e.querySelector('.totem-yildiz') || {}).getAttribute && e.querySelector('.totem-yildiz').getAttribute('aria-label') }));
    // düğmeye bas: ok sv2, para 500
    document.querySelector('#shop-content .totem-gelistir[data-tur="ok"]').click();
    o.sonra = { sv: save.totemSv.ok, para: save.para, yildiz: document.querySelectorAll('#shop-content .totem-satir[data-totem="ok"] .totem-yildiz .dolu').length };
    // karakter paneli
    __sv(40); openCharacters(); karakterDetayAc(ck);
    o.panel = [...document.querySelectorAll('#character-detail .totem-satir')].map((e) => !!e.querySelector('.totem-gelistir') || !!e.querySelector('.totem-yildiz'));
    save.para = 1e6; karakterDetayCiz();
    document.querySelector('#character-detail .totem-gelistir[data-tur="simsek"]').click();
    o.panelSonra = { sv: save.totemSv.simsek, yildiz: document.querySelectorAll('#character-detail .totem-satir[data-totem="simsek"] .totem-yildiz .dolu').length };
    // kilitli karakterde (toplam 10) kilitli satırda düğme yok
    __sv(10); karakterDetayCiz(); o.kilitliDugme = document.querySelectorAll('#character-detail .totem-satir.kilit .totem-gelistir').length;
    return o;
  });
  sina('4) geliştirme menüsünde seviye yıldızları ve aria-label', () => { assert.equal(ui.dukkan.length, 3); assert.deepEqual(ui.dukkan.map((x) => x.yildiz), [1, 5, 2]); assert.deepEqual(ui.dukkan.map((x) => x.bos), [4, 0, 3]); assert.match(ui.dukkan[0].aria, /1\/5/); });
  sina('4) "Geliştir 💰 X" düğmesi + fark yazısı; yetersiz para pasif ve eksik görünür; sv5\'te "En üst seviye"', () => {
    assert.match(ui.dukkan[0].dugme, /Geliştir 💰 2\.?000/); assert.match(ui.dukkan[0].fark, /Süre 22→25,3 sn/); assert.match(ui.dukkan[0].fark, /Hasar/); assert.equal(ui.dukkan[0].pasif, false);
    assert.equal(ui.dukkan[1].dugme, undefined); assert.match(ui.dukkan[1].fark, /En üst seviye/);
    assert.match(ui.dukkan[2].dugme, /Geliştir 💰 10\.?000/); assert.equal(ui.dukkan[2].pasif, true); assert.match(ui.dukkan[2].eksik, /💰 7\.?500 eksik/); assert.match(ui.dukkan[2].fark, /Hedef 3→4/);
  });
  sina('4) menüde düğmeye basınca seviye artar, para düşer, liste yenilenir', () => assert.deepEqual(ui.sonra, { sv: 2, para: 500, yildiz: 2 }));
  sina('4) karakter panelinde de yıldız ve düğme; satın alma çalışır; kilitli satırda düğme yok', () => { assert.deepEqual(ui.panel, [true, true, true]); assert.deepEqual(ui.panelSonra, { sv: 3, yildiz: 3 }); assert.equal(ui.kilitliDugme, 0); });

  // ---------------- 5) dikili totemde seviye göstergesi (çizim) ----------------
  const cz = await p.evaluate(() => {
    const o = {};
    typeof closeShop === 'function' && closeShop();
    const P = __sahne({ toplam: 40, hasar: 6 }); refreshWeaponBar(); P.invuln = 1e9;
    save.totemSv = { ok: 3, kalkan: 5, simsek: 1 };
    P.x -= 160; totemKullan('kalkan'); P.x += 170; totemKullan('ok'); P.x += 170; totemKullan('simsek'); P.x -= 170;
    game.camera.x = P.x - game.W / 2; game.camera.y = P.y - game.H / 2 - 60;
    __ilerle(1.2); render();
    const S = totemDurum(); o.sv = [S.t.ok.sv, S.t.kalkan.sv, S.t.simsek.sv];
    // gösterge çizimi: yıldız sayısı kadar fillStyle=renk + stroke çağrısı
    let yol = 0; const eski = window.totemYildizYol; window.totemYildizYol = function () { yol++; return eski.apply(this, arguments); };
    render(); window.totemYildizYol = eski;
    o.yildizCagri = yol; // 3 + 5 + 1 totem x 2 (parıltı + yıldız)
    return o;
  });
  sina('5) dikili totemlerde seviye kadar yıldız çizilir (ok 3, kalkan 5, şimşek 1 → 9 yıldız x 2 geçiş)', () => { assert.deepEqual(cz.sv, [3, 5, 1]); assert.equal(cz.yildizCagri, 18); });
  await p.waitForTimeout(500);
  await p.screenshot({ path: path.join(PNG, 'tot3-dikili-totemler.png') });
  // seviye 5 yakın plan
  await p.evaluate(() => {
    const P = __sahne({ toplam: 40, hasar: 6 }); refreshWeaponBar(); P.invuln = 1e9;
    save.totemSv = { ok: 5, kalkan: 5, simsek: 5 };
    P.x -= 150; totemKullan('kalkan'); P.x += 150; totemKullan('ok'); P.x += 150; totemKullan('simsek'); P.x -= 150;
    const T = totemDurum().t;
    for (const [dx, dy] of [[-250, -60], [-230, 20], [90, -150], [140, -120], [330, 60], [360, 100], [380, 20]]) __gh(P.x + dx, P.y + dy, { hp: 40, maxHp: 40, speed: 20 });
    game.camera.x = P.x - game.W / 2; game.camera.y = P.y - game.H / 2 - 60;
    __ilerle(1.6); render();
  });
  await p.waitForTimeout(500);
  await p.screenshot({ path: path.join(PNG, 'tot3-seviye5-totemler.png') });
  await p.evaluate(() => { const T = totemDurum().t; const g = document.getElementById('game'); });
  // menü ekran görüntüleri (TR 390 açık)
  await p.evaluate(() => { __sv(40); save.totemSv = { ok: 2, kalkan: 5, simsek: 1 }; save.para = 6000; openShop(); showShopTab('upgrades'); const e = document.querySelector('#shop-content .totem-kutu'); e && e.scrollIntoView({ block: 'center' }); });
  await p.waitForTimeout(400);
  await p.screenshot({ path: path.join(PNG, 'tot3-gelistirme-menusu-844x390.png') });
  await p.context().close();

  // ---------------- 6) menü yerleşimi: TR 390 açık, AR 340 koyu (taşma yok, 44 px) ----------------
  for (const [en, boy, dil, kar, ad] of [[390, 844, 'tr', false, 'tr-390-acik'], [340, 700, 'ar', true, 'ar-340-koyu'], [340, 600, 'tr', false, 'tr-340']]) {
    const pg = await sayfa(en, boy, false, dil, kar);
    const olc = `(sel) => {
        const W = innerWidth, tas = [];
        for (const e of document.querySelectorAll(sel + ' .totem-satir *')) { const r = e.getBoundingClientRect(); if (r.width && (r.right > W + 1 || r.left < -1)) tas.push(e.className || e.tagName); }
        const dg = [...document.querySelectorAll(sel + ' .totem-gelistir')].map((e) => { const r = e.getBoundingClientRect(); return { w: r.width, h: r.height }; });
        const ham = [...document.querySelectorAll(sel + ' .totem-satir')].map((e) => e.scrollWidth > e.clientWidth + 1);
        return { tas, dg, ham, dir: document.documentElement.dir, doc: document.documentElement.scrollWidth > innerWidth + 1 };
      }`;
    const dukkan = await pg.evaluate((o) => {
      __sahne({ toplam: 40 }); save.totemSv = { ok: 2, kalkan: 5, simsek: 1 }; save.para = 6000; save.unlockedChars[save.selectedChar] = true;
      openShop(); showShopTab('upgrades'); const e1 = document.querySelector('#shop-content .totem-kutu'); e1 && e1.scrollIntoView({ block: 'center' });
      return null;
    });
    await pg.waitForTimeout(500);
    const sd = await pg.evaluate(`(${olc})('#shop-content')`);
    await pg.screenshot({ path: path.join(PNG, `tot3-gelistirme-${ad}.png`) });
    await pg.evaluate(() => { openCharacters(); karakterDetayAc(save.selectedChar); const e2 = document.querySelector('#character-detail .char-totem'); e2 && e2.scrollIntoView({ block: 'center' }); });
    await pg.waitForTimeout(700);
    const sp = await pg.evaluate(`(${olc})('#character-detail')`);
    await pg.screenshot({ path: path.join(PNG, `tot3-karakter-paneli-${ad}.png`) });
    const s = { dukkan: sd, panel: sp };
    sina(`6) ${ad}: totem satırları taşmaz, düğmeler ≥ 44 px, sayfa yatay taşmaz${dil === 'ar' ? ', dir=rtl' : ''}`, () => {
      for (const k of ['dukkan', 'panel']) { assert.deepEqual(s[k].tas, [], k + ' ' + JSON.stringify(s[k].tas)); assert.ok(s[k].dg.length >= 2, k); for (const d of s[k].dg) assert.ok(d.h >= 44 && d.w >= 44, JSON.stringify(d)); assert.deepEqual(s[k].ham, [false, false, false], k); assert.equal(s[k].doc, false, k); }
      if (dil === 'ar') assert.equal(s.dukkan.dir, 'rtl');
    });
    await pg.context().close();
  }

  // ---------------- 7) Math.random yok ----------------
  const kaynak = fs.readFileSync(path.join(WWW, 'totem.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
  sina('7) totem.js kodunda Math.random yok', () => assert.ok(!/Math\.random/.test(kaynak)));
  const p2 = await sayfa();
  const rnd = await p2.evaluate(() => {
    __sahne({ toplam: 40 }); save.totemSv = { ok: 5, kalkan: 5, simsek: 5 }; save.para = 1e6;
    // ses sentezi (ses-sentez.js) kendi perde/gürültü rastgeleliğini kullanır; VSE1'den beri sessiz yedek de tampon üretir. Bu
    // denetim totem mantığı içindir: ölçüm süresince ses kapalı.
    const sesAcik = audio.enabled; audio.enabled = false;
    const eski = Math.random; let say = 0; Math.random = () => { say++; return 0.5; };
    for (const tur of ['ok', 'kalkan', 'simsek']) totemKullan(tur);
    for (let i = 0; i < 180; i++) { totemGuncelle(1 / 60); totemZeminCiz(game.ctx); totemUstCiz(game.ctx); } totemFarkYazi('ok'); totemListeHTML(save.selectedChar);
    Math.random = eski; audio.enabled = sesAcik; return say;
  });
  sina('7) dikme, güncelleme, çizim ve liste sırasında Math.random çağrısı yok', () => assert.equal(rnd, 0));

  // ---------------- 8) i18n ----------------
  const yeniAnahtar = ['Süre {a}→{b} sn', 'Hasar {a}→{b}', 'Hedef {a}→{b}', 'Emme {a}→{b}', "Can yenileme: 10 sn'de 1", 'Alan {a}→{b}', 'Bekleme {a}→{b} sn', 'Seviye {n}/{m}', 'En üst seviye', '💰 {n} eksik', 'Geliştir 💰 {n}', '🗿 {totem}: seviye {n}!'];
  const eksik = [];
  for (const l of ['en', 'es', 'zh', 'hi', 'ar']) {
    const s = fs.readFileSync(path.join(WWW, 'i18n', l + '.js'), 'utf8');
    for (const k of yeniAnahtar) {
      const m = s.match(new RegExp('^  ' + JSON.stringify(k).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ': (".*"),$', 'm'));
      if (!m) { eksik.push(`${l}: ${k}`); continue; }
      const deger = JSON.parse(m[1]);
      for (const yt of k.match(/\{\w+\}/g) || []) if (!deger.includes(yt)) eksik.push(`${l}: yer tutucu ${yt} yok: ${k}`);
    }
  }
  sina('8) yeni metinler 5 dilde var ve yer tutucular korunmuş', () => assert.deepEqual(eksik, []));
  const kodluAnahtar = fs.readFileSync(path.join(WWW, 'totem.js'), 'utf8');
  sina('8) totem.js\'teki bütün t("…") anahtarları 5 dilde tanımlı', () => {
    const yok = [];
    for (const m of kodluAnahtar.matchAll(/\bt\(\s*("(?:[^"\\\n]|\\.)*")/g)) {
      const k = JSON.parse(m[1]);
      for (const l of ['en', 'es', 'zh', 'hi', 'ar']) { const s = fs.readFileSync(path.join(WWW, 'i18n', l + '.js'), 'utf8'); if (!s.includes('  ' + JSON.stringify(k) + ': ')) yok.push(l + ': ' + k); }
    }
    assert.deepEqual(yok, []);
  });

  sina('9) sayfa hatası yok', () => assert.deepEqual(hatalar, []));
} finally {
  await b.close(); sunucu.close();
}
console.log(sonuclar.join('\n'));
process.exit(sonuclar.some((s) => s.startsWith('✗')) ? 1 : 0);
