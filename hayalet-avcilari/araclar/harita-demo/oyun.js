// Blender Türkiye haritası deneme demosu (asıl oyundan bağımsız).
import * as THREE from '/lib/three.module.min.js';
import { GLTFLoader } from '/lib/GLTFLoader.js';

const BOLGE_AD = ['İstanbul', 'Edirne', 'Efes', 'İç Anadolu', 'Ege', 'Karadeniz', 'Kapadokya'];
const BOLGE_SAYISI = BOLGE_AD.length;
const HIZ = 4, KOSU_HIZ = 7, YARICAP = 0.35;
const HAYALET_SAYI = 6, KOVALAMA_HIZ = 2.5, FARK_MESAFE = 10, TEMAS = 0.8;
const CAN_MAX = 5, DOKUNULMAZ_SN = 1;
const MERMI_HIZ = 14, MERMI_OMUR = 1.4, ATES_ARASI = 0.25;
const ACI = THREE.MathUtils.degToRad(55), UZAK_MIN = 6, UZAK_MAX = 30;

const prm = new URLSearchParams(location.search);
const TEST = prm.get('test') === '1';
const BAS = Math.min(BOLGE_SAYISI, Math.max(1, parseInt(prm.get('bolge') || '1', 10) || 1));
const KOMSU = BAS < BOLGE_SAYISI ? BAS + 1 : BAS - 1;

const hatalar = [];
const hataEkle = (h) => { hatalar.push(String((h && h.message) || h)); };
addEventListener('error', (e) => hataEkle(e.message));
addEventListener('unhandledrejection', (e) => hataEkle(e.reason));

// Tohumlu LCG (Math.random yok).
function lcg(tohum) {
  let s = (tohum >>> 0) || 1;
  return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
}
const kisit = (v, a, b) => Math.min(b, Math.max(a, v));

const $ = (id) => document.getElementById(id);
const bolgeEl = $('bolge'), skorEl = $('skor'), canEl = $('can'), fpsEl = $('fps');
const yuklemeEl = $('yukleme'), olumEl = $('olum');
const mini = $('mini'), mctx = mini.getContext('2d');

// --- Görüntüleyici ---
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
$('sahne').appendChild(renderer.domElement);

const sahne = new THREE.Scene();
sahne.background = new THREE.Color(0x9fc7e8);
sahne.fog = new THREE.Fog(0x9fc7e8, 60, 170);
const kamera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 600);

const hemi = new THREE.HemisphereLight(0xdfeeff, 0x6b5a3a, 0.9);
const gunes = new THREE.DirectionalLight(0xfff1d6, 2.6);
gunes.castShadow = true;
gunes.shadow.mapSize.set(2048, 2048);
const gk = gunes.shadow.camera;
gk.left = -30; gk.right = 30; gk.top = 30; gk.bottom = -30; gk.near = 1; gk.far = 200;
gunes.shadow.bias = -0.0005;
gunes.shadow.normalBias = 0.02;
sahne.add(hemi, gunes, gunes.target);

addEventListener('resize', () => {
  kamera.aspect = innerWidth / innerHeight;
  kamera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

// --- Durum ---
const yukleyici = new GLTFLoader();
const bolgeler = new Map();
let hazirlar = [];
let merkez = BAS, hedef = new Set([BAS, KOMSU]), yuklenen = null, baslangicBitti = false, testBas = 0;
let oyuncuHazir = false, yerY = 0, yerSayac = 0, bakis = Math.PI, adim = 0;
let skor = 0, can = CAN_MAX, dokunulmaz = 0, bitti = false, tur = 0, atesBekle = 0;
let kutuGoster = false, uzak = 14, saat = 0, fps = 0, yonX = 1;
const baslangicNokta = new THREE.Vector3(), odak = new THREE.Vector3();
const mermiler = [];

const hazirlarYenile = () => { hazirlar = [...bolgeler.values()].filter((b) => b.durum === 'hazir'); };

// --- Oyuncu ---
const oyuncu = new THREE.Group();
const govde = new THREE.Group();
oyuncu.add(govde);
oyuncu.visible = false;
sahne.add(oyuncu);

async function oyuncuModeli() {
  try {
    const g = await yukleyici.loadAsync('/model/avci-bot.glb');
    const m = g.scene;
    const k = new THREE.Box3().setFromObject(m);
    const o = 1.7 / ((k.max.y - k.min.y) || 1);
    m.scale.setScalar(o);
    m.position.set(-(k.min.x + k.max.x) / 2 * o, -k.min.y * o, -(k.min.z + k.max.z) / 2 * o);
    m.traverse((c) => { if (c.isMesh) c.castShadow = true; });
    govde.add(m);
  } catch (e) {
    console.warn('Oyuncu modeli yüklenemedi; kapsül kullanılıyor.');
    const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.3, 1, 4, 8), new THREE.MeshStandardMaterial({ color: 0x3b82f6 }));
    m.position.y = 0.8;
    m.castShadow = true;
    govde.add(m);
  }
}

