// Hayalet Avcıları — BOM2: patlamada zemine göre savrulan resimli parçalar (pp-<tür>-<1..6>, patlama-parca.js) ve zırh saçılması.
// Çalıştırma: node test/bom2.test.mjs   (BOM2_PNG=<klasör> ile ekran görüntüleri 390×844)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const PNG = process.env.BOM2_PNG || '/tmp/claude-0/-home-user/814d5ae9-595f-526b-863f-b830bf5007a1/scratchpad/bom2';
fs.mkdirSync(PNG, { recursive: true });
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4' };
const sonuclar = [];
function sina(ad, fn) { try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); } }
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
const hatalar = [];

async function sayfa(en = 390, boy = 844, azHareket = false) {
  const ctx = await b.newContext({ viewport: { width: en, height: boy }, deviceScaleFactor: 1, hasTouch: true, reducedMotion: azHareket ? 'reduce' : 'no-preference' });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => hatalar.push(`${en}x${boy}: ${e.stack || e.message}`));
  await p.addInitScript(() => {
    localStorage.setItem('hayaletAvcilariDil', 'tr');
    localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof ppPatlat === 'function' && !!GORSEL_LISTESI && !!gorsel('ptl-ates-1') && ['cimen', 'tas', 'kum', 'kar', 'tahta', 'su', 'kul', 'orman'].every((t) => [1, 2, 3, 4, 5, 6].every((n) => !!gorsel(`pp-${t}-${n}`))));
  await p.evaluate(() => {
    window.requestAnimationFrame = () => 0; // döngü elle sürülür
    window.__tn = 1e6; performance.now = () => window.__tn;
    window.__adim = (sn) => { const n = Math.round(sn * 60); for (let i = 0; i < n; i++) { window.__tn += 1000 / 60; update(1 / 60, window.__tn); } };
    window.__sahne = (seviye = 1, tur = null) => {
      save.playerName = save.playerName || 'Deniz';
      startGame(); game.paused = false; game.running = true; game.spawnTimer = 1e9; game.bot = null; game.bossSpawnTimer = 1e9;
      game.dunyaTuru = false; game.level = seviye;
      if (tur) { game.dunyaTuru = true; game.level = ULKELER_SIRA(tur); }
      game.walls = []; game.waters = []; game.spikes = []; game.lavas = []; game.kopruler = []; game._kopruSular = game.waters;
      game.ghosts = []; game.pickups = []; game.projectiles = []; game.enemyProjectiles = []; game.effects = []; game.particles = [];
      const P = game.player; P.dead = false; P.invuln = 1e9; P.hp = 99; P.maxHp = 99; P.range = 0; game.pet = null;
      P.x = game.worldW / 2; P.y = game.worldH / 2;
      game.camera.x = P.x - game.W / 2; game.camera.y = P.y - game.H / 2;
      AE.ekran.length = 0; AE.patlamalar.length = 0; AE.enkaz.length = 0; AE.dumanlar.length = 0; AE.izler.length = 0; AE.bombalar.length = 0; AE.kalkis.length = 0; AE.poplar.length = 0; AE.sonPatlama.length = 0;
      AE.sars = { bas: 0, sure: 0, guc: 0 };
      PP.parca.length = 0; PP.halka.length = 0; ZE.parca.length = 0; ZE.kiv.length = 0;
      window.__tn += 100000;
      return P;
    };
    // Dünya Turu: ailenin ilk ülkesinin sırası
    window.ULKELER_SIRA = (aile) => { for (let i = 1; i <= ULKE_SAYISI; i++) if (ulkeSirada(i).aile === aile) return i; return 1; };
    window.__gh = (x, y, ek = {}) => { const g = Object.assign({ x, y, r: 22, speed: 0, hp: 5, maxHp: 5, size: 40 }, ek); game.ghosts.push(g); return g; };
    window.__sayan = () => {
      const c = document.createElement('canvas'); c.width = game.W; c.height = game.H;
      const x = c.getContext('2d');
      const S = { drawImage: 0, ctx: x, alfa: [] };
      const di = x.drawImage.bind(x);
      x.drawImage = (...a) => { S.drawImage++; S.alfa.push(x.globalAlpha); return di(...a); };
      return S;
    };
  });
  return p;
}

