// Hayalet Avcıları PRT3: 3B bölüm geçiş portalı (Meshy modeli www/model/portal.glb; ChatGPT görselinden Meshy ile, Blender ile 30 bin üçgen).
// Kullanıcı (12 Ara 2026): "o Portalı da daha güzel bir şekilde üretelim ... üç boyutlu ... ışıl ışıl". PRT1'in "portal yalnız kodla çizilir"
// kararını kullanıcı isteğiyle günceller. Model statiktir: yüklenince BİR KEZ gizli WebGL tuvalinde çizilir, 2D bir canvas'a (sprite) kopyalanır
// ve WebGL kaynakları bırakılır; her kare 3B çizim yapılmaz. anim-ek.js (aePortalCiz) sprite'ı yerde duran portal olarak basar.
// WebGL ya da GLB hatasında hata = true; anim-ek.js sessizce eski kod çizimine düşer. Math.random kullanılmaz.
import * as THREE from './lib/three.module.min.js';

const KENAR = 512;                    // sprite kenarı (px), şeffaf zemin
const EGIM = 22 * Math.PI / 180;      // kamera eğimi: hafif yukarıdan, kapı yüzü tam karşıdan
const PAY = 0.04;                     // kenarlarda %4 pay
// Ayna yüzeyi kestirimi: model tek ağ ("Material_0"), aynanın ayrı düğümü yok; ölçüler model kutusuna sabit oranla kestirilir.
const AYNA_RX = 0.26;                 // ayna yarıçapı X = kutu genişliğinin %26'sı
const AYNA_RY = 0.26;                 // ayna yarıçapı Y = kutu yüksekliğinin %26'sı (ekranda eğim kadar kısalır)
const AYNA_UST = 0.42;                // ayna merkezi kutunun üstünden yüksekliğin %42'si aşağıda
const METAL_EN = 0.35;                // metalness üst sınırı (ortam haritası yok; çok koyu görünmesin)

let _sprite = null, _olcu = null, hazir = false, yukleniyor = false, hata = false, _soz = null;

function modeliYukle() {
  return import('./lib/GLTFLoader.js').then(({ GLTFLoader }) => new Promise((coz, red) => {
    const yk = new GLTFLoader();
    // Deneme paketi (arac-3d.js ile aynı yol): GLB window.MODEL_PAKET içine gömülü glTF JSON olabilir
    if (window.MODEL_PAKET && window.MODEL_PAKET.portal) yk.parse(JSON.stringify(window.MODEL_PAKET.portal), '', coz, red);
    else yk.load('./model/portal.glb', coz, undefined, red);
  }));
}

function birak(kok, r) {
  try {
    kok.traverse((n) => {
      if (!n.isMesh) return;
      if (n.geometry) n.geometry.dispose();
      for (const m of [].concat(n.material)) {
        if (!m) continue;
        for (const a in m) { const d = m[a]; if (d && d.isTexture) d.dispose(); }
        m.dispose();
      }
    });
  } catch (_) { /* yoksay */ }
  try { r.dispose(); if (r.forceContextLoss) r.forceContextLoss(); } catch (_) { /* yoksay */ }
}

