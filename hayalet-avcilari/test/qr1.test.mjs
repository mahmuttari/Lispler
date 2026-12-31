// QR1: lobide oda kodunun yanında karekod; ?oda=KOD ile açılışta odaya katılma. Çalıştırma: node test/qr1.test.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WWW = process.env.WWW || path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.m4a': 'audio/mp4' };
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
const sonuc = []; let hata = 0;
const sina = (ad, kosul, ek = '') => { if (kosul) sonuc.push('✓ ' + ad); else { hata++; sonuc.push('✗ ' + ad + ' ' + ek); } };
try {
  // 1) Karekod çizimi ve adresi
  let p = await b.newPage({ viewport: { width: 390, height: 780 } });
  const hatalar = []; p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(() => localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'));
  await p.route(/gstatic\.com|googleapis|firebase/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  const r1 = await p.evaluate(async () => {
    showScreen('screen-lobby');
    await karekodGuncelle('ABC123');
    const kap = document.getElementById('lobby-karekod');
    const svg = kap.querySelector('svg');
    const kutu = kap.getBoundingClientRect();
    const adr = karekodAdres('ABC123');
    // aynı metnin yeniden üretilmiş karekodu ile birebir aynı mı
    const d = document.createElement('div'); d.innerHTML = karekodSvg(adr); const ayni = kap.innerHTML === d.innerHTML;
    karekodBuyut(); await new Promise((r) => setTimeout(r, 300));
    const buyuk = kap.getBoundingClientRect().width;
    await karekodGuncelle('');
    return { svg: !!svg, w: kutu.width, adr, ayni, buyuk, gizli: kap.style.display === 'none' };
  });
  sina('karekod SVG olarak çizildi', r1.svg);
  sina('karekod adresi web sürümü ?oda=KOD', r1.adr === 'https://oyundar.net/hayalet-avcilari/?oda=ABC123', r1.adr);
  sina('karekod içeriği adresle birebir', r1.ayni);
  sina('dokununca büyür', r1.buyuk > r1.w * 2, `${r1.w}→${r1.buyuk}`);
  sina('kodsuz odada karekod gizli', r1.gizli);
  sina('sayfa hatası yok', hatalar.length === 0, hatalar.join(' | '));
  await p.close();

  // 2) ?oda=KOD, avcı adı yok: kod kutuya yazılır, adres temizlenir
  p = await b.newPage({ viewport: { width: 390, height: 780 } });
  await p.addInitScript(() => localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'));
  await p.route(/gstatic\.com|googleapis|firebase/, (r) => r.abort());
  await p.goto(adres + '?oda=xyz789', { waitUntil: 'load' });
  await p.waitForTimeout(2000);
  const r2 = await p.evaluate(() => ({ deger: document.getElementById('room-code-input').value, ara: location.search }));
  sina('adsız: kod Kodla Katıl kutusunda', r2.deger === 'XYZ789', r2.deger);
  sina('adres çubuğundan ?oda silindi', r2.ara === '', r2.ara);
  await p.close();

  // 3) ?oda=KOD, avcı adı var: joinRoom çağrılır
  p = await b.newPage({ viewport: { width: 390, height: 780 } });
  await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); window.__katil = []; });
  await p.route(/gstatic\.com|googleapis|firebase/, (r) => r.abort());
  await p.goto(adres + '?oda=QWE456', { waitUntil: 'load' });
  await p.evaluate(() => { save.playerName = 'Deneme'; window.joinRoom = (k) => window.__katil.push(k); });
  await p.waitForTimeout(2000);
  const r3 = await p.evaluate(() => window.__katil);
  sina('adlı: odaya doğrudan katılır', r3.length === 1 && r3[0] === 'QWE456', JSON.stringify(r3));
  await p.close();
} finally { await b.close(); sunucu.close(); }
console.log(sonuc.join('\n'));
console.log(hata ? `QR1: ${hata} hata` : `QR1: ${sonuc.length}/${sonuc.length} geçti`);
process.exit(hata ? 1 : 0);
