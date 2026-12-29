// Hayalet Avcıları DON6: süslerin hareketi gerçek işleyişe uyar (tarayıcısız, hızlı). Çalıştırma: node test/don6.test.mjs
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import assert from 'node:assert/strict'; import { fileURLToPath } from 'node:url';
const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
let simdi = 0;
const c = { window: {}, console, Math, performance: { now: () => simdi * 1000 } }; vm.createContext(c);
for (const f of ['gorsel/liste.js', 'ulke-canli-donati-veri.js', 'ulke-canli-donati.js']) vm.runInContext(fs.readFileSync(path.join(WWW, f), 'utf8'), c);
vm.runInContext(`var R={},az=false,game={};function gorsel(k){const g=GORSEL_LISTESI[k];return g?(R[k]=R[k]||{ad:k,naturalWidth:Array.isArray(g)?g[0]:g.w,naturalHeight:Array.isArray(g)?g[1]:g.h}):null}
function gorselKucuk(im){return {c:im}}function resmiKutuyaCizKucuk(x,im,a,b,w,h){x.drawImage(im,a,b,w,h)}function yolculukAcik(){return true}function yolculukAzHareket(){return az}
var O={ozel:ULKE_DONATI_OZEL,veri:ULKE_DONATI_VERI,damla:ULKE_DONATI_DAMLA,kur(k,n,faz,yon){const v=ULKE_DONATI_VERI[k][n-1],b=ulkeDonatiBoyut(k,n,v[2],v[1]);return {kod:k,n,tip:v[1],h:v[2],w:b.gw,b,faz,yon,hz:.5,x:0,y:0,eksN:v[3],eksSim:v[4],kutu:ulkeDonatiKutu(b,v[1],0,0)}},hareket:ulkeDonatiHareket,ciz(p,x){game={_ulkeDonatilar:[p],camera:{x:-999,y:-999},W:1999,H:1999};ulkeDonatiCiz(x)}};`, c);
const O = vm.runInContext('O', c);
// Kayıt tuvali: her drawImage'ın merkezi, dönmesi
function kaydet(p, t, az = false) {
  simdi = t; vm.runInContext(`az=${az}`, c); let m = [1, 0, 0, 1, 0, 0]; const y = [], L = [];
  const car = (n) => { const [a, b, d, e, f, g] = m, [A, B, C, D, E, F] = n; m = [a * A + d * B, b * A + e * B, a * C + d * D, b * C + e * D, a * E + d * F + f, b * E + e * F + g]; };
  O.ciz(p, new Proxy({ globalAlpha: 1, save() { y.push(m); }, restore() { m = y.pop(); }, translate(a, b) { car([1, 0, 0, 1, a, b]); }, rotate(a) { car([Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), 0, 0]); }, transform(...a) { car(a); }, scale(a, b) { car([a, 0, 0, b, 0, 0]); }, getTransform() { return null; },
    drawImage(im, ...a) { const [x, yy, w, h] = a.length > 4 ? a.slice(4) : a; assert.ok([x, yy, w, h, ...m].every(Number.isFinite), `${p.kod}-${p.n} sonsuz/NaN`); const X = x + w / 2, Y = yy + h / 2; L.push({ ad: im.ad, x: m[0] * X + m[2] * Y + m[4], y: m[1] * X + m[3] * Y + m[5], a: Math.atan2(m[1], m[0]), w, h, alt: m[1] * X + m[3] * (yy + h) + m[5] }); } }, { get: (o, k) => (k in o ? o[k] : () => ({ addColorStop() {} })), set: (o, k, v) => { o[k] = v; return true; } }));
  assert.equal(y.length, 0); return L;
}
let kotu = 0; const sina = (ad, f) => { try { f(); console.log('✓ ' + ad); } catch (e) { kotu++; console.log('✗ ' + ad + ': ' + e.message.split('\n')[0]); } };
const Z = Array.from({ length: 600 }, (_, i) => i * 0.05);

