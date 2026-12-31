// Hayalet Avcıları ATL1 (7 Aralık 2026): avcı duruşlarını DERLEME ZAMANINDA atlasa yazar (kredisiz, yerel araç; Meshy/dış hizmet çağrısı yok).
// Oyunun KENDİ pişirme kodunu (www/uc-avci.js katmanPise: canlandır, kamera, ekranSinir) headless Chromium'da çalıştırır; görünüş canlı yolla birebir.
// Her avcı modeli (model anahtarı: kinkin, kinkin-2, kornet-3, bot ...) için iki tür katman:
//   * GÖVDE (silahsız): V0 tablosu = 16 yön × [yürüme 8 + bekleme 4] × nişansız/nişanlı (384) + özel duruşlar (sevinç 128, fanatik tekme 128);
//     ateş duruşları (16 yön × 2 kare) geri tepme gücü SINIFI başına ayrı tablo (gövde silahın gücüyle geri yatar; sınıf eşikleri SINIF);
//     yakın silahlı avcıda (veryi, kent: imza silah) nişanlı duruşlar için ayrıca YAKIN tablosu (kol yukarıda-geride tutuş).
//   * SİLAH (yalnız silah; gövde derinlik maskesi): her (model, silah) için aynı sıra numaralarıyla (384 + özel + 32 ateş). Silah, aynı kameradaki
//     gövde karesinin üstüne basılır; gövdenin arkasında kalan pikseller boştur. Silahlar: imza ("") + dükkân/efsane silahları.
// Çıktı (www/gorsel/atlas): avci-atlas.js (dizin: window.AVCI_ATLAS), m-<model>.js (model tabloları, taban64 Int16), m-<model>-g<N>.webp (gövde sayfaları),
// m-<model>-s-<silah>-<N>.webp (silah sayfaları). Kare dikdörtgenleri, çapa (ayak, zemin, taban noktaları, ölçek yüksekliği), kırpma kayması, namlu ucu.
// Belirlenimli (yazılım GL: SwiftShader; aynı girdi → aynı çıktı); model girdisi (GLB'ler, uc-avci.js, ayarlar, tepme gücü, kutu ölçüleri) değişmediyse
// o model atlanır (--zorla ile yeniden). BOYUT KURALI: www atlas toplamı --azami-mb (varsayılan 20) MB'ı aşacaksa HİÇBİR ŞEY YAZILMAZ, sayılar basılır (çıkış kodu 3).
// Kullanım:
//   node araclar/avci_atlas.mjs                              # basamak (a): kinkin + bot
//   node araclar/avci_atlas.mjs --model kornet,mark-2        # seçili modeller
//   node araclar/avci_atlas.mjs --hepsi                      # bütün avcı modelleri (sınır aşılırsa yazmaz)
//   --silah ,baloncuk,lazer    (virgülle; boş = imza)   --cikis <klasör>   --kalite 85   --zorla   --olc (yalnız ölç: www'ye yazma)
//   --gecici <klasör> (ara dosyalar; ortam değişkeni ATLAS_GECICI de olur)   --azami-mb 20
// Gerekenler: Node 20+, Playwright + Chromium (PLAYWRIGHT_MODULE, CHROMIUM), Python 3 + Pillow.
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WWW = path.join(KOK, 'www');
const arg = (ad, varsayilan) => { const i = process.argv.indexOf('--' + ad); return i < 0 ? varsayilan : (process.argv[i + 1] === undefined || process.argv[i + 1].startsWith('--') ? true : process.argv[i + 1]); };
const CIKIS = path.resolve(arg('cikis', path.join(WWW, 'gorsel', 'atlas')));
const GECICI = path.resolve(arg('gecici', process.env.ATLAS_GECICI || os.tmpdir()));
const KALITE = Number(arg('kalite', 85));
const AZAMI = Number(arg('azami-mb', 20)) * 1024 * 1024;
const OLC = arg('olc', false) === true;
const ZORLA = arg('zorla', false) === true;
const SEMA = 2; // şema 2: silah satırına 10. alan (ölçek çarpanı)
// Geri tepme gücü sınıfları: [en çok güç, gövde için temsil gücü]; oyunda game.js tepmeGucu(silah) ile sınıf seçilir (dizindeki sinif aynen okunur)
const SINIF = [[0.3, 0.22], [0.6, 0.45], [9, 0.9]];
const CONFIG = { sema: SEMA, boyut: 160, silahBoyut: 288, sRef: 0.7, sinif: SINIF, kalite: KALITE };
const DIR_SAY = 16;
const VARSAYILAN_MODEL = ['kinkin', 'bot'];

