// HIZ1 (29 Aralık 2026): yavaşlatılmış hızlar tek yerden (cekirdek/sabitler.js HIZ_BIRIM) gelir; oyun ile sunucu aynı değeri kullanır;
// eski sürüm (sabit sürümü 1) kendi odasında eski hızla oynar, iki sürüm aynı odada buluşmaz.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const SBT = require('../www/cekirdek/sabitler.js'), D = require('../www/cekirdek/dunya.js'), H = require('../www/cekirdek/hayalet.js');
const oku = (f) => fs.readFileSync(path.join(KOK, f), 'utf8');
const OYUN = oku('www/game.js'), ODA = oku('sunucu/oda.js');
let kaldi = 0, n = 0;
const sina = (ad, fn) => { n++; try { fn(); console.log('✓ ' + ad); } catch (e) { kaldi++; console.log('✗ ' + ad + ': ' + e.message.split('\n')[0]); } };
const yakin = (a, b, pay = 1e-9) => assert.ok(Math.abs(a - b) <= pay, `${a} ≠ ${b}`);

sina('dört avcı hız sınıfı 650/720/770/820 birim; normal 106 px/sn', () => {
  const b = 106 / 720;
  yakin(SBT.avciHiz.yavas, 650 * b); yakin(SBT.avciHiz.normal, 106); yakin(SBT.avciHiz.hizli, 770 * b); yakin(SBT.avciHiz.cokHizli, 820 * b);
  yakin(SBT.hizOran, 106 / 192);
});
sina('12 avcının tamamı sınıftan okur, elle yazılmış baseSpeed yok', () => {
  assert.equal((OYUN.match(/baseSpeed: SBT\.avciHiz\.(yavas|normal|hizli|cokHizli) \/ 60,/g) || []).length, 12);
  assert.ok(!/baseSpeed: \d/.test(OYUN));
});
sina('hızlanmalar: yükseltme en çok %20, Kinkin gücü %25, toplam en çok 1,4 kat', () => {
  assert.ok(/gucHiz: 1\.25,/.test(OYUN)); assert.ok(/hizYuzde: \[0, [\d., ]+ 20\],/.test(OYUN)); assert.ok(/hizTavan: 1\.4,/.test(OYUN));
});
sina('sunucu sabitleri sürüm 2: hayalet, boss, minyon, süzülme aynı oranla; mermi hızı değişmedi', () => {
  const e = D.varsayilanSabitler(1), y = D.varsayilanSabitler();
  assert.equal(D.SABITLER_SURUMU, 2); assert.equal(y.surum, 2); assert.equal(e.surum, 1);
  assert.equal(e.oyuncuHiz, 192); assert.equal(e.hayaletHizTavan, 130); assert.equal(e.bossHizTavan, 150); assert.equal(e.buyuHiz, 150);
  for (const k of ['oyuncuHiz', 'hayaletHizTaban', 'hayaletHizBolum', 'hayaletHizTavan', 'hayaletHizRastgele', 'bossHizTavan', 'minyonHizTavan', 'yolErkenHiz1', 'buyuHiz']) yakin(y[k] / e[k], SBT.hizOran);
  assert.equal(y.mermiHiz, e.mermiHiz); assert.equal(y.mermiHiz, 480); yakin(H.SABIT.SUZUL_HIZ, 70 * SBT.hizOran);
  yakin(y.buyuHiz * y.buyuOmur, e.buyuHiz * e.buyuOmur, 1e-6);
});
sina('hayalet hiçbir bölümde en yavaş avcıyı geçmez', () => {
  const y = D.varsayilanSabitler();
  assert.ok(y.hayaletHizTavan + y.hayaletHizRastgele < SBT.avciHiz.yavas); assert.ok(y.bossHizTavan < SBT.avciHiz.yavas); assert.ok(y.minyonHizTavan < SBT.avciHiz.yavas); assert.ok(y.buyuHiz < SBT.avciHiz.yavas);
});
sina('boss uyarısı: en yavaş avcının kaçış payı eskisinden az değil (bölüm 1-40)', () => {
  const e = D.varsayilanSabitler(1), y = D.varsayilanSabitler();
  // yer vuruşu (tür 1): uyarı süresinde gidilebilen yol
  for (const b of [1, 5, 10, 20, 40]) {
    const te = D.bsUyariSure({ ...e, bolum: b }, 1), ty = D.bsUyariSure({ ...y, bolum: b }, 1);
    assert.ok(ty > te, `bölüm ${b}: ${te} → ${ty}`);
  }
});
sina('surumAyarla: 1 bütün eski değerleri, 2 yenileri kurar; tanınmayan sürüm dokunmaz', () => {
  const d = D.olustur({ tohum: 1, engeller: [] });
  assert.equal(D.surumAyarla(d, 1), true);
  const e = D.varsayilanSabitler(1), y = D.varsayilanSabitler();
  for (const k of Object.keys(e)) if (typeof e[k] !== 'object') assert.equal(d.s[k], e[k], k);
  assert.equal(d.s.bsUyariEk, null);
  assert.equal(D.surumAyarla(d, 2), true);
  for (const k of Object.keys(y)) if (typeof y[k] !== 'object') assert.equal(d.s[k], y[k], k);
  assert.deepEqual(d.s.bsUyariEk, SBT.bossUyariEk);
  assert.equal(D.surumAyarla(d, 3), false); assert.equal(d.s.surum, 2);
});
sina('sürüm 1 dünyada avcı 192, sürüm 2 dünyada 106 px/sn yürür', () => {
  for (const [s, v] of [[1, 192], [2, 106]]) {
    const d = D.olustur({ tohum: 3, engeller: [], sabitler: { dunyaW: 8000, hayaletEnFazlaBaz: 0, hayaletEnFazlaBolum: 0, hayaletEnFazlaTavan: 0 } });
    D.surumAyarla(d, s);
    const id = D.oyuncuEkle(d), p = D.oyuncuBul(d, id), x0 = p.x;
    for (let i = 0; i < 30; i++) D.adim(d, { [id]: { hx: 127, hy: 0, aci: 0, dugme: 0 } }, 1 / 30);
    yakin(p.x - x0, v, 1e-6); assert.equal(d.s.dunyaW, 8000);
  }
});
sina('oda sürümü yükseldi: oda 5, tur odası 7', () => { assert.ok(/const ODA_SURUM = 5;/.test(OYUN)); assert.ok(/const TUR_ODA_SURUM = 7;/.test(OYUN)); });
sina('oda.js ilk katılanın sürümünü alır', () => { assert.ok(/surumAyarla/.test(ODA)); });
sina('eski uygulama kendi odasında eski hızla; yeni istemci o odaya, eski istemci yeni odaya giremez', () => {
  const { Oda } = require('../sunucu/oda.js'), P = require('../www/cekirdek/protokol.js');
  for (const [ilk, ikinci, v] of [[1, 2, 192], [2, 1, 106]]) {
    const oda = new Oda({ kimlik: 'hiz1', simdi: () => 1000, zamanlayici: { kur: () => 1, kaldir: () => {} }, tohum: 7, gonder: () => {}, kapaninca: () => {} });
    const gir = (surum) => { let red = null; const id = oda.katil({}, P.katilOku(P.katilYaz({ sabitSurum: surum, karakter: 0, kip: P.KIP.HAREKET, etiket: 5 })), (k) => { red = k; }); return { id, red }; };
    const a = gir(ilk); assert.ok(a.id !== null && a.red === null, `sürüm ${ilk} giremedi`);
    assert.equal(oda.dunya.s.oyuncuHiz, v);
    const b = gir(ikinci); assert.equal(b.id, null); assert.equal(b.red, P.RED.SURUM);
    const c = gir(ilk); assert.ok(c.id !== null, 'aynı sürüm giremedi');
    if (oda.kapat) oda.kapat();
  }
});
sina('CHARACTERS dışındaki hayalet hızları da orana bağlı (elit, gizli, mağara, birlik, araç)', () => {
  for (const f of ['elit-hayalet', 'gizli-hayalet', 'magara', 'birlik', 'arac']) assert.ok(/hizOran|HIZ_ORAN/.test(oku(`www/${f}.js`)), f);
});
console.log(`HIZ1: ${n - kaldi}/${n} geçti`); process.exit(kaldi ? 1 : 0);
