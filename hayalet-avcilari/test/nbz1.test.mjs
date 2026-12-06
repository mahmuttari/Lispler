// Hayalet Avcıları NBZ1: kurucu canlıyken sahte "Host bekleniyor" açılmaz. Oyuncu kayıtlarından (7 Aralık 2026): kurucu durumu değişmeyince
// (sakin an, bölüm geçişi) Firebase olay göndermiyor, istemci 2-8 sn şerit gösteriyordu. Kurucunun kendi kaydındaki lastSeen her
// 100 ms değişir: istemci bunu da canlılık sayar. Çalıştırma: node test/nbz1.test.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const WWW = path.join(KOK, 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4', '.glb': 'model/gltf-binary' };
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;
const sonuclar = [];
function sina(ad, fn) { try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); } }

const gs = fs.readFileSync(path.join(WWW, 'game.js'), 'utf8');
sina('şerit kararı durum ya da kurucu nabzına bakar; kurucu her yazımda lastSeen gönderir', () => {
  assert.ok(/const canli = Math\.max\(online\.sonDurum \|\| 0, online\.kurucuNabiz \|\| 0\)/.test(gs));
  assert.ok(/online\.mode === "host" \|\| simdi - _sonTamKayit > 5000\) \{\s*degisen\.lastSeen/.test(gs));
});

const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  const p = await b.newPage({ viewport: { width: 844, height: 390 } });
  await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof oyuncularDegisti === 'function' && typeof hostBeklemeGostergesi === 'function');
  const r = await p.evaluate(async () => {
    const bekle = (ms) => new Promise((s) => setTimeout(s, ms));
    startGame({}); game.paused = true;
    const BEN = 'BenimUid0000000000000000000a', KUR = 'KurucuUid000000000000000000b';
    online.uid = BEN; online.roomId = 'K7PQ2X'; online.mode = 'client'; online.ayriliyor = false;
    online.cachedRoom = { hostUid: KUR, players: {} };
    const kayit = (ls) => ({ [BEN]: { name: 'A', charKey: 'kinkin', costumeIdx: 0, x: 100, y: 100, lastSeen: 1 }, [KUR]: { name: 'B', charKey: 'kinkin', costumeIdx: 0, x: 200, y: 200, lastSeen: ls } });
    const serit = () => document.getElementById('bekleme').classList.contains('acik');
    const sonuc = {};
    online.sonDurum = performance.now() - 10000; // durum uzun süredir değişmedi (sakin an)
    let ls = 1000, enAz = false;
    for (let i = 0; i < 40; i++) { ls += 100; try { oyuncularDegisti(kayit(ls)); } catch (e) { sonuc.hata = String(e); } hostBeklemeGostergesi(performance.now()); if (serit()) enAz = true; await bekle(100); }
    sonuc.canliyken = enAz;
    // kurucu gerçekten susarsa (arka plan, kopma): lastSeen değişmez → şerit açılır
    for (let i = 0; i < 30; i++) { try { oyuncularDegisti(kayit(ls)); } catch (e) {} hostBeklemeGostergesi(performance.now()); await bekle(100); }
    sonuc.susunca = serit();
    // kurucu geri gelince kapanır
    ls += 100; oyuncularDegisti(kayit(ls)); hostBeklemeGostergesi(performance.now());
    sonuc.donunce = serit();
    online.mode = null; online.roomId = null; game.running = false;
    return sonuc;
  });
  sina('durum değişmese de kurucu kaydı geldikçe şerit açılmaz', () => assert.equal(r.canliyken, false, JSON.stringify(r)));
  sina('kurucu gerçekten susunca şerit açılır, dönünce kapanır', () => { assert.equal(r.susunca, true, JSON.stringify(r)); assert.equal(r.donunce, false); });
} finally { await b.close(); sunucu.close(); }
console.log(sonuclar.join('\n'));
const kalan = sonuclar.filter((s) => s.startsWith('✗')).length;
console.log(kalan ? `\n${kalan} başarısız` : `\n${sonuclar.length}/${sonuclar.length} geçti`);
process.exit(kalan ? 1 : 0);
