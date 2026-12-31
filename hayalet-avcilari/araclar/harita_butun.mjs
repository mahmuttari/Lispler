#!/usr/bin/env node
// HB1: Dünya Turu haritalarını denetler ve yol bordürleriyle tutarlı biçimde yeniden kurar.
// Kullanım:
//   node araclar/harita_butun.mjs denetle --ulke TR,FR | --ulke hepsi [--etiket ad]
//   node araclar/harita_butun.mjs kur --ulke TR,FR | --ulke hepsi [--yaz] [--etiket ad]
// Ortam: PLAYWRIGHT_MODULE (playwright index.mjs yolu), CHROMIUM (tarayıcı yolu). Çıkış: gorsel/harita-denetim/. Rastgelelik yok.
// Not: HaritaYama.nesneler() x,y'si kutu MERKEZİDİR (harita-yama.js: DIK.al ve bul()); kutu = x ± w/2, y ± h/2.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WWW = path.join(KOK, 'www');
const YAMA = path.join(WWW, 'harita-yama');
const CIKIS = path.join(KOK, 'gorsel', 'harita-denetim');
const ANAHTAR = /^(tur-[A-Z]{2}(-[0-9]+)?|bolum-[0-9]+)$/;
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.webp': 'image/webp', '.glb': 'model/gltf-binary',
  '.m4a': 'audio/mp4', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav',
};

const arg = process.argv.slice(2);
const komut = arg[0];
const deger = (ad) => { const i = arg.indexOf(ad); return i >= 0 && arg[i + 1] ? arg[i + 1] : null; };
const yaz = arg.includes('--yaz');
const etiket = String(deger('--etiket') || '').replace(/[^A-Za-z0-9_-]/g, '');
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));

// 2 boşluk girinti + sondaki satır sonu (LF)
function jsonYaz(dosya, veri) { fs.writeFileSync(dosya, JSON.stringify(veri, null, 2) + '\n'); }

function listeOku() {
  try {
    const j = JSON.parse(fs.readFileSync(path.join(YAMA, 'liste.json'), 'utf8'));
    return Array.isArray(j.anahtarlar) ? j.anahtarlar.filter((a) => typeof a === 'string' && ANAHTAR.test(a)) : [];
  } catch { return []; }
}
function listeYaz(l) { jsonYaz(path.join(YAMA, 'liste.json'), { anahtarlar: [...new Set(l)].sort() }); }

// --ulke: virgüllü kodlar ya da 'hepsi' (bord-XX-01.webp dosyası olan ülkeler, alfabetik)
function ulkeListesi() {
  const ham = String(deger('--ulke') || '').trim();
  const out = [];
  if (ham.toLowerCase() === 'hepsi') {
    for (const d of fs.readdirSync(path.join(WWW, 'gorsel'))) {
      const m = /^bord-([A-Z]{2})-01[.]webp$/.exec(d);
      if (m && !out.includes(m[1])) out.push(m[1]);
    }
    return out.sort();
  }
  for (const k of ham.toUpperCase().split(',').map((s) => s.trim()).filter(Boolean)) {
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

// Yeni sayfa: düzenleyici açılır, paneller gizlenir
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
  await p.route('**/harita-yama/liste.json', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"anahtarlar":[]}' }));
  p.on('pageerror', (e) => { console.error('pageerror: ' + (e && e.message)); });
  await p.goto(`http://127.0.0.1:${port}/index.html?duzenle=1`, { timeout: 180000, waitUntil: "domcontentloaded" });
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

// Mevcut hal = üretim + şu anki dosya yaması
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

// Haritanın tamamının resmi (ızgarasız): kareler ekran görüntüsüyle alınır, sayfadaki bir tuvalde birleştirilir
async function haritaResmi(p, dosya) {
  const { W, H } = await p.evaluate(() => ({ W: game.worldW, H: game.worldH }));
  const TW = 1100, TH = 650, s = Math.min(1, 3600 / W);
  await p.evaluate(({ W, H, s }) => {
    const c = document.createElement('canvas');
    c.width = Math.round(W * s); c.height = Math.round(H * s);
    const x = c.getContext('2d');
    x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height);
    window.__hbTuval = c;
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
        window.__hbTuval.getContext('2d').drawImage(im, tx * s, ty * s, tw * s, th * s);
      }, { url: 'data:image/png;base64,' + buf.toString('base64'), tx, ty, tw, th, s });
    }
  }
  const url = await p.evaluate(() => {
    const u = window.__hbTuval.toDataURL('image/png');
    window.__hbTuval = null;
    return u;
  });
  fs.writeFileSync(dosya, Buffer.from(url.slice(url.indexOf(',') + 1), 'base64'));
}

