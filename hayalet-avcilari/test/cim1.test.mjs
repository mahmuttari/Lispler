// CIM1: ülkeye özgü saklanma çimi.
// (1) cim_istem_uret.py çalışır: 9 pafta, 51 ülke, her ülke bir kez, sıra kutlama_istem_uret.py SAHNE ile aynı.
// (2) cim_kes.py: sınama içinde Pillow'la çizilen sahte 1536x1024 pafta (geçici klasör; www'ye yazılmaz) → 6 webp, köşeler saydam,
//     koyu çizginin içindeki beyaz kalır, en uzun kenar 256 px.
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
  '        d.ellipse((cx - 24, cy - 24, cx + 24, cy + 24), fill=(255, 255, 255))',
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
  '    out[u] = {"w": w, "h": h, "kose": [a.getpixel((0, 0)), a.getpixel((w - 1, 0)), a.getpixel((0, h - 1)), a.getpixel((w - 1, h - 1))], "orta": a.getpixel((w // 2, h // 2))}',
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
const listeSonra = fs.existsSync(listeYol) ? fs.readFileSync(listeYol, 'utf8') : null;
const wwwSonra = fs.existsSync(wwwTR) ? fs.statSync(wwwTR).mtimeMs : null;
sonuc.push(['www ve liste.js değişmedi', listeOnce === listeSonra && wwwOnce === wwwSonra]);
fs.rmSync(gecici, { recursive: true, force: true });

// ---- (3) oyun ----
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.m4a': 'audio/mp4', '.webp': 'image/webp' };
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
try {
  const p = await b.newPage({ viewport: { width: 844, height: 390 } });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof caliSiluetMi === 'function' && typeof caliOnCiz === 'function' && typeof ulkeSirada === 'function');
  const ilk = await p.evaluate(() => {
    online.mode = null;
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
    const c = cv.getContext('2d'); c.fillStyle = '#3f9a3a'; c.strokeStyle = '#1a1030'; c.lineWidth = 3;
    c.beginPath(); c.ellipse(60, 70, 52, 54, 0, 0, Math.PI * 2); c.fill(); c.stroke();
    window.GORSEL_PAKET = window.GORSEL_PAKET || {};
    window.GORSEL_PAKET['cim-TR'] = cv.toDataURL('image/png');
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
  const yok = await p.evaluate(() => {
    delete window.GORSEL_PAKET['cim-TR']; CIM.resimler = {};
    const P = game.player; P.gizli = true;
    return { im: !!cimResmi(), olc: __olc() };
  });
  sonuc.push([`resim kalkınca yine eski çalı yolu (${JSON.stringify(yok.olc)})`, !yok.im && yok.olc.yedek > 0 && yok.olc.cim === 0 && yok.olc.siluet === 0 && yok.olc.goz > 0]);
  sonuc.push(['sayfa hatası yok', hatalar.length === 0]);
} finally { await b.close(); sunucu.close(); }
let k = 0; for (const [ad, ok] of sonuc) { console.log(`${ok ? '✓' : '✗'} ${ad}`); if (!ok) k++; }
if (hatalar.length) console.log(hatalar.join('\n'));
console.log(k ? `HATA: ${k} sınama` : `TAMAM: ${sonuc.length} sınama`); process.exit(k ? 1 : 0);
