// yuz3b (10 Aralık 2026): YUZ3B modülü tarayıcısız Node sınaması. Sahte kafa: SphereGeometry(50,64,32) konum (0,60,0).
// Tarayıcı GEREKMEZ. Çalıştırma: node test/yuz3b.test.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
let basarisiz = 0, gecen = 0;
const sonuc = (ad, ok, ek) => {
  if (ok) { gecen++; console.log('OK   ' + ad); }
  else { basarisiz++; console.log('FAIL ' + ad + (ek ? ' — ' + ek : '')); }
};

// three.js r170 (yerel kopya)
const THREE = await import(pathToFileURL(path.join(KOK, 'www', 'lib', 'three.module.min.js')).href);
const { yuz3bKur, yuzKoordinatPiksel, IFADE_3B, GOZ_R } = await import(pathToFileURL(path.join(KOK, 'araclar', 'yuz3b.js')).href);

// --- Sahte kafa: ic grubu içinde küre ---
const N = 512, yuzYari = 70, yMerkez = 60, zBas = 400;
const dW = 2 * yuzYari / N;
const pikselDunya = (px, py) => ({
  x: -yuzYari + (px + 0.5) / N * 2 * yuzYari,
  y: yMerkez + yuzYari - (py + 0.5) / N * 2 * yuzYari,
});

function kafaKur() {
  const ic = new THREE.Group();
  const geo = new THREE.SphereGeometry(50, 64, 32);
  const mat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const ag = new THREE.Mesh(geo, mat);
  ag.position.set(0, 60, 0);
  ic.add(ag);
  ic.updateMatrixWorld(true);
  return { ic, aglar: [ag] };
}

// orta=[255.5, 237.2] → dünya (0, 65); d=128 piksel (göz arası 35 dünya)
const orta = [255.5, 237.2];
const d = 128;
const aci = 0;
const tenRenk = [220, 40, 45];
const gradyan = new THREE.DataTexture(new Uint8Array([90, 150, 210, 255]), 4, 1, THREE.RedFormat);
gradyan.needsUpdate = true;
const itme = 1.2;

function baglamKur(ek) {
  const { ic, aglar } = kafaKur();
  return {
    hedefler: aglar,
    ebeveyn: ic,
    pikselDunya,
    zBas,
    dW,
    orta,
    d,
    aci,
    tenRenk,
    gradyan,
    itme,
    ...(ek || {}),
  };
}

// --- a) IFADE_3B anahtarları ve parça sayıları ---
{
  const anahtarlar = Object.keys(IFADE_3B);
  const beklenenAnahtar = ['bekle', 'kovala', 'kirp', 'aci', 'ofke'];
  const anahtarOk = anahtarlar.length === 5 && beklenenAnahtar.every((k, i) => anahtarlar[i] === k);
  sonuc('a) IFADE_3B anahtarları sırayla', anahtarOk, anahtarlar.join(','));

  const beklenenSayi = { bekle: 4, kovala: 5, kirp: 4, aci: 5, ofke: 7 };
  const sayiSorun = [];
  for (const k of beklenenAnahtar) {
    const p = IFADE_3B[k];
    if (!Array.isArray(p) || p.length !== beklenenSayi[k]) sayiSorun.push(`${k}:${p && p.length}`);
  }
  sonuc('a) parça sayıları 4,5,4,5,7', sayiSorun.length === 0, sayiSorun.join(' '));

  const turGecerli = new Set(['goz', 'kapak', 'cizgi', 'oyuk']);
  const turSorun = [];
  const uvSorun = [];
  const noktaSorun = [];
  for (const k of beklenenAnahtar) {
    for (const p of IFADE_3B[k]) {
      if (!turGecerli.has(p.tur)) turSorun.push(`${k}:${p.tur}`);
      if (p.tur === 'goz' || p.tur === 'kapak' || p.tur === 'oyuk') {
        if (!(p.u >= -1 && p.u <= 1 && p.v >= -1 && p.v <= 1)) uvSorun.push(`${k}:${p.u},${p.v}`);
      }
      if (p.tur === 'cizgi') {
        if (!Array.isArray(p.noktalar) || p.noktalar.length < 2) noktaSorun.push(`${k}:az`);
        else for (const [u, v] of p.noktalar) {
          if (!(u >= -1 && u <= 1 && v >= -1 && v <= 1)) noktaSorun.push(`${k}:${u},${v}`);
        }
      }
    }
  }
  sonuc('a) tur değerleri goz|kapak|cizgi|oyuk', turSorun.length === 0, turSorun.join(' '));
  sonuc('a) u,v [-1,1] içinde', uvSorun.length === 0, uvSorun.join(' '));
  sonuc('a) cizgi noktaları [-1,1] içinde', noktaSorun.length === 0, noktaSorun.join(' '));
}

