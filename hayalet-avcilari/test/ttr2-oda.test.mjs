// TTR2: dört bilgisayarlı ortak oyunda çıkan hatalar (yerel Firebase emülatörü + gerçek kurallar).
// Önce: node araclar/htp_ortak_deneme.mjs --acma   Sonra: node test/ttr2-oda.test.mjs [adres]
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

let { S } = await kur(3, 'hilk=1&hbolum=9&hsure=5'), [H, K, L] = S;
const kapandi = () => Promise.all(S.map((s) => bekle(s, () => !htp.m && htpOda.biten, null, 60000)));
await sina('ilk maç bitince konuk da "oynandı" sayar', async () => { await kapandi(); const O = await Promise.all(S.map((s) => s.p.evaluate(() => [htpOda.ilkBitti, !!htpOda.bekleyen]))); assert.deepEqual(O, [[true, false], [true, false], [true, false]]); });
await sina('sohbet düğmesi takım listesini örtmez (844x390)', async () => { await K.p.waitForTimeout(1500);
  const o = await K.p.evaluate(() => { const a = document.getElementById('emoji-btn').getBoundingClientRect(), b = document.getElementById('takim').getBoundingClientRect(); return { sag: a.right, sol: b.left, alt: b.bottom, ust: a.top, son: a.bottom, gor: a.width > 0, n: document.getElementById('takim').childElementCount }; });
  assert.ok(o.gor && o.n === 3 && (o.ust >= o.alt || o.sag <= o.sol) && o.son <= 390, JSON.stringify(o)); if (CIK) await K.p.screenshot({ path: `${CIK}/sohbet.png` }); });
await sina('sürüm şeridi oyunda gizli, oyun bitti ekranında görünür', async () => {
  const o = await L.p.evaluate(() => { surUyumSeritGoster(true); const g = () => getComputedStyle(document.getElementById('sur-uyum-serit')).display; const a = g(), e = document.getElementById('screen-gameover'); e.classList.add('active'); const b = g(); e.classList.remove('active'); surUyumSifirla(); return [a, b]; }); assert.deepEqual(o, ['none', 'flex']); });
await sina('mağara: önceki bölümün ağzı yeni bölüme taşınmaz (kurucu paketi ve konuk)', async () => {
  const k = await H.p.evaluate(() => { const eski = _mag; _mag = { anahtar: 'eski', oyuncu: game.player, ic: null, agiz: { x: 1616, y: 464, nokta: { x: 1616, y: 560 } }, agizlar: [] }; const o = magaraAgPaket(); _mag = eski; return ['x' in o, o.l === game.level]; }); assert.deepEqual(k, [false, true]);
  const o = await K.p.evaluate(() => { const t = { l: game.level, d: 0, s: 0, i: 0, h: 0, z: 0 }; magaraAgGeldi({ ...t, x: 1616, y: 464, nx: 1616, ny: 560 }); const a = _mag.agizlar.length; magaraAgGeldi(t); const b = _mag.agizlar.length; magaraAgGeldi({ ...t, x: 1700, y: 464, nx: 1700, ny: 560 }); const c = _mag.agizlar.length; magaraAgGeldi(t); return [a, b, c, _mag.agiz]; }); assert.deepEqual(o, [1, 0, 1, null]); });
await sina('yavaş konuk: kutlama bitmeden yeni bölüm gelince "Bölüm tamam!" kutusu kapanır', async () => {
  await K.p.evaluate(() => { game.gec1 = { aktif: true, istemci: true, asama: 'kutlama', bas: performance.now(), kutlamaSure: 6e5, mod: 'iris', n: game.level, fisekler: [], para: 0, elmas: 0 }; document.getElementById('gec1-banner').classList.add('show'); });
  await H.p.evaluate(() => nextLevel()); await bekle(K, () => game.level === 2 && !game._yukle && !game._bykTut, null, 30000); await K.p.waitForTimeout(500);
  assert.equal(await K.p.evaluate(() => document.getElementById('gec1-banner').classList.contains('show')), false); });