function spriteCiz(gltf) {
  const kok = gltf.scene;
  kok.updateMatrixWorld(true);
  const kutu = new THREE.Box3().setFromObject(kok);
  const b = kutu.getSize(new THREE.Vector3());
  // Kapı yüzü +Z'ye bakar (ölçüm: kapı/ayna kısmı X'te 1,33 geniş, Z'de 0,35 derin; ayna normali +Z), döndürme yapılmaz (rotation.y = 0).
  // Eksen sınaması kaldırıldı: yuvarlak kaide yüzünden tüm modelin X ve Z genişliği eşit (±0,69) çıkıyor, sınama yanıltıyordu.
  const mer = kutu.getCenter(new THREE.Vector3());
  kok.position.sub(mer); // kutu merkezi orijine
  kok.updateMatrixWorld(true);
  const yx = b.x / 2, yy = b.y / 2, yz = b.z / 2;

  // Ortografik kamera: önce yönü kur, kutu köşelerinin kamera uzayındaki izdüşümünden sığdır
  const R = Math.max(b.x, b.y, b.z) * 4 + 10;
  const kam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.01, R * 3);
  kam.position.set(0, R * Math.sin(EGIM), R * Math.cos(EGIM));
  kam.lookAt(0, 0, 0);
  kam.updateMatrixWorld(true);
  const ters = kam.matrixWorldInverse, v = new THREE.Vector3();
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (let i = 0; i < 8; i++) {
    v.set(i & 1 ? yx : -yx, i & 2 ? yy : -yy, i & 4 ? yz : -yz).applyMatrix4(ters);
    if (v.x < x0) x0 = v.x; if (v.x > x1) x1 = v.x;
    if (v.y < y0) y0 = v.y; if (v.y > y1) y1 = v.y;
  }
  const yari = Math.max(x1 - x0, y1 - y0) / 2 / (1 - 2 * PAY);
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  kam.left = cx - yari; kam.right = cx + yari; kam.top = cy + yari; kam.bottom = cy - yari;
  kam.updateProjectionMatrix();
  const piks = KENAR / (2 * yari);
  const ekranX = (x, y, z) => (v.set(x, y, z).applyMatrix4(ters).x - (cx - yari)) * piks;
  const ekranY = (x, y, z) => ((cy + yari) - v.set(x, y, z).applyMatrix4(ters).y) * piks;

  const tuval = document.createElement('canvas');
  const r = new THREE.WebGLRenderer({ canvas: tuval, alpha: true, antialias: true, premultipliedAlpha: true });
  try {
    if (!r.getContext()) throw new Error('WebGL yok');
    r.setPixelRatio(1);
    r.setSize(KENAR, KENAR, false);
    r.setClearColor(0x000000, 0);
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.NoToneMapping;
    const sahne = new THREE.Scene();
    sahne.add(new THREE.HemisphereLight(0xfff4ff, 0x6d5a8a, 1.7));   // yumuşak ortam
    const gunes = new THREE.DirectionalLight(0xffe2b8, 2.6);          // sıcak ana ışık (sol üst önden)
    gunes.position.set(-0.6, 1.4, 1.2).multiplyScalar(R);
    sahne.add(gunes);
    kok.traverse((n) => {
      if (!n.isMesh) return;
      for (const m of [].concat(n.material)) if (m && typeof m.metalness === 'number') m.metalness = Math.min(m.metalness, METAL_EN);
    });
    sahne.add(kok);
    r.render(sahne, kam);
    // preserveDrawingBuffer yok: çizimden hemen sonra (aynı görevde) 2D canvas'a kopyalanır
    const cv = document.createElement('canvas');
    cv.width = KENAR; cv.height = KENAR;
    cv.getContext('2d').drawImage(tuval, 0, 0);
    _sprite = cv;
    _olcu = {
      ayakX: ekranX(0, -yy, 0), ayakY: ekranY(0, -yy, 0),
      aynaX: ekranX(0, yy - AYNA_UST * b.y, 0), aynaY: ekranY(0, yy - AYNA_UST * b.y, 0),
      aynaRX: AYNA_RX * b.x * piks, aynaRY: AYNA_RY * b.y * Math.cos(EGIM) * piks,
      w: KENAR, h: KENAR,
      boy: (y1 - y0) * piks, // modelin sprite'taki yüksekliği (px): ekrandaki boy ölçeği buna göre
    };
  } finally {
    birak(kok, r);
  }
}

// İlk çağrıda modeli yükler; sonraki çağrılar aynı sözü döndürür (hata olursa yeniden denenmez)
function hazirla() {
  if (_soz) return _soz;
  yukleniyor = true;
  _soz = modeliYukle()
    .then((gltf) => { spriteCiz(gltf); hazir = true; window.dispatchEvent(new Event('portal-3d-hazir')); })
    .catch(() => { hata = true; hazir = false; _sprite = null; })
    .finally(() => { yukleniyor = false; });
  return _soz;
}

window.Portal3D = {
  hazirla,
  hazir: () => hazir && !hata && !!_sprite,
  sprite: () => _sprite,
  olcu: () => _olcu, // {ayakX, ayakY, aynaX, aynaY, aynaRX, aynaRY, w, h, boy}
  get hata() { return hata; },
  get yukleniyor() { return yukleniyor; },
};

// Ön yükleme: açılıştan ~4 sn sonra, tarayıcı boştayken
setTimeout(() => {
  if (typeof requestIdleCallback === 'function') requestIdleCallback(() => hazirla(), { timeout: 3000 });
  else hazirla();
}, 4000);
