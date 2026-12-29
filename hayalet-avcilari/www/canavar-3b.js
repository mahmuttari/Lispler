// Hayalet Avcıları CNV3B: "Canavarım" ejderhasının gerçek 3B hali. Modeller www/model/cnv-<kod>.glb (Y, Ga, Gr, Gk, Ta, Tr, Tk), cnv-yumurta, cnv-yem.
// İki kullanım, TEK WebGL bağlamı (ilk gerektiğinde kurulur):
//   1) "Canavarım" ekranı: canlı sahne. Yalnız ekran açıkken kare çizer; kapanınca durur. Soluk alma, göz kırpma, bakış, esneme, yeme, sevinme, büyüme, çatlama.
//   2) Oyundaki pet (CNV3B-2): oyuncunun canavarı CANLI çizilir: gittiği yöne bedeniyle döner, adımı yoldan akar, saldırır, beklerken oynar (canliPet).
//      Cihaz yavaşsa (çizim süresi ölçülür) ve öbür oyuncuların canavarlarında 8 yönlü hazır kareler: kareler ÖNCEDEN pişer (yürüme, bekleme, saldırı) ve önbellekten basılır; oyun karesi başına WebGL çizimi yapılmaz (hayvan-3d.js yolu).
// Yüz: kapa (ağız kapalı), ac (ağız çok açık), yanak (şiş) şekilleri; göz kapakları, iris ve kaşlar ayrı düğüm. Math.random yok: kendi sayı üreteci.
// WebGL ya da model yoksa çağrılar false döner, canavar.js bugünkü 2B resme düşer.
import * as THREE from './lib/three.module.min.js';

const DORT = 'dort', IKI = 'iki';
// agiz: ısırma noktası (model birimi, boy ~1); bak: oyundaki dönüklük; k: oyundaki boy çarpanı; or: sahnede yatay/dikey yer
const BICIM = {
  Y:  { tip: IKI,  agiz: [0, 0.50, 0.30], yem: 0.27, k: 1.08, uz: 0.02, boy: 0.98 },
  Ga: { tip: DORT, agiz: [0, 0.44, 0.38], yem: 0.27, k: 1.05, uz: -0.10, boy: 0.98 },
  Gr: { tip: DORT, agiz: [0, 0.44, 0.38], yem: 0.27, k: 1.05, uz: -0.10, boy: 0.92 },
  Gk: { tip: DORT, agiz: [0, 0.44, 0.38], yem: 0.27, k: 1.05, uz: -0.10, boy: 0.97 },
  Ta: { tip: IKI,  agiz: [0, 0.57, 0.27], yem: 0.25, k: 1.05, uz: -0.12, boy: 1.0 },
  Tr: { tip: DORT, agiz: [0, 0.47, 0.46], yem: 0.25, k: 1.12, uz: -0.18, boy: 0.87, ucar: true },
  Tk: { tip: DORT, agiz: [0, 0.53, 0.42], yem: 0.25, k: 1.08, uz: -0.13, boy: 0.96 },
};
const YEM = { a: { ad: 'et', renk: [0xb4581f, 0xf0a58c, 0x8a3a14] }, r: { ad: 'meyve', renk: [0xe8232f, 0xffb3a8, 0x5cbf3a] }, k: { ad: 'kristal', renk: [0x9a6cff, 0x6fdcff, 0xd9b8ff] } };
const TAU = Math.PI * 2, DER = Math.PI / 180;
const sik = (x) => (x < 0 ? 0 : x > 1 ? 1 : x), yum = (a, b, x) => { const t = sik((x - a) / (b - a)); return t * t * (3 - 2 * t); }, ara = (a, b, t) => a + (b - a) * t;
const tepe = (a, b, c, d, x) => yum(a, b, x) * (1 - yum(c, d, x)); // a-b yükselir, c-d iner
let _toh = 20261229; const zar = () => { _toh = (Math.imul(_toh, 1103515245) + 12345) & 0x7fffffff; return _toh / 0x7fffffff; };
const yay = (o, hedef, sert, son, dt) => { o.v += ((hedef - o.x) * sert - o.v * son) * dt; o.x += o.v * dt; return o.x; };
const yeniYay = () => ({ x: 0, v: 0 });

let renderer = null, sahne = null, kamP = null, kamO = null, tuval = null, isiklar = null, golge = null, yukleyici = null;
const model = {}; // kod -> { hazir, hata, pivot, N, morf, onbellek }
const sayac = { pisen: 0, canli: 0, basilan: 0, yedek: 0, kare: 0 };

function kur() {
  if (renderer) return true;
  if (api.hata) return false;
  try {
    tuval = document.createElement('canvas');
    renderer = new THREE.WebGLRenderer({ canvas: tuval, alpha: true, antialias: true, premultipliedAlpha: true, preserveDrawingBuffer: true });
    if (!renderer.getContext()) throw new Error('WebGL yok');
    renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.setPixelRatio(1); renderer.setSize(16, 16, false);
    tuval.addEventListener('webglcontextlost', (e) => { e.preventDefault(); api.hazir = false; });
    tuval.addEventListener('webglcontextrestored', () => { api.hazir = true; });
    sahne = new THREE.Scene(); isiklar = new THREE.Group(); sahne.add(isiklar);
    isiklar.add(new THREE.HemisphereLight(0xffffff, 0xcdb4d6, 2.25));
    const g = new THREE.DirectionalLight(0xfff4e4, 1.9); g.position.set(-1.3, 2.3, 2); isiklar.add(g);
    const a = new THREE.DirectionalLight(0xdcd0ff, 1.2); a.position.set(1.6, 1.4, -2.2); isiklar.add(a);
    kamP = new THREE.PerspectiveCamera(24, 1, 0.1, 30); kamO = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 30);
    const n = 64, v = new Uint8Array(n * n * 4); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const r = Math.hypot(x - 31.5, y - 31.5) / 31.5; v[(y * n + x) * 4 + 3] = 120 * (1 - yum(0.15, 1, r)); }
    const dk = new THREE.DataTexture(v, n, n); dk.magFilter = dk.minFilter = THREE.LinearFilter; dk.needsUpdate = true;
    golge = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: dk, transparent: true, depthWrite: false })); golge.rotation.x = -Math.PI / 2; golge.position.y = 0.002; golge.renderOrder = -1; sahne.add(golge);
    api.hazir = true; return true;
  } catch (e) { api.hata = String((e && e.message) || e); renderer = null; return false; }
}

function yukle(kod) {
  if (!kur()) return Promise.resolve(null);
  if (model[kod]) return model[kod].soz;
  const M = model[kod] = { kod, hazir: false, hata: false, onbellek: new Map(), N: {}, morf: [] };
  M.soz = import('./lib/GLTFLoader.js').then(({ GLTFLoader }) => (yukleyici = yukleyici || new GLTFLoader()).loadAsync('./model/cnv-' + kod + '.glb')).then((g) => {
    const o = g.scene; M.pivot = new THREE.Group(); M.pivot.add(o); M.mal = new Set();
    o.traverse((n) => { M.N[n.name] = n; if (n.isMesh) { n.frustumCulled = false; n.material.vertexColors = true; M.mal.add(n.material); if (n.morphTargetDictionary) M.morf.push(n); } });
    for (const k in M.N) { const n = M.N[k]; n.userData.p0 = n.position.clone(); n.userData.r0 = n.rotation.clone(); n.userData.s0 = n.scale.clone(); }
    M.pivot.visible = false; sahne.add(M.pivot); M.hazir = true; window.dispatchEvent(new Event('canavar-3b-hazir')); return M;
  }).catch((e) => { M.hata = true; api.sonHata = String((e && e.message) || e); return null; });
  return M.soz;
}
let _bw = 0, _bh = 0; function boyutla(w, h) { if (w !== _bw || h !== _bh) { _bw = w; _bh = h; renderer.setSize(w, h, false); } } // tuval yalnız boyu değişince yeniden kurulur
function parlat(M, g) { for (const m of M.mal) if (m.emissive) { if (!m.userData.e0) m.userData.e0 = m.emissive.clone(); m.emissive.copy(m.userData.e0).lerp(BEYAZ, g); } } // büyürken ışır
const BEYAZ = new THREE.Color(1, 0.95, 0.8);

