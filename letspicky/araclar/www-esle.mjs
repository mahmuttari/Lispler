// Web derlemesini (Yonetmelik-araclari › ortakkarar/dist) uygulamaya (letspicky/www) kopyalar.
//   node letspicky/araclar/www-esle.mjs <ortakkarar/dist yolu>
// Yalnız web'e ait olanlar alınmaz: içerik sayfaları (web reklamı AdSense taşırlar, uygulamada gösterilemez), arama motoru
// dosyaları, Cloudflare dosyaları ve ana sayfanın altındaki tanıtım bölümü (uygulamada zaten gizlidir).
// reklam-kimlik.json (AdMob) korunur; ardından "node araclar/kimlik.mjs" onu yeniden yazar.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const YALNIZ_WEB = ['404.html', '_headers', 'sitemap.xml', 'sayfa.css', 'fonts', 'desteler', 'hakkinda', 'iletisim',
  'kosullar', 'nasil-calisir', 'nerede-ne-yenir', 'rehber'];
const yalnizWeb = (ad) => YALNIZ_WEB.includes(ad) || /^google[0-9a-f]+\.html$/.test(ad);
const TANITIM = /[ \t]*<!-- tanitim:bas -->[\s\S]*?<!-- tanitim:son -->\n?/;

/** index.html'den tanıtım bölümünü çıkarır; işaretler yoksa durur */
export function tanitimsiz(html) {
  if (!TANITIM.test(html)) throw new Error('index.html: tanitim:bas / tanitim:son işaretleri bulunamadı');
  return html.replace(TANITIM, '');
}

export function esle(dist, www) {
  if (!fs.existsSync(path.join(dist, 'index.html'))) throw new Error(`${dist}: index.html yok`);
  for (const ad of fs.readdirSync(www)) if (ad !== 'reklam-kimlik.json') fs.rmSync(path.join(www, ad), { recursive: true });
  for (const ad of fs.readdirSync(dist)) if (!yalnizWeb(ad)) fs.cpSync(path.join(dist, ad), path.join(www, ad), { recursive: true });
  const i = path.join(www, 'index.html');
  fs.writeFileSync(i, tanitimsiz(fs.readFileSync(i, 'utf8')));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (!process.argv[2]) { console.error('Kullanım: node letspicky/araclar/www-esle.mjs <ortakkarar/dist yolu>'); process.exit(1); }
  esle(process.argv[2], path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www'));
  console.log('www eşlendi');
}
