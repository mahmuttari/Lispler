// Hayalet Avcıları VSE1 (kullanıcı, 6 Aralık 2026: "klasörde 20 dakikalık bir oyun videosu var … orada sesle ilgili sıkıntı da
// anlaşılıyor"). Videonun incelemesi: savaşta saniyede onlarca kısa (80-150 ms), saf tonlu 600-4700 Hz cıvıltı bulutu (gem 1500/2000,
// pickup 1100, kill 700→1100 imzaları) ve dakikada bir 1,0'a dayanan tepe (226 kırpılmış örnek). Kaynak: ses dosyası da sentez
// tamponu da henüz yokken play() eski game.js bip/kayma yöntemine HİÇBİR sınır uygulamadan düşüyordu; eski yöntemler sıkıştırıcıyı
// atlayıp doğrudan ctx.destination'a bağlanıyordu; müzik ve canlı sesler de ortak bir tavana uğramıyordu.
// Ölçütler (dosyalar engelli, sentez tamponları hiç hazır olmuyor = videodaki durum):
// (a) aynı karede 100 kez gem → en çok 2 yedek çalış (eskiden 100 çalış, 200 bip); (b) gem+pickup+kill+kalp karışık 4×50 çağrı →
// toplam en çok SS_MAKS_SES (10), her ad en çok 2; (c) 2 sn boyunca her 16 ms'de gem → en çok ~25 çalış (90 ms efekt arası);
// (d) yedek bipler ana() sıkıştırıcı zincirinden, bütün sesler ortak son sınırlayıcıdan (sıkıştırıcı → yumuşak tavan) çıkar:
// hedefe (destination) yalnız son tavan bağlanır; (e) son sınırlayıcı: eşik ≤ -3 dB, oran ≥ 12, tavan eğrisi ≤ 0,98 ve 0,7'nin altında
// dokunmaz; (f) yedek çalınca o sesin sentez tamponu sıranın önüne alınır (statik); game.js/arac.js/muzik.js doğrudan destination'a
// bağlanmaz; (g) sayfa hatası yok; (h) deneme paketi (Claude uygulaması) sesleri fetch(data:) ile açmaz: uygulamanın CSP kuralı bunu
// yasakladığından videodaki oyunda HİÇBİR ElevenLabs sesi yüklenmemişti.
// Çalıştırma: node test/vse1.test.mjs   (Playwright + Chromium; ağ gerekmez)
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
const ss = oku('ses-sentez.js'), gj = oku('game.js'), aj = oku('arac.js'), mj = oku('muzik.js');
sina('(f) yedek çalınca sentez tamponu öne alınır; game.js/arac.js/muzik.js/ana() doğrudan destination yerine ortak çıkışa bağlanır', () => {
  const i = ss.indexOf('function eskiCal('); assert.ok(i > 0, 'eskiCal yok');
  assert.ok(/tamponUret\(ad\)/.test(ss.slice(i, i + 400)), 'eskiCal tamponu öne almıyor');
  assert.ok(/if \(!buf\) return eskiCal\(ad, tarif\);/.test(ss), 'play() yedeği eskiCal üzerinden değil');
  assert.ok(!/this\.ctx\.destination/.test(gj.replace(/son\.connect\(c\.destination\)/, '')), 'game.js doğrudan destination');
  assert.ok(/A\._cikis \? A\._cikis\(\)/.test(aj), 'arac.js'); assert.ok(/audio\._cikis \? audio\._cikis\(\)/.test(mj), 'muzik.js');
  assert.ok(/g\.connect\(c\)\.connect\(audio\._cikis \? audio\._cikis\(\)/.test(ss), 'ana()');
});

sina('(h) deneme paketi sesleri fetch(data:) ile değil atob + ağsız Response ile açar (Claude uygulaması CSP connect-src data: yasak)', () => {
  const dh = fs.readFileSync(path.join(KOK, 'araclar', 'deneme_hazirla.py'), 'utf8');
  assert.ok(/new Response\(Uint8Array\.from\(atob\(window\.SES_PAKET/.test(dh), 'atob yolu yok');
  assert.ok(!/'await fetch\(\(window\.SES_PAKET/.test(dh), 'fetch(data:) yolu duruyor');
});

const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--autoplay-policy=no-user-gesture-required'] });
const hatalar = [];
try {
  const p = await b.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 1 });
  p.on('pageerror', (e) => hatalar.push(e.stack || e.message));
  await p.addInitScript(() => {
    localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
    // videodaki durum: sentez tamponları hazır olmuyor (yavaş telefon / yükleme sürüyor)
    OfflineAudioContext.prototype.startRendering = function () { return new Promise(() => {}); };
    // bağlantı günlüğü: kimden kime (yalnız canlı bağlam; sentez tamponunu çizen çevrimdışı bağlam kendi hedefine bağlanır)
    window.__bag = [];
    const eski = AudioNode.prototype.connect;
    AudioNode.prototype.connect = function (hedef, ...a) {
      if (hedef && hedef.constructor && !(this.context instanceof OfflineAudioContext)) window.__bag.push([this.constructor.name, hedef.constructor.name]);
      return eski.call(this, hedef, ...a);
    };
  });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.route(/\/sfx\//, (r) => r.abort()); // ses dosyaları gelmiyor
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof audio !== 'undefined' && typeof audio.sesHazirSayisi === 'function');
  await p.evaluate(() => { audio.init(); audio.enabled = true; audio.sesGunlugu = []; });
  const r = await p.evaluate(async () => {
    const bekle = (ms) => new Promise((s) => setTimeout(s, ms));
    const eskiSay = (ad) => audio.sesGunlugu.filter((g) => g.eski && (!ad || g.ad === ad)).length;
    let bip = 0; const asilBeep = audio.beep;
    audio.beep = function (...a) { bip++; return asilBeep.apply(this, a); };
    const o = { hazir: audio.sesHazirSayisi(), dosya: audio.sesDosyaSayisi('gem') };
    // (a)
    for (let i = 0; i < 100; i++) audio.gem();
    o.a = { cal: eskiSay('gem'), bip };
    await bekle(600);
    // (b)
    audio.sesGunlugu = [];
    for (let i = 0; i < 50; i++) { audio.gem(); audio.pickup(); audio.kill(); audio.heart && audio.heart(); }
    o.b = { top: eskiSay(), gem: eskiSay('gem'), pickup: eskiSay('pickup'), kill: eskiSay('kill') };
    await bekle(600);
    // (c)
    audio.sesGunlugu = [];
    const t0 = performance.now();
    while (performance.now() - t0 < 2000) { audio.gem(); await bekle(16); }
    o.c = eskiSay('gem');
    // (d) (e)
    o.bag = window.__bag.filter((x) => x[1] === 'AudioDestinationNode').map((x) => x[0]);
    o.dogrudanBip = window.__bag.filter((x) => x[0] === 'GainNode' && x[1] === 'AudioDestinationNode').length;
    const g = audio._cikis();
    o.ayni = g === audio._cikis();
    const zincir = window.__bag.filter((x) => x[0] === 'DynamicsCompressorNode').map((x) => x[1]);
    o.zincir = zincir;
    o.anaKomp = window.__bag.some((x) => x[0] === 'GainNode' && x[1] === 'DynamicsCompressorNode');
    audio.beep = asilBeep;
    return o;
  });
  // sınırlayıcının ayarları (düğüm başvurusu sayfada; ayrı değerlendirme)
  const s = await p.evaluate(() => {
    const kayit = [];
    const c = new AudioContext();
    const asil = audio.ctx; audio.ctx = c; audio._sonCikis = null; audio._sonCikisCtx = null;
    const k0 = c.createDynamicsCompressor.bind(c), w0 = c.createWaveShaper.bind(c);
    c.createDynamicsCompressor = () => { const n = k0(); kayit.push(n); return n; };
    let w; c.createWaveShaper = () => (w = w0());
    audio._cikis();
    const l = kayit[0], e = Array.from(w.curve);
    const o = { esik: l.threshold.value, oran: l.ratio.value, tepe: Math.max(...e.map(Math.abs)), orta: e[Math.round((e.length - 1) * 0.75)] };
    audio.ctx = asil; audio._sonCikis = null; audio._sonCikisCtx = null;
    return o;
  });
  console.log('ölçüm:', JSON.stringify({ ...r, bag: [...new Set(r.bag)], zincir: [...new Set(r.zincir)] }), JSON.stringify(s));
  sina(`ön koşul: sentez tamponu ve ses dosyası yok (hazır ${r.hazir}, gem dosyası ${r.dosya})`, () => { assert.equal(r.hazir, 0); assert.equal(r.dosya, 0); });
  sina(`(a) aynı karede 100× gem → en çok 2 yedek çalış (${r.a.cal} çalış, ${r.a.bip} bip; eskiden 100 / 200)`, () => {
    assert.ok(r.a.cal >= 1 && r.a.cal <= 2, String(r.a.cal)); assert.ok(r.a.bip <= 4, String(r.a.bip));
  });
  sina(`(b) karışık 4×50 çağrı → toplam ≤ 10, her ad ≤ 2 (${JSON.stringify(r.b)})`, () => {
    assert.ok(r.b.top <= 10, String(r.b.top));
    for (const k of ['gem', 'pickup', 'kill']) { assert.ok(r.b[k] >= 1 && r.b[k] <= 2, `${k}: ${r.b[k]}`); }
  });
  sina(`(c) 2 sn boyunca 16 ms'de bir gem → en çok 25 yedek çalış (${r.c})`, () => { assert.ok(r.c >= 5 && r.c <= 25, String(r.c)); });
  sina(`(d) hedefe yalnız son tavan bağlanır (${[...new Set(r.bag)]}); yedek bipler sıkıştırıcıdan geçer`, () => {
    assert.ok(r.bag.length > 0); assert.ok(r.bag.every((x) => x === 'WaveShaperNode'), String([...new Set(r.bag)]));
    assert.equal(r.dogrudanBip, 0); assert.ok(r.anaKomp, 'ana() sıkıştırıcısına bağlanan yok'); assert.ok(r.ayni, '_cikis tek düğüm değil');
  });
  sina(`(e) son sınırlayıcı: eşik ${s.esik} dB ≤ -3, oran ${s.oran} ≥ 12, tavan ${s.tepe.toFixed(3)} ≤ 0,98, 0,5'te ${s.orta.toFixed(3)} (dokunmaz)`, () => {
    assert.ok(s.esik <= -3); assert.ok(s.oran >= 12); assert.ok(s.tepe <= 0.98 && s.tepe > 0.9); assert.ok(Math.abs(s.orta - 0.5) < 0.01);
  });
  sina('(g) sayfa hatası yok', () => { assert.deepEqual(hatalar, []); });
} catch (e) {
  sonuclar.push(`✗ akış yarıda kaldı: ${e.message.split('\n')[0]}`);
} finally {
  await b.close(); sunucu.close();
}
sonuclar.forEach((s) => console.log(s));
const kalan = sonuclar.filter((s) => s.startsWith('✗'));
assert.equal(kalan.length, 0, `${kalan.length} sınama başarısız`);
console.log(`TAMAM: ${sonuclar.length} sınama`);
