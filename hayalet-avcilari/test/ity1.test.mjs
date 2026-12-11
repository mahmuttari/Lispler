// ITY1 (11 Aralık 2026): İtalya (IT) boss'u da 3B yüzlü. Maskeli yüzde göz kendiliğinden bulunamadığı için fırınlayıcıya
// elle göz konumu eklendi (--goz x1,y1,x2,y2; IT için kayıtlı ELLE_GOZ tablosu). Kullanıcı: "3B'ye çevir".
//   a) fırınlayıcı: --goz seçeneği, doğrulaması, ELLE_GOZ.IT ve elle konumda bulundu = true (göz bileşeni örtülmez)
//   b) www/gorsel/boss3d-IT.webp 2048×1280 (8 yön × 5 ifade, hücre 256), boyutu makul
//   c) IT çapa/boy/en verisi değişmedi (oyundaki yerleşim aynı)
// Çalıştırma: node test/ity1.test.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
let gecen = 0, basarisiz = 0;
function sonuc(ad, ok, ayrinti = '') {
  if (ok) { gecen++; console.log('✓ ' + ad); } else { basarisiz++; console.log('✗ ' + ad + (ayrinti ? ': ' + ayrinti : '')); }
}

// a) fırınlayıcı
const firin = fs.readFileSync(path.join(KOK, 'araclar', 'boss_kare.mjs'), 'utf8');
sonuc('a) --goz seçeneği okunur', firin.includes("a === '--goz'") && /goz: null/.test(firin));
sonuc('a) --goz dört sayı olarak doğrulanır', firin.includes('secenek.goz.length === 4 && secenek.goz.every('));
const m = firin.match(/const ELLE_GOZ = \{ IT: \[(\d+), (\d+), (\d+), (\d+)\] \};/);
sonuc('a) ELLE_GOZ.IT kayıtlı', !!m);
if (m) {
  const [x1, y1, x2, y2] = m.slice(1).map(Number);
  sonuc('a) IT gözleri yatay, ayrık ve yüz ortasına simetrik', y1 === y2 && x2 - x1 > 40 && x2 - x1 < 120 && Math.abs((x1 + x2) / 2 - 244) < 12, `${x1},${y1},${x2},${y2}`);
}
sonuc('a) kayıtlı konum yalnız --goz verilmediyse kullanılır', firin.includes('if (!secenek.goz && ELLE_GOZ[secenek.kod])'));
sonuc('a) elle konumda yüz bulundu sayılır (3B takım kurulur)', /if \(ayar\.goz && ayar\.goz\.length === 4\) \{[\s\S]{0,200}bulundu = true;/.test(firin));
sonuc('a) goz sayfaya iletilir', /yuz3b: secenek\.yuz3b, goz: secenek\.goz \}/.test(firin));

// b) sayfa
const webp = fs.readFileSync(path.join(KOK, 'www', 'gorsel', 'boss3d-IT.webp'));
const riff = webp.toString('ascii', 0, 4) === 'RIFF' && webp.toString('ascii', 8, 12) === 'WEBP';
let w = 0, h = 0;
if (riff && webp.toString('ascii', 12, 16) === 'VP8X') {
  w = 1 + webp.readUIntLE(24, 3);
  h = 1 + webp.readUIntLE(27, 3);
} else if (riff && webp.toString('ascii', 12, 16) === 'VP8L') {
  const b = webp.readUInt32LE(21);
  w = (b & 0x3fff) + 1; h = ((b >> 14) & 0x3fff) + 1;
}
sonuc('b) boss3d-IT.webp 2048×1280', w === 2048 && h === 1280, `${w}×${h}`);
sonuc('b) boyut 150–450 KB', webp.length > 150e3 && webp.length < 450e3, String(webp.length));

// c) veri
const veri = JSON.parse(fs.readFileSync(path.join(KOK, 'araclar', 'boss3d-veri.json'), 'utf8')).IT;
sonuc('c) IT çapa/boy/en aynı', veri && veri.capaX === 128 && veri.capaY === 179.1 && veri.boy === 189.8 && veri.en === 133.6 /* KMR3 (11 Ara): 55° bakışla yeniden fırınlandı; 47,3°'de 187.3/195.9/131.3 idi */ && veri.hucre === 256,
  JSON.stringify(veri && { capaX: veri.capaX, capaY: veri.capaY, boy: veri.boy, en: veri.en }));
sonuc('c) beş ifade satırı', veri && Array.isArray(veri.satir) && veri.satir.join(',') === 'bekle,kovala,kirp,aci,ofke');

console.log(`ity1: ${gecen}/${gecen + basarisiz}`);
if (basarisiz) process.exit(1);
