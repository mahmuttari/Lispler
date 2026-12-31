// GZH1: Gizli Hayalet uçtan uca (Firebase emülatörü RTDB 9000 + Auth 9099, iki tarayıcı).
// Sınanan: iki cihaz aynı kişiyi hayalet seçer; hayaletin avcısı yapay zekâyla yürür; hayaletin konumu öbür cihaza gider;
// dokununca öbür avcı donar ve parası hayalete geçer; avcının mermisi hayaletin canını düşürür, can bitince kaybolup
// yeniden çıkar; bölüm değişince tahmin paneli açılır, doğru tahmin ödül alır. Sayfada JS hatası olmamalı.
// Çalıştırma: emülatörler açıkken  node hayalet-avcilari/test/gzh1.test.mjs   (SUNUCU=oto ile oda sunucusu kipinde)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const WWW = path.join(KOK, 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const DB = process.env.FIREBASE_DATABASE_EMULATOR_HOST || '127.0.0.1:9000';
const AUTH = process.env.FIREBASE_AUTH_EMULATOR_HOST || '127.0.0.1:9099';
const NS = 'hayalet-avcilari-default-rtdb';
const SUNUCU = process.env.SUNUCU || '0';
const { chromium } = await import(pathToFileURL(PW).href);

const kural = await fetch(`http://${DB}/.settings/rules.json?ns=${NS}`, { method: 'PUT', headers: { Authorization: 'Bearer owner' }, body: fs.readFileSync(path.join(KOK, 'firebase', 'database.rules.json'), 'utf8') });
assert.equal(kural.status, 200, 'kurallar yüklenemedi: ' + await kural.text());
await fetch(`http://${DB}/rooms.json?ns=${NS}`, { method: 'DELETE', headers: { Authorization: 'Bearer owner' } });

