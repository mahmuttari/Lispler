// birlik_kare.mjs'in sayfası (BRL2)
import * as THREE from '/www/lib/three.module.min.js';
import { GLTFLoader } from '/www/lib/GLTFLoader.js';
const HUCRE = 256, YON = 8;
const cizici = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
cizici.setSize(HUCRE * 2, HUCRE * 2); cizici.setClearColor(0, 0); // iki kat çiz, küçült: kenarlar pürüzsüz
cizici.outputColorSpace = THREE.SRGBColorSpace;

function resimAl(url) { return new Promise((t, h) => { const i = new Image(); i.onload = () => t(i); i.onerror = () => h(new Error(url)); i.src = url; }); }

// Görünüşü kabart: zeminden ayrılan biçim + kenara uzaklık = yuvarlak kesitli iki yüzlü ağ. Birim: boy 1, merkez 0.
async function kabart(url, sec) {
  const im = await resimAl(url), W = im.naturalWidth, H = im.naturalHeight, k = document.createElement('canvas');
  k.width = W; k.height = H; const c = k.getContext('2d', { willReadFrequently: true }); c.fillStyle = '#d9d9d9'; c.fillRect(0, 0, W, H); c.drawImage(im, 0, 0);
  const v = c.getImageData(0, 0, W, H), d = v.data, zem = [d[0], d[1], d[2]];
  let x0 = W, x1 = 0, y0 = H, y1 = 0; const m = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) {
    const f = Math.max(Math.abs(d[i * 4] - zem[0]), Math.abs(d[i * 4 + 1] - zem[1]), Math.abs(d[i * 4 + 2] - zem[2]));
    m[i] = Math.min(1, Math.max(0, (f - 10) / 14)); d[i * 4 + 3] = m[i] * 255;
    if (m[i] > 0.5) { const x = i % W, y = (i / W) | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  }
  // zemin rengindeki iç lekeler (beyaz gövde) dolsun: dışarıdan taşma
  const dis = new Uint8Array(W * H), yig = [0]; dis[0] = 1;
  while (yig.length) { const i = yig.pop(), x = i % W, y = (i / W) | 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + a, Y = y + b; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const j = Y * W + X; if (!dis[j] && m[j] < 0.5) { dis[j] = 1; yig.push(j); } } }
  const delik = sec.delik; // yayın içi gerçekten boş
  for (let i = 0; i < W * H; i++) if (!dis[i] && !delik) { m[i] = 1; d[i * 4 + 3] = 255; }
  c.putImageData(v, 0, 0);
  // kenar rengi dışa taşsın: ağın kenarında zemin rengi görünmesin
  const kesik = document.createElement('canvas'); kesik.width = W; kesik.height = H; kesik.getContext('2d').drawImage(k, 0, 0);
  c.globalCompositeOperation = 'destination-over';
  for (const u of [2, 4, 7, 11, 16]) for (let a = 0; a < 16; a++) c.drawImage(kesik, Math.cos(a * Math.PI / 8) * u * W / 1000, Math.sin(a * Math.PI / 8) * u * W / 1000);
  const N = 150, olc = Math.max(x1 - x0, y1 - y0), ad = olc / N, nx = Math.ceil((x1 - x0) / ad) + 3, ny = Math.ceil((y1 - y0) / ad) + 3;
  const dolu = (i, j) => { const x = Math.round(x0 + (i - 1) * ad), y = Math.round(y0 + (j - 1) * ad); return x >= 0 && y >= 0 && x < W && y < H && m[y * W + x] > 0.5; };
  const bos = []; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) if (!dolu(i, j)) bos.push([i, j]);
  const D = sec.kalin * N, R = Math.ceil(D) + 1;
  const uz = (i, j) => { if (!dolu(i, j)) return 0; let e = D; for (let b = -R; b <= R; b++) for (let a = -R; a <= R; a++) { const q = Math.hypot(a, b); if (q < e && !dolu(i + a, j + b)) e = q; } return e; };
  const namlu = sec.namlu; let ust = [], alt = [];
  const poz = [], uv = [], idx = [], z = new Float32Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const e = uz(i, j); let q = Math.sqrt(Math.max(0, 2 * D * e - e * e));
    if (namlu) { const Y = (j - 1) / (ny - 3), r = namlu.r, f = (Y - namlu.y) / r; if (Math.abs(f) < 1 && dolu(i, j)) q = Math.max(q, Math.sqrt(1 - f * f) * r * (ny - 3) * Math.min(1, Math.sqrt(uzX(i) / 14))); }
    z[j * nx + i] = q;
  }
  function uzX(i) { return Math.max(0, i - 1); } // arka uç yuvarlak, ağız düz
  for (const yuz of [1, -1]) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    poz.push((i - (nx - 1) / 2) / N, ((ny - 1) / 2 - j) / N, yuz * z[j * nx + i] / N * (sec.derin || 1));
    uv.push((x0 + (i - 1) * ad) / W, 1 - (y0 + (j - 1) * ad) / H);
  }
  for (const yuz of [0, 1]) { const o = yuz * nx * ny; for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = o + j * nx + i, b = a + 1, e = a + nx, f = e + 1; if (!(z[a - o] || z[b - o] || z[e - o] || z[f - o])) continue; if (yuz) idx.push(a, b, e, b, f, e); else idx.push(a, e, b, b, e, f); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(poz, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const t = new THREE.CanvasTexture(k); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const o = new THREE.Group(); o.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: t, roughness: 0.6, side: THREE.DoubleSide })));
  if (namlu) { // ağız: önden görünüşün çemberi
    const oi = await resimAl(namlu.on), a = document.createElement('canvas'), n = 256; a.width = a.height = n; const [ox, oy, or] = namlu.cember;
    a.getContext('2d').drawImage(oi, (ox - or) * oi.naturalWidth, oy * oi.naturalHeight - or * oi.naturalWidth, 2 * or * oi.naturalWidth, 2 * or * oi.naturalWidth, 0, 0, n, n);
    const at = new THREE.CanvasTexture(a); at.colorSpace = THREE.SRGBColorSpace;
    const h = (ny - 3) / N, disk = new THREE.Mesh(new THREE.CircleGeometry(namlu.r * h, 40), new THREE.MeshStandardMaterial({ map: at, roughness: 0.7 }));
    disk.rotation.y = Math.PI / 2; disk.position.set((nx - 3) / 2 / N + 0.004, (0.5 - namlu.y) * h, 0); o.add(disk);
  }
  return o;
}

