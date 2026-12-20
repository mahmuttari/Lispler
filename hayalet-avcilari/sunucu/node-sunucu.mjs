// SRV1: Node + `ws` sunucusu. Oda mantığı sunucu/oda.js'tedir (sağlayıcıdan bağımsız); bu dosya yalnız WebSocket köprüsüdür.
//   node sunucu/node-sunucu.mjs --port 8787
//   oda kimliği URL yolunda: ws://host:8787/oda/ABCD  (ya da /ABCD)
//   sınama seçenekleri (her iki yönde): --gecikme 100 (ms) --titreme 30 (ms) --kayip 2 (%)
//   GET /saglik → ok, GET /durum → odalar ve istatistik (JSON)
// Başlayınca stdout'a tek satır JSON yazar: {"dinliyor":<port>} (port 0 verilirse rastgele port; sınamalar bunu okur).
// SRV5 (8 Aralık 2026): evdeki MT bilgisayarında Cloudflare Tunnel arkasında herkese açık çalışacağı için Worker'daki (SRV4) sigortalar:
//   oda adı sınırlı, Origin başlığı varsa yalnız oyunun sitesi / bu sunucunun kendisi / yerel geliştirme; KATIL gelmeyen bağlantı 10 sn'de,
//   odadan çıkarılan oyuncunun bağlantısı hemen (oda.js cikinca), oda en çok 30 dk'da kapanır; en çok 50 oda / 200 bağlantı (ev bilgisayarı).
//   GET / → deneme istemcisi (sunucu/deneme), aynı adresteki /oda/<ad>'a bağlanır. --oda-sure-sn, --katil-bekle-sn: sınama için kısaltma.
//   --host 127.0.0.1: yalnız yerelden dinle (MT'de Cloudflare Tunnel yerelden bağlanır).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import http from 'node:http';
import { createRequire } from 'node:module';
import { WebSocketServer } from 'ws';

const require = createRequire(import.meta.url);
const { Oda } = require('./oda.js');
const Protokol = require('../www/cekirdek/protokol.js');
const Rng = require('../www/cekirdek/rng.js');

function secenekler(argv) {
  const o = { port: 8787, gecikme: 0, titreme: 0, kayip: 0, goruntuHz: 20, delta: true, tohum: undefined, odaSureSn: 6 * 60 * 60, katilBekleSn: 10, host: undefined };
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i], v = argv[i + 1];
    if (a === '--port') { o.port = Number(v); i++; }
    else if (a === '--gecikme') { o.gecikme = Number(v); i++; }
    else if (a === '--titreme') { o.titreme = Number(v); i++; }
    else if (a === '--kayip') { o.kayip = Number(v); i++; }
    else if (a === '--goruntu-hz') { o.goruntuHz = Number(v); i++; }
    else if (a === '--delta') { o.delta = v !== '0'; i++; }
    else if (a === '--tohum') { o.tohum = Number(v) >>> 0; i++; }
    else if (a === '--oda-sure-sn') { o.odaSureSn = Number(v); i++; }
    else if (a === '--katil-bekle-sn') { o.katilBekleSn = Number(v); i++; }
    else if (a === '--host') { o.host = v; i++; } // MT: 127.0.0.1 (yalnız tünel bağlanır; güvenlik duvarı izni gerekmez)
  }
  return o;
}

const opt = secenekler(process.argv);
const ag = Rng.olustur(Rng.tohumdan('ag-benzetimi')); // yapay gecikme/kayıp için tohumlu üreteç (Math.random yok)
const simdi = () => Number(process.hrtime.bigint() / 1000000n);
const zamanlayici = { kur: (fn, ms) => setInterval(() => { try { fn(); } catch (e) { console.error('ilerle', e); } }, ms), kaldir: (t) => clearInterval(t) };
const odalar = new Map(); // kimlik → Oda
const EN_COK_ODA = 50, EN_COK_BAGLANTI = 200;
const ODA_ADI = /^[\p{L}\p{N}_-]{1,32}$/u;
const IZINLI_KOKEN = /^(https:\/\/(www\.)?oyundar\.net|https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?)$/;
const KOK = path.dirname(fileURLToPath(import.meta.url));

