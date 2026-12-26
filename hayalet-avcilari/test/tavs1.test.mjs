// Hayalet Avcıları TAV-S1: tava vuruş sesi ElevenLabs tek kaydı (tavaVur-1.m4a) ve perdeyle türetme testleri. Çalıştırma: node test/tavs1.test.mjs
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const WWW = path.join(KOK, 'www');

const sonuclar = [];
function sina(ad, fn) {
  try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); }
}

const SES_YOLU = path.join(WWW, 'sfx', 'oyun', 'tavaVur-1.m4a');

// 1) dosya var, boyut 1..30 KB
sina('tavaVur-1.m4a var ve boyutu 1..30 KB', () => {
  assert.ok(fs.existsSync(SES_YOLU), 'dosya yok: ' + SES_YOLU);
  const b = fs.statSync(SES_YOLU).size;
  assert.ok(b >= 1024, `çok küçük: ${b} bayt`);
  assert.ok(b <= 30 * 1024, `çok büyük: ${b} bayt`);
});

// 2) ffmpeg ile çöz; yoksa atla
let ornekler = null;
let ffmpegYok = false;
{
  const r = spawnSync('ffmpeg', ['-v', 'error', '-i', SES_YOLU, '-ac', '1', '-ar', '44100', '-f', 'f32le', '-'], { maxBuffer: 64 * 1024 * 1024 });
  if (r.error && r.error.code === 'ENOENT') {
    ffmpegYok = true;
  } else if (r.error) {
    sonuclar.push(`✗ ffmpeg çalıştırılamadı: ${r.error.message}`);
  } else if (r.status !== 0) {
    sonuclar.push(`✗ ffmpeg çözümleme hatası: ${(r.stderr || '').toString().split('\n')[0]}`);
  } else {
    const buf = r.stdout;
    const f32 = new Float32Array(buf.buffer, buf.byteOffset, Math.floor(buf.length / 4));
    ornekler = new Float32Array(f32); // kopya
  }
}

if (ffmpegYok) {
  sonuclar.push('… ffmpeg bulunamadı; ses çözümleme sınamaları atlandı');
} else if (ornekler) {
  const ORNEK_HZ = 44100;
  const sure = ornekler.length / ORNEK_HZ;

  // 2a) süre 0,15..0,5 sn
  sina('süre 0,15..0,5 sn', () => {
    assert.ok(sure >= 0.15, `çok kısa: ${sure.toFixed(3)} sn`);
    assert.ok(sure <= 0.5, `çok uzun: ${sure.toFixed(3)} sn`);
  });

  // 2b) tepe genliği 0,6..0,8
  let tepe = 0;
  for (let i = 0; i < ornekler.length; i++) { const a = Math.abs(ornekler[i]); if (a > tepe) tepe = a; }
  sina('tepe genliği 0,6..0,8', () => {
    assert.ok(tepe >= 0.6, `çok düşük: ${tepe.toFixed(3)}`);
    assert.ok(tepe <= 0.8, `çok yüksek: ${tepe.toFixed(3)}`);
  });

  // 2c/2d) radix-2 FFT ile güç tayfı
  let n = 1; while (n < ornekler.length) n <<= 1;
  const re = new Float64Array(n);
  const im = new Float64Array(n);
  for (let i = 0; i < ornekler.length; i++) re[i] = ornekler[i];
  // yinelemesiz radix-2 FFT (Cooley-Tukey, bit-reversal permütasyonu)
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) { const t = re[i]; re[i] = re[j]; re[j] = t; const u = im[i]; im[i] = im[j]; im[j] = u; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = -2 * Math.PI / len;
    const wr = Math.cos(ang), wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < len / 2; k++) {
        const ar = re[i + k], ai = im[i + k];
        const br = re[i + k + len / 2], bi = im[i + k + len / 2];
        const tr = br * cr - bi * ci, ti = br * ci + bi * cr;
        re[i + k] = ar + tr; im[i + k] = ai + ti;
        re[i + k + len / 2] = ar - tr; im[i + k + len / 2] = ai - ti;
        const ncr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = ncr;
      }
    }
  }
  const binHz = ORNEK_HZ / n;
  let toplamEnerji = 0, tizEnerji = 0, govdeEnerji = 0;
  for (let k = 0; k <= n / 2; k++) {
    const p = re[k] * re[k] + im[k] * im[k];
    const f = k * binHz;
    toplamEnerji += p;
    if (f > 2000) tizEnerji += p;
    if (f >= 300 && f <= 2000) govdeEnerji += p;
  }

  // 2c) 2 kHz üstü enerji oranı < 0,05
  sina('2 kHz üstü enerji oranı < 0,05', () => {
    assert.ok(toplamEnerji > 0, 'sinyal boş');
    const oran = tizEnerji / toplamEnerji;
    assert.ok(oran < 0.05, `tiz oranı yüksek: ${oran.toFixed(4)}`);
  });

  // 2d) 300 Hz..2 kHz enerji oranı >= 0,15
  sina('300 Hz..2 kHz enerji oranı >= 0,15', () => {
    assert.ok(toplamEnerji > 0, 'sinyal boş');
    const oran = govdeEnerji / toplamEnerji;
    assert.ok(oran >= 0.15, `gövde oranı düşük: ${oran.toFixed(4)}`);
  });
}

