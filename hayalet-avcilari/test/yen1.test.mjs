// Hayalet Avcıları — YEN1: 12 avcı × 3 kostüm (36) Meshy 7.5 ile yeniden üretildi.
// Tarayıcı gerekmez; yalnız fs + GLB çözümleme. Çalıştırma: node test/yen1.test.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const AVCILAR = ['kinkin', 'veryi', 'kornet', 'mark', 'kent', 'ponko', 'gul', 'rani', 'beti', 'fanatik', 'silsen', 'sercin'];
const KODLAR = [];
for (const a of AVCILAR) { KODLAR.push(a, a + '-2', a + '-3'); }
const PARCALAR = ['bas', 'govde', 'kalca', 'kolSol', 'kolSag', 'dirsekSol', 'dirsekSag', 'elSol', 'elSag', 'bacakSol', 'bacakSag', 'dizSol', 'dizSag', 'bilekSol', 'bilekSag'];
const AG_ADLARI = [];
for (const p of PARCALAR) { AG_ADLARI.push('m_' + p, 'kontur_' + p); }
const KOL_PARCALARI = ['kolSol', 'kolSag', 'dirsekSol', 'dirsekSag', 'elSol', 'elSag'];
const MIXAMO = ['mixamorig:LeftArm', 'mixamorig:LeftForeArm', 'mixamorig:RightArm', 'mixamorig:RightForeArm', 'mixamorig:LeftUpLeg', 'mixamorig:RightUpLeg', 'mixamorig:Head'];

const sonuclar = [];
function sina(ad, fn) { try { fn(); sonuclar.push('✓ ' + ad); } catch (e) { sonuclar.push('✗ ' + ad + ': ' + e.message.split('\n')[0]); } }

// ---- GLB çözümleyici ----
function glbCoz(buf) {
  if (buf.length < 12) throw new Error('GLB çok kısa');
  if (buf.readUInt32LE(0) !== 0x46546C67) throw new Error('glTF büyüsü yok');
  const surum = buf.readUInt32LE(4);
  if (surum !== 2) throw new Error('GLB sürüm 2 değil: ' + surum);
  const toplam = buf.readUInt32LE(8);
  if (toplam > buf.length) throw new Error('GLB uzunluğu dosyadan büyük');
  let off = 12, json = null, bin = null;
  while (off + 8 <= buf.length) {
    const uzun = buf.readUInt32LE(off);
    const tur = buf.readUInt32LE(off + 4);
    const veri = buf.subarray(off + 8, off + 8 + uzun);
    if (tur === 0x4E4F534A) json = JSON.parse(veri.toString('utf8'));
    else if (tur === 0x004E4942) bin = veri;
    off += 8 + uzun;
  }
  if (!json) throw new Error('JSON parçası yok');
  return { json, bin };
}

function accessorSayisi(json) { return (json.accessors || []).length; }

function positionMinMax(json, mesh) {
  const prim = (mesh.primitives || [])[0];
  if (!prim || !prim.attributes || prim.attributes.POSITION == null) return null;
  const acc = json.accessors[prim.attributes.POSITION];
  if (!acc || !acc.min || !acc.max) return null;
  return { min: acc.min.slice(), max: acc.max.slice() };
}

// Düğümün dünya ötelemesi/ölçeği: kol parçaları omuz/dirsek pivot düğümlerinin altında, bu yüzden ebeveyn zinciri toplanır
// (meshy_cevir.py düğümlerinde dönme yok; yalnız öteleme + ölçek).
function dugumDonusumu(json, nodeIdx) {
  const nodes = json.nodes || [];
  const ebeveyn = new Map();
  nodes.forEach((n, i) => (n.children || []).forEach((c) => ebeveyn.set(c, i)));
  const zincir = [];
  for (let i = nodeIdx; i != null; i = ebeveyn.get(i)) zincir.unshift(i);
  let t = [0, 0, 0], s = [1, 1, 1];
  for (const i of zincir) {
    const n = nodes[i] || {};
    const lt = n.translation || [0, 0, 0], ls = n.scale || [1, 1, 1];
    t = [t[0] + s[0] * lt[0], t[1] + s[1] * lt[1], t[2] + s[2] * lt[2]];
    s = [s[0] * ls[0], s[1] * ls[1], s[2] * ls[2]];
  }
  return { t, s };
}

