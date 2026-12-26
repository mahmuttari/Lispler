// Hayalet Avcıları SLS2 (kullanıcı, 6 Aralık 2026: "ses efektlerinde bir karışıklık var, sesler karışık efekt veriyor atışlarda"):
// süreli (sandıktan bulunan) silahla atarken başka silahın sesi çalıyordu. Mermi game.player.gun ile süreli silahtan çıkıyor,
// ses ise equippedGun() || charKey ile seçiliyordu (takılı satın alınmış silah ya da karakterin kendi silahı). Süreli silah
// başlarken sesleri de önceden yüklenmiyordu. Artık ses mermiyle aynı silahtan (game.player.gun) seçilir; süreli silah başlayınca
// sesleri yüklenir. Ölçütler: (a) karakter silahıyla, süreli bazuka 12 atışın hepsi fireBazuka; (b) takılı lazer varken süreli
// pompalı: hepsi firePompali; (c) süre bitince takılı lazerin sesine döner; (d) süreli silahın atışları ElevenLabs dosyası (sentez
// yedeği değil; sesleri başlarken yüklenir); (e) sayfa hatası yok.
// Çalıştırma: node test/sls2.test.mjs   (Playwright + Chromium; ağ gerekmez)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const WWW = path.join(KOK, 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.m4a': 'audio/mp4' };
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;
const sonuclar = [];
function sina(ad, fn) {
  try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); }
}
const oku = (f) => fs.readFileSync(path.join(WWW, f), 'utf8');
// Statik: SES_SECIM tutarlı alt kümeleri ve atış/süreli silah kancaları
const ss = oku('ses-sentez.js'), gj = oku('game.js'), sj = oku('sandik.js');
const blok = (ad) => { const i = ss.indexOf('const ' + ad + ' = '); return ss.slice(i, ss.indexOf('};', i) + 2); };
const SECIM = new Function('return ' + blok('SES_SECIM').replace(/^const \w+ = /, '').replace(/;$/, ''))();
const SILAHLAR = ['fireKinkin', 'fireVeryi', 'fireKornet', 'fireMark', 'fireKent', 'firePonko', 'fireGul', 'fireRani', 'fireBeti', 'fireFanatik',
  'fireSilsen', 'fireSercin', 'fireYildiz', 'fireEjder', 'fireGokkusagi', 'fireBaloncuk', 'fireLazer', 'fireYesil', 'firePompali', 'fireBazuka',
  // hayalet/boss atışları, roket, iki araç atışı, dört süper atış
  'hAtis', 'bossAtis', 'firlat', 'buyu', 'yuvarlan', 'atisBalon', 'isinUv', 'superYay', 'superOk', 'superSekme', 'superSok', 'superPatla', 'roket'];
