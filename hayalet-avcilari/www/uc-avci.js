// Hayalet Avcıları: kodla kurulan gerçek 3D avcılar (three.js, UC-BOYUT.md).
// Tek gizli WebGL tuvali; her avcı sırayla buraya çizilir ve hemen ctx.drawImage ile 2D tuvale basılır.
import * as THREE from './lib/three.module.min.js';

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
const _kristalGeo = new THREE.OctahedronGeometry(6, 0);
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
// Veryi'nin büyük savaş çekici: uzun tahta sap, çivili çelik baş. Dinlenirken ters (omuzda), nişanda öne bakar.
function veryiSilahKur() {
  const g = grup();
  const ahsap = "#6b3f1d", celik = "#9ca3af";
  g.add(konturla(kutu(5, 50, 5, ahsap, 0, -16, 0), 1.05));        // uzun sap
  g.add(kutu(6.5, 8, 6.5, "#4a2a10", 0, -1, 0));                  // tutamak sargısı
  // Çekiç başı ayrı bir grupta yana yatık: omzun üstünde, başın yanında okunur kalır.
  const bas = grup();
  bas.rotation.z = 0.3;
  bas.add(konturla(kutu(28, 14, 14, celik, 0, -38, 0), 1.05));    // çelik baş
  bas.add(kutu(30, 4, 15, "#c3ccd8", 0, -34, 0));                 // parlak üst şerit
  bas.add(kutu(9, 16, 16, "#6b7280", 0, -38, 0));                 // merkez göbek
  bas.add(kutu(10, 3, 7, "#b45309", 0, -38, 0));                  // bronz halka
  for (const x of [-11, -4, 4, 11]) {
    for (const z of [-7.5, 7.5]) bas.add(kutu(3, 3, 3, "#3f4652", x, -38, z)); // çiviler
    bas.add(kutu(3, 3, 3, "#3f4652", x, -45, 0));
  }
  g.add(bas);
  const namlu = new THREE.Object3D();
  namlu.position.set(0, -48, 0);
  g.add(namlu);
  // Dinlenirken sap dikey (baş omzun üstünde), nişanda öne-yukarı ~45°.
  return { grup: g, namlu, dinlen: Math.PI, nisan: -0.78 };
}
// Marli'nin küçük arbaleti: tahta gövde, yanlara açılan yay kolları, takılı ok.
function markSilahKur() {
  const g = grup();
  g.add(konturla(kutu(5, 30, 6, "#5a3825", 0, -12, 0), 1.05));    // gövde
  g.add(kutu(6, 9, 7, "#451a03", 0, -1, 0));                      // kabza
  g.add(kutu(24, 4, 4, "#7c4a1e", 0, -23, 0));                    // yay kirişi
  for (const yon of [-1, 1]) {
    const kol = kutu(4, 15, 4, "#7c4a1e", yon * 12, -17, 0);
    kol.rotation.z = yon * 0.55;
    g.add(kol);
  }
  g.add(kutu(1.6, 22, 1.6, "#e5e7eb", 0, -13, 2));                // tel
  g.add(kutu(2.6, 28, 2.6, "#92400e", 0, -26, 2));                // ok gövdesi
  g.add(kutu(4, 5, 4, "#9ca3af", 0, -41, 2));                     // ok ucu
  g.add(kutu(6, 4, 1.6, "#dc2626", 0, -12, 2));                   // tüy
  const namlu = new THREE.Object3D();
  namlu.position.set(0, -43, 2);
  g.add(namlu);
  return { grup: g, namlu };
}
// Kornet'in kristal asası: tahta sap, sarı sarmal bant, üç dişli uçta parlayan mor kristal.
function kornetSilahKur() {
  const g = grup();
  // Sap yerel +Y boyunca uzanır: dinlenirken dik, nişanda ~45° öne eğilir (silahDunya).
  // Asa yumruğun dış yanında tutulur (başın önüne gelip görünmez olmasın); kısa tahta boyun ele bağlar.
  const asa = grup(12, 0, 0);
  asa.add(konturla(kutu(4, 76, 4, "#8b5a2b", 0, 30, 0), 1.05));    // sap (el → yukarı)
  for (let i = 0; i < 9; i++) {
    const b = parlak(5, 2.4, 5, "#fbbf24", 0, 4 + i * 6.5, 0);     // sarı sarmal bant (düz parlak: ten rengine kaymaz)
    b.rotation.y = i * 0.8;
    asa.add(b);
  }
  asa.add(konturla(parlak(3.4, 16, 3.4, "#7e22ce", 0, 73, 0)));    // orta diş
  for (const yon of [-1, 1]) {
    const p = parlak(3.4, 13, 3.4, "#7e22ce", yon * 7, 70, 0);
    p.rotation.z = yon * 0.3;                                       // yan dişler
    asa.add(p);
  }
  const kristal = new THREE.Mesh(_kristalGeo, parlakMalzeme("#c026d3"));
  kristal.position.set(0, 84, 0);                                   // dişlerin üstünde, baştan yüksek
  kristal.scale.set(1, 1.5, 1);
  asa.add(kristal);
  asa.add(kutu(2, 2, 2, "#f0abfc", 0, 84, 0, "#e879f9"));          // iç parlama
  const namlu = new THREE.Object3D();
  namlu.position.set(0, 96, 0);
  asa.add(namlu);
  g.add(asa);
  g.add(kutu(9, 5, 5, "#8b5a2b", 7, 0, 0));                         // tahta boyun (yumruk → asa)
  g.add(kutu(5, 7, 6, "#fbbf24", 0, 0, 0));                         // kabza bandı (elin içinde)
  // Dünya açısı: dinlenirken dik (0), nişanda ~45° öne (0.78).
  return { grup: g, namlu, silahDunya: { dinlen: 0, nisan: 0.78 } };
}
// Kenit'in küçük hançeri: kısa kabza, balçak, sivri gümüş bıçak.
function kentSilahKur() {
  const g = grup();
  g.add(kutu(4.5, 11, 5, "#3b2a1a", 0, -2, 0));                   // kabza
  g.add(kutu(3, 3, 3, "#7c3aed", 0, -8, 0, "#7c3aed"));           // kabza taşı
  g.add(konturla(kutu(13, 3, 4, "#6b7280", 0, -10, 0), 1.05));    // balçak
  const bicak = koni(3, 21, "#d1d5db", 0, -22, 0);
  bicak.rotation.x = Math.PI;                                      // uç aşağı (sap yönü -Y)
  g.add(konturla(bicak, 1.05));
  g.add(kutu(1.6, 14, 1.6, "#f8fafc", 0, -20, 2));                // parlak sırt çizgisi
  const namlu = new THREE.Object3D();
  namlu.position.set(0, -33, 0);
  g.add(namlu);
  return { grup: g, namlu };
}
// Ponko'nun kovboy tabancası: koyu metal namlu, tahta kabza, altın tetik korkuluğu. Namlu yerel -Y'de.
function ponkoSilahKur() {
  const g = grup();
  const metal = "#374151", ahsap = "#7c2d12";
  g.add(konturla(kutu(6, 30, 7, metal, 0, -18, 0), 1.06));   // namlu/gövde
  g.add(kutu(9, 8, 9, "#4b5563", 0, -3, 0));                 // silindir (kovan)
  g.add(kutu(2.4, 7, 8.6, "#1f2937", 0, -3, 1.2));           // silindir yivi
  const kabza = kutu(6, 12, 6, ahsap, 0, 6, -3);             // tahta kabza (el içinde)
  kabza.rotation.x = -0.35;
  g.add(kabza);
  // Altın tetik korkuluğu: dört ince parçadan halka
  g.add(kutu(5, 1.8, 4.5, "#fbbf24", 0, -1, -5));            // üst kol
  g.add(kutu(1.8, 5, 4.5, "#fbbf24", -2.2, -4, -5));
  g.add(kutu(1.8, 5, 4.5, "#fbbf24", 2.2, -4, -5));
  g.add(kutu(5, 1.8, 4.5, "#fbbf24", 0, -7, -5));            // alt kol
  g.add(kutu(2, 2, 2, "#fbbf24", 0, -32, 0));                // altın arpacık
  const namlu = new THREE.Object3D();
  namlu.position.set(0, -36, 0);
  g.add(namlu);
  return { grup: g, namlu };
}
// Güllu'nun uzun yayı: tek sürekli kavisli ahşap gövde (TubeGeometry), gövde boyu dikey.
// Yay göğüs hizasındaki sağ yumrukta, gövdenin sağında ve biraz önünde durur; uçlar arasında kiriş,
// elin içinde sarı kabza bandı; ok yalnız ateşte görünür.
function gulSilahKur() {
  const g = grup();
  const ahsap = "#7c2d12";
  // Yumruktan yayın kabzasına kısa ahşap boyun: yay sağa ve öne taşınır, gövdeye gömülmez.
  g.add(kutu(16, 5, 5, ahsap, 7, -2, 4));
  // Yay yerel Y boyunca dikey; kabza (t=0.5) yumruğun önünde, uçlar hafif geride.
  const yay = grup(16, -2, 8);
  const Boy = 60;
  const noktalar = [];
  for (let i = 0; i <= 16; i++) {
    const t = i / 16;
    noktalar.push(new THREE.Vector3(0, -Boy + 2 * Boy * t, 7 * Math.sin(Math.PI * t) - 7)); // alt uç → üst uç
  }
  const egri = new THREE.CatmullRomCurve3(noktalar);
  const govde = new THREE.Mesh(new THREE.TubeGeometry(egri, 30, 2.6, 8, false), toonMalzeme(ahsap));
  yay.add(konturla(govde, 1.08));                                  // tek parça sürekli yay gövdesi
  yay.add(kutu(1.4, 2 * Boy, 1.4, "#e5e7eb", 0, 0, -7));           // uçlar arası ince kiriş (arkada)
  yay.add(kutu(6, 14, 6, "#fbbf24", 0, 0, 0));                     // sarı kabza bandı (yumruğun önünde)
  yay.add(kutu(5, 4, 5, "#451a03", 0, 0, 0));                      // koyu kabza sarımı
  const ok = grup();
  ok.add(kutu(2, 2, 36, "#92400e", 0, 0, 14));                     // ok gövdesi (ileri)
  ok.add(kutu(4, 4, 5, "#9ca3af", 0, 0, 32));                      // ok ucu
  ok.add(kutu(6, 3, 1.4, "#dc2626", 0, 0, -4));                    // tüy
  ok.visible = false;
  yay.add(ok);
  const namlu = new THREE.Object3D();
  namlu.position.set(0, 0, 38);
  yay.add(namlu);
  g.add(yay);
  // Kol dönerken yay dünya ekseninde dikey kalsın: canlandir açıyı kola göre telafi eder.
  return { grup: g, namlu, ok, silahDunya: { dinlen: 0, nisan: 0 } };
}
// Rani'nin Y biçimli sapanı: tahta gövde, iki kol, lastik bantlar ve taş. Namlu yerel -Y'de.
function raniSilahKur() {
  const g = grup();
  const ahsap = "#7c2d12";
  g.add(konturla(kutu(4.5, 14, 4.5, ahsap, 0, -3, 0), 1.05));     // sap
  for (const yon of [-1, 1]) {
    const kol = kutu(3.6, 17, 3.6, ahsap, yon * 5, -17, 0);       // Y'nin iki kolu
    kol.rotation.z = yon * -0.42;
    g.add(kol);
    const bant = kutu(1.2, 14, 1.2, "#451a03", yon * 3, -21, 0);  // lastik bant
    bant.rotation.z = yon * 0.3;
    g.add(bant);
  }
  g.add(konturla(kure(5, "#fde68a", 0, -27, 0), 1.06));           // taş
  g.add(kure(2.2, "#fef3c7", -1.4, -29, 1.2));                    // parıltı
  const namlu = new THREE.Object3D();
  namlu.position.set(0, -33, 0);
  g.add(namlu);
  return { grup: g, namlu };
}
// Beri'nin sarmal lolipop asası: beyaz çubuk, disk şeker ve yüzünde beyaz sarmal şeritler.
function betiSilahKur(r) {
  const g = grup();
  const seker = (r && r.weapon) || "#ec4899";
  g.add(konturla(kutu(2.8, 26, 2.8, "#f8fafc", 0, -9, 0), 1.05)); // beyaz çubuk
  g.add(kutu(3.4, 4, 3.4, seker, 0, 3, 0));                       // tutamak halkası
  const disk = silindir(13, 13, 4, seker, 0, -28, 0);
  disk.rotation.z = Math.PI / 2;                                  // disk yüzü kameraya bakar
  g.add(konturla(disk, 1.06));
  for (let i = 0; i < 7; i++) {                                   // beyaz sarmal
    const rad = 2.5 + i * 1.5, aci = i * 1.25;
    const b = kutu(1.2, 2.4, 5, "#ffffff", -2.5, -28 + Math.cos(aci) * rad, Math.sin(aci) * rad);
    b.rotation.x = aci;
    g.add(b);
  }
  const namlu = new THREE.Object3D();
  namlu.position.set(0, -38, 0);
  g.add(namlu);
  return { grup: g, namlu };
}
// Fanatik'in kırmızı nunçakusu: elde bir çubuk, zincir ve sallanan ikinci çubuk. Namlu yerel -Y'de.
function fanatikSilahKur() {
  const g = grup();
  const cubuk = "#dc2626", ucu = "#7f1d1d";
  g.add(konturla(kutu(4.5, 17, 4.5, cubuk, 0, -9, 0), 1.06));      // eldeki çubuk
  g.add(kutu(5, 2.2, 5, ucu, 0, -1, 0));                           // üst halka
  g.add(kutu(5, 2.2, 5, ucu, 0, -17, 0));                          // alt halka
  for (let i = 0; i < 3; i++) g.add(kure(1.8, "#9ca3af", 0, -20 - i * 3, 0)); // zincir
  const alt = grup(0, -29, 0);                                     // sallanan ikinci çubuk
  alt.add(konturla(kutu(4.5, 16, 4.5, cubuk, 0, -8, 0), 1.06));
  alt.add(kutu(5, 2.2, 5, ucu, 0, 0, 0));
  alt.add(kutu(5, 2.2, 5, ucu, 0, -16, 0));
  g.add(alt);
  const namlu = new THREE.Object3D();
  namlu.position.set(0, -38, 0);
  g.add(namlu);
  return { grup: g, namlu };
}
// Silsen'in çiçekli bayrak asası: ince sap, damalı küçük bayrak, tepede papatya. Namlu yerel -Y'de.
function silsenSilahKur() {
  const g = grup();
  g.add(konturla(kutu(2.6, 46, 2.6, "#7c4a1e", 0, -18, 0), 1.05)); // ince sap
  g.add(kutu(3.6, 4, 3.6, "#fbbf24", 0, -40, 0));                  // altın bilezik
  const kare = 5, bx = 2.4, by = -31;
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) {        // damalı bayrak
    const renk = (i + j) % 2 === 0 ? "#111827" : "#fafafa";
    g.add(kutu(kare, kare, 1.4, renk, bx + i * kare, by + j * kare, 0));
  }
  g.add(kure(4.5, "#fdf2f8", 0, -47, 0));                          // papatya yaprakları
  for (let i = 0; i < 7; i++) {
    const a = i / 7 * Math.PI * 2;
    g.add(kure(2.2, "#ffffff", Math.cos(a) * 5.2, -47 + Math.sin(a) * 5.2, 0));
  }
  g.add(kure(3, "#facc15", 0, -47, 1.8));                          // sarı göbek
  const namlu = new THREE.Object3D();
  namlu.position.set(0, -52, 0);
  g.add(namlu);
  return { grup: g, namlu };
}
// Serçin'in büyük çizgili tüyü: açık sap, yukarı genişleyen tüy gövdesi, koyu çizgiler. Namlu yerel -Y'de.
function sercinSilahKur(r) {
  const g = grup();
  const tuy = (r && r.weapon) || "#fef3c7";
  g.add(konturla(kutu(2.4, 40, 2.4, "#8a6a45", 0, -16, 0), 1.05)); // tüy sapı
  for (const [gen, boy, y] of [[6, 10, -20], [8.5, 12, -28], [8, 11, -36], [5, 8, -43]]) {
    g.add(konturla(kutu(gen, boy, 2.2, tuy, 0, y, 0), 1.05));      // tüy dilimleri
  }
  for (const [y, gen] of [[-24, 7], [-31, 9], [-38, 7]]) g.add(kutu(gen, 1.8, 2.6, "#78350f", 0, y, 1)); // çizgiler
  const namlu = new THREE.Object3D();
  namlu.position.set(0, -50, 0);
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
// Efsane silahlar: var olan silah modeli + küçük altın/gökkuşağı parlaması (yeni büyük geometri yok)
function efsaneSilahParlak(s, y, renk) {
  s.grup.add(kure(3.8, renk, 0, y, 0, renk));
  return s;
}
function silahDukkanKur(gunKey) {
  switch (gunKey) {
    case "baloncuk": return baloncukSilahKur();
    case "lazer": return lazerSilahKur();
    case "yesil": return yesilSilahKur();
    case "pompali": return pompaliSilahKur();
    case "bazuka": return bazukaSilahKur();
    case "yildiz": {
      const s = baloncukSilahKur();
      s.grup.add(kutu(11, 2.4, 12, "#fbbf24", 0, -12, 0)); // altın bant
      return efsaneSilahParlak(s, -31, "#fde047");
    }
    case "ejder": {
      const s = pompaliSilahKur();
      s.grup.add(kutu(6, 8, 6, "#f59e0b", 0, -10, 0)); // altın alev çekirdeği
      return efsaneSilahParlak(s, -30, "#fb923c");
    }
    case "gokkusagi": {
      const s = lazerSilahKur();
      for (const [x, renk] of [[-2.6, "#ef4444"], [0, "#22c55e"], [2.6, "#3b82f6"]]) s.grup.add(kure(2.2, renk, x, -26, 0, renk));
      return s;
    }
    default: return null;
  }
}
// Bot'un küçük blaster'ı: gövde, kabza ve camgöbeği uç. Namlu yerel -Y'de.
function botSilahKur() {
  const g = grup();
  g.add(konturla(kutu(6, 20, 8, "#334155", 0, -10, 0), 1.08));
  g.add(kutu(5, 8, 6, "#1e293b", 0, 1, -1));
  g.add(kutu(3, 3, 3, "#67e8f9", 0, -20, 0, "#67e8f9"));
  const namlu = new THREE.Object3D();
  namlu.position.set(0, -22, 0);
  g.add(namlu);
  return { grup: g, namlu };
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
  veryi: {
    govde(govde, r, costumeIdx) {
      const yelek = koyu(r.body, 0.28), yaka = acik(r.body, 0.55);
      for (const x of [-8, 8]) govde.add(kutu(10, 24, 2, yelek, x, 14, 8.2)); // yelek ön panelleri
      govde.add(kutu(20, 6, 2.2, yaka, 0, 26, 8.4));                          // yaka
      govde.add(kutu(3, 3, 1.2, "#d4a017", 0, 18, 9.2));                      // düğme
      govde.add(kutu(3, 3, 1.2, "#d4a017", 0, 12, 9.2));
      govde.add(kutu(28, 4.5, 17, "#3f2712", 0, 1, 0));                       // kalın deri kemer
      govde.add(kutu(6, 4, 1.8, "#cbd5e1", 0, 1, 8.7));                       // gümüş toka
      if (costumeIdx === 1) {                                                 // Asker: göğüs cepleri
        for (const x of [-8, 8]) { govde.add(kutu(7, 7, 1.6, koyu(r.body, 0.3), x, 18, 8.5)); govde.add(kutu(7, 2, 1.8, "#d4a017", x, 21, 8.7)); }
      }
      if (costumeIdx === 2) govde.add(kutu(5, 5, 1.4, "#fbbf24", 8, 20, 8.8)); // Bronz Şampiyon madalyası
    },
    sac(bas, r) {
      const sac = r.hair;
      bas.add(konturla(kutu(42, 12, 40, sac, 0, 37, 0)));  // kısa saç tepesi
      bas.add(kutu(7, 14, 38, sac, -20, 31, 0));           // sol yan kısa
      const percem = kutu(9, 21, 36, sac, 17, 30, 1);      // yana taranmış sağ tutam
      percem.rotation.z = 0.2;
      bas.add(percem);
      for (const [x, y, egim, w, h] of [[-13, 34, -0.4, 11, 9], [-2, 33, 0.16, 12, 10], [8, 34, -0.22, 9, 8]]) {
        const k = kutu(w, h, 5, sac, x, y, 19.8);          // yana yatık kahküller
        k.rotation.z = egim;
        bas.add(k);
      }
    },
    basAksesuar(bas, r, costumeIdx) {
      if (costumeIdx === 1) { // Asker: küçük asker şapkası
        bas.add(konturla(kutu(30, 6, 30, "#143d14", 0, 45, 0), 1.05));
        bas.add(kutu(34, 3, 20, "#0f2d0f", 0, 41, 15));  // siperlik
        bas.add(kutu(6, 4, 6, "#d4a017", 0, 44, 16));    // ön arma
      }
      if (costumeIdx === 2) { // Bronz Şampiyon: altın çelenk
        for (const yon of [-1, 1]) {
          const c = kutu(8, 4, 8, "#fbbf24", yon * 17, 43, 4);
          c.rotation.z = yon * 0.4;
          bas.add(c);
        }
      }
    },
    silah() { return veryiSilahKur(); },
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
        const sinir = [];
        for (const q of liste) {
          if (!q.geo.boundingBox) q.geo.computeBoundingBox();
          const bb = q.geo.boundingBox, pay = q.kontur * kalinlik;
          const orta = bb.getCenter(new THREE.Vector3()).applyMatrix4(q.m);
          let yerel = q.geo.userData.sinirYerel; // geometri kendi sıkı köşelerini verebilir (saç tutamı)
          if (!yerel) {
            yerel = [];
            for (const cx of [bb.min.x, bb.max.x]) for (const cy of [bb.min.y, bb.max.y]) for (const cz of [bb.min.z, bb.max.z]) yerel.push(cx, cy, cz);
          }
          for (let i = 0; i < yerel.length; i += 3) {
            v.set(yerel[i], yerel[i + 1], yerel[i + 2]).applyMatrix4(q.m);
            if (pay > 0) { n.copy(v).sub(orta); const u = n.length() || 1; v.addScaledVector(n, pay * 1.75 / u); } // köşede pay √3 kat
            sinir.push(v.x, v.y, v.z);
          }
        }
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

  // Kollar: kısa tulum kolu, açık kıvrık kol ağzı, çıplak ön kol, yumruk
  const kolKur = (yon) => {
    const omuz = grup(yon * 15, 24, 0); govde.add(omuz);
    const kol = grup(); omuz.add(kol);
    yapi()
      .ekle(YG.kapsul(4.7, 7, 8), ust, 0, -5, 0)
      .ekle(YG.silindir(1, 1, 8), acikMavi, 0, -10.4, 0, { s: [5.5, 3.8, 5.5], kontur: 0 })
      .ekle(YG.kapsul(3.9, 6.5, 8), ten, 0, -15.2, 0)
      .bitir(kol);
    const el = grup(0, -20, 0); kol.add(el);
    yapi()
      .ekle(YG.kure(10, 6), ten, 0, -2.4, 0, { s: [5, 5.2, 5.2] })
      .bitir(el);
    return { omuz, kol, el };
  };
  const sag = kolKur(1), sol = kolKur(-1);
  const silah = (gunKey && silahDukkanKur(gunKey)) || kinkinSilahKur();
  sag.el.add(silah.grup);

  // Bacaklar: bol kargo pantolon, cep, kalın bot (konç, burun, taban, kayış)
  const bacakKur = (yon) => {
    const b = grup(yon * 7, 0, 0); kalca.add(b);
    yapi()
      .ekle(YG.kutu(11, 19, 12, 0.42, 3), pant, 0, -8.5, 0)
      .ekle(YG.kutu(11.8, 5, 12.8, 0.45, 2), pant, 0, -17, 0.2, { kontur: 0 })                                   // bota giren büzgü
      .ekle(YG.kutu(2.4, 7, 7.4, 0.35, 1), pantKoyu, yon * 5.2, -9.5, 0.2, { kontur: 0 })        // kargo cebi
      .ekle(YG.kutu(2.8, 2.4, 7.8, 0.4, 1), pant, yon * 5.3, -6.6, 0.2, { kontur: 0 })
      .ekle(YG.kutu(11.2, 9, 12, 0.35, 2), bot, 0, -22.6, 0.3)                                     // konç
      .ekle(YG.kutu(12, 8.4, 17.6, 0.46, 3), bot, 0, -26.6, 2.6)                                   // burun
      .ekle(YG.kutu(10.4, 4, 7, 0.5, 1), botAcik, 0, -24.4, 7.6, { kontur: 0 })                    // burun parlaması
      .ekle(YG.kutu(12.8, 3, 18.6, 0.4, 2), botKoyu, 0, -30.5, 2.6, { kontur: 0 })                                // taban
      .ekle(YG.kutu(11.9, 2.4, 12.7, 0.3, 1), kayis, 0, -20.4, 0.3, { kontur: 0 })               // konç kayışı
      .ekle(YG.kutu(3.4, 3.2, 1.4, 0.3, 1), "#7b8494", 0, -20.4, 6.6, { kontur: 0 })
      .bitir(b);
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

// (karakter, kostüm) iskeleti: kok → kalca → govde → bas, govde → omuz → kol → el, kalca → bacak.
// Ortak gövde/baş/kol/bacak burada kurulur; karaktere özel saç, başlık, kıyafet ve silah KARAKTER_3D'den gelir.
function iskelet(charKey, costumeIdx, gunKey) {
  if (charKey === "bot") return botIskelet();
  if (charKey === "kinkin") return kinkinIskelet(costumeIdx, gunKey);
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
  const silah = (gunKey && silahDukkanKur(gunKey)) || (K.silah ? K.silah(r, costumeIdx) : silahKur(charKey));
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

// Marli, Kenit ve Kornet'in kendi parçaları (ortak iskelete eklenir).
Object.assign(KARAKTER_3D, {
  mark: {
    bacakRenk: (r) => r.legs,
    govde(govde, r) {
      govde.add(kutu(15, 10, 1.8, acik(r.body, 0.4), 0, 21, 8.4));            // açık yaka
      govde.add(kutu(26, 4.5, 17, "#4a3521", 0, 1, 0));                        // kahverengi kemer
      govde.add(kutu(5, 3, 1.8, "#fbbf24", 0, 1, 8.7));                        // altın toka
      govde.add(kutu(8, 6, 1.4, koyu(r.body, 0.25), -7, 15, 8.6));             // göğüs cebi
      for (const x of [-11, 11]) govde.add(kutu(3, 26, 1.4, "#5c3a14", x, 14, 8.5)); // çanta askıları
      // Sırtta kahverengi çanta ve üstünde rulo
      govde.add(konturla(kutu(24, 24, 12, "#7c4a1e", 0, 14, -12), 1.04));
      govde.add(kutu(22, 8, 12, "#5c3a14", 0, 25, -12));
      for (const x of [-7, 7]) govde.add(kutu(3, 6, 1.6, "#d4a017", x, 8, -18.6));
      const rulo = silindir(5.5, 5.5, 26, "#c8a97e", 0, 30, -13);
      rulo.rotation.z = Math.PI / 2;
      govde.add(rulo);
      const bag = silindir(1.7, 1.7, 27, "#8a6a45", 0, 30, -13);
      bag.rotation.z = Math.PI / 2;
      govde.add(bag);
    },
    sac(bas, r) {
      const sac = r.hair;
      bas.add(konturla(kutu(43, 13, 41, sac, 0, 37, 0)));  // tepe
      bas.add(kutu(7, 26, 40, sac, -21, 26, 0));           // uzun yan saçlar
      bas.add(kutu(7, 26, 40, sac, 21, 26, 0));
      bas.add(kutu(38, 26, 8, sac, 0, 20, -19));           // arkaya inen saç
      const kuyruk = kutu(10, 30, 9, sac, 0, 14, -24);     // at kuyruğu
      kuyruk.rotation.x = -0.15;
      bas.add(kuyruk);
      bas.add(kutu(12, 4, 10, "#b45309", 0, 28, -24));     // saç bağı
      for (const [x, y, w, h] of [[-13, 33, 10, 10], [-2, 32, 11, 11], [8, 33, 9, 9]]) {
        const k = kutu(w, h, 5, sac, x, y, 19.8);          // kahküller
        bas.add(k);
      }
    },
    silah() { return markSilahKur(); },
  },
  kent: {
    basRenk: () => "#0b0b12",
    kulak: false,
    yuz: false,
    bot: false,
    bacakBoy: 20,
    bacakRenk: (r) => r.body,
    govde(govde, r) {
      const pel = r.body, koy = koyu(r.body, 0.4);
      govde.add(konturla(kutu(34, 12, 22, pel, 0, 22, 0), 1.04));  // omuz pelerini
      govde.add(kutu(36, 16, 22, pel, 0, 8, 0));
      govde.add(kutu(38, 20, 24, pel, 0, -8, 0));
      govde.add(kutu(3, 30, 3, acik(r.body, 0.16), 0, 10, 11.5));  // ön dikiş
      // Sivri dilimli etek ucu (aşağı bakan koniler)
      for (const [x, z] of [[-15, 10], [-5, 11], [5, 11], [15, 10], [-19, 0], [19, 0]]) {
        const p = koni(3.4, 10, koy, x, -20, z);
        p.rotation.x = Math.PI;
        govde.add(p);
      }
    },
    yuzEk(bas) {
      bas.add(kutu(34, 32, 1.2, "#05050a", 0, 20, 19.6));          // gölgedeki yüz
      for (const yon of [-1, 1]) {
        bas.add(kutu(11, 4, 1.4, "#1b1030", yon * 9, 19, 20.4));   // koyu göz çukuru
        bas.add(parlak(11, 5, 0.6, "#5b1010", yon * 9, 23.5, 20.2)); // kızıl hale
        bas.add(parlak(6, 3.2, 1.6, "#ff2b2b", yon * 9, 23.5, 20.7)); // parlayan kırmızı göz
      }
    },
    sac(bas, r) {
      const pel = r.body, trim = koyu(r.body, 0.45);
      bas.add(konturla(kutu(46, 14, 44, pel, 0, 39, -3), 1.05));    // kapüşon tepesi
      for (const yon of [-1, 1]) bas.add(konturla(kutu(11, 34, 44, pel, yon * 21, 24, -3), 1.05)); // yanlar
      bas.add(konturla(kutu(42, 34, 10, pel, 0, 24, -16), 1.05));   // arka
      bas.add(kutu(44, 5, 5, trim, 0, 39, 17));                     // yüz açıklığı çerçevesi
      for (const yon of [-1, 1]) bas.add(kutu(5, 30, 5, trim, yon * 20, 24, 17));
      bas.add(kutu(30, 4, 5, trim, 0, 7, 17));
      bas.add(koni(6, 14, pel, 0, 48, -6));                         // kapüşonun sivri ucu
    },
    silah() { return kentSilahKur(); },
  },
  kornet: {
    basRenk: () => "#f8fafc",
    kulak: false,
    yuz: false,
    govdeTemel: false,
    bot: false,
    bacakBoy: 16,
    kalcaY: 20,
    bacakRenk: (r) => r.body,
    elRenk: (r) => r.body,
    kolRenk: (r) => r.body,
    govde(govde, r) {
      const b = r.body;
      // İri ve yuvarlak bulut gövde: baş kadar geniş büyük küreler kümesi, altında kısa bacaklar görünür.
      const kureler = [
        [18, 15, 0, 0, 1], [14, 26, 0, 0, 0.95], [12, 15, 10, 0, 0.92],
        [12, 15, -10, 0, 0.92], [12, 6, 0, 7, 0.88], [11, 22, 0, -9, 0.9],
      ];
      for (const [rad, y, x, z, oran] of kureler) {
        const m = kure(rad, oran < 1 ? koyu(b, 0.12) : b, x, y, z);
        govde.add(konturla(m, 1.06));
      }
      for (const yon of [-1, 1]) govde.add(konturla(kure(11, acik(b, 0.1), yon * 13, 16, 2), 1.06)); // yan kabarıklıklar
    },
    yuzEk(bas) {
      for (const yon of [-1, 1]) bas.add(kutu(11, 13, 2, "#0b0b12", yon * 9, 24, 19.5)); // siyah göz oyukları
      for (const yon of [-1, 1]) bas.add(kutu(2, 2, 1, "#a78bfa", yon * 11, 27, 20.6)); // dostça parıltı
      const burun = koni(3, 5, "#0b0b12", 0, 16, 19.8);             // burun oyuğu
      burun.rotation.x = Math.PI;
      bas.add(burun);
      bas.add(kutu(24, 9, 1.6, "#0b0b12", 0, 11, 19.5));            // dişli gülüş
      for (const x of [-8, -3, 3, 8]) bas.add(kutu(1.6, 9, 1.8, "#f8fafc", x, 11, 19.9));
    },
    sac(bas, r) {
      const h = r.hair;
      for (const [x, z, rad] of [[-12, -3, 6], [0, 1, 7], [12, -2, 6], [-6, 5, 5], [6, 6, 5]]) {
        bas.add(konturla(kure(rad, h, x, 44, z), 1.06));            // başın üstü kabarık tüyler
      }
    },
    silah() { return kornetSilahKur(); },
  },
  // ---- 3D-2b: Ponko, Güllu, Rani, Beri ----
  ponko: {
    bacakRenk: (r) => r.legs,
    botRenk: "#4a2a10", tabanRenk: "#6b3f1d", // kahverengi kovboy botu
    govde(govde, r) {
      govde.add(kutu(16, 14, 1.8, acik(r.body, 0.35), 0, 16, 8.4)); // gömlek göğsü
      govde.add(kutu(20, 5, 2, koyu(r.body, 0.3), 0, 26, 8.3));      // yaka
      for (const x of [-7, 7]) govde.add(kutu(6, 6, 1.6, koyu(r.body, 0.2), x, 18, 8.5)); // göğüs cepleri
      govde.add(kutu(28, 5, 17, "#5c3a14", 0, 1, 0));                // deri kemer
      govde.add(kutu(7, 5, 1.9, "#fbbf24", 0, 1, 8.7));              // altın toka
    },
    sac(bas, r) {
      const sac = r.hair;
      bas.add(konturla(kutu(42, 10, 40, sac, 0, 36, 0)));            // şapka altı kısa saç
      for (const yon of [-1, 1]) bas.add(kutu(6, 12, 36, sac, yon * 20, 30, 0)); // yan saç
      for (const [x, y, w, h] of [[-12, 33, 9, 8], [-2, 32, 10, 9], [9, 33, 8, 8]]) {
        bas.add(kutu(w, h, 5, sac, x, y, 19.6));                     // kahküller
      }
    },
    basAksesuar(bas, r, costumeIdx) {
      const altin = costumeIdx === 2;
      const kenar = altin ? "#f59e0b" : "#5c3a14";
      const tepe = altin ? "#fbbf24" : "#7c2d12";
      const bant = altin ? "#7c2d12" : "#fbbf24";
      bas.add(konturla(silindir(35, 37, 4, kenar, 0, 41, 0), 1.04));  // geniş şapka kenarı
      bas.add(konturla(silindir(15, 18, 15, tepe, 0, 50, 0), 1.05));  // şapka tepesi
      bas.add(silindir(18, 18, 3.5, bant, 0, 45, 0));                 // şapka bandı
    },
    silah() { return ponkoSilahKur(); },
  },
  gul: {
    bacakRenk: (r) => r.legs,
    botRenk: "#4a2a10", tabanRenk: "#6b3f1d",
    govde(govde, r) {
      govde.add(kutu(27, 5, 17, koyu(r.body, 0.18), 0, 1, 0));       // tunik eteği
      govde.add(kutu(15, 12, 1.8, acik(r.body, 0.4), 0, 18, 8.4));   // göğüs
      govde.add(kutu(22, 4, 2, acik(r.body, 0.55), 0, 27, 8.3));     // yaka
    },
    sac(bas, r) {
      const sac = r.hair;
      bas.add(konturla(kutu(44, 12, 42, sac, 0, 37, 0)));            // tepe
      for (const yon of [-1, 1]) bas.add(konturla(kutu(8, 30, 42, sac, yon * 21, 25, 0), 1.04)); // omuza küt yanlar
      bas.add(konturla(kutu(40, 24, 9, sac, 0, 22, -18), 1.04));     // arka
      for (const [x, y, w, h] of [[-14, 33, 11, 10], [-3, 32, 12, 11], [8, 33, 10, 10], [16, 34, 7, 9]]) {
        bas.add(kutu(w, h, 5, sac, x, y, 19.8));                     // düz kahküller
      }
    },
    basAksesuar(bas) {
      // Gerçek taç: geniş altın halka, beş sivri diş, kırmızı-pembe taşlar; saçın üstünde yükselir.
      bas.add(konturla(silindir(18, 19, 5, "#fbbf24", 0, 44, 0), 1.05)); // altın halka
      bas.add(silindir(19, 19, 2, "#fde68a", 0, 46.5, 0));              // parlak halka üstü
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const x = Math.sin(a) * 15, z = Math.cos(a) * 15;
        const dik = koni(3.4, 14, "#fbbf24", x, 54, z);                  // beş sivri diş
        bas.add(konturla(dik, 1.05));
        bas.add(kure(1.8, i % 2 ? "#f472b6" : "#ef4444", x, 47.5, z * 1.05)); // diş dibinde taş
      }
      bas.add(kure(2.6, "#ef4444", 0, 47.5, 18));                       // ön mücevher
      bas.add(kure(1.4, "#fecaca", 0, 48.4, 19.4));                     // mücevher parıltısı
    },
    silah() { return gulSilahKur(); },
  },
  rani: {
    bacakRenk: (r) => r.legs,
    botRenk: "#f8fafc", tabanRenk: "#cbd5e1", // beyaz spor ayakkabı
    govde(govde, r) {
      govde.add(kutu(16, 14, 1.8, acik(r.body, 0.45), 0, 16, 8.4));  // üst göğüs
      govde.add(kutu(22, 4, 2, acik(r.body, 0.6), 0, 27, 8.3));      // yaka
      govde.add(kutu(26, 4, 17, koyu(r.body, 0.2), 0, 1, 0));        // bel bandı
      govde.add(kutu(5, 5, 1.4, "#fde047", 0, 17, 8.7));             // parıltı
    },
    sac(bas, r) {
      const sac = r.hair;
      bas.add(konturla(kutu(44, 12, 42, sac, 0, 37, 0)));            // tepe
      for (const yon of [-1, 1]) {
        bas.add(konturla(kure(12, sac, yon * 24, 37, -2), 1.06));    // iri yandaki topuzlar (başı belirgin genişletir)
        bas.add(kure(4.6, acik(sac, 0.25), yon * 25, 42, 5));        // topuz parıltısı
        bas.add(kutu(8, 18, 38, sac, yon * 21, 29, 0));              // yan saç
      }
      bas.add(konturla(kutu(40, 22, 9, sac, 0, 22, -18), 1.04));     // arka saç
      for (const [x, y, w, h] of [[-13, 33, 9, 9], [-3, 32, 11, 10], [7, 33, 9, 9]]) {
        bas.add(kutu(w, h, 5, sac, x, y, 19.8));                     // kahküller
      }
    },
    silah() { return raniSilahKur(); },
  },
  beti: {
    bacakRenk: (r) => r.legs, // mor pantolon
    botRenk: "#4c1d95", tabanRenk: "#7c3aed",
    govde(govde, r) {
      govde.add(kutu(16, 14, 1.8, acik(r.body, 0.4), 0, 16, 8.4));   // üst
      govde.add(kutu(22, 4, 2, acik(r.body, 0.6), 0, 27, 8.3));      // yaka
      const kalpRenk = "#f472b6";                                    // göğüste küçük kalp
      for (const yon of [-1, 1]) {
        const k = kutu(5, 5, 1.4, kalpRenk, yon * 2.6, 18, 8.7);
        k.rotation.z = Math.PI / 4;
        govde.add(k);
      }
      const uc = koni(3.2, 5, kalpRenk, 0, 14.5, 8.7);
      uc.rotation.x = Math.PI;
      govde.add(uc);
    },
    sac(bas, r) {
      const sac = r.hair;
      bas.add(konturla(kutu(44, 12, 42, sac, 0, 37, 0)));            // tepe
      for (const yon of [-1, 1]) {
        bas.add(konturla(kutu(8, 26, 40, sac, yon * 21, 26, 0), 1.04)); // uzun yan saç
        for (let i = 0; i < 4; i++) {                                // dalgalı tutamlar
          const t = kutu(9, 8, 10, i % 2 ? koyu(sac, 0.08) : sac, yon * (21 + (i % 2 ? 2 : -2)), 14 - i * 6, -6);
          t.rotation.z = yon * (i % 2 ? 0.25 : -0.2);
          bas.add(t);
        }
      }
      bas.add(konturla(kutu(40, 26, 9, sac, 0, 20, -18), 1.04));     // arka saç
      for (const [x, y, w, h] of [[-13, 33, 10, 10], [-2, 32, 11, 11], [8, 33, 9, 10]]) {
        bas.add(kutu(w, h, 5, sac, x, y, 19.8));                     // kahküller
      }
      // Lolipop gibi sarmal çizgili bere (saç rengi + beyaz)
      const bere = grup(0, 44, 0);
      bere.rotation.z = -0.16;
      bere.add(konturla(silindir(17, 18, 7, sac, 0, 0, 0), 1.04));
      for (let i = 0; i < 8; i++) {
        const b = kutu(3, 1.6, 32, i % 2 ? "#ffffff" : acik(sac, 0.15), 0, 3.6, 0);
        b.rotation.y = i * Math.PI / 8;
        bere.add(b);
      }
      bere.add(kure(3, sac, 0, 5, 0));                               // tepedeki düğme
      bas.add(bere);
    },
    silah(r) { return betiSilahKur(r); },
  },
  // ---- 3D-2c: Fanatik, Silsen, Serçin ----
  fanatik: {
    bacakRenk: (r) => r.body,
    bot: false,
    ayakRenk: (r) => r.skin, // yalınayak
    govde(govde, r) {
      const gi = r.body;
      for (const yon of [-1, 1]) {                                    // karate gi yakası (V)
        const p = kutu(6, 26, 2.2, acik(r.body, 0.14), yon * 6, 16, 8.4);
        p.rotation.z = yon * 0.22;
        govde.add(p);
      }
      govde.add(kutu(20, 3, 2, koyu(gi, 0.18), 0, 27, 8.3));          // yaka bandı
      govde.add(kutu(28, 5, 17, "#0a0a0a", 0, 1, 0));                 // siyah kuşak
      const dugum = kutu(7, 7, 2.4, "#0a0a0a", 0, 1, 8.6);            // kuşak düğümü
      dugum.rotation.z = 0.4;
      govde.add(dugum);
      govde.add(kutu(3, 10, 1.8, "#0a0a0a", -5, -5, 8.4));            // kuşak uçları
      govde.add(kutu(3, 9, 1.8, "#0a0a0a", -8, -4, 8.2));
    },
    sac(bas, r) {
      const sac = r.hair;
      bas.add(konturla(kutu(42, 12, 40, sac, 0, 37, 0)));             // saç tepesi
      for (const yon of [-1, 1]) bas.add(kutu(6, 14, 38, sac, yon * 20, 30, 0)); // yanlar
      for (const [x, z, egim] of [[-15, 4, 0.25], [-7, 7, -0.15], [0, 9, 0.05], [8, 7, -0.2], [15, 4, 0.3]]) {
        const sivri = koni(4.5, 16, sac, x, 46, z);                   // dikleşen sivri saçlar
        sivri.rotation.z = egim; sivri.rotation.x = z * 0.02;
        bas.add(konturla(sivri, 1.05));
      }
      bas.add(kutu(44, 4.5, 2, "#dc2626", 0, 33, 19.4));              // kırmızı alın bandı
      for (const yon of [-1, 1]) {                                    // arkada iki dalgalı uç
        const ucu = kutu(6, 16, 1.6, "#dc2626", yon * 16, 26, -21);
        ucu.rotation.z = yon * 0.35;
        bas.add(ucu);
        bas.add(kutu(6, 2.4, 1.8, "#7f1d1d", yon * 16, 18.5, -21));
      }
    },
    silah() { return fanatikSilahKur(); },
  },
  silsen: {
    bacakRenk: (r) => koyu(r.body, 0.5), // tayt
    botRenk: "#4a2a10", tabanRenk: "#6b3f1d",
    kolRenk: (r) => acik(r.body, 0.08),
    govde(govde, r) {
      const elbise = r.body;
      const etek = silindir(16, 23, 22, elbise, 0, -9, 0);            // diz boyu genişleyen etek
      govde.add(konturla(etek, 1.04));
      govde.add(kutu(33, 3, 19, acik(elbise, 0.15), 0, -20, 0));      // etek ucu
      govde.add(kutu(30, 4, 18, acik(elbise, 0.28), 0, 1, 0));        // bel kuşağı
      govde.add(kutu(15, 12, 1.8, acik(elbise, 0.22), 0, 18, 8.4));   // göğüs
      govde.add(kutu(21, 4, 2, acik(elbise, 0.4), 0, 27, 8.3));       // yaka
      for (let i = 0; i < 4; i++) govde.add(kutu(3, 3, 1.4, acik(elbise, 0.55), -6 + i * 4, 14, 8.8)); // düğmeler
    },
    sac(bas, r) {
      const sac = r.hair;
      bas.add(konturla(kutu(44, 13, 42, sac, 0, 37, 0)));             // tepe
      for (const yon of [-1, 1]) bas.add(konturla(kutu(8, 34, 42, sac, yon * 21, 23, 0), 1.04)); // uzun yanlar
      bas.add(konturla(kutu(40, 34, 9, sac, 0, 18, -18), 1.04));      // uzun arka
      for (const [x, y, w, h, e] of [[-14, 33, 10, 10, -0.15], [-3, 32, 12, 11, 0.1], [7, 33, 9, 10, 0.18]]) {
        const k = kutu(w, h, 5, sac, x, y, 19.8);
        k.rotation.z = e;
        bas.add(k);                                                   // kahküller
      }
    },
    silah() { return silsenSilahKur(); },
  },
  sercin: {
    bacakRenk: (r) => r.legs, // koyu kahverengi pantolon
    botRenk: "#4a2a10", tabanRenk: "#6b3f1d",
    govde(govde, r, costumeIdx) {
      govde.add(kutu(16, 14, 1.8, acik(r.body, 0.32), 0, 16, 8.4));   // hardal üst
      govde.add(kutu(21, 4, 2, koyu(r.body, 0.22), 0, 27, 8.3));      // yaka
      govde.add(kutu(26, 4.5, 17, "#4a2a10", 0, 1, 0));               // deri kemer
      govde.add(kutu(5, 4, 1.8, "#fbbf24", 0, 1, 8.7));               // kemer tokası
      if (costumeIdx === 1) {                                         // Kanatlı Kedi: sırtta iki küçük beyaz kanat
        for (const yon of [-1, 1]) {
          for (let i = 0; i < 3; i++) {
            const t = kutu(4, 12 - i * 2, 2, "#ffffff", yon * (10 + i * 3), 18 - i * 5, -10 - i * 2);
            t.rotation.z = yon * (0.5 + i * 0.22);
            govde.add(konturla(t, 1.05));
          }
        }
      }
    },
    yuzEk(bas, r, gozler, costumeIdx) {
      const gaga = koni(4.2, 9, "#fb923c", 0, 16, 21);                // küçük turuncu gaga maskesi
      gaga.rotation.x = Math.PI / 2;
      bas.add(konturla(gaga, 1.06));
      bas.add(kutu(13, 5, 2, "#fdba74", 0, 20, 19.4));                // maske bandı
      if (costumeIdx === 1) bas.add(kutu(5, 3, 2, "#f472b6", 0, 24.5, 19.8)); // kedi burnu
    },
    sac(bas, r) {
      const sac = r.hair;
      bas.add(konturla(kutu(44, 13, 42, sac, 0, 38, 0)));             // tepe
      for (const yon of [-1, 1]) bas.add(konturla(kutu(7, 32, 41, sac, yon * 21, 24, 0), 1.04)); // düz uzun yanlar
      bas.add(konturla(kutu(40, 32, 9, sac, 0, 19, -18), 1.04));      // düz uzun arka
      for (const [x, y, w, h] of [[-15, 33, 11, 11], [-5, 32, 12, 12], [5, 32, 11, 12], [14, 33, 9, 10]]) {
        bas.add(kutu(w, h, 5, sac, x, y, 19.8));                      // düz kahküller
      }
    },
    basAksesuar(bas, r, costumeIdx) {
      if (costumeIdx !== 1) return;
      for (const yon of [-1, 1]) {                                    // kedi kulakları
        const kulak = koni(5.5, 11, "#fb923c", yon * 13, 49, 0);
        kulak.rotation.z = yon * -0.18;
        bas.add(konturla(kulak, 1.05));
        bas.add(koni(2.6, 6, "#f9a8d4", yon * 13, 50, 1));
      }
    },
    silah(r) { return sercinSilahKur(r); },
  },
});

// Yardımcı robot (bot): gri metal gövde, iki mavi ışık, dişli ekran yüz, siyah saç tutamı, küçük blaster.
function botIskelet() {
  const metal = "#64748b", acikMetal = "#cbd5e1", koyuMetal = "#334155";
  const kok = grup();
  const kalca = grup(0, 30, 0); kok.add(kalca);
  const govde = grup(); kalca.add(govde);
  govde.add(konturla(kutu(30, 26, 18, metal, 0, 13, 0)));
  govde.add(kutu(16, 14, 1.8, acikMetal, 0, 13, 9.4)); // göğüs paneli
  govde.add(kutu(4, 4, 1.2, "#22d3ee", -4, 13, 10.4, "#22d3ee")); // iki mavi ışık
  govde.add(kutu(4, 4, 1.2, "#22d3ee", 4, 13, 10.4, "#22d3ee"));
  govde.add(kutu(32, 4, 19, koyuMetal, 0, 0, 0));      // bel halkası

  const bas = grup(0, 26, 0); govde.add(bas);
  bas.add(konturla(kutu(38, 34, 34, acikMetal, 0, 19, 0)));
  bas.add(kutu(28, 22, 2.2, "#0f172a", 0, 20, 17.4));  // ekran
  for (const yon of [-1, 1]) {
    bas.add(kutu(7, 8, 1.4, "#22d3ee", yon * 7, 24, 18.8, "#22d3ee")); // mavi gözler
  }
  // Dişli ekran ağzı: beyaz diş sırası + koyu aralıklar
  bas.add(kutu(17, 9, 1.4, "#f8fafc", 0, 13, 18.6));
  for (const x of [-6, -2, 2, 6]) bas.add(kutu(1.4, 9, 1.6, "#0f172a", x, 13, 19.0));
  // Siyah saç tutamı
  const sac = "#27272a";
  bas.add(konturla(kutu(30, 6, 28, sac, 0, 36, -1), 1.05));
  for (const [x, z, egim] of [[-9, -2, 0.4], [0, 2, -0.3], [9, -3, 0.5]]) {
    const t = kutu(8, 9, 8, sac, x, 40, z);
    t.rotation.z = egim;
    bas.add(t);
  }

  const omuzSag = grup(17, 22, 0); govde.add(omuzSag);
  const kolSag = grup(); omuzSag.add(kolSag);
  kolSag.add(konturla(kutu(8, 20, 8, metal, 0, -10, 0), 1.05));
  const elSag = grup(0, -20, 0); kolSag.add(elSag);
  elSag.add(kutu(10, 10, 10, acikMetal, 0, -2, 0));
  const silah = botSilahKur();
  elSag.add(silah.grup);

  const omuzSol = grup(-17, 22, 0); govde.add(omuzSol);
  const kolSol = grup(); omuzSol.add(kolSol);
  kolSol.add(konturla(kutu(8, 20, 8, metal, 0, -10, 0), 1.05));
  const elSol = grup(0, -20, 0); kolSol.add(elSol);
  elSol.add(kutu(10, 10, 10, acikMetal, 0, -2, 0));

  const bacakSag = grup(8, 0, 0); kalca.add(bacakSag);
  bacakSag.add(kutu(9, 22, 10, koyuMetal, 0, -11, 0));
  bacakSag.add(kutu(11, 6, 13, "#1e293b", 0, -24, 1)); // bot ayağı
  const bacakSol = grup(-8, 0, 0); kalca.add(bacakSol);
  bacakSol.add(kutu(9, 22, 10, koyuMetal, 0, -11, 0));
  bacakSol.add(kutu(11, 6, 13, "#1e293b", 0, -24, 1));

  const gozler = [];
  return {
    kok, kalca, govde, bas, gozler, namlu: silah.namlu,
    omuzSag, kolSag, elSag, omuzSol, kolSol, elSol, bacakSag, bacakSol,
  };
}

function rigAl(charKey, costumeIdx, gunKey) {
  const k = `${charKey}|${costumeIdx}|${gunKey || ""}`;
  let rig = rigler.get(k);
  if (!rig) { rig = iskelet(charKey, costumeIdx, gunKey); rigler.set(k, rig); }
  return rig;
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

// Animasyon: yürü/koş bacak salınımı, boş kol, nişan ve geri tepme; eklem açıları ~10/sn ile yumuşatılır.
function canlandir(rig, d, o, dt, simdi) {
  const faz = Math.sin((o.walkPhase || 0) * 12);
  const kos = !!o.kosuyor;
  const yuru = !!o.yuruyor || (o.walkPhase || 0) > 0;
  const rec = Math.max(0, Math.min(1, o.shootRecoil || 0));
  const onizleme = !!o.onizleme; // önizlemeler her zaman nişanda, yavaş bir salınımla
  const yakin = o.charKey === "veryi" || o.charKey === "kent"; // çekiç/hançer: ateşte yay çizerek iner
  const tekme = o.ozel === "tekme"; // Fanatik'in Tornado Tekme gücü
  const sevinc = o.ozel === "sevinc"; // bölüm sonu kutlaması
  d.nisan += ((onizleme || o.nisan || (o.aimRaise || 0) > 0.4 || rec > 0.05 ? 1 : 0) - d.nisan) * (dt > 0 ? 1 - Math.exp(-10 * dt) : 1);
  const salinim = Math.sin(simdi / 1200);
  const hedef = {
    govdeX: (kos ? 0.17 : 0) - 0.08 * rec,
    bacakSagX: kos ? 0.87 * faz : yuru ? 0.52 * faz : 0,
    bacakSolX: kos ? -0.87 * faz : yuru ? -0.52 * faz : 0,
    omuzSolX: (kos ? -0.7 * faz : yuru ? -0.44 * faz : 0) + Math.sin(simdi / 900) * 0.04,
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
  rig.kok.position.y = zipla;
  rig.kok.rotation.y = d.aci + (tekme ? simdi * 0.02 : 0); // tornado: kendi çevresinde hızla döner
  rig.govde.rotation.x = d.govdeX;
  rig.govde.scale.y = 1 + nefes;
  rig.bacakSag.rotation.x = d.bacakSagX;
  rig.bacakSol.rotation.x = d.bacakSolX;
  rig.bacakSag.rotation.z = tekme ? 1.15 : 0; // tekme: bir bacak yana açık
  rig.bacakSol.rotation.z = 0;
  rig.omuzSag.rotation.x = d.omuzSagX;
  rig.omuzSol.rotation.x = d.omuzSolX;
  rig.elSag.rotation.x = d.elSagX;
  // Çekici olan karakterde silah dinlenirken omuzda, nişanda önde: tutuş açısı yumuşak geçer.
  // Dünya açısı istenen silahlarda (Güllu'nun yayı, Kornet'in asası) kol dönüşü telafi edilir.
  if (rig.silahGrup && rig.silahDunya) {
    const istenen = rig.silahDunya.dinlen + (rig.silahDunya.nisan - rig.silahDunya.dinlen) * d.nisan;
    rig.silahGrup.rotation.x = istenen - (rig.omuzSag.rotation.x + rig.elSag.rotation.x);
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
function ekranSinir(kok) {
  const kose = _sinirKose;
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  const isle = () => {
    kose.project(kamera);
    if (kose.x < minX) minX = kose.x; if (kose.x > maxX) maxX = kose.x;
    if (kose.y < minY) minY = kose.y; if (kose.y > maxY) maxY = kose.y;
  };
  kok.traverse((parca) => {
    if (!parca.isMesh || !parca.visible) return;
    const g = parca.geometry;
    const sinir = g.userData.sinir;
    if (sinir) {
      for (let i = 0; i < sinir.length; i += 3) { kose.set(sinir[i], sinir[i + 1], sinir[i + 2]).applyMatrix4(parca.matrixWorld); isle(); }
      return;
    }
    if (!g.boundingBox) g.computeBoundingBox();
    const bb = g.boundingBox;
    if (!bb) return;
    for (const cx of [bb.min.x, bb.max.x]) for (const cy of [bb.min.y, bb.max.y]) for (const cz of [bb.min.z, bb.max.z]) {
      kose.set(cx, cy, cz).applyMatrix4(parca.matrixWorld); isle();
    }
  });
  return { minX, maxX, minY, maxY };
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
let _oyunBakeSay = 0; // oyun karesi içinde (oyunCiz) yapılan pişirme
let _isinmaBakeSay = 0; // ısınma döngüsünün pişirmesi
let _kutuDuzeltSay = 0; // varsayılan kutuyla pişmiş duruşun o anki kutuyla basılması (sınama sayacı)
const ISINMA_BUTCE_MS = 6; // oyun dışında (menü, perde, başlık kartı) kare başına pişirme bütçesi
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
function pisirmeOlc(ms) { _pisirmeTahminMs = _pisirmeTahminMs * 0.8 + Math.max(0, ms) * 0.2; }
let _hafif = false;
let _hafifSeviye = 0;

function dirAl(aci) {
  const ikiPi = Math.PI * 2;
  const t = ((aci % ikiPi) + ikiPi) % ikiPi;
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
    return Math.floor(t / ikiPi * 8) % 8;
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
function onbellekSil(k, v) {
  baytEkle(v, -1); _onbellek.delete(k); _tahliyeSay++;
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
function yakinOnbellek(charKey, costumeIdx, gunKey, dir, poz, kare, boyut) {
  let enIyi = null, enIyiSkor = Infinity;
  for (const s of _onbellek.values()) {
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

function modelPise(charKey, costumeIdx, gunKey, dir, poz, kare, nisan, boyut, sRef, kk, tam) {
  const rig = rigAl(charKey, costumeIdx, gunKey);
  if (aktifRig !== rig) {
    if (aktifRig) sahne.remove(aktifRig.kok);
    sahne.add(rig.kok);
    aktifRig = rig;
  }
  const d = bakeDurum(dir);
  const so = bakeSecenek(charKey, costumeIdx, gunKey, poz, kare, nisan);
  canlandir(rig, d, so, 0, bakeSimdi(poz, kare));
  boyutAyarla(boyut);
  rig.kok.updateMatrixWorld(true);
  kamera.zoom = 1;
  kamera.updateProjectionMatrix();
  kamera.updateMatrixWorld();
  const { minX, maxX, minY, maxY } = ekranSinir(rig.kok);
  const yari = Math.max(Math.abs(minX), Math.abs(maxX), Math.abs(minY), Math.abs(maxY), 1e-3);
  kamera.zoom = Math.min(8, Math.max(0.05, 0.84 / yari));
  kamera.updateProjectionMatrix();
  const z = kamera.zoom;
  const pxX = (vx) => (vx * z + 1) / 2 * boyut;
  const pxY = (vy) => (1 - vy * z) / 2 * boyut;
  const ustPx = pxY(maxY), altPx = pxY(minY);
  const ayak = new THREE.Vector3(); rig.kok.getWorldPosition(ayak); ayak.project(kamera);
  const ayakX = pxX(ayak.x);
  const gorunum = (kk.alt - kk.ust) * sRef * 1.06 * 0.92;
  const olcek = gorunum / Math.max(1, altPx - ustPx);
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
  const s = {
    canvas: cv, charKey, costumeIdx, gunKey: gunKey || "", dir, poz, nisan: !!nisan, kare, boyut,
    ayakX, altPx, ox: sx, oy: sy, w: sw, h: sh,
    namluX0: pxX(m.x) - sx, namluY0: pxY(m.y) - sy,
    olcek, refS: sRef, kkBoy: kk.alt - kk.ust, izH: Math.max(1, altPx - ustPx),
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
    return (dd > 2 ? 1000 : 0) + (g.nisan === !!nisan ? 0 : 100) + dd * 10 + g.pi;
  };
  liste.sort((a, b) => skor(a) - skor(b) || a.kare - b.kare);
  for (const g of liste) _isinmaKuyruk.push(g);
  if (!_isinmaCalisiyor) isinmaDongu();
}

// Oyunda eksik duruş görüldü: o grubun bu yön ±1 ve bu nişan durumundaki bekleyen duruşlarını kuyruğun başına al.
function isinmaOneAl(grup, dir, nisan) {
  if (!_isinmaKuyruk.length) return;
  const on = [], arka = [];
  for (const g of _isinmaKuyruk) {
    const dd = Math.min(Math.abs(g.dir - dir), DIR_SAY - Math.abs(g.dir - dir));
    (g.grup === grup && dd <= 1 && g.nisan === !!nisan ? on : arka).push(g);
  }
  if (!on.length) return;
  _isinmaKuyruk.length = 0;
  for (const g of on) _isinmaKuyruk.push(g);
  for (const g of arka) _isinmaKuyruk.push(g);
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
  while (_isinmaKuyruk.length && son.timeRemaining() >= _pisirmeTahminMs) {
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
        if (!_bostaBekliyor) { _bostaBekliyor = true; requestIdleCallback(bostaPisir); }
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
    } while (disarda && _isinmaKuyruk.length && performance.now() - bas < ISINMA_BUTCE_MS);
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
  if (imza === _menuImza) return;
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
  const bas = (s) => {
    const oran = sRef / s.refS;
    // Isınmada kutu henüz ölçülmemişse varsayılan kutuyla pişirildi: ölçek o anki kutuyla modelPise'ın formülünden,
    // aynı işlem sırasıyla yeniden kurulur (o kutuyla pişirilmiş gibi; kayan nokta farkı örneklemeyi kaydırmasın).
    if (s.kkBoy !== kkBoy) _kutuDuzeltSay++;
    const olcek = (s.kkBoy === kkBoy ? s.olcek : (kkBoy * s.refS * 1.06 * 0.92) / s.izH) * oran;
    const dx = x - s.ayakX * olcek;
    const dy = y + kk.alt * sRef - s.altPx * olcek;
    ctx.drawImage(s.canvas, dx + s.ox * olcek, dy + s.oy * olcek, s.w * olcek, s.h * olcek);
    namluYaz(ctx, d, dx + (s.ox + s.namluX0) * olcek, dy + (s.oy + s.namluY0) * olcek);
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
  const costumeIdx = secenek.costumeIdx || 0;
  const size = Number.isFinite(secenek.size) ? secenek.size : 70;
  const s = size / 100;
  const x = secenek.x || 0, y = secenek.y || 0;
  const kk = (typeof window.karakterKodKutusu === "function" && window.karakterKodKutusu(charKey, costumeIdx))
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
  const { minX, maxX, minY, maxY } = ekranSinir(rig.kok);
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
  const izH = Math.max(1, altPx - ustPx);
  const olcek = gorunum / izH;
  const dx = x - ayakX * olcek;
  const dy = y + kk.alt * s - altPx * olcek;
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
  const mx0 = pxX(m.x) * olcek, my0 = pxY(m.y) * olcek;
  namluYaz(ctx, d, dx + mx0, dy + my0);
  // Önbellek yerleşimi: sonraki (çizilmeyen) karelerde güncel x/y ile yeniden konumlanır.
  d.gBoyut = size; d.gAyakX = ayakX; d.gAltPx = altPx; d.gOlcek = olcek; d.gN = n;
  d.namluX0 = mx0; d.namluY0 = my0;
  d.sonKare = _kareSayac; d.sonAci = d.aci; d.sonDurum = durum; d.sonRender = simdi;
  return true;
}

function namlu(kimlik) {
  const d = durumlar.get(kimlik || "ben");
  return d && d.namluEkran ? { x: d.namluEkran.x, y: d.namluEkran.y } : null;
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
    _yavasPencere.length = 0;
    _hafif = false;
    _hafifSeviye = 0;
    _bostaBekliyor = false;
    _kareUcMs = 0;
    api.hazir = true;
    api.ciz = ciz;
    api.namlu = namlu;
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
    oyunBake: _oyunBakeSay, isinmaBake: _isinmaBakeSay, tahliye: _tahliyeSay, onbellekSinir: onbellekSiniri(), kutuDuzelt: _kutuDuzeltSay }),
  _test: {
    ilkOyunCiz: (ms) => { _ilkOyunCizMs = Number(ms) || 0; },
    // Modelin parça ve üçgen sayısı (kontur kabukları dahil); başarım karşılaştırması için.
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
  api.destek = () => hazir && !kapali;
  window.dispatchEvent(new Event("uc-avci-hazir"));
  menuIsinma(); // seçili avcı ve bot menüde ısınır
} catch (_) {
  hazir = false;
  window.UcAvci = { hazir: false, ciz: () => false, namlu: () => null, destek: () => false, kapat: () => {}, sureEkle: () => {}, kareBitti: () => {}, ayar: _yavasAyar, _test: { ilkOyunCiz: () => {} } };
}

