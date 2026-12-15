#!/usr/bin/env node
// HB5: Dünya Turu haritasının patikalarını ve nesne dizilimini ChatGPT tasarlar; bu araç yalnız uygular ve denetler.
// Durumu dışa verir, istemi kurar, ChatGPT'yi çağırır (Codex CLI, kullanıcının ChatGPT hesabı; API anahtarı yok),
// yanıtı HaritaYama ile uygular, denetler, rapor ve resim yazar. Kendi başına yer aramaz, bulguyu kendisi düzeltmez.
// Kullanım: node araclar/harita_gpt.mjs --ulke FR[,JP,...] [--yaz] [--yalniz-istem] [--yanit <dosya>] [--duzelt]
// Ortam: PLAYWRIGHT_MODULE (playwright index.mjs yolu), CHROMIUM (tarayıcı yolu), HARITA_CODEX_HOME (Codex ev klasörü).
// Çıkış: gorsel/harita-gpt/. Rastgelelik yok. TR haritasına dokunmaz.
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WWW = path.join(KOK, 'www');
const YAMA = path.join(WWW, 'harita-yama');
const CIKIS = path.join(KOK, 'gorsel', 'harita-gpt');
const SABLON = path.join(KOK, 'araclar', 'harita-gpt-istem.txt');
const ANAHTAR = /^(tur-[A-Z]{2}(-[0-9]+)?|bolum-[0-9]+)$/;
const HAT_EN_COK = 320; // HB5: bir bordür hattı bundan uzunsa geçiş kapalı sayılır
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.webp': 'image/webp', '.glb': 'model/gltf-binary',
  '.m4a': 'audio/mp4', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav',
};

const arg = process.argv.slice(2);
const deger = (ad) => { const i = arg.indexOf(ad); return i >= 0 && arg[i + 1] ? arg[i + 1] : null; };
const yaz = arg.includes('--yaz');
const yalnizIstem = arg.includes('--yalniz-istem');
const duzelt = arg.includes('--duzelt');
const yanitDosyasi = deger('--yanit');
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
const sayi = (v) => typeof v === 'number' && Number.isFinite(v);

// 2 boşluk girinti + sondaki satır sonu (LF)
function jsonYaz(dosya, veri) { fs.writeFileSync(dosya, JSON.stringify(veri, null, 2) + '\n'); }

function listeOku() {
  try {
    const j = JSON.parse(fs.readFileSync(path.join(YAMA, 'liste.json'), 'utf8'));
    return Array.isArray(j.anahtarlar) ? j.anahtarlar.filter((a) => typeof a === 'string' && ANAHTAR.test(a)) : [];
  } catch { return []; }
}
function listeYaz(l) { jsonYaz(path.join(YAMA, 'liste.json'), { anahtarlar: [...new Set(l)].sort() }); }

// --ulke: virgüllü iki harfli kodlar
function ulkeListesi() {
  const out = [];
  for (const k of String(deger('--ulke') || '').toUpperCase().split(',').map((s) => s.trim()).filter(Boolean)) {
    if (!/^[A-Z]{2}$/.test(k)) return null;
    if (!out.includes(k)) out.push(k);
  }
  return out;
}

function sunucuAc() {
  const sunucu = http.createServer((req, res) => {
    let yol;
    try { yol = decodeURIComponent(new URL(req.url, 'http://yerel').pathname); } catch { res.writeHead(400); return res.end(); }
    const dosya = path.resolve(WWW, '.' + (yol.endsWith('/') ? yol + 'index.html' : yol));
    if (dosya !== WWW && !dosya.startsWith(WWW + path.sep)) { res.writeHead(403); return res.end(); }
    fs.stat(dosya, (h, st) => {
      if (h || !st.isFile()) { res.writeHead(404); return res.end(); }
      res.writeHead(200, { 'content-type': MIME[path.extname(dosya).toLowerCase()] || 'application/octet-stream', 'content-length': st.size, 'cache-control': 'no-store' });
      if (req.method === 'HEAD') return res.end();
      fs.createReadStream(dosya).pipe(res);
    });
  });
  return new Promise((coz, red) => {
    sunucu.once('error', red);
    sunucu.listen(0, '127.0.0.1', () => coz(sunucu));
  });
}

// Yeni sayfa: düzenleyici açılır, paneller gizlenir (harita_chatgpt.mjs ile aynı kalıp)
async function sayfaAc(tarayici, port) {
  const p = await tarayici.newPage({ viewport: { width: 1280, height: 720 } });
  await p.addInitScript(() => {
    try {
      localStorage.setItem('hayaletAvcilariDil', 'tr');
      localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
      localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
    } catch (e) { /* depolama kapalı */ }
  });
  await p.route(/gstatic[.]com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.route('**/harita-yama/liste.json', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ anahtarlar: [] }) }));
  p.on('pageerror', (e) => { console.error('pageerror: ' + (e && e.message)); });
  await p.goto(`http://127.0.0.1:${port}/index.html?duzenle=1`, { timeout: 180000, waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => window.HaritaDuzenle && HaritaDuzenle.hazir, null, { timeout: 120000 });
  await bekle(4000);
  await p.addStyleTag({ content: '#hd-ust,#hd-sol,#hd-sag,#hd-mini,#hd-zoom,#hd-say-liste{display:none!important}' });
  return p;
}

// Haritayı yamasız açar (liste.json boş döner, yerel yama silinir)
async function haritaAc(p, anahtar) {
  await p.evaluate((a) => { try { localStorage.removeItem('hyama:' + a); } catch (e) { /* depolama */ } }, anahtar);
  await p.evaluate((a) => {
    const r = HaritaDuzenle.haritaAc(a);
    if (r && typeof r.catch === 'function') r.catch((e) => console.error('haritaAc', e));
  }, anahtar);
  await p.waitForFunction((a) => window.HaritaDuzenle && HaritaDuzenle.hazir && window.HaritaYama
    && typeof haritaYamaAnahtari === 'function' && haritaYamaAnahtari() === a, anahtar, { timeout: 30000 });
  await bekle(1500);
}

