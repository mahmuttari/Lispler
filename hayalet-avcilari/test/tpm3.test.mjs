// Hayalet Avcıları TPM3 (kullanıcı, 5 Aralık 2026: "tepme ile atış hızı arasında tezatlık olursa atış hızını azaltıp vuruş gücünü ve
// etki alanını genişlet"). Sınanan: tepme döngüsü silah gücüyle uzar ve görsel döngüyle aynı; yükseltmesiz oyunda hiçbir karakter × silah
// çelişmez (denge aynı); çelişkide aralık döngüye çekilir, saniyelik hasar korunur, vuruş alanı açılır (delen silahta değil); gerçek
// döngüde atış aralığı, mermi hasarı ve yandaki hayalete alan hasarı. Çalıştırma: node test/tpm3.test.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg', '.glb': 'model/gltf-binary', '.svg': 'image/svg+xml' };
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const sonuclar = [];
const sina = (ad, fn) => { try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); } };
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const hatalar = [];
try {
  const p = await b.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 1 });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(`http://127.0.0.1:${sunucu.address().port}/index.html`, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof tepmeAtisAyari === 'function' && window.UcAvci && window.UcAvci._test, null, { timeout: 40000 });

  // 1) döngü süreleri ve çelişkisiz durumlar
  const d = await p.evaluate(() => {
    const gunler = ['', ...Object.keys(GUNS)];
    const dongu = Object.fromEntries(gunler.map((g) => [g || 'karakter', tepmeDonguMs(g)]));
    const gorsel = Object.fromEntries(gunler.map((g) => [g || 'karakter', UcAvci._test.tepmeSure(g)]));
    // yükseltmesiz, güçsüz: her karakter × her silah atış aralığı (oyundaki formül)
    const cel = [];
    for (const [ck, c] of Object.entries(CHARACTERS)) for (const g of gunler) {
      const hiz = 1 + (GUNS[g] ? 1 / GUNS[g].delayMul - 1 : 0);
      const a = Math.max(60, c.baseFireDelay / hiz), r = tepmeAtisAyari(g, a);
      if (r.carpan !== 1 || r.aralik !== a) cel.push(`${ck}/${g || '-'} ${Math.round(a)}`);
    }
    // çelişki: atış hızı 10. kademe (150 ms) + Ponko gücü + baloncuk
    const hizB = 1 + (DENGE.gucAtis - 1) + (1 / GUNS.baloncuk.delayMul - 1);
    const a0 = Math.max(60, 150 / hizB);
    const ornek = { baloncuk: tepmeAtisAyari('baloncuk', a0), lazer: tepmeAtisAyari('lazer', 90), gokkusagi: tepmeAtisAyari('gokkusagi', 90), bazuka: tepmeAtisAyari('bazuka', 150 / (1 + 1 / 1.3 - 1)), karakter: tepmeAtisAyari('', 150), az: tepmeAtisAyari('', tepmeDonguMs('') * 0.9) };
    return { dongu, gorsel, cel, a0, ornek };
  });
  sina(`tepme döngüsü silah gücüyle uzar (${JSON.stringify(d.dongu)})`, () => {
    const t = d.dongu;
    assert.ok(t.baloncuk < t.karakter && t.karakter < t.pompali && t.pompali < t.bazuka, JSON.stringify(t));
    assert.ok(t.baloncuk >= 150 && t.bazuka <= 450);
  });
  sina('görsel tepme döngüsü (uc-avci) aynı süre: toparlanma = döngü, ani geri yatma kısa', () => {
    for (const [g, s] of Object.entries(d.gorsel)) {
      assert.equal(s.toplan, d.dongu[g], g);
      assert.ok(s.ani >= 40 && s.ani * 2 < s.toplan - s.ani, `${g} ${JSON.stringify(s)}`);
    }
  });
  // Yükseltmesiz oyunda tek çelişki: en hızlı karakter (Fanatik, 350 ms) + Yıldız Tüfeği (×0,65 → 228 ms < 264 ms döngü): kural
  // burada da işler (hasar ×1,16, çarpan 1,2'nin altında olduğu için alan yok); öteki 107 karakter × silah eşleşmesi aynen kalır.
  sina(`yükseltmesiz ve güçsüz oyunda yalnız Fanatik + Yıldız çelişir (${d.cel.join(', ') || 'hiçbiri'})`, () => assert.deepEqual(d.cel, ['fanatik/yildiz 228']));
  sina(`çelişkide atış yavaşlar, saniyelik hasar korunur, vuruş alanı genişler (baloncuk ${Math.round(d.a0)} ms → ${d.ornek.baloncuk.aralik} ms, ×${d.ornek.baloncuk.carpan.toFixed(2)}, alan ${d.ornek.baloncuk.alan})`, () => {
    for (const [k, a0] of [['baloncuk', d.a0], ['karakter', 150]]) {
      const r = d.ornek[k];
      assert.equal(r.aralik, d.dongu[k], k);
      assert.ok(Math.abs(r.carpan * a0 - r.aralik) < 1e-6, k + ' saniyelik hasar');
      assert.ok(r.alan > 22 && r.alan <= 72, k + ' alan ' + r.alan);
    }
    assert.ok(d.ornek.bazuka.carpan > 1 && d.ornek.bazuka.aralik === d.dongu.bazuka, 'bazuka');
  });
  sina('delen silahlar (lazer, gökkuşağı) alan almaz, hasarı artar; küçük çelişkide (×1,11) alan yok', () => {
    for (const k of ['lazer', 'gokkusagi']) { assert.equal(d.ornek[k].alan, 0, k); assert.ok(d.ornek[k].carpan > 1, k); }
    assert.equal(d.ornek.az.alan, 0); assert.ok(d.ornek.az.carpan > 1.1);
  });

  // 2) gerçek döngü: atış aralığı, mermi hasarı ve alan
  const o = await p.evaluate(() => {
    startGame(); game.paused = true;
    const P = game.player; P.invuln = 1e9;
    const sonuc = {};
    for (const [ad, gun, guc, gecikme] of [['yavas', '', false, 600], ['celiski', 'baloncuk', true, 150]]) {
      P.gun = gun; P.fireDelay = gecikme; P.power = guc ? { type: 'ponko', expires: performance.now() + 1e9 } : null;
      const h = { x: P.x + 90, y: P.y, r: 22, speed: 0, hp: 1e9, maxHp: 1e9, size: 40 };
      const h2 = { x: P.x + 90 + 34, y: P.y + 10, r: 22, speed: 0, hp: 1e9, maxHp: 1e9, size: 40 };
      let t = performance.now(); game.lastFire = 0;
      const atislar = [], mermiler = [];
      const asil = window.fireProjectile;
      window.fireProjectile = (hd) => { atislar.push(t); const n = game.projectiles.length; asil(hd); mermiler.push(...game.projectiles.slice(n).map((m) => ({ dmg: m.dmg, alan: m.alan }))); };
      game.ghosts = [h, h2]; game.projectiles = [];
      const hp20 = h2.hp;
      for (let i = 0; i < 120; i++) { t += 1000 / 60; h.x = P.x + 90; h.y = P.y; h2.x = P.x + 124; h2.y = P.y + 10; update(1 / 60, t); }
      window.fireProjectile = asil;
      const ara = atislar.slice(1).map((x, i) => x - atislar[i]);
      sonuc[ad] = { enKisa: Math.min(...ara), adet: atislar.length, dmg: mermiler[0] && mermiler[0].dmg, alan: mermiler[0] && mermiler[0].alan, taban: P.damage, ayar: P.tepAyar, h2hasar: hp20 - h2.hp, dongu: tepmeDonguMs(gun) };
      game.ghosts = []; game.projectiles = []; P.power = null;
    }
    return sonuc;
  });
  sina(`oyunda: yükseltmesiz atış değişmez (en kısa aralık ${Math.round(o.yavas.enKisa)} ms, hasar ${o.yavas.dmg}, alan ${o.yavas.alan})`, () => {
    assert.ok(o.yavas.enKisa >= 590, 'aralık'); assert.equal(o.yavas.dmg, o.yavas.taban); assert.equal(o.yavas.alan, 0);
  });
  sina(`oyunda çelişki: atışlar tepme döngüsünden sık değil (en kısa ${Math.round(o.celiski.enKisa)} ms ≥ ${o.celiski.dongu}), hasar ×${o.celiski.ayar && o.celiski.ayar.carpan.toFixed(2)}, alan ${o.celiski.alan}`, () => {
    assert.ok(o.celiski.enKisa >= o.celiski.dongu - 17, 'aralık ' + o.celiski.enKisa);
    assert.ok(Math.abs(o.celiski.dmg - o.celiski.taban * o.celiski.ayar.carpan) < 1e-6, 'hasar ' + o.celiski.dmg);
    assert.ok(o.celiski.alan > 22, 'alan');
  });
  sina(`oyunda alan hasarı: yandaki ikinci hayalet de hasar alır (${Math.round(o.celiski.h2hasar)})`, () => assert.ok(o.celiski.h2hasar > 0));
  sina('sayfa hatası yok', () => assert.deepEqual(hatalar, [], [...new Set(hatalar)].slice(0, 3).join(' | ')));
} finally {
  await b.close(); sunucu.close();
  for (const s of sonuclar) console.log(s);
  const k = sonuclar.filter((s) => s.startsWith('✗')).length;
  console.log(k ? `KALDI: ${k}` : `TAMAM: ${sonuclar.length} sınama`);
  if (k) process.exitCode = 1;
}
