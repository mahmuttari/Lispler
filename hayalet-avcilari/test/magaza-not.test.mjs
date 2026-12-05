// MGZ1: mağaza metinleri Play sınırları içinde. Play koşusu 47462929348 (5 Aralık 2026) es-419 sürüm notu 503/500 diye durmuştu:
// Python'un kod noktası sayısı 495 diyordu, Play betiği (android/play.mjs) JavaScript uzunluğuyla (UTF-16; emoji 2) sayar.
// Burada Play betiğinin kendi işlevleri kullanılır; yükleme koşusundan önce yakalanır. Çalıştırma: node test/magaza-not.test.mjs
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

process.env.PLAY_UYGULAMA = 'hayalet';
const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const MAGAZA = path.join(KOK, 'magaza');
const { surumNotlari, dilDosyalari, magazaMetinleri } = await import(pathToFileURL(path.join(KOK, '..', 'android', 'play.mjs')).href);

const sonuclar = [];
const sina = (ad, fn) => { try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); } };
const diller = dilDosyalari(MAGAZA);
let notlar = [];
sina(`sürüm notları ≤ 500 (Play sayımı; tr + ${Object.keys(diller).length} dil)`, () => {
  notlar = surumNotlari(fs.readFileSync(path.join(MAGAZA, 'surum-notu.txt'), 'utf8'), diller);
  assert.ok(notlar.length >= 2);
});
sina('her dilin sürüm notu boş değil ve ilk satırı Türkçe notla aynı simgeyle başlar', () => {
  const ilk = (t) => [...t.trim().split('\n')[0]][0];
  const tr = notlar.find((n) => n.language === 'tr-TR');
  for (const n of notlar) { assert.ok(n.text.length > 20, n.language); assert.equal(ilk(n.text), ilk(tr.text), n.language); }
});
sina('mağaza metinleri Play sınırlarında (başlık, kısa ve uzun açıklama)', () => {
  const m = magazaMetinleri(fs.readFileSync(path.join(MAGAZA, 'aciklamalar.md'), 'utf8'), diller); // sınır aşımında hata atar
  assert.equal(Object.keys(m.listings).length, 1 + Object.keys(diller).length);
});
for (const s of sonuclar) console.log(s);
const k = sonuclar.filter((s) => s.startsWith('✗')).length;
console.log(k ? `KALDI: ${k}` : `TAMAM: ${sonuclar.length} sınama`);
if (k) process.exitCode = 1;