// ---------- duruş ----------
const bos = () => ({ kapa: 0, ac: 0, yanak: 0, goz: 0, mutlu: 0, ix: 0, iy: 0, kas: 0, kasEgri: 0, basX: 0, basY: 0, basZ: 0, govX: 0, govZ: 0, gogX: 0, ez: 0, kol: [0, 0, 0], kolR: null, onX: [0, 0], arX: [0, 0], kan: 0, kanUc: 0, kanY: 0, kuyY: 0, kuyX: 0, zip: 0, yan: 0, don: 0, alev: 1, kabuk: 0, on: 0 });
function uygula(M, d, zaman) {
  const N = M.N, iki = BICIM[M.kod].tip === IKI, dn = (ad, x, y, z) => { const n = N[ad]; if (n) n.rotation.set(x, y, z); };
  for (const m of M.morf) { const s = m.morphTargetDictionary, w = m.morphTargetInfluences; if ('kapa' in s) w[s.kapa] = sik(d.kapa); if ('ac' in s) w[s.ac] = sik(d.ac) * (1 - sik(d.kapa)); if ('yanak' in s) w[s.yanak] = d.yanak; }
  const k = sik(d.goz), m = ara(-30, 25, sik(d.mutlu));
  for (const y of ['L', 'R']) {
    const s = y === 'L' ? 1 : -1, u = N['kapakust_' + y], a = N['kapakalt_' + y], i = N['iris_' + y], ks = N['kas_' + y];
    if (u) { u.rotation.x = -ara(152, 90 + m, k) * DER; const q = ara(150, 90 - m, k); a.rotation.x = q * DER; a.visible = q < 149; }
    if (i) i.rotation.set(-d.iy * 0.3, d.ix * 0.34, 0);
    if (ks) { ks.position.y = ks.userData.p0.y + d.kas * 0.022; ks.rotation.z = -s * d.kasEgri * 0.45; }
    const b = s > 0 ? 0 : 1, kr = s < 0 && d.kolR ? d.kolR : d.kol;
    dn('kol_' + y, kr[0] + d.onX[b], -s * kr[1], s * kr[2]); dn('bacak_' + y, d.arX[b], 0, 0);
    dn('kanat_' + y, 0, s * d.kanY, s * d.kan); dn('kanatuc_' + y, 0, s * d.kanY * 0.5, s * (d.kan * 0.55 + d.kanUc));
  }
  dn('govde', d.govX, 0, d.govZ); dn('gogus', d.gogX, 0, 0); dn('bas', d.basX, d.basY, d.basZ); dn('kabuk', d.kabuk, 0, d.kabuk * 0.6);
  if (!iki && d.govX) for (const y of ['L', 'R']) if (N['bacak_' + y]) N['bacak_' + y].rotation.x -= d.govX; // şahlanırken arka ayak yerde kalır
  for (let i = 1; i <= 3; i++) dn('kuyruk' + i, d.kuyX * (0.6 + i * 0.2), d.kuyY * (0.55 + i * 0.22), 0);
  for (const [ad, f] of [['alev_bas', 0], ['alev_kuyruk', 2.1]]) if (N[ad]) { const a = Math.sin(zaman * 11 + f) * 0.5 + Math.sin(zaman * 17.3 + f * 2) * 0.5; N[ad].scale.set((1 - a * 0.06) * d.alev, (1 + a * 0.13) * d.alev, (1 - a * 0.06) * d.alev); N[ad].rotation.set(Math.sin(zaman * 7 + f) * 0.09, Math.sin(zaman * 2.3 + f) * 0.35, Math.sin(zaman * 9 + f) * 0.11); }
  const kk = N.kok, e = d.ez; if (kk) { kk.scale.set(1 + e * 0.55, 1 - e, 1 + e * 0.55); kk.position.set(d.yan, d.zip, d.on); }
}
function yuru(d, M, f, g) { // f: evre (rad), g: genlik
  const s = Math.sin(f), iki = BICIM[M.kod].tip === IKI;
  if (iki) { d.arX = [s * 0.6 * g, -s * 0.6 * g]; d.onX = [-s * 0.5 * g, s * 0.5 * g]; d.govZ += Math.cos(f) * 0.05 * g; }
  else { d.onX = [s * 0.55 * g, -s * 0.55 * g]; d.arX = [-s * 0.55 * g, s * 0.55 * g]; }
  d.basX += Math.sin(f * 2) * 0.05 * g; d.kuyY += Math.cos(f) * 0.28 * g; d.kan += Math.sin(f * 2 + 1) * 0.14 * g;
}

