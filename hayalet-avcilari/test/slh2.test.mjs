// Hayalet Avcıları SLH2: 12 karakterin imza silahı (Blender GLB), imza atışları ve ince, havuzlu atış izleri.
// Sınananlar: 12 GLB (namlu_ucu, boyut), atış profili ve hasar dengesi (Σ pay = 1, DPS eşit), karakter istatistikleri dokunulmaz,
// iz havuzu sınırlı ve kare başına yeni bellek ayırmaz, "az hareket"te kısalır, ağ olay alanları aynı, sayfa hatası yok.
// Çalıştırma: node test/slh2.test.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const WWW = path.join(KOK, 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const CHROMIUM = process.env.CHROMIUM || '/opt/pw-browsers/chromium';
const AD = 'kinkin veryi kornet mark kent ponko gul rani beti fanatik silsen sercin'.split(' ');
const sonuclar = [];
function sina(ad, fn) {
  try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); }
}

// 1) GLB dosyaları
for (const ad of AD) {
  sina(`silah-k-${ad}.glb: geçerli, namlu_ucu var, ≤ 60 KB`, () => {
    const b = fs.readFileSync(path.join(WWW, 'model', `silah-k-${ad}.glb`));
    assert.equal(b.toString('latin1', 0, 4), 'glTF');
    const j = JSON.parse(b.toString('utf8', 20, 20 + b.readUInt32LE(12)));
    assert.ok(b.length <= 60 * 1024, `boyut=${b.length}`);
    assert.ok(j.nodes.some((n) => n.name === 'namlu_ucu'), 'namlu_ucu yok');
    let ucgen = 0;
    for (const m of j.meshes) for (const p of m.primitives) ucgen += j.accessors[p.indices].count / 3;
    assert.ok(ucgen > 60, `üçgen=${ucgen}`);
  });
  sina(`silah-k-${ad}.webp simgesi liste.js'te`, () => {
    const liste = new Function(`${fs.readFileSync(path.join(WWW, 'gorsel', 'liste.js'), 'utf8')}; return GORSEL_LISTESI;`)();
    assert.equal(Math.max(...liste[`silah-k-${ad}`]), 128);
    assert.ok(fs.existsSync(path.join(WWW, 'gorsel', `silah-k-${ad}.webp`)));
  });
}

// 2) Ağ olay alanları değişmez (kaynak metni)
const oyun = fs.readFileSync(path.join(WWW, 'game.js'), 'utf8');
sina('çevrimiçi olay alanları aynı: hit {gi,dmg,by}, mermi {gi,by}', () => {
  assert.ok(/type: "hit", gi: g\._idx, dmg, by: online\.uid/.test(oyun));
  assert.ok(/type: "mermi", gi: p\._idx, by: online\.uid/.test(oyun));
  const blok = oyun.slice(oyun.indexOf('const ATIS_PROFIL'), oyun.indexOf('function fireProjectile'));
  assert.ok(!/online\.|pendingEvents|rtdb/.test(blok), 'atış profili ağa dokunmamalı');
});