// Mevcut hal = üretim + diskteki dosya yaması
async function mevcutAc(p, kod) {
  const anahtar = 'tur-' + kod;
  await haritaAc(p, anahtar);
  const dosya = path.join(YAMA, anahtar + '.json');
  if (fs.existsSync(dosya)) {
    const json = JSON.parse(fs.readFileSync(dosya, 'utf8'));
    const ok = await p.evaluate((j) => HaritaYama.yamaUygula(j), json);
    if (!ok) throw new Error('dosya yaması uygulanamadı');
  }
  await bekle(800);
}

// Haritanın tamamının resmi (3600 px genişlik): kareler ekran görüntüsüyle alınır, sayfadaki bir tuvalde birleştirilir.
// izgara: 500 px ızgara ve x/y etiketleri
async function haritaResmi(p, dosya, izgara) {
  const { W, H } = await p.evaluate(() => ({ W: game.worldW, H: game.worldH }));
  const TW = 1100, TH = 650, s = Math.min(1, 3600 / W);
  await p.evaluate(({ W, H, s }) => {
    const c = document.createElement('canvas');
    c.width = Math.round(W * s); c.height = Math.round(H * s);
    const x = c.getContext('2d');
    x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height);
    window.__hgTuval = c;
  }, { W, H, s });
  for (let ty = 0; ty < H; ty += TH) {
    for (let tx = 0; tx < W; tx += TW) {
      const tw = Math.min(TW, W - tx), th = Math.min(TH, H - ty);
      await p.evaluate(({ tx, ty }) => {
        HaritaDuzenle.kamera.ortala(tx + innerWidth / 2, ty + innerHeight / 2, 1);
        HaritaDuzenle.yenidenCiz();
      }, { tx, ty });
      await bekle(250);
      const k = await p.evaluate(() => ({ x: HaritaDuzenle.kamera.x, y: HaritaDuzenle.kamera.y, z: HaritaDuzenle.kamera.z }));
      const clip = { x: Math.max(0, (tx - k.x) * k.z), y: Math.max(0, (ty - k.y) * k.z), width: Math.max(1, tw * k.z), height: Math.max(1, th * k.z) };
      const buf = await p.screenshot({ clip });
      await p.evaluate(async ({ url, tx, ty, tw, th, s }) => {
        const im = new Image();
        await new Promise((r, j) => { im.onload = r; im.onerror = j; im.src = url; });
        window.__hgTuval.getContext('2d').drawImage(im, tx * s, ty * s, tw * s, th * s);
      }, { url: 'data:image/png;base64,' + buf.toString('base64'), tx, ty, tw, th, s });
    }
  }
  const url = await p.evaluate(({ W, H, s, izgara }) => {
    const c = window.__hgTuval, x = c.getContext('2d');
    if (izgara) {
      x.lineWidth = 1; x.strokeStyle = 'rgba(255,255,255,.45)';
      x.font = '12px sans-serif'; x.fillStyle = '#fff';
      const yazi = (t, px, py) => { x.strokeStyle = 'rgba(0,0,0,.8)'; x.lineWidth = 3; x.strokeText(t, px, py); x.fillText(t, px, py); x.lineWidth = 1; x.strokeStyle = 'rgba(255,255,255,.45)'; };
      for (let v = 0; v <= W; v += 500) {
        x.beginPath(); x.moveTo(v * s + 0.5, 0); x.lineTo(v * s + 0.5, c.height); x.stroke();
        yazi('x=' + v, v * s + 3, 14); yazi('x=' + v, v * s + 3, c.height - 4);
      }
      for (let v = 0; v <= H; v += 500) {
        x.beginPath(); x.moveTo(0, v * s + 0.5); x.lineTo(c.width, v * s + 0.5); x.stroke();
        yazi('y=' + v, 3, v * s + 14); yazi('y=' + v, c.width - 60, v * s + 14);
      }
    }
    const u = c.toDataURL('image/png');
    window.__hgTuval = null;
    return u;
  }, { W, H, s, izgara: !!izgara });
  fs.writeFileSync(dosya, Buffer.from(url.slice(url.indexOf(',') + 1), 'base64'));
}

// Sayfada çalışır: bordür kiti resimlerinin doğal boyları
async function kitBoylari(kod) {
  const out = {};
  for (const nn of ['01', '04', '07']) {
    out[nn] = await new Promise((coz) => {
      const im = new Image();
      im.onload = () => coz({ w: im.naturalWidth, h: im.naturalHeight });
      im.onerror = () => coz(null);
      im.src = '/gorsel/bord-' + kod + '-' + nn + '.webp';
    });
  }
  return out;
}

