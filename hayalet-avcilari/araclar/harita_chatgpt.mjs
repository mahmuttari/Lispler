#!/usr/bin/env node
// BS5: Dünya Turu haritasını ChatGPT'nin önerdiği kültürel düzene göre yeniden düzenleyen araç.
// Dereler (su, geçit) ve köprüler olduğu gibi kalır. 'disa' haritanın durumunu, katalogu ve resmini dışa verir;
// 'uygula' ChatGPT'nin döndürdüğü JSON düzeni doğrular, HaritaYama API'siyle uygular, rapor ve sonuç resmi yazar.
// Kullanım:
//   node araclar/harita_chatgpt.mjs disa --ulke TR
//   node araclar/harita_chatgpt.mjs uygula --ulke TR --duzen <dosya.json> [--yaz]
// Ortam: PLAYWRIGHT_MODULE (playwright index.mjs yolu), CHROMIUM (tarayıcı yolu). Çıkış: gorsel/harita-duzen/. Math.random yok.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WWW = path.join(KOK, 'www');
const YAMA = path.join(WWW, 'harita-yama');
const CIKIS = path.join(KOK, 'gorsel', 'harita-duzen');
const ANAHTAR = /^(tur-[A-Z]{2}(-[0-9]+)?|bolum-[0-9]+)$/;
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.webp': 'image/webp', '.glb': 'model/gltf-binary',
  '.m4a': 'audio/mp4', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav',
};

const arg = process.argv.slice(2);
const komut = arg[0];
const deger = (ad) => { const i = arg.indexOf(ad); return i >= 0 && arg[i + 1] ? arg[i + 1] : null; };
const kod = String(deger('--ulke') || '').trim().toUpperCase();
const duzenDosyasi = deger('--duzen');
const yaz = arg.includes('--yaz');
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
const sayi = (v) => typeof v === 'number' && Number.isFinite(v);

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

// Düzen dosyası: düz JSON ya da içinde JSON geçen metin (```json bloğu vb.)
function duzenOku(dosya) {
  const metin = fs.readFileSync(dosya, 'utf8');
  try { return JSON.parse(metin.trim()); } catch { /* ayıkla */ }
  const a = metin.indexOf('{'), b = metin.lastIndexOf('}');
  if (a < 0 || b <= a) throw new Error('düzen dosyasında JSON yok');
  return JSON.parse(metin.slice(a, b + 1));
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

// Sayfada çalışır: nesneler (sabit / değişebilir), dünya boyu, tür bilgisi
function durumTopla() {
  const T = HaritaYama.turler, SABIT = ['su', 'gecit', 'kopru'];
  const adAl = (o) => {
    if (!o || typeof o !== 'object') return '';
    for (const k of ['katalog', 'anahtar', 'gorsel', 'ad', 'kod', 'tur']) if (typeof o[k] === 'string' && o[k]) return o[k];
    return '';
  };
  const sabit = [], degisebilir = [];
  for (const n of HaritaYama.nesneler()) {
    const q = { tur: n.tur, kimlik: n.kimlik, x: Math.round(n.x), y: Math.round(n.y), w: Math.round(n.w), h: Math.round(n.h), kilitli: !!n.kilitli };
    const ad = adAl(n.ref);
    if (ad) q.ad = ad;
    const tt = T[n.tur];
    if (n.kilitli || (tt && tt.kilitli) || SABIT.includes(n.tur)) sabit.push(q); else degisebilir.push(q);
  }
  return {
    worldW: Math.round(game.worldW), worldH: Math.round(game.worldH), sabit, degisebilir,
    turler: Object.keys(T), kilitliTurler: Object.keys(T).filter((k) => T[k] && T[k].kilitli),
  };
}

// Sayfada çalışır: katalog öğeleri (önizleme alınmaz)
function katalogAl(k) {
  const out = [];
  for (const g of HaritaYama.katalog(k) || []) {
    for (const o of (g && g.ogeler) || []) out.push({ grup: g.grup, katalog: o.katalog, ad: o.ad, tur: o.tur });
  }
  return out;
}

async function katalogGetir(p, k) {
  await p.evaluate(katalogAl, k); // BS resimleri tembel istenir; yüklenmeleri beklenir
  await bekle(2500);
  return p.evaluate(katalogAl, k);
}

// Haritanın tamamının resmi: kareler (ölçek 1) ekran görüntüsüyle alınır, sayfadaki bir tuvalde birleştirilir
async function haritaResmi(p, dosya) {
  const { W, H } = await p.evaluate(() => ({ W: game.worldW, H: game.worldH }));
  const TW = 1100, TH = 650, s = Math.min(1, 3000 / W);
  await p.evaluate(({ W, H, s }) => {
    const c = document.createElement('canvas');
    c.width = Math.round(W * s); c.height = Math.round(H * s);
    const x = c.getContext('2d');
    x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height);
    window.__hcTuval = c;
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
        window.__hcTuval.getContext('2d').drawImage(im, tx * s, ty * s, tw * s, th * s);
      }, { url: 'data:image/png;base64,' + buf.toString('base64'), tx, ty, tw, th, s });
    }
  }
  const url = await p.evaluate(({ W, H, s }) => {
    const c = window.__hcTuval, x = c.getContext('2d');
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
    const u = c.toDataURL('image/png');
    window.__hcTuval = null;
    return u;
  }, { W, H, s });
  fs.writeFileSync(dosya, Buffer.from(url.slice(url.indexOf(',') + 1), 'base64'));
}

