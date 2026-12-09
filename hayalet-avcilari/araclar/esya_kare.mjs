// Hayalet Avcıları: Meshy'den indirilmiş ham 3B eşya modelini (GLB) headless Chromium'da three.js ile
// şeffaf zeminde çizip oyunun eşya resmi yapar (www/gorsel/<anahtar>.webp) ve liste.js'e boyutunu yazar.
// Bu bir MODELİN render'ıdır: elle ya da kodla şekil çizilmez; yalnız model yüklenir, ışıklandırılır ve kare alınır.
// Kullanım: node araclar/esya_kare.mjs <glb yolu (KOK'a göreli ya da mutlak)> <anahtar>
//           [--aci 45] [--donus 0] [--sap oto|sol|sag] [--yukseklik 128] [--azami-genislik 256] [--ortam 0.35]
// --ortam: ortam haritasının gücü (metal yüzeyin yansıttığı ışık; yüksekse koyu döküm açık gri görünür).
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
if (arg.length < 2) {
  console.error('Kullanım: node araclar/esya_kare.mjs <glb yolu> <anahtar> [--aci 45] [--donus 0] [--sap oto|sol|sag] [--yukseklik 128] [--azami-genislik 256]');
  process.exit(1);
}
const glbGirdi = arg[0];
const anahtar = arg[1];
const secenek = { aci: 45, donus: 0, sap: 'oto', yukseklik: 128, azamiGenislik: 256, ortam: 0.35 };
for (let i = 2; i < arg.length; i++) {
  const a = arg[i];
  if (a === '--aci') secenek.aci = Number(arg[++i]);
  else if (a === '--donus') secenek.donus = Number(arg[++i]);
  else if (a === '--sap') secenek.sap = arg[++i];
  else if (a === '--yukseklik') secenek.yukseklik = Number(arg[++i]);
  else if (a === '--azami-genislik') secenek.azamiGenislik = Number(arg[++i]);
  else if (a === '--ortam') secenek.ortam = Number(arg[++i]);
  else { console.error('Bilinmeyen seçenek: ' + a); process.exit(1); }
}
if (!['oto', 'sol', 'sag'].includes(secenek.sap)) { console.error('--sap oto|sol|sag olmalı'); process.exit(1); }

// GLB yolu: KOK'a göreli ya da mutlak
const glbYol = path.isAbsolute(glbGirdi) ? glbGirdi : path.resolve(KOK, glbGirdi);
if (!fs.existsSync(glbYol)) { console.error('GLB bulunamadı: ' + glbYol); process.exit(1); }

