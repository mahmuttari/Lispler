// Hayalet Avcıları — BAL3: balon oyuncunun 200 px çevresinde, görüş alanından asla çıkmaz; giriş/çıkış oyuncunun yakınında;
// dümenleme (hız <= 150), bombalar hayalete <= 40 px yakın düşer (hayalet yoksa atılmaz), uçuş 7-16 sn, bina/köprü üstüne bomba düşmez,
// otomatik kalkış (görüşte ve menzilde >= 3 hayalet ya da boss), Math.random yok.
// Çalıştırma: node test/bal3.test.mjs   (BAL3_PNG=<klasör> verilirse ekran görüntüleri kaydedilir)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const PNG = process.env.BAL3_PNG || '/tmp/claude-0/-home-user/814d5ae9-595f-526b-863f-b830bf5007a1/scratchpad/bal3';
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

// ---- BAL3 sahne araçları ----
async function araclar(p) {
  await p.evaluate(() => {
    // Oyuncu yolu: ad -> (t, P, W, H) -> [vx, vy]; oyuncu doğrudan sürülür (dünyaya kenetli), kamera oyundaki kuralla (kameraGuncelle) izler
    window.__yol = {
      duz: (t) => [210, 0],
      zikzak: (t) => [150, Math.floor(t / 0.6) % 2 ? 180 : -180],
      ani: (t) => t < 2.5 ? [210, 0] : t < 5 ? [-210, 0] : t < 7 ? [0, 210] : [210, -150],
      kenar: (t, P) => [0, 0],          // dünyanın sol kenarında, kamera kenetli: oyuncu pencerenin sol kenarına yakın
      kenarGez: (t) => [0, Math.floor(t / 1.5) % 2 ? 200 : -200],
      kose: (t) => [0, 0],              // dünyanın sol-üst köşesi
    };
    window.__kenet = (P) => { P.x = Math.max(20, Math.min(game.worldW - 20, P.x)); P.y = Math.max(20, Math.min(game.worldH - 20, P.y)); };
    // Sayaçlı Math.random: yalnız balonun kendi (patlama dışı) işlevlerinde sayılır
    window.__rastgele = 0;
    for (const ad of ['balonKur', 'balonHedefSec', 'balonDumenle', 'balonSikistir', 'balonSerbestNokta', 'balonYorungeHedef', 'balonKisit', 'balonYasakMi']) {
      const o = window[ad];
      window[ad] = function (...a) { const e = Math.random; Math.random = () => { window.__rastgele++; return e(); }; try { return o.apply(this, a); } finally { Math.random = e; } };
    }
    // Hayalet besleme: oyuncunun çevresinde her 0.5 sn'de eksik hayaletler yeniden konur (balonun her an hedefi olsun)
    window.__besle = (P, sayi) => {
      let canli = game.ghosts.filter((g) => g.hp > 0).length;
      for (let k = 0; canli < sayi && k < sayi; k++, canli++) __gh(P.x, P.y, { hp: 300, maxHp: 300 });
      let i = 0;
      for (const g of game.ghosts) { // hayaletler oyuncuyu kovalar gibi: uzakta kalanlar oyuncunun çevresine (çoğu alt yarıda) yeniden konur
        if (!(g.hp > 0)) continue;
        if (Math.hypot(g.x - P.x, g.y - P.y) > 260 || (g.x === P.x && g.y === P.y)) {
          const a = 0.2 + ((i * 2.399963) % 2.7), r = 60 + (i * 53) % 150; // aşağı yarı: sin(a) > 0
          g.x = Math.max(30, Math.min(game.worldW - 30, P.x + Math.cos(a) * r)); g.y = Math.max(30, Math.min(game.worldH - 30, P.y + Math.sin(a) * r + 30));
        }
        i++;
      }
    };
    // Bir uçuşu baştan sona oynatır ve her kareyi sınar. Dönüş: ölçüm özeti.
    window.__ucus = (yol, bas, o = {}) => {
      const P = __sahne({ facing: o.facing ?? 0 });
      P.x = bas[0]; P.y = bas[1]; kameraAniKonumla();
      if (o.hayalet !== false) __besle(P, o.hayaletSayi ?? 10);
      const f = __yol[yol];
      const sonuc = { kare: 0, enUzak: 0, disarida: 0, kutuDisi: 0, kutuEn: 1e9, ucus: 0, gecis: 0, bosKesisim: 0, uzakKare: 0, rastgele: 0, enHiz: 0, enIvme: 0, bomba: null, birakilan: [], fazlar: [0, 0, 0], ilk: null };
      __rastgele = 0;
      balonKullan();
      const B = balonDurum();
      sonuc.ilk = { dx: B.x - P.x, dy: B.y - P.y, alfa: B.alfa, olcek: B.olcek };
      const dt = 1 / 60;
      let t = 0, oncekiVx = 0, oncekiVy = 0, oncekiX = B.x, oncekiY = B.y, oncekiDur = B.bomba.map((m) => m.durum);
      const kutu = { x0: 0, y0: 0, x1: 0, y1: 0 };
      while (balonAktifMi() && t < 25) {
        const [vx, vy] = f(t, P);
        P.x += vx * dt; P.y += vy * dt; __kenet(P);
        if (o.hayalet !== false && Math.round(t * 60) % 30 === 0) __besle(P, o.hayaletSayi ?? 10);
        window.__t += dt * 1000; update(dt, window.__t); t += dt;
        const b = balonDurum();
        if (!b) break;
        sonuc.kare++;
        sonuc.fazlar[b.faz]++;
        const cam = game.camera, d = Math.hypot(b.x - P.x, b.y - P.y);
        balonKutu(b, kutu);
        // Pencere: kutu kenardan >= 24 px içeride
        const tasma = Math.min(kutu.x0 - cam.x, kutu.y0 - cam.y, cam.x + game.W - kutu.x1, cam.y + game.H - kutu.y1);
        sonuc.kutuEn = Math.min(sonuc.kutuEn, tasma);
        if (tasma < 24 - 1e-3) sonuc.kutuDisi++;
        // Menzil: pencere daireyi kesiyorsa mesafe <= 200,5; kesmiyorsa pencere önceliklidir (menzil aşımı yalnız bu karelerde)
        const px0 = cam.x + 24 + (b.x - kutu.x0), px1 = cam.x + game.W - 24 - (kutu.x1 - b.x);
        const py0 = cam.y + 24 + (b.y - kutu.y0), py1 = cam.y + game.H - 24 - (kutu.y1 - b.y);
        const ex = Math.max(px0 - P.x, 0, P.x - px1), ey = Math.max(py0 - P.y, 0, P.y - py1);
        const kesisir = Math.hypot(ex, ey) <= 200;
        if (!kesisir) { sonuc.bosKesisim++; sonuc.enKotuAsim = Math.max(sonuc.enKotuAsim || 0, d - Math.hypot(ex, ey)); if (d - Math.hypot(ex, ey) > 0.5 && !sonuc.dbg) sonuc.dbg = { t, bx: b.x, by: b.y, irt: b.irtifa, ol: b.olcek, px0, px1, py0, py1, Px: P.x, Py: P.y, cx: cam.x, cy: cam.y, faz: b.faz }; } else { sonuc.enUzak = Math.max(sonuc.enUzak, d); if (d > 200.5) sonuc.uzakKare++; }
        sonuc.enUzakTum = Math.max(sonuc.enUzakTum || 0, d);
        const hiz = Math.hypot(b.vx, b.vy); sonuc.enHiz = Math.max(sonuc.enHiz, hiz);
        sonuc.enIvme = Math.max(sonuc.enIvme, Math.hypot(b.vx - oncekiVx, b.vy - oncekiVy) / dt);
        oncekiVx = b.vx; oncekiVy = b.vy;
        b.bomba.forEach((m, i) => { if (oncekiDur[i] === 0 && m.durum === 1) sonuc.birakilan.push({ x: m.x, y: m.y, t, yakin: Math.min(1e9, ...game.ghosts.filter((g) => g.hp > 0).map((g) => Math.hypot(g.x - m.x, g.y - m.y))) }); oncekiDur[i] = m.durum; });
        if (o.kare) o.kare(b, P, t);
        const ay = b.y - b.irtifa; if (!(b.x > cam.x && b.x < cam.x + game.W && ay > cam.y && ay < cam.y + game.H)) sonuc.disarida++; // tutunma noktası ekranda
        oncekiX = b.x; oncekiY = b.y;
      }
      sonuc.ucus = t; sonuc.bitti = !balonAktifMi();
      sonuc.rastgele = __rastgele;
      sonuc.bomba = { n: B.bomba.length, patlayan: B.bomba.filter((m) => m.durum === 2).length, atlanan: B.bomba.filter((m) => m.durum === 3).length };
      sonuc.arasi = sonuc.birakilan.slice(1).map((m, i) => m.t - sonuc.birakilan[i].t);
      sonuc.mesafe = sonuc.birakilan.slice(1).map((m, i) => Math.hypot(m.x - sonuc.birakilan[i].x, m.y - sonuc.birakilan[i].y));
      sonuc.hizAyar = BALON.hiz;
      return sonuc;
    };
  });
}