// Sayfada çalışır: ChatGPT'ye verilecek durum (x,y kutu merkezi)
function durumTopla(kod) {
  const G = game, z = G._zeminKatmani || {};
  const say = (v) => typeof v === 'number' && Number.isFinite(v);
  const SABIT = ['su', 'gecit', 'kopru', 'dogus', 'tak', 'arena', 'lav', 'diken'];
  const ATLA = ['sinir', 'portal', 'timsah', 'balik', 'hayvan', 'bordur'];
  const adAl = (o) => {
    if (!o || typeof o !== 'object') return '';
    for (const k of ['katalog', 'anahtar', 'gorsel', 'ad', 'kod', 'tur']) if (typeof o[k] === 'string' && o[k]) return o[k];
    return '';
  };
  // orta çizgi: 50 px aralıkla yeniden örnekle
  const ornekle = (P, adim) => {
    const out = [[Math.round(P[0].x), Math.round(P[0].y)]];
    let birikim = 0;
    for (let i = 0; i < P.length - 1; i++) {
      const ax = P[i].x, ay = P[i].y, dx = P[i + 1].x - ax, dy = P[i + 1].y - ay, L = Math.hypot(dx, dy);
      if (L <= 0) continue;
      let s = adim - birikim;
      while (s <= L) { out.push([Math.round(ax + dx * s / L), Math.round(ay + dy * s / L)]); s += adim; }
      birikim = L - (s - adim);
    }
    if (birikim > 1) out.push([Math.round(P[P.length - 1].x), Math.round(P[P.length - 1].y)]);
    return out;
  };
  const anaYol = [];
  for (const yol of Array.isArray(z.yollar) ? z.yollar : []) {
    if (!yol) continue;
    const ham = (Array.isArray(yol.ornekler) && yol.ornekler.length > 1) ? yol.ornekler : yol.noktalar;
    const P = (Array.isArray(ham) ? ham : []).filter((q) => q && say(q.x) && say(q.y));
    if (P.length < 2) continue;
    let t = 0;
    for (const q of P) t += say(q.w) ? (q.w || 1) : 1;
    anaYol.push({ yariGenislik: Math.round((yol.gen || 64) / 2 * (t / P.length)), ortaCizgi: ornekle(P, 50) });
  }
  const patikalar = [];
  for (const yol of Array.isArray(z.patikalar) ? z.patikalar : []) {
    const P = (yol && Array.isArray(yol.noktalar) ? yol.noktalar : []).filter((q) => q && say(q.x) && say(q.y));
    if (P.length >= 2) patikalar.push({ noktalar: P.map((q) => [Math.round(q.x), Math.round(q.y)]) });
  }
  const sabit = [], nesneler = [];
  for (const n of HaritaYama.nesneler()) {
    if (ATLA.includes(n.tur)) continue;
    const q = { tur: n.tur, kimlik: n.kimlik, ad: adAl(n.ref), x: Math.round(n.x), y: Math.round(n.y), w: Math.round(n.w), h: Math.round(n.h) };
    if (SABIT.includes(n.tur) || n.kilitli) sabit.push(q); else nesneler.push(q);
  }
  const d = G._yolculukDuzen;
  const bordurKiti = [];
  for (let i = 1; i <= 10; i++) bordurKiti.push('bord-' + kod + '-' + (i < 10 ? '0' + i : String(i)));
  return {
    ulke: kod, worldW: Math.round(G.worldW), worldH: Math.round(G.worldH), anaYol, patikalar, sabit,
    arena: d && d.arena && say(d.arena.x0) ? { x0: Math.round(d.arena.x0) } : null,
    nesneler, bordurKiti,
  };
}

