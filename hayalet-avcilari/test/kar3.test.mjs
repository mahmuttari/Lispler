// Hayalet Avcıları KAR3 (MSH5 sonrası): Dünya Turu'nda yardımcı bot, bot'un Meshy modeliyle 3D çizilir (ülke önbellek
// anahtarını ayırır; UBT1: gövde Meshy, ülkenin aksesuarları üstüne takılır, kod gövdesi yok); 3D kapalıyken bot'un durağan Meshy karesi basılır (kod çizimi/ülke resmi yok).
// Çalıştırma: node test/kar3.test.mjs (Playwright + Chromium; SwiftShader)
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

  // 1) Her ülkenin bot numarası var (önbellek anahtarı) ve ülke botu bot'un Meshy modelidir (tek model)
  const no = await p.evaluate((k) => ({ nolar: k.map((x) => UcAvci.ulkeBotNo(x)), model: k.map((x) => UcAvci._test.modelAnahtar('bot', UcAvci.ulkeBotNo(x))), klasik: UcAvci._test.modelAnahtar('bot', 0) }), kodlar);
  sina('51 ülkenin bot numarası var; hepsi bot\'un tek Meshy modelini kullanır (aksesuarlar ayrı parça; kod gövdesi yok)', () => {
    assert.equal(new Set(no.nolar).size, 51); assert.ok(no.nolar.every((n) => Number.isInteger(n) && n >= 1));
    assert.ok(no.model.every((m) => m === 'bot') && no.klasik === 'bot', JSON.stringify([no.klasik, [...new Set(no.model)]]));
  });

  // 2) Dünya Turu: bot 3D yoldan (ucCizOlc → UcAvci.ciz) çizilir ve ülke kodu geçer
  const GRUP = ['TR', 'GB', 'MX', 'VN', 'IN', 'BR', 'KE'];
  const tur = await p.evaluate(async (grup) => {
    const s = {};
    for (const k of grup) {
      __kur(k);
      __cagri.length = 0;
      let son = null;
      for (let i = 0; i < 4; i++) { son = __piksel(); await __bekleKare(); }
      const c = __cagri.filter((x) => x.kimlik === 'bot');
      s[k] = { cagri: c.length, ulke: c.length ? c[c.length - 1].ulke : null, piksel: son.n, model: UcAvci._test.modelHazir('bot', UcAvci.ulkeBotNo(k)) };
    }
    return s;
  }, GRUP);
  sina('Dünya Turu\'nda bot Meshy 3D yoldan çizilir (UcAvci.ciz çağrılır), ülke kodu geçer, model hazır', () => {
    for (const k of GRUP) { assert.ok(tur[k].cagri >= 1, `${k}: çağrı yok`); assert.equal(tur[k].ulke, k); assert.ok(tur[k].piksel > 200, `${k}: piksel ${tur[k].piksel}`); assert.equal(tur[k].model, true, k); }
  });

  // 3) Klasik oyun: ülke geçmez
  const klasik = await p.evaluate(async () => {
    __kur(null); __cagri.length = 0;
    for (let i = 0; i < 3; i++) { __piksel(); await __bekleKare(); }
    const c = __cagri.filter((x) => x.kimlik === 'bot');
    return { cagri: c.length, ulke: c.map((x) => x.ulke), ulkeResmi: ulkeKarakterAnahtari('bot') };
  });
  sina('klasik oyunda bot 3D çizilir ama ülke geçmez', () => {
    assert.ok(klasik.cagri >= 1);
    assert.deepEqual(klasik.ulke.filter((u) => u !== undefined), []);
    assert.equal(klasik.ulkeResmi, null);
  });

  // 4) 3D kapalıyken Dünya Turu botu bot'un durağan Meshy karesini basar (ülke resmi bot-jp yok, kod çizimi yok); açılınca 3D ve ülke JP
  const yedek = await p.evaluate(async () => {
    __kur('JP');
    const yol = [];
    const ctxProto = CanvasRenderingContext2D.prototype, asilDraw = ctxProto.drawImage;
    ctxProto.drawImage = function (im, ...r) { yol.push(im && (im.src || im.__kaynak) ? (im.src || im.__kaynak).split('/').pop() : 'tuval'); return asilDraw.call(this, im, ...r); };
    UcAvci.kapat();
    const kapaliPiksel = __piksel().n;
    ctxProto.drawImage = asilDraw;
    const kapali = { yol: yol.slice(), piksel: kapaliPiksel, hazir: UcAvci.hazir };
    UcAvci.ac();
    const ac = UcAvci.ciz; UcAvci.ciz = function (c, o) { __cagri.push({ charKey: o && o.charKey, ulke: o && o.ulke, kimlik: o && o.kimlik }); return ac.apply(this, arguments); }; // ac() ciz'i yeniden atar: gözlemci yeniden sarılır
    __cagri.length = 0;
    for (let i = 0; i < 3; i++) { __piksel(); await __bekleKare(); }
    return { kapali, acik: __cagri.filter((x) => x.kimlik === 'bot').map((x) => x.ulke), hazir: UcAvci.hazir };
  });
  sina('3D kapalıyken Dünya Turu botu Meshy durağan karesini basar (meshy-bot.webp; GL4: kare tablosu yok); 3D açılınca yine 3D ve ülke JP', () => {
    assert.equal(yedek.kapali.hazir, false, JSON.stringify(yedek));
    assert.ok(yedek.kapali.yol.includes('meshy-bot.webp') && !yedek.kapali.yol.some((y) => /^bot-[a-z]{2}\.webp$/.test(y)), `yol: ${yedek.kapali.yol}`);
    assert.ok(yedek.kapali.piksel > 200, JSON.stringify(yedek));
    assert.equal(yedek.hazir, true);
    assert.ok(yedek.acik.length >= 1 && yedek.acik.every((u) => u === 'JP'), `açık: ${yedek.acik}`);
  });

  sina('sayfada hata yok', () => { assert.deepEqual(hatalar, []); });
} finally {
  await b.close();
  await new Promise((r) => sunucu.close(r));
}
for (const s of sonuclar) console.log(s);
if (sonuclar.some((s) => s.startsWith('✗'))) process.exit(1);
