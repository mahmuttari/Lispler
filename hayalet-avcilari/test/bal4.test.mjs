// Hayalet Avcıları BAL4 (YEREL-TAM F5: "karakter altındayken hafif saydam") — çalışan oyunda denetim. Kod: www/balon.js
// balonAltindaKarakter + balonUstCiz (b.ortuA, BALON.ortuAlfa = 0,55). Eskiden yalnız kodda vardı, sınaması yoktu.
// Ölçütler: (a) karakter balonun altında değilken gövde tam opak (alfa 1); (b) oyuncu altına girince ~0,25 sn'de BALON.ortuAlfa'ya
// iner, ani sıçramaz (ilk 16 ms'lik karede 0,9'un üstünde) ve "hafif" kalır (0,4 ile 0,8 arası: balon açıkça görünür);
// (c) oyuncu çıkınca yine ~0,25 sn'de 1'e döner; (d) bot da altına girince saydamlaşır, ölü oyuncu saydamlaştırmaz;
// (e) ekranda: balonun altında duran oyuncunun pikselleri balonla örtülü bölgede görünür (saydam balon, oyuncu sezilir);
// (f) sayfa hatası yok.
// Çalıştırma: node test/bal4.test.mjs   (Playwright + Chromium; ağ gerekmez)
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
  const p = await b.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 1 });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(() => {
    localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(`http://127.0.0.1:${sunucu.address().port}/index.html`, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof balonUstCiz === 'function' && typeof gorsel === 'function' && !!gorsel('balon-govde'), null, { timeout: 30000 });

  const r = await p.evaluate(async () => {
    save.balon = true; save.balonSarj = 0;
    startGame();
    for (let i = 0; i < 400 && !(game.running && !game._yukle); i++) await new Promise((res) => setTimeout(res, 50));
    game.paused = false; game.bot = null; game.bot2 = null; game.pet = null; game.ghosts = []; game.spawnTimer = 1e9;
    const P = game.player; P.invuln = 1e9; P.hp = 99; P.maxHp = 99;
    const ok = balonKullan(); game.paused = true; // balon elle sürülür
    const B = balonDurum();
    B.alfa = 1; B.olcek = 1; B.irtifa = BALON.irtifa; B.sallan = 0;
    game.camera.x = B.x - game.W / 2; game.camera.y = B.y - B.irtifa - game.H / 2 + 60;
    // gövde resmi çizilirken etkin alfa
    const c = document.createElement('canvas'); c.width = game.W; c.height = game.H; const cx = c.getContext('2d');
    const di = cx.drawImage.bind(cx); let govdeA = null;
    cx.drawImage = (im, ...a) => { if (im === gorsel('balon-govde')) govdeA = cx.globalAlpha; return di(im, ...a); };
    const kare = (ms = 1000 / 60) => {
      B._ortuT = performance.now() - ms; govdeA = null;
      cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, c.width, c.height);
      cx.translate(-game.camera.x, -game.camera.y); balonUstCiz(cx);
      return govdeA;
    };
    const kareler = (sn) => { const o = []; for (let i = 0; i < Math.round(sn * 60); i++) o.push(kare()); return o; };
    const alt = () => { P.x = B.x; P.y = B.y - B.irtifa - 10; };
    const uzak = (o) => { o.x = B.x + 400; o.y = B.y + 300; };
    const out = { ok, ortuAlfa: BALON.ortuAlfa };
    uzak(P); B.ortuA = undefined; out.uzak = kareler(0.3).pop();
    alt(); const giris = kareler(0.4); out.girisIlk = giris[0]; out.girisSon = giris[giris.length - 1];
    out.girisKare = giris.findIndex((a) => Math.abs(a - BALON.ortuAlfa) < 1e-3);
    uzak(P); const cikis = kareler(0.4); out.cikisSon = cikis[cikis.length - 1];
    out.cikisKare = cikis.findIndex((a) => Math.abs(a - 1) < 1e-3);
    // bot altında
    game.bot = { x: B.x, y: B.y - B.irtifa - 10, r: 18, hp: 10, maxHp: 10 };
    out.bot = kareler(0.4).pop(); game.bot = null; kareler(0.4);
    // ölü oyuncu altında
    alt(); P.dead = true; out.olu = kareler(0.4).pop(); P.dead = false;
    uzak(P); kareler(0.4);
    // (e) ekranda: oyuncu (kırmızı işaret) balonun altında; balon çizilince işaret piksellerinin rengi seçilebilir mi
    const isaret = (alfaOrtu) => {
      cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, c.width, c.height);
      const sx = B.x - game.camera.x, sy = B.y - B.irtifa - 60 - game.camera.y;
      cx.fillStyle = '#ff0000'; cx.fillRect(sx - 6, sy - 6, 12, 12);
      cx.translate(-game.camera.x, -game.camera.y); B._ortuT = performance.now(); B.ortuA = alfaOrtu; balonUstCiz(cx);
      const d = cx.getImageData(sx - 3, sy - 3, 6, 6).data; let kr = 0;
      for (let i = 0; i < d.length; i += 4) kr += d[i] - (d[i + 1] + d[i + 2]) / 2;
      return Math.round(kr / (d.length / 4));
    };
    out.kirmiziOpak = isaret(1); out.kirmiziSaydam = isaret(BALON.ortuAlfa);
    return out;
  });
  sina(`balon çağrıldı (${r.ok})`, () => assert.equal(r.ok, true));
  sina(`(a) altında karakter yokken gövde alfası ${r.uzak}`, () => assert.ok(Math.abs(r.uzak - 1) < 1e-3));
  sina(`(b) oyuncu altına girince alfa ${r.girisIlk} → ${r.girisSon} (${r.girisKare + 1}. karede ${r.ortuAlfa}); ani sıçrama yok, hafif`, () => {
    assert.ok(r.girisIlk > 0.9, `ilk kare ${r.girisIlk}`);
    assert.ok(Math.abs(r.girisSon - r.ortuAlfa) < 1e-3);
    assert.ok(r.girisKare >= 10 && r.girisKare <= 20, `kare ${r.girisKare}`); // ~0,25 sn = 15 kare
    assert.ok(r.ortuAlfa >= 0.4 && r.ortuAlfa <= 0.8);
  });
  sina(`(c) oyuncu çıkınca alfa ${r.cikisSon}'e döner (${r.cikisKare + 1}. kare)`, () => {
    assert.ok(Math.abs(r.cikisSon - 1) < 1e-3); assert.ok(r.cikisKare >= 10 && r.cikisKare <= 20, `kare ${r.cikisKare}`);
  });
  sina(`(d) bot altında alfa ${r.bot}; ölü oyuncu altında ${r.olu}`, () => {
    assert.ok(Math.abs(r.bot - r.ortuAlfa) < 1e-3); assert.ok(Math.abs(r.olu - 1) < 1e-3);
  });
  sina(`(e) balonun ardındaki oyuncu saydamken seçilir (kırmızılık opak ${r.kirmiziOpak}, saydam ${r.kirmiziSaydam})`, () => {
    assert.ok(r.kirmiziSaydam >= r.kirmiziOpak + 40, `${r.kirmiziOpak} → ${r.kirmiziSaydam}`);
  });
  sina('(f) sayfa hatası yok', () => { assert.deepEqual(hatalar, []); });
} catch (e) {
  sonuclar.push(`✗ akış yarıda kaldı: ${e.message.split('\n')[0]}`);
} finally {
  await b.close(); sunucu.close();
}
sonuclar.forEach((s) => console.log(s));
const kalan = sonuclar.filter((s) => s.startsWith('✗'));
assert.equal(kalan.length, 0, `${kalan.length} sınama başarısız`);
console.log(`TAMAM: ${sonuclar.length} sınama`);
