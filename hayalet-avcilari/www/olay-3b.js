// Hayalet Avcıları OLY2: ülke olaylarındaki canlıların gerçek 3B modelleri (www/model/olay-<kod>.glb; Meshy yok, elle yazılmış biçim).
// Zayıf telefonlar için: model 16 yönde ve bütün hareket evrelerinde ÖNCEDEN pişer (oyun sürerken, parça parça), olay sırasında yalnız
// hazır kare basılır; olay karesi başına WebGL çizimi yoktur. Pişirme bitince WebGL bağlamı bırakılır.
// WebGL ya da model yoksa ciz() false döner; ulke-olaylari.js yedek resme düşer.
import * as THREE from './lib/three.module.min.js';

const TAU = Math.PI * 2, DER = Math.PI / 180, YON = 16, KENAR = 192, EL = 30 * DER;
const sin = Math.sin, cos = Math.cos, ust = (x) => Math.max(0, x);

// Model başına: yari (kare yarı genişliği, model boyu ~1), orta (bakılan yükseklik), hareketler: [kare sayısı, pişecek yönler (yoksa hepsi)]
const ON = [1, 2, 3, 4]; // yalnız önden görünen yönler (gülme ve şaşırma hep oyuncuya dönük)
const TUR = {
  maymun: { yari: 0.84, orta: 0.44, hareket: { firla: [4], kos: [10], kosKese: [10], gul: [6, ON], sas: [6, ON] }, poz: maymunPoz },
};

let renderer = null, sahne = null, kamera = null, tuval = null, bosZaman = 0, bagSay = 0;
const model = {}, kuyruk = [], sayac = { pisen: 0, basilan: 0, eksik: 0, sure: 0 };

function isikKur() {
  sahne = new THREE.Scene();
  sahne.add(new THREE.HemisphereLight(0xffffff, 0xb9b0a8, 2.3));
  const g = new THREE.DirectionalLight(0xfff4e4, 2.0); g.position.set(-1.3, 2.4, 1.8); sahne.add(g);
  const a = new THREE.DirectionalLight(0xe4dcff, 0.9); a.position.set(1.6, 1.4, -2.2); sahne.add(a);
  kamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 30);
}
function baglam() {
  if (renderer) return true;
  if (api.hata) return false;
  try {
    tuval = document.createElement('canvas');
    renderer = new THREE.WebGLRenderer({ canvas: tuval, alpha: true, antialias: true, premultipliedAlpha: true, preserveDrawingBuffer: true });
    if (!renderer.getContext()) throw new Error('WebGL yok');
    renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.setPixelRatio(1); renderer.setSize(KENAR, KENAR, false);
    if (!sahne) isikKur();
    bagSay++;
    return true;
  } catch (e) { api.hata = String((e && e.message) || e); renderer = null; return false; }
}
function birak() { // bağlamı geri ver; kareler kalır
  if (!renderer) return;
  const r = renderer; renderer = null; tuval = null;
  try { r.dispose(); r.forceContextLoss(); } catch (_) { /* yok */ }
}

