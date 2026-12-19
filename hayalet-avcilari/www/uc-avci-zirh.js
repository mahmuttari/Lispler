// Hayalet Avcıları AZR2: giyili avcı zırhı 3B modelde (kodla kurulan parçalar; kurucu: uc-avci.js avciGlbIskelet).
// Zırh avcının kendi gövde ağının (m_govde) gövde kemiği çerçevesindeki kutusuna göre ölçülerek kurulur: gövde kabuğu kutunun
// %8 dışında, üst (boyun) ve alt ağzı açık, boyu kutunun boyu; omuzluklar omuz kemiklerine bağlı (kolla döner), boyu kol ağının
// kalınlığından. Parçalar uc-ulke-aksesuar.js gibi yapi() ile tek birleşik ağ + kontur olur. Veri: avci-zirh-veri.js
// (tanim.govde, omuz, malzeme, renk [ana, ikinci, kenar], amblem, parilti). Rastgelelik yok.

// AZR3: nadir zırhların Meshy modelleri (model/azirh-<id>.glb): kimlik -> dosya adı kökü. Tabloda olmayan zırh kodla kurulur
export const AVCI_ZIRH_GLB = {};
for (const a of ["kinkin", "veryi", "kornet", "mark", "kent", "ponko", "gul", "rani", "beti", "fanatik", "silsen", "sercin"]) {
  for (const n of ["09", "10"]) AVCI_ZIRH_GLB[`${a}-${n}`] = `azirh-${a}-${n}`;
}

const SISIR = 1.08;  // kabuğun gövde kutusuna oranı (x ve z)
const UST = 0.9;     // kabuğun üst ağzı alt ağzına göre (omuz altına doğru daralır)
const KONTUR = 0.5;  // kontur kabuğu kalınlığı (birim)
// Malzemenin hafif parıltısı: [ışıma rengi, şiddeti]; kumaş ve ahşap mat kalır
const PARLAMA = { deri: ["#3a2a1a", 0.22], celik: ["#5b6675", 0.38], altin: ["#8a6000", 0.5], kristal: ["#7fb8d8", 0.5], seker: ["#ffffff", 0.16] };
// AZR3: GLB zırhın gövde kutusuna göre ölçüsü ve yeri (AZR3b: derinlik ve z yeri göğüs bandından)
const GLB_GEN = 1.34; // genişlik (omuzluklar gövdeden taşar)
const GLB_BOY = 1.04; // boy
const GLB_DER = 1.22; // derinlik: göğüs bandı derinliğinin (ön − arka) bu katı; genişlik ölçeğinin en az 0,75 katı
const GLB_DER_ORAN = 0.7; // AZR3b: zırhın son derinlik/genişlik oranı tavanı (yassı modeller açılabilsin; olağanlarda tavan 1,4 × genişlik ölçeği)
const GLB_PAY = 0.06; // AZR3b: zırh önü göğüs bandı önünün en az (gövde genişliği × bu, en az 1 birim) önünde
const GLB_ALT = 0.05; // alt kenar gövde kutusu altının (boy × bu) kadar altında