const { chromium } = await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs').href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4', '.ogg': 'audio/ogg', '.glb': 'model/gltf-binary' };
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 800, height: 600 } });
p.on('pageerror', (e) => console.log('SAYFA HATASI', e.message));
await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariAtlas', '0'); });
await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
await p.goto(`http://127.0.0.1:${sunucu.address().port}/index.html?atlas=0`, { waitUntil: 'load' });
await p.waitForFunction(() => typeof startGame === 'function' && !!window.UcAvci && window.UcAvci.hazir === true, null, { timeout: 60000 });

// ---- Modeller: model anahtarı → { charKey, costumeIdx } (aynı modeli kullanan ilk kostüm) ----
const tum = await p.evaluate(() => {
  const T = window.UcAvci._test, o = {};
  for (const k of [...Object.keys(CHARACTERS), 'bot']) {
    const n = k === 'bot' ? 1 : (COSTUMES[k] || []).length;
    for (let i = 0; i < n; i++) { const m = T.modelAnahtar(k, i); if (!o[m]) o[m] = { charKey: k, costumeIdx: i }; }
  }
  return { modeller: o, silahlar: Object.keys(GUNS) };
});
let istenen = arg('hepsi', false) === true ? Object.keys(tum.modeller) : String(arg('model', VARSAYILAN_MODEL.join(','))).split(',').filter(Boolean);
for (const m of istenen) if (!tum.modeller[m]) { console.error('bilinmeyen model: ' + m + ' (var: ' + Object.keys(tum.modeller).join(', ') + ')'); process.exit(2); }
const silahArg = arg('silah', null);
function silahlar(m) {
  if (typeof silahArg === 'string') return silahArg.split(',').map((s) => s.trim());
  return tum.modeller[m].charKey === 'bot' ? [''] : ['', ...tum.silahlar]; // bot yalnız imza (kinkin tabancası) kullanır
}
function ozeller(m) { // özel duruşlar: sevinç (oyuncu avcıları), tekme (yalnız fanatik; Tornado Tekme gücü)
  const k = tum.modeller[m].charKey;
  return k === 'bot' ? [] : (k === 'fanatik' ? ['sevinc', 'tekme'] : ['sevinc']);
}
const yakinMi = (m) => ['veryi', 'kent'].includes(tum.modeller[m].charKey);

// ---- Sıra numaraları (oyundaki www/avci-atlas.js ile aynı) ----
const ordTaban = (d, ni, poz, k) => d * 24 + ni * 12 + (poz === 'walk' ? k : 8 + k);
const ordOzel = (ozel, ad, d, k) => 384 + ozel.indexOf(ad) * 128 + d * 8 + k;
const ordAtis = (ozel, d, k) => 384 + ozel.length * 128 + d * 2 + k;

// ---- Üretim ----
const gecici = fs.mkdtempSync(path.join(GECICI, 'avci-atlas-'));
const aday = path.join(gecici, 'cikis'); fs.mkdirSync(aday, { recursive: true });
const dizinYolu = path.join(CIKIS, 'avci-atlas.js');
function dizinOku() {
  if (!fs.existsSync(dizinYolu)) return { s: SEMA, boyut: CONFIG.boyut, sinif: SINIF, m: {} };
  const t = fs.readFileSync(dizinYolu, 'utf8');
  return JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1));
}
const dizin = dizinOku();
dizin.s = SEMA; dizin.boyut = CONFIG.boyut; dizin.sinif = SINIF;
const sha = (...parcalar) => { const h = crypto.createHash('sha1'); for (const x of parcalar) h.update(x); return h.digest('hex').slice(0, 10); };
const dosya = (yol) => (fs.existsSync(yol) ? fs.readFileSync(yol) : Buffer.from('yok'));
const r16 = (v) => Math.round(v * 16);
const pk = (dizi) => Buffer.from(new Int16Array(dizi).buffer).toString('base64');
const slug = (g) => (g === '' ? 'imza' : g);

