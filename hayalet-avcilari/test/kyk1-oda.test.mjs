// KYK1: Beri'nin kayığı gerçek çevrimiçi odada (Firebase emülatörü + yerel oda sunucusu): kilitli nehrin karşısına geçilmez, ışınlanma olmaz.
// Önce: node araclar/htp_ortak_deneme.mjs --acma   ve   node sunucu/node-sunucu.mjs --port 8787   Sonra: node test/kyk1-oda.test.mjs [adres]
// KYK_SUNUCU=0: oda sunucusu olmadan
import assert from 'node:assert/strict'; import { pathToFileURL } from 'node:url';
const KOK = process.argv[2] || 'http://127.0.0.1:8799', SUNUCU = process.env.KYK_SUNUCU || 'yerel';
const { chromium } = await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href);
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--disable-renderer-backgrounding', '--disable-background-timer-throttling', '--disable-backgrounding-occluded-windows', '--mute-audio'] });
const sayfaHatasi = []; let hata = 0;
async function ac(ad) {
  const ctx = await b.newContext({ viewport: { width: 640, height: 320 }, hasTouch: true }), p = await ctx.newPage();
  p.on('pageerror', (e) => sayfaHatasi.push(ad + ': ' + e.message));
  await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); });
  await p.goto(`${KOK}/index.html?sunucu=${SUNUCU}&hbolum=99`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await p.waitForFunction(() => typeof startMpGame === 'function' && typeof kayikVar === 'function' && document.readyState === 'complete', null, { timeout: 60000 });
  await p.evaluate((ad) => {
    save.playerName = ad; save.unlockedChars.beti = true; save.selectedChar = 'beti'; save.kayik = true; persistSave(); try { localStorage.setItem(VERSION_KEY, APP_VERSION); } catch (_) {}
    setInterval(() => { if (game.player && !game.player.dead) { game.player.invuln = 2; game.player.hp = 3; } }, 100);
  }, ad);
  return { ad, ctx, p };
}
const bekle = (s, fn, arg, ms = 30000) => s.p.waitForFunction(fn, arg, { timeout: ms, polling: 50 });
try {
  const S = [await ac('Kurucu'), await ac('Konuk')];
  await S[0].p.evaluate(async () => { await openOnline(); openCreateRoom(); await submitCreateRoom(); });
  const oda = await S[0].p.evaluate(() => online.roomId); assert.match(oda || '', /^[A-Z0-9]{6}$/, 'oda kurulamadı');
  await S[1].p.evaluate(async (kod) => { await openOnline(); await openRoomList(); document.getElementById('room-code-input').value = kod; kodlaKatil(); }, oda);
  await bekle(S[1], () => online.cachedRoom && online.cachedRoom.players[online.uid]); await S[1].p.evaluate(async () => { await toggleReady(); });
  await bekle(S[0], () => document.getElementById('lobby-start-btn').style.display !== 'none');
  await S[0].p.evaluate(async () => { await startMpGame(); });
  await Promise.all(S.map((s) => bekle(s, () => game.running && online.mode && !game._yukle && !game._bykTut && game._yolculukDuzen && game._yolculukDuzen.zones.every((z) => z._gecitEgri))));
  if (SUNUCU !== '0') await Promise.all(S.map((s) => bekle(s, () => AgSunucu.bagliMi() && AgSunucu.hareketEtkin())));
  // İkisi de kendi kendine doğuya basar; takılırsa yukarı/aşağı kayar (joystick girdisi). Her karede çizgi ölçülür.
  const sonuc = await Promise.all(S.map((s, k) => s.p.evaluate((k) => new Promise((bitti) => {
    const P = game.player, R = { mod: online.mode, enCok: -1e9, suda: 0, kare: 0, sicrama: 0, enSicrama: 0, uzakKayik: 0, sunucu: !!(AgSunucu.hareketEtkin && AgSunucu.hareketEtkin()) };
    const t0 = performance.now(), Z = game._yolculukDuzen.zones; let ox = P.x, oy = P.y, ty = k ? 0.6 : -0.6, dur = 0, ot = t0;
    const don = () => {
      const t = performance.now(), i = game.kopruAcik.findIndex((a) => !a), e = Z[i] && Z[i]._gecitEgri;
      if (e) { const s = P.x - (e.merkez + e.offset(P.y)); R.enCok = Math.max(R.enCok, s); if (s > 3 && !R.ilk) R.ilk = [i, Math.round(P.x), Math.round(P.y), Math.round(s), Math.round(ox), Math.round(oy), Math.round(t - t0)]; }
      const d = Math.hypot(P.x - ox, P.y - oy), pay = 40 + 0.4 * (t - ot); if (d > pay) { R.sicrama++; R.enSicrama = Math.max(R.enSicrama, Math.round(d)); }
      if (d < 0.3) dur++; else dur = 0; if (dur > 20) { ty = -ty; dur = 0; }
      ox = P.x; oy = P.y; ot = t; R.kare++; if (kayikta('ben')) R.suda++;
      for (const u in online.remotePlayers) if (kayikta(u)) R.uzakKayik++;
      game.inputDir.x = 0.8; game.inputDir.y = ty;
      if (t - t0 < 40000) requestAnimationFrame(don); else { game.inputDir.x = game.inputDir.y = 0; R.konum = [Math.round(P.x), Math.round(P.y)]; R.acik = game.kopruAcik.map(Number).join(''); bitti(R); }
    }; requestAnimationFrame(don);
  }), k)));
  console.log(JSON.stringify(sonuc));
  for (const [i, r] of sonuc.entries()) {
    const iyi = r.enCok <= 3 && r.suda > 20 && r.sicrama === 0 && (SUNUCU === '0' || r.sunucu); if (!iyi) hata++;
    console.log((iyi ? '✓ ' : '✗ ') + S[i].ad + `: 40 sn zorladı, kilitli çizgiye en çok ${r.enCok.toFixed(1)} px, ışınlanma ${r.sicrama}`);
  }
  if (!sonuc.some((r) => r.uzakKayik > 5)) { hata++; console.log('✗ öbür oyuncunun kayığı görünmedi'); } else console.log('✓ öbür oyuncunun kayığı da görünür');
} catch (e) { hata++; console.log('✗ ' + String(e.stack || e).slice(0, 600)); }
if (sayfaHatasi.length) { hata++; console.log('✗ sayfa hatası: ' + sayfaHatasi.slice(0, 3).join(' | ')); }
await b.close(); process.exit(hata ? 1 : 0);
