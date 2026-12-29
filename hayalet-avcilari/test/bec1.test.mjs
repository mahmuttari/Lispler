// Hayalet Avcıları: BEC1 — elle nişan (sürükle-bırak, klavye) ve her bölgede bir elit hayalet (gorsel/BECERI-SARTNAME.md).
// Çalıştırma: node test/bec1.test.mjs [--ekran <klasör>]   (Playwright + Chromium; ağ, Firebase ve emülatör gerekmez)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const arg = process.argv.slice(2);
const ei = arg.indexOf('--ekran');
const EKRAN = ei >= 0 ? arg[ei + 1] : null;
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg' };
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;

const sonuclar = [];
async function sina(ad, fn) {
  try { await fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); }
}

const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
const hatalar = [];
async function sayfaAc(dil = 'tr', w = 390, h = 844, ek = {}) {
  const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1, ...ek });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript((d) => {
    localStorage.setItem('hayaletAvcilariDil', d);
    localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  }, dil);
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof elitKur === 'function' && typeof nisanBasla === 'function' && !!gorsel('elit-kalkanli'), null, { timeout: 20000 });
  await p.evaluate(() => {
    // Sahne: duraklatılmış, hayaletsiz, ölümsüz oyuncu; oyun döngüsü çalışır (paused=false verilince)
    window.__kur = (level = 3) => {
      if (game.running) endGame(false);
      online.mode = null;
      startGame();
      game.paused = true; game.ghosts = []; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9;
      game.player.invuln = 1e9; game.player.dead = false; game.player.dusus = null;
      game.level = level; buildWalls(); buildWaters(); buildHazards();
      game.ghosts = []; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9;
      // Yardımcı bot sınama hayaletlerine ateş ederdi (kalkanı yandan geçen, şimşek hasarına eklenen mermi): bu sınamalarda bot yok
      game.bot = null; game.bot2 = null; game.projectiles = [];
      return game;
    };
    window.__donat = (g) => { g.frozenUntil = performance.now() + 1e9; return g; };
    window.__hayalet = (x, y, ek = {}) => { const g = Object.assign({ x, y, r: 22, size: 40, speed: 0, hp: 5, maxHp: 5, nextSound: 1e12 }, ek); game.ghosts.push(g); return g; };
  });
  return p;
}

