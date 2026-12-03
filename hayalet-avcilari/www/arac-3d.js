// Hayalet Avcıları ARC1/ARC2/ARC4: tank (araç) 3D çizimi. Blender modeli www/model/arac-tank.glb (araclar/blender/arac_tank.py), three.js ile
// gizli bir WebGL tuvaline çizilir, oradan 2D oyun tuvaline basılır (uc-avci.js ile aynı yol). Tek örnek: oyunda tek tank vardır.
// WebGL ya da GLB yoksa hazir=false kalır; arac.js kodla çizilmiş 2D yedeği kullanır.
import * as THREE from './lib/three.module.min.js';

const TUVAL = 384;     // gizli tuval kenarı (px). ARC2: ayrıntılı model; ekranda (≤ ~260 px) küçültülerek basılır, ince ayrıntı titremez
// ARC2: palet evresi. arac.js paletFaz'ı 3,4 px'te bir artırır (= 3,4 / 1,3 model birimi yol). Tırnak aralığı
// PALET_CEVRE / TIRNAK_SAY (araclar/blender/arac_tank.py ARC4: 2·37 + 2π·7,9, 20 tırnak); evre başına aralığın 1/3'ü kayar.
const PALET_KAT = (3.4 / 1.3) / ((2 * 37 + 2 * Math.PI * 7.9) / 20 / 3);
const KAM_Y = 18;      // kameranın baktığı yükseklik (ARC4: model uzun, namlu ve kubbe dengelensin)
const YARI = 50;       // ortografik kamera yarı genişliği (model birimi): gövde dönerken 64 uzunluk sığar
let renderer = null, sahne = null, kamera = null, tuval = null;
let model = null;       // yüklenen kök
let hazir = false, yukleniyor = false, hata = false;
const dugum = { taret: null, namluUcu: null, egzoz: null, tekS: [], tekD: [], paletS: [], paletD: [], hepsi: [] };
let _rampa = null;

function rampaAl() {
  if (_rampa) return _rampa;
  _rampa = new THREE.DataTexture(new Uint8Array([70, 70, 70, 255, 165, 165, 165, 255, 255, 255, 255, 255]), 3, 1, THREE.RGBAFormat);
  _rampa.minFilter = THREE.NearestFilter; _rampa.magFilter = THREE.NearestFilter; _rampa.generateMipmaps = false; _rampa.needsUpdate = true;
  return _rampa;
}
function malzeme(m) {
  if (m.name === 'kontur') return new THREE.MeshBasicMaterial({ color: new THREE.Color('#1b1030') });
  const t = new THREE.MeshToonMaterial({ color: m.color.clone(), gradientMap: rampaAl() });
  if (m.emissive && (m.emissive.r + m.emissive.g + m.emissive.b) > 0.001) { t.emissive = m.emissive.clone(); t.emissiveIntensity = Math.min(m.emissiveIntensity || 1, 2.5); }
  t.userData.taban = t.color.clone();
  t.userData.emTaban = t.emissive.clone();
  t.userData.emGuc = t.emissiveIntensity;
  return t;
}

function kur() {
  tuval = document.createElement('canvas');
  renderer = new THREE.WebGLRenderer({ canvas: tuval, alpha: true, antialias: true, premultipliedAlpha: true, preserveDrawingBuffer: true });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setPixelRatio(1);
  renderer.setSize(TUVAL, TUVAL, false);
  sahne = new THREE.Scene();
  sahne.add(new THREE.HemisphereLight(0xffffff, 0x6b7280, 2.1));
  const gunes = new THREE.DirectionalLight(0xffffff, 2.0);
  gunes.position.set(-80, 140, -40); // sol üstten yumuşak (ekranda sol üst)
  sahne.add(gunes);
  kamera = new THREE.OrthographicCamera(-YARI, YARI, YARI, -YARI, 0.1, 600);
  kamera.position.set(0, 100, 72); // yaklaşık 54° yukarıdan, önden
  kamera.lookAt(0, KAM_Y, 0);
  kamera.updateProjectionMatrix();
  renderer.render(sahne, kamera);
  if (!renderer.getContext()) throw new Error('WebGL yok');
}

function dugumleriBul(kok) {
  dugum.hepsi.length = 0; dugum.tekS.length = 0; dugum.tekD.length = 0; dugum.paletS.length = 0; dugum.paletD.length = 0;
  kok.traverse((n) => {
    const ad = n.name || '';
    if (ad === 'tank') dugum.kok = n;
    if (ad === 'taret') { dugum.taret = n; dugum.tabanPos = n.position.clone(); }
    else if (ad === 'namlu_ucu') dugum.namluUcu = n;
    else if (ad === 'egzoz') dugum.egzoz = n;
    else if (/^tekerlek_s\d/.test(ad)) dugum.tekS.push(n);
    else if (/^tekerlek_d\d/.test(ad)) dugum.tekD.push(n);
    else if (/^palet_s_f\d/.test(ad)) dugum.paletS[+ad.slice(-1)] = n;
    else if (/^palet_d_f\d/.test(ad)) dugum.paletD[+ad.slice(-1)] = n;
    if (n.isMesh) { n.material = malzeme(n.material); dugum.hepsi.push(n.material); }
  });
}

