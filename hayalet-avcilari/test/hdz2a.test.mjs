// HDZ2a: harita yamasının eksikleri (F) ve yerel düzenleyici sunucusu (E).
// F: market/ev, sandık, ülke canlı donatısı, hayvan için taşı/sil/ekle ve yeniden kurulumda kalıcılık; yuva canlıları yuvayla yeniden kurulur.
// E: araclar/harita-duzenleyici.mjs alt süreç; __sunucu, kaydet (dosya + liste), geçersiz anahtar ve yol, boş yama.
// www/harita-yama/tur-TR.json ve liste.json sınama sonunda eski hâline getirilir. Çalıştırma: node test/hdz2a.test.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const YAMA = path.join(KOK, 'www', 'harita-yama');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const sonuc = [], hatalar = [];
const s = (ad, ok) => sonuc.push([ad, !!ok]);

// eski hâl
const dizinVardi = fs.existsSync(YAMA), yedek = {};
for (const ad of ['tur-TR.json', 'liste.json']) { const f = path.join(YAMA, ad); yedek[ad] = fs.existsSync(f) ? fs.readFileSync(f) : null; }
function geriGetir() {
  for (const [ad, icerik] of Object.entries(yedek)) {
    const f = path.join(YAMA, ad);
    if (icerik === null) fs.rmSync(f, { force: true }); else fs.writeFileSync(f, icerik);
  }
  if (!dizinVardi) { try { fs.rmdirSync(YAMA); } catch { /* boş değil */ } }
}
const geriGeldi = () => Object.entries(yedek).every(([ad, icerik]) => {
  const f = path.join(YAMA, ad);
  return icerik === null ? !fs.existsSync(f) : fs.existsSync(f) && fs.readFileSync(f).equals(icerik);
});

let surec = null;
function sunucuBaslat() {
  return new Promise((coz, red) => {
    surec = spawn(process.execPath, [path.join(KOK, 'araclar', 'harita-duzenleyici.mjs'), '--acma', '--port', '8765'], { stdio: ['ignore', 'pipe', 'pipe'] });
    let cikti = '';
    const zaman = setTimeout(() => red(new Error('sunucu başlamadı: ' + cikti)), 15000);
    surec.stdout.on('data', (d) => { cikti += d; const m = /127[.]0[.]0[.]1:([0-9]+)/.exec(cikti); if (m) { clearTimeout(zaman); coz(Number(m[1])); } });
    surec.stderr.on('data', (d) => { cikti += d; });
    surec.on('exit', (k) => { clearTimeout(zaman); red(new Error('sunucu çıktı ' + k + ': ' + cikti)); });
  });
}
function istek(port, yontem, yol, govde) {
  return new Promise((coz) => {
    const q = http.request({ host: '127.0.0.1', port, method: yontem, path: yol, headers: govde !== undefined ? { 'content-type': 'application/json' } : {} }, (r) => {
      let v = '';
      r.on('data', (d) => { v += d; });
      r.on('end', () => { let j = null; try { j = JSON.parse(v); } catch { j = null; } coz({ kod: r.statusCode, tur: r.headers['content-type'] || '', j }); });
    });
    q.on('error', () => coz({ kod: 0, tur: '', j: null }));
    if (govde !== undefined) q.write(typeof govde === 'string' ? govde : JSON.stringify(govde));
    q.end();
  });
}

