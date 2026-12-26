// Hayalet Avcıları SFX3: bomba düşüş ıslığı + patlama (kalından inceye perde), hayalet atış sesleri (her tür 10 sürüm), altın "çın çın".
// Çalıştırma: node test/sfx3.test.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const WWW = path.join(KOK, 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.m4a': 'audio/mp4' };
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
const oku = (f) => fs.readFileSync(path.join(WWW, f), 'utf8');
const yorumsuz = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');

// ---------------- (a) dosyalar, kayıt, ölçüm ----------------
const kayit = JSON.parse(fs.readFileSync(path.join(KOK, 'araclar', 'sfx-oyun-kayit.json'), 'utf8'));
const SURUM = { bombaDus: 10, bomba: 10, hAtis: 10, firlat: 10, buyu: 10, yuvarlan: 10, fitil: 10, bossAtis: 10, pickup: 10 };
sina('her yeni ad için en az 10 (pickup 10) dosya diskte ve kayıtta; boyut 1..30 KB; istem var', () => {
  for (const [ad, en] of Object.entries(SURUM)) {
    const e = kayit.sesler[ad];
    assert.ok(e && e.surum_sayisi >= en, `${ad}: kayıtta ${e && e.surum_sayisi}`);
    for (let n = 1; n <= e.surum_sayisi; n++) {
      const f = path.join(WWW, 'sfx', 'oyun', `${ad}-${n}.m4a`);
      assert.ok(fs.existsSync(f), `dosya yok: ${ad}-${n}`);
      const bt = fs.statSync(f).size;
      assert.ok(bt > 1000 && bt <= 30 * 1024, `${ad}-${n}: ${bt} bayt`);
      assert.ok(e.surumler[n - 1].istem, `istem yok: ${ad}-${n}`);
    }
  }
});
sina('yeni sürümlerin istemleri birbirinden farklı', () => {
  for (const ad of Object.keys(SURUM)) {
    const ist = kayit.sesler[ad].surumler.map((s) => s.istem);
    assert.equal(new Set(ist).size, ist.length, `${ad}: tekrarlı istem`);
  }
});
sina('ölçüm: rms ≥ −30 dB, baskın frekans ≤ 9 kHz, süre sınırında (bombaDus 0,45-0,8; pickup 0,25-0,42; diğerleri ≤ 1,2)', () => {
  for (const ad of Object.keys(SURUM)) kayit.sesler[ad].surumler.forEach((s, i) => {
    const o = s.olcum, G = `${ad}-${i + 1} ${JSON.stringify(o)}`;
    assert.ok(o, `ölçüm yok ${ad}-${i + 1}`);
    assert.ok(o.rms_db >= -30, 'rms ' + G);
    assert.ok(o.baskin_hz <= 9000, 'baskın ' + G);
    assert.ok(o.sure >= 0.25 && o.sure <= 1.2, 'süre ' + G);
    if (ad === 'bombaDus') assert.ok(o.sure >= 0.45 && o.sure <= 0.8, 'bombaDus süre ' + G);
  });
});
sina('pickup "çın çın": 6+ sürüm, süre 0,25-0,42 sn, baskın frekans 1,5-6 kHz, rms ≥ −20 dB', () => {
  assert.ok(kayit.sesler.pickup.surum_sayisi >= 6);
  kayit.sesler.pickup.surumler.forEach((s, i) => {
    const o = s.olcum, G = `pickup-${i + 1} ${JSON.stringify(o)}`;
    assert.ok(o.sure >= 0.25 && o.sure <= 0.42, 'süre ' + G);
    assert.ok(o.baskin_hz >= 1500 && o.baskin_hz <= 6000, 'frekans ' + G);
    assert.ok(o.rms_db >= -20, 'rms ' + G);
  });
});
sina('kredi kaydı var; harcanan toplam kalan krediyi aşmaz', () => {
  assert.ok(kayit.kredi.harcanan >= 0 && kayit.kredi.son <= kayit.kredi.limit);
});

