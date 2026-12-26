// BMD1: boss 3B sayfa fırınlama araçlarının çıktısı. Tarayıcı GEREKMEZ.
// Çalıştırma: node test/bmd1.test.mjs
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
let basarisiz = 0;
const sonuc = (ad, ok, ek) => {
  if (ok) console.log('OK   ' + ad);
  else { console.log('FAIL ' + ad + (ek ? ' — ' + ek : '')); basarisiz++; }
};

// WebP başlığından boyut oku
function webpBoyut(buf) {
  if (buf.length < 30) return null;
  if (buf.toString('ascii', 0, 4) !== 'RIFF') return null;
  if (buf.toString('ascii', 8, 12) !== 'WEBP') return null;
  const tur = buf.toString('ascii', 12, 16);
  if (tur === 'VP8X') {
    // bayt 24-26: tuval genişliği 24 bit (little-endian) - 1
    const w = (buf[24] | (buf[25] << 8) | (buf[26] << 16)) + 1;
    const h = (buf[27] | (buf[28] << 8) | (buf[29] << 16)) + 1;
    return { w, h };
  }
  if (tur === 'VP8L') {
    // bayt 21-24: 14+14 bit paketli
    const b0 = buf[21], b1 = buf[22], b2 = buf[23], b3 = buf[24];
    const w = ((b1 & 0x3f) << 8 | b0) + 1;
    const h = ((b3 & 0x0f) << 10 | b2 << 2 | (b1 >> 6)) + 1;
    return { w, h };
  }
  if (tur === 'VP8 ') {
    // bayt 26-29: 14 bit genişlik, 14 bit yükseklik
    const w = (buf[26] | (buf[27] << 8)) & 0x3fff;
    const h = (buf[28] | (buf[29] << 8)) & 0x3fff;
    return { w, h };
  }
  return null;
}

// a) www/boss-3d-veri.js
const veriYol = path.join(KOK, 'www', 'boss-3d-veri.js');
let kayitlar = null;
try {
  const metin = fs.readFileSync(veriYol, 'utf-8');
  const ctx = { window: {} };
  vm.runInNewContext(metin, ctx);
  kayitlar = ctx.window.BOSS3D;
  sonuc('a) www/boss-3d-veri.js window.BOSS3D', !!kayitlar && typeof kayitlar === 'object');
  sonuc('a) en az bir kayıt (klasik)', !!kayitlar && !!kayitlar.klasik);
} catch (e) {
  sonuc('a) www/boss-3d-veri.js okunamadı', false, e.message);
}

// b) Her kayıt için alan doğrulaması
if (kayitlar) {
  for (const [kod, k] of Object.entries(kayitlar)) {
    const okHucre = Number.isInteger(k.hucre) && k.hucre >= 128;
    const okYon = k.yon === 8;
    // B3Y1: 5 yüz ifadesi satırı (2B BYZ1 ile aynı adlar)
    const okSatir = JSON.stringify(k.satir) === JSON.stringify(['bekle', 'kovala', 'kirp', 'aci', 'ofke']);
    const okCapaX = k.capaX > 0 && k.capaX <= k.hucre;
    const okCapaY = k.capaY > 0 && k.capaY <= k.hucre;
    const okBoy = k.boy > 0 && k.boy <= k.hucre;
    const okEn = k.en > 0 && k.en <= k.hucre;
    // B3D2: geniş kenarlı şapkası 47,3°'de yüzü örten boss'lar 25°'de fırınlandı (oyun yukselim'i kullanmaz)
    const GENIS_SAPKA = new Set(['BR', 'CO', 'KR', 'MX', 'PH', 'US', 'VN']);
    const okYuk = Math.abs(k.yukselim - 55) < 0.01 /* KMR3 */ || (GENIS_SAPKA.has(kod) && Math.abs(k.yukselim - 25) < 0.01);
    sonuc(`b) ${kod} hucre/yon/satir`, okHucre && okYon && okSatir,
      `hucre=${k.hucre} yon=${k.yon} satir=${JSON.stringify(k.satir)}`);
    sonuc(`b) ${kod} capa/boy/en/yukselim`, okCapaX && okCapaY && okBoy && okEn && okYuk,
      `capaX=${k.capaX} capaY=${k.capaY} boy=${k.boy} en=${k.en} yukselim=${k.yukselim}`);
  }
}