async function sahneHazirla(m) {
  const { charKey, costumeIdx } = tum.modeller[m];
  await p.evaluate(async ({ charKey, costumeIdx, guns }) => {
    const T = window.UcAvci._test;
    T.rigAl(charKey, costumeIdx, '');
    for (let i = 0; i < 400 && !T.modelHazir(charKey, costumeIdx); i++) await new Promise((r) => setTimeout(r, 100));
    if (!T.modelHazir(charKey, costumeIdx)) throw new Error('model yüklenemedi: ' + charKey + ' ' + costumeIdx);
    for (const g of ['baloncuk', ...guns]) T.rigAl(charKey, costumeIdx, g);
    await T.silahBekle();
    await new Promise((r) => setTimeout(r, 300));
  }, { charKey, costumeIdx, guns: silahlar(m) });
}
// Duruş listesindeki her kareyi pişirir (sayfada); PNG olarak dosyaya yazar. is: { tur: govde|silah, gun (rig), tepGuc, liste: [{id, d, poz, k, ni, zoom}] }
async function pisir(m, is, klasor) {
  const { charKey, costumeIdx } = tum.modeller[m];
  fs.mkdirSync(klasor, { recursive: true });
  const sonuc = {};
  const PARCA = 64;
  for (let i = 0; i < is.liste.length; i += PARCA) {
    const dilim = is.liste.slice(i, i + PARCA);
    const r = await p.evaluate(({ charKey, costumeIdx, is, dilim }) => {
      const T = window.UcAvci._test, out = [];
      for (const f of dilim) {
        const o = { katman: is.tur, tepGuc: is.tepGuc };
        if (f.zoom) o.zoom = f.zoom;
        const a = T.katmanPise(charKey, costumeIdx, is.gun, f.d, f.poz, f.k, f.ni, o);
        if (!a) throw new Error('rig yok');
        const r = { id: f.id, bos: !!a.bos, w: a.w || 0, h: a.h || 0, ox: a.ox || 0, oy: a.oy || 0, zoom: a.zoom, ayakX: a.ayakX, altPx: a.altPx, izH: a.izH,
          tabanSag: a.tabanSag, tabanSol: a.tabanSol, namlu: a.namlu, png: a.canvas ? a.canvas.toDataURL('image/png') : null };
        if (is.canli) { const c = T.canliPise(charKey, costumeIdx, is.gun, f.d, f.poz, f.k, f.ni, 160); r.canliIzH = c.izH; r.canliZoom = c.zoom; } // canlı yolun (silah dahil) ölçeği
        out.push(r);
      }
      return out;
    }, { charKey, costumeIdx, is, dilim });
    for (const k of r) {
      if (k.png) fs.writeFileSync(path.join(klasor, k.id.replace(/[^\w.-]/g, '_') + '.png'), Buffer.from(k.png.split(',')[1], 'base64'));
      delete k.png; sonuc[k.id] = k;
    }
  }
  return sonuc;
}
function paketle(ad, klasor, idler) {
  const girdi = path.join(klasor, 'girdi-' + ad + '.json');
  fs.writeFileSync(girdi, JSON.stringify({ cikis: aday, ad, kalite: KALITE, sayfaBoyut: 2048, bosluk: 2,
    kareler: idler.map((id) => ({ id, png: path.join(klasor, id.replace(/[^\w.-]/g, '_') + '.png') })) }));
  const r = spawnSync(process.env.PYTHON || 'python', ['-I', path.join(KOK, 'araclar', 'avci_atlas_paketle.py'), girdi], { encoding: 'utf8', maxBuffer: 1 << 28 });
  if (r.status !== 0) throw new Error('paketleyici: ' + (r.stderr || r.stdout));
  return JSON.parse(r.stdout);
}

