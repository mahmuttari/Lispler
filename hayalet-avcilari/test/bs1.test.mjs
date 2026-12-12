// BS1: ülkeye özgü yol bordürleri ve kültürel semboller.
// (1) bs_istem_uret.py: 51 pafta BS01-BS51, her paftada 20 hücre tanımı, sıra kutlama SAHNE ile aynı;
//     bs-katalog.js 51 ülke × 20 öğe (10 bordür + 10 sembol), her ülkede tam 1 meshy:true, adlar boş değil ve tekrarsız.
// (2) bs_kes.py: Pillow'la çizilen sahte 5×4 pafta (geçici klasör, --cikis; www'ye yazılmaz) → 20 webp, köşeler saydam, kapalı cep saydam.
// Tarayıcı gerekmez. Çalıştırma: node test/bs1.test.mjs (PYTHON ortam değişkeniyle python komutu seçilebilir)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const WWW = path.join(KOK, 'www');
const PY = process.env.PYTHON || 'python3';
const sonuc = [];
const py = (args) => spawnSync(PY, args, { cwd: KOK, encoding: 'utf8' });
const iki = (n) => String(n).padStart(2, '0');

// ---- (1) istem dosyası ve katalog ----
const r1 = py([path.join(KOK, 'araclar', 'bs_istem_uret.py')]);
sonuc.push([`bs_istem_uret.py çalışır (çıkış ${r1.status})`, r1.status === 0]);
if (r1.status !== 0) console.log(r1.stderr || r1.error);
let istem = '';
try { istem = fs.readFileSync(path.join(KOK, 'gorsel', 'CHATGPT-ISTEMI-BS.md'), 'utf8'); } catch (_) {}
const basliklar = [...istem.matchAll(/^### (BS\d+): ([A-Z]{2}) — (.+)$/gm)];
sonuc.push([`51 pafta BS01-BS51 (${basliklar.length})`, basliklar.length === 51 && basliklar.every((m, i) => m[1] === 'BS' + iki(i + 1))]);
const kodlar = basliklar.map((m) => m[2]);
const kutlama = fs.readFileSync(path.join(KOK, 'araclar', 'kutlama_istem_uret.py'), 'utf8');
const sahne = [...kutlama.matchAll(/^ \('([A-Z]{2})',/gm)].map((m) => m[1]);
sonuc.push(['ülke kodları ve sırası kutlama SAHNE ile aynı', sahne.length === 51 && sahne.join() === kodlar.join()]);
const bloklar = istem.split(/^### /m).slice(1);
const hucreler = bloklar.map((b) => (b.match(/^- Cell \d+ /gm) || []).length);
sonuc.push(['her paftada 20 hücre tanımı', bloklar.length === 51 && hucreler.every((n) => n === 20)]);
sonuc.push(['her paftada 1536x1024 beyaz zemin, 5x4 ızgara istemi', (istem.match(/ONE image 1536x1024, pure flat white #FFFFFF/g) || []).length === 51 && (istem.match(/5 columns x 4 rows/g) || []).length === 51]);
let kat = null;
try { const w = {}; vm.runInNewContext(fs.readFileSync(path.join(WWW, 'gorsel', 'bs-katalog.js'), 'utf8'), { window: w }); kat = w.BS_KATALOG || null; } catch (e) { console.log(e.message); }
const kk = kat ? Object.keys(kat) : [];
sonuc.push([`bs-katalog.js 51 ülke, sıra SAHNE ile aynı (${kk.length})`, kk.length === 51 && kk.join() === sahne.join()]);
sonuc.push(['her ülkede 20 öğe: 10 bordür + 10 sembol', !!kat && kk.every((u) => Array.isArray(kat[u]) && kat[u].length === 20 && kat[u].slice(0, 10).every((o) => o.tur === 'bordur') && kat[u].slice(10).every((o) => o.tur === 'sembol'))]);
sonuc.push(['görsel adları bord-KOD-01..10 / semb-KOD-01..10', !!kat && kk.every((u) => kat[u].every((o, i) => o.gorsel === (i < 10 ? `bord-${u}-${iki(i + 1)}` : `semb-${u}-${iki(i - 9)}`)))]);
sonuc.push(['her ülkede tam 1 meshy:true (sembolde)', !!kat && kk.every((u) => kat[u].every((o) => typeof o.meshy === 'boolean') && kat[u].filter((o) => o.meshy).length === 1 && kat[u].find((o) => o.meshy).tur === 'sembol')]);
sonuc.push(['adlar Türkçe ve boş değil', !!kat && kk.every((u) => kat[u].every((o) => typeof o.ad === 'string' && o.ad.trim().length > 1))]);
sonuc.push(['ülke içinde ad tekrarı yok', !!kat && kk.every((u) => new Set(kat[u].map((o) => o.ad)).size === 20)]);

// ---- (2) kesim (geçici klasör) ----
const gecici = fs.mkdtempSync(path.join(os.tmpdir(), 'bs1-'));
const listeYol = path.join(WWW, 'gorsel', 'liste.js');
const listeOnce = fs.existsSync(listeYol) ? fs.readFileSync(listeYol, 'utf8') : null;
const wwwTR = path.join(WWW, 'gorsel', 'bord-TR-01.webp');
const wwwOnce = fs.existsSync(wwwTR) ? fs.statSync(wwwTR).mtimeMs : null;
const PAFTA_PY = [
  'import sys',
  'from PIL import Image, ImageDraw',
  'im = Image.new("RGB", (1536, 1024), (255, 255, 255))',
  'd = ImageDraw.Draw(im)',
  'M, G, CW, CH = 24, 24, 276, 226',
  'for j in range(4):',
  '    for i in range(5):',
  '        x0, y0 = M + i * (CW + G), M + j * (CH + G)',
  '        k = (x0 + 30, y0 + 25, x0 + CW - 30, y0 + CH - 25)',
  '        d.ellipse(k, fill=(70, 150, 60), outline=(26, 16, 48), width=5)',
  '        if i == 0 and j == 0:',
  '            cx, cy = (k[0] + k[2]) // 2, (k[1] + k[3]) // 2',
  '            d.ellipse((cx - 14, cy - 14, cx + 14, cy + 14), fill=(255, 255, 255))',
  'im.save(sys.argv[1])',
].join('\n');
const OKU_PY = [
  'import sys, json',
  'from PIL import Image',
  'out = {}',
  'for f in sys.argv[2:]:',
  '    im = Image.open(sys.argv[1] + "/" + f + ".webp").convert("RGBA")',
  '    w, h = im.size',
  '    a = im.getchannel("A")',
  '    out[f] = {"w": w, "h": h, "kose": [a.getpixel((0, 0)), a.getpixel((w - 1, 0)), a.getpixel((0, h - 1)), a.getpixel((w - 1, h - 1))], "orta": a.getpixel((w // 2, h // 2))}',
  'print(json.dumps(out))',
].join('\n');
const ADLAR = [];
for (let i = 1; i <= 10; i++) ADLAR.push(`bord-TR-${iki(i)}`);
for (let i = 1; i <= 10; i++) ADLAR.push(`semb-TR-${iki(i)}`);
const cikti = path.join(gecici, 'cikti');
const r2 = py(['-c', PAFTA_PY, path.join(gecici, 'BS01.png')]);
sonuc.push([`sahte pafta çizildi (Pillow, çıkış ${r2.status})`, r2.status === 0]);
if (r2.status !== 0) console.log(r2.stderr || r2.error);
const r3 = py([path.join(KOK, 'araclar', 'bs_kes.py'), '--girdi', gecici, '--cikis', cikti, 'BS01']);
sonuc.push([`bs_kes.py çalışır (çıkış ${r3.status})`, r3.status === 0]);
if (r3.status !== 0) console.log(r3.stderr || r3.error);
const dosyalar = fs.existsSync(cikti) ? fs.readdirSync(cikti).filter((f) => f.endsWith('.webp')) : [];
sonuc.push([`20 webp yazıldı (${dosyalar.length})`, dosyalar.length === 20 && ADLAR.every((a) => dosyalar.includes(`${a}.webp`))]);
let bilgi = {};
if (dosyalar.length === 20) { const r4 = py(['-c', OKU_PY, cikti, ...ADLAR]); try { bilgi = JSON.parse(r4.stdout); } catch (_) { console.log(r4.stderr); } }
const hepsi = ADLAR.every((a) => bilgi[a]);
sonuc.push(['en uzun kenar 256 px', hepsi && ADLAR.every((a) => Math.max(bilgi[a].w, bilgi[a].h) === 256)]);
sonuc.push(['köşe pikselleri saydam', hepsi && ADLAR.every((a) => bilgi[a].kose.every((v) => v <= 8))]);
sonuc.push(['nesne gövdesi opak', hepsi && ADLAR.slice(1).every((a) => bilgi[a].orta >= 240)]);
sonuc.push(['kapalı beyaz cep saydam', hepsi && bilgi['bord-TR-01'].orta <= 8]);
const listeSonra = fs.existsSync(listeYol) ? fs.readFileSync(listeYol, 'utf8') : null;
const wwwSonra = fs.existsSync(wwwTR) ? fs.statSync(wwwTR).mtimeMs : null;
sonuc.push(['www ve liste.js değişmedi', listeOnce === listeSonra && wwwOnce === wwwSonra]);
fs.rmSync(gecici, { recursive: true, force: true });

let k = 0; for (const [ad, ok] of sonuc) { console.log(`${ok ? '✓' : '✗'} ${ad}`); if (!ok) k++; }
console.log(k ? `HATA: ${k} sınama` : `TAMAM: ${sonuc.length} sınama`); process.exit(k ? 1 : 0);