// AZR3: tembel GLB yükleyici. Şablon kimlik başına bir kez yüklenir; malzeme ve geometrisi bütün klonlarca paylaşılır (dispose edilmez)
const _glbSablon = new Map();   // kimlik -> { kok, kutu } | null (yüklenemedi: kod yedeği, bir daha denenmez)
const _glbBekleyen = new Map(); // kimlik -> Promise (hiç reddedilmez)
let _glbBag = null;             // kurucu bağımlılıkları (THREE, rampa, kontur, hazir)
let _glbYukleyici = null;
const glbVar = (id) => typeof id === "string" && Object.prototype.hasOwnProperty.call(AVCI_ZIRH_GLB, id) && typeof AVCI_ZIRH_GLB[id] === "string";
// Zırh tanımında parıltı var mı (avci-zirh.js klasik betik)
function glbParilti(id) {
  try {
    const f = typeof window !== "undefined" ? window.avciZirhTanim : null;
    const tn = typeof f === "function" ? f(id) : null;
    return !!(tn && tn.parilti);
  } catch (_) { return false; }
}
// Şablonu bir kez hazırlar: dokulu malzeme toon olur (parıltılıda hafif ışıma), "kontur" kurucunun kontur malzemesi olur; kutu saklanır
function glbSablonKur(sahne, parilti) {
  const { THREE, rampa, kontur } = _glbBag;
  const donusum = new Map(); // kaynak malzeme -> toon (aynı malzemeli ağlar tek malzeme paylaşır)
  let km = null;
  sahne.traverse((n) => {
    if (!n.isMesh) return;
    const m = Array.isArray(n.material) ? n.material[0] : n.material;
    if (m && m.name === "kontur") {
      if (!km && kontur) km = kontur();
      n.userData.malAd = "kontur";
      if (km) n.material = km; else n.visible = false; // kontur malzemesi verilmediyse kabuk gizli
      return;
    }
    let t = donusum.get(m);
    if (!t) {
      const harita = m && m.map ? m.map : null;
      t = new THREE.MeshToonMaterial({ color: 0xffffff, map: harita, gradientMap: rampa() });
      if (!harita && m && m.color) t.color.copy(m.color);
      if (parilti && harita) { t.emissive = new THREE.Color(0xffffff); t.emissiveMap = harita; t.emissiveIntensity = 0.18; }
      t.userData.zirhGlb = true;
      donusum.set(m, t);
    }
    n.material = t;
  });
  sahne.updateMatrixWorld(true);
  // Kutu sahne çerçevesinde (klonun yerel çerçevesi), kontur kabuğu hariç
  let kutu = kemikKutusu(THREE, new THREE.Object3D(), sahne, (n) => n.userData.malAd !== "kontur");
  if (kutu.isEmpty()) kutu = new THREE.Box3().setFromObject(sahne);
  if (kutu.isEmpty()) return null;
  return { kok: sahne, kutu };
}
function glbYukle(id, parilti) {
  const ad = AVCI_ZIRH_GLB[id];
  const pr = parilti === undefined ? glbParilti(id) : !!parilti;
  const p = (typeof ad === "string" && /^[a-z0-9-]{1,60}$/.test(ad) ? import("./lib/GLTFLoader.js") : Promise.reject(new Error("ad")))
    .then(({ GLTFLoader }) => {
      if (!_glbYukleyici) _glbYukleyici = new GLTFLoader();
      // Deneme paketi: GLB window.MODEL_PAKET içinde gömülü glTF JSON olabilir; yoksa dosya istenir
      const paket = typeof window !== "undefined" && window.MODEL_PAKET ? window.MODEL_PAKET[ad] : null;
      return new Promise((coz, red) => (paket ? _glbYukleyici.parse(JSON.stringify(paket), "", coz, red)
        : _glbYukleyici.load(`./model/${ad}.glb`, coz, undefined, red)));
    })
    .then((gltf) => { _glbSablon.set(id, glbSablonKur(gltf.scene, pr)); })
    .catch(() => { _glbSablon.set(id, null); }) // kod yedeği kalır
    .then(() => {
      const h = _glbBag && _glbBag.hazir;
      if (_glbSablon.get(id) && h) { try { h(id); } catch (_) { /* sessiz */ } }
    });
  _glbBekleyen.set(id, p);
}
// Yüklüyse şablon; değilse yükleme bir kez başlar ve null döner
export function zirhGlbAl(id, parilti) {
  if (!glbVar(id)) return null;
  if (_glbSablon.has(id)) return _glbSablon.get(id);
  if (!_glbBekleyen.has(id) && _glbBag) glbYukle(id, parilti);
  return null;
}
export function zirhGlbDurum(id) {
  if (_glbSablon.has(id)) return _glbSablon.get(id) ? "hazir" : "hata";
  return _glbBekleyen.has(id) ? "yukleniyor" : "yok";
}
// Yükleme sözü (başlamadıysa başlatır); tabloda yoksa çözülmüş söz
export function zirhGlbBekle(id) {
  if (!_glbBekleyen.has(id) && !_glbSablon.has(id) && glbVar(id) && _glbBag) glbYukle(id);
  return _glbBekleyen.get(id) || Promise.resolve();
}

