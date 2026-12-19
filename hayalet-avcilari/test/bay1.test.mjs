// BAY1 (11 Aralık 2026): sunucu bayrağı varsayılan AÇIK (oto), oda sürümü 3 / oyuncu sv 4, kural yj >= 3 odada sv >= 4 ister.
//   a) kaynak: index.html varsayılanı oto, game.js ODA_SURUM 3 / OYUNCU_SV 4, kural metni
//   b) bayraksız açılış: ag-sunucu.js ve çekirdek modülleri yüklenir, seçim 'oto'; tek oyunculuda WebSocket açılmaz, oyun hatasız
//   c) ?sunucu=0 ve localStorage "0": ag katmanı hiç yüklenmez, oyun hatasız
//   d) odaEskiMi: yj 2 oda artık eski (yeni istemci katılmaz), yj 3 değil
//   e) oto sırası ping'e değil sabit önceliğe göre (tr > cf > ev): aynı odadaki oyuncular aynı sunucuya gider
// Çalıştırma: node test/bay1.test.mjs (PLAYWRIGHT_MODULE, CHROMIUM ortam değişkenleri)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const WWW = path.join(KOK, 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const CHROMIUM = process.env.CHROMIUM || undefined;
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4', '.ogg': 'audio/ogg', '.glb': 'model/gltf-binary' };

let gecen = 0, basarisiz = 0;
const satirlar = [];
function sonuc(ad, ok, ayrinti = '') {
  if (ok) { gecen++; satirlar.push('✓ ' + ad); } else { basarisiz++; satirlar.push('✗ ' + ad + (ayrinti ? ': ' + ayrinti : '')); }
}

// --- a) kaynak ---
{
  const index = fs.readFileSync(path.join(WWW, 'index.html'), 'utf8');
  const game = fs.readFileSync(path.join(WWW, 'game.js'), 'utf8');
  const kural = fs.readFileSync(path.join(KOK, 'firebase', 'database.rules.json'), 'utf8');
  sonuc('a) index.html: seçim yoksa oto', /if \(secim === null \|\| secim === ""\) secim = "oto";/.test(index));
  sonuc('a) index.html: "0" hâlâ kapatır', index.includes('if (!secim || secim === "0") return;'));
  sonuc('a) game.js: ODA_SURUM 3, OYUNCU_SV 4', /const ODA_SURUM = 3;/.test(game) && /const OYUNCU_SV = 4;/.test(game));
  const gradle = fs.readFileSync(path.join(KOK, 'android', 'app', 'build.gradle'), 'utf8');
  // SYR1 (18 Ara): 3.31.0 (81) — semboller gerçekçi boyda sahnelerde, avcı çevresindeki dikdörtgen, eski görsel yedeği
  sonuc('a) Play: versionCode 81, versionName 3.31.0 (SYR1 sembol sahneleri, BSK1, ESK1)', /versionCode 81\b/.test(gradle) && /versionName '3\.31\.0'/.test(gradle) && /const APP_VERSION = "3\.31\.0";/.test(game));
  sonuc('a) kural: yj >= 3 odada sv >= 4', kural.includes("newData.child('sv').val() >= 4 || (data.parent().parent().child('yj').val() < 3 && newData.child('sv').val() >= 3)"));
}

const istekler = [];
const sunucu = http.createServer((q, r) => {
  const ad = decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html';
  istekler.push(ad);
  const f = path.join(WWW, ad);
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(r);
}).listen(0);
const PORT = sunucu.address().port;

const { chromium } = await import(pathToFileURL(PW).href);
const b = await chromium.launch({ executablePath: CHROMIUM });

async function ac(sorgu, yerel) {
  const hatalar = [], ws = [];
  const p = await b.newPage({ viewport: { width: 1000, height: 600 } });
  p.on('pageerror', (e) => hatalar.push(e.message));
  p.on('websocket', (w) => ws.push(w.url()));
  await p.addInitScript((sunucuDegeri) => {
    localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
    if (sunucuDegeri !== null) localStorage.setItem('hayaletAvcilariSunucu', sunucuDegeri);
  }, yerel === undefined ? null : yerel);
  // dış ağ kapalı: Firebase, reklam ve oyun sunucuları (oto ping'i) istenirse düşer
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick|google-analytics|oyundar\.net|workers\.dev/, (r) => r.abort());
  const bas = istekler.length;
  await p.goto(`http://127.0.0.1:${PORT}/index.html${sorgu}`, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function', null, { timeout: 60000 });
  await p.evaluate(() => {
    window.submitOnlineScore = () => {};
    if (game.running) endGame(false);
    startGame(); game.paused = false; game.player.invuln = 1e9;
  });
  await p.waitForTimeout(3000);
  const durum = await p.evaluate(() => ({
    secim: window.__agSunucuSecim || null,
    ag: typeof window.AgSunucu,
    agDurum: window.AgSunucu ? window.AgSunucu.durum : null,
    kosuyor: !!(game && game.running),
    online: !!(typeof online !== 'undefined' && online.mode),
    eski2: typeof odaEskiMi === 'function' ? odaEskiMi({ yj: 2 }) : null,
    eski3: typeof odaEskiMi === 'function' ? odaEskiMi({ yj: 3 }) : null,
  }));
  const yuklenen = istekler.slice(bas);
  await p.close();
  return { durum, hatalar, ws, yuklenen };
}

