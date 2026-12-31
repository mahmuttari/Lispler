// Hayalet Avcıları — SUR-UYUM: oda/oyuncu sürüm kapısı (ODA_SURUM 4, OYUNCU_SV 5), daha yeni sürüm odasına girilmemesi
// ve web'de bayat sekme yenileme şeridi. Kullanıcı: "online oyunda herkes ışınlanıyor".
// Altyapı nara1.test.mjs ile aynıdır. Çalıştırma: node test/sur-uyum.test.mjs   (Playwright + Chromium gerekir)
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
const sonuclar = [];
let basarisiz = 0;
function sina(ad, fn) {
  try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { basarisiz++; sonuclar.push(`✗ ${ad}: ${String(e.message).split('\n')[0]}`); }
}
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const hatalar = [];
const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true });
const p = await ctx.newPage();
p.on('pageerror', (e) => hatalar.push(e.stack || e.message));
await p.addInitScript(() => {
  localStorage.setItem('hayaletAvcilariDil', 'tr');
  localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
  localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
});
await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
await p.goto(adres, { waitUntil: 'load' });
await p.waitForFunction(() => typeof odaYeniMi === 'function' && typeof odaEskiMi === 'function' && typeof joinRoom === 'function'
  && typeof surUyumDenetle === 'function' && typeof surUyumSeritGoster === 'function' && typeof surUyumSifirla === 'function', null, { timeout: 60000 });
await p.waitForTimeout(500); // açılıştaki denetim bitsin

const a = await p.evaluate(() => ({
  oda: ODA_SURUM, sv: OYUNCU_SV,
  eski3: odaEskiMi({ yj: 4 }), yeni5: odaYeniMi({ yj: 6 }), eskiTur: odaEskiMi({ yj: 6, tur: 1 }), ayniTur: odaEskiMi({ yj: 7, tur: 1 }),
  eski4: odaEskiMi({ yj: 5 }), yeni4: odaYeniMi({ yj: 5 }),
}));

const c = await p.evaluate(async () => {
  const yaz = { put: 0, patch: 0, post: 0, remove: 0 };
  const asil = { get: rtdb.get, put: rtdb.put, patch: rtdb.patch, post: rtdb.post, remove: rtdb.remove };
  const asilK = window.onlineKimlik, asilS = window.sunucuSaatiniDinle;
  const asilAd = save.playerName;
  let hata = null;
  try {
    surUyumSifirla();
    rtdb.get = async () => ({ name: 'Yeni', hostUid: 'h_sinama', hostName: 'H', status: 'lobby', maxPlayers: 6, createdAt: 1, lastSeen: 1, players: { h_sinama: { name: 'H' } }, yj: 6 });
    rtdb.put = async () => { yaz.put++; return {}; };
    rtdb.patch = async () => { yaz.patch++; return {}; };
    rtdb.post = async () => { yaz.post++; return { name: 'x' }; };
    rtdb.remove = async () => { yaz.remove++; return null; };
    window.onlineKimlik = async () => 'u_sinama';
    window.sunucuSaatiniDinle = () => {};
    save.playerName = save.playerName || 'Sınama';
    await joinRoom('ABCDEF');
  } catch (e) { hata = String((e && e.stack) || e); }
  finally {
    Object.assign(rtdb, asil);
    window.onlineKimlik = asilK; window.sunucuSaatiniDinle = asilS;
    save.playerName = asilAd;
  }
  return { hata, yaz, toast: document.getElementById('toast').textContent, roomId: online.roomId, serit: !!document.getElementById('sur-uyum-serit') };
});

const d = await p.evaluate(async () => {
  const asil = window.fetch;
  let etag = 'a';
  window.fetch = async () => ({ ok: true, headers: { get: () => etag } });
  try {
    surUyumSifirla();
    const d1 = await surUyumDenetle();
    const d2 = await surUyumDenetle();
    const ayni = !!document.getElementById('sur-uyum-serit');
    etag = 'b';
    const deg = await surUyumDenetle();
    const el = document.getElementById('sur-uyum-serit');
    const o = { d1, d2, ayni, deg, var: !!el, gorunur: !!el && el.offsetWidth > 0 && getComputedStyle(el).display !== 'none',
      yenile: !!(el && el.querySelector('.sur-uyum-yenile')), yazi: el ? el.textContent : '', kapat: !!(el && el.querySelector('.sur-uyum-kapat')) };
    if (el && el.querySelector('.sur-uyum-kapat')) el.querySelector('.sur-uyum-kapat').click();
    o.kapandi = !document.getElementById('sur-uyum-serit');
    return o;
  } finally { window.fetch = asil; surUyumSifirla(); }
});