// Düğüm (ya da bir atası, kemiğe kadar) adlar listesindeyse true
function adiAltinda(n, kemik, adlar) {
  for (let p = n; p && p !== kemik; p = p.parent) if (adlar.includes(p.name)) return true;
  return false;
}
// kok altındaki ağların kemik çerçevesindeki kutusu (secici verilirse yalnız kabul ettikleri); dünya matrisleri güncel olmalı
export function kemikKutusu(THREE, kemik, kok, secici) {
  const kutu = new THREE.Box3(), inv = new THREE.Matrix4().copy(kemik.matrixWorld).invert();
  const m = new THREE.Matrix4(), v = new THREE.Vector3();
  kok.traverse((n) => {
    if (!n.isMesh || !n.geometry || (secici && !secici(n))) return;
    const g = n.geometry;
    if (!g.boundingBox) g.computeBoundingBox();
    const b = g.boundingBox;
    if (!b || b.isEmpty()) return;
    m.multiplyMatrices(inv, n.matrixWorld);
    for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) kutu.expandByPoint(v.set(x, y, z).applyMatrix4(m));
  });
  return kutu;
}
// Avcının gövde ağının (m_govde) gövde kemiğindeki kutusu; ad yoksa gövdenin doğrudan ağları, o da yoksa yedek kutu
export function govdeKutusu(THREE, rig) {
  rig.kok.updateMatrixWorld(true);
  const g = rig.govde;
  let k = kemikKutusu(THREE, g, g, (n) => adiAltinda(n, g, ["m_govde"]));
  if (k.isEmpty()) k = kemikKutusu(THREE, g, g, (n) => n.parent === g && n.userData.malAd !== "kontur" && !/^(kontur|avci_zirh|ulke_)/.test(n.name));
  if (k.isEmpty()) k.set(new THREE.Vector3(-12, 0, -8), new THREE.Vector3(12, 20, 8)); // yedek: gövde ağı bulunamadı
  // Üst sınır omuz çizgisi (+ boyun %15): gövde ağı başı da kapsayan top biçimli avcıda (Kornet) kabuk başı sarmasın.
  // Olağan avcılarda omuz eklemi gövdenin tepesinde olduğundan kutu değişmez; en az %40 boy kalır.
  const v = new THREE.Vector3(); let oy = 0, n = 0;
  for (const o of [rig.omuzSag, rig.omuzSol]) if (o) { o.getWorldPosition(v); g.worldToLocal(v); oy += v.y; n++; }
  if (n) {
    const h = k.max.y - k.min.y, sinir = oy / n + 0.15 * h;
    if (sinir < k.max.y && sinir > k.min.y + 0.4 * h) k.max.y = sinir;
  }
  return k;
}
// AZR3b: göğüs bandı. Gövde ağının (m_govde; yoksa govdeKutusu'nun yedek ağları) köşeleri gövde kemiği çerçevesine alınır,
// y'si kutu boyunun %30–%85'i arasındakilerin z'lerinin %98'lik (on) ve %2'lik (arka) değeri döner. 20 köşeden azsa kutunun z sınırları
export function govdeBandi(THREE, rig, k) {
  const yedek = { on: k.max.z, arka: k.min.z };
  const g = rig && rig.govde;
  if (!g || !Number.isFinite(k.min.y) || !Number.isFinite(k.max.y)) return yedek;
  if (rig.kok) rig.kok.updateMatrixWorld(true);
  // Ağ seçimi: önce adı m_govde olan, sonra m_govde altındaki, en son gövdenin doğrudan ağları
  let agl = [];
  g.traverse((n) => { if (n.isMesh && n.geometry && n.name === "m_govde") agl.push(n); });
  if (!agl.length) g.traverse((n) => { if (n.isMesh && n.geometry && adiAltinda(n, g, ["m_govde"])) agl.push(n); });
  if (!agl.length) g.traverse((n) => { if (n.isMesh && n.geometry && n.parent === g && n.userData.malAd !== "kontur" && !/^(kontur|avci_zirh|ulke_)/.test(n.name)) agl.push(n); });
  const h = k.max.y - k.min.y, ya = k.min.y + 0.3 * h, yu = k.min.y + 0.85 * h;
  const inv = new THREE.Matrix4().copy(g.matrixWorld).invert(), M = new THREE.Matrix4(), v = new THREE.Vector3();
  const zs = [];
  for (const a of agl) {
    const pos = a.geometry.attributes && a.geometry.attributes.position;
    if (!pos) continue;
    M.multiplyMatrices(inv, a.matrixWorld);
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(M);
      if (v.y >= ya && v.y <= yu && Number.isFinite(v.z)) zs.push(v.z); // yalnız göğüs bandı
    }
  }
  if (zs.length < 20) return yedek;
  zs.sort((a, b) => a - b);
  const n = zs.length, yuzde = (q) => zs[Math.min(n - 1, Math.max(0, Math.floor(q * n)))];
  return { on: yuzde(0.98), arka: yuzde(0.02) };
}
// Zırh ağlarını iskeletten söker; birleşik geometriler ve zırhın kendi malzemeleri bırakılır (paylaşılan kontur malzemesi kalır)
export function zirhBirak(rig) {
  if (!rig || !rig.kok) return;
  const parcalar = [], mal = new Set();
  rig.kok.traverse((n) => { if (/^avci_zirh/.test(n.name)) parcalar.push(n); });
  for (const p of parcalar) {
    // AZR3: GLB zırhın ağları şablonla paylaşılır: yalnız grup sökülür
    if (!p.userData.glb) p.traverse((m) => {
      if (!m.isMesh) return;
      if (m.geometry) m.geometry.dispose();
      if (m.material && m.material.userData && m.material.userData.zirh) mal.add(m.material);
    });
    if (p.parent) p.parent.remove(p);
  }
  for (const m of mal) m.dispose();
  rig.zirh = "";
}

