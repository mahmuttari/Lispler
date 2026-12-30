// Hayalet Avcıları FIX4: (1) sıkışıp kalan hayaletler, (2) avcı kulenin altına/arkasına giriyor — çevrimdışı sınama.
// Kullanıcı (29 Kasım 2026): "Hayaletler hala sıkılıp kalıyor sıkıştıkları yerden bir şekilde kurtulup gelsinler" ve
// "karakter kulenin altına giriyor çözelim" (ekran: Dünya Turu Bölüm 5, üst üste iki kule, avcı alttaki kulenin çatısının ardında).
// Kök nedenler (ölçüm: düzeltme öncesi 6048 hayaletin %7,4'ü aynı 40 px içinde ≥ 5 sn kaldı):
//   H1 hayalet adımı eksen eksen: eğri engel biçiminde (3.13.0) iki eksen birden tıkanır, yüzey boyunca kayamaz;
//   H2 dolanma kör: engelin boyuna bakmadan 0,5-1,1 sn dik yürür, sonra yine dümdüz hedefe döner (yavaş hayalet engeli aşamaz);
//   H3 sıkışma sayacı salınan hayalette sıfırlanır: BFS ve kurtarma basamaklarına hiç çıkılmaz; kurtarma da ışınlamadır.
//   K1 Dünya Turu'nda dikey duvarın üst uç kulesi çarpışma kutusunun TAMAMEN üstünde çizilir (ayak izi yok); yatay/kare
//      duvarda uç kulelerinin dış yarısı kutunun dışındadır;
//   K2 örtme solması (ZEM3A) duvarda çarpışma kutusuna bakar: kutudan taşan kule avcıyı örtünce solmaz; bota hiç bakmaz.
// Sözleşme (üretim kodu): süzülen hayalette g._suzul doğrudur; duvarın çizilen kuleleri o.bicim._duvarYerlesim.kuleler
// ([x, y, w, h], duvarın yerel koordinatı) içindedir.
// Çalıştırma: node test/fix4.test.mjs   (Playwright + Chromium; ağ ve Firebase gerekmez; ~2 dk)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4' };
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;
const sonuclar = [];
function sina(ad, fn) {
  try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); }
}
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));

