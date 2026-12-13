// Hayalet Avcıları ARS2: araç sesi üç evreli (ivme → sürüş → yavaşlama), sürüş tohumlu ölçülü rastgele parçalar.
// (a) dosyalar ve kayıt, (b) evre geçişleri, (c) 40 sn sürüş parçaları, (d) aynı tohum aynı dizi, (e) tampon yoksa ars1, (f) sayfa hatası yok.
// Çalıştırma: node test/ars2.test.mjs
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
sina('(a) 10 türün 5 evre dosyası var ve SES_DOSYALARI.d\'de kayıtlı', () => {
  for (const k of TURLER) {
    const B = buyuk(k);
    for (const d of [`aracIvme${B}-1`, `aracSurus${B}-1`, `aracSurus${B}-2`, `aracSurus${B}-3`, `aracYavas${B}-1`])
      assert.ok(fs.existsSync(path.join(WWW, 'sfx', 'oyun', d + '.m4a')), 'dosya yok: ' + d);
    for (const s of [`aracIvme${B}: 1`, `aracSurus${B}: 3`, `aracYavas${B}: 1`]) assert.ok(ss.includes(s), 'kayıt yok: ' + s);
  }
});
sina('arac.js: Math.random çağrısı yok; ARS2 kancası var', () => {
  assert.ok(!aj.includes('Math.random('));
  assert.ok(aj.includes('window.aracSesDurum'));
});

const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--autoplay-policy=no-user-gesture-required', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const hatalar = [];
try {
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  p.on('pageerror', (e) => hatalar.push(e.stack || e.message));
  await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); });
  await p.route(/gstatic|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(`http://127.0.0.1:${sunucu.address().port}/index.html`, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof aracKur === 'function' && typeof aracSesGuncelle === 'function' && typeof window.aracSesDurum === 'function');
  const surum = await p.evaluate(() => window.SES_DOSYA_SURUM);
  sina('(a) SES_DOSYA_SURUM: ivme 1, sürüş 3, yavaş 1', () => {
    for (const k of TURLER) { const B = buyuk(k); assert.equal(surum['aracIvme' + B], 1); assert.equal(surum['aracSurus' + B], 3); assert.equal(surum['aracYavas' + B], 1); }
  });
  await p.evaluate(() => { startGame({}); audio.init(); audio.enabled = true; });

  const hazir = await p.evaluate(async () => {
    game.paused = true; game.ghosts = []; game.player.dead = false; game.player.invuln = 1e9;
    if (aracTank) { aracTank.icinde = false; aracTank.durum = 'park'; }
    const T = aracKur(true, 'tank'); game.player.x = T.x + 30; game.player.y = T.y + 10;
    const bindi = aracBin();
    await audio.aracSesHazirla(aracTr(T).silah, 'tank');
    return { bindi, surus: [1, 2, 3].filter((n) => audio.sesDosyaTampon('aracSurusTank', n)).length, ivme: !!audio.sesDosyaTampon('aracIvmeTank', 1), yavas: !!audio.sesDosyaTampon('aracYavasTank', 1) };
  });
  const kos = (tohum, plan, bozuk) => p.evaluate(([tohum, plan, bozuk]) => {
    const asil = audio.sesDosyaTampon;
    if (bozuk) audio.sesDosyaTampon = (ad, n) => (ad.startsWith(bozuk) ? null : asil(ad, n));
    const m = game.menude; game.paused = false; game.menude = false;
    game._aracTohum = tohum; aracFx.rn = 0; aracSesDurdur();
    aracGuncel.dt = 1 / 30;
    const hiz = aracTr(aracTank).hiz, evreler = [], parcalar = [], yollar = new Set();
    let hata = null, sayi = 0;
    try {
      for (const [sn, k] of plan) for (let i = 0; i < Math.round(sn * 30); i++) {
        aracSesGuncelle(hiz * k, true);
        const d = aracSesDurum(); yollar.add(d.yol);
        if (evreler[evreler.length - 1] !== d.evre) evreler.push(d.evre);
        if (d.sayi > sayi) { sayi = d.sayi; parcalar.push(Object.assign({}, d.parca)); }
      }
    } catch (e) { hata = String((e && e.stack) || e); }
    aracSesDurdur(); game.paused = true; game.menude = m; audio.sesDosyaTampon = asil;
    return { evreler, parcalar, yollar: [...yollar], hata };
  }, [tohum, plan, bozuk || null]);

  sina('tank evre tamponları yüklendi', () => {
    assert.ok(hazir.bindi, 'tanka binilemedi');
    assert.equal(hazir.surus, 3); assert.ok(hazir.ivme && hazir.yavas);
  });
  const ev = await kos(777, [[0.5, 0], [4, 1], [3, 0]]);
  sina('(b) dur → ivme → surus, durunca yavas → dur', () => {
    assert.equal(ev.hata, null);
    assert.deepEqual(ev.yollar, ['ars2']);
    assert.deepEqual(ev.evreler, ['dur', 'ivme', 'surus', 'yavas', 'dur']);
  });
  const plan = [[0.5, 0], [40, 1]];
  const s1 = await kos(4242, plan), s2 = await kos(4242, plan);
  sina('(c) 40 sn sürüş: ≥8 parça, art arda aynı klip+yakın ofset yok, ≥2 klip, rate sapması ≤ %3', () => {
    assert.equal(s1.hata, null);
    assert.ok(s1.parcalar.length >= 8, 'parça ' + s1.parcalar.length);
    for (let i = 1; i < s1.parcalar.length; i++) {
      const a = s1.parcalar[i - 1], c = s1.parcalar[i];
      assert.ok(!(a.klip === c.klip && Math.abs(a.ofset - c.ofset) < 0.5), 'art arda benzer parça ' + i);
    }
    assert.ok(new Set(s1.parcalar.map((x) => x.klip)).size >= 2, 'tek klip');
    for (const x of s1.parcalar) {
      assert.ok(Math.abs(x.rate - 1) <= 0.03, 'rate ' + x.rate);
      assert.ok(x.sure >= 2.5 && x.sure <= 4.5, 'süre ' + x.sure);
      assert.ok(Math.abs(x.kazanc - 1) <= 0.06, 'kazanç ' + x.kazanc);
    }
  });
  sina('(d) aynı tohumla iki koşu aynı parça dizisi', () => {
    assert.equal(JSON.stringify(s1.parcalar), JSON.stringify(s2.parcalar));
  });
  const e1 = await kos(99, [[1, 1]], 'aracSurus');
  sina('(e) sürüş tamponu yoksa ars1 yolu', () => {
    assert.equal(e1.hata, null);
    assert.deepEqual(e1.yollar, ['ars1']);
    assert.deepEqual(e1.evreler, ['dur']);
    assert.equal(e1.parcalar.length, 0);
  });
} finally {
  await b.close();
  sunucu.close();
}
sina('(f) sayfa hatası yok', () => assert.deepEqual(hatalar, []));
console.log(sonuclar.join('\n'));
console.log(basarisiz ? `BAŞARISIZ: ${basarisiz}` : `TAMAM: ${sonuclar.length} sınama`);
process.exit(basarisiz ? 1 : 0);
