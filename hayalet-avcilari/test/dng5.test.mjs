// Hayalet Avcıları DNG5: SLH4 incelemesindeki altı denge ve tutarlılık tespitinin çözümü.
// (a) çok mermili silahlar (Yeşil Çiftli, Saçmalı Top, Ejder Nefesi) hasarı katlamaz, efsane silahlar fiyatına değer;
// (b) kasırga boss'a toplam en çok canının %12'si kadar vurur; (c) öbür oyuncular avcıyı envanter silahıyla görür;
// (d) yakın dövüş adlı silahların kartı ne fırlattığını yazar; (e) 3D model kamera kısalmasıyla ekrandaki açıya döner.
// Çalıştırma: node test/dng5.test.mjs   (Playwright + Chromium; ağ gerekmez)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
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
async function sayfaAc(dil) {
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  p.on('pageerror', (e) => hatalar.push(dil + ': ' + e.message));
  await p.addInitScript((d) => {
    localStorage.setItem('hayaletAvcilariDil', d);
    localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  }, dil);
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof useWeapon === 'function' && typeof KARAKTER_DETAY === 'object', null, { timeout: 20000 });
  await p.evaluate(() => {
    window.__kur = (charKey = 'kinkin', gun = '') => {
      if (game.running) endGame(false);
      online.mode = null;
      save.selectedChar = charKey; save.unlockedChars[charKey] = true;
      save.ownedGuns = save.ownedGuns || {}; if (gun) save.ownedGuns[gun] = true; save.equippedGun = gun;
      startGame();
      game.paused = true; game.ghosts = []; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9;
      game.player.invuln = 1e9; game.player.dead = false; game.player.power = null;
      game.projectiles = []; game.effects = []; game.particles = [];
      return game;
    };
    window.__hayalet = (x, y, ek = {}) => { const g = Object.assign({ x, y, r: 22, size: 40, speed: 0, hp: 50, maxHp: 50, nextSound: 1e12, frozenUntil: performance.now() + 1e9 }, ek); game.ghosts.push(g); return g; };
  });
  return p;
}