try {
  // --- b) bayraksız ---
  const v = await ac('');
  sonuc('b) bayraksız: seçim oto', v.durum.secim === 'oto', String(v.durum.secim));
  sonuc('b) bayraksız: ag-sunucu.js + çekirdek protokol/dünya yüklenir', v.yuklenen.includes('ag-sunucu.js') && v.yuklenen.includes('cekirdek/protokol.js') && v.yuklenen.includes('cekirdek/dunya.js'));
  sonuc('b) bayraksız: AgSunucu tanımlı', v.durum.ag !== 'undefined', v.durum.ag);
  sonuc('b) tek oyunculuda WebSocket açılmaz', v.ws.length === 0 && !v.durum.online, v.ws.join(' '));
  sonuc('b) tek oyunculu oyun çalışır, sayfa hatası yok', v.durum.kosuyor && v.hatalar.length === 0, v.hatalar.slice(0, 3).join(' | '));
  // --- d) oda sürümü ---
  sonuc('d) yj 2 oda eski, yj 3 değil', v.durum.eski2 === true && v.durum.eski3 === false, `${v.durum.eski2}/${v.durum.eski3}`);

  // --- e) oto sırası: ping değil sabit öncelik (tr > cf > ev), ulaşılamayan sona ---
  {
    const p = await b.newPage({ viewport: { width: 1000, height: 600 } });
    const hatalar = [];
    p.on('pageerror', (e) => hatalar.push(e.message));
    await p.addInitScript(() => {
      localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
    });
    await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick|google-analytics|oyundar\.net|workers\.dev/, (r) => r.abort());
    await p.goto(`http://127.0.0.1:${PORT}/index.html`, { waitUntil: 'load' });
    await p.waitForFunction(() => !!(window.AgSunucu && AgSunucu.basla), null, { timeout: 60000 });
    const sec = (gecikme) => p.evaluate((g) => new Promise((coz) => {
      // g: { tr, cf, ev } ms gecikme ya da null (ulaşılamaz)
      window.__wsAdres = [];
      window.WebSocket = function (u) { window.__wsAdres.push(u); this.readyState = 0; this.send = function () {}; this.close = function () {}; };
      window.fetch = function (adres) {
        const ad = /oda-tr/.test(adres) ? 'tr' : /workers\.dev/.test(adres) ? 'cf' : /oda-ev/.test(adres) ? 'ev' : 'x';
        return new Promise((ok, red) => setTimeout(() => (g[ad] === null ? red(new Error('yok')) : ok({})), g[ad] === null ? 5 : g[ad]));
      };
      AgSunucu.dur();
      AgSunucu.basla('BAYODA', 'bay_uid_1');
      const t0 = performance.now();
      const bekle = () => {
        if (window.__wsAdres.length || performance.now() - t0 > 8000) {
          const sira = AgSunucu._k.adaylar.map((a) => a.ad);
          AgSunucu.dur();
          coz({ sira, ws: window.__wsAdres.slice() });
        } else setTimeout(bekle, 20);
      };
      bekle();
    }), gecikme);
    const s1 = await sec({ tr: 60, cf: 10, ev: 5 });
    sonuc('e) oto: tr yavaş olsa da önce tr (sıra tr, cf, ev)', s1.sira.join(',') === 'tr,cf,ev' && /oda-tr/.test(s1.ws[0] || ''), s1.sira.join(',') + ' ' + s1.ws[0]);
    const s2 = await sec({ tr: null, cf: 30, ev: 5 });
    sonuc('e) oto: tr ulaşılamazsa cf, ulaşılamayan sonda (cf, ev, tr)', s2.sira.join(',') === 'cf,ev,tr' && /workers\.dev/.test(s2.ws[0] || ''), s2.sira.join(',') + ' ' + s2.ws[0]);
    sonuc('e) öncelik tablosu: tr 0, cf 1, ev 2, bilinmeyen 9', await p.evaluate(() => [AgSunucu._otoOncelik('tr'), AgSunucu._otoOncelik('cf'), AgSunucu._otoOncelik('ev'), AgSunucu._otoOncelik('ozel')].join(',')) === '0,1,2,9');
    sonuc('e) sayfa hatası yok', hatalar.length === 0, hatalar.slice(0, 3).join(' | '));
    await p.close();
  }

  // --- c) kapatma yolları ---
  const s0 = await ac('?sunucu=0');
  sonuc('c) ?sunucu=0: ag katmanı yüklenmez', !s0.yuklenen.includes('ag-sunucu.js') && s0.durum.ag === 'undefined');
  sonuc('c) ?sunucu=0: oyun çalışır, hata yok', s0.durum.kosuyor && s0.hatalar.length === 0, s0.hatalar.slice(0, 3).join(' | '));
  const y0 = await ac('', '0');
  sonuc('c) localStorage "0": ag katmanı yüklenmez', !y0.yuklenen.includes('ag-sunucu.js') && y0.durum.ag === 'undefined');
  const ytr = await ac('', 'tr');
  sonuc('c) localStorage "tr": seçim korunur', ytr.durum.secim === 'tr', String(ytr.durum.secim));
} finally {
  await b.close();
  sunucu.close();
}

for (const s of satirlar) console.log(s);
console.log(`bay1: ${gecen}/${gecen + basarisiz}`);
if (basarisiz) process.exit(1);