// --- Çarpışma ---
const icinde = (k, x, z, p = 0) => x > k.x0 - p && x < k.x1 + p && z > k.z0 - p && z < k.z1 + p;

function engelVar(x, z, r) {
  for (const b of hazirlar) for (const k of b.engel) if (icinde(k, x, z, r)) return true;
  return false;
}
function suVar(x, z, r) {
  let su = false;
  for (const b of hazirlar) { for (const k of b.su) if (icinde(k, x, z, r)) { su = true; break; } if (su) break; }
  if (!su) return false;
  for (const b of hazirlar) for (const k of b.kopru) if (icinde(k, x, z)) return false;
  return true;
}
function zemindeMi(x, z) {
  for (const b of hazirlar) for (const k of b.zemin) if (icinde(k, x, z, -YARICAP)) return true;
  return false;
}
const gecilir = (x, z) => zemindeMi(x, z) && !engelVar(x, z, YARICAP) && !suVar(x, z, YARICAP);

function hareket(dx, dz) {
  const p = oyuncu.position;
  const takili = engelVar(p.x, p.z, YARICAP);
  const olur = (x, z) => (takili ? zemindeMi(x, z) : gecilir(x, z));
  if (olur(p.x + dx, p.z)) p.x += dx;
  if (olur(p.x, p.z + dz)) p.z += dz;
}

const isin = new THREE.Raycaster();
const asagi = new THREE.Vector3(0, -1, 0), _o = new THREE.Vector3();
function zeminY(x, z, vars) {
  const hedefler = [];
  for (const b of hazirlar) for (const m of b.zeminMesh) hedefler.push(m);
  if (!hedefler.length) return vars;
  _o.set(x, 1000, z);
  isin.set(_o, asagi);
  isin.far = 2000;
  const h = isin.intersectObjects(hedefler, false);
  return h.length ? h[0].point.y : vars;
}

function bolgeBul(x, z) {
  const m = bolgeler.get(merkez);
  if (m && m.durum === 'hazir') for (const k of m.zemin) if (icinde(k, x, z)) return m.n;
  for (const b of hazirlar) for (const k of b.zemin) if (icinde(k, x, z)) return b.n;
  return null;
}

// --- Bölge yükleme ---
const _k = new THREE.Box3();
function kutu(o) {
  _k.setFromObject(o);
  if (_k.isEmpty()) return null;
  return { x0: _k.min.x, x1: _k.max.x, y0: _k.min.y, y1: _k.max.y, z0: _k.min.z, z1: _k.max.z };
}
function meshleri(o, dizi, golge) {
  o.traverse((m) => {
    if (!m.isMesh) return;
    if (dizi) dizi.push(m);
    if (golge === false) m.castShadow = false;
  });
}
function tara(o, b) {
  const ad = o.userData.name || o.name || '';
  if (ad.startsWith('ENV_Ground')) { const k = kutu(o); if (k) b.zemin.push(k); meshleri(o, b.zeminMesh, false); return; }
  if (ad.startsWith('ENV_River') || ad.startsWith('ENV_Pond')) { const k = kutu(o); if (k) b.su.push(k); meshleri(o, null, false); return; }
  if (ad.startsWith('MOD_Bridge')) {
    if (ad.startsWith('MOD_Bridge_Main')) { const k = kutu(o); if (k) b.kopru.push(k); meshleri(o, b.zeminMesh); }
    return;
  }
  if (ad.startsWith('LM_') || ad.startsWith('MOD_')) {
    const k = kutu(o);
    if (k && k.y1 - k.y0 >= 0.4) b.engel.push(k);
    return;
  }
  for (const c of o.children) tara(c, b);
}
function birlesim(liste) {
  const s = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity, z0: Infinity, z1: -Infinity };
  for (const k of liste) {
    s.x0 = Math.min(s.x0, k.x0); s.x1 = Math.max(s.x1, k.x1);
    s.y0 = Math.min(s.y0, k.y0); s.y1 = Math.max(s.y1, k.y1);
    s.z0 = Math.min(s.z0, k.z0); s.z1 = Math.max(s.z1, k.z1);
  }
  return s;
}
function kutuGrubu(b) {
  const g = new THREE.Group();
  const ekle = (liste, renk) => {
    for (const k of liste) {
      const bx = new THREE.Box3(new THREE.Vector3(k.x0, k.y0, k.z0), new THREE.Vector3(k.x1, k.y1, k.z1));
      g.add(new THREE.Box3Helper(bx, renk));
    }
  };
  ekle(b.zemin, 0xffd400); ekle(b.su, 0x2a8cff); ekle(b.kopru, 0x22cc55); ekle(b.engel, 0xff3030);
  return g;
}
function birak(kok) {
  kok.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
    for (const m of ms) {
      for (const v of Object.values(m)) if (v && v.isTexture) v.dispose();
      m.dispose();
    }
  });
}

