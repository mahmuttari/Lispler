// Hayalet Avcıları SLS6: altın toplama sesi daha da kısık ve daha seyrek.
// Kullanıcı (8 Aralık 2026): "Altın toplama sesinin hala çok baskın. Onu zayıflatalım."
// Dosya sesi (SES_HACIM pickup) 0,45 → 0,25; iki çalma arası en az (BOSLUK pickup) 90 → 120 ms (art arda toplamada saniyede ~11 yerine ~8 çalma);
// sentez yedeği 0,07 → 0,04. Elmas/zümrüt sesleri değişmedi; altın sesi hâlâ duyulur (sıfır değil, ≥ 0,2).
// Çalıştırma: node test/sls6.test.mjs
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
const B = ss.slice(ss.indexOf('const BOSLUK'), ss.indexOf('const BOSLUK') + 4000);
const bosluk = (ad) => Number(new RegExp(`\\b${ad}: ([0-9]+)`).exec(B)[1]);
sina('altın sesi 0,25 (0,85 → 0,45 → 0,25)', hacim('pickup') === 0.25, String(hacim('pickup')));
sina('altın sesi hâlâ duyulur (≥ 0,2)', hacim('pickup') >= 0.2);
sina('altın sesi iki çalma arası en az 120 ms (eskiden 90)', bosluk('pickup') === 120, String(bosluk('pickup')));
sina('elmas ve zümrüt sesi değişmedi (0,65)', hacim('gem') === 0.65 && hacim('emerald') === 0.65);
const m = /pickup\(\) \{ const v = this\._v\("sfx"\); this\.beep\(1100, 0\.06, "sine", ([0-9.]+) \* v\)/.exec(gs);
sina('sentez yedeği 0,04', m && Number(m[1]) === 0.04, m ? m[1] : 'yok');
console.log(sonuclar.join('\n'));
const k = sonuclar.filter((s) => s.startsWith('✗')).length;
console.log(k ? `\n${k} başarısız` : `\n${sonuclar.length}/${sonuclar.length} geçti`);
process.exit(k ? 1 : 0);
