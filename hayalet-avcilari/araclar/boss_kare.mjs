// Hayalet Avcıları B3Y1: Meshy'den indirilmiş iskeletsiz, dokulu boss hayalet modelini (GLB)
// headless Chromium'da three.js ile 8 yön × 5 yüz ifadesi (bekle/kovala/kirp/acı/ofke) olarak çizer
// ve tek bir sprite sayfasına fırınlar. Oyunda boss bu sayfadan yön ve ifadeye göre kare seçer.
// Bu bir MODELİN render'ıdır; kodla şekil çizilmez. Yüz ifadeleri 2B onaylı resimlerden (saydam PNG
// çıkartmalar) gelir ve shader içinde modelin yüzüne ÖNDEN düzlemsel izdüşümle yansıtılır; modelin
// kendi boyalı yüzü önce tenle örtülür. Böylece ifade her yönde perspektifle döner, arkadan görünmez.
// Kullanım: node araclar/boss_kare.mjs <glb> --kod <kod> [--yukselim <derece>] [--hucre 256] [--onizle <png>] [--yuzonizle <png>]
//   <kod>: "klasik" ya da iki harfli ülke kodu (büyük harf, ör. TR)
// Çıktı: www/gorsel/boss3d-<kod>.webp (8×5 hücre, kalite 90, saydam zemin)
//        araclar/boss3d-veri.json (tüm kodlar) ve www/boss-3d-veri.js (window.BOSS3D)
// Playwright + Chromium + Pillow gerekir; ağ gerekmez.
import { kameraAciDerece } from './kamera_aci.mjs'; // KMR3
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const { chromium } = await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs').href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.glb': 'model/gltf-binary', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json' };

// ---- Komut satırı ----
const arg = process.argv.slice(2);
if (arg.length < 1) {
  console.error('Kullanım: node araclar/boss_kare.mjs <glb> --kod <kod> [--yukselim <derece; varsayılan oyun kamerası>] [--hucre 256] [--onizle <png>] [--yuzonizle <png>] [--yuz3b] [--cikis <dizin>] [--goz x1,y1,x2,y2]');
  process.exit(1);
}
const glbGirdi = arg[0];
const secenek = { kod: null, yukselim: kameraAciDerece(), /* KMR3: oyun kamerasıyla aynı açı (araclar/kamera_aci.mjs) */ hucre: 256, onizle: null, yuzonizle: null, on: '+z', yuz3b: false, cikis: null, goz: null };
for (let i = 1; i < arg.length; i++) {
  const a = arg[i];
  if (a === '--kod') secenek.kod = arg[++i];
  else if (a === '--yukselim') secenek.yukselim = Number(arg[++i]);
  else if (a === '--hucre') secenek.hucre = Number(arg[++i]);
  else if (a === '--onizle') secenek.onizle = arg[++i];
  else if (a === '--yuzonizle') secenek.yuzonizle = arg[++i];
  else if (a === '--on') secenek.on = arg[++i];
  else if (a === '--yuz3b') secenek.yuz3b = true; // YUZ3B: 2B yüz izdüşümü yerine 3B yüz takımı
  else if (a === '--cikis') secenek.cikis = arg[++i]; // YUZ3B: webp bu dizine; veri dosyaları değişmez (pilot)
  else if (a === '--goz') secenek.goz = arg[++i].split(',').map(Number); // ITY1: elle göz konumu x1,y1,x2,y2 (ön yüz görüntüsü, 512 px; maskeli IT)
  else { console.error('Bilinmeyen seçenek: ' + a); process.exit(1); }
}
if (!secenek.kod) { console.error('--kod zorunlu (klasik ya da iki harfli ülke kodu)'); process.exit(1); }
// ITY1 (11 Ara 2026): gözü kendiliğinden bulunamayan maskeli boss'lar için kayıtlı göz konumu (ön yüz görüntüsü 512 px; --goz ezer).
// IT: Venedik maskesinin göz delikleri (kullanıcı: "3B'ye çevir").
const ELLE_GOZ = { IT: [210, 202, 278, 202] };
if (!secenek.goz && ELLE_GOZ[secenek.kod]) secenek.goz = ELLE_GOZ[secenek.kod].slice();
if (secenek.goz && !(secenek.goz.length === 4 && secenek.goz.every((v) => Number.isFinite(v) && v >= 0 && v <= 512))) { console.error('--goz x1,y1,x2,y2 (0-512 arası dört sayı) olmalı'); process.exit(1); } // ITY1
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
import { yuz3bKur } from '/araclar/yuz3b.js';

