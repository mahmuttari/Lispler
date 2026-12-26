// CIM1: ülkeye özgü saklanma çimi.
// (1) cim_istem_uret.py çalışır: 9 pafta, 51 ülke, her ülke bir kez, sıra kutlama_istem_uret.py SAHNE ile aynı.
// (2) cim_kes.py: sınama içinde Pillow'la çizilen sahte 1536x1024 pafta (geçici klasör; www'ye yazılmaz) → 6 webp, köşeler saydam,
//     koyu çizginin içindeki küçük beyaz parıltı kalır, yapraklar arasındaki kapalı beyaz cep (>= 25 px) saydam olur, en uzun kenar 256 px.
// (3) Oyunda: Dünya Turu TR'de sahte cim-TR resmiyle çalı yerine çim; içerideyken silüet tuvali ve ön yapraklar, gözler yok;
//     dışarıdayken normal; resim yokken eski çalı ve gözler; sayfa hatası yok.
// Çalıştırma: node test/cim1.test.mjs (PYTHON ortam değişkeniyle python komutu seçilebilir)
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const WWW = path.join(KOK, 'www');
const PY = process.env.PYTHON || 'python3';
const sonuc = [], hatalar = [];
const py = (args) => spawnSync(PY, args, { cwd: KOK, encoding: 'utf8' });

