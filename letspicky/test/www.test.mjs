// www/ web derlemesinden araclar/www-esle.mjs ile gelir: web'e ait sayfalar ve web reklamı uygulamaya girmez.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { YALNIZ_WEB, tanitimsiz } from '../araclar/www-esle.mjs';

const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const html = fs.readFileSync(path.join(WWW, 'index.html'), 'utf8');

test('www: içerik sayfaları, web reklamı ve tanıtım bölümü yok; index.html\'in çağırdığı dosyalar yerinde', () => {
  for (const ad of YALNIZ_WEB) assert.ok(!fs.existsSync(path.join(WWW, ad)), ad);
  assert.doesNotMatch(html, /id="tanitim"|adsbygoogle/);
  const cagrilan = [...html.matchAll(/(?:src|href)="\.\/([^"]+)"/g)].map((m) => m[1]);
  assert.ok(cagrilan.length > 5);
  for (const d of cagrilan) assert.ok(fs.existsSync(path.join(WWW, d)), d);
});

test('tanitimsiz: yalnız işaretli bölümü çıkarır, işaret yoksa durur', () => {
  assert.equal(tanitimsiz('a\n<!-- tanitim:bas -->\nx\n<!-- tanitim:son -->\nb'), 'a\nb');
  assert.throws(() => tanitimsiz('a'), /tanitim/);
});
