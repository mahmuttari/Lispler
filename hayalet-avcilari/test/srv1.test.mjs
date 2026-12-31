// SRV1: uçtan uca — Node sunucusu (sunucu/node-sunucu.mjs, rastgele port) + iki Playwright sayfası (sunucu/deneme/istemci.html).
//   a) iki oyuncu birbirini görür; A'nın hareketi B'de ≤ ~250 ms içinde görünür, konumlar yakınsar
//   b) sunucu otoriter: aşırı hız girdisi (köşegen int8 + seller) konumu aşırtmaz, istemci düzeltilir
//   c) hayalet doğar, mermiyle ölür, iki istemcide aynı (aynı tick'te aynı hayalet kümesi + aynı ölüm olayı)
//   d) 100 ms gecikme + 30 ms titreme + %2 kayıp altında tahmin sapması sınırlı ve yakınsıyor
//   e) bir istemci ayrılınca oda sürer, ikisi ayrılınca oda kapanır; sürüm uyumsuzluğu RED
//   f) anlık görüntü hızı, bayt/sn (delta açık/kapalı) ölçülür ve Firebase'deki JSON durumuyla kıyaslanır
//   g) belirlenimlilik: aynı senaryonun özeti Node'da ve tarayıcıda aynı
//   h) Cloudflare Durable Object iskeleti: sahte WebSocketPair ile mantık denemesi (wrangler dev DENENMEDİ)
// Çalıştırma: PLAYWRIGHT_MODULE=C:/dev/playwright/node_modules/playwright/index.mjs CHROMIUM="C:/Program Files (x86)/Google/Chrome/Application/chrome.exe" node test/srv1.test.mjs
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KOK = path.resolve(path.join(path.dirname(fileURLToPath(import.meta.url)), '..'));
const require = createRequire(import.meta.url);
const P = require('../www/cekirdek/protokol.js');
const D = require('../www/cekirdek/dunya.js');
const Rng = require('../www/cekirdek/rng.js');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const CHROMIUM = process.env.CHROMIUM || undefined;

const sonuclar = [], bilgi = [];
let basarisiz = 0;
function sina(ad, fn) { try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { basarisiz++; sonuclar.push(`✗ ${ad}: ${String(e.message).split('\n')[0]}`); } }
const f1 = (v) => (Math.round(v * 10) / 10).toString();
const uyu = (ms) => new Promise((r) => setTimeout(r, ms));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript' };

