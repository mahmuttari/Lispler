// Hayalet Avcıları ARC1/ARC2/ARC4/ARC6: araç 3D çizimi. Blender modelleri www/model/arac-<kod>.glb (tank, cip, vakum, robot, hover, motor, heli, zeplin, jet, hali;
// araclar/blender/arac_*.py), three.js ile gizli bir WebGL tuvaline çizilir, oradan 2D oyun tuvaline basılır (uc-avci.js ile aynı yol).
// Oyunda en çok bir araç vardır; modeller türe göre tembel yüklenir (tank açılışta).
// WebGL ya da GLB yoksa hazir=false kalır; arac.js kodla çizilmiş 2D yedeği kullanır.
import * as THREE from './lib/three.module.min.js';

const TUVAL = 384;     // gizli tuval kenarı (px). ARC2: ayrıntılı model; ekranda (≤ ~260 px) küçültülerek basılır, ince ayrıntı titremez
// ARC2: palet evresi. arac.js paletFaz'ı 3,4 px'te bir artırır (= 3,4 / 1,3 model birimi yol). Tırnak aralığı
// PALET_CEVRE / TIRNAK_SAY (araclar/blender/arac_tank.py ARC4: 2·37 + 2π·7,9, 20 tırnak); evre başına aralığın 1/3'ü kayar.
const PALET_KAT = (3.4 / 1.3) / ((2 * 37 + 2 * Math.PI * 7.9) / 20 / 3);
const KAM_Y = 18;      // kameranın baktığı yükseklik (ARC4: model uzun, namlu ve kubbe dengelensin)
// KMR3: araç kamera eğimi (rad); eski açı ARAC_E0 çizim kayması ölçeği için.
let ARAC_E = Math.atan2(100 - KAM_Y, 72);
const ARAC_E0 = Math.atan2(100 - KAM_Y, 72);
const YARI = 50;       // ortografik kamera yarı genişliği (model birimi): gövde dönerken 64 uzunluk sığar
let renderer = null, sahne = null, kamera = null, tuval = null;
// ARC6: tür başına bir model (arac-<kod>.glb): { kok, dugum, hazir, yukleniyor, hata }. Aynı sahnede durur, çizerken yalnız çizilen görünür.
const modeller = {};
let hazir = false, yukleniyor = false, hata = false;   // tank (eski sınamalar ve modelHazir bunu okur)
let _rampa = null;
// ROB2: robot bacak evresi (saf işlev; arac.js adimFaz'ı her adımda 1 artırır). Ayağın gövdeye göre ileri konumu x ∈ [-1, 1], düzgün üçgen
// (basma evresinde doğrusal = ayak yerde sabit, köşelerde yuvarlak): x = asin(k·sin(π·faz)) / asin(k). Kalça açısı asin(x·sin(gen)), yani ayak
// konumu L·x·sin(gen) doğrusal; genlik gen·sabit (hızdan bağımsız), nötr k = 0. Salınımdaki (ileri giden) bacak kalçadan `kaldir` kadar kalkar.
const ROBOT_UCGEN = 0.99, ROBOT_UCGEN_ASIN = Math.asin(ROBOT_UCGEN);
function robotBacak(faz, k, gen, kaldir) {
  const th = faz * Math.PI, x = Math.asin(ROBOT_UCGEN * Math.sin(th)) / ROBOT_UCGEN_ASIN, a = Math.asin(x * Math.sin(gen)) * k, c = Math.cos(th);
  return { s: a, d: -a, ks: kaldir * Math.max(0, c) * k, kd: kaldir * Math.max(0, -c) * k };
}

