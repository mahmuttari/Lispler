// Hayalet Avcıları TAK4: menü ve geçişlerdeki tekil donmalar (kullanıcı: "Oyun çok kasıntılı", "hala kasılıyor"; takılma kayıtlarında
// en ağır parçalar "menu" ve "durdu" ekranlarında). Yerel ölçüm aracı (araclar/takilma_olc.mjs, Chrome izi + profil) üç kök neden buldu:
//   1) Dünya Turu ekranı ilk açılışta 51 ülke küçük resmini eşzamanlı çizip toDataURL ile PNG'ye kodluyordu (masaüstünde ~556 ms).
//   2) "▶ Başla" (Dünya Turu) ve "🔁 Tekrar Oyna" bölümü eşzamanlı startGame ile kuruyordu (OYNA BAS2'den beri parçalı).
//   3) Resimler onload'da çözülmeden GORSEL'e giriyordu; ilk drawImage/createPattern çözmeyi o karede eşzamanlı yapıyordu.
// Ölçütler: (a) openDunyaTuru ilk açılış < 120 ms, küçük resimler boşta gelir (blob:), kartlar sonra <img> olur;
// (b) "Başla" düğmesi parçalı yükler: düğme tıklaması < 60 ms döner, yükleme sırasında en uzun görev < 120 ms, sonra oyun çalışır;
// (c) "Tekrar Oyna" düğmesi de parçalı; (d) GORSEL'e giren her resim önce decode() ile çözülmüş (ilk drawImage eşzamanlı çözmez);
// (e) küçük resim üretimi ülke resmi yükletmez (gorselSessiz); (f) sayfa hatası yok.
// Çalıştırma: node test/tak4.test.mjs   (Playwright + Chromium; ağ gerekmez; ~1 dk)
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
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;
const sonuclar = [];
function sina(ad, fn) {
  try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); }
}

