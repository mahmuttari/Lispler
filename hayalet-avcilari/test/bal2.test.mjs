// Hayalet Avcıları — BAL2: yavaş balon (hız ≈ yarı), 12-14 bomba (bomba başı hasar 28), ChatGPT patlama kiti + kod katmanları,
// hayaletlerin dönerek/sekerek saçılması, ölenlerin fırlayıp sonra pop olması, ses aralığı.
// Çalıştırma: node test/bal2.test.mjs   (BAL2_PNG=<klasör> verilirse ekran görüntüleri 390×844 olarak kaydedilir)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const PNG = process.env.BAL2_PNG || '/tmp/claude-0/-home-user/814d5ae9-595f-526b-863f-b830bf5007a1/scratchpad/bal2';
fs.mkdirSync(PNG, { recursive: true });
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

async function sayfa(en = 844, boy = 390, azHareket = false, dsf = 1) {
  const ctx = await b.newContext({ viewport: { width: en, height: boy }, deviceScaleFactor: dsf, hasTouch: true, reducedMotion: azHareket ? 'reduce' : 'no-preference' });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => hatalar.push(`${en}x${boy}: ${e.stack || e.message}`));
  await p.addInitScript(() => {
    localStorage.setItem('hayaletAvcilariDil', 'tr');
    localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof balonKullan === 'function' && typeof aePatlamaEkle === 'function' && !!GORSEL_LISTESI && !!gorsel('ptl-ates-1') && !!gorsel('ptl-sok') && !!gorsel('ptl-catlak') && !!gorsel('balon-govde'));
  await p.evaluate(() => {
    window.requestAnimationFrame = () => 0; // döngü elle sürülür
    window.__sahne = (ek = {}) => {
      save.playerName = save.playerName || 'Deniz';
      save.balon = true; save.balonSarj = 0;
      startGame(); game.paused = false; game.running = true; game.spawnTimer = 1e9; game.bot = null; game.bossSpawnTimer = 1e9;
      game.walls = []; game.waters = []; game.spikes = []; game.lavas = [];
      game.ghosts = []; game.pickups = []; game.projectiles = []; game.enemyProjectiles = []; game.effects = []; game.particles = [];
      const P = game.player; P.dead = false; P.invuln = 1e9; P.hp = 99; P.maxHp = 99; P.range = 0; game.pet = null;
      P.facing = ek.facing ?? 0; P.x = game.worldW / 2; P.y = game.worldH / 2;
      game.camera.x = P.x - game.W / 2; game.camera.y = P.y - game.H / 2;
      AE.ekran.length = 0; AE.patlamalar.length = 0; AE.enkaz.length = 0; AE.dumanlar.length = 0; AE.izler.length = 0; AE.bombalar.length = 0; AE.kalkis.length = 0; AE.poplar.length = 0; AE.sonPatlama.length = 0;
      AE.sars = { bas: 0, sure: 0, guc: 0 };
      window.__t = performance.now();
      return P;
    };
    window.__gh = (x, y, ek = {}) => { const g = Object.assign({ x, y, r: 22, speed: 0, hp: 5, maxHp: 5, size: 40 }, ek); game.ghosts.push(g); return g; };
    window.__ilerle = (sn, fn, dt = 1 / 60) => { const n = Math.round(sn / dt); for (let i = 0; i < n; i++) { window.__t += dt * 1000; update(dt, window.__t); if (fn) fn(i); } };
    window.__kume = (P) => {
      const o = [];
      for (const [dx, dy] of [[130, -50], [170, -30], [150, -85], [190, -60]]) o.push(__gh(P.x + dx, P.y + dy));
      for (const [dx, dy] of [[400, 50], [430, 70], [380, 80]]) o.push(__gh(P.x + dx, P.y + dy));
      for (const [dx, dy] of [[-260, 80], [-230, 100], [-290, 110]]) o.push(__gh(P.x + dx, P.y + dy));
      return o;
    };
    window.__sayan = () => {
      const c = document.createElement('canvas'); c.width = game.W; c.height = game.H;
      const x = c.getContext('2d');
      const S = { drawImage: 0, fill: 0, stroke: 0, lighter: 0, imgs: new Set(), ctx: x };
      const di = x.drawImage.bind(x);
      x.drawImage = (im, ...a) => { S.drawImage++; if (x.globalCompositeOperation === 'lighter') S.lighter++; for (const ad of ['ates-1', 'ates-2', 'ates-3', 'ates-4', 'ates-5', 'ates-6', 'ates-7', 'ates-8', 'duman', 'yildiz', 'sok', 'catlak']) if (im === gorsel('ptl-' + ad)) S.imgs.add(ad); return di(im, ...a); };
      for (const ad of ['fill', 'stroke']) { const o = x[ad].bind(x); x[ad] = (...a) => { S[ad]++; return o(...a); }; }
      return S;
    };
  });
  return p;
}

