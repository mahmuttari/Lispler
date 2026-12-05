// Hayalet Avcıları: GL3 — 3D desteklemeyen cihaz uygulamayı indiremez (kullanıcı, 5 Aralık 2026).
// Oyunun three.js sürümü (r163 ve sonrası) yalnız WebGL2 ile çalışır; WebGL2 Android'de OpenGL ES 3.0 ister. Manifest'te
// glEsVersion 0x00030000 zorunlu olmalı ki Play OpenGL ES 3.0'ı olmayan cihazlara uygulamayı göstermesin.
// Çalıştırma: node test/gl3.test.mjs
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const man = fs.readFileSync(path.join(KOK, 'android/app/src/main/AndroidManifest.xml'), 'utf8').replace(/<!--[\s\S]*?-->/g, '');
const three = fs.readFileSync(path.join(KOK, 'www/lib/three.module.min.js'), 'utf8').slice(0, 400);
let gecen = 0;
const sina = (ad, f) => { f(); gecen++; console.log('✓', ad); };

sina('manifest OpenGL ES 3.0\'ı zorunlu tutar (glEsVersion 0x00030000, required true)', () => {
  const m = man.match(/<uses-feature\s+[^>]*android:glEsVersion="(0x[0-9a-fA-F]+)"[^>]*>/);
  assert.ok(m, 'uses-feature glEsVersion yok');
  assert.ok(parseInt(m[1], 16) >= 0x30000, `glEsVersion ${m[1]} < 0x00030000`);
  assert.ok(!/android:required="false"/.test(m[0]), 'glEsVersion required="false" olmamalı');
});
sina('three.js WebGL2 isteyen sürüm (r163+), yani ES 3.0 şartı gerçekten gerekli', () => {
  const r = Number((three.match(/const \w+="(\d+)"/) || [])[1]);
  assert.ok(r >= 163, 'three.js sürümü okunamadı ya da WebGL1 destekli eski sürüm: ' + r);
});
console.log(`TAMAM: ${gecen} sınama`);
