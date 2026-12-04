// Hayalet Avcıları: kodla kurulan gerçek 3D avcılar (three.js, UC-BOYUT.md).
// Tek gizli WebGL tuvali; her avcı sırayla buraya çizilir ve hemen ctx.drawImage ile 2D tuvale basılır.
import * as THREE from './lib/three.module.min.js';
import { ULKE_BOT, ulkeBotNo, ulkeBotKodu } from './uc-ulke-bot.js';

const BOY = 100; // model dünya birimi: ayak 0, baş tepesi ~100 (kostüm tacı taşabilir)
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
// Top-level betiklerdeki sözlükler (game.js) pencere üzerinden okunur.
function renkler(charKey, costumeIdx) {
  // CHARACTERS ve COSTUMES game.js'te üst düzey const: window'un özelliği değiller ama modülden adıyla erişilir
  const C = (typeof CHARACTERS !== "undefined" && CHARACTERS) || {};
  const K = (typeof COSTUMES !== "undefined" && COSTUMES) || {};
  const c = C[charKey] || C.kinkin || { color: { skin: "#f4d6b5", legs: "#374151" } };
  const liste = K[charKey] || K.kinkin || [{ body: "#1d4ed8", hair: "#7a3e1d" }];
  const cos = liste[costumeIdx] || liste[0] || { body: "#1d4ed8", hair: "#7a3e1d" };
  return {
    c, cos, body: cos.body || "#1d4ed8", hair: cos.hair || "#7a3e1d",
    skin: (c.color && c.color.skin) || "#f4d6b5",
    legs: (c.color && c.color.legs) || "#374151",
    weapon: (c.color && c.color.weapon) || "#9ca3af",
  };
}

