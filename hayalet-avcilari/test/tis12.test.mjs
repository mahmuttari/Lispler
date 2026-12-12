// TIS12: tam işlev sınamasının iki yanılgısı (6 Ara 2026 17:05 raporu)
//  - #8 Çeviri tamlığı: çalışma anında emoji + anahtar biçiminde yazılan başlıklar ("🧑‍🤝‍🧑 Yol arkadaşları") çevrilmemiş sayılıyordu
//  - #40/#41 Dünya Turu: ▶ Başla kare kare yüklüyor (TAK4); #40 beklemeden denetliyor, süren yükleme #41'in sahnesini eziyordu
// Çalıştırma: node hayalet-avcilari/test/tis12.test.mjs   (gerçek tarayıcı sınaması: FILTRE="Dünya Turu|Çeviri" node test/tam-sinama.test.mjs)
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const kaynak = fs.readFileSync(path.join(KOK, 'araclar', 'deneme-sinama.js'), 'utf8');
const sonuc = [];
function sina(ad, fn) { try { fn(); sonuc.push('✓ ' + ad); } catch (e) { sonuc.push('✗ ' + ad + ': ' + e.message.split('\n')[0]); } }

sina('#40 Başla düğmesinden sonra yükleme bitene kadar beklenir', () => {
  const i = kaynak.indexOf('tikla(sec("#tur-basla"))');
  const j = kaynak.indexOf('"Başla turu başlatmadı"');
  assert.ok(i > 0 && j > i, 'madde bulunamadı');
  const ara = kaynak.slice(i, j);
  assert.match(ara, /await kosul\(\(\) => [^;]*!game\._yukle/, 'kosul ile _yukle beklenmiyor');
  assert.match(kaynak.slice(j - 120, j), /!game\._yukle/, 'denetim yükleme bitişini içermiyor');
});

sina('#8 emoji önekli metin anahtarı bulunur', () => {
  assert.ok(kaynak.includes('const oz = m.replace(/^[^' + String.fromCharCode(92) + 'p{L}]+/u, "");'), 'önek atma satırı yok');
  const oz = (m) => m.replace(/^[^\p{L}]+/u, '');
  const en = { 'Yol arkadaşları': 'Travel companions', 'Hatıralar': 'Keepsakes' };
  for (const m of ['🧑‍🤝‍🧑 Yol arkadaşları', '🎁 Hatıralar']) assert.ok(Object.hasOwn(en, oz(m)), m);
  assert.equal(oz('Çeviri'), 'Çeviri', 'Türkçe harfle başlayan metin kesilmemeli');
  assert.ok(!Object.hasOwn(en, oz('🎁 Bilinmeyen başlık')), 'anahtarı olmayan metin geçmemeli');
});

sina('başlıklar sözlükte (hikaye.js t() ile yazıyor)', () => {
  const h = fs.readFileSync(path.join(KOK, 'www', 'hikaye.js'), 'utf8');
  assert.match(h, /🧑‍🤝‍🧑 \$\{escapeHtml\(t\("Yol arkadaşları"\)\)\}/);
  assert.match(h, /🎁 \$\{escapeHtml\(t\("Hatıralar"\)\)\}/);
});

console.log(sonuc.join('\n'));
if (sonuc.some((s) => s.startsWith('✗'))) process.exit(1);
