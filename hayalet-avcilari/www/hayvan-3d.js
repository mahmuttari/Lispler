// Hayalet Avcıları HYV1: timsah ve petlerin (kedi, köpek, kuş) 3B çizimi. Meshy modelleri www/model/hayvan-<kod>.glb
// (araclar/blender/hayvan_cevir.py: ~3-4 bin üçgen, 512² doku; timsah/kedi/köpek dört ayaklı iskeletli, kuş iskeletsiz).
// uc-avci.js ve arac-3d.js ile aynı yol: gizli bir WebGL tuvaline çizilir, oradan 2D oyun tuvaline basılır. Fark: her kare
// önceden PİŞİRİLİR (anahtar: model, yön, adım evresi, ağız) ve önbellekten basılır; kare başına render yapılmaz.
//   - Yürüme: bacak kemikleri çapraz çiftler halinde model uzayının yanal ekseni etrafında sallanır, kuyruk sallanır, timsahın çenesi açılır.
//   - Kuş iskeletsiz: kanat uçlarının köşeleri çırpma evresine göre oynatılır (yalnız kuş mesh'i bükülür), gövde hafif sallanır.
//   - Petler yan görünüşle (başı sağa, izleyiciye hafif dönük) pişer; sola bakış ctx aynalamasıyla (pet.js zaten ölçekler) gelir.
//   - Timsah 16 yönde pişer (kovalarken, atılırken ve dönerken bakış yönü gerçek yönü izler).
// WebGL ya da GLB yoksa hazir=false kalır, ciz çağrıları false döner: pet.js ve timsah.js bugünkü 2B resim çizimine düşer.
import * as THREE from './lib/three.module.min.js';

const YON = 16;
const EVRE = 8; // yürüme / kanat evresi sayısı
// Model başına ayar: kenar (px, pişen kare), oyun boyu (modelin en uzun yatay kenarının oyundaki px'i), bakış yüksekliği (derece),
// ayak (çizim merkezinin yere göre kayması, px), yari (kare yarı genişliği, model boyu = 1 birim), swing (bacak sallanma, rad)
const AYAR = {
  timsah: { K: 192, boy: 88, el: 40, yari: 0.66, ayakY: 8, ayakX: 0, bacak: 0.55, kuyruk: 0.3, kuyrukEksen: 'y' },
  kedi:   { K: 160, boy: 46, el: 24, yari: 0.62, ayakY: 10, ayakX: 0, bacak: 0.6, kuyruk: 0.18, kuyrukEksen: 'x', bakis: 0.45 },
  kopek:  { K: 160, boy: 50, el: 24, yari: 0.6, ayakY: 10, ayakX: 4, bacak: 0.55, kuyruk: 0.3, kuyrukEksen: 'x', bakis: 0.45 },
  kus:    { K: 160, boy: 44, el: 24, yari: 0.62, ayakY: 8, ayakX: 1, kanat: 0.32, bakis: 0.45 },
};
const ONBELLEK_EN_COK = 150; // model başına pişmiş kare üst sınırı (timsah 16 yön × 8 evre × ağız için; LRU)
const BUTCE = 4;             // bir oyun karesinde en çok bu kadar yeni kare pişer (ilk kare hariç)

let renderer = null, sahne = null, kamera = null, tuval = null;
const modeller = {};
const sayac = { pisen: 0, basilan: 0, yedek: 0 };
let _butce = BUTCE, _butceBekliyor = false;

function rampaAl() {
  if (rampaAl._r) return rampaAl._r;
  const kademe = [110, 140, 180, 222, 246, 255]; // yumuşak toon (uc-avci rampaYumusak gibi, biraz daha aydınlık)
  const d = new Uint8Array(kademe.length * 4);
  kademe.forEach((v, i) => { d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; d[i * 4 + 3] = 255; });
  const r = new THREE.DataTexture(d, kademe.length, 1, THREE.RGBAFormat);
  r.minFilter = THREE.NearestFilter; r.magFilter = THREE.NearestFilter; r.generateMipmaps = false; r.needsUpdate = true;
  return (rampaAl._r = r);
}

function kur() {
  tuval = document.createElement('canvas');
  renderer = new THREE.WebGLRenderer({ canvas: tuval, alpha: true, antialias: true, premultipliedAlpha: true, preserveDrawingBuffer: true });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setPixelRatio(1);
  renderer.setSize(16, 16, false);
  sahne = new THREE.Scene();
  sahne.add(new THREE.HemisphereLight(0xffffff, 0x8a8f98, 2.2));
  const gunes = new THREE.DirectionalLight(0xffffff, 1.7);
  gunes.position.set(-60, 110, 70); // ekranda sol üst, hafif önden
  sahne.add(gunes);
  kamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
  renderer.render(sahne, kamera);
  if (!renderer.getContext()) throw new Error('WebGL yok');
}

