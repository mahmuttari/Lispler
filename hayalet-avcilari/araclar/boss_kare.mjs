// Hayalet Avcıları BMD1: Meshy'den indirilmiş iskeletsiz, dokulu boss hayalet modelini (GLB)
// headless Chromium'da three.js ile 8 yön × 3 ifade (normal/ofke/acı) olarak çizer ve tek bir
// sprite sayfasına fırınlar. Oyunda boss bu sayfadan yön ve ifadeye göre kare seçer.
// Bu bir MODELİN render'ıdır; kodla şekil çizilmez.
// Kullanım: node araclar/boss_kare.mjs <glb> --kod <kod> [--yukselim 47.3] [--hucre 256] [--onizle <png>]
//   <kod>: "klasik" ya da iki harfli ülke kodu (büyük harf, ör. TR)
// Çıktı: www/gorsel/boss3d-<kod>.webp (8×3 hücre, kalite 90, saydam zemin)
//        araclar/boss3d-veri.json (tüm kodlar) ve www/boss-3d-veri.js (window.BOSS3D)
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
  console.error('Kullanım: node araclar/boss_kare.mjs <glb> --kod <kod> [--yukselim 47.3] [--hucre 256] [--onizle <png>]');
  process.exit(1);
}
const glbGirdi = arg[0];
const secenek = { kod: null, yukselim: 47.3, hucre: 256, onizle: null, on: '+z' };
for (let i = 1; i < arg.length; i++) {
  const a = arg[i];
  if (a === '--kod') secenek.kod = arg[++i];
  else if (a === '--yukselim') secenek.yukselim = Number(arg[++i]);
  else if (a === '--hucre') secenek.hucre = Number(arg[++i]);
  else if (a === '--onizle') secenek.onizle = arg[++i];
  else if (a === '--on') secenek.on = arg[++i];
  else { console.error('Bilinmeyen seçenek: ' + a); process.exit(1); }
}
if (!secenek.kod) { console.error('--kod zorunlu (klasik ya da iki harfli ülke kodu)'); process.exit(1); }
if (!(secenek.kod === 'klasik' || /^[A-Z]{2}$/.test(secenek.kod))) {
  console.error('Geçersiz --kod: ' + secenek.kod + ' (klasik ya da iki büyük harf olmalı)');
  process.exit(1);
}
if (!Number.isFinite(secenek.yukselim) || secenek.yukselim <= 0 || secenek.yukselim >= 90) {
  console.error('Geçersiz --yukselim: ' + secenek.yukselim); process.exit(1);
}
if (!Number.isInteger(secenek.hucre) || secenek.hucre < 32 || secenek.hucre > 1024) {
  console.error('Geçersiz --hucre: ' + secenek.hucre); process.exit(1);
}
if (!['+z', '-z'].includes(secenek.on)) { console.error('--on +z|-z olmalı'); process.exit(1); }

const glbYol = path.isAbsolute(glbGirdi) ? glbGirdi : path.resolve(KOK, glbGirdi);
if (!fs.existsSync(glbYol)) { console.error('GLB bulunamadı: ' + glbYol); process.exit(1); }

