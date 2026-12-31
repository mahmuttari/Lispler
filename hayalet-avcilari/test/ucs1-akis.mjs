// UCS1 akış sınaması: gerçek oyun akışında (Dünya Turu, Türkiye bitti -> damga/kart -> uçak) geçiş perdesi. URL ortamdan (UCS_URL).
import { pathToFileURL } from 'node:url';
const { chromium } = await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href);
const URL0 = process.env.UCS_URL || 'https://oyundar.net/hayalet-avcilari/';
const b = await chromium.launch({ executablePath: process.env.CHROMIUM });
const p = await b.newPage({ viewport: { width: 1280, height: 800 }, locale: 'tr-TR' });
const hatalar = []; p.on('pageerror', (e) => hatalar.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') hatalar.push('konsol: ' + m.text()); });
await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); });
if (process.env.UCS_YAVAS) { // telefon gibi yavaş ağ: 4 Mbit/s, 150 ms
  const c = await p.context().newCDPSession(p);
  await c.send('Network.enable');
  await c.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 500000, uploadThroughput: 200000 });
}
const yan = await p.goto(URL0, { waitUntil: 'load', timeout: 180000 });
console.log('index cache-control:', yan.headers()['cache-control'], 'cf-cache:', yan.headers()['cf-cache-status'], 'age:', yan.headers()['age']);
await p.waitForFunction(() => typeof dunyaTuruBaslat === 'function', null, { timeout: 60000 });
console.log('tur-ucus yüklü:', await p.evaluate(() => typeof turUcusHazir === 'function'), 'sw:', await p.evaluate(async () => (navigator.serviceWorker ? (await navigator.serviceWorker.getRegistrations()).length : -1)));
await p.waitForTimeout(3000);
await p.evaluate(() => { try { dunyaTuruBaslat(false); } catch (e) { console.error('baslat ' + e.message); } });
await p.waitForTimeout(4000);
const d0 = await p.evaluate(() => ({ calisiyor: game.running, tur: game.dunyaTuru, level: game.level, ulke: turUlkesi() && turUlkesi().kod, hazir: turUcusHazir(ulkeKodla('TR'), ulkeKodla('UA')), dunya: !!gorsel('tur-dunya'), ucak: !!gorsel('tur-ucak-ust') }));
console.log('oyun:', JSON.stringify(d0));
await p.evaluate(() => turUlkesiBitti());
const iz = [];
for (let i = 0; i < 16; i++) {
  await p.waitForTimeout(500);
  iz.push(await p.evaluate(() => { const g = document.getElementById('tur-gecis'), dm = document.getElementById('tur-damga'); return `${(performance.now() / 1000).toFixed(1)} damga:${dm.classList.contains('active') ? 1 : 0} gecis:${g.classList.contains('active') ? (g.querySelector('.tur-ucus-tuval') ? 'HARITA' : 'ESKI') : 0} lvl:${game.level}`; }));
}
console.log(iz.join('\n'));
console.log('hatalar:', JSON.stringify(hatalar.slice(0, 8)));
await b.close();
