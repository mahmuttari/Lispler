// HRT1 — Dostluk Haritası veri üreticisi: 50 kaotik yırtık parça (Voronoi + yırtık ortak kenar) ve "kaotik" tamamlanma sırası.
// Kullanım: node araclar/harita_uret.mjs            → www/harita-veri.js (elle düzenlenmez; sınama dosyayı bununla bayt bayt karşılaştırır)
//           node araclar/harita_uret.mjs --olcum     → dosya yazmadan ölçüler (JSON);  --tohum <n>, --cikti <yol>
// Kural: üretim yolunda yalnız + − × ÷, karekök, imul, floor/round/min/max/abs (trigonometri yok → her motorda aynı bayt).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const W = 1024, H = 683, N = 50;
const BAS = [218, 262];   // rota başlangıcı (Türkiye) — hikaye-harita.webp üzerinde
const FENER = [843, 560]; // deniz feneri
const OLCEK = 2;          // veri 0,5 px duyarlıkla tam sayı saklanır

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const karma = (a, b, c) => { let h = 2166136261 >>> 0; for (const v of [a, b, c]) { h ^= v >>> 0; h = Math.imul(h, 16777619) >>> 0; h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995) >>> 0; } return (h ^ (h >>> 15)) >>> 0; };
const uz = (ax, ay, bx, by) => Math.sqrt((ax - bx) * (ax - bx) + (ay - by) * (ay - by));

// 1) Noktalar: en iyi aday (Mitchell) örneklemesi; ilk iki nokta sabit (başlangıç ve fener)
function noktalar(tohum) {
  const rng = mulberry32(tohum), P = [BAS.slice(), FENER.slice()];
  const PAY = 34; // kenardan en az bu kadar içeride
  while (P.length < N) {
    let en = null, enD = -1;
    for (let k = 0; k < 24; k++) {
      const x = PAY + rng() * (W - 2 * PAY), y = PAY + rng() * (H - 2 * PAY);
      let d = 1e9;
      for (const q of P) d = Math.min(d, uz(x, y, q[0], q[1]));
      if (d > enD) { enD = d; en = [x, y]; }
    }
    P.push(en);
  }
  return P;
}

// 2) Voronoi: her hücre = dikdörtgen ∩ 49 yarı düzlem. Her kenar hangi komşudan geldiğini taşır (−1…−4 = çerçeve).
function hucre(P, i) {
  let poli = [[0, 0, -1], [W, 0, -2], [W, H, -3], [0, H, -4]]; // [x, y, bu köşeden çıkan kenarın komşusu]
  for (let j = 0; j < P.length; j++) {
    if (j === i) continue;
    const mx = (P[i][0] + P[j][0]) / 2, my = (P[i][1] + P[j][1]) / 2, nx = P[j][0] - P[i][0], ny = P[j][1] - P[i][1];
    const ic = (p) => (p[0] - mx) * nx + (p[1] - my) * ny; // ≤ 0 → i tarafı
    const yeni = [];
    for (let k = 0; k < poli.length; k++) {
      const a = poli[k], b = poli[(k + 1) % poli.length], da = ic(a), db = ic(b);
      if (da <= 0) yeni.push(a);
      if ((da < 0 && db > 0) || (da > 0 && db < 0)) {
        const t = da / (da - db), x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t;
        yeni.push([x, y, da < 0 ? j : a[2]]); // içeriden çıkarken yeni kenar j'nin kenarıdır
      }
    }
    poli = yeni;
    if (!poli.length) break;
  }
  return poli;
}

// 3) Yırtık kenar: ortak kenar bir kez üretilir (küçük kimlik → büyük kimlik yönünde), iki komşu aynı noktaları kullanır
function deger(tohum, e, k) { return karma(tohum, e, k) / 4294967296 * 2 - 1; }
function yumusak(tohum, e, u) { const i = Math.floor(u), f = u - i, s = f * f * (3 - 2 * f); return deger(tohum, e, i) * (1 - s) + deger(tohum, e, i + 1) * s; }
function yirtik(tohum, a, b, kimlik) {
  const L = uz(a[0], a[1], b[0], b[1]);
  const n = Math.max(1, Math.floor(L / 9));
  const tx = (b[0] - a[0]) / (L || 1), ty = (b[1] - a[1]) / (L || 1), nx = -ty, ny = tx;
  const gen = Math.min(6.5, L * 0.13);
  const pts = [];
  for (let k = 0; k <= n; k++) {
    const t = k / n, d = t * L;
    const uc = Math.min(1, Math.min(d, L - d) / 16); // uçlarda sıfıra iner (köşeler oynamaz)
    const sap = (yumusak(tohum, kimlik, d / 38) * 0.72 + yumusak(tohum, kimlik + 7919, d / 9) * 0.28) * gen * uc;
    pts.push([a[0] + tx * d + nx * sap, a[1] + ty * d + ny * sap]);
  }
  return pts;
}

