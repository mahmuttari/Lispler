// MGR8: çevrimiçi odada mağaraya tek tek giriş, gerçek oda (Firebase emülatörü + gerçek kurallar).
// Önce: node araclar/htp_ortak_deneme.mjs --acma   Sonra: node test/mgr8-oda.test.mjs [adres]
// MGR_SUNUCU=yerel: oda sunucusuyla (node sunucu/node-sunucu.mjs --port 8787 açık olmalı). MGR_SINA=a,b: seçerek. MGR_CIK=klasör: ekran görüntüsü.
import assert from 'node:assert/strict'; import fs from 'node:fs'; import { pathToFileURL } from 'node:url';
const KOK = process.argv[2] || 'http://127.0.0.1:8799', SUNUCU = process.env.MGR_SUNUCU || '0', CIK = process.env.MGR_CIK || '';
const { chromium } = await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href);
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--disable-renderer-backgrounding', '--disable-background-timer-throttling', '--disable-backgrounding-occluded-windows', '--mute-audio'] });
let hata = 0; const sayfaHatasi = [], SEC = (process.env.MGR_SINA || 'konuk,kurucu,hepsi,iki,arkadas,bolum,olum,ayril,eski,uyku,sirayla,hayalet').split(',');
async function sina(kod, ad, fn) {
  if (!SEC.includes(kod)) return;
  let S = [];
  try { const x = await fn((s) => { S = s; }); console.log('✓ ' + ad + (x ? ' (' + x + ')' : '')); }
  catch (e) { hata++; console.log('✗ ' + ad + ': ' + String(e.message).split('\n').slice(0, 6).join(' ')); for (const s of S) console.log('   ' + s.ad + ' ' + JSON.stringify(await ozet(s).catch((x) => x.message.slice(0, 80)))); }
  for (const s of S) await s.ctx.close().catch(() => {});
}
async function ac(ad) {
  const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true }), p = await ctx.newPage();
  p.on('pageerror', (e) => sayfaHatasi.push(ad + ': ' + e.message + ' ' + String(e.stack).split('\n')[1]));
  p.on('console', (m) => { if (m.type() === 'error' && /^(update|render|state|oda)/.test(m.text())) sayfaHatasi.push(ad + ': ' + m.text().slice(0, 200)); });
  await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); });
  await p.goto(`${KOK}/index.html?sunucu=${SUNUCU}&hbolum=99`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await p.waitForFunction(() => typeof startMpGame === 'function' && typeof save === 'object' && document.readyState !== 'loading' && Object.keys(YOLCULUK_DONATI_BOY).every(yolculukDonatiVar), null, { timeout: 60000 }); await p.waitForTimeout(800);
  await p.evaluate((ad) => {
    save.playerName = ad; persistSave(); try { localStorage.setItem(VERSION_KEY, APP_VERSION); } catch (_) {}
    window.__bil = []; const eski = showToast; window.showToast = (m, ...r) => { __bil.push(m); return eski(m, ...r); };
    window.__olumsuz = true; setInterval(() => { if (__olumsuz && game.player && !game.player.dead) { game.player.invuln = 2; game.player.hp = 3; } }, 100);
    window.__git = (x, y) => { game.player.x = x; game.player.y = y; };
  }, ad);
  return { ad, ctx, p };
}
const bekle = (s, fn, arg, ms = 20000) => s.p.waitForFunction(fn, arg, { timeout: ms, polling: 50 });
const uyu = (ms) => new Promise((r) => setTimeout(r, ms));
const ozet = (s) => s.p.evaluate(() => ({ ic: !!(_mag && _mag.ic), mod: online.mode, kurucu: online.cachedRoom && online.cachedRoom.hostUid === online.uid, lv: game.level, w: game.worldW, olu: !!game.player.dead,
  P: [Math.round(game.player.x), Math.round(game.player.y)], g: game.ghosts.length, k: game.ghosts.map((g) => (g.sunucu ? 's' + g.sk : g.id || g._idx)).sort().join(), bz: game.bolge, dogan: game.bolgeDogan && game.bolgeDogan[game.bolge],
  oteki: Object.values(online.remotePlayers).map((r) => r.name + (r.magarada ? '*' : '')).sort().join(), lt: Math.round(game.levelTimer), duvar: game.walls.length, bil: __bil.slice(-6), srv: window.AgSunucu && AgSunucu._k && AgSunucu.bagliMi() ? [AgSunucu._k.oyunDurum.bolum, AgSunucu._k.oyunDurum.bayrak, AgSunucu._k.yolGonderildi, AgSunucu._k.yolSayac && AgSunucu._k.yolSayac.dogan.join(), AgSunucu._k.haritaKimlik === AgSunucu._k.sunucuHaritaKimlik].join(' ') : '' }));
