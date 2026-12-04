// Hayalet Avcıları KAR3: Dünya Turu'nda yardımcı bot yine 3D modelle çizilir; modelin üstünde ülkenin gövde tonu ve ülkeye has
// 3D aksesuar (kafa/gövde kemiğine bağlı) vardır. 51 ülke ~13 parametrik aileye eşlenir; klasik oyunda aksesuar yoktur; 3D kapalıyken
// KAR1 ülke resmi yedeği çalışır. Çalıştırma: node test/kar3.test.mjs (Playwright + Chromium; SwiftShader)
// Ekran görüntüsü için: KAR3_GORUNTU=<klasör> node test/kar3.test.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4' };
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;
const GORUNTU = process.env.KAR3_GORUNTU || '';
const sonuclar = [];
function sina(ad, fn) {
  try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${String(e.message).replace(/\n/g, ' ').slice(0, 400)}`); }
}
const CHROMIUM = process.env.CHROMIUM || '/opt/pw-browsers/chromium';
const b = await chromium.launch({ executablePath: CHROMIUM, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const hatalar = [];
try {
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(() => {
    localStorage.setItem('hayaletAvcilariDil', 'tr');
    localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof drawBot === 'function' && !!window.UcAvci);
  await p.waitForFunction(() => window.UcAvci.hazir === true, null, { timeout: 15000 });
  await p.evaluate(() => {
    window.__kur = (tur = null) => {
      if (game.running) endGame(false);
      online.mode = null;
      startGame(tur ? { tur: true, ulke: ulkeKodla(tur).sira } : undefined);
      game.paused = true; game.ghosts = []; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9;
      game.player.invuln = 1e9; game.player.dead = false; game.player.dusus = null;
      game.level = tur ? ulkeKodla(tur).sira : 1; buildWalls(); buildWaters(); buildHazards();
      game.ghosts = []; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9;
      return game;
    };
    window.__bekle = async (k) => { for (let i = 0; i < 100; i++) { if (gorsel(k)) return true; await new Promise((r) => setTimeout(r, 50)); } return false; };
    // ucCizOlc çağrılarını kaydet
    window.__cagri = [];
    const asil = window.UcAvci.ciz;
    window.UcAvci.ciz = function (ctx, o) { window.__cagri.push({ charKey: o && o.charKey, ulke: o && o.ulke, kimlik: o && o.kimlik }); return asil.apply(this, arguments); };
    window.__asilCiz = asil;
    window.__bot = () => ({ x: 100, y: 100, r: 18, hp: 10, maxHp: 10, walkTimer: 0, lastFire: 0, aimRaise: 0, shootRecoil: 0, hitFlash: 0 });
    window.__piksel = (b0) => {
      const cv = document.createElement('canvas'); cv.width = 200; cv.height = 200; const c = cv.getContext('2d');
      game.bot = b0 || __bot(); drawBot(c, game.bot);
      const d = c.getImageData(0, 0, 200, 200).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 8) n++;
      return { n, veri: d };
    };
    window.__bekleKare = async (ms = 60) => { await new Promise((r) => setTimeout(r, ms)); UcAvci.kareBitti(10); };
  });

  const kodlar = await p.evaluate(() => ULKELER.map((u) => u.kod));
  assert.equal(kodlar.length, 51);
  const tablo = await p.evaluate(() => {
    const t = window.UcAvci.ulkeBotTablo, aile = new Set(), tum = {};
    for (const [k, v] of Object.entries(t)) { tum[k] = { ton: v.ton, n: v.ogeler.length, f: v.ogeler.map((o) => o.f) }; v.ogeler.forEach((o) => aile.add(o.f)); }
    return { tum, aile: [...aile].sort() };
  });

  // 1) Tablo: 51 ülkenin hepsi eşlenmiş (ton + 1-3 öğe), aile sayısı 10-14, ülkeler arası farklı kombinasyon
  sina('51 ülkenin hepsinin tabloda eşlemesi var (gövde tonu + 1-3 aksesuar öğesi)', () => {
    const eksik = kodlar.filter((k) => !tablo.tum[k]);
    assert.deepEqual(eksik, []);
    assert.equal(Object.keys(tablo.tum).length, 51);
    for (const k of kodlar) { const v = tablo.tum[k]; assert.match(v.ton, /^#[0-9a-f]{6}$/i, k); assert.ok(v.n >= 1 && v.n <= 3, `${k}: ${v.n}`); }
  });
  sina('aksesuar ailesi sayısı 10-14 ve ülkeler farklı aile/renk bileşimi taşır', () => {
    assert.ok(tablo.aile.length >= 10 && tablo.aile.length <= 14, tablo.aile.join(','));
    const imza = new Set(kodlar.map((k) => tablo.tum[k].f.join('+') + '|' + tablo.tum[k].ton));
    assert.ok(imza.size >= 45, `ayrı imza: ${imza.size}`);
  });
  sina('yasak öğe yok: tabloda bayrak, yazı, dinî simge, silah ailesi bulunmaz', () => {
    for (const a of tablo.aile) assert.ok(!/bayrak|yazi|haç|hilal|silah|kama|hancer/i.test(a), a);
  });

  // 2) Dünya Turu: bot 3D yoldan (ucCizOlc → UcAvci.ciz) çizilir ve ülke kodu geçer
  const GRUP = ['TR', 'GB', 'MX', 'VN', 'IN', 'BR', 'KE'];
  const tur = await p.evaluate(async (grup) => {
    const s = {};
    for (const k of grup) {
      __kur(k);
      await __bekle(`bot-${k.toLowerCase()}`);
      __cagri.length = 0;
      let son = null;
      for (let i = 0; i < 4; i++) { son = __piksel(); await __bekleKare(); }
      const c = __cagri.filter((x) => x.kimlik === 'bot');
      s[k] = { cagri: c.length, ulke: c.length ? c[c.length - 1].ulke : null, piksel: son.n, hazirlandi: UcAvci._test.ulkeBotAksesuar(k) };
    }
    return s;
  }, GRUP);
  sina('Dünya Turu\'nda bot 3D yoldan çizilir (UcAvci.ciz çağrılır) ve ülke kodu geçer', () => {
    for (const k of GRUP) { assert.ok(tur[k].cagri >= 1, `${k}: çağrı yok`); assert.equal(tur[k].ulke, k); assert.ok(tur[k].piksel > 200, `${k}: piksel ${tur[k].piksel}`); }
  });
  sina('aksesuar nesnesi modelde var (baş ve gövde kemiğine bağlı ağ) ve ülkeler arası farklı', () => {
    const imza = new Set();
    for (const k of GRUP) {
      const a = tur[k].hazirlandi;
      assert.equal(a.ulke, k);
      assert.ok(a.omuzSag >= 2, `${k}: omuzluk yok (${a.omuzSag})`); // kol + gövde tonlu omuzluk
      assert.ok(a.bas + a.govde >= 4, `${k}: aksesuar ağı yok`);
      imza.add(JSON.stringify(a));
    }
    assert.ok(imza.size >= 3, `ayrı model imzası: ${imza.size}`);
  });

  // 3) Ağ ölçüm: model üçgen/parça sayısı ülkeler arasında farklı; klasik bot ülkesiz
  const model = await p.evaluate((grup) => {
    const o = { klasik: UcAvci._test.modelSay('bot', 0, ''), klasikGlb: !!UcAvci._test.rigAl('bot', 0, '').glb, ulkeGlb: [] };
    for (const k of grup) { o[k] = UcAvci._test.modelSay('bot', UcAvci.ulkeBotNo(k), ''); if (UcAvci._test.rigAl('bot', UcAvci.ulkeBotNo(k), '').glb) o.ulkeGlb.push(k); }
    return o;
  }, GRUP);
  // MSH2: klasik bot (kostüm 1) Meshy GLB'si yüklüyse onun üçgen sayısı kod iskeletiyle kıyaslanmaz (çok daha yoğun ağ);
  // ülke botları kod iskeletinde kalır. Kod iskeletli klasik botla kıyas yalnız GLB yokken yapılır.
  sina('ülke botları kod iskeletinde; (GLB yokken) klasik bottan fazla parça/üçgen taşır; ülkeler farklı üçgen sayısında', () => {
    const ucg = new Set();
    assert.deepEqual(model.ulkeGlb, [], 'ülke botu GLB\'ye geçmemeli');
    for (const k of GRUP) {
      if (!model.klasikGlb) { assert.ok(model[k].parca > model.klasik.parca - 1, k); assert.ok(model[k].ucgen > model.klasik.ucgen * 0.9, `${k}: ${model[k].ucgen} / ${model.klasik.ucgen}`); }
      ucg.add(model[k].ucgen);
    }
    assert.ok(ucg.size >= 5, `ayrı üçgen sayısı: ${ucg.size}`);
  });

  // 4) Görüntü: aynı pozda TR botu klasik bottan, GB botu TR botundan farklı pikseller basar
  const fark = await p.evaluate(async () => {
    const al = async (k) => { if (k) __kur(k); else __kur(null); await __bekleKare(); let s; for (let i = 0; i < 3; i++) { s = __piksel(); await __bekleKare(); } return s.veri; };
    const kl = await al(null), tr = await al('TR'), gb = await al('GB');
    const say = (a, c) => { let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - c[i]) + Math.abs(a[i + 1] - c[i + 1]) + Math.abs(a[i + 2] - c[i + 2]) > 60) n++; return n; };
    return { klTr: say(kl, tr), trGb: say(tr, gb) };
  });
  sina('görüntü: TR botu klasik bottan ve GB botu TR botundan belirgin farklı (yüzlerce piksel)', () => {
    assert.ok(fark.klTr > 150, `klasik/TR: ${fark.klTr}`);
    assert.ok(fark.trGb > 150, `TR/GB: ${fark.trGb}`);
  });

  // 5) Klasik oyun: ülke geçmez, aksesuar yok
  const klasik = await p.evaluate(async () => {
    __kur(null); __cagri.length = 0;
    for (let i = 0; i < 3; i++) { __piksel(); await __bekleKare(); }
    const c = __cagri.filter((x) => x.kimlik === 'bot');
    return { cagri: c.length, ulke: c.map((x) => x.ulke), model: UcAvci._test.modelSay('bot', 0, ''), ulkeResmi: ulkeKarakterAnahtari('bot') };
  });
  sina('klasik oyunda bot 3D çizilir ama ülke geçmez; aksesuarsız bot modeli', () => {
    assert.ok(klasik.cagri >= 1);
    assert.deepEqual(klasik.ulke.filter((u) => u !== undefined), []);
    assert.equal(klasik.ulkeResmi, null);
    assert.ok(klasik.model.parca > 0);
  });

  // 6) 3D kapalıyken KAR1 ülke resmine düşer; açılınca 3D'ye döner
  const yedek = await p.evaluate(async () => {
    __kur('JP'); await __bekle('bot-jp'); await __bekle('hayalet-normal-jp');
    const yol = [];
    const gk = window.gorselKutuya;
    window.gorselKutuya = function (c, k) { yol.push(k); return gk.apply(this, arguments); };
    UcAvci.kapat();
    const kapaliPiksel = __piksel().n;
    window.gorselKutuya = gk;
    const kapali = { yol: yol.slice(), piksel: kapaliPiksel, hazir: UcAvci.hazir };
    UcAvci.ac();
    const ac = UcAvci.ciz; UcAvci.ciz = function (c, o) { __cagri.push({ charKey: o && o.charKey, ulke: o && o.ulke, kimlik: o && o.kimlik }); return ac.apply(this, arguments); }; // ac() ciz'i yeniden atar: gözlemci yeniden sarılır
    __cagri.length = 0;
    for (let i = 0; i < 3; i++) { __piksel(); await __bekleKare(); }
    return { kapali, acik: __cagri.filter((x) => x.kimlik === 'bot').map((x) => x.ulke), hazir: UcAvci.hazir };
  });
  sina('3D kapalıyken Dünya Turu botu ülke resmine düşer (bot-jp); 3D açılınca yine 3D ve ülke JP', () => {
    assert.equal(yedek.kapali.hazir, false, JSON.stringify(yedek));
    assert.ok(yedek.kapali.yol.includes('bot-jp'), `yol: ${yedek.kapali.yol}`);
    assert.ok(yedek.kapali.piksel > 200, JSON.stringify(yedek));
    assert.equal(yedek.hazir, true);
    assert.ok(yedek.acik.length >= 1 && yedek.acik.every((u) => u === 'JP'), `açık: ${yedek.acik}`);
  });

  // 7) Bellek: ülke giriş sırasıyla en çok 3 ülke iskeleti tutulur, oyun karesinde yeniden kurulum yok (girişte kurulur)
  const bellek = await p.evaluate(async () => {
    const kurulum = [];
    for (const k of ['TR', 'UA', 'PL', 'DE', 'GB']) {
      const t0 = performance.now(); __kur(k); const kurMs = performance.now() - t0;
      await __bekleKare(80);
      const once = UcAvci._test.ulkeRigler().length;
      const t1 = performance.now(); for (let i = 0; i < 2; i++) { __piksel(); await __bekleKare(20); }
      kurulum.push({ k, once, kurMs: Math.round(kurMs), rigler: UcAvci._test.ulkeRigler().slice() });
    }
    return kurulum;
  });
  sina('ülke botu iskeleti en çok 3 ülke bellekte; son ülke (GB) hazır, en eski (TR) atılmış', () => {
    for (const x of bellek) assert.ok(x.rigler.length <= 3, `${x.k}: ${x.rigler}`);
    const son = bellek[bellek.length - 1].rigler;
    assert.ok(son.length <= 3 && son.some((r) => r.startsWith('bot|')), `${son}`);
    assert.ok(!son.includes(`bot|${1}|`), 'TR hâlâ bellekte');
  });
  sina('ülkeye girişte (harita kurulurken) iskelet zaten kurulmuş: ilk çizimden önce rigler listesinde', () => {
    for (const x of bellek) assert.ok(x.once >= 1, `${x.k}: girişte kurulmadı`);
  });

  // 8) 390x844: Dünya Turu'nda TR ve GB botu (ekran görüntüsü) + yürüme/nişan karelerinde model aksesuarla birlikte oynar
  if (GORUNTU) {
    fs.mkdirSync(GORUNTU, { recursive: true });
    for (const k of ['TR', 'GB']) {
      const seri = await p.evaluate(async (kod) => {
        __kur(kod); await __bekle(`bot-${kod.toLowerCase()}`);
        const cv = document.createElement('canvas'); cv.width = 6 * 220; cv.height = 260; const c = cv.getContext('2d');
        c.fillStyle = '#31483a'; c.fillRect(0, 0, cv.width, cv.height);
        const kareler = [
          { walkTimer: 0, aimRaise: 0 }, { walkTimer: 0.03, aimRaise: 0 }, { walkTimer: 0.09, aimRaise: 0 },
          { walkTimer: 0.14, aimRaise: 0 }, { walkTimer: 0, aimRaise: 1 }, { walkTimer: 0, aimRaise: 1, shootRecoil: 1 },
        ];
        for (let i = 0; i < kareler.length; i++) {
          for (let t = 0; t < 4; t++) {
            c.save(); c.translate(i * 220 + 110, 150); c.scale(3.4, 3.4);
            game.bot = Object.assign(__bot(), kareler[i]); game.player.x = 160; game.player.y = 140; game.bot.x = 0; game.bot.y = 0;
            drawBot(c, game.bot); c.restore();
            await __bekleKare(70);
          }
        }
        return cv.toDataURL('image/png');
      }, k);
      fs.writeFileSync(path.join(GORUNTU, `bot-${k.toLowerCase()}-390.png`), Buffer.from(seri.split(',')[1], 'base64'));
    }
    // Sayfa ekran görüntüsü: Dünya Turu haritasında bot oyuncunun yanında
    for (const k of ['TR', 'GB']) {
      await p.evaluate(async (kod) => {
        __kur(kod); await __bekle(`bot-${kod.toLowerCase()}`);
        game.paused = false; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9;
        game.bot = Object.assign(__bot(), { x: game.player.x + 60, y: game.player.y + 10 });
      }, k);
      await p.waitForTimeout(1500);
      await p.screenshot({ path: path.join(GORUNTU, `sayfa-${k.toLowerCase()}-390x844.png`) });
      await p.evaluate(() => { game.paused = true; });
    }
  }

  sina('sayfada hata yok', () => { assert.deepEqual(hatalar, []); });
} finally {
  await b.close();
  await new Promise((r) => sunucu.close(r));
}
for (const s of sonuclar) console.log(s);
if (sonuclar.some((s) => s.startsWith('✗'))) process.exit(1);
