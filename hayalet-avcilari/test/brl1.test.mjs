// Hayalet Avcıları BRL1: yardımcı birlik (birlik.js). Çalıştırma: node test/brl1.test.mjs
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
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;
const SS = process.env.BRL1_EKRAN || '';
if (SS) fs.mkdirSync(SS, { recursive: true });
const sonuclar = [], hatalar = [];
function ok(ad, kosul, ek = '') { sonuclar.push(`${kosul ? '✓' : '✗'} ${ad}${kosul ? '' : ' ' + ek}`); }
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
try {
  const p = await b.newPage({ viewport: { width: 844, height: 390 } });
  p.on('pageerror', (e) => hatalar.push(e.message + ' @ ' + String(e.stack).split('\n').slice(1, 3).join(' ')));
  await p.addInitScript(() => {
    localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load', timeout: 90000 });
  await p.evaluate(() => {
    window.__bas = (tur, sv) => { if (game.running) endGame(false); online.mode = null; startGame(); game.paused = true; game.ghosts = []; game.spawnTimer = game.bossSpawnTimer = 1e9; brlKayit(); BRL_SIRA.forEach((x) => { save.birlik.sv[x] = sv; }); save.birlik.secili = tur; brlSifirla();
      game.walls = []; game.player.x = game.worldW / 2; game.player.y = game.worldH / 2; brl.sonX = game.player.x; brl.sonY = game.player.y; game.paused = false; const c = brlCagir(); game.paused = true; return c; };
    window.__adim = (sn, her) => { game.paused = false; for (let t = 0; t < sn; t += 1 / 60) { brlGuncelle(1 / 60); if (her) her(); } game.paused = true; };
    window.__gh = (dx, dy, ek = {}) => ({ x: game.player.x + dx, y: game.player.y + dy, r: 22, speed: 0, hp: 1e6, maxHp: 1e6, size: 40, ...ek });
  });

  const al = await p.evaluate(() => {
    save.birlik = {}; save.zumrut = 14; save.elmas = 5000; const r = { yetmez: brlYukselt('okcu') };
    save.zumrut = 15; r.ac = brlYukselt('okcu'); r.zumrut = save.zumrut; r.elmasAyni = save.elmas; r.sec = save.birlik.secili;
    while (brlYukselt('okcu')) { /* en üste kadar */ } r.sv = brlSv('okcu'); r.elmas = save.elmas; r.para = brlBedel('okcu');
    save.birlik = { sv: { okcu: 99, top: 'x' }, secili: 'yok' }; r.bozuk = JSON.stringify(brlKayit()); return r;
  });
  ok('zümrüt yetmeyince açılmaz, yetince açılır ve seçilir', !al.yetmez && al.ac && al.zumrut === 0 && al.elmasAyni === 5000 && al.sec === 'okcu', JSON.stringify(al));
  ok('elmasla 10. seviyeye çıkar (toplam 2215)', al.sv === 10 && al.elmas === 5000 - 2215 && al.para === null, JSON.stringify(al));
  ok('bozuk kayıt temizlenir', (() => { const k = JSON.parse(al.bozuk); return k.secili === 'okcu' && k.sv.okcu === 10 && k.sv.top === 0 && k.sv.mizrak === 0 && k.sv.buz === 0; })(), al.bozuk);

  const say = await p.evaluate(() => [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((sv) => { __bas('okcu', sv); return brl.asker.length; }));
  ok('seviyeye göre 3 ile 7 arası asker', say.join() === '3,3,5,5,5,5,6,6,7,7', say.join());

  const gel = await p.evaluate(() => { __bas('okcu', 3); const P = game.player, ilk = brl.asker.map((a) => Math.hypot(a.x - P.x, a.y - P.y)); const arka = brl.asker.every((a) => (a.x - P.x) * brl.yon.x + (a.y - P.y) * brl.yon.y < -200); const en = ilk.slice(); __adim(3, () => brl.asker.forEach((a, i) => { en[i] = Math.min(en[i], Math.hypot(a.x - P.x, a.y - P.y)); })); return { ilk: Math.min(...ilk), arka, en, son: brl.asker.map((a) => Math.hypot(a.x - P.x, a.y - P.y)), ikinci: brlCagir() }; });
  // YLD1: sırasına varan asker serbest gezer (en çok 175 px); varış 3 sn içindeki en yakın uzaklıktan ölçülür
  ok('arkadan koşup avcının yanına varır, sonra çevresinde kalır', gel.ilk > 250 && gel.arka && gel.en.every((d) => d < 130) && gel.son.every((d) => d < 190), JSON.stringify(gel));
  const on = await p.evaluate(() => { const r = {}; for (const tur of BRL_SIRA) { __bas(tur, 10); game.ghosts = [__gh(130, 0, { isBoss: true, hp: 100, maxHp: 100 })]; __adim(3); const y = brl.asker.map((a) => brlYer(a.i, 7)); let en = 1e9; y.forEach((a, i) => y.forEach((b, j) => { if (i < j) en = Math.min(en, Math.hypot(a.x - b.x, a.y - b.y)); })); __adim(38); r[tur] = [100 - game.ghosts[0].hp, en]; }
    save.birlik = { sv: { okcu: 5 }, secili: 'okcu' }; const eski = brlSv('okcu'), b = brlBedel('okcu'); return { r, eski, b }; });
  ok('10. seviyede 7 asker ayrı yerlerde durur, boss tavanı yine %10', Object.values(on.r).every((x) => x[0] > 0 && x[0] <= 10.001 && x[1] > 40), JSON.stringify(on.r));
  ok('5/5 olan kayıt 5. seviyede kalır, sırada 6. seviye (220 elmas) var', on.eski === 5 && on.b.n === 220, JSON.stringify(on));
  ok('birlik sahadayken ikinci kez çağrılmaz', gel.ikinci === false);

  const v = await p.evaluate(() => { const r = {}; for (const tur of BRL_SIRA) { __bas(tur, 1); game.ghosts = [__gh(120, 0), __gh(150, 30), __gh(900, 0)]; __adim(8); const an = performance.now(); r[tur] = { h: game.ghosts.map((g) => +(1e6 - g.hp).toFixed(1)), yavas: game.ghosts.some((g) => (g._kuleBuzSon || 0) > an - 60) }; } return r; });
  ok('dört birlik de yakındakine vurur, uzaktakine vurmaz', Object.values(v).every((x) => x.h[0] + x.h[1] > 0 && x.h[2] === 0), JSON.stringify(v));
  ok('yalnız buz büyücüsü yavaşlatır', v.buz.yavas && !v.okcu.yavas && !v.top.yavas && !v.mizrak.yavas, JSON.stringify(v));

  const boss = await p.evaluate(() => { const r = {}; for (const tur of BRL_SIRA) { __bas(tur, 5); game.ghosts = [__gh(130, 0, { isBoss: true, hp: 100, maxHp: 100 })]; __adim(27); r[tur] = 100 - game.ghosts[0].hp; } return r; });
  ok('boss tavanı: bir çağrıda en çok %10', Object.values(boss).every((x) => x > 0 && x <= 10.001), JSON.stringify(boss));

  const son = await p.evaluate(() => { __bas('top', 1); __adim(18.5); const a = brl.asker.map((x) => x.durum).join(); __adim(3); const r = { a, n: brl.asker.length, bekle: brl.bekle, erken: (game.paused = false, brlCagir()) }; __adim(45); game.paused = false; r.sonra = brlCagir(); game.paused = true; return r; });
  ok('18 sn sonra sevinip gider, 45 sn dolunca yine çağrılır', /sevin/.test(son.a) && son.n === 0 && son.bekle > 40 && !son.erken && son.sonra, JSON.stringify(son));

  const takip = await p.evaluate(() => { __bas('okcu', 5); __adim(2); let enUzak = 0; __adim(6, () => { game.player.x += Math.min(260 / 60, Math.max(0, game.worldW - 80 - game.player.x)); }); __adim(1.5); enUzak = Math.max(...brl.asker.map((a) => Math.hypot(a.x - game.player.x, a.y - game.player.y))); return { enUzak, sol: brl.asker.every((a) => a.x < game.player.x + 5) }; });
  ok('yürüyen avcıdan kopmaz (YLD1: sırada değil, serbest gezer)', takip.enUzak < 270, JSON.stringify(takip));

  const duvar = await p.evaluate(() => { __bas('okcu', 1); __adim(2); const P = game.player; game.walls = [{ x: P.x + 60, y: P.y - 260, w: 40, h: 520 }]; P.x += 230; brl.sonX = P.x; __adim(5); return { engel: collidesWalls(P.x - 150, P.y, 10), ic: brl.asker.some((a) => collidesWalls(a.x, a.y, 8)), uz: brl.asker.map((a) => Math.round(Math.hypot(a.x - P.x, a.y - P.y))) }; });
  ok('duvara takılmaz, içinde kalmaz', duvar.engel && !duvar.ic && duvar.uz.every((d) => d < 160), JSON.stringify(duvar));

  const cev = await p.evaluate(() => { __bas('okcu', 1); online.mode = 'client'; __adim(0.1); const r = { n: brl.asker.length, gizli: document.getElementById('birlik-btn').style.display, c: (game.paused = false, brlCagir()) }; online.mode = null; game.paused = true; return r; });
  ok('çevrimiçinde kapalı', cev.n === 0 && cev.gizli === 'none' && cev.c === false, JSON.stringify(cev));

  await p.evaluate(() => { __bas('okcu', 3); brlSifirla(); brlDugmeYaz(true); game.paused = false; });
  const kutu = await p.locator('#birlik-btn').boundingBox();
  await p.mouse.click(kutu.x + kutu.width / 2, kutu.y + kutu.height / 2);
  ok('düğmeye dokununca birlik çağrılır', await p.evaluate(() => brl.asker.length === 5));
  await p.mouse.move(kutu.x + 20, kutu.y + 20); await p.mouse.down(); await p.waitForTimeout(600); await p.mouse.up();
  ok('basılı tutunca seçme paneli açılır', await p.evaluate(() => document.querySelectorAll('#birlik-panel.open .birlik-sec').length === 4));
  await p.locator('.birlik-sec').nth(3).click();
  ok('panelden birlik değişir', await p.evaluate(() => save.birlik.secili === 'top' && !document.getElementById('birlik-panel').classList.contains('open')));

  const mag = await p.evaluate(() => { endGame(false); save.birlik = {}; save.zumrut = 100; save.elmas = 100; currentShopTab = 'upgrades'; refreshShop(); const o = document.querySelectorAll('.birlik-oge'); o[0].querySelector('button').click(); return { n: o.length, sv: brlSv('okcu'), z: save.zumrut, yazi: document.querySelector('.birlik-oge button').textContent }; });
  ok('mağazada dört satır; zümrütle açılır, sonra elmas ister', mag.n === 4 && mag.sv === 1 && mag.z === 85 && /💎 20/.test(mag.yazi), JSON.stringify(mag));
  const eksik = await p.evaluate(async () => { const y = []; for (const tur of BRL_SIRA) for (const k of BRL_KARE) y.push(tur + '-' + k); y.push('boru', 'ok', 'buz-top', 'buz-patla', 'dur', 'toz'); const r = []; for (const a of y) if (!(await fetch(brlYol(a))).ok) r.push(a); return r; });
  // BRL2: 3B kare sayfaları
  const uc = await p.evaluate(async () => { const r = {}; for (const tur of BRL_SIRA) { brl.resim = {}; brlResimYukle(tur); const im = brl.resim[tur + '-3b']; await im.decode().catch(() => {}); for (const k of ['dur', 'nisan', 'atis']) { if (!(await fetch(brlYol(tur + '-3b-' + k))).ok) r.eksik = tur + k; } r[tur] = im.naturalWidth + 'x' + im.naturalHeight; } r.bellek = Object.keys(brl.resim).filter((k) => /-3b$/.test(k)).length; return r; });
  ok('dört 3B sayfa 16 kare × 8 yön, bellekte yalnız seçili', ['okcu', 'mizrak', 'buz', 'top'].every((t) => uc[t] === '4096x2048') && uc.bellek === 1 && !uc.eksik, JSON.stringify(uc));
  const yon = await p.evaluate(() => { const s = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]].map(([x, y]) => brlSatir({ aci: Math.atan2(y, x) })); const a = { aci: Math.PI * 0.9 }; brlDon(a, -Math.PI * 0.9, 0.03); return { s: s.join(''), kisa: a.aci > Math.PI * 0.9, kos: [0, 0.8, 5.9].map((faz) => brlSutun({ kosu: true, faz })).join() }; });
  ok('sekiz yön doğru satırda, dönüş kısa yoldan', yon.s === '01234567' && yon.kisa && yon.kos === '0,1,7', JSON.stringify(yon));
  const yedek = await p.evaluate(async () => { const eski = brlYol; __bas('okcu', 1); brl.resim = {}; brl.resim['okcu-3b'] = new Image(); brl.resim['okcu-3b'].src = 'gorsel/birlik/yok-boyle.webp'; await new Promise((r) => setTimeout(r, 400)); for (const k of BRL_KARE) brlResim('okcu-' + k); await new Promise((r) => setTimeout(r, 600)); const c = document.createElement('canvas').getContext('2d'); let n = 0; const d = c.drawImage; c.drawImage = function (im, ...q) { if (/okcu-(kos|dur|nisan|atis)/.test(im.src || '')) n++; return d.call(this, im, ...q); }; brl.asker.forEach((x) => { x.gecik = 0; x.gor = 1; }); brlZeminCiz(c); brl.resim = {}; return n; });
  ok('3B sayfa yüklenemezse eski kareler çizilir', yedek === 3, String(yedek));
  ok('bütün görseller yerinde', eksik.length === 0, eksik.join());
  ok('sayfa hatası yok', hatalar.length === 0, hatalar.slice(0, 3).join(' | '));
} catch (e) { ok('sınama yürüdü', false, e.message); }
await b.close(); sunucu.close();
console.log(sonuclar.join('\n'));
process.exit(sonuclar.some((s) => s.startsWith('✗')) ? 1 : 0);