function agDugumu(json, agAdi) {
  const nodes = json.nodes || [];
  for (let i = 0; i < nodes.length; i++) {
    const n = nodes[i];
    if (n.mesh == null) continue;
    const mesh = json.meshes[n.mesh];
    if (mesh && mesh.name === agAdi) return i;
  }
  return -1;
}

function agMerkez(json, agAdi) {
  const idx = agDugumu(json, agAdi);
  if (idx < 0) return null;
  const mesh = json.meshes[json.nodes[idx].mesh];
  const mm = positionMinMax(json, mesh);
  if (!mm) return null;
  const { t, s } = dugumDonusumu(json, idx);
  const cx = t[0] + ((mm.min[0] + mm.max[0]) / 2) * s[0];
  const cy = t[1] + ((mm.min[1] + mm.max[1]) / 2) * s[1];
  return { x: cx, y: cy, min: mm.min, max: mm.max, t, s };
}

function agUcgen(json, agAdi) {
  const idx = agDugumu(json, agAdi);
  if (idx < 0) return null;
  const mesh = json.meshes[json.nodes[idx].mesh];
  const prim = (mesh.primitives || [])[0];
  if (!prim) return 0;
  if (prim.indices != null) {
    const acc = json.accessors[prim.indices];
    return Math.floor((acc.count || 0) / 3);
  }
  if (prim.attributes && prim.attributes.POSITION != null) {
    const acc = json.accessors[prim.attributes.POSITION];
    return Math.floor((acc.count || 0) / 3);
  }
  return 0;
}

function agAdlari(json) {
  const adlar = new Set();
  for (const m of (json.meshes || [])) if (m.name) adlar.add(m.name);
  return adlar;
}

function glbOku(p) { return glbCoz(fs.readFileSync(p)); }

// ---- Sınamalar ----
const hatalar = { a: [], b: [], c: [], d: [], e: [], f: [], g: [], h: [] };

sina('a) 36 oyun modeli var, geçerli GLB, 400 KB – 1,4 MB', () => {
  for (const kod of KODLAR) {
    const p = path.join(KOK, 'www/model/avci-' + kod + '.glb');
    if (!fs.existsSync(p)) { hatalar.a.push(kod + ': dosya yok'); continue; }
    const boy = fs.statSync(p).size;
    if (boy < 400 * 1024 || boy > 1.4 * 1024 * 1024) hatalar.a.push(kod + ': boyut ' + boy);
    try { glbOku(p); } catch (e) { hatalar.a.push(kod + ': ' + e.message); }
  }
  if (hatalar.a.length) throw new Error(hatalar.a.length + ' hata: ' + hatalar.a.slice(0, 3).join('; '));
});

sina('b) Her oyun modelinde 30 ağ adı tam (fazla/eksik yok)', () => {
  for (const kod of KODLAR) {
    const p = path.join(KOK, 'www/model/avci-' + kod + '.glb');
    if (!fs.existsSync(p)) { hatalar.b.push(kod + ': dosya yok'); continue; }
    let json;
    try { json = glbOku(p).json; } catch (e) { hatalar.b.push(kod + ': ' + e.message); continue; }
    const adlar = agAdlari(json);
    const eksik = AG_ADLARI.filter((a) => !adlar.has(a));
    const fazla = [...adlar].filter((a) => !AG_ADLARI.includes(a));
    if (eksik.length) hatalar.b.push(kod + ' eksik: ' + eksik.join(','));
    if (fazla.length) hatalar.b.push(kod + ' fazla: ' + fazla.join(','));
  }
  if (hatalar.b.length) throw new Error(hatalar.b.length + ' hata: ' + hatalar.b.slice(0, 3).join('; '));
});

