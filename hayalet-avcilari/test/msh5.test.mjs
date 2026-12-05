// Hayalet Avcıları MSH5: avcılar YALNIZ Meshy modelidir (kullanıcı, 4 Aralık 2026: "Sadece Meshy AI'da oluşturduğumuz karakterler olsun.
// Eskilerini tamamen kaldıralım."). Sınananlar: uc-avci.js'te koddan kurulan iskelet ve 2D kod çizimi kalmadı; 3D çizilemezse
// (3D kapalı, GLB yüklenemedi/yüklenmedi) drawCharacter Meshy durağan karesini çizer (kod/ChatGPT resmi değil; Kinkin ve bot ülke
// kostümüyle); her (karakter, kostüm) için durağan kare dosyası var; ülke botu bot'un Meshy modelini kullanır (UBT1: üstüne ülke aksesuarı takılır, WebGL'siz yolda düz Bot karesi); kartta ChatGPT kart resmi yok.
// Çalıştırma: node test/msh5.test.mjs   (Playwright + Chromium; ağ gerekmez)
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
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4', '.glb': 'model/gltf-binary' };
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
async function asina(ad, fn) {
  try { await fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); }
}
const oku = (...a) => fs.readFileSync(path.join(WWW, ...a), 'utf8');
const uc = oku('uc-avci.js'), game = oku('game.js'), gorsel = oku('gorsel.js');
const TUM = ['kinkin', 'veryi', 'kornet', 'mark', 'kent', 'ponko', 'gul', 'rani', 'beti', 'fanatik', 'silsen', 'sercin'];

