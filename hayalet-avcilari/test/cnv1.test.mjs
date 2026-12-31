// CNV1: Canavar yetiştirme (tek oyuncu, tarayıcıda). Sınanan: menü düğmesi ve yumurtasız ekran; mağarada yumurta çıkar,
// üstünden geçince alınır; 3 bölüm sonra çatlar; ekranda çatlama; yem parayla verilir, 10 yemde genç, 30 yemde yetişkin,
// şekil en çok yenen yeme göre; yanına alınca pet yerine gelir; ateş canavarı ateş topu atıp vurur; kristal canavar düşman
// mermisini kırar; türler mağazada görünmez ama ağdan tanınır; görseller ve sesler iner; JS hatası yok.
// Çalıştırma: node hayalet-avcilari/test/cnv1.test.mjs   (PLAYWRIGHT_MODULE ile)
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
function sina(ad, fn) { try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); } }


const b = await chromium.launch({ headless: true });
const hatalar = [];
try {
  const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => hatalar.push(e.message + ' @ ' + String(e.stack || '').split('\n').slice(1, 3).join(' ')));
  await p.route(/googlesyndication|doubleclick|firestore\.googleapis\.com/, (r) => r.abort());
  await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); });
  await p.goto(adres, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof cnvKare === 'function' && typeof save !== 'undefined', null, { timeout: 60000 });
  await p.waitForTimeout(800);
  const m0 = await p.evaluate(() => { save.playerName = 'Deneme'; delete save.canavar; save.pet = ''; persistSave(); try { localStorage.setItem(VERSION_KEY, APP_VERSION); } catch (_) {} cnvEkranAc(); const t = document.getElementById('cnv-ekran').textContent; cnvEkranKapat(); return { btn: !!document.getElementById('menu-cnv'), t }; });
  sina('menüde 🥚 Canavarım düğmesi, yumurtasız ekran', () => { assert.ok(m0.btn); assert.match(m0.t, /yumurtan yok/); });

  await p.evaluate(() => startGame());
  await p.waitForFunction(() => game.running && game.player, null, { timeout: 30000 });
  await p.evaluate(() => { window.__koru = setInterval(() => { if (game.player) { game.player.invuln = 2; game.player.hp = game.player.maxHp || 3; } }, 50); });
  // Mağara: gerçek mağaraya girilir, ortadaki odada yumurta belirir
  const mg = await p.evaluate(async () => {
    try { game.level = 3; _mag = { anahtar: 'cnv-sinama', agiz: null }; magaraGir(); } catch (e) { return { hata: e.message }; }
    cnvKare(0.016, performance.now());
    return { ic: magaraIcinde(), y: cnv.yumurta && { x: Math.round(cnv.yumurta.x), y: Math.round(cnv.yumurta.y) }, duvar: cnv.yumurta ? collidesWalls(cnv.yumurta.x, cnv.yumurta.y, 20) : null };
  });
  sina(`mağarada yumurta belirir (${JSON.stringify(mg)})`, () => { assert.equal(mg.ic, true); assert.ok(mg.y); assert.equal(mg.duvar, false); });
  const al = await p.evaluate(() => { game.player.x = cnv.yumurta.x + 10; game.player.y = cnv.yumurta.y; cnvKare(0.016, performance.now()); return { k: { ...save.canavar }, y: cnv.yumurta }; });
  sina('üstünden geçince yumurta alınır ve kaydedilir', () => { assert.equal(al.k.yum, 1); assert.equal(al.k.cikti, 0); assert.equal(al.y, null); });
  await p.evaluate(() => { cnvKare(0.016, performance.now()); });
  const yok = await p.evaluate(() => cnv.yumurta);
  sina('yumurtası olana yenisi çıkmaz', () => assert.equal(yok, null));
  // 3 bölüm sonra çatlar
  const ct = await p.evaluate(() => { const r = []; for (let i = 0; i < 3; i++) { game.level++; cnvKare(0.016, performance.now()); r.push(save.canavar.bolum); } return { r, c: save.canavar.cikti, tur: cnvTur() }; });
  sina(`3 bölüm sonra çatlar (${ct.r.join(',')}) → yavru`, () => { assert.deepEqual(ct.r, [1, 2, 3]); assert.equal(ct.c, 1); assert.equal(ct.tur, 'cnvY'); });
  // Ekran: çatlama gösterisi, yem ve büyüme
  const ek = await p.evaluate(() => { game.running = false; cnvEkranAc(); const el = document.getElementById('cnv-ekran'); return { catla: el.querySelector('.cnv-sahne').classList.contains('catliyor'), yem: el.querySelectorAll('.cnv-yem').length, t: el.textContent }; });
  sina('ekranda çatlama gösterisi, 3 yem düğmesi', () => { assert.equal(ek.catla, true); assert.equal(ek.yem, 3); assert.match(ek.t, /Yavru/); });
  const bs = await p.evaluate(() => {
    save.para = 20000; const r = {};
    for (let i = 0; i < 9; i++) cnvBesle('a');
    r.dokuz = cnvTur();
    cnvBesle('a'); r.on = cnvTur(); r.buyu = document.querySelector('#cnv-ekran .cnv-sahne').classList.contains('buyuyor');
    for (let i = 0; i < 20; i++) cnvBesle('a');
    r.otuz = cnvTur(); r.para = save.para;
    save.para = 100; r.yetmez = cnvBesle('r'); r.para2 = save.para;
    return r;
  });
  sina(`yemle büyür: 9 yem ${bs.dokuz}, 10 yem ${bs.on}, 30 yem ${bs.otuz}; 30 yem 12.000 para`, () => {
    assert.equal(bs.dokuz, 'cnvY'); assert.equal(bs.on, 'cnvGa'); assert.equal(bs.buyu, true); assert.equal(bs.otuz, 'cnvTa');
    assert.equal(bs.para, 8000); assert.equal(bs.yetmez, false); assert.equal(bs.para2, 100);
  });
  const sk = await p.evaluate(() => { const y = save.canavar.yem; const o = { ...y }; y.a = 5; y.r = 26; y.k = 0; const r = cnvTur(); y.a = 5; y.r = 6; y.k = 20; const k = cnvTur(); Object.assign(y, o); return { r, k }; });
  sina('şekil en çok yenen yeme göre: rüzgâr, kristal', () => { assert.equal(sk.r, 'cnvTr'); assert.equal(sk.k, 'cnvTk'); });
  // Yanına al → oyunda pet yerine canavar; ateş topu atar
  await p.evaluate(() => { cnvYaninaAl(); cnvEkranKapat(); magaraOyunBasi && magaraOyunBasi(); startGame(); });
  await p.waitForFunction(() => game.running && game.player && game.pet, null, { timeout: 30000 });
  await p.waitForFunction(() => game.ghosts.length > 0, null, { timeout: 30000 });
  const at0 = await p.evaluate(() => { const g = game.ghosts[0]; game.ghosts = [g]; game.spawnTimer = 1e9; g.x = game.player.x + 120; g.y = game.player.y; g.hp = 60; g.maxHp = 60; g.frozenUntil = performance.now() + 60000; g.speed = 0; game.player.frozenUntil = performance.now() + 60000; return { tur: game.pet.tur, pet: save.pet }; });
  let gordu = 0;
  for (let i = 0; i < 25; i++) { await p.waitForTimeout(100); gordu = Math.max(gordu, await p.evaluate(() => cnv.ateslar.length)); }
  const at1 = await p.evaluate(() => ({ hp: game.ghosts[0] ? game.ghosts[0].hp : 0 }));
  sina(`yanındaki ateş canavarı (${at0.tur}) ateş topu atar, hayaleti vurur (can ${at1.hp}/60)`, () => { assert.equal(at0.pet, 'canavar'); assert.equal(at0.tur, 'cnvTa'); assert.ok(gordu >= 1); assert.ok(at1.hp < 60); });
  // Kristal canavar düşman mermisini kırar
  const kr = await p.evaluate(async () => {
    const y = save.canavar.yem; y.k = 40; game.ghosts = []; petKur(); cnv.kalkanAn = 0;
    const P = game.player; game.enemyProjectiles = game.enemyProjectiles || [];
    game.enemyProjectiles.push({ x: P.x + 60, y: P.y, vx: -50, vy: 0, r: 6, life: 5 });
    cnvKare(0.016, performance.now());
    return { tur: game.pet.tur, kalan: game.enemyProjectiles.length };
  });
  sina(`kristal canavar (${kr.tur}) düşman mermisini kırar`, () => { assert.equal(kr.tur, 'cnvTk'); assert.equal(kr.kalan, 0); });
  const ag = await p.evaluate(() => ({ var: !!PETLER.cnvTa && !!PETLER.cnvY, keys: Object.keys(PETLER) }));
  sina('canavar türleri mağaza listesinde yok ama ağdan tanınır', () => { assert.equal(ag.var, true); assert.ok(!ag.keys.some((k) => k.startsWith('cnv'))); });
  await p.waitForFunction(() => { for (let i = 1; i <= 12; i++) { const im = cnv.resim[i]; if (!im || !im.complete || !im.naturalWidth) return false; } return true; }, null, { timeout: 60000 }).catch(() => {});
  const res = await p.evaluate(() => { let n = 0; for (let i = 1; i <= 12; i++) { const im = cnv.resim[i]; if (im && im.naturalWidth) n++; } return n; });
  sina(`12 görsel iner (${res})`, () => assert.equal(res, 12));
  const sesler = ['cnvCatla', 'cnvYe', 'cnvBuyu', 'cnvKukre', 'cnvAtes'].filter((s) => !fs.existsSync(path.join(WWW, 'sfx', 'oyun', s + '-1.m4a')));
  sina('ses dosyaları var', () => assert.deepEqual(sesler, []));
  await p.evaluate(() => { try { render(); } catch (e) { if (game.running) throw e; } });
  sina('sayfada JS hatası yok', () => assert.deepEqual(hatalar, [], JSON.stringify(hatalar).slice(0, 400)));
} catch (e) {
  sonuclar.push('✗ akış: ' + e.message.split('\n')[0]);
  sonuclar.push('  hatalar: ' + hatalar.slice(0, 3).join(' | '));
} finally {
  await b.close(); sunucu.close();
}
console.log(sonuclar.join('\n'));
const kalan = sonuclar.filter((s) => s.startsWith('✗')).length;
console.log(kalan ? `${kalan} başarısız` : 'hepsi geçti');
process.exit(kalan ? 1 : 0);