function rampaAl() {
  if (_rampa) return _rampa;
  _rampa = new THREE.DataTexture(new Uint8Array([70, 70, 70, 255, 165, 165, 165, 255, 255, 255, 255, 255]), 3, 1, THREE.RGBAFormat);
  _rampa.minFilter = THREE.NearestFilter; _rampa.magFilter = THREE.NearestFilter; _rampa.generateMipmaps = false; _rampa.needsUpdate = true;
  return _rampa;
}
const CIP_CAM = '#1c2329'; // SUR2: Işık Cipi camı koyu füme (kullanıcı: "camları koyulaştır"); yalnız arac-cip modelinin 'cam' malzemesi
function malzeme(m, kod) {
  if (m.name === 'kontur') return new THREE.MeshBasicMaterial({ color: new THREE.Color('#1b1030') });
  const t = new THREE.MeshToonMaterial({ color: m.color.clone(), gradientMap: rampaAl(), map: m.map || null }); // uçan halı: kilim dokusu korunur
  if (m.emissive && (m.emissive.r + m.emissive.g + m.emissive.b) > 0.001) { t.emissive = m.emissive.clone(); t.emissiveIntensity = Math.min(m.emissiveIntensity || 1, 2.5); }
  if (m.transparent && m.opacity < 1) { t.transparent = true; t.opacity = m.opacity; t.depthWrite = false; } // saydam camlar, duman
  if (kod === 'cip' && m.name === 'cam') { t.color.set(CIP_CAM); t.emissive.setRGB(0, 0, 0); t.emissiveIntensity = 1; } // SUR2: koyu füme, ışımasız; saydamlık kalır
  t.name = m.name; // SUR2: malzeme adı korunur (sınama 'cam'ı adıyla bulur)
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
  // KMR3: eğim oyun kamerasıyla aynı (varsayılan 55°); uzaklık eski (0,100,72) korunur.
  const R = Math.hypot(100 - KAM_Y, 72);
  ARAC_E = (window.KAMERA_ACI_DERECE || 55) * Math.PI / 180;
  kamera.position.set(0, KAM_Y + R * Math.sin(ARAC_E), R * Math.cos(ARAC_E));
  kamera.lookAt(0, KAM_Y, 0);
  kamera.updateProjectionMatrix();
  renderer.render(sahne, kamera);
  if (!renderer.getContext()) throw new Error('WebGL yok');
}

// Düğümleri ada göre bağlar (araclar/MODEL-ARACLARI.md sözleşmesi): taret/silah, namlu_ucu, egzoz, tekerlek_s<i>/d<i>, palet_*_f<i>,
// robotta bacak_s/d + kol_s/d, hoverda pervane + etek, uçanlarda pervane*
function dugumleriBul(kok, kod) {
  const dugum = { taret: null, namluUcu: null, egzoz: null, kok: null, tekS: [], tekD: [], paletS: [], paletD: [], hepsi: [], pervane: [], alev: [], yuzey: null, etek: null, bacakS: null, bacakD: null, kolS: null, kolD: null };
  kok.traverse((n) => {
    const ad = n.name || '';
    if (ad === kod) dugum.kok = n;
    if (ad === 'taret' || (ad === 'silah' && !dugum.taret)) { dugum.taret = n; dugum.tabanPos = n.position.clone(); }
    else if (ad === 'namlu_ucu') dugum.namluUcu = n;
    else if (ad === 'egzoz') dugum.egzoz = n;
    else if (/^tekerlek_s\d/.test(ad) || ad === 'tekerlek_sepet') dugum.tekS.push(n);
    else if (/^tekerlek_d\d/.test(ad)) dugum.tekD.push(n);
    else if (/^palet_s_f\d/.test(ad)) dugum.paletS[+ad.slice(-1)] = n;
    else if (/^palet_d_f\d/.test(ad)) dugum.paletD[+ad.slice(-1)] = n;
    else if (ad === 'bacak_s') { dugum.bacakS = n; dugum.bacakSy = n.position.y; }
    else if (ad === 'bacak_d') { dugum.bacakD = n; dugum.bacakDy = n.position.y; }
    else if (ad === 'kol_s') dugum.kolS = n;
    else if (ad === 'kol_d') dugum.kolD = n;
    else if (/^pervane(_s|_d|_kuyruk)?$/.test(ad)) dugum.pervane.push(n); // yalnız denetim düğümleri; pervane_gri gibi malzeme alt ağları ebeveynle döner      // hover: glTF X ekseninde; heli: dikey (Y); zeplin pervane_s/d: ileri eksen (X); pervane_kuyruk: yan eksen
    else if (/^alev_[sd]$/.test(ad)) dugum.alev.push(n);      // jet: ölçek titreşimi
    else if (ad === 'hali_yuzey') dugum.yuzey = n;            // uçan halı: dalga
    else if (ad === 'etek') dugum.etek = n;
    if (n.isMesh) { n.material = malzeme(n.material, kod); dugum.hepsi.push(n.material); } // SUR2: model adı malzemeye geçer
  });
  return dugum;
}