// Sayfada çalışır: ChatGPT düzenini HaritaYama ile uygular. Verileni DEĞİŞTİRMEZ, yer aramaz; her red sayılır.
// a: { kod, duzen, boy (kit resim boyları), bordurSil }
function duzenUygula(a) {
  const say = (v) => typeof v === 'number' && Number.isFinite(v);
  const D = a.duzen && typeof a.duzen === 'object' ? a.duzen : {};
  const dizi = (v) => (Array.isArray(v) ? v : []);
  const kimlikOk = (v) => (typeof v === 'number' && Number.isInteger(v) && v >= 0) || (typeof v === 'string' && v.length > 0);
  const SIL_TUR = ['donati', 'cali', 'canli', 'duvar', 'bordur']; // yalnız süs türleri; yuva/ev/sandık/sembol silinmez
  const TASINMAZ = ['su', 'gecit', 'kopru', 'lav', 'diken', 'sinir', 'dogus', 'tak', 'arena', 'portal'];
  const uyg = { bordurSilinen: 0, sil: 0, tasi: 0, patika: 0, bordurHat: 0, bordurParca: 0 };
  const red = [];
  const reddet = (islem, satir, sebep) => red.push({ islem, satir, sebep: sebep || 'reddedildi' });

  // 1) mevcut bordürler
  if (a.bordurSil) {
    for (const n of HaritaYama.nesneler().filter((q) => q.tur === 'bordur')) {
      try { if (HaritaYama.sil('bordur', n.kimlik)) uyg.bordurSilinen++; } catch (e) { /* silinemedi */ }
    }
  }
  // 2) sil
  for (const s of dizi(D.sil)) {
    if (!s || typeof s !== 'object' || !kimlikOk(s.kimlik)) { reddet('sil', s, 'gecersiz'); continue; }
    if (!SIL_TUR.includes(s.tur)) { reddet('sil', s, 'silinemez tür'); continue; }
    let ok = false;
    try { ok = !!HaritaYama.sil(s.tur, s.kimlik); } catch (e) { ok = false; }
    if (ok) uyg.sil++; else reddet('sil', s, 'bulunamadı');
  }
  // 3) tasi
  for (const s of dizi(D.tasi)) {
    if (!s || typeof s !== 'object' || !kimlikOk(s.kimlik) || !say(s.x) || !say(s.y)) { reddet('tasi', s, 'gecersiz'); continue; }
    if (TASINMAZ.includes(s.tur)) { reddet('tasi', s, 'sabit tür'); continue; }
    HaritaYama.sonRed = '';
    let ok = false;
    try { ok = !!HaritaYama.tasi(s.tur, s.kimlik, s.x, s.y); } catch (e) { ok = false; }
    if (ok) uyg.tasi++; else reddet('tasi', s, HaritaYama.sonRed || 'bulunamadı');
  }
  // 4) patikalar
  for (const s of dizi(D.patikalar)) {
    if (!s || typeof s !== 'object' || !Array.isArray(s.noktalar)) { reddet('patika', s, 'gecersiz'); continue; }
    HaritaYama.sonRed = '';
    let ok = false;
    try { ok = HaritaYama.patikaEkle(s.noktalar) === true; } catch (e) { ok = false; }
    if (ok) uyg.patika++; else reddet('patika', s, HaritaYama.sonRed || 'reddedildi');
  }
  // 5) bordür hatları → parçalar (harita_butun.mjs ile aynı ölçü ve açı kuralları; ölçek 1.0, 5° adım)
  const boy = (nn) => {
    const b = a.boy && a.boy[nn];
    if (!b || !(b.w > 0) || !(b.h > 0)) return 0;
    return b.w * Math.min(96 / b.w, 40 / b.h);
  };
  const L01 = boy('01'), L07 = boy('07'), L04 = boy('04');
  // segment açısı: −90..90 aralığına indirilir, 5°'ye yuvarlanır
  const aciAl = (dx, dy) => {
    let g = Math.atan2(dy, dx) * 180 / Math.PI;
    if (g > 90) g -= 180;
    if (g <= -90) g += 180;
    return Math.round(g / 5) * 5 || 0;
  };
  const koy = (hi, nn, x, y, aci, ayna) => {
    HaritaYama.sonRed = '';
    let r = null;
    try { r = HaritaYama.ekle('bordur', 'bord-' + a.kod + '-' + nn, Math.round(x), Math.round(y), 1, { aci, ayna: !!ayna }); } catch (e) { r = null; }
    if (r) uyg.bordurParca++; else reddet('bordur', { hat: hi, parca: nn, x: Math.round(x), y: Math.round(y) }, HaritaYama.sonRed || 'reddedildi');
  };
  dizi(D.bordur_hatlari).forEach((hat, hi) => {
    const P = dizi(hat && hat.noktalar).filter((q) => Array.isArray(q) && say(q[0]) && say(q[1]));
    if (P.length < 2) { reddet('bordur_hatti', hat, 'gecersiz'); return; }
    if (!L01) { reddet('bordur_hatti', hat, 'kit resmi yok'); return; }
    const parcalar = [];
    for (let i = 0; i < P.length - 1; i++) {
      const A = P[i], B = P[i + 1], L = Math.hypot(B[0] - A[0], B[1] - A[1]);
      if (L < 1) continue;
      const ux = (B[0] - A[0]) / L, uy = (B[1] - A[1]) / L, aci = aciAl(ux, uy);
      let s = 0;
      for (;;) {
        const yedi = parcalar.length % 4 === 3 && L07 > 0; // her 4. parça
        const nn = yedi ? '07' : '01', l = yedi ? L07 : L01;
        if (L - s < l / 2) break;
        parcalar.push({ nn, x: A[0] + ux * (s + l / 2), y: A[1] + uy * (s + l / 2), aci, ux, uy, l });
        s += l;
      }
    }
    if (!parcalar.length) { reddet('bordur_hatti', hat, 'çok kısa'); return; }
    uyg.bordurHat++;
    for (const q of parcalar) koy(hi, q.nn, q.x, q.y, q.aci, false);
    const uc = (q, yon) => {
      if (!L04) { reddet('bordur', { hat: hi, parca: '04' }, 'kit resmi yok'); return; }
      const r = q.aci * Math.PI / 180;
      // ayna: resimde sol uca bakan başlık
      koy(hi, '04', q.x + yon * q.ux * (q.l / 2 + L04 / 2), q.y + yon * q.uy * (q.l / 2 + L04 / 2), q.aci, yon * (q.ux * Math.cos(r) + q.uy * Math.sin(r)) < 0);
    };
    if (hat.bas === true) uc(parcalar[0], -1);
    if (hat.son === true) uc(parcalar[parcalar.length - 1], 1);
  });
  return { uygulanan: uyg, red };
}

