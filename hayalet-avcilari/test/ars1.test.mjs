// Hayalet Avcıları ARS1: her aracın kendi rölanti/yürüyüş döngüsü (ElevenLabs) ve robotun kendi "bip-bop" sesi.
// (a) dosyalar ve kayıt, (b) türün döngüsü istenir, (c) tampon yoksa ortak döngü, (d) robot sesi tohumlu 2-5 kez / 20 sn,
// (e) inince döngüler durur, (f) sayfa hatası yok. Çalıştırma: node test/ars1.test.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const WWW = path.join(KOK, 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.m4a': 'audio/mp4', '.glb': 'model/gltf-binary' };
const sunucu = http.createServer((q, r) => {
  const yol = decodeURIComponent(new URL(q.url, 'http://x').pathname);
  const f = path.join(WWW, yol.replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const sonuclar = [];
let basarisiz = 0;
function sina(ad, fn) { try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { basarisiz++; sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); } }

const TURLER = ['tank', 'cip', 'vakum', 'robot', 'hover', 'motor', 'heli', 'zeplin', 'jet', 'hali'];
const buyuk = (k) => k[0].toUpperCase() + k.slice(1);
const ss = fs.readFileSync(path.join(WWW, 'ses-sentez.js'), 'utf8'), aj = fs.readFileSync(path.join(WWW, 'arac.js'), 'utf8');
sina('(a) 10 türün her biri için iki döngü dosyası, 4 robotSes dosyası var ve SES_DOSYALARI\'nda kayıtlı', () => {
  for (const k of TURLER) for (const on of ['aracRolanti', 'aracYuru']) {
    const ad = on + buyuk(k);
    assert.ok(fs.existsSync(path.join(WWW, 'sfx', 'oyun', ad + '-1.m4a')), 'dosya yok: ' + ad);
    assert.ok(ss.includes(ad + ': 1'), 'kayıt yok: ' + ad);
  }
  for (let i = 1; i <= 4; i++) assert.ok(fs.existsSync(path.join(WWW, 'sfx', 'oyun', `robotSes-${i}.m4a`)), 'robotSes-' + i);
  assert.ok(ss.includes('robotSes: 4'));
});
sina('arac.js: iki aracSesHazirla çağrısı türü de geçer; Math.random çağrısı yok', () => {
  assert.ok(aj.includes('audio.aracSesHazirla(tr.silah, kod)'));
  assert.ok(aj.includes('audio.aracSesHazirla(tr.silah, tr.kod)'));
  assert.ok(!aj.includes('Math.random('));
});

const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--autoplay-policy=no-user-gesture-required', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const hatalar = [];
try {
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  p.on('pageerror', (e) => hatalar.push(e.stack || e.message));
  await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); });
  await p.route(/gstatic|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(`http://127.0.0.1:${sunucu.address().port}/index.html`, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof aracKur === 'function' && typeof aracSesGuncelle === 'function' && typeof audio.aracSesHazirla === 'function');
  const surum = await p.evaluate(() => window.SES_DOSYA_SURUM);
  sina('(a) SES_DOSYA_SURUM: her döngü 1 sürüm, robotSes 4', () => {
    for (const k of TURLER) for (const on of ['aracRolanti', 'aracYuru']) assert.equal(surum[on + buyuk(k)], 1, on + buyuk(k));
    assert.equal(surum.robotSes, 4);
  });
  await p.evaluate(() => { startGame({}); audio.init(); audio.enabled = true; });
  await p.evaluate(() => audio.sesIlkYukle());

  const bin = (tur, bozuk) => p.evaluate(async ([tur, bozuk]) => {
    game.paused = true; game.ghosts = []; game.player.dead = false; game.player.invuln = 1e9;
    if (aracTank) { aracTank.icinde = false; aracTank.durum = 'park'; }
    const T = aracKur(true, tur); game.player.x = T.x + 30; game.player.y = T.y + 10;
    const bindi = aracBin();
    await audio.aracSesHazirla(aracTr(T).silah, tur);
    const asil = audio.sesDosyaTampon, ist = [];
    audio.sesDosyaTampon = (ad, n) => { ist.push(ad); return bozuk && ad.endsWith(bozuk) ? null : asil(ad, n); };
    const m = game.menude; game.paused = false; game.menude = false;
    let hata = null;
    try { aracGuncel.dt = 1 / 30; for (let i = 0; i < 5; i++) aracSesGuncelle(0, true); } catch (e) { hata = String(e); }
    game.paused = true; game.menude = m; audio.sesDosyaTampon = asil;
    const o = (k) => (aracSes[k] ? (aracSes[k].ozel ? 'ozel' : 'ortak') : null);
    return { bindi, ist, rol: o('rolanti'), yuru: o('yuru'), tur: aracSes.tur, hata, ortakVar: !!asil('aracRolanti', 1) && !!asil('aracYuru', 1) };
  }, [tur, bozuk || null]);

  const jet = await bin('jet'), tank = await bin('tank');
  sina('(b) jet\'e binince aracRolantiJet/aracYuruJet, tank\'a binince aracRolantiTank/aracYuruTank istenir ve kendi döngüsü çalar', () => {
    assert.ok(jet.bindi && tank.bindi, 'binilemedi');
    assert.ok(jet.ist.includes('aracRolantiJet') && jet.ist.includes('aracYuruJet'), jet.ist.join(' '));
    assert.ok(!jet.ist.some((a) => a.endsWith('Tank')), jet.ist.join(' '));
    assert.equal(jet.rol, 'ozel'); assert.equal(jet.yuru, 'ozel'); assert.equal(jet.tur, 'jet');
    assert.ok(tank.ist.includes('aracRolantiTank') && tank.ist.includes('aracYuruTank'), tank.ist.join(' '));
    assert.ok(!tank.ist.some((a) => a.endsWith('Jet')), tank.ist.join(' '));
    assert.equal(tank.rol, 'ozel'); assert.equal(tank.tur, 'tank');
    assert.equal(jet.hata, null); assert.equal(tank.hata, null);
  });
  const hover = await bin('hover', 'Hover');
  sina('(c) türün tamponu yoksa eski ortak döngüye (aracRolanti/aracYuru) düşer, hata yok', () => {
    assert.equal(hover.hata, null);
    assert.ok(hover.ist.includes('aracRolantiHover') && hover.ist.includes('aracRolanti') && hover.ist.includes('aracYuru'), hover.ist.join(' '));
    if (hover.ortakVar) { assert.equal(hover.rol, 'ortak'); assert.equal(hover.yuru, 'ortak'); }
  });

  const robot = () => p.evaluate(async () => {
    game.paused = true; game.ghosts = []; game.player.dead = false; game.player.invuln = 1e9;
    if (aracTank) { aracTank.icinde = false; aracTank.durum = 'park'; }
    const T = aracKur(true, 'robot'); game.player.x = T.x + 30; game.player.y = T.y + 10;
    const bindi = aracBin();
    await audio.aracSesHazirla('yumruk', 'robot');
    const m = game.menude; game.paused = false; game.menude = false;
    game._aracTohum = 4242; aracFx.rn = 0; aracSesDurdur();
    audio.sesGunlugu = []; aracGuncel.dt = 1 / 30;
    for (let i = 0; i < 600; i++) aracSesGuncelle(0, true); // 20 sn oyun zamanı
    const n = audio.sesGunlugu.filter((x) => x.ad === 'robotSes').length;
    audio.sesGunlugu = null;
    const calan = ['rolanti', 'yuru'].filter((k) => aracSes[k]);
    const indi = aracIn();
    aracSesGuncelle(0, !!(aracTank && aracTank.icinde));
    const kalan = ['rolanti', 'yuru', 'palet', 'paletB'].filter((k) => aracSes[k]);
    game.paused = true; game.menude = m;
    return { bindi, n, yuklu: audio.sesDosyaSayisi('robotSes'), calan, indi, kalan, tur: aracSes.tur };
  });
  const r1 = await robot(), r2 = await robot();
  sina('(d) robot sürülürken 20 sn oyun zamanında 2-5 robotSes çalar; aynı tohumla aynı sayı', () => {
    assert.ok(r1.bindi && r2.bindi, 'robota binilemedi');
    assert.equal(r1.yuklu, 4, 'robotSes yüklenmedi: ' + r1.yuklu);
    assert.ok(r1.n >= 2 && r1.n <= 5, 'robotSes ' + r1.n);
    assert.equal(r1.n, r2.n, `${r1.n} != ${r2.n}`);
  });
  sina('(e) inince bütün döngüler durur', () => {
    assert.ok(r1.calan.length === 2, 'sürerken döngü yok: ' + r1.calan);
    assert.ok(r1.indi, 'inilemedi');
    assert.deepEqual(r1.kalan, []); assert.equal(r1.tur, null);
  });
} finally {
  await b.close();
  sunucu.close();
}
sina('(f) sayfa hatası yok', () => assert.deepEqual(hatalar, []));
console.log(sonuclar.join('\n'));
console.log(basarisiz ? `BAŞARISIZ: ${basarisiz}` : `TAMAM: ${sonuclar.length} sınama`);
process.exit(basarisiz ? 1 : 0);
