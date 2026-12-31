// SLS3: bütün atışlar tek ses kaydından çalar, çeşitlilik yalnız perdeden (kullanıcı, 6 Aralık 2026: "kinkin'in ilk silahının
// atışları çok alakasız ses efektleri çıkarıyor ... sadece tonları değişecekti", "tüm atışlar benzer şekilde olmalı").
// Tarayıcıda tek sürümle çalma: test/sls1, test/ses6 (art arda aynı kayıt, perde ≥6 farklı). Çalıştırma: node test/sls3.test.mjs
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = fs.readFileSync(path.join(KOK, 'www', 'ses-sentez.js'), 'utf8');
// metindeki nesne değişmezini süslü ayraç sayarak çıkarır (düzenli ifadesiz)
function kes(bas) { const i = src.indexOf(bas); assert.ok(i >= 0, bas); let j = src.indexOf('{', i), k = j, der = 0; for (; k < src.length; k++) { if (src[k] === '{') der++; else if (src[k] === '}' && --der === 0) break; } return Function('return ' + src.slice(j, k + 1))(); }
const nesne = (ad) => kes('const ' + ad + ' = {');
const TEK = nesne('TEK_SURUM'), SECIM = nesne('SES_SECIM'), PERDE = nesne('PERDE');
const ekPerde = kes('Object.assign(PERDE, {');
Object.assign(PERDE, ekPerde);
const d = kes('SES_DOSYALARI.d = {');
const sonuc = [];
function sina(ad, fn) { try { fn(); sonuc.push('✓ ' + ad); } catch (e) { sonuc.push('✗ ' + ad + ': ' + e.message.split('\n')[0]); } }

sina('Kinkin\'in silahı tek kayıt (2), perde ±%8', () => {
  assert.equal(TEK.fireKinkin, 2);
  assert.deepEqual(PERDE.fireKinkin, [0.92, 1.08]);
});
sina('bütün oyuncu, araç, hayalet, boss ve süper atış sesleri tek sürümde', () => {
  const atislar = Object.keys(d).concat(['fire', 'fireBaloncuk', 'fireLazer', 'fireYesil', 'firePompali', 'fireBazuka', 'aracAtis', 'tankTop',
    'hAtis', 'bossAtis', 'firlat', 'buyu', 'roket', 'superYay', 'superOk', 'superSekme', 'superSok', 'superPatla']);
  for (const ad of atislar) assert.ok(Number.isInteger(TEK[ad]), 'tek sürümü yok: ' + ad);
});
const SLS4 = { pickup: 11, hit: 11 }; // SLS4: üretilmiş altın ve vuruş sesleri (araclar/ses_uret_altin_vurus.py), SLS2 kümesi dışında
sina('seçilen kayıt dosyası var; SLS2 kümesinin içinden', () => {
  for (const [ad, n] of Object.entries(TEK)) {
    assert.ok(fs.existsSync(path.join(KOK, 'www', 'sfx', 'oyun', `${ad}-${n}.m4a`)), `${ad}-${n}.m4a yok`);
    if (SECIM[ad] && !(ad in SLS4)) assert.ok(SECIM[ad].includes(n), `${ad}: ${n} SLS2 kümesinde değil (${SECIM[ad]})`);
  }
});
sina('her tek sürümlü atışın perde aralığı ≥ %8 genişlikte (yalnız ton değişir)', () => {
  for (const ad of Object.keys(TEK)) {
    const a = PERDE[ad]; assert.ok(a, 'perde aralığı yok: ' + ad);
    assert.ok(a[0] < 1 && a[1] > 1 && a[1] - a[0] >= 0.08 && a[1] - a[0] <= 0.3, `${ad}: ${a}`);
  }
});
sina('tek sürüm SES_SECIM\'e uygulanır (yalnız o kayıt yüklenir ve çalar)', () => {
  assert.match(src, /for \(const ad in TEK_SURUM\) SES_SECIM\[ad\] = \[TEK_SURUM\[ad\]\];/);
  assert.ok(src.indexOf('for (const ad in TEK_SURUM)') < src.indexOf('function dosyaYukle'));
});

console.log(sonuc.join('\n'));
if (sonuc.some((s) => s.startsWith('✗'))) process.exit(1);