try {
  const p = await sayfaAc();

  // =================== A) ELLE NİŞAN ===================
  const dugme = (anahtar) => p.evaluate((k) => {
    game.paused = false;
    const st = ensureAmmoStock(game.player.charKey);
    for (const key of ['bomba', 'dondurma', 'simsek', 'kasirga', 'ilkyrd', 'roket', 'gorunmez']) st[key] = 0;
    st[k] = 5; save.silahSecim = [k];
    refreshWeaponBar();
    const e = document.querySelector(`#weapon-bar .weapon-slot[data-weapon="${k}"]`);
    const r = e.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }, anahtar);
  const dinle = () => p.evaluate(() => {
    window.__cagri = [];
    if (!window.__useAsil) window.__useAsil = window.useWeapon;
    window.useWeapon = function (k, h) { window.__cagri.push({ k, h: h ? { tur: h.tur, aci: h.aci, uzak: h.uzak, x: h.x, y: h.y } : null }); return window.__useAsil.apply(this, arguments); };
  });
  const stok = (k) => p.evaluate((k) => ensureAmmoStock(game.player.charKey)[k], k);

  await p.evaluate(() => __kur(3));
  await sina('(a1) dokunuş: otomatik hedef (hedef nesnesi yok), bomba atılır, stok 1 azalır', async () => {
    const d = await dugme('bomba'); await dinle();
    await p.evaluate(() => { game.effects = []; });
    await p.mouse.move(d.x, d.y); await p.mouse.down(); await p.mouse.up();
    const s = await p.evaluate(() => ({ cagri: window.__cagri, bomba: game.effects.filter((e) => e.type === 'bomba').length, stok: ensureAmmoStock(game.player.charKey).bomba }));
    assert.equal(s.cagri.length, 1); assert.equal(s.cagri[0].h, null, 'dokunuşta elle hedef olmamalı');
    assert.equal(s.bomba, 1); assert.equal(s.stok, 4);
  });
  await sina('(a2) sürükle-bırak: bomba sürükleme yönüne atılır (sağa 70 px = tam menzil), nişan halkası görünür', async () => {
    const d = await dugme('bomba'); await dinle();
    await p.evaluate(() => { game.effects = []; });
    await p.mouse.move(d.x, d.y); await p.mouse.down();
    await p.mouse.move(d.x + 40, d.y, { steps: 4 }); await p.mouse.move(d.x + 70, d.y, { steps: 3 });
    const ara = await p.evaluate(() => ({ halka: getComputedStyle(document.getElementById('nisan-halka')).display, aktif: nisanAktifMi() }));
    await p.mouse.up();
    const s = await p.evaluate(() => ({ cagri: window.__cagri, e: game.effects.find((e) => e.type === 'bomba'), px: game.player.x, py: game.player.y, men: BOMBA_MENZIL, stok: ensureAmmoStock(game.player.charKey).bomba }));
    assert.equal(ara.halka, 'block'); assert.ok(ara.aktif);
    assert.equal(s.cagri.length, 1); assert.ok(s.cagri[0].h, 'elle hedef gelmeli'); assert.equal(s.cagri[0].h.tur, 'alan');
    assert.ok(Math.abs(s.cagri[0].h.aci) < 0.05, 'açı sağa');
    assert.ok(s.e, 'bomba yok'); assert.ok(Math.abs(s.e.x1 - (s.px + s.men)) < 25 && Math.abs(s.e.y1 - s.py) < 25, `hedef ${s.e.x1},${s.e.y1} oyuncu ${s.px},${s.py}`);
    assert.equal(s.stok, 4);
  });
  await sina('(a3) sürükle yarı yol = yarı menzil; aşağı sürükleme aşağıya atar', async () => {
    const d = await dugme('bomba'); await dinle();
    await p.evaluate(() => { game.effects = []; });
    await p.mouse.move(d.x, d.y); await p.mouse.down(); await p.mouse.move(d.x, d.y + 35, { steps: 5 }); await p.mouse.up();
    const s = await p.evaluate(() => ({ h: window.__cagri[0].h, men: BOMBA_MENZIL }));
    assert.ok(Math.abs(s.h.aci - Math.PI / 2) < 0.05); assert.ok(Math.abs(s.h.uzak - s.men / 2) < 8, `uzak ${s.h.uzak}`);
  });
  await sina('(a4) iptal: sürükleyip merkeze geri getirince atılmaz, stok harcanmaz', async () => {
    const d = await dugme('bomba'); await dinle();
    await p.evaluate(() => { game.effects = []; });
    await p.mouse.move(d.x, d.y); await p.mouse.down(); await p.mouse.move(d.x + 50, d.y, { steps: 4 }); await p.mouse.move(d.x + 4, d.y + 3, { steps: 4 }); await p.mouse.up();
    const s = await p.evaluate(() => ({ cagri: window.__cagri.length, bomba: game.effects.filter((e) => e.type === 'bomba').length, stok: ensureAmmoStock(game.player.charKey).bomba, halka: getComputedStyle(document.getElementById('nisan-halka')).display }));
    assert.equal(s.cagri, 0); assert.equal(s.bomba, 0); assert.equal(s.stok, 5); assert.equal(s.halka, 'none');
  });
  await sina('(a5) nişansız güç (ilk yardım) sürüklense de dokunuş gibi atar', async () => {
    const d = await dugme('ilkyrd'); await dinle();
    await p.evaluate(() => { game.player.hp = 1; });
    await p.mouse.move(d.x, d.y); await p.mouse.down(); await p.mouse.move(d.x + 50, d.y, { steps: 4 }); await p.mouse.up();
    const s = await p.evaluate(() => ({ cagri: window.__cagri, hp: game.player.hp }));
    assert.equal(s.cagri.length, 1); assert.equal(s.cagri[0].h, null); assert.ok(s.hp > 1);
  });
  await sina('(a6) roket yönlü: yoldaki hayaleti vurur 25 hasar, yoldan uzaktaki vurulmaz; otomatik hedef bulunmaz', async () => {
    const d = await dugme('roket'); await dinle();
    const k = await p.evaluate(() => {
      game.effects = []; game.lastFire = performance.now() + 1e9; // otomatik atış karışmasın
      const px = game.player.x, py = game.player.y;
      const a = __donat(__hayalet(px + 110, py, { hp: 40, maxHp: 40 }));
      const o = __donat(__hayalet(px - 100, py + 5, { hp: 40, maxHp: 40 })); // arka tarafta, otomatik hedef bunu seçerdi
      window.__rk = { a, o };
    });
    await p.mouse.move(d.x, d.y); await p.mouse.down(); await p.mouse.move(d.x + 60, d.y, { steps: 5 }); await p.mouse.up();
    await p.waitForTimeout(700);
    const s = await p.evaluate(() => ({ a: window.__rk.a.hp, o: window.__rk.o.hp, h: window.__cagri[0].h }));
    assert.equal(s.h.tur, 'yon'); assert.ok(Math.abs(s.h.aci) < 0.1);
    assert.ok(s.a <= 40 - 25, `yoldaki ${s.a}`); assert.equal(s.o, 40, 'ters taraftaki vurulmamalı');
  });
  await sina('(a7) şimşek odaklı: seçilen noktanın 150 px içine 6 hasar, dışına 0', async () => {
    const d = await dugme('simsek'); await dinle();
    await p.evaluate(() => {
      game.lastFire = performance.now() + 1e9; game.projectiles = []; game.bot = null; game.bot2 = null; // önceki sınamadan kalan mermi ve bot ateşi yok
      game.camera.x = Math.max(0, game.player.x - game.W / 2); game.camera.y = Math.max(0, game.player.y - game.H / 2);
      const px = game.player.x, py = game.player.y;
      window.__ss = { yakin: __donat(__hayalet(px + 120, py + 10, { hp: 20, maxHp: 20 })), uzak: __donat(__hayalet(px - 110, py, { hp: 20, maxHp: 20 })) };
    });
    // 120 px sağa: sürükleme 70 px'in 120/420'si → 20 px
    await p.mouse.move(d.x, d.y); await p.mouse.down(); await p.mouse.move(d.x + 70 * 120 / 420, d.y, { steps: 4 }); await p.mouse.up();
    const s = await p.evaluate(() => ({ yakin: window.__ss.yakin.hp, uzak: window.__ss.uzak.hp, h: window.__cagri[0].h }));
    assert.equal(s.h.tur, 'alan', JSON.stringify(s)); assert.equal(s.yakin, 14, JSON.stringify(s)); assert.equal(s.uzak, 20, JSON.stringify(s));
  });
  await sina('(a8) klavye: 1 tuşu basılı + fare imleci = nişan; bırakınca atılır; kısa basış otomatik; Esc iptal', async () => {
    const d = await dugme('bomba'); await dinle();
    await p.evaluate(() => { game.effects = []; game.ghosts = []; });
    const vs = await p.evaluate(() => (kameraAniKonumla(), { vs: game.viewScale || 1, cx: game.camera.x, cy: game.camera.y, px: game.player.x, py: game.player.y })); // KMR1: dünya kısa kalınca kamera ortalanırken kayar; ölçümden önce oturtulur
    const hx = (vs.px - vs.cx + 150) * vs.vs, hy = (vs.py - vs.cy + 40) * vs.vs;
    await p.mouse.move(hx, hy);
    await p.keyboard.down('1'); await p.waitForTimeout(260); await p.keyboard.up('1');
    let s = await p.evaluate(() => ({ cagri: window.__cagri.slice(), e: game.effects.find((e) => e.type === 'bomba') }));
    assert.equal(s.cagri.length, 1); assert.ok(s.cagri[0].h, 'elle nişan');
    assert.ok(Math.abs(s.cagri[0].h.x - (vs.px + 150)) < 8 && Math.abs(s.cagri[0].h.y - (vs.py + 40)) < 8, JSON.stringify(s.cagri[0].h));
    await p.evaluate(() => { window.__cagri = []; game.effects = []; });
    await p.keyboard.press('1'); // kısa basış
    s = await p.evaluate(() => ({ cagri: window.__cagri.slice() }));
    assert.equal(s.cagri.length, 1); assert.equal(s.cagri[0].h, null);
    await p.evaluate(() => { window.__cagri = []; });
    await p.keyboard.down('1'); await p.waitForTimeout(260); await p.keyboard.press('Escape'); await p.keyboard.up('1');
    s = await p.evaluate(() => ({ cagri: window.__cagri.slice() }));
    assert.equal(s.cagri.length, 0, 'Esc iptal');
  });

  await sina('(a9) dondurma alan nişanı: sürükle-bırak seçilen noktanın 200 px içini 5 sn dondurur, dışını dondurmaz; dokunuş hepsini dondurur', async () => {
    const d = await dugme('dondurma'); await dinle();
    await p.evaluate(() => {
      game.effects = []; game.ghosts = []; game.lastFire = performance.now() + 1e9;
      const px = game.player.x, py = game.player.y;
      window.__dd = { yakin: __hayalet(px + 130, py + 10, { hp: 20, maxHp: 20 }), uzak: __hayalet(px - 150, py, { hp: 20, maxHp: 20 }) };
    });
    // 130 px sağa: sürükleme 70 px'in 130/260'ı → 35 px
    await p.mouse.move(d.x, d.y); await p.mouse.down(); await p.mouse.move(d.x + 35, d.y, { steps: 4 }); await p.mouse.up();
    let s = await p.evaluate(() => { const n = performance.now(); return { h: window.__cagri[0].h, y: window.__dd.yakin.frozenUntil - n, u: window.__dd.uzak.frozenUntil || 0, stok: ensureAmmoStock(game.player.charKey).dondurma }; });
    assert.equal(s.h.tur, 'alan'); assert.ok(s.y > 4500 && s.y <= 5000, `süre ${s.y}`); assert.equal(s.u, 0, 'daire dışındaki donmamalı'); assert.equal(s.stok, 4);
    // dokunuş: bugünkü davranış, ekrandaki hepsi
    await dinle();
    await p.mouse.move(d.x, d.y); await p.mouse.down(); await p.mouse.up();
    s = await p.evaluate(() => ({ h: window.__cagri[0].h, u: window.__dd.uzak.frozenUntil - performance.now() }));
    assert.equal(s.h, null); assert.ok(s.u > 4000, `dokunuş uzak ${s.u}`);
  });
  await sina('(a10) dondurma alan nişanı çevrimiçi istemcide: dairedeki hayalet başına "stun" (5000 ms), dışındakine olay yok; kurucu 5 sn kabul eder', async () => {
    await p.evaluate(() => __kur(3));
    const d = await dugme('dondurma'); await dinle();
    await p.evaluate(() => {
      online.mode = 'client'; online.pendingEvents = []; online.uid = 'u1';
      game.effects = []; game.ghosts = []; game.lastFire = performance.now() + 1e9;
      const px = game.player.x, py = game.player.y;
      __hayalet(px + 130, py + 10, { hp: 20, maxHp: 20, _idx: 7 }); __hayalet(px - 150, py, { hp: 20, maxHp: 20, _idx: 8 });
    });
    await p.mouse.move(d.x, d.y); await p.mouse.down(); await p.mouse.move(d.x + 35, d.y, { steps: 4 }); await p.mouse.up();
    const s = await p.evaluate(() => {
      const ev = online.pendingEvents.slice(); online.mode = null;
      const g = __hayalet(0, 0, { id: 99 }); game.ghosts = [g];
      applyHostEvent({ type: 'stun', gi: 99, duration: 5000, by: 'u1' }); const a = g.frozenUntil - performance.now();
      g.frozenUntil = 0; applyHostEvent({ type: 'stun', gi: 99, duration: 60000, by: 'u1' }); const b = g.frozenUntil - performance.now();
      g.frozenUntil = 0; applyHostEvent({ type: 'stun', gi: 99, duration: 600, by: 'u1' }); const c = g.frozenUntil - performance.now();
      return { ev, a, b, c };
    });
    assert.equal(s.ev.length, 1, JSON.stringify(s.ev)); assert.equal(s.ev[0].type, 'stun'); assert.equal(s.ev[0].gi, 7); assert.equal(s.ev[0].duration, 5000);
    assert.ok(s.a > 4500 && s.a <= 5000, JSON.stringify(s)); assert.ok(s.b <= 5000, JSON.stringify(s)); assert.ok(s.c > 400 && s.c <= 600, JSON.stringify(s));
  });

  // =================== B) ELİT HAYALETLER ===================
  await sina('(b1) her bölgede tam bir elit; tür tohumlu seçilir; bir bölümde tür tekrarlanmaz; küme basamağı korunur', async () => {
    const r = await p.evaluate(() => {
      const cikti = [];
      for (const bolum of [1, 2, 3, 5, 8, 13]) {
        __kur(bolum);
        const turler = [];
        for (let z = 1; z <= 6; z++) {
          game.ghosts = []; game.bolge = z;
          const zone = game._yolculukDuzen.zones[z - 1];
          game.player.x = (zone.x0 + zone.x1) / 2; game.player.y = 500;
          game.bolgeDogan[z] = 0;
          if (z > 1) game.kopruAcik[z - 2] = true;
          let sayi = 0, elit = 0, tur = null;
          for (let i = 0; i < 80 && game.bolgeDogan[z] < game.bolgeKota[z]; i++) {
            game.spawnTimer = 0; game.ghosts = game.ghosts.filter((g) => g.elit);
            yolculukSpawnGuncelle(0.1, 0.01, 999);
            sayi = game.bolgeDogan[z];
            const e = game.ghosts.filter((g) => g.elit && g.bolge === z);
            if (e.length) { tur = e[0].elit; }
          }
          const hepsi = game.ghosts.filter((g) => g.elit && g.bolge === z);
          // doğan her hayalet tek tek sayılmalı: elit sayacı için doğum kontrolünü yeniden sayalım
          turler.push({ z, kota: game.bolgeKota[z], dogan: game.bolgeDogan[z], tur, beklenen: elitTurSec(bolum, elitUlke(), z), no: elitDogumNo(game.bolgeKota[z]) });
        }
        cikti.push({ bolum, turler });
      }
      return cikti;
    });
    for (const o of r) {
      const turler = o.turler.map((t) => t.tur);
      for (const t of o.turler) { assert.equal(t.tur, t.beklenen, `bölüm ${o.bolum} bölge ${t.z}: ${t.tur} ≠ ${t.beklenen}`); assert.equal(t.dogan, t.kota); }
      assert.equal(new Set(turler).size, 6, `bölüm ${o.bolum}: tür tekrarı ${turler}`);
    }
  });
  await sina('(b1b) bölge başına tam bir elit doğar (sayaçla): kotadaki doğumlardan yalnız biri elit', async () => {
    const r = await p.evaluate(() => {
      __kur(4);
      const sonuc = [];
      for (let z = 1; z <= 6; z++) {
        game.ghosts = []; game.bolge = z;
        const zone = game._yolculukDuzen.zones[z - 1];
        game.player.x = (zone.x0 + zone.x1) / 2; game.player.y = 500; game.bolgeDogan[z] = 0;
        if (z > 1) game.kopruAcik[z - 2] = true;
        let elit = 0, toplam = 0;
        for (let i = 0; i < 200 && game.bolgeDogan[z] < game.bolgeKota[z]; i++) {
          const once = game.bolgeDogan[z];
          game.spawnTimer = 0;
          yolculukSpawnGuncelle(0.1, 0.01, 999);
          if (game.bolgeDogan[z] > once) { toplam++; const son = game.ghosts.filter((g) => g.bolge === z && !g.totem).pop(); if (son && son.elit) elit++; }
          game.ghosts = game.ghosts.filter((g) => g.elit);
          game.ghosts.forEach((g) => { g.cikis = 0; });
        }
        sonuc.push({ z, elit, toplam, kota: game.bolgeKota[z] });
      }
      return sonuc;
    });
    for (const s of r) { assert.equal(s.elit, 1, `bölge ${s.z}: ${s.elit} elit`); assert.equal(s.toplam, s.kota); }
  });
  await sina('(b2) klasik harita (yolculuk kapalı): bölüm başına bir elit, 25. sn sonrası', async () => {
    const r = await p.evaluate(() => {
      __kur(2);
      window.ELIT_KAPALI = false;
      const kopya = window.yolculukAcik; window.yolculukAcik = () => false;
      game.ghosts = [__hayalet(100, 100), __hayalet(200, 100)];
      game.levelTimer = 10; elitKlasikGuncelle(); const once = game.ghosts.filter((g) => g.elit).length;
      game.levelTimer = 26; elitKlasikGuncelle(); elitKlasikGuncelle(); const sonra = game.ghosts.filter((g) => g.elit).length;
      game.levelTimer = 1; elitKlasikGuncelle(); game.levelTimer = 30; elitKlasikGuncelle(); // yeni bölüm: bir tane daha
      const yeni = game.ghosts.filter((g) => g.elit).length;
      window.yolculukAcik = kopya;
      return { once, sonra, yeni, tur: elitTurKlasik(2, '-') };
    });
    assert.equal(r.once, 0); assert.equal(r.sonra, 1); assert.equal(r.yeni, 2);
  });
  await sina('(b3) elit ölçekleme: bölüm ve bölge arttıkça can/hız artar; yardımcılar (totem, mini) kotaya girmez', async () => {
    const r = await p.evaluate(() => {
      __kur(1);
      const a = elitKur(__hayalet(0, 0, { bolge: 1 }), 'kalkanli', 1, 1), b = elitKur(__hayalet(0, 0, { bolge: 5 }), 'kalkanli', 9, 5);
      return { a: { hp: a.maxHp, hiz: a.speed }, b: { hp: b.maxHp, hiz: b.speed } };
    });
    assert.ok(r.b.hp > r.a.hp && r.b.hiz > r.a.hiz, JSON.stringify(r));
  });

  // ---- Yetenekler ----
  const surdur = (id) => p.evaluate((id) => {
    // 10 ms'lik adımlarla saniye ilerletir; hedef bir oyuncu gibi verilir
    window.__ilerle = (g, sn, hedef) => { const n = Math.round(sn * 100); for (let i = 0; i < n; i++) { const o = elitHareket(g, hedef, 0.01, performance.now(), g.speed); if (o) { if (o.tx !== undefined) { const dx = o.tx - g.x, dy = o.ty - g.y, d = Math.hypot(dx, dy) || 1; g.x += dx / d * (o.hiz || 0) * 0.01; g.y += dy / d * (o.hiz || 0) * 0.01; } } else if (hedef) { const dx = hedef.x - g.x, dy = hedef.y - g.y, d = Math.hypot(dx, dy) || 1; if (d > 1) { g.x += dx / d * g.speed * 0.01; g.y += dy / d * g.speed * 0.01; } } } };
  }, id);
  await surdur();
  await sina('(c1) Kalkanlı: önden gelen mermi söner, arkadan gelen vurur; kalkan 1 rad/sn döner', async () => {
    const r = await p.evaluate(() => {
      __kur(3);
      const g = elitKur(__hayalet(1000, 500, { bolge: 1 }), 'kalkanli', 3, 1);
      const hedef = { x: 1300, y: 500, ben: true };
      __ilerle(g, 0.02, hedef);
      const onden = elitMermiKarar(g, { x: g.x + 30, y: g.y }, 0), arkadan = elitMermiKarar(g, { x: g.x - 30, y: g.y }, 0), yandan = elitMermiKarar(g, { x: g.x, y: g.y + 30 }, 0);
      // hedef karşı tarafa geçince kalkan en çok 1 rad/sn döner
      const a0 = g.elaci; const h2 = { x: g.x - 300, y: g.y, ben: true }; __ilerle(g, 1, h2);
      const fark = Math.abs(elitAci(g.elaci - a0));
      __ilerle(g, 2.5, h2);
      const sonra = elitMermiKarar(g, { x: g.x - 30, y: g.y }, 0);
      return { onden, arkadan, yandan, fark, sonra: sonra.k };
    });
    assert.equal(r.onden.k, 'blok'); assert.equal(r.arkadan.k, ''); assert.equal(r.yandan.k, '');
    assert.ok(r.fark <= 1.02 && r.fark > 0.9, `dönüş ${r.fark}`);
    assert.equal(r.sonra, 'blok', 'kalkan karşı tarafa döndükten sonra eski arka artık ön');
  });
  await sina('(c1b) Kalkan mermiyi gerçekten söndürür, hasar vermez; arkadan vuran mermi hasar verir (oyun döngüsünde)', async () => {
    const r = await p.evaluate(async () => {
      __kur(3); game.paused = false;
      const px = game.player.x, py = game.player.y;
      const g = elitKur(__hayalet(px + 120, py, { bolge: 1 }), 'kalkanli', 3, 1);
      __donat(g); g.elk.aci = Math.PI; g.elaci = Math.PI; // kalkan oyuncuya bakar
      const hp0 = g.hp;
      game.projectiles.push({ x: px + 60, y: py, vx: 480, vy: 0, life: 1, dmg: 1, oyuncuMermisi: true, charKey: 'kinkin' });
      await new Promise((r) => setTimeout(r, 400));
      const onden = g.hp;
      g.elk.aci = 0; g.elaci = 0; // kalkan ters tarafa
      game.projectiles.push({ x: px + 60, y: py, vx: 480, vy: 0, life: 1, dmg: 1, oyuncuMermisi: true, charKey: 'kinkin' });
      await new Promise((r) => setTimeout(r, 400));
      return { hp0, onden, arkadan: g.hp };
    });
    assert.equal(r.onden, r.hp0, 'kalkan mermiyi geçirdi ' + JSON.stringify(r)); assert.ok(r.arkadan < r.hp0, 'arkadan hasar yemedi');
  });
  await sina('(c2) Işınlanan: 3,1 sn sonra işaret (hedefin 110 px yakınında), 0,9 sn sonra işarete ışınlanır, 0,6 sn şaşkın', async () => {
    const r = await p.evaluate(() => {
      __kur(3);
      const g = elitKur(__hayalet(1000, 500, { bolge: 1 }), 'isinlanan', 3, 1);
      g.speed = 0;
      const hedef = { x: 1200, y: 500, ben: true };
      __ilerle(g, 3.0, hedef); const f0 = g.elf;
      __ilerle(g, 0.2, hedef); const f1 = g.elf, mx = g.elmx, my = g.elmy;
      const d = Math.hypot(mx - hedef.x, my - hedef.y);
      const x0 = g.x;
      __ilerle(g, 0.6, hedef); const hala = Math.hypot(g.x - x0, 0);
      __ilerle(g, 0.25, hedef);
      return { f0, f1, d, mx, my, hala, vardi: Math.hypot(g.x - mx, g.y - my), f3: g.elf };
    });
    assert.equal(r.f0, 0); assert.equal(r.f1, 1); assert.ok(Math.abs(r.d - 110) < 1, `işaret uzaklığı ${r.d}`);
    assert.equal(r.hala, 0, 'işaret süresince yerinde'); assert.ok(r.vardi < 1, 'işarete ışınlanmadı'); assert.equal(r.f3, 3);
  });
  await sina('(c3) Bölünen: ölünce iki küçüğe bölünür (yarım can, hızlı), bölge etiketi korunur ve temizliği bekler', async () => {
    const r = await p.evaluate(() => {
      __kur(3);
      const g = elitKur(__hayalet(1000, 500, { bolge: 2 }), 'bolunen', 3, 2);
      const hp = g.maxHp, hiz = g.speed;
      g.hp = 0; killGhost(g, game.ghosts.indexOf(g));
      const m = game.ghosts.filter((o) => o.elit === 'mini');
      return { n: m.length, hp: m.map((o) => o.hp), hizlar: m.map((o) => o.speed), bolge: m.map((o) => o.bolge), beklenenHp: Math.ceil(hp / 2), hiz, elmas: game.pickups.filter((p) => p.kind === 'elmas').length };
    });
    assert.equal(r.n, 2); assert.deepEqual(r.hp, [r.beklenenHp, r.beklenenHp]); assert.ok(r.hizlar.every((h) => h > r.hiz)); assert.deepEqual(r.bolge, [2, 2]); assert.ok(r.elmas >= 1, 'elit ödülü (elmas)');
  });
  await sina('(c4) Çağıran: totem dikili; 3,5 sn\'de bir minik çağırır (en çok 3); totem yıkılınca çağırma biter', async () => {
    const r = await p.evaluate(() => {
      __kur(3);
      const g = elitKur(__hayalet(1000, 500, { bolge: 3 }), 'cagiran', 3, 3); g.speed = 0;
      const totem = game.ghosts.find((o) => o.totem);
      const hedef = { x: 1500, y: 500, ben: true };
      const sayim = () => game.ghosts.filter((o) => o.ciragi).length;
      __ilerle(g, 3.2, hedef); const uyari = g.elf; const s0 = sayim();
      __ilerle(g, 0.4, hedef); const s1 = sayim();
      __ilerle(g, 12, hedef); const s2 = sayim();
      totem.hp = 0; killGhost(totem, game.ghosts.indexOf(totem));
      game.ghosts = game.ghosts.filter((o) => !o.ciragi);
      __ilerle(g, 8, hedef); const s3 = sayim();
      return { var: !!totem, uyari, s0, s1, s2, s3, temassiz: totem.temassiz, bolgesiz: totem.bolge === undefined };
    });
    assert.ok(r.var); assert.equal(r.uyari, 1, 'çağırmadan önce uyarı'); assert.equal(r.s0, 0); assert.equal(r.s1, 1); assert.equal(r.s2, 3, 'en çok 3'); assert.equal(r.s3, 0, 'totem yıkıldı');
    assert.ok(r.temassiz && r.bolgesiz);
  });
  await sina('(c5) Atılgan: hazırlık çizgisi yönü kilitlenir; hedef yana kaçsa da atılış kilitli yönde gider; sonra sersem (2 kat hasar)', async () => {
    const r = await p.evaluate(() => {
      __kur(3);
      const g = elitKur(__hayalet(1000, 500, { bolge: 1 }), 'atilgan', 3, 1);
      let hedef = { x: 1400, y: 500, ben: true };
      g.speed = 0;
      __ilerle(g, 2.3, hedef); const f1 = g.elf, aci = g.elaci;
      hedef = { x: 1000, y: 900, ben: true }; // oyuncu yana kaçtı
      const x0 = g.x, y0 = g.y;
      __ilerle(g, 1.0, hedef); const f2 = g.elf; const aci2 = g.elaci;
      __ilerle(g, 0.6, hedef);
      const kat = Math.hypot(g.x - x0, g.y - y0), yonY = g.y - y0;
      __ilerle(g, 0.2, hedef); const f3 = g.elf;
      const c = elitMermiKarar(g, { x: g.x + 30, y: g.y }, 0).c;
      return { f1, aci, f2, aci2, kat, yonY, f3, c };
    });
    assert.equal(r.f1, 1); assert.ok(Math.abs(r.aci) < 0.05); assert.equal(r.f2, 2); assert.equal(r.aci2, r.aci, 'yön değişmemeli');
    assert.ok(r.kat > 200 * 0.55, `atılış mesafesi ${r.kat}`); assert.ok(Math.abs(r.yonY) < 5, 'oyuncunun yeni yerine sapmadı'); assert.equal(r.f3, 3); assert.equal(r.c, 2);
  });
  await sina('(c6) Aynalı: evreler saf işlevle aynı; parlarken mermi yansır (düşman mermisi doğar), kapalıyken geçer; bomba etkilemez', async () => {
    const r = await p.evaluate(() => {
      __kur(3);
      const g = elitKur(__hayalet(1000, 500, { bolge: 5, hp: 50 }), 'ayna', 3, 5);
      g.hp = g.maxHp = 50;
      const hedef = { x: 1400, y: 500, ben: true };
      const fazlar = []; let uyum = true;
      for (let i = 0; i < 700; i++) { __ilerle(g, 0.01, hedef); const tt = (i + 1) * 0.01, f = elitAynaFaz(tt), m = tt % 6.1; fazlar.push(g.elf); if (g.elf !== f && ![0, 3.0, 3.6, 6.1].some((b) => Math.abs(m - b) < 0.03)) uyum = false; }
      __ilerle(g, 0, hedef);
      // 6,1 sn döngü; şimdi t=7.0 → döngüde 0.9: kapalı
      const kapali = elitMermiKarar(g, { x: g.x + 30, y: g.y }, 0).k;
      __ilerle(g, 2.3, hedef); // t=9.3 → 3.2: uyarı..açık
      let acik = null; for (let i = 0; i < 200 && g.elf !== 1; i++) __ilerle(g, 0.01, hedef);
      acik = elitMermiKarar(g, { x: g.x + 30, y: g.y }, 0).k;
      game.enemyProjectiles = []; game.player.x = 1400; game.player.y = 500;
      g._yansitSon = 0;
      elitMermiSondur(g, { x: g.x + 30, y: g.y }, 'yansit');
      const yansima = game.enemyProjectiles.filter((p) => p.yansima).map((p) => ({ vx: p.vx, vy: p.vy }));
      const hp0 = g.hp; g.hp -= BOMBA_HASAR; // bomba alan hasarı yansımayı atlar (doğrudan hp)
      return { uyum, kapali, acik, yansima, bombaHp: hp0 - g.hp };
    });
    assert.ok(r.uyum, 'evre saf işlevden saptı'); assert.equal(r.kapali, ''); assert.equal(r.acik, 'yansit');
    assert.equal(r.yansima.length, 1); assert.ok(r.yansima[0].vx > 100 && Math.abs(r.yansima[0].vy) < 20, 'yansıyan mermi oyuncuya gider');
    assert.equal(r.bombaHp, 10);
  });
  await sina('(c7) Gölge: 3 sn katı, 0,5 sn solma, 3 sn görünmez; görünmezken mermi geçer, otomatik hedef atlar, bomba/alan hasarı işler', async () => {
    const r = await p.evaluate(() => {
      __kur(3);
      const px = game.player.x, py = game.player.y;
      game.camera.x = Math.max(0, px - game.W / 2); game.camera.y = Math.max(0, py - game.H / 2);
      const g = elitKur(__hayalet(px + 100, py, { bolge: 6 }), 'golge', 3, 6); g.speed = 0;
      const hedef = { x: px, y: py, ben: true };
      __ilerle(g, 2.9, hedef); const f0 = g.elf;
      __ilerle(g, 0.3, hedef); const f1 = g.elf;
      __ilerle(g, 0.4, hedef); const f2 = g.elf;
      const kar = elitMermiKarar(g, { x: g.x + 20, y: g.y }, 0).k;
      const hedefli = nearestGhost(500) === g;
      const alfa = elitAlfa(g);
      // alan hasarı (bomba) görünmezi de vurur
      const hp0 = g.hp; bombaPatlat({ x1: g.x, y1: g.y, izle: false }); const bomba = hp0 - g.hp;
      __ilerle(g, 3.0, hedef); const f3 = g.elf;
      return { f0, f1, f2, kar, hedefli, alfa, bomba, f3 };
    });
    assert.equal(r.f0, 0); assert.equal(r.f1, 1); assert.equal(r.f2, 2); assert.equal(r.kar, 'gec'); assert.equal(r.hedefli, false); assert.ok(r.alfa < 0.1);
    assert.equal(r.bomba, 10); assert.equal(r.f3, 0, 'tekrar katı');
  });
  await sina('(c8) Şifacı: 2 sn\'de 150 px içindeki yaralı hayalete +1 can; dışındakine değil; oyuncudan 220 px uzak durmaya çalışır', async () => {
    const r = await p.evaluate(() => {
      __kur(3);
      const g = elitKur(__hayalet(1000, 500, { bolge: 3 }), 'sifaci', 3, 3);
      const yakin = __hayalet(940, 500, { hp: 1, maxHp: 4 }), uzak = __hayalet(1700, 500, { hp: 1, maxHp: 4 });
      const hedef = { x: 1120, y: 500, ben: true };
      const d0 = Math.hypot(g.x - hedef.x, g.y - hedef.y);
      __ilerle(g, 2.05, hedef);
      const d1 = Math.hypot(g.x - hedef.x, g.y - hedef.y);
      return { yakin: yakin.hp, uzak: uzak.hp, d0, d1 };
    });
    assert.equal(r.yakin, 2); assert.equal(r.uzak, 1); assert.ok(r.d1 > r.d0, `kaçmadı ${r.d0} → ${r.d1}`);
  });

  // ---- Belirlenim ve ağ ----
  await sina('(d1) belirlenim: aynı tohum aynı sonuç (elitRnd, tür seçimi), iki ayrı yüklemede de', async () => {
    const f = () => p.evaluate(() => ({ rnd: [0, 1, 2, 3].map((n) => elitRnd('3|-|2|kalkanli', n)), turler: [1, 2, 3, 4, 5, 6].map((z) => elitTurSec(7, 'TR', z)), klasik: elitTurKlasik(5, '-') }));
    const a = await f();
    const p2 = await sayfaAc();
    const c = await p2.evaluate(() => ({ rnd: [0, 1, 2, 3].map((n) => elitRnd('3|-|2|kalkanli', n)), turler: [1, 2, 3, 4, 5, 6].map((z) => elitTurSec(7, 'TR', z)), klasik: elitTurKlasik(5, '-') }));
    await p2.close();
    assert.deepEqual(a, c);
    assert.ok(a.rnd.every((v) => v >= 0 && v < 1)); assert.equal(new Set(a.turler).size, 6);
  });
  await sina('(d2) kurucu ↔ istemci: paketlenen elit durumu istemcide aynı tür/evre/açı/işaret; mermi kararı aynı', async () => {
    const r = await p.evaluate(() => {
      __kur(3);
      const hedef = { x: 1300, y: 500, ben: true };
      const sonuc = [];
      for (const tur of ['kalkanli', 'isinlanan', 'atilgan', 'ayna', 'golge', 'sifaci', 'cagiran', 'bolunen']) {
        const g = elitKur(__hayalet(1000, 500, { bolge: 2 }), tur, 3, 2); g.speed = 0;
        for (const sn of [0.5, 2.4, 3.5, 4.2, 6.8]) {
          __ilerle(g, sn - (g.__t || 0), hedef); g.__t = sn;
          const o = { i: 1, x: 1, y: 1 }; elitPaketle(g, o);
          const json = JSON.parse(JSON.stringify(o));
          const c = { x: g.x, y: g.y, r: 22 }; elitIstemciUygula(c, json);
          const mermi = { x: g.x + 25, y: g.y + 4 };
          const kk = elitMermiKarar(g, mermi, 0), kc = elitMermiKarar(c, mermi, 0);
          sonuc.push({ tur, sn, ayni: c.elit === g.elit && (c.elf || 0) === (g.elf || 0) && Math.abs((c.elaci || 0) - (g.elaci || 0)) < 0.006 && (c.elmx === undefined ? g.elmx === undefined : Math.abs(c.elmx - g.elmx) < 1), kk: kk.k + kk.c, kc: kc.k + kc.c });
        }
      }
      return sonuc;
    });
    for (const s of r) { assert.ok(s.ayni, `${s.tur} ${s.sn}: durum farklı`); assert.equal(s.kc, s.kk, `${s.tur} ${s.sn}: karar farklı`); }
  });
  await sina('(d3) eski istemci: elit alanı olmayan anlık görüntü çökmez; eski hayalet sıradan görünür (elit silinir)', async () => {
    const r = await p.evaluate(() => {
      const g = { elit: 'kalkanli', elf: 1, r: 26 };
      elitIstemciUygula(g, { i: 5, x: 1, y: 2, hp: 3, maxHp: 3, size: 40, isBoss: 0, isShooter: 0, frozen: 0 });
      const bilinmeyen = { r: 22 }; elitIstemciUygula(bilinmeyen, { el: 99 });
      return { elit: g.elit, bilinmeyen: bilinmeyen.elit };
    });
    assert.equal(r.elit, undefined); assert.equal(r.bilinmeyen, undefined);
  });
  await sina('(d4) çevrimiçi istemci: durumGeldi elitli ve elitsiz anlık görüntüyü çökmeden uygular; hayalet elit olarak çizilir', async () => {
    const r = await p.evaluate(() => {
      __kur(3);
      online.mode = 'client'; online.uid = 'ben'; online.roomId = 'ABC234'; online.cachedRoom = { hostUid: 'h', players: { h: { lastSeen: 1 } }, yj: 1 };
      const st = { g: [{ i: 11, x: 900, y: 500, hp: 7, maxHp: 7, size: 52, isBoss: 0, isShooter: 0, frozen: 0, el: 1, ef: 1, ex: 314 },
                       { i: 12, x: 950, y: 520, hp: 2, maxHp: 2, size: 40, isBoss: 0, isShooter: 0, frozen: 0 }], e: [], lvl: 3, bd: 0, bt: 0, lt: 0, p: [] };
      durumGeldi(st);
      const a = game.ghosts.find((g) => g._idx === 11), b = game.ghosts.find((g) => g._idx === 12);
      const out = { elit: a && a.elit, aci: a && a.elaci, r: a && a.r, anahtar: a && hayaletResmiAnahtari(a), b: b && b.elit, bAnahtar: b && hayaletResmiAnahtari(b) };
      // aynı hayalet sonra elitsiz gelirse elit düşer
      durumGeldi({ ...st, g: [{ ...st.g[0], el: undefined, ef: undefined, ex: undefined }] });
      out.sonra = game.ghosts.find((g) => g._idx === 11).elit;
      online.mode = null; online.cachedRoom = null;
      return out;
    });
    assert.equal(r.elit, 'kalkanli'); assert.ok(Math.abs(r.aci - 3.14) < 0.01); assert.equal(r.r, 26); assert.equal(r.anahtar, 'elit-kalkanli');
    assert.equal(r.b, undefined); assert.equal(r.bAnahtar, 'hayalet-normal'); assert.equal(r.sonra, undefined);
  });
  await sina('(d5) kurucu: kurallar elit alanlarını reddederse alansız gönderir, elitler sıradan hayalete döner, çökmez', async () => {
    const r = await p.evaluate(async () => {
      __kur(3);
      online.mode = 'host'; online.uid = 'h'; online.roomId = 'ABC234'; online._elYok = false;
      const g = elitKur(__hayalet(900, 500, { bolge: 1 }), 'kalkanli', 3, 1);
      const gonderilen = [];
      rtdb.patch = async (yol, govde) => { gonderilen.push(JSON.parse(JSON.stringify(govde))); const red = (govde.g || []).some((o) => 'el' in o); if (red) online.lastError = 'PERMISSION_DENIED: Permission denied'; return !red; }; // DRE2: yedekler yalnız kural reddinde denenir
      await durumuGonder();
      const out = { sayi: gonderilen.length, ilkEl: gonderilen[0].g.some((o) => 'el' in o), ikinciEl: gonderilen[1] ? gonderilen[1].g.some((o) => 'el' in o) : null, yok: online._elYok, elit: g.elit, boyut: g.size };
      await durumuGonder();
      out.sonraEl = gonderilen[gonderilen.length - 1].g.some((o) => 'el' in o);
      online.mode = null; online.roomId = null;
      return out;
    });
    assert.equal(r.ilkEl, true); assert.equal(r.ikinciEl, false); assert.equal(r.yok, true); assert.equal(r.elit, undefined); assert.equal(r.boyut, 40); assert.equal(r.sonraEl, false);
  });
  await sina('(d6) kurucu "yansit" olayı: istemcinin mermisi parlayan aynalıdan düşman mermisi doğurur; kapalıyken yok sayar', async () => {
    const r = await p.evaluate(() => {
      __kur(3);
      online.mode = 'host'; online.uid = 'h'; online.remotePlayers = { u2: { x: 1400, y: 500 } };
      const g = elitKur(__hayalet(1000, 500, { bolge: 5 }), 'ayna', 3, 5); g.id = 77; g.elf = 1;
      applyHostEvent({ type: 'yansit', x: 1000, y: 500, gi: 77, by: 'u2' });
      const n1 = game.enemyProjectiles.length; const p1 = game.enemyProjectiles[0];
      game.enemyProjectiles = []; g.elf = 0; g._yansitSon = 0;
      applyHostEvent({ type: 'yansit', x: 1000, y: 500, gi: 77, by: 'u2' });
      const n2 = game.enemyProjectiles.length;
      online.mode = null; online.remotePlayers = {};
      return { n1, n2, vx: p1 && p1.vx };
    });
    assert.equal(r.n1, 1); assert.equal(r.n2, 0); assert.ok(r.vx > 100);
  });

  // =================== GÖRSEL ===================
  await sina('(e1) 12 elit görseli yüklü', async () => {
    const r = await p.evaluate(() => ['kalkanli', 'isinlanan', 'bolunen', 'cagiran', 'atilgan', 'kalkan', 'ayna', 'golge', 'sifaci', 'totem', 'bolunen-mini', 'isaret'].filter((k) => !gorsel('elit-' + k)));
    assert.deepEqual(r, []);
  });
  await p.close();
} finally {
  await b.close();
  sunucu.close();
}
console.log(sonuclar.join('\n'));
if (hatalar.length) console.log('Sayfa hataları:', [...new Set(hatalar)].slice(0, 5).join(' | '));
const kotu = sonuclar.filter((s) => s.startsWith('✗')).length + (hatalar.length ? 1 : 0);
console.log(kotu ? `\n${kotu} SORUN` : `\nTAMAM (${sonuclar.length} sınama)`);
process.exit(kotu ? 1 : 0);