// Sayfada çalışır: harita_butun.mjs'deki denetim kurallarının aynısı (yolda, suda, ust-uste, kesisen, sinir-disi,
// bordur-yolda) + HB5: yolsuz-ana-bina. Kod oradan kopyalandı (o dosya içe alınınca ana() çalışır; dokunulmadı).
function denetle(a) {
  const SABIT = ['su', 'gecit', 'kopru', 'sinir', 'dogus', 'tak', 'arena', 'portal', 'timsah', 'balik'];
  const KATI = ['duvar', 'yapi', 'yuva', 'donati', 'canli', 'sandik', 'ev', 'sembol', 'obje3b', 'tasiyici', 'cali']; // SYR1: taşıyıcı
  const DEGERLI = ['yuva', 'ev', 'sandik'];
  const ANA_BINA = ['sembol', 'obje3b', 'yapi'];
  const KURALLAR = ['yolda', 'suda', 'ust-uste', 'kesisen', 'sinir-disi', 'bordur-yolda', 'yolsuz-ana-bina'];
  const G = game, W = G.worldW, H = G.worldH;
  const say = (v) => typeof v === 'number' && Number.isFinite(v);
  const yolAl = (dizi) => {
    const out = [];
    for (const yol of Array.isArray(dizi) ? dizi : []) {
      if (!yol) continue;
      const ham = (Array.isArray(yol.ornekler) && yol.ornekler.length > 1) ? yol.ornekler : yol.noktalar;
      const P = (Array.isArray(ham) ? ham : []).filter((q) => q && say(q.x) && say(q.y));
      if (P.length < 2) continue;
      let t = 0, x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (const q of P) {
        t += say(q.w) ? (q.w || 1) : 1;
        x0 = Math.min(x0, q.x); y0 = Math.min(y0, q.y); x1 = Math.max(x1, q.x); y1 = Math.max(y1, q.y);
      }
      out.push({ P: P.map((q) => ({ x: q.x, y: q.y })), yari: (yol.gen || 64) / 2 * (t / P.length), x0, y0, x1, y1 });
    }
    return out;
  };
  const z = G._zeminKatmani;
  const ANA = yolAl(z && z.yollar), PATIKA = yolAl(z && z.patikalar);
  const parcaUzak = (px, py, ax, ay, bx, by) => {
    const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy;
    let t = L2 > 0 ? ((px - ax) * dx + (py - ay) * dy) / L2 : 0;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(px - ax - dx * t, py - ay - dy * t);
  };
  const yolUzak = (yol, px, py, sinir) => {
    if (px < yol.x0 - sinir || px > yol.x1 + sinir || py < yol.y0 - sinir || py > yol.y1 + sinir) return Infinity;
    let en = Infinity;
    const P = yol.P;
    for (let i = 0; i < P.length - 1; i++) {
      const u = parcaUzak(px, py, P[i].x, P[i].y, P[i + 1].x, P[i + 1].y);
      if (u < en) en = u;
    }
    return en;
  };
  // orta çizgiye yarı genişlik + pay'dan yakın mı
  const yolYakin = (yollar, px, py, pay) => yollar.some((y) => yolUzak(y, px, py, Math.max(0, y.yari + pay)) < y.yari + pay);
  const icinde = (k, px, py) => px >= k.x0 && px <= k.x1 && py >= k.y0 && py <= k.y1;
  // taban kutusu: alt %40, ortadaki %70
  const taban = (x, y, w, h) => ({ x0: x - w * 0.35, x1: x + w * 0.35, y0: y + h * 0.1, y1: y + h * 0.5, cx: x, cy: y + h * 0.3 });
  const tabanNoktalari = (t) => [[t.cx, t.cy], [t.x0, t.y0], [t.x1, t.y0], [t.x0, t.y1], [t.x1, t.y1]];
  const adAl = (o) => {
    if (!o || typeof o !== 'object') return '';
    for (const k of ['katalog', 'anahtar', 'gorsel', 'ad', 'kod', 'tur']) if (typeof o[k] === 'string' && o[k]) return o[k];
    return '';
  };
  const N = HaritaYama.nesneler().map((n) => ({
    tur: n.tur, kimlik: n.kimlik, ad: adAl(n.ref), x: n.x, y: n.y, w: n.w, h: n.h,
    x0: n.x - n.w / 2, y0: n.y - n.h / 2, x1: n.x + n.w / 2, y1: n.y + n.h / 2,
  }));
  const bulgular = [];
  const bulgu = (kural, n, ayrinti) => bulgular.push({ kural, tur: n.tur, kimlik: n.kimlik, ad: n.ad, x: Math.round(n.x), y: Math.round(n.y), ayrinti });
  const katilar = N.filter((n) => KATI.includes(n.tur));
  for (const n of katilar) n.t = taban(n.x, n.y, n.w, n.h);
  const sular = N.filter((n) => n.tur === 'su' || n.tur === 'gecit');
  for (const n of katilar) {
    if (tabanNoktalari(n.t).some((q) => yolYakin(ANA, q[0], q[1], -6))) bulgu('yolda', n, 'taban ana yol şeridinde');
    const s = sular.find((k) => icinde(k, n.t.cx, n.t.cy));
    if (s) bulgu('suda', n, s.tur + ' ' + s.kimlik + ' içinde');
  }
  const SUS = ['donati', 'sembol', 'obje3b', 'tasiyici']; // SYR1
  const cift = katilar.filter((n) => n.tur !== 'cali');
  // bulgu küçük olana yazılır; küçük olan yuva/ev/sandik ise ve diğeri değilse diğerine
  const sirala = (p, q, ap, aq) => {
    let k = ap <= aq ? p : q, d = ap <= aq ? q : p;
    if (DEGERLI.includes(k.tur) && !DEGERLI.includes(d.tur)) { const g = k; k = d; d = g; }
    return [k, d];
  };
  for (let i = 0; i < cift.length; i++) {
    for (let j = i + 1; j < cift.length; j++) {
      const p = cift[i], q = cift[j];
      if (SUS.includes(p.tur) && SUS.includes(q.tur)) continue; // sahne süsleri bilerek yan yana/üst üste durur
      const kw = Math.min(p.t.x1, q.t.x1) - Math.max(p.t.x0, q.t.x0), kh = Math.min(p.t.y1, q.t.y1) - Math.max(p.t.y0, q.t.y0);
      const fw = Math.min(p.x1, q.x1) - Math.max(p.x0, q.x0), fh = Math.min(p.y1, q.y1) - Math.max(p.y0, q.y0);
      const tamOran = fw > 0 && fh > 0 ? fw * fh / Math.min((p.x1 - p.x0) * (p.y1 - p.y0), (q.x1 - q.x0) * (q.y1 - q.y0)) : 0;
      const ap = (p.t.x1 - p.t.x0) * (p.t.y1 - p.t.y0), aq = (q.t.x1 - q.t.x0) * (q.t.y1 - q.t.y0), kucuk = Math.min(ap, aq);
      const [k, d] = sirala(p, q, ap, aq);
      const kim = d.tur + ' ' + d.kimlik + (d.ad ? ' (' + d.ad + ')' : '');
      if (kw <= 0 || kh <= 0 || !(kucuk > 0) || kw * kh <= 0.5 * kucuk) {
        // tabanlar ayrı olsa da görüntüleri (tam kutular) %30'dan fazla iç içe
        if (tamOran > 0.3) bulgu('kesisen', k, kim + ' ile görüntü %' + Math.round(tamOran * 100));
        continue;
      }
      bulgu('ust-uste', k, kim + ' ile %' + Math.round(kw * kh / kucuk * 100));
    }
  }
  const HEPSI = ANA.concat(PATIKA);
  for (const n of N) {
    if (!SABIT.includes(n.tur)) {
      const tasma = Math.max(-n.x0, -n.y0, n.x1 - W, n.y1 - H);
      if (tasma > 4) bulgu('sinir-disi', n, Math.round(tasma) + ' px taşıyor');
    }
    if (n.tur === 'bordur' && yolYakin(ANA, n.x, n.y, -4)) bulgu('bordur-yolda', n, 'merkez ana yol şeridinde');
    // HB5: ana binanın tabanına 70 px'ten yakın yol ya da patika yok
    if (ANA_BINA.includes(n.tur) && n.w >= 60) {
      const Q = tabanNoktalari(taban(n.x, n.y, n.w, n.h)).concat([[n.x, n.y1]]);
      let en = Infinity;
      for (const y of HEPSI) for (const q of Q) en = Math.min(en, yolUzak(y, q[0], q[1], Infinity) - y.yari);
      if (!(en < 70)) bulgu('yolsuz-ana-bina', n, en === Infinity ? 'yol yok' : 'en yakın yol/patika ' + Math.round(en) + ' px');
    }
  }
  const kurallar = {}, nesne = {};
  for (const k of KURALLAR) kurallar[k] = 0;
  for (const b of bulgular) kurallar[b.kural]++;
  for (const n of N) nesne[n.tur] = (nesne[n.tur] || 0) + 1;
  return {
    ozet: { ulke: a.kod, worldW: Math.round(W), worldH: Math.round(H), yolVar: ANA.length > 0, kurallar, nesne, patika: PATIKA.length, bordur: nesne.bordur || 0 },
    bulgular,
  };
}

