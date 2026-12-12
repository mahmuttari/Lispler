// Hayalet Avcıları — AZR1c (12 Aralık 2026, kullanıcı: "nadir eşyalar olsun bunlar 5 bölümde bir çıksın"; edinme: dükkân + sandık,
// 5 bölümde bir özel nadir sandık): sandıktan avcı zırhı ve nadir sandık (www/sandik.js, www/avci-zirh.js, www/sandik-efekt.js).
// Olasılık tablosu, tohumlu zırh seçimi (sahip olunmayan önce, onarım, telafi), 5'in katı bölümde nadir sandık, nadir sandığın
// içeriği ve alınması, sd bit maskesi gidiş-dönüşü, bir sandıktan en çok bir zırh. Altyapı azr1.test.mjs ile aynıdır.
// Çalıştırma: node test/azr1c.test.mjs   (Playwright + Chromium gerekir; WebGL için swiftshader)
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
await p.waitForFunction(() => typeof startGame === 'function' && typeof avciZirhPikapAl === 'function' && typeof bossSandiklariKur === 'function' && typeof AVCI_ZIRH_VERI !== 'undefined');

// a) olasılık tablosu
const tab = await p.evaluate(() => ({
  ol: SANDIK.olasilik.map(([k, o]) => [k, o]),
  toplam: SANDIK.olasilik.reduce((a, [, o]) => a + o, 0),
  hzr: HZR.sandik,
  kd: [sandikKademe('azirh', 0), sandikKademe('azirh', 1), sandikKademe('azirh', 2)],
}));
sina('a) olasılık toplamı 1, azirh 0,03 paranın ardında (para 0,419), öbürleri aynı; HZR.sandik 0,8/0,2; kademe renkleri', () => {
  assert.ok(Math.abs(tab.toplam - 1) < 1e-9, String(tab.toplam));
  assert.deepEqual(tab.ol.slice(0, 2), [['para', 0.419], ['azirh', 0.03]]);
  assert.deepEqual(tab.ol.slice(2), [['esya', 0.14], ['kalp', 0.12], ['elmas', 0.12], ['guc', 0.06], ['zumrut', 0.06], ['silah', 0.05], ['kostum', 0.001]]);
  assert.deepEqual(tab.hzr, { siradan: 0.8, iyi: 0.2 });
  assert.deepEqual(tab.kd, ['siradan', 'nadir', 'destansi']);
});

// b) tohumlu seçim, sahip olunmayan önce, onarım, telafi
const sec = await p.evaluate(() => {
  if (game.running) endGame(false);
  save.selectedChar = 'kinkin';
  startGame();
  game.paused = true;
  game.ghosts = []; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9;
  const ck = game.player.charKey, r = { ck };
  const sir = avciZirhListesi(ck).filter((z) => z.kademe === 'siradan').map((z) => z.id);
  r.sir = sir;
  save.zirhByChar = {};
  const a1 = avciZirhPikapAl(0, 'T1|5|3|0|' + ck);
  save.zirhByChar = {};
  const a2 = avciZirhPikapAl(0, 'T1|5|3|0|' + ck);
  r.ayni = [a1.sonuc, a1.tanim && a1.tanim.id, a2.sonuc, a2.tanim && a2.tanim.id];
  const kademeler = new Set();
  for (let i = 0; i < 20; i++) { save.zirhByChar = {}; const x = avciZirhPikapAl(1, 'K' + i); kademeler.add(x.tanim && x.tanim.kademe); }
  r.iyiKademe = [...kademeler];
  save.zirhByChar = {};
  for (const id of sir.slice(0, -1)) avciZirhVer(ck, id);
  const b1 = avciZirhPikapAl(0, 'T2');
  r.eksik = [b1.sonuc, b1.tanim && b1.tanim.id];
  save.zirhByChar[ck].sahip[sir[1]] = 1;
  const b2 = avciZirhPikapAl(0, 'T3');
  r.onar = [b2.sonuc, b2.tanim && b2.tanim.id, save.zirhByChar[ck].sahip[sir[1]], avciZirhAzami(sir[1])];
  r.tam = avciZirhPikapAl(0, 'T4').sonuc;
  const para0 = game.runPara;
  sandikPikapTopla({ kind: 'azirh', value: 0, x: game.player.x, y: game.player.y, sn: 0, sj: 0 });
  r.telafi = [game.runPara - para0, sandikTelafi(game.level || 1, 0)];
  return r;
});
sina('b) aynı tohum aynı zırh; kademe doğru; sahip olunmayan önce; hepsine sahipse onarım; hepsi tamsa telafi', () => {
  assert.equal(sec.ck, 'kinkin');
  assert.equal(sec.sir.length, 4);
  assert.equal(sec.ayni[0], 'yeni'); assert.equal(sec.ayni[2], 'yeni');
  assert.equal(sec.ayni[1], sec.ayni[3]); assert.ok(sec.sir.includes(sec.ayni[1]), String(sec.ayni[1]));
  assert.deepEqual(sec.iyiKademe, ['iyi']);
  assert.deepEqual(sec.eksik, ['yeni', sec.sir[sec.sir.length - 1]]);
  assert.equal(sec.onar[0], 'onarildi'); assert.equal(sec.onar[1], sec.sir[1]); assert.equal(sec.onar[2], sec.onar[3]);
  assert.equal(sec.tam, 'tam');
  assert.ok(sec.telafi[1] > 0); assert.equal(sec.telafi[0], sec.telafi[1]);
});

