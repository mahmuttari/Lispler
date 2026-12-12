// Hayalet Avcıları: HUD2 — ekran yerleşimi (duraklat düğmesi köşede, ilerleme çubuğu en üstte, düğmeler küçük, joystick saydam)
// ve joystick sürekliliği (parmak dışarı kaysa da yön sürer, yalnız kendi pointerup'ında biter, çok dokunuş bozulmaz).
// Çalıştırma: node hayalet-avcilari/test/hud2.test.mjs   (Playwright + Chromium; ağ ve Firebase gerekmez)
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

async function sayfa(dil, en, boy) {
  const p = await b.newPage({ viewport: { width: en, height: boy }, hasTouch: true });
  p.on('pageerror', (e) => hatalar.push(`${dil} ${en}x${boy}: ${e.stack}`));
  await p.addInitScript((d) => {
    localStorage.setItem('hayaletAvcilariDil', d);
    localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  }, dil);
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof layoutWeaponBar === 'function');
  await p.evaluate(() => {
    save.playerName = save.playerName || 'Deniz';
    startGame();
    game.paused = true;
    const stok = ensureAmmoStock(game.player.charKey);
    Object.keys(WEAPONS).forEach((k) => { stok[k] = 5; });
    save.silahSecim = [];
    refreshWeaponBar();
    document.getElementById('harita-cip').style.display = '';
  });
  return p;
}

const kutuKesisir = (a, c) => a.right > c.left && a.left < c.right && a.bottom > c.top && a.top < c.bottom;

