// Cloudflare Worker'ın durağan dosyalarını hazırlar: deneme istemcisi (sunucu/deneme) + simülasyon çekirdeği (www/cekirdek) → sunucu/cf/genel/
// (git'e girmez; wrangler.toml [assets]). Sayfa Worker'ın kendi adresinden açılınca aynı adresteki /oda/<ad> uç noktasına bağlanır.
// Kullanım (sunucu/cf klasöründen): node genel-hazirla.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const CF = path.dirname(fileURLToPath(import.meta.url));
const SUNUCU = path.join(CF, '..');
const CEKIRDEK = path.join(SUNUCU, '..', 'www', 'cekirdek');
const HEDEF = path.join(CF, 'genel');
const DOSYALAR = ['sabitler.js', 'rng.js', 'sabit-adim.js', 'protokol.js', 'hayalet.js', 'dunya.js', 'aradeger.js'];

fs.mkdirSync(path.join(HEDEF, 'cekirdek'), { recursive: true });
let html = fs.readFileSync(path.join(SUNUCU, 'deneme', 'istemci.html'), 'utf8');
const ESKI = '<script src="istemci.js"></script>';
if (!html.includes(ESKI) || !html.includes('../../www/cekirdek/')) throw new Error('istemci.html beklenen biçimde değil');
html = html.replaceAll('../../www/cekirdek/', 'cekirdek/').replace(ESKI, '<script>window.SUNUCU_AYNI_KOKEN = true;</script>\n' + ESKI);
fs.writeFileSync(path.join(HEDEF, 'index.html'), html);
fs.copyFileSync(path.join(SUNUCU, 'deneme', 'istemci.js'), path.join(HEDEF, 'istemci.js'));
for (const f of DOSYALAR) fs.copyFileSync(path.join(CEKIRDEK, f), path.join(HEDEF, 'cekirdek', f));
console.log('genel/ hazır: index.html, istemci.js, cekirdek/' + DOSYALAR.join(', cekirdek/'));