// ---------------- (b) kaynak denetimi ----------------
const ss = oku('ses-sentez.js');
sina('SES_DOSYALARI / SES_HACIM / BOSLUK / tanim yedekleri yeni adlar için tanımlı', () => {
  for (const [ad, n0] of Object.entries(SURUM)) { const n = ad === 'pickup' ? 11 : n0; /* SLS4: pickup-11 üretilmiş altın sesi */ assert.ok(new RegExp(`\\b${ad}: ${n}\\b`).test(ss), `SES_DOSYALARI ${ad}: ${n}`); }
  for (const ad of ['bombaDus', 'hAtis', 'bossAtis']) {
    assert.ok(new RegExp(`tanim\\("${ad}"`).test(ss), `tanim ${ad}`);
    assert.ok(new RegExp(`\\b${ad}: 0\\.\\d+`).test(ss), `SES_HACIM ${ad}`);
  }
  for (const ad of ['bombaDus', 'hAtis', 'bossAtis', 'firlat', 'buyu', 'yuvarlan', 'fitil']) assert.ok(new RegExp(`BOSLUK = \\{[^}]*\\b${ad}: \\d+`).test(ss), `BOSLUK ${ad}`);
  assert.ok(/pickup: 0\.25/.test(ss), 'SES_HACIM pickup 0,25 (SLS5 0,85 → 0,45, SLS6 8 Aralık 2026: 0,45 → 0,25, kullanıcı isteğiyle kısıldı)');
  assert.ok(/ONCELIK = new Set\(\[[^\]]*"pickup"/.test(ss), 'pickup ONCELIK\'te');
  assert.ok(/pickup: \[0\.93, 1\.07\]/.test(ss), 'pickup perde ±%7 (SLS4: tek temiz altın sesi, kullanıcı "tonu ile çeşitlendirelim"; SES5 ±%2 karışık kayıtlar içindi)');
});
sina('Math.random oyun mantığına eklenmedi (balon.js, hayalet-atis.js, boss-saldiri.js temiz; game.js\'te yalnız eski kullanımlar)', () => {
  for (const f of ['balon.js', 'hayalet-atis.js', 'boss-saldiri.js']) assert.ok(!/Math\.random/.test(yorumsuz(oku(f))), `${f}: Math.random`);
  const gj = yorumsuz(oku('game.js'));
  for (const satir of gj.split('\n')) if (/audio\.(bomba|bombaDus|hAtis|bossAtis)/.test(satir)) assert.ok(!/Math\.random/.test(satir), satir);
});
sina('bağlama: roket/bomba eşyası/dinamit/boss çağrı biçimleri kaynakta', () => {
  const gj = oku('game.js');
  assert.ok(/audio\.bomba\(1, \[0\.95, 1\.35\]\)/.test(gj), 'roket patlaması: inceye yatkın');
  assert.ok(/audio\.bomba\(1, \[0\.72, 1\.05\]\)/.test(gj), 'bomba eşyası patlaması: kalına yatkın');
  assert.ok(/audio\.bombaDus\(0\.9, \[0\.72, 1\.0\]\)/.test(gj), 'bomba eşyası düşüşü');
  assert.ok(/audio\.bomba\(1, \[0\.72, 1\.05\]\)/.test(oku('hayalet-atis.js')), 'dinamit patlaması kalın');
  assert.equal((oku('boss-saldiri.js').match(/bsAtisSes\(/g) || []).length, 0, 'BSS1: boss vuruşları kendi seslerini çalar (bsAtisSes kalktı)');
});

// ---------------- (c) tarayıcı ----------------
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--autoplay-policy=no-user-gesture-required'] });
const hatalar = [];
async function sayfa(ses) {
  const p = await b.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 1 });
  p.on('pageerror', (e) => hatalar.push(e.stack || e.message));
  await p.addInitScript(() => {
    localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
    window.__kaynaklar = [];
    const asil = AudioContext.prototype.createBufferSource;
    AudioContext.prototype.createBufferSource = function () { const s = asil.call(this); window.__kaynaklar.push(s); return s; };
  });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof balonKullan === 'function' && typeof atisAt === 'function' && typeof audio.sesDosyalariYukle === 'function' && !!GORSEL_LISTESI);
  if (ses) {
    await p.evaluate(() => audio.init());
    await p.waitForFunction(() => audio.sesHazirSayisi() === window.SES_ADLARI.length, null, { timeout: 90000 });
    await p.evaluate(() => audio.sesDosyalariYukle());
  }
  await p.evaluate(() => {
    window.requestAnimationFrame = () => 0; // döngü elle sürülür
    window.__sahne = (ek = {}) => {
      save.playerName = save.playerName || 'Deniz'; save.balon = true; save.balonSarj = 0;
      startGame(); game.paused = false; game.running = true; game.spawnTimer = 1e9; game.bot = null; game.bossSpawnTimer = 1e9;
      game.level = ek.level ?? 9;
      game.walls = []; game.waters = []; game.spikes = []; game.lavas = [];
      game.ghosts = []; game.pickups = []; game.projectiles = []; game.enemyProjectiles = []; game.effects = []; game.particles = [];
      const P = game.player; P.dead = false; P.invuln = 1e9; P.hp = 99; P.maxHp = 99; P.range = 0; game.pet = null; game.lastFire = 1e12;
      P.facing = ek.facing ?? 0; P.x = game.worldW / 2; P.y = game.worldH / 2;
      game.camera.x = P.x - game.W / 2; game.camera.y = P.y - game.H / 2;
      game.mantikKamera.x = P.x - (game.mantikW || game.W) / 2; game.mantikKamera.y = P.y - (game.mantikH || game.H) / 2; // KMR1: hayalet atışı mantık kamerasına bakar
      window.__t = performance.now();
      return P;
    };
    window.__ilerle = (sn, fn, dt = 1 / 60) => { const n = Math.round(sn / dt); for (let i = 0; i < n; i++) { if (window.__sabit && i % 30 === 0) for (const [g, x, y] of window.__sabit) if (g.hp > 0 && Math.hypot(g.x - x, g.y - y) > 50) { g.x = x; g.y = y; } window.__t += dt * 1000; update(dt, window.__t); if (fn) fn(i); } };
    window.__sabit = null;
    window.__atici = (dx, dy, ek = {}) => {
      const P = game.player, g = Object.assign({ x: P.x + dx, y: P.y + dy, r: 22, speed: 0, hp: 9, maxHp: 9, size: 40, isShooter: true, canShoot: true, fireRate: 1e9, nextShot: 0 }, ek);
      game.ghosts.push(g); return g;
    };
    // kayıtçı: ses yöntemleri çağrıları kaydeder (gerçek çalma yok)
    window.__cagri = [];
    window.__kaydet = () => {
      for (const ad of ['bomba', 'bombaDus', 'hAtis', 'bossAtis', 'bossDuz', 'firlat', 'buyu', 'yuvarlan', 'fitil', 'roket', 'fire']) audio[ad] = (...a) => { window.__cagri.push({ ad, a }); return true; };
    };
  });
  return p;
}
const ad = (c) => c.map((x) => x.ad);

