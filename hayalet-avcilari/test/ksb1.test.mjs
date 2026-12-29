// Hayalet Avcıları KSB1: ana menü kasabası. Dört boyutta (TR 412×780, TR 360×640, EN 390×844, AR 340×740, TR 844×390):
// 15 yapı var ve resimleri yüklü; her yapı ≥ 44 px dokunma hedefi, ekranın içinde, birbirine binmez; tabela yazısı ≥ 12 px ve
// emojisiz; kimlik/onclick/rozetler yerinde; DOM sırası = görsel sıra; yapılar ve efektler hareketli (CSS animasyonu koşuyor);
// isim kasabanın üstüne binmez; kayma, yatay taşma, sayfa hatası yok; dokununca asıl işlev çalışır; ?kasaba=0 eski düzen.
// Çalıştırma: node test/ksb1.test.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WWW = process.env.WWW || path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4' };
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;
const sonuclar = [];
function sina(ad, fn) { try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); } }
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
const hatalar = [];
const SIRA = ['openDunyaTuru', 'startGameParcali', 'openOnline', 'openCharacters', 'openShop', 'openLeaderboard', 'albumAc', 'koyEkranAc', 'yrsEkranAc',
  'cnvEkranAc', 'ftaAlbumAc', 'gorevlerAc', 'bulmacaAc', 'susAc', 'openFriends', 'onrEkranAc'];

async function ac(dil, en, boy, ek = '') {
  const p = await b.newPage({ viewport: { width: en, height: boy }, hasTouch: true });
  p.on('pageerror', (e) => hatalar.push(`${dil} ${en}×${boy}: ${e.message}`));
  await p.addInitScript((d) => {
    localStorage.setItem('hayaletAvcilariDil', d); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  }, dil);
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres + ek, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function');
  await p.evaluate(() => { localStorage.setItem(VERSION_KEY, APP_VERSION); save.playerName = 'MAhoooo'; save.para = 182121; save.elmas = 2859; save.zumrut = 2150; save.kupa = 11; goToMenu(); });
  await p.waitForTimeout(1200);
  return p;
}

function olc() {
  const kutu = (e) => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height }; };
  const yapilar = [...document.querySelectorAll('#screen-menu .kasaba-yapi')].map((e) => {
    const im = e.querySelector('.kasaba-resim > img'), tb = e.querySelector('.kasaba-tabela');
    return {
      ad: (e.getAttribute('onclick') || '').replace(/\(.*$/, ''), id: e.id, ...kutu(e), tab: e.tabIndex,
      resim: !!im && im.complete && im.naturalWidth > 0, yazi: tb ? tb.textContent.trim() : '', font: tb ? parseFloat(getComputedStyle(tb).fontSize) : 0,
      tabela: tb ? kutu(tb) : null, anim: im ? im.getAnimations().filter((a) => a.playState === 'running').length : 0,
      rozet: !!e.querySelector('.rozet'),
    };
  });
  const efekt = [...document.querySelectorAll('#screen-menu .kasaba-efekt, #screen-menu .kasaba-sus img')];
  const m = document.querySelector('#screen-menu .menu-content'), sag = document.querySelector('#screen-menu .menu-sag');
  const kas = document.querySelector('#screen-menu .menu-buttons.kasaba');
  return {
    yapilar, iw: innerWidth, ih: innerHeight,
    efektSayi: efekt.length, efektYuklu: efekt.filter((i) => i.complete && i.naturalWidth > 0).length,
    efektAnim: efekt.filter((i) => i.getAnimations().some((a) => a.playState === 'running')).length,
    ad: kutu(document.getElementById('character-name')), kasaba: kas ? kutu(kas) : null, sahne: kutu(document.querySelector('#screen-menu .hunter-sahne')),
    yatayTasma: document.documentElement.scrollWidth - innerWidth, kayma: m.scrollHeight - m.clientHeight, sagKayma: sag.scrollHeight - sag.clientHeight,
    alt: [...document.querySelectorAll('#screen-menu .menu-footer-row .btn')].filter((e) => e.offsetWidth > 0).map(kutu),
  };
}
const kesisir = (a, c, pay = 0.5) => a.x < c.r - pay && c.x < a.r - pay && a.y < c.b - pay && c.y < a.b - pay;

