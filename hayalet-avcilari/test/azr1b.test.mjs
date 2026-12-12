// Hayalet Avcıları — AZR1b (12 Aralık 2026, kullanıcı: "Karakterlerin kendi envanterleri olsun … Dükkanda da random olarak çıksın her zaman
// çıkmayabilir diablo mantığı"): avcı zırhı arayüzü. 🎒 envanter bölümü, karakter kartı zırh ızgarası, dükkânda 🛡️ Zırhlar sekmesi (rastgele
// tezgâh ve onarım). Altyapı azr1.test.mjs ile aynıdır.
// Çalıştırma: node test/azr1b.test.mjs   (Playwright + Chromium gerekir; WebGL için swiftshader)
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
const sonuclar = [];
let basarisiz = 0;
function sina(ad, fn) {
  try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { basarisiz++; sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); }
}
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const hatalar = [];
const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true });
const p = await ctx.newPage();
p.on('pageerror', (e) => hatalar.push(e.stack || e.message));
await p.addInitScript(() => {
  localStorage.setItem('hayaletAvcilariDil', 'tr');
  localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
  localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
});
await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
await p.goto(adres, { waitUntil: 'load' });
await p.waitForFunction(() => typeof startGame === 'function' && typeof avciZirhStok === 'function' && typeof avciZirhDukkanCiz === 'function' && typeof avciZirhKartKur === 'function');

// a) dükkân sekmesi
const a = await p.evaluate(() => {
  save.zirhByChar = {}; save.selectedChar = 'kinkin';
  openShop();
  showShopTab('armor');
  const sekme = document.querySelector('.shop-tabs .tab-btn[data-tab="armor"]');
  const r = {
    sekme: !!sekme, aktif: !!(sekme && sekme.classList.contains('active')),
    bilgi: !!document.querySelector('#shop-content .azr-bilgi'),
    tezgah: !!document.querySelector('#shop-content .azr-tezgah-baslik'),
    onarim: !!document.querySelector('#shop-content .azr-onarim-baslik'),
  };
  showShopTab('pets');
  const etkin = document.querySelector('.shop-tabs .tab-btn.active');
  r.petAktif = etkin ? etkin.textContent : '';
  showShopTab('armor');
  return r;
});
sina('a) dükkânda Zırhlar sekmesi açılır: bilgi, tezgâh, onarım bölümleri; Petler sekmesinin dizini kaymadı', () => {
  assert.equal(a.sekme, true); assert.equal(a.aktif, true);
  assert.equal(a.bilgi, true); assert.equal(a.tezgah, true); assert.equal(a.onarim, true);
  assert.ok(a.petAktif.includes('🐾'), a.petAktif);
});

// b) tezgâh (rastgele stok)
const bs = await p.evaluate(() => {
  save.zirhByChar = {};
  const ck = 'kinkin', imza = (l) => l.map((z) => z.id).join(',');
  const s1 = imza(avciZirhStok(ck, 'deneme-1')), s2 = imza(avciZirhStok(ck, 'deneme-1'));
  const imzalar = new Set(), hata = [];
  let enCok = 0;
  for (let i = 0; i < 30; i++) {
    const l = avciZirhStok(ck, 't' + i);
    imzalar.add(imza(l));
    enCok = Math.max(enCok, l.length);
    if (l.length > 3) hata.push('uzun');
    if (new Set(l.map((z) => z.id)).size !== l.length) hata.push('tekrar');
    if (l.some((z) => z.avci !== ck)) hata.push('yabanci');
  }
  for (let i = 0; i < 10; i++) if (avciZirhStok('veryi', 'v' + i).some((z) => z.avci !== 'veryi')) hata.push('veryi');
  return { s1, s2, farkli: imzalar.size, hata, enCok };
});
sina('b) avciZirhStok: aynı tuz aynı, farklı tuzlar farklı; en çok 3 teklif, tekrar yok, hepsi o avcının', () => {
  assert.equal(bs.s1, bs.s2);
  assert.ok(bs.farkli >= 3, String(bs.farkli));
  assert.ok(bs.enCok >= 1 && bs.enCok <= 3, String(bs.enCok));
  assert.deepEqual(bs.hata, []);
});

