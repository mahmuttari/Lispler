// HDZ2b1: harita düzenleyici çekirdeği (açılış kipi, harita görünümü, seçim/taşıma/silme, geri al, üst çubuk, oyunda dene).
// araclar/harita-duzenleyici.mjs alt süreç olarak başlatılır, onun adresi kullanılır. Diske yazılan dosya yok (yalnız tarayıcı deposu).
// Çalıştırma: node test/hdz2b1.test.mjs
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const sonuc = [], hatalar = [];
const s = (ad, ok) => sonuc.push([ad, !!ok]);

let surec = null;
function sunucuBaslat() {
  return new Promise((coz, red) => {
    surec = spawn(process.execPath, [path.join(KOK, 'araclar', 'harita-duzenleyici.mjs'), '--acma', '--port', '8775'], { stdio: ['ignore', 'pipe', 'pipe'] });
    let cikti = '';
    const zaman = setTimeout(() => red(new Error('sunucu başlamadı: ' + cikti)), 15000);
    surec.stdout.on('data', (d) => { cikti += d; const m = /127[.]0[.]0[.]1:([0-9]+)/.exec(cikti); if (m) { clearTimeout(zaman); coz(Number(m[1])); } });
    surec.stderr.on('data', (d) => { cikti += d; });
    surec.on('exit', (k) => { clearTimeout(zaman); red(new Error('sunucu çıktı ' + k + ': ' + cikti)); });
  });
}

