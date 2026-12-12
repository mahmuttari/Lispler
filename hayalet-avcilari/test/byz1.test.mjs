// Hayalet Avcıları BYZ1: boss yüzü ve canlılığı (kovalama / bekleme / acı / öfke durumları, geçiş tutma süresi, çapraz solma, resimsiz yedek,
// az hareket kipi, saldırı hazırlığı, çevrimiçi istemci). Yalnız görüntü; ağ alanı yok. Çalıştırma: node test/byz1.test.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.m4a': 'audio/mp4' };
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html?boss3d=0`; // B3D1: bu sınama 2B boss ifade karelerini ölçer; 3B boss çizimi kapalı (3B yol: b3d1, btr1; 3B ifade satırları ve geçiş: b3y1)
const SS = process.env.BYZ1_EKRAN || '/tmp/claude-0/-home-user/814d5ae9-595f-526b-863f-b830bf5007a1/scratchpad/byz1';
fs.mkdirSync(SS, { recursive: true });
const sonuclar = [], hatalar = [];
function ok(ad, kosul, ek = '') { sonuclar.push(`${kosul ? '✓' : '✗'} ${ad}${kosul ? '' : ' ' + ek}`); }
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
try {
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  p.on('pageerror', (e) => hatalar.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::ERR|Firebase SDK/.test(m.text())) hatalar.push('konsol: ' + m.text()); });
  await p.addInitScript(() => {
    localStorage.setItem('hayaletAvcilariDil', 'tr');
    localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof bossYuzDurum === 'function');
  await p.evaluate(() => {
    window.__kur = (tur = null) => {
      if (game.running) endGame(false);
      online.mode = null;
      startGame(tur ? { tur: true, ulke: ulkeKodla(tur).sira } : undefined);
      game.paused = true; game.ghosts = []; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9;
      game.player.invuln = 1e9; game.player.dead = false; game.player.dusus = null; game.player.x = 600; game.player.y = 0;
      game.level = tur ? ulkeKodla(tur).sira : 1; buildWalls(); buildWaters(); buildHazards();
      game.ghosts = []; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9;
      return game;
    };
    window.__bekle = async (k) => { for (let i = 0; i < 100; i++) { if (gorsel(k)) return true; await new Promise((r) => setTimeout(r, 50)); } return false; };
    window.__b = (ek = {}) => Object.assign({ id: 'b1', x: 0, y: 0, r: 44, size: 95, hp: 100, maxHp: 100, speed: 60, isBoss: true, canShoot: true, nextShot: 1e12, __dogus: -1e6 }, ek);
    window.__ctx = () => { const c = document.createElement('canvas'); c.width = 400; c.height = 400; return c.getContext('2d'); };
    // n kare (16 ms) ilerletir; vx: oyuncuya doğru px/sn (konum güncellenir); fn(o, t) her karede çağrılır
    window.__adim = (g, st, n, vx, fn) => {
      for (let i = 0; i < n; i++) { st.t += 16; g.x += vx * 0.016; const o = bossYuzDurum(g, st.t, {}); if (fn) fn(o, st.t, i); }
      return g.__by.o;
    };
    window.__donus = [];
    const orj = CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage = function (im, ...a) {
      if (im && im.src) { const m = this.getTransform(); window.__donus.push({ k: im.src.split('/').pop().replace('.webp', ''), a: this.globalAlpha }); }
      return orj.call(this, im, ...a);
    };
  });

  // 1) Kovalama: oyuncuya doğru hızlı → kovala yüzü, öne eğilme, zıplama (dy < 0), ez-uzat
  const kov = await p.evaluate(() => {
    __kur(); const g = __b(); const st = { t: 1000 }; let enDy = 0, enSx = 0, minSx = 9;
    __adim(g, st, 60, 70, (o) => { enDy = Math.min(enDy, o.dy); enSx = Math.max(enSx, o.sx); minSx = Math.min(minSx, o.sx); });
    const o = g.__by.o; return { kare: o.kare, mod: o.mod, aci: o.aci * 180 / Math.PI, enDy, genis: enSx - minSx, fx: o.fx };
  });
  ok('hızlı yaklaşan boss "kovala" yüzü takar', kov.kare === 'kovala' && kov.mod === 'kovala', JSON.stringify(kov));
  ok('kovalarken öne (hareket yönüne) 3-8° eğilir', kov.aci > 3 && kov.aci <= 8.1, JSON.stringify(kov));
  ok('kovalarken zıplar (dy < -2 px) ve ez-uzat oynar', kov.enDy < -2 && kov.genis > 0.03, JSON.stringify(kov));

  // 2) Bekleme: duran boss "bekle" yüzü, nefes, kırpma 2-5 sn'de bir (0,14 sn), kıkırdama (> 0,5 sn kırpma karesi + sallantı)
  const bek = await p.evaluate(() => {
    __kur(); const g = __b(); const st = { t: 1000 }; const olay = []; let onceki = 'bekle', bas = 0, enAci = 0, nefesMin = 9, nefesMax = 0, yon = new Set();
    __adim(g, st, 2200, 0, (o, t) => {
      if (o.kare !== onceki) { if (onceki === 'kirp') olay.push({ bas, sure: t - bas }); if (o.kare === 'kirp') bas = t; onceki = o.kare; }
      enAci = Math.max(enAci, Math.abs(o.aci)); nefesMin = Math.min(nefesMin, o.sy); nefesMax = Math.max(nefesMax, o.sy); yon.add(Math.sign(o.fx));
    });
    const kisa = olay.filter((e) => e.sure < 400), uzun = olay.filter((e) => e.sure >= 500);
    const aralik = []; for (let i = 1; i < kisa.length; i++) if (!uzun.some((u) => u.bas > kisa[i - 1].bas && u.bas < kisa[i].bas)) aralik.push((kisa[i].bas - kisa[i - 1].bas) / 1000); // arada kıkırdama varsa (kırpmayı örter) ölçülmez
    return { n: olay.length, kisa: kisa.length, uzun: uzun.length, ilkKisa: kisa.length ? (kisa[0].bas - 1000) / 1000 : -1, kisaSure: kisa.length ? kisa[0].sure : 0, aralik, enAci: enAci * 180 / Math.PI, nefes: nefesMax - nefesMin, yon: [...yon], mod: g.__by.o.mod };
  });
  ok('duran boss "bekle" taban durumunda kalır', bek.mod === 'bekle', JSON.stringify(bek));
  ok('kırpma: ilk kırpma ≤ 5,2 sn, ~0,14 sn sürer, aralık 2-5 sn', bek.kisa >= 6 && bek.ilkKisa <= 5.2 && bek.kisaSure >= 100 && bek.kisaSure <= 200 && bek.aralik.every((a) => a >= 1.9 && a <= 5.3), JSON.stringify(bek));
  ok('kıkırdama: 35 sn içinde en az bir uzun (0,75 sn) göz kapalı kare', bek.uzun >= 2, JSON.stringify(bek));
  ok('bekleme: nefes (ez-uzat) ve hafif sallanma, kontrollü genlik', bek.nefes > 0.03 && bek.enAci > 1.5 && bek.enAci < 9, JSON.stringify(bek));
  ok('bekleme: sağa sola bakar (aynalama değişir)', bek.yon.length === 2, JSON.stringify(bek));
  ok('kovalarken kırpma yok (bakış kilitli)', await p.evaluate(() => {
    __kur(); game.player.x = 1e5; const g = __b(); const st = { t: 1000 }; let kirp = 0; __adim(g, st, 1200, 70, (o) => { if (o.kare === 'kirp') kirp++; }); return kirp === 0;
  }));

  // 3) Acı: vurulunca "aci" 0,3 sn, küçük vuruşlarda 0,9 sn aralık, büyük vuruş hemen
  const aci = await p.evaluate(() => {
    __kur(); const g = __b(); const st = { t: 1000 }; __adim(g, st, 40, 0);
    const r = {}; let acilar = [];
    g.hp = 97; __adim(g, st, 1); r.hemen = g.__by.o.kare; // %3 vuruş
    __adim(g, st, 12); r.on = g.__by.o.kare; // 0,19 sn sonra hâlâ acı
    let acikKare = 0; __adim(g, st, 40, 0, (o) => { if (o.kare === 'aci') acikKare++; }); r.sonra = g.__by.o.kare; r.kalanAci = acikKare * 16;
    g.hp = 96; __adim(g, st, 1); r.aralikta = g.__by.o.kare; // 0,9 sn dolmadan küçük vuruş: acı yok
    __adim(g, st, 70); g.hp = 95; __adim(g, st, 1); r.aralikSonra = g.__by.o.kare;
    __adim(g, st, 30); g.hp = 80; __adim(g, st, 1); r.buyuk = g.__by.o.kare; // %15 vuruş: aralık beklemez
    r.dx = null; return r;
  });
  ok('vurulunca "aci" yüzü hemen gelir ve 0,3 sn sürer', aci.hemen === 'aci' && aci.on === 'aci' && aci.sonra !== 'aci' && aci.kalanAci < 150, JSON.stringify(aci));
  ok('küçük vuruşlarda sürekli acı yok (0,9 sn aralık), aralık dolunca yeniden', aci.aralikta !== 'aci' && aci.aralikSonra === 'aci', JSON.stringify(aci));
  ok('canın %8\'inden büyük vuruş aralığı beklemez', aci.buyuk === 'aci', JSON.stringify(aci));
  const sekme = await p.evaluate(() => {
    __kur(); const g = __b(); const st = { t: 1000 }; __adim(g, st, 40, 0); game.player.x = 600; g.hp = 70; let enDx = 0; __adim(g, st, 20, 0, (o) => { enDx = Math.min(enDx, o.dx); }); return enDx;
  });
  ok('vurulunca itme yönünde sekme (oyuncudan uzağa, dx < -2)', sekme < -2, String(sekme));

  // 4) Öfke: can %25 altı → "ofke" yüzü (0,25 sn tutmadan sonra), titreme; öfke bayrağı olmadan da (istemci)
  const ofke = await p.evaluate(() => {
    __kur(); const g = __b(); const st = { t: 1000 }; __adim(g, st, 40, 60);
    g.hp = 20; let gecikme = -1, ilk = st.t; const dxler = [];
    __adim(g, st, 60, 60, (o, t) => { if (o.kare === 'aci') return; if (gecikme < 0 && o.kare === 'ofke') gecikme = t - ilk; dxler.push(o.dx); });
    const o = g.__by.o; const ort = dxler.reduce((a, c) => a + c, 0) / dxler.length; const sap = Math.sqrt(dxler.reduce((a, c) => a + (c - ort) ** 2, 0) / dxler.length);
    return { kare: o.kare, mod: o.mod, gecikme, sap };
  });
  ok('can < %25: "ofke" yüzü ve titreme', ofke.kare === 'ofke' && ofke.mod === 'ofke' && ofke.sap > 0.2, JSON.stringify(ofke));
  const ofke2 = await p.evaluate(() => {
    __kur(); const g = __b({ hp: 40, maxHp: 100 }); const st = { t: 1000 }; __adim(g, st, 30, 0); const once = g.__by.o.kare; g.ofke = true; __adim(g, st, 30, 0); return { once, sonra: g.__by.o.kare };
  });
  ok('g.ofke bayrağı (kurucu) öfke yüzünü açar; %40 canda öfke yok', ofke2.once === 'bekle' && ofke2.sonra === 'ofke', JSON.stringify(ofke2));

  // 5) Saldırı hazırlığı: uyarı aşamasındaki vuruş → kovala yüzü (duruyorken bile) + şişme
  const haz = await p.evaluate(() => {
    __kur(); const g = __b(); const st = { t: 1000 }; __adim(g, st, 40, 0); const once = { kare: g.__by.o.kare, sy: g.__by.o.sy };
    const s = bsEkle(BS_HALKA, g.x, g.y, 0, 175, 0.6, g);
    __adim(g, st, 30, 0); const sonra = { kare: g.__by.o.kare, sy: g.__by.o.sy, hazir: g.__by.o.hazir };
    s.t = s.d + 0.1; __adim(g, st, 60, 0); const bitti = { kare: g.__by.o.kare, hazir: g.__by.o.hazir }; bsBosalt(s);
    // istemci: vuruşun g'si boş, tek boss → ona sayılır
    game.ghosts = [g]; const s2 = bsEkle(BS_HALKA, g.x, g.y, 0, 175, 0.6, null); __adim(g, st, 60, 0); const istemci = g.__by.o.kare; bsBosalt(s2); game.ghosts = [];
    const bk = __b(); const st2 = { t: 5000 }; bk.bk = 3; bk.bkTel = 0.7; __adim(bk, st2, 40, 0); const kalkan = bk.__by.o.kare;
    return { once, sonra, bitti, istemci, kalkan };
  });
  ok('uyarı aşamasında boss kızgın yüz takar ve şişer', haz.once.kare === 'bekle' && haz.sonra.kare === 'kovala' && haz.sonra.sy > haz.once.sy + 0.04 && haz.sonra.hazir > 0.9, JSON.stringify(haz));
  ok('uyarı bitince yüz yumuşakça normale döner (istemcide s.g boş da çalışır, kalkan uyarısı da)', haz.bitti.kare === 'bekle' && haz.bitti.hazir < 0.1 && haz.istemci === 'kovala' && haz.kalkan === 'kovala', JSON.stringify(haz));

  // 6) Geçiş: taban durum en az 0,25 sn tutulur (hızı sürekli değiştirsek de), kare değişimi 0,11 sn çapraz solma
  const gec = await p.evaluate(() => {
    __kur(); const g = __b(); const st = { t: 1000 }; const gecisler = []; let onceki = null;
    // 0,32 sn hızlı, 0,32 sn duruş: durum her ~0,3 sn'de değişmeye çalışır
    game.player.x = 1e5;
    for (let blok = 0; blok < 40; blok++) __adim(g, st, 20, blok % 2 ? 0 : 90, (o, t) => { if (onceki !== null && o.mod !== onceki) gecisler.push(t); onceki = o.mod; });
    const arasi = []; for (let i = 1; i < gecisler.length; i++) arasi.push(gecisler[i] - gecisler[i - 1]);
    // çapraz solma: kare değişince onceki dolu, k 0'dan 1'e 0,11 sn'de
    const g2 = __b(); const st2 = { t: 9000 }; __adim(g2, st2, 40, 0); g2.hp = 97; const ks = [];
    __adim(g2, st2, 12, 0, (o) => ks.push({ k: o.k, onceki: o.onceki }));
    return { n: gecisler.length, enKisa: arasi.length ? Math.min(...arasi) : 9999, ks };
  });
  ok('taban durum geçişleri en az 0,25 sn arayla (hızlı titreşimde ani atlama yok)', gec.n >= 2 && gec.enKisa >= 240, JSON.stringify({ n: gec.n, enKisa: gec.enKisa }));
  ok('kare değişimi çapraz solma: önceki kare altta, k 0 → 1 (~0,11 sn)', gec.ks[0].onceki !== null && gec.ks[0].k < 0.3 && gec.ks.some((x) => x.k > 0.4 && x.k < 1) && gec.ks[gec.ks.length - 1].k === 1 && gec.ks[gec.ks.length - 1].onceki === null, JSON.stringify(gec.ks));

  // 7) Çevrimiçi istemci: yalnız çizilen konum farkı + can; öfke bayrağı yok, speed yok
  const ist = await p.evaluate(() => {
    __kur(); online.mode = 'client'; const g = __b(); delete g.speed; delete g.canShoot; const st = { t: 1000 };
    __adim(g, st, 60, 55); const a = g.__by.o.kare; g.hp = 18; __adim(g, st, 40, 55); const b2 = g.__by.o.kare; online.mode = null; return { a, b2 };
  });
  ok('çevrimiçi istemcide de yerel hesap: kovala, can düşünce öfke', ist.a === 'kovala' && ist.b2 === 'ofke', JSON.stringify(ist));

  // 8) Resimsiz yedek: ifade karesi listede yoksa taban resim çizilir; sayfa hatası yok
  await p.evaluate(() => __kur('TR'));
  await p.evaluate(() => __bekle('boss-TR'));
  const yedek = await p.evaluate(async () => {
    const c = __ctx(); const g = __b({ id: 'y1' }); const an = {}; const r = {};
    for (const k of ['kovala', 'bekle', 'kirp', 'aci', 'ofke']) await __bekle('boss-TR-' + k);
    __donus.length = 0; const ciz = (ifade) => { an.byuz = { kare: ifade, onceki: null, k: 1 }; c.save(); c.translate(200, 200); hayaletResmiCiz(c, g, 2.4, '#dc2626', false, an, 'TR'); c.restore(); };
    ciz('kovala'); r.var = __donus.map((d) => d.k);
    const saklanan = GORSEL_LISTESI['boss-TR-kovala']; delete GORSEL_LISTESI['boss-TR-kovala']; __donus.length = 0; ciz('kovala'); r.yok = __donus.map((d) => d.k); GORSEL_LISTESI['boss-TR-kovala'] = saklanan;
    __donus.length = 0; an.byuz = null; c.save(); hayaletResmiCiz(c, g, 2.4, '#dc2626', false, {}, 'TR'); c.restore(); r.anSiz = __donus.map((d) => d.k);
    r.bos = bossYuzResim({ kare: 'kovala', onceki: null, k: 1 }, 'boss-XX');
    return r;
  });
  ok('ifade resmi varsa taban resmin yerine çizilir (tek çizim)', JSON.stringify(yedek.var) === '["boss-TR-kovala"]', JSON.stringify(yedek));
  ok('ifade resmi yoksa taban resim (boss-TR) çizilir', JSON.stringify(yedek.yok) === '["boss-TR"]' && JSON.stringify(yedek.anSiz) === '["boss-TR"]' && yedek.bos === null, JSON.stringify(yedek));
  const klasik = await p.evaluate(async () => {
    __kur(); const c = __ctx(); const g = __b({ id: 'k1' }); const an = {}; const r = {};
    for (const k of ['kovala', 'bekle']) await __bekle('hayalet-boss-' + k);
    __donus.length = 0; an.byuz = { kare: 'bekle', onceki: 'kovala', k: 0.5 }; c.save(); c.translate(200, 200); hayaletResmiCiz(c, g, 2.4, '#dc2626', false, an); c.restore();
    r.solma = __donus.map((d) => d.k + ':' + d.a.toFixed(2)); return r;
  });
  ok('klasik boss: ifade karesi bekle animasyonunun yerine, çapraz solma önceki kare tam + yeni kare yarı saydam', JSON.stringify(klasik.solma) === '["hayalet-boss-kovala:1.00","hayalet-boss-bekle:0.50"]', JSON.stringify(klasik));

  // 9) Az hareket kipi: salınım yok, ifade resmi değişir, çapraz solma yok
  await p.emulateMedia({ reducedMotion: 'reduce' });
  const az = await p.evaluate(() => {
    __kur(); const g = __b(); const st = { t: 1000 }; let buyuk = 0; const d = { }; 
    __adim(g, st, 60, 70, (o) => { buyuk = Math.max(buyuk, Math.abs(o.dx) + Math.abs(o.dy) + Math.abs(o.aci) + Math.abs(o.sx - 1) + Math.abs(o.sy - 1)); });
    d.kare = g.__by.o.kare; g.hp = 90; let aciGeldi = false, kmin = 1; __adim(g, st, 5, 0, (o) => { if (o.kare === 'aci') aciGeldi = true; kmin = Math.min(kmin, o.k); });
    g.hp = 10; __adim(g, st, 40, 0); d.ofke = g.__by.o.kare; d.buyuk = buyuk; d.aciGeldi = aciGeldi; d.kmin = kmin;
    __adim(g, st, 60, 0, (o) => { buyuk = Math.max(buyuk, Math.abs(o.dx) + Math.abs(o.dy) + Math.abs(o.aci)); }); d.buyuk2 = buyuk; return d;
  });
  await p.emulateMedia({ reducedMotion: 'no-preference' });
  ok('az hareket: kovalarken, öfkede ve vurulunca titreme / eğilme / ez-uzat yok (sıfır)', az.buyuk === 0 && az.buyuk2 === 0, JSON.stringify(az));
  ok('az hareket: yine de ifade resmi değişir (kovala, acı, öfke), çapraz solma anlıktır', az.kare === 'kovala' && az.aciGeldi && az.ofke === 'ofke' && az.kmin === 1, JSON.stringify(az));

  // 10) Ağ ve kapsam: boss dışı etkilenmez; Math.random yok; ağ alanı yok
  const kap = await p.evaluate(() => [bossYuzKapsam({ isBoss: true }), bossYuzKapsam({ isBoss: false }), bossYuzKapsam({ isBoss: true, maxLife: 1 }), bossYuzKapsam({ isBoss: true, type: 'ghostFade' }), bossYuzKapsam(null)]);
  ok('kapsam: yalnız canlı boss', JSON.stringify(kap) === '[true,false,false,false,false]', JSON.stringify(kap));
  const kaynak = fs.readFileSync(path.join(WWW, 'boss-yuz.js'), 'utf8');
  ok('boss-yuz.js: Math.random yok', kaynak.length > 3000 && !/Math\.random/.test(kaynak.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')));
  const oyun = fs.readFileSync(path.join(WWW, 'game.js'), 'utf8');
  ok('ağ paketi __by alanını taşımaz (game.js\'te yalnız çizim kancası)', (oyun.match(/__by\b/g) || []).length === 0 && /bossYuzUygula\(ctx, g, s, animSimdi, an/.test(oyun));
  const kod = await p.evaluate(() => ({ a: _ulkeKoduBul('boss-TR-kovala'), b: _ulkeKoduBul('boss-JP-ofke'), c: _ulkeKoduBul('boss-TR'), d: _ulkeKoduBul('hayalet-boss-kovala') }));
  ok('ifade resimleri ülke ile tembel yüklenir (boss-TR-kovala → TR); klasik ve boss-TR olduğu gibi', kod.a === 'TR' && kod.b === 'JP' && kod.c === '' && kod.d === '', JSON.stringify(kod));
  const say = await p.evaluate(() => { const k = Object.keys(GORSEL_LISTESI).filter((a) => /^boss-[A-Z]{2}-(?:kovala|bekle|kirp|aci|ofke)$/.test(a)); const kl = Object.keys(GORSEL_LISTESI).filter((a) => /^hayalet-boss-(?:kovala|bekle|kirp|aci|ofke)$/.test(a)); return { ulke: k.length, klasik: kl.length }; });
  ok('ifade resimleri: 51 × 5 ülke + 5 klasik = 260', say.ulke === 255 && say.klasik === 5, JSON.stringify(say));

  // 11) Gerçek drawGhost: Dünya Turu bossu (TR) ve klasik boss; kare ilerler, hata yok
  const gercek = await p.evaluate(async () => {
    __kur('TR'); for (const k of ['kovala', 'bekle', 'kirp', 'aci', 'ofke']) await __bekle('boss-TR-' + k); await __bekle('boss-TR');
    const c = __ctx(); let hata = null; const gorulen = new Set();
    const g = __b({ id: 'r1', x: 0, y: 0, hp: 60, maxHp: 100 }); game.ghosts = [g];
    try {
      for (let i = 0; i < 400; i++) { g.x += i < 150 ? 1.2 : 0; if (i === 220) g.hp = 50; if (i === 300) g.hp = 15; __donus.length = 0; c.save(); c.translate(200, 250); drawGhost(c, g); c.restore(); for (const d of __donus) if (d.k.startsWith('boss-TR')) gorulen.add(d.k); await new Promise((r) => requestAnimationFrame(r)); }
    } catch (e) { hata = e.message; }
    game.ghosts = []; return { hata, gorulen: [...gorulen].sort() };
  });
  ok('drawGhost: Dünya Turu bossu hatasız; kovala, bekle/kırpma, acı ve öfke kareleri çizildi', !gercek.hata && ['boss-TR-aci', 'boss-TR-kovala', 'boss-TR-ofke'].every((k) => gercek.gorulen.includes(k)), JSON.stringify(gercek));

  // 12) Ekran görüntüleri: ifade kareleri (TR, JP, MX, klasik) ve hareket dizisi
  const sahne = async (ad, tur, kd) => {
    await p.evaluate((t) => __kur(t), tur);
    for (const k of ['', '-kovala', '-bekle', '-kirp', '-aci', '-ofke']) await p.evaluate((a) => __bekle(a), `${kd}${k}`);
    await p.evaluate((kd) => {
      const c = document.createElement('canvas'); c.id = 'by-sahne'; c.width = 1500; c.height = 360;
      c.style.cssText = 'position:fixed;left:0;top:0;width:390px;height:94px;z-index:99999';
      document.body.appendChild(c);
      const x = c.getContext('2d'); x.fillStyle = '#3b5a3b'; x.fillRect(0, 0, 1500, 360);
      ['', '-kovala', '-bekle', '-kirp', '-aci', '-ofke'].forEach((s, m) => {
        const im = gorsel(`${kd}${s}`); if (!im) return;
        const o = Math.min(230 / im.naturalWidth, 330 / im.naturalHeight);
        x.drawImage(im, 10 + m * 248 + (230 - im.naturalWidth * o) / 2, 345 - im.naturalHeight * o, im.naturalWidth * o, im.naturalHeight * o);
      });
    }, kd);
    await p.locator('#by-sahne').screenshot({ path: `${SS}/boss-ifade-${ad}.png` });
    await p.evaluate(() => document.getElementById('by-sahne').remove());
  };
  await sahne('klasik', null, 'hayalet-boss');
  for (const [ad, kod] of [['tr', 'TR'], ['jp', 'JP'], ['mx', 'MX'], ['us', 'US']]) await sahne(ad, kod, `boss-${kod}`);
  // hareket dizisi (gerçek drawGhost): kovalama, duruş (bekle, kırpma), saldırı hazırlığı, acı, öfke
  await p.setViewportSize({ width: 1200, height: 700 });
  for (const [ad, tur] of [['klasik', null], ['tr', 'TR']]) {
    await p.evaluate((t) => __kur(t), tur);
    if (tur) for (const k of ['', '-kovala', '-bekle', '-kirp', '-aci', '-ofke']) await p.evaluate((a) => __bekle(a), `boss-TR${k}`);
    else for (const k of ['-kovala', '-bekle', '-kirp', '-aci', '-ofke']) await p.evaluate((a) => __bekle(a), `hayalet-boss${k}`);
    await p.evaluate((tur) => {
      const c = document.createElement('canvas'); c.id = 'by-hareket'; c.width = 1200; c.height = 330;
      c.style.cssText = 'position:fixed;left:0;top:0;width:1200px;height:330px;z-index:99999';
      document.body.appendChild(c); const x = c.getContext('2d'); x.fillStyle = '#3b5a3b'; x.fillRect(0, 0, 1200, 330);
      const g = __b({ id: 'hm', hp: 100, maxHp: 100, x: 0, size: 95 }); game.ghosts = [g]; const st = { t: 70000 };
      const ciz = (i, kopya = 1) => { x.save(); x.translate(110 + i * 190, 270); x.scale(1, 1); drawGhost(x, g); x.restore(); };
      const adim = (n, vx) => { for (let k = 0; k < n; k++) { st.t += 16; g.x += vx * 0.016; g.__sahte = st.t; } };
      // drawGhost performance.now kullanır; zamanı gerçek sürede ilerlet: kareleri sırayla çiz
      window.__hm = { g, ciz, x };
    }, tur);
    const kareler = [
      ['kovalama', async (g) => { g.x += 0; }],
    ];
    // gerçek zamanlı: her aşamada 700 ms gerçek kare çiz, son kareyi sütuna koy
    const asamalar = [
      ['kovalama', (g) => { g.x += 1.4; }],
      ['bekleme', (g) => {}],
      ['hazirlik', (g) => { if (!g.__s) g.__s = bsEkle(BS_HALKA, g.x, g.y, 0, 175, 5, g); }],
      ['aci', (g) => { if (g.__s) { bsBosalt(g.__s); g.__s = null; } if (!g.__a) { g.__a = 1; g.hp -= 12; } }],
      ['ofke', (g) => { if (g.hp > 20) g.hp = 20; }],
    ];
    let sutun = 0;
    for (const [ad2, fn] of asamalar) {
      await p.evaluate(async ([fnKaynak, sut]) => {
        const { g, ciz, x } = window.__hm; const fn = new Function('g', 'return (' + fnKaynak + ')(g)');
        const bas = performance.now();
        while (performance.now() - bas < (sut === 1 ? 1300 : 650)) { fn(g); await new Promise((r) => requestAnimationFrame(r)); }
        x.save(); x.translate(110 + sut * 230, 270); drawGhost(x, g); x.restore();
      }, [fn.toString(), sutun]);
      sutun++;
    }
    await p.locator('#by-hareket').screenshot({ path: `${SS}/boss-hareket-${ad}.png` });
    await p.evaluate(() => { document.getElementById('by-hareket').remove(); game.ghosts = []; });
  }
  ok('sayfa hatası yok', hatalar.length === 0, hatalar.join(' | '));
} finally { await b.close(); sunucu.close(); }
console.log(sonuclar.join('\n'));
if (sonuclar.some((s) => s.startsWith('✗'))) process.exit(1);