function bolgeKur(b, kok) {
  b.kok = kok;
  sahne.add(kok);
  kok.updateMatrixWorld(true);
  kok.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  tara(kok, b);
  if (!b.zemin.length) { const k = kutu(kok); if (k) b.zemin.push(k); }
  b.sinir = birlesim(b.zemin);
  b.kutuGrup = kutuGrubu(b);
  b.kutuGrup.visible = kutuGoster;
  sahne.add(b.kutuGrup);
  b.durum = 'hazir';
  b.yuzde = 100;
  hazirlarYenile();
  if (!oyuncuHazir && b.n === BAS) oyuncuYerlestir(b);
  hayaletleriKur(b);
}

function bolgeBosalt(b) {
  if (b.kok) { sahne.remove(b.kok); birak(b.kok); }
  if (b.kutuGrup) { sahne.remove(b.kutuGrup); birak(b.kutuGrup); }
  for (const h of b.hayaletler) hayaletSil(h);
  bolgeler.delete(b.n);
  hazirlarYenile();
}

function bolgeYukle(n) {
  const b = { n, durum: 'yukleniyor', yuzde: 0, kok: null, kutuGrup: null, zemin: [], su: [], kopru: [], engel: [], zeminMesh: [], hayaletler: [], sinir: null };
  bolgeler.set(n, b);
  yuklenen = n;
  const url = '/harita/region_' + String(n).padStart(2, '0') + '.glb';
  yukleyici.load(url, (gltf) => {
    yuklenen = null;
    if (!hedef.has(n)) { birak(gltf.scene); bolgeler.delete(n); }
    else {
      try { bolgeKur(b, gltf.scene); } catch (e) { b.durum = 'hata'; hataEkle(e); console.error(e); }
    }
    yuklemeBitti();
  }, (e) => {
    if (e.total) b.yuzde = (e.loaded / e.total) * 100;
  }, (e) => {
    yuklenen = null;
    b.durum = 'hata';
    hataEkle(url + ': ' + ((e && e.message) || 'yüklenemedi'));
    console.error('Bölge yüklenemedi:', url, e);
    yuklemeBitti();
  });
}

function yuklemeBitti() {
  if (!baslangicBitti && [BAS, KOMSU].every((k) => bolgeler.has(k) && bolgeler.get(k).durum !== 'yukleniyor')) {
    baslangicBitti = true;
    testBas = saat;
    hedefGuncelle();
  } else kuyruk();
}

function kuyruk() {
  if (yuklenen !== null) return;
  const eksik = [...hedef].filter((n) => !bolgeler.has(n)).sort((a, c) => Math.abs(a - merkez) - Math.abs(c - merkez));
  if (eksik.length) bolgeYukle(eksik[0]);
}

function hedefGuncelle() {
  hedef = new Set();
  for (let k = merkez - 1; k <= merkez + 1; k++) if (k >= 1 && k <= BOLGE_SAYISI) hedef.add(k);
  for (const b of [...bolgeler.values()]) if (!hedef.has(b.n) && b.durum !== 'yukleniyor') bolgeBosalt(b);
  kuyruk();
}

