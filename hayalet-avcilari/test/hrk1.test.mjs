// Hayalet Avcıları — HRK1: hareket canlılığı (www/hareket-canli.js). Çevrimdışı, tarayıcısız. Çalıştırma: node test/hrk1.test.mjs
// Sınanan: dururken dönüşüm yok (çizim eskisiyle aynı), kalkışta uzama, duruşta çökme, gidiş yönüne yatma, atışta nişanın tersine
// sallanma, darbede büzülme, hepsinin sınırlı kalıp sönmesi; kapalı avcıda ve az hareket tercihinde hiç çalışmaması; yalnız çizime bağlı olması.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
let basarisiz = 0;
function sina(ad, fn) { try { fn(); console.log(`✓ ${ad}`); } catch (e) { basarisiz++; console.log(`✗ ${ad}: ${e.message.split('\n')[0]}`); } }
function ortam(bayrak, azHareket) {
  const depo = bayrak === undefined ? {} : { hayaletAvcilariHrk: bayrak };
  const o = { localStorage: { getItem: (k) => (k in depo ? depo[k] : null) }, Math, Number, Map, Object };
  o.window = o; if (azHareket) o.animAzHareket = () => true;
  vm.createContext(o); vm.runInContext(fs.readFileSync(path.join(WWW, 'hareket-canli.js'), 'utf8'), o);
  return o;
}
// kare kare sürer: f(i) -> { x, yuru, rec, aci }; dönüş: her karenin çıktısı (null = dönüşüm yok)
function sur(o, kimlik, ck, n, f, t0 = 1000) {
  const C = [];
  for (let i = 0; i < n; i++) { const g = f(i); const c = o.hrkAl(kimlik, ck, g.x || 0, g.y || 0, !!g.yuru, g.rec || 0, g.aci ?? null, t0 + i * 1000 / 60); C.push(c ? { egim: c.egim, sx: c.sx, sy: c.sy } : null); }
  return C;
}
const HIZ = 3.3; // px/kare
sina('1 dururken dönüşüm yok', () => { const o = ortam(); assert.ok(sur(o, 'ben', 'kinkin', 120, () => ({ x: 50 })).every((c) => c === null)); });
sina('2 örnek aşaması: yalnız Kinkin; bayrak 1 hepsini açar, 0 hepsini kapatır; az harekette kapalı', () => {
  const yuru = (i) => ({ x: i * HIZ, yuru: true });
  assert.ok(sur(ortam(), 'ben', 'mark', 60, yuru).every((c) => c === null));
  assert.ok(sur(ortam('1'), 'ben', 'mark', 60, yuru).some((c) => c));
  assert.ok(sur(ortam('0'), 'ben', 'kinkin', 60, yuru).every((c) => c === null));
  assert.ok(sur(ortam(undefined, true), 'ben', 'kinkin', 60, yuru).every((c) => c === null));
});
sina('3 kalkışta uzar, gidiş yönüne yatar, sınırı aşmaz', () => {
  const o = ortam(); sur(o, 'ben', 'kinkin', 5, () => ({}));
  const C = sur(o, 'ben', 'kinkin', 60, (i) => ({ x: (i + 1) * HIZ, yuru: true }), 1000 + 5 * 1000 / 60);
  assert.ok(Math.max(...C.slice(0, 15).map((c) => c.sy)) > 1.03, 'uzama yok');
  assert.ok(C[59].egim > 0.04 && C[59].egim < 0.12, 'yatma ' + C[59].egim);
  assert.ok(Math.abs(C[59].sy - 1) < 0.01, 'yürürken boy oturmadı');
  for (const c of C) { assert.ok(Math.abs(c.egim) <= 0.16 + 1e-9 && c.sy >= 0.84 - 1e-9 && c.sy <= 1.14 + 1e-9); assert.ok(c.sx > 0.9 && c.sx < 1.1); }
  const sol = ortam(); sur(sol, 'ben', 'kinkin', 5, () => ({}));
  assert.ok(sur(sol, 'ben', 'kinkin', 60, (i) => ({ x: -(i + 1) * HIZ, yuru: true }), 1000 + 5 * 1000 / 60)[59].egim < -0.04, 'sola yatmıyor');
});
sina('4 duruşta çöker, geriye taşar, 1,2 saniyede tamamen oturur', () => {
  const o = ortam(); sur(o, 'ben', 'kinkin', 60, (i) => ({ x: i * HIZ, yuru: true }));
  const x1 = 59 * HIZ, C = sur(o, 'ben', 'kinkin', 90, () => ({ x: x1 }), 1000 + 60 * 1000 / 60);
  assert.ok(Math.min(...C.slice(0, 15).map((c) => (c ? c.sy : 1))) < 0.96, 'çökme yok');
  assert.ok(Math.min(...C.slice(0, 30).map((c) => (c ? c.egim : 0))) < -0.003, 'geriye taşma yok');
  assert.ok(C.slice(72).every((c) => c === null), 'oturmadı');
});
sina('5 atışta nişanın tersine sallanır ve söner; ayak çizgisi çevresinde döner', () => {
  const o = ortam(); sur(o, 'ben', 'kinkin', 5, () => ({}));
  const C = sur(o, 'ben', 'kinkin', 80, (i) => ({ rec: i === 0 ? 1 : Math.max(0, 1 - i / 8), aci: Math.PI / 2 }), 1000 + 5 * 1000 / 60); // sağa nişan
  assert.ok(Math.min(...C.slice(0, 12).map((c) => c.egim)) < -0.03, 'geri sallanma yok');
  assert.ok(C.slice(70).every((c) => c === null), 'sönmedi');
  const cagri = []; const ctx = { translate: (x, y) => cagri.push(['t', x, y]), rotate: (a) => cagri.push(['r', a]), scale: (x, y) => cagri.push(['s', x, y]) };
  o.hrkUygula(ctx, { egim: 0.1, sx: 0.98, sy: 1.04 }, 31);
  assert.deepEqual(cagri, [['t', 0, 31], ['r', 0.1], ['s', 0.98, 1.04], ['t', 0, -31]]);
  o.hrkUygula(ctx, null, 31); assert.equal(cagri.length, 4);
});
sina('6 darbede büzülür, savrulur, sınırda kalır, söner', () => {
  const o = ortam(); sur(o, 'ben', 'kinkin', 5, () => ({}));
  o.hrkDarbe('ben', 1); o.hrkDarbe('yok', 1);
  const C = sur(o, 'ben', 'kinkin', 90, () => ({}), 1000 + 5 * 1000 / 60);
  assert.ok(Math.min(...C.slice(0, 12).map((c) => c.sy)) < 0.92 && Math.max(...C.slice(0, 12).map((c) => c.egim)) > 0.05);
  assert.ok(C.every((c) => !c || (c.sy >= 0.84 - 1e-9 && Math.abs(c.egim) <= 0.16 + 1e-9)));
  assert.ok(C.slice(80).every((c) => c === null));
});
sina('7 aynı karede ikinci çizim adımlamaz; ışınlanma ve uzun ara sıfırlar', () => {
  const o = ortam(); sur(o, 'ben', 'kinkin', 20, (i) => ({ x: i * HIZ, yuru: true }));
  const t = 1000 + 20 * 1000 / 60, a = o.hrkAl('ben', 'kinkin', 20 * HIZ, 0, true, 0, null, t), e = a.egim, b = o.hrkAl('ben', 'kinkin', 20 * HIZ, 0, true, 0, null, t);
  assert.equal(b.egim, e);
  assert.equal(o.hrkAl('ben', 'kinkin', 900, 0, true, 0, null, t + 16), null);
  assert.equal(o.hrkAl('ben', 'kinkin', 903, 0, true, 0, null, t + 5000), null);
});
sina('8 yalnız görüntü: oyun mantığına bağlanmamış', () => {
  const g = fs.readFileSync(path.join(WWW, 'game.js'), 'utf8');
  assert.equal((g.match(/hrkAl\(/g) || []).length, 2); // drawCharacter, drawBot
  assert.equal((g.match(/hrkDarbe\(/g) || []).length, 2); // damagePlayer, damageBot (can azaldıktan sonra)
  const k = fs.readFileSync(path.join(WWW, 'hareket-canli.js'), 'utf8');
  assert.ok(!/game\.|\.hp\b|\.speed\b|shootCooldown|lastFire/.test(k), 'oyun durumuna dokunuyor');
  const u = fs.readFileSync(path.join(WWW, 'uc-avci.js'), 'utf8');
  assert.ok(/function hrkIskelet[\s\S]{0,400}o\.kimlik !== "bake"/.test(u), 'pişirmede kapalı değil');
  assert.ok(fs.readFileSync(path.join(WWW, 'index.html'), 'utf8').indexOf('hareket-canli.js') < fs.readFileSync(path.join(WWW, 'index.html'), 'utf8').indexOf('"game.js"'));
});
console.log(basarisiz ? `${basarisiz} sınama düştü` : 'hepsi geçti'); process.exit(basarisiz ? 1 : 0);