const IFADELER = ['bekle', 'kovala', 'kirp', 'aci', 'ofke'];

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

  // ---- YÜZ BULMA (orijinal malzemeler geçici MeshBasicMaterial'a çevrilerek, kontur eklenmeden ÖNCE) ----
  const aglar = [];
  kok.traverse((o) => { if (o.isMesh) aglar.push(o); });

  const N = 512;
  renderer.setSize(N, N);
  const yuzScene = new THREE.Scene();
  const yuzKamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.01, boy * 8);
  const yuzYari = Math.max(kutu1.max.x - kutu1.min.x, boy) / 2 * 1.05;
  yuzKamera.left = -yuzYari; yuzKamera.right = yuzYari;
  yuzKamera.bottom = -yuzYari; yuzKamera.top = yuzYari; // kamera zaten yMerkez yüksekliğinde: sınırlar kamera uzayında
  yuzKamera.position.set(0, yMerkez, boy * 4);
  yuzKamera.up.set(0, 1, 0);
  yuzKamera.lookAt(0, yMerkez, 0);
  yuzKamera.updateProjectionMatrix();
  yuzKamera.updateMatrixWorld(true);

  // Geçici malzemeler
  const geciciMalzeme = new Map();
  for (const o of aglar) {
    const eski = o.material;
    const eskiListe = Array.isArray(eski) ? eski : [eski];
    const yeniListe = eskiListe.map((m) => {
      const t = new THREE.MeshBasicMaterial();
      if (m && m.map) {
        m.map.colorSpace = THREE.SRGBColorSpace;
        t.map = m.map;
        t.color.setHex(0xffffff);
      } else if (m && m.color) {
        t.color.copy(m.color);
      }
      return t;
    });
    geciciMalzeme.set(o, { eski, yeni: Array.isArray(eski) ? yeniListe : yeniListe[0] });
    o.material = Array.isArray(eski) ? yeniListe : yeniListe[0];
  }
  yuzScene.add(ic);
  renderer.render(yuzScene, yuzKamera);
  const yuzTuval = document.createElement('canvas');
  yuzTuval.width = N; yuzTuval.height = N;
  const yuzCtx = yuzTuval.getContext('2d', { willReadFrequently: true });
  yuzCtx.drawImage(renderer.domElement, 0, 0);
  const yuzPiksel = yuzCtx.getImageData(0, 0, N, N).data;
  yuzScene.remove(ic);
  for (const o of aglar) o.material = geciciMalzeme.get(o).eski;
  renderer.setSize(hucre, hucre);

  // Model kutusu (piksel): a>0 piksellerin sınırı
  let mTop = N, mBot = -1, mSol = N, mSag = -1;
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      if (yuzPiksel[(y * N + x) * 4 + 3] > 0) {
        if (y < mTop) mTop = y; if (y > mBot) mBot = y;
        if (x < mSol) mSol = x; if (x > mSag) mSag = x;
      }
    }
  }
  const mW = mSag - mSol + 1, mH = mBot - mTop + 1;
  const mCx = (mSol + mSag) / 2;

  // Göz adayları: sarı pikseller
  const gozMaske = new Uint8Array(N * N);
  for (let i = 0; i < N * N; i++) {
    const r = yuzPiksel[i * 4], g = yuzPiksel[i * 4 + 1], b = yuzPiksel[i * 4 + 2], a = yuzPiksel[i * 4 + 3];
    if (a > 200 && r > 200 && g > 165 && b < 120 && (r - b) > 110) {
      const x = i % N, y = (i / N) | 0;
      if (x >= mCx - 0.38 * mW && x <= mCx + 0.38 * mW && y >= mTop + 0.08 * mH && y <= mTop + 0.80 * mH) {
        gozMaske[i] = 1;
      }
    }
  }
  // 4-komşu bağlı bileşenler
  const etiket = new Int32Array(N * N).fill(-1);
  const bilesenler = [];
  const yigin = [];
  for (let i = 0; i < N * N; i++) {
    if (gozMaske[i] && etiket[i] < 0) {
      const id = bilesenler.length;
      let alan = 0, sx = 0, sy = 0, bx0 = N, by0 = N, bx1 = -1, by1 = -1;
      yigin.push(i); etiket[i] = id;
      while (yigin.length) {
        const j = yigin.pop();
        const x = j % N, y = (j / N) | 0;
        alan++; sx += x; sy += y;
        if (x < bx0) bx0 = x; if (x > bx1) bx1 = x;
        if (y < by0) by0 = y; if (y > by1) by1 = y;
        if (x > 0 && gozMaske[j - 1] && etiket[j - 1] < 0) { etiket[j - 1] = id; yigin.push(j - 1); }
        if (x < N - 1 && gozMaske[j + 1] && etiket[j + 1] < 0) { etiket[j + 1] = id; yigin.push(j + 1); }
        if (y > 0 && gozMaske[j - N] && etiket[j - N] < 0) { etiket[j - N] = id; yigin.push(j - N); }
        if (y < N - 1 && gozMaske[j + N] && etiket[j + N] < 0) { etiket[j + N] = id; yigin.push(j + N); }
      }
      bilesenler.push({ alan, cx: sx / alan, cy: sy / alan, bx0, by0, bx1, by1 });
    }
  }
  // Alan filtresi
  // B3Y1: göz dolu ve yuvarlaktır (işleme / desen seyrek ve uzundur), çevresi kırmızı tendir (kostümdeki sarı süs değil)
  const tenMi = (x, y) => {
    if (x < 0 || y < 0 || x >= N || y >= N) return false;
    const k = (y * N + x) * 4;
    const r = yuzPiksel[k], g = yuzPiksel[k + 1], b = yuzPiksel[k + 2], a = yuzPiksel[k + 3];
    return a > 200 && r > 120 && r > 1.8 * g && r > 1.8 * b;
  };
  for (const b of bilesenler) {
    const bw = b.bx1 - b.bx0 + 1, bh = b.by1 - b.by0 + 1;
    b.dolgu = b.alan / (bw * bh);
    b.enBoy = bw / bh;
    // çevre halkası: kutunun %35 dışına kadar, kutu içi hariç; seyrek örnekleme
    const px = Math.max(2, Math.round(bw * 0.35)), py = Math.max(2, Math.round(bh * 0.35));
    let top = 0, ten = 0;
    for (let y = b.by0 - py; y <= b.by1 + py; y += 2) {
      for (let x = b.bx0 - px; x <= b.bx1 + px; x += 2) {
        if (x >= b.bx0 && x <= b.bx1 && y >= b.by0 && y <= b.by1) continue;
        top++;
        if (tenMi(x, y)) ten++;
      }
    }
    b.tenOran = top ? ten / top : 0;
  }
  const adaylar = bilesenler.filter((b) => b.alan >= 0.0015 * mW * mH && b.alan <= 0.06 * mW * mH
    && b.dolgu >= 0.55 && b.enBoy >= 0.5 && b.enBoy <= 2.0 && b.tenOran >= 0.25);

  // Çift seçimi
  let enIyi = null, enIyiPuan = Infinity;
  for (let i = 0; i < adaylar.length; i++) {
    for (let j = i + 1; j < adaylar.length; j++) {
      const a = adaylar[i], b = adaylar[j];
      const dx = Math.abs(a.cx - b.cx), dy = Math.abs(a.cy - b.cy);
      const orta = (a.cx + b.cx) / 2;
      const oran = Math.max(a.alan, b.alan) / Math.min(a.alan, b.alan);
      if (dx < 0.12 * mW || dx > 0.60 * mW) continue;
      if (dy >= 0.25 * dx) continue;
      if (oran >= 2.5) continue;
      if (Math.abs(orta - mCx) >= 0.15 * mW) continue;
      const puan = dy / dx + Math.abs(orta - mCx) / mW + 0.3 * Math.abs(Math.log(a.alan / b.alan)) - 2 * (a.alan + b.alan) / (mW * mH)
        - 0.8 * (a.tenOran + b.tenOran) / 2 + 0.4 * (((a.cy + b.cy) / 2 - mTop) / mH); // B3Y1: tenle çevrili ve yukarıdaki çift öne geçer
      if (puan < enIyiPuan) { enIyiPuan = puan; enIyi = [a, b]; }
    }
  }

  let gozSol, gozSag, bulundu = false;
  let gozSolBil = null, gozSagBil = null;
  if (ayar.goz && ayar.goz.length === 4) { // ITY1: elle göz konumu (göz bileşeni örtülmez; maskenin göz deliği yerinde kalır)
    bulundu = true;
    gozSol = [ayar.goz[0], ayar.goz[1]];
    gozSag = [ayar.goz[2], ayar.goz[3]];
  } else if (enIyi) {
    bulundu = true;
    const [a, b] = enIyi;
    if (a.cx < b.cx) { gozSol = [a.cx, a.cy]; gozSag = [b.cx, b.cy]; gozSolBil = a; gozSagBil = b; }
    else { gozSol = [b.cx, b.cy]; gozSag = [a.cx, a.cy]; gozSolBil = b; gozSagBil = a; }
  } else {
    gozSol = [mCx - 0.16 * mW, mTop + 0.45 * mH];
    gozSag = [mCx + 0.16 * mW, mTop + 0.45 * mH];
    console.log('UYARI: göz bulunamadı, varsayılan yüz konumu');
  }

  const d = Math.hypot(gozSag[0] - gozSol[0], gozSag[1] - gozSol[1]);
  const orta = [(gozSol[0] + gozSag[0]) / 2, (gozSol[1] + gozSag[1]) / 2];
  const aci = Math.atan2(gozSag[1] - gozSol[1], gozSag[0] - gozSol[0]);

  // Ağız: koyu pikseller
  const agizMaske = new Uint8Array(N * N);
  const agizX0 = Math.max(0, Math.floor(orta[0] - 0.55 * d));
  const agizX1 = Math.min(N - 1, Math.ceil(orta[0] + 0.55 * d));
  const agizY0 = Math.max(0, Math.floor(orta[1] + 0.15 * d));
  const agizY1 = Math.min(N - 1, Math.ceil(orta[1] + 1.25 * d));
  for (let y = agizY0; y <= agizY1; y++) {
    for (let x = agizX0; x <= agizX1; x++) {
      const i = y * N + x;
      const r = yuzPiksel[i * 4], g = yuzPiksel[i * 4 + 1], b = yuzPiksel[i * 4 + 2], a = yuzPiksel[i * 4 + 3];
      if (a > 200 && (0.299 * r + 0.587 * g + 0.114 * b) < 75) agizMaske[i] = 1;
    }
  }
  // En büyük ağız bileşeni
  const agizEtiket = new Int32Array(N * N).fill(-1);
  let agizEnIyi = null;
  for (let i = 0; i < N * N; i++) {
    if (agizMaske[i] && agizEtiket[i] < 0) {
      const id = bilesenler.length + agizEtiket.length; // benzersiz
      let alan = 0, bx0 = N, by0 = N, bx1 = -1, by1 = -1;
      yigin.push(i); agizEtiket[i] = 1;
      while (yigin.length) {
        const j = yigin.pop();
        const x = j % N, y = (j / N) | 0;
        alan++;
        if (x < bx0) bx0 = x; if (x > bx1) bx1 = x;
        if (y < by0) by0 = y; if (y > by1) by1 = y;
        if (x > 0 && agizMaske[j - 1] && agizEtiket[j - 1] < 0) { agizEtiket[j - 1] = 1; yigin.push(j - 1); }
        if (x < N - 1 && agizMaske[j + 1] && agizEtiket[j + 1] < 0) { agizEtiket[j + 1] = 1; yigin.push(j + 1); }
        if (y > 0 && agizMaske[j - N] && agizEtiket[j - N] < 0) { agizEtiket[j - N] = 1; yigin.push(j - N); }
        if (y < N - 1 && agizMaske[j + N] && agizEtiket[j + N] < 0) { agizEtiket[j + N] = 1; yigin.push(j + N); }
      }
      if (!agizEnIyi || alan > agizEnIyi.alan) agizEnIyi = { alan, bx0, by0, bx1, by1 };
    }
  }
  const agizVar = !!(agizEnIyi && agizEnIyi.alan >= 0.01 * d * d);

  // ---- ÖRTÜ (modelin kendi göz ve ağzını silme) ----
  const ortukMaske = new Uint8Array(N * N);
  const isaretleBil = (b) => {
    for (let y = b.by0; y <= b.by1; y++) {
      for (let x = b.bx0; x <= b.bx1; x++) {
        if (etiket[y * N + x] >= 0 && bilesenler[etiket[y * N + x]] === b) ortukMaske[y * N + x] = 1;
      }
    }
  };
  if (gozSolBil) isaretleBil(gozSolBil);
  if (gozSagBil) isaretleBil(gozSagBil);
  if (agizVar) {
    for (let y = agizEnIyi.by0; y <= agizEnIyi.by1; y++) {
      for (let x = agizEnIyi.bx0; x <= agizEnIyi.bx1; x++) {
        if (agizEtiket[y * N + x] > 0) ortukMaske[y * N + x] = 1;
      }
    }
  }
  // Disk genişletme
  const rd = Math.max(3, Math.round(0.10 * d)) + 3;
  const ortukGenis = new Uint8Array(N * N);
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      if (!ortukMaske[y * N + x]) continue;
      const y0 = Math.max(0, y - rd), y1 = Math.min(N - 1, y + rd);
      const x0 = Math.max(0, x - rd), x1 = Math.min(N - 1, x + rd);
      for (let yy = y0; yy <= y1; yy++) {
        for (let xx = x0; xx <= x1; xx++) {
          const dx = xx - x, dy = yy - y;
          if (dx * dx + dy * dy <= rd * rd) ortukGenis[yy * N + xx] = 1;
        }
      }
    }
  }

  // Ten maskesi
  const tenMaske = new Uint8Array(N * N);
  const elCx = orta[0], elCy = orta[1] + 0.4 * d;
  const elRx = 1.6 * d, elRy = 1.4 * d;
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const i = y * N + x;
      if (ortukGenis[i]) continue;
      const r = yuzPiksel[i * 4], g = yuzPiksel[i * 4 + 1], b = yuzPiksel[i * 4 + 2], a = yuzPiksel[i * 4 + 3];
      if (a > 200 && r > 120 && r > 1.8 * g && r > 1.8 * b) {
        const dx = (x - elCx) / elRx, dy = (y - elCy) / elRy;
        if (dx * dx + dy * dy <= 1) tenMaske[i] = 1;
      }
    }
  }

  // Dolgu rengi: ten piksellerini taşıyan tuvali bulanıklaştır
  const tenTuval = document.createElement('canvas');
  tenTuval.width = N; tenTuval.height = N;
  const tenCtx = tenTuval.getContext('2d');
  const tenIm = tenCtx.createImageData(N, N);
  for (let i = 0; i < N * N; i++) {
    if (tenMaske[i]) {
      tenIm.data[i * 4] = yuzPiksel[i * 4];
      tenIm.data[i * 4 + 1] = yuzPiksel[i * 4 + 1];
      tenIm.data[i * 4 + 2] = yuzPiksel[i * 4 + 2];
      tenIm.data[i * 4 + 3] = 255;
    }
  }
  tenCtx.putImageData(tenIm, 0, 0);

  const bulanikOku = (blurPx) => {
    const t = document.createElement('canvas');
    t.width = N; t.height = N;
    const c = t.getContext('2d', { willReadFrequently: true });
    c.filter = 'blur(' + blurPx + 'px)';
    c.drawImage(tenTuval, 0, 0);
    c.filter = 'none';
    return c.getImageData(0, 0, N, N).data;
  };
  const bulanik1 = bulanikOku(Math.max(1, Math.round(0.18 * d)));
  const bulanik2 = bulanikOku(Math.max(1, Math.round(0.4 * d)));

  // Ten medyan rengi (yedek)
  let medyanR = 226, medyanG = 38, medyanB = 44;
  {
    const rs = [], gs = [], bs = [];
    for (let i = 0; i < N * N; i++) {
      if (tenMaske[i]) { rs.push(yuzPiksel[i * 4]); gs.push(yuzPiksel[i * 4 + 1]); bs.push(yuzPiksel[i * 4 + 2]); }
    }
    if (rs.length > 0) {
      rs.sort((a, b) => a - b); gs.sort((a, b) => a - b); bs.sort((a, b) => a - b);
      const m = rs.length >> 1;
      medyanR = rs[m]; medyanG = gs[m]; medyanB = bs[m];
    }
  }

  // ---- YUZ3B: 3B yüz takımı (yalnız --yuz3b ile; yüz bulunamazsa ya da göz noktası ıskalarsa 2B yüze döner) ----
  let yuz3bTakim = null;
  let yuz3bDurum = 'kapali';
  if (ayar.yuz3b) {
    yuz3bDurum = 'yedek';
    if (bulundu) { // göz bulunamadıysa (IT maskesi) 2B yüz kalır: maskenin kabartması takımı bozuyor (pilot, 10 Ara)
      const pikselDunya = (px, py) => ({
        x: -yuzYari + (px + 0.5) / N * 2 * yuzYari,
        y: yMerkez + yuzYari - (py + 0.5) / N * 2 * yuzYari,
      });
      yuz3bTakim = yuz3bKur(THREE, {
        hedefler: aglar, ebeveyn: ic, pikselDunya, zBas: boy * 4, dW: 2 * yuzYari / N,
        orta, d, aci, tenRenk: [medyanR, medyanG, medyanB], gradyan, itme: boy * 0.012,
      });
      if (yuz3bTakim) yuz3bDurum = 'evet';
    }
  }

  // Örtü katmanı tuvali
  const ortukTuval = document.createElement('canvas');
  ortukTuval.width = N; ortukTuval.height = N;
  const ortukCtx = ortukTuval.getContext('2d');
  const ortukIm = ortukCtx.createImageData(N, N);
  for (let i = 0; i < N * N; i++) {
    if (!ortukGenis[i]) continue;
    let r = medyanR, g = medyanG, b = medyanB;
    if (bulanik1[i * 4 + 3] > 8) { r = bulanik1[i * 4]; g = bulanik1[i * 4 + 1]; b = bulanik1[i * 4 + 2]; }
    else if (bulanik2[i * 4 + 3] > 8) { r = bulanik2[i * 4]; g = bulanik2[i * 4 + 1]; b = bulanik2[i * 4 + 2]; }
    ortukIm.data[i * 4] = r;
    ortukIm.data[i * 4 + 1] = g;
    ortukIm.data[i * 4 + 2] = b;
    ortukIm.data[i * 4 + 3] = 255;
  }
  ortukCtx.putImageData(ortukIm, 0, 0);

  // Kenar yumuşatma: blur(2px) ile son tuvale çiz
  const ortukYumusak = document.createElement('canvas');
  ortukYumusak.width = N; ortukYumusak.height = N;
  const oyCtx = ortukYumusak.getContext('2d');
  oyCtx.filter = 'blur(2px)';
  oyCtx.drawImage(ortukTuval, 0, 0);
  oyCtx.filter = 'none';

  // ---- İFADE TUVALLERİ ----
  const yuzJson = await (await fetch('/gorsel/boss3d-yuz/yuz.json')).json();
  const d2 = Math.hypot(yuzJson.gozSag[0] - yuzJson.gozSol[0], yuzJson.gozSag[1] - yuzJson.gozSol[1]);
  const pngOrtaX = (yuzJson.gozSol[0] + yuzJson.gozSag[0]) / 2;
  const pngOrtaY = (yuzJson.gozSol[1] + yuzJson.gozSag[1]) / 2;
  const s = d / d2;

  const ifadeDokulari = {};
  for (const ifade of IFADELER) {
    const png = await new Promise((res, rej) => {
      const im = new Image();
      im.onload = () => res(im);
      im.onerror = rej;
      im.src = '/gorsel/boss3d-yuz/' + ifade + '.png';
    });
    const t = document.createElement('canvas');
    t.width = N; t.height = N;
    const c = t.getContext('2d');
    c.imageSmoothingQuality = 'high';
    c.drawImage(ortukYumusak, 0, 0);
    if (!yuz3bTakim) { // YUZ3B: 3B takım varken doku yalnız örtüdür (modelin boyalı yüzü tenle kapanır, yüzü takım verir)
      c.save();
      c.translate(orta[0], orta[1]);
      c.rotate(aci);
      c.scale(s, s);
      c.drawImage(png, -pngOrtaX, -pngOrtaY);
      c.restore();
    }
    const doku = new THREE.CanvasTexture(t);
    doku.colorSpace = THREE.SRGBColorSpace;
    doku.generateMipmaps = false;
    doku.minFilter = THREE.LinearFilter;
    doku.magFilter = THREE.LinearFilter;
    ifadeDokulari[ifade] = doku;
  }

  // ---- TOON DÖNÜŞÜMÜ + SHADER + KONTUR ----
  const toonlar = [];
  const konturlar = [];
  const konturMalzeme = new THREE.MeshBasicMaterial({ color: 0x1a1020, side: THREE.BackSide });
  const itme = boy * 0.012;

  // Yüz bulma anındaki matrixWorld (döndürme yokken, ic sahnenin kökü gibi)
  ic.updateMatrixWorld(true);
  const MrestHarita = new Map();
  for (const o of aglar) MrestHarita.set(o, o.matrixWorld.clone());

  // Yüz kamerası: önden, ortografik
  const kamDet = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.01, boy * 8);
  kamDet.left = -yuzYari; kamDet.right = yuzYari;
  kamDet.bottom = -yuzYari; kamDet.top = yuzYari; // yüz bulma kamerasıyla birebir (kamera uzayı)
  kamDet.position.set(0, yMerkez, boy * 4);
  kamDet.up.set(0, 1, 0);
  kamDet.lookAt(0, yMerkez, 0);
  kamDet.updateProjectionMatrix();
  kamDet.updateMatrixWorld(true);

  const yuzUniformlar = []; // { uYuzVP, uYuzN, uYuzHarita, uYuzAktif }

  // B3Y1: örtü maskesi dokusu. Modelin kendi göz/ağız çukurlarının kenarında kontur kabuğu koyu halka çiziyordu;
  // örtülen bölgede kontur çizilmez (yeni yüz çizimi kendi çizgileriyle gelir).
  const ortuDoku = new THREE.CanvasTexture(ortukYumusak);
  ortuDoku.generateMipmaps = false;
  ortuDoku.minFilter = THREE.LinearFilter;
  ortuDoku.magFilter = THREE.LinearFilter;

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

      // Shader: yüz izdüşümü
      const Mrest = MrestHarita.get(o);
      const VP = new THREE.Matrix4().multiplyMatrices(kamDet.projectionMatrix, kamDet.matrixWorldInverse).multiply(Mrest);
      const Nmat = new THREE.Matrix3().getNormalMatrix(new THREE.Matrix4().multiplyMatrices(kamDet.matrixWorldInverse, Mrest));
      const uni = {
        uYuzVP: { value: VP },
        uYuzN: { value: Nmat },
        uYuzHarita: { value: ifadeDokulari.bekle },
        uYuzAktif: { value: 0 },
      };
      yuzUniformlar.push(uni);
      t.onBeforeCompile = (shader) => {
        shader.uniforms.uYuzVP = uni.uYuzVP;
        shader.uniforms.uYuzN = uni.uYuzN;
        shader.uniforms.uYuzHarita = uni.uYuzHarita;
        shader.uniforms.uYuzAktif = uni.uYuzAktif;
        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', '#include <common>\\nuniform mat3 uYuzN;\\nvarying vec3 vYuzP;\\nvarying float vYuzY;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\\nvYuzP = position;\\nvYuzY = normalize(uYuzN * objectNormal).z;');
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <common>', '#include <common>\\nuniform sampler2D uYuzHarita;\\nuniform mat4 uYuzVP;\\nuniform float uYuzAktif;\\nvarying vec3 vYuzP;\\nvarying float vYuzY;')
          .replace('#include <map_fragment>', '#include <map_fragment>\\nif (uYuzAktif > 0.5) {\\n  vec4 yk = uYuzVP * vec4(vYuzP, 1.0);\\n  vec2 yuv = yk.xy / yk.w * 0.5 + 0.5;\\n  if (yuv.x > 0.0 && yuv.x < 1.0 && yuv.y > 0.0 && yuv.y < 1.0) {\\n    vec4 yt = texture2D(uYuzHarita, yuv);\\n    float yon = smoothstep(0.10, 0.30, vYuzY);\\n    diffuseColor.rgb = mix(diffuseColor.rgb, yt.rgb, yt.a * yon);\\n  }\\n}');
      };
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
    const konturM = konturMalzeme.clone();
    const ilkUni = yuzUniformlar[yuzUniformlar.length - 1];
    konturM.onBeforeCompile = (shader) => {
      shader.uniforms.uYuzVP = ilkUni.uYuzVP;
      shader.uniforms.uOrtu = { value: ortuDoku };
      shader.uniforms.uYuzAktif = ilkUni.uYuzAktif;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\\nvarying vec3 vYuzP;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\\nvYuzP = position;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\\nuniform sampler2D uOrtu;\\nuniform mat4 uYuzVP;\\nuniform float uYuzAktif;\\nvarying vec3 vYuzP;')
        .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\\nif (uYuzAktif > 0.5) {\\n  vec4 yk = uYuzVP * vec4(vYuzP, 1.0);\\n  vec2 yuv = yk.xy / yk.w * 0.5 + 0.5;\\n  if (yuv.x > 0.0 && yuv.x < 1.0 && yuv.y > 0.0 && yuv.y < 1.0 && texture2D(uOrtu, yuv).a > 0.35) discard;\\n}');
    };
    const kontur = new THREE.Mesh(g, konturM);
    kontur.frustumCulled = false;
    o.add(kontur);
    konturlar.push(kontur);
  });

  // YUZ3B: göz kapakları acı/öfke satırında modelle aynı emissive tonunu alır
  if (yuz3bTakim) toonlar.push(...yuz3bTakim.tintMalzemeler);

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

  const satirlar = IFADELER;
  const kareler = {}; // satir -> [8 dataURL]

  for (const satir of satirlar) {
    sifirla();
    if (yuz3bTakim) for (const [ad, g] of Object.entries(yuz3bTakim.gruplar)) g.visible = (ad === satir);
    // Yüz dokusu ve aktiflik
    for (const u of yuzUniformlar) {
      u.uYuzHarita.value = ifadeDokulari[satir];
      u.uYuzAktif.value = 1;
    }
    if (satir === 'kovala') {
      ic.rotation.x = THREE.MathUtils.degToRad(3);
    } else if (satir === 'aci') {
      for (const t of toonlar) {
        t.emissive.setHex(0xffe4e4);
        t.emissiveIntensity = 0.1; // B3D1: hafif açılır, boss kırmızı kalır (oyun vuruşta ayrıca beyaz parlama ekler: an.beyaz; 0,3'te ikisi üst üste boss'u beyaza çeviriyordu)
      }
      ic.rotation.x = THREE.MathUtils.degToRad(-5); // acı: vuruşla hafif geri savrulma (yalnız renk değil duruşla da ayrılır)
    } else if (satir === 'ofke') {
      for (const t of toonlar) {
        t.emissive.setHex(0xff2a1a);
        t.emissiveIntensity = 0.35;
      }
      // Model kökü 6° öne eğik (yön döndürmesinden ÖNCE, modelin kendi önüne doğru)
      ic.rotation.x = THREE.MathUtils.degToRad(6);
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
  // YUZ3B: takım çapa/boyut kutusuna girmesin (çapa 2B fırınla aynı kalır)
  if (yuz3bTakim) for (const g of Object.values(yuz3bTakim.gruplar)) ic.remove(g);

  // Çapa ve boyut: yön 0, bekle satırında modelin ekran sınırları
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

  // Yüz önizleme: N×N gri zemin + 'bekle' ifade tuvali + göz halkaları + ağız kutusu
  let yuzOnizle = null;
  if (ayar.yuzonizle) {
    const t = document.createElement('canvas');
    t.width = N; t.height = N;
    const c = t.getContext('2d');
    c.fillStyle = '#808080';
    c.fillRect(0, 0, N, N);
    c.drawImage(yuzTuval, 0, 0); // yüz bulma görüntüsü (modelin önden düz renkli çizimi)
    c.globalAlpha = 0.85;
    c.drawImage(ifadeDokulari.bekle.image, 0, 0);
    c.globalAlpha = 1;
    c.strokeStyle = '#00ff00';
    c.lineWidth = 3;
    for (const g of [gozSol, gozSag]) {
      c.beginPath();
      c.arc(g[0], g[1], Math.max(6, d * 0.12), 0, Math.PI * 2);
      c.stroke();
    }
    if (agizVar) {
      c.strokeStyle = '#0000ff';
      c.lineWidth = 2;
      c.strokeRect(agizEnIyi.bx0, agizEnIyi.by0, agizEnIyi.bx1 - agizEnIyi.bx0, agizEnIyi.by1 - agizEnIyi.by0);
    }
    yuzOnizle = t.toDataURL('image/png');
  }

  return {
    kareler,
    satirlar,
    yuz: { bulundu, gozSol, gozSag, agiz: agizVar, yuz3b: yuz3bDurum, yuz3bParca: yuz3bTakim ? yuz3bTakim.tani.parca : 0, yuz3bIskalanan: yuz3bTakim ? yuz3bTakim.tani.iskalanan : 0 },
    capaX, capaY, boy: boyPx, en, hucre,
    onizle,
    yuzOnizle,
  };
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
  const ayar = { hucre: secenek.hucre, yukselim: secenek.yukselim, on: secenek.on, onizle: !!secenek.onizle, yuzonizle: !!secenek.yuzonizle, yuz3b: secenek.yuz3b, goz: secenek.goz };
  const veri = await p.evaluate((a) => window.bossCiz(a), ayar);

  const coz = (d) => Buffer.from(d.replace(/^data:image\/png;base64,/, ''), 'base64');
  const satirlar = veri.satirlar;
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
  if (veri.yuzOnizle && secenek.yuzonizle) {
    fs.writeFileSync(path.resolve(secenek.yuzonizle), coz(veri.yuzOnizle));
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
    yuz: veri.yuz,
    kok: KOK,
    cikis: secenek.cikis ? path.resolve(secenek.cikis) : null,
  };
  const girdiYol = path.join(gecici, 'girdi.json');
  fs.writeFileSync(girdiYol, JSON.stringify(girdi), 'utf-8');

  const python = process.platform === 'win32' ? 'python' : 'python3';
  const yaz = spawnSync(python, ['-I', path.join(KOK, 'araclar', 'boss_kare_yaz.py'), girdiYol], { stdio: 'inherit' });
  if (yaz.status !== 0) cikisKodu = 1;

  // Konsol özeti
  const webpYol = path.join(secenek.cikis ? path.resolve(secenek.cikis) : path.join(KOK, 'www', 'gorsel'), `boss3d-${secenek.kod}.webp`);
  const kb = fs.existsSync(webpYol) ? (fs.statSync(webpYol).size / 1024).toFixed(1) : '?';
  console.log(`kod=${secenek.kod} hucre=${veri.hucre} sayfa=${veri.hucre * 8}x${veri.hucre * satirlar.length}`);
  console.log(`capaX=${veri.capaX.toFixed(2)} capaY=${veri.capaY.toFixed(2)} boy=${veri.boy.toFixed(2)} en=${veri.en.toFixed(2)}`);
  const y = veri.yuz;
  const gs = y.gozSol.map((v) => v.toFixed(1)).join(',');
  const gd = y.gozSag.map((v) => v.toFixed(1)).join(',');
  console.log(`yuz=${y.bulundu ? 'bulundu' : 'VARSAYILAN'} gozSol=${gs} gozSag=${gd} agiz=${y.agiz ? 'evet' : 'hayir'}`);
  if (!y.bulundu) console.log('UYARI: göz bulunamadı, varsayılan yüz konumu');
  if (secenek.yuz3b) console.log(`yuz3b=${y.yuz3b} parca=${y.yuz3bParca} iskalanan=${y.yuz3bIskalanan}`);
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