const _q1 = new THREE.Quaternion(), _q2 = new THREE.Quaternion();
const EKSEN = { x: new THREE.Vector3(1, 0, 0), y: new THREE.Vector3(0, 1, 0) };

// Kemik yerel dönüşü: model uzayında `eksen` etrafında `aci` kadar döndür (dinlenme duruşuna göre): P⁻¹ · R · P · q0
function dunyaDon(b, eksen, aci) {
  _q1.copy(b.userData.P).invert().multiply(_q2.setFromAxisAngle(EKSEN[eksen], aci)).multiply(b.userData.P).multiply(b.userData.q0);
  b.quaternion.copy(_q1);
}

function kemikleriBagla(M, kok) {
  const tum = [];
  kok.traverse((n) => { if (n.isBone) tum.push(n); });
  kok.updateMatrixWorld(true);
  for (const b of tum) {
    b.userData.q0 = b.quaternion.clone();
    b.userData.p0 = b.position.clone();
    b.userData.P = b.parent ? b.parent.getWorldQuaternion(new THREE.Quaternion()) : new THREE.Quaternion();
  }
  const bacakAdi = /^(front|rear)(Upr|Lwr)\.?(L|R)$/;
  const uc = tum.filter((b) => bacakAdi.test(b.name) && !(b.parent && bacakAdi.test(b.parent.name) && b.parent.name.slice(0, 4) === b.name.slice(0, 4) && b.parent.name.slice(-1) === b.name.slice(-1)));
  M.bacak = uc.map((b) => ({ b, on: b.name.startsWith('front'), sag: /R$/.test(b.name) }));
  M.kuyruk = tum.filter((b) => /^tail/.test(b.name));
  M.cene = tum.find((b) => b.name === 'jaw') || null;
  M.tumKemik = tum;
}

function kusKur(M, kok) {
  kok.traverse((n) => {
    if (!n.isMesh || M.kusMesh) return;
    M.kusMesh = n;
    const g = n.geometry, p = g.attributes.position;
    M.kusAsil = new Float32Array(p.array);
  });
}

function malzeme(m) {
  return new THREE.MeshToonMaterial({ color: 0xffffff, map: m.map || null, gradientMap: rampaAl() });
}

function yukle(kod) {
  if (!renderer || !AYAR[kod]) return;
  let M = modeller[kod];
  if (M && (M.yukleniyor || M.hazir || M.hata)) return;
  if (!M) M = modeller[kod] = { kod, hazir: false, yukleniyor: false, hata: false, onbellek: new Map() };
  M.yukleniyor = true;
  const ad = 'hayvan-' + kod;
  import('./lib/GLTFLoader.js').then(({ GLTFLoader }) => {
    const yk = new GLTFLoader();
    return new Promise((coz, red) => {
      // Deneme paketi (araclar/deneme_hazirla.py): GLB'ler window.MODEL_PAKET içine gömülü glTF JSON olur
      if (window.MODEL_PAKET && window.MODEL_PAKET[ad]) yk.parse(JSON.stringify(window.MODEL_PAKET[ad]), '', coz, red);
      else yk.load('./model/' + ad + '.glb', coz, undefined, red);
    });
  }).then((gltf) => {
    const kok = gltf.scene;
    kok.traverse((n) => { if (n.isMesh) { n.material = malzeme(n.material); n.frustumCulled = false; } });
    const kutu = new THREE.Box3().setFromObject(kok), bt = kutu.getSize(new THREE.Vector3()), mr = kutu.getCenter(new THREE.Vector3());
    const uz = Math.max(bt.x, bt.z), esk = 1 / uz;
    M.kok = kok;
    M.pivot = new THREE.Group();
    M.pivot.add(kok);
    kok.scale.setScalar(esk);
    kok.position.set(-mr.x * esk, -kutu.min.y * esk, -mr.z * esk);
    M.yuks = bt.y * esk;
    M.pivot.visible = false;
    sahne.add(M.pivot);
    M.pivot.updateMatrixWorld(true);
    if (kod === 'kus') kusKur(M, kok); else kemikleriBagla(M, kok);
    M.hazir = true; M.yukleniyor = false;
    isinma(M);
    window.dispatchEvent(new Event('hayvan-3d-hazir'));
  }).catch(() => { M.hata = true; M.yukleniyor = false; });
}