// ---- Küçük sunucu: KOK'u sunar; ayrıca GLB'yi sabit /__model.glb yolundan sunar ----
const sunucu = http.createServer((q, r) => {
  const istekYolu = decodeURIComponent(new URL(q.url, 'http://x').pathname);
  if (istekYolu === '/__esya.html') {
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

window.esyaCiz = async (ayar) => {
  const boyut = ayar.boyut || 1024;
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

  // Sarmalayıcı: dönüş ve merkezleme burada
  const sarmalayici = new THREE.Group();
  sarmalayici.add(kok);
  scene.add(sarmalayici);

  // Yön bulma: sap eksenini ve yönünü tespit et
  let donusDerece = 0;
  if (ayar.sap === 'sol') {
    donusDerece = 0; // modelin +X'i sağda kalır
  } else if (ayar.sap === 'sag') {
    donusDerece = 180;
  } else {
    // 'oto': yatay eksenlerden uzun olanı sap ekseni say; köşelerin medyanı gövde tarafında,
    // sap medyanın karşı tarafındadır. Sapı dünya -X'e (ekranda sola) getirecek Y dönüşünü bul.
    sarmalayici.updateMatrixWorld(true);
    const kutu = new THREE.Box3().setFromObject(sarmalayici);
    const boy = new THREE.Vector3(); kutu.getSize(boy);
    const eksen = boy.x >= boy.z ? 'x' : 'z';
    // Tüm mesh köşelerinin (matrixWorld uygulanmış) o eksendeki değerlerini topla
    const degerler = [];
    const v = new THREE.Vector3();
    let toplam = 0;
    sarmalayici.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      const pos = o.geometry.attributes.position;
      toplam += pos.count;
    });
    const adim = Math.max(1, Math.ceil(toplam / 200000));
    let sayac = 0;
    sarmalayici.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      const pos = o.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        if (sayac++ % adim !== 0) continue;
        v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
        degerler.push(eksen === 'x' ? v.x : v.z);
      }
    });
    degerler.sort((a, b) => a - b);
    const medyan = degerler.length ? degerler[Math.floor(degerler.length / 2)] : 0;
    const merkez = eksen === 'x' ? (kutu.min.x + kutu.max.x) / 2 : (kutu.min.z + kutu.max.z) / 2;
    // Sap, medyanın kutu merkezine göre karşı tarafındadır
    const sapIsaret = medyan >= merkez ? -1 : 1; // sapın dünya eksenindeki işareti
    // Sap ekseni X ise: sap +X'te ise 180° döndür (sap -X'e gelsin); -X'te ise 0°.
    // Sap ekseni Z ise: three.js'te rotation.y = θ, (x, z) → (x·cosθ + z·sinθ, −x·sinθ + z·cosθ) yapar; +90° +Z'yi +X'e,
    // −90° +Z'yi −X'e götürür. Sap +Z'de ise −90°, −Z'de ise +90°.
    if (eksen === 'x') {
      donusDerece = sapIsaret > 0 ? 180 : 0;
    } else {
      donusDerece = sapIsaret > 0 ? -90 : 90;
    }
  }
  donusDerece += ayar.donus || 0;
  sarmalayici.rotation.y = THREE.MathUtils.degToRad(donusDerece);
  sarmalayici.updateMatrixWorld(true);

  // Merkezi origine taşı
  const kutu2 = new THREE.Box3().setFromObject(sarmalayici);
  const merkez2 = new THREE.Vector3(); kutu2.getCenter(merkez2);
  sarmalayici.position.sub(merkez2);
  sarmalayici.updateMatrixWorld(true);

  // Kamera: yataydan aci derece yukarıdan, ön (+Z) taraftan
  const kutu3 = new THREE.Box3().setFromObject(sarmalayici);
  const boy3 = new THREE.Vector3(); kutu3.getSize(boy3);
  const yaricap = Math.max(boy3.x, boy3.y, boy3.z) / 2 || 1;
  const aciRad = THREE.MathUtils.degToRad(ayar.aci);
  const kamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.01, 100 * yaricap);
  kamera.position.set(0, Math.sin(aciRad), Math.cos(aciRad)).multiplyScalar(10 * yaricap);
  kamera.up.set(0, 1, 0);
  kamera.lookAt(0, 0, 0);
  kamera.updateMatrixWorld(true);

  // Çerçeve: sınır kutusunun 8 köşesini kamera uzayına çevir
  const kose = [
    new THREE.Vector3(kutu3.min.x, kutu3.min.y, kutu3.min.z),
    new THREE.Vector3(kutu3.max.x, kutu3.min.y, kutu3.min.z),
    new THREE.Vector3(kutu3.min.x, kutu3.max.y, kutu3.min.z),
    new THREE.Vector3(kutu3.max.x, kutu3.max.y, kutu3.min.z),
    new THREE.Vector3(kutu3.min.x, kutu3.min.y, kutu3.max.z),
    new THREE.Vector3(kutu3.max.x, kutu3.min.y, kutu3.max.z),
    new THREE.Vector3(kutu3.min.x, kutu3.max.y, kutu3.max.z),
    new THREE.Vector3(kutu3.max.x, kutu3.max.y, kutu3.max.z),
  ];
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const k of kose) {
    k.applyMatrix4(kamera.matrixWorldInverse);
    if (k.x < minX) minX = k.x; if (k.x > maxX) maxX = k.x;
    if (k.y < minY) minY = k.y; if (k.y > maxY) maxY = k.y;
  }
  const genX = maxX - minX, genY = maxY - minY;
  const yari = Math.max(genX, genY) * 1.08 / 2;
  const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;
  kamera.left = cx - yari; kamera.right = cx + yari;
  kamera.bottom = cy - yari; kamera.top = cy + yari;
  kamera.updateProjectionMatrix();

  renderer.render(scene, kamera);
  return renderer.domElement.toDataURL('image/png');
};

window.esyaHazir = true;
</script>`;

// ---- Tarayıcıyı çalıştır ----
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium',
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
const p = await b.newPage({ viewport: { width: 1100, height: 1100 } });
p.on('pageerror', (e) => console.log('SAYFA HATASI', e.message));
p.on('console', (m) => { if (m.type() === 'error') console.log('KONSOL HATASI', m.text()); });

const gecici = fs.mkdtempSync(path.join(os.tmpdir(), 'esya-kare-'));
let cikisKodu = 0;
try {
  await p.goto(`http://127.0.0.1:${sunucu.address().port}/__esya.html`, { waitUntil: 'load' });
  await p.waitForFunction(() => window.esyaHazir === true, null, { timeout: 30000 });
  const ayar = { aci: secenek.aci, donus: secenek.donus, sap: secenek.sap, ortam: secenek.ortam, boyut: 1024 };
  const veri = await p.evaluate((a) => window.esyaCiz(a), ayar);
  const pngYolu = path.join(gecici, 'kare.png');
  fs.writeFileSync(pngYolu, Buffer.from(veri.replace(/^data:image\/png;base64,/, ''), 'base64'));

  const python = process.platform === 'win32' ? 'python' : 'python3';
  const yaz = spawnSync(python, ['-I', path.join(KOK, 'araclar', 'esya_kare_yaz.py'), pngYolu, anahtar, String(secenek.yukseklik), String(secenek.azamiGenislik)], { stdio: 'inherit' });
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