function kameraKur() {
  kamera = new THREE.OrthographicCamera(-52.5, 52.5, 52.5, -52.5, 0.1, 600);
  kamera.position.set(0, 110, 60); // yaklaşık 47° yukarıdan, önden (+Z)
  kamera.lookAt(0, 45, 0);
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

// Kinkin'in enerji tabancası (gümüş gövde, camgöbeği parlayan çekirdek). Namlu yerel -Y yönünde;
// kol nişanda -Y'yi +Z'ye çevirdiği için silah ileri (baktığı yön) bakar. Boy yaklaşık baş genişliği.
function silahKur(charKey) {
  switch (charKey) {
    case "veryi": return veryiSilahKur();
    case "kornet": return kornetSilahKur();
    case "mark": return markSilahKur();
    case "kent": return kentSilahKur();
    case "ponko": return ponkoSilahKur();
    case "gul": return gulSilahKur();
    case "rani": return raniSilahKur();
    case "beti": return betiSilahKur();
    case "bot": return botSilahKur();
    default: return kinkinSilahKur();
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
function karSilahDuzelt(s, charKey) {
  s.silahDunya = null; s.dinlen = undefined; s.nisan = undefined; s.ok = null;
  s.grup.scale.setScalar(1);
  s.grup.position.set(0, 0, 0);
  for (const r of rigler.values()) {
    if (r.silahGrup !== s.grup) continue;
    r.silahDunya = null; r.silahAci = null; r.silahOk = null;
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
  for (const [ak, v] of [..._onbellek]) if (eslesir(v.charKey, v.gunKey)) onbellekSil(ak, v, true);
  for (const g of [..._isinmaBasladi]) { const a = g.split("|"); if (eslesir(a[0], a[2])) _isinmaBasladi.delete(g); }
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
    case "gokkusagi": {
      const s = silahDukkanKur("lazer");
      for (const [x, renk] of [[-2.6, "#ef4444"], [0, "#22c55e"], [2.6, "#3b82f6"]]) susKure(s, 2.2, renk, x, 3.5);
      return s;
    }
    default: return null;
  }
}

// Karaktere özel parçalar: yalnız saç/başlık, kıyafet ve silah burada; gövde, yüz, eller ve bacaklar ortak.
const KARAKTER_3D = {
  kinkin: {
    govde(govde, r) {
      const omuzRenk = acik(r.body, 0.7);
      govde.add(kutu(15, 16, 1.8, acik(r.body, 0.35), 0, 15, 8.4)); // tulum göğsü
      for (const x of [-13, 13]) {                                   // açık omuzluklar
        govde.add(kutu(11, 8, 18, omuzRenk, x, 24, 0));
        govde.add(kutu(12, 2, 19, acik(omuzRenk, 0.25), x, 28, 0));
      }
      govde.add(kutu(28, 4.5, 17, "#6b3f1d", 0, 1, 0));   // kahverengi kemer
      govde.add(kutu(5, 3, 1.8, "#fbbf24", 0, 1, 8.7));   // altın toka
      govde.add(kutu(9, 11, 7, "#7c4a1e", 12, 3, -8));    // yan çanta
      govde.add(kutu(10, 2.5, 8, "#5c3a14", 12, 9, -8));  // çanta kapağı
    },
    sac(bas, r) {
      const sac = r.hair;
      bas.add(konturla(kutu(42, 13, 40, sac, 0, 37, 0)));  // saç tepesi
      bas.add(kutu(7, 17, 38, sac, -20, 29, 0));           // yan saçlar
      bas.add(kutu(7, 17, 38, sac, 20, 29, 0));
      // Dağınık saç tutamları: birkaç eğik kutu (düz tek kutu değil)
      const tutamlar = [[-14, -3, 0.35, 12, 11, 12], [-3, 3, -0.4, 14, 13, 14], [9, -4, 0.45, 12, 10, 12],
        [17, 6, -0.25, 8, 9, 10], [-18, 7, 0.2, 8, 9, 10], [4, 9, 0.15, 10, 10, 11]];
      for (const [x, z, egim, w, h, d] of tutamlar) {
        const t = kutu(w, h, d, sac, x, 43 + h * 0.25, z);
        t.rotation.z = egim; t.rotation.x = z * 0.012;
        bas.add(t);
      }
      // Alnın üstüne düşen kahküller
      for (const [x, y, egim, w, h] of [[-14, 33, -0.3, 9, 10], [-5, 31, 0.2, 10, 12], [4, 32, -0.25, 9, 11], [13, 34, 0.35, 8, 9]]) {
        const k = kutu(w, h, 5, sac, x, y, 19.6);
        k.rotation.z = egim;
        bas.add(k);
      }
    },
    basAksesuar(bas, r, costumeIdx) {
      if (costumeIdx === 1) { // Pembe Prenses: küçük altın taç
        bas.add(konturla(kutu(15, 4, 15, "#fbbf24", 0, 45, 0), 1.05));
        for (const x of [-5, 0, 5]) bas.add(kutu(3, 6, 3, "#fbbf24", x, 48.5, 0));
      }
    },
    silah() { return kinkinSilahKur(); },
  },
};

// Ortak yüz (gözler, gülümseme, yanaklar). KARAKTER_3D.yuz === false olanlar kendi yüzünü kurar.
function yuzCiz(bas, r, gozler, gozRenk = "#111827") {
  const sac = r.hair;
  for (const yon of [-1, 1]) {
    bas.add(kutu(10, 12, 2.5, "#ffffff", yon * 9, 23, 19.2));           // beyaz göz
    const goz = kutu(5.4, 7, 2, gozRenk, yon * 9, 22.5, 20.4);          // bebek
    bas.add(goz); gozler.push(goz);
    bas.add(kutu(2.2, 2.2, 1, "#ffffff", yon * 9 - 1.8, 25.6, 21.2));   // parlak nokta
    bas.add(kutu(6, 1.8, 1.6, sac, yon * 9, 31, 19.8));                 // küçük kaş
  }
  bas.add(kutu(6, 1.6, 1.4, "#7c2d12", 0, 15.5, 19.7));                 // gülümseme ortası
  for (const yon of [-1, 1]) {
    const dudak = kutu(3.5, 1.5, 1.2, "#7c2d12", yon * 4.2, 16.3, 19.6);
    dudak.rotation.z = yon * 0.5;
    bas.add(dudak);
  }
  for (const yon of [-1, 1]) bas.add(kutu(6, 3.5, 1.4, "#f9a8d4", yon * 14, 16, 19.2)); // pembe yanaklar
}
// Ortak bacak: üst parça, bot ve taban. K.bot === false ise ayak da giysi renginde.
function bacakCiz(g, renk, K, r) {
  const boy = K.bacakBoy || 26;
  g.add(kutu(9, boy, 10, renk, 0, -boy / 2, 0));
  if (K.bot === false) {
    g.add(kutu(10, 6, 12, K.ayakRenk ? K.ayakRenk(r || {}) : renk, 0, -boy - 1, 1)); // yalınayak
  } else {
    g.add(kutu(10, 8, 13, K.botRenk || "#374151", 0, -boy - 1, 1));   // bot (varsayılan koyu gri)
    g.add(kutu(11, 3, 14, K.tabanRenk || "#9ca3af", 0, -boy - 4.5, 1)); // açık taban
  }
}

// ===== Yumuşak model kurucusu (3D1: yeniden kurulan Kinkin) =====
// Bir eklemin bütün parçaları tek geometride birleştirilir (renk köşe renginde), kontur da tek kabuktur.
// Böylece çizim çağrısı azalır; üçgenler kutu köşelerine değil yuvarlak yüzeylere harcanır.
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
function kinkinIskelet(costumeIdx, gunKey) {
  const r = renkler("kinkin", costumeIdx);
  const K = KARAKTER_3D.kinkin;
  const ten = r.skin, ust = r.body, sac = r.hair;
  const ustKoyu = koyu(ust, 0.2), acikMavi = acik(ust, 0.3);
  const pant = karistir(ust, "#1b1a4a", 0.42), pantKoyu = koyu(pant, 0.22);
  const kemer = "#5b3a21", kese = "#74482a", keseKoyu = "#4e3019", toka = "#cfd6e0";
  const bot = "#544e5a", botKoyu = "#2f2b34", botAcik = "#6d6672", kayis = "#b3b9c6";
  const sacAcik = acik(sac, 0.16), sacKoyu = koyu(sac, 0.2);

  const kok = grup();
  const kalca = grup(0, 32, 0); kok.add(kalca);
  const govde = grup(); kalca.add(govde);
  yapi().ekle(YG.kutu(23, 10, 15, 0.45, 2), pant, 0, -3, 0, { kontur: 0 }).bitir(kalca); // kalça (bacak başlarını örter)

  // Gövde: tulum üstü, yaka, fermuar, omuzluklar, kemer ve keseler
  const gv = yapi();
  gv.ekle(YG.kutu(25, 27, 16.5, 0.42, 3), ust, 0, 14.5, 0);
  gv.ekle(YG.silindir(1, 1, 10), ten, 0, 28, 0, { s: [5.6, 4, 5.6], kontur: 0 });                 // boyun
  gv.ekle(YG.kutu(9, 6, 5, 0.4, 1), ustKoyu, -5.2, 27.2, 4.6, { r: [0.25, 0.35, 0.45], kontur: 0 }); // dik yaka (iki kanat)
  gv.ekle(YG.kutu(9, 6, 5, 0.4, 1), ustKoyu, 5.2, 27.2, 4.6, { r: [0.25, -0.35, -0.45], kontur: 0 });
  gv.ekle(YG.kutu(12, 5, 5, 0.4, 1), ustKoyu, 0, 27, -5.2, { kontur: 0 });
  gv.ekle(YG.kutu(1.5, 20, 1.2, 0.3, 1), acikMavi, 0, 15, 8.2, { kontur: 0 });                     // fermuar
  for (const yon of [-1, 1]) {
    gv.ekle(YG.kutu(1, 16, 1, 0.3, 1), ustKoyu, yon * 6.5, 15, 8.15, { r: [0, 0, yon * 0.1], kontur: 0 }); // dikişler
    gv.ekle(YG.kutu(9.6, 4.6, 12.4, 0.45, 2), acikMavi, yon * 12.6, 26, 0, { r: [0, 0, -yon * 0.32] });    // omuzluk
    gv.ekle(YG.kutu(8, 1.4, 10.6, 0.45, 1), acik(acikMavi, 0.28), yon * 13.2, 28.1, 0, { r: [0, 0, -yon * 0.32], kontur: 0 });
  }
  gv.ekle(YG.kutu(26.4, 4.8, 17.8, 0.4, 2), kemer, 0, 1.6, 0, { kontur: 0 });
  gv.ekle(YG.kutu(6.4, 5.6, 1.8, 0.25, 1), toka, 0, 1.6, 8.8, { kontur: 0 });
  gv.ekle(YG.kutu(3.2, 2.6, 2, 0.25, 1), "#7b8494", 0, 1.6, 9.1, { kontur: 0 });
  gv.ekle(YG.kutu(8.6, 8.4, 5.4, 0.35, 2), kese, -9, 0.2, 9.2, { kontur: 0.8 });                   // ön kese
  gv.ekle(YG.kutu(9, 3.4, 5.8, 0.4, 1), keseKoyu, -9, 3.2, 9.3, { kontur: 0 });
  gv.ekle(YG.kutu(1.6, 1.6, 1, 0.3, 1), toka, -9, 1.6, 12.3, { kontur: 0 });
  gv.ekle(YG.kutu(5.4, 8, 8.4, 0.35, 2), kese, 13.4, 0.4, -1.5, { kontur: 0 });                  // yan kese
  gv.ekle(YG.kutu(5.8, 3.2, 8.8, 0.4, 1), keseKoyu, 13.5, 3.2, -1.5, { kontur: 0 });
  gv.bitir(govde);

  // Baş: yuvarlak kafa, kulaklar, burun, kaş, gülümseme, yanak
  const bas = grup(0, 28, 5); govde.add(bas); // öne alındı: kalkık başın ağırlığı gövdenin üstünde kalsın
  bas.rotation.x = -0.26; // kamera yukarıdan bakar: yüz görünsün diye baş hafif kalkık
  const BM = [0, 20, 0], BR = [21, 19.6, 19.6]; // baş merkezi ve yarıçapları
  const yuzZ = (x, y) => BM[2] + BR[2] * Math.sqrt(Math.max(0.05, 1 - (x / BR[0]) ** 2 - ((y - BM[1]) / BR[1]) ** 2));
  const bs = yapi();
  bs.ekle(YG.kure(18, 11), ten, BM[0], BM[1], BM[2], { s: BR });
  const tenGolge = karistir(ten, "#d9906f", 0.4);
  for (const yon of [-1, 1]) {
    bs.ekle(YG.kure(8, 6), ten, yon * 20.6, 17.5, -1, { s: [3.4, 5, 3.2], kontur: 0 });          // kulak
    bs.ekle(YG.kure(6, 4), tenGolge, yon * 21.8, 17.5, -0.4, { s: [2, 3, 1.8], kontur: 0 });
    bs.ekle(YG.kutu(9, 3, 2.4, 0.45, 2), sacKoyu, yon * 8.4, 25.3, yuzZ(8.4, 25.3) + 0.1,
      { r: [-0.3, yon * 0.42, yon * 0.3], kontur: 0 });                                            // kararlı kaş
    bs.ekle(YG.kure(8, 4), karistir(ten, "#f2928c", 0.4), yon * 13.2, 13.6, yuzZ(13.2, 13.6) - 0.5,
      { s: [3.3, 2, 0.9], r: [0.3, yon * 0.7, 0], kontur: 0 });                                    // hafif yanak
  }
  bs.ekle(YG.kure(6, 4), tenGolge, 0, 16, yuzZ(0, 16) - 0.3, { s: [1.7, 1.4, 1.5], kontur: 0 });   // burun
  bs.ekle(YG.yay(2.3), "#7a2f1c", 0.8, 14.6, yuzZ(0.8, 11.4) + 0.2,
    { s: [4.2, 4.2, 4.6], r: [0.35, 0, -Math.PI / 2 - 1.15 + 0.12], kontur: 0 });                    // tek yana kalkık gülümseme
  bs.bitir(bas);

  // Gözler ayrı ağ: canlandir göz kırpmada scale.y'yi kısar
  const gozler = [];
  for (const yon of [-1, 1]) {
    const gx = 8.3, gy = 19.2;
    const g = yapi()
      .ekle(YG.kure(10, 6), "#ffffff", 0, 0, 0, { s: [4.5, 5.6, 1.1], kontur: 0 })
      .ekle(YG.kure(10, 6), "#2a160d", yon * 0.5, -0.2, 0.6, { s: [3.6, 4.9, 1], kontur: 0 })
      .bitir(bas);
    g.add(new THREE.Mesh(YG.kure(6, 4), parlakMalzeme("#ffffff")));
    g.children[0].scale.set(1.25, 1.5, 0.5);
    g.children[0].position.set(yon * 0.5 - 1.2, 1.8, 1.35);
    g.position.set(yon * gx, gy, yuzZ(gx, gy) - 0.55);
    g.rotation.y = yon * 0.4;
    gozler.push(g);
  }

  // Saç: arkaya yatık kapak + tepeden dışa savrulan sivri tutamlar + alna düşen kâkül (tek ağ, tek kontur)
  const sc = yapi();
  sc.ekle(YG.kapak(16, 6, 1.72), sac, 0, 21.2, -0.4, { s: [22.4, 21, 21.4], r: [-0.42, 0, 0] });
  const SM = new THREE.Vector3(0, 21, 0);
  const _X = new THREE.Vector3(), _Y = new THREE.Vector3(), _Z = new THREE.Vector3(), _d = new THREE.Vector3();
  // az: 0 ön (+Z), 90 = +X; yuk: yükseklik açısı. savur: büyüme yönüne eklenen vektör; buk: ucun kıvrıldığı yön.
  const tutam = (az, yuk, boy, en, o = {}) => {
    const a = az * Math.PI / 180, e = yuk * Math.PI / 180;
    _d.set(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e));
    const taban = new THREE.Vector3(_d.x * 22.4, _d.y * 21, _d.z * 21.4).multiplyScalar(o.gomme || 0.8).add(SM);
    const sv = o.savur || [0, 0, 0], donme = o.donme === undefined ? 0.35 : o.donme;
    _Y.set(_d.x + sv[0] + Math.cos(a) * donme, _d.y + sv[1], _d.z + sv[2] - Math.sin(a) * donme).normalize();
    const b = o.buk || [0, -1, 0];
    _X.set(b[0], b[1], b[2]); _X.addScaledVector(_Y, -_X.dot(_Y));
    if (_X.lengthSq() < 1e-4) _X.set(1, 0, 0).addScaledVector(_Y, -_Y.x);
    _X.normalize(); _Z.crossVectors(_X, _Y);
    const m = new THREE.Matrix4().makeBasis(_X.clone().multiplyScalar(en), _Y.clone().multiplyScalar(boy), _Z.clone().multiplyScalar(en * (o.yassi || 0.72)));
    m.setPosition(taban);
    sc.ekle(YG.tutam(o.k === undefined ? 0.4 : o.k), o.renk || sac, 0, 0, 0, { m, kontur: o.kontur === undefined ? 1 : o.kontur });
  };
  // Tepe: öne-yana kıvrılan büyük tutam ve çevresinde fırıldak gibi yatan dörtlü
  tutam(15, 74, 12.5, 8.4, { savur: [0.7, -0.1, 0.6], buk: [1, -0.5, 0.6], k: 0.6, renk: sacAcik, donme: 0 });
  [[70, 56, 11.5, 8.2], [150, 58, 12, 8.6], [225, 58, 12, 8.6], [300, 56, 11.5, 8.2]]
    .forEach(([az, yuk, boy, en], i) => tutam(az, yuk, boy, en, { donme: 0.9, k: 0.5, renk: i % 2 ? sac : sacAcik }));
  // Orta halka: yanlara ve arkaya çıkan sivri uçlar (siluetin dikenleri)
  [[68, 22, 12, 8.2], [108, 26, 13, 8.6], [148, 20, 11.5, 8.8], [180, 28, 11, 8.8], [212, 20, 11.5, 8.8],
    [252, 26, 13, 8.6], [292, 22, 12, 8.2]]
    .forEach(([az, yuk, boy, en], i) => tutam(az, yuk, boy, en, { savur: [0, 0.15, 0], donme: 0.55, k: 0.5, renk: i % 3 === 1 ? sacAcik : sac }));
  // Ense: aşağı sarkan kısa uçlar
  [[130, -8, 9.5, 7.6], [180, -6, 10, 8], [230, -8, 9.5, 7.6]]
    .forEach(([az, yuk, boy, en]) => tutam(az, yuk, boy, en, { savur: [0, -0.75, 0], buk: [0, -1, 0], k: 0.3, renk: sacKoyu, donme: 0.15 }));
  for (const yon of [-1, 1]) // favoriler
    tutam(yon * 74, 6, 9, 4.6, { savur: [0, -1.3, 0.25], buk: [0, 0, 1], k: 0.25, renk: sacKoyu, donme: 0, gomme: 0.9, kontur: 0 });
  // Kâkül: alnın üstünden +X'e taranmış, uçları aşağı bakan üç tutam
  [[-30, 52, 9.5, 7.6, sac], [0, 56, 10.5, 8.4, sacAcik], [30, 52, 9.5, 7.6, sac]]
    .forEach(([az, yuk, boy, en, renk]) => tutam(az, yuk, boy, en,
      { savur: [0.5, -1.5, 0.3], buk: [1, -0.4, 0], k: 0.45, renk, donme: 0, gomme: 0.9, yassi: 0.6, kontur: 0 }));
  sc.bitir(bas);
  if (K.basAksesuar && costumeIdx === 1) { // Pembe Prenses tacı: tutamların üstünde dursun
    const tac = grup(0, 4.5, -1); bas.add(tac);
    K.basAksesuar(tac, r, costumeIdx);
  }

  // Kollar: kısa tulum kolu, açık kıvrık kol ağzı, çıplak ön kol, yumruk.
  // Zengin animasyon (klip) için kol ikiye ayrılır: üst kol (kol) + dirsek eklemi (dirsek) + ön kol ve el. Dinlenme duruşunda
  // eski tek parça kolla aynı görünür (dirsek -11'de, ön kol ve el aynı dünya konumunda).
  const kolKur = (yon) => {
    const omuz = grup(yon * 15, 24, 0); govde.add(omuz);
    const kol = grup(); omuz.add(kol);
    yapi()
      .ekle(YG.kapsul(4.7, 7, 8), ust, 0, -5, 0)
      .ekle(YG.silindir(1, 1, 8), acikMavi, 0, -10.4, 0, { s: [5.5, 3.8, 5.5], kontur: 0 })
      .bitir(kol);
    const dirsek = grup(0, -11, 0); kol.add(dirsek);
    yapi()
      .ekle(YG.kapsul(3.9, 6.5, 8), ten, 0, -4.2, 0)
      .bitir(dirsek);
    const el = grup(0, -9, 0); dirsek.add(el);
    yapi()
      .ekle(YG.kure(10, 6), ten, 0, -2.4, 0, { s: [5, 5.2, 5.2] })
      .bitir(el);
    return { omuz, kol, dirsek, el };
  };
  const sag = kolKur(1), sol = kolKur(-1);
  const silah = silahUcuBul((gunKey && silahDukkanKur(gunKey)) || karSilahGlb("kinkin", kinkinSilahKur()));
  sag.el.add(silah.grup);

  // Bacaklar: bol kargo pantolon, cep, kalın bot (konç, burun, taban, kayış).
  // Klip için üç parça: uyluk (bacak) > baldır + konç (diz, y -16,5) > ayak (bilek, y -28). Dinlenmede eski tek parça bacakla aynıdır.
  const bacakKur = (yon) => {
    const b = grup(yon * 7, 0, 0); kalca.add(b);
    yapi()
      .ekle(YG.kutu(11, 19, 12, 0.42, 3), pant, 0, -8.5, 0)
      .ekle(YG.kutu(2.4, 7, 7.4, 0.35, 1), pantKoyu, yon * 5.2, -9.5, 0.2, { kontur: 0 })        // kargo cebi
      .ekle(YG.kutu(2.8, 2.4, 7.8, 0.4, 1), pant, yon * 5.3, -6.6, 0.2, { kontur: 0 })
      .bitir(b);
    const diz = grup(0, -16.5, 0); b.add(diz);
    yapi()
      .ekle(YG.kutu(11.8, 5, 12.8, 0.45, 2), pant, 0, -0.5, 0.2, { kontur: 0 })                                  // bota giren büzgü
      .ekle(YG.kutu(11.2, 9, 12, 0.35, 2), bot, 0, -6.1, 0.3)                                      // konç
      .ekle(YG.kutu(11.9, 2.4, 12.7, 0.3, 1), kayis, 0, -3.9, 0.3, { kontur: 0 })               // konç kayışı
      .ekle(YG.kutu(3.4, 3.2, 1.4, 0.3, 1), "#7b8494", 0, -3.9, 6.6, { kontur: 0 })
      .bitir(diz);
    const bilek = grup(0, -11.5, 0); diz.add(bilek);
    yapi()
      .ekle(YG.kutu(12, 8.4, 17.6, 0.46, 3), bot, 0, 1.4, 2.6)                                   // burun
      .ekle(YG.kutu(10.4, 4, 7, 0.5, 1), botAcik, 0, 3.6, 7.6, { kontur: 0 })                    // burun parlaması
      .ekle(YG.kutu(12.8, 3, 18.6, 0.4, 2), botKoyu, 0, -2.5, 2.6, { kontur: 0 })                                // taban
      .bitir(bilek);
    const taban = new THREE.Object3D(); taban.position.set(0, -4, 0); bilek.add(taban); // taban noktası (ayak kilidi ölçümü)
    return { b, diz, bilek, taban };
  };
  const bSag = bacakKur(1), bSol = bacakKur(-1);

  return {
    kok, kalca, govde, bas, gozler, namlu: silah.namlu,
    omuzSag: sag.omuz, kolSag: sag.kol, elSag: sag.el, omuzSol: sol.omuz, kolSol: sol.kol, elSol: sol.el,
    bacakSag: bSag.b, bacakSol: bSol.b,
    // Klip eklemleri (dönüşleri yalnız rig.klip varken canlandir sürer; yoksa 0'da kalır)
    dirsekSag: sag.dirsek, dirsekSol: sol.dirsek, dizSag: bSag.diz, dizSol: bSol.diz, bilekSag: bSag.bilek, bilekSol: bSol.bilek,
    tabanNokSag: bSag.taban, tabanNokSol: bSol.taban,
    silahGrup: silah.grup,
    silahOk: silah.ok || null,
    silahAci: silah.dinlen !== undefined ? { dinlen: silah.dinlen, nisan: silah.nisan || 0 } : null,
    silahDunya: silah.silahDunya || null,
  };
}

// ===== 3D2: bütün avcılar için ortak yumuşak kurucu (Kinkin'in yapısı) =====
// Aynı iskelet (kok > kalca > govde > bas, omuz > kol > el, bacak), aynı ölçüler, aynı kontur ve gölge.
// Her avcı yalnız kendine özgü parçaları kancalarla verir; gövde, baş, kol ve bacak ortak yapı taşlarıyla kurulur.
YG.koni = (kenar = 8) => tabanGeo(`n|${kenar}`, () => new THREE.ConeGeometry(1, 1, kenar));
YG.halka = (tup = 0.22, kenar = 6, seg = 14) => tabanGeo(`h|${tup}|${kenar}|${seg}`, () => new THREE.TorusGeometry(1, tup, kenar, seg));
YG.sekiz = () => tabanGeo("o", () => new THREE.OctahedronGeometry(1, 0));
// Eğri boyunca boru (yay gövdesi); anahtar geometri önbelleği içindir.
YG.boru = (anahtar, noktalar, yaricap, seg = 20, kenar = 6) => tabanGeo(`b|${anahtar}`, () =>
  new THREE.TubeGeometry(new THREE.CatmullRomCurve3(noktalar.map(([x, y, z]) => new THREE.Vector3(x, y, z))), seg, yaricap, kenar, false));

// Saç tutamı yerleştirici: Kinkin'deki tutam() işlevinin genel hali. SM baş merkezi, R yarıçaplar.
function tutamci(sc, SM, R) {
  const _X = new THREE.Vector3(), _Y = new THREE.Vector3(), _Z = new THREE.Vector3(), _d = new THREE.Vector3();
  return (az, yuk, boy, en, o = {}) => {
    const a = az * Math.PI / 180, e = yuk * Math.PI / 180;
    _d.set(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e));
    const taban = new THREE.Vector3(_d.x * R[0], _d.y * R[1], _d.z * R[2]).multiplyScalar(o.gomme || 0.8).add(SM);
    const sv = o.savur || [0, 0, 0], donme = o.donme === undefined ? 0.35 : o.donme;
    _Y.set(_d.x + sv[0] + Math.cos(a) * donme, _d.y + sv[1], _d.z + sv[2] - Math.sin(a) * donme).normalize();
    const b = o.buk || [0, -1, 0];
    _X.set(b[0], b[1], b[2]); _X.addScaledVector(_Y, -_X.dot(_Y));
    if (_X.lengthSq() < 1e-4) _X.set(1, 0, 0).addScaledVector(_Y, -_Y.x);
    _X.normalize(); _Z.crossVectors(_X, _Y);
    const m = new THREE.Matrix4().makeBasis(_X.clone().multiplyScalar(en), _Y.clone().multiplyScalar(boy), _Z.clone().multiplyScalar(en * (o.yassi || 0.72)));
    m.setPosition(taban);
    sc.ekle(YG.tutam(o.k === undefined ? 0.4 : o.k), o.renk, 0, 0, 0, { m, kontur: o.kontur === undefined ? 1 : o.kontur });
  };
}
// Ortak yüz: kulak, kaş, yanak, burun, gülümseme (ten ağına eklenir). Yüz yüzeyi z'sini döndürür.
function yumYuz(bs, c, BR, o = {}) {
  const yuzZ = (x, y) => BR[2] * Math.sqrt(Math.max(0.05, 1 - (x / BR[0]) ** 2 - ((y - 20) / BR[1]) ** 2));
  const ten = c.ten, tenGolge = karistir(ten, "#d9906f", 0.4);
  const kas = o.kas || koyu(c.sac, 0.2);
  for (const yon of [-1, 1]) {
    if (o.kulak !== false) {
      bs.ekle(YG.kure(7, 5), ten, yon * (BR[0] - 0.4), 17.5, -1, { s: [3.4, 5, 3.2], kontur: 0 });
      bs.ekle(YG.kure(5, 3), tenGolge, yon * (BR[0] + 0.8), 17.5, -0.4, { s: [2, 3, 1.8], kontur: 0 });
    }
    if (o.kas !== null) {
      const ks = o.kasS || 1;
      bs.ekle(YG.kutu(9 * ks, 3 * ks, 2.4, 0.45, 1), kas, yon * 8.4, 25.3 + (o.kasY || 0), yuzZ(8.4, 25.3) + 0.1,
        { r: [-0.3, yon * 0.42, yon * (o.kasAci === undefined ? 0.3 : o.kasAci)], kontur: 0 });
    }
    if (o.yanak !== false) {
      bs.ekle(YG.kure(6, 3), karistir(ten, "#f2928c", 0.4), yon * 13.2, 13.6, yuzZ(13.2, 13.6) - 0.5,
        { s: [3.3, 2, 0.9], r: [0.3, yon * 0.7, 0], kontur: 0 });
    }
  }
  if (o.burun !== false) bs.ekle(YG.kure(6, 4), tenGolge, 0, 16, yuzZ(0, 16) - 0.3, { s: [1.7, 1.4, 1.5], kontur: 0 });
  if (o.agiz !== false) {
    bs.ekle(YG.yay(2.3), o.agizRenk || "#7a2f1c", o.agizX || 0, 14.6, yuzZ(0.8, 11.4) + 0.2,
      { s: [4.2, 4.2, 4.6], r: [0.35, 0, -Math.PI / 2 - 1.15 + (o.agizEgim || 0)], kontur: 0 });
  }
  return yuzZ;
}
// Gözler ayrı ağ: canlandir göz kırpmada scale.y'yi kısar.
function yumGozler(bas, yuzZ, o = {}) {
  const gozler = [];
  const bebek = o.bebek || "#2a160d", es = o.boy || 1;
  for (const yon of [-1, 1]) {
    const gx = 8.3, gy = o.gy || 19.2;
    const g = yapi()
      .ekle(YG.kure(10, 6), "#ffffff", 0, 0, 0, { s: [4.5 * es, 5.6 * es, 1.1], kontur: 0 })
      .ekle(YG.kure(10, 6), bebek, yon * 0.5, -0.2, 0.6, { s: [3.6 * es, 4.9 * es, 1], kontur: 0 })
      .bitir(bas);
    g.add(new THREE.Mesh(YG.kure(6, 4), parlakMalzeme("#ffffff")));
    g.children[0].scale.set(1.25, 1.5, 0.5);
    g.children[0].position.set(yon * 0.5 - 1.2, 1.8, 1.35);
    g.position.set(yon * gx, gy, yuzZ(gx, gy) - 0.55);
    g.rotation.y = yon * 0.4;
    gozler.push(g);
  }
  return gozler;
}
// Bacak üstü (pantolon) ve bot: kalça yüksekliği K'ya göre; K=32 Kinkin'le aynıdır.
function pantCiz(by, K, renk, yon, o = {}) {
  const alt = o.alt === undefined ? -K + 14 : o.alt, L = 1 - alt;
  by.ekle(YG.kutu(o.gen || 11, L, 12, 0.42, 3), renk, 0, 1 - L / 2, 0);
  by.ekle(YG.kutu((o.gen || 11) + 0.8, 5, 12.8, 0.45, 2), renk, 0, alt + 1, 0.2, { kontur: 0 });
  if (o.cep) {
    by.ekle(YG.kutu(2.4, 7, 7.4, 0.35, 1), koyu(renk, 0.22), yon * 5.2, -9.5, 0.2, { kontur: 0 });
    by.ekle(YG.kutu(2.8, 2.4, 7.8, 0.4, 1), renk, yon * 5.3, -6.6, 0.2, { kontur: 0 });
  }
}
function botCiz(by, K, o = {}) {
  const B = -K, kb = o.kb || 9, bot = o.bot || "#544e5a";
  by.ekle(YG.kutu(11.2, kb, 12, 0.35, 2), bot, 0, B + 5 + kb / 2 - 0.1, 0.3);                       // konç
  by.ekle(YG.kutu(12, 8.4, 17.6, 0.46, 3), bot, 0, B + 5.4, 2.6);                                  // burun
  if (o.botAcik) by.ekle(YG.kutu(10.4, 4, 7, 0.5, 1), o.botAcik, 0, B + 7.6, 7.6, { kontur: 0 });   // burun parlaması
  by.ekle(YG.kutu(12.8, 3, 18.6, 0.4, 2), o.taban || "#2f2b34", 0, B + 1.5, 2.6, { kontur: 0 });     // taban
  if (o.kayis) {
    by.ekle(YG.kutu(11.9, 2.4, 12.7, 0.3, 1), o.kayis, 0, B + 5 + kb - 1.2, 0.3, { kontur: 0 });   // konç bandı
    if (o.toka) by.ekle(YG.kutu(3.4, 3.2, 1.4, 0.3, 1), o.toka, 0, B + 5 + kb - 1.2, 6.6, { kontur: 0 });
  }
  if (o.bag) { // bağcık: ön yüzde iki sıra küçük bant
    for (let i = 0; i < 3; i++) by.ekle(YG.kutu(5.4, 0.9, 1, 0.3, 1), o.bag, 0, B + 8 + i * 2.6, 6.4 + i * 0.1, { r: [0.2, 0, 0], kontur: 0 });
  }
}

// Ortak kurucu. T: renk(r, idx) -> c'ye eklenir; govde(gv, c); govdeEk(govde, c); bas(bs, c, yuzZ); sac(bas, c, yuzZ);
// kol(c) -> {ust, manset, mansetY, on, el}; kolEk(ky, yon, c); bacak(by, yon, c); kalca(kalca, c); silah(c).
function yumKur(charKey, costumeIdx, gunKey, T) {
  const r = renkler(charKey, costumeIdx);
  const c = { r, idx: costumeIdx, ten: r.skin, ust: r.body, sac: r.hair, cos: r.cos, K: T.kalcaY || 32 };
  if (T.renk) Object.assign(c, T.renk(r, costumeIdx));
  const K = c.K, BR = T.basR || [21, 19.6, 19.6];
  c.BR = BR;
  const pant = c.pant || koyu(c.ust, 0.3);
  const kok = grup();
  const kalca = grup(0, K, 0); kok.add(kalca);
  const govde = grup(); kalca.add(govde);
  if (T.kalca) T.kalca(kalca, c);
  else yapi().ekle(YG.kutu(23, 10, 15, 0.45, 2), pant, 0, -3, 0, { kontur: 0 }).bitir(kalca);

  // Gövde
  const gd = T.govdeBoyut || [25, 27, 16.5];
  const gv = yapi();
  if (T.govdeTemel !== false) gv.ekle(YG.kutu(gd[0], gd[1], gd[2], 0.42, 3), c.govdeRenk || c.ust, 0, 14.5, 0);
  if (T.boyun !== false) gv.ekle(YG.silindir(1, 1, 10), c.ten, 0, 28, 0, { s: [5.6, 4, 5.6], kontur: 0 });
  if (T.govde) T.govde(gv, c);
  gv.bitir(govde);
  if (T.govdeEk) T.govdeEk(govde, c);

  // Baş: yuvarlak kafa; kamera yukarıdan baktığı için hafif kalkık
  const bas = grup(0, T.basY === undefined ? 28 : T.basY, T.basZ === undefined ? 5 : T.basZ); govde.add(bas);
  bas.rotation.x = T.basEgim === undefined ? -0.26 : T.basEgim;
  const bs = yapi();
  if (T.basKur) T.basKur(bs, c);
  else bs.ekle(YG.kure(18, 11), c.basRenk || c.ten, 0, 20, 0, { s: BR });
  const yuzZ = T.yuz === false ? ((x, y) => BR[2] * Math.sqrt(Math.max(0.05, 1 - (x / BR[0]) ** 2 - ((y - 20) / BR[1]) ** 2)))
    : yumYuz(bs, c, BR, T.yuzOpt || {});
  if (T.bas) T.bas(bs, c, yuzZ);
  bs.bitir(bas);
  const gozler = T.goz ? T.goz(bas, c, yuzZ) : (T.yuz === false ? [] : yumGozler(bas, yuzZ, T.gozOpt || {}));
  if (T.sac) T.sac(bas, c, yuzZ);

  // Kollar
  const KL = Object.assign({ ust: c.ust, manset: acik(c.ust, 0.3), mansetY: -10.4, on: c.ten, el: c.ten }, T.kol ? T.kol(c) : {});
  const kolKur = (yon) => {
    const omuz = grup(yon * (T.omuzX || 14), 24, 0); govde.add(omuz);
    const kol = grup(); omuz.add(kol);
    const ky = yapi();
    ky.ekle(YG.kapsul(4.7, 7, 6), KL.ust, 0, -5, 0);
    if (KL.manset) ky.ekle(YG.silindir(1, 1, 8), KL.manset, 0, KL.mansetY, 0, { s: [5.5, 3.8, 5.5], kontur: 0 });
    ky.ekle(YG.kapsul(3.9, 6.5, 6), KL.on, 0, -15.2, 0);
    if (T.kolEk) T.kolEk(ky, yon, c);
    ky.bitir(kol);
    const el = grup(0, -20, 0); kol.add(el);
    yapi().ekle(YG.kure(10, 6), KL.el, 0, -2.4, 0, { s: [5, 5.2, 5.2] }).bitir(el);
    return { omuz, kol, el };
  };
  const sag = kolKur(1), sol = kolKur(-1);
  const silah = silahUcuBul((gunKey && silahDukkanKur(gunKey)) || karSilahGlb(charKey, T.silah(c)));
  sag.el.add(silah.grup);

  // Bacaklar
  const bacakKur = (yon) => {
    const b = grup(yon * (T.bacakX || 7), 0, 0); kalca.add(b);
    const by = yapi();
    if (T.bacak) T.bacak(by, yon, c);
    else { pantCiz(by, K, pant, yon, c.pantOpt || {}); botCiz(by, K, c.botOpt || {}); }
    by.bitir(b);
    return b;
  };
  const bacakSag = bacakKur(1), bacakSol = bacakKur(-1);

  return {
    kok, kalca, govde, bas, gozler, namlu: silah.namlu,
    omuzSag: sag.omuz, kolSag: sag.kol, elSag: sag.el, omuzSol: sol.omuz, kolSol: sol.kol, elSol: sol.el, bacakSag, bacakSol,
    silahGrup: silah.grup,
    silahOk: silah.ok || null,
    silahAci: silah.dinlen !== undefined ? { dinlen: silah.dinlen, nisan: silah.nisan || 0 } : null,
    silahDunya: silah.silahDunya || null,
  };
}
// Kemer: deri bant ve toka (gövde ağına eklenir)
function kemerEkle(gv, renk, toka, gen = 6.4) {
  gv.ekle(YG.kutu(26.4, 4.8, 17.8, 0.4, 2), renk, 0, 1.6, 0, { kontur: 0 });
  gv.ekle(YG.kutu(gen, 5.6, 1.8, 0.25, 1), toka, 0, 1.6, 8.8, { kontur: 0 });
  gv.ekle(YG.kutu(gen * 0.5, 2.8, 2, 0.25, 1), koyu(toka, 0.35), 0, 1.6, 9.1, { kontur: 0 });
}
// Yaka kanatları (iki yana açık)
function yakaEkle(gv, renk, y = 27.2) {
  for (const yon of [-1, 1]) gv.ekle(YG.kutu(9, 6, 5, 0.4, 1), renk, yon * 5.2, y, 4.6, { r: [0.25, -yon * 0.35, -yon * 0.45], kontur: 0 });
  gv.ekle(YG.kutu(12, 5, 5, 0.4, 1), renk, 0, y - 0.2, -5.2, { kontur: 0 });
}

// ===== Silahlar (yumuşak) =====
// Veryi'nin büyük savaş çekici: sarmallı tahta sap, çivili çelik baş. Dinlenirken ters (omuzda), nişanda öne bakar.
function veryiSilahKur() {
  const g = grup();
  const ahsap = "#7a4a24", sargi = "#5a3417", celik = "#9aa3af", celikAcik = "#c9d1dc", celikKoyu = "#5b6573", bronz = "#c08a3e";
  const sap = yapi();
  sap.ekle(YG.silindir(1, 1, 10), ahsap, 0, -16, 0, { s: [2.7, 50, 2.7] });
  for (let i = 0; i < 7; i++) sap.ekle(YG.halka(0.3, 5, 10), sargi, 0, 5 - i * 5.6, 0, { s: [3, 3, 3], r: [Math.PI / 2 + (i % 2 ? 0.35 : -0.35), 0, 0], kontur: 0 });
  sap.ekle(YG.silindir(1, 1, 12), celik, 0, 9.4, 0, { s: [3.9, 2.4, 3.9] });                         // sap ucu başlığı
  sap.ekle(YG.kure(8, 6), celikAcik, 0, 11.2, 0, { s: 3.3, kontur: 0 });
  sap.ekle(YG.silindir(1, 1, 12), bronz, 0, -1, 0, { s: [3.6, 3, 3.6], kontur: 0 });                  // tutamak bileziği
  sap.bitir(g);
  const bas = grup(); bas.rotation.z = 0.3; g.add(bas);
  const hb = yapi();
  hb.ekle(YG.kutu(28, 14, 14, 0.3, 3), celik, 0, -38, 0);                                             // çelik baş
  hb.ekle(YG.kutu(30, 3.4, 15, 0.3, 1), celikAcik, 0, -33.6, 0, { kontur: 0 });                       // parlak üst şerit
  hb.ekle(YG.kutu(9.4, 15.6, 15.6, 0.3, 1), celikKoyu, 0, -38, 0, { kontur: 0 });                     // merkez göbek
  hb.ekle(YG.kutu(10.6, 3, 7.4, 0.3, 1), bronz, 0, -38, 0, { kontur: 0 });                            // bronz halka
  for (const x of [-10.5, -4.2, 4.2, 10.5]) for (const z of [-7.4, 7.4]) hb.ekle(YG.kure(6, 4), celikKoyu, x, -38, z, { s: [1.9, 1.9, 1.3], kontur: 0 });
  for (const x of [-10.5, -4.2, 4.2, 10.5]) hb.ekle(YG.kure(6, 4), celikKoyu, x, -44.8, 0, { s: [1.9, 1.3, 1.9], kontur: 0 });
  hb.bitir(bas);
  const namlu = new THREE.Object3D();
  namlu.position.set(0, -48, 0);
  g.add(namlu);
  return { grup: g, namlu, dinlen: Math.PI, nisan: -0.78 };
}
// Marli'nin küçük arbaleti: tahta gövde, çelik yay kolları, takılı ok.
function markSilahKur() {
  const g = grup();
  const ahsap = "#8a5330", koyuAhsap = "#5a3825", celik = "#9aa3af", altin = "#f2b632";
  const y = yapi();
  y.ekle(YG.kutu(5.4, 30, 6.4, 0.4, 2), ahsap, 0, -12, 0);                                          // gövde
  y.ekle(YG.kutu(6.2, 10, 7, 0.4, 2), koyuAhsap, 0, 0, -1.2, { r: [0.25, 0, 0] });                  // kabza
  y.ekle(YG.kutu(6.6, 5, 7.6, 0.3, 1), celik, 0, -22, 0, { kontur: 0 });                            // yay yuvası
  y.ekle(YG.kutu(16, 3.4, 3.8, 0.45, 1), celik, 0, -22.4, 0);                                       // yay kirişi
  for (const yon of [-1, 1]) {
    y.ekle(YG.kapsul(1.9, 9.4, 6), celik, yon * 9.6, -23.6, 0, { r: [0, 0, yon * 0.75] });          // kollar öne kıvrılır
    y.ekle(YG.kutu(0.9, 21, 0.9, 0.4, 1), "#e5e7eb", yon * 5.2, -14.6, 0, { r: [0, 0, yon * 0.45], kontur: 0 }); // kiriş teli
  }
  y.ekle(YG.silindir(1, 1, 8), "#8a6a45", 0, -27, 2.6, { s: [1.3, 28, 1.3] });                      // ok gövdesi
  y.ekle(YG.koni(8), celik, 0, -43, 2.6, { s: [2.8, 7, 2.8], r: [Math.PI, 0, 0] });                  // ok ucu
  for (const a of [0, Math.PI / 2]) y.ekle(YG.kutu(5.6, 6.4, 0.9, 0.3, 1), altin, 0, -17, 2.6, { r: [0, a, 0], kontur: 0 }); // tüyler
  y.bitir(g);
  const namlu = new THREE.Object3D();
  namlu.position.set(0, -46, 2.6);
  g.add(namlu);
  g.scale.setScalar(0.9);
  return { grup: g, namlu };
}
// Kornet'in kristal asası: tahta sap, sarı sarmal bant, altın çatal içinde parlayan mor kristal.
function kornetSilahKur() {
  const g = grup();
  const asa = grup(15, 0, 0);
  const altin = "#f4b631", altinKoyu = "#c98a14", ahsap = "#8b5a2b";
  const y = yapi();
  y.ekle(YG.silindir(1, 1, 10), ahsap, 0, 33, 0, { s: [2.6, 82, 2.6] });                           // sap
  y.ekle(YG.kure(8, 6), "#a06a34", 0, -8.5, 0, { s: [4.4, 4, 4.4] });                              // alt topuz
  for (let i = 0; i < 6; i++) y.ekle(YG.halka(0.34, 4, 8), "#f59e0b", 0, 5 + i * 9.4, 0, { s: [3, 3, 3], r: [Math.PI / 2 + (i % 2 ? 0.5 : -0.5), 0, 0], kontur: 0.5 }); // sarmal bant
  y.ekle(YG.silindir(1, 1, 10), altin, 0, 72, 0, { s: [3.6, 3.4, 3.6] });                          // kavrama halkası
  for (const yon of [-1, 1]) {                                                                       // çatal kolları
    y.ekle(YG.kapsul(1.6, 13, 6), altin, yon * 8.4, 81, 0, { r: [0, 0, yon * 0.3], kontur: 0.5 });
    y.ekle(YG.kure(7, 5), altinKoyu, yon * 11.2, 88.6, 0, { s: 2.6, kontur: 0 });
  }
  y.bitir(asa);
  const isik = yapi();
  isik.ekle(YG.sekiz(), "#c026d3", 0, 84, 0, { s: [7, 11, 7], kontur: 0 });                                  // kristal (konturlu, ışık saçar)
  isik.ekle(YG.sekiz(), "#f0abfc", 0, 85.6, 2.6, { s: [1.5, 2.6, 1.5], kontur: 0 });                  // iç parıltı
  isik.bitir(asa, 1, _isikMalzemeAl());
  const namlu = new THREE.Object3D();
  namlu.position.set(0, 96, 0);
  asa.add(namlu);
  g.add(asa);
  yapi().ekle(YG.kutu(12, 5, 5, 0.4, 1), ahsap, 8.4, 0, 0).ekle(YG.kutu(5, 7, 6, 0.4, 1), altin, 0, 0, 0).bitir(g); // boyun ve kabza bandı
  return { grup: g, namlu, silahDunya: { dinlen: 0, nisan: 0.78 } };
}
// Kenit'in küçük hançeri: bağlı kabza, altın balçak, sivri gümüş bıçak.
function kentSilahKur() {
  const g = grup();
  const altin = "#f2b632", deri = "#8a4b26";
  const y = yapi();
  y.ekle(YG.silindir(1, 1, 10), deri, 0, -1.4, 0, { s: [2.5, 9.6, 2.5] });                              // kabza
  for (let i = 0; i < 3; i++) y.ekle(YG.halka(0.3, 5, 10), "#5a2f16", 0, 1.8 - i * 3.4, 0, { s: [2.7, 2.7, 2.7], r: [Math.PI / 2 + 0.3, 0, 0], kontur: 0 });
  y.ekle(YG.kure(8, 6), altin, 0, 4.2, 0, { s: [3.4, 3.2, 3.4] });                                  // kabza topuzu
  y.ekle(YG.kutu(12, 3.4, 4.4, 0.45, 2), altin, 0, -7, 0);                                         // balçak
  for (const yon of [-1, 1]) y.ekle(YG.kure(7, 5), altin, yon * 6, -7, 0, { s: 2.3, kontur: 0 });
  y.ekle(YG.koni(4), "#d1d5db", 0, -15.2, 0, { s: [5, 16, 1.8], r: [Math.PI, 0, 0.0] });            // bıçak
  y.ekle(YG.kutu(1.4, 9, 0.8, 0.3, 1), "#f8fafc", 0, -14, 1.1, { kontur: 0 });                      // parlak sırt çizgisi
  y.bitir(g);
  const namlu = new THREE.Object3D();
  namlu.position.set(0, -24, 0);
  g.add(namlu);
  return { grup: g, namlu };
}
// Ponko'nun kovboy tabancası: çelik namlu ve kovan, tahta kabza üzerinde altın yıldız, altın tetik korkuluğu.
function ponkoSilahKur() {
  const g = grup();
  const metal = "#8d96a3", metalKoyu = "#4b5563", ahsap = "#8b4a22", altin = "#f4b631";
  const y = yapi();
  y.ekle(YG.silindir(1, 1, 10), metal, 0, -19, 0, { s: [2.8, 31, 2.8] });                            // namlu
  y.ekle(YG.kutu(5.8, 5, 6.4, 0.4, 1), metalKoyu, 0, -33.4, 0, { kontur: 0.6 });                    // arpacık altlığı
  y.ekle(YG.silindir(1, 1, 12), metal, 0, -3, 0, { s: [4.8, 9, 4.8] });                              // kovan silindiri
  y.ekle(YG.kutu(6.4, 7, 6.6, 0.4, 2), metal, 0, -3, 0.2, { kontur: 0 });
  for (const a of [0, 1, 2]) y.ekle(YG.kutu(1.4, 7, 1.2, 0.3, 1), metalKoyu, Math.sin(a * 2.1) * 5, -3, Math.cos(a * 2.1) * 5, { kontur: 0 });
  y.ekle(YG.kutu(6.4, 13, 6.8, 0.42, 2), ahsap, 0, 6, -3, { r: [-0.35, 0, 0] });                    // tahta kabza
  y.ekle(YG.silindir(1, 1, 10), altin, 0, 6, -6.4, { s: [2.5, 0.9, 2.5], r: [Math.PI / 2 - 0.35, 0, 0], kontur: 0 }); // yıldız madalyonu
  y.ekle(YG.halka(0.22, 5, 12), altin, 0, -5.4, -4.4, { s: [2.8, 3.2, 2.8], r: [0, Math.PI / 2, 0], kontur: 0 });   // tetik korkuluğu
  y.ekle(YG.kure(6, 4), altin, 0, -1.4, -5.4, { s: [1.4, 2.4, 1.4], kontur: 0 });                   // horoz
  y.ekle(YG.kure(6, 4), altin, 0, -33.6, 0, { s: [1.5, 1.5, 1.5], kontur: 0 });                      // altın arpacık
  y.bitir(g);
  const namlu = new THREE.Object3D();
  namlu.position.set(0, -36, 0);
  g.add(namlu);
  return { grup: g, namlu };
}
// Güllu'nun uzun yayı: kavisli ahşap gövde, altın kabza sargısı, ucu kıvrık altın topuzlar; ok yalnız ateşte görünür.
function gulSilahKur() {
  const g = grup();
  const ahsap = "#8a4a22", altin = "#f4b631";
  yapi().ekle(YG.kutu(16, 5, 5, 0.4, 1), ahsap, 7, -2, 4).bitir(g);                                  // yumruktan yaya boyun
  const yay = grup(16, -2, 8);
  const Boy = 60, noktalar = [];
  for (let i = 0; i <= 16; i++) {
    const t = i / 16;
    noktalar.push([0, -Boy + 2 * Boy * t, 7 * Math.sin(Math.PI * t) - 7]);                           // alt uç → üst uç, kavis arkaya
  }
  const yy = yapi();
  yy.ekle(YG.boru("gul-yay", noktalar, 2.6, 20, 6), ahsap, 0, 0, 0);
  yy.ekle(YG.kutu(1.2, 2 * Boy, 1.2, 0.4, 1), "#e5e7eb", 0, 0, -7, { kontur: 0 });                  // kiriş
  yy.ekle(YG.silindir(1, 1, 10), altin, 0, 0, 0, { s: [3.8, 14, 3.8] });                             // altın kabza sargısı
  yy.ekle(YG.silindir(1, 1, 10), "#6b3410", 0, 0, 0, { s: [3.1, 4.6, 3.1], kontur: 0 });
  for (const yon of [-1, 1]) yy.ekle(YG.kure(7, 5), altin, 0, yon * (Boy + 1), -7, { s: 3.1 });      // kıvrık uç topuzları
  yy.bitir(yay);
  const ok = grup();
  yapi()
    .ekle(YG.silindir(1, 1, 8), "#92400e", 0, 0, 14, { s: [1.2, 36, 1.2], r: [Math.PI / 2, 0, 0] })
    .ekle(YG.koni(6), altin, 0, 0, 33, { s: [2.8, 6, 2.8], r: [Math.PI / 2, 0, 0] })
    .ekle(YG.kutu(6, 3, 1.4, 0.3, 1), "#dc2626", 0, 0, -4, { kontur: 0 })
    .bitir(ok);
  ok.visible = false;
  yay.add(ok);
  const namlu = new THREE.Object3D();
  namlu.position.set(0, 0, 38);
  yay.add(namlu);
  g.add(yay);
  return { grup: g, namlu, ok, silahDunya: { dinlen: 0, nisan: 0 } };
}
// Rani'nin Y biçimli sapanı: tahta gövde, altın bantlı iki kol, sarı lastik, deri kese içinde taş. Namlu yerel -Y'de.
function raniSilahKur() {
  const g = grup();
  const ahsap = "#8a4a22", altin = "#f4b631";
  const y = yapi();
  y.ekle(YG.kapsul(2.4, 11, 6), ahsap, 0, -4, 0);                                                    // sap
  for (const yon of [-1, 1]) {
    y.ekle(YG.kapsul(2.1, 14, 6), ahsap, yon * 5.6, -17, 0, { r: [0, 0, yon * -0.4] });            // Y'nin iki kolu
    y.ekle(YG.silindir(1, 1, 8), altin, yon * 7.4, -22, 0, { s: [3, 3.6, 3], r: [0, 0, yon * -0.4], kontur: 0 }); // altın bant
    y.ekle(YG.kutu(1.1, 13, 1.1, 0.4, 1), "#f59e0b", yon * 3.8, -26, 0, { r: [0, 0, yon * 0.3], kontur: 0 });    // lastik bant
  }
  y.ekle(YG.kure(8, 6), "#8a4a22", 0, -29.5, 0, { s: [5.4, 4, 5], kontur: 1 });                    // deri kese
  y.ekle(YG.kure(7, 5), "#9ca3af", 0, -28, 0.4, { s: [4.4, 4, 4], kontur: 1 });                      // taş
  y.ekle(YG.kure(6, 4), "#d1d5db", -1.4, -29.2, 1.8, { s: 1.5, kontur: 0 });
  y.bitir(g);
  const namlu = new THREE.Object3D();
  namlu.position.set(0, -34, 0);
  g.add(namlu);
  return { grup: g, namlu };
}
// Beri'nin sarmal lolipop asası: beyaz çubuk, disk şeker, yüzünde beyaz sarmal.
function betiSilahKur(r) {
  const g = grup();
  const seker = (r && r.weapon) || "#ec4899";
  const y = yapi();
  y.ekle(YG.silindir(1, 1, 10), "#f8fafc", 0, -9, 0, { s: [1.5, 26, 1.5] });                         // beyaz çubuk
  y.ekle(YG.silindir(1, 1, 10), seker, 0, 3, 0, { s: [2.2, 4, 2.2], kontur: 0 });                    // tutamak halkası
  y.ekle(YG.silindir(1, 1, 18), seker, 0, -28, 0, { s: [13, 4.4, 13], r: [0, 0, Math.PI / 2] });     // disk şeker: yüzü kameraya bakar
  y.ekle(YG.halka(0.12, 5, 22), "#f8fafc", 0, -28, 0, { s: [12.6, 12.6, 4.4], r: [0, Math.PI / 2, 0], kontur: 0 }); // kenar parıltısı
  y.bitir(g);
  const sar = yapi();
  for (let i = 0; i < 9; i++) {                                                                      // beyaz sarmal: disk yüzünde dönen noktalar
    const aci = i * 0.95, rad = 1.6 + i * 1.28;
    sar.ekle(YG.kure(6, 4), "#ffffff", -2.8, -28 + Math.cos(aci) * rad, Math.sin(aci) * rad, { s: [1.1, 1.5, 1.5], kontur: 0 });
  }
  sar.bitir(g);
  const namlu = new THREE.Object3D();
  namlu.position.set(0, -38, 0);
  g.add(namlu);
  return { grup: g, namlu };
}
// Fanatik'in kırmızı nunçakusu: elde çelik başlıklı bir çubuk, zincir ve sallanan ikinci çubuk. Namlu yerel -Y'de.
function fanatikSilahKur() {
  const g = grup();
  const cubuk = "#dc2626", celik = "#9aa3af", celikKoyu = "#6b7280";
  const y = yapi();
  y.ekle(YG.silindir(1, 1, 10), cubuk, 0, -9, 0, { s: [2.4, 17, 2.4] });
  y.ekle(YG.silindir(1, 1, 10), celik, 0, -1, 0, { s: [2.8, 2.6, 2.8] });
  y.ekle(YG.silindir(1, 1, 10), celik, 0, -17, 0, { s: [2.8, 2.6, 2.8] });
  for (let i = 0; i < 3; i++) y.ekle(YG.halka(0.3, 4, 8), "#9ca3af", 0, -20.6 - i * 3, 0, { s: [1.6, 1.6, 1.6], r: [0, (i % 2) * Math.PI / 2, 0], kontur: 0 });
  y.bitir(g);
  const alt = grup(0, -29, 0);
  yapi()
    .ekle(YG.silindir(1, 1, 10), cubuk, 0, -8, 0, { s: [2.4, 16, 2.4] })
    .ekle(YG.silindir(1, 1, 10), celik, 0, 0, 0, { s: [2.8, 2.6, 2.8] })
    .ekle(YG.silindir(1, 1, 10), celikKoyu, 0, -16, 0, { s: [2.8, 2.6, 2.8] })
    .bitir(alt);
  g.add(alt);
  const namlu = new THREE.Object3D();
  namlu.position.set(0, -38, 0);
  g.add(namlu);
  return { grup: g, namlu };
}
// Silsen'in çiçekli bayrak asası: ince sap, altın uçlar, damalı bayrak, tepede papatya. Namlu yerel -Y'de.
function silsenSilahKur() {
  const g = grup();
  const altin = "#f4b631";
  const y = yapi();
  y.ekle(YG.silindir(1, 1, 10), "#8a4a22", 0, -18, 0, { s: [1.5, 46, 1.5] });                         // ince sap
  y.ekle(YG.kure(8, 6), altin, 0, 6, 0, { s: 3.2 });                                                 // altın topuz
  y.ekle(YG.silindir(1, 1, 10), altin, 0, -40, 0, { s: [2.4, 4, 2.4] });                              // altın bilezik
  const kare = 5, bx = 2.6, by = -31;
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) {                                           // damalı bayrak
    y.ekle(YG.kutu(kare, kare, 1.3, 0.3, 1), (i + j) % 2 === 0 ? "#1f2937" : "#fafafa", bx + i * kare, by + j * kare, 0, { kontur: i + j === 0 ? 1 : 0 });
  }
  y.bitir(g);
  const ciceks = yapi();
  for (let i = 0; i < 7; i++) {                                                                       // papatya yaprakları
    const a = i / 7 * Math.PI * 2;
    ciceks.ekle(YG.kure(7, 5), "#ffffff", Math.cos(a) * 5.2, -47 + Math.sin(a) * 5.2, 0, { s: [2.7, 2.7, 1.8] });
  }
  ciceks.ekle(YG.kure(7, 5), "#facc15", 0, -47, 1.4, { s: [3, 3, 2], kontur: 0 });                    // sarı göbek
  ciceks.ekle(YG.kure(7, 5), "#4ade80", 5, -42, -1, { s: [4, 2, 1], r: [0, 0, -0.7], kontur: 0 });   // yaprak
  ciceks.bitir(g);
  const namlu = new THREE.Object3D();
  namlu.position.set(0, -52, 0);
  g.add(namlu);
  return { grup: g, namlu };
}
// Serçin'in büyük çizgili tüyü: açık sap, yukarı genişleyen turuncu-krem tüy gövdesi. Namlu yerel -Y'de.
function sercinSilahKur(r) {
  const g = grup();
  const tuy = (r && r.weapon) || "#fef3c7";
  const turuncu = "#f97316";
  const y = yapi();
  y.ekle(YG.silindir(1, 1, 8), "#d9b98b", 0, -16, 0, { s: [1.2, 40, 1.2] });                         // tüy sapı
  // Tüy: uzun yaprak gövde, üstünde krem çapraz çizgiler ve sapı boyunca ince orta damar
  y.ekle(YG.kure(10, 6), turuncu, 0, -33, 0, { s: [6.4, 19, 1.5] });
  [[-25, 5.8], [-32, 6.4], [-39, 5.2]].forEach(([yy, gen]) => y.ekle(YG.kure(10, 6), tuy, 0, yy, 0.9, { s: [gen, 2.6, 1], r: [0, 0, 0.55], kontur: 0 }));
  y.ekle(YG.kutu(1, 36, 1, 0.4, 1), "#d9b98b", 0, -32, 1.5, { kontur: 0 });
  y.bitir(g);
  const namlu = new THREE.Object3D();
  namlu.position.set(0, -50, 0);
  g.add(namlu);
  return { grup: g, namlu };
}
// Bot'un küçük blaster'ı: gövde, kabza ve camgöbeği uç. Namlu yerel -Y'de.
function botSilahKur() {
  const g = grup();
  yapi()
    .ekle(YG.kutu(6, 20, 8, 0.4, 2), "#475569", 0, -10, 0)
    .ekle(YG.kutu(5, 8, 6, 0.4, 2), "#1e293b", 0, 1, -1)
    .ekle(YG.kutu(2.2, 12, 4.6, 0.4, 1), "#94a3b8", 0, -9, 1.6, { kontur: 0 })
    .bitir(g);
  yapi().ekle(YG.kure(7, 5), "#67e8f9", 0, -20.6, 0, { s: 2.6, kontur: 0 }).bitir(g, 1, _isikMalzemeAl());
  const namlu = new THREE.Object3D();
  namlu.position.set(0, -22, 0);
  g.add(namlu);
  return { grup: g, namlu };
}

