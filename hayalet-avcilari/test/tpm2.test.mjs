// Hayalet Avcıları TPM2: geri tepme (kullanıcı, 5 Aralık 2026: "silah geri tepmeleri komple karakteri geri çekerek yapılmış, öyle değil;
// ayaklar sabit, belden yukarısı geriye doğru eskrim yapar gibi ani geri hareket edip daha yavaşça öne doğru eski halini alarak").
// Sınanan: gövde (bel) geri yatar, baş biraz telafi eder, kalça ve bacaklar dönmez; yatma silah gücüyle büyür; yakın dövüş silahında
// yatma yok; zamanlama ani (tam yatma kısa) ve toparlanma daha uzun; pişmiş atış duruşunda ayak tabanları yerinde, üst gövde kayar;
// oyunda atış avcıyı yerinden oynatmaz. Çalıştırma: node test/tpm2.test.mjs   (CIKTI=klasör verilirse karşılaştırma resmi yazar)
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
  await p.waitForFunction(() => window.UcAvci && window.UcAvci.hazir && window.UcAvci._test && typeof startGame === 'function', null, { timeout: 40000 });
  await p.waitForFunction(() => ['kinkin', 'veryi', 'sercin', 'ponko'].every((k) => UcAvci._test.tepmeEklem(k, 0, '', 0)), null, { timeout: 60000 });

  const e = await p.evaluate(() => {
    const T = UcAvci._test, o = {};
    for (const [k, g] of [['kinkin', 'baloncuk'], ['kinkin', 'bazuka'], ['kinkin', ''], ['veryi', ''], ['veryi', 'lazer'], ['sercin', 'bazuka']]) o[k + '|' + g] = { tam: T.tepmeEklem(k, 0, g, 1), yari: T.tepmeEklem(k, 0, g, 0.45), sifir: T.tepmeEklem(k, 0, g, 0) };
    for (const k of ['ponko', 'sercin']) o['tekrar|' + k] = { bir: T.tepmeEklem(k, 0, '', 1), elli: T.tepmeEklem(k, 0, '', 1, 50) };
    return o;
  });
  const yat = (x) => -x.govde[0];
  sina('gövde geri yatar (bel), baş biraz telafi eder; kalça ve bacaklar dönmez, kalça kaymaz', () => {
    const a = e['kinkin|bazuka'];
    assert.ok(yat(a.tam) > 0.25, 'yatma ' + yat(a.tam));
    assert.ok(a.tam.bas[0] > 0 && a.tam.bas[0] < yat(a.tam), 'baş ' + a.tam.bas[0]);
    for (const j of ['bacakSag', 'bacakSol', 'kalca']) assert.deepEqual(a.tam[j].map((v) => Math.round(v * 1e6)), [0, 0, 0], j);
    assert.deepEqual(a.tam.kalcaPos, a.sifir.kalcaPos, 'kalça kaydı');
  });
  sina(`yatma silah gücüyle büyür (baloncuk ${yat(e['kinkin|baloncuk'].tam).toFixed(3)} < karakter ${yat(e['kinkin|'].tam).toFixed(3)} < bazuka ${yat(e['kinkin|bazuka'].tam).toFixed(3)} rad)`, () => {
    assert.ok(yat(e['kinkin|baloncuk'].tam) > 0.1);
    assert.ok(yat(e['kinkin|baloncuk'].tam) < yat(e['kinkin|'].tam) && yat(e['kinkin|'].tam) < yat(e['kinkin|bazuka'].tam));
    assert.ok(yat(e['kinkin|bazuka'].tam) < 0.4, 'aşırı yatma');
  });
  sina('toparlanma duruşunda yarı yatma, nişan duruşunda yatma yok', () => {
    const a = e['kinkin|bazuka'];
    assert.ok(Math.abs(yat(a.yari) - 0.45 * yat(a.tam)) < 1e-6); assert.ok(Math.abs(yat(a.sifir)) < 1e-9);
  });
  sina('kod klipsiz (Meshy) avcıda da gövde yatar, bacaklar dönmez', () => {
    const a = e['sercin|bazuka']; assert.ok(yat(a.tam) > 0.25); for (const j of ['bacakSag', 'bacakSol']) assert.deepEqual(a.tam[j].map((v) => Math.round(v * 1e6)), [0, 0, 0], j);
  });
  // NML1 uzak oyuncu (5 Aralık): baş kod iskeletinde her karede yeniden kurulmuyordu; tepme açısı her atışta birikip pişmiş atış duruşunun
  // ölçeğini ve namlu ucunu 15 px'e kadar kaydırıyordu. Eklemler kurulmadan 50 kez art arda uygulanan tepme, tek tepme kadar kalmalı.
  sina('tepme art arda uygulanınca birikmez (baş ve gövde, 50 kare)', () => {
    for (const k of ['ponko', 'sercin']) {
      const a = e['tekrar|' + k];
      assert.ok(Math.abs(a.elli.bas[0] - a.bir.bas[0]) < 1e-9, `${k} baş ${a.bir.bas[0]} → ${a.elli.bas[0]}`);
      assert.ok(Math.abs(a.elli.govde[0] - a.bir.govde[0]) < 1e-9, `${k} gövde ${a.bir.govde[0]} → ${a.elli.govde[0]}`);
    }
  });
  sina('Veryi çekiçle (yakın dövüş, yay çizen vuruş) gövdesi yatmaz; silah takınca yatar', () => {
    assert.ok(Math.abs(yat(e['veryi|'].tam)) < 1e-9); assert.ok(yat(e['veryi|lazer'].tam) > 0.1);
  });

  // Zamanlama: sahte saatle ciz() çağrılır; atış anında tepme 1 → kısa süre tam yatma, sonra yarı yatma daha uzun, en sonda nişan
  const z = await p.evaluate(() => {
    const asil = performance.now.bind(performance); let saat = asil();
    performance.now = () => saat;
    const cv = document.createElement('canvas'); cv.width = cv.height = 200; const ctx = cv.getContext('2d');
    const seri = [];
    try {
      const sure = UcAvci._test.tepmeSure;
      for (let t = 0; t <= 420; t += 10) {
        const rec = Math.max(0, 1 - (t / 1000) * 6); // game.js: atışta 1, dt·6 ile söner
        const o = { charKey: 'kinkin', costumeIdx: 0, x: 100, y: 100, size: 70, aci: 0.5, shootRecoil: rec, kimlik: 'tpm2-sina', nisan: true };
        UcAvci.ciz(ctx, o);
        seri.push([t, o.shootRecoil > 0.8 ? 'tam' : o.shootRecoil > 0.05 ? 'yari' : 'nisan']);
        saat += 10;
      }
      return { seri, sure };
    } finally { performance.now = asil; }
  });
  const ilk = (ad) => (z.seri.find((s) => s[1] === ad) || [null])[0];
  const son = (ad) => { const f = z.seri.filter((s) => s[1] === ad); return f.length ? f[f.length - 1][0] : null; };
  sina(`zamanlama: ani geri (tam yatma ${ilk('tam')}–${son('tam')} ms), yavaş toparlanma (yarı ${ilk('yari')}–${son('yari')} ms), sonra nişan`, () => {
    assert.equal(ilk('tam'), 0, 'atış anında tam yatma yok');
    const tamSure = son('tam') - ilk('tam'), yariSure = son('yari') - ilk('yari');
    assert.ok(tamSure >= 40 && tamSure <= 90, 'tam ' + tamSure);
    assert.ok(yariSure > tamSure * 2, 'toparlanma ani gerinin en az iki katı sürmeli: ' + yariSure);
    assert.ok(ilk('nisan') > son('yari'), 'nişana dönüş');
  });

  // Pişmiş atış duruşu: ayak tabanları yerinde, üst gövde (görüntünün tepesi) geriye kayar
  const g = await p.evaluate(() => {
    const T = UcAvci._test, yon = 4; // yandan bakış
    const ol = (k) => T.atisResim('kinkin', 0, 'bazuka', yon, k);
    const a = ol(0), b1 = ol(1); // atışın hazırlık karesi ve tepme karesi
    const tepe = (r) => new Promise((res) => { const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, c.width, c.height).data; for (let y = 0; y < c.height; y++) { let top = 0, say = 0; for (let xx = 0; xx < c.width; xx++) if (d[(y * c.width + xx) * 4 + 3] > 100) { top += xx; say++; } if (say > 3) return res({ y, x: top / say + r.ox }); } res(null); }; im.src = r.url; });
    return Promise.all([tepe(a), tepe(b1)]).then(([ta, tb]) => ({ a: { tabanSag: a.tabanSag, tabanSol: a.tabanSol, tepe: ta }, b: { tabanSag: b1.tabanSag, tabanSol: b1.tabanSol, tepe: tb }, urlA: a.url, urlB: b1.url }));
  });
  if (process.env.CIKTI) { for (const [ad, u] of [['tpm2-nisan.png', g.urlA], ['tpm2-tepme.png', g.urlB]]) fs.writeFileSync(path.join(process.env.CIKTI, ad), Buffer.from(u.split(',')[1], 'base64')); }
  sina(`pişmiş atış duruşu: ayak tabanları yerinde, baş geride (tepe x ${g.a.tepe && g.a.tepe.x.toFixed(1)} → ${g.b.tepe && g.b.tepe.x.toFixed(1)})`, () => {
    for (const t of ['tabanSag', 'tabanSol']) assert.ok(Math.hypot(g.a[t].x - g.b[t].x, g.a[t].y - g.b[t].y) < 6, t + ' kaydı ' + JSON.stringify([g.a[t], g.b[t]]));
    assert.ok(g.a.tepe && g.b.tepe && Math.abs(g.a.tepe.x - g.b.tepe.x) > 2, 'üst gövde kımıldamadı');
  });

  // Oyunda: atış avcıyı yerinden oynatmaz
  await p.evaluate(() => startGame({}));
  await p.waitForFunction(() => typeof game !== 'undefined' && game && game.player, null, { timeout: 20000 });
  const o = await p.evaluate(() => {
    game.paused = true; const P = game.player; let t = performance.now(); const x0 = P.x, y0 = P.y; const out = {};
    for (const gun of ['', 'pompali', 'bazuka']) {
      P.x = x0; P.y = y0; P.gun = gun; const h = { x: P.x + 150, y: P.y, r: 22, speed: 0, hp: 9999, maxHp: 9999, size: 40 }; game.ghosts = [h];
      fireProjectile(h); game.ghosts = []; game.projectiles = [];
      for (let i = 0; i < 40; i++) { t += 1000 / 60; update(1 / 60, t); }
      out[gun || 'karakter'] = Math.round(Math.hypot(P.x - x0, P.y - y0) * 10) / 10;
    }
    return out;
  });
  sina(`oyunda atış avcıyı itmez: ${JSON.stringify(o)}`, () => { for (const [k, v] of Object.entries(o)) assert.ok(v < 0.5, k + ' ' + v); });
  sina('sayfa hatası yok', () => assert.deepEqual(hatalar, [], [...new Set(hatalar)].slice(0, 3).join(' | ')));
} finally {
  await b.close(); sunucu.close();
  for (const s of sonuclar) console.log(s);
  const k = sonuclar.filter((s) => s.startsWith('✗')).length;
  console.log(k ? `KALDI: ${k}` : `TAMAM: ${sonuclar.length} sınama`);
  if (k) process.exitCode = 1;
}