// ---------- oyundaki pet: pişmiş kareler ----------
const KENAR = 256, YARI = 0.92, BEKLE_N = 16, YURU_N = 10, SALDIRI_N = 4, UC_N = 12, EL = 20 * DER, EN_COK = 200;
let _butce = 1, _bekliyor = false; const _sira = []; // kullanım sırası: [M, anahtar]
function pisirPoz(M, tur, i) {
  const d = bos(), u = BICIM[M.kod].ucar; let z = i * 0.09;
  if (tur === 'y') { yuru(d, M, (i + 0.5) / YURU_N * TAU, 1); d.goz = 0; }
  else if (tur === 'b') { const f = i / BEKLE_N * TAU; d.ez = Math.sin(f) * 0.018; d.kuyY = Math.sin(f * 2) * 0.38; d.basZ = Math.sin(f) * 0.07; d.basY = Math.sin(f) * 0.12; d.kan = Math.sin(f) * 0.1; d.goz = i === 11 ? 0.55 : i === 12 ? 1 : 0; if (BICIM[M.kod].tip === IKI) d.kol[2] = Math.sin(f) * 0.12; }
  else if (tur === 's') { const v = (i + 1) / SALDIRI_N; d.ac = v; d.basX = -0.18 * v; d.govX = -0.22 * v; d.kan = 0.55 * v; d.on = 0.05 * v; d.kasEgri = v; d.kol[1] = v; d.kuyX = -0.15 * v; d.alev = 1 + 0.35 * v; }
  if (u) { const f = (tur === 'u' ? i / UC_N : (i % UC_N) / UC_N) * TAU; d.kan = 0.15 + Math.sin(f) * 0.62; d.kanUc = Math.sin(f - 0.9) * 0.4; d.zip = -Math.sin(f) * 0.02; d.onX = [-0.7, -0.6]; d.arX = [0.85, 0.75]; d.kuyX = Math.sin(f - 0.6) * 0.09; d.kuyY = Math.sin(f) * 0.15; if (tur === 's') d.ac = 1; }
  return [d, z];
}
function pisir(M, tur, i, yon = 2) {
  const [d, z] = pisirPoz(M, tur, i); return resimle(M, d, z, yon * Math.PI / 4, KENAR);
}
// Verilen duruşu ve yönü (0 bize, +90° sağa bakar) kare tuvale çizer; hedef verilirse ona, yoksa yeni tuvale
function resimle(M, d, z, aci, K, hedef) {
  const b = BICIM[M.kod]; uygula(M, d, z); parlat(M, 0);
  const gor = []; for (const o of sahne.children) if (o !== isiklar) { gor.push([o, o.visible]); o.visible = o === M.pivot; }
  const y0 = M.pivot.rotation.y, p0 = M.pivot.position.clone(), s0 = M.pivot.scale.x; M.pivot.rotation.set(0, aci, 0); M.pivot.position.set(-b.uz * Math.sin(aci), 0, -b.uz * Math.cos(aci)); M.pivot.scale.setScalar(1);
  boyutla(K, K); kamO.left = -YARI; kamO.right = YARI; kamO.top = YARI; kamO.bottom = -YARI; kamO.updateProjectionMatrix(); kamO.position.set(0, 0.5 + Math.sin(EL) * 6, Math.cos(EL) * 6); kamO.lookAt(0, 0.5, 0);
  renderer.render(sahne, kamO); const cv = hedef || document.createElement('canvas'); if (cv.width !== K) cv.width = cv.height = K; const c2 = cv.getContext('2d'); if (hedef) c2.clearRect(0, 0, K, K); c2.drawImage(tuval, 0, 0);
  M.pivot.rotation.y = y0; M.pivot.position.copy(p0); M.pivot.scale.setScalar(s0); for (const [o, v] of gor) o.visible = v; if (hedef) sayac.canli++; else sayac.pisen++; return cv;
}
function kareAl(M, tur, i, yon) {
  const son = '_' + yon, a = tur + i + son; let cv = M.onbellek.get(a); if (cv) return cv;
  if (_butce <= 0 && M.onbellek.size) { sayac.yedek++; for (let j = 1; j < 16; j++) if ((cv = M.onbellek.get(tur + (i - j) + son) || M.onbellek.get(tur + (i + j) + son))) return cv; return M.onbellek.values().next().value; }
  _butce--; if (!_bekliyor) { _bekliyor = true; requestAnimationFrame(() => { _butce = 1; _bekliyor = false; }); }
  cv = pisir(M, tur, i, yon); M.onbellek.set(a, cv); _sira.push([M, a]); if (_sira.length > EN_COK) { const [m, x] = _sira.shift(); m.onbellek.delete(x); } return cv;
}
// Her canavarın kendi hareket durumu: yer değiştirmesinden yön, hız ve adım evresi çıkar; ani değişim yok, hepsi yumuşar
const _hal = new WeakMap(), OYUN_KENDI = ['bak', 'bas', 'hopla', 'kanat', 'esne', 'kovala', 'sevin'];
const acFark = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
function halGuncelle(M, o, durum, px) {
  const t = performance.now() / 1000; let h = _hal.get(o); const x = durum.x, y = durum.y, yon = durum.yon < 0 ? -1 : 1;
  if (!h) { h = { x, y, t, aci: yon * 0.9, hiz: 0, donus: 0, fark: 0, evre: 0, g: 0, sal: 9, sonSal: 0, ey: null, bekle: 1.5 + zar() * 2, kirp: 2, zip: yeniYay(), basY: yeniYay(), zipO: 0, mx: 0, my: 0, dt: 0 }; _hal.set(o, h); }
  const ham = t - h.t; if (ham < 0.001) { h.dt = 0; return h; } const dt = h.dt = Math.min(0.06, ham), dx = x - h.x, dy = y - h.y, L = Math.hypot(dx, dy), isin = L > 120 || ham > 0.6; h.t = t; h.x = x; h.y = y;
  const v = isin ? 0 : L / ham, kv = 1 - Math.exp(-dt * 9); h.hiz += (v - h.hiz) * kv; if (!isin && L > 0.01) { h.mx += (dx / L - h.mx) * kv; h.my += (dy / L - h.my) * kv; }
  const yurur = h.hiz > 14, sal = durum.saldiri || 0; if (sal > h.sonSal + 0.3) { h.sal = 0; h.ey = null; } h.sonSal = sal; h.sal += dt;
  let hedef = yurur ? Math.atan2(h.mx, h.my) : yon * 0.75; if (h.sal < 0.6) hedef = yurur ? Math.atan2(yon * 1.6, h.my * 0.6) : yon * 1.25; // saldırırken hedefe, dururken bize doğru yan döner
  const f = acFark(h.aci, hedef), w = Math.max(-11, Math.min(11, f * 9)); h.donus += (w - h.donus) * (1 - Math.exp(-dt * 14)); h.aci += h.donus * dt; h.fark = f;
  h.g += ((yurur ? Math.min(1, 0.45 + h.hiz / 220) : 0) - h.g) * (1 - Math.exp(-dt * 10)); h.evre += (isin ? 0 : L) / (px * 0.78) * TAU; if (h.evre > 1e4) h.evre -= 1000 * TAU; // bir döngüde gövde ~0,78 boy yol alır: ayak kaymaz
  if (yurur || h.sal < 0.7) { h.ey = null; h.bekle = 1 + zar() * 2; } else if (h.ey) h.ey.t += dt; else if ((h.bekle -= dt) < 0) { let a = OYUN_KENDI[Math.floor(zar() * OYUN_KENDI.length)]; if (a === h.son) a = OYUN_KENDI[(OYUN_KENDI.indexOf(a) + 1) % OYUN_KENDI.length]; h.son = a; h.ey = { ad: a, t: 0, a: 1, b: 1, c: 1 }; }
  return h;
}
function oyunPoz(M, h) {
  const b = BICIM[M.kod], d = bos(), t = h.t, dt = h.dt || 0.016, q = 1 - h.g; d.iki = b.tip === IKI; d.titre = 0; d.yuru = 0;
  d.ez = Math.sin(t * 3) * 0.018 * (0.4 + q); d.gogX = Math.sin(t * 3) * 0.03 * q; d.basX = Math.sin(t * 3 - 0.6) * 0.035 * q; d.basZ = Math.sin(t * 1.1) * 0.06 * q; d.kan = Math.sin(t * 3 - 0.3) * 0.12; d.kuyY = Math.sin(t * 3.1) * 0.4 * (0.35 + q * 0.65); d.kuyX = Math.sin(t * 1.7) * 0.06; if (d.iki) d.kol[2] = Math.sin(t * 3 - 0.4) * 0.1 * q;
  h.kirp -= dt; if (h.kirp < 0) { d.goz = Math.sin(sik(-h.kirp / 0.17) * Math.PI); if (h.kirp < -0.17) h.kirp = 1.8 + zar() * 2.8; }
  if (b.ucar) { const f = t * (8 + h.g * 4); d.kan += 0.12 + Math.sin(f) * 0.58; d.kanUc += Math.sin(f - 0.9) * 0.4; d.zip -= Math.sin(f) * 0.025; d.onX = [-0.6 + Math.sin(t * 2.2) * 0.12, -0.5 - Math.sin(t * 2.2) * 0.12]; d.arX = [0.6 + h.g * 0.25, 0.5 + h.g * 0.25]; d.govX = 0.12 * h.g; d.kuyX += Math.sin(f - 0.6) * 0.07; }
  else if (h.g > 0.01) { yuru(d, M, h.evre, h.g * 1.35); d.zip += Math.abs(Math.sin(h.evre)) * 0.075 * h.g; d.ez += Math.cos(h.evre * 2) * 0.03 * h.g; d.govX += 0.07 * h.g; d.gogX -= Math.sin(h.evre * 2) * 0.05 * h.g; }
  if (h.ey && EYLEM[h.ey.ad](d, h.ey.t, h.ey)) { h.ey = null; h.bekle = 2 + zar() * 3; }
  if (d.yuru) yuru(d, M, t * 17, d.yuru);
  const s = h.sal; if (s < 0.6) { const ger = tepe(0, 0.05, 0.06, 0.14, s), at = tepe(0.05, 0.15, 0.26, 0.55, s); d.govX += -0.24 * ger + (d.iki ? 0.26 : 0.1) * at; d.basX += -0.3 * ger - 0.05 * at; d.ac = Math.max(d.ac, at); d.kapa = 0; d.on += -0.05 * ger + 0.16 * at; d.zip += 0.1 * Math.sin(sik((s - 0.04) / 0.32) * Math.PI); d.kan += 0.75 * at; d.kasEgri = at; d.kol[1] += at; d.kol[0] -= 0.4 * at; d.alev = 1 + 0.45 * at; d.ez += 0.1 * ger - 0.05 * at; d.goz *= 1 - at; }
  // dönüşe baş önden girer, gövde yatar, kuyruk geriden savrulur; zıplamayı kuyruk ve kanat yaylanarak izler
  d.basY = yay(h.basY, d.basY + Math.max(-0.7, Math.min(0.7, h.fark * 0.55)), 190, 20, dt); d.govZ -= h.donus * 0.022; d.kuyY -= h.donus * 0.09; const vz = Math.max(-3, Math.min(3, (d.zip - h.zipO) / dt)); h.zipO = d.zip; d.kuyX -= yay(h.zip, vz * 0.13, 120, 14, dt); d.kan -= h.zip.x * 0.5; d.basX += h.zip.x * 0.3; d.kabuk += h.zip.x * 0.12;
  return d;
}
// Canlı çizim: tek tuval yeniden kullanılır. Süre ölçülür: iki karede bir çizer, cihaz hızlıysa her karede; ağırsa hazır karelere geçer
const canliT = { cv: null, sure: 0, n: 0, her: 2, say: 0, kapali: false };
function canliPet(M, h, K) {
  const C = canliT; if (!C.cv) C.cv = document.createElement('canvas'); if (C.M === M && ++C.say % C.her && C.cv.width === K) return C.cv; C.M = M;
  const a = performance.now(), d = oyunPoz(M, h); resimle(M, d, h.t, h.aci + d.don, K, C.cv); const ms = performance.now() - a;
  if (++C.n > 12) C.sure += (Math.min(ms, 30) - C.sure) * 0.04; if (C.n > 60) { if (C.sure > 9) { C.kapali = true; api.yavas = true; } else if (C.sure > 2.5) C.her = 2; else if (C.sure < 1.5) C.her = 1; } return C.cv;
}
// ctx (0,0): petin merkezi, ayak hizası +10. durum.o (petin kendisi) ile x, y, yon gelirse canlı 3B; yoksa hazır yan kare. Çizilirse true.
function pet(ctx, tur, s, durum, boy) {
  const kod = String(tur).slice(3), b = BICIM[kod]; if (!b || api.hata) return false;
  const M = model[kod]; if (!M) { yukle(kod); return false; } if (!M.hazir || M.hata || !api.hazir) return false;
  try {
    const px = boy * s * b.k, D = 2 * YARI * px, dy = 0.5 * Math.cos(EL) * px, m = ctx.getTransform(), olc = Math.hypot(m.a, m.b), z = performance.now() / 1000, sal = durum.saldiri || 0; let cv, sag = 1;
    const h = durum.o ? halGuncelle(M, durum.o, durum, px) : null;
    if (h && durum.kendi && !canliT.kapali) cv = canliPet(M, h, Math.max(96, Math.min(320, Math.ceil(D * olc / 32) * 32)));
    else {
      const yr = h ? h.g > 0.15 : (durum.yurume || 0) > 0, yon = h ? ((Math.round(h.aci / (Math.PI / 4)) % 8) + 8) % 8 : 1, ev = h ? h.evre : (durum.yurume || 0) * 16;
      if (sal > 0.08) cv = kareAl(M, 's', Math.min(SALDIRI_N - 1, Math.floor(Math.sin(Math.min(1, sal) * Math.PI) * SALDIRI_N * 0.999)), yon);
      else if (b.ucar) cv = kareAl(M, 'u', Math.floor((z * 1.7 % 1) * UC_N), yon); else if (yr) cv = kareAl(M, 'y', ((Math.floor(ev / TAU * YURU_N) % YURU_N) + YURU_N) % YURU_N, yon); else cv = kareAl(M, 'b', Math.floor((z / 2.4 % 1) * BEKLE_N), yon);
    }
    if (!cv) return false; ctx.save(); if (h) { ctx.setTransform(olc, 0, 0, olc, m.e, m.f); } // yön modelden gelir: resim aynalanmaz, eğilmez
    ctx.translate(0, 10 * s - (b.ucar ? Math.sin(z * 2.4) * 5 * s : 0)); ctx.drawImage(cv, -D / 2, -D / 2 - dy, D, D); ctx.restore(); sayac.basilan++; return true;
  } catch (e) { M.hata = true; api.sonHata = String((e && e.message) || e); return false; }
}

