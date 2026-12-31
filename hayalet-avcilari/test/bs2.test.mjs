// BS2: bordür, kültürel sembol ve döndürülebilir 3B obje (harita yaması + düzenleyici kütüphanesi).
// araclar/harita-duzenleyici.mjs alt süreçte açılır; sahte bs-katalog.js, sahte resimler ve sahte bs-semb-TR-11.glb
// sınama yönlendirmesiyle sunulur (www'ye bir şey yazılmaz). Sonda hdz1/hdz2a/hdz2b1/hdz2 da çalıştırılır.
// Çalıştırma: node test/bs2.test.mjs
import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const sonuc = [], hatalar = [];
const s = (ad, ok) => sonuc.push([ad, !!ok]);
const enKucuk = (d, uz, suz) => {
  try { return fs.readdirSync(d).filter((f) => f.endsWith(uz) && (!suz || suz(f))).map((f) => path.join(d, f)).sort((a, b) => fs.statSync(a).size - fs.statSync(b).size)[0] || null; } catch (e) { return null; }
};
const GLB = enKucuk(path.join(KOK, 'test'), '.glb') || enKucuk(path.join(KOK, 'www', 'model'), '.glb', (f) => !f.startsWith('bs-'));
const RESIM = enKucuk(path.join(KOK, 'www', 'gorsel'), '.webp', (f) => !/^(bord|semb)-/.test(f));
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==', 'base64');
const KAT = 'window.BS_KATALOG={TR:[{ad:"Lale bordürü",tur:"bordur",gorsel:"bord-TR-01",meshy:false},{ad:"Nazar boncuğu",tur:"sembol",gorsel:"semb-TR-11",meshy:true},{ad:"Resmi yok",tur:"sembol",gorsel:"semb-TR-12",meshy:false}]};';

let surec = null;
function sunucuBaslat() {
  return new Promise((coz, red) => {
    surec = spawn(process.execPath, [path.join(KOK, 'araclar', 'harita-duzenleyici.mjs'), '--acma', '--port', '8777'], { stdio: ['ignore', 'pipe', 'pipe'] });
    let cikti = '';
    const zaman = setTimeout(() => red(new Error('sunucu başlamadı: ' + cikti)), 15000);
    surec.stdout.on('data', (d) => { cikti += d; const m = /127[.]0[.]0[.]1:([0-9]+)/.exec(cikti); if (m) { clearTimeout(zaman); coz(Number(m[1])); } });
    surec.stderr.on('data', (d) => { cikti += d; });
    surec.on('exit', (k) => { clearTimeout(zaman); red(new Error('sunucu çıktı ' + k + ': ' + cikti)); });
  });
}