const G = '/gorsel/meshy-girdi/brl-';
const SILAH = {
  yay: () => kabart(G + 'yay/1-on.jpg', { kalin: 0.05, delik: true }),
  kargi: () => kabart(G + 'kargi/1-on.jpg', { kalin: 0.04 }),
  kalkan: () => kabart(G + 'kalkan/1-on.jpg', { kalin: 0.09 }),
  asa: () => kabart(G + 'asa/1-on.jpg', { kalin: 0.065 }),
  gulle: () => kabart(G + 'gulle/2-yan.jpg', { kalin: 0.09, namlu: { y: 0.36, r: 0.3, on: G + 'gulle/1-on.jpg', cember: [0.5, 0.42, 0.25] } }),
};
export const AYAR = {};
window.THREE = THREE; window.AYAR = AYAR; window.kabart = kabart; window.SILAH = SILAH;

const sahne = new THREE.Scene();
sahne.add(new THREE.HemisphereLight(0xffffff, 0xb9a78f, 2.3));
const gunes = new THREE.DirectionalLight(0xfff4e0, 2.2); gunes.position.set(-1.2, 3, 2); sahne.add(gunes);
const yukle = new GLTFLoader();
async function modelAl(tur) {
  const g = await yukle.loadAsync('/glb/' + tur + '.glb'), o = g.scene;
  o.traverse((n) => { if (n.isMesh) { n.frustumCulled = false; n.material.metalness = 0; n.material.metalnessMap = null; n.material.roughness = Math.max(0.6, n.material.roughness); if (n.material.map) n.material.map.anisotropy = 8; } });
  const k = new THREE.Box3().setFromObject(o, true), boy = k.max.y - k.min.y; console.log(tur, 'boy', boy.toFixed(3));
  const kok = new THREE.Group(); o.scale.multiplyScalar(1 / boy); kok.add(o);
  const mix = new THREE.AnimationMixer(o), an = {}; for (const a of g.animations) an[a.name] = a;
  const kemik = {}; o.traverse((n) => { if (n.isBone) kemik[n.name.replace(/^mixamorig:?/, '')] = n; });
  let deri = null; o.traverse((n) => { if (n.isSkinnedMesh) deri = n.skeleton; });
  // dinlenme duruşu: dosyadaki ilk kemik değerleri
  const ilk = Object.values(kemik).map((b) => [b, b.position.clone(), b.quaternion.clone(), b.scale.clone()]);
  deri = { pose() { for (const [b, p, q, s] of ilk) { b.position.copy(p); b.quaternion.copy(q); b.scale.copy(s); } } };
  return { o, kok, mix, an, kemik, deri };
}
function dur(m, ad, t) { m.mix.stopAllAction(); m.deri.pose(); if (!ad) { m.o.updateMatrixWorld(true); m.kok.updateMatrixWorld(true); return; } const a = m.mix.clipAction(m.an[ad]); a.reset().play(); m.mix.setTime(0); a.time = Math.min(t, m.an[ad].duration - 0.001); m.mix.update(0);
  // kök yerinde kalsın (yürüyüş ilerlemesi oyunda)
  m.kemik.Hips.position.x = 0; m.kemik.Hips.position.z = 0; m.kok.updateMatrixWorld(true); }
