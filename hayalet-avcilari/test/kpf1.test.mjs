// KPF1 + UCK1 + YRL1 (28 Aralık 2026): köprü açılınca yama, bölüm geçişinde eski ızgara, dere uçları, köprü ağızları.
//   node test/kpf1.test.mjs [KOD...]   (varsayılan: seçili ülkeler; HEPSI=1 → 51 ülke)
import assert from 'node:assert/strict'; import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp' };
const s = http.createServer((q, r) => { const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname) || ''); const g = f.endsWith(path.sep) ? f + 'index.html' : f; if (/\.(webp|png|m4a|ogg|glb|woff2)$/.test(g) || !fs.existsSync(g) || fs.statSync(g).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': T[path.extname(g)] || 'application/octet-stream' }); fs.createReadStream(g).pipe(r); });
await new Promise((r) => s.listen(0, '127.0.0.1', r));
let gecti = 0, kaldi = 0; const sina = (ad, f) => { try { f(); gecti++; console.log('  ✓ ' + ad); } catch (e) { kaldi++; console.log('  ✗ ' + ad + ': ' + e.message); } };
const b = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), p = await b.newPage({ viewport: { width: 390, height: 700 } }), hata = [];
p.on('pageerror', (e) => hata.push(e.message));
await p.route(/gstatic|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); });
await p.goto(`http://127.0.0.1:${s.address().port}/index.html?sunucu=yerel`, { waitUntil: 'domcontentloaded' });
await p.waitForFunction(() => typeof startGame === 'function' && window.UlkeHarita && window.AgSunucu && typeof save !== 'undefined', null, { timeout: 90000 });
await p.evaluate(() => { AgSunucu.bagliMi = () => true; AgSunucu.gonder = () => true; AgSunucu._hosgeldin({ tickHz: 30 }); });
const kodlar = process.env.HEPSI ? await p.evaluate(() => Array.from({ length: 51 }, (_, i) => ulkeSirada(i + 1).kod)) : process.argv.length > 2 ? process.argv.slice(2) : ['UA', 'PL', 'DE', 'GB', 'BD'];
for (const kod of kodlar) {
  const r = await p.evaluate((kod) => {
    startGame({ tur: true, ulke: ulkeKodla(kod).sira }); const K = AgSunucu._k, Z = game._yolculukDuzen.zones;
    const tam = () => { K.haritaImzaZaman = -1e9; do AgSunucu.haritaDenetle(performance.now()); while (K.haritaIs); };
    K.izgara = null; K.haritaImza = ''; tam(); let tamKurulum = 0, gecilmez = [];
    const dolu = (x, y) => (K.izgara.veri[Math.floor(y / K.izgara.hucre) * K.izgara.sutun + Math.floor(x / K.izgara.hucre)] & 3) !== 0, kapali = Z.filter((z) => dolu((z.gate.x0 + z.gate.x1) / 2, z.gate.cy)).length;
    for (let i = 0; i < 6; i++) { yolculukKopruAc(i); K.haritaImzaZaman = -1e9; AgSunucu.haritaDenetle(performance.now()); if (K.haritaIs) { tamKurulum++; while (K.haritaIs) AgSunucu.haritaDenetle(performance.now()); } }
    for (const z of Z) for (let x = z.gate.x0 - 110; x <= z.gate.x1 + 110; x += 8) if (dolu(x, z.gate.cy)) { gecilmez.push(z.i); break; }
    const yama = K.haritaKimlik; K.haritaImza = K.haritaTemel = ''; tam();
    const x = document.createElement('canvas').getContext('2d'); for (const z of Z) { if (!z._gecitEgri) yolculukGecitEgri(z); } for (const z of Z) UlkeHarita.nehirUcu(x, z);
    return { kapali, tamKurulum, gecilmez, ayni: yama === K.haritaKimlik, acikUc: Z.flatMap((z) => (z._uhAcik || []).filter((q) => UlkeHarita.karada(...q)).map((q) => [z.i, ...q])) };
  }, kod);
  sina(`${kod}: köprü açılınca yalnız geçit çevresi yenilenir, sonuç baştan kurulanla aynı, altı geçit de boydan boya açık`, () => { assert.equal(r.kapali, 6); assert.equal(r.tamKurulum, 0); assert.ok(r.ayni); assert.deepEqual(r.gecilmez, []); });
  sina(`${kod}: karada boşta biten dere ucu yok`, () => assert.deepEqual(r.acikUc, []));
}
const g = await p.evaluate(() => {
  const K = AgSunucu._k; startGame({ tur: true, ulke: ulkeKodla('DE').sira }); K.izgara = null; K.haritaImza = ''; K.haritaImzaZaman = -1e9; do AgSunucu.haritaDenetle(performance.now()); while (K.haritaIs);
  const asil = AgSunucu.haritaDenetle; K.haritaImza = K.haritaTemel = 'x'; K.haritaImzaZaman = -1e9; asil(performance.now()); const suren = !!K.haritaIs;
  startGame({ tur: true, ulke: ulkeKodla('GB').sira }); const pl = game.player; let k = 0, t = performance.now(), enBolge = 0; AgSunucu.haritaDenetle = (s) => { if (k++ < 3) asil(s); };
  for (let i = 0; i < 840; i++) { t += 16.7; if (AgSunucu.yuru(pl, 0, -1, 230, 0, t) === -1) { const y = pl.y - 230 / 60; if (yolculukYuruyebilir(pl.x, y, 22)) pl.y = y; } enBolge = Math.max(enBolge, hangiBolge(pl.x, pl.y)); }
  AgSunucu.haritaDenetle = asil; return { suren, enBolge };
});
sina('yeni ülke açılırken eski ülkenin ızgarası kullanılmaz: kapılar kilitliyken 1. bölgede kalınır', () => { assert.ok(g.suren); assert.equal(g.enBolge, 1); });
const m = await p.evaluate(() => { const K = AgSunucu._k, W = game.worldW, eski = window.magaraBireyselIc; K.haritaW = W; K.haritaH = game.worldH; K.haritaSeviye = game.level || 0; game.worldW = 1234; const disarida = K.haritaUygun(); window.magaraBireyselIc = () => true; const icerde = K.haritaUygun(); window.magaraBireyselIc = eski; game.worldW = W; return { disarida, icerde }; });
sina('tek başına mağaradayken ağızdaki beden sunucuya bildirilmeyi sürdürür (MGR8)', () => assert.deepEqual(m, { disarida: false, icerde: true }));
sina('sayfa hatası yok', () => assert.deepEqual(hata, []));
await b.close(); s.close(); console.log(`${gecti} geçti, ${kaldi} kaldı`); process.exit(kaldi ? 1 : 0);