try {
  for (const [dil, en, boy] of [['tr', 412, 780], ['tr', 360, 640], ['en', 390, 844], ['ar', 340, 740], ['tr', 844, 390]]) {
    const p = await ac(dil, en, boy);
    const o = await p.evaluate(olc), et = `${dil} ${en}×${boy}`;
    sina(`16 yapı, hepsinin resmi yüklü (${et})`, () => {
      assert.equal(o.yapilar.length, 16); for (const y of o.yapilar) assert.ok(y.resim, `${y.ad} resmi yok`);
    });
    sina(`DOM sırası = görsel sıra, işlevler yerinde (${et})`, () => {
      assert.deepEqual(o.yapilar.map((y) => y.ad), SIRA);
      for (let i = 1; i < o.yapilar.length; i++) {
        const a = o.yapilar[i - 1], c = o.yapilar[i];
        assert.ok(c.b >= a.b - 2, `${c.ad} ${a.ad}'dan önceki sırada`); // aynı sıradakilerin tabanı hizalı (align-items: end)
      }
    });
    sina(`dokunma hedefi ≥ 44 px, ekranın içinde, birbirine binmez, odaklanır (${et})`, () => {
      for (const y of o.yapilar) {
        assert.ok(y.w >= 43.5 && y.h >= 43.5, `${y.ad} ${Math.round(y.w)}×${Math.round(y.h)}`);
        assert.ok(y.x >= -0.5 && y.y >= -0.5 && y.r <= o.iw + 0.5 && y.b <= o.ih + 0.5, `${y.ad} ekran dışı`);
        assert.ok(y.tab >= 0, `${y.ad} odaklanmaz`);
      }
      for (let i = 0; i < o.yapilar.length; i++) for (let j = i + 1; j < o.yapilar.length; j++)
        assert.ok(!kesisir(o.yapilar[i], o.yapilar[j]), `${o.yapilar[i].ad} × ${o.yapilar[j].ad}`);
      for (const y of o.yapilar) for (const a of o.alt) assert.ok(!kesisir(y, a), `${y.ad} alt sırayla kesişiyor`);
    });
    sina(`tabelalar okunur: yazı ≥ 12 px, emojisiz, komşu tabelaya binmez (${et})`, () => {
      for (const y of o.yapilar) {
        assert.ok(y.yazi.length >= 2, `${y.ad} tabelası boş`); assert.ok(y.font >= 12, `${y.ad} ${y.font}px`);
        assert.ok(!/\p{Extended_Pictographic}/u.test(y.yazi), `${y.ad} tabelasında emoji: ${y.yazi}`);
      }
      const tb = o.yapilar.map((y) => ({ ad: y.ad, ...y.tabela }));
      for (let i = 0; i < tb.length; i++) for (let j = i + 1; j < tb.length; j++) assert.ok(!kesisir(tb[i], tb[j], 1), `${tb[i].ad} × ${tb[j].ad}`);
    });
    sina(`rozetler yerinde (Albüm, Görevler, Bulmacalar, Arkadaşlar) (${et})`, () => {
      for (const ad of ['albumAc', 'gorevlerAc', 'bulmacaAc', 'openFriends']) assert.ok(o.yapilar.find((y) => y.ad === ad).rozet, ad);
    });
    sina(`hareketli: her yapı ve süs/efekt animasyonlu, resimler yüklü (${et})`, () => {
      for (const y of o.yapilar) assert.ok(y.anim >= 1, `${y.ad} duruyor`);
      assert.ok(o.efektSayi >= 20, `efekt ${o.efektSayi}`); assert.equal(o.efektYuklu, o.efektSayi); assert.equal(o.efektAnim, o.efektSayi);
    });
    sina(`isim kasabaya binmez; kayma ve yatay taşma yok (${et})`, () => {
      if (en < boy) assert.ok(o.ad.b <= o.kasaba.y + 1, `isim alt ${o.ad.b}, kasaba üst ${o.kasaba.y}`);
      else assert.ok(o.kasaba.x >= o.sahne.r - 2, 'yatayda kasaba sağda değil');
      assert.equal(o.yatayTasma, 0); assert.ok(o.kayma <= 1, `kayma ${o.kayma}`); assert.ok(o.sagKayma <= 1, `sütun kayması ${o.sagKayma}`);
    });
    if (dil === 'en') sina('çeviri tabelada: Characters, Shop, PLAY', () => {
      const yz = o.yapilar.map((y) => y.yazi); assert.ok(yz.includes('Characters') && yz.includes('Shop') && yz.some((s) => /PLAY/.test(s)), yz.join(','));
    });
    await p.close();
  }
  // Dokununca asıl işlev çalışır (Mağaza ekranı açılır); yapı zıplar
  const p = await ac('tr', 412, 780);
  await p.evaluate(() => { window.__acilan = []; const es = window.openShop; window.openShop = (...a) => { window.__acilan.push('openShop'); return es(...a); }; });
  await p.tap('#screen-menu [data-ks="4"]');
  await p.waitForTimeout(300);
  const d = await p.evaluate(() => ({ acilan: window.__acilan, zipla: document.querySelector('#screen-menu [data-ks="4"]').classList.contains('ks-zipla'), dukkan: document.getElementById('screen-shop')?.classList.contains('active') }));
  sina('Mağaza yapısına dokununca Mağaza açılır, yapı zıplar', () => { assert.deepEqual(d.acilan, ['openShop']); assert.ok(d.zipla); assert.ok(d.dukkan); });
  await p.close();
  const q = await ac('tr', 412, 780, '?kasaba=0');
  const eski = await q.evaluate(() => ({ yapi: document.querySelectorAll('.kasaba-yapi').length, hap: document.querySelectorAll('#screen-menu .menu-dugme-resim').length }));
  sina('?kasaba=0 eski hap düğmeli düzeni açar', () => { assert.equal(eski.yapi, 0); assert.ok(eski.hap >= 5, String(eski.hap)); });
  await q.close();
  sina('sayfa hatası yok', () => assert.deepEqual(hatalar, [], hatalar.join(' / ')));
} catch (e) {
  sonuclar.push(`✗ akış yarıda kaldı: ${e.message.split('\n')[0]}`);
} finally {
  await b.close(); sunucu.close();
}
console.log(sonuclar.join('\n'));
const kalan = sonuclar.filter((s) => s.startsWith('✗'));
console.log(kalan.length ? `${kalan.length} sınama başarısız` : `TAMAM: ${sonuclar.length} sınama`);
if (kalan.length) process.exit(1);