function kamera(aci, gen, merkez) { const c = new THREE.OrthographicCamera(-gen / 2, gen / 2, gen / 2, -gen / 2, 0.1, 20), r = aci * Math.PI / 180; c.position.set(0, merkez + Math.sin(r) * 6, Math.cos(r) * 6); c.lookAt(0, merkez, 0); return c; }

window.ciz = async (tur, aci, bakIste) => {
  const m = await modelAl(tur); sahne.add(m.kok);
  const tuval = document.createElement('canvas'), c = tuval.getContext('2d'); c.imageSmoothingQuality = 'high';
  if (bakIste) {
    const S = 12, adlar = Object.keys(m.an), B = 150; tuval.width = S * B; tuval.height = adlar.length * B; c.fillStyle = '#7a9a6a'; c.fillRect(0, 0, tuval.width, tuval.height);
    const kam = kamera(20, 1.9, 0.5); m.kok.rotation.y = Math.PI / 4;
    adlar.forEach((ad, j) => { for (let i = 0; i < S; i++) { const t = m.an[ad].duration * i / S; dur(m, ad, t); cizici.render(sahne, kam); c.drawImage(cizici.domElement, i * B, j * B, B, B); c.fillStyle = '#fff'; c.fillText((i ? '' : ad + ' ') + t.toFixed(2), i * B + 4, j * B + 12); } });
  } else await window.sayfaCiz(m, tur, aci, tuval, c, { dur, kamera, sahne, cizici, HUCRE, YON });
  sahne.remove(m.kok);
  return tuval.toDataURL('image/png');
};