// HB5: gecis-kapali — bir bordür hattı 320 px'ten uzun (yolun iki yanı arasında geçiş açık kalmalı)
function hatBulgulari(hatlar) {
  const out = [];
  (Array.isArray(hatlar) ? hatlar : []).forEach((hat, i) => {
    const P = (hat && Array.isArray(hat.noktalar) ? hat.noktalar : []).filter((q) => Array.isArray(q) && sayi(q[0]) && sayi(q[1]));
    let L = 0;
    for (let k = 1; k < P.length; k++) L += Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1]);
    if (L > HAT_EN_COK) out.push({ kural: 'gecis-kapali', tur: 'bordur_hatti', kimlik: i, ad: '', x: Math.round(P[0][0]), y: Math.round(P[0][1]), ayrinti: 'hat boyu ' + Math.round(L) + ' px (en çok ' + HAT_EN_COK + ')' });
  });
  return out;
}

// Üstte ÖNCE, altta SONRA (2400 px genişlik, arada 8 px)
async function karsilastirmaYaz(p, onceDosya, sonraDosya, cikis, ustYazi, altYazi) {
  const veri = (d) => 'data:image/png;base64,' + fs.readFileSync(d).toString('base64');
  const url = await p.evaluate(async ({ ust, alt, ustYazi, altYazi }) => {
    const yukle = (u) => new Promise((r, j) => { const im = new Image(); im.onload = () => r(im); im.onerror = j; im.src = u; });
    const A = await yukle(ust), B = await yukle(alt);
    const GW = 2400, ha = Math.round(GW * A.naturalHeight / A.naturalWidth), hb = Math.round(GW * B.naturalHeight / B.naturalWidth);
    const c = document.createElement('canvas');
    c.width = GW; c.height = ha + 8 + hb;
    const x = c.getContext('2d');
    x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height);
    x.drawImage(A, 0, 0, GW, ha);
    x.drawImage(B, 0, ha + 8, GW, hb);
    x.font = '28px sans-serif'; x.textBaseline = 'middle';
    const yazi = (t, y) => {
      x.fillStyle = 'rgba(0,0,0,.78)'; x.fillRect(0, y, x.measureText(t).width + 24, 44);
      x.fillStyle = '#fff'; x.fillText(t, 12, y + 23);
    };
    yazi(ustYazi, 0); yazi(altYazi, ha + 8);
    return c.toDataURL('image/png');
  }, { ust: veri(onceDosya), alt: veri(sonraDosya), ustYazi, altYazi });
  fs.writeFileSync(cikis, Buffer.from(url.slice(url.indexOf(',') + 1), 'base64'));
}

// Yanıt: ilk '{' … son '}' (kod çiti ya da başka metin olabilir)
function ayristir(metin) {
  const a = metin.indexOf('{'), b = metin.lastIndexOf('}');
  if (a < 0 || b <= a) throw new Error('yanıtta JSON yok');
  const j = JSON.parse(metin.slice(a, b + 1));
  if (!j || typeof j !== 'object' || Array.isArray(j)) throw new Error('yanıt bir JSON nesnesi değil');
  return j;
}

