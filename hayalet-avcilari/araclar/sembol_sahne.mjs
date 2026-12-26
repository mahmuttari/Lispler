#!/usr/bin/env node
// SYR1: ChatGPT'nin sembol sahne düzenini (gorsel/sembol-yer/yanit-1.txt) haritalara uygular.
// Her ülkede eski sembol/obje3b'ler silinir; her sahne, "yer" sembolünün eski konumuna taşıyıcı(lar) + üstünde/yanında
// gerçekçi boylu sembollerle kurulur. Kod yer aramaz: konum ChatGPT'nin seçtiği sembolden, dizilim taşıyıcı yüzeyinden gelir.
// Kullanım: node araclar/sembol_sahne.mjs --ulke PL[,TR,...|hepsi] [--yaz] [--yakin]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { sunucuAc, sayfaAc, mevcutAc, haritaResmi, denetle, listeOku, listeYaz, jsonYaz } from './harita_gpt.mjs';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const YER = path.join(KOK, 'gorsel', 'sembol-yer');
const YAMA = path.join(KOK, 'www', 'harita-yama');
const arg = process.argv.slice(2);
const deger = (ad) => { const i = arg.indexOf(ad); return i >= 0 && arg[i + 1] ? arg[i + 1] : null; };
const yaz = arg.includes('--yaz');
const yakin = arg.includes('--yakin');
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));

// İklim: tropik → 3 (hasır), sıcak/Akdeniz → kameriye 2 + tezgâh 1, ılıman → kameriye 1 + tezgâh 2
const TROPIK = ['AO', 'BD', 'BR', 'CD', 'CI', 'CO', 'GH', 'ID', 'IN', 'KE', 'MG', 'MM', 'MY', 'NG', 'PH', 'TH', 'VN', 'TZ', 'ET', 'PE', 'VE', 'LK', 'CM', 'SN', 'UG', 'MZ'];
const SICAK = ['TR', 'ES', 'IT', 'GR', 'MA', 'DZ', 'EG', 'IQ', 'IR', 'MX', 'AR', 'SA', 'TN', 'PK', 'AF', 'IL', 'SY', 'PT', 'AU', 'ZA', 'CL', 'SD', 'YE', 'UZ'];
function cesit(kod) {
  if (TROPIK.includes(kod)) return { kameriye: 3, tezgah: 3 };
  if (SICAK.includes(kod)) return { kameriye: 2, tezgah: 1 };
  return { kameriye: 1, tezgah: 2 };
}

