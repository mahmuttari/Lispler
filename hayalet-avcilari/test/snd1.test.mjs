// Hayalet Avcıları: SND1 — haritada sandıklar (SANDIK-SARTNAME §8 test tablosu; para değerleri EV-SARTNAME §0).
// Yolculuk haritasında bölüm başına 2 sandık (biri 1-3., biri 4-6. bölgede), yeri bölüm + ülkeden tohumlu; içerik tuzlu tek
// çekiliş; bulunan silah save.bulunanSilah'ta (sahip olunmaz), çantadan süreli kullanılır; çevrimiçinde state.sd maskesi ve
// "sandik" olayı. Ev işinin game.js kancaları (game.evPerde) da evsiz sınanır.
// SND3 (SND3-SARTNAME §8 madde 13): sandık boyu türden (kutu en büyük türle denenir), para max(5, 2·L) × tür katsayısı, tek ganimet
// varsayımı "orta türde, tek ganimetli" tuzla sınanır; çoklu ganimet, türler ve boss sandıkları test/snd3.test.mjs'te.
// Çalıştırma: node test/snd1.test.mjs   (Playwright + Chromium; ağ ve Firebase gerekmez)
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
try {
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(() => {
    localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  const hazir = () => p.waitForFunction(() => typeof gorsel === 'function' && !!gorsel('ui-can-cubugu') && typeof sandikGanimet === 'function', null, { timeout: 20000 });
  await p.goto(adres, { waitUntil: 'load' });
  await hazir();
  // Temiz tek kişilik oyun, döngü durdurulmuş (update/sandikGuncelle elle çağrılır)
  const temiz = `startGame(); _donguNo++; game.ghosts = []; game.spawnTimer = 1e9; game.player.invuln = 1e9;`;

  // Tuz arama yardımcısı (sayfada): sandık i orta türde ve tek ganimetliyken ganimeti istenen tür (null: herhangi) olan ilk save.sandikSayac
  const tuzBul = `(i, tur) => { const b = game.sandiklar.find((s) => s.i === i).bolge, u = yolculukUlkeKodu();
    for (let t = 1; t <= 60000; t++) { const z = String(t);
      if (sandikTuru(i, z, game.level, u, b) === 'orta' && sandikGanimetSayisi(i, z, game.level, u, b) === 1 && (!tur || sandikGanimet(i, z, game.level, u, b, 0).tur === tur)) return t; }
    return null; }`;

  // (1) + (2): L1-20 klasik + 5 ülke; her haritada iki kurulum karşılaştırılır, yasak alanlar ve çizilen kutular denetlenir
  const KURLAR = [...Array.from({ length: 20 }, (_, i) => ({ bolum: i + 1 })), ...['TR', 'JP', 'EG', 'BR', 'IN'].map((u) => ({ tur: u }))];
  const haritalar = [];
  for (const kur of KURLAR) {
    haritalar.push(await p.evaluate(({ kur, temiz }) => {
      eval(temiz);
      const kurBolum = () => { if (kur.tur) { buildWalls(); buildWaters(); buildHazards(); } else { game.level = kur.bolum; buildWalls(); buildWaters(); buildHazards(); } };
      if (kur.tur) { startGame({ tur: true, ulke: ulkeKodla(kur.tur).sira }); _donguNo++; }
      kurBolum();
      const ilk = JSON.stringify(game.sandiklar.map((s) => [s.i, s.bolge, s.x, s.y]));
      kurBolum();
      const ikinci = JSON.stringify(game.sandiklar.map((s) => [s.i, s.bolge, s.x, s.y]));
      const ad = kur.tur || `bölüm ${kur.bolum}`;
      const sorun = [];
      // Çizilen kutular (UST1 kuralları: duvar/obje yolculukCizilenKutu, süs kendi kutusu, yuva ± 1,1 r, göl + 4, diken + 3, lav)
      const temaK = (typeof turUlkesi === 'function' && turUlkesi()) ? turUlkesi().kod : ((game.level - 1) % 6 + 6) % 6;
      const kutular = [];
      game.walls.forEach((o, i) => {
        if (i < 4 || o.gecit || o.tur === 'sinir') return;
        kutular.push(['duvar', o.yuva ? { x: o.x, y: o.y, w: o.w, h: o.h } : yolculukCizilenKutu(o, o.tur === 'obje1' || o.tur === 'obje2' ? o.tur : 'duvar', temaK)]);
      });
      for (const q of game._yolculukDonatilar || []) kutular.push(['süs', { x: q.x - q.w / 2, y: q.y - q.h / 2, w: q.w, h: q.h }]);
      for (const yv of game.yuvalar || []) { const r = yv.r || 32; kutular.push(['yuva', { x: yv.x - r * 1.1, y: yv.y - r * 1.1, w: r * 2.2, h: r * 2.2 }]); }
      for (const o of game.waters || []) kutular.push(['su', { x: o.x - 4, y: o.y - 4, w: o.w + 8, h: o.h + 8 }]);
      for (const o of game.spikes || []) kutular.push(['diken', { x: o.x - 3, y: o.y - 3, w: o.w + 6, h: o.h + 6 }]);
      for (const o of game.lavas || []) kutular.push(['lav', o]);
      const kes = (a, c) => Math.min(a.x + a.w, c.x + c.w) - Math.max(a.x, c.x) > 4 && Math.min(a.y + a.h, c.y + c.h) - Math.max(a.y, c.y) > 4;
      for (const s of game.sandiklar) {
        const k = sandikCizilenKutu(s.x, s.y);
        for (const [tip, c] of kutular) if (kes(k, c)) sorun.push(`${ad} i${s.i} × ${tip} @${Math.round(c.x)},${Math.round(c.y)}`);
        for (const yv of game.yuvalar || []) {
          const ag = yolculukYuvaAgzi(yv);
          if (Math.hypot(ag.x - s.x, ag.y - s.y) < 120) sorun.push(`${ad} i${s.i} yuva ağzına ${Math.round(Math.hypot(ag.x - s.x, ag.y - s.y))} px`);
        }
        // Yürünebilir ve bölgenin çıkışından ulaşılır (yol garantisi ve UST1 ağı sonrası)
        const z = game._yolculukDuzen.zones[s.bolge - 1];
        if (!yolculukYuruyebilir(s.x, s.y, 22)) sorun.push(`${ad} i${s.i} yürünemez`);
        else if (!yolculukBolgedeUlasir(z.gate.x0 - 70, z.gate.cy, s.x, s.y, z.x0, z.gate.x0 + 20)) sorun.push(`${ad} i${s.i} ulaşılamaz`);
      }
      if (game.sandiklar.length === 2) {
        const d = Math.hypot(game.sandiklar[0].x - game.sandiklar[1].x, game.sandiklar[0].y - game.sandiklar[1].y);
        if (d < 400) sorun.push(`${ad} sandık arası ${Math.round(d)}`);
      }
      // Sandıksız kurulum: duvarlar ve süsler birebir aynı
      // Ev (EV2) kuralı gereği sandıklardan uzak durur, yeri sandıklara bağlıdır: karşılaştırma evsiz; evden önceki yerleşimi ev1 (3) sınar
      const imza = () => JSON.stringify([game.walls.filter((o) => !o.ev).map((o) => [o.x, o.y, o.w, o.h]),(game._yolculukDonatilar || []).map((q) => [q.tur, q.x, q.y])]);
      const sandikli = imza();
      SANDIK.adet = 0; kurBolum();
      const sandiksizAdet = game.sandiklar.length, sandiksiz = imza();
      SANDIK.adet = 2; kurBolum();
      return { ad, n: game.sandiklar.length, bolgeler: game.sandiklar.map((s) => [s.i, s.bolge]), ayni: ilk === ikinci, sorun,
        sandiksizAdet, ayniHarita: sandikli === sandiksiz };
    }, { kur, temiz }));
  }
  await sina(`SND1 (1) yerleşim belirlenimli; ${haritalar.length} haritada 2 sandık, biri bölge 1-3, biri 4-6`, async () => {
    for (const h of haritalar) {
      assert.ok(h.ayni, `${h.ad}: iki kurulumda konum farklı`);
      assert.equal(h.n, 2, `${h.ad}: ${h.n} sandık`);
      assert.deepEqual(h.bolgeler.map(([i]) => i), [0, 1], `${h.ad}: sıra ${JSON.stringify(h.bolgeler)}`);
      assert.ok(h.bolgeler[0][1] >= 1 && h.bolgeler[0][1] <= 3 && h.bolgeler[1][1] >= 4 && h.bolgeler[1][1] <= 6, `${h.ad}: bölgeler ${JSON.stringify(h.bolgeler)}`);
    }
  });
  await sina('SND1 (2) çizilen kutular, yuva ağzı, sandık arası; sandıksız kurulumla duvar ve süsler aynı', async () => {
    const sorun = haritalar.flatMap((h) => h.sorun);
    assert.equal(sorun.length, 0, sorun.slice(0, 4).join(' | '));
    for (const h of haritalar) {
      assert.equal(h.sandiksizAdet, 0, `${h.ad}: SANDIK.adet 0 iken sandık var`);
      assert.ok(h.ayniHarita, `${h.ad}: sandık duvar/süs yerleşimini değiştirdi`);
    }
  });

  // (3) Olasılıklar
  await sina('SND1 (3) 20.000 tuzda olasılıklar tabloya uyar (± 1,5 puan); efsane silahların %3,4\'ü (fiyat formülü)', async () => {
    const r = await p.evaluate(() => {
      const say = {}; let efsane = 0, silah = 0;
      const N = 20000;
      for (let t = 0; t < N; t++) {
        const g = sandikGanimet(0, String(t), 3, '-', 2);
        say[g.tur] = (say[g.tur] || 0) + 1;
        if (g.tur === 'silah') { silah++; if (g.efsane) efsane++; }
      }
      return { say, N, efsane, silah, tablo: SANDIK.olasilik };
    });
    const satir = [];
    for (const [tur, bek] of r.tablo) {
      const yuzde = ((r.say[tur] || 0) / r.N) * 100;
      satir.push(`${tur} ${yuzde.toFixed(1)}`);
      assert.ok(Math.abs(yuzde - bek * 100) <= 1.5, `${tur} %${yuzde.toFixed(2)} (beklenen %${(bek * 100).toFixed(0)})`);
    }
    const ef = (r.efsane / r.silah) * 100;
    assert.ok(Math.abs(ef - 3.36) <= 1.5, `efsane payı %${ef.toFixed(2)}`);
  });

  // (4) İçerik tohumlu
  await sina('SND1 (4) aynı tuz → aynı sonuç (Math.random sahte olsa da); tuz değişince ganimet değişir', async () => {
    const r = await p.evaluate(() => {
      const a = JSON.stringify(sandikGanimet(0, '123', 1, '-', 1));
      const b = JSON.stringify(sandikGanimet(0, '123', 1, '-', 1));
      const orj = Math.random; Math.random = () => 0.999;
      const c = JSON.stringify(sandikGanimet(0, '123', 1, '-', 1));
      Math.random = orj;
      const turler = new Set();
      for (let t = 1; t <= 200; t++) turler.add(sandikGanimet(0, String(t), 1, '-', 2).tur);
      return { a, b, c, turler: [...turler] };
    });
    assert.equal(r.a, r.b);
    assert.equal(r.a, r.c);
    assert.ok(r.turler.length >= 3, r.turler.join(','));
  });

  // (5) Açma
  await sina('SND1 (5) 0,7 sn kapalı, 0,9 sn açık; uzaklaşınca ilerleme 0; ikinci kez ganimet yok; seyirci açamaz', async () => {
    const r = await p.evaluate(({ temiz, tuzBul }) => {
      eval(temiz);
      save.sandikSayac = eval(tuzBul)(0, null); // sandık 0: orta türde, tek ganimetli
      const s0 = game.sandiklar[0], s1 = game.sandiklar[1];
      game.player.x = s0.x + 20; game.player.y = s0.y;
      const n0 = game.pickups.length;
      for (let k = 0; k < 7; k++) sandikGuncelle(0.1);
      const kapali07 = !s0.acik;
      sandikGuncelle(0.1); sandikGuncelle(0.1);
      const acik09 = s0.acik, pikap = game.pickups.length - n0, ganimet = game.pickups[game.pickups.length - 1];
      game.player.x = s1.x; game.player.y = s1.y;
      for (let k = 0; k < 5; k++) sandikGuncelle(0.1);
      const ara = s1.ilerleme;
      game.player.x += 200;
      sandikGuncelle(0.1);
      const sifir = s1.ilerleme;
      const n1 = game.pickups.length, ikinci = sandikAc(0);
      for (let k = 0; k < 5; k++) sandikGuncelle(0.1); // açık sandığın yanında yeniden durmak da ganimet vermez
      game.player.x = s0.x; game.player.y = s0.y;
      for (let k = 0; k < 12; k++) sandikGuncelle(0.1);
      const n2 = game.pickups.length;
      game.player.dead = true; game.player.x = s1.x; game.player.y = s1.y;
      for (let k = 0; k < 20; k++) sandikGuncelle(0.1);
      const seyirci = s1.acik;
      game.player.dead = false;
      const inis = sandikInisNoktalari(s0, 1, sandikTuz())[0];
      return { kapali07, acik09, pikap, ara, sifir, ikinci, n1, n2, seyirci, omur: ganimet && ganimet.life, inis, yer: ganimet && [ganimet.x, ganimet.y],
        uzak: ganimet && Math.hypot(ganimet.x - s0.x, ganimet.y - s0.y) };
    }, { temiz, tuzBul });
    assert.ok(r.kapali07, '0,7 sn sonra açık');
    assert.ok(r.acik09, '0,9 sn sonra kapalı');
    assert.equal(r.pikap, 1, 'ganimet pikabı');
    assert.equal(r.omur, 20);
    assert.deepEqual(r.yer, [r.inis.x, r.inis.y], 'ganimet iniş noktasında değil');
    if (r.inis.yedek === 2) assert.equal(Math.round(r.uzak), 34); else assert.ok(r.uzak <= 92.01 && (r.inis.yedek !== 0 || r.uzak >= 45.99), `iniş uzaklığı ${r.uzak}`);
    assert.ok(r.ara > 0.4, `ilerleme ${r.ara}`);
    assert.equal(r.sifir, 0, 'uzaklaşınca ilerleme');
    assert.equal(r.ikinci, null); assert.equal(r.n2, r.n1, 'ikinci ganimet');
    assert.equal(r.seyirci, false, 'seyirci açtı');
  });

  // (6) Para sınırı (EV-SARTNAME §0 ve §4)
  await sina('SND1 (6) para max(5, 2·L): 5 · 10 · 20 · 40 (ev 8 · 15 · 30 · 60); en kötü ek para (2 orta sandık + ev, tek ganimet) gelirin %10\'undan az; bütün bütçe snd3 (9)', async () => {
    const r = await p.evaluate(() => {
      const L = [1, 5, 10, 20], gelir = { 1: 300, 5: 500, 10: 1126, 20: 3514 };
      const o = Object.fromEntries(SANDIK.olasilik), enKotuPay = o.para + SANDIK.telafiOran * (o.kalp + o.esya + o.silah); // kalp, eşya, silah çeyrek paraya döner
      return {
        para: L.map((l) => sandikParaMiktari(l, 0)), ev: L.map((l) => sandikParaMiktari(l, 2)),
        kotu: L.map((l) => ({ l, ek: enKotuPay * (2 * sandikParaMiktari(l, 0) + sandikParaMiktari(l, 2)), gelir: gelir[l] })),
        telafi: L.map((l) => sandikTelafi(l, 0)),
      };
    });
    assert.deepEqual(r.para, [5, 10, 20, 40]);
    assert.deepEqual(r.ev, [8, 15, 30, 60]);
    const sinir = { 1: 25, 5: 49, 10: 97, 20: 194 }; // SND3-SARTNAME §5 en kötü satırı (bütün sandıklar için; burada yalnız 2 orta + ev)
    for (const k of r.kotu) {
      assert.ok(k.ek <= sinir[k.l] + 0.5, `L${k.l} en kötü ek para ${k.ek.toFixed(1)} > ${sinir[k.l]}`);
      assert.ok(k.ek <= k.gelir * 0.10, `L${k.l} ${(k.ek / k.gelir * 100).toFixed(1)}% > %10`);
    }
    assert.deepEqual(r.telafi, [1, 3, 5, 10]);
  });


  // (7) Güç beklemesi
  await sina('SND1 (7) güç açıkken ve bitişten 5 sn sonra güç sandığı → elmas; 21 sn sonra → yıldız', async () => {
    const r = await p.evaluate(({ temiz, tuzBul }) => {
      eval(temiz);
      const bul = eval(tuzBul), tuz = bul(0, 'guc');
      if (tuz === null) return { tuz };
      save.sandikSayac = tuz;
      const s0 = game.sandiklar[0], sonuc = [];
      activatePower(game.player.charKey);
      sonuc.push(sandikAc(0).kind);
      game.player.power = null; game.gucBitis = performance.now() - 5000; s0.acik = false;
      sonuc.push(sandikAc(0).kind);
      game.gucBitis = performance.now() - 21000; s0.acik = false;
      sonuc.push(sandikAc(0).kind);
      return { tuz, sonuc };
    }, { temiz, tuzBul });
    assert.ok(r.tuz !== null, 'güç tuzu yok');
    assert.deepEqual(r.sonuc, ['elmas', 'elmas', 'guc']);
  });

  // (8) Kalp ve stok dönüşümleri
  await sina('SND1 (8) can tamken kalp → telafi parası; stok 9 iken eşya → telafi; stok 8 iken → 9', async () => {
    const r = await p.evaluate(({ temiz, tuzBul }) => {
      eval(temiz);
      const bul = eval(tuzBul), tuz = bul(0, 'kalp');
      if (tuz === null) return { tuz };
      save.sandikSayac = tuz;
      const s0 = game.sandiklar[0];
      game.player.hp = game.player.maxHp;
      const tam = sandikAc(0);
      s0.acik = false; game.player.hp = 1;
      const eksik = sandikAc(0);
      game.player.hp = game.player.maxHp;
      const stok = ensureAmmoStock(game.player.charKey), k = Object.keys(WEAPONS)[0], eski = stok[k];
      stok[k] = 9;
      const para0 = game.runPara;
      collectPickup({ kind: 'esya', value: 0, x: game.player.x, y: game.player.y });
      const dokuz = stok[k], telafi = game.runPara - para0;
      stok[k] = 8;
      collectPickup({ kind: 'esya', value: 0, x: game.player.x, y: game.player.y });
      const sekiz = stok[k];
      stok[k] = eski; persistSave();
      return { tuz, tam: [tam.kind, tam.value], beklenen: sandikTelafi(game.level, 0), eksik: eksik.kind, dokuz, telafi, sekiz };
    }, { temiz, tuzBul });
    assert.ok(r.tuz !== null, 'kalp tuzu yok');
    assert.deepEqual(r.tam, ['para', r.beklenen]);
    assert.equal(r.eksik, 'kalp');
    assert.equal(r.dokuz, 9); assert.equal(r.telafi, r.beklenen);
    assert.equal(r.sekiz, 9);
  });

  // (9) Süreli silah
  await sina('SND1 (9) süreli silah: 44 sn sürüyor, 46 sn bitti; duraklatmada akmaz; bölüm geçişinde sürer; efsane 30 sn', async () => {
    const r = await p.evaluate((temiz) => {
      eval(temiz);
      save.ownedGuns = {}; save.equippedGun = '';
      save.bulunanSilah = { baloncuk: 1 };
      const ok = sureliSilahBaslat('baloncuk'), silah = game.player.gun;
      for (let k = 0; k < 44; k++) sureliSilahGuncelle(1);
      const suruyor = !!game.sureliSilah && game.player.gun === 'baloncuk';
      sureliSilahGuncelle(1); sureliSilahGuncelle(1);
      const bitti = game.sureliSilah === null, donus = game.player.gun === equippedGun();
      return { ok, silah, suruyor, bitti, donus, kalan: save.bulunanSilah.baloncuk || 0 };
    }, temiz);
    assert.ok(r.ok); assert.equal(r.silah, 'baloncuk');
    assert.ok(r.suruyor, '44 sn sonra bitmiş'); assert.ok(r.bitti, '46 sn sonra sürüyor'); assert.ok(r.donus);
    assert.equal(r.kalan, 0);
    // Duraklatma: döngü çalışırken
    await p.evaluate(() => {
      startGame(); game.ghosts = []; game.spawnTimer = 1e9; game.player.invuln = 1e9;
      save.bulunanSilah = { lazer: 1 };
      sureliSilahBaslat('lazer');
      game.paused = true;
      window.__kalan = game.sureliSilah.kalan;
    });
    await p.waitForTimeout(600);
    const durak = await p.evaluate(() => {
      const d = game.sureliSilah.kalan === window.__kalan;
      game.paused = false;
      return d;
    });
    await p.waitForTimeout(400);
    const akar = await p.evaluate(() => { const a = game.sureliSilah.kalan < window.__kalan; _donguNo++; return a; });
    assert.ok(durak, 'duraklatmada süre aktı');
    assert.ok(akar, 'oyun sürerken süre akmıyor');
    const r2 = await p.evaluate((temiz) => {
      eval(temiz);
      save.bulunanSilah = { yesil: 1, yildiz: 1 };
      sureliSilahBaslat('yesil');
      sureliSilahGuncelle(5);
      nextLevel();
      sureliSilahGuncelle(0.5);
      const gecis = !!game.sureliSilah && game.player.gun === 'yesil' && game.sureliSilah.kalan > 39;
      const ikinci = sureliSilahBaslat('yildiz'); // aynı anda tek süreli silah
      sureliSilahBitir(true);
      sureliSilahBaslat('yildiz');
      const efsane = game.sureliSilah.sure;
      sureliSilahBitir(true);
      save.bulunanSilah = {}; persistSave();
      return { gecis, ikinci, efsane };
    }, temiz);
    assert.ok(r2.gecis, 'bölüm geçişinde süreli silah bitti');
    assert.equal(r2.ikinci, false, 'aynı anda ikinci süreli silah');
    assert.equal(r2.efsane, 30);
  });

  // (10) Kayıt
  await sina('SND1 (10) kayıtta sahip olunmaz; kullanılan geri gelmez (yenileme); tavan 3; bozuk kayıt temizlenir', async () => {
    const r = await p.evaluate((temiz) => {
      eval(temiz);
      save.ownedGuns = {}; save.equippedGun = ''; save.bulunanSilah = {};
      collectPickup({ kind: 'silah', value: Object.keys(GUNS).indexOf('lazer'), x: game.player.x, y: game.player.y });
      const bulundu = save.bulunanSilah.lazer, sahip = !!save.ownedGuns.lazer, takili = save.equippedGun;
      collectPickup({ kind: 'silah', value: Object.keys(GUNS).indexOf('yesil'), x: 0, y: 0 });
      sureliSilahBaslat('lazer');
      return { bulundu, sahip, takili };
    }, temiz);
    assert.equal(r.bulundu, 1); assert.equal(r.sahip, false); assert.equal(r.takili, '');
    await p.reload({ waitUntil: 'load' });
    await hazir();
    const r2 = await p.evaluate((temiz) => {
      const sonra = JSON.stringify(save.bulunanSilah), sahip = JSON.stringify(save.ownedGuns);
      eval(temiz);
      save.bulunanSilah = { baloncuk: 1, lazer: 1, yesil: 1 };
      const para0 = game.runPara;
      collectPickup({ kind: 'silah', value: Object.keys(GUNS).indexOf('pompali'), x: 0, y: 0 });
      const toplam = Object.values(save.bulunanSilah).reduce((a, c) => a + c, 0), telafi = game.runPara - para0;
      const kayit = JSON.parse(localStorage.getItem(SAVE_KEY));
      kayit.bulunanSilah = { baloncuk: 9, bilinmez: 2, lazer: -1 };
      localStorage.setItem(SAVE_KEY, JSON.stringify(kayit));
      return { sonra, sahip, toplam, telafi };
    }, temiz);
    assert.equal(r2.sonra, '{"yesil":1}', 'yenileme sonrası');
    assert.equal(r2.sahip, '{}');
    assert.equal(r2.toplam, 3); assert.ok(r2.telafi > 0);
    await p.reload({ waitUntil: 'load' });
    await hazir();
    const r3 = await p.evaluate(() => { const s = JSON.stringify(save.bulunanSilah); save.bulunanSilah = {}; persistSave(); return s; });
    assert.equal(r3, '{"baloncuk":3}');
  });

  // (11) Sahip olunan silah
  await sina('SND1 (11) Baloncuk sahipken Baloncuk → sıradaki sahip olunmayan (Lazer); beşi de varsa telafi parası', async () => {
    const r = await p.evaluate((temiz) => {
      eval(temiz);
      const eskiSahip = save.ownedGuns;
      save.ownedGuns = { baloncuk: true }; save.bulunanSilah = {};
      collectPickup({ kind: 'silah', value: Object.keys(GUNS).indexOf('baloncuk'), x: 0, y: 0 });
      const birinci = JSON.stringify(save.bulunanSilah);
      save.ownedGuns = { baloncuk: true, lazer: true, yesil: true, pompali: true, bazuka: true }; save.bulunanSilah = {};
      const para0 = game.runPara;
      collectPickup({ kind: 'silah', value: Object.keys(GUNS).indexOf('bazuka'), x: 0, y: 0 });
      const ikinci = JSON.stringify(save.bulunanSilah), telafi = game.runPara - para0;
      save.ownedGuns = eskiSahip; save.bulunanSilah = {}; persistSave();
      return { birinci, ikinci, telafi, beklenen: sandikTelafi(game.level, 0) };
    }, temiz);
    assert.equal(r.birinci, '{"lazer":1}');
    assert.equal(r.ikinci, '{}');
    assert.equal(r.telafi, r.beklenen);
  });

  // (12) Çevrimiçi sahte durum (kurucu, istemci, eski oda)
  await sina('SND1 (12) kurucu: sandik olayı → sd biti + pikap, ikinci olay yok; istemci: sd → açık, ald gelmeden ödül yok; eski odada sandık yok', async () => {
    const r = await p.evaluate((temiz) => {
      eval(temiz);
      Object.assign(online, { mode: 'host', uid: 'ben', roomId: 'ABC234', cachedRoom: { yj: 3, players: {}, hostUid: 'ben' } /* BAY1: yeni oda sürümü 3 */, remotePlayers: {} });
      game.level = 1; buildWalls(); buildWaters(); buildHazards();
      const kurucuAdet = game.sandiklar.length;
      const n0 = game.pickups.length, beklenen = sandikGanimetSayisi(0, sandikTuz(), 1, yolculukUlkeKodu(), game.sandiklar[0].bolge);
      applyHostEvent({ type: 'sandik', pi: 0, by: 'u2' });
      const acildi = game.sandiklar[0].acik, eklendi = game.pickups.length - n0;
      applyHostEvent({ type: 'sandik', pi: 0, by: 'u3' });
      applyHostEvent({ type: 'sandik', pi: 7, by: 'u3' });
      const tekrar = game.pickups.length - n0, maske = sandikDurumMaske();
      // Kurucu durum yazımında sd (yolculuk alanlarıyla)
      let govde = null;
      const eskiPatch = rtdb.patch;
      rtdb.patch = async (yol, g) => { if (yol.endsWith('/state')) govde = g; return true; };
      return durumuGonder().then(() => {
        rtdb.patch = eskiPatch;
        // İstemci
        online.mode = 'client'; game.running = true;
        game.level = 1; buildWalls(); buildWaters(); buildHazards();
        const once = game.sandiklar.map((s) => s.acik);
        durumGeldi({ sd: 2, p: [], g: [], e: [] });
        const sonra = game.sandiklar.map((s) => s.acik);
        // Değerli toplama: silah pikabı ald onayı gelmeden ödül vermez
        save.bulunanSilah = {}; save.ownedGuns = {};
        game.pickups = [{ _idx: 77, kind: 'silah', value: Object.keys(GUNS).indexOf('lazer'), x: game.player.x, y: game.player.y, life: 20 }];
        online.pendingEvents = []; online._aldBekleyen = new Map(); online.alinanlar = new Set();
        update(0.016, performance.now());
        const onaysiz = JSON.stringify(save.bulunanSilah), bekleyen = online._aldBekleyen.has(77);
        const olay = online.pendingEvents.find((e) => e.type === 'pickup' && e.pi === 77);
        durumGeldi({ ald: [[77, 'ben']], p: [], g: [], e: [] });
        const onayli = JSON.stringify(save.bulunanSilah);
        // İstemci kendi açışında olay gönderir (ganimet eklemez)
        online.pendingEvents = [];
        const s0 = game.sandiklar[0]; game.player.x = s0.x; game.player.y = s0.y;
        const n1 = game.pickups.length;
        for (let k = 0; k < 9; k++) sandikGuncelle(0.1);
        const istemciOlay = online.pendingEvents.filter((e) => e.type === 'sandik').map((e) => e.pi);
        const istemciPikap = game.pickups.length - n1;
        // Eski oda
        online.mode = 'host'; online.cachedRoom = { yj: 1, players: {}, hostUid: 'ben' };
        buildWalls(); buildWaters(); buildHazards();
        const eskiAdet = game.sandiklar.length;
        Object.assign(online, { mode: null, uid: null, roomId: null, cachedRoom: null, remotePlayers: {}, pendingEvents: [] });
        save.bulunanSilah = {}; persistSave();
        return { kurucuAdet, acildi, eklendi, tekrar, maske, beklenen, sd: govde && govde.sd, kp: govde && 'kp' in govde, once, sonra,
          onaysiz, bekleyen, olay: !!olay, onayli, istemciOlay, istemciPikap, eskiAdet,
          degerli: [degerliToplama('esya'), degerliToplama('silah')] };
      });
    }, temiz);
    assert.equal(r.kurucuAdet, 2);
    assert.ok(r.acildi); assert.equal(r.eklendi, r.beklenen, 'sandığın ganimet sayısı kadar pikap'); assert.equal(r.tekrar, r.beklenen, 'ikinci olay ganimet ekledi');
    assert.equal(r.maske, 1);
    assert.equal(r.sd, 1, 'durum yazımında sd yok'); assert.ok(r.kp);
    assert.deepEqual(r.once, [false, false]); assert.deepEqual(r.sonra, [false, true]);
    assert.equal(r.onaysiz, '{}', 'ald gelmeden ödül verildi'); assert.ok(r.bekleyen); assert.ok(r.olay);
    assert.equal(r.onayli, '{"lazer":1}', 'ald onayıyla ödül verilmedi');
    assert.deepEqual(r.istemciOlay, [0]); assert.equal(r.istemciPikap, 0);
    assert.equal(r.eskiAdet, 0, 'eski oda sürümünde sandık');
    assert.deepEqual(r.degerli, [true, true]);
  });

  // (12b) Kural satırı (Node tarafında): sd 0-255 sayı
  await sina('SND1 (12b) kural: state.sd sayı ve 0-255', async () => {
    const kurallar = JSON.parse(fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'firebase', 'database.rules.json'), 'utf8'));
    const ifade = kurallar.rules.rooms.$roomId.state.sd['.validate'];
    const fn = new Function('newData', 'return (' + ifade + ')');
    const v = (x) => ({ isNumber: () => typeof x === 'number', val: () => x });
    assert.equal(fn(v(0)), true); assert.equal(fn(v(7)), true); assert.equal(fn(v(255)), true);
    assert.equal(fn(v(256)), false); assert.equal(fn(v(-1)), false); assert.equal(fn(v('1')), false);
  });

  // (13) Ev kancaları (ev yokken zararsız)
  await sina('SND1 (13) game.evPerde: hayalet teması ve damagePlayer can düşürmez, yürüme ve ateş yok, oyuncu çizilmez; null iken eski davranış', async () => {
    const r = await p.evaluate((temiz) => {
      eval(temiz);
      game.player.invuln = 0;
      const hayalet = () => [{ x: game.player.x, y: game.player.y, r: 22, hp: 50, maxHp: 50, size: 40, speed: 0, cikis: 0 }];
      game.evPerde = { kalan: 1 };
      game.ghosts = hayalet(); game.projectiles = []; game.lastFire = 0;
      const hp0 = game.player.hp, x0 = game.player.x;
      game.inputDir.x = 1; game.inputDir.y = 0;
      for (let k = 0; k < 10; k++) update(0.016, performance.now());
      const temasHp = game.player.hp, hareket = game.player.x - x0, mermi = game.projectiles.filter((q) => q.oyuncuMermisi).length;
      damagePlayer();
      const dogrudanHp = game.player.hp, gorunmez = game.player.invisibleUntil > performance.now();
      // Çizim: oyuncu çizilmez (oyuncuCiz çağrılmaz)
      let cizildi = 0; const orjCiz = window.oyuncuCiz; window.oyuncuCiz = function () { cizildi++; return orjCiz.apply(this, arguments); };
      render();
      const perdedeCizim = cizildi;
      // Kanca kapalı: aynı temas can düşürür, oyuncu çizilir
      game.evPerde = null; game.inputDir.x = 0;
      game.player.invisibleUntil = 0; game.player.invuln = 0;
      game.ghosts = hayalet();
      update(0.016, performance.now());
      const evsizHp = game.player.hp;
      cizildi = 0; render(); const evsizCizim = cizildi;
      window.oyuncuCiz = orjCiz;
      game.player.hp = game.player.maxHp; game.player.invuln = 1e9; game.ghosts = [];
      return { hp0, temasHp, hareket, mermi, dogrudanHp, gorunmez, perdedeCizim, evsizHp, evsizCizim };
    }, temiz);
    assert.equal(r.temasHp, r.hp0, 'perdede hayalet teması can düşürdü');
    assert.equal(r.dogrudanHp, r.hp0, 'perdede damagePlayer can düşürdü');
    assert.ok(r.gorunmez, 'invisibleUntil kurulmadı');
    assert.equal(r.hareket, 0, 'perdede yürüdü');
    assert.equal(r.mermi, 0, 'perdede ateş etti');
    assert.equal(r.perdedeCizim, 0, 'perdede oyuncu çizildi');
    assert.ok(r.evsizHp < r.hp0, 'kanca kapalıyken temas can düşürmedi');
    assert.ok(r.evsizCizim > 0, 'kanca kapalıyken oyuncu çizilmedi');
  });

  await p.evaluate(() => endGame(false));
  await sina('sayfa hatası yok', async () => { assert.deepEqual(hatalar, []); });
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
