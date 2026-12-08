// SRV5 (8 Aralık 2026): Node oda sunucusu (sunucu/node-sunucu.mjs) evdeki MT bilgisayarında Cloudflare Tunnel arkasında herkese açık
// çalışacak; Worker'daki (SRV4) sigortalar Node'a da eklendi. Sınama: sunucu kısaltılmış sürelerle başlatılır (--katil-bekle-sn 3,
// --oda-sure-sn 14; sessizlik sınırı oda.js'te 10 sn olduğundan oda süresi ondan uzun olmalı) ve denetlenir: deneme sayfası, oda adı (400), yabancı köken (403), izinli kökenler, KATIL gelmeyen bağlantı (4003),
// odadan çıkarılan sessiz oyuncu (4001, oda.js 10 sn), oda süresi (4000).
import assert from 'node:assert/strict';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const P = require('../www/cekirdek/protokol.js');
const D = require('../www/cekirdek/dunya.js');
const WebSocket = createRequire(path.join(KOK, 'sunucu', 'package.json'))('ws');

let gecen = 0, toplam = 0;
const sina = async (ad, f) => { toplam++; try { await f(); gecen++; console.log('✓', ad); } catch (e) { console.log('✗', ad, '—', e.message); } };

const cp = spawn(process.execPath, [path.join(KOK, 'sunucu', 'node-sunucu.mjs'), '--port', '0', '--katil-bekle-sn', '3', '--oda-sure-sn', '14'], { stdio: ['ignore', 'pipe', 'pipe'], cwd: KOK });
const port = await new Promise((coz, red) => {
  let tampon = '';
  cp.stdout.on('data', (d) => { tampon += d; const m = /"dinliyor":(\d+)/.exec(tampon); if (m) coz(Number(m[1])); });
  setTimeout(() => red(new Error('sunucu başlamadı')), 10000);
});
const TABAN = 'http://127.0.0.1:' + port, WS = 'ws://127.0.0.1:' + port;
const yukselt = (yol, koken) => new Promise((coz) => {
  const ws = new WebSocket(WS + yol, koken ? { origin: koken } : {});
  ws.on('open', () => { ws.close(); coz('açıldı'); });
  ws.on('unexpected-response', (q, r) => coz('HTTP ' + r.statusCode));
  ws.on('error', (e) => coz('hata ' + e.message));
});
const kapanis = (yol, kip) => new Promise((coz) => {
  const t0 = Date.now(), ws = new WebSocket(WS + yol);
  let zam = null, hos = 0;
  ws.on('open', () => {
    if (kip === 'katilsiz') return;
    ws.send(P.katilYaz({ sabitSurum: D.SABITLER_SURUMU, karakter: 0 }));
    if (kip === 'konus') zam = setInterval(() => ws.send(P.pingYaz(Date.now() >>> 0)), 1000);
  });
  ws.on('message', (v) => { if (P.tur(new Uint8Array(v)) === P.TUR.HOSGELDIN) hos++; });
  ws.on('close', (kod) => { clearInterval(zam); coz({ kod, sn: (Date.now() - t0) / 1000, hos }); });
  ws.on('error', () => {});
  setTimeout(() => { ws.terminate(); coz({ kod: 0, sn: 99, hos }); }, 30000);
});

await sina('deneme sayfası ve çekirdek aynı adresten', async () => {
  const r = await fetch(TABAN + '/?oda=X'); assert.equal(r.status, 200); const h = await r.text();
  assert.match(h, /SUNUCU_AYNI_KOKEN/); assert.match(h, /src="cekirdek\/protokol\.js"/);
  assert.equal((await fetch(TABAN + '/cekirdek/protokol.js')).status, 200);
  // deneme sayfasının istediği her çekirdek betiği gelmeli (8 Ara: hayalet.js listede yoktu, 404 dönüyordu)
  const betikler = [...h.matchAll(/src="(cekirdek\/[a-z-]+\.js)"/g)].map((m) => m[1]);
  assert.ok(betikler.length >= 6, 'betik sayısı ' + betikler.length);
  for (const b of betikler) assert.equal((await fetch(TABAN + '/' + b)).status, 200, b);
  assert.equal((await fetch(TABAN + '/cekirdek/..%2Fgame.js')).status, 404);
  assert.equal(await (await fetch(TABAN + '/saglik')).text(), 'ok');
});
await sina('oda adı 400, yabancı köken 403, izinli kökenler açılır', async () => {
  assert.equal(await yukselt('/oda/k%C3%B6t%C3%BC%20ad'), 'HTTP 400');
  assert.equal(await yukselt('/oda/' + 'a'.repeat(40)), 'HTTP 400');
  assert.equal(await yukselt('/oda/S5', 'https://kotu.example'), 'HTTP 403');
  assert.equal(await yukselt('/oda/S5', 'https://oyundar.net'), 'açıldı');
  assert.equal(await yukselt('/oda/S5', TABAN), 'açıldı');
  assert.equal(await yukselt('/oda/s%C3%BCr%C3%BCm'), 'açıldı'); // Türkçe harf geçerli (srv1 'sürüm' odası)
  assert.equal(await yukselt('/oda/S5'), 'açıldı');
});
await sina('KATIL gelmeyen 4003 (~3 sn), sessiz oyuncu 4001 (~10 sn), oda süresi 4000 (~14 sn)', async () => {
  const [a, b, c] = await Promise.all([kapanis('/oda/s5a', 'katilsiz'), kapanis('/oda/s5b', 'sessiz'), kapanis('/oda/s5c', 'konus')]);
  assert.equal(a.kod, 4003, 'katılmayan kod ' + a.kod); assert.ok(a.sn >= 2.5 && a.sn <= 6, a.sn + ' sn');
  assert.equal(b.kod, 4001, 'sessiz kod ' + b.kod); assert.ok(b.sn >= 9 && b.sn <= 14, b.sn + ' sn'); assert.equal(b.hos, 1);
  assert.equal(c.kod, 4000, 'süre kod ' + c.kod); assert.ok(c.sn >= 13 && c.sn <= 21, c.sn + ' sn');
});
await sina('süresi dolan oda kapanır, /durum boş', async () => {
  const d = await (await fetch(TABAN + '/durum')).json(); assert.equal(Object.keys(d.odalar).length, 0, JSON.stringify(Object.keys(d.odalar)));
});
cp.kill();
console.log(`\nSRV5: ${gecen}/${toplam} geçti`);
process.exit(gecen === toplam ? 0 : 1);