// ---- Kollar: iki kemikli çözüm (omuz-dirsek-el). Karakter uzayı: ön +z, sağ -x, yukarı +y, boy 1.
const V = (x, y, z) => new THREE.Vector3(x, y, z), wp = (b) => b.getWorldPosition(V(0, 0, 0));
function cevir(b, ucu, hedefYon) {
  const q = new THREE.Quaternion().setFromUnitVectors(wp(ucu).sub(wp(b)).normalize(), hedefYon.clone().normalize());
  const w = b.getWorldQuaternion(new THREE.Quaternion()).premultiply(q); b.quaternion.copy(b.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(w)); b.updateMatrixWorld(true);
}
function kol(m, yan, h) {
  const a = m.kemik[yan + 'Arm'], b = m.kemik[yan + 'ForeArm'], e = m.kemik[yan + 'Hand'], s = wp(a), L1 = wp(b).distanceTo(s), L2 = wp(e).distanceTo(wp(b));
  const d = h.clone().sub(s); let u = d.length(); const en = (L1 + L2) * 0.99; if (u > en) { d.multiplyScalar(en / u); u = en; }
  const n = d.clone().normalize(), kut = V(yan === 'Right' ? -0.7 : 0.7, -1, -0.2); kut.addScaledVector(n, -kut.dot(n)).normalize();
  const x = (L1 * L1 - L2 * L2 + u * u) / (2 * u), y = Math.sqrt(Math.max(0, L1 * L1 - x * x));
  const dir = s.clone().addScaledVector(n, x).addScaledVector(kut, y);
  cevir(a, b, dir.sub(s)); cevir(b, e, s.clone().add(d).sub(wp(b)));
}
const elYer = (m, yan) => { const e = wp(m.kemik[yan + 'Hand']), o = m.kemik[yan + 'HandMiddle1']; return o ? e.lerp(wp(o), 0.7) : e; };