// c) satın alma
const c = await p.evaluate(() => {
  save.zirhByChar = {}; save.selectedChar = 'kinkin';
  let s = 0, stok = [];
  for (; s < 300; s++) { stok = avciZirhStok('kinkin', 'menu|' + s); if (stok.length) break; }
  save.sandikSayac = s;
  const tn = stok[0], fiyat = HZR.fiyat[tn.kademe];
  const r = { fiyat };
  save.para = fiyat - 1;
  openShop(); showShopTab('armor');
  const al = () => document.querySelector(`#shop-content .azr-teklif[data-zirh="${tn.id}"] .azr-al`);
  r.pasif = al() ? al().disabled : null;
  if (al()) al().click();
  r.dogrudan = avciZirhSatinAl('kinkin', tn.id);
  r.sahipDegil = !(save.zirhByChar.kinkin && Object.prototype.hasOwnProperty.call(save.zirhByChar.kinkin.sahip, tn.id));
  r.paraAyni = save.para === fiyat - 1;
  save.para = fiyat + 50;
  showShopTab('armor');
  al().click();
  r.para = save.para;
  r.kalan = save.zirhByChar.kinkin.sahip[tn.id];
  r.azami = avciZirhAzami(tn);
  r.ikinci = avciZirhSatinAl('kinkin', tn.id);
  const kart = document.querySelector(`#shop-content .azr-teklif[data-zirh="${tn.id}"]`);
  r.sahipsin = !!kart && !kart.querySelector('.azr-al') && kart.querySelector('button').disabled;
  return r;
});
sina('c) yeterli altınla satın alınır (altın düşer, tam dayanım); yetmeyince düğme pasif, alınmaz; ikinci kez alınmaz', () => {
  assert.equal(c.pasif, true); assert.equal(c.dogrudan, false); assert.equal(c.sahipDegil, true); assert.equal(c.paraAyni, true);
  assert.equal(c.para, 50); assert.equal(c.kalan, c.azami); assert.equal(c.ikinci, false); assert.equal(c.sahipsin, true);
});

// d) karakter kartı
const d = await p.evaluate(() => {
  save.zirhByChar = {};
  avciZirhVer('kinkin', 'kinkin-03'); avciZirhVer('veryi', 'veryi-01');
  save.unlockedChars.kinkin = true; save.unlockedChars.veryi = false;
  openCharacters(); karakterDetayAc('kinkin');
  const sahip = () => document.querySelector('#character-detail .azr-hucre[data-zirh="kinkin-03"]');
  const r = {
    n: document.querySelectorAll('#character-detail .char-zirh .azr-hucre').length,
    yok: document.querySelectorAll('#character-detail .char-zirh .azr-hucre.yok').length,
    sahipSinif: sahip().classList.contains('sahip'),
    sahipSimge: !!sahip().querySelector('.azr-simge'),
    sahipNokta: !!sahip().querySelector('.azr-nokta'),
  };
  sahip().click();
  const giy = document.querySelector('#character-detail .azr-ayrinti [data-eylem="giy"]');
  r.giyVar = !!giy;
  if (giy) giy.click();
  r.giyili = save.zirhByChar.kinkin.giyili;
  r.giyiliHucre = !!document.querySelector('#character-detail .azr-hucre.giyili[data-zirh="kinkin-03"]');
  karakterDetayAc('veryi');
  r.kilitN = document.querySelectorAll('#character-detail .char-zirh .azr-hucre').length;
  document.querySelector('#character-detail .azr-hucre[data-zirh="veryi-01"]').click();
  r.kilitAyrinti = !!document.querySelector('#character-detail .azr-ayrinti .azr-ad');
  r.kilitGiy = !!document.querySelector('#character-detail .azr-ayrinti [data-eylem]');
  karakterDetayKapat();
  avciZirhCikar('kinkin');
  return r;
});
sina('d) karakter kartında 10 hücre; sahip olunan simge + noktalı; giy çalışır; kilitli avcıda eylem düğmesi yok', () => {
  assert.equal(d.n, 10); assert.equal(d.yok, 9);
  assert.equal(d.sahipSinif, true); assert.equal(d.sahipSimge, true); assert.equal(d.sahipNokta, true);
  assert.equal(d.giyVar, true); assert.equal(d.giyili, 'kinkin-03'); assert.equal(d.giyiliHucre, true);
  assert.equal(d.kilitN, 10); assert.equal(d.kilitAyrinti, true); assert.equal(d.kilitGiy, false);
});

// e) 🎒 envanter
const e = await p.evaluate(() => {
  save.selectedChar = 'kinkin';
  startGame();
  game.ghosts = []; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9; game.enemyProjectiles = []; game.paused = true;
  save.zirhByChar = {}; avciZirhVer('kinkin', 'kinkin-02');
  closeInventory(); toggleInventory();
  const s = () => document.querySelector('#inv-panel .azr-inv[data-zirh="kinkin-02"]');
  const r = { var: !!s(), baslik: !!document.querySelector('#inv-panel .azr-inv-baslik') };
  s().click();
  r.giyili = save.zirhByChar.kinkin.giyili;
  r.on = !!s() && s().classList.contains('on');
  r.acik = document.getElementById('inv-panel').classList.contains('open');
  s().click();
  r.cikti = save.zirhByChar.kinkin.giyili;
  save.zirhByChar.kinkin.sahip['kinkin-02'] = 0;
  closeInventory(); toggleInventory();
  r.kirik = !!s() && s().classList.contains('kirik');
  s().click();
  r.kirikGiy = save.zirhByChar.kinkin.giyili;
  closeInventory();
  save.zirhByChar = {};
  toggleInventory();
  r.bolumYok = !document.querySelector('#inv-panel .azr-inv-baslik');
  closeInventory();
  quitToMenu();
  return r;
});
sina('e) 🎒 panelde sahip olunan zırh görünür; dokununca giyilir/çıkarılır; kırık giyilmez; zırh yoksa bölüm yok', () => {
  assert.equal(e.var, true); assert.equal(e.baslik, true);
  assert.equal(e.giyili, 'kinkin-02'); assert.equal(e.on, true); assert.equal(e.acik, true);
  assert.equal(e.cikti, null); assert.equal(e.kirik, true); assert.equal(e.kirikGiy, null); assert.equal(e.bolumYok, true);
});