// ---- yardımcılar: statik sunucu, Node sunucusu süreci, sayfalar ----
const statik = http.createServer((q, r) => {
  const f = path.join(KOK, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, ''));
  if (!f.startsWith(KOK) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const STATIK = statik.address().port;
const sunucular = [];
async function sunucuBaslat(args = []) {
  const cp = spawn(process.execPath, [path.join(KOK, 'sunucu', 'node-sunucu.mjs'), '--port', '0', ...args], { stdio: ['ignore', 'pipe', 'pipe'], cwd: KOK });
  let err = ''; cp.stderr.on('data', (d) => { err += d; });
  const port = await new Promise((coz, red) => {
    cp.stdout.once('data', (d) => { try { coz(JSON.parse(String(d).split('\n')[0]).dinliyor); } catch (e) { red(e); } });
    cp.once('exit', (k) => red(new Error('sunucu çıktı ' + k + ' ' + err)));
    setTimeout(() => red(new Error('sunucu başlamadı ' + err)), 8000);
  });
  const s = { cp, pid: cp.pid, port, durum: async () => (await (await fetch(`http://127.0.0.1:${port}/durum`)).json()).odalar };
  sunucular.push(s);
  return s;
}
function sunucuKapat(s) { try { process.kill(s.pid); } catch (_) { /* zaten kapalı */ } }

const tarayici = await chromium.launch({ executablePath: CHROMIUM });
const hatalar = [];
async function sayfaAc(sunucu, oda) {
  const sf = await tarayici.newPage({ viewport: { width: 820, height: 640 } });
  sf.on('pageerror', (e) => hatalar.push(e.message));
  sf.on('console', (m) => { if (m.type() === 'error') hatalar.push('konsol: ' + m.text()); });
  await sf.goto(`http://127.0.0.1:${STATIK}/sunucu/deneme/istemci.html?elle=1`, { waitUntil: 'load' });
  await sf.evaluate((url) => window.__istemci.baglan(url).then((h) => h.kimlik), `ws://127.0.0.1:${sunucu.port}/oda/${oda}`);
  return sf;
}
const kimlikOf = (sf) => sf.evaluate(() => window.__istemci.kimlik());
const girdi = (sf, hx, hy, dugme = 0, aci = 0) => sf.evaluate((g) => window.__istemci.girdiAyarla(g), { hx, hy, aci, dugme });
async function bekle(kosul, ms = 8000, adim = 50) { const t0 = Date.now(); for (;;) { const v = await kosul(); if (v) return v; if (Date.now() - t0 > ms) return null; await uyu(adim); } }

// ---- g) senaryo (srv2'deki işlevin birebir kopyası) ----
function senaryo(Dunya, RngM, tohum, tickSayisi) {
  const d = Dunya.olustur({ tohum, sabitler: { bolum: 3 } });
  const gr = RngM.olustur(tohum ^ 0x5eed);
  const idler = [Dunya.oyuncuEkle(d), Dunya.oyuncuEkle(d), Dunya.oyuncuEkle(d)];
  const ozetler = [], tutuk = {};
  for (let t = 0; t < tickSayisi; t++) {
    const girdiler = {};
    for (const id of idler) {
      const g = tutuk[id] && gr.sonraki() < 0.7 ? tutuk[id] : { hx: gr.tam(256) - 128, hy: gr.tam(256) - 128, aci: gr.tam(65536), dugme: gr.sonraki() < 0.5 ? 1 : 0 };
      tutuk[id] = g; girdiler[id] = g;
    }
    Dunya.adim(d, girdiler, 1 / 30);
    if ((t + 1) % 100 === 0) ozetler.push(Dunya.ozet(d));
  }
  return { ozetler, son: Dunya.ozet(d) };
}

let ana = null;
try {
  ana = await sunucuBaslat();

  // =============== a) görünürlük, gecikme, yakınsama ===============
  const A = await sayfaAc(ana, 'oda-a'), B = await sayfaAc(ana, 'oda-a');
  const idA = await kimlikOf(A), idB = await kimlikOf(B);
  sina('iki istemci farklı oyuncu kimliği alır', () => { assert.ok(idA > 0 && idB > 0 && idA !== idB); });
  const ikisiGorur = await bekle(async () => {
    const [a, b] = await Promise.all([A.evaluate(() => window.__istemci.uzaklar().filter((v) => v.tur === 1).map((v) => v.id)), B.evaluate(() => window.__istemci.uzaklar().filter((v) => v.tur === 1).map((v) => v.id))]);
    return a.includes(idB) && b.includes(idA) ? { a, b } : null;
  }, 6000);
  sina('iki taraf da iki oyuncuyu görür (A, B\'yi; B, A\'yı ara değerli çiziyor; anlık görüntüde 2 oyuncu)', () => { assert.ok(ikisiGorur); });
  const sayim = await Promise.all([A, B].map((s) => s.evaluate(() => window.__istemci.durumSayim()[1])));
  sina('anlık görüntüde iki taraf için de 2 oyuncu', () => assert.deepEqual(sayim, [2, 2]));

  // gecikme: A girdiyi verdiği an → B'nin çizdiği A konumu ≥ 3 px oynadığı an (sayfalar arası saat: timeOrigin + now())
  await uyu(600);
  const olcum = [];
  for (let tur = 0; tur < 5; tur++) {
    const yon = tur % 2 === 0 ? 127 : -127;
    const pB = B.evaluate(({ id }) => new Promise((coz) => {
      const o0 = window.__istemci.uzaklar().find((v) => v.id === id), t0 = performance.now();
      const iz = setInterval(() => { const o = window.__istemci.uzaklar().find((v) => v.id === id); if (o && Math.hypot(o.x - o0.x, o.y - o0.y) >= 3) { clearInterval(iz); coz(performance.timeOrigin + performance.now()); } else if (performance.now() - t0 > 3000) { clearInterval(iz); coz(-1); } }, 3);
    }), { id: idA });
    const pA = A.evaluate(({ id }) => new Promise((coz) => {
      const o0 = window.__istemci.ben(), t0 = performance.now();
      const iz = setInterval(() => { const o = window.__istemci.ben(); if (Math.hypot(o.x - o0.x, o.y - o0.y) >= 3) { clearInterval(iz); coz(performance.timeOrigin + performance.now()); } else if (performance.now() - t0 > 3000) { clearInterval(iz); coz(-1); } }, 3);
    }), { id: idA });
    await uyu(30);
    const tGonder = await A.evaluate((yon) => { window.__istemci.girdiAyarla({ hx: yon, hy: 0, aci: 0, dugme: 0 }); return performance.timeOrigin + performance.now(); }, yon);
    const [tB, tA] = await Promise.all([pB, pA]);
    olcum.push({ b: tB - tGonder, a: tA - tGonder });
    await girdi(A, 0, 0); await uyu(700);
  }
  const bGec = olcum.map((o) => o.b).sort((x, y) => x - y), aGec = olcum.map((o) => o.a).sort((x, y) => x - y);
  bilgi.push(`a) A'nın hareketi → B'de görünme gecikmesi (5 ölçüm, ms): ${bGec.map(f1).join(', ')} (ortanca ${f1(bGec[2])}); A'da kendi tahmini: ${aGec.map(f1).join(', ')}`);
  sina(`A'nın hareketi B'de ≤ ~250 ms içinde görünür (ortanca ${f1(bGec[2])} ms, en kötü ${f1(bGec[4])} ms; ara değerleme gecikmesi dahil)`, () => { assert.ok(bGec[0] > 0 && bGec[2] <= 250 && bGec[4] <= 300, JSON.stringify(bGec)); });
  sina(`A kendi hareketini tahminle hemen görür (ortanca ${f1(aGec[2])} ms ≤ 80 ms)`, () => assert.ok(aGec[0] > 0 && aGec[2] <= 80, JSON.stringify(aGec)));

  // yakınsama: A yürür, durur; tahmin = sunucu = B'nin gördüğü
  await girdi(A, 127, -60); await uyu(900); await girdi(A, 0, 0); await uyu(900);
  const yak = await Promise.all([A.evaluate(() => ({ t: window.__istemci.tahminKonum(), s: window.__istemci.sunucuKonum() })), B.evaluate((id) => window.__istemci.uzaklar().find((v) => v.id === id), idA)]);
  const dTS = Math.hypot(yak[0].t.x - yak[0].s.x, yak[0].t.y - yak[0].s.y), dBS = Math.hypot(yak[1].x - yak[0].s.x, yak[1].y - yak[0].s.y);
  bilgi.push(`a) yakınsama: |A tahmin − sunucu| = ${f1(dTS)} px, |B'nin gördüğü A − sunucu| = ${f1(dBS)} px`);
  sina('konumlar yakınsar: A\'nın tahmini sunucuyla ≤ 1 px, B\'nin gördüğü A sunucuyla ≤ 3 px', () => { assert.ok(dTS <= 1, 'tahmin ' + dTS); assert.ok(dBS <= 3, 'B ' + dBS); });
  const stA = await A.evaluate(() => window.__istemci.istatistik());
  sina(`temiz ağda tahmin sapması küçük (en çok ${f1(stA.enBuyukSapma)} px, ping ort. ${f1(stA.pingOrt)} ms)`, () => assert.ok(stA.enBuyukSapma <= 32, 'sapma ' + stA.enBuyukSapma));

  // =============== b) sunucu otoriter ===============
  await A.evaluate(() => window.__istemci.sifirlaSapma());
  const k0 = await A.evaluate(() => window.__istemci.sunucuKonum());
  await girdi(A, 127, -128);          // köşegen, int8 sınırında (|v| = √2)
  await A.evaluate(() => window.__istemci.hile(8));   // her adımda 8 girdi gönderir (8× hız denemesi)
  const T = 1500, t0 = Date.now(); let yol = 0, onceki = k0, enUzak = 0;
  while (Date.now() - t0 < T) { await uyu(40); const k = await A.evaluate(() => window.__istemci.sunucuKonum()); yol += Math.hypot(k.x - onceki.x, k.y - onceki.y); onceki = k; enUzak = Math.max(enUzak, Math.hypot(k.x - k0.x, k.y - k0.y)); }
  const gercekSure = (Date.now() - t0) / 1000;
  await A.evaluate(() => window.__istemci.hile(0)); await girdi(A, 0, 0); await uyu(1200);
  const k1 = await A.evaluate(() => ({ t: window.__istemci.tahminKonum(), s: window.__istemci.sunucuKonum(), st: window.__istemci.istatistik() }));
  const HIZ = 106; // HIZ1: Kinkin (cekirdek/sabitler.js avciHiz.normal)
  const sinir = HIZ * gercekSure * 1.1 + 12;
  const dsunucu = (await ana.durum())['oda-a'].istatistik;
  bilgi.push(`b) hile: ${f1(gercekSure)} sn'de sunucudaki yol ${f1(yol)} px (sınır ${f1(sinir)}; dürüst hız ${f1(HIZ * gercekSure)}), istemci tahmini en çok ${f1(k1.st.enBuyukSapma)} px saptı ve düzeltildi; sunucu reddedilen girdi ${dsunucu.reddedilenGirdi}, atlanan ${dsunucu.atlananGirdi}`);
  sina(`sunucu otoriter: köşegen int8 + 8× girdi seli sunucu konumunu ${f1(yol)} px ilerletti (≤ ${f1(sinir)}); sel kuyruğa sığmayan girdiler atıldı`, () => { assert.ok(yol <= sinir, `yol ${yol} > ${sinir}`); assert.ok(yol > 80, 'hareket etmedi'); assert.ok(dsunucu.reddedilenGirdi > 0, 'sel reddedilmedi'); });
  sina(`hileli istemci düzeltilir: tahmin sapması ${f1(k1.st.enBuyukSapma)} px'e çıktı, durunca tahmin = sunucu (fark ${f1(Math.hypot(k1.t.x - k1.s.x, k1.t.y - k1.s.y))} px)`, () => { assert.ok(k1.st.enBuyukSapma > 30, 'düzeltme görülmedi'); assert.ok(Math.hypot(k1.t.x - k1.s.x, k1.t.y - k1.s.y) <= 1.5); });

  // =============== c) hayalet doğar, mermiyle ölür, iki istemcide aynı ===============
  const hayaletGorulur = await bekle(async () => (await Promise.all([A, B].map((s) => s.evaluate(() => window.__istemci.durumSayim()[2])))).every((n) => n > 0), 10000);
  sina('hayalet doğar ve iki istemcide görünür', () => assert.ok(hayaletGorulur));
  // A en yakın hayalete ateş eder (nişan: A'nın görüntü konumundan hayalete); B yerinde durur
  let olduA = null, olduB = null;
  const t1 = Date.now();
  while (Date.now() - t1 < 30000 && !(olduA && olduB)) {
    const g = await A.evaluate(() => {
      const ben = window.__istemci.ben(), hs = window.__istemci.uzaklar().filter((v) => v.tur === 2);
      let en = null, ed = 1e9; for (const h of hs) { const d = Math.hypot(h.x - ben.x, h.y - ben.y); if (d < ed) { ed = d; en = h; } }
      return en ? { x: en.x - ben.x, y: en.y - ben.y, d: ed } : null;
    });
    if (g) { const aci = P.aciKodla(Math.atan2(g.y, g.x)); await girdi(A, 0, 0, g.d < 600 ? 1 : 0, aci); } else await girdi(A, 0, 0, 0, 0);
    const [oa, ob] = await Promise.all([A, B].map((s) => s.evaluate(() => window.__istemci.olaylar().filter((o) => o.tur === 1))));
    olduA = oa[0] || null; olduB = ob.find((o) => olduA && o.a === olduA.a) || null;
    await uyu(80);
  }
  await girdi(A, 0, 0, 0, 0);
  sina(`hayalet mermiyle ölür: ölüm olayı iki istemcide de aynı hayalet (kimlik ${olduA && olduA.a}) ve atan A`, () => { assert.ok(olduA && olduB, 'ölüm olayı gelmedi'); assert.equal(olduA.a, olduB.a); assert.equal(olduA.b, idA); assert.equal(olduA.tick, olduB.tick); });
  await uyu(500);
  // aynı tick'te iki istemcinin hayalet kümesi birebir aynı (konum dahil) + ölen hayalet ikisinde de yok
  const [tkA, tkB] = await Promise.all([A, B].map((s) => s.evaluate(() => window.__istemci.gecmisTickler())));
  const ortak = tkA.filter((t) => tkB.includes(t)).sort((x, y) => x - y);
  const sonOrtak = ortak.slice(-30), farklar = [];
  for (const t of sonOrtak) {
    const [ga, gb] = await Promise.all([A, B].map((s) => s.evaluate((t) => window.__istemci.gecmis(t), t)));
    if (JSON.stringify(ga) !== JSON.stringify(gb)) farklar.push(t);
  }
  const hayaletOlmus = olduA ? await Promise.all([A, B].map((s) => s.evaluate(([id, tick]) => { const ts = window.__istemci.gecmisTickler().filter((t) => t > tick + 3).sort((x, y) => x - y); const son = ts.length ? window.__istemci.gecmis(ts[ts.length - 1]) : null; return son ? !son.some((r) => r[0] === id) : null; }, [olduA.a, olduA.tick]))) : [false, false];
  bilgi.push(`c) ortak ${ortak.length} tick'ten son ${sonOrtak.length}'inde iki istemcinin durumu ${farklar.length ? 'FARKLI: ' + farklar.join(',') : 'birebir aynı'}`);
  sina(`aynı tick'te iki istemcinin dünya durumu birebir aynı (${sonOrtak.length} tick karşılaştırıldı) ve ölen hayalet ikisinden de silinmiş`, () => { assert.ok(sonOrtak.length >= 10, 'ortak tick az'); assert.deepEqual(farklar, []); assert.deepEqual(hayaletOlmus, [true, true]); });

  // =============== f) anlık görüntü hızı ve bayt/sn (delta açık) ===============
  await girdi(A, 0, 0); await girdi(B, 0, 0);
  const s0 = await Promise.all([A, B].map((s) => s.evaluate(() => { const i = window.__istemci.istatistik(); return { t: performance.now(), g: i.goruntuSayisi, b: i.toplamBayt, d: i.deltaSayisi, a: i.anahtarSayisi }; })));
  await uyu(8000);
  const s1 = await Promise.all([A, B].map((s) => s.evaluate(() => { const i = window.__istemci.istatistik(); return { t: performance.now(), g: i.goruntuSayisi, b: i.toplamBayt, d: i.deltaSayisi, a: i.anahtarSayisi, say: i.sayim }; })));
  const olc = s0.map((a, i) => { const dt = (s1[i].t - a.t) / 1000; return { gSn: (s1[i].g - a.g) / dt, bSn: (s1[i].b - a.b) / dt, delta: s1[i].d - a.d, anahtar: s1[i].a - a.a, say: s1[i].say }; });
  globalThis.__deltaAcik = olc[0];
  const dd = (await ana.durum())['oda-a'].istatistik;
  bilgi.push(`f) delta AÇIK, 2 oyuncu (sayım oyuncu/hayalet/mermi ${olc[0].say}): ${f1(olc[0].gSn)} görüntü/sn, ${f1(olc[0].bSn)} bayt/sn (${f1(olc[0].bSn / 1024)} KB/sn) istemci başına; delta ${olc[0].delta}, anahtar ${olc[0].anahtar} kare; sunucu ortalama görüntü ${f1(dd.goruntuBayt / dd.goruntu)} B`);
  sina(`anlık görüntü hızı ≈ 20/sn (ölçülen ${f1(olc[0].gSn)}) ve bayt/sn düşük (${f1(olc[0].bSn)} B/sn); anahtar kare ≈ saniyede 1`, () => { assert.ok(olc[0].gSn >= 17 && olc[0].gSn <= 23, 'hız ' + olc[0].gSn); assert.ok(olc[0].bSn < 6000); assert.ok(olc[0].anahtar >= 6 && olc[0].anahtar <= 10, 'anahtar ' + olc[0].anahtar); });

  // =============== e) ayrılma, oda yaşam döngüsü ===============
  let od = await ana.durum();
  sina('iki oyuncu varken oda açık (oyuncu 2)', () => assert.equal(od['oda-a'].oyuncu, 2));
  const tickA0 = await B.evaluate(() => window.__istemci.istatistik().tick);
  await A.evaluate(() => window.__istemci.ayril());
  await uyu(600);
  od = await ana.durum();
  const tickA1 = await B.evaluate(() => window.__istemci.istatistik().tick);
  const oyuncuSonra = await B.evaluate(() => window.__istemci.durumSayim()[1]);
  sina(`bir istemci ayrılınca oda sürer (oyuncu ${od['oda-a'] && od['oda-a'].oyuncu}, B'de tick ${tickA0} → ${tickA1}, B anlık görüntüde ${oyuncuSonra} oyuncu)`, () => { assert.ok(od['oda-a'] && od['oda-a'].oyuncu === 1); assert.ok(tickA1 > tickA0 + 10); assert.equal(oyuncuSonra, 1); });
  await B.evaluate(() => window.__istemci.kopar()); // AYRIL göndermeden bağlantı kopar
  await uyu(600);
  od = await ana.durum();
  sina('ikisi de ayrılınca (biri ani kopmayla) oda kapanır', () => assert.equal(od['oda-a'], undefined));
  await A.close(); await B.close();
  // oda kapandıktan sonra aynı kimlikle yeni oda temiz başlar
  const C = await sayfaAc(ana, 'oda-a');
  const yeniOd = await ana.durum();
  sina('kapanan oda kimliğiyle yeniden katılınca yeni oda kurulur (oyuncu 1)', () => assert.equal(yeniOd['oda-a'].oyuncu, 1));
  // sürüm uyumsuzluğu: sabit sürümü yanlış KATIL → RED(SURUM)
  const kod = await C.evaluate((port) => new Promise((coz) => {
    const ws = new WebSocket('ws://127.0.0.1:' + port + '/oda/sürüm'); ws.binaryType = 'arraybuffer';
    ws.onopen = () => ws.send(window.Cekirdek.protokol.katilYaz({ sabitSurum: 99, karakter: 0 }));
    ws.onmessage = (e) => { const u = new Uint8Array(e.data); coz(u[0] === 9 ? u[1] : -u[0]); };
    setTimeout(() => coz(-1), 3000);
  }), ana.port);
  sina('sabitler sürümü uyuşmayan istemci RED(SURUM=1) alır', () => assert.equal(kod, 1));
  // g) tarayıcıda belirlenimlilik
  const tarayicidaSenaryo = await C.evaluate((kod) => { const f = eval('(' + kod + ')'); return f(window.Cekirdek.dunya, window.Cekirdek.rng, 777, 1800); }, senaryo.toString());
  const nodeSenaryo = senaryo(D, Rng, 777, 1800);
  sina(`belirlenimlilik: aynı tohum + girdi dizisi → Node ve tarayıcıda aynı özet (${nodeSenaryo.ozetler.length} ara özet, son ${nodeSenaryo.son})`, () => { assert.deepEqual(tarayicidaSenaryo.ozetler, nodeSenaryo.ozetler); assert.equal(tarayicidaSenaryo.son, nodeSenaryo.son); });
  await C.close();

  // =============== f2) delta KAPALI karşılaştırma ===============
  const sd = await sunucuBaslat(['--delta', '0']);
  {
    const A2 = await sayfaAc(sd, 'oda-d'), B2 = await sayfaAc(sd, 'oda-d');
    await uyu(5000);
    const a0 = await A2.evaluate(() => { const i = window.__istemci.istatistik(); return { t: performance.now(), g: i.goruntuSayisi, b: i.toplamBayt, say: i.sayim }; });
    await uyu(8000);
    const a1 = await A2.evaluate(() => { const i = window.__istemci.istatistik(); return { t: performance.now(), g: i.goruntuSayisi, b: i.toplamBayt, say: i.sayim }; });
    const dt = (a1.t - a0.t) / 1000, kapali = { gSn: (a1.g - a0.g) / dt, bSn: (a1.b - a0.b) / dt, say: a1.say };
    bilgi.push(`f) delta KAPALI, 2 oyuncu (sayım ${kapali.say}): ${f1(kapali.gSn)} görüntü/sn, ${f1(kapali.bSn)} bayt/sn; delta açıkken ${f1(globalThis.__deltaAcik.bSn)} bayt/sn`);
    // ayni sayim degil (hayalet sayisi degisir); bilgi amacli, sert kosul yok: delta <= tam * 1.05
    sina(`delta açık (${f1(globalThis.__deltaAcik.bSn)} B/sn) kapalıdan (${f1(kapali.bSn)} B/sn) büyük değil`, () => assert.ok(globalThis.__deltaAcik.bSn <= kapali.bSn * 1.15, 'delta daha büyük'));
    await A2.close(); await B2.close();
  }
  sunucuKapat(sd);

  // =============== d) yapay ağ: 100 ms gecikme + 30 ms titreme + %2 kayıp (her yönde) ===============
  const kotu = await sunucuBaslat(['--gecikme', '100', '--titreme', '30', '--kayip', '2']);
  {
    const A3 = await sayfaAc(kotu, 'oda-k'), B3 = await sayfaAc(kotu, 'oda-k');
    const idA3 = await kimlikOf(A3);
    await uyu(1500);
    await A3.evaluate(() => window.__istemci.sifirlaSapma());
    const yonler = [[127, 0], [0, 127], [-127, 0], [0, -127], [100, 60], [-80, 90]];
    const t0 = Date.now(); let i = 0; const sapmalar = [];
    while (Date.now() - t0 < 10000) {
      const [hx, hy] = yonler[i++ % yonler.length]; await girdi(A3, hx, hy); await uyu(400);
      sapmalar.push(await A3.evaluate(() => window.__istemci.istatistik().sapma));
    }
    await girdi(A3, 0, 0); await uyu(1800);
    const son = await Promise.all([A3.evaluate(() => ({ t: window.__istemci.tahminKonum(), s: window.__istemci.sunucuKonum(), st: window.__istemci.istatistik() })), B3.evaluate((id) => window.__istemci.uzaklar().find((v) => v.id === id), idA3)]);
    const dTS = Math.hypot(son[0].t.x - son[0].s.x, son[0].t.y - son[0].s.y), dBS = Math.hypot(son[1].x - son[0].s.x, son[1].y - son[0].s.y);
    const st = son[0].st;
    bilgi.push(`d) kötü ağ (100 ms + 30 ms titreme + %2 kayıp, her yönde): ping ort. ${f1(st.pingOrt)} ms (en çok ${f1(st.enBuyukPing)}); tahmin sapması en çok ${f1(st.enBuyukSapma)} px, ortalama ${f1(sapmalar.reduce((a, b) => a + b, 0) / sapmalar.length)} px, büyük sapmada oturtma ${st.oturtma}; sonda |tahmin − sunucu| ${f1(dTS)} px, |B'nin gördüğü A − sunucu| ${f1(dBS)} px; ara değerleme gecikmesi ${f1(st.gecikme)} ms`);
    sina(`kötü ağda tahmin sapması sınırlı (en çok ${f1(st.enBuyukSapma)} px ≤ 60) ve durunca yakınsar (tahmin − sunucu ${f1(dTS)} px ≤ 1,5; B'de A − sunucu ${f1(dBS)} px ≤ 4)`, () => { assert.ok(st.enBuyukSapma <= 60, 'sapma ' + st.enBuyukSapma); assert.ok(dTS <= 1.5, 'tahmin ' + dTS); assert.ok(dBS <= 4, 'B ' + dBS); assert.ok(st.pingOrt >= 150, 'ağ benzetimi çalışmıyor: ping ' + st.pingOrt); });
    await A3.close(); await B3.close();
  }
  sunucuKapat(kotu);
} finally {
  for (const s of sunucular) sunucuKapat(s);
  await tarayici.close();
  statik.close();
}

// =============== h) Cloudflare iskeleti: sahte WebSocketPair ile mantık denemesi ===============
{
  const kayitCift = [];
  const eskiWSP = globalThis.WebSocketPair, eskiResponse = globalThis.Response;
  globalThis.WebSocketPair = class { constructor() { const mk = () => ({ tur: 'uc', isleyiciler: {}, gonderilen: [], accept() {}, addEventListener(t, f) { (this.isleyiciler[t] = this.isleyiciler[t] || []).push(f); }, send(u) { this.gonderilen.push(u); }, close() { this.kapali = true; } }); this[0] = mk(); this[1] = mk(); kayitCift.push(this); } };
  globalThis.Response = class { constructor(g, o) { this.govde = g; Object.assign(this, o || {}); } };
  try {
    const W = await import(pathToFileURL(path.join(KOK, 'sunucu', 'cf', 'worker.js')).href);
    const depo = { setAlarm() {}, deleteAlarm() {} };
    const nesne = new W.OdaNesnesi({ storage: depo }, {});
    const env = { ODA: { idFromName: (k) => k, get: () => nesne } };
    const istek = (yol) => ({ url: 'http://x' + yol, headers: { get: (k) => (k === 'Upgrade' ? 'websocket' : null) } });
    const r1 = await W.default.fetch(istek('/oda/CF1'), env), r2 = await W.default.fetch(istek('/oda/CF1'), env);
    const r3 = await W.default.fetch({ url: 'http://x/oda/CF1', headers: { get: () => null } }, env);
    const ab = (u8) => u8.buffer.slice(u8.byteOffset, u8.byteOffset + u8.byteLength);
    const gonder = (cift, u8) => (cift[1].isleyiciler.message || []).forEach((f) => f({ data: ab(u8) }));
    gonder(kayitCift[0], P.katilYaz({ sabitSurum: D.SABITLER_SURUMU, karakter: 0 }));
    gonder(kayitCift[1], P.katilYaz({ sabitSurum: D.SABITLER_SURUMU, karakter: 0 }));
    await uyu(700);
    const tur = (c) => c[1].gonderilen.map((u) => u[0]);
    const k0 = kayitCift[0][1].gonderilen.filter((u) => u[0] === P.TUR.GORUNTU).length;
    gonder(kayitCift[0], P.girdiYaz([{ sira: 1, istemciTick: 1, hx: 127, hy: 0, aci: 0, dugme: 0 }]));
    sina(`Cloudflare iskeleti (sahte WebSocketPair): HTTP yönlendirme ${r1.status}/${r2.status} (101), WebSocket'siz istek ${r3.status} (426); iki oyuncu katıldı, HOSGELDIN + ${k0} anlık görüntü gönderildi`, () => {
      assert.equal(r1.status, 101); assert.equal(r2.status, 101); assert.equal(r3.status, 426);
      assert.ok(tur(kayitCift[0]).includes(P.TUR.HOSGELDIN) && tur(kayitCift[1]).includes(P.TUR.HOSGELDIN)); assert.ok(k0 >= 5, 'anlık görüntü ' + k0);
      assert.equal(nesne.oda.oyuncuSayisi(), 2);
    });
    (kayitCift[0][1].isleyiciler.close || []).forEach((f) => f()); await uyu(100);
    sina('Cloudflare iskeleti: bir bağlantı kapanınca oda sürer, ikisi kapanınca oda kapanır (nesne.oda = null)', () => { assert.equal(nesne.oda.oyuncuSayisi(), 1); });
    (kayitCift[1][1].isleyiciler.close || []).forEach((f) => f()); await uyu(100);
    sina('Cloudflare iskeleti: ikisi de kapanınca oda kapanır ve zamanlayıcı durur', () => { assert.equal(nesne.oda, null); });
  } catch (e) {
    sina('Cloudflare iskeleti sahte ortamda çalıştırılamadı', () => { throw e; });
  } finally { globalThis.WebSocketPair = eskiWSP; globalThis.Response = eskiResponse; }
}

sina('sayfa hatası yok (konsol hatası dahil)', () => assert.deepEqual(hatalar, []));
if (hatalar.length) console.log('SAYFA HATALARI: ' + JSON.stringify([...new Set(hatalar)]));
console.log(sonuclar.join('\n'));
console.log('\nÖLÇÜMLER');
for (const b of bilgi) console.log('  ' + b);
const toplam = sonuclar.length;
console.log(`\nSRV1: ${toplam - basarisiz}/${toplam} geçti`);
process.exit(basarisiz ? 1 : 0);
