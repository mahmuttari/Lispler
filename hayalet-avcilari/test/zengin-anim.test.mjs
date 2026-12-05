// Hayalet Avcıları: zengin avcı animasyonu (klip, pilot: Kinkin) — çevrimdışı sınama.
// Klip verisi (araclar/blender/anim_avci.py çıktısı, uc-avci.js içinde ZENGIN-KLIP işaretleri arasında) eksiksiz mi, ayak yerde mi,
// pişirme kare sayıları aynı mı, öbür avcılarda klip yok mu. Çalıştırma: node test/zengin-anim.test.mjs (Playwright + Chromium; ağ gerekmez)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const WWW = path.join(KOK, 'www');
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

// ---- 1) Veri: uc-avci.js içindeki üretilen blok
const kaynak = fs.readFileSync(path.join(WWW, 'uc-avci.js'), 'utf8');
const blok = kaynak.match(/\/\/ ==== ZENGIN-KLIP-BASLA[^\n]*\n([\s\S]*?)\/\/ ==== ZENGIN-KLIP-BITIS ====/);
const KLIP = (() => { try { return JSON.parse(blok[1].replace(/^const ZENGIN_KLIP = /, '').replace(/;\s*$/, '')); } catch (_) { return null; } })();
const KARE = { idle: 4, walk: 8, run: 8, shoot: 2, 'ozel:sevinc': 8 };
const EKLEMLER = ['kalca', 'govde', 'bas', 'omuzSag', 'omuzSol', 'dirsekSag', 'dirsekSol', 'elSag', 'elSol', 'bacakSag', 'bacakSol', 'dizSag', 'dizSol'];

sina('klip verisi blokta ve JSON olarak okunur; yalnız kinkin için', () => {
  assert.ok(blok && KLIP, 'ZENGIN-KLIP bloğu okunamadı');
  assert.deepEqual(Object.keys(KLIP), ['kinkin']);
});
sina('üretici çıktısı (araclar/blender/veri/kinkin-klip.json) gömülü veriyle aynı', () => {
  const dosya = JSON.parse(fs.readFileSync(path.join(KOK, 'araclar', 'blender', 'veri', 'kinkin-klip.json'), 'utf8'));
  assert.deepEqual(dosya, KLIP);
});
sina('beş klip var ve kare sayıları pişirme kareleriyle aynı (4, 8, 8, 2, 8)', () => {
  for (const [poz, n] of Object.entries(KARE)) assert.equal(KLIP.kinkin[poz] && KLIP.kinkin[poz].n, n, poz);
  assert.deepEqual(Object.keys(KLIP.kinkin).sort(), Object.keys(KARE).sort());
});
sina('her klipte bütün eklemler var, kare başına 3 sayı, NaN/sonsuz yok, açılar makul', () => {
  for (const [poz, kl] of Object.entries(KLIP.kinkin)) {
    for (const ad of EKLEMLER) {
      const e = kl.eklem[ad];
      assert.ok(Array.isArray(e) && e.length === kl.n, `${poz}.${ad} kare sayısı`);
      for (const v of e) {
        assert.equal(v.length, 3, `${poz}.${ad}`);
        for (const x of v) { assert.ok(Number.isFinite(x), `${poz}.${ad} sayı değil`); assert.ok(Math.abs(x) < 3.6, `${poz}.${ad} aşırı açı ${x}`); }
      }
    }
    for (const ad of ['kok', 'kokS']) {
      assert.equal(kl[ad].length, kl.n, `${poz}.${ad}`);
      for (const v of kl[ad]) { assert.equal(v.length, 3); for (const x of v) assert.ok(Number.isFinite(x), `${poz}.${ad}`); }
    }
    for (const v of kl.kokS) for (const x of v) assert.ok(x > 0.6 && x < 1.5, `${poz} ölçek ${x}`);
  }
});
sina('döngü dikişi: son karedan ilke geçiş, öbür kare geçişlerinin en büyüğünün 1,3 katını aşmaz (tekrarda sıçrama yok)', () => {
  for (const [poz, kl] of Object.entries(KLIP.kinkin)) {
    if (poz === 'shoot') continue; // iki kare: ateş, döngü değil
    for (const ad of EKLEMLER) {
      const e = kl.eklem[ad];
      const adim = (a, b) => Math.max(...a.map((x, i) => Math.abs(x - b[i])));
      let enBuyuk = 0;
      for (let i = 0; i < kl.n - 1; i++) enBuyuk = Math.max(enBuyuk, adim(e[i], e[i + 1]));
      assert.ok(adim(e[kl.n - 1], e[0]) <= enBuyuk * 1.3 + 0.05, `${poz}.${ad} döngü dikişi`);
    }
  }
});
sina('pişirme kare/poz sayıları değişmedi (kaynak satırları)', () => {
  for (const s of ['ekle(d, "walk", 8, ni, 0); ekle(d, "idle", 4, ni, 1);', 'ekle(d, "shoot", 2, true, 2);',
    'return Math.round(t / ikiPi * 8) % 8;', 'Math.floor((((simdi % 1600) + 1600) % 1600) / 400) % 4',
    'return rec > 0.8 ? 1 : 0;', 'Math.floor((((simdi % 1000) + 1000) % 1000) / 125) % 8',
    'o.walkPhase = kare * (ikiPi / 12) / 8;', 'if (poz === "idle") return kare * 400 + 1;', 'return 1000 + kare * 37;', 'return kare * 125 + 1;']) {
    assert.ok(kaynak.includes(s), 'bulunamadı: ' + s);
  }
});