// ===== Avcılar (3D2): her biri yumKur'a kendi parçalarını verir =====
// Saç yapısı ortak kurulum: baş merkezine göre yarıçaplar R. Önce kapak (sac/şapka tabanı), sonra tutamlar.
function sacKur() {
  const sc = yapi();
  const SM = new THREE.Vector3(0, 21, 0), R = [22.4, 21, 21.4];
  return { sc, SM, R, tut: tutamci(sc, SM, R) };
}
// Altın dikey kıvrım yok: sade yardımcılar
const ALTIN = "#f4b631";

function veryiIskelet(idx, gunKey) {
  return yumKur("veryi", idx, gunKey, {
    renk: (r) => ({
      pant: idx === 0 ? r.legs : koyu(r.body, 0.3), yaka: acik(r.body, 0.4), cep: koyu(r.body, 0.25),
      pantOpt: { cep: true },
      botOpt: { bot: "#5a3417", taban: "#2c1b0d", botAcik: "#7d4c26", kayis: "#3a2412", bag: "#e8c58a", kb: 10 },
    }),
    govde(gv, c) {
      yakaEkle(gv, c.yaka);
      gv.ekle(YG.kutu(1.6, 20, 1.2, 0.3, 1), c.cep, 0, 15, 8.2, { kontur: 0 });                               // düğme şeridi
      for (const y of [22.2, 16.6, 11]) gv.ekle(YG.kure(6, 4), "#e0b33a", 0, y, 8.9, { s: [1.3, 1.3, 0.8], kontur: 0 });
      for (const yon of [-1, 1]) {
        gv.ekle(YG.kutu(6.6, 6.2, 1.6, 0.3, 1), c.cep, yon * 6.8, 17.4, 8.3, { kontur: 0 });                  // göğüs cepleri
        gv.ekle(YG.kutu(7, 2.2, 2, 0.3, 1), idx === 1 ? "#d4a017" : c.yaka, yon * 6.8, 20.8, 8.5, { kontur: 0 }); // kapaklar
      }
      kemerEkle(gv, "#3f2712", "#cbd5e1");
      gv.ekle(YG.kutu(6.6, 7.6, 4.6, 0.35, 2), "#6b4423", -10.2, 0.2, 9, { kontur: 0.8 });                    // kemer kesesi
      gv.ekle(YG.kutu(6.8, 2.8, 5, 0.35, 1), "#4e3019", -10.2, 3, 9.1, { kontur: 0 });
      if (idx === 1) for (const yon of [-1, 1]) gv.ekle(YG.kutu(9, 1.8, 8, 0.3, 1), "#d4a017", yon * 12.6, 26.8, 0, { r: [0, 0, -yon * 0.32], kontur: 0 }); // apolet
      if (idx === 2) {                                                                                         // Bronz Şampiyon madalyası
        gv.ekle(YG.silindir(1, 1, 12), "#fbbf24", 7.8, 12.4, 8.9, { s: [2.8, 1.2, 2.8], r: [Math.PI / 2, 0, 0], kontur: 0 });
        gv.ekle(YG.kutu(2.4, 6, 1, 0.3, 1), "#dc2626", 7.8, 16.4, 8.6, { kontur: 0 });
      }
    },
    sac(bas, c) {
      const { sc, tut } = sacKur(), s = c.sac, sa = acik(s, 0.07), sk = koyu(s, 0.2);
      sc.ekle(YG.kapak(16, 6, 1.9), s, 0, 21.2, -0.4, { s: [22.4, 21, 21.4], r: [-0.7, 0, 0] });
      [[-36, 44, 8, 7.2], [-10, 48, 8.4, 7.8], [16, 46, 8.2, 7.4], [42, 40, 7.2, 6.6]].forEach(([az, yuk, boy, en], i) =>
        tut(az, yuk, boy, en, { savur: [0.55, -1.4, 0.3], buk: [1, -0.4, 0], k: 0.45, renk: i % 2 ? s : sa, donme: 0, gomme: 0.9, yassi: 0.6 }));
      tut(10, 80, 9, 7.5, { savur: [0.5, -0.1, 0.3], buk: [1, -0.5, 0.4], k: 0.5, renk: sa, donme: 0 });
      for (const yon of [-1, 1]) tut(yon * 78, 4, 8, 4.4, { savur: [0, -1.2, 0.2], buk: [0, 0, 1], k: 0.25, renk: sk, donme: 0, gomme: 0.92, kontur: 0 });
      if (c.idx === 1) {                                                                                      // Asker: küçük asker şapkası
        sc.ekle(YG.silindir(13.6, 15.6, 14), "#143d14", 0, 43.4, 0.4, { s: [1, 7, 1] });
        sc.ekle(YG.kure(10, 6), "#0f2d0f", 0, 40.4, 16, { s: [15, 1.8, 10], kontur: 0 });
        sc.ekle(YG.kure(8, 5), "#d4a017", 0, 44, 15.4, { s: [3.2, 3.2, 1.4], kontur: 0 });
      }
      if (c.idx === 2) {                                                                                      // Bronz Şampiyon: altın çelenk
        for (let i = 0; i < 9; i++) {
          const a = (50 + i * 32.5) * Math.PI / 180;
          sc.ekle(YG.kure(8, 5), "#fbbf24", Math.sin(a) * 20.4, 30.5, Math.cos(a) * 20 - 1, { s: [3.8, 1.6, 2.2], r: [0, a, 0.5], kontur: 0 });
        }
      }
      sc.bitir(bas);
    },
    silah() { return veryiSilahKur(); },
  });
}

function markIskelet(idx, gunKey) {
  return yumKur("mark", idx, gunKey, {
    yuzOpt: { kasS: 0.78, kasAci: -0.08, kasY: 0.4 },
    renk: (r) => ({
      pant: r.legs, pantOpt: { cep: true }, yaka: acik(r.body, 0.35), cep: koyu(r.body, 0.22),
      botOpt: { bot: "#6b4226", taban: "#2c1b0d", botAcik: "#8a5a32", kayis: "#c8a97e", bag: "#e8c58a", kb: 10 },
    }),
    govde(gv, c) {
      yakaEkle(gv, c.yaka);
      gv.ekle(YG.kutu(6.8, 6.4, 1.6, 0.3, 1), c.cep, -6.8, 17.2, 8.3, { kontur: 0 });                          // göğüs cebi
      gv.ekle(YG.kutu(7.2, 2.2, 2, 0.3, 1), c.yaka, -6.8, 20.6, 8.5, { kontur: 0 });
      for (const yon of [-1, 1]) gv.ekle(YG.kutu(3, 26, 1.4, 0.3, 1), "#5c3a14", yon * 10.6, 14.5, 8.5, { r: [0, 0, yon * 0.04], kontur: 0 }); // çanta askıları
      kemerEkle(gv, "#4a3521", "#cbd5e1");
      // Sırtta kahverengi çanta, üstünde rulo ve tokalar
      gv.ekle(YG.kutu(23, 22, 10.5, 0.4, 2), "#7c4a1e", 0, 13.5, -13);
      gv.ekle(YG.kutu(22, 7.4, 11.6, 0.4, 2), "#5c3a14", 0, 23.4, -13, { kontur: 0 });
      for (const x of [-6, 6]) gv.ekle(YG.kutu(3, 6, 1.6, 0.3, 1), "#d4a017", x, 17, -18.6, { kontur: 0 });
      gv.ekle(YG.silindir(1, 1, 12), "#c8a97e", 0, 28, -13, { s: [5.2, 25, 5.2], r: [0, 0, Math.PI / 2] });
      gv.ekle(YG.silindir(1, 1, 8), "#8a6a45", 0, 28, -13, { s: [1.9, 26.6, 1.9], r: [0, 0, Math.PI / 2], kontur: 0 });
    },
    kol: (c) => ({ ust: c.ust, manset: acik(c.ust, 0.3), mansetY: -18, on: koyu(c.ust, 0.08) }),
    sac(bas, c) {
      const { sc, tut } = sacKur(), s = c.sac, sa = acik(s, 0.07), sk = koyu(s, 0.18);
      sc.ekle(YG.kapak(16, 6, 1.95), s, 0, 21.2, -0.6, { s: [22.4, 21, 21.4], r: [-0.82, 0, 0] });
      sc.ekle(YG.kure(10, 6), s, 0, 9, -9.5, { s: [18.6, 22, 10.4] });                                           // omza inen arka saç
      for (const yon of [-1, 1]) {
        sc.ekle(YG.kapsul(4.5, 13, 6), yon > 0 ? sa : s, yon * 19, 11, 1.5, { r: [0, 0, yon * 0.1] });      // yüzü saran uzun yan saç
        sc.ekle(YG.kure(7, 5), s, yon * 19.4, -2.6, 2.2, { s: [4.8, 4.4, 4.4] });                           // dalgalı uç
        sc.ekle(YG.kure(7, 5), sk, yon * 17, -4, -6, { s: [6, 6, 5] });
      }
      [[-38, 46, 7, 7.6], [-14, 50, 7.6, 8.2], [10, 50, 7.6, 8.2], [34, 46, 7, 7.4]].forEach(([az, yuk, boy, en], i) =>
        tut(az, yuk, boy, en, { savur: [-0.5, -1.4, 0.3], buk: [-1, -0.4, 0], k: 0.4, renk: i % 2 ? sa : s, donme: 0, gomme: 0.9, yassi: 0.6 }));
      sc.bitir(bas);
    },
    silah() { return markSilahKur(); },
  });
}