const hepsi = (S) => Promise.all(S.map(ozet));
const icerde = (s, evet = true) => bekle(s, (e) => !!(_mag && _mag.ic) === e && !_mag.perde, evet);
async function kur(n, tut, bolum = 2) {
  const S = []; for (let i = 0; i < n; i++) S.push(await ac('O' + (i + 1))); tut(S);
  await S[0].p.evaluate(async () => { await openOnline(); openCreateRoom(); await submitCreateRoom(); });
  const oda = await S[0].p.evaluate(() => online.roomId); assert.match(oda || '', /^[A-Z0-9]{6}$/, 'oda kurulamadı');
  for (const s of S.slice(1)) {
    await s.p.evaluate(async (kod) => { await openOnline(); await openRoomList(); document.getElementById('room-code-input').value = kod; kodlaKatil(); }, oda);
    await bekle(s, () => online.cachedRoom && online.cachedRoom.players[online.uid]); await s.p.evaluate(async () => { await toggleReady(); });
  }
  await bekle(S[0], () => document.getElementById('lobby-start-btn').style.display !== 'none');
  await S[0].p.evaluate(async () => { await startMpGame(); });
  await Promise.all(S.map((s) => bekle(s, () => game.running && online.mode && !game._yukle && !game._bykTut)));
  await bolumeGec(S, bolum); await uyu(1500);
  return S;
}
async function bolumeGec(S, lv) {
  for (;;) {
    const k = await Promise.all(S.map((s) => s.p.evaluate(() => online.mode === 'host'))), h = S[k.indexOf(true)];
    if (await h.p.evaluate(() => game.level) >= lv) break;
    await h.p.evaluate(() => { nextLevel(); }); await uyu(300); await bekle(h, () => !game._yukle && !game._bykTut);
  }
  await Promise.all(S.map((s) => bekle(s, (l) => game.level === l && !game._yukle && !game._bykTut && _mag && _mag.agiz && (online.mode === 'host' || _mag.agGeldi), lv, 40000)));
}
async function gir(s) { await s.p.evaluate(() => { const n = _mag.agiz.nokta; _mag.uzaklas = false; __git(n.x, n.y); }); await icerde(s); }
// erken çıkış: tünelden uzaklaş, 3 sn bekle, tünele dön
async function cik(s) {
  await s.p.evaluate(() => { const t = _mag.ic.tunel; __git(t.x, t.y - 160); }); await bekle(s, () => _mag.ic.gecen > 3.2 && _mag.ic.ayr.size > 0); // ayrıldığını oyun da görsün: iki konum aynı kareye denk gelirse çıkış açılmaz
  await s.p.evaluate(() => { const t = _mag.ic.tunel; __git(t.x, t.y); }); await icerde(s, false);
}
const ekran = async (s, ad) => { if (CIK) { fs.mkdirSync(CIK, { recursive: true }); await s.p.screenshot({ path: `${CIK}/${ad}.png` }); } };
const TAC = /Artık sen Host|Yeni host/;
const tacsiz = async (S) => { for (const s of S) assert.ok(!(await s.p.evaluate(() => __bil)).some((m) => TAC.test(m)), s.ad + ' yeni kurucu bildirimi gördü'); };
// herkes aynı dünyada: kurucunun gönderdiği hayaletler istemcide de var
async function esit(S) {
  for (let i = 0; i < 40; i++) { const O = await hepsi(S); if (O.every((o) => o.k === O[0].k && o.lv === O[0].lv && o.duvar === O[0].duvar)) return O; await uyu(100); }
  assert.fail('dünyalar ayrı: ' + JSON.stringify((await hepsi(S)).map((o) => [o.mod, o.lv, o.duvar, o.k])));
}