// ---- Küçük sunucu: KOK'u sunar; ayrıca GLB'yi sabit /__model.glb yolundan sunar ----
const sunucu = http.createServer((q, r) => {
  const istekYolu = decodeURIComponent(new URL(q.url, 'http://x').pathname);
  if (istekYolu === '/__boss.html') {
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

window.bossCiz = async (ayar) => {
  const hucre = ayar.hucre;
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(hucre, hucre);
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  document.body.appendChild(renderer.domElement);

  const scene = new THREE.Scene();

  // Işık: oyunun avcı ışığıyla aynı yön (dünyada sabit; model döner, ışık dönmez)
  const yon = new THREE.DirectionalLight(0xffffff, 1.6);
  yon.position.set(-80, 140, 90);
  scene.add(yon);
  scene.add(new THREE.AmbientLight(0xffffff, 0.55));

  // Modeli yükle
  const gltf = await new GLTFLoader().loadAsync('/__model.glb');
  const kok = gltf.scene;
  kok.traverse((o) => { if (o.isMesh) o.frustumCulled = false; });

  // İç grup: --on -z ise 180° döndür (Meshy varsayılan +z)
  const ic = new THREE.Group();
  ic.add(kok);
  if (ayar.on === '-z') ic.rotation.y = Math.PI;
  ic.updateMatrixWorld(true);

  // Sınır kutusuna göre ortala: x-z merkezi 0, alt yüz y=0
  const kutu0 = new THREE.Box3().setFromObject(ic);
  const merkez0 = new THREE.Vector3(); kutu0.getCenter(merkez0);
  ic.position.x -= merkez0.x;
  ic.position.z -= merkez0.z;
  ic.position.y -= kutu0.min.y;
  ic.updateMatrixWorld(true);

  const kutu1 = new THREE.Box3().setFromObject(ic);
  const boy = kutu1.max.y - kutu1.min.y;
  const yMerkez = boy / 2;

  // Toon gradyanı: 4 kademe
  const gradyanVeri = new Uint8Array([90, 150, 210, 255]);
  const gradyan = new THREE.DataTexture(gradyanVeri, 4, 1, THREE.RedFormat);
  gradyan.minFilter = THREE.NearestFilter;
  gradyan.magFilter = THREE.NearestFilter;
  gradyan.generateMipmaps = false;
  gradyan.needsUpdate = true;

  // Malzemeleri toon'a çevir; orijinal dokuları sakla
  const toonlar = [];
  const konturlar = [];
  const konturMalzeme = new THREE.MeshBasicMaterial({ color: 0x1a1020, side: THREE.BackSide });
  const itme = boy * 0.012;

  const aglar = [];
  kok.traverse((o) => { if (o.isMesh) aglar.push(o); }); // önce topla: kontur eklemek gezinmeyi sonsuz döngüye sokar
  aglar.forEach((o) => {
    const eski = o.material;
    const eskiListe = Array.isArray(eski) ? eski : [eski];
    const yeniListe = eskiListe.map((m) => {
      const t = new THREE.MeshToonMaterial();
      if (m && m.map) {
        m.map.colorSpace = THREE.SRGBColorSpace;
        t.map = m.map;
      } else if (m && m.color) {
        t.color.copy(m.color);
      }
      t.gradientMap = gradyan;
      toonlar.push(t);
      return t;
    });
    o.material = Array.isArray(eski) ? yeniListe : yeniListe[0];

    // Kontur: geometri kopyası, normaller boyunca dışa itilmiş, BackSide
    const g = o.geometry.clone();
    if (!g.attributes.normal) g.computeVertexNormals();
    const pos = g.attributes.position;
    const nor = g.attributes.normal;
    const v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(nor, i).normalize().multiplyScalar(itme);
      pos.setXYZ(i, pos.getX(i) + v.x, pos.getY(i) + v.y, pos.getZ(i) + v.z);
    }
    pos.needsUpdate = true;
    const kontur = new THREE.Mesh(g, konturMalzeme);
    kontur.frustumCulled = false;
    o.add(kontur);
    konturlar.push(kontur);
  });

  // Dış grup: yön döndürmesi burada
  const dis = new THREE.Group();
  dis.add(ic);
  scene.add(dis);
  dis.updateMatrixWorld(true);

  // Kamera: ortografik, yükselim ayar.yukselim derece
  const e = THREE.MathUtils.degToRad(ayar.yukselim);
  const R = boy * 4;
  const kamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.01, R * 4);
  kamera.position.set(0, Math.sin(e) * R + yMerkez, Math.cos(e) * R);
  kamera.up.set(0, 1, 0);
  kamera.lookAt(0, yMerkez, 0);
  kamera.updateMatrixWorld(true);

  // İlk geçiş: 8 yön için ekran sınırlarını ölç, en büyüğüne göre TEK çerçeve kur (%6 pay)
  const kose = (k) => [
    new THREE.Vector3(k.min.x, k.min.y, k.min.z),
    new THREE.Vector3(k.max.x, k.min.y, k.min.z),
    new THREE.Vector3(k.min.x, k.max.y, k.min.z),
    new THREE.Vector3(k.max.x, k.max.y, k.min.z),
    new THREE.Vector3(k.min.x, k.min.y, k.max.z),
    new THREE.Vector3(k.max.x, k.min.y, k.max.z),
    new THREE.Vector3(k.min.x, k.max.y, k.max.z),
    new THREE.Vector3(k.max.x, k.max.y, k.max.z),
  ];
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (let i = 0; i < 8; i++) {
    dis.rotation.y = THREE.MathUtils.degToRad(i * 45);
    dis.updateMatrixWorld(true);
    const k = new THREE.Box3().setFromObject(dis);
    for (const p of kose(k)) {
      p.applyMatrix4(kamera.matrixWorldInverse);
      if (p.x < minX) minX = p.x; if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y; if (p.y > maxY) maxY = p.y;
    }
  }
  const genX = maxX - minX, genY = maxY - minY;
  const yari = Math.max(genX, genY) * 1.06 / 2;
  const cx = (minX + maxX) / 2;
  // Dikey: çerçeve 8 yönün ölçülmüş sınırlarına ortalanır (hiçbir yönde kesilme olmaz); zemin temas noktası
  // (dünya 0,0,0 = alt yüz ortası) her hücrede aynı piksele düşer, çapa odur.
  const cy = (minY + maxY) / 2;
  kamera.left = cx - yari; kamera.right = cx + yari;
  kamera.bottom = cy - yari; kamera.top = cy + yari;
  kamera.updateProjectionMatrix();
  kamera.updateMatrixWorld(true);

  // Kare al
  const kareAl = () => renderer.domElement.toDataURL('image/png');

  // Malzemeleri normale döndür
  const sifirla = () => {
    for (const t of toonlar) {
      t.emissive.setHex(0x000000);
      t.emissiveIntensity = 0;
    }
    ic.rotation.x = 0;
  };

  const satirlar = ['normal', 'ofke', 'aci'];
  const kareler = {}; // satir -> [8 dataURL]

  for (const satir of satirlar) {
    sifirla();
    if (satir === 'ofke') {
      for (const t of toonlar) {
        t.emissive.setHex(0xff2a1a);
        t.emissiveIntensity = 0.35;
      }
      // Model kökü 6° öne eğik (yön döndürmesinden ÖNCE, modelin kendi önüne doğru)
      ic.rotation.x = THREE.MathUtils.degToRad(6);
    } else if (satir === 'aci') {
      for (const t of toonlar) {
        t.emissive.setHex(0xffe4e4);
        t.emissiveIntensity = 0.1; // B3D1: hafif açılır, boss kırmızı kalır (oyun vuruşta ayrıca beyaz parlama ekler: an.beyaz; 0,3'te ikisi üst üste boss'u beyaza çeviriyordu)
      }
      ic.rotation.x = THREE.MathUtils.degToRad(-5); // acı: vuruşla hafif geri savrulma (yalnız renk değil duruşla da ayrılır)
    }
    const liste = [];
    for (let i = 0; i < 8; i++) {
      dis.rotation.y = THREE.MathUtils.degToRad(i * 45);
      dis.updateMatrixWorld(true);
      renderer.render(scene, kamera);
      liste.push(kareAl());
    }
    kareler[satir] = liste;
  }
  sifirla();

  // Çapa ve boyut: yön 0, normal satırda modelin ekran sınırları
  dis.rotation.y = 0;
  dis.updateMatrixWorld(true);
  const kutuSon = new THREE.Box3().setFromObject(dis);
  let sMinX = Infinity, sMaxX = -Infinity, sMinY = Infinity, sMaxY = -Infinity;
  for (const p of kose(kutuSon)) {
    p.applyMatrix4(kamera.matrixWorldInverse);
    if (p.x < sMinX) sMinX = p.x; if (p.x > sMaxX) sMaxX = p.x;
    if (p.y < sMinY) sMinY = p.y; if (p.y > sMaxY) sMaxY = p.y;
  }
  // Kamera uzayı → piksel: x: (x - left)/(right-left)*hucre; y: (top - y)/(top-bottom)*hucre
  const pxX = (x) => (x - kamera.left) / (kamera.right - kamera.left) * hucre;
  const pxY = (y) => (kamera.top - y) / (kamera.top - kamera.bottom) * hucre;
  const zemin = new THREE.Vector3(0, 0, 0).applyMatrix4(kamera.matrixWorldInverse); // alt yüz ortası (yönden bağımsız)
  const capaX = pxX(zemin.x);
  const capaY = pxY(zemin.y);
  const en = pxX(sMaxX) - pxX(sMinX);
  const boyPx = pxY(sMinY) - pxY(sMaxY);

  // Önizleme: gri zeminli PNG (aynı sayfa)
  let onizle = null;
  if (ayar.onizle) {
    const eskiArka = scene.background;
    scene.background = new THREE.Color(0x808080);
    renderer.setClearColor(0x808080, 1);
    dis.rotation.y = 0;
    dis.updateMatrixWorld(true);
    renderer.render(scene, kamera);
    onizle = kareAl();
    scene.background = eskiArka;
    renderer.setClearColor(0x000000, 0);
  }

  return { kareler, capaX, capaY, boy: boyPx, en, hucre };
};

window.bossHazir = true;
</script>`;

// ---- Tarayıcıyı çalıştır ----
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium',
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
const p = await b.newPage({ viewport: { width: 1600, height: 1600 } });
p.on('pageerror', (e) => console.log('SAYFA HATASI', e.message));
p.on('console', (m) => { if (m.type() === 'error') console.log('KONSOL HATASI', m.text()); });

const gecici = fs.mkdtempSync(path.join(os.tmpdir(), 'boss-kare-'));
let cikisKodu = 0;
try {
  await p.goto(`http://127.0.0.1:${sunucu.address().port}/__boss.html`, { waitUntil: 'load' });
  await p.waitForFunction(() => window.bossHazir === true, null, { timeout: 30000 });
  const ayar = { hucre: secenek.hucre, yukselim: secenek.yukselim, on: secenek.on, onizle: !!secenek.onizle };
  const veri = await p.evaluate((a) => window.bossCiz(a), ayar);

  const coz = (d) => Buffer.from(d.replace(/^data:image\/png;base64,/, ''), 'base64');
  const satirlar = ['normal', 'ofke', 'aci'];
  const kareYollar = {};
  for (const s of satirlar) {
    kareYollar[s] = [];
    for (let i = 0; i < 8; i++) {
      const y = path.join(gecici, `${s}-${i}.png`);
      fs.writeFileSync(y, coz(veri.kareler[s][i]));
      kareYollar[s].push(y);
    }
  }
  let onizleYol = null;
  if (veri.onizle) {
    onizleYol = path.join(gecici, 'onizle.png');
    fs.writeFileSync(onizleYol, coz(veri.onizle));
  }

  const girdi = {
    kareler: kareYollar,
    satirlar,
    hucre: veri.hucre,
    capaX: veri.capaX,
    capaY: veri.capaY,
    boy: veri.boy,
    en: veri.en,
    kod: secenek.kod,
    yukselim: secenek.yukselim,
    onizle: onizleYol,
    onizleHedef: secenek.onizle ? path.resolve(secenek.onizle) : null,
    kok: KOK,
  };
  const girdiYol = path.join(gecici, 'girdi.json');
  fs.writeFileSync(girdiYol, JSON.stringify(girdi), 'utf-8');

  const python = process.platform === 'win32' ? 'python' : 'python3';
  const yaz = spawnSync(python, ['-I', path.join(KOK, 'araclar', 'boss_kare_yaz.py'), girdiYol], { stdio: 'inherit' });
  if (yaz.status !== 0) cikisKodu = 1;

  // Konsol özeti
  const webpYol = path.join(KOK, 'www', 'gorsel', `boss3d-${secenek.kod}.webp`);
  const kb = fs.existsSync(webpYol) ? (fs.statSync(webpYol).size / 1024).toFixed(1) : '?';
  console.log(`kod=${secenek.kod} hucre=${veri.hucre} sayfa=${veri.hucre * 8}x${veri.hucre * 3}`);
  console.log(`capaX=${veri.capaX.toFixed(2)} capaY=${veri.capaY.toFixed(2)} boy=${veri.boy.toFixed(2)} en=${veri.en.toFixed(2)}`);
  console.log(`dosya=${webpYol} (${kb} KB)`);
} catch (e) {
  console.error('HATA', e && e.message ? e.message : e);
  cikisKodu = 1;
} finally {
  await b.close();
  sunucu.close();
  try { fs.rmSync(gecici, { recursive: true, force: true }); } catch {}
}
process.exit(cikisKodu);
