// BSM1 (10 Aralık 2026): boss atışlarının 3B sayfası (küre + meteor taşı); oyun www/boss-3d.js boss3dAtisCiz ile çizer.
// Headless Chromium'da three.js ile iki 3B nesneyi YORDAMSAL (model dosyası yok) çizip tek sprite sayfasına fırınlar.
// Kullanım: node araclar/boss_atis_kare.mjs [--hucre 128] [--yukselim <derece>] [--onizle <png>]
// KMR3: --yukselim verilmezse oyun kamerasının açısı (araclar/kamera_aci.mjs → www/uc-avci.js KAMERA_ACI_DERECE).
// Çıktı: www/gorsel/boss3d-atis.webp (16×2 hücre, kalite 90, saydam zemin)
// Playwright + Chromium + Pillow gerekir; ağ gerekmez.
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { kameraAciDerece } from './kamera_aci.mjs'; // KMR3

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const { chromium } = await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs').href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.webp': 'image/webp' };

// ---- Komut satırı ----
const arg = process.argv.slice(2);
const secenek = { hucre: 128, onizle: null, yukselim: null };
for (let i = 0; i < arg.length; i++) {
  const a = arg[i];
  if (a === '--hucre') secenek.hucre = Number(arg[++i]);
  else if (a === '--onizle') secenek.onizle = arg[++i];
  else if (a === '--yukselim') secenek.yukselim = Number(arg[++i]); // KMR3
  else { console.error('Bilinmeyen seçenek: ' + a); process.exit(1); }
}
if (!Number.isInteger(secenek.hucre) || secenek.hucre < 32 || secenek.hucre > 1024) {
  console.error('Geçersiz --hucre: ' + secenek.hucre); process.exit(1);
}
if (secenek.yukselim === null) secenek.yukselim = kameraAciDerece(); // KMR3: oyun kamerasıyla aynı açı
if (!Number.isFinite(secenek.yukselim) || secenek.yukselim <= 0 || secenek.yukselim >= 90) {
  console.error('Geçersiz --yukselim: ' + secenek.yukselim); process.exit(1);
}

