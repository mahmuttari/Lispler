// KMR3 (11 Ara 2026, kullanıcı: "Şimdi yapılsın"): oyun kamerasının yere eğim açısı (derece) tek yerden, www/uc-avci.js'teki
// `const KAMERA_ACI_DERECE = <sayı>;` satırından okunur. Boss fırınlayıcıları (boss_kare.mjs, boss_atis_kare.mjs) --yukselim
// verilmezse bunu kullanır; satır bulunamazsa hata verir (sessizce eski 47,3'e düşmez).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export function kameraAciDerece() {
  const kaynak = fs.readFileSync(path.join(KOK, 'www', 'uc-avci.js'), 'utf8');
  const m = kaynak.match(/^const KAMERA_ACI_DERECE = (\d+(?:\.\d+)?);/m);
  if (!m) throw new Error('www/uc-avci.js içinde "const KAMERA_ACI_DERECE = <sayı>;" satırı bulunamadı');
  const d = Number(m[1]);
  if (!(d > 0 && d < 90)) throw new Error('KAMERA_ACI_DERECE geçersiz: ' + m[1]);
  return d;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) console.log(kameraAciDerece());
