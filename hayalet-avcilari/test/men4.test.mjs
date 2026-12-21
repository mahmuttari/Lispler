// Hayalet Avcıları MEN4: ana menüde avcı kaidenin ÜSTÜNDE durur ve spot ışığının içinde kalır.
// Ölçülenler (TR 390×844, TR 360×640, AR 340×740, TR 844×390, TR 820×1180; Kinkin, Rani, Ponko):
// ayak tabanı kaide resmindeki diskin üstünde, tepe lambanın altında, isim kaidenin ve ayakların altında,
// hale/ışık/toz katmanları var ve dokunuşu engellemez, toz zerresi en çok 8, az hareket tercihinde animasyon yok.
// Çalıştırma: node test/men4.test.mjs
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
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
const hatalar = [];

// Sayfada çalışır: sahne ölçüleri (ekran koordinatı) ve tuvaldeki avcının tam opak kutusu
function olc() {
  const kutu = (s) => { const r = document.querySelector(s).getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height, b: r.bottom, r: r.right }; };
  const cv = document.querySelector('#character-preview canvas');
  const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data;
  let ust = -1, alt = -1, izAlt = -1;
  for (let y = 0; y < cv.height; y++) for (let x = 0; x < cv.width; x++) {
    const a = d[(y * cv.width + x) * 4 + 3];
    if (a > 250) { if (ust < 0) ust = y; alt = y; }
    if (a > 40) izAlt = y; // yarı saydam iz (tuvaldeki zemin gölgesi ayak tabanının altına taşardı)
  }
  const on = kutu('#character-preview');
  const tozlar = [...document.querySelectorAll('#hunter-toz .toz')];
  return {
    sahne: kutu('#screen-menu .hunter-sahne'), kaide: kutu('#hunter-kaide'), spot: kutu('#hunter-spot'), ad: kutu('#character-name'), st: kutu('#character-stats'), on,
    ayak: on.y + (alt / cv.height) * on.h, tepe: on.y + (ust / cv.height) * on.h, golgeTasma: (izAlt - alt) / cv.height, golgePx: izAlt - alt,
    katman: ['.hunter-hale', '.hunter-havuz', '#hunter-isik-on', '#hunter-toz'].map((s) => { const e = document.querySelector('#screen-menu ' + s); const c = e && getComputedStyle(e); return e ? { s, pe: c.pointerEvents, h: e.getBoundingClientRect().height } : { s, yok: true }; }),
    isikResim: !!document.querySelector('#hunter-isik-on img'),
    tozSayi: tozlar.length, tozAnim: tozlar.map((e) => getComputedStyle(e).animationName), haleAnim: getComputedStyle(document.querySelector('#screen-menu .hunter-hale')).animationName,
    yatayTasma: document.documentElement.scrollWidth - innerWidth, uc: !!(window.UcAvci && window.UcAvci.hazir),
  };
}

async function sayfaAc(dil, en, boy, azHareket = false) {
  const p = await b.newPage({ viewport: { width: en, height: boy }, hasTouch: true, reducedMotion: azHareket ? 'reduce' : 'no-preference' });
  p.on('pageerror', (e) => hatalar.push(`${dil} ${en}×${boy}: ${e.message}`));
  await p.addInitScript((d) => {
    localStorage.setItem('hayaletAvcilariDil', d);
    localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  }, dil);
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function');
  await p.evaluate(() => { localStorage.setItem(VERSION_KEY, APP_VERSION); save.playerName = 'Mahmut'; goToMenu(); });
  await p.waitForTimeout(1500);
  return p;
}