function kentIskelet(idx, gunKey) {
  return yumKur("kent", idx, gunKey, {
    kalcaY: 26, govdeTemel: true, yuz: false,
    renk: (r) => ({
      cape: r.body, capeKoyu: koyu(r.body, 0.4), capeAcik: karistir(r.body, "#8b7fa8", 0.22), basRenk: "#0b0b12", pant: koyu(r.body, 0.2),
      botOpt: { bot: "#2d2b3a", taban: "#15141d", botAcik: "#4a475c" },
    }),
    govde(gv, c) {
      gv.ekle(YG.kure(14, 10), c.cape, 0, 22.5, -1, { s: [14.6, 9.5, 13] });                                  // omuz pelerini
      gv.ekle(YG.silindir(13, 16, 16), c.cape, 0, -8, 0, { s: [1, 22, 1] });                                   // geniş, dökümlü etek
      gv.ekle(YG.halka(0.14, 5, 18), "#2a2a35", 0, 0.6, 0, { s: [13.8, 13.8, 12], r: [Math.PI / 2, 0, 0], kontur: 0 }); // kemer
      gv.ekle(YG.kutu(6.4, 5.6, 1.8, 0.25, 1), "#cbd5e1", 0, 0.6, 14.1, { kontur: 0 });                       // gümüş toka
      gv.ekle(YG.kutu(3.2, 2.6, 2, 0.25, 1), "#475569", 0, 0.6, 14.5, { kontur: 0 });
      for (let i = 0; i < 9; i++) {                                                                            // yırtık etek ucu: aşağı bakan sivri dişler
        const a = i / 9 * Math.PI * 2, x = Math.sin(a) * 15.4, z = Math.cos(a) * 15.4;
        gv.ekle(YG.koni(5), c.capeKoyu, x, -16.4 - (i % 3), z, { s: [4, 8 + (i % 3) * 1.6, 4], r: [Math.PI, 0, 0] });
      }
      yakaEkle(gv, c.capeAcik, 26.4);
    },
    kol: (c) => ({ ust: c.cape, manset: null, on: c.cape, el: "#2a2a38" }),
    bas(bs, c, yuzZ) {
      bs.ekle(YG.yay(2.2), "#f8fafc", 0, 17.2, yuzZ(0, 11) + 0.4, { s: [6.6, 6.6, 3.4], r: [0.2, 0, -Math.PI / 2 - 1.1], kontur: 0 }); // parlak gülüş
    },
    goz(bas, c, yuzZ) {
      const gozler = [];
      for (const yon of [-1, 1]) {
        const g = yapi()
          .ekle(YG.kure(10, 6), "#6b1212", 0, 0, -0.5, { s: [7, 5.6, 1], kontur: 0 })
          .ekle(YG.kure(10, 6), "#ff2b2b", 0, 0, 0.3, { s: [4.8, 3.4, 1.2], kontur: 0 })
          .ekle(YG.kure(6, 4), "#ffd0d0", yon * -1.2, 0.8, 1, { s: [1.5, 1, 0.8], kontur: 0 })
          .bitir(bas, 1, _isikMalzemeAl());
        g.position.set(yon * 8.6, 20, yuzZ(8.6, 20) - 0.6);
        g.rotation.set(0, yon * 0.42, yon * 0.34);
        gozler.push(g);
      }
      return gozler;
    },
    sac(bas, c) {
      const sc = yapi();
      sc.ekle(YG.kapak(18, 8, 2.15), c.cape, 0, 21, -2.2, { s: [23.4, 23, 23], r: [-0.85, 0, 0] });         // kapüşon: açıklık öne-aşağı bakar
      sc.ekle(YG.koni(8), c.cape, 0, 46.4, -14, { s: [8, 20, 8], r: [-0.85, 0, 0] });                        // kapüşonun sivri ucu
      sc.bitir(bas);
    },
    bacak(by, yon, c) { pantCiz(by, 26, c.pant, yon, {}); botCiz(by, 26, c.botOpt); },
    silah() { return kentSilahKur(); },
  });
}

function kornetIskelet(idx, gunKey) {
  return yumKur("kornet", idx, gunKey, {
    kalcaY: 20, govdeTemel: false, boyun: false, yuz: false,
    basR: [19.4, 18.6, 18.2],
    renk: (r) => {
      const b = r.body;
      return { pant: b, basRenk: "#f8fafc", botOpt: { bot: koyu(b, 0.12), taban: koyu(b, 0.45), botAcik: acik(b, 0.18), kb: 7 } };
    },
    govde(gv, c) {
      const b = c.ust;
      // İri bulut gövde: yuvarlak, kabarık kürelerden oluşur
      [[18, 15, 0, 0, 1], [14, 26, 0, 0, 0.95], [12, 15, 10, 0, 0.92], [12, 15, -10, 0, 0.92], [12, 6, 0, 7, 0.88], [11, 22, 0, -9, 0.9]]
        .forEach(([rad, y, x, z, oran]) => gv.ekle(YG.kure(8, 6), oran < 1 ? koyu(b, 0.2) : acik(b, 0.06), x, y, z, { s: [rad, rad * 0.95, rad] }));
      for (const yon of [-1, 1]) gv.ekle(YG.kure(8, 5), acik(b, 0.1), yon * 13, 16, 2, { s: 10.5 });        // yan kabarıklıklar
    },
    kol: (c) => ({ ust: c.ust, manset: null, on: c.ust, el: c.ust }),
    bas(bs, c, yuzZ) {
      for (const yon of [-1, 1]) {
        bs.ekle(YG.kure(8, 6), "#0b0b12", yon * 8, 22, yuzZ(8, 22) - 0.4, { s: [3.8, 4.6, 1.4], kontur: 0 }); // siyah göz oyukları
        bs.ekle(YG.kure(6, 4), "#ffffff", yon * 8 - 1.2, 23.8, yuzZ(8, 22) + 0.5, { s: [1.2, 1.4, 0.8], kontur: 0 });
      }
      bs.ekle(YG.kure(6, 4), "#0b0b12", 0, 15.8, yuzZ(0, 15.8) - 0.3, { s: [1.7, 2, 1.1], kontur: 0 });        // burun oyuğu
      for (let i = -2; i <= 2; i++) {                                                                          // dikişli gülüş
        const x = i * 3.7;
        bs.ekle(YG.kutu(4.6, 2.4, 1.6, 0.4, 1), "#0b0b12", x, 10.4, yuzZ(x, 10.4) - 0.2, { r: [0, -x * 0.07, 0], kontur: 0 });
        bs.ekle(YG.kutu(1.2, 5.8, 1.8, 0.3, 1), "#f8fafc", x + 1.85, 10.4, yuzZ(x + 1.85, 10.4) + 0.2, { r: [0, -x * 0.07, 0], kontur: 0 });
      }
    },
    sac(bas, c) {
      const sc = yapi(), b = c.ust;
      for (let i = 0; i < 9; i++) {                                                                           // yüzü saran bulut: arkada ve çevrede kabarık küreler
        const a = i / 9 * Math.PI * 2, rad = i % 2 ? 8.4 : 9.6;
        sc.ekle(YG.kure(8, 5), i % 3 === 0 ? koyu(b, 0.22) : (i % 3 === 1 ? b : acik(b, 0.1)), Math.sin(a) * 21.4, 20 + Math.cos(a) * 20.6, -3.4 - (i % 2) * 2, { s: rad });
      }
      for (const [x, y, z, rad] of [[-12, 41, -3, 6.6], [0, 43, 1, 7.4], [12, 41, -2, 6.6], [-6, 40, 7, 5.4], [6, 40, 8, 5.4]])
        sc.ekle(YG.kure(8, 5), c.sac, x, y, z, { s: rad });                                                   // başın üstü kabarık tüyler
      sc.bitir(bas);
    },
    bacak(by, yon, c) { pantCiz(by, 20, c.pant, yon, { alt: -20 + 12 }); botCiz(by, 20, c.botOpt); },
    silah() { return kornetSilahKur(); },
  });
}

function ponkoIskelet(idx, gunKey) {
  return yumKur("ponko", idx, gunKey, {
    renk: (r) => ({
      pant: r.legs, pantOpt: { cep: true }, yaka: koyu(r.body, 0.28),
      botOpt: { bot: "#7b4423", taban: "#3a2210", botAcik: "#a0643a", kayis: "#5c3a14", kb: 13 },
    }),
    govde(gv, c) {
      yakaEkle(gv, c.yaka);
      gv.ekle(YG.kutu(16, 14, 1.4, 0.3, 1), acik(c.ust, 0.18), 0, 16, 8.2, { kontur: 0 });                     // gömlek önü
      for (const x of [-7, 7]) gv.ekle(YG.kutu(6, 6, 1.6, 0.3, 1), koyu(c.ust, 0.2), x, 17.6, 8.4, { kontur: 0 }); // göğüs cepleri
      for (const y of [22.6, 14.6, 8.4]) gv.ekle(YG.kure(6, 4), "#fde68a", 0, y, 8.6, { s: [1.1, 1.1, 0.7], kontur: 0 });
      kemerEkle(gv, "#5c3a14", ALTIN, 8);
      gv.ekle(YG.kutu(6.8, 9.6, 4.6, 0.35, 2), "#7b4a22", -12.4, -3.4, 4.6, { kontur: 0.8 });                // tabanca kılıfı
      gv.ekle(YG.kutu(7, 2.6, 5, 0.35, 1), "#5c3a14", -12.4, 1.2, 4.7, { kontur: 0 });
    },
    sac(bas, c) {
      const { sc, tut } = sacKur(), s = c.sac;
      sc.ekle(YG.kapak(16, 6, 1.9), s, 0, 21.2, -0.4, { s: [22.4, 21, 21.4], r: [-0.7, 0, 0] });
      [[-36, 44, 7.6, 7], [-10, 48, 8.2, 7.6], [18, 46, 7.8, 7], [42, 40, 7, 6.4]].forEach(([az, yuk, boy, en], i) =>
        tut(az, yuk, boy, en, { savur: [0.45, -1.4, 0.3], buk: [1, -0.4, 0], k: 0.4, renk: i % 2 ? s : acik(s, 0.07), donme: 0, gomme: 0.9, yassi: 0.6 }));
      const altin = c.idx === 2;
      const kenar = altin ? "#f59e0b" : "#6b4226", tepe = altin ? "#fbbf24" : "#8b3a1a", bant = altin ? "#7c2d12" : ALTIN;
      sc.ekle(YG.silindir(31, 34, 22), kenar, 0, 41.6, 1, { s: [1, 3, 1] });                                  // geniş şapka kenarı
      sc.ekle(YG.halka(0.05, 5, 24), koyu(kenar, 0.16), 0, 42.8, 1, { s: [33.6, 33.6, 33.6], r: [Math.PI / 2, 0, 0], kontur: 0 });
      sc.ekle(YG.silindir(15.4, 17.6, 18), tepe, 0, 50, 0.4, { s: [1, 15, 1] });                              // şapka tepesi
      sc.ekle(YG.kure(14, 6), koyu(tepe, 0.14), 0, 57.2, 0.4, { s: [15.4, 3.6, 15.4], kontur: 0 });           // tepe çukuru
      sc.ekle(YG.silindir(18, 18, 18), bant, 0, 45.6, 0.4, { s: [1, 3.8, 1] });                               // şapka bandı
      sc.ekle(YG.kutu(5, 4.4, 1.6, 0.3, 1), "#fde68a", 0, 45.6, 18.3, { kontur: 0 });
      sc.bitir(bas);
    },
    silah() { return ponkoSilahKur(); },
  });
}

function gulIskelet(idx, gunKey) {
  return yumKur("gul", idx, gunKey, {
    yuzOpt: { kasS: 0.78, kasAci: -0.08, kasY: 0.4 },
    renk: (r) => ({
      pant: r.legs, yaka: acik(r.body, 0.45),
      botOpt: { bot: "#6b4226", taban: "#2c1b0d", botAcik: "#8a5a32", kayis: "#8a5a32", kb: 14 },
    }),
    govde(gv, c) {
      gv.ekle(YG.kutu(27, 6, 17.6, 0.4, 2), koyu(c.ust, 0.14), 0, 0.4, 0);                                     // tunik eteği
      yakaEkle(gv, c.yaka, 27);
      gv.ekle(YG.halka(0.12, 4, 14), ALTIN, 0, 26.4, 0, { s: [6.4, 6.4, 6.4], r: [Math.PI / 2, 0, 0], kontur: 0 }); // altın yaka halkası
      kemerEkle(gv, "#5b3a1e", ALTIN, 7.6);
    },
    kol: (c) => ({ ust: c.ust, manset: ALTIN, mansetY: -17.6, on: c.ust }),
    sac(bas, c) {
      const { sc, tut } = sacKur(), s = c.sac, sa = acik(s, 0.07);
      sc.ekle(YG.kapak(16, 6, 2.0), s, 0, 21.2, -0.6, { s: [22.4, 21, 21.4], r: [-0.85, 0, 0] });
      sc.ekle(YG.kure(10, 6), s, 0, 12, -10, { s: [20, 19, 10.5] });                                         // küt arka saç
      for (const yon of [-1, 1]) {
        sc.ekle(YG.kapsul(5.2, 11, 6), s, yon * 20, 11, 1, { r: [0, 0, yon * -0.06] });                      // omza küt yan saç
        sc.ekle(YG.kure(7, 5), sa, yon * 20, 4.2, 1, { s: [5.4, 3.2, 5.2], kontur: 0 });
      }
      [[-30, 46, 6.6, 8], [-10, 50, 7, 8.4], [10, 50, 7, 8.4], [30, 46, 6.6, 8]].forEach(([az, yuk, boy, en], i) =>
        tut(az, yuk, boy, en, { savur: [0, -1.5, 0.35], buk: [i < 2 ? -1 : 1, -0.2, 0], k: 0.2, renk: i % 3 ? s : sa, donme: 0, gomme: 0.9, yassi: 0.6 }));
      // Taç: altın halka, beş sivri diş, kırmızı-pembe taşlar
      sc.ekle(YG.silindir(15.4, 16.6, 18), ALTIN, 0, 41.6, 0.6, { s: [1, 4.6, 1] });
      sc.ekle(YG.silindir(16.8, 16.8, 18), "#fde68a", 0, 43.6, 0.6, { s: [1, 1.6, 1], kontur: 0 });
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2, x = Math.sin(a) * 12.6, z = Math.cos(a) * 12.6;
        sc.ekle(YG.koni(6), ALTIN, x, 48.4, z + 0.6, { s: [3.2, 9.4, 3.2] });
        sc.ekle(YG.kure(6, 4), i % 2 ? "#f472b6" : "#ef4444", x * 1.2, 42.4, z * 1.2 + 0.6, { s: 1.7, kontur: 0 });
      }
      sc.ekle(YG.kure(7, 5), "#ef4444", 0, 42, 16.8, { s: 2.4, kontur: 0 });
      sc.bitir(bas);
    },
    silah() { return gulSilahKur(); },
  });
}

function raniIskelet(idx, gunKey) {
  return yumKur("rani", idx, gunKey, {
    yuzOpt: { kasS: 0.78, kasAci: -0.08, kasY: 0.4 },
    renk: (r) => ({
      pant: r.legs, pantOpt: { cep: true, alt: -22 }, yaka: acik(r.body, 0.45), cizgi: acik(r.body, 0.5),
      botOpt: { bot: koyu(r.body, 0.1), taban: "#f1f5f9", botAcik: "#f8fafc", kb: 5, bag: "#ffffff" },
    }),
    govde(gv, c) {
      yakaEkle(gv, c.yaka);
      gv.ekle(YG.kutu(1.4, 21, 1.2, 0.3, 1), c.cizgi, 0, 15.5, 8.3, { kontur: 0 });                            // fermuar şeridi
      for (const yon of [-1, 1]) gv.ekle(YG.kutu(1, 18, 1, 0.3, 1), c.cizgi, yon * 7.2, 15.4, 8.2, { r: [0, 0, yon * 0.06], kontur: 0 }); // şerit
      kemerEkle(gv, "#6b3f1d", ALTIN, 7);
      gv.ekle(YG.kutu(26.2, 2.6, 17.2, 0.4, 1), c.cizgi, 0, 28, 0, { kontur: 0 });                              // omuz şeridi
    },
    kol: (c) => ({ ust: c.ust, manset: c.cizgi, mansetY: -17.4, on: c.ust }),
    sac(bas, c) {
      const { sc, tut } = sacKur(), s = c.sac, sa = acik(s, 0.07);
      sc.ekle(YG.kapak(16, 6, 1.95), s, 0, 21.2, -0.6, { s: [22.4, 21, 21.4], r: [-0.82, 0, 0] });
      sc.ekle(YG.kure(10, 6), s, 0, 14, -10, { s: [19, 16, 9.5] });
      for (const yon of [-1, 1]) {
        sc.ekle(YG.kure(10, 6), s, yon * 22.6, 38, -3, { s: 9.8 });                                           // iri yan topuzlar
        sc.ekle(YG.kure(7, 5), sa, yon * 24, 41.6, 3.4, { s: [3.8, 2.8, 2.4], kontur: 0 });                  // topuz parıltısı
        sc.ekle(YG.kapsul(4.4, 11, 6), s, yon * 20.4, 15, 1.4, { r: [0, 0, yon * 0.08] });                   // yüzü saran yan saç
      }
      [[-34, 46, 6.6, 7.6], [-10, 50, 7, 8.2], [14, 50, 7, 8.2], [36, 46, 6.6, 7.4]].forEach(([az, yuk, boy, en], i) =>
        tut(az, yuk, boy, en, { savur: [0.35, -1.5, 0.3], buk: [1, -0.3, 0], k: 0.3, renk: s, donme: 0, gomme: 0.9, yassi: 0.6 }));
      sc.bitir(bas);
    },
    silah() { return raniSilahKur(); },
  });
}

function betiIskelet(idx, gunKey) {
  return yumKur("beti", idx, gunKey, {
    yuzOpt: { kasS: 0.78, kasAci: -0.08, kasY: 0.4 },
    renk: (r) => ({
      pant: r.legs, pantOpt: { alt: -22 }, yaka: acik(r.body, 0.5), bant: acik(r.body, 0.3),
      botOpt: { bot: koyu(r.legs, 0.12), taban: "#f1f5f9", botAcik: acik(r.legs, 0.2), kb: 5, bag: "#ffffff" },
    }),
    govde(gv, c) {
      yakaEkle(gv, c.yaka);
      gv.ekle(YG.kutu(26.2, 4.6, 17.2, 0.4, 2), c.bant, 0, 0.8, 0, { kontur: 0 });                              // süveter etek bandı
      const kalp = "#ffffff";
      for (const x of [-5.6, 5.6]) {                                                                           // göğüste iki küçük kalp
        for (const yon of [-1, 1]) gv.ekle(YG.kure(6, 4), kalp, x + yon * 1.3, 19.4, 8.7, { s: [1.7, 1.7, 0.8], kontur: 0 });
        gv.ekle(YG.koni(4), kalp, x, 17.6, 8.7, { s: [3.2, 3.4, 0.9], r: [Math.PI, 0, Math.PI / 4], kontur: 0 });
      }
    },
    kol: (c) => ({ ust: c.ust, manset: c.bant, mansetY: -18, on: c.ust }),
    sac(bas, c) {
      const { sc, tut } = sacKur(), s = c.sac, sk = koyu(s, 0.1);
      sc.ekle(YG.kapak(16, 6, 1.95), s, 0, 21.2, -0.6, { s: [22.4, 21, 21.4], r: [-0.82, 0, 0] });
      sc.ekle(YG.kure(10, 6), s, 0, 8, -10, { s: [20.5, 24, 11] });                                          // uzun arka saç
      for (const yon of [-1, 1]) {
        sc.ekle(YG.kapsul(4.8, 14, 6), s, yon * 20, 10, 0.8, { r: [0, 0, yon * 0.08] });                     // uzun yan saç
        for (let i = 0; i < 3; i++) sc.ekle(YG.kure(7, 5), i % 2 ? sk : s, yon * (21.6 - (i % 2) * 2), 0 - i * 5.4, -1.5 - i * 2, { s: [5.6, 5.2, 5.4], kontur: i === 2 ? 1 : 0 }); // dalgalı tutamlar
      }
      [[-34, 46, 6.4, 7.4], [-10, 50, 6.8, 8], [12, 50, 6.8, 8], [34, 46, 6.4, 7.4]].forEach(([az, yuk, boy, en], i) =>
        tut(az, yuk, boy, en, { savur: [0.2, -1.1, 0.35], buk: [i < 2 ? -1 : 1, -0.4, 0], k: 0.4, renk: s, donme: 0, gomme: 0.9, yassi: 0.6 }));
      // Lolipop gibi sarmal çizgili bere: sekiz dilim, saç rengi ile beyaz sırayla
      for (let i = 0; i < 6; i++)
        sc.ekle(YG.beretDilim(), i % 2 ? "#ffffff" : acik(s, 0.12), 0, 42, 0.4, { s: [21, 11, 21], r: [0, i * Math.PI / 3, -0.12] });
      sc.ekle(YG.silindir(19.6, 19.6, 12), s, 0, 39.4, 0.4, { s: [1, 3.8, 1], r: [0, 0, -0.12] });
      sc.ekle(YG.kure(7, 5), s, 0, 52.2, 0.4, { s: 3.4 });                                                   // tepe düğmesi
      sc.ekle(YG.kure(7, 5), "#ffffff", 11, 41.4, 17.2, { s: [4.2, 4.2, 1.6], kontur: 0 });                  // yan rozet
      sc.bitir(bas);
    },
    silah(c) { return betiSilahKur(c.r); },
  });
}
// Bere dilimi: yarım küreyi sekiz bölen çeyrek-dilim; her biri farklı renk alır.
YG.beretDilim = () => tabanGeo("beret", () => new THREE.SphereGeometry(1, 4, 6, 0, Math.PI / 3, 0, 1.85));

function fanatikIskelet(idx, gunKey) {
  return yumKur("fanatik", idx, gunKey, {
    renk: (r) => ({
      pant: r.body, pantOpt: { gen: 12.4, alt: -22 }, yaka: acik(r.body, 0.14),
      botOpt: { bot: "#1f2937", taban: "#f1f5f9", botAcik: "#374151", kb: 5 },
    }),
    govde(gv, c) {
      for (const yon of [-1, 1]) gv.ekle(YG.kutu(6, 26, 2.2, 0.4, 1), c.yaka, yon * 6, 16, 8.4, { r: [0, 0, yon * 0.22], kontur: 0 }); // karate gi yakası (V)
      gv.ekle(YG.kutu(18, 2.6, 2.2, 0.4, 1), koyu(c.ust, 0.18), 0, 27.4, 8, { kontur: 0 });
      gv.ekle(YG.kutu(28, 5, 17.6, 0.4, 2), "#0a0a0a", 0, 1, 0, { kontur: 0 });                                // siyah kuşak
      gv.ekle(YG.kutu(7, 7, 2.6, 0.4, 1), "#0a0a0a", 0, 1, 8.8, { r: [0, 0, 0.4], kontur: 0 });                // kuşak düğümü
      gv.ekle(YG.kutu(3, 10, 1.8, 0.4, 1), "#0a0a0a", -5, -5, 8.6, { r: [0, 0, 0.1], kontur: 0 });             // kuşak uçları
      gv.ekle(YG.kutu(3, 9, 1.8, 0.4, 1), "#0a0a0a", -8, -4, 8.4, { r: [0, 0, -0.1], kontur: 0 });
    },
    kol: (c) => ({ ust: c.ust, manset: koyu(c.ust, 0.12), mansetY: -9.6 }),
    sac(bas, c) {
      const { sc, tut } = sacKur(), s = c.sac;
      sc.ekle(YG.kapak(16, 6, 1.9), s, 0, 21.2, -0.5, { s: [22.4, 21, 21.4], r: [-0.62, 0, 0] });
      // Dikleşen sivri saçlar: tepeden dağılan, ucu savrulan tutamlar
      [[0, 74, 14, 8.4, [0.1, 0.5, 0]], [-40, 66, 13, 8, [-0.6, 0.3, 0]], [40, 66, 13, 8, [0.6, 0.3, 0]],
        [-70, 58, 11, 7.4, [-0.6, 0.3, 0]], [70, 58, 11, 7.4, [0.6, 0.3, 0]], [150, 60, 13, 8.2, [0.3, 0.3, -0.6]],
        [-150, 60, 13, 8.2, [-0.3, 0.3, -0.6]], [180, 70, 12, 8, [0, 0.4, -0.4]], [-18, 60, 10, 7, [-0.3, 0.2, 0.4]], [24, 60, 10, 7, [0.3, 0.2, 0.4]]]
        .forEach(([az, yuk, boy, en, sv], i) => tut(az, yuk, boy, en, { savur: sv, buk: [i % 2 ? 1 : -1, -0.2, -0.2], k: 0.3, renk: i % 3 === 0 ? acik(s, 0.1) : s, donme: 0.2, gomme: 0.82 }));
      // Kırmızı alın bandı ve arkada iki uç
      sc.ekle(YG.halka(0.08, 6, 40), "#dc2626", 0, 30.6, -0.4, { s: [19.6, 19, 44], r: [Math.PI / 2, 0, 0], kontur: 0 });
      for (const yon of [-1, 1]) {
        sc.ekle(YG.kutu(5.4, 16, 1.5, 0.4, 1), "#dc2626", yon * 4.6, 24.6, -16.6, { r: [0.2, yon * 0.5, yon * 0.35], kontur: 0.7 });
        sc.ekle(YG.kutu(5.4, 2.4, 1.7, 0.4, 1), "#7f1d1d", yon * 7.6, 17.6, -19, { r: [0.2, yon * 0.5, yon * 0.35], kontur: 0 });
      }
      sc.bitir(bas);
    },
    silah() { return fanatikSilahKur(); },
  });
}