// --- b) yuzKoordinatPiksel ---
{
  const yakin = (a, b) => Math.abs(a - b) < 1e-9;
  const p1 = yuzKoordinatPiksel(0.5, 0, orta, d, 0);
  sonuc('b) (0.5,0,0) → [orta0+0.5d, orta1]',
    yakin(p1[0], orta[0] + 0.5 * d) && yakin(p1[1], orta[1]), JSON.stringify(p1));
  const p2 = yuzKoordinatPiksel(0, 1, orta, d, 0);
  sonuc('b) (0,1,0) → [orta0, orta1-d]',
    yakin(p2[0], orta[0]) && yakin(p2[1], orta[1] - d), JSON.stringify(p2));
  const p3 = yuzKoordinatPiksel(1, 0, orta, d, Math.PI / 2);
  sonuc('b) (1,0,π/2) → [orta0, orta1+d]',
    yakin(p3[0], orta[0]) && yakin(p3[1], orta[1] + d), JSON.stringify(p3));
}

// --- c) yuz3bKur nesne döndürür ---
let takimC = null;
{
  const b = baglamKur();
  takimC = yuz3bKur(THREE, b);
  sonuc('c) yuz3bKur nesne döndürür', takimC !== null && typeof takimC === 'object');
  if (takimC) {
    const gruplar = takimC.gruplar || {};
    const adlar = ['bekle', 'kovala', 'kirp', 'aci', 'ofke'];
    const hepsiCocuk = adlar.every((ad) => gruplar[ad] && gruplar[ad].parent === b.ebeveyn);
    sonuc('c) 5 grup ic\'nin çocuğu', hepsiCocuk);
    const hepsiGizli = adlar.every((ad) => gruplar[ad] && gruplar[ad].visible === false);
    sonuc('c) hepsi visible=false', hepsiGizli);
    sonuc('c) tani.parca > 0', takimC.tani && takimC.tani.parca > 0, `parca=${takimC.tani && takimC.tani.parca}`);
  } else {
    sonuc('c) 5 grup ic\'nin çocuğu', false, 'takim null');
    sonuc('c) hepsi visible=false', false, 'takim null');
    sonuc('c) tani.parca > 0', false, 'takim null');
  }
}

// --- d) her ağın dünya sınır küresi merkezi kafa merkezine 40..62 uzaklıkta ve dünya z > 0 ---
{
  const b = baglamKur();
  const takim = yuz3bKur(THREE, b);
  const sorun = [];
  if (!takim) sorun.push('takim null');
  else {
    const kafaMerkez = new THREE.Vector3(0, 60, 0);
    for (const [ad, g] of Object.entries(takim.gruplar)) {
      g.updateMatrixWorld(true);
      g.traverse((o) => {
        if (!o.isMesh || !o.geometry) return;
        if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
        const bs = o.geometry.boundingSphere;
        if (!bs) return;
        const merkez = bs.center.clone().applyMatrix4(o.matrixWorld);
        const uzak = merkez.distanceTo(kafaMerkez);
        if (!(uzak >= 40 && uzak <= 62)) sorun.push(`${ad}:uzak=${uzak.toFixed(2)}`);
        if (!(merkez.z > 0)) sorun.push(`${ad}:z=${merkez.z.toFixed(2)}`);
      });
    }
  }
  sonuc('d) ağ merkezleri 40..62 ve z>0', sorun.length === 0, sorun.slice(0, 6).join(' '));
}

// --- e) kovala'da göz kubbeleri (renk #ffd51c): 2 adet, soldakinin dünya x'i < sağdakinin ---
{
  const b = baglamKur();
  const takim = yuz3bKur(THREE, b);
  const sorun = [];
  if (!takim) sorun.push('takim null');
  else {
    const g = takim.gruplar.kovala;
    g.updateMatrixWorld(true);
    const kubbeler = [];
    g.traverse((o) => {
      if (!o.isMesh || !o.material) return;
      const c = o.material.color;
      if (!c) return;
      // three r170 renkleri doğrusal uzayda tutar; getHexString sRGB'ye geri çevirir
      if (c.getHexString() === 'ffd51c') kubbeler.push(o);
    });
    if (kubbeler.length !== 2) sorun.push(`kubbe=${kubbeler.length}`);
    else {
      const xs = kubbeler.map((o) => {
        const p = new THREE.Vector3();
        o.getWorldPosition(p);
        return p.x;
      });
      xs.sort((a, b) => a - b);
      if (!(xs[0] < xs[1])) sorun.push(`x=${xs.join(',')}`);
    }
  }
  sonuc('e) kovala 2 göz kubbesi, sol x < sağ x', sorun.length === 0, sorun.join(' '));
}