try {
  // ---- 1) balon: düşüşte bombaDus, yere değince bomba (3'te bir tam ses), her bomba için önce düşüş ----
  const p = await sayfa(false);
  const bal = await p.evaluate(() => {
    const P = __sahne({ level: 3 }); __kaydet(); __cagri.length = 0;
    for (const [dx, dy] of [[110, 60], [150, 80], [130, 100], [-120, 90], [-150, 110], [20, 140], [50, 150], [-60, 130]]) game.ghosts.push({ x: P.x + dx, y: P.y + dy, r: 22, speed: 0, hp: 4000, maxHp: 4000, size: 40 }); // BAL3: bomba yalnız hayalete yakın atılır
    window.__sabit = game.ghosts.map((g) => [g, g.x, g.y]);
    balonKullan();
    const n = balonDurum().bomba.length;
    const olay = [];
    const ilk = window.__cagri;
    __ilerle(30, () => { while (ilk.length) olay.push(ilk.shift()); });
    window.__sabit = null;
    return { n, olay, sesPerde: BALON.sesPerde, dusPerde: BALON.sesDusPerde, bitti: !balonAktifMi() };
  });
  sina('balon: planlı 12-14 bomba; atılan her biri için düşüşte bombaDus, yere değince bomba; düşüş patlamadan önce', () => {
    assert.ok(bal.bitti && bal.n >= 12 && bal.n <= 14, JSON.stringify({ n: bal.n, bitti: bal.bitti }));
    const dus = bal.olay.filter((o) => o.ad === 'bombaDus'), pat = bal.olay.filter((o) => o.ad === 'bomba');
    assert.ok(dus.length >= 4 && dus.length <= bal.n, 'atılan ' + dus.length); assert.equal(pat.length, dus.length); // BAL3: süre dolunca kalan bombalar iptal
    let d = 0, k = 0;
    for (const o of bal.olay) { if (o.ad === 'bombaDus') d++; else if (o.ad === 'bomba') { k++; assert.ok(d >= k, `${k}. patlama düşüşten önce`); } }
    assert.ok(Math.max(...bal.olay.map((o, i) => bal.olay.slice(0, i + 1).filter((x) => x.ad === 'bombaDus').length - bal.olay.slice(0, i + 1).filter((x) => x.ad === 'bomba').length)) >= 1);
  });
  sina('balon: patlama 3\'te bir tam ses (1), arada kısık (0,45); perde aralığı iletilir', () => {
    const pat = bal.olay.filter((o) => o.ad === 'bomba');
    pat.forEach((o, i) => { assert.equal(o.a[0], i % 3 === 0 ? 1 : 0.45, `${i}. patlama: ${o.a[0]}`); assert.deepEqual(o.a[1], bal.sesPerde); });
    for (const o of bal.olay.filter((o) => o.ad === 'bombaDus')) assert.deepEqual(o.a[1], bal.dusPerde);
    assert.ok(bal.sesPerde[1] - bal.sesPerde[0] >= 0.5 && bal.sesPerde[1] >= 1.3, 'balon: inceye yatkın geniş aralık');
  });

  // ---- 2) hayalet atış türleri kendi sesini çağırır ----
  const atis = await p.evaluate(() => {
    const sonuc = {};
    const dene = (ad, kur, sn = 0.5) => {
      __sahne({ level: 9 }); __kaydet(); __cagri.length = 0; kur(); __ilerle(sn);
      sonuc[ad] = __cagri.map((c) => ({ ad: c.ad, a: c.a }));
    };
    dene('duz', () => __atici(200, 0, { atisTur: 'duz' }));
    dene('boss', () => __atici(200, 0, { atisTur: 'duz', isBoss: true, maxHp: 99, hp: 99 }));
    dene('parabol', () => __atici(200, 0, { atisTur: 'parabol' }));
    dene('buyu', () => __atici(200, 0, { atisTur: 'buyu' }));
    dene('top', () => __atici(200, 0, { atisTur: 'top' }));
    dene('uzak', () => __atici(3000, 0, { atisTur: 'duz' }), 0.3);
    dene('dinamit', () => { const P = game.player; game.ghosts.push({ x: P.x + 200, y: P.y, r: 22, speed: 0, hp: 9, maxHp: 9, size: 40, _din: true, _dinBekle: 0 }); }, 7);
    return sonuc;
  });
  const sade = (a) => ad(a).filter((x) => ['hAtis', 'bossAtis', 'bossDuz', 'firlat', 'buyu', 'yuvarlan', 'fitil', 'bomba', 'fire'].includes(x));
  sina('düz atış: hAtis (fire değil); boss mermisi: bossDuz (BSS1; önceden bossAtis)', () => {
    assert.deepEqual(sade(atis.duz).slice(0, 1), ['hAtis'], JSON.stringify(atis.duz));
    assert.ok(!sade(atis.duz).includes('fire') && !sade(atis.duz).includes('bossAtis') && !sade(atis.duz).includes('bossDuz'));
    assert.deepEqual(sade(atis.boss).slice(0, 1), ['bossDuz'], JSON.stringify(atis.boss));
    assert.ok(!sade(atis.boss).includes('hAtis') && !sade(atis.boss).includes('fire'));
  });
  sina('parabol: firlat, büyü: buyu, top: yuvarlan', () => {
    assert.equal(sade(atis.parabol)[0], 'firlat', JSON.stringify(atis.parabol)); assert.equal(sade(atis.buyu)[0], 'buyu', JSON.stringify(atis.buyu)); assert.equal(sade(atis.top)[0], 'yuvarlan', JSON.stringify(atis.top));
    assert.ok(!sade(atis.parabol).includes('hAtis') && !sade(atis.buyu).includes('hAtis') && !sade(atis.top).includes('hAtis'));
  });
  sina('dinamit: fitil, patlamada bomba (kalın aralık)', () => {
    const s = sade(atis.dinamit);
    assert.equal(s[0], 'fitil', JSON.stringify(atis.dinamit));
    const pat = atis.dinamit.find((c) => c.ad === 'bomba');
    assert.ok(pat, 'dinamit patlama sesi yok'); assert.deepEqual(pat.a[1], [0.72, 1.05]);
  });
  sina('ekran dışı uzak atış sessiz', () => assert.deepEqual(sade(atis.uzak), [], JSON.stringify(atis.uzak)));

  // ---- 3) bomba eşyası: düşüş + patlama; başkasının bombası (izle) düşüş sesi vermez ----
  const esya = await p.evaluate(() => {
    __sahne({ level: 3 }); __kaydet(); __cagri.length = 0;
    const P = game.player;
    bombaAt(P.x, P.y, 0, false);
    const once = __cagri.map((c) => c.ad);
    __ilerle(2);
    const sonra = __cagri.map((c) => ({ ad: c.ad, a: c.a }));
    __cagri.length = 0; bombaAt(P.x, P.y, 0, true); const izle = __cagri.map((c) => c.ad);
    return { once, sonra, izle };
  });
  sina('bomba eşyası: atılınca bombaDus, sonra patlamada bomba; izleyen bomba düşüş sesi vermez', () => {
    assert.deepEqual(esya.once, ['bombaDus']);
    assert.deepEqual(esya.sonra.map((c) => c.ad), ['bombaDus', 'bomba'], JSON.stringify(esya.sonra));
    assert.deepEqual(esya.sonra[0].a, [0.9, [0.72, 1.0]]); assert.deepEqual(esya.sonra[1].a, [1, [0.72, 1.05]]);
    assert.deepEqual(esya.izle, []);
  });
  await p.close();

  // ---- 4) gerçek çalma: perde yayılımı, sınırlar ----
  const q = await sayfa(true);
  const gercek = await q.evaluate(async () => {
    audio.enabled = true; audio.sesGunlugu = [];
    const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
    const durdur = () => { const s = window.__kaynaklar[window.__kaynaklar.length - 1]; try { s.stop(); } catch (_) {} };
    const sonuc = { onceKaynak: 0 };
    // 14 balon bombası: bomba ve bombaDus art arda, 130 ms arayla, her biri çalar çalmaz durdurulur (sayaç serbest kalsın)
    for (let i = 0; i < 14; i++) {
      await bekle(130);
      const o1 = audio.bomba(1, [0.76, 1.35]); if (o1) durdur();
      await bekle(10);
      const o2 = audio.bombaDus(1, [0.80, 1.32]); if (o2) durdur();
    }
    // atış sesleri ve altın: 20'şer çalma
    for (const ad of ['hAtis', 'bossAtis', 'firlat', 'buyu', 'yuvarlan', 'fitil', 'pickup']) {
      for (let i = 0; i < 20; i++) { await bekle(160); if (audio[ad]()) durdur(); }
    }
    const log = audio.sesGunlugu.slice();
    // sınır: bombaDus aynı anda en çok 3 (durdurmadan, 125 ms arayla 8 çağrı)
    await bekle(1200);
    let enCok = 0, kabul = 0;
    for (let i = 0; i < 8; i++) { await bekle(125); if (audio.bombaDus()) kabul++; enCok = Math.max(enCok, audio.sesAktif('bombaDus')); }
    sonuc.dus = { enCok, kabul };
    await bekle(1500);
    // sınır: bomba aynı anda en çok 4
    let enCokB = 0;
    for (let i = 0; i < 10; i++) { await bekle(100); audio.bomba(); enCokB = Math.max(enCokB, audio.sesAktif('bomba')); }
    sonuc.bomba = { enCok: enCokB };
    // toplam ses sınırı: ateş sesleri 10'u geçmez (öncelikliler muaf)
    await bekle(1500);
    let enCokT = 0;
    for (let i = 0; i < 40; i++) { await bekle(50); audio.hAtis(); audio.hit(); audio.fire(); audio.kill(); enCokT = Math.max(enCokT, audio.sesSayisi()); }
    sonuc.toplam = enCokT;
    sonuc.log = log;
    sonuc.secim = window.SES_SECIM ? JSON.parse(JSON.stringify(window.SES_SECIM)) : null; // SES5
    // yeniden başlatma: sürümler farklı dosya mı
    return sonuc;
  });
  const oranlar = (ad) => gercek.log.filter((x) => x.ad === ad).map((x) => x.rate);
  const genislik = (a) => Math.max(...a) - Math.min(...a);
  // ZRH1 (8 Aralık 2026, kullanıcı: "Tonlar birbirini izlesin çok alakasız tonlar peşi sıra gelmemeli"): perde artık ton yürüyüşü (perdeSec:
  // normalize adım 0,05..0,18, yön kalıcı). Eski SFX3 beklentileri (ardışık ≥ 0,1 sıçrama, 14 çalışta ≥ 0,4 genişlik, iki uç) bu kuralla çelişiyordu.
  sina('14 balon bombasında bomba perdesi aralık içinde ve değişiyor (ZRH1 ton yürüyüşü: aralığın en az beşte biri)', () => {
    const r = oranlar('bomba').slice(0, 14);
    assert.equal(r.length, 14, `çalan bomba ${r.length}`);
    assert.ok(genislik(r) >= 0.08, `genişlik ${genislik(r).toFixed(3)} ${r.map((x) => x.toFixed(2))}`);
    assert.ok(Math.min(...r) >= 0.72 - 1e-6 && Math.max(...r) <= 1.35 + 1e-6, r.map((x) => x.toFixed(2)).join(','));
  });
  sina('iki ardışık bomba aynı perdede değil, ani sıçrama da yok (ZRH1: fark 0,01..0,2)', () => {
    const r = oranlar('bomba').slice(0, 14);
    for (let i = 1; i < r.length; i++) { const f = Math.abs(r[i] - r[i - 1]); assert.ok(f >= 0.01 && f <= 0.2, `${i}: ${r[i - 1].toFixed(3)} → ${r[i].toFixed(3)}`); }
  });
  sina('bombaDus perdesi de değişiyor (14 düşüşte aralığın en az beşte biri) ve ardışıklar yakın ama farklı (ZRH1)', () => {
    const r = oranlar('bombaDus').slice(0, 14);
    assert.equal(r.length, 14, `çalan bombaDus ${r.length}`);
    assert.ok(genislik(r) >= 0.08, `genişlik ${genislik(r).toFixed(3)}`);
    for (let i = 1; i < r.length; i++) { const f = Math.abs(r[i] - r[i - 1]); assert.ok(f >= 0.01 && f <= 0.2, `${i}: ${f.toFixed(3)}`); }
  });
  sina('hayalet atış sesleri hafif perde değişimi: rate 0,88-1,12 ve her seferinde aynı değil; altın ±%7 (SLS4)', () => {
    for (const ad of ['hAtis', 'bossAtis', 'firlat', 'buyu', 'yuvarlan', 'fitil']) {
      const r = oranlar(ad); assert.ok(r.length >= 15, `${ad}: ${r.length} çalma`);
      assert.ok(Math.min(...r) >= 0.88 - 1e-6 && Math.max(...r) <= 1.12 + 1e-6, `${ad} aralık dışı`);
      assert.ok(genislik(r) >= 0.04, `${ad}: perde değişmiyor (${genislik(r).toFixed(3)})`); // ZRH1 ton yürüyüşü: aralığın en az beşte biri
    }
    const r = oranlar('pickup'); assert.ok(r.length >= 15);
    assert.ok(Math.min(...r) >= 0.93 - 1e-6 && Math.max(...r) <= 1.07 + 1e-6, 'pickup ±%7 dışında'); assert.ok(genislik(r) >= 0.02, 'pickup perdesi değişmiyor'); // SLS4; ZRH1 ton yürüyüşü
  });
  sina('her yeni sesin birden çok sürümü çalıyor (torba): ≥ 6 farklı sürüm / 20 çalma; SES_SECIM\'li seste seçilenlerin hepsi', () => {
    for (const ad of ['hAtis', 'bossAtis', 'firlat', 'buyu', 'yuvarlan', 'fitil', 'pickup']) {
      const secim = gercek.secim && gercek.secim[ad]; // SES5: altın sesinde yalnız yumuşak sürümler (6, 10) seçili
      const s = new Set(gercek.log.filter((x) => x.ad === ad).map((x) => x.surum));
      if (secim) assert.deepEqual([...s].sort((a, b) => a - b), [...secim].sort((a, b) => a - b), `${ad}: ${[...s]} / seçim ${secim}`);
      else assert.ok(s.size >= 6, `${ad}: ${[...s]}`);
      assert.ok(!s.has(0), `${ad}: dosya yerine sentez çalmış`);
    }
  });
  sina('ses sınırı: bombaDus aynı anda en çok 3; bomba en çok 4; ateş sesleri toplamı SS_MAKS_SES (10) + öncelikliler', () => {
    assert.ok(gercek.dus.enCok <= 3 && gercek.dus.kabul >= 3, JSON.stringify(gercek.dus));
    assert.ok(gercek.bomba.enCok <= 4, JSON.stringify(gercek.bomba));
    assert.ok(gercek.toplam <= 10 + 4, String(gercek.toplam));
  });
  await q.close();
} finally {
  await b.close();
  sunucu.close();
}
sina('sayfa hatası yok', () => assert.deepEqual(hatalar, []));
console.log(sonuclar.join('\n'));
const basarisiz = sonuclar.filter((s) => s.startsWith('✗')).length;
console.log(basarisiz ? `\n${basarisiz} sınama BAŞARISIZ` : `\n${sonuclar.length} sınama geçti`);
process.exit(basarisiz ? 1 : 0);