sina('maden arabası yalnız ray boyunca gider, rayın üstünde kalır, tamponları geçmez', () => {
  const p = O.kur('DE', 2, 0.2, 1), G = kaydet(p, 0)[0], xs = [];
  for (const t of Z) { const L = kaydet(p, t), ar = L.find((q) => q.ad === 'donati-de-2-parca'); xs.push(ar.x); assert.ok(Math.abs(ar.a) < 1e-9); assert.ok(Math.abs(ar.y - kaydet(p, 0)[1].y) < 1e-6, 'yükseklik oynadı');
    for (const k of L.filter((q) => q.ad === 'donati-de-2-teker')) assert.ok(k.x - 9 > G.x - G.w / 2 + 11 && k.x + 9 < G.x + G.w / 2 - 11, 'tekerlek tamponda'); }
  assert.ok(Math.max(...xs) - Math.min(...xs) > 80, 'yol kısa');
});
sina('tekerlek kaymadan döner (açı = yol / yarıçap), uçta araba ve tekerlek durur', () => {
  const p = O.kur('DE', 2, 0, 1), al = (t) => kaydet(p, t).filter((q) => q.ad === 'donati-de-2-teker');
  const r = 27 * p.b.s;
  for (let t = 0; t < 14; t += 0.02) { const a = al(t), b = al(t + 0.02); assert.equal(a.length, 2); let d = b[0].a - a[0].a; d = Math.atan2(Math.sin(d), Math.cos(d)); assert.ok(Math.abs(d * r - (b[0].x - a[0].x)) < 1e-6); assert.ok(Math.abs(b[0].x - a[0].x) < 0.9, 'sıçrama'); }
  assert.equal(al(6.3)[0].x, al(7)[0].x); // uçta bekler
});
sina('dönen parçaların yönü tohumdan bağımsız; makaralar sarar ve geri salar', () => {
  for (const [k, v] of Object.entries(O.veri)) v.forEach((d, i) => { if (d[1] !== 'don' && d[1] !== 'eks') return;
    const al = (yon, t) => { const h = O.hareket(O.kur(k, i + 1, 0, yon), t, false); return d[1] === 'don' ? h.a : h.k; };
    assert.ok(Math.abs(al(1, 5) - al(-1, 5)) < 1e-9, `${k}-${i + 1}`); });
  const v = Z.map((t) => O.hareket(O.kur('PL', 2, 0, 1), t, false).a); assert.ok(v.some((a, i) => i && a > v[i - 1] + 1e-6) && v.some((a, i) => i && a < v[i - 1] - 1e-6));
});
sina('damla su yüzeyinin altına inmez', () => {
  for (const [ad, D] of Object.entries(O.damla)) { const [k, n] = ad.split('-'), p = O.kur(k, +n, 0.3, 1); assert.equal(p.tip, 'dus', ad); assert.ok(D[0] > p.b.ay, ad + ' yüzey ağzın üstünde');
    let gor = 0; for (const t of Z) for (const q of kaydet(p, t).slice(1)) { gor++; assert.ok(q.alt <= -p.b.gh / 2 + D[0] * p.b.gh + 0.01, `${ad} t=${t}`); } assert.ok(gor > 300, ad + ' görünmüyor'); }
});
sina('153 donatının hepsi sonlu çizilir; özel hareketliler az harekette durur, oynarken kareler arası sıçramaz', () => {
  for (const [k, v] of Object.entries(O.veri)) v.forEach((d, i) => { const p = O.kur(k, i + 1, 0.37, 1), oz = O.ozel[`${k}-${i + 1}`];
    for (const t of [0, 1.7, 33.3, 5000]) kaydet(p, t);
    if (!oz || !oz.oz) return;
    const js = (t) => JSON.stringify(kaydet(p, t, true)); assert.equal(js(1), js(77.7), `${k}-${i + 1} az harekette oynuyor`);
    assert.ok(Z.some((t) => JSON.stringify(kaydet(p, t)) !== JSON.stringify(kaydet(p, 0))), `${k}-${i + 1} hareketsiz`);
    for (let t = 0; t < 20; t += 1 / 60) { const A = kaydet(p, t), B = kaydet(p, t + 1 / 60); A.forEach((q, j) => assert.ok(Math.hypot(q.x - B[j].x, q.y - B[j].y) < 3.5, `${k}-${i + 1} t=${t.toFixed(2)} sıçradı`)); } });
});
process.exit(kotu ? 1 : 0);