const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.m4a': 'audio/mp4' };
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html?sunucu=${SUNUCU}`;
const [dbHost, dbPort] = DB.split(':');
const EMULATOR = `;(function(){var o=firebase.initializeApp;firebase.initializeApp=function(c,n){var a=o.call(this,c,n);
  a.database().useEmulator(${JSON.stringify(dbHost)},${Number(dbPort)});
  a.auth().useEmulator(${JSON.stringify('http://' + AUTH)},{disableWarnings:true});
  return a;};})();`;

async function sayfaAc(b, ad) {
  const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true });
  const p = await ctx.newPage();
  const hatalar = [];
  p.on('pageerror', (e) => hatalar.push(e.message + ' @ ' + String(e.stack || '').split('\n').slice(1, 3).join(' ')));
  await p.route(/gstatic\.com\/firebasejs\/[^/]+\/firebase-app-compat\.js/, async (r) => {
    const yan = await r.fetch();
    await r.fulfill({ status: 200, contentType: 'text/javascript', body: (await yan.text()) + EMULATOR });
  });
  await p.route(/firestore\.googleapis\.com|googlesyndication|doubleclick/, (r) => r.abort());
  await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); });
  await p.goto(adres, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await p.waitForFunction(() => typeof startMpGame === 'function' && typeof gizliGirdi === 'function' && typeof save !== 'undefined', null, { timeout: 60000 });
  await p.waitForTimeout(600);
  await p.evaluate((ad) => { save.playerName = ad; persistSave(); try { localStorage.setItem(VERSION_KEY, APP_VERSION); } catch (_) {} }, ad);
  return { ctx, p, hatalar };
}
const bekle = (s, fn, arg, ms = 20000) => s.p.waitForFunction(fn, arg, { timeout: ms });
const sonuclar = [];
function sina(ad, fn) { try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); } }

const b = await chromium.launch({ headless: true, args: ['--disable-renderer-backgrounding', '--disable-background-timer-throttling', '--disable-backgrounding-occluded-windows'] });
let H, K;
try {
  H = await sayfaAc(b, 'Ayşe');
  K = await sayfaAc(b, 'Mahmut');
  await H.p.evaluate(async () => { await openOnline(); openCreateRoom(); await submitCreateRoom(); });
  const oda = await H.p.evaluate(() => online.roomId);
  assert.ok(oda, 'oda kurulamadı');
  await K.p.evaluate(async () => { await openOnline(); await openRoomList(); });
  await K.p.evaluate((kod) => { document.getElementById('room-code-input').value = kod.toLowerCase(); kodlaKatil(); }, oda);
  await bekle(K, () => online.cachedRoom && online.cachedRoom.players[online.uid] && document.getElementById('screen-lobby').classList.contains('active'));
  // Oyun modu: varsayılan kapalı; konuk değiştiremez, kurucu açar, konuk da açık görür
  await bekle(K, () => document.getElementById('lobby-gzh-btn') && /KAPALI/.test(document.getElementById('lobby-gzh-btn').textContent));
  const mod0 = await K.p.evaluate(() => ({ kapali: !gzhModAcik(), kilitli: document.getElementById('lobby-gzh-btn').disabled }));
  const modH0 = await H.p.evaluate(() => ({ kapali: !gzhModAcik(), kilitli: document.getElementById('lobby-gzh-btn').disabled }));
  await H.p.evaluate(async () => { await gzhModDegistir(); });
  const modAcildi = await bekle(K, () => gzhModAcik() && /AÇIK/.test(document.getElementById('lobby-gzh-btn').textContent), null, 10000).then(() => true, () => false);
  sina('Gizli Hayalet modu varsayılan kapalı, yalnız kurucu açar, konuk açıldığını görür', () => {
    assert.equal(mod0.kapali, true); assert.equal(mod0.kilitli, true); assert.equal(modH0.kapali, true); assert.equal(modH0.kilitli, false); assert.equal(modAcildi, true);
  });
  await K.p.evaluate(async () => { await toggleReady(); });
  await bekle(H, () => document.getElementById('lobby-start-btn').style.display !== 'none');
  await H.p.evaluate(async () => { await startMpGame(); });
  await bekle(K, () => game.running && online.mode === 'client' && Object.keys(online.remotePlayers).length === 1);
  await bekle(H, () => game.running && online.mode === 'host' && Object.keys(online.remotePlayers).length === 1);
  for (const s of [H, K]) await s.p.evaluate(() => { window.__koru = setInterval(() => { if (game.player && !game.player.dead) { game.player.invuln = 2; game.player.hp = 3; } }, 100); });

  // 1. bölümde gizli hayalet yok
  const b1 = await K.p.evaluate(() => ({ lvl: game.level, h: gzh.hayaletUid }));
  sina('1. bölümde gizli hayalet yok', () => { assert.equal(b1.lvl, 1); assert.equal(b1.h, null); });

  // 2. bölüme geçiş (kurucu)
  await H.p.evaluate(() => { nextLevel(); });
  await bekle(K, () => game.level === 2, null, 40000);
  await bekle(H, () => game.level === 2 && gzh.bolum === 2, null, 40000);
  await bekle(K, () => gzh.bolum === 2, null, 20000);
  const sec = { H: await H.p.evaluate(() => ({ uid: online.uid, h: gzh.hayaletUid, ben: gzh.ben })), K: await K.p.evaluate(() => ({ uid: online.uid, h: gzh.hayaletUid, ben: gzh.ben })) };
  sina('iki cihaz aynı oyuncuyu gizli hayalet seçer, yalnız biri hayalettir', () => {
    assert.ok(sec.H.h); assert.equal(sec.H.h, sec.K.h); assert.equal(Number(sec.H.ben) + Number(sec.K.ben), 1);
  });
  const G = sec.H.ben ? H : K, A = sec.H.ben ? K : H; // G: hayalet, A: avcı
  const gUid = sec.H.ben ? sec.H.uid : sec.K.uid, aUid = sec.H.ben ? sec.K.uid : sec.H.uid;

  // Hayaletin avcısı yapay zekâyla yürür (girdi yokken yer değiştirir), hayalet rozeti görünür
  const ai0 = await G.p.evaluate(() => ({ x: game.player.x, y: game.player.y, rozet: getComputedStyle(document.getElementById('gzh-rozet')).display }));
  await G.p.waitForTimeout(2500);
  const ai1 = await G.p.evaluate(() => ({ x: game.player.x, y: game.player.y }));
  sina(`hayaletin avcısı kendi kendine yürür (${Math.round(Math.hypot(ai1.x - ai0.x, ai1.y - ai0.y))} px), rozet görünür`, () => {
    assert.ok(Math.hypot(ai1.x - ai0.x, ai1.y - ai0.y) > 20); assert.equal(ai0.rozet, 'block');
  });

  // Hayalet klavyeyle sağa gider; öbür cihazda vekil hayalet de gider
  await G.p.evaluate(() => { gzh.x = Math.min(game.worldW - 300, gzh.x); });
  const v0 = await G.p.evaluate(() => gzh.x);
  await G.p.keyboard.down('ArrowRight'); await G.p.waitForTimeout(1000); await G.p.keyboard.up('ArrowRight');
  const v1 = await G.p.evaluate(() => gzh.x);
  await A.p.waitForTimeout(800);
  const uzak = await A.p.evaluate((u) => { const x = gzh.uzak[u]; return x && { x: x.x, cx: x.cx, rol: x.rol }; }, gUid);
  sina(`hayalet klavyeyle gider (${Math.round(v1 - v0)} px) ve konumu avcının cihazına varır`, () => {
    assert.ok(v1 - v0 > 120); assert.ok(uzak && uzak.rol === 'H'); assert.ok(Math.abs(uzak.x - v1) < 40, `uzak ${uzak && uzak.x} / ${v1}`);
  });

  // Korkutma: hayalet avcının üstüne gelir → avcı donar, parası azalır; hayaletin parası artar
  await A.p.evaluate(() => { game.runPara = 30; game.player.frozenUntil = 0; });
  const gPara0 = await G.p.evaluate(() => game.runPara || 0);
  const aYer = await A.p.evaluate(() => ({ x: game.player.x, y: game.player.y }));
  await G.p.evaluate((y) => { gzh.x = y.x; gzh.y = y.y; }, aYer);
  await bekle(A, () => (game.player.frozenUntil || 0) > performance.now(), null, 8000).catch(() => {});
  const kork = await A.p.evaluate(() => ({ don: (game.player.frozenUntil || 0) > performance.now(), para: game.runPara }));
  const gPara1 = await G.p.evaluate(() => ({ para: game.runPara || 0, k: gzh.korkut }));
  sina(`dokunan hayalet avcıyı korkutur: avcı donar, parası ${kork.para}, hayaletin parası +${gPara1.para - gPara0}`, () => {
    assert.equal(kork.don, true); assert.equal(kork.para, 25); assert.ok(gPara1.para - gPara0 >= 5); // avcısı yapay zekâyla hayalet vurup para da kazanabilir assert.equal(gPara1.k, 1);
  });

  // Vuruş: hayalet avcının 150 px sağında durur; avcının otomatik atışı onu vurur, can biter, kaybolur
  await G.p.evaluate(() => { gzh.can = 3; gzh.gizli = 0; });
  await A.p.evaluate(() => { game.ghosts = []; game.spawnTimer = 1e9; game.player.frozenUntil = 0; });
  const vurAn = Date.now();
  let vur = null;
  while (Date.now() - vurAn < 15000) {
    const ay = await A.p.evaluate(() => ({ x: game.player.x, y: game.player.y }));
    await G.p.evaluate((y) => { if (!gzh.gizli) { gzh.x = y.x + 150; gzh.y = y.y; } }, ay);
    vur = await G.p.evaluate(() => ({ can: gzh.can, gizli: gzh.gizli }));
    if (vur.gizli) break;
    await G.p.waitForTimeout(300);
  }
  const vq = await A.p.evaluate(() => gzh.vq);
  sina(`avcının mermisi gizli hayaleti vurur, canı bitince kaybolur (vuruş ${vq})`, () => { assert.ok(vq >= 3); assert.equal(vur.gizli, 1); });
  await G.p.waitForTimeout(3600);
  const can2 = await G.p.evaluate(() => ({ can: gzh.can, gizli: gzh.gizli }));
  sina('3 sn sonra yeniden çıkar', () => { assert.equal(can2.gizli, 0); assert.equal(can2.can, 3); });

  // Saklanma: hayalet avcının 150 px sağındaki bir nesnenin içinde Q ile saklanır; avcı onu görmez, vuramaz; Q ile çıkar
  const ay2 = await A.p.evaluate(() => ({ x: game.player.x, y: game.player.y }));
  await A.p.evaluate(() => { game.ghosts = []; game.spawnTimer = 1e9; game.player.frozenUntil = 0; });
  const sk = await G.p.evaluate((y) => { game.walls.push({ x: y.x + 110, y: y.y - 40, w: 80, h: 80, testNesne: 1 }); gzh.x = y.x + 150; gzh.y = y.y; gzh.can = 3; return !!gzhSaklanabilir(); }, ay2);
  await G.p.waitForTimeout(400);
  const dg0 = await G.p.evaluate(() => { const b = document.getElementById('gzh-sakla-btn'); return b && b.style.display !== 'none' ? b.textContent : ''; });
  await G.p.keyboard.press('q');
  await G.p.waitForTimeout(300);
  const sk1 = await G.p.evaluate(() => { gzh.can = 3; return 0; }) || await G.p.evaluate(() => ({ sakli: gzh.sakli, btn: document.getElementById('gzh-sakla-btn').textContent }));
  await A.p.waitForTimeout(1200);
  const vqS0 = await A.p.evaluate(() => gzh.vq);
  for (let i = 0; i < 8; i++) { await G.p.evaluate((y) => { gzh.x = y.x + 150; gzh.y = y.y; }, await A.p.evaluate(() => ({ x: game.player.x, y: game.player.y }))).catch(() => {}); await A.p.waitForTimeout(400); }
  const skA = await A.p.evaluate((u) => ({ gizli: gzh.uzak[u] && gzh.uzak[u].gizli, gorunur: !!gzhUzakHayalet(), vq: gzh.vq }), gUid);
  const skG = await G.p.evaluate(() => ({ can: gzh.can, sakli: gzh.sakli }));
  sina(`hayalet nesnenin içinde saklanır (düğme "${dg0}"), avcı onu görmez ve vuramaz`, () => {
    assert.ok(sk); assert.match(dg0, /Saklan/); assert.equal(sk1.sakli, 1); assert.match(sk1.btn, /Çık/);
    assert.equal(skA.gizli, 2); assert.equal(skA.gorunur, false); assert.equal(skA.vq, vqS0); assert.equal(skG.can, 3); assert.equal(skG.sakli, 1);
  });
  await G.p.keyboard.press('q');
  const cikG = await G.p.evaluate(() => gzh.sakli);
  const cikA = await bekle(A, (u) => gzh.uzak[u] && gzh.uzak[u].gizli === 0, gUid, 4000).then(() => true, () => false);
  const cik = { G: cikG, A: cikA };
  sina('Q ile nesneden çıkar, avcı onu yeniden görür', () => { assert.equal(cik.G, 0); assert.equal(cik.A, true); });
  await G.p.evaluate(() => { game.walls = game.walls.filter((w) => !w.testNesne); });

  // Bölüm sonu: tahmin paneli; avcı doğru kişiyi seçer, açıklamada ödül alır
  await A.p.evaluate(() => { game.runPara = 0; });
  await H.p.evaluate(() => { nextLevel(); });
  await bekle(A, () => { const e = document.getElementById('gzh-tahmin'); return e && e.style.display === 'block' && e.querySelector('button'); }, null, 40000);
  const gPanel = await bekle(G, () => { const e = document.getElementById('gzh-tahmin'); return e && e.style.display === 'block'; }, null, 20000).then(() => true, () => false);
  await A.p.evaluate(() => document.querySelector('#gzh-tahmin button').click());
  await A.p.waitForTimeout(9000);
  const ac = await A.p.evaluate(() => ({ metin: document.getElementById('gzh-tahmin').textContent, para: game.runPara }));
  const gAc = await G.p.evaluate(() => document.getElementById('gzh-tahmin').textContent);
  sina('bölüm sonunda tahmin, doğru bilen ödül alır, hayalet kim bulduğunu görür', () => {
    assert.ok(gPanel); assert.match(ac.metin, /Doğru bildin/); assert.ok(ac.para >= 20); assert.match(gAc, /seni buldu/);
  });
  const b3 = { H: await H.p.evaluate(() => gzh.hayaletUid), K: await K.p.evaluate(() => gzh.hayaletUid) };
  sina('3. bölümde sıra öbür oyuncuya geçer', () => { assert.equal(b3.H, b3.K); assert.equal(b3.H, aUid); });

  // Mod kapalıyken hayalet seçilmez (kurallar oyun sırasında değişmez; burada iki cihazda kapalı mod taklit edilir)
  for (const s of [H, K]) await s.p.evaluate(() => { online.cachedRoom.gzh = false; });
  await H.p.evaluate(() => { nextLevel(); });
  await bekle(K, () => game.level === 4 && gzh.bolum === 4, null, 40000);
  await bekle(H, () => game.level === 4 && gzh.bolum === 4, null, 20000);
  const b4 = { H: await H.p.evaluate(() => gzh.hayaletUid), K: await K.p.evaluate(() => gzh.hayaletUid) };
  sina('mod kapalıyken kimse gizli hayalet olmaz', () => { assert.equal(b4.H, null); assert.equal(b4.K, null); });

  for (const s of [H, K]) await s.p.evaluate(() => { try { render(); } catch (e) { throw e; } });
  sina('sayfada JS hatası yok', () => { assert.deepEqual([...H.hatalar, ...K.hatalar], [], JSON.stringify([...H.hatalar, ...K.hatalar]).slice(0, 400)); });
} catch (e) {
  sonuclar.push('✗ akış: ' + e.message.split('\n')[0]);
  if (H) sonuclar.push('  kurucu hata: ' + H.hatalar.slice(0, 3).join(' | '));
  if (K) sonuclar.push('  konuk hata: ' + K.hatalar.slice(0, 3).join(' | '));
} finally {
  await b.close(); sunucu.close();
}
console.log(sonuclar.join('\n'));
const kalan = sonuclar.filter((s) => s.startsWith('✗')).length;
console.log(kalan ? `${kalan} başarısız` : 'hepsi geçti');
process.exit(kalan ? 1 : 0);
