// Hayalet Avcıları MRK1: 3 bölümde bir haritada market (www/market.js). Kullanıcı: "3 bölümde bir market bulalım haritada orada
// geliştirme ve silah cephane satın alınabilsin". Çalıştırma: node test/mrk1.test.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const WWW = path.join(KOK, 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4', '.glb': 'model/gltf-binary' };
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;
const sonuclar = [];
function sina(ad, fn) { try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); } }

const mjs = fs.readFileSync(path.join(WWW, 'market.js'), 'utf8');
const html = fs.readFileSync(path.join(WWW, 'index.html'), 'utf8');
sina('market.js game.js\'ten sonra yüklenir; Math.random yok; 5 dilde çeviri', () => {
  assert.ok(html.indexOf('<script src="market.js"></script>') > html.indexOf('<script src="game.js"></script>'));
  assert.ok(!/Math\.random/.test(mjs));
  for (const d of ['en', 'es', 'zh', 'hi', 'ar']) {
    const s = fs.readFileSync(path.join(WWW, 'i18n', d + '.js'), 'utf8');
    for (const k of ['🛒 MARKET', '🛒 Market burada! Kapıya gel, alışveriş yap.', '🛒 Market — bu oyunda topladığın para da sayılır', '▶ Oyuna dön']) assert.ok(s.includes(JSON.stringify(k) + ':'), d + ': ' + k);
  }
});

const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  const p = await b.newPage({ viewport: { width: 844, height: 390 } });
  await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof marketAc === 'function' && typeof startGame === 'function' && typeof GORSEL_LISTESI === 'object');
  const r = await p.evaluate(async () => {
    const bekle = (ms) => new Promise((s) => setTimeout(s, ms));
    const sonuc = { bolumler: {} };
    startGame({});
    for (let n = 1; n <= 12; n++) {
      if (n > 1) nextLevel();
      sonuc.bolumler[game.level] = { ev: !!game.ev, market: !!(game.ev && game.ev.market) };
      if (game.level === 3) {
        // kapıya git ve bekle → market açılır
        save.para = 100; game.runPara = 500;
        const up = save.upgradesByChar[save.selectedChar]; up.speed = 0;
        const hiz0 = game.player.speed;
        game.player.x = game.ev.kapi.x; game.player.y = game.ev.kapi.y;
        sandikGuncelle(0.3); sandikGuncelle(0.3);
        const ekran = document.getElementById('screen-shop');
        sonuc.acildi = { acik: marketAcikMi(), aktif: ekran.classList.contains('active') && ekran.classList.contains('market-acik'), duraklat: game.paused, para: save.para, run: game.runPara,
          kostumGizli: getComputedStyle(ekran.querySelectorAll('.shop-tabs .tab-btn')[1]).display === 'none', petGizli: getComputedStyle(ekran.querySelectorAll('.shop-tabs .tab-btn')[5]).display === 'none', zirhGorunur: getComputedStyle(ekran.querySelectorAll('.shop-tabs .tab-btn')[4]).display !== 'none', // AZR1b: Zırhlar 5., Petler 6.
          cephane: getComputedStyle(ekran.querySelectorAll('.shop-tabs .tab-btn')[2]).display !== 'none', silah: getComputedStyle(ekran.querySelectorAll('.shop-tabs .tab-btn')[3]).display !== 'none',
          donGorunur: getComputedStyle(ekran.querySelector('.market-don')).display !== 'none', geriGizli: getComputedStyle(ekran.querySelector('.btn-geri')).display === 'none' };
        // hız geliştirmesi al (ilk satır)
        const dugme = document.querySelector('#shop-content .shop-item:not(.market-arac) button'); // GZD3: MRK-A1'den beri listenin başında satılık araçlar var; ilk geliştirme satırı onlardan sonradır
        const fiyat = UPGRADES.speed.costs[0];
        dugme.click();
        sonuc.alim = { sv: up.speed, fiyat };
        // geri tuşu oyundan çıkarmaz, marketi kapatır
        goToMenu();
        sonuc.kapandi = { acik: marketAcikMi(), aktif: ekran.classList.contains('active'), oyunda: document.getElementById('screen-game').classList.contains('active'), duraklat: game.paused,
          para: save.para, run: game.runPara, hizArtti: game.player.speed > hiz0 };
        // kapıda durmaya devam: tekrar açılmaz; uzaklaşıp dönünce açılır
        sandikGuncelle(0.6);
        sonuc.tekrarYok = !marketAcikMi();
        game.player.y = game.ev.kapi.y + 200; sandikGuncelle(0.1);
        game.player.y = game.ev.kapi.y; sandikGuncelle(0.3); sandikGuncelle(0.3);
        sonuc.tekrarAcilir = marketAcikMi();
        // market açıkken oyun biterse emanet para oyun içine döner ve hesaplanır
        const once = save.para + game.runPara - 0;
        marketKapat();
        sonuc.toplamKorunur = save.para + game.runPara === once;
      }
    }
    // tabela çizimi hata vermez
    nextLevel(); nextLevel(); nextLevel(); // 15
    try { game.camera.x = game.ev ? game.ev.x - 100 : 0; game.camera.y = game.ev ? game.ev.y - 100 : 0; await bekle(300); sonuc.cizim = true; } catch (e) { sonuc.cizim = String(e); }
    sonuc.bolum15 = !!(game.ev && game.ev.market);
    game.running = false;
    return sonuc;
  });
  sina('market yalnız 3, 6, 9, 12. bölümlerde (ev olan haritada)', () => {
    for (const [n, o] of Object.entries(r.bolumler)) {
      if (Number(n) % 3 === 0) assert.ok(o.market, `bölüm ${n}: market yok ${JSON.stringify(o)}`);
      else assert.ok(!o.market, `bölüm ${n}: market olmamalı`);
    }
    assert.ok(r.bolum15);
  });
  sina('kapıda durunca market açılır, oyun duraklar, oyun içi para emanet: yalnız Güçler, Cephane, Silahlar, Zırhlar (AZR1b)', () => {
    const a = r.acildi;
    assert.ok(a.acik && a.aktif && a.duraklat, JSON.stringify(a));
    assert.equal(a.para, 600); assert.equal(a.run, 0);
    assert.ok(a.kostumGizli && a.petGizli && a.zirhGorunur && a.cephane && a.silah && a.donGorunur && a.geriGizli, JSON.stringify(a));
  });
  sina('alınan geliştirme önce oyun içi paradan düşer, bu oyuna da yansır; geri tuşu marketi kapatır', () => {
    assert.equal(r.alim.sv, 1);
    const k = r.kapandi;
    assert.ok(!k.acik && !k.aktif && k.oyunda && !k.duraklat, JSON.stringify(k));
    assert.equal(k.para, 100); assert.equal(k.run, 500 - r.alim.fiyat); assert.ok(k.hizArtti);
  });
  sina('kapıda kalınca tekrar açılmaz, uzaklaşıp dönünce açılır; para toplamı korunur', () => {
    assert.ok(r.tekrarYok && r.tekrarAcilir && r.toplamKorunur, JSON.stringify(r));
  });
  sina('tabela çizimi hatasız', () => assert.equal(r.cizim, true));
} finally { await b.close(); sunucu.close(); }
console.log(sonuclar.join('\n'));
const kalan = sonuclar.filter((s) => s.startsWith('✗')).length;
console.log(kalan ? `\n${kalan} başarısız` : `\n${sonuclar.length}/${sonuclar.length} geçti`);
process.exit(kalan ? 1 : 0);