// Duruş: ev (0..1 adım/kanat evresi), agiz (0..1 timsah çenesi)
function poz(M, ayar, ev, agiz) {
  const f = ev * Math.PI * 2;
  if (M.kod === 'kus') {
    const p = M.kusMesh.geometry.attributes.position, a = M.kusAsil, k = Math.sin(f) * ayar.kanat;
    for (let i = 0; i < p.count; i++) {
      const x = a[i * 3], w = Math.max(0, Math.min(1, (Math.abs(x) - 0.12) / 0.5));
      p.array[i * 3] = x;
      p.array[i * 3 + 1] = a[i * 3 + 1] + k * w * w * (Math.abs(x) - 0.1);
      p.array[i * 3 + 2] = a[i * 3 + 2];
    }
    p.needsUpdate = true;
    M.kusMesh.geometry.boundingSphere = null;
    M.kok.rotation.set(Math.sin(f) * 0.06, 0, 0);
    M.kok.position.y = M.kok.userData.y0 === undefined ? (M.kok.userData.y0 = M.kok.position.y) : M.kok.userData.y0;
    M.kok.position.y += Math.sin(f) * 0.012;
    return;
  }
  for (const b of M.tumKemik) { b.position.copy(b.userData.p0); b.quaternion.copy(b.userData.q0); }
  for (const l of M.bacak) {
    // çapraz çift: ön sol + arka sağ bir fazda, ön sağ + arka sol karşı fazda
    const ters = l.on === l.sag ? 1 : -1;
    dunyaDon(l.b, 'x', ters * Math.sin(f) * ayar.bacak);
  }
  M.kuyruk.forEach((b, i) => dunyaDon(b, ayar.kuyrukEksen, Math.sin(f - i * 0.7) * ayar.kuyruk));
  if (M.cene && agiz > 0) dunyaDon(M.cene, 'x', agiz * 0.85);
}

function pisir(M, kod, yon, ev, agiz, onGorus) {
  const ayar = AYAR[kod], K = ayar.K;
  poz(M, ayar, ev / EVRE, agiz); // ev: evre dizini 0..EVRE-1
  for (const k in modeller) if (modeller[k].pivot) modeller[k].pivot.visible = k === kod;
  const a = onGorus !== undefined ? onGorus : (yon * 2 * Math.PI) / YON;  // ekran açısı: 0 sağa, saat yönünde artar (oyun y aşağı)
  M.pivot.rotation.set(0, Math.PI / 2 - a, 0);
  const el = (ayar.el * Math.PI) / 180, yr = ayar.yari, h = M.yuks;
  renderer.setSize(K, K, false);
  kamera.left = -yr; kamera.right = yr; kamera.top = yr; kamera.bottom = -yr;
  kamera.position.set(0, h / 2 + Math.sin(el) * 10, Math.cos(el) * 10);
  kamera.lookAt(0, h / 2, 0);
  kamera.updateProjectionMatrix();
  renderer.render(sahne, kamera);
  const cv = document.createElement('canvas');
  cv.width = K; cv.height = K;
  cv.getContext('2d').drawImage(tuval, 0, 0);
  sayac.pisen++;
  return cv;
}

function butceYenile() {
  if (_butceBekliyor) return;
  _butceBekliyor = true;
  requestAnimationFrame(() => { _butce = BUTCE; _butceBekliyor = false; });
}

// Pişmiş kare: yoksa pişirir (bütçe kalmadıysa aynı modelin başka bir karesini yedek verir; hiç kare yoksa null)
function kareAl(M, kod, yon, ev, agiz, onGorus) {
  const anahtar = `${yon}|${ev}|${agiz}`, on = M.onbellek;
  const var_ = on.get(anahtar);
  if (var_) { on.delete(anahtar); on.set(anahtar, var_); return var_; }
  if (on.size > 0 && _butce <= 0) {
    // yedek: aynı yönün başka evresi, yoksa herhangi biri
    let en = null;
    for (const [k, v] of on) { if (k.startsWith(yon + '|')) { en = v; break; } if (!en) en = v; }
    sayac.yedek++;
    butceYenile();
    return en;
  }
  _butce--; butceYenile();
  const cv = pisir(M, kod, yon, ev, agiz, onGorus);
  on.set(anahtar, cv);
  if (on.size > ONBELLEK_EN_COK) on.delete(on.keys().next().value);
  return cv;
}

// Kalan kareleri boş zamanda ısıt (petler: 8 evre; timsah: 16 yön, kapalı ağız, evre 0)
function isinma(M) {
  const liste = [];
  if (M.kod === 'timsah') for (let y = 0; y < YON; y++) liste.push([y, 0, 0]);
  else for (let e = 0; e < EVRE; e++) liste.push([0, e, 0]);
  const adim = () => {
    const n = M.kod === 'timsah' ? 1 : 2;
    for (let i = 0; i < n && liste.length; i++) {
      const [y, e, g] = liste.shift();
      const anahtar = `${y}|${e}|${g}`;
      if (M.onbellek.has(anahtar)) continue;
      M.onbellek.set(anahtar, pisir(M, M.kod, y, e, g, M.kod === 'timsah' ? undefined : (AYAR[M.kod].bakis || 0)));
    }
    if (liste.length) setTimeout(adim, 40);
  };
  setTimeout(adim, 60);
}