const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--autoplay-policy=no-user-gesture-required'] });
const hatalar = [];
try {
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(() => {
    localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
    window.__uzun = [];
    try { new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__uzun.push([e.startTime, e.duration]); }).observe({ type: 'longtask', buffered: true }); } catch (_) {}
  });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGameParcali === 'function' && typeof openDunyaTuru === 'function', null, { timeout: 30000 });
  await p.waitForTimeout(2500);
  await p.mouse.click(5, 5); // ses bağlamı ilk dokunuşta açılır (gerçek kullanımda menüde zaten açıktır)
  await p.waitForTimeout(500);

  // (a) + (e) Dünya Turu ilk açılış
  const a = await p.evaluate(async () => {
    save.dunyaTuru = { acik: 7, damgalar: { TR: 1, UA: 1 }, bitti: 0 }; persistSave();
    const istek = []; const asil = window.gorselUlkeHazirla;
    window.gorselUlkeHazirla = function (kod) { istek.push(kod); return asil.apply(this, arguments); };
    const t = performance.now(); openDunyaTuru(); const ms = performance.now() - t;
    const yerTutucu = document.querySelectorAll('#tur-liste [data-kucuk]').length;
    for (let i = 0; i < 300 && document.querySelectorAll('#tur-liste [data-kucuk]').length; i++) await new Promise((r) => setTimeout(r, 50));
    window.gorselUlkeHazirla = asil;
    const resimler = [...document.querySelectorAll('#tur-liste img.tur-resim')].map((im) => im.src);
    return { ms, yerTutucu, kalan: document.querySelectorAll('#tur-liste [data-kucuk]').length, resim: resimler.length, blob: resimler.filter((s) => s.startsWith('blob:')).length,
      istek: [...new Set(istek)] };
  });
  sina(`(a) Dünya Turu ilk açılış ${a.ms.toFixed(1)} ms < 120; ${a.yerTutucu} yer tutucu boşta ${a.blob} küçük resme döndü`, () => {
    assert.ok(a.ms < 120, String(a.ms)); assert.ok(a.yerTutucu > 30, JSON.stringify(a)); assert.equal(a.kalan, 0, JSON.stringify(a)); assert.ok(a.blob >= a.yerTutucu, JSON.stringify(a));
  });
  sina(`(e) küçük resimler ülke resmi yükletmez (yalnız seçili ülke: ${a.istek.join(',')})`, () => { assert.ok(a.istek.length <= 1, JSON.stringify(a.istek)); });

  // (b) "▶ Başla" düğmesi
  const bas = await p.evaluate(() => { window.__uzun.length = 0; window.__t0 = performance.now(); const t = performance.now(); document.getElementById('tur-basla').click(); return { tik: performance.now() - t, yukle: !!game._yukle }; });
  await p.waitForFunction(() => game.running && !game._yukle, null, { timeout: 30000 });
  const basUzun = await p.evaluate(() => Math.max(0, ...window.__uzun.filter((u) => u[0] >= window.__t0).map((u) => u[1])));
  sina(`(b) "▶ Başla" parçalı yükler: tıklama ${bas.tik.toFixed(1)} ms, en uzun görev ${Math.round(basUzun)} ms, sonra Dünya Turu çalışır`, () => {
    assert.ok(bas.yukle, 'parçalı yükleme başlamadı'); assert.ok(bas.tik < 60, String(bas.tik)); assert.ok(basUzun < 120, String(basUzun));
  });
  const turAcik = await p.evaluate(() => !!game.dunyaTuru && game.running);
  sina('(b) Başla sonrası oyun Dünya Turu kipinde', () => { assert.ok(turAcik); });

  // (c) "🔁 Tekrar Oyna"
  await p.evaluate(() => { game.player.invuln = 0; endGame(false); });
  await p.waitForTimeout(800);
  const tek = await p.evaluate(() => { window.__uzun.length = 0; window.__t0 = performance.now(); const t = performance.now(); document.getElementById('btn-tekrar').click(); return { tik: performance.now() - t, yukle: !!game._yukle }; });
  await p.waitForFunction(() => game.running && !game._yukle, null, { timeout: 30000 });
  const tekUzun = await p.evaluate(() => Math.max(0, ...window.__uzun.filter((u) => u[0] >= window.__t0).map((u) => u[1])));
  sina(`(c) "🔁 Tekrar Oyna" parçalı: tıklama ${tek.tik.toFixed(1)} ms, en uzun görev ${Math.round(tekUzun)} ms`, () => {
    assert.ok(tek.yukle, 'parçalı yükleme başlamadı'); assert.ok(tek.tik < 60, String(tek.tik)); assert.ok(tekUzun < 120, String(tekUzun));
  });

  // (d) Çözülmüş resim: bir ülkenin resimleri yüklenince ilk çizimleri ucuz
  const d = await p.evaluate(async () => {
    const kod = 'JP';
    if (window.gorselUlkeBirak) gorselUlkeBirak(kod);
    // decode() çağrıları ve çözülme anı: GORSEL'e giriş çözülmeden önce olmamalı
    const P = HTMLImageElement.prototype, asil = P.decode, cozulen = new Set(), erken = [];
    P.decode = function () { const im = this; return asil.call(im).then((v) => { cozulen.add(im); return v; }); };
    gorselUlkeHazirla(kod);
    const anahtarlar = Object.keys(GORSEL_LISTESI).filter((k) => new RegExp(`^(?:pr-)?ulke-${kod}-|^yapi-${kod}-`).test(k));
    for (let i = 0; i < 300 && !anahtarlar.every((k) => GORSEL[k]); i++) {
      for (const k of anahtarlar) if (GORSEL[k] && !cozulen.has(GORSEL[k]) && !erken.includes(k)) erken.push(k);
      await new Promise((r) => setTimeout(r, 5));
    }
    P.decode = asil;
    const c = document.createElement('canvas'); c.width = c.height = 64; const cx = c.getContext('2d');
    const sureler = anahtarlar.filter((k) => GORSEL[k]).map((k) => { const im = GORSEL[k]; const t = performance.now(); cx.drawImage(im, 0, 0, 64, 64); cx.getImageData(0, 0, 1, 1); return [k, performance.now() - t]; });
    return { n: anahtarlar.length, yuklu: sureler.length, cozuldu: anahtarlar.filter((k) => cozulen.has(GORSEL[k])).length, erken, en: sureler.sort((x, y) => y[1] - x[1]).slice(0, 3) };
  });
  sina(`(d) ${d.yuklu}/${d.n} ülke resmi decode() ile çözüldükten sonra GORSEL'e girdi (${d.cozuldu} çözüldü, erken ${d.erken.length}); ilk çizim en çok ${d.en[0] ? d.en[0][1].toFixed(1) : '-'} ms`, () => {
    assert.ok(d.yuklu > 0 && d.yuklu === d.n, JSON.stringify(d)); assert.equal(d.cozuldu, d.n, JSON.stringify(d)); assert.equal(d.erken.length, 0, JSON.stringify(d));
  });

  // (g) TAK4 (2): ⏸ menüsü açıkken sahne her karede yeniden çizilmez (saniyede en çok 1; tuval boyu değişince hemen)
  const g = await p.evaluate(async () => {
    const asil = window.render; let n = 0;
    window.render = function () { n++; return asil.apply(this, arguments); };
    const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
    n = 0; await bekle(1000); const oynarken = n;
    pauseGame(); await bekle(300); n = 0; await bekle(2000); const durmus = n;
    const c = document.getElementById('game-canvas'); const w0 = c.width; c.width = w0 - 2; n = 0; await bekle(150); const boyda = n; c.width = w0;
    resumeGame(); await bekle(300); n = 0; await bekle(1000); const surunce = n;
    window.render = asil;
    return { oynarken, durmus, boyda, surunce, perde: document.getElementById('screen-pause').classList.contains('active') };
  });
  sina(`(g) ⏸ açıkken çizim ${g.durmus}/2 sn (oynarken ${g.oynarken}/sn, boy değişince ${g.boyda}, sürünce ${g.surunce}/sn)`, () => {
    assert.ok(g.oynarken > 20, JSON.stringify(g)); assert.ok(g.durmus <= 3, JSON.stringify(g)); assert.ok(g.boyda >= 1, JSON.stringify(g));
    assert.ok(g.surunce > 20, JSON.stringify(g)); assert.equal(g.perde, false, JSON.stringify(g));
  });

  sina('(f) sayfa hatası yok', () => { assert.deepEqual(hatalar, []); });
} catch (e) {
  sonuclar.push(`✗ akış yarıda kaldı: ${e.message.split('\n')[0]}`);
} finally {
  await b.close();
  sunucu.close();
}
sonuclar.forEach((s) => console.log(s));
const kalan = sonuclar.filter((s) => s.startsWith('✗'));
assert.equal(kalan.length, 0, `${kalan.length} sınama başarısız`);
console.log(`TAMAM: ${sonuclar.length} sınama`);