// silah: boy, tutma noktası, taşıma/nişan duruşları. r = [x,y,z] derece (YXZ)
const D = Math.PI / 180, ONE = -90; // görüntünün +x'i öne baksın
const TAK = {
  okcu: { L: ['yay', 0.8, [0.06, 0, 0]] },
  mizrak: { R: ['kargi', 0.86, [0, -0.02, 0]], L: ['kalkan', 0.42, [0, 0, -0.08]] },
  buz: { R: ['asa', 0.62, [0, -0.28, 0]] },
  top: { R: ['gulle', 0.5, [-0.14, -0.3, 0]] },
};
// kare: hareket, saniye, [sağ el], [sol el], silah açıları (R, L), öne eğim
const DURUS = {
  okcu: { tasi: { L: [0, ONE, 0, -25] }, dur: { l: [0.26, 0.34, 0.2], L: [0, ONE, 0, -10] },
    nisan: [{ r: [-0.12, 0.47, 0.12], l: [0.02, 0.42, 0.4], L: [0, ONE, 0, 0], ok: 1 }, { r: [-0.16, 0.48, 0.0], l: [0.02, 0.43, 0.42], L: [0, ONE, 0, 0], ok: 1, eg: -4 }],
    atis: [{ r: [-0.28, 0.5, -0.08], l: [0.02, 0.43, 0.42], L: [0, ONE, 0, 0], eg: 3 }, { r: [-0.27, 0.42, 0.04], l: [0.06, 0.42, 0.38], L: [0, ONE, 0, -8] }] },
  mizrak: { tasi: { R: [35, 0, 0], L: [0, 25, 0] }, dur: { r: [-0.29, 0.36, 0.12], l: [0.22, 0.36, 0.2], R: [6, 0, 0], L: [0, 20, 0] },
    nisan: [{ r: [-0.27, 0.42, -0.06], l: [0.18, 0.4, 0.24], R: [84, 0, 0], L: [0, 15, 0], eg: -4 }, { r: [-0.27, 0.43, -0.16], l: [0.18, 0.41, 0.25], R: [86, 0, 0], L: [0, 15, 0], eg: -8 }],
    atis: [{ r: [-0.12, 0.42, 0.36], l: [0.24, 0.36, 0.06], R: [90, 0, 0], L: [0, 45, 0], eg: 14 }, { r: [-0.18, 0.42, 0.24], l: [0.22, 0.38, 0.14], R: [87, 0, 0], L: [0, 30, 0], eg: 7 }] },
  buz: { tasi: { R: [25, 0, 0] }, dur: { r: [-0.28, 0.36, 0.14], R: [8, 0, 0] },
    nisan: [{ r: [-0.26, 0.55, 0.12], l: [0.24, 0.42, 0.2], R: [-5, 0, 0] }, { r: [-0.27, 0.62, 0.02], l: [0.2, 0.46, 0.26], R: [-25, 0, 0], eg: -6 }],
    atis: [{ r: [-0.12, 0.44, 0.36], l: [0.27, 0.4, -0.04], R: [72, 0, 0], eg: 10 }, { r: [-0.18, 0.42, 0.28], l: [0.27, 0.34, 0.06], R: [50, 0, 0], eg: 4 }] },
  top: { tasi: { R: [0, ONE, 0, 20] }, dur: { r: [-0.26, 0.34, 0.16], R: [0, ONE, 0, 12] },
    nisan: [{ r: [-0.12, 0.36, 0.26], l: [0.03, 0.4, 0.3], R: [0, ONE, 0, 14] }, { r: [-0.11, 0.38, 0.27], l: [0.04, 0.42, 0.31], R: [0, ONE, 0, 20], eg: 3 }],
    atis: [{ r: [-0.13, 0.46, 0.14], l: [0.05, 0.48, 0.2], R: [0, ONE, 0, 42], eg: -12 }, { r: [-0.12, 0.4, 0.22], l: [0.04, 0.43, 0.27], R: [0, ONE, 0, 26], eg: -4 }] },
};
window.sayfaCiz = async (m, tur, aci, tuval, c) => {
  const S = DURUS[tur], K = [];
  for (let i = 0; i < 8; i++) K.push({ ad: 'Running', t: m.an.Running.duration * i / 8, ...S.tasi });
  K.push({ ad: '', t: 0, ...S.dur });
  for (const q of [...S.nisan, ...S.atis]) K.push({ ad: '', t: 0, ...q });
  for (const t of [1.45, 1.75, 2.05]) K.push({ ad: 'Victory_Cheer', t, ...S.tasi, R: S.tasi.R && (tur === 'top' ? [0, ONE, 0, 60] : [-8, 0, 0]) });
  const el = {}; for (const y of ['R', 'L']) if (TAK[tur][y]) { const [ad, boy, p] = TAK[tur][y], o = await SILAH[ad](), g = new THREE.Group(); o.position.set(-p[0], -p[1], -p[2]); g.add(o); g.scale.setScalar(boy); el[y] = g; m.kok.add(g); }
  let ok = null; if (tur === 'okcu') { const o = await kabart('/www/gorsel/birlik/ok.webp', { kalin: 0.05, delik: true }); ok = new THREE.Group(); ok.add(o); ok.scale.setScalar(0.42); ok.rotation.y = ONE * D; m.kok.add(ok); }
  const kam = kamera(aci, 1.42, 0.46); tuval.width = K.length * HUCRE; tuval.height = YON * HUCRE;
  K.forEach((k, i) => {
    m.kok.rotation.set(0, 0, 0); m.o.rotation.x = 0; dur(m, k.ad, k.t);
    if (k.eg) { m.kemik.Spine.rotateX(k.eg * D); m.kok.updateMatrixWorld(true); }
    const r0 = k.r || (k.ad ? null : [-0.27, 0.34, 0.1]), l0 = k.l || (k.ad ? null : [0.27, 0.34, 0.1]);
    if (r0) kol(m, 'Right', V(...r0)); if (l0) kol(m, 'Left', V(...l0));
    for (const y in el) { el[y].position.copy(elYer(m, y === 'R' ? 'Right' : 'Left')); const r = k[y] || [0, 0, 0]; el[y].rotation.set(r[0] * D, r[1] * D, (r[3] || r[2]) * D, 'YXZ'); }
    if (ok) { ok.visible = !!k.ok; if (k.ok) { const a = elYer(m, 'Right'), b = elYer(m, 'Left'); ok.position.set((a.x + b.x) / 2 * 0 + b.x - 0.02, b.y + 0.01, a.z + 0.21); } }
    for (let y = 0; y < YON; y++) { m.kok.rotation.y = Math.PI / 2 - y * Math.PI / 4; cizici.render(sahne, kam); c.drawImage(cizici.domElement, i * HUCRE, y * HUCRE, HUCRE, HUCRE); }
  });
};
window.hazir = true;
