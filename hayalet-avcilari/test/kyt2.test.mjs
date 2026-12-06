// Hayalet Avcıları KYT2: sorunlu oturumların kayıtları Firebase'e gider (kayitlar/{uid}/{oturum}/pN), araclar/kayit_oku.mjs okur.
// Firebase burada taklit edilir (gerçek gönderim 6 Ara 2026'da canlıda elle sınandı). Çalıştırma: node test/kyt2.test.mjs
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

const kural = JSON.parse(fs.readFileSync(path.join(KOK, 'firebase', 'database.rules.json'), 'utf8')).rules.kayitlar;
const kayitJs = fs.readFileSync(path.join(WWW, 'kayit.js'), 'utf8');
const okuyucu = fs.readFileSync(path.join(KOK, 'araclar', 'kayit_oku.mjs'), 'utf8');
sina('kural: yalnız kendi uid\'ine yazılır, okuma kuralı yok', () => {
  assert.equal(kural.$uid['.write'], 'auth != null && auth.uid === $uid');
  assert.ok(!JSON.stringify(kural).includes('.read'));
  assert.equal(kural.$uid.$oturum.$parca.$other['.validate'], false);
  assert.ok(/<= 16000/.test(kural.$uid.$oturum.$parca.l['.validate']));
});
sina('kayit.js: Math.random yok; okuyucu belirteci yazdırmaz', () => {
  assert.ok(!/Math\.random/.test(kayitJs));
  assert.ok(!/console\.(log|error)\([^)]*TOKEN/.test(okuyucu) && !/writeFile/.test(okuyucu));
});