const evreDilim = (ev) => ((Math.floor(((ev % 1) + 1) % 1 * EVRE) % EVRE) + EVRE) % EVRE;

// Pet: ctx (0,0) = pet.js'in çizim merkezi (başı sağa; sola bakış için ctx zaten aynalanmıştır). Çizilirse true.
// durum: { yurume (rad/16), kanat (sn), saldiri (0..1) }
function pet(ctx, tur, s, durum) {
  const M = modeller[tur], ayar = AYAR[tur];
  if (!api.hazir || !ayar) return false;
  if (!M || !M.hazir || M.hata) { if (!M || (!M.yukleniyor && !M.hata)) yukle(tur); return false; }
  try {
    const ev = tur === 'kus' ? (durum.kanat || 0) * 22 / (Math.PI * 2) : (durum.yurume || 0) * 16 / (Math.PI * 2) + 0.5 / EVRE; // YUR1: kare, evresinin ortasında gösterilir (ayak kilidi bunu bekler)
    const cv = kareAl(M, tur, 0, evreDilim(ev), 0, ayar.bakis || 0);
    if (!cv) return false;
    const sal = durum.saldiri || 0, D = 2 * ayar.yari * ayar.boy * s;
    const dy = (M.yuks / 2) * Math.cos((ayar.el * Math.PI) / 180) / (2 * ayar.yari); // yer noktasının kare merkezine göre aşağı kayması (kare boyunun oranı)
    ctx.save();
    ctx.translate(sal * 5 * s, 0);
    if (sal > 0) ctx.scale(1 + sal * 0.1, 1 + sal * 0.1); // saldırıda kısa öne atılma ve kabarma
    ctx.drawImage(cv, ayar.ayakX * s - D / 2, ayar.ayakY * s - D / 2 - dy * D, D, D);
    ctx.restore();
    sayac.basilan++;
    return true;
  } catch (_) { M.hata = true; return false; }
}

// Timsah: (x, y) gövdenin yerdeki merkezi; a ekran yönü (radyan, 0 sağa); durum: { adim (yürüme evresi, birim: tur), agiz (0, 0.5, 1),
// atil (0..1: öne atılma), olcek }. ctx'in globalAlpha değeri çağıran tarafından ayarlanır. Çizilirse true.
function timsah(ctx, x, y, a, durum) {
  const M = modeller.timsah, ayar = AYAR.timsah;
  if (!api.hazir) return false;
  if (!M || !M.hazir || M.hata) { if (!M || (!M.yukleniyor && !M.hata)) yukle('timsah'); return false; }
  try {
    const yon = ((Math.round(a / (2 * Math.PI) * YON) % YON) + YON) % YON;
    const agiz = durum.agiz >= 0.75 ? 1 : durum.agiz >= 0.25 ? 0.5 : 0;
    const cv = kareAl(M, 'timsah', yon, evreDilim(durum.adim || 0), agiz);
    if (!cv) return false;
    const os = durum.olcek || 1, D = 2 * ayar.yari * ayar.boy * os;
    const dy = (M.yuks / 2) * Math.cos((ayar.el * Math.PI) / 180) / (2 * ayar.yari);
    const at = (durum.atil || 0) * 7, qa = (yon * 2 * Math.PI) / YON;
    ctx.drawImage(cv, x + Math.cos(qa) * at - D / 2, y + ayar.ayakY + Math.sin(qa) * at - D / 2 - dy * D, D, D);
    sayac.basilan++;
    return true;
  } catch (_) { M.hata = true; return false; }
}

const api = {
  hazir: false, yukle, pet, timsah, modeller, sayac,
  hazirMi: (kod) => !!(modeller[kod] && modeller[kod].hazir),
  onbellekBoyut: (kod) => (modeller[kod] ? modeller[kod].onbellek.size : 0),
  // sınama: her model için kemik / bacak sayısı
  bilgi: (kod) => { const M = modeller[kod]; return M && M.hazir ? { bacak: (M.bacak || []).map((l) => l.b.name), kuyruk: (M.kuyruk || []).length, cene: !!M.cene, kemik: (M.tumKemik || []).length, kus: !!M.kusMesh } : null; },
  // sınama: tek kareyi (yön, evre, ağız) pişirip tuval olarak verir (önbelleğe de girer)
  kare: (kod, yon, ev, agiz) => { _butce = 999; const M = modeller[kod]; return M && M.hazir ? kareAl(M, kod, yon, ev, agiz || 0, AYAR[kod].bakis) : null; },
};
window.Hayvan3D = api;
try {
  kur();
  api.hazir = true;
  window.__hayvan3dHata = '';
} catch (e) {
  api.hazir = false;
  window.__hayvan3dHata = String((e && e.message) || e);
}