const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
try {
  const port = await sunucuBaslat();
  const ctx = await b.newContext({ viewport: { width: 1280, height: 720 } });
  await ctx.addInitScript(() => {
    try {
      localStorage.setItem('hayaletAvcilariDil', 'tr');
      localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
      localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
    } catch (e) { /* depo */ }
    window.__kayit0 = localStorage.getItem('hayaletAvcilariSave_v1');
  });
  await ctx.route((u) => /gstatic|googleapis|firebase|googlesyndication|doubleclick/.test(u.href), (r) => r.abort());
  await ctx.route((u) => u.href.includes('harita-yama/liste.json'), (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"anahtarlar":[]}' }));
  const p = await ctx.newPage();
  p.setDefaultTimeout(90000);
  p.on('pageerror', (e) => hatalar.push(e.message));

  await p.goto(`http://127.0.0.1:${port}/harita-duzenle.html`);
  await p.waitForURL(/duzenle=1/);
  s('harita-duzenle.html düzenleyici kipine yönlendirdi', /index[.]html[?]duzenle=1/.test(p.url()));
  const hazir = (a) => p.waitForFunction((a) => !!window.HaritaDuzenle && HaritaDuzenle.hazir && (!a || HaritaDuzenle.harita() === a), a, { timeout: 90000 });
  await hazir();
  await p.waitForTimeout(1000);
  const a = await p.evaluate(() => {
    const gor = (el) => !!el && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
    const deg = [...document.querySelectorAll('#hd-harita option')].map((o) => ({ v: o.value, t: o.textContent }));
    const H = window.HaritaDuzenle;
    return {
      menu: gor(document.getElementById('screen-menu')), hos: gor(document.getElementById('screen-welcome')),
      kanvas: gor(document.getElementById('game-canvas')), hud: gor(document.querySelector('#screen-game .hud')), joy: gor(document.getElementById('joystick')),
      calisiyor: game.running, hayalet: game.ghosts.length, zaman: game.levelTimer, ses: audio.enabled, cevrimici: !!online.mode,
      kayit: localStorage.getItem('hayaletAvcilariSave_v1') === window.__kayit0,
      tur: deg.filter((o) => /^tur-[A-Z]{2}$/.test(o.v)).length, ulke: ULKE_SAYISI, klasik: deg.some((o) => o.v === 'bolum-1'),
      bayrak: deg.some((o) => [...o.t].some((c) => { const k = c.codePointAt(0); return k >= 0x1F1E6 && k <= 0x1F1FF; })),
      ust: gor(document.getElementById('hd-ust')), sol: !!document.getElementById('hd-sol'), sag: !!document.getElementById('hd-sag'),
      api: ['secili', 'sec', 'ekleBekleyen', 'degisti', 'komut', 'yenidenCiz', 'harita', 'ulke'].every((k) => typeof H[k] === 'function')
        && typeof H.kamera.dunyaya === 'function' && typeof H.kamera.ekrana === 'function',
    };
  });
  s('menü ve açılış ekranı atlandı, harita tuvali görünüyor', !a.menu && !a.hos && a.kanvas && a.ust);
  s('düzenleyicide hayalet yok, zaman akmıyor', !a.calisiyor && a.hayalet === 0 && a.zaman === 0);
  s('HUD ve düğmeler gizli', !a.hud && !a.joy);
  s('ses kapalı, çevrimiçi kapalı', !a.ses && !a.cevrimici);
  s('oyuncu kaydı değişmedi', a.kayit);
  s(`harita seçici: ${a.tur} ülke (bayraksız) + klasik`, a.tur === a.ulke && a.ulke >= 51 && a.klasik && !a.bayrak);
  s('HaritaDuzenle API ve #hd-sol/#hd-sag yerleri var', a.api && a.sol && a.sag);

  await p.selectOption('#hd-harita', 'bolum-1');
  await hazir('bolum-1');
  s('klasik Bölüm 1 açıldı', await p.evaluate(() => HaritaYama.anahtar() === 'bolum-1' && !game.running && game.ghosts.length === 0));
  await p.selectOption('#hd-harita', 'tur-TR');
  await hazir('tur-TR');
  s('TR seçildi', await p.evaluate(() => HaritaYama.anahtar() === 'tur-TR' && HaritaDuzenle.ulke() === 'TR'));

  const adaylar = () => p.evaluate(() => {
    const W = game.worldW, H = game.worldH;
    return HaritaYama.nesneler().filter((n) => !n.kilitli && ['duvar', 'donati', 'yapi', 'su', 'sandik', 'canli', 'cali', 'yuva'].includes(n.tur)
      && n.x >= W * 0.05 && n.x <= W * 0.95 && n.y >= H * 0.12 && n.y <= H * 0.88 && n.w < 260 && n.h < 260)
      .filter((n) => { const q = HaritaYama.bul(n.x, n.y); return q && q.tur === n.tur && String(q.kimlik) === String(n.kimlik); })
      .slice(0, 10).map((n) => ({ tur: n.tur, kimlik: n.kimlik, x: n.x, y: n.y }));
  });
  const konum = (n) => p.evaluate((n) => { const m = HaritaYama.nesneler().find((o) => o.tur === n.tur && String(o.kimlik) === String(n.kimlik)); return m ? { x: m.x, y: m.y } : null; }, n);
  const ekran = (n) => p.evaluate((n) => { HaritaDuzenle.kamera.ortala(n.x, n.y, 0.8); return HaritaDuzenle.kamera.ekrana(n.x, n.y); }, n);
  const kam = () => p.evaluate(() => ({ x: HaritaDuzenle.kamera.x, y: HaritaDuzenle.kamera.y, z: HaritaDuzenle.kamera.z }));
  const uzak = (q, r) => (q && r ? Math.hypot(q.x - r.x, q.y - r.y) : Infinity);
  async function surukle(e, dx, dy) {
    await p.mouse.move(e.x, e.y);
    await p.mouse.down();
    await p.mouse.move(e.x + dx / 2, e.y + dy / 2, { steps: 4 });
    await p.mouse.move(e.x + dx, e.y + dy, { steps: 4 });
    await p.mouse.up();
  }
  async function tasiDene() {
    const L = await adaylar();
    if (!L.length) { s('aday yok: süzgeç hiç düzenlenebilir nesne bırakmadı', false); return null; }
    for (const n of L) {
      const e = await ekran(n);
      await surukle(e, 80, 40);
      const q = await konum(n);
      if (q && uzak(q, n) > 30) return { n, q };
    }
    return null;
  }

  const t1 = await tasiDene();
  s('nesne sürüklenip taşındı', !!t1);
  if (t1) {
    await p.click('#hd-geri');
    s('Geri al taşımayı geri aldı', uzak(await konum(t1.n), t1.n) < 1.5);
    await p.click('#hd-yinele');
    s('Yinele yeniden yaptı', uzak(await konum(t1.n), t1.q) < 1.5);
    await p.keyboard.press('Control+z');
    const kz = await konum(t1.n);
    await p.keyboard.press('Control+y');
    const ky = await konum(t1.n);
    s('Ctrl+Z / Ctrl+Y', uzak(kz, t1.n) < 1.5 && uzak(ky, t1.q) < 1.5);
    s('değişiklik yerel kayda (hyama:tur-TR) yazıldı', await p.evaluate(() => { const y = JSON.parse(localStorage.getItem('hyama:tur-TR') || 'null'); return !!y && y.tasi.length > 0; }));
    const ne = await ekran({ x: t1.q.x, y: t1.q.y });
    await p.mouse.click(ne.x, ne.y);
    const se = await p.evaluate(() => { const n = HaritaDuzenle.secili(); return n && { tur: n.tur, kimlik: n.kimlik }; });
    const tiklaSecti = !!se && se.tur === t1.n.tur && String(se.kimlik) === String(t1.n.kimlik);
    s('dokununca seçildi', tiklaSecti);
    if (!tiklaSecti) await p.evaluate((n) => HaritaDuzenle.sec(n), t1.n);
    await p.keyboard.press('Delete');
    s('Delete sildi', !(await konum(t1.n)));
    await p.keyboard.press('Control+z');
    await hazir('tur-TR');
    s('silme geri alındı (yeni yerinde)', uzak(await konum(t1.n), t1.q) < 1.5);
  }

  const kl = await p.evaluate(() => {
    const L = HaritaYama.nesneler().filter((n) => n.kilitli)
      .filter((n) => { const q = HaritaYama.bul(n.x, n.y); return q && q.tur === n.tur && String(q.kimlik) === String(n.kimlik); })
      .sort((x, y) => x.w * x.h - y.w * y.h);
    return L[0] ? { tur: L[0].tur, kimlik: L[0].kimlik, x: L[0].x, y: L[0].y } : null;
  });
  if (kl) {
    const t0 = await p.evaluate(() => JSON.stringify(HaritaYama.yamaAl()));
    await surukle(await ekran(kl), 80, 40);
    const r = await p.evaluate((t0) => { const n = HaritaDuzenle.secili(); return { kilitli: !!n && n.kilitli, ayni: JSON.stringify(HaritaYama.yamaAl()) === t0 }; }, t0);
    s(`kilitli nesne (${kl.tur}) sürüklenince yerinde kaldı`, uzak(await konum(kl), kl) < 0.5 && r.kilitli && r.ayni);
  } else s('kilitli nesne bulundu', false);

  const bos = await p.evaluate(() => {
    for (let y = 120; y < innerHeight - 200; y += 37) for (let x = 320; x < innerWidth - 90; x += 37) {
      const w = HaritaDuzenle.kamera.dunyaya(x, y);
      if (!HaritaYama.bul(w.x, w.y)) return { x, y };
    }
    return null;
  });
  s('boş yer bulundu', !!bos);
  if (bos) {
    const k0 = await kam();
    await surukle(bos, -100, -60);
    const k1 = await kam();
    s('boş yerde sürükleyince harita kaydı', Math.abs((k1.x - k0.x) * k0.z - 100) < 3 && Math.abs((k1.y - k0.y) * k0.z - 60) < 3);
    await p.mouse.move(bos.x, bos.y);
    await p.mouse.wheel(0, -400);
    await p.waitForTimeout(150);
    const k2 = await kam();
    s('tekerlek yakınlaştırdı', k2.z > k1.z);
    await p.click('#hd-eksi');
    const k3 = await kam();
    s('− düğmesi uzaklaştırdı', k3.z < k2.z);
  }
  await p.click('#hd-tum');
  s('Tümünü gör haritayı ortaladı', await p.evaluate(() => { const m = HaritaDuzenle.kamera.merkez(); return Math.abs(m.x - game.worldW / 2) < 5 && Math.abs(m.y - game.worldH / 2) < 5; }));
  await p.click('#hd-arti');
  await p.click('#hd-arti');
  const mb = await p.locator('#hd-mini').boundingBox();
  await p.mouse.click(mb.x + mb.width * 0.25, mb.y + mb.height * 0.5);
  const mm = await p.evaluate(() => { const m = HaritaDuzenle.kamera.merkez(); return { x: m.x / game.worldW, y: m.y / game.worldH }; });
  s('genel haritaya dokununca oraya gidildi', Math.abs(mm.x - 0.25) < 0.03 && Math.abs(mm.y - 0.5) < 0.05);

  s('Say: haritadaki nesne sayısı', await p.evaluate(() => document.getElementById('hd-say').textContent.includes(String(HaritaYama.nesneler().length))));
  await p.click('#hd-say');
  s('Say listesi türlere göre açıldı', await p.evaluate(() => { const l = document.getElementById('hd-say-liste'); return !l.hidden && l.children.length > 0; }));
  await p.click('#hd-say');

  const adim = await p.evaluate(() => { for (let i = 0; i < 150; i++) HaritaDuzenle.komut(() => true, () => true); return HaritaDuzenle.adimlar().geri; });
  s(`geri alma en az 100 adım (${adim})`, adim >= 100);

  await p.click('#hd-sifirla');
  await p.click('.oyun-onay .btn-play');
  await hazir('tur-TR');
  let sifir = false;
  try { await p.waitForFunction(() => { const y = HaritaYama.yamaAl(); return !y.tasi.length && !y.sil.length && !y.ekle.length; }, null, { timeout: 30000 }); sifir = true; } catch (e) { sifir = false; }
  s('Haritayı sıfırla onay sorup düzenlemeleri sildi', sifir);

  const t2 = await tasiDene();
  s('sıfırlamadan sonra yeniden taşındı', !!t2);
  if (t2) {
    await p.click('#hd-dene');
    await p.waitForFunction(() => HaritaDuzenle.denemede && game.running);
    const dn = await p.evaluate((t) => {
      const gor = (el) => !!el && el.getClientRects().length > 0;
      const m = HaritaYama.nesneler().find((o) => o.tur === t.n.tur && String(o.kimlik) === String(t.n.kimlik));
      return { yer: !!m && Math.hypot(m.x - t.q.x, m.y - t.q.y) < 1.5, hud: gor(document.querySelector('#screen-game .hud')), ust: gor(document.getElementById('hd-ust')) };
    }, t2);
    s('Oyunda dene haritayı yamalı başlattı (taşınan nesne yeni yerde)', dn.yer && dn.hud && !dn.ust);
    await p.click('#hd-don');
    await hazir('tur-TR');
    const dd = await p.evaluate((t) => {
      const gor = (el) => !!el && el.getClientRects().length > 0;
      const m = HaritaYama.nesneler().find((o) => o.tur === t.n.tur && String(o.kimlik) === String(t.n.kimlik));
      return !HaritaDuzenle.denemede && !game.running && !gor(document.querySelector('#screen-game .hud')) && gor(document.getElementById('hd-ust')) && !!m && Math.hypot(m.x - t.q.x, m.y - t.q.y) < 1.5;
    }, t2);
    s('denemeden düzenleyiciye dönüldü', dd);
  }
  s('oyuncu kaydı hâlâ değişmedi', await p.evaluate(() => localStorage.getItem('hayaletAvcilariSave_v1') === window.__kayit0));

  const tasma = () => p.evaluate(() => {
    const W = innerWidth, H = innerHeight;
    const r = (id) => { const e = document.getElementById(id); return e && e.getClientRects().length ? e.getBoundingClientRect() : null; };
    const ic = (q) => !q || (q.left >= -1 && q.top >= -1 && q.right <= W + 1 && q.bottom <= H + 1);
    const ust = r('hd-ust'), sol = r('hd-sol'), u = document.getElementById('hd-ust');
    return !!ust && ic(ust) && ic(sol) && ic(r('hd-sag')) && ic(r('hd-mini')) && ic(r('hd-zoom')) && u.scrollWidth <= u.clientWidth + 1
      && (!sol || sol.top >= ust.bottom - 1) && document.documentElement.scrollWidth <= W + 1;
  });
  for (const [w, h] of [[1024, 600], [800, 1280]]) {
    await p.setViewportSize({ width: w, height: h });
    await p.waitForTimeout(500);
    s(`${w}×${h}: paneller taşmıyor`, await tasma());
  }

  const p2 = await ctx.newPage();
  p2.on('pageerror', (e) => hatalar.push(e.message));
  await p2.goto(`http://127.0.0.1:${port}/index.html`, { waitUntil: 'load' });
  await p2.waitForFunction(() => typeof startGame === 'function', null, { timeout: 30000 });
  s('normal index.html açılışında düzenleyici yok', await p2.evaluate(() => !window.HaritaDuzenle && !window.HD_KIP && !document.getElementById('hd-ust')
    && !document.querySelector('script[src="harita-duzenle.js"]') && document.getElementById('screen-welcome').classList.contains('active')));
  await p2.close();
  s('sayfa hatası yok', hatalar.length === 0);
} catch (e) {
  s('sınama çalıştı: ' + (e && e.message), false);
} finally {
  await b.close();
  if (surec) surec.kill();
}
let k = 0;
for (const [ad, ok] of sonuc) { console.log(`${ok ? '✓' : '✗'} ${ad}`); if (!ok) k++; }
if (hatalar.length) console.log(hatalar.join('\n'));
console.log(k ? `HATA: ${k} sınama` : `TAMAM: ${sonuc.length} sınama`);
process.exit(k ? 1 : 0);
