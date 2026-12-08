// Hayalet Avcıları SLS5: altın toplama sesi kısık — dosya sesi (SES_HACIM pickup) 0,85 → 0,45, sentez yedeği 0,12 → 0,07;
// yine de duyulur (vuruştan, ateşten aşağı değil, sıfır değil). Elmas/zümrüt sesleri değişmedi.
// Kullanıcı (7 Aralık 2026): "altın toplama sesleri çok baskın seviyesini azaltalım".
// Çalıştırma: node test/sls5.test.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const ss = fs.readFileSync(path.join(KOK, 'www', 'ses-sentez.js'), 'utf8');
const gs = fs.readFileSync(path.join(KOK, 'www', 'game.js'), 'utf8');
const sonuclar = [];
const sina = (ad, ok, ek = '') => sonuclar.push(ok ? `✓ ${ad}` : `✗ ${ad} ${ek}`);
const H = ss.slice(ss.indexOf('const SES_HACIM'));
const hacim = (ad) => Number(new RegExp(`\\b${ad}: ([0-9.]+)`).exec(H)[1]);
sina('altın sesi en çok 0,45 (eskiden 0,85; SLS6 ile 0,25)', hacim('pickup') <= 0.45, String(hacim('pickup')));
sina('altın sesi hâlâ duyulur (≥ 0,2; SLS6 öncesi ateş sesinden kısık değildi)', hacim('pickup') >= 0.2, `${hacim('pickup')} / ${hacim('fire')}`);
sina('elmas ve zümrüt sesi değişmedi (0,65)', hacim('gem') === 0.65 && hacim('emerald') === 0.65);
const m = /pickup\(\) \{ const v = this\._v\("sfx"\); this\.beep\(1100, 0\.06, "sine", ([0-9.]+) \* v\)/.exec(gs);
sina('sentez yedeği de kısık (en çok 0,07)', m && Number(m[1]) <= 0.07, m ? m[1] : 'yok');
console.log(sonuclar.join('\n'));
const k = sonuclar.filter((s) => s.startsWith('✗')).length;
console.log(k ? `\n${k} başarısız` : `\n${sonuclar.length}/${sonuclar.length} geçti`);
process.exit(k ? 1 : 0);