// 3) ses-sentez.js: SES_DOSYALARI ve PERDE
const sentezKaynak = fs.readFileSync(path.join(WWW, 'ses-sentez.js'), 'utf8');
sina('SES_DOSYALARI içinde tavaVur: 1 var', () => {
  assert.match(sentezKaynak, /tavaVur:\s*1\b/);
});
sina('PERDE tavaVur aralığı geçerli (0,85 <= alt < 1 < üst <= 1,15)', () => {
  const m = sentezKaynak.match(/tavaVur:\s*\[\s*([\d.]+)\s*,\s*([\d.]+)\s*\]/);
  assert.ok(m, 'PERDE tavaVur bulunamadı');
  const alt = parseFloat(m[1]), ust = parseFloat(m[2]);
  assert.ok(alt < 1, `alt >= 1: ${alt}`);
  assert.ok(1 < ust, `üst <= 1: ${ust}`);
  assert.ok(alt >= 0.85, `alt < 0,85: ${alt}`);
  assert.ok(ust <= 1.15, `üst > 1,15: ${ust}`);
});

// 4) araclar/sfx-oyun-kayit.json
sina('kayıt: tavaVur tek sürüm, ElevenLabs, baskın_hz < 2000', () => {
  const kayit = JSON.parse(fs.readFileSync(path.join(KOK, 'araclar', 'sfx-oyun-kayit.json'), 'utf8'));
  const e = kayit.sesler.tavaVur;
  assert.ok(e, 'sesler.tavaVur yok');
  assert.equal(e.surum_sayisi, 1);
  assert.ok(Array.isArray(e.surumler) && e.surumler.length >= 1, 'surumler boş');
  const s0 = e.surumler[0];
  assert.equal(s0.dosya, 'sfx/oyun/tavaVur-1.m4a');
  assert.ok(typeof s0.kaynak === 'string' && s0.kaynak.includes('ElevenLabs'), `kaynak: ${s0.kaynak}`);
  assert.ok(s0.olcum && typeof s0.olcum.baskin_hz === 'number', 'olcum.baskin_hz yok');
  assert.ok(s0.olcum.baskin_hz < 2000, `baskin_hz: ${s0.olcum.baskin_hz}`);
});

// 5) test/sfx2.test.mjs KAYIT_BEKLEYEN artık tavaVur içermez
sina('sfx2.test.mjs KAYIT_BEKLEYEN tavaVur içermez', () => {
  const kaynak = fs.readFileSync(path.join(KOK, 'test', 'sfx2.test.mjs'), 'utf8');
  const m = kaynak.match(/KAYIT_BEKLEYEN = new Set\(\[([^\]]*)\]\)/);
  assert.ok(m, 'KAYIT_BEKLEYEN bulunamadı');
  assert.ok(!m[1].includes('tavaVur'), `hâlâ içeriyor: ${m[1].trim()}`);
});

for (const s of sonuclar) console.log(s);
const basarisiz = sonuclar.some((s) => s.startsWith('✗'));
if (basarisiz) process.exit(1);
