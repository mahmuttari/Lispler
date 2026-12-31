// Hayalet Avcıları SLS4: altın toplama ve vuruş (bot mermisinin değme sesi) tek, üretilmiş temiz ses; çeşitlilik yalnız perdeden.
// Kullanıcı (6 Aralık 2026): "altın toplama efekti çok kötü daha güzel bir ses belirleyip tonu ile çeşitlendirelim, bot atış sesi de öyle".
// Çalıştırma: node test/sls4.test.mjs (ffmpeg gerekir)
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const ss = fs.readFileSync(path.join(KOK, 'www', 'ses-sentez.js'), 'utf8');
const gs = fs.readFileSync(path.join(KOK, 'www', 'game.js'), 'utf8');
const sonuclar = [];
function sina(ad, fn) { try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); } }

function nesne(ad) { // "const AD = { ... };" gövdesini parantez sayarak alır
  const i = ss.indexOf(`const ${ad} = {`); assert.ok(i >= 0, ad + ' yok');
  let d = 0, j = ss.indexOf('{', i);
  for (let k = j; k < ss.length; k++) { if (ss[k] === '{') d++; else if (ss[k] === '}') { d--; if (!d) return ss.slice(j, k + 1); } }
  throw new Error(ad + ' kapanmıyor');
}
function ornekle(dosya) {
  const b = execFileSync('ffmpeg', ['-v', 'error', '-i', dosya, '-f', 'f32le', '-ac', '1', '-ar', '22050', '-'], { maxBuffer: 1 << 24 });
  return new Float32Array(b.buffer, b.byteOffset, b.length / 4);
}
// spektral düzlük (cızırtı ölçüsü): gürültü ~1, saf ton ~0. Basit DFT, 4096 örnek pencere ortalaması.
function duzluk(x) {
  const N = 2048; let top = 0, say = 0;
  for (let bas = 0; bas + N <= x.length; bas += N) {
    const g = []; for (let k = 1; k < N / 2; k += 4) { let re = 0, im = 0; for (let n = 0; n < N; n++) { const w = 0.5 - 0.5 * Math.cos(2 * Math.PI * n / N); const a = 2 * Math.PI * k * n / N; re += x[bas + n] * w * Math.cos(a); im -= x[bas + n] * w * Math.sin(a); } g.push(Math.hypot(re, im) + 1e-9); }
    const geo = Math.exp(g.reduce((s, v) => s + Math.log(v), 0) / g.length), ari = g.reduce((s, v) => s + v, 0) / g.length;
    top += geo / ari; say++;
  }
  return top / say;
}

const TEK = nesne('TEK_SURUM'), PERDE = nesne('PERDE'), DOSYA = nesne('SES_DOSYALARI');
sina('altın ve vuruş tek sürüm: pickup-11 ve hit-11', () => {
  assert.ok(/\bpickup: 11\b/.test(TEK) && /\bhit: 11\b/.test(TEK));
  assert.ok(/\bpickup: 11\b/.test(DOSYA) && /\bhit: 11\b/.test(DOSYA));
});
sina('perde aralığı: altın ±%7, vuruş ±%10 (yalnız ton değişir)', () => {
  assert.ok(/pickup: \[0\.93, 1\.07\]/.test(PERDE)); assert.ok(/\bhit: \[0\.9, 1\.1\]/.test(PERDE));
});
sina('dosyalar üreticiyle gelir, kısa ve küçük', () => {
  assert.ok(fs.existsSync(path.join(KOK, 'araclar', 'ses_uret_altin_vurus.py')));
  for (const f of ['pickup-11.m4a', 'hit-11.m4a']) { const b = fs.statSync(path.join(KOK, 'www', 'sfx', 'oyun', f)).size; assert.ok(b > 1000 && b < 20000, f + ' ' + b); }
});
sina('yeni sesler eski seçilenlerden temiz (düşük düzlük = cızırtısız) ve duyulur', () => {
  const d = (f) => duzluk(ornekle(path.join(KOK, 'www', 'sfx', 'oyun', f)));
  const yeniA = d('pickup-11.m4a'), yeniV = d('hit-11.m4a');
  assert.ok(yeniA < Math.min(d('pickup-6.m4a'), d('pickup-10.m4a')), `altın ${yeniA.toFixed(3)}`);
  assert.ok(yeniV < Math.min(d('hit-1.m4a'), d('hit-3.m4a'), d('hit-4.m4a')), `vuruş ${yeniV.toFixed(3)}`);
  for (const f of ['pickup-11.m4a', 'hit-11.m4a']) { const x = ornekle(path.join(KOK, 'www', 'sfx', 'oyun', f)); let t = 0; for (const v of x) t += v * v; assert.ok(Math.sqrt(t / x.length) > 0.1, f + ' sessiz'); }
});
sina('altın toplama audio.pickup, bot mermisinin değmesi audio.hit çalar (sesler bunlar)', () => {
  assert.ok(/p\.kind === "para"[\s\S]{0,300}audio\.pickup\(\)/.test(gs));
  assert.ok(/charKey: "bot",\s*\}\);/.test(gs)); // bot mermisinin kendi atış sesi yok
});
sina('Math.random yok (üretici rastgelelik kullanmaz)', () => {
  assert.ok(!/random/.test(fs.readFileSync(path.join(KOK, 'araclar', 'ses_uret_altin_vurus.py'), 'utf8')));
});
console.log(sonuclar.join('\n'));
const k = sonuclar.filter((s) => s.startsWith('✗')).length;
console.log(k ? `\n${k} başarısız` : `\n${sonuclar.length}/${sonuclar.length} geçti`);
process.exit(k ? 1 : 0);
