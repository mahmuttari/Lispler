// B3D2 (10 Aralık 2026): kullanıcı: 'Büyük Bosları da 3d ye çevirelim tamamını' → 52 boss'un (klasik + 51 ülke) hepsi 3B.
// Her ülkenin (www/ulkeler.js) BOSS3D kaydı ve boss3d-<kod>.webp sayfası olmalı; yüz bulunmuş olmalı (IT maskeli: varsayılan konum kabul).
// Tarayıcı GEREKMEZ. Çalıştırma: node test/b3d2.test.mjs
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
let basarisiz = 0, gecen = 0;
const sonuc = (ad, ok, ek) => {
  if (ok) { gecen++; console.log('OK   ' + ad); }
  else { basarisiz++; console.log('FAIL ' + ad + (ek ? ' — ' + ek : '')); }
};

// a) ülke kodları
const ulkeKaynak = fs.readFileSync(path.join(KOK, 'www', 'ulkeler.js'), 'utf8');
const ulkeler = [...ulkeKaynak.matchAll(/\bU\("([A-Z]{2})"/g)].map((m) => m[1]);
sonuc('a) ulkeler.js 51 ülke', ulkeler.length === 51 && new Set(ulkeler).size === 51, `bulunan=${ulkeler.length}`);

// b) veri dosyası
const pencere = {};
vm.runInNewContext(fs.readFileSync(path.join(KOK, 'www', 'boss-3d-veri.js'), 'utf8'), { window: pencere });
const B = pencere.BOSS3D || {};
const beklenen = ['klasik', ...ulkeler];
const eksik = beklenen.filter((k) => !B[k]);
sonuc('b) 52 boss kaydı (klasik + 51 ülke)', eksik.length === 0 && Object.keys(B).length === 52,
  `eksik=${eksik.join(',')} toplam=${Object.keys(B).length}`);

// c) sayfalar diskte, makul boyutta
const sayfaEksik = [], sayfaKucuk = [];
for (const k of beklenen) {
  const p = path.join(KOK, 'www', 'gorsel', `boss3d-${k}.webp`);
  if (!fs.existsSync(p)) { sayfaEksik.push(k); continue; }
  const n = fs.statSync(p).size;
  if (n < 50_000 || n > 600_000) sayfaKucuk.push(`${k}:${n}`);
}
sonuc('c) 52 webp sayfası var', sayfaEksik.length === 0, `eksik=${sayfaEksik.join(',')}`);
sonuc('c) sayfa boyutu 50–600 KB', sayfaKucuk.length === 0, sayfaKucuk.join(' '));

// d) yüz verisi: bulundu (IT maskeli, varsayılan kabul); gözler yatay ve ayrık
const yuzSorun = [];
for (const k of beklenen) {
  const y = B[k] && B[k].yuz;
  if (!y || !Array.isArray(y.gozSol) || !Array.isArray(y.gozSag)) { yuzSorun.push(`${k}:yok`); continue; }
  if (!y.bulundu && k !== 'IT') yuzSorun.push(`${k}:bulunamadı`);
  const ara = y.gozSag[0] - y.gozSol[0];
  if (!(ara > 40 && ara < 140)) yuzSorun.push(`${k}:aralık=${ara.toFixed(1)}`);
  if (Math.abs(y.gozSag[1] - y.gozSol[1]) > 3) yuzSorun.push(`${k}:eğik`);
}
sonuc('d) yüz verisi (göz konumu, bulundu)', yuzSorun.length === 0, yuzSorun.join(' '));

// e) 5 ifade satırı ve 8 yön her kayıtta
const satirSorun = beklenen.filter((k) => B[k] && (B[k].yon !== 8 ||
  JSON.stringify(B[k].satir) !== JSON.stringify(['bekle', 'kovala', 'kirp', 'aci', 'ofke'])));
sonuc('e) 8 yön × 5 ifade', satirSorun.length === 0, satirSorun.join(','));

// f) geniş şapkalılar 25°, öteki hepsi 55° (KMR3: oyun kamerasıyla aynı; şapkalılarda 55° yüzü örter)
const GENIS_SAPKA = new Set(['BR', 'CO', 'KR', 'MX', 'PH', 'US', 'VN']);
const aciSorun = beklenen.filter((k) => B[k] && Math.abs(B[k].yukselim - (GENIS_SAPKA.has(k) ? 25 : 55)) > 0.01);
sonuc('f) yükselim (geniş şapka 25°, öteki 55°)', aciSorun.length === 0, aciSorun.map((k) => `${k}:${B[k].yukselim}`).join(' '));

console.log(`b3d2: ${gecen}/${gecen + basarisiz}`);
if (basarisiz) process.exit(1);
