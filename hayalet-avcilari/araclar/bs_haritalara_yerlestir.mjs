#!/usr/bin/env node
// BS4: 51 Dünya Turu ülke haritasına (tur-<KOD>) kendi kültürel sembollerini ve yol bordürlerini önden yerleştiren araç.
// Kullanıcı sonra düzenleyicide düzeltir. Her ülke için www/harita-yama/tur-<KOD>.json yazılır, liste.json güncellenir.
// Yerleşim ülke koduna bağlı tohumlu PRNG ile (Math.random yok). Var olan yama --zorla yoksa atlanır.
// Kullanım: node araclar/bs_haritalara_yerlestir.mjs [--ulke TR,DE] [--zorla]
// Ortam: PLAYWRIGHT_MODULE (playwright index.mjs yolu), CHROMIUM (tarayıcı yolu).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WWW = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const YAMA = path.join(WWW, 'harita-yama');
const ANAHTAR = /^(tur-[A-Z]{2}(-[0-9]+)?|bolum-[0-9]+)$/;
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.webp': 'image/webp', '.glb': 'model/gltf-binary',
  '.m4a': 'audio/mp4', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav',
};

const arg = process.argv.slice(2);
const ui = arg.indexOf('--ulke');
const istenenUlkeler = ui >= 0 && arg[ui + 1] ? arg[ui + 1].split(',').map((s) => s.trim().toUpperCase()).filter((s) => /^[A-Z]{2}$/.test(s)) : null;
const zorla = arg.includes('--zorla');
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));