// ---------- duruş yardımcıları ----------
function don(M, ad, x, y = 0, z = 0) { const n = M.N[ad]; if (n) n.rotation.set(x, y, z); }
function yuz(M, ac, goz, kas) { // ac: ağız 0 kapalı .. 1 açık; goz: 0 açık .. 1 yumuk; kas: 1 çatık .. -1 kalkık
  for (const m of M.morf) { const s = m.morphTargetDictionary, w = m.morphTargetInfluences; if ('kapa' in s) w[s.kapa] = ust(1 - ac * 2.5); if ('ac' in s) w[s.ac] = ust(ac - 0.4) / 0.6; if ('yanak' in s) w[s.yanak] = ac * 0.4; }
  for (const y of ['L', 'R']) {
    const s = y === 'L' ? 1 : -1, u = M.N['kapakust_' + y], a = M.N['kapakalt_' + y], k = M.N['kas_' + y];
    if (u) { u.rotation.x = -(150 - 48 * goz) * DER; const q = 150 - 72 * goz; a.rotation.x = q * DER; a.visible = q < 149; }
    if (k) { k.position.y = k.userData.p0.y - kas * 0.012; k.rotation.z = -s * kas * 0.3; }
  }
}
// Kol/bacak: ust eklem öne a, orta eklem bükülme b (e: gövdenin öne eğikliği; uzuv dünyada dik kalır)
function maymunPoz(M, tur, t) {
  const f = t * TAU, K = M.N.kok, iki = ['L', 'R']; let e = 0, y = 0, z = 0;
  if (M.N.kese) M.N.kese.visible = tur === 'kosKese' || tur === 'gul';
  if (tur === 'kos' || tur === 'firla') { // dört ayak sıçramalı koşu; firla: havada uzanmış
    const ha = tur === 'firla', g = ha ? 0.9 : sin(f), ac = ha ? 1 : 0.35 + 0.25 * sin(f);
    e = 1.12 + (ha ? -0.25 : -0.22 * sin(f + 0.7)); y = ha ? 0 : -0.05 + 0.085 * ust(sin(f + 0.5));
    don(M, 'gogus', ha ? 0 : 0.18 * sin(f + 2.2)); don(M, 'bas', -e * 0.92 - 0.1 * sin(f + 1), 0, 0);
    for (const s of iki) {
      const i = s === 'L' ? 1 : -1, d = 0.45 * i, a = ha ? 1.5 + t * 0.2 : 0.95 * sin(f + d), b = ha ? -1.15 : -0.95 * sin(f + d + 0.5);
      don(M, 'kol_' + s, -e - a, 0, i * (ha ? 0.35 : -0.12)); don(M, 'onkol_' + s, ha ? -0.2 : -0.2 - 0.7 * ust(cos(f + d))); don(M, 'el_' + s, ha ? -0.4 : -0.5 + 0.3 * sin(f));
      don(M, 'bacak_' + s, -e - b - 0.2, 0, i * 0.16); don(M, 'baldir_' + s, 0.45 + (ha ? 0.1 : 0.8 * ust(-cos(f + d + 0.5)))); don(M, 'ayak_' + s, ha ? 0.8 : 0.35 * g);
    }
    don(M, 'kuyruk1', -e * 0.55 + 0.25 * sin(f), 0.15 * cos(f)); don(M, 'kuyruk2', 0.1 * sin(f - 0.8), 0.2 * cos(f - 0.6)); don(M, 'kuyruk3', 0.15 * sin(f - 1.5), 0.25 * cos(f - 1.2)); don(M, 'kuyruk4', 0.2 * sin(f - 2.2), 0.3 * cos(f - 1.8));
    yuz(M, ac, 0, 0.9);
  } else if (tur === 'kosKese') { // iki ayak üstünde, keseyi başının üstünde savurarak
    e = 0.42; y = 0.035 * Math.abs(sin(f)) - 0.02; z = 0.05 * sin(f);
    don(M, 'gogus', 0.05, 0.22 * sin(f)); don(M, 'bas', -0.4, -0.25 * sin(f), 0.08 * sin(f));
    for (const s of iki) { const i = s === 'L' ? 1 : -1, a = 0.95 * sin(f) * i; don(M, 'bacak_' + s, -e - a, 0, i * 0.08); don(M, 'baldir_' + s, 0.35 + 0.9 * ust(cos(f) * -i)); don(M, 'ayak_' + s, 0.3 * sin(f) * i); }
    don(M, 'kol_L', -0.4 + 0.9 * sin(f), 0, 0.5); don(M, 'onkol_L', -0.9); don(M, 'el_L', 0);
    don(M, 'kol_R', -2.5 + 0.15 * sin(2 * f), 0, -0.35); don(M, 'onkol_R', -0.35 + 0.2 * sin(2 * f + 1)); don(M, 'el_R', 2.6 + 0.35 * sin(2 * f));
    for (let i = 1; i <= 4; i++) don(M, 'kuyruk' + i, -0.12, 0.3 * sin(f - i * 0.7));
    yuz(M, 0.75, 0.15, 0.3);
  } else if (tur === 'gul') { // durup dönüp kahkaha atar, keseyi sallar
    const g = Math.abs(sin(f)); e = -0.08 + 0.12 * g; y = 0.025 * g;
    don(M, 'gogus', -0.06 * g); don(M, 'bas', -0.22 + 0.25 * g, 0, 0.16 * sin(f));
    for (const s of iki) { const i = s === 'L' ? 1 : -1; don(M, 'bacak_' + s, -e - 0.25 * g, 0, i * 0.12); don(M, 'baldir_' + s, 0.45 * g); don(M, 'ayak_' + s, -0.2 * g); }
    don(M, 'kol_L', -0.75, 0.2, -0.25); don(M, 'onkol_L', -1.35); don(M, 'el_L', -0.3);
    don(M, 'kol_R', -2.1, 0, -0.55); don(M, 'onkol_R', -0.6 + 0.2 * sin(f)); don(M, 'el_R', 2.5 + 0.6 * sin(f));
    for (let i = 1; i <= 4; i++) don(M, 'kuyruk' + i, 0, 0.22 * sin(f + i * 0.6));
    yuz(M, 0.55 + 0.45 * g, 0.75, -0.6);
  } else { // sas: yakalandı; elleri havada zıplar
    const g = sin(t * Math.PI); e = -0.12; y = 0.16 * g;
    don(M, 'gogus', -0.08); don(M, 'bas', -0.1, 0, 0.1 * sin(f * 2));
    for (const s of iki) { const i = s === 'L' ? 1 : -1; don(M, 'bacak_' + s, -e - 0.5 * g, 0, i * (0.12 + 0.3 * g)); don(M, 'baldir_' + s, 0.9 * g); don(M, 'ayak_' + s, 0.4 * g); don(M, 'kol_' + s, -0.3, 0, i * (2.0 + 0.35 * sin(f * 2 + i))); don(M, 'onkol_' + s, 0, 0, i * 0.4); don(M, 'el_' + s, 0, 0, i * 0.4 * sin(f * 3)); }
    for (let i = 1; i <= 4; i++) don(M, 'kuyruk' + i, -0.35 * g, 0.15 * sin(f + i));
    yuz(M, 0.95, 0, -1);
  }
  don(M, 'govde', e); if (K) K.position.set(0, y, 0); if (M.N.govde) M.N.govde.rotation.z = z;
}

