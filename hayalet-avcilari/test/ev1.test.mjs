// Hayalet Avcıları: EV1 — girilebilir evler (EV-SARTNAME §8 test tablosu, 11 madde).
// Yolculuk haritasında bölüm başına 1 ev (2-5. bölge), yeri bölüm + ülkeden tohumlu, yolculukHaritaKur'un en sonunda; kapıda
// SANDIK.evBekleme durunca girilir, SANDIK.evPerde boyunca "içeride arar" (hasarsız, hedeflenmez), çıkışta sandık tablosundan tek
// ganimet (sıra 2) kapı önüne düşer; çevrimiçinde state.sd'nin 2. biti ve "sandik" olayı pi 2.
// Çalıştırma: node test/ev1.test.mjs   (Playwright + Chromium; ağ ve Firebase gerekmez)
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
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof gorsel === 'function' && !!gorsel('ui-can-cubugu') && typeof evBilgisi === 'function' && typeof yolculukEvKur === 'function', null, { timeout: 20000 });
  // Temiz tek kişilik oyun, döngü durdurulmuş (update/sandikGuncelle elle çağrılır); az hareket kapalı
  const temiz = `startGame(); _donguNo++; game.ghosts = []; game.spawnTimer = 1e9; game.player.invuln = 1e9; window.__azGercek = window.__azGercek || aeAzHareket; aeAzHareket = () => false;`;

  // (1)-(4) + (11): L1-20 klasik + 10 ailenin birer ülkesi
  const aileler = await p.evaluate(() => { const g = {}; for (const u of ULKELER) if (!g[u.aile]) g[u.aile] = u.kod; return g; });
  const KURLAR = [...Array.from({ length: 20 }, (_, i) => ({ bolum: i + 1 })), ...Object.values(aileler).map((u) => ({ tur: u }))];
  const haritalar = [];
  for (const kur of KURLAR) {
    haritalar.push(await p.evaluate(({ kur, temiz }) => {
      eval(temiz);
      if (kur.tur) { startGame({ tur: true, ulke: ulkeKodla(kur.tur).sira }); _donguNo++; }
      const kurBolum = () => { if (!kur.tur) game.level = kur.bolum; buildWalls(); buildWaters(); buildHazards(); };
      kurBolum();
      const ev = game.ev, ad = kur.tur || `bölüm ${kur.bolum}`, sorun = [];
      const ilk = ev && JSON.stringify([ev.anahtar, ev.bolge, ev.x, ev.y]);
      kurBolum();
      const ev2 = game.ev, ikinci = ev2 && JSON.stringify([ev2.anahtar, ev2.bolge, ev2.x, ev2.y]);
      if (!ev2) return { ad, var: false, sorun };
      const u = typeof turUlkesi === 'function' ? turUlkesi() : null;
      const beklenenAnahtar = u ? 'ev-' + (u.aile === 'SV' ? 'SH' : u.aile) /* TTR1: savan evi Sahel eviyle */ : 'ev-tema' + ((game.level - 1) % 6 + 1);
      const evDuvar = game.walls.filter((o) => o.ev);
      // (3) çizilen kutular (UST1 kuralları; sınama ust1.test ile aynı daraltma)
      const temaK = u ? u.kod : ((game.level - 1) % 6 + 6) % 6;
      const kutular = [];
      game.walls.forEach((o, i) => {
        if (i < 4 || o.gecit || o.tur === 'sinir' || o.ev) return;
        kutular.push(['duvar', o.yuva ? { x: o.x, y: o.y, w: o.w, h: o.h } : yolculukCizilenKutu(o, o.tur === 'obje1' || o.tur === 'obje2' ? o.tur : 'duvar', temaK)]);
      });
      for (const q of game._yolculukDonatilar || []) kutular.push(['süs', { x: q.x - q.w / 2, y: q.y - q.h / 2, w: q.w, h: q.h }]);
      for (const yv of game.yuvalar || []) { const r = yv.r || 32; kutular.push(['yuva', { x: yv.x - r * 1.1, y: yv.y - r * 1.1, w: r * 2.2, h: r * 2.2 }]); }
      for (const o of game.waters || []) kutular.push([o.gecit ? 'nehir' : 'su', { x: o.x - 4, y: o.y - 4, w: o.w + 8, h: o.h + 8 }]);
      for (const o of game.spikes || []) kutular.push(['diken', { x: o.x - 3, y: o.y - 3, w: o.w + 6, h: o.h + 6 }]);
      for (const o of game.lavas || []) kutular.push(['lav', o]);
      for (const s of game.sandiklar || []) kutular.push(['sandık', sandikCizilenKutu(s.x, s.y)]);
      const kes = (a, c) => Math.min(a.x + a.w, c.x + c.w) - Math.max(a.x, c.x) > 4 && Math.min(a.y + a.h, c.y + c.h) - Math.max(a.y, c.y) > 4;
      const R = { x: ev2.x, y: ev2.y, w: ev2.w, h: ev2.h };
      for (const [tip, c] of kutular) if (kes(R, c)) sorun.push(`${ad} ev × ${tip} @${Math.round(c.x)},${Math.round(c.y)}`);
      // Kapı önü (çıkış ve ganimet yeri) hiçbir resmin altında değil
      const onu = { x: ev2.kapi.x - SANDIK.evKapiBosluk, y: ev2.kapi.y, w: 2 * SANDIK.evKapiBosluk, h: SANDIK.evGanimetDy + 24 };
      for (const [tip, c] of kutular) if (tip !== 'nehir' && kes(onu, c)) sorun.push(`${ad} kapı önü × ${tip} @${Math.round(c.x)},${Math.round(c.y)}`);
      // Köprü ağzı bantları (yolculuk.test 5. sınaması): ev kutusu girmez
      for (const z of game._yolculukDuzen.zones) for (const [b0, b1] of [[z.gate.x0 - 160, z.gate.x0], [z.gate.x1, z.gate.x1 + 160]]) {
        if (R.x < b1 && R.x + R.w > b0) sorun.push(`${ad} ev köprü ağzında (g${z.i})`);
      }
      for (const s of game.sandiklar || []) {
        const dd = Math.hypot(s.x - (ev2.x + ev2.w / 2), s.y - (ev2.y + ev2.h / 2));
        if (dd < SANDIK.evSandikUzak) sorun.push(`${ad} sandığa ${Math.round(dd)} px`);
      }
      // Boy: 2,2-2,6 avcı boyu (2,4 avcı = 163 px)
      if (ev2.h < 150 || ev2.h > 177) sorun.push(`${ad} ev boyu ${ev2.h}`);
      // (4) kapı önü yürünebilir; başlangıç → kapı önü ve başlangıç → arena yolu (köprüler açık)
      const A = YOLCULUK_AYAR, bas = yolculukBaslangic();
      const acik = game.kopruAcik.slice();
      game.kopruAcik = new Array(A.zoneCount).fill(true);
      const yuru = yolculukYuruyebilir(ev2.cikis.x, ev2.cikis.y, 22);
      const kapiya = yolculukYolVarMi(bas.x, bas.y, ev2.cikis.x, ev2.cikis.y);
      const arenaya = yolculukYolVarMi(bas.x, bas.y, A.worldW - A.startW, A.worldH / 2);
      game.kopruAcik = acik;
      const kapiEvde = !yolculukYuruyebilir(ev2.kapi.x, ev2.kapi.y - 30, 4); // ayak izi gerçekten çarpışır
      // (3) evsiz kurulumla birebir: duvarlar (ev hariç), süsler, sandıklar, yuvalar ve ulaşılırlıkları
      const imza = () => JSON.stringify([game.walls.filter((o) => !o.ev).map((o) => [o.x, o.y, o.w, o.h]),
        (game._yolculukDonatilar || []).map((q) => [q.tur, q.x, q.y]), (game.sandiklar || []).map((s) => [s.i, s.x, s.y]),
        (game.yuvalar || []).map((y) => [y.x, y.y, !!y.ulasilir]), game.waters.length, game.spikes.length, game.lavas.length]);
      const evli = imza(), sandikAdet = game.sandiklar.length;
      const sakla = {};
      for (const k of Object.keys(GORSEL_LISTESI)) if (k.startsWith('pr-ev-')) { sakla[k] = GORSEL_LISTESI[k]; delete GORSEL_LISTESI[k]; }
      kurBolum();
      const evsiz = imza(), evsizEv = game.ev, evsizSandik = game.sandiklar.length, evsizDuvar = game.walls.filter((o) => o.ev).length;
      Object.assign(GORSEL_LISTESI, sakla);
      kurBolum();
      return { ad, var: true, ayni: ilk === ikinci, i: ev2.i, tur: ev2.tur, bolge: ev2.bolge, kademe: ev2.kademe, anahtar: ev2.anahtar, beklenenAnahtar,
        evDuvar: evDuvar.length, sorun, yuru, kapiya, arenaya, kapiEvde, ayniHarita: evli === evsiz, evsizEv: !!evsizEv, evsizSandik, sandikAdet, evsizDuvar,
        geriGeldi: !!game.ev && JSON.stringify([game.ev.anahtar, game.ev.x, game.ev.y]) === JSON.stringify([ev2.anahtar, ev2.x, ev2.y]) };
    }, { kur, temiz }));
  }
  await sina(`EV1 (1) ${haritalar.length} haritada (20 klasik + ${Object.keys(aileler).length} aile) tam 1 ev, bölge 2-5, doğru anahtar`, async () => {
    for (const h of haritalar) {
      assert.ok(h.var, `${h.ad}: ev yok`);
      assert.equal(h.evDuvar, 1, `${h.ad}: ${h.evDuvar} ev duvarı`);
      assert.equal(h.i, 2); assert.equal(h.tur, 'ev');
      assert.ok(h.bolge >= 2 && h.bolge <= 5, `${h.ad}: bölge ${h.bolge}`);
      assert.equal(h.anahtar, h.beklenenAnahtar, h.ad);
      assert.equal(h.sandikAdet, 2, `${h.ad}: sandık listesi ${h.sandikAdet}`);
    }
  });
  await sina('EV1 (2) yerleşim belirlenimli (iki kurulumda konum ve anahtar aynı)', async () => {
    for (const h of haritalar) assert.ok(h.ayni, `${h.ad}: iki kurulumda ev farklı`);
  });
  await sina('EV1 (3) ev resmi hiçbir çizilen kutuya binmez; evden önceki yerleşim evsiz kurulumla birebir aynı', async () => {
    const sorun = haritalar.flatMap((h) => h.sorun);
    assert.equal(sorun.length, 0, sorun.slice(0, 4).join(' | '));
    for (const h of haritalar) assert.ok(h.ayniHarita, `${h.ad}: ev önceki yerleşimi değiştirdi`);
  });
  await sina('EV1 (4) kapı önü yürünebilir; başlangıç → kapı önü ve → arena yolu var; ayak izi çarpışır', async () => {
    for (const h of haritalar) {
      assert.ok(h.yuru, `${h.ad}: kapı önü yürünemez`);
      assert.ok(h.kapiya, `${h.ad}: kapıya yol yok`);
      assert.ok(h.arenaya, `${h.ad}: arenaya yol yok`);
      assert.ok(h.kapiEvde, `${h.ad}: ayak izi çarpışmıyor`);
    }
  });

  // (5) Tetik ve bir kez
  await sina('EV1 (5) 0,4 sn girmez, 0,6 sn girer; perde 1,6 sn; çıkış kapının 28 px altında; ganimet kapı önündeki iniş noktasında (SND3); ikinci giriş yok; seyirci giremez', async () => {
    const r = await p.evaluate((temiz) => {
      eval(temiz);
      const ev = game.ev, pl = game.player;
      pl.x = ev.kapi.x; pl.y = ev.kapi.y + 26;
      const n0 = game.pickups.length;
      for (let k = 0; k < 4; k++) sandikGuncelle(0.1);
      const girmedi = !game.evPerde && !ev.acik, ilerleme = ev.ilerleme;
      sandikGuncelle(0.2); // 0,6 sn
      const girdi = !!game.evPerde && ev.acik, perdeSure = game.evPerde && game.evPerde.sure, girisPikap = game.pickups.length - n0;
      for (let k = 0; k < 15; k++) sandikGuncelle(0.1);
      const sururken = !!game.evPerde;
      sandikGuncelle(0.1); sandikGuncelle(0.1);
      const bitti = !game.evPerde, cikisDy = Math.round(pl.y - ev.kapi.y), cikisDx = Math.round(pl.x - ev.kapi.x);
      const pikap = game.pickups.length - n0, pk = game.pickups[game.pickups.length - 1];
      // İkinci kez: kapıda 2 sn dur
      pl.x = ev.kapi.x; pl.y = ev.kapi.y + 26;
      for (let k = 0; k < 20; k++) sandikGuncelle(0.1);
      const ikinciPerde = !!game.evPerde, ikinciPikap = game.pickups.length - n0, ikinciAc = sandikAc(2);
      // Seyirci (yeni bölüm, ev kapalı)
      buildWalls(); buildWaters(); buildHazards();
      const ev2 = game.ev;
      pl.dead = true; pl.x = ev2.kapi.x; pl.y = ev2.kapi.y + 26;
      for (let k = 0; k < 20; k++) sandikGuncelle(0.1);
      const seyirci = ev2.acik || !!game.evPerde;
      pl.dead = false;
      return { girmedi, ilerleme, girdi, perdeSure, girisPikap, sururken, bitti, cikisDy, cikisDx, pikap, omur: pk && pk.life,
        inis: sandikInisNoktalari({ i: 2, x: ev.kapi.x, y: ev.kapi.y, bolge: ev.bolge }, 1, sandikTuz())[0], yer: pk && [pk.x, pk.y],
        ganimetDy: pk && pk.y - ev.kapi.y, ganimetDx: pk && pk.x - ev.kapi.x, ikinciPerde, ikinciPikap, ikinciAc, seyirci };
    }, temiz);
    assert.ok(r.girmedi, '0,4 sn sonra girdi'); assert.ok(r.ilerleme > 0.3, `ilerleme ${r.ilerleme}`);
    assert.ok(r.girdi, '0,6 sn sonra girmedi'); assert.equal(r.perdeSure, 1.6);
    assert.equal(r.girisPikap, 0, 'tek kişilikte ganimet girişte düştü');
    assert.ok(r.sururken, '1,5 sn sonra perde bitti'); assert.ok(r.bitti, '1,7 sn sonra perde sürüyor');
    assert.equal(r.cikisDy, 28); assert.equal(r.cikisDx, 0);
    assert.equal(r.pikap, 1, 'ganimet pikabı'); assert.equal(r.omur, 20);
    assert.deepEqual(r.yer, [r.inis.x, r.inis.y], 'ganimet iniş noktasında değil');
    const evUzak = Math.hypot(r.ganimetDx, r.ganimetDy);
    if (r.inis.yedek === 2) { assert.equal(r.ganimetDy, 48); assert.equal(r.ganimetDx, 0); } // sabit yedek: kapının 48 px altı
    else assert.ok(evUzak <= 92.01 && (r.inis.yedek !== 0 || evUzak >= 45.99), `ev ganimeti kapıdan ${evUzak.toFixed(1)} px`);
    assert.equal(r.ikinciPerde, false, 'ikinci girişte perde'); assert.equal(r.ikinciPikap, 1, 'ikinci ganimet'); assert.equal(r.ikinciAc, null);
    assert.equal(r.seyirci, false, 'seyirci girdi');
  });

  // (6) Perdede hasarsız, hedeflenmez, ateş yok
  await sina('EV1 (6) perdede hayalet teması ve düşman mermisi can düşürmez; ateş yok; görünmez (hedef değil); bitince 0,4 sn daha', async () => {
    const r = await p.evaluate((temiz) => {
      eval(temiz);
      const ev = game.ev, pl = game.player;
      pl.x = ev.kapi.x; pl.y = ev.kapi.y + 26;
      for (let k = 0; k < 4; k++) sandikGuncelle(0.1);
      sandikGuncelle(0.2);
      const perde = !!game.evPerde;
      pl.invuln = 0;
      const hp0 = pl.hp;
      game.ghosts = [{ x: pl.x, y: pl.y, r: 22, hp: 50, maxHp: 50, size: 40, speed: 0, cikis: 0 }];
      game.projectiles = []; game.lastFire = 0;
      let mermiHp = hp0;
      for (let k = 0; k < 40; k++) {
        game.enemyProjectiles = [{ x: pl.x, y: pl.y, vx: 0, vy: 0, life: 3 }];
        update(0.025, performance.now());
        if (k === 20) mermiHp = pl.hp;
      }
      const hpPerde = pl.hp, hala = !!game.evPerde, gorunmez = (pl.invisibleUntil || 0) > performance.now();
      const mermi = game.projectiles.filter((q) => q.oyuncuMermisi).length;
      damagePlayer();
      const dogrudan = pl.hp;
      // Perdeyi bitir: 0,4 sn daha görünmez
      for (let k = 0; k < 40 && game.evPerde; k++) { game.ghosts = []; game.enemyProjectiles = []; update(0.05, performance.now()); }
      const sonraGorunmez = (pl.invisibleUntil || 0) > performance.now(), kalanMs = (pl.invisibleUntil || 0) - performance.now();
      game.ghosts = []; game.enemyProjectiles = []; pl.hp = pl.maxHp; pl.invuln = 1e9;
      return { perde, hp0, hpPerde, mermiHp, hala, gorunmez, mermi, dogrudan, sonraGorunmez, kalanMs };
    }, temiz);
    assert.ok(r.perde, 'perde başlamadı');
    assert.ok(r.hala, '1 sn sonra perde bitmiş');
    assert.equal(r.mermiHp, r.hp0, 'perdede temas/mermi can düşürdü');
    assert.equal(r.hpPerde, r.hp0, 'perdede can düştü');
    assert.equal(r.dogrudan, r.hp0, 'perdede damagePlayer can düşürdü');
    assert.ok(r.gorunmez, 'perdede görünür (hedeflenir)');
    assert.equal(r.mermi, 0, 'perdede ateş edildi');
    assert.ok(r.sonraGorunmez && r.kalanMs <= 450, `perde sonrası görünmezlik ${Math.round(r.kalanMs)} ms`);
  });

  // (7) Az hareket
  await sina('EV1 (7) az harekette perde yok: ganimet ve çıkış aynı karede', async () => {
    const r = await p.evaluate((temiz) => {
      eval(temiz);
      aeAzHareket = () => true;
      const ev = game.ev, pl = game.player, n0 = game.pickups.length;
      pl.x = ev.kapi.x; pl.y = ev.kapi.y + 26;
      for (let k = 0; k < 4; k++) sandikGuncelle(0.1);
      const once = game.pickups.length - n0;
      sandikGuncelle(0.2);
      const perde = game.evPerde, pikap = game.pickups.length - n0, dy = Math.round(pl.y - ev.kapi.y);
      aeAzHareket = () => false;
      return { once, perde, pikap, dy, acik: ev.acik };
    }, temiz);
    assert.equal(r.once, 0); assert.equal(r.perde, null, 'az harekette perde var');
    assert.equal(r.pikap, 1, 'ganimet aynı karede düşmedi'); assert.equal(r.dy, 28); assert.ok(r.acik);
  });

  // (8) Ganimet tablosu ve para
  await sina('EV1 (8) sandikGanimet(2) 20.000 tuzda tabloya uyar (± 1,5 puan); para round(1,5 × max(5, 2·L)) = 8 · 15 · 30 · 60; evden düşen para bu', async () => {
    const r = await p.evaluate((temiz) => {
      const say = {}, N = 20000;
      for (let t = 0; t < N; t++) { const g = sandikGanimet(2, String(t), 3, '-', 3); say[g.tur] = (say[g.tur] || 0) + 1; }
      const para = [1, 5, 10, 20].map((l) => sandikGanimet(2, String([...Array(200).keys()].find((t) => sandikGanimet(2, String(t), l, '-', 2).tur === 'para')), l, '-', 2).deger);
      eval(temiz);
      const ev = game.ev;
      let tuz = null;
      for (let t = 1; t <= 5000 && tuz === null; t++) if (sandikGanimet(2, String(t), game.level, yolculukUlkeKodu(), ev.bolge).tur === 'para') tuz = t;
      save.sandikSayac = tuz;
      const pk = evAc();
      return { say, N, tablo: SANDIK.olasilik, para, pk: pk && [pk.kind, pk.value], beklenen: sandikParaMiktari(game.level, 2) };
    }, temiz);
    for (const [tur, bek] of r.tablo) {
      const yuzde = ((r.say[tur] || 0) / r.N) * 100;
      assert.ok(Math.abs(yuzde - bek * 100) <= 1.5, `${tur} %${yuzde.toFixed(2)} (beklenen %${(bek * 100).toFixed(0)})`);
    }
    assert.deepEqual(r.para, [8, 15, 30, 60]);
    assert.deepEqual(r.pk, ['para', r.beklenen]);
  });

  // (9) Bütçe
  await sina('EV1 (9) en kötü ek para (2 orta sandık + ev, tek ganimet) ≤ 25 / 49 / 97 / 194 (SND3 §5) ve gelirin ≤ %10\'u; güç yıldızı beklentisi ≤ 0,24/bölüm', async () => {
    const r = await p.evaluate(() => {
      const L = [1, 5, 10, 20], gelir = { 1: 300, 5: 500, 10: 1126, 20: 3514 };
      const o = Object.fromEntries(SANDIK.olasilik), enKotuPay = o.para + SANDIK.telafiOran * (o.kalp + o.esya + o.silah);
      // Yol sandığı başına beklenen çekiliş (tür olasılığı × ganimet sayısı); boss sandıklarından güç çıkmaz
      const yolCekilis = SANDIK.turSira.reduce((a, k) => { const T = SANDIK.turler[k]; return a + T.yol * (T.sayi[0] + 2 * T.sayi[1] + 3 * T.sayi[2]); }, 0);
      const guc = SANDIK.olasilik.find(([k]) => k === 'guc')[1];
      return { kotu: L.map((l) => ({ l, ek: enKotuPay * (2 * sandikParaMiktari(l, 0) + sandikParaMiktari(l, 2)), gelir: gelir[l] })), guc: guc * (SANDIK.adet * yolCekilis + 1) };
    });
    const sinir = { 1: 25, 5: 49, 10: 97, 20: 194 };
    for (const k of r.kotu) {
      assert.ok(k.ek <= sinir[k.l] + 0.5, `L${k.l} en kötü ek para ${k.ek.toFixed(1)} > ${sinir[k.l]}`);
      assert.ok(k.ek <= k.gelir * 0.10, `L${k.l} %${(k.ek / k.gelir * 100).toFixed(1)}`);
    }
    assert.ok(r.guc <= 0.24 + 1e-9, `güç yıldızı ${r.guc}`);
  });

  // (10) Çevrimiçi sahte durum
  await sina('EV1 (10) kurucu: pi 2 → sd & 4 + kapı önünde pikap, ikinci olay yok; istemci: sd 4 → ev açık, kendi girişinde olay; ODA_SURUM 1 odada ev yok', async () => {
    const r = await p.evaluate((temiz) => {
      eval(temiz);
      Object.assign(online, { mode: 'host', uid: 'ben', roomId: 'ABC234', cachedRoom: { yj: 3, players: {}, hostUid: 'ben' } /* BAY1: yeni oda sürümü 3 */, remotePlayers: {} });
      game.level = 1; buildWalls(); buildWaters(); buildHazards();
      const ev = game.ev, varMi = !!ev, n0 = game.pickups.length;
      applyHostEvent({ type: 'sandik', pi: 2, by: 'u2' });
      const acildi = ev.acik, eklendi = game.pickups.length - n0, pk = game.pickups[game.pickups.length - 1];
      const inis10 = sandikInisNoktalari({ i: 2, x: ev.kapi.x, y: ev.kapi.y, bolge: ev.bolge }, 1, sandikTuz())[0]; // tuz burada oda kodu
      applyHostEvent({ type: 'sandik', pi: 2, by: 'u3' });
      const tekrar = game.pickups.length - n0, maske = sandikDurumMaske();
      // Kurucunun kendi girişi açılmış evde olmaz
      const pl = game.player; pl.x = ev.kapi.x; pl.y = ev.kapi.y + 26;
      for (let k = 0; k < 8; k++) sandikGuncelle(0.1);
      const kurucuPerde = !!game.evPerde;
      // İstemci
      online.mode = 'client'; game.running = true;
      game.level = 1; buildWalls(); buildWaters(); buildHazards();
      const evI = game.ev, once = evI.acik;
      durumGeldi({ sd: 4, p: [], g: [], e: [] });
      const sonra = evI.acik, sandiklarKapali = game.sandiklar.every((s) => !s.acik);
      buildWalls(); buildWaters(); buildHazards();
      const evJ = game.ev; online.pendingEvents = [];
      pl.x = evJ.kapi.x; pl.y = evJ.kapi.y + 26;
      const n1 = game.pickups.length;
      for (let k = 0; k < 6; k++) sandikGuncelle(0.1);
      const olay = online.pendingEvents.filter((e) => e.type === 'sandik').map((e) => e.pi), istemciPerde = !!game.evPerde;
      for (let k = 0; k < 20; k++) sandikGuncelle(0.1);
      const istemciPikap = game.pickups.length - n1;
      // Eski oda
      online.mode = 'host'; online.cachedRoom = { yj: 1, players: {}, hostUid: 'ben' };
      buildWalls(); buildWaters(); buildHazards();
      const eskiEv = game.ev;
      Object.assign(online, { mode: null, uid: null, roomId: null, cachedRoom: null, remotePlayers: {}, pendingEvents: [] });
      game.level = 1; buildWalls(); buildWaters(); buildHazards();
      return { varMi, acildi, eklendi, tekrar, maske, yer: pk && [pk.x, pk.y], inis: inis10, kurucuPerde, once, sonra, sandiklarKapali,
        olay, istemciPerde, istemciPikap, eskiEv };
    }, temiz);
    assert.ok(r.varMi, 'kurucuda ev yok');
    assert.ok(r.acildi); assert.equal(r.eklendi, 1); assert.equal(r.tekrar, 1, 'ikinci olay ganimet ekledi');
    assert.equal(r.maske & 4, 4); assert.deepEqual(r.yer, [r.inis.x, r.inis.y], 'ev ganimeti iniş noktasında değil');
    assert.equal(r.kurucuPerde, false, 'aranmış eve kurucu girdi');
    assert.equal(r.once, false); assert.equal(r.sonra, true, 'sd 4 ile ev açılmadı'); assert.ok(r.sandiklarKapali, 'sd 4 sandık açtı');
    assert.deepEqual(r.olay, [2]); assert.ok(r.istemciPerde, 'istemci perdesi yok'); assert.equal(r.istemciPikap, 0, 'istemci ganimet ekledi');
    assert.equal(r.eskiEv, null, 'eski oda sürümünde ev');
  });

  // (11) Görselsiz + çizim
  await sina('EV1 (11) pr-ev-* kaydı yokken ev kurulmaz, sandıklar aynı; çizim (ev, açık kapı, perde) hatasız', async () => {
    for (const h of haritalar) {
      assert.equal(h.evsizEv, false, `${h.ad}: görselsiz ev kuruldu`);
      assert.equal(h.evsizDuvar, 0, `${h.ad}: görselsiz ev duvarı`);
      assert.equal(h.evsizSandik, 2, `${h.ad}: görselsiz sandık sayısı`);
      assert.ok(h.geriGeldi, `${h.ad}: kayıt geri gelince ev aynı yere kurulmadı`);
    }
    const r = await p.evaluate((temiz) => {
      eval(temiz);
      const ev = game.ev, pl = game.player;
      pl.x = ev.kapi.x; pl.y = ev.kapi.y + 26;
      game.camera.x = pl.x - game.W / 2; game.camera.y = pl.y - game.H / 2;
      render();
      for (let k = 0; k < 6; k++) sandikGuncelle(0.1);
      render();
      const perde = !!game.evPerde;
      for (let k = 0; k < 20; k++) sandikGuncelle(0.1);
      render();
      return { perde, acik: ev.acik };
    }, temiz);
    assert.ok(r.perde && r.acik);
  });

  await p.evaluate(() => { if (window.__azGercek) aeAzHareket = window.__azGercek; endGame(false); });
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