function silsenIskelet(idx, gunKey) {
  return yumKur("silsen", idx, gunKey, {
    yuzOpt: { kasS: 0.78, kasAci: -0.08, kasY: 0.4 },
    renk: (r) => {
      const tayt = karistir(koyu(r.body, 0.55), "#3a2a22", 0.5);
      return { pant: tayt, yaka: acik(r.body, 0.5), etek: koyu(r.body, 0.06), botOpt: { bot: "#6b4226", taban: "#2c1b0d", botAcik: "#8a5a32", kayis: ALTIN, kb: 14 } };
    },
    govde(gv, c) {
      gv.ekle(YG.silindir(13.5, 17, 18), c.etek, 0, -5, 0, { s: [1, 16, 1] });                                // genişleyen kısa etek
      gv.ekle(YG.silindir(17.1, 17.3, 18), acik(c.etek, 0.18), 0, -11.6, 0, { s: [1, 3, 1], kontur: 0 });     // etek ucu şeridi
      gv.ekle(YG.kutu(28, 4.2, 18, 0.4, 2), acik(c.ust, 0.1), 0, 1.2, 0, { kontur: 0 });                       // bel kuşağı
      gv.ekle(YG.kutu(26.6, 3.6, 17.6, 0.4, 1), "#6b3f1d", 0, 1.6, 0, { kontur: 0 });                          // deri kemer
      gv.ekle(YG.kutu(6.4, 5, 1.8, 0.25, 1), ALTIN, 0, 1.6, 9, { kontur: 0 });
      yakaEkle(gv, c.yaka, 27);
      for (let i = 0; i < 5; i++) {                                                                            // göğüste küçük papatya
        const a = i / 5 * Math.PI * 2;
        gv.ekle(YG.kure(6, 4), "#ffffff", Math.cos(a) * 2.1, 18.4 + Math.sin(a) * 2.1, 8.6, { s: [1.2, 1.2, 0.7], kontur: 0 });
      }
      gv.ekle(YG.kure(6, 4), "#facc15", 0, 18.4, 8.8, { s: [1.1, 1.1, 0.7], kontur: 0 });
    },
    kol: (c) => ({ ust: c.ust, manset: acik(c.ust, 0.25), mansetY: -17.4, on: c.ust }),
    sac(bas, c) {
      const { sc, tut } = sacKur(), s = c.sac, sa = acik(s, 0.07);
      sc.ekle(YG.kapak(16, 6, 2.0), s, 0, 21.2, -0.6, { s: [22.4, 21, 21.4], r: [-0.85, 0, 0] });
      sc.ekle(YG.kure(10, 6), s, 0, 4, -10.5, { s: [20.5, 30, 10.5] });                                      // uzun arka saç
      for (const yon of [-1, 1]) sc.ekle(YG.kapsul(4.8, 16, 6), yon > 0 ? sa : s, yon * 20.2, 7, 0.6, { r: [0, 0, yon * -0.06] });
      [[-32, 46, 6.6, 8], [-11, 50, 7, 8.4], [11, 50, 7, 8.4], [32, 46, 6.6, 8]].forEach(([az, yuk, boy, en], i) =>
        tut(az, yuk, boy, en, { savur: [0, -1.5, 0.35], buk: [i < 2 ? -1 : 1, -0.2, 0], k: 0.2, renk: i % 2 ? sa : s, donme: 0, gomme: 0.9, yassi: 0.6 }));
      sc.bitir(bas);
    },
    silah() { return silsenSilahKur(); },
  });
}

function sercinIskelet(idx, gunKey) {
  return yumKur("sercin", idx, gunKey, {
    renk: (r) => ({
      pant: r.legs, yaka: koyu(r.body, 0.2), etek: koyu(r.body, 0.08),
      botOpt: { bot: "#6b4226", taban: "#2c1b0d", botAcik: "#8a5a32", kayis: ALTIN, kb: 10 },
    }),
    yuzOpt: { agiz: false, burun: false, kasS: 0.78, kasAci: -0.08, kasY: 0.4 },
    govde(gv, c) {
      gv.ekle(YG.silindir(12.6, 16, 16), c.etek, 0, -1.2, 0, { s: [1, 8, 1] });                                  // kısa tunik eteği
      gv.ekle(YG.silindir(7.8, 8.6, 14), c.yaka, 0, 27, 0, { s: [1, 3.6, 1], kontur: 0 });                     // yuvarlak yaka
      kemerEkle(gv, "#4a2a10", ALTIN, 6);
      if (c.cos && c.cos.wings) {                                                                              // Kanatlı Kedi: sırtta iki küçük kanat
        const kanat = c.idx === 2 ? acik(c.ust, 0.55) : "#ffffff";
        for (const yon of [-1, 1]) for (let i = 0; i < 3; i++)
          gv.ekle(YG.kure(7, 5), kanat, yon * (11 + i * 3.4), 19 - i * 5, -10 - i * 2, { s: [3.2, 9.4 - i * 1.6, 1.3], r: [0, 0, yon * (0.55 + i * 0.22)] });
      }
    },
    kol: (c) => ({ ust: c.ust, manset: ALTIN, mansetY: -17.6, on: c.ust }),
    bas(bs, c, yuzZ) {
      bs.ekle(YG.kure(8, 6), "#fdba74", 0, 17.6, yuzZ(0, 17.6) - 0.5, { s: [7, 4.6, 2.2], kontur: 0 });        // maske bandı
      bs.ekle(YG.koni(7), "#fb923c", 0, 15.6, yuzZ(0, 15.6) + 2.4, { s: [4.4, 9, 3.4], r: [Math.PI / 2 + 0.12, 0, 0] }); // küçük turuncu gaga
      if (c.cos && c.cos.ears) {                                                                               // kedi kulakları
        for (const yon of [-1, 1]) {
          bs.ekle(YG.koni(5), c.ust, yon * 13, 42, -1, { s: [6, 12, 4.6], r: [0, 0, yon * -0.2] });
          bs.ekle(YG.koni(4), "#f9a8d4", yon * 13, 41.4, 0.6, { s: [3, 7, 2], r: [0, 0, yon * -0.2], kontur: 0 });
        }
      }
    },
    sac(bas, c) {
      const { sc, tut } = sacKur(), s = c.sac, sa = acik(s, 0.07);
      sc.ekle(YG.kapak(16, 6, 2.0), s, 0, 21.2, -0.6, { s: [22.4, 21, 21.4], r: [-0.85, 0, 0] });
      sc.ekle(YG.kure(10, 6), s, 0, 6, -10.5, { s: [20.5, 27, 10.5] });                                      // düz uzun arka saç
      for (const yon of [-1, 1]) sc.ekle(YG.kapsul(4.6, 15, 6), s, yon * 20.2, 8, 0.6, { r: [0, 0, yon * -0.05] });
      [[-34, 46, 6.6, 8], [-12, 50, 7, 8.4], [10, 50, 7, 8.4], [32, 46, 6.6, 8]].forEach(([az, yuk, boy, en], i) =>
        tut(az, yuk, boy, en, { savur: [0, -1.5, 0.35], buk: [i < 2 ? -1 : 1, -0.2, 0], k: 0.2, renk: i % 2 ? sa : s, donme: 0, gomme: 0.9, yassi: 0.6 }));
      sc.bitir(bas);
    },
    silah(c) { return sercinSilahKur(c.r); },
  });
}

// ===== KAR3: Dünya Turu botunun ülkeye özel 3D giysisi (uc-ulke-bot.js tablosu) =====
// 13 parametrik aksesuar ailesi; baş aileleri kafa kemiğine (rig.bas), gövde aileleri gövde kemiğine (rig.govde) birleştirilmiş
// tek ağ olarak eklenir (yapi): yürürken ve nişan alırken modelle birlikte oynar. Gövde tonu kayış, omuzluk ve göğüs yan
// şeridine verilir (gözler ve ışıklar cyan kalır). Baş tepesi y=36 (kutu), yüz ekranı z=17.2 önde, gövde üstü y=27.5.
const ULKE_SAC_ACIK = new Set(["tac", "bant"]); // bu baş aileleri saç tutamlarını örtmez
const ULKE_GOVDE_AILE = new Set(["atki", "yaka", "kusak", "sal", "aski"]);
const A_B = "#f4efe0";
function _yazac() { // ekle sayısını tutan yapi
  const y = yapi(); let n = 0; const e = y.ekle;
  y.ekle = function (...a) { n++; return e.apply(y, a); };
  y.say = () => n;
  return y;
}
function _halka(n, rx, rz, f) { for (let i = 0; i < n; i++) { const t = i / n * Math.PI * 2; f(i, t, rx * Math.sin(t), rz * Math.cos(t)); } }
function _dongu(a, i) { return a[i % a.length]; }

function _cicekKur(o, B, G) {
  const Y = o.govde ? G : B, dik = !!(o.govde || o.onde);
  const x = o.x || 0, yy = o.y === undefined ? 38.5 : o.y, z = o.z || 0, tur = o.tur;
  const yap = o.yaprak || "#4f9a45";
  // yerel (lx, ly=yukarı/dışa, lz) -> dünya
  const P = (lx, ly, lz) => dik ? [x + lx, yy + lz, z + ly] : [x + lx, yy + ly, z + lz];
  const S = (sx, sy, sz) => dik ? [sx, sz, sy] : [sx, sy, sz];
  const rz = (a) => dik ? [0, a, 0] : [0, 0, a];   // yerel z çevresinde dönüş
  const ry = (a) => dik ? [0, 0, a] : [0, a, 0];   // yerel y çevresinde dönüş
  const ek = (geo, renk, lx, ly, lz, s, r) => Y.ekle(geo, renk, ...P(lx, ly, lz), { s: S(...s), r, kontur: 0 });
  const kure = YG.kure(8, 5);
  if (!dik && tur !== "lavanta") ek(kure, yap, 0, -1.4, 0, [3.6, 1.2, 2.8], [0, 0, 0]); // taban yaprağı
  if (tur === "lale") {
    for (let i = 0; i < 3; i++) { const t = i * Math.PI * 2 / 3; ek(kure, o.r, Math.sin(t) * 2.4, 4.6, Math.cos(t) * 2.4, [4, 7, 3.4], [0, 0, 0]); }
    ek(YG.kutu(1.4, 5, 1.4, 0.4, 1), yap, 0, -0.6, 0, [1, 1, 1], [0, 0, 0]);
    for (const yon of [-1, 1]) ek(kure, yap, yon * 3.8, 0.8, 0, [1.7, 6.4, 1.2], rz(-yon * 0.7));
  } else if (tur === "lavanta") {
    ek(YG.kutu(0.7, 10, 0.7, 0.4, 1), yap, 0, 3.5, 0, [1, 1, 1], [0, 0, 0]);
    for (let i = 0; i < 5; i++) ek(kure, o.r, (i % 2 ? 0.5 : -0.5), 3 + i * 1.7, 0, [1.3, 1.1, 1.3], [0, 0, 0]);
    ek(kure, yap, 2, 1, 0, [0.8, 3.4, 0.7], rz(-0.5));
  } else if (tur === "karanfil") {
    _halka(8, 2.6, 2.6, (i, t, px, pz) => ek(kure, yap, px, 0, pz, [1.7, 1.5, 1.7], [0, 0, 0]));
    ek(kure, o.r, 0, 0.8, 0, [3.4, 2.8, 3.4], [0, 0, 0]);
    _halka(5, 1.5, 1.5, (i, t, px, pz) => ek(kure, o.r, px, 1.9, pz, [1.3, 1.2, 1.3], [0, 0, 0]));
  } else if (tur === "orkide") {
    for (let i = 0; i < 3; i++) { const t = i * Math.PI * 2 / 3 + 0.5; ek(kure, o.r, Math.sin(t) * 3, 0.6, Math.cos(t) * 3, [3.2, 1.1, 1.8], ry(t)); }
    for (const yon of [-1, 1]) ek(kure, "#e9a0dc", yon * 2, 1.4, -2, [2, 1, 1.5], ry(yon * 0.8));
    ek(kure, "#f2c12a", 0, 1.2, 0, [1.4, 1.2, 1.4], [0, 0, 0]);
  } else if (tur === "lotus" || tur === "nilufer") {
    const n = tur === "lotus" ? 5 : 7;
    for (let i = 0; i < n; i++) { const a = (i / (n - 1) - 0.5) * 2.0; ek(kure, i % 2 ? o.r : "#f8c6d8", Math.sin(a) * 2.6, 2 + Math.cos(a) * 1.4, 0, [1.6, 3.8, 1.1], rz(-a)); }
    ek(kure, "#f2c12a", 0, 0.8, 0, [1.4, 1.2, 1.4], [0, 0, 0]);
    if (tur === "nilufer") ek(kure, yap, 0, -1.2, 0, [4.4, 0.9, 3.4], [0, 0, 0]);
  } else if (tur === "disk") {
    Y.ekle(YG.silindir(1, 1, 14), o.r, ...P(0, 0, 0), { s: S(3.6, 1, 3.6), r: dik ? [Math.PI / 2, 0, 0] : [0, 0, 0], kontur: 0 });
    Y.ekle(YG.silindir(1, 1, 14), "#f4efe0", ...P(0, 0.4, 0), { s: S(1.6, 0.6, 1.6), r: dik ? [Math.PI / 2, 0, 0] : [0, 0, 0], kontur: 0 });
  } else { // papatya / sakura: 6 yassı yaprak
    for (let i = 0; i < 6; i++) { const t = i * Math.PI / 3; ek(kure, o.r, Math.sin(t) * 2.5, 0.4, Math.cos(t) * 2.5, [2.5, 1, 1.4], ry(t + Math.PI / 2)); }
    ek(kure, "#f2c12a", 0, 1.1, 0, [1.5, 1.2, 1.5], [0, 0, 0]);
  }
}

const ULKE_AILE = {
  bere(o, B) {
    const yan = !!o.yan, x = yan ? -3 : 0, yas = !!o.yassi;
    const rx = yas ? 22.5 : 21.5, ry = yas ? 5.5 : 8, rzz = yas ? 21 : 20.5;
    B.ekle(YG.kure(14, 8), o.r, x, 37.2, -0.5, { s: [rx, ry, rzz], r: yan ? [0.1, 0, -0.28] : [0.08, 0, 0] });
    (o.desen || []).forEach((c, i) => {
      const yy = 34.6 + i * 2.6, k = Math.sqrt(Math.max(0, 1 - ((yy - 37.2) / ry) ** 2));
      B.ekle(YG.silindir(1, 1, 16), c, x, yy, -0.5, { s: [rx * k + 0.5, 1.6, rzz * k + 0.5], kontur: 0 });
    });
    if (o.ponpon) B.ekle(YG.kure(10, 6), o.ponpon, x, 45.2, -0.5, { s: 3.6, kontur: 0 });
    else if (!yas && !o.kulak) B.ekle(YG.kutu(1.6, 2.6, 1.6, 0.4, 1), koyu(o.r, 0.35), x, 45.4, -0.5, { kontur: 0 });
    if (o.kulak) for (const yon of [-1, 1]) {
      B.ekle(YG.kutu(3.4, 14, 9, 0.35, 2), o.r, yon * 19.9, 25, 0, {});
      B.ekle(YG.kure(8, 5), "#f2c12a", yon * 19.9, 17, 0, { s: 2.2, kontur: 0 });
    }
  },
  kep(o, B) {
    const h = o.yuk || 10, ust = o.ust || 0.8, top = 36 + h;
    if (o.kare) B.ekle(YG.kutu(37.6, h, 34.4, 0.3, 2), o.r, 0, 35.5 + h / 2, 0, {});
    else B.ekle(YG.silindir(ust, 1, 18), o.r, 0, 35.5 + h / 2, 0, { s: [19.8, h, 18.6] });
    if (o.bant) B.ekle(YG.silindir(1, 1, 18), o.bant, 0, 36.9, 0, { s: [o.kare ? 19.2 : 20.3, 2.6, o.kare ? 17.6 : 19.1], kontur: 0 });
    if (o.kurk) B.ekle(YG.silindir(1, 1, 18), o.kurk, 0, 37.2, 0, { s: [20.9, 3.8, 19.7] });
    const dy = 36 + h * 0.55, f = 1 - (1 - ust) * 0.55;
    if (o.desen) {
      if (o.kare) for (let i = -5; i <= 5; i++) { B.ekle(YG.kutu(2.4, 2.4, 1.2, 0.3, 1), _dongu(o.desen, i + 5), i * 3.3, dy, 17.6, { kontur: 0 }); B.ekle(YG.kutu(2.4, 2.4, 1.2, 0.3, 1), _dongu(o.desen, i + 5), i * 3.3, dy, -17.6, { kontur: 0 }); }
      else _halka(14, 19.8 * f + 0.6, 18.6 * f + 0.6, (i, t, px, pz) => B.ekle(YG.kutu(2.4, 2.4, 1.2, 0.3, 1), _dongu(o.desen, i), px, dy, pz, { r: [0, t, 0], kontur: 0 }));
    }
    if (o.tuy) B.ekle(YG.kapsul(1.4, 11, 5), o.tuy, -12, top + 3, -2, { r: [0.2, 0, 0.45], kontur: 0 });
    if (o.cicekler) o.cicekler.forEach((c, i) => B.ekle(YG.kure(8, 5), c, (i - 1) * 4.6, top + 1.2, 0, { s: 3, kontur: 0 }));
    if (o.kurdele) o.kurdele.forEach((c, i) => B.ekle(YG.kutu(2.2, 16, 0.8, 0.3, 1), c, (i - 1) * 6, 27, -18.2, { r: [0, 0, (i - 1) * 0.12], kontur: 0 }));
    if (o.kulak) for (const yon of [-1, 1]) {
      B.ekle(YG.kutu(3.6, 14, 10, 0.35, 2), o.r, yon * 19.8, 28, 0, {});
      B.ekle(YG.kutu(4, 3.6, 10.4, 0.35, 1), o.kurk || o.r, yon * 19.8, 21, 0, { kontur: 0 });
    }
    if (o.tepe) _halka(12, 17.8, 16.8, (i, t, px, pz) => B.ekle(YG.kure(8, 5), A_B, px, top + 0.3, pz, { s: 1.9, kontur: 0 }));
  },
  genis(o, B) {
    const R = o.kenar || 25, h = o.yuk || 9, ust = o.ust || 0.78;
    B.ekle(YG.silindir(1, 1, 22), o.r, 0, 36.8, 0.5, { s: [R, 1.8, R * 0.95], r: o.kivrik ? [-0.05, 0, 0] : [0, 0, 0] });
    B.ekle(YG.silindir(ust, 1, 18), o.r, 0, 37.5 + h / 2, 0, { s: [14.5, h, 14] });
    B.ekle(YG.silindir(1, 1, 18), o.ser, 0, 38.9, 0, { s: [15.1, 2.4, 14.6], kontur: 0 });
    if (o.desen) _halka(14, 15.2, 14.7, (i, t, px, pz) => B.ekle(YG.kutu(2.2, 1.8, 1.2, 0.3, 1), o.desen[0], px, 38.9 + (i % 2 ? 0.9 : -0.9), pz, { r: [0, t, 0], kontur: 0 }));
    if (o.kagit) _halka(18, R - 0.6, (R - 0.6) * 0.95, (i, t, px, pz) => B.ekle(YG.koni(3), _dongu(o.kagit, i), px, 34.6, pz + 0.5, { s: [1.8, 4.2, 1.8], r: [Math.PI, t, 0], kontur: 0 }));
  },
  koni(o, B) {
    const R = o.yaricap || 16, h = o.yuk || 15, kn = o.kenar || 12;
    B.ekle(YG.koni(kn), o.r, 0, 36.4 + h / 2, 0, { s: [R, h, R * 0.95], r: [0, kn === 3 ? 0.5 : 0, -(o.egim || 0)] });
    const rr = R * (1 - 1.4 / h) + 0.4;
    if (o.bant) B.ekle(YG.silindir(1, 1, 18), o.bant, 0, 37.8, 0, { s: [rr, 2.2, rr * 0.95], kontur: 0 });
    if (o.fayans) _halka(12, rr + 0.9, (rr + 0.9) * 0.95, (i, t, px, pz) => B.ekle(YG.kutu(2.8, 2.8, 1.4, 0.3, 1), _dongu(o.fayans, i), px, 38.4, pz, { r: [0, t, 0], kontur: 0 }));
    if (o.kivrim) B.ekle(YG.yay(Math.PI * 1.7), o.kivrim, 5, 36.4 + h * 0.62, 6, { s: 4.5, r: [0.4, 0.6, 0.2], kontur: 0 });
  },
  tac(o, B) {
    const yaprak2 = o.yaprak2 || o.yaprak, n = 11, kt = o.cicek || [];
    _halka(n, 16.8, 15.8, (i, t, px, pz) => {
      if (i % 2 === 0 || !kt.length) B.ekle(YG.kure(8, 5), i % 4 ? o.yaprak : yaprak2, px, 36.7, pz, { s: [3.6, 1.5, 2.4], r: [0, t + Math.PI / 2, 0], kontur: 0 });
      else {
        B.ekle(YG.kure(8, 5), _dongu(kt, i >> 1), px, 37.7, pz, { s: 2.7, kontur: 0 });
        B.ekle(YG.kure(6, 4), "#f2c12a", px, 39.2, pz, { s: 1.0, kontur: 0 });
      }
    });
    if (o.tuy) o.tuy.forEach((c, j, a) => B.ekle(YG.kapsul(1.5, 12, 5), c, (j - (a.length - 1) / 2) * 5, 42, -13, { r: [-0.5, 0, (j - (a.length - 1) / 2) * 0.5], kontur: 0 }));
    if (o.kurdele) o.kurdele.forEach((c, i) => B.ekle(YG.kutu(2.2, 14, 0.8, 0.3, 1), c, (i ? 1 : -1) * 5, 27, -18.2, { r: [0, 0, (i ? 1 : -1) * 0.14], kontur: 0 }));
  },
  sargi(o, B) {
    B.ekle(YG.kure(14, 8), o.r, 0, 36.4, -0.4, { s: [20.8, 9.2, 19.6] });
    B.ekle(YG.silindir(1, 1, 18), o.bag, 0, 37.4, -0.4, { s: [20.9, 1.7, 19.7], kontur: 0 });
    if (o.seritli) B.ekle(YG.silindir(1, 1, 18), o.bag, 0, 40.6, -0.4, { s: [18.6, 1.5, 17.5], kontur: 0 });
    if (o.dugum === "kelebek") {
      for (const yon of [-1, 1]) B.ekle(YG.kure(8, 5), o.bag, yon * 5.4, 45, 1, { s: [5.4, 3, 2.6], r: [0, 0, yon * 0.6], kontur: 0 });
      B.ekle(YG.kure(8, 5), o.bag, 0, 44.6, 1, { s: 2.2, kontur: 0 });
    } else if (o.dugum === "yan") B.ekle(YG.kure(8, 5), o.bag, 10, 44.4, 0, { s: [6, 3.4, 3], r: [0, 0, -0.7], kontur: 0 });
    if (o.uc) {
      B.ekle(YG.kutu(2.4, 19, 10, 0.3, 1), o.r, -20.4, 20, -4, {});
      B.ekle(YG.kutu(2.8, 2, 10.4, 0.25, 1), o.bag, -20.4, 11.4, -4, { kontur: 0 });
    }
  },
  bant(o, B) {
    const c = o.renkler;
    B.ekle(YG.kutu(39.2, 3.2, 1.4, 0.3, 1), c[0], 0, 33.6, 17.7, { kontur: 0 });
    B.ekle(YG.kutu(39.2, 3.2, 1.4, 0.3, 1), c[0], 0, 33.6, -17.7, { kontur: 0 });
    for (const yon of [-1, 1]) B.ekle(YG.kutu(1.4, 3.2, 35.4, 0.3, 1), c[0], yon * 19.7, 33.6, 0, { kontur: 0 });
    if (c.length > 1) for (let i = 0; i < 7; i++) B.ekle(YG.kure(8, 5), _dongu(c, i), -12 + i * 4, 33.6, 18.6, { s: 1.6, kontur: 0 });
    if (o.kuyruk) o.kuyruk.forEach((k, i) => B.ekle(YG.kutu(2.4, 15, 0.8, 0.3, 1), k, -14 + i * 5, 25 - i, -18.5, { r: [0, 0, (i ? 1 : -1) * 0.15], kontur: 0 }));
  },
  cicek: _cicekKur,
  atki(o, B, G) {
    G.ekle(YG.kutu(33.4, 4.4, 21, 0.35, 2), o.r, 0, 25.6, 0.2, {});
    (o.cizgi || []).forEach((c, j) => { for (const yon of [-1, 1]) G.ekle(YG.kutu(1.7, 4.8, 21.6, 0.2, 1), c, yon * (5 + j * 4.6), 25.6, 0.2, { kontur: 0 }); });
    const uc = o.uc || "kuyruk";
    if (uc === "ucgen") {
      G.ekle(YG.koni(3), o.r, 0, 20, 10.6, { s: [6.8, 9, 1.8], r: [Math.PI, 0, 0], kontur: 0 });
      if (o.nokta) for (const [px, py] of [[0, 21.4], [-2.2, 19.8], [2.2, 19.8]]) G.ekle(YG.kure(6, 4), o.nokta, px, py, 11.6, { s: 0.8, kontur: 0 });
    } else {
      G.ekle(YG.kutu(6, 15, 2.2, 0.3, 1), o.r, -11.5, 17.8, 10.4, {});
      (o.cizgi || []).slice(0, 1).forEach((c) => { G.ekle(YG.kutu(6.4, 1.6, 2.6, 0.2, 1), c, -11.5, 14.5, 10.4, { kontur: 0 }); G.ekle(YG.kutu(6.4, 1.6, 2.6, 0.2, 1), c, -11.5, 19.5, 10.4, { kontur: 0 }); });
    }
  },
  yaka(o, B, G) {
    const n = o.n || 16, g = o.genis || 1, rad = o.yaricap || 2.2, c = o.renkler;
    _halka(n, 15.8 * g, 10.2 * g, (i, t, px, pz) => {
      if (o.sekil === "kutu") G.ekle(YG.kutu(rad * 1.8, rad * 1.4, rad * 1.4, 0.3, 1), _dongu(c, i), px, 26.3, pz, { r: [0, t, 0], kontur: 0 });
      else G.ekle(YG.kure(8, 5), _dongu(c, i), px, 26.3, pz, { s: rad, kontur: 0 });
    });
  },
  kusak(o, B, G) {
    G.ekle(YG.kutu(32.6, 3.8, 19.6, 0.3, 2), o.r, 0, 5.6, 0, {});
    G.ekle(YG.kutu(33, 1.1, 20, 0.2, 1), o.c2, 0, 5.6, 0, { kontur: 0 });
    if (o.c3) { G.ekle(YG.kutu(33, 0.8, 20, 0.2, 1), o.c3, 0, 7.4, 0, { kontur: 0 }); G.ekle(YG.kutu(33, 0.8, 20, 0.2, 1), o.c3, 0, 3.8, 0, { kontur: 0 }); }
    if (o.toka) G.ekle(YG.silindir(1, 1, 14), o.toka, 0, 5.6, 10.3, { s: [2.4, 0.9, 2.4], r: [Math.PI / 2, 0, 0], kontur: 0 });
    if (o.dugum) {
      const u = o.uzun ? 16 : 9;
      G.ekle(YG.kure(8, 5), o.c2, -11, 5.6, 10.2, { s: [2.6, 2.4, 1.6], kontur: 0 });
      G.ekle(YG.kutu(2.6, u, 1, 0.3, 1), o.r, -12.6, 5.6 - u / 2, 10.3, { r: [0, 0, 0.18], kontur: 0 });
      G.ekle(YG.kutu(2.6, u, 1, 0.3, 1), o.c2, -9.4, 5.6 - u / 2, 10.3, { r: [0, 0, -0.18], kontur: 0 });
    }
  },
  sal(o, B, G) {
    G.ekle(YG.kutu(35.6, 4.6, 22.6, 0.35, 2), o.r, 0, 25, 0, {});
    G.ekle(YG.kutu(36, 1.3, 23, 0.2, 1), o.c2, 0, 22.8, 0, { kontur: 0 });
    G.ekle(YG.kutu(31, 15, 2.2, 0.3, 2), o.r, 0, 16.5, -10.2, {});
    G.ekle(YG.kutu(31.2, 2.2, 2.6, 0.2, 1), o.c2, 0, 10.2, -10.2, { kontur: 0 });
    if (o.c3) G.ekle(YG.kutu(31.2, 1, 2.6, 0.2, 1), o.c3, 0, 12.6, -10.2, { kontur: 0 });
    G.ekle(YG.kutu(6, 13, 2, 0.3, 1), o.r, -12.5, 17.5, 10.2, {});
    G.ekle(YG.kutu(6.3, 1.8, 2.4, 0.2, 1), o.c2, -12.5, 11.8, 10.2, { kontur: 0 });
  },
  aski(o, B, G) {
    for (const yon of [-1, 1]) {
      G.ekle(YG.kutu(3, 26, 1.4, 0.3, 1), o.r, yon * 10.5, 14.5, 9.6, { kontur: 0 });
      G.ekle(YG.kutu(3, 26, 1.4, 0.3, 1), o.r, yon * 10.5, 14.5, -9.6, { kontur: 0 });
      G.ekle(YG.kutu(3, 1.4, 19.6, 0.3, 1), o.r, yon * 10.5, 28.1, 0, { kontur: 0 });
      if (o.toka) G.ekle(YG.kure(8, 5), o.toka, yon * 10.5, 8, 10.4, { s: 1.5, kontur: 0 });
    }
  },
};