function yukle() {
  if (yukleniyor || hazir || hata) return;
  yukleniyor = true;
  import('./lib/GLTFLoader.js').then(({ GLTFLoader }) => {
    const yk = new GLTFLoader();
    return new Promise((coz, red) => {
      // Deneme paketi (araclar/deneme_hazirla.py): GLB'ler window.MODEL_PAKET içine gömülü glTF JSON olur
      if (window.MODEL_PAKET && window.MODEL_PAKET['arac-tank']) yk.parse(JSON.stringify(window.MODEL_PAKET['arac-tank']), '', coz, red);
      else yk.load('./model/arac-tank.glb', coz, undefined, red);
    });
  }).then((gltf) => {
    model = gltf.scene;
    dugumleriBul(model);
    sahne.add(model);
    hazir = true;
    window.dispatchEvent(new Event('arac-3d-hazir'));
  }).catch(() => { hata = true; });
}

// Çizim durumu: govdeA, taretA (ekran açısı, radyan; 0 = sağa), tekerA (tekerlek dönüşü), paletFaz (0..2),
// kararma (0..1 kurum), kizil (0..1 uyarı parıltısı), taretYok (taret görünmez), geriTepme (taret geri kayması, model birimi), taretOf (kopan taret: dünya ofseti {x,y,z,don}), govdeYok (yalnız taret çizilir)
const _durum = { govdeA: 0, taretA: 0, tekerA: 0, paletFaz: 0, kararma: 0, kizil: 0, taretYok: false, taretOf: null, govdeYok: false };

function uygula(d) {
  const kopuk = !!d.taretOf;
  model.rotation.set(0, kopuk ? 0 : -d.govdeA, 0);
  for (const c of (dugum.kok || model).children) if (c !== dugum.taret) c.visible = !d.govdeYok;
  if (dugum.taret) {
    dugum.taret.visible = !d.taretYok || kopuk;
    if (kopuk) {
      // kopan taret: dünya (ekran) ofseti x sağ, y aşağı, z yukarı; yatay yaw + ekran yatay ekseninde takla
      dugum.taret.position.set(dugum.tabanPos.x + d.taretOf.x, dugum.tabanPos.y + d.taretOf.z, dugum.tabanPos.z + d.taretOf.y);
      dugum.taret.rotation.set(d.taretOf.don || 0, -d.taretA, 0);
    } else {
      const psi = -(d.taretA - d.govdeA), gt = d.geriTepme || 0; // geri tepme: taret namlu yönünün tersine kayar
      dugum.taret.position.set(dugum.tabanPos.x - Math.cos(psi) * gt, dugum.tabanPos.y, dugum.tabanPos.z + Math.sin(psi) * gt);
      dugum.taret.rotation.set(0, psi, 0);
    }
  }
  for (const w of dugum.tekS) w.rotation.z = -d.tekerA;
  for (const w of dugum.tekD) w.rotation.z = -d.tekerA;
  const f = ((Math.floor(d.paletFaz * PALET_KAT) % 3) + 3) % 3;
  for (let i = 0; i < 3; i++) { if (dugum.paletS[i]) dugum.paletS[i].visible = i === f; if (dugum.paletD[i]) dugum.paletD[i].visible = i === f; }
  for (const m of dugum.hepsi) {
    if (!m.userData.taban) continue;
    const k = 1 - 0.55 * Math.min(1, d.kararma);
    m.color.copy(m.userData.taban).multiplyScalar(k);
    m.emissive.copy(m.userData.emTaban);
    if (d.kizil > 0) { m.emissive.setRGB(0.55, 0.05, 0.0); m.emissiveIntensity = d.kizil * 0.6; } else m.emissiveIntensity = m.userData.emGuc;
  }
}

// ctx'e (cx, cy) ground merkezli, olcek = piksel / model birimi. Çizilirse true.
function ciz(ctx, cx, cy, olcek, d) {
  if (!hazir || hata) { if (!yukleniyor) yukle(); return false; }
  try {
    uygula(Object.assign(_durum, d));
    renderer.render(sahne, kamera);
    // Kamera 53° eğik: yer derinliği 0,8 ile kısalır; dikeyde 1,25 gererek oyunun üstten (düzgün oranlı) yer düzlemine oturtulur.
    // Kök (model başlangıcı, yer) tuval merkezinin KAM_Y birim altındadır (kamera lookAt y=KAM_Y): KAM_Y × 0,6 birim aşağıda görünür.
    const kenar = 2 * YARI * olcek, yuks = kenar * 1.25;
    ctx.drawImage(tuval, cx - kenar / 2, cy - yuks / 2 - KAM_Y * 0.6 * 1.25 * olcek, kenar, yuks);
    return true;
  } catch (_) { hata = true; return false; }
}

// Düğme simgesi için küçük kare görüntü (dataURL)
function ikon() {
  if (!hazir) return null;
  try {
    uygula(Object.assign(_durum, { govdeA: -0.5, taretA: -0.5, tekerA: 0, paletFaz: 0, kararma: 0, kizil: 0, taretYok: false, taretOf: null, govdeYok: false }));
    renderer.render(sahne, kamera);
    return tuval.toDataURL('image/png');
  } catch (_) { return null; }
}

// Namlu ucunun gövde merkezine göre yerel konumu (ekran düzleminde; açı = taret ekran açısı): arac.js yedek sabit kullanır
const api = { hazir: false, yukle, ciz, ikon, namluUzun: 38.3, _durum };
window.Arac3D = api;
try {
  kur();
  api.hazir = true;
  yukle();
  Object.defineProperty(api, 'modelHazir', { get: () => hazir });
} catch (_) {
  api.hazir = false;
  api.ciz = () => false;
  api.ikon = () => null;
}
