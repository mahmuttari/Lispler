// ZRH1 sınaması: ses perdesi seçicisinin "adım adım kayan" davranışını denetler
// (yakın ardışık adımlar, kalıcı yön, uçta yansıma, aralık içinde kalma, kapsama, ad başına ayrı durum).
// Çalıştırma: node test/zrh1.test.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const kok = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www', 'ses-sentez.js');
const kaynak = fs.readFileSync(kok, 'utf8');

const bas = kaynak.lastIndexOf('// ZRH1', kaynak.indexOf('const perdeRast')); // perde seçicinin üstündeki ZRH1 yorumu (TEK_SURUM'daki değil)
if (bas < 0) throw new Error('ZRH1 yorumu bulunamadı');
const son = kaynak.indexOf('\n  }\n', kaynak.indexOf('function perdeSec', bas));
if (son < 0) throw new Error('perdeSec kapanışı bulunamadı');
const blok = kaynak.slice(bas, son + 4);

const perdeSec = new Function(
  'const perdeDurum = Object.create(null);\n' + blok + '\nreturn perdeSec;'
)();

const ARALIKLAR = [[0.94, 1.06], [0.92, 1.08], [0.72, 1.35]];
const norm = (r, en, boy) => Math.log(r / en) / Math.log(boy / en);

let gecen = 0, kalan = 0;
function sina(ad, fn) {
  try { fn(); gecen++; console.log('ok   ' + ad); }
  catch (e) { kalan++; console.log('HATA ' + ad + ': ' + e.message); }
}
const assert = { ok: (c, m) => { if (!c) throw new Error(m); } };

sina('kesilen blokta Math.random yok', () => {
  assert.ok(!blok.includes('Math.random'), 'Math.random bulundu');
});

sina('değerler aralıkta kalır', () => {
  for (const [en, boy] of ARALIKLAR) {
    for (let i = 0; i < 400; i++) {
      const r = perdeSec('aralik', [en, boy]);
      assert.ok(r >= en - 1e-9 && r <= boy + 1e-9, `${en}..${boy}: ${r}`);
    }
  }
});

sina('ardışık adımlar 0,02..0,18 arası', () => {
  for (const [en, boy] of ARALIKLAR) {
    let onceki = perdeSec('adim', [en, boy]);
    for (let i = 1; i < 400; i++) {
      const r = perdeSec('adim', [en, boy]);
      const d = Math.abs(norm(r, en, boy) - norm(onceki, en, boy));
      assert.ok(d <= 0.18 + 1e-9, `${en}..${boy} ${i}: adım ${d}`);
      assert.ok(d >= 0.02, `${en}..${boy} ${i}: adım çok küçük ${d}`);
      onceki = r;
    }
  }
});

sina('20 çağrılık pencerelerde yayılım ≥ 0,3', () => {
  for (const [en, boy] of ARALIKLAR) {
    const us = [];
    for (let i = 0; i < 400; i++) us.push(norm(perdeSec('kapsam', [en, boy]), en, boy));
    for (let b = 0; b + 20 <= us.length; b += 20) {
      const p = us.slice(b, b + 20);
      const yay = Math.max(...p) - Math.min(...p);
      assert.ok(yay >= 0.3, `${en}..${boy} pencere ${b}: yayılım ${yay}`);
    }
  }
});

sina('yön değişimi 30..160 arası (400 çağrı)', () => {
  const [en, boy] = ARALIKLAR[0];
  const us = [];
  for (let i = 0; i < 400; i++) us.push(norm(perdeSec('yon', [en, boy]), en, boy));
  let donus = 0;
  for (let i = 2; i < us.length; i++) {
    const a = us[i - 1] - us[i - 2], b = us[i] - us[i - 1];
    if (a * b < 0) donus++;
  }
  assert.ok(donus >= 30 && donus <= 160, `dönüş ${donus}`);
});

sina('iki farklı ad birbirinin durumunu bozmaz', () => {
  const [en, boy] = ARALIKLAR[2];
  const a = [], b = [];
  for (let i = 0; i < 400; i++) {
    a.push(perdeSec('a', [en, boy]));
    b.push(perdeSec('b', [en, boy]));
  }
  for (const dizi of [a, b]) {
    for (let i = 1; i < dizi.length; i++) {
      const d = Math.abs(norm(dizi[i], en, boy) - norm(dizi[i - 1], en, boy));
      assert.ok(d <= 0.18 + 1e-9 && d >= 0.02, `adım ${d}`);
    }
  }
});

sina('zırh tek kayıt (5) ve kopma ilk günün 1. kaydı; ikisinin tonu ±0,06', () => {
  const tek = kaynak.slice(kaynak.indexOf('const TEK_SURUM'), kaynak.indexOf('for (const ad in TEK_SURUM)'));
  assert.ok(/\bzirh: 5\b/.test(tek) && /\bzirhDus: 1\b/.test(tek), 'TEK_SURUM zirh/zirhDus yok');
  const perde = kaynak.slice(kaynak.indexOf('const PERDE'), kaynak.indexOf('const PERDE') + 4000);
  assert.ok(perde.includes('zirh: [0.94, 1.06], zirhDus: [0.94, 1.06]'), 'zırh perde aralığı ±0,06 değil');
  assert.ok(fs.existsSync(path.join(path.dirname(kok), 'sfx', 'oyun', 'zirh-5.m4a')) && fs.existsSync(path.join(path.dirname(kok), 'sfx', 'oyun', 'zirhDus-1.m4a')), 'kayıt dosyası yok');
});

console.log(`${gecen}/${gecen + kalan} geçti`);
process.exit(kalan ? 1 : 0);
