// Hayalet Avcıları: Meshy'den indirilmiş 3B "boss giriş takı" modelini (GLB) headless Chromium'da
// three.js ile iki hizalı kare olarak çizer: "arka" (uzak ayak + kemerin uzak yarısı) ve "on"
// (yakın ayak + kemerin yakın yarısı). Oyunda arka kare oyuncunun arkasında, ön kare önünde çizilir;
// böylece oyuncu takının içinden geçiyor gibi görünür. Bu bir MODELİN render'ıdır; kodla şekil çizilmez.
// Kullanım: node araclar/tak_kare.mjs <glb> [--yuz-aci 45] [--aci 35] [--yukseklik 300] [--on +z]
//           [--onek tak] [--ortam 0.5] [--onizle <png yolu>] [--ayak-bant 0.14,0.3]
// Playwright + Chromium + Pillow gerekir; ağ gerekmez.
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const { chromium } = await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs').href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.glb': 'model/gltf-binary', '.png': 'image/png', '.webp': 'image/webp' };

// ---- Komut satırı ----
const arg = process.argv.slice(2);
if (arg.length < 1) {
  console.error('Kullanım: node araclar/tak_kare.mjs <glb> [--yuz-aci 45] [--aci 35] [--yukseklik 300] [--on +z] [--onek tak] [--ortam 0.5] [--onizle <png>]');
  process.exit(1);
}
const glbGirdi = arg[0];
const secenek = { yuzAci: 45, aci: 35, yukseklik: 300, on: '+z', onek: 'tak', ortam: 0.5, onizle: null, bant: [0.14, 0.3] };
for (let i = 1; i < arg.length; i++) {
  const a = arg[i];
  if (a === '--yuz-aci') secenek.yuzAci = Number(arg[++i]);
  else if (a === '--aci') secenek.aci = Number(arg[++i]);
  else if (a === '--yukseklik') secenek.yukseklik = Number(arg[++i]);
  else if (a === '--on') secenek.on = arg[++i];
  else if (a === '--onek') secenek.onek = arg[++i];
  else if (a === '--ortam') secenek.ortam = Number(arg[++i]);
  else if (a === '--ayak-bant') secenek.bant = arg[++i].split(',').map(Number); // ayak gövdesi ölçü bandı (yükseklik oranı): kaide ve yosun altta, bayrak üstte kalır
  else if (a === '--onizle') secenek.onizle = arg[++i];
  else { console.error('Bilinmeyen seçenek: ' + a); process.exit(1); }
}
if (!['+z', '-z', '+x', '-x'].includes(secenek.on)) { console.error('--on +z|-z|+x|-x olmalı'); process.exit(1); }

// GLB yolu: KOK'a göreli ya da mutlak
const glbYol = path.isAbsolute(glbGirdi) ? glbGirdi : path.resolve(KOK, glbGirdi);
if (!fs.existsSync(glbYol)) { console.error('GLB bulunamadı: ' + glbYol); process.exit(1); }