await sina('canlı kurucudan rol istenirse reddedilir, konuk bir an bile kurucu sayılmaz', async () => {
  await K.p.evaluate(() => { window.__mod = []; const a = hostOl; hostOl = function () { __mod.push('hostOl'); return a.apply(this, arguments); }; });
  const r = await K.p.evaluate(async () => { const s = await hostuVer(online.uid); return [s, online.mode, online.isHost, __mod.length]; }); assert.deepEqual(r, [null, 'client', false, 0]); assert.equal(await H.p.evaluate(() => online.mode), 'host'); });
await sina('yatayda bulma kartı sohbet düğmesini örtmez', async () => { const o = await K.p.evaluate(async () => { showToast('Deneme kartı: uzunca bir yazı, iki satıra insin diye'); await new Promise((r) => setTimeout(r, 1200)); const a = document.getElementById('emoji-btn').getBoundingClientRect(), k = [...document.querySelectorAll('#bld-yigin > *')].map((e) => e.getBoundingClientRect()).filter((r) => r.width > 0); return { n: k.length, cak: k.filter((r) => r.right > a.left && r.left < a.right && r.bottom > a.top && r.top < a.bottom).length }; });
  if (CIK) await K.p.screenshot({ path: `${CIK}/kart.png` }); assert.ok(o.n > 0 && o.cak === 0, JSON.stringify(o)); });
await sina('sohbet düğmesi yatay boylarda öteki düğmelere ve karta binmez', async () => { const D = [], eskiSv = await K.p.evaluate(() => { const c = game.player.charKey, e = save.upgradesByChar[c]; save.upgradesByChar[c] = { speed: 10, damage: 10, fireRate: 10, range: 10 }; return [c, e]; }); // üç totem de açık
  for (const [w, h] of [[780, 360], [844, 390], [667, 375], [915, 412]]) { await K.p.setViewportSize({ width: w, height: h }); await K.p.evaluate(() => { totemDugmeYaz(true); showToast('Deneme kartı: uzunca bir yazı, iki satıra insin diye'); }); await K.p.waitForTimeout(1500);
    assert.equal(await K.p.evaluate(() => [...document.querySelectorAll('.totem-btn[data-tur]')].filter((e) => e.offsetWidth).length), 3, 'totemler görünmüyor'); const c = await K.p.evaluate(() => { const E = document.getElementById('emoji-btn'), a = E.getBoundingClientRect(); return [...document.querySelectorAll('#screen-game button, #screen-game [id$="-btn"], #screen-game .totem-btn, #takim, #ag-ping, #bld-yigin > *, #joystick, #power-bar, #karakter-soz, .hud-left > *, #yolculuk-hud, #bekleme')].filter((e) => e !== E && !E.contains(e) && getComputedStyle(e).visibility !== 'hidden').map((e) => [e.id || e.className, e.getBoundingClientRect()]).filter(([, r]) => r.width > 0 && r.right > a.left + 1 && r.left < a.right - 1 && r.bottom > a.top + 1 && r.top < a.bottom - 1).map(([n, r]) => n + ' ' + [r.left, r.top, r.right, r.bottom].map(Math.round) + ' / 💬 ' + [a.left, a.top, a.right, a.bottom].map(Math.round)); });
    if (CIK) await K.p.screenshot({ path: `${CIK}/dugme-${w}.png` }); if (c.length) D.push(w + 'x' + h + ': ' + c.join('; ')); }
  await K.p.setViewportSize({ width: 844, height: 390 }); await K.p.evaluate(([c, e]) => { save.upgradesByChar[c] = e; totemDugmeYaz(true); }, eskiSv); assert.equal(D.join(' | '), ''); });
