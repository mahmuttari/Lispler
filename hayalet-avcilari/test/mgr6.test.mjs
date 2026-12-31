// Hayalet Avcıları MGR6: çevrimiçi odada mağara (ağzı kurucu bildirir, herkes kendi mağarasına girer: MGR8).
// İki sayfa: kurucu ve istemci. Kurucunun durum yazımı (durumuGonder → rtdb.patch) istemcinin durumGeldi'sine elle taşınır;
// iki sayfa birbirinin avcısını online.remotePlayers'ta görür. Ağ, Firebase ve oda sunucusu gerekmez (?sunucu=0).
// Çalıştırma: node test/mgr6.test.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.m4a': 'audio/mp4' };
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html?sunucu=0`;
const sonuclar = [], hatalar = [];
function ok(ad, kosul, ek = '') { sonuclar.push(`${kosul ? '✓' : '✗'} ${ad}${kosul ? '' : ' ' + ek}`); }
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });

async function sayfa(ad) {
  const p = await b.newPage({ viewport: { width: 844, height: 390 } });
  p.on('pageerror', (e) => hatalar.push(`${ad}: ${e.message} @ ${String(e.stack).split('\n').slice(1, 3).join(' ')}`));
  await p.addInitScript(() => {
    localStorage.setItem('hayaletAvcilariDil', 'tr');
    localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof durumuGonder === 'function' && typeof magaraAgPaket === 'function');
  await p.waitForTimeout(800);
  await p.evaluate((mod) => {
    window.submitOnlineScore = () => {};
    window.__bildirim = [];
    window.showToast = (m) => { window.__bildirim.push(m); };
    window.__bas = (lv) => {
      online.mode = null; startGame(); game.paused = true;
      game.level = lv; game.ghosts = []; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9; game.bot = null; game.bot2 = null;
      online.mode = mod; online.roomId = 'oda'; online.cachedRoom = { hostUid: 'kur', players: {} }; online.uid = mod === 'host' ? 'kur' : 'ist';
      online.pendingEvents = []; online.vurduklarim = new Map(); online.remotePlayers = {}; online._mgYok = false;
      game.baslangicBolum = 1;
      window.__son = null;
      rtdb.patch = async (yol, govde) => {
        if (window.__red && govde.mg) { online.lastError = 'PERMISSION_DENIED'; return null; }
        window.__son = JSON.parse(JSON.stringify(govde)); return govde;
      };
    };
    window.__adim = (sn) => {
      game.paused = false;
      const dt = 1 / 60;
      for (let t = 0; t < sn; t += dt) update(dt, performance.now());
      game.paused = true;
    };
    window.__git = (x, y) => { game.player.x = x; game.player.y = y; };
    window.__uzak = (uid, x, y, sv = 8, dead = false) => { online.remotePlayers = { [uid]: { uid, x, y, sv, dead, name: uid, hp: 3, maxHp: 3 } }; };
    window.__ozet = () => {
      const S = MAGARA_TEST.durum(), ic = S && S.ic;
      return { ic: !!ic, w: game.worldW, P: [Math.round(game.player.x), Math.round(game.player.y)], g: game.ghosts.length,
        tunel: ic && [Math.round(ic.tunel.x), Math.round(ic.tunel.y)], hucre: ic && Array.from(ic.Y.hucre).join(''),
        kirik: ic ? ic.hazineler.map((h) => h.kirik ? 1 : 0).join('') : '', temiz: !!(ic && ic.temiz), sandik: !!(ic && ic.sandik), acik: !!(ic && ic.sandik && ic.sandik.acik),
        cikisAcik: !!(ic && ic.cikisAcik), disTemiz: !!(S && S.temiz), para: game.pickups.filter((q) => q.kind === 'para').length, agiz: S && S.agiz && [Math.round(S.agiz.nokta.x), Math.round(S.agiz.nokta.y)] };
    };
  }, ad === 'kurucu' ? 'host' : 'client');
  return p;
}

try {
  const K = await sayfa('kurucu'), I = await sayfa('istemci');
  const kOzet = () => K.evaluate(() => __ozet()), iOzet = () => I.evaluate(() => __ozet());
  // kurucunun durumunu yazar ve istemciye taşır; ardından iki avcı birbirini görür
  async function tasi() {
    const govde = await K.evaluate(async () => { await durumuGonder(); return window.__son; });
    await I.evaluate((g) => { if (g) durumGeldi(g); }, govde);
    return govde;
  }
  async function eslestir() {
    const kp = await K.evaluate(() => [game.player.x, game.player.y]);
    const ip = await I.evaluate(() => [game.player.x, game.player.y]);
    await K.evaluate(([x, y]) => __uzak('ist', x, y), ip);
    await I.evaluate(([x, y]) => __uzak('kur', x, y), kp);
  }
  async function tur(sn, n = 1) {
    for (let i = 0; i < n; i++) {
      await eslestir(); await K.evaluate((s) => __adim(s), sn); await I.evaluate((s) => __adim(s), sn); const g = await tasi();
      if (process.env.MGR6_HATA) console.log('  tur', JSON.stringify(g && g.mg), JSON.stringify(await K.evaluate(() => ({ P: [Math.round(game.player.x), Math.round(game.player.y)], av: magaraAvcilar().map((o) => [o.id, Math.round(o.x), Math.round(o.y)]) }))));
    }
  }

  await K.evaluate(() => __bas(4)); await I.evaluate(() => __bas(4));
  await tur(0.05);
  const bas = { k: await kOzet(), i: await iOzet() };
  ok('4. bölümde iki tarafta da ağız var, istemcinin ağzı kurucununkiyle aynı yerde', !!bas.k.agiz && JSON.stringify(bas.k.agiz) === JSON.stringify(bas.i.agiz), JSON.stringify([bas.k.agiz, bas.i.agiz]));
  const paket = await K.evaluate(() => window.__son && window.__son.mg);
  ok('kurucunun durum yazımında mg paketi var (dışarıda d=0)', paket && paket.d === 0 && paket.l === 4, JSON.stringify(paket));

  // 1) Eski sürümlü arkadaş: ağızda duran kurucu girmez
  const a = bas.k.agiz;
  await K.evaluate(([x, y]) => __git(x, y), a);
  await eslestir();
  await K.evaluate(() => { const r = online.remotePlayers.ist; r.sv = 7; __adim(1.6); });
  const eski = await K.evaluate(() => ({ ic: !!MAGARA_TEST.durum().ic, b: window.__bildirim.slice() }));
  ok('odada eski sürümlü avcı varken mağaraya girilmez, uyarı çıkar', !eski.ic && eski.b.some((m) => /güncellemeli/.test(m)), JSON.stringify(eski));

  // MGR8 (28 Ara 2026, kullanıcı: "bireysel girilebilir olsun"): herkes kendi mağarasına girer. Gerçek odadaki sınama: mgr8-oda.test.mjs
  // 2) İstemci ağızda durunca yalnız o girer; kurucu haritada kalır
  await K.evaluate(([x, y]) => __git(x - 400, y), a); await I.evaluate(([x, y]) => __git(x, y), a);
  await tur(0.4, 5);
  const ic1 = { k: await kOzet(), i: await iOzet() };
  ok('istemci tek başına girer, kurucu haritada kalır', ic1.i.ic && !ic1.k.ic && ic1.k.w === bas.k.w, JSON.stringify([ic1.k.ic, ic1.i.ic]));
  ok('istemcinin mağarasında kendi hayaletleri var, avcısı tünelde', ic1.i.g > 0 && ic1.i.tunel && Math.hypot(ic1.i.P[0] - ic1.i.tunel[0], ic1.i.P[1] - ic1.i.tunel[1]) < 80, JSON.stringify(ic1.i).slice(0, 200));

  // 3) Hazine, sandık ve çıkış istemcinin kendi mağarasında işler; kurucunun ağzı bitmiş sayılmaz
  const haz = await I.evaluate(() => { const h = MAGARA_TEST.durum().ic.hazineler[0]; return [h.x, h.y]; });
  await I.evaluate(([x, y]) => __git(x, y), haz); await tur(0.5, 3);
  const hz = await iOzet(); ok('istemci bastığı hazineyi kendisi kırar', hz.kirik[0] === '1', hz.kirik);
  await I.evaluate(() => { const ic = MAGARA_TEST.durum().ic; game.ghosts = []; for (const d of ic.dehlizler) d.kalan = 0; }); await tur(0.1, 2);
  const sd = await I.evaluate(() => { const s = MAGARA_TEST.durum().ic.sandik; return s && [s.x, s.y]; });
  ok('mağara temizlenince sandık belirir', !!sd);
  await I.evaluate(([x, y]) => __git(x, y), sd); await tur(0.3, 6);
  await I.evaluate(([x, y]) => __git(x, y), ic1.i.tunel); await tur(0.3, 6);
  const cik = { k: await kOzet(), i: await iOzet() };
  const c2 = await I.evaluate(() => { const S = MAGARA_TEST.durum(), n = magaraCikisAgzi(S).nokta; return [n.x, n.y, S.agizlar.length]; }); // MGY1: girdiği ağızdan değil, öbüründen çıkar
  ok('sandıktan sonra tünele dönen istemci çıkar, öbür ağzın önüne konur', !cik.i.ic && cik.i.w === bas.i.w && c2[2] === 2 && Math.hypot(c2[0] - a[0], c2[1] - a[1]) > 250 && Math.hypot(cik.i.P[0] - c2[0], cik.i.P[1] - c2[1]) < 160, JSON.stringify(cik.i).slice(0, 160));
  ok('mağara yalnız istemci için bitti', cik.i.disTemiz && !cik.k.disTemiz, JSON.stringify([cik.k.disTemiz, cik.i.disTemiz]));

  // 4) Kurucu da tek başına girer ve erken çıkar
  await K.evaluate(([x, y]) => __git(x, y), a); await tur(0.4, 5);
  const kg = { k: await kOzet(), i: await iOzet() };
  ok('kurucu girer, istemci haritada kalır', kg.k.ic && !kg.i.ic, JSON.stringify([kg.k.ic, kg.i.ic]));
  await K.evaluate(([x, y]) => __git(x, y - 220), kg.k.tunel); await tur(0.5, 7);
  await K.evaluate(([x, y]) => __git(x, y), kg.k.tunel); await tur(0.5, 4);
  const kc = await kOzet(); ok('kurucu erken çıkar, mağarası bitmiş sayılmaz', !kc.ic && !kc.disTemiz && kc.w === bas.k.w, JSON.stringify([kc.ic, kc.disTemiz]));

  // 8) Kural mg'yi bilmiyorsa (yazım reddi) çevrimiçi mağara kapanır, durum alanı mg'siz yazılır
  const red = await K.evaluate(async () => { __bas(4); window.__red = true; __adim(0.05); await durumuGonder(); window.__red = false; return { yok: online._mgYok, mg: !!(window.__son && window.__son.mg), kapali: magaraKapali() }; });
  ok('kural mg alanını reddederse mg\'siz yazılır, çevrimiçi mağara kapanır', red.yok === true && red.mg === false && red.kapali === true, JSON.stringify(red));

  // 9) Çevrimdışı oyun değişmedi: oda yokken tek avcıyla girilir
  const tek = await K.evaluate(() => { __bas(4); online.mode = null; online.remotePlayers = {}; const n = MAGARA_TEST.durum() ? null : null; __adim(0.05); const a = MAGARA_TEST.durum().agiz.nokta; __git(a.x, a.y); __adim(1.8); return !!MAGARA_TEST.durum().ic; });
  ok('çevrimdışında tek avcı eskisi gibi girer', tek);
} catch (e) { hatalar.push('sınama: ' + e.message.split('\n')[0]); } finally {
  await b.close();
  sunucu.close();
}
ok('sayfa hatası yok', hatalar.length === 0, hatalar.slice(0, 3).join(' | '));
console.log(sonuclar.join('\n'));
const gecen = sonuclar.filter((s) => s.startsWith('✓')).length;
console.log(`MGR6: ${gecen}/${sonuclar.length}`);
process.exit(gecen === sonuclar.length ? 0 : 1);