// Sayfada çalışır: bordür kiti resimlerinin doğal boyları
async function kitBoylari(kod) {
  const out = {};
  for (const nn of ['01', '04', '07', '08', '09', '10']) {
    out[nn] = await new Promise((coz) => {
      const im = new Image();
      im.onload = () => coz({ w: im.naturalWidth, h: im.naturalHeight });
      im.onerror = () => coz(null);
      im.src = '/gorsel/bord-' + kod + '-' + nn + '.webp';
    });
  }
  return out;
}

// Sayfada çalışır (saf, yardımcıları içinde). a.is: 'denetle' | 'bordurSil' | 'duzelt' | 'bordurKur'
function sayfaIsi(a) {
  const SABIT = ['su', 'gecit', 'kopru', 'sinir', 'dogus', 'tak', 'arena', 'portal', 'timsah', 'balik'];
  const KATI = ['duvar', 'yapi', 'yuva', 'donati', 'canli', 'sandik', 'ev', 'sembol', 'obje3b', 'cali'];
  const DEGERLI = ['yuva', 'ev', 'sandik'];
  const KURALLAR = ['yolda', 'suda', 'ust-uste', 'kesisen', 'sinir-disi', 'kopru-yakini', 'olcek', 'bordur-yolda'];
  const DUZ = ['yolda', 'suda', 'kopru-yakini', 'sinir-disi', 'ust-uste', 'kesisen'];
  const G = game, W = G.worldW, H = G.worldH;
  const say = (v) => typeof v === 'number' && Number.isFinite(v);

  // ---------- yol verisi ----------
  const yolAl = (dizi) => {
    const out = [];
    for (const yol of Array.isArray(dizi) ? dizi : []) {
      if (!yol) continue;
      const ham = (Array.isArray(yol.ornekler) && yol.ornekler.length > 1) ? yol.ornekler : yol.noktalar;
      const P = (Array.isArray(ham) ? ham : []).filter((q) => q && say(q.x) && say(q.y));
      if (P.length < 2) continue;
      let t = 0, uz = 0, x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (let i = 0; i < P.length; i++) {
        const q = P[i];
        t += say(q.w) ? (q.w || 1) : 1;
        if (i) uz += Math.hypot(q.x - P[i - 1].x, q.y - P[i - 1].y);
        x0 = Math.min(x0, q.x); y0 = Math.min(y0, q.y); x1 = Math.max(x1, q.x); y1 = Math.max(y1, q.y);
      }
      out.push({ P: P.map((q) => ({ x: q.x, y: q.y })), yari: (yol.gen || 64) / 2 * (t / P.length), uz, x0, y0, x1, y1 });
    }
    return out;
  };
  const z = G._zeminKatmani;
  const ANA = yolAl(z && z.yollar), PATIKA = yolAl(z && z.patikalar);

  // ---------- geometri ----------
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
  const kutuUzak = (k, px, py) => Math.hypot(Math.max(k.x0 - px, 0, px - k.x1), Math.max(k.y0 - py, 0, py - k.y1));
  const icinde = (k, px, py) => px >= k.x0 && px <= k.x1 && py >= k.y0 && py <= k.y1;
  const kesisir = (k, t) => k.x0 < t.x1 && k.x1 > t.x0 && k.y0 < t.y1 && k.y1 > t.y0;
  // taban kutusu: alt %40, ortadaki %70
  const taban = (x, y, w, h) => ({ x0: x - w * 0.35, x1: x + w * 0.35, y0: y + h * 0.1, y1: y + h * 0.5, cx: x, cy: y + h * 0.3 });
  const tabanNoktalari = (t) => [[t.cx, t.cy], [t.x0, t.y0], [t.x1, t.y0], [t.x0, t.y1], [t.x1, t.y1]];

  // ---------- nesneler (x,y merkez) ----------
  const adAl = (o) => {
    if (!o || typeof o !== 'object') return '';
    for (const k of ['katalog', 'anahtar', 'gorsel', 'ad', 'kod', 'tur']) if (typeof o[k] === 'string' && o[k]) return o[k];
    return '';
  };
  const nesneOku = () => HaritaYama.nesneler().map((n) => ({
    tur: n.tur, kimlik: n.kimlik, ad: adAl(n.ref), x: n.x, y: n.y, w: n.w, h: n.h,
    x0: n.x - n.w / 2, y0: n.y - n.h / 2, x1: n.x + n.w / 2, y1: n.y + n.h / 2,
  }));

  // ---------- denetim ----------
  const denetle = () => {
    const N = nesneOku(), bulgular = [];
    const bulgu = (kural, n, ayrinti) => bulgular.push({ kural, tur: n.tur, kimlik: n.kimlik, ad: n.ad, x: Math.round(n.x), y: Math.round(n.y), ayrinti });
    const katilar = N.filter((n) => KATI.includes(n.tur));
    for (const n of katilar) n.t = taban(n.x, n.y, n.w, n.h);
    const sular = N.filter((n) => n.tur === 'su' || n.tur === 'gecit'), kopruler = N.filter((n) => n.tur === 'kopru');
    for (const n of katilar) {
      if (tabanNoktalari(n.t).some((q) => yolYakin(ANA, q[0], q[1], -6))) bulgu('yolda', n, 'taban ana yol şeridinde');
      const s = sular.find((k) => icinde(k, n.t.cx, n.t.cy));
      if (s) bulgu('suda', n, s.tur + ' ' + s.kimlik + ' içinde');
      let enk = Infinity;
      for (const k of kopruler) enk = Math.min(enk, kutuUzak(k, n.t.cx, n.t.cy));
      if (enk < 60) bulgu('kopru-yakini', n, 'köprüye ' + Math.round(enk) + ' px');
    }
    const SUS = ['donati', 'sembol', 'obje3b'];
    const cift = katilar.filter((n) => n.tur !== 'cali');
    for (let i = 0; i < cift.length; i++) {
      for (let j = i + 1; j < cift.length; j++) {
        const p = cift[i], q = cift[j];
        if (SUS.includes(p.tur) && SUS.includes(q.tur)) continue; // sahne süsleri bilerek yan yana/üst üste durur (kilim üstünde semaver)
        const kw = Math.min(p.t.x1, q.t.x1) - Math.max(p.t.x0, q.t.x0), kh = Math.min(p.t.y1, q.t.y1) - Math.max(p.t.y0, q.t.y0);
        const fw = Math.min(p.x1, q.x1) - Math.max(p.x0, q.x0), fh = Math.min(p.y1, q.y1) - Math.max(p.y0, q.y0);
        const tamOran = fw > 0 && fh > 0 ? fw * fh / Math.min((p.x1 - p.x0) * (p.y1 - p.y0), (q.x1 - q.x0) * (q.y1 - q.y0)) : 0;
        const ap = (p.t.x1 - p.t.x0) * (p.t.y1 - p.t.y0), aq = (q.t.x1 - q.t.x0) * (q.t.y1 - q.t.y0), kucuk = Math.min(ap, aq);
        if (kw <= 0 || kh <= 0 || !(kucuk > 0) || kw * kh <= 0.5 * kucuk) {
          // HB2: tabanlar ayrı olsa da görüntüleri (tam kutular) %30'dan fazla iç içe
          if (tamOran > 0.3) { let k2 = ap <= aq ? p : q, d2 = ap <= aq ? q : p; if (DEGERLI.includes(k2.tur) && !DEGERLI.includes(d2.tur)) { const g = k2; k2 = d2; d2 = g; } bulgu('kesisen', k2, d2.tur + ' ' + d2.kimlik + (d2.ad ? ' (' + d2.ad + ')' : '') + ' ile görüntü %' + Math.round(tamOran * 100)); }
          continue;
        }
        // bulgu küçük olana yazılır; küçük olan yuva/ev/sandik ise ve diğeri değilse diğerine
        let k = ap <= aq ? p : q, d = ap <= aq ? q : p;
        if (DEGERLI.includes(k.tur) && !DEGERLI.includes(d.tur)) { const g = k; k = d; d = g; }
        bulgu('ust-uste', k, d.tur + ' ' + d.kimlik + (d.ad ? ' (' + d.ad + ')' : '') + ' ile %' + Math.round(kw * kh / kucuk * 100));
      }
    }
    for (const n of N) {
      if (!SABIT.includes(n.tur)) {
        const tasma = Math.max(-n.x0, -n.y0, n.x1 - W, n.y1 - H);
        if (tasma > 4) bulgu('sinir-disi', n, Math.round(tasma) + ' px taşıyor');
      }
      const en = Math.max(n.w, n.h);
      if ((n.tur === 'sembol' || n.tur === 'obje3b') && (en > 150 || en < 30)) bulgu('olcek', n, 'en uzun kenar ' + Math.round(en) + ' px');
      if (n.tur === 'donati' && en > 170) bulgu('olcek', n, 'en uzun kenar ' + Math.round(en) + ' px');
      if (n.tur === 'bordur' && yolYakin(ANA, n.x, n.y, -4)) bulgu('bordur-yolda', n, 'merkez ana yol şeridinde');
    }
    const kurallar = {}, nesne = {};
    for (const k of KURALLAR) kurallar[k] = 0;
    for (const b of bulgular) kurallar[b.kural]++;
    for (const n of N) nesne[n.tur] = (nesne[n.tur] || 0) + 1;
    const topla = (L) => Math.round(L.reduce((m, y) => m + y.uz, 0));
    return {
      ozet: {
        ulke: a.kod, worldW: Math.round(W), worldH: Math.round(H), yolVar: ANA.length > 0, kurallar, toplam: bulgular.length, nesne,
        yolUzunluk: topla(ANA), patikaUzunluk: topla(PATIKA), bordur: nesne.bordur || 0,
      },
      bulgular,
    };
  };

  // ---------- var olan bordürler ----------
  const bordurSil = () => {
    const B = nesneOku().filter((n) => n.tur === 'bordur');
    if (B.length >= 20) return { korundu: true, sayi: B.length, silinen: 0 };
    let s = 0;
    for (const n of B) { try { if (HaritaYama.sil('bordur', n.kimlik)) s++; } catch (e) { /* silinemedi */ } }
    return { korundu: false, sayi: B.length, silinen: s };
  };

  // ---------- düzeltme geçişi ----------
  const yolDik = (px, py) => {
    let en = Infinity, v = null;
    for (const y of ANA) {
      for (let i = 0; i < y.P.length - 1; i++) {
        const A = y.P[i], B = y.P[i + 1], L = Math.hypot(B.x - A.x, B.y - A.y);
        if (L <= 0) continue;
        const u = parcaUzak(px, py, A.x, A.y, B.x, B.y);
        if (u < en) { en = u; v = [-(B.y - A.y) / L, (B.x - A.x) / L]; }
      }
    }
    return v;
  };
  const duzelt = () => {
    const c = Math.SQRT1_2;
    const YON = [[1, 0], [-1, 0], [0, 1], [0, -1], [c, c], [-c, c], [c, -c], [-c, -c]];
    const hedefler = () => denetle().bulgular.filter((b) => DUZ.includes(b.kural) && KATI.includes(b.tur));
    const tasinan = [];
    for (let gecis = 0; gecis < 3; gecis++) {
      const hedef = hedefler();
      if (!hedef.length) break;
      const gorulen = new Set();
      let oldu = 0;
      for (const b of hedef) {
        const anahtar = b.tur + '|' + b.kimlik;
        if (gorulen.has(anahtar)) continue;
        gorulen.add(anahtar);
        const N = nesneOku(); // her taşımadan sonra yeniden okunur
        const n = N.find((q) => q.tur === b.tur && String(q.kimlik) === String(b.kimlik));
        if (!n) continue;
        const sular = N.filter((q) => q.tur === 'su' || q.tur === 'gecit');
        // nesne zaten geçidin içindeyse o geçit karşı yaka sayılmaz
        const gecitler = N.filter((q) => q.tur === 'gecit' && !(n.x > q.x0 && n.x < q.x1));
        const kopruler = N.filter((q) => q.tur === 'kopru');
        const ozel = N.filter((q) => q.tur === 'arena' || q.tur === 'tak' || q.tur === 'portal' || q.tur === 'dogus');
        const digerleri = N.filter((q) => q !== n && KATI.includes(q.tur) && q.tur !== 'cali').map((q) => taban(q.x, q.y, q.w, q.h));
        const digerTam = N.filter((q) => q !== n && KATI.includes(q.tur) && q.tur !== 'cali');
        const uygun = (x, y) => {
          const kx = Math.max(90, 30 + n.w / 2), ky = Math.max(90, 30 + n.h / 2);
          if (x < kx || x > W - kx || y < ky || y > H - ky) return false;
          const t = taban(x, y, n.w, n.h);
          if (tabanNoktalari(t).some((q) => yolYakin(ANA, q[0], q[1], 14))) return false;
          if (sular.some((k) => kesisir(k, t))) return false;
          if (kopruler.some((k) => kutuUzak(k, t.cx, t.cy) < 70)) return false;
          if (ozel.some((k) => kutuUzak(k, t.cx, t.cy) < 40)) return false;
          if (digerleri.some((k) => kesisir(k, t))) return false;
          if (digerTam.some((k) => { const w = Math.min(k.x1, x + n.w / 2) - Math.max(k.x0, x - n.w / 2), h = Math.min(k.y1, y + n.h / 2) - Math.max(k.y0, y - n.h / 2); return w > 0 && h > 0 && w * h > 0.12 * Math.min(n.w * n.h, (k.x1 - k.x0) * (k.y1 - k.y0)); })) return false; // HB2
          const xa = Math.min(n.x, x), xb = Math.max(n.x, x);
          if (gecitler.some((g) => g.x0 < xb && g.x1 > xa)) return false;
          return true;
        };
        const dik = b.kural === 'yolda' ? yolDik(n.x, n.y + n.h * 0.3) : null;
        const yonler = dik ? [dik, [-dik[0], -dik[1]]].concat(YON) : YON;
        let yeni = null, kilitli = false;
        for (let r = 20; r <= 400 && !yeni && !kilitli; r += 20) {
          for (const v of yonler) {
            const x = Math.round(n.x + v[0] * r), y = Math.round(n.y + v[1] * r);
            if (!uygun(x, y)) continue;
            let ok = false;
            try { ok = !!HaritaYama.tasi(n.tur, n.kimlik, x, y); } catch (e) { ok = false; }
            if (ok) { yeni = { x, y }; break; }
            if (HaritaYama.sonRed === 'kilitli') { kilitli = true; break; }
          }
        }
        if (!yeni) continue;
        oldu++;
        const eski = tasinan.find((q) => q.tur === n.tur && String(q.kimlik) === String(n.kimlik));
        if (eski) eski.nereye = yeni;
        else tasinan.push({ tur: n.tur, kimlik: n.kimlik, ad: n.ad, nereden: { x: Math.round(n.x), y: Math.round(n.y) }, nereye: yeni, kural: b.kural });
      }
      if (!oldu) break;
    }
    return { tasinan, duzeltilemedi: hedefler() };
  };

  // ---------- bordür hatları ----------
  const bordurKur = () => {
    const OLCEK = { '01': 1, '07': 1, '04': 1, '08': 1.2, '10': 1.5, '09': 2 };
    // parçanın hat boyunca boyu: 96×40 kutuya sığan çizim genişliği × ölçek (resim yoksa 0)
    const boy = (nn) => {
      const b = a.boy && a.boy[nn];
      if (!b || !(b.w > 0) || !(b.h > 0)) return 0;
      return b.w * Math.min(96 / b.w, 40 / b.h) * OLCEK[nn];
    };
    const L01 = boy('01'), L07 = boy('07'), L04 = boy('04'), L08 = boy('08'), L09 = boy('09'), L10 = boy('10');
    if (!L01) throw new Error('bord-' + a.kod + '-01 resmi okunamadı');
    const N = nesneOku();
    const katilar = N.filter((n) => KATI.includes(n.tur) && n.tur !== 'cali');
    const tabanlar = katilar.map((n) => taban(n.x, n.y, n.w, n.h));
    const SEYREK = true; // HB3: yol boyu sürekli hat yok
    const binalar = N.filter((n) => n.tur === 'ev' || n.tur === 'yapi');
    const sular = N.filter((n) => n.tur === 'su');
    const serit = N.filter((n) => n.tur === 'gecit' || n.tur === 'kopru');
    const ozel = N.filter((n) => n.tur === 'dogus' || n.tur === 'tak' || n.tur === 'arena' || n.tur === 'portal');
    const dz = G._yolculukDuzen, arenaX = dz && dz.arena && say(dz.arena.x0) ? dz.arena.x0 : null;
    // boşluk sebebi ('' = konabilir); patika önce bakılır (uç parçası seçimi buna göre)
    const bosluk = (x, y, patikaPay) => {
      if (PATIKA.some((p) => yolUzak(p, x, y, p.yari + patikaPay) < p.yari + patikaPay)) return 'patika';
      if (x < 110 || x > W - 110 || y < 110 || y > H - 110) return 'kenar';
      if (SEYREK && !binalar.some((k) => kutuUzak(k, x, y) < 120)) return 'uzak'; // HB3: bordür yalnız bina yanında
      if (serit.some((k) => x > k.x0 - 105 && x < k.x1 + 105)) return 'gecit';
      if (arenaX !== null && x > arenaX - 60) return 'arena';
      if (ozel.some((k) => kutuUzak(k, x, y) < 90)) return 'ozel';
      if (katilar.some((k) => x >= k.x0 - 8 && x <= k.x1 + 8 && y >= k.y0 - 8 && y <= k.y1 + 8)) return 'nesne';
      if (sular.some((k) => icinde(k, x, y))) return 'su';
      if (yolYakin(ANA, x, y, 6)) return 'yol';
      return '';
    };
    // orta çizgi: 40 px aralıkla yeniden örnekle
    const ornekle = (P, adim) => {
      const out = [{ x: P[0].x, y: P[0].y }];
      let birikim = 0;
      for (let i = 0; i < P.length - 1; i++) {
        const ax = P[i].x, ay = P[i].y, dx = P[i + 1].x - ax, dy = P[i + 1].y - ay, L = Math.hypot(dx, dy);
        if (L <= 0) continue;
        let s = adim - birikim;
        while (s <= L) { out.push({ x: ax + dx * s / L, y: ay + dy * s / L }); s += adim; }
        birikim = L - (s - adim);
      }
      if (birikim > 1) out.push({ x: P[P.length - 1].x, y: P[P.length - 1].y });
      return out;
    };
    // 5 noktalı kayan ortalama (uçlar sabit)
    const yumusat = (P) => P.map((q, i) => {
      if (i === 0 || i === P.length - 1) return q;
      let sx = 0, sy = 0, n = 0;
      for (let j = Math.max(0, i - 2); j <= Math.min(P.length - 1, i + 2); j++) { sx += P[j].x; sy += P[j].y; n++; }
      return { x: sx / n, y: sy / n };
    });
    // normale göre kaydırma
    const otele = (P, d) => {
      let nx = 0, ny = 0;
      return P.map((q, i) => {
        const A = P[Math.max(0, i - 1)], B = P[Math.min(P.length - 1, i + 1)], L = Math.hypot(B.x - A.x, B.y - A.y);
        if (L > 0) { nx = -(B.y - A.y) / L; ny = (B.x - A.x) / L; }
        return { x: q.x + nx * d, y: q.y + ny * d };
      });
    };
    // Douglas–Peucker
    const sadelestir = (P, tol) => {
      if (P.length < 3) return P.slice();
      const tut = P.map(() => false);
      tut[0] = tut[P.length - 1] = true;
      const yigin = [[0, P.length - 1]];
      while (yigin.length) {
        const k = yigin.pop(), i0 = k[0], i1 = k[1];
        let en = 0, ei = -1;
        for (let i = i0 + 1; i < i1; i++) {
          const u = parcaUzak(P[i].x, P[i].y, P[i0].x, P[i0].y, P[i1].x, P[i1].y);
          if (u > en) { en = u; ei = i; }
        }
        if (ei >= 0 && en > tol) { tut[ei] = true; yigin.push([i0, ei], [ei, i1]); }
      }
      return P.filter((q, i) => tut[i]);
    };
    // 90 px'ten kısa segmentleri birleştir
    const birlestir = (P) => {
      const out = [P[0]];
      for (let i = 1; i < P.length - 1; i++) {
        const s = out[out.length - 1];
        if (Math.hypot(P[i].x - s.x, P[i].y - s.y) >= 90) out.push(P[i]);
      }
      const son = P[P.length - 1];
      if (out.length > 1 && Math.hypot(son.x - out[out.length - 1].x, son.y - out[out.length - 1].y) < 90) out.pop();
      out.push(son);
      return out;
    };
    const boyunca = (P, s) => {
      let t = 0;
      for (let i = 0; i < P.length - 1; i++) {
        const L = Math.hypot(P[i + 1].x - P[i].x, P[i + 1].y - P[i].y);
        if (L > 0 && s <= t + L) { const f = (s - t) / L; return { x: P[i].x + (P[i + 1].x - P[i].x) * f, y: P[i].y + (P[i + 1].y - P[i].y) * f }; }
        t += L;
      }
      return null;
    };
    // segment açısı: −90..90 aralığına indirilir, 5°'ye yuvarlanır
    const aciAl = (dx, dy) => {
      let g = Math.atan2(dy, dx) * 180 / Math.PI;
      if (g > 90) g -= 180;
      if (g <= -90) g += 180;
      return Math.round(g / 5) * 5 || 0;
    };

    const kosular = [], lamba = [], redSay = {};
    for (const yol of ANA) {
      const Q = yumusat(ornekle(yol.P, 40));
      if (Q.length < 2) continue;
      for (const yan of [1, -1]) {
        const cizgi = birlestir(sadelestir(otele(Q, yan * (yol.yari + 30)), 9));
        let kosu = null, sonRed = '';
        const kapat = (sebep) => { if (kosu) { kosu.sonSebep = sebep; kosular.push(kosu); kosu = null; } };
        for (let i = 0; i < cizgi.length - 1; i++) {
          const A = cizgi[i], B = cizgi[i + 1], L = Math.hypot(B.x - A.x, B.y - A.y);
          if (L < 1) continue;
          const ux = (B.x - A.x) / L, uy = (B.y - A.y) / L, aci = aciAl(ux, uy);
          let kose = i > 0 && kosu ? A : null; // koşu köşeyi aşarsa dikiş direği
          let s = 0;
          for (;;) {
            const yedi = !!kosu && kosu.parcalar.length % 4 === 3 && L07 > 0;
            const nn = yedi ? '07' : '01', l = yedi ? L07 : L01;
            if (L - s < l / 2) break;
            const x = A.x + ux * (s + l / 2), y = A.y + uy * (s + l / 2);
            const r = bosluk(x, y, 22);
            if (r) { kapat(r); sonRed = r; redSay[r] = (redSay[r] || 0) + 1; }
            else {
              if (!kosu) kosu = { parcalar: [], koseler: [], basSebep: sonRed, sonSebep: '' };
              if (kose) kosu.koseler.push(kose);
              kosu.parcalar.push({ nn, x, y, aci, ux, uy, l });
            }
            kose = null;
            s += l;
          }
        }
        kapat('');
        // sokak lambası: 520 px'te bir, iki yan şaşırtmalı
        if (L09 > 0) {
          const dis = otele(Q, yan * (yol.yari + 62));
          for (let s = yan > 0 ? 260 : 520; ; s += 520) {
            const q = boyunca(dis, s);
            if (!q) break;
            if (bosluk(q.x, q.y, 34)) continue;
            if (tabanlar.some((t) => kutuUzak(t, q.x, q.y) < 30)) continue;
            lamba.push({ nn: '09', x: q.x, y: q.y, aci: 0, ayna: false });
          }
        }
      }
    }
    const kalan = kosular.filter((k) => k.parcalar.length >= 2);
    const govde = [], uc = [], direk = [];
    const ucEkle = (p, yon, sebep) => {
      const kapi = sebep === 'patika' && L10 > 0;
      const nn = kapi ? '10' : '04', l = kapi ? L10 : L04;
      if (!l) return;
      const x = p.x + yon * p.ux * (p.l / 2 + l / 2), y = p.y + yon * p.uy * (p.l / 2 + l / 2);
      // kapı ayağı açıklığın kenarında durur: patika payı 8 px
      const ur = bosluk(x, y, kapi ? 8 : 22);
      if (ur && !(ur === sebep && (ur === 'gecit' || ur === 'arena' || ur === 'ozel'))) return; // uç, koşuyu kesen şeridin başında durabilir
      const r = p.aci * Math.PI / 180;
      // ayna: resimde sol uca bakan başlık
      uc.push({ nn, x, y, aci: kapi ? 0 : p.aci, ayna: !kapi && yon * (p.ux * Math.cos(r) + p.uy * Math.sin(r)) < 0 });
    };
    for (const k of kalan) {
      for (const p of k.parcalar) govde.push({ nn: p.nn, x: p.x, y: p.y, aci: p.aci, ayna: false });
      ucEkle(k.parcalar[0], -1, k.basSebep);
      ucEkle(k.parcalar[k.parcalar.length - 1], 1, k.sonSebep);
      if (L08 > 0) for (const q of k.koseler) direk.push({ nn: '08', x: q.x, y: q.y, aci: 0, ayna: false });
    }
    let red = 0;
    const ekle = (L) => {
      let n = 0;
      for (const p of L) {
        let r = null;
        try { r = HaritaYama.ekle('bordur', 'bord-' + a.kod + '-' + p.nn, Math.round(p.x), Math.round(p.y), OLCEK[p.nn], { aci: p.aci, ayna: !!p.ayna }); } catch (e) { r = null; }
        if (r) n++; else red++;
      }
      return n;
    };
    const sonuc = { govde: ekle(govde), uc: ekle(uc), direk: ekle(direk), lamba: ekle(lamba), red: 0, kosu: kalan.length };
    sonuc.red = red;
    sonuc.bosluk = redSay;
    sonuc.kisaKosu = kosular.length - kalan.length;
    return sonuc;
  };

  if (a.is === 'denetle') return denetle();
  if (a.is === 'bordurSil') return bordurSil();
  if (a.is === 'duzelt') return duzelt();
  if (a.is === 'bordurKur') return bordurKur();
  throw new Error('bilinmeyen iş: ' + a.is);
}

