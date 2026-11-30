// Hayalet Avcıları: çevrimiçi oyunda konuğun (istemcinin) gördüğü hareketin akıcılığı.
// Şikâyet: "online oynarken katılımcı oyuncular çok donuyor". Ölçülen iki kök neden burada sınanır:
//   1) Görüntünün geliş anı performance.now(), ara değerleme ise kare saatiyle (requestAnimationFrame zamanı)
//      yürüyordu: her görüntüden sonraki karede nesne yerinde sayıyordu (kusursuz ağda karelerin ~%13'ü duruyordu).
//   2) Kurucu bir yazımın onayı gelmeden yenisini göndermiyordu: gidiş-dönüşü 100 ms'yi aşan ağda saniyede 10 yerine
//      3-5 görüntü gidiyor, konukta hayaletler ve öbür oyuncular durup durup sıçrıyordu.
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
    assert.ok(Math.abs(yenidenYuru.son - 300) < 1 + 200 * 0.16, `son yer ${yenidenYuru.son.toFixed(1)}`); // en çok ileri kestirim kadar önde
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