// Gövde tonu: bel kayışı, göğüs yan şeritleri ve omuzluklar (omuz kemiğine bağlı: kolla birlikte sallanır).
function _tonEkle(rig, ton) {
  const g = _yazac();
  g.ekle(YG.kutu(32.8, 2.4, 19.8, 0.3, 2), ton, 0, 0.7, 0, { kontur: 0 });
  for (const yon of [-1, 1]) g.ekle(YG.kutu(2, 13, 1.2, 0.3, 1), ton, yon * 13.4, 14, 9.5, { kontur: 0 });
  g.bitir(rig.govde);
  for (const [omuz, yon] of [[rig.omuzSag, 1], [rig.omuzSol, -1]]) {
    yapi().ekle(YG.kure(10, 6), ton, yon * 1.2, 2.4, 0, { s: [6.2, 3.4, 6] })
      .ekle(YG.silindir(1, 1, 14), ton, 0, -10.4, 0, { s: [5.9, 1.4, 5.9], kontur: 0 }).bitir(omuz);
  }
}
function ulkeGiydir(rig, kod) {
  const T = ULKE_BOT[kod];
  if (!T) return;
  const B = _yazac(), G = _yazac();
  for (const o of T.ogeler) ULKE_AILE[o.f](o, B, G);
  if (B.say()) B.bitir(rig.bas);
  if (G.say()) G.bitir(rig.govde);
  if (T.ton) _tonEkle(rig, T.ton);
  rig.ulke = kod;
}
// Saç tutamları: baş örten aksesuar (şapka, baş bağı, tepede çiçek) varsa gizlenir; taç ve alın bandında kalır.
function ulkeSacAcik(kod) {
  const T = ULKE_BOT[kod];
  if (!T) return true;
  return !T.ogeler.some((o) => !ULKE_GOVDE_AILE.has(o.f) && !ULKE_SAC_ACIK.has(o.f) && !(o.f === "cicek" && (o.govde || o.onde)));
}

// Yardımcı robot: gri metal gövde, mavi ışıklar, dişli ekran yüz, siyah saç tutamı, küçük blaster.
function botIskelet(costumeIdx = 0) {
  const kod = costumeIdx > 0 ? ulkeBotKodu(costumeIdx) : null, sacAcik = !kod || ulkeSacAcik(kod);
  const metal = "#64748b", acikMetal = "#cbd5e1", koyuMetal = "#334155", cyan = "#22d3ee";
  const rig = yumKur("bot", 0, "", {
    kalcaY: 30, omuzX: 17, bacakX: 8, basY: 26, basZ: 0, basEgim: 0, yuz: false, boyun: false,
    govdeBoyut: [30, 26, 18],
    renk: () => ({ ust: metal, ten: acikMetal, pant: koyuMetal }),
    kalca: (kalca) => yapi().ekle(YG.kutu(26, 8, 16, 0.4, 2), koyuMetal, 0, -2, 0, { kontur: 0 }).bitir(kalca),
    govde(gv) {
      gv.ekle(YG.kutu(16, 14, 1.6, 0.35, 2), acikMetal, 0, 13.4, 9.2, { kontur: 0 });                          // göğüs paneli
      gv.ekle(YG.kutu(32, 4, 19, 0.4, 2), koyuMetal, 0, 0, 0, { kontur: 0 });                                  // bel halkası
      for (const yon of [-1, 1]) gv.ekle(YG.kutu(5, 3, 1.2, 0.3, 1), "#94a3b8", yon * 10.4, 22, 9.2, { kontur: 0 });
    },
    govdeEk(govde) {
      yapi().ekle(YG.kutu(4, 4, 1.2, 0.35, 1), cyan, -4, 13.4, 10.2, { kontur: 0 })                           // iki mavi ışık
        .ekle(YG.kutu(4, 4, 1.2, 0.35, 1), cyan, 4, 13.4, 10.2, { kontur: 0 }).bitir(govde, 1, _isikMalzemeAl());
    },
    basKur(bs) { bs.ekle(YG.kutu(38, 34, 34, 0.32, 3), acikMetal, 0, 19, 0); },
    sac(bas) {
      const sc = yapi(), sac = "#27272a";
      sc.ekle(YG.kure(10, 6), sac, 0, 35.4, -1, { s: [14.6, 4.6, 13.6] });
      if (sacAcik) [[-9, -2, 0.4], [0, 2, -0.3], [9, -3, 0.5]].forEach(([x, z, e]) => sc.ekle(YG.koni(6), sac, x, 41, z, { s: [4.8, 9.4, 4.8], r: [0, 0, -e] }));
      // Dişli ekran: koyu ekran + beyaz dişler + koyu aralıklar
      sc.ekle(YG.kutu(28, 22, 2, 0.4, 2), "#0f172a", 0, 20, 17.2, { kontur: 0 });
      sc.ekle(YG.kutu(17, 9, 1.4, 0.35, 1), "#f8fafc", 0, 13, 18.4, { kontur: 0 });
      for (const x of [-6, -2, 2, 6]) sc.ekle(YG.kutu(1.4, 9, 1.6, 0.3, 1), "#0f172a", x, 13, 18.9, { kontur: 0 });
      sc.bitir(bas);
      const g = yapi();
      for (const yon of [-1, 1]) g.ekle(YG.kutu(7, 8, 1.4, 0.4, 1), cyan, yon * 7, 24, 18.6, { kontur: 0 });   // mavi gözler
      g.bitir(bas, 1, _isikMalzemeAl());
    },
    kol: () => ({ ust: metal, manset: koyuMetal, on: metal, el: acikMetal }),
    bacak(by) {
      by.ekle(YG.kutu(9.6, 24, 10.4, 0.35, 2), koyuMetal, 0, -11, 0);
      by.ekle(YG.kutu(12, 7, 14.6, 0.4, 2), "#1e293b", 0, -26.5, 1.2);
      by.ekle(YG.kutu(12.6, 2.6, 15.4, 0.4, 1), "#0f172a", 0, -29.2, 1.2, { kontur: 0 });
      by.ekle(YG.silindir(5.4, 5.4, 10), "#94a3b8", 0, -22, 0, { s: [1, 2.4, 1], kontur: 0 });
    },
    silah() { return botSilahKur(); },
  });
  if (kod) ulkeGiydir(rig, kod);
  return rig;
}

// Avcı anahtarı -> kurucu. kinkin için kinkinIskelet aynen kullanılır; öbürleri yumKur ile kurulur.
const YUMUSAK_AVCI = {
  veryi: veryiIskelet, mark: markIskelet, kent: kentIskelet, kornet: kornetIskelet, ponko: ponkoIskelet, gul: gulIskelet,
  rani: raniIskelet, beti: betiIskelet, fanatik: fanatikIskelet, silsen: silsenIskelet, sercin: sercinIskelet,
};

// ===== AVC1: avcılar Blender'da modellenmiş GLB'lerden gelir (araclar/blender/avci_<kod>.py → www/model/avci-<kod>.glb) =====
// Hangi avcıların GLB'si olduğu AVCI_GLB'de tek listedir: yeni model gelince yalnız ad eklenir (yükleyici, rig kurucu, kostüm hepsi ortak).
// Yükleme eşzamansız (ac() ile başlar; deneme paketinde window.MODEL_PAKET['avci-<kod>'] ya da dosya). GLB gelene, dosya yoksa ya da
// sözleşme eksikse kodla kurulan iskelet aynen çalışır; GLB gelince o avcının rig'leri, pişmiş duruşları ve ısınma kaydı atılır, yeniden pişer.
// Eklem sözleşmesi (araclar/blender/avci_ortak.py): kok > kalca > govde > bas; govde > omuz* > kol* > dirsek* > el*; kalca > bacak* > diz* > bilek*.
// Ağlar 'm_<eklem>' ve 'kontur_<eklem>'; göz düğümleri goz_sag/goz_sol; silah tutamağı 'silah_tutamak'. Kostüm: düğümün glTF extras'ında
// kostum=N (gizli=1): yalnız o kostümde görünür. Kostüm renkleri AVCI_KOSTUM tablosundan (malzeme adı → renk; araclar/avci_kostum_uret.py
// her avci_<kod>.py KOSTUM sözlüğünden üretir); kostüm 1 GLB'nin kendi renkleridir.
const AVCI_GLB = { kinkin: true, veryi: true, kornet: true, mark: true, kent: true, ponko: true, gul: true, rani: true, beti: true, fanatik: true, silsen: true, sercin: true, bot: true };
// Kostüme göre ayrı GLB (yoksa 'avci-<kod>'). Anahtar kostüm numarası (1 tabanlı). Eski Blender modeli avci-kinkin-blender artık bağlı değil
// (kostüm düğümü/renk tablosu yolu, extras.kostum, kostümlü bir GLB gelirse yine çalışır).
// MSH3 (4 Aralık 2026, kullanıcı kararı "C"): her kostüm ayrı Meshy modelidir (avci-<kod>-<n>; meshy_cevir.py). Burada yazılı
// olmayan kostüm 2/3, AVCI_GLB_YALNIZ_K1'deki avcılarda kendi modeli gelene kadar kod iskeletinde kalır.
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
// MSH2 (4 Aralık 2026): bu avcılarda yalnız kostüm 1 Meshy modelidir (avci-<kod>; meshy_cevir.py). Öteki kostümler (bot'ta Dünya Turu ülke
// botları) kendi Meshy modelleri gelene kadar kodla kurulan iskelette kalır: anahtar null döner, iskelet() kod yoluna düşer.
const AVCI_GLB_YALNIZ_K1 = { veryi: true, kornet: true, mark: true, kent: true, ponko: true, gul: true, rani: true, beti: true, fanatik: true, silsen: true, sercin: true, bot: true };
// GLB anahtarı ('avci-' öneksiz ad): _avciGlb / _avciGlbBekleyen bu anahtarla tutulur; asıl dosyanın anahtarı karakter anahtarıdır.
function avciGlbAnahtar(charKey, costumeIdx) {
  const d = AVCI_GLB_DOSYA[charKey] && AVCI_GLB_DOSYA[charKey][costumeIdx + 1];
  if (d) return d.replace(/^avci-/, "");
  if (AVCI_GLB_YALNIZ_K1[charKey] && costumeIdx > 0) return null;
  return charKey;
}
function avciGlbAnahtarlar(charKey) {
  return [...new Set([charKey, ...Object.keys(AVCI_GLB_DOSYA[charKey] || {}).map((k) => avciGlbAnahtar(charKey, k - 1))])].filter(Boolean);
}
// GLB avcı boyu / kod iskeleti boyu düzeltmesi (ekranda öncekiyle aynı boy): kod iskeleti ~108, GLB Kinkin ~99 birim; ölçülen görünür boy oranı 0,84-0,94; tam 108/99 yapılsa baş çizim kutusunun üst payına (uc-avci kırpılma sınaması) değer, bu yüzden 1,05.
const AVCI_GLB_BOY = 1.05;
// ==== AVCI-KOSTUM-BASLA (üretilen: araclar/avci_kostum_uret.py; elle düzenleme) ====
const AVCI_KOSTUM = {
  beti: {"1":{"ten":"#f3c9a0","sac":"#5a3320","ust":"#d9335a","ust_acik":"#f59a62","pant":"#7a2bc0","bot":"#6d28c9","bot_metal":"#f1eef3","kemer":"#fb923c","toka":"#e8b030","kas":"#3a2010","altin":"#e8b030","bere":"#7a2bd0","bere_beyaz":"#f6f0fa","goz_iris":"#3a2316"},"2":{"ten":"#f3c9a0","sac":"#5a3320","ust":"#7a4224","ust_acik":"#e59a3a","pant":"#7a2bc0","bot":"#6d28c9","bot_metal":"#f1eef3","kemer":"#fb923c","toka":"#e8b030","kas":"#3a2010","altin":"#e8b030","bere":"#f08a12","bere_beyaz":"#f6f0fa","goz_iris":"#3a2316"},"3":{"ten":"#f3c9a0","sac":"#5a3320","ust":"#22b8dc","ust_acik":"#8fe0f2","pant":"#7a2bc0","bot":"#6d28c9","bot_metal":"#f1eef3","kemer":"#fb923c","toka":"#e8b030","kas":"#3a2010","altin":"#e8b030","bere":"#f472b6","bere_beyaz":"#f6f0fa","goz_iris":"#3a2316"}},
  fanatik: {"1":{"ten":"#f4cba3","sac":"#33282b","ust":"#f3f0f2","ust_acik":"#dcd8de","pant":"#f1eef0","bot":"#1f1f26","bot_metal":"#f0eef2","kemer":"#131216","toka":"#c4ccd8","kas":"#1c1417","bant":"#e0262e","agiz":"#9a4a38","goz_iris":"#1a110f"},"2":{"ten":"#f4cba3","sac":"#33282b","ust":"#d92b2b","ust_acik":"#b32020","pant":"#f1eef0","bot":"#1f1f26","bot_metal":"#f0eef2","kemer":"#131216","toka":"#c4ccd8","kas":"#1c1417","bant":"#e0262e"},"3":{"ten":"#f4cba3","sac":"#e8b23a","ust":"#27304d","ust_acik":"#3a4468","pant":"#f1eef0","bot":"#1f1f26","bot_metal":"#f0eef2","kemer":"#131216","toka":"#c4ccd8","kas":"#a8741c","bant":"#e0262e","altin":"#f0b830"}},
  gul: {"1":{"ten":"#f3c9a0","sac":"#7d4527","ust":"#d6247f","ust_acik":"#e65aa3","pant":"#7a1f4e","bot":"#5b3a2e","bot_metal":"#7d5646","kemer":"#5b3a21","toka":"#e8b030","kas":"#4a2716","altin":"#e8b030","sapka_siyah":"#2b2a33","taban":"#34211d","goz_iris":"#4a2a16"},"2":{"ten":"#f3c9a0","sac":"#7d4527","ust":"#a23be0","ust_acik":"#bb6aee","pant":"#7a1f4e","bot":"#5b3a2e","bot_metal":"#7d5646","kemer":"#5b3a21","toka":"#e8b030","kas":"#4a2716","altin":"#e8b030","sapka_siyah":"#2b2a33","taban":"#34211d","goz_iris":"#4a2a16"},"3":{"ten":"#f3c9a0","sac":"#e8a818","ust":"#f0abfc","ust_acik":"#f7c9fd","pant":"#7a1f4e","bot":"#5b3a2e","bot_metal":"#7d5646","kemer":"#5b3a21","toka":"#e8b030","kas":"#7a4a14","altin":"#e8b030","sapka_siyah":"#2b2a33","taban":"#34211d","goz_iris":"#4a2a16"}},
  kent: {"1":{"ten":"#08080c","sac":"#1f1f1f","ust":"#2f2735","ust_acik":"#4a4057","pant":"#2a2530","bot":"#2d2832","bot_metal":"#4a475c","kemer":"#26222c","toka":"#b8bfc9","kas":"#1f1f1f","goz_beyaz":"#8a0f0f","goz_iris":"#ff2b2b","goz_bebek":"#ffd5d5","agiz":"#ffffff","taban":"#18161d","gumus":"#cbd5e1","mucevher":"#9333ea"},"2":{"ten":"#08080c","sac":"#1f1f1f","ust":"#8b1c20","ust_acik":"#b02d30","pant":"#2a2530","bot":"#2d2832"},"3":{"ten":"#08080c","sac":"#0f172a","ust":"#6b2fa8","ust_acik":"#8a55c8","pant":"#3a2860","bot":"#2d2832","kemer":"#2a1c4a"}},
  kinkin: {"1":{"ten":"#f3c9a0","sac":"#7d4527","ust":"#2447c9","ust_acik":"#6fa8ea","pant":"#33437a","bot":"#4c4652","bot_metal":"#8d96a6","kemer":"#5b3a21","toka":"#c4ccd8","kas":"#4a2716"},"2":{"ten":"#f3c9a0","sac":"#f0a30e","ust":"#c72859","ust_acik":"#f0a818","pant":"#b52250","bot":"#513428","bot_metal":"#e59c0a","kemer":"#6a3a22","toka":"#f0b020","kas":"#7a3e12","altin":"#e8a010"},"3":{"ten":"#f3c9a0","sac":"#f8deb5","ust":"#a9650c","ust_acik":"#e5a52a","pant":"#84500e","bot":"#b26b0a","bot_metal":"#e29d22","kemer":"#c47b08","toka":"#f0c040","kas":"#6c3908","altin":"#e5a52a"}},
  kornet: {"1":{"ten":"#f6f6f8","sac":"#ffffff","ust":"#8d2fd4","ust_acik":"#a352e2","pant":"#8228c4","bot":"#6c1fa6","bot_metal":"#6c1fa6","kemer":"#6c1fa6","toka":"#6c1fa6","kas":"#0b0b12","goz_beyaz":"#ffffff","goz_iris":"#0b0b12","goz_bebek":"#0b0b12","agiz":"#0b0b12","taban":"#4f1580","sapka":"#6d28d9","altin":"#e8b030"},"2":{"ten":"#f6f6f8","sac":"#fff7d6","ust":"#13d9a6","ust_acik":"#4be8bd","pant":"#8228c4","bot":"#6c1fa6"},"3":{"ten":"#f6f6f8","sac":"#a78bfa","ust":"#1a9ee6","ust_acik":"#4cb6f0","pant":"#8228c4","bot":"#6c1fa6","sapka":"#6d28d9","altin":"#e8b030"}},
  mark: {"1":{"ten":"#f3c9a0","sac":"#8d5632","ust":"#4b8a3a","ust_acik":"#63a24c","sac_acik":"#a8693c","goz_iris":"#2a1a10","goz_iris2":"#6a4224","ten_koyu":"#dca27a","pant":"#6c6a72","bot":"#6a4228","bot_metal":"#9aa3af","kemer":"#7a4a2a","toka":"#b8bfc9","kas":"#4a2716","ic":"#c9d9b0","serit":"#3f7632","taban":"#3a2616","bag":"#e0b050","canta":"#7c4a1e"},"2":{"ten":"#f3c9a0","sac":"#1f2937","ust":"#2c4fe0","ust_acik":"#4a6af0","pant":"#6c6a72","bot":"#6a4228","kas":"#161616","serit":"#2540b8","ic":"#c9d0ee"},"3":{"ten":"#f3c9a0","sac":"#7c2d12","ust":"#d79a10","ust_acik":"#f0b82a","pant":"#6c6a72","bot":"#6a4228","kas":"#4a1c08","altin":"#f0b82a","serit":"#b07c08","ic":"#f0e2b0","toka":"#f0c040"}},
  ponko: {"1":{"ten":"#f3c9a0","sac":"#4a2412","ust":"#d62f3a","ust_acik":"#e65660","pant":"#4a4048","bot":"#7b4423","bot_metal":"#a8693c","kemer":"#5c3a14","toka":"#e8b030","kas":"#3a1d0a","altin":"#e8b030","sapka":"#6e3b25","sapka_tepe":"#7d4129","sapka_bant":"#e8b030","kilif":"#8a5530","taban":"#3a2210"},"2":{"ten":"#f3c9a0","sac":"#4a2412","ust":"#ee8a1c","ust_acik":"#f7a53a","pant":"#4a4048","bot":"#7b4423","bot_metal":"#a8693c","kemer":"#5c3a14","toka":"#e8b030","kas":"#3a1d0a","altin":"#e8b030","sapka":"#6e3b25","sapka_tepe":"#7d4129","sapka_bant":"#e8b030","kilif":"#8a5530","taban":"#3a2210"},"3":{"ten":"#f3c9a0","sac":"#4a2208","ust":"#f0b818","ust_acik":"#f8d34a","pant":"#4a4048","bot":"#7b4423","bot_metal":"#a8693c","kemer":"#5c3a14","toka":"#e8b030","kas":"#3a1d0a","altin":"#e8b030","sapka":"#e59c0a","sapka_tepe":"#f0b020","sapka_bant":"#7c2d12","kilif":"#8a5530","taban":"#3a2210"}},
  rani: {"1":{"ten":"#f3c9a0","sac":"#2a2830","ust":"#18b8a8","ust_acik":"#86dcd4","pant":"#1d6a78","bot":"#1f7f90","bot_metal":"#f1eef3","kemer":"#4a2c1a","toka":"#e8b030","kas":"#1a1a1a","altin":"#e8b030","goz_iris":"#3a2316"},"2":{"ten":"#f3c9a0","sac":"#2a2830","ust":"#8fcf1a","ust_acik":"#c8ee72","pant":"#1d6a78","bot":"#1f7f90","bot_metal":"#f1eef3","kemer":"#4a2c1a","toka":"#e8b030","kas":"#1a1a1a","altin":"#e8b030","goz_iris":"#3a2316"},"3":{"ten":"#f3c9a0","sac":"#7c3aed","ust":"#f2c40f","ust_acik":"#f9e27a","pant":"#1d6a78","bot":"#f2c01a","bot_metal":"#f1eef3","kemer":"#4a2c1a","toka":"#e8b030","kas":"#1a1a1a","altin":"#e8b030","goz_iris":"#3a2316"}},
  sercin: {"1":{"ten":"#f4cba3","pant":"#6b3a22","bot":"#6b3d26","bot_metal":"#d9bd9c","kemer":"#5a3a22","toka":"#e8a82a","kas":"#2a1a18","agiz":"#a34a3a","goz_iris":"#2a1810","altin":"#f4a817","maske":"#f7c394","sac":"#2d2628","ust":"#d9961a","ust_acik":"#eab030"},"2":{"ten":"#f4cba3","pant":"#6b3a22","bot":"#6b3d26","bot_metal":"#d9bd9c","kemer":"#5a3a22","toka":"#e8a82a","kas":"#4a2716","agiz":"#a34a3a","goz_iris":"#2a1810","altin":"#f4a817","maske":"#f7c394","sac":"#7a3a24","ust":"#f07d2a","ust_acik":"#f6a04e"},"3":{"ten":"#f4cba3","pant":"#6b3a22","bot":"#6b3d26","bot_metal":"#d9bd9c","kemer":"#5a3a22","toka":"#f6d060","kas":"#4a2716","agiz":"#a34a3a","goz_iris":"#2a1810","altin":"#f4a817","maske":"#f7c394","sac":"#7a3a24","ust":"#eab030","ust_acik":"#f6d060"}},
  silsen: {"1":{"ten":"#f4cba3","pant":"#4a2c25","bot":"#6a3a27","bot_metal":"#d6b896","kemer":"#5e3a22","toka":"#e8b030","kas":"#4a2716","agiz":"#a34a3a","goz_iris":"#3a2014","altin":"#f2c230","sac":"#7a3a28","ust":"#34a046","ust_acik":"#58bd66"},"2":{"ten":"#f4cba3","pant":"#4a2c25","bot":"#6a3a27","bot_metal":"#d6b896","kemer":"#5e3a22","toka":"#e8b030","kas":"#241618","agiz":"#a34a3a","goz_iris":"#3a2014","altin":"#f2c230","sac":"#2a2426","ust":"#d9283e","ust_acik":"#ee5266"},"3":{"ten":"#f4cba3","pant":"#4a2c25","bot":"#6a3a27","bot_metal":"#d6b896","kemer":"#5e3a22","toka":"#f4d56a","kas":"#4a2716","agiz":"#a34a3a","goz_iris":"#3a2014","altin":"#f2c230","sac":"#7a3a28","ust":"#e6a923","ust_acik":"#f3c95c"}},
  veryi: {"1":{"ten":"#f3c9a0","sac":"#8a4526","ust":"#6a3820","ust_acik":"#845030","pant":"#5f7e2c","bot":"#5a3a22","bot_metal":"#9aa3af","kemer":"#5a3a20","toka":"#b8bfc9","kas":"#4a2716","ic":"#dcb274","serit":"#6e6a66","taban":"#3a2616","bag":"#d38a46","goz_iris":"#3a2112","goz_iris2":"#7a4a24","ten_koyu":"#d9a47a","sac_acik":"#a35a30"},"2":{"ten":"#f3c9a0","sac":"#1f1f1f","ust":"#1f5e1a","ust_acik":"#2f7a28","pant":"#244d1e","bot":"#3a2a20","kas":"#161616","kemer":"#6a4a22","toka":"#d4a017","altin":"#d4a017","ic":"#c9b27a","serit":"#3d5a37"},"3":{"ten":"#f3c9a0","sac":"#fbbf24","ust":"#92400e","ust_acik":"#b5651d","pant":"#3f6d24","bot":"#8a5a2a","kemer":"#6a3a14","toka":"#fbbf24","altin":"#fbbf24","kas":"#7a4a10","ic":"#dcb274"}},
};
// ==== AVCI-KOSTUM-BITIS ====
const AVCI_EKLEM = ["kok", "kalca", "govde", "bas", "omuzSag", "kolSag", "dirsekSag", "elSag", "omuzSol", "kolSol", "dirsekSol", "elSol",
  "bacakSag", "dizSag", "bilekSag", "bacakSol", "dizSol", "bilekSol"];