// ChatGPT düzenini doğrular: uygulanacak işlemler ve atlanan satırlar
function dogrula(duzen, bilgi, katalog) {
  const satirlar = [], islemler = [];
  const sabit = new Set(bilgi.kilitliTurler.concat(['su', 'gecit', 'kopru']));
  const turVar = new Set(bilgi.turler);
  const katVar = new Set(katalog.map((k) => k.tur + '|' + k.katalog));
  const kirpX = (v) => Math.round(Math.max(80, Math.min(bilgi.worldW - 80, v)));
  const kirpY = (v) => Math.round(Math.max(80, Math.min(bilgi.worldH - 80, v)));
  const kimlikGecerli = (v) => (typeof v === 'number' && Number.isInteger(v) && v >= 0) || (typeof v === 'string' && v.length > 0);
  const atla = (islem, satir, sebep) => satirlar.push({ islem, satir, durum: 'atlandi', sebep });
  for (const islem of ['sil', 'tasi', 'ekle']) {
    const dizi = duzen && Array.isArray(duzen[islem]) ? duzen[islem] : [];
    for (const s of dizi) {
      if (!s || typeof s !== 'object') { atla(islem, s, 'geçersiz satır'); continue; }
      if (!turVar.has(s.tur)) { atla(islem, s, 'bilinmeyen tür'); continue; }
      if (sabit.has(s.tur)) { atla(islem, s, 'sabit tür'); continue; }
      if (islem === 'sil') {
        if (['yuva', 'ev', 'sandik'].includes(s.tur)) { atla(islem, s, 'silinemez (yalnız taşınabilir)'); continue; }
        if (!kimlikGecerli(s.kimlik)) { atla(islem, s, 'kimlik yok'); continue; }
        islemler.push({ islem, satir: s, tur: s.tur, kimlik: s.kimlik });
        continue;
      }
      if (!sayi(s.x) || !sayi(s.y)) { atla(islem, s, 'koordinat yok'); continue; }
      const x = kirpX(s.x), y = kirpY(s.y);
      if (islem === 'tasi') {
        if (!kimlikGecerli(s.kimlik)) { atla(islem, s, 'kimlik yok'); continue; }
        islemler.push({ islem, satir: s, tur: s.tur, kimlik: s.kimlik, x, y });
        continue;
      }
      if (typeof s.katalog !== 'string' || !katVar.has(s.tur + '|' + s.katalog)) { atla(islem, s, 'katalogda yok'); continue; }
      const olcek = sayi(s.olcek) ? Math.max(0.4, Math.min(2.5, s.olcek)) : 1;
      const ek = {};
      if (sayi(s.aci)) ek.aci = s.aci;
      if (typeof s.ayna === 'boolean') ek.ayna = s.ayna;
      islemler.push({ islem, satir: s, tur: s.tur, katalog: s.katalog, x, y, olcek, ek });
    }
  }
  return { satirlar, islemler };
}

// Sayfada çalışır: sil → tasi → ekle (sıra doğrulamada kuruldu)
function islemleriUygula(islemler) {
  return islemler.map((i) => {
    HaritaYama.sonRed = '';
    let r = null;
    try {
      if (i.islem === 'sil') r = HaritaYama.sil(i.tur, i.kimlik);
      else if (i.islem === 'tasi') r = HaritaYama.tasi(i.tur, i.kimlik, i.x, i.y);
      else r = HaritaYama.ekle(i.tur, i.katalog, i.x, i.y, i.olcek, i.ek);
    } catch (e) { return { ok: false, red: 'hata: ' + (e && e.message) }; }
    return { ok: !!r, red: r ? '' : (HaritaYama.sonRed || 'bulunamadı ya da reddedildi') };
  });
}