// (a) Kaynak: kod iskeleti ve 2D çizim kalmadı
sina('uc-avci.js: *Iskelet kurucusu, KARAKTER_3D, YUMUSAK_AVCI, parametrik ülke botu gövdesi, AVCI_KOSTUM kalmadı (UBT1: ülke aksesuarı ayrı modülde, gövde Meshy)', () => {
  assert.ok(!/function \w*[Ii]skelet\(/.test(uc.replace(/function (iskelet|avciGlbIskelet)\(/g, '')), 'kod iskeleti kurucusu var');
  for (const ad of ['kinkinIskelet', 'veryiIskelet', 'botIskelet', 'sercinIskelet', 'KARAKTER_3D', 'YUMUSAK_AVCI', 'ULKE_AILE', 'ulkeSacAcik', 'AVCI_KOSTUM', 'AVCI_GLB_YALNIZ_K1', 'yumKur', 'silahKur(charKey)'])
    assert.ok(!uc.includes(ad), ad);
  // UBT1: ülke botu = Meshy Bot + takılan aksesuarlar; tablo uc-ulke-bot.js'te, kurucular uc-ulke-aksesuar.js'te (gövde kodla kurulmaz)
  assert.ok(uc.includes('ulkeAksesuarKur') && uc.includes('.ulkeGiydir(rig'));
  assert.ok(oku('uc-ulke-bot.js').includes('export const ULKE_BOT = {') && !/botSilahKur|basKur\(/.test(oku('uc-ulke-aksesuar.js')));
});
sina('iskelet(): model yoksa null (kod iskeleti yok); rigAl null döner', () => {
  assert.match(uc, /function iskelet\(charKey, costumeIdx, gunKey\) \{\s*if \(!AVCI_GLB\[charKey\]\) return null;/);
  assert.match(uc, /if \(!rig\) return null; \/\/ MSH5/);
});
sina('game.js drawCharacter: 2D kod çizimi, ChatGPT kare/resim ve kodla silah çağrıları kalmadı', () => {
  const a = game.indexOf('function drawCharacter('), b = game.indexOf('// Hayalet olan oyuncunun görüntüsü');
  const g = game.slice(a, b);
  assert.ok(g.length < 3500, 'drawCharacter hâlâ uzun: ' + g.length);
  assert.ok(!/fillRect|ctx\.arc|beginPath|drawCharWeapon|drawGunInHand|karakter3dCiz|karakterResmiCiz/.test(g));
  assert.ok(g.includes('meshyKareCiz'));
  for (const ad of ['drawCharWeapon', 'drawGunInHand', 'karakterSilahiCiz', 'silahUc2D']) assert.ok(!game.includes('function ' + ad), ad);
});
sina('gorsel.js: karakter resmi, 3D kare ve kod ölçümü kodu kalmadı; Meshy kare çizimi var', () => {
  for (const ad of ['karakterResmiCiz', 'karakter3dCiz', 'karakter3dKare', 'karakterBacaklari', '_karKodla']) assert.ok(!gorsel.includes(ad), ad);
  assert.ok(gorsel.includes('function meshyKareCiz('));
});
sina('eski karakter görselleri silindi: kar-*, k3-*, kart-*, bot-<ülke>', () => {
  const dosyalar = fs.readdirSync(path.join(WWW, 'gorsel'));
  assert.deepEqual(dosyalar.filter((f) => /^(kar|k3|kart)-/.test(f) || /^bot-[a-z]{2}\.webp$/.test(f)), []);
  assert.ok(!fs.existsSync(path.join(WWW, 'model', 'avci-kinkin-blender.glb')));
});

// (c) Her (karakter, kostüm) için durağan Meshy karesi
const kare = oku('gorsel', 'meshy-kare.js');
const meshyKare = JSON.parse(kare.match(/const MESHY_KARE = (\{[\s\S]*?\});/)[1]);
const liste = JSON.parse(oku('gorsel', 'liste.js').match(/const GORSEL_LISTESI = (\{.*?\});\n/s)[1]);
sina('MESHY_KARE: 12 avcı × 4 kostüm + bot, her biri için webp dosyası var ve liste.js\'te', () => {
  const beklenen = [];
  for (const k of TUM) for (let i = 0; i < 4; i++) beklenen.push(`${k}|${i}`);
  beklenen.push('bot|0');
  assert.deepEqual(Object.keys(meshyKare).sort(), beklenen.sort());
  for (const [anahtar, m] of Object.entries(meshyKare)) {
    assert.ok(fs.existsSync(path.join(WWW, 'gorsel', m[0] + '.webp')), anahtar + ' ' + m[0]);
    assert.ok(liste[m[0]], m[0] + ' liste.js\'te yok');
    assert.equal(m.length, 10, anahtar); // resim, ayakX, altPx, izH, ox, oy, w, h, namluX, namluY
    assert.ok(m.slice(1).every(Number.isFinite), anahtar);
    assert.ok(m[8] > 0 && m[9] < 0, `${anahtar}: atış duruşu namlusu ayağın sağında ve üstünde olmalı (${m[8]}, ${m[9]})`);
  }
});
sina('durağan kareler küçük (webp ≤ 40 KB, yükseklik 256) ve model başına tek kare (36 + bot = 37)', () => {
  const adlar = new Set(Object.values(meshyKare).map((m) => m[0]));
  assert.equal(adlar.size, 37);
  for (const ad of adlar) {
    assert.ok(fs.statSync(path.join(WWW, 'gorsel', ad + '.webp')).size <= 40 * 1024, ad);
    assert.equal(liste[ad][1], 256, ad);
  }
});
sina('kostüm numarası → model: kostüm 2/3 kendi Meshy karesi, kostüm 4 kostüm-1 karesi; bot|0 meshy-bot', () => {
  assert.equal(meshyKare['kinkin|0'][0], 'meshy-kinkin');
  assert.equal(meshyKare['kinkin|1'][0], 'meshy-kinkin-2');
  assert.equal(meshyKare['kinkin|2'][0], 'meshy-kinkin-3');
  assert.equal(meshyKare['kinkin|3'][0], 'meshy-kinkin');
  assert.equal(meshyKare['bot|0'][0], 'meshy-bot');
});

async function sayfaAc(b, { engelle = false } = {}) {
  const hatalar = [];
  const p = await b.newPage({ viewport: { width: 844, height: 390 } });
  p.on('pageerror', (e) => hatalar.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|Firebase SDK/.test(m.text())) hatalar.push(m.text()); });
  await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  if (engelle) await p.route(/\/model\/avci-.*\.glb/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && !!window.UcAvci && window.UcAvci.hazir === true, null, { timeout: 20000 });
  await p.waitForFunction(() => !!gorsel('meshy-kinkin') && !!gorsel('meshy-bot') && !!gorsel('meshy-kinkin-2'), null, { timeout: 20000 });
  await p.evaluate('window.__casus = ' + CASUS); // Playwright dizgesi sayfa CSP'sinden etkilenmez
  return { p, hatalar };
}
// drawCharacter'ı casus tuvalle çağırır: hangi çizim işlemleri yapıldı (drawImage kaynakları, yol çizimleri)
const CASUS = `(args) => {
  const c = document.createElement('canvas'); c.width = 300; c.height = 300;
  const ctx = c.getContext('2d');
  const say = { drawImage: 0, yol: 0, kaynaklar: [] };
  const di = ctx.drawImage.bind(ctx);
  ctx.drawImage = (im, ...r) => { say.drawImage++; say.kaynaklar.push(im && (im.src || im.__kaynak) ? (im.src || im.__kaynak).split('/').pop() : (im && im.tagName) || '?'); return di(im, ...r); };
  for (const ad of ['fillRect', 'arc', 'stroke', 'fill', 'strokeRect']) { const f = ctx[ad].bind(ctx); ctx[ad] = (...r) => { if (ad === 'fill' && say.golge) return f(...r); say.yol++; return f(...r); }; }
  return { c, ctx, say };
}`;
const b = await chromium.launch({ executablePath: CHROMIUM, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  const A = await sayfaAc(b);
  // (b) 3D kapalıyken drawCharacter Meshy durağan karesini çizer
  await asina('UcAvci.kapat() sonrası drawCharacter Meshy karesini basar: kinkin ve kostüm 2-3 (kaynak meshy-*, kod çizimi/ChatGPT resmi yok)', async () => {
    const o = await A.p.evaluate(() => {
      const casus = window.__casus;
      window.UcAvci.kapat();
      const sonuc = {};
      for (const [k, i] of [['kinkin', 0], ['kinkin', 1], ['kinkin', 2], ['sercin', 2], ['beti', 0]]) {
        const { c, ctx, say } = casus();
        drawCharacter(ctx, k, i, 150, 170, 120, 0, 0, 0, 0, '', false, null, null, null);
        const d = ctx.getImageData(0, 0, 300, 300).data;
        let dolu = 0; for (let q = 3; q < d.length; q += 4) if (d[q] > 200) dolu++;
        sonuc[`${k}|${i}`] = { kaynaklar: say.kaynaklar, yol: say.yol, dolu };
      }
      return sonuc;
    });
    for (const [anahtar, r] of Object.entries(o)) {
      const beklenen = meshyKare[anahtar][0].replace('meshy-', 'meshy-atlas-') + '.webp'; // MSH6: 3D yokken kare tablosu
      assert.deepEqual(r.kaynaklar, [beklenen], anahtar + ' ' + JSON.stringify(r));
      assert.ok(r.dolu > 1500, `${anahtar} dolu piksel ${r.dolu}`);
    }
  });
  await asina('3D kapalı: sola bakan avcı yatay aynalı çizilir (bakisSol), kare aynı', async () => {
    const o = await A.p.evaluate(() => {
      const kes = (sol) => {
        const c = document.createElement('canvas'); c.width = 300; c.height = 300;
        const ctx = c.getContext('2d');
        drawCharacter(ctx, 'kinkin', 0, 150, 170, 120, sol ? Math.PI : 0, 0, 0, 0, '', null);
        const d = ctx.getImageData(0, 0, 300, 300).data;
        let sx = 0, n = 0; for (let y = 0; y < 300; y++) for (let x = 0; x < 300; x++) if (d[(y * 300 + x) * 4 + 3] > 200) { sx += x; n++; }
        return { n, ort: sx / n };
      };
      return { sag: kes(false), sol: kes(true) };
    });
    assert.ok(Math.abs(o.sag.n - o.sol.n) < 40, JSON.stringify(o));
    assert.ok(Math.abs((o.sag.ort - 150) + (o.sol.ort - 150)) < 3, 'aynalı değil: ' + JSON.stringify(o));
  });
  await asina('3D kapalı: ayak hizası 3D ile aynı (kk.alt): kare tabanı y + kk.alt*s noktasında', async () => {
    const o = await A.p.evaluate(() => {
      const c = document.createElement('canvas'); c.width = 300; c.height = 300;
      const ctx = c.getContext('2d');
      _onizlemeGolgesiz = true;
      drawCharacter(ctx, 'kinkin', 0, 150, 100, 100, 0, 0, 0, 0, '', false);
      _onizlemeGolgesiz = false;
      const d = ctx.getImageData(0, 0, 300, 300).data;
      let alt = 0; for (let y = 0; y < 300; y++) for (let x = 0; x < 300; x++) if (d[(y * 300 + x) * 4 + 3] > 128) alt = y;
      return { alt, beklenen: 100 + karakterKodKutusu('kinkin', 0).alt };
    });
    assert.ok(Math.abs(o.alt - o.beklenen) <= 6, JSON.stringify(o));
  });
  await asina('bot: ülke kostümü bot\'un Meshy modelini kullanır (modelAnahtar bot; aksesuar ayrı parçalar); 3D kapalıyken drawBot meshy-bot karesini basar', async () => {
    const o = await A.p.evaluate(() => {
      const T = UcAvci._test;
      const ulke = ['TR', 'DE', 'JP'].map((k) => T.modelAnahtar('bot', UcAvci.ulkeBotNo(k)));
      const casus = window.__casus;
      const { ctx, say } = casus();
      drawBot(ctx, { x: 150, y: 170, walkTimer: 0, aimRaise: 0, shootRecoil: 0, hitFlash: 0, hp: 5, maxHp: 5, bakisAci: 0.5 });
      return { ulke, kaynaklar: say.kaynaklar };
    });
    assert.deepEqual(o.ulke, ['bot', 'bot', 'bot']);
    assert.ok(o.kaynaklar.includes('meshy-atlas-bot.webp'), JSON.stringify(o));
    assert.ok(!o.kaynaklar.some((k) => /^bot-[a-z]{2}\.webp$/.test(k) || k === 'bot.webp'), 'eski bot resmi: ' + JSON.stringify(o));
  });
  await asina('3D kapalı: Dünya Turu ülke botu (ulke: TR) UcAvci.ciz false → drawBot durağan Meshy karesi', async () => {
    const o = await A.p.evaluate(() => {
      const c = document.createElement('canvas'); const ctx = c.getContext('2d');
      return UcAvci.ciz(ctx, { charKey: 'bot', costumeIdx: 0, ulke: 'TR', x: 0, y: 0, size: 62, kimlik: 'bot' });
    });
    assert.equal(o, false);
  });
  await asina('karakter kartı: ChatGPT kart resmi (<img>) yok, drawCharacter tuvali var', async () => {
    const o = await A.p.evaluate(() => {
      const kap = karakterKartResmi('kinkin');
      return { img: kap.querySelectorAll('img').length, cv: kap.querySelectorAll('canvas.char-kart-tuval').length, kart: !!gorsel('kart-kinkin') };
    });
    assert.deepEqual(o, { img: 0, cv: 1, kart: false });
  });
  await asina('avatar: ycAvatar Meshy durağan karesi (meshy-<karakter>) kullanır', async () => {
    const o = await A.p.evaluate(() => { const el = document.createElement('div'); ycAvatar(el, 'kinkin', 'Kin'); return el.dataset.k; });
    assert.equal(o, 'meshy-kinkin');
  });
  await asina('sayfa hatası yok (3D kapalı çizimler)', () => assert.deepEqual(A.hatalar, []));

  // GLB yüklenemezse (dosya yok/ağ) 3D çizmez; kod iskeletine düşmez, Meshy karesi basılır
  const B = await sayfaAc(b, { engelle: true });
  await asina('GLB yüklenemedi: UcAvci.ciz false, rig kurulmaz (kod iskeleti yok), drawCharacter Meshy karesini basar', async () => {
    const o = await B.p.evaluate(async () => {
      const casus = window.__casus;
      const T = UcAvci._test;
      const c0 = document.createElement('canvas').getContext('2d');
      const ucOk = UcAvci.ciz(c0, { charKey: 'kinkin', costumeIdx: 0, x: 0, y: 0, size: 100, aci: 0, kimlik: 'g-1' });
      await T.avciGlbBekle('kinkin');
      const ucOk2 = UcAvci.ciz(c0, { charKey: 'kinkin', costumeIdx: 0, x: 0, y: 0, size: 100, aci: 0, kimlik: 'g-1' });
      const { ctx, say } = casus();
      drawCharacter(ctx, 'kinkin', 0, 150, 170, 120, 0, 0, 0, 0, '', false, 0.5, 'ben');
      return { ucOk, ucOk2, rig: T.rigAl('kinkin', 0, ''), hazir: T.modelHazir('kinkin', 0), kaynaklar: say.kaynaklar, yol: say.yol };
    });
    assert.equal(o.ucOk, false); assert.equal(o.ucOk2, false);
    assert.equal(o.rig, null); assert.equal(o.hazir, false);
    assert.deepEqual(o.kaynaklar, ['meshy-atlas-kinkin.webp']);
  });
  await asina('GLB yüklenemedi: sayfa hatası yok', () => assert.deepEqual(B.hatalar, []));

  // Normal açılış: model gelince 3D çizer (durağan kare değil)
  const C = await sayfaAc(b);
  await asina('GLB yüklenince UcAvci.ciz true (Meshy 3D), model hazır; ilk çizimde (yüklenmeden) durağan kare', async () => {
    const o = await C.p.evaluate(async () => {
      const T = UcAvci._test;
      const c0 = document.createElement('canvas'); c0.width = 300; c0.height = 300; const ctx = c0.getContext('2d');
      const once = UcAvci.ciz(ctx, { charKey: 'kornet', costumeIdx: 1, x: 150, y: 170, size: 100, aci: 0, kimlik: 'g-k' });
      await T.avciGlbBekle('kornet');
      const sonra = UcAvci.ciz(ctx, { charKey: 'kornet', costumeIdx: 1, x: 150, y: 170, size: 100, aci: 0, kimlik: 'g-k' });
      return { once, sonra, anahtar: T.modelAnahtar('kornet', 1), rigGlb: !!T.rigAl('kornet', 1, '').glb };
    });
    assert.equal(o.once, false, 'model yüklenmeden 3D çizmemeli');
    assert.equal(o.sonra, true); assert.equal(o.anahtar, 'kornet-2'); assert.equal(o.rigGlb, true);
  });
  await asina('normal açılışta sayfa hatası yok', () => assert.deepEqual(C.hatalar, []));
} finally {
  await b.close();
  sunucu.close();
}
console.log(sonuclar.join('\n'));
const hata = sonuclar.filter((s) => s.startsWith('✗')).length;
console.log(`${sonuclar.length - hata} ✓ / ${hata} ✗`);
process.exit(hata ? 1 : 0);