// Baş eğimi: GLB'de dinlenme eğimi (-0,30, eklem_don('bas')) modele pişmiştir; kliplerin başa verdiği açı (-0,25) onun ÜSTÜNE biner (net
// yaklaşık -0,55). Ölçüldü: klip açısı çıkarılıp yalnız pişmiş eğim kalırsa (-0,30) yüz yere bakar, 47° yukarıdan bakan oyun kamerasında
// yüz görünmez; klip olduğu gibi uygulanınca kod iskeletiyle aynı bakış (yüz kameraya dönük) elde edilir. Bu yüzden klipUygula'da ayar yok.
const _avciGlb = new Map();         // charKey -> şablon (kok düğümü) | null (dosya yok / sözleşme eksik: kod iskeleti)
const _avciGlbBekleyen = new Map(); // charKey -> Promise
let _avciKontur = null;
function avciKonturMalzeme() {
  if (!_avciKontur) _avciKontur = new THREE.MeshBasicMaterial({ color: new THREE.Color("#1b1030") }); // ters kabuk: yüzler içe bakar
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
  }).catch(() => {
    _avciGlb.set(anahtar, null); // yedek: kodla kurulu iskelet kalır
  });
  _avciGlbBekleyen.set(anahtar, p);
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
    rigler.delete(k);
  }
  for (const [ak, v] of [..._onbellek]) if (v.charKey === charKey && etkilenir(v.costumeIdx)) eskiyeTasi(ak, v);
  for (const g of [..._isinmaBasladi]) { const a = g.split("|"); if (a[0] === charKey && etkilenir(+a[1])) _isinmaBasladi.delete(g); }
  _adimOnb.clear();
}
// GLB şablonundan (karakter, kostüm, silah) rig'i: eklem düğümleri adla rig alanlarına eşlenir; malzemeler oyunun toon malzemesine çevrilir.
function avciDokuMalzeme(hid) { // Meshy dokusu: oyunun toon malzemesine (aynı kademe haritası) dokulu geçer; harita başına tek malzeme
  let m = _avciHaritaMal.get(hid);
  if (!m) { m = new THREE.MeshToonMaterial({ color: 0xffffff, map: _avciHaritalar.get(hid), gradientMap: rampaAl() }); _avciHaritaMal.set(hid, m); }
  return m;
}
function avciGlbIskelet(charKey, costumeIdx, gunKey) {
  const kok = _avciGlb.get(avciGlbAnahtar(charKey, costumeIdx)).clone(true);
  const kn = costumeIdx + 1;
  const tablo = (kn > 1 && AVCI_KOSTUM[charKey] && AVCI_KOSTUM[charKey][kn]) || {};
  kok.traverse((n) => {
    if (n.userData.kostum !== undefined) n.visible = n.userData.kostum === kn; // kostüm eklentileri yalnız kendi kostümünde
    else if (n.userData.gizli) n.visible = false;
    if (!n.isMesh) return;
    const ad = n.userData.malAd;
    n.material = ad === "kontur" ? avciKonturMalzeme()
      : n.userData.malHarita ? avciDokuMalzeme(n.userData.malHarita) : toonMalzeme(tablo[ad] || n.userData.malRenk);
  });
  const j = (ad) => kok.getObjectByName(ad);
  for (const ad of AVCI_EKLEM) { const e = j(ad).rotation; e.set(e.x + 0, e.y + 0, e.z + 0); } // yükleyici kuaterniyondan -0 üretebilir: +0'a çevrilir
  const r = renkler(charKey, costumeIdx);
  const K = KARAKTER_3D[charKey] || KARAKTER_3D.kinkin;
  const silah = silahUcuBul((gunKey && silahDukkanKur(gunKey)) || karSilahGlb(charKey, K.silah ? K.silah(r, costumeIdx) : silahKur(charKey)));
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
  return rig;
}

// (karakter, kostüm) iskeleti: kok → kalca → govde → bas, govde → omuz → kol → el, kalca → bacak.
// Ortak gövde/baş/kol/bacak burada kurulur; karaktere özel saç, başlık, kıyafet ve silah KARAKTER_3D'den gelir.
function iskelet(charKey, costumeIdx, gunKey) {
  if (AVCI_GLB[charKey]) { // AVC1: GLB geldiyse rig GLB'den; gelmediyse (dosya yok, yükleniyor, sözleşme eksik) kod iskeleti yedek
    avciGlbYukle(charKey, costumeIdx);
    const gk = avciGlbAnahtar(charKey, costumeIdx);
    if (gk && _avciGlb.get(gk)) {
      try { return avciGlbIskelet(charKey, costumeIdx, gunKey); } catch (_) { _avciGlb.set(gk, null); }
    }
  }
  if (charKey === "bot") return botIskelet(costumeIdx);
  if (charKey === "kinkin") return kinkinIskelet(costumeIdx, gunKey);
  if (YUMUSAK_AVCI[charKey]) return YUMUSAK_AVCI[charKey](costumeIdx, gunKey);
  const r = renkler(charKey, costumeIdx);
  const K = KARAKTER_3D[charKey] || KARAKTER_3D.kinkin;
  const kolRenk = K.kolRenk ? K.kolRenk(r) : koyu(r.body, 0.2);   // kollar biraz koyu
  const elRenk = K.elRenk ? K.elRenk(r) : r.skin;
  const govdeRenk = K.govdeRenk ? K.govdeRenk(r) : r.body;
  const bacakRenk = K.bacakRenk ? K.bacakRenk(r) : r.body;
  const kalcaY = K.kalcaY || 32;
  const kok = grup();
  const kalca = grup(0, kalcaY, 0); kok.add(kalca);
  const govde = grup(); kalca.add(govde);
  if (K.govdeTemel !== false) govde.add(konturla(kutu(26, 28, 16, govdeRenk, 0, 14, 0)));
  if (K.govde) K.govde(govde, r, costumeIdx);

  const bas = grup(0, 28, 0); govde.add(bas);
  const basRenk = K.basRenk ? K.basRenk(r) : r.skin;
  bas.add(konturla(kutu(40, 40, 38, basRenk, 0, 20, 0)));
  if (K.kulak !== false) for (const yon of [-1, 1]) bas.add(kutu(6, 11, 9, basRenk, yon * 21, 20, 0)); // kulaklar
  const gozler = [];
  if (K.yuz !== false) yuzCiz(bas, r, gozler, K.gozRenk ? K.gozRenk(r) : "#111827");
  if (K.yuzEk) K.yuzEk(bas, r, gozler, costumeIdx);
  if (K.sac) K.sac(bas, r, costumeIdx);
  if (K.basAksesuar) K.basAksesuar(bas, r, costumeIdx);

  const omuzSag = grup(15, 24, 0); govde.add(omuzSag);
  const kolSag = grup(); omuzSag.add(kolSag);
  kolSag.add(konturla(kutu(8, 21, 8, kolRenk, 0, -10, 0), 1.05));
  const elSag = grup(0, -20, 0); kolSag.add(elSag);
  elSag.add(kutu(9, 9, 9, elRenk, 0, -2, 0)); // sağ yumruk (silah burada)
  const silah = silahUcuBul((gunKey && silahDukkanKur(gunKey)) || karSilahGlb(charKey, K.silah ? K.silah(r, costumeIdx) : silahKur(charKey)));
  elSag.add(silah.grup);

  const omuzSol = grup(-15, 24, 0); govde.add(omuzSol);
  const kolSol = grup(); omuzSol.add(kolSol);
  kolSol.add(konturla(kutu(8, 21, 8, kolRenk, 0, -10, 0), 1.05));
  const elSol = grup(0, -20, 0); kolSol.add(elSol);
  elSol.add(kutu(9, 9, 9, elRenk, 0, -2, 0)); // öbür yumruk

  const bacakSag = grup(7, 0, 0); kalca.add(bacakSag); bacakCiz(bacakSag, bacakRenk, K, r);
  const bacakSol = grup(-7, 0, 0); kalca.add(bacakSol); bacakCiz(bacakSol, bacakRenk, K, r);

  return {
    kok, kalca, govde, bas, gozler, namlu: silah.namlu,
    omuzSag, kolSag, elSag, omuzSol, kolSol, elSol, bacakSag, bacakSol,
    silahGrup: silah.grup,
    silahOk: silah.ok || null,
    silahAci: silah.dinlen !== undefined ? { dinlen: silah.dinlen, nisan: silah.nisan || 0 } : null,
    silahDunya: silah.silahDunya || null, // dünya ekseninde istenen silah açısı (kol dönüşünü telafi eder)
  };
}