// Haritadaki yumurta ve ateş topu: aynı yol, 12 / 6 kare
function nesne(ctx, ad, x, y, boy, evre) {
  if (api.hata) return false; const kod = ad === 'ates' ? 'yem' : 'yumurta', M = model[kod], n = ad === 'ates' ? 6 : 12;
  if (!M) { yukle(kod); return false; } if (!M.hazir || !api.hazir) return false; const i = ((Math.floor(evre * n) % n) + n) % n, a = ad + i; let cv = M.onbellek.get(a);
  if (!cv) {
    if (_butce <= 0 && (cv = M.onbellek.get(ad + '0'))) { /* yedek */ } else {
      _butce--; if (!_bekliyor) { _bekliyor = true; requestAnimationFrame(() => { _butce = 1; _bekliyor = false; }); }
      const K = 112, gor = [], N = M.N, f = i / n * TAU; for (const o of sahne.children) if (o !== isiklar) { gor.push([o, o.visible]); o.visible = o === M.pivot; } const p = M.pivot, p0 = p.position.clone(), r0 = p.rotation.clone(), s0 = p.scale.x, ag = [];
      p.scale.setScalar(1); p.rotation.set(0, 0, 0); if (ad === 'ates') { for (const k of N.kok.children) { ag.push([k, k.visible]); k.visible = k.name === 'ates'; } N.ates.scale.set(1 + Math.sin(f) * 0.1, 1 + Math.sin(f + 2) * 0.12, 1); N.ates.rotation.x = f; p.position.set(0, 0, 0); } else { p.position.set(0, -0.5, 0); p.rotation.y = f; N.ust.position.set(0, 0.512, 0); N.ust.rotation.set(0, 0, 0); N.ust.visible = N.ic.visible = true; N.ic.scale.setScalar(1); for (const m of M.mal) if (m.userData.r) m.color.copy(m.userData.r); }
      boyutla(K, K); kamO.left = -0.62; kamO.right = 0.62; kamO.top = 0.62; kamO.bottom = -0.62; kamO.updateProjectionMatrix(); kamO.position.set(0, ad === 'ates' ? 0 : 1.2, 6); kamO.lookAt(0, 0, 0); renderer.render(sahne, kamO);
      cv = document.createElement('canvas'); cv.width = cv.height = K; cv.getContext('2d').drawImage(tuval, 0, 0); M.onbellek.set(a, cv); sayac.pisen++; for (const [k, v] of ag) k.visible = v; p.position.copy(p0); p.rotation.copy(r0); p.scale.setScalar(s0); for (const [o, v] of gor) o.visible = v;
    }
  }
  const D = boy * 1.24; ctx.drawImage(cv, x - D / 2, y - D / 2, D, D); return true;
}

// Yem düğmelerinin resmi: aynı 3B yemden bir kez pişer; hazır değilse '' (2B resim kalır)
const yemUrl = {};
function yemResmi(yk) {
  if (yemUrl[yk]) return yemUrl[yk]; const M = model.yem; if (!M || !M.hazir || !api.hazir || !YEM[yk]) return '';
  const K = 160, p = M.pivot, gor = [], ag = []; for (const o of sahne.children) if (o !== isiklar) { gor.push([o, o.visible]); o.visible = o === p; } for (const k of M.N.kok.children) { ag.push([k, k.visible]); k.visible = k.name === YEM[yk].ad + '0'; }
  const p0 = p.position.clone(), r0 = p.rotation.clone(), s0 = p.scale.x; p.position.set(0, 0, 0); p.rotation.set(0.15, 0.35, 0); p.scale.setScalar(1); boyutla(K, K); kamO.left = -0.58; kamO.right = 0.58; kamO.top = 0.58; kamO.bottom = -0.58; kamO.updateProjectionMatrix(); kamO.position.set(0, 1.2, 6); kamO.lookAt(0, 0, 0); renderer.render(sahne, kamO);
  yemUrl[yk] = tuval.toDataURL('image/png'); for (const [k, v] of ag) k.visible = v; for (const [o, v] of gor) o.visible = v; p.position.copy(p0); p.rotation.copy(r0); p.scale.setScalar(s0); return yemUrl[yk];
}