// c) nadir sandık 5 ve 10'da doğar, 4 ve 6'da doğmaz
const nd = await p.evaluate(() => {
  const ar = game._yolculukDuzen && game._yolculukDuzen.arena;
  if (!ar || !sandikAcik()) return { hazir: false };
  const cx = (ar.x0 + ar.x1) / 2, cy = YOLCULUK_AYAR.worldH / 2, sonuc = {};
  for (const L of [4, 5, 6, 10]) {
    game.sandiklar = game.sandiklar.filter((s) => !s.boss);
    game.bossGanimet = null; game.bossGanimetBitis = 0;
    game.level = L;
    const liste = bossSandiklariKur(cx, cy) || [];
    const n = liste.find((s) => s.nadir);
    sonuc[L] = { adet: liste.length, nadir: n ? { i: n.i, cesit: sandikCesit(n), boss: n.boss,
      uzak: Math.min(...liste.filter((s) => s !== n).map((s) => Math.hypot(s.x - n.x, s.y - n.y))) } : null };
  }
  return { hazir: true, sonuc };
});
sina('c) boss sandıklarına ek nadir sandık yalnız 5 ve 10. bölümde (sıra 6, mücevherli, boss, öbürlerinden ≥ 60 px)', () => {
  assert.ok(nd.hazir, 'yolculuk haritası yok');
  for (const L of [4, 6]) { assert.equal(nd.sonuc[L].adet, 3, String(L)); assert.equal(nd.sonuc[L].nadir, null, String(L)); }
  for (const L of [5, 10]) {
    assert.equal(nd.sonuc[L].adet, 4, String(L));
    const n = nd.sonuc[L].nadir;
    assert.ok(n, String(L)); assert.equal(n.i, 6); assert.equal(n.cesit, 'mucevher'); assert.equal(n.boss, true);
    assert.ok(n.uzak >= 60, String(n.uzak));
  }
});

// d) nadir sandık açılır: nadir zırh pikabı + 3 elmas; çizim hatasız; pikap alınınca nadir zırh "yeni"
const ac = await p.evaluate(() => {
  game.sandiklar = game.sandiklar.filter((s) => !s.boss);
  game.level = 5;
  if (typeof HNS === 'object') { // AZR4: nadir silah ve takı dalı dolu: nadir sandık zırh dalına döner
    for (const k of HNS.silahSira) save.ownedGuns[k] = true;
    save.takiByChar = { [game.player.charKey]: { sahip: Object.fromEntries(HNS.takiSira.map((i) => [i, true])), takili: null } };
  }
  const ar = game._yolculukDuzen.arena;
  bossSandiklariKur((ar.x0 + ar.x1) / 2, YOLCULUK_AYAR.worldH / 2);
  game.pickups = [];
  const n = game.sandiklar.find((s) => s.i === 6);
  for (const s of game.sandiklar) if (s.boss) s.t = 5;
  let cizimHata = '';
  try {
    game.camera.x = n.x - game.W / 2; game.camera.y = n.y - game.H / 2;
    render();
    sandikAc(6);
    render();
    for (const q of game.pickups) q.ucus = 0;
    render();
  } catch (e) { cizimHata = String((e && e.stack) || e); }
  if (!n.acik) sandikAc(6);
  const pk = game.pickups.filter((q) => q.sn === 6).map((q) => ({ kind: q.kind, value: q.value }));
  const zpk = game.pickups.find((q) => q.sn === 6 && q.kind === 'azirh');
  save.zirhByChar = {};
  const ck = game.player.charKey;
  if (zpk) collectPickup(zpk);
  const sahip = (save.zirhByChar[ck] && save.zirhByChar[ck].sahip) || {};
  const ids = Object.keys(sahip);
  return { pk, ids, kademe: ids.map((id) => avciZirhTanim(id).kademe), kalan: ids.map((id) => sahip[id]), azami: HZR.dayanim.nadir, acik: n.acik, cizimHata };
});
sina('d) nadir sandıktan nadir zırh pikabı ve 3 elmas; alınınca avcının nadir zırhı tam dayanımla "yeni"; çizim hatasız', () => {
  assert.equal(ac.cizimHata, '');
  assert.equal(ac.acik, true);
  assert.ok(ac.pk.some((q) => q.kind === 'azirh' && q.value === 2), JSON.stringify(ac.pk));
  assert.ok(ac.pk.some((q) => q.kind === 'elmas' && q.value === 3), JSON.stringify(ac.pk));
  assert.equal(ac.ids.length, 1);
  assert.deepEqual(ac.kademe, ['nadir']);
  assert.deepEqual(ac.kalan, [ac.azami]);
});