try {
  const p = await sayfa();

  // ---------------- 1) balon yavaş: hız eskisinin ~%50'si ----------------
  const hiz = await p.evaluate(() => {
    const sonuc = {};
    for (const [ad, aci] of [['sag', 0], ['sol', Math.PI], ['asagi', Math.PI / 2]]) {
      const P = __sahne({ facing: aci }); __kume(P); balonKullan();
      const B = balonDurum();
      // eski hız: BAL1'de 5-6 bomba, yol 4,8 sn'de alınırdı (aynı sahnede eski ayarla yol uzunluğu)
      const eb = BALON.bomba, ee = BALON.bombaEnaz; BALON.bomba = 6; BALON.bombaEnaz = 5;
      const eskiYol = balonKur(P.x, P.y, aci).toplam; BALON.bomba = eb; BALON.bombaEnaz = ee;
      const eskiHiz = eskiYol / 4.8, yeniHiz = B.toplam / B.dur;
      let t = 0, uc = 0; const n0 = B.bomba.length;
      __ilerle(25, () => { if (balonAktifMi()) t += 1 / 60; });
      sonuc[ad] = { oran: yeniHiz / eskiHiz, dur: B.dur, ucus: t, hiz: yeniHiz, bomba: n0, bitti: !balonAktifMi() };
    }
    return sonuc;
  });
  sina('1) balon hızı eski hızın ~%50\'si (±%15), her yönde; balon ekranda ~2 kat uzun kalır', () => {
    for (const k of Object.keys(hiz)) {
      const h = hiz[k], G = k + JSON.stringify(h);
      assert.ok(h.oran >= 0.35 && h.oran <= 0.65, 'oran ' + G);
      assert.ok(h.ucus >= 7.4 && h.ucus <= 17, 'süre ' + G); // 4,8 sn → ~2 kat
      assert.equal(h.bitti, true, G);
    }
  });

  // ---------------- 2) bomba sayısı 12-14, belirlenimli, hepsi düşer ----------------
  const kosu = () => p.evaluate(() => {
    const out = {};
    const P = __sahne({ facing: 0.3 }); __kume(P);
    let rastgele = 0; const eski = Math.random; Math.random = () => { rastgele++; return eski(); };
    balonKur(P.x, P.y, 0.3); Math.random = eski;
    balonKullan();
    const B = balonDurum();
    out.kume = { n: B.bomba.length, hedef: B.bomba.map((m) => [Math.round(m.x * 100) / 100, Math.round(m.y * 100) / 100, Math.round(m.s * 100) / 100]), rastgele };
    let patlayan = 0; const bp = window.balonBombaPatlat;
    __ilerle(25, () => {}); out.kume.durum = B.bomba.map((m) => m.durum);
    const P2 = __sahne({ facing: 0 }); balonKullan(); out.bos = { n: balonDurum().bomba.length };
    const P3 = __sahne({ facing: 0 }); for (let i = 0; i < 30; i++) __gh(P3.x + 100 + (i % 6) * 70, P3.y - 120 + Math.floor(i / 6) * 60); balonKullan(); out.kalabalik = { n: balonDurum().bomba.length };
    return out;
  });
  const k1 = await kosu(), k2 = await kosu();
  sina('2) bomba sayısı 12-14 (12 hayaletli sahne 13, boş sahne 12, kalabalık 14); hepsi düşüp patlar', () => {
    assert.ok(k1.kume.n >= 12 && k1.kume.n <= 14, JSON.stringify(k1.kume.n));
    assert.ok(k1.bos.n >= 12 && k1.bos.n <= 14 && k1.kalabalik.n >= 12 && k1.kalabalik.n <= 14, JSON.stringify([k1.bos, k1.kalabalik]));
    assert.equal(k1.kalabalik.n, 14); assert.equal(k1.bos.n, 12); assert.equal(k1.kume.n, 13);
    assert.ok(k1.kume.durum.every((d) => d === 2), JSON.stringify(k1.kume.durum));
  });
  sina('2) belirlenimli: aynı durum → aynı hedefler; Math.random çağrısı yok (balon.js)', () => {
    assert.deepEqual(k1.kume.hedef, k2.kume.hedef); assert.equal(k1.kume.rastgele, 0);
    const kaynak = fs.readFileSync(path.join(WWW, 'balon.js'), 'utf8').replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
    assert.ok(!/Math\.random\s*\(/.test(kaynak));
  });
  const yakin = await p.evaluate(() => {
    const P = __sahne({ facing: 0 }); const g = __kume(P); balonKullan(); const B = balonDurum();
    const yakin = B.bomba.filter((m) => g.some((x) => Math.hypot(x.x - m.x, x.y - m.y) < BALON.bombaR * 0.9)).length;
    // yol boyunca sıklık: ardışık bombalar arası yol uzunluğu
    const ara = []; for (let i = 1; i < B.bomba.length; i++) ara.push(B.bomba[i].s - B.bomba[i - 1].s);
    return { yakin, n: B.bomba.length, enBuyukAra: Math.max(...ara), ort: ara.reduce((a, c) => a + c, 0) / ara.length };
  });
  sina('2) bombalar hayaletlerin yanına düşer (10 hayaletli sahnede ≥ 10/13 bomba hayalete yakın) ve yol boyunca sık', () => {
    assert.ok(yakin.yakin >= 10, JSON.stringify(yakin)); assert.ok(yakin.ort < 160, JSON.stringify(yakin));
  });

  // ---------------- 3) hasar dengesi ----------------
  const denge = await p.evaluate(() => ({ hasar: BALON.hasar, n: BALON.bomba, enaz: BALON.bombaEnaz, oran: BALON.bossOran, toplamEn: BALON.hasar * BALON.bomba, eskiToplam: 40 * 6 }));
  sina('3) bomba başı hasar 28 (< 40) ama toplam eskisinden güçlü; boss tavanı %14', () => {
    assert.equal(denge.hasar, 28); assert.ok(denge.hasar < 40); assert.ok(denge.toplamEn > denge.eskiToplam * 1.5); assert.equal(denge.oran, 0.14); assert.equal(denge.n, 14); assert.equal(denge.enaz, 12);
  });
  const boss = await p.evaluate(() => {
    const P = __sahne({ facing: 0 });
    const bo = __gh(P.x + 220, P.y - 20, { isBoss: true, r: 44, hp: 1000, maxHp: 1000, size: 95 });
    for (const [dx, dy] of [[150, -40], [180, 0], [210, 40], [250, -60]]) __gh(P.x + dx, P.y + dy, { hp: 5000, maxHp: 5000 });
    const bx = bo.x, by = bo.y;
    balonKullan(); __ilerle(25);
    return { kayip: 1000 - bo.hp, tavan: 1000 * BALON.bossOran, itildi: Math.hypot(bo.x - bx, bo.y - by) };
  });
  sina('3) boss: tüm bombalardan toplam hasar ≤ %14 ve boss itilmez', () => {
    assert.ok(boss.kayip > 0 && boss.kayip <= boss.tavan + 0.01, JSON.stringify(boss)); assert.equal(boss.itildi, 0, JSON.stringify(boss));
  });

  // ---------------- 4) patlama: kare dizisi + katmanlar, süre bitince havuz boşalır ----------------
  const ptl = await p.evaluate(() => {
    const P = __sahne(); const t0 = performance.now(), cx = P.x, cy = P.y;
    aePatlamaEkle(cx, cy, 170, 'balon', true, t0);
    const say0 = aePatlamaSayac();
    const an = (dt) => { const S = __sayan(); aePatlamaZeminCiz(S.ctx, t0 + dt); aePatlamaCiz(S.ctx, t0 + dt); return { img: S.drawImage, imgs: [...S.imgs], lighter: S.lighter, fill: S.fill, say: aePatlamaSayac() }; };
    const o = { say0, a40: an(40), a160: an(160), a300: an(300), a430: an(430), a500: an(500), a1000: an(1000), a1600: an(1600) };
    // ağ ayrıntısı: ekran parlaması yok, sarsıntı küçük
    o.parlama = AE.ekran.length; o.sars = AE.sars.guc;
    return o;
  });
  sina('4) kare dizisi oynar (ptl-ates-n), halka + yıldız + duman + çatlak çizilir, ekleme parlaması var', () => {
    const adlar = new Set([...ptl.a40.imgs, ...ptl.a160.imgs, ...ptl.a300.imgs, ...ptl.a430.imgs, ...ptl.a500.imgs, ...ptl.a1000.imgs]);
    for (const a of ['ates-1', 'ates-2', 'ates-3', 'ates-4', 'ates-5', 'ates-6', 'ates-7', 'ates-8', 'sok', 'yildiz', 'duman', 'catlak']) assert.ok(adlar.has(a), `${a}: ${JSON.stringify([...adlar])}`);
    assert.ok(ptl.a40.lighter >= 2, JSON.stringify(ptl.a40));
    assert.equal(ptl.say0.patlama, 1); assert.ok(ptl.say0.enkaz >= 20 && ptl.say0.duman >= 2, JSON.stringify(ptl.say0));
  });
  sina('4) balon bombasında ekran parlaması yok; sarsıntı var ama küçük (≤ 4,5)', () => { assert.equal(ptl.parlama, 0); assert.ok(ptl.sars > 0 && ptl.sars <= 4.5, String(ptl.sars)); });
  sina('4) süre bitince havuz boşalır (1,6 sn sonra kare/parçacık/duman 0)', () => {
    assert.equal(ptl.a1600.say.patlama, 0, JSON.stringify(ptl.a1600)); assert.equal(ptl.a1600.say.enkaz, 0); assert.equal(ptl.a1600.say.duman, 0);
    assert.equal(ptl.a1600.imgs.filter((x) => x !== 'catlak').length, 0, JSON.stringify(ptl.a1600));
  });

  // ---------------- 5) bütçe: 14 patlama aynı anda ----------------
  const butce = await p.evaluate(() => {
    const kos = (n) => {
      const P = __sahne();
      for (let i = 0; i < 30; i++) __gh(P.x - 300 + (i % 10) * 60, P.y - 120 + Math.floor(i / 10) * 90, { speed: 20, hp: 1e6, maxHp: 1e6 });
      let toplam = 0, sayacEn = 0, enkazEn = 0, dumanEn = 0, imgEn = 0;
      const t0 = performance.now();
      for (let f = 0; f < 120; f++) {
        if (f % 5 === 0 && f / 5 < n) { const i = f / 5; aePatlamaEkle(P.x - 330 + (i % 7) * 110, P.y - 90 + Math.floor(i / 7) * 120, 170, 'balon', false, t0 + f * 16.7); }
        window.__t += 1000 / 60;
        const a = performance.now();
        update(1 / 60, window.__t); render();
        toplam += performance.now() - a;
        const c = aePatlamaSayac(); sayacEn = Math.max(sayacEn, c.patlama); enkazEn = Math.max(enkazEn, c.enkaz); dumanEn = Math.max(dumanEn, c.duman);
      }
      return { ms: toplam / 120, tam: sayacEn, enkaz: enkazEn, duman: dumanEn };
    };
    const bos = [], dolu = [];
    for (let i = 0; i < 3; i++) { bos.push(kos(0).ms); dolu.push(kos(14)); }
    const en = dolu.reduce((m, x) => (x.ms < m.ms ? x : m), dolu[0]);
    return { bos: Math.min(...bos), dolu: en.ms, tam: en.tam, enkaz: en.enkaz, duman: en.duman };
  });
  console.log(`bütçe: patlamasız ${butce.bos.toFixed(2)} ms, 14 patlama ${butce.dolu.toFixed(2)} ms; tam ${butce.tam}, parçacık ${butce.enkaz}, duman ${butce.duman}`);
  sina('5) 14 patlama art arda çizilirken kare süresi ≤ patlamasız + 3 ms; tam katmanlı ≤ 3, parçacık ≤ 90, duman ≤ 16', () => {
    assert.ok(butce.dolu <= butce.bos + 3, JSON.stringify(butce)); assert.ok(butce.tam <= 3 && butce.enkaz <= 90 && butce.duman <= 16, JSON.stringify(butce));
  });

  // ---------------- 6) ölmeyen hayalet dışa itilir, dönerek sekerek; duvara girmez; boss itilmez ----------------
  const sac = await p.evaluate(() => {
    const P = __sahne(); const cx = P.x + 300, cy = P.y;
    const gs = [__gh(cx + 40, cy, { hp: 100, maxHp: 100 }), __gh(cx - 80, cy + 30, { hp: 100, maxHp: 100 }), __gh(cx + 10, cy - 100, { hp: 100, maxHp: 100 }), __gh(cx + 140, cy + 10, { hp: 100, maxHp: 100 })];
    const bs = __gh(cx - 20, cy + 20, { r: 44, isBoss: true, hp: 1000, maxHp: 1000, size: 90 });
    game.walls.push({ x: cx + 140 + 22 + 30, y: cy - 400, w: 40, h: 800 }); // 4. hayaletin dibinde duvar
    const bas = gs.map((g) => ({ x: g.x, y: g.y })), bossBas = { x: bs.x, y: bs.y };
    balonBombaPatlat({ x: cx, y: cy, s: 1 });
    const t = performance.now();
    const ort = { ...aeItmeDonusum(gs[0], t + 175) };
    let icinde = 0, zipEn = 0;
    __ilerle(1, () => { for (const g of [...gs, bs]) if (collidesWalls(g.x, g.y, g.r)) icinde++; });
    const yol = gs.map((g, i) => Math.hypot(g.x - bas[i].x, g.y - bas[i].y));
    const dis = gs.map((g, i) => (g.x - bas[i].x) * (bas[i].x - cx) + (g.y - bas[i].y) * (bas[i].y - cy) >= 0);
    return { yol, dis, icinde, hp: gs.map((g) => g.hp), ort, bossYol: Math.hypot(bs.x - bossBas.x, bs.y - bossBas.y), bossHp: bs.hp, kayit: !!gs[0].itme };
  });
  sina('6) ölmeyen hayaletler merkezden dışa ≥ 85 px itilir (hasar 28 alır, ölmez), duvara girmez', () => {
    for (let i = 0; i < 3; i++) assert.ok(sac.yol[i] >= 85 && sac.dis[i], `${i}: ${JSON.stringify(sac)}`);
    assert.ok(sac.yol[3] < 35, 'duvar dibinde ilerleyemez ' + JSON.stringify(sac)); assert.equal(sac.icinde, 0, JSON.stringify(sac));
    assert.deepEqual(sac.hp, [72, 72, 72, 72]);
  });
  sina('6) saçılırken döner (≥ 3 rad) ve yerden seker (zip > 0); boss itilmez', () => {
    assert.ok(Math.abs(sac.ort.don) >= 3 && sac.ort.zip > 0, JSON.stringify(sac.ort));
    assert.equal(sac.bossYol, 0); assert.ok(sac.bossHp < 1000 && sac.bossHp >= 1000 - 10.01);
  });

  // ---------------- 7) ölen hayalet fırlar, sonra pop ----------------
  const olu = await p.evaluate(() => {
    const P = __sahne(); const cx = P.x + 300, cy = P.y;
    const g = __gh(cx + 50, cy, { hp: 10, maxHp: 10, _idx: 7 });
    game.walls.push({ x: cx + 50 + 150, y: cy - 400, w: 40, h: 800 });
    const x0 = g.x;
    balonBombaPatlat({ x: cx, y: cy, s: 2 });
    __ilerle(1 / 60);
    const iz = game.effects.find((e) => e.type === 'ghostFade');
    const ilk = { fir: iz.fir, don: iz.donHiz, hayaletKaldi: game.ghosts.includes(g), pop0: AE.poplar.length };
    let en = 0, zipEn = 0, icinde = 0, popAni = -1, maxX = iz.x;
    for (let i = 0; i < 90; i++) {
      __ilerle(1 / 60);
      if (iz.fir > 0) { en = Math.max(en, iz.x - x0); zipEn = Math.max(zipEn, iz.zip || 0); }
      if (collidesWalls(iz.x, iz.y, 8)) icinde++;
      if (popAni < 0 && AE.poplar.length > ilk.pop0) popAni = i / 60;
    }
    return { ilk, en, zipEn, icinde, popAni, bitti: !game.effects.includes(iz), tonVar: !!(iz.__ton || (typeof olumTonu === 'function' && olumTonu(iz))) };
  });
  sina('7) ölen hayalet fırlar (≥ 90 px, dışa, sekerek, duvara girmeden), SONRA ölüm pop\'u oynar', () => {
    assert.ok(olu.ilk.fir > 0 && !olu.ilk.hayaletKaldi, JSON.stringify(olu.ilk)); assert.equal(olu.ilk.pop0, 0, 'pop fırlamadan önce başlamamalı');
    assert.ok(olu.en >= 90 && olu.zipEn > 3 && olu.icinde === 0, JSON.stringify(olu));
    assert.ok(olu.popAni >= 0.38 && olu.popAni <= 0.55, 'pop zamanı ' + olu.popAni); assert.equal(olu.bitti, true);
    assert.equal(olu.tonVar, true);
  });
  // çevrimiçi istemci: yön anlık patlama kaydından hesaplanır
  const istemci = await p.evaluate(() => {
    const P = __sahne(); const cx = P.x + 300, cy = P.y;
    const eskiMod = online.mode; online.mode = 'client'; online.vurduklarim = new Map(); online.pendingEvents = []; online.uid = 'u1';
    const g = __gh(cx + 60, cy, { hp: 10, maxHp: 10, _idx: 3 });
    aePatlamaEkle(cx, cy, 170, 'balon', true, performance.now());
    g.hp = 0; // anlık görüntüden düştü (hp → 0)
    hayaletGitti(g);
    const iz = game.effects.find((e) => e.type === 'ghostFade');
    online.mode = eskiMod;
    return { fir: iz && iz.fir, vx: iz && iz.vx, savrul: iz && iz.savrul };
  });
  sina('7) çevrimiçi istemci: ölüm fırlatması yerel hesaplanır (yeni ağ alanı yok), patlama merkezinden dışa', () => {
    assert.ok(istemci.fir > 0 && istemci.vx > 300 && istemci.savrul, JSON.stringify(istemci));
  });
  await p.evaluate(() => { const eski = online.mode; online.mode = null; });

  // ---------------- 8) ses: 3 patlamada bir tam, aradakiler kısık ----------------
  const ses = await p.evaluate(() => {
    const P = __sahne(); __kume(P);
    const cagri = []; const eski = audio.bomba; audio.bomba = (v) => { cagri.push(v === undefined ? 1 : v); return true; };
    balonKullan(); __ilerle(25);
    audio.bomba = eski;
    return { cagri, n: BALON.bomba, aralik: BALON.sesAralik };
  });
  sina('8) 12-14 bombada her 3. patlama tam ses, aradakiler kısık (0,45); hepsi ses çağırır', () => {
    assert.ok(ses.cagri.length >= 12 && ses.cagri.length <= 14, JSON.stringify(ses));
    ses.cagri.forEach((v, i) => assert.equal(v, i % 3 === 0 ? 1 : 0.45, `${i}: ${v}`));
  });
  await p.context().close();

  // ---------------- 9) az hareket: sade ----------------
  const pa = await sayfa(844, 390, true);
  const az = await pa.evaluate(() => {
    const P = __sahne(); const t0 = performance.now(), cx = P.x + 300, cy = P.y;
    const g = __gh(cx + 40, cy, { hp: 10, maxHp: 10 }), d = __gh(cx - 60, cy, { hp: 100, maxHp: 100 });
    balonBombaPatlat({ x: cx, y: cy, s: 3 });
    const sayac = aePatlamaSayac();
    const S = __sayan(); aePatlamaZeminCiz(S.ctx, t0 + 200); aePatlamaCiz(S.ctx, t0 + 200);
    __ilerle(1 / 60);
    const iz = game.effects.find((e) => e.type === 'ghostFade');
    return { sayac, img: S.drawImage, imgs: [...S.imgs], lighter: S.lighter, fir: iz ? iz.fir : -1, itme: d._aeItme || null, sars: AE.sars.sure, parlama: AE.ekran.length, poplar: AE.poplar.length };
  });
  sina('9) az hareket: tek durağan kare + iz; parçacık/duman/parlama/sarsıntı/dönme/fırlatma yok, ölüm pop\'u hemen', () => {
    assert.equal(az.sayac.enkaz, 0); assert.equal(az.sayac.duman, 0); assert.equal(az.sayac.iz, 1);
    assert.deepEqual(az.imgs.sort(), ['ates-4', 'catlak']); assert.equal(az.lighter, 0);
    assert.ok(!(az.fir > 0), JSON.stringify(az)); assert.equal(az.itme, null); assert.equal(az.sars, 0); assert.equal(az.parlama, 0); assert.ok(az.poplar >= 1, JSON.stringify(az));
  });
  await pa.context().close();

  // ---------------- 10) ekran görüntüleri (390×844) ----------------
  const q = await sayfa(390, 844, false, 2);
  await q.evaluate(() => {
    window.__tn = 1e6; performance.now = () => window.__tn;
    window.__adim = (sn) => { const n = Math.round(sn * 60); for (let i = 0; i < n; i++) { window.__tn += 1000 / 60; update(1 / 60, window.__tn); } };
  });
  // a) tek bomba: 4 an + saçılan / fırlayan hayaletler
  for (const ms of [50, 150, 300, 550]) {
    await q.evaluate((ms) => {
      if (!window.__kurulu) {
        window.__kurulu = true;
      }
      const P = __sahne({ facing: 0 }); window.__tn = 1e6;
      const cx = P.x, cy = P.y - 60;
      game.camera.x = cx - game.W / 2; game.camera.y = cy - game.H / 2;
      const hedef = [[-70, -40, 100], [60, -70, 100], [95, 40, 100], [-90, 60, 100], [10, 85, 100], [-30, -110, 100], [-40, 10, 10], [50, 20, 10], [20, -40, 10], [110, -20, 10]];
      for (const [dx, dy, hp] of hedef) __gh(cx + dx, cy + dy, { hp, maxHp: hp, size: 40, _idx: game.ghosts.length + 1 });
      for (const [dx, dy] of [[140, 40], [-130, -60]]) game.ghosts.push({ x: cx + dx, y: cy + dy, r: 22, speed: 0, hp: 100, maxHp: 100, size: 40, _idx: 40 + dx });
      balonBombaPatlat({ x: cx, y: cy, s: 5 });
      __adim(ms / 1000); render();
    }, ms);
    await q.screenshot({ path: path.join(PNG, `bal2-patlama-${String(ms).padStart(3, '0')}.png`) });
  }
  // b) balonun bombalama anı: balon + düşen bombalar + patlayanlar
  await q.evaluate(() => {
    const P = __sahne({ facing: -Math.PI / 2 }); window.__tn = 1e6;
    for (let i = 0; i < 16; i++) __gh(P.x - 120 + (i % 4) * 85 + (Math.floor(i / 4) % 2) * 20, P.y - 280 + Math.floor(i / 4) * 95, { hp: 60, maxHp: 60, size: 40, _idx: 100 + i });
    balonKullan();
    const B = balonDurum(); let n = 0;
    while (balonAktifMi() && n++ < 3000 && B.bomba.filter((m) => m.durum === 2).length < 4) __adim(1 / 60);
    __adim(0.45); render();
  });
  await q.screenshot({ path: path.join(PNG, 'bal2-balon-bombalama.png') });
  await q.evaluate(() => { __adim(1.1); render(); });
  await q.screenshot({ path: path.join(PNG, 'bal2-balon-bombalama2.png') });
  await q.context().close();

  sina('11) sayfa hatası yok', () => assert.deepEqual(hatalar, []));
} finally {
  await b.close(); sunucu.close();
}
console.log(sonuclar.join('\n'));
process.exit(sonuclar.some((s) => s.startsWith('✗')) ? 1 : 0);