const sayilar = (d) => Object.assign({}, d.ozet.kurallar, { toplam: d.ozet.toplam });

// Denetim + XX-<ad>.json + XX-<ad>.png
async function denetimYaz(p, kod, ad, ek) {
  const d = await p.evaluate(sayfaIsi, { is: 'denetle', kod });
  jsonYaz(path.join(CIKIS, `${kod}-${ad}.json`), Object.assign({ ozet: d.ozet, bulgular: d.bulgular }, ek || {}));
  await haritaResmi(p, path.join(CIKIS, `${kod}-${ad}.png`));
  return d;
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

async function ulkeDenetle(p, kod) {
  await mevcutAc(p, kod);
  const d = await denetimYaz(p, kod, etiket || 'once');
  const s = sayilar(d);
  console.log(`${kod}: bulgu ${s.toplam} (${Object.keys(d.ozet.kurallar).map((k) => k + ' ' + d.ozet.kurallar[k]).join(', ')}), bordür ${d.ozet.bordur}${d.ozet.yolVar ? '' : ', yol yok'}`);
  return s;
}

async function ulkeKur(p, kod) {
  const anahtar = 'tur-' + kod;
  await mevcutAc(p, kod);
  const once = await denetimYaz(p, kod, 'once');
  const bordur = { govde: 0, uc: 0, direk: 0, lamba: 0, red: 0, kosu: 0, durum: 'kuruldu' };
  let kurulsun = false;
  if (arg.includes('--bordursuz')) bordur.durum = 'bordürsüz'; // HB2: yol boyu bordür kurulmaz, var olana dokunulmaz
  else if (!once.ozet.yolVar) bordur.durum = 'yol yok'; // yol yoksa bordürlere dokunulmaz
  else {
    const s = await p.evaluate(sayfaIsi, { is: 'bordurSil', kod });
    if (s.korundu) bordur.durum = 'korundu'; else kurulsun = true;
  }
  // yolun üstünde kalan bordür parçaları silinir (korunan kitte de)
  bordur.yoldanSilinen = await p.evaluate((L) => L.filter((b) => HaritaYama.sil('bordur', b.kimlik)).length,
    (await p.evaluate(sayfaIsi, { is: 'denetle', kod })).bulgular.filter((b) => b.kural === 'bordur-yolda'));
  const dz = await p.evaluate(sayfaIsi, { is: 'duzelt', kod });
  if (kurulsun) {
    const boy = await p.evaluate(kitBoylari, kod);
    Object.assign(bordur, await p.evaluate(sayfaIsi, { is: 'bordurKur', kod, boy }));
  }
  await bekle(800);
  const sonra = await denetimYaz(p, kod, 'sonra', { tasinan: dz.tasinan, duzeltilemedi: dz.duzeltilemedi, bordur });
  await karsilastirmaYaz(p, path.join(CIKIS, kod + '-once.png'), path.join(CIKIS, kod + '-sonra.png'), path.join(CIKIS, kod + '-karsilastirma.png'),
    `${kod} — ÖNCE (bulgu: ${once.ozet.toplam})`, `${kod} — SONRA (bulgu: ${sonra.ozet.toplam}, taşınan: ${dz.tasinan.length}, bordür: ${sonra.ozet.bordur})`);
  let not = '';
  if (yaz) {
    const y = await p.evaluate(() => HaritaYama.yamaAl());
    if (!y || y.anahtar !== anahtar) throw new Error('yama anahtarı uyuşmuyor');
    fs.mkdirSync(YAMA, { recursive: true });
    jsonYaz(path.join(YAMA, anahtar + '.json'), y);
    listeYaz(listeOku().concat([anahtar]));
    not = ', yazıldı' + (Array.isArray(y.ekle) && y.ekle.length > 2000 ? ' [UYARI: ekle > 2000, fazlası yüklenmez]' : '');
  }
  console.log(`${kod}: bulgu ${once.ozet.toplam} → ${sonra.ozet.toplam}, taşınan ${dz.tasinan.length}, düzeltilemedi ${dz.duzeltilemedi.length}, bordür ${sonra.ozet.bordur} (${bordur.durum}; gövde ${bordur.govde}, uç ${bordur.uc}, direk ${bordur.direk}, lamba ${bordur.lamba}, red ${bordur.red})${not}`);
  return { once: sayilar(once), sonra: sayilar(sonra), tasinan: dz.tasinan.length, duzeltilemedi: dz.duzeltilemedi.length, bordur };
}

async function ana() {
  const KULLANIM = 'Kullanım: <denetle|kur> --ulke TR,FR,... | --ulke hepsi [--yaz] [--etiket ad]';
  if (komut !== 'denetle' && komut !== 'kur') { console.error(KULLANIM); process.exitCode = 1; return; }
  const ulkeler = ulkeListesi();
  if (!ulkeler || !ulkeler.length) { console.error('--ulke XX[,YY...] ya da --ulke hepsi gerekli. ' + KULLANIM); process.exitCode = 1; return; }
  const modYolu = process.env.PLAYWRIGHT_MODULE;
  const pw = modYolu ? await import(pathToFileURL(modYolu).href) : await import('playwright');
  const chromium = pw.chromium || (pw.default && pw.default.chromium);
  fs.mkdirSync(CIKIS, { recursive: true });
  const sunucu = await sunucuAc();
  const port = sunucu.address().port;
  const ozet = { ulkeler: {} };
  let tarayici = null, p = null, hata = 0;
  try {
    tarayici = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
    for (const kod of ulkeler) {
      try {
        if (!p) p = await sayfaAc(tarayici, port);
        ozet.ulkeler[kod] = komut === 'denetle' ? await ulkeDenetle(p, kod) : await ulkeKur(p, kod);
      } catch (e) {
        hata++;
        const mesaj = String((e && e.message) || e).split(String.fromCharCode(10))[0];
        console.error(`${kod}: HATA ${mesaj}`);
        ozet.ulkeler[kod] = { hata: mesaj };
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
  const iyi = Object.keys(ozet.ulkeler).map((k) => ozet.ulkeler[k]).filter((u) => !u.hata);
  if (komut === 'denetle') {
    ozet.toplam = iyi.reduce((m, u) => m + u.toplam, 0);
    jsonYaz(path.join(CIKIS, `ozet-${etiket || 'once'}.json`), ozet);
  } else {
    const t = { once: 0, sonra: 0, tasinan: 0, duzeltilemedi: 0, bordur: { govde: 0, uc: 0, direk: 0, lamba: 0, red: 0, kosu: 0 } };
    for (const u of iyi) {
      t.once += u.once.toplam; t.sonra += u.sonra.toplam; t.tasinan += u.tasinan; t.duzeltilemedi += u.duzeltilemedi;
      for (const k of Object.keys(t.bordur)) t.bordur[k] += u.bordur[k] || 0;
    }
    ozet.toplam = t;
    jsonYaz(path.join(CIKIS, etiket ? `ozet-kur-${etiket}.json` : 'ozet-kur.json'), ozet);
  }
  process.exitCode = hata ? 1 : 0;
}

ana().catch((e) => { console.error(e); process.exitCode = 1; });