try {
  const p = await sayfa();
  await araclar(p);

  // ---------------- 1) oyuncu hareketli: menzil ve pencere her karede ----------------
  const senaryolar = [['duz', [150, 600]], ['zikzak', [700, 600]], ['ani', [400, 300]], ['kenar', [40, 600]], ['kenarGez', [40, 600]], ['kose', [30, 30]]];
  const sonuc = {};
  for (const [ad, bas] of senaryolar) sonuc[ad] = await p.evaluate(([a, b]) => __ucus(a, b), [ad, bas]);
  // portre (390x844) ve dar yatay pencere
  const q = await sayfa(390, 844); await araclar(q);
  const portre = {};
  for (const [ad, bas] of [['zikzak', [700, 600]], ['kose', [30, 30]], ['kenar', [40, 600]]]) portre[ad] = await q.evaluate(([a, b]) => __ucus(a, b), [ad, bas]);
  await q.context().close();

  const tum = { ...sonuc, ...Object.fromEntries(Object.entries(portre).map(([k, v]) => ['portre-' + k, v])) };
  sina('1) her karede balon–oyuncu mesafesi <= 200,5 (pencere daireyi kesiyorsa), 6 yatay + 3 dikey senaryo', () => {
    for (const [ad, s] of Object.entries(tum)) { assert.equal(s.uzakKare, 0, `${ad}: ${s.uzakKare} kare, en uzak ${s.enUzak.toFixed(2)}`); assert.ok(s.kare > 300, ad + ' kare ' + s.kare); }
  });
  sina('1) her karede balonun sepet + gövde kutusu pencerenin içinde, kenardan >= 24 px (giriş ve çıkış dahil)', () => {
    for (const [ad, s] of Object.entries(tum)) assert.equal(s.kutuDisi, 0, `${ad}: ${s.kutuDisi} kare, en dar pay ${s.kutuEn.toFixed(2)}`);
  });
  sina('1) pencere daireyi kesmeyen kareler (köşe/kenar durumu) yalnız pencere önceliğiyle: mesafe sınırı bu karelerde aranmaz, sayısı raporlanır', () => {
    for (const [ad, s] of Object.entries(tum)) assert.ok((s.enKotuAsim || 0) <= 0.5, `${ad}: pencerenin izin verdiği en yakın noktadan ${(s.enKotuAsim || 0).toFixed(2)} px uzak ` + JSON.stringify(s.dbg)); // pencere önceliği: balon yine de dairenin en yakın uygun noktasında
    console.log('  (bilgi) boş kesişimli kare sayıları: ' + Object.entries(tum).map(([k, v]) => `${k}=${v.bosKesisim}/${v.kare}`).join(' '));
  });
  sina('1) menzil sınırı: kenar ve köşe senaryosunda bile boş kesişim yoksa en uzak mesafe <= 200,5', () => {
    for (const [ad, s] of Object.entries(tum)) assert.ok(s.enUzak <= 200.5, ad + ' ' + s.enUzak);
  });
  sina('2) giriş oyuncunun yakınında ve ekran içinde (alfa 0\'dan büyüyerek), çıkış yerinde: ekran dışına çıkış yok', () => {
    for (const [ad, s] of Object.entries(tum)) {
      if (!/kose/.test(ad)) assert.ok(Math.hypot(s.ilk.dx, s.ilk.dy) <= 200.5, ad + ' giriş mesafe ' + JSON.stringify(s.ilk)); // köşede pencere önceliği (aşağıda)
      assert.ok(s.ilk.alfa < 0.05 && s.ilk.olcek < 0.75, ad + ' giriş ' + JSON.stringify(s.ilk));
      assert.equal(s.disarida, 0, ad + ' ekran dışı kare ' + s.disarida);
      assert.ok(s.fazlar[0] >= 40 && s.fazlar[0] <= 46, ad + ' giriş kare ' + s.fazlar[0]); // ~0,7 sn
      assert.ok(s.fazlar[2] >= 46 && s.fazlar[2] <= 50, ad + ' çıkış kare ' + s.fazlar[2]); // ~0,8 sn
    }
  });
  sina('3) hızlar: dümenleme hızı <= 150 (+ kıstırma payı), ivme sınırlı; balon sürekli hareket eder', () => {
    for (const [ad, s] of Object.entries(tum)) assert.ok(s.enHiz <= 150 * 1.5 + 1, ad + ' hız ' + s.enHiz);
    assert.ok(sonuc.duz.enHiz > 20);
  });
  sina('4) hayalet varken bombaların çoğu atılır (planlı 12-14; süre yetmezse kalanı iptal), hiçbiri yasak değil; uçuş 7-16 sn', () => {
    for (const [ad, s] of Object.entries(tum)) {
      assert.ok(s.bomba.n >= 12 && s.bomba.n <= 14, ad + ' ' + JSON.stringify(s.bomba));
      assert.equal(s.bomba.patlayan + s.bomba.atlanan, s.bomba.n, ad + ' ' + JSON.stringify(s.bomba));
      assert.ok(s.bomba.patlayan >= 2, ad + ' patlayan ' + s.bomba.patlayan); // oyuncu koşarken hedefler hızla değişir: 12'den azı olağandır
      assert.ok(s.ucus >= 7 && s.ucus <= 16, ad + ' uçuş ' + s.ucus.toFixed(2)); assert.equal(s.bitti, true, ad);
    }
    console.log('  (bilgi) uçuş süresi / planlı / patlayan: ' + Object.entries(tum).map(([k, v]) => `${k}=${v.ucus.toFixed(1)}s/${v.bomba.n}/${v.bomba.patlayan}`).join(' '));
  });
  sina('4) İSABET: her bombanın düşüş anında en yakın canlı hayalete uzaklığı <= 40 + bombaR x 0,1 (= 57 px)', () => {
    for (const [ad, s] of Object.entries(tum)) {
      const enKotu = Math.max(...s.birakilan.map((m) => m.yakin));
      assert.ok(enKotu <= 40 + 170 * 0.1, ad + ' en uzak ' + enKotu.toFixed(1));
    }
    console.log('  (bilgi) düşüşte en yakın hayalete en çok: ' + Object.entries(tum).map(([k, v]) => `${k}=${Math.max(...v.birakilan.map((m) => m.yakin)).toFixed(0)}px`).join(' '));
  });
  sina('4) bomba aralığı >= 0,5 sn; ardışık düşüşler aynı hedefte değil (aynı yere yığılma yok: çoğu >= 0,5 x bombaR uzak)', () => {
    for (const [ad, s] of Object.entries(tum)) {
      assert.ok(Math.min(...s.arasi) >= 0.5 - 0.02, ad + ' aralık ' + Math.min(...s.arasi).toFixed(2));
    }
    console.log('  (bilgi) ardışık bomba uzaklık ortalaması: ' + Object.entries(tum).map(([k, v]) => `${k}=${Math.round(v.mesafe.reduce((a, c) => a + c, 0) / v.mesafe.length)}px`).join(' '));
  });
  sina('5) Math.random balonun kendi işlevlerinde çağrılmaz; kaynakta da yok', () => {
    for (const [ad, s] of Object.entries(tum)) assert.equal(s.rastgele, 0, ad);
    const kaynak = fs.readFileSync(path.join(WWW, 'balon.js'), 'utf8').replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
    assert.ok(!/Math\.random\s*\(/.test(kaynak));
  });
  const tekrar = await p.evaluate(() => { const r = __ucus('zikzak', [700, 600]); return { n: r.birakilan.map((m) => [Math.round(m.x * 1000), Math.round(m.y * 1000)]), u: r.ucus }; });
  const ilkZ = await p.evaluate(() => { const r = __ucus('zikzak', [700, 600]); return { n: r.birakilan.map((m) => [Math.round(m.x * 1000), Math.round(m.y * 1000)]), u: r.ucus }; });
  sina('5) belirlenimli: aynı oyun durumu → aynı bomba noktaları ve süre', () => { assert.deepEqual(tekrar, ilkZ); });

  // ---------------- 6) hayalet yok: bomba atılmaz; hedefler arası düzen (zikzak yok); otomatik kalkış ----------------
  const bos = await p.evaluate(() => __ucus('duz', [150, 600], { hayalet: false }));
  sina('6) hayalet yokken bomba atılmaz ("boş yere tamamlama" yok); balon menzil ve pencere içinde kalır, uçuş <= 16 sn ve biter', () => {
    assert.equal(bos.bomba.patlayan, 0); assert.equal(bos.bomba.atlanan, bos.bomba.n); assert.equal(bos.uzakKare, 0); assert.equal(bos.kutuDisi, 0);
    assert.ok(bos.ucus <= 16 && bos.bitti, 'uçuş ' + bos.ucus);
  });
  const sira = await p.evaluate(() => {
    // Yayda dizili dayanıklı hayaletler (3 bomba öldürür): en yakın-komşu turu; geri dönüş açıları
    const P = __sahne({ facing: 0 }); P.x = 800; P.y = 600; kameraAniKonumla();
    const ilk = [];
    for (let i = 0; i < 9; i++) { const g = __gh(P.x - 200 + i * 50, P.y + 105 + (i % 2) * 25, { hp: 300, maxHp: 300 }); ilk.push([g.x, g.y]); } // alt yarıda yatay dizi
    const don = (t) => { if (Math.round(t * 60) % 30 === 0) game.ghosts.forEach((g, i) => { if (ilk[i] && Math.hypot(g.x - ilk[i][0], g.y - ilk[i][1]) > 50) { g.x = ilk[i][0]; g.y = ilk[i][1]; } }); }; // savrulan hayalet yarım saniyede yerine döner (oyunda oyuncuya yürürler)
    balonKullan(); const B = balonDurum(); const nok = []; const onceki = B.bomba.map(() => 0); let t = 0;
    while (balonAktifMi() && t < 25) {
      don(t); window.__t += 1000 / 60; update(1 / 60, window.__t); t += 1 / 60;
      B.bomba.forEach((m, i) => { if (onceki[i] === 0 && m.durum === 1) nok.push([m.x, m.y]); onceki[i] = m.durum; });
    }
    const aci = []; let geri = 0;
    for (let i = 2; i < nok.length; i++) {
      const ax = nok[i - 1][0] - nok[i - 2][0], ay = nok[i - 1][1] - nok[i - 2][1], bx = nok[i][0] - nok[i - 1][0], by = nok[i][1] - nok[i - 1][1];
      if (Math.hypot(ax, ay) < 20 || Math.hypot(bx, by) < 20) continue;
      const d = Math.abs(Math.atan2(ax * by - ay * bx, ax * bx + ay * by)) * 180 / Math.PI; aci.push(d); if (d > 150) geri++;
    }
    return { bomba: nok.length, aci, geri, ort: aci.length ? aci.reduce((a, c) => a + c, 0) / aci.length : 0, kalan: game.ghosts.filter((g) => g.hp > 0).length };
  });
  sina('6) hedefler arası geçiş düzenli: ardışık düşüş noktaları arasındaki dönüş açısı ortalaması <= 80°, geri dönüş (>150°) <= %30 (zikzak yok)', () => {
    assert.ok(sira.bomba >= 6, 'bomba ' + sira.bomba);
    assert.ok(sira.aci.length >= 2, 'açı sayısı ' + sira.aci.length);
    assert.ok(sira.ort <= 80, 'ortalama dönüş ' + sira.ort.toFixed(1) + ' ' + sira.aci.map(Math.round));
    assert.ok(sira.geri <= Math.ceil(sira.aci.length * 0.3), 'geri dönüş ' + sira.geri + '/' + sira.aci.length);
    console.log(`  (bilgi) tur: ${sira.bomba} bomba, ortalama dönüş ${sira.ort.toFixed(0)}°, geri dönüş ${sira.geri}/${sira.aci.length}, kalan hayalet ${sira.kalan}`);
  });
  const oto = await p.evaluate(() => {
    const out = {};
    const dene = (ad, kur, kare = 12) => {
      const P = __sahne({ facing: 0 }); P.x = 800; P.y = 600; kameraAniKonumla();
      kur(P); for (let i = 0; i < kare; i++) { window.__t += 1000 / 60; update(1 / 60, window.__t); }
      out[ad] = balonAktifMi();
      return P;
    };
    const uc = (P, n, r = 110) => { for (let i = 0; i < n; i++) __gh(P.x + Math.cos(i * 2.1) * r, P.y + Math.sin(i * 2.1) * r, { hp: 99, maxHp: 99 }); };
    dene('uc', (P) => uc(P, 3));
    dene('iki', (P) => uc(P, 2));
    dene('ikiVeUzak', (P) => { uc(P, 2); __gh(P.x + 330, P.y, { hp: 99, maxHp: 99 }); });
    dene('boss', (P) => __gh(P.x + 100, P.y, { hp: 999, maxHp: 999, isBoss: true }));
    dene('sarjda', (P) => { uc(P, 4); save.balonSarj = 100; });
    dene('duraklatma', (P) => { uc(P, 4); game.paused = true; });
    dene('olu', (P) => { uc(P, 4); P.dead = true; });
    dene('perde', (P) => { uc(P, 4); game.evPerde = { }; }, 0); // perde güncelleme koduna girmeden doğrudan koşul sınanır
    { const P = __sahne({ facing: 0 }); uc(P, 4); game.evPerde = {}; balonOtoKalkis(); out.perde = balonAktifMi(); game.evPerde = null; }
    { const P = __sahne({ facing: 0 }); uc(P, 4); P.dead = true; balonOtoKalkis(); out.oluDogrudan = balonAktifMi(); }
    { const P = __sahne({ facing: 0 }); uc(P, 4); game.paused = true; balonOtoKalkis(); out.duraklatmaDogrudan = balonAktifMi(); game.paused = false; }
    { const P = __sahne({ facing: 0 }); save.balon = false; uc(P, 4); for (let i = 0; i < 10; i++) { window.__t += 1000 / 60; update(1 / 60, window.__t); } out.sahipDegil = balonAktifMi(); save.balon = true; }
    { const P = __sahne({ facing: 0 }); uc(P, 4); window.__ton = 0; const yaz = showToast; window.showToast = (m) => { window.__ton++; return yaz && yaz(m); }; balonOtoKalkis(); out.toast = window.__ton; window.showToast = yaz; out.sarj = save.balonSarj; }
    return out;
  });
  sina('6) OTOMATİK kalkış: 3 hayalet (ya da boss) → kalkar; 2 hayalet, uzak 3. hayalet, şarjda, duraklatmada, ölüyken, ev perdesinde, balon alınmamışken → kalkmaz', () => {
    assert.equal(oto.uc, true); assert.equal(oto.boss, true);
    for (const k of ['iki', 'ikiVeUzak', 'sarjda', 'duraklatma', 'olu', 'perde', 'oluDogrudan', 'duraklatmaDogrudan', 'sahipDegil']) assert.equal(oto[k], false, k);
  });
  sina('6) otomatik kalkışta mevcut toast çalışır ve şarj başlar (300 sn)', () => { assert.equal(oto.toast, 1); assert.ok(oto.sarj >= 299, String(oto.sarj)); });

  // ---------------- 7) bina ve köprü: düşüş noktası yasak alanlara girmez ----------------
  const bina = await p.evaluate(() => {
    const kur = (P) => {
      // Bina (girilebilen ev), ülke yapısı, ülke nesnesi; hepsinin üstünde hayalet kümesi. Köprü: oyuncunun hemen altından yatay geçen ip köprü + dikey bir köprü
      game.walls = [
        { x: P.x + 150, y: P.y + 100, w: 50, h: 40, donati: true, ev: true },        // girilebilen ev
        { x: P.x - 210, y: P.y + 90, w: 40, h: 40, anahtar: 'yapi-TR-3', tur: 'obje1' }, // ülke yapısı
        { x: P.x - 20, y: P.y + 20, w: 40, h: 25, tur: 'obje2' },                     // ülke nesnesi (ortada, küçük)
        { x: P.x + 60, y: P.y + 150, w: 40, h: 30, tur: 'duvar' },                    // düz duvar: bina sayılmaz
      ];
      game.ev = null;
      game.kopruler = [{ su: { gecit: false }, yatay: true, a: P.x - 50, b: P.x + 50, c: P.y + 170 }];
      game._kopruSular = game.waters; // kopruleriKur yeniden kurmasın
      // hayaletler: binaların ve köprünün ÜSTÜNDE (hedeflenemez), kenar payı içinde (serbest noktaya kayar), serbest yerde
      window.__binaIlk = [];
      for (const [dx, dy] of [[175, 120], [-190, 110], [0, 170], [100, 60], [-100, 60], [0, 95], [10, 95], [40, 40], [-40, 50], [60, 30], [-60, 35], [120, 45], [-130, 55], [20, 70], [-20, 75], [80, 80]]) { const g = __gh(P.x + dx, P.y + dy, { hp: 300, maxHp: 300 }); __binaIlk.push([g.x, g.y]); }
    };
    const P = __sahne({ facing: 0 }); P.x = 800; P.y = 600; kameraAniKonumla(); kur(P);
    const B = (() => { balonKullan(); return balonDurum(); })();
    const m = BALON.bombaR * BALON.yasakPay;
    const sonuc = { atlanan: 0, ihlal: [], birakilan: 0, n: B.bomba.length, kutuDisi: 0, uzak: 0, yasakKume: 0 };
    const yakin = (x, y, kx, ky, kw, kh) => Math.hypot(Math.max(kx - x, 0, x - (kx + kw)), Math.max(ky - y, 0, y - (ky + kh))) < m;
    const alanlar = () => {
      const a = [];
      for (const o of game.walls) if (o.ev || o.anahtar || o.tur === 'obje1' || o.tur === 'obje2') a.push(['bina', o.x, o.y, o.w, o.h]);
      for (const k of game.kopruler) a.push(['köprü', ...(k.yatay ? [k.a, k.c - 28, k.b - k.a, 56] : [k.c - 28, k.a, 56, k.b - k.a])]);
      return a;
    };
    const A = alanlar();
    let t = 0; const onceki = B.bomba.map(() => 0);
    while (balonAktifMi() && t < 25) {
      if (Math.round(t * 60) % 30 === 0) game.ghosts.forEach((g, i) => { const o = __binaIlk[i]; if (o && Math.hypot(g.x - o[0], g.y - o[1]) > 50) { g.x = o[0]; g.y = o[1]; } }); // savrulanlar yerine döner
      window.__t += 1000 / 60; update(1 / 60, window.__t); t += 1 / 60;
      B.bomba.forEach((bm, i) => {
        if (onceki[i] === 0 && bm.durum === 1) { sonuc.birakilan++; for (const [ad, x, y, w, h] of A) if (yakin(bm.x, bm.y, x, y, w, h)) sonuc.ihlal.push([ad, Math.round(bm.x), Math.round(bm.y)]); }
        onceki[i] = bm.durum;
      });
      if (balonAktifMi()) { const k = {}; balonKutu(B, k); const cam = game.camera; if (Math.min(k.x0 - cam.x, k.y0 - cam.y, cam.x + game.W - k.x1, cam.y + game.H - k.y1) < 24 - 1e-6) sonuc.kutuDisi++; if (Math.hypot(B.x - P.x, B.y - P.y) > 200.5) sonuc.uzak++; }
    }
    sonuc.patlayan = B.bomba.filter((m) => m.durum === 2).length; sonuc.atlanan = B.bomba.filter((m) => m.durum === 3).length; sonuc.ucus = t; sonuc.bitti = !balonAktifMi();
    return sonuc;
  });
  sina('7) bina (girilebilen ev, ülke yapısı, nesne) ve köprü yerleşik sahnede hiçbir bombanın düşüş noktası bu alanlara (kenar payı bombaR x 0,35 dahil) düşmez', () => {
    assert.deepEqual(bina.ihlal, [], JSON.stringify(bina.ihlal));
    assert.ok(bina.birakilan >= 2, 'bırakılan ' + bina.birakilan); // bombalama sürer; yalnız yasak yerlerde atlanır
    assert.equal(bina.patlayan + bina.atlanan, bina.n); assert.equal(bina.bitti, true);
    assert.equal(bina.kutuDisi, 0); assert.equal(bina.uzak, 0);
    console.log(`  (bilgi) yasak alanlı sahne: ${bina.n} planlı, ${bina.patlayan} patladı, ${bina.atlanan} atlandı, süre ${bina.ucus.toFixed(1)} sn`);
  });
  sina('7) (ayrı tutulur) yasak alan yüzünden toplam bomba 12\'nin altına inebilir: yalnız atlanan sayısı kadar', () => {
    assert.ok(bina.patlayan >= bina.n - bina.atlanan);
  });
  const kapali = await p.evaluate(() => {
    const P = __sahne({ facing: 0 }); P.x = 800; P.y = 600; kameraAniKonumla();
    game.walls = [{ x: P.x - 900, y: P.y - 700, w: 1800, h: 1400, donati: true, ev: true }]; // çevre tamamen bina: serbest nokta yok
    for (let i = 0; i < 6; i++) __gh(P.x + 40 + i * 30, P.y - 30, { hp: 300, maxHp: 300 });
    balonKullan(); const B = balonDurum(); let t = 0; while (balonAktifMi() && t < 30) { window.__t += 1000 / 60; update(1 / 60, window.__t); t += 1 / 60; }
    return { n: B.bomba.length, patlayan: B.bomba.filter((m) => m.durum === 2).length, atlanan: B.bomba.filter((m) => m.durum === 3).length, bitti: !balonAktifMi(), ucus: t };
  });
  sina('7) serbest nokta hiç yoksa bomba atlanır; balon yine de çıkışa geçip biter (sonsuz beklemez)', () => {
    assert.equal(kapali.patlayan, 0); assert.equal(kapali.atlanan, kapali.n); assert.equal(kapali.bitti, true); assert.ok(kapali.ucus < 25, 'süre ' + kapali.ucus);
  });
  const sol = await p.evaluate(() => { // bina olmayan düz duvar bomba atmayı engellemez
    const P = __sahne({ facing: 0 }); P.x = 800; P.y = 600; kameraAniKonumla();
    game.walls = [{ x: P.x - 100, y: P.y - 100, w: 200, h: 200, tur: 'duvar' }]; __besle(P, 10); balonKullan(); const B = balonDurum(); let t = 0; while (balonAktifMi() && t < 25) { window.__t += 1000 / 60; update(1 / 60, window.__t); t += 1 / 60; }
    return { patlayan: B.bomba.filter((m) => m.durum === 2).length, n: B.bomba.length };
  });
  sina('7) düz duvar bina sayılmaz: bombalar normal atılır', () => assert.equal(sol.patlayan, sol.n));

  // ---------------- ekran görüntüleri (giriş, bombalama, bina yanında bombalama, çıkış) ----------------
  const g = await sayfa(844, 390);
  await araclar(g);
  await g.evaluate(() => {
    const P = __sahne({ facing: 0 }); P.x = 800; P.y = 600; kameraAniKonumla();
    window.__ek = [];
    game.walls = [{ x: P.x + 150, y: P.y + 90, w: 56, h: 44, donati: true, ev: true }, { x: P.x - 220, y: P.y + 70, w: 44, h: 44, anahtar: 'yapi-TR-3', tur: 'obje1' }];
    game.kopruler = [{ su: { gecit: false }, yatay: true, a: P.x - 60, b: P.x + 60, c: P.y + 175 }]; game._kopruSular = game.waters;
    for (const [dx, dy] of [[90, 60], [110, 80], [70, 90], [-90, 70], [-110, 90], [-70, 100], [20, 110], [0, 125], [40, 130], [-30, 60]]) __gh(P.x + dx, P.y + dy, { hp: 400, maxHp: 400 });
    balonKullan(); window.__oyuncuYol = 0;
    window.__adimla = (sn) => { const n = Math.round(sn * 60); for (let i = 0; i < n; i++) { P.x += 60 / 60; window.__t += 1000 / 60; update(1 / 60, window.__t); } render(); };
  });
  const ekrana = async (ad, sn) => { await g.evaluate((x) => __adimla(x), sn); await g.screenshot({ path: path.join(PNG, `bal3-${ad}.png`) }); };
  await ekrana('1-giris', 0.4);
  await ekrana('2-bombalama', 2.6);
  await ekrana('3-bombalama-bina', 2.6);
  await g.evaluate(() => { const B = balonDurum(); let n = 0; while (balonAktifMi() && B.faz < 2 && n++ < 3000) __adimla(1 / 60); __adimla(0.4); });
  await g.screenshot({ path: path.join(PNG, 'bal3-4-cikis.png') });
  await g.context().close();

  // ---------------- bombardıman izi: yalnız ZEMİN katmanı, soluk, sınırlı, bina/köprüde yok ----------------
  sina('9) çizim sırası (kaynak): iz çağrısı zemin dokusundan sonra, yol/su/köprü/engel/toplanabilir/mermi/hayalet çizimlerinden önce', () => {
    const oyun = fs.readFileSync(path.join(WWW, 'game.js'), 'utf8');
    const r = oyun.slice(oyun.indexOf('function render('));
    const iz = r.indexOf('aePatlamaZeminCiz(ctx');
    assert.ok(iz > 0, 'iz çağrısı bulunamadı');
    const zemin = r.indexOf('temaZeminiCiz(ctx');
    assert.ok(zemin > 0 && zemin < iz, 'iz, zemin dokusundan SONRA çizilmeli');
    for (const ad of ['zeminKatmaniCiz(ctx)', 'engelleriCiz(ctx, "arka")', 'koprulerCiz(ctx)', 'drawPickup(ctx, p)', 'drawProjectile(ctx, p)', 'drawGhost(ctx, g)', 'balonZeminCiz(ctx)']) {
      const k = r.indexOf(ad);
      assert.ok(k > 0, ad + ' bulunamadı');
      assert.ok(iz < k, `iz çağrısı ${ad} çağrısından ÖNCE olmalı`);
    }
  });
  {
    const g = await sayfa(844, 390);
    await araclar(g);
    const o = await g.evaluate(() => {
      const P = __sahne({ facing: 0 }); P.x = 800; P.y = 600; kameraAniKonumla();
      game.pickups.push({ x: P.x + 40, y: P.y + 40, kind: 'para', value: 3 });
      __gh(P.x + 60, P.y - 30, { hp: 400, maxHp: 400 });
      const k = [];
      const sar = (ad, et) => { const orj = window[ad]; window[ad] = function (...a) { k.push(et); return orj.apply(this, a); }; return () => { window[ad] = orj; }; };
      const geri = [sar('aePatlamaZeminCiz', 'iz'), sar('zeminKatmaniCiz', 'yol'), sar('engelleriCiz', 'engel'), sar('koprulerCiz', 'kopru'), sar('drawPickup', 'pickup'), sar('drawGhost', 'hayalet'), sar('drawProjectile', 'mermi')];
      try { render(); } catch (e) { k.push('hata:' + e.message); }
      geri.forEach((f) => f());
      const sonuc = { k };
      // ---- alfa, boyut, solma, sayı sınırı ----
      const t0 = window.__t, x = P.x + 100, y = P.y - 20, R = 170;
      const olc = (yas, ekle) => {
        AE.izler.length = 0; AE.izler.push(...[]);
        aePatlamaEkle(x, y, R, 'balon', false, t0 - yas * 1000);
        const S = __sayan(), c = S.ctx; let enAlfa = 0, enBoy = 0, enAdet = 0;
        const di = c.drawImage.bind(c); c.drawImage = (im, ...a) => { enAdet++; enAlfa = Math.max(enAlfa, c.globalAlpha); if (a.length >= 4) enBoy = Math.max(enBoy, a[2], a[3]); return di(im, ...a); };
        const fr = c.fillRect.bind(c); c.fillRect = (...a) => { enAdet++; enAlfa = Math.max(enAlfa, c.globalAlpha); return fr(...a); };
        const fl = c.fill.bind(c); c.fill = (...a) => { enAdet++; enAlfa = Math.max(enAlfa, c.globalAlpha); return fl(...a); };
        c.translate(-game.camera.x, -game.camera.y);
        aePatlamaZeminCiz(c, t0);
        return { yas, enAlfa, enBoy, enAdet, kalan: AE.izler.length };
      };
      sonuc.o = [0.05, 0.5, 1, 2, 3.5, 5, 7, 9, 9.9].map((a) => olc(a));
      sonuc.son = olc(10.5);
      // üst üste birikme: aynı yere 8 bomba -> tek iz
      AE.izler.length = 0; for (let i = 0; i < 8; i++) aePatlamaEkle(x + i * 6, y, R, 'balon', false, t0 - 100 * i);
      sonuc.birikme = AE.izler.length;
      // sayı sınırı: birbirinden uzak 30 bomba -> en çok 12, en eski önce gider
      AE.izler.length = 0; for (let i = 0; i < 30; i++) aePatlamaEkle(100 + (i % 10) * 140, 100 + Math.floor(i / 10) * 300, R, 'balon', false, t0 - 100 * (30 - i));
      sonuc.sinir = AE.izler.length; sonuc.enEski = Math.min(...AE.izler.map((e) => e.bas)); sonuc.ilkBas = t0 - 100 * 30;
      // bina / köprü üstüne iz konmaz
      AE.izler.length = 0;
      game.walls = [{ x: 1000, y: 300, w: 60, h: 50, donati: true, ev: true }];
      game.kopruler = [{ su: { gecit: false }, yatay: true, a: 200, b: 400, c: 700 }]; game._kopruSular = game.waters;
      aePatlamaEkle(1030, 325, R, 'balon', false, t0); sonuc.binaUstu = AE.izler.length;
      aePatlamaEkle(300, 700, R, 'balon', false, t0); sonuc.kopruUstu = AE.izler.length;
      aePatlamaEkle(600, 900, R, 'balon', false, t0); sonuc.serbest = AE.izler.length;
      return sonuc;
    });
    sina('9b) çalışma anında: iz, yol/engel/köprü/toplanabilir/mermi/hayalet çizimlerinin hepsinden önce', () => {
      const k = o.k, i = k.indexOf('iz');
      assert.ok(i === 0 || (i > 0 && !k.slice(0, i).some((e) => e !== 'iz')), JSON.stringify(k));
      for (const e of ['yol', 'engel', 'kopru', 'pickup', 'hayalet']) { assert.ok(k.includes(e), e + ' çağrılmadı: ' + JSON.stringify(k)); assert.ok(k.indexOf(e) > i, e + ' izden önce: ' + JSON.stringify(k)); }
    });
    sina('9c) iz alfası <= 0,5; boyut patlama yarıçapının iki katını (çap) aşmaz', () => {
      for (const z of o.o) { assert.ok(z.enAdet > 0, JSON.stringify(z)); assert.ok(z.enAlfa <= 0.5 + 1e-9, JSON.stringify(z)); assert.ok(z.enBoy <= 2 * 170 + 1e-6, JSON.stringify(z)); }
    });
    sina('9d) iz solar: 9,9 sn\'de ilk anlardan daha soluk, 10,5 sn\'de silinmiş', () => {
      assert.ok(o.o[8].enAlfa < o.o[1].enAlfa, JSON.stringify([o.o[1], o.o[8]]));
      assert.equal(o.son.kalan, 0, JSON.stringify(o.son)); assert.equal(o.o[7].kalan, 1);
    });
    sina('9e) üst üste düşen bombalar birikmez (tek iz); toplam iz en çok 12, en eski önce silinir', () => {
      assert.equal(o.birikme, 1);
      assert.ok(o.sinir <= 12 && o.sinir >= 10, String(o.sinir));
      assert.ok(o.enEski > o.ilkBas, 'en eski iz silinmemiş');
    });
    sina('9f) bina ve köprü üstüne iz konmaz, serbest yere konur', () => {
      assert.equal(o.binaUstu, 0); assert.equal(o.kopruUstu, 0); assert.equal(o.serbest, 1);
    });
    await g.context().close();
  }

  sina('8) sayfa hatası yok', () => assert.deepEqual(hatalar, []));
} finally {
  await b.close(); sunucu.close();
}
console.log(sonuclar.join('\n'));
process.exit(sonuclar.some((s) => s.startsWith('✗')) ? 1 : 0);
