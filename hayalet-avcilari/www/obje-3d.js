// Hayalet Avcıları BS2: döndürülebilir 3B objeler (www/model/bs-<gorsel>.glb; hangileri var: model/bs-liste.json).
// portal-3d.js deseni: three.js ve GLTFLoader tembel; gizli WebGL tuvalinde her (model, açı) için BİR KEZ 256 px sprite üretilir,
// 2D canvas'a kopyalanıp önbelleğe alınır (kare başına WebGL çizimi yok). Işık sol üstten; kamera eğimi portal/araç görünümüyle aynı.
// Model yüklenene kadar sprite() null döner; çizen (harita-yama.js) öğenin 2B resmini gösterir. Math.random yok.
import * as THREE from './lib/three.module.min.js';

const KENAR = 256, EGIM = 22 * Math.PI / 180, PAY = 0.04, METAL_EN = 0.35;
const modeller = new Set(), durum = new Map(), onbellek = new Map();
let listeSoz = null, yukleyici = null, gl = null, uretilen = 0;

function haber() { window.dispatchEvent(new Event('obje-3d-hazir')); }

function liste() {
  if (listeSoz) return listeSoz;
  listeSoz = fetch('model/bs-liste.json', { cache: 'no-store' })
    .then((r) => (r && r.ok ? r.json() : null))
    .then((j) => { for (const g of j && Array.isArray(j.modeller) ? j.modeller : []) if (typeof g === 'string') modeller.add(g); })
    .catch(() => {})
    .then(haber);
  return listeSoz;
}

function yukle(g) {
  let d = durum.get(g);
  if (d) return d;
  d = { kok: null, R: 1, hata: false };
  durum.set(g, d);
  if (!yukleyici) yukleyici = import('./lib/GLTFLoader.js').then((m) => new m.GLTFLoader());
  yukleyici
    .then((yk) => new Promise((coz, red) => yk.load('./model/bs-' + g + '.glb', coz, undefined, red)))
    .then((gltf) => {
      const ic = gltf.scene, kutu = new THREE.Box3().setFromObject(ic);
      ic.position.sub(kutu.getCenter(new THREE.Vector3())); // kutu merkezi orijine: Y ekseni çevresinde döner
      ic.traverse((n) => {
        if (!n.isMesh) return;
        for (const m of [].concat(n.material)) if (m && typeof m.metalness === 'number') m.metalness = Math.min(m.metalness, METAL_EN);
      });
      const kok = new THREE.Group();
      kok.add(ic);
      d.R = Math.max(1e-3, kutu.getSize(new THREE.Vector3()).length() / 2); // her açıda aynı boy: küre sığdırma
      d.kok = kok;
      haber();
    })
    .catch(() => { d.hata = true; });
  return d;
}

function cizici() {
  if (gl) return gl;
  const r = new THREE.WebGLRenderer({ canvas: document.createElement('canvas'), alpha: true, antialias: true, premultipliedAlpha: true });
  if (!r.getContext()) throw new Error('WebGL yok');
  r.setPixelRatio(1);
  r.setSize(KENAR, KENAR, false);
  r.setClearColor(0x000000, 0);
  r.outputColorSpace = THREE.SRGBColorSpace;
  r.toneMapping = THREE.NoToneMapping;
  const sahne = new THREE.Scene();
  sahne.add(new THREE.HemisphereLight(0xfff4ff, 0x6d5a8a, 1.6));
  const gunes = new THREE.DirectionalLight(0xffe8c8, 2.4); // sol üst önden; model döner, ışık sabit
  gunes.position.set(-0.6, 1.4, 1.2);
  sahne.add(gunes);
  gl = { r, sahne };
  return gl;
}

function ciz(d, aci) {
  const { r, sahne } = cizici();
  const yari = d.R / (1 - 2 * PAY), uz = d.R * 4 + 10;
  const kam = new THREE.OrthographicCamera(-yari, yari, yari, -yari, 0.01, uz * 3);
  kam.position.set(0, uz * Math.sin(EGIM), uz * Math.cos(EGIM));
  kam.lookAt(0, 0, 0);
  d.kok.rotation.y = -aci * Math.PI / 180;
  sahne.add(d.kok);
  try { r.render(sahne, kam); } finally { sahne.remove(d.kok); }
  // preserveDrawingBuffer yok: aynı görevde 2D canvas'a kopyalanır
  const cv = document.createElement('canvas');
  cv.width = KENAR; cv.height = KENAR;
  cv.getContext('2d').drawImage(r.domElement, 0, 0);
  uretilen++;
  return cv;
}

// (model, açı) sprite'ı: önbellekte varsa o; model hazırsa bir kez üretilir; değilse yükleme başlar ve null döner
function sprite(g, aci) {
  const a = ((Math.round(Number(aci) || 0) % 360) + 360) % 360, k = g + '@' + a;
  if (onbellek.has(k)) return onbellek.get(k);
  const d = yukle(g);
  if (!d.kok || d.hata) return null;
  let cv = null;
  try { cv = ciz(d, a); } catch (e) { d.hata = true; return null; }
  onbellek.set(k, cv);
  return cv;
}

window.Obje3D = {
  liste,
  modelVar: (g) => modeller.has(g),
  hazir: (g) => !!(durum.get(g) || {}).kok,
  sprite,
  get uretilen() { return uretilen; },
};
liste();
