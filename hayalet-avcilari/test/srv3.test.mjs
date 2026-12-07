// SRV3: ikili protokol bozuk/kesik ileti dayanıklılığı (yalnız Node). Çalıştırma: node test/srv3.test.mjs
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const P = require('../www/cekirdek/protokol.js');

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rnd = mulberry32(0xC0FFEE);
function rint(n) { return Math.floor(rnd() * n); }

const cozuculer = [
  ['katilOku', P.katilOku],
  ['hosgeldinOku', P.hosgeldinOku],
  ['girdiOku', P.girdiOku],
  ['goruntuOku', P.goruntuOku],
  ['pingOku', P.pingOku],
  ['pongOku', P.pongOku],
  ['olayOku', P.olayOku]
];

function gecerliMi(r) {
  return r === null || r === undefined || typeof r === 'object' || (typeof r === 'number' && Number.isFinite(r)); // pingOku sayı döndürür
}

const sonuclar = [];
function sina(ad, fn) {
  try { fn(); sonuclar.push('✓ ' + ad); }
  catch (e) { sonuclar.push('✗ ' + ad + ': ' + e.message); }
}

sina('rastgele baytlar (5000)', () => {
  for (let i = 0; i < 5000; i++) {
    const n = rint(65);
    const u = new Uint8Array(n);
    for (let j = 0; j < n; j++) u[j] = rint(256);
    for (const [ad, fn] of cozuculer) {
      let r;
      try { r = fn(u); } catch (e) { throw new Error(ad + ' istisna attı: ' + e.message); }
      if (!gecerliMi(r)) throw new Error(ad + ' geçersiz dönüş: ' + typeof r);
    }
  }
});

function ornekler() {
  const list = [];
  list.push(['katil', P.katilYaz({ sabitSurum: 7, karakter: 3 }), P.katilOku]);
  list.push(['hosgeldin', P.hosgeldinYaz({ sabitSurum: 7, kimlik: 42, tohum: 123456, tick: 99, tickHz: 30, goruntuHz: 20, dunyaW: 1600, dunyaH: 900 }), P.hosgeldinOku]);
  list.push(['girdi', P.girdiYaz([
    { sira: 1, istemciTick: 10, hx: 5, hy: -3, aci: 100, dugme: 1 },
    { sira: 2, istemciTick: 11, hx: 6, hy: -2, aci: 200, dugme: 0 }
  ]), P.girdiOku]);
  list.push(['goruntu', P.goruntuYaz({
    tick: 1234, delta: true, anahtar: false, olcek: 5,
    ack: [{ kimlik: 1, sira: 5 }, { kimlik: 2, sira: 6 }],
    silinen: [3, 4],
    varliklar: [
      { kimlik: 1, tur: 1, bayrak: 2, x: 100.5, y: 200.25, can: 100 },
      { kimlik: 2, tur: 2, bayrak: 0, x: 50, y: 60, can: 1 }
    ]
  }), P.goruntuOku]);
  list.push(['ping', P.pingYaz(123456), P.pingOku]);
  list.push(['pong', P.pongYaz(123456, 789), P.pongOku]);
  list.push(['olay', P.olayYaz({ tur: 1, a: 10, b: 20, tick: 30 }), P.olayOku]);
  return list;
}

sina('geçerli iletileri her uzunlukta kes', () => {
  for (const [ad, u, fn] of ornekler()) {
    for (let len = 0; len <= u.length; len++) {
      const kesik = u.subarray(0, len);
      let r;
      try { r = fn(kesik); } catch (e) { throw new Error(ad + ' len=' + len + ' istisna: ' + e.message); }
      if (!gecerliMi(r)) throw new Error(ad + ' len=' + len + ' geçersiz dönüş');
    }
  }
});

sina('geçerli iletinin her baytını boz', () => {
  for (const [ad, u, fn] of ornekler()) {
    for (let i = 0; i < u.length; i++) {
      for (const x of [0x00, 0xFF, 0x7F, 0x80]) {
        const kopya = new Uint8Array(u);
        kopya[i] = x;
        let r;
        try { r = fn(kopya); } catch (e) { throw new Error(ad + ' i=' + i + ' x=' + x + ' istisna: ' + e.message); }
        if (!gecerliMi(r)) throw new Error(ad + ' i=' + i + ' geçersiz dönüş');
      }
    }
  }
});

console.log(sonuclar.join('\n'));
const gecen = sonuclar.filter(s => s.startsWith('✓')).length;
console.log('SRV3: ' + gecen + '/' + sonuclar.length + ' geçti');
if (gecen !== sonuclar.length) process.exit(1);
