// Hayalet Avcıları: LAV3b — kesik animasyonlar akıcı: çapraz kare karışımı, akan nehir, canlı göl dalgası, köprü açılış karışımı,
// sallanan bayrak ve süsler, ülke donatılarında alev/duman (ikinci kopya + parçacık havuzu) ve 'eks' kare karışımı.
// Denetler: karışım alfaları geçerli (toplam ~1, kaplama düşmez), kesirli faz deterministik, az harekette sabit, nehir doku kayması
// zamanla değişir, köprü açılışı sürekli (alfa adımı sınırlı), donatı 'yuk' ikinci kopyası faz kaydırmalı, parçacık havuzu sınırlı,
// bütün çizimler hatasız. Çalıştırma: node hayalet-avcilari/test/lav3b.test.mjs   (Playwright + Chromium; ağ gerekmez)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.m4a': 'audio/mp4' };
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;

const sonuclar = [];
function sina(ad, fn) { try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${String(e.message).split('\n')[0]}`); } }
const ok = (c, m) => { if (!c) throw new Error(m || 'koşul sağlanmadı'); };
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
const hatalar = [];
try {
  const p = await b.newPage({ viewport: { width: 844, height: 390 } });
  p.on('pageerror', (e) => hatalar.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::ERR|Firebase SDK/.test(m.text())) hatalar.push(m.text()); });
  await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await p.waitForFunction(() => typeof animKarisim === 'function' && typeof animHazir === 'function' && animHazir('selale2') >= 3 && typeof ulkeDonatiKur === 'function', null, { timeout: 90000 });

  // ---- 1) karışım alfaları (saf) ----
  const kr = await p.evaluate(() => {
    const S = [];
    for (const kip of ['dongu', 'pingpong', 'klemp']) for (const n of [2, 3, 6]) for (let u = -3; u < 14; u += 0.05) {
      const k = animKarisim(n, u, kip);
      S.push({ kip, n, u, i0: k.i0, i1: k.i1, w0: k.w0, w1: k.w1, a0: k.a0, a1: k.a1, f: k.f });
    }
    const d = []; for (let u = 0; u <= 3.001; u += 1) { const k = animKarisim(3, u, 'dongu'); d.push([k.i0, k.i1]); }
    const pp = []; for (let u = 0; u < 8; u++) { const k = animKarisim(3, u + 0.0, 'pingpong'); pp.push(k.i0); }
    const kl = animKarisim(4, 99, 'klemp');
    return { S, d, pp, kl: { i0: kl.i0, i1: kl.i1, a1: kl.a1 } };
  });
  sina('karışım alfaları geçerli: a0, a1 ∈ [0,1], w0 + w1 = 1, kaplama düşmez (max(a0, a1) = 1)', () => {
    for (const k of kr.S) {
      ok(k.a0 >= 0 && k.a0 <= 1 && k.a1 >= 0 && k.a1 <= 1, `alfa dışı ${JSON.stringify(k)}`);
      ok(Math.abs(k.w0 + k.w1 - 1) < 1e-9, 'w toplamı');
      ok(Math.max(k.a0, k.a1) > 0.9999, `kaplama düşüyor ${JSON.stringify(k)}`);
      ok(k.i0 >= 1 && k.i0 <= k.n && k.i1 >= 1 && k.i1 <= k.n, 'kare dizini');
    }
  });
  sina('kare dizisi döngüsel (n → 1), ping-pong sırası 1 2 3 2 1 2 3 2, klemp son karede durur', () => {
    ok(JSON.stringify(kr.d) === JSON.stringify([[1, 2], [2, 3], [3, 1], [1, 2]]), JSON.stringify(kr.d));
    ok(JSON.stringify(kr.pp) === JSON.stringify([1, 2, 3, 2, 1, 2, 3, 2]), JSON.stringify(kr.pp));
    ok(kr.kl.i1 === 4 && kr.kl.a1 === 1 || kr.kl.i0 === 3, JSON.stringify(kr.kl));
  });
  sina('karışım hareketi sürekli: 60 fps örneklemede alfa adımı küçük (kare sınırında sıçrama yok)', () => {
    const S = kr.S.filter((k) => k.kip === 'dongu' && k.n === 3);
    // her görüntünün çizim alfası = (i0 ise a0) + (i1 ise a1); ardışık örnekler arası değişim 0,05 kare adımında en çok ~0,2
    let enBuyuk = 0;
    for (let i = 1; i < S.length; i++) for (let im = 1; im <= 3; im++) {
      const al = (k) => (k.i0 === im ? k.a0 : 0) + (k.i1 === im ? k.a1 : 0);
      enBuyuk = Math.max(enBuyuk, Math.abs(al(S[i]) - al(S[i - 1])));
    }
    ok(enBuyuk < 0.3, `adım ${enBuyuk}`);
  });

  // ---- 2) animDongu kesirli faz, animCizKarisik çizimi, az hareket ----
  const dg = await p.evaluate(() => {
    const a = [], c = [];
    for (let i = 0; i < 4; i++) { a.push(animDongu('selale2', 3.4, 6)); c.push(animDongu('selale2', -2.7, 6)); }
    const cv = document.createElement('canvas'); cv.width = cv.height = 64; const ctx = cv.getContext('2d');
    let say = 0; const od = ctx.drawImage.bind(ctx); ctx.drawImage = (...g) => { say++; return od(...g); };
    const sayim = (sn) => { say = 0; const r = animCizKarisik(ctx, 'selale2', sn, 6, 0, 0, 64, 64); return { r, say }; };
    const aralikta = sayim(0.5 / 6 + 0.001);       // karışım ortasında: iki çizim
    const tamKare = sayim(1 / 6);                  // kare sınırı: tek çizim
    window.__az = true; const eskiMM = window.matchMedia;
    window.matchMedia = (q) => ({ matches: /reduced-motion/.test(q), media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} });
    const az1 = sayim(0.2), az2 = sayim(7.77);
    window.matchMedia = eskiMM;
    return { a, c, aralikta, tamKare, az1, az2 };
  });
  sina('animDongu kesirli faz deterministik (aynı sn → aynı kare, negatif sn dahil)', () => {
    ok(new Set(dg.a).size === 1 && new Set(dg.c).size === 1 && dg.a[0] === 1 + (Math.floor(3.4 * 6) % 3), JSON.stringify(dg));
  });
  sina('animCizKarisik: karışım aralığında iki kare, kare sınırında tek kare çizer', () => {
    ok(dg.aralikta.r && dg.aralikta.say === 2, JSON.stringify(dg.aralikta));
    ok(dg.tamKare.r && dg.tamKare.say === 1, JSON.stringify(dg.tamKare));
  });
  sina('az hareket kipinde karışım yok: kare 1 sabit (tek çizim, zamandan bağımsız)', () => {
    ok(dg.az1.say === 1 && dg.az2.say === 1, JSON.stringify([dg.az1, dg.az2]));
  });

  // ---- 3) nehir doku kayması ----
  const nh = await p.evaluate(() => {
    const o = [0, 0.5, 1, 2, 5, 10].map((t) => { const q = nehirAkisOfseti(t, 0.3, 256); return [q.x, q.y]; });
    const faz = [0, 0.25, 0.5].map((f) => nehirAkisOfseti(3, f, 256).y);
    const donus = nehirAkisOfseti(0, 0.3, 256).y, donus2 = nehirAkisOfseti(256 / NEHIR_AKIS_HIZ, 0.3, 256).y;
    return { o, faz, donus, donus2 };
  });
  sina('nehir doku ofseti zamanla değişir, karo boyunda döner, bölge fazına göre farklı', () => {
    ok(new Set(nh.o.map((q) => q[1].toFixed(3))).size === nh.o.length, 'ofset sabit');
    ok(nh.o.every((q) => q[1] >= 0 && q[1] < 256), 'ofset aralığı');
    ok(Math.abs(nh.donus - nh.donus2) < 1e-6, 'döngü');
    ok(new Set(nh.faz.map((q) => q.toFixed(2))).size === 3, 'faz');
  });

  // ---- 4) köprü açılışı sürekli ----
  const kp = await p.evaluate(() => {
    const sonuc = {};
    for (const n of [2, 4]) {
      const adimlar = [], uc = [];
      let onceki = null;
      for (let f = 0; f <= 36; f++) { // 0,6 sn, 60 fps
        const k = yolculukKopruKarisim(f / 36, n);
        const al = []; for (let im = 0; im < n; im++) al.push((k.i0 === im ? k.a0 : 0) + (k.i1 === im ? k.a1 : 0));
        if (onceki) adimlar.push(Math.max(...al.map((v, i) => Math.abs(v - onceki[i]))));
        onceki = al; if (f === 0 || f === 36) uc.push(al.slice());
      }
      sonuc[n] = { en: Math.max(...adimlar), uc };
    }
    return sonuc;
  });
  sina('köprü açılışı sürekli: her karede alfa adımı sınırlı; başta kapalı, sonda açık tam opak', () => {
    for (const n of [2, 4]) {
      ok(kp[n].en < 0.3, `n=${n} adım ${kp[n].en}`);
      ok(kp[n].uc[0][0] === 1 && kp[n].uc[0].slice(1).every((v) => v === 0), `başlangıç ${JSON.stringify(kp[n].uc[0])}`);
      const son = kp[n].uc[1]; ok(son[n - 1] === 1 && son.slice(0, n - 1).every((v) => v === 0), `son ${JSON.stringify(son)}`);
    }
  });

  // ---- 5) bayrak, dalga, donatı ----
  const dn = await p.evaluate(() => {
    const bayrak = { ust: bayrakKayma(3, 0.4, 0.05), orta: [0, 0.7, 1.4, 2.1].map((t) => bayrakKayma(t, 0.4, 0.45)), enBuyuk: 0 };
    for (let t = 0; t < 20; t += 0.1) for (let o = 0; o <= 1; o += 0.05) bayrak.enBuyuk = Math.max(bayrak.enBuyuk, Math.abs(bayrakKayma(t, 0.9, o, 3)));
    const d1 = ENGEL.dalgaSatiri(140), d2 = ENGEL.dalgaSatiri(154), d3 = ENGEL.dalgaSatiri(140);
    const satirlar = []; for (let y = 0; y < 400; y += 14) { const d = ENGEL.dalgaSatiri(y); satirlar.push([d.gen, d.faz, d.hiz]); }
    const p0 = { faz: 0.2, h: 80, kod: 'KE', tip: 'yuk', hz: 0.5, yon: 1, w: 50 };
    const ik = [];
    for (const t of [0, 0.7, 1.3, 2.9]) { const y1 = ulkeDonatiHareket(p0, t, false).y, u1 = -y1 / (80 * 0.5); const h2 = ulkeDonatiYukIkinci(p0, t); ik.push({ u1, u2: -h2.y / (80 * 0.5) }); }
    const butce = []; for (let n = 0; n <= 200; n++) { const q = ulkeDonatiParcacikButcesi(n); butce.push((q.kivilcim + q.duman) * n); }
    const eks = [0, 0.25, 0.5, 0.75, 0.999].map((f) => { const k = animKarisimUlke(f, false); return [k.a0, k.a1]; });
    const eksAz = animKarisimUlke(0.5, true); const ekAz = [eksAz.a0, eksAz.a1];
    return { bayrak, d1: [d1.gen, d1.faz], d2: [d2.gen, d2.faz], d3: [d3.gen, d3.faz], satirlar, ik, butce, MAX: ULKE_DONATI_PARCACIK_MAX, eks, ekAz };
  });
  sina('bayrak: üst çubuk kıpırdamaz, bez zamanla sallanır, genlik sınırlı', () => {
    ok(dn.bayrak.ust === 0, 'üst');
    ok(new Set(dn.bayrak.orta.map((v) => v.toFixed(3))).size === 4, 'sallanmıyor');
    ok(dn.bayrak.enBuyuk <= 3.0001, `genlik ${dn.bayrak.enBuyuk}`);
  });
  sina('göl dalgası: satır parametreleri deterministik ve satırdan satıra farklı (aynı genlik/evre yok)', () => {
    ok(JSON.stringify(dn.d1) === JSON.stringify(dn.d3), 'deterministik');
    ok(JSON.stringify(dn.d1) !== JSON.stringify(dn.d2), 'aynı');
    ok(new Set(dn.satirlar.map((s) => s[0].toFixed(3))).size > dn.satirlar.length * 0.8, 'genlik çeşitliliği');
    ok(dn.satirlar.every((s) => s[0] >= 1.2 && s[0] <= 3.5), 'genlik aralığı');
  });
  sina("donatı 'yuk' ikinci kopyası faz kaydırmalı: ilk kopyadan yarım döngü geride", () => {
    for (const k of dn.ik) { const beklenen = (k.u1 + 0.5) % 1; ok(Math.abs(k.u2 - beklenen) < 1e-6, `u2 ${k.u2} beklenen ${beklenen}`); }
  });
  sina('parçacık havuzu sınırlı: ekrandaki donatı sayısı ne olursa olsun toplam parçacık ≤ üst sınır', () => {
    ok(dn.butce.every((v) => v <= dn.MAX), `en çok ${Math.max(...dn.butce)} / ${dn.MAX}`);
    ok(dn.butce[1] >= 3, 'tek donatıda parçacık var');
  });
  sina("'eks' kare karışımı: kare başında tek kare, yarıda iki kare tam opak, az harekette karışım yok", () => {
    ok(dn.eks[0][0] === 1 && dn.eks[0][1] === 0, JSON.stringify(dn.eks[0]));
    ok(dn.eks[2][0] === 1 && dn.eks[2][1] === 1, JSON.stringify(dn.eks[2]));
    ok(dn.eks.every((k) => k[0] >= 0 && k[0] <= 1 && k[1] >= 0 && k[1] <= 1), 'alfa aralığı');
    ok(dn.ekAz[0] === 1 && dn.ekAz[1] === 0, JSON.stringify(dn.ekAz));
  });

  // ---- 6) gerçek çizim: ülke donatıları, süsler, bayrak, geçit; hata yok, parçacık çiziliyor, az harekette durur ----
  const cz = await p.evaluate(async () => {
    const sonuc = {};
    if (game.running) endGame(false);
    online.mode = null;
    startGame({ tur: true, ulke: ulkeKodla('KE').sira });
    game.paused = true; game.ghosts = []; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9;
    game.player.invuln = 1e9; game.level = ulkeKodla('KE').sira; buildWalls(); buildWaters(); buildHazards();
    const bekle = async (f, ms = 20000) => { const t0 = performance.now(); while (!f() && performance.now() - t0 < ms) await new Promise((r) => setTimeout(r, 100)); return f(); };
    await bekle(() => Array.isArray(game._ulkeDonatilar) && game._ulkeDonatilar.length > 0 && gorsel('donati-ke-1-govde'), 15000);
    const L = game._ulkeDonatilar.filter((q) => q.tip === 'yuk');
    sonuc.yuk = L.length;
    const cv = document.createElement('canvas'); cv.width = 900; cv.height = 500; const ctx = cv.getContext('2d');
    let say = 0, lighter = 0; const od = ctx.drawImage.bind(ctx); ctx.drawImage = (...g) => { say++; if (ctx.globalCompositeOperation === 'lighter') lighter++; return od(...g); };
    if (L.length) {
      const q = L[0]; game.camera = { x: q.x - 400, y: q.y - 250 }; game.W = 900; game.H = 500;
      const eski = performance.now; let T = 100000; performance.now = () => T;
      const cizdir = (t) => { T = t; say = 0; lighter = 0; ulkeDonatiCiz(ctx, 'arka'); ulkeDonatiCiz(ctx, 'on'); return say; };
      let hata = null;
      try { sonuc.say = cizdir(100000); sonuc.lighter = lighter; sonuc.say2 = cizdir(100000.5); } catch (e) { hata = String(e); }
      const azEski = window.matchMedia;
      window.matchMedia = (qq) => ({ matches: /reduced-motion/.test(qq), media: qq, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} });
      try { sonuc.az1 = cizdir(100000); sonuc.azLighter = lighter; sonuc.az2 = cizdir(100003.3); } catch (e) { hata = String(e); }
      window.matchMedia = azEski; performance.now = eski; sonuc.hata = hata;
    }
    return sonuc;
  });
  sina('ülke donatıları (KE): alev/duman çizimi hatasız; parçacıklı çizim az hareketten fazla çizim yapar', () => {
    ok(cz.yuk > 0, "KE'de 'yuk' donatı yok");
    ok(!cz.hata, cz.hata);
    ok(cz.say > cz.az1, `çizim ${cz.say} / az ${cz.az1}`);
    ok(cz.lighter > 0 && !cz.azLighter, `lighter ${cz.lighter} / az ${cz.azLighter}`);
    ok(cz.az1 === cz.az2, `az hareket: ${cz.az1} / ${cz.az2}`);
  });
  sina('sayfa hatası ve konsol hatası yok', () => { ok(hatalar.length === 0, hatalar.slice(0, 3).join(' | ')); });
} finally {
  await b.close(); sunucu.close();
}
console.log(sonuclar.join('\n'));
const kotu = sonuclar.filter((s) => s.startsWith('✗'));
console.log(`\n${sonuclar.length - kotu.length}/${sonuclar.length} geçti`);
process.exit(kotu.length ? 1 : 0);