sina('c) Üçgen sayıları: m_ toplamı 8.000–22.000, görünür toplam ≤ 32.000', () => {
  for (const kod of KODLAR) {
    const p = path.join(KOK, 'www/model/avci-' + kod + '.glb');
    if (!fs.existsSync(p)) { hatalar.c.push(kod + ': dosya yok'); continue; }
    let json;
    try { json = glbOku(p).json; } catch (e) { hatalar.c.push(kod + ': ' + e.message); continue; }
    let mTop = 0, gorunur = 0;
    for (const p2 of PARCALAR) {
      const m = agUcgen(json, 'm_' + p2);
      const k = agUcgen(json, 'kontur_' + p2);
      if (m == null) { hatalar.c.push(kod + ' m_' + p2 + ' yok'); continue; }
      if (k == null) { hatalar.c.push(kod + ' kontur_' + p2 + ' yok'); continue; }
      mTop += m; gorunur += m + k;
    }
    if (mTop < 8000 || mTop > 22000) hatalar.c.push(kod + ' m_ toplam ' + mTop);
    if (gorunur > 32000) hatalar.c.push(kod + ' görünür ' + gorunur);
  }
  if (hatalar.c.length) throw new Error(hatalar.c.length + ' hata: ' + hatalar.c.slice(0, 3).join('; '));
});

sina('d) Kolsuz model yok: kol parçaları ≥ 40 üçgen, sol/sağ x zıt ve fark ≥ govde genişliğinin %50', () => {
  for (const kod of KODLAR) {
    const p = path.join(KOK, 'www/model/avci-' + kod + '.glb');
    if (!fs.existsSync(p)) { hatalar.d.push(kod + ': dosya yok'); continue; }
    let json;
    try { json = glbOku(p).json; } catch (e) { hatalar.d.push(kod + ': ' + e.message); continue; }
    for (const par of KOL_PARCALARI) {
      const u = agUcgen(json, 'm_' + par);
      if (u == null || u < 40) hatalar.d.push(kod + ' m_' + par + ' üçgen ' + u);
    }
    const govde = agMerkez(json, 'm_govde');
    if (!govde) { hatalar.d.push(kod + ' m_govde yok'); continue; }
    const govdeGen = govde.max[0] - govde.min[0];
    const solParcalar = ['kolSol', 'dirsekSol', 'elSol'];
    const sagParcalar = ['kolSag', 'dirsekSag', 'elSag'];
    let solX = 0, sagX = 0, solN = 0, sagN = 0;
    for (const par of solParcalar) { const c = agMerkez(json, 'm_' + par); if (c) { solX += c.x; solN++; } }
    for (const par of sagParcalar) { const c = agMerkez(json, 'm_' + par); if (c) { sagX += c.x; sagN++; } }
    if (!solN || !sagN) { hatalar.d.push(kod + ' kol merkezleri eksik'); continue; }
    solX /= solN; sagX /= sagN;
    if (!(Math.sign(solX) !== Math.sign(sagX) && solX !== 0 && sagX !== 0)) hatalar.d.push(kod + ' sol/sağ x işaret zıt değil (' + solX.toFixed(2) + ',' + sagX.toFixed(2) + ')');
    if (Math.abs(solX - sagX) < govdeGen * 0.5) hatalar.d.push(kod + ' x farkı küçük (' + Math.abs(solX - sagX).toFixed(2) + ' < ' + (govdeGen * 0.5).toFixed(2) + ')');
  }
  if (hatalar.d.length) throw new Error(hatalar.d.length + ' hata: ' + hatalar.d.slice(0, 3).join('; '));
});