const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
try {
  if (!GLB) throw new Error('küçük .glb bulunamadı');
  const port = await sunucuBaslat();
  const ctx = await b.newContext({ viewport: { width: 1280, height: 720 } });
  await ctx.addInitScript(() => {
    try {
      localStorage.setItem('hayaletAvcilariDil', 'tr');
      localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
      localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
    } catch (e) { /* depo */ }
  });
  await ctx.route((u) => /gstatic|googleapis|firebase|googlesyndication|doubleclick/.test(u.href), (r) => r.abort());
  await ctx.route((u) => u.href.includes('harita-yama/liste.json'), (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"anahtarlar":[]}' }));
  await ctx.route((u) => u.pathname.endsWith('/gorsel/bs-katalog.js'), (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: KAT }));
  await ctx.route((u) => /(bord|semb)-[A-Z]{2}-[0-9]+[.]webp$/.test(u.pathname), (r) => (/(bord-TR-01|semb-TR-11)[.]webp$/.test(r.request().url())
    ? r.fulfill({ status: 200, contentType: RESIM ? 'image/webp' : 'image/png', body: RESIM ? fs.readFileSync(RESIM) : PNG })
    : r.fulfill({ status: 404, body: '' })));
  await ctx.route((u) => u.pathname.endsWith('/model/bs-liste.json'), (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"modeller":["semb-TR-11"]}' }));
  await ctx.route((u) => u.pathname.endsWith('/model/bs-semb-TR-11.glb'), (r) => r.fulfill({ status: 200, contentType: 'model/gltf-binary', body: fs.readFileSync(GLB) }));
  const p = await ctx.newPage();
  p.setDefaultTimeout(90000);
  p.on('pageerror', (e) => hatalar.push(e.message));

  await p.goto(`http://127.0.0.1:${port}/harita-duzenle.html`);
  await p.waitForURL(/duzenle=1/);
  const hazir = (a) => p.waitForFunction((a) => !!window.HaritaDuzenle && HaritaDuzenle.hazir && (!a || HaritaDuzenle.harita() === a), a, { timeout: 90000 });
  await hazir();
  await p.evaluate(() => HaritaDuzenle.haritaAc('tur-TR'));
  await hazir('tur-TR');

  const GR = ['Yol bordürleri', 'Kültürel semboller', '3B objeler'];
  await p.waitForFunction((GR) => window.Obje3D && Obje3D.modelVar('semb-TR-11')
    && GR.every((g) => [...document.querySelectorAll('#hd-kat-sekme button')].some((x) => x.dataset.grup === g)), GR, { timeout: 30000 }).catch(() => {});
  const kt = await p.evaluate(() => {
    const G = HaritaYama.katalog('TR'), ad = (g) => (G.find((q) => q.grup === g) || { ogeler: [] }).ogeler.map((o) => o.ad + ':' + o.tur).join();
    return { b: ad('Yol bordürleri'), s: ad('Kültürel semboller'), u: ad('3B objeler') };
  });
  s('katalogda üç grup ve Türkçe adlar (resmi olmayan yok)', kt.b === 'Lale bordürü:bordur' && kt.s === 'Nazar boncuğu:sembol' && kt.u === 'Nazar boncuğu:obje3b');
  await p.click('#hd-kat-sekme button[data-grup="3B objeler"]');
  s('3B kartında rozet', await p.evaluate(() => !!document.querySelector('.hd-kart[data-tur="obje3b"] .hd-rozet')));
  await p.fill('#hd-kat-ara', 'nazar');
  await p.waitForFunction(() => document.querySelectorAll('#hd-kat-liste .hd-kart[data-katalog="semb-TR-11"]').length === 2, null, { timeout: 10000 }).catch(() => {});
  s('arama ada göre süzer', await p.evaluate(() => document.querySelectorAll('#hd-kat-liste .hd-kart[data-katalog="semb-TR-11"]').length === 2 && !document.querySelector('#hd-kat-liste .hd-kart[data-katalog="bord-TR-01"]')));
  await p.fill('#hd-kat-ara', '');

  const bosYer = (w, h, uzak) => p.evaluate(([w, h, uzak]) => {
    const L = HaritaYama.nesneler(), W = game.worldW, H = game.worldH;
    const E = [].concat(game.waters || [], game.walls || [], game.lavas || [], game.spikes || []).filter((o) => o && Number.isFinite(o.x));
    for (let y = 300; y < H - 300; y += 70) for (let x = 300; x < W - 300; x += 70) {
      if (uzak.some((q) => Math.hypot(q.x - x, q.y - y) < 400)) continue;
      if (L.some((n) => Math.abs(n.x - x) * 2 < n.w + w + 120 && Math.abs(n.y - y) * 2 < n.h + h + 120)) continue;
      if (E.some((o) => x + w / 2 + 60 > o.x && x - w / 2 - 60 < o.x + o.w && y + h / 2 + 60 > o.y && y - h / 2 - 60 < o.y + o.h)) continue;
      return { x, y };
    }
    return null;
  }, [w, h, uzak || []]);
  const ref = (r) => p.evaluate((r) => {
    const n = r && HaritaYama.nesneler().find((o) => o.tur === r.tur && String(o.kimlik) === String(r.kimlik));
    return n ? { x: n.x, y: n.y, w: n.w, h: n.h, aci: n.ref.aci || 0, olcek: n.ref.olcek, ayna: !!n.ref.ayna, hw: !!n.ref._hw && game.walls.includes(n.ref._hw) } : null;
  }, r);
  const ekle = (tur, katalog, q) => p.evaluate(([tur, katalog, q]) => (q ? HaritaDuzenle.ekle({ tur, katalog }, q.x, q.y) : null), [tur, katalog, q]);
  const iter = (q) => p.evaluate((q) => {
    if (typeof ensurePlayerSafe !== 'function') return null;
    const P = game.player, o = { x: P.x, y: P.y };
    P.x = q.x; P.y = q.y; ensurePlayerSafe();
    const m = Math.hypot(P.x - q.x, P.y - q.y);
    P.x = o.x; P.y = o.y;
    return m;
  }, q);

  // bordür
  const y1 = await bosYer(120, 120);
  const w0 = await p.evaluate(() => game.walls.length);
  const rb = await ekle('bordur', 'bord-TR-01', y1);
  const bb = await ref(rb);
  const m1 = bb ? await iter(bb) : null;
  s('bordür eklendi, çarpışmaz (avcı içinden geçer)', !!bb && !bb.hw && (await p.evaluate(() => game.walls.length)) === w0 && m1 !== null && m1 < 1);
  await p.evaluate((r) => HaritaDuzenle.sec(r), rb);
  await p.waitForSelector('#hd-dondur90');
  await p.click('#hd-dondur90');
  const bb2 = await ref(rb);
  s('bordür 90° döndü', !!bb2 && bb2.aci === 90 && bb2.h > bb2.w);

  // sembol
  const y2 = await bosYer(140, 140, [y1]);
  const rs = await ekle('sembol', 'semb-TR-11', y2);
  const sb = await ref(rs);
  const m2 = sb ? await iter({ x: sb.x, y: sb.y + sb.h / 2 - sb.h * 0.1 }) : null;
  s('sembol eklendi ve tabanı çarpışır', !!sb && sb.hw && m2 !== null && m2 > 1);
  await p.evaluate((r) => HaritaDuzenle.sec(r), rs);
  await p.waitForSelector('#hd-ayna');
  await p.click('#hd-ayna');
  s('sembol aynalandı', (await ref(rs))?.ayna === true);

  // 3B obje
  const y3 = await bosYer(160, 160, [y1, y2]);
  const ro = await ekle('obje3b', 'semb-TR-11', y3);
  s('3B obje eklendi', !!(await ref(ro)));
  await p.evaluate((r) => HaritaDuzenle.sec(r), ro);
  await p.waitForSelector('#hd-aci');
  await p.waitForFunction(() => Obje3D.hazir('semb-TR-11'), null, { timeout: 30000 }).catch(() => {});
  const ozet = 'const ozet = (cv) => { if (!cv) return null; const d = cv.getContext("2d").getImageData(0, 0, cv.width, cv.height).data; let t = 0; for (let i = 0; i < d.length; i += 4) t = (Math.imul(t, 31) + d[i] + d[i + 1] * 3 + d[i + 3] * 7) | 0; return t; };';
  const sp0 = await p.evaluate(ozet + '({ h: ozet(Obje3D.sprite("semb-TR-11", 0)), u: Obje3D.uretilen })');
  await p.$eval('#hd-aci', (el) => { el.value = '90'; el.dispatchEvent(new Event('change', { bubbles: true })); });
  s('döndürme kaydırıcısı aci\'yi değiştirdi', (await ref(ro))?.aci === 90);
  const sp1 = await p.evaluate(ozet + '(() => { const a = Obje3D.sprite("semb-TR-11", 90), u = Obje3D.uretilen, a2 = Obje3D.sprite("semb-TR-11", 90); return { h: ozet(a), u, ayni: !!a && a === a2 && Obje3D.uretilen === u }; })()');
  s('yeni açıda sprite yeniden üretildi (farklı piksel)', sp0.h !== null && sp1.h !== null && sp1.u > sp0.u && sp1.h !== sp0.h);
  s('aynı açıda önbellek kullanıldı', sp1.ayni);
  await p.evaluate(() => { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); });
  await p.keyboard.press('e');
  const aE = (await ref(ro))?.aci;
  await p.keyboard.press('Control+z');
  s('E 15° döndürür, Geri al geri çevirir', aE === 105 && (await ref(ro))?.aci === 90);

  // Shift-sürükle ile bordür dizme
  await p.evaluate((r) => HaritaDuzenle.sec(r), rb);
  const sayB = () => p.evaluate(() => HaritaYama.nesneler().filter((n) => n.tur === 'bordur').length);
  const b0 = await sayB();
  const ek = await p.evaluate((q) => { HaritaDuzenle.kamera.ortala(q.x, q.y + 120, 0.8); return HaritaDuzenle.kamera.ekrana(q.x - 300, q.y + 120); }, bb);
  await p.keyboard.down('Shift');
  await p.mouse.move(ek.x, ek.y);
  await p.mouse.down();
  await p.mouse.move(ek.x + 280, ek.y, { steps: 5 });
  await p.mouse.move(ek.x + 560, ek.y, { steps: 5 });
  await p.mouse.up();
  await p.keyboard.up('Shift');
  const b1 = await sayB();
  s(`Shift-sürükle ${b1 - b0} bordür dizdi (5+)`, b1 - b0 >= 5);
  await p.click('#hd-geri');
  s('tek Geri al hepsini kaldırdı', (await sayB()) === b0);

  // ölçek ve kaydet / yeniden yükle
  await p.evaluate((r) => HaritaDuzenle.sec(r), rb);
  await p.waitForSelector('#hd-bs-olcek');
  await p.$eval('#hd-bs-olcek', (el) => { el.value = '1.5'; el.dispatchEvent(new Event('change', { bubbles: true })); });
  s('ölçek kaydırıcısı olcek\'i değiştirdi', Math.abs(((await ref(rb))?.olcek || 0) - 1.5) < 1e-6);
  await p.evaluate(() => HaritaYama.kaydet());
  await p.evaluate(() => HaritaDuzenle.haritaAc('tur-TR'));
  await hazir('tur-TR');
  const sb2 = await ref(rb), ss2 = await ref(rs), so2 = await ref(ro);
  s('kaydedip yeniden yükleyince aci/olcek/ayna korundu', !!sb2 && sb2.aci === 90 && Math.abs(sb2.olcek - 1.5) < 1e-6 && !!ss2 && ss2.ayna && !!so2 && so2.aci === 90);

  // Oyunda dene
  if (so2) {
    const t0 = await p.evaluate(() => HaritaYama.bs3bToplam);
    await p.click('#hd-dene');
    await p.waitForFunction(() => HaritaDuzenle.denemede && game.running);
    await p.evaluate((q) => { game.player.x = q.x; game.player.y = q.y + q.h; }, so2);
    await p.waitForFunction((t0) => HaritaYama.bs3bToplam > t0, t0, { timeout: 20000 }).catch(() => {});
    s('Oyunda dene: 3B obje görünür', await p.evaluate((t0) => HaritaYama.bs3bToplam > t0 && HaritaYama.nesneler().some((n) => n.tur === 'obje3b'), t0));
    await p.click('#hd-don');
    await hazir('tur-TR');
  } else s('Oyunda dene: 3B obje görünür', false);
  s('sayfa hatası yok', hatalar.length === 0);
} catch (e) {
  s('sınama çalıştı: ' + (e && e.message), false);
} finally {
  await b.close();
  if (surec) surec.kill();
}
for (const f of ['hdz1', 'hdz2a', 'hdz2b1', 'hdz2']) {
  const d = path.join(KOK, 'test', f + '.test.mjs');
  const r = fs.existsSync(d) ? spawnSync(process.execPath, [d], { stdio: 'ignore', timeout: 900000, env: process.env }) : null;
  s(`${f} geçmeye devam ediyor`, !!r && r.status === 0);
}
let k = 0;
for (const [ad, ok] of sonuc) { console.log(`${ok ? '✓' : '✗'} ${ad}`); if (!ok) k++; }
if (hatalar.length) console.log(hatalar.join('\n'));
console.log(k ? `HATA: ${k}` : `TAMAM: ${sonuc.length}`);
process.exit(k ? 1 : 0);