function rigAl(charKey, costumeIdx, gunKey) {
  const k = `${charKey}|${costumeIdx}|${gunKey || ""}`;
  let rig = rigler.get(k);
  if (!rig) {
    rig = iskelet(charKey, costumeIdx, gunKey); bacakOlc(rig); klipBagla(charKey, rig); rigler.set(k, rig);
    if (charKey === "bot" && costumeIdx > 0) ulkeRigSiniri(k);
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
    rigler.delete(eski);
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
// KAR3: Dünya Turu'nda ülkeye girişte (harita kurulurken) ülkenin 3D bot giysisini kur ve ısınmasını başlat.
function ulkeBotHazirla(kod) {
  if (!hazir || kapali) return false;
  const no = ulkeBotNo(kod);
  if (!no) return false;
  try {
    rigAl("bot", no, "");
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
  const rig = rigAl(charKey, costumeIdx, gunKey || "");
  const z0 = kamera.zoom;
  kamera.zoom = 1; kamera.updateProjectionMatrix(); kamera.updateMatrixWorld();
  const gorunum = (kk.alt - kk.ust) * (size / 100) * 1.06 * 0.92;
  const v = new THREE.Vector3();
  const kr = rig.klip ? klipRef(rig, charKey, costumeIdx, gunKey || "", dir, nisan) : null;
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
  b = { ex, ey, uz, cevrim: 2 * uz, sh };
  _adimOnb.set(anahtar, b);
  return b;
}
// Bacak boyu (piksel) kısaysa adım yetişsin diye genlik büyür; ADIM_HEDEF_PX'e ulaşamayan bacak üst sınırda kalır.
function genlikSec(LS) {
  const sin = Math.min(0.97, ADIM_HEDEF_PX / Math.max(1e-3, LS));
  return Math.max(ADIM_GENLIK_AZ, Math.min(ADIM_GENLIK_COK, Math.asin(sin)));
}
// Bu karedeki yer değiştirme (dx, dy; dünya pikseli) kaç devir adım eder? ileri: işaretli (adım vektörüne izdüşüm),
// mutlak: hareketin büyüklüğü (yan yürüyüşte taban hız için). bakisAci: modelin bakış açısı (atan2(x, y)); yoksa gidiş yönü.
// Bir devir = iki adım = adım vektörünün iki katı yol; en küçük kareler: devir = (d · E) / (2 |E|²).
function adimDevir(charKey, costumeIdx, gunKey, size, dx, dy, bakisAci, nisan) {
  const D = Math.hypot(dx, dy);
  if (!(D > 0)) return { ileri: 0, mutlak: 0 };
  const dir = dirAl(Number.isFinite(bakisAci) ? bakisAci : Math.atan2(dx, dy)); // çizimdeki gibi 22,5° adımlı yön
  const b = adimBilgi(charKey, costumeIdx, gunKey, size, dir, !!nisan);
  return { ileri: (dx * b.ex + dy * b.ey) / (2 * b.uz * b.uz), mutlak: D / b.cevrim };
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
    rigler.delete(k);
  }
  for (const [ak, v] of [..._onbellek]) if (v.charKey === charKey) onbellekSil(ak, v, true);
  _adimOnb.clear();
}
function klipSec(rig, o, simdi) {
  const { poz, rec } = pozAl(o);
  const klip = rig.klip[poz];
  if (!klip) return null;
  const kare = kareAl(poz, o, rec, simdi);
  return { klip, kare: Math.min(klip.n - 1, kare), poz };
}
// Klibi eklemlere uygular; üstüne nişan (sağ kol ileri, dirsek düze yakın, geri tepme) ve gövde dönüşü sönümü biner.
function klipUygula(rig, kl, nisanAgirlik, rec, salinim) {
  const w = Math.max(0, Math.min(1, nisanAgirlik));
  const i = kl.kare, e = kl.klip.eklem;
  for (const ad in e) { const j = rig[ad], v = e[ad][i]; if (j && v) j.rotation.set(v[0], v[1], v[2], "XYZ"); }
  const ko = kl.klip.kok ? kl.klip.kok[i] : null, c0 = rig.klipKalca0;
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
    os.set(L(os.x, -Math.PI / 2 - 0.35 * rec + salinim * 0.03), os.y * (1 - w), os.z * (1 - w), "XYZ");
    ds.set(L(ds.x, -0.06 - 0.12 * rec), ds.y * (1 - w), ds.z * (1 - w), "XYZ");
    es.set(L(es.x, -0.15 * rec), es.y * (1 - w), es.z * (1 - w), "XYZ");
  }
  // GLB rig'inde bacak uzunlukları kliplerin yazıldığı kod iskeletininkinden farklı olabilir: yerde duran duruşlarda (boşta, yürüyüş, ateş)
  // alçak ayak tabanı yere (y=0) oturtulur; koşu ve özel karelerde (havada kalma, zıplama) klibin kendi yüksekliği korunur.
  if (kl.poz !== "run" && kl.poz.indexOf("ozel:") !== 0) { // yedek kod iskeleti de aynı: klipler GLB ölçüsünden piştiği için bacak farkı burada giderilir
    rig.kok.updateMatrixWorld(true);
    const y = Math.min(_zeminKutu.setFromObject(rig.bilekSag, true).min.y, _zeminKutu.setFromObject(rig.bilekSol, true).min.y); // ayak ağlarının gerçek alt noktası (topuk/burun dahil)
    if (Number.isFinite(y) && Math.abs(y) < 8) rig.kalca.position.y -= y;
  }
}
const _zeminKutu = new THREE.Box3();
// Klipli iskelette sabit ölçek ve zemin için dinlenme duruşunun (boşta kare 0) ölçüleri: yön ve nişan başına bir kez.
// yuk: ekran boyu (NDC, zoom 1), yer: en alçak ayak noktası ile kök noktasının ekran farkı. Uçan karelerde (koşu, sevinç)
// zemin bu farkla kökten türetilir; sprite en alçak noktaya yapışsaydı zıplama görünmezdi.
function klipRef(rig, charKey, costumeIdx, gunKey, dir, nisan) {
  const a = dir * 2 + (nisan ? 1 : 0);
  rig.klipRefOnb = rig.klipRefOnb || [];
  let v = rig.klipRefOnb[a];
  if (v) return v;
  const t0 = performance.now();
  const z0 = kamera.zoom;
  canlandir(rig, bakeDurum(dir), bakeSecenek(charKey, costumeIdx, gunKey || "", "idle", 0, nisan), 0, bakeSimdi("idle", 0));
  rig.kok.updateMatrixWorld(true);
  kamera.zoom = 1; kamera.updateProjectionMatrix(); kamera.updateMatrixWorld();
  const sn = ekranSinir(rig.kok, rig.silahGrup);
  const kok = new THREE.Vector3(); rig.kok.getWorldPosition(kok); kok.project(kamera);
  kamera.zoom = z0; kamera.updateProjectionMatrix(); kamera.updateMatrixWorld();
  v = { yuk: Math.max(1e-3, sn.maxY - sn.minY), yer: sn.yerY - kok.y };
  rig.klipRefOnb[a] = v;
  _tekSeferMs += performance.now() - t0; // UC3K: bir kerelik ölçüm pişirme süresi tahminine girmez
  return v;
}
// Ayağın taban noktası (dünya): klipli iskelette bilek altındaki düğüm (diz bükülünce de ayağı izler), öbürlerinde düz bacağın ucu.
function tabanDunya(rig, bacak, v) {
  const n = rig.klip ? (bacak === rig.bacakSag ? rig.tabanNokSag : bacak === rig.bacakSol ? rig.tabanNokSol : null) : null;
  if (n) return n.getWorldPosition(v);
  v.set(0, -(rig.bacakBoyu || 26), 0); return bacak.localToWorld(v);
}

// Animasyon: yürü/koş bacak salınımı, boş kol, nişan ve geri tepme; eklem açıları ~10/sn ile yumuşatılır.
function canlandir(rig, d, o, dt, simdi) {
  const fazA = (o.walkPhase || 0) * 12; // radyan; bir devir = bir tam adım çifti (ADM1: faz yoldan akar)
  const faz = Math.sin(fazA);
  const kos = !!o.kosuyor;
  const yuru = !!o.yuruyor || (o.walkPhase || 0) > 0;
  const rec = Math.max(0, Math.min(1, o.shootRecoil || 0));
  const bacakGenlik = kos ? Math.max(0.87, rig.adimGenlik || 0.52) : (rig.adimGenlik || ADIM_GENLIK_AZ);
  const kolOran = Math.min(1.5, bacakGenlik / 0.52);
  const onizleme = !!o.onizleme; // önizlemeler her zaman nişanda, yavaş bir salınımla
  const yakin = (o.charKey === "veryi" || o.charKey === "kent") && !o.gunKey; // çekiç/hançer: ateşte yay çizerek iner; SLH4: envanter silahı takılıysa nişan alır
  const tekme = o.ozel === "tekme"; // Fanatik'in Tornado Tekme gücü
  const sevinc = o.ozel === "sevinc"; // bölüm sonu kutlaması
  d.nisan += ((onizleme || o.nisan || (o.aimRaise || 0) > 0.4 || rec > 0.05 ? 1 : 0) - d.nisan) * (dt > 0 ? 1 - Math.exp(-10 * dt) : 1);
  const salinim = Math.sin(simdi / 1200);
  const hedef = {
    govdeX: (kos ? 0.17 : 0) - 0.08 * rec,
    bacakSagX: yuru ? bacakGenlik * bacakDalga(fazA) : 0,
    bacakSolX: yuru ? -bacakGenlik * bacakDalga(fazA) : 0,
    omuzSolX: (kos ? -0.7 * faz : yuru ? -0.44 * kolOran * faz : 0) + Math.sin(simdi / 900) * 0.04,
    // Nişanda ileri ve yere paralel; hedefsiz yürürken yarı kalkık (silah önde-aşağıda, gövde arkasında kalmaz).
    omuzSagX: d.nisan > 0.5 ? -Math.PI / 2 - 0.35 * rec + salinim * 0.03
      : (yuru ? -0.85 - 0.12 * faz : -0.45 + salinim * 0.05),
    elSagX: d.nisan > 0.5 ? -0.15 * rec : 0,
  };
  if (yakin && rec > 0.02) {
    // Yakın vuruş: kol yukarıdan aşağı yay çizer (geri tepme yerine). rec 1 → yukarı, 0 → dinlenme.
    hedef.omuzSagX = -0.45 - 2.4 * rec;
    hedef.elSagX = 0.5 * rec;
  }
  if (sevinc) { // iki kol havada, küçük zıplama
    hedef.omuzSagX = -2.85;
    hedef.omuzSolX = -2.85;
    hedef.elSagX = 0;
  }
  const k = dt > 0 ? 1 - Math.exp(-10 * dt) : 1;
  for (const ad of ["govdeX", "bacakSagX", "bacakSolX", "omuzSolX", "omuzSagX", "elSagX"]) d[ad] += (hedef[ad] - d[ad]) * k;
  const nefes = Math.sin(simdi / 1000 * (2 * Math.PI / 1.6)) * 0.02;
  let zipla = yuru ? Math.abs(faz) * (kos ? 2.2 : 1.6) : 0;
  if (sevinc) zipla = Math.abs(Math.sin(simdi / 140)) * 5;
  // Zengin klip (yalnız rig.klip olan avcı): bu duruş ve kare için klip örneklenir; yoksa eski kod yolu aynen işler.
  const kl = rig.klip ? klipSec(rig, o, simdi) : null;
  rig.kok.position.y = kl ? 0 : zipla;
  rig.kok.rotation.y = d.aci + (tekme ? simdi * 0.02 : 0); // tornado: kendi çevresinde hızla döner
  if (kl) {
    klipUygula(rig, kl, d.nisan, rec, salinim);
    rig.bacakSag.rotation.z += tekme ? 1.15 : 0;
  } else {
  rig.govde.rotation.x = d.govdeX;
  rig.govde.scale.y = 1 + nefes;
  rig.bacakSag.rotation.x = d.bacakSagX;
  rig.bacakSol.rotation.x = d.bacakSolX;
  rig.bacakSag.rotation.z = tekme ? 1.15 : 0; // tekme: bir bacak yana açık
  rig.bacakSol.rotation.z = 0;
  // ADM1: öne sallanan (havadaki) bacak biraz kalkar; destek bacağı yerde kalır, ayak yere sürtünüp kaymaz
  const kaldir = yuru && !tekme ? (rig.bacakBoyu || 26) * 0.16 : 0;
  rig.bacakSag.position.y = (rig.bacakY0 || 0) + kaldir * Math.max(0, -Math.cos(fazA));
  rig.bacakSol.position.y = (rig.bacakY0 || 0) + kaldir * Math.max(0, Math.cos(fazA));
  rig.omuzSag.rotation.x = d.omuzSagX;
  rig.omuzSol.rotation.x = d.omuzSolX;
  rig.elSag.rotation.x = d.elSagX;
  }
  // Çekici olan karakterde silah dinlenirken omuzda, nişanda önde: tutuş açısı yumuşak geçer.
  // Dünya açısı istenen silahlarda (Güllu'nun yayı, Kornet'in asası) kol dönüşü telafi edilir.
  if (rig.silahGrup && rig.silahDunya) {
    const istenen = rig.silahDunya.dinlen + (rig.silahDunya.nisan - rig.silahDunya.dinlen) * d.nisan;
    rig.silahGrup.rotation.x = istenen - (rig.omuzSag.rotation.x + (rig.dirsekSag ? rig.dirsekSag.rotation.x : 0) + rig.elSag.rotation.x);
  } else if (rig.silahGrup && rig.silahAci) {
    rig.silahGrup.rotation.x = rig.silahAci.dinlen + (rig.silahAci.nisan - rig.silahAci.dinlen) * d.nisan;
  }
  // Ok yalnız ateş ederken görünür (Güllu'nun yayı)
  if (rig.silahOk) rig.silahOk.visible = rec > 0.05;
  // Ara sıra göz kırpma (göz kutuları dikeyde kısalır)
  const dongu = (simdi / 1000 + (o.kimlik || "").length * 0.37) % 3.4;
  const kirp = dongu < 0.1 ? 0.12 : 1;
  for (const goz of rig.gozler) goz.scale.y = kirp;
}

// Modelin kameradaki (NDC) sınırı: her ağın kutu köşeleri yansıtılır. Birleştirilmiş ağlar (yapi) parça parça
// kendi köşelerini userData.sinir'de taşır; tek büyük kutudan sıkıdır, model karede boşa küçülmez.
const _sinirKose = new THREE.Vector3();
function ekranSinir(kok, haric) {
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

// DNG5: kamera yere ~47° eğik bakar: yerdeki Z (ekranda dikey) doğrultusu ekranda KAMERA_KISALMA (≈0,735) kadar kısalır, X kısalmaz.
// Oyunun açıları ekran açısıdır (atan2(dx, dy), ekran pikseli); 3D modelin dönüşü ise yerdeki açıdır. Ekranda (dx, dy) yönüne
// bakan model yerde (dx, dy / KAMERA_KISALMA) yönüne dönmelidir; yoksa çaprazda (≈40°) ~9° sapar ve namlu hedefi ıskalar.
const KAMERA_KISALMA = (110 - 45) / Math.hypot(110 - 45, 60); // kamera (0, 110, 60) → bakış (0, 45, 0): sin(eğim)
function ekranDunyaAci(aci) { return Math.atan2(Math.sin(aci), Math.cos(aci) / KAMERA_KISALMA); }

// Ekran açısından (atan2(dx, dy)) en yakın pişmiş yön: pişirme yönü dir, yerde dirAci(dir) açısına döner
function dirAl(aci) {
  const ikiPi = Math.PI * 2;
  const y = ekranDunyaAci(aci);
  const t = ((y % ikiPi) + ikiPi) % ikiPi;
  return Math.round(t / ikiPi * DIR_SAY) % DIR_SAY;
}
function dirAci(dir) { return dir / DIR_SAY * Math.PI * 2; }

function pozAl(o) {
  const rec = Math.max(0, Math.min(1, o.shootRecoil || 0));
  const nisan = !!o.nisan || (o.aimRaise || 0) > 0.4 || rec > 0.05;
  const yuru = !!o.yuruyor || (o.walkPhase || 0) > 0;
  let poz;
  if (o.ozel) poz = "ozel:" + o.ozel;
  else if (rec > 0.05) poz = "shoot";
  else if (yuru) poz = o.kosuyor ? "run" : "walk";
  else poz = "idle";
  return { poz, nisan, rec };
}

function kareAl(poz, o, rec, simdi) {
  const ikiPi = Math.PI * 2;
  if (poz === "idle") return Math.floor((((simdi % 1600) + 1600) % 1600) / 400) % 4;
  if (poz === "walk" || poz === "run") {
    const t = (((o.walkPhase || 0) * 12) % ikiPi + ikiPi) % ikiPi;
    return Math.round(t / ikiPi * 8) % 8; // ADM1: en yakın pişmiş kare (aşağı yuvarlamak ayağı yarım kare geriden sürerdi)
  }
  if (poz === "shoot") return rec > 0.8 ? 1 : 0;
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
  if (poz === "walk" || poz === "run") { o.yuruyor = true; o.kosuyor = poz === "run"; o.walkPhase = kare * (ikiPi / 12) / 8; }
  else if (poz === "shoot") { o.yuruyor = false; o.shootRecoil = kare ? 1 : 0.45; }
  else if (poz.indexOf("ozel:") === 0) { o.ozel = poz.slice(5); o.yuruyor = false; }
  else { o.yuruyor = false; o.walkPhase = 0; }
  return o;
}

function bakeSimdi(poz, kare) {
  if (poz === "idle") return kare * 400 + 1;
  if (poz === "walk" || poz === "run") return 1000 + kare * 37;
  if (poz === "shoot") return 1000;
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
  const bas = performance.now();
  const rigVar = rigler.has(`${g.charKey}|${g.costumeIdx}|${g.gunKey || ""}`);
  if (rigVar && _derlendi) return -1;
  const rig = rigAl(g.charKey, g.costumeIdx, g.gunKey);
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

function modelPise(charKey, costumeIdx, gunKey, dir, poz, kare, nisan, boyut, sRef, kk, tam) {
  const rig = rigAl(charKey, costumeIdx, gunKey);
  if (aktifRig !== rig) {
    if (aktifRig) sahne.remove(aktifRig.kok);
    sahne.add(rig.kok);
    aktifRig = rig;
  }
  const d = bakeDurum(dir);
  const so = bakeSecenek(charKey, costumeIdx, gunKey, poz, kare, nisan);
  const kr = rig.klip ? klipRef(rig, charKey, costumeIdx, gunKey, dir, nisan) : null; // sabit ölçek ve zemin (klip)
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
  const uc = !!kr && !!rig.klip[poz] && (poz === "run" || poz.indexOf("ozel:") === 0);
  const yerPx = uc ? pxY(ayak.y / z + kr.yer) : pxY(yerSec(sn0, gorunum));
  const izH = kr ? Math.max(1, kr.yuk * z * boyut / 2) : Math.max(1, altPx - ustPx);
  const olcek = gorunum / izH;
  const cv = havuzdanTuval(); // boyu aşağıda yeniden kurulur: içerik sıfırlanır
  renderer.render(sahne, kamera);
  _renderSay++; _bakeSay++;
  // Yalnız içeriği kopyala: model köşelerinin piksel dikdörtgeni + 3 px pay, tuvale kırpılır.
  let sx = 0, sy = 0, sw = boyut, sh = boyut;
  if (tam !== true) {
    sx = Math.floor(pxX(minX)) - 3; sy = Math.floor(pxY(maxY)) - 3;
    sw = Math.ceil(pxX(maxX)) - sx + 3; sh = Math.ceil(pxY(minY)) - sy + 3;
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
    olcek, refS: sRef, kkBoy: kk.alt - kk.ust, izH,
  };
  return s;
}

// Isınma kümesi: oyunda görülen bütün duruşlar; 16 yön × (yürüme 8 + boşta 4, nişanlı ve nişansız) + ateş 2 = 416.
// Sıra: önce bakılan yön ve iki yanındaki ikişer yön, o nişan durumuyla; kalanlar yön yakınlığına göre.
function isinmaBaslat(charKey, costumeIdx, gunKey, nisan, boyut, sRef, kk, dir) {
  const grup = grupYap(charKey, costumeIdx, gunKey);
  if (_isinmaBasladi.has(grup)) return;
  _isinmaBasladi.add(grup);
  const yakinDir = (d) => Math.min(Math.abs(d - dir), DIR_SAY - Math.abs(d - dir));
  const liste = [];
  const ekle = (d, poz, kn, ni, pi) => {
    for (let k = 0; k < kn; k++) liste.push({ grup, charKey, costumeIdx, gunKey, dir: d, poz, kare: k, nisan: ni, boyut, sRef, kk, pi });
  };
  for (let d = 0; d < DIR_SAY; d++) {
    for (const ni of [false, true]) { ekle(d, "walk", 8, ni, 0); ekle(d, "idle", 4, ni, 1); }
    ekle(d, "shoot", 2, true, 2); // geri tepmede nişan hep açık (pozAl)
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
  const gun = typeof equippedGun === "function" ? (equippedGun() || "") : "";
  const cevrim = cevrimici();
  const imza = `${ch}|${ci}|${gun}|${cevrim ? 1 : 0}`;
  // Seçim aynı olsa da GLB (silah/avcı) geç inip grubun pişmiş duruşlarını ve ısınma kaydını sildiyse (glbDegistir, avciGlbGecis)
  // ısınma menüde yeniden başlar; yoksa atılan duruşlar oyun sırasında pişerdi (pis1: 60 sn'de 9 pişirme)
  const isinmis = _isinmaBasladi.has(grupYap(ch, ci, gun)) && (cevrim || _isinmaBasladi.has(grupYap("bot", 0, "")));
  if (imza === _menuImza && isinmis) return;
  _menuImza = imza;
  const kutu = (c, i) => (typeof _karKutu !== "undefined" && _karKutu && _karKutu[`${c}|${i}`]) || { ust: -40, alt: 46 };
  const dir = dirAl(0.5); // oyun başında avcı bu yöne bakar (ciz: açı yoksa 0,5)
  rolAta("ben", ch, ci, gun, 160, 0.7, kutu(ch, ci), dir, false);
  if (!cevrim) rolAta("bot", "bot", 0, "", 160, 0.62, kutu("bot", 0), dir, false);
}

// UC3K: eksik duruşu yinelemeden ısınma kuyruğuna al.
function hafifIste(charKey, costumeIdx, gunKey, dir, poz, kare, nisan, boyut, sRef, kk) {
  const grup = grupYap(charKey, costumeIdx, gunKey);
  if (_onbellek.has(anahtarYap(charKey, costumeIdx, gunKey, dir, poz, nisan, kare, boyut))) return;
  if (_isinmaKuyruk.some((g) => g.grup === grup && g.dir === dir && g.poz === poz && g.kare === kare && g.nisan === !!nisan && g.boyut === boyut)) return;
  _isinmaKuyruk.unshift({ grup, charKey, costumeIdx, gunKey, dir, poz, kare, nisan: !!nisan, boyut, sRef, kk, pi: 0 });
  if (!_isinmaCalisiyor) isinmaDongu();
}

// UC3K: kareye sığarsa veya ilk görünüşte pişir; yoksa yakın duruşu bas, eksiği boş zamana bırak.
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
    // ADM1 ayak sabitleme: 8 kareli döngüde gerçek faz pişmiş kareden en çok yarım kare ayrılır; destek ayağı bu farkla
    // yerde sürünürdü. Sprite, adım vektörü (ayak çizgisi) boyunca farkın karşılığı kadar geri/ileri kaydırılır:
    // shift = -(kareFloat - kare) / 4 · E (bir kare = adımın dörtte biri, E = bir adım vektörü). Alt piksel, sürekli.
    if (s.poz === "walk" && poz === "walk") {
      let kf = ((secenek.walkPhase || 0) * 12 / (Math.PI * 2)) * 8;
      kf -= Math.floor(kf / 8) * 8;
      let fark = kf - s.kare;
      fark -= Math.round(fark / 8) * 8;
      if (fark > 0.6) fark = 0.6; else if (fark < -0.6) fark = -0.6;
      if (d.admDir !== s.dir || d.admNisan !== !!nisan || d.admSize !== size || d.admChar !== charKey || d.admCos !== costumeIdx || d.admGun !== gunKey || d.admKk !== kkBoy) {
        d.admB = adimBilgi(charKey, costumeIdx, gunKey, size, s.dir, !!nisan);
        d.admDir = s.dir; d.admNisan = !!nisan; d.admSize = size; d.admChar = charKey; d.admCos = costumeIdx; d.admGun = gunKey; d.admKk = kkBoy;
      }
      dx -= fark * 0.25 * d.admB.ex;
      dy -= fark * 0.25 * d.admB.ey;
      // Adım yönüne dik oynama (destek ayağının bot eğilmesi ve kalça düşmesiyle yükselip alçalması) da giderilir.
      const ft = kf >= 6 || kf < 2 ? 0 : 1; // destek ayağı: sağ 6→2, sol 2→6
      dx += d.admB.sh[ft][s.kare * 2];
      dy += d.admB.sh[ft][s.kare * 2 + 1];
    }
    ctx.drawImage(s.canvas, dx + s.ox * olcek, dy + s.oy * olcek, s.w * olcek, s.h * olcek);
    namluYaz(ctx, d, dx + (s.ox + s.namluX0) * olcek, dy + (s.oy + s.namluY0) * olcek);
    // ADM1: taban noktaları ctx koordinatında (ölçüm; yalnız kare başına 4 çarpım)
    d.ayakSag = s.tabanSag ? { x: dx + s.tabanSag.x * olcek, y: dy + s.tabanSag.y * olcek } : null;
    d.ayakSol = s.tabanSol ? { x: dx + s.tabanSol.x * olcek, y: dy + s.tabanSol.y * olcek } : null;
    d.sonKareNo = s.kare; d.sonPoz = s.poz; d.sonDirNo = s.dir; d.istenenKare = kare; d.istenenDir = dir;
    d.sonEski = !!eski; // eski modelin yedeği: istenen duruş henüz pişmedi (ayaklar().tam yanlış)
  };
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
  const hedefAci = (secenek.aci === null || secenek.aci === undefined) ? 0.5 : secenek.aci;
  if (d.aci === null || dt === 0) d.aci = hedefAci; // ilk kare / aynı anda ikinci çizim: yumuşatma yok
  else {
    const fark = aciFarki(hedefAci - d.aci);
    const adim = Math.min(Math.abs(fark), 12 * dt) * Math.sign(fark);
    d.aci += adim;
  }
  if (!onizleme) return oyunCiz(ctx, secenek, charKey, costumeIdx, size, x, y, kk, d, simdi);

  // Önizleme: eski canlı yol (en çok 20 fps), aradaki karelerde son görüntü basılır.
  const yuru = !!secenek.yuruyor || (secenek.walkPhase || 0) > 0;
  const durum = `${yuru ? 1 : 0}|${secenek.kosuyor ? 1 : 0}|${(secenek.shootRecoil || 0) > 0.05 ? 1 : 0}|${secenek.ozel || ""}`;
  const aciDegisti = d.sonAci === null || Math.abs(aciFarki(d.aci - d.sonAci)) > 0.15;
  const boyutDegisti = d.gBoyut !== size;
  let tazele;
  if (secenek.sadeceOnbellek) tazele = !d.onbellek || boyutDegisti; // 3'ten sonraki uzak oyuncular: yalnız önbellek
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
  const rig = rigAl(charKey, costumeIdx, gunKey);
  if (aktifRig !== rig) {
    if (aktifRig) sahne.remove(aktifRig.kok);
    sahne.add(rig.kok);
    aktifRig = rig;
  }
  canlandir(rig, d, { ...secenek, kimlik, onizleme }, dt, simdi);
  // Oyun karakterinde kare 160 px (eskiden 256), önizlemede 256: oyun boyutunda hâlâ net.
  const n = Math.max(16, Math.min(onizleme ? 256 : 160, Math.round(size * (window.devicePixelRatio || 1) * 1.3)));
  boyutAyarla(n);
  rig.kok.updateMatrixWorld(true);
  // Her parçanın kendi kutusunu kameraya yansıt: tüm modelin (saç, taç, silah) sınırı, kırpılmadan.
  kamera.zoom = 1;
  kamera.updateProjectionMatrix();
  kamera.updateMatrixWorld();
  const sn0 = ekranSinir(rig.kok, rig.silahGrup);
  const { minX, maxX, minY, maxY } = sn0;
  const yari = Math.max(Math.abs(minX), Math.abs(maxX), Math.abs(minY), Math.abs(maxY), 1e-3);
  kamera.zoom = Math.min(8, Math.max(0.05, 0.84 / yari)); // her yanda yaklaşık %8 pay
  kamera.updateProjectionMatrix();
  const z = kamera.zoom;
  const pxX = (vx) => (vx * z + 1) / 2 * n;
  const pxY = (vy) => (1 - vy * z) / 2 * n;
  const ustPx = pxY(maxY), altPx = pxY(minY);
  const ayak = new THREE.Vector3(); rig.kok.getWorldPosition(ayak); ayak.project(kamera);
  const ayakX = pxX(ayak.x);
  const hedefBoy = (kk.alt - kk.ust) * s * 1.06;
  const gorunum = hedefBoy * 0.92; // %8 üst pay: saç/silah tepeye yapışmaz
  const yerPx = pxY(yerSec(sn0, gorunum));
  const izH = Math.max(1, altPx - ustPx);
  const olcek = gorunum / izH;
  const dx = x - ayakX * olcek;
  const dy = y + kk.alt * s - yerPx * olcek;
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
  d.sonKare = _kareSayac; d.sonAci = d.aci; d.sonDurum = durum; d.sonRender = simdi;
  return true;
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
    aci += Math.min(Math.abs(fark), 12 / 60) * Math.sign(fark);
  }
  const dir = dirAl(Number.isFinite(aci) ? aci : 0.5);
  const kare = rec !== undefined && !(rec > 0.8) ? 0 : 1; // kareAl: geri tepme > 0,8 → kare 1; yavaş karede (dt büyük) kare 0 çizilir
  const s = _onbellek.get(anahtarYap(e.charKey, e.costumeIdx, e.gunKey || "", dir, "shoot", true, kare, e.boyut));
  if (s) return { ...namluKonum(s, e.sRef, e.kk), tam: true };
  // yoksa ±1 yönlü (22,5°) pişmiş atış duruşu: namlu ucu birkaç px kayar ama doğru silah ve duruştur
  for (const dd of [1, -1]) {
    const y = _onbellek.get(anahtarYap(e.charKey, e.costumeIdx, e.gunKey || "", (dir + dd + DIR_SAY) % DIR_SAY, "shoot", true, kare, e.boyut));
    if (y) { hafifIste(e.charKey, e.costumeIdx, e.gunKey || "", dir, "shoot", kare, true, e.boyut, e.sRef, e.kk); return { ...namluKonum(y, e.sRef, e.kk), tam: false }; }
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
  if (ort > _yavasAyar.esikMs && ortUc > ort * _yavasAyar.payEsik) {
    _yavasPencere.length = 0;
    if (!_hafif) { _hafif = true; _hafifSeviye = 0; }
    else _hafifSeviye = Math.min(HAFIF_ARALIK.length - 1, _hafifSeviye + 1);
  }
}

const api = {
  hazir: false,
  ciz: () => false,
  namlu: () => null,
  ayaklar,
  destek: () => false,
  kapat,
  ac,
  sureEkle,
  kareBitti,
  ayar: _yavasAyar,
  _sayac: () => ({ render: _renderSay, bake: _bakeSay, onbellekSay: _onbellek.size, onbellekBayt: _onbellekBayt,
    isinmaKalan: _isinmaKuyruk.length, isinmaCalisiyor: _isinmaCalisiyor,
    hafif: _hafif, hafifSeviye: _hafifSeviye, hafifAralik: HAFIF_ARALIK[_hafifSeviye],
    bostaBake: _bostaBakeSay, pisirmeTahmin: Math.round(_pisirmeTahminMs * 10) / 10,
    oyunBake: _oyunBakeSay, isinmaBake: _isinmaBakeSay, tahliye: _tahliyeSay, gecersiz: _gecersizSay, onbellekSinir: onbellekSiniri(), kutuDuzelt: _kutuDuzeltSay }),
  adimDevir,
  adimBilgi,
  ulkeBotHazirla,
  ulkeBotTablo: ULKE_BOT,
  ulkeBotNo,
  _test: {
    tahminAyarla: (ms) => { _pisirmeTahminMs = ms; },
    // DNG5: kamera kısalması. dirAl/ekranDunyaAci ve yerdeki açının kameradan geçen gerçek ekran açısı (atan2(dx, dy), ekran pikseli)
    dirAl: (aci) => dirAl(aci),
    ekranDunyaAci: (aci) => ekranDunyaAci(aci),
    kisalma: () => KAMERA_KISALMA,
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
      kostumTablo: AVCI_KOSTUM,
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
    ulkeBotAksesuar: (kod) => { const r = rigAl("bot", ulkeBotNo(kod), ""); return { ulke: r.ulke || null, bas: r.bas.children.length, govde: r.govde.children.length, omuzSag: r.omuzSag.children.length }; },
    modelSay: (charKey, costumeIdx, gunKey) => {
      const o = { parca: 0, ucgen: 0, geo: new Set(), malzeme: new Set() };
      rigAl(charKey, costumeIdx || 0, gunKey || "").kok.traverse((m) => {
        if (!m.isMesh) return;
        const g = m.geometry;
        o.parca++; o.ucgen += (g.index ? g.index.count : g.attributes.position.count) / 3;
        o.geo.add(g.uuid); o.malzeme.add(m.material.uuid);
      });
      return { parca: o.parca, ucgen: o.ucgen, geo: o.geo.size, malzeme: o.malzeme.size };
    },
  },
};
window.UcAvci = api;
try {
  kur();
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
} catch (_) {
  hazir = false;
  window.UcAvci = { hazir: false, ciz: () => false, namlu: () => null, namluYerel: () => null, namluAtis: () => null, destek: () => false, kapat: () => {}, sureEkle: () => {}, kareBitti: () => {}, ayar: _yavasAyar, _test: { ilkOyunCiz: () => {} } };
}

