// Hayalet Avcıları NSN1 (bec1 (a4) ara sıra düşmesinin kökü): nişan halkası bırakış ve iptal ANINDA gizlenir.
// Bulgu: halka yalnız oyun karesinde (nisanDomGuncelle) gizleniyordu; parmak kalkınca bir sonraki kare gelene kadar, kare
// gecikince de daha uzun süre ekranda asılı kalıyordu (bec1 a4: bırakıştan hemen sonra 'block'). Artık pointerup/keyup ve
// nisanIptal halkayı aynı olayda gizler. Ölçütler (hepsi tek değerlendirmede, araya oyun karesi girmeden):
// (a) sürüklerken halka görünür; merkeze geri getirip bırakınca aynı anda gizlenir, bomba atılmaz, stok harcanmaz;
// (b) nişanla bırakınca (atış) halka aynı anda gizlenir; (c) Esc iptali ve pointercancel halkayı aynı anda gizler;
// (d) klavye nişanı tuş bırakılınca aynı anda kapanır; (e) sayfa hatası yok.
// Çalıştırma: node test/nsn1.test.mjs   (Playwright + Chromium; ağ gerekmez)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4', '.glb': 'model/gltf-binary', '.ogg': 'audio/ogg' };
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const sonuclar = [];
function sina(ad, fn) { try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); } }

const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
const hatalar = [];
try {
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(() => {
    localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(`http://127.0.0.1:${sunucu.address().port}/index.html`, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof nisanBasla === 'function', null, { timeout: 30000 });
  await p.waitForTimeout(1000);
  const r = await p.evaluate(async () => {
    online.mode = null; startGame();
    for (let i = 0; i < 200 && !(game.running && !game._yukle); i++) await new Promise((res) => setTimeout(res, 50));
    game.ghosts = []; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9; game.player.invuln = 1e9; game.bot = null; game.bot2 = null;
    const st = ensureAmmoStock(game.player.charKey); st.bomba = 5;
    const halka = () => getComputedStyle(document.getElementById('nisan-halka')).display;
    const bomba = () => game.effects.filter((e) => e.type === 'bomba').length;
    const up = (id) => window.dispatchEvent(new PointerEvent('pointerup', { pointerId: id, bubbles: true }));
    const out = {};
    // (a) iptal: merkeze geri getir, bırak
    game.effects = [];
    nisanBasla('bomba', 200, 600, 'dokunma', 7); nisanHareket(250, 600, 7); nisanDomGuncelle();
    const sur = halka(); nisanHareket(204, 603, 7); up(7);
    out.a = { sur, sonra: halka(), bomba: bomba(), stok: st.bomba };
    // (b) atış: nişanla bırak
    game.effects = [];
    nisanBasla('bomba', 200, 600, 'dokunma', 8); nisanHareket(260, 600, 8); nisanDomGuncelle();
    const sur2 = halka(); up(8);
    out.b = { sur: sur2, sonra: halka(), bomba: bomba(), stok: st.bomba };
    // (c) Esc ve pointercancel
    game.effects = [];
    nisanBasla('bomba', 200, 600, 'dokunma', 9); nisanHareket(250, 600, 9); nisanDomGuncelle();
    const sur3 = halka(); window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    const esc = halka();
    nisanBasla('bomba', 200, 600, 'dokunma', 10); nisanHareket(250, 600, 10); nisanDomGuncelle();
    const sur4 = halka(); window.dispatchEvent(new PointerEvent('pointercancel', { pointerId: 10, bubbles: true }));
    out.c = { sur3, esc, sur4, iptal: halka(), bomba: bomba() };
    // (d) klavye: tuş bırakılınca nişan kapanır (klavye nişanı halka göstermez; _nisan boşalmalı)
    nisanBasla('bomba', 200, 600, 'klavye', 0);
    window.dispatchEvent(new KeyboardEvent('keyup', { key: '1', bubbles: true }));
    out.d = { nisanAktif: nisanAktifMi(), halka: halka() };
    endGame(false);
    return out;
  });
  sina(`(a) iptal: sürüklerken ${r.a.sur}, bırakınca aynı anda ${r.a.sonra}; bomba ${r.a.bomba}, stok ${r.a.stok}`, () => {
    assert.equal(r.a.sur, 'block'); assert.equal(r.a.sonra, 'none'); assert.equal(r.a.bomba, 0); assert.equal(r.a.stok, 5);
  });
  sina(`(b) atış: sürüklerken ${r.b.sur}, bırakınca aynı anda ${r.b.sonra}; bomba ${r.b.bomba}, stok ${r.b.stok}`, () => {
    assert.equal(r.b.sur, 'block'); assert.equal(r.b.sonra, 'none'); assert.equal(r.b.bomba, 1); assert.equal(r.b.stok, 4);
  });
  sina(`(c) Esc: ${r.c.sur3}→${r.c.esc}; pointercancel: ${r.c.sur4}→${r.c.iptal}; atılan yok (${r.c.bomba})`, () => {
    assert.equal(r.c.sur3, 'block'); assert.equal(r.c.esc, 'none'); assert.equal(r.c.sur4, 'block'); assert.equal(r.c.iptal, 'none'); assert.equal(r.c.bomba, 0);
  });
  sina(`(d) klavye nişanı tuş bırakılınca kapanır (aktif=${r.d.nisanAktif}, halka ${r.d.halka})`, () => { assert.ok(!r.d.nisanAktif); assert.equal(r.d.halka, 'none'); });
  sina('(e) sayfa hatası yok', () => { assert.deepEqual(hatalar, []); });
} catch (e) {
  sonuclar.push(`✗ akış yarıda kaldı: ${e.message.split('\n')[0]}`);
} finally {
  await b.close(); sunucu.close();
}
sonuclar.forEach((s) => console.log(s));
const kalan = sonuclar.filter((s) => s.startsWith('✗'));
assert.equal(kalan.length, 0, `${kalan.length} sınama başarısız`);
console.log(`TAMAM: ${sonuclar.length} sınama`);
