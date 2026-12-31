// Hayalet Avcıları — ARC1: tank (arac.js, arac-3d.js): ~%25 bölüm olasılığı (tohumlu, boss ve ilk bölümde yok), yerleşim, binme/inme,
// vuruşun tanka gitmesi, dayanım azalması, %30/%15 eşikleri, infilak (içerideyken 1 kalp, dışarıdayken hasar yok), yarıçaptaki hayaletler,
// boss ×0,5, lav/su/duvar engeli, GLB (ARC2: ≤600 KB, ≤25.000 üçgen, düğümler, ayrıntı), ses dosyaları, az hareket, Math.random yok, i18n, sayfa hatası yok.
// Çalıştırma: node test/arc1.test.mjs   (Playwright + Chromium gerekir; WebGL için swiftshader)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const WWW = path.join(KOK, 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4', '.glb': 'model/gltf-binary' };
const sonuclar = [];
let basarisiz = 0;
function sina(ad, fn) {
  try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { basarisiz++; sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); }
}
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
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
  await p.waitForFunction(() => typeof startGame === 'function' && !!GORSEL_LISTESI && typeof aracKur === 'function');
  await p.waitForFunction(() => window.Arac3D && window.Arac3D.modelHazir, null, { timeout: 15000 }).catch(() => {});
  await p.evaluate(() => {
    window.requestAnimationFrame = () => 0; // döngü elle sürülür: deterministik
    window.__sahne = (ek = {}) => {
      save.playerName = save.playerName || 'Deniz';
      startGame(); game.paused = false; game.running = true; game.spawnTimer = 1e9; game.bot = null; game.bossSpawnTimer = 1e9;
      game.walls = []; game.waters = []; game.spikes = []; game.lavas = [];
      game.ghosts = []; game.pickups = []; game.projectiles = []; game.enemyProjectiles = []; game.effects = []; game.particles = [];
      const P = game.player; P.dead = false; P.invuln = 0; P.hp = ek.hp ?? 5; P.maxHp = 5; game.pet = null;
      P.x = game.worldW / 2; P.y = game.worldH / 2;
      game.camera.x = P.x - game.W / 2; game.camera.y = P.y - game.H / 2;
      window.__t = performance.now();
      return P;
    };
    window.__gh = (x, y, ek = {}) => { const g = Object.assign({ x, y, r: 22, speed: 0, hp: 5, maxHp: 5, size: 40 }, ek); game.ghosts.push(g); return g; };
    window.__ilerle = (sn, fn, dt = 1 / 60) => { const n = Math.round(sn / dt); for (let i = 0; i < n; i++) { window.__t += dt * 1000; update(dt, window.__t); if (fn) fn(i); } };
    // tankı oyuncunun yanına koyar ve oyuncuyu bindirir
    window.__bin = () => { const T = aracKur(true); game.player.x = T.x + 30; game.player.y = T.y + 10; return aracBin(); };
  });
  return p;
}