// ---- Küçük sunucu: KOK'u sunar; ayrıca GLB'yi sabit /__model.glb yolundan sunar ----
const sunucu = http.createServer((q, r) => {
  const istekYolu = decodeURIComponent(new URL(q.url, 'http://x').pathname);
  if (istekYolu === '/__tak.html') {
    r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    return r.end(SAYFA);
  }
  if (istekYolu === '/favicon.ico') { r.writeHead(204); return r.end(); }
  if (istekYolu === '/__model.glb') {
    r.writeHead(200, { 'content-type': 'model/gltf-binary' });
    return fs.createReadStream(glbYol).pipe(r);
  }
  const f = path.resolve(KOK, istekYolu.replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(KOK) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(r);
}).listen(0, '127.0.0.1');

// ---- Tarayıcıda çalışacak sayfa (bellekten) ----
const SAYFA = `<!doctype html><meta charset="utf-8"><body style="margin:0;background:transparent">
<script type="module">
import * as THREE from '/www/lib/three.module.min.js';
import { GLTFLoader } from '/www/lib/GLTFLoader.js';

window.takCiz = async (ayar) => {
  const boyut = 1536;
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(boyut, boyut);
  renderer.setPixelRatio(1);
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  document.body.appendChild(renderer.domElement);

  const scene = new THREE.Scene();

  // Ortam haritası: metal malzemelerin kararmaması için basit bir env sahnesi
  const pm = new THREE.PMREMGenerator(renderer);
  const envSahne = new THREE.Scene();
  envSahne.background = new THREE.Color(0x6b7280);
  const beyaz = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
  const gri = new THREE.MeshBasicMaterial({ color: 0xbbbbbb, side: THREE.DoubleSide });
  const ust = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), beyaz);
  ust.position.set(0, 5, 0); ust.rotation.x = Math.PI / 2; envSahne.add(ust);
  const sol = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), beyaz);
  sol.position.set(-5, 0, 0); sol.rotation.y = Math.PI / 2; envSahne.add(sol);
  const sagOn = new THREE.Mesh(new THREE.PlaneGeometry(3, 3), gri);
  sagOn.position.set(4, 0, 4); sagOn.lookAt(0, 0, 0); envSahne.add(sagOn);
  scene.environment = pm.fromScene(envSahne, 0.04).texture;
  scene.environmentIntensity = ayar.ortam;

  scene.add(new THREE.HemisphereLight(0xffffff, 0x404040, 0.6));
  const yon = new THREE.DirectionalLight(0xffffff, 1.8);
  yon.position.set(-2, 4, 3);
  scene.add(yon);

  // Modeli yükle
  const gltf = await new GLTFLoader().loadAsync('/__model.glb');
  const kok = gltf.scene;
  kok.traverse((o) => { if (o.isMesh) o.frustumCulled = false; });

  // İç grup: ön yüzü +Z'ye getiren Y dönüşü
  const ic = new THREE.Group();
  ic.add(kok);
  const onAci = { '+z': 0, '-z': 180, '+x': -90, '-x': 90 }[ayar.on];
  ic.rotation.y = THREE.MathUtils.degToRad(onAci);
  ic.updateMatrixWorld(true);

  // Ölçekle ve taşı: taban y=0, x/z merkezi 0, yükseklik 1 birim
  const kutu0 = new THREE.Box3().setFromObject(ic);
  const boy0 = new THREE.Vector3(); kutu0.getSize(boy0);
  const olcek = 1 / (boy0.y || 1);
  ic.scale.setScalar(olcek);
  ic.updateMatrixWorld(true);
  const kutu1 = new THREE.Box3().setFromObject(ic);
  const merkez1 = new THREE.Vector3(); kutu1.getCenter(merkez1);
  ic.position.x -= merkez1.x;
  ic.position.z -= merkez1.z;
  ic.position.y -= kutu1.min.y;
  ic.updateMatrixWorld(true);

  // AYAK BULMA (yaw'dan önce, hizalanmış uzayda): y < 0.12 köşeleri x<0 ve x>0 diye ikiye ayır
  const v = new THREE.Vector3();
  let toplam = 0;
  ic.traverse((o) => {
    if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
    toplam += o.geometry.attributes.position.count;
  });
  const adim = Math.max(1, Math.ceil(toplam / 200000));
  let sayac = 0;
  const solKose = []; // x<0 → UZAK ayak ("arka")
  const sagKose = []; // x>0 → YAKIN ayak ("on")
  ic.traverse((o) => {
    if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
    const pos = o.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      if (sayac++ % adim !== 0) continue;
      v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
      if (v.y > ayar.bant[0] && v.y < ayar.bant[1]) {
        if (v.x < 0) solKose.push([v.x, v.z]);
        else if (v.x > 0) sagKose.push([v.x, v.z]);
      }
    }
  });
  if (!solKose.length || !sagKose.length) {
    throw new Error('Ayak bulunamadı (sol=' + solKose.length + ', sağ=' + sagKose.length + ')');
  }
  const ayakOzet = (liste) => {
    let xmin = Infinity, xmax = -Infinity, zmin = Infinity, zmax = -Infinity, xs = 0, zs = 0;
    for (const [x, z] of liste) {
      if (x < xmin) xmin = x; if (x > xmax) xmax = x;
      if (z < zmin) zmin = z; if (z > zmax) zmax = z;
      xs += x; zs += z;
    }
    return {
      ortX: xs / liste.length, ortZ: zs / liste.length,
      xYari: (xmax - xmin) / 2, zYari: (zmax - zmin) / 2,
    };
  };
  const arkaAyak = ayakOzet(solKose);
  const onAyak = ayakOzet(sagKose);

  // Dış grup: yaw (rotation.y = -yuzAci)
  const dis = new THREE.Group();
  dis.add(ic);
  dis.rotation.y = THREE.MathUtils.degToRad(-ayar.yuzAci);
  scene.add(dis);
  dis.updateMatrixWorld(true);

  // u: dünya uzayında yaw sonrası +X yönü
  const u = new THREE.Vector3(1, 0, 0).applyQuaternion(dis.quaternion).normalize();

  // Kamera: +Z tarafında, yataydan aci derece yukarıda
  const aciRad = THREE.MathUtils.degToRad(ayar.aci);
  const kamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.01, 100);
  kamera.position.set(0, Math.sin(aciRad), Math.cos(aciRad)).multiplyScalar(10);
  kamera.up.set(0, 1, 0);
  kamera.lookAt(0, 0.4, 0);
  kamera.updateMatrixWorld(true);

  // Çerçeve: dış grubun sınır kutusunun 8 köşesini kamera uzayına çevir, %6 pay, KARE çerçeve
  const kutuD = new THREE.Box3().setFromObject(dis);
  const kose = [
    new THREE.Vector3(kutuD.min.x, kutuD.min.y, kutuD.min.z),
    new THREE.Vector3(kutuD.max.x, kutuD.min.y, kutuD.min.z),
    new THREE.Vector3(kutuD.min.x, kutuD.max.y, kutuD.min.z),
    new THREE.Vector3(kutuD.max.x, kutuD.max.y, kutuD.min.z),
    new THREE.Vector3(kutuD.min.x, kutuD.min.y, kutuD.max.z),
    new THREE.Vector3(kutuD.max.x, kutuD.min.y, kutuD.max.z),
    new THREE.Vector3(kutuD.min.x, kutuD.max.y, kutuD.max.z),
    new THREE.Vector3(kutuD.max.x, kutuD.max.y, kutuD.max.z),
  ];
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const k of kose) {
    k.applyMatrix4(kamera.matrixWorldInverse);
    if (k.x < minX) minX = k.x; if (k.x > maxX) maxX = k.x;
    if (k.y < minY) minY = k.y; if (k.y > maxY) maxY = k.y;
  }
  const genX = maxX - minX, genY = maxY - minY;
  const yari = Math.max(genX, genY) * 1.06 / 2;
  const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;
  kamera.left = cx - yari; kamera.right = cx + yari;
  kamera.bottom = cy - yari; kamera.top = cy + yari;
  kamera.updateProjectionMatrix();
  kamera.updateMatrixWorld(true);

  // Malzemeleri topla (kırpma için)
  const malzemeler = [];
  dis.traverse((o) => {
    if (!o.isMesh) return;
    const m = o.material;
    if (Array.isArray(m)) malzemeler.push(...m);
    else if (m) malzemeler.push(m);
  });

  const kareAl = () => renderer.domElement.toDataURL('image/png');

  // (a) "tum": kırpmasız
  renderer.localClippingEnabled = false;
  for (const m of malzemeler) { m.clippingPlanes = []; m.needsUpdate = true; }
  renderer.render(scene, kamera);
  const tum = kareAl();

  // (b) "arka": u·p < 0.004 olan yarı kalır
  renderer.localClippingEnabled = true;
  const duzlemArka = new THREE.Plane(u.clone().negate(), 0.004);
  for (const m of malzemeler) {
    m.clippingPlanes = [duzlemArka];
    m.side = THREE.DoubleSide;
    m.needsUpdate = true;
  }
  renderer.render(scene, kamera);
  const arka = kareAl();

  // (c) "on": u·p >= 0 olan yarı kalır
  const duzlemOn = new THREE.Plane(u.clone(), 0);
  for (const m of malzemeler) {
    m.clippingPlanes = [duzlemOn];
    m.side = THREE.DoubleSide;
    m.needsUpdate = true;
  }
  renderer.render(scene, kamera);
  const on = kareAl();

  // ÇAPALAR: dünya noktalarını kameraya göre tuval pikseline izdüşür
  const izdus = (nokta) => {
    const p = nokta.clone().project(kamera);
    return [(p.x + 1) / 2 * boyut, (1 - p.y) / 2 * boyut];
  };
  // Ayak ölçüleri hizalanmış uzayda (iç grubun ÜST uzayı = dış grubun yerel uzayı) alındı: dış grupla dünyaya çevrilir
  const icNokta = (x, y, z) => { dis.updateMatrixWorld(true); return dis.localToWorld(new THREE.Vector3(x, y, z)); };
  const ayakCapa = (ayak) => {
    const taban = izdus(icNokta(ayak.ortX, 0, ayak.ortZ));
    const koseler = [
      izdus(icNokta(ayak.ortX - ayak.xYari, 0, ayak.ortZ - ayak.zYari)),
      izdus(icNokta(ayak.ortX + ayak.xYari, 0, ayak.ortZ - ayak.zYari)),
      izdus(icNokta(ayak.ortX - ayak.xYari, 0, ayak.ortZ + ayak.zYari)),
      izdus(icNokta(ayak.ortX + ayak.xYari, 0, ayak.ortZ + ayak.zYari)),
    ];
    let xmin = Infinity, xmax = -Infinity, ymin = Infinity, ymax = -Infinity;
    for (const [px, py] of koseler) {
      if (px < xmin) xmin = px; if (px > xmax) xmax = px;
      if (py < ymin) ymin = py; if (py > ymax) ymax = py;
    }
    return { taban, r: (xmax - xmin) / 2, ry: (ymax - ymin) / 2 };
  };
  const capa = {
    merkez: izdus(new THREE.Vector3(0, 0, 0)),
    arka: ayakCapa(arkaAyak),
    on: ayakCapa(onAyak),
  };

  return { tum, arka, on, capa, tuval: boyut };
};

window.takHazir = true;
</script>`;

// ---- Tarayıcıyı çalıştır ----
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium',
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
const p = await b.newPage({ viewport: { width: 1600, height: 1600 } });
p.on('pageerror', (e) => console.log('SAYFA HATASI', e.message));
p.on('console', (m) => { if (m.type() === 'error') console.log('KONSOL HATASI', m.text()); });

const gecici = fs.mkdtempSync(path.join(os.tmpdir(), 'tak-kare-'));
let cikisKodu = 0;
try {
  await p.goto(`http://127.0.0.1:${sunucu.address().port}/__tak.html`, { waitUntil: 'load' });
  await p.waitForFunction(() => window.takHazir === true, null, { timeout: 30000 });
  const ayar = { yuzAci: secenek.yuzAci, aci: secenek.aci, on: secenek.on, ortam: secenek.ortam, bant: secenek.bant };
  const veri = await p.evaluate((a) => window.takCiz(a), ayar);

  const coz = (d) => Buffer.from(d.replace(/^data:image\/png;base64,/, ''), 'base64');
  const tumYol = path.join(gecici, 'tum.png');
  const arkaYol = path.join(gecici, 'arka.png');
  const onYol = path.join(gecici, 'on.png');
  fs.writeFileSync(tumYol, coz(veri.tum));
  fs.writeFileSync(arkaYol, coz(veri.arka));
  fs.writeFileSync(onYol, coz(veri.on));

  const girdi = {
    tum: tumYol,
    arka: arkaYol,
    on: onYol,
    capa: veri.capa,
    onek: secenek.onek,
    yukseklik: secenek.yukseklik,
    yuzAci: secenek.yuzAci,
    aci: secenek.aci,
    onizle: secenek.onizle,
  };
  const girdiYol = path.join(gecici, 'girdi.json');
  fs.writeFileSync(girdiYol, JSON.stringify(girdi), 'utf-8');

  const python = process.platform === 'win32' ? 'python' : 'python3';
  const yaz = spawnSync(python, ['-I', path.join(KOK, 'araclar', 'tak_kare_yaz.py'), girdiYol], { stdio: 'inherit' });
  if (yaz.status !== 0) cikisKodu = 1;
} catch (e) {
  console.error('HATA', e && e.message ? e.message : e);
  cikisKodu = 1;
} finally {
  await b.close();
  sunucu.close();
  try { fs.rmSync(gecici, { recursive: true, force: true }); } catch {}
}
process.exit(cikisKodu);