function yukle(kod) {
  kod = kod || 'tank';
  if (!renderer) return;
  let M = modeller[kod];
  if (M && (M.yukleniyor || M.hazir || M.hata)) return;
  if (!M) M = modeller[kod] = { kod, kok: null, dugum: null, hazir: false, yukleniyor: false, hata: false };
  M.yukleniyor = true;
  if (kod === 'tank') yukleniyor = true;
  const ad = 'arac-' + kod;
  import('./lib/GLTFLoader.js').then(({ GLTFLoader }) => {
    const yk = new GLTFLoader();
    return new Promise((coz, red) => {
      // Deneme paketi (araclar/deneme_hazirla.py): GLB'ler window.MODEL_PAKET içine gömülü glTF JSON olur
      if (window.MODEL_PAKET && window.MODEL_PAKET[ad]) yk.parse(JSON.stringify(window.MODEL_PAKET[ad]), '', coz, red);
      else yk.load('./model/' + ad + '.glb', coz, undefined, red);
    });
  }).then((gltf) => {
    M.kok = gltf.scene;
    M.dugum = dugumleriBul(M.kok, kod);
    M.kok.visible = false;
    sahne.add(M.kok);
    M.hazir = true; M.yukleniyor = false;
    if (kod === 'tank') { hazir = true; yukleniyor = false; }
    window.dispatchEvent(new Event('arac-3d-hazir'));
  }).catch(() => { M.hata = true; M.yukleniyor = false; if (kod === 'tank') { hata = true; yukleniyor = false; } });
}

// Çizim durumu: govdeA, taretA (ekran açısı, radyan; 0 = sağa), tekerA (tekerlek dönüşü), paletFaz (0..2),
// kararma (0..1 kurum), kizil (0..1 uyarı parıltısı), taretYok (taret görünmez), geriTepme (taret geri kayması, model birimi), taretOf (kopan taret: dünya ofseti {x,y,z,don}), govdeYok (yalnız taret çizilir)
// ARC6: adimFaz (robot yürüyüşü), yumrukT (robot yumruk animasyonu, 0..0,35 sn kalan), pervaneA, etekFaz, hiz, sil (silah/taret dönsün mü; robotta hayır)
const _durum = { govdeA: 0, taretA: 0, tekerA: 0, paletFaz: 0, kararma: 0, kizil: 0, taretYok: false, taretOf: null, govdeYok: false, adimFaz: 0, yumrukT: 0, pervaneA: 0, etekFaz: 0, hiz: 0, sil: true };

