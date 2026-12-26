// HTP2: Hayalet Topu gerçek çevrimiçi odada (Firebase emülatörü + gerçek kurallar, yerel deneme sunucusu üzerinden).
// Önce: node araclar/htp_ortak_deneme.mjs --acma   Sonra: node test/htp2-oda.test.mjs [adres]
import assert from 'node:assert/strict'; import fs from 'node:fs'; import { pathToFileURL } from 'node:url';
const KOK = process.argv[2] || 'http://127.0.0.1:8799', CIK = process.env.HTP_CIK || '', SAAT = Number(process.env.HTP_SAAT || 0), SUNUCU = process.env.HTP_SUNUCU || '0'; // HTP_SUNUCU=yerel: node sunucu/node-sunucu.mjs --port 8787 de açık olmalı
const { chromium } = await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href);
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--disable-renderer-backgrounding', '--disable-background-timer-throttling', '--disable-backgrounding-occluded-windows', '--mute-audio'] });
let hata = 0; const disari = new Set(), sayfaHatasi = [];
const sina = async (ad, fn) => { try { const x = await fn(); console.log('✓ ' + ad + (x ? ' ' + x : '')); } catch (e) { hata++; console.log('✗ ' + ad + ': ' + String(e.message).split('\n').slice(0, 4).join(' ')); } };
async function ac(ad, ek, gecikme, saat = 0) {
  const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true }), p = await ctx.newPage();
  p.on('pageerror', (e) => sayfaHatasi.push(ad + ': ' + e.message));
  p.on('request', (r) => { const h = new URL(r.url()); if (/^http|^ws/.test(h.protocol) && h.host !== new URL(KOK).host) disari.add(h.host); });
  p.on('websocket', (w) => { const h = new URL(w.url()).host; if (h !== new URL(KOK).host) disari.add('ws ' + h); });
  await p.addInitScript((saat) => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); if (saat) { const D = Date; window.Date = class extends D { constructor(...a) { if (a.length) super(...a); else super(D.now() + saat); } static now() { return D.now() + saat; } }; } }, saat);
  await p.goto(`${KOK}/index.html?sunucu=${SUNUCU}&oto=1&${ek}`, { waitUntil: 'load' }); await p.waitForTimeout(300);
  await p.evaluate((ad) => { save.playerName = ad; persistSave(); try { localStorage.setItem(VERSION_KEY, APP_VERSION); } catch (_) {} }, ad);
  if (gecikme) { const c = await ctx.newCDPSession(p); await c.send('Network.enable'); await c.send('Network.emulateNetworkConditions', { offline: false, latency: gecikme, downloadThroughput: 2e6, uploadThroughput: 75e4 }); }
  // Oyuncu ölmesin: maç dışındaki oyun sınamanın konusu değil
  await p.evaluate(() => { setInterval(() => { if (game.player && !game.player.dead) { game.player.invuln = 2; game.player.hp = 3; } }, 100); });
  return { ad, ctx, p };
}
const bekle = (s, fn, arg, ms = 25000) => s.p.waitForFunction(fn, arg, { timeout: ms, polling: 50 });
const durum = (s) => s.p.evaluate(() => { const m = htp.m; return m ? { mac: m.mac, ben: m.ben, hakem: !!m.d, kim: m.hakem, devir: m.devir, koltuk: m.koltuk.join('.'), robot: Object.values(m.oy).map((o) => +!!o.robot).join(''), olay: m.v.g && m.v.g.o, skor: m.v.g && [m.v.g.a, m.v.g.b], kare: m.olcum.kare, zip: m.olcum.zip, uzun: m.olcum.uzun, pay: Math.round(m.d ? m.tmp.pay : m.pay), kalan: m.v.g && m.v.g.kalan, bitti: m.bitti } : null; });
async function kur(n, ek, gecikme = [], saat = []) {
  const S = []; for (let i = 0; i < n; i++) S.push(await ac('Oyuncu' + (i + 1), ek, gecikme[i], saat[i]));
  await S[0].p.evaluate(async () => { await openOnline(); openCreateRoom(); await submitCreateRoom(); });
  const oda = await S[0].p.evaluate(() => online.roomId); assert.match(oda || '', /^[A-Z0-9]{6}$/, 'oda kurulamadı');
  for (const s of S.slice(1)) { await katil(s, oda); await bekle(s, () => online.cachedRoom && online.cachedRoom.players[online.uid]); await s.p.evaluate(async () => { await toggleReady(); }); }
  await bekle(S[0], () => document.getElementById('lobby-start-btn').style.display !== 'none');
  await S[0].p.evaluate(async () => { await startMpGame(); });
  return { S, oda };
}
const katil = (s, oda) => s.p.evaluate(async (kod) => { await openOnline(); await openRoomList(); document.getElementById('room-code-input').value = kod; kodlaKatil(); }, oda);
const kapat = async (S) => { for (const s of S) await s.ctx.close().catch(() => {}); };
const hepsiMacta = (S, ms = 30000) => Promise.all(S.map((s) => bekle(s, () => htp.m && htp.m.v.g, null, ms)));
const ekran = async (s, ad) => { if (CIK) { fs.mkdirSync(CIK, { recursive: true }); await s.p.screenshot({ path: `${CIK}/${ad}.png` }); } };
const SEC = (process.env.HTP_SINA || '2,3,4,6,dus,kurucu,bolum,cik,eski').split(',');

