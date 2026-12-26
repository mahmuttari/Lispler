// HDZ2b2: düzenleyici panelleri (katalog, özellik, Artır, Kaydet) ve uçtan uca akış.
// araclar/harita-duzenleyici.mjs alt süreç olarak başlatılır. Yazılan www/harita-yama/tur-TR.json ve liste.json sonda eski hâline döner.
// Çalıştırma: node test/hdz2.test.mjs
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const YD = path.join(KOK, 'www', 'harita-yama');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const sonuc = [], hatalar = [];
const s = (ad, ok) => sonuc.push([ad, !!ok]);

const dizinVardi = fs.existsSync(YD), yedek = {};
for (const d of ['tur-TR.json', 'liste.json']) { const f = path.join(YD, d); yedek[d] = fs.existsSync(f) ? fs.readFileSync(f) : null; }
function geriGetir() {
  for (const [d, v] of Object.entries(yedek)) { const f = path.join(YD, d); if (v === null) fs.rmSync(f, { force: true }); else fs.writeFileSync(f, v); }
  if (!dizinVardi) { try { fs.rmdirSync(YD); } catch (e) { /* boş değil */ } }
}

let surec = null;
function sunucuBaslat() {
  return new Promise((coz, red) => {
    surec = spawn(process.execPath, [path.join(KOK, 'araclar', 'harita-duzenleyici.mjs'), '--acma', '--port', '8776'], { stdio: ['ignore', 'pipe', 'pipe'] });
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
  const hazir = (a) => p.waitForFunction((a) => !!window.HaritaDuzenle && HaritaDuzenle.hazir && (!a || HaritaDuzenle.harita() === a), a, { timeout: 90000 });
  await hazir();
  const a = await p.evaluate(() => {
    const gor = (el) => !!el && el.getClientRects().length > 0;
    const deg = [...document.querySelectorAll('#hd-harita option')].map((o) => o.value);
    return {
      menu: gor(document.getElementById('screen-menu')) || gor(document.getElementById('screen-welcome')),
      calisiyor: game.running, hayalet: game.ghosts.length, kayit: localStorage.getItem('hayaletAvcilariSave_v1') === window.__kayit0,
      tur: deg.filter((v) => /^tur-[A-Z]{2}$/.test(v)).length, ulke: ULKE_SAYISI, klasik: deg.includes('bolum-1'),
      dugme: ['hd-kaydet', 'hd-indir', 'hd-yukle'].every((id) => gor(document.getElementById(id))),
    };
  });
  s('düzenleyici açıldı: menü atlandı, hayalet yok, kayıt değişmedi', !a.menu && !a.calisiyor && a.hayalet === 0 && a.kayit);
  s(`harita seçici: ${a.tur} ülke + klasik`, a.tur === a.ulke && a.ulke >= 51 && a.klasik);
  s('üst çubukta Kaydet / Dosya indir / Dosya yükle', a.dugme);
  await p.selectOption('#hd-harita', 'tur-TR');
  await hazir('tur-TR');
  s('TR seçildi', await p.evaluate(() => HaritaYama.anahtar() === 'tur-TR'));

  await p.waitForFunction(() => document.getElementById('hd-kat-ulke').value === 'TR' && document.querySelectorAll('#hd-kat-liste canvas[data-cizildi]').length > 0, null, { timeout: 30000 });
  const kt = await p.evaluate(() => {
    const sek = [...document.querySelectorAll('#hd-kat-sekme button')].map((x) => x.dataset.grup);
    const tr = HaritaYama.katalog('TR').filter((g) => g.ulke === 'TR').map((g) => g.grup);
    const dolu = [...document.querySelectorAll('#hd-kat-liste canvas[data-cizildi]')].some((c) => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; for (let i = 3; i < d.length; i += 4) if (d[i]) return true; return false; });
    return { sek, tr, dolu };
  });
  s(`katalog paneli TR grupları (${kt.tr.join(', ')})`, kt.tr.length > 0 && kt.tr.every((g) => kt.sek.includes(g)) && kt.sek.includes('Genel'));
  s('katalog önizlemeleri dolu', kt.dolu);

  const say = () => p.evaluate(() => HaritaYama.nesneler().length);
  const ekSay = () => p.evaluate(() => HaritaYama.yamaAl().ekle.length);
  await p.evaluate(() => HaritaDuzenle.sec(null));
  await p.click('#hd-kat-sekme button[data-grup="Su/Lav/Diken"]');
  const bosL = await p.evaluate(() => {
    const L = [], y0 = document.getElementById('hd-ust').offsetHeight + 40;
    for (let y = y0; y < innerHeight - 200 && L.length < 8; y += 53) for (let x = 360; x < innerWidth - 240 && L.length < 8; x += 97) {
      const w = HaritaDuzenle.kamera.dunyaya(x, y);
      if (!HaritaYama.bul(w.x, w.y)) L.push({ x, y });
    }
    return L;
  });
  const e0 = await ekSay();
  let eklendi = false;
  for (const q of bosL) {
    const kb = await p.locator('.hd-kart[data-katalog="diken"]').boundingBox();
    await p.mouse.move(kb.x + kb.width / 2, kb.y + kb.height / 2);
    await p.mouse.down();
    await p.mouse.move(q.x, q.y, { steps: 8 });
    await p.mouse.up();
    if ((await ekSay()) > e0) { eklendi = true; break; }
  }
  s('katalogdan sürükle-bırak ile eklendi', eklendi && (await p.evaluate(() => { const n = HaritaDuzenle.secili(); return !!n && n.tur === 'diken'; })));
  if (eklendi) {
    await p.waitForSelector('#hd-artir:not([disabled])');
    const n1 = await say();
    await p.fill('#hd-artir-n', '5');
    await p.click('#hd-artir');
    s('Artır 5: 5 yeni nesne (sayaç +5)', (await say()) === n1 + 5);
    const n2 = await say();
    await p.keyboard.press('Delete');
    s('Delete sildi', (await say()) === n2 - 1 && !(await p.evaluate(() => HaritaDuzenle.secili())));
  }

  const adaylar = () => p.evaluate(() => {
    const W = game.worldW, H = game.worldH;
    return HaritaYama.nesneler().filter((n) => !n.kilitli && ['duvar', 'donati', 'yapi', 'su', 'sandik', 'canli', 'cali', 'yuva'].includes(n.tur)
      && n.x >= W * 0.05 && n.x <= W * 0.95 && n.y >= H * 0.12 && n.y <= H * 0.88 && n.w < 260 && n.h < 260)
      .filter((n) => { const q = HaritaYama.bul(n.x, n.y); return q && q.tur === n.tur && String(q.kimlik) === String(n.kimlik); })
      .slice(0, 10).map((n) => ({ tur: n.tur, kimlik: n.kimlik, x: n.x, y: n.y }));
  });
  const konum = (n) => p.evaluate((n) => { const m = HaritaYama.nesneler().find((o) => o.tur === n.tur && String(o.kimlik) === String(n.kimlik)); return m ? { x: m.x, y: m.y } : null; }, n);
  const ekran = (n) => p.evaluate((n) => { HaritaDuzenle.kamera.ortala(n.x, n.y, 0.8); return HaritaDuzenle.kamera.ekrana(n.x, n.y); }, n);
  const uzak = (q, r) => (q && r ? Math.hypot(q.x - r.x, q.y - r.y) : Infinity);
  async function surukle(e, dx, dy) {
    await p.mouse.move(e.x, e.y);
    await p.mouse.down();
    await p.mouse.move(e.x + dx / 2, e.y + dy / 2, { steps: 4 });
    await p.mouse.move(e.x + dx, e.y + dy, { steps: 4 });
    await p.mouse.up();
  }
  let t1 = null;
  for (const n of await adaylar()) {
    await surukle(await ekran(n), 80, 40);
    const q = await konum(n);
    if (q && uzak(q, n) > 30) { t1 = { n, q }; break; }
  }
  s('nesne sürüklenip taşındı', !!t1);
  if (t1) {
    await p.click('#hd-geri');
    s('Geri al taşımayı geri aldı', uzak(await konum(t1.n), t1.n) < 1.5);
    await p.click('#hd-yinele');
    s('Yinele yeniden yaptı', uzak(await konum(t1.n), t1.q) < 1.5);
  }

  const kl = await p.evaluate(() => {
    const L = HaritaYama.nesneler().filter((n) => n.kilitli)
      .filter((n) => { const q = HaritaYama.bul(n.x, n.y); return q && q.tur === n.tur && String(q.kimlik) === String(n.kimlik); })
      .sort((x, y) => x.w * x.h - y.w * y.h);
    return L[0] ? { tur: L[0].tur, kimlik: L[0].kimlik, x: L[0].x, y: L[0].y } : null;
  });
  if (kl) { await surukle(await ekran(kl), 80, 40); s(`kilitli nesne (${kl.tur}) yerinde kaldı`, uzak(await konum(kl), kl) < 0.5); }
  else s('kilitli nesne bulundu', false);

  const y = await p.evaluate(() => HaritaYama.yamaAl());
  await p.click('#hd-kaydet');
  let dosya = null, liste = null;
  for (let i = 0; i < 50; i++) {
    await p.waitForTimeout(200);
    try { dosya = JSON.parse(fs.readFileSync(path.join(YD, 'tur-TR.json'), 'utf8')); liste = JSON.parse(fs.readFileSync(path.join(YD, 'liste.json'), 'utf8')); } catch (e) { dosya = null; }
    if (dosya && JSON.stringify(dosya.tasi) === JSON.stringify(y.tasi) && dosya.ekle.length === y.ekle.length) break;
    dosya = null;
  }
  s('Kaydet → tur-TR.json ve liste.json yazıldı', !!dosya && dosya.anahtar === 'tur-TR' && !!liste && liste.anahtarlar.includes('tur-TR')
    && (await p.evaluate(() => document.getElementById('hd-not').textContent.includes('Kaydedildi'))));
  const rr = await fetch(`http://127.0.0.1:${port}/harita-yama/kaydet`, { method: 'POST', body: JSON.stringify({ anahtar: '../oyun', yama: { surum: 1, tasi: [{ tur: 'duvar', kimlik: 1, x: 1, y: 1 }], sil: [], ekle: [], ayar: {} } }) });
  s('geçersiz anahtarla POST reddedildi', rr.status === 400);

  if (t1) {
    await p.click('#hd-dene');
    await p.waitForFunction(() => HaritaDuzenle.denemede && game.running);
    s('Oyunda dene yamalı başlattı (taşınan nesne yeni yerde)', uzak(await konum(t1.n), t1.q) < 1.5);
    await p.click('#hd-don');
    await hazir('tur-TR');
    await p.evaluate((n) => HaritaDuzenle.sec(n), t1.n);
  }
  s('oyuncu kaydı değişmedi', await p.evaluate(() => localStorage.getItem('hayaletAvcilariSave_v1') === window.__kayit0));

  const tasma = () => p.evaluate(() => {
    const W = innerWidth, H = innerHeight;
    const r = (id) => { const e = document.getElementById(id); return e && e.getClientRects().length ? e.getBoundingClientRect() : null; };
    const ic = (q) => !q || (q.left >= -1 && q.top >= -1 && q.right <= W + 1 && q.bottom <= H + 1);
    const ust = r('hd-ust'), sol = r('hd-sol'), u = document.getElementById('hd-ust'), so = document.getElementById('hd-sol'), sa = document.getElementById('hd-sag');
    return !!ust && ic(ust) && ic(sol) && ic(r('hd-sag')) && ic(r('hd-mini')) && ic(r('hd-zoom')) && u.scrollWidth <= u.clientWidth + 1
      && so.scrollWidth <= so.clientWidth + 1 && sa.scrollWidth <= sa.clientWidth + 1 && (!sol || sol.top >= ust.bottom - 1) && document.documentElement.scrollWidth <= W + 1;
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
  s('normal index.html açılışında düzenleyici yok', await p2.evaluate(() => !window.HaritaDuzenle && !document.getElementById('hd-sol') && !document.getElementById('hd-kaydet')
    && !document.querySelector('script[src="harita-duzenle-panel.js"]')));
  await p2.close();
  s('sayfa hatası yok', hatalar.length === 0);
} catch (e) {
  s('sınama çalıştı: ' + (e && e.message), false);
} finally {
  await b.close();
  if (surec) surec.kill();
  geriGetir();
}
let k = 0;
for (const [ad, ok] of sonuc) { console.log(`${ok ? '✓' : '✗'} ${ad}`); if (!ok) k++; }
if (hatalar.length) console.log(hatalar.join('\n'));
console.log(k ? `HATA: ${k} sınama` : `TAMAM: ${sonuc.length} sınama`);
process.exit(k ? 1 : 0);