// f) dükkânda onarım
const f = await p.evaluate(() => {
  save.zirhByChar = {}; save.selectedChar = 'kinkin';
  avciZirhVer('kinkin', 'kinkin-06'); save.zirhByChar.kinkin.sahip['kinkin-06'] = 1;
  const bedel = avciZirhOnarimBedeli('kinkin', 'kinkin-06');
  save.para = bedel + 7;
  openShop(); showShopTab('armor');
  const btn = document.querySelector('#shop-content .azr-onarim[data-zirh="kinkin-06"] .azr-onar');
  const r = { bedel, var: !!btn };
  if (btn) btn.click();
  r.para = save.para;
  r.kalan = save.zirhByChar.kinkin.sahip['kinkin-06'];
  r.azami = avciZirhAzami('kinkin-06');
  r.listeBos = !document.querySelector('#shop-content .azr-onarim[data-zirh="kinkin-06"]');
  return r;
});
sina('f) onarım düğmesi bedel kadar altın düşer, zırh tama döner, onarım listesinden çıkar', () => {
  assert.ok(f.bedel > 0, String(f.bedel)); assert.equal(f.var, true);
  assert.equal(f.para, 7); assert.equal(f.kalan, f.azami); assert.equal(f.listeBos, true);
});

// g) 360 × 740: yatay taşma yok
await p.setViewportSize({ width: 360, height: 740 });
const g = await p.evaluate(async () => {
  save.zirhByChar = {}; save.selectedChar = 'kinkin'; save.para = 999999;
  avciZirhVer('kinkin', 'kinkin-09'); avciZirhVer('kinkin', 'kinkin-02'); save.zirhByChar.kinkin.sahip['kinkin-02'] = 1;
  let s = 0;
  for (; s < 300; s++) if (avciZirhStok('kinkin', 'menu|' + s).length === 3) break;
  save.sandikSayac = s;
  openShop(); showShopTab('armor');
  await new Promise((r) => setTimeout(r, 450));
  const tasma = (sel) => [...document.querySelectorAll(sel)].filter((el) => el.scrollWidth > el.clientWidth + 1).map((el) => el.className || el.id);
  const disari = (sel) => [...document.querySelectorAll(sel)].filter((el) => { const q = el.getBoundingClientRect(); return q.width > 0 && (q.right > innerWidth + 1 || q.left < -1); }).map((el) => el.className);
  const r = { dukkan: tasma('#shop-content, #screen-shop .menu-content'), dukkanDisari: disari('#shop-content .shop-item, #shop-content .shop-item *'), sayfa: document.documentElement.scrollWidth > innerWidth };
  openCharacters(); karakterDetayAc('kinkin');
  document.querySelector('#character-detail .azr-hucre[data-zirh="kinkin-09"]').click();
  await new Promise((r2) => setTimeout(r2, 450));
  r.kart = tasma('#character-detail .char-detay-kart, #character-detail .char-zirh');
  r.kartDisari = disari('#character-detail .char-zirh, #character-detail .char-zirh *');
  karakterDetayKapat();
  return r;
});
sina('g) 360 × 740: dükkân zırh sekmesinde ve karakter kartında yatay taşma yok', () => {
  assert.deepEqual(g.dukkan, []); assert.deepEqual(g.dukkanDisari, []); assert.equal(g.sayfa, false);
  assert.deepEqual(g.kart, []); assert.deepEqual(g.kartDisari, []);
});

sina('h) avci-zirh.js kodunda Math.random yok', () => {
  assert.ok(!/Math\.random/.test(fs.readFileSync(path.join(WWW, 'avci-zirh.js'), 'utf8').replace(/\/\/[^\n]*/g, '').replace(/\/\*[\s\S]*?\*\//g, '')));
});
sina('i) sayfa hatası yok', () => assert.equal(hatalar.length, 0, hatalar.slice(0, 2).join(' | ')));

await b.close(); sunucu.close();
for (const s of sonuclar) console.log(s);
console.log(basarisiz ? `AZR1b: ${sonuclar.length - basarisiz}/${sonuclar.length} — BAŞARISIZ` : `AZR1b: ${sonuclar.length}/${sonuclar.length} geçti`);
process.exit(basarisiz ? 1 : 0);