const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
try {
  const port = await sunucuBaslat();
  s(`sunucu başladı ve adresini yazdı (${port})`, port >= 8765);
  const g0 = await istek(port, 'GET', '/harita-yama/__sunucu');
  s('GET /harita-yama/__sunucu → {ok:true}', g0.kod === 200 && g0.j && g0.j.ok === true);
  const g1 = await istek(port, 'GET', '/index.html');
  s('www sunuluyor (index.html, text/html)', g1.kod === 200 && g1.tur.startsWith('text/html'));
  const g2 = await istek(port, 'GET', '/..%2faraclar%2fharita-duzenleyici.mjs');
  s(`www dışına çıkan yol reddedildi (${g2.kod})`, g2.kod === 403);

  // ---------- F: harita yaması ----------
  const p = await b.newPage({ viewport: { width: 844, height: 390 } });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(() => {
    localStorage.setItem('hayaletAvcilariDil', 'tr');
    localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
    window.__trBaslat = () => {
      online.mode = null;
      const enCok = typeof ULKE_SAYISI === 'number' ? ULKE_SAYISI : 60;
      let n = 1;
      while (n < enCok && ulkeSirada(n).kod !== 'TR') n++;
      startGame({ tur: true, ulke: n });
      game.paused = true; game.bot = null;
      return haritaYamaAnahtari();
    };
    window.__bosYerler = (adet, yari) => {
      const r = game.player.r, out = [];
      const bos = (cx, cy) => {
        if (out.some((q) => Math.hypot(q.x - cx, q.y - cy) < yari * 2 + 60)) return false;
        for (let y = cy - yari; y <= cy + yari; y += 10) for (let x = cx - yari; x <= cx + yari; x += 10) if (collidesWalls(x, y, r) || collidesWaters(x, y, r)) return false;
        return true;
      };
      for (const z of game._yolculukDuzen.zones) for (let y = 200; y <= game.worldH - 200; y += 40) for (let x = z.x0 + 240; x <= z.gate.x0 - 280; x += 40) {
        if (out.length >= adet) return out;
        if (bos(x, y)) out.push({ x, y });
      }
      return out;
    };
  });
  await p.route((u) => /gstatic|googleapis|firebase|googlesyndication|doubleclick/.test(u.href), (r) => r.abort());
  await p.route((u) => u.href.includes('harita-yama/liste.json'), (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"anahtarlar":[]}' }));
  const hazir = () => p.waitForFunction(() => typeof startGame === 'function' && !!window.HaritaYama && typeof ulkeSirada === 'function', null, { timeout: 20000 });
  await p.goto(`http://127.0.0.1:${port}/index.html`, { waitUntil: 'load' });
  await hazir();

  const r = await p.evaluate(() => {
    localStorage.removeItem('hyama:tur-TR');
    const o = { anahtar: __trBaslat() };
    const yer = __bosYerler(6, 70);
    o.yer = yer.length;
    const L = () => HaritaYama.nesneler();
    const bul = (tur, k) => L().find((n) => n.tur === tur && String(n.kimlik) === String(k));
    const konum = (n) => (n ? { k: n.kimlik, x: n.x, y: n.y } : null);
    const kat = HaritaYama.katalog('TR');
    const oge = (grup) => { const g = kat.find((q) => q.grup === grup && q.ogeler.length); return g && g.ogeler[0]; };
    const tasiDene = (n) => {
      for (const [dx, dy] of [[60, 0], [-60, 0], [0, 60], [0, -60], [80, 80], [-80, -80], [40, -40]]) if (HaritaYama.tasi(n.tur, n.kimlik, n.x + dx, n.y + dy)) return bul(n.tur, n.kimlik);
      return null;
    };
    // ev → market
    const ev = L().find((n) => n.tur === 'ev');
    if (ev) {
      const kapi0 = game.ev.kapi ? game.ev.kapi.x : null;
      const t = tasiDene(ev);
      o.evTasi = !!t && (t.x !== ev.x || t.y !== ev.y) && !!game.ev.kapi && game.ev.kapi.x !== kapi0;
      o.evSil = HaritaYama.sil('ev', ev.kimlik) && !game.ev;
    }
    o.marketKatalog = kat.some((g) => g.ogeler.some((q) => q.katalog === 'market' && q.tur === 'ev'));
    const m = yer[0] ? HaritaYama.ekle('ev', 'market', yer[0].x, yer[0].y, 1) : null;
    o.marketEkle = !!m && !!game.ev && game.ev.market === true && !!game.ev.marketK;
    o.ikinciEvYok = !!yer[1] && HaritaYama.ekle('ev', 'ev', yer[1].x, yer[1].y, 1) === null;
    if (m) { const n = bul('ev', m.kimlik); o.market = konum(n && HaritaYama.tasi('ev', m.kimlik, n.x + 40, n.y) ? bul('ev', m.kimlik) : n); }
    if (game.ev && game.ev.kapi) {
      game.player.x = game.ev.kapi.x; game.player.y = game.ev.kapi.y;
      if (typeof _evGuncelle === 'function') _evGuncelle(1, game.player, true); else marketAc();
      o.magaza = marketAcikMi() && document.getElementById('screen-shop').classList.contains('market-acik');
      marketKapat();
      game.paused = true;
    }
    // sandık
    const sd = L().filter((n) => n.tur === 'sandik');
    o.sandikVar = sd.length;
    if (sd[0]) o.sandikTasi = konum(tasiDene(sd[0]));
    if (sd[1] && HaritaYama.sil('sandik', sd[1].kimlik)) o.sandikSil = sd[1].kimlik;
    const se = yer[2] ? HaritaYama.ekle('sandik', 'sandik', yer[2].x, yer[2].y, 1) : null;
    o.sandikEkle = se && konum(bul('sandik', se.kimlik));
    o.sandikSay = (game.sandiklar || []).length;
    // ülke canlı donatısı
    const cl = L().filter((n) => n.tur === 'canli');
    o.canliVar = cl.length;
    if (cl[0]) o.canliTasi = konum(tasiDene(cl[0]));
    if (cl[1] && HaritaYama.sil('canli', cl[1].kimlik)) o.canliSil = cl[1].kimlik;
    const co = oge('Hareketli objeler');
    const ce = co && yer[3] ? HaritaYama.ekle(co.tur, co.katalog, yer[3].x, yer[3].y, 1) : null;
    o.canliEkle = ce && konum(bul('canli', ce.kimlik));
    o.canliSay = (game._ulkeDonatilar || []).length;
    // hayvan
    const hv = L().filter((n) => n.tur === 'hayvan');
    o.hayvanVar = hv.length;
    if (hv[0]) { const t = tasiDene(hv[0]); o.hayvanTasi = t && { x: Math.round(t.x), y: Math.round(t.y) }; }
    o.hayvanSil = !!hv[1] && HaritaYama.sil('hayvan', hv[1].kimlik) && !HY.liste.includes(hv[1].ref);
    const ho = oge('Hayvanlar');
    const he = ho && yer[4] ? HaritaYama.ekle(ho.tur, ho.katalog, yer[4].x, yer[4].y, 1) : null;
    o.hayvanEkle = !!he && !!bul('hayvan', he.kimlik);
    o.hayvanSay = HY.liste.length;
    o.hayvanAnlik = JSON.stringify(HaritaYama.turler.hayvan.anlikAl());
    // yuva canlıları yuvayla yeniden kurulur
    const yv = L().find((n) => n.tur === 'yuva' && !n.kilitli);
    if (yv && typeof yuvaCanliDurum === 'function') {
      yuvaCanliDurum(yv.ref, game.yuvalar.indexOf(yv.ref));
      const once = YC.durumlar.has(yv.ref);
      o.yuvaCanli = once && !!tasiDene(yv) && !YC.durumlar.has(yv.ref);
    }
    const y = HaritaYama.yamaAl();
    o.yamaHayvan = Array.isArray(y.ayar.hayvan) && !y.tasi.concat(y.sil, y.ekle).some((q) => q.tur === 'hayvan');
    o.kaydet = HaritaYama.kaydet();
    // HDZ düzeltme 3 (kayıttan sonra, yerel yamaya yazılmaz): büyük su kaydırılır, üst üste taşıma serbest, köprü geçidi ve kilitli reddedilir
    const kutu = (w, h, x, y) => ({ x0: x - w / 2, x1: x + w / 2, y0: y - h / 2, y1: y + h / 2 });
    const kesis = (p, q) => p.x0 < q.x1 && p.x1 > q.x0 && p.y0 < q.y1 && p.y1 > q.y0;
    const yasak = L().filter((n) => n.tur === 'kopru' || n.tur === 'arena').map((n) => kutu(n.w + 200, n.h + 200, n.x, n.y));
    const serbest = (n, x, y) => !yasak.some((q) => kesis(kutu(n.w, n.h, x, y), q));
    const su = L().filter((n) => n.tur === 'su').sort((a, c) => c.w * c.h - a.w * a.h)[0];
    o.suVar = su ? Math.round(su.w) + 'x' + Math.round(su.h) : '-';
    if (su) {
      const ic = (x, y) => x - su.w / 2 >= 30 && x + su.w / 2 <= game.worldW - 30 && y - su.h / 2 >= 30 && y + su.h / 2 <= game.worldH - 30;
      const yon = [[100, 0], [-100, 0], [0, 100], [0, -100]].find(([dx, dy]) => ic(su.x + dx, su.y + dy) && serbest(su, su.x + dx, su.y + dy));
      if (yon) {
        const ok = HaritaYama.tasi('su', su.kimlik, su.x + yon[0], su.y + yon[1]), t = bul('su', su.kimlik);
        o.suKaydir = ok && !!t && Math.abs(t.x - su.x - yon[0]) < 1 && Math.abs(t.y - su.y - yon[1]) < 1;
        const ob = t ? ['sandik', 'duvar', 'donati'].map((tur) => L().find((n) => n.tur === tur && !n.kilitli && n.w <= t.w && n.h <= t.h)).find(Boolean) : null;
        if (ob) {
          const ok2 = HaritaYama.tasi(ob.tur, ob.kimlik, t.x, t.y), u = bul(ob.tur, ob.kimlik);
          o.ustUste = ok2 && !!u && Math.abs(u.x - t.x) < 1 && Math.abs(u.y - t.y) < 1;
        }
      }
    }
    const kp = L().find((n) => n.tur === 'kopru'), z0 = game._yolculukDuzen && game._yolculukDuzen.zones[0];
    const hedef = kp ? { x: kp.x, y: kp.y } : (z0 && z0.gate ? { x: ((z0.gecitSol != null ? z0.gecitSol : z0.gate.x0) + (z0.gecitSag != null ? z0.gecitSag : z0.gate.x1)) / 2, y: game.worldH / 2 } : null);
    const gn = L().find((n) => n.tur === 'sandik') || L().find((n) => n.tur === 'duvar' && !n.kilitli);
    if (hedef && gn) {
      const ok3 = HaritaYama.tasi(gn.tur, gn.kimlik, hedef.x, hedef.y), v = bul(gn.tur, gn.kimlik);
      o.gecitRed = !ok3 && HaritaYama.sonRed === 'gecit' && !!v && Math.abs(v.x - gn.x) < 1 && Math.abs(v.y - gn.y) < 1;
    }
    o.kilitRed = HaritaYama.tasi('sinir', 0, 500, 500) === false && HaritaYama.sonRed === 'kilitli';
    return o;
  });
  s(`TR haritası ve boş yerler (${r.anahtar}, ${r.yer})`, r.anahtar === 'tur-TR' && r.yer >= 5);
  s('ev taşındı (kapı da yeni yerde)', r.evTasi);
  s('ev silindi', r.evSil);
  s('katalogda Market var', r.marketKatalog);
  s('market eklendi (ev.market, marketK)', r.marketEkle);
  s('haritada ikinci ev eklenmez', r.ikinciEvYok);
  s('market kapısında mağaza açıldı', r.magaza);
  s(`sandık taşındı (${r.sandikVar} sandık)`, !!r.sandikTasi);
  s('sandık silindi', r.sandikVar < 2 || r.sandikSil != null);
  s('sandık eklendi', !!r.sandikEkle);
  s(`ülke canlı donatısı taşındı (${r.canliVar})`, !!r.canliTasi);
  s('ülke canlı donatısı silindi', r.canliVar < 2 || r.canliSil != null);
  s('katalogdan ülke canlı donatısı eklendi', !!r.canliEkle);
  s(`hayvan taşındı (${r.hayvanVar} hayvan)`, !!r.hayvanTasi);
  s('hayvan silindi', r.hayvanVar < 2 || r.hayvanSil);
  s('katalogdan hayvan eklendi', r.hayvanEkle);
  s('hayvanlar yamada liste olarak (ayar.hayvan)', r.yamaHayvan);
  s('taşınan yuvanın canlıları yeniden kurulacak', r.yuvaCanli);
  s('yama yerel kayda yazıldı', r.kaydet);
  s(`büyük su nesnesi 100 px kaydırıldı (${r.suVar})`, r.suKaydir);
  s('başka nesneyle üst üste taşıma kabul edildi', r.ustUste);
  s("geçit şeridine taşıma 'gecit' ile reddedildi", r.gecitRed);
  s("kilitli nesne 'kilitli' ile reddedildi", r.kilitRed);

  await p.reload({ waitUntil: 'load' });
  await hazir();
  const r2 = await p.evaluate((on) => {
    const anahtar = __trBaslat();
    const L = HaritaYama.nesneler();
    const bul = (tur, k) => L.find((n) => n.tur === tur && String(n.kimlik) === String(k));
    const yakin = (n, q) => !!n && !!q && Math.abs(n.x - q.x) < 1 && Math.abs(n.y - q.y) < 1;
    return {
      anahtar, kaynak: HaritaYama.kaynak(),
      market: !!game.ev && game.ev.market === true && yakin(bul('ev', on.market && on.market.k), on.market),
      sandikTasi: !!on.sandikTasi && yakin(bul('sandik', on.sandikTasi.k), on.sandikTasi),
      sandikSil: on.sandikSil == null || !bul('sandik', on.sandikSil),
      sandikEkle: !!on.sandikEkle && yakin(bul('sandik', on.sandikEkle.k), on.sandikEkle),
      sandikSay: (game.sandiklar || []).length === on.sandikSay,
      canliTasi: !!on.canliTasi && yakin(bul('canli', on.canliTasi.k), on.canliTasi),
      canliSil: on.canliSil == null || !bul('canli', on.canliSil),
      canliEkle: !!on.canliEkle && yakin(bul('canli', on.canliEkle.k), on.canliEkle),
      canliSay: (game._ulkeDonatilar || []).length === on.canliSay,
      hayvan: JSON.stringify(HaritaYama.turler.hayvan.anlikAl()) === on.hayvanAnlik && HY.liste.length === on.hayvanSay,
      hayvanTasi: !!on.hayvanTasi && HY.liste.some((h) => Math.round(h.x) === on.hayvanTasi.x && Math.round(h.y) === on.hayvanTasi.y),
    };
  }, r);
  s('yenilenen sayfada yerel yama uygulandı', r2.anahtar === 'tur-TR' && r2.kaynak === 'yerel');
  s('market yeniden kurulumda yeni yerinde ve market', r2.market);
  s('sandık taşı/sil/ekle yeniden kurulumda kalıcı', r2.sandikTasi && r2.sandikSil && r2.sandikEkle && r2.sandikSay);
  s('ülke canlı donatısı taşı/sil/ekle yeniden kurulumda kalıcı', r2.canliTasi && r2.canliSil && r2.canliEkle && r2.canliSay);
  s('hayvan listesi yeniden kurulumda aynı (taşınan yerinde)', r2.hayvan && r2.hayvanTasi);
  await p.close();

  // ---------- E: kaydet ----------
  const yama = { surum: 1, anahtar: 'tur-TR', tasi: [{ tur: 'duvar', kimlik: 3, x: 1200, y: 400 }], sil: [], ekle: [], ayar: {} };
  const k1 = await istek(port, 'POST', '/harita-yama/kaydet', { anahtar: 'tur-TR', yama });
  let dosyaJ = null, liste1 = null;
  try { dosyaJ = JSON.parse(fs.readFileSync(path.join(YAMA, 'tur-TR.json'), 'utf8')); liste1 = JSON.parse(fs.readFileSync(path.join(YAMA, 'liste.json'), 'utf8')); } catch { /* yazılmadı */ }
  s('POST kaydet → www/harita-yama/tur-TR.json yazıldı', k1.kod === 200 && k1.j && k1.j.ok && !!dosyaJ && dosyaJ.tasi[0].kimlik === 3 && dosyaJ.anahtar === 'tur-TR');
  s('liste.json güncellendi', !!liste1 && Array.isArray(liste1.anahtarlar) && liste1.anahtarlar.includes('tur-TR'));
  let red = 0;
  for (const a of ['../x', 'tur-tr', 'bolum-1/../../x', 'tur-TR.json', '', 'tur-TRK']) {
    const q = await istek(port, 'POST', '/harita-yama/kaydet', { anahtar: a, yama: Object.assign({}, yama, { anahtar: a }) });
    if (q.kod === 400) red++;
  }
  s(`geçersiz anahtar reddedildi (${red}/6)`, red === 6);
  const k2 = await istek(port, 'POST', '/harita-yama/kaydet', { anahtar: 'tur-TR', yama: Object.assign({}, yama, { surum: 2 }) });
  const k3 = await istek(port, 'POST', '/harita-yama/../kaydet', { anahtar: 'tur-TR', yama });
  const k4 = await istek(port, 'POST', '/harita-yama/kaydet', 'bozuk{');
  s('geçersiz yama, başka yol ve bozuk gövde reddedildi', k2.kod === 400 && k3.kod === 404 && k4.kod === 400 && !fs.existsSync(path.join(KOK, 'www', 'x.json')) && !fs.existsSync(path.join(KOK, 'x.json')));
  const k5 = await istek(port, 'POST', '/harita-yama/kaydet', { anahtar: 'tur-TR', yama: { surum: 1, anahtar: 'tur-TR', tasi: [], sil: [], ekle: [], ayar: {} } });
  let liste2 = null;
  try { liste2 = JSON.parse(fs.readFileSync(path.join(YAMA, 'liste.json'), 'utf8')); } catch { /* yok */ }
  s('boş yama dosyayı sildi ve listeden çıkardı', k5.kod === 200 && !fs.existsSync(path.join(YAMA, 'tur-TR.json')) && !!liste2 && !liste2.anahtarlar.includes('tur-TR'));
  geriGetir();
  s('tur-TR.json ve liste.json eski hâline getirildi', geriGeldi());
  s('sayfa hatası yok', hatalar.length === 0);
} catch (e) {
  s('sınama çalıştı: ' + (e && e.message), false);
} finally {
  await b.close();
  if (surec) surec.kill();
  geriGetir();
}
let k = 0;
for (const [ad, ok] of sonuc) { console.log(`${ok ? '✓' : '✗'} ${ad}`); if (!ok) k++; }
if (hatalar.length) console.log(hatalar.join('\n'));
console.log(k ? `HATA: ${k} sınama` : `TAMAM: ${sonuc.length} sınama`);
process.exit(k ? 1 : 0);