try {
  const p = await sayfaAc('tr');

  // (a) Çok mermili silah hasarı katlamaz; efsane silahlar fiyatına değer
  const silah = await p.evaluate(() => {
    const o = {};
    for (const k of Object.keys(GUNS)) {
      __kur('kinkin', k); game.player.damage = 1; game.shotCount = 1; // 5'in katı değil: büyük yıldız yok
      if (typeof superKarar === 'function') window.superKarar = () => null;
      game.projectiles = [];
      fireProjectile({ x: game.player.x + 60, y: game.player.y });
      const pr = game.projectiles.filter((q) => q.oyuncuMermisi);
      const G = GUNS[k], hiz = 1 / G.delayMul;
      const toplam = pr.reduce((s, q) => s + q.dmg, 0);
      o[k] = { adet: pr.length, mermi: pr[0].dmg, toplam, dps: toplam * hiz * (k === 'yildiz' ? 1.2 : 1), pay: G.pay || 1, efsane: !!G.efsane, cost: G.cost };
    }
    return o;
  });
  await sina('(a1) ikiz ve saçmalı silahta mermi başına hasar payı: yeşil 2×0,85, saçmalı 3×0,75, ejder 3×1,2×0,85', () => {
    const y = (a, b) => Math.abs(a - b) < 1e-9;
    assert.equal(silah.yesil.adet, 2); assert.ok(y(silah.yesil.mermi, 0.85), silah.yesil.mermi);
    assert.equal(silah.pompali.adet, 3); assert.ok(y(silah.pompali.mermi, 0.75), silah.pompali.mermi);
    assert.equal(silah.ejder.adet, 3); assert.ok(y(silah.ejder.mermi, 1.2 * 0.85), silah.ejder.mermi);
    for (const k of ['baloncuk', 'lazer', 'bazuka', 'yildiz', 'gokkusagi']) assert.equal(silah[k].adet, 1, k);
  });
  await sina('(a2) çok mermili silahın bir atışı tek mermi sayısı katına çıkmaz (toplam < adet × tek mermi çarpanı)', () => {
    for (const k of ['yesil', 'pompali', 'ejder']) assert.ok(silah[k].toplam < silah[k].adet * silah[k].mermi / silah[k].pay - 1e-9, k);
  });
  await sina('(a3) tek hedefte saniyelik hasar: her efsane silah her dükkân silahından yüksek; sıra fiyatla tutarlı', () => {
    const dukkan = Object.keys(silah).filter((k) => !silah[k].efsane), efsane = Object.keys(silah).filter((k) => silah[k].efsane);
    const enDukkan = Math.max(...dukkan.map((k) => silah[k].dps));
    for (const k of efsane) assert.ok(silah[k].dps > enDukkan, `${k}: ${silah[k].dps.toFixed(2)} ≤ ${enDukkan.toFixed(2)}`);
    // dükkânda en pahalı (bazuka) en ucuzdan (baloncuk) güçlü; efsaneler dükkânın en çok %40 üstünde (oyunu bozmasın)
    assert.ok(silah.bazuka.dps > silah.baloncuk.dps);
    for (const k of efsane) assert.ok(silah[k].dps < enDukkan * 1.4, `${k} fazla güçlü: ${silah[k].dps.toFixed(2)}`);
    assert.ok(silah.lazer.dps > 1.1, 'lazer taban hasarın altında kalmasın');
  });

  // (b) Kasırga boss'a toplam en çok canının %12'si kadar vurur
  const kas = await p.evaluate(() => {
    const o = {};
    o.oran = DENGE.kasirgaBossOran;
    // birim: bütçe, yeni kasırgada sıfırlanır, boss olmayana dokunmaz
    game.player.kasirgaUntil = 1000;
    const g = { isBoss: true, maxHp: 300, hp: 300 };
    let t = 0; for (let i = 0; i < 1000; i++) t += kasirgaBossPay(g, 0.4);
    o.birim = t;
    game.player.kasirgaUntil = 2000;
    o.yeni = kasirgaBossPay(g, 5);
    o.normal = kasirgaBossPay({ isBoss: false, maxHp: 10 }, 3);
    // bütünleşik: 1. bölüm boss'u (can 55) kasırganın ortasında 8 sn
    __kur('kinkin');
    game.bot = null; game.bot2 = null; game.player.fireDelay = 1e9; game.player.damage = 0;
    const b = __hayalet(game.player.x, game.player.y, { isBoss: true, hp: 55, maxHp: 55, frozenUntil: 0, fireRate: 1e9, nextShot: 1e15 });
    const t0 = performance.now();
    game.player.kasirgaUntil = t0 + 8000;
    for (let i = 0; i <= 170; i++) { b.x = game.player.x; b.y = game.player.y; update(0.05, t0 + i * 50); }
    o.boss = { kalan: b.hp, maxHp: b.maxHp, olu: !game.ghosts.includes(b) };
    // donmuş boss da aynı bütçeye tabi
    const d = __hayalet(game.player.x, game.player.y, { isBoss: true, hp: 300, maxHp: 300, fireRate: 1e9, nextShot: 1e15 });
    const t1 = t0 + 20000; game.player.kasirgaUntil = t1 + 8000;
    for (let i = 0; i <= 170; i++) update(0.05, t1 + i * 50);
    o.donmus = 300 - d.hp;
    return o;
  });
  await sina('(b1) kasırga bütçesi: boss başına maxHp × 0,12; yeni kasırgada yeniden dolar; sıradan hayalete dokunmaz', () => {
    assert.equal(kas.oran, 0.12);
    assert.ok(Math.abs(kas.birim - 36) < 1e-9, kas.birim);
    assert.equal(kas.yeni, 5); assert.equal(kas.normal, 3);
  });
  await sina('(b2) 1. bölüm boss\'u (55 can) tek kasırgada ölmez: en çok %12 (6,6) hasar alır', () => {
    assert.equal(kas.boss.olu, false);
    const h = kas.boss.maxHp - kas.boss.kalan;
    assert.ok(h > 0 && h <= kas.boss.maxHp * 0.12 + 1e-6, `hasar ${h}`);
  });
  await sina('(b3) donmuş boss da bütçeyi aşmaz (≤ 36 / 300)', () => { assert.ok(kas.donmus > 0 && kas.donmus <= 36 + 1e-6, kas.donmus); });

  // (c) Öbür oyuncunun envanter silahı
  const uz = await p.evaluate(async () => {
    const o = {};
    __kur('kinkin', 'lazer');
    const yaz = [];
    const eski = rtdb.patch;
    let ret = true;
    rtdb.patch = async (yol, govde) => { yaz.push(govde); return ret ? govde : null; };
    online.roomId = 'ABC234'; online.uid = 'ben';
    try {
      await silahiGonder();
      await silahiGonder(); // değişmedi: yazılmaz
      game.player.gun = 'bazuka'; await silahiGonder();
      game.player.gun = ''; ret = false; await silahiGonder(); // kural reddetti
      const sayi = yaz.length; await silahiGonder(); // 30 sn beklenir
      o.yaz = yaz.map((g) => g.gn); o.beklet = yaz.length === sayi;
    } finally { rtdb.patch = eski; online.roomId = null; online.uid = null; }
    // alıcı
    online.mode = 'client'; online.uid = 'ben';
    const ham = { u1: { name: 'u1', charKey: 'beti', x: game.player.x + 300, y: game.player.y, hp: 3, maxHp: 3, gn: 'pompali' },
      u2: { name: 'u2', charKey: 'kinkin', x: game.player.x - 300, y: game.player.y, hp: 3, maxHp: 3, gn: 'yok-boyle' },
      u3: { name: 'u3', charKey: 'kinkin', x: game.player.x, y: game.player.y + 300, hp: 3, maxHp: 3, gn: 'yesil' } };
    uzakOyunculariGuncelle(ham);
    o.gun = Object.fromEntries(Object.entries(online.remotePlayers).map(([k, v]) => [k, v.gun]));
    // görsel atış: her uzak oyuncunun yanında bir hayalet
    game.ghosts = [];
    for (const k of ['u1', 'u2', 'u3']) { const r = online.remotePlayers[k]; __hayalet(r.x + 50, r.y, { hp: 1e9, maxHp: 1e9 }); r.sonAtis = 0; }
    game.projectiles = [];
    uzaktakiAtislar(0.016, performance.now() + 5000);
    const say = {};
    for (const q of game.projectiles) if (q.gorsel) { const k = Object.keys(online.remotePlayers).find((u) => Math.abs(online.remotePlayers[u].x - q.x) < 120 && Math.abs(online.remotePlayers[u].y - q.y) < 120); (say[k] = say[k] || []).push({ gun: q.gun || '', life: q.life, dmg: q.dmg }); }
    o.atis = say;
    online.mode = null; online.uid = null; online.remotePlayers = {};
    const kaynak = await (await fetch('game.js')).text();
    o.cizim = kaynak.includes('rp.aimRaise || 0, rp.recoil || 0, rp.gun || "", !!rp.bakisSol');
    return o;
  });
  await sina('(c1) envanter silahı ayrı yazımla gider (gn), yalnız değişince; kural reddederse 30 sn denenmez', () => {
    assert.deepEqual(uz.yaz, ['lazer', 'bazuka', '']);
    assert.ok(uz.beklet);
  });
  await sina('(c2) alıcı: geçerli silah anahtarı alınır, bilinmeyeni boş sayılır; çizime silah verilir', () => {
    assert.deepEqual(uz.gun, { u1: 'pompali', u2: '', u3: 'yesil' });
    assert.ok(uz.cizim, 'uzak oyuncu çizimine rp.gun verilmiyor');
  });
  await sina('(c3) uzak görsel atış silahın desenini ve biçimini taşır (saçmalı 3 / yeşil 2 / silahsız 1), hasarsız', () => {
    assert.equal(uz.atis.u1.length, 3); assert.ok(uz.atis.u1.every((q) => q.gun === 'pompali' && Math.abs(q.life - 0.4) < 1e-9 && q.dmg === 0));
    assert.equal(uz.atis.u3.length, 2); assert.ok(uz.atis.u3.every((q) => q.gun === 'yesil' && q.dmg === 0));
    assert.equal(uz.atis.u2.length, 1); assert.equal(uz.atis.u2[0].gun, '');
  });
  await sina('(c4) veritabanı kuralında gn satırı var (metin, ≤ 12)', () => {
    const k = JSON.parse(fs.readFileSync(path.join(WWW, '..', 'firebase', 'database.rules.json'), 'utf8'));
    const v = k.rules.rooms.$roomId.players.$uid.gn;
    assert.ok(v && /isString\(\).*length <= 12/.test(v['.validate']), JSON.stringify(v));
  });

  // (d) Yakın dövüş adlı silahlar: kart ne fırlattığını söyler
  const yd = await p.evaluate(async () => {
    const o = {};
    for (const k of ['veryi', 'kent', 'fanatik']) o[k] = KARAKTER_DETAY[k].silah;
    o.diller = {};
    for (const d of ['en', 'es', 'hi', 'zh', 'ar']) {
      const s = await (await fetch(`i18n/${d}.js`)).text();
      o.diller[d] = ['savurdukça önüne şok dalgası fırlatır', 'savurdukça üç gölge girdabı fırlatır', 'döndükçe iki kızıl yay fırlatır'].every((x) => s.includes(JSON.stringify(x) + ':'));
    }
    return o;
  });
  await sina('(d) Veryi, Kenit ve Fanatik kartı silahın uzağa ne fırlattığını yazar; 5 dilde çevirisi var', () => {
    assert.match(yd.veryi, /şok dalgası/); assert.match(yd.kent, /üç gölge girdabı/); assert.match(yd.fanatik, /iki kızıl yay/);
    for (const [d, v] of Object.entries(yd.diller)) assert.ok(v, d);
  });

  // (e) Kamera kısalması: ekrandaki açıya bakan model, kameradan bakınca gerçekten o açıda görünür
  const kam = await p.evaluate(async () => {
    const T = window.UcAvci && window.UcAvci._test;
    if (!T) return null;
    for (let i = 0; i < 100 && T.yerdenEkranAci(0) === null; i++) await new Promise((r) => setTimeout(r, 100));
    const o = { kisalma: T.kisalma(), sapma: [] , dir: {} };
    for (let a = -Math.PI; a < Math.PI; a += Math.PI / 36) {
      const e = T.yerdenEkranAci(T.ekranDunyaAci(a));
      if (e === null) return { yok: true };
      o.sapma.push(Math.abs(Math.atan2(Math.sin(e - a), Math.cos(e - a))));
    }
    for (const d of [0, 30, 90, 150, 180, 270]) o.dir[d] = T.dirAl(d * Math.PI / 180);
    return o;
  });
  await sina('(e1) ekran açısı → yer açısı → kamera izdüşümü yine aynı ekran açısını verir (sapma < 0,5°)', () => {
    assert.ok(kam && !kam.yok, '3D kamera yok');
    assert.ok(Math.abs(kam.kisalma - 0.8192) < 0.001, kam.kisalma); // KMR3: oyun kamerası 55° (sin 55°)
    const en = Math.max(...kam.sapma) * 180 / Math.PI;
    assert.ok(en < 0.5, `en büyük sapma ${en.toFixed(2)}°`);
  });
  await sina('(e2) yön seçimi: dik ve yatay yönler değişmez (0→0, 90→4, 180→8, 270→12); 40° çapraz kısalmış yere (1) düşer', () => {
    assert.deepEqual(kam.dir, { 0: 0, 30: 1, 90: 4, 150: 7, 180: 8, 270: 12 }); // KMR3: 40°/140° 55°'de sınırda (1,53), 30°/150° kullanılır
  });

  await sina('sayfa hatası yok', () => { assert.deepEqual(hatalar, []); });
} finally {
  await b.close();
  sunucu.close();
}

console.log(sonuclar.map((s) => '# ' + s).join('\n'));
const kalan = sonuclar.filter((s) => s.startsWith('✗'));
console.log(kalan.length ? `# ${kalan.length} SORUN` : `# TAMAM (${sonuclar.length} sınama)`);
if (kalan.length) process.exitCode = 1;
