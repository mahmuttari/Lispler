// LBO1: lobi mesajları ve lobi oyunları, üç oyuncu, gerçek kurallarla (Firebase emülatörü). Kural ya da oda sunucusu değişmez.
// Önce: node araclar/htp_ortak_deneme.mjs --acma   Sonra: node test/lbo1-oda.test.mjs [adres]
import assert from 'node:assert/strict'; import { pathToFileURL } from 'node:url';
const KOK = process.argv[2] || 'http://127.0.0.1:8799';
const { chromium } = await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href);
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--disable-renderer-backgrounding', '--disable-background-timer-throttling', '--mute-audio'] });
let hata = 0; const sayfaHatasi = [], uyu = (ms) => new Promise((r) => setTimeout(r, ms));
async function sina(ad, fn) { try { const x = await fn(); console.log('✓ ' + ad + (x ? ' (' + x + ')' : '')); } catch (e) { hata++; console.log('✗ ' + ad + ': ' + String(e.message).split('\n').slice(0, 4).join(' ')); } }
async function ac(ad) {
  const p = await (await b.newContext({ viewport: { width: 390, height: 780 }, hasTouch: true })).newPage();
  p.on('pageerror', (e) => sayfaHatasi.push(ad + ': ' + e.message)); p.on('console', (m) => { if (m.type() === 'error' && /^oda/.test(m.text())) sayfaHatasi.push(ad + ': ' + m.text().slice(0, 200)); });
  await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); });
  await p.goto(`${KOK}/index.html?sunucu=0&hbolum=99`, { waitUntil: 'domcontentloaded' }); await p.waitForFunction(() => typeof startMpGame === 'function' && typeof lboAc === 'function' && document.readyState !== 'loading');
  await p.evaluate((ad) => { save.playerName = ad; persistSave(); LBO.SURE = 6000; LBO.GERI = 1000; window.__red = 0; const e = rtdb.patch; rtdb.patch = async (...a) => { const r = await e.apply(rtdb, a); if (!r) __red++; return r; }; }, ad);
  return p;
}
const bekle = (p, fn, arg, ms = 12000) => p.waitForFunction(fn, arg, { timeout: ms, polling: 50 });
const katil = async (p, oda) => { await p.evaluate(async (k) => { await openOnline(); await openRoomList(); document.getElementById('room-code-input').value = k; kodlaKatil(); }, oda); await bekle(p, () => online.cachedRoom && online.cachedRoom.players[online.uid] && lobidemi()); };
const sohbet = (p) => p.evaluate(() => document.getElementById('lobi-sohbet').textContent);
const tablo = (p) => p.evaluate(() => [...document.querySelectorAll('#lbo-tablo .lbo-kisi')].map((x) => x.querySelector('b').textContent.replace(/[✓💭 ]+$/u, '') + '=' + x.querySelector('i').textContent.replace(/[^\d]/g, '')).sort().join());
const [A, B, C] = await Promise.all(['Ada', 'Bora', 'Can'].map(ac));
try {
  await A.evaluate(async () => { await openOnline(); openCreateRoom(); await submitCreateRoom(); });
  const oda = await A.evaluate(() => online.roomId); assert.match(oda || '', /^[A-Z0-9]{6}$/);
  await katil(B, oda); await katil(C, oda); await bekle(A, () => Object.keys(online.cachedRoom.players).length === 3); await uyu(400);
  await sina('odaya yeni giren oyuncunun ilk mesajı öbürlerinde görünür', async () => {
    await B.evaluate(() => emojiGonder(11)); for (const p of [A, C]) await bekle(p, () => /Bora:.*Hazır mısın\?/.test(document.getElementById('lobi-sohbet').textContent));
    await A.evaluate(() => emojiGonder(15)); for (const p of [B, C]) await bekle(p, () => /Ada:.*İyi oyunlar!/.test(document.getElementById('lobi-sohbet').textContent)); return await sohbet(C);
  });
  await sina('Hayalet Yakala: aynı tur, aynı çizelge, puanlar öbür ekranlarda', async () => {
    await A.evaluate(() => lboAc(1)); await bekle(B, () => /Ada/.test(document.querySelector('.lbo-kart[data-o="1"] small').textContent));
    await B.evaluate(() => lboAc(1)); await C.evaluate(() => lboAc(1));
    const T = await Promise.all([A, B, C].map((p) => p.evaluate(() => [lbo.tur, JSON.stringify(lboCizelge(lbo.tur))].join()))); assert.equal(new Set(T).size, 1);
    await Promise.all([[A, 60], [B, 400]].map(([p, ms]) => p.evaluate((ms) => new Promise((r) => { const z = setInterval(() => { const g = [...document.querySelectorAll('.lbo-goz.acik')].find((x) => x._tip !== 2); if (g) g.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); if (lbo.faz === 'bitti') { clearInterval(z); r(); } }, ms); }), ms)));
    for (const p of [A, B, C]) await bekle(p, () => /kazandı|kazandın|Berabere/.test(document.querySelector('#lbo-tablo .lbo-sonuc')?.textContent || ''));
    const X = await Promise.all([A, B, C].map(tablo)); assert.equal(new Set(X).size, 1, X.join(' / ')); assert.match(X[0], /Ada=[1-9]/); return X[0];
  });
  await sina('Tekrar oyna: öbürü yeni tura katılır', async () => {
    await A.evaluate(() => lboTekrar()); await bekle(B, () => document.getElementById('lbo-tekrar').textContent.includes('katıl')); await B.evaluate(() => lboTekrar());
    assert.equal(await A.evaluate(() => lbo.tur), await B.evaluate(() => lbo.tur)); for (const p of [A, B, C]) await p.evaluate(() => lboKapat()); await uyu(1500);
  });
  await sina('Hızlı Parmak: ortalama süre paylaşılır, erken basma ceza', async () => {
    await A.evaluate(() => { LBO.PARMAK_EL = 2; lboAc(2); }); await uyu(1300); await B.evaluate(() => { LBO.PARMAK_EL = 2; lboAc(2); });
    const bas = (p) => p.evaluate(() => document.getElementById('lbo-saha').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })));
    const ada = async () => { // önce erken basar (1000 ms ceza), sonra zamanında
      await bekle(A, () => document.querySelector('.lbo-parmak.bekle')); await bas(A); assert.equal(await A.evaluate(() => lbo.v), '1000');
      await bekle(A, () => document.querySelector('.lbo-parmak.simdi')); await uyu(120); await bas(A);
    };
    const bora = async () => { for (let i = 0; i < 2; i++) { await bekle(B, () => document.querySelector('.lbo-parmak.simdi')); await uyu(120); await bas(B); await uyu(100); } };
    await Promise.all([ada(), bora()]); // eller iki ekranda aynı anda akar
    for (const p of [A, B]) await bekle(p, () => /Bora kazandı|Sen kazandın/.test(document.querySelector('#lbo-tablo .lbo-sonuc')?.textContent || ''));
    const X = await Promise.all([A, B].map(tablo)); assert.equal(X[0], X[1]); for (const p of [A, B]) await p.evaluate(() => lboKapat()); await uyu(1300); return X[0];
  });
  await sina('Taş Kâğıt Makas: aynı anda açılan iki tur birleşir; üç kişi, eller birlikte açılır, puanlar eşit', async () => {
    for (const p of [A, B, C]) await p.evaluate(() => { LBO.TKM_AC = 500; });
    await A.evaluate(() => lboAc(3)); await B.evaluate(() => { lbo.uzak = {}; lbo.sonTur = Math.floor(Date.now() / 1000) + 5; lboAc(3); });
    await bekle(A, (t) => lbo.tur === t, await B.evaluate(() => lbo.tur));
    await bekle(C, () => Object.values(lbo.uzak).filter((u) => u.o === 3).length === 2); await C.evaluate(() => lboAc(3));
    for (const p of [A, B]) await bekle(p, () => lboRakipler().length === 2);
    await bekle(C, () => lboRakipler().length === 2);
    await A.evaluate(() => lboTkmSec('T')); await B.evaluate(() => lboTkmSec('M')); await uyu(1300); assert.equal(await A.evaluate(() => lbo.el), 0, 'el herkes seçmeden açıldı');
    await C.evaluate(() => lboTkmSec('M'));
    for (const [i, s] of ['KTM', 'TTT', 'MKT', 'TKM'].entries()) { for (const p of [A, B, C]) await bekle(p, (n) => lbo.el === n && !lbo.aciliyor, i + 1); for (const [k, p] of [A, B, C].entries()) await p.evaluate((x) => lboTkmSec(x), s[k]); }
    for (const p of [A, B, C]) await bekle(p, () => lbo.faz === 'bitti'); const X = await Promise.all([A, B, C].map(tablo)); assert.equal(new Set(X).size, 1, X.join(' / ')); assert.equal(X[0], 'Ada=5,Bora=3,Can=3'); return X[0];
  });
  await sina('ayrılan oyuncu beklenmez', async () => {
    await A.evaluate(() => lboTekrar()); for (const p of [B, C]) await bekle(p, (t) => lbo.tur === t, await A.evaluate(() => lbo.tur)); await bekle(A, () => lboRakipler().length === 2);
    await A.evaluate(() => lboTkmSec('T')); await B.evaluate(() => lboTkmSec('K')); await C.evaluate(() => lboKapat()); for (const p of [A, B]) await bekle(p, () => lbo.el === 1);
  });
  await sina('pencere açıkken hazır olunur ve oyun başlar; pencere herkeste kapanır, gh temizlenir', async () => {
    for (const p of [B, C]) await p.evaluate(async () => { if (!online.cachedRoom.players[online.uid].ready) await toggleReady(); });
    await bekle(A, () => document.getElementById('lbo-alt').textContent.includes('BAŞLAT')); await A.click('#lbo-alt');
    for (const p of [A, B, C]) await bekle(p, () => game.running && online.mode && !lbo.acik && !document.getElementById('lbo-ekran').classList.contains('acik'), null, 40000);
    await bekle(A, () => Object.values(online.cachedRoom.players).every((q) => !/^LB/.test(q.gh || '')));
  });
  await sina('hiçbir yazım kurala takılmadı, sayfa hatası yok', async () => { const R = await Promise.all([A, B, C].map((p) => p.evaluate(() => __red))); assert.deepEqual(R, [0, 0, 0]); assert.deepEqual(sayfaHatasi, []); });
} catch (e) { hata++; console.log('✗ kurulum: ' + e.message.slice(0, 300)); }
await b.close(); console.log(hata ? `LBO1-ODA: ${hata} hata` : 'LBO1-ODA: TAMAM'); process.exit(hata ? 1 : 0);