const rapor = { modeller: {}, sure: {} };
let toplamYeni = 0;
for (const m of istenen) {
  const t0 = Date.now();
  const { charKey, costumeIdx } = tum.modeller[m];
  const guns = silahlar(m), ozel = ozeller(m), yakin = yakinMi(m);
  // Girdi özeti: model ve silah GLB'leri, uc-avci.js, ayarlar, oyunun tepme gücü ve kutu ölçüsü
  const glbler = [path.join(WWW, 'model', 'avci-' + m + '.glb'), path.join(WWW, 'model', 'silah-k-' + charKey + '.glb'), ...['baloncuk', 'lazer', 'yesil', 'pompali', 'bazuka'].map((g) => path.join(WWW, 'model', 'silah-' + g + '.glb'))];
  await sahneHazirla(m);
  const oyun = await p.evaluate(({ charKey, costumeIdx, guns }) => ({ tepme: guns.map((g) => tepmeGucu(g)), kk: window.UcAvci._test.karakterKutu(charKey, costumeIdx) }), { charKey, costumeIdx, guns });
  // Girdi özeti: GLB dosyaları + ayarlar + oyunun tepme gücü/kutu ölçüsü + 6 deneme karesinin piksel özeti (kod ya da kamera değişirse görünüş değişir)
  const dene = await p.evaluate(({ charKey, costumeIdx, guns }) => {
    const T = window.UcAvci._test, o = [];
    for (const [g, tur, d, poz, k, ni] of [['baloncuk', 'govde', 0, 'idle', 0, false], ['baloncuk', 'govde', 5, 'walk', 3, true], ['baloncuk', 'govde', 11, 'shoot', 1, true], [guns[0], 'silah', 0, 'idle', 0, false], [guns[0], 'silah', 5, 'walk', 3, true], [guns[0], 'silah', 11, 'shoot', 1, true]]) {
      const a = T.katmanPise(charKey, costumeIdx, g, d, poz, k, ni, { katman: tur });
      o.push(a && a.canvas ? a.canvas.toDataURL('image/png') : 'bos');
    }
    return o;
  }, { charKey, costumeIdx, guns });
  const hash = sha(...glbler.map(dosya), ...dene, JSON.stringify({ CONFIG, guns, ozel, yakin, oyun }));
  const eski = dizin.m[m];
  if (!ZORLA && eski && eski.h === hash && fs.existsSync(path.join(CIKIS, 'm-' + m + '.js'))) { console.log(`[${m}] değişmedi (${hash}), atlandı`); rapor.modeller[m] = { atlandi: true, ...eski }; continue; }
  console.log(`[${m}] üretiliyor: ${guns.length} silah, özel ${ozel.join('+') || '-'}${yakin ? ', yakın tutuş' : ''}`);
  const klasor = path.join(gecici, 'm-' + m); fs.mkdirSync(klasor, { recursive: true });
  const gucler = oyun.tepme;
  const sinifAl = (g) => SINIF.findIndex(([mx]) => g <= mx);
  const gunSinif = {}; guns.forEach((g, i) => { gunSinif[g] = sinifAl(gucler[i]); });
  // --- Gövde tabloları ---
  const gListe = [], gMeta = {};
  const tabanListe = () => { const l = []; for (let d = 0; d < DIR_SAY; d++) for (const ni of [0, 1]) { for (let k = 0; k < 8; k++) l.push({ ord: ordTaban(d, ni, 'walk', k), d, poz: 'walk', k, ni: !!ni }); for (let k = 0; k < 4; k++) l.push({ ord: ordTaban(d, ni, 'idle', k), d, poz: 'idle', k, ni: !!ni }); } return l; };
  const ozelListe = () => { const l = []; for (const ad of ozel) for (let d = 0; d < DIR_SAY; d++) for (let k = 0; k < 8; k++) l.push({ ord: ordOzel(ozel, ad, d, k), d, poz: 'ozel:' + ad, k, ni: false }); return l; };
  const atisListe = () => { const l = []; for (let d = 0; d < DIR_SAY; d++) for (let k = 0; k < 2; k++) l.push({ ord: ordAtis(ozel, d, k), a: d * 2 + k, d, poz: 'shoot', k, ni: true }); return l; };
  const govdeGun = yakin ? 'baloncuk' : 'baloncuk';  // gövde katmanında silah gizli; yakın tutuş ayrı tabloda
  const v0 = [...tabanListe(), ...ozelListe()].map((f) => ({ ...f, id: 'g0:' + f.ord }));
  const gov = await pisir(m, { tur: 'govde', gun: govdeGun, tepGuc: undefined, liste: v0 }, path.join(klasor, 'g'));
  const gIdler = Object.keys(gov);
  // ateş sınıfları (yalnız kullanılan sınıflar)
  const kullanilanSinif = [...new Set(guns.filter((g) => !(yakin && g === '')).map((g) => gunSinif[g]))].sort();
  const shGov = {};
  for (const c of kullanilanSinif) {
    const l = atisListe().map((f) => ({ ...f, id: 'sh' + c + ':' + f.a }));
    Object.assign(shGov, await pisir(m, { tur: 'govde', gun: govdeGun, tepGuc: SINIF[c][1], liste: l }, path.join(klasor, 'g')));
  }
  let ybGov = {}, ysGov = {};
  if (yakin && guns.includes('')) { // veryi/kent imza silahı: nişanlı duruşlar yakın tutuşla (rig silah anahtarı boş)
    const yb = tabanListe().filter((f) => f.ni).map((f) => ({ ...f, id: 'yb:' + f.d * 12 + (f.poz === 'walk' ? f.k : 8 + f.k) }));
    ybGov = await pisir(m, { tur: 'govde', gun: '', tepGuc: undefined, liste: yb }, path.join(klasor, 'g'));
    const ys = atisListe().map((f) => ({ ...f, id: 'ys:' + f.a }));
    ysGov = await pisir(m, { tur: 'govde', gun: '', tepGuc: undefined, liste: ys }, path.join(klasor, 'g'));
  }
  const hepsiG = { ...gov, ...shGov, ...ybGov, ...ysGov };
  const gerekli = Object.keys(hepsiG).filter((id) => !hepsiG[id].bos);
  const gp = paketle('m-' + m + '-g', path.join(klasor, 'g'), gerekli);
  const govTablo = (idler) => pk(idler.flatMap((id) => { const k = hepsiG[id], y = gp.yer[id]; if (!y) return new Array(14).fill(0);
    return [y[0], y[1], y[2], y[3], y[4], k.ox, k.oy, r16(k.ayakX), r16(k.altPx), r16(k.izH), r16(k.tabanSag.x), r16(k.tabanSag.y), r16(k.tabanSol.x), r16(k.tabanSol.y)]; }));
  const veri = { s: SEMA, ozel, yakin, silah: guns, g: { y: gp.sayfalar.map((s) => s.dosya), a: govTablo(v0.map((f) => f.id)), sh: {}, yb: null, ys: null }, k: {} };
  for (const c of kullanilanSinif) veri.g.sh[c] = govTablo(atisListe().map((f) => 'sh' + c + ':' + f.a));
  if (yakin && guns.includes('')) {
    veri.g.yb = govTablo(tabanListe().filter((f) => f.ni).map((f) => 'yb:' + f.d * 12 + (f.poz === 'walk' ? f.k : 8 + f.k)));
    veri.g.ys = govTablo(atisListe().map((f) => 'ys:' + f.a));
  }
  let bayt = gp.sayfalar.reduce((a, s) => a + s.bayt, 0);
  const ozetSayfa = [{ ad: 'govde', kare: gerekli.length, piksel: gp.piksel, doluluk: gp.doluluk, ozdes: gp.ozdes, sayfa: gp.sayfalar.map((s) => ({ dosya: s.dosya, bayt: s.bayt, kip: s.kip, kayipsiz: s.kayipsizBayt, kayipli: s.kayipliBayt })) }];
  // --- Silah tabloları ---
  const govKaydi = (g, f) => { // silah karesinin birleşeceği gövde kaydı (aynı kamera yakınlaşması, aynı ölçek)
    let id;
    if (f.poz === 'shoot') id = yakin && g === '' ? 'ys:' + f.a : 'sh' + gunSinif[g] + ':' + f.a;
    else if (f.poz.startsWith('ozel:')) id = 'g0:' + f.ord;
    else id = yakin && g === '' && f.ni ? 'yb:' + f.d * 12 + (f.poz === 'walk' ? f.k : 8 + f.k) : 'g0:' + f.ord;
    return hepsiG[id];
  };
  for (const g of guns) {
    const l = [...tabanListe(), ...ozelListe(), ...atisListe()].map((f) => ({ ...f, id: String(f.ord), zoom: govKaydi(g, f).zoom }));
    const sg = await pisir(m, { tur: 'silah', gun: g, tepGuc: undefined, liste: l, canli: true }, path.join(klasor, 's-' + slug(g)));
    const idler = Object.keys(sg).filter((id) => !sg[id].bos);
    const sp = idler.length ? paketle('m-' + m + '-s-' + slug(g) + '-', path.join(klasor, 's-' + slug(g)), idler) : { sayfalar: [], yer: {}, piksel: 0, doluluk: 0, ozdes: 0 };
    // Ölçek çarpanı: canlı yolda kare ölçeği silahı da içeren sınır kutusundan türer (uzun silah/asa kaldırılınca avcı biraz küçülür, yüzde -14..+7).
    // Atlas gövdesi silahsız ölçülür; çarpan = canlı ekran ölçeği / atlas ekran ölçeği = (izH_gövde / izH_canlı) · (zoom_canlı / zoom_gövde), ×4096
    const tablo = pk(l.flatMap((f) => { const k = sg[f.id], y = sp.yer[f.id], gk = govKaydi(g, f);
      const oc = Math.round(4096 * (gk.izH / k.canliIzH) * (k.canliZoom / gk.zoom));
      return y ? [y[0], y[1], y[2], y[3], y[4], k.ox, k.oy, r16(k.namlu.x), r16(k.namlu.y), oc] : [0, 0, 0, 0, 0, 0, 0, r16(k.namlu.x), r16(k.namlu.y), oc]; }));
    veri.k[g] = { y: sp.sayfalar.map((s) => s.dosya), a: tablo };
    bayt += sp.sayfalar.reduce((a, s) => a + s.bayt, 0);
    ozetSayfa.push({ ad: 'silah:' + slug(g), kare: idler.length, bos: l.length - idler.length, piksel: sp.piksel, doluluk: sp.doluluk, ozdes: sp.ozdes, sayfa: sp.sayfalar.map((s) => ({ dosya: s.dosya, bayt: s.bayt, kip: s.kip, kayipsiz: s.kayipsizBayt, kayipli: s.kayipliBayt })) });
  }
  const js = 'window.AVCI_ATLAS_M(' + JSON.stringify(m) + ',' + JSON.stringify(veri) + ');\n';
  fs.writeFileSync(path.join(aday, 'm-' + m + '.js'), js);
  bayt += Buffer.byteLength(js);
  toplamYeni += bayt;
  dizin.m[m] = { h: hash, silah: guns, ozel, yakin, bayt };
  rapor.modeller[m] = { bayt, ozet: ozetSayfa };
  rapor.sure[m] = Math.round((Date.now() - t0) / 1000);
  console.log(`[${m}] ${(bayt / 1048576).toFixed(2)} MB, ${rapor.sure[m]} sn`);
  for (const o of ozetSayfa) console.log(`    ${o.ad.padEnd(16)} ${String(o.kare).padStart(4)} kare${o.bos ? ' (+' + o.bos + ' boş)' : ''}, ${(o.piksel / 1e6).toFixed(2)} Mpx, doluluk ${o.doluluk}, özdeş ${o.ozdes}; ` +
    o.sayfa.map((x) => `${x.dosya} ${(x.bayt / 1024).toFixed(0)} KB ${x.kip} (kayıpsız ${(x.kayipsiz / 1024).toFixed(0)}, kayıplı ${(x.kayipli / 1024).toFixed(0)})`).join('; '));
}
await b.close(); sunucu.close();

