// ARY1: Araç yarışı (tek oyuncu, tarayıcıda). Sınanan: menüde 🏁 Yarış, 3 pist (ilki açık); görseller, pist yolu ve sesler iner;
// yarış: 3-2-1, arabalar yol boyunca ilerler, robotlar da yarışır, hayalet balçık döker, toz/duman/iz efektleri; ◀ ▶ ile yön;
// 3 tur bitince sonuç, ödül, en iyi süre ve birinciyse yeni pist açılır; JS hatası yok.
// Çalıştırma: node hayalet-avcilari/test/yaris1.test.mjs   (PLAYWRIGHT_MODULE ile)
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
const istenen = new Set();
const sunucu = http.createServer((q, r) => {
  const yol = decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '');
  istenen.add(yol);
  const f = path.join(WWW, yol || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html?sunucu=0`;
const sonuclar = [];
function sina(ad, fn) { try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${e.message.slice(0, 600)}`); } }


const b = await chromium.launch({ headless: true });
const hatalar = [];
try {
  const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => hatalar.push(e.message + ' @ ' + String(e.stack || '').split('\n').slice(1, 3).join(' ')));
  await p.route(/googlesyndication|doubleclick|firestore\.googleapis\.com/, (r) => r.abort());
  await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); });
  await p.goto(adres, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof yrsEkranAc === 'function' && typeof save !== 'undefined', null, { timeout: 60000 });
  await p.waitForTimeout(800);
  const m0 = await p.evaluate(async () => { save.playerName = 'Deneme'; delete save.yaris; save.para = 0; save.elmas = 0; persistSave(); try { localStorage.setItem(VERSION_KEY, APP_VERSION); } catch (_) {}
    const btn = !!document.getElementById('menu-yaris'); yrsEkranAc(); await new Promise((r) => setTimeout(r, 400));
    return { btn, acik: document.getElementById('yrs-ekran').classList.contains('acik'), pist: document.querySelectorAll('#yrs-ekran .yrs-pist').length,
      kilitli: document.querySelectorAll('#yrs-ekran .yrs-pist.kilitli').length, basla: document.querySelectorAll('#yrs-ekran .yrs-basla').length, t: document.getElementById('yrs-ekran').innerText }; });
  sina('menüde 🏁 Yarış, 3 pist, yalnız ilki açık', () => { assert.ok(m0.btn); assert.ok(m0.acik); assert.equal(m0.pist, 3); assert.equal(m0.kilitli, 2); assert.equal(m0.basla, 1); assert.match(m0.t, /Orman Pisti/); });
  const gr = await p.evaluate(async () => { const ad = ['pist-orman2', 'pist-orman2-kucuk', 'sus-degirmen', 'sus-pervane', 'sus-ordek', 'sus-geyik', 'sus-balon', 'sus-seyirci', 'pist-kumsal2', 'pist-kumsal2-kucuk', 'pist-mezarlik2', 'pist-mezarlik2-kucuk', 'sus-yat', 'sus-yunus', 'sus-marti', 'sus-seyirci-plaj', 'sus-yelkenli', 'sus-yengec', 'sus-yarasa', 'sus-kedi', 'sus-kabak', 'sus-seyirci-gece', 'sus-kayik', 'sus-balon-kabak', 'araba-kirmizi', 'araba-mavi', 'araba-yesil', 'araba-sari', 'turbo', 'balcik', 'kupa', 'madalya-gumus', 'madalya-bronz', 'bayrak', 'hayalet-kova', 'jeton'];
    const eksik = []; for (const a of ad) { const im = new Image(); im.src = 'gorsel/yaris/' + a + '.webp'; try { await im.decode(); } catch (_) { eksik.push(a); } }
    const ses = []; for (const a of ['yrsMotor', 'yrsBip', 'yrsBasla', 'yrsTurbo', 'yrsBalcik', 'yrsJeton', 'yrsBitis', 'yrsKikir']) if (!(await fetch('sfx/oyun/' + a + '-1.m4a')).ok) ses.push(a);
    const j = await (await fetch('gorsel/yaris/pistler.json')).json();
    return { eksik, ses, pist: Object.keys(j).map((k) => j[k].yol.length) }; });
  sina(`36 yarış görseli, 8 ses ve pist yolları iner (${JSON.stringify(gr)})`, () => { assert.deepEqual(gr.eksik, []); assert.deepEqual(gr.ses, []); assert.ok(gr.pist.length >= 3); for (const n of gr.pist) assert.ok(n > 100); });
  // Yarış: oyuncu kendi kendine sürer (yalnız sınama), robotlar yarışır
  await p.evaluate(() => { yrs.otoSurus = true; yrsYarisBaslat(0); window.__iz = { hayalet: 0, balcik: 0, toz: 0, iz: 0, geri: [] }; window.__yoklama = setInterval(() => { const d = yrs.d; if (!d) return; const z = window.__iz;
    z.hayalet = Math.max(z.hayalet, d.hayaletler.length); z.balcik = Math.max(z.balcik, d.balciklar.length); z.toz = Math.max(z.toz, d.parcacik.length); z.iz = Math.max(z.iz, d.izler.length);
    if (d.geri > 0) z.geri.push(Math.ceil(d.geri)); }, 100); });
  await p.waitForTimeout(2500);
  const g0 = await p.evaluate(() => ({ geri: yrs.d.geri, v: yrs.d.arabalar.map((c) => Math.round(c.v)) }));
  // Sabit süre yerine ilerleme beklenir: yoğun makinede oyun saati (kare başına en çok 50 ms) gerçek saatten yavaş akar
  await p.waitForFunction(() => yrs.d.arabalar.every((c) => c.tur * yrs.d.yol.n + c.idx > yrs.d.yol.n + 10 && c.v > 100), null, { timeout: 25000 }).catch(() => {});
  const g1 = await p.evaluate(() => ({ n: yrs.d.yol.n, ilerleme: yrs.d.arabalar.map((c) => c.tur * yrs.d.yol.n + c.idx), v: yrs.d.arabalar.map((c) => Math.round(c.v)) }));
  sina(`3-2-1 sırasında arabalar durur, sonra hepsi ilerler (${JSON.stringify([g0, g1])})`, () => { assert.ok(g0.geri > 0); for (const v of g0.v) assert.equal(v, 0); for (const i of g1.ilerleme) assert.ok(i > g1.n + 10); for (const v of g1.v) assert.ok(v > 100); });
  // PST1: büyük dünya, kamera oyuncuyu izler, küçük harita; yoldan uzağa giden araba yola geri konur
  const k = await p.evaluate(() => { const d = yrs.d, c = d.arabalar[0], r = { w: d.yol.w, n: d.yol.n, harita: !!d.harita, gorunur: c.x > d.kam.x && c.x < d.kam.x + 1200 && c.y > d.kam.y && c.y < d.kam.y + 800, sus: d.pist.sus.length };
    const [x, y, a] = yrsNokta(d.yol, c.idx, yrsYarim(d.yol, c.idx) * 2.6); Object.assign(c, { x, y, a: a + Math.PI / 2, kayip: 0.89 }); yrsGuncelle(0.05); const [px, py] = yrsNokta(d.yol, c.idx); return { ...r, geri: Math.hypot(px - c.x, py - c.y), parla: c.parla }; });
  sina(`büyük pist, kamera, küçük harita, süsler, yola geri konma (${JSON.stringify(k)})`, () => { assert.ok(k.w > 1200 && k.n > 600); assert.ok(k.harita && k.gorunur); assert.ok(k.sus >= 8); assert.ok(k.geri < 20 && k.parla > 0); });
  // elle sürüş: ◀ basılıyken direksiyon sola
  const yon = await p.evaluate(async () => { yrs.otoSurus = false; const b = document.querySelector('.yrs-sol'); b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 300)); const sol = yrs.d.arabalar[0].dir; b.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }));
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' })); await new Promise((r) => setTimeout(r, 300)); const sag = yrs.d.arabalar[0].dir;
    window.dispatchEvent(new KeyboardEvent('keyup', { key: 'ArrowRight' })); yrs.otoSurus = true; return { sol, sag }; });
  sina(`◀ düğmesi ve → tuşu direksiyonu çevirir (${JSON.stringify(yon)})`, () => { assert.equal(yon.sol, -1); assert.equal(yon.sag, 1); });
  await p.waitForFunction(() => yrs.d && yrs.d.sonuc, null, { timeout: 120000 }).catch(() => {});
  const s = await p.evaluate(() => { clearInterval(window.__yoklama); const d = yrs.d; return { sonuc: d && d.sonuc, iz: window.__iz, para: save.para, elmas: save.elmas, kayit: JSON.parse(localStorage.getItem(SAVE_KEY) || '{}').yaris,
    kutu: !!document.querySelector('#yrs-sonuc.acik .yrs-sonuc-resim'), konfeti: d ? d.konfeti.length : 0, anim: (() => { const e = document.querySelector('.yrs-sonuc-resim'); return e ? getComputedStyle(e).animationName : null; })() }; });
  sina(`3 tur biter, sonuç ve ödül (${JSON.stringify(s.sonuc)}, para ${s.para}, elmas ${s.elmas})`, () => {
    assert.ok(s.sonuc); assert.ok(s.kutu); assert.ok(s.sonuc.sure > 15000 && s.sonuc.sure < 120000);
    const o = [1500, 700, 400, 150][s.sonuc.sira]; assert.equal(s.para, o + s.sonuc.jetonPara); assert.ok(s.kayit && s.kayit.en.orman2 === s.sonuc.sure);
    if (s.sonuc.sira === 0) { assert.equal(s.elmas, 10); assert.equal(s.kayit.acik, 2); assert.equal(s.kayit.kupa, 1); assert.ok(s.sonuc.yeniPist); }
  });
  sina(`hareket: geri sayım, şakacı hayalet, balçık, toz/duman, kayma izi, konfeti, ödül zıplaması (${JSON.stringify({ ...s.iz, geri: [...new Set(s.iz.geri)], konfeti: s.konfeti, anim: s.anim })})`, () => {
    assert.deepEqual([...new Set(s.iz.geri)], [3, 2, 1]); assert.ok(s.iz.hayalet >= 1); assert.ok(s.iz.balcik >= 1); assert.ok(s.iz.toz >= 5); assert.ok(s.konfeti > 10); assert.ok(s.anim && s.anim !== 'none');
  });
  const m1 = await p.evaluate(async () => { yrsSecimeDon(); await new Promise((r) => setTimeout(r, 200)); const r = { kilitli: document.querySelectorAll('#yrs-ekran .yrs-pist.kilitli').length, t: document.getElementById('yrs-ekran').innerText }; yrsEkranKapat(); return { ...r, kapali: !document.getElementById('yrs-ekran').classList.contains('acik'), d: yrs.d }; });
  sina(`pistlere dönüş, en iyi süre yazılı, ekran kapanır (${JSON.stringify(m1.kilitli)})`, () => { assert.ok(m1.kapali); assert.equal(m1.d, null); assert.match(m1.t, /\d:\d\d\.\d\d/); assert.equal(m1.kilitli, s.sonuc && s.sonuc.sira === 0 ? 1 : 2); });
} finally {
  await b.close(); sunucu.close();
}
sina('sayfa hatası yok', () => assert.deepEqual(hatalar, []));
for (const s of sonuclar) console.log(s);
const kotu = sonuclar.filter((s) => s.startsWith('✗'));
console.log(kotu.length ? `${kotu.length} başarısız` : 'hepsi geçti');
process.exit(kotu.length ? 1 : 0);