// ---- (1) istem dosyası ----
const r1 = py([path.join(KOK, 'araclar', 'cim_istem_uret.py')]);
sonuc.push([`cim_istem_uret.py çalışır (çıkış ${r1.status})`, r1.status === 0]);
if (r1.status !== 0) console.log(r1.stderr || r1.error);
let istem = '';
try { istem = fs.readFileSync(path.join(KOK, 'gorsel', 'CHATGPT-ISTEMI-CIM.md'), 'utf8'); } catch (_) {}
const paftalar = [...istem.matchAll(/^### (CM\d+): (.+)$/gm)];
const kodlar = paftalar.flatMap((m) => m[2].split(',').map((s) => s.trim()));
sonuc.push([`9 pafta CM01-CM09 (${paftalar.length})`, paftalar.length === 9 && paftalar.every((m, i) => m[1] === 'CM' + String(i + 1).padStart(2, '0'))]);
sonuc.push([`51 ülke, her ülke bir kez (${kodlar.length}, tekil ${new Set(kodlar).size})`, kodlar.length === 51 && new Set(kodlar).size === 51]);
const kutlama = fs.readFileSync(path.join(KOK, 'araclar', 'kutlama_istem_uret.py'), 'utf8');
const sahne = [...kutlama.matchAll(/^ \('([A-Z]{2})',/gm)].map((m) => m[1]);
sonuc.push(['ülke kodları ve sırası kutlama SAHNE ile aynı', sahne.length === 51 && sahne.join() === kodlar.join()]);
sonuc.push(['her paftada 1536x1024 beyaz zemin istemi', (istem.match(/ONE image 1536x1024, pure flat white #FFFFFF/g) || []).length === 9]);

// ---- (2) kesim (geçici klasör) ----
const gecici = fs.mkdtempSync(path.join(os.tmpdir(), 'cim1-'));
const listeYol = path.join(WWW, 'gorsel', 'liste.js');
const listeOnce = fs.existsSync(listeYol) ? fs.readFileSync(listeYol, 'utf8') : null;
const wwwTR = path.join(WWW, 'gorsel', 'cim-TR.webp');
const wwwOnce = fs.existsSync(wwwTR) ? fs.statSync(wwwTR).mtimeMs : null;
const PAFTA_PY = [
  'import sys',
  'from PIL import Image, ImageDraw',
  'im = Image.new("RGB", (1536, 1024), (255, 255, 255))',
  'd = ImageDraw.Draw(im)',
  'H, G = 452, 40',
  'for j in range(2):',
  '    for i in range(3):',
  '        x0, y0 = G + i * (H + G), G + j * (H + G)',
  '        k = (x0 + 70, y0 + 110, x0 + H - 70, y0 + H - 40)',
  '        d.ellipse(k, fill=(70, 150, 60), outline=(26, 16, 48), width=5)',
  '        cx, cy = (k[0] + k[2]) // 2, (k[1] + k[3]) // 2',
  '        d.ellipse((cx - 2, cy - 2, cx + 2, cy + 2), fill=(255, 255, 255))',
  '        d.ellipse((cx - 14, cy - 74, cx + 14, cy - 46), fill=(255, 255, 255))',
  'im.save(sys.argv[1])',
].join('\n');
const OKU_PY = [
  'import sys, json',
  'from PIL import Image',
  'out = {}',
  'for u in sys.argv[2:]:',
  '    im = Image.open(sys.argv[1] + "/cim-" + u + ".webp").convert("RGBA")',
  '    w, h = im.size',
  '    a = im.getchannel("A")',
  '    out[u] = {"w": w, "h": h, "kose": [a.getpixel((0, 0)), a.getpixel((w - 1, 0)), a.getpixel((0, h - 1)), a.getpixel((w - 1, h - 1))], "orta": a.getpixel((w // 2, h // 2)), "cep": a.getpixel((w // 2, h // 2 - round(60 * (w - 4) / 313)))}',
  'print(json.dumps(out))',
].join('\n');
const ULKELER = ['TR', 'UA', 'PL', 'DE', 'GB', 'FR'];
const cikti = path.join(gecici, 'cikti');
const r2 = py(['-c', PAFTA_PY, path.join(gecici, 'CM01.png')]);
sonuc.push([`sahte pafta çizildi (Pillow, çıkış ${r2.status})`, r2.status === 0]);
if (r2.status !== 0) console.log(r2.stderr || r2.error);
const r3 = py([path.join(KOK, 'araclar', 'cim_kes.py'), '--girdi', gecici, '--cikis', cikti, 'CM01']);
sonuc.push([`cim_kes.py çalışır (çıkış ${r3.status})`, r3.status === 0]);
if (r3.status !== 0) console.log(r3.stderr || r3.error);
const dosyalar = fs.existsSync(cikti) ? fs.readdirSync(cikti).filter((f) => f.endsWith('.webp')) : [];
sonuc.push([`6 webp yazıldı (${dosyalar.length})`, dosyalar.length === 6 && ULKELER.every((u) => dosyalar.includes(`cim-${u}.webp`))]);
let bilgi = {};
if (dosyalar.length) { const r4 = py(['-c', OKU_PY, cikti, ...ULKELER]); try { bilgi = JSON.parse(r4.stdout); } catch (_) { console.log(r4.stderr); } }
const hepsi = ULKELER.every((u) => bilgi[u]);
sonuc.push(['en uzun kenar 256 px', hepsi && ULKELER.every((u) => Math.max(bilgi[u].w, bilgi[u].h) === 256)]);
sonuc.push(['köşe pikselleri saydam', hepsi && ULKELER.every((u) => bilgi[u].kose.every((a) => a <= 8))]);
sonuc.push(['çizginin içindeki beyaz saydam yapılmadı', hepsi && ULKELER.every((u) => bilgi[u].orta >= 240)]);
sonuc.push(['yaprak arasındaki kapalı beyaz cep saydam', hepsi && ULKELER.every((u) => bilgi[u].cep <= 8)]);
const listeSonra = fs.existsSync(listeYol) ? fs.readFileSync(listeYol, 'utf8') : null;
const wwwSonra = fs.existsSync(wwwTR) ? fs.statSync(wwwTR).mtimeMs : null;
sonuc.push(['www ve liste.js değişmedi', listeOnce === listeSonra && wwwOnce === wwwSonra]);
fs.rmSync(gecici, { recursive: true, force: true });

// ---- (3) oyun ----
let chromium;
try { ({ chromium } = await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright')); }
catch (_) { ({ chromium } = await import(pathToFileURL('/opt/node22/lib/node_modules/playwright/index.mjs').href)); }
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.m4a': 'audio/mp4', '.webp': 'image/webp' };
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;
const CR = process.env.CHROMIUM || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);
const b = await chromium.launch(CR ? { executablePath: CR } : {});
try {
  const p = await b.newPage({ viewport: { width: 844, height: 390 } });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof caliSiluetMi === 'function' && typeof caliOnCiz === 'function' && typeof ulkeSirada === 'function');
  const ilk = await p.evaluate(() => {
    online.mode = null;
    // depodaki gerçek cim-TR (liste/gorsel) sınamayı etkilemesin: resim yalnız sınamanın verdiği paketten gelir
    try { if (typeof GORSEL_LISTESI === 'object' && GORSEL_LISTESI) delete GORSEL_LISTESI['cim-TR']; } catch (_) {}
    const eskiGorsel = window.gorsel;
    if (typeof eskiGorsel === 'function') window.gorsel = function (k, ...a) { return /^cim-/.test(String(k)) ? null : eskiGorsel.call(this, k, ...a); };
    CIM.resimler = {};
    let sira = 1;
    for (let i = 1; i <= ULKE_SAYISI; i++) if (ulkeSirada(i).kod === 'TR') { sira = i; break; }
    startGame({ tur: true, ulke: sira });
    game.paused = true; game.bot = null; game.bot2 = null; game.ghosts = []; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9;
    const P = game.player;
    game.calilar = [{ x: P.x, y: P.y, tohum: 0 }]; game._caliSular = game.waters;
    window.__goz = 0;
    const eskiGoz = window.caliGozleri;
    window.caliGozleri = function (...a) { window.__goz++; return eskiGoz.apply(this, a); };
    window.__olc = () => {
      for (const k of ['cimSay', 'yedekSay', 'siluetSay', 'onSay']) CIM[k] = 0;
      window.__goz = 0;
      render();
      return { cim: CIM.cimSay, yedek: CIM.yedekSay, siluet: CIM.siluetSay, on: CIM.onSay, goz: window.__goz, kurulum: CIM.tuvalKurulum };
    };
    P.gizli = true; P.gizliCali = game.calilar[0]; P.gizliSure = 1;
    return { kod: turUlkesi() && turUlkesi().kod, olc: __olc() };
  });
  sonuc.push([`Dünya Turu TR açıldı (${ilk.kod})`, ilk.kod === 'TR']);
  sonuc.push([`resim yokken eski çalı ve gözler (${JSON.stringify(ilk.olc)})`, ilk.olc.yedek > 0 && ilk.olc.cim === 0 && ilk.olc.siluet === 0 && ilk.olc.goz > 0]);
  await p.evaluate(() => {
    const cv = document.createElement('canvas'); cv.width = 120; cv.height = 128;
    const c = cv.getContext('2d'); c.fillStyle = '#3f9a3a'; c.strokeStyle = '#14532d'; c.lineWidth = 3;
    c.beginPath(); c.ellipse(60, 70, 52, 54, 0, 0, Math.PI * 2); c.fill(); c.stroke();
    window.GORSEL_PAKET = window.GORSEL_PAKET || {};
    window.GORSEL_PAKET['cim-TR'] = cv.toDataURL('image/png');
    CIM.resimler = {};
    cimResmi();
  });
  await p.waitForFunction(() => !!cimResmi(), null, { timeout: 5000 });
  const dis = await p.evaluate(() => { const P = game.player, c = game.calilar[0]; P.gizli = false; P.x = c.x + 160; P.y = c.y; return __olc(); });
  sonuc.push([`dışarıdayken çalı yerine çim, silüet yok (${JSON.stringify(dis)})`, dis.cim > 0 && dis.yedek === 0 && dis.siluet === 0 && dis.on === 0]);
  const ic = await p.evaluate(() => {
    const P = game.player, c = game.calilar[0];
    P.x = c.x; P.y = c.y; P.gizli = true; P.gizliCali = c; P.gizliSure = 1; P.invuln = 0;
    const a = __olc(), b2 = __olc();
    P.gizli = false;
    const icerde = __olc();
    return { a, b: b2, icerde, tuval: !!CIM.tuval };
  });
  sonuc.push([`saklanınca silüet tuvali ve ön yapraklar (${JSON.stringify(ic.a)})`, ic.a.siluet >= 1 && ic.a.on >= 1 && ic.a.cim >= 1]);
  sonuc.push(['silüet yolunda gözler çizilmez', ic.a.goz === 0 && ic.b.goz === 0]);
  sonuc.push([`silüet tuvali yeniden kullanılır (kurulum ${ic.b.kurulum})`, ic.tuval && ic.b.kurulum === 1]);
  sonuc.push(['saklanmadan çimin içindeyken de silüet', ic.icerde.siluet >= 1 && ic.icerde.on >= 1]);
  // Çizim sırası ve piksel sınaması: avcı sabit bir dikdörtgenle çizilir (ayak y+14), ışık halkası kapalı
  const pk = await p.evaluate(() => {
    const P = game.player, c = game.calilar[0];
    P.x = c.x; P.y = c.y + 4; P.gizli = false; P.invuln = 0; P.invisibleUntil = 0;
    const eskiCiz = window.drawCharacter, eskiIsik = window.isikHalkasiCiz;
    window.drawCharacter = function (cx, ck, ci, x, y) { cx.save(); cx.fillStyle = '#e11d48'; cx.fillRect(x - 15, y - 56, 30, 70); cx.restore(); };
    window.isikHalkasiCiz = null;
    CIM.iz.length = 0;
    try { __olc(); } finally { window.drawCharacter = eskiCiz; window.isikHalkasiCiz = eskiIsik; }
    const iz = CIM.iz.slice();
    const ctx = game.ctx, m = ctx.getTransform(), cam = game.camera;
    const ek = (wx, wy) => [Math.round(m.a * (wx - cam.x) + m.e), Math.round(m.d * (wy - cam.y) + m.f)];
    const oran = (x0, y0, x1, y1, f) => {
      const [a, b0] = ek(x0, y0), [a1, b1] = ek(x1, y1);
      const v = ctx.getImageData(a, b0, Math.max(1, a1 - a), Math.max(1, b1 - b0)).data;
      let n = 0, t = 0;
      for (let i = 0; i < v.length; i += 4) { t++; if (f(v[i], v[i + 1], v[i + 2])) n++; }
      return t ? n / t : 0;
    };
    const H = CIM.boy, ayak = c.y + CIM.ayak, ust = ayak - H;
    const koyu = (r, g, b) => r < 80 && g < 90 && b < 110 && r + g + b < 220;
    const yesil = (r, g, b) => (g > r + 25 && g > b + 25) || (r > 150 && g > 150 && b < 110);
    return {
      iz,
      siluet: oran(c.x - 8, ust + H * 0.35, c.x + 8, ust + H * 0.5, koyu),
      on: oran(c.x - 8, ayak - H * CIM.onAlt + 4, c.x + 8, ayak - 4, yesil),
    };
  });
  const ia = pk.iz.indexOf('arka'), is = pk.iz.indexOf('siluet'), io = pk.iz.lastIndexOf('on');
  sonuc.push([`çizim sırası arka → silüet → ön (${pk.iz.join(',')})`, ia >= 0 && ia < is && is < io && pk.iz.filter((s) => s === 'arka').length === 1]);
  sonuc.push([`çimin üst yarısında silüet görünür (oran ${pk.siluet.toFixed(2)})`, pk.siluet > 0.05]);
  sonuc.push([`alt %40 bantta silüetin önünde ot (oran ${pk.on.toFixed(2)})`, pk.on > 0.05]);
  // GERÇEK avcı çizimiyle (drawCharacter değiştirilmeden) piksel sınaması; önce avcı çizimi (3D ya da durağan kare) hazır olsun
  const cizimHazir = await p.waitForFunction(() => {
    const P = game.player, cv = document.createElement('canvas'); cv.width = 160; cv.height = 175;
    const c = cv.getContext('2d');
    try { drawCharacter(c, P.charKey, P.costumeIdx, 80, 115, 70, 0, 0, 0, 0, '', false, 0, 'ben', null, false, true); } catch (_) { return false; }
    const v = c.getImageData(0, 0, 160, 175).data; let n = 0;
    for (let i = 3; i < v.length; i += 4) if (v[i] > 128) n++;
    return n > 200;
  }, null, { timeout: 30000, polling: 250 }).then(() => true, () => false);
  sonuc.push(['gerçek avcı çizimi hazır', cizimHazir]);
  // Ölçüm SAHNE TUVALİNİN ekran piksellerinden (ara silüet tuvalinden değil): çim kutusunun üst yarısı kamera ile ekrana çevrilir
  const gercek = await p.evaluate(() => {
    const P = game.player, c = game.calilar[0], ctx = game.ctx, cam = game.camera;
    const eskiIsik = window.isikHalkasiCiz; window.isikHalkasiCiz = null;
    const im = cimResmi();
    const iw = im.naturalWidth || im.width || 1, ih = im.naturalHeight || im.height || 1;
    let H = CIM.boy, W = H * iw / ih;
    if (W > CALI.r * 3.4) { H *= CALI.r * 3.4 / W; W = CALI.r * 3.4; }
    const ust = c.y + CIM.ayak - H;
    // koyu mor-siyah silüet (#1a1030, altında mor parıltı): mavi yeşilden baskın, parlaklık düşük; çimin koyu yeşil çizgisi sayılmaz
    const koyu = (r, g, b) => r + g + b < 220 && b > g && r < 90;
    const doluluk = () => {
      const t = CIM.tuval, tc = CIM.tuvalCtx;
      if (!t || !tc) return 0;
      const v = tc.getImageData(0, 0, t.width, t.height).data; let n = 0;
      for (let i = 3; i < v.length; i += 4) if (v[i] > 100) n++;
      return n / (v.length / 4);
    };
    const olc = () => {
      __olc();
      const m = ctx.getTransform();
      const ek = (wx, wy) => [Math.round(m.a * (wx - cam.x) + m.e), Math.round(m.d * (wy - cam.y) + m.f)];
      // avcının gövdesinin düştüğü yer: çim kutusunun orta-üst kısmı (yatayda ortadaki %40, dikeyde %30-%55)
      const [a, b0] = ek(c.x - W * 0.2, ust + H * 0.3), [a1, b1] = ek(c.x + W * 0.2, ust + H * 0.55);
      const v = ctx.getImageData(a, b0, Math.max(1, a1 - a), Math.max(1, b1 - b0)).data;
      let n = 0, t = 0;
      for (let i = 0; i < v.length; i += 4) { t++; if (koyu(v[i], v[i + 1], v[i + 2])) n++; }
      return t ? n / t : 0;
    };
    const sahne = () => {
      P.x = c.x; P.y = c.y - 10; P.gizli = true; P.gizliCali = c; P.gizliSure = 1; P.invuln = 0; P.invisibleUntil = 0;
      const ic = olc(), siluet = CIM.siluetSay, goz = window.__goz, tuval = doluluk();
      P.gizli = false; P.x = c.x + 160; P.y = c.y;
      const dis = olc();
      return { ic, dis, siluet, goz, tuval };
    };
    const eskiKat = COZ.kat;
    try {
      const tam = sahne();
      COZ.kat = 0.75; resizeCanvas(); // düşük çözünürlük katı (cihazdaki çözünürlük koruması)
      const dusuk = sahne();
      return { tam, dusuk };
    } finally { COZ.kat = eskiKat; resizeCanvas(); window.isikHalkasiCiz = eskiIsik; }
  });
  for (const [ad, g] of [['tam çözünürlük', gercek.tam], ['çözünürlük katı 0,75', gercek.dusuk]]) {
    sonuc.push([`gerçek drawCharacter (${ad}): ara silüet tuvali dolu (oran ${g.tuval.toFixed(3)})`, g.tuval > 0.02]);
    sonuc.push([`gerçek drawCharacter (${ad}): gizliyken çimin orta-üst kısmında koyu silüet (ekran, gizli ${g.ic.toFixed(3)} − dışarıda ${g.dis.toFixed(3)})`, g.ic - g.dis > 0.1 && g.siluet >= 1 && g.goz === 0]);
    sonuc.push([`gerçek drawCharacter (${ad}): avcı dışarıdayken aynı bölgede silüet yok (oran ${g.dis.toFixed(3)})`, g.dis < 0.05]);
  }
  const yok = await p.evaluate(() => {
    delete window.GORSEL_PAKET['cim-TR']; CIM.resimler = {};
    const P = game.player, c = game.calilar[0]; P.x = c.x; P.y = c.y; P.gizli = true; P.gizliCali = c; P.gizliSure = 1;
    return { im: !!cimResmi(), olc: __olc() };
  });
  sonuc.push([`resim kalkınca yine eski çalı yolu (${JSON.stringify(yok.olc)})`, !yok.im && yok.olc.yedek > 0 && yok.olc.cim === 0 && yok.olc.siluet === 0 && yok.olc.goz > 0]);
  sonuc.push(['sayfa hatası yok', hatalar.length === 0]);
} finally { await b.close(); sunucu.close(); }
let k = 0; for (const [ad, ok] of sonuc) { console.log(`${ok ? '✓' : '✗'} ${ad}`); if (!ok) k++; }
if (hatalar.length) console.log(hatalar.join('\n'));
console.log(k ? `HATA: ${k} sınama` : `TAMAM: ${sonuc.length} sınama`); process.exit(k ? 1 : 0);