const e = await p.evaluate(async () => {
  const asil = window.fetch;
  let n = 0;
  window.fetch = async () => { n++; return { ok: true, headers: { get: () => 'z' } }; };
  window.Capacitor = { isNativePlatform: () => true };
  try {
    surUyumSifirla();
    const r = await surUyumDenetle();
    surUyumSeritGoster(true);
    return { n, r, serit: !!document.getElementById('sur-uyum-serit') };
  } finally { delete window.Capacitor; window.fetch = asil; surUyumSifirla(); }
});

sina('a) ODA_SURUM 5 (HIZ1), OYUNCU_SV 8 (MGR8)', () => {
  assert.equal(a.oda, 5);
  assert.equal(a.sv, 8);
});
sina('b) odaEskiMi({yj:4}) doğru, odaYeniMi({yj:6}) doğru, {yj:5} ikisi de yanlış; tur odası 6 eski, 7 değil', () => {
  assert.equal(a.eskiTur, true); assert.equal(a.ayniTur, false);
  assert.equal(a.eski3, true);
  assert.equal(a.yeni5, true);
  assert.equal(a.eski4, false);
  assert.equal(a.yeni4, false);
});
sina('c) yj:6 odasına joinRoom: rtdb yazması yok, toast çıkar, şerit görünür', () => {
  assert.equal(c.hata, null, c.hata);
  assert.deepEqual(c.yaz, { put: 0, patch: 0, post: 0, remove: 0 });
  assert.equal(c.toast, 'Bu oda daha yeni sürümde. Oyunu güncelle.');
  assert.equal(c.roomId, null, 'odaya girildi');
  assert.equal(c.serit, true, 'şerit yok');
});
sina('d) ETag değişince şerit görünür ve Yenile düğmesi var; aynıyken görünmez; × kapatır', () => {
  assert.equal(d.d1, false);
  assert.equal(d.d2, false);
  assert.equal(d.ayni, false, 'ETag aynıyken şerit çıktı');
  assert.equal(d.deg, true, 'değişim fark edilmedi');
  assert.ok(d.var && d.gorunur, 'şerit görünmüyor');
  assert.ok(d.yenile, 'Yenile düğmesi yok');
  assert.ok(d.kapat, '× düğmesi yok');
  assert.ok(d.yazi.includes('Yeni sürüm hazır') && d.yazi.includes('Yenile'), `yazı: ${d.yazi}`);
  assert.equal(d.kapandi, true, '× kapatmadı');
});
sina('e) Capacitor native iken denetim fetch yapmaz, şerit çıkmaz', () => {
  assert.equal(e.n, 0, `fetch ${e.n}`);
  assert.equal(e.r, false);
  assert.equal(e.serit, false);
});
sina('f) kurallar JSON geçerli, oyuncu doğrulamasında val() >= 5 var', () => {
  const k = JSON.parse(fs.readFileSync(path.join(KOK, 'firebase', 'database.rules.json'), 'utf8'));
  const v = k.rules.rooms.$roomId.players.$uid['.validate'];
  assert.ok(v.includes("newData.child('sv').val() >= 5"), 'sv >= 5 yok');
  assert.ok(v.includes("child('yj').val() < 4 && newData.child('sv').val() >= 4"), 'yj < 4 basamağı yok');
});
sina('g) sayfa hatası yok', () => assert.equal(hatalar.length, 0, hatalar.slice(0, 2).join(' | ')));

await b.close(); sunucu.close();
for (const x of sonuclar) console.log(x);
console.log(basarisiz ? `SUR-UYUM: ${sonuclar.length - basarisiz}/${sonuclar.length} — BAŞARISIZ` : `SUR-UYUM: ${sonuclar.length}/${sonuclar.length} geçti`);
process.exit(basarisiz ? 1 : 0);