// ---------- yükleme ve pişirme ----------
let yukleyici = null;
function yukle(kod) {
  if (model[kod]) return model[kod].soz;
  const M = model[kod] = { kod, hazir: false, hata: false, kare: new Map(), N: {}, morf: [] };
  M.soz = !TUR[kod] ? Promise.resolve(null) : import('./lib/GLTFLoader.js').then(({ GLTFLoader }) => (yukleyici = yukleyici || new GLTFLoader()).loadAsync('./model/olay-' + kod + '.glb')).then((g) => {
    if (!sahne) isikKur();
    M.pivot = new THREE.Group(); M.pivot.add(g.scene);
    g.scene.traverse((n) => { M.N[n.name] = n; n.userData.p0 = n.position.clone(); if (n.isMesh) { n.frustumCulled = false; n.material.vertexColors = true; if (n.morphTargetDictionary) M.morf.push(n); } });
    M.pivot.visible = false; sahne.add(M.pivot); M.hazir = true;
    const T = TUR[kod];
    for (const tur in T.hareket) { const [n, yonler] = T.hareket[tur]; for (let i = 0; i < n; i++) for (const y of yonler || [0, 1, -1, 2, -2, 3, -3, 4, -4]) kuyruk.push([M, tur, y, i]); }
    M.toplam = kuyruk.filter((k) => k[0] === M).length; sur();
    return M;
  }).catch((e) => { M.hata = true; api.sonHata = String((e && e.message) || e); return null; });
  return M.soz;
}
// Oyundaki öbür resimler gibi ince koyu kenar: siluet 8 yöne kaydırılıp altına basılır (yalnız pişerken)
let _sil = null;
function kontur(cv) {
  if (!_sil) { _sil = document.createElement('canvas'); _sil.width = _sil.height = KENAR; }
  const a = _sil.getContext('2d'), c = cv.getContext('2d');
  a.globalCompositeOperation = 'source-over'; a.clearRect(0, 0, KENAR, KENAR); a.drawImage(tuval, 0, 0);
  a.globalCompositeOperation = 'source-in'; a.fillStyle = '#2c1408'; a.fillRect(0, 0, KENAR, KENAR);
  for (let i = 0; i < 8; i++) c.drawImage(_sil, cos(i * TAU / 8) * 1.7, sin(i * TAU / 8) * 1.7);
  c.drawImage(tuval, 0, 0);
}
const anahtar = (tur, y, i) => tur + '|' + y + '|' + i;
// y: -4 (yukarı/arkadan) .. 0 (sağa) .. 4 (aşağı/önden); sola bakışlar aynalanır
function pisir(M, tur, y, i) {
  const T = TUR[M.kod], n = T.hareket[tur][0], t0 = performance.now();
  T.poz(M, tur, i / n);
  for (const k in model) if (model[k].pivot) model[k].pivot.visible = model[k] === M;
  M.pivot.rotation.y = Math.PI / 2 - y * TAU / YON;
  const r = T.yari; kamera.left = kamera.bottom = -r; kamera.right = kamera.top = r; kamera.updateProjectionMatrix();
  kamera.position.set(0, T.orta + sin(EL) * 6, cos(EL) * 6); kamera.lookAt(0, T.orta, 0);
  renderer.render(sahne, kamera);
  const cv = document.createElement('canvas'); cv.width = cv.height = KENAR; kontur(cv);
  M.kare.set(anahtar(tur, y, i), cv); sayac.pisen++; sayac.sure += performance.now() - t0; return cv;
}
let _sur = 0;
function sur() { // boş zamanda sırayla pişir; en çok ~6 ms, sonra ara ver
  if (_sur) return;
  _sur = setTimeout(() => {
    _sur = 0;
    if (kuyruk.length) {
      bosZaman = 0;
      if (!baglam()) { kuyruk.length = 0; return; }
      const t0 = performance.now();
      try { do { const [M, tur, y, i] = kuyruk.shift(); if (!M.kare.has(anahtar(tur, y, i))) pisir(M, tur, y, i); } while (kuyruk.length && performance.now() - t0 < 6); } catch (e) { api.sonHata = String((e && e.message) || e); kuyruk.length = 0; }
      sur();
    } else if (renderer) { if ((bosZaman += 1) > 60) birak(); else sur(); }
  }, 34);
}