// Sayfada çalışır
function sahneKur(a) {
  const TAS_H = { kameriye: 118, tezgah: 100, bank: 46 };
  // yüzey: üstten oran (s), x aralığı (genişliğe oran)
  const YUZEY = {
    'tas-kameriye-1': { s: 0.667, x0: 0.28, x1: 0.66 }, 'tas-kameriye-2': { s: 0.63, x0: 0.25, x1: 0.69 }, 'tas-kameriye-3': { s: 0.64, x0: 0.27, x1: 0.70 },
    'tas-tezgah-1': { s: 0.61, x0: 0.08, x1: 0.92 }, 'tas-tezgah-2': { s: 0.61, x0: 0.08, x1: 0.92 }, 'tas-tezgah-3': { s: 0.61, x0: 0.08, x1: 0.92 },
    'tas-bank-1': { s: 0.57, x0: 0.15, x1: 0.92 },
  };
  const oran = (g) => {
    const L = GORSEL_LISTESI[g === 'tas-bank-1' ? 'donati-bank' : g];
    return L && L[0] > 0 ? L[0] / L[1] : 1;
  };
  const { kod, sahneler, turu, cesit } = a;
  const desen = new RegExp('^semb-' + kod + '-[0-9]+$');
  const adAl = (o) => (o && (o.katalog || o.gorsel || o.anahtar)) || '';
  const eski = {}, silinecek = [];
  for (const n of HaritaYama.nesneler()) {
    if (n.tur !== 'sembol' && n.tur !== 'obje3b' && n.tur !== 'tasiyici') continue;
    const ad = adAl(n.ref);
    if (n.tur === 'tasiyici' || desen.test(ad)) {
      silinecek.push({ tur: n.tur, kimlik: n.kimlik });
      if (n.tur !== 'tasiyici' && !eski[ad]) eski[ad] = { x: n.x, y: n.y, w: n.w, h: n.h };
    }
  }
  let silinen = 0;
  for (const s of silinecek) { try { if (HaritaYama.sil(s.tur, s.kimlik)) silinen++; } catch (e) { /* silinemedi */ } }
  const red = [], konan = [], sahneKutu = [];
  const ekle = (tur, k, x, y, ek, not) => {
    let r = null;
    try { r = HaritaYama.ekle(tur, k, Math.round(x), Math.round(y), 1, ek || {}); } catch (e) { r = null; }
    if (!r) red.push({ k, tur, not, neden: HaritaYama.sonRed || 'ekle reddetti' });
    else konan.push({ k, tur, x: Math.round(x), y: Math.round(y), boy: ek && ek.boy, yuk: ek && ek.yuk || 0 });
    return r;
  };
  for (const sh of sahneler) {
    // yer düzeltmesi (ChatGPT): "PL-06" (başka boş eski yer) ya da { yer, dx, dy } (yerden kaydırma, px)
    const yd = (a.yerDuzelt || {})[sh.yer];
    const yk = typeof yd === 'string' ? yd : (yd && yd.yer) || sh.yer;
    const P0 = eski['semb-' + yk];
    let P = P0 && yd && typeof yd === 'object' ? Object.assign({}, P0, { x: P0.x + (+yd.dx || 0), y: P0.y + (+yd.dy || 0) }) : P0;
    // mutlak yer: { x, y } = sahne tabanının ortası (ChatGPT yakın plan resimden seçti)
    if (yd && typeof yd === 'object' && typeof yd.x === 'number' && typeof yd.y === 'number' && !yd.yer) P = { x: yd.x, y: yd.y, w: 0, h: 0 };
    if (!P) { red.push({ k: sh.yer, not: 'sahne yeri', neden: 'yer sembolü haritada yok' }); continue; }
    const taban = P.y + P.h / 2, GAP = 14;
    const tas = (Array.isArray(sh.tasiyicilar) ? sh.tasiyicilar : []).slice(0, 2).map((t) => {
      const g = t === 'bank' ? 'tas-bank-1' : 'tas-' + t + '-' + cesit[t];
      const h = TAS_H[t] || 100;
      return { t, g, h, w: h * oran(g), y: YUZEY[g] };
    });
    const zemin = sh.ogeler.filter((o) => o.uzerinde === 'zemin');
    const zw = zemin.reduce((t, o) => t + Math.max(16, o.boy * 0.9) + 8, 0);
    let top = tas.reduce((t, s) => t + s.w, 0) + GAP * Math.max(0, tas.length - 1) + (zemin.length && tas.length ? GAP : 0) + zw;
    let x = P.x - top / 2;
    for (const s of tas) {
      s.x0 = x; s.cx = x + s.w / 2; x += s.w + GAP;
      ekle('tasiyici', s.g, s.cx, taban - s.h / 2, {}, sh.yer);
    }
    // taşıyıcı üstündekiler: yüzey boyunca eşit aralık
    for (const s of tas) {
      const ust = sh.ogeler.filter((o) => o.uzerinde === s.t);
      const yuk = Math.round((1 - s.y.s) * s.h);
      ust.forEach((o, i) => {
        const ox = s.x0 + s.w * (s.y.x0 + (s.y.x1 - s.y.x0) * (i + 0.5) / ust.length);
        ekle(turu['semb-' + o.k] || 'sembol', 'semb-' + o.k, ox, taban + 1 - o.boy / 2, { boy: o.boy, yuk }, sh.yer + ' ' + s.t);
      });
    }
    // asılı: kameriyenin sol direğine yakın, kirişten sarkar
    const kam = tas.find((s) => s.t === 'kameriye');
    sh.ogeler.filter((o) => o.uzerinde === 'duvar').forEach((o, i) => {
      if (!kam) { red.push({ k: o.k, not: sh.yer, neden: 'duvar ama sahnede kameriye yok' }); return; }
      const yuk = Math.max(0, Math.round(0.66 * kam.h - o.boy));
      const ox = kam.x0 + kam.w * (i % 2 ? 0.82 : 0.18);
      ekle(turu['semb-' + o.k] || 'sembol', 'semb-' + o.k, ox, taban + 2 - o.boy / 2, { boy: o.boy, yuk }, sh.yer + ' duvar');
    });
    // yerdekiler: taşıyıcıların sağında yan yana
    if (tas.length && zemin.length) x += 0; else if (!tas.length) x = P.x - zw / 2;
    for (const o of zemin) {
      const w = Math.max(16, o.boy * 0.9);
      ekle(turu['semb-' + o.k] || 'sembol', 'semb-' + o.k, x + w / 2, taban - o.boy / 2, { boy: o.boy }, sh.yer + ' zemin');
      x += w + 8;
    }
    sahneKutu.push({ yer: sh.yer, x: Math.round(P.x), y: Math.round(taban - 60), w: Math.round(top) });
  }
  return { silinen, eskiSay: Object.keys(eski).length, konan, red, sahneKutu };
}

