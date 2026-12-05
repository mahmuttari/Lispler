// Hayalet Avcıları UBT1: Dünya Turu'nun 51 ülke botu, bot'un TEK Meshy modeli (avci-bot.glb) + ülkeye özel aksesuar ve ton parçalarıdır
// (Meshy kredisi harcanmaz; kullanıcı kararı, 5 Aralık 2026). Sınananlar: 51 ülkenin hepsi ULKE_BOT'ta ve tablo kurallara uyar (bayrak/yazı/silah yok);
// her ülke botunun pişmiş karesi düz Bot'tan ve öteki bütün ülkelerden farklıdır; aksesuarlar kafa/gövde/omuz kemiğine bağlıdır (kemikler
// oynayınca parça kemikle birlikte oynar, dünya konumu değişir); başka ülkenin ya da düz botun rig'inde ülke parçası kalmaz; sayfa hatası ve
// Math.random yok.
// Çalıştırma: node test/ubt1.test.mjs   (Playwright + Chromium, SwiftShader; ağ gerekmez)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4', '.glb': 'model/gltf-binary' };
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;
const sonuclar = [];
function sina(ad, fn) {
  try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${String(e.message).replace(/\n/g, ' ').slice(0, 400)}`); }
}
const oku = (a) => fs.readFileSync(path.join(WWW, a), 'utf8');

// (a) Veri ve kaynak
const { ULKE_BOT, ULKE_BOT_KODLARI, ULKE_BOT_AILELERI, ulkeBotNo, ulkeBotKodu } = await import(pathToFileURL(path.join(WWW, 'uc-ulke-bot.js')).href);
const ulkelerSrc = oku('ulkeler.js');
sina('ULKE_BOT: 51 ülke, sıra numarası 1..51 ve kod ↔ numara gidiş-dönüş', () => {
  assert.equal(ULKE_BOT_KODLARI.length, 51);
  assert.deepEqual(ULKE_BOT_KODLARI, Object.keys(ULKE_BOT));
  ULKE_BOT_KODLARI.forEach((k, i) => { assert.equal(ulkeBotNo(k), i + 1); assert.equal(ulkeBotKodu(i + 1), k); });
  assert.equal(ulkeBotNo('XX'), 0);
});
sina('ULKE_BOT: her ülkede ton ve 1-3 aksesuar, bilinen aile; bayrak/yazı/silah öğesi yok', () => {
  for (const [k, t] of Object.entries(ULKE_BOT)) {
    assert.match(t.ton, /^#[0-9a-f]{6}$/i, k);
    assert.ok(t.ogeler.length >= 1 && t.ogeler.length <= 3, k);
    for (const o of t.ogeler) assert.ok(ULKE_BOT_AILELERI.includes(o.f), `${k}: ${o.f}`);
    assert.ok(!/bayrak|flag|text|yazi|hilal|haç|silah|gun/i.test(JSON.stringify(t)), k);
  }
});
sina('51 ülkenin hepsi ulkeler.js kodlarıyla örtüşür', () => {
  const kodlar = [...ulkelerSrc.matchAll(/\bU\("([A-Z]{2})"/g)].map((m) => m[1]);
  for (const k of ULKE_BOT_KODLARI) assert.ok(kodlar.includes(k), k);
});
sina('Math.random yok (uc-avci.js, uc-ulke-bot.js, uc-ulke-aksesuar.js)', () => {
  for (const f of ['uc-avci.js', 'uc-ulke-bot.js', 'uc-ulke-aksesuar.js']) assert.ok(!oku(f).includes('Math.random'), f);
});
sina('gövde Meshy: uc-ulke-aksesuar.js yalnız takılan parçalar kurar, kemik gövdesi/yüz/silah yok; yeni bağımlılık yok', () => {
  const k = oku('uc-ulke-aksesuar.js');
  assert.ok(!/botSilahKur|basKur|goz_sag|yumKur/.test(k));
  const imports = [...k.matchAll(/^import .* from '(.*)';/gm)].map((m) => m[1]);
  assert.deepEqual(imports, ['./uc-ulke-bot.js']);
});

// (b) Tarayıcı
const CHROMIUM = process.env.CHROMIUM || '/opt/pw-browsers/chromium';
const b = await chromium.launch({ executablePath: CHROMIUM, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const hatalar = [];
try {
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(() => {
    localStorage.setItem('hayaletAvcilariDil', 'tr');
    localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && !!window.UcAvci && window.UcAvci.hazir === true, null, { timeout: 30000 });
  // bot modeli yüklensin (ciz false döner, yüklemeyi başlatır)
  await p.evaluate(async () => {
    const c = document.createElement('canvas').getContext('2d');
    for (let i = 0; i < 200; i++) { if (UcAvci.ciz(c, { charKey: 'bot', costumeIdx: 0, x: 50, y: 50, size: 60, kimlik: 'onizleme-yukle' })) return; await new Promise((r) => setTimeout(r, 50)); }
    throw new Error('bot modeli yüklenmedi');
  });

  // 1) Pişmiş kareler: her ülke düz Bot'tan ve öteki ülkelerden farklı
  const kodlar = ULKE_BOT_KODLARI;
  const kare = await p.evaluate(async (kodlar) => {
    const T = UcAvci._test;
    const coz = (url) => new Promise((ok, no) => { const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0); ok(x.getImageData(0, 0, c.width, c.height).data); }; im.onerror = no; im.src = url; });
    const al = async (no) => { const r = T.atisResim('bot', no, '', 0, -1); return r && r.url ? coz(r.url) : null; };
    const duz = await al(0);
    const resimler = {};
    for (const k of kodlar) resimler[k] = await al(UcAvci.ulkeBotNo(k));
    const say = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) + Math.abs(a[i + 3] - b[i + 3]) > 40) n++; return n; };
    const o = { yok: [], duzdenFark: {}, enAz: 1e9, enAzCift: null, boyutlar: new Set() };
    if (!duz) return { duzYok: true };
    for (const k of kodlar) {
      if (!resimler[k]) { o.yok.push(k); continue; }
      if (resimler[k].length !== duz.length) { o.boyutlar.add(k); continue; }
      o.duzdenFark[k] = say(resimler[k], duz);
    }
    for (let i = 0; i < kodlar.length; i++) for (let j = i + 1; j < kodlar.length; j++) {
      const a = resimler[kodlar[i]], c = resimler[kodlar[j]]; if (!a || !c || a.length !== c.length) continue;
      const n = say(a, c); if (n < o.enAz) { o.enAz = n; o.enAzCift = kodlar[i] + '/' + kodlar[j]; }
    }
    o.boyutlar = [...o.boyutlar];
    return o;
  }, kodlar);
  sina('pişmiş kare: 51 ülke botunun hepsi üretilir ve düz Bot\'tan en az 150 pikselde farklıdır', () => {
    assert.ok(!kare.duzYok, 'düz bot karesi yok');
    assert.deepEqual(kare.yok, []); assert.deepEqual(kare.boyutlar, []);
    const dusuk = Object.entries(kare.duzdenFark).filter(([, n]) => n < 150);
    assert.deepEqual(dusuk, [], 'düz Bot\'a çok benzeyen: ' + JSON.stringify(dusuk));
    assert.equal(Object.keys(kare.duzdenFark).length, 51);
  });
  sina('pişmiş kare: hiçbir iki ülke botu aynı değildir (her çift en az 40 pikselde farklı)', () => {
    assert.ok(kare.enAz >= 40, `${kare.enAzCift}: ${kare.enAz}`);
  });

  // 2) Rig: parçalar doğru kemiğe bağlı, ülkeye özgü, hareketle birlikte oynar
  const rig = await p.evaluate((kodlar) => {
    const T = UcAvci._test, s = {};
    s.duz = T.ulkeRigDurum(null);
    for (const k of kodlar) s[k] = T.ulkeRigDurum(k);
    s.tr2 = T.ulkeRigDurum('TR'); // yeniden: önbelleğe atılmış ülke yeniden kurulsa da aynı
    return s;
  }, kodlar);
  sina('düz Bot (ülkesiz) rig\'inde ülke parçası yok', () => {
    assert.equal(rig.duz.ulke, null);
    assert.deepEqual(Object.values(rig.duz.sayilar), [0, 0, 0, 0, 0]);
  });
  sina('her ülke rig\'i yalnız kendi ülkesinin parçalarını taşır (ton parçaları + tabloya göre baş/gövde aksesuarı)', () => {
    const BAS = new Set(['bere', 'kep', 'genis', 'koni', 'tac', 'sargi', 'bant']);
    for (const k of kodlar) {
      const r = rig[k], t = ULKE_BOT[k];
      assert.equal(r.ulke, k);
      assert.equal(r.sayilar.ulke_ton_kulak, 1, k); assert.equal(r.sayilar.ulke_ton_kusak, 1, k); assert.equal(r.sayilar.ulke_ton_omuz, 2, k);
      const basBeklenen = t.ogeler.some((o) => BAS.has(o.f) || (o.f === 'cicek' && !o.govde));
      const govdeBeklenen = t.ogeler.some((o) => ['atki', 'yaka', 'kusak', 'sal', 'aski'].includes(o.f) || (o.f === 'cicek' && o.govde));
      assert.equal(r.sayilar.ulke_bas, basBeklenen ? 1 : 0, `${k} baş`); assert.equal(r.sayilar.ulke_govde, govdeBeklenen ? 1 : 0, `${k} gövde`);
    }
    assert.deepEqual(rig.tr2.sayilar, rig.TR.sayilar);
  });
  sina('aksesuarlar kemiğe bağlı: baş → bas, gövde/kuşak → govde, kulak → bas, omuzluk → omuz', () => {
    for (const k of kodlar) {
      for (const [ad, bag] of Object.entries(rig[k].baglar)) {
        const beklenen = ad === 'ulke_bas' || ad === 'ulke_ton_kulak' ? 'bas' : ad === 'ulke_govde' || ad === 'ulke_ton_kusak' ? 'govde' : 'omuz';
        assert.equal(bag, beklenen, `${k}: ${ad} → ${bag}`);
      }
    }
  });
  sina('yürürken/nişan alırken kemikle birlikte oynar: kemiğe göre konum sabit, dünya konumu değişir (51 ülke)', () => {
    for (const k of kodlar) {
      const h = rig[k].hareket;
      if (h.basGoreli !== null) { assert.ok(h.basGoreli < 1e-4, `${k} baş göreli ${h.basGoreli}`); assert.ok(h.basDunya > 0.5, `${k} baş dünya ${h.basDunya}`); }
      if (h.govdeGoreli !== null) { assert.ok(h.govdeGoreli < 1e-4, `${k} gövde göreli ${h.govdeGoreli}`); assert.ok(h.govdeDunya > 0.2, `${k} gövde dünya ${h.govdeDunya}`); }
    }
  });
  await p.waitForTimeout(200);
} finally {
  await b.close();
  sunucu.close();
}
sina('sayfa hatası yok', () => assert.deepEqual(hatalar, []));
for (const s of sonuclar) console.log(s);
const kirik = sonuclar.filter((s) => s.startsWith('✗')).length;
console.log(`\n${sonuclar.length - kirik}/${sonuclar.length} geçti`);
process.exit(kirik ? 1 : 0);