// --- f) ofke için tintMalzemeler.length >= 2 ---
{
  const b = baglamKur();
  const takim = yuz3bKur(THREE, b);
  const ok = takim && Array.isArray(takim.tintMalzemeler) && takim.tintMalzemeler.length >= 2;
  sonuc('f) ofke tintMalzemeler >= 2', ok, takim ? `n=${takim.tintMalzemeler && takim.tintMalzemeler.length}` : 'takim null');
}

// --- g) hiçbir position özniteliğinde NaN yok ---
{
  const b = baglamKur();
  const takim = yuz3bKur(THREE, b);
  const sorun = [];
  if (!takim) sorun.push('takim null');
  else {
    for (const [ad, g] of Object.entries(takim.gruplar)) {
      g.traverse((o) => {
        if (!o.isMesh || !o.geometry) return;
        const pos = o.geometry.getAttribute('position');
        if (!pos) return;
        const arr = pos.array;
        for (let i = 0; i < arr.length; i++) {
          if (!Number.isFinite(arr[i])) { sorun.push(`${ad}:i=${i}`); break; }
        }
      });
    }
  }
  sonuc('g) position NaN yok', sorun.length === 0, sorun.slice(0, 4).join(' '));
}

// --- h) belirlenimcilik: iki ayrı kurulumda ilk ağın position dizisi birebir aynı ---
{
  const b1 = baglamKur();
  const t1 = yuz3bKur(THREE, b1);
  const b2 = baglamKur();
  const t2 = yuz3bKur(THREE, b2);
  let ok = false, ek = '';
  if (!t1 || !t2) ek = 'takim null';
  else {
    const ilk = (t) => {
      let m = null;
      for (const g of Object.values(t.gruplar)) {
        g.traverse((o) => { if (!m && o.isMesh && o.geometry && o.geometry.getAttribute('position')) m = o; });
        if (m) break;
      }
      return m;
    };
    const m1 = ilk(t1), m2 = ilk(t2);
    if (!m1 || !m2) ek = 'ağ yok';
    else {
      const a1 = m1.geometry.getAttribute('position').array;
      const a2 = m2.geometry.getAttribute('position').array;
      if (a1.length !== a2.length) ek = `uzunluk ${a1.length}≠${a2.length}`;
      else {
        ok = true;
        for (let i = 0; i < a1.length; i++) if (a1[i] !== a2[i]) { ok = false; ek = `i=${i}`; break; }
      }
    }
  }
  sonuc('h) belirlenimcilik (ilk ağ position birebir)', ok, ek);
}

// --- i) ic.rotation.y = π iken (küre simetrik) yeniden kur: göz kubbeleri yine dünya z > 0 ---
{
  const b = baglamKur();
  b.ebeveyn.rotation.y = Math.PI;
  b.ebeveyn.updateMatrixWorld(true);
  const takim = yuz3bKur(THREE, b);
  const sorun = [];
  if (!takim) sorun.push('takim null');
  else {
    const g = takim.gruplar.kovala;
    g.updateMatrixWorld(true);
    const kubbeler = [];
    g.traverse((o) => {
      if (!o.isMesh || !o.material || !o.material.color) return;
      const c = o.material.color;
      if (c.getHexString() === 'ffd51c') kubbeler.push(o);
    });
    if (kubbeler.length !== 2) sorun.push(`kubbe=${kubbeler.length}`);
    else {
      for (const o of kubbeler) {
        const p = new THREE.Vector3();
        o.getWorldPosition(p);
        if (!(p.z > 0)) sorun.push(`z=${p.z.toFixed(2)}`);
      }
    }
  }
  sonuc('i) ic.rotation.y=π sonrası göz kubbeleri z>0', sorun.length === 0, sorun.join(' '));
}

// --- j) orta=[5,5] (ışın ıskalar) → null ---
{
  const b = baglamKur({ orta: [5, 5] });
  const takim = yuz3bKur(THREE, b);
  sonuc('j) orta=[5,5] ışın ıskalar → null', takim === null, takim ? 'nesne döndü' : '');
}