function oyuncuYerlestir(b) {
  const s = b.sinir;
  if (!isFinite(s.x0)) return;
  const cx = (s.x0 + s.x1) / 2, cz = (s.z0 + s.z1) / 2;
  let x = cx, z = cz;
  ara: for (let r = 0; r < 120; r += 1.5) {
    for (let a = 0; a < 16; a++) {
      const tx = cx + Math.cos((a / 16) * Math.PI * 2) * r, tz = cz + Math.sin((a / 16) * Math.PI * 2) * r;
      if (gecilir(tx, tz) && bolgeBul(tx, tz) === b.n) { x = tx; z = tz; break ara; }
    }
  }
  yerY = zeminY(x, z, s.y1);
  oyuncu.position.set(x, yerY, z);
  baslangicNokta.copy(oyuncu.position);
  odak.copy(oyuncu.position);
  oyuncu.visible = true;
  oyuncuHazir = true;
}

// --- Hayaletler ---
let hayaletDoku = null;
const kureGeo = new THREE.SphereGeometry(0.5, 16, 12);
function hayaletGorseli() {
  if (hayaletDoku) {
    const mat = new THREE.SpriteMaterial({ map: hayaletDoku, transparent: true, depthWrite: false });
    const s = new THREE.Sprite(mat);
    const img = hayaletDoku.image;
    const en = img && img.width ? img.width / img.height : 1;
    s.scale.set(1.8 * en, 1.8, 1);
    return s;
  }
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, emissive: 0xbfd8ff, emissiveIntensity: 0.4, depthWrite: false });
  return new THREE.Mesh(kureGeo, mat);
}
function hayaletSil(h) {
  sahne.remove(h.obj);
  h.mat.dispose();
}
function hayaletleriKur(b) {
  b.hayaletler = [];
  const s = b.sinir;
  if (!s || !isFinite(s.x0)) return;
  const r = lcg(1000 + b.n * 97 + tur * 7919);
  const p = oyuncu.position;
  for (let i = 0; i < HAYALET_SAYI; i++) {
    let x = 0, z = 0, ok = false;
    for (let d = 0; d < 80 && !ok; d++) {
      x = s.x0 + r() * (s.x1 - s.x0);
      z = s.z0 + r() * (s.z1 - s.z0);
      ok = gecilir(x, z) && !(oyuncuHazir && Math.hypot(x - p.x, z - p.z) < 8);
    }
    if (!ok) continue;
    const obj = hayaletGorseli();
    const y0 = zeminY(x, z, s.y1) + 1.3;
    obj.position.set(x, y0, z);
    sahne.add(obj);
    b.hayaletler.push({ obj, mat: obj.material, opak: obj.material.opacity, x, z, evX: x, evZ: z, y0, faz: r() * Math.PI * 2, olum: -1 });
  }
}

function hayaletGuncelle(dt) {
  const p = oyuncu.position;
  for (const b of hazirlar) {
    for (const h of b.hayaletler) {
      if (h.olum >= 0) {
        if (!h.obj.visible) continue;
        h.olum += dt;
        h.mat.opacity = Math.max(0, 1 - h.olum / 0.5) * h.opak;
        h.obj.position.y += dt * 1.5;
        if (h.olum > 0.5) h.obj.visible = false;
        continue;
      }
      const dx = p.x - h.x, dz = p.z - h.z;
      const d = Math.hypot(dx, dz);
      if (oyuncuHazir && !bitti && d < FARK_MESAFE) {
        if (d > 0.001) { const v = Math.min(KOVALAMA_HIZ * dt, d); h.x += (dx / d) * v; h.z += (dz / d) * v; }
        h.y0 += (p.y + 1.3 - h.y0) * Math.min(1, dt * 2);
      } else {
        const a = saat * 0.4 + h.faz;
        const ex = h.evX + Math.cos(a) * 2 - h.x, ez = h.evZ + Math.sin(a) * 2 - h.z, e = Math.hypot(ex, ez);
        if (e > 0.01) { const v = Math.min(1.2 * dt, e); h.x += (ex / e) * v; h.z += (ez / e) * v; }
      }
      h.obj.position.set(h.x, h.y0 + Math.sin(saat * 2 + h.faz) * 0.25, h.z);
      if (oyuncuHazir && !bitti && d < TEMAS && dokunulmaz <= 0) {
        can--;
        dokunulmaz = DOKUNULMAZ_SN;
        if (d > 0.001) { h.x -= (dx / d) * 2.5; h.z -= (dz / d) * 2.5; }
        if (can <= 0) oyunBitti();
      }
    }
  }
}