// ---------- Canavarım ekranı ----------
const ek = { cv: null, ctx: null, el: null, kod: '', M: null, mod: '', t: 0, son: 0, raf: 0, ey: null, sira: [], bekle: 2.5, don: 0.35, donV: 0, tut: null, bak: { x: 0, y: 0, t: -9 }, basY: yeniYay(), basX: yeniYay(), kuy: yeniYay(), kan: yeniYay(), zipV: yeniYay(), kirp: 2, W: 0, H: 0, dpr: 1, agir: 0, bolum: 0, tut2: 0, sev: 0 };
const parca = [], havuz = {}; let geo = null;
function parcaAt(tur, renk, p, v, om, boy, yer = 1.6) {
  if (!geo) {
    const kl = new THREE.Shape(); kl.moveTo(0, -0.9); kl.bezierCurveTo(-1.5, 0.1, -0.95, 1.05, 0, 0.42); kl.bezierCurveTo(0.95, 1.05, 1.5, 0.1, 0, -0.9);
    const yl = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + Math.PI / 2, r = i % 2 ? 0.42 : 1; yl[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
    const x = { depth: 0.22, bevelEnabled: true, bevelSize: 0.16, bevelThickness: 0.16, bevelSegments: 3, curveSegments: 8 };
    geo = { kalp: new THREE.ExtrudeGeometry(kl, x), yildiz: new THREE.ExtrudeGeometry(yl, x), kirinti: new THREE.IcosahedronGeometry(1, 0), damla: new THREE.SphereGeometry(1, 8, 6) };
  }
  let o = (havuz[tur] || (havuz[tur] = [])).pop(); if (!o) { if (parca.length > 60) return; o = new THREE.Mesh(geo[tur], new THREE.MeshStandardMaterial({ roughness: 0.35, emissive: 0xffffff, emissiveIntensity: 0.18 })); sahne.add(o); }
  o.material.color.setHex(renk); o.material.emissive.setHex(renk); o.position.copy(p); o.visible = true; o.scale.setScalar(0.0001); parca.push({ o, tur, v, om, yas: 0, boy, yer, d: zar() * 6, dv: (zar() - 0.5) * 6 });
}
const _v = new THREE.Vector3(), _w = new THREE.Vector3();
function parcaKare(dt) {
  for (let i = parca.length - 1; i >= 0; i--) {
    const q = parca[i]; q.yas += dt; if (q.yas > q.om) { q.o.visible = false; havuz[q.tur].push(q.o); parca.splice(i, 1); continue; }
    q.v.y -= q.yer * dt; q.o.position.addScaledVector(q.v, dt); if (q.tur === 'kirinti' && q.o.position.y < 0.015) { q.o.position.y = 0.015; q.v.set(q.v.x * 0.5, Math.abs(q.v.y) * 0.3, q.v.z * 0.5); } q.d += q.dv * dt;
    if (q.tur === 'kirinti') q.o.rotation.set(q.d, q.d * 1.3, 0); else q.o.rotation.set(0, Math.sin(q.d) * 0.6, Math.sin(q.d * 1.4) * 0.25); q.o.scale.setScalar(q.boy * yum(0, 0.16, q.yas) * (1 - yum(q.om * 0.7, q.om, q.yas)));
  }
}
const kalpler = (n) => { for (let i = 0; i < n; i++) parcaAt('kalp', [0xff4d7a, 0xff7aa8, 0xff3355][i % 3], _v.set((zar() - 0.5) * 0.6, 0.72 + zar() * 0.2, 0.25), new THREE.Vector3((zar() - 0.5) * 0.35, 0.35 + zar() * 0.25, 0.1), 1.3 + zar() * 0.5, 0.032 + zar() * 0.016, 0); };
const yildizlar = (n, h = 0.45) => { for (let i = 0; i < n; i++) { const a = i / n * TAU + zar(); parcaAt('yildiz', [0xffd23c, 0xfff08a, 0xffb347][i % 3], _v.set(Math.cos(a) * 0.15, h, Math.sin(a) * 0.15), new THREE.Vector3(Math.cos(a) * (0.7 + zar() * 0.5), 0.9 + zar() * 0.8, Math.sin(a) * 0.7), 1.1 + zar() * 0.4, 0.034 + zar() * 0.018, 2.2); } };
const kirintilar = (y, p, n) => { for (let i = 0; i < n; i++) parcaAt('kirinti', YEM[y].renk[i % 3], p, new THREE.Vector3((zar() - 0.5) * 0.9, 0.3 + zar() * 0.7, 0.15 + zar() * 0.45), 0.9 + zar() * 0.4, 0.009 + zar() * 0.011, 3.6); };

function yerlestir(kutu, durum) { // durum: { mod: 'yok' | 'yumurta' | 'canavar', tur, bolum, bolumEn }
  if (!kutu || !kur()) return false;
  if (!ek.cv) { ek.cv = document.createElement('canvas'); ek.cv.className = 'cnv-3b'; ek.cv.setAttribute('aria-hidden', 'true'); ek.ctx = ek.cv.getContext('2d'); dokunKur(ek.cv); }
  const kod = durum.mod === 'canavar' ? String(durum.tur).slice(3) : 'yumurta', M = model[kod];
  kutu.appendChild(ek.cv); ek.el = kutu; ek.mod = durum.mod; ek.bolum = (durum.bolum || 0) / (durum.bolumEn || 3);
  const yemKoy = () => { const e = kutu.closest('#cnv-ekran'); if (e && kutu.isConnected) e.querySelectorAll('.cnv-yem').forEach((d) => { const r = d.querySelector('.cnv-yem-resim'), u = yemResmi(d.dataset.y || d.dataset.yem || ''); if (r && u) r.style.backgroundImage = `url(${u})`; }); };
  if (model.yem && model.yem.hazir) yemKoy(); else yukle('yem').then(yemKoy);
  if (durum.mod === 'canavar' && !durum.gor) yukle('yumurta');
  const hazirla = () => { if (ek.el !== kutu || !model[kod] || !model[kod].hazir) return; const buyuyor = ek.ey && (ek.ey.ad === 'buyu' || ek.ey.yeni); if (ek.kod !== kod && !buyuyor) { ek.kod = kod; ek.M = model[kod]; } kutu.classList.add('uc3'); dongu(); };
  if (M && M.hazir) hazirla(); else yukle(kod).then(hazirla);
  if (kod === 'Y') { yukle('Ga'); yukle('Gr'); yukle('Gk'); } return true;
}
const acikMi = () => ek.cv && ek.cv.isConnected && ek.cv.closest('.acik') && !document.hidden;
function dongu() { if (ek.raf || !acikMi()) return; ek.son = performance.now(); ek.raf = requestAnimationFrame(kare); }
document.addEventListener('visibilitychange', () => { if (!document.hidden) dongu(); });
function eylem(ad, ek2) { ek.ey = { ad, t: 0, ...ek2 }; }

// ---- eylemler: d'yi değiştirir; bitince true döner ----
const mutluYuz = (d, k) => { d.goz = Math.max(d.goz, k); d.mutlu = Math.max(d.mutlu, k); d.kas = Math.max(d.kas, k); };
const zipla = (d, t, T, h) => { const u = t / T; if (u < 0 || u > 1.25) return; d.ez += tepe(0, 0.12, 0.14, 0.24, u) * 0.16 + tepe(0.95, 1.02, 1.03, 1.25, u) * 0.17; const f = sik((u - 0.17) / 0.8), y = 4 * f * (1 - f); d.zip += y * h; d.ez -= (tepe(0.17, 0.3, 0.32, 0.55, u) + tepe(0.75, 0.88, 0.9, 1, u)) * 0.07; d.havada = Math.max(d.havada || 0, y); };
const EYLEM = {
  bak(d, t) { const k = tepe(0, 0.35, 2.1, 2.5, t), x = Math.sin(yum(0.7, 1.4, t) * Math.PI - Math.PI / 2) * -1; d.basY += x * 0.55 * k; d.ix = x * k; d.kas = tepe(1, 1.2, 1.8, 2, t) * 0.7; d.kapa = k * 0.9; return t > 2.5; },
  bas(d, t) { const k = tepe(0, 0.25, 1.5, 1.9, t); d.basZ += 0.36 * k; d.kas = k; d.kapa = 0.85 * k; d.iy = 0.4 * k; d.kabuk = k * 0.05; return t > 1.9; },
  esne(d, t) { const k = tepe(0.2, 0.9, 1.7, 2.2, t); d.ac = k; d.goz = Math.max(d.goz, tepe(0.35, 0.8, 1.9, 2.4, t)); d.basX -= 0.3 * k; d.gogX -= 0.1 * k; d.kan += 0.7 * k; d.kol[2] += 0.7 * k * (d.iki ? 1 : 0); d.kapa = tepe(0, 0.15, 0.2, 0.5, t) + tepe(2.1, 2.3, 2.5, 2.8, t); d.ez -= 0.05 * k; d.titre = k * 0.012; return t > 2.8; },
  kovala(d, t) { const T = 1.9, u = sik(t / T); d.don += yum(0, 1, u) * TAU * 2; d.basY += 0.75 * tepe(0, 0.15, 0.85, 1, u); d.kuyY += 0.9 * tepe(0, 0.15, 0.85, 1, u); d.ix = tepe(0, 0.1, 0.9, 1, u); d.yuru = tepe(0, 0.1, 0.88, 1, u); d.bas0 = tepe(1.9, 2.05, 2.9, 3.2, t); d.basZ += Math.sin(t * 9) * 0.13 * d.bas0; d.goz = Math.max(d.goz, 0.45 * d.bas0); return t > 3.2; }, // kuyruk kovalar, başı döner
  kanat(d, t) { const k = tepe(0, 0.3, 1.3, 1.7, t); d.kan += k * (0.35 + Math.sin(t * 17) * 0.55); d.kanUc = Math.sin(t * 17 - 0.9) * 0.35 * k; d.zip += 0.05 * k * (1 + Math.sin(t * 17 + 1.5) * 0.3); d.basX -= 0.12 * k; d.kas = k; d.arX = [0.25 * k, 0.25 * k]; return t > 1.7; },
  hopla(d, t) { zipla(d, t, 0.6, 0.13); d.kan += (d.havada || 0) * 0.7; d.kas = 0.6; return t > 0.8; },
  sevin(d, t, e) { // iki büyük zıplama, havada dönüş, kanat çırpma, kuyruk sallama, kalpler
    zipla(d, t, 0.62, 0.2); zipla(d, t - 0.68, 0.62, 0.2); zipla(d, t - 1.4, 0.8, 0.27); const h = d.havada || 0, k = tepe(0, 0.15, 2.2, 2.7, t);
    d.don += yum(1.52, 2.05, t) * TAU; mutluYuz(d, k); d.ac = 0.55 * k; d.kan += h * (0.6 + Math.sin(t * 26) * 0.4) + k * 0.1; d.kanUc = h * Math.sin(t * 26 - 1) * 0.3; d.kuyY += Math.sin(t * 19) * 0.6 * k; d.basZ += Math.sin(t * 9.5) * 0.13 * k;
    if (d.iki) { d.kol[2] += 0.95 * k; d.kol[0] = Math.sin(t * 22) * 0.2 * k; d.arX = [-0.35 * h, 0.35 * h]; } else { d.onX = [-0.75 * h, -0.55 * h]; d.arX = [0.6 * h, 0.75 * h]; d.govX -= 0.18 * h; }
    if (!e.a && t > 0.35) { e.a = 1; kalpler(4); } if (!e.b && t > 1.05) { e.b = 1; kalpler(4); } if (!e.c && t > 1.95) { e.c = 1; kalpler(5); yildizlar(8, 0.7); } return t > 2.8; },
  oksa(d, t) { const k = tepe(0, 0.2, 1.3, 1.8, t); mutluYuz(d, k); d.kapa = 0.9 * k; d.yanak = 0.4 * k; d.basX += 0.12 * k; d.basZ += Math.sin(t * 5) * 0.16 * k + ek.bak.x * 0.15 * k; d.kuyY += Math.sin(t * 13) * 0.5 * k; d.ez += 0.05 * k; d.kan -= 0.15 * k; return t > 1.8; },
  gidik(d, t) { const k = tepe(0, 0.12, 1.2, 1.7, t); mutluYuz(d, k); d.ac = k * (0.6 + 0.4 * Math.sin(t * 20)); d.govZ += Math.sin(t * 24) * 0.09 * k; d.basZ -= Math.sin(t * 24) * 0.1 * k; d.basX -= 0.2 * k; d.ez += Math.abs(Math.sin(t * 12)) * 0.05 * k; d.kol[1] += 0.9 * k * (d.iki ? 1 : 0); d.kol[2] -= 0.2 * k * (d.iki ? 1 : 0); d.arX = [Math.sin(t * 24) * 0.25 * k, -Math.sin(t * 24) * 0.25 * k]; d.kuyY += Math.sin(t * 21) * 0.5 * k; return t > 1.7; },
  ye: yeEylem, buyu: buyuEylem, catla: catlaEylem,
};
// Yemek: görür, uzanır, ağzını açar, üç ısırık, yanakları şişerek çiğner, yutar; sonra sevinir
const ISIR = [0.62, 1.32, 2.02], YE_SON = 3.35;
function yeEylem(d, t, e) {
  const b = BICIM[ek.kod], Y = model.yem, y = YEM[e.yem], ag = _w.set(...b.agiz); let ac = 0, on = 0;
  d.kapa = 0; ISIR.forEach((q) => { ac = Math.max(ac, tepe(q - 0.34, q - 0.1, q - 0.05, q + 0.03, t)); on = Math.max(on, tepe(q - 0.2, q, q + 0.05, q + 0.3, t)); });
  let n = 0; for (const q of ISIR) if (t > q) n++; const son = n ? ISIR[n - 1] : 9, cg = n ? yum(son, son + 0.05, t) * (1 - (n < 3 ? yum(ISIR[n] - 0.36, ISIR[n] - 0.3, t) : yum(3.0, 3.1, t))) : 0;
  const cig = 0.5 + 0.5 * Math.cos((t - son) * 17); d.ac = ac; d.kapa = cg * (0.72 + 0.28 * cig); d.yanak = cg * (0.65 + 0.55 * (1 - cig)); d.basX += on * 0.2 + cg * (cig - 0.5) * 0.07; d.basZ += cg * Math.sin((t - son) * 8.5) * 0.06; d.gogX += on * 0.07; d.on += on * 0.03;
  if (n < 3) { d.iy = -0.55 * yum(0.1, 0.3, t); d.kas = 0.9 * yum(0.05, 0.25, t); } else mutluYuz(d, tepe(2.1, 2.3, 3.3, 3.6, t));
  d.kuyY += Math.sin(t * 12) * 0.35; const yut = tepe(3.05, 3.15, 3.2, 3.35, t); d.basX -= yut * 0.2; d.ez += Math.sin(yum(3.08, 3.36, t) * TAU) * 0.07; d.kan += on * 0.25;
  if (d.iki) { const k = yum(0.12, 0.42, t) * (1 - yum(2.05, 2.4, t)); d.kol[1] += 1.05 * k; d.kol[0] -= 0.35 * k; d.kol[2] += 0.18 * k; }
  if (Y && Y.hazir) { // yem: yukarıdan süzülür, ağız önünde durur, ısırıkla küçülür
    const g = Y.N; if (g.ates) g.ates.visible = false; Y.pivot.visible = t < ISIR[2] + 0.03; for (const k in YEM) for (let i = 0; i < 3; i++) g[YEM[k].ad + i].visible = k === e.yem && i === Math.min(n, 2);
    const f = yum(0, 0.42, t), s = b.yem * (0.6 + 0.4 * f) * (t > 1.95 ? 1 - 0.75 * yum(1.86, 2.03, t) : 1), gel = yum(1.82, 2.02, t), P = Y.pivot; P.scale.setScalar(s * 1.25);
    P.position.set(ag.x + (1 - f) * -0.55, ag.y - 0.035 + (1 - f) * 0.35 + Math.sin(f * Math.PI) * 0.16 + (1 - on) * Math.sin(t * 6) * 0.006, ag.z + b.yem * 0.52 - gel * b.yem * 0.62); P.rotation.set(0.1, (1 - f) * -4 + 0.25 * n, (1 - f) * 1.6);
    P.position.applyAxisAngle(YUKARI, ek.M.pivot.rotation.y).add(ek.M.pivot.position); P.rotation.y += ek.M.pivot.rotation.y;
    if (n > (e.n || 0)) { e.n = n; ag.applyAxisAngle(YUKARI, ek.M.pivot.rotation.y).add(ek.M.pivot.position); ag.z += 0.03; kirintilar(e.yem, ag, 9); if (n === 1 && e.ses) e.ses(); }
  }
  if (t < YE_SON) return false; if (Y && Y.pivot) Y.pivot.visible = false; if (e.yeni) { eylem('buyu', { yeni: e.yeni, buyudu: e.buyudu }); return false; } eylem('sevin'); return false;
}
const YUKARI = new THREE.Vector3(0, 1, 0);
function buyuEylem(d, t, e) { // ışıldayarak döner, yeni biçimiyle çıkar
  const T = 1.15; d.don += (t < T ? Math.pow(t / T, 2.2) * TAU * 3 : (1 - Math.pow(1 - sik((t - T) / 0.8), 3)) * TAU * 2); d.zip += 0.12 * tepe(0.2, 0.9, 1.3, 1.9, t); const p = tepe(0.3, T, T, T + 0.55, t); d.parla = p; d.kan += 0.5 * tepe(0.2, 0.8, 1.6, 2, t);
  d.olcek = t < T ? 1 - 0.45 * yum(0.4, T, t) : ara(0.55, 1, 1 - Math.pow(1 - sik((t - T) / 0.7), 3)) + 0.16 * tepe(T + 0.2, T + 0.42, T + 0.45, T + 0.75, t); mutluYuz(d, tepe(0.1, 0.3, 1.9, 2.3, t));
  if (t > T && !e.gecti) { if (!model[e.yeni] || !model[e.yeni].hazir) { if (model[e.yeni] && model[e.yeni].hata) { ek.ey = null; return true; } yukle(e.yeni); e.t = T - 0.02; return false; } e.gecti = true; ek.M.pivot.visible = false; parlat(ek.M, 0); ek.kod = e.yeni; ek.M = model[e.yeni]; yildizlar(18); if (e.buyudu) e.buyudu(); }
  if (t > 2.1) { eylem('sevin'); } return false;
}
function catlaEylem(d, t, e) { // yumurta titrer, çatlar, kapağı uçar, yavru fırlar
  const Y = model.yumurta; if (!Y || !Y.hazir) { d.olcek = 0.001; if (Y && Y.hata) return true; e.t = 0; return false; }
  const N = Y.N, T = 1.35, w = (tepe(0.05, 0.15, 0.3, 0.4, t) * 0.09 + tepe(0.5, 0.6, 0.78, 0.86, t) * 0.14 + tepe(0.92, 1, 1.3, 1.36, t) * 0.2) * Math.sin(t * 46), ac = yum(0.5, 0.6, t) * 0.012 + yum(0.95, 1.05, t) * 0.028, u = Math.max(0, t - T);
  Y.pivot.visible = t < 2.6; Y.pivot.rotation.set(0, 0.2, w); Y.pivot.scale.setScalar(0.9 * (1 - yum(T + 0.22, T + 0.5, t)) + 0.0001); Y.pivot.position.set(0, 0, 0); N.ust.position.set(u * 0.75, 0.5 + ac + u * 1.9 - u * u * 3.4, -u * 0.4); N.ust.rotation.set(u * 2, 0, ac * 3 - u * 6); N.ust.visible = u < 1; N.ic.scale.setScalar((1 + 0.05 * Math.sin(t * 20)) * (1 - yum(T, T + 0.15, t)) + 0.001);
  const c = 1 - Math.pow(1 - sik(u / 0.45), 3); d.olcek = u > 0 ? 0.45 + 0.55 * c : 0.001; d.zip += u > 0 ? 0.12 + 0.27 * Math.sin(sik(u / 0.85) * Math.PI) - 0.12 * yum(0.5, 0.85, u) : 0; d.kol[2] += tepe(0, 0.1, 0.7, 1, u) * 0.9; d.kan += tepe(0, 0.1, 0.7, 1, u) * 0.7; d.ac = tepe(0, 0.1, 0.8, 1.1, u); d.ez += tepe(0.84, 0.9, 0.92, 1.1, u) * 0.18; d.kabuk = -tepe(0.7, 0.8, 0.85, 1.2, u) * 0.2; d.don -= ek.don * (1 - yum(0.8, 1.4, u));
  if (u > 0 && !e.p) { e.p = 1; yildizlar(20, 0.6); for (let i = 0; i < 14; i++) parcaAt('kirinti', [0xe2cdf6, 0xa864e6, 0xfff0c0][i % 3], _v.set(0, 0.65, 0), new THREE.Vector3((zar() - 0.5) * 2, 0.8 + zar(), (zar() - 0.3) * 1.4), 1.2, 0.014 + zar() * 0.016, 3.6); }
  if (t > 2.7) { Y.pivot.visible = false; N.ust.visible = true; eylem('sevin'); } return false;
}
// Kendi kendine yaptıkları (karışık sırayla, ardışık aynısı gelmez)
const KENDI = ['bak', 'bas', 'kanat', 'esne', 'hopla', 'kovala'];
function kendi() { let a = KENDI[Math.floor(zar() * KENDI.length)]; if (a === ek.sonKendi) a = KENDI[(KENDI.indexOf(a) + 1) % KENDI.length]; ek.sonKendi = a; eylem(a); }

function dokunKur(cv) {
  const yer = (e) => { const r = cv.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2]; };
  cv.addEventListener('pointermove', (e) => { const [x, y] = yer(e); ek.bak = { x: sik((x + 1) / 2) * 2 - 1, y, t: ek.t }; if (ek.tut) { const dx = e.clientX - ek.tut.x; ek.tut.x = e.clientX; ek.tut.yol += Math.abs(dx); ek.don += dx * 0.011; ek.donV = dx * 0.5; } });
  cv.addEventListener('pointerdown', (e) => { const [x, y] = yer(e); ek.tut = { x: e.clientX, yol: 0, y }; ek.bak = { x, y, t: ek.t }; try { cv.setPointerCapture(e.pointerId); } catch (_) {} });
  const birak = (e) => { const q = ek.tut; ek.tut = null; if (!q || q.yol > 8 || e.type === 'pointercancel') return; if (ek.mod === 'yumurta') { ek.durt = ek.t; return; } if (ek.mod !== 'canavar' || (ek.ey && ['ye', 'buyu', 'catla'].includes(ek.ey.ad))) return; if (q.y > 0.02) { eylem('oksa'); kalpler(3); } else eylem('gidik'); if (api.dokunma) api.dokunma(q.y > 0.02 ? 'oksa' : 'gidik'); };
  cv.addEventListener('pointerup', birak); cv.addEventListener('pointercancel', birak);
}

