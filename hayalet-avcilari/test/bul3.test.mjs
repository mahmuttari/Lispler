// Hayalet Avcıları — BUL3 Hayalet Dosyaları: zarf → dosya adımı, yıldız, dosya ödülü, tekrar, gün serisi, günün zarfı; hafıza, sıralama, fark bul; ses dosyaları.
// Çalıştırma: node test/bul3.test.mjs   (Playwright + Chromium gerekir)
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
  try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { basarisiz++; sonuclar.push(`✗ ${ad}: ${String(e.message).split('\n')[0]}`); }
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
await p.waitForFunction(() => typeof bulmacaAc === 'function' && typeof startGame === 'function', null, { timeout: 60000 });
const s = await p.evaluate(async () => {
  const o = {}; const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
  const coz = async (hatali) => { // etkin bulmacayı türüne göre çözer; hatali: önce o kadar hata yaptırır (desen/gölge/sıralama)
    const a = _bulAktif, alan = () => document.getElementById('bul-alan');
    if (a.b.tur === 'yapboz') { for (let p = 0; p < a.n * a.n; p++) { document.querySelector(`[data-parca="${p}"]`).click(); document.querySelector(`[data-yuva="${p}"]`).click(); } }
    else if (a.b.tur === 'kaydir') { const nn = a.n; a.d = [...Array(nn * nn).keys()]; const bos = nn * nn - 1; a.d[bos] = bos - 1; a.d[bos - 1] = bos; a.ciz(alan()); document.querySelector(`[data-k="${bos}"]`).click(); }
    else if (a.b.tur === 'desen' || a.b.tur === 'golge') {
      for (let j = 0; j < (hatali || 0); j++) { a.ciz(alan()); const x = a.turlar[a.tur]; document.querySelector(`[data-s="${x.secenek.findIndex((q) => q !== x.dogru)}"]`).click(); }
      while (_bulAktif === a) { const x = a.turlar[a.tur]; document.querySelector(`[data-s="${x.secenek.indexOf(x.dogru)}"]`).click(); }
    }
    else if (a.b.tur === 'tangram') { for (const p of a.parca) { const c = a.cozum.find((x) => x.ad === p.ad); Object.assign(p, { rot: c.rot, ayna: c.ayna, x: c.x, y: c.y }); } a.yerlestir(a.parca[0]); }
    else if (a.b.tur === 'hafiza') { const gor = {}; a.kart.forEach((kod, i) => (gor[kod] = gor[kod] || []).push(i)); for (const kod in gor) for (const i of gor[kod]) document.querySelector(`[data-kart="${i}"]`).click(); }
    else if (a.b.tur === 'sirala') {
      for (let j = 0; j < (hatali || 0); j++) document.getElementById('bul-kontrol').click();
      for (let i = 0; i < a.dogru.length; i++) { const j = a.sira.indexOf(a.dogru[i]); if (j !== i) { document.querySelector(`[data-kare="${i}"]`).click(); document.querySelector(`[data-kare="${j}"]`).click(); } }
      document.getElementById('bul-kontrol').click();
    }
    else if (a.b.tur === 'fark') { a.nokta.forEach((q, i) => { if (q.tur !== 'ortak' && _bulAktif === a) document.querySelector(`[data-fark="${i}"]`).click(); }); }
  };
  try {
    save.bulmaca = null; save.para = 0; save.elmas = 0;
    let k = bulKayit();
    // a) günün zarfı: sayfa açılınca bir zarf gelir, dosya 1 adım 1'e bağlıdır; aynı gün ikinci kez gelmez
    bulmacaAc(); o.zarf1 = k.liste.length; o.zarfD = k.liste[0].d; o.zarfA = k.liste[0].a;
    bulmacaKapat(); bulmacaAc(); o.zarf2 = k.liste.length;
    o.kartVar = !!document.querySelector('.bul-dosya-kart'); o.bekleyen = document.querySelectorAll('.bul-adim.bekliyor').length;
    // b) plan: her dosyada beş ayrı tür, zorluk kolaydan zora
    o.planAyri = true; for (let d = 0; d < 20; d++) { const tr = new Set(); for (let a = 0; a < 5; a++) tr.add(bulDosyaPlan(d, a).tur); if (tr.size < (BUL.FARK_HAZIR ? 5 : 4)) o.planAyri = false; }
    o.planZor = [0, 1, 2, 3, 4].map((a) => bulDosyaPlan(3, a).zor).join(',');
    // c) hatasız çözüm 3 yıldız; seri 1, elmas +1
    bulBasla(0); o.tur1 = _bulAktif.b.tur; await coz();
    o.yildiz1 = k.dy[0][0]; o.para1 = save.para; o.elmas1 = save.elmas; o.seri1 = k.seri; o.kutlama = !!document.querySelector('.bul-kutlama .bul-yildiz.dolu');
    // d) kalan 4 adım: zarflar sırayla bağlanır; dosya bitince +1000 para +25 elmas, rozet
    for (let i = 0; i < 4; i++) { k.say++; const b = bulmacaEkle(); o['adim' + (i + 1)] = b.d + ':' + b.a; bulmacaAc(); bulBasla(k.liste.indexOf(b)); await coz(b.tur === 'desen' || b.tur === 'golge' || b.tur === 'sirala' ? 1 : 0); }
    o.dosyaBitti = bulDosyaBitti(k, 0); o.dodul = k.dodul[0]; o.yildizlar = k.dy[0].join(''); o.para5 = save.para; o.elmas5 = save.elmas; o.seri5 = k.seri;
    o.aktif = bulDosyaAktif(k);
    // e) tekrar: eksik yıldızlı adım yeniden çözülür, para vermez, yıldız yükselir; 15 yıldızda usta elmas
    bulDosyalarCiz(); o.rozet = document.querySelectorAll('.bul-dosya-satir.bitti .bul-rozet').length;
    const paraOnce = save.para; let tekrar = 0;
    for (let a = 0; a < 5; a++) if (k.dy[0][a] < 3) { bulTekrar(0, a); await coz(); tekrar++; }
    o.tekrar = tekrar; o.tekrarPara = save.para - paraOnce; o.dodul2 = k.dodul[0]; o.elmasUsta = save.elmas; o.listeBos = k.liste.length;
    // f) gün serisi: ertesi gün çözünce 2, bir gün atlanınca 1'e döner
    window.__bulZamanKaydir = 86400e3; k = bulKayit(); k.kalp = 3; bulmacaAc(); o.zarfErtesi = k.liste.length; bulBasla(0); await coz(); o.seriErtesi = k.seri;
    window.__bulZamanKaydir = 86400e3 * 3; k = bulKayit(); k.kalp = 3; bulmacaAc(); bulBasla(0); await coz(); o.seriAtla = k.seri;
    window.__bulZamanKaydir = 0; bulKayit().gunZarf = bulGun();
    // g) yeni türler üç zorlukta kurulur ve çözülür
    o.yeni = {};
    BUL.FARK_HAZIR = true;
    for (const tur of ['hafiza', 'sirala', 'fark']) for (const z of ['kolay', 'orta', 'zor']) {
      k = bulKayit(); k.kalp = 3; k.hata = 0; k.liste = [];
      const b = bulmacaEkle(null, tur, z); bulmacaAc(); bulBasla(0);
      const a = _bulAktif; const say = tur === 'hafiza' ? a.kart.length : tur === 'sirala' ? a.sira.length : a.nokta.filter((q) => q.tur !== 'ortak').length;
      await coz(); o.yeni[tur + '-' + z] = say + ':' + (_bulAktif === null && k.liste.length === 0);
    }
    // h) hafıza: yanlış çift kapanır; serbest hak bitince hata sayılır
    k = bulKayit(); k.kalp = 3; k.hata = 0; k.liste = []; bulmacaEkle(null, 'hafiza', 'kolay'); bulmacaAc(); bulBasla(0);
    { const a = _bulAktif; const i0 = 0, i1 = a.kart.findIndex((q, i) => i > 0 && q !== a.kart[0]);
      document.querySelector(`[data-kart="${i0}"]`).click(); document.querySelector(`[data-kart="${i1}"]`).click();
      o.hafKilit = a.kilit; await bekle(900); o.hafKapandi = !document.querySelector('.bul-kart.acik') && !a.kilit; o.hafHata0 = k.hata;
      a.yanlis = a.serbest; document.querySelector(`[data-kart="${i0}"]`).click(); document.querySelector(`[data-kart="${i1}"]`).click(); o.hafHata1 = k.hata; }
    // i) sıralama: yanlış kontrol hata sayar; fark: boş yere dokunmak hata sayar
    k.hata = 0; k.liste = []; bulmacaEkle(null, 'sirala', 'orta'); bulmacaAc(); bulBasla(0); document.getElementById('bul-kontrol').click(); o.sirHata = k.hata;
    k.hata = 0; k.liste = []; bulmacaEkle(null, 'fark', 'orta'); bulmacaAc(); bulBasla(0); document.querySelector('.bul-fark-pano').click(); o.farkHata = k.hata;
    o.farkIki = document.querySelectorAll('.bul-fark-pano').length;
    bulmacaKapat();
    // j) ses dosyaları: BUL_SES'teki her sürüm yerinde
    o.sesEksik = [];
    for (const ad in BUL_SES) for (let n = 1; n <= BUL_SES[ad]; n++) { const r = await fetch(`sfx/oyun/${ad}-${n}.m4a`, { method: 'HEAD' }); if (!r.ok) o.sesEksik.push(ad + '-' + n); }
    o.gorselEksik = [];
    for (const g of ['bul-kart-arka', 'bul-kart-on', 'bul-yildiz', 'bul-yildiz-bos', 'bul-dosya', 'bul-rozet', ...[...Array(BUL.NESNE).keys()].map((n) => 'bul-nesne-' + n)]) { const r = await fetch(`gorsel/${g}.webp`, { method: 'HEAD' }); if (!r.ok) o.gorselEksik.push(g); }
  } catch (e) { o.hata = String(e && e.stack || e); }
  return o;
});
console.log(JSON.stringify(s));
sina('a) günün zarfı günde bir kez gelir, dosya 1 adım 1e bağlanır', () => { assert.equal(s.hata, undefined, s.hata); assert.equal(s.zarf1, 1); assert.equal(s.zarf2, 1); assert.equal(s.zarfD, 0); assert.equal(s.zarfA, 0); assert.ok(s.kartVar); assert.equal(s.bekleyen, 1); });
sina('b) dosya planı: ayrı türler, kolaydan zora', () => { assert.ok(s.planAyri); assert.equal(s.planZor, 'kolay,kolay,orta,orta,zor'); });
sina('c) hatasız çözüm 3 yıldız, 150 para, seri 1 ve 1 elmas, kutlamada yıldız', () => { assert.equal(s.yildiz1, 3); assert.equal(s.para1, 150); assert.equal(s.elmas1, 1); assert.equal(s.seri1, 1); assert.ok(s.kutlama); });
sina('d) beş adım bitince dosya kapanır: +1000 para, +25 elmas', () => { assert.equal([s.adim1, s.adim2, s.adim3, s.adim4].join(' '), '0:1 0:2 0:3 0:4'); assert.ok(s.dosyaBitti); assert.equal(s.dodul, 1); assert.equal(s.para5, 150 + 150 + 300 + 300 + 500 + 1000); assert.equal(s.elmas5, 26); assert.equal(s.seri5, 1); assert.equal(s.aktif, 1); });
sina('e) tekrar çözüm para vermez, yıldızı yükseltir, 15 yıldızda +25 elmas', () => { assert.equal(s.rozet, 1); assert.ok(s.tekrar >= 1); assert.equal(s.tekrarPara, 0); assert.equal(s.dodul2, 2); assert.equal(s.elmasUsta, 51); assert.equal(s.listeBos, 0); });
sina('f) gün serisi ertesi gün 2 olur, gün atlanınca 1e döner', () => { assert.equal(s.zarfErtesi, 1); assert.equal(s.seriErtesi, 2); assert.equal(s.seriAtla, 1); });
sina('g) hafıza, sıralama, fark bul üç zorlukta çözülür', () => { assert.deepEqual(s.yeni, { 'hafiza-kolay': '12:true', 'hafiza-orta': '16:true', 'hafiza-zor': '20:true', 'sirala-kolay': '3:true', 'sirala-orta': '4:true', 'sirala-zor': '5:true', 'fark-kolay': '3:true', 'fark-orta': '4:true', 'fark-zor': '5:true' }); });
sina('h) hafıza: yanlış çift kapanır, serbest hak bitince hata', () => { assert.ok(s.hafKilit); assert.ok(s.hafKapandi); assert.equal(s.hafHata0, 0); assert.equal(s.hafHata1, 1); });
sina('i) sıralamada yanlış kontrol ve fark bulda boş yer hata sayılır', () => { assert.equal(s.sirHata, 1); assert.equal(s.farkHata, 1); assert.equal(s.farkIki, 2); });
sina('j) ses dosyaları yerinde', () => assert.deepEqual(s.sesEksik, []));
sina('k) ChatGPT görselleri yerinde', () => assert.deepEqual(s.gorselEksik, []));
sina('l) sayfa hatası yok', () => assert.equal(hatalar.length, 0, hatalar.slice(0, 2).join(' | ')));
await b.close(); sunucu.close();
for (const x of sonuclar) console.log(x);
console.log(basarisiz ? `BUL3: ${sonuclar.length - basarisiz}/${sonuclar.length} — BAŞARISIZ` : `BUL3: ${sonuclar.length}/${sonuclar.length} geçti`);
process.exit(basarisiz ? 1 : 0);