// --- Mermiler ---
const mermiGeo = new THREE.SphereGeometry(0.12, 8, 6);
const mermiMat = new THREE.MeshBasicMaterial({ color: 0xfff2a0 });
function ates() {
  if (!oyuncuHazir || bitti || atesBekle > 0) return;
  atesBekle = ATES_ARASI;
  const sx = Math.sin(bakis), sz = Math.cos(bakis), p = oyuncu.position;
  const m = new THREE.Mesh(mermiGeo, mermiMat);
  m.position.set(p.x + sx * 0.5, p.y + 1.1, p.z + sz * 0.5);
  sahne.add(m);
  mermiler.push({ m, vx: sx * MERMI_HIZ, vz: sz * MERMI_HIZ, omur: MERMI_OMUR });
}
function mermiGuncelle(dt) {
  for (let i = mermiler.length - 1; i >= 0; i--) {
    const q = mermiler[i];
    q.m.position.x += q.vx * dt;
    q.m.position.z += q.vz * dt;
    q.omur -= dt;
    const x = q.m.position.x, z = q.m.position.z;
    let bit = q.omur <= 0 || engelVar(x, z, 0);
    if (!bit) {
      ara: for (const b of hazirlar) {
        for (const h of b.hayaletler) {
          if (h.olum < 0 && Math.hypot(h.x - x, h.z - z) < 0.9) { h.olum = 0; skor++; bit = true; break ara; }
        }
      }
    }
    if (bit) { sahne.remove(q.m); mermiler.splice(i, 1); }
  }
}

// --- Oyuncu güncelleme ---
const tus = new Set();
const joy = { x: 0, y: 0, id: null };

function oyuncuGuncelle(dt) {
  let ix = joy.x, iz = joy.y;
  if (tus.has('KeyD') || tus.has('ArrowRight')) ix += 1;
  if (tus.has('KeyA') || tus.has('ArrowLeft')) ix -= 1;
  if (tus.has('KeyS') || tus.has('ArrowDown')) iz += 1;
  if (tus.has('KeyW') || tus.has('ArrowUp')) iz -= 1;
  const m = Math.hypot(ix, iz);
  const p = oyuncu.position;
  if (m > 0.05) {
    if (m > 1) { ix /= m; iz /= m; }
    const hiz = (tus.has('ShiftLeft') || tus.has('ShiftRight')) ? KOSU_HIZ : HIZ;
    hareket(ix * hiz * dt, iz * hiz * dt);
    bakis = Math.atan2(ix, iz);
    adim += dt * hiz * 2.4;
    govde.position.y = Math.abs(Math.sin(adim)) * 0.08;
    govde.rotation.x += (0.05 + 0.02 * hiz - govde.rotation.x) * Math.min(1, dt * 10);
  } else {
    govde.position.y *= Math.max(0, 1 - dt * 10);
    govde.rotation.x *= Math.max(0, 1 - dt * 10);
  }
  let fark = bakis - oyuncu.rotation.y;
  fark = Math.atan2(Math.sin(fark), Math.cos(fark));
  oyuncu.rotation.y += fark * Math.min(1, dt * 12);

  yerSayac -= dt;
  if (yerSayac <= 0) { yerSayac = 0.15; yerY = zeminY(p.x, p.z, yerY); }
  p.y += (yerY - p.y) * Math.min(1, dt * 12);

  const n = bolgeBul(p.x, p.z);
  if (n && n !== merkez) { merkez = n; if (baslangicBitti) hedefGuncelle(); }

  if (dokunulmaz > 0) dokunulmaz -= dt;
  govde.visible = dokunulmaz <= 0 || Math.floor(saat * 14) % 2 === 0;
}

function kameraGuncelle(dt) {
  if (oyuncuHazir) odak.lerp(oyuncu.position, 1 - Math.exp(-6 * dt));
  kamera.position.set(odak.x, odak.y + Math.sin(ACI) * uzak, odak.z + Math.cos(ACI) * uzak);
  kamera.lookAt(odak.x, odak.y + 0.8, odak.z);
  gunes.position.set(odak.x + 25, odak.y + 45, odak.z + 15);
  gunes.target.position.copy(odak);
}