function kare(simdi) {
  ek.raf = 0; if (!acikMi() || !api.hazir) return; const ham = (simdi - ek.son) / 1000, dt = Math.min(0.05, Math.max(0.001, ham)); ek.son = simdi; adim(dt); if (ham > 0.026 && ham < 0.2) ek.agir++; else ek.agir = Math.max(0, ek.agir - 0.5); if (ek.agir > 30 && ek.dpr > 1) { ek.dpr = 1; ek.agir = 0; } ek.raf = requestAnimationFrame(kare);
}
function adim(dt) {
  const w = ek.cv.clientWidth || 300, h = ek.cv.clientHeight || 220, D = Math.min(ek.dpr0 || (ek.dpr0 = ek.dpr = Math.min(2, window.devicePixelRatio || 1)), ek.dpr), W = Math.round(w * D), H = Math.round(h * D); if (W !== ek.W || H !== ek.H) { ek.W = W; ek.H = H; ek.cv.width = W; ek.cv.height = H; }
  ek.t += dt; const t = ek.t; for (const k in model) if (model[k].pivot && k !== 'yem') model[k].pivot.visible = false;
  if (ek.mod !== 'canavar') yumurtaKare(t); else if (ek.M && BICIM[ek.kod]) canavarKare(t, dt);
  parcaKare(dt); kamP.aspect = W / H; const uz = 3.5 * Math.max(1, 1.02 / kamP.aspect); kamP.position.set(0, 0.62 + 0.5, uz); kamP.lookAt(0, 0.63, 0); kamP.updateProjectionMatrix();
  boyutla(W, H); renderer.render(sahne, kamP); ek.ctx.clearRect(0, 0, W, H); ek.ctx.drawImage(tuval, 0, 0); sayac.kare++;
}
function yumurtaKare(t) {
  const M = model.yumurta; if (!M || !M.hazir) return; const N = M.N, yok = ek.mod === 'yok', q = (t % 3.2) / 3.2, du = t - (ek.durt === undefined ? -9 : ek.durt), s = tepe(0.55, 0.62, 0.8, 0.92, q) * Math.sin(t * 24) * (0.05 + ek.bolum * 0.08) + (du < 0.9 ? Math.sin(du * 30) * 0.16 * (1 - du / 0.9) : 0);
  M.pivot.visible = true; M.pivot.scale.setScalar(0.92); M.pivot.position.set(0, Math.max(0, Math.sin(yum(0.8, 0.95, q) * Math.PI)) * 0.05 * (yok ? 0 : 1), 0); M.pivot.rotation.set(0, t * 0.35 + ek.don, s); const ac = ek.bolum * 0.016 * (1 + Math.sin(t * 5) * 0.3) + Math.abs(s) * 0.06 * ek.bolum;
  N.ust.visible = true; N.ust.position.set(0, 0.5 + ac, 0); N.ust.rotation.set(0, 0, s * 0.25 * ek.bolum); N.ic.visible = !yok; N.ic.scale.setScalar(1 + Math.sin(t * 6) * 0.02);
  for (const m of M.mal) { if (!m.userData.r) m.userData.r = m.color.clone(); m.color.copy(m.userData.r); if (yok) m.color.multiplyScalar(0.05); } golge.scale.set(0.95, 0.7, 1); golge.position.set(0, 0.002, 0); golge.visible = true;
}
function canavarKare(t, dt) {
  const b = BICIM[ek.kod], d = bos(); d.iki = b.tip === IKI; d.yuru = 0; d.olcek = 1; d.parla = 0; d.titre = 0; let M = ek.M;
  // her zaman: soluk, kırpma, bakış, kuyruk
  d.ez = Math.sin(t * 2.5) * 0.014; d.gogX = Math.sin(t * 2.5) * 0.02; d.basX = Math.sin(t * 2.5 - 0.6) * 0.025; d.basZ = Math.sin(t * 0.9) * 0.04; d.kan = Math.sin(t * 2.5 - 0.3) * 0.07; d.kuyY = Math.sin(t * 2.1) * 0.26; d.kuyX = Math.sin(t * 1.3) * 0.05; if (d.iki) d.kol[2] = Math.sin(t * 2.5 - 0.4) * 0.07;
  ek.kirp -= dt; if (ek.kirp < 0) { d.goz = Math.sin(sik(-ek.kirp / 0.17) * Math.PI); if (ek.kirp < -0.17) ek.kirp = zar() < 0.2 ? 0.12 : 1.8 + zar() * 2.8; }
  if (t - ek.bak.t < 2.5) { d.ix = ek.bak.x; d.iy = ek.bak.y * 0.8; d.basY += ek.bak.x * 0.3; d.basX -= ek.bak.y * 0.12; }
  if (b.ucar) { const f = t * 8.2; d.zip += 0.13 + Math.sin(t * 2) * 0.03; d.kan += 0.1 + Math.sin(f) * 0.5; d.kanUc += Math.sin(f - 0.9) * 0.35; d.onX = [-0.45 + Math.sin(t * 2) * 0.1, -0.35 - Math.sin(t * 2) * 0.1]; d.arX = [0.45, 0.38]; d.govX = -0.06; }
  if (ek.ey) { ek.ey.t += dt; const e = ek.ey; if (EYLEM[e.ad](d, e.t, e) && ek.ey === e) { ek.ey = null; ek.bekle = 1.6 + zar() * 2.6; } M = ek.M; } else if (!ek.tut && (ek.bekle -= dt) < 0) kendi();
  if (d.yuru) yuru(d, M, t * 17, d.yuru);
  // ikincil hareket: baş, kuyruk ve kanat gövdeyi yaylanarak izler
  const vz = (d.zip - (ek.zipO || 0)) / dt; ek.zipO = d.zip; d.kuyX += -yay(ek.zipV, Math.max(-3, Math.min(3, vz)) * 0.13, 120, 14, dt); d.basY = yay(ek.basY, d.basY, 190, 20, dt); d.basX += ek.zipV.x * 0.35; d.kan += -ek.zipV.x * 0.5; d.kabuk += ek.zipV.x * 0.12;
  if (!ek.tut) { ek.don += ek.donV * dt; ek.donV *= Math.exp(-3 * dt); const h = Math.atan2(Math.sin(ek.don - 0.35), Math.cos(ek.don - 0.35)); if (Math.abs(ek.donV) < 0.4) ek.don = 0.35 + h * Math.exp(-1.1 * dt); }
  const B = ek.M; uygula(B, d, t); parlat(B, d.parla * 0.95); const a = ek.don + d.don; B.pivot.visible = d.olcek > 0.01; B.pivot.rotation.set(0, a, 0); B.pivot.scale.setScalar(d.olcek); B.pivot.position.set(-b.uz * Math.sin(a) * 0.8 + Math.sin(t * 60) * d.titre, 0, -b.uz * Math.cos(a) * 0.8);
  const g = (1 - Math.min(0.5, d.zip * 1.3)) * Math.max(0.4, d.olcek); golge.visible = true; golge.scale.set((d.iki ? 0.85 : 0.8) * g, (d.iki ? 0.75 : 1.15) * g, 1); golge.position.set(0, 0.002, 0); golge.rotation.z = a; golge.material.opacity = g;
}