sina('e) Boy oranı: m_bas üstü bilek altından yukarıda, birleşik kutu yükseklik/genişlik 1,1–4', () => {
  for (const kod of KODLAR) {
    const p = path.join(KOK, 'www/model/avci-' + kod + '.glb');
    if (!fs.existsSync(p)) { hatalar.e.push(kod + ': dosya yok'); continue; }
    let json;
    try { json = glbOku(p).json; } catch (e) { hatalar.e.push(kod + ': ' + e.message); continue; }
    const bas = agMerkez(json, 'm_bas');
    const bilekSol = agMerkez(json, 'm_bilekSol');
    const bilekSag = agMerkez(json, 'm_bilekSag');
    if (!bas || !bilekSol || !bilekSag) { hatalar.e.push(kod + ' gerekli ağ yok'); continue; }
    const basUst = bas.t[1] + bas.max[1] * bas.s[1];
    const bilekAlt = Math.min(bilekSol.t[1] + bilekSol.min[1] * bilekSol.s[1], bilekSag.t[1] + bilekSag.min[1] * bilekSag.s[1]);
    if (!(basUst > bilekAlt)) hatalar.e.push(kod + ' bas üstü bilek altından yukarıda değil');
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const par of PARCALAR) {
      const c = agMerkez(json, 'm_' + par);
      if (!c) continue;
      const x0 = c.t[0] + c.min[0] * c.s[0], x1 = c.t[0] + c.max[0] * c.s[0];
      const y0 = c.t[1] + c.min[1] * c.s[1], y1 = c.t[1] + c.max[1] * c.s[1];
      if (x0 < minX) minX = x0; if (x1 > maxX) maxX = x1;
      if (y0 < minY) minY = y0; if (y1 > maxY) maxY = y1;
    }
    const gen = maxX - minX, yuk = maxY - minY;
    if (gen <= 0) { hatalar.e.push(kod + ' genişlik 0'); continue; }
    const oran = yuk / gen;
    if (oran < 1.1 || oran > 4) hatalar.e.push(kod + ' oran ' + oran.toFixed(2));
  }
  if (hatalar.e.length) throw new Error(hatalar.e.length + ' hata: ' + hatalar.e.slice(0, 3).join('; '));
});

sina('f) 36 ham Meshy modeli: skins ≥ 1, mixamorig düğüm adları tam', () => {
  for (const kod of KODLAR) {
    const p = path.join(KOK, 'gorsel/hammeshy/' + kod + '.glb');
    if (!fs.existsSync(p)) { hatalar.f.push(kod + ': dosya yok'); continue; }
    let json;
    try { json = glbOku(p).json; } catch (e) { hatalar.f.push(kod + ': ' + e.message); continue; }
    if (!json.skins || json.skins.length < 1) hatalar.f.push(kod + ' skins yok');
    const adlar = new Set((json.nodes || []).map((n) => n.name).filter(Boolean));
    for (const m of MIXAMO) if (!adlar.has(m)) hatalar.f.push(kod + ' eksik ' + m);
  }
  if (hatalar.f.length) throw new Error(hatalar.f.length + ' hata: ' + hatalar.f.slice(0, 3).join('; '));
});

sina('g) 36 kart webp var (RIFF/WEBP, > 2 KB), meshy-kare.js her kodu içerir', () => {
  const listeP = path.join(KOK, 'www/gorsel/meshy-kare.js');
  const liste = fs.existsSync(listeP) ? fs.readFileSync(listeP, 'utf8') : '';
  for (const kod of KODLAR) {
    const p = path.join(KOK, 'www/gorsel/meshy-' + kod + '.webp');
    if (!fs.existsSync(p)) { hatalar.g.push(kod + ': kart yok'); continue; }
    const buf = fs.readFileSync(p);
    if (buf.length < 12 || buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WEBP') hatalar.g.push(kod + ': WEBP imzası yok');
    if (buf.length <= 2048) hatalar.g.push(kod + ': boyut ' + buf.length);
    if (!liste.includes('meshy-' + kod)) hatalar.g.push(kod + ': meshy-kare.js içinde yok');
  }
  if (hatalar.g.length) throw new Error(hatalar.g.length + ' hata: ' + hatalar.g.slice(0, 3).join('; '));
});

sina('h) meshy_cevir.py ve rig_aktar.py metinlerinde "random" yok', () => {
  const dosyalar = [
    path.join(KOK, 'araclar/blender/meshy_cevir.py'),
    path.join(KOK, 'araclar/blender/rig_aktar.py'),
  ];
  for (const p of dosyalar) {
    if (!fs.existsSync(p)) { hatalar.h.push(p + ' yok'); continue; }
    const t = fs.readFileSync(p, 'utf8');
    if (/random/i.test(t)) hatalar.h.push(path.basename(p) + ' "random" içeriyor');
  }
  if (hatalar.h.length) throw new Error(hatalar.h.join('; '));
});

for (const s of sonuclar) console.log(s);
const basarisiz = sonuclar.filter((s) => s.startsWith('✗')).length;
if (basarisiz) { console.log(basarisiz + ' sınama başarısız'); process.exitCode = 1; }
else console.log('Tüm sınamalar başarılı (' + sonuclar.length + ')');