sina('(s1) 20 silah sesi + 13 atış/süper sesi yalnız tutarlı 3-5 sürüm çalar (SES_SECIM; sürüm numaraları 1-10, tekrar yok)', () => {
  for (const ad of SILAHLAR) {
    const k = SECIM[ad]; assert.ok(Array.isArray(k) && k.length >= 3 && k.length <= 5, `${ad}: ${k}`);
    assert.equal(new Set(k).size, k.length, ad); for (const n of k) assert.ok(Number.isInteger(n) && n >= 1 && n <= 10, `${ad}: ${n}`);
  }
});
sina('(s2) game.js atış sesi mermiyle aynı silahtan (game.player.gun), equippedGun değil; sandik.js süreli silah seslerini yükler', () => {
  assert.ok(/audio\.fire\(game\.player\.gun \|\| game\.player\.charKey\)/.test(gj));
  assert.ok(!/audio\.fire\(_aeSilah/.test(gj));
  assert.ok(/audio\.silahHazirla\(k\)/.test(sj));
});

const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
const hatalar = [];
try {
  const p = await b.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 1 });
  p.on('pageerror', (e) => hatalar.push(e.stack || e.message));
  await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof audio.silahHazirla === 'function' && typeof sureliSilahBaslat === 'function');
  await p.evaluate(() => { save.selectedChar = 'kinkin'; save.equippedGun = ''; startGame({}); });
  await p.waitForFunction(() => game && game.player, null, { timeout: 20000 });
  await p.evaluate(() => audio.init());
  await p.waitForFunction(() => audio.sesHazirSayisi() === window.SES_ADLARI.length, null, { timeout: 90000 });
  const r = await p.evaluate(async () => {
    game.paused = true; audio.enabled = true; window.superKarar = () => null;
    const bekle = (ms) => new Promise((res) => setTimeout(res, ms));
    const P = game.player;
    const at = async (n = 12) => {
      audio.sesGunlugu = [];
      for (let i = 0; i < n; i++) {
        await bekle(150);
        game.ghosts = [{ x: P.x + 150, y: P.y, r: 22, speed: 0, hp: 9999, maxHp: 9999, size: 40 }];
        fireProjectile(game.ghosts[0]);
      }
      return { ad: [...new Set(audio.sesGunlugu.map((x) => x.ad))], surum: audio.sesGunlugu.map((x) => x.surum), gun: P.gun || '', n: audio.sesGunlugu.length };
    };
    const out = {};
    // (a) karakter silahı + süreli bazuka
    save.ownedGuns = save.ownedGuns || {}; save.bulunanSilah = { bazuka: 1, pompali: 1 };
    out.kendi = await at(4);
    out.baslaA = sureliSilahBaslat('bazuka'); await bekle(2500);
    out.a = await at();
    sureliSilahBitir(true);
    // (b) takılı lazer + süreli pompalı
    save.ownedGuns.lazer = true; equipGun('lazer'); await audio.silahHazirla('lazer'); await bekle(300);
    out.lazer = await at(4);
    out.baslaB = sureliSilahBaslat('pompali'); await bekle(2500);
    out.b = await at();
    // (c) süre biter: takılı lazere döner
    sureliSilahBitir(true); await bekle(200);
    out.c = await at(6);
    return out;
  });
  sina(`(a) süreli bazuka (karakter Kinkin): ${r.a.n} atış → ${r.a.ad.join(',')} (öncesinde kendi silahı ${r.kendi.ad.join(',')})`, () => {
    assert.ok(r.baslaA); assert.equal(r.a.gun, 'bazuka'); assert.ok(r.a.n >= 11); assert.deepEqual(r.a.ad, ['fireBazuka']); assert.deepEqual(r.kendi.ad, ['fireKinkin']);
  });
  sina(`(b) takılı lazer + süreli pompalı: ${r.b.n} atış → ${r.b.ad.join(',')} (öncesinde ${r.lazer.ad.join(',')})`, () => {
    assert.ok(r.baslaB); assert.equal(r.b.gun, 'pompali'); assert.ok(r.b.n >= 11); assert.deepEqual(r.b.ad, ['firePompali']); assert.deepEqual(r.lazer.ad, ['fireLazer']);
  });
  sina(`(c) süre bitince takılı lazere döner: ${r.c.ad.join(',')}`, () => { assert.equal(r.c.gun, 'lazer'); assert.deepEqual(r.c.ad, ['fireLazer']); });
  sina(`(d) süreli silah atışları ElevenLabs dosyası (sürümler bazuka ${r.a.surum.join(' ')} / pompalı ${r.b.surum.join(' ')})`, () => {
    assert.ok(!r.a.surum.includes(0), 'bazuka sentez yedeği çaldı'); assert.ok(!r.b.surum.includes(0), 'pompalı sentez yedeği çaldı');
  });
  sina('(e) sayfa hatası yok', () => { assert.deepEqual(hatalar, []); });
} catch (e) {
  sonuclar.push(`✗ akış yarıda kaldı: ${e.message.split('\n')[0]}`);
} finally {
  await b.close(); sunucu.close();
}
sonuclar.forEach((s) => console.log(s));
const kalan = sonuclar.filter((s) => s.startsWith('✗'));
assert.equal(kalan.length, 0, `${kalan.length} sınama başarısız`);
console.log(`TAMAM: ${sonuclar.length} sınama`);