try {
  for (const [dil, en, boy] of [['tr', 390, 844], ['tr', 360, 640], ['ar', 340, 740], ['tr', 844, 390], ['tr', 820, 1180]]) {
    const p = await sayfaAc(dil, en, boy);
    for (const avci of ['kinkin', 'rani', 'ponko']) {
      await p.evaluate((k) => { save.selectedChar = k; if (save.selectedCostume[k] == null) save.selectedCostume[k] = 0; refreshMenu(); }, avci);
      await p.waitForTimeout(700);
      // Küçük zıplama (4 sn'de bir) ölçüme denk gelmesin: en alçak ayak hizasını al
      let o = await p.evaluate(olc);
      for (let i = 0; i < 2; i++) { await p.waitForTimeout(350); const o2 = await p.evaluate(olc); if (o2.ayak > o.ayak) o = o2; }
      const etiket = `${avci}, ${dil} ${en}×${boy}${o.uc ? '' : ', 2D'}`;
      const disk = { ust: o.kaide.y + o.kaide.h * (70 / 217), alt: o.kaide.y + o.kaide.h * (117 / 217) }; // kaide resminde camgöbeği disk
      sina(`ayak tabanı kaidenin üst yüzeyinde (${etiket})`, () => {
        assert.ok(o.ayak >= disk.ust && o.ayak <= disk.alt, `ayak ${o.ayak.toFixed(1)}, disk ${disk.ust.toFixed(1)}–${disk.alt.toFixed(1)}`);
      });
      sina(`avcı ışık konisinin içinde: tepe lambanın altında, tuvalde kesilmez (${etiket})`, () => {
        assert.ok(o.tepe > o.spot.y + o.spot.h * 0.12, `tepe ${o.tepe.toFixed(1)}, lamba altı ${(o.spot.y + o.spot.h * 0.12).toFixed(1)}`);
        assert.ok(o.tepe > o.on.y + 1, 'avcının tepesi tuvalin üst kenarına dayanıyor');
        const merkez = o.sahne.x + o.sahne.w / 2;
        assert.ok(Math.abs(o.spot.x + o.spot.w / 2 - merkez) < 1.5 && Math.abs(o.kaide.x + o.kaide.w / 2 - merkez) < 1.5 && Math.abs(o.on.x + o.on.w / 2 - merkez) < 1.5, 'spot, kaide ve avcı aynı eksende değil');
      });
      sina(`isim kaidenin ve ayakların altında, istatistik ismin altında (${etiket})`, () => {
        const kaideAlt = o.kaide.y + o.kaide.h * (187 / 217); // resmin opak alt kenarı
        assert.ok(o.ad.y >= o.ayak + 8, `isim ${o.ad.y.toFixed(1)}, ayak ${o.ayak.toFixed(1)}`);
        assert.ok(o.ad.y >= kaideAlt, `isim ${o.ad.y.toFixed(1)}, kaide altı ${kaideAlt.toFixed(1)}`);
        assert.ok(o.st.h === 0 || o.st.y >= o.ad.b - 0.5, 'istatistik isimle üst üste'); // KSB1: kısa dikey ekranda istatistik gizli
      });
      // 1-2 piksellik iz küçük tuvalde (kısa ekran) yüzdeyi şişirir; nicemleme payı olarak en çok 2 px kabul
      sina(`tuvalde zemin gölgesi yok: gölge kaidede (${etiket})`, () => assert.ok(o.golgeTasma < 0.012 || o.golgePx <= 2, `ayak altında yarı saydam iz: tuval yüksekliğinin %${(o.golgeTasma * 100).toFixed(1)}'i`));
      if (avci === 'kinkin') {
        sina(`hale, ışık havuzu, ön ışık ve toz katmanı var, dokunuşu engellemez (${dil} ${en}×${boy})`, () => {
          for (const k of o.katman) { assert.ok(!k.yok, `${k.s} yok`); assert.equal(k.pe, 'none', k.s); assert.ok(k.h > 4, `${k.s} yüksekliği ${k.h}`); }
          assert.equal(o.isikResim, true);
          assert.ok(o.tozSayi >= 4 && o.tozSayi <= 8, `toz sayısı ${o.tozSayi}`);
          assert.ok(o.tozAnim.every((a) => a === 'm4Toz') && o.haleAnim === 'm4Hale', 'animasyon adı');
          assert.equal(o.yatayTasma, 0);
        });
      }
    }
    // Menü yeniden kurulunca zerreler çoğalmaz
    const sayi = await p.evaluate(() => { menuDekoruKur(); refreshMenu(); menuDekoruKur(); return document.querySelectorAll('#hunter-toz .toz').length; });
    sina(`menü yeniden kurulunca toz zerresi çoğalmaz (${dil} ${en}×${boy})`, () => assert.ok(sayi <= 8, `toz ${sayi}`));
    await p.close();
  }
  // Az hareket tercihi: hale sabit, zerreler yerinde
  const p = await sayfaAc('tr', 390, 844, true);
  const az = await p.evaluate(olc);
  sina('az hareket tercihinde hale ve toz animasyonu yok, zerreler görünür', () => {
    assert.equal(az.haleAnim, 'none');
    assert.ok(az.tozAnim.every((a) => a === 'none'), az.tozAnim.join(','));
  });
  sina('az hareket tercihinde de ayak kaidenin üstünde', () => {
    const ust = az.kaide.y + az.kaide.h * (70 / 217), alt = az.kaide.y + az.kaide.h * (117 / 217);
    assert.ok(az.ayak >= ust && az.ayak <= alt, `ayak ${az.ayak.toFixed(1)}, disk ${ust.toFixed(1)}–${alt.toFixed(1)}`);
  });
  await p.close();
  sina('sayfa hatası yok', () => assert.deepEqual(hatalar, [], hatalar.join(' / ')));
} catch (e) {
  sonuclar.push(`✗ akış yarıda kaldı: ${e.message.split('\n')[0]}`);
} finally {
  await b.close();
  sunucu.close();
}
console.log(sonuclar.join('\n'));
const kalan = sonuclar.filter((s) => s.startsWith('✗')).length;
console.log(`\n${sonuclar.length - kalan}/${sonuclar.length} geçti`);
process.exit(kalan ? 1 : 0);