// Yapay ağ: gecikme + titreme + kayıp; sıra KORUNUR (TCP gibi). Her yön için tek zamanlayıcıyla boşaltılan sıralı kuyruk:
// ayrı setTimeout'lar aynı milisaniyede sırasız çalışabilir. El sıkışma iletileri (HOSGELDIN, RED, KATIL, AYRIL) kaybolmaz.
function kuyrukla(ws, anahtar, u8, kayipYok, calistir) {
  if (opt.kayip > 0 && !kayipYok && ag.sonraki() * 100 < opt.kayip) return;
  const bekle = opt.gecikme + ag.sonraki() * opt.titreme;
  const k = ws[anahtar] || (ws[anahtar] = { q: [], son: 0, zaman: null });
  const t = Math.max(k.son, simdi() + bekle);
  k.son = t;
  k.q.push({ t, u8 });
  if (k.zaman === null) {
    const pompa = () => {
      k.zaman = null;
      const n = simdi();
      while (k.q.length && k.q[0].t <= n) calistir(k.q.shift().u8);
      if (k.q.length) k.zaman = setTimeout(pompa, Math.max(1, k.q[0].t - simdi()));
    };
    k.zaman = setTimeout(pompa, Math.max(1, t - simdi()));
  }
}
function agaVer(ws, u8, el) {
  if (ws.readyState !== 1) return;
  if (!opt.gecikme && !opt.titreme && !opt.kayip) { ws.send(u8); return; }
  kuyrukla(ws, '_cikis', u8, el, (b) => { if (ws.readyState === 1) ws.send(b); });
}
function agdanAl(ws, fn) {
  return (u8) => {
    if (!opt.gecikme && !opt.titreme && !opt.kayip) { fn(u8); return; }
    const t0 = Protokol.tur(u8);
    kuyrukla(ws, '_giris', u8, t0 === Protokol.TUR.KATIL || t0 === Protokol.TUR.AYRIL, fn);
  };
}

function odaAl(kimlik) {
  let o = odalar.get(kimlik);
  if (o) return o;
  o = new Oda({
    kimlik, goruntuHz: opt.goruntuHz, delta: opt.delta, tohum: opt.tohum, simdi, zamanlayici,
    gonder: (id, u8) => { const c = o.baglantilar.get(id); if (c) agaVer(c, u8, Protokol.tur(u8) === Protokol.TUR.HOSGELDIN || Protokol.tur(u8) === Protokol.TUR.RED); },
    baglan: (id, c) => { o.baglantilar.set(id, c); },
    // odadan çıkarılan (10 sn sessiz, AYRIL) oyuncunun bağlantısı kapatılır: açık kalıp kaynak tutmasın
    cikinca: (id) => { const c = o.baglantilar.get(id); o.baglantilar.delete(id); if (c && c.readyState === 1) c.close(4001, 'odadan cikti'); },
    kapaninca: () => { odalar.delete(kimlik); for (const c of o.baglantilar.values()) { if (c.readyState === 1) c.close(4002, 'oda kapandi'); } o.baglantilar.clear(); }
  });
  o.baglantilar = new Map(); // oyuncu kimliği → ws
  o.baslangic = simdi();
  odalar.set(kimlik, o);
  return o;
}

// Deneme istemcisi (aynı adresten): sunucu/deneme/istemci.html (+ çekirdek). Dosyalar istekte okunur (küçük).
// 8 Ara: hayalet.js eklendi (SRV8; dunya.js ister — MT'deki Claude 404'ü yakaladı). Liste deneme/istemci.html'deki çekirdek betikleriyle aynı olmalı (srv5 denetler).
const CEKIRDEK = new Set(['sabitler.js', 'rng.js', 'sabit-adim.js', 'protokol.js', 'hayalet.js', 'dunya.js', 'aradeger.js']);
function denemeDosyasi(yol) {
  if (yol === '/' || yol === '/index.html') {
    const h = fs.readFileSync(path.join(KOK, 'deneme', 'istemci.html'), 'utf8').replaceAll('../../www/cekirdek/', 'cekirdek/')
      .replace('<script src="istemci.js"></script>', '<script>window.SUNUCU_AYNI_KOKEN = true;</script>\n<script src="istemci.js"></script>');
    return ['text/html; charset=utf-8', h];
  }
  if (yol === '/istemci.js') return ['text/javascript; charset=utf-8', fs.readFileSync(path.join(KOK, 'deneme', 'istemci.js'))];
  const m = /^\/cekirdek\/([a-z-]+\.js)$/.exec(yol);
  if (m && CEKIRDEK.has(m[1])) return ['text/javascript; charset=utf-8', fs.readFileSync(path.join(KOK, '..', 'www', 'cekirdek', m[1]))];
  return null;
}