const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
const hatalar = [];
try {
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(() => {
    localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof yolculukHaritaKur === 'function' && typeof GORSEL_LISTESI === 'object', null, { timeout: 20000 });

  await p.evaluate(() => {
    const mulberry32 = (a) => () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    window.__mr = Math.random; window.__mulberry = mulberry32;
    // kur: {tur:'TR'} Dünya Turu | {bolum:n} klasik bölüm (yolculuk haritası) | {eski:n} 1600×1200 eski harita
    window.__kur = (kur) => {
      try { if (game.running) endGame(false); } catch (e) {}
      online.mode = kur.eski ? 'host' : null;
      if (kur.tur) startGame({ tur: true, ulke: ulkeKodla(kur.tur).sira });
      else { startGame(); game.level = kur.bolum || kur.eski; buildWalls(); buildWaters(); buildHazards(); }
      game.paused = true;
      game.ghosts = []; game.projectiles = []; game.enemyProjectiles = []; game.pickups = []; game.particles = []; game.effects = [];
      game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9; game.bossDefeated = false; game.levelTransitioning = false;
      game.player.hp = game.player.maxHp = 99; game.player.dead = false; game.player.invuln = 1e9; game.player.dusus = null;
      game.inputDir.x = 0; game.inputDir.y = 0; game.bot = null;
    };
    // Hayaletleri izleyerek oynatır. Takılma: oyuncuya ulaşmamış (≥ 70 px) hayaletin aynı 40 px'lik dairede kaldığı en uzun süre.
    // Işınlama: bir karede hızının üç katından (+6 px) uzun adım.
    window.__oynat = (liste, sure) => {
      const iz = new Map();
      for (const g of liste) iz.set(g, { ax: g.x, ay: g.y, t: 0, enT: 0, enX: g.x, enY: g.y, ulasti: -1, d0: Math.hypot(g.x - game.player.x, g.y - game.player.y), sp: g.speed, zipla: 0, suzul: 0, yakinT: -1 });
      const dt = 1 / 30, kare = Math.round(sure / dt), t0 = performance.now();
      let ms = 0;
      for (let i = 0; i < kare; i++) {
        game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9; game.player.invuln = 1e9; game.player.hp = 99; game.projectiles = []; // HIZ1: avcı yolda vurmasın, yalnız yol ölçülür
        const onc = liste.map((g) => [g.x, g.y, !!g.itme]);
        const a = performance.now(); update(dt, t0 + i * dt * 1000); ms += performance.now() - a;
        liste.forEach((g, k) => {
          const s = iz.get(g);
          if (!game.ghosts.includes(g)) return;
          const adim = Math.hypot(g.x - onc[k][0], g.y - onc[k][1]);
          // Patlama savurması (PTL2, g.itme: ör. ATS1 hayalet dinamiti) tasarım gereği ilk karelerde hızlı iter; ışınlanma sayılmaz
          if (!g.itme && !onc[k][2] && adim > Math.max(g.speed, 60) * dt * 3 + 6) { s.zipla = Math.max(s.zipla, adim); s.neden = { t: +(i * dt).toFixed(2), x0: Math.round(onc[k][0]), y0: Math.round(onc[k][1]), x: Math.round(g.x), y: Math.round(g.y), hiz: Math.round(g.speed), tip: g.type, suzul: !!g._suzul, cikis: g.cikis }; }
          if (g._suzul) s.suzul += dt;
          const dp = Math.hypot(g.x - game.player.x, g.y - game.player.y);
          if (s.yakinT < 0 && dp < s.d0 - 50) s.yakinT = (i + 1) * dt;
          if (dp < 70) { if (s.ulasti < 0) s.ulasti = (i + 1) * dt; s.ax = g.x; s.ay = g.y; s.t = 0; return; }
          if (g.cikis > 0) { s.ax = g.x; s.ay = g.y; s.t = 0; return; }
          if (Math.hypot(g.x - s.ax, g.y - s.ay) > 40) { s.ax = g.x; s.ay = g.y; s.t = 0; }
          else { s.t += dt; if (s.t > s.enT) { s.enT = s.t; s.enX = s.ax; s.enY = s.ay; } }
        });
      }
      return { ms, kare, iz: liste.map((g) => iz.get(g)) };
    };
    // Bir tarama senaryosu: bölge z (0: eski harita), tohum. Oyuncu bir engelin dibinde (çift tohum) ya da boş noktada.
    window.__sen = (kur, z, tohum, sure = 25, adet = 24) => { // HIZ1: hızlar ~1,8 kat düştü, aynı yol için süre 14 → 25 sn
      Math.random = mulberry32(tohum * 7919 + z * 131 + 17);
      __kur(kur);
      const rnd = mulberry32(tohum * 104729 + z * 31 + 5);
      let x0, x1;
      if (kur.eski) { x0 = 60; x1 = game.worldW - 60; }
      else {
        const d = game._yolculukDuzen;
        for (let i = 0; i < z - 1 && i < 6; i++) { game.kopruAcik[i] = true; game.bolgeTemiz[i + 1] = true; }
        if (z === 7) { x0 = d.arena.x0 + 40; x1 = d.arena.x1 - 40; }
        else { const zn = d.zones[z - 1]; x0 = zn.x0 + 20; x1 = Math.min(zn.gate.x0 - 20, (zn.gecitSol ?? zn.gate.x0) - 30); }
        game.bolge = z;
      }
      const ic = game.walls.filter((o, i) => i >= 4 && o.tur !== 'sinir' && o.x + o.w / 2 > x0 && o.x + o.w / 2 < x1);
      let px, py;
      if (ic.length && tohum % 2 === 0) {
        const o = ic[Math.floor(rnd() * ic.length)], k = Math.floor(rnd() * 4);
        px = k === 0 ? o.x - 30 : k === 1 ? o.x + o.w + 30 : o.x + o.w / 2; py = k === 2 ? o.y - 30 : k === 3 ? o.y + o.h + 30 : o.y + o.h / 2;
      } else { px = x0 + rnd() * (x1 - x0); py = 80 + rnd() * (game.worldH - 160); }
      const yer = freeSpot(px, py, game.player.r + 2);
      game.player.x = yer.x; game.player.y = yer.y;
      const ar = kur.eski ? undefined : { x0, x1, bolge: z };
      for (let i = 0; i < adet; i++) {
        spawnGhost(ar);
        if (i % 2) { // yarısı rastgele boş noktadan (patlama/itme sonrası her yerde olabilir)
          const g = game.ghosts[game.ghosts.length - 1];
          const q = freeSpot(x0 + rnd() * (x1 - x0), 60 + rnd() * (game.worldH - 120), g.r);
          g.x = q.x; g.y = q.y; g.cikis = 0;
        }
      }
      const r = __oynat(game.ghosts.slice(), sure);
      Math.random = window.__mr;
      return { px: Math.round(game.player.x), py: Math.round(game.player.y), ms: r.ms, kare: r.kare,
        hayalet: r.iz.map((s) => ({ enT: +s.enT.toFixed(1), x: Math.round(s.enX), y: Math.round(s.enY), ulasti: s.ulasti, d0: Math.round(s.d0), sp: Math.round(s.sp), zipla: Math.round(s.zipla), neden: s.neden })) };
    };
  });

  // ---------- 1) Tarama: klasik 12 bölüm, Dünya Turu'ndan 10 ülke, eski harita ----------
  const KURLAR = [];
  for (let n = 1; n <= 12; n++) KURLAR.push({ ad: `bölüm ${n}`, kur: { bolum: n }, senaryo: [[1 + (n % 6), 1], [7 - (n % 6), 2]] });
  for (const k of ['TR', 'JP', 'EG', 'BR', 'IN', 'US', 'GB', 'FR', 'CN', 'KE']) KURLAR.push({ ad: `tur ${k}`, kur: { tur: k }, senaryo: [[2, 2], [5, 1], [7, 2]] });
  for (const n of [2, 3, 5]) KURLAR.push({ ad: `eski ${n}`, kur: { eski: n }, senaryo: [[0, 1], [0, 2]] });
  let toplam = 0, takilan = 0, zip = 0, yakin = 0, yakinUlasan = 0, ms = 0, kare = 0;
  const ornek = [];
  for (const K of KURLAR) for (const [z, t] of K.senaryo) {
    const r = await p.evaluate(([kur, z, t]) => __sen(kur, z, t), [K.kur, z, t]);
    ms += r.ms; kare += r.kare;
    for (const h of r.hayalet) {
      toplam++;
      if (h.enT >= 5) { takilan++; if (ornek.length < 6) ornek.push(`${K.ad} b${z} t${t} (${h.x},${h.y}) ${h.enT} sn`); }
      if (h.zipla > 0) { zip++; console.log(`sıçrayan: ${K.ad} b${z} t${t} ${h.zipla} px ${JSON.stringify(h.neden)}`); }
      if (h.d0 / h.sp < 10.7) { yakin++; if (h.ulasti >= 0) yakinUlasan++; }
    }
  }
  console.log(`FIX4 tarama: ${toplam} hayalet; aynı 40 px'te ≥ 5 sn kalan ${takilan} (%${(100 * takilan / toplam).toFixed(1)}); ışınlanan ${zip}; ` +
    `yakından başlayıp ulaşan ${yakinUlasan}/${yakin}; update ortalaması ${(ms / kare).toFixed(3)} ms/kare (24 hayalet)`);
  sina(`tarama: ${toplam} hayaletin hiçbiri aynı yerde 5 sn kalmıyor`, () => { assert.equal(takilan, 0, `${takilan} takıldı: ${ornek.join('; ')}`); });
  sina('tarama: hiçbir hayalet ışınlanmıyor (kurtulma süzülerek)', () => { assert.equal(zip, 0, `${zip} hayalet bir karede sıçradı`); });
  sina('tarama: yakından başlayan hayaletlerin en az %95\'i 25 sn içinde avcıya ulaşıyor', () => {
    assert.ok(yakin > 300, `örnek az: ${yakin}`);
    assert.ok(yakinUlasan >= yakin * 0.95, `${yakinUlasan}/${yakin}`);
  });
  sina('performans: update ortalaması 24 hayaletle ≤ 1 ms/kare', () => { assert.ok(ms / kare <= 1, `${(ms / kare).toFixed(3)} ms`); });

  // ---------- 2) Kapalı cep ve duvar içi: hayalet süzülerek kurtulur ----------
  const cep = await p.evaluate(() => {
    Math.random = __mulberry(42);
    __kur({ bolum: 6 });
    // Başlangıç alanında dört duvarla kapalı bir cep (iç boşluk 100×100); oyuncu 260 px sağında
    const cx = 250, cy = 500;
    const yeni = [[cx - 80, cy - 80, 160, 30], [cx - 80, cy + 50, 160, 30], [cx - 80, cy - 80, 30, 160], [cx + 50, cy - 80, 30, 160]]
      .map(([x, y, w, h]) => ({ x, y, w, h }));
    game.walls = game.walls.concat(yeni);
    game.player.x = cx + 260; game.player.y = cy;
    spawnGhost({ x0: 60, x1: 440, bolge: 1 }); const g = game.ghosts[0];
    g.x = cx; g.y = cy; g.cikis = 0; g._yumusakBas = 0;
    const kapali = [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([a, c]) => collidesWalls(cx + a * 45, cy + c * 45, g.r));
    const r1 = __oynat([g], 16).iz[0];
    // Duvarın içinde kalan hayalet (ör. köprü kapanınca, itmeyle): bölgedeki ilk büyük engelin ortası
    __kur({ bolum: 6 });
    const o = game.walls.find((q, i) => i >= 4 && q.tur !== 'sinir' && !q.yuva && !q.donati && q.w > 70 && q.h > 70 && q.x > 600);
    game.player.x = o.x - 220; game.player.y = o.y + o.h / 2;
    const yer = freeSpot(game.player.x, game.player.y, 24); game.player.x = yer.x; game.player.y = yer.y;
    spawnGhost({ x0: 520, x1: 1400, bolge: 1 }); const h = game.ghosts[0];
    h.x = o.x + o.w / 2; h.y = o.y + o.h / 2; h.cikis = 0; h._yumusakBas = 0;
    const icinde = collidesWalls(h.x, h.y, h.r);
    const r2 = __oynat([h], 16).iz[0];
    Math.random = window.__mr;
    return { kapali, r1, icinde, r2 };
  });
  sina('kapalı cepteki hayalet en geç 3 sn\'de süzülmeye başlar, ışınlanmadan avcıya ulaşır', () => {
    assert.ok(cep.kapali, 'cep kapalı değil (sınama kurulumu)');
    assert.ok(cep.r1.suzul > 0, 'g._suzul hiç doğru olmadı');
    assert.ok(cep.r1.yakinT >= 0 && cep.r1.yakinT <= 3.6, `50 px yaklaşma ${cep.r1.yakinT} sn`);
    assert.equal(cep.r1.zipla, 0, `sıçrama ${cep.r1.zipla} px`);
    assert.ok(cep.r1.ulasti >= 0, 'avcıya ulaşamadı');
  });
  sina('duvarın içinde kalan hayalet ışınlanmaz, süzülerek çıkar ve avcıya ulaşır', () => {
    assert.ok(cep.icinde, 'hayalet duvarın içinde değil (sınama kurulumu)');
    assert.equal(cep.r2.zipla, 0, `sıçrama ${cep.r2.zipla} px`);
    assert.ok(cep.r2.yakinT >= 0 && cep.r2.yakinT <= 3, `50 px yaklaşma ${cep.r2.yakinT} sn`);
    assert.ok(cep.r2.ulasti >= 0, 'avcıya ulaşamadı');
  });

  // ---------- 3) Kule: ayak izi kutunun içinde; arkasındaki avcı ve bot görünür ----------
  await p.evaluate(() => {
    // Varlığın görünen pikseli: çizimli ve çizimsiz karenin farkı (68×92 kutuda)
    window.__fark = (v, ad) => {
      const c = game.ctx.canvas, s = c.width / game.W;
      const kutu = [Math.round((v.x - game.camera.x - 34) * s), Math.round((v.y - game.camera.y - 62) * s), Math.round(68 * s), Math.round(92 * s)];
      const al = () => { render(); return game.ctx.getImageData(kutu[0], kutu[1], kutu[2], kutu[3]).data; };
      const a = al(); const g = window[ad]; window[ad] = () => {}; const c2 = al(); window[ad] = g;
      let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - c2[i]) + Math.abs(a[i + 1] - c2[i + 1]) + Math.abs(a[i + 2] - c2[i + 2]) > 24) n++;
      return n;
    };
    window.__yerles = (x, y) => { game.player.invuln = 0; game.player.x = x; game.player.y = y; kameraAniKonumla(); };
    // Resmi çarpışma kutusunun üstüne en az 30 px taşan duvar/objeler ve arkalarındaki en alt serbest nokta
    window.__uzunlar = () => {
      const out = [];
      game.walls.forEach((o, i) => {
        if (i < 4 || o.tur === 'sinir' || o.yuva || o.donati || o.gecit) return;
        const tur = o.tur === 'obje1' || o.tur === 'obje2' ? o.tur : 'duvar';
        const k = yolculukCizilenKutu(o, tur, o.tema);
        if (o.y - k.y < 30) return;
        const x = o.x + o.w / 2;
        for (let y = o.y - 4; y > k.y + 10; y -= 4) {
          if (!collidesWalls(x, y, game.player.r) && !(typeof kopruluSuCarpar === 'function' && kopruluSuCarpar(x, y, game.player.r))) { out.push({ i, tur, x, y, w: Math.round(o.w), h: Math.round(o.h) }); break; }
        }
      });
      return out;
    };
  });
  const cizdir = async () => { for (let k = 0; k < 8; k++) { await p.evaluate(() => render()); await bekle(60); } }; // solma otursun
  let enKotu = 1, enKotuAd = '', enKotuBot = 1, enKotuBotAd = '', kuleSay = 0, uzunSay = 0;
  const ayakDisi = [];
  for (const kod of ['GB', 'EG', 'TR', 'US', 'JP', 'CN', 3, 7]) {
    const kur = typeof kod === 'number' ? { bolum: kod } : { tur: kod };
    await p.evaluate((kur) => { __kur(kur); for (let i = 0; i < 6; i++) game.kopruAcik[i] = true; }, kur);
    await bekle(1500); // görseller yüklensin
    // a) kulelerin ayak izi (alt %30, orta %80) çarpışma kutusunun içinde (±6 px)
    const ayak = await p.evaluate(() => {
      const out = { kule: 0, disari: [], kayitsiz: 0 };
      game.walls.forEach((o, i) => {
        if (i < 4 || o.tur !== 'duvar' || o.donati || o.yuva || o.gecit || typeof o.tema !== 'string') return;
        engelResmi(o);
        const Y = o.bicim && o.bicim._duvarYerlesim;
        if (!Y || !Array.isArray(Y.kuleler)) { out.kayitsiz++; return; }
        for (const [x, y, w, h] of Y.kuleler) {
          out.kule++;
          const ax0 = x + w * 0.1, ax1 = x + w * 0.9, ay0 = y + h * 0.7, ay1 = y + h;
          if (ax0 < -6 || ax1 > o.w + 6 || ay0 < -6 || ay1 > o.h + 6) out.disari.push(`${Math.round(o.w)}x${Math.round(o.h)} kule [${[x, y, w, h].map(Math.round)}]`);
        }
      });
      return out;
    });
    kuleSay += ayak.kule;
    if (ayak.kayitsiz) ayakDisi.push(`${kod}: ${ayak.kayitsiz} duvarda kule kaydı yok`);
    for (const d of ayak.disari.slice(0, 3)) ayakDisi.push(`${kod}: ${d}`);
    // b) uzun nesnenin arkasındaki avcı ve bot görünür (açık alandaki görünümün en az %45'i)
    const adaylar = await p.evaluate(() => __uzunlar());
    uzunSay += adaylar.length;
    const ref = await p.evaluate(() => { const s = yolculukBaslangic(); __yerles(s.x, s.y); return __fark(game.player, 'oyuncuCiz'); });
    for (const a of adaylar) {
      await p.evaluate((a) => __yerles(a.x, a.y), a); await cizdir();
      const oran = await p.evaluate(() => __fark(game.player, 'oyuncuCiz')) / ref;
      if (oran < enKotu) { enKotu = oran; enKotuAd = `${kod} ${a.tur} ${a.w}x${a.h}`; }
    }
    // Bot: yalnız ilk iki uzun duvarda (avcı 70 px yanında, bot kulenin arkasında)
    for (const a of adaylar.filter((q) => q.tur === 'duvar').slice(0, 2)) {
      const var_ = await p.evaluate((a) => {
        const yan = [a.x - 70, a.x + 70].find((x) => !collidesWalls(x, a.y, game.player.r));
        if (yan === undefined) return null;
        __yerles(yan, a.y); spawnBot();
        if (!game.bot) return null;
        game.bot.x = a.x; game.bot.y = a.y;
        return true;
      }, a);
      if (!var_) continue;
      const refBot = await p.evaluate((a) => { const b = game.bot, x = b.x, y = b.y, s = yolculukBaslangic(); const px = game.player.x, py = game.player.y; __yerles(s.x - 70, s.y); b.x = s.x; b.y = s.y; const n = __fark(b, 'drawBot'); __yerles(px, py); b.x = x; b.y = y; return n; }, a);
      await cizdir();
      const oran = await p.evaluate(() => __fark(game.bot, 'drawBot')) / refBot;
      if (oran < enKotuBot) { enKotuBot = oran; enKotuBotAd = `${kod} ${a.w}x${a.h}`; }
      await p.evaluate(() => { game.bot = null; });
    }
  }
  console.log(`FIX4 kule: ${kuleSay} kule, ${uzunSay} uzun nesne; arkadaki avcının en düşük görünürlüğü %${Math.round(enKotu * 100)} (${enKotuAd}), botun %${Math.round(enKotuBot * 100)} (${enKotuBotAd})`);
  sina(`kule ayak izi çarpışma kutusunun içinde (${kuleSay} kule)`, () => {
    assert.ok(kuleSay >= 35, /* TTR1: dar duvarda iki yerine tek kule: 42 -> 37 */ `yalnız ${kuleSay} kule kaydı`);
    assert.deepEqual(ayakDisi, []);
  });
  sina(`uzun nesnenin arkasındaki avcı görünür (${uzunSay} nesne, en az %45)`, () => {
    assert.ok(uzunSay >= 30, `yalnız ${uzunSay} uzun nesne`);
    assert.ok(enKotu >= 0.45, `%${Math.round(enKotu * 100)}: ${enKotuAd}`);
  });
  sina('kulenin arkasındaki bot görünür (en az %45)', () => {
    assert.ok(enKotuBotAd, 'bot ölçülemedi');
    assert.ok(enKotuBot >= 0.45, `%${Math.round(enKotuBot * 100)}: ${enKotuBotAd}`);
  });

  sina('sayfa hatası yok', () => { assert.deepEqual(hatalar, []); });
} catch (e) {
  sonuclar.push(`✗ akış yarıda kaldı: ${e.message.split('\n')[0]}`);
} finally {
  await b.close();
  sunucu.close();
}
sonuclar.forEach((s) => console.log(s));
const kalan = sonuclar.filter((s) => s.startsWith('✗'));
assert.equal(kalan.length, 0, `${kalan.length} sınama başarısız`);
console.log(`TAMAM: ${sonuclar.length} sınama`);