function listeOku() {
  try {
    const j = JSON.parse(fs.readFileSync(path.join(YAMA, 'liste.json'), 'utf8'));
    return Array.isArray(j.anahtarlar) ? j.anahtarlar.filter((a) => typeof a === 'string' && ANAHTAR.test(a)) : [];
  } catch { return []; }
}
function listeYaz(l) {
  fs.writeFileSync(path.join(YAMA, 'liste.json'), JSON.stringify({ anahtarlar: [...new Set(l)].sort() }, null, 2) + '\n');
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

// Sayfada çalışır (serileştirilir; dışarıdan değişken kullanmaz)
async function yerlestir({ kod }) {
  const sonuc = { sembol: 0, uc: 0, bordur: 0, hata: '' };
  const sayi = (v) => typeof v === 'number' && Number.isFinite(v);
  const G = typeof game !== 'undefined' && game ? game : null;
  if (!G || !sayi(G.worldW) || !sayi(G.worldH)) { sonuc.hata = 'game yok'; return sonuc; }
  const W = G.worldW, H = G.worldH, KENAR = 150;

  // mulberry32, tohum ülke kodundan
  let h = 1779033703;
  for (let i = 0; i < kod.length; i++) { h = Math.imul(h ^ kod.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
  let t = h >>> 0;
  const rng = () => {
    t = (t + 0x6D2B79F5) | 0;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
  const karistir = (a) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); const g = b[i]; b[i] = b[j]; b[j] = g; } return b; };
  const kesisir = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  const dik = (o) => o && sayi(o.x) && sayi(o.y) && sayi(o.w) && sayi(o.h);

  const K = (typeof BS_KATALOG === 'object' && BS_KATALOG && Array.isArray(BS_KATALOG[kod])) ? BS_KATALOG[kod] : [];
  let modeller = new Set();
  try {
    const r = await fetch('model/bs-liste.json', { cache: 'no-store' });
    const j = r && r.ok ? await r.json() : null;
    if (j && Array.isArray(j.modeller)) modeller = new Set(j.modeller);
  } catch (e) { modeller = new Set(); }

  const konanlar = [], yasakli = [];
  function engeller() {
    const out = [];
    for (const ad of ['walls', 'waters', 'spikes', 'lavas']) {
      try {
        const d = G[ad];
        if (!Array.isArray(d)) continue;
        for (let i = 0; i < d.length; i++) {
          const o = d[i];
          if (!dik(o)) continue;
          if (ad === 'walls' && (i < 4 || o._sinir || o.bs)) continue; // dış sınır ve bizim koyduklarımız
          out.push(o);
        }
      } catch (e) { /* alan yok */ }
    }
    return out;
  }
  function yasakKutular() {
    const out = [];
    try {
      const ev = G.ev;
      if (ev) { const r = dik(ev) ? ev : ev.duvar; if (dik(r)) out.push({ x: r.x, y: r.y, w: r.w, h: r.h, pay: 120 }); }
    } catch (e) { /* ev yok */ }
    try {
      if (Array.isArray(G.kopruler)) for (const k of G.kopruler) {
        if (dik(k)) out.push({ x: k.x, y: k.y, w: k.w, h: k.h, pay: 160 });
        else if (k && sayi(k.a) && sayi(k.b) && sayi(k.c)) {
          const u = Math.min(k.a, k.b), L = Math.abs(k.b - k.a);
          out.push(k.yatay ? { x: u, y: k.c - 30, w: L, h: 60, pay: 160 } : { x: k.c - 30, y: u, w: 60, h: L, pay: 160 });
        }
      }
    } catch (e) { /* köprü yok */ }
    return out;
  }
  function yasakNoktalar() {
    const out = yasakli.slice();
    const nokta = (o, r) => { if (o && sayi(o.x) && sayi(o.y)) out.push({ x: o.x, y: o.y, r }); };
    try { nokta(G.player, 260); } catch (e) { /* oyuncu yok */ }
    try { if (Array.isArray(G.yuvalar)) for (const y of G.yuvalar) nokta(y, 120); } catch (e) { /* yuva yok */ }
    try { if (Array.isArray(G.sandiklar)) for (const s of G.sandiklar) nokta(s, 80); } catch (e) { /* sandık yok */ }
    try { nokta(G.portal, 300); } catch (e) { /* portal yok */ }
    try { nokta(G.arena, 300); } catch (e) { /* arena yok */ }
    try { if (G.gec1 && sayi(G.gec1.portalX) && sayi(G.gec1.portalY)) out.push({ x: G.gec1.portalX, y: G.gec1.portalY, r: 300 }); } catch (e) { /* portal yok */ }
    return out;
  }
  function bosMu(x, y, w, h) {
    const k = { x: x - w / 2, y: y - h / 2, w, h };
    if (k.x < KENAR || k.y < KENAR || k.x + w > W - KENAR || k.y + h > H - KENAR) return false;
    const genis = { x: k.x - 24, y: k.y - 24, w: w + 48, h: h + 48 };
    for (const r of engeller()) if (kesisir(genis, r)) return false;
    for (const r of yasakKutular()) if (kesisir({ x: k.x - r.pay, y: k.y - r.pay, w: w + 2 * r.pay, h: h + 2 * r.pay }, r)) return false;
    for (const n of yasakNoktalar()) {
      const dx = Math.max(k.x - n.x, 0, n.x - (k.x + w)), dy = Math.max(k.y - n.y, 0, n.y - (k.y + h));
      if (dx * dx + dy * dy < n.r * n.r) return false;
    }
    const bosluk = { x: k.x - 60, y: k.y - 60, w: w + 120, h: h + 120 };
    for (const q of konanlar) if (kesisir(bosluk, q)) return false;
    return true;
  }

  // 4×3 hücre (kenar payı içinde)
  const cw = (W - 2 * KENAR) / 4, chh = (H - 2 * KENAR) / 3;
  function nokta(hc, w, h) {
    const x0 = KENAR + (hc % 4) * cw, y0 = KENAR + Math.floor(hc / 4) * chh;
    const x = cw > w ? x0 + w / 2 + rng() * (cw - w) : x0 + cw / 2;
    const y = chh > h ? y0 + h / 2 + rng() * (chh - h) : y0 + chh / 2;
    return { x: Math.round(x), y: Math.round(y) };
  }
  const hucreler = karistir([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
  const dolu = new Set();

  // Semboller
  const sembHam = karistir(K.filter((e) => e && e.tur === 'sembol' && e.gorsel));
  const semb = sembHam.filter((e) => modeller.has(e.gorsel)).concat(sembHam.filter((e) => !modeller.has(e.gorsel))).slice(0, 8); // 3B modeli olan önce
  let si = 0;
  for (const hc of hucreler) {
    if (si >= semb.length) break;
    const e = semb[si], olcek = Math.round((1 + rng() * 0.3) * 100) / 100, boy = 110 * olcek;
    const uc = modeller.has(e.gorsel), aci = 15 * Math.floor(rng() * 24), ayna = si % 2 === 1;
    for (let d = 0; d < 400; d++) {
      const p = nokta(hc, boy, boy);
      if (!bosMu(p.x, p.y, boy, boy)) continue;
      let r = null;
      try { r = HaritaYama.ekle(uc ? 'obje3b' : 'sembol', e.gorsel, p.x, p.y, olcek, uc ? { aci, ayna } : { ayna }); } catch (er) { r = null; }
      if (!r) { yasakli.push({ x: p.x, y: p.y, r: 60 }); continue; }
      konanlar.push({ x: p.x - boy / 2, y: p.y - boy / 2, w: boy, h: boy });
      dolu.add(hc);
      if (uc) sonuc.uc++; else sonuc.sembol++;
      si++;
      break;
    }
  }

  // Bordür dizileri (sembolsüz hücreler önce)
  const bord = karistir(K.filter((e) => e && e.tur === 'bordur' && e.gorsel)).slice(0, 3);
  for (const e of bord) {
    for (let d = 0; d < 400; d++) {
      const bos = hucreler.filter((q) => !dolu.has(q)), havuz = bos.length ? bos : hucreler;
      const hc = havuz[Math.floor(rng() * havuz.length)];
      const yatay = rng() < 0.5, pw = yatay ? 100 : 40, ph = yatay ? 40 : 100;
      const m = nokta(hc, yatay ? 400 : 40, yatay ? 40 : 400);
      const parcalar = [];
      for (let i = 0; i < 4; i++) parcalar.push(yatay ? { x: m.x + (i - 1.5) * 100, y: m.y } : { x: m.x, y: m.y + (i - 1.5) * 100 });
      if (!parcalar.every((p) => bosMu(p.x, p.y, pw, ph))) continue;
      let eklenen = 0;
      for (const p of parcalar) {
        let r = null;
        try { r = HaritaYama.ekle('bordur', e.gorsel, p.x, p.y, 1, { aci: yatay ? 0 : 90 }); } catch (er) { r = null; }
        if (!r) { yasakli.push({ x: p.x, y: p.y, r: 40 }); continue; }
        konanlar.push({ x: p.x - pw / 2, y: p.y - ph / 2, w: pw, h: ph });
        eklenen++;
      }
      sonuc.bordur += eklenen;
      if (eklenen) { dolu.add(hc); break; }
    }
  }
  return sonuc;
}

async function ana() {
  const modYolu = process.env.PLAYWRIGHT_MODULE;
  const pw = modYolu ? await import(pathToFileURL(modYolu).href) : await import('playwright');
  const chromium = pw.chromium || (pw.default && pw.default.chromium);
  fs.mkdirSync(YAMA, { recursive: true });
  const sunucu = await sunucuAc();
  const port = sunucu.address().port;
  let tarayici = null, hata = 0;
  const yazilan = [];
  try {
    tarayici = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
    const p = await tarayici.newPage({ viewport: { width: 1280, height: 720 } });
    await p.addInitScript(() => {
      try {
        localStorage.setItem('hayaletAvcilariDil', 'tr');
        localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
        localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
      } catch (e) { /* depolama kapalı */ }
    });
    await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
    p.on('pageerror', (e) => { hata++; console.error('pageerror: ' + (e && e.message)); });
    await p.goto(`http://127.0.0.1:${port}/index.html?duzenle=1`);
    await p.waitForFunction(() => window.HaritaDuzenle && HaritaDuzenle.hazir, null, { timeout: 120000 });
    await bekle(4000);

    let ulkeler = await p.evaluate(() => (typeof BS_KATALOG === 'object' && BS_KATALOG ? Object.keys(BS_KATALOG) : []));
    if (istenenUlkeler) ulkeler = ulkeler.filter((k) => istenenUlkeler.includes(k));
    if (!ulkeler.length) { console.error('Ülke bulunamadı (BS_KATALOG boş?)'); hata++; }

    for (const kod of ulkeler) {
      const anahtar = 'tur-' + kod, dosya = path.join(YAMA, anahtar + '.json');
      if (!zorla && fs.existsSync(dosya)) { console.log(kod + ': atlandı (dosya var, --zorla yok)'); continue; }
      try {
        await p.evaluate((a) => { try { localStorage.removeItem('hyama:' + a); } catch (e) { /* depolama */ } }, anahtar);
        await p.evaluate((a) => {
          const r = HaritaDuzenle.haritaAc(a);
          if (r && typeof r.catch === 'function') r.catch((e) => console.error('haritaAc', e));
        }, anahtar);
        await p.waitForFunction((a) => window.HaritaDuzenle && HaritaDuzenle.hazir && window.HaritaYama
          && typeof haritaYamaAnahtari === 'function' && haritaYamaAnahtari() === a, anahtar, { timeout: 30000 });
        await bekle(1500);
        await p.evaluate(() => HaritaYama.sifirla());
        const s = await p.evaluate(yerlestir, { kod });
        if (s.hata) throw new Error(s.hata);
        const toplam = s.sembol + s.uc + s.bordur;
        console.log(`${kod}: sembol ${s.sembol}, 3b ${s.uc}, bordur ${s.bordur}`);
        if (!toplam) { console.error(kod + ': hiç öğe eklenemedi'); hata++; continue; }
        const y = await p.evaluate(() => HaritaYama.yamaAl());
        if (!y || y.anahtar !== anahtar) throw new Error('yama anahtarı uyuşmuyor');
        fs.writeFileSync(dosya, JSON.stringify(y, null, 2) + '\n');
        yazilan.push(anahtar);
      } catch (e) {
        hata++;
        console.error(kod + ': yazılamadı: ' + (e && e.message));
      }
    }
    if (yazilan.length) listeYaz(listeOku().concat(yazilan));
  } finally {
    if (tarayici) await tarayici.close().catch(() => {});
    await new Promise((r) => sunucu.close(() => r()));
  }
  console.log(`Yazılan: ${yazilan.length}, hata: ${hata}`);
  process.exitCode = hata ? 1 : 0;
}

ana().catch((e) => { console.error(e); process.exitCode = 1; });
