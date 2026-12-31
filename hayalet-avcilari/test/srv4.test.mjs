// SRV4 (8 Aralık 2026): sunucu masraf sigortaları. Cloudflare'de açık kalan WebSocket Durable Object'i bellekte tutar ve süre faturası işletir.
// Hata: oda.js sessiz oyuncuyu 10 sn'de odadan çıkarıyor ama sağlayıcıya haber vermiyordu; Worker bağlantıyı kapatmıyor, son oyuncu da
// çıkınca oda kapanıp bağlantı sahipsiz açık kalıyordu. Düzeltme: Oda `cikinca(kimlik)` geri çağrısı; Worker bağlantıyı kapatır; ayrıca
// KATIL göndermeyen bağlantı 10 sn'de, oda en çok 30 dk'da kapanır; oda adı ve Origin sınırlı (sunucu/cf/worker.js).
// (a) Her zaman: oda.js birim sınaması (sahte saat). (b) SRV4_TABAN verilirse (wrangler dev ya da yayındaki Worker) canlı uç denetimi:
//   SRV4_TABAN=https://hayalet-avcilari-oda.<hesap>.workers.dev node test/srv4.test.mjs
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const P = require('../www/cekirdek/protokol.js');
const D = require('../www/cekirdek/dunya.js');
const { Oda } = require('../sunucu/oda.js');

let gecen = 0, toplam = 0;
const sina = async (ad, f) => { toplam++; try { await f(); gecen++; console.log('✓', ad); } catch (e) { console.log('✗', ad, '—', e.message); } };

const odaKur = () => {
  let t = 0, tik = null, kapandi = 0;
  const cikan = [];
  const oda = new Oda({ kimlik: 'srv4', simdi: () => t, zamanlayici: { kur: (f) => { tik = f; return 1; }, kaldir: () => { tik = null; } }, tohum: 7,
    gonder: () => {}, kapaninca: () => { kapandi++; }, cikinca: (id) => cikan.push(id) });
  return { oda, cikan, kapandi: () => kapandi, ilerle: (ms) => { for (let x = 0; x < ms / 16; x++) { t += 16; if (tik) tik(); } },
    katil: () => oda.katil({}, P.katilOku(P.katilYaz({ sabitSurum: D.SABITLER_SURUMU, karakter: 0 })), () => {}) };
};

await sina('a) sessiz oyuncu odadan çıkınca cikinca(kimlik) çağrılır', () => {
  const k = odaKur(); const a = k.katil(), b = k.katil();
  for (let ms = 0; ms < 12000; ms += 500) { k.oda.mesaj(b, P.pingYaz(ms)); k.ilerle(500); } // b konuşur, a susar
  assert.deepEqual(k.cikan, [a]); assert.equal(k.oda.oyuncuSayisi(), 1); assert.equal(k.kapandi(), 0);
});
await sina('a) son oyuncu da susunca cikinca çağrılır ve oda kapanır', () => {
  const k = odaKur(); const a = k.katil();
  k.ilerle(12000);
  assert.deepEqual(k.cikan, [a]); assert.equal(k.kapandi(), 1);
});
await sina('a) AYRIL iletisinde de cikinca çağrılır; ikinci ayrılma etkisiz', () => {
  const k = odaKur(); const a = k.katil(); k.katil();
  k.oda.mesaj(a, P.ayrilYaz()); k.oda.ayril(a);
  assert.deepEqual(k.cikan, [a]);
});
await sina('a) cikinca verilmezse oda eskisi gibi çalışır (Node sunucusu)', () => {
  let t = 0, tik = null;
  const oda = new Oda({ kimlik: 'x', simdi: () => t, zamanlayici: { kur: (f) => { tik = f; return 1; }, kaldir: () => { tik = null; } }, gonder: () => {} });
  oda.katil({}, P.katilOku(P.katilYaz({ sabitSurum: D.SABITLER_SURUMU, karakter: 0 })), () => {});
  for (let x = 0; x < 800; x++) { t += 16; if (tik) tik(); }
  assert.equal(oda.oyuncuSayisi(), 0);
});

const TABAN = process.env.SRV4_TABAN || '';
if (!TABAN) console.log('… (b) atlandı: SRV4_TABAN verilmedi');
else {
  const WebSocket = createRequire(new URL('../sunucu/package.json', import.meta.url))('ws');
  const WS = TABAN.replace(/^http/, 'ws');
  const yukselt = (yol, koken) => new Promise((coz) => {
    const ws = new WebSocket(WS + yol, koken ? { origin: koken } : {});
    ws.on('open', () => { ws.close(); coz('açıldı'); });
    ws.on('unexpected-response', (q, r) => coz('HTTP ' + r.statusCode));
    ws.on('error', (e) => coz('hata ' + e.message));
  });
  const kapanis = (yol, katilsin) => new Promise((coz) => {
    const t0 = Date.now(), ws = new WebSocket(WS + yol);
    ws.on('open', () => { if (katilsin) ws.send(P.katilYaz({ sabitSurum: D.SABITLER_SURUMU, karakter: 0 })); });
    ws.on('close', (kod) => coz({ kod, sn: (Date.now() - t0) / 1000 }));
    ws.on('error', () => {});
    setTimeout(() => { ws.terminate(); coz({ kod: 0, sn: 99 }); }, 30000);
  });
  await sina('b) sağlık ve deneme sayfası', async () => {
    assert.equal(await (await fetch(TABAN + '/saglik')).text(), 'ok');
    const r = await fetch(TABAN + '/'); assert.equal(r.status, 200); assert.match(await r.text(), /SUNUCU_AYNI_KOKEN/);
  });
  await sina('b) geçersiz oda adı 400, yabancı köken 403, izinli kökenler açılır', async () => {
    assert.equal(await yukselt('/oda/k%C3%B6t%C3%BC%20ad'), 'HTTP 400');
    assert.equal(await yukselt('/oda/' + 'a'.repeat(40)), 'HTTP 400');
    assert.equal(await yukselt('/oda/SRV4', 'https://kotu.example'), 'HTTP 403');
    assert.equal(await yukselt('/oda/SRV4', 'https://oyundar.net'), 'açıldı');
    assert.equal(await yukselt('/oda/SRV4'), 'açıldı');
  });
  await sina('b) KATIL göndermeyen ve katılıp susan bağlantılar ≤ 15 sn içinde kapatılır', async () => {
    const [x, y] = await Promise.all([kapanis('/oda/srv4a' + process.pid, false), kapanis('/oda/srv4b' + process.pid, true)]);
    assert.equal(x.kod, 4003, 'katılmayan: kod ' + x.kod); assert.ok(x.sn <= 15, x.sn + ' sn');
    assert.equal(y.kod, 4001, 'susan: kod ' + y.kod); assert.ok(y.sn <= 15, y.sn + ' sn');
  });
}
console.log(`\nSRV4: ${gecen}/${toplam} geçti`);
process.exit(gecen === toplam ? 0 : 1);