// Kareyi basar. (x, y): ayak noktası; aci: ekran yönü (rad, 0 sağa, artı aşağı); t: evre 0..1; boy: modelin oyundaki boyu (px). Çizilirse true.
function ciz(ctx, kod, x, y, aci, tur, t, boy) {
  const M = model[kod], T = TUR[kod];
  if (!M || !M.hazir || M.hata) { if (!M && T) yukle(kod); return false; }
  const h = T.hareket[tur]; if (!h) return false;
  let yo = Math.round(aci / TAU * YON); yo = ((yo % YON) + YON) % YON; if (yo > 8) yo -= YON; // -7..8
  const ayna = Math.abs(yo) > 4; if (ayna) yo = yo > 0 ? 8 - yo : -8 - yo;
  if (h[1] && !h[1].includes(yo)) yo = yo < h[1][0] ? h[1][0] : h[1][h[1].length - 1];
  const i = Math.floor((((t % 1) + 1) % 1) * h[0]) % h[0];
  let cv = M.kare.get(anahtar(tur, yo, i));
  if (!cv) { sayac.eksik++; for (let j = 1; j < h[0] && !cv; j++) cv = M.kare.get(anahtar(tur, yo, (i + j) % h[0])); if (!cv) return false; }
  const D = 2 * T.yari * boy, ay = T.orta * cos(EL) / (2 * T.yari); // ayak, kare merkezinin bu kadar altında
  ctx.save(); ctx.translate(x, y); if (ayna) ctx.scale(-1, 1);
  ctx.drawImage(cv, -D / 2, -D / 2 - ay * D, D, D); ctx.restore(); sayac.basilan++;
  return true;
}

const api = {
  hata: '', sonHata: '', yukle, ciz, sayac, model, TUR,
  hazirMi: (kod) => !!(model[kod] && model[kod].hazir && model[kod].kare.size >= model[kod].toplam),
  baglamSayisi: () => bagSay, bagliMi: () => !!renderer,
};
window.Olay3B = api;