function oyunBitti() {
  bitti = true;
  olumEl.hidden = false;
}

function yenidenBasla() {
  tur++;
  skor = 0; can = CAN_MAX; dokunulmaz = DOKUNULMAZ_SN; bitti = false;
  olumEl.hidden = true;
  for (const q of mermiler) sahne.remove(q.m);
  mermiler.length = 0;
  if (bolgeBul(baslangicNokta.x, baslangicNokta.z)) {
    oyuncu.position.copy(baslangicNokta);
    yerY = baslangicNokta.y;
    odak.copy(baslangicNokta);
  }
  for (const b of hazirlar) { for (const h of b.hayaletler) hayaletSil(h); hayaletleriKur(b); }
}

// --- Arayüz ---
function arayuz() {
  bolgeEl.textContent = oyuncuHazir ? 'Bölge ' + merkez + ': ' + BOLGE_AD[merkez - 1] : 'Harita yükleniyor…';
  skorEl.textContent = String(skor);
  const c = Math.max(0, can);
  canEl.textContent = '♥'.repeat(c) + '♡'.repeat(CAN_MAX - c);
  fpsEl.textContent = String(fps);
  const satir = [];
  for (const b of bolgeler.values()) {
    if (b.durum === 'yukleniyor') satir.push(BOLGE_AD[b.n - 1] + ' ' + (b.yuzde >= 100 ? 'işleniyor…' : '%' + Math.round(b.yuzde)));
    else if (b.durum === 'hata') satir.push(BOLGE_AD[b.n - 1] + ' yüklenemedi');
  }
  yuklemeEl.style.display = satir.length ? 'block' : 'none';
  yuklemeEl.textContent = 'Yükleniyor: ' + satir.join(' · ');
}

function miniCiz() {
  const W = mini.width, H = mini.height, w = W / BOLGE_SAYISI;
  mctx.clearRect(0, 0, W, H);
  mctx.font = '10px sans-serif';
  mctx.textAlign = 'center';
  for (let i = 0; i < BOLGE_SAYISI; i++) {
    const b = bolgeler.get(i + 1);
    mctx.fillStyle = !b ? '#3a3f4a' : b.durum === 'hazir' ? '#3f8f5a' : b.durum === 'hata' ? '#8f3f3f' : '#9a8a3a';
    mctx.fillRect(i * w + 1, 4, w - 2, H - 8);
    mctx.fillStyle = 'rgba(255,255,255,.8)';
    mctx.fillText(String(i + 1), i * w + w / 2, 14);
  }
  if (hazirlar.length >= 2) {
    const a = hazirlar[0], c = hazirlar[1];
    const d = ((c.sinir.x0 + c.sinir.x1) - (a.sinir.x0 + a.sinir.x1)) * (c.n - a.n);
    if (d) yonX = Math.sign(d);
  }
  if (!oyuncuHazir) return;
  const p = oyuncu.position, b = bolgeler.get(merkez);
  let fx = 0.5, fz = 0.5;
  if (b && b.sinir && isFinite(b.sinir.x0)) {
    fx = (p.x - b.sinir.x0) / ((b.sinir.x1 - b.sinir.x0) || 1);
    fz = (p.z - b.sinir.z0) / ((b.sinir.z1 - b.sinir.z0) || 1);
    if (yonX < 0) fx = 1 - fx;
  }
  const px = (merkez - 1 + kisit(fx, 0, 1)) * w, pz = 4 + kisit(fz, 0, 1) * (H - 8);
  mctx.fillStyle = '#ffde4a';
  mctx.beginPath();
  mctx.arc(px, pz, 3.5, 0, Math.PI * 2);
  mctx.fill();
}

function durumYaz() {
  let n = 0;
  for (const b of hazirlar) for (const h of b.hayaletler) if (h.olum < 0) n++;
  window.DEMO_DURUM = { yuklu: hazirlar.map((b) => b.n).sort((a, c) => a - c), hayalet: n, fps, hata: hatalar.slice() };
}

function kutuDegistir() {
  kutuGoster = !kutuGoster;
  for (const b of bolgeler.values()) if (b.kutuGrup) b.kutuGrup.visible = kutuGoster;
}