// ---- Yazma: sınır denetimi ----
const dizinJs = 'window.AVCI_ATLAS=' + JSON.stringify({ s: dizin.s, boyut: dizin.boyut, sinif: dizin.sinif, m: Object.fromEntries(Object.keys(dizin.m).sort().map((k) => [k, dizin.m[k]])) }) + ';\n';
const eskiToplam = Object.entries(dizin.m).reduce((a, [k, v]) => a + (istenen.includes(k) && !rapor.modeller[k]?.atlandi ? 0 : (v.bayt || 0)), 0);
const yeniToplam = eskiToplam + toplamYeni;
console.log(`\nToplam atlas (disk): ${(yeniToplam / 1048576).toFixed(2)} MB (bu koşuda ${(toplamYeni / 1048576).toFixed(2)} MB yeni; sınır ${(AZAMI / 1048576).toFixed(0)} MB)`);
fs.writeFileSync(path.join(gecici, 'rapor.json'), JSON.stringify(rapor, null, 1));
if (OLC) { console.log('--olc: www\'ye yazılmadı. Çıktı: ' + aday + '  Rapor: ' + path.join(gecici, 'rapor.json')); process.exit(0); }
if (yeniToplam > AZAMI) {
  console.log('SINIR AŞILDI: hiçbir şey yazılmadı. Aday çıktı: ' + aday + '  Rapor: ' + path.join(gecici, 'rapor.json'));
  process.exit(3);
}
fs.mkdirSync(CIKIS, { recursive: true });
for (const m of istenen) {
  if (rapor.modeller[m]?.atlandi) continue;
  // eski dosyaları sil (yerinde yenileme)
  for (const f of fs.readdirSync(CIKIS)) if (f === 'm-' + m + '.js' || f.startsWith('m-' + m + '-g') || f.startsWith('m-' + m + '-s-')) fs.rmSync(path.join(CIKIS, f));
  for (const f of fs.readdirSync(aday)) if (f === 'm-' + m + '.js' || f.startsWith('m-' + m + '-g') || f.startsWith('m-' + m + '-s-')) fs.copyFileSync(path.join(aday, f), path.join(CIKIS, f));
}
fs.writeFileSync(dizinYolu, dizinJs);
console.log('Yazıldı: ' + CIKIS);
fs.rmSync(gecici, { recursive: true, force: true });