async function ana() {
  if (komut !== 'disa' && komut !== 'uygula') { console.error('Kullanım: disa --ulke TR | uygula --ulke TR --duzen <dosya.json> [--yaz]'); process.exitCode = 1; return; }
  if (!/^[A-Z]{2}$/.test(kod)) { console.error('--ulke XX gerekli'); process.exitCode = 1; return; }
  let duzen = null;
  if (komut === 'uygula') {
    if (!duzenDosyasi) { console.error('--duzen <dosya.json> gerekli'); process.exitCode = 1; return; }
    try { duzen = duzenOku(duzenDosyasi); } catch (e) { console.error('Düzen okunamadı: ' + (e && e.message)); process.exitCode = 1; return; }
  }
  const anahtar = 'tur-' + kod;
  const modYolu = process.env.PLAYWRIGHT_MODULE;
  const pw = modYolu ? await import(pathToFileURL(modYolu).href) : await import('playwright');
  const chromium = pw.chromium || (pw.default && pw.default.chromium);
  fs.mkdirSync(CIKIS, { recursive: true });
  const sunucu = await sunucuAc();
  const port = sunucu.address().port;
  let tarayici = null, hata = 0;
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
    await p.route('**/harita-yama/liste.json', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"anahtarlar":[]}' }));
    p.on('pageerror', (e) => { hata++; console.error('pageerror: ' + (e && e.message)); });
    await p.goto(`http://127.0.0.1:${port}/index.html?duzenle=1`);
    await p.waitForFunction(() => window.HaritaDuzenle && HaritaDuzenle.hazir, null, { timeout: 120000 });
    await bekle(4000);
    // düzenleyici panelleri gizlenir: kamera alanı tüm ekran olur, ekran görüntüsünde yalnız harita kalır
    await p.addStyleTag({ content: '#hd-ust,#hd-sol,#hd-sag,#hd-mini,#hd-zoom,#hd-say-liste{display:none!important}' });

    await haritaAc(p, anahtar);
    if (komut === 'disa') {
      const d = await p.evaluate(durumTopla);
      const katalog = await katalogGetir(p, kod);
      const durum = { ulke: kod, worldW: d.worldW, worldH: d.worldH, sabit: d.sabit, degisebilir: d.degisebilir, katalog };
      fs.writeFileSync(path.join(CIKIS, kod + '-durum.json'), JSON.stringify(durum, null, 2) + '\n');
      await haritaResmi(p, path.join(CIKIS, kod + '-harita.png'));
      console.log(`${kod}: sabit ${d.sabit.length}, değişebilir ${d.degisebilir.length}, katalog ${katalog.length} → ${CIKIS}`);
    } else {
      await p.evaluate(() => HaritaYama.sifirla());
      const d = await p.evaluate(durumTopla);
      const katalog = await katalogGetir(p, kod);
      const { satirlar, islemler } = dogrula(duzen, d, katalog);
      const sonuc = await p.evaluate(islemleriUygula, islemler);
      islemler.forEach((i, n) => {
        const r = sonuc[n] || { ok: false, red: 'sonuç yok' };
        satirlar.push(r.ok ? { islem: i.islem, satir: i.satir, durum: 'uygulandi' } : { islem: i.islem, satir: i.satir, durum: 'reddedildi', sebep: r.red });
      });
      const say = (t) => satirlar.filter((s) => s.durum === t).length;
      const rapor = { ulke: kod, uygulanan: say('uygulandi'), atlanan: say('atlandi'), reddedilen: say('reddedildi'), satirlar };
      fs.writeFileSync(path.join(CIKIS, kod + '-rapor.json'), JSON.stringify(rapor, null, 2) + '\n');
      for (const s of satirlar) if (s.durum !== 'uygulandi') console.log(`${s.durum}: ${s.islem} ${JSON.stringify(s.satir)} (${s.sebep})`);
      console.log(`${kod}: uygulanan ${rapor.uygulanan}, atlanan ${rapor.atlanan}, reddedilen ${rapor.reddedilen}`);
      await haritaResmi(p, path.join(CIKIS, kod + '-sonuc.png'));
      if (yaz) {
        const y = await p.evaluate(() => HaritaYama.yamaAl());
        if (!y || y.anahtar !== anahtar) throw new Error('yama anahtarı uyuşmuyor');
        fs.mkdirSync(YAMA, { recursive: true });
        fs.writeFileSync(path.join(YAMA, anahtar + '.json'), JSON.stringify(y, null, 2) + '\n');
        listeYaz(listeOku().concat([anahtar]));
        console.log(`${kod}: www/harita-yama/${anahtar}.json yazıldı`);
      }
    }
  } catch (e) {
    hata++;
    console.error(kod + ': ' + (e && e.message));
  } finally {
    if (tarayici) await tarayici.close().catch(() => {});
    await new Promise((r) => sunucu.close(() => r()));
  }
  process.exitCode = hata ? 1 : 0;
}

ana().catch((e) => { console.error(e); process.exitCode = 1; });