// Sayfada çalışır: sahne öğesinin (taşıyıcı ya da yerdeki sembol) görüntüsü başka bir katı nesneyle %12'den fazla örtüşüyor mu
function ortusme(kod) {
  const KATI = ['duvar', 'yapi', 'yuva', 'donati', 'canli', 'sandik', 'ev', 'cali', 'sembol', 'obje3b', 'tasiyici', 'tak', 'arena', 'dogus', 'kopru', 'gecit'];
  const desen = new RegExp('^(semb-' + kod + '-[0-9]+|tas-[a-z]+-[0-9]+)$');
  const adAl = (o) => (o && (o.katalog || o.gorsel || o.anahtar || o.ad)) || '';
  const N = HaritaYama.nesneler().filter((n) => KATI.includes(n.tur)).map((n) => ({ tur: n.tur, ad: adAl(n.ref), yuk: (n.ref && n.ref.yuk) || 0, x0: n.x - n.w / 2, x1: n.x + n.w / 2, y0: n.y - n.h / 2, y1: n.y + n.h / 2, x: n.x, y: n.y }));
  const biz = N.filter((n) => desen.test(n.ad) && !(n.yuk > 0)), diger = N.filter((n) => !desen.test(n.ad));
  const out = [];
  // bölge geçidi duvarı (dikey bant, kuleli): sahne öğesi ±50 px'ten yakın olmasın (görüntüde duvar önüne biner)
  const d = game._yolculukDuzen;
  for (const z of (d && Array.isArray(d.zones) ? d.zones : [])) {
    const sol = z && (z.gecitSol != null ? z.gecitSol : z.gate && z.gate.x0), sag = z && (z.gecitSag != null ? z.gecitSag : z.gate && z.gate.x1);
    if (typeof sol !== 'number' || typeof sag !== 'number') continue;
    for (const p of N.filter((n) => desen.test(n.ad))) if (p.x0 < sag + 50 && p.x1 > sol - 50) out.push({ kural: 'gecit-yakin', ad: p.ad, x: Math.round(p.x), y: Math.round(p.y), ayrinti: 'bölge geçidi ' + Math.round(sol) + '-' + Math.round(sag) });
  }
  for (const p of biz) {
    const A = (p.x1 - p.x0) * (p.y1 - p.y0);
    for (const q of diger) {
      const w = Math.min(p.x1, q.x1) - Math.max(p.x0, q.x0), h = Math.min(p.y1, q.y1) - Math.max(p.y0, q.y0);
      if (w <= 0 || h <= 0) continue;
      const r = w * h / Math.min(A, (q.x1 - q.x0) * (q.y1 - q.y0));
      if (r > 0.12) out.push({ kural: 'ortusme', ad: p.ad, x: Math.round(p.x), y: Math.round(p.y), ayrinti: q.tur + ' ' + (q.ad || '') + ' @' + Math.round(q.x) + ',' + Math.round(q.y) + ' ile %' + Math.round(r * 100) });
    }
  }
  return out;
}

async function yakinResim(p, kutu, dosya) {
  await p.evaluate((k) => { HaritaDuzenle.kamera.ortala(k.x, k.y, 3); HaritaDuzenle.yenidenCiz(); }, kutu);
  await bekle(600);
  const k = await p.evaluate(() => ({ x: HaritaDuzenle.kamera.x, y: HaritaDuzenle.kamera.y, z: HaritaDuzenle.kamera.z }));
  const w = Math.max(360, kutu.w + 160) * k.z, h = 260 * k.z;
  const cx = (kutu.x - k.x) * k.z, cy = (kutu.y - k.y) * k.z;
  const clip = { x: Math.max(0, cx - w / 2), y: Math.max(0, cy - h / 2), width: Math.min(1280, w), height: Math.min(720, h) };
  clip.width = Math.min(clip.width, 1280 - clip.x); clip.height = Math.min(clip.height, 720 - clip.y);
  await p.screenshot({ path: dosya, clip });
}