const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  const p = await b.newPage({ viewport: { width: 844, height: 390 } });
  await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => window.oyunKaydi && typeof fbDb === 'function');
  const r = await p.evaluate(async () => {
    const bekle = (ms) => new Promise((s) => setTimeout(s, ms));
    const yazilan = [];
    window.firebase = window.firebase || {};
    window.fbKullaniciBekle = async () => ({ uid: 'TaklitUid123' });
    window.fbDb = () => ({ ref: (yol) => ({ set: async (v) => { yazilan.push({ yol, v }); } }) });
    const sonuc = {};
    // 1) otomasyonda (navigator.webdriver) zorlanmadıkça gönderilmez
    oyunKaydi.yaz('hata', 'KYT2 otomasyon hatası');
    await oyunKaydi.gonder(); await bekle(50);
    sonuc.otomasyon = yazilan.length;
    window.__kayitBulutZorla = true;
    sonuc.yol = (await (async () => { await oyunKaydi.gonder(); await bekle(50); return yazilan[0] && yazilan[0].yol; })());
    sonuc.ilk = yazilan[0] && yazilan[0].v;
    // 2) ardından gelen satırlar sonraki parçaya
    oyunKaydi.yaz('süreç', 'KYT2 ikinci parça');
    await oyunKaydi.gonder(); await bekle(50);
    sonuc.ikinci = yazilan[1] && { yol: yazilan[1].yol, b: 'b' in yazilan[1].v, l: yazilan[1].v.l };
    // 3) çok satır 15000 karakterlik parçalara bölünür
    for (let i = 0; i < 300; i++) oyunKaydi.yaz('süreç', 'uzun satır ' + i + ' ' + 'x'.repeat(200));
    await oyunKaydi.gonder(); await bekle(50);
    sonuc.parcalar = yazilan.slice(2).map((y) => ({ yol: y.yol, boy: y.v.l.length }));
    return { ...sonuc, oturum: oyunKaydi.oturum };
  });
  sina('otomasyonda gönderilmez', () => assert.equal(r.otomasyon, 0));
  sina('ilk parça: kendi uid/oturum/p0, sürüm, cihaz başlığı ve oturumun baştan satırları', () => {
    assert.equal(r.yol, `kayitlar/TaklitUid123/${r.oturum}/p0`);
    assert.ok(typeof r.ilk.z === 'number' && typeof r.ilk.v === 'string' && r.ilk.v.length <= 20);
    assert.ok(/\| web \|/.test(r.ilk.b) && r.ilk.b.length <= 400);
    assert.ok(r.ilk.l.includes('[süreç] oturum başladı') && r.ilk.l.includes('[hata] KYT2 otomasyon hatası'));
    assert.deepEqual(Object.keys(r.ilk).sort(), ['b', 'l', 'v', 'z']);
  });
  sina('sonraki parça p1, cihaz başlığı yok, yalnız yeni satırlar', () => {
    assert.equal(r.ikinci.yol, `kayitlar/TaklitUid123/${r.oturum}/p1`);
    assert.equal(r.ikinci.b, false);
    assert.ok(r.ikinci.l.includes('KYT2 ikinci parça') && !r.ikinci.l.includes('otomasyon hatası'));
  });
  sina('uzun kayıt ≤15000 karakterlik sıralı parçalara bölünür', () => {
    assert.ok(r.parcalar.length >= 4, String(r.parcalar.length));
    r.parcalar.forEach((x, i) => { assert.equal(x.yol, `kayitlar/TaklitUid123/${r.oturum}/p${i + 2}`); assert.ok(x.boy <= 15000); });
  });

  // 4) sorunsuz oturum hiç gönderilmez (yeni sayfa)
  const p2 = await b.newPage();
  await p2.addInitScript(() => { window.__kayitBulutZorla = true; localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); localStorage.removeItem('hayaletAvcilariKayit'); });
  // Firebase SDK yerine sahte (gerçek anonim hesap açılmasın; SDK yokken oyunun yazdığı "Firebase SDK yüklenmedi" hatası da çıkmasın)
  const SAHTE_SDK = 'window.firebase=window.firebase||{apps:[],initializeApp(){this.apps.push({})},database(){const r={on(){},off(){},once:async()=>({val:()=>null,exists:()=>false}),get:async()=>({val:()=>null,exists:()=>false}),set:async()=>{},update:async()=>{},remove:async()=>{},child(){return r},orderByChild(){return r},limitToLast(){return r},equalTo(){return r},onDisconnect(){return{remove(){},set(){},cancel(){},update(){}}}};return{ref(){return r}}},auth(){return{currentUser:null,onAuthStateChanged(){return()=>{}},signInAnonymously:()=>new Promise(()=>{})}}};';
  await p2.route(/gstatic\.com\/firebasejs/, (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: SAHTE_SDK }));
  await p2.route(/googleapis|firebaseio|firebasedatabase|googlesyndication|doubleclick/, (r) => r.abort());
  await p2.goto(adres, { waitUntil: 'load' });
  await p2.waitForFunction(() => window.oyunKaydi && typeof fbDb === 'function');
  const r2 = await p2.evaluate(async () => {
    const bekle = (ms) => new Promise((s) => setTimeout(s, ms));
    const yazilan = [];
    window.firebase = window.firebase || {};
    window.fbKullaniciBekle = async () => ({ uid: 'TaklitUid123' });
    window.fbDb = () => ({ ref: (yol) => ({ set: async (v) => { yazilan.push(yol); } }) });
    oyunKaydi.yaz('süreç', 'sorunsuz'); oyunKaydi.yaz('ekran', 'menu');
    await bekle(6000);
    const once = yazilan.length;
    oyunKaydi.yaz('takılma', '400 ms kare');
    await bekle(6000);   // acil satırdan 5 sn sonra kendiliğinden gönderilir
    return { once, sonra: yazilan.length, yol: yazilan[0], acil: oyunKaydi.metin().split('\n').filter((s) => / \[(hata|uyarı|ağ|takılma)\] /.test(s)).slice(0, 6) };
  });
  sina('sorunsuz oturum gönderilmez (reklam gibi dış dosya yüklenemese de), takılma satırından 5 sn sonra gönderilir', () => {
    assert.equal(r2.once, 0, JSON.stringify(r2)); assert.equal(r2.sonra, 1, JSON.stringify(r2)); assert.ok(/\/p0$/.test(r2.yol));
  });
} finally { await b.close(); sunucu.close(); }
console.log(sonuclar.join('\n'));
const kalan = sonuclar.filter((s) => s.startsWith('✗')).length;
console.log(kalan ? `\n${kalan} başarısız` : `\n${sonuclar.length}/${sonuclar.length} geçti`);
process.exit(kalan ? 1 : 0);
