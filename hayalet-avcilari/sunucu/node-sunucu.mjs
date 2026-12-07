// SRV1: Node + `ws` sunucusu. Oda mantığı sunucu/oda.js'tedir (sağlayıcıdan bağımsız); bu dosya yalnız WebSocket köprüsüdür.
//   node sunucu/node-sunucu.mjs --port 8787
//   oda kimliği URL yolunda: ws://host:8787/oda/ABCD  (ya da /ABCD)
//   sınama seçenekleri (her iki yönde): --gecikme 100 (ms) --titreme 30 (ms) --kayip 2 (%)
//   GET /saglik → ok, GET /durum → odalar ve istatistik (JSON)
// Başlayınca stdout'a tek satır JSON yazar: {"dinliyor":<port>} (port 0 verilirse rastgele port; sınamalar bunu okur).
import http from 'node:http';
import { createRequire } from 'node:module';
import { WebSocketServer } from 'ws';

const require = createRequire(import.meta.url);
const { Oda } = require('./oda.js');
const Protokol = require('../www/cekirdek/protokol.js');
const Rng = require('../www/cekirdek/rng.js');

function secenekler(argv) {
  const o = { port: 8787, gecikme: 0, titreme: 0, kayip: 0, goruntuHz: 20, delta: true, tohum: undefined };
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i], v = argv[i + 1];
    if (a === '--port') { o.port = Number(v); i++; }
    else if (a === '--gecikme') { o.gecikme = Number(v); i++; }
    else if (a === '--titreme') { o.titreme = Number(v); i++; }
    else if (a === '--kayip') { o.kayip = Number(v); i++; }
    else if (a === '--goruntu-hz') { o.goruntuHz = Number(v); i++; }
    else if (a === '--delta') { o.delta = v !== '0'; i++; }
    else if (a === '--tohum') { o.tohum = Number(v) >>> 0; i++; }
  }
  return o;
}

const opt = secenekler(process.argv);
const ag = Rng.olustur(Rng.tohumdan('ag-benzetimi')); // yapay gecikme/kayıp için tohumlu üreteç (Math.random yok)
const simdi = () => Number(process.hrtime.bigint() / 1000000n);
const zamanlayici = { kur: (fn, ms) => setInterval(fn, ms), kaldir: (t) => clearInterval(t) };
const odalar = new Map(); // kimlik → Oda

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
    kapaninca: () => { odalar.delete(kimlik); }
  });
  o.baglantilar = new Map(); // oyuncu kimliği → ws
  odalar.set(kimlik, o);
  return o;
}

const sunucu = http.createServer((q, r) => {
  if (q.url === '/saglik') { r.writeHead(200, { 'content-type': 'text/plain' }); r.end('ok'); return; }
  if (q.url === '/durum') {
    const d = {};
    for (const [k, o] of odalar) d[k] = { oyuncu: o.oyuncuSayisi(), tick: o.dunya.tick, hayalet: o.dunya.hayaletler.length, mermi: o.dunya.mermiler.length, ozet: o.ozet(), istatistik: o.istatistik };
    r.writeHead(200, { 'content-type': 'application/json' }); r.end(JSON.stringify({ odalar: d }));
    return;
  }
  r.writeHead(404); r.end();
});
const wss = new WebSocketServer({ server: sunucu, maxPayload: 4096 });

wss.on('connection', (ws, istek) => {
  const yol = decodeURIComponent((istek.url || '/').split('?')[0]).replace(/^\/+/, '').replace(/^oda\//, '');
  const kimlik = (yol || 'varsayilan').slice(0, 64);
  ws.binaryType = 'nodebuffer';
  let oda = null, oyuncu = null;
  const isle = agdanAl(ws, (u8) => {
    if (oyuncu === null) { // ilk ileti KATIL olmalı
      if (Protokol.tur(u8) !== Protokol.TUR.KATIL) { ws.close(); return; }
      const o = odaAl(kimlik);
      const id = o.katil(ws, Protokol.katilOku(u8), (kod) => { ws.send(Protokol.redYaz(kod)); ws.close(); });
      if (id === null) { if (o.oyuncuSayisi() === 0 && !o.kapandi) o.kapat(); return; }
      oda = o; oyuncu = id;
      return;
    }
    oda.mesaj(oyuncu, u8);
  });
  ws.on('message', (veri) => isle(new Uint8Array(veri.buffer, veri.byteOffset, veri.byteLength)));
  const bitir = () => { if (oda && oyuncu !== null) { oda.baglantilar.delete(oyuncu); oda.ayril(oyuncu); } oda = null; oyuncu = null; };
  ws.on('close', bitir);
  ws.on('error', bitir);
});

sunucu.listen(opt.port, () => {
  process.stdout.write(JSON.stringify({ dinliyor: sunucu.address().port }) + '\n');
});
const kapat = () => { wss.close(); sunucu.close(); process.exit(0); };
process.on('SIGINT', kapat);
process.on('SIGTERM', kapat);