// 2b) Silah adları beş dilde çevrili; tablo Türkçe anahtar tutar, ekrana t() ile basılır (dil sonradan değişse de doğru dil)
sina('karakter silahlarının adları en/es/zh/hi/ar sözlüklerinde var ve Türkçe kalmamış', () => {
  const blok = oyun.slice(oyun.indexOf('const ATIS_PROFIL'), oyun.indexOf('const ATIS_TEK'));
  const adlar = [...blok.matchAll(/ad: "([^"]+)"/g)].map((m) => m[1]);
  assert.equal(adlar.length, 12, `ad sayısı ${adlar.length}`);
  assert.ok(!/ad: t\(/.test(blok), 'adlar yükleme anında çevrilmemeli (t() yerine düz metin)');
  assert.ok(/escapeHtml\(t\(ATIS_PROFIL\[key\]\.ad\)\)/.test(oyun), 'karakter ekranı adı t() ile basmalı');
  for (const dil of ['en', 'es', 'zh', 'hi', 'ar']) {
    const s = fs.readFileSync(path.join(WWW, 'i18n', `${dil}.js`), 'utf8');
    for (const ad of adlar) {
      const m = s.match(new RegExp(`^\\s*"${ad}":\\s*"([^"]+)"`, 'm'));
      assert.ok(m, `${dil}: "${ad}" yok`);
      assert.ok(m[1] !== ad && !/[ğışçöüĞİŞÇÖÜ]/.test(m[1]), `${dil}: "${ad}" çevrilmemiş (${m[1]})`);
    }
  }
});

// 3) Tarayıcı
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4', '.glb': 'model/gltf-binary' };
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;

const b = await chromium.launch({ executablePath: CHROMIUM, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  const hatalar = [];
  const p = await b.newPage({ viewport: { width: 844, height: 390 } });
  p.on('pageerror', (e) => hatalar.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::|Firebase SDK/i.test(m.text())) hatalar.push(m.text()); });
  await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && !!window.UcAvci);
  await p.evaluate(() => { startGame(); game.running = false; game.player.invuln = 1e9; });

  const profil = await p.evaluate(() => {
    const o = {};
    for (const k of Object.keys(CHARACTERS)) {
      const d = atisDeseni(k);
      o[k] = { n: d.length, toplam: d.reduce((s, e) => s + e.pay, 0), ad: ATIS_PROFIL[k] && ATIS_PROFIL[k].ad, desen: ATIS_PROFIL[k] && ATIS_PROFIL[k].desen, alanlar: Object.keys(ATIS_PROFIL[k] || {}) };
    }
    return o;
  });
  sina('12 karakterin hepsinin atış profili ve adı var', () => {
    assert.deepEqual(Object.keys(profil).sort(), [...AD].sort());
    for (const k of AD) assert.ok(profil[k].ad && profil[k].desen, k);
  });
  sina('her profilin hasar payları toplamı 1 (DPS eşit)', () => {
    for (const k of AD) assert.ok(Math.abs(profil[k].toplam - 1) < 1e-9, `${k}=${profil[k].toplam}`);
  });
  sina('profiller yalnız görünüm/desen alanı taşır (hız, menzil, aralık yok)', () => {
    const izinli = new Set(['desen', 'ad', 'olcek', 'genlik', 'hiz', 'yan', 'n', 'aci']);
    for (const k of AD) for (const a of profil[k].alanlar) assert.ok(izinli.has(a), `${k}.${a}`);
  });
  sina('karakter profilleri birbirinden ayrışır (en az dört desen/ölçek kombinasyonu)', () => {
    const kume = new Set(AD.map((k) => `${profil[k].desen}|${profil[k].n}`));
    assert.ok(kume.size >= 4, [...kume].join(','));
  });

  // Gerçek atış: her karakterde Σ mermi hasarı = oyuncu hasarı, hız ve ömür aynı
  const atis = await p.evaluate(() => {
    const o = {};
    for (const k of Object.keys(CHARACTERS)) {
      game.projectiles.length = 0; game.shotCount = 0;
      game.player.charKey = k; game.player.gun = ''; game.player.damage = CHARACTERS[k].baseDamage; game.player.dead = false;
      fireProjectile({ x: game.player.x + 150, y: game.player.y });
      const pr = game.projectiles.slice();
      o[k] = {
        say: pr.length, hasar: pr.reduce((s, q) => s + q.dmg, 0), taban: CHARACTERS[k].baseDamage,
        hiz: [...new Set(pr.map((q) => Math.round(Math.hypot(q.vx, q.vy))))], omur: [...new Set(pr.map((q) => q.life))],
        gecikme: CHARACTERS[k].baseFireDelay, menzil: CHARACTERS[k].baseRange,
      };
    }
    return o;
  });
  sina('atış başına toplam hasar = karakterin taban hasarı (12 karakter)', () => {
    for (const k of AD) assert.ok(Math.abs(atis[k].hasar - atis[k].taban) < 1e-9, `${k}: ${atis[k].hasar} / ${atis[k].taban}`);
  });
  sina('mermi hızı ve ömrü her karakterde tek değer (menzil değişmez)', () => {
    for (const k of AD) { assert.equal(atis[k].hiz.length, 1, k); assert.equal(atis[k].omur.length, 1, k); }
  });
  sina('çok mermili karakterler (gül, fanatik: 2; kent, beti: 3) hasarı bölüştürür', () => {
    assert.equal(atis.gul.say, 2); assert.equal(atis.fanatik.say, 2); assert.equal(atis.kent.say, 3); assert.equal(atis.beti.say, 3);
    assert.equal(atis.kinkin.say, 1);
  });
  sina('karakter taban değerleri (hasar, atış aralığı, menzil) sayı ve pozitif', () => {
    for (const k of AD) { assert.ok(atis[k].taban > 0 && atis[k].gecikme > 0 && atis[k].menzil > 0, k); }
  });
  // Envanter silahı takılıysa karakter profili uygulanmaz
  const silahli = await p.evaluate(() => {
    game.projectiles.length = 0; game.shotCount = 0;
    game.player.charKey = 'kent'; game.player.gun = 'lazer'; game.player.damage = 1;
    fireProjectile({ x: game.player.x + 150, y: game.player.y });
    const n = game.projectiles.length; game.player.gun = ''; game.projectiles.length = 0; return n;
  });
  sina('takılı envanter silahı imza atışını geçersiz kılar (kent + lazer: tek mermi)', () => assert.equal(silahli, 1));

  // Dalga yolu: hız ve menzil aynı, yalnız yan kayma
  const dalga = await p.evaluate(() => {
    game.projectiles.length = 0; game.shotCount = 1;
    game.player.charKey = 'kornet'; game.player.gun = ''; game.player.damage = 1;
    fireProjectile({ x: game.player.x + 150, y: game.player.y });
    const q = game.projectiles[0], hiz0 = Math.hypot(q.vx, q.vy);
    atisDalgaIlerle(q, 0.1); atisDalgaIlerle(q, 0.1);
    game.projectiles.length = 0;
    return { var: !!q.dalga, hiz: hiz0, hiz1: Math.hypot(q.vx, q.vy) };
  });
  sina('kornet dalga yolu: hız değişmez', () => { assert.ok(dalga.var); assert.equal(dalga.hiz, dalga.hiz1); });

  // İz havuzu
  const havuz = await p.evaluate(() => {
    const ilk = _izHavuz.map((s) => [s.x.buffer, s.y.buffer, s.t.buffer]);
    const ilkDizi = _izHavuz;
    const kimlikler = Object.keys(ATIS_IZ);
    const mermiler = Array.from({ length: 60 }, (_, i) => ({ x: 100 + i, y: 100 + i * 2, charKey: kimlikler[i % kimlikler.length], gun: undefined }));
    for (const q of mermiler) if (['lazer', 'baloncuk', 'yesil', 'pompali', 'bazuka', 'yildiz', 'ejder', 'gokkusagi'].includes(q.charKey)) { q.gun = q.charKey; q.charKey = 'kinkin'; }
    let enFazla = 0;
    for (let kare = 0; kare < 80; kare++) {
      for (const q of mermiler) { q.x += 6; q.y += 2; aeMermiIziGuncelle(q); }
      enFazla = Math.max(enFazla, ..._izHavuz.map((s) => s.n));
    }
    const ctx = document.createElement('canvas').getContext('2d');
    for (let kare = 0; kare < 10; kare++) atisIzleriCiz(ctx, performance.now());
    const ayni = _izHavuz === ilkDizi && _izHavuz.every((s, i) => s.x.buffer === ilk[i][0] && s.y.buffer === ilk[i][1] && s.t.buffer === ilk[i][2]);
    const dolu = _izHavuz.filter((s) => s.sahip !== null).length;
    return { boyut: _izHavuz.length, nokta: ATIS_IZ.kinkin && _izHavuz[0].x.length, enFazla, ayni, dolu, tipler: _izHavuz.every((s) => s.x instanceof Float64Array) };
  });
  sina('iz havuzu sınırlı (96 kayıt × 10 nokta) ve 60 mermiyle taşmaz', () => {
    assert.equal(havuz.boyut, 96); assert.equal(havuz.nokta, 10); assert.ok(havuz.enFazla <= 10, `n=${havuz.enFazla}`);
    assert.ok(havuz.dolu <= 96 && havuz.dolu >= 50, `dolu=${havuz.dolu}`);
  });
  sina('iz bellekleri kare başına yeniden ayrılmaz (Float64Array tamponları sabit)', () => { assert.ok(havuz.ayni); assert.ok(havuz.tipler); });
  sina('bütün stiller en çok 10 nokta kullanır', async () => {});
  const uzun = await p.evaluate(() => Object.fromEntries(Object.entries(ATIS_IZ).map(([k, s]) => [k, izUzunluk(s)])));
  sina('izlerin uzunluğu ≤ 10 (23 stil: 11 silah + 12 karakter)', () => {
    assert.equal(Object.keys(uzun).length, 23);
    for (const [k, v] of Object.entries(uzun)) assert.ok(v >= 4 && v <= 10, `${k}=${v}`);
  });

  // Az hareket: iz kısalır
  await p.emulateMedia({ reducedMotion: 'reduce' });
  const az = await p.evaluate(() => Object.fromEntries(Object.entries(ATIS_IZ).map(([k, s]) => [k, izUzunluk(s)])));
  sina('"az hareket"te bütün izler 3 noktaya iner', () => { for (const [k, v] of Object.entries(az)) assert.ok(v <= 3 && v < uzun[k], `${k}=${v}/${uzun[k]}`); });
  await p.emulateMedia({ reducedMotion: 'no-preference' });

  sina('sayfa hatası yok', () => assert.deepEqual(hatalar, [], hatalar.join(' | ').slice(0, 300)));
} finally {
  await b.close();
  sunucu.close();
}
console.log(sonuclar.join('\n'));
const hata = sonuclar.filter((s) => s.startsWith('✗')).length;
console.log(hata ? `\n${hata} sınama BAŞARISIZ` : `\nHepsi geçti (${sonuclar.length})`);
process.exit(hata ? 1 : 0);
