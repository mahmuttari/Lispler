// ENG1: düz atış engelin arkasındaki hayalete başlamaz; kavisli atış (bomba, Top kulesi, topçu) serbest. 29 Ara 2026.
// WWW=<başka sürümün www klasörü> ile taban ölçülür; OLC=1 yalnız ölçüm yazar.
import assert from 'node:assert/strict'; import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const WWW = process.env.WWW || path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
let kaldi = 0; const sina = (ad, f) => { try { f(); console.log('✓ ' + ad); } catch (e) { kaldi++; console.log('✗ ' + ad + '\n   ' + e.message.split('\n')[0]); } };
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp' };
const srv = http.createServer((q, r) => { const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html'); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
let pw; for (const y of ['playwright', 'file:///C:/dev/pw/node_modules/playwright/index.mjs']) { try { pw = await import(y); break; } catch { /* sıradaki */ } }
const b = await (pw.chromium || pw.default.chromium).launch(); const p = await b.newPage({ viewport: { width: 844, height: 390 } }); const hata = []; p.on('pageerror', (e) => hata.push(e.message));
await p.route(/googlesyndication|doubleclick|firestore\.googleapis\.com|gstatic/, (r) => r.abort());
await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); });
await p.goto(`http://127.0.0.1:${srv.address().port}/index.html?sunucu=0`, { timeout: 90000 }); await p.waitForTimeout(2500);
const r = await p.evaluate(async () => {
  save.playerName = 'D'; localStorage.setItem(VERSION_KEY, APP_VERSION); startGame(); await new Promise((r) => setTimeout(r, 6000));
  window.requestAnimationFrame = () => 0; await new Promise((r) => setTimeout(r, 200));
  const P = game.player, o = {}, asilDuvar = game.walls, bos = (x, y, q) => !collidesWalls(x, y, q) && !kopruluSuCarpar(x, y, q);
  let yer = null; for (let y = 200; y < game.worldH - 200 && !yer; y += 40) for (let x = 300; x < game.worldW - 300; x += 40) { let ok = true; for (let i = -6; i <= 6 && ok; i++) for (let j = -4; j <= 4; j++) if (!bos(x + i * 35, y + j * 35, 24)) { ok = false; break; } if (ok) { yer = { x, y }; break; } }
  let an = performance.now(), sabit = true;
  const kare = () => { an += 1000 / 60; game.ghosts = game.ghosts.filter((g) => g.__t); for (const g of game.ghosts) { if (sabit) { g.x = g.__x; g.y = g.__y; } g.hp = 9999; } game.spawnTimer = -1e9; game.enemyProjectiles = []; P.invuln = 9; P.hp = P.maxHp; game.bot = game.bot2 = null; game.pet = null; update(1 / 60, an); };
  const kos = (n) => { for (let i = 0; i < n; i++) kare(); };
  const hayalet = (x, y) => { const g = { x, y, __x: x, __y: y, __t: 1, r: 18, size: 44, speed: 0, hp: 9999, maxHp: 9999, nextSound: 1e12 }; game.ghosts.push(g); return g; };
  const duvar = (...d) => { game.walls = asilDuvar.concat(d); };
  const atis = []; const asil = fireProjectile; fireProjectile = function (h) { atis.push(h); return asil(h); };
  const kur = () => { P.x = yer.x; P.y = yer.y; game._girdi = null; game.ghosts = []; game.projectiles = []; game._atisHedef = null; duvar(); kameraAniKonumla(); kos(3); atis.length = 0; };
  const D = { x: yer.x + 60, y: yer.y - 60, w: 30, h: 120 };
  // 1) duvarın / yuvarlak kayanın arkasındaki hayalet
  kur(); duvar(D); hayalet(yer.x + 150, yer.y); kos(180); o.duvarArkasi = atis.length;
  duvar({ x: yer.x + 50, y: yer.y - 30, w: 60, h: 60, carpisma: [{ t: 'd', x: 30, y: 30, r: 30 }] }); atis.length = 0; kos(180); o.kayaArkasi = atis.length;
  duvar({ x: yer.x + 50, y: yer.y + 5, w: 60, h: 60, carpisma: [{ t: 'd', x: 55, y: 55, r: 5 }] }); atis.length = 0; kos(180); o.kutuKosesi = atis.length; // dikdörtgen değiyor, biçim değmiyor
  duvar(); atis.length = 0; kos(180); o.acik = atis.length;
  // 2) yakındaki kapalı, uzaktaki açık: uzaktakine atar; duvar inince nişan tutma da kapalıya dönmez
  kur(); duvar(D); hayalet(yer.x + 120, yer.y); const acik = hayalet(yer.x - 150, yer.y); kos(180); o.secim = { n: atis.length, dogru: atis.filter((h) => h === acik).length };
  // 3) bomba duvarın arkasına düşer; füze önü kapalıyken harcanmaz
  kur(); duvar(D); const g = hayalet(yer.x + 150, yer.y); const st = ensureAmmoStock(P.charKey); st.bomba = 2; st.roket = 2; let hp = 0;
  useWeapon('bomba'); for (let i = 0; i < 150; i++) { kare(); } o.bomba = { stok: st.bomba };
  { const asilP = bombaPatlat; let vur = -1; bombaPatlat = (e) => { const h0 = g.hp; asilP(e); vur = h0 - g.hp; }; useWeapon('bomba'); kos(150); bombaPatlat = asilP; o.bomba.hasar = vur; }
  useWeapon('roket'); o.roketKapali = { stok: st.roket, ucan: game.effects.filter((e) => e.type === 'rocket').length }; game.effects = [];
  duvar(); useWeapon('roket'); o.roketAcik = { stok: st.roket, ucan: game.effects.filter((e) => e.type === 'rocket').length }; game.effects = []; void hp;
  // 4) kuleler (binik), birlik, tank
  o.kule = {}; for (const tip of Object.keys(KULE_TIP)) for (const kapali of [true, false]) {
    kur(); if (kapali) duvar(D); hayalet(yer.x + 170, yer.y - 14); kuleDurum(); let n = 0;
    _kul.kuleler = [{ tip, x: yer.x, y: yer.y, aci: 0, isi: 0, bekle: 0, bekleMax: 1, binik: false, sayac: 0, alev: 0, tepme: 0, buzKalan: 0, atis: 0, sesSay: 0, tt: { x: yer.x, y: yer.y, bossOran: 0, vurus: 0 } }];
    _kul.oyuncu = P; const k = _kul.kuleler[0]; for (let i = 0; i < 120; i++) { k.isi = 0; kuleGuncelle(1 / 60); } n = k.atis; o.kule[tip + (kapali ? '-kapali' : '-acik')] = n; _kul.kuleler = []; }
  o.birlik = {}; for (const tur of ['okcu', 'buz', 'top']) { kur(); duvar(D); hayalet(yer.x + 170, yer.y); brl.tur = tur; brl.asker = []; o.birlik[tur] = !!brlHedefSec({ x: yer.x, y: yer.y }, BRL_TUR[tur]); } brl.tur = '';
  o.tank = {}; for (const kapali of [true, false]) { kur(); aracSifirla(); aracKur(true, 'tank', { x: yer.x - 40, y: yer.y, a: 0 }); P.x = yer.x - 40; aracBin(); if (kapali) duvar(D); hayalet(yer.x + 170, yer.y); let n = 0; const a0 = aracMermiAt; aracMermiAt = (...a) => { n++; return a0(...a); }; kos(240); aracMermiAt = a0; o.tank[kapali ? 'kapali' : 'acik'] = n; aracIn(); aracSifirla(); }
  // 5) gerçek harita: rastgele yerlerde atılan mermilerin kaçı hayalete varmadan engele çarpar
  let s = 12345; const rn = () => (s = (Math.imul(s, 1103515245) + 12345) >>> 0) / 4294967296;
  o.harita = { duvar: asilDuvar.length, yer: 0, atis: 0, engele: 0, kapaliYer: 0 }; duvar();
  for (let d = 0; d < 1500 && o.harita.yer < 150; d++) {
    const x = 60 + rn() * (game.worldW - 120), y = 60 + rn() * (game.worldH - 120); if (!bos(x, y, 22)) continue;
    const a = rn() * 6.283, u = 90 + rn() * (silahErisim() - 100), gx = x + Math.cos(a) * u, gy = y + Math.sin(a) * u; if (gx < 60 || gy < 60 || gx > game.worldW - 60 || gy > game.worldH - 60 || collidesWalls(gx, gy, 18)) continue;
    P.x = x; P.y = y; game.ghosts = []; kameraAniKonumla(); const h = hayalet(gx, gy); const t = nearestGhost(silahErisim(), true); o.harita.yer++; if (!t) { o.harita.kapaliYer++; continue; }
    game.projectiles = []; asil(t); const m = game.projectiles[Math.floor(game.projectiles.length / 2)]; o.harita.atis++; let vardi = false;
    for (let i = 0; i < 90 && !vardi; i++) { if (Math.hypot(m.x - h.x, m.y - h.y) < h.r + SBT.mermiVurusPay) { vardi = true; break; } if (collidesWalls(m.x, m.y, SBT.mermiDuvarYaricap)) break; m.x += m.vx / 60; m.y += m.vy / 60; }
    if (!vardi) o.harita.engele++;
  }
  // 6) süre: 40 hayalet, oyunun kendi haritası
  P.x = yer.x; P.y = yer.y; game.projectiles = []; game.ghosts = []; kameraAniKonumla(); for (let i = 0; i < 40; i++) hayalet(yer.x + (rn() - 0.5) * 600, yer.y + (rn() - 0.5) * 380);
  const orta = (f, n) => { const v = []; for (let i = 0; i < n; i++) { const t = performance.now(); f(); v.push(performance.now() - t); } v.sort((a, c) => a - c); return +v[n >> 1].toFixed(4); };
  o.sure = { aramaBin: orta(() => { for (let i = 0; i < 1000; i++) nearestGhost(silahErisim(), true); }, 15), kare: orta(kare, 600) };
  return o;
});
await b.close(); srv.close(); console.log(JSON.stringify(r)); if (hata.length) console.log(hata);
if (process.env.OLC) process.exit(0);
sina('duvarın ve kayanın arkasındaki hayalete atış yok; önü açılınca var', () => { assert.equal(r.duvarArkasi, 0); assert.equal(r.kayaArkasi, 0); assert.ok(r.acik >= 3); assert.ok(r.kutuKosesi >= 3); });
sina('yakındaki kapalıysa uzaktaki açık hayalete atar', () => { assert.ok(r.secim.n >= 3); assert.equal(r.secim.dogru, r.secim.n); });
sina('bomba engeli aşar', () => { assert.equal(r.bomba.stok, 1); assert.ok(r.bomba.hasar > 0, r.bomba.hasar); });
sina('füze önü kapalıyken atılmaz ve harcanmaz; açıkken atılır', () => { assert.deepEqual(r.roketKapali, { stok: 2, ucan: 0 }); assert.deepEqual(r.roketAcik, { stok: 1, ucan: 1 }); });
sina('kuleler: mitralyöz, saçma, buz engele atmaz; top atar', () => { for (const t of ['mitralyoz', 'sacma', 'buz']) assert.equal(r.kule[t + '-kapali'], 0, t); for (const t of ['mitralyoz', 'sacma', 'buz', 'top']) assert.ok(r.kule[t + '-acik'] > 0, t); assert.ok(r.kule['top-kapali'] > 0); });
sina('birlik: buz topu engele atılmaz; ok ve gülle atılır', () => assert.deepEqual(r.birlik, { okcu: true, buz: false, top: true }));
sina('tank: engelin arkasına kendiliğinden atmaz', () => { assert.equal(r.tank.kapali, 0); assert.ok(r.tank.acik > 0); });
sina('gerçek haritada atılan mermilerin en çok %3 kadarı engele çarpar', () => { assert.ok(r.harita.atis > 60); assert.ok(r.harita.engele <= r.harita.atis * 0.03, JSON.stringify(r.harita)); });
sina('sayfa hatası yok', () => assert.deepEqual(hata, []));
console.log(kaldi ? kaldi + ' KALDI' : 'HEPSİ GEÇTİ'); process.exit(kaldi ? 1 : 0);