// ChatGPT çağrısı: Codex CLI (kullanıcının ChatGPT hesabı; API anahtarı yok). İstem stdin'den, yanıt -o dosyasına.
// Windows'ta codex bir npm .cmd sarmalayıcısıdır: kabuk üzerinden çalıştırılır. Zaman aşımı 15 dk.
function codexCagir(istem, resimAd, yanitAd) {
  return new Promise((coz, red) => {
    const win = process.platform === 'win32';
    const tirnak = (s) => (win && /[ ]/.test(s) ? '"' + s + '"' : s);
    const yanit = path.join(CIKIS, yanitAd);
    fs.rmSync(yanit, { force: true });
    const ortam = Object.assign({}, process.env, { CODEX_HOME: process.env.HARITA_CODEX_HOME || path.join(os.homedir(), '.codex-chatgpt') });
    const c = spawn('codex', ['exec', '--skip-git-repo-check', '-s', 'read-only', '-C', tirnak(CIKIS), '-i', resimAd, '-o', yanitAd, '-'],
      { cwd: CIKIS, env: ortam, shell: win, stdio: ['pipe', 'ignore', 'inherit'] });
    let bitti = false, sure = null;
    const son = (h) => {
      if (bitti) return;
      bitti = true;
      if (sure) clearTimeout(sure);
      if (h) red(h); else coz(yanit);
    };
    sure = setTimeout(() => { try { c.kill(); } catch (e) { /* süreç yok */ } son(new Error('codex zaman aşımı (15 dk)')); }, 15 * 60 * 1000);
    c.once('error', (e) => son(e));
    c.once('close', (k) => son(k === 0 && fs.existsSync(yanit) ? null : new Error('codex başarısız (çıkış kodu ' + k + ')')));
    c.stdin.on('error', () => { /* süreç erken kapandı */ });
    c.stdin.end(istem);
  });
}

function istemKur(kod, durum) {
  return fs.readFileSync(SABLON, 'utf8').split('{{ULKE}}').join(kod).split('{{DURUM_JSON}}').join(JSON.stringify(durum));
}

// Bulgular kalırsa araç KENDİ düzeltmez; ChatGPT'ye gidecek düzeltme istemi
function duzeltmeIstemi(kod, bulgular, redler, durum) {
  return [
    'You designed the layout of the ' + kod + ' map. The game tool applied your JSON exactly as given and audited the result (attached image: the map after your layout, 500 px grid, world pixels).',
    'The audit found the problems below. Fix only these, return the same JSON format with only the changed entries. Return ONLY the JSON object, no other text.',
    '',
    'Rules of the audit:',
    '- yolda: the base of an object is on the main road. suda: an object is in water. ust-uste / kesisen: two objects overlap.',
    '- sinir-disi: an object leaves the map. bordur-yolda: a kerb piece sits on the road.',
    '- yolsuz-ana-bina: a main building (sembol, obje3b, yapi with w >= 60) has no road or footpath within 70 px of its base; add a footpath from the main road centerline to just below its bottom-center.',
    '- gecis-kapali: a kerb line is longer than ' + HAT_EN_COK + ' px; kerbs must stay short so the road can be crossed everywhere.',
    'Format notes: tasi gives the new box center of an existing object. patikalar entries are ADDED to the existing footpaths. If you include bordur_hatlari it REPLACES all kerb lines, so send the full list of kerb lines. All design rules of the first message still apply.',
    '',
    'FINDINGS = ' + JSON.stringify(bulgular),
    '',
    'REJECTED_ENTRIES (not applied, with the reason) = ' + JSON.stringify(redler),
    '',
    'CURRENT_STATE = ' + JSON.stringify(durum),
    '',
  ].join('\n');
}

async function ulkeIsle(p, kod) {
  const anahtar = 'tur-' + kod;
  const yol = (ad) => path.join(CIKIS, kod + '-' + ad);
  // 1) durumu dışa ver
  await mevcutAc(p, kod);
  const durum = await p.evaluate(durumTopla, kod);
  jsonYaz(yol('durum.json'), durum);
  await haritaResmi(p, yol('harita.png'), true);
  // 2) istem
  const istem = istemKur(kod, durum);
  fs.writeFileSync(yol('istem.txt'), istem);
  if (yalnizIstem) { console.log(`${kod}: istem yazıldı (${istem.length} karakter, nesne ${durum.nesneler.length}); ChatGPT çağrılmadı`); return; }
  // 3) ChatGPT çağrısı ya da hazır yanıt
  const yanitYolu = yanitDosyasi ? path.resolve(yanitDosyasi) : await codexCagir(istem, kod + '-harita.png', kod + '-yanit.txt');
  // 4) yanıtı ayrıştır
  const duzen = ayristir(fs.readFileSync(yanitYolu, 'utf8'));
  jsonYaz(yol('chatgpt.json'), duzen);
  // 5) uygula, 6) denetle
  const boy = await p.evaluate(kitBoylari, kod);
  const uygulanan = { bordurSilinen: 0, sil: 0, tasi: 0, patika: 0, bordurHat: 0, bordurParca: 0 };
  const redler = [];
  let hatlar = [];
  const uygula = async (d, bordurSil) => {
    const s = await p.evaluate(duzenUygula, { kod, duzen: d, boy, bordurSil });
    if (bordurSil) { uygulanan.bordurHat = 0; uygulanan.bordurParca = 0; hatlar = Array.isArray(d.bordur_hatlari) ? d.bordur_hatlari : []; }
    for (const k of Object.keys(s.uygulanan)) uygulanan[k] = (uygulanan[k] || 0) + s.uygulanan[k];
    for (const r of s.red) redler.push(r);
    await bekle(800);
    const dn = await p.evaluate(denetle, { kod });
    const bulgular = dn.bulgular.concat(hatBulgulari(hatlar));
    dn.ozet.kurallar['gecis-kapali'] = bulgular.filter((b) => b.kural === 'gecis-kapali').length;
    await haritaResmi(p, yol('sonuc.png'), true);
    return { ozet: dn.ozet, bulgular, red: s.red };
  };
  let sonuc = await uygula(duzen, true);
  // 8) bulgu kalırsa düzeltme istemi; --duzelt ile ChatGPT'ye gider (en çok 2 tur)
  const duzeltmeYolu = yol('duzeltme-istemi.txt');
  fs.rmSync(duzeltmeYolu, { force: true });
  let tur = 0;
  while (sonuc.bulgular.length) {
    const d2istem = duzeltmeIstemi(kod, sonuc.bulgular, sonuc.red, await p.evaluate(durumTopla, kod));
    fs.writeFileSync(duzeltmeYolu, d2istem);
    if (!duzelt || tur >= 2) break;
    tur++;
    let d2 = null;
    try {
      const y2 = await codexCagir(d2istem, kod + '-sonuc.png', kod + '-yanit-duzelt-' + tur + '.txt');
      d2 = ayristir(fs.readFileSync(y2, 'utf8'));
    } catch (e) {
      console.error(`${kod}: düzeltme turu ${tur} alınamadı: ${(e && e.message) || e}`);
      break;
    }
    jsonYaz(yol('chatgpt-duzelt-' + tur + '.json'), d2);
    sonuc = await uygula(d2, Array.isArray(d2.bordur_hatlari));
  }
  const rapor = {
    ulke: kod, uygulanan, red: redler.length, duzeltmeTuru: tur, bulgu: sonuc.bulgular.length,
    ozet: sonuc.ozet, redler, bulgular: sonuc.bulgular, notlar: typeof duzen.notlar === 'string' ? duzen.notlar : '',
  };
  jsonYaz(yol('rapor.json'), rapor);
  await karsilastirmaYaz(p, yol('harita.png'), yol('sonuc.png'), yol('karsilastirma.png'),
    `${kod} — ÖNCE`, `${kod} — SONRA (bulgu: ${sonuc.bulgular.length}, red: ${redler.length}, patika: ${uygulanan.patika}, bordür: ${uygulanan.bordurParca})`);
  // 7) yalnız --yaz ile diske
  let not = '';
  if (yaz) {
    const y = await p.evaluate(() => HaritaYama.yamaAl());
    if (!y || y.anahtar !== anahtar) throw new Error('yama anahtarı uyuşmuyor');
    fs.mkdirSync(YAMA, { recursive: true });
    jsonYaz(path.join(YAMA, anahtar + '.json'), y);
    listeYaz(listeOku().concat([anahtar]));
    not = ', yazıldı' + (Array.isArray(y.ekle) && y.ekle.length > 2000 ? ' [UYARI: ekle > 2000, fazlası yüklenmez]' : '');
  }
  const kurallar = Object.keys(sonuc.ozet.kurallar).filter((k) => sonuc.ozet.kurallar[k]).map((k) => k + ' ' + sonuc.ozet.kurallar[k]).join(', ');
  console.log(`${kod}: sil ${uygulanan.sil}, taşı ${uygulanan.tasi}, patika ${uygulanan.patika}, bordür ${uygulanan.bordurParca} parça / ${uygulanan.bordurHat} hat (eski ${uygulanan.bordurSilinen} silindi), red ${redler.length}, bulgu ${sonuc.bulgular.length}${kurallar ? ' (' + kurallar + ')' : ''}, düzeltme turu ${tur}${not}`);
}

