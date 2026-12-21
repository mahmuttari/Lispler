// Hayalet Avcıları MGR6: çevrimiçi odada mağara (kurucu karar verir, istemci `mg` durumunu izler).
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
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof durumuGonder === 'function' && typeof magaraAgPaket === 'function');
  await p.waitForTimeout(800);
  await p.evaluate((mod) => {
    window.submitOnlineScore = () => {};
    window.__bildirim = [];
    window.showToast = (m) => { window.__bildirim.push(m); };
    window.__bas = (lv) => {
      online.mode = null; startGame(); game.paused = true;
      game.level = lv; game.ghosts = []; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9; game.bot = null; game.bot2 = null;
      online.mode = mod; online.roomId = 'oda'; online.cachedRoom = null; online.uid = mod === 'host' ? 'kur' : 'ist';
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
    window.__uzak = (uid, x, y, sv = 6, dead = false) => { online.remotePlayers = { [uid]: { uid, x, y, sv, dead, name: uid, hp: 3, maxHp: 3 } }; };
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

  await K.evaluate(() => __bas(3)); await I.evaluate(() => __bas(3));
  await tur(0.05);
  const bas = { k: await kOzet(), i: await iOzet() };
  ok('3. bölümde iki tarafta da ağız var, istemcinin ağzı kurucununkiyle aynı yerde', !!bas.k.agiz && JSON.stringify(bas.k.agiz) === JSON.stringify(bas.i.agiz), JSON.stringify([bas.k.agiz, bas.i.agiz]));
  const paket = await K.evaluate(() => window.__son && window.__son.mg);
  ok('kurucunun durum yazımında mg paketi var (dışarıda d=0)', paket && paket.d === 0 && paket.l === 3, JSON.stringify(paket));

  // 1) Eski sürümlü arkadaş: istemci ağızda dursa da girilmez
  const a = bas.k.agiz;
  await I.evaluate(([x, y]) => __git(x, y), a);
  await eslestir();
  await K.evaluate(() => { const r = online.remotePlayers.ist; r.sv = 5; __adim(1.6); });
  const eski = await K.evaluate(() => ({ ic: !!MAGARA_TEST.durum().ic, b: window.__bildirim.slice() }));
  ok('odada eski sürümlü avcı varken mağaraya girilmez, uyarı çıkar', !eski.ic && eski.b.some((m) => /güncellemeli/.test(m)), JSON.stringify(eski));

  // 2) İstemci ağızda durunca kurucu girer, istemci de aynı mağaraya geçer
  await tur(0.4, 5);
  const ic1 = { k: await kOzet(), i: await iOzet() };
  ok('istemcinin avcısı ağızda durunca kurucu mağaraya girer', ic1.k.ic, JSON.stringify(ic1.k).slice(0, 200));
  ok('istemci de mağaraya geçer (aynı yerleşim, aynı tünel)', ic1.i.ic && ic1.i.hucre === ic1.k.hucre && JSON.stringify(ic1.i.tunel) === JSON.stringify(ic1.k.tunel), JSON.stringify({ k: ic1.k.tunel, i: ic1.i.tunel }));
  ok('istemcinin avcısı tünelde, dünya mağara boyunda', ic1.i.w === ic1.k.w && Math.hypot(ic1.i.P[0] - ic1.i.tunel[0], ic1.i.P[1] - ic1.i.tunel[1]) < 80, JSON.stringify(ic1.i));
  ok('istemci hayaletleri kurucudan alır (kendisi doğurmaz)', ic1.k.g > 0 && ic1.i.g === ic1.k.g, `${ic1.k.g} / ${ic1.i.g}`);

  // 3) Hazine: istemcinin avcısı hazineye basınca kurucu kırar, para düşer; istemcide de kırık görünür
  const haz = await K.evaluate(() => { const h = MAGARA_TEST.durum().ic.hazineler[0]; return [h.x, h.y]; });
  await I.evaluate(([x, y]) => __git(x, y), haz);
  await tur(0.5, 4);
  const hz = { k: await kOzet(), i: await iOzet() };
  ok('istemcinin bastığı hazineyi kurucu kırar, para düşer', hz.k.kirik[0] === '1' && hz.k.para >= 3, JSON.stringify(hz.k));
  ok('istemcide de hazine kırık görünür', hz.i.kirik[0] === '1', hz.i.kirik);

  // 4) Erken çıkış: kurucu tek başına tünelde beklese de çıkılmaz (istemci uzakta)
  await K.evaluate(() => { const t = MAGARA_TEST.durum().ic.tunel; __git(t.x, t.y - 200); __adim(0.1); __git(t.x, t.y); });
  await tur(0.5, 8);
  const erken = await kOzet();
  ok('erken çıkış: kurucu tek başına tünelde dursa çıkılmaz', erken.ic, JSON.stringify(erken).slice(0, 120));
  await K.evaluate(([x, y]) => __git(x, y), haz); // kurucu tünelden uzaklaşır (sandık açılınca tünelde duran herkesi çıkarırdı)

  // 5) Temizlenince sandık; istemcinin avcısı sandığı açar, çıkış iki tarafta da açılır
  await K.evaluate(() => { const ic = MAGARA_TEST.durum().ic; game.ghosts = []; for (const d of ic.dehlizler) d.kalan = 0; });
  await tur(0.1, 2);
  const tm = { k: await kOzet(), i: await iOzet() };
  ok('mağara temizlenince iki tarafta da sandık belirir', tm.k.sandik && tm.i.sandik && tm.i.temiz, JSON.stringify({ k: tm.k.sandik, i: tm.i.sandik }));
  const sd = await K.evaluate(() => { const s = MAGARA_TEST.durum().ic.sandik; return [s.x, s.y]; });
  await I.evaluate(([x, y]) => __git(x, y), sd);
  await tur(0.3, 6);
  const ac = { k: await kOzet(), i: await iOzet() };
  if (process.env.MGR6_HATA) console.log(await K.evaluate(() => { const ic = MAGARA_TEST.durum().ic; return JSON.stringify({ s: ic.sandik, uz: online.remotePlayers, av: magaraAvcilar(), P: [game.player.x, game.player.y, game.player.dead] }); }));
  ok('istemcinin avcısı sandığı açar, çıkış iki tarafta da açılır', ac.k.acik && ac.k.cikisAcik && ac.i.acik && ac.i.cikisAcik, JSON.stringify({ k: [ac.k.acik, ac.k.cikisAcik], i: [ac.i.acik, ac.i.cikisAcik] }));

  // 6) Çıkış: tünele dönen bir avcı herkesi dışarı çıkarır; mağara iki tarafta da bitmiş sayılır
  const t = ic1.k.tunel;
  await I.evaluate(([x, y]) => __git(x, y), t);
  await tur(0.3, 6);
  const cik = { k: await kOzet(), i: await iOzet() };
  ok('sandık açıldıktan sonra tünele dönen istemci herkesi çıkarır', !cik.k.ic && !cik.i.ic && cik.k.w === bas.k.w && cik.i.w === bas.i.w, JSON.stringify({ k: [cik.k.ic, cik.k.w], i: [cik.i.ic, cik.i.w] }));
  ok('dışarıda mağara iki tarafta da bitti (✓)', cik.k.disTemiz && cik.i.disTemiz, JSON.stringify({ k: cik.k.disTemiz, i: cik.i.disTemiz }));
  ok('istemcinin avcısı ağzın önüne konur', Math.hypot(cik.i.P[0] - bas.k.agiz[0], cik.i.P[1] - bas.k.agiz[1]) < 160, JSON.stringify([cik.i.P, bas.k.agiz]));

  // 7) Erken çıkış herkes tünelde toplanınca (yeni bölüm: 6)
  await K.evaluate(() => __bas(6)); await I.evaluate(() => __bas(6));
  await tur(0.05);
  const a6 = await K.evaluate(() => { const n = MAGARA_TEST.durum().agiz.nokta; return [n.x, n.y]; });
  await K.evaluate(([x, y]) => __git(x, y), a6);
  await tur(0.4, 5);
  const g6 = { k: await kOzet(), i: await iOzet() };
  ok('kurucu ağızda durunca ikisi de girer (6. bölüm)', g6.k.ic && g6.i.ic, JSON.stringify([g6.k.ic, g6.i.ic]));
  const t6 = g6.k.tunel;
  for (const S of [K, I]) await S.evaluate(([x, y]) => __git(x, y - 220), t6);
  await tur(0.5, 4);
  for (const S of [K, I]) await S.evaluate(([x, y]) => __git(x, y), t6);
  await tur(0.5, 8);
  const c6 = { k: await kOzet(), i: await iOzet() };
  ok('erken çıkış: iki avcı da tünelde toplanınca herkes çıkar, mağara bitmiş sayılmaz', !c6.k.ic && !c6.i.ic && !c6.k.disTemiz, JSON.stringify([c6.k.ic, c6.i.ic, c6.k.disTemiz]));
  ok('çıkışta ağzın önüne konan avcılar uzaklaşmadan yeniden girilmez', c6.k.agiz && !c6.k.ic, '');

  // 8) Kural mg'yi bilmiyorsa (yazım reddi) çevrimiçi mağara kapanır, durum alanı mg'siz yazılır
  const red = await K.evaluate(async () => { __bas(3); window.__red = true; __adim(0.05); await durumuGonder(); window.__red = false; return { yok: online._mgYok, mg: !!(window.__son && window.__son.mg), kapali: magaraKapali() }; });
  ok('kural mg alanını reddederse mg\'siz yazılır, çevrimiçi mağara kapanır', red.yok === true && red.mg === false && red.kapali === true, JSON.stringify(red));

  // 9) Çevrimdışı oyun değişmedi: oda yokken tek avcıyla girilir
  const tek = await K.evaluate(() => { __bas(3); online.mode = null; online.remotePlayers = {}; const n = MAGARA_TEST.durum() ? null : null; __adim(0.05); const a = MAGARA_TEST.durum().agiz.nokta; __git(a.x, a.y); __adim(1.8); return !!MAGARA_TEST.durum().ic; });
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
