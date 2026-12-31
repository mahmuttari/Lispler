// KOY1: Köy kurma (tek oyuncu, tarayıcıda). Sınanan: menü düğmesi ve boş köy; parayla kurma ve 3 seviye; para yetmezse kurulmaz;
// demirci/çeşme/kule güçleri computeStats'a; değirmen bölüm parası ve fırın canı; günlük Topla (ev para, kuyu elmas,
// bahçe canavara meyve) günde bir kez; görseller ve sesler iner; JS hatası yok.
// Çalıştırma: node hayalet-avcilari/test/koy1.test.mjs   (PLAYWRIGHT_MODULE ile)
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
  await p.waitForFunction(() => typeof startGame === 'function' && typeof koyEkranAc === 'function' && typeof save !== 'undefined', null, { timeout: 60000 });
  await p.waitForTimeout(800);
  const m0 = await p.evaluate(() => { save.playerName = 'Deneme'; delete save.koy; save.para = 0; save.elmas = 0; persistSave(); try { localStorage.setItem(VERSION_KEY, APP_VERSION); } catch (_) {} koyEkranAc(); const el = document.getElementById('koy-ekran'); const r = { btn: !!document.getElementById('menu-koy'), bos: el.querySelectorAll('.koy-arsa:not(.dolu)').length, t: el.textContent, acik: el.classList.contains('acik') }; return r; });
  sina('menüde 🏡 Köyüm düğmesi, 8 boş arsa', () => { assert.ok(m0.btn); assert.ok(m0.acik); assert.equal(m0.bos, 8); assert.match(m0.t, /ilk yapını kur/); });
  const yetmez = await p.evaluate(() => { const r = koyKur(0); return { r, s: koySeviye('ev') }; });
  sina('para yetmezse kurulmaz', () => { assert.equal(yetmez.r, false); assert.equal(yetmez.s, 0); });
  const kur = await p.evaluate(() => { save.para = 500000; const once = computeStats(save.selectedChar); const r = [];
    for (let i = 0; i < 8; i++) { koyKur(i); }
    const para1 = save.para; for (let i = 0; i < 8; i++) { koyKur(i); koyKur(i); } const t = koyKur(0);
    const sonra = computeStats(save.selectedChar);
    return { y: { ...save.koy.y }, para1, para: save.para, t, once, sonra, dolu: document.querySelectorAll('#koy-ekran .koy-arsa.dolu').length, kayit: JSON.parse(localStorage.getItem(SAVE_KEY) || '{}').koy }; });
  sina('8 yapı kurulur, 3 seviyeye çıkar, fazlası olmaz, para düşer ve kaydedilir', () => {
    for (const v of Object.values(kur.y)) assert.equal(v, 3);
    assert.equal(kur.t, false); assert.equal(kur.dolu, 8);
    assert.equal(kur.para1, 500000 - (1500 + 2000 + 2500 + 3000 + 3500 + 2000 + 3000 + 4000));
    assert.ok(kur.kayit && kur.kayit.y.kule === 3);
  });
  sina(`demirci/çeşme/kule güçleri (${JSON.stringify(kur.once)} → ${JSON.stringify(kur.sonra)})`, () => {
    assert.ok(Math.abs(kur.sonra.damage / kur.once.damage - 1.15) < 1e-6);
    assert.ok(Math.abs(kur.sonra.speed / kur.once.speed - 1.12) < 1e-6);
    assert.ok(Math.abs(kur.sonra.range / kur.once.range - 1.18) < 1e-6);
  });
  // Günlük Topla
  const tp = await p.evaluate(() => { save.para = 0; save.elmas = 0; delete save.canavar; const b = koyBirikim(); const r1 = koyTopla(); const p1 = save.para, e1 = save.elmas; const r2 = koyTopla();
    save.koy.son = '2000-01-01'; save.canavar = { yum: 1, bolum: 3, cikti: 1, gor: 1, yem: { a: 0, r: 0, k: 0 } }; const r3 = koyTopla();
    return { b, r1, p1, e1, r2, p3: save.para, yem: save.canavar.yem.r, menu: document.getElementById('menu-koy').className }; });
  sina(`günlük Topla: ev+kuyu+bahçe, günde bir kez, bahçe canavara meyve (${JSON.stringify(tp)})`, () => {
    assert.equal(tp.r1, true); assert.equal(tp.p1, 2000 + 3 * 250); assert.equal(tp.e1, 25);
    assert.equal(tp.r2, false);
    assert.equal(tp.p3, tp.p1 + 2000); assert.equal(tp.yem, 3);
  });
  // Değirmen ve fırın: bölüm geçişi
  await p.evaluate(() => { koyEkranKapat(); startGame(); });
  await p.waitForFunction(() => game.running && game.player, null, { timeout: 30000 });
  const bl = await p.evaluate(() => { game.runPara = 0; game.player.hp = 1; const lv = game.level; nextLevel(); return { para: game.runPara, hp: game.player.hp, lv: game.level - lv }; });
  sina(`bölüm geçince değirmen parası ve fırın canı (${JSON.stringify(bl)})`, () => { assert.equal(bl.lv, 1); assert.ok(bl.para >= 160); assert.ok(bl.hp >= 2); });
  // Görseller ve sesler
  await p.evaluate(() => { game.running = false; koyEkranAc(); });
  await p.waitForFunction(() => { for (let i = 0; i <= KOY_RESIM_SON; i++) { const im = koy.resim[i]; if (!im || !im.complete || !im.naturalWidth) return false; } return true; }, null, { timeout: 90000 }).catch(() => {});
  const gr = await p.evaluate(() => { const eksik = []; for (let i = 0; i <= KOY_RESIM_SON; i++) { const im = koy.resim[i]; if (!im || !im.naturalWidth) eksik.push(i); } return eksik; });
  sina('37 köy görseli iner (yapılar, köylüler, hayvanlar, çayır)', () => assert.deepEqual(gr, []));
  const sesler = await p.evaluate(async () => { const r = []; for (const a of ['koyKur', 'koySeviye', 'koyTopla', 'koyYasasin']) r.push((await fetch('sfx/oyun/' + a + '-1.m4a')).ok); return r; });
  sina('4 köy sesi var', () => assert.deepEqual(sesler, [true, true, true, true]));
  const anim = await p.evaluate(() => { const q = (s) => { const e = document.querySelector(s); return e ? getComputedStyle(e).animationName : null; }; return { yapi: q('.koy-yapi'), duman: q('.koy-duman i') }; });
  sina(`köy hareketli (${JSON.stringify(anim)})`, () => { for (const v of Object.values(anim)) { assert.ok(v && v !== 'none'); } });
  // Köylüler yürür: konum değişir, yürürken resim karesi (duruş ↔ adım) değişir
  const yr = await p.evaluate(async () => { const el = () => [...document.querySelectorAll('#koy-ekran .koy-koylu')]; const k0 = el().map((d) => d.style.left + d.style.top);
    let adim = 0, dur = 0; for (let i = 0; i < 60; i++) { await new Promise((r) => setTimeout(r, 70)); for (const d of el()) { if (d.firstElementChild.classList.contains('adim')) adim++; else dur++; } }
    return { n: el().length, hayvan: document.querySelectorAll('#koy-ekran .koy-hayvan').length, degisen: el().filter((d, i) => d.style.left + d.style.top !== k0[i]).length, adim, dur }; });
  sina(`köylüler ve hayvanlar (koyun, keçi, inek) gezinir, adım karesi değişir (${JSON.stringify(yr)})`, () => { assert.ok(yr.n >= 5); assert.equal(yr.hayvan, 4); assert.ok(yr.degisen >= 1); assert.ok(yr.adim > 0 && yr.dur > 0); });
} finally {
  await b.close(); sunucu.close();
}
sina('sayfa hatası yok', () => assert.deepEqual(hatalar, []));
for (const s of sonuclar) console.log(s);
const kotu = sonuclar.filter((s) => s.startsWith('✗'));
console.log(kotu.length ? `${kotu.length} başarısız` : 'hepsi geçti');
process.exit(kotu.length ? 1 : 0);
