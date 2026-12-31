// Hayalet Avcıları: BAR1 — yolculuk çubuğu: kilitli geçit açıkça kilitli görünür (kararmış simge + kilit rozeti, açılınca kalkar),
// çevrimiçinde her oyuncunun yeri çubukta avatarla gösterilir (kendi: altın çerçeve; ölü: yarı saydam; ayrılınca kalkar).
// Çalıştırma: node test/bar1.test.mjs   (Playwright + Chromium; ağ, Firebase ve emülatör gerekmez)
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

const OUT = process.env.BAR_OUT || '';
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
const hatalar = [];
try {
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3 });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof gorsel === 'function' && !!gorsel('ui-can-cubugu') && !!gorsel('kilit') && !!gorsel('meshy-beti'), null, { timeout: 20000 });

  const durum = () => p.evaluate(() => {
    const h = document.getElementById('yolculuk-hud');
    const kapilar = [...h.querySelectorAll('.yc-kapi')].map((e) => ({ kilitli: e.classList.contains('yc-kilitli'), rozet: !!document.querySelector(`.yc-kilit[data-g="${[...h.querySelectorAll('.yc-kapi')].indexOf(e)}"]`), sonraki: !!(document.querySelector(`.yc-kilit.yc-sonraki[data-g="${[...h.querySelectorAll('.yc-kapi')].indexOf(e)}"]`)), acildi: e.classList.contains('yc-acildi') }));
    const cub = document.getElementById('yc-cubuk').getBoundingClientRect();
    const isaret = [...h.querySelectorAll('#yc-nokta, .yc-oyuncu')].map((e) => {
      const r = e.getBoundingClientRect();
      return { uid: e.dataset.uid || 'ben', sol: parseFloat(e.style.left), olu: e.classList.contains('yc-olu'), op: +getComputedStyle(e).opacity, ic: r.left >= cub.left - 2 && r.right <= cub.right + 2, w: r.width };
    });
    return { kapilar, isaret, taşma: document.documentElement.scrollWidth > innerWidth, hudSag: h.getBoundingClientRect().right, hudSol: h.getBoundingClientRect().left };
  });

  // Tek kişilik: 2 kilitli + 1 açık geçit
  await p.evaluate(() => {
    online.mode = null; save.playerName = 'Deniz'; persistSave();
    startGame(); game.paused = true; game.ghosts = []; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9;
    game.kopruAcik = new Array(game._yolculukDuzen.zones.length).fill(false);
    game.kopruAcik[0] = true;
    game.player.x = game._yolculukDuzen.zones[0].gate.x1 + 60;
    updateHUD();
  });
  await sina('BAR1 (a) kilitli geçitte rozet ve kilitli sınıfı var, açıkta rozet yok', async () => {
    const d = await durum();
    assert.equal(d.kapilar[0].rozet, false); assert.equal(d.kapilar[0].kilitli, false);
    for (let i = 1; i < d.kapilar.length; i++) { assert.equal(d.kapilar[i].rozet, true, `geçit ${i} rozetsiz`); assert.equal(d.kapilar[i].kilitli, true); }
    assert.equal(d.kapilar.filter((k) => k.sonraki).length, 1, 'tek sıradaki kilit vurgulu olmalı');
    assert.equal(d.kapilar[1].sonraki, true);
  });
  await sina('BAR1 (b) kilitli simge gerçekten kararmış (filtre), rozet resimli', async () => {
    const r = await p.evaluate(() => {
      const k = document.querySelectorAll('.yc-kapi');
      return { f1: getComputedStyle(k[1]).filter, f0: getComputedStyle(k[0]).filter, bg: getComputedStyle(document.querySelector('.yc-kilit[data-g="1"]')).backgroundImage, h: document.querySelector('.yc-kilit[data-g="1"]').getBoundingClientRect().height };
    });
    assert.match(r.f1, /grayscale/); assert.ok(!/grayscale/.test(r.f0)); assert.match(r.bg, /kilit\.webp/); assert.ok(r.h >= 12, `rozet ${r.h}px`);
  });
  await sina('BAR1 (c) tek kişilikte kendi avatarın tek işaret, altın çerçeve, çubuk içinde', async () => {
    const d = await durum();
    assert.equal(d.isaret.length, 1); assert.equal(d.isaret[0].uid, 'ben'); assert.ok(d.isaret[0].ic);
    const c = await p.evaluate(() => getComputedStyle(document.getElementById('yc-nokta')).borderTopColor);
    assert.equal(c, 'rgb(251, 191, 36)');
  });
  await sina('BAR1 (d) geçit açılınca rozet kalkar, köprü simgesi gelir, açıldı animasyonu başlar', async () => {
    await p.evaluate(() => { game.kopruAcik[1] = true; updateHUD(); });
    const d = await durum();
    assert.equal(d.kapilar[1].rozet, false); assert.equal(d.kapilar[1].kilitli, false); assert.equal(d.kapilar[1].acildi, true);
    assert.equal(d.kapilar[2].sonraki, true, 'vurgu sıradaki kilide geçmeli');
    const bg = await p.evaluate(() => document.querySelectorAll('.yc-kapi')[1].style.backgroundImage);
    assert.match(bg, /yol-cubuk-kopru/);
  });
  if (OUT) { await p.evaluate(() => { game.kopruAcik[1] = false; game.player.x = game.worldW * 0.03; updateHUD(); }); await p.waitForTimeout(1000); await p.evaluate(() => { document.getElementById("yolculuk-hud").style.display = 'flex'; }); await p.locator('#yolculuk-hud').screenshot({ path: OUT + '/bar-yakin-tek.png' }); await p.screenshot({ path: OUT + '/bar-1.png' }); await p.evaluate(() => { game.kopruAcik[1] = true; updateHUD(); }); }

  // Sahte çevrimiçi: 3 uzak oyuncu + ben
  await p.evaluate(() => {
    online.mode = 'client'; online.uid = 'ben'; online.roomId = 'ABC234'; online.cachedRoom = { yj: 2 };
    if (game.running) endGame(false);
    startGame(); game.paused = true; game.ghosts = []; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9;
    game.kopruAcik = new Array(game._yolculukDuzen.zones.length).fill(false); game.kopruAcik[0] = true;
    const W = game.worldW; window.__W = W;
    game.player.x = W * 0.30;
    window.__ham = {};
    window.__ver = (uid, ek) => { window.__ham[uid] = Object.assign({ name: uid, charKey: 'beti', x: 0, y: 0, hp: 3, maxHp: 3 }, ek); uzakOyunculariGuncelle(window.__ham); };
    window.__ver('u1', { charKey: 'veryi', x: W * 0.10 });
    window.__ver('u2', { charKey: 'gul', x: W * 0.55 });
    window.__ver('u3', { charKey: 'kornet', x: W * 0.80, dead: true });
    updateHUD();
  });
  await sina('BAR1 (e) sahte çevrimiçi: 3 uzak + ben = 4 işaret, konumlar x\'e göre yüzde, ölü yarı saydam', async () => {
    const d = await durum();
    assert.equal(d.isaret.length, 4, JSON.stringify(d.isaret));
    const bekle = { ben: 30, u1: 10, u2: 55, u3: 80 };
    for (const i of d.isaret) assert.ok(Math.abs(i.sol - bekle[i.uid]) < 0.5, `${i.uid}: %${i.sol}`);
    const u3 = d.isaret.find((i) => i.uid === 'u3'), u2 = d.isaret.find((i) => i.uid === 'u2');
    assert.equal(u3.olu, true); assert.ok(u3.op < 0.8); assert.equal(u2.olu, false); assert.equal(u2.op, 1);
    assert.ok(d.isaret.every((i) => i.ic), 'işaret çubuğun dışına taşıyor');
    assert.equal(new Set(await p.evaluate(() => [...document.querySelectorAll('.yc-oyuncu')].map((e) => getComputedStyle(e).borderTopColor))).size, 3, 'oyuncu başına ayrı çerçeve rengi');
  });
  await sina('BAR1 (f) kareler arası düğüm sayısı ve kimlikleri sabit, DOM değişmez', async () => {
    // (a) ve (e) startGame'den sonra kopruAcik[0]'ı, (d) kopruAcik[1]'i açar: ycKapiGuncelle (game.js, BAR1 148f679, bilerek) her
    // açılışta yc-acildi sınıfını 900 ms sonra kaldıran bir zamanlayıcı kurar. (a)'dan (f)'ye süre 900 ms'ye yaklaşınca o kaldırma
    // ölçüm penceresine düşüyor ve kare güncellemesinden gelmeyen 1 mutasyon sayılıyordu (HEAD 2421837'de, HRT1 olmadan da 8 koşunun
    // 4'ünde). Ölçümden önce bekleyen açılış zamanlayıcıları biter; beklenen mutasyon sayısı yine 0.
    await p.waitForTimeout(1000);
    const r = await p.evaluate(async () => {
      const h = document.getElementById('yolculuk-hud');
      const once = [...h.querySelectorAll('.yc-oyuncu')];
      let mut = 0; const goz = new MutationObserver((m) => { mut += m.length; });
      goz.observe(h, { attributes: true, childList: true, characterData: true, subtree: true });
      for (let i = 0; i < 50; i++) { window.__ver('u2', { charKey: 'gul', x: window.__W * 0.55 }); updateHUD(); }
      await new Promise((r) => setTimeout(r, 0)); goz.disconnect();
      const sonra = [...h.querySelectorAll('.yc-oyuncu')];
      return { mut, ayni: once.length === sonra.length && once.every((e, i) => e === sonra[i]), n: sonra.length };
    });
    assert.equal(r.n, 3); assert.ok(r.ayni, 'düğümler yeniden kuruldu'); assert.equal(r.mut, 0, `${r.mut} mutasyon`);
  });
  await sina('BAR1 (g) üst üste binenler kaydırılır (okunur kalır)', async () => {
    await p.evaluate(() => { window.__ver('u2', { charKey: 'gul', x: window.__W * 0.31 }); updateHUD(); });
    const k = await p.evaluate(() => [...document.querySelectorAll('#yc-nokta, .yc-oyuncu')].filter((e) => Math.abs(parseFloat(e.style.left) - 31) < 3).map((e) => e.getBoundingClientRect().left));
    assert.equal(k.length, 2);
    assert.ok(Math.abs(k[0] - k[1]) >= 7, `fark ${Math.abs(k[0] - k[1])}`);
    await p.evaluate(() => { window.__ver('u2', { charKey: 'gul', x: window.__W * 0.55 }); updateHUD(); });
  });
  if (OUT) { await p.evaluate(() => { document.getElementById('yolculuk-hud').style.display = 'flex'; }); await p.locator('#yolculuk-hud').screenshot({ path: OUT + '/bar-yakin.png' }); await p.screenshot({ path: OUT + '/bar-2.png' }); }
  await sina('BAR1 (h) arena bölgesinde konum doğru', async () => {
    await p.evaluate(() => { const a = game._yolculukDuzen.arena; window.__ver('u3', { charKey: 'kornet', x: (a.x0 + a.x1) / 2 }); game.bolge = 7; updateHUD(); });
    const d = await durum(); const u3 = d.isaret.find((i) => i.uid === 'u3');
    const bek = await p.evaluate(() => { const a = game._yolculukDuzen.arena; return ((a.x0 + a.x1) / 2) / game.worldW * 100; });
    assert.ok(Math.abs(u3.sol - bek) < 0.5, `${u3.sol} vs ${bek}`);
  });
  await sina('BAR1 (i) oyuncu ayrılınca işareti kalkar', async () => {
    await p.evaluate(() => { delete window.__ham.u2; uzakOyunculariGuncelle(window.__ham); updateHUD(); });
    const d = await durum();
    assert.equal(d.isaret.length, 3); assert.ok(!d.isaret.some((i) => i.uid === 'u2'));
    assert.equal(await p.evaluate(() => document.querySelectorAll('.yc-oyuncu').length), 2);
  });
  for (const [w, dil, koyu] of [[390, 'tr'], [340, 'tr'], [340, 'ar']]) {
    await sina(`BAR1 (j) ${w}px ${dil}: 4 oyuncuda çubuk taşmaz, işaretler çubuk içinde`, async () => {
      await p.setViewportSize({ width: w, height: 800 });
      await p.evaluate((dil) => { document.documentElement.dir = dil === 'ar' ? 'rtl' : 'ltr'; window.__ver('u2', { charKey: 'gul', x: window.__W * 0.55 }); updateHUD(); document.getElementById('yolculuk-hud').style.display = 'flex'; }, dil);
      const d = await durum();
      assert.equal(d.isaret.length, 4); assert.ok(d.isaret.every((i) => i.ic)); assert.ok(!d.taşma, 'yatay taşma');
      assert.ok(d.hudSol >= 0 && d.hudSag <= w, `hud ${d.hudSol}-${d.hudSag}`);
      assert.equal(await p.evaluate(() => getComputedStyle(document.getElementById('yolculuk-hud')).direction), 'ltr', 'çubuk yönü ltr kalmalı');
      if (OUT && w === 340 && dil === 'tr') await p.screenshot({ path: OUT + '/bar-340.png' });
    });
  }
  await p.evaluate(() => { document.documentElement.dir = 'ltr'; });
} finally {
  await b.close(); sunucu.close();
}
sonuclar.push(hatalar.length === 0 ? '✓ BAR1 sayfa hatası yok' : `✗ BAR1 sayfa hataları: ${hatalar.join(' | ')}`);
console.log(sonuclar.join('\n'));
const kirmizi = sonuclar.filter((s) => s.startsWith('✗')).length;
console.log(kirmizi ? `\n${kirmizi} başarısız` : `\nBAR1: ${sonuclar.length} sınama geçti`);
process.exit(kirmizi ? 1 : 0);