async function ana() {
  const KULLANIM = 'Kullanım: node araclar/harita_gpt.mjs --ulke FR[,JP,...] [--yaz] [--yalniz-istem] [--yanit <dosya>] [--duzelt]';
  const ulkeler = ulkeListesi();
  if (!ulkeler || !ulkeler.length) { console.error('--ulke XX[,YY...] gerekli. ' + KULLANIM); process.exitCode = 1; return; }
  if (yanitDosyasi && ulkeler.length > 1) { console.error('--yanit yalnız tek ülkeyle kullanılır. ' + KULLANIM); process.exitCode = 1; return; }
  if (yanitDosyasi && !fs.existsSync(yanitDosyasi)) { console.error('--yanit dosyası yok: ' + yanitDosyasi); process.exitCode = 1; return; }
  if (!fs.existsSync(SABLON)) { console.error('istem şablonu yok: ' + SABLON); process.exitCode = 1; return; }
  const modYolu = process.env.PLAYWRIGHT_MODULE;
  const pw = modYolu ? await import(pathToFileURL(modYolu).href) : await import('playwright');
  const chromium = pw.chromium || (pw.default && pw.default.chromium);
  fs.mkdirSync(CIKIS, { recursive: true });
  const sunucu = await sunucuAc();
  const port = sunucu.address().port;
  let tarayici = null, p = null, hata = 0;
  try {
    tarayici = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
    for (const kod of ulkeler) {
      if (kod === 'TR') { hata++; console.error('TR: HATA bu araç TR haritasına dokunmaz (TR ayrı yolla yapıldı), atlandı'); continue; }
      try {
        if (!p) p = await sayfaAc(tarayici, port);
        await ulkeIsle(p, kod);
      } catch (e) {
        hata++;
        console.error(`${kod}: HATA ${String((e && e.message) || e).split('\n')[0]}`);
        // sayfa çöktüyse ya da yanıt vermiyorsa yeniden açılır
        let canli = false;
        try { canli = !!p && !p.isClosed() && (await Promise.race([p.evaluate(() => 1), bekle(5000).then(() => 0)])) === 1; } catch { canli = false; }
        if (!canli) { if (p) await p.close().catch(() => {}); p = null; }
      }
    }
  } catch (e) {
    hata++;
    console.error('HATA: ' + (e && e.message));
  } finally {
    if (tarayici) await tarayici.close().catch(() => {});
    await new Promise((r) => sunucu.close(() => r()));
  }
  process.exitCode = hata ? 1 : 0;
}

// SYR1: başka araç (sembol_sahne.mjs) içe alınca ana() çalışmaz; ortak parçalar dışa verilir
const anaModul = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (anaModul) ana().catch((e) => { console.error(e); process.exitCode = 1; });
export { sunucuAc, sayfaAc, haritaAc, mevcutAc, haritaResmi, denetle, karsilastirmaYaz, listeOku, listeYaz, jsonYaz };