try {
  const p = await sayfa();

  // ---------------- 1) olasılık ve kurallar ----------------
  const olas = await p.evaluate(() => {
    let var_ = 0, toplam = 0, ilk = 0, boss = 0, tutarsiz = 0;
    for (let tohum = 1; tohum <= 3000; tohum++) for (let sv = 2; sv <= 11; sv++) {
      toplam++; if (aracKarar(tohum * 7919, sv, false)) var_++;
      if (aracKarar(tohum, sv, true)) boss++;
      if (aracKarar(tohum * 7919, sv, false) !== aracKarar(tohum * 7919, sv, false)) tutarsiz++;
    }
    for (let tohum = 1; tohum <= 3000; tohum++) if (aracKarar(tohum, 1, false)) ilk++;
    return { oran: var_ / toplam, ilk, boss, tutarsiz, toplam };
  });
  sina('1) olasılık ~%25 (30 000 örnek)', () => assert.ok(olas.oran > 0.235 && olas.oran < 0.265, `oran ${olas.oran}`));
  sina('1) ilk bölümde ve boss bölümünde hiç çıkmaz; aynı tohum aynı karar', () => { assert.equal(olas.ilk, 0); assert.equal(olas.boss, 0); assert.equal(olas.tutarsiz, 0); });
  const gercek = await p.evaluate(() => {
    __sahne(); game.level = 6; let say = 0, ilk = 0;
    for (let s = 1; s <= 400; s++) { game.aracTohum = s * 104729; game.aracSonSeviye = 0; game.level = 6; if (aracKur()) say++; }
    for (let s = 1; s <= 80; s++) { game.aracTohum = s; game.aracSonSeviye = 0; game.level = 1; if (aracKur()) ilk++; }
    online.mode = 'host'; game.aracTohum = 1; const cevrimici = aracKur(true); online.mode = null;
    return { oran: say / 400, ilk, cevrimici: cevrimici === null };
  });
  sina('1) aracKur gerçek akışta ~%25; seviye 1 → yok; çevrimiçi → yok', () => { assert.ok(gercek.oran > 0.19 && gercek.oran < 0.31, `oran ${gercek.oran}`); assert.equal(gercek.ilk, 0); assert.ok(gercek.cevrimici); });

  // ---------------- 2) yerleşim ----------------
  const yer = await p.evaluate(() => {
    __sahne(); const P = game.player; const hatali = []; let sayi = 0;
    // oyuncunun çevresine lav, su ve duvar serpiştir: tank hiçbirinin üstüne konmamalı
    game.lavas = [{ x: P.x + 100, y: P.y - 60, w: 120, h: 100 }];
    game.waters = [{ x: P.x - 260, y: P.y - 100, w: 160, h: 220 }];
    game.walls = [{ x: P.x - 40, y: P.y + 120, w: 160, h: 60 }];
    for (let s = 1; s <= 250; s++) {
      game.level = 6; game.aracTohum = s * 7727; game.aracSonSeviye = 0;
      const T = aracKur(true);
      if (!T) { hatali.push('yok'); continue; }
      sayi++;
      const d = Math.hypot(T.x - P.x, T.y - P.y);
      if (!aracYuruyebilir(T.x, T.y, ARAC.R)) hatali.push('yürünemez');
      if (collidesLavas(T.x, T.y, ARAC.R) || collidesWaters(T.x, T.y, ARAC.R) || collidesWalls(T.x, T.y, ARAC.R)) hatali.push('engel');
      if (d < ARAC.R + P.r + 60) hatali.push('değiyor ' + d);
      if (d > 320) hatali.push('uzak ' + d);
    }
    return { sayi, hatali: hatali.slice(0, 5) };
  });
  sina('2) 250 tohumda tank yürünebilir yerde, oyuncuya değmeden ve yakında', () => { assert.equal(yer.sayi, 250); assert.deepEqual(yer.hatali, []); });

  // ---------------- 3) binme / inme ----------------
  const bin = await p.evaluate(() => {
    const P = __sahne(); const menzil = P.range, yar = P.r;
    const T = aracKur(true); P.x = T.x + 400; P.y = T.y;               // uzak: binemez
    const uzak = aracBin();
    P.x = T.x + 30; P.y = T.y + 10; const yakin = aracYakin();
    const bindi = aracBin();
    const icerde = { ici: game._aracIci, range: P.range, x: Math.round(P.x - T.x), durum: T.durum, hudBin: document.getElementById('arac-bin') ? null : 'yok' };
    __ilerle(0.2);
    const hud = { gor: getComputedStyle(document.getElementById('arac-bin')).display, ates: getComputedStyle(document.getElementById('arac-ates')).display, govde: document.body.classList.contains('arac-icinde'), bar: getComputedStyle(document.getElementById('weapon-bar')).display };
    const indi = aracIn();
    const d = Math.hypot(P.x - T.x, P.y - T.y);
    return { uzak, yakin, bindi, icerde, hud, indi, ici: game._aracIci, range: P.range, menzil, r: P.r, yar, d, durum: T.durum, invuln: P.invuln, ruyaDeger: aracYuruyebilir(P.x, P.y, 14) };
  });
  sina('3) uzaktan binilmez; yakından binilir; içerideyken silah çubuğu gizli, İn ve Ateş düğmeleri görünür', () => {
    assert.equal(bin.uzak, false); assert.equal(bin.yakin, true); assert.equal(bin.bindi, true);
    assert.equal(bin.icerde.ici, true); assert.equal(bin.icerde.range, 0); assert.equal(bin.icerde.x, 0); assert.equal(bin.icerde.durum, 'surus');
    assert.equal(bin.hud.gor, 'flex'); assert.equal(bin.hud.ates, 'flex'); assert.equal(bin.hud.govde, true); assert.equal(bin.hud.bar, 'none');
  });
  sina('3) inince oyuncu tankın yanında yürünebilir yerde, silah menzili ve yarıçap geri gelir', () => {
    assert.equal(bin.indi, true); assert.equal(bin.ici, false); assert.equal(bin.range, bin.menzil); assert.equal(bin.r, bin.yar);
    assert.ok(bin.d > ARAC_R_MIN() && bin.d < 90, `uzaklık ${bin.d}`); assert.equal(bin.durum, 'park'); assert.equal(bin.ruyaDeger, true); assert.ok(bin.invuln > 0);
  });
  function ARAC_R_MIN() { return 40; }

  // ---------------- 4) vuruş tanka gider ----------------
  const vurus = await p.evaluate(() => {
    const P = __sahne(); __bin(); const T = aracTank;
    const hp0 = P.hp, th0 = T.hp;
    damagePlayer();
    const bir = { oyuncu: P.hp, tank: T.hp };
    damagePlayer();                                    // aynı vuruş dizisi: tek sayılır
    const iki = { oyuncu: P.hp, tank: T.hp };
    __ilerle(ARAC.VURUS_BEKLEME + 0.1); T.hp = Math.max(T.hp, 90);
    const th1 = T.hp; damagePlayer();
    return { hp0, th0, bir, iki, th1, uc: T.hp, oyuncu: P.hp };
  });
  sina('4) hayalet vuruşu önce tanka gider, oyuncu kalbi azalmaz; art arda temas tek sayılır', () => {
    assert.equal(vurus.bir.oyuncu, vurus.hp0); assert.equal(vurus.bir.tank, vurus.th0 - 22); assert.equal(vurus.iki.tank, vurus.bir.tank);
    assert.equal(vurus.uc, vurus.th1 - 22); assert.equal(vurus.oyuncu, vurus.hp0);
  });
  const dis = await p.evaluate(() => { const P = __sahne(); const T = aracKur(true); const hp0 = P.hp; damagePlayer(); return { hp0, hp: P.hp, th: T.hp }; });
  sina('4) tankın dışındayken vuruş normal: oyuncu kalbi azalır, tank dokunulmaz', () => { assert.equal(dis.hp, dis.hp0 - 1); assert.equal(dis.th, 100); });

  // ---------------- 5) dayanım azalması ----------------
  // KURAL DEĞİŞİKLİĞİ (kullanıcı): içinde olmak dayanımı azaltmaz; yalnız isabet düşürür; ateş eşiğinin altında (yanarken) tank kendiliğinden tükenir
  const azal = await p.evaluate(() => {
    __sahne(); __bin(); const T = aracTank; const h0 = T.hp; game.inputDir = { x: 1, y: 0 }; __ilerle(60); game.inputDir = { x: 0, y: 0 }; const altmis = T.hp; const sev = T.seviye;
    __sahne(); const T3 = aracKur(true); __ilerle(15); const park = T3.hp;
    // isabet: VURUS kadar düşer
    const P = __sahne(); __bin(); const T4 = aracTank; P.invuln = 0; const v0 = T4.hp; aracHasarYut(); const v1 = T4.hp;
    // ateş eşiğinin altı (%14): YANMA_SURE civarında kendiliğinden patlar (bindi, içinde)
    __sahne(); __bin(); const T5 = aracTank; T5.hp = T5.maxHp * (ARAC.ATES_ESIK - 0.01); let patlama = -1; __ilerle(ARAC.YANMA_SURE + 3, (i) => { if (patlama < 0 && T5.durum === 'patliyor') patlama = (i + 1) / 60; });
    // dışarı inmiş (bindi) ve yanan tank da tükenir
    __sahne(); __bin(); const T6 = aracTank; aracIn(); T6.hp = T6.maxHp * ARAC.ATES_ESIK * 0.5; let patlama2 = -1; __ilerle(ARAC.YANMA_SURE + 3, (i) => { if (patlama2 < 0 && T6.durum === 'patliyor') patlama2 = (i + 1) / 60; });
    // duman ile ateş eşiği arasında (%20) kendiliğinden tükenmez
    __sahne(); __bin(); const T7 = aracTank; T7.hp = T7.maxHp * 0.2; __ilerle(40); const dumanda = T7.hp, dumanDurum = T7.durum;
    return { h0, altmis, sev, park, v0, v1, vurus: ARAC.VURUS, patlama, patlama2, dumanda, dumanDurum, maxHp: T7.maxHp, yanma: ARAC.YANMA_SURE, ates: ARAC.ATES_ESIK };
  });
  sina('5) içinde 60 sn isabetsiz dolaşan tankın dayanımı değişmez; parktaki de değişmez', () => { assert.equal(azal.altmis, azal.h0); assert.equal(azal.sev, 0); assert.equal(azal.park, 100); });
  sina('5) isabet alınca dayanım VURUS kadar düşer', () => { assert.ok(Math.abs((azal.v0 - azal.v1) - azal.vurus) < 0.01, `düşüş ${azal.v0 - azal.v1}`); });
  sina('5) ateş eşiğinin altındaki (yanan) tank YANMA_SURE civarında kendiliğinden patlar (içinde ve dışarıda)', () => {
    const beklenen = (azal.ates - 0.01) / azal.ates * azal.yanma;
    assert.ok(azal.patlama > beklenen - 1 && azal.patlama < beklenen + 1, `içinde patlama ${azal.patlama} (beklenen ~${beklenen.toFixed(1)})`);
    assert.ok(azal.patlama2 > 0 && azal.patlama2 < azal.yanma / 2 + 1, `dışarıda patlama ${azal.patlama2}`);
  });
  sina('5) duman ve ateş eşikleri arasındaki tank kendiliğinden tükenmez', () => { assert.equal(azal.dumanda, azal.maxHp * 0.2); assert.notEqual(azal.dumanDurum, 'patliyor'); });

  // ---------------- 6) hasar eşikleri ----------------
  const esik = await p.evaluate(() => {
    const o = {}; let alarm = 0;
    const ata = audio.aracAlarm; audio.aracAlarm = () => { alarm++; return true; };
    for (const [ad, hp] of [['saglam', 40], ['dumanda', 25], ['atesli', 10]]) {
      __sahne(); __bin(); const T = aracTank; T.hp = hp; T.dumanT = 0; alarm = 0; __ilerle(1.6);
      o[ad] = { sev: T.seviye, alev: 0, duman: aracFx.duman.filter((d) => d.koyu).length, alarm, hp: Math.round(T.hp) };
    }
    audio.aracAlarm = ata;
    o.fn = [aracHasarSeviyesi(0.31), aracHasarSeviyesi(0.29), aracHasarSeviyesi(0.16), aracHasarSeviyesi(0.14)];
    // ateş aşamasında gövde kırmızı yanıp söner ve alev dilleri çizilir: çizim hatasız çalışır
    __sahne(); __bin(); aracTank.hp = 9; __ilerle(0.5); render();
    return o;
  });
  sina('6) %30 üstü sağlam; <%30 koyu duman; <%15 ateş seviyesi + alarm', () => {
    assert.equal(esik.saglam.sev, 0); assert.equal(esik.saglam.duman, 0); assert.equal(esik.saglam.alarm, 0);
    assert.equal(esik.dumanda.sev, 1); assert.ok(esik.dumanda.duman > 3); assert.equal(esik.dumanda.alarm, 0);
    assert.equal(esik.atesli.sev, 2); assert.ok(esik.atesli.duman > 8); assert.ok(esik.atesli.alarm >= 1);
    assert.deepEqual(esik.fn, [0, 1, 1, 2]);
  });

  // ---------------- 7) infilak ----------------
  const inf = await p.evaluate(() => {
    const P = __sahne(); const T0 = __bin(); const T = aracTank; const px = T.x, py = T.y; P.invuln = 0;
    const hp0 = P.hp; T.hp = 0.1; __ilerle(0.1);
    const o = { durum: T.durum, hp: P.hp, hp0, ici: game._aracIci, x: Math.round(P.x - px), y: Math.round(P.y - py), invuln: P.invuln, top: aracFx.ates.some((e) => e.tur === 'top'), sok: aracFx.sok.length, yanik: aracFx.yanik.length, parca: aracFx.parca.length, taret: !!aracFx.taret, range: P.range };
    __ilerle(0.6); o.duman = aracFx.duman.length; o.kiv = aracFx.kivilcim.length;
    render();
    __ilerle(8); o.bitti = aracTank === null; o.yanikSonra = aracFx.yanik.length; o.dumanSonra = aracFx.duman.length;
    return o;
  });
  sina('7) HP 0 → infilak: ateş topu, şok halkası, yanık leke, enkaz ve taret fırlar', () => {
    assert.equal(inf.durum, 'patliyor'); assert.ok(inf.top); assert.ok(inf.sok >= 1); assert.ok(inf.yanik >= 1); assert.ok(inf.parca >= 5); assert.equal(inf.taret, true);
    assert.ok(inf.duman > 5 && inf.kiv > 5, `duman ${inf.duman} kıvılcım ${inf.kiv}`);
  });
  sina('7) içindeyken infilak: tam 1 kalp eksilir, oyuncu tankın yerinde belirir, kısa dokunulmazlık', () => {
    assert.equal(inf.hp, inf.hp0 - 1); assert.equal(inf.ici, false); assert.equal(inf.x, 0); assert.equal(inf.y, 0); assert.ok(inf.invuln > 1); assert.equal(inf.range, 165);
  });
  sina('7) infilak sonrası tank kalkar; yanık leke ve duman bir süre kalır, sonra söner', () => { assert.equal(inf.bitti, true); assert.ok(inf.yanikSonra >= 1); });
  const infDis = await p.evaluate(() => {
    const P = __sahne(); const T = aracKur(true); const hp0 = P.hp; P.x = T.x + 70; P.y = T.y + 20; P.invuln = 0;
    T.bindi = true; T.hp = 0.1; T.durum = 'surus'; T.icinde = false; aracPatlat(); __ilerle(0.5);
    return { hp0, hp: P.hp };
  });
  sina('7) dışarıdaki ve yakındaki oyuncu infilaktan hasar almaz (kural: yalnız içindeki kalp kaybeder)', () => assert.equal(infDis.hp, infDis.hp0));
  const kalkan = await p.evaluate(() => {
    const P = __sahne(); __bin(); P.invuln = 5; const hp0 = P.hp; aracTank.hp = 0.1; __ilerle(0.2);
    return { hp0, hp: P.hp };
  });
  sina('7) oyuncu dokunulmazken infilak kalp götürmez (mevcut dokunulmazlık kuralı)', () => assert.equal(kalkan.hp, kalkan.hp0));

  // ---------------- 8) hayaletler ve boss ----------------
  const alan = await p.evaluate(() => {
    __sahne(); game.player.range = 0; /* oyuncunun kendi otomatik atışı ölçümü bozmasın */ const T = aracKur(true);
    const yak = __gh(T.x + 90, T.y, { hp: 200, maxHp: 200 }), uzak = __gh(T.x + 520, T.y, { hp: 200, maxHp: 200 });
    const boss = __gh(T.x - 90, T.y, { hp: 200, maxHp: 200, isBoss: true });
    aracPatlat(); __ilerle(0.1);
    return { yak: 200 - yak.hp, uzak: 200 - uzak.hp, boss: 200 - boss.hp, carpan: ARAC_BOSS_CARPAN };
  });
  sina('8) infilak yarıçapındaki hayalet büyük hasar alır, uzaktaki almaz; boss aynı mesafede ×0,5', () => {
    assert.ok(alan.yak > 8, `yakın ${alan.yak}`); assert.equal(alan.uzak, 0);
    assert.ok(Math.abs(alan.boss - alan.yak * alan.carpan) < 0.01, `boss ${alan.boss} yakın ${alan.yak}`);
    assert.equal(alan.carpan, 0.5);
  });
  const top = await p.evaluate(() => {
    const P = __sahne(); __bin(); const T = aracTank; T.govdeA = 0; T.taretA = 0;
    const g = __gh(T.x + 230, T.y, { hp: 500, maxHp: 500 }), bs = __gh(T.x + 230, T.y + 300, { hp: 500, maxHp: 500, isBoss: true });
    aracAtesIstek = true; __ilerle(1.2);                                   // otomatik ateş + ateş düğmesi
    const normal = 500 - g.hp;
    // aynı atışı boss'a yap: kabuğu doğrudan patlat
    const kb = { x: bs.x, y: bs.y }; aracKabukPatla(kb, bs); const bossHasar = 500 - bs.hp;
    const g2 = __gh(T.x + 700, T.y + 700, { hp: 500, maxHp: 500 }); aracKabukPatla({ x: g2.x, y: g2.y }, g2); const tam = 500 - g2.hp;
    return { normal, bossHasar, tam, hp: P.hp, mermi: aracFx.kabuk.length };
  });
  sina('8) tank topu hayalete hasar verir; boss\'a aynı atış ×0,5 (ARAC_BOSS_CARPAN)', () => {
    assert.ok(top.normal > 0, `top hasarı ${top.normal}`); assert.ok(top.tam >= 7);
    assert.ok(Math.abs(top.bossHasar - top.tam * 0.5) < 0.01, `boss ${top.bossHasar} tam ${top.tam}`);
  });
  const atis = await p.evaluate(() => {
    __sahne(); __bin(); const T = aracTank; const g = __gh(T.x + 200, T.y, { hp: 500, maxHp: 500 });
    T.topT = 0; aracAtesIstek = true; const bir = aracAtes(); const hemen = aracAtes(); __ilerle(0.3); const t1 = T.topT;
    const hp1 = g.hp;
    return { bir, hemen, t1, kabuk: aracFx.kabuk.length, namlu: aracFx.ates.filter((e) => e.tur === 'namlu').length, hp1 };
  });
  sina('8) top yavaş: bir atış, bekleme süresince ikincisi reddedilir', () => { assert.equal(atis.bir, true); assert.equal(atis.hemen, false); assert.ok(atis.t1 > 0.4); });

  // ---------------- 9) sürüş, engeller ----------------
  const surus = await p.evaluate(() => {
    const P = __sahne(); __bin(); const T = aracTank; T.x = P.x = game.worldW / 2; T.y = P.y = game.worldH / 2; T.govdeA = 0;
    const x0 = T.x; game.inputDir = { x: 1, y: 0 }; __ilerle(2); const ileri = T.x - x0; const hiz1 = T.hiz;
    // ağır dönüş: hemen yukarı iste, birkaç kare sonra gövde hâlâ dönüyor
    game.inputDir = { x: 0, y: -1 }; __ilerle(0.2); const a1 = T.govdeA; __ilerle(0.2); const a2 = T.govdeA;
    game.inputDir = { x: 0, y: 0 }; __ilerle(2.5); const dur = T.hiz;
    // taret hayalete döner, gövde yönünden bağımsız
    T.govdeA = 0; const g = __gh(T.x, T.y - 150, { hp: 999, maxHp: 999 }); T.topT = 99; __ilerle(0.5);
    return { ileri, hiz1, a1, a2, dur, taret: T.taretA, govde: T.govdeA, izler: aracFx.iz.length, oyuncuX: Math.abs(P.x - T.x) };
  });
  sina('9) tank gövde yönünde yavaş ilerler (≤112 px/sn), ağır döner, durunca durur; oyuncu tankla birlikte', () => {
    assert.ok(surus.ileri > 80 && surus.ileri < 2 * ARAC_HIZ(), `ileri ${surus.ileri}`); assert.ok(surus.hiz1 <= ARAC_HIZ() + 1);
    assert.ok(surus.a1 > -1.5 && surus.a1 < 0, `a1 ${surus.a1}`); assert.ok(surus.a2 < surus.a1); assert.ok(surus.dur < 2); assert.ok(surus.oyuncuX < 1);
  });
  function ARAC_HIZ() { return 112; }
  sina('9) taret en yakın hayalete döner (gövdeden bağımsız); palet izi bırakılır', () => { assert.ok(Math.abs(Math.atan2(Math.sin(surus.taret + Math.PI / 2), Math.cos(surus.taret + Math.PI / 2))) < 0.15, `taret ${surus.taret}`); assert.ok(surus.izler >= 5); });
  const engel = await p.evaluate(() => {
    const P = __sahne(); __bin(); const T = aracTank; const cx = game.worldW / 2, cy = game.worldH / 2; T.x = P.x = cx; T.y = P.y = cy; T.govdeA = 0; T.hiz = 0;
    game.lavas = [{ x: cx + 140, y: cy - 150, w: 200, h: 300 }]; game.inputDir = { x: 1, y: 0 }; __ilerle(5);
    const lav = { x: T.x - cx, giriyor: collidesLavas(T.x, T.y, ARAC.R) };
    T.x = P.x = cx; T.y = P.y = cy; T.govdeA = 0; T.hiz = 0; game.lavas = [];
    game.waters = [{ x: cx + 140, y: cy - 150, w: 200, h: 300 }]; game.kopruler = []; game._kopruSular = game.waters; __ilerle(5); // köprüsüz göl (KPR3: köprülü gölden tank geçer)
    const su = { x: T.x - cx, giriyor: collidesWaters(T.x, T.y, ARAC.R) };
    T.x = P.x = cx; T.y = P.y = cy; T.govdeA = 0; T.hiz = 0; game.waters = [];
    game.walls = [{ x: cx + 140, y: cy - 150, w: 200, h: 300 }]; __ilerle(5);
    const duvar = { x: T.x - cx, giriyor: collidesWalls(T.x, T.y, ARAC.R) };
    return { lav, su, duvar, hp: player_hp() };
    function player_hp() { return game.player.hp; }
  });
  sina('9) tank lava, suya ve duvara giremez (yaklaşıp durur)', () => {
    for (const k of ['lav', 'su', 'duvar']) { assert.equal(engel[k].giriyor, false, k); assert.ok(engel[k].x > 40 && engel[k].x < 140, `${k} x ${engel[k].x}`); }
    assert.equal(engel.hp, 5);
  });
  // KPR3: tank köprüden geçer (göl ip köprüsü): merkez güverte şeridine sıkışır, korkuluktan/yandan geçmez
  const kopru = await p.evaluate(() => {
    const P = __sahne(); __bin(); const T = aracTank; const cx = game.worldW / 2, cy = game.worldH / 2;
    game.waters = [{ x: cx - 150, y: cy - 110, w: 300, h: 220 }]; kopruleriKur(); if (game.kopruAcik) game.kopruAcik = game.kopruAcik.map(() => true); // yolculuk kapıları açık: yalnız göl köprüsü sınanır
    const k = game.kopruler[0]; if (!k) return { yok: true };
    const eksen = (s, e) => (k.yatay ? { x: s, y: k.c + e } : { x: k.c + e, y: s });
    const en = (t) => (k.yatay ? t.y : t.x) - k.c, boy = (t) => (k.yatay ? t.x : t.y);
    const dir = (i) => (k.yatay ? { x: i, y: 0 } : { x: 0, y: i });
    const koy = (s, e, a) => { const q = eksen(s, e); T.x = P.x = q.x; T.y = P.y = q.y; T.govdeA = a; T.hiz = 0; };
    const ac = (i) => (k.yatay ? (i > 0 ? 0 : Math.PI) : (i > 0 ? Math.PI / 2 : -Math.PI / 2));
    const r = { yatay: k.yatay, serbest: KOPRU.serbest };
    const gec = (i, e0) => {
      koy(i > 0 ? k.a - 50 : k.b + 50, e0, ac(i)); game.inputDir = dir(i);
      let enBuyuk = 0, suUstunde = false;
      __ilerle(14, () => { enBuyuk = Math.max(enBuyuk, Math.abs(en(T))); if (collidesWaters(T.x, T.y, 1)) suUstunde = true; });
      game.inputDir = { x: 0, y: 0 };
      return { bitti: i > 0 ? boy(T) > k.b + 20 : boy(T) < k.a - 20, enBuyuk: +enBuyuk.toFixed(1), suUstunde, dusus: !!game.player.dusus };
    };
    r.ileri = gec(1, 6); r.geri = gec(-1, -9);
    // ortada dur: oyuncu tankın içindeyken sallanıp suya düşmez (KOPRU.dusme sn'den uzun beklenir)
    koy((k.a + k.b) / 2, 0, ac(1)); game.player.invuln = 1e9; __ilerle(KOPRU.dusme + 1.5);
    r.durunca = { dusus: !!game.player.dusus, durma: game._kopruDurma, hala: Math.abs(boy(T) - (k.a + k.b) / 2) < 1 };
    // yana bas: korkuluktan/yandan geçilmez (merkez şeritte kalır, suya binmez)
    koy((k.a + k.b) / 2, 0, k.yatay ? Math.PI / 2 : 0); game.inputDir = k.yatay ? { x: 0, y: 1 } : { x: 1, y: 0 }; __ilerle(6);
    r.yan = { en: +en(T).toFixed(1) }; game.inputDir = k.yatay ? { x: 0, y: -1 } : { x: -1, y: 0 }; __ilerle(12); r.yan.en2 = +en(T).toFixed(1);
    game.inputDir = { x: 0, y: 0 };
    // doğrudan: şeridin yanı (korkuluk dışı, su üstü) yasak; şerit içi serbest; kıyıda su yasak
    const orta = (k.a + k.b) / 2;
    r.dogrudan = { serit: aracYuruyebilir(eksen(orta, 0).x, eksen(orta, 0).y, ARAC.R), yan: aracYuruyebilir(eksen(orta, KOPRU.serbest + 12).x, eksen(orta, KOPRU.serbest + 12).y, ARAC.R),
      yanEksi: aracYuruyebilir(eksen(orta, -(KOPRU.serbest + 12)).x, eksen(orta, -(KOPRU.serbest + 12)).y, ARAC.R) };
    return r;
  });
  sina('9) KPR3 tank göl köprüsünden iki yönde geçer (şeritte kalır, suya düşmez, üstünde durunca da düşmez)', () => {
    if (kopru.yok) throw new Error('köprü kurulamadı');
    for (const y of ['ileri', 'geri']) { assert.equal(kopru[y].bitti, true, `${y} ${JSON.stringify(kopru[y])}`); assert.ok(kopru[y].enBuyuk <= kopru.serbest + 1, `${y} ${kopru[y].enBuyuk}`); assert.equal(kopru[y].suUstunde, true, `${y} su üstünden geçmeli`); assert.equal(kopru[y].dusus, false); }
    assert.equal(kopru.durunca.dusus, false); assert.equal(kopru.durunca.durma, 0); assert.equal(kopru.durunca.hala, true);
  });
  sina('9) KPR3 tank köprü korkuluğundan geçemez, yandan suya düşmez', () => {
    assert.ok(Math.abs(kopru.yan.en) <= kopru.serbest + 1, JSON.stringify(kopru.yan)); assert.ok(Math.abs(kopru.yan.en2) <= kopru.serbest + 1, JSON.stringify(kopru.yan));
    assert.equal(kopru.dogrudan.serit, true); assert.equal(kopru.dogrudan.yan, false); assert.equal(kopru.dogrudan.yanEksi, false);
  });
  // KPR3b: köprü ağzı hunisi: şeritten kaymış, hafif açılı ve yalnız ileri girdiyle yaklaşan tank köprüyü geçer; dik yaklaşan geçmez
  const huni = await p.evaluate(() => {
    const P = __sahne(); __bin(); const T = aracTank; const cx = game.worldW / 2, cy = game.worldH / 2;
    game.waters = [{ x: cx - 150, y: cy - 110, w: 300, h: 220 }]; kopruleriKur(); if (game.kopruAcik) game.kopruAcik = game.kopruAcik.map(() => true); // yolculuk kapıları açık: yalnız göl köprüsü sınanır
    const k = game.kopruler[0]; if (!k) return { yok: true };
    const eksen = (s, e) => (k.yatay ? { x: s, y: k.c + e } : { x: k.c + e, y: s });
    const en = (t) => (k.yatay ? t.y : t.x) - k.c, boy = (t) => (k.yatay ? t.x : t.y);
    const dir = (i, e) => (k.yatay ? { x: i, y: e } : { x: e, y: i });
    const baslangic = (i, s, e, aci) => { const q = eksen(s, e); T.x = P.x = q.x; T.y = P.y = q.y; T.hiz = 0; T.govdeA = (k.yatay ? (i > 0 ? 0 : Math.PI) : (i > 0 ? Math.PI / 2 : -Math.PI / 2)) + aci; };
    const sonuc = [];
    for (const i of [1, -1]) for (const e of [-38, -30, 30, 38]) for (const aci of [-0.25, 0, 0.25]) {
      baslangic(i, i > 0 ? k.a - 75 : k.b + 75, e, aci); game.inputDir = dir(i, 0); let suyaGirdi = false;
      __ilerle(16, () => { if (collidesWaters(T.x, T.y, ARAC.R) && !koprudeMi(T.x, T.y, ARAC.R)) suyaGirdi = true; });
      sonuc.push({ i, e, aci, fin: [Math.round(boy(T)-k.a), Math.round(en(T)), Math.round(T.hiz)], bk: k.b-k.a, gecti: i > 0 ? boy(T) > k.b + 20 : boy(T) < k.a - 20, suyaGirdi });
    }
    // dik yaklaşım: ağız hizasında kıyıdan şeride dik (yalnız yan girdi) gider; köprü boyunca ilerlememeli
    baslangic(1, k.a - 20, 70, 0); T.govdeA = k.yatay ? -Math.PI / 2 : Math.PI; game.inputDir = k.yatay ? { x: 0, y: -1 } : { x: -1, y: 0 };
    const b0 = boy(T); __ilerle(6);
    const dik = { ilerleme: +(boy(T) - b0).toFixed(1), suyaGirdi: collidesWaters(T.x, T.y, ARAC.R) && !koprudeMi(T.x, T.y, ARAC.R) };
    game.inputDir = { x: 0, y: 0 };
    return { sonuc, dik };
  });
  sina('9) KPR3 huni: şeritten 30-38 px kaymış, ±15° açılı, yalnız ileri girdili tank köprüyü iki yönde geçer', () => {
    if (huni.yok) throw new Error('köprü kurulamadı');
    const kotu = huni.sonuc.filter((r) => !r.gecti || r.suyaGirdi); assert.equal(kotu.length, 0, `geçemeyen ${kotu.length}/${huni.sonuc.length}: ${JSON.stringify(kotu.slice(0, 3))}`);
  });
  sina('9) KPR3 huni: köprü eksenine dik (yandan) giden tankta huni yok: köprüye girmez, suya binmez', () => { assert.ok(Math.abs(huni.dik.ilerleme) < 12, JSON.stringify(huni.dik)); assert.equal(huni.dik.suyaGirdi, false); });
  // KPR3: geçit köprüsü (yolculuk nehri): kilitli kapı tankı da durdurur, açılınca geçer; yan kuleler/korkuluk geçilmez
  const gecit = await p.evaluate(() => {
    save.playerName = save.playerName || 'Deniz'; startGame(); game.paused = false; game.running = true; game.spawnTimer = 1e9; game.bot = null; game.bossSpawnTimer = 1e9;
    const k = (game.kopruler || []).find((x) => x.su && x.su.gecit);
    if (!k) return { yok: true };
    game.ghosts = []; game.pickups = []; game.projectiles = []; game.enemyProjectiles = []; game.effects = []; game.particles = []; game.pet = null;
    const P = game.player; P.dead = false; P.invuln = 1e9; P.hp = 5; P.maxHp = 5;
    const T = aracKur(true); if (!T) return { yok: 'tank' };
    P.x = T.x + 30; P.y = T.y + 10; if (!aracBin()) return { yok: 'bin' };
    const eksen = (s, e) => (k.yatay ? { x: s, y: k.c + e } : { x: k.c + e, y: s });
    const boy = (t) => (k.yatay ? t.x : t.y), en = (t) => (k.yatay ? t.y : t.x) - k.c;
    const koy = (s, e) => { const q = eksen(s, e); T.x = P.x = q.x; T.y = P.y = q.y; T.govdeA = k.yatay ? 0 : Math.PI / 2; T.hiz = 0; };
    const dir = k.yatay ? { x: 1, y: 0 } : { x: 0, y: 1 };
    const r = { yatay: k.yatay, sira: k.sira, a: k.a, b: k.b };
    game.kopruAcik = new Array(game._yolculukDuzen.zones.length).fill(false);
    koy(k.a - 70, 5); game.inputDir = dir; __ilerle(8);
    r.kapaliDurdu = boy(T) < k.a + 5; r.kapaliBoy = Math.round(boy(T) - k.a);
    game.kopruAcik[k.sira] = true;
    let enBuyuk = 0; __ilerle(14, () => { enBuyuk = Math.max(enBuyuk, Math.abs(en(T))); });
    r.acikGecti = boy(T) > k.b + 20; r.enBuyuk = +enBuyuk.toFixed(1); r.yariCap = Math.round(yolculukKopruYurumeYari(ARAC.R)); r.suda = collidesWaters(T.x, T.y, 1);
    game.inputDir = { x: 0, y: 0 };
    const orta = (k.a + k.b) / 2, yari = yolculukKopruYurumeYari(ARAC.R);
    r.dogrudan = { serit: aracYuruyebilir(eksen(orta, 0).x, eksen(orta, 0).y, ARAC.R), yan: aracYuruyebilir(eksen(orta, yari + 14).x, eksen(orta, yari + 14).y, ARAC.R) };
    return r;
  });
  if (process.env.KPR3_AYRINTI) console.log(JSON.stringify(gecit), JSON.stringify(kopru));
  sina('9) KPR3 kilitli köprü kapısı tankı durdurur; açılınca geçer; korkuluk dışı kapalı', () => {
    if (gecit.yok) return; // bu haritada nehir geçidi/tank yoksa denenecek köprü de yok
    assert.equal(gecit.kapaliDurdu, true, JSON.stringify(gecit)); assert.equal(gecit.acikGecti, true, JSON.stringify(gecit));
    assert.ok(gecit.enBuyuk <= gecit.yariCap + 1, JSON.stringify(gecit)); assert.equal(gecit.dogrudan.serit, true); assert.equal(gecit.dogrudan.yan, false);
  });

  // ---------------- 10) çizim ve durumlar ----------------
  const cizim = await p.evaluate(() => {
    const hata = [];
    try {
      __sahne(); __bin(); __gh(aracTank.x + 200, aracTank.y, { hp: 500, maxHp: 500 });
      for (const hp of [100, 25, 9]) { aracTank.hp = hp; __ilerle(0.4); render(); }
      aracPatlat(); for (let i = 0; i < 90; i++) { __ilerle(1 / 30, null, 1 / 60); render(); }
    } catch (e) { hata.push(e.message); }
    return { hata, model: !!(window.Arac3D && window.Arac3D.modelHazir) };
  });
  sina('10) tüm evrelerde çizim hatasız (sağlam, duman, ateş, infilak)', () => assert.deepEqual(cizim.hata, []));
  sina('10) 3D model yüklendi (WebGL var)', () => assert.equal(cizim.model, true));

  await p.context().close();

  // ---------------- 11) az hareket ----------------
  const pa = await sayfa(844, 390, true);
  const az = await pa.evaluate(() => {
    __sahne(); __bin(); const T = aracTank; T.hp = 0.1; __ilerle(0.1);
    const sarsinti = aeSarsintiOfset(performance.now());
    const o = { sars: Math.abs(sarsinti.x) + Math.abs(sarsinti.y), parca: aracFx.parca.length, taret: !!aracFx.taret, ates: aracFx.ates.some((e) => e.tur === 'top'), kiv: aracFx.kivilcim.length };
    __ilerle(1.4); o.dumanSutun = aracFx.duman.filter((d) => d.vy < -40).length; render();
    return o;
  });
  sina('11) az hareket: sarsıntı yok, enkaz ve duman sütunu yok; sade ateş topu yine var', () => {
    assert.equal(az.sars, 0); assert.equal(az.parca, 0); assert.equal(az.taret, false); assert.equal(az.ates, true); assert.ok(az.kiv <= 10); assert.equal(az.dumanSutun, 0);
  });
  await pa.context().close();
  const pn = await sayfa();
  const sars = await pn.evaluate(() => {
    __sahne(); __bin(); aracTank.hp = 0.1; __ilerle(0.1);
    let en = 0; for (let k = 0; k < 20; k++) { const s = aeSarsintiOfset(performance.now() + k * 7); en = Math.max(en, Math.abs(s.x) + Math.abs(s.y)); }
    return en;
  });
  sina('11) normal kipte infilak güçlü sarsıntı verir', () => assert.ok(sars > 2, `sarsıntı ${sars}`));
  await pn.context().close();

  // ---------------- 12) HUD: 390×844 TR ve 340 AR ----------------
  for (const [en, boy, dil] of [[390, 844, 'tr'], [340, 700, 'ar']]) {
    const ph = await sayfa(en, boy, false, dil);
    const h = await ph.evaluate(() => {
      __sahne(); const T = aracKur(true); game.player.x = T.x + 30; game.player.y = T.y; __ilerle(0.1);
      const gor = (id) => { const e = document.getElementById(id); const r = e.getBoundingClientRect(); return { d: getComputedStyle(e).display, x: r.left, y: r.top, w: r.width, h: r.height, t: e.textContent }; };
      const park = gor('arac-bin');
      aracBin(); __ilerle(0.2);
      return { park, bin: gor('arac-bin'), ates: gor('arac-ates'), tasma: document.documentElement.scrollWidth - innerWidth, W: innerWidth, H: innerHeight };
    });
    sina(`12) ${dil.toUpperCase()} ${en} px: Bin/İn/Ateş düğmeleri ekranda, ≥44 px, taşma yok, metin çevrili`, () => {
      for (const k of ['park', 'bin', 'ates']) { const e = h[k]; assert.equal(e.d, 'flex', k); assert.ok(e.w >= 44 && e.h >= 44, `${k} boyut ${e.w}`); assert.ok(e.x >= 0 && e.x + e.w <= h.W && e.y >= 0 && e.y + e.h <= h.H, `${k} dışarıda`); }
      assert.ok(h.tasma <= 0);
      if (dil === 'tr') { assert.equal(h.park.t, 'Bin'); assert.equal(h.bin.t, 'İn'); assert.equal(h.ates.t, 'Ateş'); }
      else { assert.equal(h.park.t, 'اركب'); assert.equal(h.bin.t, 'انزل'); assert.equal(h.ates.t, 'أطلق'); }
    });
    await ph.context().close();
  }

  // ---------------- 13) dosyalar ----------------
  const glb = fs.readFileSync(path.join(WWW, 'model', 'arac-tank.glb'));
  sina('13) arac-tank.glb ≤ 600 KB ve gerekli düğümler var', () => {
    assert.ok(glb.length <= 600 * 1024, `boyut ${glb.length}`);
    const jsonUz = glb.readUInt32LE(12); const j = JSON.parse(glb.slice(20, 20 + jsonUz).toString('utf8'));
    const adlar = j.nodes.map((n) => n.name);
    for (const a of ['tank', 'taret', 'namlu_ucu', 'egzoz', 'tekerlek_s0', 'tekerlek_d4', 'palet_s_f0', 'palet_s_f2', 'palet_d_f1']) assert.ok(adlar.includes(a), `düğüm ${a}`);
  });
  sina('13) ARC4 (TR01 tasarımı): tank ayrıntılı ama hafif (çizilen ≤ 25.000 üçgen, 5\'er tekerlek: avara + 3 yol + çekici, kontur ve namlu ucu yerinde)', () => {
    const jsonUz = glb.readUInt32LE(12); const j = JSON.parse(glb.slice(20, 20 + jsonUz).toString('utf8'));
    const ucgen = (mi) => j.meshes[mi].primitives.reduce((t, p) => t + j.accessors[p.indices].count / 3, 0);
    const cizilen = j.nodes.filter((n) => n.mesh !== undefined).reduce((t, n) => t + ucgen(n.mesh), 0);
    assert.ok(cizilen >= 12000 && cizilen <= 25000, `üçgen ${cizilen}`);
    const adlar = j.nodes.map((n) => n.name);
    for (const ek of ['s', 'd']) for (let i = 0; i < 5; i++) assert.ok(adlar.includes(`tekerlek_${ek}${i}`), `tekerlek_${ek}${i}`);
    assert.ok(adlar.some((a) => a.startsWith('kontur_govde')) && adlar.some((a) => a.startsWith('kontur_taret')), 'kontur');
    assert.ok(j.materials.some((m) => m.name === 'kontur'), 'kontur malzemesi');
    // namlu ucu oyunun sabitiyle aynı yerde (arac-3d.js namluUzun 38,3): taret düğümüne göre +X 38,3
    const nu = j.nodes.find((n) => n.name === 'namlu_ucu');
    assert.ok(Math.abs(nu.translation[0] - 38.3) < 0.01, `namlu_ucu ${nu.translation}`);
  });
  const SESLER = { aracAtis: 10, aracVurus: 10, aracInfilak: 6, // SES6: çeşitli atış sesleri
    aracAlarm: 1, aracBin: 1, aracIn: 1, aracRolanti: 1, aracYuru: 1, aracPalet: 1, aracPaletB: 1 };
  sina('13) tank ses dosyaları (14 m4a; ARC3 palet döngüleri dahil) var, kayıtta ve SES_DOSYALARI\'nda tanımlı', () => {
    const kayit = JSON.parse(fs.readFileSync(path.join(KOK, 'araclar', 'sfx-oyun-kayit.json'), 'utf8'));
    const ses = fs.readFileSync(path.join(WWW, 'ses-sentez.js'), 'utf8');
    const bolum = ses.slice(ses.indexOf('const SES_DOSYALARI'), ses.indexOf('const DOSYA_SURUM'));
    for (const [ad, n] of Object.entries(SESLER)) {
      for (let i = 1; i <= n; i++) { const f = path.join(WWW, 'sfx', 'oyun', `${ad}-${i}.m4a`); assert.ok(fs.existsSync(f) && fs.statSync(f).size > 2000, `${ad}-${i}`); }
      assert.ok(kayit.sesler[ad] && kayit.sesler[ad].surum_sayisi === n, `kayıt ${ad}`);
      assert.ok(new RegExp(`${ad}: ${n}\\b`).test(bolum), `SES_DOSYALARI ${ad}`);
    }
  });
  sina('13) efekt sprite\'ları (17) www/gorsel altında ve görsel listesinde', () => {
    const liste = fs.readFileSync(path.join(WWW, 'gorsel', 'liste.js'), 'utf8');
    const adlar = [...Array.from({ length: 8 }, (_, i) => `arac-ates-${i + 1}`), 'arac-duman', 'arac-alev', 'arac-sok', 'arac-yanik', 'arac-parca-1', 'arac-parca-2', 'arac-parca-3', 'arac-palet', 'arac-namlu', 'arac-kivilcim'];
    for (const a of adlar) { assert.ok(fs.existsSync(path.join(WWW, 'gorsel', `${a}.webp`)), a); assert.ok(liste.includes(`"${a}"`), `liste ${a}`); }
  });

  // ---------------- 14) kaynak denetimi ----------------
  const temiz = (f) => fs.readFileSync(path.join(WWW, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
  sina('14) arac.js ve arac-3d.js kodunda Math.random yok', () => { assert.ok(!/Math\.random/.test(temiz('arac.js'))); assert.ok(!/Math\.random/.test(temiz('arac-3d.js'))); });
  sina('14) arac.js\'teki bütün t("…") anahtarları 5 dilde tanımlı', () => {
    const anahtarlar = [...fs.readFileSync(path.join(WWW, 'arac.js'), 'utf8').matchAll(/\bt\("([^"]+)"\)/g)].map((m) => m[1]);
    assert.ok(anahtarlar.length >= 4);
    for (const d of ['en', 'es', 'zh', 'hi', 'ar']) { const s = fs.readFileSync(path.join(WWW, 'i18n', `${d}.js`), 'utf8'); for (const a of anahtarlar) assert.ok(s.includes(`"${a}":`), `${d}: ${a}`); }
  });
  sina('14) index.html arac.js ve arac-3d.js\'i yüklüyor', () => { const h = fs.readFileSync(path.join(WWW, 'index.html'), 'utf8'); assert.ok(h.includes('<script src="arac.js">')); assert.ok(h.includes('src="arac-3d.js"')); });
  sina('14) game.js kancaları küçük ve silah/balon/köprü bölgelerine dokunmuyor (yalnız ARC1 satırları)', () => {
    const ark = fs.readFileSync(path.join(WWW, 'game.js'), 'utf8').split('\n').filter((s) => /ARC1|aracKur|aracGuncelle|aracHasarYut|aracZeminCiz|aracCiz|aracUstCiz|_aracIci/.test(s));
    assert.ok(ark.length >= 8 && ark.length <= 14, `kanca sayısı ${ark.length}`);
  });
} finally {
  await b.close(); sunucu.close();
}
sina('15) sayfa hatası yok', () => assert.deepEqual(hatalar, []));
console.log(sonuclar.join('\n'));
console.log(basarisiz ? `\n${basarisiz} BAŞARISIZ` : `\nHEPSİ GEÇTİ (${sonuclar.length})`);
process.exit(basarisiz ? 1 : 0);