try {
  const p = await sayfa();

  // ---------------- 1) zemin türü eşlemesi ----------------
  const zt = await p.evaluate(() => {
    const o = {};
    for (let l = 1; l <= 6; l++) { const P = __sahne(l); o['tema' + l] = ppZeminTuru(P.x, P.y); }
    for (const a of ['K', 'KS', 'KP', 'SH', 'SV', 'GA', 'GDA', 'DA', 'KA', 'LA']) { const P = __sahne(1, a); o['aile' + a] = ppZeminTuru(P.x, P.y); }
    let P = __sahne(1); game.waters = [{ x: P.x - 60, y: P.y - 60, w: 120, h: 120 }]; game._kopruSular = game.waters; o.su = ppZeminTuru(P.x, P.y); o.suDisi = ppZeminTuru(P.x + 300, P.y);
    P = __sahne(5); game.waters = [{ x: P.x - 60, y: P.y - 60, w: 120, h: 120 }]; game._kopruSular = game.waters; o.volkanSu = ppZeminTuru(P.x, P.y);
    P = __sahne(2); game.lavas = [{ x: P.x - 40, y: P.y - 40, w: 80, h: 80 }]; o.lav = ppZeminTuru(P.x, P.y);
    P = __sahne(1); game.waters = [{ x: P.x - 60, y: P.y - 60, w: 120, h: 120 }]; game.kopruler = [{ yatay: true, a: P.x - 100, b: P.x + 100, c: P.y, su: {} }]; game._kopruSular = game.waters; o.kopru = ppZeminTuru(P.x, P.y);
    return o;
  });
  sina('1) klasik tema zemini: Mor Şato taş, Yeşil Orman çimen, Çöl kum, Buz kar, Volkan kül, Uzay taş', () => {
    assert.deepEqual([1, 2, 3, 4, 5, 6].map((i) => zt['tema' + i]), ['tas', 'cimen', 'kum', 'kar', 'kul', 'tas'], JSON.stringify(zt));
  });
  sina('1) Dünya Turu aileleri: K/GDA çimen, KS/DA taş, KP/SH/SV kum, GA/KA/LA orman', () => {
    assert.deepEqual(['K', 'GDA', 'KS', 'DA', 'KP', 'SH', 'SV', 'GA', 'KA', 'LA'].map((a) => zt['aile' + a]), ['cimen', 'cimen', 'tas', 'tas', 'kum', 'kum', 'kum', 'orman', 'orman', 'orman'], JSON.stringify(zt));
  });
  sina('1) su kutusu su, Volkan temasında lav (kül), lav kutusu kül, köprü ahşap; kutu dışı tema zemini', () => {
    assert.equal(zt.su, 'su'); assert.equal(zt.suDisi, 'tas'); assert.equal(zt.volkanSu, 'kul'); assert.equal(zt.lav, 'kul'); assert.equal(zt.kopru, 'tahta');
  });

  // ---------------- 2) doğru türün parçaları: 8 tür ----------------
  const dizi = await p.evaluate(() => {
    const kurulumlar = {
      cimen: () => __sahne(2), tas: () => __sahne(1), kum: () => __sahne(3), kar: () => __sahne(4), kul: () => __sahne(5),
      orman: () => __sahne(1, 'KA'),
      su: () => { const P = __sahne(1); game.waters = [{ x: P.x - 60, y: P.y - 60, w: 120, h: 120 }]; game._kopruSular = game.waters; return P; },
      tahta: () => { const P = __sahne(1); game.waters = [{ x: P.x - 60, y: P.y - 60, w: 120, h: 120 }]; game.kopruler = [{ yatay: true, a: P.x - 100, b: P.x + 100, c: P.y, su: {} }]; game._kopruSular = game.waters; return P; },
    };
    const o = {};
    for (const [tur, kur] of Object.entries(kurulumlar)) {
      const P = kur(); const t0 = performance.now();
      aePatlamaEkle(P.x, P.y, 200, 'bomba', true, t0);
      const hepsi = PP.parca.every((q) => q.tur === tur && q.im === gorsel(`pp-${tur}-${q.idx}`));
      const farkli = new Set(PP.parca.map((q) => q.idx)).size;
      o[tur] = { n: PP.parca.length, hepsi, farkli, son: PP.son, toprak: AE.enkaz.filter((e) => e.t === 3).length, halka: PP.halka.length };
    }
    return o;
  });
  for (const tur of ['cimen', 'tas', 'kum', 'kar', 'tahta', 'su', 'kul', 'orman']) {
    sina(`2) ${tur} zemininde patlama: 14 parça, hepsi pp-${tur}-n resmi, ≥ 5 farklı parça, kodlu toprak kırıntısı yok`, () => {
      const d = dizi[tur];
      assert.equal(d.n, 14, JSON.stringify(d)); assert.ok(d.hepsi && d.farkli >= 5 && d.son === tur && d.toprak === 0, JSON.stringify(d));
    });
  }
  sina('2) su zemininde sıçrama yayı/taç büyür ve halkalar yayılır (halka 2)', () => { assert.equal(dizi.su.halka, 2); assert.equal(dizi.cimen.halka, 0); });

  // ---------------- 3) uçuş: yay, dönme, sekme, solma, havuz boşalır ----------------
  const ucus = await p.evaluate(() => {
    const P = __sahne(2); const t0 = performance.now();
    aePatlamaEkle(P.x, P.y, 200, 'bomba', true, t0);
    const p0 = PP.parca.find((q) => !q.sabit);
    const iz = []; let sek = 0, zEn = 0, zIlk = null, ydurum = null, rot0 = p0.rot, rotDeg = 0, alfaSon = 1, havuz = [];
    const uz0 = Math.hypot(p0.x - P.x, p0.y - P.y);
    for (let ms = 16; ms <= 1700; ms += 16) {
      const S = __sayan(); ppCiz(S.ctx, t0 + ms);
      if (PP.parca.includes(p0)) { zEn = Math.max(zEn, p0.z); sek = Math.max(sek, p0.sek); if (Math.abs(p0.rot - rot0) > 1) rotDeg = 1; if (ms > 600) iz.push(p0.z); alfaSon = S.alfa[S.alfa.length - 1] ?? alfaSon; }
      if (ms % 400 === 0) havuz.push(PP.parca.length);
    }
    return { zEn, sek, rotDeg, uz: Math.hypot(p0.x - P.x, p0.y - P.y) - uz0, alfaSon, havuz, son: PP.parca.length, omur: p0.omur };
  });
  sina('3) parça yay çizer: yükselir (z > 60 px), dönerek uzaklaşır, yere değince seker, 0,8-1,4 sn ömürlü', () => {
    assert.ok(ucus.zEn > 60 && ucus.rotDeg === 1 && ucus.uz > 60, JSON.stringify(ucus)); assert.ok(ucus.sek >= 1, JSON.stringify(ucus)); assert.ok(ucus.omur >= 800 && ucus.omur <= 1400, JSON.stringify(ucus));
  });
  sina('3) parçalar solar ve 1,7 sn\'de havuz boşalır', () => { assert.ok(ucus.alfaSon < 1 || ucus.son === 0, JSON.stringify(ucus)); assert.equal(ucus.son, 0, JSON.stringify(ucus)); assert.ok(ucus.havuz[0] > 0 && ucus.havuz[ucus.havuz.length - 1] === 0, JSON.stringify(ucus.havuz)); });

  // ---------------- 4) resim yoksa kodlu yedek ----------------
  const yedek = await p.evaluate(() => {
    const P = __sahne(2); const sakla = {};
    for (let n = 1; n <= 6; n++) { sakla[n] = GORSEL['pp-cimen-' + n]; delete GORSEL['pp-cimen-' + n]; }
    aePatlamaEkle(P.x, P.y, 200, 'bomba', true, performance.now());
    const r = { parca: PP.parca.length, toprak: AE.enkaz.filter((e) => e.t === 3).length };
    for (let n = 1; n <= 6; n++) GORSEL['pp-cimen-' + n] = sakla[n];
    return r;
  });
  sina('4) parça resmi yüklenmediyse resimli parça yok, kodlu toprak kırıntısı (10) yedek olarak çalışır', () => { assert.equal(yedek.parca, 0, JSON.stringify(yedek)); assert.equal(yedek.toprak, 10, JSON.stringify(yedek)); });

  // ---------------- 5) zırh: patlamadan dışa, çift düşme yok ----------------
  const zirh = await p.evaluate(() => {
    const sonuc = {};
    // a) hasarla düşen parçalar (ölmez): hp 8 → 4, parça 4 → 2
    let P = __sahne(2); let cx = P.x, cy = P.y;
    const g = __gh(cx + 90, cy + 40, { hp: 8, maxHp: 8, _idx: 3 });
    const x = __sayan().ctx; zirhEfektCiz(x, performance.now()); // ilk görülüş: kayıt
    g.hp = 4; aePatlamaEkle(cx, cy, 200, 'bomba', true, performance.now());
    zirhEfektCiz(x, performance.now());
    sonuc.hasar = { n: ZE.parca.length, dis: ZE.parca.map((q) => q.vx * (g.x - cx) + (q.vy || 0) * (g.y - cy) > 0), pat: ZE.parca.map((q) => !!q.pat), hiz: ZE.parca.map((q) => Math.hypot(q.vx, q.vy || 0)) };
    // karşılaştırma: patlamasız hasarla düşen parça
    P = __sahne(2); const g2 = __gh(P.x + 90, P.y + 40, { hp: 8, maxHp: 8, _idx: 4 });
    zirhEfektCiz(x, performance.now()); g2.hp = 4; zirhEfektCiz(x, performance.now());
    sonuc.duz = { n: ZE.parca.length, pat: ZE.parca.map((q) => !!q.pat), hiz: ZE.parca.map((q) => Math.hypot(q.vx, q.vy || 0)), vz: ZE.parca.map((q) => q.vz) };
    // b) ölüm: gerçek yol (bombaPatlat hasarı, update killGhost → zirhOlum)
    P = __sahne(2); cx = P.x; cy = P.y;
    const o = __gh(cx - 80, cy - 30, { hp: 8, maxHp: 8, _idx: 5 });
    zirhEfektCiz(x, performance.now());
    bombaPatlat({ x1: cx, y1: cy, izle: false });
    window.__adim(1 / 60);
    zirhEfektCiz(x, performance.now());
    sonuc.olum = { olu: !game.ghosts.includes(o), n: ZE.parca.length, dis: ZE.parca.map((q) => q.vx * (o.x - cx) + (q.vy || 0) * (o.y - cy) > 0), pat: ZE.parca.map((q) => !!q.pat) };
    __adim(1);
    zirhEfektCiz(x, performance.now());
    sonuc.olumSon = ZE.parca.length;
    // c) çift düşme: ölümden önce hasarla 2 parça düştü, ölümde kalan 2: toplam 4 (hepsi bir kez)
    P = __sahne(2); cx = P.x; cy = P.y;
    const h = __gh(cx + 60, cy + 20, { hp: 8, maxHp: 8, _idx: 6 });
    zirhEfektCiz(x, performance.now()); h.hp = 4; aePatlamaEkle(cx, cy, 200, 'bomba', true, performance.now()); zirhEfektCiz(x, performance.now());
    const once = ZE.parca.length;
    h.hp = -2; window.__adim(1 / 60); zirhEfektCiz(x, performance.now());
    sonuc.cift = { once, sonra: ZE.parca.length };
    return sonuc;
  });
  sina('5) patlamayla hasar alan zırhlı hayaletin düşen parçaları merkezden dışa (hız vektörü dışa), patlama kaynaklı', () => {
    assert.equal(zirh.hasar.n, 2, JSON.stringify(zirh.hasar)); assert.ok(zirh.hasar.dis.every(Boolean) && zirh.hasar.pat.every(Boolean), JSON.stringify(zirh.hasar));
  });
  sina('5) patlama parçaları sıradan düşüşten daha güçlü fırlar (hız ≥ 230 px/sn, ≥ 2 kat)', () => {
    const en = Math.min(...zirh.hasar.hiz), duz = Math.max(...zirh.duz.hiz);
    assert.ok(en >= 230 && en > duz * 2 && zirh.duz.pat.every((v) => !v), JSON.stringify([zirh.hasar.hiz, zirh.duz.hiz]));
  });
  sina('5) patlamada ölen zırhlı hayaletin kalan parçaları da merkezden dışa savrulur', () => {
    assert.ok(zirh.olum.olu && zirh.olum.n === 4, JSON.stringify(zirh.olum)); assert.ok(zirh.olum.dis.every(Boolean) && zirh.olum.pat.every(Boolean), JSON.stringify(zirh.olum));
    assert.equal(zirh.olumSon, 0, 'parçalar 1 sn sonra solmuş olmalı');
  });
  sina('5) çift düşme yok: 2 parça hasarla + 2 parça ölümde = toplam 4', () => { assert.equal(zirh.cift.once, 2); assert.equal(zirh.cift.sonra, 4, JSON.stringify(zirh.cift)); });

  // ---------------- 6) bütçe: 14 eşzamanlı patlama ----------------
  const butce = await p.evaluate(() => {
    const P = __sahne(2); const t0 = performance.now(); let tamEn = 0, parcaEn = 0, imgEn = 0, ilkAra = 0;
    for (let i = 0; i < 14; i++) {
      aePatlamaEkle(P.x - 130 + (i % 5) * 65, P.y - 100 + Math.floor(i / 5) * 90, 170, 'balon', true, t0 + i * 20);
      if (i === 2) ilkAra = PP.parca.length;
    }
    const ilk = PP.parca.length;
    const olc = () => {
      const t = [];
      for (let d = 0; d < 3; d++) {
        let top = 0;
        for (let ms = 300; ms < 420; ms++) {
          const S = __sayan(); const a = performance.now(); aePatlamaZeminCiz(S.ctx, t0 + ms); aePatlamaCiz(S.ctx, t0 + ms); top += performance.now() - a;
          tamEn = Math.max(tamEn, aePatlamaSayac().patlama); parcaEn = Math.max(parcaEn, PP.parca.length); const S2 = __sayan(); ppCiz(S2.ctx, t0 + ms); imgEn = Math.max(imgEn, S2.drawImage);
        }
        t.push(top / 120);
      }
      return Math.min(...t);
    };
    // gerçek saat (performance.now sahte); ölçüm için Date kullanılır
    const bos = (() => { const sakla = PP.parca.slice(); PP.parca.length = 0; PP.halka.length = 0; const S = __sayan(); const a = Date.now(); for (let i = 0; i < 400; i++) ppCiz(S.ctx, t0 + 300); const r = (Date.now() - a) / 400; PP.parca.push(...sakla); return r; })();
    const a = Date.now(); const S = __sayan(); for (let i = 0; i < 60; i++) { ppCiz(S.ctx, t0 + 300); } const ort = (Date.now() - a) / 60;
    olc();
    return { ilk, ilkAra, tamEn, parcaEn, imgEn, bos, ortPp: ort, ucuncu: ilkAra };
  });
  sina('6) 14 eşzamanlı patlama: tam katmanlı ≤ 3, resimli parça ≤ 60 (havuz sınırı), 3 patlamadan sonra azalır', () => {
    assert.ok(butce.tamEn <= 3 && butce.parcaEn <= 60 && butce.ilk <= 60, JSON.stringify(butce));
    assert.ok(butce.ilkAra >= 24 && butce.ilkAra <= 14 + 10 + 8 + 2, JSON.stringify(butce)); // 14 (f=1) + 10 (f=.75) + 8 (f=.55) = 32
  });
  sina('6) kare başına parça drawImage ≤ 60 (havuz sınırı) ve parça çizimi 14 patlamada ≤ 1,5 ms', () => { assert.ok(butce.imgEn <= 60, JSON.stringify(butce)); assert.ok(butce.ortPp <= 1.5, JSON.stringify(butce)); });

  // ---------------- 7) Math.random yok, kaynak ----------------
  sina('7) patlama-parca.js ve zirh-efekt.js: Math.random yok', () => {
    for (const f of ['patlama-parca.js', 'zirh-efekt.js']) assert.ok(!/Math\.random\s*\(/.test(fs.readFileSync(path.join(WWW, f), 'utf8').replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '')), f);
  });
  await p.context().close();

  // ---------------- 8) az hareket: sade ----------------
  const pa = await sayfa(390, 844, true);
  const az = await pa.evaluate(() => {
    const P = __sahne(2); const t0 = performance.now();
    aePatlamaEkle(P.x, P.y, 200, 'bomba', true, t0);
    const q = PP.parca.map((c) => ({ z: c.z, rot: c.rot, az: c.az }));
    const S = __sayan(); ppCiz(S.ctx, t0 + 300); const di = S.drawImage;
    ppCiz(S.ctx, t0 + 1000);
    return { n: q.length, hepsiAz: q.every((c) => c.az && c.z === 0 && c.rot === 0), di, kalan: PP.parca.length };
  });
  sina('8) az hareket: 3 sade parça (uçuş, dönme, sekme yok), kısa sürede söner', () => { assert.equal(az.n, 3, JSON.stringify(az)); assert.ok(az.hepsiAz && az.di === 3 && az.kalan === 0, JSON.stringify(az)); });
  await pa.context().close();

  // ---------------- 9) ekran görüntüleri (390×844) ----------------
  const q = await sayfa(390, 844);
  const cekim = async (ad, kur, ms) => {
    await q.evaluate(({ kur, ms }) => {
      const P = __sahne(...kur.sahne);
      const cx = P.x, cy = P.y - 40;
      game.camera.x = cx - game.W / 2; game.camera.y = cy - game.H / 2;
      if (kur.su) game.waters = [{ x: cx - 70, y: cy - 60, w: 140, h: 120 }];
      if (kur.su) game._kopruSular = game.waters;
      for (const [dx, dy, hp] of [[-110, -40, 100], [100, 30, 100], [30, -100, 100]]) __gh(cx + dx, cy + dy, { hp, maxHp: hp, size: 40, _idx: game.ghosts.length + 1 });
      if (kur.zirh) for (const [dx, dy] of [[-95, 25], [80, -55], [60, 80]]) __gh(cx + dx, cy + dy, { hp: 8, maxHp: 8, size: 40, _idx: 50 + dx });
      if (kur.zirh) { zirhEfektCiz(__sayan().ctx, performance.now()); }
      if (kur.zirh) { for (const g of game.ghosts) if (g.maxHp === 8) g.hp = 4; }
      bombaPatlat({ x1: cx, y1: cy, izle: false });
      for (let i = 0; i < Math.round(ms / 16.667); i++) { __adim(1 / 60); render(); } // parça fiziği çizimle ilerler: her kare çizilir
    }, { kur, ms });
    await q.screenshot({ path: path.join(PNG, `bom2-${ad}.png`) });
  };
  await cekim('cimen-420ms', { sahne: [2] }, 420);
  await cekim('tas-420ms', { sahne: [1] }, 420);
  await cekim('kum-420ms', { sahne: [3] }, 420);
  await cekim('kar-420ms', { sahne: [4] }, 420);
  await cekim('su-420ms', { sahne: [1], su: true }, 420);
  await cekim('zirh-200ms', { sahne: [2], zirh: true }, 200);
  await cekim('zirh-420ms', { sahne: [2], zirh: true }, 420);
  await q.context().close();

  sina('9) sayfa hatası yok', () => assert.deepEqual(hatalar, []));
} finally {
  await b.close(); sunucu.close();
}
console.log(sonuclar.join('\n'));
const kotu = sonuclar.filter((s) => s.startsWith('✗'));
console.log(kotu.length ? `\n${kotu.length} başarısız` : `\nBOM2: ${sonuclar.length} sınama yeşil`);
process.exit(kotu.length ? 1 : 0);
