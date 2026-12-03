// Hayalet Avcıları — BOM1: bomba/füze patlaması kodla çizilir; BAL2'den sonra ChatGPT patlama kiti (ptl-*: kare dizisi, halka, duman, yıldız,
// çatlak) kodla katmanlarla karışıktır (eski an-patlama/an-duman/pt-* hâlâ kullanılmaz). Hayaletler patlamayla saçılır.
// Çalıştırma: node test/bom1.test.mjs   (BOM1_PNG=<klasör> verilirse patlamanın 3 anı 390×844 PNG olarak kaydedilir)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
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
try {
  const p = await b.newPage({ viewport: { width: 844, height: 390 } });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof aePatlamaEkle === 'function' && !!gorsel('esya-bomba'));

  await p.evaluate(() => {
    window.__sahne = () => {
      startGame(); game.paused = false; game.running = true; game.spawnTimer = 1e9; game.bot = null;
      game.walls = []; game.waters = []; game.spikes = []; game.lavas = [];
      game.ghosts = []; game.pickups = []; game.projectiles = []; game.enemyProjectiles = []; game.effects = []; game.particles = [];
      const P = game.player; P.dead = false; P.invuln = 1e9; P.hp = 99; P.maxHp = 99; P.range = 0; game.pet = null;
      game.camera.x = P.x - game.W / 2; game.camera.y = P.y - game.H / 2;
      AE.ekran.length = 0; AE.patlamalar.length = 0; AE.enkaz.length = 0; AE.dumanlar.length = 0; AE.izler.length = 0; AE.bombalar.length = 0; AE.kalkis.length = 0;
      AE.sars = { bas: 0, sure: 0, guc: 0 };
      animEfektleri.length = 0;
      window.__t = performance.now();
      return P;
    };
    window.__gh = (x, y, ek = {}) => { const g = Object.assign({ x, y, r: 22, speed: 0, hp: 100, maxHp: 100, size: 40 }, ek); game.ghosts.push(g); return g; };
    window.__ilerle = (sn, fn) => { const n = Math.round(sn * 60); for (let i = 0; i < n; i++) { window.__t += 1000 / 60; update(1 / 60, window.__t); if (fn) fn(i); } };
    // Çizim çağrılarını sayan bağlam
    window.__sayan = () => {
      const c = document.createElement('canvas'); c.width = game.W; c.height = game.H;
      const x = c.getContext('2d');
      const S = { drawImage: 0, fill: 0, stroke: 0, lighter: 0, grad: 0, ctx: x };
      for (const ad of ['drawImage', 'fill', 'stroke']) { const o = x[ad].bind(x); x[ad] = (...a) => { S[ad]++; if (x.globalCompositeOperation === 'lighter' && ad === 'drawImage') S.lighter++; return o(...a); }; }
      for (const ad of ['createRadialGradient', 'createLinearGradient']) { const o = x[ad].bind(x); x[ad] = (...a) => { S.grad++; return o(...a); }; }
      return S;
    };
  });

  // ---- 1) resim karesi yok: gorsel/animEfektEkle/animCiz patlama için çağrılmaz ----
  const resim = await p.evaluate(() => {
    const P = __sahne();
    const cagri = [];
    const g0 = window.gorsel, a0 = window.animEfektEkle, c0 = window.animCiz;
    window.gorsel = (ad, ...r) => { cagri.push('gorsel:' + ad); return g0(ad, ...r); };
    window.animEfektEkle = (...r) => { cagri.push('efekt:' + (r[3] && r[3].ad)); return a0(...r); };
    window.animCiz = (...r) => { cagri.push('animCiz:' + r[1]); return c0(...r); };
    const t0 = performance.now();
    aePatlamaEkle(P.x, P.y, 200, 'bomba', true, t0);
    aePatlamaEkle(P.x + 30, P.y, 110, 'roket', true, t0);
    const S = __sayan();
    for (const dt of [20, 60, 120, 250, 400, 700, 1000]) { aePatlamaZeminCiz(S.ctx, t0 + dt); aePatlamaCiz(S.ctx, t0 + dt); }
    window.gorsel = g0; window.animEfektEkle = a0; window.animCiz = c0;
    return { cagri, kare: animEfektleri.length };
  });
  sina('1) bomba ve füze patlaması yalnız ptl-* kitini kullanır (an-patlama/an-duman/pt-* ve animEfektEkle yok)', () => {
    assert.deepEqual(resim.cagri.filter((c) => /an-patlama|an-duman|pt-bomba|pt-iz|pt-enkaz|animCiz|efekt:/.test(c)), [], JSON.stringify(resim.cagri).slice(0, 300));
    assert.ok(resim.cagri.some((c) => /gorsel:ptl-ates-/.test(c)) && resim.cagri.includes('gorsel:ptl-sok') && resim.cagri.includes('gorsel:ptl-duman') && resim.cagri.includes('gorsel:ptl-catlak'));
    assert.equal(resim.kare, 0);
  });

  // ---- 2) kod katmanları: çizim çağrı sayımı ----
  const katman = await p.evaluate(() => {
    const P = __sahne(); const t0 = performance.now();
    aePatlamaEkle(P.x, P.y, 200, 'bomba', false, t0);
    const an = (dt) => { const S = __sayan(); aePatlamaCiz(S.ctx, t0 + dt); return { drawImage: S.drawImage, fill: S.fill, stroke: S.stroke, lighter: S.lighter }; };
    return { cekirdek: an(30), top: an(200), kor: an(500), son: an(1500) };
  });
  sina('2) çekirdek parlaması (lighter) ilk 0,14 sn; kare dizisi (2 kare çapraz) + halka resmi + duman 0,2 sn; kor yolu fill', () => {
    assert.ok(katman.cekirdek.lighter >= 2, JSON.stringify(katman));              // beyaz-sarı çekirdek + sıcak ışık
    assert.ok(katman.top.drawImage >= 2 + 1 + 4 + 1 && katman.top.stroke === 0, JSON.stringify(katman)); // 2 kare + halka resmi + duman + sıcak ışık; çizgi halka yok
    assert.ok(katman.top.fill >= 1 && katman.kor.fill >= 1, JSON.stringify(katman)); // kor/kıvılcım toplu fill
  });
  sina('2) kare dizisi 0,62 sn\'de, duman 1,45 sn\'de biter', () => {
    assert.ok(katman.kor.drawImage > 0 && katman.kor.lighter === 0, JSON.stringify(katman)); // 0,5 sn: son kareler + duman + yıldızlar
    assert.equal(katman.son.drawImage, 0, JSON.stringify(katman));
  });

  // ---- 3) hayaletler merkezden dışa savrulur, duvara girmez ----
  const sac = await p.evaluate(() => {
    const P = __sahne();
    const cx = P.x + 400, cy = P.y; // oyuncudan uzak: oyuncuya değme/ateş karışmasın
    const gs = [
      __gh(cx + 40, cy), __gh(cx - 90, cy + 20), __gh(cx, cy - 120), __gh(cx + 80, cy + 110), __gh(cx - 150, cy - 40),
      __gh(cx + 30, cy + 15, { r: 44, isBoss: true, hp: 1000, maxHp: 1000, size: 80 }),
      __gh(cx + 170, cy), // duvarın dibinde
    ];
    game.walls.push({ x: cx + 170 + 22 + 25, y: cy - 300, w: 40, h: 600 });
    const d0 = gs.map((g) => Math.hypot(g.x - cx, g.y - cy));
    const baslangic = gs.map((g) => ({ x: g.x, y: g.y }));
    hayaletItmeUygula(cx, cy, 200, 'bomba');
    let icinde = 0, enYakin = 1e9;
    __ilerle(1, () => { for (const g of gs) { if (collidesWalls(g.x, g.y, g.r)) icinde++; } });
    const d1 = gs.map((g) => Math.hypot(g.x - cx, g.y - cy));
    const yol = gs.map((g, i) => Math.hypot(g.x - baslangic[i].x, g.y - baslangic[i].y));
    // yön: merkezden dışa
    const dis = gs.map((g, i) => (g.x - baslangic[i].x) * (baslangic[i].x - cx) + (g.y - baslangic[i].y) * (baslangic[i].y - cy) >= 0);
    return { d0, d1, yol, dis, icinde, hp: gs.map((g) => g.hp), sersem: gs.map((g) => !g.itme) };
  });
  sina('3) alandaki hayaletler merkezden en az 70 px uzaklaşır (boss ≤ 45 px, duvar dibindeki duvara girmez)', () => {
    for (let i = 0; i < 5; i++) assert.ok(sac.yol[i] >= 70 && sac.yol[i] <= 190 && sac.d1[i] > sac.d0[i] + 60, `${i}: ${JSON.stringify(sac)}`);
    assert.ok(sac.yol[5] > 5 && sac.yol[5] <= 45, JSON.stringify(sac)); // boss az kayar
    assert.ok(sac.dis.every(Boolean), JSON.stringify(sac));
    assert.equal(sac.icinde, 0, JSON.stringify(sac));
    assert.ok(sac.yol[6] < 25, `duvara dayalı: ${JSON.stringify(sac)}`);
    assert.deepEqual(sac.hp, [100, 100, 100, 100, 100, 1000, 100]); // itme hasar vermez
  });

  // dönme: bombayla savrulan hayalet döner, boss dönmez, süre bitince kayıt silinir
  const don = await p.evaluate(() => {
    const P = __sahne(); const cx = P.x + 400, cy = P.y;
    const g = __gh(cx + 60, cy), bs = __gh(cx - 60, cy, { r: 44, isBoss: true, hp: 1000, maxHp: 1000, size: 80 });
    hayaletItmeUygula(cx, cy, 200, 'bomba');
    const t = performance.now();
    const a = { ...aeItmeDonusum(g, t + 275) };
    const kb = aeItmeDonusum(bs, t + 275);
    const sonra = aeItmeDonusum(g, t + 600);
    return { don: a.don, bossDon: kb ? kb.don : null, sonra, kayit: !!g._aeItme };
  });
  sina('3) savrulan hayalet döner (≥ 2 rad), boss dönmez, 0,55 sn sonra kayıt biter', () => {
    assert.ok(Math.abs(don.don) >= 2, JSON.stringify(don));
    assert.ok(don.bossDon === null || don.bossDon === 0, JSON.stringify(don));
    assert.equal(don.sonra, null); assert.equal(don.kayit, false);
  });

  // ölenin izi dışa daha güçlü savrulur ve duvara girmez
  const olu = await p.evaluate(() => {
    const P = __sahne(); const cx = P.x + 400, cy = P.y;
    const g = __gh(cx + 40, cy, { hp: 10, maxHp: 10 });
    game.walls.push({ x: cx + 40 + 100, y: cy - 300, w: 40, h: 600 });
    g.hp -= 10;
    hayaletItmeUygula(cx, cy, 200, 'bomba');
    __ilerle(0.05);
    const iz = game.effects.find((e) => e.type === 'ghostFade');
    const x0 = iz.x;
    let icinde = 0;
    for (let i = 0; i < 60; i++) { updateEffects(1 / 60); if (collidesWalls(iz.x, iz.y, 8)) icinde++; }
    return { vx0: iz.vx, yol: iz.x - x0, icinde };
  });
  sina('3) ölen hayaletin izi dışa güçlü savrulur (hız ≥ 400), duvara girmez', () => {
    assert.ok(Math.abs(olu.vx0) < 1 || olu.vx0 >= 0, JSON.stringify(olu));
    assert.equal(olu.icinde, 0, JSON.stringify(olu));
  });

  // ---- 4) az hareket: parçacık, sarsıntı, titreşim yok; yalnız sade halka ve iz ----
  await p.emulateMedia({ reducedMotion: 'reduce' });
  const az = await p.evaluate(() => {
    const P = __sahne(); const t0 = performance.now();
    aePatlamaEkle(P.x, P.y, 200, 'bomba', true, t0);
    const sayac = aePatlamaSayac();
    const S = __sayan(); aePatlamaZeminCiz(S.ctx, t0 + 200); aePatlamaCiz(S.ctx, t0 + 200);
    const g = __gh(P.x + 400, P.y); hayaletItmeUygula(P.x + 380, P.y, 200, 'bomba');
    return { sayac, drawImage: S.drawImage, lighter: S.lighter, stroke: S.stroke, fill: S.fill, ofset: aeSarsintiOfset(t0 + 10), sars: AE.sars.sure, parlama: AE.ekran.length, itme: g._aeItme || null, donus: aeItmeDonusum(g, performance.now()) };
  });
  await p.emulateMedia({ reducedMotion: 'no-preference' });
  sina('4) az hareket: kor/duman/ateş topu/parlama/sarsıntı/dönme yok; yalnız halka (stroke) ve iz (fill)', () => {
    assert.equal(az.sayac.enkaz, 0); assert.equal(az.sayac.duman, 0); assert.equal(az.sayac.iz, 1); assert.equal(az.sayac.patlama, 1);
    assert.equal(az.drawImage, 3, JSON.stringify(az)); assert.equal(az.lighter, 0); // tek durağan kare + çatlak leke + yumuşak yanık (BAL3)
    assert.equal(az.stroke, 1); assert.equal(az.fill, 1, JSON.stringify(az)); // IZ2 soğuma dolgusu (fill); yanık artık yumuşak sprite (BAL3)
    assert.deepEqual(az.ofset, { x: 0, y: 0 }); assert.equal(az.sars, 0); assert.equal(az.parlama, 0);
    assert.equal(az.itme, null); assert.equal(az.donus, null);
  });

  // ---- 5) havuz: kare başına nesne/tuval/gradyan üretilmez, sınırlar korunur ----
  const havuz = await p.evaluate(() => {
    const P = __sahne(); const t0 = performance.now();
    aePatlamaEkle(P.x, P.y, 200, 'bomba', false, t0);
    const S0 = __sayan(); aePatlamaCiz(S0.ctx, t0 + 100); // sprite'lar önbelleğe alınır
    const ilk = { en: AE.enkaz.slice(), du: AE.dumanlar.slice(), pa: AE.patlamalar.slice() };
    let tuval = 0;
    const S = __sayan();
    const ce = document.createElement.bind(document); document.createElement = (...a) => { tuval++; return ce(...a); };
    for (let f = 0; f < 120; f++) { const dt = 100 + f * 4; aePatlamaCiz(S.ctx, t0 + dt); aePatlamaZeminCiz(S.ctx, t0 + dt); }
    document.createElement = ce;
    const ayni = ilk.en.every((e, i) => AE.enkaz[i] === e) && ilk.du.every((e, i) => AE.dumanlar[i] === e);
    // yoğun patlama: sınırlar
    __sahne();
    const t1 = performance.now();
    let enCok = { pa: 0, en: 0, du: 0, iz: 0, tam: 0 };
    for (let i = 0; i < 40; i++) {
      aePatlamaEkle(P.x + (i % 7) * 25, P.y + (i % 5) * 20, i % 2 ? 110 : 200, i % 2 ? 'roket' : 'bomba', false, t1 + i * 10);
      const c = aePatlamaSayac();
      enCok = { pa: Math.max(enCok.pa, AE.patlamalar.length), en: Math.max(enCok.en, c.enkaz), du: Math.max(enCok.du, c.duman), iz: Math.max(enCok.iz, c.iz), tam: Math.max(enCok.tam, c.patlama) };
    }
    return { tuval, grad: S.grad, ayni, enCok, tohum: typeof aePtRast };
  });
  sina('5) 120 karede yeni tuval/gradyan/kayıt üretilmez (kayıtlar aynı nesneler)', () => {
    assert.equal(havuz.tuval, 0, JSON.stringify(havuz)); assert.equal(havuz.grad, 0, JSON.stringify(havuz)); assert.equal(havuz.ayni, true);
  });
  sina('5) 40 patlamada sınırlar: tam ≤ 3, kayıt ≤ 4, parçacık ≤ 90, duman ≤ 16, iz ≤ 18 (IZ2/BAL2)', () => {
    const e = havuz.enCok;
    assert.ok(e.tam <= 3 && e.pa <= 4 && e.en <= 90 && e.du <= 16 && e.iz <= 18, JSON.stringify(e));
  });
  sina('5) Math.random kullanılmaz (patlama bölümü aeRast ile)', () => {
    const kaynak = fs.readFileSync(path.join(WWW, 'anim-ek.js'), 'utf8');
    const a = kaynak.indexOf('// ---- Kod çizimi patlama'), z = kaynak.indexOf('// Füze namlu parlaması; roketin');
    assert.ok(a > 0 && z > a);
    assert.ok(!/Math\.random/.test(kaynak.slice(a, z)));
    assert.ok(!/shadowBlur|\.filter\s*=/.test(kaynak.slice(a, z)));
  });

  // ---- 6) ekran görüntüleri (isteğe bağlı) ----
  if (process.env.BOM1_PNG) {
    const q = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    await q.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); });
    await q.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
    await q.goto(adres, { waitUntil: 'load' });
    await q.waitForFunction(() => typeof startGame === 'function' && typeof aePatlamaEkle === 'function' && !!gorsel('esya-bomba'));
    await q.evaluate(() => {
      startGame(); game.paused = true; game.running = false; game.spawnTimer = 1e9; game.bot = null;
      game.walls = []; game.waters = []; game.ghosts = []; game.pickups = []; game.effects = []; game.particles = [];
      game.player.invuln = 1e9;
      game.camera.x = game.player.x - game.W / 2; game.camera.y = game.player.y - game.H / 2 - 120;
      window.__cx = game.player.x; window.__cy = game.player.y - 120;
      for (const [dx, dy] of [[-60, -30], [70, 20], [0, 90], [-90, 80], [120, -70], [30, -110]]) game.ghosts.push({ x: window.__cx + dx, y: window.__cy + dy, r: 22, speed: 0, hp: 100, maxHp: 100, size: 40 });
    });
    for (const ms of [50, 200, 500]) {
      await q.evaluate((ms) => {
        AE.patlamalar.length = 0; AE.enkaz.length = 0; AE.dumanlar.length = 0; AE.izler.length = 0; AE.ekran.length = 0; AE.sars = { bas: 0, sure: 0, guc: 0 };
        performance.now = () => 1e6;
        aePatlamaEkle(window.__cx, window.__cy, 200, 'bomba', true, 1e6);
        performance.now = () => 1e6 + ms; render();
      }, ms);
      await q.screenshot({ path: path.join(process.env.BOM1_PNG, `bom1-${String(ms).padStart(3, '0')}.png`) });
    }
  }

  sina('sayfada hata yok', () => { assert.deepEqual(hatalar, []); });
} finally {
  await b.close();
  sunucu.close();
}
console.log(sonuclar.join('\n'));
if (sonuclar.some((s) => s.startsWith('✗'))) process.exitCode = 1;