// --- Girdi ---
addEventListener('keydown', (e) => {
  const k = e.code;
  if (k === 'Space') { ates(); e.preventDefault(); }
  if (k === 'KeyH' && !e.repeat) kutuDegistir();
  if (k.startsWith('Arrow')) e.preventDefault();
  tus.add(k);
});
addEventListener('keyup', (e) => tus.delete(e.code));
addEventListener('blur', () => tus.clear());

const tuval = renderer.domElement;
tuval.addEventListener('wheel', (e) => {
  e.preventDefault();
  uzak = kisit(uzak * Math.exp(e.deltaY * 0.001), UZAK_MIN, UZAK_MAX);
}, { passive: false });

const parmaklar = new Map();
let pinchIlk = 0, pinchUzak = uzak;
const parmakMesafe = () => { const [a, b] = [...parmaklar.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
tuval.addEventListener('pointerdown', (e) => {
  parmaklar.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (parmaklar.size === 2) { pinchIlk = parmakMesafe(); pinchUzak = uzak; }
  else if (parmaklar.size === 1 && e.button === 0) ates();
});
tuval.addEventListener('pointermove', (e) => {
  if (!parmaklar.has(e.pointerId)) return;
  parmaklar.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (parmaklar.size === 2 && pinchIlk > 0) {
    const d = parmakMesafe();
    if (d > 0) uzak = kisit(pinchUzak * pinchIlk / d, UZAK_MIN, UZAK_MAX);
  }
});
const parmakBirak = (e) => { parmaklar.delete(e.pointerId); if (parmaklar.size < 2) pinchIlk = 0; };
tuval.addEventListener('pointerup', parmakBirak);
tuval.addEventListener('pointercancel', parmakBirak);

const joyEl = $('joy'), topuz = $('topuz');
if (matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0) {
  joyEl.style.display = 'block';
  $('ipucu').style.display = 'none';
}
function joyGuncelle(e) {
  const r = joyEl.getBoundingClientRect();
  let dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
  const R = r.width / 2, d = Math.hypot(dx, dy);
  if (d > R) { dx *= R / d; dy *= R / d; }
  joy.x = dx / R; joy.y = dy / R;
  topuz.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
}
joyEl.addEventListener('pointerdown', (e) => {
  joy.id = e.pointerId;
  joyEl.setPointerCapture(e.pointerId);
  joyGuncelle(e);
  e.preventDefault();
  e.stopPropagation();
});
joyEl.addEventListener('pointermove', (e) => { if (e.pointerId === joy.id) joyGuncelle(e); });
const joyBirak = (e) => {
  if (e.pointerId !== joy.id) return;
  joy.id = null; joy.x = 0; joy.y = 0;
  topuz.style.transform = '';
};
joyEl.addEventListener('pointerup', joyBirak);
joyEl.addEventListener('pointercancel', joyBirak);

$('yeniden').addEventListener('click', yenidenBasla);

// --- Döngü ---
let onceki = performance.now(), kare = 0, fpsZaman = 0, arayuzSayac = 0;
function dongu(simdi) {
  const ham = Math.max(0, (simdi - onceki) / 1000);
  onceki = simdi;
  const dt = Math.min(0.05, ham);
  saat += dt;
  kare++;
  fpsZaman += ham;
  if (fpsZaman >= 1) { fps = Math.round(kare / fpsZaman); kare = 0; fpsZaman = 0; }
  atesBekle -= dt;
  if (oyuncuHazir && !bitti) oyuncuGuncelle(dt);
  hayaletGuncelle(dt);
  mermiGuncelle(dt);
  kameraGuncelle(dt);
  arayuzSayac -= dt;
  if (arayuzSayac <= 0) {
    arayuzSayac = 0.1;
    arayuz();
    miniCiz();
    if (TEST && baslangicBitti && saat - testBas >= 3) durumYaz();
  }
  renderer.render(sahne, kamera);
}

// --- Başlat ---
try {
  hayaletDoku = await new THREE.TextureLoader().loadAsync('/gorsel/an-hayalet-dogus-3.webp');
  hayaletDoku.colorSpace = THREE.SRGBColorSpace;
} catch (e) {
  hayaletDoku = null;
  console.warn('Hayalet görseli yüklenemedi; küre kullanılacak.');
}
oyuncuModeli();
kuyruk();
arayuz();
renderer.setAnimationLoop(dongu);
