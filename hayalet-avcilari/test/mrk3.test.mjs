// Hayalet Avcıları MRK3: Tanzanya (TZ) market binası yeniden üretildi: pembemsi kil yerine beyaz mercan taşı (Zanzibar).
// Kaynak: gorsel/hammarket/MK05b.png (ChatGPT, MK05 hücre 1 yeniden çizim; yalnız hücre 1 dolu). Kesim: www/gorsel/pr-market-TZ.webp.
// Kullanıcı (7 Aralık 2026): "Hepsini yap." (devir notu: "Tanzanya (TZ) binası beyaz mercan yerine pembemsi kil çıktı; ... yalnız onu yeniden üret").
// Çalıştırma: node test/mrk3.test.mjs   (Playwright + Chromium; PLAYWRIGHT_MODULE, CHROMIUM)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const WWW = path.join(KOK, 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const sonuclar = [];
const sina = (ad, ok, ek = '') => sonuclar.push(ok ? `✓ ${ad}` : `✗ ${ad} ${ek}`);

const liste = fs.readFileSync(path.join(WWW, 'gorsel', 'liste.js'), 'utf8');
const m = liste.match(/"pr-market-TZ": \[ (\d+), (\d+) \]/);
sina('liste.js\'te pr-market-TZ boyutu var', !!m);
const webp = fs.readFileSync(path.join(WWW, 'gorsel', 'pr-market-TZ.webp'));
const ham = fs.readFileSync(path.join(KOK, 'gorsel', 'hammarket', 'MK05b.png'));
sina('ham pafta MK05b.png var', ham.length > 10000);

const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
try {
  const p = await b.newPage();
  const r = await p.evaluate(async ({ w64, h64 }) => {
    const ac = (src) => new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ko(new Error('çözülemedi')); i.src = src; });
    const veri = (i, x, y, w, h) => { const c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight; const g = c.getContext('2d'); g.drawImage(i, 0, 0); return g.getImageData(x, y, w, h).data; };
    const tz = await ac('data:image/webp;base64,' + w64);
    const ust = veri(tz, 0, 0, tz.naturalWidth, Math.floor(tz.naturalHeight * 0.45));
    let n = 0, acik = 0, pembe = 0;
    for (let i = 0; i < ust.length; i += 4) {
      if (ust[i + 3] <= 200) continue;
      n++;
      const [r, g, bb] = [ust[i], ust[i + 1], ust[i + 2]];
      if (Math.min(r, g, bb) > 185) acik++;
      if (r - bb > 45 && r > 170) pembe++;
    }
    const pf = await ac('data:image/png;base64,' + h64);
    const doluluk = [];
    for (let s = 0; s < 2; s++) for (let k = 0; k < 3; k++) {
      const d = veri(pf, k * 512, s * 512, 512, 512); let dolu = 0;
      for (let i = 3; i < d.length; i += 16) if (d[i] > 40) dolu++;
      doluluk.push(dolu);
    }
    return { w: tz.naturalWidth, h: tz.naturalHeight, acik: acik / n, pembe: pembe / n, pafta: [pf.naturalWidth, pf.naturalHeight], doluluk };
  }, { w64: webp.toString('base64'), h64: ham.toString('base64') });
  sina('liste.js boyutu dosyayla aynı', m && Number(m[1]) === r.w && Number(m[2]) === r.h, `${m && m.slice(1)} / ${r.w}x${r.h}`);
  sina('en uzun kenar 320 px (öbür marketlerle aynı ölçek)', Math.max(r.w, r.h) === 320, `${r.w}x${r.h}`);
  sina('üst yarı beyaz taş: beyaza yakın piksel ≥ %15 (eski pembe kil %0,2)', r.acik >= 0.15, (100 * r.acik).toFixed(1) + '%');
  sina('üst yarı pembe/turuncu kil değil: ≤ %45 (eski %63)', r.pembe <= 0.45, (100 * r.pembe).toFixed(1) + '%');
  sina('ham pafta 1536x1024, yalnız hücre 1 dolu', r.pafta[0] === 1536 && r.pafta[1] === 1024 && r.doluluk[0] > 1000 && r.doluluk.slice(1).every((d) => d === 0), JSON.stringify(r));
} catch (e) {
  sina('akış yarıda kalmadı', false, String(e && e.message || e));
} finally {
  await b.close();
}
for (const s of sonuclar) console.log(s);
const kalan = sonuclar.filter((s) => s.startsWith('✗'));
console.log(kalan.length ? `${kalan.length} sınama başarısız` : `TAMAM: ${sonuclar.length} sınama`);
process.exit(kalan.length ? 1 : 0);