export function avciZirhKurucu({ yapi, YG, THREE, rampa, kontur, hazir }) {
  // AZR3: GLB yükleyicinin bağımlılıkları (kontur ve hazir isteğe bağlı)
  _glbBag = { THREE, rampa, kontur: typeof kontur === "function" ? kontur : null, hazir: typeof hazir === "function" ? hazir : null };
  // Birim taban geometrileri (ölçek parça matrisinden); önbellekte kalır, dispose edilmez (birleşik ağ ayrı geometridir)
  const GEO = new Map();
  const geo = (ad, kur) => { let g = GEO.get(ad); if (!g) { g = kur(); GEO.set(ad, g); } return g; };
  const kabuk = () => geo("kabuk", () => new THREE.CylinderGeometry(UST, 1, 1, 28, 3, true));
  const halka = () => geo("halka", () => new THREE.TorusGeometry(1, 0.035, 6, 32));
  const yarimKure = () => geo("yk", () => new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2));
  const disk = () => geo("disk", () => new THREE.CylinderGeometry(1, 1, 1, 14));
  const kutu = () => geo("kutu", () => new THREE.BoxGeometry(1, 1, 1));
  const kure = () => YG.kure(10, 6);
  const koni = () => YG.koni(10);
  const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _y = new THREE.Vector3(0, 1, 0), _x = new THREE.Vector3(1, 0, 0);
  // Yüzeye yatık parça matrisi: önce x ekseninde egim, sonra y ekseninde a (yüzey normalinin yönü; 0 = ön, +Z)
  const dik = (p, a, egim, s) => new THREE.Matrix4().compose(new THREE.Vector3(p[0], p[1], p[2]),
    _q.setFromAxisAngle(_y, a).multiply(_q2.setFromAxisAngle(_x, egim)), new THREE.Vector3(s[0], s[1], s[2]));

  // Amblem biçimleri (birim boy ~1, y yukarı); ekstrüzyonla kabartma
  const daire = (x, y, r) => { const s = new THREE.Shape(); s.absarc(x, y, r, 0, Math.PI * 2, false); return s; };
  const noktalar = (l) => { const s = new THREE.Shape(); l.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath(); return s; };
  const cokgen = (n, rf) => noktalar(Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2, r = rf(i, a); return [Math.sin(a) * r, Math.cos(a) * r]; }));
  const egri = (f) => noktalar(Array.from({ length: 28 }, (_, i) => f(i / 28 * Math.PI * 2)));
  const SEKIL = {
    yildiz: () => [cokgen(10, (i) => (i % 2 ? 0.45 : 1))],
    cicek: () => [cokgen(40, (i, a) => 0.62 + 0.38 * Math.abs(Math.cos(a * 2.5)))],
    kalkan: () => [noktalar([[-0.8, 0.9], [0.8, 0.9], [0.8, 0.1], [0, -1], [-0.8, 0.1]])],
    simsek: () => [noktalar([[0.25, 1], [-0.6, -0.05], [-0.05, -0.05], [-0.3, -1], [0.6, 0.2], [0.05, 0.2]])],
    pence: () => [daire(0, -0.35, 0.5), daire(-0.55, 0.3, 0.22), daire(0, 0.55, 0.22), daire(0.55, 0.3, 0.22)],
    seker: () => [daire(0, 0, 0.55), noktalar([[0.5, 0], [1, 0.4], [1, -0.4]]), noktalar([[-0.5, 0], [-1, -0.4], [-1, 0.4]])],
    kalp: () => { const s = new THREE.Shape(); s.moveTo(0, -0.9); s.bezierCurveTo(-1.3, 0, -0.8, 1.05, 0, 0.45); s.bezierCurveTo(0.8, 1.05, 1.3, 0, 0, -0.9); return [s]; },
    damla: () => [egri((t) => [0.7 * Math.sin(t) * Math.sin(t / 2), 0.95 * Math.cos(t)])],
    alev: () => [egri((t) => [0.75 * Math.sin(t) * Math.sin(t / 2) * (1 + 0.18 * Math.sin(3 * t)), Math.cos(t)])],
    yaprak: () => [egri((t) => [0.5 * Math.sin(t) * Math.abs(Math.sin(t)), Math.cos(t)])],
    ay: () => { const s = new THREE.Shape(); s.absarc(0, 0, 1, 0.9, Math.PI * 2 - 0.9, false); s.absarc(0.45, 0, 0.85, Math.PI * 2 - 1.37, 1.37, true); return [s]; },
  };
  const amblemGeo = (tur) => (SEKIL[tur] ? geo("a|" + tur, () => {
    const g = new THREE.ExtrudeGeometry(SEKIL[tur](), { depth: 0.35, bevelEnabled: false, curveSegments: 10 });
    g.translate(0, 0, -0.175);
    g.computeVertexNormals();
    return g;
  }) : null);

  // Malzeme: avcılarla aynı toon modeli (köşe renkli); türüne göre hafif ışıma, kristal yarı saydam
  const malzemeKur = (tur) => {
    const m = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: rampa() });
    const p = PARLAMA[tur];
    if (p) { m.emissive = new THREE.Color(p[0]); m.emissiveIntensity = p[1]; }
    if (tur === "kristal") { m.transparent = true; m.opacity = 0.84; }
    m.userData.zirh = true;
    return m;
  };
  const isikMalzemeKur = () => { const m = new THREE.MeshBasicMaterial({ vertexColors: true }); m.userData.zirh = true; return m; };
  const renkSec = (v, y) => (typeof v === "string" && /^#[0-9a-fA-F]{6}$/.test(v) ? v : y);

  // Gövde zırhı: kabuk + kenar şeritleri + biçime göre ayrıntı + amblem (+ parıltı)
  function govdeKur(rig, tn, R, malz) {
    const k = govdeKutusu(THREE, rig);
    const cx = (k.min.x + k.max.x) / 2, cz = (k.min.z + k.max.z) / 2, y0 = k.min.y, h = Math.max(1, k.max.y - k.min.y);
    const Rx = Math.max(1, (k.max.x - k.min.x) / 2) * SISIR, Rz = Math.max(1, (k.max.z - k.min.z) / 2) * SISIR;
    const m = Math.min(Rx, h), egim = Math.atan((1 - UST) * Rz / h);
    // Kabuk yüzeyinde nokta: a açısı (0 ön), t yükseklik oranı (0 alt, 1 üst), d dışa pay
    const yer = (a, t, d = 0) => { const f = 1 + (UST - 1) * t; return [cx + (Rx * f + d) * Math.sin(a), y0 + h * t, cz + (Rz * f + d) * Math.cos(a)]; };
    const Y = yapi(), I = tn.parilti || tn.malzeme === "kristal" ? yapi() : null;
    let isik = 0;
    Y.ekle(kabuk(), R.ana, cx, y0 + h / 2, cz, { s: [Rx, h, Rz] });
    for (const t of [0.03, 0.97]) { // kenar şeritleri (parıltılı ve kristal zırhta ışır)
      const f = (1 + (UST - 1) * t) * 1.015;
      (I || Y).ekle(halka(), R.kenar, cx, y0 + h * t, cz, { s: [Rx * f, Rz * f, (Rx + Rz) / 2], r: [Math.PI / 2, 0, 0], kontur: I ? 0 : 1 });
      if (I) isik++;
    }
    const tip = tn.govde;
    if (tip === "plaka") {
      Y.ekle(yarimKure(), R.ana, cx, y0 + h * 0.6, cz + Rz * 0.6, { s: [Rx * 0.72, Rz * 0.42, h * 0.3], r: [Math.PI / 2, 0, 0] }); // göğüs kabuğu
      Y.ekle(kutu(), R.ikinci, ...yer(Math.PI, 0.5, 0.15), { s: [Rx * 0.07, h * 0.9, 0.6], r: [egim, Math.PI, 0] }); // sırt çizgisi
      for (const a of [-1, 1]) for (const t of [0.3, 0.6, 0.88]) Y.ekle(kure(), R.ikinci, ...yer(a, t, 0.1), { s: m * 0.045, kontur: 0.6 }); // perçin
    } else if (tip === "pullu") {
      const pr = m * 0.17;
      [0.24, 0.47, 0.7].forEach((t, i) => {
        for (let j = -2; j <= 2; j++) for (const taban of [0, Math.PI]) {
          const a = taban + j * 0.42 + (i % 2) * 0.21;
          Y.ekle(disk(), R.ikinci, 0, 0, 0, { m: dik(yer(a, t, pr * 0.06), a, Math.PI / 2 - 0.25, [pr, pr * 0.14, pr]), kontur: 0.5 });
        }
      });
    } else if (tip === "kapitone") { // dolgulu dikiş baklavaları
      for (const taban of [0, Math.PI]) for (const t of [0.33, 0.66]) for (const j of [-1, 0, 1]) for (const sg of [-1, 1]) {
        const a = taban + j * 0.55;
        Y.ekle(kutu(), R.ikinci, ...yer(a, t, 0.05), { s: [h * 0.3, Math.max(0.25, Rx * 0.03), 0.3], r: [0, a, sg * Math.PI / 4], kontur: 0.4 });
      }
    } else { // yelek: önü ortadan açık (kenar şeridi), arka dikiş, düğmeler
      Y.ekle(kutu(), R.kenar, ...yer(0, 0.5, 0.15), { s: [Rx * 0.09, h * 0.92, 0.6], r: [-egim, 0, 0] });
      Y.ekle(kutu(), R.kenar, ...yer(Math.PI, 0.5, 0.15), { s: [Rx * 0.06, h * 0.92, 0.6], r: [egim, Math.PI, 0] });
      for (const t of [0.3, 0.55, 0.8]) Y.ekle(kure(), R.ikinci, ...yer(0.16, t, 0.2), { s: m * 0.05, kontur: 0.6 });
    }
    const ag = amblemGeo(tn.amblem);
    if (ag) {
      const A = m * 0.2;
      const p = tip === "plaka" ? [cx, y0 + h * 0.62, cz + Rz * 1.0] : yer(0, 0.64, 0.2);
      Y.ekle(ag, R.kenar, p[0], p[1], p[2] + A * 0.05, { s: [A, A, A * 0.5], kontur: 0.5 });
    }
    if (tn.parilti && I) { // nadir: kenarda küçük yıldız parıltıları (durağan)
      const S = m * 0.08;
      for (const [a, t] of [[-0.9, 0.85], [0.9, 0.85], [-1.6, 0.25], [1.6, 0.25], [Math.PI, 0.75]]) {
        const p = yer(a, t, S * 0.5);
        I.ekle(kure(), "#fffbe6", ...p, { s: [S, S * 0.22, S * 0.22], r: [0, a, Math.PI / 4], kontur: 0 });
        I.ekle(kure(), "#fffbe6", ...p, { s: [S, S * 0.22, S * 0.22], r: [0, a, -Math.PI / 4], kontur: 0 });
        I.ekle(kure(), "#ffffff", ...p, { s: S * 0.3, kontur: 0 });
        isik += 3;
      }
    }
    Y.bitir(rig.govde, KONTUR, malz).name = "avci_zirh_govde";
    if (I && isik) I.bitir(rig.govde, KONTUR, isikMalzemeKur()).name = "avci_zirh_isik";
  }

  // Omuzluk: omuz kemiğine bağlı; boy kol ağının kalınlığından, yer kol kutusunun omuz eklemine en yakın noktası
  function omuzlukKur(rig, omuz, ek, tur, R, malz) {
    const k = kemikKutusu(THREE, omuz, omuz, (n) => adiAltinda(n, omuz, ["m_omuz" + ek, "m_kol" + ek]));
    let r, c;
    if (k.isEmpty()) { const g = govdeKutusu(THREE, rig); r = Math.max(1, (g.max.x - g.min.x) * 0.16); c = new THREE.Vector3(); }
    else {
      const s = [k.max.x - k.min.x, k.max.y - k.min.y, k.max.z - k.min.z].sort((a, b) => a - b);
      r = Math.max(1, (s[0] + s[1]) * 0.34);
      c = k.clampPoint(new THREE.Vector3(), new THREE.Vector3());
    }
    const yon = Math.sign(omuz.position.x) || (ek === "Sag" ? 1 : -1); // dışa (karakterin sağı +X)
    const px = c.x + yon * r * 0.1, py = c.y + r * 0.15, pz = c.z;
    const Y = yapi();
    if (tur === "katmanli") { // üst üste 3 levha, kola doğru iner
      for (let i = 0; i < 3; i++) {
        const f = 1 - i * 0.17;
        Y.ekle(yarimKure(), i % 2 ? R.kenar : R.ana, px + yon * i * r * 0.12, py - i * r * 0.32, pz, { s: [r * f, r * 0.55 * f, r * f], r: [0, 0, -yon * 0.35] });
      }
    } else {
      Y.ekle(yarimKure(), R.ana, px, py, pz, { s: [r, r * 0.75, r], r: [0, 0, -yon * 0.25] });
      Y.ekle(halka(), R.kenar, px, py, pz, { s: [r * 1.02, r * 1.02, r], r: [Math.PI / 2, 0, 0] });
      if (tur === "sivri") { // küçük, yumuşak uçlu koni
        Y.ekle(koni(), R.ikinci, px + yon * r * 0.15, py + r * 0.95, pz, { s: [r * 0.24, r * 0.55, r * 0.24], r: [0, 0, -yon * 0.3] });
        Y.ekle(kure(), R.ikinci, px + yon * r * 0.28, py + r * 1.22, pz, { s: r * 0.09, kontur: 0.5 });
      }
    }
    Y.bitir(omuz, KONTUR, malz).name = "avci_zirh_omuz" + ek;
  }

  // AZR3: GLB zırh (gövde + omuzluklar tek parça) gövde kemiğine; genişlik ve boy gövde kutusundan.
  // AZR3b: derinlik ve z yeri göğüs bandından; önü göğsün önüne dayanır (sırt çantası / pelerinli avcıda gömülmesin)
  function glbTak(rig, s) {
    const k = govdeKutusu(THREE, rig), B = s.kutu;
    const kg = Math.max(1, k.max.x - k.min.x), kb = Math.max(1, k.max.y - k.min.y);
    const bg = Math.max(1e-3, B.max.x - B.min.x), bb = Math.max(1e-3, B.max.y - B.min.y), bd = Math.max(1e-3, B.max.z - B.min.z);
    const sx = kg * GLB_GEN / bg, sy = kb * GLB_BOY / bb;
    const bant = govdeBandi(THREE, rig, k);
    const kdB = Math.max(1, bant.on - bant.arka);
    // Derinlik bant derinliğinden; tavan olağan modelde 1,4 × sx, yassı modelde son oran GLB_DER_ORAN'a dek açılır
    const sz = Math.min(sx * Math.max(1.4, GLB_DER_ORAN * bg / bd), Math.max(0.75 * sx, kdB * GLB_DER / bd));
    if (![sx, sy, sz, bant.on, bant.arka].every(Number.isFinite)) return null;
    // z: önce zırh ortası bant ortasına; önü (bant ön + pay)'dan gerideyse öne itilir (geri çekilmez)
    let pz = (bant.on + bant.arka) / 2 - (B.min.z + B.max.z) / 2 * sz;
    const pay = Math.max(1, GLB_PAY * (k.max.x - k.min.x));
    if (pz + B.max.z * sz < bant.on + pay) pz = bant.on + pay - B.max.z * sz;
    if (!Number.isFinite(pz)) return null;
    const g = new THREE.Group();
    g.name = "avci_zirh_govde";
    g.userData.glb = true;
    g.userData.bant = { on: bant.on, arka: bant.arka }; // bilgi (sınama ve ince ayar için)
    g.add(s.kok.clone(true)); // geometri ve malzeme paylaşılır
    g.scale.set(sx, sy, sz);
    g.position.set((k.min.x + k.max.x) / 2 - (B.min.x + B.max.x) / 2 * sx, k.min.y - kb * GLB_ALT - B.min.y * sy, pz);
    rig.govde.add(g);
    return g;
  }

  function zirhGiydir(rig, tanim) {
    if (!rig || !rig.kok || !rig.govde || !tanim || typeof tanim.id !== "string") return false;
    if (AVCI_ZIRH_GLB[tanim.id]) {
      // AZR3: Meshy modeli yüklüyse o takılır; değilse yükleme başlar ve kod yedeği kurulur (GLB gelince hazir() iskeleti yeniletir)
      const s = zirhGlbAl(tanim.id, !!tanim.parilti);
      if (s) {
        let g = null;
        try { rig.kok.updateMatrixWorld(true); g = glbTak(rig, s); } catch (_) { g = null; }
        if (g) { rig.zirh = tanim.id; return true; }
      }
    }
    rig.kok.updateMatrixWorld(true);
    const rk = Array.isArray(tanim.renk) ? tanim.renk : [];
    const ana = renkSec(rk[0], "#64748b"), ikinci = renkSec(rk[1], ana);
    const R = { ana, ikinci, kenar: renkSec(rk[2], ikinci) };
    const malz = malzemeKur(tanim.malzeme);
    govdeKur(rig, tanim, R, malz);
    if (tanim.omuz && tanim.omuz !== "yok") {
      for (const [omuz, ek] of [[rig.omuzSag, "Sag"], [rig.omuzSol, "Sol"]]) if (omuz) omuzlukKur(rig, omuz, ek, tanim.omuz, R, malz);
    }
    rig.zirh = tanim.id;
    return true;
  }
  return { zirhGiydir, AVCI_ZIRH_GLB };
}