// Sahne çevresinin yakın planı (dünya 1100x640 px, zoom 1) + 100 px ızgara ve dünya koordinatı etiketleri
async function alanResmi(p, cx, cy, dosya) {
  const TW = 1100, TH = 640;
  await p.evaluate(({ cx, cy }) => { HaritaDuzenle.kamera.ortala(cx, cy, 1); HaritaDuzenle.yenidenCiz(); }, { cx, cy });
  await bekle(700);
  const k = await p.evaluate(() => ({ x: HaritaDuzenle.kamera.x, y: HaritaDuzenle.kamera.y, z: HaritaDuzenle.kamera.z, W: game.worldW, H: game.worldH }));
  const x0 = Math.max(k.x, Math.min(cx - TW / 2, k.x + 1280 - TW)), y0 = Math.max(k.y, Math.min(cy - TH / 2, k.y + 720 - TH));
  const buf = await p.screenshot({ clip: { x: (x0 - k.x) * k.z, y: (y0 - k.y) * k.z, width: TW * k.z, height: TH * k.z } });
  const url = await p.evaluate(async ({ u, x0, y0, TW, TH }) => {
    const im = new Image();
    await new Promise((r, j) => { im.onload = r; im.onerror = j; im.src = u; });
    const c = document.createElement('canvas'); c.width = TW; c.height = TH;
    const x = c.getContext('2d');
    x.drawImage(im, 0, 0, TW, TH);
    x.font = 'bold 12px sans-serif'; x.lineWidth = 1;
    const yazi = (t, px, py) => { x.strokeStyle = 'rgba(0,0,0,.9)'; x.lineWidth = 3; x.strokeText(t, px, py); x.fillStyle = '#fff'; x.fillText(t, px, py); x.lineWidth = 1; };
    for (let v = Math.ceil(x0 / 100) * 100; v < x0 + TW; v += 100) {
      x.strokeStyle = 'rgba(255,255,255,.5)'; x.beginPath(); x.moveTo(v - x0 + 0.5, 0); x.lineTo(v - x0 + 0.5, TH); x.stroke();
      yazi('x' + v, v - x0 + 2, 12);
    }
    for (let v = Math.ceil(y0 / 100) * 100; v < y0 + TH; v += 100) {
      x.strokeStyle = 'rgba(255,255,255,.5)'; x.beginPath(); x.moveTo(0, v - y0 + 0.5); x.lineTo(TW, v - y0 + 0.5); x.stroke();
      yazi('y' + v, 2, v - y0 - 2);
    }
    // bölge geçidi bandı (±60 px): kırmızı, sahne buraya konmaz
    const d = game._yolculukDuzen;
    for (const z of (d && Array.isArray(d.zones) ? d.zones : [])) {
      const sol = z && (z.gecitSol != null ? z.gecitSol : z.gate && z.gate.x0), sag = z && (z.gecitSag != null ? z.gecitSag : z.gate && z.gate.x1);
      if (typeof sol !== 'number' || typeof sag !== 'number' || sag + 60 < x0 || sol - 60 > x0 + TW) continue;
      x.fillStyle = 'rgba(255,0,0,.28)'; x.fillRect(sol - 60 - x0, 0, sag - sol + 120, TH);
      yazi('YASAK (geçit)', Math.max(4, sol - x0), TH / 2);
    }
    return c.toDataURL('image/png');
  }, { u: 'data:image/png;base64,' + buf.toString('base64'), x0, y0, TW, TH });
  fs.writeFileSync(dosya, Buffer.from(url.slice(url.indexOf(',') + 1), 'base64'));
  return { x0: Math.round(x0), y0: Math.round(y0), x1: Math.round(x0 + TW), y1: Math.round(y0 + TH) };
}