// ---- Küçük sunucu: KOK'u sunar ----
const sunucu = http.createServer((q, r) => {
  const istekYolu = decodeURIComponent(new URL(q.url, 'http://x').pathname);
  if (istekYolu === '/__atis.html') {
    r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    return r.end(SAYFA);
  }
  if (istekYolu === '/favicon.ico') { r.writeHead(204); return r.end(); }
  const f = path.resolve(KOK, istekYolu.replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(KOK) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(r);
}).listen(0, '127.0.0.1');

// ---- Tarayıcıda çalışacak sayfa (bellekten) ----
const SAYFA = `<!doctype html><meta charset="utf-8"><body style="margin:0;background:transparent">
<script type="module">
import * as THREE from '/www/lib/three.module.min.js';

// Deterministik hash: fract(sin(x*12.9898 + y*78.233 + z*37.719) * 43758.5453)
function hash3(x, y, z) {
  const s = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453;
  return s - Math.floor(s);
}

// Küre dokusu: 512×256 yordamsal sarmal (koyu kırmızı → turuncu → sarı şeritler)
function kureDokusu() {
  const W = 512, H = 256;
  const tuval = document.createElement('canvas');
  tuval.width = W; tuval.height = H;
  const ctx = tuval.getContext('2d');
  const img = ctx.createImageData(W, H);
  const d = img.data;
  // Renk durakları
  const c0 = [0xb9, 0x1c, 0x1c]; // koyu kırmızı
  const c1 = [0xf9, 0x73, 0x16]; // turuncu
  const c2 = [0xfd, 0xe0, 0x47]; // sarı
  for (let y = 0; y < H; y++) {
    const v = y / (H - 1);            // 0..1 enlem
    const enlem = (v - 0.5) * Math.PI; // -pi/2..pi/2
    for (let x = 0; x < W; x++) {
      const u = x / W;                 // 0..1 boylam
      const aci = u * Math.PI * 2;
      // Sarmal: açı + enlem*2pi*2 (iki tur), sinüs ile şerit
      const s = Math.sin(aci * 3 + enlem * 6 + Math.sin(enlem * 4) * 1.5);
      const t = (s + 1) * 0.5;         // 0..1
      // t'yi üç renk arasında karıştır
      let r, g, b;
      if (t < 0.5) {
        const k = t * 2;
        r = c0[0] + (c1[0] - c0[0]) * k;
        g = c0[1] + (c1[1] - c0[1]) * k;
        b = c0[2] + (c1[2] - c0[2]) * k;
      } else {
        const k = (t - 0.5) * 2;
        r = c1[0] + (c2[0] - c1[0]) * k;
        g = c1[1] + (c2[1] - c1[1]) * k;
        b = c1[2] + (c2[2] - c1[2]) * k;
      }
      // İnce parlak şeritler: sinüsün tepe noktalarında sarıya doğru
      const parlak = Math.pow(Math.max(0, s), 8) * 0.6;
      r = r + (255 - r) * parlak;
      g = g + (240 - g) * parlak;
      b = b + (120 - b) * parlak;
      const i = (y * W + x) * 4;
      d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(tuval);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

// Toon gradyanı (4 kademe) — boss_kare.mjs ile aynı
function gradyanYap() {
  const veri = new Uint8Array([90, 150, 210, 255]);
  const g = new THREE.DataTexture(veri, 4, 1, THREE.RedFormat);
  g.minFilter = THREE.NearestFilter;
  g.magFilter = THREE.NearestFilter;
  g.generateMipmaps = false;
  g.needsUpdate = true;
  return g;
}

// Kontur: geometri kopyası, normaller boyunca dışa itilmiş, BackSide
function konturEkle(mesh, itme, malzeme) {
  const g = mesh.geometry.clone();
  if (!g.attributes.normal) g.computeVertexNormals();
  const pos = g.attributes.position;
  const nor = g.attributes.normal;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(nor, i).normalize().multiplyScalar(itme);
    pos.setXYZ(i, pos.getX(i) + v.x, pos.getY(i) + v.y, pos.getZ(i) + v.z);
  }
  pos.needsUpdate = true;
  const k = new THREE.Mesh(g, malzeme);
  k.frustumCulled = false;
  mesh.add(k);
  return k;
}

// Küre: yarıçap 1, sarmal doku, toon + emissive, tepede altın taç
function kureYap(gradyan, konturMalzeme) {
  const grup = new THREE.Group();
  const doku = kureDokusu();
  const mat = new THREE.MeshToonMaterial({
    map: doku,
    gradientMap: gradyan,
    emissive: new THREE.Color(0xff3b1f),
    emissiveIntensity: 0.35,
  });
  const kure = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), mat);
  kure.frustumCulled = false;
  grup.add(kure);
  konturEkle(kure, 0.06, konturMalzeme);

  // Taç: ince halka + 5 küçük koni
  const altin = new THREE.MeshToonMaterial({
    color: 0xf5b301,
    gradientMap: gradyan,
    emissive: new THREE.Color(0xf5b301),
    emissiveIntensity: 0.15,
  });
  const halka = new THREE.Mesh(new THREE.TorusGeometry(0.40, 0.075, 12, 32), altin);
  halka.rotation.x = Math.PI / 2;
  halka.position.y = 0.93;
  halka.frustumCulled = false;
  grup.add(halka);
  konturEkle(halka, 0.02, konturMalzeme);

  const koniGeo = new THREE.ConeGeometry(0.10, 0.30, 8);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const koni = new THREE.Mesh(koniGeo, altin);
    koni.position.set(Math.cos(a) * 0.40, 1.08, Math.sin(a) * 0.40);
    koni.frustumCulled = false;
    grup.add(koni);
    konturEkle(koni, 0.015, konturMalzeme);
  }

  // Kameradan 30° geriye eğik: taç üst kenarda profilden görünür (öne eğikken yukarıdan halka gibi kalıyordu)
  grup.rotation.x = THREE.MathUtils.degToRad(-30);
  return grup;
}

// Kaya: IcosahedronGeometry(1,2), deterministik hash gürültüsü, çatlak köşe renkleri
function kayaYap(gradyan, konturMalzeme) {
  const geo = new THREE.IcosahedronGeometry(1, 2);
  const pos = geo.attributes.position;
  const n = pos.count;
  const renkler = new Float32Array(n * 3);
  const taban = new THREE.Color(0x4a3b35);
  const catlak = new THREE.Color(0xff7a1a);
  const v = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    v.set(pos.getX(i), pos.getY(i), pos.getZ(i));
    const h = hash3(v.x, v.y, v.z);
    const olcek = 0.82 + h * 0.30; // 0.82..1.12
    v.multiplyScalar(olcek);
    pos.setXYZ(i, v.x, v.y, v.z);
    // Çatlak: hash'e göre ~%18 köşe turuncu
    const h2 = hash3(v.x * 1.7 + 3.1, v.y * 1.7 + 7.3, v.z * 1.7 + 1.9);
    if (h2 < 0.18) {
      renkler[i * 3] = catlak.r;
      renkler[i * 3 + 1] = catlak.g;
      renkler[i * 3 + 2] = catlak.b;
    } else {
      renkler[i * 3] = taban.r;
      renkler[i * 3 + 1] = taban.g;
      renkler[i * 3 + 2] = taban.b;
    }
  }
  pos.needsUpdate = true;
  geo.setAttribute('color', new THREE.BufferAttribute(renkler, 3));
  geo.computeVertexNormals();

  const mat = new THREE.MeshToonMaterial({
    vertexColors: true,
    gradientMap: gradyan,
    emissive: new THREE.Color(0xff7a1a),
    emissiveIntensity: 0.25,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  const grup = new THREE.Group();
  grup.add(mesh);
  konturEkle(mesh, 0.06, konturMalzeme);
  return grup;
}

window.atisCiz = async (ayar) => {
  const hucre = ayar.hucre;
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(hucre, hucre);
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  document.body.appendChild(renderer.domElement);

  const scene = new THREE.Scene();

  // Işık: sol üstten (boss_kare.mjs ile aynı yön)
  const yon = new THREE.DirectionalLight(0xffffff, 1.6);
  yon.position.set(-80, 140, 90);
  scene.add(yon);
  scene.add(new THREE.AmbientLight(0xffffff, 0.55));

  const gradyan = gradyanYap();
  const konturMalzeme = new THREE.MeshBasicMaterial({ color: 0x1a1020, side: THREE.BackSide });

  // Kamera: ortografik, ayar.yukselim derece (KMR3: varsayılan oyun kamerası 55°)
  const e = THREE.MathUtils.degToRad(ayar.yukselim);
  const R = 8;
  const kamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.01, R * 4);
  kamera.position.set(0, Math.sin(e) * R, Math.cos(e) * R);
  kamera.up.set(0, 1, 0);
  kamera.lookAt(0, 0, 0);
  kamera.updateMatrixWorld(true);

  // Her nesne için: 16 dönüş karesi çiz, ekran sınırlarını ölç, TEK çerçeve kur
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

  const kareAl = () => renderer.domElement.toDataURL('image/png');

  // Kareleri çiz: her nesne için 16 dönüş
  const ciz = (nesne, donusFn) => {
    scene.add(nesne);
    // Ölçüm geçişi: 16 dönüş için ekran sınırları
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (let i = 0; i < 16; i++) {
      donusFn(nesne, i);
      nesne.updateMatrixWorld(true);
      // Köşe noktalarının gerçek izdüşümü (eksen hizalı kutu köşeleri dönen nesneyi ~%40 büyük sayıp hücrede küçük gösteriyordu)
      const p = new THREE.Vector3();
      nesne.traverse((m) => {
        if (!m.isMesh || !m.geometry || !m.geometry.attributes.position) return;
        const konum = m.geometry.attributes.position;
        for (let v = 0; v < konum.count; v++) {
          p.fromBufferAttribute(konum, v).applyMatrix4(m.matrixWorld).applyMatrix4(kamera.matrixWorldInverse);
          if (p.x < minX) minX = p.x; if (p.x > maxX) maxX = p.x;
          if (p.y < minY) minY = p.y; if (p.y > maxY) maxY = p.y;
        }
      });
    }
    const genX = maxX - minX, genY = maxY - minY;
    const yari = Math.max(genX, genY) / 0.80 / 2; // en büyük boyut hücrenin ~%80'i
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    kamera.left = cx - yari; kamera.right = cx + yari;
    kamera.bottom = cy - yari; kamera.top = cy + yari;
    kamera.updateProjectionMatrix();
    kamera.updateMatrixWorld(true);

    const liste = [];
    for (let i = 0; i < 16; i++) {
      donusFn(nesne, i);
      nesne.updateMatrixWorld(true);
      renderer.render(scene, kamera);
      liste.push(kareAl());
    }
    scene.remove(nesne);
    return liste;
  };

  // Küre: düşey eksen etrafında dönüş (i·22.5°)
  const kure = kureYap(gradyan, konturMalzeme);
  const kureKareler = ciz(kure, (o, i) => {
    o.rotation.y = THREE.MathUtils.degToRad(i * 22.5);
  });

  // Kaya: (1,0.6,0.3) normalize ekseni etrafında takla (i·22.5°)
  const kaya = kayaYap(gradyan, konturMalzeme);
  const eksen = new THREE.Vector3(1, 0.6, 0.3).normalize();
  const kayaKareler = ciz(kaya, (o, i) => {
    o.setRotationFromAxisAngle(eksen, THREE.MathUtils.degToRad(i * 22.5));
  });

  // Önizleme: gri zeminli PNG (küre satırı, 16 kare)
  let onizle = null;
  if (ayar.onizle) {
    scene.background = new THREE.Color(0x808080);
    renderer.setClearColor(0x808080, 1);
    scene.add(kure);
    // Önizleme için aynı çerçeveyi yeniden kur (küre ölçümünden)
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (let i = 0; i < 16; i++) {
      kure.rotation.y = THREE.MathUtils.degToRad(i * 22.5);
      kure.updateMatrixWorld(true);
      const k = new THREE.Box3().setFromObject(kure);
      for (const p of kose(k)) {
        p.applyMatrix4(kamera.matrixWorldInverse);
        if (p.x < minX) minX = p.x; if (p.x > maxX) maxX = p.x;
        if (p.y < minY) minY = p.y; if (p.y > maxY) maxY = p.y;
      }
    }
    const genX = maxX - minX, genY = maxY - minY;
    const yari = Math.max(genX, genY) * 1.06 / 2;
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    kamera.left = cx - yari; kamera.right = cx + yari;
    kamera.bottom = cy - yari; kamera.top = cy + yari;
    kamera.updateProjectionMatrix();
    kamera.updateMatrixWorld(true);
    kure.rotation.y = 0;
    kure.updateMatrixWorld(true);
    renderer.render(scene, kamera);
    onizle = kareAl();
    scene.remove(kure);
    scene.background = null;
    renderer.setClearColor(0x000000, 0);
  }

  return { kureKareler, kayaKareler, hucre };
};

window.atisHazir = true;
</script>`;

// ---- Tarayıcıyı çalıştır ----
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium',
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
const p = await b.newPage({ viewport: { width: 1600, height: 1600 } });
p.on('pageerror', (e) => console.log('SAYFA HATASI', e.message));
p.on('console', (m) => { if (m.type() === 'error') console.log('KONSOL HATASI', m.text()); });

const gecici = fs.mkdtempSync(path.join(os.tmpdir(), 'boss-atis-'));
let cikisKodu = 0;
try {
  await p.goto(`http://127.0.0.1:${sunucu.address().port}/__atis.html`, { waitUntil: 'load' });
  await p.waitForFunction(() => window.atisHazir === true, null, { timeout: 30000 });
  const ayar = { hucre: secenek.hucre, yukselim: secenek.yukselim, onizle: !!secenek.onizle };
  const veri = await p.evaluate((a) => window.atisCiz(a), ayar);

  const coz = (d) => Buffer.from(d.replace(/^data:image\/png;base64,/, ''), 'base64');
  const kureYollar = [];
  const kayaYollar = [];
  for (let i = 0; i < 16; i++) {
    const yk = path.join(gecici, `kure-${i}.png`);
    fs.writeFileSync(yk, coz(veri.kureKareler[i]));
    kureYollar.push(yk);
    const ya = path.join(gecici, `kaya-${i}.png`);
    fs.writeFileSync(ya, coz(veri.kayaKareler[i]));
    kayaYollar.push(ya);
  }
  let onizleYol = null;
  if (veri.onizle) {
    onizleYol = path.join(gecici, 'onizle.png');
    fs.writeFileSync(onizleYol, coz(veri.onizle));
  }

  const girdi = {
    kure: kureYollar,
    kaya: kayaYollar,
    hucre: veri.hucre,
    onizle: onizleYol,
    onizleHedef: secenek.onizle ? path.resolve(secenek.onizle) : null,
    kok: KOK,
  };
  const girdiYol = path.join(gecici, 'girdi.json');
  fs.writeFileSync(girdiYol, JSON.stringify(girdi), 'utf-8');

  const python = process.platform === 'win32' ? 'python' : 'python3';
  const yaz = spawnSync(python, ['-I', '-c', `
import sys, json, os
from PIL import Image, ImageDraw
g = json.load(open(sys.argv[1], 'r', encoding='utf-8'))
hucre = g['hucre']
sayfa = Image.new('RGBA', (hucre * 16, hucre * 2), (0, 0, 0, 0))
for i, yol in enumerate(g['kure']):
    im = Image.open(yol).convert('RGBA')
    sayfa.paste(im, (i * hucre, 0), im)
for i, yol in enumerate(g['kaya']):
    im = Image.open(yol).convert('RGBA')
    sayfa.paste(im, (i * hucre, hucre), im)
hedef = os.path.join(g['kok'], 'www', 'gorsel', 'boss3d-atis.webp')
os.makedirs(os.path.dirname(hedef), exist_ok=True)
sayfa.save(hedef, 'WEBP', quality=90)
if g.get('onizle') and g.get('onizleHedef'):
    on = Image.new('RGBA', (hucre * 16, hucre), (128, 128, 128, 255))
    im = Image.open(g['onizle']).convert('RGBA')
    on.paste(im, (0, 0), im)
    d = ImageDraw.Draw(on)
    for i in range(1, 16):
        d.line([(i * hucre, 0), (i * hucre, hucre)], fill=(60, 60, 60, 255), width=1)
    on.save(g['onizleHedef'], 'PNG')
`, girdiYol], { stdio: 'inherit' });
  if (yaz.status !== 0) cikisKodu = 1;

  const webpYol = path.join(KOK, 'www', 'gorsel', 'boss3d-atis.webp');
  const kb = fs.existsSync(webpYol) ? (fs.statSync(webpYol).size / 1024).toFixed(1) : '?';
  console.log(`hucre=${veri.hucre} sayfa=${veri.hucre * 16}x${veri.hucre * 2}`);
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