// e) sd maskesi gidiş-dönüşü
const mk = await p.evaluate(() => {
  sandikAc(3);
  const m = sandikDurumMaske();
  let eski = 0;
  for (const s of game.sandiklar) if (s.acik && s.i >= 0 && s.i <= 5 && s.i !== 2) eski |= (1 << s.i);
  if (game.ev && game.ev.acik) eski |= 4;
  game.sandiklar = game.sandiklar.filter((s) => !s.boss);
  sandikDurumUygula(m);
  const m2 = sandikDurumMaske();
  const nadir = game.sandiklar.find((s) => s.i === 6);
  game.sandiklar = game.sandiklar.filter((s) => !s.boss);
  sandikDurumUygula(8);
  const nadir2 = game.sandiklar.find((s) => s.i === 6), b3 = game.sandiklar.find((s) => s.i === 3);
  return { m, eski, m2, nadirAcik: !!(nadir && nadir.acik), nadir2Acik: nadir2 ? nadir2.acik : null, b3Acik: b3 ? b3.acik : null, m3: sandikDurumMaske() };
});
sina('e) maske → uygula: nadir sandık bit 6 ile korunur, eski bitler (0-5) aynı anlamda', () => {
  assert.ok(mk.m & 64, String(mk.m)); assert.ok(mk.m & 8, String(mk.m));
  assert.equal(mk.m & 63, mk.eski);
  assert.equal(mk.m2, mk.m); assert.equal(mk.nadirAcik, true);
  assert.equal(mk.nadir2Acik, false); assert.equal(mk.b3Acik, true);
  assert.equal(mk.m3, 8 | (mk.eski & 7));
});

// f) bir sandıktan en çok bir zırh
const bir = await p.evaluate(() => {
  let enCok = 0, toplam = 0, cift = 0, ciftDogru = true;
  const tur = (i, adet) => {
    for (let tz = 0; tz < adet; tz++) {
      const bolge = i <= 1 ? 1 + i * 3 : 7, tuz = 'f' + tz;
      const ic = sandikIcerik(i, tuz, 5, '-', bolge);
      const n = ic.filter((g) => g.tur === 'azirh').length;
      enCok = Math.max(enCok, n); toplam += n;
      const ham = ic.map((_, j) => sandikGanimet(i, tuz, 5, '-', bolge, j));
      if (ham.filter((g) => g.tur === 'azirh').length >= 2) { cift++; if (n !== 1) ciftDogru = false; }
    }
  };
  tur(0, 3000); tur(1, 3000); tur(3, 15000); tur(4, 3000);
  return { enCok, toplam, cift, ciftDogru };
});
sina('f) bir sandıktan en çok bir zırh (ikincisi elmasa döner); zırh ganimeti gerçekten çıkıyor', () => {
  assert.ok(bir.enCok <= 1, String(bir.enCok));
  assert.ok(bir.toplam > 0, 'hiç zırh çıkmadı');
  assert.ok(bir.ciftDogru, `çift zırh dönüşmedi (${bir.cift})`);
});

sina('g) avci-zirh.js, sandik.js ve sandik-efekt.js kodunda Math.random yok', () => {
  for (const f of ['avci-zirh.js', 'sandik.js', 'sandik-efekt.js']) {
    const kod = fs.readFileSync(path.join(WWW, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
    assert.ok(!/Math\.random/.test(kod), f);
  }
});
sina('h) sayfa hatası yok', () => assert.equal(hatalar.length, 0, hatalar.slice(0, 2).join(' | ')));

await b.close(); sunucu.close();
for (const s of sonuclar) console.log(s);
console.log(basarisiz ? `AZR1c: ${sonuclar.length - basarisiz}/${sonuclar.length} — BAŞARISIZ` : `AZR1c: ${sonuclar.length}/${sonuclar.length} geçti`);
process.exit(basarisiz ? 1 : 0);
