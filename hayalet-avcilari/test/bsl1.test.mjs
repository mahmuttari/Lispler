// Hayalet Avcıları BSL1: BAŞLA'ya game.js yüklenmeden dokunulunca "welcomeContinue is not defined" hatası olmaz; dokunuş bekletilir,
// oyun hazır olunca (init sonunda) bir kez çalışır. Hazır olduktan sonraki dokunuş eskisi gibi hemen çalışır.
// Kaynak: Play 3.29.0 tanı kaydı ("welcomeContinue is not defined", BAŞLA'ya game.js yüklenmeden dokunma). Kullanıcı (7 Aralık 2026): "Hepsini yap."
// Çalıştırma: node test/bsl1.test.mjs   (Playwright + Chromium; PLAYWRIGHT_MODULE, CHROMIUM)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.m4a': 'audio/mp4' };
let gecikmeMs = 0; // game.js yanıtını geciktir (yavaş ağ benzetimi)
const sunucu = http.createServer((q, r) => {
  const yol = decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html';
  const f = path.join(WWW, yol);
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  const gonder = () => { r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); };
  if (yol === 'game.js' && gecikmeMs > 0) setTimeout(gonder, gecikmeMs); else gonder();
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;
const sonuclar = [];
const sina = (ad, ok, ek = '') => sonuclar.push(ok ? `✓ ${ad}` : `✗ ${ad} ${ek}`);

const html = fs.readFileSync(path.join(WWW, 'index.html'), 'utf8');
sina('BAŞLA düğmesi baslaTikla() çağırır (welcomeContinue doğrudan çağrılmaz)', /id="btn-basla"[^>]*onclick="baslaTikla\(\)"/.test(html) && !/onclick="welcomeContinue\(\)"/.test(html));
sina('baslaTikla game.js\'ten önce (head içinde) tanımlı', html.indexOf('function baslaTikla') > 0 && html.indexOf('function baslaTikla') < html.indexOf('src="game.js"'));

const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
async function sayfaAc() {
  const p = await b.newPage({ viewport: { width: 375, height: 812 }, hasTouch: true });
  const hatalar = [];
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(() => {
    localStorage.setItem('hayaletAvcilariDil', 'tr');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  return { p, hatalar };
}
const aktifEkran = (p) => p.evaluate(() => (document.querySelector('.screen.active') || {}).id || '');

try {
  // 1) game.js 2,5 sn gecikirken BAŞLA'ya bas (yeni oyuncu: isim yok → hesap ekranı beklenir)
  gecikmeMs = 2500;
  const { p, hatalar } = await sayfaAc();
  await p.goto(adres, { waitUntil: 'commit' });
  await p.waitForSelector('#btn-basla', { state: 'visible', timeout: 15000 });
  const once = await p.evaluate(() => ({ wc: typeof welcomeContinue, hazir: document.readyState }));
  sina('dokunuş anında game.js henüz yüklenmemiş (welcomeContinue tanımsız)', once.wc === 'undefined', JSON.stringify(once));
  await p.click('#btn-basla');
  sina('erken dokunuş bekletildi (__baslaBekliyor)', await p.evaluate(() => window.__baslaBekliyor === true));
  await p.waitForFunction(() => typeof showScreen === 'function', null, { timeout: 30000 });
  await p.waitForFunction(() => document.readyState === 'complete', null, { timeout: 30000 });
  await p.waitForTimeout(400);
  sina('"welcomeContinue is not defined" hatası yok', !hatalar.some((h) => /welcomeContinue/.test(h)), hatalar.join(' | '));
  const ekran1 = await aktifEkran(p);
  sina('oyun hazır olunca bekleyen dokunuş bir kez çalıştı (isimsiz → hesap ekranı)', ekran1 === 'screen-name', ekran1);
  sina('bekleme bayrağı temizlendi', await p.evaluate(() => window.__baslaBekliyor === false));
  await p.close();

  // 2) Gecikme yok, oyun hazır: dokunuş hemen çalışır (eskisi gibi)
  gecikmeMs = 0;
  const s2 = await sayfaAc();
  await s2.p.goto(adres, { waitUntil: 'load' });
  await s2.p.waitForFunction(() => typeof showScreen === 'function');
  await s2.p.evaluate(() => { save.playerName = ''; showScreen('screen-welcome'); });
  await s2.p.click('#btn-basla');
  await s2.p.waitForTimeout(200);
  sina('hazır oyunda BAŞLA hemen hesap ekranını açar', (await aktifEkran(s2.p)) === 'screen-name', await aktifEkran(s2.p));
  await s2.p.evaluate(() => { save.playerName = 'Avci'; showScreen('screen-welcome'); });
  await s2.p.click('#btn-basla');
  await s2.p.waitForTimeout(300);
  const ekran2 = await aktifEkran(s2.p);
  sina('isimli oyuncuda BAŞLA menüye gider', ekran2 !== 'screen-welcome' && ekran2 !== 'screen-name', ekran2);
  sina('ikinci sayfada sayfa hatası yok', s2.hatalar.length === 0, s2.hatalar.join(' | '));
  await s2.p.close();
} catch (e) {
  sina('akış yarıda kalmadı', false, String(e && e.message || e));
} finally {
  await b.close();
  sunucu.close();
}

for (const s of sonuclar) console.log(s);
const kalan = sonuclar.filter((s) => s.startsWith('✗'));
console.log(kalan.length ? `${kalan.length} sınama başarısız` : `TAMAM: ${sonuclar.length} sınama`);
process.exit(kalan.length ? 1 : 0);