async function ana() {
  const yanit = JSON.parse(fs.readFileSync(path.join(YER, 'yanit-1.txt'), 'utf8')).ulkeler;
  const yerlesik = JSON.parse(fs.readFileSync(path.join(YER, 'yerlesik.json'), 'utf8'));
  const ydDosya = path.join(YER, 'yer-duzelt.json');
  const yerDuzelt = fs.existsSync(ydDosya) ? JSON.parse(fs.readFileSync(ydDosya, 'utf8')) : {};
  const u = deger('--ulke');
  if (!u) { console.error('--ulke PL[,TR|hepsi] gerekli'); process.exitCode = 1; return; }
  const ulkeler = u === 'hepsi' ? Object.keys(yanit).sort() : u.split(',').map((s) => s.trim().toUpperCase());
  const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ? 'file:///' + process.env.PLAYWRIGHT_MODULE.replace(/^\/+/, '') : 'playwright');
  const sunucu = await sunucuAc();
  const port = sunucu.address().port;
  const tarayici = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
  const ozet = [];
  try {
    const p = await sayfaAc(tarayici, port);
    for (const kod of ulkeler) {
      const sahneler = yanit[kod];
      if (!Array.isArray(sahneler)) { console.log(kod + ': yanıtta yok'); continue; }
      const turu = {};
      for (const o of yerlesik[kod] || []) turu[o.k] = o.tur;
      await mevcutAc(p, kod);
      const s = await p.evaluate(sahneKur, { kod, sahneler, turu, cesit: cesit(kod), yerDuzelt: yerDuzelt[kod] || {} });
      await bekle(800);
      const dn = await p.evaluate(denetle, { kod });
      // yolsuz-ana-bina (HB5) yapılar içindir; gerçekçi boylu sembol sahnesi (ağaç, tekne dahil) yola bağlanmak zorunda değil
      const ilgili = dn.bulgular.filter((b) => (['sembol', 'obje3b', 'tasiyici'].includes(b.tur) || /semb-|tas-/.test(b.ayrinti || '')) && b.kural !== 'yolsuz-ana-bina');
      for (const o of await p.evaluate(ortusme, kod)) ilgili.push(o);
      const rapor = { ulke: kod, cesit: cesit(kod), silinen: s.silinen, konan: s.konan.length, red: s.red, bulgu: ilgili, tumBulgu: dn.bulgular.length, kurallar: dn.ozet.kurallar, sahneKutu: s.sahneKutu, konanlar: s.konan };
      jsonYaz(path.join(YER, kod + '-rapor.json'), rapor);
      if (yakin) {
        let i = 0;
        for (const k of s.sahneKutu) await yakinResim(p, k, path.join(YER, kod + '-sahne-' + (++i) + '-' + k.yer + '.png'));
      }
      if (arg.includes('--alan') && (ilgili.length || s.red.length)) {
        const sorunlu = new Map();
        for (const b of ilgili) {
          let en = null, ed = Infinity;
          for (const k of s.sahneKutu) { const dd = Math.hypot(k.x - b.x, k.y + 60 - b.y); if (dd < ed) { ed = dd; en = k; } }
          if (en) sorunlu.set(en.yer, en);
        }
        for (const r of s.red) { const k = s.sahneKutu.find((q) => q.yer === (r.not || '').split(' ')[0]); if (k) sorunlu.set(k.yer, k); }
        rapor.alan = {};
        for (const [yer, k] of sorunlu) rapor.alan[yer] = await alanResmi(p, k.x, k.y + 60, path.join(YER, 'alan-' + kod + '-' + yer + '.png'));
        jsonYaz(path.join(YER, kod + '-rapor.json'), rapor);
      }
      if (arg.includes('--resim')) await haritaResmi(p, path.join(YER, kod + '-sonuc.png'), true);
      let not = '';
      if (yaz && !s.red.length) {
        const y = await p.evaluate(() => HaritaYama.yamaAl());
        if (!y || y.anahtar !== 'tur-' + kod) throw new Error(kod + ': yama anahtarı uyuşmuyor');
        jsonYaz(path.join(YAMA, 'tur-' + kod + '.json'), y);
        listeYaz(listeOku().concat(['tur-' + kod]));
        not = ', yazıldı';
      } else if (yaz) not = ', red var: YAZILMADI';
      const satir = `${kod}: silinen ${s.silinen}, konan ${s.konan.length}, red ${s.red.length}, sembol bulgusu ${ilgili.length} (toplam bulgu ${dn.bulgular.length})${not}`;
      console.log(satir);
      ozet.push({ kod, konan: s.konan.length, red: s.red.length, bulgu: ilgili.length });
    }
    await p.close();
  } finally {
    await tarayici.close();
    sunucu.close();
  }
  if (ulkeler.length > 1) jsonYaz(path.join(YER, 'ozet.json'), ozet);
}

ana().catch((e) => { console.error(e); process.exitCode = 1; });