// --- k) araclar/yuz3b.js kaynağında 'Math.random' ve 'Date' geçmez ---
{
  const kaynak = fs.readFileSync(path.join(KOK, 'araclar', 'yuz3b.js'), 'utf8');
  const mr = kaynak.includes('Math.random');
  const dt = kaynak.includes('Date');
  sonuc('k) kaynakta Math.random ve Date yok', !mr && !dt, `Math.random=${mr} Date=${dt}`);
}

// --- l) ebeveyn kaydırılmış (fırınlayıcıdaki ortalama gibi) ve kurulumdan sonra eğilince yüz modele yapışık kalır ---
{
  const b = baglamKur();
  b.ebeveyn.position.set(7, -4, 3);
  b.ebeveyn.updateMatrixWorld(true);
  const takim = yuz3bKur(THREE, b);
  const sorun = [];
  const kontrol = (etiket) => {
    b.ebeveyn.updateMatrixWorld(true);
    const kure = new THREE.Vector3();
    b.hedefler[0].getWorldPosition(kure);
    takim.gruplar.kovala.traverse((o) => {
      if (!o.isMesh || !o.material || !o.material.color || o.material.color.getHexString() !== 'ffd51c') return;
      const p = new THREE.Vector3();
      o.getWorldPosition(p);
      const uzak = p.distanceTo(kure);
      if (!(uzak > 40 && uzak < 56)) sorun.push(etiket + ':uzak=' + uzak.toFixed(2));
    });
  };
  if (!takim) sorun.push('takim null');
  else {
    kontrol('kayik');
    b.ebeveyn.rotation.x = THREE.MathUtils.degToRad(6); // öfke satırındaki öne eğilme
    kontrol('egik');
  }
  sonuc('l) kaydırılmış/eğik ebeveynde göz kubbeleri kafa yüzeyinde', sorun.length === 0, sorun.join(' '));
}

// --- m) fırınlayıcı: --yuz3b varsayılan kapalı, --cikis veri dosyalarına dokunmaz, IT gibi göz bulunamazsa 2B yüz ---
{
  const firin = fs.readFileSync(path.join(KOK, 'araclar', 'boss_kare.mjs'), 'utf8');
  const yaz = fs.readFileSync(path.join(KOK, 'araclar', 'boss_kare_yaz.py'), 'utf8');
  sonuc('m) --yuz3b varsayılan kapalı', /yuz3b: false/.test(firin) && firin.includes("a === '--yuz3b'"));
  sonuc('m) takım yalnız ayar.yuz3b ve bulundu iken kurulur', /if \(ayar\.yuz3b\)[\s\S]{0,80}if \(bulundu\)/.test(firin));
  sonuc('m) takım varken 2B PNG çizilmez', firin.includes('if (!yuz3bTakim) {'));
  const iCikis = yaz.indexOf("print('cikis: veri dosyalari degismedi')");
  const iVeri = yaz.indexOf("veri_yol = os.path.join(araclar, 'boss3d-veri.json')");
  sonuc('m) --cikis veri dosyalarından önce döner', iCikis > 0 && iVeri > iCikis);
}

// --- n) toplu yayın ayarları: kontur göz boyuyla sınırlı, kenar ışımalı, kovalama kaşı göz kubbesinin dışında ---
{
  const kaynak = fs.readFileSync(path.join(KOK, 'araclar', 'yuz3b.js'), 'utf8');
  sonuc('n) kontur kalınlığı göz boyuyla sınırlı', kaynak.includes('Math.min(itme * 0.6, R * 0.06)'));
  sonuc('n) göz kenarı ışımalı', /color: 0xc2501a,\s*emissive: 0x8a3400/.test(kaynak));
  const kov = IFADE_3B.kovala.filter((p) => p.tur === 'cizgi' && p.noktalar[0][1] > 0);
  const uzak = (n) => Math.hypot(Math.abs(n[0]) - 0.5, n[1]);
  const enYakin = Math.min(...kov.flatMap((p) => p.noktalar.map(uzak)));
  sonuc('n) kovalama kaşları göz kubbesinin dışında', kov.length === 2 && enYakin > GOZ_R, 'kas=' + kov.length + ' enYakin=' + enYakin.toFixed(3) + ' GOZ_R=' + GOZ_R);
}

console.log(`yuz3b: ${gecen}/${gecen + basarisiz}`);
if (basarisiz) process.exit(1);