await sina('konuk', 'konuk tek başına girer, ötekiler haritada oynar; çıkınca dünyası aynı', async (tut) => {
  const S = await kur(3, tut); await S[1].p.evaluate(() => { __bil.length = 0; }); await gir(S[1]); await uyu(1500);
  const O = await hepsi(S); await ekran(S[0], 'konuk-iceride-kurucu'); await ekran(S[1], 'konuk-iceride'); await ekran(S[2], 'konuk-iceride-oteki');
  assert.deepEqual(O.map((o) => o.ic), [false, true, false]); assert.deepEqual(O.map((o) => o.mod), ['host', 'client', 'client']);
  assert.equal(O[0].oteki, 'O2*,O3'); assert.equal(O[2].oteki, 'O1,O2*'); assert.ok(O[1].g > 0, 'mağarada hayalet yok'); assert.notEqual(O[1].k, O[0].k);
  await uyu(1500); const O2 = await hepsi(S); assert.ok(O2[0].lt > O[0].lt, 'harita durdu');
  assert.equal(await S[1].p.evaluate(() => online.pendingEvents.length), 0);
  // mağarada vuruş ve silah odaya sızmaz
  const g0 = await S[0].p.evaluate(() => game.ghosts.filter((g) => g.frozenUntil > performance.now()).length);
  await S[1].p.evaluate(() => { ensureAmmoStock(game.player.charKey).dondurma = 2; useWeapon('dondurma'); }); await uyu(500);
  assert.ok(await S[1].p.evaluate(() => game.ghosts.every((g) => g.frozenUntil > performance.now())), 'mağaradaki hayalet donmadı');
  assert.equal(await S[0].p.evaluate(() => game.ghosts.filter((g) => g.frozenUntil > performance.now()).length), g0, 'haritadaki hayaletler dondu');
  await cik(S[1]); await esit(S); const C = await hepsi(S); assert.equal(C[1].w, C[0].w); assert.equal(C[0].oteki, 'O2,O3'); await tacsiz(S);
  return `mağarada ${O[1].g}, haritada ${O[0].g} hayalet`;
});
await sina('kurucu', 'kurucu girer: harita bir arkadaşında sürer, çıkınca kuruculuk geri gelir', async (tut) => {
  const S = await kur(3, tut); await uyu(3000); const A = await hepsi(S); await gir(S[0]);
  await bekle(S[1], () => online.mode === 'host'); await uyu(300); const B = await hepsi(S); await ekran(S[0], 'kurucu-iceride'); await ekran(S[1], 'kurucu-iceride-devralan');
  assert.deepEqual(B.map((o) => o.ic), [true, false, false]); assert.deepEqual(B.map((o) => o.mod), ['client', 'host', 'client']);
  if (A[0].bz === B[1].bz) assert.ok(Math.abs(B[1].dogan - A[0].dogan) <= 4, `bölge sayacı ${A[0].dogan} → ${B[1].dogan}`);
  await uyu(2500); const D = await hepsi(S); assert.ok(D[1].g > 0 && D[2].g > 0, 'haritada hayalet kalmadı'); assert.ok(D[1].dogan >= A[0].dogan, 'bölge baştan başladı'); assert.ok(D[1].lt >= B[1].lt + 1, 'harita durdu'); await esit([S[1], S[2]]);
  await cik(S[0]); await bekle(S[0], () => online.mode === 'host'); await bekle(S[1], () => online.mode === 'client'); await esit(S); await uyu(2000);
  const E = await hepsi(S); assert.deepEqual(E.map((o) => o.mod), ['host', 'client', 'client']); assert.ok(E.every((o) => !o.ic)); await tacsiz(S); await esit(S);
  return `bölge sayacı ${A[0].dogan} → ${B[1].dogan} → ${E[0].dogan}`;
});
await sina('hepsi', 'herkes kendi mağarasında: ayrı hayaletler; ilk çıkan haritayı sürdürür', async (tut) => {
  const S = await kur(2, tut); await gir(S[1]); await gir(S[0]); await uyu(1500);
  const O = await hepsi(S); assert.deepEqual(O.map((o) => o.ic), [true, true]); assert.equal(O[0].mod, 'host');
  await S[1].p.evaluate(() => { game.ghosts.length = 1; }); await uyu(600); assert.ok((await ozet(S[0])).g > 1, 'mağaralar ortak');
  await cik(S[1]); await bekle(S[1], () => online.mode === 'host'); const t = (await ozet(S[1])).lt; await uyu(2000); assert.ok((await ozet(S[1])).lt > t, 'harita sürmedi');
  await cik(S[0]); await bekle(S[0], () => online.mode === 'host'); await bekle(S[1], () => online.mode === 'client'); await esit(S); await tacsiz(S);
});
// MGY1: iki ağız herkeste aynı; ayrı ağızlardan giren iki kişi aynı anda çıkar, öbür ağızda görünür, takılmaz
await sina('iki', 'iki kişi ayrı ağızlardan girer, aynı anda öbür ağızdan çıkar, kimse takılmaz', async (tut) => {
  const S = await kur(3, tut), A = await Promise.all(S.map((s) => s.p.evaluate(() => _mag.agizlar.map((a) => [Math.round(a.x), Math.round(a.y), Math.round(a.nokta.x), Math.round(a.nokta.y)]))));
  assert.equal(A[0].length, 2); assert.deepEqual(A[1], A[0]); assert.deepEqual(A[2], A[0]);
  const girA = (s, k) => s.p.evaluate((k) => { const n = _mag.agizlar[k].nokta; _mag.uzaklas = false; __git(n.x, n.y); }, k);
  for (let tur = 0; tur < 3; tur++) {
    const C = tur === 1 ? [S[1], S[2]] : [S[0], S[1]]; // kurucuyla konuk, sonra iki konuk
    await Promise.all(C.map((s, i) => girA(s, i))); await Promise.all(C.map((s) => icerde(s))); await uyu(1200);
    await Promise.all(C.map((s) => cik(s))); await uyu(1500);
    for (let i = 0; i < 2; i++) {
      const n = A[0][1 - i], o = await ozet(C[i]); assert.ok(Math.hypot(o.P[0] - n[2], o.P[1] - n[3]) < 200, `${C[i].ad} öbür ağızda değil: ${o.P} beklenen ${n.slice(2)}`);
      const x = await C[i].p.evaluate(async () => { const P = game.player, x0 = P.x, y0 = P.y; let en = 0; for (let k = 0; k < 8 && en < 40; k++) { game.inputDir.x = Math.cos(k * Math.PI / 4); game.inputDir.y = Math.sin(k * Math.PI / 4); for (let t = 0; t < 8; t++) { await new Promise((r) => setTimeout(r, 60)); en = Math.max(en, Math.hypot(P.x - x0, P.y - y0)); } } game.inputDir.x = game.inputDir.y = 0; return Math.round(en); });
      assert.ok(x > 30, `${C[i].ad} çıkınca yürüyemedi (${x} px)`);
      const gor = S.find((s) => s !== C[i]); await bekle(gor, ([ad, x, y]) => { const r = Object.values(online.remotePlayers).find((q) => q.name === ad); return r && !r.magarada && Math.hypot(r.x - x, r.y - y) < 320; }, [C[i].ad, n[2], n[3]], 5000);
    }
    await bekle(S[0], () => online.mode === 'host'); await esit(S);
  }
  await tacsiz(S);
});
// MGR9 (kullanıcı, 30 Ara 2026: "Online oyunda mağarada millet birbirini görmüyor"): aynı mağaradakiler birbirini canlı yerinde görür
await sina('arkadas', 'aynı mağaradakiler birbirini yerinde görür (ayrı ağız, geç giriş, kurucu içeride)', async (tut) => {
  const S = await kur(3, tut), girA = (s, k) => s.p.evaluate((k) => { const n = _mag.agizlar[k].nokta; _mag.uzaklas = false; __git(n.x, n.y); }, k);
  const gorur = (s) => s.p.evaluate(() => Object.fromEntries(Object.values(magaraArkadaslar() || {}).map((m) => [m.name, [Math.round(m.x), Math.round(m.y)]])));
  // gor, ad adlı arkadaşı onun gerçek yerinde görene kadar bekler
  const yerinde = async (gor, o) => { let f = null; for (let i = 0; i < 80; i++) { const [G, P] = [(await gorur(gor))[o.ad], (await ozet(o)).P]; f = G && Math.hypot(G[0] - P[0], G[1] - P[1]); if (f !== undefined && f <= 3) return; await uyu(100); } assert.fail(`${gor.ad}, ${o.ad} arkadaşını yerinde görmüyor (fark ${f})`); };
  const odaya = (s, k) => s.p.evaluate((k) => { const Y = _mag.ic.Y, R = magaraOdaPx(Y, Y.odalar[k]), y = magaraBos(R.cx, R.cy, 20); __git(y.x, y.y); }, k);
  await girA(S[1], 0); await icerde(S[1]); await odaya(S[1], 1); await uyu(1200); assert.deepEqual(await gorur(S[1]), {}, 'mağarada yalnızken biri görünüyor');
  // geç giriş, öbür ağızdan: içerideki arkadaş yeni gireni, yeni giren uzaktaki arkadaşı görür
  await girA(S[2], 1); await icerde(S[2]); await yerinde(S[1], S[2]); await yerinde(S[2], S[1]);
  const D = await Promise.all([S[1], S[2]].map((s) => s.p.evaluate(() => [_mag.ic.tur, [..._mag.ic.Y.hucre].join(''), game.walls.length].join('|')))); assert.equal(D[0], D[1], 'mağaraların düzeni ayrı');
  // haritadaki kurucu mağaradakileri çizmez, içeriyi görmez
  assert.deepEqual(await gorur(S[0]), {}); assert.equal((await ozet(S[0])).oteki, 'O2*,O3*');
  // yan yana: yürüyüş akıcı ve doğru yönde
  await S[1].p.evaluate(() => { const t = _mag.ic.tunel; __git(t.x + 50, t.y - 70); }); await yerinde(S[2], S[1]);
  const iz = S[2].p.evaluate(async () => { const L = []; for (let i = 0; i < 50; i++) { const m = Object.values(magaraArkadaslar() || {})[0]; L.push([m.x, m.yurume > 0, m.y]); await new Promise((r) => setTimeout(r, 40)); } return L; });
  await S[1].p.evaluate(async () => { game.inputDir.x = -1; await new Promise((r) => setTimeout(r, 700)); game.inputDir.x = 0; });
  const L = await iz; assert.ok(L[0][0] - L.at(-1)[0] > 60, `arkadaş sola yürümedi (${L[0][0]} → ${L.at(-1)[0]})`); assert.ok(L.some((q) => q[1]), 'adım atmadan kaydı'); assert.ok(L.every((q, i) => !i || Math.abs(q[0] - L[i - 1][0]) < 60), 'sıçradı'); assert.ok(!L.at(-1)[1], 'durunca yürümeyi sürdürüyor');
  await yerinde(S[2], S[1]); await uyu(400); await ekran(S[1], 'arkadas-yan-yana-1'); await ekran(S[2], 'arkadas-yan-yana-2');
  // görüntü gerçekten çiziliyor: arkadaşın adı tuvale yazılır
  const yazi = (s, ad) => s.p.evaluate((ad) => { const P = CanvasRenderingContext2D.prototype, e = P.fillText; let n = 0; P.fillText = function (m, ...r) { if (String(m).includes(ad)) n++; return e.call(this, m, ...r); }; try { render(); } finally { P.fillText = e; } return n; }, ad);
  assert.ok(await yazi(S[2], 'O2') > 0, 'arkadaşın adı çizilmedi');
  // arkadaşın hayaletleri bende yok; ben de onun hedefi değilim
  await S[1].p.evaluate(() => { game.ghosts.length = 1; }); await uyu(500); assert.ok((await ozet(S[2])).g > 1, 'hayaletler ortak');
  // kurucu da girer (rol devredilemez: haritada kimse yok): üçü birbirini görür
  await girA(S[0], 0); await icerde(S[0]); await odaya(S[2], 2); for (const a of S) for (const o of S) if (a !== o) await yerinde(a, o); await ekran(S[0], 'arkadas-kurucu-iceride');
  // biri çıkar: içeridekilerden silinir, haritada ağızda görünür; sonra yeniden girer
  await cik(S[1]); await bekle(S[2], () => !Object.values(magaraArkadaslar() || {}).some((m) => m.name === 'O2')); assert.deepEqual(await gorur(S[1]), {});
  await bekle(S[1], () => online.mode === 'host'); await girA(S[1], 1); await icerde(S[1]); await yerinde(S[0], S[1]); await yerinde(S[1], S[2]);
  // eski sürüm mağaradaki yerini yazmaz (px 0): çizilmez, hata vermez
  await S[2].p.evaluate(() => { uzakOyunculariGuncelle(Object.fromEntries(Object.entries(online.cachedRoom.players).map(([u, p]) => [u, { ...p, px: 0, py: 0 }]))); if (magaraArkadaslar()) throw new Error('yeri bilinmeyen arkadaş çizildi'); });
  for (const s of S) await cik(s); await bekle(S[0], () => online.mode === 'host', null, 30000); await uyu(1500); await esit(S); assert.equal((await ozet(S[0])).oteki, 'O2,O3'); await tacsiz(S);
});
await sina('bolum', 'bölüm bitince mağaradaki de yeni bölüme geçer', async (tut) => {
  const S = await kur(2, tut); await gir(S[1]); await S[0].p.evaluate(() => { nextLevel(); });
  await bekle(S[1], () => game.level === 3 && !game._yukle && !game._bykTut && !(_mag && _mag.ic), null, 40000); await uyu(1000); await esit(S);
  await bolumeGec(S, 4); await gir(S[0]); await bekle(S[1], () => online.mode === 'host'); await S[1].p.evaluate(() => { nextLevel(); });
  await bekle(S[0], () => game.level === 5 && !game._yukle && !game._bykTut && !(_mag && _mag.ic), null, 40000); await bekle(S[0], () => online.mode === 'host'); await uyu(1000); await esit(S);
});
await sina('olum', 'mağarada canı biten çıkar ve haritada hayalet olur; oda sürer', async (tut) => {
  const S = await kur(2, tut); await gir(S[1]);
  await S[1].p.evaluate(() => { __olumsuz = false; game.player.hp = 1; game.player.invuln = 0; magaraYerel(() => damagePlayer()); }); await bekle(S[1], () => !_mag.ic && game.player.dead); await uyu(1500);
  let O = await hepsi(S); assert.deepEqual(O.map((o) => [o.ic, o.olu, o.mod]), [[false, false, 'host'], [false, true, 'client']]); assert.ok(await S[0].p.evaluate(() => game.running && Object.values(online.remotePlayers)[0].dead)); await esit(S);
  // kurucu da mağarada ölürse herkes hayalettir: tur biter
  await gir(S[0]); await S[0].p.evaluate(() => { __olumsuz = false; game.player.hp = 1; game.player.invuln = 0; magaraYerel(() => damagePlayer()); });
  await Promise.all(S.map((s) => bekle(s, () => !game.running, null, 15000)));
});
await sina('ayril', 'kurucu mağaradayken emanetçi ayrılırsa oda kapanmaz', async (tut) => {
  const S = await kur(3, tut); await gir(S[0]); await bekle(S[1], () => online.mode === 'host'); await S[1].p.evaluate(async () => { await odadanCik(); });
  await bekle(S[2], () => online.mode === 'host'); await cik(S[0]); await bekle(S[0], () => online.mode === 'host' && game.running); await esit([S[0], S[2]]);
});
await sina('eski', 'odada eski sürüm varsa kimse girmez, uyarı çıkar', async (tut) => {
  const S = await kur(2, tut); await S[1].p.evaluate(() => rtdb.patch(`rooms/${online.roomId}/players/${online.uid}`, { sv: 7 })); await uyu(500);
  await S[0].p.evaluate(() => { const n = _mag.agiz.nokta; __git(n.x, n.y); }); await uyu(3000);
  const O = await ozet(S[0]); assert.equal(O.ic, false); assert.ok((await S[0].p.evaluate(() => __bil)).some((m) => /güncellemeli/.test(m)));
});
// KRC2: telefonu uyuyan oyuncu (kaydı odada kalır, hiç yazmaz, devir isteği gidemez)
const uyut = (s, evet = true) => s.p.evaluate((e) => { if (window.__gizli === undefined) Object.defineProperty(document, 'hidden', { configurable: true, get: () => __gizli }); window.__gizli = e; }, evet);
const beklemede = (s) => s.p.evaluate(() => document.getElementById('bekleme').classList.contains('acik'));
await sina('uyku', 'kurucunun telefonu uyur: 8-10 sn sonra arkadaşı kurucu olur, uyanan konuk olarak döner', async (tut) => {
  const S = await kur(3, tut); await uyu(2000); await uyu(19000); const A = await ozet(S[0]); const t0 = Date.now(); await uyut(S[0]);
  await uyu(5000); assert.equal((await ozet(S[1])).mod, 'client', 'canlı sayılacak sürede rol alındı'); assert.ok(await beklemede(S[1])); await ekran(S[1], 'uyku-bekleniyor');
  await bekle(S[1], () => online.mode === 'host', null, 15000); const sn = Math.round((Date.now() - t0) / 100) / 10; await uyu(2000);
  assert.ok(!(await beklemede(S[1])) && !(await beklemede(S[2])), 'yazı kalkmadı'); const B = await hepsi(S); assert.equal(B[2].mod, 'client'); if (B[1].bz === A.bz) assert.ok(B[1].dogan >= A.dogan, 'bölge baştan başladı');
  // bölge bu arada temizlenmiş olabilir: yeni kurucu etkin bölgeye gidince orada hayalet doğmalı
  await bekle(S[1], () => { if (game.ghosts.length > 0) return true; const z = game._yolculukDuzen.zones[game.bolge - 1]; if (hangiBolge(game.player.x, game.player.y) !== game.bolge) { const y = freeSpot((z.x0 + z.x1) / 2, game.worldH / 2, game.player.r, collidesWalls); __git(y.x, y.y); } return false; }); await esit([S[1], S[2]]);
  await uyut(S[0], false); await bekle(S[0], () => online.mode === 'client'); await uyu(1500); await esit(S); return sn + ' sn';
});
await sina('sirayla', 'sıradaki de uyuyorsa rol uyanık olana geçer; canlı kurucudan rol alınamaz', async (tut) => {
  const S = await kur(3, tut); assert.equal(await S[1].p.evaluate(async () => !!(await hostuVer(online.uid))), false, 'canlı kurucudan rol alındı'); await uyu(500); assert.equal((await ozet(S[0])).mod, 'host');
  await uyut(S[1]); await uyu(8500); await S[0].p.evaluate(() => hostuDevret()); await bekle(S[2], () => online.mode === 'host', null, 5000); await uyut(S[0]); await uyu(1000); assert.equal((await ozet(S[2])).mod, 'host');
  await uyut(S[1], false); await uyu(1500); await esit([S[1], S[2]]);
});
await sina('hayalet', 'herkes hayaletken kurucu uyursa tur yine biter', async (tut) => {
  const S = await kur(3, tut); for (const s of S) await s.p.evaluate(() => { __olumsuz = false; });
  const ol = (s) => s.p.evaluate(() => { game.player.invuln = 0; game.player.hp = 1; damagePlayer(); });
  await uyut(S[0]); await ol(S[1]); await ol(S[2]); // kurucu canlı görünürken uyudu
  await Promise.all([S[1], S[2]].map((s) => bekle(s, () => !game.running, null, 40000)));
});
if (sayfaHatasi.length) { hata++; console.log('✗ sayfa hatası: ' + [...new Set(sayfaHatasi)].slice(0, 5).join('\n   ')); } else console.log('✓ sayfa hatası yok');
await b.close(); console.log(hata ? `MGR8: ${hata} hata` : 'MGR8: hepsi geçti'); process.exit(hata ? 1 : 0);