for (const n of [2, 3, 4, 6]) if (SEC.includes(String(n))) {
  let S = []; await sina(`${n} kişilik oda: herkes aynı maçta, sonra oyuna dönülür`, async () => {
    ({ S } = await kur(n, 'hilk=1&hbolum=4&hsure=25', [0, 60, 120, 60, 0, 0], [0, SAAT, -SAAT, 0]));
    await hepsiMacta(S).catch(async (e) => { console.log('  ' + JSON.stringify(await Promise.all(S.map((s) => s.p.evaluate(() => ({ m: !!htp.m, kos: game.running, mod: online.mode, fark: online.sunucuFarki, simdi: sunucuSimdi() - Date.now(), oda: htpOda, uygun: htpUygun(), gh: Object.values(htpOyuncular()).map((p) => p.gh), sv: Object.values(htpOyuncular()).map((p) => p.sv), yuk: !!game._yukle, bek: !!game._bykTut })))), null, 1)); throw e; }); await S[0].p.waitForTimeout(12000); await ekran(S[n - 1], `oda-${n}`);
    const D = await Promise.all(S.map(durum)); if (process.env.HTP_GEC) console.log("  gec " + JSON.stringify(await Promise.all(S.map((s) => s.p.evaluate(() => ({ gec: htp.m.gec, tmp: { g: htp.m.tmp.gec, a: htp.m.tmp.asagi }, fark: online.sunucuFarki, yolda: htpOda.yolda }))))));
    console.log('  ' + JSON.stringify(D));
    assert.ok(D.every((d) => d), 'maçta olmayan var'); assert.equal(new Set(D.map((d) => d.mac + d.koltuk)).size, 1, 'maç/koltuk farklı');
    assert.equal(new Set(D.map((d) => d.ben)).size, n, 'koltuklar çakışıyor'); assert.equal(D.filter((d) => d.hakem).length, 1, 'tek hakem yok');
    if (n === 2) assert.equal(D[0].ben % 2, D[1].ben % 2, 'iki kişi aynı takımda değil');
    for (const d of D) { assert.equal(d.robot.split('1').length - 1, Math.max(4, n) - n, 'robot sayısı'); assert.ok(d.uzun <= 160, 'paket uzun'); assert.ok(d.zip <= 2, 'zıplama ' + d.zip); }
    assert.ok(Math.max(...D.map((d) => d.olay)) - Math.min(...D.map((d) => d.olay)) <= 4, 'olay sayısı ayrıştı');
    await Promise.all(S.map((s) => bekle(s, () => htp.m && htp.m.bitti, null, 40000)));
    const K = await Promise.all(S.map(durum)); assert.equal(new Set(K.map((d) => d.skor.join('-'))).size, 1, 'sonuç farklı ' + JSON.stringify(K.map((d) => d.skor)));
    await Promise.all(S.map((s) => bekle(s, () => !htp.m, null, 15000))); await S[0].p.waitForTimeout(4000);
    const O = await Promise.all(S.map((s) => s.p.evaluate(() => ({ kos: game.running, mod: online.mode, don: !!game._htpMac, m: !!htp.m, oyuncu: Object.keys(online.cachedRoom.players).length }))));
    if (SUNUCU !== '0') assert.ok((await Promise.all(S.map((s) => s.p.evaluate(() => AgSunucu.bagliMi() && AgSunucu.istatistik.kopma === 0 && !game.player.dead && game.ghosts.some((g) => g.sunucu))))).every(Boolean), 'oda sunucusu bağlantısı ya da hayaletleri yok');
    assert.ok(O.every((o) => o.kos && o.mod && !o.don && !o.m && o.oyuncu === n), JSON.stringify(O)); return 'sonuç ' + K[0].skor.join('-');
  }); await kapat(S);
}
if (SEC.includes('dus')) { let S = []; await sina('oyuncu düşer: yerine robot; sonradan katılan boş koltuğu alır', async () => {
  let oda; ({ S, oda } = await kur(3, 'hilk=1&hsure=90')); await hepsiMacta(S); await S[0].p.waitForTimeout(3000);
  await S[2].ctx.close(); S.length = 2; await S[0].p.waitForTimeout(9000);
  let D = await Promise.all(S.map(durum)); console.log('  düştü ' + JSON.stringify(D)); assert.ok(D.every((d) => d && d.robot.split('1').length - 1 === 2), 'robot yerini almadı');
  const y = await ac('Yeni', 'hilk=1'); S.push(y); await katil(y, oda); await bekle(y, () => htp.m && htp.m.ben !== null, null, 30000); await y.p.waitForTimeout(3000);
  D = await Promise.all(S.map(durum)); console.log('  katıldı ' + JSON.stringify(D)); assert.equal(new Set(D.map((d) => d.ben)).size, 3); assert.ok(D.every((d) => d.robot.split('1').length - 1 === 1), 'yeni oyuncu robot görünüyor');
}); await kapat(S); }
if (SEC.includes('kurucu')) { let S = []; await sina('kurucunun bağlantısı kopar ve döner: maç sürer, skor geri gitmez, hakem tek kalır', async () => {
  ({ S } = await kur(3, 'hilk=1&hsure=90')); await hepsiMacta(S); await S[0].p.waitForTimeout(8000);
  const once = await Promise.all(S.map(durum)); await S[0].ctx.setOffline(true); await S[0].p.evaluate(() => fbDb().goOffline());
  await S[1].p.waitForTimeout(6000); let D = await Promise.all(S.slice(1).map(durum)); console.log('  koptu ' + JSON.stringify(D));
  assert.ok(D.every((d) => d), 'maç kapandı'); assert.equal(D.filter((d) => d.hakem).length, 1); assert.ok(D[0].olay >= once[1].olay, 'geri sardı'); assert.ok(D[0].kalan < once[1].kalan - 3, 'maç durdu');
  const ara = D[0]; await S[0].ctx.setOffline(false); await S[0].p.evaluate(() => fbDb().goOnline()); await S[1].p.waitForTimeout(7000);
  D = await Promise.all(S.map(durum)); console.log('  döndü ' + JSON.stringify(D)); assert.equal(D.filter((d) => d && d.hakem).length, 1, 'hakem sayısı'); assert.ok(D[1].olay >= ara.olay, 'geri sardı');
  assert.ok(D[0], 'eski kurucu maçta değil'); assert.equal(D[0].skor.join(), D[1].skor.join());
}); await kapat(S); }
if (SEC.includes('bolum')) { let S = []; await sina('bölümler arasında: ilk bölümde maç yok, hbolum=2 ile iki bölüm geçince başlar; oyun aynı bölümde sürer', async () => {
  ({ S } = await kur(2, 'hbolum=2&hsure=5')); await Promise.all(S.map((s) => bekle(s, () => game.running && online.mode))); await S[0].p.waitForTimeout(5000);
  assert.ok((await Promise.all(S.map(durum))).every((d) => !d), 'ilk bölümde açıldı');
  const gec = async () => { const e = await S[0].p.evaluate(() => { const l = game.level; nextLevel(); return l; }); await bekle(S[0], (l) => game.level > l && !game._yukle && !game._bykTut, e, 30000); };
  await gec(); await S[0].p.waitForTimeout(5000); assert.ok(!(await durum(S[0])), 'bir bölümde açıldı'); await gec(); await hepsiMacta(S);
  await ekran(S[1], 'bolum-arasi'); const l = await S[0].p.evaluate(() => game.level); await Promise.all(S.map((s) => bekle(s, () => !htp.m, null, 40000))); await S[0].p.waitForTimeout(4000);
  const O = await Promise.all(S.map((s) => s.p.evaluate(() => [game.running, game.level, !!htp.m, !!game._htpMac]))); assert.deepEqual(O, [[true, l, false, false], [true, l, false, false]]);
}); await kapat(S); }
if (SEC.includes('cik')) { let S = []; await sina('✕: konuk dinlenir (robot oynar) ve döner; kurucu maçı herkes için bitirir', async () => {
  ({ S } = await kur(2, 'hilk=1&hsure=90')); await hepsiMacta(S); await S[0].p.waitForTimeout(4000); const X = (s) => s.p.evaluate(() => htp.m.el.el.querySelector('.yrs-cik').click());
  await X(S[1]); await S[0].p.waitForTimeout(2000); let D = await Promise.all(S.map(durum)); assert.deepEqual(D.map((d) => d.robot), ['0111', '0111']);
  await X(S[1]); await S[0].p.waitForTimeout(2000); D = await Promise.all(S.map(durum)); assert.deepEqual(D.map((d) => d.robot), ['0101', '0101']);
  await X(S[0]); await Promise.all(S.map((s) => bekle(s, () => !htp.m, null, 20000))); await S[0].p.waitForTimeout(3000); assert.ok((await Promise.all(S.map((s) => s.p.evaluate(() => game.running && !htp.m)))).every(Boolean), 'yeniden açıldı');
}); await kapat(S); }
if (SEC.includes('eski')) { let S = []; await sina('odada eski sürümlü avcı varsa ya da oda gizli hayalet odasıysa maç açılmaz', async () => {
  ({ S } = await kur(2, 'hilk=1&hsure=5')); // oyun açılır açılmaz ikincisi eski sürüm gibi yazılır
  await S[1].p.evaluate(() => rtdb.patch(`rooms/${online.roomId}/players/${online.uid}`, { sv: 6 })); await S[0].p.waitForTimeout(8000);
  assert.ok((await Promise.all(S.map(durum))).every((d) => !d)); await kapat(S);
  ({ S } = await kur(2, '')); await S[0].p.evaluate(() => rtdb.patch(`rooms/${online.roomId}`, { gzh: true })); await S[0].p.waitForTimeout(1000); assert.equal(await S[0].p.evaluate(() => htpUygun()), false);
}); await kapat(S); }
await sina('sayfa hatası yok', () => assert.deepEqual(sayfaHatasi, []));
await sina('oyun ağdan dışarı çıkmadı (yalnız Firebase kitaplığı)', () => { assert.deepEqual([...disari].filter((h) => h !== 'www.gstatic.com' && h !== 'ws 127.0.0.1:8787'), []); });
await b.close(); console.log(hata ? hata + ' HATA' : 'TAMAM'); process.exit(hata ? 1 : 0);