const api = {
  hazir: false, hata: '', sonHata: '', sayac, model, ek, yukle, pet, uc3: (tur) => { const M = model[String(tur).slice(3)]; return !!(M && M.hazir && !M.hata && api.hazir && BICIM[M.kod]); }, canliT, hal: (o) => _hal.get(o), oynat(o, ad) { const h = _hal.get(o); if (h) h.ey = { ad, t: 0, a: 1, b: 1, c: 1 }; }, nesne, yemResmi, yerlestir, dongu,
  // yem: 'a' | 'r' | 'k'; yeniTur verilirse yedikten sonra büyür. Ses ve yazı çağıranın verdiği işlevlerle, tam anında gelir.
  ye(yem, yeniTur, { ses, buyudu } = {}) { if (!api.aktif()) return false; const y = yeniTur ? String(yeniTur).slice(3) : ''; if (y) yukle(y); if (ek.ey && ek.ey.ad === 'buyu') return false; const o = ek.ey && ek.ey.ad === 'ye' ? ek.ey : null; eylem('ye', { yem, ses, yeni: y || (o && o.yeni) || '', buyudu: buyudu || (o && o.buyudu) }); return true; },
  catla() { if (ek.mod !== 'canavar') return false; eylem('catla'); return true; }, sevin() { if (api.aktif()) eylem('sevin'); },
  aktif: () => !!(ek.M && BICIM[ek.kod] && ek.mod === 'canavar' && api.hazir && acikMi()),
  // sınama: saniye saniye ilerletir (gerçek zaman beklemeden); eylem adı verilebilir
  _adim: (dt) => adim(dt), _eylem: eylem, _pisir: (kod, t, i) => pisir(model[kod], t, i), EYLEM: Object.keys(EYLEM),
};
window.Canavar3B = api;