// c) Her kayıt için webp
if (kayitlar) {
  for (const [kod, k] of Object.entries(kayitlar)) {
    const yol = path.join(KOK, 'www', 'gorsel', `boss3d-${kod}.webp`);
    if (!fs.existsSync(yol)) { sonuc(`c) ${kod} webp var`, false, yol); continue; }
    const buf = fs.readFileSync(yol);
    const imza = buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP';
    const boyut = webpBoyut(buf);
    const satirSay = Array.isArray(k.satir) ? k.satir.length : 0;
    const okBoyut = boyut && boyut.w === 8 * k.hucre && boyut.h === satirSay * k.hucre;
    const kb = buf.length / 1024;
    const okKb = kb >= 20 && kb <= 600;
    sonuc(`c) ${kod} webp imza`, imza);
    sonuc(`c) ${kod} webp boyut ${8 * k.hucre}x${satirSay * k.hucre}`, !!okBoyut,
      boyut ? `${boyut.w}x${boyut.h}` : 'başlık okunamadı');
    sonuc(`c) ${kod} webp 20-600 KB`, okKb, `${kb.toFixed(1)} KB`);
  }
}

// d) boss3d-atis.webp
{
  const yol = path.join(KOK, 'www', 'gorsel', 'boss3d-atis.webp');
  if (!fs.existsSync(yol)) sonuc('d) boss3d-atis.webp var', false, yol);
  else {
    const buf = fs.readFileSync(yol);
    const boyut = webpBoyut(buf);
    const okBoyut = boyut && boyut.w === 2048 && boyut.h === 256;
    const kb = buf.length / 1024;
    const okKb = kb >= 4 && kb <= 300;
    sonuc('d) boss3d-atis.webp 2048x256', !!okBoyut, boyut ? `${boyut.w}x${boyut.h}` : 'başlık okunamadı');
    sonuc('d) boss3d-atis.webp 4-300 KB', okKb, `${kb.toFixed(1)} KB`);
  }
}

// e) Araç metinlerinde Math.random / Python random yok
{
  const dosyalar = [
    ['araclar/boss_kare.mjs', 'Math.random'],
    ['araclar/boss_kare_yaz.py', 'random'],
    ['araclar/boss_atis_kare.mjs', 'Math.random'],
  ];
  for (const [rel, aranan] of dosyalar) {
    const yol = path.join(KOK, rel);
    if (!fs.existsSync(yol)) { sonuc(`e) ${rel} var`, false); continue; }
    const metin = fs.readFileSync(yol, 'utf-8');
    let bulundu;
    if (rel.endsWith('.py')) {
      // 'import random' ya da 'random.' geçmemeli
      bulundu = /(^|\n)\s*import\s+random\b/.test(metin) || /\brandom\./.test(metin);
    } else {
      bulundu = metin.includes(aranan);
    }
    sonuc(`e) ${rel} '${aranan}' içermiyor`, !bulundu);
  }
}

// f) gorsel/hammeshy/boss-klasik.glb geçerli GLB, mesh var, skin yok
{
  const yol = path.join(KOK, 'gorsel', 'hammeshy', 'boss-klasik.glb');
  if (!fs.existsSync(yol)) sonuc('f) boss-klasik.glb var', false, yol);
  else {
    const buf = fs.readFileSync(yol);
    const okImza = buf.length >= 12 && buf.toString('ascii', 0, 4) === 'glTF';
    const surum = buf.length >= 8 ? buf.readUInt32LE(4) : 0;
    sonuc('f) GLB imza', okImza);
    sonuc('f) GLB sürüm 2', surum === 2, 'sürüm=' + surum);
    // JSON chunk: bayt 12-15 uzunluk, 16-19 tür 'JSON'
    let meshSayisi = 0, skinVar = false;
    try {
      const jsonUzunluk = buf.readUInt32LE(12);
      const jsonTur = buf.toString('ascii', 16, 20);
      if (jsonTur === 'JSON') {
        const json = JSON.parse(buf.toString('utf-8', 20, 20 + jsonUzunluk));
        meshSayisi = Array.isArray(json.meshes) ? json.meshes.length : 0;
        skinVar = Array.isArray(json.skins) && json.skins.length > 0;
      }
    } catch (e) {
      sonuc('f) GLB JSON okunamadı', false, e.message);
    }
    sonuc('f) en az 1 mesh', meshSayisi >= 1, 'mesh=' + meshSayisi);
    sonuc('f) skins YOK', !skinVar);
  }
}

if (basarisiz > 0) {
  console.log(`\n${basarisiz} sınama başarısız`);
  process.exitCode = 1;
} else {
  console.log('\nTüm sınamalar başarılı');
}
