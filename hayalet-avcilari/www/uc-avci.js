// Hayalet Avcıları: kodla kurulan gerçek 3D avcılar (three.js, UC-BOYUT.md).
// Tek gizli WebGL tuvali; her avcı sırayla buraya çizilir ve hemen ctx.drawImage ile 2D tuvale basılır.
import * as THREE from './lib/three.module.min.js';
import { ulkeBotNo, ulkeBotKodu } from './uc-ulke-bot.js';
import { ulkeAksesuarKur } from './uc-ulke-aksesuar.js';
import { avciZirhKurucu, kemikKutusu, govdeKutusu, zirhBirak, AVCI_ZIRH_GLB, zirhGlbDurum, zirhGlbBekle } from './uc-avci-zirh.js'; // AZR2, AZR3
import { POZ_TABLO, pozCanlilik, BEKLEME, beklemeSec } from './poz-tablo.js'; // POZ1, BKL1

const BOY = 100; // model dünya birimi: ayak 0, baş tepesi ~100 (kostüm tacı taşabilir)
// ATL1 (7 Aralık 2026, "doğrudan WebGL ve atlasa başla"): duruşlar derleme zamanında atlasa yazılır (araclar/avci_atlas.mjs, www/avci-atlas.js,
// www/gorsel/atlas). Bayrak: URL ?atlas=1 ya da localStorage hayaletAvcilariAtlas === "1"; ?atlas=0 ezer; varsayılan KAPALI (kapalıyken
// avci-atlas.js bile indirilmez, davranış eskisi gibi). Açıkken atlası olan (model, silah) duruşları atlastan basılır; three.js çizici bağlamı
// (renderer) ilk gerçek ihtiyaçta kurulur (atlası olmayan duruş, menü önizlemesi), oyun için hiç kurulmayabilir.
function atlasBayrakOku() {
  try {
    const q = new URLSearchParams(location.search).get("atlas");
    if (q === "0") return false;
    if (q === "1") return true;
  } catch (_) { /* sessiz */ }
  try { return localStorage.getItem("hayaletAvcilariAtlas") === "1"; } catch (_) { return false; }
}
let _atlasAcik = atlasBayrakOku();
let _atlas = null; // avci-atlas.js atlasKur() nesnesi (yüklenince)
let _renderHata = false;
let hazir = false;
let kapali = false;
let renderer = null;
let sahne = null;
let kamera = null;
let aktifRig = null;
let tuval = null;
let tuvalBoyut = 0;
const rigler = new Map();
const durumlar = new Map();
let _kareSayac = 0; // oyun karesi sayacı (kareBitti ile artar); önbellek tazeleme sıklığı buna bakar

// Toon rampası: 3 kademeli (NearestFilter). Bütün gövde parçaları paylaşır.
let _rampa = null;
function rampaAl() {
  if (_rampa) return _rampa;
  _rampa = new THREE.DataTexture(new Uint8Array([70, 70, 70, 255, 165, 165, 165, 255, 255, 255, 255, 255]), 3, 1, THREE.RGBAFormat);
  _rampa.minFilter = THREE.NearestFilter;
  _rampa.magFilter = THREE.NearestFilter;
  _rampa.generateMipmaps = false;
  _rampa.needsUpdate = true;
  return _rampa;
}
// Malzemeler renge göre önbellekte: toon gövde + dark kontur (ters kabuk). emisyon verilirse parlayan çekirdek/göz.
const _malzemeOnbellek = new Map();
function toonMalzeme(renk, emisyon) {
  const anahtar = `${renk}|${emisyon || ""}`;
  let m = _malzemeOnbellek.get(anahtar);
  if (m) return m;
  m = new THREE.MeshToonMaterial({ color: new THREE.Color(renk), gradientMap: rampaAl() });
  if (emisyon) { m.emissive = new THREE.Color(emisyon); m.emissiveIntensity = 1; }
  _malzemeOnbellek.set(anahtar, m);
  return m;
}
// Yuvarlatılmış kutu: BoxGeometry köşeleri iç kutuya çekilip yarıçap kadar dışa itilir; geometri önbellekte.
const _geoOnbellek = new Map();
function yuvarlakGeo(w, h, d, oran = 0.24, parca = 3) {
  const r = Math.max(0.02, Math.min(w, h, d) * Math.min(0.5, oran));
  const anahtar = `${w.toFixed(2)}|${h.toFixed(2)}|${d.toFixed(2)}|${r.toFixed(2)}|${parca}`;
  let g = _geoOnbellek.get(anahtar);
  if (g) return g;
  g = new THREE.BoxGeometry(w, h, d, parca, parca, parca);
  const konum = g.attributes.position;
  const ix = Math.max(0, w / 2 - r), iy = Math.max(0, h / 2 - r), iz = Math.max(0, d / 2 - r);
  const v = new THREE.Vector3(), c = new THREE.Vector3(), yon = new THREE.Vector3();
  for (let i = 0; i < konum.count; i++) {
    v.fromBufferAttribute(konum, i);
    c.set(
      Math.max(-ix, Math.min(ix, v.x)),
      Math.max(-iy, Math.min(iy, v.y)),
      Math.max(-iz, Math.min(iz, v.z)),
    );
    yon.copy(v).sub(c);
    const uzun = yon.length();
    if (uzun > 1e-6) {
      yon.multiplyScalar(r / uzun);
      konum.setXYZ(i, c.x + yon.x, c.y + yon.y, c.z + yon.z);
    }
  }
  g.computeVertexNormals();
  g.computeBoundingSphere();
  g.userData.kutuIc = [ix, iy, iz, r]; // yuvarlak kutu = iç kutu + r yarıçaplı küre (sıkı zemin sınırı için)
  _geoOnbellek.set(anahtar, g);
  return g;
}
function kutu(w, h, d, renk, x = 0, y = 0, z = 0, emisyon) {
  const m = new THREE.Mesh(yuvarlakGeo(w, h, d), toonMalzeme(renk, emisyon));
  m.position.set(x, y, z);
  return m;
}
// Küre, silindir ve koni parçaları (Kornet'in bulut gövdesi, çivi başları, asa sarmalı, pelerin dili).
const _geoKure = new Map();
function kureGeo(r) {
  const k = r.toFixed(2);
  let g = _geoKure.get(k);
  if (!g) { g = new THREE.SphereGeometry(r, 16, 12); _geoKure.set(k, g); }
  return g;
}
function kure(r, renk, x = 0, y = 0, z = 0, emisyon) {
  const m = new THREE.Mesh(kureGeo(r), toonMalzeme(renk, emisyon));
  m.position.set(x, y, z);
  return m;
}
const _geoSilindir = new Map();
function silindirGeo(ust, alt, h, kenar = 12) {
  const k = `${ust.toFixed(2)}|${alt.toFixed(2)}|${h.toFixed(2)}|${kenar}`;
  let g = _geoSilindir.get(k);
  if (!g) { g = new THREE.CylinderGeometry(ust, alt, h, kenar); _geoSilindir.set(k, g); }
  return g;
}
function silindir(ust, alt, h, renk, x = 0, y = 0, z = 0, emisyon) {
  const m = new THREE.Mesh(silindirGeo(ust, alt, h), toonMalzeme(renk, emisyon));
  m.position.set(x, y, z);
  return m;
}
const _geoKoni = new Map();
function koniGeo(r, h, kenar = 8) {
  const k = `${r.toFixed(2)}|${h.toFixed(2)}|${kenar}`;
  let g = _geoKoni.get(k);
  if (!g) { g = new THREE.ConeGeometry(r, h, kenar); _geoKoni.set(k, g); }
  return g;
}
function koni(r, h, renk, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(koniGeo(r, h), toonMalzeme(renk));
  m.position.set(x, y, z);
  return m;
}
// Işık saçan malzeme (Kenit'in gözleri, Kornet'in kristali): toon gölgesi almaz, her zaman parlak kalır.
const _parlakOnbellek = new Map();
function parlakMalzeme(renk) {
  let m = _parlakOnbellek.get(renk);
  if (!m) { m = new THREE.MeshBasicMaterial({ color: new THREE.Color(renk) }); _parlakOnbellek.set(renk, m); }
  return m;
}
function parlak(w, h, d, renk, x = 0, y = 0, z = 0) {
  const g = new THREE.BoxGeometry(w, h, d);
  const m = new THREE.Mesh(g, parlakMalzeme(renk));
  m.position.set(x, y, z);
  return m;
}
// Ters kabuk kontur: aynı geometri, arka yüz, hafif büyük ve koyu.
let _konturMalzeme = null;
function konturla(mesh, kalinlik = 1.06) {
  if (!_konturMalzeme) _konturMalzeme = new THREE.MeshBasicMaterial({ color: new THREE.Color("#1b1030"), side: THREE.BackSide });
  const k = new THREE.Mesh(mesh.geometry, _konturMalzeme);
  k.scale.setScalar(kalinlik);
  mesh.add(k);
  return mesh;
}
function grup(x = 0, y = 0, z = 0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  return g;
}
// Renk yardımcıları (açık omuzluk, koyu kol, açık taban)
function hexRgb(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function karistir(a, b, t) {
  const x = hexRgb(a), y = hexRgb(b);
  return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, "0")).join("");
}
function acik(h, t = 0.45) { return karistir(h, "#ffffff", t); }
function koyu(h, t = 0.22) { return karistir(h, "#000000", t); }
// KMR3: kartlar/önizleme eski 47,29°'de kalır; oyun kamerası 55°.
const KART_ACI_DERECE = Math.atan2(110 - 45, 60) * 180 / Math.PI;
const KAMERA_ACI_DERECE = 55;
const KAMERA_BAKIS_Y = 45;
const KAMERA_UZAKLIK = Math.hypot(110 - 45, 60);
// KMR3: ?aci=47 → kart açısı (eski görünüm); oturumda bir kez okunur.
const OYUN_ACI_DERECE = (() => {
  try {
    const p = new URLSearchParams(location.search);
    return p.get("aci") === "47" ? KART_ACI_DERECE : KAMERA_ACI_DERECE;
  } catch (e) { return KAMERA_ACI_DERECE; }
})();
window.KAMERA_ACI_DERECE = OYUN_ACI_DERECE;
let _kameraAci = null;
// KMR3: kamerayı verilen eğim açısına kur (aynı bakış noktası, aynı uzaklık).
function kameraAci(derece) {
  if (!kamera || _kameraAci === derece) return;
  const e = derece * Math.PI / 180;
  kamera.position.set(0, KAMERA_BAKIS_Y + KAMERA_UZAKLIK * Math.sin(e), KAMERA_UZAKLIK * Math.cos(e));
  kamera.lookAt(0, KAMERA_BAKIS_Y, 0);
  kamera.updateMatrixWorld();
  _kameraAci = derece;
}
function kameraKur() {
  kamera = new THREE.OrthographicCamera(-52.5, 52.5, 52.5, -52.5, 0.1, 600);
  _kameraAci = null;
  kameraAci(OYUN_ACI_DERECE);
  kamera.updateProjectionMatrix();
}

function kur() {
  tuvalBoyut = 0;
  tuval = document.createElement("canvas");
  renderer = new THREE.WebGLRenderer({
    canvas: tuval, alpha: true, antialias: true, premultipliedAlpha: true, preserveDrawingBuffer: true,
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setPixelRatio(1);
  renderer.setSize(16, 16, false);
  sahne = new THREE.Scene();
  sahne.add(new THREE.HemisphereLight(0xffffff, 0x6b7280, 2.0));
  const gunes = new THREE.DirectionalLight(0xffffff, 2.0);
  gunes.position.set(-80, 140, 90); // sol üstten yumuşak
  sahne.add(gunes);
  kameraKur();
  // WebGL gerçekten çalışıyor mu: küçük bir deneme çizimi
  renderer.render(sahne, kamera);
  if (!renderer.getContext()) throw new Error("WebGL yok");
}

// ATL1: çizici (WebGL bağlamı, sahne, kamera) tembel kurulur; atlas açıkken oyun için hiç gerekmeyebilir.
let _renderNeden = null; // çizicinin kurulmasına yol açan ilk iş (ölçüm/sınama): onizleme | pisirme | isinma | adim | arac
function rendererGerek(neden) {
  if (renderer) return true;
  if (kapali || _renderHata) return false;
  try { _renderNeden = neden || "pisirme"; kur(); return true; } catch (e) {
    _renderHata = true; renderer = null;
    try { window.__ucAvciHata = String((e && (e.message || e)) || "bilinmiyor").slice(0, 300); } catch (_) { /* sessiz */ }
    return false;
  }
}

// Kinkin'in enerji tabancası (gümüş gövde, camgöbeği parlayan çekirdek). Namlu yerel -Y yönünde;
// kol nişanda -Y'yi +Z'ye çevirdiği için silah ileri (baktığı yön) bakar. Boy yaklaşık baş genişliği.
function kinkinSilahKur() {
  // Hedef görünüm gorsel/s3-kinkin.webp: tombul gümüş gövde, kalın namlu kovanı, önde camgöbeği mercek,
  // yanlarda parlayan pencere, koyu gri eğik kabza. Yerel +Z nişanda yukarı, -Z aşağıdır (kabza oraya iner).
  const g = grup();
  const gumus = "#c3ccd8", gri = "#8590a1", koyuGri = "#4b5262";
  yapi()
    .ekle(YG.kutu(5.6, 7.5, 13, 0.4, 2), koyuGri, 0, -0.6, -3, { r: [0.3, 0, 0], kontur: 0.8 })   // kabza (el içinde)
    .ekle(YG.kutu(7, 17, 8.4, 0.4, 2), gumus, 0, -10.5, 4.6)                                         // gövde
    .ekle(YG.kutu(6, 4, 7.4, 0.4, 2), gri, 0, -1.4, 4.8, { kontur: 0 })                            // arka kapak
    .ekle(YG.kutu(2.2, 6.5, 2, 0.4, 1), gri, 0, -7.5, -0.4, { kontur: 0 })                           // tetik korkuluğu
    .ekle(YG.silindir(1, 1, 12), gumus, 0, -20, 4.6, { s: [5.2, 8, 5.2] })                           // namlu kovanı
    .ekle(YG.silindir(1, 1, 12), gri, 0, -24.4, 4.6, { s: [5.7, 2.2, 5.7] })                         // namlu bileziği
    .bitir(g);
  const isik = yapi()
    .ekle(YG.kutu(7.7, 7, 3.4, 0.35, 1), "#22d3ee", 0, -10.5, 5, { kontur: 0 })                      // yan pencereler
    .ekle(YG.kutu(3, 11, 1.6, 0.35, 1), "#22d3ee", 0, -10.5, 8.4, { kontur: 0 })                     // üstte parlayan şerit
    .ekle(YG.silindir(1, 1, 12), "#67e8f9", 0, -25.4, 4.6, { s: [4.1, 0.9, 4.1], kontur: 0 })        // ön mercek
    .bitir(g, 1, _isikMalzemeAl());
  isik.name = "isik";
  const namlu = new THREE.Object3D();
  namlu.position.set(0, -27, 4.6);
  g.add(namlu);
  return { grup: g, namlu };
}
// Mağaza silahları: avcının kendi silahının yerine sağ elde görünür; bazuka omuzda taşınır. Namlu hep yerel -Y'de.
function baloncukSilahKur() {
  const g = grup();
  g.add(konturla(kutu(9, 20, 11, "#2563eb", 0, -10, 0), 1.06));    // iri oyuncak gövde
  g.add(kutu(8, 11, 9, "#1e3a8a", 0, 1, -1));                      // kabza
  g.add(kutu(3, 16, 12, "#93c5fd", 0, -10, 0));                    // açık şerit
  const agiz = silindir(7.5, 7.5, 5, "#93c5fd", 0, -21, 0);        // baloncuk ağzı halkası
  agiz.rotation.x = Math.PI / 2;
  g.add(konturla(agiz, 1.05));
  g.add(kure(3.2, "#bfdbfe", 0, -26, 0));
  g.add(kure(2.2, "#dbeafe", 3.6, -29, 2));
  const namlu = new THREE.Object3D();
  namlu.position.set(0, -31, 0);
  g.add(namlu);
  return { grup: g, namlu };
}
function lazerSilahKur() {
  const g = grup();
  g.add(konturla(kutu(5, 25, 6, "#dc2626", 0, -12, 0), 1.05));     // ince uzun gövde
  g.add(kutu(6, 10, 7, "#7f1d1d", 0, 1, -1));                      // kabza
  g.add(kutu(2.4, 18, 2.4, "#fca5a5", 0, -12, 0));                 // parlak çizgi
  g.add(kutu(6, 3, 7, "#fecaca", 0, -24, 0));                      // namlu ucu
  const namlu = new THREE.Object3D();
  namlu.position.set(0, -27, 0);
  g.add(namlu);
  return { grup: g, namlu };
}
function yesilSilahKur() {
  const g = grup();
  g.add(konturla(kutu(11, 9, 9, "#166534", 0, -2, 0), 1.05));      // gövde
  g.add(kutu(6, 9, 6, "#111827", 0, 5, -1));                       // siyah kabza
  for (const x of [-3.2, 3.2]) g.add(konturla(silindir(2.6, 2.6, 20, "#16a34a", x, -14, 0), 1.05)); // çift namlu
  g.add(kutu(9, 2.4, 8, "#4ade80", 0, -8, 0));                     // parlak bant
  const namlu = new THREE.Object3D();
  namlu.position.set(0, -26, 0);
  g.add(namlu);
  return { grup: g, namlu };
}
function pompaliSilahKur() {
  const g = grup();
  g.add(konturla(kutu(10, 13, 9, "#7dd3fc", 0, -6, 0), 1.06));     // açık mavi kısa gövde
  g.add(kutu(7, 9, 8, "#0c4a6e", 0, 5, -1));                       // kabza
  g.add(konturla(kutu(5, 22, 5, "#ea580c", 0, -18, 0), 1.05));     // turuncu namlu
  g.add(kutu(9, 3, 8, "#bae6fd", 0, -11, 0));                      // pompa kolu
  const namlu = new THREE.Object3D();
  namlu.position.set(0, -30, 0);
  g.add(namlu);
  return { grup: g, namlu };
}
function bazukaSilahKur() {
  const ic = grup();
  ic.add(konturla(silindir(6.5, 8, 36, "#111827", 0, -12, 0), 1.04)); // kalın boru
  for (let i = 0; i < 4; i++) ic.add(silindir(7.4, 7.4, 2.6, "#fafafa", 0, -2 - i * 8, 0)); // beyaz çizgiler
  ic.add(kutu(6, 10, 7, "#111827", 0, 6, -5));                     // omuz kabzası
  ic.add(kutu(5, 6, 6, "#334155", 0, -1, 6));                      // alt tutamak
  ic.add(silindir(3, 8, 4, "#0f172a", 0, -31, 0));                 // namlu ağzı
  const namlu = new THREE.Object3D();
  namlu.position.set(0, -33, 0);
  ic.add(namlu);
  const g = grup();
  g.add(ic);
  g.position.set(0, 14, 0); // nişanda omuza yaslanır
  return { grup: g, namlu, dinlen: -1.35, nisan: 0, omuzda: true };
}
// ===== SLH1: temel silahlar Blender'da modellenmiş GLB'lerden gelir (araclar/blender/silah_*.py → www/model/silah-<ad>.glb) =====
// Yükleme tembel (ilk ihtiyaçta GLTFLoader ve dosya); GLB gelene ya da hiç gelmezse yukarıdaki kodla kurulu silah yedek kalır.
// GLB gelince o silahı tutan iskeletler yerinde değişir ve o silaha ait pişmiş duruşlar atılır (yeniden pişer).
// Model uzayı: namlu +X, yukarı +Z (Blender; glTF'de +X, +Y), tutma yeri başlangıç noktasında, 1 birim = 1 oyun birimi.
// Oyunda namlu yerel -Y, yukarı +Z: (x, y, z)_glTF → (-z, -x, y)_oyun.
const GLB_SILAH = {
  // namlu: [namlu ekseninde uç, yükseklik]; modelde 'namlu_ucu' düğümü varsa o kullanılır, bunlar düğüm yoksa yedektir (NML1)
  baloncuk: { namlu: [22.7, 3] },
  lazer: { namlu: [34, 4] },
  yesil: { namlu: [29.05, 3.4] },
  pompali: { namlu: [29.05, 4.2] },
  bazuka: { namlu: [39.45, 0] },
};
// ===== NML1: namlu ucu =====
// Mermi ve namlu alevi silahın görünen ucundan çıkar. Kodla kurulan silahlarda namlu noktası elle yazılmış bir tahmindi
// (silahtan 3-8 birim önde ya da geride); burada silah geometrisinin namlu hattındaki ilk yüzeyine oturtulur (ışın), hat
// geometriye değmezse (çatal gibi) namlu eksenindeki en uç köşeye. GLB silahlarda modelin 'namlu_ucu' düğümü kullanılır.
const _ucIsin = new THREE.Raycaster();
const _ucV = new THREE.Vector3();
function silahUcuBul(s) {
  if (!s || !s.grup || !s.namlu || s.ucBulundu) return s;
  s.ucBulundu = true;
  const g = s.grup, n = s.namlu;
  g.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(g.matrixWorld).invert();
  const yerel = n.getWorldPosition(new THREE.Vector3()).applyMatrix4(inv); // silah grubu çerçevesi
  const ek = [yerel.x, yerel.y, yerel.z];
  const e = ek.map(Math.abs).indexOf(Math.max(...ek.map(Math.abs)));
  const isr = Math.sign(ek[e]) || 1;
  const yan = [(e + 1) % 3, (e + 2) % 3];
  // 1) ışın: namlu hattının önünden silaha doğru
  const bas = [ek[0], ek[1], ek[2]];
  bas[e] = isr * (Math.abs(ek[e]) + 40);
  const yon = [0, 0, 0]; yon[e] = -isr;
  _ucIsin.set(new THREE.Vector3(...bas).applyMatrix4(g.matrixWorld),
    new THREE.Vector3(...yon).transformDirection(g.matrixWorld));
  _ucIsin.far = 400;
  let uc = -Infinity;
  for (const h of _ucIsin.intersectObject(g, true)) {
    if (h.object.userData.sus !== undefined) continue;
    uc = h.point.clone().applyMatrix4(inv).getComponent(e) * isr;
    break;
  }
  // 2) hattın 4 birim çevresindeki en uç köşe: çift namlu gibi hat iki namlunun arasından geçince ışın geride bir yüzeye
  // çarpar; köşe taraması namlu ağızlarını yakalar. İkisinden öndeki alınır.
  let enKose = -Infinity;
  const v = new THREE.Vector3();
  g.traverse((m) => {
    if (!m.isMesh || m.userData.sus !== undefined || !m.geometry.attributes.position) return;
    const pos = m.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld).applyMatrix4(inv);
      const a = [v.x, v.y, v.z];
      if (Math.hypot(a[yan[0]] - ek[yan[0]], a[yan[1]] - ek[yan[1]]) > 4) continue;
      if (a[e] * isr > enKose) enKose = a[e] * isr;
    }
  });
  uc = Math.max(uc, enKose);
  const nokta = Number.isFinite(uc) ? new THREE.Vector3().setComponent(e, uc * isr) : null;
  if (!nokta) return s; // geometri yok: elle yazılan nokta kalır
  const yeni = [ek[0], ek[1], ek[2]];
  yeni[e] = nokta.getComponent(e);
  _ucV.set(yeni[0], yeni[1], yeni[2]).applyMatrix4(g.matrixWorld);
  if (n.parent) n.parent.worldToLocal(_ucV);
  n.position.copy(_ucV);
  return s;
}
// Efsane süsü (namlu ucundaki parlama küreleri): namlu noktası değişince (GLB geldi) süsler yeniden hizalanır.
function susHizala(s) {
  const n = s.namlu;
  for (const c of s.grup.children) if (c.userData.sus !== undefined) c.position.set(c.position.x, n.position.y - c.userData.sus, n.position.z);
}
const _glbModel = new Map();    // anahtar -> hazır model (şablon) | null (yüklenemedi)
const _glbBekleyen = new Map(); // anahtar -> Promise
const _glbSilahlar = [];        // {s, anahtar, yedek, uygulandi}: yerinde değiştirilebilen silah nesneleri
let _glbYukleyici = null;
function glbMalzeme(m) {
  if (m.name === "kontur") return new THREE.MeshBasicMaterial({ color: new THREE.Color("#1b1030") });
  const t = new THREE.MeshToonMaterial({ color: m.color.clone(), gradientMap: rampaAl() });
  if (m.emissive && (m.emissive.r + m.emissive.g + m.emissive.b) > 0.001) {
    t.emissive = m.emissive.clone();
    t.emissiveIntensity = Math.min(m.emissiveIntensity || 1, 2.5);
  }
  if (m.transparent || m.opacity < 1) { t.transparent = true; t.opacity = m.opacity; t.depthWrite = false; }
  return t;
}
function glbHazirla(sahne) {
  const kok = new THREE.Group();
  sahne.traverse((n) => {
    if (n.isMesh) {
      n.material = glbMalzeme(n.material);
      n.renderOrder = n.material.transparent ? 2 : 0;
    }
  });
  // glTF (x, y, z) → oyun (-z, -x, y)
  kok.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(
    new THREE.Vector3(0, -1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(-1, 0, 0)));
  kok.add(sahne);
  return kok;
}
function glbYukle(anahtar) {
  if (_glbModel.has(anahtar) || _glbBekleyen.has(anahtar)) return;
  const p = import("./lib/GLTFLoader.js").then(({ GLTFLoader }) => {
    if (!_glbYukleyici) _glbYukleyici = new GLTFLoader();
    return new Promise((coz, red) => _glbYukleyici.load(`./model/silah-${anahtar}.glb`, coz, undefined, red));
  }).then((gltf) => {
    _glbModel.set(anahtar, glbHazirla(gltf.scene));
    glbDegistir(anahtar);
  }).catch(() => {
    _glbModel.set(anahtar, null); // yedek (kodla kurulu silah) kalır
  });
  _glbBekleyen.set(anahtar, p);
}
function glbUygula(kayit) {
  const m = _glbModel.get(kayit.anahtar);
  if (!m || kayit.uygulandi) return false;
  kayit.uygulandi = true;
  const { s } = kayit;
  for (const c of kayit.yedek) if (c.parent) c.parent.remove(c);
  const kopya = m.clone(true);
  kopya.name = "glbSilah";
  s.grup.add(kopya);
  // NML1: namlu ucu = modelin 'namlu_ucu' düğümü (Blender'da boş nesne); düğüm yoksa sabit nokta, sonra geometriden bulunur
  s.grup.updateWorldMatrix(true, true);
  const dugum = kopya.getObjectByName("namlu_ucu");
  if (s.namlu.parent) s.namlu.parent.remove(s.namlu);
  s.grup.add(s.namlu);
  if (dugum) {
    const v = dugum.getWorldPosition(new THREE.Vector3());
    dugum.removeFromParent();
    s.grup.worldToLocal(v);
    s.namlu.position.copy(v);
    s.ucBulundu = true;
  } else {
    const [nx, nz] = GLB_SILAH[kayit.anahtar].namlu;
    s.namlu.position.set(0, -nx, nz);
    s.ucBulundu = false;
    silahUcuBul(s);
  }
  susHizala(s);
  if (kayit.kar) karSilahDuzelt(s, kayit.kar);
  return true;
}
// SLH2: karakter imza silahı GLB'si geldi: kod yedeğinin (asa, yay…) dünya açısı, ok ve ölçeği bırakılır; GLB, mağaza silahları gibi
// namlu önde, tutma yeri elde durur. Yedekle kurulmuş iskeletlerin kayıtları (silahDunya/silahAci/silahOk) yerinde temizlenir.
// GUL2 (4 Aralık 2026, "elinde oku tabanca gibi tutuyor"): yay tabanca gibi tutulmaz. Dinlenirken ve nişanda yay dikey durur
// (namlu ekseni yatay: dünya açısı 0, kol dönüşü telafi edilir); GLB'nin 'ok' düğümü (ayrı ok) yalnız nişanda ve atışta görünür.
// dunya: namlunun yatayla açısı (radyan; nişanda Kinkin'in silahı kadar kalkık); yan: dinlenirken namlunun karakterin sağına dönüşü
// (yayın yüzü öne döner, önden bakınca kavisi görünür; nişanda 0)
// OKC1: egim = nişanda yayın üst ucunun dışa yatması (önden ve arkadan bakınca yay ince çizgiye dönüşmesin); yay avuçta durur (elde y = -avuc)
const KAR_TUTUS = { gul: { dunya: { dinlen: 0.12, nisan: 0.3, yan: 1.1, egim: 0.7, avuc: 10 }, ok: true } };
function karSilahDuzelt(s, charKey) {
  const tutus = KAR_TUTUS[charKey] || null;
  const okDugum = tutus && tutus.ok ? s.grup.getObjectByName("ok") || null : null;
  s.silahDunya = tutus ? tutus.dunya : null; s.dinlen = undefined; s.nisan = undefined; s.ok = okDugum;
  s.grup.scale.setScalar(1);
  s.grup.position.set(0, tutus ? -(tutus.dunya.avuc || 0) : 0, 0);
  for (const r of rigler.values()) {
    if (r.silahGrup !== s.grup) continue;
    r.silahDunya = s.silahDunya; r.silahAci = null; r.silahOk = okDugum;
    r.silahGrup.rotation.set(0, 0, 0);
  }
}
// Karakterin imza silahı (Blender GLB: www/model/silah-k-<karakter>.glb). Yedek: kodla kurulmuş eski silah.
const GLB_KAR = ["kinkin", "veryi", "kornet", "mark", "kent", "ponko", "gul", "rani", "beti", "fanatik", "silsen", "sercin"];
function karSilahGlb(charKey, s) {
  if (!s || !GLB_KAR.includes(charKey)) return s;
  s.grup.userData.karKey = charKey;
  glbBagla(s, "k-" + charKey, charKey);
  return s;
}
function glbDegistir(anahtar) {
  // GLB şimdi geldi: bu silahı tutan iskeletler değişir, o silaha (ve ondan türeyen efsane silaha) ait pişmiş duruşlar atılır
  const anahtarlar = new Set(), karlar = new Set();
  for (const k of _glbSilahlar) {
    if (k.anahtar === anahtar && glbUygula(k)) {
      if (k.kar) karlar.add(k.kar);
      else { anahtarlar.add(k.s.grup.userData.gunKey || anahtar); anahtarlar.add(anahtar); }
    }
  }
  if (!anahtarlar.size && !karlar.size) return;
  const eslesir = (kar, gun) => (!gun && karlar.has(kar)) || (anahtarlar.size && anahtarlar.has(gun));
  for (const [ak, v] of [..._onbellek]) if (eslesir(v.charKey, zirhAyir(v.gunKey).gun)) onbellekSil(ak, v, true); // AZR2: zırhlı duruşlar da
  for (const g of [..._isinmaBasladi]) { const a = g.split("|"); if (eslesir(a[0], zirhAyir(a[2]).gun)) _isinmaBasladi.delete(g); }
}
function glbBagla(s, anahtar, kar) {
  const kayit = { s, anahtar, kar: kar || "", yedek: s.grup.children.filter((c) => c !== s.namlu), uygulandi: false };
  _glbSilahlar.push(kayit);
  if (_glbSilahlar.length > 64) _glbSilahlar.splice(0, _glbSilahlar.length - 64);
  if (_glbModel.get(anahtar)) glbUygula(kayit);
  else if (!_glbModel.has(anahtar)) glbYukle(anahtar);
}
// Efsane süsü: namlu ekseni çevresinde altın halka (yerel Y boyunca) ve namlu ucunda parlama
function altinBant(r, kalin, renk, y, z) {
  return silindir(r, r, kalin, renk, 0, y, z);
}
function susKure(s, r, renk, x, ek) {
  const k = kure(r, renk, x, s.namlu.position.y - ek, s.namlu.position.z, renk);
  k.userData.sus = ek; // NML1: namlu ucuna göre ek birim önde; ışın/uç hesabına katılmaz
  s.grup.add(k);
}
function efsaneSilahParlak(s, renk, ek = 3) {
  susKure(s, 3.8, renk, 0, ek);
  return s;
}
function silahDukkanKur(gunKey) {
  const s = silahDukkanKurKod(gunKey);
  if (!s) return s;
  s.grup.userData.gunKey = gunKey; // efsane silahta dıştaki anahtar kalır (iç çağrı önce yazar)
  if (GLB_SILAH[gunKey]) glbBagla(s, gunKey);
  silahUcuBul(s); // GLB henüz gelmediyse (kod yedeği) namlu geometrinin ucuna oturur; GLB uygulandıysa dokunmaz
  return s;
}
function silahDukkanKurKod(gunKey) {
  switch (gunKey) {
    case "baloncuk": return baloncukSilahKur();
    case "lazer": return lazerSilahKur();
    case "yesil": return yesilSilahKur();
    case "pompali": return pompaliSilahKur();
    case "bazuka": return bazukaSilahKur();
    case "yildiz": {
      const s = silahDukkanKur("baloncuk");
      s.grup.add(altinBant(6.6, 1.6, "#fbbf24", -10, 3)); // altın bant
      return efsaneSilahParlak(s, "#fde047");
    }
    case "ejder": {
      const s = silahDukkanKur("pompali");
      s.grup.add(altinBant(6.6, 1.6, "#f59e0b", -9, 3));  // altın bant
      return efsaneSilahParlak(s, "#fb923c");
    }
    case "buzkristal": { // AZR4: nadir silah: lazer tabanı, açık camgöbeği bant ve parıltı
      const s = silahDukkanKur("lazer");
      s.grup.add(altinBant(4.2, 1.6, "#a5f3fc", -12, 0));
      return efsaneSilahParlak(s, "#e0f2fe");
    }
    case "firtina": { // AZR4: baloncuk tabanı, mor bant, sarı parıltı
      const s = silahDukkanKur("baloncuk");
      s.grup.add(altinBant(6.6, 1.6, "#a855f7", -10, 3));
      return efsaneSilahParlak(s, "#fde047");
    }
    case "kuyruklu": { // AZR4: bazuka tabanı, turuncu bant, pembe-kırmızı parıltı
      const s = silahDukkanKur("bazuka");
      s.grup.add(altinBant(8.8, 2.2, "#f97316", -20, 0));
      return efsaneSilahParlak(s, "#fb7185");
    }
    case "gokkusagi": {
      const s = silahDukkanKur("lazer");
      for (const [x, renk] of [[-2.6, "#ef4444"], [0, "#22c55e"], [2.6, "#3b82f6"]]) susKure(s, 2.2, renk, x, 3.5);
      return s;
    }
    case "bumerang": case "pervane": case "testere": return firlatSilahKur(gunKey); // BMR1
    default: return null;
  }
}
// BMR1: elde tutulan bumerang/pervane/testere. ChatGPT resmi üst üste dört ince katmanla kalınlık kazanır; yüz avcının yanına ve yukarı bakar
// (kamera hem yandan hem önden görür). Resim iskeletten sonra inerse katmanlar o an eklenir ve bu silahın pişmiş duruşları atılır.
const FIRLAT_SILAH = { bumerang: 1, pervane: 1, testere: 1 };
const _firlatMal = {}, _firlatBekleyen = [];
function firlatKatman(g, k) {
  const im = typeof gorsel === "function" ? gorsel("silah-" + k) : null;
  if (!im) return false;
  if (!_firlatMal[k]) {
    const h = new THREE.Texture(im); h.colorSpace = THREE.SRGBColorSpace; h.needsUpdate = true;
    _firlatMal[k] = [new THREE.MeshBasicMaterial({ map: h, alphaTest: 0.5, side: THREE.DoubleSide }), new THREE.MeshBasicMaterial({ map: h, alphaTest: 0.5, side: THREE.DoubleSide, color: 0x6b6480 })];
  }
  const d = new THREE.Group(), geo = new THREE.PlaneGeometry(32, 32);
  geo.boundingBox = new THREE.Box3(new THREE.Vector3(-16, -16, -16), new THREE.Vector3(16, 16, 16)); // kamera yönüne döndüğü için sınır küptür (kırpılmasın)
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 24);
  for (let i = 0; i < 4; i++) {
    const m = new THREE.Mesh(geo, _firlatMal[k][i === 0 || i === 3 ? 0 : 1]);
    m.userData.kat = (i - 1.5) * 1.1; m.onBeforeRender = firlatYuzDon; d.add(m);
  }
  d.position.set(0, -9, 3); // yerel -Y ileri, +Z yukarı
  g.add(d);
  return true;
}
// Yassı bıçak hangi yöne bakılırsa bakılsın görünsün: yüzü hafif yatık olarak kameraya döner (yoksa yandan ince bir çizgi kalıyordu)
const _fyK = new THREE.Vector3(), _fyO = new THREE.Vector3(), _fyQ = new THREE.Quaternion(), _fyE = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.42, 0.38, 0.5));
function firlatYuzDon(_r, _s, kam) {
  this.parent.matrixWorld.decompose(_fyK, _fyQ, _fyO);
  _fyO.set(Math.abs(_fyO.x), Math.abs(_fyO.y), Math.abs(_fyO.z));
  kam.getWorldQuaternion(_fyQ).multiply(_fyE);
  this.matrixWorld.compose(_fyK, _fyQ, _fyO);
  const e = this.matrixWorld.elements, z = this.userData.kat;
  e[12] += e[8] * z; e[13] += e[9] * z; e[14] += e[10] * z;
}
function firlatSilahKur(k) {
  const g = grup(), namlu = new THREE.Object3D();
  namlu.position.set(0, -24, 3); g.add(namlu);
  if (!firlatKatman(g, k)) _firlatBekleyen.push([g, k]);
  return { grup: g, namlu, ucBulundu: true };
}
window.addEventListener("gorsel-yuklendi", () => {
  for (let i = _firlatBekleyen.length - 1; i >= 0; i--) {
    const [g, k] = _firlatBekleyen[i];
    if (!firlatKatman(g, k)) continue;
    _firlatBekleyen.splice(i, 1);
    for (const [ak, v] of [..._onbellek]) if (zirhAyir(v.gunKey).gun === k) onbellekSil(ak, v, true);
    for (const a of [..._isinmaBasladi]) if (zirhAyir(a.split("|")[2]).gun === k) _isinmaBasladi.delete(a);
  }
});

let _rampaYumusak = null;
function rampaYumusakAl() {
  if (_rampaYumusak) return _rampaYumusak;
  const kademe = [96, 122, 168, 214, 242, 255]; // ilk yarı ışığa arka yüz; geçişler 3 kademeliden yumuşak
  const d = new Uint8Array(kademe.length * 4);
  kademe.forEach((v, i) => { d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; d[i * 4 + 3] = 255; });
  _rampaYumusak = new THREE.DataTexture(d, kademe.length, 1, THREE.RGBAFormat);
  _rampaYumusak.minFilter = THREE.NearestFilter;
  _rampaYumusak.magFilter = THREE.NearestFilter;
  _rampaYumusak.generateMipmaps = false;
  _rampaYumusak.needsUpdate = true;
  return _rampaYumusak;
}
// Işık saçan parçalar (silah merceği): gölge almaz, köşe renginde.
let _isikMalzeme = null;
function _isikMalzemeAl() {
  if (!_isikMalzeme) _isikMalzeme = new THREE.MeshBasicMaterial({ vertexColors: true });
  return _isikMalzeme;
}
let _toonKose = null;
function toonKoseMalzeme() {
  if (!_toonKose) _toonKose = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: rampaYumusakAl() });
  return _toonKose;
}
// Kontur kabuğu için yumuşak normal: aynı konumdaki köşelerin normalleri toplanır (kabuk kenarlarda yırtılmaz).
function yumusakNormal(g) {
  if (g.userData.yn) return g.userData.yn;
  const p = g.attributes.position, n = g.attributes.normal;
  const toplam = new Map(), anahtarlar = new Array(p.count);
  for (let i = 0; i < p.count; i++) {
    const a = `${Math.round(p.getX(i) * 500)}|${Math.round(p.getY(i) * 500)}|${Math.round(p.getZ(i) * 500)}`;
    anahtarlar[i] = a;
    let t = toplam.get(a);
    if (!t) { t = [0, 0, 0]; toplam.set(a, t); }
    t[0] += n.getX(i); t[1] += n.getY(i); t[2] += n.getZ(i);
  }
  const yn = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const t = toplam.get(anahtarlar[i]);
    const u = Math.hypot(t[0], t[1], t[2]) || 1;
    yn[i * 3] = t[0] / u; yn[i * 3 + 1] = t[1] / u; yn[i * 3 + 2] = t[2] / u;
  }
  g.userData.yn = yn;
  return yn;
}
// Birim taban geometrileri (ölçek parça matrisinden gelir); hepsi önbellekte.
const _tabanGeo = new Map();
function tabanGeo(anahtar, kur) {
  let g = _tabanGeo.get(anahtar);
  if (!g) { g = kur(); _tabanGeo.set(anahtar, g); }
  return g;
}
// Birim kürenin sıkı sınır köşeleri: 26 yön, küreyi içine alacak kadar (1,12) dışarıda. Küp köşesi 1,73 kat
// dışarıda kalır; yuvarlak baş ve saç için kare boşa küçülür ve yöne göre boy oynar.
function kureSinir(altY = -1) {
  const sn = [];
  for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) {
    if (!x && !y && !z) continue;
    const u = 1.12 / Math.hypot(x, y, z);
    if (y * u >= altY - 0.6) sn.push(x * u, Math.max(altY, y * u), z * u);
  }
  return sn;
}
const YG = {
  kure: (w = 14, h = 10) => tabanGeo(`k|${w}|${h}`, () => {
    const g = new THREE.SphereGeometry(1, w, h);
    g.userData.sinirYerel = kureSinir();
    return g;
  }),
  // Üstten aci kadar inen küre kapağı (saç tabanı)
  kapak: (w, h, aci) => tabanGeo(`p|${w}|${h}|${aci}`, () => {
    const g = new THREE.SphereGeometry(1, w, h, 0, Math.PI * 2, 0, aci);
    g.userData.sinirYerel = kureSinir(Math.cos(aci));
    return g;
  }),
  kapsul: (r, boy, kenar = 10) => tabanGeo(`c|${r}|${boy}|${kenar}`, () => new THREE.CapsuleGeometry(r, boy, 2, kenar)),
  silindir: (ust, alt, kenar = 12) => tabanGeo(`s|${ust}|${alt}|${kenar}`, () => new THREE.CylinderGeometry(ust, alt, 1, kenar)),
  kutu: (w, h, d, oran = 0.3, parca = 2) => yuvarlakGeo(w, h, d, oran, parca),
  yay: (aci) => tabanGeo(`y|${aci}`, () => new THREE.TorusGeometry(1, 0.2, 4, 7, aci)),
  // Saç tutamı: damla kesitli, ucu sivri, +X'e doğru kıvrılan birim parça (taban 1, boy 1).
  tutam: (buk = 0.4) => tabanGeo(`t|${buk}`, () => {
    const profil = [[0, -0.12], [0.86, 0.02], [0.92, 0.34], [0.44, 0.74], [0, 1]].map(([x, y]) => new THREE.Vector2(x, y));
    const g = new THREE.LatheGeometry(profil, 6);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const y = Math.max(0, p.getY(i)); p.setX(i, p.getX(i) + buk * y * y); }
    g.computeVertexNormals();
    // Dikiş ve uç köşelerinde normaller yumuşatılır (gölgede çizgi kalmaz)
    const yn = yumusakNormal(g);
    g.attributes.normal.array.set(yn);
    // Sıkı sınır: geniş taban kutusu + dar uç (tek kutu, sivri ucun çevresinde boşluk bırakır)
    const sn = [];
    for (const x of [-1, 1 + buk * 0.2]) for (const yy of [-0.14, 0.45]) for (const z of [-1, 1]) sn.push(x, yy, z);
    for (const x of [buk - 0.3, buk + 0.3]) for (const z of [-0.3, 0.3]) sn.push(x, 1.04, z);
    g.userData.sinirYerel = sn;
    return g;
  }),
};
YG.koni = (kenar = 8) => tabanGeo(`n|${kenar}`, () => new THREE.ConeGeometry(1, 1, kenar)); // UBT1: şapka, üçgen bandana
const _dP = new THREE.Vector3(), _dQ = new THREE.Quaternion();
// Kutu olmayan geometrinin zemin sınırı için uç köşeleri: az köşeli geometride hepsi, çok köşelide 26 yöndeki en uçtakiler.
function zeminNokta(geo) {
  let nok = geo.userData.zeminNok;
  if (nok) return nok;
  const p = geo.attributes.position, sonuc = [];
  if (p.count <= 90) { for (let i = 0; i < p.count; i++) sonuc.push(p.getX(i), p.getY(i), p.getZ(i)); }
  else {
    const yonler = [];
    for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) if (x || y || z) { const u = Math.hypot(x, y, z); yonler.push([x / u, y / u, z / u]); }
    const sec = new Set();
    for (const [dx, dy, dz] of yonler) {
      let en = -Infinity, ei = 0;
      for (let i = 0; i < p.count; i++) { const d = p.getX(i) * dx + p.getY(i) * dy + p.getZ(i) * dz; if (d > en) { en = d; ei = i; } }
      sec.add(ei);
    }
    for (const i of sec) sonuc.push(p.getX(i), p.getY(i), p.getZ(i));
  }
  nok = geo.userData.zeminNok = new Float32Array(sonuc);
  return nok;
}
// Yuvarlak kutu köşesinden dışa 7 yön (3 eksen, 3 yüz çaprazı, 1 gövde çaprazı); işaretler köşenin oktantından gelir.
const ZEMIN_YON = [[1, 0, 0], [0, 1, 0], [0, 0, 1], [1, 1, 0], [1, 0, 1], [0, 1, 1], [1, 1, 1]];
// Parça toplayıcı: ekle(...) ile parçalar yığılır, bitir(hedef) tek gövde + tek kontur ağı üretir.
function yapi() {
  const parcalar = [];
  const y = {
    // o.s: ölçek (sayı ya da [x,y,z]); o.r: Euler [x,y,z]; o.m: hazır Matrix4; o.kontur: 0 (yok) ya da kalınlık çarpanı
    ekle(geo, renk, x = 0, yy = 0, z = 0, o = {}) {
      let m = o.m;
      if (!m) {
        const s = o.s === undefined ? [1, 1, 1] : (typeof o.s === "number" ? [o.s, o.s, o.s] : o.s);
        const e = o.r || [0, 0, 0];
        m = new THREE.Matrix4().compose(new THREE.Vector3(x, yy, z),
          new THREE.Quaternion().setFromEuler(new THREE.Euler(e[0], e[1], e[2])), new THREE.Vector3(s[0], s[1], s[2]));
      }
      parcalar.push({ geo, renk: new THREE.Color(renk), m, kontur: o.kontur === undefined ? 1 : o.kontur });
      return y;
    },
    bitir(hedef, kalinlik = 1.05, malzeme) {
      const birlestir = (liste, kabuk) => {
        let kose = 0, dizin = 0;
        for (const q of liste) { kose += q.geo.attributes.position.count; dizin += q.geo.index ? q.geo.index.count : q.geo.attributes.position.count; }
        const pos = new Float32Array(kose * 3), nor = new Float32Array(kose * 3), col = kabuk ? null : new Float32Array(kose * 3);
        const ind = kose > 65535 ? new Uint32Array(dizin) : new Uint16Array(dizin);
        const v = new THREE.Vector3(), n = new THREE.Vector3(), nm = new THREE.Matrix3();
        let ko = 0, io = 0;
        for (const q of liste) {
          const p = q.geo.attributes.position, gn = q.geo.attributes.normal, yn = kabuk ? yumusakNormal(q.geo) : null;
          nm.getNormalMatrix(q.m);
          for (let i = 0; i < p.count; i++) {
            v.fromBufferAttribute(p, i).applyMatrix4(q.m);
            if (kabuk) n.set(yn[i * 3], yn[i * 3 + 1], yn[i * 3 + 2]); else n.fromBufferAttribute(gn, i);
            n.applyMatrix3(nm).normalize();
            if (kabuk) v.addScaledVector(n, q.kontur * kalinlik);
            const k = (ko + i) * 3;
            pos[k] = v.x; pos[k + 1] = v.y; pos[k + 2] = v.z;
            nor[k] = n.x; nor[k + 1] = n.y; nor[k + 2] = n.z;
            if (col) { col[k] = q.renk.r; col[k + 1] = q.renk.g; col[k + 2] = q.renk.b; }
          }
          if (q.geo.index) { const gi = q.geo.index.array; for (let i = 0; i < gi.length; i++) ind[io + i] = gi[i] + ko; io += gi.length; }
          else { for (let i = 0; i < p.count; i++) ind[io + i] = ko + i; io += p.count; }
          ko += p.count;
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
        g.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
        if (col) g.setAttribute("color", new THREE.BufferAttribute(col, 3));
        g.setIndex(new THREE.BufferAttribute(ind, 1));
        g.computeBoundingBox();
        g.computeBoundingSphere();
        if (kabuk) { g.userData.sinir = new Float32Array(0); return g; } // kabuğun payı gövde köşelerine eklendi
        // Sınır köşeleri: her parçanın kendi kutusu (kontur payıyla), parça matrisiyle
        const sinir = [], sinirYer = [];
        const olc = new THREE.Vector3();
        for (const q of liste) {
          if (!q.geo.boundingBox) q.geo.computeBoundingBox();
          const bb = q.geo.boundingBox, pay = q.kontur * kalinlik;
          const orta = bb.getCenter(new THREE.Vector3()).applyMatrix4(q.m);
          let yerel = q.geo.userData.sinirYerel; // geometri kendi sıkı köşelerini verebilir (saç tutamı)
          if (!yerel) {
            yerel = [];
            for (const cx of [bb.min.x, bb.max.x]) for (const cy of [bb.min.y, bb.max.y]) for (const cz of [bb.min.z, bb.max.z]) yerel.push(cx, cy, cz);
          }
          const ilk = sinir.length;
          for (let i = 0; i < yerel.length; i += 3) {
            v.set(yerel[i], yerel[i + 1], yerel[i + 2]).applyMatrix4(q.m);
            if (pay > 0) { n.copy(v).sub(orta); const u = n.length() || 1; v.addScaledVector(n, pay * 1.75 / u); } // köşede pay √3 kat
            sinir.push(v.x, v.y, v.z);
          }
          // GLG1 zemin sınırı: yuvarlak kutunun gerçek yüzeyi köşe kutusundan içeridedir (iç kutu + (r + kontur) küresi).
          // Ayak çizgisi bu sıkı kümeden alınır; yoksa ayak tabanı ile gölge arasında 1-2 px boşluk kalır. Ölçek 1 olmayan
          // parçada küre bozulacağından gevşek köşelere dönülür.
          const ic = q.geo.userData.kutuIc;
          q.m.decompose(_dP, _dQ, olc);
          if (ic && Math.abs(olc.x - 1) < 1e-4 && Math.abs(olc.y - 1) < 1e-4 && Math.abs(olc.z - 1) < 1e-4) {
            const R = ic[3] + pay;
            for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
              for (const [dx, dy, dz] of ZEMIN_YON) {
                const k = Math.hypot(dx, dy, dz), f = k > 1.01 ? 1.08 : 1; // eksen yönü tam, çapraz yönler çokgen payıyla
                v.set(sx * ic[0] + sx * dx / k * R * f, sy * ic[1] + sy * dy / k * R * f, sz * ic[2] + sz * dz / k * R * f).applyMatrix4(q.m);
                sinirYer.push(v.x, v.y, v.z);
              }
            }
          } else {
            // Kutu olmayan parça (koni, silindir, küre...): gerçek köşelerinin uç noktaları, kontur payı yüzey normalinde
            const nok = zeminNokta(q.geo), nmm = new THREE.Matrix3().getNormalMatrix(q.m);
            for (let i = 0; i < nok.length; i += 3) {
              v.set(nok[i], nok[i + 1], nok[i + 2]);
              n.copy(v).sub(bb.getCenter(_dP)).applyMatrix3(nmm).normalize();
              v.applyMatrix4(q.m);
              if (pay > 0) v.addScaledVector(n, pay);
              sinirYer.push(v.x, v.y, v.z);
            }
          }
        }
        g.userData.sinirYer = new Float32Array(sinirYer);
        g.userData.sinir = new Float32Array(sinir);
        return g;
      };
      const mesh = new THREE.Mesh(birlestir(parcalar, false), malzeme || toonKoseMalzeme());
      hedef.add(mesh);
      const konturlu = parcalar.filter((q) => q.kontur > 0);
      if (konturlu.length) {
        if (!_konturMalzeme) _konturMalzeme = new THREE.MeshBasicMaterial({ color: new THREE.Color("#1b1030"), side: THREE.BackSide });
        mesh.add(new THREE.Mesh(birlestir(konturlu, true), _konturMalzeme));
      }
      return mesh;
    },
  };
  return y;
}

// Kinkin'in yeniden kurulan modeli (hedef görünüm: gorsel/kart-kinkin.webp ve k3-kinkin-0-*.webp).
// İri yuvarlak baş, dağınık sivri kahverengi saç, mavi tulum (açık omuzluk ve kıvrık kol ağzı), kahverengi kemer ve
// keseler, lacivert kargo pantolon, kalın gri bot. Eklem adları ve eksenleri ortak iskeletle aynıdır (canlandir).
// ===== MSH5: avcılar YALNIZ Meshy modelidir (www/model/avci-<kod>[-<n>].glb; meshy_cevir.py) =====
// Kullanıcı kararı (4 Aralık 2026): "Sadece Meshy AI'da oluşturduğumuz karakterler olsun. Eskilerini tamamen kaldıralım."
// Koddan kurulan iskeletler (kutulardan avcı, ülke botu giysileri) kaldırıldı. GLB henüz yüklenmediyse rig kurulmaz ve ciz() false döner:
// çağıran (game.js drawCharacter) o avcının Meshy durağan karesini çizer. GLB yüklenemezse de kod iskeletine düşülmez.
// Yükleme eşzamansız (ac() ile başlar; deneme paketinde window.MODEL_PAKET['avci-<kod>'] ya da dosya). GLB gelince o avcının pişmiş duruşları
// ve ısınma kaydı atılır, yeniden pişer.
// Eklem sözleşmesi: kok > kalca > govde > bas; govde > omuz* > kol* > dirsek* > el*; kalca > bacak* > diz* > bilek*.
// Ağlar 'm_<eklem>' ve 'kontur_<eklem>'; göz düğümleri goz_sag/goz_sol. Meshy modeli tek baseColor dokusu taşır.
const AVCI_GLB = { kinkin: true, veryi: true, kornet: true, mark: true, kent: true, ponko: true, gul: true, rani: true, beti: true, fanatik: true, silsen: true, sercin: true, bot: true };
// Kostüme göre ayrı Meshy modeli (avci-<kod>-<n>); yazılı olmayan kostüm karakterin kostüm-1 modelini kullanır
// (bot'ta Dünya Turu ülke botları: kostüm numarası ülke sırasıdır, hepsi bot'un Meshy modeli).
const AVCI_GLB_DOSYA = {
  kinkin: { 2: "avci-kinkin-2", 3: "avci-kinkin-3" },
  veryi: { 2: "avci-veryi-2", 3: "avci-veryi-3" },
  kornet: { 2: "avci-kornet-2", 3: "avci-kornet-3" },
  mark: { 2: "avci-mark-2", 3: "avci-mark-3" },
  kent: { 2: "avci-kent-2", 3: "avci-kent-3" },
  ponko: { 2: "avci-ponko-2", 3: "avci-ponko-3" },
  gul: { 2: "avci-gul-2", 3: "avci-gul-3" },
  rani: { 2: "avci-rani-2", 3: "avci-rani-3" },
  beti: { 2: "avci-beti-2", 3: "avci-beti-3" },
  fanatik: { 2: "avci-fanatik-2", 3: "avci-fanatik-3" },
  silsen: { 2: "avci-silsen-2", 3: "avci-silsen-3" },
  sercin: { 2: "avci-sercin-2", 3: "avci-sercin-3" },
};
// GLB anahtarı ('avci-' öneksiz ad): _avciGlb / _avciGlbBekleyen bu anahtarla tutulur; kostüm-1 modelinin anahtarı karakter anahtarıdır.
function avciGlbAnahtar(charKey, costumeIdx) {
  if (!AVCI_GLB[charKey]) return null;
  const d = AVCI_GLB_DOSYA[charKey] && AVCI_GLB_DOSYA[charKey][costumeIdx + 1];
  return d ? d.replace(/^avci-/, "") : charKey;
}
function avciGlbAnahtarlar(charKey) {
  return [...new Set([charKey, ...Object.keys(AVCI_GLB_DOSYA[charKey] || {}).map((k) => avciGlbAnahtar(charKey, k - 1))])].filter(Boolean);
}
// Model hazır mı (şablon yüklendi ve eklem sözleşmesi tamam)? Rig yalnız o zaman kurulur.
function avciModelHazir(charKey, costumeIdx) {
  const k = avciGlbAnahtar(charKey, costumeIdx);
  return !!(k && _avciGlb.get(k));
}
// GLB avcı boyu düzeltmesi (eski kod iskeletinin ekran boyuyla aynı kalsın diye; ölçülen görünür boy oranı 0,84-0,94)
const AVCI_GLB_BOY = 1.05;
const AVCI_EKLEM = ["kok", "kalca", "govde", "bas", "omuzSag", "kolSag", "dirsekSag", "elSag", "omuzSol", "kolSol", "dirsekSol", "elSol",
  "bacakSag", "dizSag", "bilekSag", "bacakSol", "dizSol", "bilekSol"];
// Baş eğimi: GLB'de dinlenme eğimi (-0,30, eklem_don('bas')) modele pişmiştir; kliplerin başa verdiği açı (-0,25) onun ÜSTÜNE biner (net
// yaklaşık -0,55). Ölçüldü: klip açısı çıkarılıp yalnız pişmiş eğim kalırsa (-0,30) yüz yere bakar, 47° yukarıdan bakan oyun kamerasında
// yüz görünmez; klip olduğu gibi uygulanınca kod iskeletiyle aynı bakış (yüz kameraya dönük) elde edilir. Bu yüzden klipUygula'da ayar yok.
const _avciGlb = new Map();         // charKey -> şablon (kok düğümü) | null (dosya yok / sözleşme eksik: kod iskeleti)
const _avciGlbBekleyen = new Map(); // charKey -> Promise
let _avciKontur = null;
function avciKonturMalzeme() {
  // ters kabuk: yüzler içe bakar. YZD1: kabuk derinlikte geriye itilir; burun altı, ağız köşesi gibi çukurlarda tenin içinden çıkıp
  // yüze koyu çizgi atmaz, yalnız dış çizgide görünür.
  // YZD2: 120 birim (~0,004 model birimi) yetmiyordu; göz kapağı, kaş, burun ve dikişlerde siyah lekeler kalıyordu. 60000 birim ≈ 2 model birimi.
  if (!_avciKontur) _avciKontur = new THREE.MeshBasicMaterial({ color: new THREE.Color("#1b1030"), polygonOffset: true, polygonOffsetFactor: 12, polygonOffsetUnits: 60000 });
  return _avciKontur;
}
// Şablonu bir kez hazırlar: gerekli eklemler yoksa null; ağların malzeme adı ve rengi userData'ya alınır (rig başına yeniden boyanır).
const _avciHaritalar = new Map(); // doku kimliği -> THREE.Texture
const _avciHaritaMal = new Map();
function avciGlbSablon(sahneGlb) {
  const kok = sahneGlb.getObjectByName("kok");
  if (!kok) return null;
  for (const ad of AVCI_EKLEM) if (!kok.getObjectByName(ad)) return null;
  kok.removeFromParent();
  kok.traverse((n) => {
    if (!n.isMesh || Array.isArray(n.material)) return;
    n.userData.malAd = n.material.name;
    n.userData.malRenk = "#" + n.material.color.getHexString();
    // Meshy modeli: tek baseColor dokusu (renk kostüm tablosundan değil dokudan). Object3D.clone userData'yı JSON'la kopyalar: doku nesnesi değil kimliği tutulur.
    if (n.material.map) { _avciHaritalar.set(n.material.map.uuid, n.material.map); n.userData.malHarita = n.material.map.uuid; }
  });
  return kok;
}
// MSH3: yalnız çizilen kostümün dosyası yüklenir (her kostüm 1024² dokulu ayrı model; 35 modelin hepsi birden ~185 MB ekran belleği olur).
function avciGlbYukle(charKey, costumeIdx = 0) {
  if (!AVCI_GLB[charKey]) return;
  const k = avciGlbAnahtar(charKey, costumeIdx);
  if (k) avciGlbYukle1(charKey, k);
}
function avciGlbYukle1(charKey, anahtar) {
  if (_avciGlb.has(anahtar) || _avciGlbBekleyen.has(anahtar)) return;
  const ad = "avci-" + anahtar;
  const p = import("./lib/GLTFLoader.js").then(({ GLTFLoader }) => {
    if (!_glbYukleyici) _glbYukleyici = new GLTFLoader();
    // Deneme paketi (araclar/deneme_hazirla.py): GLB'ler window.MODEL_PAKET içine gömülü glTF JSON olur; yoksa dosya istenir
    return new Promise((coz, red) => (window.MODEL_PAKET && window.MODEL_PAKET[ad])
      ? _glbYukleyici.parse(JSON.stringify(window.MODEL_PAKET[ad]), "", coz, red)
      : _glbYukleyici.load(`./model/${ad}.glb`, coz, undefined, red));
  }).then((gltf) => {
    const sablon = avciGlbSablon(gltf.scene);
    _avciGlb.set(anahtar, sablon);
    if (sablon) avciGlbGecis(charKey, anahtar);
    if (sablon) { try { window.dispatchEvent(new CustomEvent("uc-avci-model", { detail: { charKey, anahtar } })); } catch (_) { /* sessiz */ } } // GOR3B
  }).catch(() => {
    _avciGlb.set(anahtar, null); // yedek: kodla kurulu iskelet kalır
  });
  _avciGlbBekleyen.set(anahtar, p);
}
// POZ2: kartta pozlu (iskeletsiz) Meshy modeli; anahtar -> { kok, silahGrup: null, pozModel: true } | null (dosya yok: iskelet yedek)
const _pozModel = new Map();
const _pozModelBekleyen = new Set();
let _pozModelCizimSay = 0; // sınama için: pozlu modelin kaç kez çizildiği (menünün başka önizlemeleri araya girse de güvenilir)
function pozModelAnahtar(charKey, costumeIdx) {
  const t = POZ_TABLO[charKey];
  if (!t || t.model !== true) return null;
  return (avciGlbAnahtar(charKey, costumeIdx) || charKey) + "-poz";
}
function pozModelAl(charKey, costumeIdx) {
  const k = pozModelAnahtar(charKey, costumeIdx);
  if (!k) return null;
  if (efsaneKostumMu(charKey, costumeIdx)) { // EFK1: pozlu modelin altın kopyası (taban model paylaşılır, malzemeler kopyadır)
    const ek = k + "#efsane";
    if (_pozModel.has(ek)) return _pozModel.get(ek);
    const taban = _pozModel.has(k) ? _pozModel.get(k) : (_pozModelBekleyen.has(k) || pozModelYukle(k), undefined);
    if (taban === undefined) return null;
    if (!taban) { _pozModel.set(ek, null); return null; }
    const kok = taban.kok.clone(true);
    efsaneGiydir(kok);
    const kopya = Object.assign({}, taban, { kok });
    _pozModel.set(ek, kopya);
    return kopya;
  }
  if (_pozModel.has(k)) return _pozModel.get(k);
  if (!_pozModelBekleyen.has(k)) pozModelYukle(k);
  return null;
}
function pozModelYukle(anahtar) {
  _pozModelBekleyen.add(anahtar);
  const ad = "avci-" + anahtar;
  import("./lib/GLTFLoader.js").then(({ GLTFLoader }) => {
    if (!_glbYukleyici) _glbYukleyici = new GLTFLoader();
    return new Promise((coz, red) => (window.MODEL_PAKET && window.MODEL_PAKET[ad])
      ? _glbYukleyici.parse(JSON.stringify(window.MODEL_PAKET[ad]), "", coz, red)
      : _glbYukleyici.load(`./model/${ad}.glb`, coz, undefined, red));
  }).then((gltf) => {
    const kok = gltf.scene;
    kok.traverse((n) => {
      if (!n.isMesh) return;
      const m = n.material;
      if (m && m.name === "kontur") {
        n.material = avciKonturMalzeme();
      } else if (m && m.map) {
        n.material = avciDokuToon(m.map); // YZD1
      } else {
        n.material = toonMalzeme("#" + (m && m.color ? m.color.getHexString() : "ffffff"));
      }
      n.geometry.userData.sinir = pozSinirNoktalari(n.geometry, false);
      n.geometry.userData.sinirYer = pozSinirNoktalari(n.geometry, true);
    });
    _pozModel.set(anahtar, { kok, silahGrup: null, pozModel: true });
    _pozModelBekleyen.delete(anahtar);
    try { window.dispatchEvent(new CustomEvent("uc-avci-model", { detail: { anahtar, poz: true } })); } catch (_) { /* sessiz */ } // GOR3B
  }).catch(() => {
    _pozModel.set(anahtar, null); // yedek: iskelet pozu çizilir
    _pozModelBekleyen.delete(anahtar);
  });
}
// Tek parça ağda kutu köşeleri gevşek: ekranSinir için sıkı nokta kümesi (x,y,z ardışık Float32Array)
function pozSinirNoktalari(g, yerMi) {
  const p = g.getAttribute("position");
  if (!p) return new Float32Array(0);
  const n = p.count;
  let yMin = Infinity, yMax = -Infinity;
  for (let i = 0; i < n; i++) { const y = p.getY(i); if (y < yMin) yMin = y; if (y > yMax) yMax = y; }
  const h = Math.max(1e-6, yMax - yMin);
  const sec = new Set();
  if (yerMi) {
    const esik = yMin + 0.02 * h;
    const uclar = new Array(16).fill(-1), enIyi = new Array(16).fill(-Infinity);
    let enAlt = -1;
    for (let i = 0; i < n; i++) {
      const y = p.getY(i);
      if (y > esik) continue;
      if (enAlt < 0 || y < p.getY(enAlt)) enAlt = i;
      const x = p.getX(i), z = p.getZ(i);
      for (let k = 0; k < 16; k++) {
        const a = k * Math.PI * 2 / 16;
        const d = x * Math.cos(a) + z * Math.sin(a);
        if (d > enIyi[k]) { enIyi[k] = d; uclar[k] = i; }
      }
    }
    for (const i of uclar) if (i >= 0) sec.add(i);
    if (enAlt >= 0) sec.add(enAlt);
  } else {
    const bant = 24;
    const uclar = new Array(bant * 16).fill(-1), enIyi = new Array(bant * 16).fill(-Infinity);
    const bantUst = new Array(bant).fill(-1);
    const bantAlt = new Array(bant).fill(-1);
    for (let i = 0; i < n; i++) {
      const y = p.getY(i);
      const b = Math.min(bant - 1, Math.max(0, Math.floor((y - yMin) / h * bant)));
      if (bantUst[b] < 0 || y > p.getY(bantUst[b])) bantUst[b] = i;
      if (bantAlt[b] < 0 || y < p.getY(bantAlt[b])) bantAlt[b] = i;
      const x = p.getX(i), z = p.getZ(i);
      for (let k = 0; k < 16; k++) {
        const a = k * Math.PI * 2 / 16;
        const d = x * Math.cos(a) + z * Math.sin(a);
        const idx = b * 16 + k;
        if (d > enIyi[idx]) { enIyi[idx] = d; uclar[idx] = i; }
      }
    }
    for (const i of uclar) if (i >= 0) sec.add(i);
    for (const i of bantUst) if (i >= 0) sec.add(i);
    for (const i of bantAlt) if (i >= 0) sec.add(i);
  }
  const out = new Float32Array(sec.size * 3);
  let j = 0;
  for (const i of sec) { out[j++] = p.getX(i); out[j++] = p.getY(i); out[j++] = p.getZ(i); }
  return out;
}
// GLB şimdi geldi: o GLB'yi kullanan kostümlerin kod iskeletli rig'leri, pişmiş duruşları, ısınma kaydı ve adım bilgisi atılır
// (yeniden pişer). SLH4: kostüm başına tembel yüklemede öbür kostümlerin (kendi GLB'siyle pişmiş) duruşlarına dokunulmaz;
// atılan duruşlar da hemen silinmez, yenisi boş zamanda pişene kadar yedek olarak basılır (_eskiOnb): oyun karesinde ağır
// ilk pişirme (100-160 ms) olmaz.
function avciGlbGecis(charKey, anahtar) {
  const etkilenir = (ci) => anahtar === undefined || avciGlbAnahtar(charKey, ci) === anahtar;
  for (const k of [...rigler.keys()]) {
    const a = k.split("|");
    if (a[0] !== charKey || !etkilenir(+a[1])) continue;
    const rig = rigler.get(k);
    if (aktifRig === rig) { try { sahne.remove(rig.kok); } catch (_) { /* sessiz */ } aktifRig = null; }
    rigSil(k);
  }
  for (const [ak, v] of [..._onbellek]) if (v.charKey === charKey && etkilenir(v.costumeIdx)) eskiyeTasi(ak, v);
  for (const g of [..._isinmaBasladi]) { const a = g.split("|"); if (a[0] === charKey && etkilenir(+a[1])) _isinmaBasladi.delete(g); }
  _adimOnb.clear();
}
// GLB şablonundan (karakter, kostüm, silah) rig'i: eklem düğümleri adla rig alanlarına eşlenir; malzemeler oyunun toon malzemesine çevrilir.
function avciDokuMalzeme(hid) { // Meshy dokusu: oyunun toon malzemesine dokulu geçer; harita başına tek malzeme
  let m = _avciHaritaMal.get(hid);
  if (!m) { m = avciDokuToon(_avciHaritalar.get(hid)); _avciHaritaMal.set(hid, m); }
  return m;
}
// YZD1 (20 Ara 2026, kullanıcı: "Yüz ifadelerini görüyor musun ne kadar kötü"): Meshy modelinde burun, yanak ve ağız köşesi hafif tümsek;
// 3 kademeli sert gölge bu tümseklere koyu lekeler atıp ağzı eğri, yüzü kirli gösteriyordu (doku düz bakınca temiz). Dokulu avcı ağları
// yumuşak kademeli rampayla gölgelenir, dokunun kendisi hafif ışıması olarak eklenir: gölgeli yüzde de çizgiler ve ten okunur kalır.
function avciDokuToon(harita) {
  return new THREE.MeshToonMaterial({ color: 0xffffff, map: harita, gradientMap: rampaYumusakAl(), emissive: 0xffffff, emissiveMap: harita, emissiveIntensity: 0.28 });
}
let _ulkeAks = null;
function _ulke() { return _ulkeAks || (_ulkeAks = ulkeAksesuarKur({ yapi, YG })); }
// AZR2: avcı zırhı kurucusu (uc-avci-zirh.js). Zırh kimliği iç anahtarlarda (iskelet, grup, kare) silah alanına "@<zırh>" olarak eklenir:
// zırhsız anahtarlar bugünküyle aynı kalır.
let _zirhKurucu = null;
function _zirhKur() { return _zirhKurucu || (_zirhKurucu = avciZirhKurucu({ yapi, YG, THREE, rampa: rampaYumusakAl, kontur: avciKonturMalzeme, hazir: zirhGlbHazir })); } // AZR3: kontur ve GLB hazır bildirimi
function zirhAyir(k) {
  const s = String(k || ""), i = s.indexOf("@");
  return i < 0 ? { gun: s, zirh: "" } : { gun: s.slice(0, i), zirh: s.slice(i + 1) };
}
// Zırh tanımı (avci-zirh.js, klasik betik); yalnız o avcının zırhı
function zirhTanimAl(charKey, id) {
  const f = typeof window !== "undefined" ? window.avciZirhTanim : null;
  const tn = typeof f === "function" ? f(id) : null;
  return tn && tn.avci === charKey ? tn : null;
}
// EFK1 (19 Ara 2026, kullanıcı: "Fanatik isimli karakterin efsane ve beyaz gi kostümleri arasında bir fark yok"): Efsane kostümün
// kendi modeli yok (kostüm-1 modeli); 3B'de altın kaplama ve hafif altın ışıma ile ayrışır (iskelet, pozlu model, pişirilmiş kareler).
function efsaneKostumMu(charKey, costumeIdx) {
  if (charKey === "bot") return false;
  try { return !!(typeof COSTUMES !== "undefined" && COSTUMES[charKey] && COSTUMES[charKey][costumeIdx] && COSTUMES[charKey][costumeIdx].efsane); } catch (_) { return false; }
}
const EFSANE_RENK = new THREE.Color("#ffd36b"), EFSANE_ISIK = new THREE.Color("#8a5a00");
function efsaneGiydir(kok) {
  kok.traverse((n) => {
    if (!n.isMesh || !n.material || n.material.name === "kontur" || n.userData.malAd === "kontur") return;
    const m = n.material.clone();
    if (m.map) m.color = EFSANE_RENK.clone();
    else if (m.color) m.color = m.color.clone().lerp(new THREE.Color("#fbbf24"), 0.55);
    if ("emissive" in m) { m.emissive = EFSANE_ISIK.clone(); m.emissiveIntensity = 0.45; }
    n.material = m;
  });
}
function avciGlbIskelet(charKey, costumeIdx, gunKey, zirh) {
  const kok = _avciGlb.get(avciGlbAnahtar(charKey, costumeIdx)).clone(true);
  kok.traverse((n) => {
    if (!n.isMesh) return;
    const ad = n.userData.malAd;
    n.material = ad === "kontur" ? avciKonturMalzeme()
      : n.userData.malHarita ? avciDokuMalzeme(n.userData.malHarita) : toonMalzeme(n.userData.malRenk);
  });
  const j = (ad) => kok.getObjectByName(ad);
  for (const ad of AVCI_EKLEM) { const e = j(ad).rotation; e.set(e.x + 0, e.y + 0, e.z + 0); } // yükleyici kuaterniyondan -0 üretebilir: +0'a çevrilir
  if (efsaneKostumMu(charKey, costumeIdx)) efsaneGiydir(kok); // EFK1: silah eklenmeden (silah altın olmaz)
  const silah = silahUcuBul((gunKey && silahDukkanKur(gunKey)) || karSilahGlb(charKey, kinkinSilahKur()));
  const elSag = j("elSag");
  elSag.add(silah.grup); // kod iskeletiyle aynı: silah grubu elSag başlangıcında (kabza avuçta durur)
  // Taban noktası (ayak kilidi ölçümü): bilek altındaki düğüm, GLB'nin gerçek tabanında (dinlenme duruşunda kontur dışı ağların en alçak noktası).
  // Kod iskeletinde bu -4 sabitti; GLB'nin ayak ölçüsü modelden modele değişir.
  kok.updateMatrixWorld(true);
  const _c = new THREE.Vector3();
  const taban = (bilek) => {
    let alt = Infinity;
    bilek.traverse((n) => {
      if (!n.isMesh || n.userData.malAd === "kontur" || !n.visible) return;
      if (!n.geometry.boundingBox) n.geometry.computeBoundingBox();
      const bb = n.geometry.boundingBox;
      for (const x of [bb.min.x, bb.max.x]) for (const y of [bb.min.y, bb.max.y]) for (const z of [bb.min.z, bb.max.z]) {
        _c.set(x, y, z).applyMatrix4(n.matrixWorld); if (_c.y < alt) alt = _c.y;
      }
    });
    const t = new THREE.Object3D();
    t.position.set(0, Number.isFinite(alt) ? alt - bilek.getWorldPosition(_c).y : -4, 0);
    bilek.add(t); return t;
  };
  const rig = {
    glb: true,
    kok, kalca: j("kalca"), govde: j("govde"), bas: j("bas"),
    gozler: ["goz_sag", "goz_sol"].map(j).filter(Boolean),
    namlu: silah.namlu,
    omuzSag: j("omuzSag"), kolSag: j("kolSag"), dirsekSag: j("dirsekSag"), elSag,
    omuzSol: j("omuzSol"), kolSol: j("kolSol"), dirsekSol: j("dirsekSol"), elSol: j("elSol"),
    bacakSag: j("bacakSag"), dizSag: j("dizSag"), bilekSag: j("bilekSag"),
    bacakSol: j("bacakSol"), dizSol: j("dizSol"), bilekSol: j("bilekSol"),
    silahGrup: silah.grup,
    silahOk: silah.ok || null,
    silahAci: silah.dinlen !== undefined ? { dinlen: silah.dinlen, nisan: silah.nisan || 0 } : null,
    silahDunya: silah.silahDunya || null,
    bacakY0: j("bacakSag").position.y,
  };
  rig.tabanNokSag = taban(rig.bilekSag); rig.tabanNokSol = taban(rig.bilekSol);
  esnekKur(rig);
  // UBT1: Dünya Turu ülke botu = bot'un Meshy modeli + ülkenin aksesuarları (kafa/gövde/omuz kemiğine bağlı küçük parçalar)
  if (charKey === "bot" && costumeIdx > 0) { const kod = ulkeBotKodu(costumeIdx); if (kod) _ulke().ulkeGiydir(rig, kod); }
  // AZR2: giyili avcı zırhı (kodla kurulan parçalar); hata olursa zırhsız iskelet kalır (model geçersiz sayılmaz)
  if (zirh && charKey !== "bot") {
    try { const tn = zirhTanimAl(charKey, zirh); if (tn) _zirhKur().zirhGiydir(rig, tn); } catch (_) { /* sessiz */ }
  }
  return rig;
}

// YUR2: diz ve dirsek esnek bükülür. Meshy ağı eklemde kesik iki sert parçadır; büküldükçe kesik ağzı açılıp yırtık görünüyordu. Eklemin
// iki yanındaki köşeler iki kemiğe paylaştırılır (deri ağırlığı dinlenme duruşundaki yerden hesaplanır): kesiğin iki kenarı aynı ağırlığı aldığı
// için birleşik kalır. Ağırlıklar paylaşılan geometride bir kez hesaplanır; bilek, el ve gövde parçaları sert kalır.
const ESNEK_EKLEM = [["bacakSag", "dizSag", "bilekSag"], ["bacakSol", "dizSol", "bilekSol"], ["kolSag", "dirsekSag", "elSag"], ["kolSol", "dirsekSol", "elSol"]];
function esnekKur(rig) {
  const kemik = [];
  for (const [a, b] of ESNEK_EKLEM) { if (!rig[a] || !rig[b]) return; kemik.push(rig[a], rig[b]); }
  rig.kok.updateMatrixWorld(true);
  const iskeletD = new THREE.Skeleton(kemik), P = new THREE.Vector3(), Q = new THREE.Vector3(), R = new THREE.Vector3(), v = new THREE.Vector3();
  ESNEK_EKLEM.forEach(([a, b, c], i) => {
    rig[a].getWorldPosition(P); rig[b].getWorldPosition(Q); rig[c].getWorldPosition(R);
    const eksen = R.clone().sub(P).normalize(), yari = Math.min(Q.distanceTo(P), R.distanceTo(Q)) * 0.36;
    for (const ust of [rig[a], rig[b]]) for (const n of [...ust.children]) {
      if (!n.isMesh || !/^(m|kontur)_/.test(n.name)) continue;
      const g = n.geometry, poz = g.attributes.position;
      if (!g.attributes.skinWeight) {
        const si = new Uint8Array(poz.count * 4), sw = new Float32Array(poz.count * 4);
        for (let k = 0; k < poz.count; k++) {
          v.fromBufferAttribute(poz, k).applyMatrix4(n.matrixWorld).sub(Q);
          const t = Math.max(0, Math.min(1, (v.dot(eksen) / yari + 1) / 2)), w = t * t * (3 - 2 * t);
          si[k * 4] = i * 2; si[k * 4 + 1] = i * 2 + 1; sw[k * 4] = 1 - w; sw[k * 4 + 1] = w;
        }
        g.setAttribute("skinIndex", new THREE.BufferAttribute(si, 4)); g.setAttribute("skinWeight", new THREE.BufferAttribute(sw, 4));
      }
      const m = new THREE.SkinnedMesh(g, n.material);
      m.name = n.name; m.userData = n.userData; m.frustumCulled = false; m.renderOrder = n.renderOrder; m.visible = n.visible;
      m.position.copy(n.position); m.quaternion.copy(n.quaternion); m.scale.copy(n.scale);
      ust.add(m); ust.remove(n); m.updateMatrixWorld(true);
      m.bind(iskeletD, m.matrixWorld);
    }
  });
  rig.deri = iskeletD;
}

// (karakter, kostüm) iskeleti: yalnız Meshy GLB'den. Model henüz yüklenmediyse (ya da yüklenemediyse) null: kod iskeleti YOK (MSH5).
function iskelet(charKey, costumeIdx, gunKey) {
  if (!AVCI_GLB[charKey]) return null;
  avciGlbYukle(charKey, costumeIdx);
  const gk = avciGlbAnahtar(charKey, costumeIdx);
  if (gk && _avciGlb.get(gk)) {
    const zk = zirhAyir(gunKey); // AZR2: silah ve zırh ayrılır
    try { return avciGlbIskelet(charKey, costumeIdx, zk.gun, zk.zirh); } catch (_) { _avciGlb.set(gk, null); }
  }
  return null;
}

function rigSil(k) { const r = rigler.get(k); if (r && r.deri) r.deri.dispose(); rigler.delete(k); } // YUR2: esnek eklemin kemik dokusu GPU'da kalmasın
function rigAl(charKey, costumeIdx, gunKey) {
  const k = `${charKey}|${costumeIdx}|${gunKey || ""}`;
  let rig = rigler.get(k);
  if (!rig) {
    rig = iskelet(charKey, costumeIdx, gunKey);
    if (!rig) return null; // MSH5: Meshy modeli hazır değil; kod iskeleti yok
    bacakOlc(rig); klipBagla(charKey, rig); rigler.set(k, rig);
    rig.pozKalca0 = rig.kalca.position.clone(); // SUR1/POZ1: kalçanın dinlenme konumu (klipBagla dinlenmeye döndürür); pozSifirla buna döner
    const zk = zirhAyir(gunKey); // AZR2: zırh payı silah sayılmaz
    rig.tepGun = zk.gun; rig.firlat = !!FIRLAT_SILAH[zk.gun]; rig.tepYakin = rig.firlat || ((charKey === "veryi" || charKey === "kent") && !zk.gun); // TPM2: gövde tepmesinin gücü
    if (charKey === "bot" && costumeIdx > 0) ulkeRigSiniri(k);
    if (zk.zirh) zirhRigSiniri(k); // AZR2: zırhlı iskelet sınırı
  } else if (zirhAyir(gunKey).zirh) { // AZR2: LRU
    zirhRigLru(k);
  } else if (charKey === "bot" && costumeIdx > 0) { // LRU: son kullanılan sona
    const i = _ulkeRigSira.indexOf(k);
    if (i >= 0 && i !== _ulkeRigSira.length - 1) { _ulkeRigSira.splice(i, 1); _ulkeRigSira.push(k); }
  }
  return rig;
}
// KAR3: ülke botu iskeletleri bellekte en çok 3 ülke tutulur; en eskisinin iskeleti, duruş önbelleği ve ısınma kuyruğu atılır.
// Oyuncunun/botun rolündeki ülke atılmaz; ülkeye girişte (ulkeBotHazirla) kurulduğu için oyun ortasında
// yeniden kurulum olmaz.
const ULKE_RIG_EN_COK = 3;
const _ulkeRigSira = [];
function ulkeRigSiniri(k) {
  _ulkeRigSira.push(k);
  for (let i = 0; i < _ulkeRigSira.length - 1 && _ulkeRigSira.length > ULKE_RIG_EN_COK;) {
    const eski = _ulkeRigSira[i];
    if (eski === _rolGrup.bot || eski === _rolGrup.ben) { i++; continue; } // yalnız rol grupları (bot/oyuncu) atılmaz
    _ulkeRigSira.splice(i, 1);
    const rig = rigler.get(eski);
    rigSil(eski);
    _isinmaBasladi.delete(eski);
    for (let j = _isinmaKuyruk.length - 1; j >= 0; j--) if (_isinmaKuyruk[j].grup === eski) _isinmaKuyruk.splice(j, 1);
    for (const [ak, v] of _onbellek) if (v.grup === eski) onbellekSil(ak, v);
    _grupBayt.delete(eski); _grupCizim.delete(eski);
    if (rig) {
      if (aktifRig === rig) { try { sahne.remove(rig.kok); } catch (_) { /* sessiz */ } aktifRig = null; }
      rig.kok.traverse((m) => { if (m.isMesh && m.geometry && m.geometry.userData && m.geometry.userData.sinir) m.geometry.dispose(); });
    }
  }
}
// AZR2: zırhlı avcı iskeletleri bellekte en çok 6; en eskisinin iskeleti, duruşları ve ısınması atılır, zırh ağları dispose edilir.
// Oyuncunun güncel grubu atılmaz.
const ZIRH_RIG_EN_COK = 6;
const _zirhRigSira = [];
function zirhRigLru(k) {
  const i = _zirhRigSira.indexOf(k);
  if (i >= 0 && i !== _zirhRigSira.length - 1) { _zirhRigSira.splice(i, 1); _zirhRigSira.push(k); }
}
function zirhRigSiniri(k) {
  _zirhRigSira.push(k);
  for (let i = 0; i < _zirhRigSira.length - 1 && _zirhRigSira.length > ZIRH_RIG_EN_COK;) {
    const eski = _zirhRigSira[i];
    if (eski === _rolGrup.ben) { i++; continue; }
    _zirhRigSira.splice(i, 1);
    const rig = rigler.get(eski);
    rigSil(eski);
    _isinmaBasladi.delete(eski);
    for (let j = _isinmaKuyruk.length - 1; j >= 0; j--) if (_isinmaKuyruk[j].grup === eski) _isinmaKuyruk.splice(j, 1);
    for (const [ak, v] of _onbellek) if (v.grup === eski) onbellekSil(ak, v);
    for (const [ak, v] of [..._eskiOnb]) if (v.grup === eski) eskiSil(ak, v);
    _grupBayt.delete(eski); _grupCizim.delete(eski);
    if (rig) {
      if (aktifRig === rig) { try { sahne.remove(rig.kok); } catch (_) { /* sessiz */ } aktifRig = null; }
      try { zirhBirak(rig); } catch (_) { /* sessiz */ }
    }
  }
}
// AZR3: nadir zırhın Meshy modeli (GLB) geldi: o zırhı giyen iskeletler atılır, sonraki çizimde GLB zırhla kurulur. Duruşlar avciGlbGecis
// gibi eskiye taşınır: yenisi boş zamanda pişene dek eski (kod zırhlı) duruş basılır, oyun karesinde ağır ilk pişirme olmaz.
function zirhGlbHazir(id) {
  if (typeof id !== "string" || !id) return;
  const eslesir = (k) => zirhAyir(k).zirh === id; // iskelet/grup anahtarı ya da silah alanı: "@" sonrası zırh
  for (const k of [...rigler.keys()]) {
    if (!eslesir(k)) continue;
    const rig = rigler.get(k);
    if (aktifRig === rig) { try { sahne.remove(rig.kok); } catch (_) { /* sessiz */ } aktifRig = null; }
    rigSil(k);
    const i = _zirhRigSira.indexOf(k);
    if (i >= 0) _zirhRigSira.splice(i, 1);
    try { zirhBirak(rig); } catch (_) { /* sessiz */ }
  }
  for (const [ak, v] of [..._onbellek]) if (eslesir(v.gunKey)) eskiyeTasi(ak, v);
  for (const g of [..._isinmaBasladi]) if (eslesir(g)) _isinmaBasladi.delete(g);
  _adimOnb.clear();
}
// KAR3: Dünya Turu'nda ülkeye girişte (harita kurulurken) ülkenin 3D bot giysisini kur ve ısınmasını başlat.
function ulkeBotHazirla(kod) {
  if (!hazir || kapali) return false;
  const no = ulkeBotNo(kod);
  if (!no) return false;
  try {
    if (!rigAl("bot", no, "")) return false;
    if (!cevrimici()) {
      const kk = (typeof window.karakterKodKutusu === "function" && window.karakterKodKutusu("bot", 0)) || { ust: -40, alt: 46 };
      rolAta("bot", "bot", no, "", 160, 0.62, kk, dirAl(0.5), false);
    }
    return true;
  } catch (_) { return false; }
}

// ADM1: bacağın gerçek boyu (kalça ekleminden taban altına, model birimi) ve ona göre yürüyüş genliği. Taze iskelette
// (bacaklar düz) ölçülür; adım uzunluğu ve ayak taban noktası bu değerden gelir, böylece her avcının bacağına göre ayak
// yere basar. Genlik YALNIZ iskeletten türer (boyuta/kutuya bağlı değil): pişmiş duruşlar her yerde aynı kalır.
function bacakOlc(rig) {
  rig.bacakBoyu = 26; rig.adimGenlik = ADIM_GENLIK_AZ;
  try {
    rig.kok.updateMatrixWorld(true);
    const kutuB = new THREE.Box3().setFromObject(rig.bacakSag);
    const kalcaNok = new THREE.Vector3(); rig.bacakSag.getWorldPosition(kalcaNok);
    const boy = kalcaNok.y - kutuB.min.y;
    if (boy > 4 && boy < 80) rig.bacakBoyu = boy;
    const z0 = kamera.zoom;
    kamera.zoom = 1; kamera.updateProjectionMatrix(); kamera.updateMatrixWorld();
    const { minY, maxY } = ekranSinir(rig.kok);
    kamera.zoom = z0; kamera.updateProjectionMatrix();
    const yuk = Math.max(1e-3, maxY - minY) * 52.5;
    rig.adimGenlik = genlikSec(rig.bacakBoyu / yuk * ADIM_REF_PX);
  } catch (_) { /* varsayılanlar */ }
}

function aciFarki(a) {
  return Math.atan2(Math.sin(a), Math.cos(a));
}

// DNT-D-1: tek seferlik önizleme tuvalleri (charIconUrl, kart, kostüm simgesi) her biri yeni kimlik açar; durum kayıtları sınırlanır
const DURUM_SINIR = 96, DURUM_HEDEF = 72;
function durumBudama(koru) {
  for (const [k, v] of durumlar) {
    if (durumlar.size <= DURUM_HEDEF) break;
    if (k === koru || String(k).indexOf("onizleme") !== 0) continue; // DNT-D-1: oyun kimlikleri (ben, bot, uzak oyuncu) korunur
    if (v.onbellek) { try { v.onbellek.width = 0; v.onbellek.height = 0; } catch (_) { /* sessiz */ } } // DNT-D-1: tuval belleği hemen geri verilir
    durumlar.delete(k);
  }
}
function durumAl(kimlik) {
  let d = durumlar.get(kimlik);
  if (!d) {
    // Kimliğe göre sabit kare fazı: avcılar aynı karede 3D'ye yüklenmesin, yük karelere dağılsın.
    let h = 0;
    const s = String(kimlik);
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
    d = { aci: null, son: 0, govdeX: 0, bacakSagX: 0, bacakSolX: 0, omuzSagX: 0, omuzSolX: 0, elSagX: 0, nisan: 0,
      faz: Math.abs(h) % 2,
      // 2D önbellek: son çizilen 3D kare ve yerleşimi; aradaki karelerde yalnız drawImage yapılır
      onbellek: null, gBoyut: 0, gAyakX: 0, gAltPx: 0, gOlcek: 1, gN: 0, namluX0: 0, namluY0: 0,
      sonKare: -1e9, sonAci: null, sonDurum: "", sonRender: 0 };
    durumlar.set(kimlik, d);
    if (durumlar.size > DURUM_SINIR) durumBudama(kimlik); // DNT-D-1: en eski önizleme kayıtları düşer
  }
  return d;
}

// Bacak açısı dalgası: üçgen dalga ile sinüsün karışımı. Destek ayağı yerde neredeyse sabit hızla geriye gider (ayak sürünmez),
// uçlarda yumuşak döner. Düz sinüs ortada hızlı, uçlarda yavaş olduğundan ayağı yerde 3 px'e kadar oynatıyordu.
const DALGA_UCGEN = 0.8;
function bacakDalga(a) {
  const ucgen = 2 / Math.PI * Math.asin(Math.sin(a));
  return DALGA_UCGEN * ucgen + (1 - DALGA_UCGEN) * Math.sin(a);
}

// ===== ADM1: adım, gidilen yola bağlıdır (ayak kaymaz) =====
// Yürüme fazı zamandan değil yoldan akar: faz (walkPhase) 12 ile çarpılıp bir devir (2π) = bir tam adım çifti. Bir devirde
// gövde, destek ayağının yerde kat ettiği yolu iki kez gider: CEVRIM = 4 · L · sin(A) (L bacak boyu, A salınım genliği).
// Model yerden eğik görüldüğü için (kamera yüksekliği) ekranda ileri-geri adım dikeyde sinE kadar kısalır; gidiş yönü
// ile bakış yönü farklıysa (nişanla yan yan yürüme) yalnız bakış eksenindeki bileşen ayağı sürer, geri yürüyüşte faz geri akar.
const ADIM_PERIYOT = 2 * Math.PI / 12; // walkPhase'in bir devri (bir tam adım çifti)
const ADIM_GENLIK_AZ = 0.52, ADIM_GENLIK_COK = 1.0; // bacak salınım genliği (rad): kısa bacakta büyür
const ADIM_REF_PX = 63; // size 70 avcının ekran boyu (yaklaşık, piksel): genlik seçiminde bacak/boy oranı bununla çarpılır
const ADIM_HEDEF_PX = 10.5; // L·sin(A) hedefi (piksel): bir adımda destek ayağı ≈ 21 px yol alır (size 70'te)
const _adimOnb = new Map();
// Bir adımın (destek ayağının uçtan uca yolu) ekrandaki vektörü: yürüme duruşunun uç kareleri (2 ve 6) bu yön ve nişan
// durumuyla, pişirmedeki aynı ölçek formülüyle ölçülür. Böylece eğik kamera, yön, gerçek bacak boyu ve genlik kendiliğinden
// hesaba girer. Sonuç (boy, yön, nişan) başına bir kez hesaplanır, önbellekte kalır (render yok, yalnız izdüşüm).
function adimBilgi(charKey, costumeIdx, gunKey, size, dir, nisan) {
  const kk = (typeof window.karakterKodKutusu === "function" && window.karakterKodKutusu(charKey, costumeIdx)) || { ust: -40, alt: 46 };
  const anahtar = `${charKey}|${costumeIdx}|${gunKey || ""}|${Math.round(size)}|${kk.alt - kk.ust}|${dir}|${nisan ? 1 : 0}`;
  let b = _adimOnb.get(anahtar);
  if (b) return b;
  if (_atlasAcik) { // ATL1: ayak noktaları atlasın 8 yürüme karesinden (silahtan bağımsız); canlı yolla aynı formül (adimHesap)
    const m = atlasModel(charKey, costumeIdx, gunKey);
    if (m && !_atlas) return null;
    if (m) {
      const gorunum = (kk.alt - kk.ust) * (size / 100) * 1.06 * 0.92;
      const fx = [new Float64Array(8), new Float64Array(8)], fy = [new Float64Array(8), new Float64Array(8)];
      let durum = 2;
      for (let k = 0; k < 8 && durum === 2; k++) {
        const w = _atlas.yurume(m, gunKey || "", dir, !!nisan, k);
        if (typeof w === "number") { durum = w; break; }
        const olc = gorunum / w.izH; // canlı yol: ekranNdc = gorunum / kr.yuk (piksel / NDC) = gorunum / izH(piksel) tuval pikselinde
        fx[0][k] = (w.sag.x - w.ayakX) * olc; fy[0][k] = (w.sag.y - w.altPx) * olc;
        fx[1][k] = (w.sol.x - w.ayakX) * olc; fy[1][k] = (w.sol.y - w.altPx) * olc;
      }
      if (durum === 2) { b = adimHesap(fx, fy, dir); _adimOnb.set(anahtar, b); return b; }
      if (durum === 1) return null; // yükleniyor: çağıran yedek adım hesabına düşer
    }
  }
  if (!rendererGerek("adim")) return null;
  const rig = rigAl(charKey, costumeIdx, gunKey || "");
  if (!rig) return null; // ADM2: Meshy modeli henüz yüklenmedi (MSH5: kod iskeleti yok); çağıran yedek adım hesabına düşer, önbelleğe yazılmaz
  const z0 = kamera.zoom;
  kamera.zoom = 1; kamera.updateProjectionMatrix(); kamera.updateMatrixWorld();
  let gorunum = (kk.alt - kk.ust) * (size / 100) * 1.06 * 0.92;
  if (rig.glb) gorunum *= AVCI_GLB_BOY; // YUR1: modelPise ile aynı boy
  const v = new THREE.Vector3();
  const kr = klipRef(rig, charKey, costumeIdx, gunKey || "", dir, nisan); // YUR2: ölçek duran avcıdan (diz kırınca boy şişmesin)
  // Her karede iki ayağın taban noktası: x kökten, y duruşun en alt noktasından (sprite alt noktasından yere oturur)
  const fx = [new Float64Array(8), new Float64Array(8)], fy = [new Float64Array(8), new Float64Array(8)]; // [sağ, sol]
  const ayakEkran = (kare) => {
    const d = bakeDurum(dir);
    canlandir(rig, d, bakeSecenek(charKey, costumeIdx, gunKey || "", "walk", kare, nisan), 0, bakeSimdi("walk", kare));
    rig.kok.updateMatrixWorld(true);
    const sn = ekranSinir(rig.kok, rig.silahGrup), { minY, maxY } = sn;
    const yer = yerSec(sn, gorunum); // sprite bu çizgiden yere oturur (modelPise'daki yerPx ile aynı)
    const ekranNdc = gorunum / Math.max(1e-3, kr ? kr.yuk : maxY - minY); // piksel / NDC (modelPise: olcek * z * boyut/2)
    [rig.bacakSag, rig.bacakSol].forEach((bacak, i) => {
      tabanDunya(rig, bacak, v); v.project(kamera);
      fx[i][kare] = v.x * ekranNdc; fy[i][kare] = -(v.y - yer) * ekranNdc;
    });
  };
  for (let k = 0; k < 8; k++) ayakEkran(k);
  kamera.zoom = z0; kamera.updateProjectionMatrix();
  b = adimHesap(fx, fy, dir);
  _adimOnb.set(anahtar, b);
  return b;
}
// Sekiz yürüme karesinin ayak noktalarından (ekran pikseli; fx, fy: [sağ, sol][kare]) adım vektörü ve ayak kayması tablosu (ATL1: canlı ve atlas yolu ortak)
function adimHesap(fx, fy, dir) {
  // Ayak köküne göre ekranda: kare 2'de arkada, 6'da önde (sağ ayak); y yerden ölçüldüğünden köke göre değil altına göre
  let ex = fx[0][6] - fx[0][2], ey = (fy[0][6] - fy[0][2]); // ileri yönde bir adım (piksel)
  let uz = Math.hypot(ex, ey);
  if (uz < 1) { ex = Math.sin(dirAci(dir)); ey = Math.cos(dirAci(dir)) * KAMERA_KISALMA; uz = Math.hypot(ex, ey); } // DNG5: ekranda kısalmış // bacak görünmüyorsa (dikey) tabana yaslan
  // Sprite alt noktasından yere oturur: destek ayağı kareden kareye hem adım yönüne dik (bot eğilmesi, kalça düşmesi) hem de
  // yön boyunca doğrusal olmayan (alt nokta ayağın kendisiyken sprite ona yapışır) oynar. Her karede destek ayağının
  // gerçek konumuyla "doğrusal ideal" (nötr duruştan, adım çizgisi boyunca eşit hızla) arasındaki fark tutulur; sprite o kadar kayar.
  const sh = [new Float64Array(16), new Float64Array(16)];
  const DESTEK_P = [{ 6: 0, 7: 0.25, 0: 0.5, 1: 0.75, 2: 1 }, { 2: 0, 3: 0.25, 4: 0.5, 5: 0.75, 6: 1 }];
  for (let i = 0; i < 2; i++) {
    const n = i === 0 ? 0 : 4; // nötr (bacaklar yan yana) kare
    for (let k = 0; k < 8; k++) {
      const pk = DESTEK_P[i][k];
      if (pk === undefined) continue;
      // doğrusal ideal: nötrden E · (0,5 − p); sağ ayakta E ileri yönde, sol ayakta aynı çizgi (ayna bacak)
      const lx = fx[i][n] + ex * (0.5 - pk), ly = fy[i][n] + ey * (0.5 - pk);
      sh[i][k * 2] = lx - fx[i][k]; sh[i][k * 2 + 1] = ly - fy[i][k];
    }
  }
  return { ex, ey, uz, cevrim: 2 * uz, sh, n: [{ x: fx[0][0], y: fy[0][0] }, { x: fx[1][4], y: fy[1][4] }] };
}
// Bacak boyu (piksel) kısaysa adım yetişsin diye genlik büyür; ADIM_HEDEF_PX'e ulaşamayan bacak üst sınırda kalır.
function genlikSec(LS) {
  const sin = Math.min(0.97, ADIM_HEDEF_PX / Math.max(1e-3, LS));
  return Math.max(ADIM_GENLIK_AZ, Math.min(ADIM_GENLIK_COK, Math.asin(sin)));
}
// YUR1: bacaklar ekranda 'aci' (atan2(x, y)) yönüne adımlarken bir adımda yerdeki ayağın aldığı yol (piksel); model hazır değilse null (ADM2)
function adimUz(charKey, costumeIdx, gunKey, size, aci, nisan) {
  const b = adimBilgi(charKey, costumeIdx, gunKey, size, dirAl(aci), !!nisan);
  return b ? b.uz : null;
}
// YUR1 ayak kilidi: çizilen karenin ayakları (A: [sağ, sol], ayak çizgisine göre) ile yerde durması gereken yer arasındaki fark.
// Yerdeki ayak, adımın ortasındaki yerinden (N) gövdenin gittiği yolun tersine düz çizgide geri kalır; sprite bu farkla kaydırılır.
// Ayak değişiminde (havada) iki ayağın farkı yumuşak karışır. kf: 0..8 (0 = sağ ayak ortada, 4 = sol ayak ortada).
const KILIT_GECIS = 0.2; // game.js ADM_UCUS ile aynı
const _kilit = { x: 0, y: 0 };
function ayakKilit(kf, A, N, fx, fy, enCok) {
  const q0 = ((kf - 6 + 16) % 8) / 4; // sağ ayağın adımı 0..1, 1..2 = sol ayağınki
  const sagda = q0 < 1, p = sagda ? q0 : q0 - 1, i = sagda ? 0 : 1;
  const S = (j, q) => { _kilit.x = N[j].x + fx * (0.5 - q) - A[j].x; _kilit.y = N[j].y + fy * (0.5 - q) - A[j].y; };
  S(i, p);
  let x = _kilit.x, y = _kilit.y;
  let w = 0, q = 0; // öbür ayağın payı
  if (p > 1 - KILIT_GECIS) { w = (p - 1 + KILIT_GECIS) / (2 * KILIT_GECIS); q = p - 1; }
  else if (p < KILIT_GECIS) { w = (KILIT_GECIS - p) / (2 * KILIT_GECIS); q = 1 + p; }
  if (w > 0) { w = w * w * (3 - 2 * w); S(1 - i, q); x += (_kilit.x - x) * w; y += (_kilit.y - y) * w; }
  const u = Math.hypot(x, y);
  if (u > enCok) { x *= enCok / u; y *= enCok / u; }
  _kilit.x = x; _kilit.y = y;
  return _kilit;
}
// Çizimin adım bilgisi: oyundan gelen gidiş yönü (o.adm), yoksa bakış yönü. fx, fy: bacakların ileri adım vektörü (piksel)
function admCoz(o, aci, size, uzYedek) {
  const a = o.adm;
  if (!a) return { fx: Math.sin(aci) * uzYedek, fy: Math.cos(aci) * uzYedek, bacAci: aci };
  const u = a.uz * size / (a.size || 70) * a.yon;
  return { fx: a.mx * u, fy: a.my * u, bacAci: a.bacAci };
}

// ===== Zengin animasyon (klip) =====
// Blender'da elle yazılmış, Bezier yumuşatmalı ve ayakları IK ile yere kilitli klipler (araclar/blender/anim_avci.py) kare kare
// pişirilip aşağıdaki veriye yazılır. Bir avcıda klip yalnız ZENGIN_ANIM[charKey] açıkken ve veri varsa çalışır (rig.klip);
// öbür avcılar eski kod yolunu aynen kullanır. Eklem adları sözleşmedir: klipteki her ad rig'de aynı adlı grubu sürer
// (kalca, govde, bas, omuzSag/Sol, dirsekSag/Sol, elSag/Sol, bacakSag/Sol, dizSag/Sol, isteğe bağlı bilekSag/Sol).
// Veri: poz -> { n: kare sayısı, kok: [x,y,z] kalça ofseti (kare başına), kokS: [x,y,z] kök ölçeği, eklem: { ad: [[x,y,z] euler XYZ radyan] } }.
// Poz ve kare indeksi pozAl/kareAl'dan gelir: pişirme (bakeSecenek/bakeSimdi) ile canlı çizim aynı kareyi seçer.
const ZENGIN_ANIM = { kinkin: true };
// ==== ZENGIN-KLIP-BASLA (üretilen: araclar/blender/anim_avci.py; elle düzenleme) ====
const ZENGIN_KLIP = {"kinkin":{"idle":{"n":4,"kok":[[0.7,-0.28,0.0],[0.0,-0.12,0.0],[-0.7,-0.28,0.0],[0.0,-0.24,0.0]],"kokS":[[1.0,1.0,1.0],[1.0,1.0,1.0],[1.0,1.0,1.0],[1.0,1.0,1.0]],"eklem":{"kalca":[[-0.0,0.0,0.0227],[-0.0,0.0,0.0],[-0.0,0.0,-0.0227],[-0.0,0.0,-0.0]],"govde":[[-0.0,0.014,-0.0175],[-0.0227,0.0,-0.0],[-0.0,-0.014,0.0175],[0.0227,-0.0,0.0]],"bas":[[0.0052,-0.0087,-0.0363],[0.0244,-0.0,0.0209],[0.0052,0.0087,0.0363],[-0.014,0.0,-0.0209]],"omuzSag":[[-0.2262,0.0,0.0384],[-0.2548,0.0,0.0524],[-0.2625,0.0,0.0384],[-0.2339,0.0,0.0244]],"dirsekSag":[[-0.1717,0.0,-0.0],[-0.2313,0.0,0.0],[-0.2472,0.0,0.0],[-0.1876,-0.0,-0.0]],"elSag":[[0.0,0.0,-0.0],[-0.0,0.0,0.0],[-0.0,0.0,0.0],[0.0,-0.0,0.0]],"omuzSol":[[0.053,-0.0,-0.0384],[0.0244,-0.0,-0.0524],[0.0168,-0.0,-0.0384],[0.0454,-0.0,-0.0244]],"dirsekSol":[[-0.1018,-0.0,0.0],[-0.1614,-0.0,0.0],[-0.1774,-0.0,0.0],[-0.1178,-0.0,-0.0]],"elSol":[[-0.0,-0.0,0.0],[0.0,0.0,-0.0],[-0.0,0.0,-0.0],[0.0,0.0,0.0]],"bacakSag":[[-1.8604,-1.4684,-1.8493],[-2.1364,-1.5372,-2.1375],[-1.6922,-1.5217,-1.7056],[-1.8256,-1.4999,-1.8271]],"dizSag":[[0.1923,0.0,-0.0],[0.1468,0.0,-0.0],[0.2815,0.0,0.0],[0.2268,-0.0,-0.0]],"bilekSag":[[2.6276,1.54,-2.7443],[3.0689,1.5527,3.0958],[-2.2656,1.556,2.0555],[3.0293,1.5528,3.0957]],"bacakSol":[[-1.5308,-1.3481,-1.5118],[-1.2164,-1.5083,-1.1859],[-1.0756,-1.5075,-1.0314],[-1.431,-1.4333,-1.3995]],"dizSol":[[0.2316,0.0,-0.0],[0.0047,0.0,0.0],[0.0891,0.0,-0.0],[0.1553,-0.0,0.0]],"bilekSol":[[0.9235,1.5489,-0.9554],[0.9584,1.5328,-0.9048],[0.8929,1.5166,-0.9042],[0.8889,1.5328,-0.9083]]}},"walk":{"n":8,"kok":[[1.0,-0.7,0.0],[0.707,-0.3,0.0],[0.0,-1.8,0.0],[-0.707,-2.4,0.0],[-1.0,-0.7,0.0],[-0.707,-0.3,0.0],[0.0,-1.8,0.0],[0.707,-2.4,0.0]],"kokS":[[1.0,1.0,1.0],[1.0,1.0,1.0],[1.0,1.0,1.0],[1.0,1.0,1.0],[1.0,1.0,1.0],[1.0,1.0,1.0],[1.0,1.0,1.0],[1.0,1.0,1.0]],"eklem":{"kalca":[[0.0087,0.0,0.0524],[0.0087,0.0617,0.037],[0.0087,0.0873,0.0],[0.0087,0.0617,-0.037],[0.0087,0.0,-0.0524],[0.0087,-0.0617,-0.037],[0.0087,-0.0873,-0.0],[0.0087,-0.0617,0.037]],"govde":[[0.0349,-0.0,-0.0314],[0.014,-0.1111,-0.0222],[0.0349,-0.1571,-0.0],[0.0559,-0.1111,0.0222],[0.0349,0.0,0.0314],[0.014,0.1111,0.0222],[0.0349,0.1571,0.0],[0.0559,0.1111,-0.0222]],"bas":[[-0.0349,0.0,0.0148],[-0.0209,0.0444,0.0209],[-0.0349,0.0628,0.0148],[-0.0489,0.0444,0.0],[-0.0349,-0.0,-0.0148],[-0.0209,-0.0444,-0.0209],[-0.0349,-0.0628,-0.0148],[-0.0489,-0.0444,-0.0]],"omuzSag":[[-0.4538,0.0,0.0611],[-0.5032,-0.0,0.0611],[-0.5236,-0.0,0.0611],[-0.5032,0.0,0.0611],[-0.4538,0.0,0.0611],[-0.4044,0.0,0.0611],[-0.384,0.0,0.0611],[-0.4044,0.0,0.0611]],"dirsekSag":[[-0.3346,0.0,-0.0],[-0.384,0.0,0.0],[-0.4333,-0.0,0.0],[-0.4538,0.0,0.0],[-0.4333,0.0,-0.0],[-0.384,-0.0,-0.0],[-0.3346,-0.0,-0.0],[-0.3142,0.0,0.0]],"elSag":[[0.0,0.0,0.0],[-0.0,0.0,-0.0],[0.0,-0.0,0.0],[-0.0,0.0,-0.0],[-0.0,0.0,-0.0],[0.0,-0.0,-0.0],[-0.0,-0.0,-0.0],[-0.0,-0.0,-0.0]],"omuzSol":[[-0.0,-0.0,-0.0611],[0.2962,-0.0,-0.0611],[0.4189,-0.0,-0.0611],[0.2962,-0.0,-0.0611],[-0.0,-0.0,-0.0611],[-0.2962,-0.0,-0.0611],[-0.4189,-0.0,-0.0611],[-0.2962,-0.0,-0.0611]],"dirsekSol":[[-0.4273,-0.0,0.0],[-0.2793,0.0,0.0],[-0.1312,0.0,0.0],[-0.0698,-0.0,0.0],[-0.1312,0.0,-0.0],[-0.2793,-0.0,0.0],[-0.4273,0.0,0.0],[-0.4887,0.0,0.0]],"elSol":[[0.0494,0.0,-0.0],[-0.0,0.0,0.0],[-0.0494,-0.0,0.0],[-0.0698,0.0,0.0],[-0.0494,0.0,-0.0],[0.0,0.0,-0.0],[0.0494,0.0,-0.0],[0.0698,0.0,0.0]],"bacakSag":[[-1.7362,-1.3622,-1.7285],[-1.7549,-1.2947,-1.9088],[-1.4544,-1.0632,-1.7496],[-1.2566,-1.019,-1.6119],[-1.6456,-1.1321,-1.6028],[-1.8763,-1.2718,-1.5476],[-1.7144,-1.3826,-1.3453],[-1.6893,-1.2562,-1.4652]],"dizSag":[[0.3217,0.0,-0.0],[0.5024,0.0,-0.0],[1.1458,0.0,0.0],[1.3862,0.0,0.0],[1.1676,0.0,0.0],[0.8577,-0.0,-0.0],[0.5199,0.0,0.0],[0.6158,0.0,-0.0]],"bilekSag":[[2.9539,1.5377,-3.1219],[2.727,1.5464,-2.9961],[0.9638,1.3978,-1.5855],[0.7004,1.3157,-1.4763],[0.9383,1.3234,-1.6165],[1.2336,1.336,-1.7422],[1.5273,1.4185,-1.8354],[1.41,1.3565,-1.7392]],"bacakSol":[[-1.5972,-0.811,-1.5454],[-1.8949,-0.9913,-1.5696],[-2.0286,-1.2236,-1.6716],[-1.8703,-1.2536,-1.6568],[-1.2743,-1.4517,-1.2614],[-1.0813,-1.3048,-1.2115],[-1.191,-0.8903,-1.4325],[-1.2061,-0.6966,-1.5439]],"dizSol":[[1.156,-0.0,-0.0],[0.8437,0.0,0.0],[0.4987,0.0,-0.0],[0.5979,0.0,-0.0],[0.2859,-0.0,0.0],[0.4801,-0.0,-0.0],[1.1355,-0.0,0.0],[1.377,-0.0,0.0]],"bilekSol":[[1.0621,1.3239,-1.5088],[1.0518,1.3368,-1.3653],[1.0732,1.4183,-1.2539],[1.1196,1.3568,-1.3743],[-0.1139,1.5341,-0.006],[-0.058,1.5443,-0.1444],[1.0718,1.3967,-1.5547],[1.1066,1.3139,-1.6685]]}},"run":{"n":8,"kok":[[0.9,-3.2,0.0],[0.636,3.6,0.0],[0.0,-1.6,0.0],[-0.636,-5.2,0.0],[-0.9,-3.2,0.0],[-0.636,3.6,0.0],[0.0,-1.6,0.0],[0.636,-5.2,0.0]],"kokS":[[1.0,1.0,1.0],[1.0,1.0,1.0],[1.0,1.0,1.0],[1.0,1.0,1.0],[1.0,1.0,1.0],[1.0,1.0,1.0],[1.0,1.0,1.0],[1.0,1.0,1.0]],"eklem":{"kalca":[[0.0524,0.0,0.0611],[0.0524,0.0864,0.0432],[0.0524,0.1222,0.0],[0.0524,0.0864,-0.0432],[0.0524,0.0,-0.0611],[0.0524,-0.0864,-0.0432],[0.0524,-0.1222,-0.0],[0.0524,-0.0864,0.0432]],"govde":[[0.192,-0.0,-0.0349],[0.1571,-0.1481,-0.0247],[0.192,-0.2094,-0.0],[0.2269,-0.1481,0.0247],[0.192,0.0,0.0349],[0.1571,0.1481,0.0247],[0.192,0.2094,0.0],[0.2269,0.1481,-0.0247]],"bas":[[-0.1571,0.0,0.0262],[-0.1571,0.0617,0.0185],[-0.1571,0.0873,-0.0],[-0.1571,0.0617,-0.0185],[-0.1571,-0.0,-0.0262],[-0.1571,-0.0617,-0.0185],[-0.1571,-0.0873,0.0],[-0.1571,-0.0617,0.0185]],"omuzSag":[[-0.5236,0.0,0.0698],[-0.6223,-0.0,0.0698],[-0.6632,-0.0,0.0698],[-0.6223,-0.0,0.0698],[-0.5236,0.0,0.0698],[-0.4249,0.0,0.0698],[-0.384,0.0,0.0698],[-0.4249,0.0,0.0698]],"dirsekSag":[[-0.7739,-0.0,0.0],[-0.8727,0.0,-0.0],[-0.9714,-0.0,0.0],[-1.0123,-0.0,-0.0],[-0.9714,-0.0,0.0],[-0.8727,-0.0,-0.0],[-0.7739,0.0,0.0],[-0.733,0.0,0.0]],"elSag":[[0.0,-0.0,0.0],[-0.0,0.0,0.0],[-0.0,-0.0,-0.0],[0.0,-0.0,-0.0],[-0.0,0.0,0.0],[-0.0,-0.0,-0.0],[0.0,0.0,-0.0],[0.0,0.0,-0.0]],"omuzSol":[[-0.0,-0.0,-0.0698],[0.5183,-0.0,-0.0698],[0.733,-0.0,-0.0698],[0.5183,-0.0,-0.0698],[-0.0,-0.0,-0.0698],[-0.5183,-0.0,-0.0698],[-0.733,-0.0,-0.0698],[-0.5183,-0.0,-0.0698]],"dirsekSol":[[-1.4932,-0.0,-0.0],[-1.2217,0.0,-0.0],[-0.9502,0.0,0.0],[-0.8378,0.0,0.0],[-0.9502,-0.0,0.0],[-1.2217,0.0,-0.0],[-1.4932,-0.0,-0.0],[-1.6057,0.0,-0.0]],"elSol":[[0.0,0.0,-0.0],[-0.0,-0.0,0.0],[-0.0,-0.0,0.0],[-0.0,0.0,0.0],[0.0,0.0,-0.0],[0.0,-0.0,-0.0],[-0.0,0.0,-0.0],[0.0,-0.0,-0.0]],"bacakSag":[[-1.6058,-0.9845,-1.6273],[-1.425,-0.9861,-1.7796],[-1.5052,-0.798,-1.751],[-1.9831,-0.7969,-1.7598],[-2.186,-1.1355,-1.7472],[-1.9737,-1.4406,-1.5335],[-1.6337,-1.3695,-1.2091],[-1.7078,-1.0309,-1.4521]],"dizSag":[[1.0623,-0.0,-0.0],[1.1605,-0.0,0.0],[1.6956,-0.0,-0.0],[1.7659,-0.0,-0.0],[1.1491,0.0,-0.0],[0.5546,-0.0,0.0],[0.568,0.0,0.0],[1.0692,0.0,0.0]],"bilekSag":[[1.4256,1.4914,-1.9646],[1.0152,1.1608,-1.6187],[0.6713,0.9442,-1.5803],[0.6347,0.9062,-1.6305],[0.9935,1.0756,-1.6701],[1.5184,1.3845,-1.8719],[1.9201,1.5057,-2.2511],[1.1892,1.3791,-1.7461]],"bacakSol":[[-1.9346,-0.8168,-1.4505],[-1.9968,-1.1359,-1.5593],[-2.1376,-1.1751,-1.7349],[-1.8968,-1.0073,-1.6753],[-1.4974,-1.0645,-1.5009],[-1.0906,-0.9437,-1.3734],[-1.2931,-0.5809,-1.4195],[-1.7675,-0.5073,-1.4125]],"dizSol":[[1.1384,0.0,0.0],[0.5345,0.0,-0.0],[0.5494,0.0,-0.0],[1.0588,-0.0,-0.0],[1.0516,0.0,0.0],[1.1512,-0.0,-0.0],[1.6879,0.0,0.0],[1.7577,0.0,0.0]],"bilekSol":[[1.0242,1.0775,-1.4534],[1.0448,1.3839,-1.2144],[0.5729,1.5022,-0.7794],[0.8947,1.3797,-1.3674],[0.6608,1.4907,-1.1448],[1.0058,1.1597,-1.5213],[0.8351,0.9431,-1.5598],[0.7977,0.908,-1.5003]]}},"shoot":{"n":2,"kok":[[0.2,-1.4,0.3],[0.0,-2.4,-1.0]],"kokS":[[1.0,1.0,1.0],[1.0,1.0,1.0]],"eklem":{"kalca":[[-0.0,0.0349,-0.0],[0.0175,0.0611,-0.0]],"govde":[[0.0698,-0.0524,-0.0],[-0.0524,-0.0873,-0.0]],"bas":[[0.0436,-0.0349,0.0],[-0.0698,-0.0524,0.0175]],"omuzSag":[[-1.5708,-0.0,0.0349],[-1.5708,-0.0,0.0349]],"dirsekSag":[[-0.0611,-0.0,0.0],[-0.1833,-0.0,-0.0]],"elSag":[[-0.0,0.0,0.0],[-0.1501,0.0,0.0]],"omuzSol":[[-0.4538,-0.0,-0.0873],[-0.6632,-0.0,-0.0873]],"dirsekSol":[[-0.2967,-0.0,-0.0],[-0.5236,0.0,0.0]],"elSol":[[-0.0,0.0,-0.0],[-0.0,0.0,-0.0]],"bacakSag":[[-1.9582,-1.3384,-1.8673],[-2.0307,-1.2561,-1.8757]],"dizSag":[[0.5472,0.0,0.0],[0.7053,-0.0,0.0]],"bilekSag":[[1.5623,1.4673,-1.892],[1.3687,1.4163,-1.7858]],"bacakSol":[[-1.48,-1.2463,-1.6358],[-1.5581,-1.1172,-1.668]],"dizSol":[[0.4542,-0.0,-0.0],[0.709,0.0,0.0]],"bilekSol":[[-1.6063,1.4178,1.4802],[-1.6687,1.4519,1.4164]]}},"ozel:sevinc":{"n":8,"kok":[[0.0,-4.2,0.0],[0.0,3.4,0.0],[0.0,9.0,0.0],[0.0,5.5,0.0],[0.0,-1.8,0.0],[0.0,-4.8,0.0],[0.0,-1.0,0.0],[0.0,-3.0,0.0]],"kokS":[[1.055,0.9,1.055],[0.945,1.1,0.945],[0.967,1.06,0.967],[0.989,1.02,0.989],[1.0385,0.93,1.0385],[1.066,0.88,1.066],[1.0055,0.99,1.0055],[1.033,0.94,1.033]],"eklem":{"kalca":[[0.0698,0.0,-0.0],[-0.0,0.0,-0.0],[-0.0349,0.0,-0.0],[-0.0,0.0,-0.0],[-0.0,0.0,-0.0],[0.0698,0.0,-0.0],[-0.0,0.0,-0.0],[-0.0,0.0,-0.0]],"govde":[[0.1396,0.0,-0.0],[-0.1047,0.0617,-0.0],[-0.1047,0.0873,-0.0],[-0.1047,0.0617,-0.0],[0.0349,0.0,-0.0],[0.1396,-0.0617,-0.0],[0.0349,-0.0873,-0.0],[0.1396,-0.0617,-0.0]],"bas":[[0.1047,0.0,0.0441],[-0.0698,-0.0494,0.0512],[-0.2094,-0.0698,0.0283],[-0.1396,-0.0494,-0.0112],[-0.0349,-0.0,-0.0441],[0.0698,0.0494,-0.0512],[0.0,0.0698,-0.0283],[0.0873,0.0494,0.0112]],"omuzSag":[[0.4887,0.0,0.1047],[-2.0944,-0.0,0.5236],[-2.8798,-0.0,0.5236],[-2.7925,-0.0,0.5236],[-2.618,-0.0,0.5236],[-2.3038,-0.0,0.2618],[-2.7227,-0.0,0.5236],[-2.1293,-0.0,0.2618]],"dirsekSag":[[-0.4363,-0.0,-0.0],[-0.2443,-0.0,0.0],[-0.2443,0.0,-0.0],[-0.2443,-0.0,0.0],[-0.2443,0.0,-0.0],[-0.2443,-0.0,-0.0],[-0.2443,-0.0,0.0],[-0.2443,-0.0,0.0]],"elSag":[[0.0,0.0,0.0],[-0.0,-0.0,0.0],[-0.0,-0.0,0.0],[0.0,-0.0,-0.0],[-0.0,-0.0,0.0],[-0.0,-0.0,-0.0],[0.0,-0.0,-0.0],[0.0,-0.0,-0.0]],"omuzSol":[[0.4887,-0.0,-0.1047],[-2.0944,-0.0,-0.5236],[-2.8798,-0.0,-0.5236],[-2.7925,-0.0,-0.5236],[-2.618,-0.0,-0.5236],[-2.3038,-0.0,-0.2618],[-2.7227,-0.0,-0.5236],[-2.1293,-0.0,-0.2618]],"dirsekSol":[[-0.4363,0.0,-0.0],[-0.2443,0.0,-0.0],[-0.2443,0.0,-0.0],[-0.2443,-0.0,0.0],[-0.2443,-0.0,0.0],[-0.2443,0.0,-0.0],[-0.2443,0.0,0.0],[-0.2443,0.0,-0.0]],"elSol":[[-0.0,0.0,-0.0],[0.0,0.0,-0.0],[0.0,0.0,0.0],[-0.0,0.0,-0.0],[-0.0,0.0,-0.0],[0.0,-0.0,0.0],[0.0,0.0,-0.0],[0.0,0.0,-0.0]],"bacakSag":[[-1.6802,-1.1032,-1.6057],[-1.637,-1.158,-1.6136],[-1.5956,-0.9295,-1.6133],[-1.634,-1.0359,-1.6108],[-1.624,-1.2637,-1.6274],[-1.677,-1.0672,-1.6025],[-1.6556,-1.3688,-1.6581],[-1.6097,-1.1832,-1.6136]],"dizSag":[[1.0281,-0.0,-0.0],[0.882,0.0,0.0],[1.3426,-0.0,0.0],[1.1275,-0.0,-0.0],[0.7031,-0.0,0.0],[1.1016,-0.0,0.0],[0.4916,-0.0,0.0],[0.8658,-0.0,-0.0]],"bilekSag":[[2.089,1.5529,-2.6499],[1.116,0.7059,-1.5934],[0.9336,1.1952,-1.6401],[-2.4987,1.5088,1.9063],[2.7938,1.5537,3.093],[2.0292,1.5532,-2.6274],[2.8983,1.5533,3.0945],[2.7134,1.5546,3.0913]],"bacakSol":[[-1.6205,-0.9832,-1.5372],[-1.5062,-1.0788,-1.5296],[-1.4661,-0.8309,-1.5281],[-1.5082,-0.9471,-1.5313],[-1.5232,-1.1583,-1.5201],[-1.6238,-0.9433,-1.5401],[-1.5018,-1.2728,-1.4999],[-1.5345,-1.0708,-1.5308]],"dizSol":[[1.0161,0.0,0.0],[0.8689,0.0,-0.0],[1.3329,-0.0,-0.0],[1.1172,0.0,-0.0],[0.6859,-0.0,0.0],[1.0904,0.0,-0.0],[0.467,-0.0,-0.0],[0.8518,0.0,0.0]],"bilekSol":[[-0.0298,1.5506,-0.3989],[1.1749,0.7612,-1.544],[0.888,1.2586,-1.4769],[-1.872,1.4508,1.3768],[-0.3329,1.5505,0.059],[-0.0436,1.551,-0.4195],[-0.2268,1.55,0.0571],[-0.4131,1.5516,0.061]]}}}};
// ==== ZENGIN-KLIP-BITIS ====
function klipBagla(charKey, rig) {
  const v = ZENGIN_ANIM[charKey] && ZENGIN_KLIP[charKey];
  if (v && rig.dirsekSag && rig.dizSag) {
    rig.klip = v; rig.klipKalca0 = rig.kalca.position.clone();
    if (rig.glb) avciGlbZemin(rig);
  }
}
// GLB rig'inde klip kalça yüksekliği: klipler kod iskeletinin ölçülerine (kalça 32) göre IK ile yere kilitlidir; GLB'nin bacak/kalça ölçüsü
// farklı olabilir (örn. kalça 40). Dinlenme klibinin ilk karesinde ayak tabanı yere (y=0) oturacak biçimde kalça ofseti bir kez ayarlanır.
function avciGlbZemin(rig) {
  const kl = rig.klip.idle;
  if (!kl) return;
  const adlar = Object.keys(kl.eklem);
  for (const ad of adlar) { const j = rig[ad], v = kl.eklem[ad][0]; if (j && v) j.rotation.set(v[0], v[1], v[2], "XYZ"); }
  rig.bacakSag.position.y = rig.bacakSol.position.y = rig.bacakY0;
  const c0 = rig.klipKalca0, orijin = c0.clone(), ko = kl.kok ? kl.kok[0] : [0, 0, 0];
  rig.kalca.position.set(c0.x + ko[0], c0.y + ko[1], c0.z + ko[2]);
  rig.kok.updateMatrixWorld(true);
  const v = new THREE.Vector3();
  const y = Math.min(rig.tabanNokSag.getWorldPosition(v).y, rig.tabanNokSol.getWorldPosition(v).y);
  if (Number.isFinite(y) && Math.abs(y) < 30) rig.klipKalca0.y -= y;
  rig.zeminOfs = Number.isFinite(y) ? y : 0;
  for (const ad of adlar) if (rig[ad]) rig[ad].rotation.set(0, 0, 0);
  rig.kalca.position.copy(orijin); // modelin kendi dinlenme konumu; kare başına klipUygula zaten yeniden kurar
}
// Önizleme ve sınama için açma/kapama: iskelet ve o avcının pişmiş duruşları atılır.
function zenginAnimAyarla(charKey, acik) {
  ZENGIN_ANIM[charKey] = !!acik;
  for (const k of [...rigler.keys()]) {
    if (!k.startsWith(charKey + "|")) continue;
    const rig = rigler.get(k);
    if (aktifRig === rig) { sahne.remove(rig.kok); aktifRig = null; }
    rigSil(k);
  }
  for (const [ak, v] of [..._onbellek]) if (v.charKey === charKey) onbellekSil(ak, v, true);
  _adimOnb.clear();
}
// POZ1: poz uygulanmış iskeleti dinlenme durumuna döndürür (oyun/öbür önizlemelerle paylaşıldığı için sızıntı önlenir).
function pozSifirla(rig) {
  for (const ad of AVCI_EKLEM) {
    if (ad === "kok") continue;
    const j = rig[ad];
    if (j) j.rotation.set(0, 0, 0, "XYZ");
  }
  if (rig.pozKalca0) rig.kalca.position.copy(rig.pozKalca0);
  if (rig.silahGrup) rig.silahGrup.rotation.set(0, 0, 0); // POZ1: poz silah yönü (silahDunyaYonu tam kuaterniyon yazar) oyuna sızmasın; normal yol her karede kendi açısını kurar
  rig.bacakSag.position.y = rig.bacakY0 || 0; rig.bacakSol.position.y = rig.bacakY0 || 0; // POZ1: yürüyüşten kalan bacak kaldırması pozda görünmesin
  rig.kok.position.y = 0;
  rig.govde.scale.y = 1;
  rig.pozKirli = false;
}
// POZ1: klipli pozda klipSec'e verilecek "ozel"siz kopya (tek yeniden kullanılan nesne; kare başına ayırma yok).
const _klipO = (() => {
  const o = { charKey: "", costumeIdx: 0, kimlik: "onizleme-poz", onizleme: true, poz: false, nisan: false, shootRecoil: 0, ozel: undefined };
  return (kaynak) => { o.charKey = kaynak.charKey; o.costumeIdx = kaynak.costumeIdx; return o; };
})();
function klipSec(rig, o, simdi) {
  const { poz, rec } = pozAl(o);
  const klip = rig.klip[poz];
  if (!klip) return null;
  const kare = kareAl(poz, o, rec, simdi);
  // AKI2 (kullanıcı, 19 Ara 2026: "yürürken ani geçişli yürüyor, daha düzgün olmalı"): canlı çizimde iki klip karesi arası
  // kuaterniyonla karıştırılır (f: sonraki kareye kesir). Pişirme (kimlik "bake") tam kareleri kullanır.
  let f = 0, kareA = kare;
  if (o.kimlik !== "bake" && klip.n > 1) {
    const ikiPi = Math.PI * 2;
    let kf = -1;
    if (poz === "walk" || poz === "run") kf = ((((o.walkPhase || 0) * 12) % ikiPi + ikiPi) % ikiPi) / ikiPi * klip.n;
    else if (poz === "idle") kf = ((((simdi % 1600) + 1600) % 1600) / 1600) * klip.n;
    else if (poz.indexOf("ozel:") === 0 && !oturPozMu(poz)) kf = ((((simdi % 1000) + 1000) % 1000) / 1000) * klip.n;
    if (kf >= 0) { kareA = Math.floor(kf) % klip.n; f = kf - Math.floor(kf); }
  }
  // YAT1: yürürken atışta alt gövde (kalça, bacaklar) yürüyüş klibinden gelir; yalnız üst gövde atar
  let alt = null;
  if (poz === "shoot" && o.kimlik !== "bake" && (!!o.yuruyor || (o.walkPhase || 0) > 0)) {
    const ak = rig.klip[o.kosuyor ? "run" : "walk"] || rig.klip.walk;
    if (ak && ak.n > 1) {
      const ikiPi = Math.PI * 2;
      const kf = ((((o.walkPhase || 0) * 12) % ikiPi + ikiPi) % ikiPi) / ikiPi * ak.n;
      alt = { klip: ak, kare: Math.floor(kf) % ak.n, f: kf - Math.floor(kf) };
    }
  }
  return { klip, kare: Math.min(klip.n - 1, kareA), poz, f, alt };
}
const _qA = new THREE.Quaternion(), _qB = new THREE.Quaternion(), _eA = new THREE.Euler(), _eB = new THREE.Euler();
// Klibi eklemlere uygular; üstüne nişan (sağ kol ileri, dirsek düze yakın, geri tepme) ve gövde dönüşü sönümü biner.
const ALT_GOVDE = new Set(["kalca", "bacakSag", "dizSag", "bilekSag", "bacakSol", "dizSol", "bilekSol"]);
function klipUygula(rig, kl, nisanAgirlik, rec, salinim) {
  const w = Math.max(0, Math.min(1, nisanAgirlik));
  const i = kl.kare, e = kl.klip.eklem;
  const atis = kl.poz === "shoot"; // TPM2: geri tepmede kalça ve bacaklar atışın ilk karesinde kalır (ayaklar sabit), yalnız üst gövde oynar
  const f = atis ? 0 : (kl.f || 0), i2 = (i + 1) % kl.klip.n; // AKI2: kareler arası kesir
  const alt = atis ? kl.alt : null; // YAT1: yürürken atış
  for (const ad in e) {
    const altBu = alt && ALT_GOVDE.has(ad) && alt.klip.eklem[ad];
    const j = rig[ad], v = altBu ? alt.klip.eklem[ad][alt.kare] : e[ad][atis && ALT_GOVDE.has(ad) ? 0 : i];
    if (!j || !v) continue;
    const v2 = altBu ? (alt.f > 0.001 ? alt.klip.eklem[ad][(alt.kare + 1) % alt.klip.n] : null) : (f > 0.001 ? e[ad][i2] : null);
    const fx = altBu ? alt.f : f;
    if (v2) {
      _qA.setFromEuler(_eA.set(v[0], v[1], v[2], "XYZ"));
      _qB.setFromEuler(_eB.set(v2[0], v2[1], v2[2], "XYZ"));
      j.quaternion.copy(_qA.slerp(_qB, fx));
    } else j.rotation.set(v[0], v[1], v[2], "XYZ");
  }
  const kk = alt && alt.klip.kok ? alt : null; // YAT1: yürürken atışta kalça salınımı yürüyüşten
  const kKlip = kk ? kk.klip : kl.klip, kI = kk ? kk.kare : (atis ? 0 : i), kF = kk ? kk.f : f, kI2 = kk ? (kk.kare + 1) % kk.klip.n : i2;
  const ko0 = kKlip.kok ? kKlip.kok[kI] : null, ko2 = kF > 0.001 && kKlip.kok ? kKlip.kok[kI2] : null, c0 = rig.klipKalca0;
  const ko = ko0 && ko2 ? [ko0[0] + (ko2[0] - ko0[0]) * kF, ko0[1] + (ko2[1] - ko0[1]) * kF, ko0[2] + (ko2[2] - ko0[2]) * kF] : ko0;
  rig.kalca.position.set(c0.x + (ko ? ko[0] : 0), c0.y + (ko ? ko[1] : 0), c0.z + (ko ? ko[2] : 0));
  const ks = kl.klip.kokS ? kl.klip.kokS[i] : null;
  rig.kok.scale.set(ks ? ks[0] : 1, ks ? ks[1] : 1, ks ? ks[2] : 1);
  rig.govde.scale.y = 1;
  rig.bacakSag.position.y = rig.bacakY0 || 0; rig.bacakSol.position.y = rig.bacakY0 || 0; // GLB: kalçaya göre bacak eklemi y farkı modelden gelir
  if (w > 0) {
    const yaw = 1 - 0.8 * w; // nişanda gövde dönüşü sönümlenir: silah baktığı yönde kalır
    rig.kalca.rotation.y *= yaw; rig.govde.rotation.y *= yaw;
    const L = (a, b) => a + (b - a) * w;
    const os = rig.omuzSag.rotation, ds = rig.dirsekSag.rotation, es = rig.elSag.rotation;
    const fx = !rig.firlat ? -Math.PI / 2 - 0.35 * rec + salinim * 0.03 : rec > 0.02 ? -Math.PI / 2 + 0.55 * (1 - rec) : -2.3 + salinim * 0.04; // BMR1: kol geride hazır, atışta öne savrulur
    os.set(L(os.x, fx), os.y * (1 - w), os.z * (1 - w), "XYZ");
    ds.set(L(ds.x, -0.06 - 0.12 * rec), ds.y * (1 - w), ds.z * (1 - w), "XYZ");
    es.set(L(es.x, -0.15 * rec), es.y * (1 - w), es.z * (1 - w), "XYZ");
  }
  govdeTepmesi(rig, rec);
  // GLB rig'inde bacak uzunlukları kliplerin yazıldığı kod iskeletininkinden farklı olabilir: yerde duran duruşlarda (boşta, yürüyüş, ateş)
  // alçak ayak tabanı yere (y=0) oturtulur; koşu ve özel karelerde (havada kalma, zıplama) klibin kendi yüksekliği korunur.
  if (kl.poz !== "run" && kl.poz.indexOf("ozel:") !== 0) { // yedek kod iskeleti de aynı: klipler GLB ölçüsünden piştiği için bacak farkı burada giderilir
    rig.kok.updateMatrixWorld(true);
    const y = Math.min(_zeminKutu.setFromObject(rig.bilekSag, true).min.y, _zeminKutu.setFromObject(rig.bilekSol, true).min.y); // ayak ağlarının gerçek alt noktası (topuk/burun dahil)
    if (Number.isFinite(y) && Math.abs(y) < 8) rig.kalca.position.y -= y;
  }
}
const _zeminKutu = new THREE.Box3();
// TPM2 (5 Aralık 2026, kullanıcı: "ayaklar sabit, belden yukarısı eskrim yapar gibi ani geri, sonra daha yavaşça öne"): geri tepme
// bütün avcıyı kaydırmaz; kalça ve bacaklar yerinde kalır, gövde (bel) nişanın tersine geri yatar, baş biraz telafi eder. Yatma silahın
// gücüyle büyür (game.js tepmeGucu: baloncuk ~9°, bazuka ~18°). Zamanlama ciz()'dedir: atış anında kare 1 (tam yatma), sonra kare 0
// (yarı yatma) daha uzun kalır, en sonda nişan duruşuna döner.
function govdeTepmesi(rig, rec) {
  // Birikme olmasın: eklemi bu karede kimse yeniden kurmadıysa (kod iskeletinde baş, klipte olmayan eklem) önceki tepme payı geri alınır.
  // Yoksa her atış karesinde açı birikir; sınır kutusu, ölçek ve pişmiş atış duruşunun namlu ucu kayar (NML1 uzak oyuncu, 5 Aralık).
  const ekle = (j, ad, pay) => {
    if (!j) return;
    const t = rig._tep || (rig._tep = {});
    const o = t[ad];
    if (o && j.rotation.x === o.son) j.rotation.x -= o.pay;
    j.rotation.x += pay;
    t[ad] = { pay, son: j.rotation.x };
  };
  let yat = 0;
  if (rec > 0.01 && !rig.tepYakin && rig.govde) {
    const g = rig.tepGuc !== undefined ? rig.tepGuc : typeof tepmeGucu === "function" ? tepmeGucu(rig.tepGun || "") : 0.25; // ATL1: atlas aracı gücü sınıf değeriyle ezer
    yat = (0.12 + 0.2 * Math.min(1, g)) * rec;
  }
  ekle(rig.govde, "govde", -yat);
  ekle(rig.bas, "bas", yat * 0.35);
}
// TPM2/TPM3: tam yatma süresi ve yarı yatmadan nişana dönüş anı. Döngü silahın gücüyle uzar (game.js tepmeDonguMs: baloncuk ~200 ms,
// bazuka 420 ms); oyundaki atış aralığı bu döngüden kısa olamaz (tepmeAtisAyari), avcı her atıştan önce toparlanır.
function tepmeSureleri(gunKey) {
  const D = typeof tepmeDonguMs === "function" ? tepmeDonguMs(gunKey || "") : 290;
  return { ani: Math.max(40, Math.round(D * 0.22)), toplan: D };
}
// Klipli iskelette sabit ölçek ve zemin için dinlenme duruşunun (boşta kare 0) ölçüleri: yön ve nişan başına bir kez.
// yuk: ekran boyu (NDC, zoom 1), yer: en alçak ayak noktası ile kök noktasının ekran farkı. Uçan karelerde (koşu, sevinç)
// zemin bu farkla kökten türetilir; sprite en alçak noktaya yapışsaydı zıplama görünmezdi.
function klipRef(rig, charKey, costumeIdx, gunKey, dir, nisan, govde) {
  const a = dir * 2 + (nisan ? 1 : 0);
  const onb = govde ? "klipRefOnbG" : "klipRefOnb"; // ATL1: gövde katmanında ölçü silahsız (silahın boyu karenin ölçeğine girmez)
  rig[onb] = rig[onb] || [];
  let v = rig[onb][a];
  if (v) return v;
  const t0 = performance.now();
  const z0 = kamera.zoom;
  canlandir(rig, bakeDurum(dir), bakeSecenek(charKey, costumeIdx, gunKey || "", "idle", 0, nisan), 0, bakeSimdi("idle", 0));
  rig.kok.updateMatrixWorld(true);
  kamera.zoom = 1; kamera.updateProjectionMatrix(); kamera.updateMatrixWorld();
  const sn = ekranSinir(rig.kok, rig.silahGrup, !!govde);
  const kok = new THREE.Vector3(); rig.kok.getWorldPosition(kok); kok.project(kamera);
  kamera.zoom = z0; kamera.updateProjectionMatrix(); kamera.updateMatrixWorld();
  v = { yuk: Math.max(1e-3, sn.maxY - sn.minY), yer: sn.yerY - kok.y };
  rig[onb][a] = v;
  _tekSeferMs += performance.now() - t0; // UC3K: bir kerelik ölçüm pişirme süresi tahminine girmez
  return v;
}
// Ayağın taban noktası (dünya): klipli iskelette bilek altındaki düğüm (diz bükülünce de ayağı izler), öbürlerinde düz bacağın ucu.
function tabanDunya(rig, bacak, v) {
  const n = rig.glb ? (bacak === rig.bacakSag ? rig.tabanNokSag : bacak === rig.bacakSol ? rig.tabanNokSol : null) : null;
  if (n) return n.getWorldPosition(v);
  v.set(0, -(rig.bacakBoyu || 26), 0); return bacak.localToWorld(v);
}

// SUR1 (12 Aralık 2026): araç sürücüsünün oturuş pozları. Yalnız bacak zinciri (bacak, diz, bilek) bu açılara alınır; üst gövde, nişan, geri
// tepme ve silah tutuşu olağan yoldan gelir. Eksenler kod iskeletinin sözleşmesiyle: x eksi = uzuv öne, diz x artı = baldır aşağı (doğal
// bükülme), z = yana açılma (işareti kalçaların konumundan, oturUygula). Radyan.
const OTUR_POZ = {
  otur: { bacak: [-1.42, 0, 0.08], diz: [0.32, 0, 0], bilek: [-0.25, 0, 0] },   // bacaklar öne uzanık, dizler hafif kırık (halı, cip)
  oturAta: { bacak: [-1.25, 0, 0.3], diz: [1.42, 0, 0], bilek: [-0.15, 0, 0] }, // ata biner gibi: uyluk öne ve yana, diz ~90°, ayak aşağıda (motor)
};
function oturTanim(ad) { return typeof ad === "string" && Object.prototype.hasOwnProperty.call(OTUR_POZ, ad) ? OTUR_POZ[ad] : null; }
function oturPozMu(poz) { return typeof poz === "string" && poz.indexOf("ozel:") === 0 && !!oturTanim(poz.slice(5)); }
// Klipli iskelette (kinkin) üst gövde için olağan (yürümeyen) klip seçilir; bacaklar sonra oturuşa alınır
function oturKlipO(o) { return Object.assign({}, o, { ozel: undefined, yuruyor: false, kosuyor: false, walkPhase: 0 }); }
const _oturV = new THREE.Vector3();
// Uyluk parçalarının (bacak eklemindeki kendi ağları; diz ve altı hariç, kontur kabuğu hariç) en alçak dünya y'si
function oturUylukAlt(rig) {
  let alt = Infinity;
  const tara = (n) => {
    if (!n || n === rig.dizSag || n === rig.dizSol) return;
    if (n.isMesh && n.visible && n.userData.malAd !== "kontur") {
      const nok = glbYerNok(n.geometry);
      if (nok) for (let i = 0; i < nok.length; i += 3) {
        _oturV.set(nok[i], nok[i + 1], nok[i + 2]).applyMatrix4(n.matrixWorld);
        if (_oturV.y < alt) alt = _oturV.y;
      }
    }
    for (const c of n.children) tara(c);
  };
  tara(rig.bacakSag); tara(rig.bacakSol);
  return alt;
}
// Bacakları oturuşa alır ve kalçayı indirir: uyluğun alt noktası rig orijinine (y = 0, oturma yüzeyi) gelir. pozKirli: sonraki
// olağan çağrı pozSifirla ile iskeleti eski haline döndürür.
function oturUygula(rig, ad) {
  const P = oturTanim(ad);
  if (!P || !rig.bacakSag || !rig.bacakSol) return;
  if (!rig.pozKalca0) rig.pozKalca0 = rig.kalca.position.clone();
  const yan = Math.sign(rig.bacakSag.position.x - rig.bacakSol.position.x) || -1; // sağ kalçanın x yönü: yana açılma o yöne
  const kur = (j, a, i) => { if (j) j.rotation.set(a[0], a[1] * i, a[2] * i, "XYZ"); };
  kur(rig.bacakSag, P.bacak, yan); kur(rig.bacakSol, P.bacak, -yan);
  kur(rig.dizSag, P.diz, yan); kur(rig.dizSol, P.diz, -yan);
  kur(rig.bilekSag, P.bilek, yan); kur(rig.bilekSol, P.bilek, -yan);
  rig.bacakSag.position.y = rig.bacakY0 || 0; rig.bacakSol.position.y = rig.bacakY0 || 0;
  rig.kok.position.y = 0;
  rig.kok.updateMatrixWorld(true);
  const y = oturUylukAlt(rig);
  if (Number.isFinite(y) && Math.abs(y) < 80) rig.kalca.position.y -= y / (rig.kok.scale.y || 1);
  rig.pozKirli = true;
}
// SUR2 (kullanıcı: "sepetli motorda direksiyonu tutmuyor"): sürüşte kol pozları; eller gidonda (önde, göğüs-bel arası, omuzdan biraz geniş).
// Eksenler OTUR_POZ ile aynı (x eksi = uzuv öne, z = yana açılma, işareti kalçalardan). kol/el sıfırlanır: klipten gelen bükülme gidon pozunu bozmasın. Radyan.
const OTUR_KOL = {
  oturAta: { omuz: [-1.25, 0, 0.2], kol: [0, 0, 0], dirsek: [-0.25, 0, 0], el: [0, 0, 0] },
};
function oturKolUygula(rig, ad) {
  const K = typeof ad === "string" && Object.prototype.hasOwnProperty.call(OTUR_KOL, ad) ? OTUR_KOL[ad] : null;
  if (!K || !rig.bacakSag || !rig.bacakSol) return;
  const yan = Math.sign(rig.bacakSag.position.x - rig.bacakSol.position.x) || -1; // sağ kalçanın x yönü (OTUR_POZ gibi)
  for (const ek of ["omuz", "kol", "dirsek", "el"]) {
    const a = K[ek], s = rig[ek + "Sag"], l = rig[ek + "Sol"];
    if (!a) continue;
    if (s) s.rotation.set(a[0], a[1] * yan, a[2] * yan, "XYZ");
    if (l) l.rotation.set(a[0], -a[1] * yan, -a[2] * yan, "XYZ");
  }
  rig.pozKirli = true;
}

// AKI2: duruş geçişi (klip değişimi, poza giriş/çıkış) ani olmasın. Duruş türü değişince son çizilen eklem dönüşleri ve
// konumları anlık görüntü olarak saklanır; sonraki karelerde yeni duruş bu görüntüden yumuşak (smoothstep) bir eğriyle çıkar.
// Poza giriş/çıkış uzun (0,6 sn: kullanıcı "geçiş anlaşılmamalı"), klipler arası kısa (0,16 sn), ateşe geçiş anlık sayılır (0,06 sn).
const GECIS_PARCA = ["kok", "kalca", "govde", "bas", "omuzSag", "kolSag", "dirsekSag", "elSag", "omuzSol", "kolSol", "dirsekSol", "elSol",
  "bacakSag", "dizSag", "bilekSag", "bacakSol", "dizSol", "bilekSol", "silahGrup"];
function gecisSure(eski, yeni) {
  if (eski === "poz" || yeni === "poz") return 600;
  if (yeni === "shoot") return 60;
  return 160;
}
function gecisUygula(rig, d, tur, simdi) {
  let g = d.gecis;
  if (!g) g = d.gecis = { tur, bas: 0, sure: 0, snap: null, son: null, rig: null };
  if (g.rig !== rig) { g.rig = rig; g.snap = null; g.son = null; g.tur = tur; } // başka model: karıştırılacak bir şey yok
  if (g.tur !== tur) { if (g.son) { g.snap = g.son; g.son = null; g.bas = simdi; g.sure = gecisSure(g.tur, tur); } g.tur = tur; }
  let w = 0;
  if (g.snap) {
    const t = (simdi - g.bas) / g.sure;
    if (t >= 1 || t < 0) g.snap = null;
    else w = 1 - t * t * (3 - 2 * t);
  }
  if (!g.son) { g.son = {}; for (const ad of GECIS_PARCA) if (rig[ad]) g.son[ad] = { q: new THREE.Quaternion(), p: new THREE.Vector3(), s: new THREE.Vector3() }; }
  for (const ad of GECIS_PARCA) {
    const j = rig[ad], k = g.son[ad];
    if (!j || !k) continue;
    if (w > 0 && g.snap && g.snap[ad]) {
      const a = g.snap[ad];
      j.quaternion.slerp(a.q, w);
      j.position.lerp(a.p, w);
      j.scale.lerp(a.s, w);
    }
    k.q.copy(j.quaternion); k.p.copy(j.position); k.s.copy(j.scale);
  }
  if (w > 0) rig.pozKirli = true; // karıştırılan, olağan yolun her karede kurmadığı eklemler sonraki karede sıfırlansın
}

// ===== YUR2: diz kırmalı, gövdesi hareketli yürüyüş =====
// Kullanıcı (26 Aralık 2026): "Yürüyüşü diz kırmalı, vücut hareketlerini daha böyle gerçekçi, belirgin hale getirecek bir çalışma yapalım."
// Eskiden yalnız Kinkin'in dizi bükülüyordu; öbür avcılar düz bacak sallıyordu. Şimdi bütün avcılarda (ve botta) bacak iki kemikli
// ters kinematikle kurulur: ayağın yeri belirlenir, diz ve kalça açısı ondan çıkar. Ayağın ileri-geri yolu eskisiyle aynıdır
// (bacakDalga), adım boyu ve ayak kilidi (YUR1) değişmez. Faz: q = 0 sağ destek ortası, 2 sağ ayak arkada, 4 sağ ayak havada geçiyor, 6 önde.
const YURU_BICIM = {
  dik: 0.93,      // destek ortasında kalça yüksekliği (bacak boyuna oranı): diz hafif kırık
  kaldir: 0.36,   // havadaki ayağın en çok yükselmesi (bacak boyuna oranı)
  itis: 0.75,     // kalkışta topuk yükselir (rad)
  basis: 0.32,    // basmadan önce burun yukarı (rad)
  kalcaDon: 0.2, kalcaYat: 0.09, kalcaKay: 0.07, // kalça dönüşü, yana yatması (rad), destek ayağına kayması (bacak boyuna oranı)
  govdeOne: 0.12, govdeDon: 0.34, govdeYat: 0.06, govdeYay: 0.05, // öne eğim, kalçaya ters dönüş, yana yatma, her adımda esneme
  kolSol: 0.85, dirsek: 0.95, dirsekOynak: 0.35, kolSag: 0.3, // boş kol salınımı, dirsek kırığı, silahlı kolun salınımı
};
function yuruBacak(rig, bacak, diz, bilek, faz, genlik, kalcaH) {
  const B = YURU_BICIM, L = rig.yuruL;
  const u = ((faz / (2 * Math.PI)) % 1 + 1) % 1; // 0 destek ortası; 0,25 arkada; 0,5 havada; 0,75 önde
  const z = -L * Math.sin(genlik * bacakDalga(faz));
  let kal = 0, egim = 0;
  if (u > 0.15 && u < 0.85) { // yerden kesik: önce topuk hızla kalkar, sonra ayak öne uzanıp iner
    const t = (u - 0.15) / 0.7;
    kal = Math.pow(Math.sin(Math.PI * Math.pow(t, 0.8)), 1.3) * B.kaldir * L;
    egim = t < 0.55 ? B.itis * Math.sin(Math.PI * t / 0.55) : -B.basis * Math.sin(Math.PI * (t - 0.55) / 0.45);
  }
  const dy = diz.position.y, dz = diz.position.z, by = bilek.position.y, bz = bilek.position.z;
  const a = Math.hypot(dy, dz), b = Math.hypot(by, bz), fa = Math.atan2(-dz, -dy), fb = Math.atan2(-bz, -by);
  const h = Math.max(L * 0.25, kalcaH - kal), D = Math.min((a + b) * 0.998, Math.max(Math.abs(a - b) * 1.02 + 0.01, Math.hypot(h, z)));
  const yon = Math.atan2(-z, h); // + geriye
  const ca = Math.max(-1, Math.min(1, (a * a + D * D - b * b) / (2 * a * D))), ck = Math.max(-1, Math.min(1, (a * a + b * b - D * D) / (2 * a * b)));
  const uyluk = yon - Math.acos(ca), baldir = uyluk + Math.PI - Math.acos(ck); // diz öne kırılır
  bacak.rotation.set(uyluk - fa, 0, 0, "XYZ");
  diz.rotation.set(baldir - fb - (uyluk - fa), 0, 0, "XYZ");
  bilek.rotation.set(-(baldir - fb) + egim, 0, 0, "XYZ");
}
function yuruyusUygula(rig, fazA, nisan, rec) {
  const B = YURU_BICIM;
  if (!rig.yuruL) rig.yuruL = Math.hypot(rig.dizSag.position.y, rig.dizSag.position.z) + Math.hypot(rig.bilekSag.position.y, rig.bilekSag.position.z);
  const L = rig.yuruL, G = rig.adimGenlik || ADIM_GENLIK_AZ;
  const sn = Math.sin(fazA), cs = Math.cos(fazA), w = Math.max(0, Math.min(1, nisan)), serbest = 1 - w;
  // Kalça, destek ayağı uzaklaştıkça alçalır (ters sarkaç): her adımda belirgin iniş çıkış
  const zD = L * Math.sin(G * bacakDalga(fazA)), H = Math.min(B.dik * L, Math.sqrt(Math.max(0.1, 0.97 * 0.97 - (zD / L) * (zD / L))) * L);
  yuruBacak(rig, rig.bacakSag, rig.dizSag, rig.bilekSag, fazA, G, H);
  yuruBacak(rig, rig.bacakSol, rig.dizSol, rig.bilekSol, fazA + Math.PI, G, H);
  rig.bacakSag.position.y = rig.bacakSol.position.y = rig.bacakY0 || 0;
  const k0 = rig.pozKalca0;
  // sn > 0: sağ ayak arkada, sol önde; cs > 0: ağırlık sağda. Sağ taraf modelin +x yanındadır.
  if (k0) rig.kalca.position.set(k0.x + B.kalcaKay * L * cs, k0.y, k0.z);
  rig.kalca.rotation.set(0, B.kalcaDon * sn * (1 - 0.7 * w), B.kalcaYat * cs, "XYZ");
  rig.govde.rotation.set(B.govdeOne * (1 - 0.5 * w) - B.govdeYay * Math.cos(2 * fazA), -(B.govdeDon + B.kalcaDon) * sn * serbest - B.kalcaDon * 0.3 * sn * w, -(B.kalcaYat + B.govdeYat) * cs * (1 - 0.5 * w), "XYZ");
  rig.govde.scale.y = 1;
  if (rig.bas) rig.bas.rotation.set(-B.govdeOne * 0.6 * (1 - 0.5 * w) + B.govdeYay * 0.8 * Math.cos(2 * fazA + 0.6), B.govdeDon * 0.8 * sn * serbest, B.govdeYat * 0.8 * cs * (1 - 0.5 * w), "XYZ");
  // Sol kol sağ bacakla birlikte ileri gider (sn > 0: sağ bacak arkada, sol kol arkada)
  rig.omuzSol.rotation.set(B.kolSol * sn - 0.1, 0, 0.12, "XYZ");
  if (rig.dirsekSol) rig.dirsekSol.rotation.set(-B.dirsek + B.dirsekOynak * sn, 0, 0, "XYZ");
  if (serbest > 0.001) { // silahlı kol: nişan yokken öbür kolun tersine, daha az sallanır
    const o = rig.omuzSag.rotation, L1 = (a, b) => a + (b - a) * serbest;
    o.set(L1(o.x, -0.6 - B.kolSag * sn), o.y * w, o.z * w - 0.08 * serbest, "XYZ");
    if (rig.dirsekSag) { const e = rig.dirsekSag.rotation; e.set(L1(e.x, -0.55 + 0.2 * sn), e.y * w, e.z * w, "XYZ"); }
  }
  govdeTepmesi(rig, rec);
  rig.pozKirli = true; // yürümeyen kodlu duruşlar bütün eklemleri kurmaz: sonraki duruş sıfırdan başlar
}

// Yere değen en alt nokta: ayaklar ya da çökünce diz
function beklemeTaban(rig) {
  return Math.min(_zeminKutu.setFromObject(rig.bilekSag, true).min.y, _zeminKutu.setFromObject(rig.bilekSol, true).min.y,
    rig.dizSag.getWorldPosition(_bkP).y - 4, rig.dizSol.getWorldPosition(_bkP).y - 4);
}
// BKL1: pişmiş kareyle çizilen avcılar (telefon, çevrimiçi, bot, arkadaş) hareket süresince canlı çizilir. Yük sınırı: aynı anda tek avcı,
// saniyede en çok 16 çizim; kare hızı düşükse (hafif kip) ya da az hareket tercihinde hiç oynamaz.
let _bekSahip = null, _bekSahipMs = 0;
function bekleCanliMi(charKey, o, kimlik, d, simdi) {
  const hareketli = !!o.yuruyor || (o.walkPhase || 0) > 0 || (o.shootRecoil || 0) > 0.05 || !!o.nisan || (o.aimRaise || 0) > 0.4 || !!o.ozel;
  if (hareketli || !d.durBas) d.durBas = simdi;
  if (hareketli || _hafif || _atlasAcik || o.sadeceOnbellek || o._canli || kimlik === "bake") return null;
  const bk = beklemeSec(charKey, (simdi - d.durBas) / 1000, d.durBas);
  if (!bk || (typeof animAzHareket === "function" && animAzHareket())) return null;
  const bos = _bekSahip === null || _bekSahip === kimlik || simdi - _bekSahipMs > 400 || simdi < _bekSahipMs;
  if (!bos || (d.bekAd !== bk.ad && bk.t > 0.3)) return null; // sırası geçen avcı hareketin ortasından başlamaz
  _bekSahip = kimlik; _bekSahipMs = simdi;
  return bk;
}
// BKL1: bekleme hareketi, kurulmuş duruş pozunun üstüne: her eklem iki anahtar kare arasında yumuşak döner; karede yoksa pozdaki yerindedir.
const _bkE = new THREE.Euler(), _bkA = new THREE.Quaternion(), _bkB = new THREE.Quaternion(), _bkP = new THREE.Vector3();
function beklemeUygula(rig, bk) {
  const K = BEKLEME[bk.ad].kareler;
  let i = 0; while (i < K.length - 2 && bk.t >= K[i + 1][0]) i++;
  const a = K[i][1], b = K[i + 1][1];
  let w = Math.max(0, Math.min(1, (bk.t - K[i][0]) / (K[i + 1][0] - K[i][0]))); w = w * w * (3 - 2 * w);
  const uygula = (ad, ra, rb) => {
    const j = rig[ad]; if (!j || (!ra && !rb)) return;
    if (ra) _bkA.setFromEuler(_bkE.set(ra[0], ra[1], ra[2], "XYZ")); else _bkA.copy(j.quaternion);
    if (rb) _bkB.setFromEuler(_bkE.set(rb[0], rb[1], rb[2], "XYZ")); else _bkB.copy(j.quaternion);
    j.quaternion.copy(_bkA).slerp(_bkB, w);
  };
  for (const ad of new Set([...Object.keys(a), ...Object.keys(b)])) if (ad !== "cok") uygula(ad, a[ad], b[ad]);
  if (a.cok === undefined && b.cok === undefined) return;
  // Çömelme: ayak kalçanın altında düz basar, bacak boyu kısalır; diz ve kalça açısı iki kemikli bacaktan çıkar
  const L1 = Math.abs(rig.dizSag.position.y), L2 = Math.abs(rig.bilekSag.position.y);
  const c = (a.cok === undefined ? b.cok : a.cok) + ((b.cok === undefined ? a.cok : b.cok) - (a.cok === undefined ? b.cok : a.cok)) * w;
  const D = (L1 + L2) * (0.995 - 0.4 * c), kis = (x) => Math.acos(Math.max(-1, Math.min(1, x)));
  const kal = kis((L1 * L1 + D * D - L2 * L2) / (2 * L1 * D)), diz = Math.PI - kis((L1 * L1 + L2 * L2 - D * D) / (2 * L1 * L2));
  for (const [y, s] of [["Sag", 1], ["Sol", -1]]) for (const [ad, r] of [["bacak", [-kal, 0, 0.1 * s]], ["diz", [diz, 0, 0]], ["bilek", [kal - diz, 0, 0]]])
    uygula(ad + y, a.cok === undefined ? null : r, b.cok === undefined ? null : r);
}

// Animasyon: yürü/koş bacak salınımı, boş kol, nişan ve geri tepme; eklem açıları ~10/sn ile yumuşatılır.
const _bacakQ = new THREE.Quaternion(), _bacakEksen = new THREE.Vector3(0, 1, 0);
function canlandir(rig, d, o, dt, simdi) {
  // YUR1: bacaklar gidiş yönüne döndürülmüş olabilir (aşağıda); kalça eklemi önce kendi yerine alınır
  if (rig.bacakYonlu) { for (const [b, x, z] of rig.bacakYonlu) { b.position.x = x; b.position.z = z; } rig.bacakYonlu = null; }
  const fazA = (o.walkPhase || 0) * 12; // YAT1: atıştaki kısa yavaşlamayı oyun hareketin kendisine uygular (game.js); faz yoldan akar // radyan; bir devir = bir tam adım çifti (ADM1: faz yoldan akar)
  const faz = Math.sin(fazA);
  const kos = !!o.kosuyor;
  // SUR1: araçta oturan sürücü ("otur", "oturAta"); kartın POZ1 pozunda değil. Yürüme salınımı ve zıplama bacaklara uygulanmaz.
  const otur = !(((o.poz && o.onizleme) || o.oyunPoz) && POZ_TABLO[o.charKey]) && oturTanim(o.ozel) ? o.ozel : null;
  const yuru = !otur && (!!o.yuruyor || (o.walkPhase || 0) > 0);
  const onizleme = !!o.onizleme; // önizlemeler her zaman nişanda, yavaş bir salınımla
  // POZ1: Karakterler kartı pozu — nişan yok, geri tepme yok, tekme/sevinç yok.
  const poz = ((!!o.poz && onizleme) || !!o.oyunPoz) && !!POZ_TABLO[o.charKey]; // AKI2: oyunPoz = oyunda bir süre duran avcı kendi pozuna geçer
  const rec = poz ? 0 : Math.max(0, Math.min(1, o.shootRecoil || 0));
  const bacakGenlik = kos ? Math.max(0.87, rig.adimGenlik || 0.52) : (rig.adimGenlik || ADIM_GENLIK_AZ);
  const kolOran = Math.min(1.5, bacakGenlik / 0.52);
  const yakin = !poz && (rig.firlat || ((o.charKey === "veryi" || o.charKey === "kent") && !zirhAyir(o.gunKey).gun)); // BMR1: fırlatma da kolu geriden öne savurur // AZR2: zırh silah sayılmaz; // çekiç/hançer: ateşte yay çizerek iner; SLH4: envanter silahı takılıysa nişan alır
  const tekme = !poz && o.ozel === "tekme"; // Fanatik'in Tornado Tekme gücü
  const sevinc = !poz && o.ozel === "sevinc"; // bölüm sonu kutlaması
  d.nisan += ((poz ? 0 : (onizleme || o.nisan || (o.aimRaise || 0) > 0.4 || rec > 0.05 ? 1 : 0)) - d.nisan) * (dt > 0 ? 1 - Math.exp(-10 * dt) : 1);
  const atisAni = rec > 0.8 && o.kimlik !== "bake"; // NML3: atış karesinde silah tam kalkmış ve namlu mermiyle aynı yerdedir (nişan ve duruş geçişi beklenmez)
  if (atisAni) d.nisan = 1;
  const salinim = Math.sin(simdi / 1200);
  const hedef = {
    govdeX: kos ? 0.17 : 0, // TPM2: geri tepme yatması yumuşatılmadan aşağıda (govdeTepmesi) eklenir
    bacakSagX: yuru ? bacakGenlik * bacakDalga(fazA) : 0,
    bacakSolX: yuru ? -bacakGenlik * bacakDalga(fazA) : 0,
    omuzSolX: (kos ? -0.7 * faz : yuru ? -0.44 * kolOran * faz : 0) + Math.sin(simdi / 900) * 0.04,
    // Nişanda ileri ve yere paralel; hedefsiz yürürken yarı kalkık (silah önde-aşağıda, gövde arkasında kalmaz).
    omuzSagX: d.nisan > 0.5 ? -Math.PI / 2 - 0.35 * rec + salinim * 0.03
      : (yuru ? -0.85 - 0.12 * faz : -0.45 + salinim * 0.05),
    elSagX: d.nisan > 0.5 ? -0.15 * rec : 0,
  };
  if (yakin && d.nisan > 0.5 && !(rec > 0.02)) { // NML2: nişanda vuruşa hazır: silah yukarıda-geride, atışta öne savrulur
    hedef.omuzSagX = -2.3 + salinim * 0.04;
    hedef.elSagX = 0.35;
  }
  if (yakin && rec > 0.02) {
    // NML2 (5 Aralık 2026, kullanıcı: "atış tam elindeki silahının ucundan başlasın, çıkışı nereden olduğu anlaşılmıyor"): yakın vuruş
    // öne doğrudur. Atış anında (rec 1) kol ve bıçak/çekiç hedefe uzanır, mermi görünen uçtan çıkar; sonra kol biraz aşağı inip
    // toparlanır. Eskiden kol başın üstüne kalkıyordu: uç yukarıyı/aşağıyı gösterdiği için mermi baş üstünden ya da ayak dibinden doğuyordu.
    hedef.omuzSagX = -Math.PI / 2 + 0.55 * (1 - rec);
    hedef.elSagX = 0;
  }
  if (sevinc) { // iki kol havada, küçük zıplama
    hedef.omuzSagX = -2.85;
    hedef.omuzSolX = -2.85;
    hedef.elSagX = 0;
  }
  const k = dt > 0 ? 1 - Math.exp(-10 * dt) : 1;
  for (const ad of ["govdeX", "bacakSagX", "bacakSolX", "omuzSolX", "omuzSagX", "elSagX"]) d[ad] += (hedef[ad] - d[ad]) * k;
  if (atisAni) { d.omuzSagX = hedef.omuzSagX; d.elSagX = hedef.elSagX; } // NML3
  const nefes = Math.sin(simdi / 1000 * (2 * Math.PI / 1.6)) * 0.02;
  let zipla = yuru ? Math.abs(faz) * (kos ? 2.2 : 1.6) : 0;
  if (sevinc) zipla = Math.abs(Math.sin(simdi / 140)) * 5;
  // POZ1: poz OLMAYAN bir çağrıda, iskelet daha önce poz için kirletildiyse önce sıfırla (oyun/öbür önizlemeler birebir aynı kalsın).
  if (!poz && rig.pozKirli) pozSifirla(rig);
  // Zengin klip (yalnız rig.klip olan avcı): bu duruş ve kare için klip örneklenir; yoksa eski kod yolu aynen işler.
  const kl = rig.klip ? klipSec(rig, otur ? oturKlipO(o) : o, simdi) : null;
  rig.kok.position.y = kl ? 0 : zipla;
  rig.kok.rotation.set(0, d.aci + (tekme ? simdi * 0.02 : 0), 0); // NML3: üç eksen birden (duruş geçişinin slerp'i açıyı (π, y, π) yazabiliyor, yalnız y atanınca avcı ters bakıyordu); tornado: kendi çevresinde hızla döner
  if (poz) {
    // POZ1: karakterin kendi duruş pozu. Klipsiz iskelette rig sıfırlanır, tablo eklemleri atanır;
    // klipli iskelette (kinkin) önce idle klip uygulanır, sonra "ek" eklemleri doğrudan atanır.
    const pt = POZ_TABLO[o.charKey];
    if (!rig.pozKalca0) rig.pozKalca0 = rig.kalca.position.clone(); // POZ1: dinlenme kalça konumu (ilk pozdan önce; klipsiz iskelette kalça başka yerde oynamaz)
    if (pt.klip) {
      const klp = klipSec(rig, _klipO(o), simdi);
      if (klp) klipUygula(rig, klp, 0, 0, salinim);
      if (pt.ek) for (const ad in pt.ek) { const j = rig[ad]; if (j) j.rotation.set(pt.ek[ad][0], pt.ek[ad][1], pt.ek[ad][2], "XYZ"); }
    } else {
      pozSifirla(rig);
      if (pt.eklem) for (const ad in pt.eklem) { const j = rig[ad]; if (j) j.rotation.set(pt.eklem[ad][0], pt.eklem[ad][1], pt.eklem[ad][2], "XYZ"); }
      rig.govde.scale.y = 1;
    }
    // POZ1: canlılık katkıları (ortak boşta kanalları + jest) dizi olarak döner; her öğe kendi eklemine eklenir.
    const cn = pozCanlilik(o.charKey, simdi, !!o.azHareket || (typeof animAzHareket === "function" && !!animAzHareket())); // POZ1: az hareket tercihinde durağan
    if (cn) for (const c of cn) if (rig[c.eklem]) rig[c.eklem].rotation[c.eksen] += c.deger;
    rig.kok.rotation.y = d.aci + (pt.don || 0);
    rig.kok.position.y = 0;
    if (o.bekle && rig.dizSag && rig.bilekSag) beklemeUygula(rig, o.bekle); // BKL1
    // Yere oturtma: iki bilek kutusunun en alt noktası y=0'a gelsin.
    rig.kok.updateMatrixWorld(true);
    const y = o.bekle && rig.dizSag ? beklemeTaban(rig) : Math.min(_zeminKutu.setFromObject(rig.bilekSag, true).min.y, _zeminKutu.setFromObject(rig.bilekSol, true).min.y);
    if (Number.isFinite(y) && Math.abs(y) < 30) rig.kalca.position.y -= y;
    rig.pozKirli = true;
  } else if (kl) {
    klipUygula(rig, kl, d.nisan, rec, salinim);
    rig.bacakSag.rotation.z += tekme ? 1.15 : 0;
  } else {
  rig.govde.rotation.x = d.govdeX;
  rig.govde.scale.y = 1 + nefes;
  rig.bacakSag.rotation.x = d.bacakSagX; rig.bacakSag.rotation.y = 0;
  rig.bacakSol.rotation.x = d.bacakSolX; rig.bacakSol.rotation.y = 0;
  rig.bacakSag.rotation.z = tekme ? 1.15 : 0; // tekme: bir bacak yana açık
  rig.bacakSol.rotation.z = 0;
  // ADM1: öne sallanan (havadaki) bacak biraz kalkar; destek bacağı yerde kalır, ayak yere sürtünüp kaymaz
  const kaldir = yuru && !tekme ? (rig.bacakBoyu || 26) * 0.16 : 0;
  rig.bacakSag.position.y = (rig.bacakY0 || 0) + kaldir * Math.max(0, -Math.cos(fazA));
  rig.bacakSol.position.y = (rig.bacakY0 || 0) + kaldir * Math.max(0, Math.cos(fazA));
  rig.omuzSag.rotation.x = d.omuzSagX;
  rig.omuzSol.rotation.x = d.omuzSolX;
  rig.elSag.rotation.x = d.elSagX;
  govdeTepmesi(rig, rec);
  }
  const yuru2 = yuru && !tekme && !sevinc && !poz && !o.ozel && !!rig.dizSag && !!rig.bilekSag;
  if (yuru2) { rig.kok.position.y = 0; yuruyusUygula(rig, fazA, d.nisan, rec); }
  if (o.bekle && !poz && !yuru && !otur && rig.dizSag && rig.bilekSag) { // BKL1: pişmiş yolda hareket duran avcının üstüne kurulur
    beklemeUygula(rig, o.bekle);
    rig.kok.updateMatrixWorld(true);
    const y = beklemeTaban(rig);
    if (Number.isFinite(y) && Math.abs(y) < 30) rig.kalca.position.y -= y;
    rig.pozKirli = true;
  }
  if (otur) oturUygula(rig, otur); // SUR1: üst gövde olağan yoldan kuruldu; bacaklar oturuşa, kalça oturma yüzeyine
  if (otur) oturKolUygula(rig, otur); // SUR2: motorda (oturAta) eller gidonda; nişan/geri tepme yolundan sonra
  // Çekici olan karakterde silah dinlenirken omuzda, nişanda önde: tutuş açısı yumuşak geçer.
  // Dünya açısı istenen silahlarda (Güllu'nun yayı, Kornet'in asası) kol dönüşü telafi edilir.
  // POZ1: pozda silah modelin yazılmış tutuşunda kalır (ön kolun devamı); tablo "silah" [x, y, z] verirse
  // silah yumrukta o yerel dönüşle tutulur (gul: yay kendi sap ekseni çevresinde döner, kiriş dışa bakar).
  const ptSilah = poz ? POZ_TABLO[o.charKey].silah : null;
  if (poz && rig.silahGrup) { // POZ1: pozSifirla eski haline döndürür
    if (Array.isArray(ptSilah)) rig.silahGrup.rotation.set(ptSilah[0], ptSilah[1], ptSilah[2]);
    else rig.silahGrup.rotation.set(0, 0, 0);
  }
  else if (rig.silahGrup && rig.silahDunya) {
    const sd = rig.silahDunya;
    const okcu = rig.silahOk && rig.dirsekSag && rig.dirsekSol && rig.elSol && !otur && !tekme && !sevinc;
    if (okcu) okcuUygula(rig, d, o, rec, simdi);
    else silahDunyaYonu(rig, sd.dinlen + (sd.nisan - sd.dinlen) * d.nisan, (sd.yan || 0) * (1 - d.nisan));
  }
  else if (rig.silahGrup && rig.silahAci) {
    rig.silahGrup.rotation.x = rig.silahAci.dinlen + (rig.silahAci.nisan - rig.silahAci.dinlen) * d.nisan;
  }
  if (rig.silahGrup && rig.omzP0) rig.silahGrup.position.copy(rig.omzP0); // OMZ1: omuz duruşu uygulanmayan karede silah eski yerinde
  if (!poz && otur !== "oturAta" && !o.ozel && rig.silahGrup && rig.dirsekSag && rig.elSol && OMZ.silah[zirhAyir(o.gunKey).gun]) omuzDurusu(rig, d, rec, o.charKey); // OMZ1
  if (!poz && otur !== "oturAta" && !o.ozel && rig.silahGrup && rig.dirsekSag && rig.elSol && !IKE.tekEl[o.charKey] && IKE.silah[zirhAyir(o.gunKey).gun]) ikiElDurusu(rig, d, rec, o.charKey, IKE.silah[zirhAyir(o.gunKey).gun]); // IKE1
  if (!poz && !otur && !o.ozel && !(rig.silahDunya && rig.silahOk) && rig.dirsekSag && rig.elSol && !zirhAyir(o.gunKey).gun) atisDurusu(rig, d, o, rec, simdi); // ATS1
  if (rig.firlat && rig.silahGrup) { // BMR1: fırlatılınca el boşalır (ağın kendisi gizlenir; katmanlı çizim grubun görünürlüğünü değiştirir)
    const bos = rec > 0.3;
    rig.silahGrup.traverse((n) => { if (n.userData.kat !== undefined) n.visible = !bos; });
  }
  if (rig.silahGrup) rig.silahGrup.visible = otur !== "oturAta"; // SUR2: sürüşte (motor) silah gizli; başka her durumda görünür
  if (rig.silahOk && !rig.okcuCizdi) okcuKiris(rig, 0, 0, false); // poz, oturuş, sevinç: kiriş düz, ok yok
  rig.okcuCizdi = false;
  hrkIskelet(rig, d, o, dt, yuru, rec, poz || !!otur || !!o.ozel); // HRK1
  if (atisAni && d.gecis) d.gecis = null;
  if (o.kimlik !== "bake" && dt > 0) {
    gecisUygula(rig, d, poz ? "poz" : yuru2 ? "walk" : kl ? kl.poz : "kod", simdi);
    if (d.gecis.snap && !poz && otur !== "oturAta" && !o.ozel && rig.silahGrup && rig.dirsekSag && rig.elSol && ikiElliMi(o.charKey, o.gunKey)) onElBagla(rig, zirhAyir(o.gunKey).gun); // IKE1
  }
  if (yuru && !tekme && o.bacakYon) { // YUR1: nişan başka yöndeyken bacaklar gidiş yönüne adımlar, üst gövde nişanda kalır
    const cs = Math.cos(o.bacakYon), sn = Math.sin(o.bacakYon);
    _bacakQ.setFromAxisAngle(_bacakEksen, o.bacakYon);
    rig.bacakYonlu = [rig.bacakSag, rig.bacakSol].map((b) => [b, b.position.x, b.position.z]);
    for (const [b, x, z] of rig.bacakYonlu) { b.position.x = x * cs + z * sn; b.position.z = z * cs - x * sn; b.quaternion.premultiply(_bacakQ); }
  }
  // Ara sıra göz kırpma (göz kutuları dikeyde kısalır)
  const dongu = (simdi / 1000 + (o.kimlik || "").length * 0.37) % 3.4;
  const kirp = dongu < 0.1 ? 0.12 : 1;
  for (const goz of rig.gozler) goz.scale.y = kirp;
}

// ===== HRK1 (29 Aralık 2026, Mahmut: "hareketler daha akıcı, daha detaylı olsun"): canlı çizilen iskelette gecikmeli izleme =====
// Dönüşte gövde geriden gelir, baş hedefe önce döner; kalkışta gövde öne, duruşta geriye yaylanıp oturur; atışta baş geriye savrulup
// toparlanır. Nişandayken gövdeye dokunulmaz (silah ve namlu ucu kıpırdamaz), yalnız baş oynar. Pişirmede (dt = 0) hiç çalışmaz:
// pişmiş kareler değişmez. Eklenen dönüş bir sonraki karede geri alınır (eklemi başka kimse yeniden kurmadıysa birikmesin).
const HRK3 = { yay: 190, sonum: 15, don: 0.04, donSinir: 0.3, kalkis: 2.0, durus: 2.6, bas: 1.7 };
const _hrkQ = new THREE.Quaternion(), _hrkE = new THREE.Euler(), _hrkT = new THREE.Quaternion();
function hrkEkle(rig, ad, x, y) {
  const j = rig[ad];
  if (!j) return;
  const kay = rig._hrk || (rig._hrk = {});
  let k = kay[ad];
  if (k && k.dolu && j.quaternion.equals(k.son)) j.quaternion.multiply(_hrkT.copy(k.q).invert());
  if (Math.abs(x) < 1e-4 && Math.abs(y) < 1e-4) { if (k) k.dolu = false; return; }
  if (!k) k = kay[ad] = { q: new THREE.Quaternion(), son: new THREE.Quaternion(), dolu: false };
  k.q.setFromEuler(_hrkE.set(x, y, 0, "YXZ"));
  j.quaternion.multiply(k.q);
  k.son.copy(j.quaternion); k.dolu = true;
}
function hrkIskelet(rig, d, o, dt, yuru, rec, kapali) {
  const acik = !kapali && dt > 0 && o.kimlik !== "bake" && typeof hrkAcikMi === "function" && hrkAcikMi(o.charKey);
  let h = d.hrk3;
  if (!acik) {
    if (h) { h.don = h.donV = h.egim = h.egimV = h.bas = h.basV = 0; h.aci = null; }
    if (rig._hrk) { hrkEkle(rig, "govde", 0, 0); hrkEkle(rig, "bas", 0, 0); }
    return;
  }
  if (!h) h = d.hrk3 = { aci: null, yuru, rec, don: 0, donV: 0, egim: 0, egimV: 0, bas: 0, basV: 0 };
  const adim = Math.min(0.05, dt);
  const w = h.aci === null ? 0 : Math.max(-8, Math.min(8, aciFarki(d.aci - h.aci) / dt)); // dönüş hızı (rad/sn)
  h.aci = d.aci;
  if (yuru !== h.yuru) { h.egimV += yuru ? HRK3.kalkis : -HRK3.durus; h.yuru = yuru; }
  if (rec > h.rec + 0.3) h.basV -= HRK3.bas;
  h.rec = rec;
  const hedef = Math.max(-HRK3.donSinir, Math.min(HRK3.donSinir, -w * HRK3.don));
  h.donV += (-HRK3.yay * (h.don - hedef) - HRK3.sonum * h.donV) * adim; h.don += h.donV * adim;
  h.egimV += (-HRK3.yay * h.egim - HRK3.sonum * h.egimV) * adim; h.egim += h.egimV * adim;
  h.basV += (-HRK3.yay * h.bas - HRK3.sonum * h.basV) * adim; h.bas += h.basV * adim;
  const serbest = 1 - Math.max(0, Math.min(1, d.nisan)); // nişanda gövde sabit: namlu ucu oynamaz
  const sinir = (v, m) => Math.max(-m, Math.min(m, v));
  hrkEkle(rig, "govde", sinir(h.egim, 0.22) * serbest, sinir(h.don, 0.3) * 0.6 * serbest);
  hrkEkle(rig, "bas", sinir(h.bas - h.egim * 0.5 * serbest, 0.3), -sinir(h.don, 0.3) * (0.35 + 0.25 * serbest));
}

// GUL2: silahın yönü karakter gövdesine göre kurulur (kol eklemlerinin hangi eksende döndüğünden bağımsız; Meshy klipleri
// kolları her eksende döndürür). Karakter çerçevesinde ileri +Z, yukarı +Y; aci = namlunun yatayla açısı (+ yukarı).
// Silah yerelinde namlu -Y, yukarı +Z: namlu (0, sin, cos), yukarı (0, cos, -sin) olur, silahın yanı +X kalır; yan = namlunun
// dikey eksen çevresinde karakterin sağına (-X) dönüşü.
const _sdQ = new THREE.Quaternion(), _sdQ2 = new THREE.Quaternion(), _sdQ3 = new THREE.Quaternion(), _sdM = new THREE.Matrix4(), _sdDik = new THREE.Vector3(0, 1, 0);
const _sdX = new THREE.Vector3(1, 0, 0), _sdY = new THREE.Vector3(), _sdZ = new THREE.Vector3();
function silahDunyaYonu(rig, aci, yan = 0, egim = 0) {
  const g = rig.silahGrup, ust = g.parent;
  if (!ust) return;
  const sn = Math.sin(aci), cs = Math.cos(aci);
  _sdY.set(0, -sn, -cs); _sdZ.set(0, cs, -sn);
  _sdQ.setFromRotationMatrix(_sdM.makeBasis(_sdX, _sdY, _sdZ)); // karakter çerçevesinde istenen
  if (egim) _sdQ.multiply(_sdQ3.setFromAxisAngle(_sdDik, egim)); // namlu ekseni çevresinde yatma
  if (yan) _sdQ.premultiply(_sdQ3.setFromAxisAngle(_sdDik, -yan));
  rig.kok.updateMatrixWorld(true);
  rig.kok.getWorldQuaternion(_sdQ2).invert();
  ust.getWorldQuaternion(g.quaternion);
  g.quaternion.premultiply(_sdQ2).invert().multiply(_sdQ); // ust^-1 (kok çerçevesinde) × istenen
}

// ===== OKC1 (29 Aralık 2026, Mahmut: "ok tutuşu hiç anlaşılmıyor … kenarında emanet duruyor gibi. Oku tutup gerip atma hareketi olsun") =====
// Okçu duruşu: gövde yana döner, bir kol yayı hedefe uzatır, öteki el kirişi tutar. Döngü: ok kirişe yerleşir, gerilir, bırakılır;
// bırakınca kiriş düzelir, el geriye savrulur. Eller iki kemikli çözümle (kolCoz) tam yerine oturur, hangi klip olursa olsun.
const OKC = { don: 0.8, ger: 9, uza: 0.97, elY: -10 }; // gövde dönüşü (rad), kirişin çekilme payı, yay kolunun açıklığı, avuç (el yereli)
const _okA = new THREE.Vector3(), _okB = new THREE.Vector3(), _okP = new THREE.Vector3(), _okU = new THREE.Vector3(), _okK = new THREE.Vector3(),
  _okT = new THREE.Vector3(), _okV = new THREE.Vector3(), _okW = new THREE.Vector3(), _okQ = new THREE.Quaternion(), _okQ2 = new THREE.Quaternion(), _okQ3 = new THREE.Quaternion(),
  _okO0 = new THREE.Quaternion(), _okD0 = new THREE.Quaternion(), _okO1 = new THREE.Quaternion(), _okD1 = new THREE.Quaternion(), _okBir = new THREE.Quaternion();
const yumusakGec = (a, b, x) => { const u = Math.max(0, Math.min(1, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
// Eklemi dünya yönü a'dan b'ye (birim vektörler) çevirir
function eklemCevir(j, a, b) {
  _okQ.setFromUnitVectors(a, b);
  j.getWorldQuaternion(_okQ2); _okQ2.premultiply(_okQ);
  j.parent.getWorldQuaternion(_okQ3).invert();
  j.quaternion.copy(_okQ3.multiply(_okQ2));
  j.updateWorldMatrix(false, true);
}
// Omuz + dirsek: avuç hedefe gider, dirsek kutup yönüne kırılır (dünya koordinatları). w: karışım ağırlığı
function kolCoz(omuz, kol, dirsek, el, hedef, kutup, w) {
  _okO0.copy(omuz.quaternion); _okD0.copy(dirsek.quaternion);
  omuz.quaternion.identity(); dirsek.quaternion.identity();
  if (kol) kol.quaternion.slerp(_okBir, w);
  el.quaternion.slerp(_okBir, w);
  omuz.updateWorldMatrix(true, true);
  omuz.getWorldPosition(_okA); dirsek.getWorldPosition(_okB); _okP.set(0, OKC.elY, 0).applyMatrix4(el.matrixWorld);
  const la = _okA.distanceTo(_okB), lb = _okB.distanceTo(_okP);
  _okU.subVectors(hedef, _okA);
  const D = Math.max(Math.abs(la - lb) + 0.05, Math.min((la + lb) * 0.998, _okU.length()));
  _okU.normalize();
  _okK.copy(kutup).addScaledVector(_okU, -kutup.dot(_okU)).normalize();
  const ca = Math.max(-1, Math.min(1, (la * la + D * D - lb * lb) / (2 * la * D))), sa = Math.sqrt(1 - ca * ca);
  _okT.copy(_okU).multiplyScalar(la * ca).addScaledVector(_okK, la * sa); // omuz → yeni dirsek
  eklemCevir(omuz, _okV.subVectors(_okB, _okA).normalize(), _okW.copy(_okT).normalize());
  dirsek.getWorldPosition(_okB); _okP.set(0, OKC.elY, 0).applyMatrix4(el.matrixWorld);
  _okW.copy(_okA).addScaledVector(_okU, D).sub(_okB).normalize();
  eklemCevir(dirsek, _okV.subVectors(_okP, _okB).normalize(), _okW);
  if (w < 1) {
    _okO1.copy(omuz.quaternion); _okD1.copy(dirsek.quaternion);
    omuz.quaternion.copy(_okO0).slerp(_okO1, w); dirsek.quaternion.copy(_okD0).slerp(_okD1, w);
    omuz.updateWorldMatrix(false, true);
  }
}
// Kiriş iki parça ip olur (yay uçlarından tutulan noktaya); ok kirişin üstünde durur. ger, el: birim (0 düz kiriş); okVar: ok görünür
const _kirisGeo = new THREE.CylinderGeometry(1, 1, 1, 5);
function okcuKiris(rig, ger, elGer, okVar) {
  const g = rig.silahGrup, ok = rig.silahOk;
  let k = g.userData.kiris;
  if (!k) {
    const eski = g.getObjectByName("kiris");
    if (!eski || !eski.isMesh) { ok.visible = okVar; return; }
    g.updateWorldMatrix(true, true);
    if (!eski.geometry.boundingBox) eski.geometry.computeBoundingBox();
    const kutu = eski.geometry.boundingBox.clone().applyMatrix4(eski.matrixWorld.clone().premultiply(g.matrixWorld.clone().invert()));
    k = g.userData.kiris = { y: (kutu.min.y + kutu.max.y) / 2, u: [kutu.max.z, kutu.min.z], ip: [], okX: ok.position.x };
    for (let i = 0; i < 2; i++) { const m = new THREE.Mesh(_kirisGeo, eski.material); m.name = "kirisIp"; g.add(m); k.ip.push(m); }
    eski.visible = false;
  }
  const yn = k.y + ger;
  for (let i = 0; i < 2; i++) { // uç (0, y, z) → tutulan nokta (0, yn, 0)
    const m = k.ip[i], z = k.u[i], boy = Math.hypot(ger, z);
    m.position.set(0, (k.y + yn) / 2, z / 2);
    m.scale.set(0.42, boy, 0.42);
    m.rotation.set(Math.atan2(z, -ger), 0, 0);
  }
  ok.visible = okVar;
  ok.position.x = k.okX - (k.y - 6 + elGer); // okun arkası (gltf -x yönü) kirişe oturur; dinlenen modelde arka uç 6 birim geride
}
// Germe döngüsü (yay, sapan): el = elin kirişten geriye payı (0..1), ger = kirişin gerginliği, okVar = ok/taş görünür
function atisFazi(d, o, simdi) { // atıştan beri geçen payı (0..1); döngü bitince ya da pişirmede -1
  if (o.kimlik === "bake" || !d.tepT0) return -1;
  const u = (simdi - d.tepT0) / Math.max(260, Math.min(560, (d.atisAra || 560) * 0.92));
  return u < 1 ? Math.max(0, u) : -1;
}
function germeDongu(d, o, rec, simdi, w) {
  const u = atisFazi(d, o, simdi);
  if (u >= 0) {
    if (u < 0.2) return { el: 1 + 0.4 * yumusakGec(0, 0.14, u), ger: -0.1 * Math.sin(u * 90) * (1 - u / 0.2), okVar: false }; // bırakış: kiriş titrer, el geriye savrulur
    if (u < 0.5) return { el: 1.4 * (1 - yumusakGec(0.2, 0.5, u)), ger: 0, okVar: u > 0.32 };                              // yeni ok kirişe gelir
    const c = yumusakGec(0.5, 1, u); return { el: c, ger: c, okVar: true };                                                // çekiş
  }
  if (rec > 0.7) return { el: 1.3, ger: 0, okVar: false };
  if (rec > 0.05) return { el: 0.3, ger: 0.3, okVar: true };
  return { el: 1, ger: 1, okVar: w > 0.5 };
}
function okcuUygula(rig, d, o, rec, simdi) {
  rig.okcuCizdi = true;
  const sd = rig.silahDunya, w = Math.max(0, Math.min(1, d.nisan));
  const aci = sd.dinlen + (sd.nisan - sd.dinlen) * w, yan = (sd.yan || 0) * (1 - w), egim = (sd.egim || 0) * w * Math.tanh(3 * Math.sin((d.aci || 0) + 0.5)); // yatma yönü bakışa göre: yayın kavisi hep kameraya görünsün
  if (w < 0.02) { silahDunyaYonu(rig, aci, yan, egim); okcuKiris(rig, 0, 0, false); return; }
  const { el, ger, okVar } = germeDongu(d, o, rec, simdi, w);
  // Gövde yana döner (yay omzu önde), baş hedefe bakmayı sürdürür
  rig.govde.quaternion.premultiply(_okQ.setFromAxisAngle(_sdDik, -OKC.don * w));
  if (rig.bas) rig.bas.quaternion.premultiply(_okQ.setFromAxisAngle(_sdDik, OKC.don * w));
  rig.kok.updateMatrixWorld(true);
  rig.kok.getWorldQuaternion(_okQ);
  const yon = _yonV.set(0, Math.sin(aci), Math.cos(aci)).applyQuaternion(_okQ);
  // 1) yay kolu ileri uzanır
  rig.omuzSag.getWorldPosition(_okH).addScaledVector(yon, 100);
  kolCoz(rig.omuzSag, rig.kolSag, rig.dirsekSag, rig.elSag, _okH, _okKut.set(0.7, -0.7, 0).applyQuaternion(_okQ0(rig)), w * OKC.uza);
  silahDunyaYonu(rig, aci, yan, egim);
  // 2) öteki el kirişte
  rig.silahGrup.updateWorldMatrix(true, true);
  okcuKiris(rig, ger * OKC.ger * w, el * OKC.ger * w, okVar);
  const k = rig.silahGrup.userData.kiris;
  _okH.set(0, (k ? k.y : 11.8) + el * OKC.ger * w, 0).applyMatrix4(rig.silahGrup.matrixWorld);
  kolCoz(rig.omuzSol, rig.kolSol, rig.dirsekSol, rig.elSol, _okH, _okKut.set(-1, -0.1, -0.25).applyQuaternion(_okQ0(rig)), w);
  rig.pozKirli = true; // sonraki duruş sıfırdan kurulsun
}
// ===== ATS1 (29 Aralık 2026, Mahmut: "bütün avcıların oyun içindeki atış, kendi silahıyla atış pozisyonlarını, atış hareketlerini bir
// bak, tutarsızlıklar var, onları düzelt") ===== Her avcı kendi silahını türüne göre kullanır (mağaza silahları: OMZ1, IKE1):
//   cift   iki elle tutulan uzun silah: arka el kabzada, ön el gövdenin altında; tepmede silah geri gelir ve kalkar
//   sapan  çatal dik, öteki el lastiği çeker, bırakır
//   savur  asa, çekiç, nunchaku, hançer: kur (a = kurulu) → atışta öne savrulur (b) → geri kurulur
//   tek    tabanca: silah kolu olduğu gibi, gövde yan, boş el belde
// a, b: [omuz x, dirsek x, bilek x] radyan; yan: gövdenin kurulu / savrulmuş dönüşü. Atış anında (b) namlu öndedir: mermi uçtan çıkar.
const ATS = {
  kinkin: { tur: "cift", on: 14, alt: -2, uz: 15, ini: 7 },
  mark: { tur: "cift", on: 19, alt: 0, uz: 13, ini: 5 },
  rani: { tur: "sapan" },
  ponko: { tur: "tek", yan: -0.35 },
  veryi: { tur: "savur", a: [-2.5, -0.9, 0], b: [-1.2, -0.1, 0], yan: [0.45, -0.35] },
  kent: { tur: "savur", a: [0.35, -1.8, 0], b: [-1.5, -0.05, 0], yan: [0.5, -0.5] },
  fanatik: { tur: "savur", a: [-2.3, -1.1, 0], b: [-1.45, -0.05, 0], yan: [0.4, -0.4] },
  kornet: { tur: "savur", a: [-1.5, -1.1, 0], b: [-1.45, -0.05, 0], yan: [0.3, -0.25] },
  beti: { tur: "savur", a: [-1.5, -1.1, 0], b: [-1.45, -0.05, 0], yan: [0.35, -0.35] },
  silsen: { tur: "savur", a: [-1.4, -1.2, 0], b: [-1.45, -0.05, 0], yan: [0.35, -0.35] },
  sercin: { tur: "savur", a: [-1.7, -1.0, 0], b: [-1.45, -0.05, 0], yan: [0.4, -0.4] },
};
const _atE = new THREE.Euler(), _atQ = new THREE.Quaternion();
function eklemKar(j, x, y, z, w) { if (j) j.quaternion.slerp(_atQ.setFromEuler(_atE.set(x, y, z, "XYZ")), w); }
function govdeYan(rig, aci) { // gövde döner, baş hedefe bakmayı sürdürür
  rig.govde.quaternion.premultiply(_okQ.setFromAxisAngle(_sdDik, aci));
  if (rig.bas) rig.bas.quaternion.premultiply(_okQ.setFromAxisAngle(_sdDik, -aci));
}
function kolDuzelt(rig, aci) { rig.omuzSag.quaternion.premultiply(_okQ.setFromAxisAngle(_sdDik, -aci)); } // gövde dönüşü silahlı kolu hedeften kaydırmasın
function atisDurusu(rig, d, o, rec, simdi) {
  const A = Object.prototype.hasOwnProperty.call(ATS, o.charKey) ? ATS[o.charKey] : null;
  const w = Math.max(0, Math.min(1, d.nisan));
  if (A && A.tur === "sapan" && w < 0.02) sapanLastik(rig, null, true);
  if (!A || w < 0.02) return;
  rig.pozKirli = true; // sonraki duruş sıfırdan kurulsun
  if (A.tur === "tek") {
    govdeYan(rig, A.yan * w); kolDuzelt(rig, A.yan * w);
    eklemKar(rig.omuzSol, 0.55, 0, -0.55, w); eklemKar(rig.dirsekSol, -1.5, 0, 0.5, w);
    return;
  }
  if (A.tur === "savur") {
    const u = atisFazi(d, o, simdi);
    const v = u >= 0 ? (u < 0.25 ? 1 : 1 - yumusakGec(0.3, 0.95, u)) : rec > 0.7 ? 1 : rec > 0.05 ? 0.55 : 0;
    const K = (i) => A.a[i] + (A.b[i] - A.a[i]) * v;
    const y = (A.yan[0] + (A.yan[1] - A.yan[0]) * v) * w;
    govdeYan(rig, y);
    if (rig.kolSag) rig.kolSag.quaternion.slerp(_okBir, w);
    eklemKar(rig.omuzSag, K(0), 0, 0, w); eklemKar(rig.dirsekSag, K(1), 0, 0, w); eklemKar(rig.elSag, K(2), 0, 0, w);
    kolDuzelt(rig, y * v); // savrulan silah tam hedefi gösterir
    eklemKar(rig.omuzSol, -0.75 + 1.25 * v, 0, -0.35, w); eklemKar(rig.dirsekSol, -1.1, 0, 0, w); // boş kol önde denge tutar, savururken geri gider
    return;
  }
  const kq = () => rig.kok.getWorldQuaternion(_okKokQ);
  if (A.tur === "cift") {
    govdeYan(rig, 0.55 * w);
    rig.kok.updateMatrixWorld(true);
    const tep = rig.tepYakin ? 0 : rec, aci = 0.25 + 0.2 * tep;
    rig.omuzSag.getWorldPosition(_okH).add(_yonV.set(-4, -A.ini, A.uz - 4 * tep).applyQuaternion(kq()));
    kolCoz(rig.omuzSag, rig.kolSag, rig.dirsekSag, rig.elSag, _okH, _okKut.set(0.7, -0.7, -0.4).applyQuaternion(kq()), w);
    silahYonKar(rig, aci, 0, w);
    rig.silahGrup.updateWorldMatrix(true, true);
    _okH.set(0, -A.on, A.alt).applyMatrix4(rig.silahGrup.matrixWorld);
    kolCoz(rig.omuzSol, rig.kolSol, rig.dirsekSol, rig.elSol, _okH, _okKut.set(-0.7, -0.8, 0).applyQuaternion(kq()), w);
    return;
  }
  // sapan
  const g = germeDongu(d, o, rec, simdi, w);
  govdeYan(rig, -0.8 * w);
  rig.kok.updateMatrixWorld(true);
  rig.omuzSag.getWorldPosition(_okH).add(_yonV.set(-1, -12, 19).applyQuaternion(kq()));
  kolCoz(rig.omuzSag, rig.kolSag, rig.dirsekSag, rig.elSag, _okH, _okKut.set(0.7, -0.7, 0).applyQuaternion(kq()), w);
  silahYonKar(rig, 1.35, Math.PI / 2, w); // çatal dik, kolları yanlara açık
  rig.silahGrup.updateWorldMatrix(true, true);
  const cek = (pay) => _okH.set(0, -21, 0).applyMatrix4(rig.silahGrup.matrixWorld).add(_yonV.set(-0.15, -0.12, -1).multiplyScalar(4 + 13 * pay).applyQuaternion(kq()));
  cek(g.ger * w); sapanLastik(rig, rig.silahGrup.worldToLocal(_okH), g.okVar);
  cek(g.el * w);
  kolCoz(rig.omuzSol, rig.kolSol, rig.dirsekSol, rig.elSol, _okH, _okKut.set(-1, -0.1, -0.25).applyQuaternion(kq()), w);
}
// ===== OMZ1 (30 Aralık 2026, Mahmut: "Şu roket tutuşunu, bazuka tutuşunu bir düzeltelim. Çok alakasız duruyor adamın elinde.") =====
// Bazuka ve ondan türeyen silah her zaman omuzda taşınır: dayanak omuzun üstünde, arka el kabzada, ön el ön tutamakta. Dinlenirken namlu
// biraz kalkık, nişanda yatay; tepmede boru omuzda geri kayar ve kalkar, iki el tutamaklarla gider.
// Noktalar silah yerelinde (namlu -Y, yukarı +Z; silah_bazuka.py): dayanak, kabza, ön tutamak.
const OMZ = { silah: { bazuka: 1, kuyruklu: 1 }, dayanak: [0, 8, -9.5], kabza: [0, -1.5, -12], on: [0, -14, -12], don: 0.5, donKar: { kent: 0.95 }, dinlen: 0.35, ust: 4, tep: 5, boru: 5.5, yanEnAz: 2, yanEnCok: 10, bas: 0.16 };
const _omP = new THREE.Vector3(), _omG = new THREE.Vector3(), _omQ = new THREE.Quaternion(), _omM = new THREE.Matrix4();
function omuzNokta(rig, n, cikti) { // silah yerelindeki nokta, dayanak omuzdayken dünyada nerede
  const D = OMZ.dayanak;
  return cikti.set(n[0] - D[0], n[1] - D[1], n[2] - D[2]).applyQuaternion(_omQ).add(_omP).applyMatrix4(rig.kok.matrixWorld);
}
// Boru başın içinden geçmesin: başın o yandaki genişliği (boru yüksekliğinde) kadar dışa kayar. İskelet başına bir kez ölçülür.
function omuzYan(rig, sag, omuzX) {
  if (rig.omzBas === undefined) {
    let en = 0;
    if (rig.bas) {
      const ters = new THREE.Matrix4().copy(rig.bas.matrixWorld).invert(), m4 = new THREE.Matrix4(), v = new THREE.Vector3();
      rig.bas.traverse((m) => {
        const a = m.isMesh && m.geometry.attributes.position;
        if (!a) return;
        m4.multiplyMatrices(ters, m.matrixWorld);
        for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(m4); if (v.y > 3 && v.y < 17 && v.x * sag > en) en = v.x * sag; }
      });
    }
    rig.omzBas = en;
  }
  return Math.max(OMZ.yanEnAz, Math.min(OMZ.yanEnCok, rig.omzBas + OMZ.boru - Math.abs(omuzX)));
}
function omuzDurusu(rig, d, rec, charKey) {
  const w = Math.max(0, Math.min(1, d.nisan)), g = rig.silahGrup;
  if (!rig.omzP0) rig.omzP0 = g.position.clone();
  rig.pozKirli = true; // sonraki duruş sıfırdan kurulsun
  rig.kok.updateMatrixWorld(true);
  const sag = rig.kok.worldToLocal(rig.omuzSag.getWorldPosition(_omP)).x < 0 ? -1 : 1;
  govdeYan(rig, sag * (OMZ.donKar[charKey] || OMZ.don)); // ön el omzu öne gelir (kısa kollu, geniş gövdeli avcı daha çok döner)
  if (rig.bas) rig.bas.quaternion.premultiply(_okQ.setFromAxisAngle(_yonV.set(0, 0, 1), sag * OMZ.bas)); // baş borudan yana yatar
  rig.kok.updateMatrixWorld(true);
  rig.kok.worldToLocal(rig.omuzSag.getWorldPosition(_omP));
  const aci = OMZ.dinlen * (1 - w) + 0.12 * rec, sn = Math.sin(aci), cs = Math.cos(aci);
  _omP.x += sag * omuzYan(rig, sag, _omP.x); _omP.y += OMZ.ust; _omP.z -= OMZ.tep * rec;
  _omQ.setFromRotationMatrix(_omM.makeBasis(_sdX, _sdY.set(0, -sn, -cs), _sdZ.set(0, cs, -sn))); // silahDunyaYonu ile aynı çerçeve
  const kq = rig.kok.getWorldQuaternion(_okKokQ);
  kolCoz(rig.omuzSag, rig.kolSag, rig.dirsekSag, rig.elSag, omuzNokta(rig, OMZ.kabza, _okH), _okKut.set(sag * 0.8, -0.8, -0.2).applyQuaternion(kq), 1);
  silahDunyaYonu(rig, aci);
  g.position.copy(g.parent.worldToLocal(omuzNokta(rig, [0, 0, 0], _omG)));
  g.updateWorldMatrix(true, true);
  onElHedef(rig, OMZ.on, -5, _okH);
  kolCoz(rig.omuzSol, rig.kolSol, rig.dirsekSol, rig.elSol, _okH, _okKut.set(-sag * 0.6, -0.9, 0).applyQuaternion(kq), 1);
}
// Ön elin silahtaki yeri (silah yereli [x, y, z]) dünyada; kısa kollu avcıda ya da adım salınımında yetişmeyen el, yetiştiği yere
// kadar gövdenin altında geri kayar (enGeri: gidebileceği en arka y), boşta kalmaz
function onElHedef(rig, on, enGeri, cikti) {
  rig.silahGrup.updateWorldMatrix(true, true);
  rig.omuzSol.getWorldPosition(_okA); rig.dirsekSol.getWorldPosition(_okB); _okP.set(0, OKC.elY, 0).applyMatrix4(rig.elSol.matrixWorld);
  const boy = 0.995 * (_okA.distanceTo(_okB) + _okB.distanceTo(_okP));
  for (let y = on[1]; ; y += 1) if (cikti.set(on[0], y, on[2]).applyMatrix4(rig.silahGrup.matrixWorld).distanceTo(_okA) <= boy || y >= enGeri) return cikti;
}
// ===== IKE1 (30 Aralık 2026, bazuka tutuşu beğenilince öteki mağaza silahları) ===== Lazer, baloncuk, pompalı, yeşil ve bunlardan türeyen
// silahlar hep iki elle tutulur: arka el kabzada, ön el gövdenin altında. Dinlenirken silah önde ve aşağı eğik, nişanda öne bakar; tepmede
// iki elle birlikte geri gelir ve biraz kalkar. tekEl: Kornet'in kolu geniş gövdesini aşamaz, silahı eskisi gibi tek elle tutar. on: ön elin silahtaki yeri (yerel y, z).
const _ikL = { on: [0, -15, -2] }, _ikB = { on: [0, -12, -4] }, _ikP = { on: [0, -16, -4] };
const IKE = {
  silah: { lazer: _ikL, buzkristal: _ikL, gokkusagi: _ikL, baloncuk: _ikB, yildiz: _ikB, firtina: _ikB, pompali: _ikP, ejder: _ikP, yesil: { on: [0, -15, -1] } },
  don: 0.55, donKar: { kent: 0.95 }, ice: 4, iceKar: { kent: 6 }, uz: 15, uzKar: { kent: 21 }, tekEl: { kornet: 1 }, ini: [13, 7], aci: [-0.45, 0.2], tep: 4,
};
// Bu avcı bu silahı iki elle mi tutar (Kornet'in sol kolu hiçbirine yetişmez)
function ikiElliMi(charKey, gunKey) {
  const g = zirhAyir(gunKey || "").gun;
  return !IKE.tekEl[charKey] && !!(OMZ.silah[g] || IKE.silah[g]);
}
// Duruş geçişi eklemleri tek tek karıştırdığı için sol el silahtan ayrılır: karışımdan sonra yeniden silaha bağlanır
function onElBagla(rig, gun) {
  const A = IKE.silah[gun];
  rig.kok.updateMatrixWorld(true);
  onElHedef(rig, A ? A.on : OMZ.on, A ? -6 : -5, _okH);
  kolCoz(rig.omuzSol, rig.kolSol, rig.dirsekSol, rig.elSol, _okH, _okKut.set(-0.7, -0.8, 0).applyQuaternion(rig.kok.getWorldQuaternion(_okKokQ)), 1);
}
function ikiElDurusu(rig, d, rec, charKey, A) {
  const w = Math.max(0, Math.min(1, d.nisan)), L = (q) => q[0] + (q[1] - q[0]) * w;
  rig.pozKirli = true; // sonraki duruş sıfırdan kurulsun
  rig.kok.updateMatrixWorld(true);
  govdeYan(rig, IKE.donKar[charKey] || IKE.don);
  rig.kok.updateMatrixWorld(true);
  const kq = rig.kok.getWorldQuaternion(_okKokQ);
  rig.omuzSag.getWorldPosition(_okH).add(_yonV.set(-(IKE.iceKar[charKey] || IKE.ice), -L(IKE.ini), (IKE.uzKar[charKey] || IKE.uz) - IKE.tep * rec).applyQuaternion(kq));
  kolCoz(rig.omuzSag, rig.kolSag, rig.dirsekSag, rig.elSag, _okH, _okKut.set(0.7, -0.7, -0.4).applyQuaternion(kq), 1);
  silahDunyaYonu(rig, L(IKE.aci) + 0.2 * rec);
  onElHedef(rig, A.on, -6, _okH);
  kolCoz(rig.omuzSol, rig.kolSol, rig.dirsekSol, rig.elSol, _okH, _okKut.set(-0.7, -0.8, 0).applyQuaternion(kq), 1);
}
// Silahın elde kalan açısından dünyaya göre istenen açıya yumuşak geçiş
function silahYonKar(rig, aci, egim, w) {
  silahDunyaYonu(rig, aci, 0, egim);
  if (w < 1) { _atQ.copy(rig.silahGrup.quaternion); rig.silahGrup.quaternion.identity().slerp(_atQ, w); }
}
// Rani'nin lastiği: çatal uçlarından keseye iki ip; kese ve taş çekilen noktaya gider. n: silah yereli, null = dinlenme
const _snN = new THREE.Vector3(), _snY = new THREE.Vector3();
function sapanLastik(rig, n, tasVar) {
  const g = rig.silahGrup;
  let k = g.userData.sapan;
  if (!k) {
    const L = g.getObjectByName("lastik");
    if (!L || !L.isMesh) return; // kod yedeği: ip yok
    k = g.userData.sapan = { ip: [], deri: g.getObjectByName("deri"), tas: g.getObjectByName("tas") };
    for (let i = 0; i < 2; i++) { const m = new THREE.Mesh(_kirisGeo, L.material); m.name = "sapanIp"; g.add(m); k.ip.push(m); }
    L.visible = false;
  }
  if (n) _snN.copy(n); else _snN.set(0, -6, 0);
  for (let i = 0; i < 2; i++) {
    const m = k.ip[i];
    m.position.set(0, -21, i ? -10 : 10);
    _snY.copy(_snN).sub(m.position); const boy = Math.max(0.01, _snY.length());
    m.position.addScaledVector(_snY, 0.5);
    m.quaternion.setFromUnitVectors(_sdDik, _snY.divideScalar(boy)); m.scale.set(0.6, boy, 0.6);
  }
  const yer = (o3, x) => { if (o3) o3.position.set(-_snN.y - x, _snN.z, -_snN.x); }; // silah yereli → gltf ekseni
  yer(k.deri, 6); yer(k.tas, 7.4); if (k.tas) k.tas.visible = tasVar;
}
const _yonV = new THREE.Vector3(), _okH = new THREE.Vector3(), _okKut = new THREE.Vector3(), _okKokQ = new THREE.Quaternion();
const _okQ0 = (rig) => rig.kok.getWorldQuaternion(_okKokQ);

// Modelin kameradaki (NDC) sınırı: her ağın kutu köşeleri yansıtılır. Birleştirilmiş ağlar (yapi) parça parça
// kendi köşelerini userData.sinir'de taşır; tek büyük kutudan sıkıdır, model karede boşa küçülmez.
const _sinirKose = new THREE.Vector3();
function ekranSinir(kok, haric, silahDisla) { // ATL1: silahDisla = silah ağları sınıra ve zemin çizgisine hiç katılmaz (gövde katmanı)
  const kose = _sinirKose;
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, yerY = Infinity;
  let yerde = true; // şu anki parça silah dışı mı (ayak çizgisi yalnız silah dışı parçalardan çıkar)
  const isle = () => {
    kose.project(kamera);
    if (kose.x < minX) minX = kose.x; if (kose.x > maxX) maxX = kose.x;
    if (kose.y < minY) minY = kose.y; if (kose.y > maxY) maxY = kose.y;
    if (yerde && kose.y < yerY) yerY = kose.y;
  };
  // Silah alt ağacının parçaları: kutuları gevşektir ve elde aşağı sarkar; zemin çizgisini bu belirlemesin
  _silahParca.clear();
  if (haric) haric.traverse((p) => { if (p.isMesh) _silahParca.add(p); });
  kok.traverse((parca) => {
    if (!parca.isMesh || !parca.visible) return;
    if (silahDisla && _silahParca.has(parca)) return;
    yerde = !_silahParca.has(parca);
    const g = parca.geometry;
    const sinir = g.userData.sinir;
    if (sinir) {
      const sk = yerde ? g.userData.sinirYer : null;
      if (sk) { // silah dışı parça: genel sınır gevşek köşelerden, zemin çizgisi sıkı köşelerden
        yerde = false;
        for (let i = 0; i < sinir.length; i += 3) { kose.set(sinir[i], sinir[i + 1], sinir[i + 2]).applyMatrix4(parca.matrixWorld); isle(); }
        for (let i = 0; i < sk.length; i += 3) {
          kose.set(sk[i], sk[i + 1], sk[i + 2]).applyMatrix4(parca.matrixWorld).project(kamera);
          if (kose.y < yerY) yerY = kose.y;
        }
        return;
      }
      for (let i = 0; i < sinir.length; i += 3) { kose.set(sinir[i], sinir[i + 1], sinir[i + 2]).applyMatrix4(parca.matrixWorld); isle(); }
      return;
    }
    if (!g.boundingBox) g.computeBoundingBox();
    const bb = g.boundingBox;
    if (!bb) return;
    // GLB ayak ağı (m_bilek*, kontur_bilek*): zemin çizgisi kutu köşelerinden değil ağın gerçek köşe noktalarından. Eğik ve düzensiz
    // ayakta (Meshy) kutu köşesi 54° kameradan tabanın 2-3 px altına düşer, model o kadar havada kalırdı (GLG1).
    const nok = yerde && /bilek|ayak/i.test(parca.name) ? glbYerNok(g) : null;
    if (nok) yerde = false;
    for (const cx of [bb.min.x, bb.max.x]) for (const cy of [bb.min.y, bb.max.y]) for (const cz of [bb.min.z, bb.max.z]) {
      kose.set(cx, cy, cz).applyMatrix4(parca.matrixWorld); isle();
    }
    if (nok) for (let i = 0; i < nok.length; i += 3) {
      kose.set(nok[i], nok[i + 1], nok[i + 2]).applyMatrix4(parca.matrixWorld).project(kamera);
      if (kose.y < yerY) yerY = kose.y;
    }
  });
  // GLG1: ayak çizgisi (yerY) silah dışı en alçak noktadır; hiç yoksa bütün sınırın altına düşer.
  return { minX, maxX, minY, maxY, yerY: Number.isFinite(yerY) ? Math.max(yerY, minY) : minY };
}
const _silahParca = new Set();
// GLB ayak ağının köşe noktaları (en çok ~2000, eşit aralıkla seçilir); geometri başına bir kez (WeakMap: clone userData'yı JSON'la kopyalar)
const _glbYerNok = new WeakMap();
function glbYerNok(g) {
  let n = _glbYerNok.get(g);
  if (n !== undefined) return n;
  const p = g.attributes && g.attributes.position;
  n = null;
  if (p && p.count) {
    const adim = Math.max(1, Math.ceil(p.count / 2000)), d = [];
    for (let i = 0; i < p.count; i += adim) d.push(p.getX(i), p.getY(i), p.getZ(i));
    n = new Float32Array(d);
  }
  _glbYerNok.set(g, n);
  return n;
}
// Zemin çizgisi (NDC, zoom 1): silah dışı en alçak nokta; ama elde sarkan silah ayaktan en çok YER_SILAH_PX piksel aşağı inebilir,
// daha fazlası çizginin altında kalır (nişanda silah kameraya dönükken ayak o kadar havada kalır, silah yere batmaz).
const YER_SILAH_PX = 4;
function yerSec(s, gorunum) {
  const kap = YER_SILAH_PX * Math.max(1e-3, s.maxY - s.minY) / Math.max(1e-3, gorunum);
  return Math.min(s.yerY, s.minY + kap);
}

// ATL1: atlas yardımcıları. Model anahtarı avciGlbAnahtar (aynı GLB'yi kullanan kostümler tek atlas modelidir); ülke botu (aksesuarlı) atlas dışı.
// Durum: 0 atlasta yok (canlı pişirme), 1 yükleniyor, 2 var.
const NADIR_SILAH_3D = { buzkristal: 1, firtina: 1, kuyruklu: 1, bumerang: 1, pervane: 1, testere: 1 }; // AZR4: nadir silahlar atlasta yok, 3B yoldan çizilir
function atlasModel(charKey, costumeIdx, gunKey) { const zk = zirhAyir(gunKey); return (charKey === "bot" && costumeIdx > 0) || efsaneKostumMu(charKey, costumeIdx) || zk.zirh || NADIR_SILAH_3D[zk.gun] ? null : avciGlbAnahtar(charKey, costumeIdx); } // AZR2: zırhlı avcı atlas dışı
function atlasDurum(charKey, costumeIdx, gunKey) {
  if (!_atlasAcik) return 0;
  if (!_atlas) return 1; // modül yükleniyor
  const m = atlasModel(charKey, costumeIdx, gunKey);
  return m ? _atlas.durum(m, gunKey || "") : 0;
}
function atlasBak(charKey, costumeIdx, gunKey, dir, poz, nisan, kare, kkBoy, sRef) {
  if (!_atlas) return 1;
  const m = atlasModel(charKey, costumeIdx, gunKey);
  return m ? _atlas.bak(m, gunKey || "", dir, poz, nisan, kare, kkBoy, sRef) : 0;
}
function atlasBekleyen() { return _atlas ? _atlas.bekleyen() : 1; }
function boyutAyarla(n) {
  if (tuvalBoyut === n) return;
  tuvalBoyut = n;
  renderer.setSize(n, n, false);
}

// Namlu ucunu 2D ctx dönüşümüyle ekran noktasına çevirip duruma yazar.
function namluYaz(ctx, d, mx, my) {
  d.namluYerel = { x: mx, y: my };
  try {
    const t = typeof ctx.getTransform === "function" ? ctx.getTransform() : null;
    const p = t && typeof t.transformPoint === "function" ? t.transformPoint(new DOMPoint(mx, my)) : { x: mx, y: my };
    d.namluEkran = { x: p.x, y: p.y };
  } catch (_) { d.namluEkran = { x: mx, y: my }; }
}

// ===== Pişmiş duruş önbelleği (3D kasıntısını giderir) =====
// Model her karede yeniden çizilmez; duruş anahtarına göre bir kez pişirilip 2D tuvale resim olarak basılır.
const DIR_SAY = 16; // 22,5 derecelik yön adımları
const _onbellek = new Map(); // anahtar -> pişmiş duruş resmi (LRU sırası Map sırasıdır)
const _onbellekCap = 32 * 1024 * 1024; // yaklaşık 32 MB piksel (w*h*4); sınırın tabanı
// Korunan ısınma kümesi (oyuncu + bot, avcı başına 416 duruş, 13-19 MB) tabandan büyükse sınır onun boyuna çıkar;
// en çok 60 MB (tuval havuzunun 4 MB'ıyla birlikte 64 MB).
const _onbellekTavan = 60 * 1024 * 1024;
let _onbellekBayt = 0;
const _grupBayt = new Map(); // "karakter|kostüm|silah" -> o grubun önbellekteki baytı
const _rolGrup = { ben: null, bot: null }; // korunan gruplar: oyuncunun ve botun ısınma kümesi tahliye edilmez
let _tahliyeSay = 0;
let _gecersizSay = 0; // GLB/animasyon değişince geçersizleşen (yeniden pişecek) duruş
let _oyunBakeSay = 0; // oyun karesi içinde (oyunCiz) yapılan pişirme
let _isinmaBakeSay = 0; // ısınma döngüsünün pişirmesi
let _atlasCizSay = 0, _atlasYedekSay = 0; // ATL1: atlastan basılan kare / atlasta bulunmayıp canlı pişirmeye düşen kare sayısı
let _kutuDuzeltSay = 0; // varsayılan kutuyla pişmiş duruşun o anki kutuyla basılması (sınama sayacı)
const ISINMA_BUTCE_MS = 6; // oyun dışında (menü, perde, başlık kartı) kare başına pişirme bütçesi
// AKC1: bütçe ORTALAMA bir kare için de geçerlidir: pişirme e ms sürdüyse ısınma e × (16,7 / 6 − 1) ms susar (60 Hz'de kare
// başına ≤ 6 ms pişirme, 144 Hz'de de aynı süre oranı). Soğuk başlangıç (iskelet kurma, gölgelendirici derleme) pişirmeden
// ayrı karelerde yapılır; böylece menüdeki ısınma uzun kare (56-167 ms) üretmez.
const ISINMA_KARE_MS = 1000 / 60;
let _isinmaSonraki = 0; // bu ana kadar oyun dışı ısınma pişirmez
let _derlendi = false; // gölgelendiriciler bir kez ayrı karede derlendi
let _renderSay = 0; // renderer.render çağrı sayısı (ölçüm için)
let _bakeSay = 0;
let _sonBakeKare = -1e9;
let _sonBakeMs = -1e9;
let _sonKareBittiMs = -1e9;
let _sonKareMs = -1e9; // son kare süresi (kareBitti); ısınma boş zamanda pişirir
const _isinmaBasladi = new Set();
const _isinmaKuyruk = [];
let _isinmaCalisiyor = false;
const _grupCizim = new Map(); // grup -> oyunda (ben, bot, çevrimiçi) son çizildiği an
let _ilkOyunCizMs = 0; // ilk oyun avcısı çiziminin zamanı; ısınmanın ilk 20 sn'si yavaşlık sayılmaz
// UC3K hafif kip: yavaşlıkta 3D kapanmaz. Oyun karesinde yeni duruş pişirilmez (yalnız ilk görünüş); eksik duruşa en yakın
// pişmiş duruş basılır, eksik duruş ısınma kuyruğuna girer ve oyun içinde en çok HAFIF_ARALIK[_hafifSeviye] ms'de bir pişer.
const HAFIF_ARALIK = [250, 500, 1000, 2000, Infinity]; // UC3K: son kademe oyunda pişirme yok
// UC3K: oyun karesinde pişirme bütçesi (60 Hz) ve üstel süre tahmini.
const KARE_BUTCE_MS = 16;
let _pisirmeTahminMs = 4;
let _bostaBekliyor = false; // UC3K: aynı anda en çok bir boş zaman isteği
let _bostaBakeSay = 0; // UC3K: oyun içinde boş zamanda yapılan pişirmeler
const BOSTA_ACLIK_MS = 400; // SLH4: bu kadar süre pişirme olmazsa boş zaman payı yetmese de bir duruş pişer
let _tekSeferMs = 0; // UC3K: ölçülen pişirme aralığına düşen bir kerelik işler (klipRef); tahmine katılmaz
// SLH4/UC3K: tek bir sıçrama (modelin ilk çizimi: gölgelendirici derleme, doku yükleme; Meshy modellerinde 100-160 ms) tahmini
// 25-40 ms'ye çıkarıp oyun içi pişirmeyi tümden durduruyordu (kare bütçesi 16 ms, boş zaman payı da tahmine bakar). Örnek,
// tahminin 3 katı + 10 ms ile sınırlanır: tek sıçrama tahmini az oynatır, gerçekten yavaş cihazda tahmin birkaç örnekte yükselir.
function pisirmeOlc(ms) {
  ms -= _tekSeferMs; _tekSeferMs = 0;
  ms = Math.min(Math.max(0, ms), _pisirmeTahminMs * 3 + 10);
  _pisirmeTahminMs = _pisirmeTahminMs * 0.8 + ms * 0.2;
}
let _hafif = false;
let _hafifSeviye = 0;

// KMR3: kamera yere OYUN_ACI_DERECE eğik bakar (55°'de ≈0,819; ?aci=47'de ≈0,735): yerdeki Z (ekranda dikey)
// doğrultusu ekranda KAMERA_KISALMA kadar kısalır, X kısalmaz.
// Oyunun açıları ekran açısıdır (atan2(dx, dy), ekran pikseli); 3D modelin dönüşü ise yerdeki açıdır. Ekranda (dx, dy) yönüne
// bakan model yerde (dx, dy / KAMERA_KISALMA) yönüne dönmelidir; yoksa çaprazda sapar ve namlu hedefi ıskalar.
const KAMERA_KISALMA = Math.sin(OYUN_ACI_DERECE * Math.PI / 180); // sin(eğim)
function ekranDunyaAci(aci) { return Math.atan2(Math.sin(aci), Math.cos(aci) / KAMERA_KISALMA); }

// Ekran açısından (atan2(dx, dy)) en yakın pişmiş yön: pişirme yönü dir, yerde dirAci(dir) açısına döner
function dirAl(aci) {
  const ikiPi = Math.PI * 2;
  const y = ekranDunyaAci(aci);
  const t = ((y % ikiPi) + ikiPi) % ikiPi;
  return Math.round(t / ikiPi * DIR_SAY) % DIR_SAY;
}
// KTR1: gövde dönüş adımı oyunla ortak (game.js donusAdim); oyun kodu yoksa (önizleme sayfası) sabit 12 rad/sn
function donusYumusak(fark, dt) {
  return typeof window.donusAdim === "function" ? window.donusAdim(fark, dt) : Math.min(Math.abs(fark), 12 * dt) * Math.sign(fark);
}
function dirAci(dir) { return dir / DIR_SAY * Math.PI * 2; }

function pozAl(o) {
  const rec = Math.max(0, Math.min(1, o.shootRecoil || 0));
  const nisan = !!o.nisan || (o.aimRaise || 0) > 0.4 || rec > 0.05;
  const yuru = !!o.yuruyor || (o.walkPhase || 0) > 0;
  let poz;
  if (o.ozel) poz = "ozel:" + o.ozel;
  else if (rec > 0.05 && !(yuru && o.pismis)) poz = "shoot"; // YUR1: pişmiş yolda yürürken ateş bacakları dondurmaz
  else if (yuru) poz = o.kosuyor ? "run" : "walk";
  else poz = "idle";
  return { poz, nisan, rec };
}

function kareAl(poz, o, rec, simdi) {
  const ikiPi = Math.PI * 2;
  if (poz === "idle") return Math.floor((((simdi % 1600) + 1600) % 1600) / 400) % 4;
  if (poz === "walk" || poz === "run") {
    const t = (((o.walkPhase || 0) * 12) % ikiPi + ikiPi) % ikiPi;
    return yuruKare(o.charKey, t / ikiPi * 8); // ADM1: en yakın pişmiş kare (aşağı yuvarlamak ayağı yarım kare geriden sürerdi)
  }
  if (poz === "shoot") return rec > 0.8 ? 1 : 0;
  if (oturPozMu(poz)) return 0; // SUR1: oturuş tek kare (özel duruşun 8 karesi boşuna pişmesin)
  if (poz.indexOf("ozel:") === 0) return Math.floor((((simdi % 1000) + 1000) % 1000) / 125) % 8;
  return 0;
}

function bakeDurum(dir) {
  return { aci: dirAci(dir), son: 0, govdeX: 0, bacakSagX: 0, bacakSolX: 0, omuzSagX: 0, omuzSolX: 0, elSagX: 0,
    nisan: 0, faz: 0 };
}

function bakeSecenek(charKey, costumeIdx, gunKey, poz, kare, nisan) {
  const o = { charKey, costumeIdx, gunKey, nisan, kimlik: "bake" };
  const ikiPi = Math.PI * 2;
  if (poz === "walk" || poz === "run" || poz === "bacak") { o.yuruyor = true; o.kosuyor = poz === "run"; o.walkPhase = kare * (ikiPi / 12) / 8; }
  else if (poz === "shoot" || poz === "ustA") { o.yuruyor = false; o.shootRecoil = kare ? 1 : 0.45; }
  else if (poz.indexOf("ozel:") === 0) { o.ozel = poz.slice(5); o.yuruyor = false; }
  else { o.yuruyor = false; o.walkPhase = 0; }
  return o;
}

function bakeSimdi(poz, kare) {
  if (poz === "idle") return kare * 400 + 1;
  if (poz === "walk" || poz === "run" || poz === "bacak") return 1000 + kare * 37;
  if (poz === "shoot" || poz === "ustA") return 1000;
  if (poz.indexOf("ozel:") === 0) return kare * 125 + 1;
  return 0;
}

function anahtarYap(charKey, costumeIdx, gunKey, dir, poz, nisan, kare, boyut) {
  return `${charKey}|${costumeIdx}|${gunKey || ""}|${dir}|${poz}|${nisan ? 1 : 0}|${kare}|${boyut}`;
}

function grupYap(charKey, costumeIdx, gunKey) { return `${charKey}|${costumeIdx}|${gunKey || ""}`; }
// Çevrimiçi oyun mu (game.js'te `const online`: pencere özelliği değil, adıyla okunur)
function cevrimici() { return !!(typeof online !== "undefined" && online && online.mode); }
// Korunan: oyuncunun ve botun grubu ile son 5 sn'de oyunda çizilen gruplar (çevrimiçinde uzak oyuncular).
const KORUMA_MS = 5000;
function yakindaCizildi(grup, simdi) { return simdi - (_grupCizim.get(grup) || -1e9) < KORUMA_MS; }
function korunan(grup) { return grup === _rolGrup.ben || grup === _rolGrup.bot || yakindaCizildi(grup, performance.now()); }
function baytEkle(s, isaret) {
  const b = s.canvas.width * s.canvas.height * 4 * isaret;
  _onbellekBayt += b;
  _grupBayt.set(s.grup, (_grupBayt.get(s.grup) || 0) + b);
}
// Sınır: en az 32 MB; korunan gruplar daha çok yer tutuyorsa onların toplamı (en çok 60 MB).
function onbellekSiniri() {
  const simdi = performance.now();
  const gruplar = new Set();
  if (_rolGrup.ben) gruplar.add(_rolGrup.ben);
  if (_rolGrup.bot) gruplar.add(_rolGrup.bot);
  for (const [g, t] of _grupCizim) if (simdi - t < KORUMA_MS) gruplar.add(g);
  let k = 0;
  for (const g of gruplar) k += _grupBayt.get(g) || 0;
  return Math.min(_onbellekTavan, Math.max(_onbellekCap, k));
}
// Tahliye edilen tuval yeni pişirmede yeniden kullanılır (yüzlerce tuval çöpe gidip oyun sırasında toplanmasın).
const _tuvalHavuz = [];
let _tuvalHavuzBayt = 0;
const TUVAL_HAVUZ_BAYT = 4 * 1024 * 1024;
// gecersiz: duruş yer açmak için değil, modeli değiştiği için atılır (GLB geldi, zengin animasyon açıldı); tahliye sayılmaz
function onbellekSil(k, v, gecersiz) {
  baytEkle(v, -1); _onbellek.delete(k);
  if (gecersiz) _gecersizSay++; else _tahliyeSay++;
  const b = v.canvas.width * v.canvas.height * 4;
  if (_tuvalHavuzBayt + b <= TUVAL_HAVUZ_BAYT) { _tuvalHavuz.push(v.canvas); _tuvalHavuzBayt += b; }
}
function havuzdanTuval() {
  const cv = _tuvalHavuz.pop();
  if (!cv) return document.createElement("canvas");
  _tuvalHavuzBayt -= cv.width * cv.height * 4;
  return cv;
}

function onbellekKoy(anahtar, s) {
  s.grup = grupYap(s.charKey, s.costumeIdx, s.gunKey);
  const es = _eskiOnb.get(anahtar);
  if (es) eskiSil(anahtar, es); // SLH4: yeni model bu duruşu pişirdi; eski modelin yedeği gider
  const eski = _onbellek.get(anahtar);
  if (eski) { baytEkle(eski, -1); _onbellek.delete(anahtar); }
  _onbellek.set(anahtar, s);
  baytEkle(s, 1);
  const sinir = onbellekSiniri();
  if (_onbellekBayt <= sinir) return;
  // En eski kullanılandan başla (Map sırası LRU); korunan ısınma kümesine dokunma.
  for (const [k, v] of _onbellek) {
    if (_onbellekBayt <= sinir) break;
    if (k !== anahtar && !korunan(v.grup)) onbellekSil(k, v);
  }
  // Korunanlar bile tavanı aşıyorsa onlardan da eskisini düş.
  for (const [k, v] of _onbellek) {
    if (_onbellekBayt <= _onbellekTavan) break;
    if (k !== anahtar) onbellekSil(k, v);
  }
}

function onbellekAl(anahtar) {
  const s = _onbellek.get(anahtar);
  if (!s) return null;
  _onbellek.delete(anahtar);
  _onbellek.set(anahtar, s); // LRU: son kullanılan sona
  return s;
}

// Aynı avcının en yakın yönlü, sonra aynı duruşun herhangi karesi, yoksa herhangi duruşu.
// SLH4: model değişince (tembel GLB geldi) eski modelin duruşları ESKI_OMUR_MS boyunca yedek kalır.
const _eskiOnb = new Map(); // anahtar → pişmiş duruş (eski model)
const ESKI_OMUR_MS = 4000;
let _eskiSupurMs = 0;
function eskiyeTasi(k, v) {
  baytEkle(v, -1); _onbellek.delete(k); _gecersizSay++;
  const onceki = _eskiOnb.get(k);
  if (onceki && onceki !== v) eskiSil(k, onceki);
  v.eskiMs = performance.now();
  _eskiOnb.set(k, v);
}
function eskiSil(k, v) {
  _eskiOnb.delete(k);
  const b = v.canvas.width * v.canvas.height * 4;
  if (_tuvalHavuzBayt + b <= TUVAL_HAVUZ_BAYT) { _tuvalHavuz.push(v.canvas); _tuvalHavuzBayt += b; }
}
function eskiSupur(simdi) {
  if (simdi - _eskiSupurMs < 500) return;
  _eskiSupurMs = simdi;
  for (const [k, v] of [..._eskiOnb]) if (simdi - v.eskiMs > ESKI_OMUR_MS) eskiSil(k, v);
}
function yakinOnbellek(charKey, costumeIdx, gunKey, dir, poz, kare, boyut, harita = _onbellek) {
  let enIyi = null, enIyiSkor = Infinity;
  for (const s of harita.values()) {
    if (s.charKey !== charKey || s.costumeIdx !== costumeIdx || s.gunKey !== (gunKey || "") || s.boyut !== boyut) continue;
    if (s.poz !== poz && (katmanMi(s.poz) || katmanMi(poz))) continue; // YUR1: yarım gövde başka duruşun yerine basılmaz
    const dd = Math.min(Math.abs(s.dir - dir), DIR_SAY - Math.abs(s.dir - dir));
    let skor = (s.poz === poz ? 0 : 100) + dd;
    if (s.poz === poz) {
      const kd = Math.abs(s.kare - kare);
      skor += Math.min(kd, 8 - Math.min(kd, 8)) * 0.1;
    }
    if (skor < enIyiSkor) { enIyiSkor = skor; enIyi = s; }
  }
  return enIyi;
}

// AKC1: ısınmanın soğuk adımı. İlk pişirmede iskelet kurulumu ve gölgelendirici derlemesi tek karede ~100-170 ms sürerdi;
// burada ayrı adımlar olarak (her biri kendi karesinde) yapılır. Bir iş yapıldıysa süresini (ms), yapılmadıysa -1 döner.
function isinmaSogukAdim(g) {
  if (!rendererGerek("isinma")) return -1;
  const bas = performance.now();
  const rigVar = rigler.has(`${g.charKey}|${g.costumeIdx}|${g.gunKey || ""}`);
  if (rigVar && _derlendi) return -1;
  const rig = rigAl(g.charKey, g.costumeIdx, g.gunKey);
  if (!rig) return -1;
  if (!rigVar) return performance.now() - bas; // iskelet bu karenin işi
  if (aktifRig !== rig) {
    if (aktifRig) sahne.remove(aktifRig.kok);
    sahne.add(rig.kok);
    aktifRig = rig;
  }
  try { if (typeof renderer.compile === "function") renderer.compile(sahne, kamera); } catch (_) { /* derleme ilk pişirmede olur */ }
  _derlendi = true;
  return performance.now() - bas;
}

// YUR1: yürürken ateş eden ya da gidiş yönünden başka yöne nişan alan avcı iki katmandan basılır: "bacak" (yalnız bacaklar, gidiş
// yönünde adım atar; 8 kare) ve "ust" / "ustA" (bacaksız gövde, nişan yönünde; duruş ve geri tepme). Böylece ayaklar hiç donmaz,
// yön × nişan birleşimlerinin her biri ayrıca pişmez.
function katmanMi(poz) { return poz === "bacak" || poz === "ust" || poz === "ustA"; }
function katmanGizle(rig, poz) {
  const bacak = new Set(), gizli = [];
  for (const b of [rig.bacakSag, rig.bacakSol]) b.traverse((n) => { if (n.isMesh) bacak.add(n); });
  rig.kok.traverse((n) => { if (n.isMesh && n.visible && bacak.has(n) !== (poz === "bacak")) { n.visible = false; gizli.push(n); } });
  return gizli;
}
function modelPise(charKey, costumeIdx, gunKey, dir, poz, kare, nisan, boyut, sRef, kk, tam) {
  if (!rendererGerek()) throw new Error("WebGL yok");
  const rig = rigAl(charKey, costumeIdx, gunKey);
  if (aktifRig !== rig) {
    if (aktifRig) sahne.remove(aktifRig.kok);
    sahne.add(rig.kok);
    aktifRig = rig;
  }
  const d = bakeDurum(dir);
  const so = bakeSecenek(charKey, costumeIdx, gunKey, poz, kare, nisan);
  const otur = oturPozMu(poz); // SUR1
  const kr = rig.klip || otur || poz === "walk" || poz === "bacak" ? klipRef(rig, charKey, costumeIdx, gunKey, dir, nisan) : null; // sabit ölçek ve zemin (klip); SUR1: oturan avcı ayakta boyunda kalır
  canlandir(rig, d, so, 0, bakeSimdi(poz, kare));
  boyutAyarla(boyut);
  rig.kok.updateMatrixWorld(true);
  kamera.zoom = 1;
  kamera.updateProjectionMatrix();
  kamera.updateMatrixWorld();
  const sn0 = ekranSinir(rig.kok, rig.silahGrup);
  const { minX, maxX, minY, maxY } = sn0;
  const yari = Math.max(Math.abs(minX), Math.abs(maxX), Math.abs(minY), Math.abs(maxY), 1e-3);
  kamera.zoom = Math.min(8, Math.max(0.05, 0.84 / yari));
  kamera.updateProjectionMatrix();
  const z = kamera.zoom;
  const pxX = (vx) => (vx * z + 1) / 2 * boyut;
  const pxY = (vy) => (1 - vy * z) / 2 * boyut;
  const ustPx = pxY(maxY), altPx = pxY(minY);
  const ayak = new THREE.Vector3(); rig.kok.getWorldPosition(ayak); ayak.project(kamera);
  const ayakX = pxX(ayak.x);
  const gorunum = (kk.alt - kk.ust) * sRef * 1.06 * 0.92 * (rig.glb ? AVCI_GLB_BOY : 1); // GLB boyu kod iskeletinden kısa: ekranda aynı boy için büyütülür
  // Klipli iskelet: uçan duruşlarda (koşu, özel) zemin kök noktasından türer; ölçek dinlenme boyundan sabit (ezme/uzatma görünsün)
  // SUR1: oturan sürücüde zemin çizgisi rig orijini (oturma yüzeyi): çizimde orijin, ayakta duran avcının ayak çizgisine (kk.alt) gelir
  const uc = !otur && !!kr && !!rig.klip && !!rig.klip[poz] && (poz === "run" || poz.indexOf("ozel:") === 0);
  const yerPx = otur ? pxY(ayak.y / z) : uc ? pxY(ayak.y / z + kr.yer) : pxY(yerSec(sn0, gorunum));
  const izH = kr ? Math.max(1, kr.yuk * z * boyut / 2) : Math.max(1, altPx - ustPx);
  const olcek = gorunum / izH;
  const cv = havuzdanTuval(); // boyu aşağıda yeniden kurulur: içerik sıfırlanır
  const kalca = new THREE.Vector3(), kalca2 = new THREE.Vector3(); // iki kalça ekleminin ortası: katmanlar bu noktada birleşir
  rig.bacakSag.getWorldPosition(kalca); rig.bacakSol.getWorldPosition(kalca2); kalca.add(kalca2).multiplyScalar(0.5).project(kamera);
  const gizli = katmanMi(poz) ? katmanGizle(rig, poz) : null;
  const sk = gizli ? ekranSinir(rig.kok, rig.silahGrup) : null; // kırpma katmanın kendi sınırından (yakınlaştırılmış NDC)
  try { renderer.render(sahne, kamera); } finally { if (gizli) for (const n of gizli) n.visible = true; }
  _renderSay++; _bakeSay++;
  // Yalnız içeriği kopyala: model köşelerinin piksel dikdörtgeni + 3 px pay, tuvale kırpılır.
  let sx = 0, sy = 0, sw = boyut, sh = boyut;
  if (tam !== true) {
    const kx0 = sk ? sk.minX / z : minX, kx1 = sk ? sk.maxX / z : maxX, ky0 = sk ? sk.minY / z : minY, ky1 = sk ? sk.maxY / z : maxY;
    sx = Math.floor(pxX(kx0)) - 3; sy = Math.floor(pxY(ky1)) - 3;
    sw = Math.ceil(pxX(kx1)) - sx + 3; sh = Math.ceil(pxY(ky0)) - sy + 3;
    sx = Math.max(0, Math.min(boyut - 1, sx)); sy = Math.max(0, Math.min(boyut - 1, sy));
    sw = Math.max(1, Math.min(boyut - sx, sw)); sh = Math.max(1, Math.min(boyut - sy, sh));
  }
  cv.width = sw; cv.height = sh;
  const oc = cv.getContext("2d");
  oc.clearRect(0, 0, sw, sh);
  oc.drawImage(tuval, sx, sy, sw, sh, 0, 0, sw, sh);
  const m = new THREE.Vector3(); rig.namlu.getWorldPosition(m); m.project(kamera);
  // ADM1: iki ayağın taban noktası (pişirme tuvali pikseli); oyunCiz bunu ekrana çevirip ayak kayması ölçümüne verir
  const tabanPx = (bacak) => {
    const v = tabanDunya(rig, bacak, new THREE.Vector3()); v.project(kamera); // zoom izdüşüm matrisinde zaten var: pxX/pxY'deki ikinci z çarpımı yapılmaz
    return { x: (v.x + 1) / 2 * boyut, y: (1 - v.y) / 2 * boyut };
  };
  const s = {
    canvas: cv, charKey, costumeIdx, gunKey: gunKey || "", dir, poz, nisan: !!nisan, kare, boyut,
    ayakX, altPx: yerPx, ox: sx, oy: sy, w: sw, h: sh, tabanSag: tabanPx(rig.bacakSag), tabanSol: tabanPx(rig.bacakSol),
    namluX0: (m.x + 1) / 2 * boyut - sx, namluY0: (1 - m.y) / 2 * boyut - sy, // NML1: project() zoom'u içerir; pxX'teki ikinci z çarpımı uygulanmaz
    kalcaX: (kalca.x + 1) / 2 * boyut, kalcaY: (1 - kalca.y) / 2 * boyut,
    olcek, refS: sRef, kkBoy: kk.alt - kk.ust, izH, zoom: z, // ATL1: zoom yalnız ölçümde okunur
  };
  return s;
}

// ATL1 (7 Aralık 2026, kullanıcı: "doğrudan WebGL ve atlasa başla"): atlas aracının (araclar/avci_atlas.mjs) katmanlı pişirmesi.
// Oyunun kendi canlandır/kamera/ekranSinir koduyla bir duruşu İKİ katmana ayırır: gövde (silahsız) ve silah (yalnız silah; gövde derinlik
// maskesidir: gövdenin arkasında kalan silah pikselleri boş). Oyunda iki resim üst üste basılır. katman: "govde" | "silah" | "tam" (sınama). Kamera yakınlaşması SABİT verilir
// (o.zoom): gövde ve silah, avcıdan ve silahtan bağımsız aynı piksel ölçeğinde kalır. Ölçek (izH) yalnız gövdeden türer (canlı yolda silahı
// da içeren sınır kutusundan türerdi; silahlı/silahsız aynı boy). Kırpma: alfa sınır kutusu. Dönüş: katman resmi (2D tuval) ve yerleşim ölçüleri;
// koordinatlar 'boyut' px'lik kare (tuval ortası = kök noktası) tuvalinin pikselidir.
const _katmanKapat = new THREE.MeshBasicMaterial({ colorWrite: false });
function katmanPise(charKey, costumeIdx, gunKey, dir, poz, kare, nisan, o) {
  const boyut = o.boyut || 160, sRef = o.sRef || 0.7, kk = o.kk, katman = o.katman; // katman: "govde" | "silah"
  if (!rendererGerek()) throw new Error("WebGL yok");
  const rig = rigAl(charKey, costumeIdx, gunKey);
  if (!rig) return null;
  if (aktifRig !== rig) {
    if (aktifRig) sahne.remove(aktifRig.kok);
    sahne.add(rig.kok);
    aktifRig = rig;
  }
  if (o.tepGuc !== undefined) rig.tepGuc = o.tepGuc; else delete rig.tepGuc;
  const d = bakeDurum(dir);
  const so = bakeSecenek(charKey, costumeIdx, gunKey, poz, kare, nisan);
  const kr = rig.klip ? klipRef(rig, charKey, costumeIdx, gunKey, dir, nisan, true) : null;
  canlandir(rig, d, so, 0, bakeSimdi(poz, kare));
  rig.kok.updateMatrixWorld(true);
  kamera.zoom = 1; kamera.updateProjectionMatrix(); kamera.updateMatrixWorld();
  const sn0 = ekranSinir(rig.kok, rig.silahGrup, true); // gövde sınırı (silahsız)
  const yari = Math.max(Math.abs(sn0.minX), Math.abs(sn0.maxX), Math.abs(sn0.minY), Math.abs(sn0.maxY), 1e-3);
  const z = o.zoom || Math.min(8, Math.max(0.05, 0.84 / yari)); // zoom verilmezse gövde sınırından (ölçüm)
  kamera.zoom = z; kamera.updateProjectionMatrix();
  const pxX = (vx) => (vx * z + 1) / 2 * boyut;
  const pxY = (vy) => (1 - vy * z) / 2 * boyut;
  const ustPx = pxY(sn0.maxY), altPx = pxY(sn0.minY);
  const ayak = new THREE.Vector3(); rig.kok.getWorldPosition(ayak); ayak.project(kamera);
  const ayakX = pxX(ayak.x);
  const gorunum = (kk.alt - kk.ust) * sRef * 1.06 * 0.92 * (rig.glb ? AVCI_GLB_BOY : 1);
  const uc = !!kr && !!rig.klip[poz] && (poz === "run" || poz.indexOf("ozel:") === 0);
  const yerPx = uc ? pxY(ayak.y / z + kr.yer) : pxY(yerSec(sn0, gorunum));
  const izH = kr ? Math.max(1, kr.yuk * z * boyut / 2) : Math.max(1, altPx - ustPx);
  const olcek = gorunum / izH;
  const tabanPx = (bacak) => { const v = tabanDunya(rig, bacak, new THREE.Vector3()); v.project(kamera); return { x: (v.x + 1) / 2 * boyut, y: (1 - v.y) / 2 * boyut }; };
  const nokta = (n) => { const v = n.getWorldPosition(new THREE.Vector3()); v.project(kamera); return { x: (v.x + 1) / 2 * boyut, y: (1 - v.y) / 2 * boyut }; };
  const m = nokta(rig.namlu);
  const el = nokta(rig.silahGrup);
  const tabanSag = tabanPx(rig.bacakSag), tabanSol = tabanPx(rig.bacakSol);
  // Çizim: katman tuvali G px (silah için büyük: uzun silah 160 px kareden taşabilir); piksel ölçeği aynı kalsın diye kamera kutusu G/boyut büyür
  const G = katman === "silah" || katman === "tam" ? (o.silahBoyut || 288) : boyut;
  const k0 = [kamera.left, kamera.right, kamera.top, kamera.bottom];
  const ek = G / boyut;
  kamera.left = k0[0] * ek; kamera.right = k0[1] * ek; kamera.top = k0[2] * ek; kamera.bottom = k0[3] * ek;
  kamera.updateProjectionMatrix();
  boyutAyarla(G);
  const silahMesh = new Set(); rig.silahGrup.traverse((n) => { if (n.isMesh) silahMesh.add(n); });
  const ac0 = renderer.autoClear;
  renderer.autoClear = false;
  renderer.clear(true, true, true);
  const gizli = [];
  if (katman === "tam") { // sınama: gövde + silah tek çizimde (katmanlı birleşimin gerçeği)
    renderer.render(sahne, kamera);
  } else if (katman === "govde") {
    rig.silahGrup.visible = false;
    renderer.render(sahne, kamera);
    rig.silahGrup.visible = true;
  } else {
    // 1) gövde yalnız derinlik yazar (renk yok); 2) gövde gizlenir, yalnız silah çizilir
    rig.silahGrup.visible = false;
    sahne.overrideMaterial = _katmanKapat;
    renderer.render(sahne, kamera);
    sahne.overrideMaterial = null;
    rig.silahGrup.visible = true;
    rig.kok.traverse((n) => { if (n.isMesh && n.visible && !silahMesh.has(n)) { n.visible = false; gizli.push(n); } });
    renderer.render(sahne, kamera);
    for (const n of gizli) n.visible = true;
  }
  renderer.autoClear = ac0;
  _renderSay++; _bakeSay++;
  kamera.left = k0[0]; kamera.right = k0[1]; kamera.top = k0[2]; kamera.bottom = k0[3];
  kamera.updateProjectionMatrix();
  // Alfa sınır kutusuna kırp (1 px pay)
  const tam = document.createElement("canvas"); tam.width = tam.height = G;
  const tc = tam.getContext("2d", { willReadFrequently: true });
  tc.drawImage(tuval, 0, 0);
  const px = tc.getImageData(0, 0, G, G).data;
  let x0 = G, y0 = G, x1 = -1, y1 = -1;
  for (let y = 0; y < G; y++) for (let x = 0; x < G; x++) if (px[(y * G + x) * 4 + 3] > 0) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  const fark = (G - boyut) / 2; // katman tuvali ortası = kare ortası
  const sonuc = { katman, ayakX, altPx: yerPx, izH, olcek, refS: sRef, kkBoy: kk.alt - kk.ust, tabanSag, tabanSol, namlu: m, el, zoom: z, ustPx, altSinirPx: altPx };
  if (x1 < 0) return { ...sonuc, bos: true };
  x0 = Math.max(0, x0 - 1); y0 = Math.max(0, y0 - 1); x1 = Math.min(G - 1, x1 + 1); y1 = Math.min(G - 1, y1 + 1);
  const w = x1 - x0 + 1, h = y1 - y0 + 1;
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
  cv.getContext("2d").drawImage(tam, x0, y0, w, h, 0, 0, w, h);
  return { ...sonuc, canvas: cv, ox: x0 - fark, oy: y0 - fark, w, h };
}

// Isınma kümesi: oyunda görülen bütün duruşlar; 16 yön × (yürüme 8 + boşta nişansız 4 + nişanlı 4 + ateş 2
// + YUR1 bacak katmanı 8 + üst gövde katmanı 4 (küçük resimler)) = 480. Nişanlı ve ateşli yürüyüş iki katmandan basılır.
// Sıra: önce bakılan yön ve iki yanındaki ikişer yön, o nişan durumuyla; kalanlar yön yakınlığına göre.
function isinmaBaslat(charKey, costumeIdx, gunKey, nisan, boyut, sRef, kk, dir) {
  if (_atlasAcik && atlasDurum(charKey, costumeIdx, gunKey) !== 0) return; // ATL1: atlası var (ya da yükleniyor): pişirme yok; atlasDurum çağrısı kümeyi yüklemeye başlatır
  avciGlbYukle(charKey, costumeIdx);
  if (!avciModelHazir(charKey, costumeIdx)) return; // MSH5: Meshy modeli gelmeden ısınma kurulmaz (gelince avciGlbGecis kaydı sıfırlar)
  const grup = grupYap(charKey, costumeIdx, gunKey);
  if (_isinmaBasladi.has(grup)) return;
  _isinmaBasladi.add(grup);
  const yakinDir = (d) => Math.min(Math.abs(d - dir), DIR_SAY - Math.abs(d - dir));
  const liste = [];
  const ince = yuruInce(charKey); // HRK2: yarım kareler tam karelerden sonra pişer
  const ekle = (d, poz, kn, ni, pi) => {
    for (let k = 0; k < kn; k++) liste.push({ grup, charKey, costumeIdx, gunKey, dir: d, poz, kare: k, nisan: ni, boyut, sRef, kk, pi });
  };
  for (let d = 0; d < DIR_SAY; d++) {
    ekle(d, "walk", 8, false, 0); for (const ni of [false, true]) ekle(d, "idle", 4, ni, 1); // YUR1: nişanlı yürüyüş katmanlardan
    ekle(d, "shoot", 2, true, 2); // geri tepmede nişan hep açık (pozAl)
    if (ince) for (let k = 0.5; k < 8; k++) for (const poz of ["walk", "bacak"]) liste.push({ grup, charKey, costumeIdx, gunKey, dir: d, poz, kare: k, nisan: false, boyut, sRef, kk, pi: 500 });
    ekle(d, "bacak", 8, false, 3); ekle(d, "ust", 1, true, 3); ekle(d, "ust", 1, false, 3); ekle(d, "ustA", 2, true, 3); // YUR1
  }
  const skor = (g) => {
    const dd = yakinDir(g.dir);
    if (g.poz === "shoot") return -5000 + dd * 10; // NML1: mermi doğum noktası atış duruşundan okunur; 32 duruş (16 yön × 2) en başta pişer
    return (dd > 2 ? 1000 : 0) + (g.nisan === !!nisan ? 0 : 100) + dd * 10 + g.pi;
  };
  liste.sort((a, b) => skor(a) - skor(b) || a.kare - b.kare);
  for (const g of liste) _isinmaKuyruk.push(g);
  if (!_isinmaCalisiyor) isinmaDongu();
}

// Oyunda eksik duruş görüldü: o grubun bu yön ±1 ve bu nişan durumundaki bekleyen duruşlarını kuyruğun başına al.
// DON2: eksik duruş görülen HER karede çağrılır (ısınma sürerken oyuncu ve bot için kare başına iki kez). Eskiden her
// çağrıda yüzlerce elemanlı iki yeni dizi kuruluyordu (kare başına ~22 KB çöp, sık çöp toplama). Şimdi sıra zaten
// doğruysa hiçbir şey yapılmaz; değilse kalıcı tek yardımcı dizi kullanılır. Sonuç sırası eskisiyle aynıdır (kararlı).
const _oneAlYedek = [];
function isinmaOneAl(grup, dir, nisan) {
  const K = _isinmaKuyruk, n = K.length;
  if (!n) return;
  const ni = !!nisan;
  let onSay = 0, sirali = true;
  for (let i = 0; i < n; i++) {
    const g = K[i];
    const dd = Math.min(Math.abs(g.dir - dir), DIR_SAY - Math.abs(g.dir - dir));
    if (g.grup === grup && dd <= 1 && g.nisan === ni) { if (i !== onSay) sirali = false; onSay++; }
  }
  if (!onSay || sirali) return; // öne alınacak yok ya da hepsi zaten başta
  // Öndekiler T[0..onSay), kalanlar T[onSay..n): tek yardımcı dizi, boyu küçültülmez (küçültmek belleği bırakıp yeniden ayırtır)
  const T = _oneAlYedek;
  let a = 0, b = onSay;
  for (let i = 0; i < n; i++) {
    const g = K[i];
    const dd = Math.min(Math.abs(g.dir - dir), DIR_SAY - Math.abs(g.dir - dir));
    if (g.grup === grup && dd <= 1 && g.nisan === ni) T[a++] = g; else T[b++] = g;
  }
  for (let i = 0; i < n; i++) K[i] = T[i];
}

// Rol (oyuncu/bot) bir gruba geçer: grup korunur ve ısınır; eski grubun koruması kalkar, bekleyen ısınması silinir.
function rolAta(rol, charKey, costumeIdx, gunKey, boyut, sRef, kk, dir, nisan) {
  const grup = grupYap(charKey, costumeIdx, gunKey);
  const eski = _rolGrup[rol];
  if (eski !== grup) {
    _rolGrup[rol] = grup;
    if (eski && !korunan(eski)) {
      _isinmaBasladi.delete(eski);
      for (let i = _isinmaKuyruk.length - 1; i >= 0; i--) if (_isinmaKuyruk[i].grup === eski) _isinmaKuyruk.splice(i, 1);
    }
  }
  isinmaBaslat(charKey, costumeIdx, gunKey, nisan, boyut, sRef, kk, dir);
}

// Oyun dışı: menü, duraklatma, bölüm geçişinin perdesi ve başlık kartı. Avcı ekranda yokken ısınma kare başına
// birden çok duruş pişirir; oyun içinde UC3K: oyun karesinde değil boş zamanda (requestIdleCallback, bostaPisir).
function oyunDisi() {
  const g = typeof game !== "undefined" ? game : null;
  if (!g || !g.running || g.paused || g.levelTransitioning) return true;
  const s = g.gec1;
  return !!(s && s.aktif && s.asama !== "kutlama" && s.asama !== "portal");
}

// UC3K: boş zaman bütçesine sığan güncel duruşları pişir.
function bostaPisir(son) {
  _bostaBekliyor = false;
  if (!hazir || kapali || oyunDisi()) return;
  if (_hafif && performance.now() - _sonBakeMs < HAFIF_ARALIK[_hafifSeviye]) return;
  // SLH4: açlık önlemi. Ağır modelde (Meshy) tahmin boş zaman payını hep aşınca oyun boyunca hiçbir duruş pişmiyordu (avcı tek
  // duruşta kalıyor, uzak oyuncular pişmiyordu). BOSTA_ACLIK_MS boyunca pişirme olmadıysa bu çağrıda pay yetmese de bir duruş pişer.
  let acIzin = !_hafif && performance.now() - _sonBakeMs >= BOSTA_ACLIK_MS;
  while (_isinmaKuyruk.length && (son.timeRemaining() >= _pisirmeTahminMs || acIzin)) {
    const simdi = performance.now();
    const ilk = _isinmaKuyruk.findIndex((g) => simdi - (_grupCizim.get(g.grup) || -1e9) < 2000);
    if (ilk < 0) break;
    const g = _isinmaKuyruk.splice(ilk, 1)[0];
    const anahtar = anahtarYap(g.charKey, g.costumeIdx, g.gunKey, g.dir, g.poz, g.nisan, g.kare, g.boyut);
    if (_onbellek.has(anahtar)) continue;
    const bas = performance.now();
    try {
      const s = modelPise(g.charKey, g.costumeIdx, g.gunKey, g.dir, g.poz, g.kare, g.nisan, g.boyut, g.sRef, g.kk);
      onbellekKoy(anahtar, s);
      pisirmeOlc(performance.now() - bas);
      _isinmaBakeSay++;
      _bostaBakeSay++;
      acIzin = false;
      _sonBakeMs = performance.now();
      if (_hafif) break;
    } catch (_) { /* UC3K: sessiz */ }
  }
}

// ONY1 (7 Aralık 2026, kullanıcı: "Brawl Stars gibi": oyun ortasında pişirme olmasın). Bölümün parçalı kurulumunun son adımı
// (game.js avciTamIsitAdim; oyun karesi henüz dönmüyor, ekranda yükleme göstergesi) ısınma kuyruğunu buradan boşaltır: çağrı
// başına en çok butceMs pişirir, kalan duruş sayısını döndürür. Ölçüm (CPU 4x, 3 dk 🤖): oyun başında kuyrukta kalan 416 duruş
// oyun boyunca boş zamanda pişiyordu (pişirme başına ana iş parçacığında GPU beklemeli 60-250 ms görev). Tahmin (pisirmeOlc)
// beslenmez: yükleme pişirmeleri art arda ve soğuk olabilir, oyun içi bütçeyi oynatmasın. Önbellek sınırı ve tahliye aynıdır.
let _yuklemeBakeSay = 0;
function yuklemePisir(butceMs) {
  if (!hazir || kapali) return 0;
  if (_atlasAcik && !_isinmaKuyruk.length) return atlasBekleyen(); // ATL1: pişirilecek duruş yok; atlas sayfaları inene dek yükleme göstergesi sürer
  const bas = performance.now();
  while (_isinmaKuyruk.length) {
    const g = _isinmaKuyruk[0];
    const anahtar = anahtarYap(g.charKey, g.costumeIdx, g.gunKey, g.dir, g.poz, g.nisan, g.kare, g.boyut);
    if (_onbellek.has(anahtar)) { _isinmaKuyruk.shift(); continue; }
    if (performance.now() - bas >= butceMs) break;
    // AKC1 ile aynı: iskelet kurulumu ve gölgelendirici derlemesi pişirmeden ayrı çağrılarda (tek adım uzamasın)
    let soguk = -1;
    try { soguk = isinmaSogukAdim(g); } catch (_) { soguk = -1; }
    if (soguk >= 0) break;
    _isinmaKuyruk.shift();
    try {
      const s = modelPise(g.charKey, g.costumeIdx, g.gunKey, g.dir, g.poz, g.kare, g.nisan, g.boyut, g.sRef, g.kk);
      onbellekKoy(anahtar, s);
      _isinmaBakeSay++;
      _yuklemeBakeSay++;
    } catch (_) { /* sessiz: pişmeyen duruşu oyun isteğe bağlı pişirir */ }
  }
  return _isinmaKuyruk.length + (_atlasAcik ? atlasBekleyen() : 0);
}

function isinmaDongu() {
  if (!_isinmaKuyruk.length) { _isinmaCalisiyor = false; return; }
  _isinmaCalisiyor = true;
  requestAnimationFrame(() => {
    if (!hazir || kapali) { _isinmaKuyruk.length = 0; _isinmaCalisiyor = false; return; }
    // Önbellekte olanlar kare harcamadan atlanır.
    while (_isinmaKuyruk.length) {
      const g = _isinmaKuyruk[0];
      if (!_onbellek.has(anahtarYap(g.charKey, g.costumeIdx, g.gunKey, g.dir, g.poz, g.nisan, g.kare, g.boyut))) break;
      _isinmaKuyruk.shift();
    }
    if (!_isinmaKuyruk.length) { _isinmaCalisiyor = false; return; }
    const disarda = oyunDisi();
    if (!disarda) {
      if (typeof requestIdleCallback === "function") {
        if (!_bostaBekliyor) { _bostaBekliyor = true; requestIdleCallback(bostaPisir, { timeout: BOSTA_ACLIK_MS }); } // SLH4: boş an hiç gelmese de çağrılır
        isinmaDongu(); return;
      }
      if (_hafif) {
        if (performance.now() - _sonBakeMs < HAFIF_ARALIK[_hafifSeviye]) { isinmaDongu(); return; }
      } else {
        if (_sonKareMs > 12) { isinmaDongu(); return; } // kare yavaşsa bu karede pişirme, sonraya bırak
        if (performance.now() - _sonBakeMs < 8) { isinmaDongu(); return; } // aynı karede ikinci pişirme olmasın
      }
    }
    // Oyun içinde yalnız oyunda son 2 sn'de çizilmiş grupların duruşları (ör. bot yoksa onunki oyun dışını bekler).
    let ilk = 0;
    if (!disarda) {
      const simdi = performance.now();
      ilk = _isinmaKuyruk.findIndex((g) => simdi - (_grupCizim.get(g.grup) || -1e9) < 2000);
      if (ilk < 0) { isinmaDongu(); return; }
    }
    if (disarda) {
      const simdi0 = performance.now();
      if (simdi0 < _isinmaSonraki) { isinmaDongu(); return; } // AKC1: önceki pişirmenin payı bitene kadar sus
      // AKC1: OYNA'dan sonraki ilk 1,5 oyun saniyesinde (bölüm perdesi dahil) ısınma pişirmez: gereken duruşu oyunCiz
      // zaten ilk görünüşte pişirir, bölüm kurulumu ve ilk kareler kimseyle yarışmaz.
      const gg = typeof game !== "undefined" ? game : null;
      if (gg && gg.running && !gg.paused && (gg.oynananSure || 0) < 1.5) { isinmaDongu(); return; }
      let soguk = -1;
      try { soguk = isinmaSogukAdim(_isinmaKuyruk[0]); } catch (_) { soguk = -1; }
      if (soguk >= 0) {
        _isinmaSonraki = performance.now() + soguk * (ISINMA_KARE_MS / ISINMA_BUTCE_MS - 1);
        isinmaDongu(); return;
      }
    }
    const bas = performance.now();
    do {
      const g = _isinmaKuyruk.splice(ilk, 1)[0];
      ilk = 0;
      const anahtar = anahtarYap(g.charKey, g.costumeIdx, g.gunKey, g.dir, g.poz, g.nisan, g.kare, g.boyut);
      if (!_onbellek.has(anahtar)) {
        const hafifBas = performance.now();
        try {
          const s = modelPise(g.charKey, g.costumeIdx, g.gunKey, g.dir, g.poz, g.kare, g.nisan, g.boyut, g.sRef, g.kk);
          onbellekKoy(anahtar, s);
          pisirmeOlc(performance.now() - hafifBas);
          _isinmaBakeSay++;
        } catch (_) { /* sessiz: ısınma başarısızsa oyun isteğe bağlı pişirir */ }
        if (_hafif && !disarda) _kareUcMs += performance.now() - hafifBas;
      }
    } while (disarda && _isinmaKuyruk.length && performance.now() - bas + _pisirmeTahminMs <= ISINMA_BUTCE_MS);
    if (disarda) _isinmaSonraki = performance.now() + (performance.now() - bas) * (ISINMA_KARE_MS / ISINMA_BUTCE_MS - 1);
    // Oyun karesindeki pişirme sayılır (oyunCiz aynı karede ikinciyi pişirmesin); oyun dışı pişirme oyunCiz'i etkilemez.
    if (!disarda) _sonBakeMs = performance.now();
    isinmaDongu();
  });
}

// Menüde seçili avcı (ve tek kişilikte bot) değişince ısınma oyun başlamadan menüde başlar. karakterKodKutusu burada
// çağrılmaz (ilk ölçümü erkene alıp yüklenen resme göre değiştirmesin); hazırsa onun değeri, yoksa varsayılan kutu
// kullanılır, basarken boy o anki kutuya göre düzeltilir (bas).
let _menuImza = "";
function menuIsinma() {
  setTimeout(menuIsinma, 500);
  if (!hazir || kapali || !oyunDisi()) return;
  const sv = typeof save !== "undefined" ? save : null;
  if (!sv || !sv.selectedChar) return;
  const ch = sv.selectedChar;
  const ci = (sv.selectedCostume && sv.selectedCostume[ch]) || 0;
  const zr = typeof avciZirhGorunumAnahtari === "function" ? (avciZirhGorunumAnahtari(ch) || "") : ""; // AZR2: giyili zırh da ısınır
  const gun = (typeof equippedGun === "function" ? (equippedGun() || "") : "") + (/^[a-z0-9-]{1,40}$/.test(zr) ? "@" + zr : "");
  const cevrim = cevrimici();
  const imza = `${ch}|${ci}|${gun}|${cevrim ? 1 : 0}`;
  // Seçim aynı olsa da GLB (silah/avcı) geç inip grubun pişmiş duruşlarını ve ısınma kaydını sildiyse (glbDegistir, avciGlbGecis)
  // ısınma menüde yeniden başlar; yoksa atılan duruşlar oyun sırasında pişerdi (pis1: 60 sn'de 9 pişirme)
  const isinmis = _atlasAcik && atlasDurum(ch, ci, gun) === 2 && (cevrim || atlasDurum("bot", 0, "") === 2) // ATL1: atlastan geliyor
    || _isinmaBasladi.has(grupYap(ch, ci, gun)) && (cevrim || _isinmaBasladi.has(grupYap("bot", 0, "")));
  if (imza === _menuImza && isinmis) return;
  _menuImza = imza;
  const kutu = (c, i) => (typeof _karKutu !== "undefined" && _karKutu && _karKutu[`${c}|${i}`]) || { ust: -40, alt: 46 };
  const dir = dirAl(0.5); // oyun başında avcı bu yöne bakar (ciz: açı yoksa 0,5)
  rolAta("ben", ch, ci, gun, 160, 0.7, kutu(ch, ci), dir, false);
  if (!cevrim) rolAta("bot", "bot", 0, "", 160, 0.62, kutu("bot", 0), dir, false);
}

// UC3K: eksik duruşu yinelemeden ısınma kuyruğuna al.
function hafifIste(charKey, costumeIdx, gunKey, dir, poz, kare, nisan, boyut, sRef, kk) {
  if (!avciModelHazir(charKey, costumeIdx)) return;
  const grup = grupYap(charKey, costumeIdx, gunKey);
  if (_onbellek.has(anahtarYap(charKey, costumeIdx, gunKey, dir, poz, nisan, kare, boyut))) return;
  if (_isinmaKuyruk.some((g) => g.grup === grup && g.dir === dir && g.poz === poz && g.kare === kare && g.nisan === !!nisan && g.boyut === boyut)) return;
  _isinmaKuyruk.unshift({ grup, charKey, costumeIdx, gunKey, dir, poz, kare, nisan: !!nisan, boyut, sRef, kk, pi: 0 });
  if (!_isinmaCalisiyor) isinmaDongu();
}

// UC3K: kareye sığarsa veya ilk görünüşte pişir; yoksa yakın duruşu bas, eksiği boş zamana bırak.
// Yürüme fazı -> 0..8 (0 = sağ ayak adımının ortası)
// HRK2: pişmiş yürüyüşte adım döngüsü 8 yerine 16 resim (yarım kareler: 0, 0.5, 1 ... 7.5). Örnek aşaması: yalnız YURU_INCE içindeki avcılar.
const YURU_INCE = { kinkin: 1 };
function yuruInce(charKey) { return !!YURU_INCE[charKey] && typeof hrkAcikMi === "function" && hrkAcikMi(charKey); }
function yuruKare(charKey, kf) { const n = yuruInce(charKey) ? 2 : 1; return (Math.round(kf * n) / n) % 8; }
function yuruKf(faz) { const kf = (faz || 0) * 12 / (Math.PI * 2) * 8; return kf - Math.floor(kf / 8) * 8; }
function katmanAl(charKey, costumeIdx, gunKey, dir, poz, kare, nisan, boyut, sRef, kk, pisir) {
  const anahtar = anahtarYap(charKey, costumeIdx, gunKey, dir, poz, nisan, kare, boyut);
  let s = onbellekAl(anahtar);
  if (s) return s;
  const kareBos = _sonBakeKare !== _kareSayac || performance.now() - _sonKareBittiMs > 100;
  if (pisir && kareBos && performance.now() - _sonBakeMs > 30 && Math.max(0, _sonKareMs) + _pisirmeTahminMs <= KARE_BUTCE_MS) {
    const bas = performance.now();
    s = modelPise(charKey, costumeIdx, gunKey, dir, poz, kare, nisan, boyut, sRef, kk);
    onbellekKoy(anahtar, s);
    pisirmeOlc(performance.now() - bas);
    _oyunBakeSay++; _sonBakeKare = _kareSayac; _sonBakeMs = performance.now();
    return s;
  }
  hafifIste(charKey, costumeIdx, gunKey, dir, poz, kare, nisan, boyut, sRef, kk);
  // Yakını: aynı katmanın ±1 yön ve ±1 karesi (ayak kilidi yerini düzeltir)
  for (const [dd, dk] of [[0, 0.5], [0, 7.5], [0, 1], [0, 7], [1, 0], [15, 0], [1, 1], [15, 7]]) {
    if (dk && poz !== "bacak") continue;
    s = _onbellek.get(anahtarYap(charKey, costumeIdx, gunKey, (dir + dd) % DIR_SAY, poz, nisan, dk ? (kare + dk) % 8 : kare, boyut));
    if (s) return s;
  }
  return null;
}
function katmanliCiz(ctx, secenek, charKey, costumeIdx, gunKey, size, x, y, kk, d, dir, nisan, rec, boyut, sRef, hafif, kimlik) {
  const f = admCoz(secenek, d.aci, size, 1), dirB = dirAl(f.bacAci);
  const ayri = Math.min(Math.abs(dirB - dir), DIR_SAY - Math.abs(dirB - dir));
  if (!(rec > 0.05) && !nisan && ayri < 2) return false;
  const uKare = rec > 0.05 ? (rec > 0.8 ? 1 : 0) : 0, uPoz = rec > 0.05 ? "ustA" : "ust", uNisan = rec > 0.05 || !!nisan;
  const kf = yuruKf(secenek.walkPhase), kare = yuruKare(charKey, kf);
  // Isınma kaydı yalnız bu yoldan geçen avcıda da başlasın
  if (kimlik === "ben" || kimlik === "bot") rolAta(kimlik, charKey, costumeIdx, gunKey, boyut, sRef, kk, dir, uNisan);
  const B = katmanAl(charKey, costumeIdx, gunKey, dirB, "bacak", kare, false, boyut, sRef, kk, !hafif);
  const U = katmanAl(charKey, costumeIdx, gunKey, dir, uPoz, uKare, uNisan, boyut, sRef, kk, !hafif);
  const b = B && U ? adimBilgi(charKey, costumeIdx, gunKey, size, B.dir, false) : null;
  if (!b) return false; // katman hazır değil: eski tek resimli yol
  const kkBoy = kk.alt - kk.ust, oran = sRef / U.refS;
  const oU = (U.kkBoy === kkBoy ? U.olcek : (kkBoy * U.refS * 1.06 * 0.92 * AVCI_GLB_BOY) / U.izH) * oran, oB = oU * U.zoom / B.zoom; // iki katman aynı model ölçeğinde
  const y0 = y + kk.alt * sRef;
  let bx = x - B.ayakX * oB, by = y0 - B.altPx * oB;
  const A = [{ x: bx + B.tabanSag.x * oB - x, y: by + B.tabanSag.y * oB - y0 }, { x: bx + B.tabanSol.x * oB - x, y: by + B.tabanSol.y * oB - y0 }];
  const F = secenek.adm ? f : { fx: f.fx * b.uz, fy: f.fy * b.uz };
  const g = ayakKilit(kf, A, b.n, F.fx, F.fy, size * 0.1);
  bx += g.x; by += g.y;
  const ux = bx + B.kalcaX * oB - U.kalcaX * oU, uy = by + B.kalcaY * oB - U.kalcaY * oU;
  ctx.drawImage(B.canvas, bx + B.ox * oB, by + B.oy * oB, B.w * oB, B.h * oB);
  ctx.drawImage(U.canvas, ux + U.ox * oU, uy + U.oy * oU, U.w * oU, U.h * oU);
  namluYaz(ctx, d, ux + (U.ox + U.namluX0) * oU, uy + (U.oy + U.namluY0) * oU);
  d.kay = { x: ux - (x - U.ayakX * oU), y: uy - (y0 - U.altPx * oU) };
  d.ayakSag = { x: bx + B.tabanSag.x * oB, y: by + B.tabanSag.y * oB };
  d.ayakSol = { x: bx + B.tabanSol.x * oB, y: by + B.tabanSol.y * oB };
  d.sonKareNo = B.kare; d.sonPoz = "walk"; d.sonDirNo = B.dir; d.istenenKare = kare; d.istenenDir = dirB; d.sonEski = false;
  _katmanCizSay++;
  return true;
}
let _katmanCizSay = 0;
function oyunCiz(ctx, secenek, charKey, costumeIdx, size, x, y, kk, d, simdi) {
  if (!_ilkOyunCizMs) _ilkOyunCizMs = performance.now();
  const hafif = _hafif || !!secenek.sadeceOnbellek;
  const gunKey = secenek.gunKey || "";
  const boyut = 160; // eski canlı yolun oyun boyutu: 2x ekranda keskin kalır
  const kim0 = secenek.kimlik || "";
  const cevrimde = cevrimici();
  if (cevrimde && _rolGrup.bot) _rolGrup.bot = null; // çevrimiçinde bot yok: menüde ısınmış bot grubu korunmaz
  if (kim0 === "ben" || kim0 === "bot" || cevrimde) {
    _grupCizim.set(grupYap(charKey, costumeIdx, gunKey), performance.now());
  }
  secenek.pismis = !_atlasAcik;
  const { poz, nisan, rec } = pozAl(secenek);
  const dir = dirAl(d.aci);
  const kare = kareAl(poz, secenek, rec, simdi);
  const anahtar = anahtarYap(charKey, costumeIdx, gunKey, dir, poz, nisan, kare, boyut);
  const sRef = size / 100;
  d.sSon = { charKey, costumeIdx, gunKey, sRef, kk, boyut, ms: simdi }; // NML1: namluAtis bu avcının son çizim bilgisini kullanır
  // Sınama için: önbelleksiz canlı kare (kırpılmamış tam tuval) aynı konuma basılır.
  if (secenek._canli) {
    const c = modelPise(charKey, costumeIdx, gunKey, dir, poz, kare, nisan, boyut, sRef, kk, true);
    const oran = sRef / c.refS, olcek = c.olcek * oran;
    const dx = x - c.ayakX * olcek, dy = y + kk.alt * sRef - c.altPx * olcek;
    ctx.drawImage(c.canvas, dx, dy, c.boyut * olcek, c.boyut * olcek);
    namluYaz(ctx, d, dx + c.namluX0 * olcek, dy + c.namluY0 * olcek);
    return true;
  }
  const kkBoy = kk.alt - kk.ust;
  const bas = (s, eski) => {
    const oran = sRef / s.refS;
    // Isınmada kutu henüz ölçülmemişse varsayılan kutuyla pişirildi: ölçek o anki kutuyla modelPise'ın formülünden,
    // aynı işlem sırasıyla yeniden kurulur (o kutuyla pişirilmiş gibi; kayan nokta farkı örneklemeyi kaydırmasın).
    if (s.kkBoy !== kkBoy) _kutuDuzeltSay++;
    const olcek = (s.kkBoy === kkBoy ? s.olcek : (kkBoy * s.refS * 1.06 * 0.92) / s.izH) * oran;
    let dx = x - s.ayakX * olcek;
    let dy = y + kk.alt * sRef - s.altPx * olcek;
    // ADM1/YUR1 ayak kilidi: pişmiş karenin yerdeki ayağı, gövdenin gittiği yola göre durması gereken noktaya oturtulur
    d.kay = null;
    if (s.poz === "walk" && poz === "walk" && s.tabanSag && s.tabanSol) {
      const b = adimBilgi(charKey, costumeIdx, gunKey, size, s.dir, s.nisan);
      if (b) {
        const y0 = y + kk.alt * sRef;
        const A = [{ x: dx + s.tabanSag.x * olcek - x, y: dy + s.tabanSag.y * olcek - y0 }, { x: dx + s.tabanSol.x * olcek - x, y: dy + s.tabanSol.y * olcek - y0 }];
        const f = admCoz(secenek, d.aci, size, b.uz), g = ayakKilit(yuruKf(secenek.walkPhase), A, b.n, f.fx, f.fy, size * 0.1);
        dx += g.x; dy += g.y; d.kay = { x: g.x, y: g.y };
      }
    }
    if (s.atlas) { // ATL1: gövde katmanı, üstüne silah katmanı (aynı çizim noktası ve ölçek); 9 bağımsız değişkenli drawImage (sayfa dikdörtgeni)
      ctx.drawImage(s.gBmp, s.gx, s.gy, s.gw, s.gh, dx + s.gox * olcek, dy + s.goy * olcek, s.gw * olcek, s.gh * olcek);
      if (s.sBmp) ctx.drawImage(s.sBmp, s.sx, s.sy, s.sw, s.sh, dx + s.sox * olcek, dy + s.soy * olcek, s.sw * olcek, s.sh * olcek);
    } else ctx.drawImage(s.canvas, dx + s.ox * olcek, dy + s.oy * olcek, s.w * olcek, s.h * olcek);
    namluYaz(ctx, d, dx + (s.ox + s.namluX0) * olcek, dy + (s.oy + s.namluY0) * olcek);
    // ADM1: taban noktaları ctx koordinatında (ölçüm; yalnız kare başına 4 çarpım)
    d.ayakSag = s.tabanSag ? { x: dx + s.tabanSag.x * olcek, y: dy + s.tabanSag.y * olcek } : null;
    d.ayakSol = s.tabanSol ? { x: dx + s.tabanSol.x * olcek, y: dy + s.tabanSol.y * olcek } : null;
    d.sonKareNo = s.kare; d.sonPoz = s.poz; d.sonDirNo = s.dir; d.istenenKare = kare; d.istenenDir = dir;
    d.sonEski = !!eski; // eski modelin yedeği: istenen duruş henüz pişmedi (ayaklar().tam yanlış)
  };
  // YUR1: yürürken ateş ya da gidişten 45° ve daha ayrı bakış: bacaklar gidiş yönünde, gövde nişanda (iki katman)
  if (!_atlasAcik && !secenek.ozel && !secenek.kosuyor && (secenek.walkPhase || 0) > 0 && katmanliCiz(ctx, secenek, charKey, costumeIdx, gunKey, size, x, y, kk, d, dir, nisan, rec, boyut, sRef, hafif, kim0)) return true;
  if (_atlasAcik) {
    // ATL1: atlası olan duruş atlastan basılır (pişirme, çizici ve GLB yok). 1: atlas ya da sayfaları yükleniyor (çağıran durağan Meshy karesini çizer);
    // 0: bu (model, silah, duruş) atlasta yok: eski canlı pişirme (GLB ve çizici o zaman yüklenir).
    const A = atlasBak(charKey, costumeIdx, gunKey, dir, poz, nisan, kare, kkBoy, sRef);
    if (A === 1) return false;
    if (A) { _atlasCizSay++; bas(A); return true; }
    avciGlbYukle(charKey, costumeIdx);
    if (!avciModelHazir(charKey, costumeIdx)) return false;
    _atlasYedekSay++;
  }
  let s = onbellekAl(anahtar);
  if (s) { bas(s); return true; }

  // Ilk görünüşte/oyun kimliğinde arka planda en çok gereken duruşları pişir.
  const kimlik = secenek.kimlik || "";
  const oyunKimligi = kimlik === "ben" || kimlik === "bot" || cevrimde;
  if (kimlik === "ben" || kimlik === "bot") rolAta(kimlik, charKey, costumeIdx, gunKey, boyut, sRef, kk, dir, nisan);
  // Uzak oyuncu (çevrimiçi) ısınmaz: oyun dışı zaman yok, oyun karesinde önceden pişirmek kullanılmayan duruşlarla yer
  // doldurur (ölçüm: 60 sn'de 1290 pişirme ve süren tahliye; ısınmasız 823 ve tahliye yok). Gördüğü duruş isteğe bağlı
  // pişer ve son 5 sn'de çizildiği sürece korunur.
  if (oyunKimligi) isinmaOneAl(grupYap(charKey, costumeIdx, gunKey), dir, nisan);

  // Son 30 ms içinde pişirme olduysa hemen yenisini pişirme; aynı duruşun ±1 yönlü resmi varsa onu bas.
  if (performance.now() - _sonBakeMs <= 30) {
    let enIyi = null, enIyiDd = Infinity;
    for (const v of _onbellek.values()) {
      if (v.charKey !== charKey || v.costumeIdx !== costumeIdx || v.gunKey !== gunKey || v.boyut !== boyut || v.poz !== poz) continue;
      if (v.nisan !== !!nisan || v.kare !== kare) continue;
      const dd = Math.min(Math.abs(v.dir - dir), DIR_SAY - Math.abs(v.dir - dir));
      if (dd <= 1 && dd < enIyiDd) { enIyiDd = dd; enIyi = v; }
    }
    if (enIyi) { bas(enIyi); return true; }
  }

  const buKareKullanildi = _sonBakeKare === _kareSayac && performance.now() - _sonKareBittiMs <= 100;
  // UC3K: kare bütçesi oyun avcılarına (ben, bot, çevrimiçi) uygulanır; başka kimlikler (sınama) bugünkü gibi pişirir.
  if (!hafif && !buKareKullanildi && (!oyunKimligi || Math.max(0, _sonKareMs) + _pisirmeTahminMs <= KARE_BUTCE_MS)) {
    const pisirmeBas = performance.now();
    s = modelPise(charKey, costumeIdx, gunKey, dir, poz, kare, nisan, boyut, sRef, kk);
    onbellekKoy(anahtar, s);
    pisirmeOlc(performance.now() - pisirmeBas);
    _oyunBakeSay++;
    _sonBakeKare = _kareSayac;
    _sonBakeMs = performance.now();
    bas(s);
    return true;
  }
  // UC3K: her kipte yakın duruşu bas, eksik duruşu kuyruğa al.
  s = yakinOnbellek(charKey, costumeIdx, gunKey, dir, poz, kare, boyut);
  if (s) {
    hafifIste(charKey, costumeIdx, gunKey, dir, poz, kare, nisan, boyut, sRef, kk);
    bas(s);
    return true;
  }
  // SLH4: model az önce değişti (tembel GLB) ve bu karede pişirilemiyor: yeni modelin hiç duruşu yoksa, yeni duruş boş
  // zamanda pişene kadar eski modelin duruşu basılır (oyun karesinde zorunlu ağır pişirme yerine)
  if (_eskiOnb.size) {
    eskiSupur(performance.now());
    const e = _eskiOnb.get(anahtar) || yakinOnbellek(charKey, costumeIdx, gunKey, dir, poz, kare, boyut, _eskiOnb);
    if (e) { hafifIste(charKey, costumeIdx, gunKey, dir, poz, kare, nisan, boyut, sRef, kk); bas(e, true); return true; }
  }
  // UC3K: grubun hiç duruşu yoksa ilk görünüşte bir kez pişir.
  const pisirmeBas = performance.now();
  s = modelPise(charKey, costumeIdx, gunKey, dir, poz, kare, nisan, boyut, sRef, kk);
  onbellekKoy(anahtar, s);
  pisirmeOlc(performance.now() - pisirmeBas);
  _oyunBakeSay++;
  _sonBakeKare = _kareSayac;
  _sonBakeMs = performance.now();
  bas(s);
  return true;
}

// 2D ctx'e çizer: ayaklar (x, y + kk.alt*s), boy (kk.alt-kk.ust)*s*1.06. Çizdiyse true.
// Oyun avcıları pişmiş duruş önbelleğinden basılır; önizlemeler eski canlı yolu (en çok 20 fps) kullanır.
function ciz(ctx, o) {
  if (!hazir || kapali) return false;
  const secenek = o || {};
  const charKey = secenek.charKey || "kinkin";
  let costumeIdx = secenek.costumeIdx || 0;
  if (charKey === "bot" && secenek.ulke) costumeIdx = ulkeBotNo(secenek.ulke) || costumeIdx; // KAR3: Dünya Turu botu
  // AZR2: giyili zırh (secenek.zirh) iç anahtarlarda silah alanına "@<zırh>" olarak eklenir; bot zırh giymez
  if (charKey !== "bot" && typeof secenek.zirh === "string" && /^[a-z0-9-]{1,40}$/.test(secenek.zirh) && String(secenek.gunKey || "").indexOf("@") < 0) {
    secenek.gunKey = (secenek.gunKey || "") + "@" + secenek.zirh;
  }
  // ATL1: oyun avcıları atlastan çizilebilir: GLB'yi atlas yoksa oyunCiz yükler (önizleme canlı yolda GLB ister)
  if (!(_atlasAcik && (secenek.kimlik || "onizleme").indexOf("onizleme") !== 0)) {
    avciGlbYukle(charKey, costumeIdx);
    if (!avciModelHazir(charKey, costumeIdx)) return false; // MSH5: Meshy modeli yüklenene dek çağıran durağan Meshy karesini çizer
  }
  const size = Number.isFinite(secenek.size) ? secenek.size : 70;
  const s = size / 100;
  const x = secenek.x || 0, y = secenek.y || 0;
  const kk = (typeof window.karakterKodKutusu === "function" && window.karakterKodKutusu(charKey, charKey === "bot" ? 0 : costumeIdx))
    || { ust: -40, alt: 46 };
  const kimlik = secenek.kimlik || "onizleme";
  const onizleme = kimlik.indexOf("onizleme") === 0;
  const d = durumAl(kimlik);
  const simdi = performance.now();
  const dt = d.son ? Math.min(0.12, Math.max(0, (simdi - d.son) / 1000)) : 0;
  d.son = simdi;
  if (!onizleme) { // TPM2: atış anı (geri tepme sıçraması) algılanır; ani geri yatma kısa, yarı yatmadan toparlanma daha uzun sürer
    const rg = Math.max(0, Math.min(1, secenek.shootRecoil || 0));
    if (rg > (d.tepRec || 0) + 0.3) { if (d.tepT0) d.atisAra = simdi - d.tepT0; d.tepT0 = simdi; } // OKC1: atış aralığı (ok yerleştirme hızı)
    d.tepRec = rg;
    const tt = d.tepT0 ? simdi - d.tepT0 : Infinity;
    const ts = tepmeSureleri(zirhAyir(secenek.gunKey).gun); // AZR2
    if (charKey !== "bot" && !zirhAyir(secenek.gunKey).gun) { // OKC1, ATS1: kendi silahında bırakış / savurma ve toparlanma gözle seçilecek kadar sürer
      const ara = Math.max(260, Math.min(560, d.atisAra || 560));
      ts.ani = Math.round(ara * 0.15); ts.toplan = Math.round(ara * 0.6);
    }
    if (tt < ts.ani) secenek.shootRecoil = 1;
    else if (tt < ts.toplan && rg <= 0.8) secenek.shootRecoil = Math.max(rg, 0.45); // yalnız uzatır: gerçek tepme hiç kısalmaz
  }
  const hedefAci = (secenek.aci === null || secenek.aci === undefined) ? 0.5 : secenek.aci;
  if (d.aci === null || dt === 0) d.aci = hedefAci; // ilk kare / aynı anda ikinci çizim: yumuşatma yok
  else {
    const fark = aciFarki(hedefAci - d.aci);
    d.aci += donusYumusak(fark, dt); // KTR1
  }
  // AKI2 (kullanıcı, 19 Ara 2026: "yürüyüş Brawl Stars'taki gibi daha düzgün olmalı"; "dururken poza geçsin, geçiş anlaşılmasın"):
  // oyuncunun kendi avcısı ("ben") pişmiş 8 kareli/16 yönlü sprite yerine her karede canlı çizilir: yürüyüş fazı, dönüş açısı ve
  // duruş geçişleri sürekli. Kare süresi uzarsa (UC3K hafif kip) ya da atlas açıksa eski pişmiş yola döner. Öteki avcılar pişmiş kalır.
  const canliBen = !onizleme && (kimlik === "ben" || !!secenek._canliCok) && canliBenAcik(charKey, simdi) && !_hafif && !_atlasAcik && !secenek.sadeceOnbellek && !secenek._canli;
  const bekBu = onizleme || canliBen ? null : bekleCanliMi(charKey, secenek, kimlik, d, simdi); // BKL1: telefonda, çevrimiçinde ve öbür avcılarda da
  const bekIlk = !!bekBu && d.bekAd !== bekBu.ad; // hareketin ilk karesi: eklemler duran sprite'ın yerinden başlar
  d.bekAd = bekBu ? bekBu.ad : null;
  // NML3 (29 Ara 2026): canlı çizilen kendi avcımızda sSon yazılmıyordu; namluAtis null dönüyor, mermi durağan karenin sabit noktasından
  // doğuyordu (12 avcıda çizilen uçtan 5-57 px uzak). Atış duruşları (16 yön) model değişince boş zamanda pişer; yalnız namlu ucu okunur.
  if (canliBen) {
    const gk = secenek.gunKey || "", e = d.sSon;
    _grupCizim.set(grupYap(charKey, costumeIdx, gk), simdi); // ısınma kuyruğu yalnız çizilen grubu pişirir
    if (!e || !e.canli || e.charKey !== charKey || e.costumeIdx !== costumeIdx || e.gunKey !== gk || !e.sirada) {
      const hazirMi = avciModelHazir(charKey, costumeIdx);
      if (hazirMi) for (const kr of [0, 1]) for (let i = 0; i < DIR_SAY; i++) hafifIste(charKey, costumeIdx, gk, i, "shoot", kr, true, 160, s, kk);
      d.sSon = { charKey, costumeIdx, gunKey: gk, sRef: s, kk, boyut: 160, ms: simdi, canli: true, sirada: hazirMi };
    } else { e.ms = simdi; e.sRef = s; e.kk = kk; }
  }
  if (!onizleme && !canliBen && !bekBu) {
    try { return oyunCiz(ctx, secenek, charKey, costumeIdx, size, x, y, kk, d, simdi); } catch (_) { return false; } // rig kurulamadıysa (model geçersiz) durağan kare
  }

  // Önizleme: eski canlı yol (en çok 20 fps), aradaki karelerde son görüntü basılır.
  if (!rendererGerek("onizleme")) return false; // ATL1: çizici tembel kurulur (menü önizlemesi canlı kalır)
  const yuru = !!secenek.yuruyor || (secenek.walkPhase || 0) > 0;
  const durum = `${yuru ? 1 : 0}|${secenek.kosuyor ? 1 : 0}|${(secenek.shootRecoil || 0) > 0.05 ? 1 : 0}|${secenek.ozel || ""}`;
  // VSL2: aynı kimlikle (tek önizleme tuvali) karakter, kostüm ya da silah değişirse önbellek o karede tazelenir (eski silah basılmaz)
  const model = `${charKey}|${costumeIdx}|${secenek.gunKey || ""}`;
  const modelDegisti = d.sonModel !== model;
  const aciDegisti = d.sonAci === null || Math.abs(aciFarki(d.aci - d.sonAci)) > 0.15;
  const boyutDegisti = d.gBoyut !== size;
  let tazele;
  if (modelDegisti) tazele = true;
  else if (secenek.sadeceOnbellek) tazele = !d.onbellek || boyutDegisti; // 3'ten sonraki uzak oyuncular: yalnız önbellek
  else if (canliBen) tazele = true; // AKI2: her karede
  else if (bekBu) tazele = bekIlk || boyutDegisti || simdi - d.sonRender >= 62; // BKL1: saniyede en çok 16 çizim
  else if (onizleme) tazele = !d.onbellek || boyutDegisti || simdi - d.sonRender >= 50; // önizleme en çok 20 fps
  else tazele = !d.onbellek || boyutDegisti || aciDegisti || durum !== d.sonDurum
    || (_kareSayac - d.sonKare >= 2 && (_kareSayac & 1) === d.faz)
    || simdi - d.sonRender >= 150; // kare sayacı ilerlemezse (çok yavaş/duraklamış döngü) bayat kalmasın

  if (!tazele) {
    // Önbellekteki görüntüyü güncel konuma bas; model yeniden çizilmez.
    const dx = x - d.gAyakX * d.gOlcek;
    const dy = y + kk.alt * s - d.gAltPx * d.gOlcek;
    ctx.drawImage(d.onbellek, dx, dy, d.gN * d.gOlcek, d.gN * d.gOlcek);
    namluYaz(ctx, d, dx + d.namluX0, dy + d.namluY0);
    return true;
  }

  const gunKey = secenek.gunKey || "";
  const canliBas = canliBen ? performance.now() : 0; // HRK3: canlı çizimin süresi ölçülür (bekçi)
  const rig = rigAl(charKey, costumeIdx, gunKey);
  if (!rig) return false; // DNT-D-10: iskelet kurulamadıysa (model geçersiz) TypeError yerine durağan kare
  // POZ1: ozel "poz" yalnız önizleme kimliğinde geçerli; canlandir'a poz:true olarak gider, ozel temizlenir.
  const pozOnizleme = onizleme && secenek.ozel === "poz";
  // POZ2: kartta pozlu (iskeletsiz) model hazırsa iskelet yerine o çizilir; gelene kadar iskeletin pozu yedek kalır
  const pozModel = pozOnizleme ? pozModelAl(charKey, costumeIdx) : null;
  const cizilen = pozModel || rig;
  if (pozModel) _pozModelCizimSay++;
  if (aktifRig !== cizilen) {
    if (aktifRig) sahne.remove(aktifRig.kok);
    sahne.add(cizilen.kok);
    aktifRig = cizilen;
  }
  // AKI2: oyunda 2,5 sn boyunca yürümeyen, ateş etmeyen, nişan almayan avcı kendi duruş pozuna geçer (geçiş 0,6 sn yumuşak)
  let oyunPoz = false, bekle = null;
  if (canliBen) {
    const hareketli = yuru || (secenek.shootRecoil || 0) > 0.05 || !!secenek.nisan || (secenek.aimRaise || 0) > 0.4 || !!secenek.ozel;
    if (hareketli || !d.durBas) d.durBas = simdi;
    oyunPoz = !hareketli && simdi - d.durBas > 2500 && !!POZ_TABLO[charKey] && !ikiElliMi(charKey, gunKey); // IKE1: iki elle tutulan silah beklerken de bırakılmaz
    if (oyunPoz && !(typeof animAzHareket === "function" && animAzHareket())) bekle = beklemeSec(charKey, (simdi - d.durBas) / 1000, d.durBas); // BKL1
    _canliBenSay++; _canliBenPoz = oyunPoz; _canliBekle = bekle;
  }
  if (bekBu) { bekle = bekBu; _canliBekle = bekle; if (bekIlk) d.gecis = null; }
  const adimda = canliBen && yuru && !secenek.ozel && (secenek.walkPhase || 0) > 0;
  const admF = adimda ? admCoz(secenek, d.aci, size, 1) : null;
  const admB = adimda ? adimBilgi(charKey, costumeIdx, gunKey, size, dirAl(admF.bacAci), false) : null; // rig'i oynatır: canlandir'dan önce
  const bacakYon = adimda && secenek.adm ? aciFarki(ekranDunyaAci(admF.bacAci) - d.aci) : 0;
  canlandir(rig, d, { ...secenek, bacakYon, kimlik, onizleme, poz: pozOnizleme, oyunPoz, bekle, ozel: pozOnizleme ? undefined : secenek.ozel }, bekIlk ? 0 : dt, simdi);
  if (pozModel) pozModel.kok.rotation.set(0, rig.kok.rotation.y, 0); // kart açısı ve tablodaki dönüş iskeletle aynı
  // Oyun karakterinde kare 160 px (eskiden 256). Önizleme tavanı 256'dan 768'e çıktı (PZM2, kullanıcı 19 Ara 2026: "bunların
  // çözünürlüğü neden düşük?"): menü kürsüsü ve hikâye sahnesi telefonda ~300 CSS px boyunda, 3x ekranda 256 px bulanık görünüyordu.
  // Küçük kartlar boyuna göre küçük kalır (n = boy × dpr × 1,3).
  // PZM3 (kullanıcı, 19 Ara 2026: "en azından buralarda yüksek çözünürlüklü olmalı modeller"): önizleme tavanı 768 → 1024
  const n = Math.max(16, Math.min(onizleme ? 1024 : 160, Math.round(size * (window.devicePixelRatio || 1) * 1.3)));
  boyutAyarla(n);
  rig.kok.updateMatrixWorld(true);
  if (pozModel) pozModel.kok.updateMatrixWorld(true);
  // KMR3: kart/önizleme eski 47,29°'de çizilir; sonra kamera oyun açısına döner.
  // GRS1: açılış dizisi gibi önizlemeler kendi eğimini isteyebilir (kameraDerece; ör. poster gibi göz hizası)
  if (!canliBen && !bekBu) kameraAci(onizleme && Number.isFinite(secenek.kameraDerece) ? secenek.kameraDerece : KART_ACI_DERECE); // AKI2: oyunda canlı çizilen avcı pişmiş avcılarla aynı oyun açısında kalır
  try {
  // Her parçanın kendi kutusunu kameraya yansıt: tüm modelin (saç, taç, silah) sınırı, kırpılmadan.
  kamera.zoom = 1;
  kamera.updateProjectionMatrix();
  kamera.updateMatrixWorld();
  const sn0 = ekranSinir(cizilen.kok, cizilen.silahGrup);
  const { minX, maxX, minY, maxY } = sn0;
  const yari = Math.max(Math.abs(minX), Math.abs(maxX), Math.abs(minY), Math.abs(maxY), 1e-3);
  kamera.zoom = Math.min(8, Math.max(0.05, 0.84 / yari)); // her yanda yaklaşık %8 pay
  kamera.updateProjectionMatrix();
  const z = kamera.zoom;
  const pxX = (vx) => (vx * z + 1) / 2 * n;
  const pxY = (vy) => (1 - vy * z) / 2 * n;
  const ustPx = pxY(maxY), altPx = pxY(minY);
  const ayak = new THREE.Vector3(); cizilen.kok.getWorldPosition(ayak); ayak.project(kamera);
  const ayakX = pxX(ayak.x);
  const hedefBoy = (kk.alt - kk.ust) * s * 1.06;
  const gorunum = hedefBoy * 0.92 * (bekBu && rig.glb ? AVCI_GLB_BOY : 1); // BKL1: pişmiş kareyle aynı boy; // %8 üst pay: saç/silah tepeye yapışmaz
  // BKL1: çömelen avcı büyütülmez: hareket boyunca ölçek ve zemin payı hareketten önceki duruştan alınır
  if (!bekle || bekIlk) d.bekOlc = { boy: maxY - minY, pay: yerSec(sn0, gorunum) - sn0.yerY };
  const kilit = bekle && d.bekOlc;
  const yerPx = pxY(kilit ? sn0.yerY + kilit.pay : yerSec(sn0, gorunum));
  const izH = Math.max(1, kilit ? kilit.boy * z / 2 * n : altPx - ustPx);
  const olcek = gorunum / izH;
  let dx = x - ayakX * olcek;
  let dy = y + kk.alt * s - yerPx * olcek;
  d.kay = null;
  if (admB) { // YUR1: canlı çizimde de yerdeki ayak kilitli
    const y0 = y + kk.alt * s, v = new THREE.Vector3();
    const A = [rig.bacakSag, rig.bacakSol].map((bc) => { tabanDunya(rig, bc, v); v.project(kamera); return { x: (v.x + 1) / 2 * n * olcek + dx - x, y: (1 - v.y) / 2 * n * olcek + dy - y0 }; });
    const F = secenek.adm ? admF : { fx: admF.fx * admB.uz, fy: admF.fy * admB.uz };
    const g = ayakKilit(yuruKf(secenek.walkPhase), A, admB.n, F.fx, F.fy, size * 0.1);
    dx += g.x; dy += g.y; d.kay = { x: g.x, y: g.y };
    d.ayakSag = { x: A[0].x + x + g.x, y: A[0].y + y0 + g.y }; d.ayakSol = { x: A[1].x + x + g.x, y: A[1].y + y0 + g.y };
    d.sonPoz = "walk"; d.sonKareNo = d.istenenKare = 0; d.sonDirNo = d.istenenDir = 0; d.sonEski = false;
  }
  renderer.render(sahne, kamera);
  // Görüntüyü kimliğe özel 2D tuvale al: sonraki karelerde yalnız bu kopya basılır.
  if (!d.onbellek) d.onbellek = document.createElement("canvas");
  if (d.onbellek.width !== n || d.onbellek.height !== n) { d.onbellek.width = n; d.onbellek.height = n; }
  const oc = d.onbellek.getContext("2d");
  oc.clearRect(0, 0, n, n);
  oc.drawImage(tuval, 0, 0);
  ctx.drawImage(d.onbellek, dx, dy, n * olcek, n * olcek);
  // Namlu ucunun yerel ve ekran (ctx dönüşümü uygulanmış) noktası
  const m = new THREE.Vector3(); rig.namlu.getWorldPosition(m); m.project(kamera);
  const mx0 = (m.x + 1) / 2 * n * olcek, my0 = (1 - m.y) / 2 * n * olcek; // NML1: project() zoom'u içerir (ikinci z çarpımı yok)
  namluYaz(ctx, d, dx + mx0, dy + my0);
  // Önbellek yerleşimi: sonraki (çizilmeyen) karelerde güncel x/y ile yeniden konumlanır.
  d.gBoyut = size; d.gAyakX = ayakX; d.gAltPx = yerPx; d.gOlcek = olcek; d.gN = n;
  d.namluX0 = mx0; d.namluY0 = my0;
  d.sonKare = _kareSayac; d.sonAci = d.aci; d.sonDurum = durum; d.sonRender = simdi; d.sonModel = model;
  if (canliBen) canliOlc(performance.now() - canliBas, simdi, model, renderer.info.render.triangles);
  return true;
  } finally { kameraAci(OYUN_ACI_DERECE); }
}

let _canliBenSay = 0, _canliBenPoz = false, _canliBekle = null;
// DON1 (kullanıcı, 19 Ara 2026: "Online oynuyoruz ... çok fazla donuyor"): her karede 3B çizim telefonda ve çevrimiçinde ağır
// geldi. Canlı avcı yalnız masaüstünde ve tek kişilik oyunda açık; dokunmatik cihazda ve çevrimiçinde pişmiş kareler kullanılır.
// localStorage "1" zorla açar, "0" kapatır.
// HRK3 (kullanıcı, 29 Ara 2026: "Aynını biz yapamaz mıyız?"): telefonda ve çevrimiçinde de oyuncunun KENDİ avcısı canlı çizilir
// (örnek aşaması: yalnız CANLI_TEL içindeki avcılar). Öteki oyuncular, botlar pişmiş kalır. Canlı çizimin süresi ölçülür;
// bütçeyi aşarsa (canliOlc) pişmiş kareye dönülür, bekleme her seferinde iki katına çıkar, dördüncüde oturum boyunca kapanır.
const CANLI_TEL = null; // null: bütün avcılar (kullanıcı, 29 Ara 2026: "Bu şekilde 3 boyutlu canlı yapalım."); nesne verilirse yalnız içindekiler
const CANLI_BEKCI = { butceMs: 5, tekMs: 40, pencere: 30, atla: 12, cezaMs: 8000, enCokCeza: 4 };
const _canliOlcum = { say: 0, top: 0, uzun: 0, liste: [], ceza: 0, kapaliKadar: 0, sonMs: 0, enUzun: 0, model: "", ucgen: 0 };
function canliDar() { // dokunmatik cihaz ya da çevrimiçi oyun: bekçi burada çalışır
  if (cevrimici()) return true;
  try { return !!(window.matchMedia && window.matchMedia("(pointer: coarse)").matches); } catch (_) { return false; }
}
function canliOlc(ms, simdi, model, ucgen) {
  const o = _canliOlcum;
  if (model !== o.model) { o.model = model; o.say = 0; o.top = 0; o.liste.length = 0; o.ceza = 0; o.kapaliKadar = 0; o.enUzun = 0; } // avcı değişti: süre modele bağlı, bekçi baştan başlar
  o.ucgen = ucgen || 0;
  o.say++; o.top += ms; o.sonMs = ms; if (o.say > CANLI_BEKCI.atla && ms > o.enUzun) o.enUzun = ms;
  if (o.say <= CANLI_BEKCI.atla || !canliDar()) return; // ilk kareler (gölgelendirici derlemesi) sayılmaz
  o.liste.push(ms); if (o.liste.length > CANLI_BEKCI.pencere) o.liste.shift();
  const dolu = o.liste.length >= CANLI_BEKCI.pencere;
  const ort = o.liste.reduce((a, b) => a + b, 0) / o.liste.length;
  o.uzun = o.liste.filter((v) => v > CANLI_BEKCI.tekMs).length; // son penceredeki uzun çizimler
  if ((dolu && ort > CANLI_BEKCI.butceMs) || o.uzun >= 2) {
    o.ceza++; o.liste.length = 0; o.uzun = 0;
    o.kapaliKadar = o.ceza >= CANLI_BEKCI.enCokCeza ? Infinity : simdi + CANLI_BEKCI.cezaMs * Math.pow(2, o.ceza - 1);
  }
}
function canliBenAcik(charKey, simdi) {
  let k = null;
  try { k = localStorage.getItem("hayaletAvcilariCanliBen"); } catch (_) { /* sessiz */ }
  if (k === "0") return false;
  if (!canliDar()) return true; // masaüstü tek kişilik: eskisi gibi
  if ((simdi === undefined ? performance.now() : simdi) < _canliOlcum.kapaliKadar) return false; // bekçi: yavaş cihaz pişmiş karede
  if (k === "1") return true;
  return !CANLI_TEL || !!CANLI_TEL[charKey];
}

function ayaklar(kimlik) {
  const d = durumlar.get(kimlik || "ben");
  return d && d.ayakSag ? { sag: d.ayakSag, sol: d.ayakSol, kare: d.sonKareNo, poz: d.sonPoz, tam: !d.sonEski && d.sonKareNo === d.istenenKare && d.sonDirNo === d.istenenDir } : null;
}

function namlu(kimlik) {
  const d = durumlar.get(kimlik || "ben");
  return d && d.namluEkran ? { x: d.namluEkran.x, y: d.namluEkran.y } : null;
}
// NML1: son çizilen karedeki namlu ucu, avcının çizim noktasına (oyun dünyasında x, y) göre (ctx birimi; ekran değil).
function namluYerel(kimlik) {
  const d = durumlar.get(kimlik || "ben");
  return d && d.namluYerel ? { x: d.namluYerel.x, y: d.namluYerel.y } : null;
}
// Pişmiş duruşun namlu ucu, avcının çizim noktasına göre: oyunCiz'deki bas() ile aynı yerleşim (x = y = 0).
function namluKonum(s, sRef, kk) {
  const oran = sRef / s.refS, kkBoy = kk.alt - kk.ust;
  const olcek = (s.kkBoy === kkBoy ? s.olcek : (kkBoy * s.refS * 1.06 * 0.92) / s.izH) * oran;
  return { x: (s.ox + s.namluX0 - s.ayakX) * olcek, y: kk.alt * sRef + (s.oy + s.namluY0 - s.altPx) * olcek };
}
// NML1: bir sonraki karede çizilecek ATIŞ duruşunun (poz shoot, kare 1, nişanlı) namlu ucu. Mermi doğum noktası bu olur:
// ilk karede mermi görünen namlu ucunda belirir. Bakış yönü bir kare sonraki yumuşatılmış açıdan (hedefAci verilirse ona
// doğru en çok 12 rad/sn) alınır. Duruş pişmiş önbellekten okunur (pahalı hesap yok); yoksa eksik duruş ısınma kuyruğuna
// alınır ve son çizilen namlu noktası döner. Avcı 3D çizilmiyorsa (son çizim 1 sn'den eski) null.
function namluAtis(kimlik, hedefAci, rec) {
  const d = durumlar.get(kimlik || "ben");
  const e = d && d.sSon;
  if (!e || !hazir || kapali || performance.now() - e.ms > 1000) return null;
  let aci = d.aci;
  if (Number.isFinite(hedefAci) && Number.isFinite(aci)) {
    const fark = aciFarki(hedefAci - aci);
    aci += donusYumusak(fark, 1 / 60); // KTR1
  }
  const dir = dirAl(Number.isFinite(aci) ? aci : 0.5);
  // ciz() yeni atışı (geri tepme sıçraması) görünce o kareyi tam tepmeyle çizer (TPM2): kare hızı düşükken de kare 1'dir (NML3)
  const kare = rec !== undefined && !(rec > 0.8) && !(rec > (d.tepRec || 0) + 0.3) ? 0 : 1;
  const kkB = e.kk.alt - e.kk.ust;
  const at = (dd) => { // ATL1: atlas açıkken pişmiş önbellek yerine atlas kaydı (yüklü değilse null)
    if (!_atlasAcik) return null;
    const a = atlasBak(e.charKey, e.costumeIdx, e.gunKey || "", dd, "shoot", true, kare, kkB, e.sRef);
    return a && a !== 1 ? a : null;
  };
  const s = _onbellek.get(anahtarYap(e.charKey, e.costumeIdx, e.gunKey || "", dir, "shoot", true, kare, e.boyut)) || at(dir);
  const kay = (p) => { if (d.kay) { p.x += d.kay.x; p.y += d.kay.y; } return p; }; // YUR1: yürürken gövde kalça ile birlikte oynar
  if (s && e.canli) { // NML3: canlı avcı 16 yöne yuvarlanmaz: komşu yönle aradaki açıya göre karıştırılır
    const adim = Math.PI * 2 / DIR_SAY, f = aciFarki(aci - dir * adim) / adim;
    const k = _onbellek.get(anahtarYap(e.charKey, e.costumeIdx, e.gunKey || "", (dir + (f < 0 ? -1 : 1) + DIR_SAY) % DIR_SAY, "shoot", true, kare, e.boyut));
    const a = namluKonum(s, e.sRef, e.kk);
    if (k) { const b = namluKonum(k, e.sRef, e.kk), t = Math.min(1, Math.abs(f)); a.x += (b.x - a.x) * t; a.y += (b.y - a.y) * t; }
    return { ...kay(a), tam: true };
  }
  if (s) return { ...kay(namluKonum(s, e.sRef, e.kk)), tam: true };
  // yoksa ±1 yönlü (22,5°) pişmiş atış duruşu: namlu ucu birkaç px kayar ama doğru silah ve duruştur
  for (const dd of [1, -1]) {
    const y = _onbellek.get(anahtarYap(e.charKey, e.costumeIdx, e.gunKey || "", (dir + dd + DIR_SAY) % DIR_SAY, "shoot", true, kare, e.boyut)) || at((dir + dd + DIR_SAY) % DIR_SAY);
    if (y) { hafifIste(e.charKey, e.costumeIdx, e.gunKey || "", dir, "shoot", kare, true, e.boyut, e.sRef, e.kk); return { ...kay(namluKonum(y, e.sRef, e.kk)), tam: false }; }
  }
  hafifIste(e.charKey, e.costumeIdx, e.gunKey || "", dir, "shoot", kare, true, e.boyut, e.sRef, e.kk);
  return d.namluYerel ? { x: d.namluYerel.x, y: d.namluYerel.y, tam: false } : null;
}

function kapat() {
  kapali = true;
  hazir = false;
  if (api) api.hazir = false;
  try { if (renderer) renderer.dispose(); } catch (_) { /* sessiz */ }
}

// 3D'yi yeniden açar (Ayarlar'da aç/kapa; kapat() sonrası).
function ac() {
  if (hazir && !kapali) return true;
  try {
    kur();
    hazir = true;
    kapali = false;
    aktifRig = null;
    for (const k in AVCI_GLB) avciGlbYukle(k); // AVC1: GLB avcılar menü açılmadan yüklenmeye başlar (kostüm 1; öteki kostümler çizilince)
    _yavasPencere.length = 0;
    _hafif = false;
    _hafifSeviye = 0;
    _bostaBekliyor = false;
    _kareUcMs = 0;
    api.hazir = true;
    api.ciz = ciz;
    api.namlu = namlu;
    api.ayaklar = ayaklar;
    api.destek = () => hazir && !kapali;
    return true;
  } catch (_) {
    return false;
  }
}

// Başarım koruması: drawCharacter her UcAvci.ciz süresini sureEkle ile o kareye ekler (kare toplamı). UC3K: oyun
// karesinde yalnız kareye sığan (hızlı cihaz) ya da ilk görünüşteki duruş pişer; eksik duruşa en yakın pişmiş duruş
// basılır, eksik duruş boş zamanda pişer.
// Oyun döngüsü kare bitince kareBitti(kareMs) çağırır. Son 2 sn'nin ortalama kare süresi 40 ms'yi aşar ve 3D payı
// karenin %25'inden fazlaysa UC3K hafif kipe geçilir; hafif kipte de sürerse pişirme aralığı büyür. 3D kapanmaz:
// onu yalnız oyuncu (Ayarlar) kapatır; WebGL yoksa modül hiç açılmaz.
const _yavasPencere = [];
let _kareUcMs = 0; // bu karede UcAvci.ciz çağrılarının toplam süresi
const _yavasAyar = { pencereMs: 2000, esikMs: 40, enAz: 8, payEsik: 0.25 };
function sureEkle(ms) {
  if (!hazir || kapali) return;
  if (typeof game === "undefined" || !game || !game.running || game._yukle) return; // DNT-D-4: menü/önizleme/yükleme süresi oyunun ilk karesine yazılıp hafif kipi haksız tetiklemesin
  _kareUcMs += Math.max(0, Number(ms) || 0);
}
function kareBitti(kareMs) {
  if (!hazir || kapali) return;
  _sonKareBittiMs = performance.now();
  _sonKareMs = Math.max(0, Number(kareMs) || 0);
  const ucMs = _kareUcMs;
  _kareUcMs = 0;
  _kareSayac++;
  const simdi = performance.now();
  // Isınma pişirmesi sürerken ilk 20 sn yavaşlık sayılmaz; pişirme kareleri 3D'yi kapatmasın. Kuyruk menüde de
  // dolabildiği için bu ancak son 1 sn içinde oyun karesinde pişirme olduysa geçerli (oyun dışı pişirme _sonBakeMs'e yazmaz).
  if (_isinmaKuyruk.length > 0 && _ilkOyunCizMs && simdi - _ilkOyunCizMs < 20000 && simdi - _sonBakeMs < 1000) {
    _yavasPencere.length = 0;
    return;
  }
  _yavasPencere.push({ t: simdi, kareMs: Math.max(0, Number(kareMs) || 0), ucMs });
  while (_yavasPencere.length && simdi - _yavasPencere[0].t > _yavasAyar.pencereMs) _yavasPencere.shift();
  if (_yavasPencere.length < _yavasAyar.enAz) return;
  const ort = _yavasPencere.reduce((a, b) => a + b.kareMs, 0) / _yavasPencere.length;
  const ortUc = _yavasPencere.reduce((a, b) => a + b.ucMs, 0) / _yavasPencere.length;
  if (_hafif && ort < _yavasAyar.esikMs * 0.6) { // DNT-D-5: kare hızı düzelince hafif kip kademeli geri alınır (eskiden tek yönlüydü)
    _yavasPencere.length = 0;
    if (_hafifSeviye > 0) _hafifSeviye--; else _hafif = false;
    return;
  }
  if (ort > _yavasAyar.esikMs && ortUc > ort * _yavasAyar.payEsik) {
    _yavasPencere.length = 0;
    if (!_hafif) { _hafif = true; _hafifSeviye = 0; }
    else _hafifSeviye = Math.min(HAFIF_ARALIK.length - 1, _hafifSeviye + 1);
  }
}

// POZ1: sınama kancası — geçici bir durumla canlandir çağırır, eklem açılarını ve ayak altını döndürür.
function pozOlc(charKey, costumeIdx, simdiMs, pozAcik) {
  const rig = rigAl(charKey, costumeIdx || 0, "");
  if (!rig) return null;
  const d = { aci: 0, nisan: 0, son: 0, govdeX: 0, bacakSagX: 0, bacakSolX: 0, omuzSolX: 0, omuzSagX: 0, elSagX: 0 };
  canlandir(rig, d, { charKey, costumeIdx: costumeIdx || 0, kimlik: "onizleme-olc", onizleme: true, poz: !!pozAcik, nisan: false }, 0, simdiMs);
  rig.kok.updateMatrixWorld(true);
  const eklem = {};
  for (const ad of AVCI_EKLEM) {
    if (ad === "kok") continue;
    const j = rig[ad];
    if (j) eklem[ad] = [Math.round(j.rotation.x * 1e4) / 1e4, Math.round(j.rotation.y * 1e4) / 1e4, Math.round(j.rotation.z * 1e4) / 1e4];
  }
  const ay = Math.min(_zeminKutu.setFromObject(rig.bilekSag, true).min.y, _zeminKutu.setFromObject(rig.bilekSol, true).min.y);
  // POZ1: silah grubunun kuaterniyonu (sınama: poz sonrası yazılmış tutuş [0,0,0,1] olmalı)
  let silahQ = null;
  if (rig.silahGrup) {
    const q = rig.silahGrup.quaternion;
    silahQ = [Math.round(q.x * 1e4) / 1e4, Math.round(q.y * 1e4) / 1e4, Math.round(q.z * 1e4) / 1e4, Math.round(q.w * 1e4) / 1e4];
  }
  return { eklem, kalcaY: rig.kalca.position.y, kokY: rig.kok.position.y, kokRotY: rig.kok.rotation.y, ayakAltY: ay, silahQ };
}
const api = {
  hazir: false,
  ciz: () => false,
  namlu: () => null,
  pozOlc,
  pozTablo: POZ_TABLO,
  aki2: () => { const d = durumlar.get("ben"); return { canli: _canliBenSay, poz: _canliBenPoz, bekle: _canliBekle, gecis: !!(d && d.gecis && d.gecis.snap), tur: d && d.gecis ? d.gecis.tur : null }; }, // AKI2 sınaması
  pozModelDurum: (charKey, costumeIdx) => { const k = pozModelAnahtar(charKey, costumeIdx || 0); return !k ? null : _pozModel.has(k) ? (_pozModel.get(k) ? "hazir" : "yok") : (_pozModelBekleyen.has(k) ? "bekliyor" : "istenmedi"); },
  pozModelCizili: () => !!(aktifRig && aktifRig.pozModel),
  pozModelCizimSay: () => _pozModelCizimSay,
  ayaklar,
  destek: () => false,
  kapat,
  ac,
  sureEkle,
  kareBitti,
  ayar: _yavasAyar,
  _sayac: () => ({ render: _renderSay, bake: _bakeSay, onbellekSay: _onbellek.size, onbellekBayt: _onbellekBayt,
    isinmaKalan: _isinmaKuyruk.length + (_atlasAcik ? atlasBekleyen() : 0), isinmaCalisiyor: _isinmaCalisiyor,
    canli: { ucgen: _canliOlcum.ucgen, say: _canliOlcum.say, ort: _canliOlcum.say ? _canliOlcum.top / _canliOlcum.say : 0, son: _canliOlcum.sonMs, enUzun: _canliOlcum.enUzun, ceza: _canliOlcum.ceza, kapali: performance.now() < _canliOlcum.kapaliKadar, bekci: CANLI_BEKCI },
    hafif: _hafif, hafifSeviye: _hafifSeviye, hafifAralik: HAFIF_ARALIK[_hafifSeviye],
    bostaBake: _bostaBakeSay, pisirmeTahmin: Math.round(_pisirmeTahminMs * 10) / 10,
    atlasAcik: _atlasAcik, atlasCiz: _atlasCizSay, atlasYedek: _atlasYedekSay, atlas: _atlas ? _atlas.sayac() : null, renderer: !!renderer, rendererNeden: _renderNeden,
    oyunBake: _oyunBakeSay, isinmaBake: _isinmaBakeSay, yuklemeBake: _yuklemeBakeSay, katmanCiz: _katmanCizSay, tahliye: _tahliyeSay, gecersiz: _gecersizSay, onbellekSinir: onbellekSiniri(), kutuDuzelt: _kutuDuzeltSay }),
  adimUz,
  adimBilgi,
  yuklemePisir,
  ulkeBotHazirla,
  ulkeBotNo,
  _test: {
    tahminAyarla: (ms) => { _pisirmeTahminMs = ms; },
    durumSay: () => durumlar.size, // DNT-D-1: sınama
    // ATL1: atlas aracı (araclar/avci_atlas.mjs) ve sınaması: katmanlı pişirme, canlı kare (silah dahil) ve dizin yardımcıları
    renderVar: () => !!renderer,
    atlasNesne: () => _atlas,
    atlasKare: (charKey, costumeIdx, gunKey, dir, poz, nisan, kare, kkBoy, sRef) => atlasBak(charKey, costumeIdx, gunKey || "", dir, poz, !!nisan, kare, kkBoy, sRef || 0.7),
    katmanPise: (charKey, costumeIdx, gunKey, dir, poz, kare, nisan, o) => {
      const kk = (typeof window.karakterKodKutusu === "function" && window.karakterKodKutusu(charKey, charKey === "bot" ? 0 : costumeIdx)) || { ust: -40, alt: 46 };
      return katmanPise(charKey, costumeIdx || 0, gunKey || "", dir, poz, kare, !!nisan, { kk, ...o });
    },
    canliPise: (charKey, costumeIdx, gunKey, dir, poz, kare, nisan, boyut) => {
      const kk = (typeof window.karakterKodKutusu === "function" && window.karakterKodKutusu(charKey, charKey === "bot" ? 0 : costumeIdx)) || { ust: -40, alt: 46 };
      const rig = rigAl(charKey, costumeIdx || 0, gunKey || ""); if (rig) delete rig.tepGuc;
      return modelPise(charKey, costumeIdx || 0, gunKey || "", dir, poz, kare, !!nisan, boyut || 160, 0.7, kk, true);
    },
    karakterKutu: (charKey, costumeIdx) => (typeof window.karakterKodKutusu === "function" && window.karakterKodKutusu(charKey, charKey === "bot" ? 0 : costumeIdx)) || { ust: -40, alt: 46 },
    // DNG5: kamera kısalması. dirAl/ekranDunyaAci ve yerdeki açının kameradan geçen gerçek ekran açısı (atan2(dx, dy), ekran pikseli)
    dirAl: (aci) => dirAl(aci),
    ekranDunyaAci: (aci) => ekranDunyaAci(aci),
    kisalma: () => KAMERA_KISALMA,
    aci: () => OYUN_ACI_DERECE,
    kartAci: () => KART_ACI_DERECE,
    kameraAciSimdi: () => _kameraAci,
    yerdenEkranAci: (yerAci) => {
      if (!kamera) return null;
      kamera.updateMatrixWorld();
      const o = new THREE.Vector3(0, 0, 0).project(kamera), u = new THREE.Vector3(Math.sin(yerAci) * 10, 0, Math.cos(yerAci) * 10).project(kamera);
      return Math.atan2(u.x - o.x, -(u.y - o.y)); // NDC y yukarı, ekran y aşağı
    }, // SLH4: bütçe mantığı sınamasında makine hızından bağımsız tahmin
    // Zengin klip sınaması ve önizleme: iskelet, açma/kapama anahtarı ve pişmiş duruşun resmi
    rigAl: (charKey, costumeIdx, gunKey) => rigAl(charKey, costumeIdx || 0, gunKey || ""),
    bosRig: (charKey, costumeIdx, gunKey) => iskelet(charKey, costumeIdx || 0, gunKey || ""), // önbelleksiz, dinlenme duruşunda taze iskelet
    // Bir pozun pişirme kare indeksleri (kareAl taraması): idle [0..3], walk/run [0..7], shoot [0,1], ozel [0..7]
    kareSay: (poz) => {
      const s = new Set();
      for (let i = 0; i < 400; i++) {
        const o = poz === "idle" ? {} : (poz === "walk" || poz === "run") ? { yuruyor: true, kosuyor: poz === "run", walkPhase: (i / 400) * (Math.PI * 2) / 12 + 1e-4 }
          : poz === "shoot" ? { shootRecoil: i % 2 ? 1 : 0.45 } : { ozel: poz.slice(5) };
        s.add(kareAl(poz, o, Math.max(0, Math.min(1, o.shootRecoil || 0)), i * 4.01));
      }
      return [...s].sort((a, b) => a - b);
    },
    // Klip karesindeki ayak ölçümü: iki ayağın en alçak noktası (dünya y) ve taban düğümünün z'si
    klipAyak: (charKey, poz, kare, nisan) => {
      const rig = rigAl(charKey, 0, "");
      const d = bakeDurum(0);
      canlandir(rig, d, bakeSecenek(charKey, 0, "", poz, kare, !!nisan), 0, bakeSimdi(poz, kare));
      rig.kok.updateMatrixWorld(true);
      const o = {};
      for (const [ad, bilek, taban] of [["sag", rig.bilekSag, rig.tabanNokSag], ["sol", rig.bilekSol, rig.tabanNokSol]]) {
        const kutu = new THREE.Box3().setFromObject(bilek, true);
        const v = taban.getWorldPosition(new THREE.Vector3());
        o[ad] = { minY: kutu.min.y, z: v.z, y: v.y };
      }
      const k = rig.kalca.getWorldPosition(new THREE.Vector3());
      o.kalca = { x: k.x, y: k.y, z: k.z };
      return o;
    },
    zenginAnim: (ad, acik) => zenginAnimAyarla(ad, acik),
    pozResmi: (charKey, costumeIdx, gunKey, dir, poz, kare, nisan, boyut) => {
      const kk = (typeof window.karakterKodKutusu === "function" && window.karakterKodKutusu(charKey, charKey === "bot" ? 0 : costumeIdx)) || { ust: -40, alt: 46 };
      const c = modelPise(charKey, costumeIdx || 0, gunKey || "", dir, poz, kare, !!nisan, boyut || 192, 0.7, kk, true);
      return { png: c.canvas.toDataURL("image/png"), ayakX: c.ayakX, altPx: c.altPx, olcek: c.olcek, boyut: c.boyut, tabanSag: c.tabanSag, tabanSol: c.tabanSol };
    },
    // MSH5: araclar/meshy_kare.mjs durağan Meshy karesi için: varsayılan duruş (bekleme, nişansız, imza silahı, bakış 0,5), kırpılmış saydam kare
    // ve yerleşim ölçüleri (gorsel.js meshyKareCiz bunlarla çizer). Model ve imza silah GLB'si yüklenmiş olmalı.
    meshyKare: (charKey, costumeIdx, boyut) => {
      const kk = (typeof window.karakterKodKutusu === "function" && window.karakterKodKutusu(charKey, charKey === "bot" ? 0 : costumeIdx)) || { ust: -40, alt: 46 };
      const c = modelPise(charKey, costumeIdx || 0, "", dirAl(0.5), "idle", 0, false, boyut || 512, 0.7, kk, false);
      // Namlu: 3D yolda mermi doğum noktası atış duruşunun (shoot, kare 1, nişanlı, sağa bakış) namlu ucudur (namluKonum); 3D yokken de aynı nokta
      const a = modelPise(charKey, costumeIdx || 0, "", dirAl(Math.PI / 2), "shoot", 1, true, boyut || 512, 0.7, kk, false);
      return { png: c.canvas.toDataURL("image/png"), ayakX: c.ayakX, altPx: c.altPx, izH: c.izH, ox: c.ox, oy: c.oy, w: c.w, h: c.h, boyut: c.boyut,
        namluX: a.ox + a.namluX0 - a.ayakX, namluY: a.oy + a.namluY0 - a.altPx };
    },
    modelAnahtar: (charKey, costumeIdx) => avciGlbAnahtar(charKey, costumeIdx || 0),
    modelHazir: (charKey, costumeIdx) => avciModelHazir(charKey, costumeIdx || 0),
    silahBekle: () => Promise.all([..._glbBekleyen.values()]),
    ilkOyunCiz: (ms) => { _ilkOyunCizMs = Number(ms) || 0; },
    // Modelin parça ve üçgen sayısı (kontur kabukları dahil); başarım karşılaştırması için.
    // Mesh başına üçgen listesi (hata ayıklama): eklem yolu ve kontur kabuğu işareti
    // Önbellekteki kare boyutlarının karakter başına ortalaması (bellek karşılaştırması için)
    onbellekOzet: () => {
      const o = {};
      for (const [, v] of _onbellek) { const k = v.charKey; const e = o[k] || (o[k] = { n: 0, w: 0, h: 0 }); e.n++; e.w += v.w; e.h += v.h; const q = v.poz + (v.nisan ? 'N' : ''); e[q] = (e[q] || 0) + 1; }
      for (const k in o) { o[k].w = Math.round(o[k].w / o[k].n); o[k].h = Math.round(o[k].h / o[k].n); }
      return o;
    },
    // Mesh başına üçgen listesi (hata ayıklama): eklem yolu ve kontur kabuğu işareti
    // Önbellekteki kare boyutlarının karakter başına ortalaması (bellek karşılaştırması için)
    onbellekOzet: () => {
      const o = {};
      for (const [, v] of _onbellek) { const k = v.charKey; const e = o[k] || (o[k] = { n: 0, w: 0, h: 0 }); e.n++; e.w += v.w; e.h += v.h; const q = v.poz + (v.nisan ? 'N' : ''); e[q] = (e[q] || 0) + 1; }
      for (const k in o) { o[k].w = Math.round(o[k].w / o[k].n); o[k].h = Math.round(o[k].h / o[k].n); }
      return o;
    },
    // Mesh başına üçgen listesi (hata ayıklama): eklem yolu ve kontur kabuğu işareti
    parcaListe: (charKey, costumeIdx, gunKey) => {
      const rig = rigAl(charKey, costumeIdx || 0, gunKey || "");
      const out = [];
      const yol = (m) => { const a = []; for (let n = m; n && n !== rig.kok; n = n.parent) a.push(n === rig.govde ? "govde" : n === rig.bas ? "bas" : n === rig.kalca ? "kalca" : n === rig.elSag ? "elSag" : n === rig.elSol ? "elSol" : n === rig.kolSag ? "kolSag" : n === rig.kolSol ? "kolSol" : n === rig.bacakSag ? "bacakSag" : n === rig.bacakSol ? "bacakSol" : n === rig.silahGrup ? "silah" : "."); return a.reverse().filter((x) => x !== ".").join(">"); };
      rig.kok.traverse((m) => { if (!m.isMesh) return; const g = m.geometry; out.push({ yol: yol(m.parent && m.parent.isMesh ? m.parent : m) || "kok", ucgen: (g.index ? g.index.count : g.attributes.position.count) / 3, kontur: !!(m.parent && m.parent.isMesh) }); });
      return out;
    },
    // AVC1: GLB avcı durumu (yüklenen / yedekte kalan karakter anahtarları, liste)
    avciGlbDurum: () => ({
      liste: Object.keys(AVCI_GLB),
      dosya: AVCI_GLB_DOSYA,
      yuklenen: [..._avciGlb].filter((e) => e[1]).map((e) => e[0]),
      yedek: [..._avciGlb].filter((e) => !e[1]).map((e) => e[0]),
      bekleyen: [..._avciGlbBekleyen.keys()].filter((k) => !_avciGlb.has(k)),
    }),
    avciGlbBekle: (k) => Promise.all(avciGlbAnahtarlar(k).map((a) => _avciGlbBekleyen.get(a) || Promise.resolve())),
    // SLH1: GLB silah durumu (yüklenen/yedekte kalan anahtarlar, iskeletlere uygulanan silah sayısı)
    glbDurum: () => ({
      yuklenen: [..._glbModel].filter((e) => e[1] && !String(e[0]).startsWith("k-")).map((e) => e[0]),
      yedek: [..._glbModel].filter((e) => !e[1] && !String(e[0]).startsWith("k-")).map((e) => e[0]),
      uygulanan: _glbSilahlar.filter((k) => k.uygulandi).length,
      // SLH2: karakter imza silahları ("k-<karakter>")
      karYuklenen: [..._glbModel].filter((e) => e[1] && String(e[0]).startsWith("k-")).map((e) => e[0]),
    }),
    // NML1: namlu noktası ile görünen namlu ucunun (silah geometrisinin namlu hattındaki en uç noktası) ekran farkı.
    // gercekYerel verilirse (oyun yerel [x, y, z], silah grubu çerçevesi) görünen uç o noktadır (GLB: Blender'daki namlu ağzı).
    namluOlc: (charKey, costumeIdx, gunKey, dir, poz, nisan, gercekYerel, sRefGirdi, kareGirdi) => {
      const kk = (typeof window.karakterKodKutusu === "function" && window.karakterKodKutusu(charKey, charKey === "bot" ? 0 : costumeIdx)) || { ust: -40, alt: 46 };
      const pz = poz || "shoot";
      const sRef = sRefGirdi || 0.7;
      const c = modelPise(charKey, costumeIdx, gunKey || "", dir, pz, kareGirdi !== undefined ? kareGirdi : (pz === "shoot" ? 1 : 0), nisan !== false, 160, sRef, kk, true);
      const rig = rigAl(charKey, costumeIdx, gunKey || "");
      const sg = rig.silahGrup;
      sg.updateWorldMatrix(true, true);
      const inv = new THREE.Matrix4().copy(sg.matrixWorld).invert();
      const nm = rig.namlu.getWorldPosition(new THREE.Vector3()).applyMatrix4(inv);
      const ek = [nm.x, nm.y, nm.z];
      const e = ek.map(Math.abs).indexOf(Math.max(...ek.map(Math.abs)));
      const isr = Math.sign(ek[e]) || 1;
      let gercek;
      if (gercekYerel) gercek = new THREE.Vector3(...gercekYerel);
      else {
        let en = -Infinity;
        const v = new THREE.Vector3();
        const yan = [(e + 1) % 3, (e + 2) % 3];
        const liste = [];
        sg.traverse((m) => {
          if (!m.isMesh || m.userData.sus || !m.geometry.attributes.position) return;
          const pos = m.geometry.attributes.position;
          for (let i = 0; i < pos.count; i++) {
            v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld).applyMatrix4(inv);
            const a = [v.x, v.y, v.z];
            if (Math.hypot(a[yan[0]] - ek[yan[0]], a[yan[1]] - ek[yan[1]]) > 5) continue;
            const t = a[e] * isr;
            if (t > en) en = t;
            liste.push(a);
          }
        });
        const dilim = liste.filter((a) => a[e] * isr >= en - 1.2);
        const mrk = [0, 0, 0];
        for (const a of dilim) for (let i = 0; i < 3; i++) mrk[i] += a[i] / dilim.length;
        mrk[e] = en * isr;
        gercek = new THREE.Vector3(...mrk);
      }
      gercek.applyMatrix4(sg.matrixWorld);
      const n = c.boyut;
      const px = (w) => { const q = w.clone().project(kamera); return { x: (q.x + 1) / 2 * n, y: (1 - q.y) / 2 * n }; };
      const g = px(gercek);
      const nmPx = { x: c.namluX0, y: c.namluY0 };
      const nmDogru = px(rig.namlu.getWorldPosition(new THREE.Vector3()));
      const ol = c.olcek;
      return {
        namlu: { x: nmPx.x * ol, y: nmPx.y * ol }, namluDogru: { x: nmDogru.x * ol, y: nmDogru.y * ol }, gercek: { x: g.x * ol, y: g.y * ol },
        fark: Math.hypot((nmPx.x - g.x) * ol, (nmPx.y - g.y) * ol), farkDogru: Math.hypot((nmDogru.x - g.x) * ol, (nmDogru.y - g.y) * ol),
        // oyun çerçevesi (avcının çizim noktasına göre ctx birimi): görünen uç ve namlu noktası
        gercekYerel: { x: (g.x - c.ayakX) * ol, y: kk.alt * sRef + (g.y - c.altPx) * ol },
        namluYerelOyun: { x: (nmDogru.x - c.ayakX) * ol, y: kk.alt * sRef + (nmDogru.y - c.altPx) * ol },
        ol, yerelNamlu: ek,
      };
    },
    // TPM2: gövde tepmesi sınaması: iskelet eklemlerine rec kadar yatma uygulanınca gövde/baş/bacak açıları; atış duruşunun resmi
    tepmeEklem: (charKey, costumeIdx, gunKey, rec, tekrar) => {
      avciGlbYukle(charKey, costumeIdx || 0); // model gelmediyse yüklemeyi başlatır (null döner, çağıran bekler)
      const rig = rigAl(charKey, costumeIdx || 0, gunKey || "");
      if (!rig) return null;
      for (const j of [rig.govde, rig.bas, rig.bacakSag, rig.bacakSol, rig.kalca]) j && j.rotation.set(0, 0, 0);
      for (let i = 0; i < (tekrar || 1); i++) govdeTepmesi(rig, rec); // tekrar: eklemler kurulmadan art arda (birikme olmamalı)
      const r = (j) => j ? [j.rotation.x, j.rotation.y, j.rotation.z] : null;
      return { govde: r(rig.govde), bas: r(rig.bas), bacakSag: r(rig.bacakSag), bacakSol: r(rig.bacakSol), kalca: r(rig.kalca), kalcaPos: rig.kalca ? [rig.kalca.position.x, rig.kalca.position.y, rig.kalca.position.z] : null };
    },
    tepmeSure: tepmeSureleri,
    // SUR1: oturuş sınaması: olağan duruş → oturuş (uyluk alt noktası) → olağan duruş (eski açılara dönmeli)
    oturOlc: (charKey, costumeIdx, tur) => {
      if (!rendererGerek("pisirme")) return null;
      const ci = costumeIdx || 0, rig = rigAl(charKey, ci, "");
      if (!rig) return null;
      const EK = ["kalca", "bacakSag", "dizSag", "bilekSag", "bacakSol", "dizSol", "bilekSol", "govde", "omuzSag"];
      const oku = () => { const r = {}; for (const ad of EK) { const j = rig[ad]; r[ad] = j ? [j.rotation.x, j.rotation.y, j.rotation.z] : null; } r.kalcaY = rig.kalca.position.y; return r; };
      const uygula = (poz) => { canlandir(rig, bakeDurum(0), bakeSecenek(charKey, ci, "", poz, 0, false), 0, bakeSimdi(poz, 0)); rig.kok.updateMatrixWorld(true); };
      uygula("idle"); const once = oku();
      uygula("ozel:" + tur); const otur = oku(); otur.uylukAlt = oturUylukAlt(rig);
      uygula("idle"); const sonra = oku();
      return { once, otur, sonra };
    },
    // SUR2: aynı rig üzerinde sırayla oturAta → otur → olağan duruş; silah görünürlüğü ve oturAta'da el/omuz kök-yerel konumları
    oturSilahOlc: (charKey, costumeIdx) => {
      if (!rendererGerek("pisirme")) return null;
      const ci = costumeIdx || 0, rig = rigAl(charKey, ci, "");
      if (!rig) return null;
      const uygula = (poz) => { canlandir(rig, bakeDurum(0), bakeSecenek(charKey, ci, "", poz, 0, false), 0, bakeSimdi(poz, 0)); rig.kok.updateMatrixWorld(true); };
      const gor = () => (rig.silahGrup ? rig.silahGrup.visible : null);
      const yer = (j) => rig.kok.worldToLocal(j.getWorldPosition(rig.kok.position.clone()));
      uygula("ozel:oturAta"); const ata = gor();
      const el = ["Sag", "Sol"].map((y) => { const e = yer(rig["el" + y]), s = yer(rig["omuz" + y]); return { ad: y, ez: e.z, ey: e.y, sz: s.z, sy: s.y }; });
      uygula("ozel:otur"); const otur = gor();
      uygula("idle"); const olagan = gor();
      return { silah: !!rig.silahGrup, ata, el, otur, olagan };
    },
    atisResim: (charKey, costumeIdx, gunKey, dir, kare) => {
      const kk = (typeof window.karakterKodKutusu === "function" && window.karakterKodKutusu(charKey, charKey === "bot" ? 0 : costumeIdx)) || { ust: -40, alt: 46 };
      const poz = kare < 0 ? "idle" : "shoot";
      const c = modelPise(charKey, costumeIdx || 0, gunKey || "", dir, poz, kare < 0 ? 0 : kare, true, 256, 0.7, kk, true);
      return c && c.canvas ? { url: c.canvas.toDataURL(), namluX: c.namluX0, namluY: c.namluY0, ayakX: c.ayakX, altPx: c.altPx, tabanSag: c.tabanSag, tabanSol: c.tabanSol, ox: c.ox, oy: c.oy } : null;
    },
    // NML1: bu avcının önbellekteki atış duruşu (shoot, kare 1, nişanlı) sayısı (16 yönde 16 olmalı)
    atisSay: (charKey, costumeIdx, gunKey) => { let n = 0; for (const v of _onbellek.values()) if (v.charKey === charKey && v.costumeIdx === costumeIdx && v.gunKey === (gunKey || "") && v.poz === "shoot" && v.kare === 1 && v.nisan) n++; return n; },
    // NML1: ısınmanın atış duruşu adımını eşzamanlı yapar (16 yön, shoot kare 1, nişanlı): sınamada ısınma beklenmez
    atisIsit: (charKey, costumeIdx, gunKey, sRef) => {
      const kk = (typeof window.karakterKodKutusu === "function" && window.karakterKodKutusu(charKey, charKey === "bot" ? 0 : costumeIdx)) || { ust: -40, alt: 46 };
      for (let d = 0; d < DIR_SAY; d++) for (const kr of [0, 1]) {
        const ak = anahtarYap(charKey, costumeIdx, gunKey || "", d, "shoot", true, kr, 160);
        if (!_onbellek.has(ak)) onbellekKoy(ak, modelPise(charKey, costumeIdx, gunKey || "", d, "shoot", kr, true, 160, sRef || 0.7, kk));
      }
    },
    // NML1: avcının çizilen (yumuşatılmış) bakış açısı
    aciOku: (kimlik) => { const d = durumlar.get(kimlik); return d ? d.aci : null; },
    ulkeRigler: () => _ulkeRigSira.slice(),
    // AZR2: zırhlı iskelet (parça adları), zırhlı iskelet sayısı, anahtar biçimleri, son çizilen grup, gövde ve zırh kutusu (gövde kemiğinde)
    zirhRig: (charKey, zirhId) => {
      const r = rigAl(charKey, 0, "@" + zirhId);
      if (!r) return null;
      const ad = [];
      r.kok.traverse((m) => { if (/^avci_zirh/.test(m.name)) ad.push(m.name); });
      const zg = r.govde.getObjectByName("avci_zirh_govde");
      return { zirh: r.zirh || "", ad, glb: !!(zg && zg.userData.glb) }; // AZR3: GLB zırh tek parça (omuzluk düğümü yok)
    },
    zirhRigSay: () => [...rigler.keys()].filter((k) => k.indexOf("@") >= 0).length,
    // AZR3: nadir zırh GLB'si: tablo (sınama geçici kimlik ekleyebilir), yükleme durumu ve sözü, takılan zırhın kutusu
    zirhGlbTablo: () => AVCI_ZIRH_GLB,
    zirhGlbDurum: (id) => zirhGlbDurum(id),
    zirhGlbBekle: (id) => { _zirhKur(); return zirhGlbBekle(id); },
    zirhGlbBilgi: (charKey, id) => {
      const rig = rigAl(charKey, 0, "@" + id);
      if (!rig) return null;
      const g = govdeKutusu(THREE, rig);
      const z = rig.govde.getObjectByName("avci_zirh_govde");
      const konturMu = (n) => n.userData.malAd === "kontur" || n.material === avciKonturMalzeme() || !!(n.material && n.material.side === THREE.BackSide);
      const zk = z ? kemikKutusu(THREE, rig.govde, z, (n) => !konturMu(n)) : null;
      let kose = 0;
      if (z) z.traverse((n) => { if (n.isMesh && n.geometry && n.geometry.attributes.position) kose += n.geometry.attributes.position.count; });
      return { glb: !!(z && z.userData.glb), govde: [g.min.toArray(), g.max.toArray()],
        zirh: zk && !zk.isEmpty() ? [zk.min.toArray(), zk.max.toArray()] : null, kose };
    },
    grupAnahtar: (charKey, costumeIdx, gunKey) => grupYap(charKey, costumeIdx, gunKey),
    kareAnahtar: (charKey, costumeIdx, gunKey, dir, poz, nisan, kare, boyut) => anahtarYap(charKey, costumeIdx, gunKey, dir, poz, nisan, kare, boyut),
    sonGrup: (kimlik) => { const d = durumlar.get(kimlik); return d && d.sSon ? grupYap(d.sSon.charKey, d.sSon.costumeIdx, d.sSon.gunKey) : null; },
    zirhKutu: (charKey, zirhId) => {
      const rig = rigAl(charKey, 0, "@" + zirhId);
      if (!rig) return null;
      const g = govdeKutusu(THREE, rig);
      const z = rig.govde.getObjectByName("avci_zirh_govde");
      const zk = z ? kemikKutusu(THREE, rig.govde, z) : null;
      return { govde: [g.min.toArray(), g.max.toArray()], zirh: zk && !zk.isEmpty() ? [zk.min.toArray(), zk.max.toArray()] : null };
    },
    // UBT1: ülke botu rig'inin aksesuar durumu. Parçalar adla bulunur (ulke_*); hareket sınaması kemikleri döndürüp parçanın
    // bağlı olduğu kemiğe göre konumunun değişmediğini (birlikte hareket ettiğini) ve dünya konumunun değiştiğini ölçer.
    ulkeRigDurum: (kod) => {
      const no = kod ? ulkeBotNo(kod) : 0;
      const rig = rigAl("bot", no, "");
      if (!rig) return null;
      const say = (kok, ad) => { let n = 0; kok.traverse((m) => { if (m.isMesh && m.parent && m.name === ad) n++; }); return n; };
      const ad = ["ulke_bas", "ulke_govde", "ulke_ton_kulak", "ulke_ton_kusak", "ulke_ton_omuz"];
      const sayilar = Object.fromEntries(ad.map((a) => [a, say(rig.kok, a)]));
      const hepsi = []; rig.kok.traverse((m) => { if (m.isMesh && /^ulke_/.test(m.name)) hepsi.push(m); });
      const baglar = Object.fromEntries(hepsi.map((m) => [m.name + (m.parent === rig.omuzSag ? "_sag" : m.parent === rig.omuzSol ? "_sol" : ""), m.parent === rig.bas ? "bas" : m.parent === rig.govde ? "govde" : m.parent === rig.omuzSag || m.parent === rig.omuzSol ? "omuz" : "?"]));
      let hareket = null;
      const bm = rig.bas.getObjectByName("ulke_bas"), gm = rig.govde.getObjectByName("ulke_govde");
      if (bm || gm) {
        const goreli = (m, kemik) => { rig.kok.updateMatrixWorld(true); return new THREE.Matrix4().copy(kemik.matrixWorld).invert().multiply(m.matrixWorld).elements.slice(); };
        const dunya = (m) => { rig.kok.updateMatrixWorld(true); if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere(); return m.geometry.boundingSphere.center.clone().applyMatrix4(m.matrixWorld).toArray(); };
        const j0 = [rig.govde.rotation.x, rig.bas.rotation.x, rig.kalca.rotation.z];
        const bas0 = bm && { g: goreli(bm, rig.bas), d: dunya(bm) }, gov0 = gm && { g: goreli(gm, rig.govde), d: dunya(gm) };
        rig.govde.rotation.x = j0[0] + 0.35; rig.bas.rotation.x = j0[1] - 0.4; rig.kalca.rotation.z = j0[2] + 0.2;
        const bas1 = bm && { g: goreli(bm, rig.bas), d: dunya(bm) }, gov1 = gm && { g: goreli(gm, rig.govde), d: dunya(gm) };
        rig.govde.rotation.x = j0[0]; rig.bas.rotation.x = j0[1]; rig.kalca.rotation.z = j0[2]; rig.kok.updateMatrixWorld(true);
        const fark = (a, b) => Math.max(...a.map((v, i) => Math.abs(v - b[i])));
        hareket = { basGoreli: bas0 ? fark(bas0.g, bas1.g) : null, basDunya: bas0 ? fark(bas0.d, bas1.d) : null,
          govdeGoreli: gov0 ? fark(gov0.g, gov1.g) : null, govdeDunya: gov0 ? fark(gov0.d, gov1.d) : null };
      }
      return { ulke: rig.ulke || null, sayilar, baglar, hareket };
    },
    modelSay: (charKey, costumeIdx, gunKey) => {
      const o = { parca: 0, ucgen: 0, geo: new Set(), malzeme: new Set() };
      const rig = rigAl(charKey, costumeIdx || 0, gunKey || "");
      if (!rig) return null; // NML2: Meshy modeli henüz yüklenmedi (MSH5: kod iskeleti yok); çağıran bekler, yükleme başlatıldı
      rig.kok.traverse((m) => {
        if (!m.isMesh) return;
        const g = m.geometry;
        o.parca++; o.ucgen += (g.index ? g.index.count : g.attributes.position.count) / 3;
        o.geo.add(g.uuid); o.malzeme.add(m.material.uuid);
      });
      return { parca: o.parca, ucgen: o.ucgen, geo: o.geo.size, malzeme: o.malzeme.size };
    },
  },
};
// TNI1 (20 Ara 2026): giriş ekranı çözünürlük tanısı (?tani=giris): önbellek boyutu, ölçek, çizici sınırları ve GPU
api.tani = (kimlik) => {
  const d = durumAl(kimlik), o = { n: d.gN, olcek: d.gOlcek && +d.gOlcek.toFixed(2), boy: d.gBoyut && Math.round(d.gBoyut), poz: _pozModelCizimSay };
  try {
    const gl = renderer && renderer.getContext();
    if (gl) {
      const ek = gl.getExtension("WEBGL_debug_renderer_info");
      o.gpu = ek ? gl.getParameter(ek.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
      o.tampon = gl.drawingBufferWidth + "x" + gl.drawingBufferHeight; o.tuval = tuval.width + "x" + tuval.height;
      o.aa = gl.getContextAttributes().antialias; o.hafif = _hafif;
    }
  } catch (_) {}
  return o;
};
window.UcAvci = api;
// AZR2: zırh değişince (giy, çıkar, kırıl) eski zırhlı oyuncu grubu korumadan çıkar; menü ısınması yeni anahtarla yeniden başlar
try { document.addEventListener("avcizirh", () => { if (_rolGrup.ben) _grupCizim.delete(_rolGrup.ben); _menuImza = ""; }); } catch (_) { /* sessiz */ }
// ATL1: atlas açıksa okuyucu modül tembel yüklenir (bayrak kapalıyken hiç indirilmez); yüklenemezse bayrak kapanır ve canlı pişirme sürer
function atlasBaslat() {
  import("./avci-atlas.js").then((m) => { _atlas = m.atlasKur({}); }).catch(() => { _atlasAcik = false; });
}
try {
  if (_atlasAcik) atlasBaslat(); // çizici (WebGL) kurulmaz: oyun için gerekmeyebilir; ilk gerçek ihtiyaçta rendererGerek()
  else kur();
  hazir = true;
  api.hazir = true;
  api.ciz = ciz;
  api.namlu = namlu;
  api.namluYerel = namluYerel;
  api.namluAtis = namluAtis;
  api.ayaklar = ayaklar;
  api.destek = () => hazir && !kapali;
  window.dispatchEvent(new Event("uc-avci-hazir"));
  menuIsinma(); // seçili avcı ve bot menüde ısınır
} catch (e) {
  hazir = false;
  try { window.__ucAvciHata = String((e && (e.message || e)) || "bilinmiyor").slice(0, 300); } catch (_) { /* sessiz */ } // MSH6: deneme kaydı (takilma) neden 3D açılmadığını yazar
  window.UcAvci = { hazir: false, ciz: () => false, namlu: () => null, namluYerel: () => null, namluAtis: () => null, destek: () => false, kapat: () => {}, sureEkle: () => {}, kareBitti: () => {}, ayar: _yavasAyar, _test: { ilkOyunCiz: () => {} } };
}