function uret(tohum) {
  const P = noktalar(tohum);
  const hucreler = P.map((_, i) => hucre(P, i));
  // Köşe birleştirme: aynı köşe komşu hücrelerde ayrı hesaplanır; 0,5 px ızgaraya yuvarlanınca aynı olur
  const yuv = (v) => Math.round(v * OLCEK);
  const kenarlar = new Map(); // "i|j" → nokta dizisi (i<j yönünde)
  const parcalar = hucreler.map((poli, i) => {
    const cevre = [], komsu = [];
    for (let k = 0; k < poli.length; k++) {
      const a = poli[k], b = poli[(k + 1) % poli.length], j = a[2];
      const A = [yuv(a[0]) / OLCEK, yuv(a[1]) / OLCEK], B = [yuv(b[0]) / OLCEK, yuv(b[1]) / OLCEK];
      if (A[0] === B[0] && A[1] === B[1]) continue;
      let pts;
      if (j < 0) pts = [A, B];
      else {
        komsu.push(j);
        const anahtar = i < j ? `${i}|${j}` : `${j}|${i}`;
        if (!kenarlar.has(anahtar)) kenarlar.set(anahtar, i < j ? yirtik(tohum, A, B, i * 64 + j) : yirtik(tohum, B, A, j * 64 + i));
        pts = kenarlar.get(anahtar);
        if (!(i < j)) pts = pts.slice().reverse();
      }
      for (let q = 0; q < pts.length - 1; q++) cevre.push([yuv(pts[q][0]), yuv(pts[q][1])]);
    }
    return { cevre, komsu };
  });
  return { P, parcalar, kenarSayisi: kenarlar.size };
}

const alan = (c) => { let s = 0; for (let k = 0; k < c.length; k++) { const a = c[k], b = c[(k + 1) % c.length]; s += a[0] * b[1] - b[0] * a[1]; } return Math.abs(s) / 2 / (OLCEK * OLCEK); };
function icinde(c, x, y) { // çift-tek kuralı
  let ic = false;
  for (let k = 0, j = c.length - 1; k < c.length; j = k++) {
    const xi = c[k][0] / OLCEK, yi = c[k][1] / OLCEK, xj = c[j][0] / OLCEK, yj = c[j][1] / OLCEK;
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) ic = !ic;
  }
  return ic;
}
// En küçük genişlik ölçüsü: noktadan çevreye en kısa uzaklık (iç yarıçap yaklaşık)
function icYaricap(c, p) { let d = 1e9; for (let k = 0; k < c.length; k++) { const a = c[k], b = c[(k + 1) % c.length]; const ax = a[0] / OLCEK, ay = a[1] / OLCEK, bx = b[0] / OLCEK, by = b[1] / OLCEK; const L2 = (bx - ax) ** 2 + (by - ay) ** 2; let t = L2 ? ((p[0] - ax) * (bx - ax) + (p[1] - ay) * (by - ay)) / L2 : 0; t = Math.max(0, Math.min(1, t)); d = Math.min(d, uz(p[0], p[1], ax + (bx - ax) * t, ay + (by - ay) * t)); } return d; }

// 4) Sıra: 1. parça başlangıç (0), 50. parça fener (1); aradaki 48 parça tohumlu karışık, art arda gelenler komşu olmasın
function sira(tohum, parcalar) {
  const rng = mulberry32(tohum ^ 0x51ed270b);
  const orta = []; for (let i = 2; i < N; i++) orta.push(i);
  for (let i = orta.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [orta[i], orta[j]] = [orta[j], orta[i]]; }
  const dizi = [0, ...orta, 1];
  const kom = (a, b) => parcalar[a].komsu.includes(b);
  for (let tur = 0; tur < 20; tur++) {
    let degisti = false;
    for (let i = 1; i < N - 1; i++) {
      if (!kom(dizi[i - 1], dizi[i]) && !kom(dizi[i], dizi[i + 1])) continue;
      for (let j = 1; j < N - 1; j++) {
        if (j === i) continue;
        const d = dizi.slice(); [d[i], d[j]] = [d[j], d[i]];
        const iyi = (k) => k < 1 || k > N - 1 || !kom(d[k - 1], d[k]);
        if (iyi(i) && iyi(i + 1) && iyi(j) && iyi(j + 1)) { dizi[i] = d[i]; dizi[j] = d[j]; degisti = true; break; }
      }
    }
    if (!degisti) break;
  }
  let komsuCift = 0; for (let i = 1; i < N; i++) if (kom(dizi[i - 1], dizi[i])) komsuCift++;
  return { dizi, komsuCift };
}