function uygula(d, M) {
  const dugum = M.dugum, model = M.kok;
  const kopuk = !!d.taretOf;
  model.rotation.set(0, kopuk ? 0 : -d.govdeA, 0);
  for (const c of (dugum.kok || model).children) if (c !== dugum.taret) c.visible = !d.govdeYok;
  if (dugum.taret) {
    dugum.taret.visible = !d.taretYok || kopuk;
    if (!d.sil) { /* robot: silah (yumruk) kolda; gövdeyle birlikte durur */ }
    else if (kopuk) {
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
  // robot: bacaklar ve kollar zıt fazda salınır (yalnız yürürken), yumrukta sağ kol öne savrulur
  if (dugum.bacakS || dugum.bacakD) {
    // ROB2: genlik sabit; yalnız yürüme/duruş geçişinde adimK ile 0..1 (adimK yoksa eski çağrılar: hız > 1 ise yürüyor)
    const k = d.adimK != null ? d.adimK : ((d.hiz || 0) > 1 ? 1 : 0), B = robotBacak(d.adimFaz, k, d.adimGen || 0.55, d.adimKaldir != null ? d.adimKaldir : 2);
    const gen = 1, sal = B.s;
    if (dugum.bacakS) { dugum.bacakS.rotation.z = B.s; dugum.bacakS.position.y = dugum.bacakSy + B.ks; }
    if (dugum.bacakD) { dugum.bacakD.rotation.z = B.d; dugum.bacakD.position.y = dugum.bacakDy + B.kd; }
    if (dugum.kolS) dugum.kolS.rotation.z = -sal * gen * 0.8;
    if (dugum.kolD) dugum.kolD.rotation.z = sal * gen * 0.8 - Math.sin(Math.min(1, (d.yumrukT || 0) / 0.35) * Math.PI) * 1.2;
  }
  for (const pv of dugum.pervane) { // düğüm yoksa sessizce atlanır
    const ad = pv.name, a = d.pervaneA || 0;
    if (ad === 'pervane_kuyruk') { if (M.kod === 'heli') pv.rotation.z = a * 1.3; else pv.rotation.x = a * 1.3; }
    else if (M.kod === 'hover' || M.kod === 'zeplin') pv.rotation.x = a;
    else pv.rotation.y = a;
  }
  if (dugum.etek) { const k = 1 + 0.03 * Math.sin(d.etekFaz || 0); dugum.etek.scale.set(k, 1 + 0.06 * Math.sin((d.etekFaz || 0) * 1.7 + 1), k); }
  for (let i = 0; i < dugum.alev.length; i++) { const k = 0.8 + 0.35 * Math.abs(Math.sin((d.pervaneA || 0) * 0.9 + i * 1.7)); dugum.alev[i].scale.set(0.85 + 0.15 * k, 0.5 + 1.1 * k, 0.85 + 0.15 * k); } // alev boyu glTF Y (aşağı) ekseninde
  if (dugum.yuzey) { const f = d.etekFaz || 0; dugum.yuzey.rotation.x = 0.06 * Math.sin(f); dugum.yuzey.rotation.z = 0.05 * Math.sin(f * 0.8 + 1.3); }
  if (typeof window.susAracBoya === "function") window.susAracBoya(dugum.hepsi); // AVS1: oyuncunun seçtiği araç boyası (avci-sus.js)
  for (const m of dugum.hepsi) {
    if (!m.userData.taban) continue;
    const k = 1 - 0.55 * Math.min(1, d.kararma);
    m.color.copy(m.userData.taban).multiplyScalar(k);
    m.emissive.copy(m.userData.emTaban);
    if (d.kizil > 0) { m.emissive.setRGB(0.55, 0.05, 0.0); m.emissiveIntensity = d.kizil * 0.6; } else m.emissiveIntensity = m.userData.emGuc;
  }
}

function modelGoster(kod) {
  for (const k in modeller) if (modeller[k].kok) modeller[k].kok.visible = k === kod;
}

// ctx'e (cx, cy) ground merkezli, olcek = piksel / model birimi. Çizilirse true. kod: araç türü (varsayılan tank)
function ciz(ctx, cx, cy, olcek, d, kod) {
  kod = kod || 'tank';
  const M = modeller[kod];
  if (!M || !M.hazir || M.hata) { if (!M || (!M.yukleniyor && !M.hata)) yukle(kod); return false; }
  try {
    modelGoster(kod);
    uygula(Object.assign(_durum, { adimFaz: 0, adimK: null, adimGen: 0, adimKaldir: null, yumrukT: 0, pervaneA: 0, etekFaz: 0, hiz: 0, sil: true }, d), M);
    renderer.render(sahne, kamera);
    // KMR3: kamera ARAC_E eğik; dikeyde 1,25 germe oyunun üstten (düzgün oranlı) yer düzlemine oturtur.
    // Kök (model başlangıcı, yer) tuval merkezinin KAM_Y birim altındadır (kamera lookAt y=KAM_Y): kayma cos(e) ile ölçeklenir.
    const kenar = 2 * YARI * olcek, yuks = kenar * 1.25;
    ctx.drawImage(tuval, cx - kenar / 2, cy - yuks / 2 - KAM_Y * 0.6 * Math.cos(ARAC_E) / Math.cos(ARAC_E0) * 1.25 * olcek, kenar, yuks);
    return true;
  } catch (_) { M.hata = true; if (kod === 'tank') hata = true; return false; }
}

// Düğme simgesi için küçük kare görüntü (dataURL)
function ikon(kod) {
  kod = kod || 'tank';
  const M = modeller[kod];
  if (!M || !M.hazir) { if (!M || (!M.yukleniyor && !M.hata)) yukle(kod); return null; }
  try {
    modelGoster(kod);
    uygula(Object.assign(_durum, { govdeA: -0.5, taretA: -0.5, tekerA: 0, paletFaz: 0, kararma: 0, kizil: 0, taretYok: false, taretOf: null, govdeYok: false, adimFaz: 0, yumrukT: 0, pervaneA: 0, etekFaz: 0, hiz: 0, sil: true }), M);
    renderer.render(sahne, kamera);
    return tuval.toDataURL('image/png');
  } catch (_) { return null; }
}

// Namlu ucunun gövde merkezine göre yerel konumu (ekran düzleminde; açı = taret ekran açısı): arac.js yedek sabit kullanır
const api = { hazir: false, yukle, ciz, ikon, robotBacak, namluUzun: 38.3, _durum, modeller, hazirMi: (kod) => !!(modeller[kod || 'tank'] && modeller[kod || 'tank'].hazir) };
window.Arac3D = api;
try {
  kur();
  api.hazir = true;
  yukle('tank');
  Object.defineProperty(api, 'modelHazir', { get: () => hazir });
} catch (_) {
  api.hazir = false;
  api.ciz = () => false;
  api.ikon = () => null;
}
