// Hayalet Avcıları: GUC1 — çevrimiçi oyunda oyuncuların güçleri birbirine görünür.
// Etkin güç ağa `gc` bit alanıyla yazılır (bit 0 karakter gücü, bit 1 kasırga; ayrı yamayla), uzak oyuncu kaydında okunur,
// aura/patlama/kasırga uzak oyuncunun konumunda çizilir, güç açıkken görsel atış deseni yerel fire ile aynıdır.
// Çalıştırma: node test/guc1.test.mjs   (Playwright + Chromium; ağ, Firebase ve emülatör gerekmez)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg' };
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;

const sonuclar = [];
async function sina(ad, fn) {
  try { await fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); }
}

const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
const hatalar = [];
try {
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof gorsel === 'function' && !!gorsel('ui-can-cubugu'), null, { timeout: 20000 });

  // Kurulum: istemci gibi, ağ yok; rtdb.patch yazımları kaydeder (gc yaması için sonuç __gcSonuc ile ayarlanır);
  // aura ve patlama çağrıları sayılır (yalnız uzak oyuncular)
  await p.evaluate(() => {
    save.playerName = 'Deniz'; persistSave();
    online.mode = 'client'; online.uid = 'ben'; online.roomId = 'ABC234';
    startGame(); game.player.invuln = 1e9; game.ghosts = []; game.spawnTimer = -1e9;
    window.__yamalar = []; window.__gcSonuc = true;
    rtdb.patch = async (yol, govde) => { window.__yamalar.push({ yol, govde }); return ('gc' in govde) ? window.__gcSonuc : govde; };
    window.__aura = []; window.__patlama = [];
    const aura = window.aeGucAuraCiz, patlama = window.aeGucPatlama;
    window.aeGucAuraCiz = function (ctx, player, power, now) {
      if (player !== game.player) window.__aura.push({ x: player.x, y: player.y, tur: power.type });
      return aura.apply(this, arguments);
    };
    window.aeGucPatlama = function (charKey, player) { window.__patlama.push({ charKey, x: player.x, y: player.y }); return patlama.apply(this, arguments); };
    // Sınama başı sıfırlama: son gönderilen değerler, kayıtlı yamalar, sayaçlar
    window.__sifirla = () => { _sonGc = -1; _gcBeklet = 0; _sonOyuncuKaydi = {}; _sonEk = {}; _ekBeklet = 0; window.__yamalar = []; window.__gcSonuc = true; window.__aura = []; window.__patlama = []; };
  });
  // Uzak oyuncuları biriktiren yardımcı: uzakOyunculariGuncelle her çağrıda listeyi baştan kurduğu için ham kayıtlar tutulur
  await p.evaluate(() => {
    window.__ham = {};
    window.__ver = (uid, ek, dx = 90, dy = -20) => {
      const { x, y } = game.player;
      window.__ham[uid] = Object.assign({ name: uid, charKey: 'beti', x: x + dx, y: y + dy, hp: 3, maxHp: 3 }, ek);
      uzakOyunculariGuncelle(window.__ham);
      const rp = online.remotePlayers[uid];
      rp.x0 = rp.x1 = rp.x; rp.y0 = rp.y1 = rp.y;
      return { x: rp.x, y: rp.y };
    };
    window.__kaldir = (uid) => { delete window.__ham[uid]; uzakOyunculariGuncelle(window.__ham); };
  });

  // (a) gc:1 → aura uzak oyuncunun konumunda ve güç türü "beti"; patlama tek kez (gc:1 tekrar gelse de)
  await sina('(a) gc:1 → aura uzak oyuncunun konumunda, tür beti; patlama bir kez', async () => {
    await p.evaluate(() => window.__sifirla());
    const k = await p.evaluate(() => { const k = window.__ver('u2', { gc: 1 }); for (let i = 0; i < 4; i++) window.__ver('u2', { gc: 1 }); return k; });
    await p.waitForTimeout(300);
    const s = await p.evaluate(() => ({ aura: window.__aura.slice(), patlama: window.__patlama.slice() }));
    assert.ok(s.aura.length > 0, 'aura çizilmedi');
    assert.ok(s.aura.every((a) => a.tur === 'beti' && Math.abs(a.x - k.x) < 1 && Math.abs(a.y - k.y) < 1), JSON.stringify(s.aura[0]));
    assert.equal(s.patlama.length, 1, `patlama ${s.patlama.length} kez`);
    assert.equal(s.patlama[0].charKey, 'beti');
  });

  // (b) gc:0 → en geç 0,5 sn sonra aura yok; gc alanı hiç olmayan (eski sürüm) kayıtta hata ve aura yok
  await sina('(b) gc:0 → aura kapanır; gc alanı olmayan kayıtta aura yok', async () => {
    await p.evaluate(() => window.__ver('u2', { gc: 0 }));
    await p.waitForTimeout(500);
    await p.evaluate(() => { window.__aura = []; });
    await p.waitForTimeout(300);
    assert.equal(await p.evaluate(() => window.__aura.length), 0, 'gc:0 sonrası aura sürüyor');
    await p.evaluate(() => { window.__kaldir('u2'); window.__ver('u3', {}); });
    await p.waitForTimeout(300);
    assert.equal(await p.evaluate(() => window.__aura.length), 0, 'eski sürüm kaydında aura çizildi');
  });

  // (c) ölü ya da çalıda gizli oyuncuda aura yok; güç süresi + 1 sn dolunca gc hâlâ 1 olsa da aura biter
  await sina('(c) ölü / gizli oyuncuda aura yok; süre üst sınırı dolunca aura biter', async () => {
    await p.evaluate(() => { window.__kaldir('u3'); window.__aura = []; window.__ver('u5', { gc: 1, dead: 1 }, -90, 0); window.__ver('u6', { gc: 1, gz: 1 }, 0, 90); });
    await p.waitForTimeout(300);
    assert.equal(await p.evaluate(() => window.__aura.length), 0, 'ölü ya da gizli oyuncuda aura çizildi');
    await p.evaluate(() => { window.__kaldir('u5'); window.__kaldir('u6'); window.__ver('u4', { gc: 1 }); });
    await p.waitForTimeout(300);
    assert.ok(await p.evaluate(() => window.__aura.length) > 0, 'u4 için aura çizilmiyor');
    await p.evaluate(() => { online.remotePlayers.u4.guc.expires = performance.now() - 1; window.__aura = []; });
    await p.waitForTimeout(250);
    assert.equal(await p.evaluate(() => window.__aura.length), 0, 'süresi dolan aura sürüyor');
    await p.evaluate(() => window.__kaldir('u4'));
  });

  // (d) yerel güç açılınca yalnız { gc: 1 } yaması; konum ve pet yamaları gc içermez; güç bitince { gc: 0 }
  await sina('(d) yerel güç → ayrı { gc } yaması; x/y ve pet yamaları gc içermez', async () => {
    await p.evaluate(() => { window.__sifirla(); game.paused = true; game.player.power = null; game.player.kasirgaUntil = 0; game.pet = { tur: 'kedi', x: 100, y: 100 }; });
    await p.evaluate(async () => { await kaydimiGonder(); }); // gc:0 ve ilk tam yazım
    await p.evaluate(() => { window.__yamalar = []; activatePower('beti'); game.player.x += 15; });
    await p.evaluate(async () => { await kaydimiGonder(); });
    await p.waitForTimeout(50);
    let y = await p.evaluate(() => window.__yamalar.map((a) => a.govde));
    assert.ok(y.some((g) => Object.keys(g).length === 1 && g.gc === 1), `{gc:1} yaması yok: ${JSON.stringify(y)}`);
    const xy = y.find((g) => 'x' in g), pet = y.find((g) => 'px' in g || 'pet' in g);
    assert.ok(xy && !('gc' in xy), `x/y yaması gc içeriyor ya da yok: ${JSON.stringify(xy)}`);
    if (pet) assert.ok(!('gc' in pet), 'pet yaması gc içeriyor');
    await p.evaluate(() => { window.__yamalar = []; game.player.power = null; });
    await p.evaluate(async () => { await kaydimiGonder(); });
    await p.waitForTimeout(50);
    y = await p.evaluate(() => window.__yamalar.map((a) => a.govde));
    assert.ok(y.some((g) => Object.keys(g).length === 1 && g.gc === 0), `{gc:0} yaması yok: ${JSON.stringify(y)}`);
    await p.evaluate(() => { window.__yamalar = []; game.player.kasirgaUntil = performance.now() + 5000; });
    await p.evaluate(async () => { await kaydimiGonder(); });
    y = await p.evaluate(() => window.__yamalar.map((a) => a.govde));
    assert.ok(y.some((g) => g.gc === 2), `{gc:2} yok: ${JSON.stringify(y)}`);
    await p.evaluate(() => { window.__yamalar = []; activatePower('beti'); });
    await p.evaluate(async () => { await kaydimiGonder(); });
    y = await p.evaluate(() => window.__yamalar.map((a) => a.govde));
    assert.ok(y.some((g) => g.gc === 3), `{gc:3} yok: ${JSON.stringify(y)}`);
    // Ölüyken 0
    await p.evaluate(() => { window.__yamalar = []; game.player.dead = true; });
    await p.evaluate(async () => { await kaydimiGonder(); });
    y = await p.evaluate(() => window.__yamalar.map((a) => a.govde));
    assert.ok(y.some((g) => g.gc === 0), `ölüyken {gc:0} yok: ${JSON.stringify(y)}`);
    await p.evaluate(() => { game.player.dead = false; game.player.power = null; game.player.kasirgaUntil = 0; game.pet = null; });
  });

  // (e) gc yaması reddedilince konum ve pet yazımı sürer; 30 sn dolmadan gc yeniden denenmez
  await sina('(e) gc reddedilince x/y yazımı sürer; 30 sn dolmadan gc yeniden denenmez', async () => {
    await p.evaluate(() => { window.__sifirla(); window.__gcSonuc = false; game.player.power = null; activatePower('beti'); });
    await p.evaluate(async () => { await kaydimiGonder(); });
    await p.waitForTimeout(50);
    const gcSay = () => p.evaluate(() => window.__yamalar.filter((a) => 'gc' in a.govde).length);
    assert.equal(await gcSay(), 1, 'gc ilk kez denenmedi');
    await p.evaluate(() => { window.__yamalar = []; game.player.x += 40; });
    await p.evaluate(async () => { await kaydimiGonder(); });
    await p.waitForTimeout(50);
    const y = await p.evaluate(() => window.__yamalar.map((a) => a.govde));
    assert.ok(y.some((g) => 'x' in g && !('gc' in g)), `x yaması yazılmadı: ${JSON.stringify(y)}`);
    assert.equal(await gcSay(), 0, 'gc 30 sn dolmadan yeniden denendi');
    await p.evaluate(() => { game.player.power = null; window.__gcSonuc = true; _gcBeklet = 0; _sonGc = -1; });
  });

  // (f) atış deseni: kornet ve gc:1 iken 3 görsel mermi, gc:0 iken 1
  await sina('(f) uzak kornet: gc:1 → 3 görsel mermi, gc:0 → 1', async () => {
    await p.evaluate(() => { window.__sifirla(); game.paused = true; window.__ham = {}; });
    await p.evaluate(() => {
      const k = window.__ver('u2', { charKey: 'kornet', gc: 1 }, 80, 0);
      game.ghosts = [{ x: k.x + 100, y: k.y, hp: 99, maxHp: 99, size: 40 }];
      game.projectiles = [];
      online.remotePlayers.u2.sonAtis = 0;
      uzaktakiAtislar(0.016, performance.now());
    });
    assert.equal(await p.evaluate(() => game.projectiles.filter((m) => m.gorsel).length), 3, 'gc:1 iken 3 mermi değil');
    await p.evaluate(() => {
      window.__ver('u2', { charKey: 'kornet', gc: 0 }, 80, 0);
      game.projectiles = [];
      online.remotePlayers.u2.sonAtis = 0;
      uzaktakiAtislar(0.016, performance.now());
    });
    assert.equal(await p.evaluate(() => game.projectiles.filter((m) => m.gorsel).length), 1, 'gc:0 iken 1 mermi değil');
    // Öbür güçler: beti 5'li, silsen 8 yön, gücü olmayan karakterde (kinkin) gc:1 de tek mermi
    for (const [kk, say] of [['beti', 5], ['silsen', 8], ['kinkin', 1]]) {
      const n = await p.evaluate((kk) => {
        window.__ver('u2', { charKey: kk, gc: 1 }, 80, 0);
        game.projectiles = [];
        online.remotePlayers.u2.sonAtis = 0;
        uzaktakiAtislar(0.016, performance.now());
        return game.projectiles.filter((m) => m.gorsel).length;
      }, kk);
      assert.equal(n, say, `${kk}: ${n} mermi`);
    }
    // Ponko: atış aralığı ÷ DENGE.gucAtis (yereldeki gibi; en az 60 ms; SLH4): güçlü aralığın 1,1 katı sonra güç açıkken atar, kapalıyken atmaz
    const ponko = await p.evaluate(() => {
      const c = CHARACTERS.ponko;
      const sonuc = {};
      for (const gc of [1, 0]) {
        window.__ver('u2', { charKey: 'ponko', gc }, 80, 0);
        game.projectiles = [];
        const t0 = performance.now();
        online.remotePlayers.u2.sonAtis = t0 - Math.max(70, c.baseFireDelay / DENGE.gucAtis * 1.1);
        uzaktakiAtislar(0.016, t0);
        sonuc[gc] = game.projectiles.filter((m) => m.gorsel).length;
      }
      return { ...sonuc, gecikme: c.baseFireDelay };
    });
    assert.equal(ponko[1], 1, `ponko güç açıkken sık atmıyor: ${JSON.stringify(ponko)}`);
    assert.equal(ponko[0], 0, `ponko güçsüzken sık atıyor: ${JSON.stringify(ponko)}`);
  });

  // (g) sayfa hatası yok
  await sina('(g) sayfa hatası yok', async () => { assert.deepEqual(hatalar, []); });
  await p.evaluate(() => { online.mode = null; online.uid = null; online.roomId = null; online.remotePlayers = {}; endGame(false); });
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