// 5) Ölçümler prototipteki ayrıntılı ölçümle aynı hesapları kullanır.
function olc(tohum, { P, parcalar, kenarSayisi }, s) {
  const alanlar = parcalar.map((p) => alan(p.cevre)), ort = W * H / N;
  const top = alanlar.reduce((a, b) => a + b, 0);
  const yaricap = parcalar.map((p, i) => icYaricap(p.cevre, P[i]));
  const nokta = parcalar.reduce((a, p) => a + p.cevre.length, 0);
  // Fener (yarıçap 46) ve başlangıç (yarıçap 20) kendi parçasının içinde mi
  const fenerIc = icYaricap(parcalar[1].cevre, FENER), basIc = icYaricap(parcalar[0].cevre, BAS);
  const r = { tohum, enKucuk: Math.min(...alanlar) / ort, enBuyuk: Math.max(...alanlar) / ort, alanFark: Math.abs(top - W * H), enDar: Math.min(...yaricap), fenerIc, basIc, nokta, kenarSayisi, komsuCift: s.komsuCift };
  // Tarama: 512 × 342 örnek noktada her nokta tam 1 parçada mı
  let sifir = 0, cok = 0, n = 0;
  for (let y = 1; y < H; y += 2) for (let x = 1; x < W; x += 2) { let c = 0; for (const p of parcalar) if (icinde(p.cevre, x + 0.25, y + 0.25)) c++; n++; if (c === 0) sifir++; else if (c > 1) cok++; }
  r.tarama = { n, sifir, cok };
  return r;
}

// 6) Üretilen geometriyi dosya biçimine dönüştür ve özetini hesapla.
export function haritaUret(tohum = 4) {
  const u = uret(tohum);
  const { P, parcalar } = u;
  const s = sira(tohum, parcalar);
  const veri = {
    tohum,
    en: W * OLCEK,
    boy: H * OLCEK,
    parca: parcalar.map((p) => p.cevre.flat()),
    nokta: P.map((p) => [Math.round(p[0] * OLCEK), Math.round(p[1] * OLCEK)]),
    kutu: parcalar.map((p) => {
      const xs = p.cevre.map((q) => q[0]), ys = p.cevre.map((q) => q[1]);
      return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
    }),
    komsu: parcalar.map((p) => [...new Set(p.komsu)].sort((a, b) => a - b)),
    sira: s.dizi,
    bas: BAS.map((v) => v * OLCEK),
    fener: FENER.map((v) => v * OLCEK),
  };
  const ham = JSON.stringify(veri);
  let h = 2166136261;
  for (let i = 0; i < ham.length; i++) {
    h ^= ham.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  veri.ozet = h.toString(16).padStart(8, "0");
  const metin = `// ÜRETİLEN DOSYA — elle düzenleme. Üretici: araclar/harita_uret.mjs (tohum ${tohum}). Dostluk Haritası: 50 yırtık parça (HRT1).
// Koordinatlar 2048 × 1366 uzayında tam sayıdır (hikaye-harita.webp 1024 × 683'ün 2 katı).
const HARITA_VERI = ${JSON.stringify(veri)};
`;
  const olcum = olc(tohum, u, s);
  return { veri, metin, olcum };
}

// Komut satırı yalnızca dosya doğrudan çalıştırıldığında devreye girer.
const dosya = fileURLToPath(import.meta.url);
if (process.argv[1] && path.resolve(process.argv[1]) === dosya) {
  let tohum = 4;
  let cikti = path.resolve(path.dirname(dosya), '../www/harita-veri.js');
  let yalnizOlcum = false;
  const args = process.argv.slice(2);
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--cikti') cikti = args[++i];
    else if (args[i] === '--tohum') tohum = Number(args[++i]);
    else if (args[i] === '--olcum') yalnizOlcum = true;
    else throw new Error(`Bilinmeyen seçenek: ${args[i]}`);
  }
  const { veri, metin, olcum } = haritaUret(tohum);
  if (yalnizOlcum) console.log(JSON.stringify(olcum));
  else {
    fs.writeFileSync(cikti, metin, 'utf8');
    console.log(`${path.basename(cikti)} yazıldı: ${Buffer.byteLength(metin)} bayt, ozet ${veri.ozet}`);
  }
}