// ---- 2) Tarayıcı: ayak, kare sayısı, öbür avcılar
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const hatalar = [];
try {
  const p = await b.newPage({ viewport: { width: 844, height: 390 } });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => window.UcAvci && window.UcAvci.hazir === true, null, { timeout: 20000 });

  // MSH5: kod iskeleti yedeği yok; rig'ler GLB yüklenince kurulur. Önce bütün modelleri iste ve yüklenmelerini bekle.
  await p.evaluate(async () => {
    const T = window.UcAvci._test;
    const tum = ['kinkin', 'veryi', 'mark', 'kent', 'kornet', 'ponko', 'gul', 'rani', 'beti', 'fanatik', 'silsen', 'sercin', 'bot'];
    for (const ad of tum) T.rigAl(ad, 0, '');
    await Promise.all(tum.map((ad) => T.avciGlbBekle(ad)));
    await T.silahBekle();
  });
  const o = await p.evaluate(() => {
    const T = window.UcAvci._test;
    const out = { kareSay: {}, ayak: {}, rig: {} };
    for (const poz of ['idle', 'walk', 'run', 'shoot', 'ozel:sevinc']) out.kareSay[poz] = T.kareSay(poz);
    const KARE = { idle: 4, walk: 8, run: 8, shoot: 2, 'ozel:sevinc': 8 };
    for (const [poz, n] of Object.entries(KARE)) { out.ayak[poz] = []; for (let k = 0; k < n; k++) out.ayak[poz].push(T.klipAyak('kinkin', poz, k, poz === 'shoot')); }
    const diger = ['veryi', 'mark', 'kent', 'kornet', 'ponko', 'gul', 'rani', 'beti', 'fanatik', 'silsen', 'sercin', 'bot'];
    out.rig.diger = diger.map((ad) => { const r = T.rigAl(ad, 0, ''); return { ad, klip: r.klip !== undefined, dirsek: !!r.dirsekSag, diz: !!r.dizSag, glb: !!r.glb }; });
    out.rig.kinkin = (() => { const r = T.rigAl('kinkin', 0, ''); return { klip: !!r.klip, dirsek: !!r.dirsekSag, diz: !!r.dizSag, bilek: !!r.bilekSag }; })();
    // nişan katmanı: yürürken sağ kol ileri, dirsek düze yakın; geri tepmede kol biraz kalkar
    T.klipAyak('kinkin', 'walk', 3, true);
    const r = T.rigAl('kinkin', 0, '');
    out.nisan = { omuz: r.omuzSag.rotation.x, dirsek: r.dirsekSag.rotation.x, yawKalca: r.kalca.rotation.y };
    T.klipAyak('kinkin', 'shoot', 1, true);
    out.tepme = { omuz: r.omuzSag.rotation.x, el: r.elSag.rotation.x };
    T.klipAyak('kinkin', 'shoot', 0, true);
    out.hazir = { omuz: r.omuzSag.rotation.x, el: r.elSag.rotation.x };
    // bayrak kapalıyken klip yok; eski yol: dirsek/diz dönüşsüz
    T.zenginAnim('kinkin', false);
    T.klipAyak('kinkin', 'walk', 3, false);
    const k = T.rigAl('kinkin', 0, '');
    out.kapali = { klip: k.klip !== undefined, dirsek: k.dirsekSag.rotation.x, diz: k.dizSag.rotation.x, bilek: k.bilekSag.rotation.x };
    T.zenginAnim('kinkin', true);
    out.acik = { klip: !!T.rigAl('kinkin', 0, '').klip };
    return out;
  });

  sina('pişirme kare indeksleri: idle 0-3, walk/run 0-7, shoot 0-1, sevinç 0-7', () => {
    assert.deepEqual(o.kareSay.idle, [0, 1, 2, 3]);
    assert.deepEqual(o.kareSay.walk, [0, 1, 2, 3, 4, 5, 6, 7]);
    assert.deepEqual(o.kareSay.run, [0, 1, 2, 3, 4, 5, 6, 7]);
    assert.deepEqual(o.kareSay.shoot, [0, 1]);
    assert.deepEqual(o.kareSay['ozel:sevinc'], [0, 1, 2, 3, 4, 5, 6, 7]);
  });
  sina('yürüyüşte destek ayağı yerde: sağ 6→2, sol 2→6 karelerinde taban yerden ≤ 1 birim; hiçbir ayak yere gömülmez', () => {
    const w = o.ayak.walk;
    // AVC1: klipler GLB Kinkin'in iskelet ölçüsünden pişirilir (iskelet_dok.mjs GLB kipi); destek karelerinde sıkı sınır.
    for (const k of [6, 7, 0, 1, 2]) assert.ok(Math.abs(w[k].sag.minY) <= 1.0, `sağ destek kare ${k}: ${w[k].sag.minY}`);
    for (const k of [2, 3, 4, 5, 6]) assert.ok(Math.abs(w[k].sol.minY) <= 1.0, `sol destek kare ${k}: ${w[k].sol.minY}`);
    for (let k = 0; k < 8; k++) for (const y of ['sag', 'sol']) assert.ok(w[k][y].minY >= -1.0, `ayak gömüldü kare ${k} ${y}: ${w[k][y].minY}`);
  });
  sina('yürüyüşte destek ayağı geriye düzgün kayar (yerde sürünüp geri/ileri zıplamaz)', () => {
    const w = o.ayak.walk;
    const z = (ad, kareler) => kareler.map((k) => w[k][ad].z);
    const sag = z('sag', [6, 7, 0, 1, 2]), sol = z('sol', [2, 3, 4, 5, 6]);
    for (const d of [sag, sol]) {
      for (let i = 1; i < d.length; i++) assert.ok(d[i] < d[i - 1] + 0.5, 'destek ayağı geri gitmeli: ' + d.map((x) => x.toFixed(1)).join(' '));
      assert.ok(d[0] - d[d.length - 1] > 15, 'adım uzunluğu: ' + (d[0] - d[d.length - 1]).toFixed(1));
    }
  });
  sina('boşta ve ateşte ayaklar yerde, gömülme yok; koşuda her karede ayak gömülmez ve uçuş karesi var', () => {
    for (const poz of ['idle', 'shoot']) o.ayak[poz].forEach((a, k) => {
      assert.ok(Math.min(a.sag.minY, a.sol.minY) >= -1.0 && Math.min(a.sag.minY, a.sol.minY) <= 1.0, `${poz} kare ${k}: ${a.sag.minY} ${a.sol.minY}`);
    });
    const r = o.ayak.run;
    r.forEach((a, k) => assert.ok(Math.min(a.sag.minY, a.sol.minY) >= -1.0, `koşu kare ${k} gömülü`));
    assert.ok(r.some((a) => Math.min(a.sag.minY, a.sol.minY) > 3), 'koşuda havada kalma karesi yok');
    // sevinç: zıplama (kalça yükselir) ve iniş (ayak yerde)
    const s = o.ayak['ozel:sevinc'];
    assert.ok(Math.max(...s.map((a) => a.kalca.y)) - Math.min(...s.map((a) => a.kalca.y)) > 10, 'sevinçte zıplama yok');
    s.forEach((a, k) => assert.ok(Math.min(a.sag.minY, a.sol.minY) >= -1.0, `sevinç kare ${k} gömülü`));
  });
  sina('kalça yürüyüşte iner çıkar (zıplama 1,5-6 birim) ve yanlara kayar', () => {
    const ys = o.ayak.walk.map((a) => a.kalca.y), xs = o.ayak.walk.map((a) => a.kalca.x);
    const gen = Math.max(...ys) - Math.min(...ys);
    assert.ok(gen > 1.2 && gen < 6, 'kalça yüksekliği oynaması ' + gen.toFixed(2));
    assert.ok(Math.max(...xs) - Math.min(...xs) > 1, 'kalça yalpası yok');
  });
  // MSH2: öbür 12 avcı da Meshy GLB'si gelince dirsek/diz eklemli rig'e geçer (eklem sözleşmesi), ama zengin klip yalnız Kinkin'de
  sina('öbür avcılarda klip yok; dirsek ve diz GLB rig\'inde (kod iskeleti yok); Kinkin\'de bayrak açıkken klip var', () => {
    for (const r of o.rig.diger) { assert.equal(r.klip, false, r.ad + ' klip'); assert.equal(r.dirsek, r.glb, r.ad + ' dirsek'); assert.equal(r.diz, r.glb, r.ad + ' diz'); }
    assert.deepEqual(o.rig.kinkin, { klip: true, dirsek: true, diz: true, bilek: true });
  });
  sina('nişan katmanı: sağ kol ileri (≈ -π/2), dirsek düze yakın, gövde dönüşü sönük; geri tepme kolu kaldırır', () => {
    assert.ok(Math.abs(o.nisan.omuz + Math.PI / 2) < 0.15, 'omuz ' + o.nisan.omuz);
    assert.ok(o.nisan.dirsek > -0.25 && o.nisan.dirsek <= 0, 'dirsek ' + o.nisan.dirsek);
    assert.ok(o.tepme.omuz < o.hazir.omuz - 0.15, `geri tepme: ${o.hazir.omuz} -> ${o.tepme.omuz}`);
  });
  sina('bayrak kapalıyken Kinkin klipsiz ve dirsek/diz/bilek dönüşsüz (eski görünüm), açılınca klip geri gelir', () => {
    assert.equal(o.kapali.klip, false);
    assert.equal(o.kapali.dirsek, 0); assert.equal(o.kapali.diz, 0); assert.equal(o.kapali.bilek, 0);
    assert.equal(o.acik.klip, true);
  });
  sina('sayfada hata yok', () => assert.deepEqual(hatalar, []));
} finally {
  await b.close();
  sunucu.close();
}
console.log(sonuclar.join('\n'));
const kotu = sonuclar.filter((s) => s.startsWith('✗'));
if (kotu.length) { console.log(`\n${kotu.length} sınama başarısız`); process.exit(1); }
console.log(`\n${sonuclar.length} sınama geçti`);