const sunucu = http.createServer((q, r) => {
  const yol0 = (q.url || '/').split('?')[0];
  if (q.method === 'GET') {
    let d = null; try { d = denemeDosyasi(yol0); } catch (_) { d = null; }
    if (d) { r.writeHead(200, { 'content-type': d[0], 'cache-control': 'no-cache' }); r.end(d[1]); return; }
  }
  if (q.url === '/saglik') { r.writeHead(200, { 'content-type': 'text/plain' }); r.end('ok'); return; }
  if (q.url === '/durum') {
    const d = {};
    for (const [k, o] of odalar) d[k] = { oyuncu: o.oyuncuSayisi(), tick: o.dunya.tick, hayalet: o.dunya.hayaletler.length, mermi: o.dunya.mermiler.length, ozet: o.ozet(), istatistik: o.istatistik };
    r.writeHead(200, { 'content-type': 'application/json' }); r.end(JSON.stringify({ odalar: d }));
    return;
  }
  r.writeHead(404); r.end();
});
function odaAdi(url) {
  try { return decodeURIComponent((url || '/').split('?')[0]).replace(/^\/+/, '').replace(/^oda\//, ''); } catch (_) { return null; }
}
let baglantiSay = 0;
const wss = new WebSocketServer({
  server: sunucu, maxPayload: 4096,
  verifyClient: ({ origin, req }, tamam) => {
    const kimlik = odaAdi(req.url);
    if (kimlik === null || !ODA_ADI.test(kimlik)) return tamam(false, 400, 'Gecersiz oda adi');
    if (origin && origin !== 'http://' + req.headers.host && origin !== 'https://' + req.headers.host && !IZINLI_KOKEN.test(origin)) return tamam(false, 403, 'Koken izinli degil');
    if (baglantiSay >= EN_COK_BAGLANTI || (!odalar.has(kimlik) && odalar.size >= EN_COK_ODA)) return tamam(false, 503, 'Sunucu dolu');
    tamam(true);
  }
});
// Oda süre sigortası: 5 sn'de bir, süresi dolan odanın bağlantıları kapatılır (son çıkan odayı kapatır)
setInterval(() => {
  const n = simdi();
  for (const o of odalar.values()) if (n - o.baslangic >= opt.odaSureSn * 1000) for (const c of o.baglantilar.values()) { if (c.readyState === 1) c.close(4000, 'oda suresi doldu'); }
}, 5000).unref();

wss.on('connection', (ws, istek) => {
  const kimlik = odaAdi(istek.url);
  ws.binaryType = 'nodebuffer';
  let oda = null, oyuncu = null;
  baglantiSay++;
  const katilBekle = setTimeout(() => { if (oyuncu === null && ws.readyState === 1) ws.close(4003, 'katil gelmedi'); }, opt.katilBekleSn * 1000);
  const isle = agdanAl(ws, (u8) => {
    if (oyuncu === null) { // ilk ileti KATIL olmalı
      if (Protokol.tur(u8) !== Protokol.TUR.KATIL) { ws.close(); return; }
      const o = odaAl(kimlik);
      const id = o.katil(ws, Protokol.katilOku(u8), (kod) => { ws.send(Protokol.redYaz(kod)); ws.close(); });
      if (id === null) { if (o.oyuncuSayisi() === 0 && !o.kapandi) o.kapat(); return; }
      oda = o; oyuncu = id; clearTimeout(katilBekle);
      return;
    }
    try { oda.mesaj(oyuncu, u8); } catch (e) { console.error('mesaj', e); try { ws.close(1011); } catch (_) {} } // GZD1: tek odanın hatası bütün odaları düşürmesin
  });
  ws.on('message', (veri) => isle(new Uint8Array(veri.buffer, veri.byteOffset, veri.byteLength)));
  let bitti = false;
  const bitir = () => {
    if (!bitti) { bitti = true; baglantiSay--; clearTimeout(katilBekle); }
    if (oda && oyuncu !== null) { oda.baglantilar.delete(oyuncu); oda.ayril(oyuncu); } oda = null; oyuncu = null;
  };
  ws.on('close', bitir);
  ws.on('error', bitir);
});

sunucu.listen(opt.port, opt.host, () => {
  process.stdout.write(JSON.stringify({ dinliyor: sunucu.address().port }) + '\n');
});
const kapat = () => { wss.close(); sunucu.close(); process.exit(0); };
process.on('SIGINT', kapat);
process.on('SIGTERM', kapat);