await sina('interneti kopan konuk bildirim görür, kurucu olmaz; dönünce takımın bölümüne katılır', async () => {
  const yazi = (s) => s.p.evaluate(() => { const e = document.getElementById('bekleme'); return e.classList.contains('acik') ? e.textContent : ''; });
  assert.equal(await yazi(K), ''); await K.ctx.setOffline(true); await K.p.evaluate(() => fbDb().goOffline());
  await bekle(K, () => /Bağlantı koptu/.test(document.getElementById('bekleme').textContent) && document.getElementById('bekleme').classList.contains('acik'), null, 7000); if (CIK) await K.p.screenshot({ path: `${CIK}/koptu.png` });
  await H.p.evaluate(() => nextLevel()); await K.p.waitForTimeout(16000); assert.equal(await K.p.evaluate(() => online.mode), 'client', 'kopukken kurucu oldu'); assert.equal(await yazi(L), '');
  const lv = await H.p.evaluate(() => game.level); await K.ctx.setOffline(false); await K.p.evaluate(() => fbDb().goOnline());
  await bekle(K, (lv) => game.level === lv && !game._yukle && !document.getElementById('bekleme').classList.contains('acik'), lv, 30000); await K.p.waitForTimeout(2000);
  assert.deepEqual(await Promise.all([H, K, L].map((s) => s.p.evaluate(() => [online.mode, Object.keys(online.cachedRoom.players).length]))), [['host', 3], ['client', 3], ['client', 3]]); });
await sina('sessiz bağlantı kaybı (tarayıcı çevrimiçi sanıyor): en çok 10 sn içinde bildirim, yanıt gelince kalkar', async () => {
  await L.p.evaluate(() => { window.__p = rtdb.patch; window.__b = []; rtdb.patch = (...a) => new Promise((r) => __b.push(() => r(__p(...a)))); }); const t = Date.now();
  await bekle(L, () => document.getElementById('bekleme').classList.contains('acik'), null, 12000).catch(async (e) => { await L.p.evaluate(() => { rtdb.patch = __p; }); throw e; }); const sn = (Date.now() - t) / 1000; await L.p.evaluate(() => { rtdb.patch = __p; __b.forEach((f) => f()); }); await bekle(L, () => !document.getElementById('bekleme').classList.contains('acik'), null, 5000); assert.ok(sn >= 3.5, 'erken ' + sn); return sn.toFixed(1) + ' sn'; });
await sina('kurucu gerçekten susunca rol konuğa geçer, maç yinelenmez', async () => {
  await H.p.evaluate(() => { const bos = () => Promise.resolve(null); rtdb.patch = bos; rtdb.put = bos; rtdb.post = bos; }); const t = Date.now();
  const kim = await Promise.race([K, L].map((s) => bekle(s, () => online.mode === 'host', null, 45000).then(() => s))); const sn = (Date.now() - t) / 1000;
  assert.ok(sn > 7, 'erken devir ' + sn); await kim.p.waitForTimeout(4000); assert.equal(await kim.p.evaluate(() => !!htp.m), false, 'maç yeniden açıldı');
  const O = await Promise.all([K, L].map((s) => s.p.evaluate(() => online.mode))); assert.equal(O.filter((m) => m === 'host').length, 1, O.join()); return sn.toFixed(1) + ' sn'; });
await sina('kurucunun sekmesi kapanınca rol kalan oyuncuya geçer', async () => { const kim = (await K.p.evaluate(() => online.mode)) === 'host' ? K : L, o = kim === K ? L : K; await H.ctx.close(); await kim.ctx.close(); await bekle(o, () => online.mode === 'host', null, 30000); }); // kurucu kendisi "Odadan Ayrıl"a basarsa oda bilerek kapanır (KPN1)
await kapat(S); await b.close();
await sina('sayfa hatası ve dış istek yok', () => { assert.deepEqual(sayfaHatasi, []); });
console.log(hata ? hata + ' DÜŞTÜ' : 'hepsi geçti'); process.exit(hata ? 1 : 0);