async function olc(p) {
  await p.evaluate(() => { elitBanner('bolunen'); showToast('Deneme bildirimi'); });
  await p.waitForTimeout(700);
  return p.evaluate(() => {
    layoutWeaponBar();
    const k = (e) => {
      if (!e) return null;
      const r = e.getBoundingClientRect();
      if (r.width === 0 && r.height === 0) return null;
      return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height };
    };
    const q = (s) => k(document.querySelector(s));
    const pause = document.querySelector('.pause-btn');
    const ps = getComputedStyle(pause, '::before');
    const alfaOpa = (el, ps2) => parseFloat(getComputedStyle(el, ps2).opacity);
    return {
      w: innerWidth, h: innerHeight, tasma: document.documentElement.scrollWidth - innerWidth,
      pause: k(pause), pauseGorunen: pause.getBoundingClientRect().width - 2 * parseFloat(ps.left || '0'),
      cubuk: q('#yolculuk-hud'), cubukGorunur: getComputedStyle(document.getElementById('yolculuk-hud')).display !== 'none',
      elit: q('#elit-bant'), elitGorunur: document.getElementById('elit-bant').classList.contains('show'),
      toast: q('#toast'),
      pills: ['.lives', '.level', '.boss-status', '.score', '.coin', '#harita-cip'].map((s) => ({ s, ...q(s) })).filter((x) => x.width),
      slotlar: [...document.querySelectorAll('#weapon-bar .weapon-slot, #weapon-bar .weapon-more')].map(k),
      inv: q('#inv-btn'),
      joyAlfa: alfaOpa(document.getElementById('joystick'), '::after') * alfaOpa(document.getElementById('joystick')),
      topuzAlfa: alfaOpa(document.getElementById('joystick-knob')),
      anahtarMetin: [...document.querySelectorAll('#screen-game [data-i18n], #screen-game .hud')].map((e) => e.textContent).join(' ').match(/\{\{|\bmenu\.[a-z]+\b/g),
    };
  });
}

async function cdpDokun(p, tur, noktalar) {
  const cdp = p.__cdp || (p.__cdp = await p.context().newCDPSession(p));
  await cdp.send('Input.dispatchTouchEvent', { type: tur, touchPoints: noktalar.map(([x, y, id]) => ({ x, y, id })) });
}

try {
  for (const [dil, en, boy] of [['tr', 390, 844], ['ar', 340, 740], ['tr', 360, 640], ['tr', 844, 390], ['tr', 640, 280]]) {
    const p = await sayfa(dil, en, boy);
    const o = await olc(p);
    const et = `${dil} ${en}x${boy}`;
    sina(`${et}: duraklat köşede, elit bandını/bildirimi kapatmaz, göstergelere binmez, dokunma alanı ≥ 44`, () => {
      assert.ok(o.elitGorunur, 'elit bandı görünmüyor');
      assert.ok(!kutuKesisir(o.pause, o.elit), 'duraklat elit bandına biniyor');
      assert.ok(!kutuKesisir(o.pause, o.toast), 'duraklat bildirime biniyor');
      assert.ok(o.pause.width >= 44 && o.pause.height >= 44, `dokunma alanı ${o.pause.width}x${o.pause.height}`);
      assert.ok(o.pauseGorunen < o.pause.width, `görünen daire küçülmedi ${o.pauseGorunen}`);
      assert.ok(o.pause.top < o.h * 0.25 && (o.pause.left > o.w * 0.5 || o.pause.right < o.w * 0.5), 'üst köşede değil');
      assert.ok(Math.abs((o.pause.left + o.pause.right) / 2 - o.w / 2) > o.w * 0.15, 'duraklat hâlâ üst ortada');
      assert.ok(o.pause.left >= 0 && o.pause.right <= o.w, 'ekran dışı');
      for (const g of o.pills) {
        if (g.s === '.score') continue; // aynı satırdaki komşu: yan yana, binmez (aşağıda)
        assert.ok(!kutuKesisir(o.pause, { left: g.left + 1, right: g.right - 1, top: g.top + 1, bottom: g.bottom - 1 }) || g.s === '.score', `duraklat ${g.s} ile çakışıyor`);
      }
      const skor = o.pills.find((x) => x.s === '.score');
      assert.ok(skor && (o.pause.right <= skor.left + 6 || o.pause.left >= skor.right - 6), 'duraklat 👻 sayacına biniyor');
      assert.equal(o.tasma, 0, 'yatay taşma');
    });
    sina(`${et}: ilerleme çubuğu en üstte; göstergeler, elit bandı ve bildirim onun altında`, () => {
      assert.ok(o.cubukGorunur, 'çubuk görünmüyor');
      assert.ok(o.cubuk.top <= 0.5, `çubuk üstü ${o.cubuk.top}`);
      assert.ok(o.cubuk.height >= 14 && o.cubuk.height <= 28, `çubuk yüksekliği ${o.cubuk.height}`);
      assert.ok(o.cubuk.left >= 0 && o.cubuk.right <= o.w, 'çubuk ekran dışı');
      for (const g of [...o.pills, o.pause, o.elit, o.toast]) assert.ok(g.top >= o.cubuk.bottom - 0.5, `çubuğun altında değil: ${g.s || ''} ${g.top} < ${o.cubuk.bottom}`);
      const ortaSag = o.elit.right <= o.w && o.elit.left >= 0;
      assert.ok(ortaSag, 'elit bandı ekran dışı');
    });
    sina(`${et}: eylem düğmeleri küçüldü, dokunma alanı ≥ 44, sayaçlar okunur`, () => {
      assert.equal(o.slotlar.length, 4);
      for (const d of o.slotlar) {
        assert.ok(d.width < 56, `slot küçülmedi ${d.width}`);
        assert.ok(d.width >= 44 && d.height >= 44, `slot ${d.width}x${d.height}`);
      }
      assert.ok(o.inv.width < 88 && o.inv.width >= 44, `ana düğme ${o.inv.width}`);
    });
    sina(`${et}: joystick saydam (taban ~%32, topuz ~%60)`, () => {
      assert.ok(o.joyAlfa >= 0.25 && o.joyAlfa <= 0.35, `taban ${o.joyAlfa}`);
      assert.ok(o.topuzAlfa >= 0.55 && o.topuzAlfa <= 0.65, `topuz ${o.topuzAlfa}`);
    });
    await p.close();
  }

  // Basılıyken saydamlık değişmez
  for (const [dil, en, boy] of [['tr', 390, 844], ['tr', 640, 280]]) {
    const p = await sayfa(dil, en, boy);
    const al = () => p.evaluate(() => {
      const j = document.getElementById('joystick'), kn = document.getElementById('joystick-knob');
      const c = (e, ps) => { const s = getComputedStyle(e, ps); return [s.opacity, s.backgroundColor, s.borderTopColor, s.backgroundImage].join('|'); };
      return { taban: c(j), tabanAfter: c(j, '::after'), topuz: c(kn), aktif: j.classList.contains('aktif') };
    });
    // joystick resimleri (joystick-taban/topuz.webp) yüklenip uygulanana kadar bekle; yoksa ilk ölçüm gradyan yedeğini görür (yarış)
    await p.waitForFunction(() => /url\(/.test(getComputedStyle(document.getElementById('joystick-knob')).backgroundImage) && /url\(/.test(getComputedStyle(document.getElementById('joystick'), '::after').backgroundImage), null, { timeout: 15000 }).catch(() => {});
    const once = await al();
    const r = await p.evaluate(() => { const e = document.getElementById('joystick').getBoundingClientRect(); return { cx: e.left + e.width / 2, cy: e.top + e.height / 2 }; });
    await cdpDokun(p, 'touchStart', [[r.cx, r.cy, 1]]);
    await cdpDokun(p, 'touchMove', [[r.cx + 30, r.cy, 1]]);
    await p.waitForTimeout(300); // geçiş süresi dolsun
    const basili = await al();
    await cdpDokun(p, 'touchEnd', []);
    sina(`${dil} ${en}x${boy}: basılıyken joystick saydamlığı ve rengi değişmez`, () => {
      assert.equal(basili.aktif, true);
      assert.equal(basili.taban, once.taban); assert.equal(basili.tabanAfter, once.tabanAfter); assert.equal(basili.topuz, once.topuz);
    });
    await p.close();
  }

  // Süreklilik: parmak joystick'ten ve ekrandan dışarı kaysa da yön sürer; yalnız kendi parmağı kalkınca durur
  for (const [dil, en, boy] of [['tr', 390, 844], ['ar', 340, 740], ['tr', 640, 280]]) {
    const p = await sayfa(dil, en, boy);
    await p.evaluate(() => { game.paused = false; });
    const o = await p.evaluate(() => { const e = document.getElementById('joystick').getBoundingClientRect(); return { cx: e.left + e.width / 2, cy: e.top + e.height / 2, r: e.width / 2, w: innerWidth, h: innerHeight }; });
    const oku = () => p.evaluate(() => ({ x: game.inputDir.x, y: game.inputDir.y, aktif: document.getElementById('joystick').classList.contains('aktif'), kn: document.getElementById('joystick-knob').style.transform }));
    await cdpDokun(p, 'touchStart', [[o.cx, o.cy, 1]]);
    await cdpDokun(p, 'touchMove', [[o.cx + 10, o.cy, 1]]);
    // halkanın çok dışına: ekranın üst köşesine doğru (joystick sınırları dışı)
    const ux = o.w - 5, uy = 5;
    await cdpDokun(p, 'touchMove', [[ux, uy, 1]]);
    await p.waitForTimeout(80);
    const dis = await oku();
    const beklenen = Math.atan2(uy - o.cy, ux - o.cx);
    // ters yöne, ekran dışına yakın
    await cdpDokun(p, 'touchMove', [[5, o.cy - 3 * o.r, 1]]);
    await p.waitForTimeout(80);
    const dis2 = await oku();
    // başka bir parmak başka yerde kalkıp inince joystick bırakılmaz
    await cdpDokun(p, 'touchStart', [[5, o.cy - 3 * o.r, 1], [o.w / 2, o.h / 2, 7]]);
    await cdpDokun(p, 'touchEnd', [[o.w / 2, o.h / 2, 7]]);
    await p.waitForTimeout(80);
    const baskasi = await oku();
    await cdpDokun(p, 'touchEnd', []);
    await p.waitForTimeout(80);
    const son = await oku();
    sina(`${dil} ${en}x${boy}: parmak dışarı kayınca yön sürer, halkaya kenetlenir, yalnız kendi parmağı kalkınca durur`, () => {
      assert.ok(dis.aktif, 'dışarıda bırakıldı');
      assert.ok(Math.abs(Math.hypot(dis.x, dis.y) - 1) < 0.01, `uzunluk ${Math.hypot(dis.x, dis.y)}`);
      assert.ok(Math.abs(Math.atan2(dis.y, dis.x) - beklenen) < 0.05, `yön ${Math.atan2(dis.y, dis.x)} ≠ ${beklenen}`);
      assert.ok(dis2.aktif && dis2.x < -0.3 && dis2.y < -0.3, `ikinci konum yönü ${JSON.stringify(dis2)}`);
      assert.ok(baskasi.aktif && Math.hypot(baskasi.x, baskasi.y) > 0.9, 'başka parmak kalkınca joystick bırakıldı');
      assert.equal(son.aktif, false); assert.equal(son.x, 0); assert.equal(son.y, 0);
      assert.ok(/-50%/.test(son.kn));
    });
    await p.close();
  }

  // Çok dokunuş: joystick sürerken ikinci parmak güç düğmesine basar (BEC1 nişan akışı) ve joystick yönü bozulmaz
  for (const [dil, en, boy] of [['tr', 390, 844], ['tr', 640, 280]]) {
    const p = await sayfa(dil, en, boy);
    await p.evaluate(() => { game.paused = false; window.__kullanilan = []; window.useWeapon = (k) => window.__kullanilan.push(k); });
    const o = await p.evaluate(() => {
      layoutWeaponBar();
      const e = document.getElementById('joystick').getBoundingClientRect(), s = document.querySelector('#weapon-bar .weapon-slot').getBoundingClientRect();
      return { jx: e.left + e.width / 2, jy: e.top + e.height / 2, sx: s.left + s.width / 2, sy: s.top + s.height / 2, ilk: document.querySelector('#weapon-bar .weapon-slot').dataset.weapon };
    });
    await cdpDokun(p, 'touchStart', [[o.jx, o.jy, 1]]);
    await cdpDokun(p, 'touchMove', [[o.jx - 20, o.jy - 90, 1]]); // joystick dışına taştı
    await cdpDokun(p, 'touchStart', [[o.jx - 20, o.jy - 90, 1], [o.sx, o.sy, 2]]);
    await cdpDokun(p, 'touchMove', [[o.jx - 25, o.jy - 95, 1], [o.sx, o.sy, 2]]);
    await p.waitForTimeout(250);
    const ara = await p.evaluate(() => ({ x: game.inputDir.x, y: game.inputDir.y, aktif: document.getElementById('joystick').classList.contains('aktif'), nisan: typeof nisanAktifMi === 'function' ? nisanAktifMi() : null }));
    await cdpDokun(p, 'touchEnd', [[o.sx, o.sy, 2]]);
    await p.waitForTimeout(150);
    const sonra = await p.evaluate(() => ({ x: game.inputDir.x, y: game.inputDir.y, kullanilan: window.__kullanilan.slice(), aktif: document.getElementById('joystick').classList.contains('aktif') }));
    await cdpDokun(p, 'touchEnd', []);
    sina(`${dil} ${en}x${boy}: joystick dışarıdayken ikinci parmak güç düğmesini kullanır, yön bozulmaz`, () => {
      assert.ok(ara.aktif && ara.y < -0.5, `ara ${JSON.stringify(ara)}`);
      assert.ok(sonra.aktif && sonra.y < -0.5, `düğme bırakılınca joystick durdu ${JSON.stringify(sonra)}`);
      assert.deepEqual(sonra.kullanilan, [o.ilk]);
    });
    await p.close();
  }

  sina('sayfa hatası yok', () => { assert.deepEqual(hatalar, [], hatalar.join(' / ')); });
} catch (e) {
  sonuclar.push(`✗ akış yarıda kaldı: ${e.stack.split('\n').slice(0, 3).join(' | ')}`);
} finally {
  await b.close();
  sunucu.close();
}
sonuclar.forEach((s) => console.log(s));
if (hatalar.length) console.log(hatalar.join('\n'));
if (sonuclar.some((s) => s.startsWith('✗'))) process.exitCode = 1;
else console.log(`TAMAM: ${sonuclar.length} sınama`);
