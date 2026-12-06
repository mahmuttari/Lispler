// Hayalet Avcıları: çevrimiçi oyunda konuğun (istemcinin) gördüğü hareketin akıcılığı.
// Şikâyet: "online oynarken katılımcı oyuncular çok donuyor". Ölçülen iki kök neden burada sınanır:
//   1) Görüntünün geliş anı performance.now(), ara değerleme ise kare saatiyle (requestAnimationFrame zamanı)
//      yürüyordu: her görüntüden sonraki karede nesne yerinde sayıyordu (kusursuz ağda karelerin ~%13'ü duruyordu).
//   2) Kurucu bir yazımın onayı gelmeden yenisini göndermiyordu: gidiş-dönüşü 100 ms'yi aşan ağda saniyede 10 yerine
//      3-5 görüntü gidiyor, konukta hayaletler ve öbür oyuncular durup durup sıçrıyordu.
// İkinci şikâyet (telefonda denendikten sonra): "Donma kalmadı ama hâlâ atlamalı görünüyor, kayma da var." Ölçülen
// nedenler 7. sınamadan başlayarak sınanır:
//   3) Görüntüler geliş anına göre diziliyordu: ağın oynaklığı nesnenin hızına yansıyor, sabit hızla yürüyen oyuncu bir
//      hızlanıp bir yavaşlıyordu. Artık gönderenin saatine (lastSeen damgası) göre dizilir.
//   4) Duran oyuncu son hızıyla 160 ms'lik yol daha gidip orada kalıyor (kayma), yeniden yürüyünce geri çekiliyordu.
//   5) Gönderen bir süre yazamayınca araya konan durak yüzünden son hız kat kat büyük çıkıyor, ileri kestirim nesneyi
//      fırlatıyordu; geç gelen görüntüde nesne durup geri çekiliyordu.
//   6) Yürüme canlandırması tek karelik duruşta sıfırlanıyor, bakış yönü konumdan 110-350 ms önce dönüyordu.
// Emülatör gerekmez: tek sayfa, Firebase kapalı; durumlar durumGeldi / uzakOyunculariGuncelle ile verilir.
// Çalıştırma: node test/cevrimici-akicilik.test.mjs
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
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--disable-renderer-backgrounding', '--disable-background-timer-throttling', '--disable-backgrounding-occluded-windows'] });
const hatalar = [];
try {
  const p = await b.newPage({ viewport: { width: 844, height: 390 } });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof durumGeldi === 'function');
  await p.evaluate(() => {
    window.submitOnlineScore = () => {};
    window.__hazir = (mod) => {
      if (game.running) endGame(false);
      online.mode = null;
      startGame(); game.paused = false; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9; game.bot = null;
      online.mode = mod; online.uid = 'ben'; online.roomId = 'SINAMA'; online.pendingEvents = []; online.vurduklarim = new Map();
      online.remotePlayers = {}; online.durumAkis = null; online.cachedRoom = { hostUid: mod === 'host' ? 'ben' : 'kurucu', players: {} };
      game.ghosts = []; game.pickups = []; game.projectiles = []; game.enemyProjectiles = []; game.effects = []; game.particles = [];
      game.player.dead = false; game.player.invuln = 1e9; game.player.hp = 3; game.player.maxHp = 3;
      game.baslangicBolum = mod === 'client' ? null : 1;
    };
    // Gerçek oyun döngüsü çalışırken zamanlanmış durumlar verilir; kare başına hayaletin ve kurucunun adımı ölçülür.
    // gelis(i): i. görüntünün (kurucu onu i × 100 ms'de gönderdi) konuğa vardığı an (ms). Hız sabit: adım da sabit olmalı.
    window.__akis = (gelis, adet, isinmaMs) => new Promise((bitti) => {
      __hazir('client');
      const HIZ = 150, x0 = game.player.x + 320, y0 = game.player.y - 120; // px/sn; oyuncudan uzakta (temas yok)
      const yer = (i) => ({ x: Math.round(x0 + HIZ * i * 0.1), y: Math.round(y0 + HIZ * 0.5 * i * 0.1) });
      const t0 = performance.now() + 50;
      let i = 0;
      const ver = () => {
        const k = yer(i);
        durumGeldi({ lvl: game.level, bd: 0, bt: 0, lt: 0, g: [{ i: 7, x: k.x, y: k.y, hp: 1e6, maxHp: 1e6, size: 40, isBoss: 0, isShooter: 0, frozen: 0 }], e: [], p: [] });
        uzakOyunculariGuncelle({ kurucu: { name: 'Kurucu', charKey: 'kinkin', x: k.x, y: k.y + 200, hp: 3, maxHp: 3, walk: i / 10, facing: 0 } });
        i++;
      };
      // Görüntü, karenin başladığı an ile oyun döngüsünün çalıştığı an arasında işlenir (gerçekte ağ iletisi görevi
      // böyle araya girer): o an performance.now() kare saatinden ileridedir. Zamanlayıcıyla verince boş sayfada bu
      // durum oluşmaz; döngünün başında vermek onu her görüntüde, belirlenimli olarak kurar.
      const asilDongu = window.gameLoop;
      window.gameLoop = function (...a) {
        while (i < adet && performance.now() >= t0 + gelis(i)) ver();
        return asilDongu.apply(this, a);
      };
      const olc = { h: [], k: [], dt: [] };
      let son = 0, hOnce = null, kOnce = null;
      const kare = (t) => {
        const g = game.ghosts[0], rp = online.remotePlayers.kurucu;
        if (t - t0 > isinmaMs && g && rp && Number.isFinite(rp.x)) {
          if (hOnce) { olc.h.push(Math.hypot(g.x - hOnce.x, g.y - hOnce.y)); olc.k.push(Math.hypot(rp.x - kOnce.x, rp.y - kOnce.y)); olc.dt.push(t - son); }
          hOnce = { x: g.x, y: g.y }; kOnce = { x: rp.x, y: rp.y };
        }
        son = t;
        if (performance.now() < t0 + gelis(adet - 1)) requestAnimationFrame(kare);
        else { window.gameLoop = asilDongu; online.mode = null; endGame(false); bitti(olc); }
      };
      requestAnimationFrame(kare);
    });
  });
  const ozet = (o, dizi) => {
    const hiz = dizi.map((a, i) => a / Math.max(1, o.dt[i]) * 1000).sort((a, c) => a - c);
    const med = hiz[Math.floor(hiz.length / 2)] || 0;
    return { kare: dizi.length, duran: dizi.filter((a) => a < 0.05).length, med, p95: hiz[Math.floor(hiz.length * 0.95)] || 0, en: hiz[hiz.length - 1] || 0 };
  };

  // 1) Düzenli ağ: görüntüler 100 ms'de bir gelir. Sabit hızla giden hayalet ve kurucu hiçbir karede durmamalı.
  const duzenli = await p.evaluate(() => __akis((i) => i * 100, 45, 1200));
  const dH = ozet(duzenli, duzenli.h), dK = ozet(duzenli, duzenli.k);
  console.log(`düzenli ağ: hayalet ${JSON.stringify(dH)} · kurucu ${JSON.stringify(dK)}`);
  sina(`düzenli ağda hayalet durmaz (${dH.duran}/${dH.kare} kare durdu), hızı sabit (p95/medyan ${(dH.p95 / dH.med).toFixed(2)})`, () => {
    assert.ok(dH.kare > 120, `yeterli kare yok: ${dH.kare}`);
    assert.ok(dH.duran <= dH.kare * 0.02, `${dH.duran} kare durdu`);
    assert.ok(dH.p95 <= dH.med * 1.5, `hız oynak: medyan ${dH.med.toFixed(0)}, p95 ${dH.p95.toFixed(0)} px/sn`);
    assert.ok(dH.med > 120 && dH.med < 240, `hız yanlış: ${dH.med.toFixed(0)} px/sn (beklenen ~168)`);
  });
  sina(`düzenli ağda öbür oyuncu durmaz (${dK.duran}/${dK.kare} kare durdu)`, () => {
    assert.ok(dK.duran <= dK.kare * 0.02, `${dK.duran} kare durdu`);
    assert.ok(dK.p95 <= dK.med * 1.5, `hız oynak: medyan ${dK.med.toFixed(0)}, p95 ${dK.p95.toFixed(0)} px/sn`);
  });

  // 2) Yığılan ağ (mobil veri): görüntüler ikişer ikişer, 200 ms'de bir gelir. Gecikme ağa uyar; hareket kesilmez.
  const yigin = await p.evaluate(() => __akis((i) => (i % 2 ? i + 1 : i) * 100 + (i % 2 ? 0 : 3), 60, 3000));
  const yH = ozet(yigin, yigin.h);
  console.log(`yığılan ağ: hayalet ${JSON.stringify(yH)}`);
  sina(`ikişer gelen görüntülerde hayalet durmaz (${yH.duran}/${yH.kare} kare durdu), sıçramaz (en hızlı ${(yH.en / yH.med).toFixed(2)} × medyan)`, () => {
    assert.ok(yH.kare > 100, `yeterli kare yok: ${yH.kare}`);
    assert.ok(yH.duran <= yH.kare * 0.03, `${yH.duran} kare durdu`);
    assert.ok(yH.p95 <= yH.med * 1.6, `hız oynak: medyan ${yH.med.toFixed(0)}, p95 ${yH.p95.toFixed(0)} px/sn`);
    assert.ok(yH.en <= yH.med * 3, `sıçrama: en hızlı kare ${yH.en.toFixed(0)} px/sn`);
  });

  // 3) Bağlantı 500 ms takılır, bekleyen 5 görüntü birkaç milisaniyede gelir (elle saat: tam belirlenimli).
  //    Nesne ışınlanmaz: bekleyen yol tek karede oynamaz, kısa sürede doğru yere oturur.
  const takilma = await p.evaluate(() => {
    const o = {}, akis = akisYeni(), HIZ = 200; // px/sn, x ekseninde
    const gonderim = []; // [geliş, x]
    for (let i = 0; i <= 20; i++) gonderim.push([i * 100, HIZ * i * 0.1]);
    for (let i = 21; i <= 25; i++) gonderim.push([2500 + (i - 21) * 2, HIZ * i * 0.1]); // 2100-2500 arası gönderilenler 2500'de yığılır
    for (let i = 26; i <= 40; i++) gonderim.push([i * 100, HIZ * i * 0.1]);
    let sira = 0, enAdim = 0, enAdimSonra = 0, onceki = null, hata3000 = null;
    for (let t = 0; t <= 4000; t += 1000 / 60) {
      while (sira < gonderim.length && gonderim[sira][0] <= t) { akisGeldi(akis, gonderim[sira][0]); goruntuEkle(o, gonderim[sira][1], 0, gonderim[sira][0]); sira++; }
      const gecikme = akisGecikme(akis, t);
      aradegerle(o, t, gecikme);
      if (onceki !== null && t > 500) { enAdim = Math.max(enAdim, Math.abs(o.x - onceki)); if (t > 2500) enAdimSonra = Math.max(enAdimSonra, Math.abs(o.x - onceki)); }
      onceki = o.x;
      if (hata3000 === null && t >= 3000) hata3000 = Math.abs(o.x - HIZ * (t - gecikme) / 1000);
    }
    return { enAdim, enAdimSonra, hata3000, nominal: HIZ / 60, gecikme: akis.gecikme };
  });
  console.log(`takılma: ${JSON.stringify(takilma)}`);
  sina(`500 ms takılmadan sonra ışınlanma yok (en büyük adım ${takilma.enAdim.toFixed(1)} px, olağan ${takilma.nominal.toFixed(1)} px), 0,5 sn sonra yerinde`, () => {
    assert.ok(takilma.enAdim <= takilma.nominal * 5, `tek karede ${takilma.enAdim.toFixed(1)} px`);
    assert.ok(takilma.hata3000 <= 6, `0,5 sn sonra ${takilma.hata3000.toFixed(1)} px sapma`);
    assert.ok(takilma.gecikme >= 100 && takilma.gecikme <= 350, `gecikme ${takilma.gecikme.toFixed(0)} ms`);
  });

  // 4) Uzun süre duran oyuncu yeniden yürüyünce geriye ya da ileriye sıçramaz (eski görüntüyle araya girilmez)
  const yenidenYuru = await p.evaluate(() => {
    const o = {}, akis = akisYeni();
    let enAdim = 0, onceki = null, t = 0;
    const kare = (bitis) => { for (; t <= bitis; t += 1000 / 60) { aradegerle(o, t, akisGecikme(akis, t)); if (onceki !== null) enAdim = Math.max(enAdim, Math.abs(o.x - onceki)); onceki = o.x; } };
    akisGeldi(akis, 0); goruntuEkle(o, 100, 0, 0); kare(5000); // 5 sn durdu
    for (let i = 1; i <= 10; i++) { akisGeldi(akis, 5000 + i * 100); goruntuEkle(o, 100 + i * 20, 0, 5000 + i * 100); kare(5000 + i * 100 + 99); }
    kare(6600);
    return { enAdim, son: o.x, gecikme: akis.gecikme };
  });
  sina(`duran oyuncu yürümeye başlayınca sıçramaz (en büyük adım ${yenidenYuru.enAdim.toFixed(1)} px), son yeri doğru`, () => {
    assert.ok(yenidenYuru.enAdim <= 8, `tek karede ${yenidenYuru.enAdim.toFixed(1)} px`);
    assert.ok(Math.abs(yenidenYuru.son - 300) < 1 + 200 * 0.16, `son yer ${yenidenYuru.son.toFixed(1)}`); // en çok ileri kestirim kadar önde (walk bilgisi yok: son hızla)
    assert.ok(yenidenYuru.gecikme < 200, `duruş aralığı gecikmeyi büyütmemeli: ${yenidenYuru.gecikme.toFixed(0)} ms`);
  });

  // 5) Kurucu yazımı önceki onayı beklemez (yavaş ağda da saniyede 10 görüntü), ama onaysız yazım birikmez (en çok 3)
  const yazim = await p.evaluate(async () => {
    __hazir('host');
    const asil = rtdb.patch, bekleyen = [], durumlar = [];
    rtdb.patch = (yol, govde) => new Promise((coz) => { if (yol.endsWith('/state')) durumlar.push(govde); bekleyen.push(() => coz(govde)); });
    const bos = () => new Promise((r) => setTimeout(r, 0));
    game.pickups = [{ x: 10, y: 20, kind: 'para', value: 1, life: 10 }];
    try {
      for (let i = 0; i < 6; i++) { mpPush(); await bos(); } // hiçbir onay gelmedi
      const onaysiz = durumlar.length, paraYazan = durumlar.filter((d) => d.p).length;
      bekleyen.splice(0).forEach((f) => f()); await bos(); await bos();
      for (let i = 0; i < 2; i++) { mpPush(); await bos(); }
      const onaydanSonra = durumlar.length - onaysiz;
      // Reddedilen yazımın paraları sonraki yazımda yeniden gider
      game.pickups.push({ x: 30, y: 40, kind: 'para', value: 1, life: 10 });
      rtdb.patch = (yol, govde) => { if (yol.endsWith('/state')) durumlar.push(govde); return Promise.resolve(null); };
      bekleyen.splice(0).forEach((f) => f()); await bos(); await bos();
      const once = durumlar.length;
      mpPush(); await bos(); await bos(); await bos(); await bos();
      const red = durumlar.slice(once);
      rtdb.patch = (yol, govde) => { if (yol.endsWith('/state')) durumlar.push(govde); return Promise.resolve(govde); };
      const once2 = durumlar.length;
      mpPush(); await bos(); await bos();
      const sonra = durumlar.slice(once2);
      return { onaysiz, paraYazan, onaydanSonra, tavan: MP_YOLDA_TAVAN, redPara: red.length > 0 && red.every((d) => d.p && d.p.length === 2), sonraPara: sonra.length === 1 && !!sonra[0].p && sonra[0].p.length === 2 };
    } finally { rtdb.patch = asil; online.mode = null; endGame(false); }
  });
  sina(`kurucu onay beklemeden yazar (onaysız ${yazim.onaysiz} durum), en çok ${yazim.tavan} yazım birikir`, () => {
    assert.ok(yazim.onaysiz >= 2, `onay gelmeden yalnız ${yazim.onaysiz} durum yazıldı`);
    assert.equal(yazim.onaysiz, yazim.tavan);
    assert.equal(yazim.onaydanSonra, 2);
  });
  sina('paralar art arda yazımlarda yinelenmez; reddedilen yazımın paraları yeniden gider', () => {
    assert.equal(yazim.paraYazan, 1);
    assert.ok(yazim.redPara, 'reddedilen yazımda para listesi yok');
    assert.ok(yazim.sonraPara, 'retten sonraki yazımda para listesi yeniden gitmedi');
  });

  // ======== Atlama ve kayma (ikinci şikâyet) ========
  // Elle saatli benzetim (tam belirlenimli): gönderen 100 ms'de bir yazar; görüntü i, gon[i] anında gönderilir,
  // gelis[i] anında varır (TCP: sıra bozulmaz). damga: gönderim anı da verilir mi (yeni sürüm gönderen) yoksa yalnız
  // geliş anı mı bilinir (eski sürüm gönderen). Kare başına [t, x, y] döner.
  await p.evaluate(() => {
    window.__benzet = (goruntuler, sure, damga) => {
      const o = {}, akis = akisYeni(), kare = [];
      let sira = 0;
      for (let t = 0; t <= sure; t += 1000 / 60) {
        while (sira < goruntuler.length && goruntuler[sira].gelis <= t) {
          const q = goruntuler[sira++];
          const z = akisGeldi(akis, q.gelis, damga ? 1.7e12 + q.gon : undefined);
          // eski kod akisGeldi'den değer döndürmez ve fazladan değişkenleri yok sayar: geliş anıyla dizer
          goruntuEkle(o, q.x, q.y, Number.isFinite(z) ? z : q.gelis, akis.sik, q.dur ? 0 : undefined, q.dur ? 0 : undefined, !!q.duruyordu);
        }
        const gecikme = akisGecikme(akis, t);
        aradegerle(o, t, gecikme);
        kare.push([t, o.x, o.y, gecikme]);
      }
      return kare;
    };
  });
  // Belirlenimli oynaklık (Math.random yok)
  const lcg = (tohum) => { let s = tohum >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };
  // yol(i) → [x, y]; gecikme(i) → o görüntünün ağda geçirdiği süre (ms)
  const akisKur = (adet, yol, agGecikme, gonder = (i) => i * 100) => {
    const g = []; let son = 0;
    for (let i = 0; i < adet; i++) {
      const gon = gonder(i); if (gon === null) continue;
      const [x, y] = yol(i, gon);
      son = Math.max(son, gon + agGecikme(i));
      g.push({ gon, gelis: son, x: Math.round(x), y: Math.round(y) });
    }
    return g;
  };
  // Kare izinden ölçüler: hız (px/sn), kareden kareye hız değişimi (px/sn), geri çekilme (gidiş yönüne ters adım)
  const olcu = (kare, bas, bit = Infinity) => {
    const hiz = [], degisim = []; let geri = 0, geriYol = 0, duran = 0, onceV = null;
    for (let i = 13; i < kare.length; i++) {
      const [t, x, y] = kare[i], [t1, x1, y1] = kare[i - 1];
      if (t < bas || t > bit) { onceV = null; continue; }
      const dt = (t - t1) / 1000, vx = (x - x1) / dt, vy = (y - y1) / dt;
      hiz.push(Math.hypot(vx, vy));
      if (onceV) degisim.push(Math.hypot(vx - onceV[0], vy - onceV[1]));
      onceV = [vx, vy];
      const nx = x1 - kare[i - 13][1], ny = y1 - kare[i - 13][2], nn = Math.hypot(nx, ny);
      if (nn >= 6) { const ad = ((x - x1) * nx + (y - y1) * ny) / nn; if (ad < -0.2) { geri++; geriYol -= ad; } else if (Math.hypot(x - x1, y - y1) < 0.05) duran++; }
    }
    const sirali = [...hiz].sort((a, c) => a - c), ds = [...degisim].sort((a, c) => a - c);
    const yuzde = (a, q) => a[Math.min(a.length - 1, Math.floor(a.length * q))] || 0;
    return { kare: hiz.length, med: yuzde(sirali, 0.5), p05: yuzde(sirali, 0.05), p95: yuzde(sirali, 0.95), en: sirali[sirali.length - 1] || 0, degP95: yuzde(ds, 0.95), degEn: ds[ds.length - 1] || 0, geri, geriYol, duran };
  };
  const kisa = (m) => `hız ${m.p05.toFixed(0)}/${m.med.toFixed(0)}/${m.p95.toFixed(0)} (p5/medyan/p95), hız değişimi p95 ${m.degP95.toFixed(0)} en ${m.degEn.toFixed(0)} px/sn, geri çekilme ${m.geri} kare, duran ${m.duran}`;

  // 7) Oynak ağ (her görüntü 40-110 ms yolda): sabit hızla, hafif kavisle yürüyen nesne ekranda da sabit hızla yürür
  {
    const r = lcg(7);
    const g = akisKur(90, (i) => [i * 18, 60 * Math.sin(i / 12)], () => 40 + 70 * r());
    const m = olcu(await p.evaluate(([g]) => __benzet(g, 9100, true), [g]), 2500, 8800);
    console.log(`oynak ağ (damgalı): ${kisa(m)}`);
    sina(`oynak ağda hız sabit kalır (p5…p95 ${m.p05.toFixed(0)}…${m.p95.toFixed(0)} px/sn, medyan ${m.med.toFixed(0)}), sarsıntı ve geri çekilme yok`, () => {
      assert.ok(m.med > 160 && m.med < 200, `hız yanlış: ${m.med.toFixed(0)} px/sn (beklenen ~181)`);
      assert.ok(m.p95 <= m.med * 1.12 && m.p05 >= m.med * 0.88, `hız oynak: ${m.p05.toFixed(0)}…${m.p95.toFixed(0)} px/sn`);
      assert.ok(m.degP95 <= 12, `kareden kareye hız değişimi p95 ${m.degP95.toFixed(1)} px/sn`);
      assert.ok(m.degEn <= 40, `en büyük hız değişimi ${m.degEn.toFixed(1)} px/sn`);
      assert.equal(m.geri, 0); assert.equal(m.duran, 0);
    });
    // Eski sürüm gönderen (damga yok): geliş anıyla dizilir; hız oynar ama nesne durmaz, geri çekilmez
    const e = olcu(await p.evaluate(([g]) => __benzet(g, 9100, false), [g]), 2500, 8800);
    console.log(`oynak ağ (damgasız, eski gönderen): ${kisa(e)}`);
    sina(`eski sürüm gönderenle (damgasız) oynak ağda nesne durmaz, geri çekilmez (hız ${e.p05.toFixed(0)}…${e.p95.toFixed(0)} px/sn)`, () => {
      assert.ok(e.med > 150 && e.med < 210, `hız yanlış: ${e.med.toFixed(0)}`);
      assert.equal(e.geri, 0); assert.equal(e.duran, 0);
      assert.ok(e.degEn <= 150, `en büyük hız değişimi ${e.degEn.toFixed(0)} px/sn`);
    });
  }

  // 8) Duran oyuncu: son görüntü walk = 0 ile gelir, sonra yazım kesilir. Nesne durduğu yerin ötesine kaymaz, geri çekilmez
  {
    const r = lcg(11);
    const g = akisKur(31, (i) => [i * 18, 0], () => 40 + 50 * r());
    g[g.length - 1].dur = true;
    const kare = await p.evaluate(([g]) => __benzet(g, 5000, true), [g]);
    const durak = g[g.length - 1].x;
    let enIleri = -Infinity, geri = 0; for (const [t, x] of kare) { if (!Number.isFinite(x)) continue; if (x > enIleri) enIleri = x; else geri = Math.max(geri, enIleri - x); }
    const son = kare[kare.length - 1][1];
    console.log(`duruş: durak ${durak}, en ileri ${enIleri.toFixed(1)}, son ${son.toFixed(1)}, geri ${geri.toFixed(2)} px`);
    sina(`duran oyuncu durağın ötesine kaymaz (taşma ${(enIleri - durak).toFixed(1)} px), tam yerinde durur`, () => {
      assert.ok(enIleri - durak <= 1.5, `durağın ${(enIleri - durak).toFixed(1)} px ötesine gitti`);
      assert.ok(Math.abs(son - durak) <= 0.5, `son yer ${son.toFixed(1)}, durak ${durak}`);
      assert.ok(geri <= 1.5, `${geri.toFixed(1)} px geri çekildi`);
    });
  }

  // 9) Bir görüntü 280 ms geç gelir (ardındakiler yığılır): nesne geri çekilmez, sıçramaz, 0,6 sn sonra yerindedir
  {
    const g = akisKur(60, (i) => [i * 18, i * 6], (i) => 50 + (i === 30 ? 280 : 0));
    const kare = await p.evaluate(([g]) => __benzet(g, 6000, true), [g]);
    const m = olcu(kare, 2000, 5800);
    const k = kare.find((q) => q[0] >= 3900); // geç gelen 3330'da vardı
    const sapma = Math.hypot(k[1] - 0.18 * (k[0] - k[3] - 50), k[2] - 0.06 * (k[0] - k[3] - 50));
    console.log(`geç gelen görüntü: ${kisa(m)}, 0,6 sn sonra sapma ${sapma.toFixed(1)} px`);
    sina(`280 ms geç gelen görüntüde nesne donmaz (${m.duran} kare durdu), geri çekilmez (${m.geri} kare), en hızlı kare ${(m.en / m.med).toFixed(2)} × medyan`, () => {
      assert.equal(m.geri, 0);
      assert.ok(m.en <= m.med * 2.3, `sıçrama: ${m.en.toFixed(0)} px/sn (medyan ${m.med.toFixed(0)})`);
      assert.equal(m.duran, 0, `${m.duran} kare yerinde saydı`); // hız yumuşakça söner, nesne donup kalmaz
      assert.ok(m.degEn <= 240, `en büyük hız değişimi ${m.degEn.toFixed(0)} px/sn`);
      assert.ok(sapma <= 4, `0,6 sn sonra ${sapma.toFixed(1)} px sapma`);
    });
  }

  // 10) Gönderen 1 sn yazamaz (bağlantısı takıldı) ama yürümeyi sürdürür: görüntü gelince nesne ileri fırlamaz
  //     (eskiden araya konan durak son hızı on katına çıkarıyor, ileri kestirim nesneyi yüzlerce piksel öteye atıyordu)
  {
    const g = akisKur(50, (i, gon) => [gon * 0.18, 0], () => 60, (i) => (i > 20 && i < 31 ? null : i * 100));
    const kare = await p.evaluate(([g]) => __benzet(g, 5000, true), [g]);
    let tasma = 0, enAdim = 0;
    for (let i = 1; i < kare.length; i++) {
      const [t, x] = kare[i];
      if (t < 1500) continue;
      tasma = Math.max(tasma, x - 0.18 * t); // nesne hiçbir an gönderenin o andaki gerçek yerinin önüne geçemez
      enAdim = Math.max(enAdim, Math.abs(x - kare[i - 1][1]));
    }
    console.log(`1 sn kesinti: gerçek yerin önüne taşma ${tasma.toFixed(1)} px, en büyük adım ${enAdim.toFixed(1)} px (olağan 3,0)`);
    sina(`1 sn kesintiden sonra nesne ileri fırlamaz (taşma ${tasma.toFixed(1)} px), ışınlanmaz (en büyük adım ${enAdim.toFixed(1)} px)`, () => {
      assert.ok(tasma <= 2, `gerçek yerin ${tasma.toFixed(1)} px önüne geçti`);
      assert.ok(enAdim <= 22, `tek karede ${enAdim.toFixed(1)} px`);
    });
  }

  // 11) Gerçek oyun döngüsü: yürüyen arkadaşın yürüme canlandırması kesilmez; dönünce bakış yönü hareketten önce dönmez
  const durus = await p.evaluate(() => new Promise((bitti) => {
    __hazir('client');
    const x0 = game.player.x + 300, y0 = game.player.y - 150, t0 = performance.now() + 50;
    // 2,5 sn sağa, sonra aşağı; 1,5. saniyede bir görüntü 250 ms geç gelir (ardındaki ikisi yığılır)
    const DONUS = 25;
    const yer = (i) => (i <= DONUS ? { x: x0 + i * 18, y: y0 } : { x: x0 + DONUS * 18, y: y0 + (i - DONUS) * 18 });
    const gelis = (i) => i * 100 + (i === 15 ? 250 : i === 16 ? 152 : i === 17 ? 54 : 0);
    let i = 0;
    const asilDongu = window.gameLoop;
    window.gameLoop = function (...a) {
      while (i < 45 && performance.now() >= t0 + gelis(i)) {
        const k = yer(i);
        uzakOyunculariGuncelle({ kurucu: { name: 'Kurucu', charKey: 'kinkin', x: k.x, y: k.y, hp: 3, maxHp: 3, walk: (i + 1) / 10, facing: i < DONUS ? 0 : 1.57, lastSeen: 1.7e12 + i * 100 } });
        i++;
      }
      return asilDongu.apply(this, a);
    };
    const o = { t: [], x: [], y: [], yuru: [], yon: [], donusGelis: null };
    const kare = (t) => {
      const rp = online.remotePlayers.kurucu;
      if (rp && Number.isFinite(rp.x)) { o.t.push(t - t0); o.x.push(rp.x); o.y.push(rp.y); o.yuru.push(rp.yurume > 0 ? 1 : 0); o.yon.push(rp.facing); }
      if (o.donusGelis === null && i > DONUS) o.donusGelis = t - t0;
      if (performance.now() < t0 + 4600) requestAnimationFrame(kare);
      else { window.gameLoop = asilDongu; online.mode = null; endGame(false); bitti(o); }
    };
    requestAnimationFrame(kare);
  }));
  {
    let kesinti = 0, yonAni = null, hareketAni = null;
    for (let k = 1; k < durus.t.length; k++) {
      const t = durus.t[k];
      if (t > 700 && t < 4300 && durus.yuru[k] === 0) kesinti++;
      if (yonAni === null && t > 1000 && Math.abs(durus.yon[k] - 1.57) < 0.5) yonAni = t;
      // hareket yönü: son 4 karenin yolu aşağıya dönük mü
      if (hareketAni === null && k >= 4 && t > 1000) { const dx = durus.x[k] - durus.x[k - 4], dy = durus.y[k] - durus.y[k - 4]; if (dy > Math.abs(dx) && dy > 1) hareketAni = t; }
    }
    console.log(`duruş: yürürken canlandırması kesilen kare ${kesinti}; dönüş görüntüsü ${durus.donusGelis && durus.donusGelis.toFixed(0)} ms'de geldi, yön ${yonAni && yonAni.toFixed(0)} ms'de, hareket ${hareketAni && hareketAni.toFixed(0)} ms'de döndü`);
    sina(`yürüyen arkadaşın yürüme canlandırması kesilmez (${kesinti} kare kesildi; bir görüntü 250 ms geç geldi)`, () => {
      assert.ok(durus.t.length > 150, `yeterli kare yok: ${durus.t.length}`);
      assert.equal(kesinti, 0);
    });
    sina(`bakış yönü hareketle birlikte döner (yön ${yonAni && yonAni.toFixed(0)} ms, hareket ${hareketAni && hareketAni.toFixed(0)} ms), ondan önce değil`, () => {
      assert.ok(yonAni !== null && hareketAni !== null, 'dönüş görülmedi');
      assert.ok(yonAni >= hareketAni - 70, `yön hareketten ${(hareketAni - yonAni).toFixed(0)} ms önce döndü`);
      assert.ok(yonAni <= hareketAni + 200, `yön hareketten ${(yonAni - hareketAni).toFixed(0)} ms sonra döndü`);
    });
  }

  // 12) Konuğun kendi avcısı yereldir (ağdan düzeltilmez: ışınlanma ve lastik bant olmaz); kamera titremez
  const kendi = await p.evaluate(() => new Promise((bitti) => {
    __hazir('client');
    game.walls = [];
    game.player.x = game.worldW / 2; game.player.y = game.worldH / 2;
    if (typeof kameraAniKonumla === 'function') kameraAniKonumla();
    const o = { t: [], x: [], y: [], cx: [], cy: [] };
    const t0 = performance.now();
    let n = 0;
    const zamanla = setInterval(() => {
      game.inputDir.x = 1; game.inputDir.y = 0.3;
      // kurucunun durumu ve oyuncu listesi (kendi kaydım bambaşka bir yerde: eski bir yazımım geri dönmüş gibi)
      durumGeldi({ lvl: game.level, bd: 0, bt: 0, lt: 0, g: [], e: [], p: [] });
      oyuncularDegisti({ ben: { name: 'Ben', charKey: 'kinkin', x: 50, y: 50, hp: 3, maxHp: 3, walk: 0, facing: 0 }, kurucu: { name: 'Kurucu', charKey: 'kinkin', x: 100 + n++, y: 100, hp: 3, maxHp: 3, walk: 1, facing: 0 } });
    }, 100);
    const kare = (t) => {
      o.t.push(t); o.x.push(game.player.x); o.y.push(game.player.y); o.cx.push(game.camera.x); o.cy.push(game.camera.y);
      if (performance.now() - t0 < 2600) requestAnimationFrame(kare);
      else { clearInterval(zamanla); game.inputDir.x = 0; game.inputDir.y = 0; const hiz = game.player.speed; online.mode = null; endGame(false); o.hiz = hiz; bitti(o); }
    };
    requestAnimationFrame(kare);
  }));
  {
    let isinlanma = 0, geri = 0, enEkran = 0, enKamera = 0, say = 0;
    // Düzenli kare aralığı makinenin ekran tazeleme hızından ölçülür (ortanca kare süresi): 60 Hz'de 16,7 ms, 144 Hz'de ~6,9 ms.
    // Eskiden 16,7 ms sabitti; 120/144 Hz ekranlı makinede hiç "düzenli kare" bulunmuyordu (eşik değil ölçüm düzeltildi).
    const dtler = kendi.t.slice(1).map((t, k) => t - kendi.t[k]).sort((x, y) => x - y);
    const KARE = dtler[dtler.length >> 1] || 16.7, KARE_TOL = Math.max(1, KARE * 0.09);
    for (let i = 2; i < kendi.t.length; i++) {
      const dt = kendi.t[i] - kendi.t[i - 1], dt1 = kendi.t[i - 1] - kendi.t[i - 2];
      const adim = Math.hypot(kendi.x[i] - kendi.x[i - 1], kendi.y[i] - kendi.y[i - 1]);
      if (adim > kendi.hiz * Math.min(dt, 50) / 1000 * 1.05 + 0.5) isinlanma++;
      if (kendi.x[i] < kendi.x[i - 1] - 0.01) geri++;
      // düzenli karelerde (ortanca kare süresi), yürüyüş oturduktan sonra: avcının ekrandaki yerinin ve kameranın ikinci farkı
      // (yalnız engelsiz yürünen kareler: adım hız × süre kadar)
      const serbest = (k) => Math.abs(Math.hypot(kendi.x[k] - kendi.x[k - 1], kendi.y[k] - kendi.y[k - 1]) - kendi.hiz * (kendi.t[k] - kendi.t[k - 1]) / 1000) < 0.1;
      if (kendi.t[i] - kendi.t[0] > 1200 && Math.abs(dt - KARE) < KARE_TOL && Math.abs(dt1 - KARE) < KARE_TOL && serbest(i) && serbest(i - 1)) {
        const ex = (k) => kendi.x[k] - kendi.cx[k], ey = (k) => kendi.y[k] - kendi.cy[k];
        enEkran = Math.max(enEkran, Math.hypot(ex(i) - 2 * ex(i - 1) + ex(i - 2), ey(i) - 2 * ey(i - 1) + ey(i - 2)));
        enKamera = Math.max(enKamera, Math.hypot(kendi.cx[i] - 2 * kendi.cx[i - 1] + kendi.cx[i - 2], kendi.cy[i] - 2 * kendi.cy[i - 1] + kendi.cy[i - 2]));
        say++;
      }
    }
    console.log(`kendi avcım: ${kendi.t.length} kare, ışınlanma ${isinlanma}, geri adım ${geri}; kamera (düzenli ${say} kare, ${KARE.toFixed(1)} ms): ekrandaki yerin 2. farkı en ${enEkran.toFixed(2)} px, kameranın ${enKamera.toFixed(2)} px`);
    sina(`konuğun kendi avcısı ağdan düzeltilmez (ışınlanma ${isinlanma}, geri adım ${geri})`, () => {
      assert.ok(kendi.t.length > 100, `yeterli kare yok: ${kendi.t.length}`);
      assert.equal(isinlanma, 0); assert.equal(geri, 0);
      assert.ok(kendi.x[kendi.x.length - 1] - kendi.x[0] > 150, 'avcı yürümedi');
    });
    sina(`düz yürürken kamera titremez (ekrandaki yerin kareden kareye ikinci farkı en çok ${enEkran.toFixed(2)} px)`, () => {
      assert.ok(say >= 10, `düzenli kare az (makine yüklü): ${say}`);
      assert.ok(enEkran <= 0.6, `avcı ekranda ${enEkran.toFixed(2)} px titredi`);
      assert.ok(enKamera <= 0.6, `kamera ${enKamera.toFixed(2)} px titredi`);
    });
  }

  // 13) Tel düzeni: yeni sürüm yalnız kuralların (firebase/database.rules.json, DEĞİŞMEDİ) izin verdiği alanları yazar;
  //     gönderim anı eski "lastSeen" alanında gider (her konum yazımında; kurucu her seferinde)
  const tel = await p.evaluate(async () => {
    const asil = rtdb.patch, yazimlar = [];
    rtdb.patch = (yol, govde) => { yazimlar.push([yol, JSON.parse(JSON.stringify(govde))]); return Promise.resolve(govde); };
    const bos = () => new Promise((r) => setTimeout(r, 0));
    const sonuc = {};
    try {
      for (const mod of ['client', 'host']) {
        __hazir(mod);
        yazimlar.length = 0;
        game.ghosts = mod === 'host' ? [{ x: 10, y: 20, hp: 2, maxHp: 2, size: 40, vx: 1, vy: 0 }] : [];
        const zaman = [];
        for (let i = 0; i < 4; i++) {
          if (i < 2) { game.player.x += 7; game.player.walkTimer = 0.1 * (i + 1); } else game.player.walkTimer = 0; // sonra durur
          const once = Date.now(); mpPush(); await bos(); await bos(); zaman.push(once);
        }
        const oyuncu = yazimlar.filter(([y]) => y.endsWith('/players/ben')).map(([, g]) => g);
        const durum = yazimlar.filter(([y]) => y.endsWith('/state')).map(([, g]) => g);
        sonuc[mod] = { oyuncu, durum, zaman };
        online.mode = null; endGame(false);
      }
    } finally { rtdb.patch = asil; online.mode = null; }
    return sonuc;
  });
  {
    const kural = JSON.parse(fs.readFileSync(path.join(WWW, '..', 'firebase', 'database.rules.json'), 'utf8')).rules.rooms.$roomId;
    const izinli = (dugum) => new Set(Object.keys(dugum).filter((k) => !k.startsWith('.') && !k.startsWith('$')));
    const oyuncuAlan = izinli(kural.players.$uid), durumAlan = izinli(kural.state), hayaletAlan = izinli(kural.state.g.$i), mermiAlan = izinli(kural.state.e.$i);
    const fazla = [];
    for (const mod of ['client', 'host']) {
      for (const g of tel[mod].oyuncu) for (const k of Object.keys(g)) if (!oyuncuAlan.has(k)) fazla.push(`players.${k}`);
      for (const d of tel[mod].durum) {
        for (const k of Object.keys(d)) if (!durumAlan.has(k)) fazla.push(`state.${k}`);
        for (const h of d.g || []) for (const k of Object.keys(h)) if (!hayaletAlan.has(k)) fazla.push(`state.g.${k}`);
        for (const h of d.e || []) for (const k of Object.keys(h)) if (!mermiAlan.has(k)) fazla.push(`state.e.${k}`);
      }
    }
    const konumlu = tel.client.oyuncu.filter((g) => 'x' in g);
    const damgaYakin = (g, i, z) => typeof g.lastSeen === 'number' && Number.isInteger(g.lastSeen) && Math.abs(g.lastSeen - z[Math.min(i, z.length - 1)]) < 2000;
    console.log(`tel: konuk ${tel.client.oyuncu.length} oyuncu yazımı (${konumlu.length} konumlu), kurucu ${tel.host.oyuncu.length} oyuncu + ${tel.host.durum.length} durum yazımı`);
    sina('yeni sürüm kuralların izin vermediği alan yazmaz (kurallar değişmedi; eski sürümler aynı odada oynar)', () => {
      assert.deepEqual([...new Set(fazla)], []);
      assert.ok(tel.host.durum.length >= 3 && tel.client.oyuncu.length >= 2, 'yazım yakalanmadı');
      // eski alıcıların okuduğu alanlar yerinde
      assert.ok(konumlu.length >= 2 && konumlu.every((g) => Number.isInteger(g.x) && typeof g.walk === 'number'), 'konum yazımı eksik');
      assert.ok(tel.host.durum.every((d) => Array.isArray(d.g) && Array.isArray(d.e) && typeof d.lvl === 'number'), 'durum yazımı eksik');
    });
    const kurucuDamga = tel.host.oyuncu.filter((g) => 'lastSeen' in g), konukDamga = tel.client.oyuncu.filter((g) => 'lastSeen' in g);
    sina(`her konum yazımı gönderim anını taşır (lastSeen); kurucu yerinde dururken de her seferinde yazar (${kurucuDamga.length}/4)`, () => {
      assert.ok(konumlu.every((g) => damgaYakin(g, 0, tel.client.zaman)), `konum yazımında lastSeen yok ya da saat değil: ${JSON.stringify(konumlu[0])}`);
      assert.equal(kurucuDamga.length, 4);
      assert.ok(kurucuDamga.every((g, i) => damgaYakin(g, i, tel.host.zaman)), 'kurucu yazımında lastSeen saat değil');
      const d = kurucuDamga.map((g) => g.lastSeen);
      assert.ok(d.every((v, i) => i === 0 || v >= d[i - 1]), `damga geri gitti: ${d.join(',')}`);
      // duran konuk her seferinde yazmaz (5 sn'de bir): son iki turda en çok bir yazım (walk 0)
      assert.ok(konukDamga.length <= 3, `duran konuk ${konukDamga.length} kez yazdı`);
    });
  }

  // 14) Konuk, oyun durumunu kurucunun damgasıyla zamanlar: oynak ağda hayalet sabit hızla yürür (gerçek durumGeldi yolu)
  const hayalet = await p.evaluate(() => {
    __hazir('client');
    let s = 99; const r = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    const asilSaat = window.agSaati; let saat = 0;
    window.agSaati = () => saat;
    const kare = [];
    try {
      let sira = 0, son = 0;
      const gelisler = []; for (let i = 0; i < 70; i++) { son = Math.max(son, i * 100 + 40 + 70 * r()); gelisler.push(son); }
      for (let t = 0; t <= 7000; t += 1000 / 60) {
        while (sira < 70 && gelisler[sira] <= t) {
          saat = gelisler[sira];
          online.cachedRoom.players = { kurucu: { name: 'Kurucu', lastSeen: 1.7e12 + sira * 100 } };
          durumGeldi({ lvl: game.level, bd: 0, bt: 0, lt: 0, g: [{ i: 7, x: 500 + sira * 15, y: 300 + Math.round(40 * Math.sin(sira / 9)), hp: 1e6, maxHp: 1e6, size: 40, isBoss: 0, isShooter: 0, frozen: 0 }], e: [{ i: 3, x: 100 + sira * 30, y: 900, vx: 300, vy: 0, isBoss: 0 }], p: [] });
          sira++;
        }
        const g = game.ghosts[0], e = game.enemyProjectiles[0];
        if (!g) continue;
        const gecikme = akisGecikme(online.durumAkis, t);
        aradegerle(g, t, gecikme); if (e) aradegerle(e, t, gecikme);
        kare.push([t, g.x, g.y, gecikme, e ? e.x : NaN]);
      }
    } finally { window.agSaati = asilSaat; online.mode = null; endGame(false); }
    return kare;
  });
  {
    const m = olcu(hayalet, 2500, 6700);
    const mermi = olcu(hayalet.map((k) => [k[0], k[4], 0]), 2500, 6700);
    console.log(`durum akışı (kurucu damgalı): hayalet ${kisa(m)} · mermi ${kisa(mermi)}`);
    sina(`oynak ağda hayalet sabit hızla yürür (p5…p95 ${m.p05.toFixed(0)}…${m.p95.toFixed(0)} px/sn), geri çekilmez`, () => {
      assert.ok(m.med > 135 && m.med < 170, `hız yanlış: ${m.med.toFixed(0)} px/sn (beklenen ~152)`);
      assert.ok(m.p95 <= m.med * 1.12 && m.p05 >= m.med * 0.88, `hız oynak: ${m.p05.toFixed(0)}…${m.p95.toFixed(0)} px/sn`);
      assert.equal(m.geri, 0); assert.equal(m.duran, 0);
    });
    sina(`düşman mermisi gönderilen hızıyla uçar (p5…p95 ${mermi.p05.toFixed(0)}…${mermi.p95.toFixed(0)} px/sn, beklenen 300)`, () => {
      assert.ok(mermi.p95 <= 300 * 1.1 && mermi.p05 >= 300 * 0.9, `mermi hızı oynak: ${mermi.p05.toFixed(0)}…${mermi.p95.toFixed(0)}`);
      assert.equal(mermi.geri, 0);
    });
  }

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
